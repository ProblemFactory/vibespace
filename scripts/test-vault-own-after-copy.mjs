#!/usr/bin/env node
// test-vault-own-after-copy.mjs — WHAT A CONVERSATION STORED IN THE VAULT STAYS ITS OWN WHEN IT GETS ANOTHER ID (row B-c902, 主开发 r16360, lane bl-design).
// A resume as a copy gives a conversation another id; an entry it stored is named by the id it had then. The release judged by the present id alone: the
// conversation's next run with its own value was refused as another conversation's. The rule: an entry is the caller's where the conversation that was called so
// WHEN THE VALUE WAS SEALED is the caller by now — the Task Groups' own list of the changes says it, the one a background job's value goes by too.
// THE RIG: scripts/vault-run-world.mjs with the real Task Groups store beside it, its list of changes read through the real groups-hold: conv-1 goes on as conv-2 at T1.
// WHAT IS REAL: the run door, the For-you store and the children in every scene that runs; the Task Groups' store wherever a list of changes is asked, but for ④'s first three doors
// (lists that do not answer); the grants in ⑥ alone (the other scenes hand the door none). The vault ENGINE is a real one, but the entries, their values and the time each was
// sealed stand in that world's table (ROWS), and a scene writes the time: the engine says that it is unlocked, keeps the audit and marks ⑥'s grants. ⑤'s file is sealed by the real
// engine at its own time; ⑦ by a real engine at the suite's clock, and its last leg reads a table again; ⑧ reads the wiring's text. ⑨ learns the changes by the real migration
// from session records on disk, and hears one by the real hook.
//   ① its own by the earlier id: a run, the list, the request verb; the old id opened again keeps what it had
//   ② BY TIME: what was stored under the old id after the change is the old id's; two changes
//   ②b NOT SHOWN (主开发 r16643): a change the update learned from the records, what was stored by the time up to which the list's bound took changes: never «own», refused by its own word
//   ③ NOBODY ELSE'S: another conversation, a pending fork
//   ④ NOT KNOWN NOW: said by its own name, never as another conversation's; no use of the value; a store really held, and one whose repair runs
//   ⑤ THE SECOND LOOK: a card waits, the old id opened again stores another value under the same name; nothing runs with that one
//   ⑥ WHAT A PERSON ALLOWED WHILE IT WAS ITS OWN (a run's card, a request) opens nothing another conversation stores there later, and the Vault's row says so; a Save of that row, with another
//     end too, or once its marks were lost, shares nothing, and is answered so; what the owner shared does, with a Task Group too; an entry stored before its conversation had an id is its own by its session
//   ⑦ SEALED ANEW BY THE OWNER (a file decrypted, replaced): it stays the conversation's that stored it
//   ⑧ the wiring hands the door that list
//   ⑨ THE UPDATE ITSELF: the old id opened again and ended before it, an original that ran on beside its copy
//   RED beside each, by a changed copy of the one line it stands on.
// Run: node scripts/test-vault-own-after-copy.mjs (⑥ loads a module of the page: npm run build:bundles first, as the tiers do)
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (§113)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { copiesCensus } from './mutant-copy.mjs';
import { REPO, R, pass, fail, ok, DOOR, M, ROWS, NODE, FILESHOW, world, cardsOf, runAnswered, leaks, doorCopy, runLines, auditOf } from './vault-run-world.mjs';

const HOLD = R('src/server/groups-hold.js'), P = R('src/task-membership.js'), { TaskGroupManager } = R('src/task-groups.js');
const T1 = Date.now() - 3600e3, KEPT = 'vault://agent:conv-1/gh-token', MINT = 'vault://agent:conv-1/site-pw', VAL = 'agent-minted-value-0123456789';
const row = (entry) => ROWS.secrets.find((r) => r.entry === entry), kept = row('agent:conv-1/gh-token'), mint = row('agent:conv-1/site-pw');
/** the Task Groups' store over a list of changes ([from, to, at, until?]), asked through groups-hold as the hub asks it */
const BASE = scratchDir('own-after-copy'); let n = 0;
const changes = (...moves) => moves.reduce((m, [from, to, ...t]) => { (m[`claude:${from}`] = m[`claude:${from}`] || []).push([`claude:${to}`, ...t]); return m; }, {});
const storeAt = (dir, TG = TaskGroupManager) => new TG({ dataDir: dir, homeDir: path.join(dir, 'home'), onChange() { }, unreadNotice: { say: () => 'n', lift() { }, closeOpen() { } }, unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } });
const fileOf = (dir) => path.join(dir, 'task-groups.json'), docOf = (later) => JSON.stringify({ version: 1, tasks: {}, later });
function namesOver(later, TG) { const dir = path.join(BASE, 'n' + (++n)); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(fileOf(dir), docOf(later)); const tasks = storeAt(dir, TG); return HOLD.namesOver({ getTasks: () => tasks }).owners; }
const namesOf = (...moves) => namesOver(changes(...moves));
const who = (w, id, more = {}) => ({ ...w.caller, conversationId: id, sessionKey: `claude:${id}`, name: 'Lane X', scope: `sess-${id}-9`, conv: id, ...more });
/** one run of a shell that says what it was handed → { code, by, out } */
async function runs(w, door, caller, ref) { const r = await door.run({ caller, args: ['--env', `T=${ref}`, '--', '/bin/sh', '-c', 'echo "got:$T"'], cwd: w.work }); return { code: r.ok ? 'ran' : r.code, by: r.by, words: r.words, out: `${r.stdout || ''}${r.stderr || ''}` }; }
const listed = (door, caller) => { const l = door.runnableFor(caller); return { own: (l.entries || []).filter((e) => e.by === 'own').map((e) => e.ref), unread: l.ownUnread || null }; };
const MADE = 'if (!own && conv && namesNow) {', SEALED = 'at: sealedAt(row), kept: true';

const w = await world(), moved = namesOf(['conv-1', 'conv-2', T1]);
const door = w.mk(DOOR, { namesNow: moved }), B = who(w, 'conv-2'), A = who(w, 'conv-1');
const release = doorCopy(MADE, 'if (false) {', 'own-red-present-id-alone');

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
}

