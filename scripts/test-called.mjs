#!/usr/bin/env node
// ROW B-333c: WHAT A CONVERSATION IS CALLED IS WRITTEN IN ONE PLACE (src/server/called.js). Some two hundred places of the hub read a conversation's live name and say it: to another agent, in a group's list, in a notice, in For you. A person who
// renames it writes one field of their own state; the live name follows, its record, its program's own list, and every reader has the new one. What the program calls it meanwhile is kept beside it, and is what it is called by once the
// person's name is taken away. Nobody else writes a live name: a census of the tree. On a real hub: scripts/test-shown-name-hub.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, REPO = path.resolve(new URL('..', import.meta.url).pathname), at = (f) => path.join(REPO, f), read = (f) => fs.readFileSync(at(f), 'utf8');
const HOME = scratch('called'); fs.mkdirSync(HOME, { recursive: true }); process.env.HOME = HOME;
const C = require(at('src/server/called.js')), F = 'src/server/called.js', MUT = mutantCopies('called', REPO), red = (from, to, name) => MUT.load(F, anchored(read(F), from, to, name), name);
const { addressableId } = require(at('src/claude-lock-capture.js')), PICKS = require(at('src/stated-picks.js'));

/** a hub with these conversations in it: the person's own state, its disk, the records, what every page and every program was told */
let n = 0;
function hub(mod = C) {
  const all = new Map(), w = { all, names: {}, unread: false, lost: false, metas: {}, told: 0, wrote: [], there: new Set() };
  const state = () => { if (w.unread) throw Object.assign(new Error('unread'), { code: 'store_unread' }); return { customNames: w.names }; };
  mod.wire({ sessions: () => all, state, keyOf: (s) => { const c = addressableId(s); return c ? `${s.backend || 'claude'}:${c}` : ''; }, persist: (s, f) => { w.metas[s.sockName] = { ...(w.metas[s.sockName] || {}), ...f }; }, tell: () => { w.told++; }, log: { warn() { } },
    save: (key, name) => { state(); w.names = { ...w.names }; if (name) w.names[key] = name; else delete w.names[key]; }, landed: async (key, name) => !w.lost && (w.names[key] || '') === name, isThere: async (key) => w.there.has(key) });
  w.chat = (more = {}) => { const id = `sess-${++n}-1700000000000`, cid = `c0c0c0c0-0000-4000-8000-${String(n).padStart(12, '0')}`; const s = { backend: 'claude', mode: 'chat', cwd: '/srv/harbour', name: `Session ${n}`, _nameExplicit: false, sockName: `cw-${n}`, claudeSessionId: cid, backendSessionId: cid, pty: { write: (l) => w.wrote.push(JSON.parse(l)) }, ...more }; all.set(id, s); return { id, s, cid, key: `${s.backend}:${cid}` }; };
  /** the page's road: one field of the person's state, and then its landing (src/routes/persistence.js onUserStateWrite) */
  w.page = (key, name) => { w.names = { ...w.names }; if (name) w.names[key] = name; else delete w.names[key]; return mod.follow(); };
  w.brain = require(at('src/server/session-brain.js')).create({ engine: {}, activeSessions: all, broadcastActiveSessions: () => { w.told++; }, getSessionMetaStore: () => ({ readSessionMeta: (k) => w.metas[k] || {}, writeSessionMeta: (k, m) => { w.metas[k] = m; } }) });
  return w;
}
const as = (s) => `${s.name}${s._nameExplicit ? ' (given)' : ''}`;

