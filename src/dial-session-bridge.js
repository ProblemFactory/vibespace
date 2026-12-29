// DialSessionBridge (graduation B.2) — lets sessions run on DIAL-OUT devices.
// The dialed-in ws link is a single mux OWNED by the server's DeviceManager,
// so the disposable vibespace-agentd-attach process (chat-wrapper's child)
// cannot reach the device directly. This bridge listens on 127.0.0.1 and
// PROXIES the attach protocol: to the attach client it looks exactly like the
// daemon (hello-ack / pipe-session-open / byte channel + credit); each
// open/attach-pipe-session op is forwarded through deviceForDial's
// openPipeSession. One bridge per session; the PORT rides the 0600 attach
// config file, so nothing secret or bulky is in argv (2.126.0 law).
//
// Server restart: the wrapper (inside dtach) survives and respawns attach
// against the recorded port — restore() re-listens on the SAME port from
// session meta so reattach lands (same shape as host-mounts' tunnel re-own).
//
// THE TWO ROADS FOLLOW CREDIT (主开发 2026-11-17 — a master defect the separation's skeptic confirmed on the release):
// the hub used to credit the device as it DELIVERED a session's output while this bridge threw away the attach link's
// answer, so a stalled attach client made the HUB hold the session's whole output (and a reattach replay); the input road
// credited the attach client at once whatever the device link took. Now the device session runs under MANUAL credit:
// output goes on to the attach side and the device is credited only for what that side took (a false answer = the credit
// waits for the attach channel's writable); input is credited to the attach side only for what the device link took
// (a false answer = it waits for the device channel's writable). The hub holds at most about one window each way; what a
// stalled reader leaves unsent now sits on the DEVICE AGENT's side of its link (its senders queue — they do not pause).
// THE GAP: bytes the device sends right behind its open answer (a reattach replay rides the same read) are KEPT until the
// open has gone to the attach side, then pass through the same accounting — never dropped, never left uncredited.
// THE ORPHAN: when the attach side dies, a pipe session's device channel stays open (the keeper model) — it goes back to
// the release's road: what is owed is credited at once and every later byte as it arrives. B-beaf: a daemon that says
// `pipe-detach` takes the real end instead — the handle's detach closes the channel and the device ends that tail.
//
// THE TERMINAL ROAD (B-fb3d, 主开发 r15048): on the machine dtach holds a terminal's program (src/spawn/dial-hold.js), so the device pty
// is a CLIENT of it and may end at every drop. What the attach is told decides what the window does:
//   · A LINK THAT DIED (the handle's exit -1) IS NOT AN EXIT: the loopback is closed, as the chat's, and the wrapper waits.
//   · AN OPEN THAT FAILED BEFORE ANYTHING WAS SENT is a WAIT (`machine-away`) unless its code is one of REFUSALS — a refusal by name
//     is said once and ends. A wait is the default: an unknown failure of the road never ends a window.
//   · THIS HUB COULD NOT USE ITS OWN KEY just now (`hub_identity_unavailable`), or not read the machine's link token at the hello (both
//     src/server/host-tokens.js: read again by itself), is a wait too, `not-linked`: the machine may well be connected, and the window says only
//     that it has no connection.
//   · AN OPEN THE LINK LOST ON ITS WAY is `link-lost`: it may have arrived, so the start counts as sent.
//   · What the machine's own agent answers to the START (no node-pty there) is said once and ends; to a way BACK it is a wait
//     (`not-attached`): the program was running there, and a machine short of ptys for a moment ends no window. So is a way back whose
//     holder says nothing for WORD_MS (a home folder or a process list that does not answer there): never a blank window for good.
//   · THE PROGRAM IS OVER only when the holder says so (dial-hold.js EXIT_ENDED, OVER but its MAY_LIVE): a client's own end, a signal's (the agent reads it as
//     0) and this hub's own kill are not that word. WHY the window is over stays here, one word (`whyOver`, for the session's end: src/server/
//     session-stdout.js); the attach reads one of the two numbers it knows.
// THE WINDOW CLOSED FOR GOOD (`_look`): while no attach is on a bridge the live list is asked, every LOOK_MS and from the bridge's own start
// (a hub that starts again may never see that attach), and SOON_MS after an attach's end, whether the window is there. Gone: the bridge closes,
// and unless the program's end was told `onWindowGone` decides about the program (src/server/dial-holds.js). A window
// still on its way back ('coming') is not gone.
// THE RECORDED PORT NOT HAD (a hub that starts again and finds another process on it, or cannot listen just now): the window's attach knows no
// other port, so it is asked for again, every PORT_MS, for as long as the window may be there.
'use strict';

