#!/usr/bin/env node
// THE USER NAME (row B-0b6d — the owner 2026-12-01: «用户名作为一个独立的类型，永远不算作“接触原文需要打码”» and «用户名允许直接读»;
// 主开发 r7237): a plain vault entry whose box KIND is «user-name» — ONE row of src/vault-kinds.js — is never masked, at each value
// set's own source, and has no 8-byte floor (the floor is masking's). Nothing judges a value by its looks: a plain secret whose value
// is «deployer» is masked exactly as before until the PERSON turns it.
//   ① THE TABLE: maskedOf is false for the user-name kind alone; the box kind picks the row (the discriminator)
//   ② THE BELT (a real engine): a user name «deployer» ⇒ «deployer@example.test» drawn whole; the same value stored as a password ⇒
//      masked; the person's turn redraws at once (the masks cache dropped at that write). RED: the release's belt (the kind skip cut)
//   ③ THE RUN DOOR (a real engine, the real door, a real child): a user name «admin» (5 bytes) is handed, not refused, and stays whole
//      in the output beside a masked password. RED: the release's floor (the verdict's `kept` cut ⇒ refused); RED: the masker's list
//      with the user name in it ⇒ masked
//   ④ THE JOB ROAD: the plan's `kept` for a user name only; the start's spec carries it; the frame has no floor for it; a turn back
//      between the plan and the frame starts nothing (entry_kind_changed). THE REAL WRAPPER, both ways: a new wrapper + the new spec ⇒
//      the user name whole, the password masked; a new wrapper + an older hub's spec (no flag) ⇒ masked; an older wrapper (its one line
//      reverted) + the new spec ⇒ masked. RED: the door's `kept` cut ⇒ the release's floor refuses «admin»
//   ⑤ THE BROWSER: its frames' scrub (src/browser-login.js scrubSecretsOf) reads a web login's passwords only — no plain entry, no name
//   ⑥ THE TURN (the person's route): password → user name → secret: the value, the name and the run switch stay; the listing shows the
//      name only while it is one; ONE audit line each, kinds only; a bearer refused; an entry of another family refused by name.
//      RED: a turn that moves the entry's name ⇒ its reference reads nothing
//   ⑦ THE REQUEST: --kind user-name (username, user) files a card that asks for a user name and says it is shown; its receipt says
//      `list` shows it; an unknown kind's refusal names it; the card's box is a shown field. RED: the alias table without it
//   ⑧ THE ADD DOOR and THE READ DOOR: the person's add (2 bytes — no floor) lands as a user name on its own rail line, shown in its row;
//      a conversation it is open to reads it in `vibespace-vault list`
// Run: node scripts/test-vault-user-name.mjs
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, landedFile, landingWriter } from './scratch.mjs';
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const express = require(path.join(REPO, 'node_modules/express'));
const { Auth } = require(path.join(REPO, 'src/auth.js'));
const VE = require(path.join(REPO, 'src/server/vault-engine.js'));
const VC = require(path.join(REPO, 'src/server/vault-contents.js'));
const RUN = require(path.join(REPO, 'src/server/vault-run-door.js'));
const JD = require(path.join(REPO, 'src/server/vault-job-door.js'));
const IS = require(path.join(REPO, 'src/server/integration-store.js'));
const ROUTES = require(path.join(REPO, 'src/routes/vault.js'));
const P = require(path.join(REPO, 'src/vault-paste.js'));
const VK = require(path.join(REPO, 'src/vault-kinds.js'));
const VI = require(path.join(REPO, 'src/vault-inventory.js'));
const VR = require(path.join(REPO, 'src/vault-run.js'));
const VJ = require(path.join(REPO, 'src/vault-job.js'));
const GM = require(path.join(REPO, 'src/grant-model.js'));
const BL = require(path.join(REPO, 'src/browser-login.js'));
const BELT = require(path.join(REPO, 'src/agent-output-belt.js'));
const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
const Module = require('module');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string' || !n) throw new TypeError('ok(condition, name): the name is a non-empty string — a swapped leg is a crash, never a green'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1500) : '')); } };
const ROOT = scratch('vault-user-name');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const PW = 'second password for the user-name suite';
const hex = (n) => crypto.randomBytes(n).toString('hex');
const PASSWORD = ['un', 'suite', 'password', hex(6)].join('-');   // a plain secret's value (≥ 8 bytes — masked as ever)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** A source with ONE anchor swapped, compiled in memory as that file (its own requires resolve beside it) — never written to src/. */
const cutOf = (rel, from, to) => { const s = fs.readFileSync(path.join(REPO, rel), 'utf8'); const n = s.split(from).length - 1; if (n !== 1) throw new Error(`the mutant's anchor ×${n} in ${rel}: ${from.slice(0, 70)}`); return s.replace(from, to); };
const loadAs = (rel, src) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(src, abs); return m.exports; };
const idOf = (entry) => VR.refFor('secrets', entry, 'secret').id;   // the row's id (`secrets:<entry>#secret`)
const refOf = (entry) => VR.refFor('secrets', entry, 'secret').ref;   // the reference an agent writes (vault://…)