console.log('① A PERSON\'S NAME GOES BEFORE THE PROGRAM\'S, AND GIVES WAY TO ITS LAST WORD');
{
  const run = (mod) => { const w = hub(mod), { s, key } = w.chat(), out = []; const say = () => out.push(as(s)); w.brain.noteTitle(s, 'Launch post, draft'); say(); w.page(key, 'My launch'); say(); w.brain.noteTitle(s, 'Launch post, second'); say(); w.brain.noteTitle(s, 'Launch post, third'); say(); w.page(key, ''); say(); w.brain.noteTitle(s, 'Launch post, fourth'); say(); return { out: out.join(' · '), w, s }; };
  const g = run(C), WANT = 'Launch post, draft · My launch (given) · My launch (given) · My launch (given) · Launch post, third · Launch post, fourth';
  ok(g.out === WANT, `titled, renamed, titled twice more, the name taken away, titled again: ${g.out}`, g.out);
  ok(g.w.metas[g.s.sockName].name === 'Launch post, fourth' && g.w.metas[g.s.sockName].ownName === null && g.w.told >= 4, 'its record and every page have it each time', g.w.metas[g.s.sockName]);
}
{
  // what it is called by itself, heard from nobody but its window: a program that writes no title (`_cliTitle`) and says its thread's name
  const run = (mod) => { const w = hub(mod), { s, key } = w.chat({ backend: 'codex', claudeSessionId: null }); mod.own(s, 'The lock'); w.page(key, 'Mine'); mod.own(s, 'The lock, again'); const during = as(s); w.page(key, ''); return `${during} · ${as(s)}`; };
  const g = run(C), r = run(red("s._ownName = { name, explicit: explicit === true }; return false; }", 'return false; }', 'its own word of meanwhile dropped'));
  ok(g === 'Mine (given) · The lock, again' && r === 'Mine (given) · The lock', `a thread's own name, heard while the person's stood: ${g}; RED (not kept): ${r}`, { g, r });
  { const y = hub(), f = y.chat({ host: 'm-1' }); y.brain.noteTitle(f.s, 'Far tides'); y.page(f.key, 'Mine, there'); y.brain.noteTitle(f.s, 'Far tides, second'); const during = as(f.s); y.page(f.key, ''); ok(during === 'Mine, there (given)' && as(f.s) === 'Far tides, second', 'one that runs on another device: the same', [during, as(f.s)]); }
  const over = run(red("  if (s._ownName) { if (word(s._ownName.name)", "  if (s._ownName && false) { if (word(s._ownName.name)", 'laid over it')); ok(/^The lock, again/.test(over), `RED (the program's word laid over the person's): ${over}`, over);
}

{
  // the field for a new name has its title in it: pressed as it stands, that is a name of the person's, and the program's word all the same
  const run = (mod, next = '') => { const w = hub(mod), { s, key } = w.chat(); w.brain.noteTitle(s, 'Tides'); w.page(key, 'Tides'); const on = as(s); if (next) { w.brain.noteTitle(s, next); w.brain.noteTitle(s, 'Tides'); } w.page(key, ''); return `${on}, then ${as(s)}`; };
  const g = run(C), m = run(C, 'Tides, second'), r = run(red('if (!both) gave(s, given);', 'gave(s, given);', 'its title taken for the person\'s'));
  ok(g === 'Tides (given), then Tides' && m === 'Tides (given), then Tides, second', `given the very name that its program calls it by, and taken away: ${g}; its program calling it otherwise meanwhile, and its file having the person's as a title: ${m}`, [g, m]); ok(/then Session \d+$/.test(r), `RED (that title taken for the person's alone): ${r}`, r);
}

console.log('② A CONVERSATION THAT HAS NO ID OF ITS OWN YET');
{
  const run = (mod) => { const w = hub(mod), x = w.chat({ claudeSessionId: null, backendSessionId: null, _picks: PICKS.birthPicks ? { account: 'sub-a' } : {} }), win = `claude:${x.id}`; w.page(win, 'Before it began'); const shown1 = as(x.s), owed = x.s._picks.name || ''; w.page(win, ''); const gone = as(x.s), left = x.s._picks.name || ''; w.page(win, 'Before it began'); x.s.claudeSessionId = x.s.backendSessionId = x.cid; mod.follow(); return `${shown1} · owed «${owed}» · ${gone} · owed «${left}» · ${as(x.s)}`; };
  const g = run(C), WANT = (k) => `Before it began (given) · owed «Before it began» · Session ${k} · owed «» · Before it began (given)`;
  ok(g === WANT(n), `named under its window's number: shown at once, and owed to the conversation (it has it under its own id then, whoever's page is open): ${g}`, g);
  const r = run(red("a || a === undefined || !id ? a : savedName(`${s.backend || 'claude'}:${id}`)", 'a', 'its window not asked')); ok(/^Session \d+ · owed «» /.test(r), `RED (the window's number not asked for): ${r}`, r);
  const w = hub(), a = w.chat(), f = w.chat({ claudeSessionId: a.cid, backendSessionId: a.cid, _forkRequested: true, _forkSourceId: a.cid, name: 'A (forked)' }); w.page(a.key, 'The source'); ok(as(a.s) === 'The source (given)' && as(f.s) === 'A (forked)', 'a branch that waits for an id of its own bears its source\'s: a name given to the source is the source\'s alone', [as(a.s), as(f.s)]);
}

