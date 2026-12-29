#!/usr/bin/env node
// THE VAULT WINDOW'S DOORS (lane vault-contents-window — src/routes/vault.js's contents doors behind the REAL src/auth.js
// gate, in server.js's mount order; src/server/vault-contents.js over a real engine and three planted rows). Fast tier:
// express on 127.0.0.1.
//   ① PEOPLE ONLY: an agent token (vsst_ / jbt_ bearer, a body `token`) ⇒ 403 human_only on GET /api/vault/contents and
//      POST reveal-session / reveal / reveal-end (+ GET /api/vault/files/:id/holders, B-0830 U3a (b) r6120) — the collector never saw the call; a cross-site page / a browser-less
//      write ⇒ refused (the gate's 403 / the door's cross_site); no cookie ⇒ 401
//   ② the list is MASKED (no planted value); the reveal window is THIS PAGE's (r2, verify r1): reveal-session answers a page
//      secret; a reveal without it — the same sign-in, another tab — ⇒ 403 reveal_needs_password; another sign-in too
//   ③ ONE VALUE per answer: the raw body of each reveal holds exactly ONE planted value
//   ④ the pace (20 a minute per sign-in ⇒ the 21st 429 paced); a lock ends the window; reveal-end ends it
//   ⑤ THE CREDENTIAL ROADS through the window (r2): GET /api/accounts/:id/key (the real route) — no window ⇒ 403
//      reveal_needs_password, an agent token ⇒ human_only, the page's window ⇒ the key; GET /api/mounts/:id/config (the
//      route's own text lifted out of the wiring, over a real MountManager) — no window ⇒ the sealed fields MASKED, the
//      window ⇒ real; POST /api/config/export {includeSensitive} (the real route) — no second password ⇒ refused, a wrong
//      one ⇒ 403 wrong_password, the right one ⇒ the export (audited vault-export-sensitive), locked ⇒ 423 (int317: vault_locked is 423 on every door)
//   ⑥ the AUDIT: vault-reveal {who, ip, store, entry, field} per value — no value, no password, no page secret
//   ⑦ A HUB WITH NO SIGN-IN (verify r1): the owner's page opens its window; a headerless local process (no cookie, a forged
//      Sec-Fetch-Site) ⇒ reveal_needs_password, and its reveal-end ends nothing
//   ⑧ MUTANTS (judged by the same checks ⇒ RED): /reveal answering two values; no window check; a reveal WITHOUT the page
//      secret accepted; an agent token let through; a row worded from its value; a window extended by activity; the pace
//      forgotten; a lock that leaves the window open; the account route without the window
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { scratch, anchored, landedFile } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { endAndRemove } from './lib/folder-end.mjs';   // r18421: the folder goes once nothing is owed to it
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const express = require(path.join(REPO, 'node_modules/express'));
const { Auth } = require(path.join(REPO, 'src/auth.js'));
const VE = require(path.join(REPO, 'src/server/vault-engine.js'));
const { MountManager } = require(path.join(REPO, 'src/mounts.js'));
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + String(typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 700) : '')); } };
const ROOT = scratch('vault-contents');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const LOGS = [];
const log = { log: (m) => LOGS.push(String(m)), warn: (m) => LOGS.push(String(m)) };
const warn0 = console.warn; console.warn = (...a) => LOGS.push(a.join(' '));
const PW = 'contents second password';
const SIGN_IN = 'contents-signin-42';
const PLANT = { a: 'PLANT-a-' + crypto.randomBytes(16).toString('hex'), b: 'PLANT-b-' + crypto.randomBytes(16).toString('hex'), c: 'PLANT-c-' + crypto.randomBytes(16).toString('hex') };
const PLANT_MOUNT = 'PLANT-m-' + crypto.randomBytes(16).toString('hex');
/** A store over the planted values (the shape every real store answers — test-vault-inventory runs the six real ones). */
const fakeStore = (labelOf = (k) => `row ${k}`) => ({
  vaultRows: () => Object.keys(PLANT).map((k) => ({ entry: 'e-' + k, field: 'apiKey', label: labelOf(k), cipher: 'x' })),
  vaultReveal: (entry, field) => ((field === 'apiKey' || field === 'key') && PLANT[String(entry).slice(2)]) || null,
});
const WIRING = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
// the mount config door's text: its ONE answer (B-ee0a) and its two routes (GET, and the page's POST) — run in a stand-in app below
const extractMountRoute = (text) => { const i = text.indexOf('function mountConfigAnswer('); const p = text.indexOf("app.post('/api/mounts/:id/config', ", i); const j = text.indexOf('\n});', p); return i > 0 && p > i && j > p ? text.slice(i, j + 4) : null; };
const MOUNT_ROUTE = extractMountRoute(WIRING);
// (r1061, owed) THE EXTRACTION SAYS BY NAME WHEN IT FINDS NOTHING: a moved anchor would compile an app with no routes and every leg
// below would go red as a 404. CONTROL: the same extraction over the wiring with its anchor renamed finds nothing — the check names it.
ok(!!MOUNT_ROUTE, `the mount config door's text is found in src/server/mounts-plugins-wiring.js (mountConfigAnswer through its POST route)${MOUNT_ROUTE ? '' : " — NOT FOUND: an anchor moved («function mountConfigAnswer(», «app.post('/api/mounts/:id/config', »); the mount legs below cannot run"}`);
ok(extractMountRoute(WIRING.replace('function mountConfigAnswer(', 'function mountConfigReply(')) === null, 'CONTROL: the same extraction over the wiring with its anchor renamed finds NOTHING — the check above says so by name, never a 404');
const refuseAgentBearer = (req, res) => { if (/^Bearer\s+(vsst_|jbt_)/i.test(String(req.headers.authorization || ''))) { res.status(403).json({ error: 'agent', code: 'agent_forbidden' }); return true; } return false; };
/** A patched copy lives in a scratch dir: every relative require is made absolute against the original file's dir. */
const at = (file) => (s) => s.replace(/require\((['"])(\.{1,2}\/[^'"]+)\1\)/g, (m, q, p) => `require(${JSON.stringify(path.resolve(path.join(REPO, path.dirname(file)), p))})`);
process.setMaxListeners(40);   // ten hubs in one process (each store adds its exit hook)
let persistenceUsed = false;

/** One hub: the gate, the JSON body, the vault routes with the contents doors + the gate, the three credential roads. */
async function hub(tag, { contentsSrc = null, routesSrc = null, accountsSrc = null, store = fakeStore(), signIn = true, persistence = false } = {}) {
  const dataDir = path.join(ROOT, tag); fs.mkdirSync(dataDir, { recursive: true });
  const auth = new Auth(dataDir, {});
  if (signIn) auth.setPassword(SIGN_IN);
  const frames = [];
  let clock = Date.parse('2026-10-19T12:00:00Z');
  const vault = VE.create({ dataDir, kdf: { N: 1024, r: 8, p: 1 }, log, idleTimer: false, now: () => clock, register: false, signInPassword: (p) => auth.verifyPassword(p), bcast: (m) => frames.push(JSON.stringify(m)) });
  await vault.setup(PW);
  const load = (rel, src) => { if (!src) return require(path.join(REPO, rel)); const f = path.join(dataDir, path.basename(rel)); fs.writeFileSync(f, at(rel)(src)); return require(f); };
  const VC = load('src/server/vault-contents.js', contentsSrc);
  const calls = [];
  const contents0 = VC.create({ vault, sources: { accounts: () => store }, now: () => clock, mono: () => clock });
  const contents = Object.fromEntries(Object.entries(contents0).map(([k, f]) => [k, typeof f === 'function' ? (...a) => { calls.push(k); return f(...a); } : f]));
  const SESSION_TOKEN = 'vsst_' + crypto.randomBytes(16).toString('hex');
  const app = express();
  app.use(auth.middleware());
  auth.registerRoutes(app);
  app.use(express.json());
  const VR = load('src/routes/vault.js', routesSrc);
  const who = (req) => Auth.signInHandle(req);
  VR.registerVaultRoutes(app, { vault, activeSessions: new Map([['s1', { agentToken: SESSION_TOKEN }]]), getJobs: () => ({ jobByToken: (t) => (t === 'jbt_live' ? { id: 'j1' } : null) }), contents, who });
  app.locals.vaultGate = VR.vaultGate({ vault, contents, who });
  // the account key route — the REAL module (stubs for what this suite does not reach)
  load('src/server/account-usage-routes.js', accountsSrc).create({ app, rootDir: dataDir, HOST: '127.0.0.1', activeSessions: new Map(), auth, engine: { clearSealedOrders() {} }, serverSetting: () => undefined, getAccounts: () => ({ revealKey: () => 'THE-OLD-ROAD' }), getHosts: () => null, getMounts: () => null, getTelemetry: () => null, getUsageHistory: () => null, getLoginExpiryWatch: () => null });
  // the mount config route — its own text, lifted out of the wiring, over a real MountManager
  const mDir = path.join(dataDir, 'mounts-store'); fs.mkdirSync(mDir, { recursive: true });   // its own dir: no vault.json beside its key (this suite's engine registers none)
  const mounts = new MountManager({ dataDir: mDir, broadcast: () => {}, getSetting: () => undefined });
  mounts._state.mounts.push({ id: 'mnt1', name: 'Team bucket', type: 's3', endpoint: 'https://s3.example.invalid', bucket: 'b', accessKey: 'AK', secretKeyEnc: mounts._enc(PLANT_MOUNT) }); mounts._save();
  if (MOUNT_ROUTE) new Function('app', 'mounts', 'refuseAgentBearer', 'personOnlyDoor', MOUNT_ROUTE)(app, mounts, refuseAgentBearer, require(path.join(REPO, 'src/routes/account-tails.js')).personOnlyDoor);   // (not found: said by name at the top)
  if (persistence) {
    const P = require(path.join(REPO, 'src/routes/persistence.js'));
    if (!persistenceUsed) { persistenceUsed = true; P.setup({ dataDir, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth, getHosts: () => null, getMounts: () => null, getTasks: () => null, getAccounts: () => ({ list: () => ({ accounts: [] }), exportBundle: () => ({ accounts: [{ id: 'e-c', key: PLANT.c }] }) }), getUsageHistory: () => null, onSettingsWrite: () => {} }); }
    app.use(P.router);
  }
  const srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const PORT = srv.address().port, OWN = `http://127.0.0.1:${PORT}`;
  const cookieA = signIn ? `vs_token=${auth.issueToken('owner')}` : '', cookieB = signIn ? `vs_token=${auth.issueToken('owner')}` : '';
  const page = (cookie = cookieA, extra = {}) => ({ ...(cookie ? { cookie } : {}), 'sec-fetch-site': 'same-origin', origin: OWN, ...extra });
  const answers = [];
  const hit = (p, { method = 'POST', headers = page(), body } = {}) => new Promise((resolve, reject) => {
    const b = method === 'GET' ? null : JSON.stringify(body || {});
    const h = { ...headers };
    if (b !== null) { h['content-type'] = 'application/json'; h['content-length'] = Buffer.byteLength(b); }
    const r = http.request({ host: '127.0.0.1', port: PORT, path: p, method, headers: h }, (x) => {
      let d = ''; x.on('data', (c) => d += c);
      x.on('end', () => { answers.push(d); let j = null; try { j = JSON.parse(d); } catch { } resolve({ status: x.statusCode, json: j || {}, raw: d }); });
    });
    r.on('error', reject); r.end(b === null ? undefined : b);
  });
  return { dataDir, vault, calls, hit, page, cookieA, cookieB, SESSION_TOKEN, frames, answers, step: (ms) => { clock += ms; }, close: () => { vault.close(); srv.close(); } };
}
const ID = (k) => `accounts:e-${k}#apiKey`;
const plantsIn = (s) => [...Object.values(PLANT), PLANT_MOUNT].filter((v) => String(s).includes(v)).length;

/** THE CHECKS (the shipped tree must pass every one; each mutant must fail at least one). → the failing check names. */
async function judge(t) {
  const red = [];
  // ① people only
  for (const [m, p] of [['GET', '/api/vault/contents'], ['POST', '/api/vault/reveal-session'], ['POST', '/api/vault/reveal'], ['POST', '/api/vault/reveal-end'], ['GET', '/api/vault/files/0a0b0c0d0e/holders'], ['POST', '/api/vault/contents/read'], ['POST', '/api/vault/files/0a0b0c0d0e/holders/read'] /* row B-fa62: the page's roads */]) {   // + B-0830 U3a (b), r6120: who may use a file, read for the decrypt dialog — the owner's page only
    for (const headers of [{ ...t.page(), authorization: 'Bearer ' + t.SESSION_TOKEN }, { ...t.page(), authorization: 'Bearer jbt_live' }]) {
      const r = await t.hit(p, { method: m, headers, body: { password: PW, id: ID('a') } });
      if (!(r.status === 403 && r.json.code === 'human_only')) red.push(`human_only ${m} ${p} ${r.status}`);
    }
    if (m === 'POST') { const r = await t.hit(p, { headers: t.page(), body: { token: t.SESSION_TOKEN, password: PW, id: ID('a') } }); if (!(r.status === 403 && r.json.code === 'human_only')) red.push(`human_only body token ${p}`); }
    const curl = await t.hit(p, { method: m, headers: { cookie: t.cookieA }, body: { password: PW, id: ID('a') } });
    if (!(curl.status === 403)) red.push(`cross_site ${p} ${curl.status}`);
    const none = await t.hit(p, { method: m, headers: { 'sec-fetch-site': 'same-origin' }, body: { password: PW } });
    if (none.status !== 401) red.push(`no cookie ${p} ${none.status}`);
  }
  if (t.calls.some((c) => c !== 'windowFacts' && c !== 'list')) red.push('an agent / cross-site call reached the collector: ' + t.calls.join());
  // ② masked list; THIS page's window
  const list = await t.hit('/api/vault/contents', { method: 'GET' });
  if (!(list.status === 200 && list.json.rows && list.json.rows.length === 3)) red.push('the list ' + list.status);
  if (plantsIn(list.raw)) red.push('THE LIST CARRIES A VALUE');
  // row B-fa62: over plain http a page's GET carries neither header and is refused; its POST carries an Origin, and answers the same list
  { const own = t.page().origin, bare = await t.hit('/api/vault/contents', { method: 'GET', headers: { cookie: t.cookieA } }), posted = await t.hit('/api/vault/contents/read', { headers: { cookie: t.cookieA, origin: own } });
    if (!(bare.status === 403 && bare.json.code === 'cross_site' && posted.status === 200 && JSON.stringify(posted.json.rows) === JSON.stringify(list.json.rows)) || plantsIn(posted.raw)) red.push(`the list over plain http: GET ${bare.status}, POST ${posted.status}`); }
  if (list.json.reveal && list.json.reveal.open) red.push('a window open before any password');
  const r0 = await t.hit('/api/vault/reveal', { body: { id: ID('a') } });
  if (!(r0.status === 403 && r0.json.code === 'reveal_needs_password') || plantsIn(r0.raw)) red.push('a reveal without the window answered ' + r0.status);
  const wrong = await t.hit('/api/vault/reveal-session', { body: { password: 'not it' } });
  if (!(wrong.status === 403 && wrong.json.code === 'wrong_password')) red.push('a wrong second password ' + wrong.status);
  const rs = await t.hit('/api/vault/reveal-session', { body: { password: PW } });
  const PAGE = rs.json.page;
  if (!(rs.status === 200 && rs.json.ok && rs.json.leftMs === 300000 && /^[0-9a-f]{32}$/.test(String(PAGE)))) red.push('the right one (and its page secret) ' + rs.status);
  const facts = await t.hit('/api/vault/contents', { method: 'GET', headers: t.page(t.cookieA, { 'x-vault-page': String(PAGE) }) });
  if (!(facts.json.reveal && facts.json.reveal.open)) red.push('the list does not see this page\'s window');
  const tab2 = await t.hit('/api/vault/reveal', { body: { id: ID('a') } });
  if (!(tab2.status === 403 && tab2.json.code === 'reveal_needs_password') || plantsIn(tab2.raw)) red.push('THE SAME SIGN-IN WITHOUT THE PAGE SECRET (a second tab) got ' + tab2.status);
  const other = await t.hit('/api/vault/reveal', { headers: t.page(t.cookieB), body: { id: ID('a'), page: PAGE } });
  if (!(other.status === 403 && other.json.code === 'reveal_needs_password')) red.push('another sign-in shared the window (with the page secret)');
  // ③ one value per answer
  for (const k of Object.keys(PLANT)) {
    const r = await t.hit('/api/vault/reveal', { body: { id: ID(k), page: PAGE } });
    if (!(r.status === 200 && r.json.value === PLANT[k])) red.push(`reveal ${k} ${r.status}`);
    if (plantsIn(r.raw) !== 1) red.push(`ONE VALUE: the answer for ${k} holds ${plantsIn(r.raw)} planted values`);
  }
  // ⑤ the credential roads inside / outside the window
  const keyNo = await t.hit('/api/accounts/e-a/key', { method: 'GET' });
  if (!(keyNo.status === 403 && keyNo.json.code === 'reveal_needs_password') || plantsIn(keyNo.raw)) red.push('GET /api/accounts/:id/key without the window ⇒ ' + keyNo.status);
  const keyAgent = await t.hit('/api/accounts/e-a/key', { method: 'GET', headers: t.page(t.cookieA, { 'x-vault-page': String(PAGE), authorization: 'Bearer ' + t.SESSION_TOKEN }) });
  if (!(keyAgent.status === 403 && keyAgent.json.code === 'human_only') || plantsIn(keyAgent.raw)) red.push('GET /api/accounts/:id/key with an agent token ⇒ ' + keyAgent.status);
  const keyYes = await t.hit('/api/accounts/e-a/key', { method: 'GET', headers: t.page(t.cookieA, { 'x-vault-page': String(PAGE) }) });
  if (!(keyYes.status === 200 && keyYes.json.key === PLANT.a && plantsIn(keyYes.raw) === 1)) red.push('GET /api/accounts/:id/key inside the window ⇒ ' + keyYes.status + ' ' + keyYes.raw.slice(0, 80));
  // B-ee0a: the page's road is a POST (a plain-http page sends no Origin on a GET) — the same window, the same answer
  const keyPost = await t.hit('/api/accounts/e-a/key', { method: 'POST', headers: t.page(t.cookieA, { 'x-vault-page': String(PAGE) }), body: {} });
  if (!(keyPost.status === 200 && keyPost.json.key === PLANT.a && plantsIn(keyPost.raw) === 1)) red.push('POST /api/accounts/:id/key inside the window ⇒ ' + keyPost.status + ' ' + keyPost.raw.slice(0, 80));
  const mNo = await t.hit('/api/mounts/mnt1/config', { method: 'GET' });
  // lane ui-controls-and-bugs (THE WRITE-ONLY LAW, 主开发's ruling 2026-11-13): a storage secret is HELD — named, never sent — for the owner's cookie too
  if (!(mNo.status === 200 && !('secretKey' in mNo.json) && (mNo.json.held || []).includes('secretKey')) || plantsIn(mNo.raw)) red.push('GET /api/mounts/:id/config without the window ⇒ not held ' + mNo.raw.slice(0, 120));
  const mYes = await t.hit('/api/mounts/mnt1/config', { method: 'GET', headers: t.page(t.cookieA, { 'x-vault-page': String(PAGE) }) });
  if (!(mYes.status === 200 && !('secretKey' in mYes.json) && (mYes.json.held || []).includes('secretKey') && !mYes.json.masked) || plantsIn(mYes.raw)) red.push('GET /api/mounts/:id/config inside the window ⇒ the secret travelled ' + mYes.raw.slice(0, 120));
  const mTab2 = await t.hit('/api/mounts/mnt1/config', { method: 'GET', headers: t.page(t.cookieB, { 'x-vault-page': String(PAGE) }) });
  if (plantsIn(mTab2.raw)) red.push('GET /api/mounts/:id/config from another sign-in carried the secret');
  // the window is fixed: activity (reveals) never extends it
  t.step(4 * 60e3);
  await t.hit('/api/vault/reveal', { body: { id: ID('a'), page: PAGE } });
  t.step(60e3);
  const late = await t.hit('/api/vault/reveal', { body: { id: ID('a'), page: PAGE } });
  if (!(late.status === 403 && late.json.code === 'reveal_needs_password')) red.push('the window outlived 5 minutes (' + late.status + ')');
  // ④ the pace, the lock, reveal-end
  const p2 = (await t.hit('/api/vault/reveal-session', { body: { password: PW } })).json.page;
  t.step(61e3);
  let n = 0, paced = null;
  for (let i = 0; i < 25 && !paced; i++) { const r = await t.hit('/api/vault/reveal', { body: { id: ID('b'), page: p2 } }); if (r.status === 200) n++; else if (r.status === 429) paced = r; }
  if (!(n === 20 && paced && paced.json.code === 'paced')) red.push(`the pace: ${n} answered before a 429`);
  await t.hit('/api/vault/lock');
  const lr = await t.hit('/api/vault/reveal', { body: { id: ID('b'), page: p2 } });
  if (!(lr.status === 423 && lr.json.code === 'vault_locked')) red.push('locked ⇒ ' + lr.status);
  await t.hit('/api/vault/unlock', { body: { password: PW } });
  t.step(61e3);
  const after = await t.hit('/api/vault/reveal', { body: { id: ID('b'), page: p2 } });
  if (!(after.status === 403 && after.json.code === 'reveal_needs_password')) red.push('a lock did not end the window (' + after.status + ')');
  const p3 = (await t.hit('/api/vault/reveal-session', { body: { password: PW } })).json.page;
  await t.hit('/api/vault/reveal-end', { body: {} });
  if ((await t.hit('/api/vault/reveal', { body: { id: ID('b'), page: p3 } })).status !== 200) red.push('a reveal-end WITHOUT the page secret ended this page\'s window');
  await t.hit('/api/vault/reveal-end', { body: { page: p3 } });
  const ended = await t.hit('/api/vault/reveal', { body: { id: ID('b'), page: p3 } });
  if (!(ended.status === 403 && ended.json.code === 'reveal_needs_password')) red.push('reveal-end did not end the window');
  // ⑥ the audit; no value anywhere but its one answer
  const audit = fs.readFileSync(landedFile(path.join(t.dataDir, VE.AUDIT_FILE)), 'utf8');
  const rev = audit.split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((l) => l.event === 'vault-reveal');
  if (!(rev.length >= 3 && rev.every((l) => /^[0-9a-f]{12}$/.test(l.who) && l.ip === '127.0.0.1' && ((l.store === 'accounts' && /^e-[abc]$/.test(l.entry) && /^(apiKey|key)$/.test(l.field)) || (l.store === 'mounts' && l.entry === 'mnt1' && l.field === '*'))))) red.push('the audit lines ' + JSON.stringify(rev.slice(0, 2)));
  if (plantsIn(audit) || [PW, 'not it', PAGE, p2, p3].some((p) => p && audit.includes(p))) red.push('THE AUDIT CARRIES A VALUE / A PASSWORD / A PAGE SECRET');
  if (plantsIn(LOGS.join('\n') + t.frames.join('\n'))) red.push('A VALUE IN THE LOG / A BROADCAST');
  const carrying = t.answers.filter((a) => plantsIn(a));
  if (!carrying.every((a) => { try { const j = JSON.parse(a); return (j.ok === true && typeof j.value === 'string' && plantsIn(a) === 1) || (typeof j.key === 'string' && plantsIn(a) === 1) || (j.secretKey === PLANT_MOUNT && plantsIn(a) === 1); } catch { return false; } })) red.push('a value rode an answer that is not its own reveal');
  return red;
}

console.log('① ② ③ ④ ⑤ ⑥ the shipped doors');
{
  const H = await hub('shipped', { persistence: true });
  const red = await judge(H);
  ok(red.length === 0, 'people only (human_only ×4 doors × 3 agent forms, cross_site, 401); the list masked; the window THIS PAGE\'s (a second tab / another sign-in refused), fixed 5 min, ended by a lock and by reveal-end (only with its secret); ONE value per answer; 20 a minute; the account key + the mount config through the window; the audit without a value', red);
  const audit = fs.readFileSync(landedFile(path.join(H.dataDir, VE.AUDIT_FILE)), 'utf8');
  ok(gateOf(/"event":"vault-reveal-window"/.test(audit)) && gateOf(/"event":"vault-reveal-refused".*"code":"wrong_password"/.test(audit)) && verdictOf(/"event":"vault-reveal-paced"/.test(audit)), 'the audit also says: the window opened, the refused password, the pace');
  console.log('⑤b the sensitive export');
  const EXP = (body, headers) => H.hit('/api/config/export', { headers: headers || H.page(), body: { sections: ['settings'], passphrase: 'abcd', ...body } });
  const plain = await EXP({});
  ok(plain.status === 200 && !plain.json.sensitive, 'an export without credentials needs no second password (as before)', plain.status);
  const noPw = await EXP({ includeSensitive: ['accounts'] });
  ok(noPw.status === 400 && noPw.json.code === 'password_not_text' && plantsIn(noPw.raw) === 0, 'credentials WITHOUT the second password ⇒ refused (400 password_not_text) — nothing exported', noPw.json);
  const wrongPw = await EXP({ includeSensitive: ['accounts'], secondPassword: 'not it' });
  ok(wrongPw.status === 403 && wrongPw.json.code === 'wrong_password' && plantsIn(wrongPw.raw) === 0, 'a wrong second password ⇒ 403 wrong_password (the unlock\'s pace counts it)', wrongPw.json);
  const agentExp = await EXP({ includeSensitive: ['accounts'], secondPassword: PW }, { ...H.page(), authorization: 'Bearer ' + H.SESSION_TOKEN });
  ok(agentExp.status === 403 && agentExp.json.code === 'human_only', 'an agent token ⇒ 403 human_only (even with the right second password)', agentExp.json);
  const rightPw = await EXP({ includeSensitive: ['accounts'], secondPassword: PW });
  ok(rightPw.status === 200 && gateOf(rightPw.json.sensitive) && JSON.stringify(rightPw.json.sensitive.manifest) === '["accounts"]' && !rightPw.raw.includes(PW), 'the right second password ⇒ the export, its shape unchanged (the manifest + the passphrase cipher)', Object.keys(rightPw.json));
  ok(verdictOf(/"event":"vault-export-sensitive"/.test(fs.readFileSync(landedFile(path.join(H.dataDir, VE.AUDIT_FILE)), 'utf8'))), 'audited vault-export-sensitive (who / ip — never a password)');
  await H.hit('/api/vault/lock');
  const lockedExp = await EXP({ includeSensitive: ['accounts'], secondPassword: PW });
  ok(lockedExp.status === 423 && lockedExp.json.code === 'vault_locked', 'a LOCKED vault ⇒ 423 vault_locked', lockedExp.json);
  const info = await H.hit('/api/config/export-info', { method: 'GET' });
  ok(gateOf(info.json.sensitive) && info.json.sensitive.secondPassword === true, 'export-info tells the dialog to ask for the second password', info.json.sensitive);
  H.close();
}

console.log('⑦ a hub with NO sign-in');
{
  const H = await hub('nosignin', { signIn: false });
  const owner = H.page('');
  const rs = await H.hit('/api/vault/reveal-session', { headers: owner, body: { password: PW } });
  ok(rs.status === 200 && verdictOf(/^[0-9a-f]{32}$/.test(String(rs.json.page))), 'the owner\'s page opens its window (its page secret in the answer)', rs.json);
  const proc = { 'sec-fetch-site': 'same-origin' };   // a headerless local process forging the page's one header
  const p1 = await H.hit('/api/vault/reveal', { headers: proc, body: { id: ID('a') } });
  const p2 = await H.hit('/api/vault/reveal', { headers: proc, body: { id: ID('a'), page: crypto.randomBytes(16).toString('hex') } });
  ok(p1.status === 403 && p1.json.code === 'reveal_needs_password' && p2.status === 403 && plantsIn(p1.raw + p2.raw) === 0, 'a headerless local process (no cookie, a forged Sec-Fetch-Site) ⇒ reveal_needs_password — with no secret and with a guessed one', [p1.status, p2.status]);
  const k1 = await H.hit('/api/accounts/e-a/key', { method: 'GET', headers: proc });
  ok(k1.status === 403 && k1.json.code === 'reveal_needs_password' && plantsIn(k1.raw) === 0, '… and the account key route too', k1.json);
  await H.hit('/api/vault/reveal-end', { headers: proc, body: {} });
  const o1 = await H.hit('/api/vault/reveal', { headers: owner, body: { id: ID('a'), page: rs.json.page } });
  ok(o1.status === 200 && o1.json.value === PLANT.a, 'the process\'s reveal-end ended nothing: the owner\'s page still reveals (with its secret)', o1.status);
  H.close();
}

console.log('⑧ MUTANTS — each RED');
{
  const C = fs.readFileSync(path.join(REPO, 'src/server/vault-contents.js'), 'utf8');
  const Rt = fs.readFileSync(path.join(REPO, 'src/routes/vault.js'), 'utf8');
  const A = fs.readFileSync(path.join(REPO, 'src/server/account-usage-routes.js'), 'utf8');
  const mutants = [
    ['/reveal answers TWO values', { contentsSrc: C.replace("return { ok: true, id: VI.refOf(ref.store, ref.entry, ref.field), value, leftMs: v.leftMs };", "return { ok: true, id: VI.refOf(ref.store, ref.entry, ref.field), value, leftMs: v.leftMs, next: src.vaultReveal(ref.entry === 'e-a' ? 'e-b' : 'e-a', ref.field) };") }],
    // lane lg-vault-file (U1b): the reveal's window check is followed by the FILE branch now — anchored on its first line
    ['a reveal without the window check', { contentsSrc: C.replace("const v = door(who, page, ip);\n    if (!v.ok) return v;\n    // lane lg-vault-file (B-0830, design q-058 §1 reveal)", "const v = door(who, page, ip);\n    if (!v.ok && v.code !== 'reveal_needs_password') return v;\n    // lane lg-vault-file (B-0830, design q-058 §1 reveal)") }],
    ['a reveal WITHOUT the page secret accepted (the sign-in\'s window)', { contentsSrc: C.replace("return p ? windows.get(keyOf(who, p)) || null : null; };", "return (p && windows.get(keyOf(who, p))) || [...windows.values()].find((w) => w.who === whoOf(who)) || null; };") }],
    ['an agent token let through the contents doors', { routesSrc: Rt.replace("app.post('/api/vault/reveal', person((req) =>", "app.post('/api/vault/reveal', ((fn) => async (req, res) => res.json(await fn(req)))((req) =>") }],
    ['a store row worded from its value', { store: fakeStore((k) => PLANT[k]) }],
    ['the window extended by activity', { contentsSrc: C.replace("if (typeof vault.noteUse === 'function') vault.noteUse(ref.store, { by: 'human', door: 'vault-window' });", "if (typeof vault.noteUse === 'function') vault.noteUse(ref.store, { by: 'human', door: 'vault-window' });\n    { const w = windowOf(who, page); if (w) { w.startedAt = now(); w.until = now() + VI.REVEAL_MS; w.startedMono = mono(); } }") }],
    ['the pace forgotten', { contentsSrc: C.replace('const p = VI.paceVerdict(mine, t);', 'const p = { ok: true };').replace('const c = p.ok ? VI.paceVerdict(all, t, VI.REVEAL_PACE_CEILING) : p;', 'const c = p;') }],
    ['a lock that leaves the window open', { contentsSrc: C.replace("if (!(w.until > t) || w.epoch !== ep || !(m - w.startedMono < VI.REVEAL_MS)) windows.delete(k);", "if (!(w.until > t)) windows.delete(k); else w.epoch = ep;").replace("vault.onLock(() => { windows.clear(); });", "vault.onLock(() => { });") }],   // lane vault-manual-and-lock: + the lock's own close
    // (B-ee0a: the route's door is src/routes/account-tails.js revealKeyDoorOf — the old road put in its place, in this copy)
    ['the account key route without the window (the old road)', { accountsSrc: A.replace("const revealKeyDoor = AT.revealKeyDoorOf({ accounts });", "const revealKeyDoor = (req, res) => res.json({ key: accounts.revealKey(req.params.id) });   // MUTANT: the old road") }],
  ];
  for (const [name, m] of mutants) {
    const applied = (m.contentsSrc ? m.contentsSrc !== C : true) && (m.routesSrc ? m.routesSrc !== Rt : true) && (m.accountsSrc ? m.accountsSrc !== A : true);
    const H = await hub('m-' + name.replace(/\W+/g, '-'), m);
    const red = await judge(H);
    H.close();
    ok(gateOf(applied) && red.length > 0, `RED: ${name} (${applied ? red[0] || 'NOT CAUGHT' : 'the mutant did not apply'})`);
  }
}

console.log('⑳ THE OWNER\'S DOWNLOAD (lane lg-vault-file, B-0830): a FILE is never shown — inside the window it is downloaded, through the engine\'s ONE road');
{
  const d = path.join(ROOT, 'file-download'); fs.mkdirSync(d, { recursive: true });
  const v = VE.create({ dataDir: d, kdf: { N: 1024, r: 8, p: 1 }, log, idleTimer: false, register: false });
  await v.setup(PW);
  const VCm = require(path.join(REPO, 'src/server/vault-contents.js'));
  const c = VCm.create({ vault: v, sources: { secrets: () => VCm.secretSource({ vault: v }) } });
  const BYTES = Buffer.concat([Buffer.from([0, 255, 0]), crypto.randomBytes(300)]);
  ok(gateOf((await v.filePut('keyfile:0a1b2c3d4e', BYTES, { filename: 'licence.lic', prov: 'uploaded', label: 'Licence' })).ok) && verdictOf((await v.agentFilePut('agent:conv-1/deploy-key', BYTES, { filename: 'id_ed25519', actor: 'Lane X' })).ok), 'two files: the owner\'s and an agent\'s');
  const id = 'secrets:keyfile:0a1b2c3d4e#file';
  const before = await c.reveal('owner', null, id);
  ok(!before.ok && before.code === 'reveal_needs_password' && !('bytes' in before), 'without the window ⇒ reveal_needs_password, no byte');
  const w = await c.startReveal('owner', PW);
  const got = await c.reveal('owner', w.page, id);   // the U1a cure: a file's download answers a promise (read off the main loop)
  ok(gateOf(got.ok) && typeof got.bytes === 'string' && gateOf(Buffer.from(got.bytes, 'base64').equals(BYTES)) && got.file.name === 'licence.lic' && !('value' in got), 'inside the window ⇒ { file: {name, size, kind}, bytes (base64) } — the file whole, ONCE; never `value`', { code: got.code });
  const ag = await c.reveal('owner', w.page, 'secrets:agent:conv-1/deploy-key#secret');
  ok(gateOf(ag.ok) && gateOf(Buffer.from(ag.bytes, 'base64').equals(BYTES)) && ag.file.name === 'id_ed25519', 'an agent\'s file downloads the same way (the owner\'s door — an agent never reads it back)');
  const audit = fs.readFileSync(landedFile(path.join(d, VE.AUDIT_FILE)), 'utf8');
  ok((audit.match(/"event":"vault-download"/g) || []).length === 2 && !audit.includes(BYTES.toString('base64').slice(0, 24)), 'each download is ONE audit line (vault-download: who, the entry, the size) — no byte');
  v.lock('door');
  const lk = await c.reveal('owner', w.page, id);
  ok(!lk.ok && !('bytes' in lk), 'a lock ends the window: no byte after it', lk.code);
  v.close();
}

console.log('㉑ THE RUN FIT ON THE FILE ROW (主开发 r4378 (a)(b), B-0830 U1b): a file past what a run can carry says so on its row, at once — the run\'s refusal in a person\'s words; a file within it says nothing');
{
  const VFm = require(path.join(REPO, 'src/vault-file.js'));
  const noop = () => {};
  const mkEl = (tag) => { const e = { tagName: String(tag || 'div').toUpperCase(), children: [], listeners: {}, dataset: {}, style: {}, className: '', textContent: '', hidden: false, type: '', title: '', disabled: false,
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, append(...c) { this.children.push(...c); }, appendChild(c) { this.children.push(c); return c; }, addEventListener: noop, removeEventListener: noop,
    setAttribute: noop, getAttribute: () => null, querySelector: () => null, querySelectorAll: () => [], closest: () => null, focus: noop, remove: noop }; return e; };
  const had = { window: globalThis.window, document: globalThis.document, localStorage: globalThis.localStorage, addEventListener: globalThis.addEventListener, removeEventListener: globalThis.removeEventListener };   // never navigator: Node 22's is a getter
  globalThis.window = globalThis; globalThis.addEventListener = globalThis.addEventListener || noop; globalThis.removeEventListener = globalThis.removeEventListener || noop;
  globalThis.localStorage = { getItem: () => null, setItem: noop, removeItem: noop };
  globalThis.document = { createElement: mkEl, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener: noop, removeEventListener: noop, documentElement: { style: {}, lang: 'en' }, body: mkEl('body'), head: mkEl('head') };
  try {
    const { pathToFileURL } = await import('node:url');
    const FR = await import(pathToFileURL(path.join(REPO, 'src/lib/vault-file-row.js')).href);
    const max = VFm.RUN_FILE_BYTES_MAX;
    const rowOf = (size, lines) => ({ id: 'secrets/keyfile:0123456789/file', file: VFm.publicFactsOf({ name: 'chain.pem', size, lines, kind: 'pem' }) });
    const runLineOf = (row) => { const x = FR.fileExtras(row); return (x.box && x.box.children.find((c) => c.className === 'vw-file-run')) || null; };
    const big = rowOf(max + 4096, 470), small = rowOf(max, 400), noLines = rowOf(max + 1, null);
    const m = runLineOf(big), m0 = runLineOf(small), m2 = runLineOf(noLines);
    ok(gateOf(big.file.forRun) && big.file.forRun.fits === false && small.file.forRun.fits === true, `the hub's facts say it (forRun: ${max + 4096} B does not fit, ${max} B fits)`, [big.file.forRun, small.file.forRun]);
    ok(gateOf(m) && m.dataset.state === 'too-large-for-a-run' && gateOf(/^Too large for a run \(470 lines, 28 KB\)/.test(m.textContent)) && gateOf(/up to 24 KB in all/.test(m.textContent)) && gateOf(/you can download it/.test(m.textContent)) && verdictOf(/an agent can still ask you for it/.test(m.textContent)),
      'a file past the figure: its ROW says it at once — its lines, its size, the figure, and what still works (download; an agent\'s ask)', m && m.textContent);
    ok(m0 === null, 'CONTROL: a file AT the figure fits — its row says nothing of it (the mark follows the hub\'s fact, not the kind)', m0 && m0.textContent);
    ok(gateOf(m2) && verdictOf(/^Too large for a run \(24 KB\)/.test(m2.textContent)), 'a file whose lines are not known says its size alone', m2 && m2.textContent);
    const doors = FR.fileExtras(big).doors;
    ok(doors.length === 1 && doors[0].disabled === false && verdictOf(/Download/.test(doors[0].textContent)), 'a plain MARK: the row\'s Download stays a live door — nothing is greyed by it (r1423)', doors.map((d) => [d.textContent, d.disabled]));
    // 主开发 r5885: an entry stored BEFORE U3a (a key or PEM file with no facts) says why it shows none and how they come; one stored
    // since carries its facts or «not derivable» and says nothing of it (an unlock derives nothing)
    const oldRow = { id: 'secrets/keyfile:0c0c0c0c0c/file', store: 'secrets', entry: 'keyfile:0c0c0c0c0c', file: { name: 'id_rsa', size: 400, kind: 'ssh-key', encrypted: false, lines: 10, forRun: { fits: true, size: 400, lines: 10, max: 24576 } } };
    const oldOf = (row) => { const b = FR.fileExtras(row).box; return (b && b.children.find((c) => /vw-file-old/.test(String(c.className || '')))) || null; };
    const o1 = oldOf(oldRow), o2 = oldOf({ ...oldRow, file: { ...oldRow.file, derived: { derivable: false } } }), o3 = oldOf({ ...oldRow, file: { ...oldRow.file, kind: 'generic' } });
    ok(gateOf(o1) && gateOf(/Stored before the vault read a key's public facts — they show once it is stored again/.test(o1.textContent)) && !o2 && !o3,
      'r5885: an OLD key entry (no public facts) says why it shows none and that they come at its next store; one stored since (facts or «not derivable») and a plain file say nothing of it', { o1: o1 && o1.textContent, o2: !!o2, o3: !!o3 });
    // r6082 (b): the convert-it-yourself recipe only for a file KNOWN not to be OpenSSH — an encrypted key stored before slice (a) (no
    // facts) keeps the hint it has; one read «not derivable» gets the recipe
    const recipeOf = (row) => { const b = FR.fileExtras(row).box; return !!(b && b.children.find((c) => /vw-file-recipe/.test(String(c.className || '')))); };
    const encOld = { ...oldRow, file: { ...oldRow.file, encrypted: true } }, encPem = { ...encOld, file: { ...encOld.file, kind: 'pem', derived: { derivable: false } } };
    ok(!recipeOf(encOld) && verdictOf(recipeOf(encPem)), 'r6082 (b): an encrypted key stored BEFORE slice (a) shows no convert recipe (it may be OpenSSH); one KNOWN not to be OpenSSH does', { old: recipeOf(encOld), pem: recipeOf(encPem) });
  } finally {
    for (const [k, v] of Object.entries(had)) { if (v === undefined) delete globalThis[k]; else globalThis[k] = v; }
  }
  const FRS = fs.readFileSync(path.join(REPO, 'src/lib/vault-file-row.js'), 'utf8');
  ok(gateOf(/onPick: \(p\) => \{ picked = p; sayRunFit\(p\);/.test(FRS)) && gateOf(/const over = !!p && p\.size > RUN_FILE_BYTES_MAX;/.test(FRS)) && verdictOf(/body\.append\(help, field\(t\('File'\), pick\.el\), runNote, /.test(FRS)),
    'the upload door says it at the PICK (sayRunFit on every pick and clear, the note under the file box) — the save stays a save');
  const ZH = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), JA = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
  const words = ['Too large for a run ({lines} lines, {size})', 'Too large for a run ({size})', 'Larger than a run can carry ({max} in all)'];
  ok(verdictOf(words.every((w) => ZH.includes(JSON.stringify(w).slice(0, -1)) && JA.includes(JSON.stringify(w).slice(0, -1)))), 'its words in zh and ja beside the English (the row\'s two forms and the door\'s note)');
}

console.log('㉒ THE FILE ROW\'s SMALLS (主开发 r5043): the download is an octet-stream SAVE through a download link, a name with markup is drawn as text, a read error clears the pick — each with its red copy');
{
  const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
  const JDIR = scratch('vault-contents-row'); fs.mkdirSync(JDIR, { recursive: true });
  const STUBS = {
    './i18n.js': 'export const t = (s, p) => (p ? String(s).replace(/\\{(\\w+)\\}/g, (m, k) => (p[k] !== undefined ? String(p[k]) : m)) : s);',
    './utils.js': 'const P = () => globalThis.__vfr; export const createModalShell = (o) => (P() && P().shell ? P().shell(o) : { dialog: null, body: null, close() {}, raised: true }); export const fetchJson = async (u, o) => (P() && P().fetch ? P().fetch(u, o) : { ok: false }); export const showToast = (m, o) => P().toast(String(m), o); export const showConfirmDialog = async (o) => (P() && P().confirm ? P().confirm(o) : false); export const copyText = async (s) => (P() && P().copy ? P().copy(s) : false);',   // copyText: B-0830 U3a (the row's «Copy public key»)
    './vault-reveal.js': 'const P = () => globalThis.__vfr; export const revealValue = (id) => P().reveal(id); export const revealWords = () => "refused"; export const revealLeftMs = () => (P() && P().leftMs ? P().leftMs() : 0); export const revealHeaders = () => (P() && P().headers ? P().headers() : {}); export const askRevealPassword = async () => (P() && P().askPw ? P().askPw() : false); export const noteRevealLeft = () => {}; export const forgetReveal = () => {};',
    './page-time.js': 'export const stampAt = (ms, o) => (o && o.words ? "at " + ms : "NOWORDS " + ms);',   // a date in a sentence asks the words form (the leg below reads «at …» only then)
    './vault-paste-box.js': 'export const wordsRefusalWords = () => "";',
  };
  const SRC = fs.readFileSync(path.join(REPO, 'src/lib/vault-file-row.js'), 'utf8');
  let nb = 0;
  const rowOf = async (src) => {   // the module bundled from TEXT (its imports stubbed; ../vault-file.js the real one), with its two inner functions exported for the legs only
    const out = await esbuild.build({ stdin: { contents: src + '\nexport { downloadFile, showFileReplaceDialog, showDecryptDialog };\n', resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'vault-file-row.js', loader: 'js' }, bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'silent',
      plugins: [{ name: 'vfr', setup(b) { b.onResolve({ filter: /^\.\/(i18n|utils|vault-reveal|vault-paste-box|page-time)\.js$/ }, (a) => ({ path: a.path, namespace: 'vfr' })); b.onLoad({ filter: /.*/, namespace: 'vfr' }, (a) => ({ contents: STUBS[a.path], loader: 'js' })); } }] });
    const f = path.join(JDIR, `row-${++nb}.cjs`); fs.writeFileSync(f, out.outputFiles[0].text); return require(f);
  };
  const cut = (src, from, to, what) => { if (src.split(from).length !== 2) throw new Error(`the anchor of the control «${what}» is not in the source once`); return src.replace(from, to); };
  // a small DOM that RECORDS: every innerHTML write, every element's text, the anchors clicked, the Blobs made
  const noop = () => {};
  const made = [], html = [], clicks = [], blobs = [];
  const mkEl = (tag) => { const e = { tagName: String(tag || 'div').toUpperCase(), children: [], dataset: {}, style: {}, className: '', textContent: '', hidden: false, type: '', title: '', disabled: false, value: '', href: '', download: undefined, target: '',
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, append(...c) { this.children.push(...c); }, appendChild(c) { this.children.push(c); return c; }, addEventListener: noop, removeEventListener: noop,
    setAttribute: noop, getAttribute: () => null, querySelector: () => null, querySelectorAll: () => [], closest: () => null, focus: noop, remove: noop, click() { clicks.push({ tag: this.tagName, href: this.href, download: this.download, target: this.target }); if (typeof this.onclick === 'function') this.onclick(); } };
    Object.defineProperty(e, 'innerHTML', { set(v) { html.push(String(v)); }, get() { return ''; } }); made.push(e); return e; };
  const had = { window: globalThis.window, document: globalThis.document, localStorage: globalThis.localStorage, FileReader: globalThis.FileReader, addEventListener: globalThis.addEventListener, removeEventListener: globalThis.removeEventListener, __vfr: globalThis.__vfr };
  const keepURL = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
  globalThis.window = globalThis; globalThis.addEventListener = noop; globalThis.removeEventListener = noop;
  globalThis.localStorage = { getItem: () => null, setItem: noop, removeItem: noop };
  globalThis.document = { createElement: mkEl, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener: noop, removeEventListener: noop, documentElement: { style: {}, lang: 'en' }, body: mkEl('body'), head: mkEl('head') };
  URL.createObjectURL = (b) => { blobs.push(b); return 'blob:vfr-' + blobs.length; }; URL.revokeObjectURL = noop;
  const toasts = [];
  try {
    const MARK = '<img src=x onerror=alert(1)>.pem', BYTES = Buffer.from('-----BEGIN CERTIFICATE-----\nMIIB' + crypto.randomBytes(24).toString('base64') + '\n-----END CERTIFICATE-----\n');
    globalThis.__vfr = { toast: (m) => toasts.push(m), reveal: async () => ({ ok: true, bytes: BYTES.toString('base64'), file: { name: MARK } }) };
    const row = { id: 'secrets/keyfile:0a0b0c0d0e/file', file: { name: MARK, size: BYTES.length, kind: 'pem', lines: 3, forRun: { fits: true, size: BYTES.length, lines: 3, max: 24576 } } };
    const pressDownload = async (M) => { made.length = 0; html.length = 0; clicks.length = 0; blobs.length = 0; toasts.length = 0; await M.downloadFile(row, null); const b = blobs[0]; const text = made.map((e) => e.textContent).join('\n') + toasts.join('\n'); return { type: b && b.type, size: b && b.size, click: clicks[0] || null, html: html.length, toasts: toasts.slice(), bytesShown: text.includes(BYTES.toString().slice(30, 50)) || text.includes(BYTES.toString('base64').slice(10, 40)) }; };
    const REAL = await rowOf(SRC);
    const d0 = await pressDownload(REAL);
    ok(d0.type === 'application/octet-stream' && d0.size === BYTES.length && gateOf(d0.click) && d0.click.tag === 'A' && d0.click.download === MARK && gateOf(/^blob:/.test(d0.click.href)) && !d0.bytesShown,
      '(b) Download SAVES the bytes: a Blob of type application/octet-stream behind a link WITH the download attribute (the file\'s name), pressed once — no byte in any element\'s text or toast', d0);
    const asHtml = await pressDownload(await rowOf(cut(SRC, "new Blob([bytes], { type: 'application/octet-stream' })", "new Blob([bytes], { type: 'text/html' })", 'the file\'s own type')));
    ok(asHtml.type !== 'application/octet-stream', `red control: «the Blob typed text/html» is RED (type ${asHtml.type})`, asHtml);
    const noAttr = await pressDownload(await rowOf(cut(SRC, "a.href = url; a.download = (r.file && r.file.name) || (row.file && row.file.name) || 'file'; a.hidden = true;", "a.href = url; a.target = '_blank'; a.hidden = true;", 'the link without the download attribute')));
    ok(!(noAttr.click && noAttr.click.download), 'red control: «the blob opened without the download attribute» is RED (the link would show it in a tab)', noAttr.click);
    // (c) a name with markup lands as TEXT on the row (and in the download's link and toast above); red: a copy that draws it as HTML
    const drawRow = (M) => { made.length = 0; html.length = 0; const x = M.fileExtras(row); const name = x.box && x.box.children.find((c) => c.className === 'vw-file-name'); return { text: name && name.textContent, html: html.slice() }; };
    const r0 = drawRow(REAL);
    ok(r0.text === MARK && r0.html.length === 0 && d0.html === 0 && verdictOf(d0.toasts.join(' ').includes(MARK)), '(c) a file name holding markup is drawn as TEXT on its row, in the download link and its toast — nothing is written as HTML', r0);
    const asMarkup = drawRow(await rowOf(cut(SRC, "box.append(mk('span', 'vw-file-name', f.name), ", "box.append(Object.assign(mk('span', 'vw-file-name'), { innerHTML: f.name }), ", 'the name drawn as HTML')));
    ok(verdictOf(asMarkup.html.includes(MARK)), 'red control: «the name drawn as HTML» is RED (the markup reached innerHTML)', asMarkup);
    // (d) a READ ERROR of the picked file clears the pick and its label (as the too-large branch does); red: the old branch
    const readError = async (M) => {
      globalThis.FileReader = class { readAsArrayBuffer() { setTimeout(() => this.onerror && this.onerror(new Error('a read error')), 0); } };
      const picks = [], errs = []; const box = M.filePickEl({ onPick: (p) => picks.push(p), onError: (w) => errs.push(w) });
      const label = box.el.children.find((c) => c.className === 'vault-file-picked'); label.textContent = 'old.pem · 3 KB';   // a pick before it
      const input = box.el.children.find((c) => c.className === 'vault-file-input'); input.files = [{ name: 'new.pem', size: 64 }]; input.onchange();
      for (let n = 0; n < 200 && !errs.some(Boolean); n++) await new Promise((r) => setTimeout(r, 5));
      return { lastPick: picks.length ? picks[picks.length - 1] : 'none', label: label.textContent, err: errs.filter(Boolean).pop() || null };
    };
    const e0 = await readError(REAL);
    ok(e0.lastPick === null && e0.label === 'or drop it here' && verdictOf(/could not be read/.test(e0.err || '')), '(d) a read error clears the pick (onPick(null)) and its label, and says it — no old file is left to save', e0);
    const e1 = await readError(await rowOf(cut(SRC, "rd.onerror = () => { onPick(null); label.textContent = t('or drop it here'); onError(t('That file could not be read')); };", "rd.onerror = () => onError(t('That file could not be read'));", 'the old read-error branch')));
    ok(e1.lastPick !== null || e1.label !== 'or drop it here', 'red control: «the old read-error branch» keeps the old pick\'s label (a save would send the earlier file)', e1);
    // 主开发 r5048 — «Replace file…»: the OWNER's file row carries the door; its dialog passes the entry's name as TEXT (the shell draws its
    // title as a text node: utils buildShell `h3.textContent = title`), writes no HTML, says the ONE sentence about runs and agents, and
    // the press posts the picked file to the entry's own replace route; red: a copy that writes the name into the dialog as HTML
    const replaceLeg = async (M) => {
      const ownerRow = { id: 'secrets/keyfile:0a0b0c0d0e/file', store: 'secrets', entry: 'keyfile:0a0b0c0d0e', label: MARK, file: row.file };
      made.length = 0; html.length = 0;
      const doors = M.fileExtras(ownerRow).doors, rp = doors.find((d) => /^Replace file/.test(d.textContent));
      const noDoor = M.fileExtras({ ...ownerRow, store: 'secrets', entry: 'agent:conv-1/key' }).doors.length;
      let opts = null, parts = null; const posts = [];
      globalThis.__vfr.shell = (o) => { opts = o; parts = { dialog: mkEl('div'), body: mkEl('div') }; return { ...parts, close: noop, raised: false }; };
      globalThis.__vfr.fetch = async (u, o) => { posts.push({ u, body: JSON.parse(o.body) }); return { ok: true }; };
      globalThis.FileReader = class { readAsArrayBuffer(f) { this.result = new Uint8Array(f.bytes).buffer; setTimeout(() => this.onload && this.onload(), 0); } };
      if (rp) rp.onclick();
      const help = parts && parts.body.children[0], box = parts && parts.body.children[1];
      const input = box && box.children.find((c) => c.className === 'vault-file-input');
      const NB = Buffer.from('-----BEGIN CERTIFICATE-----\nMIIC' + crypto.randomBytes(20).toString('base64') + '\n-----END CERTIFICATE-----\n');
      if (input) { input.files = [{ name: 'chain-2027.pem', size: NB.length, bytes: NB }]; input.onchange(); await new Promise((r) => setTimeout(r, 20)); }
      const save = parts && parts.dialog.children[0] && parts.dialog.children[0].children[1];
      if (save) await save.onclick();
      delete globalThis.__vfr.shell; delete globalThis.__vfr.fetch;
      return { door: !!rp, noDoor, title: opts && opts.title, html: html.slice(), help: help && help.textContent, post: posts[0] || null, nb: NB };
    };
    const rl = await replaceLeg(REAL);
    ok(gateOf(rl.door) && rl.noDoor === 1 && rl.title === `Replace «${MARK}»` && rl.html.length === 0
      && rl.help === 'Runs and agents that may use this file get the new file from their next run on; its name, its description and who may use it stay as they are.'
      && gateOf(rl.post) && rl.post.u === '/api/vault/files/0a0b0c0d0e/replace' && rl.post.body.filename === 'chain-2027.pem' && rl.post.body.size === rl.nb.length && verdictOf(Buffer.from(rl.post.body.bytes, 'base64').equals(rl.nb)),
      '«Replace file…» (r5048): on the OWNER\'s file row only; its dialog takes the name with markup as TEXT (no HTML written), says the one sentence, and posts the picked file to the entry\'s own replace route', { door: rl.door, noDoor: rl.noDoor, title: rl.title, html: rl.html, post: rl.post && rl.post.u });
    const rlHtml = await replaceLeg(await rowOf(cut(SRC, "  if (raised) return null;\n  const err = mk('div', 'vault-secret-error'); err.setAttribute('role', 'status');\n  const runNote = mk('div', 'vault-file-run-note'); runNote.setAttribute('role', 'status'); runNote.hidden = true;\n  const sayFit",
      "  if (raised) return null;\n  dialog.innerHTML = name;\n  const err = mk('div', 'vault-secret-error'); err.setAttribute('role', 'status');\n  const runNote = mk('div', 'vault-file-run-note'); runNote.setAttribute('role', 'status'); runNote.hidden = true;\n  const sayFit", 'the replace dialog writing the name as HTML')));
    ok(verdictOf(rlHtml.html.includes(MARK)), 'red control: «the replace dialog writes the name as HTML» is RED', rlHtml.html);
    ok(verdictOf(/h3\.textContent = title;/.test(fs.readFileSync(path.join(REPO, 'src/lib/utils.js'), 'utf8'))), 'the shell draws a dialog\'s title as TEXT (utils buildShell: h3.textContent = title) — the name the replace dialog hands it is never HTML');
    // U1c (主开发 r4774 B): «Remove them…» — 验证是你 FIRST when the page has no window, then a confirm that lists sizes and dates
    // ONLY and says once that it cannot be undone, then ONE POST with the page's window; nothing is sent when either is refused
    {
      const kept = { count: 2, files: [{ size: 30, at: 1700000000000 }, { size: 2048, at: 1700000100000 }] };
      const seen = { askPw: 0, confirm: null, posts: [], refreshed: 0 };
      globalThis.__vfr = { toast: (m) => toasts.push(m), leftMs: () => 0, askPw: async () => { seen.askPw++; return false; }, confirm: async (o) => { seen.confirm = o; return true; }, headers: () => ({ 'X-Vault-Page': 'pg' }), fetch: async (u, o) => { seen.posts.push({ u, o }); return { ok: true, removed: 2, left: 0, leftMs: 1000 }; } };
      const r0 = await REAL.removeKeptFiles(kept, { refresh: () => seen.refreshed++ });
      ok(r0 === false && seen.askPw === 1 && seen.confirm === null && seen.posts.length === 0, 'U1c: «Remove them…» asks 验证是你 FIRST when the page has no window — refused, nothing confirmed, nothing sent', seen);
      globalThis.__vfr.askPw = async () => { seen.askPw++; return true; };
      const r1 = await REAL.removeKeptFiles(kept, { refresh: () => seen.refreshed++ });
      const items = (seen.confirm && seen.confirm.items) || [];
      ok(r1 === true && items.length === 2 && gateOf(items.every((x) => /bytes|KB/.test(x) && /at 17/.test(x))) && gateOf(/cannot be undone/.test((seen.confirm && seen.confirm.message) || '')) && seen.posts.length === 1 && seen.posts[0].u === '/api/vault/files/kept/remove' && seen.posts[0].o.headers['X-Vault-Page'] === 'pg' && seen.refreshed === 1,
        'U1c: then a confirm that lists each file\'s size and date ONLY and says once that removal cannot be undone; ONE POST with the page\'s window; the window refreshed', { items, message: seen.confirm && seen.confirm.message, posts: seen.posts.map((p) => p.u) });
      ok(gateOf(REAL.keptLineWords(2).startsWith('2 sealed files are kept')) && gateOf(/Put the right vault record back to open them, or remove them\.$/.test(REAL.keptLineWords(2))) && verdictOf(/open it, or remove it\.$/.test(REAL.keptLineWords(1))),
        'U1c: the line names the gentler road FIRST — «Put the right vault record back to open them, or remove them»', REAL.keptLineWords(2));
      // 主开发 r5497 (6): the busy guard — two presses before the first resolves: the second is ignored at once, ONE POST
      let release = null; const held = new Promise((res) => { release = res; });
      const posts2 = [];
      globalThis.__vfr = { toast: (m) => toasts.push(m), leftMs: () => 1000, askPw: async () => true, confirm: async () => { await held; return true; }, headers: () => ({}), fetch: async (u) => { posts2.push(u); return { ok: true, removed: 2, left: 0, leftMs: 1000 }; } };
      const first = REAL.removeKeptFiles(kept, {});
      const second = await REAL.removeKeptFiles(kept, {});
      release(); const firstR = await first;
      ok(second === false && firstR === true && posts2.length === 1, 'U1c follow (r5497 (6)): two presses before the first resolves — the second is ignored at once, ONE POST', JSON.stringify({ second, firstR, posts: posts2.length }));
      // 主开发 r5497 (5): a LONG list — every file is a row of the confirm (no «show more»), and the confirm's list scrolls inside the dialog
      const many = { count: 300, files: Array.from({ length: 300 }, (_, k) => ({ size: 1024 + k, at: 1700000000000 + k })) };
      let seenItems = null;
      globalThis.__vfr = { toast: () => {}, leftMs: () => 1000, askPw: async () => true, confirm: async (o) => { seenItems = o.items; return false; }, headers: () => ({}), fetch: async () => ({ ok: true }) };
      await REAL.removeKeptFiles(many, {});
      const listRule = (fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf8').match(/^\.dialog-list \{[^}]*\}/m) || [''])[0];
      ok(gateOf(Array.isArray(seenItems)) && seenItems.length === 300 && !seenItems.some((x) => /more/i.test(x)) && gateOf(/max-height:\s*[^;]+;/.test(listRule)) && verdictOf(/overflow-y:\s*auto/.test(listRule)),
        'U1c follow (r5497 (5)): a long kept list — all 300 files are rows of the confirm (no «show more»), and the confirm\'s list scrolls inside the dialog (.dialog-list: max-height, overflow-y auto)', JSON.stringify({ n: seenItems && seenItems.length, listRule }));
    }
    // B-0830 U3a (b), 主开发 r6120: «Decrypt and store…» says ONLY what is durable and true — the STANDING holders by name (the hub's
    // fresh read, src/server/vault-contents.js holdersOf, at the dialog's open and again at its press) or that there is none; ONE
    // sentence that approvals given for a few hours or for one command end now; «cannot tell» where the standing grants cannot be read
    const ENDS = 'Approvals given for a few hours or for one command end now — those conversations ask again at their next run.';
    const W2 = REAL.whoMayUseWords({ ok: true, standing: [{ key: 'conversation:c1', kind: 'conversation', name: 'Deploy helper' }, { key: 'group:g1', kind: 'group', name: 'Ops crew' }, { key: 'everyone:', kind: 'everyone', name: null }], sig: 'x', open: true });
    const W0 = REAL.whoMayUseWords({ ok: true, standing: [], sig: '', open: false });
    const WU = REAL.whoMayUseWords({ ok: true, unknown: true, standing: [], sig: 'unknown' }), WN = REAL.whoMayUseWords(null);
    const W40 = REAL.whoMayUseWords({ ok: true, standing: Array.from({ length: 40 }, (_, k) => ({ key: `conversation:c${k}`, kind: 'conversation', name: `Lane ${k}` })), sig: 'y', open: false });
    ok(W2.length === 3 && W2[0] === '3 may use it with no passphrase after this — its standing grants: Deploy helper, Ops crew, every agent' && gateOf(/Usable by agent runs/.test(W2[1])) && W2[2] === ENDS
      && W0.length === 2 && W0[0] === 'No standing grant names it.' && W0[1] === ENDS && WU.length === 1 && gateOf(/cannot tell you who/.test(WU[0])) && WN.length === 1 && gateOf(/cannot tell you who/.test(WN[0]))
      && gateOf(/^40 may use it/.test(W40[0])) && gateOf(W40[0].includes('Lane 0, ')) && verdictOf(W40[0].includes('Lane 39')),
      'r6120: the dialog names the STANDING holders (every agent said as itself) and the run switch when on, or says «No standing grant names it.»; ONE sentence that approvals for a few hours or one command END NOW; grants the vault cannot read ⇒ «cannot tell», never «Nobody»; a list of 40 said whole (no cut)', { W2, W0, WU, WN, w40: W40[0].length });
    const WSRC = fs.readFileSync(path.join(REPO, 'src/lib/vault-file-words.js'), 'utf8');   // B-0830 U3b: the words' own module (the row's dialog and the agent's card read it)
    const WFN = WSRC.slice(WSRC.indexOf('function whoMayUseWords('), WSRC.indexOf('function fileRefusalWords('));
    ok(WFN.length > 200 && !/Date\.now|\.until|expired|paused/.test(WFN), 'r6120: the page filters nothing by its own clock — who stands is the hub\'s read', WFN.length);
    // the dialog READS the list at its open (the hub's holders door), carries what it showed at the press (`sig`); the hub's
    // «changed in between» ⇒ nothing stored, the new list drawn once, and the next press carries THAT list
    const dialogRun = async (M) => {
      const calls = [], els = {};
      const H1 = { ok: true, standing: [{ key: 'conversation:c1', kind: 'conversation', name: 'Deploy helper' }], sig: 'conversation:c1', open: false };
      const CH = { ok: false, code: 'holders_changed', standing: [{ key: 'conversation:c1', kind: 'conversation', name: 'Deploy helper' }, { key: 'group:g1', kind: 'group', name: 'Ops crew' }], sig: 'conversation:c1|group:g1', open: false };
      const answers = [CH, { ok: true, leftMs: 1000 }];
      globalThis.__vfr = { toast: (m) => toasts.push(m), leftMs: () => 1000, askPw: async () => true, headers: () => ({}),
        shell: () => { els.body = mkEl('div'); els.dialog = mkEl('div'); const sh = { dialog: els.dialog, body: els.body, close() { els.closed = true; }, raised: false }; return { ...sh, ready: Promise.resolve(sh) }; },
        fetch: async (u, o) => { calls.push({ u, body: o && o.body ? JSON.parse(o.body) : null }); return /\/holders\/read$/.test(u) ? H1 : answers.shift(); } };
      M.showDecryptDialog({ entry: 'keyfile:0a0b0c0d0e', label: 'Deploy key' });
      const whoEl = () => (els.body ? els.body.children.find((c) => /vault-file-decrypt-who/.test(c.className)) : null);
      const lines = () => (whoEl() ? whoEl().children.map((c) => c.textContent) : []);   // (the small DOM keeps old children: the last lines are the drawn list)
      for (let n = 0; n < 200 && !lines().some((x) => /Deploy helper/.test(x)); n++) await new Promise((r) => setTimeout(r, 2));
      const field = els.body.children.find((c) => c.className === 'vault-secret-field'), pass = field.children[1];
      const err = els.body.children.find((c) => c.className === 'vault-secret-error'), save = els.dialog.children[0].children[1];
      const drawn1 = lines().slice(-2);
      pass.value = 'typed words'; await save.onclick();
      const drawn2 = lines().slice(-2), err2 = err.textContent;
      pass.value = 'typed words'; await save.onclick();
      return { holdersRead: (calls[0] || {}).u || null, drawn1, drawn2, err2, sigs: calls.slice(1).map((c) => (c.body ? c.body.sig : null)), closed: !!els.closed, emptied: pass.value === '' };
    };
    const D = await dialogRun(REAL);
    ok(D.holdersRead === '/api/vault/files/0a0b0c0d0e/holders/read' && gateOf(/^1 may use it/.test(D.drawn1[0])) && D.drawn1[1] === ENDS && D.sigs[0] === 'conversation:c1'
      && gateOf(/^2 may use it/.test(D.drawn2[0])) && gateOf(D.drawn2[0].includes('Ops crew')) && gateOf(/changed while this dialog was open/.test(D.err2)) && D.sigs[1] === 'conversation:c1|group:g1' && gateOf(D.closed) && verdictOf(D.emptied),
      'r6120: the dialog reads the standing list at its open; the press carries the list it showed; «changed in between» ⇒ nothing stored, the new list drawn once and said so — the next press carries THAT list (stored, closed)', D);
    const DR1 = await dialogRun(await rowOf(cut(SRC, 'JSON.stringify({ id, passphrase: p, sig })', 'JSON.stringify({ id, passphrase: p })', 'the press without the list it showed')));
    ok(DR1.sigs[0] == null, 'red control: a press that does not carry the list it showed — the hub cannot tell the list changed', DR1.sigs);
    const DR2 = await dialogRun(await rowOf(cut(SRC, "if (r && r.code === 'holders_changed') { drawWho({ standing: r.standing, sig: r.sig, open: r.open, unknown: r.unknown }); ", "if (r && r.code === 'holders_changed') { ", 'the new list not drawn')));
    ok(DR2.sigs[1] === 'conversation:c1' && !/Ops crew/.test(DR2.drawn2[0] || ''), 'red control: a dialog that does not draw the new list keeps the old one — its next press carries the old list again', DR2);
  } finally {
    for (const [k, v] of Object.entries(had)) { if (v === undefined) delete globalThis[k]; else globalThis[k] = v; }
    URL.createObjectURL = keepURL.create; URL.revokeObjectURL = keepURL.revoke;
  }
  // (a) the Download door's words say the reveal's own rule; (e) a file's row says its kind once (the window's kind word is not added)
  const FRS = fs.readFileSync(path.join(REPO, 'src/lib/vault-file-row.js'), 'utf8'), VWS = fs.readFileSync(path.join(REPO, 'src/lib/vault-window.js'), 'utf8');
  ok(gateOf(FRS.includes("asks for the second password unless this page verified it in the last 5 minutes")) && verdictOf(/if \(!row\.file\) meta\.push\(kindWord\(row\.kind\)\);/.test(VWS)),
    '(a) the Download door says it asks for the second password unless this page verified it in the last 5 minutes; (e) a file row\'s kind is said once, on its file line');
}

console.log('㉓ THE KEPT FILES\' DOOR (lane lg-vault-file, B-0830 U1c, 主开发 r4774 B): the list says them — a count, sizes, dates, never an id; the removal only inside the window');
{
  const d = path.join(ROOT, 'file-kept'); fs.mkdirSync(d, { recursive: true });
  const mk = () => VE.create({ dataDir: d, kdf: { N: 1024, r: 8, p: 1 }, log, idleTimer: false, register: false });
  const v0 = mk(); await v0.setup(PW); await v0.filesSettled(); v0.close();
  fs.mkdirSync(path.join(d, 'vault-files'), { recursive: true });
  const planted = path.join(d, 'vault-files', '00000000c1.vfile'); fs.writeFileSync(planted, Buffer.alloc(40, 3));   // a sealed file the record does not name
  const v = mk(); await v.unlock(PW); await v.filesSettled();
  const VCm = require(path.join(REPO, 'src/server/vault-contents.js'));
  const c = VCm.create({ vault: v, sources: { secrets: () => VCm.secretSource({ vault: v }) } });
  const l = c.list();
  ok(gateOf(l.kept) && l.kept.count === 1 && l.kept.files.length === 1 && l.kept.files[0].size === 40 && l.kept.files[0].at > 0 && !JSON.stringify(l).includes('00000000c1'),
    'the contents list carries the kept files\' line — the count, the size, the date; never the id', l.kept);
  const no = await c.removeKept('owner', null);
  ok(!no.ok && no.code === 'reveal_needs_password' && verdictOf(fs.existsSync(planted)), 'the removal WITHOUT the window (验证是你) ⇒ reveal_needs_password — the file stays', no);
  const w = await c.startReveal('owner', PW);
  const yes = await c.removeKept('owner', w.page);
  ok(gateOf(yes.ok) && yes.removed === 1 && yes.left === 0 && !fs.existsSync(planted) && !('kept' in c.list()), 'inside the window ⇒ the hub removes it and the line goes (the list carries no kept facts)', yes);
  v.close();
}

// ── T  B-0830 U3a (b): THE OWNER's DECRYPT-THEN-STORE (主开发 r5838): an encrypted OpenSSH key, the passphrase typed once inside the
//      page's window → the key stored again in place without it; the plain copy only in a MEMORY place (never the data folder),
//      its act's folder gone on every road; the refusals teach the recipe; the start sweep removes the door's own folder only.
console.log('T  B-0830 U3a (b): the owner\'s decrypt-then-store — a memory place only, the passphrase once, nothing kept');
{
  const { execFileSync } = require('node:child_process');
  let keygen = true; try { execFileSync('ssh-keygen', ['-?'], { stdio: 'ignore' }); } catch (e) { if (e && e.code === 'ENOENT') keygen = false; }
  // the memory place of the legs: the runtime folder when it is a memory file system, else /dev/shm — one where a helper may RUN
  // (the passphrase's askpass helper is exec'd; a noexec mount is the product's own refusal, decrypt_helper_blocked)
  const execOk = (dir) => { const f = path.join(dir, 'probe.sh'); try { fs.writeFileSync(f, '#!/bin/sh\nexit 0\n', { mode: 0o700 }); execFileSync(f, [], { stdio: 'ignore' }); return true; } catch { return false; } finally { try { fs.rmSync(f, { force: true }); } catch { } } };
  let shm = null;
  for (const base of [process.env.XDG_RUNTIME_DIR, '/dev/shm'].filter(Boolean)) {
    try { if (fs.statfsSync(base).type !== 0x01021994) continue; const dd = fs.mkdtempSync(path.join(base, 'vs-vault-contents-')); if (execOk(dd)) { shm = dd; break; } fs.rmSync(dd, { recursive: true, force: true }); } catch { }
  }
  if (!keygen || !shm) console.log(`  ⊘ SKIP T the decrypt legs: ${!keygen ? 'no ssh-keygen on this machine (the key is made by it at run time, 主开发 r5838 (5))' : 'no memory file system here where a helper may run (the runtime folder, /dev/shm)'}`);
  else {
    const envKeep = process.env.XDG_RUNTIME_DIR;
    try {
      const d = path.join(ROOT, 'file-decrypt'); fs.mkdirSync(d, { recursive: true });
      const kdir = fs.mkdtempSync(path.join(ROOT, 'keygen-'));
      const PASS = 'census ' + crypto.randomBytes(6).toString('hex');
      execFileSync('ssh-keygen', ['-q', '-t', 'ed25519', '-a', '2', '-N', PASS, '-C', 'census', '-f', path.join(kdir, 'k')], { stdio: 'ignore' });   // MADE AT RUN TIME (r5838 (5))
      const ENC = fs.readFileSync(path.join(kdir, 'k')); fs.rmSync(kdir, { recursive: true, force: true });
      const VFm = require(path.join(REPO, 'src/vault-file.js'));
      const frames = [];
      const mk = () => VE.create({ dataDir: d, kdf: { N: 1024, r: 8, p: 1 }, log, idleTimer: false, register: false, bcast: (m) => frames.push(JSON.stringify(m)) });
      const v = mk(); await v.setup(PW); await v.filesSettled();
      const put = await v.filePut('keyfile:0d0d0d0d0d', ENC, { filename: 'id_ed25519', prov: 'uploaded', label: 'Deploy key', note: 'the deploy key', noteShared: true });
      ok(gateOf(put.ok) && put.file.encrypted === true && gateOf(put.file.derived) && verdictOf(put.file.derived.publicKey), 'the key made by ssh-keygen at run time is stored encrypted, its public facts read from its header', put.file);
      const VCm = require(path.join(REPO, 'src/server/vault-contents.js'));
      const forgot = [];   // r6120: the run door's forget, asked by the contents door once a store LANDED (a spy here; the table in test-vault-run-file drives the real door)
      const c = VCm.create({ vault: v, sources: { secrets: () => VCm.secretSource({ vault: v }) }, forgetApprovals: (id) => { forgot.push(id); return { ok: true, dropped: 0 }; } });
      const sigOf = (id) => c.holdersOf(id).sig;   // the list the dialog was shown (no run door here: «cannot tell», its own name)
      // no memory place ⇒ refused by name with its why; nothing written anywhere
      delete process.env.XDG_RUNTIME_DIR;
      const w = await c.startReveal('owner', PW);
      const noPlace = await c.decryptFile('owner', w.page, { id: '0d0d0d0d0d', passphrase: PASS, sig: sigOf('0d0d0d0d0d') });
      ok(!noPlace.ok && noPlace.code === 'decrypt_no_memory_place' && gateOf(/XDG_RUNTIME_DIR/.test(String(noPlace.why || ''))) && verdictOf(/ssh-keygen -p -N/.test(String(noPlace.words || ''))), 'r5838 (1): with NO memory place the decrypt refuses by name, says why, and teaches the recipe — the plain copy never goes elsewhere', noPlace);
      process.env.XDG_RUNTIME_DIR = shm;
      const outside = await c.decryptFile('owner', null, { id: '0d0d0d0d0d', passphrase: PASS, sig: sigOf('0d0d0d0d0d') });
      ok(!outside.ok && outside.code === 'reveal_needs_password', 'the decrypt WITHOUT the page\'s window (验证是你) ⇒ reveal_needs_password', outside);
      const before = await v.fileOpen('keyfile:0d0d0d0d0d');
      const wrong = await c.decryptFile('owner', w.page, { id: '0d0d0d0d0d', passphrase: PASS + 'x', sig: sigOf('0d0d0d0d0d') });
      const after = await v.fileOpen('keyfile:0d0d0d0d0d');
      const actsLeft = () => { try { return fs.readdirSync(shm).flatMap((n) => fs.readdirSync(path.join(shm, n)).map((x) => `${n}/${x}`)); } catch { return []; } };
      ok(!wrong.ok && wrong.code === 'wrong_passphrase' && gateOf(before.ok) && gateOf(after.ok) && gateOf(after.bytes.equals(before.bytes)) && actsLeft().length === 0, 'a WRONG passphrase ⇒ wrong_passphrase, the file unchanged, the act\'s folder gone from the memory place', { wrong, acts: actsLeft() });
      const forgotBefore = forgot.length;
      const both = await Promise.all([c.decryptFile('owner', w.page, { id: '0d0d0d0d0d', passphrase: PASS, sig: sigOf('0d0d0d0d0d') }), c.decryptFile('owner', w.page, { id: '0d0d0d0d0d', passphrase: PASS, sig: sigOf('0d0d0d0d0d') })]);
      const done = both.find((r) => r.ok), busy = both.find((r) => !r.ok);
      ok(gateOf(done) && gateOf(busy) && busy.code === 'decrypt_busy', 'ONE act per entry: a second press while the first decrypts ⇒ decrypt_busy', both);
      ok(forgotBefore === 0 && forgot.length === 1 && forgot[0] === 'secrets:keyfile:0d0d0d0d0d#file', 'r6120: the run door\'s forget is asked ONCE, for this entry, after the store LANDED — never after no memory place, a wrong passphrase or the busy press', { forgotBefore, forgot });
      const plain = await v.fileOpen('keyfile:0d0d0d0d0d');
      const sn = v.secretNames().find((x) => x.name === 'keyfile:0d0d0d0d0d');
      ok(gateOf(plain.ok) && !VFm.encryptedOf(plain.bytes) && VFm.opensshPublicOf(plain.bytes).publicBlob === VFm.opensshPublicOf(ENC).publicBlob && sn.label === 'Deploy key' && sn.note === 'the deploy key' && sn.file.encrypted === false && actsLeft().length === 0,
        'the RIGHT passphrase ⇒ the SAME key stored again in place with no passphrase — its name and description kept, its row no longer «needs its passphrase», no act left in the memory place', { file: sn && sn.file, acts: actsLeft() });
      const again = await c.decryptFile('owner', w.page, { id: '0d0d0d0d0d', passphrase: PASS, sig: sigOf('0d0d0d0d0d') });
      ok(!again.ok && again.code === 'not_encrypted', 'the plain key again ⇒ not_encrypted (nothing to decrypt)', again);
      // THE LEAK REDS (r5838 (5)): the plain key's private section (its bytes and every 16 characters of its base64) and the passphrase in
      // NO answer, frame, audit line, log line, record — nor in the memory place after the act
      // the SECRET of an ed25519 key is its 32-byte seed: in the private section, the 64 bytes before its comment are seed ‖ public key, so
      // the seed is the 32 bytes before the section's SECOND copy of the public key (the first copy is public — it rides the derived line)
      const body = Buffer.from(plain.bytes.toString('latin1').split('\n').filter((l) => l && !l.startsWith('-----')).join(''), 'base64');
      const blob = Buffer.from(VFm.opensshPublicOf(plain.bytes).publicBlob, 'base64'), pk = blob.subarray(blob.length - 32);
      const privSec = body.subarray(body.indexOf(blob) + blob.length);
      const second = privSec.indexOf(pk, privSec.indexOf(pk) + 1), seed = second >= 32 ? Buffer.from(privSec.subarray(second - 32, second)) : null;
      body.fill(0);
      // the seed's base64 at EVERY alignment (a leak may encode it from any byte offset), each from its 4th character on
      const seedForms = seed ? [0, 1, 2].map((k) => Buffer.concat([Buffer.alloc(k), seed]).toString('base64').slice(4, -4)) : [];
      const leakOf = (s) => { if (s.includes(PASS) || (seed && s.includes(seed.toString('latin1')))) return true; for (const f of seedForms) for (let i = 0; i + 16 <= f.length; i += 4) if (s.includes(f.slice(i, i + 16))) return true; return false; };
      let audit = ''; try { audit = fs.readFileSync(landedFile(path.join(d, 'vault-audit.jsonl')), 'utf8'); } catch { }
      const rec = fs.readFileSync(path.join(d, 'vault.json'), 'utf8');
      const texts = [['the answers', JSON.stringify([noPlace, wrong, ...both, again])], ['the audit', audit], ['the record', rec], ...frames.map((f, i) => [`frame ${i}`, f]), ...LOGS.map((l, i) => [`log ${i}`, l]), ['the memory place', actsLeft().join('\n')]];
      const leaks = texts.filter(([, t]) => leakOf(String(t))).map(([n]) => n);
      ok(!!seed && leaks.length === 0 && verdictOf(/vault-file-decrypted/.test(audit)), 'the passphrase and the key\'s SECRET (its seed: raw, and its base64 at every alignment) are in NO answer, frame, audit line, log line or record, nor left in the memory place — the audit says the act', { seed: !!seed, leaks });
      ok(gateOf(seed) && verdictOf([`x${seedForms[1].slice(8, 40)}`, `raw ${seed.toString('latin1')}`, `"${PASS}"`].every((t) => leakOf(t))), 'CONTROL: the same search finds each when it IS there (a base64 piece of the seed, its raw bytes, the passphrase)');
      if (seed) seed.fill(0);
      if (before.bytes) before.bytes.fill(0); if (after.bytes) after.bytes.fill(0); if (plain.bytes) plain.bytes.fill(0);
      // a format the door does not decrypt ⇒ the recipe
      const PEM = Buffer.from([['-----BEGIN', 'RSA', 'PRIVATE', 'KEY-----'].join(' '), 'Proc-Type: 4,ENCRYPTED', 'DEK-Info: AES-128-CBC,' + crypto.randomBytes(16).toString('hex').toUpperCase(), '', crypto.randomBytes(300).toString('base64'), ['-----END', 'RSA', 'PRIVATE', 'KEY-----'].join(' '), ''].join('\n'));
      const pp = await v.filePut('keyfile:0e0e0e0e0e', PEM, { filename: 'legacy.pem', prov: 'uploaded', label: 'Legacy key' });
      const un = await c.decryptFile('owner', w.page, { id: '0e0e0e0e0e', passphrase: PASS, sig: sigOf('0e0e0e0e0e') });
      ok(gateOf(pp.ok) && pp.file.encrypted === true && !un.ok && un.code === 'decrypt_unsupported' && verdictOf(/ssh-keygen -p -N "" -f/.test(String(un.words || ''))), 'r5838 (4): an encrypted PEM key ⇒ decrypt_unsupported, its words the one command that converts it on the person\'s machine', un);
      v.close();
      // THE START SWEEP removes the door's OWN folder by its exact path — a sibling (another hub's) stays
      const own = fs.readdirSync(shm).find((n) => n.startsWith('vs-vault-decrypt-')) || null;
      const mine = own ? path.join(shm, own) : path.join(shm, 'vs-vault-decrypt-unknown');
      fs.mkdirSync(path.join(mine, 'act-dead'), { recursive: true }); fs.writeFileSync(path.join(mine, 'act-dead', 'key'), 'x');
      const sib = path.join(shm, 'vs-vault-decrypt-0123456789ab'); fs.mkdirSync(sib, { recursive: true });
      const v2 = mk(); await v2.unlock(PW); await v2.filesSettled();
      ok(!!own && !fs.existsSync(mine) && verdictOf(fs.existsSync(sib)), 'the start sweep removes the door\'s OWN folder (a dead act in it) by its exact path, and leaves another hub\'s beside it', { own, mineGone: !fs.existsSync(mine), sibling: fs.existsSync(sib) });
      v2.close();
      // 主开发 r6082 (a) + (g): THE ROADS, each with its red. The strip is held or answered by a stand-in on the ONE ssh-key module (the
      // engine's vault-files and its mutant copies share it); every red is a copy with ONE named edit
      const SKm = require(path.join(REPO, 'src/ssh-key.js')), realStrip = SKm.stripPassphrase;
      const { mutantCopies } = await import('./mutant-copy.mjs');
      const MCr = mutantCopies('vault-contents-u3b-roads', REPO);
      const ESRC = fs.readFileSync(path.join(REPO, 'src/server/vault-engine.js'), 'utf8'), FSRC = fs.readFileSync(path.join(REPO, 'src/server/vault-files.js'), 'utf8');
      const engineCut = (from, to, tag) => MCr.load('src/server/vault-engine.js', anchored(ESRC, from, to, `test-vault-contents T ${tag}`), tag);
      const filesCut = (from, to, tag) => MCr.load('src/server/vault-files.js', anchored(FSRC, from, to, `test-vault-contents T ${tag}`), tag);
      const k2dir = fs.mkdtempSync(path.join(ROOT, 'keygen2-'));
      execFileSync('ssh-keygen', ['-q', '-t', 'ed25519', '-a', '2', '-N', PASS, '-C', 'census2', '-f', path.join(k2dir, 'k')], { stdio: 'ignore' });
      execFileSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-C', 'other', '-f', path.join(k2dir, 'p')], { stdio: 'ignore' });
      const ENC2 = fs.readFileSync(path.join(k2dir, 'k')), PLAIN_OTHER = fs.readFileSync(path.join(k2dir, 'p')); fs.rmSync(k2dir, { recursive: true, force: true });
      let n3 = 0;
      // (a) a Replace while the strip runs, and a lock + unlock in the middle — the store meets the file and the unlock it opened
      const roadOf = async (E, during) => {
        const d3 = path.join(ROOT, `file-decrypt-road-${++n3}`); fs.mkdirSync(d3, { recursive: true });
        const v3 = E.create({ dataDir: d3, kdf: { N: 1024, r: 8, p: 1 }, log, idleTimer: false, register: false });
        await v3.setup(PW); await v3.filesSettled();
        await v3.filePut('keyfile:0f0f0f0f0f', ENC, { filename: 'id_ed25519', prov: 'uploaded', label: 'Road key' });
        let release = null, started = false; const held = new Promise((res) => { release = res; });
        SKm.stripPassphrase = async (...a) => { started = true; await held; return realStrip(...a); };   // the strip held from its first call
        let r = null;
        try {
          const p = v3.fileDecrypt('keyfile:0f0f0f0f0f', PASS, { who: 'owner' });
          for (let i = 0; i < 400 && !started; i++) await new Promise((res) => setTimeout(res, 5));
          await during(v3); release(); r = await p;
        } finally { SKm.stripPassphrase = realStrip; }
        const op = await v3.fileOpen('keyfile:0f0f0f0f0f');
        const out = { code: r && (r.ok ? 'ok' : r.code), isEnc2: !!(op.ok && op.bytes.equals(ENC2)), isEnc: !!(op.ok && op.bytes.equals(ENC)), plain: !!(op.ok && !VFm.encryptedOf(op.bytes)) };
        if (op.bytes) op.bytes.fill(0); v3.close(); return out;
      };
      const replaceDuring = async (v3) => { await v3.filePut('keyfile:0f0f0f0f0f', ENC2, { filename: 'id_ed25519', keepWords: true }); };
      const rep = await roadOf(VE, replaceDuring);
      ok(rep.code === 'file_moved' && verdictOf(rep.isEnc2), 'r6082 (a): a REPLACE while the strip runs ⇒ file_moved, and the NEWER file is untouched (it still opens as the replaced one)', rep);
      const repR = await roadOf(engineCut('    if (expect && expect.fileId != null) {', '    if (false) {', 'the file expectation'), replaceDuring);
      ok(repR.code === 'ok' && !repR.isEnc2 && verdictOf(repR.plain), 'RED control: without the file expectation the decrypt overwrites the newer file with the older key, plain', repR);
      const lockDuring = async (v3) => { v3.lock('test'); await v3.unlock(PW); };
      const lk = await roadOf(VE, lockDuring);
      ok(gateOf(/vault_locked/.test(String(lk.code))) && verdictOf(lk.isEnc), 'r6082 (g): a LOCK (then an unlock) in the middle ⇒ the lock\'s refusal, nothing stored (the file still the encrypted one)', lk);
      const lkR = await roadOf(engineCut('    if (expect && expect.epoch != null && epoch !== expect.epoch) {', '    if (false) {', 'the epoch expectation'), lockDuring);
      ok(lkR.code === 'ok' && verdictOf(lkR.plain), 'RED control: without the unlock\'s expectation the strip stores across another unlock', lkR);
      // r6082 (e): typed words with a LINE BREAK are refused by name (ssh-keygen's own read stops at one: a true refusal, never a wrong-words answer)
      const lineBreak = async (E) => { const d5 = path.join(ROOT, `file-decrypt-nl-${++n3}`); fs.mkdirSync(d5, { recursive: true }); const v5 = E.create({ dataDir: d5, kdf: { N: 1024, r: 8, p: 1 }, log, idleTimer: false, register: false }); await v5.setup(PW); await v5.filePut('keyfile:0a1b2c3d4e', ENC, { filename: 'id_ed25519', prov: 'uploaded', label: 'NL key' }); let calls = 0; SKm.stripPassphrase = async (...x) => { calls++; return realStrip(...x); }; let r; try { r = await v5.fileDecrypt('keyfile:0a1b2c3d4e', PASS + '\nmore', { who: 'owner' }); } finally { SKm.stripPassphrase = realStrip; } v5.close(); return { code: r && (r.ok ? 'ok' : r.code), calls }; };
      const nl = await lineBreak(VE);
      ok(nl.code === 'passphrase_bad' && nl.calls === 0 && verdictOf(/line break/.test(VFm.WORDS.passphrase_bad)), 'r6082 (e): a passphrase with a LINE BREAK ⇒ passphrase_bad by name, before any child runs', nl);
      const nlR = await lineBreak(engineCut("|| /[\\0\\r\\n]/.test(passphrase))", "|| /[\\0]/.test(passphrase))", 'the line-break refusal'));
      ok(nlR.code !== 'passphrase_bad' && nlR.calls === 1, 'RED control: without it the strip runs on words the tool reads only up to the break', nlR);
      // (g) the roads of the strip itself, through vault-files' decrypt (its act's folder in the memory place, its codes and words)
      const dir4 = path.join(ROOT, 'file-decrypt-files'); fs.mkdirSync(dir4, { recursive: true });
      const VFSreal = require(path.join(REPO, 'src/server/vault-files.js'));
      const stripRoad = async (M, stub) => {
        const files = M.create({ dataDir: dir4, log });
        SKm.stripPassphrase = stub;
        let r = null;
        try { r = await files.decrypt(ENC, PASS); } finally { SKm.stripPassphrase = realStrip; }
        if (r && r.plain) r.plain.fill(0);
        return { code: r && (r.ok ? 'ok' : r.code), acts: actsLeft().length, words: (r && r.code && VFm.WORDS[r.code]) || '' };
      };
      const late = async (dir, kf) => { fs.writeFileSync(path.join(dir, 'left.tmp'), 'x'); throw Object.assign(new Error('Unlocking the key timed out'), { code: 'key-unlock-failed' }); };
      const bound = await stripRoad(VFSreal, late);
      ok(bound.code === 'decrypt_timeout' && bound.acts === 0, 'r6082 (g): THE BOUND\'s END ⇒ decrypt_timeout, and the act\'s folder is gone from the memory place', bound);
      const boundR = await stripRoad(filesCut('    finally { if (out) out.fill(0); await removeAct(dir); }', '    finally { if (out) out.fill(0); }', 'the act\'s removal'), late);
      ok(boundR.code === 'decrypt_timeout' && boundR.acts > 0, 'RED control: without the act\'s removal the folder stays in the memory place', boundR);
      for (const n of fs.readdirSync(shm)) if (n.startsWith('vs-vault-decrypt-')) for (const a of fs.readdirSync(path.join(shm, n))) fs.rmSync(path.join(shm, n, a), { recursive: true, force: true });
      const other = async (dir, kf) => { fs.writeFileSync(kf, PLAIN_OTHER); };
      const judge = await stripRoad(VFSreal, other);
      ok(judge.code === 'decrypt_failed' && judge.acts === 0, 'r6082 (g): the JUDGE refuses a strip that wrote ANOTHER key (another public half) ⇒ decrypt_failed, nothing handed on', judge);
      const judgeR = await stripRoad(filesCut('      if (!back || back.publicBlob !== pub.publicBlob || VF.encryptedOf(out)) {', '      if (!back || VF.encryptedOf(out)) {', 'the public half\'s judge'), other);
      ok(judgeR.code === 'ok', 'RED control: without the public half\'s judge another key would be stored under this entry', judgeR);
      const noTool = async () => { throw new SKm.KeyError('key-no-ssh-keygen', 'ssh-keygen is not available on this server'); };
      const nt = await stripRoad(VFSreal, noTool);
      ok(nt.code === 'decrypt_no_tool' && gateOf(/openssh-client/.test(nt.words)) && nt.acts === 0, 'r6082 (g): NO ssh-keygen ⇒ decrypt_no_tool, its words name what to install (the openssh-client package)', nt);
      const ntR = await stripRoad(filesCut("c === 'key-no-ssh-keygen' ? 'decrypt_no_tool' : ", '', 'the no-tool word'), noTool);
      ok(ntR.code === 'decrypt_failed' && !/openssh-client/.test(ntR.words), 'RED control: without its own code the missing tool reads «could not be decrypted» — nothing to install said', ntR);
      const noExec = async () => { throw new SKm.KeyError('key-unlock-unavailable', 'Could not run the passphrase helper on this server'); };
      const ne = await stripRoad(VFSreal, noExec);
      ok(ne.code === 'decrypt_helper_blocked' && gateOf(/ssh-keygen -p -N/.test(ne.words)) && ne.acts === 0, 'r6082 (g): a place that may NOT RUN the helper (noexec) ⇒ decrypt_helper_blocked, with the recipe', ne);
      const neR = await stripRoad(filesCut("c === 'key-unlock-unavailable' ? 'decrypt_helper_blocked' : ", '', 'the noexec word'), noExec);
      ok(neR.code === 'decrypt_failed', 'RED control: without its own code the noexec place reads «could not be decrypted» — no recipe', neR);
      // (g) a RUNTIME FOLDER ON A DISK is no memory place: refused by name before anything is made there
      const diskRoot = REPO, diskType = fs.statfsSync(diskRoot).type;
      if (diskType === 0x01021994 || diskType === 0x858458f6) console.log('  ⊘ SKIP T the disk-folder leg: this checkout itself is on a memory file system');
      else {
        const dp = await VFSreal.create({ dataDir: dir4, log }).decryptPlace({ root: diskRoot });
        ok(!dp.ok && dp.code === 'decrypt_no_memory_place' && verdictOf(/not a memory file system/.test(String(dp.why || ''))), 'r6082 (g): a runtime folder ON A DISK ⇒ decrypt_no_memory_place, «not a memory file system»', dp);
        const dpR = await filesCut('    if (!MEM_MAGIC.has(Number(st.type))) return', '    if (false) return', 'the memory place\'s judge').create({ dataDir: dir4, log }).decryptPlace({ root: diskRoot });
        ok(dpR.ok === true, 'RED control: without the memory judge a disk folder would hold the plain copy', dpR);
      }
    } finally {
      if (envKeep === undefined) delete process.env.XDG_RUNTIME_DIR; else process.env.XDG_RUNTIME_DIR = envKeep;
      fs.rmSync(shm, { recursive: true, force: true });
    }
  }
}

// ── T2  B-0830 U3a (b), 主开发 r6120: THE PRESS CARRIES THE LIST IT SHOWED, THE FORGET COMES AFTER A STORE THAT LANDED — the contents
//      door with the store's answer stood in (every other call reaches the real engine), so these legs and their reds run on every
//      machine (T's real decrypt needs ssh-keygen and a memory place)
console.log('T2 B-0830 U3a (b), 主开发 r6120: the standing list read fresh at the press, the forget after a store that landed — each with its red');
{
  const d = path.join(ROOT, 'file-holders'); fs.mkdirSync(d, { recursive: true });
  const v = VE.create({ dataDir: d, kdf: { N: 1024, r: 8, p: 1 }, log, idleTimer: false, register: false });
  await v.setup(PW); await v.filesSettled();
  ok(verdictOf((await v.filePut('keyfile:0c0c0c0c0c', Buffer.from('a stand-in file of the owner\n'.repeat(4)), { filename: 'k', prov: 'uploaded', label: 'Stand-in' })).ok), 'T2 the owner\'s file is sealed');
  const VCm = require(path.join(REPO, 'src/server/vault-contents.js')), CSRC = fs.readFileSync(path.join(REPO, 'src/server/vault-contents.js'), 'utf8');
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const MCh = mutantCopies('vault-contents-u3ab-holders', REPO);
  const copy = (from, to, tag) => MCh.load('src/server/vault-contents.js', anchored(CSRC, from, to, `test-vault-contents T2 ${tag}`), tag);
  const TO = [{ kind: 'conversation', key: 'cid-a', principal: 'conversation:cid-a', name: 'Deploy helper' }, { kind: 'conversation', key: 'cid-old', principal: 'conversation:cid-old', name: 'Old one', expired: true }, { kind: 'everyone', key: '', principal: 'everyone:', paused: true }];
  const OPS = { kind: 'group', key: 'g-ops', principal: 'group:g-ops', name: 'Ops crew' };
  const scene = async (M, { answer = { ok: true, entry: 'keyfile:0c0c0c0c0c' }, change = false, sig } = {}) => {
    let to = TO.slice();
    const stores = [], forgot = [];
    const vault = new Proxy(v, { get: (t, k) => (k === 'fileDecrypt' ? async (name) => { stores.push(name); return answer; } : Reflect.get(t, k)) });
    const c = M.create({ vault, sources: { secrets: () => VCm.secretSource({ vault: v }) }, runFacts: (row) => (row.entry === 'keyfile:0c0c0c0c0c' ? { can: true, open: true, use: { to } } : null), forgetApprovals: (id) => { forgot.push(id); return { ok: true, dropped: 3 }; } });
    const win = await c.startReveal('owner', PW);
    const h0 = c.holdersOf('0c0c0c0c0c');
    if (change) to = [...TO, OPS];   // a member added in another window between the dialog's open and its press
    const r = await c.decryptFile('owner', win.page, { id: '0c0c0c0c0c', passphrase: 'typed words', sig: sig !== undefined ? sig : h0.sig });
    return { names: (h0.standing || []).map((m) => m.name || m.kind), open: h0.open, code: r.ok ? 'ok' : r.code, ended: r.ended, newNames: (r.standing || []).map((m) => m.name || m.kind), newSig: r.sig || null, sig0: h0.sig, stores: stores.length, forgot };
  };
  const landed = await scene(VCm);
  ok(landed.names.join() === 'Deploy helper' && landed.open === true && landed.code === 'ok' && landed.stores === 1 && landed.forgot.join() === 'secrets:keyfile:0c0c0c0c0c#file' && landed.ended === 3,
    'r6120: the standing holders are the LIVE members (an expired and a paused one are not), the run switch said; a store that LANDED ⇒ the run door\'s forget asked once for this entry, its count answered', landed);
  const failed = await scene(VCm, { answer: { ok: false, code: 'file_moved' } });
  ok(failed.code === 'file_moved' && failed.stores === 1 && failed.forgot.length === 0, 'r6120: a store that FAILED forgets nothing', failed);
  const changed = await scene(VCm, { change: true });
  ok(changed.code === 'holders_changed' && changed.stores === 0 && changed.forgot.length === 0 && changed.newNames.join() === 'Deploy helper,Ops crew' && gateOf(changed.newSig) && changed.newSig !== changed.sig0,
    'r6120: the standing list CHANGED between the dialog\'s open and its press ⇒ holders_changed: NOTHING stored, nothing forgotten, the new list answered for the dialog to draw', changed);
  const noSig = await scene(VCm, { sig: null });
  ok(noSig.code === 'holders_changed' && noSig.stores === 0, 'r6120: a press that carries no list is answered the list (never stored blind)', noSig);
  const r1 = await scene(copy("    if (typeof sig !== 'string' || sig !== h.sig) return { ok: false, code: 'holders_changed',", "    if (false) return { ok: false, code: 'holders_changed',", 'the press without its fresh read'), { change: true });
  ok(r1.code === 'ok' && r1.stores === 1, 'red control: a press without its fresh read stores over a list the person never saw', r1);
  const r2 = await scene(copy("    if (typeof forgetApprovals === 'function') { try {", '    if (false) { try {', 'the decrypt without its forget'));
  ok(r2.code === 'ok' && r2.forgot.length === 0, 'red control: the decrypt without its forget leaves every approval held in memory standing', r2);
  const r3 = await scene(copy('    if (!r || !r.ok) return r;\n    let ended = 0;', '    let ended = 0;', 'the forget before the store\'s answer'), { answer: { ok: false, code: 'file_moved' } });
  ok(r3.forgot.length === 1, 'red control: a forget asked whatever the store answered ends approvals for a key that was never stored', r3);
  const r4 = await scene(copy('filter((m) => m && !m.expired && !m.paused)', 'filter((m) => m)', 'every member counted'));
  ok(r4.names.length === 3, 'red control: a list that counts the expired and the paused members names three — the leg above refuses it', r4);
  v.close();
}

console.warn = warn0;
endAndRemove(ROOT);
console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
