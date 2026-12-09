'use strict';
/**
 * B-0a39 «NO SILENT EVICTION» (主开发 r10351 (B); the plan: lane bl-jobs' ten lines; the measure: 72d78a11b, read alone on the first test
 * machine) — A POD's LOCAL DISK REACHES ITS PERSON BEFORE ITS CLUSTER ENDS IT. A fleet instance was ended twice in one week by its
 * cluster for its local disk («Pod ephemeral local storage usage exceeds the total limit of containers 20Gi»), and every conversation
 * in it with it, nothing said before.
 *
 * PURE (imports nothing): the watch (src/server/disk-pressure-watch.js) hands the limit and each walk's reading; this module decides
 * and words. THE THREE LAWS:
 *   · WITH NO LIMIT HANDED THERE IS NO WALK AND NO ITEM — `limitOf(env)`: the chart hands the container's limit (VIBESPACE_DISK_LIMIT,
 *     the downward API's limits.ephemeral-storage, in bytes); none read ⇒ null. An install that is not a pod pays nothing and is told
 *     nothing; never a guessed limit.
 *   · A FIGURE NOT READ IS SAID AS NOT READ, with the last reading and its time — `notReadLine` — never as nought; a walk not read
 *     neither opens nor closes an episode.
 *   · THE WORDS NEVER SAY SAFE OR HOW MUCH IS LEFT — `diskItem`: ABOUT X of the Y its cluster allows outside the home, and that a pod
 *     over its limit is ended by its cluster with every conversation in it; the largest folders with a recipe for each known one;
 *     VibeSpace removes nothing.
 *   · THE EPISODE: on at ≥ DISK_ON_PCT of the limit, off below DISK_OFF_PCT — two named constants, a NEW DEFAULT the owner is told of
 *     and may change; ONE For-you item an episode, resolved by itself — decided by ONE STEP over one state value, `diskNext` (r10579).
 *   · nextWaitMs(...) — THE CADENCE, from the measure (a warm walk about 2 µs an entry: 300 000 entries in 0.65 s): every 15 min while
 *     the figure is under half the limit, every 5 min at or above half, never sooner than 100 × the last walk's own time; the first
 *     a few minutes after the boot; each walk bounded at WALK_TIMEOUT_MS.
 * THE FOLLOW (主开发 r10492, the round's must and four laws):
 *   · M1 THE EPISODE IS THE STORE'S: its item has its own key (ITEM_KEY) under INBOX_KEY, so a re-file is that one item whatever it
 *     says; after any start the first READ walk adopts the item it finds or resolves it (the step, `diskNext`); a watch handed no limit
 *     resolves a leftover in true words (`leftoverWords`). A walk not read adopts and resolves nothing.
 *   · R1 WHAT THE WALK COULD NOT READ IS SAID: the folders not read, counted and their top folders named, in the item (`diskItem`).
 *   · R2 A PERSON IS TOLD WHEN THE FIGURE CANNOT BE READ: the wait after a walk with no figure is CADENCE.notReadMs (never 100 × a walk
 *     that read nothing); the item says its reading's time and that later walks were not read; NOT_READ_TELL walks in a row with no
 *     figure call for the item (r10579: the SAME one item — its words say what is known now).
 *   · R3 THE ITEM's FIGURE IS TRUE WHEN IT IS READ: redrawn when it moves by REDRAW_STEP_PCT points, its time always said.
 *   · a limit under LIMIT_FLOOR is no limit (a hand-set knob; «about 0.0 of the 0.0 GB» is not a sentence).
 */
