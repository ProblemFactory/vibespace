#!/usr/bin/env node
// test-signin-again.mjs — SIGN IN AGAIN ON A CODEX ACCOUNT THAT STANDS (row B-8764, its second commit; 主开发 r18776, lane bl-fleet).
//
// A Codex account whose sign-in was dead could only be removed and added anew: its place in the pool and its history went with it. The row's own line and its ⋯ menu open the
// vendor's sign-in in a terminal now; it is made in a fresh folder, compared with who the account was, and put in place by one rename.
//   ① the same account: the old file stands until the new one is there, one rename, 0600, the refusal is lifted, nothing else is asked or begun
//   ② WHOSE IT IS: another account, another workspace of the same person, a file that names nobody (the old one: nothing is opened at all; the new one): nothing changed, and said
//   ②b A FIRST SIGN-IN goes by the same road, on an account that nobody was ever signed in on: with no page needed, never over a sign-in that came meanwhile, and only while nobody was
//   ③ EVERY END TAKES THE FRESH FOLDER AWAY: cancelled, its terminal closed, its time over, a new start of the hub in the middle, the account removed meanwhile, started over
//   ④ two presses at once are one; ⑤ it is no account and no list names it; ⑥ the vendor's program writes it from a terminal alone, the hub asks nobody
//   ⑦ the doors: a person's press alone, an account that has such a sign-in alone; the pool's folder reads the new one in the same moment
//   ⑧ WHAT COULD NOT BE READ IS NO ANSWER: half a file, a read that fails (also at a new start of the hub), accounts that are held, an end whose word is not written yet: nothing a person finished is thrown away
//   ⑨ how it ended is heard: by the page that pressed, by every other one, and where none is open when the first one opens
//   ⑩ the line runs the program the hub's conversations run, in a folder of any name, under each shell that is here
// The line the page runs is run here by the real sh, with a stand-in for the vendor's program first on its path (it writes the sign-in a scene hands it); no real program is started.
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = scratchDir('codex-again');
process.env.CODEX_HOME = path.join(ROOT, 'shared-codex');   // never a real one
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const { AccountManager } = require(path.join(REPO, 'src/accounts.js')), HARNESSES = require(path.join(REPO, 'src/harnesses')), AGAIN = require(path.join(REPO, 'src/server/signin-again.js'));
const REL = 'src/server/signin-again.js', SRC = read(REL), M = mutantCopies('codex-again', REPO);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 8000) => { const end = Date.now() + ms; for (;;) { const v = f(); if (v || Date.now() > end) return v; await sleep(5); } };   // the ceiling ends a run that never gets there, and judges nothing

// ── the stand-in for the vendor's program: it says that it stands (`up`), and does what the scene hands it: a sign-in to write, a code to end with ──
const BIN = path.join(ROOT, 'bin'), HAND = path.join(ROOT, 'hand'); fs.mkdirSync(BIN); fs.mkdirSync(HAND);
fs.writeFileSync(path.join(BIN, 'codex'), `#!/bin/sh
echo "$*" > "$VS_HAND/argv"; echo "$CODEX_HOME" > "$VS_HAND/up"
while [ ! -f "$VS_HAND/go" ]; do sleep 0.02; done
if [ -f "$VS_HAND/sign-in" ]; then mkdir -p "$CODEX_HOME"; umask 022; cat "$VS_HAND/sign-in" > "$CODEX_HOME/auth.json"; fi
exit "$(cat "$VS_HAND/go")"
`, { mode: 0o755 });
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
/** a made-up sign-in of codex's shape: who (`user`), in which workspace, at which address; `n` tells it from the next */
const signIn = ({ user = 'user-one', space = 'space-one', email = 'one@example.test', n = 1 } = {}) => JSON.stringify({ auth_mode: 'chatgpt', tokens: { id_token: [b64({ alg: 'none' }), b64({ email, 'https://api.openai.com/auth': { chatgpt_user_id: user, chatgpt_account_id: space } }), 'x'].join('.'), access_token: ['made-up', n].join('-'), refresh_token: ['made-up-r', n].join('-') }, last_refresh: '2026-01-01T00:00:00Z' });

let worlds = 0;
/** one account that is signed in, in a pool of two; the module over it; `line(cmd)`: what the page's terminal does with it */
async function world({ mod = AGAIN, was = signIn(), later = null, mostMs = undefined, readMs = undefined, lookMs = 15, harness = null, folder = '', prog = null } = {}) {
  const dataDir = path.join(ROOT, 'w' + (++worlds) + folder); fs.mkdirSync(dataDir);
  for (const f of fs.readdirSync(HAND)) fs.rmSync(path.join(HAND, f));
  const am = new AccountManager({ dataDir }), { id } = am.createCodexSubscription({ name: 'Made Up Work' }), { id: other } = am.createCodexSubscription({ name: 'Another' });
  const home = am.codexSubDir(id), file = path.join(home, 'auth.json'); if (was !== null) { fs.writeFileSync(file, was, { mode: 0o600 }); am.finalizeCodexSubscription(id); }   // …as behind a person's first sign-in
  if (later !== null) fs.writeFileSync(file, later, { mode: 0o600 });   // …and what became of that file since
  fs.writeFileSync(path.join(am.codexSubDir(other), 'auth.json'), signIn({ user: 'user-two', email: 'two@example.test' }), { mode: 0o600 });
  const P = am.createPool({ name: 'made-up-pool', backend: 'codex', members: [id, other] }).id; try { am.setPoolTarget(P, id); } catch { /* one that is signed in to nothing is no pool's default */ }
  const notices = [], lifted = [], log = [], clock = { ahead: 0 }, open = { pages: 1 };
  const make = (m = mod) => m.create({ accounts: am, harnessOf: harness || ((b) => HARNESSES.get(b)), signedIn: (x) => lifted.push(x), programOf: () => prog, pages: () => open.pages, notice: (key, tpl, params, o) => notices.push({ key, text: tpl.replace(/\{(\w+)\}/g, (x, k) => params[k] ?? x), journal: o.journal }), log: { log: (l) => log.push(l), warn: (l) => log.push(l) }, now: () => Date.now() + clock.ahead, lookMs, ...(mostMs ? { mostMs } : {}), ...(readMs ? { readMs } : {}) });
  const W = {
    am, id, other, home, file, P, notices, lifted, log, clock, open, make, again: make(), now: () => fs.readFileSync(file, 'utf8'), fresh: () => { try { return fs.readdirSync(home).filter((n) => n.startsWith(AGAIN.PREFIX)); } catch { return ['no folder']; } },
    what: () => notices.map((n) => n.journal.split(': ')[1]).join(),
    /** the fresh folder of a press, as the program and its line leave it: `auth` its sign-in, `end` the word of its end */
    leaves: (attempt, { auth = null, end = null } = {}) => { const d = path.join(home, AGAIN.PREFIX + attempt); if (auth !== null) fs.writeFileSync(path.join(d, 'auth.json'), auth); if (end !== null) fs.writeFileSync(path.join(d, '.ended'), end); return d; },
    line: async (cmd, sh = null) => { for (const f of fs.readdirSync(HAND)) fs.rmSync(path.join(HAND, f)); const p = spawn(sh ? path.join(sh, 'sh') : 'sh', ['-c', cmd], { env: { PATH: `${sh ? sh + ':' : ''}${BIN}:/usr/bin:/bin`, HOME: ROOT, VS_HAND: HAND }, stdio: 'ignore' }); let code = null; const done = new Promise((r) => p.on('exit', (c) => { code = c; r(c); })); await until(() => fs.existsSync(path.join(HAND, 'up')));
      return { p, done, code: () => code, up: () => { try { return fs.readFileSync(path.join(HAND, 'up'), 'utf8').trim(); } catch { return null; } }, ends: async (text, c = 0) => { if (text) fs.writeFileSync(path.join(HAND, 'sign-in'), text); fs.writeFileSync(path.join(HAND, 'go.part'), String(c)); fs.renameSync(path.join(HAND, 'go.part'), path.join(HAND, 'go')); return done; } }; },
  };
  return W;
}
/** the whole way of one sign-in → what stands and what was said */
const through = async (text, { code = 0, ...o } = {}) => {
  const w = await world(o), was = w.now(), r = await w.again.begin(w.id); if (!r.ok) return { w, r, same: w.now() === was };
  const mid = { fresh: w.fresh().length, mode: (fs.statSync(path.join(w.home, w.fresh()[0])).mode & 0o777).toString(8) }, t = await w.line(r.loginCmd), up = t.up(), stands = w.now() === was;
  await t.ends(text, code); await until(() => w.notices.length); await until(() => !w.fresh().length);
  return { w, r, mid, up, stands, same: w.now() === was, now: w.now(), fresh: w.fresh().length, what: w.what() };
};

