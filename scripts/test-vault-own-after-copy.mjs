#!/usr/bin/env node
// test-vault-own-after-copy.mjs — WHAT A CONVERSATION STORED IN THE VAULT STAYS ITS OWN WHEN IT GETS ANOTHER ID (row B-c902, 主开发 r16360, lane bl-design).
// A resume as a copy gives a conversation another id; an entry it stored is named by the id it had then. The release judged by the present id alone: the
// conversation's next run with its own value was refused as another conversation's. The rule: an entry is the caller's where the conversation that was called so
// WHEN THE VALUE WAS SEALED is the caller by now — the Task Groups' own list of the changes says it, the one a background job's value goes by too.
// THE RIG: scripts/vault-run-world.mjs (the real vault engine, For-you store and run door; real children) with the real Task Groups store beside it, its list of
// changes read through the real groups-hold: conv-1 goes on as conv-2 at T1.
//   ① its own by the earlier id: a run, the list, the request verb; the old id opened again keeps what it had
//   ② BY TIME: what was stored under the old id after the change is the old id's; two changes; a change whose own time is not known
//   ③ NOBODY ELSE'S: another conversation, a pending fork
//   ④ NOT KNOWN NOW: said by its own name, never as another conversation's
//   ⑤ THE SECOND LOOK: a card waits, the old id opened again stores another value under the same name; nothing runs with that one
//   ⑥ WHAT A PERSON ALLOWED WHILE IT WAS ITS OWN (a run's card, a request) opens nothing another conversation stores there later; what the owner shared does
//   ⑦ SEALED ANEW BY THE OWNER (a file decrypted, replaced): it stays the conversation's that stored it
//   ⑧ the wiring hands the door that list
//   RED beside each, by a changed copy of the one line it stands on.
// Run: node scripts/test-vault-own-after-copy.mjs
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (§113)
import fs from 'node:fs';
import path from 'node:path';
import { copiesCensus } from './mutant-copy.mjs';
import { REPO, R, pass, fail, ok, DOOR, M, ROWS, world, cardsOf, runAnswered, leaks, doorCopy } from './vault-run-world.mjs';

const HOLD = R('src/server/groups-hold.js'), P = R('src/task-membership.js'), { TaskGroupManager } = R('src/task-groups.js');
const T1 = Date.now() - 3600e3, KEPT = 'vault://agent:conv-1/gh-token', MINT = 'vault://agent:conv-1/site-pw', VAL = 'agent-minted-value-0123456789';
const row = (entry) => ROWS.secrets.find((r) => r.entry === entry), kept = row('agent:conv-1/gh-token'), mint = row('agent:conv-1/site-pw');
/** the Task Groups' store over a list of changes ([from, to, at, until?]), asked through groups-hold as the hub asks it */
const BASE = scratchDir('own-after-copy'); let n = 0;
const changes = (...moves) => moves.reduce((m, [from, to, ...t]) => { (m[`claude:${from}`] = m[`claude:${from}`] || []).push([`claude:${to}`, ...t]); return m; }, {});
function namesOf(...moves) {
  const dir = path.join(BASE, 'n' + (++n)); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'task-groups.json'), JSON.stringify({ version: 1, tasks: {}, later: changes(...moves) }));
  const tasks = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home'), onChange() { }, unreadNotice: { say: () => 'n', lift() { }, closeOpen() { } }, unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } });
  return HOLD.namesOver({ getTasks: () => tasks }).owners;
}
const who = (w, id, more = {}) => ({ ...w.caller, conversationId: id, sessionKey: `claude:${id}`, name: 'Lane X', scope: `sess-${id}-9`, conv: id, ...more });
/** one run of a shell that says what it was handed → { code, by, out } */
async function runs(w, door, caller, ref) { const r = await door.run({ caller, args: ['--env', `T=${ref}`, '--', '/bin/sh', '-c', 'echo "got:$T"'], cwd: w.work }); return { code: r.ok ? 'ran' : r.code, by: r.by, words: r.words, out: `${r.stdout || ''}${r.stderr || ''}` }; }
const listed = (door, caller) => { const l = door.runnableFor(caller); return { own: (l.entries || []).filter((e) => e.by === 'own').map((e) => e.ref), unread: l.ownUnread || null }; };
const MADE = "if (!own && conv && namesNow) ask.push(", SEALED = 'at: sealedAt(rowFor(r)), kept: true';

