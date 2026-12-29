// The FRP built-in plugin (B-0b60 public port exposure; moved out of src/plugins.js by lane dc-plugins, 2026-10-04).
// It PROVIDES 'relay': publish(name, localPort, opts) / unpublish(name) / setSelfDialSub(sub) — the verbs the
// manager's relay surface (frpPublish / frpUnpublish / setSelfDialSub) hands to whichever plugin declares 'relay'.
// The plugin contract (create(h) → verbs, the host handle h) is described in src/plugins.js.
const fs = require('fs');
const path = require('path');
const { spawn, execFile } = require('child_process');
const { whichKept, whichNow, whichKnown } = require('./which-kept.js'); // lane hub-sync-holds: where frpc lives, KEPT — never a synchronous child on the loop's turn
const { landPrograms, installer, refused, refusalOf, putWhole, INSTALL_MS } = require('./program-land.js');   // B-574d: a downloaded program's ONE road to bin/, off the loop, proven before it is unpacked; a port's file whole
const PIN = require('./frp-pin.js');   // 主开发 r15540: the version this hub installs and its archives' sums (PURE)
const { pidCmdline, pidAlive, pidArgv } = require('./proc.js');
const { replaceShredding } = require('../secret-file.js');   // lane vault-e2e-password-fix-r2: an older frpc.toml held the token
const os = require('os');
const crypto = require('crypto');
const { hubIdOf } = require('../dial-facts.js');   // B-73c4: the hub id's PURE rule (the owner mark of a proxy file)
const VB = require('../vault-blocked.js');   // B-627b: the lock's KINDS OF WAIT (PURE)
const RT = require('../relay-token.js');   // lane relay-token-per-instance (design q-051): THE instance's own relay token (PURE)

// frp (B-0b60 public port exposure): the frps RELAY server is shared fleet
// infra — its address/port/token are INJECTED via env (helm/deploy), never in
// the repo. Absent → the plugin reports configured:false and does nothing.
const FRPS_ADDR = process.env.VIBESPACE_FRPS_ADDR || '';
const FRPS_PORT = Number(process.env.VIBESPACE_FRPS_PORT || 7000);
const FRPS_TOKEN = process.env.VIBESPACE_FRPS_TOKEN || '';
const FRP_ADMIN_PORT = Number(process.env.VIBESPACE_FRP_ADMIN_PORT || 7400);
// public TCP ports frps allows a client to request (must match frps allowPorts)
const FRP_PORT_MIN = Number(process.env.VIBESPACE_FRP_PORT_MIN || 20000);
const FRP_PORT_MAX = Number(process.env.VIBESPACE_FRP_PORT_MAX || 25000);

/** B-1217 its round (主开发 r2329 (4)): did the process the take-over signalled END — from its stat now (`st`: null = no such process,
 *  undefined = not read), its start now and the start it had. An unreadable entry is NOT ended: unknown is never «it ended». With
 *  no /proc at all no take-over reaches a signal (its start is read from /proc: none read ⇒ refused before), so null is never a
 *  missing /proc here. PURE */
function takeoverEnded(st, startNow, start) {
  if (st === null) return true;
  if (st === undefined) return false;
  if (st[0] === 'Z') return true;
  return startNow != null && startNow !== start;
}

/** B-1217 (主开发 r1775, lane bl-machines-b): IS THE RELAY CLIENT THE PID FILE NAMES THIS MANAGER'S OWN RUN? The relay folder
 *  (~/.vibespace/plugins/frp) is the HOME's: two instances under one home — a second instance beside the one that runs, a worktree
 *  hub started by hand — share its pid file, its log and its config, and the release let the second one's login watch read the
 *  first one's client, restart it under ITS OWN identity, and take the first instance's published address away. A manager that
 *  recorded a run (`frpcRun`, written at its own start) owns only that run: the same pid and its recorded birth naming it now.
 *  No recorded run is never this manager's (B-0bd4 U2: the `legacy` flag — an older build's start left desiredUp — is retired);
 *  an instance that never started a client (a fresh data folder) owns none. A run recorded by another data folder (`by`: a copy of
 *  data/ that runs elsewhere carries the same pid and start) is not this one's — judged by `sameBy` when given (its round, 主开发
 *  r2175 (3): what the two folders RESOLVE to, never their path strings).
 *  PURE: `verdictOf(pid, start, bootId)` answers the identity verdict of the recorded birth ('same' only proves it) */
// B-0bd4 U2 (part I, 主开发 r6855 (c)): «OURS» ONLY FOR A RUN WHOSE RECORDED BIRTH NAMES IT NOW — the one identity road (`verdictOf(pid,
// start, bootId)` = src/proc-identity.js tokenVerdict over the start token and the boot the writer recorded at the spawn). No run
// recorded (the legacy flag — an older build's own start — RETIRED), a run with no start or an older build's start (not a token), or a
// start not read now ⇒ NOT ours: never judged, restarted or signalled; every door that would act on it says why (relay_run_unproven)
function ownRunOf(run, pid, verdictOf, { by = '', sameBy = null, startNowOf = null } = {}) {
  if (!pid || !run || !run.pid || run.pid !== pid) return false;
  if (run.by && by && !(sameBy ? sameBy(run.by, by) : run.by === by)) return false;
  // an older build's record (B-1217) holds the raw kernel start time, a number: it names its run only while the start read NOW equals
  // it (`startNowOf`); a start not read now ⇒ not ours
  if (typeof run.start === 'number') { const st = startNowOf ? startNowOf(pid) : null; return st != null && st === run.start; }
  if (typeof run.start !== 'string' || !run.start) return false;
  return verdictOf(pid, run.start, run.bootId || '') === 'same';
}
/** B-0bd4 U2 (I): the pid file's client looks like THIS instance's run but is not proven so — its run record names that pid (its folder
 *  this one's, or none recorded) with no birth that names it now, or no run is recorded where an older build's own start left the
 *  service wanted (the retired legacy flag). Left alone like another instance's run; said in its own words. PURE */
function unprovenRunOf(run, pid, verdictOf, { by = '', sameBy = null, wanted = false, startNowOf = null } = {}) {
  if (!pid) return false;
  if (!run || !run.pid) return !!wanted;
  if (run.pid !== pid) return false;
  const ownFolder = !run.by || !by || (sameBy ? sameBy(run.by, by) : run.by === by);   // another data folder's run is another instance's
  if (!ownFolder) return false;
  return !ownRunOf(run, pid, verdictOf, { by, sameBy, startNowOf });
}

/** 主开发 r7941 (7): THE RUN's VERDICT, NEVER A SYNCHRONOUS CHILD ON THE HUB's LOOP. With a process folder (Linux) the birth is a /proc
 *  read, synchronous and childless (PI.tokenVerdict). Without one (macOS) the shared reader starts `ps` synchronously, bounded at 3 s,
 *  at every status read: here ONE listing runs OFF the loop (PI.tokenVerdicts, under its own bound), its answer kept `ttlMs` per
 *  (pid, start, boot); until it answered, and once it is older, the verdict is 'unknown' — never 'same': nothing is proven on a read
 *  not made. (The older synchronous reads beside it — the take-over's start, the record at the spawn — are named debts.) */
function verdictReaderOf({ procfs, PI, ttlMs = 2000, now = () => Date.now() }) {
  if (procfs) {
    const sync = (pid, start, bootId) => { try { return PI.tokenVerdict(pid, start, bootId); } catch { return 'unknown'; } };
    return Object.assign(sync, { settle: () => Promise.resolve(), reading: () => false });
  }
  const kept = new Map();   // `pid|start|boot` → { v, at, pending, p }: what is fresh or asked, nothing older
  const ask = (k, pid, start, bootId) => {
    const t = now(), e = kept.get(k);
    if (e && e.pending) return e.p;
    for (const [kk, ee] of kept) if (kk !== k && !ee.pending && t - ee.at > ttlMs) kept.delete(kk);
    const p = Promise.resolve().then(() => PI.tokenVerdicts([{ pid, token: start, bootId: bootId || '' }]))
      .then((vs) => { kept.set(k, { v: (vs && vs[0]) || 'unknown', at: now(), pending: false }); }, () => { kept.set(k, { v: 'unknown', at: now(), pending: false }); });
    kept.set(k, { v: e ? e.v : 'unknown', at: e ? e.at : 0, pending: true, p });   // a re-ask keeps when this run was last answered
    return p;
  };
  const keyOf = (pid, start, bootId) => `${pid}|${start}|${bootId || ''}`;
  const vr = (pid, start, bootId) => {
    const k = keyOf(pid, start, bootId), e = kept.get(k);
    if (e && !e.pending && now() - e.at <= ttlMs) return e.v;
    ask(k, pid, start, bootId);
    return 'unknown';
  };
  // 主开发 r8124 (3): A PERSON's PRESS IS ATTENDED — `settle` awaits ONE off-loop read of that run (a fresh answer serves at once); after
  // it the verdict answers from that read. `reading`: no answer yet for that run at all — a status says it is reading, never «not ours»
  vr.settle = (pid, start, bootId) => { const k = keyOf(pid, start, bootId), e = kept.get(k); return e && !e.pending && now() - e.at <= ttlMs ? Promise.resolve() : ask(k, pid, start, bootId); };
  vr.reading = (pid, start, bootId) => { const e = kept.get(keyOf(pid, start, bootId)); return !e || (e.pending && !(e.at > 0)); };
  return vr;
}