const net = require('net');
const path = require('path');
const { Mux, PROTO_VERSION } = require('./agentd/mux.js');
const { TERMINAL_REFUSALS } = require('./agentd/client.js');
const { EXIT_ENDED, EXIT_NO_ROAD, overOf, HELD_WORD, UNREAD_WORD } = require('./spawn/dial-hold.js');

// the refusals a wait cannot cure, by name: the handshake's own (but a locked vault and this hub's key unread just now), the machine's allow
// list, no shell there
const KEY_UNREAD = 'hub_identity_unavailable';
const REFUSALS = new Set([...TERMINAL_REFUSALS].filter((c) => c !== 'vault_locked' && c !== KEY_UNREAD).concat(['auth_failed', 'proto_mismatch', 'op-not-allowed', 'windows_no_shell']));
const LINK_LOST_OPENING = 'device link lost before session opened';   // client.js openSession's words for it (it carries no code)
const LOOK_MS = 60000;   // past the wrapper's longest pause (30 s) and an attach's own start
const SOON_MS = 2000;   // after an attach's end: a window that ended with it has left the live list by then (its end is known before this hub's next start)
const WORD_MS = 60000;   // the holder's own looks end within seconds
const PORT_MS = 30000;   // the attach's own longest pause
const UNSEEN_LOOKS = 5;   // a window never seen in the live list: a create still under way is there long before the fifth long look

class DialSessionBridge {
  /** @param deps { deviceForDial:(deviceId)=>Promise<DeviceManager>, hostTokenFor:(deviceId)=>string, log, onProgram:(sid, {cmd, args})=>void, onBack:(sid)=>void (a way back met the program its machine holds),
   *    paired:(deviceId)=>boolean (false only when the machine is known to be removed),
   *    holdOf:(sid)=>{sid,resumable}|null|'coming'|undefined (a window's holder: src/server/dial-holds.js holdOf) } */
  constructor({ deviceForDial, hostTokenFor, log, onProgram = null, onBack = null, paired = null, holdOf = null, lookMs = LOOK_MS, soonMs = SOON_MS, wordMs = WORD_MS, portMs = PORT_MS }) {
    this.deviceForDial = deviceForDial;
    this.hostTokenFor = hostTokenFor;
    this.paired = paired;
    this.holdOf = holdOf;
    this.lookMs = lookMs;
    this.soonMs = soonMs;
    this.wordMs = wordMs;
    this.portMs = portMs;
    this.onWindowGone = null;   // ({sid, deviceId, hold}) — wired by src/server/dial-holds.js
    this.onHoldOver = null;     // (the holder's sid): a window is gone and its program's end was told — wired there too
    this.log = log || (() => {});
    this.onProgram = onProgram; this.onBack = onBack;
    this._bridges = new Map(); // sid → { server, port, deviceId, ptyHandle, program }
    this._unread = new Set();  // the machines on which an earlier client could not be judged: said once each
  }