// ── ① the same account ──
{ const next = signIn({ n: 2 }), x = await through(next), { w } = x;
  ok(x.r.ok && x.stands && x.now === next && x.what === 'same' && x.fresh === 0, '① the same account signed in again: the old sign-in stands while the terminal is open, the new one stands behind it, it is said, and the fresh folder is gone', { ...x, w: undefined, now: undefined });
  ok((fs.statSync(w.file).mode & 0o777).toString(8) === '600' && x.mid.mode === '700' && x.up === path.join(w.home, AGAIN.PREFIX + x.r.attempt), '① the vendor\'s program is given the fresh folder alone (0700); what it wrote lies 0600 in the account\'s', { mode: (fs.statSync(w.file).mode & 0o777).toString(8), mid: x.mid });
  ok(fs.readFileSync(path.join(HAND, 'argv'), 'utf8').trim() === 'login --device-auth' && w.lifted.join() === w.id && w.am.codexSubDir(w.P) !== w.home && fs.readFileSync(path.join(w.am.codexSubDir(w.P), 'auth.json'), 'utf8') === next, '① it is the vendor\'s own sign-in and nothing else; the refusal of the old one is lifted, and the pool\'s folder, a link, reads the new one in the same moment', { lifted: w.lifted.length });
  ok(w.log.concat(w.notices.map((n) => n.journal)).every((l) => !/example\.test|made-up/i.test(l)) && w.log.some((l) => l.includes(w.id)), '① the journal names the account by its id, and no address and nothing of a sign-in', w.log); }

// ── ② whose it is ──
{ const cases = [['another', signIn({ user: 'user-two', email: 'two@example.test', n: 3 }), 'another', /You signed in to two@example\.test, another account than “Made Up Work”/], ['the same person in another workspace', signIn({ space: 'space-two', n: 3 }), 'workspace', /one@example\.test in another workspace than “Made Up Work”/],
    ['one that names nobody', JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: 'x', refresh_token: 'y' } }), 'unmatched', /could not be matched to “Made Up Work”/], ['no file at all, though the program ended well', null, 'unmatched', /could not be matched/]];
  for (const [name, text, what, says] of cases) { const x = await through(text); ok(x.same && x.what === what && says.test(x.w.notices[0].text) && x.fresh === 0 && x.w.lifted.length === 0, `② ${name}: nothing is changed, it is said with the way to add it, the fresh folder is gone`, { same: x.same, what: x.what, text: x.w.notices[0] && x.w.notices[0].text }); }
  const none = await through(signIn({ n: 2 }), { later: JSON.stringify({ auth_mode: 'chatgpt', tokens: {} }) });
  const half = await through(signIn({ n: 2 }), { later: JSON.stringify({ auth_mode: 'chatgpt', tokens: { id_token: [b64({ alg: 'none' }), b64({ email: 'one@example.test' }), 'x'].join('.'), access_token: 'made-up' } }) });
  ok([none, half].every((x) => !x.r.ok && x.r.code === 'signin_unmatched' && x.same && x.w.fresh().length === 0), '② somebody had signed in, and the file says nobody\'s name any more, or an address and not its workspace: nothing is opened, for it could not be matched later', [none.r, half.r]);
  const blind = M.load(REL, anchored(SRC, "return v === 'same' ? 'same' : v === 'different' ? 'another' : 'unmatched';", "return 'same';", 'whoever signs in'), 'whoever'), red = await through(signIn({ user: 'user-two', email: 'two@example.test', n: 3 }), { mod: blind });
  ok(!red.same, '② RED CONTROL: without the comparison another account\'s sign-in takes this account\'s place', red.what);
  const first = M.load(REL, anchored(SRC, "  if (!named(before) || !named(after)) return 'unmatched';\n", '', 'the law\'s first rule alone'), 'first-rule'), red2 = await through(JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: 'x' } }), { mod: first });
  ok(!red2.same, '② RED CONTROL: by the law\'s first rule alone («nothing to disagree with») a sign-in that names nobody takes it', red2.what); }