console.log('②b NOT SHOWN WHOSE IT IS');
{
  // a change LEARNED from the records (task-membership laterSeed: `at` = the copy's session began, `until` = the latest it can have come): the old id may have been opened again, or have run on, and
  // ended without a record. So whatever stood under it by `until` is not shown to be the copy's, the value from before the copy too
  const agents = ROWS.secrets.filter((r) => r.entry.startsWith('agent:')), at = async (t, names, id = 'conv-2', mod = DOOR) => { for (const r of agents) r.createdAt = t; const d = w.mk(mod, { namesNow: names }), r = await runs(w, d, who(w, id), KEPT), l = d.runnableFor(who(w, id)); return `${r.code}${listed(d, who(w, id)).own.includes(KEPT) ? ', listed' : ''}${l.ownNotShown ? ', said' : ''}`; };
  const all = async (times, ...a) => { const out = []; for (const t of times) out.push(await at(t, ...a)); return out.join(' / '); }, SHY = 'owner_not_shown, said';
  const NONE = 'vault://agent:conv-1/no-such', map = changes(['conv-1', 'conv-2', T1, T1 + 100]), seeded = namesOver(map), g = await all([T1 - 1, T1, T1 + 100, T1 + 101], seeded), other = await all([T1 - 1, T1 + 100], seeded, 'conv-7');
  ok(g === `${SHY} / ${SHY} / ${SHY} / use_not_granted` && other === 'use_not_granted / use_not_granted', 'a change learned from the records: up to the latest time it can have come, nothing under the old id is the copy\'s to run with; refused by a word of its own, not listed, and the list says why; what came later is another conversation\'s, and to a third conversation all of it is', { g, other });
  const word = await (async () => { kept.createdAt = T1 - 1; const d = w.mk(DOOR, { namesNow: seeded }), r = await runs(w, d, B, KEPT), q = await d.request({ caller: B, entry: KEPT, purpose: 'deploy' }), l = d.runnableFor(B); return { said: /cannot tell that this conversation stored/.test(r.words) && /Store the value again/.test(r.words) && /ask the user to share/.test(r.words) && !/another conversation's/.test(r.words), q: q.code, status: DOOR.statusOf('owner_not_shown'), list: /Store it again to use it here/.test(l.ownNotShown || ''), why: [d.whyNotOwn(B, KEPT), d.whyNotOwn(A, KEPT), d.whyNotOwn(who(w, 'conv-7'), KEPT), d.whyNotOwn(B, NONE), (await runs(w, d, B, NONE)).code].join() }; })();
  const seen = await at(T1 - 1, seeded), asks = M.write('src/server/stored-by.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/stored-by.js'), 'utf8'), "    if (!q.stands) return '';\n", '', 'nothing stands there'), 'own-red-none-there-ask'), stood = w.mk(doorCopy("require('./stored-by.js')", `require(${JSON.stringify(asks)})`, 'own-red-none-there'), { namesNow: seeded }), none = [stood.whyNotOwn(B, NONE), (await runs(w, stood, B, NONE)).code].join();
  ok(word.said && word.q === 'owner_not_shown' && word.status === 409 && word.list && word.why === 'owner_not_shown,,use_not_granted,use_not_granted,use_not_granted', 'its words say what is known and the two ways on (store it again, or the user shares it); the request verb has the same word, and what the door tells the vault\'s other verbs; a name nothing stands under is answered as another\'s', word);
  ok(seen === SHY && none === 'owner_not_shown,owner_not_shown', 'RED: a mistyped name is said to be maybe its own', none);
  const TGS = fs.readFileSync(path.join(REPO, 'src/task-groups.js'), 'utf8'), trusts = M.load('src/task-groups.js', anchored(TGS, 'open = kept === true ? doubt(id, since, upTo === true) : null;', 'open = null;', 'a learned change taken as heard'), 'own-red-learned').TaskGroupManager;
  const red = await all([T1 - 1, T1, T1 + 1], namesOver(map, trusts));
  ok(red === 'ran, listed / ran, listed / use_not_granted', 'RED, a learned change taken as one that was heard: the copy runs with what may be its original\'s', red);
  // …on the way: the copy goes on once more (heard); the old id is copied again after the update; a second learned one
  const way = namesOf(['conv-1', 'conv-2', T1, T1 + 100], ['conv-2', 'conv-3', T1 + 500], ['conv-1', 'conv-4', T1 + 900]), w3 = []; for (const [t, id] of [[T1 - 1, 'conv-3'], [T1 - 1, 'conv-4'], [T1 - 1, 'conv-2'], [T1 + 101, 'conv-4'], [T1 + 101, 'conv-3']]) w3.push(`${id} ${await at(t, way, id)}`);
  ok(w3.join(' / ') === `conv-3 ${SHY} / conv-4 ${SHY} / conv-2 use_not_granted / conv-4 ran, listed / conv-3 use_not_granted`, 'where the learned change lies on the way, whoever it may be by now is told so, under the id it has now; what was stored after it goes by the changes that were heard', w3);
  const doubts = [P.laterDoubt(changes(['conv-1', 'conv-2', T1]), 'claude:conv-1', T1), P.laterDoubt(changes(['conv-1', 'conv-2', T1], ['conv-2', 'conv-3', T1 + 5, T1 + 9]), 'claude:conv-1', T1 - 1), P.laterDoubt(changes(['conv-1', 'conv-2', T1, T1 + 9], ['conv-2', 'conv-1', T1 + 5]), 'claude:conv-1', 0)];
  ok(JSON.stringify(doubts) === JSON.stringify([null, { maybe: ['claude:conv-2', 'claude:conv-3'], lost: false }, { maybe: ['claude:conv-1', 'claude:conv-2'], lost: false }]), 'the rule itself: every change on the way heard is no doubt; one learned at any step is, and it may have taken nobody along, or have come after the next one that was heard; a circle ends', doubts);
  // …the one in the middle: heard to have come from conv-1, learned to have gone on as conv-3. Opened again, it asks for what conv-1 stored: that learned change may never have taken it along
  const mid = changes(['conv-1', 'conv-2', T1], ['conv-2', 'conv-3', T1 + 500, T1 + 900]), PM = fs.readFileSync(path.join(REPO, 'src/task-membership.js'), 'utf8'), three = async (map) => { const r = []; for (const id of ['conv-2', 'conv-3', 'conv-7']) r.push(`${id} ${await at(T1 - 1, map, id)}`); return r.join(' / '); };
  const TGm = M.load('src/task-groups.js', anchored(TGS, "require('./task-membership.js')", `require(${JSON.stringify(M.write('src/task-membership.js', anchored(PM, 'if (!heard) maybe.add(now);', 'if (!next.length) maybe.add(now);', 'a learned change took it along'), 'own-red-took-it-along'))})`, 'the store over it'), 'own-red-middle-store').TaskGroupManager;
  const md = await three(namesOver(mid)), mr = await three(namesOver(mid, TGm));
  ok(md === `conv-2 ${SHY} / conv-3 ${SHY} / conv-7 use_not_granted` && mr === `conv-2 use_not_granted / conv-3 ${SHY} / conv-7 use_not_granted`, 'the asker is the middle of two changes, the second one learned: not shown, for it may have its name still (RED: it is told that its own value is another conversation\'s)', { md, mr });
  // THE BOUND OF THE LIST (LATER_MAX changes): the oldest go, and the list says up to when one may be missing. An id may have lost its only one, so that is said of whatever stands under ANY id by then
  const full = (X) => { const m = changes(['conv-1', 'conv-2', T1], ['conv-1', 'conv-4', T1 + 1000]); for (let i = 0; i < P.LATER_MAX - 1; i++) m[`claude:x-${i}`] = [[`claude:y-${i}`, T1 + 5000 + i]]; return { lost: X.laterBound(m), m }; };
  const f = full(P), fn = namesOver(f.m), fg = []; for (const [t, id] of [[T1 - 1, 'conv-4'], [T1 - 1, 'conv-2'], [T1 + 1000, 'conv-4'], [T1 + 1001, 'conv-4']]) fg.push(`${id} ${await at(t, fn, id)}`);
  ok(f.lost === 1 && JSON.stringify(f.m['claude:conv-1']) === JSON.stringify([['claude:conv-4', T1 + 1000]]) && f.m['(gone)'] === T1 && fg.join(' / ') === `conv-4 ${SHY} / conv-2 ${SHY} / conv-4 ran, listed / conv-4 use_not_granted`, 'the list is full and an id\'s first change goes: what stood under that id by then is nobody\'s for sure, neither the first copy\'s nor the second\'s; what was stored after it goes by the change that is still kept', { lost: f.lost, first: f.m['claude:conv-1'], gone: f.m['(gone)'], fg });
  const mute = M.load('src/task-membership.js', anchored(fs.readFileSync(path.join(REPO, 'src/task-membership.js'), 'utf8'), ' map[LATER_GONE] = Math.max(laterGone(map), e[2] || e[1]);', '', 'the bound says nothing'), 'own-red-bound'), fr = await at(T1 - 1, namesOver(full(mute).m), 'conv-4');
  ok(fr === 'ran, listed', 'RED, the bound says nothing: the second copy runs with what the first one stored', fr);
  // …an id that lost its ONLY change, and goes on again later as a conversation of its own: what the first copy stored is not the second one's (found by a reader: the word stood in the id's own list alone)
  const again = full(P).m; for (const i of [1, 2]) again[`claude:z-${i}`] = [[`claude:zz-${i}`, T1 + 9000]]; const more = P.laterBound(again), kept1 = 'claude:conv-1' in again; P.laterMove(again, 'claude:conv-1', 'claude:conv-5', T1 + 9500);
  const an = namesOver(again), ag = []; for (const [t, id] of [[T1 - 1, 'conv-5'], [T1 - 1, 'conv-2'], [T1 + 5000, 'conv-7'], [T1 + 5001, 'conv-5'], [T1 + 5001, 'conv-7']]) ag.push(`${id} ${await at(t, an, id)}`);
  ok(more === 2 && !kept1 && again['(gone)'] === T1 + 5000 && ag.join(' / ') === `conv-5 ${SHY} / conv-2 ${SHY} / conv-7 ${SHY} / conv-5 ran, listed / conv-7 use_not_granted`, 'an id that lost all its changes and changed again: neither copy has what stood there by the time the bound took them, nor is it said to be another\'s, to anybody; what was stored after that time goes by the changes, as ever', { more, kept1, gone: again['(gone)'], ag });
  const m3 = { 'claude:a': [['claude:b', 1, 50], ['claude:c', 2], ['claude:d', 3, 9]], ...Object.fromEntries(Array.from({ length: P.LATER_MAX - 1 }, (_, i) => [`claude:q${i}`, [['claude:r', 10 + i]]])) }, n3 = P.laterBound(m3);
  ok(n3 === 2 && JSON.stringify([m3['claude:a'], m3['(gone)']]) === '[[["claude:d",3,9]],50]', 'a learned change that goes counts up to the latest time it can have come', { n3, a: m3['claude:a'], gone: m3['(gone)'] });
  for (const r of agents) if (r !== kept) delete r.createdAt;
}

