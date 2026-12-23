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

module.exports = { heldSender, terminals, attachRoads, pumpPass, heldPump, fileTail, endOf, readAt };
