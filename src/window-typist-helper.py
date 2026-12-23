#!/usr/bin/env python3
"""The keys a typed text borrows on ONE X display (src/window-typist.js, B-7baf).

The keyboard map of a display lacks most characters. This helper binds the ones a text needs to keys that are EMPTY, all of
them before the typing program starts, and gives the keys back afterwards. It types nothing itself.

One JSON line in, one out:
  {"text": "...", "secret": bool}  bind the first batch    -> {"ok": true, "upto": n}   n characters may be typed now
  {"next": true}                   they were typed          -> the same, for the following batch
  {"end": true}                    the text is over         -> {"ok": bool, "moved": bool}
  {"sweep": true}                  give back what a killed helper left, and end
`moved` = a key the batch needed no longer holds its character (somebody changed the map), so what was typed may be wrong.
{"ok": false, "why": ...} = nothing was bound. {"bye": true} = every key is given back and this process ends. The answer to a text
says `room` too: how many keys of this display can be lent at all, the same whatever the text holds (0 = none).

A key moves to another character only GAP after its last use. After a text the keys stand HOLD more (HOLD_SECRET after a
vault value): a window reads the map only when it handles a press, and a slow one must still find the character. Then they are
blanked and the process ends. They are blanked too when stdin closes (the hub is gone), on SIGTERM / SIGINT / SIGHUP (at
once), and when the hub says nothing for GUARD. What is borrowed is written on the root window, so the next helper gives back
what a killed one left. A blank touches only a key that still holds exactly what was put there. The text comes on stdin and
is written nowhere; no line of output names a character."""
import ctypes as C
import ctypes.util
import json
import os
import select
import signal
import sys
import time

OPT = json.loads(sys.argv[1])
POOL = OPT["pool"]
GAP, HOLD, HOLD_SECRET, GUARD = (OPT[k] / 1000.0 for k in ("gap", "hold", "holdSecret", "guard"))


def say(o):
    """One write, no buffered stdout: a stop signal that comes in the middle of an answer says `bye` from its handler too."""
    try:
        os.write(1, (json.dumps(o) + "\n").encode())
    except OSError:
        pass  # nobody listens any more: stdin says so too


def fail(why):
    say({"ok": False, "why": why})
    say({"bye": True})
    sys.exit(0)


try:
    x = C.CDLL("libX11.so.6")
except OSError:
    try:
        x = C.CDLL(ctypes.util.find_library("X11") or "libX11.so")
    except OSError:
        fail("libX11 is not on this machine")
D, L, I, P = C.c_void_p, C.c_ulong, C.c_int, C.POINTER
x.XOpenDisplay.restype, x.XOpenDisplay.argtypes = D, [C.c_char_p]
x.XRootWindow.restype, x.XRootWindow.argtypes = L, [D, I]
x.XInternAtom.restype, x.XInternAtom.argtypes = L, [D, C.c_char_p, I]
x.XDisplayKeycodes.argtypes = [D, P(I), P(I)]
x.XGetKeyboardMapping.restype, x.XGetKeyboardMapping.argtypes = P(L), [D, C.c_ubyte, I, P(I)]
x.XChangeKeyboardMapping.argtypes = [D, I, I, P(L), I]
x.XChangeProperty.argtypes = [D, L, L, L, I, I, D, I]
x.XDeleteProperty.argtypes = [D, L, L]
x.XGetWindowProperty.argtypes = [D, L, L, C.c_long, C.c_long, I, L, P(L), P(I), P(L), P(L), P(D)]
x.XFree.argtypes = [D]
x.XSync.argtypes = [D, I]
x.XGrabServer.argtypes = [D]
x.XUngrabServer.argtypes = [D]
CARDINAL = 6
STOPS = (signal.SIGTERM, signal.SIGINT, signal.SIGHUP)

dpy = x.XOpenDisplay(None)
if not dpy:
    fail("no X display reachable")
