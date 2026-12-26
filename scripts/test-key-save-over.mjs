#!/usr/bin/env node
// test-key-save-over — FAST. A KEY IS SAVED OVER THE LISTS ITS PAGE READ (row B-acf4, lane bl-design): what a person took away on one device does not come back by a Save on another that
// never named it. The real automation engine over a real vault (scripts/automation-keys-world.mjs), the page's own rule for a form that is read again, and the text of the forms and of the doors.
// Most laws stand beside a copy without the one line they rest on (RED): the copy gives the right back. The others are read off the forms' own text, or have a control of their own.
//   ① the stamp: what moves it and what does not · ② what a save would give, held against the judge of the opens itself · ③ two devices, at every door that writes a whole value
//   ④ a page that does not say what it read · ⑤ the key or the grant is gone · ⑥ the open pages are told · ⑦ the form after a refusal · ⑧ no door of a bearer writes a key's lists
// Run: node scripts/test-key-save-over.mjs
import { scratch, anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { keysWorld, onDisk } from './automation-keys-world.mjs';
import { trackedFiles } from './tracked-files.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const LF = 'src/list-stamp.js', PURE = 'src/automation-keys.js', EF = 'src/server/automation-engine.js', RF = 'src/routes/automation.js', TRF = 'src/routes/teams.js', FORM = 'src/lib/vault-automation.js';
const LS = require('../src/list-stamp.js'), A = require('../src/automation-keys.js'), DOORS = require('../src/routes/automation.js'), TL = require('../src/team-line.js'), GS = require('../src/server/grants-store.js');
const { ok, report } = checker(), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const TMP = scratch('save-over-key'); fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { } });
const MK = mutantCopies('save-over-key', REPO), without = (file, from, to, name) => MK.load(file, anchored(text(file), from, to, name), name);
const { mkWorld, caller } = keysWorld({ dir: TMP, now: Date.UTC(2026, 11, 24, 5, 0) });
const need = (r, what) => { if (!r || !r.ok) throw new Error(`${what}: ${r && r.code} ${r && r.why}`); return r; };
const dirOf = (...p) => { const d = path.join(TMP, 'files', ...p); fs.mkdirSync(d, { recursive: true }); return d; };
const IN = dirOf('in'), SUB = dirOf('in', 'sub'), OUT = dirOf('out'), LINK = path.join(IN, 'link'); fs.symlinkSync(OUT, LINK);
const LIMITS = { cwdRoots: [IN], accounts: ['subscription'], permissionModes: ['default'], models: ['default'], modes: ['chat'] }, VERBS = ['conversations.open', 'conversations.rename'];
const key = (limits = {}, more = {}) => ({ id: 'ak-000000000001', name: 'one', scopes: VERBS, digest: 'd'.repeat(64), createdAt: 1, createdBy: 'user', revokedAt: null, lastUsedAt: null, limits: { ...LIMITS, ...limits }, ...more });
const mark = (k) => A.publicKey(k).stamp;

console.log('① the stamp');
{
  const base = mark(key()), moved = { 'a verb more': key({}, { scopes: [...VERBS, 'conversations.end'] }), 'a verb less': key({}, { scopes: ['conversations.open'] }), 'a folder': key({ cwdRoots: [IN, OUT] }), 'no folder': key({ cwdRoots: [] }), 'any account': key({ accounts: 'any' }), 'no account': key({ accounts: [] }),
    'a permission mode': key({ permissionModes: ['default', 'plan'] }), 'any model': key({ models: 'any' }), 'a mode': key({ modes: ['chat', 'terminal'] }), 'which agents': key({ agents: ['claude'] }), 'how many': key({ running: 2 }) };
  const all = Object.entries(moved).map(([what, k]) => [what, mark(k)]);
  ok(all.every(([, s]) => s !== base) && new Set(all.map(([, s]) => s)).size === all.length, 'each verb and each of the limits moves the stamp, an empty list and «any» each in its own way', all.filter(([, s]) => s === base));
  const still = { 'its name': key({}, { name: 'two' }), 'its last use': key({}, { lastUsedAt: 5 }), 'the order it was ticked in': key({}, { scopes: [...VERBS].reverse() }) };
  ok(Object.values(still).every((k) => mark(k) === base), 'its name, its last use and the order of a list do not: nobody\'s Save is refused for them', Object.entries(still).filter(([, k]) => mark(k) !== base).map(([w]) => w));
  ok(LS.stampOf([['a', 'b']]) !== LS.stampOf([['a'], ['b']]) && LS.stampOf([['a', 'b,c']]) !== LS.stampOf([['a', 'b', 'c']]) && LS.stampOf([['a\nb']]) !== LS.stampOf([['a'], ['b']]), 'two different lists never have one stamp, whatever signs their names hold');
  const line = { agent: 'claude', folder: IN, how: 'read', mode: 'default' }, pub = A.publicKey(key());
  const team = (rows) => key({}, { team: 'T-1', plan: rows });
  ok(mark(team([line])) !== mark(team([])) && mark(team([{ ...line, mode: 'plan' }])) !== mark(team([line])), 'the lines of a team\'s key are of its stamp', A.keyFacts(team([line])));
  ok(!/agents|running|line/.test(base), 'a key with neither bound and no line has the stamp it had before they were known: a page that was open across the update saves', base);
  ok(typeof pub.stamp === 'string' && !('digest' in pub) && !pub.stamp.includes('d'.repeat(64)), 'the stamp goes to the page with the key, and holds nothing of the key\'s value', Object.keys(pub));
}

