#!/usr/bin/env node
// test-agy-aside.mjs — FAST (in-process over scratch folders; the index child is the hub's own, no program): AN ANTIGRAVITY ACCOUNT IS REMOVED, AND ITS CONVERSATIONS STAY READABLE (src/agy-aside.js, src/agy-discover.js, src/accounts.js; row B-333c).
// Antigravity keeps an account's conversations in the account's own folder, beside its sign-in, and the removal wipes that folder.
//   ① before: how many the list has of that account, and none of a helper's
//   ② removed: the folder is gone with its sign-in, what belongs to the conversations stands aside, and nothing else does
//   ③ the list has them still, to be read and not gone on with; nobody holds them for a resume; the history and the record are read there; the deletion takes them from there
//   ④ what cannot be moved: the folder stays, but for its sign-in, the answer says so, and the next removal tries it again; one that broke off anywhere is finished, and nothing is laid over; the same account removed twice; a link on the way
//   ⑤ a conversation deleted with its files is no row of the list, though the program's own index still names it; its file stands again: it is
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { agyTalk } from './lib/agy-talk.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), at = (rel) => path.join(REPO, rel), { ok, report } = checker(), J = JSON.stringify, DIR = scratchDir('agy-aside'), HOME = path.join(DIR, 'home'), DATA = path.join(DIR, 'data');
fs.mkdirSync(HOME, { recursive: true }); fs.mkdirSync(DATA, { recursive: true }); process.env.HOME = HOME;
const { DatabaseSync } = require('node:sqlite'), AS = require(at('src/agy-store.js')), D = require(at('src/agy-discover.js')), BF = require(at('src/agy-backfill.js')), AGY = require(at('src/harnesses/antigravity.js')), PF = require(at('src/program-files.js')), { AccountManager } = require(at('src/accounts.js')), MC = mutantCopies('agy-aside', REPO);
const CLI = '.gemini/antigravity-cli', ID = (n) => `0000000${n}-2222-4333-8444-555555555555`, [X, Y, SUB] = [1, 2, 3].map(ID), TALK = agyTalk(5, 6, { conv: X }), quiet = async (fn) => { const w = console.warn, l = console.log; console.warn = console.log = () => { }; try { return await fn(); } finally { console.warn = w; console.log = l; } };
/** an account as agy leaves it: two conversations, one with a helper, their index, and beside them its sign-in and a file that is none of theirs */
function filled(am, name, a = am.createHomeSubscription('antigravity', { name })) {
  const root = path.join(a.dir, CLI), put = (rel, text) => { const f = path.join(root, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
  fs.writeFileSync(path.join(a.dir, AGY.TOKEN_REL), 'LOGIN', { mode: 0o600 }); am.finalizeHomeSubscription(a.id);
  for (const id of [X, Y, SUB]) put(AS.storePaths(id).db, `db of ${id}`); put(AS.storePaths(X).transcript, TALK.steps.map((s) => `${J(s)}\n`).join('')); put(`${AS.storePaths(X).subagents}/${SUB}.json`, '{}'); put(AS.storePaths(Y).transcript, `${J({ step_index: 0, type: 'USER_INPUT', status: 'DONE', content: 'hello', created_at: '2027-01-01T00:00:00Z' })}\n`); put('settings.json', '{}');
  const db = new DatabaseSync(path.join(root, AS.SUMMARIES)); db.exec("CREATE TABLE conversation_summaries (conversation_id text PRIMARY KEY, title text NOT NULL DEFAULT '', last_modified_time datetime NOT NULL, workspace_uris text NOT NULL, parent_conversation_id text NOT NULL DEFAULT '', nesting_depth integer NOT NULL DEFAULT 0)");
  for (const [id, title, depth] of [[X, 'The long one', 0], [Y, 'The short one', 0], [SUB, 'A helper', 1], [ID(5), 'A deeper helper', 2]]) db.prepare('INSERT INTO conversation_summaries VALUES (?, ?, ?, ?, ?, ?)').run(id, title, '2027-01-01 10:00:00.000000000+00:00', J(['file:///srv/w']), ['', X, SUB][depth], depth); db.close(); return { ...a, root };
}
const list = async (data = DATA, now = Date.now() + 60_000 * ++list.n) => (await D.discover({ dataDir: data, harnessId: 'antigravity', now })).map((r) => [r.backendSessionId, r.name, r.status, r.accountId, r.ownCopy]); list.n = 0;
/** the places of a deletion, as the hub wires them */
const places = () => require(at('src/server/conversation-delete-wiring.js')).wire({ dataDir: DATA, buffersDir: path.join(DATA, 'session-buffers'), activeSessions: new Map(), of: {}, list: { whenRead: async () => { } }, told: () => { }, log: () => { } }).places;
const all = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }).filter((f) => fs.statSync(path.join(dir, f)).isFile()).map(String).sort() : null);

