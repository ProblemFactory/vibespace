'use strict';
// THE BOOK OF DECISIONS (who decided what, when, and by which right) — PURE: requires the grant model's keys and the masker, both PURE. The one writer is src/server/trail.js (data/trail.jsonl),
// the one place where an author is minted src/server/who-acts.js.
//   · ONE ACT IS ONE LINE, written by the store that changed, never by the door: { n, at, act, by, via, sets, under, how, ask, why, of, old, found }. `sets` = [{ k, from, to, fell?, was? }]: what is decided, by a key of ids alone, and
//     how it stood before and stands after (`null` = is not there). `n` = the time of the act in ms, made rising: a line's id and its order, minted at the act and not at the landing.
//   · THE BOOK EXPLAINS AND NEVER ADMITS: whether a right holds is asked of its door, always. The newest line of a key is the last word that was said of it, no more.
//   · `under` = THE RIGHTS IT WAS DONE BY, as keys: the right leaned on is the newest line of that key with a smaller `n`. So a door that says yes before the line of the right is written, and a right that is changed later, both read true.
//   · IDS, NEVER NAMES OF THINGS: a chat's title, an account's address, an entry's name are looked up when they are shown. Kept as words: a person's device, the acting conversation's name (not one with an address in it). No message, no
//     command line, no value.
// A line is made here alone (`lineOf`): an unknown field, act, key or author throws, for whoever writes one has forgotten the table below. How it is read: `newest` (the last word of a key, and who gave it that value), `namesOf`, `walk`, `wayTo`. In words: src/why-words.js.
const { principalKey, placeOf } = require('./grant-model.js'), { trailKeys, movesWithId } = require('./trail-grants.js');
const { redactSecrets } = require('./secret-shapes.js');
const { insideFolder, folderOnHost } = require('./task-membership.js');

const SETS_MAX = 400, UNDER_MAX = 40, KEY_MAX = 1400, WORD_MAX = 200, NAME_MAX = 80, VALUE_MAX = 20000, DEPTH_MAX = 12;

/** …and the heads of what a team's own record decides (src/trail-team.js): who leads · a right to manage · a limit · «not for this one» · what a member is told by itself · who is on hold · a folder that the person allowed, and what stood in one for an agent program */
const TEAM_HEADS = Object.freeze(['lead', 'right', 'limit', 'not', 'told', 'hold', 'team-folder', 'team-settings', 'label', 'label-lead', 'under', 'team-value', 'team-pay']);

/** THE ACTS, closed. `keys`: the heads of the keys such a line may name · `stands`: does what it says go on until another line of that key (else it was true that day) · `by`: the one place that writes it */
const ACTS = Object.freeze({
  grant: { keys: ['grant', 'except', 'block'], stands: true, by: 'src/server/grants-store.js land' },
  group: { keys: ['group', 'in', 'out', 'parent', 'folder', ...TEAM_HEADS], stands: true, by: 'src/task-groups.js _save' },   // (src/trail-groups.js says what of a group's record each of them is, src/trail-team.js what of a team's)
  'hub-acts': { keys: ['hub-acts', 'run-ask'], stands: true, by: 'src/exit-proxy.js _saysLists' },
  mode: { keys: ['mode'], stands: true, by: 'src/server/mode-notes.js noteMode' },
  'folder-program': { keys: ['folder-program'], stands: true, by: 'src/server/folder-known.js answered' },
  answer: { keys: ['answer'], stands: false, by: 'src/server/mode-notes.js noteAnswer' },   // (src/trail-answers.js: what is kept of one. An «always» stands in the program's own settings file, and nobody here knows when it goes)
  renamed: { keys: [], stands: false, by: 'src/server/trail.js renamed' },
  begins: { keys: ['store'], stands: false, by: 'src/server/trail.js held' },
});

/** WHO, closed: `person` (a browser that is signed in, or this computer's own page) · `agent` (a conversation; `job` or `key` beside it where one acted for it) · `key` (an automation key from outside) · `hub` (one of RULES) ·
 *  `program` (the agent program itself) · `unknown` (`said`: the word that a writer or an old record gave, checked by nobody) */
