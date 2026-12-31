'use strict';
/**
 * A WINDOW'S BROWSER GOES ALONG WITH THE CONVERSATION BEGUN IN IT (row B-8656, part three; the owner's word, 主开发 r18314 / r18328) — ORCH over the
 * PURE rule src/browser-goes-on.js: read its head first. src/server/window-standing.js says what happens to the window, in the turn it happens:
 *
 *   lets(s, n, how)       the conversation of now is let go, before its fields are emptied: a key that its start only owed is noted in the fact `n`, and what it
 *                         had asked a person about its browser is over, in that moment (`left`; none where the window ends: `how.ending`)
 *   begins(id, s, n, x)   `x`, proven begun here, is the window's own from this turn on → what the window's record takes of it, in the one patch of its ids,
 *                         or null: there is no browser to take along. NOBODY HAS SPOKEN TO IT YET (no `word`): the step WAITS (主开发 r18431). The window keeps the browser in hand and shows
 *                         it as that one's, and whose it is stays as it was: the last one's that somebody spoke to, with its note, its pick, its leases and its lists
 *   spoken(id, s)         somebody speaks to the one the window has: a person's message, a wake, a job's word, an answer of its program (a press on a setting is none). The step that waited is followed; where another window
 *                         has that browser in hand by then it is dropped, and the browser stays the last one's
 *   landed(id, s, done)   …that patch: `done` = its landing. ON THE DISK FIRST, THEN THE REST: the bindings, the note in the browser's folder, its row in
 *                         the kept list, each made again from the record's steps alone at a start of the hub (`atStart`, `followed`)
 *   apart(s, n, why)      another conversation runs here, not begun in the window as far as anybody can tell: the browser stays with the one that was left,
 *                         and the window drops it → what the record takes, or null. (A paired machine's program has the key in its environment: that window
 *                         keeps it in use until its program ends.) Where nobody can tell yet, nothing changes: the window keeps the browser in hand
 *   back(s)               the program is back in the one before: that one has its browser in the window again → as `apart`
 *   aside(s) · home(s, p)  the window goes on with an older conversation, as itself (row B-0848, step two): what stood by for the way back is handed to who asks, to be kept with that · it goes home: the browser that the older one had in it is
 *                         dropped, and what stood by stands by again, for the `back` behind it → what the record takes, or null
 *   ends(id, s)           the window ends. A step that waits is over with it: nothing has moved, and nothing is taken back. One thing is remembered, by this hub alone: the step itself, for the moment that
 *                         conversation is started once more, by a Restart or from the window that still shows it: `opens(x)`, asked before a start of `x` looks for its key → the step, or null.
 *                         The new window has that browser in hand then, and the step, which waits on
 *   leaving(x)            `x` is opened again, or forked, while its browser waits so in the window it was left in → that step: what a person had picked for `x` by then, and not since, is its own under its new key
 *
 * THE DISK REFUSES THE PATCH, twice in a row: nothing has moved. The browser stays the one's before, the journal says so, the window drops it and the new
 * conversation makes its own at its first use. A disk that is slow has not refused: the step waits for its answer. A store that is not read yet: the step is
 * owed, and judged as it reads (browser-bindings.js goesOn).
 * NOTHING HERE CLOSES OR STARTS A BROWSER.
 */
const path = require('path');
const GO = require('../browser-goes-on.js');
const { RECORD } = require('../session-sides.js');
const { isBrowserKey } = require('../browser-profiles.js');
const { addressableId } = require('../claude-lock-capture.js');

const errWord = (e) => (e && e.code) || 'an error';
const APART = 'apart';   // `n.browser` of a window that is nobody: the browser stayed with the one before (else: the key that one's start owed it)
const LEFT = Object.freeze(['held', 'known', 'older', 'branch']);   // the ends of a chain (src/window-standing.js WHY) that say so; behind the others nobody knows yet (`no-file`: one that nobody has spoken to may have no file), or the next one only waits: the window keeps the browser in hand till it is known
const SLOW_MS = 5000, SLOW_ASKS = 12;   // while the record is on its way to a slow disk: looked at that often, and asked for once more at each twelfth look
/** the record's names of a window's browser, and the live fields they stand for */
const OF_BROWSER = Object.freeze(Object.keys(RECORD).filter((n) => n.startsWith('browser') && n !== 'browserWent'));
const fieldsOf = (s) => Object.fromEntries(OF_BROWSER.map((n) => [RECORD[n], s[RECORD[n]] ?? null]));

