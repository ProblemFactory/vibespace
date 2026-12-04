'use strict';
// THE RESET CLAIM (lane account-reset-door, the owner 2026-11-11: «我手动reset过帐号之后没法通知vibespace…»). The vendor
// resets a lane early on the owner's own press on its site; nothing in a reading says so until a reading of THAT lane
// lands. A person may say «I reset this» — for one lane where it is drawn, or for the whole account — and this module is
// the ONE writer of that word: a CLAIM with its own provenance («person-reset»), never a reading — the usage cache is never
// written here. What the claim changes is the VIEW (src/quota-model.js withResetClaim): a claimed lane whose own reading is
// older than the claim is viewed as reset at the claim, so every surface draws «reset — unconfirmed» and the pool may place.
// A LANE is quota-model's own limit id ('plan:5h' · 'plan:7d' · 'model:<family>'), dated by ITS window (lanesOfReading).
// THE SETTLE (r3): only what a WRITE says about the lane — the write path's statement of the lanes it measured
// (usage-cache-write onLanesRead: every lane a producer stated, at whatever number) — ends a claim, never a stored age: a
// lane stated after its claim is CONFIRMED (its spend dropped by RESET_SEEN_MIN_DROP points or more) or CONTRADICTED (the
// same number again, or more: said once — the row's note and one journal line — and the claim ends, so the wall is back at
// once). A REFUSAL of the lane after the claim (a wall, a banner, a rejected event, the stream wall) contradicts it at once,
// by the refusal's own time and lane — and a stored refusal newer than the claim (the record's `refusedAt`) ends it at a
// read too. A claim nothing settles ends after 7 days. A RESET A READING SHOWS (noteResetSeen) is said ONCE per
// (account, lane, reset instant ± 60 s), and that memory survives a restart.
// THE FILE (data/usage-reset-claims.json, 0600): read once at start and SHAPE-CHECKED — an entry that is not a claim (a
// null, a string «lanes», a lane that is no lane, a claim stamped in the future, a removed account's) is dropped and said
// once; the rest stands. WRITTEN THROUGH THE STORE WRITER (lane account-reset-door K2, the .396 law): memory is
// authoritative, the writer's own thread does the temp + write + rename (0600), never the fs threadpool and never the main
// thread — at a stop too (the writer's exit flush). A person's claim and dismissal are ACTS: on disk before their routes
// answer (`persisted()` — the writer's next write, durable); what a reading settles is paced.
const fs = require('fs');
const path = require('path');
const quotaModel = require('./quota-model.js');
const SR = require('./store-read.js');   // B-f276 family (r3003 (b)): the store-read law's three answers
const HOLD = require('./store-read-hold.js');   // …and its hold: usage-reset-claims.json under the law

const MAX_AGE_MS = 7 * 86400e3;
const OUTCOME_KEEP_MS = 24 * 3600e3;
const FUTURE_SLACK_MS = 60e3;
const SEEN_SAME_S = 60;
const SEEN_KEEP = 64;                 // the said-once memory per account, newest kept
const SEEN_SPAN_S = 8 * 86400;        // a reset instant outside now ± this is junk (the longest window is a week)
const KEY_RE = /^(?:__global__|[\w-]{1,80})$/;
// 'fall-unconfirmed' (lane readings-attribution-2 P3, law 3): a lane that fell under an unchanged reset in a reading from a
// conversation the pool had just moved — shown, never taken as the account's number, until a reading confirms or refutes it
const OUTCOME_STATES = new Set(['confirmed', 'contradicted', 'reset-seen', 'fall-unconfirmed', 'served']);   // 'served': a try's turn ran on it (主开发 r8808 (10))
// THE OWNER's RULING OF 2026-12-03 (主开发 r8829): THE ROW's ONE RECORD — what the account's row says of its mark's try lives HERE, never in an
// engine's memory beside it (two places part ways after a second act: a Dismiss redrew the line, a restart rewrote a refusal as «no answer»)
const ROW_KINDS = new Set(['trying', 'waiting', 'served', 'failed', 'refused-other', 'not-run', 'no-answer']);
const ROW_KEEP_MS = 24 * 3600e3;
const _byFile = new Map();

/** The hub's one store for a data dir (the usage routes and the pool engine read the same claims). `known(key)` = is this
 *  account still one that takes a claim (a removed account's claims are dropped) — set by the first caller that knows. */
function at(dataDir, { known = null, nameOf = null } = {}) {
  const file = path.join(dataDir, 'usage-reset-claims.json');
  if (!_byFile.has(file)) {
    const st = create({ file });
    _byFile.set(file, st);
    // THE WRITE PATH'S STATEMENTS REACH THE STORE OF THEIR OWN DATA DIR (r3): the lanes a write stated settle a claim on
    // them; a reset a write showed is said once — heard here, whoever wired the hub (the routes, the engine, a harness)
    const mine = (e) => !!e && !!e.cacheDir && path.resolve(path.dirname(String(e.cacheDir))) === path.resolve(dataDir);
    try {
      const W = require('./usage-cache-write.js');
      W.onLanesRead((e) => { if (mine(e)) { try { st.noteLanesRead(e.key, e.lanes); } catch { } } });
      W.onVendorReset((e) => { if (mine(e)) { try { st.noteResetSeen(e.key, e.resets, { name: st.nameOf(e.key) }); } catch { } } });
    } catch { }
  }
  const s = _byFile.get(file);
  if (typeof known === 'function') s.setKnown(known);
  if (typeof nameOf === 'function') s.setNameOf(nameOf);
  return s;
}

