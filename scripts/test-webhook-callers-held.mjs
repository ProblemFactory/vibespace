#!/usr/bin/env node
// test-webhook-callers-held — row B-f276's family, its third form (主开发 r3145, lane bl-ci), UNIT 1: THE WEBHOOK CALLERS' LIST.
// data/channels/webhook/callers.json (every path and caller: token hashes, sealed tokens, pairings) and pair-pending.json beside
// it (the pairing codes of the last ten minutes) under the store-read law through src/store-read-hold.js.
// FAST, in-process; MADE-UP paths, callers and codes in a scratch data folder of each part's own; nothing outside it.
// THE REFUSAL IS PLACED: fs.readFileSync / fs.promises.readFile answer EIO for that ONE path (never a mount, never a mode change).
//   ① THE STORE: a failed read is no «no paths» — every read throws the hold's refusal (503 webhook_callers_unread), every writer
//      (a new path, a registration, a rotation, a revocation, a delivery, a pairing, a take-back, a poll count) is refused BY NAME
//      and the file is byte for byte what it was; a START while held holds again; the read again LIFTS (the rows back, the next
//      registration keeps them); torn bytes are kept aside ONCE per content (0600), then the list starts empty and names the copy.
//   ② THE PENDING CODES: a failed read of pair-pending.json is no «no code pending» — the bind and a write are refused by name, the
//      file unchanged; the lift binds again and the code minted before is there.
//   ③ THE ROUTES (a real engine and the real routes on loopback): while held a registered caller's call and poll hear «try again
//      later» (503, Retry-After), never the 401 of an unknown caller, and nothing is charged or stored; every owner verb is refused
//      by name (the paths list, a new path, a registration, a pairing code, a join) with the file unchanged; the completion of a
//      pairing answers store-blocked (the code not spent); an owner's send says the hold, never «no longer a caller»; after the
//      lift the same call is taken in; a torn lift of this run answers its lost path «try again later». THE SECRET LENS: no token,
//      hash or sealed field in any answer, journal line or broadcast. The page says both held codes in place (their rows are the family's
//      ONE table's, r3168) and words the torn lift (zh, ja).
//   ④ RED CONTROLS: the store with its read guard cut answers «no paths» (①'s leg turns red); with its save guard and its read
//      guard cut, a new path writes over the file (the release's shape).
//   THE ROUND's FOLLOW (主开发 r3223): a refused reply says it was NOT sent and must be sent again; the module's `listNote` (held /
//      torn) reaches the account's digest row and the section's words; the engine names the accounts a hold kept out of the Vault
//      listing (vaultHeld → the inventory's `held`); a joiner words a held peer's true cause; the stranger gate's slots counted; the
//      engine's own journal and the pending codes' sealed fields in the secret lens.
//   ⑤ B-574d «webhook» (lane lg-store-writes, 主开发 r14464 / r14486 / r14494): both files ride THE STORE WRITER (off the loop) — W1 each
//      writing verb, and the pending codes' door, answers only once its change LANDED; W2 a revoke refused in memory at once, «revoked»
//      answered only with it on disk; W3 a registration whose write fails shows no credential and leaves no ghost; W4 a dropped-poll count
//      writes nothing at once (never urgent, never a landing asked); W5 the exit's rank-0 pass writes an owed callers change; W6 a rotate's
//      miss says the true state; W7 a re-pair's miss — the completing side puts the previous row back, the joiner keeps the new and says
//      so; W8 a new peer's miss leaves no ghost; W9 a revoke's miss says what is; W10 the file 0600 and its folder 0700; W11 reset() keeps
//      memory while a write is owed; W12 / W13 a take-back or a put-back touches only the row its own call left (r14525); W14 the put-back
//      by group (a saved delivery and the last call stand); W15 a registration's take-back keeps its own mark (r14682); W16 / W17 one
//      look at the mark, three groups under it — a newer pairing's address stands, a plain miss puts a changed address back (r14728) —
//      each with its RED.
// At the release (the base of this row) the law's legs are RED: that is the harm, as the release has it.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
const require = createRequire(import.meta.url);
const Module = require('node:module');
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const T0 = Date.now();
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new TypeError('ok(cond, name): the name is not a string'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e !== undefined ? ' — ' + JSON.stringify(e).slice(0, 500) : '')); } };
const RAW = fs.readFileSync;   // the real read (a check of the bytes on disk never meets the placed refusal)
const onDisk = (f) => { try { return RAW.call(fs, f, 'utf8'); } catch { return null; } };
/** the PLACED refusal: EIO for that one path, on both read roads, until undone */
const refuse = (file) => {
  const rf = fs.readFileSync, rp = fs.promises.readFile, eio = () => Object.assign(new Error(`EIO: i/o error, read '${path.basename(file)}' (placed)`), { code: 'EIO', errno: -5 });
  fs.readFileSync = function (p, ...a) { if (typeof p === 'string' && path.resolve(p) === file) throw eio(); return rf.call(fs, p, ...a); };
  fs.promises.readFile = function (p, ...a) { if (typeof p === 'string' && path.resolve(p) === file) return Promise.reject(eio()); return rp.call(fs.promises, p, ...a); };
  return () => { fs.readFileSync = rf; fs.promises.readFile = rp; };
};
/** a src file's IN-MEMORY copy with its anchors replaced (never written to disk): its requires resolve from its own folder */
const mutant = (rel, edits) => {
  const file = path.join(REPO, rel); let src = RAW.call(fs, file, 'utf8');
  for (const [a, b] of edits) { if (!src.includes(a)) return null; src = src.split(a).join(b); }
  const m = new Module(file, null); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src, file); return m.exports;
};
const codeOf = (fn) => { try { fn(); return null; } catch (e) { return { code: e && e.code, status: e && e.status, message: String((e && e.message) || '') }; } };
// B-574d «webhook» (主开发 r14464): a writing verb answers a PROMISE (its landing) — its refusal is a rejection, caught here as a throw is
const codeOfAsync = async (fn) => { try { await fn(); return null; } catch (e) { return { code: e && e.code, status: e && e.status, message: String((e && e.message) || '') }; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 3000) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await sleep(20); } return !!fn(); };
const WH = require('../src/channels/webhook.js');
const WP = require('../src/webhook-pair.js');
const PT = require('../src/pairing-token.js');
const HOLD = require('../src/store-read-hold.js');
const CODE = 'webhook_callers_unread', PCODE = 'webhook_pairing_unread';
// the journal of this run (the secret lens reads every line the product says)
const said = [];
for (const k of ['log', 'warn', 'error']) { const f = console[k].bind(console); console[k] = (...a) => { said.push(a.map(String).join(' ')); if (k === 'log') f(...a); }; }
// MADE-UP callers: a Bearer caller (a hash of a token minted here) and an HMAC one (a stand-in sealed field)
const TOKEN_A = PT.mintToken('webhook');
const SEALED = ['made-up', 'sealed', crypto.randomBytes(6).toString('hex')].join('-');
const plantDoc = () => ({ v: 1, paths: { ci: { title: 'CI', replyName: 'VibeSpace', createdAt: 1, callers: [
  { id: 'c-0000aaaa', name: 'made-up ci bot', kind: 'system', auth: 'bearer', tokenHash: PT.tokenHash(TOKEN_A), generation: 1, delivery: { mode: 'poll' }, registeredAt: 1, rotatedAt: null, revokedAt: null, lastCallAt: null },
  { id: 'c-0000bbbb', name: 'made-up deploy hook', kind: 'system', auth: 'hmac', tokenEnc: SEALED, generation: 1, delivery: { mode: 'none' }, registeredAt: 1, rotatedAt: null, revokedAt: null, lastCallAt: null },
] } } });
const box = { seal: (x) => 'sealed:' + Buffer.from(String(x)).toString('base64'), open: (v) => Buffer.from(String(v).slice(7), 'base64').toString() };
const dirOf = (tag) => { const d = path.join(scratch('wh-held'), tag); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); return d; };
const plant = (dir, doc = plantDoc()) => { const f = path.join(dir, WH.CALLERS_FILE || 'callers.json'); fs.writeFileSync(f, JSON.stringify(doc, null, 2), { mode: 0o600 }); return f; };
const fresh = () => { delete require.cache[require.resolve('../src/channels/webhook.js')]; return require('../src/channels/webhook.js'); };
const tmpLeft = (dir) => fs.readdirSync(dir).filter((n) => n.includes('.tmp-'));
/** r6429 (主开发, lane bl-ci, B-3dbd's family): A HELD FILE JUDGED BY ITS IDENTITY, EVERY CLAUSE PRINTED. The kit read ③'s check red once in
 *  117 (f489691ba-20261130112144-box, load 30) with its two printed facts TRUE: its third clause, «no temp name in the folder», judged a
 *  folder this store SHARES — the channel store's paced memos live there too (src/channel-store.js peopleWrite: <account>/people.json, owed
 *  to the store writer 500 ms after the fixture's path, its worker's temp «people.json.tmp-<pid>-w»), so at load the check met one in
 *  flight. NOTHING WRITTEN OVER a held file = its bytes AND its identity (inode, size, its times to the nanosecond: a write by a temp and a
 *  rename makes a new file, a write in place moves its times) as they were, and no temp of IT at the check (a write tried over it); another store's temp in the folder is PRINTED, never judged. No clock.
 *  files: [[label, path, snapOf(path) before]] → { ok, facts } */
const idOf = (f) => { try { const s = fs.statSync(f, { bigint: true }); return `${s.ino}:${s.size}:${s.mtimeNs}:${s.ctimeNs}`; } catch { return null; } };   // to the nanosecond
const snapOf = (f) => ({ bytes: onDisk(f), id: idOf(f) });
function heldFiles(dir, files) {
  const names = tmpLeft(dir), facts = {}, mine = new Set();
  for (const [label, f, before] of files) {
    const now = snapOf(f), temps = names.filter((n) => n.startsWith(path.basename(f) + '.tmp-'));
    for (const n of temps) mine.add(n);
    facts[label] = { bytes: now.bytes === before.bytes, id: now.id === before.id, temps };
  }
  facts.otherTemps = names.filter((n) => !mine.has(n));   // another store's write in flight: said, never judged
  return { ok: files.every(([label]) => facts[label].bytes && facts[label].id && facts[label].temps.length === 0), facts };
}
const stopAll = (...ss) => { for (const s of ss) { try { s && s.stopHold && s.stopHold(); } catch { } try { s && s.stop && s.stop(); } catch { } } };

