#!/usr/bin/env node
// test-known-picture — B-54e3 c3a (主开发 r15972 / r16118 / r17942), lane hub-loop-stalls: A LOOK ANSWERED BY WHAT THE HUB KNOWS, NEVER BY THE DISK.
// Whom a turn bills, whether that account may pay and whether it bills beyond its plan stand on a pool link, a sign-in file and a usage reading.
// src/known-picture.js runs a look with the readers it always had and hands each of their questions to the folder's keeper; what is not known, or is
// older than two minutes, is thrown and written down.
//   ① the door: a keeper answers with an age; not known, too old and not kept throw and are written down; what the look answered is not asked
//   ② no disk, no effect: no file asked on the loop, nothing laid into the run's answers, the disk asked again right behind the look
//   ③ a look inside a look: one answer for both, each hears of it, the shorter bound holds for the inner one
//   ④ the three keepers over real folders: the same answers as the disk, scene by scene
//   ⑤ how old: a read begun, a confirmation, a seed on a read ahead, this hub's own write, a clock stepped, a machine that slept
//   ⑥ before a keeper's first read nothing is known; a file the disk refused is not known, by its code
//   ⑦ a look writes nothing: a reading that waits, one that is torn, a removal's mark, a held login's stamp, a lapse that is over; the slot record's rows
//   ⑧ the wait of these suites: for the disk's answer, never for a count of turns (主开发 r18391); a fact that never comes ends it by name
//   ⑨ who runs a look on it: the spend guard's door (test-spend-looks), a pool's snapshot, a move; and each folder a look reads has its keeper
//   ⑩ the second door (row B-f8f8): a decision asks its facts first and acts on those answers in the same step; one fact not known, and nothing is decided
// Every account, sign-in, link and reading is made up; the clocks are handed in.
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { untilFact, diskAnswered, diskOut } from './lib/disk-answers.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const ROOT = scratchDir('known-picture');
process.env.CODEX_HOME = path.join(ROOT, 'shared-codex');   // never a real ~/.codex
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
require('./lib/accounts-landed.cjs').waitEverySave(AccountManager);
const RR = require(path.join(REPO, 'src/run-reads.js')), KP = require(path.join(REPO, 'src/known-picture.js'));
const DISPLAY = require(path.join(REPO, 'src/account-display-facts.js')), FOLDER = require(path.join(REPO, 'src/usage-cache-folder.js'));
const { loginState } = require(path.join(REPO, 'src/login-state.js'));
const MU = mutantCopies('known-picture', REPO);
const redOf = (rel, from, to, tag) => MU.load(rel, anchored(read(rel), from, to, tag), tag);
const quietly = (fn) => { const o = [console.log, console.warn, console.error]; console.log = console.warn = console.error = () => { }; try { return fn(); } finally { [console.log, console.warn, console.error] = o; } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const said = (fn) => { try { return { val: fn() }; } catch (e) { return { err: e.code || e.name }; } };
/** every call of the runtime that asks a disk on the loop while `fn` runs */
const ASKS = ['readFileSync', 'readlinkSync', 'statSync', 'lstatSync', 'openSync', 'readdirSync', 'existsSync', 'realpathSync', 'accessSync', 'readSync', 'fstatSync'];
function onTheLoop(fn) {
  const was = {}, asked = [];
  for (const n of ASKS) { was[n] = fs[n]; fs[n] = Object.assign(function (...a) { asked.push(n); return was[n].apply(fs, a); }, was[n]); }
  try { return { value: fn(), asked }; } finally { for (const n of ASKS) fs[n] = was[n]; }
}
const handClocks = () => { const c = { s: 5e8, w: 2e12, steady: () => c.s, wall: () => c.w, go: (ms) => { c.s += ms; c.w += ms; } }; return c; };

console.log('① the door: each question goes to its folder\'s keeper; what is not known is thrown and written down');
{
  const dir = path.join(ROOT, 'made-up'), F = {
    fresh: { key: 'a', val: 'yes', age: 40e3 }, older: { key: 'b', val: 'yes', age: 119e3 }, edge: { key: 'c', val: 'yes', age: 120e3 }, old: { key: 'd', val: 'yes', age: 120e3 + 1 },
    gone: { key: 'e', err: Object.assign(new Error('gone'), { code: 'ENOENT' }), age: 7e3 }, never: { key: 'f', unknown: 'never', code: null, age: null }, unread: { key: 'g', unknown: 'unread', code: 'EIO', age: 5e3 }, ageless: { key: 'h', val: 'yes', age: null },
  };
  let asked = 0;
  const off = KP.keeps(dir, 'reading', (kind, p) => { asked++; const n = path.basename(p); if (n === 'throws') throw new Error('a keeper that fails'); return F[n] || null; });
  const ask = (...names) => KP.known(() => names.map((n) => said(() => RR.readText(path.join(dir, n)))));
  const one = ask('fresh', 'older', 'edge');
  ok(same(one.value, [{ val: 'yes' }, { val: 'yes' }, { val: 'yes' }]) && one.missing.length === 0 && one.ages.reading === 120e3, 'answers up to two minutes old are given, and the age told is that of the oldest', one);
  const gone = ask('gone');
  ok(gone.value[0].err === 'ENOENT' && !gone.missing.length && gone.ages.reading === 7e3, '«not there» is an answer, with its age', gone);
  const why = (n) => { const r = ask(n), m = r.missing[0]; return r.missing.length === 1 && r.value[0].err === 'EUNKNOWN' ? `${m.what} ${m.key} ${m.why} ${m.code} ${m.age}` : JSON.stringify(r); };
  ok(why('old') === `reading d old null ${120e3 + 1}`, 'one millisecond past two minutes: not known, and written down with its age', why('old'));
  ok(why('never') === 'reading f never null null' && why('unread') === 'reading g unread EIO 5000', 'never read, and not read the last time: each by its own word', [why('never'), why('unread')]);
  ok(why('ageless') === 'reading h old null null', 'an answer nobody can say the age of is not known', why('ageless'));
  ok(why('nothing-of-the-kind') === 'reading null no-keeper null null' && why('throws') === 'reading null no-keeper null null', 'a keeper that has no answer, or fails, knows nothing');
  const out = KP.known(() => said(() => RR.readText(path.join(ROOT, 'elsewhere', 'x'))));
  ok(out.value.err === 'EUNKNOWN' && same(out.missing.map((m) => [m.what, m.why]), [['other', 'no-keeper']]) && out.missing[0].at === path.join(ROOT, 'elsewhere', 'x') && !JSON.stringify(out.missing).includes('elsewhere'), 'a file in nobody\'s keeping is written down too, its place never in the words', out);
  const caught = KP.known(() => { try { RR.readText(path.join(dir, 'never')); } catch { } return 'signed out'; });
  ok(caught.value === 'signed out' && caught.missing.length === 1, 'a reader that swallows the throw and answers something: what was missing is told all the same', caught);
  asked = 0; KP.known(() => { for (let i = 0; i < 4; i++) RR.readText(path.join(dir, 'fresh')); });
  ok(asked === 1, 'one question a look: its keeper is asked once', asked);
  ok(said(() => KP.known(() => { throw new TypeError('its own'); })).err === 'TypeError', 'an error of the look itself is thrown');
  const both = KP.known(() => { try { RR.readText(path.join(dir, 'never')); } finally { null.x; } });
  ok(both.missing.length === 1 && both.value === undefined, '…but where something was missing, that is the answer');
  ok(said(() => KP.known(async () => 1)).err === 'TypeError', 'a look that would await is refused: behind its first turn the disk would be asked');
  const kinds = KP.known(() => [said(() => RR.readlink(path.join(dir, 'fresh'))), said(() => RR.stat(path.join(dir, 'fresh'))), said(() => RR.facts(path.join(dir, 'gone'))), said(() => RR.readdir(path.join(dir, 'never'))), said(() => RR.signature(path.join(dir, 'gone')))]);
  ok(same(kinds.value.map((v) => v.err || 'answered'), ['answered', 'answered', 'ENOENT', 'EUNKNOWN', 'ENOENT']), 'every question of the file door goes that way: a link, a stamp, a whole file, a folder, a signature', kinds.value);
  // RED: no bound; what is missing not written down
  for (const [what, from, to] of [['no bound', "const old = !a.unknown && !(a.age != null && a.age <= s.mostMs);", 'const old = false;'], ['not written down', "if (a.unknown || old) lacks(s, a, at);", 'if (false) lacks(s, a, at);']]) {
    const K = redOf('src/known-picture.js', from, to, 'door-' + what.replace(/ /g, '-')); K.keeps(dir, 'reading', (kind, p) => F[path.basename(p)]);
    const r = K.known(() => said(() => RR.readText(path.join(dir, 'old'))));
    ok(r.missing.length === 0, `RED (${what}): the look hears of nothing missing`, r);
  }
  off();
  ok(KP.known(() => said(() => RR.readText(path.join(dir, 'fresh')))).missing.length === 1, 'a keeper that ended answers nothing any more');
}

console.log('② no disk, no effect');
{
  const dir = path.join(ROOT, 'watched'), f = path.join(dir, 'one'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f, 'the disk'); RR.watch(dir);
  const off = KP.keeps(dir, 'reading', (kind) => ({ key: 'one', val: kind === 'facts' ? { text: 'kept', mtimeMs: 1, size: 4 } : 'kept', age: 0 }));
  const all = () => [RR.readText(f), RR.facts(f).text, RR.readlink(f), RR.entryExists(f)];
  const look = onTheLoop(() => KP.known(all));
  ok(look.asked.length === 0 && same(look.value.value, ['kept', 'kept', 'kept', true]), 'the look asks no file on the loop', look);
  const behind = onTheLoop(() => RR.readText(f));
  ok(behind.value === 'the disk' && behind.asked.length > 0, 'right behind it, in the same run, the disk is asked: nothing of the look was laid into the run\'s answers', behind);
  ok(KP.known(all).value[0] === 'kept' && RR.readText(f) === 'the disk', '…and a look behind the disk\'s answer does not take it: what a run read is not what is known');
  ok(KP.known(() => { RR.readText(f); return RR.begunAt('text', f); }).value === null && RR.begunAt('text', f) !== null, 'a look read nothing: no start of a read is told in it, so no keeper takes its answer for a read');
  ok(RR.onPicture() === false && KP.known(() => RR.onPicture()).value === true, 'who reads can tell that a look runs, and only while it runs');
  said(() => KP.known(() => { throw new Error('x'); }));
  ok(RR.onPicture() === false && RR.readText(f) === 'the disk', 'a look that threw is over');
  const K = redOf('src/known-picture.js', 'catch (e) { failed = true; threw = e; } finally { open = outer; RR.answeredBy(was); }', 'catch (e) { failed = true; threw = e; } finally { open = outer; }', 'never-over'); K.keeps(dir, 'reading', () => ({ key: 'one', val: 'kept', age: 0 })); K.known(() => 1);
  ok(RR.onPicture() === true, 'RED (the door not given back): every later reader of the hub is answered by a picture'); RR.answeredBy(null);
  off();
}

console.log('③ a look inside a look');
{
  const dir = path.join(ROOT, 'nested'), n = { a: 0, b: 0, c: 0 }; const off = KP.keeps(dir, 'link', (kind, p) => { const k = path.basename(p); n[k]++; return k === 'c' ? { key: k, unknown: 'never', code: null, age: null } : { key: k, val: k, age: k === 'a' ? 10e3 : 50e3 }; });
  const at = (k) => path.join(dir, k); let inner = null;
  const outer = KP.known(() => { RR.readlink(at('a')); inner = KP.known(() => { RR.readlink(at('a')); RR.readlink(at('b')); said(() => RR.readlink(at('c'))); return 'in'; }); return 'out'; });
  ok(same(n, { a: 1, b: 1, c: 1 }) && inner.value === 'in' && inner.ages.link === 50e3 && outer.ages.link === 50e3, 'one answer a question for both, and the outer one is as old as the oldest of both', { n, inner, outer });
  ok(inner.missing.length === 1 && outer.missing.length === 1 && outer.missing[0].key === 'c', 'what the inner one missed, the outer one missed');
  let own = null; const goesOn = KP.known(() => { RR.readlink(at('a')); own = KP.known(() => { said(() => RR.readlink(at('c'))); return 'in'; }, { apart: true }); return 'out'; }); ok(own.missing.length === 1 && own.missing[0].key === 'c' && !goesOn.missing.length && goesOn.value === 'out' && RR.onPicture() === false, 'one that stands apart says what it missed itself: the outer look is not short of it', { own, goesOn });
  let short = null; const long = KP.known(() => { short = KP.known(() => said(() => RR.readlink(at('b'))), { mostMs: 20e3 }); return RR.readlink(at('b')); });
  ok(short.missing[0] && short.missing[0].why === 'old' && long.value === 'b' && !long.missing.length, 'the shorter bound is the inner one\'s alone', { short, long });
  off();
}

// ── THE WORLD OF ④–⑥: the real store and the real keepers over a temp data folder ──
const HOUR = 36e5, CREDS = (o = {}) => JSON.stringify({ claudeAiOauth: { accessToken: 'made-up-a', refreshToken: 'made-up-r', expiresAt: Date.now() + HOUR, refreshTokenExpiresAt: Date.now() + 30 * 24 * HOUR, subscriptionType: 'max', ...o } });
const SIGNED = {   // the scenes of one sign-in file
  'signed in': CREDS(), 'its short key expired, the long one alive': CREDS({ expiresAt: 1 }), 'both expired': CREDS({ expiresAt: 1, refreshTokenExpiresAt: 2 }), 'signed out by hand': CREDS({ accessToken: '', refreshToken: '', expiresAt: 0 }),
  'not there': null, 'torn': '{"claudeAiOauth": {"accessTok', 'empty': '', 'JSON of another kind': '[]',
};
let worlds = 0;
async function world(cls = AccountManager) {
  const dataDir = path.join(ROOT, 'w' + (++worlds), 'data'); fs.mkdirSync(path.join(dataDir, 'usage-cache'), { recursive: true });
  const am = quietly(() => new cls({ dataDir, onChange: () => { }, onSessionLinks: () => { } })), id = {};
  for (const t of ['A', 'B']) { id[t] = am.createSubscription({ name: 'acct-' + t }).id; fs.writeFileSync(path.join(am.subDir(id[t]), '.credentials.json'), CREDS(), { mode: 0o600 }); }
  const P = am.createPool({ name: 'pool-made-up', backend: 'claude', members: [id.A, id.B] }).id; quietly(() => am.setPoolTarget(P, id.A));
  const beat = require(path.join(REPO, 'src/server/pool-links-beat.js')).create({ accounts: am, door: { readlink: (p) => fs.promises.readlink(p), names: (p) => fs.promises.readdir(p), ends: () => 0 }, held: () => [], log: () => { }, warn: () => { }, set: () => ({ unref() { } }), clear: () => { } });
  const rested = async () => { for (const t of Object.values(id)) am.displayRefresh(t); am.displayRefresh(P); await am.displaySettled(); };
  return { dataDir, am, id, P, beat, rested, file: (t) => path.join(am.subDir(id[t]), '.credentials.json') };
}

console.log('④ the three keepers over real folders: the same answers as the disk');
{
  const w = await world(), { am, id, P } = w, parted = {}; let n = 0;
  const both = (what, fn) => { n++; const d = said(fn), look = KP.known(() => said(fn)), k = look.value; if (look.missing.length || !same(d, k)) parted[what] = { disk: d, known: k, missing: look.missing }; };
  // THE LINKS: a conversation with its own, one that follows the default, one whose link names no account of the list
  quietly(() => am.ensureSessionPoolLink(P, 'own', id.B, { why: 'spawn' })); const elsewhere = path.join(am.subDir(id.A), '..', 'sub-nobody'), stray = am.sessionPoolLinkPath(P, 'stray'); fs.symlinkSync(elsewhere, stray);
  await w.beat.beat(); am._landLink(P, 'stray', { to: 'sub-nobody' }, am.linkReadBegins());
  for (const s of ['own', 'follows', 'stray', null]) { both(`whom ${s} bills`, () => { const told = {}; return [am.poolCurrentFor(P, s, { told }), told.why || null, told.own || false]; }); }
  ok(same([am.poolCurrentFor(P, 'own'), am.poolCurrentFor(P, 'follows'), am.poolCurrentFor(P, 'stray')], [id.B, id.A, null]), 'the world has the three scenes of a link');
  // THE SIGN-INS, each by every question a look asks of it
  for (const [scene, text] of Object.entries(SIGNED)) {
    if (text == null) fs.rmSync(w.file('A'), { force: true }); else fs.writeFileSync(w.file('A'), text);
    await w.rested();
    both(`${scene}: the file's state`, () => { const s = loginState(w.file('A'), { backend: 'claude' }); return [s.state, s.usable, s.since, s.expiresAt]; });
    both(`${scene}: the account's`, () => { const s = am.loginStateOf(id.A, 5, { slot: true }); return [s.state, s.refreshExpiresAt, s.accessExpiresAt]; });
    both(`${scene}: a member of the pool`, () => am.isPoolMember(P, id.A));
    both(`${scene}: its parse`, () => { const x = am._readAuthFor('claude', id.A); return [x.loggedIn, !!x.oatFile, x.subscriptionType || null, x.email || null]; });
    both(`${scene}: its signature`, () => said(() => RR.signature(w.file('A'))));
  }
  // THE READINGS
  const dir = path.join(w.dataDir, 'usage-cache'), texts = { 'there': '{"fetchedAt":5,"overage":{"status":"allowed"}}', 'torn': '{"fetchedAt":', 'empty': '' };
  for (const [k, t] of Object.entries(texts)) fs.writeFileSync(path.join(dir, k + '.json'), t);
  RR.watch(dir, { flat: true }); const folder = FOLDER.create(dir, { fillSync: false }), off = KP.keeps(dir, 'reading', folder.answer); await folder.refresh();
  for (const k of [...Object.keys(texts), 'not-there']) both(`a reading ${k}`, () => said(() => RR.readText(path.join(dir, k + '.json'))));
  ok(n === 4 + 8 * 5 + 4 && Object.keys(parted).length === 0, `${n} questions over links, sign-ins and readings: known says what the disk says, and nothing is missing`, parted);
  // …a harness whose process reads no link of its own: its conversation follows the pool, whatever is listed
  const C = 'pool-other'; am._state.accounts.push({ id: C, name: 'Other', type: 'pooled', backend: 'codex', members: null, auto: true, priority: [], hot: false, createdAt: 1 }); const c = KP.known(() => said(() => RR.readlink(am.sessionPoolLinkPath(C, 'one'))));
  ok(c.value.err === 'ENOENT' && c.missing.length === 0, 'a pool whose harness reads no link of a conversation: «not there», nothing to be known', c);
  // THE OTHER HARNESSES' SIGN-INS, by the parse a pool's membership asks: a file of codes, a file that is only looked at
  for (const [be, rel, good] of [['codex', 'auth.json', '{"auth_mode":"chatgpt","tokens":{"access_token":"made-up","id_token":"x.e30.y"}}'], ['antigravity', null, 'made-up']]) {
    const h = require(path.join(REPO, 'src/harnesses/index.js')).get(be), x = { id: `${be}-made-up` }, home = path.join(w.dataDir, h.creds.subsDirName, x.id), f = path.join(home, rel || h.creds.authFile), D = am._display;
    for (const [scene, text] of [['signed in', good], ['empty', ''], ['not there', null]]) {
      fs.mkdirSync(path.dirname(f), { recursive: true }); if (text == null) fs.rmSync(f, { force: true }); else fs.writeFileSync(f, text);
      await D.refresh(home, h.creds.displayFiles(home), (rd) => h.creds.parseAuth(home, rd), { keep: h.creds.displayKeep || null, after: D.clock() });
      const disk = h.creds.parseAuth(home), k = KP.known(() => am._authKnown(be, x.id));
      ok(!k.missing.length && k.value.loggedIn === disk.loggedIn && disk.loggedIn === (scene === 'signed in'), `${be}, ${scene}: the same parse, off the loop`, { disk, k });
    }
  }
  const secret = KP.known(() => RR.facts(w.file('B')).text);
  ok(!secret.missing.length && !/made-up-[ar]/.test(secret.value) && /\[kept\]/.test(secret.value), 'a look has the sign-in file without its secrets');
  const RD = redOf('src/account-display-facts.js', "if (x.text == null && !x.torn) return not('not-kept');", "if (x.text == null) return not('not-kept');", 'torn-not-kept');
  const kd = RD.create({ safeFs: () => ({ call: async (op, a) => { const st = await fs.promises.stat(a.path); return op === 'stat' ? { isFile: true, size: st.size, mtimeMs: st.mtimeMs } : fs.promises.readFile(a.path, 'utf8'); } }) }); fs.writeFileSync(w.file('A'), SIGNED.torn); await kd.refresh(am.subDir(id.A), [w.file('A')]);
  ok(kd.answer(am.subDir(id.A), 'facts', w.file('A')).unknown === 'not-kept', 'RED (a torn file told as not kept): the look would wait for a keeper that has already read it');
  off(); w.am.close();
}

console.log('⑤ how old');
{
  const clocks = handClocks(), dir = path.join(ROOT, 'aged'), f = path.join(dir, 'one.json'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f, '{"fetchedAt":1}');
  let hold = null; const slow = { ...fs.promises, readdir: async (d) => { if (hold) await hold; return fs.promises.readdir(d); } };
  const folder = FOLDER.create(dir, { fillSync: false, clocks, fsp: slow }), age = (n = 'one.json') => { const a = folder.answer('text', path.join(dir, n)); return a.unknown || a.age; };
  await folder.refresh(); clocks.go(30e3);
  ok(age() === 30e3 && age('none.json') === 30e3, 'a reading, and one that is not there, are as old as the read of their folder');
  folder.noteWritten('one.json', '{"fetchedAt":2}');
  ok(age() === 30e3 && folder.answer('text', f).val === '{"fetchedAt":2}', 'this hub\'s own write is known at once and makes nothing younger');
  let open = null; hold = new Promise((r) => { open = r; }); const p = folder.refresh(); clocks.go(40e3); open(); hold = null; await p;
  ok(age() === 40e3, 'a read that took 40 seconds lands 40 seconds old', age());
  clocks.w -= HOUR; ok(age() === 40e3, 'the wall clock stepped back: nothing becomes younger'); clocks.w += HOUR + 10 * HOUR;
  ok(age() === 10 * HOUR + 40e3, 'a machine that slept: the night counts'); clocks.w -= 10 * HOUR;
  const R = redOf('src/usage-cache-folder.js', 'const r = land({ texts, older }, at, seen);', 'const r = land({ texts, older }, at, AGE.stamp(clocks));', 'age-at-landing').create(dir, { fillSync: false, clocks, fsp: slow });
  hold = new Promise((r) => { open = r; }); const q = R.refresh(); clocks.go(40e3); open(); hold = null; await q;
  ok(R.answer('text', f).age === 0, 'RED (the age counted from the landing): a read 40 seconds long passes for a new one');
  // THE SIGN-INS: a read, a confirmation of the same stamps, a seed on answers read ahead
  const home = path.join(ROOT, 'aged-home'), cf = path.join(home, '.credentials.json'); fs.mkdirSync(home, { recursive: true }); fs.writeFileSync(cf, CREDS()); let calls = 0, texts = 0;
  const door = { call: async (op, a) => { calls++; if (op === 'readText') { texts++; return fs.promises.readFile(a.path, 'utf8'); } const st = await fs.promises.stat(a.path); return { isFile: st.isFile(), size: st.size, mtimeMs: st.mtimeMs }; } };
  const keepAll = (D) => D.create({ safeFs: () => door, clocks }), d = keepAll(DISPLAY), ageOf = (k) => { const a = k.answer(home, 'facts', cf); return a.unknown || a.age; };
  await d.refresh(home, [cf]); clocks.go(50e3); ok(ageOf(d) === 50e3 && texts === 1, 'a sign-in is as old as its read');
  await d.refresh(home, [cf]); ok(ageOf(d) === 0 && texts === 1, 'the same stamp seen again confirms it: as old as that look, no text read');
  clocks.go(90e3); const ahead = { steady: clocks.steady() - 9e3, wall: clocks.wall() - 9e3 }, rd = { facts: () => ({ text: CREDS(), mtimeMs: 1, size: 2 }), stat: () => ({ isFile: () => true }), begunAt: () => ahead };
  d.seed(home, [cf], null, rd); ok(ageOf(d) === 9e3, 'a sign-in this hub laid itself stands on a read made ahead of the round: as old as that read', ageOf(d));
  const S = keepAll(redOf('src/account-display-facts.js', 'if (same) { f.at = now(); f.from = from; f.seen = seen; }', 'if (same) { f.at = now(); f.from = from; }', 'confirmed-not-younger'));
  await S.refresh(home, [cf]); clocks.go(130e3); await S.refresh(home, [cf]); ok(ageOf(S) === 130e3, 'RED (a confirmation that does not count): two minutes behind the first read every sign-in is too old for good');
}

console.log('⑥ before a keeper\'s first read nothing is known; what the disk refused is not known, by its code');
{
  const w = await world(), { am, id, P } = w, dir = path.join(w.dataDir, 'usage-cache');
  const why = (fn) => KP.known(() => said(fn)).missing.map((m) => `${m.what} ${m.key === P ? 'the pool' : m.key === id.A ? 'A' : m.key === `${P}/one` ? 'its own' : m.key} ${m.why}${m.code ? ' ' + m.code : ''}`).join(', ');
  const M = quietly(() => new AccountManager({ dataDir: w.dataDir, onChange: () => { }, onSessionLinks: () => { } }));   // the hub started again: the last store to say so keeps these folders
  const at0 = [why(() => M.poolCurrentFor(P, 'one')), why(() => loginState(w.file('A')))];
  ok(/^link its own never/.test(at0[0]) && /^signIn A never$/.test(at0[1]), 'a hub that just started knows no link and no sign-in', at0);
  M.displayRefresh(id.A); await M.displaySettled();
  ok(why(() => loginState(w.file('A'))) === '', '…and knows one at its first read');
  const door = { fails: null }, d = DISPLAY.create({ safeFs: () => ({ call: async () => { throw Object.assign(new Error('x'), { code: door.fails }); } }) }); door.fails = 'EIO'; await d.refresh(am.subDir(id.A), [w.file('A')]);
  const a = d.answer(am.subDir(id.A), 'facts', w.file('A')); ok(a.unknown === 'unread' && a.code === 'EIO', 'a sign-in the disk refused: not known, by its code (never «signed out»)', a);
  const folder = FOLDER.create(dir, { fillSync: false, log: () => { } }); ok(folder.answer('text', path.join(dir, 'x.json')).unknown === 'never', 'a reading before the folder\'s first reply: not known');
  folder.noteWritten('x.json', '{}'); ok(folder.answer('text', path.join(dir, 'x.json')).unknown === 'never', '…nor by a write of this hub alone');
  fs.mkdirSync(path.join(dir, 'bad.json')); await folder.refresh(); const b = folder.answer('text', path.join(dir, 'bad.json'));
  ok(b.err && b.err.code === 'EISDIR' && b.age != null && folder.answer('text', path.join(dir, 'none.json')).err.code === 'ENOENT', 'a reading file that cannot be read says so by its code, never «no reading»', b);
  M._landLink(P, 'one', { code: 'EIO' }, M.linkReadBegins()); ok(why(() => M.poolCurrentFor(P, 'one')) === 'link its own unread EIO', 'a link the disk refused: by its code');
  w.am.close(); M.close();
}

console.log('⑦ a look writes nothing');
{
  const UWF = 'src/usage-cache-write.js', STF = 'src/slot-transitions.js', ENG = 'src/server/usage-pool-engine.js', bare = () => new Promise((r) => setImmediate(() => setImmediate(r))), turn = async () => { await bare(); await diskAnswered(); };
  const bucket = (at) => ({ fetchedAt: at, fiveHour: { utilization: 0.1, resetsAt: Math.floor(Date.now() / 1000) + 3600 } });
  // A READING. `W` = the writer (or a copy): the file cannot be read, a reading of the account waits, then the file reads again and the folder's keeper has it
  let nth = 0;
  const waits = async (W) => {
    const dir = path.join(ROOT, 'waits-' + (++nth)), KEY = 'sub-0000000' + nth, f = path.join(dir, W.cacheFileName(KEY)), o = {}; fs.mkdirSync(f, { recursive: true });
    quietly(() => W.writeCacheObject({ cacheDir: dir, key: KEY, obj: bucket(Date.now()), source: 'made-up', backend: 'claude' })); fs.rmdirSync(f); fs.writeFileSync(f, JSON.stringify(bucket(1)));
    const text = () => fs.readFileSync(f, 'utf8'), before = text(); RR.watch(dir, { flat: true }); const folder = FOLDER.create(dir, { fillSync: false }), off = KP.keeps(dir, 'reading', folder.answer); await folder.refresh();
    o.waited = (W.readingUnread(KEY) || {}).owed || 0;
    const look = onTheLoop(() => KP.known(() => quietly(() => W.readReading(f, KEY, { via: RR }))));
    o.said = look.value.value === W.UNREAD_READING; o.missing = look.value.missing.length; o.disk = look.asked.length; o.stands = text() === before && ((W.readingUnread(KEY) || {}).owed || 0) === 1;
    const was = console.log; console.log = () => { }; try { await turn(); } finally { console.log = was; }
    o.after = text() !== before && !W.readingUnread(KEY); off(); return o;
  };
  const UW = require(path.join(REPO, UWF)), a = await waits(UW), BRANCH = '  if (RR.onPicture()) return lookReading(file, k, via);\n', ar = await waits(redOf(UWF, BRANCH, '', 'a-look-replays'));
  ok(a.waited === 1 && a.said && a.missing === 0 && a.disk === 0 && a.stands, 'readings that wait for a file that reads again: the look says «unread», asks no disk and writes nothing', a);
  ok(a.after, '…and behind it, in a step of its own, they are written: nobody else asks the file of an account in no pool');
  ok(ar.waited === 1 && !(ar.said && ar.disk === 0 && ar.stands), 'RED (the file\'s own reader inside a look): it writes the waiting reading in the look', ar);
  // …A PICTURE THAT IS TOO OLD is nothing wrong with the file; one the keeper found torn is, and that is said behind the look
  const marks = async (W) => {
    const dir = path.join(ROOT, 'marks-' + (++nth)), clocks = handClocks(), o = {}, f = (k) => path.join(dir, W.cacheFileName(k)), look = (k) => KP.known(() => quietly(() => W.readReading(f(k), k, { via: RR }))); fs.mkdirSync(dir, { recursive: true });
    const GOOD = 'sub-1000000' + nth, TORN = 'sub-2000000' + nth, DIR = 'sub-3000000' + nth; fs.writeFileSync(f(GOOD), JSON.stringify(bucket(5))); fs.writeFileSync(f(TORN), '{"fetchedAt":'); fs.mkdirSync(f(DIR));
    RR.watch(dir, { flat: true }); const folder = FOLDER.create(dir, { fillSync: false, clocks }), off = KP.keeps(dir, 'reading', folder.answer); await folder.refresh();
    const g = look(GOOD); fs.writeFileSync(f(GOOD), '{"torn since'); const g2 = look(GOOD); o.good = g.value && g.value.fetchedAt === 5 && same(g.value, g2.value) && !W.readingUnread(GOOD);
    const t = look(TORN), d = look(DIR); o.torn = t.value === W.UNREAD_READING && d.value === W.UNREAD_READING && !t.missing.length && !d.missing.length; o.markedInIt = !!W.readingUnread(TORN) || !!W.readingUnread(DIR);
    const was = console.warn; console.warn = () => { }; try { await turn(); } finally { console.warn = was; } o.behind = [(W.readingUnread(TORN) || {}).code || null, (W.readingUnread(DIR) || {}).code || null];
    clocks.go(120e3 + 1); const old = look(GOOD); o.old = old.value === W.UNREAD_READING && old.missing.length === 1 && old.missing[0].why === 'old'; await turn(); o.oldMarked = !!W.readingUnread(GOOD); off(); return o;
  };
  const m = await marks(UW), mr = await marks(redOf(UWF, BRANCH, '', 'a-look-marks'));
  ok(m.good, 'a file gone bad since the keeper read it: the look has the reading, and marks nobody', m);
  ok(m.torn && !m.markedInIt && same(m.behind, ['torn bytes', 'EISDIR']), 'one the keeper found torn, or unreadable: «unread» in the look, the account marked behind it by what the keeper saw', m);
  ok(m.old && !m.oldMarked, 'a reading too old to spend on: missing, and never a mark on a good file', m);
  ok(mr.markedInIt && mr.oldMarked, 'RED (the file\'s own reader inside a look): it marks in the look, and a good file for a picture that is too old', mr);

  // A REMOVAL'S MARK that a placement ended: the look answers «placed» and leaves the mark to the next ask outside one
  const placed = async (cls) => {
    const w = await world(cls), { am, id, P } = w, o = {}; quietly(() => am.ensureSessionPoolLink(P, 'one', id.B, { why: 'spawn' })); await w.beat.beat();
    am._state.accounts.find((x) => x.id === P).unplaced = { links: { one: { member: 'sub-gone', name: 'gone', provider: null, at: 1 } } }; const mark = () => !!((am.get(P).unplaced || {}).links || {}).one;
    let saves = 0; const save = am._save; am._save = function (...x) { saves++; return save.apply(this, x); };
    const k = KP.known(() => am.unplacedOf(P, 'one')); o.look = k.value === null && !k.missing.length; o.left = mark() && saves === 0; o.out = am.unplacedOf(P, 'one') === null && !mark() && saves === 1; am.close(); return o;
  };
  const u = await placed(), ur = await placed(redOf('src/accounts.js', 'if (!RR.onPicture() && !this.linkMoving(poolId, sessKey) && this._clearUnplaced(poolId, sessKey)) this._save();', 'if (this._clearUnplaced(poolId, sessKey)) this._save();', 'a-look-saves').AccountManager);
  ok(u.look && u.left && u.out, 'a removal\'s mark over a link that names an account again: no member is missing, the mark stands, the next ask outside a look takes it down', u);
  ok(ur.look && !ur.left, 'RED (taken down where it is read): the look saves the accounts list', ur);

  // THE ENGINE'S THREE, their own lines run over a made-up store: the held login's stamp, a lapse that is over, the login's memo
  const src = read(ENG), cut = (from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i); if (i < 0 || j < 0) throw new Error('the engine moved: ' + from.slice(0, 60)); return src.slice(i, j); };
  const run = (text, names, vals, out) => new Function(...names, `${text}\nreturn ${out};`)(...vals);
  const HELD = cut("const LEDGER_HELD_WORDS = ", '/** A non-hot pool session whose held member NOTHING'), LAPSE = cut('function ownReading(id) {', '/** One failure on member'), MEMO = cut('const _loginStateMemo = new Map();', '/** THE credential state of one claude ACCOUNT');
  const held = (text) => {
    const said = [], wrote = [], s = { _accountId: 'pool-x', _webuiId: 'sess-1', sockName: 'sock-1', createdAt: 5 }, meta = { readSessionMeta: () => ({ any: 1 }), writeSessionMeta: (n, v) => wrote.push(v) };
    const f = run(text, ['accounts', 'journalWordOf', 'sessionMetaStore', 'console', 'RR'], [{ poolMemberOfSession: () => ({ id: 'sub-a', held: true, origin: 'ledger' }), noteHeldStart: () => wrote.push('row') }, (x) => x, meta, { log: (l) => said.push(l), warn: (l) => said.push(l) }, RR], 'poolMemberOfSessionFor');
    const k = KP.known(() => f(s)); const inIt = [k.value.id, said.length, wrote.length, s._heldPoolMember || null]; f(s); return { inIt, out: [said.length, wrote.length, s._heldPoolMember] };
  };
  const h = held(HELD), hr = held(anchored(HELD, '    if (RR.onPicture()) return r || null;', '', 'the stamp in a look'));
  ok(same(h.inIt, ['sub-a', 0, 0, null]) && same(h.out, [1, 1, 'sub-a']), 'a login the slot record names: the look has it, and stamps, writes and says nothing; the next ask outside one does', h);
  ok(hr.inIt[2] === 1 && hr.inIt[3] === 'sub-a', 'RED (the stamp where it is read): the look writes the conversation\'s file', hr);
  {
    const PA = require(path.join(REPO, 'src/account-pool-auto.js')), w = await world(), { am, id } = w, dir = path.join(w.dataDir, 'usage-cache'), T0 = Date.now() - 6e5;
    const reading = (at, part) => fs.writeFileSync(path.join(dir, id.A + '.json'), JSON.stringify({ fetchedAt: at, source: 'made-up', fiveHour: { utilization: part, resetsAt: 9e9 }, sevenDay: { utilization: part, resetsAt: 9e9 } }));
    const bring = (text) => run(text, ['usageWrite', 'path', 'USAGE_CACHE_DIR', 'RR', 'readingFingerprint', 'accounts', 'SERVE_LAPSED', 'lapseCleared', 'journalWordOf', 'getUserTodos', 'console', 'global'], [UW, path, dir, RR, PA.readingFingerprint, am, PA.SERVE_LAPSED, PA.lapseCleared, (x) => x, () => null, { log() { }, warn() { } }, {}], '{ memberServeLapsed, ownReading }');
    const folder = FOLDER.create(dir, { fillSync: false }), off = KP.keeps(dir, 'reading', folder.answer), o = {}; RR.watch(dir, { flat: true });
    for (const [n, E] of [['the engine', bring(LAPSE)], ['cut', bring(anchored(LAPSE, '  if (RR.onPicture()) return null;', '', 'the lapse in a look'))]]) {
      reading(T0, 0.4); await turn(); const fp = E.ownReading(id.A).fp; quietly(() => am.setServeState(id.A, PA.serveAfterFailure(null, { why: 'made up', now: T0 + 1, fp }).serve)); reading(T0 + 2e5, 0.01); await folder.refresh();
      const before = !!am.serveStateOf(id.A), k = KP.known(() => E.memberServeLapsed(id.A)); o[n] = [before, k.value, k.missing.length, !!am.serveStateOf(id.A)]; E.memberServeLapsed(id.A); o[n].push(!!am.serveStateOf(id.A));
    }
    ok(same(o['the engine'], [true, null, 0, true, false]), 'a lapse that is over: the look answers «serves again» and takes no record down; the next ask outside one does', o);
    ok(same(o.cut, [true, null, 0, false, false]), 'RED (taken down where it is read): the look writes the accounts list', o);
    // the login's memo: a look that does not know the file keeps nothing of it
    const memo = (text) => { const f = run(text, ['credsOf', 'accounts', 'RR', 'loginState'], [(be) => require(path.join(REPO, 'src/harnesses/index.js')).get(be || 'claude').creds, { get: (x) => am.get(x), subCredsPath: () => nowhere }, RR, loginState], 'memberLoginState'); const k = KP.known(() => f(id.B)); return { look: (k.value || {}).state || null, missing: k.missing.length, out: (f(id.B) || {}).state || null }; };
    const nowhere = path.join(ROOT, 'no-keeper-here', '.credentials.json'), mm = memo(MEMO), mc = memo(anchored(MEMO, "if (sig === 'none' && RR.onPicture())", 'if (false)', 'the memo of a look'));
    ok(mm.missing === 1 && mm.look === 'unreadable' && mm.out === 'missing', 'a sign-in the look does not know: missing; the next ask outside one has the file\'s own', mm);
    ok(mc.missing === 1 && mc.out === 'unreadable', 'RED (kept as «no file»): the ask behind the look is answered by what the look did not know', mc);
    off(); am.close();
  }

  // THE SLOT RECORD: its rows lie in memory. None kept (a start, a trim, an edit by another hand): missing, read off the loop, there for the next look
  const byCount = async () => { for (let i = 0; i < 400; i++) await bare(); };   // the form before (主开发 r18391): a RED's alone
  const record = async (ST, name, spoil = null, wait = null) => {
    const dataDir = path.join(ROOT, name); fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(path.join(dataDir, 'slot-transitions.jsonl'), JSON.stringify({ sessionId: 'sess-1', poolId: 'pool-x', from: null, to: 'sub-a', at: 5 }) + '\n'); if (spoil) spoil(dataDir);
    const st = new ST.SlotTransitions({ dataDir }), ask = () => { const l = onTheLoop(() => KP.known(() => said(() => (st.slotAt('sess-1', 9, { poolId: 'pool-x' }) || {}).id))); return { got: l.value.value.val || l.value.value.err, missing: l.value.missing.map((x) => `${x.what} ${x.why}`), disk: l.asked.length }; };
    const settled = wait || (() => untilFact(() => st._cache || st.held(), 'the read of the slot record')), o = { first: ask() }; await settled(); o.next = ask(); st._cache = null; o.dropped = ask(); await settled(); o.again = ask(); return o;
  };
  const ST = require(path.join(REPO, STF)), r = await record(ST, 'slots'), none = { got: 'EUNKNOWN', missing: ['moves not-read'], disk: 0 }, there = { got: 'sub-a', missing: [], disk: 0 };
  ok(same(r.first, none) && same(r.next, there), 'the slot record before its first read: missing, no file asked on the loop; the next look has its rows', r);
  ok(same(r.dropped, none) && same(r.again, there), '…and the same where its rows were dropped', r);
  // …HOWEVER LATE THE READ ANSWERS (hosted run 52115947592: the loop went round faster than the disk answered, and both legs above were red over a right product): it is held for more turns than that wait had counted
  const late = async (wait) => { const own = fs.promises.readFile; fs.promises.readFile = async function (p, ...a) { if (path.basename(String(p)) === 'slot-transitions.jsonl') for (let i = 0; i < 1000; i++) await bare(); return own.call(this, p, ...a); };
    try { return await record(ST, wait ? 'slots-counted' : 'slots-late', null, wait); } finally { fs.promises.readFile = own; } };
  const lf = await late(null), lc = await late(byCount);
  ok(same([lf.first, lf.dropped], [none, none]) && same([lf.next, lf.again], [there, there]), 'the same where the disk takes longer: each look behind the answer has its rows', lf);
  ok(same([lc.next, lc.again], [none, none]), 'RED (a wait of 400 turns, as this suite had): the turns are over before the read is, and a right product is read as a wrong one', lc);
  const rr = await record(redOf(STF, "    if (KP.running() && !KP.acting()) { this._readAgain(); KP.miss('moves', null, 'not-read'); }", '', 'a-look-reads-the-record'), 'slots-red');
  ok(rr.first.disk > 0, `RED (read where it is asked): the look reads the whole record on the loop (${rr.first.disk} asks)`, rr);
  const bad = await (async () => { const was = console.warn; console.warn = () => { }; try { return await record(ST, 'slots-bad', (d) => fs.writeFileSync(path.join(d, 'archive'), 'no folder')); } finally { console.warn = was; } })();
  ok(same(bad.first, none) && bad.next.got === 'ELEDGERHELD' && !bad.next.missing.length, 'a read that fails holds the record, by its own word, as a read on the loop does', bad);
}