// ── ②b a first sign-in that was never finished (row B-6631) ──
{ const one = signIn({ n: 2 }), two = signIn({ user: 'user-two', email: 'two@example.test', n: 3 }), there = (w) => { try { return w.now(); } catch { return null; } };
  /** the press, what happens meanwhile in the account's own folder (the first try's terminal), and what this one brought */
  const goes = async (mine, { mod = AGAIN, meanwhile = null, code = 0, w = null } = {}) => { w = w || await world({ was: null, mod }); const r = await w.again.begin(w.id); if (!r.ok) return { w, code: r.code, now: there(w) }; const alone = there(w) === null; if (meanwhile) fs.writeFileSync(w.file, meanwhile, { mode: 0o600 }); w.leaves(r.attempt, { auth: mine, end: `${code}\n` }); await until(() => w.notices.length); await until(() => !w.fresh().length);
    return { w, ok: true, alone, what: w.what(), now: there(w), fresh: w.fresh().length, says: w.notices[0] && w.notices[0].text, mark: w.am.get(w.id).neverSignedIn === true, row: w.am.list().accounts.find((a) => a.id === w.id) }; };
  const x = await goes(one), left = await goes(null, { code: 130 });
  ok(x.ok && x.alone && x.what === 'first' && x.now === one && x.fresh === 0 && !x.mark && x.row.loggedIn === true && !x.row.neverSignedIn && /“Made Up Work” is signed in/.test(x.says), '②b it goes on in a fresh folder and lands, and the account is somebody\'s from then on', { ...x, w: undefined, now: undefined });
  ok(left.what === 'notFinished' && left.now === null && left.mark && left.row.neverSignedIn === true && !/old one/.test(left.says), '②b not finished again: it stands as before, its menu still goes on with it, and nothing is said of an old one', { ...left, w: undefined });
  const w = await world({ was: null }), a = await w.again.begin(w.id), b = await w.again.begin(w.id), c = await w.again.begin(w.id, { over: a.attempt }); ok(a.ok && b.code === 'signin_open' && b.attempt === a.attempt && c.ok && w.fresh().length === 1, '②b one at a time: a second press is told so, and «start over» ends the first', { b, c });
  const other = await goes(one, { meanwhile: two }), same = await goes(signIn({ user: 'user-two', email: 'two@example.test', n: 5 }), { meanwhile: two });
  ok(other.what === 'another' && other.now === two && same.what === 'first' && same.now !== two && !same.mark && other.fresh === 0, '②b the first try\'s terminal was used meanwhile: that sign-in stands, another account\'s is refused, and the same one\'s is taken', { other: other.what, same: same.what });
  const out = await world(), out2 = await world(); for (const y of [out, out2]) fs.rmSync(y.file);
  const gone2 = await goes(two, { w: out }); ok(gone2.code === 'signin_unmatched' && gone2.now === null && !out.am.list().accounts.find((r) => r.id === out.id).neverSignedIn, '②b an account that somebody was signed in on, and is signed out, is nobody\'s to take: it could not be matched', gone2);
  const STILL = 'bare(before) && a.neverSignedIn === true;', never = anchored(SRC, STILL, 'bare(before);', 'the mark is not asked at the landing'), any = M.load(REL, anchored(never, 'bare(old) && a.neverSignedIn === true;', 'bare(old);', 'whoever comes'), 'whoever-comes'); out2.again = out2.make(any); const taken = await goes(two, { w: out2 }); ok(taken.now === two, '②b RED CONTROL: with no mark asked, anybody\'s sign-in takes the account of somebody who signed out', taken.what || taken.code);
  // it lands with no page open, and from then on it is somebody's: signed out, no stranger takes it (the release's «Add» left the mark to a page that asked for five minutes)
  const shut = await world({ was: null }); shut.open.pages = 0; const s1 = await shut.again.begin(shut.id); shut.leaves(s1.attempt, { auth: one, end: '0\n' }); await until(() => there(shut) === one && !shut.fresh().length); const markThen = shut.am.get(shut.id).neverSignedIn; fs.rmSync(shut.file); const s2 = await shut.again.begin(shut.id);
  ok(markThen === undefined && s2.code === 'signin_unmatched' && shut.notices.length === 0, '②b with no page open it lands and is somebody\'s in the same step: signed out later, it is nobody\'s to take', { markThen, then: s2.code || 'opened' });
  // the mark goes while the terminal stands (another hand signed in there, and out again): what comes now is matched with nobody
  const while_ = async (mod) => { const w = await world({ was: null, mod }), r = await w.again.begin(w.id); delete w.am.get(w.id).neverSignedIn; w.leaves(r.attempt, { auth: two, end: '0\n' }); await until(() => w.notices.length); return [w.what(), there(w) === two].join(); };
  const m1 = await while_(AGAIN), m2 = await while_(M.load(REL, never, 'mark-not-asked')); ok(m1 === 'unmatched,false' && m2 === 'first,true', '②b the mark is asked at the landing too; RED: asked at the press alone, it lands on somebody\'s account', { m1, m2 });
  // another hand signs in inside the account's own folder (the hub has started by then): whoever sees it first, the press, the landing or the list's own reading, takes the mark away
  const seen = async (how, mod = AGAIN) => { const w = await world({ was: null, mod }); await w.again.resume(); await w.am.displaySettled(); const put = () => fs.writeFileSync(w.file, two, { mode: 0o600 }), end = async (r, o) => { w.leaves(r.attempt, o); await until(() => w.notices.length); };
    if (how === 'press') { put(); await end(await w.again.begin(w.id), { end: '130\n' }); } else if (how === 'landing') { const r = await w.again.begin(w.id); put(); await end(r, { auth: one, end: '0\n' }); } else { put(); await w.am.displayRefresh(w.id); await until(() => w.am.get(w.id).neverSignedIn === undefined, 500); }
    return [w.am.get(w.id).neverSignedIn === true, there(w) === two, w.what()].join(); };
  const blindTo = (from) => M.load(REL, anchored(SRC, from, from.replace(/claim\(id, a, \w+\)/, 'null'), 'it sees none'), 'sees-none-' + from.length);
  const saw = [await seen('press'), await seen('landing'), await seen('list')], sawNot = [await seen('press', blindTo('      claim(id, a, old);')), await seen('landing', blindTo('    let first = claim(id, a, before);'))];
  ok(saw.join(' ') === 'false,true,unfinished false,true,another false,true,' && sawNot.every((x) => x.startsWith('true,true,')), '②b a sign-in that came into its folder by another hand counts, whoever sees it first: a press, a landing, or the reading of the list. RED (the press, the landing do not look): the mark stays', { saw, sawNot });
  // …and nothing is renamed over one that lies there in the very last moment
  const over = (Am) => async () => { const w = await world({ was: null }), from = path.join(w.home, 'fresh.json'); fs.writeFileSync(w.file, two, { mode: 0o600 }); fs.writeFileSync(from, one, { mode: 0o600 }); let code = null; try { Am.prototype.landSignIn.call(w.am, w.id, from, { first: true }); } catch (e) { code = e.code; } return [code, w.now() === two, fs.existsSync(from)].join(); };
  const blindAm = M.load('src/accounts.js', anchored(read('src/accounts.js'), 'if (first && this._signInLies(be, to)) throw', 'if (false) throw', 'whatever lies there'), 'whatever-lies').AccountManager, e1 = await over(AccountManager)(), e2 = await over(blindAm)();
  ok(e1 === 'EEXIST,true,true' && e2 === ',false,false', '②b the landing of a first one refuses where a sign-in lies already; RED: without that look it lays itself over it', { e1, e2 });
  // NO SIGN-IN LIES THERE is what is asked, not «no file» (主开发 r19595): one that is whole and holds none is nobody's; one that is not whole may be somebody's, and is left alone
  const EMPTY = JSON.stringify({ tokens: {} }), lying = async (mod = AGAIN) => { const w = await world({ was: null, mod }); fs.writeFileSync(w.file, EMPTY, { mode: 0o600 }); const r = await w.again.begin(w.id); if (r.ok) { w.leaves(r.attempt, { auth: one, end: '0\n' }); await until(() => w.notices.length); } return [r.code || 'opened', there(w) === one, w.am.get(w.id).neverSignedIn === true].join(); };
  const l1 = await lying(), l2 = await lying(M.load(REL, anchored(SRC, 'at.signed !== true;', 'at.who === null;', 'no file is asked'), 'no-file')), torn = await world({ was: null }); fs.writeFileSync(torn.file, one.slice(0, 40), { mode: 0o600 }); const l3 = (await torn.again.begin(torn.id)).code || 'opened', cut = torn.am._signInLies('codex', torn.file);
  ok(l1 === 'opened,true,false' && l2 === 'signin_unmatched,false,true' && l3 !== 'opened' && cut === true, '②b an account whose file is there and holds no sign-in goes on with its first one, and it lands; a torn file is left alone. RED (no file is asked): its button answers «cannot tell whose it is» for good', { l1, l2, l3, cut });
  // …and an export brings the mark along: the account is finished on the next instance; never with a sign-in in its file
  const from = await world({ was: null }), pack = from.am.exportBundle(), row0 = pack.accounts.find((r) => r.id === from.id), to = async (rec) => { const w = await world(); const id = 'cxs-' + 'ab12cd'.repeat(2); w.am.importBundle({ accounts: [{ ...rec, id }] }); return w.am.get(id).neverSignedIn; };
  const m = [await to(row0), await to({ ...row0, files: { 'auth.json': EMPTY } }), await to({ ...row0, files: { 'auth.json': one } }), await to({ ...row0, files: { 'auth.json': one.slice(0, 40) } }), await to({ ...row0, neverSignedIn: 'yes' })]; ok(row0.neverSignedIn === true && m[0] === true && m[1] === true && m.slice(2).every((v) => v === undefined), '②b an export brings the mark along, and never beside a sign-in, nor one that cannot be read', { row0, m });
  // what the program left: a sign-in that names nobody is taken, as «Add» always did; a file that is none is not
  const plainOne = JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: 'x', refresh_token: 'y' } }), n1 = await goes(plainOne), n2 = await goes(JSON.stringify({ tokens: {} })), n3 = await goes(null);
  ok(n1.what === 'first' && n1.now === plainOne && !n1.mark && [n2, n3].every((x) => x.what === 'nobody' && x.now === null && x.mark && /nothing was kept/.test(x.says) && !/old one|add it/i.test(x.says)), '②b one that names nobody is taken where there is nobody to compare it with; a file that holds no sign-in, or none, is not, and that is said without an old one', [n1.what, n2.what, n2.says, n3.what]);
  const stuck = await world({ was: null, readMs: 40 }), s3 = await stuck.again.begin(stuck.id), real = stuck.am.landSignIn; stuck.am.landSignIn = () => { throw Object.assign(new Error('made up'), { code: 'EIO' }); }; stuck.leaves(s3.attempt, { auth: one, end: '0\n' }); await until(() => stuck.notices.length); stuck.am.landSignIn = real;
  ok(stuck.what() === 'notPlaced' && /\(EIO\)/.test(stuck.notices[0].text) && !/old one/.test(stuck.notices[0].text), '②b one that cannot be put in place is said so, and of no old one', stuck.notices[0] && stuck.notices[0].text);
  // the hub starts anew: what was finished with no page open is somebody's; one in the middle is a first one still
  const late = await world({ was: null, mod: M.load(REL, anchored(SRC, 'if (!wait || (timer && due <= now() + wait)) return;', 'return;', 'a hub that is gone looks at nothing'), 'gone-first') }), begun = await late.again.begin(late.id); late.leaves(begun.attempt, { auth: one, end: '0\n' }); const hub2 = late.make(AGAIN); await hub2.resume(); await until(() => late.notices.length);
  const quiet = await world({ was: null }); fs.writeFileSync(quiet.file, two, { mode: 0o600 }); await quiet.make(AGAIN).resume(); ok(late.what() === 'first' && late.now() === one && quiet.am.get(quiet.id).neverSignedIn === undefined, '②b a new start of the hub: one in the middle lands as a first one, and one that was finished with no page open is somebody\'s', { late: late.what(), mark: quiet.am.get(quiet.id).neverSignedIn }); }