console.log('① THE STORE: callers.json held on a failed read — nothing reads «no paths», nothing is written over it');
{
  const dir = dirOf('store'); const file = plant(dir); const before = onDisk(file), snap = snapOf(file);   // r6429: the bytes AND the identity
  const undo = refuse(file);
  const M1 = fresh();
  const S = M1.callersStore(dir, { secrets: box });
  const r = codeOf(() => S.paths());
  ok(!!r && r.code === CODE && r.status === 503, 'a failed read is no «no paths»: a read throws the hold\'s refusal BY NAME (503 webhook_callers_unread)', r || { paths: S.paths() });
  const acts = [
    ['a new path', () => S.putPath('made-up-new', { title: 'new' })],
    ['a registration', () => S.register('ci', { name: 'third made-up caller', auth: 'bearer', delivery: { mode: 'none' } })],
    ['a rotation', () => S.rotate('ci', 'c-0000aaaa')],
    ['a revocation', () => S.revoke('ci', 'c-0000aaaa')],
    ['a delivery change', () => S.setDelivery('ci', 'c-0000aaaa', { mode: 'none' })],
    ['a pairing', () => S.pair('ci', { id: 'c-0000dddd', name: 'made-up peer', token: PT.mintToken('webhook'), outToken: PT.mintToken('webhook'), outCaller: 'c-0000eeee', replyUrl: 'https://peer.example.invalid/hook/ci' })],
    ['a take-back', () => S.unregister('ci', 'c-0000aaaa')],
    ['a poll count', () => S.notePollDropped('ci', 'c-0000aaaa', 3)],
  ];
  const got = []; for (const [what, fn] of acts) got.push([what, await codeOfAsync(fn)]);
  ok(got.every(([, e]) => e && e.code === CODE && e.status === 503), 'every writer is refused BY NAME before its side effect (a new path, a registration, a rotation, a revocation, a delivery, a pairing, a take-back, a poll count)', got.map(([w, e]) => `${w}: ${e ? e.code : 'WROTE'}`));
  { const h = heldFiles(dir, [['callers', file, snap]]);   // r6429: one rule for the law — the facts printed are the ones judged
    ok(h.ok && h.facts.otherTemps.length === 0, 'the file is byte for byte what it was, no temp file left — nothing was written over the unread list', h.facts); }
  const words = typeof S.heldWords === 'function' ? S.heldWords() : null;
  const lens = [TOKEN_A, PT.tokenHash(TOKEN_A), SEALED, dir, 'made-up ci bot'];
  ok(!!words && /webhook callers/.test(words) && /try again later/.test(words) && lens.every((x) => !words.includes(x)) && got.every(([, e]) => e && lens.every((x) => !e.message.includes(x))), 'the hold\'s words name the store plainly and what still holds — no token, hash, sealed field, caller name or folder path in them or in a refusal', words);
  // r3223 (2): a reply refused while held is sent again by NOTHING — its reason says so plainly
  const ad = M1.create({}, { ownDir: dir, secrets: box, log: { log() {}, warn() {}, error() {} } });
  const sent = await ad.send('ci', { text: 'made-up reply', idemKey: 'made-up-1', envelope: { to: 'c-0000aaaa' } });
  ok(!!sent && sent.ok === false && sent.retryable === true && /^not sent: /.test(String(sent.detail && sent.detail.reason)) && /send it again once the list reads/.test(String(sent.detail && sent.detail.reason)), 'a reply refused while held says plainly it was NOT sent and must be sent again (nothing re-sends it) — never as if it will go by itself', sent);
  const ln = typeof M1.listNote === 'function' ? M1.listNote({ ownDir: dir }) : null;
  ok(!!ln && ln.code === 'held', 'the module declares its list held (listNote) for the account\'s section', ln);
  // a START while held holds again (a fresh module = a restart over the same unread file)
  const S2 = fresh().callersStore(dir, { secrets: box });
  const r2 = codeOf(() => S2.callersRaw('ci'));
  ok(!!r2 && r2.code === CODE && onDisk(file) === before, 'a START while held holds again: the same refusal, nothing written', r2);
  stopAll(S2);
  // the read again LIFTS: the rows back, and the next registration keeps them
  undo();
  const lifted = await HOLD.readAgainOf('callers.json');
  let reg = null; try { reg = await S.register('ci', { name: 'third made-up caller', auth: 'bearer', delivery: { mode: 'none' } }); } catch (e) { reg = { error: e.code || e.message }; }
  const after = JSON.parse(onDisk(file) || '{}');
  const ids = ((after.paths || {}).ci || {}).callers?.map((c) => c.id) || [];
  ok(lifted === true && ids.includes('c-0000aaaa') && ids.includes('c-0000bbbb') && ids.length === 3 && !!(reg && reg.token), 'the read again LIFTS with no restart: both made-up callers are back and the next registration keeps them (three rows on disk)', { lifted, ids, reg: reg && (reg.error || 'ok') });
  stopAll(S);
}
{
  // torn bytes: kept aside ONCE per content (0600), then the list starts empty and names the copy
  const dir = dirOf('torn'); const file = path.join(dir, 'callers.json'); const TORN = '{"v":1,"paths":{"ci":{"callers":[{"id":"c-0000aaaa","tokenHash":"' + 'h'.repeat(12);
  fs.writeFileSync(file, TORN, { mode: 0o600 });
  const M2 = fresh();
  const S = M2.callersStore(dir, { secrets: box });
  try { S.paths(); } catch { }
  await until(() => typeof S.torn === 'function' && !!S.torn());
  const copies = () => fs.readdirSync(dir).filter((n) => n.startsWith('callers.json.corrupt-'));
  const c1 = copies();
  const t1 = typeof S.torn === 'function' ? S.torn() : null;
  ok(c1.length === 1 && onDisk(path.join(dir, c1[0])) === TORN && (fs.statSync(path.join(dir, c1[0])).mode & 0o777) === 0o600 && !!t1 && t1.copy === c1[0], 'torn bytes are kept aside ONCE (the same bytes, 0600) and the lift names the copy by its base name', { copies: c1, torn: t1 });
  let paths = null; try { paths = S.paths(); } catch (e) { paths = e.code; }
  const tn = typeof M2.listNote === 'function' ? M2.listNote({ ownDir: dir }) : null;
  ok(!!tn && tn.code === 'torn' && tn.copy === c1[0], 'after the torn lift the module declares it (listNote: torn, the copy\'s base name) for the account\'s section', tn);
  ok(Array.isArray(paths) && paths.length === 0 && typeof S.lostSlug === 'function' && S.lostSlug('ci') === true, 'then the list starts empty — and a path it may have lost is known as such for this run (the door answers it «try again later»)', { paths });
  stopAll(S);
  fs.writeFileSync(file, TORN, { mode: 0o600 });   // the same torn bytes met again at the next start
  const S2 = fresh().callersStore(dir, { secrets: box });
  try { S2.paths(); } catch { }
  await until(() => typeof S2.torn === 'function' && !!S2.torn());
  ok(copies().length === 1 && !!(S2.torn && S2.torn()) && S2.torn().copy === c1[0], 'a second start over the same torn bytes finds their copy and makes none', copies());
  stopAll(S2);
}

console.log('② THE PENDING CODES: pair-pending.json held on a failed read');
{
  const dir = dirOf('pending'); const file = path.join(dir, WH.PENDING_FILE);
  const NOW = Date.now();
  const row = { slug: 'ci', callerId: 'c-0000cccc', tokenEnc: box.seal(PT.mintToken('webhook')), nonce: 'f'.repeat(32), name: 'made-up hub', repair: false, person: true, mintedAt: NOW, exp: NOW + WP.CODE_TTL_MS, spent: false, spentAt: null };
  fs.writeFileSync(file, JSON.stringify({ v: 1, rows: [row] }), { mode: 0o600 });
  const before = onDisk(file);
  const undo = refuse(file);
  const door = WH.pairPendingDoor(dir, { secrets: box });
  const pm = WP.createPending();
  const b = codeOf(() => pm.bind({ read: door.read, write: door.write }, NOW));
  const put = codeOf(() => pm.put({ slug: 'ci', callerId: 'c-0000ffff', token: PT.mintToken('webhook'), nonce: 'e'.repeat(32) }, NOW));
  const w = codeOf(() => door.write([{ slug: 'ci', callerId: 'c-0000ffff', token: PT.mintToken('webhook'), nonce: 'e'.repeat(32), exp: NOW + 1 }]));
  ok(!!b && b.code === PCODE && b.status === 503, 'a failed read is no «no code pending»: the bind is refused BY NAME (503 webhook_pairing_unread)', b);
  ok(!!w && w.code === PCODE && onDisk(file) === before && !put, 'a write is refused by name and the file is byte for byte what it was (the code minted before is not written over)', { write: w, same: onDisk(file) === before });
  undo();
  let rebound = false;
  if (door && typeof door === 'object') door.onLift = () => { pm.bind({ read: door.read, write: door.write }, Date.now()); rebound = true; };
  const lifted = await HOLD.readAgainOf(WH.PENDING_FILE);
  const got = pm.get('ci', 'c-0000cccc', Date.now());
  ok(lifted === true && rebound && !!got && got.nonce === row.nonce, 'the read again LIFTS: the door binds again and the code minted before is pending (its token opened)', { lifted, rebound, got: !!got });
  try { door.stop && door.stop(); } catch { }
}