console.log('⑧ the wait of these suites (scripts/lib/disk-answers.mjs)');
{
  const pipe = path.join(ROOT, 'an-answer-that-is-late'); execFileSync('mkfifo', [pipe], { timeout: 10e3 });   // a read of it is a call to the disk that has no answer until somebody writes
  let had = null, over = false; const turn = () => new Promise((r) => setImmediate(r)), read1 = fs.promises.readFile(pipe, 'utf8').then((v) => { had = v; }), wait = diskAnswered().then(() => { over = true; });
  for (let i = 0; i < 1000; i++) await turn();
  const then = { out: diskOut().length, over, had }; const wrote = fs.promises.writeFile(pipe, 'late'); await wait; const now = { over, had, out: diskOut().length }; await Promise.all([read1, wrote]);   // (written beside the loop, as it is read: an open of a pipe waits for its other end)
  ok(then.out > 0 && then.over === false && then.had === null && same(now, { over: true, had: 'late', out: 0 }), 'a read is out: a thousand turns of the loop end nothing, its answer does, and what follows it has run by then', { then, now });
  const never = await untilFact(() => false, 'a thing that never comes', { mostMs: 20 }).then(() => 'ends', (e) => e.message);
  ok(/for a thing that never comes: it never came$/.test(never), 'a fact that does not come ends the wait by its name', never);
}

