/**
 * PortForwardManager (B-0b60, the tunnel path) — vscode-style port forwarding
 * over the EXISTING agentd data plane. A machine (dial OR ssh) running the
 * device daemon exposes its loopback services; we bind a local 127.0.0.1 port
 * and pipe every connection into `device.tcpForward(remotePort)` (the same
 * mux primitive VNC + device-folder-mount already use), so a dev server on the
 * machine's 127.0.0.1:5173 becomes reachable at http://127.0.0.1:<localPort>
 * on THIS instance — NAT-proof, no public exposure, no frps.
 *
 * frps/frpc (PUBLIC internet exposure of a local port) is a DIFFERENT, deferred
 * path that needs the reverse-proxy server infra — see backlog B-0b60. This
 * manager is the private/tunnel half and reuses only verified primitives.
 *
 * Persistence: data/port-forwards.json — desired forwards re-established on
 * boot + when a machine (re)links.
 */
'use strict';
/** r13967 (4): THE HEAL SWEEP's PACE A FORWARD — a forward the relay refuses is asked again at most this often. src/plugins/frp.js's
 *  unproven notice closes when no publish was asked for WANT_MS: that bound stays well above this pace (a leg pins it), so a standing
 *  cause is never closed and filed anew between two asks. */
const HEAL_RETRY_MS = 5 * 60000;

const net = require('net');
const fs = require('fs');
const path = require('path');
const { probeProto } = require('./plugins');
const PI = require('./proc-identity.js'), PE = require('./server/page-end.js');   // B-55ac: an end pressed on a page names the process, not its number alone
const SLOW = require('./slow-reader.js');   // row B-54e3: a forward takes no more from the far side while its near side is full

const os = require('os');
const LOCAL_ID = '__local__'; // machine #0 — this instance itself
const BY_FORWARD = 'system:port-forward';   // whose act a forward's connection is where nobody is known to have made it
/** S-ports follow (主开发 r12169 F1 (b) / r12173 S3): THE ONE REFUSAL of a forward removed meanwhile — its start overtaken, or its row gone
 *  by the time its press answers (another page's Remove, its machine's removal): told by name, never an empty answer */
const forwardGone = () => Object.assign(new Error('this forward was removed meanwhile'), { code: 'forward_gone', status: 409 });
/** B-ae8c (主开发 r12053, «NEVER BY AN ADDRESS»): a forward in a JOURNAL line. A LAN forward's id is built from the target a person
 *  typed ('pf-' + its machine's id + '-' + target:port), so it is said by its machine's id, its port and the target's KIND; any other
 *  forward by its id (its machine's id and its port). The stored id is not changed — only what the journal prints. */
const forwardWord = (rec) => (rec && rec.targetHost ? `${rec.hostId} (a LAN target, port ${rec.remotePort})` : String((rec && rec.id) || '?'));
// B-73c4: the instance URL's own relay file (src/server/instance-url.js PROXY_NAME — its own store's): never judged an orphan here
const INSTANCE_PROXY = 'vibespace-instance';
/** B-73c4: a name as the relay writes its file (src/plugins/frp.js: [^\w-] → _, 60 at most) */
const relayFileName = (n) => String(n).replace(/[^\w-]/g, '_').slice(0, 60);
// -p adds process names (own-user processes always visible; drop it if the ss
// build errors). macOS/BSD: lsof (its first column IS the command name).
const PORT_SCAN = `command -v ss >/dev/null 2>&1 && { ss -tlnpH 2>/dev/null || ss -tlnH 2>/dev/null; } || lsof -nP -iTCP -sTCP:LISTEN 2>/dev/null`;
// ss -p only names SOCKETS YOU OWN — on a docker box every container port
// (root's docker-proxy) scans nameless (owner report: AIDev rows had zero
// detail). docker's own port table recovers the container name without root.
const DOCKER_PORTS = `command -v docker >/dev/null 2>&1 && docker ps --format '{{.Names}}\t{{.Ports}}' 2>/dev/null || true`;
// last-resort OWNER labeling: /proc/net/tcp's uid column names who owns a
// listener even when the process is invisible to us (root services, other
// users) — "root"/"postgres" is honest detail where a name is impossible
/** B-91aa: the names the docker CLI reads from the hub's env (where its daemon is, its config) — the ONLY ones its starter request carries */
const DOCKER_ENV_NAMES = ['DOCKER_HOST', 'DOCKER_CONTEXT', 'DOCKER_CONFIG', 'DOCKER_CERT_PATH', 'DOCKER_TLS_VERIFY'];
const dockerEnv = () => { const o = {}; for (const k of DOCKER_ENV_NAMES) if (typeof process.env[k] === 'string') o[k] = process.env[k]; return o; };
const UID_PORTS = `cat /proc/net/tcp /proc/net/tcp6 2>/dev/null; echo ---PASSWD---; cat /etc/passwd 2>/dev/null`;
// local-watch noise: our own infrastructure listeners must not toast
const LOCAL_IGNORE_PROCS = new Set(['frpc', 'frps', 'tailscaled', 'sshd', 'rclone', 'Xtigervnc', 'Xvfb']);
// Known NON-web system listeners (vscode-style): still returned by detect(),
// but flagged `hidden` — the ports UIs fold them behind a "system listeners"
// expander and the new-port watch never notifies about them. DB servers
// (postgres/mysql/redis) are deliberately NOT here — forwarding one is a real
// use case. lsof truncates macOS names (ControlCe = ControlCenter/AirPlay).
const NONWEB_PROCS = new Set([
  'sshd', 'systemd', 'systemd-resolve', 'systemd-resolved', 'systemd-networkd', 'init', 'launchd',
  'dnsmasq', 'cupsd', 'cups-browsed', 'rpcbind', 'rpc.statd', 'chronyd', 'ntpd', 'master', 'exim4',
  'sendmail', 'smbd', 'nmbd', 'avahi-daemon', 'dtach', 'frpc', 'frps', 'tailscaled', 'vibespace-device',
  'Xtigervnc', 'Xvfb', 'x11vnc', 'dockerd', 'containerd', 'kubelet', 'rapportd', 'ControlCe', 'identityse', 'remoted',
]);
const NONWEB_PORTS = new Set([22, 25, 53, 111, 631]);


// r3009 (B-f276 family, lane bl-machines-a): port-forwards.json under THE STORE-READ LAW (src/store-read-hold.js, one helper for
// every store of the family) — see the constructor's read
const HOLD = require('./store-read-hold.js');
const { refusedByName } = require('./device-acts.js');   // PURE
const SR = require('./store-read.js');
const PF_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v);   // { forwards: [...], names?: {...} }

// r3287 (round wbbbpdgvd): ONE relay call of the replay is bounded — a relay that never answers leaves that row as it is, marked, and
// the replay ENDS (the jobs reconcile then runs with what it knows)
const RELAY_BOUND_MS = 20000;
/** how often a forward's connection whose caller is gone is looked at (`callerClosed`) */
const LEFT_LOOK_MS = 30 * 1000;

class PortForwardManager {
  /** @param deps { hosts, dataDir, broadcast, log, plugins, serverSetting } */
  constructor({ hosts, dataDir, broadcast, log, plugins, serverSetting, authEnabled = () => true, asksCode = () => false, hubPort = Number(process.env.PORT) || 3456, getJobs, relayBoundMs = RELAY_BOUND_MS, leftMs = LEFT_LOOK_MS, stillMs = SLOW.READS_NOTHING_MS, storeWriter = null }) {
    this._leftMs = leftMs; this._stillMs = stillMs;
    this._storeWriter = storeWriter;   // B-574d «mounts-and-forwards» (主开发 r4751 / r4758 / r4796, lane nl-mounts): the store writer port-forwards.json is written by (a suite's; else the process's)
    this.relayBoundMs = relayBoundMs;   // r3287: a relay call of the replay waits at most this long
    this._replayed = false;             // r3287: the list has REPLAYED once (restore's end) — the jobs reconcile's gate
    this._relayUnanswered = new Set();  // r3287: rows whose replay the relay did not answer within the bound (left as they are)
    this._pubGen = new Map();           // r3287: a publish's generation per row — an unpublish that waited never clears a newer publish
    this.getJobs = getJobs || null; // Background Work registry (2.343.0): service⇄ports sync
    this._authEnabled = authEnabled; this._asksCode = asksCode; this._hubPort = hubPort;   // 主开发 r19339: this VibeSpace's own port has no public address without a sign-in (_hubOpen)
    this.hosts = hosts;
    this.plugins = plugins || null; // PluginManager — for frp public exposure
    this.serverSetting = serverSetting || (() => undefined);
    this.file = path.join(dataDir, 'port-forwards.json');
    this.broadcast = broadcast || (() => {});
    this.log = log || (() => {});
    this._live = new Map(); // id → { server, sockets:Set, rec }
    this._followed = new WeakMap(); this._met = 0;   // the hub's own connections whose close is heard (`followCaller`); how many connections the listeners have met
    // r3009 (B-f276 family, lane bl-machines-a): THE STORE-READ LAW. The release read ANY failure as «no forwards», and the next
    // write — a person's Forward, a published service's forward, the heal sweep, a protocol change — wrote over the file: every forward,
    // label and protocol override and the kept public subdomain and port gone (the public URLs change). HELD: no forward is listed (the
    // Ports panel says why — heldWords), every change is refused by name, nothing is written over it, the boot's replay waits and runs
    // at the lift; nothing is torn down or re-minted (the relay's proxies stay as they are: nothing here removes by the list's
    // silence); it is read again off the loop; torn bytes are kept aside once per content, then the list starts empty
    this._hold = HOLD.create({
      file: this.file, valid: PF_SHAPE, code: 'ports_unread', aside: (mark) => this.file + '.corrupt-' + mark,
      words: (h) => `port-forwards.json in VibeSpace's data folder could not be read (${h.code}); VibeSpace reads it again every few minutes. No forward is lost: nothing is written over it, and new forwards wait until it reads. Addresses published before stay published at the relay; to take them all down now, stop the relay plugin.`,
      log: (m) => this.log('[ports] ' + m), onLift: (v, f) => this._lifted(v, f),
    });
    // B-574d (r4796): a list made AGAIN in this process (a suite's restart on the same data folder) lands what the last one still owed
    // before it reads the file; a hub's start owes nothing (pending() is false: no wait)
    { const W = this._writer(); if (W.pending(this.file)) W.flushSync([this.file], { waitedBy: 'port-forwards.json, a list made again in this process' }); }
    let read; try { read = { text: fs.readFileSync(this.file, 'utf-8') }; } catch (error) { read = { error }; }
    const a = SR.storeAnswer(read, { valid: PF_SHAPE });
    this._state = this._hold.start(a) === 'data' ? a.value : { forwards: [] };
    if (!Array.isArray(this._state.forwards)) this._state.forwards = [];
    // B-574d (r4796 (b)): the bytes on disk — a save that would write them again writes nothing. 主开发 r5919 (A START DOES NOT WRITE
    // WHAT IT ONLY READ): a MISSING file's «on disk» is its empty default — the start's replay of an empty list writes nothing, the file
    // stays missing until a real forward (its readers read missing as the empty list); a HELD read keeps null (nothing is written over it)
    this._asked = this._hold.held() ? null : a.state === 'data' ? JSON.stringify(this._state, null, 2) : a.state === 'missing' ? JSON.stringify({ forwards: [] }, null, 2) : null;
    try { const w = this._writer(); if (typeof w.landedRead === 'function') w.landedRead(this.file, this._asked); } catch { }   // r6005: what the read gave, told to the writer (its fact)
    // vscode-style NEW-port watch: sweep machines with a LIVE device link and
    // announce listeners that appeared since the last sweep (the machine's
    // first sweep is a silent baseline). Never opens a connection just to
    // watch: dial machines are checked only while dialed-in (device() fails
    // fast offline), ssh machines only while a device link already exists.
    this._seenPorts = new Map(); // hostId → Set(port)
    this._protoCache = new Map(); // `${hostId}:${port}` → { proto, ts }
    // Heal state: forwards whose boot _start()/frpPublish() failed (machine
    // not linked yet, frpc admin not up) retry on a timer — ssh machines have
    // NO dial-in event, so onMachineLinked alone can never heal them (the
    // machine-mounts pull-retry lesson, review finding).
    this._published = new Set(); // rec.id with a LIVE relay proxy from THIS process
    this._healRetryAt = new Map(); // rec.id → next attempt ts (5-min backoff)
    this._notLet = new Set();   // row B-0577: rec.id → that machine's Hub automation held the last way there back
    this._watch = setInterval(() => { this._healSweep().catch(() => {}); this._watchSweep().catch(() => {}); }, 30000);
    if (this._watch.unref) this._watch.unref();
  }

  /** Probe what a machine's port speaks (http / https / tcp) — local ports
   *  directly, remote ports through a fresh device-tunnel stream per pass.
   *  Cached 5 min per host:port (the panel re-renders often). */
  async probeHostPort(hostId, port, { fresh = false, targetHost = '', by } = {}) {
    const key = `${hostId}:${targetHost || ''}:${port}`;
    const hit = this._protoCache.get(key);
    if (!fresh && hit && Date.now() - hit.ts < 5 * 60 * 1000) return hit.proto;
    let proto;
    try { proto = await this._probeRaw(hostId, port, targetHost, by); } catch { return hit?.proto || null; } // unreachable — keep last knowledge
    this._protoCache.set(key, { proto, ts: Date.now() });
    return proto;
  }