console.log('② what a save would give');
{
  const real = (p) => p, gives = (a, b, o = { realpath: real }, M = A) => M.keyGives(key(a), key(b), o);
  // each limit: what gives, what only takes, and the empty list, each named by what it says
  const T = [
    ['a folder beside', { cwdRoots: [IN] }, { cwdRoots: [IN, OUT] }, [`cwdRoots ${OUT}`]], ['a folder less', { cwdRoots: [IN, OUT] }, { cwdRoots: [IN] }, []], ['all paths', { cwdRoots: [IN] }, { cwdRoots: ['/'] }, ['cwdRoots /']], ['one folder of all paths', { cwdRoots: ['/'] }, { cwdRoots: [IN] }, []],
    ['a folder below its own', { cwdRoots: [IN] }, { cwdRoots: [SUB] }, []], ['the folder above', { cwdRoots: [SUB] }, { cwdRoots: [IN] }, [`cwdRoots ${IN}`]], ['the folders emptied', { cwdRoots: [IN] }, { cwdRoots: [] }, []], ['a first folder', { cwdRoots: [] }, { cwdRoots: [IN] }, [`cwdRoots ${IN}`]],
    ['an account', { accounts: ['subscription'] }, { accounts: ['subscription', 'acct-1'] }, ['accounts acct-1']], ['any account', { accounts: ['subscription'] }, { accounts: 'any' }, ['accounts any']], ['one account of any', { accounts: 'any' }, { accounts: ['acct-1'] }, []], ['the accounts emptied', { accounts: ['subscription'] }, { accounts: [] }, []], ['…and from none', { accounts: [] }, { accounts: ['subscription'] }, ['accounts subscription']],
    ['a permission mode', { permissionModes: ['default'] }, { permissionModes: ['default', 'bypassPermissions'] }, ['permissionModes bypassPermissions']], ['one less', { permissionModes: ['default', 'plan'] }, { permissionModes: ['default'] }, []], ['another in its place', { permissionModes: ['default'] }, { permissionModes: ['plan'] }, ['permissionModes plan']], ['none', { permissionModes: ['default'] }, { permissionModes: [] }, []],
    ['a model', { models: ['default'] }, { models: ['default', 'opus'] }, ['models opus']], ['any model', { models: ['default'] }, { models: 'any' }, ['models any']], ['one model of any', { models: 'any' }, { models: ['opus'] }, []], ['no model', { models: ['default'] }, { models: [] }, []],
    ['the terminal', { modes: ['chat'] }, { modes: ['chat', 'terminal'] }, ['modes terminal']], ['the chat alone', { modes: ['chat', 'terminal'] }, { modes: ['chat'] }, []], ['no mode', { modes: ['chat'] }, { modes: [] }, []],
    ['an agent', { agents: ['claude'] }, { agents: ['claude', 'codex'] }, ['agents codex']], ['any agent', { agents: ['claude'] }, {}, ['agents any']], ['one agent of any', {}, { agents: ['claude'] }, []],
    ['more at a time', { running: 2 }, { running: 3 }, ['running']], ['no such number', { running: 2 }, {}, ['running']], ['fewer', { running: 3 }, { running: 2 }, []], ['a first number', {}, { running: 2 }, []],
  ];
  const wrong = T.filter(([, a, b, want]) => !same(gives(a, b), want)).map(([what, a, b, want]) => [what, gives(a, b), want]);
  ok(T.length === 31 && !wrong.length, 'each limit, one step wider and one narrower, the empty list and «any» in each: what it gives is named, and what only takes away names nothing', wrong);
  const verbs = (a, b) => A.keyGives(key({}, { scopes: a }), key({}, { scopes: b }), {});
  ok(same(verbs(['conversations.open'], VERBS), ['verb conversations.rename']) && same(verbs(VERBS, ['conversations.open']), []) && same(verbs(['conversations.open'], ['conversations.rename']), ['verb conversations.rename']), 'a verb is given by its name; one taken away gives nothing, and one in the place of another is given');
  ok(same(gives({ cwdRoots: [IN] }, { cwdRoots: [SUB] }, {}), [`cwdRoots ${SUB}`]), 'a folder whose real path nobody read is given, also where its name stands below a standing one');
  // the lines of a team's key: the nearest folder's line answers (src/team-line.js planVerdict), so one that is gone leaves its folder to the line above it
  const row = (folder, mode = 'default') => ({ agent: 'claude', how: 'read', folder, mode, layer: null, own: [] }), ofTeam = (rows) => key({}, { team: 'T-1', plan: rows }), lines = (a, b, M = A) => M.keyGives(ofTeam(a), ofTeam(b), {});
  const starts = (rows) => TL.planVerdict(rows, { agent: 'claude', how: 'read', folder: SUB, mode: 'default', layer: null, own: [] }).ok, both = [row(IN), row(SUB, 'plan')], L = [lines(both, [row(IN)]), lines([row(IN), row(OUT)], [row(IN)]), lines(both, []), lines([row(IN)], both), lines(both, [row(IN), { ...row(SUB), agent: 'codex' }]), lines([row(SUB)], [row(SUB)])];
  ok(starts([row(IN)]) && !starts(both) && same(L, [['line claude'], [], [], ['line claude'], ['line codex', 'line claude'], []]), 'a line of a team\'s key taken away gives where another of that agent stays for a folder above it: the start refused under it goes on under that one', { over: starts([row(IN)]), under: starts(both), L });
  const lost = without(PURE, 'if (l.folder && !stay.has(JSON.stringify(l)) && lines.some((o) => lineAbove(l, o)))', 'if (false)', 'a-line-gone-gives-nothing');
  ok(same(lines(both, [row(IN)], lost), []), 'RED (a line that is gone is not asked): the save passes as if it only took away', lines(both, [row(IN)], lost));
  // the reach of a grant: `out` = somebody is left out of it. Another kind of reach carries that over to nobody
  const held = (reach, out = false) => { const r = A.reachRowFor(reach); return A.grantOf({ id: 'ag-000000000001', keyId: 'ak-000000000001', subject: 'group:g-1', mode: 'always', at: 1, by: 'user', reach: undefined, reachRow: r ? { door: 'automation-key-reach', resource: 'ag-000000000001', to: r.to, except: out ? [{ kind: 'conversation', key: 'claude:conv-9' }] : [] } : null }); };
  const EV = require('../src/grant-model.js').principalKey({ kind: 'everyone' }), ONE = { taskGroups: ['g-1'] }, TWO = { taskGroups: ['g-1', 'g-2'] }, RT = [
    ['only what it opened → the whole', 'opened', false, 'instance', [`reach ${EV}`]], ['…→ a group', 'opened', false, ONE, ['reach group:g-1']], ['a group → two', ONE, false, TWO, ['reach group:g-2']], ['a group → another', ONE, false, { taskGroups: ['g-2'] }, ['reach group:g-2']], ['a group → the whole', ONE, false, 'instance', [`reach ${EV}`]],
    ['two groups → one', TWO, false, ONE, []], ['a group → only what it opened', ONE, false, 'opened', []], ['the whole → a group', 'instance', false, ONE, []], ['the whole, one left out → a group', 'instance', true, ONE, ['reach group:g-1 (whom it left out)']], ['…→ the whole as it is', 'instance', true, 'instance', []], ['…→ only what it opened', 'instance', true, 'opened', []],
  ];
  const reachWrong = (M) => RT.filter(([, was, out, next, want]) => !same(M.reachGives(held(was, out), M.reachOf(next)), want)).map(([what, was, out, next]) => [what, M.reachGives(held(was, out), M.reachOf(next))]);
  ok(RT.length === 11 && !reachWrong(A).length && held('instance', true).reachRow.except.length === 1, 'each change of a reach: another group, a wider kind and a kind that would let back in whom the standing one leaves out are given; what is within the standing one is not', reachWrong(A));
  // whom a grant or its reach leaves out moves its stamp: a form that read it before is refused
  const useRow = (out) => A.grantOf({ ...held('instance'), reach: undefined, use: { door: 'automation-key-use', resource: 'ag-000000000001', to: [{ kind: 'group', id: 'g-1' }], except: out ? [{ kind: 'conversation', key: 'claude:conv-9' }] : [] } });
  const moves = (M) => [M.grantStamp(held('instance')) !== M.grantStamp(held('instance', true)), M.grantStamp(useRow(false)) !== M.grantStamp(useRow(true))], deaf = without(PURE, 'rowFacts(row).map((f) => [tag, ...f])', 'rowFacts({ ...row, except: [] }).map((f) => [tag, ...f])', 'left-out-moves-nothing');
  ok(same(moves(A), [true, true]) && same(moves(deaf), [false, false]), 'somebody left out of a reach, or of the grant itself, moves its stamp; RED (the stamp does not name them): the form of before is taken for one of now', [moves(A), moves(deaf)]);
  const noMore = without(PURE, "const was = g.reachRow || reachRowIn(g, reachOf(g.reach) || 'opened');", 'const was = reachRowIn(g, next);', 'nothing-more-is-given'), noOut = without(PURE, 'was && reachKind(next) === reachKind(g.reach) ? was.except : []', 'was ? was.except : []', 'left-out-goes-along');
  ok(same(reachWrong(noMore).map((r) => r[0]), RT.filter((r) => r[4].length).map((r) => r[0])) && reachWrong(noMore).length === 6 && same(reachWrong(noOut).map((r) => r[0]), ['the whole, one left out → a group']), 'RED (what stands is not looked at · whom it leaves out is taken to be left out of the other kind too): their rows say so', [reachWrong(noMore).map((r) => r[0]), reachWrong(noOut).map((r) => r[0])]);
  // the judge itself: whatever an opening may do afterwards and might not before is found, over drawn pairs of keys (a fixed seed)
  const U = { cwd: ['/', '/a/b', '/c'], accountId: ['subscription', 'acct-1', 'zz'], permissionMode: ['default', 'plan'], model: ['default', 'zz'], mode: ['chat', 'terminal'], backend: ['claude', 'codex'] };
  const opens = Object.entries(U).reduce((rows, [f, vs]) => rows.flatMap((r) => vs.map((v) => ({ ...r, [f]: v }))), [{}]);
  let seed = 20261224; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; }, some = (list) => list.filter(() => rnd(2));
  const drawn = () => ({ cwdRoots: some(['/a', '/a/b', '/c']).concat(rnd(6) ? [] : ['/']), accounts: rnd(4) ? some(['subscription', 'acct-1']) : 'any', permissionModes: some(['default', 'plan']), models: rnd(4) ? some(['default', 'opus']) : 'any', modes: some(['chat', 'terminal']), ...(rnd(2) ? { agents: [['claude'], ['codex'], ['claude', 'codex']][rnd(3)] } : {}) });
  const passes = (lim) => opens.map((o) => A.openLimitsVerdict(lim, o, { realpath: real }).ok);
  const pairs = Array.from({ length: 160 }, () => { const a = drawn(), b = rnd(3) ? Object.fromEntries(Object.entries({ ...a, ...drawn() }).map(([f, v]) => [f, rnd(3) && a[f] !== undefined ? a[f] : v])) : drawn(), pa = passes(a), pb = passes(b); return { a, b, more: pb.some((x, i) => x && !pa[i]) }; });
  const missed = pairs.filter((p) => p.more && !gives(p.a, p.b).length), wide = pairs.filter((p) => p.more).length;
  ok(wide >= 20 && pairs.length - wide >= 20 && !missed.length, `${pairs.length} pairs of keys, ${opens.length} openings each asked of the judge: where one passes that the standing key refuses, the save is named as giving (${wide} do)`, missed.slice(0, 2));
  const blind = without(PURE, "for (const [f, says] of Object.entries(ASKED_AS)) for (const v of Array.isArray(N[f]) ? N[f] : [ONE_MORE])", "for (const [f, says] of Object.entries(ASKED_AS)) for (const v of Array.isArray(N[f]) ? N[f] : [])", 'any-is-not-asked');
  ok(same(gives({ models: ['default'] }, { models: 'any' }, {}, blind), []) && pairs.some((p) => p.more && !blind.keyGives(key(p.a), key(p.b), { realpath: real }).length), 'RED (a limit that names none is not asked): «any» passes as if it gave nothing, and the drawn pairs find it');
}