// ── ③ every end takes the fresh folder away ──
const ends = {
  'cancelled': async (w, t) => { await t.ends(null, 130); await until(() => w.notices.length); },
  'its terminal closed': async (w, t) => { t.p.kill('SIGHUP'); await t.ends(null, 129); await until(() => w.notices.length); },
  'its time over': async (w) => { w.clock.ahead = AGAIN.MOST_MS + 1000; await until(() => w.notices.length); },
};
for (const [name, act] of Object.entries(ends)) {
  const w = await world(), was = w.now(), r = await w.again.begin(w.id), t = await w.line(r.loginCmd); await act(w, t); await until(() => !w.fresh().length); const at = { what: w.what(), fresh: w.fresh().length, same: w.now() === was };
  if (t.code() === null) { await t.ends(signIn({ n: 4 })); }   // …and the program finishes after that
  ok(at.what === 'unfinished' && at.fresh === 0 && at.same && w.now() === was && w.fresh().length === 0 && w.lifted.length === 0, `③ ${name}: the old sign-in stands as it was, that is said, and no fresh folder is left, also not by a program that ends later`, { at, after: w.fresh() });
}
{ // a new start of the hub in the middle: the terminal lives on. The first hub is gone, so it looks at nothing any more
  const gone = M.load(REL, anchored(SRC, 'if (!wait || (timer && due <= now() + wait)) return;', 'return;', 'a hub that is gone looks at nothing'), 'gone'), next = signIn({ n: 5 });
  const begun = async () => { const w = await world({ mod: gone }), r = await w.again.begin(w.id); return { w, r, t: await w.line(r.loginCmd) }; };
  const { w, t } = await begun(), stale = path.join(w.home, AGAIN.PREFIX + 'aaaaaaaaaaaa'); fs.mkdirSync(stale); fs.writeFileSync(path.join(stale, '.begun'), JSON.stringify({ attempt: 'aaaaaaaaaaaa', at: Date.now() - 3600e3 })); fs.writeFileSync(path.join(stale, 'auth.json'), signIn({ n: 9 }));
  const hub2 = w.make(AGAIN); await hub2.resume(); const at = { fresh: w.fresh().length, stood: hub2.standing().join() === w.id, old: fs.existsSync(stale) }; await t.ends(next); await until(() => w.now() === next && !w.fresh().length);
  ok(at.fresh === 1 && at.stood && !at.old && w.now() === next && w.fresh().length === 0 && w.what() === 'same', '③ a new start of the hub in the middle: the sign-in whose terminal lives on is watched on and lands; an old folder left there is taken away', { at, landed: w.now() === next });
  const { w: v, t: u } = await begun(); await u.ends(next); await sleep(60); const left = v.fresh().length; await v.make(AGAIN).resume(); await until(() => v.now() === next && !v.fresh().length);
  ok(left === 1 && v.now() === next && v.fresh().length === 0, '③ …also where it was finished while no hub ran', { left, landed: v.now() === next });
  const { w: x, t: y } = await begun(), late = x.make(AGAIN); x.clock.ahead = AGAIN.MOST_MS + 1000; await late.resume(); const none = x.fresh().length; await y.ends(next);
  ok(none === 0 && x.fresh().length === 0 && x.now() === signIn() && x.what() === 'unfinished', '③ …and one whose time ran out while no hub ran is taken away at the start, and that is said', { none, what: x.what() });
  const { w: y2, t: t2 } = await begun(); await t2.ends(next); y2.clock.ahead = 5 * 3600e3; await y2.make(AGAIN).resume();
  ok(y2.now() === next && y2.what() === 'same' && y2.fresh().length === 0, '③ …but one that was finished lands, however long no hub ran', { landed: y2.now() === next, what: y2.what() });
  // a press in the first seconds, before the hub has taken up what stood
  const early = async (mod) => { const { w, t, r } = await begun(), hub = w.make(mod), p = await hub.begin(w.id), at = { code: p.code || 'opened', fresh: w.fresh().join() === AGAIN.PREFIX + r.attempt }; await t.ends(next); return at; };
  const e1 = await early(AGAIN), e2 = await early(M.load(REL, anchored(SRC, 'await resume(); await look();', '', 'a press does not ask what stood'), 'early'));
  ok(e1.code === 'signin_open' && e1.fresh, '③ a press before that is told that one is open, and takes nothing away', e1); ok(e2.code === 'opened' && !e2.fresh, '③ RED CONTROL: a press that does not ask what stood throws the open one away', e2);
  // a stop between the rename and the end of the fresh folder
  const cut = async (mark) => { const { w, t, r } = await begun(); await t.ends(null, 0); if (mark) fs.writeFileSync(path.join(w.home, AGAIN.PREFIX + r.attempt, '.landing'), ''); await w.make(AGAIN).resume(); return { what: w.what(), lifted: w.lifted.length, fresh: w.fresh().length }; };
  const c1 = await cut(true), c2 = await cut(false);
  ok(c1.what === 'same' && c1.lifted === 1 && c1.fresh === 0 && c2.what === 'unmatched', '③ a stop right behind the landing reads as what it was, by the mark that stands before the rename; the same folder without it is one that names nobody', { c1, c2 }); }
{ // the account removed meanwhile, the program writing after that
  const w = await world(), r = await w.again.begin(w.id), t = await w.line(r.loginCmd); w.am.remove(w.id); await until(() => !w.again.standing().length && !fs.existsSync(w.home)); const homeGone = !fs.existsSync(w.home); await t.ends(signIn({ n: 6 })); const after = fs.existsSync(w.home);
  ok(homeGone && !after && w.notices.length === 0, '③ the account removed meanwhile: its folder goes with everything in it, and what the program writes there afterwards is taken away by the line it runs in', { homeGone, after });
  const plain = (dir) => `CODEX_HOME="${dir}" codex login --device-auth`, h = (b) => { const real = HARNESSES.get(b); return b === 'codex' ? { ...real, creds: { ...real.creds, folderIdentityOf: real.creds.folderIdentityOf, seedDir: (d) => real.creds.seedDir(d), signInAgain: { command: plain } } } : real; };
  const v = await world({ harness: h }), rr = await v.again.begin(v.id), tt = await v.line(rr.loginCmd); v.am.remove(v.id); await until(() => !v.again.standing().length && !fs.existsSync(v.home)); await tt.ends(signIn({ n: 6 }));
  ok(fs.existsSync(path.join(v.home, AGAIN.PREFIX + rr.attempt, 'auth.json')), '③ RED CONTROL: the vendor\'s program run bare leaves a whole sign-in behind, in the folder of an account that is no more'); }