  /** One uncached probe; THROWS when nothing answers (undecided — never 'tcp'). */
  async _probeRaw(hostId, port, targetHost = '', by) {
    const lan = targetHost && targetHost !== '127.0.0.1' && targetHost !== 'localhost' ? targetHost : null;
    return hostId === LOCAL_ID
      // LAN target from THIS instance → probe targetHost:port directly (the
      // service is NOT on loopback; probing loopback mislabeled it TCP)
      ? (lan ? probeProto({ connect: () => this._localSocket(lan, port) }, { timeoutMs: 1800 })
             : probeProto(port, { timeoutMs: 1800 }))
      : probeProto({ connect: () => this._remoteSocket(hostId, port, targetHost, by) }, { timeoutMs: 2500 });
  }

  /** The publish protocol (lane job-publish-stable, the 2026-10-04 incident: a boot-replayed service probed before it
   *  listened was republished TCP and lost its subdomain): the user's override wins; else a FRESH probe; a probe that
   *  cannot decide (nothing answers yet) keeps the forward's LAST known protocol — never a TCP fallback — and marks
   *  the forward `protoPending` so reprobe() / the heal sweep settle it once the backend answers. */
  async _decideProto(rec, by) {
    if (rec.protoOverride) return { proto: rec.protoOverride, why: 'override' };
    let proto = null;
    try { proto = await this._probeRaw(rec.hostId, rec.remotePort, rec.targetHost || '', by); } catch { }
    if (proto) return { proto, why: 'probe' };
    const last = rec.publicProto || rec.proto || '';
    return { proto: last || 'http', why: last ? 'nothing answers yet, kept the last protocol' : 'nothing answers yet, http by default', pending: true };
  }

  /** Adopt a relay answer. The public NAME is sticky (lane job-publish-stable): a publish in the other mode never
   *  discards the subdomain (or the TCP port) the user or the broker gave this forward — only an explicit unpublish
   *  clears them — so a forward that comes back as http gets its old https://<sub>.… URL again. */
  _adoptPublish(rec, r) {
    this._pubGen.set(rec.id, (this._pubGen.get(rec.id) || 0) + 1);   // r3287
    rec.publicUrl = r.url; rec.publicName = r.name; rec.publicProto = r.proto || null;
    rec.publicSub = r.subdomain || rec.publicSub || null;
    rec.publicPort = r.remotePort || rec.publicPort || null;
    this._published.add(rec.id);
    this._saidLeaves(rec);   // r14027 V2: THE ONE LANDING of every publish (the sweep's, a person's press, a mode change): its refusal episodes are over
    this._dropSaid = false;   // lane frp-token-proof: the relay takes a login again — the next drop is a new episode
    // lane job-notice-dedupe (fb-666f37fd38): the relay's success is THE fact a service job's public-URL state follows — told
    // here, in the same tick, whoever published (the heal sweep, a restore, a machine link, the Ports panel, the job itself)
    try { const jm = this.getJobs && this.getJobs(); if (jm && typeof jm.relayPublished === 'function') jm.relayPublished(rec, r.url || null); } catch (e) { this.log('jobs follow ' + rec.id + ': ' + e.message); }
  }

  /** A fresh direct TCP socket to <host>:<port> from THIS instance (used to
   *  probe a LAN/Tailscale target of a local forward). */
  _localSocket(host, port) {
    return new Promise((resolve, reject) => {
      const s = net.connect({ host, port });
      s.once('connect', () => resolve(s));
      s.once('error', reject);
      s.setTimeout(2500, () => { s.destroy(); reject(new Error('timeout')); });
    });
  }

  /** One fresh duplex stream to <hostId>'s <targetHost||loopback>:<port> over
   *  the device link — the same tcpForward primitive the forwards pipe over. A connection to ANOTHER address of that machine's network is an
   *  act there: `by` = who looks (row B-1bcc: the person who made or published the forward just now; none: the hub by itself, at a start, a link, a heal). */
  async _remoteSocket(hostId, port, targetHost, by) {
    const dm = await this.hosts.deviceBounded(hostId, undefined, { by });
    const h = await dm.tcpForward(port, targetHost || undefined, { by: by || BY_FORWARD });
    const { Duplex } = require('stream');
    const d = new Duplex({
      read() {},
      write(chunk, enc, cb) { try { h.write(chunk); cb(); } catch (e) { cb(e); } },
      destroy(err, cb) { try { h.close(); } catch { } cb(err); },
    });
    d.on('error', () => { });   // 主开发 r10041 (c): held from its creation — its caller's own listener (probeProto's, or tls.connect's) still hears every error
    h.onData = (b) => { try { d.push(b); } catch { } };
    h.onClose = () => { try { d.push(null); } catch { } };
    return d;
  }

  /** One watch pass over linked machines; new listeners broadcast as
   *  machine-ports-new. Ephemeral ports (>32767) and ports already forwarded
   *  are ignored. Gated by setting ports.watchNew (default on). */
  async _watchSweep() {
    if (this._hold.held()) return;   // r3228: held — which ports are forwarded is unknown: no port is «new» until the list reads
    try { const v = this.serverSetting('ports.watchNew'); if (v !== undefined && !v) return; } catch { }
    let all = [];
    try { all = (this.hosts.list?.() || []); } catch { return; }
    // machine #0 first — the instance itself is the PRIMARY workspace (a dev
    // server started in a local terminal is the flagship vscode case)
    const targets = [{ id: LOCAL_ID, name: 'This machine', transport: 'local' }, ...all];
    for (const h of targets) {
      if (!h || !h.id) continue;
      if (h.transport !== 'dial' && h.transport !== 'local') {
        // ssh: watch only over an ALREADY-connected device link
        let linked = false;
        try { linked = !!this.hosts._devices?.get(h.id)?.status().connected; } catch { }
        if (!linked) continue;
      }
      let ports;
      try { ports = await this.detect(h.id); } catch { continue; } // offline / no link — keep the old baseline
      const interesting = ports.filter((p) => p.port > 0 && p.port <= 32767);
      // ACCUMULATE seen ports — never reset to the current snapshot (owner
      // report: our own reverse-tunnel port churns per session lifecycle, so
      // replacing the set made the SAME port toast as "new" on every
      // reappearance). A port is news exactly once per server lifetime.
      const prev = this._seenPorts.get(h.id);
      const seen = prev || new Set();
      if (seen.size > 4000) seen.clear(); // bounded; a clear = one silent re-baseline
      const fwd = new Set(this._state.forwards.filter((r) => r.hostId === h.id).map((r) => r.remotePort));
      // compute novelty BEFORE recording (seen === prev by reference)
      let fresh = prev ? interesting.filter((p) => !seen.has(p.port) && !fwd.has(p.port) && !p.hidden) : [];
      for (const p of interesting) seen.add(p.port);
      this._seenPorts.set(h.id, seen);
      if (!prev) continue; // baseline sweep — silent
      // local: our own infrastructure (frpc admin, tailscale, VNC, …) must
      // not toast when a plugin starts after the baseline
      if (h.id === LOCAL_ID) fresh = fresh.filter((p) => !LOCAL_IGNORE_PROCS.has(p.proc) && p.port !== 7400);
      if (h.id === LOCAL_ID) fresh = fresh.filter((p) => !p.service); // registered services never toast as anonymous new ports
      if (fresh.length) {
        this.log(`new port(s) on ${h.id}: ${fresh.map((p) => p.port + (p.proc ? '(' + p.proc + ')' : '')).join(', ')}`);
        this.broadcast?.({ type: 'machine-ports-new', hostId: h.id, hostName: h.name || h.id, ports: fresh });
      }
      // Orphaned listeners (B-16d9): a dev server whose cwd was DELETED is
      // garbage regardless of when it appeared — announce on the baseline
      // sweep too (unlike new-port noise), but each pid only once.
      if (h.id === LOCAL_ID) {
        const seenO = this._seenOrphans || (this._seenOrphans = new Set());
        const freshO = interesting.filter((p) => p.orphan && p.pid && !seenO.has(p.pid));
        freshO.forEach((p) => seenO.add(p.pid));
        if (freshO.length) {
          this.log(`orphaned listener(s): ${freshO.map((p) => `${p.port}(${p.proc || '?'} pid ${p.pid}, its folder deleted)`).join(', ')}`);
          this.broadcast?.({ type: 'machine-ports-orphan', hostId: h.id, hostName: h.name || h.id, ports: freshO });
        }
      }
    }
  }

  _writer() { return this._storeWriter || require('./store-writer.js').storeWriter(); }
  /** B-574d «mounts-and-forwards» (主开发 r4751 / r4758 / r4796, lane nl-mounts): port-forwards.json goes through THE STORE WRITER (src/store-writer.js:
   *  its thread writes the temp, SYNCS it and renames it — a power loss never leaves the list empty or torn), the bytes made AT the
   *  write; ONE road for the file, so a later state always lands last. NO WRITE WHEN NOTHING CHANGED (r4796 (b)): the bytes the writer
   *  was last handed are never asked again — a dial-in of a machine with nothing to change, the heal sweep's retry that changed
   *  nothing, a service's restart that publishes the same address write NOTHING. THE CALLER NAMES THE SIDE (r4827): ONLY a person's own
   *  act — from the Ports routes (server.js passes `now`) and, r5036, a machine's REMOVAL (removeHost, unpairDialDevice pass `now`) —
   *  answers after its landing: the door AWAITS it (_landing below — B-574d family (4), slice S-ports: never the loop held for it; a
   *  write still owed is waited for too, an unchanged state included); every caller no person pressed (the jobs engine's forward and
   *  publish at a service's start or restart, its recheck, reprobe, the heal sweep, a dial-in, a probe's answer, the unpair at a LIFT,
   *  the boot's replay) rides the writer off the loop, and for them an unchanged state asks nothing even while a write is owed (no
   *  landing waited for, whatever the storage). A failed landing is the writer's own line (said at its first failure and every tenth)
   *  and stays owed; nothing is thrown (as before: said, never thrown). r3009: held ⇒ nothing written over the file */
  _persist({ now = false } = {}) {
    if (!this._hold.writable('a forward change')) return;
    try {
      const W = this._writer(), json = JSON.stringify(this._state, null, 2);
      if (json === this._asked && !(now && W.pending(this.file))) return;   // r4827: unchanged — nothing asked (a person's act still lands what is owed)
      W.dirty(this.file, { name: 'port-forwards.write', keyOf: true, produce: () => JSON.stringify(this._state, null, 2) });   // r6005: «equal to the disk» is the writer's fact
      this._asked = json;   // r6005 / r6051 (3): what is ASKED is recorded once the hand-off RETURNED — a hand-off that threw leaves the gate open, the same content is handed again
    } catch (e) { this.log('port-forward persist: ' + e.message); }
  }
  /** B-574d family (4), slice S-ports (主开发 r12116 / r12119, lane bl-windows; the law r11357): A PERSON'S ACT AWAITS ITS LANDING — it
   *  never holds the hub's loop for it. The writer's durable(): true once the state owed AT THIS CALL is on disk (whichever write lands
   *  it), false at a failed write (it stays owed, the writer retries) or at the bound. THE BOUND KEEPS TODAY'S LENGTH (R1): the writer's
   *  synchronous bound (a third of the stop's grace), or what is LEFT of a machine removal's ONE bound (r5156 / r5225: started at its
   *  first landing, here when this store is the first; a bound already spent waits for nothing, as the flush past its deadline did).
   *  A person's press waits only as long as the drive answers (`press`, src/store-writer.js). WHAT DID NOT LAND IS SAID (row B-574d (c), 主开发 r19493): the change holds here and is owed, and the door's plain
   *  success hid that a restart loses it. Each road of an act ends in its own answer, so the door asks `said(its answer)` → with `notOnDisk` while that landing is owed. → a promise */
  _landing(now) { const p = this._landingOf(now), n = this._landN = (this._landN || 0) + 1; return p.then((ok) => { if (ok) { if (n >= (this._missedN || 0)) this._missedN = 0; } else this._missedN = Math.max(n, this._missedN || 0); return ok; }); }
  said(body) { let owed = !!this._missedN; if (owed) { try { owed = this._writer().pending(this.file); } catch { /* it cannot be asked: as it was missed */ } } if (!owed) this._missedN = 0; return owed ? { ...body, notOnDisk: true } : body; }
  _landingOf(now) {
    try {
      const W = this._writer();
      if (typeof W.durable !== 'function') return Promise.resolve(true);   // a writer that writes in place (a suite's stand-in)
      let timeoutMs = typeof W.flushDeadline === 'function' ? W.flushDeadline() - W.flushDeadline(0) : undefined;   // (a stand-in with no clock: its own bound)
      if (now && now.bound) { const b = now.bound; if (b.deadline == null) b.deadline = W.flushDeadline(); timeoutMs = b.deadline - W.flushDeadline(0); if (!(timeoutMs > 0)) return Promise.resolve(false); }
      return Promise.resolve(W.durable(this.file, { timeoutMs, press: !(now && now.bound) })).catch(() => false);
    } catch (e) { this.log('port-forward landing: ' + e.message); return Promise.resolve(false); }
  }
  /** r3009: the words the Ports panel reads while port-forwards.json is held (null when it reads) */
  heldWords() { return this._hold.words(); }
  /** r3104: after torn bytes lifted as empty — the copy's base name (the panel says the list was damaged and where those bytes are kept;
   *  never «restore it»: they are the damaged bytes) — null otherwise */
  tornCopy() { return this._tornCopy || null; }
  /** r3009: the hold LIFTED — the records read (null: empty); the boot's replay runs now if it was asked while held; every page is told */
  _lifted(v, facts) {
    this._state = v || { forwards: [] };
    this._asked = null;   // B-574d (r4796 (b)): read again — the next save writes
    this._tornCopy = (facts && facts.setAside) || null;   // r3104: torn bytes lifted as EMPTY — the panel says where they are kept
    if (!Array.isArray(this._state.forwards)) this._state.forwards = [];
    this._emit();
    // r3174: a machine unpaired meanwhile loses its forwards now
    const unpaired = this._unpairedHeld; this._unpairedHeld = null;
    if (unpaired) for (const h of unpaired) { try { this.onMachineUnpaired(h); } catch (e) { this.log('[ports] unpair at the lift: ' + e.message); } }
    // r3228 (round whu7689zw): THE LIST's OWN REPLAY FIRST (when it was asked while held), THEN the jobs engine's ONE reconcile from
    // the facts as they are — never beside the replay (a stop's unpublish raced the replay's republish of the same name)
    if (this._restoreAsked) { this._restoreAsked = false; this.restore().catch(() => {}); }   // restore() ends with the reconcile
    else if (this._replayed) this._jobsReconcile('the lift').catch(() => {});
    // r3287: a lift BEFORE the boot's replay was asked does not reconcile — that replay, when it runs, ends with the one pass
  }
  /** r3287: the list reads AND has replayed once — what the jobs engine's reconcile waits for (it asks; this answers) */
  replayedOnce() { return !this._hold.held() && this._replayed; }
  /** r3287: ONE relay call, bounded (relayBoundMs): no answer in time ⇒ the row is marked not answered and `relay_unanswered` is thrown
   *  (the call itself goes on: an answer that comes late clears the mark) */
  async _relayBounded(p, rec, what) {
    let t = null; const LATE = Symbol('late');
    const r = await Promise.race([p, new Promise((res) => { t = setTimeout(() => res(LATE), this.relayBoundMs); })]).finally(() => clearTimeout(t));   // a bound that must fire: never unref'd (cleared when the call answers)
    if (r === LATE) {
      this._relayUnanswered.add(rec.id);
      Promise.resolve(p).then(() => this._relayUnanswered.delete(rec.id), () => this._relayUnanswered.delete(rec.id));
      throw Object.assign(new Error(`the relay did not answer within ${Math.round(this.relayBoundMs / 1000)} s (${what})`), { code: 'relay_unanswered' });
    }
    this._relayUnanswered.delete(rec.id);
    return r;
  }
  /** r3228: the jobs engine's ONE reconcile of its forwards (src/jobs.js forwardsReconcile), after the list's replay settled */
  async _jobsReconcile(why) {
    try { const jm = this.getJobs && this.getJobs(); if (jm && typeof jm.forwardsReconcile === 'function') await jm.forwardsReconcile(why); } catch (e) { this.log('[ports] the jobs reconcile (' + why + '): ' + e.message); }
  }