console.log('③ NOBODY ELSE\'S');
{
  kept.createdAt = T1 - 5000;
  const other = await runs(w, door, who(w, 'conv-7'), KEPT), fork = await runs(w, door, who(w, 'conv-2', { conv: null }), KEPT), bare = await runs(w, w.mk(DOOR, {}), B, KEPT);
  ok(other.code === 'use_not_granted' && fork.code === 'use_not_granted' && bare.code === 'use_not_granted' && !listed(door, who(w, 'conv-7')).own.length && !listed(door, who(w, 'conv-2', { conv: null })).own.length && !cardsOf(w).length,
    'another conversation, a pending fork that borrows the id, a hub with no such list: refused by name, nothing listed as its own', [other.code, fork.code, bare.code]);
  const borrows = doorCopy([['const conv = caller ? (caller.conv !== undefined ? caller.conv : caller.conversationId) : null,', 'const conv = caller ? caller.conversationId : null,'], ['const itself = (caller) => (', 'const itself = (caller) => (null && ']], 0, 'own-red-fork-borrows');
  const red = await runs(w, w.mk(borrows, { namesNow: moved }), who(w, 'conv-2', { conv: null }), KEPT);
  ok(red.code === 'ran', 'RED, the borrowed id asked: a pending fork runs with its parent\'s value', red);
}

