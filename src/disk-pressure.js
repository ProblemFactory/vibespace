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
 *     and may change; ONE For-you item an episode, resolved by itself — decided by THE TABLE, `diskDecide` (r10552).
 *   · nextWaitMs(...) — THE CADENCE, from the measure (a warm walk about 2 µs an entry: 300 000 entries in 0.65 s): every 15 min while
 *     the figure is under half the limit, every 5 min at or above half, never sooner than 100 × the last walk's own time; the first
 *     a few minutes after the boot; each walk bounded at WALK_TIMEOUT_MS.
 * THE FOLLOW (主开发 r10492, the round's must and four laws):
 *   · M1 THE EPISODE IS THE STORE'S: its item has its own key (ITEM_KEY) under INBOX_KEY, so a re-file is that one item whatever it
 *     says; after any start the first READ walk adopts the item it finds or resolves it (the table, `diskDecide`); a watch handed no limit
 *     resolves a leftover in true words (`leftoverWords`). A walk not read adopts and resolves nothing.
 *   · R1 WHAT THE WALK COULD NOT READ IS SAID: the folders not read, counted and their top folders named, in the item (`diskItem`).
 *   · R2 A PERSON IS TOLD WHEN THE FIGURE CANNOT BE READ: the wait after a walk with no figure is CADENCE.notReadMs (never 100 × a walk
 *     that read nothing); the item says its reading's time and that later walks were not read; NOT_READ_TELL walks in a row with no
 *     figure file ONE item of its own key (`unreadItem`, UNREAD_KEY), resolved by the first walk that reads.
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
const ITEM_KEY = 'disk-pressure:episode', UNREAD_KEY = 'disk-pressure:unread';   // the store's identity of each item (M1)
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
function diskItem({ pct, used, limit, folders = [], at = null, unread = null, notRead = null } = {}) {
  const P = Math.round(Number(pct) || 0);
  const text = `The disk outside the home is ${P}% used — about ${gb(used)} of the ${gb(limit)} GB its cluster allows this instance`;
  const head = { key: i18nKey('The disk outside the home is {pct}% used — about {used} of the {limit} GB its cluster allows this instance'), params: { pct: P, used: gb(used), limit: gb(limit) } };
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

/** R2 (c): the ONE item a blind watch files after NOT_READ_TELL walks in a row with no figure → { text, detail, i18n } */
function unreadItem({ why, walks = NOT_READ_TELL, last = null } = {}) {
  const w = String(why || 'no answer').slice(0, 200), lines = [], rows = [];
  const say = (line, key, params) => { lines.push(line); rows.push(params ? { key, params } : { key }); };
  const text = 'The disk outside the home cannot be read — how close this instance is to its cluster\'s limit is not known';
  say(`${walks} walks in a row gave no figure (${w}).`, i18nKey('{n} walks in a row gave no figure ({why}).'), { n: walks, why: reasonWords(w) });
  const prev = last && Number.isFinite(Number(last.used)) && Number(last.limit) > 0 && Number.isFinite(last.at);
  if (prev) say(`The last reading: about ${gb(last.used)} of ${gb(last.limit)} GB at ${new Date(last.at).toISOString()}.`, i18nKey('The last reading: about {used} of {limit} GB at {at}.'), { used: gb(last.used), limit: gb(last.limit), at: new Date(last.at).toISOString() });
  else say('No walk has read it since VibeSpace last started.', i18nKey('No walk has read it since VibeSpace last started.'));   // r10552 R3: what this hub knows
  say('A pod over its limit is ended by its cluster, with every conversation in it.', i18nKey('A pod over its limit is ended by its cluster, with every conversation in it.'));
  say(`This item resolves itself once ${READ_RUN_RESOLVE} walks in a row read.`, i18nKey('This item resolves itself once {n} walks in a row read.'), { n: READ_RUN_RESOLVE });
  return { text, detail: lines.join('\n').slice(0, DETAIL_MAX), i18n: { text: { key: i18nKey(text) }, detail: rows } };
}
/** M1: the true words a leftover item is resolved with when the watch is handed no limit */
const LEFTOVER_TEXT = 'VibeSpace no longer watches the disk outside the home: no limit is handed to this instance';
const LEFTOVER_DETAIL = 'This item was filed by an earlier start of this instance. Without a limit nothing is walked and nothing more is said here.';
function leftoverWords() { return { text: LEFTOVER_TEXT, detail: LEFTOVER_DETAIL, i18n: { text: { key: i18nKey(LEFTOVER_TEXT) }, detail: [{ key: i18nKey(LEFTOVER_DETAIL) }] } }; }
/** r10552 THE WATCH's DECISION, ONE PURE TABLE — the watch calls it and decides nothing beside it. A walk's kind from its figure. */
function walkKind(read, pct) { if (!read || !Number.isFinite(pct)) return 'blind'; return pct >= DISK_ON_PCT ? 'over' : pct >= DISK_OFF_PCT ? 'between' : 'under'; }
/** the inputs, each a closed word: walk ('under' < off · 'between' · 'over' ≥ on · 'blind' no figure) · ep (the episode this process
 *  holds: 'unknown' until its first read walk against a store that answers · 'off' · 'on') · item (the episode's item in the store:
 *  'none' — or one the watch itself ended · 'open' · 'open-blind' — open, saying the walks after its figure were not read · 'ended' —
 *  its PERSON dismissed, ticked or cleared it) · store ('answers' · 'held' — not read yet, or held unread) · runAt (this blind walk is
 *  the NOT_READ_TELL-th in a row) · unread (the blind item: 'none' · 'open' · 'ended' by its person) · readEnough (this read walk is the
 *  READ_RUN_RESOLVE-th in a row) · moved (the figure moved REDRAW_STEP_PCT since the item was drawn, or it was never drawn here)
 *  → { ep, episode: 'none'|'file'|'redraw'|'redraw-blind'|'resolve'|'end-quiet', unread: 'none'|'file'|'resolve'|'end-quiet' } */
function diskDecide({ walk, ep = 'unknown', item = 'none', store = 'answers', runAt = false, unread = 'none', readEnough = false, moved = true } = {}) {
  const out = { ep, episode: 'none', unread: 'none' };
  if (store !== 'answers') return out;   // R1: a store not read is not an empty one — nothing adopted, filed or resolved
  const open = item === 'open' || item === 'open-blind';
  if (walk === 'blind') {   // a walk not read: the episode neither opens nor closes; nothing is resolved
    if (ep === 'on' && item === 'open') out.episode = 'redraw-blind';   // R2 (b): the item says the walks after its figure were not read
    if (runAt && unread === 'none' && ep !== 'on' && !open) out.unread = 'file';   // R2 (c): ONE blind item — never beside an episode's
    return out;
  }
  const low = walk === 'under', mid = walk === 'between';
  if (ep !== 'on') {   // the first read walk after a start (unknown) adopts or ends what it finds; off: a new episode at the on line
    if (open) { if (low || (mid && ep === 'off')) { out.ep = 'off'; out.episode = 'resolve'; } else { out.ep = 'on'; out.episode = 'redraw'; } }
    else if (item === 'ended') { if (low || (mid && ep === 'off')) { out.ep = 'off'; out.episode = 'end-quiet'; } else if (ep === 'unknown') out.ep = 'on'; else { out.ep = 'on'; out.episode = 'file'; } }
    else if (walk === 'over') { out.ep = 'on'; out.episode = 'file'; }
    else out.ep = 'off';
  } else if (low) { out.ep = 'off'; out.episode = open ? 'resolve' : item === 'ended' ? 'end-quiet' : 'none'; }
  else if (item === 'open-blind') out.episode = 'redraw';   // M1 (r10552): the item is TRUE at the first walk that reads
  else if (item === 'open') out.episode = moved ? 'redraw' : 'none';   // R3: redrawn when the figure moved
  else if (item === 'none') out.episode = 'file';   // R4: a filing that failed is tried again
  // (ended: never opened again inside its episode)
  // the blind spell's item: resolved by READ_RUN_RESOLVE reads in a row — at once when an episode's item now says the figure
  const episodeOpenAfter = out.ep === 'on' && (out.episode === 'file' || out.episode === 'redraw' || (open && out.episode === 'none'));
  if (unread === 'open' && (readEnough || episodeOpenAfter)) out.unread = 'resolve';
  else if (unread === 'ended' && readEnough) out.unread = 'end-quiet';
  return out;
}
/** a walk NOT READ, said: its reason, the last reading and its time — never a nought */
function notReadLine({ why, last = null } = {}) {
  const prev = last && Number.isFinite(Number(last.used)) && Number(last.limit) > 0 && Number.isFinite(last.at)
    ? `the last reading: about ${gb(last.used)} of ${gb(last.limit)} GB at ${new Date(last.at).toISOString()}` : 'no reading yet';
  return `the disk outside the home was not read (${String(why || 'no answer').slice(0, 200)}) — ${prev}`;
}

module.exports = { limitOf, nextWaitMs, diskItem, notReadLine, recipeOf, unreadItem, leftoverWords, walkKind, diskDecide, reasonWords, READ_RUN_RESOLVE, REST_TOP, DISK_ON_PCT, DISK_OFF_PCT, WALK_TIMEOUT_MS, CADENCE, TOP_FOLDERS, LIMIT_FLOOR, NOT_READ_TELL, REDRAW_STEP_PCT, ITEM_KEY, UNREAD_KEY };