const w = await world(), moved = namesOf(['conv-1', 'conv-2', T1]);
const door = w.mk(DOOR, { namesNow: moved }), B = who(w, 'conv-2'), A = who(w, 'conv-1');
const release = doorCopy(MADE, 'if (false) ask.push(', 'own-red-present-id-alone');

console.log('① ITS OWN BY THE ID IT HAD — a run without a card, the list, the request verb');
{
  kept.createdAt = T1 - 5000;
  const g = await runs(w, door, B, KEPT), red = await runs(w, w.mk(release, { namesNow: moved }), B, KEPT);
  ok(g.code === 'ran' && g.by === 'own' && !cardsOf(w).length && /got:\[vault:agent:conv-1\/gh-token\]/.test(g.out) && !leaks(g.out, VAL).length, 'what conv-1 stored is conv-2\'s to run with, since conv-1 goes on as conv-2: no card, the output masked as ever', g);
  ok(red.code === 'use_not_granted', 'RED, a door that asks the present id alone (the release): the conversation is refused its own value as another\'s', red);
  const l = listed(door, B), lr = listed(w.mk(release, { namesNow: moved }), B);
  ok(l.own.includes(KEPT) && l.own.includes(MINT) && l.unread === null && !lr.own.length, 'its list names them as its own (one that does not say when it was sealed too); the release\'s list held none', { l, lr });
  const q = await door.request({ caller: B, entry: KEPT, purpose: 'deploy' }), m = await door.request({ caller: B, entry: MINT, purpose: 'sign in' });
  ok(q.ok && q.already === 'own' && m.ok && m.already === 'own' && m.minted === true && m.for === 'api.example.com' && !cardsOf(w).length, 'asked for, it is answered «already your own», a minted one with the host it was minted for; nothing is filed', { q, m });
  const back = await runs(w, door, A, KEPT);
  ok(back.code === 'ran' && back.by === 'own', 'the old id opened again still runs with what stands under it, as before', back);
}