  /** A way back says when it could not judge whether an earlier client of its window was left behind (src/spawn/dial-hold.js vs_hold_left: no
   *  birth it can read there, a Mac, a record it cannot find) and so left it alone: written once a machine, by its code (主开发 r15737 (ii)) */
  _clientUnread(sid, deviceId, early) {
    if (this._unread.has(deviceId) || !Buffer.concat(early || []).includes(UNREAD_WORD)) return;
    this._unread.add(deviceId);
    this.log(`bridge ${sid}: ${deviceId}: client_unread — whether an earlier client of a window was left behind cannot be read there; nothing was ended for it`);
  }

  // B-7e2d's follow (主开发 r15077): A NEW PROGRAM WAS OPENED under this conversation. A terminal's start line goes out once (THE TERMINAL
  // ROAD above), and a terminal that comes back — its device link dropped, its hub restarted, its attach lost its loopback to this bridge — is
  // attached to the program its machine holds, or told that it ended: so this is a window's own first open, whichever attach carries it.
  // Told only after the device's own open answer (never at a refusal, never at a silence) and never when that answer says `existing` (a
  // held program attached again: src/agentd/client.js openSession says it at the holder's own word). The last one is kept with the bridge,
  // in memory only and never logged: a survivor registered after its open asks it (openedProgram)
  _programOpened(sid, program) {
    const b = this._bridges.get(sid); if (b) b.program = program;
    if (typeof this.onProgram !== 'function') return;
    try { this.onProgram(sid, program); } catch (e) { this.log(`bridge ${sid}: the word of its new program was not taken (${(e && e.code) || 'an error'})`); }
  }
  /** Is the attach that opened this window's program still on? A program with no holder ends with that attach's terminal; a way back never has
   *  such a program on its own: it looks for what was left, and says it */
  holdsTerminal(sid) { const b = this._bridges.get(sid); return !!b && b.ptys > 0 && !b.back; }
  /** Why this window is over, by its holder's own answer: one word of dial-hold.js OVER, or null (it said none, or the window is not over) */
  whyOver(sid) { const b = this._bridges.get(sid); return (b && b.over) || null; }
  /** The command the bridge last opened for this conversation in this hub's life ({ cmd, args }), or null. */
  openedProgram(sid) { const b = this._bridges.get(sid); return (b && b.program) || null; }

  /** Create (or return) the loopback bridge for one session. `port` pins an
   *  exact port (restore path); 0 lets the OS pick. */
  async ensure({ sid, deviceId, port = 0, again = false }) {
    const existing = this._bridges.get(sid);
    if (existing) return existing.port;
    const server = net.createServer((sock) => this._serve(sock, sid, deviceId));
    server.on('error', (e) => { if (!again) this.log(`bridge ${sid}: ${(e && (e.code || e.name)) || 'error'}`); });   // `again`: the same port still taken, said once
    const bound = await new Promise((resolve, reject) => {
      server.listen(port, '127.0.0.1', () => resolve(server.address().port));
      server.on('error', reject);
    }).catch((e) => { if (port) this._portLater({ sid, deviceId, port, again: true }); throw e; });
    this._bridges.set(sid, { server, port: bound, deviceId });
    this.log(`dial session bridge up: sid=${sid} device=${deviceId} port=${bound}`);
    this._look(sid);
    return bound;
  }

  /** THE RECORDED PORT NOT HAD (above): asked for again while the window may be there and has no bridge */
  _portLater(at) {
    const t = setTimeout(() => {
      if (this._bridges.has(at.sid) || typeof this.holdOf !== 'function') return;
      let is = 'coming'; try { is = this.holdOf(at.sid); } catch { }
      if (is !== undefined) this.ensure(at).catch(() => { });   // still taken: ensure asks again
    }, this.portMs);
    t.unref?.();
  }

  /** The answer to a way back (the client gives it at the holder's own word), or a failure by name after wordMs */
  _word(handle) {
    let t = null;
    const none = new Promise((_, no) => { t = setTimeout(() => no(Object.assign(new Error('the machine did not say whether the program is there'), { code: 'holder-silent' })), this.wordMs); t.unref?.(); });
    return Promise.race([handle.ready, none]).finally(() => clearTimeout(t));
  }

