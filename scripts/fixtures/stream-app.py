#!/usr/bin/env python3
"""A GTK 3 window that MOVES (scripts/test-window-dialog.mjs, a window streamed to an agent): argv = title, width, height, times a second
(0 = it stands still). Its first row says WHEN it was drawn: 52 blocks of 16x16 px, white = 1, the lowest bit first, microseconds
since 1970 — so a reader of a picture knows how old it is. A white square of 20x20 px stands at 300,200. Prints `READY <pid> <xid>`,
`CLICK <x> <y>`; stdin: `size <w> <h>` · `tick` (one change) · `menu <x> <y>` / `unmenu` (a second window of the app) · `quit`."""
import os
import sys
import time

import gi
gi.require_version("Gtk", "3.0")
gi.require_version("Gdk", "3.0")
gi.require_version("GdkX11", "3.0")
from gi.repository import Gtk, Gdk, GdkX11, GLib  # noqa: E402,F401

TITLE, W, H, HZ = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4])
S = {"n": 0, "menu": None}


def say(*p):
    print(" ".join(str(x) for x in p), flush=True)


def draw(w, cr):
    n = S["n"]
    cr.set_source_rgb((n % 50) / 50.0, 0.3, 0.5)
    cr.paint()
    cr.set_source_rgb(0.1, 0.8, 0.2)
    cr.rectangle((n * 7) % max(1, w.get_allocated_width() - 100), 260, 100, 100)
    cr.fill()
    t = time.time_ns() // 1000
    cr.set_source_rgb(0, 0, 0)
    cr.rectangle(0, 0, 52 * 16, 16)
    cr.fill()
    cr.set_source_rgb(1, 1, 1)
    for i in range(52):
        if t >> i & 1:
            cr.rectangle(i * 16, 0, 16, 16)
    cr.rectangle(300, 200, 20, 20)
    cr.fill()
    return True


win = Gtk.Window(title=TITLE)
win.set_decorated(False)
win.set_default_size(W, H)
area = Gtk.DrawingArea()
area.add_events(Gdk.EventMask.BUTTON_PRESS_MASK)
area.connect("draw", draw)
area.connect("button-press-event", lambda _w, e: say("CLICK", int(e.x), int(e.y)) or True)
win.add(area)
win.connect("destroy", Gtk.main_quit)


def tick():
    S["n"] += 1
    area.queue_draw()
    return True


def told(_ch, _cond):
    q = sys.stdin.readline().split()
    if not q or q[0] == "quit":
        Gtk.main_quit()
        return False
    if q[0] == "size":
        win.resize(int(q[1]), int(q[2]))
    elif q[0] == "tick":
        tick()
    elif q[0] == "menu":
        S["menu"] = m = Gtk.Window(type=Gtk.WindowType.POPUP, title=TITLE + " menu")
        m.set_default_size(300, 200)
        m.move(int(q[1]), int(q[2]))
        m.add(Gtk.Label(label="a menu"))
        m.show_all()
    elif q[0] == "unmenu" and S["menu"]:
        S["menu"].destroy()
        S["menu"] = None
    return True


GLib.io_add_watch(0, GLib.IO_IN | GLib.IO_HUP, told)
win.show_all()
say("READY", os.getpid(), win.get_window().get_xid())
if HZ:
    GLib.timeout_add(int(1000 / HZ), tick)
Gtk.main()
