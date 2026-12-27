'use strict';
/**
 * B-beaf — THE DEVICE LINK HOLDS BACK A SENDER THAT OUTRUNS ITS READER, at the two ends the hub's cure (dial-bridge-credit,
 * src/dial-session-bridge.js) does not reach. SHARED, node builtins only, nothing required: the attach CLI
 * (src/agentd/attach-cli.js, bundled into data/bin) and the device daemon (src/agentd/agentd.js, the signed bundle) both use it.
 * The link's frame code (src/agentd/mux.js) answers `data()` with false when any of it had to wait for the peer's credit, and
 * calls `onWritable(chan)` when that channel's queue drained. A sender that ignores the false queues without bound in its own
 * process; these keep it to about one window plus one chunk.
 *   heldSender  — a sender that PAUSES its source on a false answer and RESUMES it on the channel's writable (the attach CLI's
 *                 stdin road; the device's terminal road, where the source is the pty).
 *   terminals   — every terminal the device agent holds, ended when the agent leaves by itself (B-fb3d).
 *   attachRoads — the attach CLI's two roads: the device's bytes to stdout, the device credited ONLY in the write's callback
 *                 (what the reader truly took — the pattern client.js uses for forwards); stdin → the link through heldSender.
 *   pumpPass    — one pass of the device's pipe-session pump: read the buffer file and send while the link takes it; a false
 *                 answer ends the pass `held` (the pump reads nothing more until the channel is writable again).
 *   fileTail    — the device's pipe-session tail over its buffer FILE (the fd, the reads, the close) — what agentd.js runs.
 *   inputFeed   — the device's INPUT into one pipe conversation's program (B-4f35): a program that does not read holds nobody else.
 *   inputRows   — how much of each attach's input arrived at the device, by the name that attach was given (B-4816).
 *   heldPump    — the device's pipe-session TAIL on one channel (src/agentd/agentd.js pipeSessions.attach): pass() on its
 *                 timer, wake() on the channel's writable — which reads again ONLY when the link had held it: the mux says
 *                 writable after EVERY flushed send, and a wake inside a pass would read the same bytes twice.
 */

/** send(buf) → the link's answer; pause() / resume() — the source's. → { send(buf) → bool, writable(), end(), held }. `end()`: its source is
 *  about to be ended — what it still writes is read and dropped, never paused again (B-fb3d: a client whose terminal nobody reads cannot leave it) */
function heldSender({ send, pause, resume }) {
  let held = false, over = false;
  return {
    send(buf) {
      if (over) return true;
      let ok = true;
      try { ok = send(buf) !== false; } catch { ok = true; }   // a dead link answers by its own death, never by a stall here
      if (!ok && !held) { held = true; try { pause(); } catch { } }   // a source without pause (an older node-pty): the release's road — queued, never a stall
      return ok;
    },
    writable() { if (!held) return; held = false; try { resume(); } catch { } },
    end() { over = true; if (!held) return; held = false; try { resume(); } catch { } },
    get held() { return held; },
  };
}

/**
 * THE TERMINALS A DEVICE AGENT HOLDS, over every link (B-fb3d, 主开发 r15737): an exit of the agent's own — an update landed and its successor
 * started, a stop, a hand-back — ends them as a link's drop does. node-pty's end of a terminal carries no close-on-exec, so the successor and
 * every program started after it keep that terminal open: nothing hangs it up, and the client on it stays for good (docs/kb-bugfix-invariants.md,
 * the dead bridge). A session = { proc: node-pty's, out: heldSender's }; each is ended once, by its own handle.
 *   add(s) / gone(s)  — opened / its own exit heard
 *   end(s)            — this one (a link's drop, the hub's word): read on, then hung up
 *   endAll()          — every one: null when there is none, else a promise that settles once each exit is heard, or after `waitMs`
 *   leaving           — endAll was asked: this agent opens nothing more and says no exit (its hub hears its link go, as from any agent that left)
 */
function terminals({ waitMs = 400, later = setTimeout } = {}) {
  const live = new Set(); let told = null, leaving = false;
  const end = (s) => { if (s.over) return; s.over = true; try { s.out.end(); } catch { } try { s.proc.kill(); } catch { } };
  return {
    add(s) { live.add(s); },
    gone(s) { live.delete(s); if (!live.size && told) told(); },
    end,
    get leaving() { return leaving; },
    endAll() { leaving = true; for (const s of live) end(s); return live.size ? new Promise((res) => { told = res; later(res, waitMs); }) : null; },
  };
}

