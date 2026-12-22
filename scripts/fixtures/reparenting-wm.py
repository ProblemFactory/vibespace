#!/usr/bin/env python3
"""A SMALL FRAME-DRAWING WINDOW MANAGER for scripts/test-desktop-app-keeper.mjs §13 (g), (h) (B-f633): the suite brings its own, so
no machine needs one installed. Python 3 + ctypes over libX11.so.6, no package. It has the SHAPE measured on the fleet image's
xfwm4 4.18 (docs/design-desktop-apps.md §8 point 8), and only that shape — it is NOT xfwm4:
  - every managed window sits one level down in a depth-1 FRAME with no name and no class, under a 24 px title strip;
  - one mapped, classed 5x5 helper of its own is parked at -1000,-1000 (override-redirect: a move of it is X's own);
  - `wmctrl -i -r <client> -b add,maximized_vert,maximized_horz` makes the frame exactly the root;
  - a maximised frame HOLDS: the app's ask for another size is refused (and answered, ICCCM 4.1.5).
Windows already on the display when it starts are ADOPTED (the keeper starts the app without waiting for the manager), and it
takes the redirect on every FRAME as well as on the root: without that X itself would shrink the app inside a full frame.
It says each act on stdout, after X has it: READY / FRAMED / MAXIMISED / HELD / GRANTED / IGNORED (`[frame-wm] HELD 0x… 300x200`).
Its two switches are the suite's red controls:
  --then-grant    obeys the first maximise, then grants every size and ignores each later maximise
  --loose-frames  takes no redirect on its frames
--probe loads the library and leaves (0: it can run here; 3: it cannot, and why)."""
import ctypes
import sys
from ctypes import POINTER, byref, c_char_p, c_int, c_long, c_uint, c_ulong, c_void_p

THEN_GRANT = "--then-grant" in sys.argv
LOOSE = "--loose-frames" in sys.argv
TITLE = 24
NOTIFY, REDIRECT, STRUCTURE = 1 << 19, 1 << 20, 1 << 17  # Substructure{Notify,Redirect}Mask, StructureNotifyMask
DESTROY_NOTIFY, UNMAP_NOTIFY, MAP_REQUEST, CONFIGURE_NOTIFY, CONFIGURE_REQUEST, CLIENT_MESSAGE = 17, 18, 20, 22, 23, 33
VIEWABLE, OVERRIDE_REDIRECT, XA_ATOM, BAD_ACCESS = 2, 1 << 9, 4, 10

try:
    X = ctypes.CDLL("libX11.so.6")
except OSError as e:
    print("libX11.so.6 is not loadable: %s" % e, flush=True)
    sys.exit(3)
if "--probe" in sys.argv:
    print("ok", flush=True)
    sys.exit(0)


class Attrs(ctypes.Structure):  # XWindowAttributes
    _fields_ = [("x", c_int), ("y", c_int), ("width", c_int), ("height", c_int), ("border_width", c_int), ("depth", c_int),
                ("visual", c_void_p), ("root", c_ulong), ("cls", c_int), ("bit_gravity", c_int), ("win_gravity", c_int),
                ("backing_store", c_int), ("backing_planes", c_ulong), ("backing_pixel", c_ulong), ("save_under", c_int),
                ("colormap", c_ulong), ("map_installed", c_int), ("map_state", c_int), ("all_event_masks", c_long),
                ("your_event_mask", c_long), ("do_not_propagate_mask", c_long), ("override_redirect", c_int), ("screen", c_void_p)]


class SetAttrs(ctypes.Structure):  # XSetWindowAttributes
    _fields_ = [("background_pixmap", c_ulong), ("background_pixel", c_ulong), ("border_pixmap", c_ulong), ("border_pixel", c_ulong),
                ("bit_gravity", c_int), ("win_gravity", c_int), ("backing_store", c_int), ("backing_planes", c_ulong),
                ("backing_pixel", c_ulong), ("save_under", c_int), ("event_mask", c_long), ("do_not_propagate_mask", c_long),
                ("override_redirect", c_int), ("colormap", c_ulong), ("cursor", c_ulong)]


class Changes(ctypes.Structure):  # XWindowChanges
    _fields_ = [("x", c_int), ("y", c_int), ("width", c_int), ("height", c_int), ("border_width", c_int), ("sibling", c_ulong), ("stack_mode", c_int)]


class ClassHint(ctypes.Structure):
    _fields_ = [("res_name", c_char_p), ("res_class", c_char_p)]


class XError(ctypes.Structure):  # XErrorEvent
    _fields_ = [("type", c_int), ("display", c_void_p), ("resourceid", c_ulong), ("serial", c_ulong), ("error_code", ctypes.c_ubyte), ("request_code", ctypes.c_ubyte), ("minor_code", ctypes.c_ubyte)]