console.log('③ two devices');
/** one hub with a key given to a conversation; `was`: the page that stays open */
async function world(tag, { E = undefined, limits = {}, reach = 'opened', to = ['session:conv-1'], scopes = [...VERBS, 'conversations.end'] } = {}) {
  const w = await mkWorld(`w-${tag}`, E ? { E } : {}), e = w.engine, id = need(e.mint({ name: tag, scopes, limits: { ...LIMITS, permissionModes: ['default', 'bypassPermissions'], ...limits } }), tag).key.id; need(e.grant(id, to, { reach }), 'the grant');
  const read = () => e.list().keys.find((k) => k.id === id), file = () => fs.readFileSync(onDisk(path.join(w.dir, A.STORE_FILE)), 'utf8');
  const gid = read().grants[0].id;   // its rows as the one store has them (never its file: when that is written is the store's own matter)
  return { w, e, id, read, file, grant: () => read().grants[0], rows: () => JSON.stringify(['automation-key-use', 'automation-key-reach'].map((door) => GS.forDir(w.dir).rowsFor(door, gid))) };
}
const code = (r) => (r.ok ? 'saved' : r.code);
{
  // the harm itself: one page takes a verb and a permission mode away, the other saves the form it still shows
  const story = async (tag, E) => {
    const x = await world(tag, { E }), was = x.read();
    need(x.e.edit(x.id, { scopes: VERBS, limits: { ...was.limits, permissionModes: ['default'] } }, { base: was.stamp }), 'the narrowing');
    const at = x.file(), r = await x.e.save(x.id, { scopes: was.scopes, limits: { ...was.limits, models: 'any' } }, { base: was.stamp }), now = x.read();
    return { x, r, untouched: x.file() === at, verb: now.scopes.includes('conversations.end'), mode: now.limits.permissionModes.includes('bypassPermissions'), now };
  };
  const s = await story('two'), told = s.r;
  ok(code(told) === LS.LIST_CHANGED && s.untouched && !s.verb && !s.mode, 'a verb and a permission mode taken away on one device: the Save of the form another still shows is refused, nothing is written, neither is back', { code: code(told), verb: s.verb, mode: s.mode });
  ok(Array.isArray(told.removed) && told.removed.some((l) => l.includes('conversations.end')) && told.removed.some((l) => l.includes('bypassPermissions')) && same(told.added, []), 'the refusal says what differs from what that page read', told);
  const again = await s.x.e.save(s.x.id, { scopes: s.now.scopes, limits: { ...s.now.limits, models: 'any' } }, { base: s.now.stamp }), end = s.x.read();
  ok(again.ok && end.limits.models === 'any' && !end.scopes.includes('conversations.end') && again.key.stamp === end.stamp, 'read again and saved over what stands, the change goes in; the answer carries the stamp of now', code(again));
  const red = await story('two-red', without(EF, "if (A.keyStamp(next) !== A.keyStamp(k)) { const no = overWhatStands({ base, now: A.keyStamp(k), gives: () => A.keyGives(k, next, { realpath }) }); if (no) return no; }", '', 'an-edit-asks-nothing'));
  ok(red.r.ok && red.verb && red.mode, 'RED (the edit asks nothing): both are back, and nobody named them', { code: code(red.r), verb: red.verb, mode: red.mode });
  // the grant's own whole values: its reach, and «this group only»
  const narrower = async (tag, E) => {
    const x = await world(tag, { E, reach: 'instance', to: ['group:g-1'] }), was = x.grant(); need(x.e.setReach(was.id, 'opened', { base: was.stamp }), 'the reach narrowed'); const rows = x.rows();
    const wide = x.e.setReach(was.id, { taskGroups: ['g-1', 'g-2'] }, { base: was.stamp }), kept = x.rows() === rows, g2 = x.grant(); need(x.e.setOnly(was.id, true, { base: g2.stamp }), 'this group only'); const only = x.e.setOnly(was.id, false, { base: g2.stamp });
    return { got: [code(wide), kept, x.grant().reach, code(only), x.grant().only === true], x };
  };
  const g = await narrower('reach'), noReach = await narrower('reach-red', without(EF, "if (A.grantStamp(next) !== A.grantStamp(g)) { const no = overWhatStands({ base, now: A.grantStamp(g), gives: () => A.reachGives(g, rch) }); if (no) return no; }", '', 'a-reach-asks-nothing'));
  ok(same(g.got, [LS.LIST_CHANGED, true, 'opened', LS.LIST_CHANGED, true]), 'a reach narrowed elsewhere and «this group only» set elsewhere: each stands, a Save over the former one is refused and writes nothing', g.got);
  ok(noReach.got[0] === 'saved' && !same(noReach.got[2], 'opened'), 'RED (the reach asks nothing): the wider reach is back', noReach.got);
  // the grants' rows stand in the one store of every door: changed there, a Save over the former ones is refused as well
  const beside = async (tag, E) => {
    const x = await world(tag, { E, reach: 'instance', to: ['group:g-1'] }), was = x.grant(), store = GS.forDir(x.w.dir), put = (door, row) => need(store.set(door, was.id, row), door), only = () => store.rowsFor('automation-key-use', was.id)[0].to.some((e) => e.only === true), reach = () => store.rowsFor('automation-key-reach', was.id)[0].to.map((e) => e.kind).join();
    put('automation-key-reach', { to: [{ kind: 'group', id: 'g-1' }] }); const wide = code(x.e.setReach(was.id, 'instance', { base: was.stamp })), r = [wide, reach()], at = x.grant().stamp;
    put('automation-key-use', { to: [{ kind: 'group', id: 'g-1', only: true }] }); return [...r, code(x.e.setOnly(was.id, false, { base: at })), only()];
  };
  const cut1 = "    db = read();   // the rows as they stand in the grants store now, and nothing between them and the write (row B-acf4)\n", cut2 = "    db = read();\n    if (db.bad) return named('failed', unreadWords());   // r3074 (3)\n    if (typeof on";
  const b = await beside('beside'), stale = await beside('beside-red', MK.load(EF, anchored(anchored(text(EF), cut1, '', 'reach-by-memory'), cut2, cut2.slice(cut2.indexOf('\n') + 1), 'only-by-memory'), 'by-memory'));
  ok(same(b, [LS.LIST_CHANGED, 'group', LS.LIST_CHANGED, true]), 'a grant\'s rows changed in the grants store itself: the reach and «this group only» are held against the rows as they stand there', b);
  ok(stale[0] === 'saved' && stale[1] === 'everyone', 'RED (the grants as they were in memory): the wider reach is written over the narrower one', stale);
  // the exceptions of a reach are written with its row: over the row as it stands there, never over the one in memory
  const leftOut = async (tag, E) => {
    const x = await world(tag, { E, reach: 'instance', to: ['group:g-1'] }), was = x.grant(), store = GS.forDir(x.w.dir), row = () => store.rowsFor('automation-key-reach', was.id)[0]; need(store.set('automation-key-reach', was.id, { to: [{ kind: 'group', id: 'g-1' }] }), 'the reach narrowed');
    const r = x.e.setExcept(was.id, { reachExcept: [{ kind: 'conversation', key: 'claude:conv-9' }] }); return [code(r), row().to.map((e) => e.kind).join(), row().except.length];
  };
  const lo = await leftOut('left-out'), cut3 = "    db = read();   // …as in the two above: the rows it writes back beside the exceptions are the ones that stand\n", loRed = await leftOut('left-out-red', without(EF, cut3, '', 'exceptions-by-memory'));
  ok(same(lo, ['saved', 'group', 1]) && same(loRed, ['saved', 'everyone', 1]), 'who is left out of a reach that was narrowed elsewhere: written beside the narrower one; RED (the row as it was in memory): the wider reach is back with it', { lo, loRed });
  // the reach stands in the grants store alone: a keys' file that cannot be written does not make a reach that stands «not done»
  const alone = async (tag, E) => { const x = await world(tag, { E }), was = x.grant(), f = path.join(x.w.dir, A.STORE_FILE), ino = fs.statSync(onDisk(f)).ino, r = x.e.setReach(was.id, 'instance', { base: was.stamp }); return [code(r), x.grant().reach, fs.statSync(onDisk(f)).ino === ino]; };
  const al = await alone('reach-alone'), alRed = await alone('reach-alone-red', without(EF, "    db = { ...db, grants: db.grants.map((x) => (x.id === g.id ? next : x)) };   // the reach stands", "    write({ keys: db.keys, grants: db.grants.map((x) => (x.id === g.id ? next : x)) });   // the reach stands", 'the-reach-writes-the-keys'));
  ok(same(al, ['saved', 'instance', true]) && same(alRed, ['saved', 'instance', false]), 'a reach is written where it stands, and the keys\' own file is not written for it; RED: it is', { al, alRed });
  // two Saves of one moment, both over the same reading: the second does not undo the first
  const y = await world('at-once'), r0 = y.read(), both = await Promise.all([y.e.save(y.id, { scopes: ['conversations.open'] }, { base: r0.stamp }), y.e.save(y.id, { scopes: [...r0.scopes, 'conversations.status'] }, { base: r0.stamp })]).then((l) => l.map(code));
  ok(same(both, ['saved', LS.LIST_CHANGED]) && same(y.read().scopes, ['conversations.open']), 'two Saves of one moment over one reading: the first goes in, the second is asked again', { both, scopes: y.read().scopes });
}