{
  // A BRANCH THAT WAITS FOR AN ID OF ITS OWN SHOWS ITS SOURCE'S: renamed on the page, by the page's own functions and in a hub, it is the branch that is called so
  const { getSessionKey, nameKeyOf } = await import(at('src/lib/agent-meta.js')), SIDE = read('src/lib/sidebar-state.js'), APP = read('src/lib/app.js');
  const part = (src, head, end) => { const i = src.indexOf(head), j = src.indexOf(end, i); if (i < 0 || j < 0) throw new Error(`NOT FORMED: ${head}`); return src.slice(i, j + end.length); };
  const PARTS = [...['_getLegacySessionId', '_lookupTransientSessionKey', '_lookupLegacySessionKey', '_getSessionStateKey', '_stateMapGet', '_migrateStateMap', '_putCustomName', 'setCustomName'].map((f) => part(SIDE, `  proto.${f} = function(`, '\n  };\n')), ...['getCustomName', '_waitingNameKey'].map((f) => part(SIDE, `  proto.${f} = function(`, ' };\n'))].join('\n');
  const TITLE = part(APP, '  syncSessionName(sessionRef, newName) {', '\n  }\n');
  const run = (src = PARTS, keyOf = nameKeyOf) => {
    const w = hub(), a = w.chat(), f = w.chat({ claudeSessionId: a.cid, backendSessionId: a.cid, _forkRequested: true, _forkSourceId: a.cid, name: 'A (forked)' }), proto = {}, titles = {}; w.page(a.key, 'The source');
    new Function('proto', 'getSessionKey', 'nameKeyOf', 'window', src)(proto, getSessionKey, keyOf, {}); const app = new Function('nameKeyOf', `return ({\n${TITLE}\n});`)(keyOf);
    const rowOf = (x, cid, fork) => ({ backend: 'claude', sessionId: cid, backendSessionId: cid, claudeSessionId: cid, sessionKey: `claude:${cid}`, webuiId: x.id, cwd: x.s.cwd, ...(fork ? { early: { fork: true } } : {}) }), rows = [rowOf(a, a.cid), rowOf(f, a.cid, true)];
    Object.assign(app, { sessions: new Map([['win-a', { sessionId: a.id }], ['win-f', { sessionId: f.id }]]), wm: { setTitle: (id, t) => { titles[id] = t; } }, sidebar: { _allSessions: rows } });
    const page = Object.assign(Object.create(proto), { _customNames: { ...w.names }, _allSessions: rows, _userSync: () => ({ refuses: () => null }), _render() { }, app, _pushUserState() { w.names = { ...this._customNames }; C.follow(); } });
    page.setCustomName(rows[1], 'The trial'); const waits = [as(a.s), as(f.s), page.getCustomName(rows[0]), page.getCustomName(rows[1]), titles['win-a'] || '', titles['win-f'] || ''];
    page._customNames = page._migrateStateMap(page._customNames, rows).next; page._pushUserState(); const moved = [as(a.s), as(f.s)];
    const own = 'c0c0c0c0-0000-4000-8000-ffffffffffff'; Object.assign(f.s, { claudeSessionId: own, backendSessionId: own, _forkRequested: false }); rows[1] = rowOf(f, own); C.follow(); page._customNames = page._migrateStateMap(page._customNames, rows).next; page._pushUserState();
    return { waits, moved, begun: [as(a.s), as(f.s), w.names[`claude:${own}`], page.getCustomName(rows[1])], said: C.calledIn(f.s, f.id), w, a, f };
  };
  const g = run(), WAITS = ['The source (given)', 'The trial (given)', 'The source', 'The trial', '', 'The trial — /srv/harbour'], BEGUN = ['The source (given)', 'The trial (given)', 'The trial', 'The trial'];
  ok(J(g.waits) === J(WAITS) && J(g.moved) === J(WAITS.slice(0, 2)) && J(g.begun) === J(BEGUN), `a branch renamed before its first message: it is called so at once, in the list, in the hub and in its window's title, its source stays what it was, and the name is its own once it has an id: ${g.waits.slice(0, 2).join(' · ')}`, g);
  const k = run(PARTS, getSessionKey); ok(k.waits[0] === 'The trial (given)', `RED (its name under the id it shows): ${k.waits.slice(0, 2).join(' · ')}`, k.waits);
  const m = run(anchored(PARTS, 'if (!match || match.early?.fork) return null;', 'if (!match) return null;', 'moved as it waits')); ok(m.moved[0] === 'The trial (given)' || m.moved[1] !== 'The trial (given)', `RED (its key moved to the one it shows at the next look at the list): ${m.moved.join(' · ')}`, m.moved);
  const w = hub(), a = w.chat(), f = w.chat({ claudeSessionId: a.cid, backendSessionId: a.cid, _forkRequested: true, _forkSourceId: a.cid, name: 'A (forked)' }); w.page(a.key, 'The source'); const r = await C.rename({ id: f.id, name: 'The trial' });
  ok(r.ok && as(a.s) === 'The source (given)' && as(f.s) === 'The trial (given)' && C.calledIn(f.s, f.id) === 'The trial' && C.calledIn(a.s, a.id) === 'The source', 'the act «rename» on its window: the same; and a notice calls each of the two by its own', [r, as(a.s), as(f.s), C.calledIn(f.s, f.id)]);
}