def event(*fields):
    """an X event's own struct: the four fields every event starts with, then its own"""
    return type("Ev", (ctypes.Structure,), {"_fields_": [("type", c_int), ("serial", c_ulong), ("send_event", c_int), ("display", c_void_p), *fields]})


class Event(ctypes.Union):
    _fields_ = [("type", c_int),
                ("map", event(("parent", c_ulong), ("window", c_ulong))),
                ("gone", event(("event", c_ulong), ("window", c_ulong))),  # UnmapNotify, DestroyNotify
                ("ask", event(("parent", c_ulong), ("window", c_ulong), ("x", c_int), ("y", c_int), ("width", c_int), ("height", c_int),
                              ("border_width", c_int), ("above", c_ulong), ("detail", c_int), ("value_mask", c_ulong))),
                ("told", event(("event", c_ulong), ("window", c_ulong), ("x", c_int), ("y", c_int), ("width", c_int), ("height", c_int),
                               ("border_width", c_int), ("above", c_ulong), ("override_redirect", c_int))),
                ("msg", event(("window", c_ulong), ("message_type", c_ulong), ("format", c_int), ("data", c_long * 5))),
                ("pad", c_long * 24)]


def fn(name, res, *args):
    """every call is declared: an undeclared one would cut the display pointer to an int"""
    f = getattr(X, name)
    f.restype, f.argtypes = res, args
    return f


D, W = c_void_p, c_ulong
sync = fn("XSync", c_int, D, c_int)
select = fn("XSelectInput", c_int, D, W, c_long)
map_window = fn("XMapWindow", c_int, D, W)
destroy = fn("XDestroyWindow", c_int, D, W)
reparent = fn("XReparentWindow", c_int, D, W, W, c_int, c_int)
move_resize = fn("XMoveResizeWindow", c_int, D, W, c_int, c_int, c_uint, c_uint)
attrs_of = fn("XGetWindowAttributes", c_int, D, W, POINTER(Attrs))
plain_window = fn("XCreateSimpleWindow", W, D, W, c_int, c_int, c_uint, c_uint, c_uint, c_ulong, c_ulong)
atom = fn("XInternAtom", c_ulong, D, c_char_p, c_int)

d = fn("XOpenDisplay", D, c_char_p)(None)
if not d:
    print("[frame-wm] no X display to manage", flush=True)
    sys.exit(1)
root = fn("XDefaultRootWindow", W, D)(d)
taken = []  # a BadAccess on the root's redirect: another window manager has this display


def on_error(_d, e):  # a window that went away between its event and our act is an error X reports, never an end of this process
    if e.contents.error_code == BAD_ACCESS:
        taken.append(1)
    return 0


HANDLER = ctypes.CFUNCTYPE(c_int, c_void_p, POINTER(XError))
handler = HANDLER(on_error)
fn("XSetErrorHandler", c_void_p, HANDLER)(handler)


def say(*words):
    sync(d, 0)  # said once X has it: a reader of this line looks at the state it names
    print("[frame-wm]", *words, flush=True)


clients = {}  # client window -> its frame: {frame, strip, x, y, w, h: the CLIENT's size, maxed}
STATE = atom(d, b"_NET_WM_STATE", 0)
MAXED = [atom(d, b"_NET_WM_STATE_MAXIMIZED_VERT", 0), atom(d, b"_NET_WM_STATE_MAXIMIZED_HORZ", 0)]


def lay(w):
    """the frame, its title strip and the client as `clients` holds them, and the client told where it is on the root"""
    c = clients[w]
    move_resize(d, c["frame"], c["x"], c["y"], c["w"], c["h"] + TITLE)
    move_resize(d, c["strip"], 0, 0, c["w"], TITLE)
    move_resize(d, w, 0, TITLE, c["w"], c["h"])
    tell(w)


def tell(w):
    c, ev = clients[w], Event()
    ev.told.type, ev.told.display, ev.told.event, ev.told.window = CONFIGURE_NOTIFY, d, w, w
    ev.told.x, ev.told.y, ev.told.width, ev.told.height = c["x"], c["y"] + TITLE, c["w"], c["h"]
    fn("XSendEvent", c_int, D, W, c_int, c_long, POINTER(Event))(d, w, 0, STRUCTURE, byref(ev))


def manage(w):
    a = Attrs()
    if w in clients or not attrs_of(d, w, byref(a)) or a.override_redirect:
        return False
    frame = plain_window(d, root, a.x, a.y, a.width, a.height + TITLE, 0, 0, 0x808080)
    strip = plain_window(d, frame, 0, 0, a.width, TITLE, 0, 0, 0x4060A0)
    select(d, frame, NOTIFY if LOOSE else NOTIFY | REDIRECT)
    fn("XAddToSaveSet", c_int, D, W)(d, w)  # this process ended: X hands the client back to the root
    fn("XSetWindowBorderWidth", c_int, D, W, c_uint)(d, w, 0)
    reparent(d, w, frame, 0, TITLE)
    clients[w] = {"frame": frame, "strip": strip, "x": a.x, "y": a.y, "w": a.width, "h": a.height, "maxed": False}
    lay(w)
    for x in (strip, w, frame):
        map_window(d, x)
    say("FRAMED", hex(w), "in", hex(frame), "%dx%d" % (a.width, a.height))
    return True