console.log('④ a page that does not say what it read');
{
  const x = await world('no-stamp'), was = x.read(), at = x.file();
  const wide = [await x.e.save(x.id, { scopes: [...was.scopes, 'conversations.status'] }), await x.e.save(x.id, { limits: { ...was.limits, cwdRoots: [IN, OUT] } }), await x.e.save(x.id, { limits: { ...was.limits, accounts: 'any' } }), x.e.setReach(x.grant().id, 'instance')];
  ok(same(wide.map(code), Array(4).fill(LS.BASE_NEEDED)) && x.file() === at && same(wide[0].gives, ['verb conversations.status']) && x.grant().reach === 'opened', 'whatever it would give is refused by name, at each door, and nothing is written', wide.map((r) => [code(r), r.gives]));
  // «this group only» switched off: the conversations below that group would have the key
  const offOf = async (tag, E) => { const v = await world(tag, { E, to: ['group:g-1'] }); need(v.e.setOnly(v.grant().id, true), 'this group only, asked with no stamp: it only takes'); const rows = v.rows(), r = v.e.setOnly(v.grant().id, false); return [code(r), v.rows() === rows, v.grant().only === true]; };
  const off = await offOf('only-off'), offRed = await offOf('only-off-red', without(EF, 'gives: () => rowGives(n.row, { ...n.row, to })', 'gives: () => []', 'only-off-gives-nothing'));
  ok(same(off, [LS.BASE_NEEDED, true, true]) && same(offRed, ['saved', false, false]), '…and so is «this group only» switched off; RED (that gives nothing): it is off', { off, offRed });
  const less = await x.e.save(x.id, { scopes: ['conversations.open'], limits: { ...was.limits, permissionModes: ['default'] } }), now = x.read();
  ok(less.ok && same(now.scopes, ['conversations.open']) && same(now.limits.permissionModes, ['default']), 'what only takes away goes in: nobody has to read a key again to narrow it', code(less));
  const below = await x.e.save(x.id, { limits: { ...now.limits, cwdRoots: [SUB] } }), y = await world('link'), out = await y.e.save(y.id, { limits: { ...y.read().limits, cwdRoots: [LINK] } }), gone = await y.e.save(y.id, { limits: { ...y.read().limits, cwdRoots: [path.join(IN, 'not-there')] } });
  ok(below.ok && code(out) === LS.BASE_NEEDED && code(gone) === LS.BASE_NEEDED && same(y.read().limits.cwdRoots, [IN]), 'a folder below its own is no more than that one; a link below it that leads out of it is, and so is one that is not there', [code(below), code(out), code(gone)]);
  const words = [LS.BASE_NEEDED, LS.LIST_CHANGED].map((c) => DOORS.WORDS[c]);
  ok(/reload the page/.test(words[0]) && !/changed/.test(words[0]) && /changed elsewhere/.test(words[1]) && !/reload/.test(words[1]) && words.every((s) => /nothing was saved/.test(s)) && [LS.BASE_NEEDED, LS.LIST_CHANGED].every((c) => DOORS.STATUS[c] === 409), 'a page of before the update is told to reload, not that somebody changed the key; the other is told that; both, that nothing was saved', words);
  const lax = MK.load(EF, anchored(text(EF), "const LS = require('../list-stamp.js');", `const LS = require(${JSON.stringify(MK.write(LF, anchored(text(LF), 'return more.length ? { ok: false, code: BASE_NEEDED, gives: more } : { ok: true };', 'return { ok: true };', 'no-stamp-no-question'), 'no-stamp-no-question'))});`, 'no-stamp-no-question'), 'over-no-stamp-no-question');
  const z = await world('no-stamp-red', { E: lax }), back = await z.e.save(z.id, { scopes: [...z.read().scopes, 'conversations.status'] });
  ok(back.ok && z.read().scopes.includes('conversations.status'), 'RED (a body with no stamp is not asked): it gives', code(back));
}

