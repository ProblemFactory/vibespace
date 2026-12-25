'use strict';
/**
 * ONE way to reach a profile browser on ANY machine (agent browser P4,
 * docs/design-agent-browser-v2 §3.6 / §7.3 / D5 (b)). ORCH tier: it owns only
 * the DISPATCH — which transport reaches the machine named by `hostId` — while
 * the op names/shapes live in the SHARED table src/browser-serve.js and the
 * work runs where the browser lives. The same shape as
 * src/server/opencode-access.js, on purpose.
 *
 *   hostId falsy    → this machine's own facts (the shared module in-process;
 *                     the local rung is the transport with zero hops)
 *   paired device   → the `browser-serve` agentd op (the daemon bundles the
 *                     same module and runs the same runBrowserServeOp)
 *   a handle that cannot run the op → REFUSED by name (`host_needs_daemon`):
 *                     there is no shipped single-file rung for a browser yet,
 *                     and a silent local fallback would start the browser on
 *                     the wrong machine. ON THE REAL HostManager an ssh host
 *                     is given the bundled daemon over ssh (device() →
 *                     ensureAgentdOnHost) and SERVED; a failed bootstrap is
 *                     host_unavailable naming the reason; host_needs_daemon on
 *                     a real DeviceManager = its capability gate (an agent
 *                     predating browser-serve) — test-desktop-serve §5
 *
 * THE CDP FORWARD (§7.3 "transport is nearly free", §6.1): a browser's
 * loopback CDP port on a paired machine becomes a hub-side loopback url —
 * `net.createServer` on 127.0.0.1:0 piping each connection into
 * `device.tcpForward(remotePort)` over the existing agentd data plane, the
 * PortForwardManager shape verbatim. The device is resolved PER CONNECTION
 * (a re-dial stop()s the old DeviceManager; a captured handle would go stale).
 * NAT-proof, nothing public, nothing on a LAN. ONE listener per (hostId,
 * remotePort), REFERENCE-COUNTED: two records may name the same port (a
 * profile browser's own port and a `cdp` profile pointed at it), so a
 * record's release drops ONE reference and the listener closes at zero —
 * never under the other record's feet. `shutdown()` and a forced close are
 * the only unconditional teardowns.
 * A SLOW CLIENT (row B-54e3, 主开发 r15625 (b); src/slow-reader.js): the machine's browser is read no faster than this side's socket
 * takes, and a client that dialed the forward ITSELF (a driver on the raw road) and takes no byte for READS_NOTHING_MS while bytes wait
 * for it loses its connection, by name: the journal, and each different `onEnded` ({hostId, remotePort, quietMs, held}: whose browser
 * that is, its asker reads off its own records; a release takes no listener away, so an asker hands the SAME function each time). The
 * mediating proxy's own connection is never ended here: it rests while ITS client is slow, and that client has its own clock there.
 */
const net = require('net');
const B = require('../browser-profiles.js');
const S = require('../browser-serve.js');
const M = require('../browser-mediation.js');
const SLOW = require('../slow-reader.js');
const { refusedByName } = require('../device-acts.js');   // row B-1bcc: a refusal of the machine's Hub automation list: judged, not sent

let installed = null;
/** The wired layer; an unwired process gets a LOUD refusal, never a no-op. */
function access() {
  return installed || {
    call: async () => { const e = new Error('the browser access layer is not wired on this instance'); e.code = 'host_unavailable'; throw e; },
    forwardCdp: async () => { const e = new Error('the browser access layer is not wired on this instance'); e.code = 'host_unavailable'; throw e; },
    hostKnown: () => false, held: () => null, closeForward: () => false, forwards: () => [],
  };
}

const named = (code, msg) => { const e = new Error(msg); e.code = code; return e; };
/** r13952 (c)(d): a machine's words at this door are another party's text — the WHOLE text masked first (B.maskSignIns), then bounded
 *  (the cut after the mask, never in the middle of a sign-in it would then show raw). → a string */
const DOOR_TEXT_MAX = 600;
const doorText = (s, max = DOOR_TEXT_MAX) => B.maskSignIns(String(s == null ? '' : s)).slice(0, max);

/**
 * @param hosts   HostManager (deviceBounded / get / isLocal) or null (local only)
 * @param env     () => the sanitised base env for the LOCAL rung (agentEnv)
 * @param local   an install()ed browser-serve handle (injectable for the gate)
 */
