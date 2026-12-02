'use strict';
/**
 * B-5ab4 step 3A — THE EARLIER-MESSAGES WALK's ONE WRITER (lane lg-providers, 主开发 r7394 / r7395). PURE: no clock (the
 * caller hands `now`), no store, no adapter, no request — this module names no vendor and builds nothing that reaches one.
 *
 * `walkNext(state, event, {now, gapMs})` → `{state, effect, say, log}`: the next state of ONE account's walk and the ONE
 * effect the engine performs next (src/server/channels-engine.js walkPump, this function's only caller). The state IS the
 * account record's `walk` (v: 2): the phase and its why, a wait's end, the account's ladders and each conversation's own
 * counters all live there, so a hub restart keeps the vendor's own wait and every ladder (a restart inside a wait looks
 * again only at its end).
 *
 *   phase    running | wait (why, until, key: the conversation a pause belongs to) | hold (why: a record door — the person's
 *            setting, the account, the vault, the store, the sign-in — woken by a fact or a press) | ended (limit) |
 *            stopped (the person's stop) | done (every conversation of the scope ended)
 *   counts   done, all, failed (the conversations a failure or a refusal ended), fetched, oldestAt
 *   ladders  signIn (expired sign-ins in a row), saves (pages in a row this computer could not save)
 *   convs    { [convId]: {still, unread, fails, end?, until?} } (end: the conversation's end, marked until its own write lands;
 *            until: the conversation's OWN pause — never asked sooner, whatever wait the walk holds) — only while non-zero, at most BOUNDS.convsMax at once: past it the walk
 *            ENDS by «counters-full», said (a counter is never dropped in silence)
 *
 * A RECORD OF ANOTHER SHAPE (主开发 r7509 REQUIRED 3: a later version met after a roll-back, an unknown phase, a field that is no
 * object) is HELD IN PLACE: readWalk names it `foreign` (its why «record-unknown»), walkNext writes nothing over it, the
 * person's doors refuse by name. Only U1's older shape, KNOWN BY ITS OWN FIELDS, is mapped.
 *
 * EVENTS: press / stop (the person's), look / restart (the loop's), and the answers of the effects — hold, queue, head, page,
 * slow (a page's save past its deadline), failed (`late`: a flight that failed AFTER its deadline — the same failure road),
 * unwanted (the doors closed mid-step), endWritten, saveFailed (a write of this state did not land).
 * EFFECTS: readHold, readQueue, readHead(convId), call(convId, cursor), writeEnd(convId, code, words), later(ms), cancel,
 * none. An answer carries the walk's `at` and the step's `n`: an answer of an older step is read and dropped (the walk goes
 * on at its gap). The engine lands this state BEFORE an effect that reaches the vendor (a call): a write that did not land
 * is a failed save, and no call leaves.
 */

const V = 2;
const PHASES = Object.freeze(['running', 'wait', 'hold', 'ended', 'stopped', 'done']);
const LIVE = Object.freeze(['running', 'wait', 'hold']);
const PAUSES = Object.freeze([60e3, 5 * 60e3, 30 * 60e3]);
const BOUNDS = Object.freeze({
  holdMs: 15e3,                 // a hold or a short wait looks again after this
  signInHoldMs: 5 * 60e3,       // an expired sign-in waits this long before the next try
  pauses: PAUSES,               // a failure's pauses (one conversation's, or the account's failed saves); past the last: the end
  stillMax: 2,                  // pages in a row that landed nothing older end a conversation (no-progress)
  unreadMax: 3,                 // unread head reads in a row end a conversation (log-unread / log-not-messages)
  signInMax: 3,                 // expired sign-ins in a row END the walk
  vendorWaitMaxMs: 60 * 60e3,   // the vendor's own wait (Retry-After) is held at most this long
  convsMax: 64,                 // conversations that may carry a counter at once
  scopeMax: 200,                // conversations one window-scope walk names
  holdLookMaxMs: 5 * 60e3,      // a hold looks again at most this far apart
});
/** The longest wait the walk itself ever sets: an «until» read from the record further ahead is held at this bound, said once. */
const UNTIL_MAX_MS = Math.max(BOUNDS.vendorWaitMaxMs, BOUNDS.signInHoldMs, BOUNDS.holdMs, ...PAUSES);
/** The record doors: a HOLD (woken by a fact or a press) — every other why is a WAIT with its end. */
const HOLD_WHYS = Object.freeze(['not-supported', 'disabled', 'bounds', 'index-held', 'vault-locked', 'sign-in']);
/** The account's waits: a page that comes meanwhile (a step already out) never lifts them before their end. */
const ACCOUNT_WAITS = Object.freeze(['vendor-limit', 'sign-in', 'not-saved', 'vault-locked', 'account-changed']);
const NONE = Object.freeze({ kind: 'none' });
/** The why of a record of another shape, held in place (r7509 REQUIRED 3). */
const FOREIGN_WHY = 'record-unknown';