let wn = 0;
async function world({ runMod = RUN, engineMod = VE, routesMod = ROUTES, jobs = null, revealBad = null } = {}) {
  const root = path.join(ROOT, 'w' + (++wn)), dataDir = path.join(root, 'data'), work = path.join(root, 'work'), runRoot = path.join(root, 'run');   // a run's folder is never in the data dir (the run door's fence)
  for (const d of [dataDir, work, runRoot]) fs.mkdirSync(d, { recursive: true });
  const auth = new Auth(dataDir, {}); auth.setPassword('signin-un-' + wn);
  const vault = engineMod.create({ dataDir, kdf: { N: 1024, r: 8, p: 1 }, log: { log() {}, warn() {}, error() {} }, idleTimer: false, register: false });
  await vault.setup(PW);
  const userTodos = new UserTodoManager({ dataDir, expirySweepMs: 0 });
  const integrations = IS.create({ dataDir, broadcast: () => {}, log: { log() {}, warn() {}, error() {} } });
  const sources = { secrets: () => VC.secretSource({ vault }), integrations: () => ({ vaultRows: () => integrations.vaultRows(), vaultReveal: (e, f) => integrations.vaultReveal(e, f) }) };
  if (revealBad) { const real = sources.secrets; sources.secrets = () => { const s0 = real(); return { ...s0, vaultRows: () => s0.vaultRows(), vaultReveal: (e, f) => { if (e === revealBad) throw new Error('key-malformed'); return s0.vaultReveal(e, f); } }; }; }   // one entry whose value cannot be read (a damaged box)
  const grantsStore = require(path.join(REPO, 'src/server/grants-store.js')).create({ dataDir });
  const useGrants = require(path.join(REPO, 'src/server/vault-use-grants.js')).create({ grants: () => grantsStore, vault, dataDir, log: () => {} });
  const mkRun = (mod) => mod.create({ dataDir, writer: landingWriter(), vault, sources, userTodos, log: () => {}, liveOf: () => true, runRoot: () => runRoot, useGrants, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }) });
  const vaultRun = mkRun(runMod);
  const paste = require(path.join(REPO, 'src/server/vault-paste-door.js')).create({ vault, integrations, userTodos, deliver: { stashFor: () => ({ stored: true }) }, vaultRun, log: () => {} });
  const TA = 'vsst_' + hex(16);
  const activeSessions = new Map([['w-un', { agentToken: TA, claudeSessionId: 'cid-un-1', backend: 'claude', _webuiId: 'w-un', name: 'User-name asker' }]]);
  const app = express();
  app.use(auth.middleware()); auth.registerRoutes(app); app.use(express.json());
  // `jobs`: a stand-in jobs engine (its jobs + the take-back's stop, recorded) under the REAL job door — the turn back's road
  const jobAsks = jobs ? JD.create({ vault, grants: () => ({ rowsFor: () => [] }), userTodos, nameOf: () => 'Chat A' }) : null;
  if (jobAsks) jobAsks.bindJobs(jobs);
  routesMod.registerVaultRoutes(app, { vault, activeSessions, getJobs: () => ({ jobByToken: () => null }), contents: VC.create({ vault, sources }), run: vaultRun, paste, jobAsks, log: () => {} });
  const srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const PORT = srv.address().port, OWN = `http://127.0.0.1:${PORT}`;
  const PAGE = { cookie: `vs_token=${auth.issueToken('owner')}`, 'sec-fetch-site': 'same-origin', origin: OWN };
  const hit = (p, { method = 'POST', headers = PAGE, body } = {}) => new Promise((resolve, reject) => {
    const b = method === 'GET' ? null : JSON.stringify(body || {}), h = { ...headers };
    if (b !== null) { h['content-type'] = 'application/json'; h['content-length'] = Buffer.byteLength(b); }
    const r = http.request({ host: '127.0.0.1', port: PORT, path: p, method, headers: h }, (x) => { let d = ''; x.on('data', (c) => { d += c; }); x.on('end', () => { let j = null; try { j = JSON.parse(d); } catch { } resolve({ status: x.statusCode, json: j, body: d }); }); });
    r.on('error', reject); r.end(b === null ? undefined : b);
  });
  const agent = (p, body, method = 'POST') => hit(p, { method, headers: { authorization: 'Bearer ' + TA }, body });
  const cli = (args) => new Promise((resolve) => execFile(process.execPath, [path.join(REPO, 'data/bin/vibespace-vault'), ...args], { env: { PATH: process.env.PATH, HOME: ROOT, VIBESPACE_API: OWN, VIBESPACE_SESSION_TOKEN: TA }, timeout: 20000 }, (e, out, err) => resolve(String(out || '') + String(err || ''))));
  const put = (entry, value, kind, label = entry) => vault.secretPut(entry, value, { prov: 'owner', label, kind });
  const caller = { conversationId: 'cid-un-1', sessionKey: 'claude:cid-un-1', name: 'User-name asker', cwd: work };
  const cards = () => (userTodos.snapshot().open || []).filter((i) => i.action && i.action.type === 'vault-run-ask');
  /** a run whose card (one comes: a plain entry is not the conversation's own) is answered once → the door's answer */
  const runOnce = async (door, args) => {
    let settled = false; const p = door.run({ caller, args, cwd: work }).then((r) => { settled = true; return r; });
    const t = Date.now(); let card = null;
    while (!settled && Date.now() - t < 5000) { const c = cards(); if (c.length) { card = c[c.length - 1]; break; } await sleep(5); }
    if (card) door.answer(card.action.askId, { answer: 'once' });
    return p;
  };
  const end = async () => { await new Promise((r) => srv.close(r)); try { userTodos.stop(); } catch { } try { vault.close(); } catch { } };
  return { dataDir, work, vault, userTodos, vaultRun, mkRun, paste, TA, hit, agent, cli, put, caller, runOnce, end, PAGE, useGrants, jobAsks };
}
const auditOf = (dataDir) => { try { return fs.readFileSync(landedFile(path.join(dataDir, VE.AUDIT_FILE || 'vault-audit.jsonl')), 'utf8'); } catch { return ''; } };
const formsHit = (text, value) => VR.formsOf(value).filter((f) => String(text).includes(f.text)).map((f) => f.form);

console.log('① THE TABLE — a user name is a kind of its own, never masked');
{
  const un = VK.FAMILIES.find((f) => f.id === 'user-name');
  ok(!!un && un.boxKind === VK.USER_NAME_KIND && un.masked === false && un.category === 'user-names' && VK.CATEGORY_IDS.includes('user-names'), 'ONE row (id user-name, its own rail line «User names»), masked: false', un && { id: un.id, cat: un.category });
  ok(VK.maskedOf('user-name') === false && ['secret', 'password', 'api-key', 'login', 'totp', null, undefined, ''].every((k) => VK.maskedOf(k) === true), 'maskedOf(kind): false for the user-name kind alone — every other kind (and none) is masked');
  ok(VK.familyOf('secrets', 'secret:0b6d000001', 'user-name').id === 'user-name' && VK.familyOf('secrets', 'secret:0b6d000001', 'password').id === 'free-secret' && VK.familyOf('secrets', 'secret:0b6d000001').id === 'free-secret', 'THE DISCRIMINATOR: the same plain entry is a user name by its box kind only');
  ok(VI.purposeOf({ store: 'secrets', entry: 'secret:0b6d000001', kind: 'user-name' }) === 'user-names' && VI.purposeOf({ store: 'secrets', entry: 'secret:0b6d000001', kind: 'password' }) !== 'user-names', 'the Vault window\'s rail: a user name on «User names», a password where it was');
}