function create({ hosts = null, env = () => ({}), homeDir = undefined, local = null, log = console, install = true, connectMs = 8000, readsNothingMs = SLOW.READS_NOTHING_MS } = {}) {
  let localFacts = local;
  const localOf = () => { if (!localFacts) localFacts = S.install({ env: env(), homeDir, log }); return localFacts; };
  const forwards = new Map(); // `${hostId}:${remotePort}` → { server, sockets, localPort, hostId, remotePort, refs }
  const opening = new Map(); // key → the in-flight listen (so a concurrent second caller joins it)

  function isLocal(hostId) { return !hostId || hostId === 'local' || (hosts && typeof hosts.isLocal === 'function' && hosts.isLocal(hostId)); }
  /** Is this a machine we know (paired device / ssh host)? Local always. */
  function hostKnown(hostId) {
    if (isLocal(hostId)) return true;
    if (!hosts || typeof hosts.get !== 'function') return false;
    try { return !!hosts.get(hostId); } catch { return false; }
  }
  async function deviceOf(hostId, by) {   // by: whose press its connect is (row B-0577)
    if (!hosts || typeof hosts.deviceBounded !== 'function') throw named('host_unavailable', 'remote machines are not configured on this instance');
    if (typeof hosts.unreadWords === 'function' && hosts.unreadWords()) throw named('host_unavailable', `the paired machines cannot be read right now — ${hosts.unreadWords()}`);   // also (the B-f276 remainder's read r3, Y6): never «not paired any more» for a held list
    if (!hostKnown(hostId)) throw named('unsupported-host', `${JSON.stringify(hostId)} is not a paired machine on this instance`);
    let dm;
    try { dm = await hosts.deviceBounded(hostId, connectMs, { by }); }
    catch (e) { throw Object.assign(named('host_unavailable', `${hostId}: ${e && e.message}`), { unanswered: true }, refusedByName(e) ? { unasked: true } : {}); }
    if (typeof dm.browserServe !== 'function') throw named('host_needs_daemon', `${hostId}: this machine's agent cannot serve a browser (no daemon, or one that predates browser-serve) — upgrade the agent on it`);
    return dm;
  }

  /** row B-0577: a person's press that comes to this machine by a way that is up already (a kept forward, a browser on record), whose connections carry no name: its link is opened first, in
   *  that person's name, by the one rule (src/hosts.js openFor: only where that machine is not linked and its list would hold the hub) */
  async function openFor(hostId, by) { if (by && !isLocal(hostId) && hosts && typeof hosts.openFor === 'function') await hosts.openFor(hostId, by); }

  /** row B-456e U2: whose a profile is, as a machine says it → the four fields this hub reads, each bounded here again (another computer's
   *  answer; the name is a person's word, drawn as text): anything else is dropped. PURE. */
  const ownerSaid = (o) => (o && typeof o === 'object' ? { state: ['mine', 'another', 'none'].includes(o.state) ? o.state : 'unreadable', id: String(o.id || '').slice(0, 32), at: Number.isFinite(o.at) ? o.at : null, name: S.ownerNameOf(o.name), ...(o.made === true ? { made: true } : {}), ...(o.claimed ? { claimed: String(o.claimed).slice(0, 12) } : {}) } : null);
  /** Run ONE browser-serve op on the machine named by hostId. Throws a
   *  coded error on every failure (no silent failures law); the op's own
   *  `{ok:false, code, error}` is thrown too, so callers see ONE shape. */
  async function call(hostId, action, params = {}, { by = 'system:browser-access' } = {}) { // lane device-act-audit: `by` = who asked
    if (!S.BROWSER_SERVE_OPS.includes(action)) throw named('bad-request', `unknown browser-serve op '${action}'`);
    let r;
    if (isLocal(hostId)) r = await S.runBrowserServeOp(localOf(), action, params);
    else {
      const dm = await deviceOf(hostId, by);
      try { r = await dm.browserServe(action, params, { by }); }
      // `mayRun` (主开发 r15909 (c)): the ask went out and no answer came — the machine may still be at it (whatever was asked; a removal alone
      // reads it: src/server/browser-keeper.js removeOnMachine). `unanswered` (r15943 (a)): it is this MACHINE that gave no answer, never this side's list of them
      catch (e) { throw Object.assign(named(e && (e.code === 'host_needs_daemon' || e.code === 'builds_unsupported' || e.code === 'remove_unsupported' || e.code === 'stop_facts_unsupported' || e.code === 'owner_unsupported') ? e.code : 'host_unavailable', `${hostId}: ${e && e.message}`), e && !e.stage && (e.code === 'request-timeout' || e.code === 'link_lost') ? { mayRun: true } : {}, { unanswered: true }, refusedByName(e) ? { unasked: true } : {}); } // lane browser-admin 2a: an agent too old to list builds says so by name
    }
    // lane remote-profile-start: a machine's refusal keeps its ONE step (`{code, command, shell}`) for whoever says it
    // r13949 (round 310 point 3): a machine's refusal words are MASKED here, the hub's one door — an agent that predates the masked reply
    // (a mixed pair) hands its driver's raw words; every reader after this door (the keeper's record and its thrown error, the page, the
    // browser CLI, a journal line) reads the masked text
    if (r && r.owner) r.owner = ownerSaid(r.owner);
    // 主开发 r15311 (2): an agent from before those words hands its driver's sentence about a page as it came: a start is told as a start on this road too
    if (action === 'start' && r && r.ok === false) { const u = B.startUnreadyOf({ all: r.said }); if (u) { r.said = u; if (r.closed !== true) r.error = B.startSentence(u); } }
    if (!r || r.ok === false) throw Object.assign(named((r && r.code) || 'op_failed', (r && r.error) ? doorText(r.error) : `browser-serve ${action} failed on ${hostId || 'this machine'}`), r && r.step ? { step: r.step } : {}, r && typeof r.said === 'string' && r.said ? { said: doorText(r.said, 300) } : {}, r && r.owner ? { owner: r.owner } : {}, r && r.browser && typeof r.browser === 'object' ? { browser: r.browser } : {}, r && r.closed === true ? { closed: true } : {}, r && r.late === true ? { late: true } : {});   // 主开发 r9527 / r9767: the driver's own words ride beside the refusal (the record's lastError keeps them; the message is today's); row B-456e U2: whose the profile is there, the browser that runs, and that one was closed before the failure
    return r;
  }

  /**
   * A hub-side loopback listener for a paired machine's loopback port.
   * Idempotent per (hostId, remotePort); returns `{localPort, url, close}`
   * where `url` is `remoteUrl` re-pointed at the forward (scheme + path kept).
   * For the LOCAL machine no forward is made: the port is already ours.
   * row B-456e U2: `onBreak()` = the MACHINE's side ended a connection first, or gave none (a browser that went, a tab that closed, a link
   * that dropped: which one is the caller's question) — said for each, never judged here; nothing is said for one this side ended, nor for
   * one that carried a short question alone (`GET /json…`): a browser closes that one when it has answered.
   */
  async function forwardCdp(hostId, remotePort, { remoteUrl = null, onBreak = null, onEnded = null, by = undefined } = {}) {   // by: whose press opens it (row B-0577); a connection through it later is the hub's
    const rp = Number(remotePort);
    if (!Number.isInteger(rp) || rp < 1 || rp > 65535) throw named('bad-request', `bad CDP port ${JSON.stringify(remotePort)}`);
    if (isLocal(hostId)) return { localPort: rp, url: B.forwardedCdpUrl(remoteUrl || rp, rp), close: () => false, local: true };
    const key = `${hostId}:${rp}`;
    if (by && forwards.has(key)) await openFor(hostId, by);   // its listener stands, the way behind it may not
    const have = forwards.get(key);
    if (have) { have.refs++; if (typeof onBreak === 'function') have.onBreak = onBreak; if (typeof onEnded === 'function') have.ended.add(onEnded); return { localPort: have.localPort, url: B.forwardedCdpUrl(remoteUrl || rp, have.localPort), close: () => closeForward(key) }; }
    // two records starting at once on the same key share ONE listen (the
    // second joins the first's promise instead of minting a second server)
    if (opening.has(key)) { await opening.get(key); return forwardCdp(hostId, rp, { remoteUrl, onBreak, onEnded, by }); }   // …of the hub's own that the list refused: nothing stands then, and this one opens it in its own name
    const p = (async () => {
      await deviceOf(hostId, by); // fail loud NOW so the caller can say "device offline"
      const sockets = new Set(), ended = new Set(typeof onEnded === 'function' ? [onEnded] : []);
      const broke = () => { const f = forwards.get(key); if (f && f.server === server && f.onBreak) { try { f.onBreak(); } catch (err) { log.warn?.(`[browser] cdp forward ${key}: its watcher failed — ${(err && (err.code || err.name)) || 'an error'}`); } } };
      const server = net.createServer({ allowHalfOpen: true }, async (sock) => {
        sock.setNoDelay(true); // the browser view's screencast and input: never behind Nagle (the desktop forward's twin)
        sockets.add(sock);
        sock.on('close', () => sockets.delete(sock));
        sock.on('error', () => { try { sock.destroy(); } catch { /* gone */ } });
        let h, over = false, question = null;
        sock.on('end', () => { over = true; });   // row B-456e U2: this side was done first — the machine's close after it is no break
        try { const dm = await deviceOf(hostId); h = await dm.tcpForward(rp); }
        catch (e) { log.warn?.(`[browser] cdp forward ${key}: upstream failed — ${e && e.message}`); try { sock.destroy(); } catch { /* gone */ } broke(); return; }
        if (sock.destroyed) { try { h.close(); } catch { /* gone */ } return; }
        h.onData = SLOW.toSocket(h, sock, {
          endMs: readsNothingMs, counts: () => !SLOW.isHubReader(sock),
          onEnd: (e) => {
            log.warn?.(`[browser] cdp forward ${key}: ${M.slowClientJournal(e)}`);
            for (const fn of ended) { try { fn({ ...e, hostId, remotePort: rp }); } catch (x) { log.warn?.(`[browser] cdp forward ${key}: a listener of an ended client threw — ${(x && x.code) || 'failed'}`); } }
            try { sock.destroy(); } catch { /* gone */ }
          },
        });
        h.onClose = () => { const first = !over && !question && !sock.destroyed; try { sock.end(); } catch { /* gone */ } if (first) broke(); };
        const up = SLOW.fromSocket(h, sock);
        sock.on('data', (b) => { if (question === null) question = /^[A-Z]+ \/json\b/.test(b.toString('latin1', 0, 24)); up(b); });
        sock.on('close', () => { try { h.close(); } catch { /* gone */ } });
      });
      const localPort = await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', () => resolve(server.address().port));
      });
      forwards.set(key, { server, sockets, localPort, hostId, remotePort: rp, refs: 1, onBreak: typeof onBreak === 'function' ? onBreak : null, ended });
      log.log?.(`[browser] cdp forward: 127.0.0.1:${localPort} → ${hostId}:${rp}`);
      return { localPort, url: B.forwardedCdpUrl(remoteUrl || rp, localPort), close: () => closeForward(key) };
    })();
    opening.set(key, p.catch(() => { }));
    try { return await p; } finally { opening.delete(key); }
  }
  /** Release ONE reference on the (hostId:remotePort) forward; the listener
   *  and its connections go down when the last holder releases (or on
   *  `force`). Returns true when THIS call tore the listener down. */
  function closeForward(key, { force = false } = {}) {
    const f = forwards.get(key);
    if (!f) return false;
    f.refs = Math.max(0, f.refs - 1);
    if (f.refs > 0 && !force) return false;
    for (const s of f.sockets) { try { s.destroy(); } catch { /* gone */ } }
    try { f.server.close(); } catch { /* gone */ }
    forwards.delete(key);
    return true;
  }
  function listForwards() { return [...forwards.values()].map((f) => ({ hostId: f.hostId, remotePort: f.remotePort, localPort: f.localPort, connections: f.sockets.size, refs: f.refs })); }
  function shutdown() { for (const k of [...forwards.keys()]) closeForward(k, { force: true }); }

  /** the B-f276 remainder's cure: the paired machines cannot be read right now → the hold's words (a held list is never «not paired») */
  const held = () => (hosts && typeof hosts.unreadWords === 'function' && hosts.unreadWords()) || null;
  const layer = { call, openFor, forwardCdp, closeForward, forwards: listForwards, hostKnown, held, isLocal, shutdown, _local: localOf };
  if (install) installed = layer;
  return layer;
}

module.exports = { create, access };