const am = new AccountManager({ dataDir: DATA }), a = filled(am, 'Work'), ASIDE = path.join(DATA, D.KEPT, a.id, CLI), theirs = all(a.root);
console.log('① BEFORE IT IS REMOVED');
const before = await list(), n = await AGY.store.countOf(a.id, { dataDir: DATA }), none = await AGY.store.countOf('agy-000000000000', { dataDir: DATA });
ok(before.length === 2 && before.every((r) => r[3] === a.id && !r[4]) && n === 2 && none === 0, 'the list has two conversations of it, and that many it says: a helper\'s is none. An account with no conversation has nought', { before, n, none });
fs.renameSync(path.join(a.root, AS.SUMMARIES), path.join(a.root, 'x')); fs.symlinkSync(AS.SUMMARIES, path.join(a.root, AS.SUMMARIES)); const unread = await AGY.store.countOf(a.id, { dataDir: DATA }); fs.rmSync(path.join(a.root, AS.SUMMARIES)); fs.renameSync(path.join(a.root, 'x'), path.join(a.root, AS.SUMMARIES));
ok(unread === null, 'its index cannot be read: not known, and not nought', unread);

console.log('② IT IS REMOVED');
await list(); const said = await quiet(() => am.remove(a.id));
ok(J(said) === '{}' && !fs.existsSync(a.dir) && J(all(ASIDE)) === J(theirs.filter((f) => /^(brain|conversations)\//.test(f) || f === AS.SUMMARIES)) && theirs.includes(path.basename(AGY.TOKEN_REL)) && theirs.includes('settings.json'), 'its folder is gone, its sign-in and its settings with it; its conversations stand aside as agy laid them, and nothing else does', { said, aside: all(ASIDE), theirs });
{
  const data = path.join(DIR, 'red'), C = MC.load('src/accounts.js', anchored(fs.readFileSync(at('src/accounts.js'), 'utf8'), "if (!st || typeof st.setAside !== 'function') return null;", 'return null;', 'nothing set aside'), 'nothing set aside'); fs.mkdirSync(data); const m = new C.AccountManager({ dataDir: data }), b = filled(m, 'Other'); await quiet(() => m.remove(b.id));
  ok(!fs.existsSync(b.dir) && (await D.holdersOf(X, data)).kept.length === 0, 'RED (nothing is set aside): they are nowhere any more', null);
}

console.log('③ WHAT IS LEFT OF THEM');
const after = await list(), held = await D.holdersOf(X, DATA);
ok(J(after.map((r) => [r[1], r[2], r[4]]).sort()) === J([['The long one', 'stopped', true], ['The short one', 'stopped', true]]) && after.every((r) => r[3] === undefined), 'the list has both, by their titles, as what can be read and not gone on with, and under no account', after);
ok(J(held) === J({ holders: [], unread: [], kept: [`kept:${a.id}`], keptUnread: false }), 'no account holds them, so no resume finds one; where they were set aside is said beside it', held);
const fill = await AGY.store.recordFill(X, { dataDir: DATA }), gone = await AGY.store.recordFill(ID(9), { dataDir: DATA });
ok(J(fill) === J({ by: 'agy', homes: [path.join(DATA, D.KEPT, a.id)], kept: true }) && J(gone) === J({ by: 'agy', homes: [] }), 'the record is made with its transcript there, and knows that nobody can go on with it; one that nobody ever had is nowhere', { fill, gone });
await BF.warmHistory(X, { dataDir: DATA }); const shown = new BF.AgySessionMessages({ backend: 'antigravity', backendSessionId: X, buffer: '' }, 'v-1').raw();
ok(shown.length > 20 && shown.some((r) => r.kind === 'user'), 'its history opens from there', shown.length);
{
  const b = am.createHomeSubscription('antigravity', { name: 'Again' }); fs.mkdirSync(path.join(b.dir, CLI, 'conversations'), { recursive: true }); fs.writeFileSync(path.join(b.dir, CLI, AS.storePaths(X).db), ''); const both = await D.holdersOf(X, DATA), f = await AGY.store.recordFill(X, { dataDir: DATA }); ok(J(both.holders) === J([b.id]) && !f.kept && J(f.homes) === J([b.dir]), 'an account that has it again is the one that holds it', { both, f }); fs.rmSync(path.join(b.dir, CLI, 'conversations'), { recursive: true });
}
const actOf = (x, more = {}) => ({ key: `antigravity:${x}`, program: 'antigravity', conv: x, ids: [x], windows: [], holders: {}, runs: {}, hosts: [], at: Date.now(), ...more }), said1 = (dir, t) => all(dir).filter((f) => fs.readFileSync(path.join(dir, f)).includes(t)), titles = async () => (await list()).map((r) => r[1]);
{
  const box = await PF.filesHere(AGY.store.ownFiles, [X], DATA), knew = said1(ASIDE, 'The long one'), went = await places()['own-lines'](actOf(X)), now = await titles();
  ok(!box.length && went.went > 0 && J(all(ASIDE).filter((f) => f.includes(X) || f.includes(SUB))) === '[]' && all(ASIDE).some((f) => f.includes(Y)) && J(now) === J(['The short one']) && knew.length > 0 && !said1(ASIDE, 'The long one').length && !said1(ASIDE, 'A helper').length && !said1(ASIDE, 'A deeper helper').length, 'a person deletes one of them: it is none of the program\'s files, about which the box asks, and goes with what VibeSpace kept, its helper with it, its title out of the index there; the other one stands', { box, went, now, knew, left: all(ASIDE) });
  const shut = path.join(DATA, D.KEPT), away = `${shut}-x`; fs.renameSync(shut, away); fs.symlinkSync(shut, shut); let no = null; try { no = await places()['own-lines'](actOf(Y)); } catch (e) { no = { threw: e.code }; } fs.rmSync(shut); fs.renameSync(away, shut); ok(!no.went && !no.none && (await titles()).length === 1, 'where they stand cannot be listed: that is not «none», and it is asked again', no);
  await places()['own-lines'](actOf(Y)); ok(!fs.existsSync(path.join(DATA, D.KEPT, a.id)) && !(await titles()).length, 'the last one goes, and the folder with it', { left: fs.readdirSync(path.join(DATA, D.KEPT)) });
}

console.log('④ WHAT CANNOT BE MOVED');
{
  const c = filled(am, 'Third'), where = path.join(DATA, D.KEPT, c.id); fs.writeFileSync(where, 'in the way'); const was = all(c.root), no = await quiet(() => am.remove(c.id)), token = path.basename(AGY.TOKEN_REL);
  ok(no.keptFolder && no.keptFolder.pools === 0 && no.keptFolder.codes.length === 1 && was.includes(token) && J(all(c.root)) === J(was.filter((f) => f !== token)) && am._state.keptSignIns.some((r) => r.id === c.id), 'the folder stays as it was but for the sign-in, which goes, the answer says why, and it is owed', { no, owed: am._state.keptSignIns });
  const still = await quiet(() => am.retryKeptWipe(c.id)); fs.rmSync(where); const then = await quiet(() => am.retryKeptWipe(c.id));
  ok(still.kept && still.kept.codes.length === 1 && then.cleared === true && !fs.existsSync(c.dir) && all(path.join(where, CLI)).some((f) => f.includes(X)), 'tried again it stays again, and goes as soon as they can be moved', { still, then });
}
const has = (to, ids) => ids.every((x) => fs.existsSync(path.join(to, AS.storePaths(x).db)) && fs.existsSync(path.join(to, AS.storePaths(x).transcript))), keptAt = (id) => path.join(DATA, D.KEPT, id, CLI);
{
  const d = filled(am, 'Fourth'), to = keptAt(d.id), one = path.join('brain', X), mine = path.join(to, 'brain', Y, 'mine.txt'); fs.mkdirSync(path.join(to, 'brain'), { recursive: true }); fs.renameSync(path.join(d.root, one), path.join(to, one)); fs.mkdirSync(path.dirname(mine), { recursive: true }); fs.writeFileSync(mine, 'longer'); await quiet(() => am.remove(d.id));
  ok(!fs.existsSync(d.dir) && fs.existsSync(path.join(to, AS.storePaths(X).transcript)) && fs.readFileSync(mine, 'utf8') === 'longer' && fs.existsSync(path.join(to, 'brain', `${Y}-again1`)) && fs.existsSync(path.join(to, AS.storePaths(Y).db)), 'a first time broke off in the middle of a folder: the rest comes beside what is there, and nothing is laid over', all(to)); await places()['own-lines'](actOf(Y)); ok(!all(to).some((f) => f.includes(Y)) && (await titles()).length === 1, '…and a deletion takes both states of one', all(to)); await places()['own-lines'](actOf(X));
}
{
  const d = filled(am, 'Fifth'), to = keptAt(d.id); fs.mkdirSync(to, { recursive: true }); for (const n of ['brain', 'conversations']) fs.renameSync(path.join(d.root, n), path.join(to, n)); fs.writeFileSync(path.join(d.root, `${AS.SUMMARIES}-shm`), ''); const before1 = await titles(); await quiet(() => am.remove(d.id)); const then = await titles();
  ok(!fs.existsSync(d.dir) && has(to, [X, Y]) && J(then.sort()) === J(['The long one', 'The short one']), 'it broke off behind the folders, in front of the index with their titles: that comes too, and the list has them', { before1, then, to: all(to) });
  // the same account again, with another conversation, and removed once more
  const Z = ID(4), back = am.createHomeSubscription('antigravity', { name: 'Fifth again' }), root2 = path.join(back.dir, CLI); filled(am, '', back); for (const x of [X, Y, SUB]) { fs.rmSync(path.join(root2, AS.storePaths(x).db)); fs.rmSync(path.join(root2, 'brain', x), { recursive: true, force: true }); } for (const f of [AS.storePaths(Z).db, AS.storePaths(Z).transcript]) { fs.mkdirSync(path.dirname(path.join(root2, f)), { recursive: true }); fs.writeFileSync(path.join(root2, f), 'z'); }
  const db = new DatabaseSync(path.join(root2, AS.SUMMARIES)); db.prepare('DELETE FROM conversation_summaries').run(); db.prepare('INSERT INTO conversation_summaries VALUES (?, ?, ?, ?, ?, ?)').run(Z, 'The new one', '2027-01-01 11:00:00.000000000+00:00', '[]', '', 0); db.close(); require(at('src/agy-aside.js')).setAside(back.dir, d.id, DATA); const both = await titles(); await quiet(() => am.remove(back.id));
  ok(J(both.sort()) === J(['The long one', 'The new one', 'The short one']) && has(to, [X, Y]) && has(keptAt(`${d.id}01`), [Z]), 'an account that came back under its id and is removed once more: what was set aside first stands as it was, the other ones beside it, each with its index', { both, kept: fs.readdirSync(path.join(DATA, D.KEPT)) }); for (const x of [X, Y, Z]) await places()['own-lines'](actOf(x)); ok(!fs.readdirSync(path.join(DATA, D.KEPT)).length, '…and nothing is left once each is deleted', fs.readdirSync(path.join(DATA, D.KEPT)));
}
{
  const e = filled(am, 'Sixth'), other = path.join(DIR, 'elsewhere'); fs.renameSync(e.root, other); fs.symlinkSync(other, e.root); const was = all(other); await quiet(() => am.remove(e.id)); ok(!fs.existsSync(e.dir) && J(all(other)) === J(was) && !fs.existsSync(path.join(DATA, D.KEPT, e.id)), 'its program\'s folder is a link to another one: the link goes, and what it leads to is left alone', { was, is: all(other) });
}

console.log('⑤ A DELETED ONE THAT ITS PROGRAM STILL NAMES');
{
  const f = filled(am, 'Seventh'), file = path.join(f.root, AS.storePaths(X).db), was = await titles(), P = places(); await P['program-files'](actOf(X, { own: true })); const raw = said1(f.root, 'The long one').length, now = await titles(), n1 = await AGY.store.countOf(f.id, { dataDir: DATA }); fs.mkdirSync(path.join(f.root, 'brain', X), { recursive: true }); const hollow = await titles(); fs.writeFileSync(path.join(f.root, 'brain', X, 'a.md'), 'x'); fs.writeFileSync(path.join(f.root, 'brain', 'other'), ''); const loose = await titles(); fs.rmSync(path.join(f.root, 'brain', X), { recursive: true }); fs.rmSync(path.join(f.root, 'brain', 'other')); const gone1 = await titles(); fs.writeFileSync(file, 'again'); const back = await titles();
  ok(was.length === 2 && raw > 0 && J(now) === J(['The short one']) && n1 === 1 && J([hollow.length, loose.length, gone1.length, back.length]) === '[1,2,1,2]', 'deleted with its files it is no row, though the index has its title, nor is an empty folder one; its file stands again, or something in its folder: it is one', { was, raw, now, n1, hollow, loose, gone1, back });
  const live = new Map([['w-1', { backend: 'antigravity', backendSessionId: X, name: '' }]]); fs.rmSync(file); const runs = (await D.discover({ dataDir: DATA, harnessId: 'antigravity', activeSessions: live, now: Date.now() + 60_000 * ++list.n })).map((r) => r.status).sort(); ok(J(runs) === J(['live', 'stopped']), 'one that runs here is a row whatever stands', runs);
}
report();