console.log('② THE BELT — what agents write, drawn whole around a user name');
{
  const w = await world();
  const UN = 'secret:0b6d0000b1', PWE = 'secret:0b6d0000b2', LONG = 'secret:0b6d0000b3';
  w.put(UN, 'deployer', 'user-name'); w.put(LONG, PASSWORD, 'password');
  const TEXT = `write to deployer@example.test with ${PASSWORD}`;
  const draw = (belt = BELT) => { const f = belt.compiledFor(w.vault, VR); return f && f.size ? VR.maskText(TEXT, f) : TEXT; };
  const d1 = draw();
  ok(d1.includes('deployer@example.test') && !d1.includes(PASSWORD) && BELT.maskableSecrets(w.vault).every((x) => x.label !== UN), 'a USER NAME «deployer» ⇒ «write to deployer@example.test» drawn whole (it never enters the belt\'s set) — the password beside it masked', d1);
  w.put(PWE, 'deployer', 'password');
  const d2 = draw();
  ok(!d2.includes('deployer@example.test') && d2.includes('@example.test'), 'the SAME value stored as a PASSWORD ⇒ masked exactly as before (nothing judges a value by its looks)', d2);
  w.vault.secretDrop(PWE);
  const back = w.vault.editEntryKind(UN, 'secret', { by: 'suite' }), d3 = draw();
  const fwd = w.vault.editEntryKind(UN, 'user-name', { by: 'suite' }), d4 = draw();
  ok(back.ok && !d3.includes('deployer@example.test') && fwd.ok && d4.includes('deployer@example.test'), 'the person\'s TURN redraws at once, both ways (the masks cache drops at that record write): a secret ⇒ masked, a user name again ⇒ whole', { d3, d4 });
  const old = loadAs('src/agent-output-belt.js', cutOf('src/agent-output-belt.js', 'if (!VK.maskedOf(row.kind)) continue;', ''));
  w.vault.secretDrop(LONG);
  const d5 = VR.maskText(TEXT, VR.compileForms(old.maskableSecrets(w.vault)));
  ok(!d5.includes('deployer@example.test'), 'RED (the release\'s belt — the kind skip cut): the user name is masked again in what agents write (the reported harm)', d5);
  await w.end();
}

console.log('③ THE RUN DOOR — a user name handed as it is, no floor, never masked');
{
  const w = await world();
  const U1 = 'secret:0b6d0000c1', U2 = 'secret:0b6d0000c2', S1 = 'secret:0b6d0000c3';
  w.put(U1, 'admin', 'user-name'); w.put(U2, 'deployer', 'user-name'); w.put(S1, PASSWORD, 'password');
  for (const e of [U1, U2, S1]) w.vaultRun.setRunnable({ id: idOf(e), on: true, reauthed: true });
  const PRINT = 'console.log("u1=" + process.env.U1 + " u2=" + process.env.U2 + " p=" + process.env.P)';
  const args = (...envs) => [...envs.flatMap(([n, e]) => ['--env', `${n}=${refOf(e)}`]), '--', process.execPath, '-e', PRINT];
  const r = await w.runOnce(w.vaultRun, args(['U1', U1], ['U2', U2], ['P', S1]));
  const out = String((r && r.stdout) || '');
  ok(r && r.ok && out.includes('u1=admin u2=deployer') && !out.includes(PASSWORD) && formsHit(out, PASSWORD).length === 0, 'a run with a user name «admin» (5 bytes — no floor) and «deployer»: both handed and left WHOLE in its output; the password in the same run masked in every form', { ok: r && r.ok, code: r && r.code, out });
  const kept0 = loadAs('src/server/vault-run-door.js', cutOf('src/server/vault-run-door.js', '...(row && !VK.maskedOf(row.kind) ? { kept: true } : {}), ', ''));
  const r0 = await w.runOnce(w.mkRun(kept0), args(['U1', U1], ['U2', U2], ['P', S1]));
  ok(r0 && !r0.ok && r0.code === 'entry_too_short_to_mask', 'RED (the release\'s floor — the verdict\'s `kept` cut): «admin» is refused entry_too_short_to_mask', r0 && { ok: r0.ok, code: r0.code });
  const list0 = loadAs('src/server/vault-run-door.js', cutOf('src/server/vault-run-door.js', 'const secrets = spec.refs.filter((r) => !kept.has(r.ref)).map(', 'const secrets = spec.refs.map('));
  const r1 = await w.runOnce(w.mkRun(list0), args(['U2', U2], ['P', S1]));
  const out1 = String((r1 && r1.stdout) || '');
  ok(r1 && r1.ok && !out1.includes('u2=deployer') && out1.includes('u2=['), 'RED (the masker\'s list with the user name in it): «deployer» is masked in the output — the leg above sees the difference', { ok: r1 && r1.ok, code: r1 && r1.code, out: out1 });
  await w.end();
}