const KINDS = Object.freeze(['person', 'agent', 'key', 'hub', 'program', 'unknown']);
/** WHAT VIBESPACE DOES BY ITSELF, closed: each rule by its name, and in words behind «VibeSpace:» */
const RULES = Object.freeze({
  'not-saved': 'the storage did not take it, so it was taken back',
  'rolled-back': 'a later step of the same act failed, so it was put back as it was',
  'left-out-along': 'whoever is left out stays left out when its window goes on with another conversation',
  clear: 'its chat was cleared, and the next one goes on with what it had',
  'id-change': 'its conversation has another id now',
  'copy-known': 'which conversation a copy is, is known now',
  'id-known': 'its conversation has an id of its own now',
  'window-went-on': 'its window goes on under another name',
  'window-ended': 'its window is gone',
  'not-begun-here': 'the conversation that its window shows was not begun by the start in that Task Group',
  'machine-removed': 'the machine was removed',
  'account-begins': 'an account begins with nobody on its lists',
  'gone-for-good': 'that conversation is gone for good',
  'share-fell': 'what it hung on went',
  'team-ceiling': 'it did more without asking than its lead may',
  'team-layer': 'its label, or its team, says so',
  'mode-in-window': 'another mode was picked in its own window, or its plan is over',
  'brought-back': 'it was brought back to go on',
  'settings-unread': 'nobody could read the settings as it started, so it asks first',
  'browser-paused': 'its browser was taken over, so what waited there for a yes is out of date',
  'list-full': 'its list was full, and what was used the longest ago went',
  'access-ended': 'the access it stood on ended',
  'time-over': 'its time was over',
  'job-gone': 'the job is gone',
  'key-gone': 'the key is gone',
  'start-completes': 'a start completed what the last run had begun',
  migration: 'an update carried it over in another form',
  begins: 'the record of decisions begins',
});
/** the words of `how`, closed (`named`, `saved`, `default`: the mode a conversation was opened in, picked for that start, kept with the conversation, or the one that the settings give · `ran`: the one that it ran in before, and goes on in · `next`: a mode that one that does not run has from its next start on · `plan`: behind a yes to its plan · `start`: named as a conversation was started · `archived`: put in the archive, or taken out of it · `file`: a file of a Task Group read in · `backup`: a file of settings put back · `machine-removed`, `group-deleted`, `left-team`: it ended with that) */
const HOWS = Object.freeze(['card', 'plan', 'named', 'saved', 'default', 'backup', 'file', 'start', 'archived', 'machine-removed', 'group-deleted', 'left-team', 'not-saved', 'rolled-back', 'repaired', 'copy', 'store', 'next', 'ran']);

// ── the keys ──
/** …of the grants (src/trail-grants.js spells them), of the Task Groups, a mode, a folder and a machine's list. The last part of a key may hold a `|`, no other one does; of a grant it is the thing */
const K = Object.freeze({
  ...trailKeys,
  /** the right by which an entry of a row lets one in, as the judges answer it (GM.admits' hits: { row, entry }): who leads and a share stand in it by name there */
  hit: (h) => trailKeys.grant(h.row.door, h.row.resource, principalKey(placeOf(h.entry))),
  group: (t) => `group|${t}`, in: (t, c) => `in|${t}|${c}`, out: (t, c) => `out|${t}|${c}`, parent: (t, p) => `parent|${t}|${p}`, folder: (t, f) => `folder|${t}|${f}`,
  mode: (c) => `mode|${c}`, answer: (c) => `answer|${c}`, folderProgram: (host, dir, program) => `folder-program|${host}|${dir}|${program}`, hubActs: (host) => `hub-acts|${host}`, runAsk: (host) => `run-ask|${host}`,
  store: (name) => `store|${name}`,
  /** …of a team, the Task Group's id first. A right: which one, who gave it (`lead`: from the lead's place, whoever stands there; a conversation), who has it, over whom (`team`, `own`: whom it opens itself, a conversation, or nobody) */
  label: (t, l) => `label|${t}|${l}`, labelLead: (t, l, c) => `label-lead|${t}|${l}|${c}`, under: (t, c) => `under|${t}|${c}`,
  /** …what a layer sets, or what was picked for one: where (`team`, `label:<id>`, a conversation), what of it, and whose word it is (`you`, `team`, `label:<id>`, `own`) */
  value: (t, at, k, place) => `team-value|${t}|${at}|${k}|${place}`, teamPay: (t, to) => `team-pay|${t}|${to}`,
  lead: (t, c) => `lead|${t}|${c}`, right: (t, act, giver, c, over) => `right|${t}|${act}|${giver}|${c}|${over}`, limit: (t, what) => `limit|${t}|${what}`, not: (t, c, what) => `not|${t}|${c}|${what}`, told: (t, c) => `told|${t}|${c}`, hold: (t, c) => `hold|${t}|${c}`,
  teamFolder: (t, f) => `team-folder|${t}|${f}`, teamSettings: (t, agent, f) => `team-settings|${t}|${agent}|${f}`,
});
const GRANTS = ['grant', 'except', 'block'], IN_GROUP = ['in', 'out', 'parent', 'folder', ...TEAM_HEADS];
/** a key in its parts → { head, door, resource, who } of the grants, { head, a, rest } of any other */
function partsOf(k) {
  const s = String(k), i = s.indexOf('|'), head = i < 0 ? s : s.slice(0, i), rest = i < 0 ? '' : s.slice(i + 1), j = rest.indexOf('|');
  if (!GRANTS.includes(head)) return { head, a: j < 0 ? rest : rest.slice(0, j), rest: j < 0 ? '' : rest.slice(j + 1) };
  const l = rest.lastIndexOf('|'); return { head, door: rest.slice(0, j), resource: rest.slice(j + 1, l), who: rest.slice(l + 1) };
}
const mask = (t) => redactSecrets(String(t)).text, UNREAD = '(unread) ';   // (UNREAD: an exception of a shape that this release cannot read, named and masked by the store that dropped it)
/** a key as it stands in the book: a principal of the shape of a token is masked, by value, also where one asks for it */
function safeKey(k) { const p = partsOf(k); if (!GRANTS.includes(p.head)) return String(k); const who = p.who.startsWith(UNREAD) ? p.who : mask(p.who); return who === p.who ? String(k) : `${p.head}|${p.door}|${p.resource}|${who}`; }

