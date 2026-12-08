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
 *   · diskStep(state, sample) — THE EPISODE: on at ≥ DISK_ON_PCT of the limit, off below DISK_OFF_PCT — two named constants, a NEW
 *     DEFAULT the owner is told of and may change; ONE For-you item an episode (`open`), resolved by itself (`close`).
 *   · nextWaitMs(...) — THE CADENCE, from the measure (a warm walk about 2 µs an entry: 300 000 entries in 0.65 s): every 15 min while
 *     the figure is under half the limit, every 5 min at or above half, never sooner than 100 × the last walk's own time; the first
 *     a few minutes after the boot; each walk bounded at WALK_TIMEOUT_MS.
 */
const DISK_ON_PCT = 70;
const DISK_OFF_PCT = 60;
const WALK_TIMEOUT_MS = 120000;
const CADENCE = Object.freeze({ firstMs: 3 * 60000, underHalfMs: 15 * 60000, overHalfMs: 5 * 60000, factor: 100 });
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
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

/** → the wait before the next walk (ms): by the last READ figure against the limit, never sooner than 100 × the last walk's time */
function nextWaitMs({ used = null, limit = null, lastWalkMs = 0 } = {}) {
  const half = Number(limit) > 0 && Number.isFinite(Number(used)) && Number(used) >= Number(limit) / 2;
  return Math.max(half ? CADENCE.overHalfMs : CADENCE.underHalfMs, CADENCE.factor * Math.max(0, Number(lastWalkMs) || 0));
}

/** → { state, open, close, pct }. `state` = { on, episode, since, peak }; a sample with no limit or no figure changes nothing */
function diskStep(state, sample) {
  const s = { on: !!(state && state.on), episode: (state && Number(state.episode)) || 0, since: state && Number.isFinite(state.since) ? state.since : null, peak: (state && Number(state.peak)) || 0 };
  const limit = Number(sample && sample.limit), used = Number(sample && sample.used);
  if (!(limit > 0) || !Number.isFinite(used) || (sample && sample.used == null)) return { state: s, open: false, close: false, pct: null };
  const pct = (used / limit) * 100, at = sample && Number.isFinite(sample.at) ? sample.at : null;
  if (!s.on && pct >= DISK_ON_PCT) return { state: { on: true, episode: s.episode + 1, since: at, peak: pct }, open: true, close: false, pct };
  if (s.on && pct < DISK_OFF_PCT) return { state: { ...s, on: false, since: null, peak: 0 }, open: false, close: true, pct };
  if (s.on) s.peak = Math.max(s.peak, pct);
  return { state: s, open: false, close: false, pct };
}

// a recipe for each folder a pod's writable layer is known to hold — what it is and what frees it (never run by the hub)
const RECIPES = [
  [/^\/(?:var\/)?tmp$/, i18nKey('temporary files of programs and conversations — a conversation can clear what it made there')],
  [/^\/(?:usr|opt)$/, i18nKey('programs installed after the image was built — a boot script installs its packages again at every new pod')],
  [/^\/var$/, i18nKey('logs and package caches — apt-get clean empties the package cache')],
  [/^\/root$/, i18nKey("caches of the image's own user")],
];
const recipeOf = (p) => { for (const [re, words] of RECIPES) if (re.test(p)) return words; return null; };

/** the For-you item of an episode: { text, detail, i18n } — `folders` = [{ path, bytes }] (the walk's by-top-folder figure) */
function diskItem({ pct, used, limit, folders = [] } = {}) {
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
      say(`- ${gb(f.bytes)} GB · ${f.path}`, '- {size} GB · {path}', { size: gb(f.bytes), path: f.path });
      const r = recipeOf(f.path);
      if (r) say(`  ${r}`, r);   // the recipe's own words its key (zh, ja)
    }
  }
  lines.push('');
  say(`VibeSpace removes nothing here. This item resolves itself when the figure falls below ${DISK_OFF_PCT}%.`, i18nKey('VibeSpace removes nothing here. This item resolves itself when the figure falls below {off}%.'), { off: DISK_OFF_PCT });
  return { text: text.slice(0, TEXT_MAX), detail: lines.join('\n').slice(0, DETAIL_MAX), i18n: { text: head, detail: rows } };
}

/** a walk NOT READ, said: its reason, the last reading and its time — never a nought */
function notReadLine({ why, last = null } = {}) {
  const prev = last && Number.isFinite(Number(last.used)) && Number(last.limit) > 0 && Number.isFinite(last.at)
    ? `the last reading: about ${gb(last.used)} of ${gb(last.limit)} GB at ${new Date(last.at).toISOString()}` : 'no reading yet';
  return `the disk outside the home was not read (${String(why || 'no answer').slice(0, 200)}) — ${prev}`;
}

module.exports = { limitOf, nextWaitMs, diskStep, diskItem, notReadLine, recipeOf, DISK_ON_PCT, DISK_OFF_PCT, WALK_TIMEOUT_MS, CADENCE, TOP_FOLDERS };