console.log('② BY THE TIME THE VALUE WAS SEALED');
{
  const at = async (t, names = moved, mod = DOOR, id = 'conv-2') => { kept.createdAt = t; const d = w.mk(mod, { namesNow: names }), r = await runs(w, d, who(w, id), KEPT); return `${r.code}${listed(d, who(w, id)).own.includes(KEPT) ? ', listed' : ''}`; };
  const by = [await at(T1), await at(T1 + 1)], timeless = doorCopy(SEALED, 'at: 0, kept: true', 'own-red-no-time');
  ok(by.join(' / ') === 'ran, listed / use_not_granted', 'sealed by the time of the change: the conversation\'s; sealed under the old id after it (that id opened again is a conversation of its own): not its to use, nor listed', by);
  const red = await at(T1 + 1, moved, timeless);
  ok(red === 'ran, listed', 'RED, the time not asked: the conversation runs with a value another one stored', red);
  // the old id goes on once more, as another conversation: each has what was stored in its own time; and a conversation that changed twice keeps the first
  const twice = namesOf(['conv-1', 'conv-2', T1], ['conv-1', 'conv-4', T1 + 1000], ['conv-2', 'conv-3', T1 + 500]);
  const got = []; for (const [t, id] of [[T1 - 1, 'conv-3'], [T1 - 1, 'conv-4'], [T1 + 700, 'conv-4'], [T1 + 700, 'conv-3'], [T1 - 1, 'conv-2']]) got.push(`${id} ${await at(t, twice, DOOR, id)}`);
  ok(got.join(' / ') === 'conv-3 ran, listed / conv-4 use_not_granted / conv-4 ran, listed / conv-3 use_not_granted / conv-2 use_not_granted', 'the old id copied twice, and its copy copied: each conversation has what was stored in its own time, under every id it had, and none of the other\'s', got);
  // a change learned from the records: not before `at`, over by `until` at the latest (task-membership laterSeed). Until then it was the one conversation's
  const seeded = namesOf(['conv-1', 'conv-2', T1, T1 + 100]), sd = [await at(T1 + 100, seeded), await at(T1 + 101, seeded)];
  const N = M.load('src/task-membership.js', anchored(fs.readFileSync(path.join(REPO, 'src/task-membership.js'), 'utf8'), 'Math.min(x[2] || x[1], (l[i + 1]', 'Math.min(x[1], (l[i + 1]', 'the latest time of a change learned from the records'), 'own-red-until');
  const nameAt = (X) => X.laterSince(changes(['conv-1', 'conv-2', T1, T1 + 100]), 'claude:conv-1', T1 + 100, true)[0];
  ok(sd.join(' / ') === 'ran, listed / use_not_granted' && nameAt(P) === 'claude:conv-2' && P.laterSince(changes(['conv-1', 'conv-2', T1, T1 + 100]), 'claude:conv-1', T1 + 100)[0] === 'claude:conv-1', 'a change whose own time no record says: up to the latest time it can have been, what stood under the old id is the conversation\'s (a session or a job of the old id is still judged by the earliest)', sd);
  ok(nameAt(N) === 'claude:conv-1', 'RED, the earliest time asked: a value stored in between is nobody\'s but the old id\'s', nameAt(N));
  // …and never past the next change of that id: by then it had been opened again, as another conversation
  const U2 = M.load('src/task-membership.js', anchored(fs.readFileSync(path.join(REPO, 'src/task-membership.js'), 'utf8'), 'Math.min(x[2] || x[1], (l[i + 1] || [])[1] || Infinity)', 'x[2] || x[1]', 'the next change of the id'), 'own-red-past-the-next');
  const two = [['conv-1', 'conv-2', T1, T1 + 900], ['conv-1', 'conv-4', T1 + 200, T1 + 900]], of = (X) => [T1 + 150, T1 + 300].map((t) => X.laterSince(changes(...two), 'claude:conv-1', t, true)[0]).join(' / '), dn = namesOf(...two), dd = [await at(T1 + 300, dn, DOOR, 'conv-4'), await at(T1 + 300, dn)];
  ok(of(P) === 'claude:conv-2 / claude:conv-4' && dd.join(' / ') === 'ran, listed / use_not_granted', 'an id copied twice, neither time known: what was stored after the second copy began is that one\'s, not the first one\'s', { of: of(P), dd });
  ok(of(U2) === 'claude:conv-2 / claude:conv-2', 'RED, the latest time alone: the first copy is given what the second stored', of(U2));
}

console.log('③ NOBODY ELSE\'S');
{
  kept.createdAt = T1 - 5000;
  const other = await runs(w, door, who(w, 'conv-7'), KEPT), fork = await runs(w, door, who(w, 'conv-2', { conv: null }), KEPT), bare = await runs(w, w.mk(DOOR, {}), B, KEPT);
  ok(other.code === 'use_not_granted' && fork.code === 'use_not_granted' && bare.code === 'use_not_granted' && !listed(door, who(w, 'conv-7')).own.length && !listed(door, who(w, 'conv-2', { conv: null })).own.length && !cardsOf(w).length,
    'another conversation, a pending fork that borrows the id, a hub with no such list: refused by name, nothing listed as its own', [other.code, fork.code, bare.code]);
  const borrows = doorCopy('const conv = caller ? (caller.conv !== undefined ? caller.conv : caller.conversationId) : null,', 'const conv = caller ? caller.conversationId : null,', 'own-red-fork-borrows');
  const red = await runs(w, w.mk(borrows, { namesNow: moved }), who(w, 'conv-2', { conv: null }), KEPT);
  ok(red.code === 'ran', 'RED, the borrowed id asked: a pending fork runs with its parent\'s value', red);
}