  close(sid) {
    const b = this._bridges.get(sid);
    if (!b) return;
    // A PTY (terminal) device session ends with its bridge: an unheld program with it (review: the kill path otherwise never
    // reached the device handle), a held one by the Terminate's own ask (src/server/dial-holds.js), which comes first. PIPE
    // (chat) sessions are the keeper model — leave them running for reattach.
    if (b.ptyHandle) { try { b.ptyHandle.kill(); } catch { } b.ptyHandle = null; }
    if (b.look) { clearTimeout(b.look); b.look = null; }
    try { b.server.close(); } catch { }
    this._bridges.delete(sid);
  }

  /** What the live list says of a bridge's window → 'here' (a held terminal; its holder is kept on the bridge) · 'other' (live, and holds
   *  nothing there) · 'coming' (this start may still bring it, or the list could not be read) · 'gone' · 'unseen' (not there, and never seen
   *  there: a create still under way, or gone as well: `_look` counts) */
  _windowOf(sid, b) {
    let h = 'coming'; try { h = this.holdOf(sid); } catch (e) { this.log(`bridge ${sid}: its window could not be looked for: ${(e && (e.code || e.name)) || 'error'}`); }
    if (h && typeof h === 'object') { b.hold = h; b.seen = true; return 'here'; }
    if (h === null) { b.seen = true; return 'other'; }
    if (h === 'coming') return 'coming';
    return b.seen ? 'gone' : 'unseen';
  }

  /** The bridge of a window that is gone goes too → what `onWindowGone` is told, or null: its program is over, or none was held */
  _gone(sid, b) {
    this.close(sid);
    if (b.ended && b.hold) { try { this.onHoldOver?.(b.hold.sid); } catch (e) { this.log(`bridge ${sid}: its program's end was not taken: ${(e && (e.code || e.name)) || 'error'}`); } }
    return b.ended || !b.hold ? null : { sid, deviceId: b.deviceId, hold: b.hold, seen: !!b.seen };   // seen: live here once, or only listed until it went
  }

  _look(sid, ms = this.lookMs) {
    const b = this._bridges.get(sid);
    if (!b || typeof this.holdOf !== 'function') return;
    if (b.look) clearTimeout(b.look);
    b.look = setTimeout(() => {
      b.look = null;
      if (this._bridges.get(sid) !== b || b.ptys > 0) return;   // an attach is on it: its end looks again
      const is = this._windowOf(sid, b);
      if (is === 'other') return;
      if (is === 'unseen' && ms === this.lookMs) b.unseen = (b.unseen || 0) + 1;   // a look right after an attach's end is no sixty seconds
      if (is !== 'gone' && !(is === 'unseen' && b.unseen >= UNSEEN_LOOKS)) { this._look(sid); return; }
      const w = this._gone(sid, b);
      if (w) { try { this.onWindowGone?.(w); } catch (e) { this.log(`bridge ${sid}: its window's going was not taken: ${(e && (e.code || e.name)) || 'error'}`); } }
    }, ms);
    b.look.unref?.();
  }

  /** The windows of one machine known to be gone NOW, without the wait of `_look` (a Resume asks: a conversation's old window may have just
   *  closed) → what `onWindowGone` would be told of each; their bridges are closed */
  goneNow(deviceId) {
    const out = [];
    if (typeof this.holdOf !== 'function') return out;
    for (const [sid, b] of [...this._bridges]) {
      if (b.deviceId !== deviceId || b.ptys > 0 || !b.seen || this._windowOf(sid, b) !== 'gone') continue;
      const w = this._gone(sid, b); if (w) out.push(w);
    }
    return out;
  }