/** The attach CLI's roads on ONE channel: mux = the device link, stdin / stdout = this process's. */
function attachRoads({ mux, chan, stdin, stdout }) {
  const input = heldSender({ send: (d) => mux.data(chan, d), pause: () => stdin.pause(), resume: () => stdin.resume() });
  return {
    /** device → stdout: credited when the write is DONE (its callback), never when it was merely asked */
    out(buf) {
      const n = buf.length;
      const credit = () => { try { mux.credit(chan, n); } catch { } };
      try { stdout.write(buf, credit); } catch { credit(); }   // a stdout that throws ends this process anyway; one that ended reports through the callback and does not throw — never two credits
    },
    /** stdin → device: a false answer pauses stdin */
    in(d) { return input.send(d); },
    /** the mux's onWritable(chan): only this channel's drain resumes stdin */
    writable(c) { if (c === chan) input.writable(); },
    get held() { return input.held; },
  };
}

/** One pass: read(pos, want) → Buffer | null (null / empty = nothing more now), send(buf) → the link's answer.
 *  → { pos, held } — `held` = the link held this channel back: stop reading until its writable. */
function pumpPass({ pos, size, read, send, chunk = 65536 }) {
  let held = false;
  while (pos < size) {
    let b;
    try { b = read(pos, Math.min(chunk, size - pos)); } catch { break; }   // r2 (#7): what was sent stays sent — never re-read
    if (!b || !b.length) break;
    pos += b.length;
    if (send(b) === false) { held = true; break; }
  }
  return { pos, held };
}

/** stat() → the file's size now | null (not open yet); read / send as pumpPass. → { pass(), wake(), held, pos } */
function heldPump({ pos = 0, stat, read, send, chunk = 65536 }) {
  let held = false;
  const pass = () => {
    if (held) return;
    const size = stat();
    if (size == null) return;
    if (pos > size) pos = 0; // the buffer was rewritten shorter: from its start
    ({ pos, held } = pumpPass({ pos, size, read, send, chunk }));
  };
  return { pass, wake() { if (!held) return; held = false; pass(); }, get held() { return held; }, get pos() { return pos; } };
}

/**
 * A PROGRAM THAT DOES NOT READ ITS INPUT HOLDS NOBODY ELSE (row B-4f35, 主开发 r16925 / r16949). The agent hands a conversation's input to its
 * program through a pipe, and a pipe holds little (64 KiB on Linux; 8 KiB for a user who has many pipes open, as one with many conversations: man 7
 * pipe, pipe-user-pages-soft). It was written by a write that WAITS, on the agent's one loop: a program that was stopped, or busy, held every
 * conversation of that machine until it read. Here the pipe is opened for writing only and without waiting: it takes what it has room for, the rest
 * stays here in its order and is offered again after a pause (INPUT_WAITS: longer while not one byte goes, short again as one does: what waits goes
 * on by one pipe's worth a pause, a ms at the least). Where the machine can open no more files just now the wait is the same.
 *   put(buf, done, from) — `done()` once the program's pipe has ALL of it: the sender is given back that much then, not before; `done(code, n)`: the
 *                    rest of it never will, `n` bytes of it went. Nobody reads that pipe (ENXIO, EPIPE), its name is gone (ENOENT), or
 *                    `max` bytes wait here already (`input-full`). `from`: whose frame it is (a channel). A sender that went in the middle of a
 *                    line left its head in the pipe: a line end goes in before the first frame of another, or that one's line would join it
 *                    (a frame that begins with one ends that line itself: an attach whose last line lacked only its end is followed by such a one)
 *   end(code)      — what waits never will: its program is over, or its name is another program's now
 * WHAT BOUNDS IT: a link's window. A sender that is given nothing back sends one window (mux.js INITIAL_WINDOW, 256 KiB) and waits, nothing
 * dropped. `max` stands behind that for links that left while theirs waited (each may leave a window) and for a sender that does not wait:
 * what comes past it is refused, and its sender is told. ONE feed a conversation, over all its links: a frame is never split by another's.
 * `idle()` = nothing waits and no line is open: no file stays open either way. `say(words)`: a pipe that did not close.
 */