console.log('③ THE HUB STARTS AGAIN, AND THE CONVERSATION IS OPENED AGAIN');
{
  // (what the restore itself reads of a record: its function, lifted)
  const LIFT = /\nfunction sessionFromMeta\(meta, transportFacts\) \{[\s\S]*?\n\}\n/.exec(read('src/server/boot-restore.js')); if (!LIFT) throw new Error('NOT FORMED: how a record is read back');
  const readBack = new Function('os', 'poolPinFromMeta', 'restoreMarks', 'BUILD_VERSION', 'restoredForkSource', `${LIFT[0]}\nreturn sessionFromMeta;`)({ homedir: () => HOME }, () => null, () => ({}), '', () => null);
  const named = (m) => { const { _ownName, _calledBefore, _namesGiven } = readBack(m, {}); return { _ownName, _calledBefore, _namesGiven }; };
  const w = hub(), x = w.chat(); w.brain.noteTitle(x.s, 'Tides'); w.page(x.key, 'My harbour'); const rec = w.metas[x.s.sockName], back = (m, names, mod = C) => { const y = hub(mod); y.names = names; const z = y.chat({ claudeSessionId: x.cid, backendSessionId: x.cid, name: m.name, _nameExplicit: m.nameExplicit === true, _cliTitle: m.cliTitle === undefined ? 'Tides' : m.cliTitle, ...named(m) }); mod.follow({ back: false }); return { z, y }; };
  const same = back(rec, w.names); ok(as(same.z.s) === 'My harbour (given)' && same.z.s._ownName.name === 'Tides' && same.y.wrote.length === 0, 'from its record: the person\'s name, and its own beside it; its program is told nothing', [as(same.z.s), same.z.s._ownName]);
  same.y.page(x.key, ''); ok(as(same.z.s) === 'Tides', `…and taken away then, its own: ${as(same.z.s)}`);
  const late = back({ name: 'Tides', nameExplicit: false }, w.names); ok(as(late.z.s) === 'My harbour (given)', `renamed as the hub went down, its record a step behind: ${as(late.z.s)}`);
  // one that an older VibeSpace had renamed and started again under that name: its program's echo of it stands in its record as its title
  const echo = (mod) => { const o = back({ name: 'My harbour', nameExplicit: true, cliTitle: 'My harbour' }, w.names, mod), on = as(o.z.s); o.y.page(x.key, ''); return `${on}, then ${as(o.z.s).replace(/\d+/, 'N')}, its title ${o.z.s._cliTitle} and ${o.y.metas[o.z.s.sockName].cliTitle}`; }, e1 = echo(C), e2 = echo(red(' && !(s.name === given && s._nameExplicit === true)', '', 'the echo taken for its own'));
  ok(e1 === 'My harbour (given), then Session N, its title null and null' && e2.startsWith('My harbour (given), then My harbour,'), `its record has the person's name as the program's title too: ${e1}; RED (the echo taken for its own): ${e2}`, [e1, e2]);
  // the records that an older VibeSpace left: it kept the person's name in their own state alone, and its record followed the program's next title
  const olds = [{ name: 'Tides, second', nameExplicit: false, cliTitle: 'Tides, second' }, { name: 'The harbour', nameExplicit: true }].map((m) => { const o = back(m, w.names), named = as(o.z.s); o.y.page(x.key, ''); return `${named}, then ${as(o.z.s)}`; });
  ok(J(olds) === J(['My harbour (given), then Tides, second', 'My harbour (given), then The harbour (given)']), `an older record, whose name is the program's newer title, or one given at its start: a start of the hub lays the person's own on it, and its own is there when that is taken away: ${olds.join(' · ')}`, olds);
  // opened again under the person's name: Claude Code is started with it (--name), writes it down as its own title and says it back
  const again = (mod) => { const y = hub(mod); y.names = { [x.key]: 'My harbour' }; const z = y.chat({ claudeSessionId: x.cid, backendSessionId: x.cid, name: 'My harbour', _nameExplicit: true }); mod.settle(z.s, z.id); y.brain = null; if (!mod.wasGiven(z.s, 'My harbour')) { z.s._cliTitle = 'My harbour'; mod.own(z.s, 'My harbour', { explicit: false }); } const named = as(z.s); y.page(x.key, ''); return `${named} · ${z.s.name.replace(/\d+$/, 'N')}`; };
  const g = again(C), r = again(red('const wasGiven = (s, name) => !!s && Array.isArray(s._namesGiven) && s._namesGiven.includes(word(name));', 'const wasGiven = () => false;', 'the person\'s name taken for the program\'s'));
  ok(g === 'My harbour (given) · Session N' && r === 'My harbour (given) · My harbour', `opened again under it and then taken away, it is not called so by its program's echo of it: ${g}; RED (the echo taken for a title): ${r}`, { g, r });
  const t = hub(), q = t.chat(); t.page(q.key, 'Mine'); ok(t.brain.noteTitle(q.s, 'Mine') === false && !q.s._cliTitle, 'a title that is the person\'s own name is none of its program\'s', q.s._cliTitle);
}