/** the conversations that a key names, and the key with one of them under another id */
/** …where a conversation stands in a key of a team, by its place between the `|`: what stands there and is none is one of these words */
const TEAM_IDS = Object.freeze({ lead: [2], right: [3, 4, 5], not: [2], told: [2], hold: [2], 'label-lead': [3], under: [2], 'team-value': [2], 'team-pay': [2] }), NO_CONV_RE = /^(?:|lead|team|own|label:.*)$/;
const ITS = ['mode', 'answer'], CONV_RE = /^conversation:(.+)$/, MEMBER_RE = /^member:(\S+) (\S+) (\S+)$/, AGENT_RE = /^agent:(.+)$/;
function idsIn(k) {
  const p = partsOf(k);
  if (GRANTS.includes(p.head)) { const c = CONV_RE.exec(p.who) || AGENT_RE.exec(p.who), m = MEMBER_RE.exec(p.who); return c ? [c[1]] : m ? [m[2], m[3]] : []; }
  if (Object.hasOwn(TEAM_IDS, p.head)) { const l = String(k).split('|'); return TEAM_IDS[p.head].map((i) => l[i]).filter((x) => x !== undefined && !NO_CONV_RE.test(x)); }
  return p.head === 'in' || p.head === 'out' ? [p.rest] : ITS.includes(p.head) ? [p.a] : [];
}
/** …with each of them as `as(id)` says, all at once: one may have the name now that the other one had */
function withIds(k, as) {
  const p = partsOf(k);
  if (GRANTS.includes(p.head)) { const m = MEMBER_RE.exec(p.who), who = m ? `member:${m[1]} ${as(m[2])} ${as(m[3])}` : p.who.replace(/^(conversation|agent):(.+)$/, (_, w, x) => `${w}:${as(x)}`); return `${p.head}|${p.door}|${p.resource}|${who}`; }
  if (Object.hasOwn(TEAM_IDS, p.head)) return String(k).split('|').map((x, i) => (TEAM_IDS[p.head].includes(i) && !NO_CONV_RE.test(x) ? as(x) : x)).join('|');
  return p.head === 'in' || p.head === 'out' ? `${p.head}|${p.a}|${as(p.rest)}` : ITS.includes(p.head) ? `${p.head}|${as(p.a)}` : String(k);
}
const withId = (k, from, to) => withIds(k, (x) => (x === from ? to : x));