const num = (x, d = 0) => (x !== null && x !== undefined && x !== '' && Number.isFinite(Number(x)) ? Number(x) : d);
const isLive = (s) => !!s && LIVE.includes(s.phase);
const inScope = (s, c) => s.scope === 'account' || (s.scope && Array.isArray(s.scope.convs) && s.scope.convs.includes(String(c)));
const clone = (s) => (s ? JSON.parse(JSON.stringify(s)) : s);
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const scopeKnown = (sc) => sc === 'account' || (isObj(sc) && Array.isArray(sc.convs));
const countish = (x) => x === undefined || x === null || Number.isFinite(Number(x));
/** U1's older shape, KNOWN BY ITS OWN FIELDS: no version, a boolean `on`, a scope, its counts object — and none of v2's own. */
const olderShape = (w) => w.v === undefined && typeof w.on === 'boolean' && scopeKnown(w.scope) && isObj(w.convs) && ['done', 'all', 'failed'].every((k) => countish(w.convs[k]))
  && w.phase === undefined && w.counts === undefined && w.step === undefined;
/** The v2 shape: its version, a known phase, a scope, its counts — and every object field an object. */
const v2Shape = (w) => w.v === V && PHASES.includes(w.phase) && scopeKnown(w.scope) && isObj(w.counts)
  && ['convs', 'step', 'limit', 'facts'].every((k) => w[k] === undefined || w[k] === null || isObj(w[k]));
/** A record of another shape: held in place, its why said; never live, never written over. */
function foreignOf(w) {
  const seen = isObj(w) ? `v ${JSON.stringify(w.v === undefined ? null : w.v)}, phase ${JSON.stringify(w.phase === undefined ? null : w.phase)}` : Array.isArray(w) ? 'a list' : `a ${typeof w}`;
  return {
    v: V, foreign: true, seen, on: false, by: null, at: null, scope: 'account', phase: 'hold', why: FOREIGN_WHY, since: null, until: null, key: null, facts: null,
    limit: null, doneAt: null, endedAt: null, counts: { done: 0, all: 0, failed: 0, fetched: 0, oldestAt: null }, signIn: 0, saves: 0, convs: {}, step: { convId: null, n: 0 },
  };
}

function scopeOf(w) {
  return w && w.scope === 'account' ? 'account' : { convs: Array.isArray(w && w.scope && w.scope.convs) ? w.scope.convs.map(String).slice(-BOUNDS.scopeMax) : [] };
}

/** A NEW walk (a press on a walk that is not on): its `n` goes on from the record's, so an answer of the old walk is stale. */
function fresh(t, by, scope, prev) {
  // 主开发 r7958 (3): THE VENDOR's OWN TIME OUTLIVES A STOP AND A START — it is the ACCOUNT's (`vendorUntil`, kept on the record
  // whatever the walk does): a walk started inside it starts IN that wait and says so; a press never sends a call before it
  const vu = num(prev && prev.vendorUntil) > t ? Math.min(num(prev.vendorUntil), t + UNTIL_MAX_MS) : null;
  return {
    v: V, on: true, by: by || 'owner', at: t, scope, phase: vu ? 'wait' : 'running', why: vu ? 'vendor-limit' : null, since: vu ? t : null, until: vu, key: null, facts: null,
    limit: null, doneAt: null, endedAt: null, counts: { done: 0, all: 0, failed: 0, fetched: 0, oldestAt: null },
    signIn: 0, saves: 0, convs: {}, step: { convId: null, n: num(prev && prev.step && prev.step.n) + 1 }, vendorUntil: vu,
  };
}

/** THE READER: the record's walk in the v2 shape, or null (no walk). U1's older shape (known by its own fields) is read once —
 *  on: true reads as running (its wait word is said again by the next look), a limit as ended, doneAt as done, anything else as
 *  stopped; its counts are carried, its ladders start at zero. ANY OTHER SHAPE is `foreign` (r7509 REQUIRED 3): held in place.
 *  The writer writes only v: 2. */