  _serve(sock, sid, deviceId) {
    sock.on('error', () => { });
    let authed = false;
    let handle = null; // device pipe-session handle
    let isPty = false;
    let pendingResize = null; // a resize that raced the open-session await
    let attachChan = null, owedDevice = 0, owedAttach = 0;   // credit held back on each road (see THE TWO ROADS above)
    let early = null;   // device bytes that arrived before the wire (THE GAP above)
    let attachGone = false;   // the attach side's link died: a pipe handle is an orphan from then on
    const bridge = this._bridges.get(sid);
    // THE ORPHAN's road (the release's): what is owed is credited now, every later byte as it arrives, nothing forwarded
    const orphan = () => {
      const h = handle; if (!h) return;
      const owed = owedDevice + (early || []).reduce((n, b) => n + b.length, 0);
      owedDevice = 0; early = null;
      h.onData = (b) => { try { h.credit(b.length); } catch { } };
      h.onWritable = null;
      if (owed) { try { h.credit(owed); } catch { } }
    };
    // B-beaf (3): the attach side is gone — a daemon that says pipe-detach ends the channel's tail (the handle's detach answers
    // true), an older daemon's channel takes THE ORPHAN's road
    const letGo = () => { const h = handle; if (!h) return; let done = false; try { done = typeof h.detach === 'function' && h.detach() === true; } catch { done = false; } if (!done) orphan(); };
    // A window only LISTED as its attach opened comes back on that same attach, and no look runs while one is on: its input, a resize or the
    // attach's end finds it live (`seen`). `last`: at the attach's end it is looked at once more — what is kept of the window (its name, by then) is its newest
    const live = (last = false) => { if (isPty && bridge && (last || !bridge.seen) && this._bridges.get(sid) === bridge && typeof this.holdOf === 'function') this._windowOf(sid, bridge); };
    // the moment the device handle exists — BEFORE its open answer: keep what arrives early, and hear the input road's writable
    const prewire = (chan) => {
      if (attachGone) { if (isPty) { try { handle.kill(); } catch { } } else letGo(); return; }   // the attach side died while the open was asked: a live pty is ended (onDead found no handle yet), a pipe session is an orphan
      attachChan = chan; early = [];
      handle.onData = (buf) => { early.push(buf); };
      handle.onWritable = () => {   // the device link took the queued input: the attach side may send again
        const n = owedAttach; owedAttach = 0; if (n) { try { mux.credit(chan, n); } catch { } }
      };
    };
    // after the open has gone to the attach side: the output road, then the kept bytes through it in order
    const wire = (chan) => {
      if (attachGone) return;   // the orphan's road is already set (onDead / prewire)
      handle.onData = (buf) => {   // device → attach: the device is credited for what the attach side took
        let ok = false; try { ok = mux.data(chan, buf) !== false; } catch { ok = false; }
        if (ok) { try { handle.credit(buf.length); } catch { } } else owedDevice += buf.length;
      };
      const kept = early || []; early = null;
      for (const b of kept) handle.onData(b);
    };
    const mux = new Mux(sock, {
      onControl: async (msg) => {
        if (msg.op === 'hello') {
          if (msg.protoVersion !== PROTO_VERSION) { mux.control({ op: 'proto-mismatch', protoVersion: PROTO_VERSION }); sock.end(); return; }
          // lane vault-e2e-password-fix-r2: the device token is the vault's — LOCKED ⇒ the attach is told by name and the link
          // closed (a throw here would be an unhandled rejection in the hub); its wrapper retries after the unlock
          let want = null;
          try { want = this.hostTokenFor(deviceId); } catch (e) { const locked = !e || !e.code || e.code === 'vault_locked'; mux.control({ op: 'session-error', error: (e && e.message) || 'the vault is locked', ...(locked ? { code: (e && e.code) || null } : { code: 'not-linked', wait: true }) }); sock.end(); return; }
          // verify-r3: THE ONE DOOR — a constant-time compare over the two digests (a raw `!==` stops at the first differing
          // character; any local process may knock on this loopback port)
          const PT = require('./pairing-token.js');
          if (!want || !PT.tokenMatches(msg.hostToken, PT.tokenHash(want))) { mux.control({ op: 'auth-fail' }); sock.end(); return; }
          authed = true;
          mux.control({ op: 'hello-ack', protoVersion: PROTO_VERSION, daemonVersion: 'bridge', platform: process.platform, arch: process.arch, nodeVersion: process.version, capabilities: [] });
          return;
        }
        if (!authed) { sock.end(); return; }
        // PTY / terminal-on-dial (B-0d70): proxy a device node-pty session
        // (open-session / resize / kill + live bytes). No offset/replay — a
        // pty is live; pty-wrapper respawns the attach on transport death.
        if (msg.op === 'open-session') {
          const chan = msg.chan;
          isPty = true;
          const held = msg.hold && typeof msg.hold === 'object' ? msg.hold : null, back = !!held && held.again === true;   // back: an attach to what the machine still holds, no start in it
          let nth = 0;   // this open's place among this window's: what an earlier attach's open answers late is no word about the program a later one is on
                         // (its own true end is dropped too: an end may then stay owed for a program that is over, and its STOP finds nobody)
          if (bridge) {
            bridge.ptys = (bridge.ptys || 0) + 1; nth = bridge.opens = (bridge.opens || 0) + 1; bridge.ended = false; bridge.over = null; bridge.back = back;
            if (held) bridge.hold = { sid: String(held.sid || ''), resumable: held.resumable === false || held.resumable === 'ask' ? held.resumable : true };
            if (typeof this.holdOf === 'function') this._windowOf(sid, bridge);   // seen now, so its going is known even when it goes before the first look
          }
          let sent = false;   // whether the open left for the machine
          /** what ended on the machine: a holder's own word is kept (its program over or not, and why) → the number the attach is told */
          const endOf = (code) => { const o = held ? overOf(code) : null; if (bridge && bridge.opens === nth) { bridge.ended = !!o && o.ended; bridge.over = o && o.word; } return o ? (o.ended ? EXIT_ENDED : EXIT_NO_ROAD) : code; };
          try {
            // a machine removed from this hub is not waited for: no dial of it will ever be accepted
            if (this.paired && this.paired(deviceId) === false) { mux.control({ op: 'session-error', chan, code: 'machine-removed', error: 'this machine was removed from VibeSpace — this window cannot reach it any more.' }); return; }
            const dm = await this.deviceForDial(deviceId);
            // the window went while its machine was asked for (its Terminate, its attach's end): nothing is opened for nobody
            if (attachGone || this._bridges.get(sid) !== bridge) { try { sock.destroy(); } catch { } return; }
            // B-7e2d (主开发 r14696 / r14710 MUST 1): the conversation's id is THIS bridge's own (the one the dial's ensure made it with),
            // never a field of the loopback message — the agent records this terminal's root under it (codex-own-thread)
            // `kept` (B-fb3d): this open holds no start — it goes back to a program the machine holds, and the client's answer comes at its
            // holder's word: `existing`, or a rejection by name where there is none (below)
            handle = await dm.openSession({ kept: back ? HELD_WORD : '', holder: back ? String(held.sid || '') : '', cmd: msg.cmd, args: msg.args, cols: msg.cols, rows: msg.rows, cwd: msg.cwd, env: msg.env, manualCredit: true, sid });
            sent = true;
            prewire(chan);
            if (bridge) bridge.ptyHandle = handle;   // so close(sid) can end it
            const ready = await (back ? this._word(handle) : handle.ready);
            if (back) this._clientUnread(sid, deviceId, early);
            // a dead link reaches every open handle as -1 (DeviceManager's mux.onDead); a process's own end is never below 0. The first
            // closes the loopback — the attach waits and comes back to the holder; only the second is the window's end
            handle.onExit = (code) => { if (code === -1) { try { mux.destroy?.(); } catch { } try { sock.destroy(); } catch { } return; } const told = endOf(code); try { mux.control({ op: 'session-exit', chan, code: told }); } catch { } };
            mux.control({ op: 'session-open', chan, pid: ready.pid, ...(ready.existing === true ? { existing: true } : {}) });
            wire(chan);   // after the open: the kept bytes follow it, in order
            if (ready.existing !== true) this._programOpened(sid, { cmd: msg.cmd, args: msg.args });
            if (ready.existing === true && typeof this.onBack === 'function') { try { this.onBack(sid); } catch (e) { this.log(`bridge ${sid}: that it is back on its program was not taken (${(e && e.code) || 'an error'})`); } }   // r17919: whoever asks its machine about that program can ask again
            // apply a resize that arrived while we were still opening (the mux
            // fires onControl un-serialized, so a startup SIGWINCH can beat the
            // open — review finding)
            if (pendingResize) { try { handle.resize(pendingResize.cols, pendingResize.rows); } catch { } pendingResize = null; }
          } catch (e) {
            const code = (e && e.code) || null, words = (e && e.message) || 'session error';
            // THE HOLDER IS GONE (主开发 r15117): the way back met no program and opened none — no `session-open`, no word of a new program. What it
            // wrote (the holder's own sentence) goes to the window, then its end
            if (code === 'holder-gone' && overOf(e.word)) { const told = endOf(e.word); this._clientUnread(sid, deviceId, early); wire(chan); mux.control({ op: 'session-exit', chan, code: told }); return; }
            if (code === 'holder-silent') { try { handle.kill(); } catch { } }   // its client there, never the program
            const wait = sent && words === LINK_LOST_OPENING ? 'link-lost' : code === 'vault_locked' ? code : code === KEY_UNREAD ? 'not-linked' : REFUSALS.has(code) ? null : !sent ? 'machine-away' : back ? 'not-attached' : null;
            if (!wait && !sent && !back && bridge && bridge.opens === nth) bridge.ended = true;   // refused by name before the start was sent: nothing of this window runs there, nothing is owed
            if (wait === 'not-attached') this.log(`bridge ${sid}: the machine could not attach to its program (${code || 'no code'}) — tried again`);
            mux.control({ op: 'session-error', chan, error: words, code: wait || code, ...(wait ? { wait: true } : {}) });
          }
          return;
        }
        if (msg.op === 'resize-session') { live(); if (handle) { try { handle.resize(msg.cols, msg.rows); } catch { } } else { pendingResize = { cols: msg.cols, rows: msg.rows }; } return; }
        if (msg.op === 'kill-session' && handle) { try { handle.kill(); } catch { } return; }
        if (msg.op === 'open-pipe-session' || msg.op === 'attach-pipe-session') {
          const chan = msg.chan;
          try {
            const dm = await this.deviceForDial(deviceId);
            handle = await dm.openPipeSession({
              sid: msg.sid || sid,
              cmd: msg.op === 'open-pipe-session' ? msg.cmd : undefined,
              args: msg.args, cwd: msg.cwd, env: msg.env,
              offset: msg.offset || 0,
              manualCredit: true,
              ...(msg.input ? { input: msg.input } : {}),   // B-4816: the attach's name and those it asks for: the machine's to read, not the hub's
            });
            handle.onEarlierInputLost = (m) => { try { mux.control({ op: 'earlier-input-lost', chan, sid: m.sid, name: m.name, arrived: m.arrived, taken: m.taken, code: m.code }); } catch { } };
            handle.onInputLost = (m) => { try { mux.control({ op: 'input-lost', chan, sid: m.sid, code: m.code, taken: m.taken, ...(m.over ? { over: true } : {}) }); } catch { } };   // B-4f35: said on, on the attach's own channel (its bytes went on one for one, so the count holds); from the start: it may come in one read with the answer to the open
            prewire(chan);   // B-beaf: an attach already gone is let go here; the bridge still awaits `ready` (a refusal is caught)
            const ready = await handle.ready;
            // A real CHILD exit arrives as the _remote_exit sentinel in the
            // byte stream — reaching onExit here means the DEVICE LINK died
            // (DeviceManager's mux.onDead fires s.onExit(-1) on every open
            // handle). Discarding it froze dial chat permanently after any
            // link drop (B-b87b CRITICAL): the attach client kept a healthy
            // loopback socket to a corpse, input written into the void. Tear
            // the loopback DOWN so the attach client dies and chat-wrapper's
            // backoff respawns it against a re-dialed device.
            handle.onExit = () => { try { mux.destroy?.(); } catch { } try { sock.destroy(); } catch { } };
            mux.control({ op: 'pipe-session-open', chan, pid: ready.pid, existing: !!ready.existing, exited: ready.exited, ...(ready.inputs ? { inputs: ready.inputs } : {}) });
            wire(chan);   // after the open: the kept bytes (a replay's first part) follow it, in order
          } catch (e) {
            mux.control({ op: 'session-error', chan, error: e.message, ...(/^(no-room|record-unread)$/.test(e.code) ? { code: e.code } : {}) });   // B-a89e: said on: the attach makes «not known» of it (src/agentd/attach-cli.js)
          }
          return;
        }
        // kill-pipe-session etc. — forward best-effort
        if (msg.op === 'kill-pipe-session' && handle) { try { handle.kill(); } catch { } }
      },
      onData: (chan, buf) => {   // attach → device: the attach side is credited for what the device link took
        live();
        if (!handle) { try { mux.credit(chan, buf.length); } catch { } return; }
        let ok = true; try { ok = handle.write(buf) !== false; } catch { ok = true; }   // the bytes as bytes (a character split across two frames stays whole); a dead link drops it, as before
        if (ok) { try { mux.credit(chan, buf.length); } catch { } } else owedAttach += buf.length;
      },
      onWritable: (chan) => {   // the attach side took the queued output: the device may send again
        if (chan !== attachChan || !owedDevice || !handle) return;
        const n = owedDevice; owedDevice = 0; try { handle.credit(n); } catch { }
      },
      onDead: () => {
        // A PIPE (chat) session is the keeper model — the daemon-owned child
        // lives on and reattaches by offset, so leave it. A PTY (terminal)
        // is only reachable through this attach: on attach death its device
        // pty ends — a dtach client where the program is held (the program
        // lives on, the next attach meets it), the program itself where the
        // machine has no dtach (never left behind with no window; the start
        // is not repeated: the attach that comes back only attaches).
        if (isPty && handle) { try { handle.kill(); } catch { } }
        if (isPty && bridge && bridge.ptyHandle === handle) bridge.ptyHandle = null;
        live(true);   // before its look: a window that goes with its attach was there until now
        if (isPty && bridge) { bridge.ptys = Math.max(0, (bridge.ptys || 1) - 1); if (!bridge.ptys) this._look(sid, Math.min(this.lookMs, this.soonMs)); }
        attachGone = true;
        // THE ORPHAN / B-beaf (3): a pipe session's device channel — its device-side TAIL ends now on a daemon that says
        // pipe-detach (the session and its buffer live on; the next attach comes with its offset on a new channel), else
        // back to the release's road (see above)
        if (!isPty && handle) letGo();
        // B-beaf r2 (#8): a mux that died of missed pongs (an attach stuck in a blocking stdout write) still has its socket —
        // end it, so the attach exits now and reattaches with its offset (its later input would go to a let-go channel)
        if (!isPty) { try { sock.destroy(); } catch { } }
      },
    });
  }
}

module.exports = { REFUSALS, DialSessionBridge };