// ── a line ──
const FIELDS = Object.freeze(['n', 'at', 'act', 'by', 'via', 'sets', 'under', 'how', 'ask', 'why', 'of', 'old', 'found']);
const BY_FIELDS = Object.freeze({ person: ['id', 'name'], agent: ['id', 'name', 'job', 'key'], key: ['id'], hub: ['id'], program: ['id', 'name'], unknown: ['said'] });
const no = (why) => { throw Object.assign(new Error(`no line of the book: ${why}`), { code: 'EBADLINE', said: why }); };
const known = (o, fields, what) => { for (const f of Object.keys(o)) if (!fields.includes(f)) no(`${what} has a field «${f.slice(0, 40)}» that the table does not know`); };
const clean = (t, max) => String(t).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
const word = (x, what, re = /^[\w.:/ -]{1,200}$/) => (typeof x === 'string' && re.test(x) ? x : no(`${what} is no word: ${String(x).slice(0, 60)}`));
/** an author as a line has it: the closed fields of its kind, each through the masker (a conversation is often called by its first message). A name with an address in it is left out: the id is there */
function authorOf(by) {
  if (!by || typeof by !== 'object' || !KINDS.includes(by.kind)) no('its author is none');
  const out = { kind: by.kind }, may = BY_FIELDS[by.kind]; known(by, ['kind', ...may], 'an author');
  for (const f of may) if (by[f] !== undefined && by[f] !== null && by[f] !== '') { const t = clean(mask(by[f]), f === 'name' ? NAME_MAX : WORD_MAX); if (t && !(f === 'name' && t.includes('@'))) out[f] = t; }
  if (by.kind === 'hub' && !Object.prototype.hasOwnProperty.call(RULES, out.id || '')) no(`VibeSpace has no rule «${String(by.id).slice(0, 40)}»`);
  if (['person', 'agent', 'key'].includes(by.kind) && !out.id) no(`an author of the kind ${by.kind} has no id`);
  return out;
}
function setOf(s, act) {
  if (!s || typeof s !== 'object') no('a set is none'); known(s, ['k', 'from', 'to', 'fell', 'was'], 'a set');
  const row = ACTS[act], out = {};
  if (act === 'renamed') { if (s.k !== undefined) no('a changed id has no key'); return { from: word(s.from, 'an id', /^\S{1,200}$/), to: word(s.to, 'an id', /^\S{1,200}$/) }; }
  if (typeof s.k !== 'string' || s.k.length > KEY_MAX || /[\u0000-\u001f\u007f]/.test(s.k) || !row.keys.includes(partsOf(s.k).head)) no(`«${String(s.k).slice(0, 60)}» is no key of the act ${act}`);
  out.k = safeKey(s.k);
  for (const f of ['from', 'to']) { const v = s[f] === undefined ? null : s[f]; if (typeof v === 'function' || (typeof v === 'number' && !Number.isFinite(v)) || JSON.stringify(v).length > VALUE_MAX) no(`${f} of ${s.k.slice(0, 60)} cannot be kept`); out[f] = v; }
  if (s.fell === true) out.fell = true;
  if (s.was !== undefined) out.was = typeof s.was === 'string' && s.was.length <= KEY_MAX && row.keys.includes(partsOf(s.was).head) ? safeKey(s.was) : no('what it came out of is no key');
  return out;
}
/** THE ONLY WAY TO A LINE. Throws where the table does not know something of it (EBADLINE) */
function lineOf(raw) {
  const r = raw && typeof raw === 'object' ? raw : no('nothing was given'); known(r, FIELDS, 'a line');
  if (!Number.isSafeInteger(r.n) || r.n <= 0) no('its number is none'); if (!Number.isFinite(r.at) || r.at < 0) no('its time is none');
  if (!Object.prototype.hasOwnProperty.call(ACTS, r.act)) no(`there is no act «${String(r.act).slice(0, 40)}»`);
  if (!Array.isArray(r.sets) || !r.sets.length || r.sets.length > SETS_MAX) no(`it says ${Array.isArray(r.sets) ? r.sets.length : 'no'} things`);
  const under = r.under === undefined ? [] : r.under; if (!Array.isArray(under) || under.some((k) => typeof k !== 'string' || k.length > KEY_MAX)) no('a right it was done by is no key');
  const out = { n: r.n, at: Math.floor(r.at), act: r.act, by: authorOf(r.by) };
  if (r.via) out.via = word(clean(r.via, WORD_MAX), 'its door', /^[^\u0000-\u001f]{1,200}$/);
  if (r.how) out.how = HOWS.includes(r.how) ? r.how : no(`there is no «${String(r.how).slice(0, 40)}» in how it was done`);
  out.sets = r.sets.map((s) => setOf(s, r.act)); out.under = [...new Set(under.map(safeKey))].slice(0, out.by.kind === 'hub' && out.by.id === 'clear' ? SETS_MAX : UNDER_MAX);   // (a cleared chat carries each key on from the one it was: as many as a line has things)
  if (r.ask) out.ask = word(String(r.ask), 'an item', /^[\w.:-]{1,120}$/); if (r.why) { const w = clean(mask(r.why), WORD_MAX); if (w) out.why = w; }
  if (r.of !== undefined && r.of !== null) out.of = Number.isSafeInteger(r.of) && r.of > 0 ? r.of : no('the line it belongs to is none');
  for (const f of ['old', 'found']) if (r[f] !== undefined && r[f] !== false) out[f] = r[f] === true ? true : no(`${f} is no yes`);
  return out;
}
/** one act of more things than a line holds → the first and the ones that belong to it (`of`); `mint()` gives each its number */
function linesOf(raw, mint) {
  const out = []; for (let i = 0; i < raw.sets.length; i += SETS_MAX) out.push(lineOf({ ...raw, n: mint(), sets: raw.sets.slice(i, i + SETS_MAX), ...(i ? { of: out[0].n } : {}) }));
  return out;
}
/** a line as the file has it → the line, or null: not one that this version can read. (Read loosely: a later version's acts and fields stay what they are) */
function readLine(text) { let l = null; try { l = JSON.parse(text); } catch { return null; } return l && Number.isSafeInteger(l.n) && typeof l.act === 'string' && Array.isArray(l.sets) && l.by && typeof l.by === 'object' ? l : null; }

