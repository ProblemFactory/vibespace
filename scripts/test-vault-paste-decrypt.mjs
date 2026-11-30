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
//   r6252 (the round's cure): THE CARD's BOX (the bundled module on a small DOM: the masked field, empty after EVERY press, the list drawn
//      once per change, the verify exactly when the page has no window, a failed Refuse empties it, the dialog's title / discard / focus;
//      RED: the emptying gone); the oracle over five answers (RED: the entry read first); a paused key; the open ask before the PATH walk;
//      the uses list; the race (the later fact sent); the own key's forget (RED: `#file`); the REAL readiness; leak reds that read what they name.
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
  // r6252 (5): THE ORACLE's LEG CAN FAIL — beside the two encrypted keys, a PLAIN key and one of ANOTHER FORMAT the asker may not use,
  // and a reference to NO entry: every whole answer (status and body) is the same
  ok((await wa.vault.filePut('keyfile:0c2c3c4c5c', shapeOf(false), { filename: 'plain_closed', prov: 'uploaded', label: 'Plain closed' })).ok && (await wa.vault.filePut('keyfile:0e2e3e4e5e', PEM_ENC, { filename: 'legacy_closed.pem', prov: 'uploaded', label: 'Legacy closed' })).ok, '⑧e r6252 (5): a plain key and an encrypted PEM, both closed');
  const oracleOf = async (s, w) => { const one = async (token, ref) => { const r = await ask(s, token, ref); return JSON.stringify({ status: r.status, json: r.json }); }; return [await one(w.SESSION_TOKEN, 'vault://secrets/keyfile:0b1b2b3b4b/file'), await one(w.OTHER_TOKEN, OWN_REF), await one(w.SESSION_TOKEN, 'vault://secrets/keyfile:0c2c3c4c5c/file'), await one(w.SESSION_TOKEN, 'vault://secrets/keyfile:0e2e3e4e5e/file'), await one(w.SESSION_TOKEN, 'vault://secrets/keyfile:0f9f8f7f6f/file')]; };
  const oracle = await oracleOf(sa, wa);
  okF(oracle.every((x) => x === oracle[0]) && /use_not_granted/.test(oracle[0]) && cardsOf(wa).length === 0, '⑧e r6252 (5): NO ORACLE — the owner\'s closed encrypted key, another conversation\'s own key, a closed PLAIN key, a closed key of ANOTHER FORMAT and a reference to NO entry: five whole answers (status and body), all the same', { distinct: [...new Set(oracle)].length });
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
  const usesList = wa.paste.openFor('cid-asker-1');
  okF(usesList.some((x) => x.requestId === mine.json.requestId && x.place === `the decrypt of ${OWN_REF}`), '⑧e r6252 (3): the asker\'s open-asks list (vibespace-vault uses) names its open decrypt ask as what it is — «the decrypt of <ref>»', usesList.map((x) => x.place));
  ok((await wa.vaultRun.setRunnable({ id: 'secrets:keyfile:0b1b2b3b4b#file', on: true, reauthed: true })) !== undefined, '⑧e the owner turns the shared key on for agent runs');
  const first = await ask(sa, wa.SESSION_TOKEN, 'vault://secrets/keyfile:0b1b2b3b4b/file');
  const second = await ask(sa, wa.OTHER_TOKEN, 'vault://secrets/keyfile:0b1b2b3b4b/file');
  okF(first.json.ok && second.status === 409 && second.json.code === 'decrypt_asked', '⑧e r6077 (g): ONE open ask a key — another conversation that may use it is told the user is already asked', { first: first.json.code || 'ok', second: second.json.code });
  // r6252 (2): «MAY USE NOW» MEANS NOW — the same key listed PAUSED for the asker (a grant whose switch is off) is the closed key's one answer
  { const keepList = wa.vaultRun.runnableFor; const dec = (r) => { try { return decodeURIComponent(String(r || '')); } catch { return String(r || ''); } };
    wa.vaultRun.runnableFor = (c) => { const l = keepList(c); return l && Array.isArray(l.entries) ? { ...l, entries: l.entries.map((e) => (dec(e.ref) === 'vault://agent:cid-asker-1/second-key' ? { ...e, paused: true } : e)) } : l; };
    let paused = null;
    try { ok((await wa.vault.agentFilePut('agent:cid-asker-1/second-key', shapeOf(true), { filename: 'id_second', actor: 'Lane asker' })).ok, '⑧e r6252 (2): an own key listed paused (stood in)'); paused = await ask(sa, wa.SESSION_TOKEN, 'vault://agent:cid-asker-1/second-key'); } finally { wa.vaultRun.runnableFor = keepList; }
    okF(paused.status === 403 && paused.json.code === 'use_not_granted' && JSON.stringify(paused.json) === JSON.stringify(JSON.parse(oracle[0]).json), '⑧e r6252 (2): a key the asker\'s list holds PAUSED ⇒ use_not_granted, the closed key\'s one answer — never a card', { code: paused.json.code }); }
  // r6252 (7): the open ask and another conversation's ask are judged BEFORE the readiness walks the PATH folders
  { let walks = 0; wa.vault.fileDecryptReady = async () => { walks++; return { ok: false, code: 'decrypt_no_tool' }; };
    const sameAgain = await ask(sa, wa.SESSION_TOKEN, OWN_REF), otherAgain = await ask(sa, wa.OTHER_TOKEN, 'vault://secrets/keyfile:0b1b2b3b4b/file');
    okF(sameAgain.json.already === 'open' && otherAgain.json.code === 'decrypt_asked' && walks === 0, '⑧e r6252 (7): the asker\'s open ask (already open) and another conversation\'s (decrypt_asked) are answered before the readiness — no PATH walk for either', { same: sameAgain.json.already || sameAgain.json.code, other: otherAgain.json.code, walks });
    ready(wa, { ok: true }); }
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
  okF(bearer.status === 403 && bearer.json.code === 'human_only' && noWin.json.code === 'reveal_needs_password' && holders.json.ok && holders.json.standing.some((m) => m.kind === 'own' && m.name === 'Lane asker') && wrong1.json.code === 'wrong_passphrase' && wrong2.json.code === 'wrong_passphrase' && cardsOf(wa).some((i) => i.action.requestId === mine.json.requestId) && calls.length === 2,
    '⑧e r6077 (c) a bearer on the answer ⇒ human_only; (a) no page window ⇒ reveal_needs_password (the box asks the verify where it stands); (f) a wrong passphrase twice ⇒ wrong_passphrase both times, the card OPEN, no count, no lockout; an own key\'s holders name the conversation that stored it', { bearer: bearer.json.code, noWin: noWin.json.code, wrong: [wrong1.json.code, wrong2.json.code], calls: calls.length });
  // r6252 (6): NOTHING WIDENS for an agent's OWN key — memory-held approvals of it (a host pass, a shape allowed once) planted in the run door
  const OWN_ID = `secrets:${OWN}#secret`, HP = `w1\n${OWN_ID}\napi.example.com`;
  wa.vaultRun._hostPasses.set(HP, { scope: 'w1', id: OWN_ID, host: 'api.example.com', at: Date.now() }); wa.vaultRun._seen.set('pair-own-r6252', { at: Date.now(), entries: [OWN_ID] });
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
  let auditD = ''; try { auditD = fs.readFileSync(path.join(wa.dataDir, 'vault-audit.jsonl'), 'utf8'); } catch { }
  okF(!wa.vaultRun._hostPasses.has(HP) && !wa.vaultRun._seen.has('pair-own-r6252') && /"place":"decrypt:keyfile:0b1b2b3b4b"/.test(auditD), '⑧e r6252 (6): after the decrypt of the agent\'s OWN key its memory-held approvals are gone (the run door\'s forget by its own id, `#secret`); the row\'s decrypt that answered a card writes its audit line', { hostPass: wa.vaultRun._hostPasses.has(HP), seen: wa.vaultRun._seen.has('pair-own-r6252') });
  // r6252 (3) THE ROAD CHOSEN — the later fact sent as well: a Refuse (another device) lands while a Decrypt is running
  ok((await wa.vault.agentFilePut('agent:cid-asker-1/race-key', shapeOf(true), { filename: 'id_race', actor: 'Lane asker' })).ok, '⑧e r6252 (3): one more own key');
  const rk = await ask(sa, wa.SESSION_TOKEN, 'vault://agent:cid-asker-1/race-key');
  const rkTodo = (cardsOf(wa).find((i) => i.action.requestId === rk.json.requestId) || {}).id;
  let releaseR = null, entered = false; const gateR = new Promise((r) => { releaseR = r; });
  wa.vault.fileDecrypt = async (name) => { entered = true; await gateR; return { ok: true, name, file: {} }; };
  STASH.length = 0;
  const hr = await sa.hit(`/api/vault/files/${encodeURIComponent('agent:cid-asker-1/race-key')}/holders`, { method: 'GET', headers: WIN });
  const pressing = ansOf(rk.json.requestId, { answer: 'store', passphrase: 'typed words', sig: hr.json.sig }, WIN);
  for (let i = 0; i < 400 && !entered; i++) await new Promise((r) => setTimeout(r, 5));
  const refusedR = await ansOf(rk.json.requestId, { answer: 'deny' }, WIN);
  releaseR(); const pressedR = await pressing;
  const raceTexts = STASH.filter((e) => e.cid === 'cid-asker-1').map((e) => String(e.text || ''));
  const rkRec = rkTodo ? wa.userTodos.get(rkTodo) : null, rkStamp = rkRec ? require(path.join(REPO, 'src/foryou-actions.js')).decidedStamp(rkRec) : null;   // r6282 (2): the person's own card
  const raceAgain = await ask(sa, wa.SESSION_TOKEN, 'vault://agent:cid-asker-1/race-key');
  okF(entered && refusedR.json.outcome === 'refused' && pressedR.json.outcome === 'stored' && raceTexts.length === 2 && /REFUSED/.test(raceTexts[0]) && /DECRYPTED/.test(raceTexts[1]) && raceAgain.json.code !== 'request_quiet' && rkRec && rkRec.resolvedFact && rkRec.resolvedFact.endedBy === 'decrypted' && rkStamp && /^decrypted — a Refuse came while it ran · /.test(rkStamp.text),
    '⑧e r6252 (3) THE ROAD CHOSEN: a Refuse lands while a Decrypt runs — the decrypt lands, so the conversation is told DECRYPTED AFTER its REFUSED (never left with «stays as it is»), and the refusal\'s quiet is lifted; the person\'s own card reads what the agent was told (r6282 (2): «decrypted — a Refuse came while it ran»)', { stamp: rkStamp && rkStamp.text, refused: refusedR.json.outcome, pressed: pressedR.json.outcome || pressedR.json.code, receipts: raceTexts.map((x) => x.slice(0, 60)), again: raceAgain.json.code || 'filed' });
  wa.vault.fileDecrypt = keepDecrypt;
  // Refuse ⇒ quiet ten minutes; a lock withdraws an open card (r6077 (g))
  ok((await wa.vault.agentFilePut('agent:cid-asker-1/third-key', shapeOf(true), { filename: 'id_third', actor: 'Lane asker' })).ok, '⑧e one more own key (the second was stored above)');
  const r2 = await ask(sa, wa.SESSION_TOKEN, 'vault://agent:cid-asker-1/second-key');
  STASH.length = 0;
  const refuse = await ansOf(r2.json.requestId, { answer: 'deny' }, WIN);
  const quiet = await ask(sa, wa.SESSION_TOKEN, 'vault://agent:cid-asker-1/second-key');
  const r3 = await ask(sa, wa.SESSION_TOKEN, 'vault://agent:cid-asker-1/third-key');
  wa.vault.lock('test'); await wa.vault.unlock(PW);
  okF(refuse.json.outcome === 'refused' && /REFUSED/.test(JSON.stringify(STASH)) && /WITHDRAWN/.test(JSON.stringify(STASH)) && quiet.status === 429 && quiet.json.code === 'request_quiet' && r3.json.ok && !cardsOf(wa).some((i) => i.action.requestId === r3.json.requestId),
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
  const W2 = { ...sr2.PAGE, 'x-vault-page': String(w2p) }, h2 = await sr2.hit(`/api/vault/files/${encodeURIComponent(OWN)}/holders`, { method: 'GET', headers: W2 });   // r6252: the list the box showed (the store then answers the wrong passphrase, never a changed list)
  await sr2.hit(`/api/vault/secret-requests/${a2.json.requestId}/answer`, { headers: W2, body: { answer: 'store', passphrase: 'typed words', sig: h2.json.sig } });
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
  // RED (r6252 (5)): a door copy that reads the entry BEFORE the may-use judgment answers a closed plain key differently
  const { w: wr4, s: sr4 } = await world('decrypt-red-oracle', { door: mutant(D_SRC, "    if (!mine) return named('use_not_granted');\n    const f = typeof vault.fileOf === 'function' ? vault.fileOf(v.target.entry) : null;", "    const f = typeof vault.fileOf === 'function' ? vault.fileOf(v.target.entry) : null;\n    if (f && !f.encrypted) return { ok: false, code: 'not_encrypted', words: VF.WORDS.not_encrypted };\n    if (!mine) return named('use_not_granted');") });
  ready(wr4, { ok: true });
  ok((await wr4.vault.filePut('keyfile:0b1b2b3b4b', shapeOf(true), { filename: 'k', prov: 'uploaded', label: 'K' })).ok && (await wr4.vault.agentFilePut('agent:cid-asker-1/deploy-key', shapeOf(true), { filename: 'id', actor: 'Lane asker' })).ok && (await wr4.vault.filePut('keyfile:0c2c3c4c5c', shapeOf(false), { filename: 'p', prov: 'uploaded', label: 'P' })).ok && (await wr4.vault.filePut('keyfile:0e2e3e4e5e', PEM_ENC, { filename: 'l.pem', prov: 'uploaded', label: 'L' })).ok, '⑧e red 4: the same five entries');
  const oracleR = await oracleOf(sr4, wr4);
  ok(new Set(oracleR).size > 1, 'RED control: a door that reads the entry before the may-use judgment answers the closed PLAIN key «not_encrypted» — the five answers differ (an oracle)', [...new Set(oracleR)].length);
  // RED (r6252 (6)): a contents copy whose forget names every key `#file` leaves the agent's own key's memory-held approvals standing
  const { w: wr5, s: sr5 } = await world('decrypt-red-ownforget', { contentsMod: mutant(C_SRC, "`secrets:${entry}#${entry.startsWith('agent:') ? 'secret' : 'file'}`", "`secrets:${entry}#file`") });
  ready(wr5, { ok: true }); wr5.vault.fileDecrypt = async (name) => ({ ok: true, name, file: {} });
  ok((await wr5.vault.agentFilePut(OWN, shapeOf(true), { filename: 'id_ed25519', actor: 'Lane asker' })).ok, '⑧e red 5: the asker\'s own key');
  wr5.vaultRun._hostPasses.set(HP, { scope: 'w1', id: OWN_ID, host: 'api.example.com', at: Date.now() }); wr5.vaultRun._seen.set('pair-own-r6252', { at: Date.now(), entries: [OWN_ID] });
  const a5 = await ask(sr5, wr5.SESSION_TOKEN, OWN_REF);
  const w5p = (await sr5.hit('/api/vault/reveal-session', { body: { password: PW } })).json.page, W5 = { ...sr5.PAGE, 'x-vault-page': String(w5p) };
  const h5 = await sr5.hit(`/api/vault/files/${encodeURIComponent(OWN)}/holders`, { method: 'GET', headers: W5 });
  const s5 = await sr5.hit(`/api/vault/secret-requests/${a5.json.requestId}/answer`, { headers: W5, body: { answer: 'store', passphrase: 'typed words', sig: h5.json.sig } });
  ok(s5.json.outcome === 'stored' && wr5.vaultRun._hostPasses.has(HP) && wr5.vaultRun._seen.has('pair-own-r6252'), 'RED control: a forget that names the agent\'s own key `#file` leaves its host pass and its allowed shape standing after the decrypt', { outcome: s5.json.outcome || s5.json.code });
  for (const x of [sa, sr1, sr2, sr3, sr4, sr5]) x.srv.close();
  // ── THE CARD's BOX (主开发 r6252, THE MUST): src/lib/vault-paste-box.js bundled as it ships (its imports stood in), drawn and pressed
  //    on a small DOM — the masked box, every press empties it, the list drawn once per change, the verify asked exactly when the
  //    page has no window; a Refuse empties it; the card as a dialog (its title, its discard, its first focus). RED: the emptying gone.
  {
    const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
    const JDIR = scratch('vault-paste-decrypt-box'); fs.mkdirSync(JDIR, { recursive: true });
    const STUBS = {
      './i18n.js': 'export const t = (s, p) => (p ? String(s).replace(/\\{(\\w+)\\}/g, (m, k) => (p[k] !== undefined ? String(p[k]) : m)) : s);',
      './utils.js': 'const P = () => globalThis.__vpd; export const createModalShell = (o) => (P().shell ? P().shell(o) : { dialog: null, body: null, close() {}, raised: true }); export const fetchJson = (u, o) => P().fetch(u, o); export const showToast = (m, o) => P().toasts.push(String(m)); export const latestRender = () => async () => true; export const escHtml = (x) => String(x); export const showConfirmDialog = async () => false;',
      './vault-reveal.js': 'const P = () => globalThis.__vpd; export const revealLeftMs = () => P().leftMs; export const revealHeaders = () => ({ "x-vault-page": "page-1" }); export const askRevealPassword = async () => { P().asks++; return P().askAnswer !== false; }; export const forgetReveal = () => {}; export const noteRevealLeft = () => {};',
      './vault-unlock.js': 'export const vaultFacts = () => ({ state: "unlocked" }); export const showUnlock = () => {}; export const showSetup = () => {}; export const unlockThen = (done) => done();',
      './vault-login-row.js': 'export const loginFields = () => ({}); export const loginRefusalWords = () => "";',
      './use-login-words.js': 'export const useLoginWords = () => "";',
      '../inbox-origin.js': 'export const fieldWhole = () => true;',
      './foryou-links.js': 'export const linkedHtml = (x) => String(x); export const maskedLinkNote = () => "";',
      './vault-totp-row.js': 'export const showTotpAddDialog = () => {}; export const totpFields = () => ({ nodes: [], wipe() {}, doSave: async () => false });',
      './vault-file-row.js': 'export const filePickEl = () => ({ el: null }); export const fileRefusalWords = () => ""; export const whoMayUseWords = () => [];',   // the form on 2.369.426: U2\'s file box (the box imports its picker from the row)
    };
    const BSRC = fs.readFileSync(path.join(REPO, 'src/lib/vault-paste-box.js'), 'utf8');
    let nb = 0;
    const boxOf = async (src) => {
      const out = await esbuild.build({ stdin: { contents: src, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'vault-paste-box.js', loader: 'js' }, bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'silent',
        plugins: [{ name: 'vpd', setup(b) { b.onResolve({ filter: /^(\.\/(i18n|utils|vault-unlock|vault-login-row|use-login-words|foryou-links|vault-totp-row|vault-reveal|vault-file-row)\.js|\.\.\/inbox-origin\.js)$/ }, (a) => ({ path: a.path, namespace: 'vpd' })); b.onLoad({ filter: /.*/, namespace: 'vpd' }, (a) => ({ contents: STUBS[a.path], loader: 'js' })); } }] });
      const f = path.join(JDIR, `box-${++nb}.cjs`); fs.writeFileSync(f, out.outputFiles[0].text); return require(f);
    };
    // the small DOM: classes, attributes, a textContent that clears (and counts each clear), selectors by their last compound
    const dom = { focused: null };
    const compound = (sel) => { const last = String(sel).trim().split(/[\s>]+/).filter(Boolean).pop() || ''; const m = /^([a-z]*)((?:\.[\w-]+)*)$/i.exec(last.replace(/^:scope/, '')); return m ? { tag: m[1].toUpperCase(), cls: m[2].split('.').filter(Boolean) } : null; };
    const matches = (e, sel) => String(sel).split(',').some((one) => { const c = compound(one); return !!c && (!c.tag || e.tagName === c.tag) && c.cls.every((k) => e._cls.has(k)); });
    const all = (e, sel) => { const out = []; const walk = (n) => { for (const ch of n.children) { if (matches(ch, sel)) out.push(ch); walk(ch); } }; walk(e); return out; };
    const el = (tag) => {
      const e = { tagName: String(tag).toUpperCase(), children: [], parentNode: null, attrs: {}, dataset: {}, style: {}, _cls: new Set(), _text: '', clears: 0, value: '', type: '', hidden: false, disabled: false,
        append(...cs) { for (const c of cs) { if (typeof c === 'string') { const tx = el('#text'); tx._text = c; e.children.push(tx); } else { c.parentNode = e; e.children.push(c); } } }, appendChild(c) { e.append(c); return c; },
        setAttribute(k, v) { e.attrs[k] = String(v); }, getAttribute(k) { return k in e.attrs ? e.attrs[k] : null; }, removeAttribute(k) { delete e.attrs[k]; },
        addEventListener() {}, removeEventListener() {}, focus() { dom.focused = e; }, remove() {}, closest() { return null; }, matches(sel) { return matches(e, sel); },
        querySelector(sel) { return all(e, sel)[0] || null; }, querySelectorAll(sel) { return all(e, sel); } };
      e.classList = { add: (...c) => c.forEach((x) => e._cls.add(x)), remove: (...c) => c.forEach((x) => e._cls.delete(x)), contains: (c) => e._cls.has(c), toggle: (c, on) => { if (on === undefined ? !e._cls.has(c) : on) e._cls.add(c); else e._cls.delete(c); } };
      Object.defineProperty(e, 'className', { get: () => [...e._cls].join(' '), set: (v) => { e._cls = new Set(String(v).split(/\s+/).filter(Boolean)); } });
      Object.defineProperty(e, 'textContent', { get: () => e._text + e.children.map((c) => c.textContent).join(''), set: (v) => { e._text = String(v); e.children = []; e.clears++; } });
      Object.defineProperty(e, 'innerHTML', { get: () => e._text, set: (v) => { e._text = String(v); e.children = []; } });
      return e;
    };
    const keep = { document: globalThis.document };
    globalThis.document = { createElement: el, body: el('body') };
    const item = { id: 'todo-decrypt-1', action: { type: 'secret-request', requestId: 'sr-0123456789ab', kind: 'decrypt', entry: OWN, ref: OWN_REF }, i18n: { detail: [{ key: 'The key: «{label}» ({ref}) — a private key protected by its passphrase', params: { label: 'Deploy key', ref: OWN_REF } }] } };
    const HOLD0 = { ok: true, standing: [{ key: 'own:cid-asker-1', kind: 'own', name: 'Lane asker' }], sig: 'own:cid-asker-1', open: false };
    const tick = () => new Promise((r) => setTimeout(r, 0));
    const scene = async (B) => {
      const fetched = [];
      globalThis.__vpd = { leftMs: 1000, asks: 0, askAnswer: true, toasts: [], fetch: async (u) => { fetched.push(u); return HOLD0; } };
      const box = B.secretBoxEl(item);
      for (let i = 0; i < 50 && !all(box, '.ut-decrypt-who')[0].clears; i++) await tick();
      const who = all(box, '.ut-decrypt-who')[0], pass = all(box, '.ut-decrypt-pass')[0];
      const shape = { tag: pass.tagName, type: pass.type, autocomplete: pass.autocomplete, lp: pass.attrs['data-lpignore'], op: pass.attrs['data-1p-ignore'], bw: pass.attrs['data-bwignore'], cls: [...pass._cls].sort().join(' '), reply: all(box, '.ut-reply').length + (pass._cls.has('ut-reply') ? 1 : 0), holders: fetched[0] || null };
      const calls = [], answers = [
        (o) => { o.onRefusal('wrong_passphrase', { code: 'wrong_passphrase' }); return false; },
        (o) => { o.onRefusal('holders_changed', { code: 'holders_changed', standing: [{ key: 'group:g-ops', kind: 'group', name: 'Ops crew' }], sig: 'group:g-ops', open: false }); return false; },
        () => { throw new Error('the page lost its connection'); },
        () => true,
      ];
      const model = { runAction: async (it, answer, o) => { calls.push({ answer, passphrase: o && o.decrypt ? o.decrypt.passphrase : null, sig: o && o.decrypt ? o.decrypt.sig : null, value: o ? o.value : undefined }); return answers.shift()(o); } };
      const presses = [];
      for (const [k, leftMs] of [[0, 1000], [1, 0], [2, 1000], [3, 0]].map(([a, b]) => [a, b])) {
        globalThis.__vpd.leftMs = leftMs; const asks0 = globalThis.__vpd.asks, clears0 = who.clears;
        pass.value = 'typed words';
        let threw = false; try { await B.submitSecretBox(model, item, box, 'store'); } catch { threw = true; }
        presses.push({ k, empty: pass.value === '', asked: globalThis.__vpd.asks - asks0, noWindow: leftMs === 0, draws: who.clears - clears0, threw });
      }
      globalThis.__vpd.leftMs = 0; globalThis.__vpd.askAnswer = false; pass.value = 'typed words';
      const before = calls.length; await B.submitSecretBox(model, item, box, 'store');
      const cancelled = { empty: pass.value === '', noCall: calls.length === before };
      globalThis.__vpd.askAnswer = true;
      model.runAction = async (it, answer, o) => { calls.push({ answer, value: o ? o.value : undefined }); return false; };   // a Refuse that FAILS (the connection lost)
      pass.value = 'typed words'; await B.submitSecretBox(model, item, box, 'deny');
      const refuse = { empty: pass.value === '', sentValue: calls[calls.length - 1].value };
      model.runAction = async () => { throw new Error('the page lost its connection'); };   // r6282 (1): a Refuse whose call THROWS
      pass.value = 'typed words'; try { await B.submitSecretBox(model, item, box, 'deny'); } catch { }
      refuse.emptyOnThrow = pass.value === '';
      // the card as a dialog: its own title, every field emptied on discard, the first focus on the box
      let shellOpts = null; globalThis.__vpd.shell = (o) => { shellOpts = o; return { dialog: el('div'), body: el('div'), close() {}, raised: false }; };
      const D = B.showSecretPasteDialog({ runAction: async () => false }, item, { words: 'w', detail: 'd' });
      await tick();
      const dpass = all(D.box, '.ut-decrypt-pass')[0];
      dpass.value = 'typed words'; const dirty = shellOpts.unsaved.isDirty(); shellOpts.unsaved.discard();
      const dialog = { title: shellOpts.title, dirty, emptied: dpass.value === '', focused: dom.focused === dpass };
      delete globalThis.__vpd.shell;
      return { shape, presses, calls: calls.slice(0, 4), cancelled, refuse, dialog, lines: who.children.map((c) => c.textContent) };
    };
    const R = await scene(await boxOf(BSRC));
    okF(R.shape.tag === 'INPUT' && R.shape.type === 'password' && R.shape.autocomplete === 'off' && R.shape.lp === 'true' && R.shape.op === 'true' && R.shape.bw === 'true' && /\bvault-pw\b/.test(R.shape.cls) && /\but-secret-input\b/.test(R.shape.cls) && R.shape.reply === 0 && /\/api\/vault\/files\/agent%3Acid-asker-1%2Fdeploy-key\/holders$/.test(R.shape.holders || ''),
      '⑧e r6252 THE MUST: the card\'s box is THE masked field (an input of type password, no autocomplete, the three password managers told to ignore it) — no reply box, so never a draft; it reads the holders door for its key when drawn', R.shape);
    okF(R.presses.every((p) => p.empty) && R.presses.every((p) => p.asked === (p.noWindow ? 1 : 0)) && R.presses.map((p) => p.draws).join() === '0,1,0,0' && R.presses[2].threw && R.calls.every((c) => c.passphrase === 'typed words') && R.calls[0].sig === 'own:cid-asker-1' && R.calls[2].sig === 'group:g-ops' && R.lines.some((l) => /Ops crew/.test(l)),
      '⑧e r6252 THE MUST: four presses against a stand-in model (a wrong passphrase, a CHANGED list with its new list, a throw, stored) — after EACH the box is empty; the list is drawn ONCE, with the refusal\'s list, and the next press carries it; the verify is asked exactly when the page has no window', { presses: R.presses, sigs: R.calls.map((c) => c.sig) });
    okF(R.cancelled.empty && R.cancelled.noCall && R.refuse.empty && R.refuse.sentValue === null && R.refuse.emptyOnThrow, '⑧e r6252 (1): a verify the person closes sends nothing and the box is empty; a Refuse that FAILS (the connection lost) leaves no typed words on the page, nor one whose call THROWS (the box is emptied before the request goes out, r6282 (1)) — the passphrase never rides a Refuse', { cancelled: R.cancelled, refuse: R.refuse });
    okF(R.dialog.title === 'Decrypt a key in the vault' && R.dialog.dirty === true && R.dialog.emptied && R.dialog.focused, '⑧e r6252 (1): the card shown as a dialog has its own title, asks before a close over typed words, empties EVERY field on discard, and puts the first focus in its box', R.dialog);
    const EMPTY = "  h.pass.value = '';   // emptied after EVERY press — the typed passphrase never stays on the page\n";
    if (BSRC.split(EMPTY).length !== 2) throw new Error('the emptying line is not in vault-paste-box.js once');
    const RR = await scene(await boxOf(BSRC.replace(EMPTY, '')));
    ok(!RR.presses[0].empty, 'RED control: the box without its emptying line keeps the typed passphrase on the page after a wrong one', RR.presses.map((p) => p.empty));
    if (keep.document === undefined) delete globalThis.document; else globalThis.document = keep.document;
    delete globalThis.__vpd;
  }
  // ── THE READINESS against the REAL function (r6252 (7)): its no-tool branch; a ready answer kept, a not-ready one asked again
  {
    const VFS = require(path.join(REPO, 'src/server/vault-files.js'));
    let mem = null; for (const base of [process.env.XDG_RUNTIME_DIR, '/dev/shm'].filter(Boolean)) { try { if (fs.statfsSync(base).type === 0x01021994) { mem = base; break; } } catch { } }
    if (!mem) console.log('  ⊘ SKIP ⑧e r6252 (7) the readiness legs: no memory file system here (its place is judged first)');
    else {
      const files = VFS.create({ dataDir: path.join(ROOT, 'ready'), log });
      const empty = fs.mkdtempSync(path.join(ROOT, 'nobin-')), fake = fs.mkdtempSync(path.join(ROOT, 'fakebin-'));
      fs.writeFileSync(path.join(fake, 'ssh-keygen'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
      const noTool = await files.decryptReady({ root: mem, pathDirs: [empty] }), withTool = await files.decryptReady({ root: mem, pathDirs: [fake] });
      const r1 = await files.decryptReady({ root: mem }), r2 = await files.decryptReady({ root: mem });
      // r6282 (3): a kept answer still asks that the memory place stands — a runtime folder gone after a ready answer files no card
      const sub = fs.mkdtempSync(path.join(mem, 'vs-vault-paste-ready-'));
      const k1 = await files.decryptReady({ root: sub }), k2 = await files.decryptReady({ root: sub });
      fs.rmSync(sub, { recursive: true, force: true });
      const k3 = await files.decryptReady({ root: sub }), k4 = await files.decryptReady({ root: sub });
      okF(noTool.code === 'decrypt_no_tool' && withTool.ok === true && !withTool.cached && (r1.ok ? r1.cached !== true && r2.cached === true : r2.cached !== true) && (k1.ok ? k2.cached === true && k3.code === 'decrypt_no_memory_place' && k4.code === 'decrypt_no_memory_place' && !k4.cached : true), '⑧e r6252 (7): the REAL readiness — a PATH with no ssh-keygen ⇒ decrypt_no_tool; one with it ⇒ ready; the service PATH\'s ready answer is kept for the hub\'s life (the second ask walks nothing — cached), a not-ready one is asked again; r6282 (3): a KEPT answer still asks that its memory place stands — gone, it answers decrypt_no_memory_place (and keeps nothing)', { noTool: noTool.code, withTool: withTool.ok, r1, r2, k3: k3.code, k4: k4.code });
    }
  }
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
      // r6252 (4): THE LEAK REDS READ WHAT THEY NAME — the passphrase searched raw AND encoded (base64, hex, URI); each surface read where
      // it stands (the memory place by its files' CONTENTS); the sealed record holds no plain text and is NOT claimed
      const passForms = [PASS, Buffer.from(PASS).toString('base64'), Buffer.from(PASS).toString('hex'), encodeURIComponent(PASS)];
      const leakOf = (t) => { if (passForms.some((f) => t.includes(f)) || (seed && t.includes(seed.toString('latin1')))) return true; for (const f of forms) for (let i = 0; i + 16 <= f.length; i += 4) if (t.includes(f.slice(i, i + 16))) return true; return false; };
      const auditPath = path.join(wk.dataDir, 'vault-audit.jsonl');
      const placeText = () => { const out = []; const walk = (d) => { for (const n of fs.readdirSync(d)) { const q = path.join(d, n), st = fs.lstatSync(q); if (st.isDirectory()) walk(q); else if (st.isFile()) out.push(fs.readFileSync(q, 'latin1')); } }; try { walk(shm); } catch { } return out.join('\n'); };
      const SURF = [
        ['the answers', () => ANSWERS.slice(a0).join('\n'), (x) => ANSWERS.push(x)],
        ['the frames', () => FRAMES.slice(f0).join('\n'), (x) => FRAMES.push(x)],
        ['the logs', () => LOGS.slice(l0).join('\n'), (x) => LOGS.push(x)],
        ['the receipts', () => JSON.stringify(STASH), (x) => STASH.push({ cid: 'planted', text: x })],
        ['the For-you items', () => JSON.stringify(wk.userTodos.snapshot()), (x) => wk.userTodos.add('planted', { origin: 'vault', urgency: 'normal', text: `planted ${x}` })],
        ['the audit', () => { try { return fs.readFileSync(auditPath, 'utf8'); } catch { return ''; } }, (x) => fs.appendFileSync(auditPath, `${x}\n`)],
        ['the memory place (its files\' contents)', placeText, (x) => fs.writeFileSync(path.join(shm, 'planted.txt'), x)],
      ];
      const leaks = SURF.filter(([, read]) => leakOf(String(read()))).map(([n]) => n);
      okF(!!seed && leaks.length === 0, '⑧e THE LEAK REDS over the card\'s road: the passphrase (raw and encoded) and the key\'s secret seed (raw, and its base64 at every alignment) in NO answer, frame, log line, receipt, For-you item, audit line, nor any file left in the memory place (its contents read) — the sealed record is not claimed', { seed: !!seed, leaks });
      // CONTROL (r6252 (4)): the made-up passphrase planted in EACH surface in turn — through that surface's OWN writer, raw or encoded in
      // turn — then read back by the same reader: each search goes red
      const planted = SURF.map(([n, read, write], i) => { write(i % 2 ? passForms[1 + (i % 3)] : PASS); return [n, leakOf(String(read()))]; });
      okF(!!seed && planted.every(([, r]) => r) && leakOf(`x${forms[1].slice(8, 40)}`), '⑧e CONTROL: the passphrase planted in EACH surface through its own writer (raw, base64, hex or URI in turn) is found by the same search over the same reader — and a base64 piece of the seed is found too', planted);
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
