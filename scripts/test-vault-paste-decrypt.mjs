#!/usr/bin/env node
// test-vault-paste-decrypt — B-0830 U3b (lane lg-vault-file, 主开发 r6077 / r6208): AN AGENT ASKS THE OWNER TO DECRYPT A KEY. Split out
// of test-vault-paste (its legs took that suite past THE TIER RULE's 10 s), over the same REAL doors in their own small world: the
// REAL src/auth.js gate, the REAL routes (src/routes/vault.js), the REAL vault engine, the REAL For-you store, the REAL run door, and
// ONE contents door shared by the routes and the paste door, wired as the hub wires it. Fast tier.
//   ⑧e THE ASK refused BY NAME (nothing filed): a key the asker may not use (ONE answer), plain, another format, another place word;
//      r6077 (b) no ssh-keygen / no memory place AT THE ASK; ONE card (its words; no who-may-use line in the item); one ask a key.
//      THE ANSWER through THE decrypt road (the engine's store stood in): a bearer ⇒ human_only, no window ⇒ reveal_needs_password,
//      two wrong tries keep the card (no count), the right one settles it (DECRYPTED), the row's decrypt answers the open card,
//      Refuse ⇒ ten quiet minutes, a lock withdraws it. THREE REDS (the ask without readiness; an answer that settles on a wrong
//      passphrase; a decrypt that tells no card). THE REAL ROAD with the real ssh-keygen and its LEAK REDS with their control
//      (a named skip without the tool or a memory place).
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import Module, { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';   // FIRST after node's own (§113)
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const express = require(path.join(REPO, 'node_modules/express'));
const { Auth } = require(path.join(REPO, 'src/auth.js'));
const VE = require(path.join(REPO, 'src/server/vault-engine.js'));
const VC = require(path.join(REPO, 'src/server/vault-contents.js'));
const RUN = require(path.join(REPO, 'src/server/vault-run-door.js'));
const P = require(path.join(REPO, 'src/vault-paste.js'));
const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok() was handed a ${typeof c} as its condition (arguments swapped, or not a verdict): ${n}`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
const okF = (c, n, e) => ok(c, `${n} — ${JSON.stringify(e)}`, e);   // a leg that judges prints every fact it judges, on a pass too
const ROOT = scratch('vault-paste-decrypt');
const PW = 'second password for the decrypt suite';
const LOGS = [], FRAMES = [], STASH = [], ANSWERS = [];
const log = { log: (m) => LOGS.push(String(m)), warn: (m) => LOGS.push(String(m)), error: (m) => LOGS.push(String(m)) };
/** A copy of a product file with ONE named edit (the anchor EXACTLY once), compiled in place of the real one. */
function mutant(rel, from, to) {
  const abs = path.join(REPO, rel), src = fs.readFileSync(abs, 'utf8');
  const n = src.split(from).length - 1;
  if (n !== 1) throw new Error(`mutant anchor ${n ? 'not unique' : 'missing'} in ${rel} (${n}×): ${from.slice(0, 80)}`);
  const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs));
  m._compile(src.replace(from, to), abs);
  return m.exports;
}
/** THE WORLD: two running conversations (their session tokens), the real doors on a scratch dir, ONE contents door. */
function makeWorld(name, { door = null, contentsMod = null } = {}) {
  const dataDir = path.join(ROOT, name); fs.mkdirSync(dataDir, { recursive: true });
  const auth = new Auth(dataDir, {});
  auth.setPassword('signin-' + name);
  const vault = VE.create({ dataDir, kdf: { N: 1024, r: 8, p: 1 }, log, idleTimer: false, bcast: (m) => FRAMES.push(JSON.stringify(m)) });
  const userTodos = new UserTodoManager({ dataDir, onChange: (snap) => FRAMES.push(JSON.stringify(snap)), expirySweepMs: 0 });
  const deliver = { stashFor: (cid, env) => { STASH.push({ cid, ...env }); return { stored: true }; } };
  const sources = { secrets: () => VC.secretSource({ vault }) };
  const vaultRun = RUN.create({ dataDir, vault, sources, userTodos, log: (m) => LOGS.push(String(m)), liveOf: () => true });
  let pasteRef = null;
  const contents = (contentsMod || VC).create({ vault, sources, runFacts: (row) => vaultRun.rowFacts(row), forgetApprovals: (id) => vaultRun.forgetEntry(id, { why: 'revoked' }), onDecrypted: (e) => { if (pasteRef && typeof pasteRef.decryptedElsewhere === 'function') pasteRef.decryptedElsewhere(e); } });
  const paste = (door || require(path.join(REPO, 'src/server/vault-paste-door.js'))).create({ vault, userTodos, deliver, vaultRun, contents, log: (m) => LOGS.push(String(m)) });
  pasteRef = paste;
  const SESSION_TOKEN = 'vsst_' + crypto.randomBytes(16).toString('hex'), OTHER_TOKEN = 'vsst_' + crypto.randomBytes(16).toString('hex');
  const activeSessions = new Map([
    ['w1', { agentToken: SESSION_TOKEN, claudeSessionId: 'cid-asker-1', backend: 'claude', _webuiId: 'w1', name: 'Lane asker' }],
    ['w2', { agentToken: OTHER_TOKEN, claudeSessionId: 'cid-other-2', backend: 'claude', _webuiId: 'w2', name: 'Other lane' }],
  ]);
  const app = express();
  app.use(auth.middleware());
  auth.registerRoutes(app);
  app.use(express.json());
  require(path.join(REPO, 'src/routes/vault.js')).registerVaultRoutes(app, { vault, activeSessions, getJobs: () => ({ jobByToken: () => null }), contents, run: vaultRun, paste, who: (req) => Auth.signInHandle(req) });
  return { dataDir, auth, vault, userTodos, vaultRun, paste, contents, app, SESSION_TOKEN, OTHER_TOKEN, activeSessions };
}
async function serve(w) {
  const srv = await new Promise((r) => { const s = w.app.listen(0, '127.0.0.1', () => r(s)); });
  const PORT = srv.address().port, OWN = `http://127.0.0.1:${PORT}`;
  const PAGE = { cookie: `vs_token=${w.auth.issueToken('owner')}`, 'sec-fetch-site': 'same-origin', origin: OWN };
  const hit = (p, { method = 'POST', headers = PAGE, body } = {}) => new Promise((resolve, reject) => {
    const b = method === 'GET' ? null : JSON.stringify(body || {});
    const h = { ...headers };
    if (b !== null) { h['content-type'] = 'application/json'; h['content-length'] = Buffer.byteLength(b); }
    const r = http.request({ host: '127.0.0.1', port: PORT, path: p, method, headers: h }, (x) => {
      let d = ''; x.on('data', (c) => d += c);
      x.on('end', () => { ANSWERS.push(d); let j = null; try { j = JSON.parse(d); } catch { } resolve({ status: x.statusCode, json: j || {} }); });
    });
    r.on('error', reject); r.end(b === null ? undefined : b);
  });
  const agent = (token, body) => hit('/api/agent/vault/secret-request', { headers: { authorization: 'Bearer ' + token }, body });
  return { srv, hit, agent, PAGE, OWN };
}
const openReqs = (w) => (w.userTodos.snapshot().open || []).filter((i) => i.action && i.action.type === P.ACTION_TYPE);

