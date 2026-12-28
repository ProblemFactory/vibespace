#!/usr/bin/env node
// test-key-remembered — A STORE'S KEY IS READ ONCE FOR MANY OPENINGS WHILE NO SECOND PASSWORD IS SET (lane bl-storage, the coordinator's r18809 follow; src/server/vault-engine.js keyRead,
// src/secret-box.js, src/accounts.js). The key lies in a plain file in the data folder, and every opening of a secret read it again on the hub's thread: with that folder on a drive
// that does not answer, the hub stood with it.
//   ① many openings, one read; with the drive gone the openings go on, and a sealing says why it cannot
//   ② another key file is put there under the running hub: a sealing takes it at once, an opening of what was sealed under it reads it once; the row's fact still looks at the file
//   ③ the set-up of the second password: what was remembered is zeros and gone, in the same turn; locked, nothing opens. «Is it locked» reads no file
//   ④ a sealing that no person waits for (主开发 r18989, a renewed sign-in) asks the file beside the loop and for a time only, and seals under what it just said; one read, however
//     many ask; the vault set up meanwhile, an error, a file that is gone
//   ⑤ a channel's renewed sign-in, through the real engine: not saved while the file does not say, told once, and saved with the next request that finds it
//   RED, each a copy: a sealing under the remembered key; a memory that outlives the set-up; a renewal sealed on the thread
// Every read of a key file goes through this suite's hand. Run: node scripts/test-key-remembered.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { untilFact } from './lib/disk-answers.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = scratchDir('remembered-key');
const { ok, report } = checker(), MC = mutantCopies('remembered-key', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const VE_SRC = read('src/server/vault-engine.js'), SB_SRC = read('src/secret-box.js'), SB0 = require(path.join(REPO, 'src/secret-box.js')), { AccountManager } = require(path.join(REPO, 'src/accounts.js'));

// the drive: how often a key file was read on the thread, and whether it answers
const LOOK_MS = 150;   // how long this suite's vaults wait for a look at a key file
const drive = { reads: 0, away: false, beside: 0, gate: null, error: null }, isKey = (p) => /[/\\]\.[a-z-]+-key$/.test(String(p));
{ const real = fs.readFileSync; fs.readFileSync = function (p, ...a) { if (isKey(p)) { drive.reads++; if (drive.away) throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); } return real.call(this, p, ...a); }; }
{ const real = fs.promises.readFile; fs.promises.readFile = async function (p, ...a) { if (isKey(p)) { drive.beside++; if (drive.gate) await drive.gate; if (drive.error) throw Object.assign(new Error('read'), { code: drive.error }); } return real.call(this, p, ...a); }; }
const shut = () => { let open; drive.gate = new Promise((r) => { open = r; }); return () => { drive.gate = null; open(); }; }, later = (p) => p.catch((e) => `${e.name}:${e.reason || e.code}`);
const readsOf = (fn) => { const n = drive.reads; const v = fn(); return { v, reads: drive.reads - n }; }, said = (fn) => { try { return fn(); } catch (e) { return `${e.name}:${e.reason || e.code}`; } };

/** a hub's data folder with its vault, not set up, and one store. `box`, `engine`: a copy with these lines as they were. `memory`: what the engine remembers, seen by this suite's hand */
let n = 0;
const hub = ({ box = null, engine = null } = {}) => {
  const dir = path.join(ROOT, `hub-${++n}`), tag = `h${n}`, slot = `__remembered${n}`; fs.mkdirSync(dir);
  const at = box ? MC.write('src/secret-box.js', anchored(SB_SRC, ...box, tag), `${tag}-box`) : path.join(REPO, 'src/secret-box.js'), SB = require(at);
  const seen = anchored(anchored(VE_SRC, '  const plain = new Map();', `  const plain = globalThis.${slot} = new Map();`, 'the suite sees the memory'), "const SB = require('../secret-box.js');", `const SB = require(${JSON.stringify(at)});`, 'its box');
  const vault = MC.load('src/server/vault-engine.js', engine ? engine.reduce((t, [from, to]) => anchored(t, from, to, tag), seen) : seen, `${tag}-engine`).create({ dataDir: dir, kdf: { N: 1024, r: 8, p: 1 }, log: { log() { }, warn() { } }, idleTimer: false, lookMs: LOOK_MS });
  const file = path.join(dir, '.integrations-key'), put = (key) => fs.writeFileSync(file, key.toString('hex'), { mode: 0o600 }), key = crypto.randomBytes(32); put(key);
  return { dir, SB, vault, file, key, put, box: SB.secretBox(file, { hasCiphertext: () => true }), memory: globalThis[slot] };
};