const INPUT_WAITS = Object.freeze([1, 5, 10, 25, 50, 100, 250]);   // ms
const INPUT_MAX = 2 * 1024 * 1024;
const LINE_END = Buffer.from('\n');
const NOT_NOW = new Set(['EAGAIN', 'EWOULDBLOCK', 'EINTR', 'EMFILE', 'ENFILE', 'ENOMEM']);
function inputFeed({ file, fs, idle = () => { }, say = () => { }, later = setTimeout, max = INPUT_MAX }) {
  const q = []; let fd = null, held = 0, timer = null, tries = 0, open = null;
  const shut = () => { if (fd === null) return; const f = fd; fd = null; try { fs.closeSync(f); } catch (e) { say(`its input pipe did not close (${(e && e.code) || 'unknown'})`); } };
  const over = (code) => { shut(); held = 0; open = null; for (const x of q.splice(0)) x.done(code, x.at); idle(); };
  const go = () => {
    timer = null;
    while (q.length) {
      const x = q[0];
      try {
        if (fd === null) fd = fs.openSync(file, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK);
        while (x.at < x.buf.length) {
          const n = fs.writeSync(fd, x.buf, x.at, x.buf.length - x.at);
          if (!(n > 0)) throw Object.assign(new Error('no room'), { code: 'EAGAIN' });
          x.at += n; tries = 0;
        }
      } catch (e) {
        const code = (e && e.code) || 'unknown';
        if (!NOT_NOW.has(code)) { over(code); return; }
        timer = later(go, INPUT_WAITS[Math.min(tries++, INPUT_WAITS.length - 1)]);
        return;
      }
      q.shift(); held -= x.buf.length; x.done();
    }
    shut(); if (open === null) idle();
  };
  return {
    put(buf, done, from = null) {
      if (q.length && held + buf.length > max) { done('input-full', 0); return; }
      const first = !q.length;
      if (open !== null && open !== from && buf[0] !== 10) { q.push({ buf: LINE_END, at: 0, done() { } }); held += LINE_END.length; }
      open = buf[buf.length - 1] === 10 ? null : from;
      q.push({ buf, at: 0, done }); held += buf.length;
      if (first) go();
    },
    end(code = 'over') { if (timer !== null) { clearTimeout(timer); timer = null; } if (q.length || open !== null) over(code); },
    get held() { return held; },
  };
}

/**
 * WHAT ARRIVED OF AN ATTACH'S INPUT (row B-4816, 主开发 r18297). An attach that ends says how much of its input went on ITS link; what of that came as
 * far as this machine only this machine knows, and a link that died says nothing. So whoever feeds a conversation gives each attach a name, and an open
 * may ask for the attaches before it, by theirs (`input: { name, asks }` of the open's op, INPUT_ASKS at most). Here is a row a name, in this agent's memory:
 *   arrived — the bytes of it that this agent took over for the program (one it refused at its bound is not among them)
 *   taken   — how many of these the program's pipe has. What lies between the two waits here, and goes on by itself
 *   code    — the rest of them never will: that program takes nothing more (its word), or it is over («over»)
 * TO ASK CLOSES: what still comes of an attach that was asked for is read and dropped, so its count is the last one, and asked twice it is the same.
 *   open(sid, input, tell) — an attach opens: → { row, said }: its own row (null: it gave no name), and what is known of those it asked for. A name
 *                    nobody knows here (an agent started since) is left out: «not known», never «nothing arrived». Of the rows nobody asks for the oldest go
 *                    past INPUT_ROWS, never at once: the open of a link that died may be heard behind a newer one's, and would take that one's row away
 *   took(row, n)   — the program's pipe has so much of it. Once it has all of one that is closed nobody is told of it any more: a row keeps nothing of a link (nor does one that was lost)
 *   lost(row, code) — the program will never take the rest of it. Said to the last two that asked for it (`tell`: whichever stands; the later one heard may be the dead one),
 *                    for the one that brought it is gone
 *   drop(sid)      — the conversation is over here, or its name is another program's now
 */