// ── the reading ──
/** did this set change anything? (A line may also say that a thing was looked at and stays: from = to) */
const moved = (s) => JSON.stringify(s.from) !== JSON.stringify(s.to);
/** lines in hand as a book (src/server/trail-worker.js has the same four over the file) → { last(k, below, may): the newest line that changed this key in front of the number `below`, and for which `may(line, set)` holds → { line, set } | null ·
 *  of(k): all that name it · numbers(k): their numbers alone · into(id) → [{ n, from }] and outOf(id) → [{ n, to }]: the changes of an id into this one, and of this one into another · keys(): every key that a line names }. Each number is taken once: an append without an answer may stand twice */
function bookOf(lines) {
  const by = new Map(), into = new Map(), out = new Map(), seen = new Set(), put = (m, k, v) => { if (m.has(k)) m.get(k).push(v); else m.set(k, [v]); };
  for (const l of lines) { if (!l || seen.has(l.n)) continue; seen.add(l.n); for (const s of l.sets) if (l.act === 'renamed') { put(into, s.to, { n: l.n, from: s.from }); put(out, s.from, { n: l.n, to: s.to }); } else if (s && s.k) put(by, s.k, l); }
  const of = (k) => by.get(k) || [];
  return { of, numbers: (k) => of(k).map((l) => l.n), last: (k, below = Infinity, may = null) => lastOf([...of(k)].sort((a, b) => b.n - a.n), k, below, may), into: (id) => into.get(id) || [], outOf: (id) => out.get(id) || [], keys: () => by.keys() };
}
/** …of lines with the newest first (any that can be gone through: one is read no further than it is asked) */
function lastOf(lines, k, below, may) { for (const line of lines) { if (line.n >= below) continue; const set = line.sets.find((s) => s.k === k && moved(s)); if (set && (!may || may(line, set))) return { line, set }; } return null; }
/** WHOSE NAME WAS THAT, THEN? An id belongs to one conversation for a stretch of time: from the day that it was last given away (it went on as another id, and was opened again as a conversation of its own) to the day that it is given away next. Everything below goes by stretches, for a name alone says nothing:
 *  what was said of an id before it went on is of the one that it became, and what is said of it since is its own. However often the ids of two in one key changed, and in whichever order.
 *  THE NAMES OF ONE CONVERSATION, called `id` in front of the number `below` → [{ id, above, below }], that one first: a line counts for it whose number lies between the two */
const NAMES_MAX = 2000;
const openedAt = (book, id, at) => { let n = 0; for (const c of book.outOf(id)) if (c.n < at && c.n > n) n = c.n; return n; };
function namesOf(book, id, below = Infinity) {
  const out = [{ id, above: openedAt(book, id, below), below }], seen = new Set();
  for (let i = 0; i < out.length && out.length < NAMES_MAX; i++) for (const c of book.into(out[i].id)) if (c.n > out[i].above && c.n < out[i].below && !seen.has(c.n)) { seen.add(c.n); out.push({ id: c.from, above: openedAt(book, c.from, c.n), below: c.n }); }
  return out;
}
/** …and the one it has now: what it was called in a line of the number `from` may have changed since, more than once */
function nowOf(book, id, from = 0) {
  let is = id, at = from; for (let i = 0; i < NAMES_MAX; i++) { let c = null; for (const x of book.outOf(is)) if (x.n > at && (!c || x.n < c.n)) c = x; if (!c) break; is = c.to; at = c.n; }
  return is;
}
/** is it of a door whose rows stay under the id that they were written with? A line under any name of a conversation is of it there, whenever it was said */
const staysPut = (k) => { const p = partsOf(k); return GRANTS.includes(p.head) && !movesWithId(p.door); };
/** a key of the line `n` with each of those it names under the name of now */
const nowKey = (book, k, n) => withIds(k, (id) => nowOf(book, id, staysPut(k) ? 0 : n));
/** …of every line that names it: one key, or several where an id in it was opened again */
const nowKeys = (book, k) => (idsIn(k).some((id) => book.outOf(id).length) ? [...new Set(book.numbers(k).map((n) => nowKey(book, k, n)))] : [k]);
/** one key under each name that whom it names had → [{ k, above, below }]: of two of them only what they were called at one time. (At the doors whose rows stay under the old id, a line under any name of it is of it) */
function underNames(book, key, below = Infinity) {
  const k = safeKey(key), stays = staysPut(k); let out = [{ as: new Map(), above: 0, below }];
  for (const id of new Set(idsIn(k))) { const its = namesOf(book, id, below); out = out.flatMap((x) => its.flatMap((n) => { const above = stays ? 0 : Math.max(x.above, n.above), to = stays ? below : Math.min(x.below, n.below); return above < to ? [{ as: new Map([...x.as, [id, n.id]]), above, below: to }] : []; })); }
  return out.map(({ as, ...x }) => ({ k: withIds(k, (id) => as.get(id) || id), ...x }));
}
/** WHAT A LINE ONLY PUT BACK, OR CARRIED OVER: the value that somebody else had given → { to } | null: this line is its own source. Opened once more in the mode SAVED with it; a write that did not go through, and a later step that failed, put back what stood; an update
 *  carries over what was there, in another form maybe; what `fell` and stands all the same went along with another act (whoever had said it left). Such a line gave nobody anything, and whoever reads on hears who did */
