#!/usr/bin/env node
// test-key-remembered — A STORE'S KEY IS READ ONCE FOR MANY OPENINGS WHILE NO SECOND PASSWORD IS SET (lane bl-storage, the coordinator's r18809 follow; src/server/vault-engine.js keyRead,
// src/secret-box.js, src/accounts.js). The key lies in a plain file in the data folder, and every opening of a secret read it again on the hub's thread: with that folder on a drive
// that does not answer, the hub stood with it.
//   ① many openings, one read; with the drive gone the openings go on, and a sealing says why it cannot; only the key of a store that opens by it is kept
//   ② another key file is put there under the running hub: a sealing takes it at once, an opening of what was sealed under it reads it once, the accounts' too; one that is gone or
//     cut, once a sealing has met it, is said by every opening behind it
//   ③ no plain key stays where that state ends, zeros in the same turn: the set-up of the second password, one that ends half-way, a record that an unlock finds. «Is it locked»
//     reads no file
//   ④ a sealing that no person waits for (主开发 r18989, a renewed sign-in) asks the file beside the loop and for a time only, and seals under what it just said; one read, however
//     many ask, but none that began long before the question; the vault set up meanwhile, an error, a file that is gone. Gone, cut, or another key while one is remembered: refused,
//     and the memory stays as it is
//   ⑤ a channel's renewed sign-in, through the real engine: not saved while the file does not say, told once, and saved with the next request that finds it. What a person did
//     meanwhile (a sign-out, another sign-in) stands over a write that waited; the item goes with the sign-in it speaks of, and says «saved» of none that was not. What is owed lives in
//     the adapter that asked: the account disabled, or leaving, has no item that nobody would end
//   ⑥ a key file that is gone, or is another, is said by every store, though what is stored opens on: the accounts, the integrations, a channel that never renews (on its row: no pass
//     fails), the storages. The question behind it: one file at a time, for a time only. A hub that began over another's key file takes the right one as it is put back
//   RED, each a copy: a sealing under the remembered key; a memory that outlives each of the three ends; a renewal sealed on the thread; an old read joined; a write that does not
//     ask what came meanwhile; a refusal's word that an opening from memory takes away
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
const CE = 'src/server/channels-engine.js', IS = 'src/server/integration-store.js', VE_SRC = read('src/server/vault-engine.js'), SB_SRC = read('src/secret-box.js'), SB0 = require(path.join(REPO, 'src/secret-box.js')), { AccountManager } = require(path.join(REPO, 'src/accounts.js'));

// the drive: how often a key file was read on the thread, and whether it answers
const LOOK_MS = 150;   // how long a vault waits for a look at a key file in the legs where the file is late; five seconds in every other
const drive = { reads: 0, away: false, beside: 0, out: 0, gate: null, error: null }, isKey = (p) => /[/\\]\.[a-z-]+-key$/.test(String(p));
{ const real = fs.readFileSync; fs.readFileSync = function (p, ...a) { if (isKey(p)) { drive.reads++; if (drive.away) throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); } return real.call(this, p, ...a); }; }
{ const real = fs.promises.readFile; fs.promises.readFile = async function (p, ...a) { if (!isKey(p)) return real.call(this, p, ...a); drive.beside++; drive.out++; try { const r = await real.call(this, p, ...a).then((v) => ({ v }), (e) => ({ e })); if (drive.gate) await drive.gate; if (drive.error) throw Object.assign(new Error('read'), { code: drive.error }); if (r.e) throw r.e; return r.v; } finally { drive.out--; } }; }   // (it says what lay there as it was asked)
const shut = () => { let open; drive.gate = new Promise((r) => { open = r; }); return () => { drive.gate = null; open(); }; }, later = (p) => p.catch((e) => `${e.name}:${e.reason || e.code}`), calm = () => untilFact(() => !drive.out, 'the reads that were out');
const readsOf = (fn) => { const n = drive.reads; const v = fn(); return { v, reads: drive.reads - n }; }, said = (fn) => { try { return fn(); } catch (e) { return `${e.name}:${e.reason || e.code}`; } };

