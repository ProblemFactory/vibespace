#!/usr/bin/env python3
"""The pictures of ONE stream of a window (src/window-stream.js, `vibespace-window stream`).

A standing process: it takes a picture whenever the window has changed, at most `fps` times a second, and puts it in a file in
memory, where the agent's own command (or its program) reads it. The hub starts it, tells it which windows make the picture and
ends it; no picture ever passes the hub. Nothing is written on a disk.

One JSON line in, first the start, then what changes:
  {"file","bell","form":"bare"|"jpeg","fps","quality","region":[x,y,w,h]|null,"maxSide":n|null,"slots","slotBytes","plan"}
  {"plan": {"origin":{"x","y"},"w","h","members":[{"id","x","y","w","h"}, bottom first]}}   the windows after a change
  {"there": true}    answered {"there":true}: the hub's question whether this process, and the display it waits for, still answer
  {"end": true}      empty the file, say `bye`, end; so does the end of stdin (the hub is gone) and SIGTERM / SIGINT / SIGHUP
  {"sweep": [file]}  alone, as the first line: empty and remove what a killed one left, answer {"swept":{file: pictures}}, end
One JSON line out: {"ok":true,"w","h","grab","told","scaler","encoder"} once the first picture stands (or {"ok":false,"code","why"});
{"changed":true} = a window came, went, moved or changed its size: the hub answers with a plan; {"bye":true,"pictures":n}.

THE FILE (mode 0600; native little-endian numbers; the first page is the head, src/window-stream.js HEAD is its one table):
  0  "VSPICT01" · 8 u32 version · 12 u32 state (0 no picture yet, 1 live, 2 ended) · 16 u64 SEQUENCE of the newest picture (0 none)
  24 u32 slots · 28 u32 bytes of the head · 32 u64 bytes from one slot to the next
  64 + 64*i  the record of slot i: u64 sequence · u64 time (ns since 1970) · u32 w · u32 h · u32 stride · u32 form (1 BGRX, 2 JPEG) ·
             u64 bytes · f64 scale · i32 x · i32 y (a point of the picture, back in the window's screenshot: x + px / scale)
Picture n stands in slot n % slots. The pixels are written first, then that slot's record, the sequence last: who reads the same
sequence before and after has a whole picture. At the end the pixels go (their pages are given back, a reader that still has the
file mapped reads zeros), the sequence is 0, the state 2, and the name is removed. `bell` is a FIFO: one byte a picture.

THE WAYS, the quickest that is there: the pixels by the X server's shared memory, else over its socket; a change by the X
server's own word (DAMAGE), else a grab and a compare; smaller by libyuv, else Pillow; a JPEG by libjpeg-turbo, else Pillow,
else gdk-pixbuf. All but the last come with xpra itself."""
import ctypes as C
import ctypes.util
import errno
import json
import mmap
import os
import select
import signal
import sys
import time

PAGE = 4096
LIVE, ENDED = 1, 2
BGRX, JPEG = 1, 2
SIDE_MAX = 16384
# a change of the windows is told at once, some in a row this far apart (s), then so many a second while they go on: each is a read of the
# window list for the hub, two programs started
AGAIN, IN_A_ROW, A_SECOND = 0.15, 10, 2.0


def say(o):
    try:
        os.write(1, (json.dumps(o) + "\n").encode())
    except OSError:
        pass  # nobody listens any more: stdin says so too


class Refused(Exception):
    def __init__(self, code, why):
        super().__init__(why)
        self.code = code


def no_room(e):
    return Refused("stream_no_room", "the folder in memory has no room for the pictures (%s)" % (e.strerror or e))


def lib(name, so):
    for n in (so, ctypes.util.find_library(name)):
        try:
            if n:
                return C.CDLL(n)
        except OSError:
            pass
    return None


libc = C.CDLL(None, use_errno=True)
libc.memcmp.argtypes = [C.c_void_p, C.c_void_p, C.c_size_t]
libc.shmget.argtypes = [C.c_int, C.c_size_t, C.c_int]
libc.shmat.restype, libc.shmat.argtypes = C.c_void_p, [C.c_int, C.c_void_p, C.c_int]
libc.shmdt.argtypes = [C.c_void_p]
libc.shmctl.argtypes = [C.c_int, C.c_int, C.c_void_p]


ONE = {"pictures": None, "over": False}
ENDS = (signal.SIGTERM, signal.SIGINT, signal.SIGHUP)