const BACK = Object.freeze({ 'not-saved': 'to', 'rolled-back': 'to', 'start-completes': 'to', migration: 'from' });
/** …in the mode that is kept with it (`saved`), or that it ran in before and goes on in (`ran`) */
const KEPT = Object.freeze(['saved', 'ran']);
function putBack(line, set) { const f = set.fell === true ? 'from' : KEPT.includes(line.how) ? 'to' : line.by.kind === 'hub' && Object.prototype.hasOwnProperty.call(BACK, line.by.id) ? BACK[line.by.id] : null; return f && set.to !== null && set[f] !== null ? { to: set[f] } : null; }
/** THE LAST WORD SAID OF A KEY in front of the number `below` → { line, set, again?, stands? } | null (`stands`: what it is now, where the line that gave it had it in another form), also under an earlier name of whom it names. What is of a Task Group ended with it: a deleted group's one line says it for all of them (of a key that no line ever named it
 *  says nothing). Where that word only put a value back, it is the line that gave it; `again` = when one was last opened in the mode that it kept */
function newest(book, key, below = Infinity) {
  const names = underNames(book, key, below), last = (may, upTo = Infinity) => { let best = null; for (const x of names) { const hit = book.last(x.k, Math.min(x.below, upTo), may); if (hit && hit.line.n > x.above && (!best || hit.line.n > best.line.n)) best = hit; } return best; };
  const is = last(null); if (!is) return null;
  if (is.set.fell && is.set.was && is.set.to !== null) { const src = newest(book, is.set.was, is.line.n); return src && src.set.to !== null ? { ...src, stands: is.set.to } : is; }   // (it came out of another key as that one was made less: whoever gave that one gave this)
  if (is.set.to !== null) { const p = partsOf(key), end = IN_GROUP.includes(p.head) ? book.last(K.group(p.a), below, (l, s) => s.to === null) : null; if (end && end.line.n > is.line.n) return end; }
  const back = putBack(is.line, is.set); if (!back) return is;
  const its = (s) => JSON.stringify(s.to) === JSON.stringify(back.to); let at = is;
  // (it goes on in the mode that it ran in: whoever gave that one, by the line before. A word for its next start that named another one says nothing of it, nor does any that such a one took the place of)
  while (at.line.how === 'ran') { const near = last(null, at.line.n), p = near && near.line.how === 'next' && !its(near.set) ? last((l) => l.how !== 'next', at.line.n) : near; if (!p || p.set.to === null || !its(p.set)) return is; at = p; }
  // (a mode that is kept: another word about it, in between, and whoever said the older one did not pick this one. What a card or a plan said was of one run)
  const word = (l, s) => at.line.how === 'saved' && ['person', 'agent', 'key', 'hub'].includes(l.by.kind) && !['card', 'plan'].includes(l.how) && s.to.mode !== 'plan';
  const was = at !== is && !putBack(at.line, at.set) ? at : last((l, s) => !putBack(l, s) && s.to !== null && (its(s) || word(l, s)), at.line.n); return was && its(was.set) ? { ...was, ...(KEPT.includes(is.line.how) ? { again: is.line.at } : {}), ...(JSON.stringify(was.set.to) === JSON.stringify(is.set.to) ? {} : { stands: is.set.to }) } : is;
}
/** every line that names a key, under each name of whom it names, the newest first → [{ line, set }] */
function allOf(book, key) {
  const out = new Map(); for (const x of underNames(book, key)) for (const line of book.of(x.k)) if (line.n < x.below && line.n > x.above) for (const set of line.sets) if (set.k === x.k) out.set(line.n, { line, set });
  return [...out.values()].sort((a, b) => b.line.n - a.line.n);
}
/** is the key `u` this very one under the name it had before: of a conversation that went on as another (RULES `clear`), or of a thing that has another number now (`window-went-on`: what is kept from a member of a team) */
const CARRIES = Object.freeze(['clear', 'window-went-on', 'left-out-along']);
function asBefore(u, k) { const four = (x) => String(x).split('|').slice(0, 4).join('|'); if (partsOf(u).head === 'not' && partsOf(k).head === 'not' && four(u) === four(k)) return true; const a = idsIn(u), b = idsIn(k), i = a.findIndex((x, j) => x !== b[j]); return u === k || (i >= 0 && a.length === b.length && withId(u, a[i], b[i]) === k); }
/** …and what a line leans on: a key of the same one where it has several (a row that goes on under another name names all of its people); of a place that went on, that place as it was before; of a right, the one of the same name. A mode leans on the mode of whoever set it and on the right to;
 *  nothing else leans on a mode */
