'use strict';
// WHAT A CONVERSATION IS CALLED (row B-333c; the refactor, line C, step 8) ⇒ kb-file-structure «WHAT A CONVERSATION IS CALLED» — ORCH: the one writer of a live conversation's name. Some two hundred places of the hub read `session.name` and say it: to another agent, in a group's list, in a notice, in For you, in
// the figures, in the log. So that field is WHAT IT IS CALLED NOW, and nobody but this file sets it (scripts/test-called.mjs: a second writer is red).
//   · A NAME THAT THE PERSON GAVE (the person's own state, `customNames`: the page keeps it there, and so does the verb «rename») goes before every other. The page writes that one field and no more; the rest is done here, whoever wrote it: the
//     live name, its record, the program's own list where it has one (backend-caps `renameWriteback`), and every page is told.
//   · WHAT IT IS CALLED BY ITSELF (`_ownName`: what it was opened by, what its program calls it) is kept beside it for as long as the person's name stands, and goes on being written there: a title that the program finds meanwhile changes
//     nothing that is shown. Taken away, the person's name gives way to what the program said LAST.
//   · A NAME IT HAD UNTIL A MOMENT AGO (`_calledBefore`, a day) still finds it, for whoever writes to it by that name; where another one is called so by now, nobody is picked (src/server/groups-engine.js resolveMember).
//   · ONE READER OF THE SAVED NAMES (`savedName`), for a conversation that does not run.
//   · A NAME GIVEN BEFORE THE CONVERSATION HAS AN ID OF ITS OWN is kept by the page under the window's: it is shown at once, and owed to the conversation (src/stated-picks.js), which has it under its own id as soon as it has one, whoever's page is open then.
//   · A NAME THAT THE PERSON GAVE IS NO WORD OF THE PROGRAM's (`_namesGiven`): Claude Code is started with it and writes it down as its own title. So it is not what the conversation is called by once the person has taken it away.
//     Its record keeps those names over its end (`remember`).
//   · ONE ACT, `rename`, for everybody who renames: a person's page, an automation's key, a lead of a team.
const { capsOf } = require('../backend-caps.js');
const { nobodysName, ownIn } = require('../session-name.js');
const { addressableId } = require('../claude-lock-capture.js');
const PICKS = require('../stated-picks.js'), { ofKey } = PICKS;

const BEFORE_MS = 24 * 3600 * 1000, BEFORE_MOST = 5, GIVEN_MOST = 20, NAME_MOST = 120;
const word = (v) => (typeof v === 'string' ? v.trim() : '');
/** the window's plain name: «Session 3», by its own number */
const plainName = (id) => { const m = /^sess-(\d+)-/.exec(String(id || '')); return m ? `Session ${m[1]}` : 'Session'; };

/** what this hub hands it at its start: { sessions(): Map id → session, state(): the person's own state (throws where it cannot be read now), keyOf(session): `<program>:<its own id>`, or '' while it has none of its own, persist(session, facts), tell(): every page hears
 *  of the list, save(key, name): the one field of the person's state, landed(key, name): is it on disk, isThere(key): is there such a conversation at all (one that runs is not asked about), log } */
let deps = {};
const wire = (d) => { deps = { ...deps, ...d }; };

/** the person's name for that conversation (`<program>:<its id>`): '' = none, undefined = the list cannot be read now. `state`: whoever is handed the person's own state by its maker asks that one, by this very rule */
function savedName(key, state = deps.state) { let st; try { st = typeof state === 'function' ? state() : null; } catch { return undefined; } return word(ofKey((st || {}).customNames, String(key || ''))); }
/** what a notice calls a live one: the person's name as `state` has it now, else what it is called, else its window's id */
const calledIn = (s, id = '', state = deps.state) => { const cid = s && addressableId(s); return (cid && savedName(`${s.backend || 'claude'}:${cid}`, state)) || (s && word(s.name)) || id || ''; };
/** …for a live one: by its own id, and where that has none, by its window's */
function savedFor(s, id) { const key = keyOf(s), a = key ? savedName(key) : ''; return a || a === undefined || !id ? a : savedName(`${s.backend || 'claude'}:${id}`); }
const keyOf = (s) => (s && typeof deps.keyOf === 'function' ? deps.keyOf(s) || '' : '');
/** …of every one that has one → { its id: the name } (a list that cannot be read now throws) */
function savedNames(state = deps.state) { const l = ((typeof state === 'function' && state()) || {}).customNames || {}, out = {}; for (const k of Object.keys(l)) if (k.includes(':') && word(l[k])) out[k.slice(k.indexOf(':') + 1)] = word(l[k]); return out; }