console.log('④ WHO WRITES TO IT BY THE NAME IT HAD');
{
  const RP = require(at('src/server/roster-pass.js')), GE = require(at('src/server/groups-engine.js')), G = require(at('src/channel-groups.js')), OWNER = G.OWNER || 'owner';
  const ask = (w) => { const roster = RP.sessionRoster({ sessions: () => w.all, tasks: () => null, addressableId, statusKey: (s) => addressableId(s) }); return (ref) => GE.create({ store: { groups: { all: () => ({}), get: () => null } }, deliver: null, roster: roster.build, groupSetting: () => 'none', log: { info() { }, warn() { }, log() { } } }).resolveMember(ref, OWNER); };
  const w = hub(), a = w.chat(), b = w.chat(), find = ask(w), said = (r) => (r.ok ? (r.cid === a.cid ? 'A' : r.cid === b.cid ? 'B' : '?') : r.code); w.page(a.key, 'The quay'); const before = said(find('The quay')); w.page(a.key, 'The new quay');
  ok(before === 'A' && said(find('The quay')) === 'A' && said(find('The new quay')) === 'A', 'by its name, and a moment after it was renamed by the old one too: the same conversation', [before, find('The quay')]);
  w.page(b.key, 'The quay'); const two = find('The quay'); ok(!two.ok && two.code === 'ambiguous' && two.error.includes(a.cid) && two.error.includes(b.cid) && /nothing was sent/.test(two.error), 'another one is called so by now: neither is picked, both are named, and nothing is sent', two);
  a.s._calledBefore = a.s._calledBefore.map((x) => ({ ...x, until: Date.now() - 1 })); ok(said(find('The quay')) === 'B', 'a day later the old name is that one\'s alone');
  a.s._calledBefore = null; ok(find('Never so called').ok === false, 'a name that nobody had finds nobody');
}