const INPUT_ASKS = 4, INPUT_ROWS = 12;
const INPUT_NAME = /^[\w-]{1,64}$/;
function inputRows() {
  const by = new Map();   // sid → Map(name → row)
  const owes = (r) => r.taken < r.arrived;
  const words = (r) => ({ name: r.name, arrived: r.arrived, taken: r.taken, ...(r.code ? { code: r.code } : {}) });
  return {
    open(sid, input, tell = () => { }) {
      const named = (x) => typeof x === 'string' && INPUT_NAME.test(x);
      if (!input || typeof input !== 'object' || !named(input.name)) return { row: null, said: [] };
      const rows = by.get(sid) || new Map(), last = (r) => { rows.delete(r.name); rows.set(r.name, r); }, asked = new Set();
      for (const name of (Array.isArray(input.asks) ? input.asks : []).slice(0, INPUT_ASKS)) {
        const r = named(name) && name !== input.name ? rows.get(name) : null;
        if (r && !asked.has(r)) { r.closed = true; r.tell = owes(r) && !r.code ? [tell, ...r.tell].slice(0, 2) : []; asked.add(r); last(r); }
      }
      const row = { name: input.name, arrived: 0, taken: 0, code: null, closed: false, tell: [] };
      last(row); by.set(sid, rows);
      for (const name of rows.keys()) { if (rows.size <= INPUT_ROWS) break; rows.delete(name); }   // an asked one stands behind every other
      return { row, said: [...asked].map(words) };
    },
    took(row, n) { row.taken = n; if (row.closed && !owes(row)) row.tell = []; },
    lost(row, code) { row.code = code; for (const tell of row.tell) tell(words(row)); row.tell = []; },
    drop(sid) { by.delete(sid); },
  };
}

/** r7308 (主开发 r7297 / r7308 / r7322, lane card-door-in-chat — THE SHORT-READ LAW): `want` bytes of `fd` at `pos`, read to the
 *  length asked at the start (a file growing under it is read no further). → the bytes READ (a Buffer of exactly their count; a
 *  short count is a shorter buffer, never zeros), or null when nothing was read. A cursor moves by its length, never by `want`.
 *  fs is the caller's own (injected), as fileTail's. */
function readAt(fs, fd, pos, want) {
  const b = Buffer.alloc(want);
  let got = 0;
  while (got < want) { const n = fs.readSync(fd, b, got, want - got, pos + got); if (!(n > 0)) break; got += n; }
  return got > 0 ? b.subarray(0, got) : null;
}
/** THE DEVICE'S TAIL OVER ITS BUFFER FILE (src/agentd/agentd.js pipeSessions.attach runs exactly this): the file opened at
 *  the first pass that finds it, read at positions with readSync, closed by close(); fs is the daemon's own (injected).
 *  → { pass(), wake(), close(), held, pos, fd } — pass / wake never throw (a read error ends the pass where it was). */
function fileTail({ file, offset = 0, send, fs, chunk = 65536 }) {
  let fd = null;
  const stat = () => { if (fd === null) { try { fd = fs.openSync(file, 'r'); } catch { return null; } } return fs.fstatSync(fd).size; };
  // B-5a4d (lane bl-keys-misc): offset 'end' = the file's size AT THIS CALL — a reader that took the session's history from its
  // own file (the hub's re-open of a pipe session reads the wrapper's history file) is sent only what is written from now; a file
  // not there yet: from its start. Any other offset as before (a number; past the end = the file was rewritten: from its start)
  const pump = heldPump({
    pos: offset === 'end' ? (stat() ?? 0) : Math.max(0, Number(offset) || 0), chunk, send,
    stat,
    read: (p, want) => readAt(fs, fd, p, want),   // r7700: the agent's one counted reader (the bytes read, or null)
  });
  return {
    pass() { try { pump.pass(); } catch { } },
    wake() { try { pump.wake(); } catch { } },
    close() { try { if (fd !== null) fs.closeSync(fd); } catch { } fd = null; },
    get held() { return pump.held; }, get pos() { return pump.pos; }, get fd() { return fd; },
  };
}

/** B-5a4d follow (主开发 r5757): a file's END for an attach at 'end' — its size; a file not there yet: 0 (its start). Any other failure
 *  THROWS, named (`pipe_end_unread`): the daemon refuses the attach BEFORE it says the open — never an open handle with no tail and no
 *  word. PURE over the fs it is given. */
function endOf({ file, fs }) {
  try { return fs.statSync(file).size; } catch (e) {
    if (e && e.code === 'ENOENT') return 0;
    throw Object.assign(new Error(`the end of its output could not be read (${(e && e.code) || e})`), { code: 'pipe_end_unread' });
  }
}

module.exports = { heldSender, terminals, attachRoads, inputFeed, INPUT_WAITS, INPUT_MAX, inputRows, INPUT_ASKS, INPUT_ROWS, pumpPass, heldPump, fileTail, endOf, readAt };