console.log('④ NOT KNOWN NOW — the list of changes is held, or not read yet');
{
  const held = w.mk(DOOR, { namesNow: () => null }), broken = w.mk(DOOR, { namesNow: () => { throw new Error('held'); } }), short = w.mk(DOOR, { namesNow: () => [] });
  const g = []; for (const d of [held, broken, short]) g.push((await runs(w, d, B, KEPT)).code);
  const one = await runs(w, held, B, KEPT), q = await held.request({ caller: B, entry: KEPT, purpose: 'deploy' }), l = listed(held, B), mine = await runs(w, held, A, KEPT);
  ok(g.join() === 'owner_unread,owner_unread,owner_unread' && DOOR.statusOf('owner_unread') === 503 && /not known just now/.test(one.words) && /run the same command again/.test(one.words) && q.code === 'owner_unread', 'the run and the request are refused by the name of that (503: ask again), never as another conversation\'s', { g, q: q.code });
  ok(!l.own.length && /may be missing from this list/.test(l.unread || '') && mine.code === 'ran', 'the list says that some may be missing; what stands under the present id needs no such list', { l, mine: mine.code });
  const red = await runs(w, w.mk(doorCopy("const notOwnCode = (whose) => (whose === 'unread' ? 'owner_unread' : 'use_not_granted');", "const notOwnCode = () => 'use_not_granted';", 'own-red-said-as-anothers'), { namesNow: () => null }), B, KEPT);
  ok(red.code === 'use_not_granted', 'RED, not known said as «not yours»: the agent is sent to ask the person for what is its own', red.code);
  // the two other verbs that read that list: the owner asked to decrypt a file, an entry's words proposed
  const PD = R('src/server/vault-paste-door.js'), PSRC = fs.readFileSync(path.join(REPO, 'src/server/vault-paste-door.js'), 'utf8');
  const asks = async (X, d) => { const pd = X.create({ vault: w.vault, userTodos: w.userTodos, vaultRun: d, deliver: { stashFor: () => ({ stored: true }) }, log: () => { } });
    const l = d.runnableFor(B), q = await pd.request({ caller: B, words: 'the deploy key', purpose: 'sign in to the build machine', kind: 'decrypt', entry: KEPT }), p2 = pd.propose({ caller: B, entry: kept.entry, ref: KEPT, seen: false, unread: !!l.ownUnread, name: 'A better name' }); return `${q.code} ${pd.statusOf(q.code)} / ${p2.code}`; };
  const PR = M.load('src/server/vault-paste-door.js', anchored(anchored(PSRC, "unread && String(v.target.entry).startsWith('agent:') ? 'owner_unread' : 'use_not_granted'", "'use_not_granted'", 'the decrypt ask'), "unread && entry ? 'owner_unread' : 'entry_unknown'", "'entry_unknown'", 'the proposal'), 'own-red-paste-unread');
  const pg = [await asks(PD, held), await asks(PD, w.mk(DOOR, { namesNow: namesOf() }))], pr = await asks(PR, held);
  ok(pg[0] === 'owner_unread 503 / owner_unread' && !/owner_unread/.test(pg[1]), 'a decrypt asked for and words proposed say so by the same name; where the list is known they answer as before', pg);
  ok(pr === 'use_not_granted 403 / entry_unknown', 'RED: they call the conversation\'s own file another\'s, or none', pr);
}