  _emit() {
    this.broadcast?.({ type: 'port-forwards-updated', forwards: this.list(), held: this.heldWords(), torn: this.tornCopy() });
  }

  list() {
    const jm = (() => { try { return this.getJobs && this.getJobs(); } catch { return null; } })();
    const gone = (id) => { try { return !!id && !!jm && typeof jm.ownerKnown === 'function' && jm.ownerKnown(id) === false; } catch { return false; } };   // r3327
    return this._state.forwards.map((r) => ({
      id: r.id, hostId: r.hostId, remotePort: r.remotePort, label: r.label || '',
      targetHost: r.targetHost || null, // set = a LAN machine reached via this device (jump host)
      localPort: this._live.get(r.id)?.rec?.localPort || null,
      url: this._live.get(r.id)?.rec?.localPort ? `http://127.0.0.1:${this._live.get(r.id).rec.localPort}/` : null,
      active: this._live.has(r.id), error: r.error || null, notLet: this._notLet.has(r.id) && !this._letsNow(r.hostId),
      // protocol: what the backend was DETECTED to speak + the user's override
      // (effective = override || detected) — drives the publish mode + UI chip
      proto: r.protoOverride || r.proto || null,
      protoDetected: r.proto || null, protoOverride: r.protoOverride || null,
      // public (frp relay) exposure, if published
      stillUpUrl: (r.forwardGone || r.orphan) && r.unpublishOwed ? r.publicUrl || null : null,   // B-73c4 (r5561): the address still up, said on its row
      publicUrl: r.forwardGone || r.orphan ? null : r.publicUrl || null, publicProto: r.publicProto || null, published: !!r.publicUrl && !r.forwardGone && !r.orphan,   // B-73c4: an owed removal is no published forward
      publicSub: r.publicSub || null, pathMount: r.pathMount || null, pathPublic: !!r.pathPublic,
      ownerJob: r.ownerJob || null,   // r3228: the job whose service this row is (written by the jobs engine only); a person's row has none
      relayUnanswered: this._relayUnanswered.has(r.id),   // r3287: its replay's relay call did not answer within the bound — left as it is
      ownerGone: gone(r.ownerJob),   // r3327: its background job is gone (the engine can say so) — the Ports panel says it; unknown is never «gone»
      // B-73c4: a public address whose removal the relay has not CONFIRMED (the row stays until it is), and the rows that are nothing
      // else: a forward already removed (forwardGone; its machine removed: machineGone) or a relay file of this hub no forward names (orphan)
      unpublishOwed: r.unpublishOwed ? { code: r.unpublishOwed.code || null, reason: r.unpublishOwed.reason || '', since: r.unpublishOwed.since || null, ownerJob: r.unpublishOwed.ownerJob || null, ownerSet: !!r.unpublishOwed.ownerSet } : null,
      hubOpen: !!r.publicUrl && !r.forwardGone && !r.orphan && this._hubOpen(r) && (this._asksCode() ? 'code' : true),   // r19339: VibeSpace's own port at a public address, and no sign-in is on (the row says it; 'code': whoever comes by it is asked for the access code)
      forwardGone: !!r.forwardGone, machineGone: !!r.machineGone, orphan: !!r.orphan,
    }));
  }

  /** User override of the detected protocol ('http'|'https'|'tcp'|null=auto).
   *  A published forward is transparently re-published in the new mode. */
  async setProtoOverride(id, proto, { now = false, by } = {}) {
    this._hold.refuse("changing a forward's protocol");   // r3009: held — refused by name, nothing written
    const rec = this._state.forwards.find((r) => r.id === id);
    if (!rec) throw new Error('no such forward');
    if (proto !== null && !['http', 'https', 'tcp'].includes(proto)) throw new Error('proto must be http, https, tcp or null (auto)');
    if (rec.publicUrl && this.plugins && this._hubOpen(rec)) throw this._noSignIn();   // r19339: the change takes the address down and publishes it anew: neither, while the second is refused
    if (proto) rec.protoOverride = proto; else delete rec.protoOverride;
    this._persist({ now });
    if (rec.publicUrl && this.plugins) {
      // re-publish in the new mode — the URL SHAPE changes (subdomain vs
      // ip:port), so the old proxy must go first; keep the stored subdomain
      // so flipping back to http restores the same public URL
      await this._relayUnpublish(rec, { owe: false, bounded: false });   // B-73c4: its failure SAID (the journal, the row's error); the republish below writes the same-named file over it
      rec.publicUrl = null;
      try { await this.publish(id, { now, by }); } catch (e) { rec.error = 'republish: ' + e.message; this._persist({ now }); }
    }
    if (now) await this._landing(now);   // S-ports: the answer after the landing — the relay's switch above runs at once, as before (its own window: the relay's answer); either order comes back whole at a start (the replay publishes protoOverride || publicProto)
    this._emit();
    return this.list().find((r) => r.id === id);
  }

  /** Detect listening TCP ports on a machine (dial or ssh) over the device
   *  link. Loopback + all-interface listeners only; returns [{port, proc}].
   *  With {probe:true} (the UI path — NOT the 30s watch sweep) each visible
   *  port also gets `proto` (http/https/tcp) from probeHostPort, bounded by a
   *  3.5s overall budget — late probes still land in the cache for the next
   *  render. */
  async detect(hostId, { probe = false, by = 'system:port-forward' } = {}) {   // by: the person whose Ports panel asks; the watch asks in the hub's own name
    let ports;
    if (hostId === LOCAL_ID) {
      ports = await this.detectLocal();
      // Background Work sync (2.343.0): a listener on a registered ACTIVE
      // service's declared port is that service — the panel names it and the
      // new-port toast skips it (registration-first, discovery-second).
      try {
        const jm = this.getJobs && this.getJobs();
        if (jm && jm.ready) {
          const owned = new Map(); // port → the job (its name to show, its id for a clear to find the page's cached scan)
          for (const j of jm.jobs.values()) {
            if (j.kind === 'service' && ['up', 'starting', 'awaiting-user'].includes(j.state)) for (const pt of j.ports || []) owned.set(Number(pt), j);
          }
          // the NAME through the engine's ONE accessor (lane job-notify-user r5, accept-r4 confirmed 0): r4 belted the forward
          // label and this row — one line from it in the same panel — still showed the record's raw name
          const nameOf = require('./job-model.js').labelVia(jm);
          for (const row of ports) if (owned.has(row.port)) { row.service = nameOf(owned.get(row.port)); row.serviceJob = owned.get(row.port).id; }
        }
      } catch { }
      // B-91aa: the docker / uid rungs' `sh` is started by THE STARTER, never a fork of the hub from its 30 s watch; the
      // docker CLI keeps the DOCKER_* names the hub's env carried (nothing else of it)
      const starter = require('./server/child-starter').childStarter();
      await this._enrichDocker(ports, (cmd) => starter.run('sh', ['-c', cmd], { timeoutMs: 6000, maxBuffer: 1024 * 1024, capture: true, envAdd: dockerEnv() }).then((r) => String(r.stdout || '')));
    }
    else {
      const dm = await this.hosts.deviceBounded(hostId, undefined, { by });
      // Linux: `ss -tlnH`; macOS/BSD: `lsof`. Try ss first, fall back to lsof.
      // -H (no header) is GNU-ss only, so parse defensively either way.
      let out = '';
      try { out = String((await dm.runCmd('sh', ['-c', PORT_SCAN], { timeoutMs: 8000, by })).stdout || ''); } catch (e) { throw Object.assign(new Error('port scan failed: ' + e.message), e.code ? { code: e.code } : {}); }   // the refusal's name goes with its words (row B-0577)
      ports = this._parsePorts(out).map((p) => this._classify(p));
      await this._enrichDocker(ports, async (cmd) => String((await dm.runCmd('sh', ['-c', cmd], { timeoutMs: 6000, by })).stdout || ''));
    }
    if (probe) {
      // cache serves every row; the probe budget goes to UNCACHED ports only,
      // so repeat scans progressively cover hosts with many listeners
      const vis = ports.filter((p) => !p.hidden);
      for (const p of vis) {
        // scanned ports have no LAN target — same key shape probeHostPort writes
        const hit = this._protoCache.get(`${hostId}::${p.port}`);
        if (hit && Date.now() - hit.ts < 5 * 60 * 1000) p.proto = hit.proto;
      }
      const cand = vis.filter((p) => !p.proto).slice(0, 12);
      const jobs = cand.map((p) => this.probeHostPort(hostId, p.port).then((proto) => { if (proto) p.proto = proto; }).catch(() => {}));
      await Promise.race([Promise.allSettled(jobs), new Promise((r) => setTimeout(r, 3500))]);
    }
    return ports;
  }