{
  console.log('① MANY OPENINGS, ONE READ');
  const h = hub(), blobs = ['one', 'two', 'three'].map((t) => SB0.encWith(h.key, t)), r = readsOf(() => blobs.map((b) => h.box.dec(b)).join());
  ok(r.v === 'one,two,three' && r.reads === 1 && h.memory.get('.integrations-key').equals(h.key), 'three secrets are opened and the key file is read once', r);
  drive.away = true; const all3 = () => blobs.map((b) => h.box.dec(b)).join(), gone = readsOf(all3), sealing = said(() => h.box.enc('four')), still = readsOf(all3); drive.away = false;
  ok(gone.v === 'one,two,three' && gone.reads === 0, 'the drive does not answer any more: they are opened, and nothing asks it', gone);
  ok(sealing === 'SecretBoxError:key-unreadable:EIO' && still.v === gone.v && still.reads === 0, 'a sealing asks for the file itself: refused by its name; what is remembered stays, for the openings behind it', { sealing, still });
  const A = Object.assign(Object.create(AccountManager.prototype), { _keyFile: path.join(h.dir, '.accounts-key'), _file: path.join(h.dir, 'accounts.json'), _state: { accounts: [] } });
  const sealed = A._enc('a made-up token'), many = readsOf(() => [1, 2, 3].map(() => A._dec(sealed)).join()); drive.away = true; const away = said(() => A._dec(sealed)); drive.away = false;
  ok(many.v === Array(3).fill('a made-up token').join() && many.reads === 0 && away === 'a made-up token', 'the accounts\' own key the same: sealed once, opened without a read, the drive gone too', { many, away });
}
{
  console.log('② ANOTHER KEY FILE UNDER THE RUNNING HUB');
  const swap = (h) => { const old = h.box.enc('of before'); h.box.dec(old); const key = crypto.randomBytes(32); h.put(key); return { old, key }; };
  const h = hub(), { old, key } = swap(h), under = SB0.encWith(key, 'sealed under the new one'), r = readsOf(() => said(() => h.box.dec(under))), after = readsOf(() => h.box.dec(under));
  ok(r.v === 'sealed under the new one' && r.reads === 1 && after.reads === 0, 'what was sealed under the other key: the remembered one fails, the file is read once, and it opens', { r, after });
  const lost = readsOf(() => said(() => h.box.dec(old))); ok(lost.v === 'SecretBoxError:bad-ciphertext' && lost.reads === 1, 'what no key opens any more is said as before, after one read', lost);
  const s = hub(), sw = swap(s), fresh = s.box.enc('new'), opens = said(() => SB0.decWith(sw.key, fresh)); ok(opens === 'new', 'a sealing takes the file\'s key at once', opens);
  const red = hub({ box: ['  const enc = (text) => withKey((k) => encWith(k, text));', '  const enc = (text) => withKey((k) => encWith(k, text), {});'] }), rw = swap(red), wrong = said(() => SB0.decWith(rw.key, red.box.enc('new'))); ok(wrong === 'SecretBoxError:bad-ciphertext', 'RED (a sealing under the remembered key): it is lost to the file\'s own', wrong);
  h.box.dec(under); fs.rmSync(h.file); const fact = h.box.refusal(), opened = said(() => h.box.dec(under)); ok(!!fact && fact.code === 'key-missing' && opened === 'sealed under the new one', 'the key file is removed: the row says so, and what this hub holds it still opens', { fact, opened });
}
{
  console.log('③ THE SECOND PASSWORD IS SET');
  const sets = async (engine) => {
    const h = hub({ engine }), blob = h.box.enc('a secret'); h.box.dec(blob); const kept = h.memory.get('.integrations-key'), before = kept.equals(h.key), up = await h.vault.setup('made up for a suite'), size = h.memory.size, zeros = kept.every((b) => b === 0);
    const open = said(() => h.box.dec(blob)); h.vault.lock(); const asked = readsOf(() => h.box.locked()), shut = said(() => h.box.dec(blob)); return { up: up.ok, before, size, zeros, open, locked: asked.v, asked: asked.reads, shut, left: h.memory.size };
  };
  const r = await sets(), wipes = '      forget(); dek = made.dek;', belt = "    if (st !== 'not_set_up') forget();\n", red = await sets([[wipes, '      dek = made.dek;'], [belt, '']]), half = await sets([[wipes, '      dek = made.dek;']]);
  ok(r.up && r.before && r.size === 0 && r.zeros && r.open === 'a secret', 'the remembered key is zeros and gone as the set-up answers; the secret opens from the vault', r);
  ok(r.locked === true && r.asked === 0 && r.shut === 'SecretBoxError:key-unreadable:vault_locked' && r.left === 0, 'locked: nothing opens, and the question whether it is locked reads no file', r);
  ok(half.size === 1 && half.left === 0, 'the belt: forgotten at the first question behind the set-up all the same', half);
  ok(red.size === 1 && red.left === 1 && red.zeros === false, 'RED (neither): the plain key stays in this process though the vault is locked', red);
  const h = hub(); ok(h.box.locked() === false && readsOf(() => h.box.locked()).reads === 0, 'not set up: not locked, no file read');
}
{
  console.log('④ A SEALING THAT NO PERSON WAITS FOR');
  const h = hub(), n0 = { ...drive }, one = await h.box.encBeside('renewed'), key = crypto.randomBytes(32); h.put(key); const two = await h.box.encBeside('renewed again');
  ok(SB0.decWith(h.key, one) === 'renewed' && SB0.decWith(key, two) === 'renewed again' && drive.reads === n0.reads && drive.beside === n0.beside + 2, 'under what the file says at that moment, another key put there too; nothing is read on the thread', { reads: drive.reads - n0.reads, beside: drive.beside - n0.beside });
  let open = shut(), ticks = 0; const beat = setInterval(() => { ticks++; }, 10), b0 = drive.beside, asked = await Promise.all([later(h.box.encBeside('a')), later(h.box.encBeside('b'))]), t = performance.now(), third = await later(h.box.encBeside('c')), quick = performance.now() - t, opens = said(() => h.box.dec(two)); clearInterval(beat);
  ok(asked.every((x) => x === 'SecretBoxError:key-unreadable:ETIMEDOUT') && ticks >= 5 && opens === 'renewed again', 'the file does not say in time: refused by its name, the loop went on, and what is stored opens', { asked, ticks, opens });
  ok(third === asked[0] && quick < LOOK_MS && drive.beside === b0 + 1, 'while that read still stands nobody waits behind it, and no second one is begun', { third, quick, reads: drive.beside - b0 });
  open(); let again = null; await untilFact(() => again, 'the read that ended', { step: async () => { const r = await later(h.box.encBeside('d')); if (!/^SecretBoxError/.test(r)) again = r; else await new Promise((n) => setTimeout(n, 5)); } }); ok(SB0.decWith(key, again) === 'd', 'it answers: the next one is sealed', again);
  drive.error = 'EIO'; const n1 = drive.reads, eio = await later(h.box.encBeside('e')); drive.error = null; ok(eio === 'SecretBoxError:key-unreadable:EIO' && drive.reads === n1, 'an error is said as it is, and the thread does not ask once more', eio);
  open = shut(); const during = h.box.encBeside('sealed as the vault was set up'), up = await h.vault.setup('made up for a suite'); open(); const kept = await during; ok(up.ok && said(() => h.box.dec(kept)) === 'sealed as the vault was set up', 'the second password is set meanwhile: it is sealed under the vault\'s own', kept);
  const g = hub(); fs.rmSync(g.file); const gone = await later(g.box.encBeside('f')); ok(gone === 'SecretBoxError:key-missing', 'the key file is gone: the law\'s own word, and no new key', gone);
  const red = hub({ box: ["r = v && typeof v.look === 'function' ? await v.look(path.basename(keyFile), { keyFile }) : null;", 'r = null;'] }), n2 = drive.reads; await red.box.encBeside('g'); ok(drive.reads === n2 + 1, 'RED (the release\'s way): the file is read on the thread');
}
{
  console.log('⑤ A CHANNEL\'S RENEWED SIGN-IN'); const awake = setInterval(() => { }, 500);   // (while a read stands, nothing else holds this process)
  const dir = path.join(ROOT, 'channels-hub'), turn = path.join(ROOT, 'turn'), quiet = { log() { }, warn() { }, error() { } }, todos = []; fs.mkdirSync(dir); process.env.VIBESPACE_CHANNELS_FAKE_ROTATE = turn;   // (the stand-in vendor renews the sign-in that file names: src/channels/fake.js)
  const vault = require(path.join(REPO, 'src/server/vault-engine.js')).create({ dataDir: dir, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, lookMs: LOOK_MS });
  const userTodos = { add(key, it) { const id = `t${todos.length}`; todos.push({ ...it, id, sessionKey: key, status: 'open' }); return { id }; }, get: (id) => todos.find((x) => x.id === id) || null, setStatus(id, status) { const x = todos.find((y) => y.id === id); if (x) x.status = status; return x || null; } };
  const eng = require(path.join(REPO, 'src/server/channels-engine.js')).create({ dataDir: dir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => { }, log: quiet, userTodos }), held = () => { const a = eng.store.adapters.live().adapters.find((x) => x.id === 'fake-poll').auth || {}; return a.tokenEnc ? JSON.parse(SB0.secretBox(path.join(dir, '.channels-key')).dec(a.tokenEnc)).refresh_token : null; }, mine = () => todos.filter((x) => /its refreshed sign-in is not saved yet/.test(x.text));
  await eng.pass('fake-poll', { force: true }); fs.writeFileSync(turn, 'first'); await eng.pass('fake-poll'); const first = held();
  const open = shut(), n = drive.reads; fs.writeFileSync(turn, 'second'); await eng.pass('fake-poll'); await eng.pass('fake-poll'); const during = { held: held(), told: mine().length, state: mine().map((x) => x.status).join(), i18n: !!(mine()[0] && mine()[0].i18n), reads: drive.reads - n };
  ok(first === 'first' && during.held === 'first' && during.told === 1 && during.state === 'open' && during.i18n && during.reads === 0, 'the file does not say: the renewed sign-in is owed, told once over two requests, and nothing read the file on the thread', { first, ...during });
  open(); fs.rmSync(turn); await eng.pass('fake-poll'); await eng.store.adapters.landed(); await new Promise((r) => setImmediate(r)); const other = mine()[0].status; ok(other === 'open', 'another write of the accounts\' file lands: the item stays, for the sign-in is not in it', other);
  fs.writeFileSync(turn, 'second'); await eng.pass('fake-poll'); await untilFact(() => mine()[0].status === 'done', 'the item\'s end').catch(() => { }); ok(held() === 'second' && mine()[0].status === 'done' && mine().length === 1, 'the next request saves it, and the item goes', { held: held(), status: mine()[0].status });
  clearInterval(awake); eng.stop(); vault.stop?.(); delete process.env.VIBESPACE_CHANNELS_FAKE_ROTATE;
}
report();