console.log('⑤ THE SECOND LOOK — the value that is read is the one that was judged');
{
  // conv-2 runs its minted value to another host: ONE card. While it waits, the old id opened again stores a value of its own under the same name
  const scene = async (mod) => {
    const v0 = mint.v; mint.createdAt = T1 - 5000;
    const x = await world(), d = x.mk(mod, { namesNow: moved });
    const { r, card } = await runAnswered(x, ['--env', `T=${MINT}`, '--', 'curl', '-s', 'https://elsewhere.example.net/x'], { door: d, caller: who(x, 'conv-2'), answer: null });
    if (!card) return { card: false, code: (await r).code };
    try { mint.v = 'another-ones-value-0123456789ab'; mint.createdAt = T1 + 5000; d.answer(card.action.askId, { answer: 'once' }); const z = await r; return { card: true, code: z.ok ? 'ran' : z.code }; }
    finally { mint.v = v0; delete mint.createdAt; }
  };
  const g = await scene(DOOR), red = await scene(doorCopy('if (VR.agentScopeOf(r) && !sharedIds.has(r.id)) { const w = rowOf(r)', 'if (false) { const w = rowOf(r)', 'own-red-one-look'));
  ok(g.card && g.code === 'use_not_granted', 'allowed after that, the run is refused: what stands there now is another conversation\'s', g);
  ok(red.card && red.code === 'ran', 'RED, judged once, before the card: the run is handed the other conversation\'s value', red);
  // the entry is taken away as its value is read (one that went while the card waited is refused before that, by the look at the press): nothing stands there that was judged
  const goes = async (mod) => {
    const x = await world(); let pressed = false, gone = false; mint.createdAt = 0;
    const d = x.mk(mod, { namesNow: moved, sources: { secrets: () => ({ vaultRows: () => ROWS.secrets.filter((r) => !gone || r !== mint).map(({ v, ...r }) => r), vaultReveal: (e) => { if (pressed) gone = true; return (ROWS.secrets.find((r) => r.entry === e) || {}).v || null; } }) } });
    const { r, card } = await runAnswered(x, ['--env', `T=${MINT}`, '--', 'curl', '-s', 'https://elsewhere.example.net/x'], { door: d, caller: who(x, 'conv-2'), answer: null });
    if (card) { pressed = true; d.answer(card.action.askId, { answer: 'once' }); }
    const z = await r; delete mint.createdAt; return { card: !!card && gone, code: z.ok ? 'ran' : z.code };
  };
  const gg = await goes(DOOR), gr = await goes(doorCopy("rowOf(r) ? whoseOf(caller, [r])(r) : 'gone'", 'whoseOf(caller, [r])(r)', 'own-red-gone-row'));
  ok(gg.card && gg.code === 'entry_unknown', 'the entry is deleted as its value is read: refused as one that is not there', gg);
  ok(gr.card && gr.code === 'ran', 'RED: no row, so no time, so «from the first change on»: it runs', gr);
  // what the person allowed ONCE for another entry of that run comes back: nothing ran with it
  const once = async (mod) => {
    const x = await world(), M1 = 'vault://mounts/m1/secretKey', C = who(x, 'conv-2'); let held = false; mint.createdAt = T1 - 5000;
    const d = x.mk(mod, { namesNow: (l) => (held ? null : moved(l)) }), q = await d.request({ caller: C, entry: M1, purpose: 'the once-grant of this run' }), g = d.answerRequest(q.askId, { answer: 'once', reauthed: true, person: true }), had = d._grants.size;
    const { r, card } = await runAnswered(x, ['--env', `T=${MINT}`, '--env', `U=${M1}`, '--', 'curl', '-s', 'https://elsewhere.example.net/x'], { door: d, caller: C, answer: null });
    if (card) { held = true; d.answer(card.action.askId, { answer: 'once' }); }
    const z = await r; delete mint.createdAt; return { ok: !!(g && g.ok), had, card: !!card, code: z.ok ? 'ran' : z.code, left: d._grants.size };
  };
  const og = await once(DOOR), or = await once(doorCopy("new Set(['use_not_granted', 'owner_unread',", 'new Set([', 'own-red-burned'));
  ok(og.ok && og.had === 1 && og.card && og.code === 'owner_unread' && og.left === 1, 'the list is held after the card is allowed: refused by that name, and the approval given once for the other entry is there still', og);
  ok(or.card && or.code === 'owner_unread' && or.left === 0, 'RED: the once is spent by a run that never started', or);
}