function readWalk(w) {
  if (w === undefined || w === null) return null;
  if (!isObj(w) || !(v2Shape(w) || olderShape(w))) return foreignOf(w);
  const v2 = w.v === V;
  const c = v2 ? (w.counts || {}) : { done: w.convs && w.convs.done, all: w.convs && w.convs.all, failed: w.convs && w.convs.failed, fetched: w.fetched, oldestAt: w.oldestAt };
  let phase;
  if (v2 && PHASES.includes(w.phase)) phase = w.phase;
  else if (w.on === true) phase = 'running';
  else if (w.limit) phase = 'ended';
  else if (num(w.doneAt) > 0) phase = 'done';
  else phase = 'stopped';
  const waits = phase === 'wait' || phase === 'hold';
  const convs = {};
  if (v2 && w.convs && typeof w.convs === 'object') {
    for (const [id, x] of Object.entries(w.convs)) {
      const e = { still: num(x && x.still), unread: num(x && x.unread), fails: num(x && x.fails) };
      if (isObj(x && x.end)) e.end = { code: x.end.code ? String(x.end.code).slice(0, 40) : null, words: String(x.end.words || '').slice(0, 300) };   // the conversation's end, marked (r7509 / r7581)
      if (num(x && x.until) > 0) e.until = num(x.until);   // its own pause (r7581)
      if (e.still || e.unread || e.fails || e.end || e.until) convs[id] = e;
    }
  }
  return {
    v: V, on: LIVE.includes(phase), by: w.by || null, at: num(w.at) || null, scope: scopeOf(w), phase,
    why: v2 && waits ? (w.why ? String(w.why) : null) : null, since: v2 && waits ? (num(w.since) || null) : null,
    until: v2 && phase === 'wait' ? (num(w.until) || null) : null, key: v2 && phase === 'wait' && w.key ? String(w.key) : null,
    facts: v2 && waits && w.facts && typeof w.facts === 'object' ? { ...w.facts } : null,
    limit: w.limit && typeof w.limit === 'object' ? { code: String(w.limit.code || ''), words: String(w.limit.words || ''), at: num(w.limit.at) || null } : null,
    doneAt: num(w.doneAt) || null, endedAt: num(w.endedAt) || null,
    counts: { done: num(c.done), all: num(c.all), failed: num(c.failed), fetched: num(c.fetched), oldestAt: num(c.oldestAt) || null },
    signIn: v2 ? num(w.signIn) : 0, saves: v2 ? num(w.saves) : 0, convs,
    step: { convId: v2 && w.step && w.step.convId ? String(w.step.convId) : null, n: v2 && w.step ? num(w.step.n) : 0 },
    vendorUntil: v2 ? (num(w.vendorUntil) || null) : null,   // r7958 (3): the vendor's own time, the ACCOUNT's — outlives a stop and a start
  };
}

function setRunning(s) { s.phase = 'running'; s.on = true; s.why = null; s.since = null; s.until = null; s.key = null; s.facts = null; }
function setWait(s, t, why, ms, key = null, facts = null) {
  const same = s.phase === 'wait' && s.why === why;
  s.phase = 'wait'; s.on = true; s.why = why; s.since = same && s.since ? s.since : t; s.until = t + ms; s.key = key; s.facts = facts;
  if (why === 'vendor-limit') s.vendorUntil = s.until;   // r7958 (3): the vendor's time, kept past this walk
  return { kind: 'later', ms };
}
function setHold(s, t, why, ms, facts) {
  const same = s.phase === 'hold' && s.why === why;
  s.phase = 'hold'; s.on = true; s.why = why; s.since = same && s.since ? s.since : t; s.until = null; s.key = null; s.facts = facts || null;
  return { kind: 'later', ms: Math.min(Math.max(1000, ms), BOUNDS.holdLookMaxMs) };
}
function setEnded(s, t, code, words) {
  s.phase = 'ended'; s.on = false; s.why = null; s.since = null; s.until = null; s.key = null; s.facts = null;
  s.limit = { code, words: String(words || code).slice(0, 400), at: t }; s.endedAt = t; s.step = { convId: null, n: num(s.step && s.step.n) + 1 };
  return { kind: 'cancel' };
}
/** A conversation's counter, made when it is first needed — null past the map's bound (the caller ends the walk by name). */
function convEntry(s, c) {
  if (!s.convs[c]) { if (Object.keys(s.convs).length >= BOUNDS.convsMax) return null; s.convs[c] = { still: 0, unread: 0, fails: 0 }; }
  return s.convs[c];
}
function tidy(s, c) { const e = s.convs[c]; if (e && !e.still && !e.unread && !e.fails && !e.end && !e.until) delete s.convs[c]; }   // an entry carrying an end mark or its own pause is never tidied away (主开发 r7581)
/** An account wait still running: a step already out never lifts it before its end. */
const accountWaitAhead = (s, t) => s.phase === 'wait' && ACCOUNT_WAITS.includes(s.why) && num(s.until) > t;