root = x.XRootWindow(dpy, 0)  # of screen 0, whichever screen DISPLAY names: the map is the server's, and the next helper reads there
PROP = x.XInternAtom(dpy, b"_VIBESPACE_BORROWED_KEYS", 0)
_lo, _hi = I(), I()
x.XDisplayKeycodes(dpy, C.byref(_lo), C.byref(_hi))
LO, HI = _lo.value, _hi.value

mine = {}      # key -> (keysym, its first two columns as the server answers them): what this helper put there
batch = set()  # (key, column, keysym) of every wide character of the batch being typed, on a key of ours or not
dirty = False  # a vault value's character may stand on a key of ours
last = 0.0     # when a key of ours may last have been pressed


def rows():
    w = I()
    m = x.XGetKeyboardMapping(dpy, LO, HI - LO + 1, C.byref(w))
    n = w.value
    r = {LO + i: tuple(int(m[i * n + j]) for j in range(n)) for i in range(HI - LO + 1)}
    x.XFree(m)
    return r


def put(kc, k):
    """Twice the same keysym: a lone alphabetic one puts its LOWER case on the first level (the X protocol's rule)."""
    x.XChangeKeyboardMapping(dpy, kc, 2 if k else 1, (L * 2)(k, k), 1)


def mark(pairs):
    """What is lent, on the root window: (key, keysym) pairs; the next helper gives back each key that still holds its keysym."""
    v = [n for pair in sorted(pairs) for n in pair]
    if v:
        c = (L * len(v))(*v)
        x.XChangeProperty(dpy, root, PROP, CARDINAL, 32, 0, C.cast(c, D), len(v))
    else:
        x.XDeleteProperty(dpy, root, PROP)


def grabbed(fn):
    """Read and change in one step: no other X client's change of the map falls between, and no stop signal of ours."""
    signal.pthread_sigmask(signal.SIG_BLOCK, STOPS)
    x.XGrabServer(dpy)
    try:
        return fn()
    finally:
        x.XUngrabServer(dpy)
        x.XSync(dpy, 0)
        signal.pthread_sigmask(signal.SIG_UNBLOCK, STOPS)


def held(r):
    return {kc: k for kc, (k, two) in mine.items() if r[kc][:2] == two}


def adopt():
    """What a helper that was killed left on this display is ours to give back."""
    global dirty, last
    t, f, n, left, p = L(), I(), L(), L(), D()
    x.XGetWindowProperty(dpy, root, PROP, 0, 64, 0, CARDINAL, C.byref(t), C.byref(f), C.byref(n), C.byref(left), C.byref(p))
    if p.value and f.value == 32:
        r, v, found = rows(), C.cast(p, P(L)), {}
        for i in range(0, int(n.value) - 1, 2):
            kc, k = int(v[i]), int(v[i + 1])
            if k and r.get(kc, (0,))[0] == k:
                found[kc] = (k, r[kc][:2])
        if found:
            dirty, last = True, time.monotonic()  # whoever was typed on them may be late too: they move after the gap, as our own
            mine.update(found)  # in one step: a stop signal gives back all of them, or leaves the note for the next helper
    if p.value:
        x.XFree(p)
        if not mine:
            grabbed(lambda: mark([]))  # what it names is ours no more (a viewer's table replaced the map): the note goes too


def blank():
    global dirty

    def go():
        for kc in held(rows()):
            put(kc, 0)
        mine.clear()
        mark([])

    if mine:
        grabbed(go)
    dirty = False


def keysym(ch):
    o = ord(ch)
    if 0xD800 <= o <= 0xDFFF:
        o = 0xFFFD
    return o if o < 0x100 else 0x1000000 + o