const finite = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const TRIES_KEEP = 4;   // the try records a claim keeps (one a mark stamp; a person re-marks rarely)
const short = (v, n = 60) => (typeof v === 'string' && v ? v.slice(0, n) : null);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** the row's one record, shaped (主开发 r8829): its kind, when, and what it names — the vendor's words bounded, one line */
const rowOf = (r) => ({ kind: r.kind, at: r.at, ...(short(r.why, 40) ? { why: short(r.why, 40) } : {}), ...(short(r.title, 120) ? { title: short(r.title, 120) } : {}),
  ...(typeof r.words === 'string' && r.words ? { words: r.words.replace(/\s+/g, ' ').trim().slice(0, 200) } : {}), ...(quotaModel.isLaneKey(r.limit) ? { limit: r.limit } : {}), ...(r.none === true ? { none: true } : {}) });
/** ONE shape check for whatever the file holds → { state, dropped: [why…] } */
function sanitize(j, t) {
  const dropped = [];
  const state = { v: 1, claims: {}, outcomes: {}, seen: {}, rows: {} };
  if (!isObj(j)) { if (j !== null && j !== undefined) dropped.push('the file is not an object'); return { state, dropped }; }
  if (j.claims !== undefined && !isObj(j.claims)) dropped.push('`claims` is not an object');
  for (const [k, c] of Object.entries(isObj(j.claims) ? j.claims : {})) {
    if (!KEY_RE.test(k) || !isObj(c) || !isObj(c.lanes)) { dropped.push(`claim ${String(k).slice(0, 40)}: not a claim`); continue; }
    const lanes = {};
    for (const [l, e] of Object.entries(c.lanes)) {
      const a = isObj(e) ? finite(e.at) : null;
      if (!quotaModel.isLaneKey(l) || !(a > 0)) { dropped.push(`claim ${k}/${String(l).slice(0, 40)}: not a lane claim`); continue; }
      if (a > t + FUTURE_SLACK_MS) { dropped.push(`claim ${k}/${l}: stamped in the future`); continue; }
      lanes[l] = { at: a, by: 'person', before: finite(e.before), ...(short(e.name) ? { name: short(e.name) } : {}), ...(finite(e.servedAt) > 0 ? { servedAt: e.servedAt } : {}), ...(finite(e.triedAt) > 0 ? { triedAt: e.triedAt } : {}) };   // r8810: a part a served try confirmed · r8829 (4): a part a SENT try answered nothing for
    }
    if (Object.keys(lanes).length) {
      // THE OWNER's RULING OF 2026-12-03 (主开发 r8808 (7)): THE TRY's RECORD, keyed to THIS mark's stamp — kept only for a stamp a lane still
      // carries (a new mark never reads an older try), bounded, so a restart knows a try went and never makes a second by itself
      const stamps = new Set(Object.values(lanes).map((e) => String(e.at)));
      const tries = {};
      for (const [at, x] of Object.entries(isObj(c.tries) ? c.tries : {}).slice(-TRIES_KEEP)) {
        if (!stamps.has(String(at)) || !isObj(x) || !(finite(x.at) > 0)) { dropped.push(`claim ${k}: a try of no standing mark`); continue; }
        tries[at] = { at: x.at, sid: short(x.sid, 80), sentAt: finite(x.sentAt), prev: short(x.prev, 80), lanes: Array.isArray(x.lanes) ? x.lanes.filter((l) => quotaModel.isLaneKey(l)).slice(0, 8) : [] };   // r8829: where its link stood, and the parts it carries
      }
      state.claims[k] = { lanes, ...(Object.keys(tries).length ? { tries } : {}) };
    }
  }
  for (const [k, list] of Object.entries(isObj(j.outcomes) ? j.outcomes : {})) {
    if (!KEY_RE.test(k) || !Array.isArray(list)) { dropped.push(`outcomes ${String(k).slice(0, 40)}: not a list`); continue; }
    const keep = list.filter((o) => isObj(o) && quotaModel.isLaneKey(o.lane) && OUTCOME_STATES.has(o.state) && finite(o.readAt) > 0).map((o) => ({
      lane: o.lane, state: o.state, readAt: o.readAt, usedPct: finite(o.usedPct), ...(finite(o.before) != null ? { before: o.before } : {}),
      ...(finite(o.claimedAt) ? { claimedAt: o.claimedAt } : {}), ...(o.refused === true ? { refused: true } : {}), ...(short(o.name) ? { name: short(o.name) } : {}), ...(finite(o.until) ? { until: o.until } : {}) }));
    if (keep.length < list.length) dropped.push(`outcomes ${k}: ${list.length - keep.length} not an outcome`);
    if (keep.length) state.outcomes[k] = keep;
  }
  for (const [k, r] of Object.entries(isObj(j.rows) ? j.rows : {})) {   // r8829: the row's one record (bounded words, a day)
    if (!KEY_RE.test(k) || !isObj(r) || !ROW_KINDS.has(r.kind) || !(finite(r.at) > 0) || t - r.at > ROW_KEEP_MS) { dropped.push(`row ${String(k).slice(0, 40)}: not a try's row`); continue; }
    state.rows[k] = rowOf(r);
  }
  if (j.seen !== undefined && !isObj(j.seen)) dropped.push('`seen` is not an object');
  const nowS = Math.floor(t / 1000);
  for (const [k, list] of Object.entries(isObj(j.seen) ? j.seen : {})) {
    if (!KEY_RE.test(k) || !Array.isArray(list)) { dropped.push(`seen ${String(k).slice(0, 40)}: not a list`); continue; }
    const keep = list.filter((x) => isObj(x) && quotaModel.isLaneKey(x.lane) && finite(x.resetsAt) > 0 && Math.abs(x.resetsAt - nowS) <= SEEN_SPAN_S).map((x) => ({ lane: x.lane, resetsAt: x.resetsAt }));
    if (keep.length < list.length) dropped.push(`seen ${k}: ${list.length - keep.length} not a reset instant`);
    if (keep.length) state.seen[k] = keep.slice(-SEEN_KEEP);
  }
  return { state, dropped };
}