/** THE STEP (its one exit, walkNext below, keeps the account's wait). Never throws; an event it does not know changes nothing. */
function stepOf(s0, ev, ctx = {}) {
  const t = num(ctx.now);
  const gap = Math.max(0, num(ctx.gapMs, BOUNDS.holdMs));
  const e = ev && typeof ev === 'object' ? ev : {};
  const s = clone(s0) || null;
  if (s && s.foreign) return { state: null, effect: NONE, say: false, log: null, refused: { code: FOREIGN_WHY, words: `this account's walk record is of a shape this version does not read (${s.seen}) — it is kept as it is, and nothing is fetched` } };   // r7509 REQUIRED 3: never written over
  const out = (state, effect, say = false, log = null) => ({ state, effect: effect || NONE, say: !!say, log });
  const end = (state, code, words) => out(state, setEnded(state, t, code, words), true);
  const over = (state) => end(state, 'counters-full', `more than ${BOUNDS.convsMax} conversations carry a pending count at once — the walk ended there; fetching again starts it anew`);
  const notSaved = (state, words) => {
    state.saves = num(state.saves) + 1;
    if (state.saves > PAUSES.length) return end(state, 'not-saved', `the earlier messages came but could not be saved on this computer ${state.saves} times in a row — the walk ended there (${words})`);
    return out(state, setWait(state, t, 'not-saved', PAUSES[state.saves - 1]), true);
  };
  // 主开发 r7581 (1): A CONVERSATION's COUNTER LIVES UNTIL ITS END's OWN WRITE — the end is MARKED on it (and kept by tidy) in this
  // write, the end reaches the index in the next, endWritten drops the counter: a kill between the two finds the mark at the next
  // head step and writes the end again, asking nothing — never a ladder started again from nought
  const endConv = (c, code, words, afterCall, say = true) => {
    const e0 = s.convs[c];
    if (e0) { e0.end = { code: code || null, words: String(words || '').slice(0, 300) }; delete e0.until; }
    return out(s, { kind: 'writeEnd', convId: c, code: code || null, words: code ? words : null, afterCall, at: s.at, n: s.step.n }, say);
  };
  // 主开发 r7581 (2) (3): a failure's pause is the CONVERSATION's OWN, kept on its counter — never asked sooner than it, whatever wait
  // the walk holds meanwhile (a hold, an account's shorter wait, another conversation's pause)
  const pauseConv = (cv, ms) => { cv.until = t + ms; return ms; };

  // ── THE PERSON's EVENTS: applied whatever is in flight (a stop lands before any further request of the walk) ──
  if (e.type === 'press') {
    const conv = e.scope && typeof e.scope === 'object' && e.scope.convId ? String(e.scope.convId) : null;
    if (!isLive(s)) { const f = fresh(t, e.by, conv ? { convs: [conv] } : 'account', s); return out(f, f.phase === 'wait' ? { kind: 'later', ms: num(f.until) - t } : { kind: 'readHold' }, true); }   // r7958 (3): inside the vendor's time the new walk waits it
    if (!conv) s.scope = 'account';
    else if (s.scope !== 'account') s.scope = { convs: [...new Set([...s.scope.convs, conv])].slice(-BOUNDS.scopeMax) };
    if (s.phase === 'wait' && s.key) { if (s.convs[s.key]) { delete s.convs[s.key].until; tidy(s, s.key); } setRunning(s); return out(s, { kind: 'later', ms: gap }, true); }   // a press lifts ONE conversation's pause (its own with it), never an account wait
    if (s.phase === 'hold') return out(s, { kind: 'readHold' }, true);   // r7509 REQUIRED 5: a press on a HELD walk looks now (a hold is woken by a fact or a press)
    return out(s, NONE, true);   // the walk goes on at its own pace: a second press keeps the gap between steps
  }
  if (e.type === 'stop') {
    if (!isLive(s)) return out(s, NONE);
    const c = e.convId ? String(e.convId) : null;
    if (c && s.scope === 'account') return out(s, NONE);   // a window's stop inside the account's walk is refused at the door
    if (c) {
      const left = s.scope.convs.filter((x) => x !== c);
      if (left.length) {
        s.scope = { convs: left };
        delete s.convs[c];
        if (s.step.convId === c) s.step = { convId: null, n: s.step.n + 1 };   // its answers in flight are stale from now on
        if (Number.isFinite(Number(e.left)) && e.left !== null) s.counts.all = num(e.left) + s.counts.done;
        if (s.phase === 'wait' && s.key === c) { setRunning(s); return out(s, { kind: 'later', ms: gap }, true); }   // its own pause leaves with it
        return out(s, NONE, true);
      }
    }
    s.phase = 'stopped'; s.on = false; s.why = null; s.since = null; s.until = null; s.key = null; s.facts = null; s.endedAt = t;
    s.step = { convId: null, n: s.step.n + 1 };
    return out(s, { kind: 'cancel' }, true);
  }

  if (!isLive(s)) return out(s, NONE);   // ended, stopped, done: no answer moves them
  const stale = (x) => num(x.at) !== num(s.at) || num(x.n) !== num(s.step.n) || (x.convId !== undefined && String(x.convId) !== String(s.step.convId));
  const goOn = () => out(s, { kind: 'later', ms: gap });   // a stale answer: the walk goes on at its gap (never stalls)

  if (e.type === 'look' || e.type === 'restart') {
    if (s.phase === 'wait' && !(num(s.until) > 0)) {   // r7958: a wait whose end cannot be read is held at the bound — «not read» is never «no wait»
      s.until = t + UNTIL_MAX_MS; s.facts = { ...(s.facts || {}), bounded: true };
      return out(s, { kind: 'later', ms: UNTIL_MAX_MS }, true, `a wait read from the record has no end that can be read — held at ${Math.round(UNTIL_MAX_MS / 60e3)} min`);
    }
    if (s.phase === 'wait') {
      const left = num(s.until) - t;
      if (left > UNTIL_MAX_MS) {   // a clock that went back, a damaged record: held at the bound, said once
        s.until = t + UNTIL_MAX_MS; s.facts = { ...(s.facts || {}), bounded: true };
        return out(s, { kind: 'later', ms: UNTIL_MAX_MS }, true, `a wait read from the record ended further ahead than the walk ever waits — held at ${Math.round(UNTIL_MAX_MS / 60e3)} min`);
      }
      if (left > 0) return out(s, { kind: 'later', ms: left });
    }
    return out(s, { kind: 'readHold' });   // its end passed (or a hold): ONE look
  }
  if (e.type === 'hold') {
    const a = e.answer;
    const was = `${s.phase}/${s.why}/${JSON.stringify(s.facts)}`;
    if (!a) { if (s.phase !== 'running') setRunning(s); return out(s, { kind: 'readQueue' }, was !== `${s.phase}/${s.why}/${JSON.stringify(s.facts)}`); }
    const why = String(a.why || 'held');
    const eff = HOLD_WHYS.includes(why) ? setHold(s, t, why, num(a.ms, 60e3), a.facts) : setWait(s, t, why, Math.max(1000, num(a.ms, BOUNDS.holdMs)), null, a.facts || null);
    return out(s, eff, was !== `${s.phase}/${s.why}/${JSON.stringify(s.facts)}`);
  }
  if (e.type === 'queue') {
    const keys = Array.isArray(e.keys) ? e.keys.map(String) : [];
    for (const id of Array.isArray(e.ended) ? e.ended.map(String) : []) if (s.convs[id] && s.convs[id].end) delete s.convs[id];   // r7863 (2): its end is in the index — the mark goes, never a slot held for good
    s.counts.done = num(e.done); s.counts.failed = num(e.failed); s.counts.all = keys.length + num(e.unwalked) + s.counts.done;
    if (!keys.length) {
      if (num(e.unwalked) > 0) return out(s, setWait(s, t, 'live-sync', BOUNDS.holdMs), true);   // every one left is one the poll has not walked
      s.phase = 'done'; s.on = false; s.why = null; s.since = null; s.until = null; s.key = null; s.facts = null; s.doneAt = t;
      s.step = { convId: null, n: s.step.n + 1 };
      return out(s, { kind: 'cancel' }, true);
    }
    s.step = { convId: keys[0], n: s.step.n + 1 };
    return out(s, { kind: 'readHead', convId: keys[0], at: s.at, n: s.step.n });
  }
  if (e.type === 'head') {
    if (stale(e)) return goOn();
    const c = String(e.convId), a = e.answer || {};
    const mark = s.convs[c] && s.convs[c].end;   // r7509 REQUIRED 2: a late failure's end, marked — written now, nothing asked
    if (mark) return endConv(c, mark.code, mark.words, true);
    if (a.exhausted) return endConv(c, null, null, false, false);   // a conversation that is gone ends now — never held by its own pause first (r7863)
    const own = s.convs[c] && num(s.convs[c].until);   // r7581 (2) (3): the conversation's own pause — never asked sooner
    if (own - t > UNTIL_MAX_MS) { s.convs[c].until = t + UNTIL_MAX_MS; return out(s, setWait(s, t, 'failed', UNTIL_MAX_MS, c), true, `a conversation's own pause read from the record ended further ahead than the walk ever waits — held at ${Math.round(UNTIL_MAX_MS / 60e3)} min`); }   // r7863: bounded as the walk's own wait is, said once
    if (own > t) return out(s, setWait(s, t, 'failed', Math.min(own - t, UNTIL_MAX_MS), c), true);
    if (own) { delete s.convs[c].until; tidy(s, c); }
    if (a.join) return out(s, setWait(s, t, 'page-landing', Math.max(1000, num(a.ms, BOUNDS.holdMs))), true);   // a page of it is still landing: no second request
    if (a.floor) return out(s, { kind: 'later', ms: Math.max(250, num(a.floor)) });
    if (a.unread) {
      const cv = convEntry(s, c); if (!cv) return over(s);
      cv.unread += 1;
      const notRec = a.unread === 'head-not-record';
      const code = notRec ? 'log-not-messages' : 'log-unread';
      if (cv.unread >= BOUNDS.unreadMax) {
        const words = notRec
          ? `this conversation's oldest stored line is not a message (${cv.unread} times in a row) — its walk ended there; nothing was asked`
          : `this conversation's stored messages could not be read (${a.unread}) ${cv.unread} times in a row — its walk ended there; nothing was asked`;
        return endConv(c, code, words, false);
      }
      return out(s, setWait(s, t, code, BOUNDS.holdMs, c), true);   // «not read» is never «none»: nothing asked, nothing marked read
    }
    if (s.convs[c]) { s.convs[c].unread = 0; tidy(s, c); }
    if (accountWaitAhead(s, t)) return out(s, { kind: 'later', ms: num(s.until) - t });
    const was = s.phase;
    if (s.phase !== 'running') setRunning(s);
    const r = a.record || null;
    return out(s, { kind: 'call', convId: c, cursor: r ? { at: num(r.at), vendorId: r.vendorId ? String(r.vendorId) : null } : null, at: s.at, n: s.step.n }, was !== 'running');
  }
  if (e.type === 'slow') {
    if (stale(e)) return goOn();
    return out(s, setWait(s, t, 'page-landing', BOUNDS.holdMs), true);
  }
  if (e.type === 'page') {
    if (stale(e)) return goOn();
    const c = String(e.convId), l = e.landed || {}, oldest = e.oldest || null;
    const appended = num(l.appended);
    const ol = l.oldestLanded && num(l.oldestLanded.at) > 0 ? l.oldestLanded : null;
    s.counts.fetched += appended;
    if (appended > 0 && ol && (!s.counts.oldestAt || num(ol.at) < s.counts.oldestAt)) s.counts.oldestAt = num(ol.at);
    s.signIn = 0; s.saves = 0;
    if (s.convs[c]) { s.convs[c].fails = 0; delete s.convs[c].until; tidy(s, c); }
    const hold = accountWaitAhead(s, t);   // an account wait that came meanwhile stands
    if (!hold && s.phase !== 'running') setRunning(s);
    if (l.exhausted) return endConv(c, null, null, true);
    const moved = appended > 0 && !!ol && (!oldest || num(ol.at) < num(oldest.at) || (num(ol.at) === num(oldest.at) && String(ol.vendorId) < String(oldest.vendorId)));
    if (moved && s.convs[c]) { s.convs[c].still = 0; tidy(s, c); }   // r7507: a page that moved ends a run of empty pages — «in a row», as U1
    if (moved) return out(s, { kind: 'later', ms: hold ? num(s.until) - t : gap }, true);
    const cv = convEntry(s, c); if (!cv) return over(s);
    cv.still += 1;
    if (cv.still >= BOUNDS.stillMax) {
      return endConv(c, 'no-progress', `${cv.still} pages in a row landed nothing older than the oldest message kept here — this conversation's walk ended there`, true);
    }
    return out(s, { kind: 'later', ms: hold ? num(s.until) - t : gap });
  }
  if (e.type === 'failed') {
    if (e.late ? num(e.at) !== num(s.at) : stale(e)) return e.late ? out(s, NONE) : goOn();
    const c = e.convId ? String(e.convId) : null, code = String(e.code || 'vendor-error'), d = e.detail || {}, words = String(e.words || code).slice(0, 300);
    if (code === 'missing-scope') return end(s, 'missing-scope', words);
    if (code === 'rate-limited') return out(s, setWait(s, t, 'vendor-limit', Math.min(Math.max(BOUNDS.holdMs, num(d.retryAfterSec) * 1000), BOUNDS.vendorWaitMaxMs)), true);
    if (code === 'auth-expired') {
      s.signIn = num(s.signIn) + 1;
      if (s.signIn >= BOUNDS.signInMax) return end(s, 'sign-in', `the sign-in expired ${s.signIn} times in a row — sign in again, then fetch the earlier messages again (${words})`);
      return out(s, setWait(s, t, 'sign-in', BOUNDS.signInHoldMs), true);
    }
    if (code === 'older-not-saved') return notSaved(s, words);
    if (code === 'vault-locked' || code === 'account-changed') return out(s, setWait(s, t, code, BOUNDS.holdMs), true);
    if (!c || !inScope(s, c)) return e.late ? out(s, NONE) : goOn();
    const cv = convEntry(s, c); if (!cv) return over(s);
    if (e.late) {
      // r7509 REQUIRED 2: a failure that settles AFTER the flight's deadline takes the SAME ladder. It comes from outside the chain
      // (a step may be in flight), so its END is MARKED on the counter and the conversation's next head step writes it, asking
      // nothing; its pause is set; the step's number moves on (an answer still in flight of it is read as stale)
      s.step = { convId: c, n: s.step.n + 1 };
      cv.fails += 1;
      if (code === 'forbidden' || code === 'not-found' || cv.fails > PAUSES.length) { cv.end = { code, words }; delete cv.until; return out(s, { kind: 'later', ms: 0 }, true); }
      const ms = pauseConv(cv, PAUSES[cv.fails - 1]);   // r7581 (2): its own pause, whatever the walk holds
      if (s.phase === 'hold' || accountWaitAhead(s, t)) return out(s, NONE, true);   // the hold or the account's wait stands; the conversation's own pause is read at its head step
      return out(s, setWait(s, t, 'failed', ms, c), true);
    }
    if (code === 'forbidden' || code === 'not-found') return endConv(c, code, words, true);
    cv.fails += 1;
    if (cv.fails > PAUSES.length) return endConv(c, code, words, true);
    return out(s, setWait(s, t, 'failed', pauseConv(cv, PAUSES[cv.fails - 1]), c), true);
  }
  if (e.type === 'unwanted') {
    if (stale(e)) return goOn();
    return out(s, { kind: 'later', ms: gap });   // a door closed mid-step (a setting, the account, the store): the next look's hold says which — never at once (a door the hold did not see would spin)
  }
  if (e.type === 'endWritten') {
    if (stale(e)) { const cv = s.convs[String(e.convId)]; if (num(e.at) === num(s.at) && cv && cv.end) delete s.convs[String(e.convId)]; return goOn(); }   // r7863 (2): its end LANDED (this answer comes after the index write) — a late failure that moved the step never keeps the mark
    delete s.convs[String(e.convId)];
    s.counts.done += 1; if (e.code) s.counts.failed += 1;
    s.step = { convId: null, n: s.step.n };
    return out(s, { kind: 'later', ms: e.afterCall ? gap : 0 }, true);
  }
  if (e.type === 'saveFailed') return notSaved(s, String(e.words || 'a write of the walk did not land'));
  return out(s, NONE);
}