console.log('③ THE ROUTES: a real engine and the real routes on loopback');
const ENG = require('../src/server/channels-engine.js');
const express = require('express');
const routePath = require.resolve('../src/routes/webhook.js');
const chanPath = require.resolve('../src/routes/channels.js');
async function instance(tag) {
  const dataDir = scratch('wh-held-' + tag);
  delete require.cache[routePath]; delete require.cache[chanPath];
  const R = require(routePath);
  const bc = [];
  const settings = { 'channels.pushCoalesceSeconds': 0, 'webhook.allowPrivateReplyUrl': true };
  const jl = (...a) => said.push(a.map(String).join(' '));   // r3223: the engine's OWN journal is read by the secret lens too
  const eng = ENG.create({ dataDir, env: {}, broadcast: (m) => bc.push(m), log: { log: jl, warn: jl, error: jl }, deliver: { async deliverToConversation() { return { ok: true, lane: 'message' }; }, stashFor() {} }, serverSetting: (k) => settings[k], liveSessions: () => [], httpInbound: true });
  const deps = { getEngine: () => eng, dataDir, serverSetting: (k) => settings[k], now: () => Date.now() };
  R.setup(deps);
  require(chanPath).setup({ getEngine: () => eng });
  const app = express(); app.use(R.router);
  const srv = http.createServer(app);
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  app.locals.instancePublicUrl = `http://127.0.0.1:${port}`;
  const bodies = [];
  const call = (method, p, { headers = {}, body = null } = {}) => new Promise((resolve) => {
    const b = body === null ? null : typeof body === 'string' ? body : JSON.stringify(body);
    const req = http.request({ host: '127.0.0.1', port, method, path: p, headers: { ...(b !== null ? { 'Content-Type': 'application/json', 'Content-Length': String(Buffer.byteLength(b)) } : {}), ...headers } }, (res) => { let t = ''; res.on('data', (c) => { t += c; }); res.on('end', () => { bodies.push(t); let j = null; try { j = JSON.parse(t); } catch { } resolve({ status: res.statusCode, headers: res.headers, t, j }); }); });
    req.on('error', (e) => resolve({ status: 0, t: String(e.code), j: null }));
    if (b !== null) req.write(b); req.end();
  });
  const whDir = path.join(dataDir, 'channels', 'webhook');
  const halt = () => new Promise((r) => { try { eng.stop && eng.stop(); } catch { } srv.closeAllConnections && srv.closeAllConnections(); srv.close(() => r()); });
  // the store the engine and the routes share: the module copy loaded NOW (① loaded fresh copies of it)
  return { dataDir, whDir, eng, R, deps, call, bodies, bc, halt, store: () => require('../src/channels/webhook.js').callersStore(whDir) };
}
const A = await instance('a');
try {
  const mk = await A.call('POST', '/api/channels/webhook/paths', { body: { slug: 'ci', title: 'CI' } });
  const rg = await A.call('POST', '/api/channels/webhook/paths/ci/callers', { body: { name: 'made-up ci bot', auth: 'bearer', delivery: { mode: 'poll' } } });
  const tok = rg.j && rg.j.token, cid = rg.j && rg.j.caller && rg.j.caller.id;
  const hook = (text) => A.call('POST', '/hook/ci', { headers: { Authorization: `Bearer ${tok}` }, body: { text } });
  const first = await hook('made-up event one');
  const code1 = await A.call('POST', '/api/channels/webhook/paths/ci/pair-code', { body: { name: 'made-up hub' } });
  ok(mk.status === 200 && rg.status === 200 && !!tok && first.status === 200 && code1.status === 200 && !!(code1.j && code1.j.code), 'FIXTURE: a path, a Bearer caller and one call taken in; one pairing code pending', [mk.status, rg.status, first.status, code1.status]);
  const cfile = path.join(A.whDir, 'callers.json'), pfile = path.join(A.whDir, WH.PENDING_FILE);
  const pBefore = onDisk(pfile), cSnap = snapOf(cfile), pSnap = snapOf(pfile);   // r6429: each held file's bytes AND identity
  // the next start meets an unreadable callers.json (its doc dropped; the routes' first look reads it again)
  const undoC = refuse(cfile);
  A.store().reset();
  const statsBefore = A.R.stats(), slotsBefore = A.R.ipGate.size();
  const h1 = await hook('made-up event two');
  const statsAfter = A.R.stats(), slotsAfter = A.R.ipGate.size();
  ok(h1.status === 503 && h1.j && h1.j.error === 'try-again-later' && h1.headers['retry-after'] === '60', 'a registered caller\'s call while held hears «try again later» (503, Retry-After 60) — never the 401 of an unknown caller', { status: h1.status, body: h1.j });
  ok(statsAfter.bodyReads === statsBefore.bodyReads && statsAfter.accepted === statsBefore.accepted && slotsAfter === slotsBefore && !A.R.ipGate.blocked('127.0.0.1', Date.now()), 'nothing is read, stored or charged for it (no body read, nothing accepted, the stranger gate not charged)', { before: statsBefore.bodyReads, after: statsAfter.bodyReads });
  const poll = await A.call('GET', '/api/channels/webhook/ci/replies', { headers: { Authorization: `Bearer ${tok}` } });
  ok(poll.status === 503 && poll.j && poll.j.error === 'try-again-later', 'its poll hears «try again later» too, never 401', { status: poll.status, body: poll.j });
  const list = await A.call('GET', '/api/channels/webhook/paths');
  const newPath = await A.call('POST', '/api/channels/webhook/paths', { body: { slug: 'made-up-new', title: 'new' } });
  const reg = await A.call('POST', '/api/channels/webhook/paths/ci/callers', { body: { name: 'second made-up caller', auth: 'bearer' } });
  const rot = await A.call('POST', `/api/channels/webhook/paths/ci/callers/${cid}/rotate`, { body: {} });
  const pc = await A.call('POST', '/api/channels/webhook/paths/ci/pair-code', { body: {} });
  const join = await A.call('POST', '/api/channels/webhook/join', { body: { code: 'made-up-not-a-code' } });
  const owners = [['the paths list', list], ['a new path', newPath], ['a registration', reg], ['a rotation', rot], ['a pairing code', pc], ['a join', join]];
  ok(owners.every(([, r]) => r.status === 503 && r.j && r.j.code === CODE && /webhook callers/.test(r.j.error)), 'every owner verb is refused BY NAME (503 webhook_callers_unread, the hold\'s words): the paths list, a new path, a registration, a rotation, a pairing code, a join', owners.map(([w, r]) => `${w}: ${r.status} ${r.j && r.j.code}`));
  const held = heldFiles(A.whDir, [['callers', cfile, cSnap], ['pending', pfile, pSnap]]);   // r6429: every clause printed; another store's temp said
  ok(held.ok, 'callers.json and pair-pending.json are byte for byte what they were — the same files, no write tried over them', held.facts);
  if (held.facts.otherTemps.length) console.log(`    · another store's write in flight in their folder at the check (said, not judged): ${held.facts.otherTemps.join(', ')}`);
  // r3223 (1) + (3): the account's digest row carries the module's note; the engine names the account a hold kept out of its Vault listing
  const dg = A.eng.digest();
  const whRow = ((dg && dg.adapters) || []).find((a) => a.id === 'webhook');
  ok(!!whRow && whRow.listNote && whRow.listNote.code === 'held', 'the account\'s digest row carries the list\'s note (held) — the section says it where a person looks', whRow && whRow.listNote);
  try { A.eng.vaultRows(); } catch { }
  const vh = typeof A.eng.vaultHeld === 'function' ? A.eng.vaultHeld() : null;
  const inv = require('../src/vault-inventory.js').inventoryOf([{ store: 'channels', rows: [], held: vh || [] }]);
  const chStore = inv.stores.find((x) => x.store === 'channels');
  ok(Array.isArray(vh) && vh.some((h) => h.entry === 'webhook' && h.code === CODE) && !!chStore && Array.isArray(chStore.held) && chStore.held.some((h) => h.code === CODE), 'the engine names the account a hold kept out of its Vault listing (vaultHeld), and the inventory carries it on the store (the window says one line — never a silently shorter list)', { vh, held: chStore && chStore.held });
  // r3223 (5): a joiner words a held peer's TRUE cause (an older peer's body without `why` keeps today's words)
  const jr = A.R.joinRefusal ? A.R.joinRefusal({ status: 503, body: JSON.stringify({ ok: false, code: 'store-blocked', why: 'callers-held', error: 'x' }) }, 'Hub A') : null;
  const jo = A.R.joinRefusal ? A.R.joinRefusal({ status: 503, body: JSON.stringify({ ok: false, code: 'store-blocked', error: 'x' }) }, 'Hub A') : null;
  ok(!!jr && jr.code === 'peer-paused' && /cannot read its webhook callers or pairing codes/.test(jr.error) && !/channels are paused/.test(jr.error) && !!jo && /channels are paused/.test(jo.error), 'a joiner words a held peer\'s true cause («cannot read its webhook callers or pairing codes»); a peer that names no cause keeps the paused words', { jr, jo });
  const dc = WP.decodeCode(code1.j.code, Date.now());
  const comp = await A.call('POST', '/api/channels/webhook/ci/pair', { headers: { 'X-Webhook-Caller': dc.ok ? dc.caller : 'c-00000000' }, body: '{}' });
  ok(comp.status === 503 && comp.j && comp.j.code === 'store-blocked' && comp.j.why === 'callers-held' && !!A.R.pending.get('ci', dc.caller, Date.now()) && !A.R.pending.get('ci', dc.caller, Date.now()).spent, 'the completion of a pairing answers store-blocked (the other side reads «try the same code again once it reads»): the code not spent', { status: comp.status, body: comp.j });
  let send = null; try { send = await A.eng.composeEach({ kind: 'user' }, 'webhook', 'ci', { direct: true, text: 'made-up reply', recipients: [cid] }); } catch (e) { send = { thrown: String(e && e.message) }; }
  const sendText = JSON.stringify(send);
  ok(/cannot read its webhook callers/.test(sendText) && !/no longer a caller|no caller|not-found/.test(sendText), 'an owner\'s send says the hold, never «no longer a caller» or «not found»', sendText.slice(0, 300));
  // THE LIFT: the read again answers — the same call is taken in, the list is whole
  undoC();
  const lifted = await HOLD.readAgainOf('callers.json');
  const h2 = await hook('made-up event three');
  const list2 = await A.call('GET', '/api/channels/webhook/paths');
  const ci = list2.j && (list2.j.paths || []).find((p) => p.slug === 'ci');
  ok(lifted === true && h2.status === 200 && !!ci && ci.callers.some((c) => c.id === cid), 'after the lift the same caller\'s call is taken in and the paths list is whole — with no restart', { lifted, hook: h2.status, list: list2.status });
  // THE PENDING CODES held at a start of the routes (a fresh bind over an unreadable pair-pending.json)
  const undoP = refuse(pfile);
  A.R.setup(A.deps);
  const pc2 = await A.call('POST', '/api/channels/webhook/paths/ci/pair-code', { body: {} });
  ok(pc2.status === 503 && pc2.j && pc2.j.code === PCODE && onDisk(pfile) === pBefore, 'with pair-pending.json held a new pairing code is refused BY NAME (503 webhook_pairing_unread), the file unchanged — the code minted before is not written over', { status: pc2.status, code: pc2.j && pc2.j.code, same: onDisk(pfile) === pBefore });
  undoP();
  const liftedP = await HOLD.readAgainOf(WH.PENDING_FILE);
  ok(liftedP === true && !!A.R.pending.get('ci', dc.caller, Date.now()), 'the lift binds the codes again: the one minted before is pending', { liftedP });
  // THE SECRET LENS over every answer, journal line and broadcast of this part
  let sealedPending = []; try { sealedPending = (JSON.parse(onDisk(pfile) || '{}').rows || []).map((r) => r.tokenEnc).filter(Boolean); } catch { }
  const lens = [tok, PT.tokenHash(String(tok)), code1.j.code, ...sealedPending];
  const seen = [...A.bodies.filter((b) => !b.includes('"shownOnce":true')), ...said, ...A.bc.map((m) => JSON.stringify(m))];
  ok(!!tok && sealedPending.length >= 1 && lens.every((x) => !seen.some((t) => t.includes(x))), 'THE SECRET LENS: no token, token hash or pairing code in any answer (but the two shown once), journal line or broadcast', seen.filter((t) => lens.some((x) => t.includes(x))).map((t) => t.slice(0, 80)));
} finally { await A.halt(); }
{
  // a torn lift of this run: the path it lost answers «try again later», never «unknown»; the paths list names the copy
  const B = await instance('b');
  try {
    await B.call('POST', '/api/channels/webhook/paths', { body: { slug: 'ci', title: 'CI' } });
    const rg = await B.call('POST', '/api/channels/webhook/paths/ci/callers', { body: { name: 'made-up ci bot', auth: 'bearer', delivery: { mode: 'none' } } });
    const tok = rg.j && rg.j.token;
    const cfile = path.join(B.whDir, 'callers.json');
    fs.writeFileSync(cfile, '{"v":1,"paths":{"ci":', { mode: 0o600 });
    B.store().reset();
    try { B.store().paths(); } catch { }
    await until(() => { const s = B.store(); return typeof s.torn === 'function' && !!s.torn(); });
    const h = await B.call('POST', '/hook/ci', { headers: { Authorization: `Bearer ${tok}` }, body: { text: 'made-up event' } });
    const l = await B.call('GET', '/api/channels/webhook/paths');
    ok(h.status === 503 && h.j && h.j.error === 'try-again-later', 'after a torn lift a caller of the path it lost hears «try again later» this run, never 401', { status: h.status, body: h.j });
    ok(l.status === 200 && l.j && l.j.torn && /^callers\.json\.corrupt-/.test(l.j.torn.copy), 'the paths list says the list was damaged and names its copy (the page words it in place)', l.j);
    const bRow = ((B.eng.digest() || {}).adapters || []).find((a) => a.id === 'webhook');
    ok(!!bRow && bRow.listNote && bRow.listNote.code === 'torn' && /^callers\.json\.corrupt-/.test(bRow.listNote.copy), 'after a torn lift the account\'s digest row says so with the copy\'s name — the section says it once no path is left (r3223 (1))', bRow && bRow.listNote);
  } finally { await B.halt(); }
}
{
  // the page words both held codes and the torn lift, in zh and ja too (the rows move to the family's ONE table when it is in base)
  const page = onDisk(path.join(REPO, 'src/lib/webhook-view.js')) || '';
  const zh = onDisk(path.join(REPO, 'src/lib/i18n-zh.js')) || '', ja = onDisk(path.join(REPO, 'src/lib/i18n-ja.js')) || '';
  const keys = [...page.matchAll(/t\("(The webhook callers list was damaged[^"]*)"/g)].map((m) => m[1]);
  const held = /const HELD_CODES = new Set\(\['webhook_callers_unread', 'webhook_pairing_unread'\]\);/.test(page) && /export function heldWords\(r\) \{ return r && HELD_CODES\.has\(r\.code\) \? String\(r\.error \|\| r\.code\) : null; \}/.test(page);
  // B-f276 follow (主开发 r3314, lane bl-phone-ui): the family's ONE table now holds both rows (src/lib/utils.js HELD_WORDS, this lane's words) — so
  // the two sentences are the TABLE's, in both dictionaries; before the table held them, in neither (this unit never wrote them there)
  const U = onDisk(path.join(REPO, 'src/lib/utils.js')) || '';
  const tabled = ['webhook_callers_unread', 'webhook_pairing_unread'].every((c) => U.includes(`\n  ${c}: () => t('`));
  const notHere = ['VibeSpace cannot read its webhook callers', 'VibeSpace cannot read its pending pairing codes'].every((w) => (tabled ? zh.includes(w) && ja.includes(w) : !zh.includes(w) && !ja.includes(w)));
  ok(held && notHere && /export function tornWords/.test(page) && keys.length === 1 && !/restore/i.test(keys[0]) && zh.includes(JSON.stringify(keys[0]) + ':') && ja.includes(JSON.stringify(keys[0]) + ':'), 'the page says both held codes IN PLACE (the hub\'s words until the family\'s ONE table holds their rows — r3168: never in this unit\'s dictionaries) and words the torn lift in zh and ja (never «restore that copy»)', { held, notHere, keys });
}

{
  // r3223 (1) + (3): the section and the Vault window say it, in zh and ja too
  const view = onDisk(path.join(REPO, 'src/lib/webhook-view.js')) || '', panel = onDisk(path.join(REPO, 'src/lib/channels-panel.js')) || '', vw = onDisk(path.join(REPO, 'src/lib/vault-window.js')) || '';
  const zh = onDisk(path.join(REPO, 'src/lib/i18n-zh.js')) || '', ja = onDisk(path.join(REPO, 'src/lib/i18n-ja.js')) || '';
  const vkey = (vw.match(/t\("(Some stored values cannot be listed right now: \{what\}[^"]*)"/) || [])[1];
  ok(/export function listNoteWords\(note, \{ t = tDevice, held = \(\) => null \} = \{\}\)/.test(view) && panel.includes("listNoteWords(a.listNote, { held: (code) => heldWordsOf({ code }) })") && !/from '\.\/utils\.js'/.test(view)
    && !!vkey && vw.includes("'held-parts'") && zh.includes(JSON.stringify(vkey) + ':') && ja.includes(JSON.stringify(vkey) + ':'),
    'the account section says the list\'s note (the family table\'s held words, or the torn words) and the Vault window says what a hold kept out, in zh and ja — the words module stays DOM-free', { vkey: !!vkey });
}
console.log('④ RED CONTROLS');
// r6429 THE PLACED WINDOW, kept as a leg: the box's red formed at will in a scratch folder — another store's paced write IN FLIGHT at the check
// (the people memo's own temp shape) is said and never judged; a write tried over a held file (its temp at the check) is red; the same bytes
// put back by a rename (a new inode) are red. RED CONTROL: the old clause (any temp name in the folder reds) on the in-flight plant reads false
{ const pd = dirOf('temps'), pf = plant(pd), snap = snapOf(pf), other = path.join(pd, `people.json.tmp-${process.pid}-w`);
  fs.writeFileSync(other, '{}');
  const flying = heldFiles(pd, [['callers', pf, snap]]), oldOnFlying = onDisk(pf) === snap.bytes && tmpLeft(pd).length === 0;
  fs.rmSync(other);
  const ppf = path.join(pd, WH.PENDING_FILE); fs.writeFileSync(ppf, '{"v":1,"rows":[]}'); const psnap = snapOf(ppf);
  const half = pf + '.tmp-1-a', phalf = ppf + '.tmp-1-c'; fs.writeFileSync(half, 'made-up half'); fs.writeFileSync(phalf, 'made-up half');
  const tried = heldFiles(pd, [['callers', pf, snap], ['pending', ppf, psnap]]);
  fs.rmSync(half); fs.rmSync(phalf);
  const back = pf + '.tmp-1-b'; fs.writeFileSync(back, onDisk(pf)); fs.renameSync(back, pf);
  const putBack = heldFiles(pd, [['callers', pf, snap]]);
  ok(flying.ok && flying.facts.otherTemps.length === 1 && oldOnFlying === false && !tried.ok && tried.facts.callers.temps.length === 1 && tried.facts.pending.temps.length === 1 && tried.facts.otherTemps.length === 0 && !putBack.ok && putBack.facts.callers.bytes === true && putBack.facts.callers.id === false,
    'THE PLACED WINDOW (主开发 r6429): another store\'s write in flight in a held file\'s folder is said, never judged; a write tried over either held file is red; the same bytes put back by a rename are red — RED CONTROL: the old clause on the in-flight plant reads false',
    { flying: flying.facts, oldOnFlying, tried: tried.facts, putBack: putBack.facts }); }
{
  const dir = dirOf('control'); const file = plant(dir); const before = onDisk(file);
  const undo = refuse(file);
  const cutRead = mutant('src/channels/webhook.js', [["    hold.refuse('reading the webhook callers');\n", '']]);
  let s1 = null; try { s1 = cutRead && cutRead.callersStore(dir, { secrets: box }); } catch { s1 = null; }
  let p1 = null; try { p1 = s1 ? s1.paths() : null; } catch (e) { p1 = e.code; }
  ok(Array.isArray(p1) && p1.length === 0, 'CONTROL: the store with its read guard cut answers «no paths» over the unread file — ①\'s first leg turns RED', p1);
  stopAll(s1);
  const cutBoth = mutant('src/channels/webhook.js', [["    hold.refuse('reading the webhook callers');\n", ''], ["if (!hold.writable('a webhook callers change')) throw hold.refusal('this change'); ", '']]);
  let s2 = null; try { s2 = cutBoth && cutBoth.callersStore(path.join(dir), { secrets: box }); } catch { s2 = null; }
  try { if (s2) await s2.putPath('made-up-new', { title: 'new' }); } catch { }   // B-574d: its landing awaited (the process's writer)
  const after = onDisk(file);
  ok(!!s2 && after !== before && JSON.parse(after).paths['made-up-new'] && !JSON.parse(after).paths.ci, 'CONTROL: with its read and save guards cut, a new path writes over the file — every made-up caller gone (the release\'s shape)', { after: after && after.slice(0, 120) });
  stopAll(s2);
  undo();
}

// ── ⑤ B-574d «webhook» (lane lg-store-writes, 主开发 r14464): BOTH FILES RIDE THE STORE WRITER ────────────────────────────────────
// Each writer here is the real store writer over the STAND-IN thread (scripts/fixtures/store-stand-writer.cjs): a placed hold («until»,
// lifted by the leg — a fact, never a clock), a placed failure, its witness `applied`. W1 each writing verb answers only once its change
// LANDED (no answer while the write is held; the file holds the change at the answer) — and the pending codes' door the same. W2 a revoke
// is refused IN MEMORY during that hold, and the person who saw «revoked» has it ON DISK (the file read at the answer). W3–W11: see the
// head of this file (r14486 / r14494: each miss says what holds here; no ghost; the modes; the reset guard). Each with its RED (an
// in-memory copy of the module).
console.log('⑤ B-574d «webhook»: callers.json and the pending codes ride the store writer — each answer at its landing');
{
  const SW = require('../src/store-writer.js');
  const SAND = require('./fixtures/store-stand-writer.cjs').make(dirOf('stand'));
  const quietW = { log() { }, warn() { }, error() { } };
  const writers = [];
  const mkW = () => { const W = SW.create({ log: quietW, workerPath: SAND.path, graceMs: 30000, durableMs: 60000 }); writers.push(W); return W; };
  const inFlight = (W, f) => W.stats().some((x) => x.file === f && x.inflight);
  const CF = 'callers.json', PF = WH.PENDING_FILE;
  const holds = (base) => SAND.applied(base).filter((x) => x === 'hold').length;
  const rowOf = (f, id) => { try { return (JSON.parse(onDisk(f)).paths.ci.callers || []).find((c) => c.id === id) || null; } catch { return null; } };
  const W5SRC = 'src/channels/webhook.js';
  const VERBS = {
    putPath: (S) => S.putPath('w1-new', { title: 'W1' }),
    register: (S) => S.register('ci', { name: 'w1 made-up bot', auth: 'bearer', delivery: { mode: 'none' } }),
    rotate: (S) => S.rotate('ci', 'c-0000aaaa'),
    revoke: (S) => S.revoke('ci', 'c-0000aaaa'),
    setDelivery: (S) => S.setDelivery('ci', 'c-0000aaaa', { mode: 'none' }),
    pair: (S) => S.pair('ci', { id: 'c-0000dddd', name: 'made-up peer', token: PT.mintToken('webhook'), outToken: PT.mintToken('webhook'), outCaller: 'c-0000eeee', replyUrl: 'https://peer.example.invalid/hook/ci' }),
    unregister: (S) => S.unregister('ci', 'c-0000bbbb'),
  };
  /** one verb over a planted list, its write HELD on the thread: answered while held? the file at the answer? */
  const verbScene = async (Mod, verb, tag) => {
    const dir = dirOf(`w1-${verb}-${tag}`); const file = plant(dir); const W = mkW();
    const S = Mod.callersStore(dir, { secrets: box, writer: W }); S.paths();   // the first read: the planted list
    const before = onDisk(file);
    SAND.clearApplied(CF); SAND.holdUntil(CF);
    let answered = false, atAnswer = null;
    const p = VERBS[verb](S).then((v) => { answered = true; atAnswer = onDisk(file); return v; }, (e) => { answered = true; throw e; });
    p.catch(() => { });
    // the thread's OWN witness: the hold in force (a write the main thread posted may not have reached the thread yet) — a law never
    // answers while held; a red copy answers at once, then its write still meets the hold
    await until(() => holds(CF) >= 1 || answered, 5000);
    const heldAnswered = answered;
    const flying = await until(() => holds(CF) >= 1, 5000);
    const r = { flying: inFlight(W, file), heldAnswered, heldDisk: onDisk(file) === before, held: holds(CF) };
    SAND.unhold(CF);
    try { r.out = await p; } catch (e) { r.err = e && e.code; }
    r.changedAtAnswer = atAnswer !== null && atAnswer !== before; r.flyingSeen = flying;
    stopAll(S);
    return r;
  };
  const law = {};
  for (const verb of Object.keys(VERBS)) law[verb] = await verbScene(WH, verb, 'law');
  ok(Object.values(law).every((r) => r.flying && !r.heldAnswered && r.heldDisk && r.held >= 1 && !r.err && r.changedAtAnswer), 'W1 each writing verb (a new path, a registration, a rotation, a revocation, a delivery change, a pairing, a take-back) answers only once its change LANDED — no answer while its write is held on the thread (the file as it was), the file holding the change at the answer', Object.fromEntries(Object.entries(law).map(([v, r]) => [v, `${r.flying ? 'held' : 'NOT held'}/${r.heldAnswered ? 'ANSWERED while held' : 'waited'}/${r.changedAtAnswer ? 'on disk at the answer' : 'NOT on disk'}${r.err ? '/' + r.err : ''}`])));
  ok(!!(law.register.out && law.register.out.token) && !!(law.rotate.out && law.rotate.out.token), 'W1 …the registration and the rotation hand out their credential at that answer (shown once, with its row on disk)');
  const early = mutant(W5SRC, [["  const landed = () => landedOr(writerOf(S), file, 'the webhook callers');", '  const landed = () => Promise.resolve();']]);
  if (!early) ok(false, 'RED W1: its anchor is gone from src/channels/webhook.js (the copy could not be made)');
  else {
    const rx = { register: await verbScene(early, 'register', 'red'), revoke: await verbScene(early, 'revoke', 'red') };
    ok(Object.values(rx).every((r) => r.held >= 1 && r.heldAnswered), 'RED W1 (a copy whose verbs answer before their landing — the hold applied on the thread): a registration hands out its credential, and a revocation says «revoked», while the write is still held', Object.fromEntries(Object.entries(rx).map(([v, r]) => [v, { held: r.held, answeredWhileHeld: r.heldAnswered }])));
  }
  { // W1 (the pending codes' door): its landed() answers only once the codes handed to it are on disk
    const dir = dirOf('w1-pending'); const file = path.join(dir, PF); const W = mkW();
    const door = WH.pairPendingDoor(dir, { secrets: box, writer: W }); door.read();
    SAND.clearApplied(PF); SAND.holdUntil(PF);
    door.write([{ slug: 'ci', callerId: 'c-0000ffff', token: PT.mintToken('webhook'), nonce: 'e'.repeat(32), exp: Date.now() + 60000 }]);
    let landed = false; const lp = door.landed().then(() => { landed = true; });
    await until(() => holds(PF) >= 1 || landed, 5000);   // the thread's own witness (the write held)
    const during = { landed, disk: onDisk(file), held: holds(PF) };
    SAND.unhold(PF); await lp;
    let rows = null; try { rows = JSON.parse(onDisk(file)).rows; } catch { rows = null; }
    ok(during.held >= 1 && !during.landed && during.disk === null && Array.isArray(rows) && rows.length === 1 && typeof rows[0].tokenEnc === 'string' && !('token' in rows[0]), 'W1 …the pending codes\' door hands its sealed rows to the writer and its landed() — what a pairing code waits for before it is shown — answers only once they are on disk', { during, rows: rows && rows.length });
    try { door.stop(); } catch { }
  }
  // W2 — 主开发 r14464 (a): the revoke refused in MEMORY during the hold, its «revoked» answered only with it ON DISK
  const revokeScene = async (Mod, tag) => {
    const dir = dirOf('w2-' + tag); const file = plant(dir); const W = mkW();
    const S = Mod.callersStore(dir, { secrets: box, writer: W }); S.paths();
    SAND.clearApplied(CF); SAND.holdUntil(CF);
    let atAnswer = null;
    const p = S.revoke('ci', 'c-0000aaaa').then((v) => { atAnswer = rowOf(file, 'c-0000aaaa'); return v; });
    p.catch(() => { });
    await until(() => holds(CF) >= 1 || atAnswer !== null, 5000);   // the thread's own witness (the write held)
    const c = S.caller('ci', 'c-0000aaaa'), dd = rowOf(file, 'c-0000aaaa');
    const r = { held: holds(CF), refusedInMemory: !!(c && c.revokedAt && !c.tokenHash && S.keyOf(c) === null), oldOnDisk: !!(dd && !dd.revokedAt && dd.tokenHash), answeredWhileHeld: atAnswer !== null };
    SAND.unhold(CF);
    let v = null; try { v = await p; } catch (e) { r.err = e && e.code; }
    r.saidRevoked = !!(v && v.revokedAt); r.onDiskAtAnswer = !!(atAnswer && atAnswer.revokedAt && !atAnswer.tokenHash);
    stopAll(S);
    return r;
  };
  const w2 = await revokeScene(WH, 'law');
  ok(w2.held >= 1 && w2.refusedInMemory && w2.oldOnDisk && !w2.answeredWhileHeld && w2.saidRevoked && w2.onDiskAtAnswer, 'W2 a revoke is refused IN MEMORY at once (its credential gone, the caller refused) while its write is held — the file still the old one — and «revoked» is answered ONLY with it on disk: a person who saw «revoked» always has it on disk (a hub killed before the landing never said it: the next life reads the file as it was, which nobody was told had changed — the release\'s own kill before its synchronous write)', w2);
  const late = mutant(W5SRC, [
    ["doc = next;\n    writerOf(S).dirty(file, { name: 'webhook-callers.write', produce: () => (doc ? JSON.stringify(doc, null, 2) : null),", "globalThis.__whPend = next;\n    writerOf(S).dirty(file, { name: 'webhook-callers.write', produce: () => JSON.stringify(globalThis.__whPend || doc, null, 2),"],
    ["  const landed = () => landedOr(writerOf(S), file, 'the webhook callers');", "  const landed = () => landedOr(writerOf(S), file, 'the webhook callers').then(() => { if (globalThis.__whPend) { doc = globalThis.__whPend; globalThis.__whPend = null; } });"]]);
  if (!late) ok(false, 'RED W2: its anchors are gone from src/channels/webhook.js (the copy could not be made)');
  else { const w2x = await revokeScene(late, 'red'); ok(w2x.held >= 1 && !w2x.refusedInMemory, 'RED W2 (a copy whose memory changes only at the landing — the release\'s order: written first, then believed; the hold applied): while the revoke\'s write is held its caller is still ACCEPTED', w2x); }
  // ── the misses (主开发 r14486): a verb whose landing MISSES (a placed failure on the thread) — its answer, what memory holds, the file
  const missScene = async (Mod, tag, prep, act) => {
    const dir = dirOf('miss-' + tag); const file = plant(dir); const W = mkW();
    const S = Mod.callersStore(dir, { secrets: box, writer: W }); S.paths();
    if (prep) await prep(S);
    const before = onDisk(file);
    SAND.clearApplied(CF); SAND.failOn(CF, true);
    let out = null, err = null;
    try { out = await act(S); } catch (e) { err = e; } finally { await until(() => SAND.applied(CF).includes('fail'), 5000); SAND.failOn(CF, false); }   // the placed failure stands until the thread applied it (a red copy answers before its write)
    return { failed: SAND.applied(CF).filter((x) => x === 'fail').length, out, code: err && err.code, words: err ? String(err.message) : null, sameDisk: onDisk(file) === before, S, file, W };
  };
  const PEER = { id: 'c-0000dddd', name: 'made-up peer', outCaller: 'c-0000eeee', replyUrl: 'https://peer.example.invalid/hook/ci' };
  const pairArgs = () => ({ ...PEER, token: PT.mintToken('webhook'), outToken: PT.mintToken('webhook') });
  const redOf = (label, edits) => { const m = mutant(W5SRC, edits); if (!m) ok(false, `${label}: its anchor is gone from src/channels/webhook.js (the copy could not be made)`); return m; };
  // W3 — r14486 R1: a registration whose write FAILS hands out no credential and leaves NO GHOST (its row out of memory; what lands later holds none)
  const regMiss = async (Mod, tag) => {
    const m = await missScene(Mod, 'w3-' + tag, null, (S) => S.register('ci', { name: 'w3 made-up bot', auth: 'bearer', delivery: { mode: 'none' } }));
    const mine = (c) => c.name === 'w3 made-up bot';
    const r = { failed: m.failed, token: !!(m.out && m.out.token), code: m.code, lens: !m.words || !m.words.includes(TOKEN_A), ghost: m.S.callersRaw('ci').some(mine), sameDisk: m.sameDisk };
    m.W.flushSync([m.file]);   // the storage answers: what was owed lands (the synchronous road sets the writer's 1 s backoff aside)
    r.landedGhost = (JSON.parse(onDisk(m.file)).paths.ci.callers || []).some(mine);
    stopAll(m.S); return r;
  };
  const w3 = await regMiss(WH, 'law');
  ok(w3.failed >= 1 && !w3.token && w3.code === 'failed' && w3.lens && !w3.ghost && w3.sameDisk && !w3.landedGhost, 'W3 a registration whose write FAILS hands out NO credential — a failed write\'s answer (500 `failed`, true as it stands: not registered) — and leaves NO GHOST: its row out of memory, and what lands later holds none (主开发 r14486 R1)', w3);
  { const c = redOf('RED W3', [["      try { await landed(); } catch (e) { takeBack(slug, id, mark); throw e; }   // the token leaves only with its row on disk; a miss: no ghost (R1)\n", '      landed().catch(() => { });\n']]);
    if (c) { const x = await regMiss(c, 'red-first'); ok(x.failed >= 1 && x.token && x.sameDisk, 'RED W3 (a copy that hands the credential out before its landing — the placed failure applied): the token is shown while its row is NOT on disk', x); } }
  { const c = redOf('RED W3 (R1)', [['catch (e) { takeBack(slug, id, mark); throw e; }   // the token leaves', 'catch (e) { throw e; }   // the token leaves']]);
    if (c) { const x = await regMiss(c, 'red-ghost'); ok(x.failed >= 1 && x.ghost && x.landedGhost, 'RED W3 (R1: a copy that keeps the missed row — the placed failure applied): a caller nobody holds a credential for stays in the list and lands later', x); } }
  // W6 — r14486 M1: a ROTATE whose write fails: the old token stops at once (memory first, the safe direction) and the answer SAYS SO
  const rotMiss = async (Mod, tag) => {
    const m = await missScene(Mod, 'w6-' + tag, null, (S) => S.rotate('ci', 'c-0000aaaa'));
    const c = m.S.caller('ci', 'c-0000aaaa');
    const r = { failed: m.failed, token: !!(m.out && m.out.token), code: m.code, words: m.words, oldRefused: !!c && c.tokenHash !== PT.tokenHash(TOKEN_A), sameDisk: m.sameDisk };
    m.W.flushSync([m.file]); stopAll(m.S); return r;   // what is owed lands now: no retry left to meet a later scene's placed hold
  };
  const w6 = await rotMiss(WH, 'law');
  ok(w6.failed >= 1 && !w6.token && w6.code === WH.ROTATE_NOT_SAVED && /no longer works here/.test(w6.words || '') && /not saved yet and was not shown/.test(w6.words || '') && w6.oldRefused && w6.sameDisk, 'W6 a rotate whose write FAILS: the old token is refused here at once (memory first — a rotate revokes the old one), the new one is not shown, and the answer says EXACTLY that by its own code (rotate-not-saved) — never «nothing changed» (主开发 r14486 M1)', w6);
  { const c = redOf('RED W6', [['try { await landed(); } catch (e) { throw notSaved(ROTATE_NOT_SAVED, e); }', 'await landed();']]);
    if (c) { const x = await rotMiss(c, 'red'); ok(x.failed >= 1 && x.code === 'failed' && x.oldRefused, 'RED W6 (the release\'s words over the changed state — the placed failure applied): «could not be written» while the old token is already refused here', x); } }
  // W7 — 主开发 r14494 (1): a RE-PAIR in place whose write fails. The COMPLETING side (restoreOnMiss) puts the peer's PREVIOUS row back —
  // the joiner never stored the new pairing, so the old one goes on both ways; the JOINER's own re-pair (after the other side landed) keeps
  // the new row (both sides hold it) and says so by its code
  const repairMiss = async (Mod, tag, restore) => {
    let oldEnc = null, oldOut = null;
    const m = await missScene(Mod, 'w7-' + tag, async (S) => { await S.pair('ci', pairArgs()); const c0 = S.caller('ci', PEER.id) || {}; oldEnc = c0.tokenEnc; oldOut = c0.outEnc; }, (S) => S.pair('ci', { ...pairArgs(), ...(restore ? { restoreOnMiss: true } : {}) }));
    const c = m.S.caller('ci', PEER.id) || {};
    const r = { failed: m.failed, code: m.code, words: m.words, oldBack: !!oldEnc && c.tokenEnc === oldEnc && c.outEnc === oldOut && c.generation === 1, newKept: !!oldEnc && c.tokenEnc !== oldEnc && c.generation === 2, sameDisk: m.sameDisk };
    m.W.flushSync([m.file]);   // what is owed lands now (no retry left to meet a later scene's placed hold)
    const d = rowOf(m.file, PEER.id) || {}; r.landedOld = d.tokenEnc === oldEnc && d.generation === 1;
    stopAll(m.S); return r;
  };
  const w7a = await repairMiss(WH, 'law-restore', true);
  ok(w7a.failed >= 1 && w7a.code === 'failed' && w7a.oldBack && w7a.sameDisk && w7a.landedOld, 'W7 the COMPLETING side\'s re-pair in place whose write FAILS puts the peer\'s PREVIOUS row back (restoreOnMiss) — the old pairing goes on in both directions (the joiner never stored the new one), the plain not-stored answer is true, and what lands later is the old row (主开发 r14494)', w7a);
  { const c = redOf('RED W7 (the restore)', [['if (restoreOnMiss) { putBack(slug, before, mark, wrote); throw e; } ', '']]);
    if (c) { const x = await repairMiss(c, 'red-restore', true); ok(x.failed >= 1 && x.newKept && !x.oldBack, 'RED W7 (12fb92244\'s form: the new row kept on the completing side — the placed failure applied): the old pairing is gone here while the joiner keeps it — down both ways', x); } }
  const w7b = await repairMiss(WH, 'law-keep', false);
  ok(w7b.failed >= 1 && w7b.code === WH.REPAIR_NOT_SAVED && /no longer works here/.test(w7b.words || '') && /not saved yet/.test(w7b.words || '') && w7b.newKept && w7b.sameDisk, 'W7 …the JOINER\'s own re-pair (after the other side landed) whose write FAILS keeps the new row — both sides hold the new pairing — and says so by its code (repair-not-saved)', w7b);
  { const c = redOf('RED W7 (the keep)', [['throw notSaved(REPAIR_NOT_SAVED, e); }', 'throw e; }']]);
    if (c) { const x = await repairMiss(c, 'red-keep', false); ok(x.failed >= 1 && x.code === 'failed' && x.newKept, 'RED W7 (the release\'s words over the kept state — the placed failure applied): «could not be stored» while the new pairing is already in force here', x); } }
  // W8 — r14486 R1: a pairing with a NEW peer whose write fails leaves NO GHOST (the row this side never kept is out of memory)
  const newPeerMiss = async (Mod, tag) => {
    const m = await missScene(Mod, 'w8-' + tag, null, (S) => S.pair('ci', pairArgs()));
    const r = { failed: m.failed, code: m.code, ghost: !!m.S.caller('ci', PEER.id), sameDisk: m.sameDisk };
    m.W.flushSync([m.file]); r.landedGhost = !!rowOf(m.file, PEER.id);
    stopAll(m.S); return r;
  };
  const w8 = await newPeerMiss(WH, 'law');
  ok(w8.failed >= 1 && w8.code === 'failed' && !w8.ghost && w8.sameDisk && !w8.landedGhost, 'W8 a pairing with a NEW peer whose write FAILS leaves no ghost — the peer row out of memory, nothing of it lands later; «could not be stored» is true (主开发 r14486 R1)', w8);
  { const c = redOf('RED W8', [['if (fresh) { takeBack(slug, id, mark); throw e; }', 'if (fresh) { throw e; }']]);
    if (c) { const x = await newPeerMiss(c, 'red'); ok(x.failed >= 1 && x.ghost && x.landedGhost, 'RED W8 (a copy that keeps the new peer\'s missed row — the placed failure applied): a peer row the other side never wrote stays and lands later', x); } }
  // W9 — r14486 R2: a revoke whose write fails says what is: refused here from now, not yet saved; a second press answers «revoked» once on disk
  const revMiss = async (Mod, tag) => {
    const m = await missScene(Mod, 'w9-' + tag, null, (S) => S.revoke('ci', 'c-0000aaaa'));
    const c = m.S.caller('ci', 'c-0000aaaa');
    const r = { failed: m.failed, code: m.code, words: m.words, refused: !!(c && c.revokedAt && m.S.keyOf(c) === null), sameDisk: m.sameDisk };
    m.W.flushSync([m.file]);   // the storage answers
    let again = null; try { again = await m.S.revoke('ci', 'c-0000aaaa'); } catch (e) { again = { err: e && e.code }; }
    r.secondSaysRevoked = !!(again && again.revokedAt); r.onDisk = !!(rowOf(m.file, 'c-0000aaaa') || {}).revokedAt;
    stopAll(m.S); return r;
  };
  const w9 = await revMiss(WH, 'law');
  ok(w9.failed >= 1 && w9.code === WH.REVOKE_NOT_SAVED && /refused here from now/.test(w9.words || '') && /not saved yet/.test(w9.words || '') && /written when the storage answers/.test(w9.words || '') && /revoke it again/.test(w9.words || '') && !/press/.test(w9.words || '') && w9.refused && w9.sameDisk && w9.secondSaysRevoked && w9.onDisk, 'W9 a revoke whose write FAILS says what is — refused here from now, not saved yet, written when the storage answers, revoke it again if VibeSpace restarts first (revoke-not-saved: no door the page does not draw, r14494 (3)) — and once the storage answers a second press answers «revoked» with it on disk (主开发 r14486 R2)', w9);
  { const c = redOf('RED W9', [['throw notSaved(REVOKE_NOT_SAVED, e); }   // r14486 R2', 'throw e; }   // r14486 R2']]);
    if (c) { const x = await revMiss(c, 'red'); ok(x.failed >= 1 && x.code === 'failed' && x.refused, 'RED W9 (the release\'s words over the changed state — the placed failure applied): «could not be written» while the caller is already refused here', x); } }
  // W12 + W13 — 主开发 r14525: a take-back or a put-back touches ONLY the row its own call left. A SLOW storage: the completing side's
  // pairing write is HELD and its landing MISSES BY ITS BOUND (PLACED, missAfterTheAct; never a failed write, which answers every
  // waiter); in that window a person acts on the same row (W12: a REVOKE of a re-paired
  // peer; W13: a SECOND completion re-pairing a new peer's row in place). The newer act's row stands — a revoke takes effect at once and
  // nothing gives it back — and lands once the storage answers
  // THE WINDOW IS MADE, never timed (主开发 r15414): the first landing asked of W is waited for with no bound of its own, and misses by the
  // writer's own bound only when the scene says so, its act already made; every later one waits 60 s, as M2's r8102 form. The bound ran
  // 300 ms from the call: a loaded machine passed it before the act (759d21ba8-20261222074959-both, load 52 to 59) — the put-back came
  // first, the revoke after it, and RED W12 read a row nothing had been given back to
  const missAfterTheAct = (W) => {
    let asks = 0, acted; const act = new Promise((r) => { acted = r; }), d0 = W.durable, whole = (f, o) => d0(f, { ...o, timeoutMs: 60000 });
    W.durable = (f, o = {}) => { if (asks++) return whole(f, o); whole(f, o); return act.then(() => d0(f, { ...o, timeoutMs: 20 })); };   // asked at once all the same: its write goes to the thread, and is held there
    return acted;
  };
  const raceScene = async (Mod, tag, kind) => {
    const dir = dirOf('w12-' + tag); const file = plant(dir); const W = mkW();
    const S = Mod.callersStore(dir, { secrets: box, writer: W }); S.paths();
    if (kind === 'revoke') await S.pair('ci', pairArgs());   // an existing peer, landed
    const missNow = missAfterTheAct(W);   // PLACED: the first landing misses once the act is made
    SAND.clearApplied(CF); SAND.holdUntil(CF);
    const p = S.pair('ci', { ...pairArgs(), restoreOnMiss: true }); p.catch(() => { });   // the completing side's pairing
    await until(() => holds(CF) >= 1, 5000);   // its write held on the thread
    const later = kind === 'revoke' ? S.revoke('ci', PEER.id) : S.pair('ci', { ...pairArgs(), restoreOnMiss: true });   // the act in the window
    later.catch(() => { }); missNow();
    let err = null; try { await p; } catch (e) { err = e; }   // its bound passes while the write is held: the miss
    const c = S.caller('ci', PEER.id);
    const r = { held: holds(CF), code: err && err.code, notOnDisk: !!(err && err.notOnDisk), revoked: !!(c && c.revokedAt), oldRefused: !!c && S.keyOf(c) === null, credGone: !!c && !c.tokenEnc && !c.tokenHash && !c.outEnc, row: !!c, gen: c ? c.generation : null };   // credGone: a revoked row holds no credential (r14682: the group put-back)
    SAND.unhold(CF);   // the storage answers
    try { await later; r.laterLanded = true; } catch { r.laterLanded = false; }
    const d = rowOf(file, PEER.id); r.diskRevoked = !!(d && d.revokedAt); r.diskRow = !!d; r.diskGen = d ? d.generation : null;
    stopAll(S); return r;
  };
  const w12 = await raceScene(WH, 'law-revoke', 'revoke');
  ok(w12.held >= 1 && w12.code === 'failed' && w12.notOnDisk && w12.revoked && w12.oldRefused && w12.credGone && w12.laterLanded && w12.diskRevoked, 'W12 a REVOKE between the completing side\'s save and its missed landing STANDS — the put-back leaves the revoked row alone (the old credential refused, the revoke on disk once the storage answers), and the completion\'s answer is the plain not-stored one (主开发 r14525)', w12);
  { const c = redOf('RED W12', [['      if (!stillMine(cur, mark)) return;\n', '']]);
    if (c) { const x = await raceScene(c, 'red-revoke', 'revoke'); ok(x.held >= 1 && x.code === 'failed' && (!x.revoked || !x.credGone), 'RED W12 (a put-back with no check — the hold and the placed bound applied): the revoked row is given its OLD credential back (r14682: by group, revokedAt stays — the credential the revoke dropped returns to memory and the file)', x); } }
  const w13 = await raceScene(WH, 'law-second', 'second');
  ok(w13.held >= 1 && w13.code === 'failed' && w13.notOnDisk && w13.row && w13.gen === 2 && w13.laterLanded && w13.diskRow && w13.diskGen === 2, 'W13 a SECOND completion that re-paired the new peer\'s row in the window STANDS — the first one\'s take-back leaves that row alone (generation 2, on disk once the storage answers) (主开发 r14525)', w13);
  { const c = redOf('RED W13', [['if (!p2 || !(p2.callers || []).some((x) => x.id === id && stillMine(x, mark))) return;', 'if (!p2 || !(p2.callers || []).some((x) => x.id === id)) return;']]);
    if (c) { const x = await raceScene(c, 'red-second', 'second'); ok(x.held >= 1 && x.code === 'failed' && !x.row, 'RED W13 (a take-back with no check — the hold and the placed bound applied): the second pairing\'s row is removed', x); } }
  // W14 + W15 — 主开发 r14682 (1) (3): THE PUT-BACK RESTORES BY GROUP; THE TAKE-BACK KEEPS ITS MARK. A slow landing that MISSES BY ITS
  // BOUND (placed, as W12). W14 — a re-pair on the completing side; inside its window a person SAVES A DELIVERY and the peer CALLS (its
  // last call's time): the miss puts the OLD credentials back and keeps the edit and the last call. W15 — a registration; inside its
  // window a ROTATE (the row's own mark moves: the take-back leaves it, the rotated row stands) or a DELIVERY edit (the mark stands: the
  // row leaves memory — no ghost first — and the edit with it, NAMED in the line)
  const EDITED = { mode: 'reply-url', replyUrl: 'https://peer.example.invalid/hook/edited' }, CALLED = 1234567;
  const groupScene = async (Mod, tag) => {
    const dir = dirOf('w14-' + tag); const file = plant(dir); const W = mkW();
    const S = Mod.callersStore(dir, { secrets: box, writer: W }); S.paths();
    await S.pair('ci', pairArgs());   // the existing peer, landed
    const c0 = S.caller('ci', PEER.id) || {}; const oldEnc = c0.tokenEnc, oldOut = c0.outEnc;
    const missNow = missAfterTheAct(W);   // PLACED: the re-pair's landing misses once the act is made
    SAND.clearApplied(CF); SAND.holdUntil(CF);
    const p = S.pair('ci', { ...pairArgs(), restoreOnMiss: true }); p.catch(() => { });
    await until(() => holds(CF) >= 1, 5000);
    const ed = S.setDelivery('ci', PEER.id, EDITED); ed.catch(() => { });   // a person's delivery edit inside the window
    S.noteCall('ci', PEER.id, CALLED);   // the peer's call inside the window
    missNow();
    let err = null; try { await p; } catch (e) { err = e; }
    const c = S.caller('ci', PEER.id) || {};
    const r = { held: holds(CF), code: err && err.code, oldBack: c.tokenEnc === oldEnc && c.outEnc === oldOut && c.generation === 1, editKept: (c.delivery || {}).replyUrl === EDITED.replyUrl, callKept: c.lastCallAt === CALLED };
    SAND.unhold(CF);
    try { await ed; r.editSaved = true; } catch { r.editSaved = false; }
    const d = rowOf(file, PEER.id) || {}; r.diskOld = d.tokenEnc === oldEnc && d.generation === 1; r.diskEdit = (d.delivery || {}).replyUrl === EDITED.replyUrl;
    stopAll(S); return r;
  };
  const w14 = await groupScene(WH, 'law');
  ok(w14.held >= 1 && w14.code === 'failed' && w14.oldBack && w14.editKept && w14.callKept && w14.editSaved && w14.diskOld && w14.diskEdit, 'W14 a re-pair\'s slow MISS on the completing side puts back BY GROUP — the old credentials back (generation 1), while a delivery a person SAVED inside the window and the peer\'s last call stand (the edit on disk with the old credentials) (主开发 r14682 (1))', w14);
  { const c = redOf('RED W14', [["      const cur = p2.callers[i];\n", "      p2.callers[i] = row; save(n2); bus.emit('change', { slug, id: row.id }); return; const cur = p2.callers[i];\n"]]);
    if (c) { const x = await groupScene(c, 'red'); ok(x.held >= 1 && x.oldBack && !x.editKept && !x.callKept, 'RED W14 (the whole previous row laid back — 09197b64d\'s form; the placed bound applied): the saved delivery edit and the last call are gone', x); } }
  // W16 + W17 — 主开发 r14728: ONE LOOK AT THE MARK, THREE GROUPS UNDER IT. A re-pair on the completing side that CHANGES the reply address
  // and the name, its landing missing by its placed bound (as W12). W16 — inside its window a SECOND completion of the same peer with the
  // same new address is made (the generation moves, its own credentials): nothing of the first goes back — the row keeps the newer
  // pairing's address and name with its credentials, on disk once the storage answers. W17 — no act in the window (r14728 (b)): the old
  // credentials, the old address and the old name all go back, on disk
  const MOVED = { replyUrl: 'https://peer.example.invalid/hook/moved', name: 'made-up peer moved' };
  const changeScene = async (Mod, tag, second) => {
    const dir = dirOf('w16-' + tag); const file = plant(dir); const W = mkW();
    const S = Mod.callersStore(dir, { secrets: box, writer: W }); S.paths();
    await S.pair('ci', pairArgs());   // the existing peer, landed (the old address and name)
    const c0 = S.caller('ci', PEER.id) || {}; const oldEnc = c0.tokenEnc, oldUrl = (c0.delivery || {}).replyUrl, oldName = c0.name;
    const missNow = missAfterTheAct(W);   // PLACED: the first re-pair's landing misses once the act is made
    SAND.clearApplied(CF); SAND.holdUntil(CF);
    const p = S.pair('ci', { ...pairArgs(), ...MOVED, restoreOnMiss: true }); p.catch(() => { });   // completion one: a NEW address and name
    await until(() => holds(CF) >= 1, 5000);   // its write held on the thread
    const later = second ? S.pair('ci', { ...pairArgs(), ...MOVED, restoreOnMiss: true }) : null; if (later) later.catch(() => { });   // completion two: the same new address
    missNow();
    let err = null; try { await p; } catch (e) { err = e; }   // its bound passes while the write is held: the miss
    const c = S.caller('ci', PEER.id) || {};
    const r = { held: holds(CF), code: err && err.code, gen: c.generation, oldCred: c.tokenEnc === oldEnc, newUrl: (c.delivery || {}).replyUrl === MOVED.replyUrl, oldUrlBack: (c.delivery || {}).replyUrl === oldUrl, newName: c.name === MOVED.name, oldNameBack: c.name === oldName };
    SAND.unhold(CF);   // the storage answers
    if (later) { try { await later; r.laterLanded = true; } catch { r.laterLanded = false; } }
    r.landed = await W.durable(file);   // the newest version on disk
    const d = rowOf(file, PEER.id) || {}; r.diskGen = d.generation; r.diskNewUrl = (d.delivery || {}).replyUrl === MOVED.replyUrl; r.diskOldUrl = (d.delivery || {}).replyUrl === oldUrl; r.diskNewName = d.name === MOVED.name; r.diskOldName = d.name === oldName;
    stopAll(S); return r;
  };
  const w16 = await changeScene(WH, 'law-second', true);
  ok(w16.held >= 1 && w16.code === 'failed' && w16.gen === 3 && !w16.oldCred && w16.newUrl && w16.newName && w16.laterLanded && w16.landed && w16.diskGen === 3 && w16.diskNewUrl && w16.diskNewName, 'W16 a SECOND completion inside a re-pair\'s slow miss STANDS WHOLE — the first one\'s put-back finds the mark moved and puts back nothing: the newer pairing\'s credentials (generation 3) keep its own address and name, in memory and on disk (主开发 r14728)', w16);
  { const c = redOf('RED W16', [['if (!stillMine(cur, mark)) return;\n      for (const k of CRED_GROUP) {', 'if (stillMine(cur, mark)) for (const k of CRED_GROUP) {']]);
    if (c) { const x = await changeScene(c, 'red-second', true); ok(x.held >= 1 && x.code === 'failed' && x.gen === 3 && x.oldUrlBack && x.diskGen === 3 && x.diskOldUrl, 'RED W16 (the delivery and the name put back outside the mark — 9497735d5\'s form; the placed bound applied): the newest credentials hold the OLD address, on disk — every send goes to the stale address', x); } }
  const w17 = await changeScene(WH, 'law-plain', false);
  ok(w17.held >= 1 && w17.code === 'failed' && w17.gen === 1 && w17.oldCred && w17.oldUrlBack && w17.oldNameBack && w17.landed && w17.diskGen === 1 && w17.diskOldUrl && w17.diskOldName, 'W17 a re-pair that CHANGED the address and the name and missed with nothing in its window puts all three groups back — the old credentials (generation 1), the old address, the old name, on disk (主开发 r14728 (b))', w17);
  { const c = redOf('RED W17', [['if (wrote && row.delivery && sameJ(cur.delivery, wrote.delivery))', 'if (false)'], ['if (wrote && cur.name === wrote.name)', 'if (false)']]);
    if (c) { const x = await changeScene(c, 'red-plain', false); ok(x.held >= 1 && x.code === 'failed' && x.gen === 1 && x.oldCred && x.newUrl && x.diskGen === 1 && x.diskNewUrl, 'RED W17 (the credential group alone put back — the placed bound applied): the OLD pairing\'s credentials with the NEW pairing\'s address, on disk — a pairing neither side holds', x); } }
  const regRace = async (Mod, tag, act) => {
    const dir = dirOf('w15-' + tag); const file = plant(dir); const W = mkW();
    const S = Mod.callersStore(dir, { secrets: box, writer: W }); S.paths();
    const missNow = missAfterTheAct(W);   // PLACED: the registration's landing misses once the act is made
    SAND.clearApplied(CF); SAND.holdUntil(CF);
    const p = S.register('ci', { name: 'w15 made-up bot', auth: 'bearer', delivery: { mode: 'none' } }); p.catch(() => { });
    const id = (S.callersRaw('ci').find((x) => x.name === 'w15 made-up bot') || {}).id;   // the row in memory from its call
    await until(() => holds(CF) >= 1, 5000);
    const later = act === 'rotate' ? S.rotate('ci', id) : S.setDelivery('ci', id, { mode: 'poll' }); later.catch(() => { }); missNow();
    let err = null; try { await p; } catch (e) { err = e; }
    const c = id ? S.caller('ci', id) : null;
    const r = { act, held: holds(CF), code: err && err.code, row: !!c, gen: c ? c.generation : null };
    SAND.unhold(CF);
    try { await later; r.laterLanded = true; } catch { r.laterLanded = false; }
    r.diskRow = !!(id && rowOf(file, id));
    stopAll(S); return r;
  };
  const w15r = await regRace(WH, 'law-rotate', 'rotate');
  ok(w15r.held >= 1 && w15r.code === 'failed' && w15r.row && w15r.gen === 2 && w15r.laterLanded && w15r.diskRow, 'W15 a registration\'s take-back keeps ITS OWN MARK — a rotate inside its slow miss moved the row on (generation 2, its new credential shown to the person): the take-back leaves it and the rotated row lands (主开发 r14682 (3))', w15r);
  { const c = redOf('RED W15', [['if (!p2 || !(p2.callers || []).some((x) => x.id === id && stillMine(x, mark))) return;', 'if (!p2 || !(p2.callers || []).some((x) => x.id === id)) return;']]);
    if (c) { const x = await regRace(c, 'red-rotate', 'rotate'); ok(x.held >= 1 && x.code === 'failed' && !x.row, 'RED W15 (a take-back without its mark — the hold and the placed bound applied): the rotated row is removed, its shown credential with it', x); } }
  const w15d = await regRace(WH, 'law-delivery', 'delivery');
  ok(w15d.held >= 1 && w15d.code === 'failed' && !w15d.row && !w15d.diskRow, 'W15 …a DELIVERY edit inside a registration\'s miss leaves its mark as it was: the row nobody holds a credential for leaves memory (no ghost first) and the edit with it — NAMED in the line (主开发 r14682 (1))', w15d);
  // W10 — r14486 R4: callers.json 0600 and its folder 0700 under the writer (the folder's mode set at the write: a 0755 folder made 0700)
  const modeScene = async (Mod, tag) => {
    const dir = path.join(dirOf('w10-' + tag), 'webhook'); fs.mkdirSync(dir, { mode: 0o755 }); fs.chmodSync(dir, 0o755); const W = mkW();
    const S = Mod.callersStore(dir, { secrets: box, writer: W }); S.paths();   // nothing there: it starts empty
    await S.putPath('ci', { title: 'CI' }); await S.register('ci', { name: 'w10 made-up bot', auth: 'bearer', delivery: { mode: 'none' } });
    const r = { file: (fs.statSync(path.join(dir, CF)).mode & 0o777).toString(8), dir: (fs.statSync(dir).mode & 0o777).toString(8) };
    stopAll(S); return r;
  };
  const w10 = await modeScene(WH, 'law');
  ok(w10.file === '600' && w10.dir === '700', 'W10 under the store writer callers.json is 0600 and its folder 0700 — a folder found 0755 is made 0700 at the write (主开发 r14486 R4)', w10);
  { const c = redOf('RED W10', [['mode: FILE_MODE, makeDir: true, dirMode: DIR_MODE, rank: 0', 'makeDir: true, rank: 0']]);
    if (c) { const x = await modeScene(c, 'red'); ok(x.dir !== '700', 'RED W10 (a copy that hands the writer no modes): the folder keeps 0755', x); } }
  // W11 — r14486 R4: reset() keeps memory while a change is still owed to the writer (else the next read takes the OLD file back)
  const resetScene = async (Mod, tag) => {
    const dir = dirOf('w11-' + tag); const file = plant(dir); const W = mkW();
    const S = Mod.callersStore(dir, { secrets: box, writer: W }); S.paths();
    SAND.clearApplied(CF); SAND.holdUntil(CF);
    const p = S.putPath('w11-new', { title: 'W11' }); p.catch(() => { });
    await until(() => holds(CF) >= 1, 5000);   // the thread's own witness: the write held
    S.reset();   // a reset while that change is still owed
    let kept = null; try { kept = !!S.path('w11-new'); } catch (e) { kept = e && e.code; }
    const r = { held: holds(CF), kept };
    SAND.unhold(CF); try { await p; } catch { }
    try { r.landed = !!JSON.parse(onDisk(file)).paths['w11-new']; } catch { r.landed = false; }
    stopAll(S); return r;
  };
  const w11 = await resetScene(WH, 'law');
  ok(w11.held >= 1 && w11.kept === true && w11.landed, 'W11 a reset while a change is still owed to the writer keeps memory — the change is still read, and lands (主开发 r14486 R4)', w11);
  { const c = redOf('RED W11', [['if (!hold.held() && !(typeof W.pending === \'function\' && W.pending(file))) doc = null;', 'if (!hold.held()) doc = null;']]);
    if (c) { const x = await resetScene(c, 'red'); ok(x.held >= 1 && x.kept === false, 'RED W11 (a copy whose reset drops memory with a write owed — the hold applied): the next read takes the old file back, the change gone from memory', x); } }
  // W4 + W5 — a dropped-poll count writes nothing at once (owed, the writer's pace: not urgent, nothing in flight); the exit's rank-0 pass writes it
  const dropScene = async (Mod, tag) => {
    const dir = dirOf('w4-' + tag); const file = plant(dir); const W = mkW();
    const S = Mod.callersStore(dir, { secrets: box, writer: W }); S.paths();
    const before = onDisk(file);
    S.notePollDropped('ci', 'c-0000aaaa', 3);
    const st = W.stats().find((x) => x.file === file) || {};
    const r = { inflight: inFlight(W, file), urgent: !!st.urgent, disk: onDisk(file) === before, mem: (S.caller('ci', 'c-0000aaaa') || {}).pollDropped === 3, owed: typeof W.pending === 'function' && !!W.pending(file) };
    W.exitFlush({ only: 'rank0' });
    r.rank0 = (rowOf(file, 'c-0000aaaa') || {}).pollDropped === 3;
    stopAll(S);
    return r;
  };
  const w4 = await dropScene(WH, 'law');
  ok(!w4.inflight && !w4.urgent && w4.disk && w4.mem && w4.owed, 'W4 a dropped-poll count writes NOTHING at once — the count in memory, owed to the writer on its pace (not urgent, no write in flight), the file as it was', w4);
  ok(w4.rank0, 'W5 the exit\'s rank-0 pass writes an owed callers change (callers.json is rank 0: the credentials and their revokes, nothing can make them again)', w4);
  const DROP = 'c.pollDropped = (Number(c.pollDropped) || 0) + n; save(next); } },';
  for (const [label, plant2, words] of [
    ['RED W4 (at the drop)', 'c.pollDropped = (Number(c.pollDropped) || 0) + n; save(next); writerOf(S).flushSync([file]); } },', 'a copy that writes at each drop — the release\'s shape: the file changes at the drop itself'],
    ['RED W4 (a landing asked)', 'c.pollDropped = (Number(c.pollDropped) || 0) + n; save(next); landed().catch(() => { }); } },', 'a copy whose count asks for its landing: the count rides urgent at once'],
    ['RED W4 (urgent)', "c.pollDropped = (Number(c.pollDropped) || 0) + n; save(next); writerOf(S).dirty(file, { name: 'webhook-callers.write', urgent: true }); } },", 'a copy whose count rides urgent: it jumps the writer\'s pace']]) {
    const c = redOf(label, [[DROP, plant2]]);
    if (c) { const x = await dropScene(c, label.replace(/\W+/g, '-')); ok(x.inflight || x.urgent || !x.disk, `${label}: ${words} (W4's own leg reads red on it)`, x); }
  }
  const noRank = redOf('RED W5', [[', rank: 0, answers: true }); }', ', answers: true }); }']]);
  if (noRank) { const w5x = await dropScene(noRank, 'red-rank'); ok(w5x.owed && !w5x.rank0, 'RED W5 (a copy without rank 0): the exit\'s rank-0 pass leaves the owed callers change unwritten', w5x); }
  for (const W of writers) { try { W.stop(); } catch { } }
}
console.log(`\n${fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`} — ${((Date.now() - T0) / 1000).toFixed(1)} s`);
process.exit(fail ? 1 : 0);