console.log('⑨ the wiring');
{
  const src = (d) => fs.readdirSync(path.join(REPO, d), { recursive: true }).map(String).filter((f) => f.endsWith('.js') && !f.startsWith('vendor')).map((f) => path.join(d, f));
  const files = [...src('src'), 'server.js'], who = (word) => files.filter((f) => read(f).includes(word));
  const runs = who('/known-picture.js').flatMap((f) => [...read(f).matchAll(/(?:known-picture\.js'\)|\bKP|\bPICTURE)\.known\(/g)].map(() => f));
  ok(same(runs.sort(), ['src/accounts.js', 'src/accounts.js', 'src/accounts.js', 'src/server/usage-pool-engine.js', 'src/server/usage-pool-engine.js']), 'five doors of the product run a look on it: the engine\'s, handed to the spend guard; its snapshot of a pool for the device, made in a decision; a move\'s, of the sign-in it has just read again (row B-f8f8); the accounts list\'s, who can start here, and the minute\'s notice of members that wait for a check (row B-e5ba)', runs);
  const decides = who('/known-picture.js').flatMap((f) => [...read(f).matchAll(/(?:\bKP|\bPICTURE)\.decided\(/g)].map(() => f));
  ok(same(decides, ['src/server/usage-pool-engine.js']), '…and one decides on it: the engine\'s onWhatIsKnown', decides);
  const says = files.filter((f) => { const s = read(f), m = /(\w+) = require\('[./]*\/known-picture\.js'\)/.exec(s); return s.includes("/known-picture.js').keeps(") || (!!m && s.includes(`${m[1]}.keeps(`)); }).sort();
  ok(same(says, ['src/accounts.js', 'src/server/usage-pool-engine.js']), 'the two stores that watch these folders say who keeps them', says);
  const subs = require(path.join(REPO, 'src/harnesses/index.js')).list().map((h) => h.creds && h.creds.subsDirName).filter(Boolean), w = await world();
  const kept = (d) => KP.known(() => said(() => RR.facts(path.join(w.dataDir, d, 'x', 'y')))).missing[0];
  ok(subs.length >= 3 && subs.every((d) => kept(d).what === 'signIn' && kept(d).why === 'never') && KP.known(() => said(() => RR.readlink(path.join(w.dataDir, 'pool-links', w.P, 'x')))).missing[0].what === 'link', `every harness's sign-in folder (${subs.length}) and the links' have a keeper`, subs);
  w.am.close();
}

console.log('⑩ a decision on what is known: its facts first, then its acts, in one step');
{
  const dir = path.join(ROOT, 'decided'), at = (n) => path.join(dir, n), F = {}; fs.mkdirSync(dir, { recursive: true }); for (const n of ['a', 'b', 'c', 'd']) fs.writeFileSync(at(n), 'the disk of ' + n); RR.watch(dir);
  let asked = []; const keeper = (kind, p) => { const n = path.basename(p); asked.push(n); return F[n] ? { key: n, ...F[n] } : { key: n, unknown: 'never', code: null, age: null }; };
  const kept = (o) => { for (const k of Object.keys(F)) delete F[k]; Object.assign(F, o); asked = []; }, off = KP.keeps(dir, 'reading', keeper), rd = (n) => said(() => RR.readText(at(n))), count = () => KP.decidedAsks().reading || 0;
  const over = (facts, act, K = KP) => { const d0 = (K.decidedAsks().reading || 0); const r = onTheLoop(() => K.decided(() => { for (const n of facts) rd(n); }, act)); return { ...r.value, disk: r.asked.length, counted: (K.decidedAsks().reading || 0) - d0 }; };
  kept({ a: { val: 'kept a', age: 30e3 }, b: { err: Object.assign(new Error('gone'), { code: 'ENOENT' }), age: 5e3 } });
  const g = over(['a', 'b'], () => [rd('a'), rd('a'), rd('b')]);
  ok(g.ran && same(g.value, [{ val: 'kept a' }, { val: 'kept a' }, { err: 'ENOENT' }]) && g.disk === 0 && asked.join() === 'a,b', 'all of it known: the acts run in the same step on the very answers of the facts, no keeper is asked twice, no disk at all', { g, asked });
  let began = 0; const n1 = over(['a', 'c'], () => { began++; });
  ok(n1.ran === false && began === 0 && same(n1.missing.map((m) => `${m.what} ${m.key} ${m.why}`), ['reading c never']), 'one fact is not known: the acts are not begun, and it says which', n1);
  kept({ a: { val: 'kept a', age: 120e3 + 1 } }); const n2 = over(['a'], () => { began++; });
  ok(n2.ran === false && began === 0 && n2.missing[0].why === 'old', '…nor where one is older than two minutes', n2);
  kept({ a: { val: 'kept a', age: 0 }, d: { unknown: 'unread', code: 'EIO', age: 5e3 } }); const r = over(['a', 'd'], () => rd('d'));
  ok(r.ran && r.value.err === 'EIO' && r.disk === 0, 'a file the disk refused by its own word is an answer: the acts run and meet that refusal, and the disk is not asked again', r);
  kept({ a: { val: 'kept a', age: 0 } }); const x = over(['a'], () => [rd('c'), rd('c')]);
  ok(x.ran && same(x.value, [{ val: 'the disk of c' }, { val: 'the disk of c' }]) && x.counted === 1 && x.disk > 0, 'a question the facts did not name is asked of the disk, once, and counted by its kind: it never passes for «not there»', x);
  const w1 = over(['a'], () => { const one = rd('a').val; F.a = { val: 'written', age: 0 }; fs.writeFileSync(at('d'), 'a write of this step'); return [one, rd('a').val]; });
  ok(same(w1.value, ['kept a', 'written']), 'the acts write under a kept folder: what was answered before is asked of the keepers again', w1);
  kept({ a: { val: 'kept a', age: 0 } }); const f1 = over(['a'], () => { const one = rd('a').val; RR.forget(at('a')); return [one, rd('a').val]; });
  ok(same(f1.value, ['kept a', 'the disk of a']), 'a reader that says «look again» hears the disk', f1);
  kept({ a: { val: 'kept a', age: 0 }, b: { val: 'kept b', age: 0 } });
  const in1 = over(['a'], () => { const l = KP.known(() => [rd('a'), rd('c')]), d = KP.decided(() => { rd('b'); }, () => rd('b').val); return { l: l.missing.length, first: l.value[0], d }; });
  ok(in1.value.l === 1 && in1.value.first.val === 'kept a' && in1.value.d.ran && in1.value.d.value === 'kept b', 'inside the acts a look is as strict as ever, and a decision within a decision stands on its own facts', in1);
  ok(said(() => KP.known(() => KP.decided(() => { }, () => 1))).err === 'TypeError' && RR.onPicture() === false, 'inside a look nothing is decided: refused, and the door is given back');
  ok(said(() => KP.decided(() => { }, () => { throw new RangeError('its own'); })).err === 'RangeError' && RR.onPicture() === false && KP.running() === false, 'an act that throws is thrown, and the decision is over');
  const K = redOf('src/known-picture.js', '  if (lacking.length) return { ran: false, missing: lacking };\n', '', 'decides-anyway'); K.keeps(dir, 'reading', keeper); kept({ a: { val: 'kept a', age: 0 } });
  const red = over(['a', 'c'], () => 'decided', K); ok(red.ran === true && red.value === 'decided', 'RED CONTROL (what is missing is not looked at): it decides on what it does not know', red);
  const K2 = redOf('src/known-picture.js', "  byDisk.set(a.what, (byDisk.get(a.what) || 0) + 1);\n", "  throw Object.assign(new Error('gone'), { code: 'ENOENT' });\n", 'unnamed-is-gone'); K2.keeps(dir, 'reading', keeper); kept({ a: { val: 'kept a', age: 0 } });
  const red2 = over(['a'], () => rd('c'), K2); ok(red2.value.err === 'ENOENT', 'RED CONTROL (an unnamed question answered «gone»): a file that is there passes for one that is not', red2);
  off(); RR.answeredBy(null); ok(count() >= 1, 'the count is told by kind');
}
report();
