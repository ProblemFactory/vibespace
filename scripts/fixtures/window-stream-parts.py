"""Parts of src/window-stream-helper.py run with no display (scripts/test-window-stream.mjs ③): argv = the helper's file, the part, a path for
its files. A window here is a row of numbers: `World` stands in for the X server. One JSON line on stdout."""
import ctypes as C
import errno
import importlib.util
import json
import os
import signal
import sys
import time

spec = importlib.util.spec_from_file_location("h", sys.argv[1])
h = importlib.util.module_from_spec(spec)
spec.loader.exec_module(h)
part, path = sys.argv[2], sys.argv[3]
real_say, SAID = h.say, []


class World:
    """windows = {id: (w, h, depth, the byte every pixel of it has) or None = gone}; an input-only one has depth 0 and gives no pixels"""
    def __init__(self, windows):
        self.windows, self.xd, self.buf = windows, 1, None

    def watch(self, _ids):
        pass

    def geometry(self, i):
        w = self.windows.get(i)
        return w[:3] if w else None

    def grab(self, i, depth, _x, _y, ww, hh):
        if not depth or not self.windows.get(i):
            return None
        self.buf = C.create_string_buffer(bytes([self.windows[i][3]]) * (ww * hh * 4), ww * hh * 4)
        return C.addressof(self.buf), ww * 4


def stream(windows, members, size=(900, 700)):
    s = h.Stream.__new__(h.Stream)
    s.screen, s.canvas, s.small, s.plan, s.told, s.moved, s.asks = World(windows), None, None, None, 0.0, False, h.IN_A_ROW
    s.take(plan(members, size))
    return s


def plan(members, size=(900, 700)):
    return {"origin": {"x": 0, "y": 0}, "w": size[0], "h": size[1], "members": [dict(zip(("id", "x", "y", "w", "h"), m)) for m in members]}


def seen(s, region):
    """what the rectangle shows: the set of its bytes, or None; and whether the hub is asked for the windows"""
    got = s.compose(*region)
    px = None if got is None else sorted(set(b"".join(C.string_at(got[0] + y * got[1], region[2] * 4) for y in range(region[3]))))
    out, s.moved = [px, s.moved], False
    return out


if part == "compose":
    far, all_ = (600, 400, 200, 200), (0, 0, 900, 700)
    s = stream({1: (900, 700, 24, 7)}, [(1, 0, 0, 900, 700)])
    out = {"inside": seen(s, far)}
    s.screen.windows[1] = (500, 300, 24, 7)                        # it was made smaller: the plan is an old one
    out["smaller"] = seen(s, far)
    s.take(plan([(1, 0, 0, 500, 300)], (500, 300)))                 # …the hub read the windows again
    out["outside"] = seen(s, far)
    s.screen.windows[1] = None                                      # it gives nothing at all, and the hub finds it where it was
    out["lost"] = seen(s, all_)
    s.take(plan([(1, 0, 0, 500, 300)], (500, 300)))
    out["lost, asked"] = seen(s, all_)
    s = stream({1: (900, 700, 24, 7), 2: (900, 700, 0, 0)}, [(1, 0, 0, 900, 700), (2, 0, 0, 900, 700)])
    out["input only"] = seen(s, all_)
    real_say(out)
elif part == "asks":
    h.say = SAID.append
    s = stream({1: (900, 700, 24, 7)}, [(1, 0, 0, 900, 700)])
    t, out = 1000.0, {}

    def unrest(seconds, name):
        global t
        n, t0, at = len(SAID), t, []
        while t < t0 + seconds:
            s.moved, k = True, len(SAID)
            s.tell(t)
            if len(SAID) > k:
                at.append(round(t - t0, 2))
            t += 0.01
        out[name] = [len(SAID) - n, at[:6]]
    unrest(60, "a minute of changes")
    waited, last = t, len(SAID)
    s.moved = True
    while len(SAID) == last and t < waited + 5:
        s.tell(t)
        t += 0.01
    out["the last one"] = round(t - waited, 2)
    t += 10
    unrest(1, "after ten quiet seconds")
    real_say(out)
elif part == "end twice":
    for g in h.ENDS:
        signal.signal(g, lambda *_a: h.finish("signal"))
    p = h.Pictures(path + ".pictures", path + ".bell", 3, 1 << 22)
    C.memset(p.slot(1 << 20), 255, 1 << 20)
    p.put(512, 512, 2048, 1, 1 << 20, 1.0, 0, 0, time.time_ns())
    empty = p.empty

    def cut_in():
        os.kill(os.getpid(), signal.SIGHUP)
        time.sleep(0.05)                                            # (python runs a handler between two of its steps)
        empty()
    p.empty = cut_in
    os.kill(os.getpid(), signal.SIGTERM)
    time.sleep(5)
elif part == "writer":                                               # w h, pictures a second, seconds: each picture one byte all over, its number
    w, hh, fps, secs = (float(v) for v in sys.argv[4:8])
    w, hh, size = int(w), int(hh), int(w * hh) * 4
    p = h.Pictures(path + ".pictures", path + ".bell", 3, 7680 * 4320 * 4)
    t0 = time.monotonic()
    for n in range(1, int(fps * secs) + 1):
        C.memset(p.slot(size), n & 255, size)
        p.put(w, hh, w * 4, 1, size, 1.0, 0, 0, time.time_ns())
        if n == 1:
            real_say({"up": True})
        time.sleep(max(0.0, t0 + n / fps - time.monotonic()))
    p.empty()
    real_say({"made": n})
elif part == "full":
    def none(*_a):
        raise OSError(errno.ENOSPC, "No space left on device")
    if len(sys.argv) > 4:
        setattr(h.os, sys.argv[4], none)
    h.main()