console.log('⑤ THE ACT: ONE THAT RUNS OR NOT, AND TOLD ONCE IT IS ON THE DISK');
{
  const w = hub(), a = w.chat(), c = w.chat({ backend: 'codex', claudeSessionId: null }); w.brain.noteTitle(a.s, 'Tides'); const r = async (o) => { const x = await C.rename(o); return x.ok ? `${x.name}${x.given ? ' (given)' : ''}` : x.code; };
  const rows = [[{ key: a.key, name: '  My   harbour ' }, 'My harbour (given)'], [{ id: a.id, name: 'Mine' }, 'Mine (given)'], [{ key: a.key, name: null }, 'Tides'], [{ key: a.key, name: '' }, 'bad_name'], [{ key: a.key, name: 'x'.repeat(121) }, 'bad_name'], [{ key: 'claude:nobody', name: 'X' }, 'no_conversation'], [{ name: 'X' }, 'no_conversation']], got = [];
  for (const [q] of rows) got.push(await r(q)); ok(J(got) === J(rows.map((x) => x[1])), `one that runs: ${got.join(' · ')}`, got);
  w.there.add('claude:stopped'); const off = [await r({ key: 'claude:stopped', name: 'Of old' }), w.names['claude:stopped'], await r({ key: 'claude:stopped', name: null }), w.names['claude:stopped']]; ok(off.length === 4 && off[0] === 'Of old (given)' && off[1] === 'Of old' && off[2] === 'null' && off[3] === undefined, 'one that does not run: kept, and taken away', off);
  w.unread = true; const no = await r({ key: a.key, name: 'Lost' }); w.unread = false; ok(no === 'store_unread' && a.s.name === 'Tides', 'the person\'s state cannot be read now: said by name, and nothing is changed', no);
  w.lost = true; const not = await C.rename({ key: a.key, name: 'On its way' }); w.lost = false; ok(!not.ok && not.code === 'not_saved' && not.name === 'On its way' && a.s.name === 'On its way', 'the disk has not taken it yet: called so, and not told as done', not);
  await Promise.all([C.rename({ key: a.key, name: 'First press' }), C.rename({ key: a.key, name: 'Second press' })]); ok(a.s.name === 'Second press' && w.names[a.key] === 'Second press', 'two presses: the later one counts');
  w.wrote.length = 0; await C.rename({ key: c.key, name: 'The pier' }); await C.follow(); ok(J(w.wrote) === J([{ type: 'set-thread-name', name: 'The pier' }]), 'a program that keeps a list of names has it there too, told once; Claude Code has none', w.wrote);
  const E = require(at('src/server/stdout/codex-events.js')); ok(E.newsOfName(c.s, 'The pier') === false && E.newsOfName(c.s, 'A name of its own') === true, 'said back by that program it is no news; a name of its own is');
}