/** a hub's data folder with its vault, not set up, and one store. `box`, `engine`: a copy with these lines as they were. `memory`: what the engine remembers, seen by this suite's hand */
let n = 0;
const hub = ({ box = null, engine = null, look = 5000, join, fault = null } = {}) => {
  const dir = path.join(ROOT, `hub-${++n}`), tag = `h${n}`, slot = `__remembered${n}`; fs.mkdirSync(dir);
  const at = box ? MC.write('src/secret-box.js', anchored(SB_SRC, ...box, tag), `${tag}-box`) : path.join(REPO, 'src/secret-box.js'), SB = require(at);
  const seen = anchored(anchored(VE_SRC, '  const plain = new Map();', `  const plain = globalThis.${slot} = new Map();`, 'the suite sees the memory'), "const SB = require('../secret-box.js');", `const SB = require(${JSON.stringify(at)});`, 'its box');
  const vault = MC.load('src/server/vault-engine.js', engine ? engine.reduce((t, [from, to]) => anchored(t, from, to, tag), seen) : seen, `${tag}-engine`).create({ dataDir: dir, kdf: { N: 1024, r: 8, p: 1 }, log: { log() { }, warn() { } }, idleTimer: false, lookMs: look, ...(join ? { lookJoinMs: join } : {}), ...(fault ? { faultAt: fault } : {}) });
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
  ok(many.v === Array(3).fill('a made-up token').join() && many.reads === 1 && away === 'a made-up token', 'the accounts\' own key the same: opened three times with one read, the drive gone too', { many, away });
  const other = path.join(h.dir, '.app-secrets-key'); fs.writeFileSync(other, crypto.randomBytes(32).toString('hex')); const asked = SB0.lawfulKey(other, { hasCiphertext: () => true }); ok(asked.ok && !h.memory.has('.app-secrets-key') && h.memory.size === 2, 'the key of a store that never opens by it is not kept', [...h.memory.keys()]);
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
  const met = []; for (const cut of [null, 'zz']) { const g = hub(), blob = g.box.enc('x'); g.box.dec(blob); if (cut) fs.writeFileSync(g.file, cut); else fs.rmSync(g.file); met.push([said(() => g.box.enc('y')), said(() => g.box.dec(blob)), g.memory.size]); }
  ok(JSON.stringify(met) === JSON.stringify([['SecretBoxError:key-missing', 'SecretBoxError:key-missing', 0], ['SecretBoxError:key-malformed', 'SecretBoxError:key-malformed', 0]]), 'gone, or cut: a sealing is refused by the name of it, and so is every opening behind it', met);
  const as = (dir) => Object.assign(Object.create(AccountManager.prototype), { _keyFile: path.join(dir, '.accounts-key'), _file: path.join(dir, 'accounts.json'), _state: { accounts: [] } }), away = path.join(ROOT, 'another-hub'), k2 = hub(), A = as(k2.dir), B = as(away); fs.mkdirSync(away); A._dec(A._enc('of before'));
  const theirs = B._enc('sealed by another hub'); fs.copyFileSync(B._keyFile, A._keyFile); const swapped = readsOf(() => said(() => A._dec(theirs))); ok(swapped.v === 'sealed by another hub' && swapped.reads === 1, 'the accounts the same: another hub\'s key file is put there, and what it sealed opens after one read', swapped);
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
  const holds = (h) => { h.box.dec(h.box.enc('a secret')); return h.memory.get('.integrations-key'); }, left = (h, kept, r) => ({ code: r.code, state: h.vault.state(), size: h.memory.size, zeros: kept.every((b) => b === 0) }), gone = (r, code) => r.code === code && r.state === 'locked' && r.size === 0 && r.zeros;
  const theirs = hub(); await theirs.vault.setup('of another hub'); const found = async (engine) => { const h = hub({ engine }), kept = holds(h); fs.copyFileSync(path.join(theirs.dir, 'vault.json'), path.join(h.dir, 'vault.json')); return left(h, kept, await h.vault.unlock('not that one')); };
  const f = await found(), fRed = await found([["{ load(); if (setUp()) forget(); }   // a record that was put there", '{ load(); }   // a record that was put there']]); ok(gone(f, 'wrong_password'), 'a record put there under the running hub, found by an unlock: nothing plain is left as that answers', f); ok(fRed.state === 'locked' && fRed.size === 1 && !fRed.zeros, 'RED (not wiped there): the key stays in a locked vault', fRed);
  const half2 = async (engine) => {   // the second key file cannot be sealed, and the first cannot be put back: the record keeps both
    const real = fs.writeFileSync, h = hub({ engine, fault: (step, name) => { if (step !== 'shred' || name !== '.integrations-key') return; fs.writeFileSync = (p, ...a) => { if (path.basename(String(p)) === '.accounts-key') throw Object.assign(new Error('ENOSPC'), { code: 'ENOSPC' }); return real(p, ...a); }; throw Object.assign(new Error('the seal'), { code: 'EIO' }); } });
    fs.writeFileSync(path.join(h.dir, '.accounts-key'), crypto.randomBytes(32).toString('hex'), { mode: 0o600 }); const kept = holds(h); let r; try { r = await h.vault.setup('made up for a suite'); } finally { fs.writeFileSync = real; } return left(h, kept, r); };
  const half3 = await half2(), hRed = await half2([['if (lost.length) { load(); if (setUp()) forget(); }', 'if (lost.length) { load(); }']]); ok(gone(half3, 'migration_failed'), 'a set-up that ends half-way with its record kept: the same', half3); ok(hRed.state === 'locked' && hRed.size === 1 && !hRed.zeros, 'RED (not wiped there)', hRed);
}
{
  console.log('④ A SEALING THAT NO PERSON WAITS FOR');
  const h = hub(), n0 = { ...drive }, one = await h.box.encBeside('renewed'), key = crypto.randomBytes(32); h.put(key); const two = await h.box.encBeside('renewed again');
  ok(SB0.decWith(h.key, one) === 'renewed' && SB0.decWith(key, two) === 'renewed again' && drive.reads === n0.reads && drive.beside === n0.beside + 2, 'under what the file says at that moment, another key put there too; nothing is read on the thread', { reads: drive.reads - n0.reads, beside: drive.beside - n0.beside });
  const w = hub({ look: LOOK_MS }), stored = w.box.enc('stored'); w.box.dec(stored);
  let open = shut(), ticks = 0; const beat = setInterval(() => { ticks++; }, 10), b0 = drive.beside, asked = await Promise.all([later(w.box.encBeside('a')), later(w.box.encBeside('b'))]), third = await Promise.race([later(w.box.encBeside('c')), new Promise((r) => setTimeout(() => r('it waited'), LOOK_MS * 0.6))]), opens = said(() => w.box.dec(stored)); clearInterval(beat);
  ok(asked.every((x) => x === 'SecretBoxError:key-unreadable:ETIMEDOUT') && ticks >= 5 && opens === 'stored', 'the file does not say in time: refused by its name, the loop went on, and what is stored opens', { asked, ticks, opens });
  ok(third === asked[0] && drive.beside === b0 + 1, 'while that read still stands nobody waits behind it, and no second one is begun', { third, reads: drive.beside - b0 });
  open(); await calm(); const again = await w.box.encBeside('d').catch(() => w.box.encBeside('d')); ok(SB0.decWith(w.key, again) === 'd', 'it answers: the next one is sealed', again);
  const joined = async (engine) => { const j = hub({ join: 20, engine }), go = shut(), a = j.box.encBeside('a'); await untilFact(() => drive.out === 1, 'its read'); await new Promise((r) => setTimeout(r, 60)); const key = crypto.randomBytes(32); j.put(key); const b = j.box.encBeside('b'); go(); return [SB0.decWith(j.key, await a), await b.then((x) => said(() => SB0.decWith(key, x)))]; };
  const old = await joined(), oldRed = await joined([['old = !!l && l.at < asked - lookJoinMs;', 'old = false;']]); ok(old.join() === 'a,b', 'a read that began long before the question is waited for, and the file read again: another key had been put there since', old); ok(oldRed[1] === 'SecretBoxError:bad-ciphertext', 'RED (joined whenever it began): sealed under a key that is not the file\'s any more', oldRed);
  drive.error = 'EIO'; const n1 = drive.reads, eio = await later(h.box.encBeside('e')); drive.error = null; ok(eio === 'SecretBoxError:key-unreadable:EIO' && drive.reads === n1, 'an error is said as it is, and the thread does not ask once more', eio);
  open = shut(); const during = h.box.encBeside('sealed as the vault was set up'), up = await h.vault.setup('made up for a suite'); open(); const kept = await during; ok(up.ok && said(() => h.box.dec(kept)) === 'sealed as the vault was set up', 'the second password is set meanwhile: it is sealed under the vault\'s own', kept);
  const g = hub(); fs.rmSync(g.file); const gone = await later(g.box.encBeside('f')); ok(gone === 'SecretBoxError:key-missing', 'the key file is gone: the law\'s own word, and no new key', gone);
  // the file is gone, cut or another while its key is remembered: refused by the name of it, and what is stored opens on
  const spares = async (engine) => { const is = []; for (const to of [null, 'zz', crypto.randomBytes(32).toString('hex')]) { const s = hub({ engine }), blob = s.box.enc('stored'); s.box.dec(blob); if (to) fs.writeFileSync(s.file, to); else fs.rmSync(s.file); is.push([(await later(s.box.encBeside('renewed'))).replace(/^SecretBoxError:/, ''), said(() => s.box.dec(blob))]); } return JSON.stringify(is); };
  const spared = await spares(), sRed = await spares([["    if (kept && !key.equals(kept)) { V.zero(key); return { ok: false, code: 'key-unreadable:another_key' }; }\n    if (!kept && openers.has(name))", '    forget(name); if (openers.has(name))']]);
  ok(spared === JSON.stringify([['key-missing', 'stored'], ['key-malformed', 'stored'], ['key-unreadable:another_key', 'stored']]), 'gone, cut, or another key: the renewed sign-in is refused by that name, and nothing that is remembered is forgotten', spared);
  ok(/bad-ciphertext/.test(JSON.parse(sRed)[2][1]), 'RED (sealed under whatever key lies there): the other key is taken in, and what is stored opens no more', sRed);
  const red = hub({ box: ["r = v && typeof v.look === 'function' ? await v.look(path.basename(keyFile), { keyFile }) : null;", 'r = null;'] }), n2 = drive.reads; await red.box.encBeside('g'); ok(drive.reads === n2 + 1, 'RED (the release\'s way): the file is read on the thread');
}
const F = require(path.join(REPO, 'src/channels/fake.js')).fakePoll, made = F.create, lines = []; const doors = new WeakMap(); F.create = (rec, deps) => { doors.set(rec, deps.tokens); return made(rec, deps); };   // (the engine's own door for that account's sign-in, as its newest adapter holds it)
const quiet = { log: (l) => { lines.push(String(l)); }, warn() { }, error() { } }, turn = path.join(ROOT, 'turn'); process.env.VIBESPACE_CHANNELS_FAKE_ROTATE = turn;   // (the stand-in vendor renews the sign-in that file names: src/channels/fake.js)
const CE_REAL = require(path.join(REPO, CE)); let worlds = 0;
/** a hub with one account of the stand-in vendor. `look`: how long its vault waits for the key file */
const channels = async ({ look = 5000, engine = CE_REAL } = {}) => {
  const dir = path.join(ROOT, `channels-${++worlds}`), key = path.join(dir, '.channels-key'), todos = []; fs.mkdirSync(dir);
  const vault = require(path.join(REPO, 'src/server/vault-engine.js')).create({ dataDir: dir, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, lookMs: look });
  const userTodos = { add(k, it) { const id = `t${todos.length}`; todos.push({ ...it, id, sessionKey: k, status: 'open' }); return { id }; }, get: (id) => todos.find((x) => x.id === id) || null, setStatus(id, status) { const x = todos.find((y) => y.id === id); if (x) x.status = status; return x || null; } };
  const w = { dir, key, todos, get door() { return doors.get(w.rec()); }, box: SB0.secretBox(key), mine: () => todos.filter((x) => /its refreshed sign-in is not saved yet/.test(x.text)), renew: (name) => { if (name) fs.writeFileSync(turn, name); else fs.rmSync(turn, { force: true }); } };
  w.start = () => { w.eng = engine.create({ dataDir: dir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => { }, log: quiet, userTodos }); return w.eng; }; w.start();
  w.rec = () => w.eng.store.adapters.live().adapters.find((x) => x.id === 'fake-poll'); w.held = () => { const a = w.rec().auth || {}; return a.tokenEnc ? JSON.parse(w.box.dec(a.tokenEnc)).refresh_token : null; }; w.pass = () => w.eng.pass('fake-poll', { force: true }); w.off = () => { w.eng.stop(); vault.stop?.(); };
  w.renew(null); await w.pass(); w.renew('first'); await w.pass(); w.renew(null); return w;
};
const awake = setInterval(() => { }, 500);   // (while a read stands, nothing else holds this process)
{
  console.log('⑤ A CHANNEL\'S RENEWED SIGN-IN');
  const w = await channels({ look: 800 }), first = w.held(), open = shut(), n = drive.reads; w.renew('second'); await w.pass(); await w.pass(); const during = { held: w.held(), told: w.mine().length, state: w.mine().map((x) => x.status).join(), i18n: !!(w.mine()[0] && w.mine()[0].i18n), reads: drive.reads - n };
  ok(first === 'first' && during.held === 'first' && during.told === 1 && during.state === 'open' && during.i18n && during.reads === 0, 'the file does not say: the renewed sign-in is owed, told once over two requests, and nothing read the file on the thread', { first, ...during });
  open(); await calm(); w.renew(null); await w.pass(); await w.eng.store.adapters.landed(); await new Promise((r) => setImmediate(r)); const other = w.mine()[0].status; ok(other === 'open', 'another write of the accounts\' file lands: the item stays, for the sign-in is not in it', other);
  w.renew('second'); await w.pass(); await untilFact(() => w.mine()[0].status === 'done', 'the item\'s end').catch(() => { }); ok(w.held() === 'second' && w.mine()[0].status === 'done' && w.mine().length === 1, 'the next request saves it, and the item goes', { held: w.held(), status: w.mine()[0].status });
  // what is no renewal: a vendor's refusal, noted on the very sign-in that is held
  const shut1 = shut(), cur = w.door.read().token, mark = await later(w.door.write({ ...cur, revokedAt: 1 }, {})); ok(/ETIMEDOUT/.test(mark) && w.mine().length === 1, 'a vendor\'s refusal that cannot be noted down: no word of a refreshed sign-in', { mark, told: w.mine().length });
  // owed, and signed out; the item is not made for a sign-in that went while the file was waited for
  shut1(); await calm(); const shut2 = shut(); await later(w.door.write({ access_token: 'x', refresh_token: 'third' }, {})); const owed = w.mine().at(-1).status; shut2(); await calm(); lines.length = 0; await w.eng.disconnect('fake-poll'); const out = w.mine().at(-1).status;
  ok(w.mine().length === 2 && owed === 'open' && out === 'dismissed' && !lines.some((l) => /reached the disk/.test(l)), 'signed out while one is owed: the item goes, and nothing says «saved»', { owed, out });
  w.renew('fourth'); await w.pass(); w.renew(null); const shut3 = shut(), late = later(w.door.write({ access_token: 'x', refresh_token: 'fifth' }, {})); drive.error = 'EIO'; await w.eng.disconnect('fake-poll'); shut3(); const said3 = await late; drive.error = null; await calm(); ok(/EIO|ETIMEDOUT/.test(said3) && w.mine().length === 2 && w.held() === null, 'signed out while the file is waited for: no item is made for it', { said3, told: w.mine().length });
  // owed as the hub stops
  w.renew('sixth'); await w.pass(); w.renew(null); const shut4 = shut(); await later(w.door.write({ access_token: 'x', refresh_token: 'seventh' }, {})); shut4(); await calm(); await w.eng.store.adapters.update(() => { w.rec().note = 'another write'; }); await w.eng.store.adapters.landed(); w.eng.stop(); lines.length = 0; w.start().start(); await untilFact(() => w.mine().at(-1).status !== 'open', 'the start\'s look at the item').catch(() => { }); const at = w.mine().at(-1).status; w.off();
  ok(w.mine().length === 3 && at === 'dismissed' && !lines.some((l) => /reached the disk/.test(l)) && lines.some((l) => /was not saved/.test(l)), 'the hub stops while one is owed: the next start ends the item, and does not say that it was saved', { at, lines: lines.filter((l) => /sign-in/.test(l)) });
}
{
  /** what is owed lives in the adapter that asked (round 982): the account disabled while one is owed, while the file is waited for, and removed; and a refusal that lands beside it */
  const owes = async (engine) => {
    const w = await channels({ engine }), r = {}, last = () => { const x = w.mine().at(-1); return x ? x.status : null; }, put = (name) => later(w.door.write({ access_token: name, refresh_token: name }, {}));
    { await calm(); const cur = w.door.read().token; drive.error = 'EIO'; await put('owed'); drive.error = null; lines.length = 0; await w.door.write({ ...cur, revokedAt: 1 }, {}); await w.eng.store.adapters.landed(); r.beside = [last(), lines.some((l) => /reached the disk/.test(l))]; }
    { lines.length = 0; await w.eng.setEnabled('fake-poll', false); r.off = [last(), lines.some((l) => /was not saved/.test(l)), lines.some((l) => /reached the disk/.test(l))]; await w.eng.setEnabled('fake-poll', true); await w.pass(); }
    { await calm(); const n = w.mine().length, open = shut(), p = put('late'); await untilFact(() => drive.out === 1, 'the look'); await w.eng.setEnabled('fake-poll', false); drive.error = 'EIO'; open(); r.said = await p; drive.error = null; await calm(); r.while = w.mine().length - n; await w.eng.setEnabled('fake-poll', true); await w.pass(); }
    { const n = w.mine().length, A = w.eng.store.adapters, real = A.update, rec = w.rec(); let go, at; const gate = new Promise((x) => { go = x; }), there = new Promise((x) => { at = x; }); await calm(); const open = shut(), p = put('gone'); await untilFact(() => drive.out === 1, 'the look');
      A.update = async (...a) => { at(); await gate; return real.apply(A, a); }; const leaves = w.eng.remove(rec.id); await there; drive.error = 'EIO'; open(); await p; drive.error = null; await calm(); r.removal = [!!w.rec(), w.mine().length - n]; A.update = real; go(); await leaves; r.left = [!!w.rec(), w.mine().filter((x) => x.status === 'open').length]; }
    w.off(); return r; };
  const now = await owes(), red = await owes(MC.load(CE, anchored(anchored(read(CE), ' && lives() && renews(token, held))', ' && renews(token, held))', 'whoever asked'), 'if (verdict.written && (consent || !owed || renews(token, held)))', 'if (verdict.written)', 'any landing'), 'whoever-asked'));
  ok(now.beside.join() === 'open,false', 'a vendor\'s refusal, noted on the sign-in that is held, lands beside one that is owed: the item stays, and nothing says «saved»', now);
  ok(now.off.join() === 'dismissed,true,false', 'the account is disabled while one is owed: its item goes, and the log says that it was not saved', now);
  ok(/EIO/.test(now.said) && now.while === 0 && now.removal.join() === 'true,0' && now.left.join() === 'false,0', 'disabled, or its removal under way, while the file is waited for: no item is made that nobody would end', now);
  ok(red.beside.join() === 'done,true' && red.while === 1 && red.removal[1] === 1, 'RED (whoever asked, and any landing): «saved» of what was not, and an item for an account that is off, and for one that is leaving', red);
}
{
  /** a write that waits for the key file (a vendor's refusal noted on the sign-in it was given, as Slack's) and what a person does meanwhile */
  const cross = async (engine) => {
    const w = await channels({ engine }), r = {};
    { const cur = w.door.read().token, open = shut(), p = later(w.door.write({ ...cur, revokedAt: 1 }, {})); await untilFact(() => drive.out === 1, 'the look'); await w.eng.store.adapters.update(() => { w.rec().auth = { ...w.rec().auth, tokenEnc: w.box.enc(JSON.stringify({ access_token: 'anew', refresh_token: 'signed in anew' })) }; }); open(); r.wrote = (await p).written; r.anew = w.held(); }
    { const cur = w.door.read().token, open = shut(), p = later(w.door.write({ ...cur, revokedAt: 1 }, {})); await untilFact(() => drive.out === 1, 'the look'); await w.eng.disconnect('fake-poll'); open(); await p; r.out = w.held(); }
    w.off(); return r; };
  const now = await cross(), red = await cross(MC.load(CE, anchored(read(CE), 'if (!consent && supersedes === undefined && sealedNow() !== was)', 'if (false)', 'the crossing'), 'the-crossing'));
  ok(now.wrote === false && now.anew === 'signed in anew' && now.out === null, 'a new sign-in, and a sign-out, that came while the file was waited for: each stands over the write that waited', now); ok(red.wrote === true && red.anew === 'first' && red.out === 'first', 'RED (not asked): the refused sign-in is back over the new one, and an account that was signed out has it again', red);
}
{
  console.log('⑥ A KEY FILE THAT IS GONE IS SAID BY EVERY STORE');
  { const h = hub(), blob = h.box.enc('stored'), ask = async (b = h.box) => { const no = await b.keyFact(); return no ? no.reason : no; }, first = await ask(); h.box.dec(blob);
    const good = await ask(); h.put(crypto.randomBytes(32)); const other = await ask(), on = said(() => h.box.dec(blob)), mine = h.memory.get('.integrations-key').equals(h.key); h.put(h.key); const again = await ask();
    ok(first === null && good === null && other === 'key-unreadable:another_key' && on === 'stored' && mine && again === null, 'it says that the file is there; another key in its place is no good file, and what is remembered stays', { first, good, other, on, mine, again });
    const r = hub({ engine: [['const same = !kept || key.equals(kept);', 'const same = true;']] }); r.box.dec(r.box.enc('x')); r.put(crypto.randomBytes(32)); const red = await ask(r.box); ok(red === null, 'RED (any key is a good one): nothing is said of it', red);
    const e = hub(); fs.rmSync(e.file); const never = await ask(e.box); ok(never === 'key-missing', 'gone before anything was opened: said too', never);
    const two = h.SB.secretBox(path.join(h.dir, '.channels-key'), { hasCiphertext: () => false }); two.dec(two.enc('x')); const b0 = drive.beside, open = shut(), all = Promise.all([ask(), ask(), ask(two)]); await untilFact(() => drive.out === 1, 'the first read'); await new Promise((r) => setTimeout(r, 20)); const out = drive.out; open(); const said3 = await all;
    ok(out === 1 && said3.every((x) => x === null) && drive.beside === b0 + 2, 'two ask of one file and a third of another: one read at a time, two in all', { out, said3, reads: drive.beside - b0 });
    const w = hub({ look: LOOK_MS }); w.box.dec(w.box.enc('x')); const o2 = shut(), late = await ask(w.box), next = await ask(w.box), n = drive.out; o2(); await calm(); let back; await untilFact(() => back !== undefined, 'the file\'s word', { step: async () => { back = await ask(w.box); } }); await w.vault.setup('made up for a suite'); const set = await ask(w.box);
    ok(late === undefined && next === undefined && n === 1 && back === null && set === false, 'the file does not say: not known, after a time; nobody asks once more while that read stands; the vault set up: not this question\'s any more', { late, next, n, back, set }); }
  const aside = (file) => { fs.renameSync(file, `${file}.aside`); return () => fs.renameSync(`${file}.aside`, file); }, h = hub(), OAT = ['sk', '-ant-oat01-'].join('') + 'MADEUP_' + 'q7R2'.repeat(12) + '-zz';
  const A = new AccountManager({ dataDir: h.dir }); A.noteCliVersion('2.1.296'); const id = A.createSubscription({ name: 'made up' }).id; A.setOat(id, OAT); await A.oatFileSettled(id); await A.syncOatFiles(); const row = () => { const o = A.list().accounts.find((a) => a.id === id).oatFile; return o ? o.reason || o.state : null; };
  const api = A.add({ name: 'made up too', key: ['sk', '-ant-api03-'].join('') + 'MADEUP_' + 'q7R2'.repeat(12) }).id, apiRow = () => { const k = A.rowOf(api).keyFile; return k ? k.code : null; }; A.getOat(id);
  const a0 = [row(), apiRow()], backA = aside(A._keyFile); await A.syncOatFiles(); const a1 = [row(), apiRow()], opens = said(() => A.getOat(id)); backA(); await A.syncOatFile(id); const a2 = [row(), apiRow()];
  ok(!a0.includes('key-missing') && a1.join() === 'key-missing,key-missing' && opens === OAT && a2.join() === a0.join(), 'the accounts: the quarter-hour\'s round says it on the rows, an API key\'s too; what is stored opens on; the file is back: the next act on the account sees it', { a0, a1, a2 });
  // another hub's key file lay there as this hub began, and the right one is put back; and the other way round, another one put there under the running hub
  const began = async (Mod) => { require(path.join(REPO, 'src/store-writer.js')).storeWriter().flushSync(); const right = fs.readFileSync(A._keyFile, 'utf8'); h.memory.delete('.accounts-key'); fs.writeFileSync(A._keyFile, crypto.randomBytes(32).toString('hex')); const B = new Mod({ dataDir: h.dir }), born = B._keyGone; B.noteCliVersion('2.1.296'); const of = () => { const o = B.list().accounts.find((a) => a.id === id).oatFile; return [o ? o.reason || o.state : null, B.rowOf(api).keyFile ? B.rowOf(api).keyFile.code : null].join(); };
    await B.syncOatFiles(); const foreign = of(); fs.writeFileSync(A._keyFile, right); await B.syncOatFiles(); await B.syncOatFiles(); return { foreign, back: of(), born }; };
  const b1 = await began(AccountManager), kept0 = h.memory.get('.accounts-key').toString('hex'); fs.writeFileSync(A._keyFile, crypto.randomBytes(32).toString('hex')); await A.syncOatFiles(); const b2 = [row(), apiRow()], on2 = said(() => A.getOat(id)), same2 = h.memory.get('.accounts-key').toString('hex') === kept0; fs.writeFileSync(A._keyFile, kept0); await A.syncOatFiles(); const b3 = [row(), apiRow()];
  const bRed = await began(MC.load('src/accounts.js', anchored(read('src/accounts.js'), "if (no === 'key-unreadable:another_key' && !sealed.some(opens))", 'if (false)', 'the file\'s word alone'), 'the-files-word-alone').AccountManager);
  ok(b1.back === a0.join() && b1.foreign !== b1.back && b1.born === null, 'a hub that began over another hub\'s key file: the right one is put back, and the next round opens what is stored and says nothing of it', { b1, a0 });
  ok(b2.join() === 'key-unreadable,key-unreadable:another_key' && on2 === OAT && same2 && b3.join() === a0.join(), 'another key put there under a hub that holds the right one: said on the rows; what is stored opens on, and the right one stays remembered', { b2, on2, same2, b3 }); ok(/another_key/.test(bRed.back), 'RED (the file\'s word alone): the right file is told as another key, for good', bRed);
  const KEPT = 'if (!how.kept) keyError = null; return v;', store = (mod, dir) => mod.create({ dataDir: dir, log: quiet, env: {} }), word = (s) => { const e = s.list().storeError; return e ? e.reason || e.code : null; }, ID = 'cloud:browserbase', put = (s) => said(() => { s.setIntegration(ID, { apiKey: 'fake-key-0123456789' }); return 'kept'; });
  const refusedSave = (mod) => { const s = store(mod, hub().dir); put(s); s.publicView(ID); drive.away = true; const no = put(s), after = word(s); drive.away = false; return { no: no !== 'kept', after }; };
  const s = store(require(path.join(REPO, IS)), h.dir), i0 = [put(s), word(s)], backI = aside(h.file); await s.askKey(); const i1 = word(s); backI(); await s.askKey(); const i2 = word(s), lock = readsOf(() => s.keyLocked());
  ok(i0.join() === 'kept,' && i1 === 'key-missing' && i2 === null && lock.v === false && lock.reads === 0, 'the Integrations window: said at a person\'s look, gone when the file is back; «is it locked» reads no file', { i0, i1, i2, lock });
  { const RT = require(path.join(REPO, 'src/routes/integrations.js')), app = require(path.join(REPO, 'node_modules/express'))(), web = require('node:http').createServer(app); RT.setup({ getStore: () => s }); app.use(RT.router); await new Promise((r) => web.listen(0, '127.0.0.1', r));
    const ask = async (p) => (await fetch(`http://127.0.0.1:${web.address().port}/api/integrations${p}`)).json(), list = async () => { const e = (await ask('')).storeError; return e ? e.reason || e.code : null; }, backR = aside(h.file), gone = await list(); backR(); await ask(`/${encodeURIComponent(ID)}`); const card = word(s), there = await list(); web.closeAllConnections?.(); await new Promise((r) => web.close(r));
    ok(gone === 'key-missing' && card === null && there === null, 'as the window asks it: its list and its card each look at the key file first', { gone, card, there }); }
  const r = refusedSave(require(path.join(REPO, IS))), rRed = refusedSave(MC.load(IS, anchored(read(IS), KEPT, 'keyError = null; return v;', 'any opening'), 'any-opening')); ok(r.no && r.after === 'key-unreadable:EIO', 'a refused save\'s word stays, whatever opens under the remembered key', r); ok(rRed.no && rRed.after === null, 'RED (any opening takes it away)', rRed);
  const none = store(require(path.join(REPO, IS)), hub().dir); drive.away = true; put(none); drive.away = false; const n0 = word(none); await none.askKey(); const n1 = word(none); ok(n0 === 'key-unreadable:EIO' && n1 === null, 'a store that holds nothing sealed has no word of a key file at the next look', { n0, n1 });
  const w = await channels(), view = () => { const v = w.eng.adapterView(w.rec()); return [v.auth.state, v.auth.keyFile ? v.auth.keyFile.code : null, v.lastPass && v.lastPass.ok, v.consecutiveFailures].join(); }, told = (code) => untilFact(() => view().split(',')[1] === code, 'the row\'s word').catch(() => { });
  const cur = w.door.read().token, c0 = view(), backC = aside(w.key); await w.pass(); await told('key-missing'); const c1 = view(); w.renew('renewed meanwhile'); await w.pass(); const c3 = view(), owed = w.mine().map((x) => x.status).join(), opens3 = !!w.door.read().token; backC(); await w.pass(); await told(''); const c2 = view(), saved = w.held(); w.renew(null);
  ok(owed === 'open' && opens3 && saved === 'renewed meanwhile' && w.mine()[0].status === 'done', 'a renewal in that time closes no channel: it is owed and told, every sign-in opens on, and it is saved when the file is back', { c3, owed, opens3, saved, status: w.mine()[0] && w.mine()[0].status });
  ok(c0 === 'connected,,true,0' && c1 === 'connected,key-missing,true,0' && !!cur && c2 === c0, 'a channel, one that renews nothing too: its row says it, and it goes on: no failed pass, no dead sign-in', { c0, c1, c2 });
  const now = w.door.read().token; aside(w.key); const n2 = w.mine().length, mark = await later(w.door.write({ ...now, revokedAt: 1 }, {})); ok(/key-missing/.test(mark) && w.mine().length === n2, 'a vendor\'s refusal that cannot be noted down, the file gone: no word of a renewed sign-in', { mark, told: w.mine().length });
  // removed while a renewed sign-in waits for the file: no word is made for an account that is gone
  { const g = await channels(), rec = g.rec(), open = shut(), late = later(g.door.write({ access_token: 'x', refresh_token: 'too late' }, {})); await untilFact(() => drive.out === 1, 'the look'); await g.eng.remove(rec.id); drive.error = 'EIO'; open(); const said4 = await late; drive.error = null; await calm(); ok(/EIO/.test(said4) && g.mine().length === 0 && !g.rec(), 'an account that was removed while its renewed sign-in waited: no word of it', { said4, told: g.mine().length }); g.off(); }
  w.off();
  const { MountManager } = require(path.join(REPO, 'src/mounts.js')), k = hub(), m = Object.assign(Object.create(MountManager.prototype), { _box: k.box, _keyFile: k.file }), blob = k.box.enc('x'); k.box.dec(blob); m._keyNo = { code: 'key-missing', file: 'made up' }; const kept = [m._dec(blob), !!m._keyNo]; m._enc('y'); ok(kept.join() === 'x,true' && m._keyNo === null, 'the storages: an opening under the remembered key leaves the word, a use of the file itself ends it', kept);
}
clearInterval(awake); F.create = made; delete process.env.VIBESPACE_CHANNELS_FAKE_ROTATE;
report();