// ── ④ two presses ──
{ const w = await world(), [a, b] = await Promise.all([w.again.begin(w.id), w.again.begin(w.id)]), third = await w.again.begin(w.id);
  ok([a, b].filter((x) => x.ok).length === 1 && [a, b].find((x) => !x.ok).code === 'signin_open' && third.code === 'signin_open' && third.at > 0 && w.fresh().length === 1, '④ two presses at once are one, and a later one is told that a sign-in is open', { a: a.ok || a.code, b: b.ok || b.code, third: third.code });
  const first = [a, b].find((x) => x.ok), t = await w.line(first.loginCmd), wrong = await w.again.begin(w.id, { over: 'aaaaaaaaaaaa' }), over = await w.again.begin(w.id, { over: first.attempt }), n = w.fresh(); await t.ends(signIn({ n: 7 })); await sleep(60);
  ok(third.attempt === first.attempt && wrong.code === 'signin_open' && over.ok && n.length === 1 && n[0] === AGAIN.PREFIX + over.attempt && w.fresh().join() === n.join() && w.now() === signIn() && w.notices.length === 0, '④ started over, by the name of the one it ends, the first one counts for nothing, though it is finished after that; the second one stands', { wrong: wrong.code, n, now: w.fresh() });
  const t2 = await w.line(over.loginCmd); await t2.ends(signIn({ n: 8 })); await until(() => w.now() === signIn({ n: 8 })); ok(w.now() === signIn({ n: 8 }), '④ …and lands');
  const v = await world({ lookMs: 600e3 }), one = await v.again.begin(v.id), u = await v.line(one.loginCmd); await u.ends(signIn({ n: 9 })); const late = await v.again.begin(v.id, { over: one.attempt });
  ok(late.code === 'signin_done' && v.now() === signIn({ n: 9 }) && v.fresh().length === 0, '④ …but where the first one was finished since the hub looked last, it lands and no second one is opened', { late: late.code || 'opened', landed: v.now() === signIn({ n: 9 }) }); }

// ── ⑤ it is no account ──
{ const w = await world(), rows = w.am.list().accounts.map((a) => a.id).sort().join(), r = await w.again.begin(w.id), during = w.am.list().accounts.map((a) => a.id).sort().join();
  ok(r.ok && rows === during && w.am.poolMembers(w.P).length === 2 && !JSON.stringify(w.am.list()).includes(AGAIN.PREFIX), '⑤ while it stands no list names it: the accounts and the pool\'s members are the ones there were'); }

