'use strict';
/**
 * THE POD UPDATE ENGINE — ORCH (row B-079b, slice 1, unit U2; 主开发 r6762 / r6772 / r6775; the staged form, r6791 / r6795). The
 * hub's half of the fleet's pod update: it follows the fleet's ONE update target and this release's staged mark (fleet.json
 * `podUpdate` and `podStaged`, through the cluster presets reader's onChange), reads the GENERATION this pod was built from
 * ONCE at its start (VIBESPACE_POD_GENERATION — the target's id: «at the target» is judged from it ONLY), keeps ONE flag on the
 * pod's own volume — data/pod-update.json, through the store writer — and answers the person's page:
 *
 *   GET  /api/pod-update           the state, from memory (src/pod-update-model.js viewOf). A READ WRITES NOTHING (r6772 (b)).
 *   POST /api/pod-update/consent   {id} «it may restart»: the flag is ON DISK before the press is answered
 *   POST /api/pod-update/withdraw  {id} Cancel: the same
 *   push {type: 'pod-update', …}   the read's body, once on every change, to every open page
 *
 * THE LAWS (r6762; the model's table decides every state):
 *  1 nothing is drawn and nothing answers but «none» unless the instance is of the cluster kind AND a valid target stands;
 *    on any other instance this engine reads nothing, writes nothing and pushes nothing.
 *  2 «at the target» is the generation's alone (r6791): VIBESPACE_POD_GENERATION read once at the start, never the image's stamp,
 *    never a remembered done; a pod with no generation (absent or malformed) keeps round one's behaviour. The image stamp
 *    (src/image-stamp.js, read once off the loop) is the owner's cross-check only: one journal line, nothing drawn by it.
 *  3 the pod holds nothing of the cluster: the flag names no release, version, image or value (the model's closed keys).
 *  4 the presses are a person's: the tree's ONE verdict (src/write-origin.js ownerPageWhy) — a token caller is refused by
 *    name (bearer), another page by the verdict's own word (not-the-page); an id that is not the standing target's is refused
 *    by name (not-the-target); a pod not staged yet (not-placed) and one at the target (already-there) are refused by name; a
 *    failed press says its reason (the model's REFUSALS). Mounted by src/server/integrations-
 *    wiring.js, after the sign-in gate (test-auth's route census).
 *  5 no agent is woken, no delivery filed, no turn started, no For-you item, no setting: no such module is required here.
 *  6 the owner's reason and contact leave this engine only in the read's body and its push — never in a journal line.
 *  7 nothing synchronous against the data folder; create() starts two reads and returns; every change is pushed.
 *
 * THE FIRST-SHOWN STAMP (r6772 (b)): recorded ONCE, the first time THIS HUB holds a state that asks for an id (app-first, asked,
 * waiting — not «not-placed»: until the owner stages this release nothing is offered) — seen by a page or not; a new id starts
 * a new stamp. AT THE TARGET: when the generation equals the target's id and this id's wish stands, the wish is closed (doneAt,
 * doneBy) — a record, never the verdict. A wish of another id is dropped when the target moves.
 * THE SEAM (r6775): what a consent does once its flag has LANDED is ONE named function, afterConsentLanded — the only place a
 * later unit attaches the start of the rebuild; the same for a withdraw, afterWithdrawLanded. In U2 both did nothing.
 * THE ROAD (unit K2, 主开发 r6837 / r6876 / r6903; design round 3): on a pod whose release names `podRelease` {url, key} and
 * whose instance name the wire takes (VIBESPACE_INSTANCE_NAME, read once), a person's consent that LANDED is followed by ONE
 * signed call to the fleet's release service (src/pod-release-wire.js). «asking» is pushed BEFORE the request leaves. The seed
 * is read from the presets reader's memory at the call and held by nothing beyond the request's build. The request goes by
 * node's own http(s): a fresh connection each time (the name resolved by the system at each call, never remembered), ten
 * seconds, a redirect never followed (only a 200 is an answer), the answer cut at the wire's 256 bytes and parsed against its
 * closed lists. held and unreached arm ONE unref'd retry (30 s plus jitter), alive only while goOf holds for the same target;
 * past ten minutes the state is late. A withdraw cancels the retry BEFORE its flag lands; a change of the road's field cancels
 * a pending retry (the old address is never called again); a pause stops everything. A wish read from the file is never acted
 * on by itself (memory took a consent only on a confirmed landing, r6903): with the road it is late. The call's state lives in
 * memory only: never the flag, never a journal line. A name the wire refuses leaves the pod with no road (the by-hand
 * sentence) and the hub says ONCE in its log why (r6876 (3)).
 */
const path = require('path');
const POD = require('../pod-update-model.js');
const STAMP = require('../image-stamp.js');
const { ownerPageWhy, pressBearer } = require('../write-origin.js');
const { instanceKindOf } = require('../hub-act-policy.js');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');
const WIRE = require('../pod-release-wire.js');   // K2: the ONE wire both sides load
const http = require('http');
const https = require('https');
const crypto = require('crypto');   // the wire signs with the runtime's own, handed in

const FILE_NAME = 'pod-update.json';
const STORE_NAME = 'pod-update.write';