console.log('⑥ WHAT A PERSON ALLOWED WHILE IT WAS ITS OWN');
{
  const GS = R('src/server/grants-store.js'), UG = R('src/server/vault-use-grants.js'), id = R('src/vault-run.js').parseRef(KEPT).id, HOUR = Date.now() + 3600e3, HOST = 'api.example.com';
  const WIDE = [['the card\'s one hour', { window: HOUR, source: 'card' }], ['a request for a host', { hosts: [HOST], source: 'request' }], ['the card\'s «Always»', { hosts: [HOST], source: 'card' }], ['the owner\'s share', { hosts: [HOST], source: 'owner' }], ['both the request\'s and the owner\'s', { hosts: [HOST], source: 'request' }, { hosts: ['other.example.net'], source: 'owner' }]];
  const seen = async (mod, grant, more = null) => {
    const x = await world(), grants = GS.create({ dataDir: x.dataDir }), useGrants = UG.create({ grants: () => grants, vault: x.vault, dataDir: x.dataDir, log: () => { }, onStale: () => { } }), C = who(x, 'conv-2');
    const d = x.mk(mod, { namesNow: moved, useGrants, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }) }), out = [];
    kept.createdAt = T1 - 5000;   // its own: a person allows it something wider
    for (const g of [grant, more]) if (g) { const a = useGrants.addMember(id, { kind: 'conversation', key: 'conv-2', name: 'Lane X' }, g); if (!a.ok) return `not allowed: ${a.code}`; }
    for (const t of [T1 - 5000, T1 + 5000]) {   // …then the old id, opened again, stores one of its own there
      kept.createdAt = t; const r = await d.run({ caller: C, args: ['--env', `T=${KEPT}`, '--', 'curl', '-s', `https://${HOST}/x`], cwd: x.work });
      out.push(`${r.ok ? 'ran' : r.code}${(d.runnableFor(C).entries || []).some((e) => e.ref === KEPT) ? ', listed' : ''}${(d.usesFor(C).standing || []).length ? ', held' : ''}`);
    }
    return out.join(' / ');
  };
  const got = []; for (const [, g, more] of WIDE) got.push(await seen(DOOR, g, more));
  const SHUT = 'ran, listed, held / use_not_granted';
  ok(got.slice(0, 3).every((x) => x === SHUT), 'an hour, a host, «Always» allowed to conv-2 for its own value: what conv-1 stores there later is refused to it, not listed, not said as held', WIDE.slice(0, 3).map(([n], i) => [n, got[i]]));
  ok(got[3] === 'ran, listed, held / ran, listed, held' && got[4] === 'ran, listed, held / use_not_granted, listed, held', 'what the owner shared with it opens it as before, for the hosts of that share alone', got.slice(3));
  const rr = await seen(doorCopy('shared: foreignRefs.includes(r) }', 'shared: false }', 'own-red-allowed-before'), WIDE[0][1]), rl = await seen(doorCopy("&& whoseOf(caller, [r])(r) !== 'own'; } });", '&& false; } });', 'own-red-held-before'), WIDE[0][1]);
  ok(rr === 'ran, listed, held / ran', 'RED, the run judged by every member: the hour allowed for the value before opens the other conversation\'s', rr);
  ok(rl === 'ran, listed, held / use_not_granted, listed, held', 'RED, the list by every member: it names one the run refuses', rl);
  // the PURE verdict: an ended share is said as ended, a member that never counted is none
  const V = R('src/vault-use-grant.js'), at0 = Date.now(), verdict = (scopes) => { const c = V.useVerdict([{ door: V.DOOR, resource: id, to: [{ kind: 'conversation', key: 'conv-2', name: 'X', scopes }], except: [] }], { conversationKeys: ['conv-2'], groupIds: [] }, { hosts: [HOST], destinationKnown: true, now: at0, shared: true }); return c.ok ? `ok ${c.scope}` : c.code; };
  const S = (source, until = null) => ({ host: HOST, until, source, at: at0 - 9000 });
  const pure = [verdict([S('owner')]), verdict([S('owner', at0 - 1)]), verdict([S('card')]), verdict([S('request', at0 - 1)]), verdict([S(null)])];
  ok(pure.join() === 'ok hosts,expired,not_granted,not_granted,ok hosts', 'the owner\'s: open; the owner\'s, ended: said as ended; a card\'s, a request\'s: none; one from before writers were kept: as it was', pure);
}

