"""A stand-in for `ctypes` + libX11: ONE display's keyboard map, kept in the JSON file DISPLAY names.

scripts/test-window-typist.mjs lays this file down as the package `ctypes` (PYTHONPATH) for the real
src/window-typist-helper.py, so the helper's laws are read with no X server. It holds only the calls that helper makes, and
the one rule of the X protocol it depends on: a LONE alphabetic keysym puts its lower case on the first level. The real
libX11 on a real display is read by scripts/test-window-targets.mjs.

The file: {"map": {"<keycode>": [keysym, ...]}, "prop": [n, ...] | null, "log": [[monotonic seconds, keycode, keysym, the key was
named on the root window at that moment, the change was made under a server grab], ...], "stop": where a stop signal comes to the
process: "change" = right after the first change of the map, "note" = in the middle of reading the root window's note}"""
import json
import os
import signal
import time

PATH = os.environ["DISPLAY"]
GRAB = {"on": False}
ROOT = 2  # the root window of screen 0, where the note stands


class _Cell:
    def __init__(self, value):
        self.value = value


class _Type:
    def __init__(self, zero=0):
        self.zero = zero

    def __call__(self):
        return _Cell(self.zero)

    def __mul__(self, _n):
        return lambda *v: list(v)


c_int = c_ulong = c_long = c_ubyte = _Type()
c_void_p = c_char_p = _Type(None)


def POINTER(t):
    return t


def byref(c):
    return c


def cast(c, _t):
    return c.value if isinstance(c, _Cell) else c


def _load():
    with open(PATH, encoding="utf-8") as f:
        return json.load(f)


def _save(s):
    tmp = "%s.%d" % (PATH, os.getpid())
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(s, f)
    os.replace(tmp, PATH)


def _stop():
    os.kill(os.getpid(), signal.SIGTERM)


class _Note(list):
    """The note as the helper reads it, number by number: a stop signal comes when the second pair is begun."""

    def __getitem__(self, i):
        if i == 2:
            _stop()
        return list.__getitem__(self, i)


def _case(k):
    """A keysym's (lower, upper) pair, or None when it is no letter with a case."""
    cp = k - 0x1000000 if k >= 0x1000000 else k
    if cp > 0xFF and k < 0x1000000:
        return None
    lo, up = chr(cp).lower(), chr(cp).upper()
    if lo == up or len(lo) != 1 or len(up) != 1:
        return None
    return [ord(c) if ord(c) < 0x100 else 0x1000000 + ord(c) for c in (lo, up)]


def XOpenDisplay(_name):
    return 1 if os.path.exists(PATH) else None


def XRootWindow(_d, screen):
    return ROOT + screen


def XInternAtom(_d, _name, _only):
    return 3


def XDisplayKeycodes(_d, lo, hi):
    keys = sorted(int(k) for k in _load()["map"])
    lo.value, hi.value = keys[0], keys[-1]


def XGetKeyboardMapping(_d, first, count, width):
    m = _load()["map"]
    width.value = w = max([2] + [len(r) for r in m.values()])
    return [n for kc in range(first, first + count) for n in (m.get(str(kc), []) + [0] * w)[:w]]


def XChangeKeyboardMapping(_d, kc, n, syms, _count):
    row = list(syms)[:n]
    if len(row) == 1 and row[0]:
        row = _case(row[0]) or row
    s = _load()
    s["map"][str(kc)] = row if any(row) else []
    s["log"].append([time.monotonic(), kc, row[0], kc in (s["prop"] or [])[::2], GRAB["on"]])
    first = len(s["log"]) == 1
    _save(s)
    if first and s.get("stop") == "change":
        _stop()


def XChangeProperty(_d, w, _p, _type, _format, _mode, data, n):
    if w != ROOT:
        return  # on another screen's root: no helper reads there
    s = _load()
    s["prop"] = list(data)[:n]
    _save(s)


def XDeleteProperty(_d, _w, _p):
    s = _load()
    s["prop"] = None
    _save(s)


def XGetWindowProperty(_d, w, _p, _off, _len, _del, _req, _type, fmt, n, _left, out):
    s = _load()
    v = s.get("prop") if w == ROOT else None
    fmt.value, n.value, out.value = (32, len(v), _Note(v) if s.get("stop") == "note" else list(v)) if v else (0, 0, None)


def XFree(_p):
    pass


def XSync(_d, _discard):
    pass


def XGrabServer(_d):
    GRAB["on"] = True


def XUngrabServer(_d):
    GRAB["on"] = False


class CDLL:
    def __init__(self, name):
        if "X11" not in name:
            raise OSError(name)
        for k, v in globals().items():
            if k.startswith("X"):
                setattr(self, k, v)