/** the one place where the live name is set */
function shown(s, name, explicit, now = Date.now()) {
  const was = word(s.name); if (was && was !== name) s._calledBefore = [{ name: was, until: now + BEFORE_MS }, ...(s._calledBefore || []).filter((x) => x.name !== was && x.name !== name && x.until > now)].slice(0, BEFORE_MOST);
  s.name = name; s._nameExplicit = explicit === true;
}
/** did a person give it that name once: then it is no title of its program's, whoever wrote it down */
const wasGiven = (s, name) => !!s && Array.isArray(s._namesGiven) && s._namesGiven.includes(word(name));
/** …once more */
const gave = (s, name) => { s._namesGiven = [name, ...(s._namesGiven || []).filter((x) => x !== name)].slice(0, GIVEN_MOST); };
/** what it is called by itself → { name, explicit: did somebody give it at its opening } */
const ownOf = (s) => s._ownName || { name: s.name || '', explicit: s._nameExplicit === true };
/** …is another from now on: what its program says, or what its window has for it. Shown where no name of the person's stands → did what is shown change */
function own(s, name, { explicit = ownOf(s).explicit } = {}) {
  if (s._ownName) { if (word(s._ownName.name) === s.name && name !== s.name) gave(s, s.name); s._ownName = { name, explicit: explicit === true }; return false; }
  const moved = s.name !== name; shown(s, name, explicit); return moved;
}
/** A WINDOW GOES ON WITH ANOTHER CONVERSATION, or takes one back: everything of the name at once (`kept`: what `of` gave, or a name with `explicit`); nobody has a former name of the one before */
function put(s, { name, explicit = false, own: o = null, given = null } = {}) { s._calledBefore = null; s._namesGiven = given; s._ownName = o; s.name = name; s._nameExplicit = explicit === true; }
const of = (s) => ({ name: s.name, explicit: s._nameExplicit === true, own: s._ownName || null, given: s._namesGiven || null });
/** the record's fields of it (data/session-meta); a live one has them back from there (src/server/boot-restore.js sessionFromMeta) */
const facts = (s) => ({ name: s.name, nameExplicit: s._nameExplicit === true, ownName: s._ownName || null, calledBefore: s._calledBefore && s._calledBefore.length ? s._calledBefore : null, namesGiven: s._namesGiven || null });