console.log('⑦ SEALED ANEW BY THE OWNER');
{
  const VE = R('src/server/vault-engine.js'), VC = R('src/server/vault-contents.js'), VI = R('src/vault-inventory.js'), NAME = 'agent:conv-1/deploy-key';
  const seal = async (E) => {
    let t = T1 - 9000; const dir = path.join(BASE, 'e' + (++n)); fs.mkdirSync(dir, { recursive: true });
    const v = E.create({ dataDir: dir, kdf: { N: 1024, r: 8, p: 1 }, log: { log() { }, warn() { } }, idleTimer: false, register: false, now: () => t });
    await v.setup('a second password of this scene');
    const row = () => { const r = VI.rowOf('secrets', VC.secretSource({ vault: v }).vaultRows().find((x) => x.entry === NAME)); return `${r.createdAt - T1}${r.ownedAt ? ` its own since ${r.ownedAt - T1}` : ''}`; }, out = [];
    const put = async (step, f) => { t = T1 + step; const r = await f(); out.push(r.ok ? row() : r.code); };
    await put(-5000, () => v.agentFilePut(NAME, Buffer.from('a deploy key of the agent\n'.repeat(3)), { filename: 'id_deploy', actor: 'Lane X' }));
    await put(3000, () => v.filePut(NAME, Buffer.from('the same key, no passphrase\n'.repeat(3)), { filename: 'id_deploy', keepWords: true }));   // the owner's decrypt and «Replace file…» both end here
    await put(4000, () => v.filePut(NAME, Buffer.from('and once more, a new one\n'.repeat(3)), { filename: 'id_deploy', keepWords: true }));
    await put(6000, () => v.agentFilePut(NAME, Buffer.from('stored by the old id itself\n'.repeat(3)), { filename: 'id_deploy', actor: 'Lane X' }));
    try { v.close(); } catch { } return out.join(' / ');
  };
  const g = await seal(VE), red = await seal(M.load('src/server/vault-engine.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/vault-engine.js'), 'utf8'), 'ownedAt: was.ownedAt || was.at || null', 'ownedAt: null', 'the time it was stored'), 'own-red-sealed-anew'));
  ok(g === '-5000 / 3000 its own since -5000 / 4000 its own since -5000 / 6000', 'a file the owner decrypts or replaces keeps the time its conversation stored it, beside the time of its bytes; stored again by a conversation, it is that one\'s from then on', g);
  ok(red === '-5000 / 3000 / 4000 / 6000', 'RED: only the last sealing is known', red);
  const run = async (mod) => { kept.createdAt = T1 + 3000; kept.ownedAt = T1 - 5000; try { return (await runs(w, w.mk(mod, { namesNow: moved }), B, KEPT)).code; } finally { delete kept.ownedAt; } };
  const d = await run(DOOR), dr = await run(doorCopy('(row.ownedAt || row.createdAt)', '(row.createdAt)', 'own-red-bytes-time'));
  ok(d === 'ran' && dr === 'use_not_granted', 'the door goes by the first of the two: it runs. RED, by the time of the bytes: the owner\'s own decrypt takes the key from its conversation', [d, dr]);
}

console.log('⑧ THE WIRING');
{
  const W = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  ok(/namesNow: \(list\) => openedNamesNow\.owners\(list\),/.test(W) && /const openedNamesNow = require\('\.\/groups-hold\.js'\)\.namesOver\(\{ getTasks, begun: whenRoadsKnown \}\);/.test(W), 'the hub hands the run door the list its background jobs ask too, known once this start\'s repair of it has ended');
}
for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 14 })) ok(c.pass, c.name, c.detail);
console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass})`);
process.exit(fail ? 1 : 0);