/**
 * WHICH PARTS OF WHICH BROWSERS' RECORDS are a window's, or a stopped conversation's (主开发 r18328 b: the one that was left shows what was done up to the clear, the next one what came after) → { key, keyFrom: 'session' | 'conversation' | null, parts, conversationId: whose they are | null }.
 * `key`: the browser it has now, else the last it had. `parts` as GO.inParts judges them. A window with a browser is asked by its OWN conversation: a copy that shows its source's name has none yet, and shows what was done in the browser it stands with.
 * That browser is the window's from its last step on also while the bindings do not say so yet (the step waits for a word, is being written, or the store cannot be read), and while nobody stands there from when that began.
 */
function partsOf({ session = null, conversationId = null, bindings = null } = {}) {
  const live = session && isBrowserKey(session._browserKey) ? session._browserKey : null, n = (session && session._nobody) || null;
  const cid = live ? addressableId(session) : conversationId || (session && (session.claudeSessionId || session.backendSessionId)) || null;
  let parts = [];
  if (cid && bindings) {
    try { if (typeof bindings.spansOf === 'function') parts = bindings.spansOf(cid); else { const k = bindings.lookup(cid); if (k) parts = [{ key: k, from: 0, until: null }]; } } catch { parts = []; }   // (the store is optional)
  }
  if (live && !parts.some((p) => p.key === live && p.until === null)) {
    const last = GO.wentOf(session._browserWent).filter((w) => w.key === live).pop();
    parts = [...parts, { key: live, from: Math.max(last ? last.at : 0, n && n.left ? Number(n.since) || 0 : 0), until: null }];
  }
  const now = parts.filter((p) => p.until === null).pop() || parts[parts.length - 1] || null;
  return { key: live || (now && now.key) || null, keyFrom: live ? 'session' : now ? 'conversation' : null, parts, conversationId: cid };
}

/** does the browser in this window wait for the first word to the conversation that the window shows */
const waits = (s) => { const o = s ? GO.openOf(s._browserWent) : null; return !!o && o.to === addressableId(s); };
/** nothing installed: no browser goes anywhere, as before */
const NONE = Object.freeze({ lets: () => { }, begins: () => null, spoken: () => { }, taken: () => { }, landed: () => { }, apart: () => null, back: () => null, aside: () => null, home: () => null, ends: () => { }, opens: () => null, holderOf: () => '', leaving: () => null, atStart: () => { }, followed: () => { } });
let installed = NONE;
const install = (one) => { installed = one || NONE; return installed; };
const current = () => installed;

/**
 * @param dataDir         the instance's data/
 * @param activeSessions  the live windows
 * @param bindings        the bindings' reader and writer (built here over dataDir when absent)
 * @param keptStore       () => the kept browsers' list, or null
 * @param patchMeta       (sockName, patch, opts) => its landing (session-stdout patchSessionMeta); `patchMeta.waits(sockName)`: is that record still on its way to the disk, and not refused by it
 * @param left            ({ key, before, again }) => what was asked of a person till `before`, over the browser of `key`, is over: its conversation was left (`again`: said once more at a start of the hub)
 * @param moved           ({ key, first, from, to, at, id, again, quiet }) => what hangs on the conversation and not on the key (wired by the hub; `first`: whose it was before the first of the steps that stand in the record; `at`: when it went along;
 *                        `quiet`: the pages are told once for all, by `changed`)
 * @param changed         ({ start }) => the pages are told anew which browser is whose (`start`: once, for all that was followed quietly)
 * @param beside          (conversation) => the key of the browser that it was given beside its own one for a run, or ''
 * @param picked          (key) => what a person has picked for the conversation of `key` now ({ pick, cap }, the keeper's `pickedOf`), or null: that cannot be read
 */