console.log('⑥ ONE THAT HAS ENDED');
{
  const B = require(at('src/server/boot-restore.js')), w = hub(), x = w.chat(); w.brain.noteTitle(x.s, 'Tides'); w.page(x.key, 'My harbour'); const kept = B.keptMetaOfSession(x.s, x.id), own = C.ownIn(kept);
  ok(kept.name === 'My harbour' && own.name === 'Tides' && own.explicit === false, 'its record keeps both: what it was called, and what it is called by itself (the person may take their name away later)', { kept: kept.name, own });
  ok(C.savedName(x.key) === 'My harbour' && C.savedNames()[x.cid] === 'My harbour' && C.savedName('claude:nobody') === '', 'one reader of the saved names, for one that does not run');
  // it is opened again: what its record knows of its names goes along
  const again = (mod, kept2, { name, given = true, saved = '' }) => { const y = hub(mod); if (saved) y.names = { [x.key]: saved }; const z = y.chat({ claudeSessionId: x.cid, backendSessionId: x.cid, name, _nameExplicit: given }); mod.remember(z.s, z.id, kept2); mod.settle(z.s, z.id); return { y, z, mod }; };
  const back = (mod) => { const { y, z } = again(mod, kept, { name: 'My harbour', saved: 'My harbour' }), on = as(z.s); y.page(x.key, ''); return `${on}, then ${as(z.s)}`; };
  const went = (mod) => { const { y, z } = again(mod, kept, { name: 'Session 9', given: false }); y.brain.noteTitle(z.s, 'My harbour'); return as(z.s); };   // (taken away while it did not run; Claude's file still has that name as its title)
  const FORGETS = red("if (names.length) s._namesGiven = names.slice(0, GIVEN_MOST);\n  if (!s._ownName && meta", 'if (false && meta', 'its names forgotten'), b = [back(C), went(C)], bRed = [back(FORGETS), went(FORGETS)];
  ok(b[0] === 'My harbour (given), then Tides' && b[1] === 'Session 9', `opened again, and the name taken away: ${b[0]}; taken away while it did not run, its program's file still says it: ${b[1]}`, b); ok(/then Session \d+$/.test(bRed[0]) && bRed[1] === 'My harbour', `RED (its names forgotten with its end): ${bRed.join(' · ')}`, bRed);
  ok(J(kept.namesGiven) === J(['My harbour']), 'its record keeps the names that a person gave it', kept.namesGiven);
  {
    // …and in the list: the program's file calls it by the name that was taken away
    const { mergeKeptStopped } = require(at('src/sessions-assemble.js')), N = require(at('src/session-name.js')), disc = () => ({ backend: 'claude', sessionId: x.cid, backendSessionId: x.cid, status: 'stopped', name: 'the first words of it', cliTitle: 'My harbour', ownTitle: 'Tides' }), rowOf = (names) => mergeKeptStopped([disc()], [{ backend: 'claude', sessionId: x.cid, backendSessionId: x.cid, name: 'Tides', kept: 'cw-1', ...(names ? { namesGiven: names } : {}) }])[0];
    const [row, old] = [rowOf(kept.namesGiven), rowOf(null)].map((r) => N.rowTitle(r)); ok(row === 'Tides' && old === 'My harbour', `stopped, and the name taken away: the list calls it «${row}»; where its end left no record of its names, by what the file says: «${old}»`, { row, old });
    // every reader of a stopped one's name: the person's own as it stands now, else what it is called by itself
    const V = require(at('src/resume-continuity.js')), ran = (m) => V.keptRunValues({ webuiSessionId: 'sess-1-5', createdAt: 5, permissionMode: 'default', backend: 'claude', claudeSessionId: x.cid, ...m }, { id: 'sess-1-5', at: 5 }), run = ran({ name: kept.name, nameExplicit: kept.nameExplicit, ownName: kept.ownName }), r2 = ran({ name: 'Given at its start', nameExplicit: true });
    ok(!!run.run && run.run.name === 'Tides' && run.run.nameExplicit === false && !!r2.run && r2.run.name === 'Given at its start' && r2.run.nameExplicit === true, 'a restart of its stopped window goes on under that, and hands its program no name that was taken away', [run, r2]);
  }
  ok(C.ownIn({ name: 'Given at its start', nameExplicit: true }).explicit === true && C.ownIn(null).name === '', 'an older record has the one name, as it was');
  // what a pool's notice calls a conversation: as the sidebar does, never by the first sentence said in it (the person's word of 2026-09-08)
  const st = () => ({ customNames: { 'claude:9f4c-uuid': 'B2B helper', 'bare-id-2': 'Legacy Name', 'codex:th_9': 'My Codex Job', 'claude:w': '   ' } }), T = [[{ claudeSessionId: '9f4c-uuid', name: 'You look after our tasks' }, 's1', 'B2B helper'], [{ claudeSessionId: 'no-rename', name: 'The first words' }, 's2', 'The first words'], [{ claudeSessionId: 'x' }, 's3', 's3'], [{ claudeSessionId: 'bare-id-2', name: 'first msg' }, 's4', 'Legacy Name'], [{ backend: 'codex', backendSessionId: 'th_9', name: 'msg' }, 's5', 'My Codex Job'], [{ claudeSessionId: 'w', name: 'real' }, 's6', 'real'], [null, 's7', 's7'], [null, '', '']];
  const off = T.filter(([s, id, want]) => C.calledIn(s && { backend: 'claude', ...s }, id, st) !== want); ok(!off.length && C.calledIn({ name: 'ok' }, 's', () => { throw new Error('unread'); }) === 'ok', `what a notice calls it, in ${T.length} cases, and with the list unread`, off);
}