def plan(text, at):
    """The longest run of characters from `at` whose missing ones can have a key each."""
    r = rows()
    h = held(r)
    there = {s for kc, row in r.items() if kc not in h for s in row}
    empty = [kc for kc in POOL if LO <= kc <= HI and not any(r[kc])]
    empty += [kc for kc in sorted(r) if kc not in POOL and not any(r[kc])]  # where a map has filled those of the pool
    room = min(len(POOL), len(h) + len(empty))
    want, n = set(), at
    for ch in text[at:]:
        if ord(ch) > 0x9F:
            k = keysym(ch)
            if k not in there and k not in want:
                if len(want) >= room:
                    break
                want.add(k)
        n += 1
    if not want and n < len(text):
        n = at  # not one key to be had: nothing of the text is typed by this road
    need = sorted(want - set(h.values()))  # in code order: a value's own order is not told
    stale = [kc for kc, k in sorted(h.items()) if k not in want]
    return h, empty[:room - len(h)], room, need, stale, n


def bind(text, at, secret):
    global batch, dirty
    wipe = dirty  # a key a vault value no longer needs is blanked, never kept for later (an agent's keys stay under a value that needs none)

    def go():
        h, empty, room, need, stale, n = plan(text, at)
        if stale and (wipe or len(need) > len(empty)) and time.monotonic() < last + GAP:
            return None  # a key has to move, and its last press is too young: once more after the gap
        new = dict(zip(empty + stale, need))
        keep = {kc: k for kc, k in h.items() if kc not in new and not (wipe and kc in stale)}
        ours = {**keep, **new}
        mine.clear()
        mark(set(h.items()) | set(new.items()))  # before the first change, the old holders and the new: killed anywhere, the next helper knows
        for kc in h:
            if kc not in ours:
                put(kc, 0)
        for kc, k in new.items():
            put(kc, k)
        x.XSync(dpy, 0)
        r = rows()
        mine.update({kc: (k, r[kc][:2]) for kc, k in ours.items()})
        mark(ours.items())  # the old holders are blank now: a key of somebody else is not named any longer
        wide = {keysym(ch) for ch in text[at:n] if ord(ch) > 0x9F}
        return {(kc, j, k) for kc, row in r.items() for j, k in enumerate(row) if k in wide}, n, room

    done = grabbed(go)
    while done is None:
        time.sleep(max(0.0, last + GAP - time.monotonic()))
        done = grabbed(go)
    batch, n, room = done
    dirty = secret and any(kc in mine for kc, _, _ in batch)
    return n, room


def leave(*_):
    blank()
    say({"bye": True})
    os._exit(0)


for s in STOPS:
    signal.signal(s, leave)
adopt()
say({"hello": True})  # from here on a key may be bound: a hub that loses this process sweeps after it
text, at, secret, buf = "", 0, False, b""
until = time.monotonic() + GUARD
while True:
    if b"\n" not in buf:
        if not select.select([0], [], [], max(0.0, until - time.monotonic()))[0]:
            break  # the hold is over, or the hub has said nothing for GUARD
        got = os.read(0, 65536)
        if not got:
            if mine:
                time.sleep(HOLD_SECRET)
            break  # the hub is gone
        buf += got
        continue
    line, buf = buf.split(b"\n", 1)
    q = json.loads(line.decode("utf-8"))
    if "sweep" in q:
        break
    still = True
    if "text" in q:
        text, at, secret = q["text"], 0, bool(q.get("secret"))
    else:
        last = time.monotonic()
        r = rows()
        still = all(r[kc][j:j + 1] == (k,) for kc, j, k in batch)
    if "end" in q or not still:
        text, batch = "", set()
        say({"ok": still, "moved": not still})
        until = time.monotonic() + (HOLD_SECRET if dirty else HOLD)
        continue
    n, room = bind(text, at, secret)
    if n > at:
        until = time.monotonic() + GUARD
        say({"ok": True, "upto": n, "room": room})
    else:
        until = time.monotonic() + (HOLD_SECRET if dirty else HOLD)
        say({"ok": False, "why": "this display's keyboard map has no empty key to borrow", "room": room})
    at = n
blank()
say({"bye": True})