console.log('④ THE JOB ROAD — the plan\'s flag, the start\'s spec, the frame, the real wrapper both ways');
const WRAP = fs.readFileSync(path.join(REPO, 'data/bin/job-wrapper.js'), 'utf8');
const WPROTO = Number((/const WRAPPER_PROTO = (\d+)/.exec(fs.readFileSync(path.join(REPO, 'src/jobs.js'), 'utf8')) || [])[1]);
const WRAP_OLD = (() => { const n = WRAP.split('.filter((_, i) => VPLAN[i].kept !== true)').length - 1; return n === 1 ? WRAP.replace('.filter((_, i) => VPLAN[i].kept !== true)', '') : null; })();
let wrapN = 0;
/** THE REAL WRAPPER, started as the hub starts it (a spec file in its ctl dir, --proto, the values' frame on its fd 3) → its log */
async function wrapRun({ wrap = WRAP, spec, frame }) {
  const root = path.join(ROOT, 'wrap' + (++wrapN)), bin = path.join(root, 'data', 'bin'), ctl = path.join(root, 'ctl');
  fs.mkdirSync(bin, { recursive: true }); fs.mkdirSync(ctl);
  fs.symlinkSync(path.join(REPO, 'src'), path.join(root, 'src'));
  fs.writeFileSync(path.join(bin, 'job-wrapper.js'), wrap);
  const specPath = path.join(ctl, 'spec.json'); fs.writeFileSync(specPath, JSON.stringify(spec), { mode: 0o600 });
  const c = spawn(process.execPath, [path.join(bin, 'job-wrapper.js'), ctl, specPath, `--proto=${WPROTO}`], { stdio: ['ignore', 'ignore', 'pipe', 'pipe'] });
  let err = ''; c.stderr.on('data', (b) => { err += b; });
  let ack = Buffer.alloc(0); c.stdio[3].on('data', (b) => { ack = Buffer.concat([ack, b]); }); c.stdio[3].on('error', () => { });
  c.stdio[3].end(frame);
  const kill = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } }, 20000);
  const code = await new Promise((res) => c.on('close', res)); clearTimeout(kill);
  let log = ''; try { log = fs.readFileSync(path.join(ctl, 'current.log'), 'utf8'); } catch { }
  return { code, err, log, ack: ack.length };
}
{
  const w = await world();
  const U = 'secret:0b6d0000d1', S = 'secret:0b6d0000d2', T = 'secret:0b6d0000d3', X = 'secret:0b6d0000d4';
  w.put(U, 'admin', 'user-name'); w.put(S, PASSWORD, 'password'); w.put(T, 'deployer', 'user-name'); w.put(X, 'short', 'password');
  const JOB_ID = 'jb-0b6d0001';
  const job = (refs) => ({ id: JOB_ID, kind: 'task', owner: { conversation: { id: 'conv-a' }, sessionId: 'w-a', createdBy: 'agent' }, vault: refs.map(([name, e]) => ({ name, ref: refOf(e) })) });
  const rows = (id) => [GM.validateWrite('vault-job', id, { to: [{ kind: 'conversation', key: 'conv-a', jobs: [JOB_ID] }] }).row];
  const mkDoor = (mod = JD) => mod.create({ vault: w.vault, grants: () => ({ rowsFor: (door, id) => rows(id) }), userTodos: w.userTodos, nameOf: () => 'Chat A' });
  const door = mkDoor();
  const v = door.gate(job([['UN', U], ['PW', S]]));
  const spec = v.go ? VJ.specOf(v.plan) : null, plan = spec ? VJ.planOfSpec(JSON.parse(JSON.stringify(spec))) : null;
  ok(v.go && v.plan[0].kept === true && !('kept' in v.plan[1]) && spec[0].kept === true && !('kept' in spec[1]) && plan && plan[0].kept === true && !('kept' in plan[1]), 'the plan flags the USER NAME only (its kind, read where the door reads its entries); the start\'s spec carries the flag; the wrapper\'s read of the spec keeps it', { v, spec });
  const p = door.payload(v);
  const got = p.ok ? VJ.decodeFrame(p.frame, plan) : null;
  ok(p.ok && got && got.ok && got.values[0].toString() === 'admin', 'the frame hands «admin» (5 bytes) — no floor for a user name', p.ok ? null : p);
  const vx = door.gate(job([['PW', X]])), px = vx.go ? door.payload(vx) : vx;
  ok(!px.ok && px.code === 'entry_too_short_to_mask', 'a 5-byte PASSWORD is refused as before (the floor stands for every other kind)', px);
  w.vault.editEntryKind(U, 'secret', { by: 'suite' });
  const pk = door.payload(v);
  w.vault.editEntryKind(U, 'user-name', { by: 'suite' });
  ok(!pk.ok && pk.code === 'entry_kind_changed' && /vault/.test(VJ.WORDS.entry_kind_changed), 'a turn BACK to a secret between the plan (its spec already says «kept») and the frame starts NOTHING — entry_kind_changed, said with the vault', pk);
  const vs = door.gate(job([['PW', S]]));
  w.vault.editEntryKind(S, 'user-name', { by: 'suite' });
  const ps = vs.go ? door.payload(vs) : vs;
  w.vault.editEntryKind(S, 'password', { by: 'suite' });
  ok(vs.go && !('kept' in vs.plan[0]) && !ps.ok && ps.code === 'entry_kind_changed', '…and the other way: a plan that MASKS a value (its spec says so) whose entry became a user name since starts nothing either', ps);
  const old = mkDoor(loadAs('src/server/vault-job-door.js', cutOf('src/server/vault-job-door.js', '...(VK.maskedOf(s.kind) ? {} : { kept: true })', '')));
  const vo = old.gate(job([['UN', U], ['PW', S]])), po = vo.go ? old.payload(vo) : vo;
  ok(!po.ok && po.code === 'entry_too_short_to_mask', 'RED (the door\'s `kept` cut — the release): «admin» is refused at the frame', po);
  // THE REAL WRAPPER — «deployer» (8 bytes: an older side masks it, as today) and the password, every start its own spec + frame
  const vw = door.gate(job([['UN', T], ['PW', S]]));
  const PROG = 'const fs = require("fs"); const u = fs.readFileSync(+process.env.UN_FD, "utf8"), p = fs.readFileSync(+process.env.PW_FD, "utf8"); console.log("u=" + u + " p=" + p);';
  const specOf = (vault) => ({ argv: [process.execPath, '-e', PROG], cwd: w.work, env: { ...VJ.envOf(vw.plan), PATH: process.env.PATH }, logCapBytes: 1024 * 1024, kind: 'task', vault });
  const frameOf = () => { const q = door.payload(vw); return q.ok ? q.frame : Buffer.alloc(0); };
  const NEW = VJ.specOf(vw.plan), OLD = NEW.map(({ kept, ...x }) => x);
  const a = await wrapRun({ spec: specOf(NEW), frame: frameOf() });
  ok(vw.go && a.ack === 1 && a.log.includes('u=deployer') && !a.log.includes(PASSWORD) && formsHit(a.log, PASSWORD).length === 0, 'a NEW wrapper + the new spec: the user name WHOLE in the job\'s log, the password masked (the one flag read before its masker)', { ack: a.ack, log: a.log.slice(-400), err: a.err.slice(-300) });
  const b = await wrapRun({ spec: specOf(OLD), frame: frameOf() });
  ok(b.ack === 1 && !b.log.includes('deployer') && b.log.includes('u=[vault:') && !b.log.includes(PASSWORD), 'a NEW wrapper + an OLDER hub\'s spec (no flag): masked, as today', { log: b.log.slice(-400), err: b.err.slice(-300) });
  const c = WRAP_OLD ? await wrapRun({ wrap: WRAP_OLD, spec: specOf(NEW), frame: frameOf() }) : null;
  ok(!!c && c.ack === 1 && !c.log.includes('deployer') && c.log.includes('u=[vault:') && !c.log.includes(PASSWORD), 'an OLDER wrapper (its one line reverted) + the new spec (the flag read past): masked, as today', c ? { log: c.log.slice(-400), err: c.err.slice(-300) } : 'the wrapper\'s one line is not there to revert');
  await w.end();
}