const DISK_ON_PCT = 70;
const DISK_OFF_PCT = 60;
const WALK_TIMEOUT_MS = 120000;
// notReadMs (r10492 R2 (a)): the wait after a walk that gave NO figure — the calm cadence: a walk that read nothing measures nothing
// of a walk's cost (100 × a 120 s timeout was 200 min, inside an open episode too), and a blind walk bound at 120 s every 15 min takes
// at most one seventh of one niced, idle-I/O core
const CADENCE = Object.freeze({ firstMs: 3 * 60000, underHalfMs: 15 * 60000, overHalfMs: 5 * 60000, factor: 100, notReadMs: 15 * 60000 });
const LIMIT_FLOOR = 2 ** 30;   // 1 GiB: under it a handed number is no limit (the item speaks in GB, one decimal)
const NOT_READ_TELL = 3;   // walks in a row with no figure before the person is told, once, that the figure cannot be read
const REDRAW_STEP_PCT = 5;   // the open item is drawn again when the figure has moved this many points since it was drawn
const ITEM_KEY = 'disk-pressure:episode';   // the store's identity of the ONE item (M1; r10579: one item, whose words are what is known now)
// r10552 R2: the blind spell's item is resolved by this many walks IN A ROW that read — a walk that reads once in four (a cold layer
// that mostly passes its bound) ends nothing, so the item does not come and go; two in a row are at least 15 min apart
const READ_RUN_RESOLVE = 2;
const REST_TOP = '(the other top-level entries)';   // the child's sum row's name (src/server/disk-walk-child.js REST — the same words)
const TOP_FOLDERS = 5;
const TEXT_MAX = 500;
const DETAIL_MAX = 8000;
const i18nKey = (s) => s;
const gb = (b) => (Math.max(0, Number(b) || 0) / 2 ** 30).toFixed(1);

/** the limit the chart hands (bytes) → a positive integer, else null: no walk, no item */
function limitOf(env) {
  const v = String((env && env.VIBESPACE_DISK_LIMIT) || '').trim();
  if (!/^\d{1,16}$/.test(v)) return null;
  const n = Number(v);
  return Number.isSafeInteger(n) && n >= LIMIT_FLOOR ? n : null;
}

/** → the wait before the next walk (ms): by the last READ figure against the limit, never sooner than 100 × the last walk's time */
function nextWaitMs({ used = null, limit = null, lastWalkMs = 0, read = true } = {}) {
  if (read === false) return CADENCE.notReadMs;   // R2 (a): a walk that gave no figure waits the named bound, never 100 × itself
  const half = Number(limit) > 0 && Number.isFinite(Number(used)) && Number(used) >= Number(limit) / 2;
  return Math.max(half ? CADENCE.overHalfMs : CADENCE.underHalfMs, CADENCE.factor * Math.max(0, Number(lastWalkMs) || 0));
}

// a recipe for each folder a pod's writable layer is known to hold — what it is and what frees it (never run by the hub)
const RECIPES = [
  [/^\/tmp$/, i18nKey('temporary files of programs and conversations — what a running conversation or program still uses must stay')],
  [/^\/(?:usr|opt)$/, i18nKey('programs installed after the image was built')],
  [/^\/var$/, i18nKey('logs and package caches — apt-get clean empties the package cache')],
  [/^\/root$/, i18nKey('the system user\'s home — when VibeSpace cannot read it, it is listed as not read and its size is not in the figure')],
];
const recipeOf = (p) => { for (const [re, words] of RECIPES) if (re.test(p)) return words; return null; };

/** r10552 R3: the reason a walk gave no figure, as a person's WORDS — the walk's closed reasons each their own key (zh, ja), any other
 *  under one key with the text as its param → { key, params? } */