module.exports = {
  id: 'frp',
  label: 'Public URLs (frp)',
  description: 'Expose a machine’s dev server on the public internet via the frp relay — share a preview link. Off by default; needs the relay configured.',
  provides: ['relay', 'reminders'],   // reminders: a public name the relay refused is ONE For-you item (lane relay-token-per-instance)
  create(h) {
    const frpDir = () => h.dir;
    // OUR frpc, else the PATH's — the kept answer (status() is sync and runs no synchronous child: rank 13); statusAsync() refreshes it
    const frpBin = () => { const local = path.join(frpDir(), 'bin', 'frpc'); return fs.existsSync(local) ? local : whichKept('frpc'); };
    // …and a FRESH answer where a decision acts on it (the boot's install-or-start): the kept one is empty before its first read,
    // and an empty answer there would download a frpc the PATH already has
    const frpBinNow = async () => { const local = path.join(frpDir(), 'bin', 'frpc'); return fs.existsSync(local) ? local : whichNow('frpc'); };
    const frpProxiesDir = () => path.join(frpDir(), 'proxies');
    // B-73c4 (主开发 r5159 / r5162): THE OWNER MARK — every proxy file this instance writes names THIS hub's own opaque id (never a
    // folder's path) on its first line, a TOML comment. Read once, off the loop, from the file the dial door mints (data/agentd/hub-id,
    // src/server/dial-pairing.js hubId), and minted here the same way (its one-time exclusive create) when no door has yet
    let hubIdMemo = '', hubIdAsk = null;   // only an id is remembered (an unreadable one is asked again next time); one read in flight
    const hubIdNow = async () => {
      if (hubIdMemo) return hubIdMemo;
      if (hubIdAsk) return hubIdAsk;
      hubIdAsk = (async () => {
        const f = h.dataDir ? path.join(h.dataDir, 'agentd', 'hub-id') : '';
        if (!f) return '';
        const read = async () => { try { return hubIdOf(await fs.promises.readFile(f, 'utf8')); } catch { return ''; } };
        let id = await read();
        if (!id) {   // minted WHOLE before its name exists (a temp linked into place: an exclusive create that is never seen empty)
          const tmp = `${f}.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
          try { await fs.promises.mkdir(path.dirname(f), { recursive: true, mode: 0o700 }); await fs.promises.writeFile(tmp, 'vh-' + crypto.randomBytes(8).toString('hex') + '\n', { flag: 'wx', mode: 0o600 }); await fs.promises.link(tmp, f); } catch { /* EEXIST: a twin minted it first */ }
          try { await fs.promises.unlink(tmp); } catch { }
          id = await read();
        }
        return (hubIdMemo = id);
      })().finally(() => { hubIdAsk = null; });
      return hubIdAsk;
    };
    const OWNER_RE = /^# vibespace-owner = "([^"\n]*)"/;
    const ownerLine = (id) => (id ? `# vibespace-owner = "${id}"\n` : '');
    const frpConf = () => path.join(frpDir(), 'frpc.toml');
    const frpPidFile = () => path.join(frpDir(), 'frpc.pid');
    const frpAdminPw = () => {
      const f = path.join(frpDir(), 'admin.pw');
      try { return fs.readFileSync(f, 'utf-8').trim(); } catch { }
      const pw = require('crypto').randomBytes(12).toString('hex');
      fs.mkdirSync(frpDir(), { recursive: true, mode: 0o700 });
      fs.writeFileSync(f, pw, { mode: 0o600 });
      return pw;
    };
    // THE INSTANCE'S RELAY TOKEN (lane relay-token-per-instance, design q-051 — the owner's decision 2026-10-20): this
    // instance's OWN token bound to its OWN public names (PURE src/relay-token.js), kept in data/relay-token.json (0600,
    // atomic, the old bytes overwritten) — NOT the vault: a restart re-publishes without the second password (src/vault.js
    // SECRETS_AT_REST names the exception). frpc logs in as `user = <instance id>` with `metadatas.token` = frp's env
    // template; the value rides the frpc child's env only. A fleet pod logs in as its own name with its cluster's token
    // (VIBESPACE_RELAY_CLUSTER_TOKEN, env). The shared token below (`tokenState`) is only the KNOCK frps still asks during
    // the relay's grace; it leaves this instance once a frpc started without it ran a proxy (RETIRE_ID — never before).
    const RETIRE_ID = '2026-10-relay-token-per-instance';
    // THE PROOF (lane frp-token-proof, 2026-10-30 — the hub dropped its own shared token after misreading a login): frps 0.70.0
    // keys the control connection with auth.token on BOTH sides, so a frpc without the shared token is taken (the relay's
    // plugin vouches its own token) and dropped at once — a LOGIN proves nothing. The relay no longer asks the shared token ⇔
    // a proxy RAN on a frpc started WITHOUT it: relayPublished stamps the proof with that frpc's RUN (`frpcRun` — pid + start,
    // written by start()). A stamp without its run (an older build's — possibly a login's) counts as nothing: the knock is
    // sent again until a proxy runs without it.
    const runIdOf = (r) => (r && r.pid && r.at ? `${r.pid}@${r.at}` : null);
    const knocklessProven = (p) => !!(p.relayKnocklessAt && p.relayKnocklessRun);
    const relayFile = () => (h.dataDir ? path.join(h.dataDir, RT.FILE) : null);
    const relayRead = () => {
      const f = relayFile();
      if (!f) return { rec: null, state: 'no-data-dir' };
      let raw;
      try { raw = fs.readFileSync(f, 'utf-8'); } catch (e) { return { rec: null, state: e && e.code === 'ENOENT' ? 'none' : 'unreadable' }; }
      const rec = RT.parse(raw);
      return rec ? { rec, state: 'ok' } : { rec: null, state: 'unreadable' };
    };
    const relayWrite = (rec) => replaceShredding(relayFile(), RT.serialize(rec));   // 0600, atomic, the old token's bytes overwritten
    const sha256 = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
    const identity = () => RT.identityOf({ rec: relayRead().rec, env: process.env });
    const mintRecord = () => {
      const rec = RT.mint({ randomBytes: crypto.randomBytes, now: Date.now(), label: process.env.VIBESPACE_INSTANCE_NAME || os.hostname() });
      relayWrite(rec);
      console.log(`[plugins] frp: this instance's relay identity ${rec.instanceId} was minted — the relay admin registers it with the line on Plugins › Public URLs`);
      return rec;
    };
    const revokedWords = 'this instance\'s relay token was revoked — mint a new one (Plugins › Public URLs) and send its registration line to the relay admin';
    // THE RELAY TOKEN (lane vault-e2e-password-fix-r2): the owner's override is the vault's entry `frp:token` once the vault
    // is set up — data/plugins.json keeps only `config.tokenSealed: true`; before the setup, `config.token` as before (the
    // open hook `sealSecrets` moves it in at the setup / every unlock). LOCKED with a sealed override ⇒ no token: the relay
    // does not start and the card says 「保险库已锁定」 (never the cluster's token in its place — the owner chose another).
    // The cluster's VIBESPACE_FRPS_TOKEN (env, never at rest under data/) is not the vault's (design q-042 §4: P2).
    const FRP_ENTRY = 'frp:token';
    const VAULT_LOCKED = 'key-unreadable:vault_locked';
    const vaultOf = () => { try { return typeof h.vault === 'function' ? h.vault() : null; } catch { return null; } };
    const tokenState = () => {
      const c = h.peek().config || {};
      if (!c.tokenSealed) return { token: c.token || FRPS_TOKEN || '', locked: false };
      const v = vaultOf();
      if (!v || v.state() !== 'unlocked') return { token: '', locked: true };
      const r = v.secretGet(FRP_ENTRY);
      if (!r.ok) return { token: '', locked: r.code === VAULT_LOCKED };
      if (!r.value) return { token: FRPS_TOKEN || '', locked: false };   // the flag outlived its entry: the cluster's
      const t = r.value.toString('utf8'); r.value.fill(0);
      return { token: t, locked: false };
    };
    const lockedWords = 'the vault is locked — the relay token opens after the owner unlocks it with the second password (the relay does not start until then)';
    // lane vault-locked-refusal-notice: the refusal, NOTED (the vault's ONE helper) — «the relay» and what it was refused
    const lockedRefusal = (verb) => { const v = vaultOf(); try { if (v && typeof v.blocked === 'function') v.blocked(null, verb);   /* B-627b: the relay's own lines name it (WAITS relay-*) */ } catch { } return Object.assign(new Error(lockedWords), { code: 'vault_locked' }); };
    /** THE KNOCK (lane relay-token-per-instance): the shared token frpc still sends as frps's own auth.token — until this
     *  relay proved it no longer asks (a frpc started without it ran a proxy — lane frp-token-proof: never a login) or the owner said so
     *  (「中继已升级」). An instance with no identity of its own always knocks (the old relay). */
    const knockOf = (ident) => {
      const p = h.peek();
      if (ident.token && (p.relayUpgradedAt || knocklessProven(p))) return { token: '', locked: false, off: true };
      return { ...tokenState(), off: false };
    };
    // Effective relay config: USER override wins over the cluster-injected ENV defaults (user directive: the fleet
    // auto-injects VIBESPACE_FRPS_* as defaults + enables the plugin; the user can change any of it). The address /
    // port / subdomain host are SETTINGS rows (All Settings › Plugins › Public URLs — lane plugin-settings-p0); the
    // relay token is a secret the plugin holds itself (the vault's `frp:token` — above), never a setting.
    const frpCfg = () => {
      const v = h.settings();
      const ident = identity();
      const tk = knockOf(ident);
      return {
        serverAddr: v.serverAddr || FRPS_ADDR,
        serverPort: Number(v.serverPort || FRPS_PORT),
        token: tk.token,                           // THE KNOCK (the shared token) — '' once retired, while LOCKED, or none
        ident,                                     // this instance's own identity (RT.identityOf) — its token in memory only
        vaultLocked: tk.locked && !ident.token,    // no identity of its own: the sealed shared token is the relay's only key (the door)
        knockLocked: tk.locked && !!ident.token,   // an identity of its own: frpc starts without the knock (the grace may refuse it)
        knockOff: tk.off,
        subDomainHost: v.subDomainHost || process.env.VIBESPACE_FRPS_SUBDOMAIN_HOST || '',
        portMin: Number(FRP_PORT_MIN),
        portMax: Number(FRP_PORT_MAX),
        // was the RELAY provided by the cluster? its ADDRESS + a key to it: the shared token, the cluster's — or, once the relay's
        // grace is over and the chart drops VIBESPACE_FRPS_TOKEN, this instance's OWN identity (lane fleet-instance-publish: the
        // env-token-only rule turned every such pod's default-on relay OFF at its next restart — no frpc, no public URL)
        fromEnv: !!(FRPS_ADDR && (FRPS_TOKEN || process.env[RT.CLUSTER_TOKEN_ENV] || ident.token)),
      };
    };
    const frpConfigured = () => { const c = frpCfg(); return !!(c.serverAddr && (c.token || c.ident.token)); };
    // Default-enabled when the cluster injects the relay env AND the user hasn't
    // explicitly turned it off (rec.enabled === false). Undefined = follow env.
    const frpEffectiveEnabled = () => {
      const rec = h.peek();
      if (rec.enabled === false) return false;
      if (rec.enabled === true) return true;
      return frpCfg().fromEnv; // cluster default-on
    };
    // B-1217 (r1775): THE RUN THIS MANAGER OWNS (ownRunOf) — its pid, else null; another run's client is LEFT ALONE (never judged,
    // restarted or signalled from here) and SAID once (another instance holds this home's relay folder)
    const startOf = (pid) => { try { return require('../proc-identity.js').starttimeOf(pid); } catch { return null; } };   // the take-over's and a held restart's read (the page's number)
    // B-0bd4 U2 (I): the run record's birth, judged — off the hub's loop where it would start a child (主开发 r7941 (7))
    const verdictOf = verdictReaderOf({ procfs: (() => { try { return require('../proc-identity.js').hasProc(); } catch { return false; } })(), PI: require('../proc-identity.js') });
    // 主开发 r8124 (3): this instance's OWN run record, when it names the client the pid file names now — the run a person's press
    // judges. attendRead: ONE off-loop read of its birth, awaited (a person's act is told the truth, never «holds no birth» on a read
    // not made); readingOwn: no answer yet for it — the status says it is reading («Checking…»), never «another instance's»
    const ownRunNow = () => { try { const pid = frpDaemonPid(), run = h.peek().frpcRun; return pid && run && run.pid === pid && run.start != null && typeof run.start !== 'number' ? { pid, start: String(run.start), boot: run.bootId || '' } : null; } catch { return null; } };
    const attendRead = () => { const r = ownRunNow(); return r ? verdictOf.settle(r.pid, r.start, r.boot) : Promise.resolve(); };
    const readingOwn = () => { const r = ownRunNow(); return !!r && verdictOf.reading(r.pid, r.start, r.boot); };
    const dataFolder = () => { try { return h.dataDir ? path.resolve(h.dataDir) : ''; } catch { return ''; } };
    // its round (主开发 r2175 (3)): «ITS OWN» NEVER HANGS ON A PATH STRING — the recorded folder and this one compared by what they
    // resolve to (a data folder moved behind a link is still its own); a recorded folder that no longer exists (the install moved
    // or renamed) is not another instance
    // its read: «gone» only by its own answer (ENOENT / ENOTDIR) — an unreadable folder (EACCES, EIO) is never «gone». r2329 (3) and
    // ITS READS: a folder's real path is asked OFF THE LOOP (the promise fs — a hung network mount never holds the hub's loop; it holds one
    // thread of the file system's shared pool at most, a folder's one ask in flight), one ask in
    // flight a folder, never one per ask of the verdict (every status, every watch tick and every publish asks it). A real path is
    // KEPT for the process (r2638: a link re-pointed while the hub runs is read at its next start); any other answer is asked again on the first ask a minute later. «GONE» NEEDS TWO ANSWERS A MINUTE APART:
    // the first «gone» is unknown, and the plugin itself asks again a minute later (a mount's gap shorter than that is never «gone»);
    // until then — not answered, unreadable, gone once — the recorded run is NOT this instance's (another instance's client is never
    // taken for its own on one answer). An answer that may change the verdict (a client in the folder) is said at once: the card is
    // told, and after the boot a run that is now its own gets its login watch. A folder whose answer never comes stays «not this
    // instance's» (the safe side)
    const REAL_AGAIN_MS = 60e3;
    const realKept = new Map();   // a folder → { v: its real path | null (gone) | undefined (not answered), at, p (the ask in flight), gone (1: gone once) }
    let booted = false;
    // r2638 (a person's act is never lost in silence): a restart of this instance's own client asked while the folder's answer is still
    // out (a settings change, the boot's move onto its own relay token, the unlock's restart, a relay op) is HELD — one — and applied
    // when the answer makes the run its own; dropped when it shows another instance's client (never restarted from here)
    let ownWait = null;
    const realSettled = () => {
      try {
        if (!frpDaemonPid()) { ownWait = null; return; }   // no client: a held restart has nothing left to apply to (its next start reads the settings)
        h.notify();
        const heldFor = ownWait && ownRunPid() === ownWait.pid && (ownWait.start == null || startOf(ownWait.pid) === ownWait.start);   // its read: THE RUN it was held for, never a later one (a take-over meanwhile)
        if (heldFor) { const w = ownWait; ownWait = null; console.log(`[plugins] frp: the folder's answer made the relay client this instance's own — the restart held meanwhile (${w.why}) runs now`); restartSoon(w.opts, w.why); }
        else if (ownWait && !ownUnknown()) { console.log(`[plugins] frp: the restart held meanwhile (${ownWait.why}) is dropped — the relay client is another instance's, or not the run it was held for`); ownWait = null; }   // never restarted from here
        if (booted && !watch && ownRunPid()) watchLogin(true);
      } catch { }
    };
    const realOf = (p, confirm = false) => {
      let k = realKept.get(p);
      if (!k) { if (realKept.size >= 64) realKept.clear(); k = { v: undefined, at: 0, p: null, gone: 0 }; realKept.set(p, k); }
      if (confirm && k.p) { k.p.then(() => realOf(p, true)); return k.v; }   // the confirming ask follows the one in flight
      if (typeof k.v !== 'string' && !k.p && (confirm || !k.at || Date.now() - k.at >= REAL_AGAIN_MS)) {
        const was = k.v;
        k.p = fs.promises.realpath(p).then((r) => { k.v = r; k.gone = 0; }, (e) => {
          const gone = !!e && (e.code === 'ENOENT' || e.code === 'ENOTDIR');
          if (!gone) { k.gone = 0; k.v = undefined; }
          else if (k.v === null || (confirm && k.gone === 1)) k.v = null;   // gone again, or the confirming ask a minute after the first: GONE
          else if (k.gone !== 1) { k.gone = 1; k.v = undefined; const t = setTimeout(() => realOf(p, true), REAL_AGAIN_MS); if (t && t.unref) t.unref(); }   // gone ONCE: unknown — its own confirming ask
        }).finally(() => { k.p = null; k.at = Date.now(); if (k.v !== was) realSettled(); });
      }
      return k.v;
    };
    const sameBy = (recorded, mine) => {
      if (recorded === mine) return true;
      const a = realOf(recorded); if (a === null) return true;
      const b = realOf(mine); return typeof a === 'string' && typeof b === 'string' && a === b;
    };
    // its read: this instance's own folder AND the one its record names are asked at its start (off the loop)
    try { const own = dataFolder(), r0 = h.peek().frpcRun; if (own) realOf(own); if (r0 && r0.by) realOf(r0.by); } catch { }
    /** r2638: is the pid file's client the run this record names — its pid, its start — with the folders' answers still out (not
     *  answered, unreadable, gone once)? Then nobody knows yet whose it is: every road leans to «not its own», and says so */
    const ownUnknown = () => {
      const pid = frpDaemonPid(), run = h.peek().frpcRun, mine = dataFolder();
      if (!pid || !run || run.pid !== pid || !run.by || !mine || run.by === mine) return false;
      if (typeof run.start === 'number') { const st = startOf(pid); if (st != null && st !== run.start) return false; }   // an older build's raw start time
      else if (run.start != null && verdictOf(pid, String(run.start), run.bootId || '') === 'pid-recycled') return false;   // B-0bd4 U2 (I): the record's birth token, by the one road
      const a = realKept.get(run.by), b = realKept.get(mine);
      return !(a && a.v === null) && !(a && typeof a.v === 'string' && b && typeof b.v === 'string');
    };
    const heldRestart = (opts, why) => {
      if (!ownUnknown()) return false;
      if (!ownWait) { const pid = frpDaemonPid(); ownWait = { opts: opts || {}, why, pid, start: startOf(pid) }; console.log(`[plugins] frp: a restart of the relay client (${why}) is held — whose client it is is not yet known (its data folder is still being read); it runs when the answer makes it this instance's own`); }
      return true;
    };
    const unknownRefusal = () => Object.assign(new Error('This home\'s relay client is not yet known as this instance\'s or another\'s — its data folder is still being read; try again in a minute, or take it over from its card'), { code: 'relay_owner_unknown' });
    // its read (S3): «a relay client» is the frpc THIS home's config starts — its program named frpc and that config's path in its
    // argv, read in the take-over's own tick (a reused pid — a tail of the log, an editor on the config, another frpc service — is never it)
    const isRelayClient = (pid) => { const a = pidArgv(pid); return path.basename(a[0] || '') === 'frpc' && a.includes(frpConf()); };
    const heldElsewhere = () => !!frpDaemonPid() && !ownRunPid();
    // B-0bd4 U2 (I, 主开发 r7640 (1)): a client that looks like this instance's own run but whose run record proves no birth — left alone,
    // and the refusal TEACHES THE WAY (what to run here to see it and end it, or the card's take-over)
    const unprovenNow = () => { try { const pid = frpDaemonPid(), p = h.peek(); return pid && unprovenRunOf(p.frpcRun, pid, verdictOf, { by: dataFolder(), sameBy, wanted: p.desiredUp === true, startNowOf: startOf }) ? pid : null; } catch { return null; } };
    const unprovenRefusal = (pid) => Object.assign(new Error(`This home's relay client frpc (pid ${pid}) is not proven this instance's own: its run record holds no birth — VibeSpace never judges, restarts or signals it. ${'On this machine, «ps -p ' + pid + ' -o args» shows what it is, and if it is this VibeSpace\'s relay client, «kill ' + pid + '» ends it; or take it over from its card.'}`), { code: 'relay_run_unproven', pid });   // the two commands joined as words, never a shell line
    const heldRefusal = () => (ownUnknown() ? unknownRefusal() : ((up) => (up ? unprovenRefusal(up) : Object.assign(new Error('Another VibeSpace instance in this home runs the relay client — this instance leaves it alone'), { code: 'relay_held_elsewhere' })))(unprovenNow()));   // r2638: in the minute nobody knows, said so
    let otherSaid = 0;
    const ownRunPid = () => { const pid = frpDaemonPid(); return pid ? ownOf(pid) : null; };
    /** ONE read of the pid file (its round: the home may be slow storage — status reads it once a call): the live relay client it
     *  names (any) and that same pid when it is this manager's run (own) */
    const heldNow = () => { const any = frpDaemonPid(); return { any, own: any ? ownOf(any) : null }; };
    const ownOf = (pid) => {
      const p = h.peek();
      if (ownRunOf(p.frpcRun, pid, verdictOf, { by: dataFolder(), sameBy, startNowOf: startOf })) return pid;
      if (otherSaid !== pid) {
        otherSaid = pid;
        if (unprovenRunOf(p.frpcRun, pid, verdictOf, { by: dataFolder(), sameBy, wanted: p.desiredUp === true, startNowOf: startOf })) console.log(`[plugins] frp: the relay client (pid ${pid}) looks like this instance's run, but its run record holds no birth that names it now (B-0bd4 U2) — this instance leaves it alone (no judgement, no restart, no signal)`);
        else console.log(`[plugins] frp: another instance holds this home's relay folder — its relay client (pid ${pid}) is not this instance's run; this instance leaves it alone (no judgement, no restart, no signal)`);
      }
      return null;
    };
    const frpDaemonPid = () => {
      try {
        const pid = Number(fs.readFileSync(frpPidFile(), 'utf-8').trim());
        if (pid && pidAlive(pid) && pidCmdline(pid).includes('frpc')) return pid;
      } catch { }
      return null;
    };
    // lane vault-e2e-password-fix-r2: the TOKEN never lands in frpc.toml — the file names an environment variable (frp's
    // `{{ .Envs.X }}` config template) and start() hands the value to the frpc child's env (memory only)
    const FRP_TOKEN_ENV = RT.KNOCK_ENV;
    const frpWriteConf = (cfg = frpCfg(), knock = !!cfg.token) => {
      const pw = frpAdminPw();
      fs.mkdirSync(frpProxiesDir(), { recursive: true, mode: 0o700 });
      const toml = [
        `serverAddr = "${cfg.serverAddr}"`,
        `serverPort = ${cfg.serverPort}`,
        ...RT.frpcLines(cfg.ident),   // user = "<instance id>" + metadatas.token = frp's env template, never the value (lane relay-token-per-instance)
        `auth.method = "token"`,
        ...(knock ? [`auth.token = "{{ .Envs.${FRP_TOKEN_ENV} }}"`] : []),   // the knock — none once the relay no longer asks
        `webServer.addr = "127.0.0.1"`,
        `webServer.port = ${FRP_ADMIN_PORT}`,
        `webServer.user = "vibespace"`,
        `webServer.password = "${pw}"`,
        // keep retrying instead of exiting when the relay is unreachable at
        // start — frp's default (exit on first failed login) left the
        // default-ON plugin permanently down after a boot-time relay blip
        `loginFailExit = false`,
        `log.to = "${path.join(frpDir(), 'frpc.log')}"`,
        `log.level = "info"`,
        `log.maxDays = 3`,
        // proxy files (one per published port) are hot-added via `frpc reload`
        `includes = ["${frpProxiesDir()}/*.toml"]`,
      ].join('\n') + '\n';
      replaceShredding(frpConf(), toml);   // 0600, atomic — and an older file's bytes (the token in the clear) overwritten
      return cfg;
    };
    /** lane vault-e2e-password-fix-r2: a frpc.toml an OLDER build wrote holds the token in the clear. Once the token can be
     *  read (not LOCKED), the file is rewritten (the template; the old bytes overwritten) and a frpc running on it restarted
     *  onto the env road — at the boot replay and at every open of the vault. → whether it scrubbed one. */
    const frpScrubConf = () => {
      if (restarting || swapping) return false;   // r19363: the start behind the stop writes it anew, and asks first which relay the last client had
      let text = '';
      try { text = fs.readFileSync(frpConf(), 'utf-8'); } catch { return false; }
      if (!/^auth\.token = "(?!\{\{)/m.test(text)) return false;
      if (frpCfg().vaultLocked || !frpConfigured()) return false;   // the token cannot be read now: the next open scrubs it
      if (frpDaemonPid() && !ownRunPid()) return false;   // B-1217: another instance's run holds the folder — its config is left alone
      const running = !!frpDaemonPid(), c = frpCfg();
      if (running && relayIn(text) !== `${c.serverAddr}:${c.serverPort}`) { restartSoon({}, 'its config held the token, and its relay changed'); return true; }   // r19363: the start writes the file anew, behind the question
      if (running) { try { verbs.stop(); } catch { } }
      frpWriteConf();
      if (running) { try { verbs.start(); } catch (e) { console.warn('[plugins] frp: the relay did not restart after its config was scrubbed:', e.message); } }
      console.log('[plugins] frp: frpc.toml no longer holds the relay token (the frpc child\'s env does)');
      return true;
    };
    // frpc admin API (localhost only) — reload picks up new proxy files, status
    // reports each proxy's run state (so we can detect a taken remotePort).
    const frpAdmin = async (pathname, method = 'GET') => {
      const pw = frpAdminPw();
      const auth = 'Basic ' + Buffer.from('vibespace:' + pw).toString('base64');
      const res = await fetch(`http://127.0.0.1:${FRP_ADMIN_PORT}${pathname}`, { method, headers: { Authorization: auth }, signal: AbortSignal.timeout(6000) });
      if (!res.ok) throw new Error('frpc admin ' + res.status);
      const t = await res.text();
      try { return JSON.parse(t); } catch { return t; }
    };
    const frpReload = async () => frpAdmin('/api/reload', 'GET');
    const frpProxyStatus = async (kind = 'tcp') => {
      const s = await frpAdmin('/api/status', 'GET');
      return (s && s[kind]) || [];
    };
    /** the newest login event the RUNNING frpc wrote (its frpc.log since this start, ≤ 16 KB) → RT.loginOf's answer */
    const loginState = () => {
      let fd = null;
      try {
        fd = fs.openSync(path.join(frpDir(), 'frpc.log'), 'r');
        const size = fs.fstatSync(fd).size, from = Math.max(Number(h.peek().frpcLogFrom) || 0, size - 16384);
        if (from >= size) return null;
        const b = Buffer.alloc(size - from);
        // r7308 (主开发 r7297 / r7308 / r7322, lane card-door-in-chat — THE SHORT-READ LAW): read to the length asked at its start;
        // short ⇒ «not read» (null, its error answer): never an older login line taken for the newest (a trial stamped, frpc restarted)
        let got = 0;
        while (got < b.length) { const k = fs.readSync(fd, b, got, b.length - got, from + got); if (!(k > 0)) break; got += k; }
        if (got < b.length) return null;
        return RT.loginOf(b.toString('utf8'));
      } catch { return null; } finally { if (fd !== null) try { fs.closeSync(fd); } catch { } }
    };
    const logSize = () => { try { return fs.statSync(path.join(frpDir(), 'frpc.log')).size; } catch { return 0; } };
    const forYou = () => { try { return h.opts && typeof h.opts.forYou === 'function' ? h.opts.forYou() : null; } catch { return null; } };
    /** THE PLUGIN'S ONE For-you door (origin plugin · frp — never a token): a name the relay refused, the dropped login, the
     *  shared token's retirement. `itemKey` = one item whatever its words say (the dropped login's count moves); `open` = the
     *  click goes to Plugins › Public URLs. → the item, or null (no store wired: the caller's journal line says it) */
    const fileItem = (a, { itemKey = null, open = null, openCap = null } = {}) => {
      const ut = forYou();
      if (!ut || typeof ut.add !== 'function') return null;
      try { return ut.add('frp', { origin: 'plugin', plugin: 'frp', kind: 'notice', urgency: 'high', by: 'agent', sessionName: 'Public URLs (frp)', text: a.text, detail: a.detail, i18n: a.i18n, ...(itemKey ? { itemKey } : {}), ...(open ? { open } : {}), ...(openCap ? { openCap } : {}) }); } catch (e) { console.warn('[plugins] frp: a For-you item was not filed:', e.message); return null; }
    };
    const PUBLIC_URLS_DOOR = { kind: 'plugin-settings', plugin: 'frp' };
    /** a public name the relay refused (name_in_use / name_not_yours) ⇒ ONE For-you item per name — never the token */
    const relayAlert = (ref, name) => {
      const a = RT.alertOf(ref, { name });
      if (!a) return;
      if (!fileItem(a)) console.warn(`[plugins] frp: the relay refused its public name (${ref.code}) — no For-you item was filed, so only this journal says so`);
    };
    /** THE KNOCK'S RETIREMENT (design q-051 §3 ②, RETIRE_ID): once a proxy RAN on a frpc started WITHOUT the shared token —
     *  both facts of ONE run (`relayKnocklessRun`, lane frp-token-proof; a login is no proof) — the relay no longer asks and
     *  the shared token leaves this instance: the vault's `frp:token` entry dropped (at the next unlock when LOCKED now), a
     *  plaintext override too — and SAID (one For-you item naming the entry and why: a drop is never silent). The cluster's
     *  env token is the cluster's (it is simply no longer sent). */
    const retireLegacy = () => {
      const p = h.peek();
      if (!knocklessProven(p) || !p.relayPublishedAt || p.legacyRetired) return false;
      const c = p.config || {};
      if (c.tokenSealed) {
        const v = vaultOf();
        if (!v || v.state() !== 'unlocked') return false;   // the vault's open hook (sealSecrets) retries
        const r = v.secretDrop(FRP_ENTRY);
        if (!r.ok) { console.warn(`[plugins] frp: the shared relay token was not dropped from the vault (${r.code}) — the next unlock retries`); return false; }
      }
      const w = h.rec();
      const held = c.tokenSealed ? FRP_ENTRY : c.token ? 'plugins.json' : null;   // what this instance held (the cluster's env token: nothing to drop)
      if (w.config) { delete w.config.token; delete w.config.tokenSealed; if (!Object.keys(w.config).length) delete w.config; }
      w.legacyRetired = { id: RETIRE_ID, at: Date.now(), run: p.relayKnocklessRun };
      h.save(); h.notify();
      console.log(`[plugins] frp: the shared relay token left this instance (${RETIRE_ID}) — a proxy ran without it (frpc run ${p.relayKnocklessRun}); it logs in with its own token only`);
      if (held) fileItem(RT.retiredAlertOf({ entry: held, at: p.relayKnocklessAt }), { open: PUBLIC_URLS_DOOR });
      return true;
    };
    /** THE RUN'S LOG (lane frp-token-proof): frpc.log read FORWARD from where this run began (`frpcLogFrom`), new bytes only
     *  (≤ SCAN_MAX a pass — the counts are then «at least»), read by RT.runOf: logins, proxies started, and the logins since the
     *  relay last answered a NewProxy (their times on the hub's clock — the file's mtime dates the newest line) */
    const SCAN_MAX = 1 << 20;
    let scan = null;
    const runScan = () => {
      const p = h.peek(), rid = runIdOf(p.frpcRun) || `log@${Number(p.frpcLogFrom) || 0}`;
      if (!scan || scan.run !== rid) scan = { run: rid, offset: Number(p.frpcLogFrom) || 0, rest: '', logins: 0, proxies: 0, unanswered: 0, since: null, recent: [], answeredAt: null };
      let fd = null;
      try {
        fd = fs.openSync(path.join(frpDir(), 'frpc.log'), 'r');
        const st = fs.fstatSync(fd), size = st.size;
        if (size < scan.offset) { scan.offset = 0; scan.rest = ''; }   // rotated / truncated: the new file from its start
        if (size - scan.offset > SCAN_MAX) { scan.offset = size - SCAN_MAX; scan.rest = ''; }
        if (size > scan.offset) {
          const b = Buffer.alloc(size - scan.offset);
          // r7308: the cursor moves by the bytes READ (never to the size): a short count leaves the unread lines for the next scan, a
          // zero count moves nothing — never a login or a proxy start skipped for good
          let got = 0;
          while (got < b.length) { const k = fs.readSync(fd, b, got, b.length - got, scan.offset + got); if (!(k > 0)) break; got += k; }
          scan.offset += got;
          const text = scan.rest + b.toString('utf8', 0, got), cut = text.lastIndexOf('\n');
          scan.rest = cut < 0 ? text : text.slice(cut + 1);
          if (cut >= 0) Object.assign(scan, RT.runOf(text.slice(0, cut), scan, { at: Math.round(st.mtimeMs) }));   // the log's clock mapped onto the hub's
        }
      } catch { } finally { if (fd !== null) try { fs.closeSync(fd); } catch { } }
      return scan;
    };
    /** a proxy started in THIS run (the hub saw one run, or frpc's log says one started) — the unlock's restart reads it */
    const ranThisRun = () => { const p = h.peek(), rid = runIdOf(p.frpcRun); return !!(rid && p.frpcProxyRun === rid) || runScan().proxies > 0; };
    /** THE UNLOCK PUTS THE TOKEN BACK (rule ②) only on a run the LOCK started without it (lane frp-token-proof r2 — never a
     *  TRIAL: the relay refused the token there, and sending it again keeps the relay down until the next trial ≤ 10 min
     *  later); a record an older build wrote (no `frpcKnockless`) counts as the lock's unless a trial began that run */
    const lockStarted = (p) => (p.frpcKnockless ? p.frpcKnockless === 'locked'
      : !(p.knockTrialAt && p.frpcRun && p.frpcRun.at >= p.knockTrialAt && p.frpcRun.at - p.knockTrialAt < 60e3));
    // r3b: ONE predicate for the status, the card and the unlock — and it needs a shared token HELD (sealed in the vault, even
    // while LOCKED; the plaintext override; the cluster's): production's retired hub holds none, so nothing restarts there
    const restartsAtUnlock = (p) => {
      if (!(p.frpcKnock === false && lockStarted(p) && !knocklessProven(p) && !p.relayUpgradedAt && !ranThisRun())) return false;
      const s = tokenState();
      return !!s.token || !!s.locked;
    };
    /** THE DROPPED LOGIN (lane frp-token-proof; r2 — a RATE and an OUTCOME, never a count): the running frpc started WITHOUT
     *  the shared token, a publish in this run tried ONE NewProxy that the relay never answered (`relayTry` {run, at} — the
     *  episode's first; publish() always tries before it refuses), and frpc keeps logging in (RT.droppedOf: DROP_LOGINS
     *  logins within DROP_WINDOW since the relay last answered, the newest ≤ DROP_QUIET ago) ⇒ `dropped` = { run, logins,
     *  since, why } — read by publish (after its one try: never «is the domain / DNS set up?», never a 10-port walk), the
     *  card and the status. ONE For-you item per EPISODE (its count refreshed ≤ every 10 min while it is open); the episode
     *  — and its item — END by ANY road: a NewProxy answered (a proxy ran or was refused), the token came back (a run that
     *  sends it), frpc stopped redialling for DROP_QUIET (the relay changed), a new run, the relay stopped. */
    let dropped = null;
    const droppedWhy = (p) => {
      const k = p.frpcKnockless;
      if (k === 'locked' || k === 'none') return k;
      if (k) return 'off';
      const c = frpCfg();   // a record an older build wrote: why it sends no token is read off what this instance holds NOW
      return c.knockLocked ? 'locked' : c.token || c.knockOff ? 'off' : 'none';
    };
    /** not dropped (now): the item said for it is done — the card and the tray agree; `forget` = the episode is OVER (its try
     *  forgotten too: a later healthy reconnect is never judged against an old try) */
    const endDrop = ({ forget = true } = {}) => {
      dropped = null;
      const p = h.peek();
      if (!p.relayDropSaid && !(forget && p.relayTry)) return;
      const said = p.relayDropSaid, w = h.rec();
      delete w.relayDropSaid;
      if (forget) delete w.relayTry;
      h.save();
      if (said && said.itemId) {
        const close = () => { try { const it = forYou().get(said.itemId); if (it && it.status === 'open') forYou().setStatus(said.itemId, 'done', 'frp'); } catch { /* the owner cleared it */ } };
        // B-44f3: For you held unread (a hub start's first window) — the close runs at its read, never lost to a refused write
        let ut = null; try { ut = forYou(); } catch { ut = null; }
        if (ut && typeof ut.isHeldUnread === 'function' && ut.isHeldUnread() && typeof ut.whenRead === 'function') ut.whenRead(close, "the relay's notice"); else close();
      }
    };
    /** r13964 (row B-81ac): THIS INSTANCE's RELAY CLIENT IT CANNOT PROVE ITS OWN WHILE A FORWARD WANTS A PUBLIC ADDRESS ⇒ ONE For-you
     *  item (the hub's own alert, B-a824's laws: filed with `openCap`, never refused by the limit meant for an agent that loops; not filed
     *  is never «told» — the next judge files it; For you held unread: filed at its read), standing across passes and forwards, never
     *  again for the same client (`relayUnprovenSaid` {pid}), and GONE BY ITSELF when the cause is over: a take-over or the client's end
     *  (no unproven client now), or no publish asked for WANT_MS (no forward wants an address). THE VAULT LOCKED judges nothing: a publish
     *  is refused `vault_locked` before this cause is reached, the vault's own notice speaks, and this one is neither filed nor ended
     *  until the vault is open. Nothing is adopted, judged, restarted or signalled (the kill law, r6855 / r7640). */
    // r13967 (4): WANT_MS = three times the heal sweep's pace a forward (src/port-forward.js HEAL_RETRY_MS, 5 min), pinned by a leg: while a
    // forward still wants its address the sweep asks well inside it, so the notice never closes and refiles between two asks. When the
    // sweep has nothing left to ask (no forward wants an address, or every one is published), no publish comes, and the notice closes
    // by itself WANT_MS after the last ask — the cause is over; a forward that wants an address later meets it anew (a new notice).
    const UNPROVEN_KEY = 'relay-run-unproven', UNPROVEN_OPEN_CAP = 500, WANT_MS = 15 * 60e3;
    let unprovenAskAt = 0, unprovenTick = null, unprovenWaiting = false;
    const unprovenTicking = (on) => { if (on && !unprovenTick) { unprovenTick = setInterval(() => judgeAttended(), 60e3); unprovenTick.unref?.(); } else if (!on && unprovenTick) { clearInterval(unprovenTick); unprovenTick = null; } };
    const closeUnproven = () => {
      const said = h.peek().relayUnprovenSaid;
      if (!said) return;
      const w = h.rec(); delete w.relayUnprovenSaid; h.save();
      if (!said.itemId) return;
      const close = () => { try { const it = forYou().get(said.itemId); if (it && it.status === 'open') forYou().setStatus(said.itemId, 'done', 'frp'); } catch { /* the owner cleared it */ } };
      let ut = null; try { ut = forYou(); } catch { ut = null; }
      if (ut && typeof ut.isHeldUnread === 'function' && ut.isHeldUnread() && typeof ut.whenRead === 'function') ut.whenRead(close, "the relay's unproven notice"); else close();
      console.log('[plugins] frp: the relay client this instance could not prove its own is no longer in the way — its notice is resolved');
    };
    const judgeUnproven = () => {
      // judged when the vault is open (the vault's own notice speaks meanwhile). r14022: a LOCKED minute is no minute a forward could ask
      // (its publish is refused by the vault first), so a standing notice's bound counts from the open — never closed at the open to be
      // filed again at the sweep's next ask (a flap across every start: the vault locks after each)
      if (frpCfg().vaultLocked) { if (unprovenAskAt > 0 && h.peek().relayUnprovenSaid) unprovenAskAt = Date.now(); return; }
      // r14027 V3: NOT READ IS NEVER «UNPROVEN» — the record's run whose birth is not read now (no process folder; its listing not back)
      // judges nothing this minute: the hub's OWN client is never taken for one it cannot prove (a notice closed, one filed about itself)
      { const r = ownRunNow(); if (r && verdictOf(r.pid, r.start, r.boot) === 'unknown') return; }
      { const run = h.peek().frpcRun, p0 = frpDaemonPid(); if (p0 && run && run.pid === p0 && typeof run.start === 'number' && startOf(p0) == null) return; }   // an older build's start, not read now
      const pid = unprovenNow(), wants = unprovenAskAt > 0 && Date.now() - unprovenAskAt < WANT_MS, said = h.peek().relayUnprovenSaid || null;
      if (!pid || !wants) { closeUnproven(); if (!wants) unprovenTicking(false); return; }
      unprovenTicking(true);
      if (said && said.pid === pid) return;   // standing: said once for this client
      if (said) closeUnproven();   // another unproven client now: its own notice
      let ut = null; try { ut = forYou(); } catch { ut = null; }
      if (ut && typeof ut.isHeldUnread === 'function' && ut.isHeldUnread() && typeof ut.whenRead === 'function') { if (!unprovenWaiting) { unprovenWaiting = true; ut.whenRead(() => { unprovenWaiting = false; judgeAttended(); }, "the relay's unproven notice"); } return; }   // r14027 V5: ONE waiter while held
      const st = startOf(pid), since = (() => { try { return require('../proc-identity.js').wallStartOf(st); } catch { return null; } })();
      const a = RT.unprovenAlertOf({ pid, since });
      const item = fileItem(a, { itemKey: UNPROVEN_KEY, open: PUBLIC_URLS_DOOR, openCap: UNPROVEN_OPEN_CAP });
      if (!item) return;   // NOT FILED IS NEVER TOLD: no memory written, the next judge (a minute, or the next refused publish) files it
      const w = h.rec(); w.relayUnprovenSaid = { pid, itemId: item.id, at: Date.now() }; h.save();
      console.warn(`[plugins] frp: ${a.message} (one For-you item, while it stands)`);
    };
    /** a publish refused because this home's relay client is one this instance cannot prove its own: a forward wants an address */
    const noteUnprovenAsk = () => { unprovenAskAt = Date.now(); judgeAttended(); };
    /** r14027 V3: every judge (an ask, the minute look, the start, For you's read) attends the read of its own run FIRST — one off-loop
     *  read, a fresh one serves at once — so the verdict it judges by is one read now, never «not read» */
    function judgeAttended() { Promise.resolve().then(() => attendRead()).then(() => judgeUnproven(), () => judgeUnproven()).catch((e) => console.warn('[plugins] frp: the unproven notice was not judged:', e && e.message)); }
    /** a publish's ONE NewProxy went unanswered (neither started nor refused) — the episode's first try in this run is kept */
    const noteTry = (at) => {
      const p = h.peek(), run = runIdOf(p.frpcRun) || runScan().run;
      if (p.frpcKnock !== false || (p.relayTry && p.relayTry.run === run)) return;   // a frpc that sends the token is not judged
      const w = h.rec(); w.relayTry = { run, at }; h.save();
    };
    const noteRun = () => {
      const p = h.peek(), sc = runScan(), now = Date.now();
      const run = runIdOf(p.frpcRun) || sc.run;
      const t = p.relayTry && p.relayTry.run === run ? p.relayTry.at : null;
      const newest = sc.recent.length ? sc.recent[sc.recent.length - 1] : null;
      const over = t === null || (Number.isFinite(sc.answeredAt) && sc.answeredAt >= t) || (now - t > RT.DROP_QUIET && !(Number.isFinite(newest) && now - newest <= RT.DROP_QUIET));
      if (!frpDaemonPid() || over || !RT.droppedOf(sc, { knock: p.frpcKnock !== false, triedAt: t, now })) {
        endDrop({ forget: over || !frpDaemonPid() || p.frpcKnock !== false });
        return null;
      }
      dropped = { run, logins: sc.unanswered, since: Number.isFinite(sc.since) ? sc.since : (p.frpcRun && p.frpcRun.at) || null, why: droppedWhy(p) };
      const said = p.relayDropSaid || {};
      const due = said.run !== run || (said.itemId && Date.now() - (said.at || 0) >= 600e3 && (() => { try { const it = forYou().get(said.itemId); return !!it && it.status === 'open'; } catch { return false; } })());
      if (due) {
        const a = RT.droppedAlertOf({ logins: dropped.logins, since: dropped.since, why: dropped.why });
        const item = fileItem(a, { itemKey: 'relay-login-dropped', open: PUBLIC_URLS_DOOR });
        if (said.run !== run) console.warn(`[plugins] frp: ${a.message}${item ? ' (one For-you item)' : ''}`);
        const w = h.rec(); w.relayDropSaid = { run, at: Date.now(), itemId: item ? item.id : null }; h.save();
      }
      return dropped;
    };
    const droppedError = () => Object.assign(new Error(RT.droppedAlertOf({ logins: dropped.logins, since: dropped.since, why: dropped.why }).message), { code: 'relay_login_dropped' });
    /** what the running frpc's log says, acted on (once a minute and before a publish): the relay refusing the knock while this
     *  instance holds its own token ⇒ ONE restart without it (≤ 1 per 10 min); the dropped login ⇒ its named state. A login
     *  never records the relay as no longer asking (lane frp-token-proof — only a proxy that ran does: relayPublished). */
    const observe = () => {
      const p = h.peek();
      if (!ownRunPid() || !['instance', 'cluster'].includes(p.frpcIdentity)) { endDrop(); return null; }   // B-1217: only its OWN run's log is judged
      const ls = loginState();
      if (ls && !ls.ok && ls.code === 'knock_refused' && p.frpcKnock === true && !(Date.now() - (p.knockTrialAt || 0) < 600e3)) {
        const w = h.rec(); w.knockTrialAt = Date.now(); h.save();
        console.log('[plugins] frp: the relay refused the shared token — restarting frpc with this instance\'s own token only');
        restartSoon({ knock: false }, 'without the shared token');
        return ls;
      }
      noteRun();
      return ls;
    };
    /** a restart that waits for the old frpc to leave (its admin port) — never blocking the loop */
    let restarting = null;
    const restartSoon = (opts = {}, why = 'a relay change') => {
      if (restarting) return restarting;
      if (frpDaemonPid() && !ownRunPid()) { heldRestart(opts, why); return Promise.resolve(); }   // B-1217: another instance's run is never restarted from here; r2638: one whose owner is not yet known — held
      const pid = frpDaemonPid();
      try { verbs.stop(); } catch { }
      restarting = Promise.resolve().then(async () => {   // (a turn later: `restarting` stands when leaveOut looks at it)
        for (let i = 0; pid && i < 60 && pidAlive(pid) && pidCmdline(pid).includes('frpc'); i++) await new Promise((r) => setTimeout(r, 50));
        await leaveOut();
        verbs.start(opts);
      }).catch((e) => console.warn(`[plugins] frp: the relay did not restart (${why}):`, e.message)).finally(() => { restarting = null; });
      return restarting;
    };
    let watch = null;
    const watchLogin = (on) => {
      if (watch) { clearInterval(watch); watch = null; }
      if (on) { watch = setInterval(() => { try { observe(); } catch { } }, 60e3); watch.unref?.(); }
    };
    /** a proxy RAN: the identity it ran under is recorded, its subdomain kept for the card — and, on a frpc started WITHOUT
     *  the shared token, THE PROOF stamped with that frpc's run (lane frp-token-proof: the running pid is the run's own) */
    const relayPublished = (sub) => {
      const p = h.peek();
      if (!['instance', 'cluster'].includes(p.frpcIdentity)) return;
      const w = h.rec(), rid = runIdOf(w.frpcRun), thisRun = !!rid && w.frpcRun.pid === ownRunPid();   // its round: its own run (pid and start), never a pid alone
      let dirty = false;
      if (!w.relayPublishedAt) { w.relayPublishedAt = Date.now(); dirty = true; }
      if (thisRun && w.frpcProxyRun !== rid) { w.frpcProxyRun = rid; dirty = true; }
      if (thisRun && w.frpcKnock === false && !knocklessProven(w)) { w.relayKnocklessAt = Date.now(); w.relayKnocklessRun = rid; dirty = true; console.log(`[plugins] frp: a proxy ran on a frpc started without the shared token (run ${rid}) — the relay no longer asks for it`); }
      if (dirty) h.save();
      endDrop();   // the episode ends: a proxy ran
      if (sub && p.frpcIdentity === 'instance') { const r = relayRead().rec; if (r && r.token && !r.subdomains.includes(sub)) { try { relayWrite(RT.withSub(r, sub)); } catch (e) { console.warn('[plugins] frp: the relay record kept no subdomain:', e.message); } } }
      retireLegacy();
    };
    /** the relay a config names, «address:port»: frpc.toml is written by a start alone, so it names the one its client was started with */
    const relayIn = (text) => { const a = /^serverAddr = "([^"\n]*)"$/m.exec(text), p = /^serverPort = (\d+)$/m.exec(text); return a && p ? `${a[1]}:${p[1]}` : null; };
    /** does the next start go to another relay than the last client's? A config that cannot be read says nothing: yes, so that the question is asked */
    const elsewhere = async () => { let was = null; try { was = relayIn(await fs.promises.readFile(frpConf(), 'utf8')); } catch { } const c = frpCfg(); return was !== `${c.serverAddr}:${c.serverPort}`; };   // (the settings last: they may have moved while the file was read)
    /** 主开发 r19339: NO SIGN-IN, NO PUBLIC ADDRESS. A client that starts where none ran serves every file of this folder again, VibeSpace's own too, though nobody published it. So the files that put VibeSpace itself up
     *  go first while no sign-in is on (`opts.ownAddressOff`, the hub's: its port and the names that stand for it; null: a sign-in is on). Told by the port a file leads to, whoever wrote it; by its name only where it is
     *  not another hub's. A publish writes them anew. One that cannot be removed: the client is not started. A RESTART of a client that ran does not ask, but where it goes to another relay (r19363): what stands is taken down only by a person */
    const leaveOut = async () => {
      // (between the end and the start of a restart none runs. Onto the same relay what stood still stands; onto ANOTHER one it went with the old, and what would come up there is an address nobody published: 主开发 r19363)
      if (restarting || swapping ? !(await elsewhere()) : frpDaemonPid()) return;
      const off = h.opts && typeof h.opts.ownAddressOff === 'function' ? h.opts.ownAddressOff() : null;   // asked last: the hub notes that its address is left out (`waits`)
      if (!off) return;
      try { await leftOut(off); } catch (e) { throw Object.assign(new Error(`VibeSpace's own public address could not be left out of the relay client's start (${(e && e.code) || 'an error'}), and no sign-in is on: the client was not started`), { code: 'relay_own_address' }); }
    };
    const leftOut = async (off) => {
      const dir = frpProxiesDir(), hub = await hubIdNow(); let left = 0;
      let names = []; try { names = (await fs.promises.readdir(dir)).filter((n) => n.endsWith('.toml')); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; }
      for (const n of names) {
        let text = ''; try { text = await fs.promises.readFile(path.join(dir, n), 'utf8'); } catch (e) { if (e && e.code === 'ENOENT') continue; throw e; }
        const m = OWNER_RE.exec(text), at = /^localPort = (\d+)$/m.exec(text);
        if (!(at && Number(at[1]) === off.port) && !(off.names.includes(n.slice(0, -5)) && (!m || (hub && m[1] === hub)))) continue;
        if (!h.opts.ownAddressOff()) break;   // a sign-in came on meanwhile: a file may be its publish's
        try { await fs.promises.unlink(path.join(dir, n)); left++; } catch (e) { if (!e || e.code !== 'ENOENT') throw e; }   // (gone already: another start asked in the same moment)
      }
      if (left) console.log(`[plugins] frp: VibeSpace's own public address is left out of this start (${left} file(s)): no sign-in is on`);
    };
    let swapping = false;   // a settings change has ended the client and starts it again in a moment
    const restartIfRunning = (why) => { if (frpDaemonPid()) restartSoon({}, why); };
    /** the boot replay / an unlock: an instance configured the shared way mints its own identity, and a frpc an OLDER build
     *  started (it survives a hub upgrade, detached) — or one started before the identity — is restarted onto it, once */
    const relayAdopt = () => {
      if (!frpEffectiveEnabled()) return false;
      let cfg = frpCfg();
      if (cfg.ident.kind === 'none' && cfg.token && cfg.serverAddr && relayRead().state === 'none') { mintRecord(); cfg = frpCfg(); }
      if (frpDaemonPid() && cfg.ident.token && h.peek().frpcIdentity !== cfg.ident.kind) { restartSoon({}, 'onto its own relay token'); return true; }
      return false;
    };
    /** the Relay card's doors (config({ relay: op })): mint · rotate · revoke · upgraded (stop knocking) · knock (again) */
    const relayOp = (op) => {
      const ident = identity();
      if (ident.kind === 'cluster' || ident.kind === 'cluster-unnamed') throw Object.assign(new Error(`this instance logs in to the relay with its cluster's token (${RT.CLUSTER_TOKEN_ENV}) — its identity is the cluster's, nothing to ${op} here`), { code: 'relay_cluster' });
      const r = relayRead();
      if (['mint', 'rotate', 'revoke'].includes(op)) {
        if (!relayFile()) throw new Error('this plugin was built without a data dir — no relay identity');
        if (r.state === 'unreadable') throw Object.assign(new Error(`data/${RT.FILE} is unreadable — move it aside first (a new one would lose this instance's id and its public names)`), { code: 'relay_unreadable' });
      }
      const now = Date.now();
      if (op === 'mint' || op === 'rotate') {
        if (op === 'mint' && r.rec && r.rec.token) return;
        if (op === 'rotate' && !r.rec) throw Object.assign(new Error('this instance has no relay identity yet — mint one first'), { code: 'relay_none' });
        if (r.rec) relayWrite(RT.rotate(r.rec, { randomBytes: crypto.randomBytes, now })); else mintRecord();
        console.log(`[plugins] frp: relay token ${r.rec ? 'rotated' : 'minted'} — the old one is no longer used`);
        restartIfRunning();
      } else if (op === 'revoke') {
        if (!r.rec || !r.rec.token) throw Object.assign(new Error('there is no relay token to revoke'), { code: 'relay_none' });
        relayWrite(RT.revoke(r.rec, { now }));
        console.log(`[plugins] frp: relay token of ${r.rec.instanceId} revoked — the relay admin runs \`relay-admin revoke ${r.rec.instanceId}\``);
        try { verbs.stop(); } catch { }
      } else if (op === 'upgraded') {
        if (!ident.token) throw Object.assign(new Error('this instance has no relay token of its own yet — the shared one is its only key'), { code: 'relay_none' });
        const w = h.rec(); w.relayUpgradedAt = now; h.save();
        restartIfRunning();
      } else if (op === 'knock') {
        const p = h.peek();
        if (p.legacyRetired) throw Object.assign(new Error('the shared relay token already left this instance — set it again in the relay settings to knock with it'), { code: 'relay_retired' });
        const w = h.rec(); delete w.relayUpgradedAt; delete w.relayKnocklessAt; delete w.relayKnocklessRun; h.save();
        restartIfRunning();
      } else throw Object.assign(new Error(`unknown relay op ${String(op).slice(0, 20)} (mint / rotate / revoke / upgraded / knock)`), { code: 'bad_op' });
    };
    /** the Relay card's facts — never the token (the registration line carries its sha256 only) */
    const relayStatus = (c, own) => {
      const r = relayRead(), rec = r.rec, ident = c.ident, p = h.peek(), running = own !== undefined ? !!own : !!ownRunPid();   // B-1217: its own run's login and run
      const lines = !rec ? [] : rec.revokedAt ? [RT.registrationLine(rec, sha256, 'revoke')] : [RT.registrationLine(rec, sha256, 'add'), ...(rec.rotatedAt ? [RT.registrationLine(rec, sha256, 'rotate')] : [])];
      return {
        kind: ident.kind, file: r.state, user: ident.user || null, instanceId: rec ? rec.instanceId : null, label: rec ? rec.label : null,
        prefixes: ident.prefixes, subdomains: rec ? rec.subdomains : [], mintedAt: rec ? rec.mintedAt : null, rotatedAt: rec ? rec.rotatedAt : null, revokedAt: rec ? rec.revokedAt : null,
        lines: ident.kind === 'instance' || ident.kind === 'revoked' ? lines.filter(Boolean) : [],
        login: running ? loginState() : null,
        knock: c.knockOff ? 'off' : c.knockLocked ? 'locked' : c.token ? 'on' : 'none',
        upgradedAt: p.relayUpgradedAt || (knocklessProven(p) ? p.relayKnocklessAt : null), publishedAt: p.relayPublishedAt || null, retired: p.legacyRetired || null,
        // lane frp-token-proof: the running frpc's run — what its log counts; the dropped login by name; a frpc the lock started
        // without the shared token says its restart at the unlock is EXPECTED (the unlock takes it unless a proxy ran — never a trial)
        // r3b: `answered` = the relay answered a NewProxy in this run (only that earns «the relay knows it» on the card — a login
        // never does); `minute` = the logins of the last 60 s since its last answer (the card's neutral words before a try)
        run: running ? (() => { const sc = runScan(), now = Date.now(); return { at: (p.frpcRun && p.frpcRun.at) || null, knock: p.frpcKnock !== false, logins: sc.logins, proxies: sc.proxies, answered: sc.proxies > 0 || Number.isFinite(sc.answeredAt), minute: sc.recent.filter((x) => Number.isFinite(x) && now - x <= 60e3).length }; })() : null,
        dropped: running && dropped ? { logins: dropped.logins, since: dropped.since, why: dropped.why } : null,
        restartAtUnlock: !!(running && restartsAtUnlock(p)),   // r2: the same predicate the unlock acts on (never a trial)
      };
    };

    /** The install itself (its verb runs ONE at a time): the pinned release, PROVEN by its sum (frp-pin.js), landed by the ONE road of
     *  program-land.js. An operator's own version comes with its own sum beside it, or not at all. */
    const installing = async () => {
      const pin = PIN.wanted({ platform: process.platform, arch: process.arch, version: process.env.VIBESPACE_FRP_VERSION, sum: process.env.VIBESPACE_FRP_SHA256 });
      if (pin.refuse) throw refused(pin.refuse, 'frp', { version: pin.version, why: pin.why });
      const res = await fetch(`https://github.com/fatedier/frp/releases/download/v${pin.version}/${pin.file}`, { signal: AbortSignal.timeout(INSTALL_MS) });
      if (!res.ok) throw new Error('download failed: HTTP ' + res.status);
      const unpack = (tgz, into) => new Promise((resolve, reject) => execFile('tar', ['-xzf', tgz, '-C', into], { timeout: 120000 }, (err) => (err ? reject(new Error('could not unpack ' + pin.folder)) : resolve()))); // async, bounded (rank 13's census)
      await landPrograms({ name: 'frp', dir: frpDir(), body: res.body, archive: 'frp.tgz', folder: pin.folder, programs: ['frpc'], unpack, proof: { hash: 'sha256', holds: ({ hash }) => hash.toString('hex') === pin.sum } });
      h.rec().installedAt = Date.now();
      h.save();
      h.notify();
      return { installed: true, version: pin.version };
    };
    const inst = installer({ id: 'frp', dir: frpDir, run: installing, changed: () => h.notify(), older: /^frp(\.tgz|_[\w.+-]+_linux_[a-z0-9]+)$/, parts: 'proxies' });

    const verbs = {
      config(patch) {
        // the relay TOKEN (a secret, the Settings section's "Relay token" row asks for it): empty string ⇒ clear the
        // override → the cluster's. The address / port / subdomain host are settings rows; this old door still takes
        // them (an agent / a script) and writes them through the settings store. Restart if running to apply.
        const rec = h.rec();
        if (patch.token !== undefined) {
          const c = rec.config = rec.config || {};
          const s = String(patch.token).trim().slice(0, 200);
          // lane vault-e2e-password-fix-r2: the vault set up ⇒ the override is its entry (LOCKED ⇒ refused by name, nothing
          // written); not set up ⇒ plugins.json as before (the next setup / unlock seals it)
          const v = vaultOf();
          const st = v ? v.state() : (typeof h.sealedDir === 'function' && h.sealedDir() ? 'locked' : 'not_set_up');
          if (st === 'locked') throw lockedRefusal(VB.wait('relay-token'));
          if (st === 'unlocked') {
            const r = s ? v.secretPut(FRP_ENTRY, s) : v.secretDrop(FRP_ENTRY);
            if (!r.ok) throw Object.assign(new Error(`the relay token could not be sealed into the vault (${r.code})`), { code: r.code });
            delete c.token;
            if (s) c.tokenSealed = true; else delete c.tokenSealed;
          } else if (s) c.token = s; else { delete c.token; delete c.tokenSealed; }
          if (!Object.keys(c).length) delete rec.config;
          if (s) { delete rec.legacyRetired; delete rec.relayKnocklessAt; delete rec.relayKnocklessRun; delete rec.relayUpgradedAt; }   // lane relay-token-per-instance: a shared token set again is knocked with again
          h.save();
        }
        if (patch.relay !== undefined) relayOp(String(patch.relay));   // lane relay-token-per-instance: the Relay card's doors
        const w = {};
        for (const k of ['serverAddr', 'subDomainHost']) if (patch[k] !== undefined) w[k] = String(patch[k]).trim().slice(0, 200);
        if (patch.serverPort !== undefined) { const n = Number(patch.serverPort); w.serverPort = n > 0 && n < 65536 ? n : 0; }
        const landing = Object.keys(w).length ? h.writeSettings(w) : undefined;
        const answer = () => { verbs.applySettings(); h.notify(); return verbs.status().config; };
        return landing ? landing.then(answer) : answer();   // B-574d: once the address is on the disk
      },
      /** THE VAULT'S OPEN HOOK (lane vault-e2e-password-fix-r2 — after a setup and every unlock): a plaintext override in
       *  plugins.json moves into the vault entry; a relay the lock kept down replays now. → whether a token was sealed. */
      sealSecrets() {
        const v = vaultOf();
        if (!v || v.state() !== 'unlocked') return false;
        const rec = h.peek();
        const c = rec.config || {};
        let sealed = false;
        if (c.token) {
          const r = v.secretPut(FRP_ENTRY, c.token);
          if (!r.ok) { console.warn(`[plugins] frp: the relay token was not sealed into the vault (${r.code}) — it stays in plugins.json until the next unlock`); return false; }
          const w = h.rec().config;
          delete w.token; w.tokenSealed = true;
          h.save(); sealed = true;
        }
        // lane relay-token-per-instance: the knock's retirement waits for an unlock when the vault holds it; a frpc the LOCK
        // started without the knock (its own token only) gets it back now — lane frp-token-proof: unless a proxy RAN in this
        // run (a login proves nothing: frps 0.70.0 takes a vouched login and drops it); r2: never a TRIAL run (restartsAtUnlock)
        try { retireLegacy(); } catch (e) { console.warn('[plugins] frp: the shared relay token was not retired:', e.message); }
        const p = h.peek();
        if (ownRunPid() && restartsAtUnlock(p)) {   // r3b: the one predicate (unlocked now: the token is readable); B-1217: its own run
          restartSoon({}, 'with the shared token');
          return sealed;
        }
        if (ownUnknown() && restartsAtUnlock(p)) heldRestart({}, 'with the shared token');   // r2638: whose client it is not yet known — held (its read: never reads the shared log for another's client)
        try { verbs.bootReplay(); } catch { }
        return sealed;
      },
      /** a relay row changed (the settings store's write hook): a running relay restarts into it */
      applySettings() {
        if (ownRunPid()) { swapping = true; try { verbs.stop(); } catch { } setTimeout(async () => { try { await leaveOut(); verbs.start(); } catch (e) { if (e && e.code === 'relay_own_address') console.warn('[plugins] frp: the relay client was not started again after a settings change: no sign-in is on, and VibeSpace\'s own public address could not be left out (relay_own_address)'); } finally { swapping = false; } }, 800); }   // B-1217: its own run only
        else heldRestart({}, 'a settings change');   // r2638: its folder still being read — held, applied when the answer makes it its own
      },

      // The cluster injects the relay env + wants it default-ON, so frp replays
      // whenever effective-enabled + configured (no prior desiredUp needed — a
      // fresh pod has no state yet). It auto-installs frpc if missing.
      bootReplay() {
        booted = true;   // its reads: from now on a folder's answer that makes the run its own arms its watch (realSettled)
        inst.sweep();   // what a stop left in the folder (program-land.js): off the loop, whatever the relay does next
        // r14022 (主开发's find, row B-81ac): a notice STANDING from the last life is judged again — the start counts as ONE ask and the
        // minute look runs: no forward asking within WANT_MS (the addresses turned off, the forwards removed) closes it by itself; a cause
        // that still stands is met by the sweep well inside the bound (no flap)
        try { if (h.peek().relayUnprovenSaid) { unprovenAskAt = Date.now(); unprovenTicking(true); judgeAttended(); } } catch (e) { console.warn('[plugins] frp: the standing unproven notice was not judged at the start:', e && e.message); }
        if (restarting || swapping) return;   // a relay restart in flight starts it
        try { frpScrubConf(); } catch (e) { console.warn('[plugins] frp: the config scrub failed:', e.message); }
        try { if (relayAdopt()) return; } catch (e) { console.warn('[plugins] frp: the relay identity was not adopted:', e.message); }
        if (ownRunPid()) watchLogin(true);   // a frpc a previous life started: its login is watched again (B-1217: its own run only)
        if (!frpEffectiveEnabled() || !frpConfigured()) return;   // a LOCKED vault with a sealed override reads as unconfigured here — the unlock's sealSecrets replays it
        (async () => {
          try {
            if (!(await frpBinNow())) { console.log('[plugins] boot: installing frpc (relay default-on)'); await verbs.install(); }
            if (!frpDaemonPid()) { console.log('[plugins] boot replay: starting frp'); await leaveOut(); verbs.start(); }
          } catch (e) { if (!refusalOf(e)) console.warn('[plugins] boot replay frp failed:', e.message); }   // a refused download has said its one line (program-land.js `installer`)
        })();
      },

      // B-574d: ONE install a folder at a time (the hub's own start and a person's press can ask together); the archive's road to bin/ = program-land.js
      async install() { return inst.install(); },

      start({ knock: withKnock = true } = {}) {
        // B-1217: a live relay client in this home is the first fact — its own run is already up; ANOTHER run's is never doubled
        // and is refused BY NAME (its round, 主开发 r2175 (2)) — never a silent «running»; the card offers the person's own take-over
        { const hn = heldNow(); if (hn.any) { if (hn.own) return { running: true }; throw heldRefusal(); } }
        let cfg = frpCfg();
        if (cfg.vaultLocked) throw lockedRefusal(VB.wait('relay-start'));
        if (cfg.ident.kind === 'revoked') throw Object.assign(new Error(revokedWords), { code: 'relay_revoked' });   // fail closed: never the shared token in its place
        // the first start of a relay configured the shared way mints this instance's own identity (design q-051 §3)
        if (cfg.ident.kind === 'none' && cfg.token && cfg.serverAddr && relayRead().state === 'none') { mintRecord(); cfg = frpCfg(); }
        if (!frpConfigured()) throw new Error('the frp relay is not configured on this instance (set VIBESPACE_FRPS_ADDR/TOKEN)');
        const bin = frpBin();
        if (!bin) throw new Error('frpc not installed — run install first');
        const knock = withKnock ? cfg.token : '';
        frpWriteConf(cfg, !!knock);
        const logFrom = logSize();
        const logFd = fs.openSync(path.join(frpDir(), 'frpc.out'), 'a');
        // the tokens: the child's env only — BUILT, never the hub's inherited (an agent conversation's session tokens, the cluster's
        // shared token, cloud keys never reach frpc): the kept names + this instance's token + the knock (lane frp-spawn-env-allowlist)
        const env = RT.relayEnv(process.env, { token: cfg.ident.token || '', knock });
        const child = spawn(bin, ['-c', frpConf()], { detached: true, stdio: ['ignore', logFd, logFd], env });
        child.on('error', (e) => console.warn(`[plugins] frp: frpc could not be started: ${(e && e.code) || e}`));   // ckpt61 cure 2: the hub survives a start that fails (the road's own failure words owed: the next unit)
        try { fs.closeSync(logFd); } catch { }   // ALSO CURED (ckpt61 cure 3): the child holds its own copy — the hub's leaked one handle a start
        child.unref();
        fs.writeFileSync(frpPidFile(), String(child.pid));
        const rec = h.rec();
        rec.desiredUp = true;
        rec.frpcKnock = !!knock; rec.frpcIdentity = cfg.ident.token ? cfg.ident.kind : 'none'; rec.frpcLogFrom = logFrom;   // what THIS frpc logs in with
        // lane frp-token-proof: THIS run (the proof is stamped with it) and why it sends no knock — `locked` = the vault kept
        // the shared token closed: during the grace the relay drops such a frpc, so the unlock restarts it WITH the token
        // B-1217: its BIRTH and its data folder too — the pid alone may come back as another run. B-0bd4 U2 (I): the birth by the one
        // road (src/proc-identity.js: the start token and the boot; a start not read now said «unread» — never «ours» then)
        { const PIr = require('../proc-identity.js'), born = PIr.startTokenOf(child.pid); rec.frpcRun = { pid: child.pid, at: Date.now(), start: born.token || null, bootId: PIr.bootToken() || null, ...(born.unread ? { birth: 'unread' } : {}), by: dataFolder() }; }
        if (knock) delete rec.frpcKnockless; else rec.frpcKnockless = cfg.knockLocked ? 'locked' : cfg.knockOff ? 'off' : !withKnock && cfg.token ? 'trial' : 'none';
        h.save();
        if (!knock && cfg.knockLocked) console.log('[plugins] frp: frpc starts without the shared relay token (the vault is locked) — the relay may drop it until the unlock, which restarts frpc with the token');
        watchLogin(true);
        setTimeout(() => h.notify(), 1200);
        return { starting: true };
      },

      stop() {
        const any = frpDaemonPid(), pid = ownRunPid();   // B-1217: the kill law — never another instance's run
        if (any && !pid) throw heldRefusal();   // said by name: the relay this page shows is another instance's (the card offers the person's own take-over); refused BEFORE the watch or the record is touched
        watchLogin(false); endDrop();   // the episode ends with its run (a restart WITH the token, a settings change, the relay stopped)
        if (pid) { try { process.kill(pid, 'SIGTERM'); } catch { } }
        if (pid || !any) { try { fs.unlinkSync(frpPidFile()); } catch { } }   // another run's pid file is its own
        const rec = h.rec();
        rec.desiredUp = false;
        h.save();
        h.notify();
        return { stopped: true };
      },

      /** its round (主开发 r2175 (1)): THE PERSON's OWN PRESS HAS A ROAD — a relay client this instance does not own (another
       *  instance's, or one an instance gone for good left behind) is ended ONLY by this attended press: the route's `press` (the page's
       *  own door; never the watch, the boot, a timer, an agent's road or a publish). The process the page showed is read again — its
       *  number in the pid file, its start, that it is a relay client — in the SAME tick as the signal; then this instance starts its own */
      async takeOver({ pid: askedPid, start: askedStart, press = false } = {}) {
        if (press !== true) throw Object.assign(new Error('only a person\'s own press takes the relay over'), { code: 'relay_takeover_refused' });
        const moved = () => Object.assign(new Error('The relay client changed since this page read it — look again'), { code: 'relay_takeover_moved' });
        const no = verbs.canStart(); if (no) throw no;   // its read (S2): what start() would refuse is said BEFORE anything is ended
        const pid = frpDaemonPid();
        if (!pid || pid !== Number(askedPid) || askedStart == null) throw moved();
        if (ownOf(pid)) return { running: true };   // it is this instance's own already: nothing to take over
        const start = startOf(pid);
        if (start == null || start !== Number(askedStart)) throw moved();
        if (!isRelayClient(pid)) throw Object.assign(new Error('the process the relay\'s pid file names is not this home\'s relay client — nothing was ended'), { code: 'relay_takeover_not_relay' });   // r2329 (2): its own words
        try { process.kill(pid, 'SIGTERM'); } catch { }   // THAT process only: its number, start and kind read in this same tick
        const gone = () => takeoverEnded(require('../proc-identity.js').statOf(pid), startOf(pid), start);   // a zombie has ended; an unreadable entry has not (r2329 (4))
        for (let i = 0; i < 60 && !gone(); i++) await new Promise((r) => setTimeout(r, 50));
        if (!gone()) throw Object.assign(new Error('The other relay client was not seen to end — nothing was started'), { code: 'relay_takeover_stuck' });
        console.log(`[plugins] frp: the person took the relay over — the client pid ${pid} this instance did not start was ended; its own starts`);
        try { await leaveOut(); return { tookOver: true, ...verbs.start() }; }
        catch (e) { return { tookOver: true, startError: { error: String((e && e.message) || e), ...(e && e.code ? { code: e.code } : {}) } }; }   // ended, and its own did not start: both said
      },
      /** its read (S2): what start() would refuse before it spawns — the vault locked, a revoked identity, no relay configured, no
       *  frpc — as its refusal, or null (the take-over asks it BEFORE ending anything) */
      canStart() {
        const cfg = frpCfg();
        if (cfg.vaultLocked) return lockedRefusal(VB.wait('relay-start'));
        if (cfg.ident.kind === 'revoked') return Object.assign(new Error(revokedWords), { code: 'relay_revoked' });
        if (!frpConfigured()) return new Error('the frp relay is not configured on this instance (set VIBESPACE_FRPS_ADDR/TOKEN)');
        if (!frpBin()) return new Error('frpc not installed — run install first');
        return null;
      },

      /** the fresh answer: the PATH's frpc asked again (async, bounded), then the same rows (lane hub-sync-holds, rank 13) */
      /** r8124 (3): the plugin host awaits this before a person's start, stop or take-over (plugins.js _act): ONE read of its own run */
      attend(verb) { return verb === 'start' ? attendRead().then(leaveOut) : verb === 'stop' || verb === 'takeOver' ? attendRead() : null; },
      async statusAsync({ signal } = {}) { await frpBinNow(); if (signal && signal.aborted) throw (signal.reason || new Error('aborted')); return verbs.status(); },
      status() {
        const rec = h.peek();
        const c = frpCfg();
        const reading = readingOwn(), hn = heldNow(), held = hn.any && !hn.own && !reading ? { pid: hn.any, start: startOf(hn.any), since: (() => { try { return require('../proc-identity.js').wallStartOf(startOf(hn.any)); } catch { return null; } })() } : null;   // its round: the pid file read ONCE a call
        return {
          installed: !!frpBin(),
          ...(inst.refusal() ? { installRefused: inst.refusal() } : {}),   // 主开发 r15540: why the last install was refused — a code, the page words it
          configured: frpConfigured(),
          // WHICH field is missing (2.227.10, him188: he filled the address+port,
          // the token stayed empty, and the UI only said "relay not configured" —
          // an unactionable dead end. Name the gap; never make the user guess).
          missing: [!c.serverAddr && 'serverAddr', !c.token && !c.ident.token && !c.vaultLocked && !c.knockLocked && 'token'].filter(Boolean),
          vaultLocked: !!c.vaultLocked,   // lane vault-e2e-password-fix-r2: the sealed relay token while the vault is LOCKED — the door
          tokenSealed: !!(h.peek().config || {}).tokenSealed,
          server: frpConfigured() ? `${c.serverAddr}:${c.serverPort}` : null,
          publicHost: c.serverAddr || null,
          subDomainHost: c.subDomainHost || null,     // subdomain mode when set
          fromEnv: c.fromEnv,                          // relay came from the cluster env
          running: !!hn.own,   // B-1217: its OWN run — another instance's client is not this instance's relay
          pid: hn.own || undefined,
          heldElsewhere: !!held,   // B-1217: another instance in this home runs the relay client (the card says so)
          unproven: !!(held && unprovenNow()),   // r13964 (row B-81ac): it looks like this instance's run but its record holds no start — never «another instance»
          ...(held ? { held } : {}),   // its round (r2175 (1)): WHAT holds it — the process number and since when, read now (the take-over's own facts)
          enabled: frpEffectiveEnabled(),        // default-on when cluster-injected
          desiredUp: !!rec.desiredUp,
          selfDialSub: rec.selfDialSub || '',          // stable subdomain for double-NAT self-publish (B-5c1e)
          portRange: [c.portMin, c.portMax],
          // echo the CURRENT effective config so the UI can prefill editable fields
          config: { serverAddr: c.serverAddr, serverPort: c.serverPort, hasToken: !!c.token, subDomainHost: c.subDomainHost },
          relay: relayStatus(c, hn.own),   // lane relay-token-per-instance: this instance's own identity (never its token)
          // rank 13 round 2: where frpc lives is not known yet (no own bin, no finished `which`) ⇒ the row says «Checking…»,
          // never «not installed» with an Install over a frpc the PATH has
          ...(fs.existsSync(path.join(frpDir(), 'bin', 'frpc')) || whichKnown('frpc') ? {} : { checking: true }),
          // r8124 (3): its own run's start not read yet (no process folder: the read runs off the loop) — «Checking…», never held elsewhere
          ...(reading ? { checking: true, runReading: true } : {}),
        };
      },

      /** Publish a LOCAL port to the public internet via the relay. If a
       *  subDomainHost is configured → a random `https://<sub>.<host>` subdomain
       *  (the SNI broker); else a TCP port map `http://<relay>:<port>/` (retrying
       *  on collision — the relay is fleet-shared). name = a stable proxy name. */
      async publish(name, localPort, { preferPort = 0, preferSub = '', proto: protoHint = '' } = {}) {
        await attendRead();   // r8124 (3): a person's act judges its own run on a read made, awaited off the loop
        const cfg0 = frpCfg();
        if (cfg0.vaultLocked) throw lockedRefusal(VB.wait('relay-publish'));
        if (cfg0.ident.kind === 'revoked') throw Object.assign(new Error(revokedWords), { code: 'relay_revoked' });
        if (!frpConfigured()) throw new Error('public URLs are not available — the frp relay is not configured on this instance');
        if (heldElsewhere()) { const refusal = heldRefusal(); if (refusal.code === 'relay_run_unproven') noteUnprovenAsk(); throw refusal; }   // B-1217: never another instance's client (its proxies folder, its reload); r13964: an unproven one is SAID (one notice)
        if (h.peek().relayUnprovenSaid) judgeAttended();   // r13964: a publish that passes ends a standing notice at once (r14027 V3: attended)
        if (!frpDaemonPid()) { await leaveOut(); verbs.start(); await new Promise((r) => setTimeout(r, 1500)); }
        try { observe(); } catch { }   // r2: no refusal before a try — publish() always tries ONE NewProxy (a proxy that runs ends the episode)
        const cfg = frpCfg();
        const safe = String(name).replace(/[^\w-]/g, '_').slice(0, 60);
        const file = path.join(frpProxiesDir(), safe + '.toml');
        // THE NAME RULE before the relay judges it (its plugin answers the same per proxy — lane relay-token-per-instance)
        const user = h.peek().frpcIdentity && h.peek().frpcIdentity !== 'none' ? cfg.ident.user : null;
        if (user && !RT.nameVerdict({ prefixes: cfg.ident.prefixes, user }, { proxyName: safe }).ok) throw Object.assign(new Error(`the relay would refuse the proxy name ${safe} (name_not_yours) — this instance's names start with ${cfg.ident.prefixes.join(' / ')}`), { code: 'name_not_yours' });
        const own = (x) => x.name === safe || (!!user && x.name === `${user}.${safe}`);   // frps registers `<user>.<name>`
        const refusal = (p, pub) => { const ref = RT.refusalOf(p && p.err); if (ref) relayAlert(ref, pub); return ref ? `${RT.REASONS[ref.code]}${ref.owner ? ` (${ref.owner})` : ''}` : ''; };

        // Detect the backend protocol: HTTP/HTTPS can ride a routed subdomain; a
        // raw-TCP service (DB/VNC/SSH — no Host/SNI) can ONLY be an IP:port, so it
        // falls through to TCP mode even when a subdomain host is configured.
        // An UNREACHABLE backend (nothing listens yet) throws in the probe and rides as http — never a TCP fallback
        // (lane job-publish-stable); port-forward decides first and passes the hint, keeping a forward's last protocol.
        const proto = ['http', 'https', 'tcp'].includes(protoHint) ? protoHint
          : await h.probeProto(localPort).catch(() => 'http');

        // ── subdomain (vhost) mode — PLAINTEXT-HTTP backends ──
        // TLS is terminated SERVER-SIDE at the relay (it holds the wildcard cert
        // and forwards to frps's plaintext HTTP vhost) — no cert on any instance.
        // The proxy is a plain `type=http`; the relay makes it a trusted https URL.
        // An HTTPS-native backend already serves its own cert and a raw-TCP service
        // has no Host to route on — both fall through to IP:port mode below.
        if (cfg.subDomainHost && proto === 'http') {
          const sub = /^[a-z0-9][a-z0-9-]{1,62}$/.test(preferSub) ? preferSub
            : 'vs' + require('crypto').randomBytes(5).toString('hex'); // e.g. vs3f9a1c2b4d
          let refused = '';
          const tried = Date.now();
          const toml = ownerLine(await hubIdNow()) + `[[proxies]]\nname = "${safe}"\ntype = "http"\nsubdomain = "${sub}"\nlocalIP = "127.0.0.1"\nlocalPort = ${localPort}\nhostHeaderRewrite = "127.0.0.1"\n`;
          const stood = await fs.promises.access(file).then(() => true, () => false);
          await putWhole(file, toml);   // B-574d: frpc reads every proxies/*.toml at ANY port's reload — never one half written
          try { await frpReload(); } catch (e) {
            if (!stood) { try { await fs.promises.unlink(file); await frpReload(); } catch { } }   // r19339: a first publish that failed leaves no file: the next reload, for any other port, would have put it up with nobody knowing
            throw new Error('frpc reload failed: ' + e.message);
          }
          for (let t = 0; t < 12; t++) {
            await new Promise((r) => setTimeout(r, 400));
            let st = []; try { st = await frpProxyStatus('http'); } catch { }
            const p = st.find(own);
            if (p && p.status === 'running') { relayPublished(sub); h.notify(); return { name: safe, subdomain: sub, proto, url: `https://${sub}.${cfg.subDomainHost}/`, publicHost: `${sub}.${cfg.subDomainHost}` }; }
            if (p && (p.status === 'error' || p.status === 'closed' || p.status === 'start error')) { refused = refusal(p, sub); break; }
          }
          try { await fs.promises.unlink(file); await frpReload(); } catch { }
          if (refused) { endDrop(); throw Object.assign(new Error(`the relay refused ${sub}: ${refused}`), { code: 'relay_refused' }); }   // an answer: the control is keyed right
          try { noteTry(tried); noteRun(); } catch { }   // the ONE NewProxy went unanswered
          if (dropped) throw droppedError();   // nothing was refused: the relay dropped the login — never «DNS»
          throw new Error('could not publish the subdomain on the relay (is the domain / DNS set up?)');
        }

        // ── TCP port mode (works with just the relay IP) ──
        const cand = [];
        if (preferPort >= cfg.portMin && preferPort <= cfg.portMax) cand.push(preferPort);
        const span = cfg.portMax - cfg.portMin + 1;
        let seed = 0; for (const c of safe) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
        cand.push(cfg.portMin + (seed % span));
        for (let i = 0; i < 8; i++) cand.push(cfg.portMin + Math.floor(((seed = (seed * 1103515245 + 12345) >>> 0) / 0xffffffff) * span));
        let lastErr = '';
        for (const remotePort of cand) {
          const toml = ownerLine(await hubIdNow()) + `[[proxies]]\nname = "${safe}"\ntype = "tcp"\nlocalIP = "127.0.0.1"\nlocalPort = ${localPort}\nremotePort = ${remotePort}\n`;
          const tried = Date.now();
          let answered = false;
          await putWhole(file, toml);   // B-574d: frpc reads every proxies/*.toml at ANY port's reload — never one half written
          try { await frpReload(); } catch (e) { lastErr = e.message; continue; }
          // poll the proxy's run state — 'running' = the relay accepted the port
          for (let t = 0; t < 12; t++) {
            await new Promise((r) => setTimeout(r, 400));
            let st = []; try { st = await frpProxyStatus(); } catch { }
            const p = st.find(own);
            if (p && p.status === 'running') {
              relayPublished(null);
              h.notify();
              // scheme reflects what the backend speaks: https:// keeps its own
              // cert (passthrough), http:// for plaintext web, tcp:// for a raw
              // service (DB/VNC/SSH — not a browser link)
              const scheme = proto === 'https' ? 'https' : proto === 'tcp' ? 'tcp' : 'http';
              const url = proto === 'tcp' ? `tcp://${cfg.serverAddr}:${remotePort}` : `${scheme}://${cfg.serverAddr}:${remotePort}/`;
              return { name: safe, remotePort, proto, url, publicHost: cfg.serverAddr };
            }
            if (p && (p.status === 'error' || p.status === 'closed' || p.status === 'start error')) { const why = refusal(p, safe); lastErr = why || p.err || 'port unavailable'; answered = true; break; }
          }
          if (answered) endDrop();   // the relay answered (a refused port): the control is keyed right — no drop
          else { try { noteTry(tried); noteRun(); } catch { } }
          if (dropped) break;   // lane frp-token-proof: the port is not the cause — no other port is tried
        }
        try { await fs.promises.unlink(file); await frpReload(); } catch { }
        if (dropped) throw droppedError();
        throw new Error('could not allocate a public port on the relay' + (lastErr ? ' (' + lastErr + ')' : ''));
      },

      /** Persist the stable subdomain used to self-publish this instance for
       *  double-NAT device pairing (B-5c1e) so re-pairs/reconnects keep the URL. */
      setSelfDialSub(sub) {
        const rec = h.rec();
        const s = String(sub || '').trim();
        if (s) rec.selfDialSub = s; else delete rec.selfDialSub;
        h.save();
      },

      async unpublish(name) {
        await attendRead();   // r8124 (3)
        if (heldElsewhere()) throw heldRefusal();   // B-1217: another instance's proxy file is its own
        const safe = String(name).replace(/[^\w-]/g, '_').slice(0, 60);
        // B-73c4 (主开发 r5162): CONFIRMED, or thrown BY NAME — the file gone (removed, or already missing) and the reload answered (or no
        // client of this instance running): never «ok» over a file that stays or a client that still serves it. Off the loop.
        try { await fs.promises.unlink(path.join(frpProxiesDir(), safe + '.toml')); } catch (e) { if (!e || e.code !== 'ENOENT') throw Object.assign(new Error(`its relay file could not be removed (${(e && e.code) || 'an error'})`), { code: 'relay_unpublish_unremoved' }); }
        if (heldElsewhere()) throw heldRefusal();   // another instance's client came meanwhile: its reload is not ours — not confirmed
        if (ownRunPid()) { try { await frpReload(); } catch (e) { throw Object.assign(new Error(`the relay client did not take the removal (${(e && e.message) || 'no answer'}) — it may still serve the address until it reloads`), { code: 'relay_unpublish_unreloaded' }); } }
        h.notify();
        return { ok: true, confirmed: true };
      },
      /** B-73c4 (an OPTIONAL verb — plugins.js OPTIONAL_VERBS): the proxy files of this home's relay folder and each one's owner mark
       *  ('mine' = this hub's id, 'other' = another hub's, 'none'), read off the loop. Another instance's client holding the folder answers
       *  held: its files are never judged here */
      async proxyFiles() {
        const dir = frpProxiesDir();
        if (heldElsewhere()) return { held: true, own: false, folder: dir, files: [] };
        const hub = await hubIdNow();
        let names = [];
        try { names = (await fs.promises.readdir(dir)).filter((n) => n.endsWith('.toml')); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; }
        const files = [];
        for (const n of names) {
          let head = '';
          try { const fh = await fs.promises.open(path.join(dir, n), 'r'); try { const b = Buffer.alloc(200); const { bytesRead } = await fh.read(b, 0, 200, 0); head = b.subarray(0, bytesRead).toString('utf8'); } finally { await fh.close(); } } catch { continue; }   // gone or unreadable: not judged; its first 200 bytes only
          const m = OWNER_RE.exec(head);
          files.push({ name: n.slice(0, -5), mark: !m ? 'none' : hub && m[1] === hub ? 'mine' : 'other' });
        }
        return { held: false, own: !!ownRunPid(), folder: dir, files };
      },
    };
    return verbs;
  },
};