function leansOn(line, k) {
  const p = partsOf(k), all = (Array.isArray(line.under) ? line.under : []).filter((x) => p.head === 'mode' || partsOf(x).head !== 'mode'), act = (x) => (partsOf(x).head === 'right' ? String(x).split('|')[2] : '');
  // (VibeSpace's own step that carries a place on leads on from what that one was, and from nothing else in that line)
  const its = p.who ? all.filter((x) => partsOf(x).who === p.who) : p.head === 'right' && line.by.kind !== 'hub' ? all.filter((x) => act(x) === act(k)) : []; if (its.length) return its;
  if (line.by.kind !== 'hub') return all; const was = all.filter((x) => asBefore(x, k)); return was.length || !p.who || CARRIES.includes(line.by.id) ? was : all;
}
/** FROM ONE KEY UP TO WHOEVER BEGAN IT → [{ k, depth, line, set } | { k, depth, none }], each key once, at most DEPTH_MAX deep. A person, a program and whoever is not known end it; an agent and a rule of VibeSpace lead on to what they
 *  leaned on. A line that leans on its own key (whoever takes back what it gave) leads on to that key's line before it. `none`: 'not-recorded' (no line says it), 'too-deep', 'circle' (another key stands between the two) */
function walk(book, key, { below = Infinity, max = DEPTH_MAX } = {}) {
  const out = [], seen = new Set();
  const go = (k, before, depth, on = []) => {
    const it = before === Infinity ? k : nowKey(book, k, before);   // (the same one by another name is the same one)
    if (on[on.length - 1] !== it) { if (on.includes(it)) { out.push({ k, depth, none: 'circle' }); return; } if (seen.has(it)) return; } seen.add(it); if (depth > max) { out.push({ k, depth, none: 'too-deep' }); return; }
    const hit = newest(book, k, before); if (!hit) { out.push({ k, depth, none: 'not-recorded' }); return; }
    out.push({ k, depth, ...hit }); if (['agent', 'hub', 'key'].includes(hit.line.by.kind)) for (const u of leansOn(hit.line, hit.set.k)) go(u, hit.line.n, depth + 1, [...on, it]);
  };
  go(safeKey(key), below, 0); return out;
}
/** BY WHICH WAY ONE WAS OF THE TASK GROUP `goal`, AND WHERE THAT WAY BROKE → null: no line ever had it there · { k }: the key whose last word broke it (it was taken off a list, a folder went, one group was taken out from under the other, one was deleted or put away) ·
 *  {}: the book knows of no break. `names`: every name that conversation had, `me`: the one of now · `mine`: the groups it is in now, by the door's own word · `cwds`, `host`: where it works and on which machine, for a group whose folder found it there (`home`: what a `~` in such a folder stands for). A way is lost with the first thing of it that went; of several the one that was lost last:
 *  till then it was of that group. A group between the two may be put away: the road runs through it. `only`: the group itself, and none under it */