console.log('⑤ the key or the grant is gone');
{
  const x = await world('gone'), was = x.read(), g = x.grant(); need(x.e.ungrant(g.id), 'taken back'); const rows = x.rows(), r1 = x.e.setReach(g.id, 'instance', { base: g.stamp }), r2 = x.e.setOnly(g.id, false, { base: g.stamp });
  ok(same([code(r1), code(r2)], ['not_found', 'not_found']) && x.rows() === rows && !x.read().grants.length, 'a grant taken back elsewhere: the Save of its reach says it is not there, and makes none anew', [code(r1), code(r2)]);
  need(x.e.revoke(x.id), 'revoked'); const at = x.file(), r3 = await x.e.save(x.id, { scopes: was.scopes, limits: was.limits }, { base: was.stamp }), bare = await x.e.save(x.id, { scopes: ['conversations.open'] });
  ok(same([code(r3), code(bare)], ['key_revoked', 'key_revoked']) && x.file() === at, 'a key revoked elsewhere: its Save says so, with a stamp or without, and nothing of it comes back', [code(r3), code(bare)]);
}

console.log('⑥ the open pages are told');
{
  const w = await mkWorld('told'); let n = 0; const E = require(`../${EF}`), e = E.create({ dataDir: w.dir, vault: w.vault, userTodos: w.userTodos, now: w.now, told: () => { n++; }, verbs: { 'conversations.rename': (a) => ({ ok: true, name: a.name }) } });
  const since = (f) => { const was = n, r = need(f(), 'the act'); return [r, n > was]; }, told = {};
  const [m, a1] = since(() => e.mint({ name: 'k', scopes: ['conversations.rename', 'conversations.end'], limits: LIMITS })); told.mint = a1; const id = m.key.id, one = () => e.list().keys.find((k) => k.id === id);
  told.grant = since(() => e.grant(id, ['session:conv-1', 'group:g-1']))[1]; told.edit = since(() => e.edit(id, { scopes: ['conversations.rename'] }))[1];
  const g = one().grants.find((r) => r.subject === 'group:g-1'); told.reach = since(() => e.setReach(g.id, 'instance', { base: g.stamp }))[1]; told.only = since(() => e.setOnly(g.id, true))[1]; told.except = since(() => e.setExcept(g.id, { except: [{ kind: 'conversation', key: 'claude:conv-9' }] }))[1];
  const before = n, used = await e.use({ caller: caller(), verb: 'conversations.rename', args: { name: 'x' }, want: id }), stamped = !!one().lastUsedAt && !!JSON.parse(fs.readFileSync(onDisk(path.join(w.dir, A.STORE_FILE)), 'utf8')).keys.find((k) => k.id === id).lastUsedAt, quiet = n === before;
  told.ungrant = since(() => e.ungrant(g.id))[1]; told.revoke = since(() => e.revoke(id))[1];
  ok(Object.keys(told).length === 8 && Object.values(told).every(Boolean), 'every write a page draws is told to the open ones: a key made, given, changed, its reach, «this group only», who is left out, a grant and a key taken back', told);
  ok(used.ok && stamped && quiet, 'when a key was last used is listed at once, written, and told to nobody: it changes with every call of an agent', { used: code(used), stamped, quiet });
  // …and so is a row nobody pressed for: the hub moves one that names a conversation which goes on under another id
  const moves = async (tag, M) => {
    const v = await mkWorld(tag); let heard = 0; const h = M.create({ dataDir: v.dir, vault: v.vault, userTodos: v.userTodos, now: v.now, told: () => { heard++; }, verbs: {} }), k = need(h.mint({ name: 'k', scopes: VERBS, limits: LIMITS }), 'a key').key.id; need(h.grant(k, ['session:conv-1']), 'its grant');
    const of = () => h.list().keys.find((r) => r.id === k).grants[0], was = of(), at = heard, m = GS.forDir(v.dir).moveConversation('conv-1', 'conv-2'); return { moved: !!m && m.ok !== false && of().subject !== was.subject, stamp: of().stamp !== was.stamp, told: heard > at };
  };
  const mv = await moves('moved', E), mvRed = await moves('moved-red', without(EF, "if (c.why === 'not-landed') rowsUndone(st, c); tell(); });", "if (c.why === 'not-landed') rowsUndone(st, c); });", 'rows-told-to-nobody'));
  ok(mv.moved && mv.stamp && mv.told && mvRed.moved && !mvRed.told, 'a grant whose conversation goes on under another id: the row is moved by the hub, and the open windows are told; RED (nobody listens to the store): they keep the former one', { mv, mvRed });
  const wire = text('src/server/mounts-plugins-wiring.js');
  ok(/require\('\.\/automation-engine\.js'\)\.create\(\{[^\n]*told: \(\) => vault\.contentsChanged\('keys'\)/.test(wire), 'the hub hands it the notice the Vault window hears');
}

console.log('⑦ the form after a refusal');
{
  // what the form read · what it holds · what stands → what it shows then, and whether what stands is said beside it
  const T = [
    ['nothing touched: a tick taken away elsewhere is gone', ['a', 'b'], ['a', 'b'], ['a'], ['a'], false], ['nothing touched: one added elsewhere is there', ['a'], ['a'], ['a', 'c'], ['a', 'c'], false],
    ['another tick set here: the one taken away elsewhere is not back', ['a', 'b'], ['a', 'b', 'd'], ['a'], ['a', 'd'], true], ['a tick taken out here stays out', ['a', 'b'], ['a'], ['a', 'b', 'c'], ['a', 'c'], true],
    ['both did the same', ['a', 'b'], ['a'], ['a'], ['a'], false], ['all taken away elsewhere', ['a', 'b'], ['a', 'b'], [], [], false], ['…and one set here', ['a', 'b'], ['a', 'b', 'd'], [], ['d'], true],
    ['«any» untouched becomes the list that stands', 'any', 'any', ['a'], ['a'], false], ['«any» set here is one pick', ['a'], 'any', ['a', 'b'], 'any', true], ['a list picked out of «any» is one pick', 'any', ['a'], ['b'], ['a'], true], ['«any» set elsewhere over an untouched list', ['a'], ['a'], 'any', 'any', false], ['…over a changed one', ['a'], ['a', 'd'], 'any', ['a', 'd'], true],
  ];
  const run = (M) => T.map(([what, read, mine, now, value, beside]) => { const r = M.laidOver(read, mine, now); return same(r, { value, beside }) ? null : [what, r]; }).filter(Boolean);
  ok(T.length === 12 && !run(LS).length, 'tick by tick: what the person did not touch is as it stands now, what they changed here is theirs, and what stands is said beside it only where the two differ', run(LS));
  // the second Save, by the engine: the form of the story of ③, read again
  const second = async (M, tag) => { const x = await world(tag), was = x.read(), mine = [...was.scopes, 'conversations.status']; need(x.e.edit(x.id, { scopes: VERBS }, { base: was.stamp }), 'the narrowing'); const no = await x.e.save(x.id, { scopes: mine }, { base: was.stamp }), now = x.read(), shown = M.laidOver(was.scopes, mine, now.scopes).value; const yes = await x.e.save(x.id, { scopes: shown }, { base: now.stamp }); return [code(no), code(yes), x.read().scopes.includes('conversations.end'), x.read().scopes.includes('conversations.status')]; };
  const kept = without(LF, 'mine.includes(x) || !read.includes(x)), ...mine.filter((x) => !read.includes(x) && !now.includes(x))]', 'mine.includes(x) || !read.includes(x)), ...mine.filter((x) => !now.includes(x))]', 'an-old-tick-stays');
  const got = await second(LS, 'second'), red = await second(kept, 'second-red');
  ok(same(got, [LS.LIST_CHANGED, 'saved', false, true]), 'pressed again, the Save gives the verb the person ticked here and not the one taken away elsewhere', got);
  ok(red[2] === true && run(kept).length >= 2, 'RED (the form keeps every tick it held): the second Save gives back what was taken away', { red, wrong: run(kept).map((r) => r[0]) });
  // the forms themselves: each Save of a whole value says what was read, and the refusal is read again there
  const F = text(FORM), posts = [...F.matchAll(/(?:await|=>) post\(`\/api\/automation\/(?:keys\/\$\{[^`]*\}\/(edit|limits)|grants\/\$\{[^`]*\}\/(reach|only))`, (\{[^\n]*?\})\)(?:;|,$)/gm)].map((m) => [m[1] || m[2], /, base: (?:(?:at|g)\.)?stamp \}$/.test(m[3])]);
  ok(same(posts, [['edit', true], ['reach', true], ['only', true]]), 'every form that saves a whole value of a key or a grant sends the stamp of what it read', posts);
  const n = (re) => (F.match(re) || []).length;
  ok(n(/at = s; stamp = s\.stamp; asRead = s\.limits; base = shape\(s\.scopes, s\.limits\); draw\(/g) === 1 && n(/if \(since\) changed\.say\(since\);/g) === 2 && n(/await saves\.press\(since\);\n {4}if \(got === 'theirs' \|\| got === 'left'\) return false;/g) === 2 && n(/at = s; stamp = s\.stamp; draw\(s\.reach\);/g) === 1, 'the key\'s form and the reach\'s read again after that refusal, and stay open');
  ok(n(/move: \(s\) => \{ at = s; stamp = s\.stamp;/g) === 2 && LS.sameField(['a', 'b'], ['b', 'a']) && !LS.sameField(['a'], ['a', 'b']) && !LS.sameField('any', ['a']) && LS.sameField('any', 'any'), 'where what stands is what the form holds, nothing changed elsewhere: the answer of the first Save was lost on its way, and it is sent once more over that, for what stands there may be of the hub\'s memory alone (B-574d)');
  // one Save at a time, by the words the forms share
  const made = /^export const oneSave = (.+);$/m.exec(text('src/lib/save-over.js')), oneSave = made && new Function('startNow', `return ${made[1]}`)(() => `press ${ran}`); let ran = 0, answer = null; const from = [], parts = [{}, {}], save = oneSave && oneSave(async (since) => { from.push(since); ran++; await new Promise((r) => { answer = r; }); return ran; }, () => parts);
  const press = [save(), save()], during = ran, held = parts.map((p) => p.inert); answer(); const got2 = await Promise.all(press), free = parts.map((p) => p.inert), anew = save(); answer(); await anew;
  ok(n(/const doSave = oneSave\(async \(since\) => \{/g) === 2 && n(/const doSave = oneSave\(async \(\) => \{/g) === 1 && same(from, ['press 0', 'press 1']) && n(/save\.onclick = onePress\(doSave\);/g) === 3 && n(/left: \(\) => changed\.left\(\),/g) === 2 && during === 1 && same(got2, [1, 1]) && ran === 2, 'pressed twice, a Save of each of the three forms is sent once; the next press after its answer is a Save of its own. Each is handed the press it began with', { during, got2, ran, from });
  ok(same([held, free], [[true, true], [false, false]]) && n(/^ {2}\}, \(\) => \[(?:form|body)\]\);$/gm) === 3, 'while it is on its way the parts it read take no press and no key, and each of the three forms names its own (in each form: test-held-except-doors ⑱b)', { held, free });
  // what the grants' form says of a grant that was changed elsewhere stands with the forms driven for real: test-held-except-doors ⑱b
  const g2 = await world('granted'), twice = need(g2.e.grant(g2.id, ['session:conv-1', 'session:conv-2'], { reach: 'instance' }), 'a grant beside a standing one');
  ok(same(twice.added.map((g) => g.subject), ['session:conv-2']) && g2.read().grants.find((g) => g.subject === 'session:conv-1').reach === 'opened', 'a grant asked for beside a standing one: the hub\'s answer names only what it added, and the standing one keeps its reach', twice.added.map((g) => g.subject));
}

console.log('⑧ who may write a key\'s lists');
{
  const WRITES = /\b(?:engine|automation|ctx\.engine)\??\.(edit|editLanded|save|setReach|setOnly|setExcept|grant|grantLanded|mint|mintLanded|answer)\(/;
  const census = (read = text) => {
    const files = trackedFiles(REPO, 'src', 'data/bin').filter((f) => !/\.(css|svg|json|md)$/.test(f)), holds = files.filter((f) => f !== EF && /automation-engine\.js'\)|\bautomation\.(?:edit|editLanded|save|setReach|setOnly|setExcept|grant|grantLanded|mint|mintLanded|answer)\(/.test(read(f))), out = [];
    for (const f of [...new Set([...holds, RF, TRF, 'src/server/team-act.js', 'src/server/conversation-ops.js', 'src/agent-routes.js', 'src/server/delivery-wake.js'])]) for (const [i, l] of read(f).split('\n').entries()) if (WRITES.test(l) && !/^\s*(?:\/\/|\*)/.test(l)) out.push({ f, line: i + 1, act: WRITES.exec(l)[1], person: /, person\(/.test(l) });
    return out;
  };
  const ofTeam = census().filter((r) => r.f === 'src/server/team-act.js').map((r) => r.act).sort(); ok(same(ofTeam, ['editLanded', 'grantLanded', 'mintLanded']), 'a team\'s key is made, given and confirmed by the three that answer behind the disk, and by nothing else (row B-574d)', ofTeam);
  const rows = census(), stray = rows.filter((r) => !(r.f === RF && r.person) && r.f !== 'src/server/team-act.js');
  const doors = text(TRF).split('\n').filter((l) => /teams\.(?:make|renew)\(/.test(l)), human = /const person = \(\w+\) => async \(req, res\) => \{\s+res\.set\([^\n]*\n\s+const v = personVerdict\(req\);\s+if \(!v\.ok\) return /;
  ok(rows.filter((r) => r.f === RF).length >= 6 && !stray.length && doors.length === 2 && doors.every((l) => /, person\(/.test(l)) && human.test(text(RF)) && human.test(text(TRF)), `the lists of a key are written behind the person's own page alone (${rows.length} calls: the key's own doors, and a team's key by a person's confirm); an agent's token has no door to one`, { stray, doors });
  const hands = [...text(RF).matchAll(/engine\.(save|setReach|setOnly)\([^\n]*\bbase: body\(req\)\.base \}/g)].map((m) => m[1]);
  ok(same([...new Set(hands)].sort(), ['save', 'setOnly', 'setReach']), 'each of its doors that writes a whole value hands on what the page read', hands);
  const planted = census((f) => (f === 'src/server/conversation-ops.js' ? `${text(f)}\nconst widen = (id) => automation.setReach(id, 'instance');\nconst give = (id, who) => automation.grantLanded(id, [who]);\n` : text(f))).filter((r) => r.f === 'src/server/conversation-ops.js');
  ok(same(planted.map((r) => r.act), ['setReach', 'grantLanded']), 'CONTROL: such a call from a verb of an agent is found, a grant that waits for the disk too', planted);
}
report('test-key-save-over');