// ── ⑥ the hub asks nobody ──
{ const code = SRC.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
  ok(!/\bfetch\b|https?:|child_process|spawn|exec|sendChat|continue\w*\(|probe/i.test(code.replace(/\bcontinue;/g, '')), '⑥ the module starts no program and asks nobody anything: it reads and moves files of one folder');
  const routes = read('src/server/account-usage-routes.js'), at = routes.indexOf("const signInAgain = require('./signin-again.js').create({"), bit = routes.slice(at, routes.indexOf('\n});\n\n// ── Isolated-home logins', at));
  const line = bit.slice(bit.indexOf('signedIn: (id, first) => {'), bit.indexOf('\n', bit.indexOf('signedIn: (id, first) => {'))).replace(/^signedIn: /, '').replace(/,$/, ''), lands = (first) => { const did = []; new Function('engine', 'sweepLoginExpiry', 'wakeOnLoginSuccess', `return (${line});`)({ noteSignedIn: () => did.push('lifts') }, () => did.push('sweeps'), (_id, fin) => did.push(`wakes ${fin.name}`))('cxs-made-up', first); return did.join(); };
  ok(at > 0 && lands(null) === 'lifts' && lands({ loggedIn: true, name: 'Made Up Work' }) === 'sweeps,wakes Made Up Work', '⑥ behind a landing its route lifts the refusal alone: no usage is read, no waiting conversation is continued; behind an account\'s first it does what «Add» always did', [lands(null), lands({ loggedIn: true, name: 'x' })]);
  ok(bit.includes('signInAgain.resume()'), '⑦ a new start of the hub takes up what stood (who may press: test-pool-signed-in-again ⑨, over the real routes)');
  // the routes do without either in silence (`= () => 0`), and then no other page would hear how a sign-in ended
  const srv = read('server.js'), owes = (t) => { const i = t.indexOf("require('./src/server/account-usage-routes.js').create({"), lit = t.slice(i, t.indexOf('\n});', i)); return ['serverNotice: (...a) => serverNotice(...a)', 'openPages: () => [...wss.clients].filter('].filter((x) => !lit.includes(x)).map((x) => x.split(':')[0]); };
  ok(owes(srv).join() === '' && owes(anchored(srv, 'openPages: () => [...wss.clients].filter(', 'openPagesNot: () => [...wss.clients].filter(', 'no count of the pages')).join() === 'openPages' && owes(anchored(srv, 'liveAccountIdSet: (...a) => liveAccountIdSet(...a), serverNotice: (...a) => serverNotice(...a),', 'liveAccountIdSet: (...a) => liveAccountIdSet(...a),', 'no notice')).join() === 'serverNotice', '⑨ the hub hands its routes the notice and the count of its open pages; RED: either one left out is named', owes(srv)); }

// ── ⑦ an account that has no such sign-in ──
{ const w = await world(), claude = w.am.createSubscription({ name: 'Made Up Claude' }).id, seen = []; for (const x of [claude, w.P, 'sub-nobody']) seen.push((await w.again.begin(x)).code);
  ok(seen.join() === 'signin_no_door,signin_no_door,signin_no_door', '⑦ an account of another harness, a pool and an account that does not exist have no such door', seen); }
// ── ⑧ what could not be read is no answer ──
{ const next = signIn({ n: 2 }), copy = (tag, from, to) => M.load(REL, anchored(SRC, from, to, tag), tag.replace(/\W+/g, '-'));
  const step = async (o, act) => { const w = await world(o), r = await w.again.begin(w.id); await act(w, r); return w; }, beats = () => sleep(120);   // eight looks of the module
  const endless = async (mod) => { let mid = null; const w = await step({ mod }, async (w, r) => { w.leaves(r.attempt, { auth: next, end: '' }); await beats(); mid = { fresh: w.fresh().length, what: w.what() }; if (mid.fresh) w.leaves(r.attempt, { end: '0\n' }); await until(() => w.notices.length); }); return { mid, landed: w.now() === next, what: w.what() }; };
  const e = await endless(AGAIN), er = await endless(copy('an empty word is an end', 'if (!/^\\d+$/.test(code)) {', 'if (false) {'));
  ok(e.mid.fresh === 1 && e.mid.what === '' && e.landed, '⑧ the end\'s word is not written yet: it is no end; written, it is', e); ok(!er.landed && er.what === 'unfinished', '⑧ RED CONTROL: read as an end it throws a finished sign-in away', er);
  const torn = async (mod) => { const w = await step({ mod }, async (w, r) => { w.leaves(r.attempt, { auth: next.slice(0, 40), end: '0' }); await beats(); if (w.fresh().length) w.leaves(r.attempt, { auth: next }); await until(() => w.notices.length); }); return { landed: w.now() === next, what: w.what() }; };
  const old = async () => { const w = await step({}, async (w, r) => { const was = w.now(); fs.writeFileSync(w.file, was.slice(0, 60)); w.leaves(r.attempt, { auth: next, end: '0' }); await beats(); w.held = w.notices.length === 0 && w.fresh().length === 1; fs.writeFileSync(w.file, was); await until(() => w.notices.length); }); return { waited: w.held, landed: w.now() === next, what: w.what() }; };
  const t1 = await torn(AGAIN), t2 = await torn(copy('half a file names nobody', "return { unread: 'half-written' };", 'return { who: null };')), o1 = await old();
  ok(t1.landed && t1.what === 'same' && o1.waited && o1.landed, '⑧ half a file, the new one or the old one (a running program that renews it writes in place), is read again until it is whole', { t1, o1 }); ok(!t2.landed && t2.what === 'unmatched', '⑧ RED CONTROL: taken as one that names nobody, the finished sign-in is thrown away', t2);
  const never = await step({ readMs: 60 }, async (w, r) => { const d = w.leaves(r.attempt, { end: '0' }); fs.mkdirSync(path.join(d, 'auth.json')); await until(() => w.notices.length); }), stays = await step({ readMs: 60 }, async (w, r) => { w.leaves(r.attempt, { auth: '{', end: '0' }); await until(() => w.notices.length); });
  ok(never.what() === 'unplaced' && never.notices[0].text.includes('(EISDIR)') && stays.what() === 'unmatched' && never.now() === signIn() && stays.now() === signIn(), '⑧ …and where it stays so, that is an end, said with the disk\'s own word or as one that could not be matched; the old one stands', { never: never.notices[0], stays: stays.what() });
  // the accounts held: none can be looked up
  const hold = (w) => { const own = { get: w.am.get, list: w.am.list, held: w.am.held }; w.am.get = () => null; w.am.list = () => ({ accounts: [] }); w.am.held = () => ({ why: 'made up' }); return () => Object.assign(w.am, own); };
  const kept = async (mod) => { const w = await world({ mod }), r = await w.again.begin(w.id), lift = hold(w); w.leaves(r.attempt, { auth: next, end: '0' }); await beats(); const mid = w.fresh().length, says = await w.again.outcome(w.id, r.attempt); lift(); await until(() => w.notices.length, mid ? 8000 : 60); return { mid, open: !!(says && says.open), landed: w.now() === next }; };
  const h1 = await kept(AGAIN), h2 = await kept(copy('a hold is not asked', "const held = () => {", "const held = () => false; const heldOnce = () => {"));
  ok(h1.mid === 1 && h1.open && h1.landed, '⑧ while the accounts are held nothing is judged and nothing taken away; at the lift the finished sign-in lands', h1); ok(h2.mid === 0 && !h2.landed, '⑧ RED CONTROL: an account that cannot be looked up, read as one that was removed, takes the finished sign-in with it', h2);
  const GONE = copy('that hub is gone', 'if (!wait || (timer && due <= now() + wait)) return;', 'return;'), w = await world({ mod: GONE }), r = await w.again.begin(w.id); w.leaves(r.attempt, { auth: next, end: '0' }); const lift = hold(w), hub = w.make(AGAIN); await hub.resume(); await beats(); const mid = { fresh: w.fresh().length, standing: hub.standing().length }; lift(); await until(() => w.now() === next && !w.fresh().length);
  ok(mid.fresh === 1 && mid.standing === 0 && w.now() === next, '⑧ a hub that starts while they are held takes up what stood when the hold is over', { mid, landed: w.now() === next });
  // a new start of the hub on a disk that does not answer: the fresh folder is there, finished, and cannot be looked at
  const own = { readFile: fs.promises.readFile, readdir: fs.promises.readdir, open: fs.promises.open }; let broken = null, word = 'EIO', asked = 0; for (const k of ['readFile', 'readdir']) fs.promises[k] = function (p, ...a) { return broken && String(p).endsWith(broken) ? (asked++, Promise.reject(Object.assign(new Error('a placed failure'), { code: word }))) : own[k].call(this, p, ...a); };
  const starts = async (mod, what, { late = false, landing = false, readMs = undefined } = {}) => { const w = await world({ mod: GONE, readMs }), r = await w.again.begin(w.id), d = w.leaves(r.attempt, landing ? { end: '0' } : { auth: next, end: '0' }); if (landing) { fs.writeFileSync(w.file, next); fs.writeFileSync(path.join(d, '.landing'), ''); }
    broken = what === 'the folder' ? path.basename(w.home) : what; if (late) w.clock.ahead = AGAIN.MOST_MS + 1000; const hub = w.make(mod); await hub.resume(); await beats();
    const mid = { fresh: w.fresh().length, said: w.what(), press: await hub.begin(w.id).then((x) => [x.code || 'opened', x.attempt === r.attempt ? 'that one' : x.attempt].join()), asks: J(await hub.outcome(w.id, r.attempt)), lines: w.log.filter((l) => l.includes('could not be read')).length }; broken = null; await hub.look(); await hub.look(); return { mid, landed: w.now() === next, what: w.what() }; };
  const J = JSON.stringify, HELD = (x, name) => x.mid.fresh === 1 && x.mid.said === '' && x.mid.press === (name === 'unread' ? 'signin_left,' : 'signin_open,') + name && x.mid.asks === J({ open: true }) && x.landed && x.what === 'same';
  const s1 = await starts(AGAIN, '.begun'), s2 = await starts(AGAIN, 'the folder'), s3 = await starts(AGAIN, '.ended', { late: true }), s4 = await starts(AGAIN, '.landing', { landing: true }), s5 = await starts(AGAIN, 'auth.json', { readMs: 40 });
  ok(HELD(s1, 'unread') && HELD(s2, 'unread') && s1.mid.lines === 1 && s2.mid.lines === 1, '⑧ a new start of the hub, and what a sign-in left cannot be read (its mark, or the whole folder): nothing is taken away, a press is told that nobody can look now, the page that asks that it is open, one line says why; it is asked again, and lands', { s1, s2 });
  ok(HELD(s3, 'that one') && HELD(s4, 'that one') && HELD(s5, 'that one'), '⑧ …so where the word of its end cannot be read though its time is over, where the mark of a landing cannot, and where the sign-in itself cannot for longer than a running hub would ask', { s3, s4, s5 });
  { const w = await world({ mod: GONE }), r = await w.again.begin(w.id); w.leaves(r.attempt, { auth: next, end: '0' }); broken = '.begun'; const hub = w.make(AGAIN); await hub.resume(); const over = await hub.begin(w.id, { over: 'unread' }), left = w.fresh().join(); broken = null;
    ok(over.ok && left === AGAIN.PREFIX + over.attempt, '⑧ …and a person who starts over is not held up by one that nobody can read: it goes, and a new one stands', { over: over.code || 'opened', left }); }
  { const w = await world(), was = w.now(); broken = 'auth.json'; const r = await w.again.begin(w.id); broken = null; ok(r.code === 'signin_unread' && r.why === 'EIO' && w.now() === was && w.fresh().length === 0, '⑧ a press while the old sign-in cannot be read is told that, not that it names nobody', r); }
  // the last steps before the rename: a disk that has no more room for an open file, for a moment
  const full = async (mod) => { const w = await world({ mod }), r = await w.again.begin(w.id); fs.promises.open = () => Promise.reject(Object.assign(new Error('a placed failure'), { code: 'EMFILE' })); w.leaves(r.attempt, { auth: next, end: '0' }); await w.again.look(); await w.again.look(); const mid = { fresh: w.fresh().length, what: w.what() }; fs.promises.open = own.open; await w.again.look(); await w.again.look(); return { mid, landed: w.now() === next, what: w.what() }; };
  const f1 = await full(AGAIN), f2 = await full(copy('a refusal of the disk is an end', '} catch (e) { return notYet(\'step\', codeOf(e)); }', "} catch (e) { return finish(id, st, 'unplaced', { code: codeOf(e) }); }"));
  ok(f1.mid.fresh === 1 && f1.mid.what === '' && f1.landed && f1.what === 'same', '⑧ the disk refuses the last step before the rename for a moment: tried again, it lands', f1); ok(!f2.landed && f2.what === 'unplaced', '⑧ RED CONTROL: taken for an end, a finished sign-in is thrown away for it', f2);
  const x1 = await starts(copy('unread is not begun', 'if (b.unread) { why = b.unread; break; } ', ''), '.begun'), x2 = await starts(copy('unread is an empty folder', "if (codeOf(e) !== 'ENOENT') return { unread: codeOf(e) }; ", ''), 'the folder'), x3 = await starts(copy('unread is no end', ' && !end.unread', ''), '.ended', { late: true }), x4 = await starts(copy('unread is no landing', ' || before.unread || mark.unread;', ' || before.unread;'), '.landing', { landing: true }), x5 = await starts(copy('a start waits no longer', '(st.left && what !== \'half-written\' ? mostMs : readMs)', 'readMs'), 'auth.json', { readMs: 40 });
  ok(!x1.landed && x1.mid.fresh === 0 && x2.what === '' && !x2.landed && !x3.landed && x3.what === 'unfinished' && x4.what === 'unmatched' && !x5.landed && x5.what === 'unplaced', '⑧ RED CONTROLS: each taken for «not there», a finished sign-in is thrown away, forgotten, called unfinished, or called one of nobody\'s; and one asked for no longer than in a running hub is given up', { x1, x2, x3, x4, x5 });
  // what lasts is one trouble at every look, not the first of several
  const LAW = '!s || s.what !== what || s.look < looks - 1';
  const twice = async (mod) => { const w = await world({ mod: GONE }), r = await w.again.begin(w.id), was = w.now(); w.leaves(r.attempt, { auth: next, end: '0' }); broken = 'auth.json'; const hub = w.make(mod); await hub.resume(); w.clock.ahead = 5 * 60e3; broken = null; fs.writeFileSync(w.file, was.slice(0, 60)); await hub.look(); await hub.look(); const mid = w.what(); fs.writeFileSync(w.file, was); await hub.look(); await hub.look(); return { mid, landed: w.now() === next, what: w.what() }; };
  const between = async (mod) => { const w = await world({ mod }), r = await w.again.begin(w.id); w.leaves(r.attempt, { auth: next, end: '0' }); broken = 'auth.json'; await w.again.look(); await w.again.look(); broken = '.ended'; await w.again.look(); await w.again.look(); w.clock.ahead = 5 * 60e3; await w.again.look(); broken = 'auth.json'; await w.again.look(); const mid = w.what(); broken = null; await w.again.look(); await w.again.look(); return { mid, landed: w.now() === next, what: w.what() }; };
  const t3 = await twice(AGAIN), t4 = await between(AGAIN), t5 = await twice(copy('one clock for every trouble', LAW, '!s || s.look < looks - 1')), t6 = await between(copy('a clock that never starts anew', LAW, '!s || s.what !== what'));
  ok([t3, t4].every((x) => x.mid === '' && x.landed && x.what === 'same'), '⑧ five minutes of a silent disk and one half-written moment behind them, or two silent moments five minutes apart: each trouble has its own minute, and the sign-in lands', { t3, t4 });
  ok(!t5.landed && t5.what === 'unmatched' && !t6.landed && t6.what === 'unplaced', '⑧ RED CONTROLS: counted from the first trouble of any kind, or through the looks at which there was none, a finished sign-in is thrown away', { t5, t6 });
  // «start over» on one that nobody could look at, and that is found finished in that very press
  const overDone = async (mod) => { const w = await world({ mod: GONE }), r = await w.again.begin(w.id); w.leaves(r.attempt, { auth: next, end: '0' }); broken = '.begun'; const hub = w.make(mod); await hub.resume(); const first = await hub.begin(w.id); broken = null; const p = await hub.begin(w.id, { over: first.attempt }); return { first: [first.code, first.why].join(), then: p.code || 'opened', landed: w.now() === next, fresh: w.fresh().length }; };
  const o3 = await overDone(AGAIN), o4 = await overDone(copy('its own name alone', '(last.attempt === over || over === UNREAD)', 'last.attempt === over'));
  ok(J(o3) === J({ first: 'signin_left,EIO', then: 'signin_done', landed: true, fresh: 0 }), '⑧ started over where nobody could look, and found finished in that press: it lands, and no second terminal is opened', o3); ok(o4.then === 'opened' && o4.landed, '⑧ RED CONTROL: compared by its name alone, a new one is opened beside the one that has just landed', o4);
  // the account's own file, torn for good
  const torn3 = async (mod) => { const w = await world({ mod }); fs.writeFileSync(w.file, w.now().slice(0, 60)); return (await w.again.begin(w.id)).code; }, n1 = await torn3(AGAIN), n2 = await torn3(copy('torn is unread', "if (old.unread && old.unread !== 'half-written') return", 'if (old.unread) return'));
  ok(n1 === 'signin_unmatched' && n2 === 'signin_unread', '⑧ an old sign-in that stays torn names nobody, so the way to add the account is said; RED: told as one that could not be read, no way out is named', { n1, n2 });
  // a folder that can never be listed
  const never2 = async (mod) => { const w = await world({ mod: GONE }), r = await w.again.begin(w.id); w.leaves(r.attempt, { auth: next, end: '0' }); broken = path.basename(w.home); const hub = w.make(mod); await hub.resume(); asked = 0; await beats(); const soon = asked; word = 'ESTALE'; w.clock.ahead = 6 * 60e3; await hub.look(); await hub.look(); asked = 0; await beats(); const late = asked, lines = w.log.filter((l) => l.includes('could not be read')).length; word = 'EIO'; broken = null; w.clock.ahead += 61e3; await hub.look(); await hub.look(); return { soon: soon > 1, late, lines, landed: w.now() === next }; };
  const v1 = await never2(AGAIN), v2 = await never2(copy('as often as ever', 'next: now() - b.since > BLIND_MS ? now() + SLOW_MS : 0', 'next: 0')), v3 = await never2(copy('a line for each word', 'if (!b.said) log.warn(', 'if (b.why !== why) log.warn('));
  ok(v1.soon && v1.late === 0 && v1.lines === 1 && v1.landed, '⑧ a folder that nobody can list is asked at every look for five minutes and once a minute then, with one line in the journal whatever the disk says; when it can be listed again, what was finished lands', v1); ok(v2.late > 1 && v3.lines > 1, '⑧ RED CONTROLS: asked as often as ever, and a line for each new word of the disk', { v2, v3 });
  // …and a press for another account meanwhile is not left to that slow clock
  const other = async (mod, ends) => { const w = await world({ mod: GONE }), r = await w.again.begin(w.id); w.leaves(r.attempt, { auth: next, end: '0' }); broken = path.basename(w.home); const hub = w.make(mod); await hub.resume(); w.clock.ahead = 6 * 60e3; await hub.look(); await hub.look(); await beats(); const p = await hub.begin(w.other); fs.writeFileSync(path.join(w.am.codexSubDir(w.other), AGAIN.PREFIX + p.attempt, '.ended'), '1'); await ends(w); broken = null; return w.what(); };
  const w1 = await other(AGAIN, (w) => until(() => w.notices.length)), w2 = await other(copy('the slow clock stands', '(timer && due <= now() + wait)', 'timer'), beats);
  ok(w1 === 'unfinished' && w2 === '', '⑧ …and a sign-in that is begun for another account meanwhile is looked at as soon as ever; RED: behind the slow clock it waits for that', { w1, w2 });
  Object.assign(fs.promises, own); }

// ── ⑨ how it ended is heard ──
{ const heard = async (mod) => { const w = await world({ mod }), r = await w.again.begin(w.id); w.open.pages = 0; const open = await w.again.outcome(w.id, r.attempt); w.leaves(r.attempt, { auth: signIn({ user: 'user-two', email: 'two@example.test', n: 3 }), end: '0' }); await until(() => !w.fresh().length); await w.again.look(); const none = w.notices.length; w.open.pages = 1; await w.again.look(); await w.again.look(); return { w, r, open, none, said: w.notices.length }; };
  const x = await heard(AGAIN), red = await heard(M.load(REL, anchored(SRC, 'if (n > 0) e.told = true;', 'e.told = true;', 'said to nobody is said'), 'told')), a = await x.w.again.outcome(x.w.id, x.r.attempt), b = await x.w.again.outcome(x.w.id, x.r.attempt);
  ok(x.none === 0 && x.said === 1 && x.w.what() === 'another', '⑨ it ended while no page was open: it is said when the first one opens, once', { none: x.none, said: x.said }); ok(red.said === 0, '⑨ RED CONTROL: said to nobody and counted as said, nobody hears it', { said: red.said });
  ok(x.open.open === true && a.what === 'another' && a.key === x.w.notices[0].key && a.level === 2 && a.params.who === 'two@example.test' && JSON.stringify(a) === JSON.stringify(b), '⑨ the page that pressed asks: open while it is, then how it ended, under the notice\'s own key, as often as it asks', { open: x.open, a: { ...a, params: undefined } });
  const again = await x.w.again.begin(x.w.id); ok(again.ok && await x.w.again.outcome(x.w.id, x.r.attempt) === null && (await x.w.again.outcome(x.w.id, again.attempt)).open === true, '⑨ …and nothing any more behind the next press: that one counts for nothing'); }

// ── ⑩ the program, and a folder of any name ──
{ const odd = ' $x \\ `y` "q"', dir = path.join(ROOT, 'another bin' + odd), prog = path.join(dir, 'made-up-codex'); fs.mkdirSync(dir); fs.writeFileSync(path.join(dir, 'made-up-node'), '#!/bin/sh\necho beside > "$VS_HAND/beside"\n', { mode: 0o755 });
  fs.writeFileSync(prog, '#!/bin/sh\nmade-up-node\n' + fs.readFileSync(path.join(BIN, 'codex'), 'utf8').split('\n').slice(1).join('\n'), { mode: 0o755 });
  const one = async (p, sh = null) => { const w = await world({ folder: odd, prog: p }), r = await w.again.begin(w.id), t = await w.line(r.loginCmd, sh), up = t.up() === path.join(w.home, AGAIN.PREFIX + r.attempt); await t.ends(signIn({ n: 2 })); await until(() => w.notices.length); return { up, beside: fs.existsSync(path.join(HAND, 'beside')), landed: w.now() === signIn({ n: 2 }) }; };
  const own = await one(prog), gone = await one(path.join(dir, 'no-more')), bare = await one('codex');
  ok(own.up && own.beside && own.landed, '⑩ the line runs the program that the hub\'s conversations run, with what lies beside it first on the path, in a folder whose name holds a space, a quote, a dollar and a backtick', own);
  ok(gone.up && !gone.beside && gone.landed && bare.up && !bare.beside && bare.landed, '⑩ …and the one the terminal finds, where that one is gone or none is named', { gone, bare });
  // the terminal's `sh` is whichever the machine has
  const SHELLS = ['dash', 'bash', 'busybox'].map((name) => [name, ['/usr/bin/', '/bin/'].map((d) => d + name).find((f) => fs.existsSync(f))]), here = SHELLS.filter(([, f]) => f), not = SHELLS.filter(([, f]) => !f).map(([n]) => n), under = {};
  for (const [name, f] of here) { const d = path.join(ROOT, 'as-' + name); fs.mkdirSync(d); fs.symlinkSync(f, path.join(d, 'sh')); const x = await one(prog, d); under[name] = x.up && x.beside && x.landed; }
  ok(here.length > 0 && Object.values(under).every(Boolean), `⑩ the same line under ${here.map(([n]) => n).join(', ')}${not.length ? ` (not on this machine: ${not.join(', ')})` : ''}`, { under, not }); }
report('test-signin-again');