/**
 * THE ACCOUNT's WAIT IS KEPT (主开发 r7863), at the ONE place the writer hands out its state: a wait of the ACCOUNT that is still ahead
 * (the vendor's own time above all) is NEVER replaced by a shorter wait and NEVER cleared by a step that did not end it — a head step's
 * own pause, a hold read with no answer, a page still landing, an unread head, an answer of a step already out. Only its own end (the
 * look at it), a person's stop, or the walk's end moves it; a person's press keeps it (r7509: a press lifts a conversation's pause,
 * never an account's wait). What such a step wrote on a conversation's counter stays; its effect becomes the look at the wait's end.
 */
function walkNext(s0, ev, ctx = {}) {
  const r = stepOf(s0, ev, ctx);
  const type = ev && typeof ev === 'object' ? ev.type : null;
  const t = num(ctx.now);
  if (!r || !r.state || type === 'press' || type === 'stop' || !s0 || s0.foreign || !accountWaitAhead(s0, t) || !isLive(r.state)) return r;
  const ahead = Math.min(num(s0.until), t + UNTIL_MAX_MS);
  const s = r.state;
  if (accountWaitAhead(s, t) && num(s.until) >= ahead) return r;   // a wait of the account as long or longer stands
  const heldWhy = s.phase === 'hold' && s.why ? String(s.why) : null;   // r7958: a hold's own cause (turned off, the vault) is said; the wait stands
  s.phase = 'wait'; s.on = true; s.why = s0.why; s.since = s0.since; s.until = ahead; s.key = s0.key || null; s.facts = s0.facts ? { ...s0.facts } : null;
  if (heldWhy) s.facts = { ...(s.facts || {}), held: heldWhy };
  if (num(s0.until) > ahead) s.facts = { ...(s.facts || {}), bounded: true };
  const eff = r.effect || NONE;
  const keep = eff.kind === 'writeEnd' || eff.kind === 'none' || (eff.kind === 'later' && num(eff.ms) >= ahead - t);   // an end written asks nothing; a later look as late stands
  return { ...r, state: s, effect: keep ? eff : { kind: 'later', ms: ahead - t }, say: true };
}