def maximise(w):
    c, a = clients[w], Attrs()
    attrs_of(d, root, byref(a))  # the root as it is NOW
    c.update(x=0, y=0, w=a.width, h=a.height - TITLE, maxed=True)
    lay(w)
    fn("XChangeProperty", c_int, D, W, c_ulong, c_ulong, c_int, c_int, POINTER(c_ulong), c_int)(d, w, STATE, XA_ATOM, 32, 0, (c_ulong * 2)(*MAXED), 2)
    say("MAXIMISED", hex(w), "%dx%d" % (a.width, a.height))


def asked(r):
    """a ConfigureRequest: another client's ask for a window's place or size (the app's own, or xdotool's)"""
    w, mask = r.window, r.value_mask
    if w not in clients:  # not ours (not mapped yet, or a frame): as asked
        ch = Changes(r.x, r.y, r.width, r.height, r.border_width, r.above, r.detail)
        fn("XConfigureWindow", c_int, D, W, c_uint, POINTER(Changes))(d, w, mask, byref(ch))
        return
    c = clients[w]
    x, y = r.x if mask & 1 else c["x"], r.y if mask & 2 else c["y"]
    wide, high = r.width if mask & 4 else c["w"], r.height if mask & 8 else c["h"]
    if c["maxed"] and not THEN_GRANT:
        tell(w)
        say("HELD", hex(w), "%dx%d" % (wide, high))
        return
    c.update(x=x, y=y, w=max(1, wide), h=max(1, high))
    lay(w)
    say("GRANTED", hex(w), "%dx%d" % (wide, high))


def left(e, destroyed):
    """a client that went away or hid itself: its frame goes with it. The unmap a reparent makes is the ROOT's event, not the frame's"""
    c = clients.get(e.window)
    if not c or (not destroyed and e.event != c["frame"]):
        return
    del clients[e.window]
    if not destroyed:
        reparent(d, e.window, root, c["x"], c["y"])
    destroy(d, c["frame"])


select(d, root, NOTIFY | REDIRECT)
sync(d, 0)
if taken:
    print("[frame-wm] another window manager holds this display", flush=True)
    sys.exit(1)

sa = SetAttrs(override_redirect=1)
helper = fn("XCreateWindow", W, D, W, c_int, c_int, c_uint, c_uint, c_uint, c_int, c_uint, c_void_p, c_ulong, POINTER(SetAttrs))(d, root, -1000, -1000, 5, 5, 0, 0, 0, None, OVERRIDE_REDIRECT, byref(sa))
fn("XStoreName", c_int, D, W, c_char_p)(d, helper, b"the frame manager's helper")
fn("XSetClassHint", c_int, D, W, POINTER(ClassHint))(d, helper, byref(ClassHint(b"vs-frame-wm", b"VsFrameWm")))
map_window(d, helper)

# the windows already here, read under a grab: none maps between the list and its adoption
grab, ungrab = fn("XGrabServer", c_int, D), fn("XUngrabServer", c_int, D)
grab(d)
r_, p_, kids, n = c_ulong(), c_ulong(), POINTER(c_ulong)(), c_uint()
adopted = 0
if fn("XQueryTree", c_int, D, W, POINTER(W), POINTER(W), POINTER(POINTER(W)), POINTER(c_uint))(d, root, byref(r_), byref(p_), byref(kids), byref(n)):
    for w in [kids[i] for i in range(n.value)]:
        a = Attrs()
        if attrs_of(d, w, byref(a)) and a.map_state == VIEWABLE and manage(w):
            adopted += 1
ungrab(d)
say("READY", "helper", hex(helper), "adopted", adopted)

next_event = fn("XNextEvent", c_int, D, POINTER(Event))
ev = Event()
while True:
    next_event(d, byref(ev))
    if ev.type == MAP_REQUEST:
        if not manage(ev.map.window):
            map_window(d, ev.map.window)
    elif ev.type == CONFIGURE_REQUEST:
        asked(ev.ask)
    elif ev.type in (UNMAP_NOTIFY, DESTROY_NOTIFY):
        left(ev.gone, ev.type == DESTROY_NOTIFY)
    elif ev.type == CLIENT_MESSAGE and ev.msg.message_type == STATE and ev.msg.window in clients:
        add = ev.msg.data[0] == 1 and any(ev.msg.data[i] in MAXED for i in (1, 2))
        if add and not (THEN_GRANT and clients[ev.msg.window]["maxed"]):
            maximise(ev.msg.window)
        else:
            say("IGNORED", hex(ev.msg.window))