/** THE PERSON'S NAME, AS IT IS SAVED NOW, laid on a live conversation → its record's fields, and `moved`: is it called otherwise now; or null: it stands so already, or the list cannot be read now (what is shown stands) */
function settle(s, id = '') {
  if (!s) return null; const given = savedFor(s, id); if (given === undefined) return null;
  if (given) {
    if (!keyOf(s)) owe(s, given);
    // (opened again under the person's own name: what it is called by itself is heard later, or is the window's plain name)
    const o = s._ownName || (s.name !== given ? { name: s.name || '', explicit: s._nameExplicit === true } : s._nameExplicit === true ? { name: '', explicit: false } : { name: given, explicit: false }), both = word(o.name) === given || (word(s._cliTitle) === given && !(s.name === given && s._nameExplicit === true));   // (one that was started under the name: that title may be its echo)
    if (s._ownName && s.name === given && (both || wasGiven(s, given))) return null;   // `both`: its program calls it so too, which stays the program's word when the person takes theirs away
    const moved = s.name !== given; s._ownName = o; if (!both) gave(s, given); shown(s, given, true); return { ...facts(s), moved };
  }
  if (!s._ownName) return null; const o = s._ownName, its = (n) => (wasGiven(s, n) ? '' : word(n)), by = o.explicit && its(o.name); s._ownName = null; if (!keyOf(s)) owe(s, '');
  const echo = !!s._cliTitle && wasGiven(s, s._cliTitle); if (echo) s._cliTitle = null;   // (kept as its title by a release that took the name its program was started with for one)
  const name = by || word(s._cliTitle) || its(o.name) || plainName(id), moved = s.name !== name; shown(s, name, !!by); return { ...facts(s), ...(echo ? { cliTitle: null } : {}), moved };
}
/** A CONVERSATION IS OPENED AGAIN: what the record of its last end knows of its names (`meta`: src/server/boot-restore.js keptMetaOfSession) — those that the person gave it, which its program may have written down as its own; and, under the person's name, what it is called by itself */
function remember(s, id, meta) {
  const names = (meta && Array.isArray(meta.namesGiven) ? meta.namesGiven : []).map(word).filter(Boolean); if (names.length) s._namesGiven = names.slice(0, GIVEN_MOST);
  if (!s._ownName && meta && s.name && s.name === savedFor(s, id)) { const o = ownIn(meta); if (o.name && (meta.ownName || o.name !== s.name)) s._ownName = o; }
}
/** …of one that has no id of its own yet: what it owes itself (src/stated-picks.js) is that name from now on, or none where it was taken away */
function owe(s, name) {
  if (name) { const p = PICKS.handChange(s, { name }); if (p) s._picks = p; return; }
  if (!PICKS.owes(s) || !s._picks.name) return; const { name: _gone, ...rest } = s._picks; s._picks = { ...rest, ...(Array.isArray(rest.over) ? { over: rest.over.filter((k) => k !== 'name') } : {}) };
}
/** …said on: its record, its program's own list, every page. `told`: false as a start of the hub lays them (the program has it) */
function settled(s, id, { back = true } = {}) {
  const { moved, ...f } = settle(s, id) || { moved: null }; if (moved === null) return false; const say = (what, fn) => { try { fn(); } catch (e) { (deps.log || console).warn(`[called] ${id}: ${what} (${(e && (e.code || e.name)) || 'an error'})`); } };
  if (typeof deps.persist === 'function') say('the name was not written in its record', () => deps.persist(s, f));
  if (back && moved) say('its program did not take the name', () => toProgram(s));
  return true;
}
/** …in the program's own list of names, where it has one (backend-caps `renameWriteback`). A name that nobody gave goes to none (src/session-name.js handedName) */
function toProgram(s) { if (capsOf(s.backend).renameWriteback && s.mode === 'chat' && s.pty && !nobodysName(s.name, '', s.cwd)) s.pty.write(JSON.stringify({ type: 'set-thread-name', name: s.name }) + '\n'); }
/** THE SAVED NAMES CHANGED, whoever wrote them (src/routes/persistence.js, each time they are on the disk; a start of the hub): every live conversation is called as they say → how many changed */
function follow({ back = true } = {}) { let n = 0; for (const [id, s] of (typeof deps.sessions === 'function' && deps.sessions()) || []) if (s && settled(s, id, { back })) n++; if (n && typeof deps.tell === 'function') { try { deps.tell(); } catch { /* the next telling has it */ } } return n; }

/** A CONVERSATION IS RENAMED, one that runs or not → { ok, name: what it is called now, given: is that the person's } once it is on disk, or { ok: false, code }: 'bad_name' (none, or longer than it may be) · 'no_conversation' · 'store_unread': the person's state cannot be read now, nothing is changed ·
 *  'not_saved': it is called so, and the disk has not taken it yet (it is written again). `key`: `<program>:<its id>`; `id`: the window of one that runs; `name`: null takes the person's name away */
async function rename({ key = '', id = '', name = null } = {}) {
  const gone = name === null, n = word(name).replace(/\s+/g, ' '); if (!gone && (!n || n.length > NAME_MOST)) return { ok: false, code: 'bad_name' };
  const all = (typeof deps.sessions === 'function' && deps.sessions()) || new Map(), runs = id && all.has(id) ? [id, all.get(id)] : key ? [...all].find(([, s]) => s && keyOf(s) === key) || null : null, at = runs ? keyOf(runs[1]) || `${runs[1].backend || 'claude'}:${runs[0]}` : String(key);
  if (!runs && (!at.includes(':') || (typeof deps.isThere === 'function' && !(await deps.isThere(at))))) return { ok: false, code: 'no_conversation' };
  try { deps.save(at, gone ? '' : n); } catch (e) { return { ok: false, code: e && e.code === 'store_unread' ? 'store_unread' : 'not_saved' }; }
  if (runs && settled(runs[1], runs[0]) && typeof deps.tell === 'function') deps.tell(); const given = gone ? '' : n, said = { name: runs ? runs[1].name : given || null, given: !!given };
  return (await (typeof deps.landed === 'function' ? deps.landed(at, given) : true)) ? { ok: true, ...said } : { ok: false, code: 'not_saved', ...said };
}
/** the names it had within the last day, for whoever writes to it by one of them */
const before = (s, now = Date.now()) => ((s && s._calledBefore) || []).filter((x) => x.until > now && x.name !== s.name).map((x) => x.name);

module.exports = { wire, savedName, savedNames, calledIn, ownOf, own, put, of, facts, ownIn, remember, settle, settled, wasGiven, rename, back: toProgram, follow, before, plainName, BEFORE_MS };