/** The record as the card and the routes read it (U1's view's keys kept; + phase, waitingUntil). */
function viewOf(s) {
  if (!s) return null;
  const waits = s.phase === 'wait' || s.phase === 'hold';
  const f = waits && s.facts ? s.facts : null;
  return {
    on: !!s.on, by: s.by || null, at: num(s.at) || null, scope: s.scope === 'account' ? 'account' : { convs: s.scope.convs.slice() }, phase: s.phase,
    convs: { done: num(s.counts.done), all: num(s.counts.all), failed: num(s.counts.failed) }, oldestAt: num(s.counts.oldestAt) || null, fetched: num(s.counts.fetched),
    waitingSince: waits ? (num(s.since) || null) : null, waitingWhy: waits ? (s.why || null) : null, waitingUntil: s.phase === 'wait' ? (num(s.until) || null) : null,
    waitingFacts: f ? { free: num(f.free) || null, floor: num(f.floor) || null, unread: !!f.unread, bounded: !!f.bounded, held: f.held ? String(f.held) : null } : null,
    limit: s.limit ? { code: s.limit.code, words: s.limit.words, at: s.limit.at } : null, doneAt: num(s.doneAt) || null, endedAt: num(s.endedAt) || null,
    foreign: !!s.foreign,
  };
}

/** r7509 REQUIRED 6 (the ten lines' item 4): which writes of a step are DURABLE (awaited to the disk) — a state that chooses a CALL
 *  (the landed law, unchanged), and a change of more than a count: the walk's identity, its phase and why (since, until, key,
 *  facts), its ends, its ladders, a conversation's counter. The counts and the step's own number ride a PACED write. */
const LAND_KEYS = Object.freeze(['v', 'on', 'by', 'at', 'scope', 'phase', 'why', 'since', 'until', 'key', 'facts', 'limit', 'doneAt', 'endedAt', 'signIn', 'saves', 'convs', 'vendorUntil']);
function mustLand(before, after, effect) {
  if (!after) return false;
  if (effect && effect.kind === 'call') return true;
  if (!before) return true;
  const j = (x) => JSON.stringify(x === undefined ? null : x);
  return LAND_KEYS.some((k) => j(before[k]) !== j(after[k]));
}

module.exports = { walkNext, readWalk, viewOf, fresh, mustLand, accountWaitAhead, V, PHASES, LIVE, BOUNDS, UNTIL_MAX_MS, HOLD_WHYS, ACCOUNT_WAITS, FOREIGN_WHY, LAND_KEYS };
