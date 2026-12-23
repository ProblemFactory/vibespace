'use strict';
/**
 * A READER SLOWER THAN ITS WRITER — SHARED (row B-54e3, 主开发 r15625 (b)). The hub stands between two sockets on every forward and in
 * the browser's mediating proxy. It read the far side at full speed and wrote on, never looking at what its near side still held: a
 * client that stopped reading kept ALL that the browser sent in the hub's memory (measured: 61 to 73 of 64 to 73 MB, still there ten
 * seconds later, with nothing to end it). THE RULE, one for every road: while the near side is full nothing more is taken from the far
 * side, which then holds its own bytes as it would with no hub between. Nothing is dropped; the order stands.
 *   toSocket / fromSocket  a forward's handle (src/agentd/client.js tcpForward) and a net socket: the socket's own high-water mark; the
 *                          device is credited as the socket drains, so at most one channel window (256 KiB) waits here each way
 *   wsFlow                 two WebSockets (src/server/cdp-mediator.js): the live view's numbers and verdict (src/browser-stream.js
 *                          BACKPRESSURE: pause above 8 MiB, on below 1 MiB), and one message is taken whole; each way its own
 * THE END BY TIME (stillClock) is for a client of a BROWSER alone: one that takes no byte for READS_NOTHING_MS while bytes wait for it
 * holds its connection to the browser for nothing. Its connection ends, by name; the browser and its other clients go on. A port
 * forward, a desktop window, a mounted folder and an exit have NO end here: a slow or resting reader is ordinary there (a paused
 * download, a held terminal, a program that reads a mounted file at its own pace).
 * Gate: scripts/test-browser-slow-reader.mjs.
 */
const { drainMark } = require('./ws-keepalive.js');

/** Ten minutes: the longest one command of an agent program may run in the foreground (Claude Code's own limit), so a script that sleeps between two reads is never ended
 *  while its command still runs. Long is cheap: what waits meanwhile is bounded (above). No setting: nobody has a reason to change it. */
const READS_NOTHING_MS = 10 * 60 * 1000;
const PAUSED_LOOK_MS = 50; // a paused WebSocket is looked at this often (the live view's own pace)
const SOCKET_LOOK_MS = 1000;

/** The bytes a socket's reader made room for so far (what the kernel accepted), or null where Node does not say (proves nothing). It moves in STEPS: a kernel
 *  whose buffers are full takes more only once a good part of them was read (up to some MB), so a client that reads less than one step in the whole bound
 *  is one that reads nothing here. */
const takenBy = (sock) => { const m = sock ? drainMark({ _socket: sock }) : null; return m ? m.taken : null; };

/** While it runs: `onLook` is asked first (true = the near side went on, the clock is over), then whether the reader took a byte since the
 *  last look. Quiet time is COUNTED IN LOOKS, never read off a clock: a machine that slept, or a loop that was held, is one look.
 *  `counts` false (not this clock's reader to judge) or an unreadable socket starts the count again. */
function stillClock({ sock, lookMs, endMs, onLook = null, counts = null, onEnd = null, every = null /* a suite's seam: its own hand makes the looks */ }) {
  let timer = null, last = null, quiet = 0;
  const stop = () => { if (timer) clearInterval(timer); timer = null; };
  function look() {
    if (onLook && onLook()) return;
    if (!(endMs > 0) || !onEnd) return;
    const taken = takenBy(sock());
    if (taken === null || last === null || taken > last || (counts && !counts())) { last = taken; quiet = 0; return; }
    quiet += lookMs;
    if (quiet >= endMs) { stop(); onEnd({ quietMs: quiet }); }
  }
  return { start() { if (timer) return; last = takenBy(sock()); quiet = 0; timer = (every || setInterval)(look, lookMs); if (timer.unref) timer.unref(); }, stop };
}

/** THE MEDIATOR'S PAIR: `ws` the client, `up` its browser connection, `waiting()` the bytes that wait before the socket (the vault's
 *  scrub, whose own bound and order are its sender's), `verdict(held, paused)` → {pause, resume}. `sent()` after every frame posted.
 *  `end()` stops the clock and says whether the browser side was paused then: such a socket never finishes a closing handshake.
 *  `onRest(true)` as the pause begins, `onRest(false)` before the first byte is read again: what was judged «as it is read» is late then.
 *  THE OTHER WAY (what a client sends) is the same pair turned round, with no end by time: `ws` the browser, `up` the client. */