# ── the file ──
class Record(C.Structure):
    _fields_ = [("seq", C.c_uint64), ("time", C.c_uint64), ("w", C.c_uint32), ("h", C.c_uint32), ("stride", C.c_uint32), ("form", C.c_uint32),
                ("bytes", C.c_uint64), ("scale", C.c_double), ("x", C.c_int32), ("y", C.c_int32), ("pad", C.c_uint64)]


class Pictures:
    """The file in memory: made here, emptied and removed here, on every end this process still sees."""

    def __init__(self, path, bell, slots, slot_bytes):
        self.slots, self.slot_bytes, self.seq = slots, slot_bytes, 0
        self.room, self.made, self.base, self.bell = [0] * slots, [], None, None
        ONE["pictures"] = self   # from here on every end of this process takes away what was made
        self.fd = os.open(path, os.O_RDWR | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
        self.made.append(path)
        os.ftruncate(self.fd, PAGE + slots * slot_bytes)   # its length is a name for places, not memory: only what is written takes any
        os.posix_fallocate(self.fd, 0, PAGE)
        self.map = mmap.mmap(self.fd, PAGE + slots * slot_bytes)
        self.base = C.addressof(C.c_char.from_buffer(self.map))
        self.map[0:8] = b"VSPICT01"
        self._u32(8, 1), self._u32(24, slots), self._u32(28, PAGE)
        C.c_uint64.from_address(self.base + 32).value = slot_bytes
        os.mkfifo(bell, 0o600)
        self.made.append(bell)
        self.bell = os.open(bell, os.O_RDWR | os.O_NONBLOCK)   # both ends: no reader yet is no error, and the reader hears our end

    def _u32(self, at, v):
        C.c_uint32.from_address(self.base + at).value = v

    def slot(self, size, spare=0):
        """The place of the NEXT picture, with room for `size` bytes made sure (a full memory folder is an error here, never a crash
        in the middle of a write); `spare` more where the next one may be larger (a JPEG)."""
        i = (self.seq + 1) % self.slots
        if size > self.slot_bytes:
            raise Refused("stream_too_large", "a picture of %d bytes is larger than the %d one may have" % (size, self.slot_bytes))
        if size > self.room[i]:
            room = min(self.slot_bytes, size + spare)
            try:
                os.posix_fallocate(self.fd, PAGE + i * self.slot_bytes, room)
            except OSError as e:
                raise no_room(e)
            self.room[i] = room
        return self.base + PAGE + i * self.slot_bytes

    def put(self, w, h, stride, form, size, scale, x, y, at):
        n = self.seq + 1
        r = Record.from_address(self.base + 64 + 64 * (n % self.slots))
        r.seq, r.time, r.w, r.h, r.stride, r.form, r.bytes, r.scale, r.x, r.y = n, at, w, h, stride, form, size, scale, x, y
        libc.sched_yield()   # a call that gives the interpreter's lock up and takes it again: what was stored is seen before the sequence
        C.c_uint64.from_address(self.base + 16).value = self.seq = n
        if n == 1:
            self._u32(12, LIVE)
        try:
            os.write(self.bell, b".")
        except OSError:
            pass  # nobody took the last ones: the newest picture is in the file all the same

    def last(self):
        return (Record.from_address(self.base + 64 + 64 * (self.seq % self.slots)), self.base + PAGE + (self.seq % self.slots) * self.slot_bytes) if self.seq else (None, None)

    def empty(self):
        if self.base is not None:
            C.c_uint64.from_address(self.base + 16).value = 0
            C.memset(self.base + 64, 0, 64 * self.slots)
            for i, n in enumerate(self.room):
                at, size = PAGE + i * self.slot_bytes, (n + PAGE - 1) // PAGE * PAGE
                if n and libc.fallocate(self.fd, 3, C.c_long(at), C.c_long(size)) != 0:   # KEEP_SIZE | PUNCH_HOLE: the pages go, a mapping stays good
                    C.memset(self.base + at, 0, n)
            self._u32(12, ENDED)   # last: who reads it has nothing left to read
        for p in self.made:
            try:
                os.unlink(p)
            except OSError:
                pass
        try:
            if self.bell is not None:
                os.write(self.bell, b"e")   # its reader looks, and finds the state
        except OSError:
            pass


# ── the X server ──
class XImage(C.Structure):
    _fields_ = [("width", C.c_int), ("height", C.c_int), ("xoffset", C.c_int), ("format", C.c_int), ("data", C.c_void_p), ("byte_order", C.c_int),
                ("bitmap_unit", C.c_int), ("bitmap_bit_order", C.c_int), ("bitmap_pad", C.c_int), ("depth", C.c_int), ("bytes_per_line", C.c_int),
                ("bits_per_pixel", C.c_int), ("masks", C.c_ulong * 3), ("obdata", C.c_void_p), ("f", C.c_void_p * 6)]


class ShmInfo(C.Structure):
    _fields_ = [("shmseg", C.c_ulong), ("shmid", C.c_int), ("shmaddr", C.c_void_p), ("readOnly", C.c_int)]


class XErrorEvent(C.Structure):
    _fields_ = [("type", C.c_int), ("display", C.c_void_p), ("resourceid", C.c_ulong), ("serial", C.c_ulong), ("error_code", C.c_ubyte), ("request_code", C.c_ubyte), ("minor_code", C.c_ubyte)]


ERROR_FN, IO_ERROR_FN = C.CFUNCTYPE(C.c_int, C.c_void_p, C.POINTER(XErrorEvent)), C.CFUNCTYPE(C.c_int, C.c_void_p)
STRUCTURE, SUBSTRUCTURE = 1 << 17, 1 << 19
# CreateNotify, DestroyNotify, UnmapNotify, MapNotify, ReparentNotify, ConfigureNotify, CirculateNotify
STRUCTURAL = (16, 17, 18, 19, 21, 22, 26)


class Screen:
    """One connection to the display the environment names: the pixels of its windows, and the word that one has changed."""

    def __init__(self, gone, not_=()):
        D, U, I, L, P = C.c_void_p, C.c_uint, C.c_int, C.c_ulong, C.POINTER
        self.x = x = lib("X11", "libX11.so.6")
        if x is None:
            raise Refused("stream_unavailable", "libX11 is not on this machine")
        x.XOpenDisplay.restype, x.XOpenDisplay.argtypes = D, [C.c_char_p]
        x.XDefaultRootWindow.restype, x.XDefaultRootWindow.argtypes = L, [D]
        x.XGetGeometry.argtypes = [D, L, P(L), P(I), P(I), P(U), P(U), P(U), P(U)]
        x.XGetWindowAttributes.argtypes = [D, L, D]
        x.XSelectInput.argtypes = [D, L, C.c_long]
        x.XPending.argtypes = x.XConnectionNumber.argtypes = x.XFlush.argtypes = [D]
        x.XNextEvent.argtypes = [D, D]
        x.XSync.argtypes = [D, I]
        x.XGetImage.restype, x.XGetImage.argtypes = P(XImage), [D, L, I, I, U, U, L, I]
        x.XCreatePixmap.restype, x.XCreatePixmap.argtypes = L, [D, L, U, U, U]
        x.XFreePixmap.argtypes = [D, L]
        x.XCreateGC.restype, x.XCreateGC.argtypes = D, [D, L, L, D]
        x.XSetSubwindowMode.argtypes = [D, D, I]
        x.XFreeGC.argtypes = [D, D]
        x.XCopyArea.argtypes = [D, L, L, D, I, I, U, U, I, I]
        x.XFree.argtypes = [D]
        self.errors = 0

        def on_error(_d, e):
            self.errors = e.contents.error_code
            return 0
        self.keep = (ERROR_FN(on_error), IO_ERROR_FN(lambda _d: gone() or 0))   # held here: X calls them for the life of the process
        x.XSetErrorHandler(self.keep[0])
        x.XSetIOErrorHandler(self.keep[1])
        self.d = x.XOpenDisplay(None)
        if not self.d:
            raise Refused("no-display", "no X display reachable")
        self.root = x.XDefaultRootWindow(self.d)
        x.XSelectInput(self.d, self.root, SUBSTRUCTURE)
        self.fd = x.XConnectionNumber(self.d)
        self.event = C.create_string_buffer(256)
        self.watched, self.images, self.own = {}, {}, None
        self.not_ = not_
        self._damage()
        self._shared_memory()

    def _damage(self):
        L, I, D = C.c_ulong, C.c_int, C.c_void_p
        self.xd, base, err = None if "damage" in self.not_ else lib("Xdamage", "libXdamage.so.1"), I(), I()
        if self.xd is not None:
            self.xd.XDamageQueryExtension.argtypes = [D, C.POINTER(I), C.POINTER(I)]
            self.xd.XDamageCreate.restype, self.xd.XDamageCreate.argtypes = L, [D, L, I]
            self.xd.XDamageSubtract.argtypes, self.xd.XDamageDestroy.argtypes = [D, L, L, L], [D, L]
            if not self.xd.XDamageQueryExtension(self.d, C.byref(base), C.byref(err)):
                self.xd = None
        self.damaged = base.value if self.xd is not None else -1

    def _shared_memory(self):
        D, U, I, L = C.c_void_p, C.c_uint, C.c_int, C.c_ulong
        self.xe, self.seg, self.seg_bytes = None if "shared memory" in self.not_ else lib("Xext", "libXext.so.6"), None, 0
        if self.xe is None:
            return
        self.xe.XShmQueryExtension.argtypes = [D]
        self.xe.XShmCreateImage.restype = C.POINTER(XImage)
        self.xe.XShmCreateImage.argtypes = [D, D, U, I, D, C.POINTER(ShmInfo), U, U]
        self.xe.XShmGetImage.argtypes = [D, L, C.POINTER(XImage), I, I, L]
        self.xe.XShmAttach.argtypes = self.xe.XShmDetach.argtypes = [D, C.POINTER(ShmInfo)]
        if not self.xe.XShmQueryExtension(self.d):
            self.xe = None

    def _segment(self, size):
        """One segment shared with the X server, as large as the largest window so far; it has no name left once both hold it."""
        if self.seg is not None and self.seg_bytes >= size:
            return True
        self._drop_segment()
        seg = ShmInfo()
        seg.shmid = libc.shmget(0, size, 0o1600)   # IPC_PRIVATE, IPC_CREAT | 0600
        if seg.shmid < 0:
            self.xe = None
            return False
        seg.shmaddr = libc.shmat(seg.shmid, None, 0)
        self.errors = 0
        ok = seg.shmaddr not in (None, C.c_void_p(-1).value) and self.xe.XShmAttach(self.d, C.byref(seg))
        self.x.XSync(self.d, 0)
        libc.shmctl(seg.shmid, 0, None)   # IPC_RMID
        if not ok or self.errors:
            self.xe = None   # the server is on another machine, or in another space: over the socket then
            return False
        self.seg, self.seg_bytes = seg, size
        return True

    def _drop_segment(self):
        for p in self.images.values():
            self.x.XFree(p)
        self.images = {}
        if self.seg is not None:
            self.xe.XShmDetach(self.d, C.byref(self.seg))
            self.x.XSync(self.d, 0)
            libc.shmdt(self.seg.shmaddr)
            self.seg = None

    def geometry(self, w):
        L, I, U = C.c_ulong, C.c_int, C.c_uint
        root, x, y, ww, hh, b, depth = L(), I(), I(), U(), U(), U(), U()
        self.errors = 0
        ok = self.x.XGetGeometry(self.d, w, *(C.byref(v) for v in (root, x, y, ww, hh, b, depth)))
        return (ww.value, hh.value, depth.value) if ok and not self.errors else None

    def stands(self, w):
        """Is it on the display (viewable)? One that is not has no pixels at all."""
        a = C.create_string_buffer(256)
        self.errors = 0
        return bool(self.x.XGetWindowAttributes(self.d, w, a)) and not self.errors and C.c_int.from_buffer(a, 92).value == 2   # XWindowAttributes.map_state

    def watch(self, windows):
        """Exactly these windows are listened to: that one was drawn on, that one moved, grew or went."""
        for w in [w for w in self.watched if w not in windows]:
            self.x.XSelectInput(self.d, w, 0)
            if self.watched[w]:
                self.xd.XDamageDestroy(self.d, self.watched[w])
            del self.watched[w]
        for w in windows:
            if w not in self.watched:
                self.x.XSelectInput(self.d, w, STRUCTURE)
                self.watched[w] = self.xd.XDamageCreate(self.d, w, 3) if self.xd is not None else 0   # 3 = once, until it is taken note of
        self.x.XSync(self.d, 0)

    def read_again(self):
        """Every change from here on is told again."""
        for dmg in self.watched.values():
            if dmg:
                self.xd.XDamageSubtract(self.d, dmg, 0, 0)

    def events(self):
        """What came since the last look: (somebody drew, the windows themselves changed)."""
        drew = moved = False
        while self.x.XPending(self.d):
            self.x.XNextEvent(self.d, self.event)
            kind = C.c_int.from_buffer(self.event).value & 0x7f
            drew = drew or kind == self.damaged
            moved = moved or kind in STRUCTURAL
        return drew, moved

    def grab(self, w, depth, x, y, ww, hh):
        """The pixels x,y ww*hh of a window → (address, bytes a row), good until the next grab; None = it gave none."""
        got = self._take(w, depth, x, y, ww, hh)
        if got is None and self.stands(w):
            # a part of it is off the display (a viewer made the display smaller): the server copies it, off the screen too, and that is read
            self.errors = 0
            pm, gc = self.x.XCreatePixmap(self.d, w, ww, hh, depth), None
            gc = self.x.XCreateGC(self.d, pm, 0, None)
            self.x.XSetSubwindowMode(self.d, gc, 1)   # IncludeInferiors
            self.x.XCopyArea(self.d, w, pm, gc, x, y, ww, hh, 0, 0)
            got = self._take(pm, depth, 0, 0, ww, hh)
            self.x.XFreeGC(self.d, gc)
            self.x.XFreePixmap(self.d, pm)
        return got

    def _take(self, drawable, depth, x, y, ww, hh):
        self.errors = 0
        if self.xe is not None and self._segment(max(ww * hh * 4, self.seg_bytes)):
            im = self.images.get((ww, hh, depth))
            if im is None:
                if len(self.images) > 32:
                    for p in self.images.values():
                        self.x.XFree(p)
                    self.images = {}
                im = self.images[(ww, hh, depth)] = self.xe.XShmCreateImage(self.d, None, depth, 2, self.seg.shmaddr, C.byref(self.seg), ww, hh)
            self._readable(im.contents)
            if not self.xe.XShmGetImage(self.d, drawable, im, x, y, 0xffffffff) or self.errors:
                return None
            return self.seg.shmaddr, im.contents.bytes_per_line
        im = self.x.XGetImage(self.d, drawable, x, y, ww, hh, 0xffffffff, 2)
        if not im or self.errors:
            return None
        self._readable(im.contents)
        if self.own is not None:
            self.x.XFree(self.own.contents.data)
            self.x.XFree(self.own)
        self.own = im
        return im.contents.data, im.contents.bytes_per_line

    @staticmethod
    def _readable(im):
        if im.bits_per_pixel != 32 or im.byte_order != 0 or im.depth not in (24, 32):
            raise Refused("stream_unavailable", "the display keeps its pixels in a way this reads none of (%d bits, depth %d)" % (im.bits_per_pixel, im.depth))


# ── smaller, and a JPEG ──
class Scaler:
    def __init__(self, not_=()):
        y = None if "libyuv" in not_ else lib("yuv", "libyuv.so.0")
        self.name = None
        if y is not None and hasattr(y, "ARGBScale"):
            y.ARGBScale.argtypes = [C.c_void_p, C.c_int, C.c_int, C.c_int, C.c_void_p, C.c_int, C.c_int, C.c_int, C.c_int]
            self.name, self.run = "libyuv", lambda s, st, w, h, d, ow, oh: y.ARGBScale(s, st, w, h, d, ow * 4, ow, oh, 3)
            return
        try:
            from PIL import Image
        except Exception:
            return
        self.name = "Pillow"

        def pil(s, st, w, h, d, ow, oh):
            im = Image.frombuffer("RGBX", (w, h), (C.c_char * (st * h)).from_address(s), "raw", "RGBX", st, 1)
            C.memmove(d, im.resize((ow, oh), Image.BOX).tobytes(), ow * oh * 4)
        self.run = pil


class Encoder:
    """BGRX pixels → a JPEG: `run(address, stride, w, h)` → (address or bytes, size)."""

    def __init__(self, quality, not_=()):
        self.q, self.buf, self.name = quality, None, None
        t = None if "libjpeg-turbo" in not_ else lib("turbojpeg", "libturbojpeg.so.0")
        if t is not None:
            t.tjInitCompress.restype = C.c_void_p
            t.tjCompress2.argtypes = [C.c_void_p, C.c_void_p, C.c_int, C.c_int, C.c_int, C.c_int, C.POINTER(C.c_void_p), C.POINTER(C.c_ulong), C.c_int, C.c_int, C.c_int]
            t.tjBufSize.restype, t.tjBufSize.argtypes = C.c_ulong, [C.c_int] * 3
            self.t, self.h = t, t.tjInitCompress()
            if self.h:
                self.name, self.run = "libjpeg-turbo", self.turbo
                return
        if "Pillow" not in not_:
            try:
                from PIL import Image
                import io
                self.name, self.run, self.pil, self.io = "Pillow", self.pillow, Image, io
                return
            except Exception:
                pass
        try:
            import gi
            gi.require_version("GdkPixbuf", "2.0")
            from gi.repository import GdkPixbuf, GLib
            self.name, self.run, self.gdk, self.glib = "gdk-pixbuf", self.pixbuf, GdkPixbuf, GLib
        except Exception:
            pass

    def turbo(self, src, stride, w, h):
        need = self.t.tjBufSize(w, h, 2)
        if self.buf is None or len(self.buf) < need:
            self.buf = C.create_string_buffer(need)
        p, n = C.c_void_p(C.addressof(self.buf)), C.c_ulong(len(self.buf))
        if self.t.tjCompress2(self.h, src, w, stride, h, 3, C.byref(p), C.byref(n), 2, self.q, 1024) != 0:   # BGRX, 4:2:0, into this buffer alone
            raise Refused("stream_failed", "libjpeg-turbo wrote no picture of %dx%d" % (w, h))
        return p.value, n.value

    def pillow(self, src, stride, w, h):
        im, out = self.pil.frombuffer("RGB", (w, h), (C.c_char * (stride * h)).from_address(src), "raw", "BGRX", stride, 1), self.io.BytesIO()
        im.save(out, "JPEG", quality=self.q, subsampling=2)
        return out.getvalue(), out.tell()

    def pixbuf(self, src, stride, w, h):
        px, raw = b"".join(C.string_at(src + y * stride, w * 4) for y in range(h)), bytearray(w * h * 3)
        raw[0::3], raw[1::3], raw[2::3] = px[2::4], px[1::4], px[0::4]
        pb = self.gdk.Pixbuf.new_from_bytes(self.glib.Bytes.new(bytes(raw)), self.gdk.Colorspace.RGB, False, 8, w, h, w * 3)
        ok, b = pb.save_to_bufferv("jpeg", ["quality"], [str(self.q)])
        if not ok:
            raise Refused("stream_failed", "gdk-pixbuf wrote no picture of %dx%d" % (w, h))
        return bytes(b), len(b)


# ── the stream ──
class Stream:
    def __init__(self, req):
        self.fps, self.max_side, self.region = float(req["fps"]), req.get("maxSide"), req.get("region")
        self.jpeg = req["form"] == "jpeg"
        self.pictures = Pictures(req["file"], req["bell"], int(req["slots"]), int(req["slotBytes"]))
        not_ = tuple(req.get("not") or ())   # for the suite: ways left out, as on a machine that has them not
        self.screen = Screen(lambda: finish("display"), not_)
        self.encoder = Encoder(int(req.get("quality") or 85), not_) if self.jpeg else None
        if self.jpeg and not self.encoder.name:
            raise Refused("stream_unavailable", "this machine has nothing that writes a JPEG (libjpeg-turbo, Pillow, gdk-pixbuf): bare pixels need none (--format bgr, --shared)")
        self.scaler = Scaler(not_) if self.max_side else None
        self.canvas, self.small, self.plan, self.told, self.moved, self.asks = None, None, None, 0.0, False, IN_A_ROW
        self.take(req["plan"])

    def take(self, plan):
        self.answered = plan == self.plan   # the hub read the windows again and they are as they were: what does not fit is not asked about once more until X tells of a change
        self.plan = plan
        self.screen.watch([m["id"] for m in plan["members"]])
        self.dirty, self.moved = True, False

    def buffer(self, name, size):
        b = getattr(self, name)
        if b is None or len(b) < size:
            b = C.create_string_buffer(size)
            setattr(self, name, b)
        return C.addressof(b)

    def misfit(self):
        """A window is not as the plan says: the hub is to read them again, unless it just did and found nothing else."""
        self.moved = self.moved or not self.answered

    def compose(self, rx, ry, rw, rh):
        """The rectangle rx,ry rw*rh of the window's screenshot → (address, bytes a row), black where no window stands; None = windows that
        should stand there gave no pixels."""
        ox, oy, parts, whole, lost = self.plan["origin"]["x"], self.plan["origin"]["y"], [], False, False
        for m in reversed(self.plan["members"]):   # from the top down, until one covers all of it
            g = self.screen.geometry(m["id"])
            if g is None:
                lost = True
                self.misfit()
                continue
            if g[2] == 0:
                continue   # a window for input alone has no pixels: what stands below it is what is seen
            if (g[0], g[1]) != (m["w"], m["h"]):
                self.misfit()
            mx, my = m["x"] - ox - rx, m["y"] - oy - ry
            x0, y0, x1, y1 = max(0, mx), max(0, my), min(rw, mx + g[0]), min(rh, my + g[1])
            if x1 <= x0 or y1 <= y0:
                continue
            parts.append((m["id"], g[2], x0 - mx, y0 - my, x1 - x0, y1 - y0, x0, y0))
            if (x0, y0, x1, y1) == (0, 0, rw, rh):
                whole = True
                break
        if whole and len(parts) == 1:
            p = parts[0]
            return self.screen.grab(*p[:6])
        to, row = self.buffer("canvas", rw * rh * 4), rw * 4
        if not whole:
            C.memset(to, 0, rw * rh * 4)
        some = False
        for p in reversed(parts):
            got = self.screen.grab(*p[:6])
            if got is None:
                self.misfit()
                continue
            some = True
            src, stride = got
            for y in range(p[5]):
                C.memmove(to + (p[7] + y) * row + p[6] * 4, src + y * stride, p[4] * 4)
        return (to, row) if some or not (parts or lost) else None   # no window stands in the rectangle: that is black, and no reason to look again

    def shoot(self):
        """One picture into the file; False = there is none just now (the windows changed under it, or nothing in it did)."""
        rx, ry, rw, rh = self.region or (0, 0, self.plan["w"], self.plan["h"])
        if not (0 < rw <= SIDE_MAX and 0 < rh <= SIDE_MAX):
            return False
        at = time.time_ns()
        self.screen.read_again()
        got = self.compose(rx, ry, rw, rh)
        if got is None:
            self.misfit()
            return False
        src, stride = got
        scale = min(1.0, self.max_side / max(rw, rh)) if self.max_side else 1.0
        w, h = rw, rh
        if scale < 1:
            if not self.scaler.name:
                raise Refused("stream_unavailable", "this machine has nothing that makes a picture smaller (libyuv, Pillow): leave --max-side off")
            w, h = max(1, round(rw * scale)), max(1, round(rh * scale))
            to = self.buffer("small", w * h * 4) if self.jpeg else self.pictures.slot(w * h * 4)
            self.scaler.run(src, stride, rw, rh, to, w, h)
            src, stride = to, w * 4
        if self.jpeg:
            if self.screen.xd is None and self.same(src, stride, w, h):
                return False
            data, size = self.encoder.run(src, stride, w, h)
            C.memmove(self.pictures.slot(size, size // 4), data, size)
            self.pictures.put(w, h, 0, JPEG, size, scale, rx, ry, at)
            return True
        size = stride * h
        if scale >= 1:
            C.memmove(self.pictures.slot(size), src, size)
        if self.screen.xd is None:   # nobody tells of a change: the same pixels as the last picture are no new one
            r, before = self.pictures.last()
            if r is not None and (r.w, r.h, r.stride) == (w, h, stride) and libc.memcmp(before, self.pictures.slot(size), size) == 0:
                return False
        self.pictures.put(w, h, stride, BGRX, size, scale, rx, ry, at)
        return True

    def same(self, src, stride, w, h):
        b, size = getattr(self, "before", None), stride * h
        if b is not None and b[1:] == (w, h, stride) and libc.memcmp(C.addressof(b[0]), src, size) == 0:
            return True
        keep = b[0] if b is not None and len(b[0]) == size else C.create_string_buffer(size)
        C.memmove(keep, src, size)
        self.before = (keep, w, h, stride)
        return False

    def may_tell(self):
        return self.told + (AGAIN if self.asks >= 1 else 1 / A_SECOND)

    def tell(self, now):
        if self.moved and now >= self.may_tell():
            self.asks = max(0.0, min(IN_A_ROW, self.asks + (now - self.told) * A_SECOND) - 1)
            self.told, self.moved = now, False
            say({"changed": True})

    def run(self):
        """The first picture, said; then one whenever a window has changed, never more than `fps` a second, the newest always."""
        for i in range(40):
            if self.shoot():
                break
            time.sleep(0.05)
        r, _ = self.pictures.last()
        if r is None:
            raise Refused("screenshot_failed", "the window gave no pixels")
        say({"ok": True, "w": r.w, "h": r.h, "grab": "shared memory" if self.screen.xe is not None else "socket", "told": "damage" if self.screen.xd is not None else "compare",
             "scaler": self.scaler.name if self.scaler else None, "encoder": self.encoder.name if self.encoder else None})
        step, line, self.dirty = 1.0 / self.fps, b"", False
        due = time.monotonic() + step
        while True:
            drew, moved = self.screen.events()
            self.answered = self.answered and not moved
            self.dirty, self.moved, now = self.dirty or drew or self.screen.xd is None, self.moved or moved, time.monotonic()
            self.tell(now)
            wait = [due - now] if self.dirty else []   # a picture that is due waits for nothing, and the hub is still heard before each one
            if self.moved:
                wait.append(self.may_tell() - now)
            self.screen.x.XFlush(self.screen.d)
            ready, _, _ = select.select([self.screen.fd, 0], [], [], max(0.0, min(wait)) if wait else None)
            if 0 in ready:
                got = os.read(0, 65536)
                if not got:
                    finish("hub")
                line += got
                while b"\n" in line:
                    one, line = line.split(b"\n", 1)
                    q = json.loads(one or b"{}")
                    if q.get("end"):
                        finish("asked")
                    if q.get("there"):
                        self.screen.x.XSync(self.screen.d, 0)   # a display that hangs gives no answer here (nor any event: without this it looked like a window at rest)
                        say({"there": True})
                    if q.get("plan"):
                        self.take(q["plan"])
            if self.dirty and time.monotonic() >= due:
                due, self.dirty = time.monotonic() + step, False
                self.shoot()


def finish(why):
    """The one end of this process: the file is emptied and gone before anything else is said. A second word in the middle of it (a login
    that ends sends SIGTERM and SIGHUP) waits: ended there, the process left its file and its pixels behind."""
    for s in ENDS:
        signal.signal(s, signal.SIG_IGN)
    if ONE["over"]:
        os._exit(0)
    ONE["over"] = True
    p = ONE["pictures"]
    if p is not None:
        n = p.seq
        p.empty()
        say({"bye": True, "why": why, "pictures": n})
    os._exit(0)


def sweep(path):
    """What a killed helper left: emptied, for a reader that still has it mapped, and removed → how many pictures it had made."""
    n = 0
    try:
        if path.endswith(".pictures"):
            fd = os.open(path, os.O_RDWR | os.O_NOFOLLOW)
            size = os.fstat(fd).st_size
            if size > PAGE and os.pread(fd, 8, 0) == b"VSPICT01":
                n = int.from_bytes(os.pread(fd, 8, 16), "little")
                os.pwrite(fd, bytes(8), 16)
                libc.fallocate(fd, 3, C.c_long(PAGE), C.c_long(size - PAGE))
                os.pwrite(fd, ENDED.to_bytes(4, "little"), 12)
        os.unlink(path)
    except OSError:
        pass
    return n


def main():
    for s in ENDS:
        signal.signal(s, lambda *_a: finish("signal"))
    try:
        os.nice(5)   # the person's own programs, and the one that is streamed, come first
    except OSError:
        pass
    line = b""
    while not line.endswith(b"\n"):   # by the descriptor: what follows the first line is read by the loop below, from the same place
        c = os.read(0, 1)
        if not c:
            return
        line += c
    try:
        req = json.loads(line)
        if req.get("sweep"):
            say({"swept": {f: sweep(f) for f in req["sweep"]}})
            return
        Stream(req).run()
    except Exception as e:
        if isinstance(e, OSError) and e.errno in (errno.ENOSPC, errno.EDQUOT):
            e = no_room(e)   # full before the first page of the file, or its name, had a place
        say({"ok": False, "code": e.code, "why": str(e)} if isinstance(e, Refused) else {"ok": False, "code": "stream_failed", "why": "%s: %s" % (type(e).__name__, e)})
    finish("failed")


if __name__ == "__main__":
    main()