console.log('④ NOT KNOWN NOW — the list of changes is held, or not read yet');
{
  const held = w.mk(DOOR, { namesNow: () => null }), broken = w.mk(DOOR, { namesNow: () => { throw new Error('held'); } }), short = w.mk(DOOR, { namesNow: () => [] });
  const g = []; for (const d of [held, broken, short]) g.push((await runs(w, d, B, KEPT)).code);
  const one = await runs(w, held, B, KEPT), q = await held.request({ caller: B, entry: KEPT, purpose: 'deploy' }), l = listed(held, B), mine = await runs(w, held, A, KEPT), none = [held.whyNotOwn(B, 'vault://agent:conv-1/no-such'), (await runs(w, held, B, 'vault://agent:conv-1/no-such')).code].join();
  ok(g.join() === 'owner_unread,owner_unread,owner_unread' && DOOR.statusOf('owner_unread') === 503 && /not known just now/.test(one.words) && /run the same command again/.test(one.words) && q.code === 'owner_unread', 'the run and the request are refused by the name of that (503: ask again), never as another conversation\'s', { g, q: q.code });
  ok(!l.own.length && /may be missing from this list/.test(l.unread || '') && mine.code === 'ran', 'the list says that some may be missing; what stands under the present id needs no such list', { l, mine: mine.code });
  const red = await runs(w, w.mk(doorCopy("const notOwnCode = (whose) => (whose === 'unread' ? 'owner_unread' : whose === 'unshown' ? 'owner_not_shown' : 'use_not_granted');", "const notOwnCode = () => 'use_not_granted';", 'own-red-said-as-anothers'), { namesNow: () => null }), B, KEPT);
  ok(red.code === 'use_not_granted', 'RED, not known said as «not yours»: the agent is sent to ask the person for what is its own', red.code);
  ok(none === 'owner_unread,owner_unread', 'a name nothing stands under is answered the same: whether something does is told to nobody', none);
  // …and it is no use of the value: no line of one is written
  const usesIn = async (mod) => { const x = await world(); await runs(x, x.mk(mod, { namesNow: () => null }), who(x, 'conv-2'), KEPT); return `${runLines(x).map((l) => l.outcome).join()}; ${auditOf(x).split('\n').filter((l) => l.includes('"vault-use"')).length} use(s)`; };
  const u = await usesIn(DOOR), ur = await usesIn(doorCopy("const USE_SKIP = new Set(['owner_unread',", 'const USE_SKIP = new Set([', 'own-red-a-use'));
  ok(u === 'owner_unread; 0 use(s)' && ur === 'owner_unread; 1 use(s)', 'the refusal stands in the run log, and no line of a use is written (RED: one is)', { u, ur });
  // THE STORE ITSELF: held (its file cannot be read), read again; then between its repair's start and its end
  const store = async (X) => {
    const dir = path.join(BASE, 'h' + (++n)), out = []; fs.mkdirSync(fileOf(dir), { recursive: true });
    const tasks = storeAt(dir), d = w.mk(DOOR, { namesNow: X.namesOver({ getTasks: () => tasks }).owners }), say = async () => out.push((await runs(w, d, B, KEPT)).code); X.setHeld(() => tasks.isHeldUnread());
    await say(); fs.rmdirSync(fileOf(dir)); fs.writeFileSync(fileOf(dir), docOf(changes(['conv-1', 'conv-2', T1]))); await tasks.readAgain(); await say(); tasks.repairStarts(); await say(); tasks.repairEnds(); await say(); X.setHeld(() => false); return out.join();
  };
  const st = await store(HOLD), sr = await store(M.load('src/server/groups-hold.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/groups-hold.js'), 'utf8'), 'if (!tk || held() || tk.isRepairing()) return null;', 'if (!tk) return null;', 'a held store answers'), 'own-red-held-store'));
  ok(st === 'owner_unread,ran,owner_unread,ran' && sr === 'use_not_granted,ran,ran,ran', 'the Task Groups\' store itself: held, read again, while its lists are repaired, after that (RED, it answers whatever it has: the conversation\'s own value is another\'s)', { st, sr });
  // the two other verbs that read that list: the owner asked to decrypt a file, an entry's words proposed
  const PD = R('src/server/vault-paste-door.js'), PSRC = fs.readFileSync(path.join(REPO, 'src/server/vault-paste-door.js'), 'utf8');
  const asks = async (X, d) => { const pd = X.create({ vault: w.vault, userTodos: w.userTodos, vaultRun: d, deliver: { stashFor: () => ({ stored: true }) }, log: () => { } });
    const q = await pd.request({ caller: B, words: 'the deploy key', purpose: 'sign in to the build machine', kind: 'decrypt', entry: KEPT }), p2 = pd.propose({ caller: B, entry: kept.entry, ref: KEPT, seen: false, why: d.whyNotOwn(B, KEPT), name: 'A better name' }); return `${q.code} ${pd.statusOf(q.code)} / ${p2.code}`; };
  const PR = M.load('src/server/vault-paste-door.js', anchored(anchored(PSRC, "named(why || 'use_not_granted')", "named('use_not_granted')", 'the decrypt ask'), "entry && (why === 'owner_unread' || why === 'owner_not_shown') ? why : 'entry_unknown'", "'entry_unknown'", 'the proposal'), 'own-red-paste-unread');
  const pg = [await asks(PD, held), await asks(PD, w.mk(DOOR, { namesNow: namesOf() })), await asks(PD, w.mk(DOOR, { namesNow: namesOf(['conv-1', 'conv-2', T1, T1 + 100]) }))], pr = await asks(PR, held);
  ok(pg[0] === 'owner_unread 503 / owner_unread' && pg[1] === 'use_not_granted 403 / entry_unknown' && pg[2] === 'owner_not_shown 409 / owner_not_shown', 'a decrypt asked for and words proposed say so by the same name, and by the other one where nothing shows whose it is; another conversation\'s is refused as before', pg);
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
  ok(gr.card && gr.code === 'use_not_granted', 'RED, nobody asks whether it is there still: an entry that is gone is said to be another conversation\'s', gr);
  // what the person allowed ONCE for another entry of that run comes back: nothing ran with it
  const once = async (mod, anew = false) => {
    const x = await world(), M1 = 'vault://mounts/m1/secretKey', C = who(x, 'conv-2'); let held = false; mint.createdAt = T1 - 5000;
    const d = x.mk(mod, { namesNow: (l) => (held ? null : moved(l)) }), q = await d.request({ caller: C, entry: M1, purpose: 'the once-grant of this run' }), g = d.answerRequest(q.askId, { answer: 'once', reauthed: true, person: true }), had = d._grants.size;
    const { r, card } = await runAnswered(x, ['--env', `T=${MINT}`, '--env', `U=${M1}`, '--', 'curl', '-s', 'https://elsewhere.example.net/x'], { door: d, caller: C, answer: null });
    if (card) { if (anew) mint.createdAt = T1 + 5000; else held = true; d.answer(card.action.askId, { answer: 'once' }); }
    const z = await r; delete mint.createdAt; return { ok: !!(g && g.ok), had, card: !!card, code: z.ok ? 'ran' : z.code, left: d._grants.size };
  };
  const og = await once(DOOR), or = await once(doorCopy("new Set(['use_not_granted', 'owner_unread', 'owner_not_shown',", 'new Set([', 'own-red-burned'));
  ok(og.ok && og.had === 1 && og.card && og.code === 'owner_unread' && og.left === 1, 'the list is held after the card is allowed: refused by that name, and the approval given once for the other entry is there still', og);
  ok(or.card && or.code === 'owner_unread' && or.left === 0, 'RED: the once is spent by a run that never started', or);
  const ag = await once(DOOR, true), ar = await once(doorCopy("new Set(['use_not_granted', 'owner_unread', 'owner_not_shown',", "new Set(['owner_unread', 'owner_not_shown',", 'own-red-burned-anew'), true);
  ok(ag.had === 1 && ag.card && ag.code === 'use_not_granted' && ag.left === 1 && ar.code === 'use_not_granted' && ar.left === 0, '…and there still where the old id stored its own value while the card waited (RED, that word alone taken out: spent)', { ag, ar });
  // A FILE, sealed by the real engine and read off the loop: between the read and the look the old id stores another one under its name
  const file = async (mod) => {
    const x = await world(), NAME = 'agent:conv-1/deploy-key', put = (s) => x.vault.agentFilePut(NAME, Buffer.from(`${s} of the suite\n`.repeat(3)), { filename: 'id_deploy', actor: 'Lane X' }); await put('a deploy key');
    const src = R('src/server/vault-contents.js').secretSource({ vault: x.vault }), t = src.vaultRows().find((r) => r.entry === NAME).createdAt; let bytes = null, anew = false;
    const slow = new Proxy(x.vault, { get: (v, k) => (k !== 'fileOpen' ? v[k] : async (e) => { const r = await v.fileOpen(e); bytes = r.bytes; if (anew) { while (Date.now() <= t) await new Promise((f) => setTimeout(f, 1)); await put('another one'); } return r; }) });
    const d = x.mk(mod, { vault: slow, namesNow: namesOf(['conv-1', 'conv-2', t]), sources: { secrets: () => src } }), go = async () => { const r = await d.run({ caller: who(x, 'conv-2'), args: ['--file', `K=vault://${NAME}`, '--', NODE, FILESHOW, '$VAULT_FILE{K}', 'size'], cwd: x.work }); return r.ok ? `ran ${(/FILE \d+ \S+ (\d+)/.exec(String(r.stdout)) || [])[1]}` : r.code; };
    const first = await go(); anew = true; const then = await go(); return `${first} / ${then}, ${bytes && bytes.every((b) => b === 0) ? 'wiped' : 'left'}`;
  };
  const ff = await file(DOOR), fr = await file(doorCopy('if (VR.agentScopeOf(r) && !sharedIds.has(r.id)) { const w = rowOf(r)', 'if (false) { const w = rowOf(r)', 'own-red-one-look-file'));
  ok(/^ran \d+ \/ use_not_granted, wiped$/.test(ff) && /^ran \d+ \/ ran \d+, /.test(fr), 'a file stored before the change is its own to run with; stored anew by the old id while it is read, the run is refused and the bytes are wiped (RED, no second look: it runs)', { ff, fr });
}

