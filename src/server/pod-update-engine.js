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
 * later unit attaches the start of the rebuild; the same for a withdraw, afterWithdrawLanded. In this unit both do nothing.
 */
const path = require('path');
const POD = require('../pod-update-model.js');
const STAMP = require('../image-stamp.js');
const { ownerPageWhy, pressBearer } = require('../write-origin.js');
const { instanceKindOf } = require('../hub-act-policy.js');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');

const FILE_NAME = 'pod-update.json';
const STORE_NAME = 'pod-update.write';

function create({ app = null, dataDir, presets = null, env = process.env, appVersion = null, broadcast = () => {}, log = console, now = () => Date.now(),
  writer = null, readStamp = () => STAMP.readImageStamp(), fsp = require('fs').promises, kind = null } = {}) {
  if (!dataDir) throw new Error('pod-update-engine: dataDir is required');
  const file = path.join(dataDir, FILE_NAME);
  const W = () => writer || require('../store-writer.js').storeWriter();
  const instanceKind = kind || instanceKindOf(env, { presetsDir: presets && presets.dir ? presets.dir : null });
  const app_ = appVersion || require('../../package.json').version;
  // THE GENERATION (r6791 (2)): the template this pod was BUILT from — read ONCE, here; malformed = none (r6795 (1)). Never handed
  // to an agent: src/agent-env.js agentEnv drops every VIBESPACE_* name its keep list does not hold
  const generation = instanceKind === 'cluster' ? POD.idOf(env.VIBESPACE_POD_GENERATION) : null;
  let stamp = null;          // the image's version (the owner's cross-check only) — null until its one read answers, or unusable
  let store = 'unread';      // 'read' once the flag file answered (its data, or missing)
  let flag = null;           // the flag as it is on disk (memory is authoritative once read)
  let staged = null;         // a press's next flag while its write is owed (memory moves only when it LANDED)
  let lastPushed = JSON.stringify(POD.viewOf({}));
  let chain = Promise.resolve();
  let stopped = false, stampWhy = null, crossSaid = false;
  let stampDone = instanceKind !== 'cluster', storeDone = instanceKind !== 'cluster';
  let readyResolve; const ready = new Promise((r) => { readyResolve = r; });
  const readyCheck = () => { if (stampDone && storeDone) readyResolve(); };

  const fleetNow = () => { try { return presets && typeof presets.fleet === 'function' ? presets.fleet() : null; } catch { return null; } };
  const targetNow = () => { const f = fleetNow(); return POD.parseTarget(f && f.podUpdate); };
  const stagedNow = () => { const f = fleetNow(); return POD.idOf(f && f.podStaged); };   // the release's own layer only (src/preset-layers.js)
  const factsOf = (fl) => ({
    kind: instanceKind, target: targetNow(), generation, staged: stagedNow(), app: app_, store,
    wish: fl && fl.wish ? { targetId: fl.targetId, by: fl.wish.by, at: fl.wish.at } : null,
    firstShownAt: fl && fl.firstShownAt != null ? { targetId: fl.targetId, at: fl.firstShownAt } : null,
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
        const drawn = ['app-first', 'asked', 'waiting'].includes(POD.noticeOf(factsOf(next)).state);   // a state that asks
        if (next && next.targetId !== t.id && next.wish) next = { ...next, wish: null };
        if (drawn && (!next || next.targetId !== t.id)) next = { v: 1, targetId: t.id, firstShownAt: now(), wish: null };
        else if (drawn && next.firstShownAt == null) next = { ...next, firstShownAt: now() };
        if (next && next.targetId === t.id && next.wish && generation === t.id) next = { ...next, wish: null, doneAt: now(), doneBy: next.wish.by };
      }
      if (next !== flag && hold.writable('a pod update record change')) { flag = POD.parseFlag(POD.flagBytes(next)); try { ask(); } catch (e) { log.warn('[pod-update] its record could not be asked for:', e && e.message); } }
    }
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
  function afterConsentLanded(landed) { return landed; }
  /** r6775 THE SEAM: what a withdraw does once its flag has LANDED. In this unit: nothing more. */
  function afterWithdrawLanded(landed) { return landed; }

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
      if (g.notice.state === 'waiting') return res.json(view());   // already allowed: the same body, nothing written
      const base = flag && flag.targetId === g.t.id ? flag : { v: 1, targetId: g.t.id, firstShownAt: now(), wish: null };
      if (!(await land({ ...base, wish: { by: 'person', at: now() } }))) return refuse(res, 'not-written');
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
      if (!(await land({ ...flag, wish: null }))) return refuse(res, 'not-written');
      afterWithdrawLanded(flag);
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

  function stop() { stopped = true; if (hold) { try { hold.stop(); } catch { /* nothing owed */ } } }
  return { view, consent, withdraw, settle, ready, stop, file, kind: instanceKind, router };
}

module.exports = { create, FILE_NAME, STORE_NAME };