function create({ dataDir, activeSessions = new Map(), bindings = null, keptStore = () => null, patchMeta = null, left = () => { }, moved = () => { }, changed = () => { }, picked = () => null, beside = (x) => require('./browser-key.js').besideOf(activeSessions, x, true), note = null, now = Date.now, rest = (ms) => new Promise((r) => { const t = setTimeout(r, ms); if (t.unref) t.unref(); }), log = console } = {}) {
  if (!dataDir) throw new Error('browser-goes-on: dataDir is required');
  let store = bindings;
  const bound = () => store || (store = require('./browser-bindings.js').create({ dataDir, log })), noteOf = () => note || require('./browser-kept-note.js');
  const PARKED = new WeakMap();   // window → { at: what ran in it as its browser stayed with the one before, owed: `n.browser` till then, fields: what it dropped }: in memory alone, for the moment that one is proven after all, or the program goes back
  const LET_AT = new WeakMap();   // window → { at, key, has }: when its last conversation was let go, and what a person had picked for it by then: what comes later is the next one's, however long the proof of it takes
  const HELD = new Map(), HELD_MAX = 64;   // a conversation whose window ended with its browser in hand, before that was its own → the step to it: in memory alone, for a start of it once more
  const stands = (id, s) => !!s && activeSessions.get(id) === s, short = (cid) => String(cid).slice(0, 8);
  const keep = (id, s, patch) => { if (!s.sockName || typeof patchMeta !== 'function') return Promise.resolve(undefined); try { return Promise.resolve(patchMeta(s.sockName, patch, { owner: id, durable: true })).catch(() => false); } catch { return Promise.resolve(false); } };
  /** which conversation has `key`, and which key `x` has; `unread`: the store cannot be asked now */
  const whose = (key, x) => { const b = bound(); return b.state() === 'unknown' ? { unread: true, holder: '', own: '' } : { unread: false, holder: b.conversationOf(key), own: b.lookup(x) }; };
  const inUse = (key, but) => { for (const [, o] of activeSessions) if (o && o !== but && o._browserKey === key) return true; return false; };   // (one that only owes it browses with nothing: row B-d63b)

  /** the window has no browser in hand any more → what its record takes */
  function drops(s) {
    const patch = { browserKeyFor: null }; for (const n of OF_BROWSER) { s[RECORD[n]] = null; patch[n] = null; }
    s._browserHelpers = null; return patch;
  }
  /** …or, where its program has the key in its environment (a paired machine), it keeps it: the record says whose it is */
  const leaves = (s, whoseIs) => (s.host ? { browserKeyFor: whoseIs } : drops(s));
  /** …and has it again, where nobody else has taken it up since → what its record takes, or null */
  function takesBack(s, n = null, at = null) {
    const p = PARKED.get(s); PARKED.delete(s); if (!p || (at !== null && p.at !== at) || (p.fields && inUse(p.fields._browserKey, s))) return null;
    if (n) { if (p.owed) n.browser = p.owed; else delete n.browser; } if (!p.fields) return null;
    Object.assign(s, p.fields); return Object.fromEntries(OF_BROWSER.map((name) => [name, s[RECORD[name]]]));
  }

  const has = (key) => { try { return picked(key) || {}; } catch { return {}; } };
  function lets(s, n, { ending = false } = {}) {
    if (!s._browserKey && isBrowserKey(s._browserKeyOwed)) n.browser = s._browserKeyOwed;
    const at = now(), key = s._browserKey || n.browser; LET_AT.set(s, { at, key, has: !ending && isBrowserKey(key) ? has(key) : {} }); if (!ending && isBrowserKey(s._browserKey)) left({ key: s._browserKey, before: at });
  }
  function begins(id, s, n, x, { word = false } = {}) {
    const { was } = n, went = GO.wentOf(s._browserWent); if (!was || was === x) return null;   // (the first one of a window that a Restart began has what its own start got)
    const again = takesBack(s, n, x);
    if (n.browser === APART) return s._browserKey ? { browserKeyFor: whose(s._browserKey, x).holder || was } : null;   // (an older one ran in between. A paired machine's program browses on with the key of its environment, and that says whose it is)
    const last = went[went.length - 1], open = GO.openOf(went), key = s._browserKey || (isBrowserKey(n.browser) ? n.browser : '') || (last && last.to === was ? last.key : '') || bound().lookup(was);
    if (!isBrowserKey(key) || noteOf().isNotKept(key)) return again;
    const { unread, holder, own } = whose(key, x), from = open && open.key === key ? open.from : was;   // (`from`: the last one that somebody spoke to)
    if (own && own !== key) return s._browserKey ? leaves(s, holder || was) : null;   // it has one of its own (a record that never landed, and a start of the hub since): that one is found at its first use
    if (!unread && s._browserKey && holder && holder !== from && holder !== x && !GO.onItsWay(went, key, holder, from)) return again;   // this window has browsed with somebody else's (a program that named another conversation than the one it was asked for): nothing of `was` to take along
    if (!s._browserKey && (inUse(key, s) || !(Number(s.createdAt) > 0))) return null;   // (in use: the one that is left stands in another window too, and browses there)
    const let0 = LET_AT.get(s) || {};
    s._browserWent = GO.withStep(went, { key, from: was, to: x, at: let0.at || Number(s._letGoAt) || now(), ...(s._browserKey ? {} : { had: Number(s.createdAt) }),   // `had`: no browser stands in this window: one from before its start goes along, one its start only made up does not
      ...(word ? {} : { waits: true }), ...(let0.key === key ? let0.has : has(key)) });
    return { ...again, browserWent: s._browserWent, ...(s._browserKey ? { browserKeyFor: word ? x : from } : {}) };
  }
  function spoken(id, s) {
    if (!waits(s)) return;
    const l = GO.wentOf(s._browserWent), { waits: _w, ...step } = l.pop(); HELD.delete(step.to);
    if (inUse(step.key, s)) {   // (a window that was listed later than the one that opened the first conversation meanwhile: `taken` did not meet it)
      log.log?.(`[browser] ${id}: ${step.key} is in use in another window by now: it stays the browser of conversation ${short(step.from)}, and ${short(step.to)} makes its own at its first use`);
      stepOff(id, s, step); changed(); return;
    }
    s._browserWent = [...l, step];
    landed(id, s, keep(id, s, { browserWent: s._browserWent, ...(s._browserKey || s._browserKeyOwed ? { browserKeyFor: step.to } : {}) }));
  }
  /** window `s` has the browser of `key` in hand from now on (src/server/browser-key.js applyKey). Where it was opened for the one that has it, that one has it for good: no other waits for it any more, neither one that ended
   *  nor one whose window has not got it in hand (a disk that did not answer at its start) */
  function taken(s, key) {
    const its = GO.openOf(s._browserWent), over = (w) => !!w && w.key === key && !(its && its.to === w.to);
    for (const [y, w] of HELD) if (over(w)) HELD.delete(y);
    for (const [id, o] of activeSessions) { const w = o && o !== s && o._browserKey !== key ? GO.openOf(o._browserWent) : null; if (over(w)) stepOff(id, o, w); }
  }
  /** THE BROWSER DOES NOT GO ALONG AFTER ALL: this step of the window and those behind it are over. It stays the one's that it was, and the window drops it, where it has it in hand */
  function stepOff(id, s, { key, from, at }) {
    const l = GO.wentOf(s._browserWent).filter((w) => w.key !== key || w.at < at); s._browserWent = l.length ? l : null;
    keep(id, s, { ...(s._browserKey === key ? leaves(s, from) : {}), browserWent: s._browserWent });
  }

  const upTo = (s, step) => GO.dueOf(s._browserWent).filter((w) => w.key === step.key && w.at <= step.at);
  function landed(id, s, done) {
    const step = GO.wentOf(s._browserWent).pop(); if (!step || step.waits) return Promise.resolve();
    return Promise.resolve(done).then((ok) => onDisk(id, s, step, ok))
      .then((ok) => { if (ok === false && stands(id, s)) refused(id, s, step); else follow([{ id, s, steps: stands(id, s) ? upTo(s, step) : upTo(s, { key: step.key, at: Infinity }) }]); })   // (a window that ended meanwhile has no record any more: the bindings are the fact then)
      .catch((e) => { const cause = errWord(e); log.warn(`[browser] ${id}: whether ${step.key} goes along to conversation ${short(step.to)} was not settled (${cause}); a start of the hub reads its record again`); });
  }
  /** …the answer for that step: refused once, it is asked for once more. A slow disk refuses nothing: the store's door gives up on it after some ten seconds and goes on trying, and as long as it does the window waits with the browser in hand */
  async function onDisk(id, s, step, ok) {
    const waits = () => { try { return typeof patchMeta.waits === 'function' && patchMeta.waits(s.sockName) === true; } catch { return false; } };
    for (let looks = 0, twice = false; ok === false && stands(id, s) && upTo(s, step).length;) {
      const slow = waits(); if (slow && ++looks % SLOW_ASKS) { twice = false; await rest(SLOW_MS); continue; }
      if (twice && !slow) break;
      twice = true; ok = await keep(id, s, { browserWent: s._browserWent });
    }
    return ok;
  }
  function refused(id, s, step) {
    if (!upTo(s, step).some((w) => w.at === step.at)) return;   // (dropped already, with the step before it)
    log.warn(`[browser] ${id}: its record did not take that ${step.key} goes along to conversation ${short(step.to)}: it stays the browser of ${short(step.from)}, and the new one makes its own at its first use`);
    stepOff(id, s, step); changed();
  }
  /** the steps of these keys, on the disk: everything behind them, all in one go, and the pages told once. `its`: one row a window's steps of one key, { id, s, steps } (`s` null: that window is over) */
  function follow(its, { start = false, quiet = start } = {}) {
    const by = new Map(); for (const r of its) if (r.steps.length) by.set(r.steps[0].key, [...(by.get(r.steps[0].key) || []), r]); if (!by.size) return;
    let going = true, tell = false;
    const heard = (row) => {
      const l = by.get(row.key), steps = l.flatMap((r) => r.steps).sort((a, b) => a.at - b.at);
      try { if (row.is === 'moved' || row.is === 'stands') went(l[0].id, row, steps, { start, quiet: quiet || !going, again: start || row.is === 'stands' }); else for (const r of l) stays(r.id, r.s, row, steps); }
      catch (e) { const cause = errWord(e); log.warn(`[browser] ${row.key}: what goes along with it to conversation ${short(row.to)} did not all go (${cause}); a start of the hub does it again`); }
      if (!going) tellsLate(); else if (row.is !== 'stands') tell = true;   // (heard late, the lists were made before anybody could say whose it is: one that only stands is told as well)
    };
    for (const row of bound().goesOn([...by.values()].flat().flatMap((r) => r.steps), { heard })) if (row.is !== 'unread') heard(row);
    going = false; if (start || (tell && !quiet)) changed({ start });
  }
  let late = false;   // (the bindings were read only now: all that waited for them is heard in one turn, and the pages are told once behind it)
  const tellsLate = () => { if (late) return; late = true; Promise.resolve().then(() => { late = false; changed({ start: true }); }); };
  /** (`again`: that key stood there before) */
  function went(id, row, steps, { start, quiet, again }) {
    const last = steps[steps.length - 1];
    noteOf().goesOn(path.join(dataDir, 'browser-profiles'), row.key, steps).then((r) => { if (r && r.ok === false) log.warn(`[browser] ${row.key}: the note in its folder does not name conversation ${short(row.to)} yet (${r.code || 'not written'}); the next start of the hub writes it`); });
    const ks = keptStore(); if (ks && typeof ks.wentOn === 'function') ks.wentOn(row.key);
    if (start) left({ key: row.key, before: last.at, again: true });
    moved({ id, key: row.key, first: steps[0].from, from: last.from, to: row.to, at: last.at, again, quiet });
    // one of those before was opened again in a window of its own while nobody had spoken to the next one: it was given a browser for that run alone, and this is its own from here on, also where that window is over
    for (const x of new Set(steps.map((w) => w.from))) if (!bound().lookup(x)) {
      for (const [i, o] of activeSessions) if (o && isBrowserKey(o._browserKey) && o._browserKey !== row.key && addressableId(o) === x) keep(i, o, { browserKeyFor: x });
      bound().record(x, beside(x));
    }
  }
  /** …or it did not go: the record of the window `s` says so */
  function stays(id, s, row, steps) {
    if (!stands(id, s) || GO.wentOf(s._browserWent).some((w) => w.key === row.key && w.at > steps[steps.length - 1].at)) return;   // (the window has gone on once more since, and that write was the first to land: the last step judges them all, and the record keeps them)
    s._browserWent = GO.wentOf(s._browserWent).filter((w) => w.key !== row.key);
    const mine = s._browserKey === row.key, patch = { browserWent: s._browserWent.length ? s._browserWent : null };
    if (mine && row.is === 'has-own') Object.assign(patch, leaves(s, row.holder || steps[0].from)); else if (mine && row.holder) patch.browserKeyFor = row.holder;   // (whose it is: the fence in front of the one it does not belong to, src/server/browser-bindings.js)
    keep(id, s, patch);
  }

  function ends(id, s) {
    const step = GO.wentOf(s._browserWent).pop(); if (!step || s._browserKey !== step.key || whose(step.key, step.to).holder === step.to) return;
    HELD.delete(step.to); HELD.set(step.to, step); if (HELD.size > HELD_MAX) HELD.delete(HELD.keys().next().value);
  }
  function opens(x) {
    for (const [y, o] of HELD) if (o.from === x) HELD.delete(y);   // (the last one that somebody spoke to is opened again: it has its browser for good)
    const o = HELD.get(x); if (!o || inUse(o.key, null)) return null;
    const { unread, holder, own } = whose(o.key, x); return !own && (unread || holder === o.from) ? o : null;
  }
  /** whose the browser of `key` is while the window that has it in hand shows one that nobody has spoken to yet → that conversation, or '' */
  const holderOf = (key) => { for (const [, s] of activeSessions) { const o = s && s._browserKey === key ? GO.openOf(s._browserWent) : null; if (o && o.key === key) return o.from; } return ''; };
  /** …and asked by that conversation: the step that waits, with what was picked for `x` as it was left, or null (主开发 r18454: opened again meanwhile, it has that, and not what is picked in the window since) */
  const leaving = (x) => { for (const [, s] of activeSessions) { const o = s && isBrowserKey(s._browserKey) ? GO.openOf(s._browserWent) : null; if (o && o.from === x && o.key === s._browserKey) return o; } return null; };

  function apart(s, n, why) {
    if (!n || !n.left || n.browser === APART || !LEFT.includes(why)) return null;
    const drop = !!s._browserKey && !s.host; PARKED.set(s, { at: n.named, owed: n.browser || '', fields: drop ? fieldsOf(s) : null }); n.browser = APART;
    return drop ? drops(s) : null;
  }

  const aside = (s) => { const p = PARKED.get(s) || null; PARKED.delete(s); return p; };
  function home(s, p) { const patch = s._browserKey && !s.host ? drops(s) : null; if (p) PARKED.set(s, p); else PARKED.delete(s); return patch; }

  /** each key's own steps, in their order */
  const byKey = (list, id = '', s = null) => { const m = new Map(); for (const w of GO.dueOf(list)) m.set(w.key, [...(m.get(w.key) || []), w]); return [...m.values()].map((steps) => ({ id, s, steps })); };
  let ended = [];   // the steps of the windows whose program ended with the hub before, till the start has followed those of the ones that live
  /** A START OF THE HUB: what the records of ALL the windows say is followed again, in one go: a browser that went through several of them, by the time of each step, whichever record was read first (`only`: one window that was listed late, with the
   *  steps the others name for its browsers). And told once, at its end */
  function atStart(only = null) {
    const its = [...activeSessions].flatMap(([id, s]) => byKey(GO.wentOf(s && s._browserWent), id, s)), late = only ? new Set(its.filter((r) => r.id === only).map((r) => r.steps[0].key)) : null;
    if (!only) { its.push(...byKey(ended || [])); ended = null; }
    follow(late ? its.filter((r) => late.has(r.steps[0].key)) : its, { start: true });
  }
  /** …and the record of a window whose program ended meanwhile, before it is put away */
  function followed(meta) { const its = byKey(meta && meta.browserWent); if (ended) ended.push(...its.flatMap((r) => r.steps)); follow(its, { quiet: !!ended }); }

  /** none of these ends the step that asks it: a window goes on with its conversation whatever becomes of its browser */
  const safe = (what, fn) => (...a) => { try { return fn(...a); } catch (e) { const cause = errWord(e); log.warn(`[browser] a window's browser did not ${what} with its conversation (${cause})`); return null; } };
  return { lets: safe('go along', lets), begins: safe('go along', begins), spoken: safe('go along', spoken), taken: safe('stay', taken), landed, apart: safe('stay', apart), back: safe('come back', (s) => takesBack(s)), aside: safe('stay', aside), home: safe('come back', home), ends: safe('stay', ends), opens: safe('come back', opens), holderOf, leaving, atStart: safe('go along', atStart), followed: safe('go along', followed) };
}

module.exports = { create, install, current, partsOf, waits, APART, LEFT };