console.log('⑤ THE BROWSER — its frames\' scrub never held a plain entry');
{
  const body = BL.scrubSecretsOf.toString();
  const got = BL.scrubSecretsOf({ v: 1, user: 'deployer-admin', current: { password: PASSWORD } });
  ok(got.length === 1 && got[0] === PASSWORD && !/secretNames|secret:|\.user\b/.test(body), 'scrubSecretsOf reads a web login\'s PASSWORDS only — never its user name, never a plain entry (no change: a user name never entered it)', got);
}

console.log('⑥ THE TURN — the person\'s one press, both ways');
{
  const STOPS = []; let HELD = null;
  const jobsOf = () => ({ jobs: new Map([['jb-0b6d00e1', { id: 'jb-0b6d00e1', state: 'up', vault: [{ name: 'U', ref: refOf('secret:0b6d0000e1') }] }], ['jb-0b6d00e2', { id: 'jb-0b6d00e2', state: 'waiting', vault: [{ name: 'U', ref: refOf('secret:0b6d0000e1') }] }], ['jb-0b6d00e3', { id: 'jb-0b6d00e3', state: 'up', vault: [{ name: 'U', ref: refOf('secret:0b6d0000e9') }] }]]),
    vaultRevoked: (id, words) => { STOPS.push([id, words]); return true; }, lockHeldWords: () => HELD });
  const w = await world({ jobs: jobsOf() });
  const E = 'secret:0b6d0000e1', VAL = ['deployer', 'ops', hex(3)].join('-');
  w.put(E, VAL, 'password', 'Deploy account');
  w.vaultRun.setRunnable({ id: idOf(E), on: true, reauthed: true });
  const rowOf = async () => { const r = await w.hit('/api/vault/contents', { method: 'GET' }); return ((r.json && r.json.rows) || []).find((x) => x.id === idOf(E)) || null; };
  const r0 = await rowOf();
  // the turn TOWARD a user name SHOWS the value and lets an agent read it — a widening: it asks THIS page's 验证是你 window (the reader round)
  const nw = await w.hit('/api/vault/entry-kind', { body: { entry: E, kind: 'user-name' } }), rn = await rowOf();
  ok(nw.status === 403 && nw.json.code === 'reveal_needs_password' && rn && rn.kind === 'password' && !('shown' in rn) && !nw.body.includes(VAL), 'the turn TOWARD a user name with no 验证是你 window ⇒ reveal_needs_password: nothing turned, nothing shown (the sign-in alone never reads a password)', { nw: nw.json, rn });
  const rv = await w.hit('/api/vault/reveal-session', { body: { password: PW } }), WIN = { ...w.PAGE, 'x-vault-page': String((rv.json && rv.json.page) || '') };
  const t1 = await w.hit('/api/vault/entry-kind', { headers: WIN, body: { entry: E, kind: 'user-name' } });
  const r1 = await rowOf(), g1 = w.vault.secretGet(E), on1 = w.vaultRun.setRunnable({ id: idOf(E), on: true, reauthed: true });   // its run switch: still ON (an ON of an ON says `already`)
  ok(r0 && r0.kind === 'password' && !('shown' in r0) && t1.status === 200 && t1.json.ok && t1.json.from === 'password' && t1.json.to === 'user-name' && r1 && r1.kind === 'user-name' && r1.shown === VAL && r1.id === r0.id && g1.ok && g1.value.toString() === VAL && on1.ok && on1.already === true && on1.open === true,
    'password → USER NAME (inside the window): the same entry (its id, its value, its run switch ON) — now its row SHOWS it', { r0, t1: t1.json, r1, on1 });
  const t2 = await w.hit('/api/vault/entry-kind', { body: { entry: E, kind: 'secret' } });
  const r2 = await rowOf(), on2 = w.vaultRun.setRunnable({ id: idOf(E), on: true, reauthed: true });
  ok(t2.status === 200 && t2.json.from === 'user-name' && t2.json.to === 'secret' && r2 && r2.kind === 'secret' && !('shown' in r2) && on2.ok && on2.already === true && !t2.body.includes(VAL), '…and back to a SECRET (a click — no window): hidden again in its row; nothing else moved', { t2: t2.json, r2, on2 });
  ok(!('jobsStopped' in t1.json) && t2.json.jobsStopped === 1 && STOPS.length === 1 && STOPS[0][0] === 'jb-0b6d00e1' && /turned its vault entry «Deploy account» back to a secret/.test(STOPS[0][1]),
    'the turn BACK stops the Background job RUNNING with it unmasked (its start\'s spec), through the take-back\'s road — its owner told once; a waiting job (it re-reads the kind at its start) and a job of another entry are left; the turn TO a user name stops nothing', { t1: t1.json.jobsStopped, t2: t2.json.jobsStopped, STOPS });
  const lines = auditOf(w.dataDir).split('\n').filter((l) => l.includes('"vault-entry-kind"')).map((l) => JSON.parse(l));
  ok(lines.length === 2 && lines.every((l) => l.entry === E && l.by && l.from && l.to) && formsHit(auditOf(w.dataDir), VAL).length === 0, 'ONE audit line a turn {entry, by, from, to} — kinds, never a value (in no form)', lines);
  // r7504 (5): a turn BACK while Background Work's lock is held — the stop is OWED and done at the lift (as a removed entry's)
  const t3 = await w.hit('/api/vault/entry-kind', { headers: WIN, body: { entry: E, kind: 'user-name' } });
  STOPS.length = 0; HELD = 'the jobs records are held';
  const t4 = await w.hit('/api/vault/entry-kind', { body: { entry: E, kind: 'secret' } });
  const heldStops = STOPS.length; HELD = null;
  const lifted = w.jobAsks.afterLift();
  ok(t3.json.ok && t4.json.ok && heldStops === 0 && lifted === 1 && STOPS.length === 1 && STOPS[0][0] === 'jb-0b6d00e1', 'a turn BACK while Background Work\'s lock is held stops nothing THEN — the stop is OWED, and the lift stops the running job (as a removed entry\'s)', { heldStops, lifted, STOPS });
  const asAgent = await w.agent('/api/vault/entry-kind', { entry: E, kind: 'user-name' });
  const other = await w.hit('/api/vault/entry-kind', { headers: WIN, body: { entry: 'host:dev1', kind: 'user-name' } });
  const bad = await w.hit('/api/vault/entry-kind', { body: { entry: E, kind: 'login' } });
  const kindNow = (w.vault.secretNames().find((x) => x.name === E) || {}).kind;
  ok((asAgent.status === 401 || (asAgent.status === 403 && asAgent.json.code === 'human_only')) && !/"ok":true/.test(asAgent.body) && kindNow === 'secret' && other.status === 409 && other.json.code === 'kind_not_here' && bad.status === 400 && bad.json.code === 'bad_kind', 'the turn is the PERSON\'s (a bearer is refused — at the sign-in gate, before the door — and nothing turns); another family\'s entry ⇒ kind_not_here; an unknown kind ⇒ bad_kind', { a: asAgent.json, o: other.json, b: bad.json });
  // 主开发 r7634 (2): the window the dialog's press opens at the hub ends once the turn has landed or failed — its own page secret, posted to
  // reveal-end right after the turn's answer, whatever it says (the page's own check, at the hub: test-vault-window-chrome ⑪)
  const VWS = fs.readFileSync(path.join(REPO, 'src/lib/vault-window.js'), 'utf8');
  const turnFn = VWS.slice(VWS.indexOf('  function askTurnToName(row) {'), VWS.indexOf('  function kindTurn(row) {'));
  ok(turnFn.length > 0 && /const r = await fetchJson\('\/api\/vault\/entry-kind', [^\n]*\n(?:\s*\/\/[^\n]*\n)*\s*fetchJson\('\/api\/vault\/reveal-end', \{ method: 'POST', headers: \{ 'Content-Type': 'application\/json' \}, body: JSON\.stringify\(\{ page: w\.page \}\) \}\);\n\s*go\._vwBusy = false;/.test(turnFn),
    'r7634 (2): the turn\'s dialog ENDS the window its press opened (reveal-end, its own page secret) right after the turn\'s answer — landed or failed, before either is read', turnFn.length);
  await w.end();
  STOPS.length = 0;
  const wr = await world({ jobs: jobsOf(), routesMod: loadAs('src/routes/vault.js', cutOf('src/routes/vault.js', 'try { stopped = jobAsks.kindMasked(', 'try { stopped = 0 && jobAsks.kindMasked(')) });
  wr.put(E, VAL, 'user-name', 'Deploy account');
  const tr = await wr.hit('/api/vault/entry-kind', { body: { entry: E, kind: 'secret' } });
  ok(tr.json && tr.json.ok && !tr.json.jobsStopped && STOPS.length === 0, 'RED (the route without its stop): the job keeps running with the value out of its masker — the leg above sees the stop', { tr: tr.json, STOPS });
  await wr.end();
  const moved = loadAs('src/server/vault-engine.js', cutOf('src/server/vault-engine.js', "    const nb = { ...box, kind };\n    try { const next = { ...record, entries: { ...record.entries, [name]: nb } };", "    const nb = { ...box, kind };\n    try { const next = { ...record, entries: Object.fromEntries(Object.entries({ ...record.entries, [name + '-moved']: nb }).filter(([k]) => k !== name)) };"));
  const wm = await world({ engineMod: moved });
  wm.put(E, VAL, 'password');
  const tm = wm.vault.editEntryKind(E, 'user-name', { by: 'suite' }), gm = wm.vault.secretGet(E);
  ok(tm.ok && !(gm.ok && gm.value), 'RED (a turn that moves the entry\'s name): its reference reads nothing — the leg above reads the same entry\'s value', { tm, gm: gm && gm.ok && !!gm.value });
  await wm.end();
}

console.log('⑦ THE REQUEST — an agent asks for a user name');
{
  const words = 'the screen-sharing user name', purpose = 'sign in to the screen share';
  const vs = ['user-name', 'username', 'user'].map((kind) => P.requestVerdict({ words, purpose, kind }));
  ok(vs.every((r) => r.ok && r.target.kind === 'entry' && r.target.entryKind === 'user-name'), '--kind user-name (and username, user) ⇒ a new entry of the user-name kind', vs.map((r) => r.code || r.target.entryKind));
  const card = P.cardOf({ who: 'Chat A', words, purpose, target: vs[0].target });
  const keys = card.i18n.detail.map((l) => l.key), where = card.i18n.detail.find((l) => /new vault entry/.test(l.key));
  ok(card.text.startsWith('Chat A asks you for a user name:') && card.i18n.text.key === '{who} asks you for a user name: {words}' && keys.some((k) => /A user name is shown, not hidden/.test(k)) && where && where.params.kind.key === 'User name', 'its card asks for a USER NAME, says it is shown, not hidden, and names the kind', { text: card.text, keys });
  const rc = P.receiptText({ outcome: 'stored', requestId: 'sr-0123456789ab', words, purpose, target: vs[0].target, ref: refOf('secret:0b6d0000f1'), grantHours: 8 });
  const rp = P.receiptText({ outcome: 'stored', requestId: 'sr-0123456789ab', words, purpose, target: { ...vs[0].target, entryKind: 'password' }, ref: refOf('secret:0b6d0000f2'), grantHours: 8 });
  ok(rc.includes('vibespace-vault list shows its value') && !rc.includes('You never see the value') && rp.includes('You never see the value'), 'its receipt tells the agent `list` shows the name (a password\'s still says it never sees the value)', rc);
  const bad = P.requestVerdict({ words, purpose, kind: 'nickname' });
  ok(!bad.ok && bad.code === 'bad_kind' && /user-name/.test(P.WORDS.bad_kind), 'an unknown kind\'s refusal names the user-name kind', bad);
  const box = fs.readFileSync(path.join(REPO, 'src/lib/vault-paste-box.js'), 'utf8'), pd = fs.readFileSync(path.join(REPO, 'src/server/vault-paste-door.js'), 'utf8');
  ok(/const isUserNameAsk = \(i\) => isSecretAsk\(i\) && i\.action\.kind === 'user-name';/.test(box) && /if \(shown\) \{ input\.type = 'text';/.test(box) && /kind: v\.target\.kind === 'entry' \? v\.target\.entryKind/.test(pd), 'the card\'s box is a SHOWN field for that kind (the item\'s action carries its entry kind)');
  // r7504 (7): THE SCENE's NAMED DEFENCE, pinned — the card tells the person to Refuse a password asked as a user name, in each language
  const said = card.i18n.detail.map((l) => l.key).find((k) => /A user name is shown, not hidden/.test(k)) || '';
  const dict = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const valOf = (f) => { const m = new RegExp(JSON.stringify(said).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ':\\s*("(?:[^"\\\\]|\\\\.)*")').exec(dict(f)); return m ? JSON.parse(m[1]) : ''; };
  ok(/If what it asks for is a password or a key, Refuse\.$/.test(said) && /拒绝/.test(valOf('src/lib/i18n-zh.js')) && /拒否/.test(valOf('src/lib/i18n-ja.js')), 'THE CARD\'s DEFENCE (pinned): «If what it asks for is a password or a key, Refuse» ends its sentence — and its Chinese and Japanese say Refuse too', { said, zh: valOf('src/lib/i18n-zh.js'), ja: valOf('src/lib/i18n-ja.js') });
  // 主开发 r7634 (1): ONE WORD for an agent on the vault's request cards in Chinese — every row they draw that names an agent says «agent»
  // (the plain card's last line, the web-login card's and the two-step code card's rows), never «助手» / «代理»
  const zhMap = (src) => { const m = new Map(); for (const x of src.matchAll(/^  ("(?:[^"\\]|\\.)*"):\s*("(?:[^"\\]|\\.)*")/gm)) { try { m.set(JSON.parse(x[1]), JSON.parse(x[2])); } catch { } } return m; };
  const ZH = zhMap(dict('src/lib/i18n-zh.js')), NOTE = 'Wrong name or kind? Refuse — the agent can ask again with the right one.';
  const keysOf = (src) => [...src.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g), ...src.matchAll(/\bi18nKey\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
  const CK = [...new Set([...keysOf(box), ...keysOf(dict('src/vault-paste.js'))])].filter((k) => /\bagents?\b/.test(k) && ZH.has(k));
  const otherWord = (m) => CK.filter((k) => /助手|代理/.test(m.get(k) || ''));
  const WORD = zhSays('the agent'), left = otherWord(ZH), noteZh = ZH.get(NOTE) || '';
  ok(CK.length >= 20 && CK.includes(NOTE) && left.length === 0 && noteZh.includes(`— ${WORD}`), `r7634 (1): ONE WORD for an agent on the vault's cards in Chinese — the ${CK.length} rows they draw that name an agent say «${WORD}» (the card's last line too), never «助手» / «代理»`, { left, noteZh });
  const was = otherWord(new Map([...ZH, [NOTE, noteZh.replace(WORD, '助手')]]));
  ok(was.length === 1 && was[0] === NOTE, 'RED (the last line as it was, «助手可以…»): the census finds it — the leg above reads every row', was);
  const si = box.slice(box.indexOf('export function secretInput('), box.indexOf('\n}\n', box.indexOf('export function secretInput(')));
  ok(/i\.autocomplete = 'off';/.test(si) && /notSignIn\(i\)/.test(si) && !/input\.autocomplete\s*=/.test(box.slice(box.indexOf('const shown = isUserNameAsk(item)'), box.indexOf('const shown = isUserNameAsk(item)') + 400)), 'r7504 (6): the SHOWN field is the vault\'s own field (secretInput): autocomplete off and the «not a sign-in» marks — the shown branch changes neither', si.slice(0, 300));
  const P0 = loadAs('src/vault-paste.js', cutOf('src/vault-paste.js', ", 'user-name': 'user-name', username: 'user-name', user: 'user-name' });", ' });'));
  const r0 = P0.requestVerdict({ words, purpose, kind: 'user-name' });
  ok(!r0.ok && r0.code === 'bad_kind', 'RED (the alias table without the kind — the release): --kind user-name is refused', r0);
}

console.log('⑧ THE ADD DOOR and THE READ DOOR — the read is never looser than the use (r7504 (4))');
{
  const w = await world();
  const scope = 'w-un', CALLER = { conversationId: 'cid-un-1', sessionKey: 'claude:cid-un-1', name: 'User-name asker', cwd: w.work, scope, conv: 'cid-un-1' };
  const a = await w.hit('/api/vault/secrets', { body: { label: 'Screen share user', kind: 'user-name', value: 'pi', note: 'the screen share' } });
  const rows = ((await w.hit('/api/vault/contents', { method: 'GET' })).json || {}).rows || [];
  const row = rows.find((x) => x.label === 'Screen share user');
  ok(a.status === 200 && a.json.ok && !!row && row.kind === 'user-name' && row.shown === 'pi' && VI.purposeOf(row) === 'user-names', 'the person\'s add of a user name «pi» (2 bytes — no floor): its own rail line, shown in its row', { a: a.json, row });
  const UN = row ? row.entry : null;
  const S = 'secret:0b6d0000a7'; w.put(S, PASSWORD, 'password', 'Plain password');
  const M = 'secret:0b6d0000a8'; w.put(M, 'member-name', 'user-name', 'Member user');
  const N = 'secret:0b6d0000a9'; w.put(N, 'nobody-name', 'user-name', 'Closed user');
  const listOf = async (door = null) => { if (door) { const r = door.runnableFor(CALLER); return { ents: (r && r.entries) || [], body: JSON.stringify(r) }; } const l = await w.agent('/api/agent/vault/runnable', undefined, 'GET'); return { ents: (l.json && l.json.entries) || [], body: l.body }; };
  const by = (ents, label) => ents.find((e) => e.label === label) || null;
  // the switch ALONE opens no read (a use there may still ask)
  for (const e of [UN, S]) w.vaultRun.setRunnable({ id: idOf(e), on: true, reauthed: true });
  const l0 = await listOf();
  ok(!!by(l0.ents, 'Screen share user') && !('value' in by(l0.ents, 'Screen share user')), 'the SWITCH ALONE (ON, no grant, no membership): the entry is listed, its value NOT answered — the read is never looser than the use', by(l0.ents, 'Screen share user'));
  // a GRANT opens it (the 8-hour grant a paste gives), the password beside it never
  const g1 = w.vaultRun.grantPasted({ scope, ref: refOf(UN) }), g2 = w.vaultRun.grantPasted({ scope, ref: refOf(S) });
  const l1 = await listOf(), out = await w.cli(['list']);
  const eu = by(l1.ents, 'Screen share user'), es = by(l1.ents, 'Plain password');
  ok(g1.ok !== false && g2.ok !== false && !!eu && eu.value === 'pi' && !!es && !('value' in es) && !l1.body.includes(PASSWORD) && out.includes('user name: pi') && !out.includes(PASSWORD), 'THE READ DOOR: a GRANTED user name is read in `vibespace-vault list` — never the password granted beside it', { eu, es, out: out.slice(0, 500) });
  // a STANDING MEMBER opens it (its entry ON); the same member with the entry OFF is PAUSED — no value; an entry nobody opened — no value
  const am = w.useGrants.addMember(idOf(M), { kind: 'conversation', key: 'cid-un-1', name: 'User-name asker' }, { hosts: ['example.test'] });
  w.vaultRun.setRunnable({ id: idOf(M), on: true, reauthed: true });
  const l2 = await listOf();
  ok(!!am && am.ok !== false && !!by(l2.ents, 'Member user') && by(l2.ents, 'Member user').value === 'member-name', 'a STANDING MEMBER (the entry ON) reads it', { am, m: by(l2.ents, 'Member user') });
  w.vaultRun.setRunnable({ id: idOf(M), on: false });
  const l3 = await listOf();
  const mOff = by(l3.ents, 'Member user'), nOff = by(l3.ents, 'Closed user');
  ok((!mOff || !('value' in mOff)) && (!nOff || !('value' in nOff)) && !l3.body.includes('member-name') && !l3.body.includes('nobody-name'), 'NO VALUE for a PAUSED member (its entry turned OFF) nor for an entry with no grant, no membership and its switch OFF', { mOff, nOff });
  // REDs — each clause cut, the same door answers what it must not
  const RD = 'src/server/vault-run-door.js';
  const noPause = w.mkRun(loadAs(RD, cutOf(RD, 'row.kind === VK.USER_NAME_KIND && !paused && (owns(ref) || !!gRead || !!hd)', 'row.kind === VK.USER_NAME_KIND && (owns(ref) || !!gRead || !!hd)')));
  const lp = await listOf(noPause);
  ok(lp.body.includes('member-name'), 'RED (the `!paused` clause cut): the PAUSED member is read — the leg above sees the difference', by(lp.ents, 'Member user'));
  const anyOpen = w.mkRun(loadAs(RD, cutOf(RD, 'row.kind === VK.USER_NAME_KIND && !paused && (owns(ref) || !!gRead || !!hd)', 'row.kind === VK.USER_NAME_KIND && !paused && true')));
  w.vaultRun.setRunnable({ id: idOf(N), on: true, reauthed: true });
  const la = await listOf(anyOpen), lr = await listOf();
  ok(la.body.includes('nobody-name') && !lr.body.includes('nobody-name'), 'RED (the opener clause cut — own / a grant / a standing member): the switch ALONE is read; the real door does not', { mut: by(la.ents, 'Closed user'), real: by(lr.ents, 'Closed user') });
  await w.end();
}
{
  // r7504 (7): ONE value that cannot be read answers its row WITHOUT a value — never a failure of the whole list (cure 11 (d))
  const BAD = 'secret:0b6d0000b9', GOOD = 'secret:0b6d0000ba';
  const w = await world({ revealBad: BAD });
  w.put(BAD, 'broken-name', 'user-name', 'Broken user'); w.put(GOOD, 'good-name', 'user-name', 'Good user');
  for (const e of [BAD, GOOD]) w.vaultRun.grantPasted({ scope: 'w-un', ref: refOf(e) });
  const l = await w.agent('/api/agent/vault/runnable', undefined, 'GET');
  const ents = (l.json && l.json.entries) || [], eb = ents.find((e) => e.label === 'Broken user'), eg = ents.find((e) => e.label === 'Good user');
  ok(l.status === 200 && !!eb && !('value' in eb) && !!eg && eg.value === 'good-name', 'a user name whose value cannot be read is listed WITHOUT a value; the list still answers (200) and the other name is read', { status: l.status, eb, eg });
  await w.end();
}
{
  // r7504 (7): THE HARDEST SCENE, end to end, as it stands — an agent asks with the kind, the person's reply lands, the entry's kind, what
  // the asker's list answers (its 8-hour grant); and its twin: asked as a PASSWORD it lands masked and is never read
  const w = await world();
  const reqOf = async (args) => { let r = null; for (let i = 0; i < 20; i++) { r = await w.cli(['request', ...args]); if (/\(sr-[0-9a-f]{12}\)/.test(r)) break; await sleep(200); } return (/\((sr-[0-9a-f]{12})\)/.exec(r || '') || [])[1] || null; };
  const q1 = await reqOf(['the deploy login', '--purpose', 'sign in to the deploy host', '--kind', 'user-name', '--name', 'Deploy login']);
  const a1 = q1 ? await w.hit(`/api/vault/secret-requests/${q1}/answer`, { body: { answer: 'store', value: 'deployer' } }) : null;
  const q2 = await reqOf(['the deploy password', '--purpose', 'sign in to the deploy host', '--kind', 'password', '--name', 'Deploy password']);
  const a2 = q2 ? await w.hit(`/api/vault/secret-requests/${q2}/answer`, { body: { answer: 'store', value: PASSWORD } }) : null;
  const names = w.vault.secretNames(), n1 = names.find((x) => x.label === 'Deploy login'), n2 = names.find((x) => x.label === 'Deploy password');
  const l = await w.agent('/api/agent/vault/runnable', undefined, 'GET');
  const ents = (l.json && l.json.entries) || [], e1 = ents.find((e) => e.label === 'Deploy login'), e2 = ents.find((e) => e.label === 'Deploy password');
  ok(!!a1 && a1.status === 200 && !!n1 && n1.kind === 'user-name' && !!e1 && e1.value === 'deployer', 'THE HARDEST SCENE as it stands: an agent asks with --kind user-name, the person\'s reply lands — the entry\'s kind is user-name, and the asker\'s list reads it (its 8-hour grant)', { a1: a1 && a1.json, n1, e1 });
  ok(!!a2 && a2.status === 200 && !!n2 && n2.kind === 'password' && !!e2 && !('value' in e2) && !l.body.includes(PASSWORD), '…its twin, asked as a PASSWORD: it lands masked, and the same list never reads it', { a2: a2 && a2.json, n2, e2 });
  await w.end();
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