console.log('⑦ NOBODY ELSE WRITES A LIVE NAME');
{
  const LIVE = /\b(?:s|s2|session|live|sess)\.(?:name|_nameExplicit|_ownName|_calledBefore|_namesGiven)\s*=(?!=)/, TOLD = /['"]set-thread-name['"]/;
  /** each with why it is none of a conversation's live name, or stands where the one writer cannot be asked */
  const ROWS = [['src/store-writer.js', 'if (name) s.name = name;', 'a file of the store writer\'s, no conversation'], ['src/ws-create.js', "session._nameExplicit = false;   // r15027", 'the start itself, before the conversation is among those that run'], ['src/server/window-standing.js', 'if (named) s._nameExplicit = true;', 'what a clear empties of every field is laid back: it is the window\'s still']];
  const census = (files) => files.flatMap((f) => read(f).split('\n').map((l, i) => ({ f, n: i + 1, l })).filter((x) => LIVE.test(x.l) && !/^\s*(?:\/\/|\*)/.test(x.l)).filter((x) => !ROWS.some(([rf, needle]) => rf === x.f && x.l.includes(needle))));
  const walk = (d) => fs.readdirSync(at(d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (`${d}/${e.name}` === 'src/lib' ? [] : walk(`${d}/${e.name}`)) : /\.js$/.test(e.name) ? [`${d}/${e.name}`] : [])), files = [...walk('src').filter((f) => f !== F), 'server.js'];
  const others = census(files); ok(!others.length, `a live conversation's name is written in ${F} alone (${files.length} files read, ${ROWS.length} rows)`, others.map((x) => `${x.f}:${x.n} ${x.l.trim().slice(0, 120)}`));
  const dead = ROWS.filter(([f, needle]) => !read(f).includes(needle)); ok(!dead.length, 'each row names a line that is there', dead);
  const told = files.filter((f) => TOLD.test(read(f))); ok(told.every((f) => !/^src\/(?:server|routes)\//.test(f)) && TOLD.test(read(F)), 'a program\'s own list of names is told from there alone', told);
  const SIDE = read('src/lib/sidebar-state.js') + read('src/lib/app.js'); ok(!/rename-session/.test(SIDE), 'the page writes the person\'s own state, and sends no second message for it');
  const ENG = read('src/server/usage-pool-engine.js'); ok(/serverNotice: \(\.\.\.a\) => serverNotice\(\.\.\.a\), calledIn: \(\.\.\.a\) => require\('\.\/src\/server\/called\.js'\)\.calledIn\(\.\.\.a\),/.test(read('server.js')) && /const convName = \(s2, sid\) => calledIn\(s2, sid, readUserState\);/.test(ENG) && !/called\.js'\)/.test(ENG), 'the pool\'s engine is handed that one rule by server.js, and loads none');
  const SRV = read('server.js'); ok(/called\.js'\)\.wire\(\{/.test(SRV) && /onUserStateWrite: \(st\) => \{ try \{ require\('\.\/src\/server\/called\.js'\)\.follow\(\); \}/.test(SRV) && /const namesFollow = \(\) => \{ try \{ require\('\.\/src\/server\/called\.js'\)\.follow\(\{ back: false \}\); \}/.test(SRV) && (SRV.match(/ namesFollow\(\);/g) || []).length === 2, 'the hub hands it its parts, follows at each landing of that state, and lays the names once at its start and again as what was awaited is back');
}
report();