console.log('⑧e B-0830 U3b (主开发 r6077) — AN AGENT ASKS THE OWNER TO DECRYPT A KEY: refused by name at the ask, one card, the passphrase typed by a person through THE decrypt road');
{
  const { execFileSync } = require('node:child_process');
  const u32 = (x) => { const b = Buffer.alloc(4); b.writeUInt32BE(x); return b; };
  const sstr = (x) => { const b = Buffer.isBuffer(x) ? x : Buffer.from(String(x), 'latin1'); return Buffer.concat([u32(b.length), b]); };
  const A = ['OPENSSH', 'PRIVATE', 'KEY'].join(' ');   // made at run time (no key literal in the tree)
  const shapeOf = (enc) => {   // an OpenSSH-SHAPED key (its header read for its facts; never decrypted): encrypted ⇔ a cipher named
    const { publicKey } = crypto.generateKeyPairSync('ed25519');
    const blob = Buffer.concat([sstr('ssh-ed25519'), sstr(Buffer.from(publicKey.export({ format: 'jwk' }).x, 'base64url'))]);
    const body = Buffer.concat([Buffer.from('openssh-key-v1\0', 'latin1'), sstr(enc ? 'aes256-ctr' : 'none'), sstr(enc ? 'bcrypt' : 'none'), sstr(enc ? Buffer.concat([sstr(crypto.randomBytes(16)), u32(16)]) : Buffer.alloc(0)), u32(1), sstr(blob), sstr(crypto.randomBytes(160))]);
    return Buffer.from([`-----BEGIN ${A}-----`, ...body.toString('base64').match(/.{1,70}/g), `-----END ${A}-----`, ''].join('\n'), 'latin1');
  };
  const PEM_ENC = Buffer.from([['-----BEGIN', 'RSA', 'PRIVATE', 'KEY-----'].join(' '), 'Proc-Type: 4,ENCRYPTED', 'DEK-Info: AES-128-CBC,' + crypto.randomBytes(16).toString('hex').toUpperCase(), '', crypto.randomBytes(300).toString('base64'), ['-----END', 'RSA', 'PRIVATE', 'KEY-----'].join(' '), ''].join('\n'));
  const world = async (name, opts = {}) => { const w = makeWorld(name, opts); ok((await w.vault.setup(PW)).ok, `⑧e ${name}: the vault is set up`); return { w, s: await serve(w) }; };
  const ASK = { words: 'decrypt this key for runs', purpose: 'deploy the site' };
  const ask = (s, token, ref) => s.agent(token, { kind: 'decrypt', entry: ref, ...ASK });
  const cardsOf = (w) => openReqs(w).filter((i) => i.action.kind === 'decrypt');
  const ready = (w, r) => { w.vault.fileDecryptReady = async () => r; };   // the hub's readiness stood in (the real one: a memory place + ssh-keygen)
  const OWN = 'agent:cid-asker-1/deploy-key', OWN_REF = 'vault://agent:cid-asker-1/deploy-key';
  // ── THE ASK (every machine)
  const { w: wa, s: sa } = await world('decrypt-ask');
  ready(wa, { ok: true });
  ok((await wa.vault.agentFilePut(OWN, shapeOf(true), { filename: 'id_ed25519', actor: 'Lane asker' })).ok && (await wa.vault.agentFilePut('agent:cid-asker-1/plain-key', shapeOf(false), { filename: 'id_plain', actor: 'Lane asker' })).ok && (await wa.vault.agentFilePut('agent:cid-asker-1/legacy-key', PEM_ENC, { filename: 'legacy.pem', actor: 'Lane asker' })).ok, '⑧e the asker\'s own keys are stored: an encrypted OpenSSH key, a plain one, an encrypted PEM');
  ok((await wa.vault.filePut('keyfile:0b1b2b3b4b', shapeOf(true), { filename: 'shared_key', prov: 'uploaded', label: 'Shared key' })).ok, '⑧e the owner\'s encrypted key is stored (closed)');
  const stranger = await ask(sa, wa.SESSION_TOKEN, 'vault://secrets/keyfile:0b1b2b3b4b/file');
  const notMine = await ask(sa, wa.OTHER_TOKEN, OWN_REF);
  const plain = await ask(sa, wa.SESSION_TOKEN, 'vault://agent:cid-asker-1/plain-key');
  const legacy = await ask(sa, wa.SESSION_TOKEN, 'vault://agent:cid-asker-1/legacy-key');
  const badRef = await sa.agent(wa.SESSION_TOKEN, { kind: 'decrypt', entry: OWN_REF, into: 'llm.apiKey', ...ASK });
  okF(stranger.status === 403 && stranger.json.code === 'use_not_granted' && notMine.status === 403 && notMine.json.code === 'use_not_granted' && plain.json.code === 'not_encrypted' && legacy.json.code === 'decrypt_unsupported' && /ssh-keygen -p -N/.test(legacy.json.words || legacy.json.error || '') && badRef.json.code === 'decrypt_reference' && cardsOf(wa).length === 0,
    '⑧e THE ASK\'s BOUNDARY, each refused BY NAME and nothing filed: a key the asker may not use (the owner\'s closed key; another conversation\'s own key) ⇒ use_not_granted, ONE answer for both; a plain key ⇒ not_encrypted; an encrypted PEM ⇒ decrypt_unsupported with the recipe; another place word with it ⇒ decrypt_reference', { stranger: stranger.json.code, notMine: notMine.json.code, plain: plain.json.code, legacy: legacy.json.code, badRef: badRef.json.code });
  ready(wa, { ok: false, code: 'decrypt_no_tool' });
  const noTool = await ask(sa, wa.SESSION_TOKEN, OWN_REF);
  ready(wa, { ok: false, code: 'decrypt_no_memory_place', why: 'its runtime folder is not a memory file system' });
  const noPlace = await ask(sa, wa.SESSION_TOKEN, OWN_REF);
  okF(noTool.status === 501 && /openssh-client/.test(noTool.json.words || noTool.json.error || '') && noPlace.status === 501 && /ssh-keygen -p -N/.test(noPlace.json.words || noPlace.json.error || '') && cardsOf(wa).length === 0,
    '⑧e r6077 (b): NO CARD THAT CANNOT BE ANSWERED — no ssh-keygen ⇒ decrypt_no_tool naming what to install; no memory place ⇒ decrypt_no_memory_place with the recipe; refused AT THE ASK, nothing filed', { noTool: [noTool.status, noTool.json.code], noPlace: [noPlace.status, noPlace.json.code] });
  ready(wa, { ok: true });
  const mine = await ask(sa, wa.SESSION_TOKEN, OWN_REF);
  const again = await ask(sa, wa.SESSION_TOKEN, OWN_REF);
  const card = cardsOf(wa)[0] || {};
  okF(mine.status === 200 && mine.json.ok && /^sr-/.test(mine.json.requestId) && mine.json.target && mine.json.target.decrypt === OWN_REF && again.json.already === 'open' && cardsOf(wa).length === 1
    && /asks you to decrypt a key in the vault/.test(card.text || '') && String(card.detail || '').includes(OWN_REF) && /that conversation's own key/.test(card.detail || '') && !/may use it/.test(card.detail || '') && card.action && card.action.entry === OWN && card.action.ref === OWN_REF,
    '⑧e its own encrypted OpenSSH key ⇒ ONE card (asked again: «already open»): who asks, the key and its reference, its own key said, what the press does — and NO who-may-use line in the item (the box reads it live through the row dialog\'s own function, r6077 (d))', { code: mine.json.code, card: { text: card.text, action: card.action } });
  ok((await wa.vaultRun.setRunnable({ id: 'secrets:keyfile:0b1b2b3b4b#file', on: true, reauthed: true })) !== undefined, '⑧e the owner turns the shared key on for agent runs');
  const first = await ask(sa, wa.SESSION_TOKEN, 'vault://secrets/keyfile:0b1b2b3b4b/file');
  const second = await ask(sa, wa.OTHER_TOKEN, 'vault://secrets/keyfile:0b1b2b3b4b/file');
  okF(first.json.ok && second.status === 409 && second.json.code === 'decrypt_asked', '⑧e r6077 (g): ONE open ask a key — another conversation that may use it is told the user is already asked', { first: first.json.code || 'ok', second: second.json.code });
  // ── THE ANSWER (every machine: the engine's store stood in — the strip itself is test-vault-contents T)
  const keepDecrypt = wa.vault.fileDecrypt;
  let stood = { ok: false, code: 'wrong_passphrase' }; const calls = [];
  wa.vault.fileDecrypt = async (name, pass) => { calls.push(name); return stood; };
  const ansOf = (id, body, headers) => sa.hit(`/api/vault/secret-requests/${id}/answer`, { headers: headers || sa.PAGE, body });
  const bearer = await ansOf(mine.json.requestId, { answer: 'store', passphrase: 'typed words' }, { ...sa.PAGE, authorization: 'Bearer ' + wa.SESSION_TOKEN });
  const noWin = await ansOf(mine.json.requestId, { answer: 'store', passphrase: 'typed words', sig: 'unknown' });
  const win = (await sa.hit('/api/vault/reveal-session', { body: { password: PW } })).json.page;
  const WIN = { ...sa.PAGE, 'x-vault-page': String(win) };
  const holders = await sa.hit(`/api/vault/files/${encodeURIComponent(OWN)}/holders`, { method: 'GET', headers: WIN });
  const wrong1 = await ansOf(mine.json.requestId, { answer: 'store', passphrase: 'typed words', sig: holders.json.sig }, WIN);
  const wrong2 = await ansOf(mine.json.requestId, { answer: 'store', passphrase: 'typed words', sig: holders.json.sig }, WIN);
  okF(bearer.status === 403 && bearer.json.code === 'human_only' && noWin.json.code === 'reveal_needs_password' && holders.json.ok && holders.json.standing.some((m) => m.kind === 'own') && wrong1.json.code === 'wrong_passphrase' && wrong2.json.code === 'wrong_passphrase' && cardsOf(wa).some((i) => i.action.requestId === mine.json.requestId) && calls.length === 2,
    '⑧e r6077 (c) a bearer on the answer ⇒ human_only; (a) no page window ⇒ reveal_needs_password (the box asks the verify where it stands); (f) a wrong passphrase twice ⇒ wrong_passphrase both times, the card OPEN, no count, no lockout; an own key\'s holders name the conversation that stored it', { bearer: bearer.json.code, noWin: noWin.json.code, wrong: [wrong1.json.code, wrong2.json.code], calls: calls.length });
  stood = { ok: true, name: OWN, file: {} };
  STASH.length = 0;
  const right = await ansOf(mine.json.requestId, { answer: 'store', passphrase: 'typed words', sig: holders.json.sig }, WIN);
  const rc = STASH.find((e) => e.cid === 'cid-asker-1') || {};
  okF(right.status === 200 && right.json.outcome === 'stored' && !cardsOf(wa).some((i) => i.action.requestId === mine.json.requestId) && /DECRYPTED/.test(JSON.stringify(rc)) && /run --file KEY=/.test(JSON.stringify(rc)) && !/typed words/.test(JSON.stringify(rc)),
    '⑧e the right passphrase ⇒ stored through THE decrypt road; the card settles and the asker\'s receipt says DECRYPTED with the run road — never the passphrase', { right: right.json.outcome || right.json.code, receipt: String(rc.text || JSON.stringify(rc)).slice(0, 120) });
  STASH.length = 0;
  const rowWin = await sa.hit('/api/vault/files/decrypt', { headers: WIN, body: { id: '0b1b2b3b4b', passphrase: 'typed words', sig: (await sa.hit('/api/vault/files/0b1b2b3b4b/holders', { method: 'GET', headers: WIN })).json.sig } });
  const rc2 = STASH.find((e) => e.cid === 'cid-asker-1') || {};
  okF(rowWin.json.ok && !cardsOf(wa).some((i) => i.action.requestId === first.json.requestId) && /DECRYPTED/.test(JSON.stringify(rc2)), '⑧e (6): the ROW\'s decrypt (the Vault window\'s «Decrypt and store…») answers the open card for the same key — its asker is told DECRYPTED', { row: rowWin.json.ok || rowWin.json.code, card: cardsOf(wa).map((i) => i.action.requestId) });
  wa.vault.fileDecrypt = keepDecrypt;
  // Refuse ⇒ quiet ten minutes; a lock withdraws an open card (r6077 (g))
  ok((await wa.vault.agentFilePut('agent:cid-asker-1/second-key', shapeOf(true), { filename: 'id_second', actor: 'Lane asker' })).ok && (await wa.vault.agentFilePut('agent:cid-asker-1/third-key', shapeOf(true), { filename: 'id_third', actor: 'Lane asker' })).ok, '⑧e two more own keys');
  const r2 = await ask(sa, wa.SESSION_TOKEN, 'vault://agent:cid-asker-1/second-key');
  STASH.length = 0;
  const refuse = await ansOf(r2.json.requestId, { answer: 'deny' }, WIN);
  const quiet = await ask(sa, wa.SESSION_TOKEN, 'vault://agent:cid-asker-1/second-key');
  const r3 = await ask(sa, wa.SESSION_TOKEN, 'vault://agent:cid-asker-1/third-key');
  wa.vault.lock('test'); await wa.vault.unlock(PW);
  okF(refuse.json.outcome === 'refused' && /REFUSED/.test(JSON.stringify(STASH)) && quiet.status === 429 && quiet.json.code === 'request_quiet' && r3.json.ok && !cardsOf(wa).some((i) => i.action.requestId === r3.json.requestId),
    '⑧e r6077 (g): Refuse ⇒ REFUSED and ten quiet minutes for that key; a lock withdraws an open decrypt card — as every paste request', { refuse: refuse.json.outcome, quiet: quiet.json.code, lockLeft: cardsOf(wa).length });
  // ── THE REDS (each a copy with ONE named edit)
  const D_SRC = 'src/server/vault-paste-door.js', C_SRC = 'src/server/vault-contents.js';
  const { w: wr1, s: sr1 } = await world('decrypt-red-ready', { door: mutant(D_SRC, "    if (!rd || !rd.ok) { const c = (rd && rd.code) || 'decrypt_no_tool';", "    if (false) { const c = (rd && rd.code) || 'decrypt_no_tool';") });
  ok((await wr1.vault.agentFilePut(OWN, shapeOf(true), { filename: 'id_ed25519', actor: 'Lane asker' })).ok, '⑧e red 1: the asker\'s own key');
  ready(wr1, { ok: false, code: 'decrypt_no_tool' });
  const rr1 = await ask(sr1, wr1.SESSION_TOKEN, OWN_REF);
  ok(rr1.json.ok && cardsOf(wr1).length === 1, 'RED control: the ask without the hub\'s readiness files a card no person can answer (no ssh-keygen)', rr1.json);
  const { w: wr2, s: sr2 } = await world('decrypt-red-settle', { door: mutant(D_SRC, "    if (!r || !r.ok) return r || named('store_failed');\n    if (open.has(id)) decryptedElsewhere(q.target.entry);", "    if (open.has(id)) decryptedElsewhere(q.target.entry);") });
  ok((await wr2.vault.agentFilePut(OWN, shapeOf(true), { filename: 'id_ed25519', actor: 'Lane asker' })).ok, '⑧e red 2: the asker\'s own key');
  ready(wr2, { ok: true }); wr2.vault.fileDecrypt = async () => ({ ok: false, code: 'wrong_passphrase' });
  const a2 = await ask(sr2, wr2.SESSION_TOKEN, OWN_REF);
  const w2p = (await sr2.hit('/api/vault/reveal-session', { body: { password: PW } })).json.page;
  await sr2.hit(`/api/vault/secret-requests/${a2.json.requestId}/answer`, { headers: { ...sr2.PAGE, 'x-vault-page': String(w2p) }, body: { answer: 'store', passphrase: 'typed words', sig: 'unknown' } });
  ok(a2.json.ok && cardsOf(wr2).length === 0, 'RED control: an answer that settles whatever the store answered closes the card on a WRONG passphrase', cardsOf(wr2).length);
  const { w: wr3, s: sr3 } = await world('decrypt-red-row', { contentsMod: mutant(C_SRC, "    if (typeof onDecrypted === 'function') { try { onDecrypted(entry); } catch { } }", '') });
  ok((await wr3.vault.filePut('keyfile:0d1d2d3d4d', shapeOf(true), { filename: 'k', prov: 'uploaded', label: 'K' })).ok, '⑧e red 3: the owner\'s key');
  await wr3.vaultRun.setRunnable({ id: 'secrets:keyfile:0d1d2d3d4d#file', on: true, reauthed: true });
  ready(wr3, { ok: true }); wr3.vault.fileDecrypt = async (name) => ({ ok: true, name, file: {} });
  const a3 = await ask(sr3, wr3.SESSION_TOKEN, 'vault://secrets/keyfile:0d1d2d3d4d/file');
  const w3p = (await sr3.hit('/api/vault/reveal-session', { body: { password: PW } })).json.page;
  const W3 = { ...sr3.PAGE, 'x-vault-page': String(w3p) };
  await sr3.hit('/api/vault/files/decrypt', { headers: W3, body: { id: '0d1d2d3d4d', passphrase: 'typed words', sig: (await sr3.hit('/api/vault/files/0d1d2d3d4d/holders', { method: 'GET', headers: W3 })).json.sig } });
  ok(a3.json.ok && cardsOf(wr3).length === 1, 'RED control: a decrypt that tells no card leaves the agent\'s card open over a key that needs no passphrase any more', cardsOf(wr3).length);
  for (const x of [sa, sr1, sr2, sr3]) x.srv.close();
  // ── THE REAL ROAD AND ITS LEAK REDS (the real ssh-keygen, a memory place where its helper may run — else a named skip)
  let keygen = true; try { execFileSync('ssh-keygen', ['-?'], { stdio: 'ignore' }); } catch (e) { if (e && e.code === 'ENOENT') keygen = false; }
  const execOk = (dir) => { const f = path.join(dir, 'probe.sh'); try { fs.writeFileSync(f, '#!/bin/sh\nexit 0\n', { mode: 0o700 }); execFileSync(f, [], { stdio: 'ignore' }); return true; } catch { return false; } finally { try { fs.rmSync(f, { force: true }); } catch { } } };
  let shm = null;
  for (const base of [process.env.XDG_RUNTIME_DIR, '/dev/shm'].filter(Boolean)) { try { if (fs.statfsSync(base).type !== 0x01021994) continue; const dd = fs.mkdtempSync(path.join(base, 'vs-vault-paste-')); if (execOk(dd)) { shm = dd; break; } fs.rmSync(dd, { recursive: true, force: true }); } catch { } }
  if (!keygen || !shm) console.log(`  ⊘ SKIP ⑧e the real decrypt and its leak reds: ${!keygen ? 'no ssh-keygen on this machine' : 'no memory file system here where a helper may run'} (the ask, the answer road and the reds above ran)`);
  else {
    const envKeep = process.env.XDG_RUNTIME_DIR;
    try {
      process.env.XDG_RUNTIME_DIR = shm;
      const PASS = 'paste ' + crypto.randomBytes(6).toString('hex');
      const kdir = fs.mkdtempSync(path.join(ROOT, 'keygen-'));
      execFileSync('ssh-keygen', ['-q', '-t', 'ed25519', '-a', '2', '-N', PASS, '-C', 'paste', '-f', path.join(kdir, 'k')], { stdio: 'ignore' });
      const ENC = fs.readFileSync(path.join(kdir, 'k')); fs.rmSync(kdir, { recursive: true, force: true });
      const { w: wk, s: sk } = await world('decrypt-real');
      ok((await wk.vault.agentFilePut(OWN, ENC, { filename: 'id_ed25519', actor: 'Lane asker' })).ok, '⑧e the real encrypted key, made at run time by ssh-keygen');
      const a0 = ANSWERS.length, f0 = FRAMES.length, l0 = LOGS.length; STASH.length = 0;
      const ak = await ask(sk, wk.SESSION_TOKEN, OWN_REF);
      const wp = (await sk.hit('/api/vault/reveal-session', { body: { password: PW } })).json.page;
      const WK = { ...sk.PAGE, 'x-vault-page': String(wp) };
      const hk = await sk.hit(`/api/vault/files/${encodeURIComponent(OWN)}/holders`, { method: 'GET', headers: WK });
      const wrong = await sk.hit(`/api/vault/secret-requests/${ak.json.requestId}/answer`, { headers: WK, body: { answer: 'store', passphrase: PASS + 'x', sig: hk.json.sig } });
      const good = await sk.hit(`/api/vault/secret-requests/${ak.json.requestId}/answer`, { headers: WK, body: { answer: 'store', passphrase: PASS, sig: hk.json.sig } });
      const op = await wk.vault.fileOpen(OWN);
      const VFm = require(path.join(REPO, 'src/vault-file.js'));
      okF(ak.json.ok && wrong.json.code === 'wrong_passphrase' && good.json.outcome === 'stored' && op.ok && !VFm.encryptedOf(op.bytes) && VFm.opensshPublicOf(op.bytes).publicBlob === VFm.opensshPublicOf(ENC).publicBlob && /DECRYPTED/.test(JSON.stringify(STASH)),
        '⑧e THE REAL ROAD: the asker\'s card, a wrong passphrase (the card stays), the right one ⇒ the SAME key stored with no passphrase, the asker told DECRYPTED', { ask: ak.json.code || 'ok', wrong: wrong.json.code, good: good.json.outcome || good.json.code });
      // the leak reds: the passphrase and the key's SECRET seed (32 bytes before the private section's second copy of its public key)
      const body = Buffer.from(op.bytes.toString('latin1').split('\n').filter((l) => l && !l.startsWith('-----')).join(''), 'base64');
      const blob = Buffer.from(VFm.opensshPublicOf(op.bytes).publicBlob, 'base64'), pk = blob.subarray(blob.length - 32);
      const privSec = body.subarray(body.indexOf(blob) + blob.length);
      const second = privSec.indexOf(pk, privSec.indexOf(pk) + 1), seed = second >= 32 ? Buffer.from(privSec.subarray(second - 32, second)) : null;
      body.fill(0); if (op.bytes) op.bytes.fill(0);
      const forms = seed ? [0, 1, 2].map((k) => Buffer.concat([Buffer.alloc(k), seed]).toString('base64').slice(4, -4)) : [];
      const leakOf = (t) => { if (t.includes(PASS) || (seed && t.includes(seed.toString('latin1')))) return true; for (const f of forms) for (let i = 0; i + 16 <= f.length; i += 4) if (t.includes(f.slice(i, i + 16))) return true; return false; };
      let audit = ''; try { audit = fs.readFileSync(path.join(wk.dataDir, 'vault-audit.jsonl'), 'utf8'); } catch { }
      const snap = JSON.stringify(wk.userTodos.snapshot());
      const place = (() => { try { return fs.readdirSync(shm).flatMap((n) => fs.readdirSync(path.join(shm, n)).map((x) => `${n}/${x}`)).join('\n'); } catch { return ''; } })();
      const texts = [['the answers', ANSWERS.slice(a0).join('\n')], ['the frames', FRAMES.slice(f0).join('\n')], ['the logs', LOGS.slice(l0).join('\n')], ['the receipts', JSON.stringify(STASH)], ['the For-you items', snap], ['the audit', audit], ['the record', fs.readFileSync(path.join(wk.dataDir, 'vault.json'), 'utf8')], ['the memory place', place]];
      const leaks = texts.filter(([, t]) => leakOf(String(t))).map(([n]) => n);
      okF(!!seed && leaks.length === 0, '⑧e THE LEAK REDS over the card\'s road: the passphrase and the key\'s secret seed (raw, and its base64 at every alignment) in NO answer, frame, log line, receipt, For-you item, audit line, record — nor the memory place', { seed: !!seed, leaks });
      okF(!!seed && [`x${forms[1].slice(8, 40)}`, `raw ${seed.toString('latin1')}`, `"${PASS}"`].every((t) => leakOf(t)), '⑧e CONTROL: the same search finds each when it IS there', { seed: !!seed });
      if (seed) seed.fill(0);
      sk.srv.close();
    } finally {
      if (envKeep === undefined) delete process.env.XDG_RUNTIME_DIR; else process.env.XDG_RUNTIME_DIR = envKeep;
      fs.rmSync(shm, { recursive: true, force: true });
    }
  }
}


console.log(`\n${fail ? '✗' : '✓'} test-vault-paste-decrypt: ${pass} passed, ${fail} failed`);
if (fail) { console.log('FAIL'); process.exit(1); } else { console.log(`ALL PASS (${pass})`); process.exit(0); }