function create({ app = null, dataDir, presets = null, env = process.env, appVersion = null, broadcast = () => {}, log = console, now = () => Date.now(),
  writer = null, readStamp = () => STAMP.readImageStamp(), fsp = require('fs').promises, kind = null, callLimits = null,
  quietSource = null, upAt = null, quietLimits = null } = {}) {   // U7: the quiet rule's facts (a suite hands its own), the hub's start, the look's limits
  if (!dataDir) throw new Error('pod-update-engine: dataDir is required');
  const file = path.join(dataDir, FILE_NAME);
  const W = () => writer || require('../store-writer.js').storeWriter();
  const instanceKind = kind || instanceKindOf(env, { presetsDir: presets && presets.dir ? presets.dir : null });
  const app_ = appVersion || require('../../package.json').version;
  // THE GENERATION (r6791 (2)): the template this pod was BUILT from — read ONCE, here; malformed = none (r6795 (1)). Never handed
  // to an agent: src/agent-env.js agentEnv drops every VIBESPACE_* name its keep list does not hold
  const generation = instanceKind === 'cluster' ? POD.idOf(env.VIBESPACE_POD_GENERATION) : null;
  // THE ROAD (K2): the instance's name is the wire's `who`, read ONCE, here; a name its pattern refuses = no road (r6876 (3))
  const instanceName = instanceKind === 'cluster' ? String(env.VIBESPACE_INSTANCE_NAME || '') : '';
  const who = WIRE.WHO_RE.test(instanceName) ? instanceName : null;
  // the call's limits (a suite hands shorter ones and a stand-in resolver of its own, so nothing leaves the box)
  const limits = { timeoutMs: 10000, retryMs: 30000, jitterMs: 5000, lookup: null, random: Math.random, ...(callLimits && typeof callLimits === 'object' ? callLimits : {}) };
  let stamp = null;          // the image's version (the owner's cross-check only) — null until its one read answers, or unusable
  let store = 'unread';      // 'read' once the flag file answered (its data, or missing)
  let flag = null;           // the flag as it is on disk (memory is authoritative once read)
  let staged = null;         // a press's next flag while its write is owed (memory moves only when it LANDED)
  let lastPushed = JSON.stringify(POD.viewOf({}));
  let chain = Promise.resolve();
  let stopped = false, stampWhy = null, crossSaid = false;
  let stampDone = instanceKind !== 'cluster', storeDone = instanceKind !== 'cluster';
  let release = null;        // K2: the call's state for the standing target, {targetId, state, code?, at} — MEMORY ONLY
  let retry = null;          // K2: ONE pending timer, {timer, kind: 'retry' | 'late', targetId, mark}
  let landedHere = null;     // K2: the person's wish THIS hub landed, {targetId, at}: a call follows only that one (r6903)
  let callSeq = 0;           // K2: every act that makes an answer still out stale (a withdraw, a new target, a moved road, a pause)
  let out = null;            // K2 (r6967): the call that is out, {seq, mark} — its road remembered by a digest, as a retry's is
  let whoSaid = false;
  // ── U7 THE QUIET RULE (主开发 r7872 / r7875): MEMORY ONLY — nothing of it is written but the flag's laterUntil, the quiet wish
  // and ackAt; nothing about anyone's use leaves the pod. No source registered ⇒ every fact UNKNOWN ⇒ never quiet (the safe side)
  const QF = require('./pod-update-quiet-facts.js');
  const qLimits = { tickMs: POD.QUIET_TICK_MS, announceMs: POD.ANNOUNCE_MS, ...(quietLimits && typeof quietLimits === 'object' ? quietLimits : {}) };
  const hubUpAt = Number.isSafeInteger(upAt) ? upAt : now() - Math.round(process.uptime() * 1000);
  let brokenAt = 0, brokenWhy = null, quiet = null, pageAt = 0, announce = null, announceTimer = null, tick = null;
  // 主开发 r8207 (9): «a page holds unsaved work» for as long as the page SAYS so — each page (its own key) repeats it every five
  // minutes while it holds the work; a page that stopped saying it (closed) is forgotten after two missed repeats. Memory only.
  const unsavedPages = new Map();   // page key → the last time it said «unsaved»
  const UNSAVED_KEEP_MS = 2 * POD.PING_MS + 60000, PAGES_MAX = 64, PAGE_KEY_RE = /^[0-9a-f]{16}$/;
  // 主开发 r8207 (3): the service's «closed» / «gone» KEPT for the target it named — no take-down, withdraw or drop forgets it; a new
  // target or a start reads anew (memory only)
  let refusedEnd = null;
  let readyResolve; const ready = new Promise((r) => { readyResolve = r; });
  const readyCheck = () => { if (stampDone && storeDone) readyResolve(); };

  const fleetNow = () => { try { return presets && typeof presets.fleet === 'function' ? presets.fleet() : null; } catch { return null; } };
  const targetNow = () => { const f = fleetNow(); return POD.parseTarget(f && f.podUpdate); };
  const stagedNow = () => { const f = fleetNow(); return POD.idOf(f && f.podStaged); };   // the release's own layer only (src/preset-layers.js)
  const roadNow = () => { const f = fleetNow(); return POD.parseRoad(f && f.podRelease); };   // K2: the release's own layer only, read at each use
  const roadOf = () => (instanceKind === 'cluster' && who && roadNow() ? 'call' : null);
  // a pending retry remembers WHICH road it was armed for by a digest — never the address or the key themselves
  const roadMark = (r) => (r ? crypto.createHash('sha256').update(`${r.url}\n${r.key}`).digest('hex') : null);
  const factsOf = (fl) => ({
    kind: instanceKind, target: targetNow(), generation, staged: stagedNow(), app: app_, store, road: roadOf(), release,
    wish: fl && fl.wish ? { targetId: fl.targetId, by: fl.wish.by, at: fl.wish.at } : null,
    firstShownAt: fl && fl.firstShownAt != null ? { targetId: fl.targetId, at: fl.firstShownAt } : null,
    // U7: the clock (the road opens on it), the last quiet verdict, the announcement, «Not now», the quiet restart's done and its ack
    now: now(), quiet, announce, serviceEnd: refusedEnd, laterUntil: fl ? fl.laterUntil : null, doneAt: fl ? fl.doneAt : null, doneBy: fl ? fl.doneBy : null, ackAt: fl ? fl.ackAt : null,
  });
  const view = () => POD.viewOf(factsOf(flag));
  function push() {
    const v = view(), key = JSON.stringify(v);
    if (key === lastPushed) return;
    lastPushed = key;
    try { broadcast({ type: 'pod-update', ...v }); } catch (e) { log.warn('[pod-update] push failed:', e && e.message); }
  }
  /** the flag's text → the flag, or a throw (the store read's own judge, and the hold's at a read again) */
  const parseFlagText = (t) => { const f = POD.parseFlag(t); if (!f) throw new Error('not a pod update record'); return f; };
  // THE STORE-READ LAW (src/store-read.js + the family's hold): torn bytes are kept aside before the store starts empty; a read
  // that failed HOLDS the store — nothing is written over the file, every press is refused by name (store-unread), and the file
  // is read again off the loop; the lift loads what it read
  // made on the cluster kind only: on any other instance nothing of the store is named, read or written (law 1)
  const hold = instanceKind !== 'cluster' ? null : HOLD.create({ file, parse: parseFlagText, code: 'pod_update_unread', aside: (m) => file + '.corrupt-' + m, now,
    words: (h) => `the pod update's record could not be read (${h && h.code}) — it is read again by itself; nothing is written over it, and a press waits until it reads`,
    log: (l) => log.warn(`[pod-update] ${l}`), onLift: (v) => { flag = v || null; store = 'read'; settle(); } });
  // the flag's bytes at the moment the writer writes: a press's staged flag, else the flag in memory (null = nothing owed); never
  // while held (the writer keeps it owed until the store reads again)
  const produce = () => {
    if (hold.held()) throw Object.assign(new Error(`${FILE_NAME} is held (its read failed) — nothing is written over it until it reads`), { code: 'EHELD' });
    const f = staged || flag; return f ? POD.flagBytes(f) : null;
  };
  const ask = () => W().dirty(file, { name: STORE_NAME, rank: 0, makeDir: true, ...hold.firstLanding(), produce,
    onWritten: (ok, err) => { if (!ok && err && err.code === 'EEXIST') hold.appeared(); } });   // the first landing (r3616): a file that appeared is never written over

  /** settle what follows from the facts (no press in flight): the first-shown stamp, a wish of another id, the wish at the target */
  function settle() {
    if (stopped) return;
    const tc = instanceKind === 'cluster' && stampDone && !crossSaid ? targetNow() : null;
    if (tc && tc.image && generation === tc.id && stamp !== tc.image) {
      crossSaid = true;   // THE OWNER's CROSS-CHECK, said ONCE in the pod's log: built for the target's generation, another image
      log.log(`[pod-update] this pod was built for ${tc.id}, whose image is ${tc.image}, but the image stamp reads ${stamp || `nothing usable (${stampWhy})`} — a cross-check for the administrator; nothing is drawn by it`);
    }
    if (instanceKind === 'cluster' && store === 'read' && !staged) {
      const t = targetNow();
      let next = flag;
      if (t) {
        const drawn = ['app-first', 'asked', 'waiting', 'overdue', 'announced'].includes(POD.noticeOf(factsOf(next)).state);   // a state that asks
        if (next && next.targetId !== t.id && next.wish) next = { ...next, wish: null };
        if (drawn && (!next || next.targetId !== t.id)) next = { v: 1, targetId: t.id, firstShownAt: now(), wish: null };
        else if (drawn && next.firstShownAt == null) next = { ...next, firstShownAt: now() };
        if (next && next.targetId === t.id && next.wish && generation === t.id) next = { ...next, wish: null, doneAt: now(), doneBy: next.wish.by };
      }
      if (next !== flag && hold.writable('a pod update record change')) { flag = POD.parseFlag(POD.flagBytes(next)); try { ask(); } catch (e) { log.warn('[pod-update] its record could not be asked for:', e && e.message); } }
    }
    { const tn = targetNow(); if (refusedEnd && (!tn || tn.id !== refusedEnd.targetId)) refusedEnd = null; }   // r8207 (3): another target reads anew
    roadSettle();
    syncTick();   // U7: the look first (its first verdict is taken as the road opens) …
    roadStep();   // … then the quiet road's step on it
    push();
  }

  /** a press's flag to disk: memory takes it only when the writer says it LANDED; else the flag in memory is what the next
   *  write carries (nothing half-said) → true | false */
  function land(next) {
    staged = POD.parseFlag(POD.flagBytes(next));
    try { ask(); } catch { staged = null; return Promise.resolve(false); }
    return new Promise((resolve) => {
      let said = false;
      const answer = (ok) => {
        if (said) return; said = true;
        if (ok === true) { flag = staged; staged = null; } else { staged = null; try { ask(); } catch { /* the next change asks again */ } }
        resolve(ok === true);
      };
      try { W().durable(file, { answer }); } catch { answer(false); }
    });
  }

  /** r6775 THE SEAM: what a consent does once its flag has LANDED — the ONE place a later unit attaches the start of the
   *  rebuild. In this unit: nothing more. FOR THE CALL (unit K2, 主开发 r6903): a press answered not-written because the
   *  writer's landing was not confirmed in time may still land its bytes, and they stand on disk until the re-asked write
   *  replaces them. So the call reads the flag in MEMORY (memory took the consent only on a confirmed landing), never the file. */
  function afterConsentLanded(landed) {
    // K2: THE CALL follows the consent THIS hub landed — when the road's conditions hold and goOf says go (memo-3 step 2)
    landedHere = landed && landed.wish ? { targetId: landed.targetId, at: landed.wish.at } : null;
    cancelRetry(); callSeq++; release = null;
    const t = targetNow();
    if (t && callable(t.id) && POD.goOf(factsOf(flag), now()) === true) callNow(t.id);
    return landed;
  }
  /** r6775 THE SEAM: what a withdraw does once its flag has LANDED. K2: the call's state is dropped (its retry was cancelled
   *  before the flag was handed to the writer). */
  function afterWithdrawLanded(landed) { release = null; landedHere = null; return landed; }

  // ── THE ROAD (K2) ──────────────────────────────────────────────────────────────────────────────────────────────────────
  /** the road's conditions (memo-3 step 2): the cluster kind, a name the wire takes, the road, «waiting» for THIS target, the
   *  target open, and the wish the one THIS hub landed (never a wish read from the file) */
  function callable(targetId) {
    const t = targetNow();
    if (instanceKind !== 'cluster' || !who || !roadNow() || !t || t.id !== targetId || t.paused || store !== 'read') return false;
    if (POD.noticeOf(factsOf(flag)).state !== 'waiting') return false;
    const w = flag && flag.targetId === t.id ? flag.wish : null;
    return !!(w && (w.by === 'person' || w.by === 'quiet') && landedHere && landedHere.targetId === t.id && landedHere.at === w.at);   // U7: a quiet wish calls the SAME way (memo-3 :151)
  }
  /** a consent over a standing wish RENEWS wish.at on a pod with the road (memo-3's [Restart now] after late), never while a
   *  call is out or once the release went; elsewhere it answers the same body and writes nothing (U2) */
  const renews = (t) => roadOf() === 'call' && !t.paused && !(release && release.targetId === t.id && (release.state === 'asking' || release.state === 'released'));
  /** THE CALL: «asking» is pushed BEFORE the request leaves */
  function callNow(targetId) {
    const seq = ++callSeq;
    cancelRetry();
    release = { targetId, state: 'asking', at: now() };
    push();
    const req = requestOf(targetId);
    if (!req) return answer(seq, targetId, null);
    out = { seq, mark: req.mark };
    post(req.origin, req.body).then((reply) => answer(seq, targetId, reply), () => answer(seq, targetId, null));
  }
  /** the signed body: the seed is read from the presets reader's memory HERE and held by nothing beyond this build */
  function requestOf(targetId) {
    const r = roadNow();
    if (!r || !who) return null;
    try { return { origin: r.url, mark: roadMark(r), body: WIRE.buildRequest({ who, id: targetId, t: now(), say: 'go' }, r.key, crypto) }; } catch { return null; }
  }
  /** ONE POST to the road's origin at the wire's fixed path, by node's own http(s), not fetch: a fresh connection each time (the
   *  system resolves the name at each call), a total limit, a redirect NEVER followed (only a 200 is an answer), the answer cut
   *  at the wire's cap and parsed against its closed lists. Every failure answers null (unreached). */
  function post(origin, body) {
    return new Promise((resolve) => {
      let done = false, req = null, timer = null;
      const end = (v) => { if (done) return; done = true; if (timer) clearTimeout(timer); if (req) { try { req.destroy(); } catch { /* already closed */ } } resolve(v); };
      let u = null; try { u = new URL(WIRE.PATH, origin); } catch { return end(null); }
      if (u.protocol !== 'https:' && u.protocol !== 'http:') return end(null);
      const opts = { protocol: u.protocol, hostname: u.hostname.replace(/^\[|\]$/g, ''), port: u.port || undefined, path: WIRE.PATH, method: WIRE.METHOD, agent: false,
        headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) }, ...(typeof limits.lookup === 'function' ? { lookup: limits.lookup } : {}) };
      const onAnswer = (res) => {
        if (res.statusCode !== 200) { res.resume(); return end(null); }   // a 3xx is a foreign answer: never followed
        const parts = []; let size = 0;
        res.on('data', (c) => { size += c.length; if (size > WIRE.REPLY_MAX) return end(null); parts.push(c); });
        res.on('end', () => end(WIRE.parseReply(Buffer.concat(parts))));
        res.on('error', () => end(null));
      };
      // the platform's own request, by name (test-channels-egress lists this file among those that make requests; it names no
      // host literal — the address is the owner's field — so it makes no claim and needs no row)
      try { req = u.protocol === 'https:' ? https.request(opts, onAnswer) : http.request(opts, onAnswer); } catch { return end(null); }
      timer = setTimeout(() => end(null), limits.timeoutMs);
      if (typeof timer.unref === 'function') timer.unref();
      req.on('error', () => end(null));
      req.end(body);
    });
  }
  /** the service's answer, said in memory and pushed; an answer made stale by a later act moves nothing */
  function answer(seq, targetId, reply) {
    if (out && out.seq === seq) out = null;
    if (stopped || seq !== callSeq) return;
    const state = reply ? reply.state : 'unreached';
    release = { targetId, state, ...(reply && reply.code ? { code: reply.code } : {}), at: now() };
    if (state === 'refused' && reply && (reply.code === 'closed' || reply.code === 'gone')) refusedEnd = { targetId, code: reply.code };   // r8207 (3): kept
    push();
    if (state === 'held' || state === 'unreached') arm('retry', targetId, limits.retryMs + Math.floor(limits.random() * limits.jitterMs));
    else if (state === 'maybe') armLate(targetId);
  }
  // «maybe» keeps the progress view until ten minutes; its check comes back at most every retry interval (no call is made)
  const lateMs = () => { const w = flag && flag.wish; return w ? Math.max(1, Math.min(w.at + POD.GO_MS - now(), limits.retryMs)) : null; };
  const armLate = (targetId) => { const ms = lateMs(); if (ms !== null) arm('late', targetId, ms); };   // no wish: nothing to turn late
  function arm(kind, targetId, ms) {
    cancelRetry();
    const timer = setTimeout(() => { retry = null; fire(kind, targetId); }, ms);
    if (timer && typeof timer.unref === 'function') timer.unref();
    retry = { timer, kind, targetId, mark: roadMark(roadNow()) };
  }
  function cancelRetry() { if (retry) { clearTimeout(retry.timer); retry = null; } }
  /** a timer's turn: goOf is asked again for the SAME target — late says late and stops; a retry calls again */
  function fire(kind, targetId) {
    if (stopped) return;
    if (!callable(targetId)) { settle(); return; }
    if (flag && flag.wish && flag.wish.by === 'quiet') lookNow();   // U7 (r7875 (3)): a quiet wish held by the ceiling is judged LIVE at every retry
    const g = POD.goOf(factsOf(flag), now());
    if (g === 'late') { release = { targetId, state: 'late', at: now() }; push(); return; }
    if (g !== true) { settle(); return; }
    if (kind === 'retry') callNow(targetId);
    else armLate(targetId);
  }
  /** a press refused not-written after it cancelled the timer: the wish still stands, so what it would do resumes */
  function rearm() {
    const t = targetNow();
    if (!t || !release || release.targetId !== t.id || !callable(t.id)) return;
    if (release.state === 'asking' || release.state === 'held' || release.state === 'unreached') arm('retry', t.id, limits.retryMs + Math.floor(limits.random() * limits.jitterMs));
    else if (release.state === 'maybe') armLate(t.id);
  }
  /** THE ROAD after any change: what the person's wish may still do */
  function roadSettle() {
    if (instanceKind !== 'cluster' || staged) return;   // a press in flight settles after it
    const r = roadNow();
    if (r && !who && !whoSaid) { whoSaid = true; log.warn('[pod-update] the release road is set, but this instance\'s name is not one the update service\'s wire takes (a DNS label of 1 to 53 lower-case letters, digits or dashes): this pod has no road, and a press waits for the administrator\'s hand'); }
    const t = targetNow();
    const w = t && store === 'read' && flag && flag.targetId === t.id && flag.wish && (flag.wish.by === 'person' || flag.wish.by === 'quiet') ? flag.wish : null;
    const on = !!(r && who && w && POD.noticeOf(factsOf(flag)).state === 'waiting');
    const drop = () => { cancelRetry(); callSeq++; out = null; release = null; };
    if (!on) { if (release || retry || out) drop(); return; }
    if (release && release.targetId !== t.id) drop();
    if (t.paused) {   // nothing starts while paused (r6795 (a)); the variant says so — a release or a refusal it already showed stays said (r6967)
      const keep = !!release && (release.state === 'released' || release.state === 'refused');
      if (retry || out || (release && !keep)) { const kept = keep ? release : null; drop(); release = kept; }
      return;
    }
    // r6876 (2) / r6967: the road's field changed while a retry waits OR a call is out: that retry is CANCELLED and that call's
    // answer made STALE — the old address is never called again, its word never lands, and the road as it now stands is asked
    const mark = roadMark(r);
    if ((retry && retry.kind === 'retry' && retry.mark !== mark) || (out && out.mark !== mark)) drop();
    if (release) return;
    // a standing wish with no call of this hub's: the one THIS hub landed, still fresh, goes (an open target after a pause, a
    // moved road); any other (read from the file at the start, or past ten minutes) is LATE: the page offers [Restart now]
    if (callable(t.id) && POD.goOf(factsOf(flag), now()) === true) callNow(t.id);
    else release = { targetId: t.id, state: 'late', at: now() };
  }

  // ── U7 THE QUIET ROAD ───────────────────────────────────────────────────────────────────────────────────────────────────
  /** ONE look: the facts in memory (the registry's source), the page's ping and unsaved work → the PURE verdict */
  function lookNow() {
    const n = now();
    let g = null;
    try { g = typeof quietSource === 'function' ? quietSource() : QF.current(); } catch { g = null; }
    const look = { ...(g && g.look && typeof g.look === 'object' ? g.look : {}) };
    for (const [k, at] of unsavedPages) if (n - at >= UNSAVED_KEEP_MS || at > n) unsavedPages.delete(k);   // a page that stopped saying it
    look.unsaved = unsavedPages.size === 0;   // r8207 (9): held only while no page says it holds unsaved work
    const stamps = { ...(g && g.stamps && typeof g.stamps === 'object' ? g.stamps : {}), page: pageAt };
    const broken = POD.QUIET_FACTS.find((k) => look[k] !== true);
    // 主开发 r8242 / r8259: WHAT holds the update back, by name, on the pod's own page only — a busy shell terminal (its conversation),
    // a program at work (its short name and number), an agent's own terminal screen or a paired machine's terminal (only when it ALONE holds the pod)
    const nm = g && g.named && typeof g.named === 'object' ? g.named : {};
    const list = (k) => (Array.isArray(nm[k]) ? nm[k].filter((x) => typeof x === 'string' && x) : []);
    const alone = POD.QUIET_FACTS.filter((k) => look[k] !== true).length === 1;
    const heldBy = broken === 'work' && look.work === false ? list('work')[0]
      : broken === 'terminal' && look.terminal === false ? list('shell')[0]
      : broken === 'terminal' && look.terminal === null && alone && !(nm.shellUnknown > 0) ? list('screen')[0] : undefined;
    const screenHolds = broken === 'terminal' && look.terminal === null && heldBy !== undefined;
    if (broken) { brokenAt = n; brokenWhy = look[broken] === false ? broken : screenHolds ? 'screen' : 'unknown'; }
    quiet = POD.quietOf({ upAt: hubUpAt, brokenAt, brokenWhy, look, stamps }, n);
    if (heldBy !== undefined && quiet.quiet === false && quiet.since === null) quiet = { ...quiet, why: screenHolds ? 'screen' : broken, heldBy };
    return quiet;
  }
  const roadOpenNotice = (n) => (n.state === 'overdue' && n.variant === null) || n.state === 'announced' || n.variant === 'quiet';   // paused, ended, by-hand: nothing to look for (a change of the presets settles again)
  /** 主开发 r8207 (1): the look runs while a notice stands that HAS a road — before the opening too (asked, the road able to go by
   *  itself), so a hub that runs straight through the opening finds it at its next look; nothing else opens the road */
  const lookOn = (n) => roadOpenNotice(n) || (n.state === 'asked' && (() => { const v = POD.viewOf(factsOf(flag)); return !!(v.quietRoad && v.quietRoad.byItself === true); })());
  /** ONE coarse unref'd look every five minutes — only while a notice with a road stands (asked with its road, overdue, announced, a
   *  quiet wish standing). r8207 (2): TWO HOURS OF LOOKS — the moment the look starts is a break (its closed word: watch), so the first
   *  quiet verdict needs two hours of looks, never a history nobody looked at */
  function syncTick() {
    const on = !stopped && instanceKind === 'cluster' && store === 'read' && lookOn(POD.noticeOf(factsOf(flag)));
    if (on && !tick) {
      brokenAt = now(); brokenWhy = 'watch';
      lookNow();
      tick = setInterval(() => { try { lookNow(); roadStep(); syncTick(); push(); } catch (e) { log.warn('[pod-update] the quiet look failed:', e && e.message); } }, qLimits.tickMs);
      if (tick && typeof tick.unref === 'function') tick.unref();
    } else if (!on && tick) { clearInterval(tick); tick = null; }
  }
  function endAnnounce() { announce = null; if (announceTimer) { clearTimeout(announceTimer); announceTimer = null; } }
  /** THE ROAD's STEP (after every look and settle): a quiet wish that is no longer quiet goes DOWN; an announcement that met
   *  activity ENDS; an overdue pod that is quiet is ANNOUNCED for ten minutes on every open page */
  function roadStep() {
    if (instanceKind !== 'cluster' || store !== 'read' || staged || stopped) return;
    const t = targetNow();
    if (!t) { endAnnounce(); return; }
    const q = !!(quiet && quiet.quiet === true);
    const w = flag && flag.targetId === t.id ? flag.wish : null;
    const released = !!(release && release.targetId === t.id && release.state === 'released');   // r8207 (5): the service let it go — the restart is coming now
    if (w && w.by === 'quiet' && !released && (!q || roadOf() !== 'call' || t.paused || !(landedHere && landedHere.at === w.at))) { takeDown(); return; }   // the first activity, the road gone, a pause, or a wish of a hub before this one
    const n = POD.noticeOf(factsOf(flag));
    if (n.state === 'announced' && !q) { endAnnounce(); return; }   // ANY activity cancels the announcement
    if (n.state === 'overdue' && n.variant === null && q && !announce && !(Number.isSafeInteger(flag && flag.laterUntil) && flag.laterUntil > now())) {
      announce = { targetId: t.id, until: now() + qLimits.announceMs };
      announceTimer = setTimeout(() => { announceTimer = null; announceEnd(t.id); }, qLimits.announceMs);
      if (announceTimer && typeof announceTimer.unref === 'function') announceTimer.unref();
    }
  }
  /** the quiet wish DOWN (the first activity; «Not now»): the retry cancelled, an answer still out made stale */
  function takeDown() {
    return serial(async () => {
      const t = targetNow();
      if (!(t && flag && flag.targetId === t.id && flag.wish && flag.wish.by === 'quiet')) return;
      cancelRetry(); callSeq++;
      if (await land({ ...flag, wish: null })) afterWithdrawLanded(flag);
      settle();
    });
  }
  /** the announcement's end: judged LIVE once more; still quiet ⇒ the wish by:'quiet', and THE SAME function a press reaches */
  function announceEnd(targetId) {
    return serial(async () => {
      endAnnounce();
      const t = targetNow();
      if (stopped || !t || t.id !== targetId) { settle(); return; }
      lookNow();
      const n = POD.noticeOf(factsOf(flag));
      if (n.state !== 'overdue' || n.variant !== null || !(quiet && quiet.quiet === true)) { settle(); return; }
      const base = flag && flag.targetId === t.id ? flag : { v: 1, targetId: t.id, firstShownAt: now(), wish: null };
      cancelRetry();
      if (!(await land({ ...base, wish: { by: 'quiet', at: now() } }))) { settle(); return; }
      afterConsentLanded(flag);   // the same signed call a press makes follows (memo-3 :151); the service cannot tell them apart
      settle();
    });
  }

  const refuse = (res, code, extra) => { const r = POD.refusalOf(code, extra); return res.status(r.status).json(r.body); };
  /** the person's verdict first (nothing is read for a refused caller), then the state's own refusals */
  function verdictOf(req) { const why = ownerPageWhy(req); return why === 'bearer' ? ['bearer'] : why ? ['not-the-page', { why }] : null; }
  function gateOf(req) {
    const t = targetNow();
    if (instanceKind !== 'cluster' || !t) return ['none'];
    const id = req && req.body && req.body.id;
    if (typeof id !== 'string' || !POD.ID_RE.test(id)) return ['bad-request'];
    if (store !== 'read') return ['store-unread'];
    if (id !== t.id) return ['not-the-target', { target: t.id }];
    return { t, notice: POD.noticeOf(factsOf(flag)) };
  }
  const serial = (fn) => { const p = chain.then(fn, fn); chain = p.catch(() => {}); return p; };

  function consent(req, res) {
    const v = verdictOf(req);
    if (v) return refuse(res, ...v);
    return serial(async () => {
      const g = gateOf(req);
      if (Array.isArray(g)) return refuse(res, ...g);
      if (g.notice.state === 'done') return refuse(res, 'already-there');
      if (g.notice.state === 'not-placed') return refuse(res, 'not-placed');
      if (g.notice.state === 'app-first') return refuse(res, 'app-first');
      // already allowed: the same body, nothing written — unless the pod has the road (K2): a consent then RENEWS wish.at
      if (g.notice.state === 'waiting' && !renews(g.t)) return res.json(view());
      const base = flag && flag.targetId === g.t.id ? flag : { v: 1, targetId: g.t.id, firstShownAt: now(), wish: null };
      cancelRetry();   // K2: no retry fires while this press's flag is owed
      if (!(await land({ ...base, wish: { by: 'person', at: now() } }))) { rearm(); return refuse(res, 'not-written'); }
      afterConsentLanded(flag);
      settle();
      return res.json(view());
    });
  }
  function withdraw(req, res) {
    const v = verdictOf(req);
    if (v) return refuse(res, ...v);
    return serial(async () => {
      const g = gateOf(req);
      if (Array.isArray(g)) return refuse(res, ...g);
      if (g.notice.state === 'done') return refuse(res, 'already-there');
      if (!(flag && flag.targetId === g.t.id && flag.wish)) return res.json(view());   // nothing to take back: nothing written
      cancelRetry(); callSeq++;   // K2: the retry is CANCELLED before the flag lands, and an answer still out moves nothing
      if (!(await land({ ...flag, wish: null }))) { rearm(); return refuse(res, 'not-written'); }
      afterWithdrawLanded(flag);
      settle();
      return res.json(view());
    });
  }

  // U7: THREE PRESS DOORS of a person's page (ownerPageWhy, as consent and withdraw)
  /** «Not now»: the road off for 24 hours — the announcement ends, a quiet wish goes down */
  function later(req, res) {
    const v = verdictOf(req);
    if (v) return refuse(res, ...v);
    return serial(async () => {
      const g = gateOf(req);
      if (Array.isArray(g)) return refuse(res, ...g);
      if (!roadOpenNotice(g.notice)) return res.json(view());   // nothing to put off: nothing written
      endAnnounce(); cancelRetry(); callSeq++;
      const base = flag && flag.targetId === g.t.id ? flag : { v: 1, targetId: g.t.id, firstShownAt: now(), wish: null };
      const quietWish = !!(base.wish && base.wish.by === 'quiet');
      if (!(await land({ ...base, laterUntil: now() + POD.NOT_NOW_MS, wish: quietWish ? null : base.wish }))) return refuse(res, 'not-written');
      if (quietWish) afterWithdrawLanded(flag);
      settle();
      return res.json(view());
    });
  }
  /** a page's activity ping: memory only, nothing written. r8207 (2): recorded WHENEVER a target stands (asked too), so the look's
   *  two hours see a person's page; `auto` (the page's own repeat of «unsaved», never a press) moves no activity stamp */
  function active(req, res) {
    const v = verdictOf(req);
    if (v) return refuse(res, ...v);
    const g = gateOf(req);
    if (Array.isArray(g)) return refuse(res, ...g);
    if (!['asked', 'overdue', 'announced', 'waiting'].includes(g.notice.state)) return res.json({ ok: true });
    const b = req.body || {}, n = now(), key = typeof b.page === 'string' && PAGE_KEY_RE.test(b.page) ? b.page : 'page';
    if (b.auto !== true) pageAt = n;
    if (b.unsaved === true) { unsavedPages.delete(key); unsavedPages.set(key, n); if (unsavedPages.size > PAGES_MAX) unsavedPages.delete(unsavedPages.keys().next().value); }
    else if (b.unsaved === false) unsavedPages.delete(key);
    if (tick) { lookNow(); roadStep(); push(); }
    return res.json({ ok: true });
  }
  /** the back strip's [OK]: the person read «updated on {date}» */
  function ack(req, res) {
    const v = verdictOf(req);
    if (v) return refuse(res, ...v);
    return serial(async () => {
      if (store !== 'read') return refuse(res, 'store-unread');
      if (!(flag && flag.doneBy === 'quiet' && flag.doneAt != null && flag.ackAt == null)) return res.json(view());
      if (!(await land({ ...flag, ackAt: now() }))) return refuse(res, 'not-written');
      settle();
      return res.json(view());
    });
  }

  // the routes on ONE router, mounted with app.use — the wiring's own way (src/server/integrations-wiring.js mounts its routes so)
  const router = require('express').Router();
  router.get('/api/pod-update', (req, res) => {
    if (pressBearer(req.headers)) return res.status(403).json({ ok: false, error: 'the person\'s page only', code: 'agent_forbidden' });
    res.json(view());   // from memory; a read writes nothing
  });
  router.post('/api/pod-update/consent', (req, res) => consent(req, res));
  router.post('/api/pod-update/withdraw', (req, res) => withdraw(req, res));
  router.post('/api/pod-update/later', (req, res) => later(req, res));   // U7
  router.post('/api/pod-update/active', (req, res) => active(req, res));   // U7
  router.post('/api/pod-update/ack', (req, res) => ack(req, res));   // U7
  if (app) app.use(router);

  /** the flag file's ONE read at the start, off the loop: data or missing ⇒ read; corrupt or unreadable ⇒ HELD (the lift reads it) */
  async function readStore() {
    let read; try { read = { text: await fsp.readFile(file, 'utf8') }; } catch (error) { read = { error }; }
    if (stopped) return;
    const a = SR.storeAnswer(read, { parse: parseFlagText }); const st = hold.start(a);
    if (st === 'data') { flag = a.value; store = 'read'; } else if (st === 'missing') { flag = null; store = 'read'; }
    storeDone = true; readyCheck();
    settle();
  }

  if (instanceKind === 'cluster') {
    Promise.resolve().then(() => readStamp()).then((a) => {
      stamp = a && typeof a.version === 'string' ? POD.stampOf(a.version) : null;
      stampWhy = stamp ? null : `${(a && a.unknown) || 'unknown'}${a && a.code ? ` ${a.code}` : ''}`;
    }, () => { stamp = null; stampWhy = 'unknown'; }).then(() => { stampDone = true; readyCheck(); settle(); });
    readStore();
    if (presets && typeof presets.onChange === 'function') presets.onChange(() => settle());
  }
  readyCheck();   // another kind: nothing to read — ready at once

  function stop() { stopped = true; cancelRetry(); endAnnounce(); if (tick) { clearInterval(tick); tick = null; } if (hold) { try { hold.stop(); } catch { /* nothing owed */ } } }
  return { view, consent, withdraw, later, active, ack, settle, ready, stop, file, kind: instanceKind, router, lookNow };
}

module.exports = { create, FILE_NAME, STORE_NAME };