function wsFlow({ ws, up, waiting = () => 0, verdict, lookMs = PAUSED_LOOK_MS, endMs = READS_NOTHING_MS, every = null, onEnd = null, onRest = null }) {
  const held = () => (Number(ws.bufferedAmount) || 0) + (Number(waiting()) || 0);
  let paused = false, listens = false, over = false, most = 0;
  const rest = (on) => { if (onRest) { try { onRest(on); } catch { /* its own */ } } };
  // `counts`: with nothing in its own socket the client owes no read (all that is held waits for the scrub)
  const clock = stillClock({ sock: () => ws._socket, lookMs, endMs, every, onLook: goOn, counts: () => Number(ws.bufferedAmount) > 0, onEnd: (q) => { over = true; onEnd({ ...q, held: held() }); } });
  function goOn() {
    if (!paused || over) return true;
    if (!verdict(held(), true).resume) return false;
    paused = false; clock.stop(); rest(false);
    try { up.resume(); } catch { /* closing */ }
    return true;
  }
  function sent() {
    const h = held(); if (h > most) most = h;
    if (paused || over || !verdict(h, false).pause) return;
    try { up.pause(); } catch { return; }
    paused = true; clock.start(); rest(true);
    if (!listens && ws._socket && typeof ws._socket.once === 'function') { listens = true; ws._socket.once('drain', () => { listens = false; goOn(); }); } // at once, not at the next look
  }
  return { sent, end() { over = true; clock.stop(); return paused; }, facts: () => ({ held: held(), most, paused }) };
}

/** Far side → socket: the forward's `onData`. Answers false while the socket is full: the device's bytes are then credited when it drains
 *  (`h.drained`). `endMs` + `onEnd`: the end by time, for the road that has one; `counts` as stillClock's. A look counts only while the
 *  socket itself still holds bytes, as the pair's above: a socket that is ENDING gives no 'drain', and its reader may have taken all of it. */
function toSocket(h, sock, { endMs = 0, counts = null, onEnd = null } = {}) {
  let full = false;
  const clock = endMs > 0 && onEnd ? stillClock({ sock: () => sock, lookMs: Math.max(10, Math.min(SOCKET_LOOK_MS, endMs / 4)), endMs, counts: () => sock.writableLength > 0 && (!counts || counts()), onEnd: (q) => onEnd({ ...q, held: Number(sock.writableLength) || 0 }) }) : null;
  sock.on('drain', () => { full = false; if (clock) clock.stop(); try { if (typeof h.drained === 'function') h.drained(); } catch { /* gone */ } });
  if (clock) for (const e of ['finish', 'close']) sock.once(e, () => clock.stop());   // 'finish': ended by this side, and all of it handed on
  return (b) => {
    let ok = false; try { ok = sock.write(b); } catch { /* gone: its close ends the channel */ }
    if (ok) return true;
    if (!full && !sock.destroyed) { full = true; if (clock) clock.start(); }
    return false;
  };
}
/** Socket → far side: the socket is read no faster than the channel takes. Answers false while the channel is full (the socket then rests until
 *  `onWritable`). A handle with no `drained` tells of no drain (a stand-in): it is written to as before, and the answer is true. */
function fromSocket(h, sock) {
  const tells = typeof h.drained === 'function';
  if (tells) h.onWritable = () => { try { sock.resume(); } catch { /* gone */ } };
  return (b) => {
    let ok = true; try { ok = h.write(b); } catch { /* gone */ }
    if (ok !== false || !tells) return true;
    try { sock.pause(); } catch { /* gone */ }
    return false;
  };
}

/** THE HUB'S OWN BROWSER CONNECTIONS, by both their ends (a local port alone is given again to another connection): through a paired machine's forward the mediator's connection rests for as long
 *  as ITS client is slow, and that client has its own clock. The forward's clock judges only a client that dialed the forward itself. */
const hubEnds = new Set();
function noteHubReader(sock) { if (!sock || !sock.localPort || !sock.remotePort) return () => { }; const ends = `${sock.localPort}>${sock.remotePort}`; hubEnds.add(ends); return () => hubEnds.delete(ends); }
/** `sock` = the forward's side of the connection: its remote port is the dialer's own */
const isHubReader = (sock) => hubEnds.has(`${sock.remotePort}>${sock.localPort}`);

module.exports = { READS_NOTHING_MS, stillClock, wsFlow, toSocket, fromSocket, noteHubReader, isHubReader };