  /** Name still-anonymous ports from docker's port table (ONE implementation
   *  for local and remote — `run` executes on the right machine). ss -p can't
   *  see other users' processes; docker-proxy listeners are root's. */
  async _enrichDocker(ports, run) {
    if (!ports.some((p) => !p.proc && !p.hidden)) return;
    let out = '';
    try { out = await run(DOCKER_PORTS); } catch { out = ''; } // no docker ≠ no uid rung below
    const map = new Map(); // host port → container name
    for (const line of String(out).split('\n')) {
      const [name, portsStr] = line.split('\t');
      if (!name || !portsStr) continue;
      for (const m of portsStr.matchAll(/(?:[\d.]+|\[[^\]]*\]):(\d+)->/g)) { const pt = Number(m[1]); if (!map.has(pt)) map.set(pt, name.trim()); }
    }
    if (map.size) for (const p of ports) if (!p.proc && map.has(p.port)) p.proc = 'docker:' + map.get(p.port);
    // second rung: owner uid → user name for whatever is STILL anonymous
    if (!ports.some((pt) => !pt.proc && !pt.hidden)) return;
    let uidOut = '';
    try { uidOut = await run(UID_PORTS); } catch { return; }
    const [tcpPart, passwdPart] = String(uidOut).split('---PASSWD---');
    const uidByPort = new Map();
    for (const line of String(tcpPart || '').split('\n')) {
      const cols = line.trim().split(/\s+/);
      if (cols.length < 8 || cols[3] !== '0A') continue; // 0A = LISTEN
      const port = parseInt(String(cols[1]).split(':').pop(), 16);
      if (port && !uidByPort.has(port)) uidByPort.set(port, cols[7]);
    }
    const nameByUid = new Map();
    for (const line of String(passwdPart || '').split('\n')) {
      const [name, , uid] = line.split(':');
      if (name && uid !== undefined) nameByUid.set(uid, name);
    }
    for (const p of ports) {
      if (p.proc || !uidByPort.has(p.port)) continue;
      const uid = uidByPort.get(p.port);
      p.proc = 'user:' + (nameByUid.get(uid) || uid); // owner, not a process name — the best truth available
    }
  }

  /** Flag known non-web system listeners (UI folds them; watch skips them). */
  _classify(p) {
    const proc = String(p.proc || '').replace(/^.*\//, '');
    if (NONWEB_PROCS.has(proc) || NONWEB_PORTS.has(p.port) || p.port === (Number(process.env.PORT) || 3456)) p.hidden = true;
    return p;
  }

  /** Listening ports on THIS instance (machine #0) — no device link needed;
   *  the pod/host VibeSpace itself runs on is the primary workspace. */
  async detectLocal() {
    // B-91aa: the scan's `sh` is started by THE STARTER (the same command, the same answer) — never a fork of the hub from its
    // 30 s watch. Not the /proc road alone: its inode → name walk stops at 6 000 readlinks, which a busy hub's own fds can
    // spend, and a listener whose name is missed is not folded as a system port. No answer ⇒ the /proc road below
    const out = await require('./server/child-starter').childStarter().run('sh', ['-c', PORT_SCAN], { timeoutMs: 8000, maxBuffer: 4 * 1024 * 1024, capture: true })
      .then((r) => String(r.stdout || ''));
    const parsed = this._parsePorts(out);
    if (parsed.length) return parsed.map((p) => this._classifyOrphan(this._classify(p)));
    // slim container images ship NEITHER ss NOR lsof (real fleet pods — the
    // whole local watch was silently blind); /proc/net is always there.
    // st column '0A' = LISTEN; local_address is HEXIP:HEXPORT; the inode column
    // lets a bounded /proc/*/fd scan recover the owning process name (same-user
    // processes only — exactly what a single-user container is).
    const found = new Map(); // port → inode
    for (const s of await require('./proc-listen.js').listenSockets()) if (!found.has(s.port)) found.set(s.port, s.inode); // the ONE /proc reader (src/proc-listen.js — the jobs engine's service facts read it too)
    const byInode = await this._resolveInodeProcs(new Set([...found.values()]));
    return [...found.entries()]
      .map(([port, inode]) => { const hit = byInode.get(inode); return this._classifyOrphan(this._classify({ port, proc: hit?.comm || '', ...(hit?.pid ? { pid: hit.pid } : {}) })); })
      .filter((p) => p.port > 0 && p.port < 65536)
      .sort((a, b) => a.port - b.port);
  }

  /** socket inode → process name via /proc/<pid>/fd (best-effort, bounded).
   *  ASYNC (2.241.2): this runs on the 30s local watch — on the slim fleet
   *  image (no ss/lsof) with a busy pod (userN: 184 dtach + hundreds of
   *  procs) the sync sweep was the single largest main-thread consumer in a
   *  live profile (~0.2-0.5s EVERY pass, all readdirSync/readlinkSync). The
   *  promises variants spread the same bounded work over the threadpool. */
  async _resolveInodeProcs(inodes) {
    const map = new Map();
    if (!inodes.size) return map;
    let budget = 6000; // total readlinks — keeps a busy host bounded
    let pids = [];
    try { pids = (await fs.promises.readdir('/proc')).filter((d) => /^\d+$/.test(d)); } catch { return map; }
    for (const pid of pids) {
      if (map.size >= inodes.size || budget <= 0) break;
      let fds = [];
      try { fds = await fs.promises.readdir(`/proc/${pid}/fd`); } catch { continue; } // not ours — skip
      for (const fd of fds) {
        if (--budget <= 0) break;
        let ln = '';
        try { ln = await fs.promises.readlink(`/proc/${pid}/fd/${fd}`); } catch { continue; }
        const m = ln.match(/^socket:\[(\d+)\]$/);
        if (!m || !inodes.has(m[1]) || map.has(m[1])) continue;
        let comm = '';
        try { comm = (await fs.promises.readFile(`/proc/${pid}/comm`, 'utf-8')).trim(); } catch { }
        if (comm) map.set(m[1], { pid: Number(pid), comm });
      }
    }
    return map;
  }

  _parsePorts(out) {
    const found = new Map(); // port → {proc, pid}
    for (const line of out.split('\n')) {
      if (!line.trim()) continue;
      // lsof line (match FIRST — its distinctive `(LISTEN)` suffix; an ss-style
      // IP:port pattern also matches inside an lsof line, so order matters):
      //   node  1234 user  22u  IPv4 ...  TCP 127.0.0.1:5173 (LISTEN)
      const lsof = line.match(/^(\S+)\s+(\d+)\s.*:(\d+)\s+\(LISTEN\)\s*$/);
      if (lsof) {
        const port = Number(lsof[3]);
        if (port && !found.has(port)) found.set(port, { proc: lsof[1], pid: Number(lsof[2]) || 0 });
        continue;
      }
      // ss line:  LISTEN 0 511 127.0.0.1:5173 0.0.0.0:*   users:(("node",pid=...))
      const ss = line.match(/(?:^|\s)(?:\[[0-9a-f:]+\]|\d+\.\d+\.\d+\.\d+|\*|\[::\]):(\d+)\s/);
      if (ss) {
        const port = Number(ss[1]);
        const proc = (line.match(/"([^"]+)"/) || [])[1] || '';
        const pid = Number((line.match(/pid=(\d+)/) || [])[1]) || 0;
        if (port && !found.has(port)) found.set(port, { proc, pid });
      }
    }
    return [...found.entries()]
      .map(([port, { proc, pid }]) => ({ port, proc, ...(pid ? { pid } : {}) }))
      .filter((p) => p.port > 0 && p.port < 65536)
      .sort((a, b) => a.port - b.port);
  }

  /** Orphan flag (B-16d9, LOCAL only): a listener whose cwd was DELETED is a
   *  zombie dev server — a session started it in a throwaway worktree and
   *  removed the directory without killing it (real case: two next-servers
   *  eating 12GB for a day). /proc/<pid>/cwd readlink ends " (deleted)". */
  _classifyOrphan(p) {
    if (!p.pid) return p;
    if (!this._deletedCwdOf(p.pid)) return p;
    const start = PI.startToken(p.pid);   // B-55ac: the start the row's Kill hands back, read between two looks at the folder — both of one process, or no orphan
    if (this._deletedCwdOf(p.pid)) { p.orphan = true; p.pidStart = start || null; }
    return p;
  }
  /** /proc/<pid>/cwd's folder where it was deleted, else '' (the folder stands, or it could not be read) */
  _deletedCwdOf(pid) { try { const cwd = fs.readlinkSync(`/proc/${pid}/cwd`); return cwd.endsWith(' (deleted)') ? cwd : ''; } catch { return ''; } }

  /** Kill a LOCAL orphaned listener — the process the row showed, by its number AND its start (B-55ac, src/server/page-end.js), and
   *  only while its folder is still a deleted one: the route can never be pointed at an arbitrary process. */
  killOrphan(pid, start) {
    let cwd = '';
    const r = PE.endShown(PE.askedEnd(pid, start), {
      what: 'an orphaned listener a page showed',
      test: (n) => { cwd = this._deletedCwdOf(n); if (!cwd) throw new Error('refusing: the process cwd still exists, or could not be read (not an orphan)'); },
    });
    if (!r.gone) this.log(`killed orphaned listener pid ${pid} (cwd ${cwd})`);   // B-ae8c (r11931): the WHOLE folder — the person who removes it needs all of it; its private part is masked at the doors that carry the journal off the machine
    return r;
  }

  /** Start a forward (idempotent by hostId+remotePort). Binds a local port and
   *  pipes each connection into device.tcpForward(remotePort). */
  async forward(hostId, remotePort, { label = '', targetHost = '', owner = null, claim = null, reown = null, now = false, by = null } = {}) {
    this._hold.refuse('adding a forward');   // r3009: held — refused by name, nothing written
    // S-ports follow (主开发 r12169 F1): a machine whose removal is landing takes no new forward — once a removal has answered no forward
    // of that machine stands, whatever was pressed meanwhile; the press is told so by name, never «forwarded»
    if (this._leaving && this._leaving.get(hostId)) throw Object.assign(new Error('this machine is being removed — its forwards go with it'), { code: 'machine_leaving', status: 409 });
    remotePort = Number(remotePort);
    if (!Number.isInteger(remotePort) || remotePort < 1 || remotePort > 65535) throw new Error('invalid remote port');
    // targetHost = another machine on the device's LAN (jump-host forward);
    // empty/loopback ⇒ the device's own service (the common case).
    targetHost = String(targetHost || '').trim();
    if (targetHost && !/^[A-Za-z0-9._-]{1,255}$/.test(targetHost)) throw new Error('invalid target host (ip or hostname)');
    const isLan = targetHost && targetHost !== '127.0.0.1' && targetHost !== 'localhost';
    const key = isLan ? `${targetHost}:${remotePort}` : String(remotePort);
    let rec = this._state.forwards.find((r) => r.hostId === hostId && r.remotePort === remotePort && (r.targetHost || '') === (isLan ? targetHost : ''));
    // B-73c4 (r5334): a REMOVED row whose old address's removal is still owed is OWNED BY NOBODY — never the ownership checks' row (a
    // person's new forward is never a service's to take, a service is never refused over a forward a person removed): set aside here,
    // revived AFTER them as a new row would be — the CALLER's owner (none for a person) and label; its owed removal and its old address
    // stay, so a publish still waits for them
    const gone = rec && rec.forwardGone ? rec : null;
    if (gone) rec = null;
    // r3228 (round whu7689zw): OWNERSHIP IS WRITTEN ON THE ROW — the jobs engine (`owner` = a job id) makes, keeps or takes only a row
    // that says it is that job's service; a row a person made carries no owner and the engine never takes it. A row the release's
    // engine wrote (no owner yet) is claimed once by the release's own mark on it: its label «service: <that job's name>» (`claim`)
    // a row of ANOTHER job: refused — unless the engine names that job as no longer asking for it (`reown`: removed, stopped)
    if (owner && rec && rec.ownerJob && rec.ownerJob !== owner) {
      if (!reown || rec.ownerJob !== reown) throw Object.assign(new Error(`port ${remotePort} is forwarded for another service`), { code: 'forward_owned', status: 409 });
      rec.ownerJob = owner; this._persist({ now });
    }
    if (owner && rec && !rec.ownerJob) {
      if (!(Array.isArray(claim) && claim.includes(rec.label))) throw Object.assign(new Error(`port ${remotePort} is already forwarded in the Ports panel by hand — that forward is not this service's: publish it there, or remove it and start the service again`), { code: 'forward_not_owned', status: 409 });
      rec.ownerJob = owner; this._persist({ now });
    }
    if (gone) {
      rec = gone; const was = rec.ownerJob || null;
      delete rec.forwardGone; delete rec.machineGone; delete rec.by; if (owner) rec.ownerJob = owner; else delete rec.ownerJob; rec.label = label;
      // a NEW owner: the old one's name preferences (its subdomain, port, protocol choice) never pass to it; the old address — owed — stays
      // its old owner's (its card still says it is up)
      if ((rec.ownerJob || null) !== was) { rec.publicSub = null; rec.publicPort = null; delete rec.protoOverride; if (rec.unpublishOwed && !rec.unpublishOwed.ownerSet) { rec.unpublishOwed.ownerJob = was; rec.unpublishOwed.ownerSet = true; } }   // r5421: the old owner named even when it was a person (none); r5486: named ONCE — a second change of owner never moves it (the address being taken down is still the first one's)
      this._persist({ now });
    }
    if (!rec) {
      rec = { id: 'pf-' + hostId + '-' + key.replace(/[^\w.-]/g, '_'), hostId, remotePort, label, ...(isLan ? { targetHost } : {}), ...(owner ? { ownerJob: owner } : {}) };
      // a stopped service's forward left its public name behind (unforward keepName) — its next start gets it back
      const kept = this._state.names && this._state.names[rec.id];
      if (kept) { rec.publicSub = kept.sub || null; rec.publicPort = kept.port || null; if (kept.proto) rec.proto = kept.proto; delete this._state.names[rec.id]; }
      this._state.forwards.push(rec); this._persist({ now });
    }
    else if (label && rec.label !== label) { rec.label = label; this._persist({ now }); }   // B-574d (r4796 (b)): a service's restart names the same label — nothing to write
    // row B-1bcc: a forward to ANOTHER address of that machine's network is kept with the person who asked for it: each connection through it is that person's act there, after a
    // restart too (its Hub automation list judges what the hub does by itself)
    if (isLan && by && rec.by !== by) { rec.by = by; this._persist({ now }); }
    // S-ports: the listener opens at once (the process's own, never on disk — the window of two starts stays the device's answer, as
    // before); the answer — a refusal too — comes after the landing; a press that wrote nothing waits for what is owed (a second page's)
    try { await this._start(rec, by); } finally { if (now) await this._landing(now); }
    this._probeForward(rec, by);
    this._emit();
    const out = this.list().find((r) => r.id === rec.id);
    // S-ports follow (主开发 r12173 S3): a person's press never answers an empty 200 — its row removed during its landing is told by name
    if (now && !out) throw forwardGone();
    return out;
  }

  /** Refresh a forward's detected protocol in the background (never blocks
   *  forward/restore); re-broadcasts when the answer changes the record. */
  _probeForward(rec, by) {
    this.probeHostPort(rec.hostId, rec.remotePort, { targetHost: rec.targetHost || '', by: by || undefined })
      .then((proto) => { if (proto && rec.proto !== proto) { rec.proto = proto; this._persist(); this._emit(); } })
      .catch(() => {});
  }

  /** `by` = whose press starts it now (row B-0577: a machine reached by SSH may have to be given its agent for that); at a start of the hub, a link, a heal: nobody. The person a
   *  forward is kept with (`rec.by`) is whose act each connection THROUGH it is there, and no word that somebody presses now */
  async _start(rec, by) {
    if (this._live.has(rec.id)) return this._live.get(rec.id).rec;
    const lanTarget = (rec.targetHost && rec.targetHost !== '127.0.0.1' && rec.targetHost !== 'localhost') ? rec.targetHost : null;
    if (rec.hostId === LOCAL_ID && !lanTarget) {
      // machine #0, no LAN target: the service ALREADY listens on THIS
      // instance's own loopback — no proxy needed; the record is just the
      // handle that lets the dialog Open it (browser proxy) and Publish it (frp)
      rec.error = null;
      this._live.set(rec.id, { server: null, sockets: new Set(), rec: { ...rec, localPort: rec.remotePort } });
      return { ...rec, localPort: rec.remotePort };
    }
    // Per-connection upstream:
    //  - LOCAL_ID + LAN target: net.connect(targetHost:remotePort) DIRECTLY —
    //    the instance reaches it over its own network (e.g. Tailscale), which
    //    is NOT its loopback, so a real proxy IS needed (the short-circuit above
    //    served a bare 127.0.0.1:<port> that had nothing on it — blank browser,
    //    TCP misdetection, frp-published an empty port; real report).
    //  - remote machine: dm.tcpForward(remotePort, targetHost) over the link.
    let openUpstream;
    if (rec.hostId === LOCAL_ID) {
      openUpstream = () => new Promise((resolve, reject) => {
        const up = net.connect({ host: lanTarget, port: rec.remotePort });
        // tcpForward's own contract (row B-54e3): onData false = full, on at drained(); write false = full, onWritable follows
        // …and once it is gone: dropped and answered true, a writer told «full» is told to go on
        let gone = false;
        const over = () => { if (gone) return; gone = true; handle.onWritable?.(); handle.onClose?.(); };
        const handle = { onData: null, onClose: null, onWritable: null, write: (b) => { if (gone) return true; try { return up.write(b); } catch { return true; } }, drained: () => { try { up.resume(); } catch {} }, close: () => { try { up.destroy(); } catch {} }, untaken: () => up.writableLength };
        up.once('connect', () => resolve(handle));
        up.on('data', (b) => { if (handle.onData?.(b) === false) up.pause(); });
        up.on('drain', () => handle.onWritable?.());
        up.on('close', over);
        up.on('error', (e) => { over(); reject(e); });
      });
    } else {
      // row B-0577: that machine's Hub automation held the way there back: the row says that, as a mounted folder's does (`notLet`), till a way there stands again
      const met = (e) => { const no = !!e && refusedByName(e); if (no === this._notLet.has(rec.id)) return; if (no) this._notLet.add(rec.id); else this._notLet.delete(rec.id); this._emit(); };
      const way = async (o) => { try { const dm = await this.hosts.deviceBounded(rec.hostId, 8000, o); met(null); return dm; } catch (e) { met(e); throw e; } };
      await way({ by }); // remote: fail loud so the UI can say "device offline"
      // resolve the device PER CONNECTION, never capture it: a dial re-dial
      // stop()s the old DeviceManager (review finding, high). Steady-state
      // hosts.device() returns the cached live dm, so this costs nothing.
      openUpstream = async () => { const dm = await way(); return dm.tcpForward(rec.remotePort, rec.targetHost || undefined, { by: rec.by || BY_FORWARD }); };
    }
    const sockets = new Set(), unmet = new Map();   // unmet: callers' ports whose connection stands and has not come to this listener yet (`followCaller`) → null, or how its close was said meanwhile
    const server = net.createServer({ allowHalfOpen: true }, async (sock) => {
      const port = sock.remotePort, over = unmet.get(port); unmet.delete(port);
      if (port === undefined) { sock.on('error', () => { /* dead */ }); sock.destroy(); return; }   // its caller reset it before this: nobody is there, and no word can name it
      sockets.add(sock); sock._vsCaller = port; sock._vsNo = ++this._met;   // read now: a closed connection no longer says it (`callerClosed`)
      let h, seen = 0, still = 0, look = null;
      // ITS CALLER IS GONE (told by word), looked at each `leftMs`. Whole = its end is read and the other end's socket has TAKEN all of it; that one may hold
      // the last piece in its own memory, so it is closed at the first look that finds it whole and nothing moved since the look before. While something is
      // not taken: a slow reader is seen to move only in steps, minutes apart, so it is given up after `stillMs` without one, as a resting reader is
      const waits = () => h?.untaken?.() || 0, whole = () => sock.readableEnded && !waits(), taken = () => sock.bytesRead - sock.readableLength - waits();
      sock._vsGone = (stands) => {
        if (sock.destroyed) return;
        const atOnce = () => { if (whole()) sock.destroy(); };
        if (!stands) { sock.once('end', atOnce); atOnce(); }   // closed by now: its request was answered, cut or left. Heard also of one that was told of while it stood
        if (look || sock.destroyed) return;
        seen = taken(); look = setInterval(() => { const n = taken(); if (n !== seen) { seen = n; still = 0; return; } still += this._leftMs; if (!whole() && still < this._stillMs) return; if (!whole()) this.log(`[ports] what a page that is gone had sent over the forward ${forwardWord(rec)} was given up: the service took nothing of it for ten minutes, and its end is lost`); sock.destroy(); }, this._leftMs); if (look.unref) look.unref();
      };
      sock.on('close', () => { sockets.delete(sock); clearInterval(look); });
      if (over) { sock._vsCaller = null; sock._vsGone(over.looks); }
      sock.on('error', () => { try { sock.destroy(); } catch {} });
      try { h = await openUpstream(); } catch { try { sock.destroy(); } catch {} return; }
      if (sock.destroyed) { try { h.close(); } catch {} return; } // browser aborted while the upstream opened
      h.onData = SLOW.toSocket(h, sock);   // each side is read no faster than the other takes; no end by time (a resting reader is ordinary here)
      h.onClose = () => { try { sock.end(); } catch {} };
      sock.on('data', SLOW.fromSocket(h, sock));
      sock.on('close', () => { try { h.close(); } catch {} });
    });
    const localPort = await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', () => resolve(server.address().port));
    });
    // S-ports follow (r12169 F1): a row that left the list while its listener opened (its forward or its machine removed meanwhile) opens
    // nothing — no listener outlives its row; its press is told so by name
    if (!this._state.forwards.includes(rec) || rec.forwardGone) { try { server.close(); } catch { } throw forwardGone(); }
    rec.error = null;
    this._live.set(rec.id, { server, sockets, unmet, rec: { ...rec, localPort } });
    this.log(`port-forward ${forwardWord(rec)}: 127.0.0.1:${localPort} → ${lanTarget ? 'a LAN target' : rec.hostId}:${rec.remotePort}`);   // B-ae8c (r12053): never the typed address
    return { ...rec, localPort };
  }

  /** Tear down a forward and forget it. */
  async unforward(id, { keepName = false, now = false } = {}) {
    this._hold.refuse('removing a forward');   // r3009: held — refused by name, nothing written
    const rec = this._state.forwards.find((r) => r.id === id);
    // keepName = a Background Work service stopping: its public name waits for the next start (forward() restores it)
    if (keepName && rec && (rec.publicSub || rec.publicPort)) (this._state.names = this._state.names || {})[id] = { sub: rec.publicSub || null, port: rec.publicPort || null, proto: rec.publicProto || rec.proto || null };
    else if (this._state.names) delete this._state.names[id];
    const owed = !!(rec && (rec.publicUrl || rec.unpublishOwed) && !(await this._relayUnpublish(rec, { bounded: false })));   // B-73c4: confirmed, or the row KEPT as owed
    const l = this._live.get(id);
    if (l) {
      for (const s of l.sockets) { try { s.destroy(); } catch {} }
      try { l.server.close(); } catch {}
      this._live.delete(id);
    }
    this._published.delete(id);
    this._healRetryAt.delete(id); this._notLet.delete(id);
    this._pubGen.delete(id); this._relayUnanswered.delete(id);   // r3327: the row leaves — its marks with it
    // B-73c4: its public address is still up (the relay's removal not confirmed): the forward is gone, its ROW stays (owed: a Ports row
    // with its reason and «Try again»), retried on the pace; it leaves only on a confirmed removal
    if (owed) { rec.forwardGone = true; rec.pathMount = null; rec.pathPublic = false; this._persist({ now }); if (now) await this._landing(now); this._emit(); return { ok: true, owed: rec.unpublishOwed }; }
    this._state.forwards = this._state.forwards.filter((r) => r.id !== id);
    this._persist({ now });
    if (now) await this._landing(now);   // S-ports: the answer after the landing (a second press, its row gone, waits for the same one)
    this._emit();
  }

  /** is this forward VibeSpace's own port on this machine, by an address of it, its loopback or its own name (another name that merely leads here is not known): its public address is then the whole VibeSpace's (src/server/instance-url.js) */
  _isHub(rec) {
    if (rec && rec.orphan) return rec.publicName === `pf-${LOCAL_ID}-${this._hubPort}`;   // a relay file whose row is gone: by its name
    if (!rec || rec.hostId !== LOCAL_ID || Number(rec.remotePort) !== this._hubPort) return false;
    const at = String(rec.targetHost || '').toLowerCase().replace(/^\[|\]$|\.$/g, ''), first = (n) => n.toLowerCase().split('.')[0]; if (!at || /^127\.|^(?:0|0\.0\.0\.0|::1?)$|^(?:.+\.)?localhost$/.test(at) || (!net.isIP(at) && first(at) === first(os.hostname()))) return true;
    return Object.values(os.networkInterfaces()).some((l) => (l || []).some((x) => x.address === at));
  }
  _hubOpen(rec) { return this._isHub(rec) && !this._authEnabled(); }
  /** is VibeSpace's own port at a public address by a row here: true (a publish still out counts) · 'owed', only a removal the relay has not confirmed · false · null, the list is held or was damaged, and nobody can say */
  publishesHub() { const own = this._state.forwards.filter((r) => (r.publicUrl || r.unpublishOwed) && this._isHub(r)); return this._hubOut || own.some((r) => !r.unpublishOwed) ? true : own.length ? 'owed' : this._hold.held() || this._tornCopy ? null : false; }
  /** their public addresses (src/own-names.js) */
  hubUrls() { return this._state.forwards.filter((r) => r.publicUrl && this._isHub(r)).map((r) => r.publicUrl); }
  /** the relay file names of those rows (src/server/instance-url.js leaveOut) */
  hubNames() { return this._state.forwards.filter((r) => this._isHub(r)).map((r) => relayFileName(r.publicName || r.id)); }
  _noSignIn() { return Object.assign(new Error('this port is VibeSpace itself, which is not published without a password or single sign-on (an access code alone is not enough) — set one first'), { code: 'publish_no_sign_in', status: 409 }); }
  /** the sign-in came or went (src/auth.js onSignInMoved): a row of VibeSpace's own port that waited for one is published now, not at a later sweep */
  signInMoved() {
    const wait = this._replayed ? this._state.forwards.filter((r) => r.publicUrl && !r.unpublishOwed && !this._published.has(r.id) && this._isHub(r) && !this._hubOpen(r)) : [];
    for (const r of wait) this._healRetryAt.delete(r.id);
    return wait.length ? this._healSweep().catch(() => { }) : Promise.resolve();
  }
  /** Publish an ACTIVE forward to the public internet via the frp relay.
   *  opts.sub = a user-CHOSEN fixed subdomain (2.358.0 — frps routes any
   *  name under subDomainHost; persisted, so it survives restarts like the
   *  broker-assigned ones; a taken name fails loudly at the relay). */
  async publish(id, opts = {}) {   // VibeSpace's own port: counted from its question on (publishesHub), so the sign-in does not go while it is on its way
    const hub = this._isHub(this._state.forwards.find((r) => r.id === id)); if (hub) this._hubOut = (this._hubOut || 0) + 1;
    try { return await this._publishRow(id, opts); } finally { if (hub) this._hubOut--; }
  }
  async _publishRow(id, { sub, now = false, by } = {}) {   // `by` (row B-1bcc): the person who pressed Publish; a republish by itself: nobody
    this._hold.refuse('publishing a forward');   // r3009: held — refused by name, nothing written
    if (!this.plugins) throw new Error('public URLs are not available on this instance');
    const rec = this._state.forwards.find((r) => r.id === id);
    if (!rec) throw new Error('no such forward');
    if (this._hubOpen(rec)) throw this._noSignIn();
    if (rec.unpublishOwed || rec.forwardGone || rec.orphan) throw Object.assign(new Error('its earlier public address is still being taken down (Ports shows it) — publish again once it is down'), { code: 'unpublish_owed', status: 409 });   // B-73c4: never a new file over an owed removal
    if (sub !== undefined && sub !== null && String(sub).length) {
      if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(String(sub))) throw new Error('subdomain must be lowercase letters/digits/hyphens');
      rec.publicSub = String(sub);
    }
    const l = this._live.get(id);
    if (!l?.rec?.localPort) await this._start(rec, by); // ensure a local port exists
    const localPort = this._live.get(id)?.rec?.localPort;
    if (!localPort) throw new Error('the forward is not active (is the machine online?)');
    const d = await this._decideProto(rec, by);
    const previousUrl = rec.publicUrl || null;
    const r = await this.plugins.frpPublish(id, localPort, { preferPort: rec.publicPort || 0, preferSub: rec.publicSub || '', proto: d.proto });
    this._adoptPublish(rec, r);
    if (d.why === 'probe' && r.proto) rec.proto = r.proto; // publish probe refreshes detection
    if (d.pending) rec.protoPending = true; else delete rec.protoPending;
    this.log(`[ports] publish ${forwardWord(rec)}: ${r.proto || d.proto} (${d.why})`);   // B-ae8c (r12053): the forward and its protocol, never its public address
    this._persist({ now }); if (now) await this._landing(now); this._emit();   // S-ports: the answer after the landing
    return { publicUrl: r.url, proto: r.proto || d.proto, pending: !!d.pending, previousUrl };
  }

  /** Re-probe a published forward; a decision that differs from the published mode republishes under the SAME name
   *  (a TCP publish of a web service that answered late is repaired to http). Undecided → { pending: true }. */
  async reprobe(id) {
    const rec = this._state.forwards.find((r) => r.id === id);
    if (!rec || !rec.publicUrl || rec.protoOverride || !this.plugins) return { changed: false };
    let proto = null;
    try { proto = await this._probeRaw(rec.hostId, rec.remotePort, rec.targetHost || ''); } catch { }
    if (!proto) return { changed: false, pending: true };
    if (proto === rec.publicProto) {
      if (rec.protoPending) { delete rec.protoPending; rec.proto = proto; this.log(`[ports] reprobe ${forwardWord(rec)}: ${proto} confirmed`); this._persist(); }
      return { changed: false, publicUrl: rec.publicUrl };
    }
    this.log(`[ports] reprobe ${forwardWord(rec)}: answers ${proto}, published ${rec.publicProto || '?'} — republishing under the same name`);
    const r = await this.publish(id);
    return { changed: r.publicUrl !== r.previousUrl, publicUrl: r.publicUrl, previousUrl: r.previousUrl };
  }

  /** Take a forward's public URL down. An EXPLICIT unpublish (the user, the API) is the one act that forgets the public
   *  name (lane job-publish-stable); keepName = a stopping service, whose next start publishes the same name again. */
  async unpublish(id, { keepName = false, now = false } = {}) {
    this._hold.refuse('unpublishing a forward');   // r3009: held — refused by name, nothing written
    const rec = this._state.forwards.find((r) => r.id === id);
    if (!rec) { if (now) await this._landing(now); return; }   // S-ports: a press on a row gone meanwhile answers after what is owed has landed
    const gen0 = this._pubGen.get(id) || 0;
    // r5334: the relay is asked only when this row MAY have a public address (one recorded, an owed removal, a removed row, an orphan) —
    // never for a row that was never published: a refusal there wrote a false «still up» row that nothing could clear
    const mayBeUp = !!(rec.publicUrl || rec.publicName || rec.unpublishOwed || rec.forwardGone || rec.orphan);
    if (mayBeUp && !(await this._relayUnpublish(rec, { bounded: false }))) { this._persist({ now }); if (now) await this._landing(now); this._emit(); return { ok: true, owed: rec.unpublishOwed }; }   // B-73c4: not confirmed — the address is still up: KEPT, owed
    if (rec.forwardGone || rec.orphan) { this._settleConfirmed(rec); this._persist({ now }); if (now) await this._landing(now); this._emit(); return { ok: true, confirmed: true }; }   // B-73c4: confirmed — a row that was only an owed removal leaves
    // r3287: a publish that landed while this unpublish waited (a start in the same window) stands — its address is never cleared under it
    const meanwhile = () => {   // r3327: said to the caller (a person's Unpublish press reads it), never a silent success
      // S-ports follow (主开发 r12169 F2): said only where a publish REALLY came — this row's count GREW, or a row made again under its id
      // holds an address; a row gone meanwhile is no publish ('gone': answered as a row gone meanwhile), never «public again»
      const cur = this._state.forwards.find((r) => r.id === id);
      const came = cur === rec ? (this._pubGen.get(id) || 0) > gen0 : !!(cur && cur.publicUrl);
      if (!came) return cur === rec ? null : 'gone';
      this.log(`[ports] unpublish ${forwardWord(rec)}: a publish came meanwhile — the new address stands`);
      throw Object.assign(new Error('not unpublished: this forward was published again while the relay was asked — it is public again; unpublish it again'), { code: 'republished_meanwhile', status: 409 });
    };
    if (meanwhile() === 'gone') { if (now) await this._landing(now); return; }   // S-ports follow (F2): the row went meanwhile — as a row gone meanwhile (above)
    rec.publicUrl = null; rec.publicName = null; delete rec.protoPending;
    if (!keepName) { rec.publicSub = null; rec.publicPort = null; rec.publicProto = null; if (this._state.names) delete this._state.names[id]; }
    this._published.delete(id);
    this._saidLeaves(rec);   // r14027 V2: it no longer wants an address
    this._persist({ now });
    if (now) { await this._landing(now); meanwhile(); }   // S-ports (R2): asked again ON THE YES — a publish that came while the landing waited stands, said in the same words
    this._emit();
  }

  /** Mount a forward under the MAIN domain at /svc/<name>/ (2.358.0, owner
   *  request: no per-service random subdomains). The route resolves the LIVE
   *  local port per request, so mounts survive restarts with zero
   *  re-establishment — and they sit behind VibeSpace auth (a feature the
   *  public frp URL deliberately lacks). name=null unmounts. */
  async setPathMount(id, name, { public: pub, now = false } = {}) {   // S-ports: async — the person's press answers after its landing
    this._hold.refuse("changing a forward's path");   // r3009: held — refused by name, nothing written
    const rec = this._state.forwards.find((r) => r.id === id);
    if (!rec) throw new Error('no such forward');
    if (name === null || name === undefined || name === '') { rec.pathMount = null; rec.pathPublic = false; this._persist({ now }); if (now) await this._landing(now); this._emit(); return { pathMount: null }; }
    name = String(name).toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{0,40}$/.test(name)) throw new Error('path name must be lowercase letters/digits/hyphens');
    const clash = this._state.forwards.find((r) => r.id !== id && r.pathMount === name);
    // the clash is named by WHERE it points, never by its label: a Background Work service's forward is labelled
    // `service: <the job's name>` and this sentence is toasted into every device's toast history (the For-you
    // Notifications tab) — "Clear content…" relabels the forward but can never reach a device's history (lane-redact
    // verify r8, the interpolation census §I)
    if (clash) throw new Error(`/svc/${name} is already mounted by the forward of ${clash.hostId === LOCAL_ID ? 'this machine' : clash.hostId}:${clash.targetHost ? clash.targetHost + ':' : ''}${clash.remotePort}`);
    rec.pathMount = name;
    // public = shareable WITHOUT VibeSpace login (2.359.0, owner request);
    // DEFAULT stays private — exposure is an explicit act, never a side
    // effect of mounting. Re-posting the same name with a flag toggles it.
    if (pub !== undefined) rec.pathPublic = !!pub;
    this._persist({ now }); if (now) await this._landing(now); this._emit();   // S-ports: /svc reads the list in memory — it serves the change from the press, as it did past the old flush's bound
    return { pathMount: name, public: !!rec.pathPublic, url: `/svc/${name}/` };
  }

  /** LIVE local target for a path mount — null when unmounted or the tunnel
   *  is down (the /svc route turns that into an honest 502). */
  pathMountTarget(name) {
    const rec = this._state.forwards.find((r) => r.pathMount === name);
    if (!rec) return null;
    const localPort = this._live.get(rec.id)?.rec?.localPort;
    return localPort ? { localPort, rec } : { localPort: null, rec };
  }
  /** 主开发 r15957's class (the hub's half): THE HUB'S OWN CALLER OF A FORWARD HAS CLOSED ITS CONNECTION, said by word (src/server/path-mounts.js). The
   *  listener lets a caller end its writing side and read on (curl does), so it reads a closed one's end as that; and behind an end it has read nothing
   *  more is heard, not even a reset (the loop no longer watches that socket): the program on the other machine was held for good. What the caller had
   *  handed on whole may still be on its way: it is let out first (`_vsGone`). `to` = this listener's port, `port` = the caller's.
   *  `stands` = said BEFORE the close, of a caller that has ended its side: its last bytes may still stand on its own side of this listener. `looks` = said
   *  behind it, of one that sent an upload and never said `stands`: closed by the looks, for the last piece of it (`whole`, above). → true: this
   *  listener holds that connection and will close it, which its caller hears; false: none here (a service of this machine has no listener) */
  callerClosed(id, to, port, { stands = false, looks = false } = {}) {
    const l = this._live.get(id), those = l && l.rec.localPort === to ? [...l.sockets].filter((s) => s._vsCaller === port) : [];
    for (const s of those) { if (!stands) s._vsCaller = null; s._vsGone(stands || looks); }   // a port that is free again may be the next caller's
    return those.length > 0;
  }
  /** …and a caller of the hub's own that knows only the address it asked (the Web view, src/server/proxy-pass.js): `sock`, its connection, `body` = an
   *  upload is its last request. Where it has reached a forward's listener its close is said the same way. The listeners stand on 127.0.0.1 alone:
   *  another machine's port of that number is none of theirs, nor is a row whose service listens on this machine itself. One of several made at once
   *  may be closed before its listener has met it: its close is kept for that moment (`unmet`), for the time between two looks: one that never
   *  comes leaves nothing behind for the next caller at that port. It is kept in vain too where, the two heard in turns of their own, the listener had met
   *  this one and was done with it before its connect was heard here (a machine that is offline refuses at once). A caller the machine gives that port inside
   *  that time is taken for the one that is gone: closed once it has ended its side and is read, or after ten minutes in which nothing of it was taken, and
   *  one that listens to an event stream sends nothing */
  followCaller(sock, body = false) {
    const known = this._followed.get(sock);
    if (known) { known.body = body; return; }   // a connection kept for the next request is handed here again
    const it = { at: null, l: null, body }, since = sock.connecting ? this._met : -1; this._followed.set(sock, it);
    const met = () => {   // read while it stands: a closed connection no longer says them
      const { remoteAddress: ip, remotePort: to, localPort: port } = sock;
      if (/^(::ffff:)?127\.0\.0\.1$/.test(ip || '')) for (const [id, l] of this._live) if (l.server && l.rec.localPort === to) { it.at = [id, to, port]; it.l = l; }
      if (it.l && ![...it.l.sockets].some((s) => s._vsCaller === port && s._vsNo > since)) it.l.unmet.set(port, null);   // (one met before this was even being made is an older caller's, whose port the machine gave out again)
    };
    if (sock.connecting) sock.once('connect', met); else met();
    sock.once('close', () => {
      if (!it.at) return;
      const { l, at: [, , port] } = it, word = { looks: it.body }; this.callerClosed(...it.at, word);
      if (l.unmet.has(port)) { l.unmet.set(port, word); const t = setTimeout(() => { if (l.unmet.get(port) === word) l.unmet.delete(port); }, this._leftMs); if (t.unref) t.unref(); }
    });
  }

  /** Re-establish a restored forward's public URL at its CURRENT localPort,
   *  reusing the persisted subdomain/port (preferSub/preferPort — regenerating
   *  them on restart silently broke previously shared public URLs, review
   *  finding). On failure the stale relay proxy is torn down: the persistent
   *  frpc proxy toml still names the PRE-restart ephemeral localPort, so
   *  boot-replayed frpc would serve the shared URL against a freed loopback
   *  port (silent connection-refused for everyone holding the link).
   *  Returns false on a failed publish so callers keep their retry backoff. */
  /** r13964 / r13967 (3) (row B-81ac): a refusal of ONE CAUSE is said ONCE, however many forwards and passes meet it. The mark (`kind`:
   *  publish | cleanup) holds each code and the forwards it was said for (their ids in memory only, never in a line, r5550); a forward
   *  that passes, whose take-down is confirmed, or whose cause changes leaves its code's set; a code is said again only after its set
   *  emptied (the cause over for every forward that met it) — never because ANOTHER forward passed. → true when the line is due now: the
   *  CALLER says it, in its own words (a line the journal census reads, never a variable handed in) */
  _saidOnce(kind, rec, code) {
    const k = kind === 'cleanup' ? '_cleanupSaid' : '_pubSaid', m = this[k] || (this[k] = new Map());
    for (const [c, ids] of m) if (c !== code && ids.delete(rec.id) && !ids.size) m.delete(c);   // this forward's cause changed
    const ids = m.get(code);
    if (ids) { ids.add(rec.id); return false; }
    m.set(code, new Set([rec.id]));
    return true;
  }
  _saidOver(kind, rec) {
    const m = this[kind === 'cleanup' ? '_cleanupSaid' : '_pubSaid'];
    if (m) for (const [c, ids] of m) if (ids.delete(rec.id) && !ids.size) m.delete(c);
  }
  /** r14027 V2: the forward leaves BOTH its marks — at a publish's landing and where it stops wanting an address (a person's Unpublish,
   *  a confirmed removal): a mark it kept would hide every later episode of that code, for any forward, for the hub's life */
  _saidLeaves(rec) { this._saidOver('publish', rec); this._saidOver('cleanup', rec); }
  _sayPublishRefusal(e, rec) {
    const code = (e && e.code) || 'relay_publish_failed';   // r14027 V4: the line by its CODE alone (a message can hold a chosen subdomain or the forward's name); the words stay on the row
    if (this._saidOnce('publish', rec, code)) this.log(`[ports] a forward's public address could not be published (${code}) — said once while this cause stands; the forward's row says why`);
  }
  async _republish(rec) {
    if (!rec.publicUrl || !this.plugins) return true;
    if (rec.unpublishOwed) return true;   // B-73c4: its address is owed a REMOVAL — never published again over it
    if (this._hubOpen(rec)) { rec.error = 'public URL: not published again — this port is VibeSpace itself, and no sign-in is on; turn one on, or unpublish it here'; return false; }   // r19339: what stands at the relay stays until a person takes it down
    const localPort = this._live.get(rec.id)?.rec?.localPort;
    if (!localPort) return false; // not active — nothing to bind the proxy to
    try {
      const r = await this._relayBounded(this.plugins.frpPublish(rec.id, localPort, { preferPort: rec.publicPort || 0, preferSub: rec.publicSub || '', proto: rec.protoOverride || rec.publicProto || '' }), rec, 'republish');   // r3287: bounded
      this._adoptPublish(rec, r);   // its marks leave there (r14027 V2: the one landing)
      return true;
    } catch (e) {
      // r3287: NO ANSWER in time — the row is left as it is (no unpublish: the relay may well serve it), said on the row, retried by the heal sweep
      if (e && e.code === 'relay_unanswered') { rec.error = 'public URL: ' + e.message + ' — kept as it is; tried again'; this._sayPublishRefusal(e, rec); return false; }
      // lane frp-token-proof: THE DROPPED LOGIN is the relay's state, not this forward's — ONE journal line per episode (the
      // frp plugin's For-you item carries it), never a line per forward per sweep; the forward's error is its words
      const dropped = e && e.code === 'relay_login_dropped';
      if (!dropped) this._sayPublishRefusal(e, rec);
      else if (!this._dropSaid) { this._dropSaid = true; this.log('re-publish: ' + e.message + ' (said once — every published forward waits for it)'); }
      this._published.delete(rec.id);
      await this._relayUnpublish(rec, { owe: false, bounded: false });   // B-73c4: its failure SAID (the row still wants its address: the next republish writes its file again)
      rec.error = dropped ? 'public URL down — ' + e.message : 'public URL down — retrying republish';
      return false;
    }
  }

  /** Re-establish persisted forwards (boot / machine relink). Best-effort;
   *  a failed forward stays recorded and retries via _healSweep AND on the
   *  next machine link (dial machines routinely re-dial AFTER our +5s boot
   *  restore — the single-attempt restore was a review finding). */
  async restore() {
    if (this._hold.held()) { this._restoreAsked = true; return; }   // r3009: held — the list is unread, not empty: the replay runs at the lift
    for (const rec of this._state.forwards) {
      if (this._live.has(rec.id)) continue;
      if (rec.forwardGone || rec.orphan) continue;   // B-73c4: a row that is only an owed removal is no forward to start (a live forward owed its address's removal still runs: _republish skips it)
      try {
        await this._start(rec);
        rec.error = null;
        this._probeForward(rec);
        await this._republish(rec);
      } catch (e) {
        rec.error = e.message;
        // _start failed but the pre-restart relay proxy toml persists on the
        // instance — take it down NOW or frpc serves the shared URL against
        // a freed loopback port until the heal/relink re-publishes
        if (rec.publicUrl && this.plugins) await this._relayUnpublish(rec, { owe: false });   // B-73c4: awaited and SAID (the row still wants its address: the heal sweep republishes it)
      }
    }
    this._persist();   // B-574d (r4827): the boot's replay rides the writer (no person asked it)
    this._emit();
    this._replayed = true;   // r3287: the replay ENDED (each relay call bounded) — the gate the jobs reconcile waits for
    await this._jobsReconcile('the replay');   // r3228: after the replay settled — the jobs engine's ONE reconcile (at every start, after every lift)
    await this._owedPass('the replay');   // B-73c4: then the owed removals retried and the relay folder judged — the list has READ
  }

  /** row B-0577: a held port's word is the last connection's, and that may be hours old: the list is asked again at each look, as the machine's own row does (src/server/hub-act-ask.js heldThere) */
  _letsNow(hostId) { return !!this.hosts.hubActs && require('./server/hub-act-ask.js').agentGoes(this.hosts, hostId); }
  /** …and that machine's SSH link stands again, whoever opened it (src/hosts.js onSshConnected): no port of it is held any more */
  wayStands(hostId) { let told = false; for (const rec of this._state.forwards) if (rec.hostId === hostId && this._notLet.delete(rec.id)) told = true; if (told) this._emit(); }

  /** A machine (re)linked — bring up any of its recorded forwards (incl. the
   *  public URL: a dial-in after a failed boot restore used to restart the
   *  forward at a NEW localPort while the relay proxy kept the stale one). */
  async onMachineLinked(hostId) {
    for (const rec of this._state.forwards) {
      if (rec.hostId === hostId) this._notLet.delete(rec.id);
      if (rec.hostId !== hostId || this._live.has(rec.id)) continue;
      if (rec.forwardGone || rec.orphan) continue;   // B-73c4: a row that is only an owed removal, never a forward
      try {
        await this._start(rec);
        rec.error = null;
        this._probeForward(rec);
        await this._republish(rec);
        this._healRetryAt.delete(rec.id);
      } catch (e) { rec.error = e.message; }
    }
    this._persist();
    this._emit();
  }

  /** Retry pass for forwards that are recorded but not live (or live with a
   *  down public URL) — the boot attempt is otherwise the ONLY one for ssh
   *  machines. 5-min per-record backoff (mirrors machine-mounts' pull retry);
   *  a machine-link event still heals immediately via onMachineLinked. */
  async _healSweep() {
    let changed = false;
    // r3660: a job's row whose job the engine KNOWS no longer asks for its address (ownerAsks false: a take-down the relay answered late
    // left the address on the row) is never published again here — the jobs engine's pass takes it down; unknown (null) keeps this road
    const jm = (() => { try { return this.getJobs && this.getJobs(); } catch { return null; } })();
    const asksNot = (rec) => { try { return !!(rec.ownerJob && jm && typeof jm.ownerAsks === 'function' && jm.ownerAsks(rec.ownerJob, rec.remotePort) === false); } catch { return false; } };
    // r13967 (3) / r14027 V2: only a forward that still NEEDS a publish keeps its marks (one gone, published, owed a removal or no longer asked for leaves them)
    { const want = new Set(this._state.forwards.filter((r) => !r.forwardGone && !r.orphan && r.publicUrl && !this._published.has(r.id) && !r.unpublishOwed && !asksNot(r)).map((r) => r.id)); for (const k of ['_pubSaid', '_cleanupSaid']) if (this[k]) for (const [c, ids] of this[k]) { for (const id of [...ids]) if (!want.has(id)) ids.delete(id); if (!ids.size) this[k].delete(c); } }
    for (const rec of this._state.forwards) {
      if (rec.forwardGone || rec.orphan) continue;   // B-73c4: a row that is only an owed removal — the owed pass's (below)
      const needStart = !this._live.has(rec.id);
      const noAsk = !!(rec.publicUrl && asksNot(rec));
      const needPublish = !!(rec.publicUrl && this.plugins && !this._published.has(rec.id)) && !noAsk && !rec.unpublishOwed;   // B-73c4: never over an owed removal
      if (!needStart && !needPublish) continue;
      const at = this._healRetryAt.get(rec.id) || 0;
      if (Date.now() < at) continue;
      this._healRetryAt.set(rec.id, Date.now() + HEAL_RETRY_MS);
      try {
        if (needStart) { await this._start(rec); rec.error = null; this._probeForward(rec); }
        const pubOk = noAsk ? true : await this._republish(rec);
        if (pubOk) { this._healRetryAt.delete(rec.id); rec.error = null; }
        changed = true;
      } catch (e) { if (rec.error !== e.message) { rec.error = e.message; changed = true; } }
    }
    // a publish the probe could not settle (nothing answered yet) is re-probed each sweep until the backend answers
    for (const rec of this._state.forwards.filter((r) => r.protoPending && r.publicUrl && this._published.has(r.id))) {
      try { await this.reprobe(rec.id); } catch (e) { this.log('reprobe ' + rec.id + ': ' + e.message); }
    }
    if (changed) { this._persist(); this._emit(); }
    await this._owedPass('the heal sweep');   // B-73c4: on the sweep's pace (each owed row its own 5-minute retry), one out at a time
  }

  /** A machine was unpaired/removed — drop its forwards. r5036 (主开发): a machine's REMOVAL is a PERSON's act — its two callers (removeHost in
   *  src/server/exit-routes.js, unpairDialDevice in src/server/dial-pairing.js) pass `now`, so port-forwards.json holds the truth when the
   *  route replies (a hub killed right after never comes back with that machine's forwards) — as every Ports press, a landing that
   *  fails or meets the flush's bound is the writer's own line and stays owed. While the list is HELD (unread) the removal waits for the
   *  lift, and the unpair at a LIFT names no side — no press there: the writer's crash window, the family's accepted cost.
   *  B-574d family (4), slice S-ports: a person's removal AWAITS that landing, never the loop held for it — → a promise its two callers
   *  await before their next step (the record's removal, the token's drop); its broadcast and the owed pass follow the landing (or the
   *  bound), as they followed the flush. The lift's road (no `now`) stays synchronous and returns nothing */
  onMachineUnpaired(hostId, { now = false, bound = null } = {}) {
    // r5156 / r5225: the removal's ONE bound rides `now` as { bound } into the landing; started by the removal's FIRST landing, reused
    // by the second
    if (now && bound) now = { bound };
    if (this._hold.held()) { (this._unpairedHeld = this._unpairedHeld || new Set()).add(hostId); return; }   // r3174: held — its forwards go at the lift
    for (const rec of this._state.forwards.filter((r) => r.hostId === hostId)) {
      // unpublish FIRST — dropping the record without frpUnpublish left the
      // public relay proxy live (pointing at a freed loopback port) with no
      // UI handle left to ever remove it (review finding, high)
      // B-73c4: its row is KEPT, owed, until the relay CONFIRMS the removal (asked below, after the landing) — never dropped at once
      if ((rec.publicUrl || rec.unpublishOwed) && this.plugins) { rec.forwardGone = true; rec.machineGone = true; rec.pathMount = null; rec.pathPublic = false; rec.unpublishOwed = rec.unpublishOwed || { code: 'relay_unpublish_pending', reason: 'its removal is being asked of the relay', since: Date.now() }; }
      const l = this._live.get(rec.id);
      if (l) { for (const s of l.sockets) { try { s.destroy(); } catch {} } try { l.server.close(); } catch {} this._live.delete(rec.id); }
      this._published.delete(rec.id);
      this._healRetryAt.delete(rec.id);
      this._pubGen.delete(rec.id); this._relayUnanswered.delete(rec.id);   // r3327
    }
    this._state.forwards = this._state.forwards.filter((r) => r.hostId !== hostId || r.forwardGone);   // B-73c4: a public address still up keeps its row
    this._persist({ now });   // r5036: a machine's REMOVAL by a person lands at once (its callers pass now); the unpair at a lift rides the writer
    const after = () => {
      this._emit();
      // B-73c4 (r5334): the removed machine's public addresses are THE OWED PASS's (oldest first, ONE out at a time, each bounded, off the
      // loop) — never a removal beside one still out; a pass already running takes them in the round it runs next; a confirmed one's row leaves
      if (this._state.forwards.some((r) => r.hostId === hostId && r.forwardGone)) this._owedPass('a removed machine').catch((e) => this.log('[ports] a removed machine\'s relay removals: ' + ((e && e.message) || e)));
    };
    if (!now) { after(); return; }   // the unpair at a lift: no person, nothing waited for (as before)
    // S-ports follow (r12169 F1): the machine is LEAVING while its removal lands — forward() refuses it by name until the landing (or the
    // bound) has answered; both callers' next steps (the token's drop, the record's removal) follow in that same turn of the loop, so no
    // press comes between. A count: two removals of one machine at once each keep it leaving until their own answer
    const L = this._leaving || (this._leaving = new Map());
    L.set(hostId, (L.get(hostId) || 0) + 1);
    const back = () => { const n = (L.get(hostId) || 1) - 1; if (n > 0) L.set(hostId, n); else L.delete(hostId); };
    return this._landing(now).then(() => { back(); after(); });   // S-ports: the person's removal awaits its landing
  }

  /** B-73c4 (主开发 r5159 / r5162): ONE removal of a row's public address — CONFIRMED by the relay (its file gone and its reload answered:
   *  src/plugins/frp.js unpublish) or OWED, never swallowed. Owed = the row keeps `unpublishOwed` { code, reason, since }: a Ports row
   *  with its reason and «Try again», retried at a start after the list reads and on the heal sweep's pace; it leaves only on a confirmed
   *  removal. Bounded by the relay's own bound (no answer ⇒ relay_unanswered, owed). The reason is the relay's words: never a sign-in part */
  async _relayUnpublish(rec, { owe = true, bounded = true } = {}) {
    if (!this.plugins) return true;   // no relay on this instance: none of its addresses can be up through it
    try {
      const call = this.plugins.frpUnpublish(rec.publicName || rec.id);
      // still OUT at the relay until it answers (even past the bound); a LATE confirmation settles the row at once (never 5 more minutes)
      this._unpubOut = (this._unpubOut || 0) + 1;
      Promise.resolve(call).then(() => 'ok', () => 'no').then((how) => { this._unpubOut--; if (how === 'ok' && owe && rec.unpublishOwed && rec.unpublishOwed.code === 'relay_unanswered') { delete rec.unpublishOwed; this._settleConfirmed(rec); this._persist(); this._emit(); this._askOwedReconcile(); } });
      if (bounded) await this._relayBounded(call, rec, 'unpublish'); else await call;   // unbounded: a person's / the jobs engine's road (its caller judges lateness, as at the release)
      // r5550: these lines never name the row's id — a LAN forward's id holds the target host a person typed, an orphan's its file's name
      if (rec.unpublishOwed) { delete rec.unpublishOwed; this.log('[ports] a forward\'s public address is down now (its relay removal confirmed)'); }
      this._saidOver('cleanup', rec);   // r13964 / r13967 (3): this forward's take-down confirmed
      return true;
    } catch (e) {
      const code = (e && e.code) || 'relay_unpublish_failed', reason = String((e && e.message) || code).slice(0, 300), was = rec.unpublishOwed;
      if (!owe) { rec.error = 'the old public address could not be taken down: ' + reason; if (this._saidOnce('cleanup', rec, code)) this.log(`[ports] an old public address could not be taken down (${code}) — said once while this cause stands; the forward's row says why`); return false; }   // a cleanup: said (ONCE a cause, r13964), never owed
      rec.unpublishOwed = { code, reason, since: (was && was.since) || Date.now(), ...(was && was.ownerSet ? { ownerJob: was.ownerJob || null, ownerSet: true } : {}) };   // r5421: a refused retry keeps whose old address it is
      if (!was || was.code !== code) this.log(`[ports] a forward's public address could not be taken down (${code}) — kept in Ports, owed: ${reason}`);
      return false;
    }
  }
  /** B-73c4: a CONFIRMED removal — a forward already gone, or an orphan, leaves; a forward that stays keeps its row, unpublished */
  _settleConfirmed(rec) {
    if (rec.forwardGone || rec.orphan) { this._state.forwards = this._state.forwards.filter((r) => r !== rec); this._healRetryAt.delete(rec.id); return; }
    rec.publicUrl = null; rec.publicName = null; delete rec.protoPending; this._published.delete(rec.id);
    this._saidLeaves(rec);   // r14027 V2: a confirmed removal — it no longer wants an address
    // r5486 (S6): a service waiting on this row (its publish refused while the old address was up) is published NOW — a reconcile of the
    // jobs engine is OWED; it is asked ONCE, after the caller's own save and broadcast, never in the middle of the owed pass and never
    // on a timer (two settles of one confirm — its late answer and the pass — ask once)
    if (rec.ownerJob) this._reconcileOwed = true;
  }
  /** r5486: the ONE ask of a reconcile owed by confirmed removals (see _settleConfirmed) — none while the owed pass runs (its end asks) */
  _askOwedReconcile() {
    if (!this._reconcileOwed || this._owedBusy) return;
    this._reconcileOwed = false;
    try { const jm = this.getJobs && this.getJobs(); if (jm && typeof jm.forwardsReconcile === 'function') Promise.resolve(jm.forwardsReconcile('an earlier public address confirmed down')).catch((e) => this.log('[ports] the jobs reconcile after a confirmed removal: ' + ((e && e.message) || e))); } catch (e) { this.log('[ports] the jobs reconcile after a confirmed removal: ' + ((e && e.message) || e)); }
  }
  /** B-73c4: «Try again» on a row whose public address is still up — a PERSON's press only (the route's door: src/server/ports-relay-routes.js) */
  async unpublishAgain(id) {
    this._hold.refuse('removing a public address');   // held: refused by name, nothing written
    const rec = this._state.forwards.find((r) => r.id === id);
    if (!rec || !rec.unpublishOwed) throw Object.assign(new Error('this row has no public address waiting to be taken down'), { code: 'not_owed', status: 404 });
    const ok = await this._relayUnpublish(rec, { bounded: false });
    if (ok) this._settleConfirmed(rec);
    this._persist({ now: true }); await this._landing(true); this._emit();   // a person's act: the route replies after its landing (S-ports: awaited, never the loop held)
    this._askOwedReconcile();
    return { ok: true, confirmed: ok, ...(ok ? {} : { owed: rec.unpublishOwed }) };
  }
  /** B-73c4: the relay files of this home with NO owner mark and no row (written before this unit) — shown once in Ports as words, never
   *  touched; null when none (or not judged yet) */
  unmarkedRelayFiles() { return this._unmarked || null; }
  /** B-73c4: THE OWED PASS — every owed removal whose retry is due, ONE out at a time (each awaited before the next), each its own 5-minute
   *  pace (the heal sweep's); then this home's relay folder judged (law 4): only on a READ list and with this instance's own relay client
   *  running. Never on the loop: every relay call and folder read is the relay's async verbs */
  async _owedPass(why) {
    if (this._owedBusy) { this._owedAgain = true; return; }   // r5334: asked while a pass runs (a removed machine): one more round after it
    if (this._hold.held() || !this.plugins) return;
    this._owedBusy = true;
    let changed = false;
    try {
      const at = Date.now();
      const due = this._state.forwards.filter((r) => r.unpublishOwed && at >= (this._healRetryAt.get(r.id) || 0)).sort((a, b) => (a.unpublishOwed.since || 0) - (b.unpublishOwed.since || 0));
      for (const rec of due) {
        if (this._unpubOut > 0) break;   // ONE out: a removal the relay has not answered yet (past its bound too) is still out — nothing more is asked
        if (rec.orphan && this._namedFiles(rec).has(rec.publicName)) { this._state.forwards = this._state.forwards.filter((r) => r !== rec); changed = true; continue; }   // a row names that file now: no longer an orphan, never removed
        const still = rec.orphan ? await this._orphanStill(rec) : 'mine';   // r5334: an orphan's mark read once more, just before its removal
        if (rec.orphan && (!this._state.forwards.includes(rec) || this._namedFiles(rec).has(rec.publicName))) { this._state.forwards = this._state.forwards.filter((r) => r !== rec); changed = true; continue; }   // the re-read awaited: a row may name its file now — never removed
        if (still === 'drop') { this._state.forwards = this._state.forwards.filter((r) => r !== rec); changed = true; this.log('[ports] a relay file no longer carries this hub\'s mark — never removed; its row leaves');   /* r5550: its name never in the journal (it can hold a host a person typed) */ continue; }
        if (still === 'wait') { this._healRetryAt.set(rec.id, Date.now() + 5 * 60000); continue; }   // its folder not read now: nothing removed, asked on the pace
        if (this._unpubOut > 0) break;   // (the re-read awaited: a removal asked meanwhile is out — still ONE)
        this._healRetryAt.set(rec.id, Date.now() + 5 * 60000);
        if (await this._relayUnpublish(rec)) this._settleConfirmed(rec);
        changed = true;
      }
      if (at >= (this._orphansAt || 0)) { this._orphansAt = at + 5 * 60000; if (await this._judgeOrphans()) changed = true; }
    } catch (e) { this.log(`[ports] ${why}: the owed relay removals — ${(e && e.message) || e}`); }
    finally { this._owedBusy = false; }
    if (changed) { this._persist(); this._emit(); }
    if (this._owedAgain) { this._owedAgain = false; await this._owedPass(why + ', once more'); }
    this._askOwedReconcile();   // r5486: after the pass's own save and broadcast — one ask for every confirm the pass made
  }
  /** r5334: an orphan's relay file read once more just before its removal (the judgement may be minutes old, or from before a restart):
   *  still THIS hub's mark, or the file gone already (its removal's reload confirms the address down) ⇒ 'mine'; another hub's mark or none
   *  now ⇒ 'drop' (never removed: only its row leaves); the folder not read (held, not this instance's client, no listing) ⇒ 'wait' */
  async _orphanStill(rec) {
    let pf = null;
    try { pf = typeof this.plugins.frpProxyFiles === 'function' ? await this.plugins.frpProxyFiles() : null; } catch { pf = null; }
    if (!pf || pf.held || !pf.own) return 'wait';
    const f = (pf.files || []).find((x) => x && x.name === rec.publicName);
    return !f || f.mark === 'mine' ? 'mine' : 'drop';
  }
  /** B-73c4 (r5162 item 8): this home's relay folder, by OWNER MARK. A file carrying THIS hub's mark that no row names becomes an OWED row
   *  (an orphan: its removal asked like any owed one); a file with ANOTHER hub's mark is never touched nor listed; a file with NO mark and no
   *  row is never touched and never judged by its name — kept for the one words row in Ports. The instance URL's own file (its store's,
   *  src/server/instance-url.js PROXY_NAME) is never an orphan here. → true when a row was added */
  /** the relay file names the rows (but `except`) stand for — as the relay writes them (src/plugins/frp.js: [^\w-] → _, 60 at most) */
  _namedFiles(except = null) { const s = new Set(); for (const r of this._state.forwards) { if (r === except || r.orphan) continue; for (const n of [r.id, r.publicName]) if (n) s.add(relayFileName(n)); } return s; }
  async _judgeOrphans() {
    const quiet = () => { if (this._unmarked) { this._unmarked = null; this._emit(); } return false; };   // not judged now: nothing listed
    if (typeof this.plugins.frpProxyFiles !== 'function') return quiet();
    if (this._tornCopy) return quiet();   // the list was lifted from TORN bytes this run: it is not «empty», nothing is judged against it
    let pf = null;
    try { pf = await this.plugins.frpProxyFiles(); } catch { return quiet(); }   // no relay, or a relay with no listing: nothing judged
    if (!pf || pf.held || !pf.own) return quiet();   // another instance's client holds the folder, or this instance's own client is not running
    const named = this._namedFiles();
    const standing = new Set(this._state.forwards.filter((r) => r.orphan).map((r) => r.publicName));   // r5334: the orphans already rows
    let added = false; const unmarked = [];
    for (const f of pf.files || []) {
      if (!f || !f.name || named.has(f.name) || f.name === INSTANCE_PROXY) continue;
      if (standing.has(f.name)) continue;   // r5334: its row stands already (a removal refused, or not asked yet) — never a second row
      if (f.mark === 'mine' && !/^[\w-]{1,60}$/.test(f.name)) { unmarked.push(f.name); continue; }   // a name the relay never writes: a hand's — listed, never touched
      if (f.mark === 'mine') {
        this._state.forwards.push({ id: 'pf-orphan-' + f.name, hostId: null, remotePort: null, label: f.name, orphan: true, publicName: f.name, unpublishOwed: { code: 'relay_orphan', reason: 'no forward of this instance names this public address', since: Date.now() } });
        added = true; this.log('[ports] a relay file of this hub that no forward names — kept in Ports, owed its removal');   // r5550: never its NAME in the journal — the file is named from the forward's id, which holds a target host a person typed (Ports shows it)
      } else if (f.mark === 'none') unmarked.push(f.name);   // 'other': another hub's — never touched, never listed
    }
    const was = JSON.stringify(this._unmarked || null);
    this._unmarked = unmarked.length ? { folder: pf.folder || '', names: unmarked.sort() } : null;
    if (!added && JSON.stringify(this._unmarked || null) !== was) this._emit();
    return added;
  }
}

module.exports = { PortForwardManager, forwardWord };
