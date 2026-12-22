#!/usr/bin/env python3
"""A WINDOW THAT STATES ANOTHER SIZE THAN THE ONE IT HAS, for scripts/test-desktop-display.mjs §5 (g). Python 3 + ctypes over
libX11.so.6, no package. It makes, with no load and no race, the state an X toolkit program such as xterm is left in when it took a
late notice for a refusal (xpra's issue 5074): the X window stands at the grid's size (80x24 cells of 6x13, 484x316), its
WM_NORMAL_HINTS say one cell (10x17). It forms what the refusal LEAVES, never the late notice itself.
Two windows, one after the other, each unmanaged when it asks to be mapped:
  grid   484x316, stating 10x17 — the case
  plain  304x199, stating 304x199 — a healthy window; the manager took it AFTER the first, so all it had to do for the first is done
A window counts as taken when it was reparented and then mapped: what the manager does to its size at that moment came before.
One JSON line on stdout: {"grid": {"stated": [w, h], "before": [w, h], "after": [w, h]}, "plain": {…}}, or {"error": why} (exit 1);
an X error ends it by libX11's own words on stderr, with no JSON.
"""
import ctypes
import json
import select
import sys
import time
from ctypes import POINTER, Structure, Union, byref, c_char_p, c_int, c_long, c_uint, c_ulong, c_void_p

BOUND_S = 20  # the wait for a window manager to take both windows; past it the answer is a named error (the suite's own bound ends the rest)
STRUCTURE_NOTIFY = 1 << 17
MAP_NOTIFY, REPARENT_NOTIFY = 19, 21
P_SIZE, P_MIN_SIZE, P_RESIZE_INC, P_BASE_SIZE = 1 << 3, 1 << 4, 1 << 6, 1 << 8


class SizeHints(Structure):
    _fields_ = [("flags", c_long)] + [(n, c_int) for n in (
        "x", "y", "width", "height", "min_width", "min_height", "max_width", "max_height", "width_inc", "height_inc",
        "min_aspect_x", "min_aspect_y", "max_aspect_x", "max_aspect_y", "base_width", "base_height", "win_gravity")]


class Notify(Structure):  # the head XMapEvent and XReparentEvent share
    _fields_ = [("type", c_int), ("serial", c_ulong), ("send_event", c_int), ("display", c_void_p), ("event", c_ulong), ("window", c_ulong)]


class Event(Union):
    _fields_ = [("type", c_int), ("notify", Notify), ("pad", c_long * 24)]


def say(what, code):
    print(json.dumps(what), flush=True)
    sys.exit(code)


try:
    X = ctypes.CDLL("libX11.so.6")
except OSError as e:
    say({"error": "libX11.so.6 is not loadable: %s" % e}, 1)
X.XOpenDisplay.restype, X.XOpenDisplay.argtypes = c_void_p, [c_char_p]
X.XDefaultRootWindow.restype, X.XDefaultRootWindow.argtypes = c_ulong, [c_void_p]
X.XConnectionNumber.argtypes = X.XPending.argtypes = [c_void_p]
X.XCreateSimpleWindow.restype = c_ulong
X.XCreateSimpleWindow.argtypes = [c_void_p, c_ulong, c_int, c_int, c_uint, c_uint, c_uint, c_ulong, c_ulong]
X.XStoreName.argtypes = [c_void_p, c_ulong, c_char_p]
X.XSetWMNormalHints.argtypes = [c_void_p, c_ulong, POINTER(SizeHints)]
X.XSelectInput.argtypes = [c_void_p, c_ulong, c_long]
X.XMapWindow.argtypes = [c_void_p, c_ulong]
X.XNextEvent.argtypes = [c_void_p, POINTER(Event)]
X.XSync.argtypes = [c_void_p, c_int]
X.XGetGeometry.argtypes = [c_void_p, c_ulong, POINTER(c_ulong), POINTER(c_int), POINTER(c_int),
                           POINTER(c_uint), POINTER(c_uint), POINTER(c_uint), POINTER(c_uint)]

dpy = X.XOpenDisplay(None)
if not dpy:
    say({"error": "the display does not open"}, 1)
root = X.XDefaultRootWindow(dpy)
end = time.monotonic() + BOUND_S


def size_of(win):
    r, x, y, w, h, b, d = c_ulong(), c_int(), c_int(), c_uint(), c_uint(), c_uint(), c_uint()
    if not X.XGetGeometry(dpy, win, byref(r), byref(x), byref(y), byref(w), byref(h), byref(b), byref(d)):
        say({"error": "a window has no geometry"}, 1)
    return [w.value, h.value]


def window(name, size, stated):
    win = X.XCreateSimpleWindow(dpy, root, 0, 0, size[0], size[1], 0, 0, 0xffffff)
    X.XStoreName(dpy, win, name)
    # xterm's own words at the shipped font: a cell of 6x13, a base of 4x4, no window under one cell
    hints = SizeHints(flags=P_SIZE | P_MIN_SIZE | P_RESIZE_INC | P_BASE_SIZE, width=stated[0], height=stated[1], min_width=10, min_height=17,
                      width_inc=6, height_inc=13, base_width=4, base_height=4)
    X.XSetWMNormalHints(dpy, win, byref(hints))
    X.XSelectInput(dpy, win, STRUCTURE_NOTIFY)
    X.XSync(dpy, 0)
    return {"win": win, "stated": list(stated), "before": size_of(win)}


def taken(row, name):
    X.XMapWindow(dpy, row["win"])
    X.XSync(dpy, 0)
    reparented, ev = False, Event()
    while True:
        while X.XPending(dpy):
            X.XNextEvent(dpy, byref(ev))
            if ev.type == REPARENT_NOTIFY and ev.notify.window == row["win"]:
                reparented = True
            elif ev.type == MAP_NOTIFY and ev.notify.window == row["win"] and reparented:
                return
        left = end - time.monotonic()
        if left <= 0:
            say({"error": "the %s window was not taken by a window manager within %d s (%s)" % (
                name, BOUND_S, "reparented, never mapped" if reparented else "never reparented")}, 1)
        select.select([X.XConnectionNumber(dpy)], [], [], left)


grid = window(b"vs-one-cell-hint", (484, 316), (10, 17))
taken(grid, "grid")
plain = window(b"vs-own-size", (304, 199), (304, 199))
taken(plain, "plain")
X.XSync(dpy, 0)
say({n: {"stated": r["stated"], "before": r["before"], "after": size_of(r["win"])} for n, r in (("grid", grid), ("plain", plain))}, 0)