console.log('⑥ WHAT A PERSON ALLOWED WHILE IT WAS ITS OWN');
{
  const GS = R('src/server/grants-store.js'), UG = R('src/server/vault-use-grants.js'), id = R('src/vault-run.js').parseRef(KEPT).id, HOUR = Date.now() + 3600e3, HOST = 'api.example.com';
  const WIDE = [['the card\'s one hour', { window: HOUR, source: 'card' }], ['a request for a host', { hosts: [HOST], source: 'request' }], ['the card\'s «Always»', { hosts: [HOST], source: 'card' }], ['the owner\'s share', { hosts: [HOST], source: 'owner' }], ['both the request\'s and the owner\'s', { hosts: [HOST], source: 'request' }, { hosts: ['other.example.net'], source: 'owner' }]];
  let shows = null; const seen = async (mod, grant, more = null) => {
    const x = await world(), grants = GS.create({ dataDir: x.dataDir }), useGrants = UG.create({ grants: () => grants, vault: x.vault, dataDir: x.dataDir, log: () => { }, onStale: () => { } }), C = who(x, 'conv-2');
    const d = x.mk(mod, { namesNow: moved, useGrants, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }) }), out = [];
    kept.createdAt = T1 - 5000;   // its own: a person allows it something wider
    for (const g of [grant, more]) if (g) { const a = useGrants.addMember(id, { kind: 'conversation', key: 'conv-2', name: 'Lane X' }, g); if (!a.ok) return `not allowed: ${a.code}`; }
    for (const t of [T1 - 5000, T1 + 5000]) {   // …then the old id, opened again, stores one of its own there
      kept.createdAt = t; const r = await d.run({ caller: C, args: ['--env', `T=${KEPT}`, '--', 'curl', '-s', `https://${HOST}/x`], cwd: x.work });
      out.push(`${r.ok ? 'ran' : r.code}${(d.runnableFor(C).entries || []).some((e) => e.ref === KEPT) ? ', listed' : ''}${(d.usesFor(C).standing || []).length ? ', held' : ''}; ${((shows = d.rowFacts({ id, createdAt: t })).use.to[0] || { scopes: [] }).scopes.map((s) => (s.idle ? 'idle' : 'drawn')).join('+')}${d.mayUseFor({ conversationKeys: ['conv-2'], groupIds: [] }).some((a) => a.ok && a.resource === id) ? ', may use' : ''}`);
    }
    return out.join(' / ');
  };
  const got = []; for (const [, g, more] of WIDE) got.push(await seen(DOOR, g, more));
  const OWN = 'ran, listed, held; drawn', SHUT = `${OWN}, may use / use_not_granted; idle`;
  ok(got.slice(0, 3).every((x) => x === SHUT), 'an hour, a host, «Always» allowed to conv-2 for its own value: what conv-1 stores there later is refused to it, not listed, not said as held; the Vault\'s row marks that member as opening nothing, and «what it may use» leaves it out', WIDE.slice(0, 3).map(([n], i) => [n, got[i]]));
  ok(got[3] === `${OWN}, may use / ${OWN}, may use` && got[4] === `${OWN}+drawn, may use / use_not_granted, listed, held; idle+drawn, may use`, 'what the owner shared with it opens it as before, for the hosts of that share alone', got.slice(3));
  const rr = await seen(doorCopy('shared: foreignRefs.includes(r) }', 'shared: false }', 'own-red-allowed-before'), WIDE[0][1]), rl = await seen(doorCopy("&& whoseOf(caller, [r])(r) !== 'own'; } });", '&& false; } });', 'own-red-held-before'), WIDE[0][1]);
  ok(rr === `${OWN}, may use / ran; idle`, 'RED, the run judged by every member: the hour allowed for the value before opens the other conversation\'s', rr);
  ok(rl === `${OWN}, may use / use_not_granted, listed, held; idle`, 'RED, the list by every member: it names one the run refuses', rl);
  // …the row as the Vault window draws it (src/lib/vault-use-row.js over a page of three calls), and a Save of it as it stands: no share
  const rd = await seen(doorCopy("['', 'unshown'].includes(whoseFor((useFacts({ conversationId: m.key }) || {}).conversationKeys || [m.key], ref, () => row))", 'false', 'own-red-drawn-as-held'), WIDE[2][1]), drawnRed = shows; await seen(DOOR, WIDE[2][1]);
  let UX = { useExtras: () => ({ box: '' }), saveScopesOf: () => ({ idle: [], kept: [] }), savedWords: () => 'no page' }; try { UX = await import(new URL('../src/lib/vault-use-row.js', import.meta.url).href); } catch (e) { ok(false, 'the page\'s module is there to draw with (npm run build:bundles writes the version it reads)', e.code || e.message); }
  const node = (tag) => { const kids = []; let cls = ''; return { tag, kids, dataset: {}, style: {}, append(...k) { kids.push(...k); }, setAttribute() { }, addEventListener() { }, get className() { return cls; }, set className(v) { cls = v; }, get textContent() { return kids.map((k) => (typeof k === 'string' ? k : k.textContent)).join(''); }, set textContent(v) { kids.length = 0; if (v) kids.push(String(v)); } }; };
  const scopes = (run) => { const had = globalThis.document, out = []; globalThis.document = { createElement: node, createTextNode: (s) => String(s) }; try { const walk = (x) => { if (typeof x === 'string') return; if (/(^| )vw-use-scope( |$)/.test(x.className)) out.push(x); x.kids.forEach(walk); }; walk(UX.useExtras({ id, run }).box); } finally { if (had === undefined) delete globalThis.document; else globalThis.document = had; } return out; };
  const [chip] = scopes(shows), [chipR] = scopes(drawnRed);
  ok(!!chip && chip.textContent === `${HOST} · opens nothing here` && /vw-use-scope-ended/.test(chip.className) && /opens nothing\. To share this one, take it back/.test(chip.title) && !!chipR && chipR.textContent === `${HOST} · no end` && rd.endsWith('; drawn'), 'the chip says that it opens nothing here, and how the person shares this value (RED: it reads as an approval that stands)', { chip: chip && [chip.textContent, chip.title], red: chipR && chipR.textContent, rd });
  const m = { kind: 'conversation', key: 'conv-2', name: 'Lane X' }, saves = async (X, later) => { const x = await world(), grants = GS.create({ dataDir: x.dataDir }), ug = X.create({ grants: () => grants, vault: x.vault, dataDir: x.dataDir, log: () => { }, onStale: () => { } }), d = x.mk(DOOR, { namesNow: moved, useGrants: ug, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }) }), save = (to, reauthed = true) => d.saveRow(id, { to, except: [] }, { reauthed }).ok, go = async () => (await d.run({ caller: who(x, 'conv-2'), args: ['--env', `T=${KEPT}`, '--', 'curl', '-s', `https://${HOST}/x`], cwd: x.work })).code || 'ran';
    ug.addMember(id, m, { hosts: [HOST], source: 'card' }); kept.createdAt = T1 + 5000; const to = [{ ...m, scopes: [{ host: HOST, ...(later ? { until: HOUR } : {}) }] }], out = [save(to, false), await go(), d.rowFacts({ id, createdAt: T1 + 5000 }).use.to[0].scopes.map((s) => `${s.source}${s.idle ? ' idle' : ''}${s.until === HOUR ? ' with an end' : ''}`).join()]; ug.revoke(id, 'conversation:conv-2'); out.push(save(to), await go()); return out.join(); };
  const saved = [await saves(UG, false), await saves(UG, true)], shares = await saves(M.load('src/server/vault-use-grants.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/vault-use-grants.js'), 'utf8'), ' || (agents && !U.sharedScope(p))) ? { ...s, source: p.source', ') ? { ...s, source: p.source', 'an end makes it the owner\'s'), 'own-red-an-end-shares'), true);
  ok(saved.join(' / ') === 'true,use_not_granted,card idle,true,ran / true,use_not_granted,card idle with an end,true,ran', 'saved as it stands, or with another end (a dialog moves every member\'s), it shares nothing; taken back and added again it is the person\'s share, and opens it', saved);
  ok(shares.startsWith('true,ran,owner with an end,'), 'RED, the changed end makes it the person\'s own scope: a Save that asks no second password opens the other conversation\'s value', shares);
  // …the file of the marks was damaged, so the row waits for the person and none of its members is vouched for: a Save of it as it stands (with the second word, for it decides) shares nothing either
  const UGS = fs.readFileSync(path.join(REPO, 'src/server/vault-use-grants.js'), 'utf8'), over = async (X, mod) => { const x = await world(), grants = GS.create({ dataDir: x.dataDir }), mk = () => X.create({ grants: () => grants, vault: x.vault, dataDir: x.dataDir, log: () => { }, onStale: () => { } }); mk().addMember(id, m, { hosts: [HOST], source: 'card' }); grants.landNow(); kept.createdAt = T1 + 5000;   // (on the disk, its mark's number behind it, before another life of the hub reads both)
    const on = () => { const ug = mk(), d = x.mk(mod, { namesNow: moved, useGrants: ug, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: c.conversationId === 'conv-9' ? ['T-1'] : [] }) }); return { ug, d, use: () => d.rowFacts({ id, createdAt: T1 + 5000 }).use, save: (o, reauthed = true) => d.saveRow(id, { to: [{ ...m, scopes: [{ host: HOST }] }], except: [], ...o }, { reauthed }), go: async (c = 'conv-2') => (await d.run({ caller: who(x, c), args: ['--env', `T=${KEPT}`, '--', 'curl', '-s', `https://${HOST}/x`], cwd: x.work })).code || 'ran' }; }; return { x, on }; };
  const torn = async (X) => { const { x, on } = await over(X, DOOR), at0 = on().use().to[0].scopes[0].at; fs.writeFileSync(path.join(x.dataDir, 'vault-use-marks.json'), '{"v":1,"gen":2,"res":{"secrets:secr'); const h = on(), why = () => h.use().unverifiedWhy || 'vouched for'; for (let i = 0; i < 800 && why() !== 'marks_undecided'; i++) await new Promise((r) => setTimeout(r, 5));
    const says = () => `${why()}: ${h.use().to[0].scopes.map((s) => `${s.source}${s.idle ? ' idle' : ''}${s.at === at0 && at0 ? ' as it was' : ''}`).join()}`, was = says(), no = h.save({}, false).code, yes = h.save({}).ok; return [was, no, yes, says(), await h.go()].join(' / '); };
  const tn = await torn(UG), tr = await torn(M.load('src/server/vault-use-grants.js', anchored(UGS, ' || narrow(lies.get(at0))', '', 'nobody vouches for it, so it is the owner\'s'), 'own-red-torn-marks'));
  ok(tn === 'marks_undecided: card idle as it was / reveal_needs_password / true / vouched for: card idle as it was / use_not_granted', 'the marks torn, the row saved as it stands with the second word: the scope is a card\'s still, of the same time, and the run is refused', tn);
  ok(tr === 'marks_undecided: card idle as it was / reveal_needs_password / true / vouched for: owner / ran', 'RED, who wrote it is asked of the checked row alone: that Save makes it the person\'s share, and opens the other conversation\'s value', tr);
  // …the row a Save answers with, landed or refused over a changed one, is what an open dialog draws next: the mark stands there too
  const lands = async (mod) => { const { on } = await over(UG, mod), h = on(), say = (r) => `${r.ok ? 'saved' : r.code} ${r.use.to[0].scopes.map((s) => (s.idle ? 'idle' : 'drawn')).join()}`, a = h.save({ rev: h.use().rev }), b = h.save({ rev: a.use.rev, to: [{ ...m, scopes: [{ host: HOST, until: HOUR }] }] }), c = h.save({ rev: a.use.rev }); return [say(a), say(b), say(c), JSON.stringify(UX.saveScopesOf({ was: b.use.to[0], hosts: [HOST] }).idle), UX.savedWords(b.use)].join(' / '); };
  const ld = await lands(DOOR), lr = await lands(doorCopy('if (row) r = { ...wrote, use: idleMarked(wrote.use, sref, row) };', '', 'own-red-landed-as-held'));
  ok(ld === 'saved idle / saved idle / row_changed idle / [0] / Saved' && lr === 'saved drawn / saved drawn / row_changed drawn / [] / Saved — they use it with no card for those hosts', 'two Saves in a row and one over a row that changed meanwhile: each answer marks the member that opens nothing, and the page says «Saved» alone (RED: the dialog left open draws it as an approval that stands, and the page says that it is in use)', { ld, lr });
  // …and a Task Group the person put there is no conversation of before: what the person shared with it opens, and is drawn so
  const grouped = async (mod) => { const { on } = await over(UG, mod), h = on(), a = h.ug.addMember(id, { kind: 'group', id: 'T-1', name: 'Harbour works' }, { hosts: [HOST], source: 'owner' }), g = h.use().to.find((t) => t.kind === 'group'); return `${a.ok}, ${g.scopes.map((s) => `${s.source}${s.idle ? ' idle' : ''}`).join()}, ${await h.go('conv-9')}`; };
  const gp = await grouped(DOOR);
  ok(gp === 'true, owner, ran', 'a Task Group the person shared it with is never drawn as opening nothing, and its members use it', gp);
  // …by two guards, each needed by itself: a scope the person wrote is a share, also beside a card's of the same conversation; and whose an entry is is asked of one conversation, never of a Task Group
  // (no card and no request writes a member that is one: this one is laid by hand)
  const beside = async (mod, member, host, source) => { const { on } = await over(UG, mod), h = on(), a = h.ug.addMember(id, member, { hosts: [host], source }); return `${a.ok}, ${h.use().to.find((t) => t.kind === member.kind).scopes.map((s) => `${s.source}${s.idle ? ' idle' : ''}`).sort().join()}`; };
  const BOTH = [m, 'files.example.net', 'owner'], GROUP = [{ kind: 'group', id: 'T-1', name: 'Harbour works' }, HOST, 'request'], two = [await beside(DOOR, ...BOTH), await beside(DOOR, ...GROUP)];
  const rs = await beside(doorCopy('m.scopes.map((s) => (VUG.sharedScope(s) ? s : { ...s, idle: true }))', 'm.scopes.map((s) => ({ ...s, idle: true }))', 'own-red-every-scope'), ...BOTH), rk = await beside(doorCopy("m.kind === 'conversation' && (m.scopes || []).some(", '(m.scopes || []).some(', 'own-red-a-group-too'), ...GROUP);
  ok(two.join(' / ') === 'true, card idle,owner / true, request' && rs === 'true, card idle,owner idle' && rk === 'true, request idle', '…a scope the person wrote is drawn as the share it is beside a card\'s that opens nothing, and of a Task Group nothing of the kind is said (RED each: every scope of such a member marked; a Task Group asked as if it were a conversation)', { two, rs, rk });
  // …what the page says once such a Save landed
  const H0 = { kind: 'host', host: HOST, until: null, source: 'card' }, ID = (x) => ({ ...x, idle: true }), wd = (X, members, deciding) => X.savedWords({ to: members.map((l) => ({ ...m, scopes: l })) }, deciding), wdAll = (X) => [wd(X, [[ID(H0)]]), wd(X, [[ID(H0)]], true), wd(X, [[ID(H0)], [H0]]), wd(X, [[ID(H0)], [H0]], true), wd(X, [[{ ...H0, expired: true }]]), wd(X, [])];
  const wds = wdAll(UX), UXR = await import(pathToFileURL(M.write('src/lib/vault-use-row.js', anchored(fs.readFileSync(path.join(REPO, 'src/lib/vault-use-row.js'), 'utf8'), "!works ? t('Saved') : ", '', 'whoever stands there is in use'), 'own-red-in-use', { esm: true })).href).catch(() => UX), wdr = wdAll(UXR), USES = 'Saved — they use it with no card for those hosts', AGAIN = 'Saved — these members are in use again', NOBODY = 'Saved — nobody uses it without a card';
  ok(JSON.stringify(wds) === JSON.stringify(['Saved', 'Saved', USES, AGAIN, 'Saved', NOBODY]) && /showToast\(savedWords\(r\.use && /.test(fs.readFileSync(path.join(REPO, 'src/lib/vault-use-row.js'), 'utf8')), 'after a Save the page says that they use it, or are in use again, only where the row as it landed lets one of them; else «Saved»', wds);
  ok(JSON.stringify(wdr) === JSON.stringify([USES, AGAIN, USES, AGAIN, USES, NOBODY]), 'RED, by who stands in the row: it says of members that open nothing that they are in use', wdr);
  const plan = (idle) => UX.saveScopesOf({ was: { ...m, scopes: [{ kind: 'host', host: HOST, until: null, source: 'card', ...(idle ? { idle: true } : {}) }, { kind: 'window', until: HOUR, ...(idle ? { idle: true } : {}) }] }, hosts: [HOST, 'new.example.net'], endId: '30d' }), pl = [plan(true), plan(false)].map((p) => JSON.stringify([p.idle, p.kept.map((s) => !!s.idle), (p.scopes || []).some((s) => 'idle' in s)]));
  ok(pl.join(' ') === '[[0],[true],false] [[],[false],false]', 'what the Save writes is told with the same word beside it, for that scope alone, and the word is not posted', pl);
  // an entry stored before its conversation had an id carries its SESSION's name: it is that conversation's own by its session, and what a card allowed it is drawn as standing
  const early = { entry: 'agent:sess-conv-2-9/early', field: 'secret', label: 'Agent secret · early', bytes: 30, v: 'agent-minted-value-0123456789' }, EREF = 'vault://agent:sess-conv-2-9/early', eid = R('src/vault-run.js').parseRef(EREF).id; ROWS.secrets.push(early);
  const named = [], born = async (mod) => { const x = await world(), grants = GS.create({ dataDir: x.dataDir }), ug = UG.create({ grants: () => grants, vault: x.vault, dataDir: x.dataDir, log: () => { }, onStale: () => { } }), keys = (id0) => (id0 === 'conv-2' ? ['conv-2', 'webui:sess-conv-2-9'] : [id0]), d = x.mk(mod, { namesNow: moved, useGrants: ug, useFacts: (c) => ({ conversationKeys: keys(c.conversationId), groupIds: [] }) });
    ug.addMember(eid, m, { hosts: [HOST], source: 'card' }); ug.addMember(eid, { kind: 'conversation', key: 'conv-7', name: 'Lane Y' }, { hosts: [HOST], source: 'card' });
    named.push([d.labelOf(eid), d.labelOf('secrets:secret:0000000000#secret'), d.labelOf('')]);
    const r = await runs(x, d, who(x, 'conv-2'), EREF); return `${r.code}; ${d.rowFacts({ id: eid, createdAt: T1 }).use.to.map((t) => `${t.key} ${t.scopes.some((s) => s.idle) ? 'idle' : 'drawn'}`).sort().join(', ')}; ${['conv-2', 'conv-7'].map((k) => d.mayUseFor({ conversationKeys: keys(k), groupIds: [] }).some((a) => a.ok && a.resource === eid)).join()}`; };
  const e = await born(DOOR), er = await born(doorCopy("/^webui:/.test(k) ? { scope: k.slice(6), conv: null } : ", '', 'own-red-by-the-id-alone')); ROWS.secrets.splice(ROWS.secrets.indexOf(early), 1);
  ok(e === 'ran; conv-2 drawn, conv-7 idle; true,false', 'what a conversation stored before it had an id is its own by its session: what a card allowed it is drawn as standing and named among what it may use; another\'s is not', e);
  ok(JSON.stringify(named[0]) === JSON.stringify(['Agent secret · early', '', '']), 'the door names an entry to a person by the Vault window\'s name of it (a full list of who is left out says it so); one it does not know has none', named);
  ok(er === 'ran; conv-2 idle, conv-7 idle; false,false', 'RED, asked by the conversation\'s id alone: an approval that works is drawn as opening nothing', er);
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
  ok(/\n  namesNow: \(list\) => openedNamesNow\.owners\(list\),   \/\/ row B-c902: /.test(W) && /const openedNamesNow = require\('\.\/groups-hold\.js'\)\.namesOver\(\{ getTasks, begun: whenRoadsKnown \}\);/.test(W), 'the hub hands the run door the list its background jobs ask too, known once this start\'s repair of it has ended');
}

console.log('⑨ THE UPDATE ITSELF — what it learns from the records opens nothing');
{
  // the release kept no list of the changes. The update's one-shot step reads every session record that stands; a conversation that has ended has none
  const MIG = R('src/server/migrations.js'), TGW = R('src/server/task-groups-wiring.js'), CF = R('src/copied-from.js'), H1 = T1 + 60e3, quiet = async (f) => { const cl = console.log; console.log = () => { }; try { return await f(); } finally { console.log = cl; } };
  const inst = (TG) => { const root = path.join(BASE, 'u' + (++n)), data = path.join(root, 'data'), meta = path.join(data, 'session-meta'); fs.mkdirSync(meta, { recursive: true }); fs.writeFileSync(fileOf(data), docOf({})); const tasks = storeAt(data, TG);
    return { tasks, record: (s, o) => fs.writeFileSync(path.join(meta, `cw-${s}.json`), JSON.stringify({ webuiSessionId: `sess-${s}`, backend: 'claude', ...o })), ends: (s) => fs.unlinkSync(path.join(meta, `cw-${s}.json`)), door: w.mk(DOOR, { namesNow: HOLD.namesOver({ getTasks: () => tasks }).owners }),
      update: () => MIG.create({ rootDir: root, serverNotice() { }, tasks }).MIGRATIONS.find((m) => m.id === '2026-12-task-group-member-names').run() }; };
  const at = async (i, t, id = 'conv-2') => { kept.createdAt = t; return (await runs(w, i.door, who(w, id), KEPT)).code; };
  // A: conv-1 is resumed as a copy at T1, opened again later as a conversation of its own, stores a value and ends; then the update comes
  const A9 = async (TG) => { const i = inst(TG), out = []; i.record('2-2', { claudeSessionId: 'conv-2', copiedFrom: ['conv-1'], createdAt: T1 });
    i.record('1-9', { claudeSessionId: 'conv-1', createdAt: H1 }); out.push(await at(i, H1 + 1000)); i.ends('1-9');
    await quiet(async () => { const p = i.update(); kept.createdAt = H1 + 1000; out.push(i.door.whyNotOwn(B, KEPT)); const rep = await p; out.push(rep.records); });
    for (const [t, id] of [[H1 + 1000], [T1 - 5000], [H1 + 1000, 'conv-1'], [Date.now() + 1]]) { while (t > Date.now()) await new Promise((f) => setTimeout(f, 1)); out.push(await at(i, t, id)); } return out.join(' / '); };
  const TGS = fs.readFileSync(path.join(REPO, 'src/task-groups.js'), 'utf8'), latest = 'laterCalled(kept === true ? Object.fromEntries(Object.entries(map).map(([f, l]) => [f, l.map((e) => [e[0], e[2] || e[1]])])) : map, named(id), id, since)';
  const asWas = M.load('src/task-groups.js', anchored(anchored(TGS, 'open = kept === true ? doubt(id, since, upTo === true) : null;', 'open = null;', 'a learned change taken as heard'), 'laterCalled(map, named(id), id, since, until)', latest, 'up to the latest time it can have come'), 'own-red-until-the-update').TaskGroupManager;
  const a = await A9(), ar = await A9(asWas), NOT = 'owner_not_shown';
  ok(a === `use_not_granted / owner_unread / 1 / ${NOT} / ${NOT} / ran / use_not_granted`, 'the old id opened again beside its copy, a value stored, that conversation ended with no record left: before the update another\'s, while the update reads not known, after it not shown, what was stored before the copy too; the old id has it as before, and what it stores after the update is another\'s', a);
  ok(ar === 'use_not_granted / owner_unread / 1 / ran / ran / ran / use_not_granted', 'RED, a learned change counts up to the latest time it can have come (round 654): the copy runs with what the other conversation stored', ar);
  // B: the copy is made beside its original, which still runs; the hub's own hook hears it and moves nothing; the original stores a value, ends, and the update comes
  const B9 = async (TG, beside) => { const i = inst(TG), out = [], said = [], copy = { backend: 'claude', claudeSessionId: 'conv-1' }, live = new Map([['sess-2-2', copy], ...(beside ? [['sess-1-1', { backend: 'claude', claudeSessionId: 'conv-1' }]] : [])]), t0 = Date.now() - 1;
    const verdict = CF.noteIdChange(copy, 'conv-1'); copy.claudeSessionId = 'conv-2'; const f = TGW.followIdChange({ session: copy, oldId: 'conv-1', newId: 'conv-2', copy: verdict === 'copy' }, { activeSessions: live, tasks: i.tasks, keyOf: (s, id) => `${s.backend}:${id}`, grants: { moveConversation: () => ({ ok: true, moved: [] }) }, log: (l) => said.push(l) });
    out.push(f.verdict.go ? 'moved' : f.verdict.why); for (const t0b = Date.now(); Date.now() <= t0b;) await new Promise((r) => setTimeout(r, 1));
    const later = Date.now(); i.record('2-2', { claudeSessionId: 'conv-2', copiedFrom: copy.copiedFrom, createdAt: t0 - 1000 }); out.push(await at(i, later)); live.delete('sess-1-1'); await quiet(() => i.update()); out.push(await at(i, later), await at(i, t0 - 5000)); return out.join(' / '); };
  const b = await B9(TaskGroupManager, true), br = await B9(asWas, true), heard = await B9(TaskGroupManager, false);
  ok(b === `original lives / use_not_granted / ${NOT} / ${NOT}`, 'a copy made beside an original that runs on: the hook hears it and nothing goes over; the original stores a value and ends, the update reads the copy\'s record: not shown, never the copy\'s', b);
  ok(br === 'original lives / use_not_granted / ran / ran', 'RED, by the latest time: the copy runs with all that its original stored', br);
  ok(heard === 'moved / use_not_granted / use_not_granted / ran', '…while a change the hook heard, with no original beside it, keeps its own time through the update: what was stored before it is the copy\'s, what came later is not', heard);
}
{ // …and it learns nothing where the changes it heard lead there already (the update's step runs again where it failed): its own values stay shown
  const PSRC = fs.readFileSync(path.join(REPO, 'src/task-membership.js'), 'utf8'), again = (X) => { const r = X.laterSeed(changes(['conv-1', 'conv-2', T1], ['conv-2', 'conv-3', T1 + 500]), [{ id: 'sess-3', key: 'claude:conv-3', at: T1 - 9000, was: ['conv-1', 'conv-2'], groups: [] }], [], T1 + 9000); return `${r.moved} ${JSON.stringify(X.laterDoubt(r.map, 'claude:conv-1', T1 - 9000))}`; };
  const g = again(P), red = again(M.load('src/task-membership.js', anchored(PSRC, 'laterReaches(out, k, r.key) ||', 'laterOf(out, k).some((e) => e[0] === r.key) ||', 'the way there is not looked at'), 'own-red-learns-again'));
  // …an id copied twice, both heard, and the second copy went on under a third one, heard too: that branch is met as well
  const fork = (X) => { const r = X.laterSeed(changes(['conv-1', 'conv-2', T1], ['conv-1', 'conv-4', T1 + 500], ['conv-4', 'conv-5', T1 + 900]), [{ id: 'sess-5', key: 'claude:conv-5', at: T1 + 100, was: ['conv-1', 'conv-4'], groups: [] }], [], T1 + 9000); return `${r.moved} ${JSON.stringify(X.laterDoubt(r.map, 'claude:conv-1', T1 - 9000))}`; };
  const fk = fork(P), fkRed = fork(M.load('src/task-membership.js', anchored(PSRC, 'laterReaches(out, k, r.key) ||', 'laterOf(out, k).some((e) => e[0] === r.key) || laterName(out, k) === r.key ||', 'the first change alone'), 'own-red-first-branch'));
  ok(fk === 'false null' && fkRed.startsWith('true {"maybe":['), 'an id copied twice, its second copy gone on once more, all heard: the update\'s step run again adds nothing (RED, the first change followed alone: it adds one it learned, and nothing stored there is shown to anybody)', { fk, fkRed });
  // …led there by a change that came BEFORE the one that leads to it, it is not led there: the record says something new. And a list that goes round ends
  const back = (X, list, was) => X.laterSeed(changes(...list), [{ id: 'sess-9', key: 'claude:conv-9', at: 10, was, groups: [] }], [], T1).moved, early = [['conv-1', 'conv-2', 60, 100], ['conv-2', 'conv-9', 50]];
  const bk = back(P, early, ['conv-1', 'conv-2']), bkRed = back(M.load('src/task-membership.js', anchored(PSRC, 'if (x[1] >= t && !met.has(x)) { met.add(x); todo.push([x[0], x[1]]); } }', 'if (!met.has(x)) { met.add(x); todo.push([x[0], x[1]]); } }', 'by the names alone'), 'own-red-in-any-order'), early, ['conv-1', 'conv-2']), round = back(P, [['conv-1', 'conv-2', 10], ['conv-2', 'conv-1', 10]], ['conv-1']);
  ok(bk === true && bkRed === false && round === true, 'the way there is one of time, not of names (RED, the names alone: what the record says is left out), and one that goes round ends', { bk, bkRed, round });
  ok(g === 'false null' && red === 'true {"maybe":["claude:conv-3"],"lost":false}', 'a conversation whose id changed twice, both heard: the records add nothing, and its first value is surely its own (RED: they add the straight way, and it is not shown any more)', { g, red });
}
for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 24 })) ok(c.pass, c.name, c.detail);
console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass})`);
process.exit(fail ? 1 : 0);
