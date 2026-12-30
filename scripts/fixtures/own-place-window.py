#!/usr/bin/env python3
# A PROGRAM THAT ASKS FOR A PLACE OF ITS OWN (lane pinned-place): GTK 3, a NORMAL resizable main window that asks for
# its place once it is shown (what a program does that centres or restores itself), so it reaches xpra as the program's own word.
# The picture: a red 12 px edge, a pale ground, and one blue BUTTON at (40, 40) .. (240, 120) of the window: a screenshot shows whether
# every edge is on screen, a press says where it landed.
# argv: CLICKS TRIGGER TITLE WxH+X+Y
#   CLICKS   every button press, one line: <window title> <x> <y> (in the window), <x_root> <y_root>
#   TRIGGER  a file read every 100 ms, then removed: `move X Y .` the program asks for that place again (`move X Y last .`
#            its newest window); `second WxH+X+Y .` a second NORMAL window at a place of its own; `heard .` writes to CLICKS
#            where the main window was last TOLD it stands (its last configure-event): `heard <w>x<h>+<x>+<y>`; `quit .`
import os, re, sys, gi
os.environ['GDK_BACKEND'] = 'x11'  # X only: an unset WAYLAND_DISPLAY still reaches the person's own session
gi.require_version('Gtk', '3.0')
from gi.repository import Gtk, Gdk, GLib
clicks, trigger, title, geom = sys.argv[1:5]
def rect(s):
    m = re.match(r'^(\d+)x(\d+)\+(-?\d+)\+(-?\d+)$', s)
    return [int(v) for v in m.groups()]
def window(name, at, ground):
    w, h, x, y = rect(at)
    win = Gtk.Window(title=name)
    win.set_default_size(w, h)
    da = Gtk.DrawingArea()
    da.add_events(Gdk.EventMask.BUTTON_PRESS_MASK)
    def draw(wd, cr):
        a = wd.get_allocation()
        cr.set_source_rgb(0.9, 0.1, 0.1); cr.paint()
        cr.set_source_rgb(*ground); cr.rectangle(12, 12, a.width - 24, a.height - 24); cr.fill()
        cr.set_source_rgb(0.1, 0.3, 0.8); cr.rectangle(40, 40, 200, 80); cr.fill()
        return False
    def press(wd, ev):
        with open(clicks, 'a') as f: f.write('%s %d %d %d %d\n' % (name, ev.x, ev.y, ev.x_root, ev.y_root))
        return True
    da.connect('draw', draw); da.connect('button-press-event', press)
    win.add(da)
    win.show_all()
    win.move(x, y)  # asked once it is shown: before that GTK's own hint states +0+0 whatever was asked, and xpra believes the hint (measured)
    return win
main = window(title, geom, (0.92, 0.95, 1.0))
main.connect('destroy', Gtk.main_quit)
heard = []
main.connect('configure-event', lambda wd, ev: heard.append((ev.width, ev.height, ev.x, ev.y)) and False)
kept = [main]
def poll():
    try: words = open(trigger).read().split()
    except OSError: return True
    if not words or words[-1] != '.': return True  # written but not yet whole
    os.unlink(trigger)
    if words[0] == 'move': kept[-1 if words[-2] == 'last' else 0].move(int(words[1]), int(words[2]))
    elif words[0] == 'second': kept.append(window(title + '-second', words[1], (0.95, 0.9, 0.8)))
    elif words[0] == 'heard':
        with open(clicks, 'a') as f: f.write('heard %dx%d+%d+%d\n' % (heard[-1] if heard else (0, 0, -1, -1)))
    elif words[0] == 'quit': Gtk.main_quit()
    return True
GLib.timeout_add(100, poll)
Gtk.main()