function create({ file, now = () => Date.now(), log = (...a) => console.log(...a), known = null } = {}) {
  let isKnown = typeof known === 'function' ? known : null, nameFn = null;
  let state = { v: 1, claims: {}, outcomes: {}, seen: {}, rows: {} };
  // B-f276 family (主开发 r3003 (b), lane hub-loop-stalls): THE STORE-READ LAW (src/store-read-hold.js). The release read a failed read
  // or torn bytes as EMPTY with its rewrite mark set, and the save ran AT THE START with no act of anybody: the person's «I reset it»
  // claims, their outcomes and the said-once reset memory gone (a reset said again). HELD: nothing is written over the file; a
  // person's claim and dismissal are refused BY NAME (`reset_claims_unread`); what a reading would note (a lane measured, a reset
  // seen, a fall held) is NOT noted while the claims are unknown — nothing said on an empty memory, the next reading after the lift
  // says it once; the pool reads no claim meanwhile (the release's behaviour before any claim). Read again off the loop. LIFTED: the
  // claims read, as at a start. TORN: kept aside once, then empty — saved ONCE (no remover reads this store's silence: the next
  // start would only hold again)
  const hold = file ? HOLD.create({ file, valid: isObj, code: 'reset_claims_unread', aside: (m) => file + '.corrupt-' + m,
    words: (h) => `the reset claims could not be read (${h && h.code}) — VibeSpace reads them again by itself every few minutes. Nothing was lost or changed: nothing is written over them, and marking a limit as reset waits until they read`,
    log: (l) => log(`[reset-claim] ${l}`), onLift: (v, facts) => lifted(v, facts) }) : null;
  const isHeld = () => !!(hold && hold.held());
  {
    let read = null;
    if (file) { try { read = { text: fs.readFileSync(file, 'utf8') }; } catch (error) { read = { error }; } }
    const a = read ? SR.storeAnswer(read, { valid: isObj }) : { state: 'missing' };
    const st = hold ? hold.start(a) : 'missing';
    const r = sanitize(st === 'data' ? a.value : null, now());
    state = r.state;
    if (r.dropped.length) log(`[reset-claim] ${file}: dropped ${r.dropped.length} malformed entr${r.dropped.length === 1 ? 'y' : 'ies'} (${r.dropped.slice(0, 4).join('; ')}${r.dropped.length > 4 ? '; …' : ''}) — the rest kept; it is rewritten now`);
    var _rewrite = !!r.dropped.length;   // said ONCE: the clean state replaces the bad entries (below, once `save` exists) — never an unread file
  }
  let dirty = false, failSaid = false;
  const W = () => require('./store-writer.js').storeWriter();
  // THE STORE WRITER (K2): `act` = a person's claim / dismissal — rank 0, the writer's next write (persisted() awaits it)
  function save({ act = false } = {}) {
    if (hold && !hold.writable('a write of the reset claims')) return;   // HELD: never over a file that could not be read
    dirty = true;
    if (!file) return;
    W().dirty(file, { name: 'reset-claims.write', mode: 0o600, ...(act ? { rank: 0 } : {}),
      produce: () => { if (!dirty) return null; dirty = false; return JSON.stringify(state); },
      onWritten: (ok, e) => {
        if (ok) { failSaid = false; return; }
        dirty = true;   // kept in memory and owed again — the writer retries it
        if (!failSaid) { failSaid = true; log(`[reset-claim] ${file}: its write failed (${(e && (e.code || e.message)) || e}) — the claims are kept in memory and written again`); }
      } });
  }
  /** an act is on disk before its answer (true), or its write failed / is still queued at the writer's bound (false) */
  const persisted = () => (file ? W().durable(file) : Promise.resolve(true));
  const listeners = new Set(), claimListeners = new Set();
  const changed = (key) => { for (const fn of listeners) { try { fn(key); } catch { } } };
  if (_rewrite) save();
  /** the hold LIFTED: the claims read (null: torn bytes kept aside — none), as at a start; every surface told */
  function lifted(v, facts) {
    const r = sanitize(v, now());
    state = r.state;
    if (r.dropped.length) log(`[reset-claim] ${file}: dropped ${r.dropped.length} malformed entr${r.dropped.length === 1 ? 'y' : 'ies'} at its read again — the rest kept`);
    if (r.dropped.length || (facts && facts.setAside)) save();
    changed(null);
  }

  /** A person's claim over the account's reading `raw`: `lanes` = 'all' (every lane the reading draws with a spend) |
   *  [lane…]. → { ok: true, lanes, at } | { ok: false, code: 'bad-key' | 'no-reading' | 'bad-lane', lanes? } */
  function claim(key, lanes, raw, { by = 'person' } = {}) {
    if (isHeld()) return { ok: false, code: 'reset_claims_unread', error: hold.words() };   // HELD: refused by name
    const k = String(key || '');
    if (!KEY_RE.test(k)) return { ok: false, code: 'bad-key' };
    const known = quotaModel.lanesOfReading(raw).filter((x) => x.usedPct != null); // a lane that states no spend can show no reset
    if (!known.length) return { ok: false, code: 'no-reading' };
    const want = lanes === 'all'
      ? known.filter((x) => x.usedPct >= quotaModel.RESET_SEEN_MIN_DROP).map((x) => x.lane)   // the whole account: the lanes a reset could show
      : [...new Set((Array.isArray(lanes) ? lanes : []).map(String))];
    if (lanes === 'all' && !want.length) return { ok: false, code: 'no-reading' };
    const unknown = want.filter((l) => !known.some((x) => x.lane === l));
    if (!want.length || unknown.length) return { ok: false, code: 'bad-lane', lanes: unknown };
    // a lane under RESET_SEEN_MIN_DROP % used can show no reset (its next reading could not confirm one): nothing to claim (r3)
    const low = want.filter((l) => (known.find((x) => x.lane === l) || {}).usedPct < quotaModel.RESET_SEEN_MIN_DROP);
    if (low.length) return { ok: false, code: 'too-low', lanes: low };
    const t = now();
    const c = state.claims[k] || { lanes: {} };
    for (const l of want) { const r = known.find((x) => x.lane === l); c.lanes[l] = { at: t, by, before: r.usedPct, ...(r.name ? { name: r.name } : {}) }; }
    // 主开发 r8829 (3): A MARK PRESSED AGAIN WHILE ITS TRY IS OUT IS THE SAME CLAIM — a try's record still standing (every end of a try clears it)
    // follows the new stamp, its sending and its link's earlier place kept: its served turn confirms every marked part
    if (c.tries) { const stamps = new Set(Object.values(c.lanes).map((e) => String(e.at))); for (const at of Object.keys(c.tries)) if (!stamps.has(at)) { if (!c.tries[String(t)]) c.tries[String(t)] = { ...c.tries[at], lanes: [...new Set([...(c.tries[at].lanes || []), ...want])] }; delete c.tries[at]; } if (!Object.keys(c.tries).length) delete c.tries; }
    delete state.rows[k];   // r8829: a new mark replaces the row's last word (the press says its own at once)
    state.claims[k] = c;
    if (state.outcomes[k]) { state.outcomes[k] = state.outcomes[k].filter((o) => !want.includes(o.lane)); if (!state.outcomes[k].length) delete state.outcomes[k]; } // a new claim replaces the lane's last word
    save({ act: true }); changed(k);
    for (const fn of claimListeners) { try { fn({ key: k, lanes: want.slice(), at: t }); } catch { } }   // the engine lifts that lane's walls (r3)
    return { ok: true, lanes: want, at: t };
  }

  /** Settle what a reading answers, then THE VIEW of `raw` under what is still claimed (the reading itself when nothing is). */
  function viewOf(key, raw) {
    const k = String(key || '');
    if (!raw || typeof raw !== 'object' || !state.claims[k]) return raw;
    if (isKnown && !safeKnown(k)) { forget(k); return raw; }
    settle(k, raw);
    const c = state.claims[k];
    return c ? quotaModel.withResetClaim(raw, c) : raw;
  }
  const safeKnown = (k) => { try { return isKnown(k) !== false; } catch { return true; } };
  function forget(k) { const had = !!(state.claims[k] || state.outcomes[k] || state.seen[k] || state.rows[k]); delete state.claims[k]; delete state.outcomes[k]; delete state.seen[k]; delete state.rows[k]; if (had) { log(`[reset-claim] ${k}: its claims are dropped — the account is gone or takes no reset claim`); save(); changed(k); } }
  /** AT A READ (r3): only what is TRUE IN THE RECORD settles here — 7 days, or a refusal stored after the claim (the
   *  record's own `refusedAt`); a stored age never does (the carry rule keeps an unchanged number's older one, and a
   *  sibling's bucket rides a write unmeasured) — the write path's statements do (noteLanesRead) */
  function settle(key, raw) {
    if (isHeld()) return;   // HELD: nothing settles on a memory that could not be read
    const c = state.claims[String(key || '')];
    if (!c) return;
    const refusals = quotaModel.lanesOfReading(raw).filter((x) => x.refusedAt != null && c.lanes[x.lane] && x.refusedAt >= (Number(c.lanes[x.lane].at) || 0)).map((x) => ({ ...x, at: x.refusedAt, refused: true }));
    return settleLanes(key, refusals);
  }
  /** THE LANES A WRITE MEASURED (usage-cache-write onLanesRead — a ⟳ that re-read a claimed cap at the same 97 % is the
   *  contradiction, though the carry rule keeps that window's older age in the file) */
  function noteLanesRead(key, lanes) {
    if (isHeld()) return;   // HELD: not noted (the next reading after the lift notes it)
    const k = String(key || '');
    if (!Array.isArray(lanes) || !lanes.length) return;
    // A HELD FALL ENDS AT THE LANE'S NEXT MEASUREMENT (law 3, P3): whatever it says — a reading that confirms the fall then
    // shows the reset against the number the account kept (onVendorReset: 'reset-seen'), one back near it refutes the fall
    const held = (state.outcomes[k] || []).filter((o) => o.state === 'fall-unconfirmed' && lanes.some((r) => r.lane === o.lane && Number(r.at) >= Number(o.readAt)));
    if (held.length) { state.outcomes[k] = state.outcomes[k].filter((o) => !held.includes(o)); if (!state.outcomes[k].length) delete state.outcomes[k]; save(); changed(k); }
    if (state.claims[k]) settleLanes(k, lanes);
  }
  function settleLanes(key, lanes) {
    const k = String(key || '');
    const c = state.claims[k];
    if (!c) return;
    const t = now();
    let moved = false;
    for (const [l, e] of Object.entries(c.lanes || {})) {
      const claimedAt = Number(e && e.at) || 0;
      if (t - claimedAt > MAX_AGE_MS) { delete c.lanes[l]; moved = true; continue; }
      const r = lanes.find((x) => x.lane === l);
      if (!r || !(Number(r.at) >= claimedAt)) continue;          // nothing said of THIS lane since the claim
      if (!r.refused && r.usedPct == null) continue;              // a reading that states no spend confirms nothing
      const before = e.before == null ? NaN : Number(e.before), used = r.refused ? 100 : Number(r.usedPct);
      // a refusal is never a reset; a drop of RESET_SEEN_MIN_DROP points is one — and so is a lane that now reads under it
      // having stood above it (a genuine reset of a lane at 6 % reads 2 %, r4: «not confirmed» was wrong there)
      const confirmed = !r.refused && Number.isFinite(before) && (used <= before - quotaModel.RESET_SEEN_MIN_DROP || (used < quotaModel.RESET_SEEN_MIN_DROP && used < before));
      (state.outcomes[k] = (state.outcomes[k] || []).filter((o) => o.lane !== l)).push({ lane: l, state: confirmed ? 'confirmed' : 'contradicted', readAt: Number(r.at), usedPct: used, claimedAt, ...(r.refused ? { refused: true } : {}), ...(r.name || e.name ? { name: r.name || e.name } : {}) });
      if (!confirmed) log(`[reset-claim] ${k}: the reset claimed for ${quotaModel.laneText(l)} at ${new Date(claimedAt).toISOString()} is not confirmed — ${r.refused ? `Anthropic refused it at ${new Date(Number(r.at)).toISOString()}` : `its reading at ${new Date(Number(r.at)).toISOString()} still says ${Math.round(used)}% used`}; the claim ends`);   // a number a person reads is rounded where it is said (r5)
      delete c.lanes[l]; moved = true;
    }
    if (!Object.keys(c.lanes || {}).length) delete state.claims[k];
    if (moved) { prune(t); save(); changed(k); }
  }
  function prune(t = now()) {
    for (const [k, list] of Object.entries(state.outcomes)) {
      const keep = (Array.isArray(list) ? list : []).filter((o) => o && (o.state === 'fall-unconfirmed' ? t < (Number(o.until) || 0) : t - (Number(o.readAt) || 0) < OUTCOME_KEEP_MS)); // a held fall lasts until its window's own reset (an idle member: nothing else will end it)
      if (keep.length) state.outcomes[k] = keep; else delete state.outcomes[k];
    }
    for (const [k, list] of Object.entries(state.seen)) {
      const keep = list.filter((x) => x.resetsAt * 1000 > t - OUTCOME_KEEP_MS); // a window's memory outlives its own reset by a day
      if (keep.length) state.seen[k] = keep; else delete state.seen[k];
    }
    for (const [k, r] of Object.entries(state.rows)) if (!r || t - (Number(r.at) || 0) > ROW_KEEP_MS) delete state.rows[k];   // r8829: a day
    if (isKnown) {
      const gone = [...new Set([...Object.keys(state.claims), ...Object.keys(state.outcomes), ...Object.keys(state.seen)])].filter((k) => !safeKnown(k));
      for (const k of gone) { delete state.claims[k]; delete state.outcomes[k]; delete state.seen[k]; }
      for (const k of Object.keys(state.rows)) if (!safeKnown(k)) delete state.rows[k];   // 主开发 r8829: the row's record goes with its account
      if (gone.length) { log(`[reset-claim] dropped what ${gone.length} account${gone.length === 1 ? '' : 's'} held — gone, or taking no reset claim (${gone.slice(0, 3).join(', ')}${gone.length > 3 ? ', …' : ''})`); save(); }
    }
  }
  /** A RESET SEEN IN A READING (usage-cache-write onVendorReset: a newer measurement of a lane dropped under an unchanged,
   *  still-ahead reset) — said ONCE per (account, lane, reset instant ± 60 s), across restarts: one journal line and one
   *  outcome the account's row draws («X 的 Fable 上限已重置»); a claim on that lane ends. `name` words the account. */
  function noteResetSeen(key, resets, { name = null } = {}) {
    if (isHeld()) return 0;   // HELD: the said-once memory is unknown — nothing said now (the next reading after the lift says it once)
    const k = String(key || '');
    if (!KEY_RE.test(k) || !Array.isArray(resets) || !resets.length) return 0;
    let n = 0;
    const c = state.claims[k];
    for (const r of resets) {
      if (!r || !quotaModel.isLaneKey(r.lane) || !(Number(r.resetsAt) > 0)) continue;
      const mem = state.seen[k] || [];
      if (mem.some((x) => x.lane === r.lane && Math.abs(x.resetsAt - Number(r.resetsAt)) <= SEEN_SAME_S)) continue;
      state.seen[k] = [...mem, { lane: r.lane, resetsAt: Number(r.resetsAt) }].slice(-SEEN_KEEP);
      n++;
      // the SAME write may just have settled a claim on this lane CONFIRMED (onLanesRead fires before onVendorReset): that
      // outcome stays — confirmed, its claimedAt kept — and carries the numbers the reset shows (r4)
      const prevOut = (state.outcomes[k] || []).find((o) => o.lane === r.lane && o.state === 'confirmed' && Math.abs((Number(o.readAt) || 0) - (Number(r.readAt) || 0)) <= SEEN_SAME_S * 1000);
      const list = (state.outcomes[k] = (state.outcomes[k] || []).filter((o) => o.lane !== r.lane));
      if (prevOut) list.push({ ...prevOut, before: r.before, usedPct: r.after });
      else list.push({ lane: r.lane, state: 'reset-seen', readAt: Number(r.readAt) || now(), usedPct: r.after, before: r.before, ...(r.name ? { name: String(r.name).slice(0, 60) } : {}), ...(c && c.lanes && c.lanes[r.lane] ? { claimedAt: Number(c.lanes[r.lane].at) || null } : {}) });
      if (c && c.lanes && c.lanes[r.lane]) delete c.lanes[r.lane];
      log(`[usage] ${name || k}: ${quotaModel.laneText(r.lane)} was reset — ${Math.round(r.before)}% → ${Math.round(r.after)}% used, its reset instant unchanged (a reading shows it)`);
    }
    if (c && !Object.keys(c.lanes || {}).length) delete state.claims[k];
    if (n) { prune(); save(); changed(k); }
    return n;
  }
  /** LAW 3 (P3): a FALL HELD UNCONFIRMED. `falls` = [{lane, before, after, resetsAt (s), readAt (ms)}] — said once per lane
   *  and held fall; it ends at the lane's next measurement (noteLanesRead) or at the window's own reset (prune). */
  function noteFallHeld(key, falls, { name = null, movedAgoS = null } = {}) {
    if (isHeld()) return 0;   // HELD: not noted
    const k = String(key || '');
    if (!KEY_RE.test(k) || !Array.isArray(falls) || !falls.length) return 0;
    let n = 0;
    for (const f of falls) {
      if (!f || !quotaModel.isLaneKey(f.lane) || !(Number(f.resetsAt) > 0)) continue;
      const list = (state.outcomes[k] = state.outcomes[k] || []);
      const same = list.find((o) => o.lane === f.lane && o.state === 'fall-unconfirmed');
      if (same) { same.usedPct = Number(f.after); continue; }
      state.outcomes[k] = list.filter((o) => o.lane !== f.lane);
      state.outcomes[k].push({ lane: f.lane, state: 'fall-unconfirmed', readAt: Number(f.readAt) || now(), usedPct: Number(f.after), before: Number(f.before), until: Number(f.resetsAt) * 1000, ...(name ? { name: String(name).slice(0, 60) } : {}) });
      n++;
      log(`[usage] ${name || k}: ${quotaModel.laneText(f.lane)} fell ${Math.round(f.before)}% → ${Math.round(f.after)}% under an unchanged reset, in a reading from a conversation the pool moved ${movedAgoS != null ? movedAgoS + ' s' : 'just'} ago — not taken: an unconfirmed fall (the account keeps ${Math.round(f.before)}% until a reading confirms it)`);
    }
    if (n) { save(); changed(k); }
    return n;
  }
  /** The person read the note: its outcome goes (one lane, or every outcome of the account — and then the row's record of its mark's try
   *  too: 主开发 r8829 (1), after one press of Dismiss nothing of the mark remains). → true (something went) | false (nothing stood, or held) */
  function dismiss(key, lane = null) {
    if (isHeld()) return false;   // HELD: the route refuses by name (unreadWords)
    const k = String(key || '');
    const hadRow = !lane && !!state.rows[k];
    if (!state.outcomes[k] && !hadRow) return false;
    if (state.outcomes[k]) { state.outcomes[k] = lane ? state.outcomes[k].filter((o) => o.lane !== lane) : []; if (!state.outcomes[k].length) delete state.outcomes[k]; }
    if (hadRow) delete state.rows[k];
    save({ act: true }); changed(k);
    return true;
  }
  /** THE OWNER's RULING OF 2026-12-03 (主开发 r8808 (5)): THE UNDO — a person's press takes the mark's REMAINING parts and its tries off
   *  (the account then reads its latest reading, as if it had never been marked). An ACT: on disk before the route answers (persisted()).
   *  主开发 r8829 (1): ONE PRESS LEAVES NOTHING OF THE MARK — its parts, its tries, its outcome notes and the row's record, all at once.
   *  → true (something was withdrawn) | false (nothing stood, or held) */
  function withdraw(key) {
    if (isHeld()) return false;   // HELD: the route refuses by name (unreadWords)
    const k = String(key || '');
    if (!state.claims[k] && !state.outcomes[k] && !state.rows[k]) return false;
    delete state.claims[k]; delete state.outcomes[k]; delete state.rows[k];
    save({ act: true }); changed(k);
    log(`[reset-claim] ${(() => { try { return (nameFn && nameFn(k)) || k; } catch { return k; } })()}: a person withdrew the reset mark — its parts not yet confirmed are off; the account reads its latest reading`);
    return true;
  }
  /** (主开发 r8808 (7)) THE TRY's RECORD, keyed to the mark's stamp `markAt`: written as an ACT before the try's continue goes (the caller awaits
   *  persisted()), its `sentAt` when the continue was handed, cleared when the try did not go. → true | false (no such mark, or held) */
  function noteTry(key, markAt, { sid = null, sentAt = null, prev: link = null, lanes = null } = {}) {
    if (isHeld()) return false;
    const c = state.claims[String(key || '')];
    if (!c || !Object.values(c.lanes || {}).some((e) => Number(e.at) === Number(markAt))) return false;
    const tries = c.tries || (c.tries = {});
    const prev = tries[String(markAt)] || null;
    tries[String(markAt)] = { at: prev ? prev.at : now(), sid: sid != null ? String(sid).slice(0, 80) : (prev ? prev.sid : null), sentAt: sentAt != null ? Number(sentAt) : (prev ? prev.sentAt : null),
      prev: link != null ? String(link).slice(0, 80) : (prev ? prev.prev || null : null), lanes: Array.isArray(lanes) ? lanes.filter((l) => quotaModel.isLaneKey(l)).slice(0, 8) : (prev ? prev.lanes || [] : []) };   // r8829: where its link stood; the parts it carries
    const ks = Object.keys(tries); while (ks.length > TRIES_KEEP) delete tries[ks.shift()];
    save({ act: true });
    return true;
  }
  function clearTry(key, markAt) {
    const c = state.claims[String(key || '')];
    if (!c || !c.tries || !c.tries[String(markAt)]) return false;
    delete c.tries[String(markAt)]; if (!Object.keys(c.tries).length) delete c.tries;
    save({ act: true });
    return true;
  }
  /** (主开发 r8829) THE ROW's ONE RECORD of its mark's try: what the row says, said once and kept (a restart changes no sentence); its
   *  Dismiss and the undo take it off with everything else of the mark. → true | false (held) */
  function noteTryRow(key, row) {
    if (isHeld()) return false;
    const k = String(key || '');
    if (!KEY_RE.test(k) || !isObj(row) || !ROW_KINDS.has(row.kind)) return false;
    state.rows[k] = rowOf({ ...row, at: finite(row.at) > 0 ? row.at : now() });
    save({ act: true }); changed(k);
    return true;
  }
  /** the row's record as it stands (a day at most) → { kind, at, why?, title?, words?, limit?, none? } | null */
  function tryRowOf(key) {
    const r = state.rows[String(key || '')];
    return r && now() - (Number(r.at) || 0) <= ROW_KEEP_MS ? { ...r } : null;
  }
  /** (主开发 r8808 (10) / r8810 (b)) A SERVED TRY CONFIRMS: every lane in `lanes` still claimed with the try's own stamp `markAt` gets `servedAt`
   *  (the claim's lanes then stand as a FACT the pool's door lays on for every reader, until a reading of that lane speaks) and ONE outcome
   *  'served' (no number: nobody read one). A lane a reading settled meanwhile keeps that reading's word. → the lanes confirmed */
  function confirmLanes(key, lanes, markAt, at = now()) {
    const k = String(key || ''), c = state.claims[k];
    if (!c || isHeld()) return [];
    const done = [];
    for (const l of Array.isArray(lanes) ? lanes : []) {
      const e = c.lanes && c.lanes[l];
      if (!e || !(Number(e.at) >= Number(markAt))) continue;   // settled meanwhile: its own word stands — re-marked during the try: the same claim (r8829 (3))
      e.servedAt = at; done.push(l);
      (state.outcomes[k] = (state.outcomes[k] || []).filter((o) => o.lane !== l)).push({ lane: l, state: 'served', readAt: at, usedPct: null, claimedAt: e.at, ...(e.name ? { name: e.name } : {}) });
    }
    if (done.length) { save({ act: true }); changed(k); }
    return done;
  }
  /** (主开发 r8829 (4)) A SENT TRY ANSWERED NOTHING for these parts: each still claimed under the try's stamp (or a newer one) is marked tried —
   *  the mark's one proof is spent ON DISK, so no wall or start sends a second by itself after a restart either; a person's press still
   *  tries it, and a new mark of the part starts clean. → the lanes marked */
  function noteTried(key, lanes, markAt, at = now()) {
    const k = String(key || ''), c = state.claims[k];
    if (!c || isHeld()) return [];
    const done = [];
    for (const l of Array.isArray(lanes) ? lanes : []) { const e = c.lanes && c.lanes[l]; if (e && Number(e.at) >= Number(markAt) && !e.servedAt) { e.triedAt = at; done.push(l); } }
    if (done.length) save({ act: true });
    return done;
  }
  /** the try of the mark as it stands (its newest stamp) → { markAt, at, sid, sentAt } | null */
  function tryOf(key) {
    const c = state.claims[String(key || '')];
    if (!c || !c.tries) return null;
    const stamps = Object.values(c.lanes || {}).map((e) => Number(e.at)).sort((a, b) => b - a);
    for (const at of stamps) { const x = c.tries[String(at)]; if (x) return { markAt: at, ...x }; }
    return null;
  }
  /** What the surfaces draw: per key, the lanes still claimed ({lane: at}) and the outcomes kept for the note. */
  function forClients() {
    prune();
    const out = {};
    for (const [k, c] of Object.entries(state.claims)) out[k] = { lanes: Object.fromEntries(Object.entries(c.lanes || {}).map(([l, e]) => [l, Number(e.at) || 0])), outcomes: [] };
    for (const [k, list] of Object.entries(state.outcomes)) (out[k] = out[k] || { lanes: {}, outcomes: [] }).outcomes = list.slice();
    return out;
  }
  /** Is any of these accounts claimed now? (the pool asks before it weighs whether a claim decided a placement) */
  const anyClaimed = (ids) => (Array.isArray(ids) ? ids : []).some((id) => !!state.claims[String(id)]);
  return {
    claim, viewOf, settle, noteLanesRead, dismiss, withdraw, noteTry, clearTry, tryOf, noteTryRow, tryRowOf, noteTried, confirmLanes, forClients, noteResetSeen, noteFallHeld, persisted, anyClaimed, file,
    // r3003 (b): the hold — the person's words while held (null: read), its facts, a torn lift's copy, one read again
    unreadWords: () => (hold ? hold.words() : null), heldFacts: () => (hold ? hold.held() : null), tornCopy: () => { const t = hold && hold.torn(); return t ? t.copy : null; }, readAgain: () => (hold ? hold.again() : Promise.resolve(false)),
    get: (key) => state.claims[String(key)] || null,
    outcomesOf: (key) => (state.outcomes[String(key)] || []).slice(),
    onChange: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    onClaim: (fn) => { claimListeners.add(fn); return () => claimListeners.delete(fn); },
    setKnown: (fn) => { if (typeof fn === 'function') isKnown = fn; },
    setNameOf: (fn) => { if (typeof fn === 'function') nameFn = fn; },
    nameOf: (k) => { try { return nameFn ? nameFn(k) : null; } catch { return null; } },
    flush: () => persisted(),   // whatever is owed is on disk (the writer's next write of this file)
  };
}

module.exports = { create, at, sanitize, MAX_AGE_MS, OUTCOME_KEEP_MS };