function wayTo(book, goal, { names = [], me = names[0] || '', mine = [], cwds = [], host = null, home = '', only = false } = {}, seen = {}) {
  const put = (m, a, b) => { if (!m.has(a)) m.set(a, new Set()); m.get(a).add(b); }, full = (f) => (home && /^~(?:\/|$)/.test(f) ? home + f.slice(1) : f);
  /** did the folder row `f` hold it, as the one folder rule has it: of its machine, and the folder it works in or one above that */
  const held = (f) => { const m = /^([^/~:]+)::(.*)$/.exec(f), path = m ? m[2] : full(f); return folderOnHost({ host: m ? m[1] : null }, host) && cwds.some((c) => insideFolder(c, path)); };
  // (gone through once for one question, however many Task Groups it is about: `seen`)   from: group → by what it was of it: 'now', its place on the 'list', or the key of a folder
  if (!seen.from) { seen.from = new Map(mine.map((g) => [g, new Set(['now'])])); seen.up = new Map(); for (const k of book.keys()) { const p = partsOf(k); if (p.head === 'parent') put(seen.up, p.a, p.rest); else if (!IN_GROUP.includes(p.head) || mine.includes(p.a)) continue; else if (['in', 'out'].includes(p.head)) { if (names.includes(p.rest) && nowKeys(book, k).some((x) => partsOf(x).rest === me)) put(seen.from, p.a, 'list'); } else if (p.head === 'folder' && held(p.rest)) put(seen.from, p.a, k); } }
  const from = seen.from, up = only ? new Map() : seen.up;
  const gone = (k) => { const h = newest(book, k); return h && h.set.to === null ? { k: h.set.k, n: h.line.n } : null; }, away = (g) => { const h = newest(book, K.group(g)); return h && (h.set.to === null || h.set.to.archived === true) ? { k: h.set.k, n: h.line.n } : null; };
  const off = (g) => { const i = gone(K.in(g, me)), o = newest(book, K.out(g, me)); return o && o.set.to !== null ? { k: o.set.k, n: i ? i.n : o.line.n } : i; };   // (who was taken off the list is marked so, and the mark has the last word of it)
  let best = null, left = 500; const first = (l) => l.filter(Boolean).reduce((a, b) => (a && a.n <= b.n ? a : b), null);
  const go = (g, lost, seen) => { if (left-- < 0) return; if (g === goal) { const x = first([away(goal), lost]); if (!best || !x || (best.n && x.n > best.n)) best = x || {}; return; } for (const p of up.get(g) || []) if (!seen.includes(p)) go(p, first([gone(K.parent(g, p)), lost]), [...seen, p]); };
  for (const [g, ways] of from) for (const k of ways) go(g, k === 'now' ? null : first([away(g), k === 'list' ? off(g) : gone(k)]), [g]);
  return best && (best.k ? { k: best.k } : {});
}

// ── what stands, held against the book ──
/** THE LAST WORD OF EVERY KEY OF THESE HEADS, each under the name its conversation has now (a changed id is one line: the keys that name it go along, but for the doors `stays` answers) → Map k → { to, n } */
function standsBy(book, heads, stays = () => false) {
  const now = new Map();
  for (const raw of book.keys()) {
    const p = partsOf(raw); if (!heads.includes(p.head)) continue; if (stays(p.door)) { const h = book.last(raw); if (h) now.set(raw, { to: h.set.to, n: h.line.n }); continue; }
    for (const k of nowKeys(book, raw)) { if (now.has(k)) continue; const h = newest(book, k); if (h) now.set(k, { to: h.stands === undefined ? h.set.to : h.stands, n: h.line.n }); }
  }
  return now;
}
/** …AND WHAT IS THERE (`standing`: [[k, to]]) → [{ k, from, to }]: where the book's last word is another one. A name that stayed beside the one it became, or that nobody could change (`stays`), is no difference */
function differs(now, standing, renames = []) {
  const there = new Map(standing.map(([k, to]) => [safeKey(k), to])), out = [], same = (a, b) => JSON.stringify(a) === JSON.stringify(b), later = new Map(renames.map((r) => [r.from, r.to]));
  const onward = (k) => { let x = k; for (let i = 0; i < 20; i++) { const id = idsIn(x).find((y) => later.has(y) && later.get(y) !== y); if (!id) break; x = withId(x, id, later.get(id)); } return x; };
  const over = new Set(), lost = new Set();
  for (const [k, to] of there) { const had = now.get(k); if (had && had.to !== null && same(had.to, to)) continue; const as = onward(k); if ((!had || had.to === null) && as !== k && (there.has(as) || (now.has(as) && now.get(as).to !== null))) { over.add(as); continue; } out.push({ k, from: had ? had.to : null, to }); }
  for (const [k, v] of now) if (v.to !== null && !there.has(k) && !over.has(k)) { const as = onward(k); if (as !== k && there.has(as)) continue; lost.add(k); out.push({ k, from: v.to, to: null }); }
  return out;
}

module.exports = { ACTS, TEAM_HEADS, KINDS, RULES, HOWS, FIELDS, SETS_MAX, UNDER_MAX, DEPTH_MAX, K, partsOf, safeKey, idsIn, withId, withIds, authorOf, lineOf, linesOf, readLine, bookOf, lastOf, leansOn, CARRIES, namesOf, nowOf, staysPut, nowKey, nowKeys, newest, allOf, walk, wayTo, standsBy, differs };