const REASONS = [
  [/^no answer in (\d+) s$/, i18nKey('no answer in {s} s'), (m) => ({ s: Number(m[1]) })],
  [/^its answer passed (\d+) bytes$/, i18nKey('its answer passed {n} bytes'), (m) => ({ n: Number(m[1]) })],
  [/^not started \((.{0,120})\)$/, i18nKey('not started ({error})'), (m) => ({ error: m[1] })],
  [/^ended by (\S{1,40})$/, i18nKey('ended by {signal}'), (m) => ({ signal: m[1] })],
  [/^exit (\S{1,20})$/, i18nKey('exit {code}'), (m) => ({ code: m[1] })],
  [/^no answer$/, i18nKey('no answer')], [/^the starter gave no answer$/, i18nKey('the starter gave no answer')], [/^ended with no exit code$/, i18nKey('ended with no exit code')],
  [/^its answer held no figure$/, i18nKey('its answer held no figure')], [/^its answer did not read$/, i18nKey('its answer did not read')],
];
function reasonWords(why) {
  const w = String(why || 'no answer').slice(0, 200);
  for (const [re, key, pf] of REASONS) { const m = re.exec(w); if (m) return pf ? { key, params: pf(m) } : { key }; }
  return { key: i18nKey('the walk ended with an error ({error})'), params: { error: w.slice(0, 120) } };
}
/** the For-you item of an episode: { text, detail, i18n } — `folders` = [{ path, bytes }] (the walk's by-top-folder figure) */
const atWords = (at) => `${new Date(at).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
/** the FIGURE's item: { text, detail, i18n } — its visible line says the figure WITH ITS TIME (r10603: never an old figure as today's),
 *  on every draw (r10684: an item's line says the fact it stands for, for its whole life); its last line the figure's own. A figure
 *  is always handed with its time (diskAct: this life's reading or the item's own mark, each timed) */
function diskItem({ pct, used, limit, folders = [], at = null, unread = null, notRead = null } = {}) {
  const P = Math.round(Number(pct) || 0), T = atWords(at);
  const text = `The disk outside the home: ${P}% used at ${T} — about ${gb(used)} of the ${gb(limit)} GB its cluster allows this instance`;
  const head = { key: i18nKey('The disk outside the home: {pct}% used at {at} — about {used} of the {limit} GB its cluster allows this instance'), params: { pct: P, at: T, used: gb(used), limit: gb(limit) } };
  const lines = [], rows = [];
  const say = (line, key, params) => { lines.push(line); rows.push(params ? { key, params } : { key }); };
  say('A pod over its limit is ended by its cluster, with every conversation in it.', i18nKey('A pod over its limit is ended by its cluster, with every conversation in it.'));
  const top = (Array.isArray(folders) ? folders : []).filter((f) => f && typeof f.path === 'string' && Number(f.bytes) > 0).sort((a, b) => b.bytes - a.bytes).slice(0, TOP_FOLDERS);
  if (top.length) {
    lines.push('');
    say('The largest folders outside the home (what was written since this pod started):', i18nKey('The largest folders outside the home (what was written since this pod started):'));
    for (const f of top) {
      if (f.path === REST_TOP) say(`- ${gb(f.bytes)} GB · ${REST_TOP}`, i18nKey('- {size} GB · (the other top-level entries)'), { size: gb(f.bytes) });   // r10552 R3: the sum row in words a person reads
      else say(`- ${gb(f.bytes)} GB · ${f.path}`, '- {size} GB · {path}', { size: gb(f.bytes), path: f.path });
      const r = recipeOf(f.path);
      if (r) say(`  ${r}`, r);   // the recipe's own words its key (zh, ja)
    }
  }
  // R1: what the walk could not read, counted and named — the figure leaves it out (never a nought said as health)
  const un = unread && Number(unread.count) > 0 ? unread : null;
  if (un) { const names = (Array.isArray(un.tops) ? un.tops : []).slice(0, TOP_FOLDERS).join(', '); lines.push(''); say(`${un.count} ${un.count === 1 ? 'folder' : 'folders'} could not be read (${names}) — the figure leaves them out.`, i18nKey('{n} folders could not be read ({folders}) — the figure leaves them out.'), { n: un.count, folders: names }); }
  // R3 / R2 (b): the figure's own time, and the walks after it that gave none
  if (Number.isFinite(at)) { lines.push(''); say(`The figure was read at ${new Date(at).toISOString()}.`, i18nKey('The figure was read at {at}.'), { at: new Date(at).toISOString() }); }
  if (notRead && notRead.why) say(`The walks after it could not be read (${String(notRead.why).slice(0, 200)}).`, i18nKey('The walks after it could not be read ({why}).'), { why: reasonWords(notRead.why) });
  lines.push('');
  say(`VibeSpace removes nothing here. This item resolves itself when the figure falls below ${DISK_OFF_PCT}%.`, i18nKey('VibeSpace removes nothing here. This item resolves itself when the figure falls below {off}%.'), { off: DISK_OFF_PCT });
  return { text: text.slice(0, TEXT_MAX), detail: lines.join('\n').slice(0, DETAIL_MAX), i18n: { text: head, detail: rows } };
}

/** the BLIND fact's item (r10603 law 2; r10684: its line says the blind fact on EVERY draw, for its whole life — never a plain figure
 *  line): while the latest walk did not read, it LEADS with «cannot be read now»; once a walk reads again and the spell is not over, it
 *  says the readings have been failing, with the latest figure and its time; the last reading as it was MEASURED — its used, its own
 *  limit and its time — never rebuilt (law 3). Its last line says truly when it goes (R1: two reads in a row at any figure, or sooner
 *  when the figure is past the warning line — then an item of the figure stands in its place). `read`: the latest walk read → { text, detail, i18n } */
function unreadItem({ why, walks = NOT_READ_TELL, last = null, read = false } = {}) {
  const w = String(why || 'no answer').slice(0, 200), lines = [], rows = [];
  const say = (line, key, params) => { lines.push(line); rows.push(params ? { key, params } : { key }); };
  const prev = last && Number.isFinite(Number(last.used)) && Number(last.limit) > 0 && Number.isFinite(last.at);
  const P = prev ? Math.round((Number(last.used) / Number(last.limit)) * 100) : null;
  let text, head;
  if (read && prev) { text = `The disk outside the home: its readings have been failing — the latest: ${P}% at ${atWords(last.at)}`; head = { key: i18nKey('The disk outside the home: its readings have been failing — the latest: {pct}% at {at}'), params: { pct: P, at: atWords(last.at) } }; }
  else if (prev) { text = `The disk outside the home cannot be read now — the last reading: ${P}% at ${atWords(last.at)}`; head = { key: i18nKey('The disk outside the home cannot be read now — the last reading: {pct}% at {at}'), params: { pct: P, at: atWords(last.at) } }; }
  else { text = 'The disk outside the home cannot be read now — how close this instance is to its cluster\'s limit is not known'; head = { key: i18nKey(text) }; }
  if (read && prev) say(`The latest walk read it, after walks that gave no figure (${w}).`, i18nKey('The latest walk read it, after walks that gave no figure ({why}).'), { why: reasonWords(w) });
  else if (walks === 1) say(`The latest walk gave no figure (${w}).`, i18nKey('The latest walk gave no figure ({why}).'), { why: reasonWords(w) });
  else if (walks > 1) say(`${walks} walks in a row gave no figure (${w}).`, i18nKey('{n} walks in a row gave no figure ({why}).'), { n: walks, why: reasonWords(w) });
  if (prev) say(`The last reading: about ${gb(last.used)} of ${gb(last.limit)} GB at ${new Date(last.at).toISOString()}.`, i18nKey('The last reading: about {used} of {limit} GB at {at}.'), { used: gb(last.used), limit: gb(last.limit), at: new Date(last.at).toISOString() });
  else say('No walk has read it since VibeSpace last started.', i18nKey('No walk has read it since VibeSpace last started.'));   // r10552 R3: what this hub knows
  say('A pod over its limit is ended by its cluster, with every conversation in it.', i18nKey('A pod over its limit is ended by its cluster, with every conversation in it.'));
  lines.push('');
  say(`VibeSpace removes nothing here. This item goes away once ${READ_RUN_RESOLVE} walks in a row read the disk — sooner when a walk reads it while its figure is past the warning line (on at ${DISK_ON_PCT}%, off below ${DISK_OFF_PCT}%), and an item about that figure takes its place.`, i18nKey('VibeSpace removes nothing here. This item goes away once {n} walks in a row read the disk — sooner when a walk reads it while its figure is past the warning line (on at {on}%, off below {off}%), and an item about that figure takes its place.'), { n: READ_RUN_RESOLVE, on: DISK_ON_PCT, off: DISK_OFF_PCT });
  return { text: text.slice(0, TEXT_MAX), detail: lines.join('\n').slice(0, DETAIL_MAX), i18n: { text: head, detail: rows } };
}
/** M1: the true words a leftover item is resolved with when the watch is handed no limit */
const LEFTOVER_TEXT = 'VibeSpace no longer watches the disk outside the home: no limit is handed to this instance';
const LEFTOVER_DETAIL = 'This item was filed by an earlier start of this instance. Without a limit nothing is walked and nothing more is said here.';
function leftoverWords() { return { text: LEFTOVER_TEXT, detail: LEFTOVER_DETAIL, i18n: { text: { key: i18nKey(LEFTOVER_TEXT) }, detail: [{ key: i18nKey(LEFTOVER_DETAIL) }] } }; }
/** a walk's kind from its figure: under the off line · between · over the on line · blind (no figure) */
function walkKind(read, pct) { if (!read || !Number.isFinite(pct)) return 'blind'; return pct >= DISK_ON_PCT ? 'over' : pct >= DISK_OFF_PCT ? 'between' : 'under'; }
/** r10579 + r10603 THE WATCH's WHOLE STEP — ONE PURE FUNCTION over ONE state value (everything the watch carries between walks); the
 *  store's item is read at each walk and handed in. ONE item (ITEM_KEY). THE FACT that calls for it: 'blind' when the named run of walks
 *  did not read (or the blind fact still holds with no episode), 'figure' while the episode is on, null when nothing calls.
 *    state: { ep: unknown | off | on, run: walks in a row not read (to NOT_READ_TELL), readRun: walks in a row read (to READ_RUN_RESOLVE),
 *             blindOn: the blind fact holds (set at the run, cleared by READ_RUN_RESOLVE reads in a row),
 *             cover: the fact this call's item stands for in this life (filed, seen open, or its person's end found) — 'gone' once
 *             that fact stopped calling, even at a walk whose store was held; null when nothing calls,
 *             onAt: the walk's time at which THIS LIFE saw the episode turn on from off — null while it is not on, or on since this
 *             life first read it (an episode found at a start), blindAt: the walk's time at which the blind fact began to hold
 *             (a spell never spans two lives: always this life's) — null while it does not hold }
 *    in:    { walk: under | between | over | blind, pct, store: answers | held, known (a measured reading is known: this life's or the
 *             item's mark), item: none | open | ended (by its PERSON — dismissed, ticked; one the watch ended reads none), mark (the item's
 *             own mark: { fact, visible, lastRead, pct } as last drawn), at (this walk's time), endedAt (the store's time of the
 *             person's end — the item's resolvedAt — when item is ended) }
 *    out:   { state, act: none | file | redraw | refile (end, then file the fact calling now) | resolve | end-quiet, fact,
 *             visible: figure (the figure with its time) | cannot (the blind fact, the latest walk not read) | failing (the blind fact,
 *             the latest walk read again), call: figure | blind }
 *  A PERSON's END COVERS ONLY THE FACT THE ITEM STOOD FOR WHEN IT WAS ENDED (r10603 law 1): another fact calling opens the item again
 *  with its words; the fact ended and nothing calling, the item is marked ended by the watch at a walk that READ. Whether an end of the
 *  figure's item covers the episode now on is judged by TIME: an end at or after this life saw it turn on covers it (an end found with
 *  the episode on since this life first read it is taken as this episode's); an earlier one was another episode's: filed again. */
const DISK_START = Object.freeze({ ep: 'unknown', run: 0, readRun: 0, blindOn: false, cover: null, onAt: null, blindAt: null });
function factOf(ep, blindOn, run) { return run >= NOT_READ_TELL ? 'blind' : ep === 'on' ? 'figure' : blindOn ? 'blind' : null; }
const factCalls = (f, ep, blindOn, run) => (f === 'figure' ? ep === 'on' : blindOn || run >= NOT_READ_TELL);
function diskNext(state, { walk, pct = null, store = 'answers', known = false, item = 'none', mark = null, at = null, endedAt = null } = {}) {
  const s = { ...DISK_START, ...(state || {}) }, read = walk !== 'blind';
  const run = read ? 0 : Math.min(NOT_READ_TELL, s.run + 1), readRun = read ? Math.min(READ_RUN_RESOLVE, s.readRun + 1) : 0;
  const blindOn = read ? (readRun >= READ_RUN_RESOLVE ? false : s.blindOn) : (run >= NOT_READ_TELL ? true : s.blindOn);
  const blindAt = blindOn ? (s.blindOn ? s.blindAt : at) : null;   // the spell began HERE: its time
  let ep = s.ep;
  if (read && ep === 'on' && walk === 'under') ep = 'off';
  else if (read && ep === 'off' && walk === 'over') ep = 'on';
  else if (read && ep === 'unknown' && (walk === 'under' || walk === 'over')) ep = walk === 'over' ? 'on' : 'off';   // the figure alone decides these, store or not
  let cover = s.cover;
  if (cover && cover !== 'gone' && !factCalls(cover, ep, blindOn, run)) cover = 'gone';   // its fact stopped calling, whatever the store
  // r10684 THE LINE SAYS THE FACT THE ITEM STANDS FOR, ON EVERY DRAW: the blind fact's line «cannot be read now» while the latest walk did
  // not read, «its readings have been failing — the latest …» once one read again; the figure's line its figure with its time
  const words = (f) => ({ fact: f, visible: f === 'blind' ? (read ? 'failing' : 'cannot') : 'figure', call: f || 'figure' });
  const onAtOf = (e) => (e === 'on' ? (s.ep === 'off' ? at : s.onAt) : null);   // the episode turned on from off HERE: its time; on since a start: null
  if (store !== 'answers') return { state: { ...s, ep, run, readRun, blindOn, cover, onAt: onAtOf(ep), blindAt }, act: 'none', ...words(factOf(ep === 'unknown' ? 'off' : ep, blindOn, run)) };   // R1: nothing adopted, filed or resolved
  // the first read walk adopts what it finds: between the lines, only an item that stood for the FIGURE carries an episode on
  if (read && ep === 'unknown') ep = walk === 'over' || (walk === 'between' && item !== 'none' && (!mark || mark.fact === 'figure')) ? 'on' : 'off';
  else if (!read && ep === 'unknown' && item !== 'none' && mark && mark.fact === 'figure') ep = 'on';   // r10684: an item found standing for the figure carries its episode, at a walk that did not read too — until a read says otherwise
  const fact = factOf(ep, blindOn, run), onAt = onAtOf(ep);
  let act = 'none', w = words(fact);
  if (!fact) {   // nothing calls: an item ends at a walk that READ — never at one that did not
    if (read) { act = item === 'open' ? 'resolve' : item === 'ended' ? 'end-quiet' : 'none'; cover = 'gone'; }   // gone: a refused end never leaves a cover behind
    else if (item === 'open' && mark && mark.fact === 'blind' && mark.visible === 'failing') { act = 'redraw'; w = { ...words('blind'), covers: false }; }   // (its fact no longer calls: this draw covers nothing)   // r10830 T2b: the «failing» line only after a walk that read — an item awaiting its resolve says «cannot be read now» (its own fact)
  } else if (item === 'open') {
    if (!mark || !mark.fact || mark.fact !== fact) {   // r10684: the fact an item stands for changes ONLY by its END and another filing (r10830 T3: an item with no mark — one an older tip drew — is ended and filed anew too)
      act = 'refile';   // its end is the watch's own, never its person's clearing: once it LANDS the cover is gone (diskEnded); the new item covers its fact once it lands (diskFiled)
    }
    else {
      if (mark && mark.fact === fact) cover = fact;   // the item stands for the fact now
      const moved = !mark || !Number.isFinite(mark.pct) || (read && Math.abs(pct - mark.pct) >= REDRAW_STEP_PCT);
      if (!mark || mark.visible !== w.visible || mark.call !== w.call || mark.lastRead !== read || (read && w.visible !== 'cannot' && moved)) act = 'redraw';   // its words: what is known now, of ITS fact
    }
  } else if (item === 'ended') {
    // its person's end covers the fact its line said (by construction the item's own: r10684) while that fact calls — judged BY TIME: an end at or after the call began (the
    // episode's turn-on, the spell's start) is this call's; an episode on since a start takes an end found then (an episode spans
    // lives, a blind spell never does)
    const after = (t) => Number.isFinite(endedAt) && Number.isFinite(t) && endedAt >= t;
    const thisCall = fact === 'figure' ? onAt === null || after(onAt) : after(blindAt);
    if (mark && mark.fact === fact && (cover === fact || thisCall)) cover = fact;
    else act = 'file';   // another fact calls, or the fact it covered ended since: the item opens again with today's words — what its person's
    // end covers stays until that filing LANDS (diskFiled): a refused one leaves the person's end as it was, covering its own fact
  } else if (cover !== fact) act = 'file';   // none: filed (again after a refusal); one this call filed or saw and gone since was its person's clearing
  return { state: { ep, run, readRun, blindOn, cover, onAt, blindAt }, act, ...w };
}
/** an end's outcome (the watch's resolve, or a refile's end), handed back: once it landed no item of this call stands — its cover is gone;
 *  a refused one leaves the item standing for its fact */
function diskEnded(state, ok) { const s = { ...DISK_START, ...(state || {}) }; return ok ? { ...s, cover: 'gone' } : s; }
/** a filing's or a redraw's outcome, handed back into the one state value: the item stands for `fact` in this call once it landed; a refused one is asked again */
function diskFiled(state, ok, fact) { const s = { ...DISK_START, ...(state || {}) }; return ok && fact ? { ...s, cover: fact } : s; }   // no fact: a draw that covers nothing (r10830 T2b)
const MEM_START = Object.freeze({ last: null, notRead: null });
/** r10603 THE WHOLE WALK, PURE: (the step's state, the words' material, one walk's answer, the store's view) → { state, mem, ops, d } —
 *  ops: [{ op: 'file' | 'redraw', words }] | [{ op: 'end' }] | a refile's [{ op: 'end' }, { op: 'file', words }]; the watch only applies
 *  them (and hands each outcome back: a filing's or a redraw's to diskFiled, an end's to diskEnded; a refile's file only once its end landed).
 *  The mark carries what was MEASURED (used, its own limit, its time) — no figure is rebuilt from a share and another limit, and a mark
 *  of an item the watch resolved is never handed in (`view.mark` only from an open item or one its person ended). */
function diskAct(state, mem, answer, view) {
  const m = { ...MEM_START, ...(mem || {}) }, read = !!(answer && answer.ok), at = answer && answer.at;
  const nm = read ? { last: { used: answer.used, limit: answer.limit, at, byTop: answer.byTop || {}, unread: answer.unread || 0, unreadTops: answer.unreadTops || [] }, notRead: null }
    : { last: m.last, notRead: { why: (answer && answer.why) || 'no answer', at } };
  const mk = view && view.mark && Number.isFinite(view.mark.used) && Number(view.mark.limit) > 0 && Number.isFinite(view.mark.at) ? view.mark : null;
  const reading = nm.last ? nm.last : mk ? { used: mk.used, limit: mk.limit, at: mk.at, byTop: {}, unread: 0, unreadTops: [] } : null;
  const pct = read ? (answer.used / answer.limit) * 100 : null;
  const d = diskNext(state, { walk: walkKind(read, pct), pct, store: (view && view.store) || 'answers', known: !!reading, item: (view && view.item) || 'none', mark: view && view.mark, at: Number.isFinite(at) ? at : null, endedAt: view && Number.isFinite(view.endedAt) ? view.endedAt : null });
  const ops = [];
  if (d.act === 'file' || d.act === 'redraw' || d.act === 'refile') {
    const rpct = reading ? (reading.used / reading.limit) * 100 : null;
    const base = d.visible === 'figure' && reading
      ? diskItem({ pct: rpct, used: reading.used, limit: reading.limit, folders: Object.entries(reading.byTop || {}).map(([path, bytes]) => ({ path, bytes })), at: reading.at, unread: reading.unread > 0 ? { count: reading.unread, tops: (reading.unreadTops || []).map((x) => x[0]) } : null, notRead: nm.notRead })
      : unreadItem({ why: (nm.notRead || m.notRead || {}).why, walks: d.state.run, last: reading, read: d.visible === 'failing' });
    if (d.act === 'refile') ops.push({ op: 'end' });   // r10684: another fact calls — the item ENDS, and the one for the fact calling now is filed (the watch files it only once the end landed)
    ops.push({ op: d.act === 'refile' ? 'file' : d.act, fact: d.fact, ...(d.covers === false ? { covers: false } : {}), words: { ...base, facts: { diskMark: { fact: d.fact, visible: d.visible, call: d.call, lastRead: read, pct: rpct === null ? null : Math.round(rpct * 10) / 10, used: reading ? reading.used : null, limit: reading ? reading.limit : null, at: reading ? reading.at : null } } } });
  } else if (d.act === 'resolve' || d.act === 'end-quiet') ops.push({ op: 'end' });
  return { state: d.state, mem: nm, ops, d };
}
/** a walk NOT READ, said: its reason, the last reading and its time — never a nought */
function notReadLine({ why, last = null } = {}) {
  const prev = last && Number.isFinite(Number(last.used)) && Number(last.limit) > 0 && Number.isFinite(last.at)
    ? `the last reading: about ${gb(last.used)} of ${gb(last.limit)} GB at ${new Date(last.at).toISOString()}` : 'no reading yet';
  return `the disk outside the home was not read (${String(why || 'no answer').slice(0, 200)}) — ${prev}`;
}

module.exports = { limitOf, nextWaitMs, diskItem, notReadLine, recipeOf, unreadItem, leftoverWords, walkKind, diskNext, diskFiled, diskEnded, diskAct, factOf, DISK_START, MEM_START, atWords, reasonWords, READ_RUN_RESOLVE, REST_TOP, DISK_ON_PCT, DISK_OFF_PCT, WALK_TIMEOUT_MS, CADENCE, TOP_FOLDERS, LIMIT_FLOOR, NOT_READ_TELL, REDRAW_STEP_PCT, ITEM_KEY };
