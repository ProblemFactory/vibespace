#!/usr/bin/env node
// THE ACCOUNT MODEL (2026-09-22, owner: "为啥不能和mount那种类似，管理的是账号，
// 每个账号添加的时候可以选oauth client？" — docs/design-communication-panel.zh.md
// §5 / §14.2) AND ITS r4 (2.369.165, docs/design-integrations-per-account.zh.md:
// "the OAuth client is chosen where the account is added, exactly like a
// storage mount; account cards work like mount rows"; gate row
// `test-channels-accounts`).
//
// The Communication panel manages ACCOUNTS the way the storage mounts do: N
// adapter records per kind, each carrying its OWN client choice — an env
// preset by key (`cluster:<presetKey>`) or its own client (`custom` +
// `credential {appId, appSecretEnc}` sealed under `.channels-key`, the mounts'
// `clientId` + `clientSecretEnc` shape) — and every consent / refresh /
// status of that account resolves THAT client.
//
//   ⓪ the store: presets only (`own` retired for an account-bound row), the
//      `{key,label}` preset wire, the digest's `kinds` for the type-first dialog
//   ① two Gmail accounts under two presets refresh with THEIR OWN client ids
//   ② the row's pick names another client; the account keeps ITS own — and a
//      PRE-FIX CONTROL (a patched engine copy that hands the adapter no key)
//      reproduces the silent swap
//   ③ a preset the env stopped offering answers `preset-gone` BY NAME —
//      never another client: no token call for that refresh token at all
//   ④ refused choices mint nothing: an unknown key, `own` (retired), an
//      invalid custom client (the FIELD named, never the value)
//   ⑤ THE CUSTOM CLIENT: stored on the record, sealed under `.channels-key`,
//      the file 0600, never on the wire (masked) nor in a frame or a log line;
//      `clientFor` order custom > cluster:<k>, a missing preset named; the
//      refresh carries the account's own id + secret. Controls: a copy with
//      no custom rung cannot begin the consent; a copy that stores the
//      plaintext is SEEN by the disk check
//   ⑥ THE TRANSIENT CONSENT: start → status → callback (loopback AND
//      paste-back) → connect{flowId} creates the record ONLY at connect; the
//      flow is taken once; not-done / mismatched client refused by name
//   ⑦ RE-AUTHORIZE WITH ANOTHER CLIENT REBINDS (the mount semantics): the
//      account keeps its old client + token until the consent under the new
//      one lands, then both are replaced in one write; a failed consent
//      changes nothing. PRE-FIX CONTROL: the base engine's `credential-bound`
//   ⑧ DUPLICATE copies exactly `DUPLICATE_FIELDS` (table-driven against a
//      blank record: every other field is the blank's), the secret RE-SEALED,
//      and NEVER the token / tracked / assignments / reach / log; it answers
//      an unauthorized record that consents on its own. Control: a copy that
//      also carries the token is SEEN
//   ⑨ REMOVE is refused `409 account-referenced` naming each reference
//      (assignment + adapter-scoped reach + unsettled outbox; an agent group
//      and a settled proposal NOT counted); Disconnect ignores references and
//      keeps the record for EVERY account (the pre-r4 special case gone — the
//      base engine as the control); unreferenced ⇒ record + index gone.
//      Control: a copy whose reference check answers nothing removes a
//      referenced account
//   ⑩ the routes: /api/channels/oauth/{start,status,callback}, connect
//      {flowId}, duplicate, DELETE (409 by name), the owner-only config (D3 —
//      the ONE answer that carries the custom secret), PUT label / same-id
//      secret / another id ⇒ 409 client-change-needs-reauth; no other body
//      carries the secret
//   ⑪ the Lark keyed rung over the keyed JSON env: the account's key read
//      LIVE off the record, the refresh naming ITS app
//   ⑫ verify r5 (credential): a refresh IN FLIGHT when a disconnect or a
//      client-switch rebind lands writes nothing back (the disconnected
//      account used to reconnect itself; the rebind ended with the OLD
//      client's token ⇒ invalid_grant); a consent that NAMES another identity
//      than the account's is refused by name at the ONE token door (same-client
//      re-auth, rebind, re-connect after a disconnect), the same person under
//      another client accepted, a Lark rebind matching on user_id across apps;
//      the PURE table (src/channel-identity.js) — since B-f4cb in
//      test-channels-accounts-model (fast; this suite is heavy at 13 s). Control: an engine copy
//      without the check stores the stranger's consent
//
// Zero vendor calls: every fetch is the fake below; the consent runs against
// the engine's own loopback on an ephemeral port. Per-pid scratch dirs
// (scripts/scratch.mjs), a free port for the route leg.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, freePort, anchored } from './scratch.mjs';
import { gitEnvFrom } from './git-env.mjs';
import { mutantCopies, copiesCensus, sweepLegacy } from './mutant-copy.mjs';
import { storeOf } from './grant-fixtures.mjs';   // lane grants-unify: the grants store of a data dir
import { engineSource } from './channels-engine-src.mjs';   // lane dc-channels-seams: the engine + its three family files as one text
import { verdictOf, gateOf } from './lib/check.mjs';
import { heldGrants } from './lib/held-grants.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const threw = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };

const HOOKS = new Map();   // flowId → { ok, id } once the flow's done hook ENDED
const hookDone = (onDone) => (onDone ? async (r) => { try { return await onDone(r); } finally { HOOKS.set(r && r.flowId, { ok: !!(r && r.ok), id: r && r.id }); } } : onDone);
/* r135 (the box pre-run, (l2) red): the hook goes on the loopback the ENGINE ITSELF HOLDS, IN PLACE after create — WHICH loopback an
   engine owns never changes (it stops only the one it made: `if (!oauth) flows.stopAll()`). Its adapters reach that same object
   (`oauth: flows`, returned as `e.oauth`) at call time, so wrapping its `begin` sees every flow's done hook. Every engine module the
   suite loads (the real one, each patched copy) has its `create` hooked once. */
const hookOwn = (e) => { const lb = e && e.oauth; if (lb && typeof lb.begin === 'function' && !lb.__hooked) { const b = lb.begin; lb.begin = (o) => b({ ...o, onDone: hookDone(o.onDone) }); lb.__hooked = true; } return e; };
const ownHook = (M) => { if (M && typeof M.create === 'function' && !M.create.__own) { const c = M.create; M.create = Object.assign((o) => hookOwn(c(o)), { __own: true }); } return M; };
const ENG = ownHook(require(path.join(REPO, 'src/server/channels-engine.js')));
const STORE = require(path.join(REPO, 'src/server/integration-store.js'));
const CH = require(path.join(REPO, 'src/channels/index.js'));
const SB = require(path.join(REPO, 'src/secret-box.js'));
const SRH = require(path.join(REPO, 'src/store-read-hold.js'));   // B-c756's sibling, round 358 (4): a held memo's read again
const gmail = require(path.join(REPO, 'src/channels/gmail.js'));
const lark = require(path.join(REPO, 'src/channels/lark.js'));
const routes = require(path.join(REPO, 'src/routes/channels.js'));
const createGroups = require(path.join(REPO, 'src/server/groups-engine.js')).create;
const ENGINE_PATH = path.join(REPO, 'src/server/channels-engine.js');
/** The master the r4 lane branched from — the PRE-FIX engine for the controls
 *  that name a retired behaviour (credential-bound, disconnect-removes). */
const PRE_R4 = '348aa226';

const ROOT = scratch('chan-accounts');
// lane R5 (drain rule 18): the per-second PACE runs on a private clock this suite's sleep advances —
// exact and instantaneous, so a leg about something else never waits a real second per Gmail thread
const FAST_PACE = (() => { let t = 0; return { paceClock: () => t, sleep: (ms) => new Promise((r) => { t += ms; setImmediate(r); }) }; })();
// The pre-fix engine copy is written OUTSIDE the tree (scripts/mutant-copy.mjs,
// `require` re-bound on line 1 to the real module's path); its scratch dir is
// removed at exit.
const MUTA = mutantCopies('chan-accounts', REPO);
sweepLegacy(REPO, ['src/server'], /^\.channels-engine\.prefix-(\d+)-\d+\.js$/);   // what a pre-fix run stranded (dead PIDs only)
const cleanup = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });

const T0 = 1_700_000_000_000;
let clock = T0;
const now = () => clock;
const quiet = { log() {}, warn() {}, error() {} };
// B-c756 round 348 (5): THE NEXT HUB LIFE's READ of one account's people memo — a store made over a fresh folder holding only that file
// (the live engine's own folder never shared); a wait on the condition, bounded
const { createChannelStore } = require(path.join(REPO, 'src/channel-store.js'));
const untilC = async (fn, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await new Promise((r) => setTimeout(r, 20)); } return !!fn(); };
const textOrNull = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const nextLifePeople = (file, tag, id) => {
  const d = path.join(ROOT, `c756-next-${tag}`), own = path.join(d, 'channels', id); fs.mkdirSync(own, { recursive: true });
  const t = textOrNull(file); if (t !== null) fs.writeFileSync(path.join(own, 'people.json'), t);
  const s = createChannelStore({ dir: path.join(d, 'channels'), log: quiet }); const m = s.peopleRead(id); try { s.close(); } catch { }
  return { file: t !== null, self: m.self, people: Object.keys(m.people || {}) };
};
/* r107 (the cut tree's hosted run 44719731500: red on both tries, a different leg each — two timers raced, a fixed sleep stood in for
   completion): A WAIT IS FOR WHAT HAPPENED. `until(pred, ms, what)` polls with its own bound and, at the bound, SAYS what never came
   (the leg then judges and is red by name). THE DONE HOOK, SEEN: the loopback reports a flow's end through `onDone` (the adapter's —
   the engine's onAuthDone: the record's write, the pass it kicks); `hookDone` marks when that hook ENDED and whether the landing was ok. */
const until = async (pred, ms, what) => { const t0 = Date.now(); for (;;) { const v = await pred(); if (v) return v; if (Date.now() - t0 > ms) { console.log(`  … waited ${ms} ms for ${what} — it never came`); return null; } await new Promise((r) => setTimeout(r, 5)); } };
const passMarks = (eng) => new Map(eng.digest().adapters.map((a) => [a.id, JSON.stringify(a.lastPass || null)]));
const passMoved = (eng, before, id) => eng.digest().adapters.some((a) => (!id || a.id === id || !before.has(a.id)) && JSON.stringify(a.lastPass || null) !== (before.has(a.id) ? before.get(a.id) : 'null'));
const logLines = [];
const capLog = { log: (...a) => logLines.push(a.join(' ')), warn: (...a) => logLines.push(a.join(' ')), error: (...a) => logLines.push(a.join(' ')) };
const jsonRes = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });
const CUSTOM_ID = 'custom1.apps.googleusercontent.com';
const CUSTOM_SECRET = 'GOCSPX-cust0m-SECRET-7f3Q9zZ';   // unmistakable in any byte stream
const CUSTOM_SECRET2 = 'GOCSPX-second-SECRET-0000aaa';

// ── the fake Google: one mailbox per consent CODE, every token call records the client it received ──
function mkVendor() {
  const calls = [];
  const accounts = {
    'c-a': { email: 'member.a@example.com', refresh: '1//ra', thread: 'thr_a' },
    'c-b': { email: 'member.b@example.com', refresh: '1//rb', thread: 'thr_b' },
    'c-c': { email: 'member.c@example.com', refresh: '1//rc', thread: 'thr_c' },
    'c-d': { email: 'member.d@example.com', refresh: '1//rd', thread: 'thr_d' },
    'c-e': { email: 'member.e@example.com', refresh: '1//re', thread: 'thr_e' },
  };
  const byAccess = new Map();
  const holds = {};   // r107: thread id → a promise its mailbox's thread LIST waits for (a control holds a pass at a step)
  let n = 0;
  const fetchFn = async (url, init = {}) => {
    const u = new URL(String(url));
    const raw = init.body == null ? '' : String(init.body);
    const form = raw && !raw.startsWith('{') ? Object.fromEntries(new URLSearchParams(raw)) : null;
    const auth = (init.headers || {}).Authorization || null;
    calls.push({ host: u.hostname, path: u.pathname, form, auth, q: Object.fromEntries(u.searchParams) });
    if (u.hostname === 'oauth2.googleapis.com' && u.pathname === '/token') {
      if (form.grant_type === 'authorization_code') {
        const acct = accounts[form.code];
        if (!acct) return jsonRes({ error: 'invalid_grant' }, 400);
        const at = `ya29.${form.code}.${++n}`; byAccess.set(at, acct);
        return jsonRes({ access_token: at, expires_in: 3600, refresh_token: acct.refresh, scope: `${gmail.SCOPE} ${gmail.SCOPE_SEND}`, token_type: 'Bearer' });
      }
      if (form.grant_type === 'refresh_token') {
        const acct = Object.values(accounts).find((a) => a.refresh === form.refresh_token);
        if (!acct) return jsonRes({ error: 'invalid_grant', error_description: 'Token has been expired or revoked.' }, 400);
        const at = `ya29.r.${++n}`; byAccess.set(at, acct);
        return jsonRes({ access_token: at, expires_in: 3600, scope: `${gmail.SCOPE} ${gmail.SCOPE_SEND}`, token_type: 'Bearer' });
      }
      return jsonRes({ error: 'unsupported_grant_type' }, 400);
    }
    if (u.hostname !== 'gmail.googleapis.com') return jsonRes({ error: { code: 404, message: `unrouted host ${u.hostname}` } }, 404);
    const acct = byAccess.get(String(auth || '').replace(/^Bearer /, ''));
    if (!acct) return jsonRes({ error: { code: 401, message: 'Invalid Credentials' } }, 401);
    const p = u.pathname.replace('/gmail/v1/users/me', '');
    // r14194's cure (B-5ab4 ⑳): an account's LIVE messages (`more`, a scene pushes one) are served beside m1 and move its history id —
    // the real pass ingests them, so the store's counters and the watchers' wakes count them as any live mail
    const hid = String(100 + (acct.more || []).length);
    if (p === '/profile') return jsonRes({ emailAddress: acct.email, historyId: hid });
    if (p === '/threads') { if (holds[acct.thread]) await holds[acct.thread]; return jsonRes({ threads: [{ id: acct.thread, snippet: `hello from ${acct.email}`, ...(acct.more && acct.more.length ? { historyId: hid } : {}) }] }); }
    if (/^\/threads\/[^/]+$/.test(p)) return jsonRes({ id: acct.thread, ...(acct.more && acct.more.length ? { historyId: hid } : {}), messages: [{ id: 'm1', internalDate: String(T0), payload: { headers: [{ name: 'Subject', value: `Subject of ${acct.thread}` }, { name: 'From', value: 'Someone <someone@example.com>' }, { name: 'Date', value: 'x' }] } }, ...(acct.more || [])] });
    // the adapter learns a new mail from history.list (messagesAdded after its cursor → that thread is read again): each live message the
    // cursor has not passed is named there, in the INBOX
    if (p === '/history') { const from = Number(u.searchParams.get('startHistoryId')) || 0; const adds = (acct.more || []).filter((m, i) => 100 + i + 1 > from).map((m) => ({ messagesAdded: [{ message: { id: m.id, threadId: acct.thread, labelIds: ['INBOX', 'UNREAD'] } }] })); return jsonRes({ historyId: hid, ...(adds.length ? { history: adds } : {}) }); }
    return jsonRes({ error: { code: 404, message: `unrouted ${p}` } }, 404);
  };
  return { fetchFn, calls, holds, accounts, tokenCalls: () => calls.filter((c) => c.host === 'oauth2.googleapis.com' && c.form && c.form.grant_type === 'refresh_token') };
}
const PRESETS = [
  { key: 'org1', label: 'Org 1', clientId: 'org1.apps.googleusercontent.com', clientSecret: 'org1-secret-000000' },
  { key: 'channels', label: 'Channels', clientId: 'ch.apps.googleusercontent.com', clientSecret: 'channels-secret-0000' },
];
const holder = { list: PRESETS.slice() };
const get = (url) => new Promise((resolve) => { http.get(url, (res) => { let b = ''; res.on('data', (c) => { b += c; }); res.on('end', () => resolve({ status: res.statusCode, body: b })); }).on('error', (e) => resolve({ status: 0, body: String(e.message) })); });
/** The browser landing on the loopback after the consent page. */
async function land(flow, code, { eng = null } = {}) {
  const cu = new URL(flow.consentUrl);
  const before = eng ? passMarks(eng) : null;
  const r = await get(`${flow.redirectUri}/?state=${cu.searchParams.get('state')}&code=${code}`);
  // r107: WHAT HAPPENED, never a fixed sleep — the loopback answers the browser BEFORE its exchange; the flow's done hook ENDED (the
  // exchange, the record's write, the pass kicked), and — given the engine — the pass that landing kicked ENDED (its lastPass moved)
  const h = await until(() => HOOKS.get(flow.flowId), 5000, `the done hook of the ${flow.flowId} landing`);
  if (eng && h && h.ok) await until(() => passMoved(eng, before, h.id), 5000, `the pass the ${flow.flowId} landing kicked (${h.id})`);
  return r;
}
/** Connect one account end to end through the REAL engine (the pre-r4
 *  record-first path): begin → the loopback redirect → the exchange → the pass. */
async function consent(eng, kind, opts, code) {
  const r = await eng.connect(kind, opts);
  const cu = new URL(r.flow.consentUrl);
  const landed = await land(r.flow, code, { eng });   // (a consent judges what its pass discovered: waited for)
  return { r, id: r.adapter.id, clientId: cu.searchParams.get('client_id'), landed };
}
const rowOf = (eng, id) => eng.digest().adapters.find((a) => a.id === id) || null;
const diskOf = (dir) => JSON.parse(fs.readFileSync(path.join(dir, 'channels', 'adapters.json'), 'utf-8')).adapters;
const rawDisk = (dir) => fs.readFileSync(path.join(dir, 'channels', 'adapters.json'), 'utf-8');

/** A patched copy of the engine, written OUTSIDE the tree (scripts/mutant-copy.mjs,
 *  unique per copy). Every needle must exist EXACTLY once — the control really
 *  removes what it names. */
function patchedEngine(needles) {
  const src = engineSource(REPO);   // lane dc-channels-seams: the engine + its three family files as one text (one closed world)
  for (const [n] of needles) if (src.split(n).length !== 2) throw new Error(`control needle not found exactly once: ${n.slice(0, 90)}`);
  return ownHook(require(MUTA.write(ENGINE_PATH, needles.reduce((acc, [a, b]) => editAnchor(acc, a, b, "the text a fold hands its step"), src), 'prefix')));
}
/** The PRE-r4 engine, byte for byte from git (null when the history is not
 *  present — a shallow mirror clone — and the leg SAYS it skipped). */
function preR4Engine() {
  let src;
  try { src = execFileSync('git', ['show', `${PRE_R4}:src/server/channels-engine.js`], { cwd: REPO, env: gitEnvFrom(process.env), encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }); }
  catch { return null; }
  return ownHook(require(MUTA.write(ENGINE_PATH, src, 'pre-r4')));
}

const storeDir = path.join(ROOT, 'store'); fs.mkdirSync(storeDir, { recursive: true });
const integrations = STORE.create({ dataDir: storeDir, env: {}, now, broadcast: () => {}, drivePresets: () => holder.list, log: quiet });
const v = mkVendor();
const VENDOR = v;   // the vendor by a name no scene shadows (⑳'s scene binds `v` to a cold-store verdict)
const engDir = path.join(ROOT, 'eng'); fs.mkdirSync(engDir, { recursive: true });
const frames = [];
// lane oauth-relay-road: an instance with NO relay page (Settings → Channels: the Lark / Gmail relay pages blank) — these
// legs pin the loopback consent (its listener, its paste-back's state check); test-consent-road pins the relay road
const eng = ENG.create({ dataDir: engDir, env: {}, now, serverSetting: (k) => (/^channels\.(lark|gmail)RelayUrl$/.test(k) ? '' : undefined), broadcast: (m) => frames.push(m), integrations, fetch: v.fetchFn, log: capLog , ...FAST_PACE });
const engines = [eng];
process.on('exit', () => { for (const e of engines) { try { e.oauth.stopAll(); e.stop(); } catch {} } });
const chBox = SB.secretBox(path.join(engDir, ENG.KEY_FILE));   // the engine's own key file — reading the seal back

// ── ⓪ the store: presets only, the preset wire, the type-first dialog's kinds ──
console.log('⓪ the store');
{
  const d = integrations.resolveIntegration('gmail');
  ok(d.source === 'cluster' && d.clusterKey === 'channels' && d.credentialKey === 'cluster:channels', `the row's keyless pick (prefer \`channels\`) names its key: ${d.credentialKey}`);
  const a = integrations.resolveIntegration('gmail', { credentialKey: 'cluster:org1' });
  ok(a.source === 'cluster' && a.clusterKey === 'org1' && a.values.clientId === 'org1.apps.googleusercontent.com' && a.credentialKey === 'cluster:org1' && a.missing.length === 0, '`cluster:org1` resolves THAT preset whatever the pick prefers');
  const off = integrations.offeredCredentials('gmail');
  ok(off.length === 2 && off.map((o) => o.key).join() === 'cluster:org1,cluster:channels' && verdictOf(off.every((o) => !('values' in o) && !('clientSecret' in o))), 'offeredCredentials for an account-bound row = the presets ONLY (r4: `own` retired, `custom` lives on the account)');
  const own0 = integrations.resolveIntegration('gmail', { credentialKey: 'own' });
  ok(own0.source === 'none' && own0.whyCode === 'own-retired', '`own` on an account-bound row answers `own-retired` BY NAME (never the cluster, never the saved values)');
  const pf = integrations.presetsFor('gmail');
  ok(JSON.stringify(pf) === JSON.stringify([{ key: 'org1', label: 'Org 1' }, { key: 'channels', label: 'Channels' }]), 'presetsFor = the wire shape `{key,label}` from the ONE reader (drivePresets for Google) — no value', JSON.stringify(pf));
  const bogus = integrations.resolveIntegration('gmail', { credentialKey: 'nope' });
  ok(bogus.source === 'none' && bogus.whyCode === 'unknown-credential', 'a key of neither form is `unknown-credential`, not a throw');
  const kg = eng.digest().kinds.find((k) => k.kind === 'gmail');
  ok(gateOf(kg) && kg.bindsPerAccount === true && kg.presets.length === 2 && gateOf(/refresh token is bound/.test(kg.clientHint)) && kg.clientFields.id.key === 'clientId' && kg.clientFields.secret.key === 'clientSecret' && verdictOf(kg.optionsSchema.some((o) => o.key === 'query')), 'the digest\'s `kinds` gives the type-first dialog each type\'s presets, its hint, the custom client\'s two fields and its own options');
  const kl = eng.digest().kinds.find((k) => k.kind === 'lark');
  ok(gateOf(kl) && gateOf(kl.setup) && kl.setup.prerequisites.length === 3 && kl.clientFields.id.key === 'appId' && kl.clientFields.secret.key === 'appSecret', 'lark\'s kind carries its console setup (the custom branch\'s callback row + three prerequisites) and its App ID / App Secret fields');
}

// ── ① two accounts, two presets, two refreshes, two client ids ──
console.log('① two accounts under two presets');
let idA = null, idB = null;
{
  const A = await consent(eng, 'gmail', { credentialKey: 'cluster:org1' }, 'c-a');
  idA = A.id;
  ok(idA === 'gmail' && A.clientId === 'org1.apps.googleusercontent.com' && A.landed.status === 200, `the FIRST account's id IS the kind and its consent carried org1's client (${A.clientId})`);
  const B = await consent(eng, 'gmail', { clientPreset: 'channels', newAccount: true }, 'c-b');
  idB = B.id;
  ok(gateOf(/^gmail:[0-9a-f]{8}$/.test(idB)) && B.clientId === 'ch.apps.googleusercontent.com', `a further account is \`gmail:<8 hex>\` (${idB}) and its consent carried the channels client (named with the storage dialog's \`clientPreset\` spelling)`);
  const ra = rowOf(eng, idA), rb = rowOf(eng, idB);
  ok(gateOf(ra) && ra.auth.state === 'connected' && ra.auth.user === 'member.a@example.com' && ra.credentialKey === 'cluster:org1' && ra.credentialLabel === 'Org 1' && ra.credential.source === 'cluster' && ra.credential.clusterLabel === 'Org 1' && ra.auth.credentialKey === 'cluster:org1',
    'A\'s row: connected as member.a, credentialKey cluster:org1, its label, the facts FOR THAT KEY, auth.state naming the key', JSON.stringify(ra && { auth: ra.auth, credentialKey: ra.credentialKey, credentialLabel: ra.credentialLabel }));
  ok(gateOf(rb) && rb.auth.state === 'connected' && rb.credentialKey === 'cluster:channels' && rb.credentialLabel === 'Channels' && rb.presets.length === 2 && rb.customClient === null && rb.bindsPerAccount === true,
    'B\'s row: connected under cluster:channels; the row carries the presets for its Edit dialog and no custom client');
  const disk = diskOf(engDir);
  ok(disk.length === 2 && disk.find((r) => r.id === idA).credentialKey === 'cluster:org1' && disk.find((r) => r.id === idB).credentialKey === 'cluster:channels', 'adapters.json holds both records with their keys');
  const want = [`${idA}/thr_a`, `${idB}/thr_b`], missingNow = () => want.filter((k) => !eng.digest().conversations.some((c) => c.key === k));
  await until(() => missingNow().length === 0, 5000, `both accounts' discovered threads (${want.join(', ')})`);
  ok(missingNow().length === 0, 'each account discovered ITS mailbox\'s thread under its own adapter id', JSON.stringify({ missing: missingNow() }));
  // r107, the discovery law's CONTROL (made, not timed): a read taken at the landing's done hook ALONE — the pass it kicked still running,
  // that mailbox's thread list HELD at the vendor — misses the thread (a fixed short wait reads exactly this); the read after the pass ENDED
  // (land's own wait) has it
  {
    const v2 = mkVendor(), d2 = path.join(ROOT, 'r107-discovery'); fs.mkdirSync(d2, { recursive: true });
    const e2 = ENG.create({ dataDir: d2, env: {}, now, broadcast: () => {}, integrations, fetch: v2.fetchFn, log: quiet, ...FAST_PACE });
    let openThreads; v2.holds.thr_c = new Promise((x) => { openThreads = x; });
    const r = await e2.connect('gmail', { credentialKey: 'cluster:org1' }), idC2 = r.adapter.id;
    const landing = land(r.flow, 'c-c', { eng: e2 });
    await until(() => HOOKS.get(r.flow.flowId), 5000, 'the control\'s done hook');
    const has = () => e2.digest().conversations.some((c) => c.key === `${idC2}/thr_c`), atHook = has();
    openThreads(); await landing; const afterPass = has();
    ok(!atHook && verdictOf(afterPass), `CONTROL (the discovery law): read at the landing's done hook alone — the pass still running — the thread is ${atHook ? 'THERE (the control proves nothing)' : 'missing'}; read after the pass ENDED: ${afterPass ? 'there' : 'MISSING'}`, JSON.stringify({ atHook, afterPass }));
    e2.stop();
  }
  clock += 3600e3;
  v.calls.length = 0;
  const pa = await eng.pass(idA, { force: true });
  const pb = await eng.pass(idB, { force: true });
  const tc = v.tokenCalls();
  const ta = tc.find((c) => c.form.refresh_token === '1//ra'), tb = tc.find((c) => c.form.refresh_token === '1//rb');
  ok(pa.ok !== false && pb.ok !== false && tc.length === 2, `both passes refreshed (${tc.length} refresh calls)`, JSON.stringify({ pa, pb }));
  ok(gateOf(ta) && ta.form.client_id === 'org1.apps.googleusercontent.com' && ta.form.client_secret === 'org1-secret-000000', 'A\'s refresh token went to org1\'s client', JSON.stringify(ta && ta.form));
  ok(gateOf(tb) && tb.form.client_id === 'ch.apps.googleusercontent.com' && tb.form.client_secret === 'channels-secret-0000', 'B\'s refresh token went to the channels client', JSON.stringify(tb && tb.form));
}

// ── ② the row's pick is another client; A keeps ITS own (and the pre-fix control swaps) ──
console.log('② the row\'s pick vs the account\'s own');
{
  ok(integrations.resolveIntegration('gmail').credentialKey === 'cluster:channels', 'the row\'s keyless pick names channels');
  clock += 3600e3;
  v.calls.length = 0;
  const pa = await eng.pass(idA, { force: true });
  const ta = v.tokenCalls().find((c) => c.form.refresh_token === '1//ra');
  ok(pa.ok !== false && gateOf(ta) && ta.form.client_id === 'org1.apps.googleusercontent.com', 'A\'s refresh goes to org1 — the account\'s key, not the row\'s pick', JSON.stringify(ta && ta.form));
  // THE PRE-FIX CONTROL: an engine whose adapters get no credential key —
  // every account follows the row's pick; when the pick moves, A's client
  // swaps. Two needles: the deps hand-down AND the record stamp (the adapter
  // reads its key off the LIVE record as a fallback).
  const ENG0 = patchedEngine([['deliver, liveSessions, credentialKey: rec.credentialKey || null, meter: ', 'deliver, liveSessions, meter: '], ['      credentialKey: credentialKey || null,\n', '      credentialKey: null,\n']]);
  ok(true, 'POSITIVE CONTROL: both patched strings exist exactly once in the engine (the control really removes the key hand-down and the record stamp)');
  const holder0 = { list: [PRESETS[0]] };   // org1 only ⇒ the keyless pick IS org1
  const store0 = STORE.create({ dataDir: path.join(ROOT, 'store0'), env: {}, now, broadcast: () => {}, drivePresets: () => holder0.list, log: quiet });
  const v0 = mkVendor();
  const d0 = path.join(ROOT, 'eng0'); fs.mkdirSync(d0, { recursive: true });
  const warns0 = [];   // the copy's own log: B-166e's adapter says the swap it rides here
  const eng0 = ENG0.create({ dataDir: d0, env: {}, now, broadcast: () => {}, integrations: store0, fetch: v0.fetchFn, log: { ...quiet, warn: (...a) => warns0.push(a.join(' ')) }, ...FAST_PACE });
  engines.push(eng0);
  const A0 = await consent(eng0, 'gmail', { credentialKey: 'cluster:org1' }, 'c-a');
  ok(A0.clientId === 'org1.apps.googleusercontent.com', 'CONTROL: the copy consents A under org1 like the real engine');
  holder0.list = PRESETS.slice();   // `channels` appears ⇒ the keyless pick moves to it (prefer)
  clock += 3600e3;
  v0.calls.length = 0;
  await eng0.pass(A0.id, { force: true });
  const t0 = v0.tokenCalls().find((c) => c.form.refresh_token === '1//ra');
  // RESTATED to the law since B-166e (the train's hosted red, 2026-11-18): a token now names the client it was minted under
  // and refreshes with THAT client once the client under its key is another — a second, independent road that keeps the
  // vendor call on org1 even in this copy. What the removed hand-down still changes is the ACCOUNT'S OWN KEY: the copy's
  // record carries none (the real engine's A: cluster:org1, the leg above), so A follows the row's pick and stands on the
  // swap road — its adapter says so (the one-time «refreshes with the client it signed in with … is now ch…»). Without
  // B-166e this copy's refresh WOULD go to the channels client (the release's control, which held at 2.369.409).
  const rec0 = diskOf(d0).find((r) => r.id === A0.id), row0 = rowOf(eng0, A0.id);
  const swapSaid = warns0.filter((w) => /refreshes with the client it signed in with \(org1\.apps\.googleusercontent\.com\)/.test(w) && w.includes('ch.apps.googleusercontent.com'));
  ok(gateOf(rec0) && !rec0.credentialKey && gateOf(row0) && !row0.credentialKey && swapSaid.length === 1 && gateOf(t0) && t0.form.client_id === 'org1.apps.googleusercontent.com',
    'CONTROL: the copy without the key hand-down and the record stamp keeps NO key for A (record and row) — A follows the row\'s moved pick and rides the swap road, said once (org1 minted, the channels client under the pick); only B-166e\'s minted-client law keeps its refresh on org1 (the leg above: the real engine keeps A under cluster:org1)',
    JSON.stringify({ recKey: rec0 && rec0.credentialKey, rowKey: row0 && row0.credentialKey, swapSaid, form: t0 && t0.form }));
  eng0.oauth.stopAll(); eng0.stop();
}

// ── ③ the env stops offering A's preset: preset-gone BY NAME, never another client ──
console.log('③ a withdrawn preset');
{
  holder.list = PRESETS.filter((p) => p.key !== 'org1');
  const r = integrations.resolveIntegration('gmail', { credentialKey: 'cluster:org1' });
  ok(r.source === 'none' && r.whyCode === 'preset-gone' && r.whyParams.key === 'org1' && Object.keys(r.values).length === 0, 'the store answers preset-gone naming org1 with NO values (the channels preset is right there and is not offered)', JSON.stringify(r));
  clock += 3600e3;
  v.calls.length = 0;
  const pa = await eng.pass(idA, { force: true });
  ok(pa.ok === false && !v.calls.some((c) => c.host === 'oauth2.googleapis.com'), 'A\'s pass fails and NO token call is made — its client is gone, another one is never tried', JSON.stringify(pa));
  const ra = rowOf(eng, idA);
  ok(ra.auth.state === 'needs-credentials' && ra.auth.whyCode === 'preset-gone' && ra.credential.whyParams.key === 'org1' && ra.lastPass.code === 'auth-expired', 'A\'s row: needs-credentials / preset-gone naming org1', JSON.stringify({ auth: ra.auth, credential: ra.credential }));
  ok(eng.clientFor(eng.adapterRecords().adapters.find((x) => x.id === idA)).whyCode === 'preset-gone', '`clientFor` names the missing preset for the record itself');
  holder.list = PRESETS.slice();
  clock += 3600e3;
  v.calls.length = 0;
  const pa2 = await eng.pass(idA, { force: true });
  const ta2 = v.tokenCalls().find((c) => c.form.refresh_token === '1//ra');
  ok(pa2.ok !== false && gateOf(ta2) && ta2.form.client_id === 'org1.apps.googleusercontent.com' && rowOf(eng, idA).auth.state === 'connected', 'org1 back ⇒ A refreshes with it again — nothing was re-pointed meanwhile');
}

// ── ④ refused choices mint nothing ──
console.log('④ refused choices');
{
  const before = eng.adapterRecords().adapters.length;
  const e1 = await threw(() => eng.connect('gmail', { credentialKey: 'cluster:nope', newAccount: true }));
  ok(gateOf(e1) && e1.code === 'unknown-credential' && e1.status === 400 && gateOf(/'cluster:nope'/.test(e1.message)) && verdictOf(/offered: cluster:org1, cluster:channels/.test(e1.message)), 'an unknown preset key is refused BY NAME with the offered list', e1 && e1.message);
  const e2 = await threw(() => eng.connect('gmail', { credentialKey: 'own', newAccount: true }));
  ok(gateOf(e2) && e2.code === 'own-retired' && e2.status === 400 && verdictOf(/'custom'/.test(e2.message)), '`own` is refused BY NAME as own-retired, naming `custom` as the way (r4)', e2 && e2.message);
  const e3 = await threw(() => eng.connect('gmail', { credentialKey: 'custom', credential: { appId: 'not-a-google-id', appSecret: 'shh-DO-NOT-ECHO-1234' }, newAccount: true }));
  ok(gateOf(e3) && e3.code === 'invalid-client' && e3.status === 400 && gateOf(/clientId/.test(e3.message)) && !e3.message.includes('shh-DO-NOT-ECHO') && verdictOf(e3.detail.errors.clientId), 'an invalid custom client is 400 invalid-client naming the FIELD and the rule — never the value', e3 && e3.message);
  const e4 = await threw(() => eng.connect('gmail', { credentialKey: 'custom', credential: { appId: CUSTOM_ID }, newAccount: true }));
  ok(gateOf(e4) && e4.code === 'invalid-client' && verdictOf(/clientSecret/.test(e4.message)), 'a custom client without its secret names the missing field', e4 && e4.message);
  ok(eng.adapterRecords().adapters.length === before && diskOf(engDir).length === before, 'no record minted, nothing on disk');
}

// ── ⑤ the custom client: on the record, sealed, never on the wire ──
console.log('⑤ the custom client');
let idC = null;
{
  const framesAt = frames.length;
  const C = await consent(eng, 'gmail', { credentialKey: 'custom', credential: { appId: CUSTOM_ID, appSecret: CUSTOM_SECRET }, newAccount: true, name: 'Custom mail' }, 'c-c');
  idC = C.id;
  ok(C.clientId === CUSTOM_ID && C.r.adapter.credentialKey === 'custom' && C.r.adapter.label === 'Custom mail', `the consent carried the account's OWN client id (${C.clientId}) and the dialog's name`);
  const rec = diskOf(engDir).find((r) => r.id === idC);
  ok(gateOf(rec) && rec.credentialKey === 'custom' && gateOf(rec.credential) && rec.credential.appId === CUSTOM_ID && verdictOf(/^[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+$/.test(rec.credential.appSecretEnc)), 'on disk: credentialKey `custom` + credential {appId, appSecretEnc} (a secret-box blob)', JSON.stringify(rec && rec.credential));
  ok(chBox.dec(rec.credential.appSecretEnc) === CUSTOM_SECRET, 'the blob opens with `.channels-key` (this engine\'s key file) to the secret typed — SEALED under the channels key');
  ok(!rawDisk(engDir).includes(CUSTOM_SECRET), 'the plaintext secret appears nowhere in adapters.json');
  ok((fs.statSync(path.join(engDir, 'channels', 'adapters.json')).mode & 0o777) === 0o600, 'adapters.json is 0600 (it holds sealed tokens and an account\'s sealed client secret)', (fs.statSync(path.join(engDir, 'channels', 'adapters.json')).mode & 0o777).toString(8));
  const row = rowOf(eng, idC);
  ok(row.auth.state === 'connected' && row.auth.user === 'member.c@example.com' && row.credential.source === 'custom' && row.customClient.appId === CUSTOM_ID && row.customClient.secretSet === true && !('secretMasked' in row.customClient) && !JSON.stringify(row).includes(CUSTOM_SECRET.slice(-6)), 'the row: connected, facts `custom`, customClient = the id + that a secret is HELD (no tail — lane ui-controls-and-bugs, the write-only law)');
  ok(!JSON.stringify(eng.digest()).includes(CUSTOM_SECRET) && !frames.slice(framesAt).some((f) => JSON.stringify(f).includes(CUSTOM_SECRET)), 'the digest and every broadcast frame carry NO plaintext secret');
  ok(!logLines.some((l) => l.includes(CUSTOM_SECRET)), 'no log line carries it');
  // the refresh carries the account's own client
  clock += 3600e3;
  v.calls.length = 0;
  const pc = await eng.pass(idC, { force: true });
  const tc = v.tokenCalls().find((c) => c.form.refresh_token === '1//rc');
  ok(pc.ok !== false && gateOf(tc) && tc.form.client_id === CUSTOM_ID && tc.form.client_secret === CUSTOM_SECRET, 'the refresh carried the account\'s OWN id + secret (the only place the secret leaves: the vendor call itself)', JSON.stringify(tc && { id: tc.form.client_id }));
  // clientFor order: custom > cluster:<k>; a missing preset named
  const live = eng.adapterRecords().adapters.find((r) => r.id === idC);
  const r1 = eng.clientFor(live);
  ok(r1.source === 'custom' && r1.values.clientId === CUSTOM_ID && r1.credentialKey === 'custom', 'clientFor(custom) = the record\'s own client, whatever presets the env offers');
  const r2 = eng.clientFor({ ...live, credentialKey: 'cluster:org1' });
  ok(r2.source === 'cluster' && r2.values.clientId === 'org1.apps.googleusercontent.com', 'clientFor(cluster:org1) = the preset, even with a custom credential lying on the record (the KEY decides)');
  const r3 = eng.clientFor({ ...live, credentialKey: 'cluster:gone' });
  ok(r3.source === 'none' && r3.whyCode === 'preset-gone' && r3.whyParams.key === 'gone', 'clientFor(cluster:gone) = none, preset-gone naming `gone`');
  const r4 = eng.clientFor({ ...live, credential: null });
  ok(r4.source === 'none' && r4.whyCode === 'custom-missing', 'clientFor(custom) with no credential on the record = none, custom-missing — never a preset');
  // CONTROL 1: a copy without the custom rung cannot serve the account
  const ENG1 = patchedEngine([["      if (row && row.bindsPerAccount && k === CUSTOM_KEY) return customClientOf(rec, row, CUSTOM_KEY);\n", '']]);
  const d1 = path.join(ROOT, 'eng1'); fs.mkdirSync(d1, { recursive: true });
  const eng1 = ENG1.create({ dataDir: d1, env: {}, now, broadcast: () => {}, integrations, fetch: v.fetchFn, log: quiet , ...FAST_PACE });
  engines.push(eng1);
  const c1 = await threw(() => eng1.connect('gmail', { credentialKey: 'custom', credential: { appId: CUSTOM_ID, appSecret: CUSTOM_SECRET }, newAccount: true }));
  ok(gateOf(c1) && (c1.code === 'needs-credentials' || c1.code === 'auth-expired') && verdictOf(/unknown credential key 'custom'/.test(c1.message)), 'CONTROL: a copy with no custom rung sends the adapter to the store, which knows no `custom` — the consent cannot begin', c1 && c1.message);
  eng1.stop();
  // CONTROL 2: a copy that stores the plaintext is SEEN by the disk check
  const ENG2 = patchedEngine([
    ['    return { appId: v.values[cf.idKey] || \'\', appSecretEnc: box.enc(v.values[cf.secretKey]) };', '    return { appId: v.values[cf.idKey] || \'\', appSecretEnc: v.values[cf.secretKey] };'],
    ['    try { secret = box.dec(c.appSecretEnc); }\n', '    try { secret = c.appSecretEnc; }\n'],   // …and reads it back unopened, so the copy runs end to end
  ]);
  const d2 = path.join(ROOT, 'eng2'); fs.mkdirSync(d2, { recursive: true });
  const eng2 = ENG2.create({ dataDir: d2, env: {}, now, broadcast: () => {}, integrations, fetch: v.fetchFn, log: quiet , ...FAST_PACE });
  engines.push(eng2);
  await eng2.connect('gmail', { credentialKey: 'custom', credential: { appId: CUSTOM_ID, appSecret: CUSTOM_SECRET }, newAccount: true });
  ok(verdictOf(rawDisk(d2).includes(CUSTOM_SECRET)), 'CONTROL: a copy that skips the seal writes the plaintext — the disk check above would be red');
  eng2.oauth.stopAll(); eng2.stop();
}

// ── ⑥ the transient consent: the record exists only at connect ──
console.log('⑥ the transient consent');
let idD = null;
{
  const count0 = eng.adapterRecords().adapters.length;
  const disk0 = rawDisk(engDir);
  const st = await eng.startOAuth({ kind: 'gmail', clientPreset: 'org1' });
  ok(gateOf(st.flowId) && gateOf(st.url) && new URL(st.url).searchParams.get('client_id') === 'org1.apps.googleusercontent.com' && st.credentialKey === 'cluster:org1', 'start {kind, clientPreset} begins a consent under THAT client and answers {flowId, url}');
  ok(eng.adapterRecords().adapters.length === count0 && rawDisk(engDir) === disk0 && !eng.digest().adapters.some((a) => /^pending:/.test(a.id)), 'NO record exists yet — not live, not on disk, not in the digest');
  const s0 = eng.oauthStatus(st.flowId);
  ok(s0.running === true && s0.done === false && s0.token === null, 'status: running, no token yet');
  const early = await threw(() => eng.connect('gmail', { flowId: st.flowId }));
  ok(gateOf(early) && early.code === 'flow-not-done' && early.status === 409, 'connect before the sign-in finished is 409 flow-not-done by name');
  await land(st.flow, 'c-d');
  const s1 = eng.oauthStatus();   // no flowId = the latest (the storage block's status poll)
  ok(s1.done === true && s1.ok === true && s1.token === st.flowId && s1.user === 'member.d@example.com' && s1.flowId === st.flowId, 'status after the loopback landed: done, ok, `token` = the FLOW ID (the handle the shared block writes into its field), the signed-in user', JSON.stringify(s1));
  ok(eng.adapterRecords().adapters.length === count0 && rawDisk(engDir) === disk0, 'still NO record after the sign-in — only Connect creates it');
  const mism = await threw(() => eng.connect('gmail', { flowId: st.flowId, credentialKey: 'cluster:channels' }));
  ok(gateOf(mism) && mism.code === 'flow-client-mismatch' && mism.status === 400, 'connect naming ANOTHER client than the sign-in ran under is 400 flow-client-mismatch (a token is bound to its client)', mism && mism.message);
  const wrongKind = await threw(() => eng.connect('lark', { flowId: st.flowId }));
  ok(gateOf(wrongKind) && wrongKind.code === 'flow-kind-mismatch', 'a Gmail sign-in cannot connect a Lark account');
  const c = await eng.connect('gmail', { flowId: st.flowId, name: 'Work mail', options: { query: 'label:work' }, credentialKey: 'cluster:org1' });
  idD = c.adapter.id;
  const recD = diskOf(engDir).find((r) => r.id === idD);
  ok(gateOf(recD) && recD.credentialKey === 'cluster:org1' && recD.label === 'Work mail' && recD.options.query === 'label:work' && gateOf(recD.auth.tokenEnc) && recD.auth.user === 'member.d@example.com', 'connect {flowId} CREATES the record: the flow\'s client, the dialog\'s name and options, the token that flow minted (sealed)');
  ok(c.adapter.auth.state === 'connected' && c.adapter.auth.tokenHeld === true, 'and it is connected at once — no second consent');
  const again = await threw(() => eng.connect('gmail', { flowId: st.flowId }));
  ok(gateOf(again) && again.code === 'no-flow' && again.status === 404, 'the flow is TAKEN once: a second connect with it is 404 no-flow');
  // a custom client through the transient flow + the PASTE-BACK path
  const st2 = await eng.startOAuth({ kind: 'gmail', clientId: CUSTOM_ID, clientSecret: CUSTOM_SECRET2 });
  ok(new URL(st2.url).searchParams.get('client_id') === CUSTOM_ID && st2.credentialKey === 'custom', 'start {clientId, clientSecret} = a custom client (the storage dialog\'s spelling)');
  const cu = new URL(st2.url);
  const bad = await threw(() => eng.oauthCallback({ url: `http://127.0.0.1:1/?state=wrong&code=c-e`, flowId: st2.flowId }));
  ok(gateOf(bad) && bad.status === 400 && verdictOf(/state mismatch/.test(bad.message)), 'a pasted URL with another state is refused 400 (the loopback\'s state check, verbatim)', bad && bad.message);
  const pb = await eng.oauthCallback({ url: `http://127.0.0.1:1/?state=${cu.searchParams.get('state')}&code=c-e` });
  ok(pb.ok === true && pb.token === st2.flowId && pb.user === 'member.e@example.com', 'paste-back (no flowId = the latest) completes the sign-in and answers the flow handle', JSON.stringify(pb));
  const c2 = await eng.connect('gmail', { flowId: st2.flowId, credentialKey: 'custom', credential: { appId: CUSTOM_ID, appSecret: CUSTOM_SECRET2 } });
  const recE = diskOf(engDir).find((r) => r.id === c2.adapter.id);
  ok(recE.credentialKey === 'custom' && chBox.dec(recE.credential.appSecretEnc) === CUSTOM_SECRET2 && !rawDisk(engDir).includes(CUSTOM_SECRET2), 'connect with the SAME custom client the flow ran under creates a custom account, the secret sealed');
  await eng.remove(c2.adapter.id);
  // CONTROL: the pre-r4 record-first path mints the record BEFORE any consent
  const count1 = eng.adapterRecords().adapters.length;
  const legacy = await eng.connect('gmail', { clientPreset: 'org1', newAccount: true });
  ok(eng.adapterRecords().adapters.length === count1 + 1 && legacy.adapter.auth.tokenHeld === false, 'CONTROL: the record-first path (no flowId) holds a token-less record while its consent runs — what the transient flow exists to avoid');
  await eng.cancelAuth(legacy.adapter.id); await eng.remove(legacy.adapter.id);
}

// ── ⑦ re-authorize with another client REBINDS (the mount semantics) ──
console.log('⑦ re-authorize = rebind');
{
  ok(rowOf(eng, idA).auth.tokenHeld === true && rowOf(eng, idA).credentialKey === 'cluster:org1', 'fixture: A holds a token under org1');
  const r = await eng.reauthorize(idA, { credentialKey: 'cluster:channels' });
  ok(r.rebind === true && gateOf(r.flow) && new URL(r.flow.consentUrl).searchParams.get('client_id') === 'ch.apps.googleusercontent.com', 'a different client on a HELD token is NOT refused: the consent runs under the NEW client (`rebind:true`)', JSON.stringify({ rebind: r.rebind }));
  ok(rowOf(eng, idA).credentialKey === 'cluster:org1' && gateOf(rowOf(eng, idA).flow) && rowOf(eng, idA).flow.running === true && diskOf(engDir).find((x) => x.id === idA).credentialKey === 'cluster:org1', 'until that consent lands A keeps org1 (live and on disk) and its row shows the running flow');
  clock += 3600e3; v.calls.length = 0;
  await eng.pass(idA, { force: true });
  ok(v.tokenCalls().find((c) => c.form.refresh_token === '1//ra')?.form.client_id === 'org1.apps.googleusercontent.com', 'a refresh WHILE the rebind is pending still carries org1 — the token is never sent to a client it was not issued under');
  await land(r.flow, 'c-a');
  const disk = diskOf(engDir).find((x) => x.id === idA);
  ok(disk.credentialKey === 'cluster:channels' && disk.auth.user === 'member.a@example.com' && rowOf(eng, idA).auth.state === 'connected', 'the consent landed: client AND token replaced together (cluster:channels, member.a)');
  clock += 3600e3; v.calls.length = 0;
  await eng.pass(idA, { force: true });
  ok(v.tokenCalls().find((c) => c.form.refresh_token === '1//ra')?.form.client_id === 'ch.apps.googleusercontent.com', 'the next refresh carries the NEW client');
  // a failed rebind changes nothing
  const r2 = await eng.reauthorize(idA, { credentialKey: 'custom', credential: { appId: CUSTOM_ID, appSecret: CUSTOM_SECRET } });
  await land(r2.flow, 'c-unknown');
  const d2 = diskOf(engDir).find((x) => x.id === idA);
  ok(d2.credentialKey === 'cluster:channels' && !d2.credential && verdictOf(/invalid_grant|failed/.test(rowOf(eng, idA).lastAuthError || '')), 'a consent that FAILS under the new client changes nothing: the account keeps cluster:channels and says why (lastAuthError)', JSON.stringify({ key: d2.credentialKey, err: rowOf(eng, idA).lastAuthError }));
  const same = await eng.reauthorize(idA, {});
  ok(!same.rebind && gateOf(same.flow) && new URL(same.flow.consentUrl).searchParams.get('client_id') === 'ch.apps.googleusercontent.com', 'no client named = the account\'s own consent, not a rebind');
  await eng.cancelAuth(idA);
  const e = await threw(() => eng.reauthorize(idA, { credentialKey: 'cluster:nope' }));
  ok(gateOf(e) && e.code === 'unknown-credential' && rowOf(eng, idA).credentialKey === 'cluster:channels', 'an unknown key on reauthorize is still refused and nothing moves');
  // PRE-FIX CONTROL: the base engine refused this verb by name
  const PRE = preR4Engine();
  if (!PRE) console.log(`  … SKIP the pre-r4 control (git history for ${PRE_R4} not present — a shallow clone)`);
  else {
    const dp = path.join(ROOT, 'engp'); fs.mkdirSync(dp, { recursive: true });
    const vp = mkVendor();
    const ep = PRE.create({ dataDir: dp, env: {}, now, broadcast: () => {}, integrations, fetch: vp.fetchFn, log: quiet , ...FAST_PACE });
    engines.push(ep);
    const Ap = await consent(ep, 'gmail', { credentialKey: 'cluster:org1' }, 'c-a');
    const pe = await threw(() => ep.reauthorize(Ap.id, { credentialKey: 'cluster:channels' }));
    ok(gateOf(pe) && pe.code === 'credential-bound', 'PRE-FIX CONTROL: the pre-r4 engine refused the client switch (`credential-bound`) — r4 makes it a re-authorization');
    ok(typeof ep.startOAuth !== 'function' && typeof ep.duplicate !== 'function' && typeof ep.remove !== 'function', 'PRE-FIX CONTROL: the pre-r4 engine has no transient consent, no duplicate, no remove');
    ep.oauth.stopAll(); ep.stop();
  }
}

// ── ⑧ duplicate: exactly DUPLICATE_FIELDS, never the token/refresh overrides/assignments/reach/log ──
console.log('⑧ duplicate');
{
  // shape the source: the custom account C, with options, a push claim, a sender line, a tracked conversation, an assignment and a reach grant
  await eng.setOptions(idC, { query: 'label:important' });
  await eng.setPush(idC, { claimedExclusive: 'exclusive' });
  await eng.setSenderHonesty(idC, true);
  await eng.refresh(idC, 'thr_c');
  await eng.setRefresh(idC, 'thr_c', 60);
  await eng.setAssignment(idC, 'thr_c', { principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, mode: 'all' });
  await eng.setReach(idC, 'thr_c', { principal: { kind: 'agent', id: 'agent-2' }, level: 'visible' });
  const src = eng.adapterRecords().adapters.find((r) => r.id === idC);
  ok(gateOf(src.auth.tokenEnc) && src.options.query === 'label:important' && src.push.claimedExclusive === 'exclusive' && src.senderHonestyLine === true, 'fixture: the source holds a token, a query, a push claim, a sender line');
  const r = await eng.duplicate(idC);
  const dup = eng.adapterRecords().adapters.find((x) => x.id === r.adapter.id);
  ok(gateOf(r.adapter) && gateOf(/^gmail:[0-9a-f]{8}$/.test(dup.id)) && dup.id !== idC && dup.label === 'Custom mail (copy)', `a NEW account (${dup.id}) named '<name> (copy)'`);
  // TABLE-DRIVEN: every field of the copy is either declared (then = the source's) or the blank record's
  const blank = eng.blankRecord('gmail');
  const declared = new Set(ENG.DUPLICATE_FIELDS.flatMap((f) => f.paths));
  const getP = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  const keys = new Set([...Object.keys(blank), ...Object.keys(dup)]);
  const offenders = [];
  for (const k of keys) {
    if (k === 'id' || k === 'label') continue;
    const sub = [...declared].filter((p) => p === k || p.startsWith(k + '.'));
    if (!sub.length) { if (JSON.stringify(dup[k]) !== JSON.stringify(blank[k])) offenders.push(`${k}: ${JSON.stringify(dup[k])} ≠ blank ${JSON.stringify(blank[k])}`); continue; }
    if (sub.includes(k)) {
      if (k === 'credential') continue;   // compared opened below (RE-SEALED: the ciphertext differs by design)
      if (JSON.stringify(dup[k]) !== JSON.stringify(src[k])) offenders.push(`${k}: ${JSON.stringify(dup[k])} ≠ source`);
      continue;
    }
    const expect = JSON.parse(JSON.stringify(blank[k]));
    for (const p of sub) { const leaf = p.slice(k.length + 1); expect[leaf] = getP(src, p); }
    if (JSON.stringify(dup[k]) !== JSON.stringify(expect)) offenders.push(`${k}: ${JSON.stringify(dup[k])} ≠ blank+declared ${JSON.stringify(expect)}`);
  }
  ok(!offenders.length, `every field of the copy is the source's where DUPLICATE_FIELDS declares it (${[...declared].join(', ')}) and the blank record's everywhere else`, offenders.join(' | '));
  ok(dup.credential.appId === CUSTOM_ID && dup.credential.appSecretEnc !== src.credential.appSecretEnc && chBox.dec(dup.credential.appSecretEnc) === CUSTOM_SECRET, 'the custom client is copied RE-SEALED: a fresh ciphertext that opens to the same secret');
  // …and NEVER the five
  const ix = eng.store.index.snapshot().conversations;
  const never = {
    token: !dup.auth.tokenEnc && !dup.auth.user,
    refresh: !Object.values(ix).some((en) => en && en.adapterId === dup.id),
    // lane grants-unify: access, notification and reach are rows of THE grants store — none names the copy
    access: !Object.values(ix).some((en) => en && en.adapterId === dup.id && ((en.watchers || []).length || en.assignment)) && !['channel-reach', 'channel-watch'].some((d) => storeOf(engDir).rowsOfDoor(d).some((r) => String(r.resource).startsWith(`conversation:${dup.id}/`) || String(r.resource).startsWith(`account:${dup.id}`))),
    reach: !storeOf(engDir).rowsOfDoor('channel-reach').some((r) => String(r.resource).includes(dup.id)),
    log: !fs.existsSync(path.join(engDir, 'channels', 'msgs', dup.id.replace(':', '%3a'))) && JSON.stringify(dup.state) === '{}' && dup.lastPass === null,
  };
  ok(ENG.DUPLICATE_NEVER.map((n) => n.key).join() === 'token,refresh,access,reach,log' && verdictOf(Object.values(never).every(Boolean)), `the copy carries NO token, refresh override, access grant / notification, reach grant, log or cursor (${JSON.stringify(never)})`);
  ok(r.adapter.auth.tokenHeld === false && r.adapter.auth.state !== 'connected' && r.adapter.credentialKey === 'custom' && r.adapter.customClient.appId === CUSTOM_ID, 'the answer is an UNAUTHORIZED account under the copied client');
  ok(gateOf(ix[`${idC}/thr_c`]) && ((storeOf(engDir).rowsFor('channel-reach', `conversation:${idC}/thr_c`)[0] || { to: [] }).to.length === 1) && (ix[`${idC}/thr_c`].watchers || []).length === 1 && gateOf(ix[`${idC}/thr_c`].refresh) && ix[`${idC}/thr_c`].refresh.every === 60, 'the source is untouched (its refresh override, its access row and its notification stay)');
  const own = await eng.reauthorize(dup.id, {});
  ok(gateOf(own.flow) && new URL(own.flow.consentUrl).searchParams.get('client_id') === CUSTOM_ID, 'the copy consents on its own, under the copied client');
  await eng.cancelAuth(dup.id);
  const named = await eng.duplicate(idC, { name: '  Second\u0000 mailbox  ' });
  ok(named.adapter.label === 'Second mailbox', 'a given name is used (control characters and extra whitespace cleaned)');
  const bi = await threw(() => eng.duplicate('nope'));
  ok(gateOf(bi) && bi.code === 'no-such-adapter' && bi.status === 404, 'duplicating an unknown id is 404 no-such-adapter');
  // CONTROL: a copy that also carries the token is SEEN
  const ENG3 = patchedEngine([["        case 'filters': dup.options = { ...(src.options || {}) }; break;", "        case 'filters': dup.options = { ...(src.options || {}) }; dup.auth = { ...(src.auth || {}) }; break;"]]);
  const d3 = path.join(ROOT, 'eng3'); fs.mkdirSync(d3, { recursive: true });
  fs.mkdirSync(path.join(d3, 'channels'), { recursive: true });
  fs.copyFileSync(path.join(engDir, 'channels', 'adapters.json'), path.join(d3, 'channels', 'adapters.json'));
  fs.copyFileSync(path.join(engDir, ENG.KEY_FILE), path.join(d3, ENG.KEY_FILE));
  const eng3 = ENG3.create({ dataDir: d3, env: {}, now, broadcast: () => {}, integrations, fetch: v.fetchFn, log: quiet , ...FAST_PACE });
  engines.push(eng3);
  const r3 = await eng3.duplicate(idC);
  ok(verdictOf(eng3.adapterRecords().adapters.find((x) => x.id === r3.adapter.id).auth.tokenEnc), 'CONTROL: a copy that also copies `auth` hands the duplicate the token — the NEVER check above would be red');
  eng3.stop();
  await eng.remove(named.adapter.id);
  await eng.remove(dup.id);
}

// ── ⑨ remove: refused by name while referenced; disconnect ignores references ──
console.log('⑨ remove');
{
  // C is referenced by: the assignment on thr_c, an ADAPTER-scoped reach grant, an unsettled proposal; a settled proposal and an agent group are not references
  // lane grants-unify: an ACCOUNT-scoped reach row is a row of THE grants store (`account:<id>#user`)
  ok(verdictOf(storeOf(engDir).set('channel-reach', `account:${idC}#user`, { to: [{ kind: 'conversation', key: 'agent-9', name: 'Scout', level: 'visible' }], except: [] }, 'fixture').ok), 'fixture: an account-scoped reach row');
  await eng.store.outbox.update((ob) => {
    ob.proposals['p-open'] = { id: 'p-open', adapterId: idC, convId: 'thr_c', key: `${idC}/thr_c`, state: 'awaiting-approval', text: 'hi', at: now(), updatedAt: now() };
    ob.proposals['p-sent'] = { id: 'p-sent', adapterId: idC, convId: 'thr_c', key: `${idC}/thr_c`, state: 'sent', text: 'hi', at: now(), updatedAt: now() };
  });
  const CIDS = ['e2e00000-0000-4000-8000-00000000a001', 'e2e00000-0000-4000-8000-00000000a002'];
  const groups = createGroups({ store: eng.store, now, broadcast: () => {}, log: quiet, roster: () => [{ cid: CIDS[0], name: 'Worker', groups: [] }, { cid: CIDS[1], name: 'Scout', groups: [] }] });
  const g = await groups.create({ by: 'user', name: `about ${idC}`, members: CIDS, quiet: true });
  ok(gateOf(g) && verdictOf(g.ok), 'fixture: an agent group exists (it references agent sessions, never a channel account)', JSON.stringify(g && g.error));
  const refs = eng.referencesOf(idC);
  const kinds = refs.map((x) => x.kind).sort().join();
  ok(kinds === 'access,outbox,reach', `referencesOf names exactly the access row (its notification rides it), the adapter-scoped reach grant and the UNSETTLED proposal (${kinds}) — the conversation-scoped user grant, the settled proposal and the agent group are not references`, JSON.stringify(refs));
  ok(refs.find((x) => x.kind === 'access').principal.name === 'Worker' && refs.find((x) => x.kind === 'reach').principal.id === 'agent-9' && refs.find((x) => x.kind === 'outbox').id === 'p-open', 'each reference is NAMED: who is assigned, who holds the grant, which proposal');
  const e = await threw(() => eng.remove(idC));
  ok(gateOf(e) && e.status === 409 && e.code === 'account-referenced' && e.detail.refs.length === 3 && gateOf(/1 access grant, 1 reach grant, 1 outbox proposal/.test(e.message)) && verdictOf(/Disconnect only drops the token/.test(e.message)), 'remove is 409 account-referenced naming each kind and the remedy', e && e.message);
  ok(gateOf(eng.adapterRecords().adapters.some((x) => x.id === idC)) && verdictOf(diskOf(engDir).some((x) => x.id === idC)), 'the refused account is intact, live and on disk');
  const dc = await eng.disconnect(idC);
  ok(dc.ok === true && !dc.removed && gateOf(rowOf(eng, idC)) && rowOf(eng, idC).auth.tokenHeld === false && eng.referencesOf(idC).length === 3, 'Disconnect IGNORES references: the token is dropped, the record and every reference stay');
  // release them
  await eng.setAssignment(idC, 'thr_c', null);
  storeOf(engDir).remove('channel-reach', `account:${idC}#user`, 'fixture');
  await eng.store.outbox.update((ob) => { ob.proposals['p-open'].state = 'rejected'; });
  ok(eng.referencesOf(idC).length === 0, 'released: no reference left');
  const rm = await eng.remove(idC);
  ok(gateOf(rm.ok) && gateOf(rm.removed) && !eng.adapterRecords().adapters.some((x) => x.id === idC) && !diskOf(engDir).some((x) => x.id === idC) && !Object.keys(eng.store.index.snapshot().conversations).some((k) => k.startsWith(idC + '/')), 'unreferenced ⇒ the record and its index rows are gone');
  ok(gateOf(rowOf(eng, idA)) && gateOf(rowOf(eng, idB)) && verdictOf(eng.digest().conversations.some((c) => c.adapterId === idA)), 'the other accounts and their conversations are untouched');
  // the FIRST account (id === kind) is removable too — no special case left; a further account's disconnect keeps its record
  const dB = await eng.disconnect(idB);
  ok(!dB.removed && gateOf(eng.adapterRecords().adapters.some((x) => x.id === idB)) && rowOf(eng, idB).credentialKey === 'cluster:channels', 'a FURTHER account\'s Disconnect keeps its record and client (the pre-r4 "disconnect removes it" special case is gone)');
  // CONTROL: a copy whose reference check answers nothing removes a referenced account
  await eng.refresh(idA, 'thr_a');
  await eng.setAssignment(idA, 'thr_a', { principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, mode: 'all' });
  const ENG4 = patchedEngine([['    const refs = referencesOf(rec.id);\n', '    const refs = [];\n']]);
  const d4 = path.join(ROOT, 'eng4'); fs.mkdirSync(path.join(d4, 'channels'), { recursive: true });
  // item 7 (store-writer follow-up): THE COPY IS THE STATE AFTER THE ACT. The assignment answered once its act was in the
  // acts journal; index.json follows at the writer's pace — so every store under the data dir is written first (the
  // owner's flush, one left unwritten named). WHO is assigned is a row of the grants store (grants.json, lane
  // grants-unify), so it is copied too: without it the copy held no reference at all, and this CONTROL removed an
  // UNASSIGNED account — it could not go red for anything.
  const at4 = path.resolve(engDir) + path.sep;
  const left4 = require(path.join(REPO, 'src/store-writer.js')).storeWriter().flushSync(null, { budgetMs: 10000, only: (s) => path.resolve(String(s.file)).startsWith(at4) }).left.map((x) => `NOT LANDED: ${x.name || '?'} ${path.relative(engDir, String(x.file || ''))} (${x.why})`);
  // 2.369.429's proof (主开发 r7449 (A)): the index is copied WITH its own companion journal (the store's COMPANIONS: index.json →
  // index-acts.ndjson) — since B-f37d A3 a removal writes one journal line, never index.json whole, so a row born by acts lives there
  for (const f of ['channels/adapters.json', 'channels/index.json', 'channels/index-acts.ndjson', 'grants.json']) if (fs.existsSync(path.join(engDir, f))) fs.copyFileSync(path.join(engDir, f), path.join(d4, f));
  const eng4 = ENG4.create({ dataDir: d4, env: {}, now, broadcast: () => {}, integrations, fetch: v.fetchFn, log: quiet , ...FAST_PACE });
  engines.push(eng4);
  // item 7 (store-writer follow-up): THE REFERENCE CHECK — the copy's own reader (the patch removes only remove()'s call
  // of it) names thr_a's access row BEFORE the copy removes the account: the control's premise, read off the copied files
  const refs4 = eng4.referencesOf(idA);
  const assigned4 = refs4.some((x) => x.kind === 'access' && x.convId === 'thr_a');
  const r4 = await threw(() => eng4.remove(idA));
  ok(!left4.length && gateOf(assigned4) && !r4 && !eng4.adapterRecords().adapters.some((x) => x.id === idA), `CONTROL: a copy with no reference check removes an ASSIGNED account (the copy's own reader names ${refs4.map((x) => `${x.kind} ${x.convId || x.key || x.id || ''}`).join(', ') || 'NO reference'}) — the defect the refusal exists for`, [...left4, ...(assigned4 ? [] : ['the copied state holds no access row on thr_a'])].join('; '));
  eng4.stop();
  ok((await threw(() => eng.remove(idA))).code === 'account-referenced', 'and the real engine refuses the same removal');
  await eng.setAssignment(idA, 'thr_a', null);
  // PRE-FIX CONTROL: the base engine's disconnect removed a further account
  const PRE = preR4Engine();
  if (PRE) {
    const dp = path.join(ROOT, 'engq'); fs.mkdirSync(dp, { recursive: true });
    const vp = mkVendor();
    const ep = PRE.create({ dataDir: dp, env: {}, now, broadcast: () => {}, integrations, fetch: vp.fetchFn, log: quiet , ...FAST_PACE });
    engines.push(ep);
    await consent(ep, 'gmail', { credentialKey: 'cluster:org1' }, 'c-a');
    const Bp = await consent(ep, 'gmail', { credentialKey: 'cluster:channels', newAccount: true }, 'c-b');
    const out = await ep.disconnect(Bp.id);
    ok(out.removed === true && !ep.adapterRecords().adapters.some((x) => x.id === Bp.id), 'PRE-FIX CONTROL: the pre-r4 disconnect REMOVED a further account (with no reference check) — r4 splits the two verbs');
    ep.oauth.stopAll(); ep.stop();
  }
}

// ── ⑩ the routes ──
console.log('⑩ the routes');
{
  const express = require(path.join(REPO, 'node_modules/express'));
  routes.setup({ getEngine: () => eng });
  const app = express(); app.use(express.json()); app.use(routes.router);
  const PORT = await freePort();
  const server = http.createServer(app);
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  const bodies = [];
  const api = (method, p, body) => new Promise((resolve) => {
    const req = http.request({ host: '127.0.0.1', port: PORT, method, path: p, headers: { 'Content-Type': 'application/json' } }, (res) => { let b = ''; res.on('data', (c) => { b += c; }); res.on('end', () => { let j = null; try { j = JSON.parse(b); } catch {} if (!p.endsWith('/config')) bodies.push(b); resolve({ status: res.statusCode, body: j, raw: b }); }); });
    req.on('error', (e) => resolve({ status: 0, body: null, raw: String(e.message) }));
    req.end(body === undefined ? undefined : JSON.stringify(body));
  });
  // the account dialog's sign-in, the storage block's shapes
  const s1 = await api('POST', '/api/channels/oauth/start', { backend: 'gmail', clientId: CUSTOM_ID, clientSecret: CUSTOM_SECRET });
  ok(s1.status === 200 && gateOf(s1.body.flowId) && new URL(s1.body.url).searchParams.get('client_id') === CUSTOM_ID, 'POST /api/channels/oauth/start {backend, clientId, clientSecret} → {flowId, url} (the storage block\'s body spelling)', s1.raw.slice(0, 200));
  const s2 = await api('GET', '/api/channels/oauth/status');
  ok(s2.status === 200 && s2.body.flowId === s1.body.flowId && s2.body.running === true && s2.body.token === null, 'GET /api/channels/oauth/status (declared before the conversation route) → running, no token', s2.raw.slice(0, 200));
  const cb0 = await api('POST', '/api/channels/oauth/callback', { url: 'http://127.0.0.1:1/?state=nope&code=c-b' });
  ok(cb0.status === 400 && verdictOf(/state mismatch/.test(cb0.body.error)), 'POST callback with a foreign state → 400 by name', cb0.raw);
  const cu = new URL(s1.body.url);
  const cb = await api('POST', '/api/channels/oauth/callback', { url: `http://127.0.0.1:1/?state=${cu.searchParams.get('state')}&code=c-b`, flowId: s1.body.flowId });
  ok(cb.status === 200 && cb.body.ok === true && cb.body.token === s1.body.flowId, 'POST callback (paste-back) → ok + the flow handle', cb.raw);
  const cn = await api('POST', '/api/channels/adapters/gmail/connect', { flowId: s1.body.flowId, name: 'Route mail', credentialKey: 'custom', credential: { appId: CUSTOM_ID, appSecret: CUSTOM_SECRET } });
  const idR = cn.body && cn.body.adapter && cn.body.adapter.id;
  ok(cn.status === 200 && gateOf(idR) && cn.body.adapter.credentialKey === 'custom' && cn.body.adapter.label === 'Route mail' && cn.body.adapter.auth.tokenHeld === true, 'POST connect {flowId, name, the same custom client} creates the connected account', cn.raw.slice(0, 200));
  const cn2 = await api('POST', '/api/channels/adapters/gmail/connect', { flowId: s1.body.flowId });
  ok(cn2.status === 404 && cn2.body.code === 'no-flow', 'a taken flow is 404 no-flow');
  // D3: the owner-only config is the Edit prefill — the secret only as HELD (lane ui-controls-and-bugs, THE WRITE-ONLY LAW); nothing carries it
  const cfg = await api('GET', `/api/channels/adapters/${encodeURIComponent(idR)}/config`);
  ok(cfg.status === 200 && cfg.body.config.client.appId === CUSTOM_ID && cfg.body.config.client.secretSet === true && !('appSecret' in cfg.body.config.client) && !JSON.stringify(cfg.body).includes(CUSTOM_SECRET) && cfg.body.config.presets.length === 2, 'GET /adapters/:id/config (owner-only, D3) says the custom secret is held — never its bytes (the write-only law, as the storage config)');
  // edits in place
  const pl = await api('PUT', `/api/channels/adapters/${encodeURIComponent(idR)}`, { label: 'Renamed mail' });
  ok(pl.status === 200 && pl.body.label === 'Renamed mail' && rowOf(eng, idR).label === 'Renamed mail', 'PUT {label} renames the account');
  const ps = await api('PUT', `/api/channels/adapters/${encodeURIComponent(idR)}`, { credential: { appId: CUSTOM_ID, appSecret: CUSTOM_SECRET2 } });
  ok(ps.status === 200 && ps.body.customClient.secretSet === true && !('secretMasked' in ps.body.customClient) && !JSON.stringify(ps.body).includes(CUSTOM_SECRET2.slice(-6)) && chBox.dec(diskOf(engDir).find((x) => x.id === idR).credential.appSecretEnc) === CUSTOM_SECRET2, 'PUT {credential} with the SAME id replaces the secret in place (sealed; the answer says held — no tail, the write-only law)');
  const pi = await api('PUT', `/api/channels/adapters/${encodeURIComponent(idR)}`, { credential: { appId: 'other.apps.googleusercontent.com', appSecret: CUSTOM_SECRET2 } });
  ok(pi.status === 409 && pi.body.code === 'client-change-needs-reauth' && verdictOf(/Re-authorize/.test(pi.body.error)), 'PUT {credential} with ANOTHER id is 409 client-change-needs-reauth (switching the client is a re-authorization)', pi.raw);
  const ra = await api('POST', `/api/channels/adapters/${encodeURIComponent(idR)}/reauthorize`, { clientPreset: 'org1' });
  ok(ra.status === 200 && ra.body.rebind === true && new URL(ra.body.flow.consentUrl).searchParams.get('client_id') === 'org1.apps.googleusercontent.com', 'POST reauthorize {clientPreset} = a rebind under the preset', ra.raw.slice(0, 200));
  await eng.cancelAuth(idR);
  // duplicate + remove
  const du = await api('POST', `/api/channels/adapters/${encodeURIComponent(idR)}/duplicate`, { name: 'Route copy' });
  ok(du.status === 200 && du.body.adapter.label === 'Route copy' && du.body.adapter.auth.tokenHeld === false && du.body.adapter.credentialKey === 'custom', 'POST duplicate {name} → {adapter} unauthorized under the copied client', du.raw.slice(0, 200));
  await eng.refresh(idR, 'thr_b');
  await eng.setAssignment(idR, 'thr_b', { principal: { kind: 'agent', id: 'agent-3', name: 'Helper' }, mode: 'all' });
  const dl = await api('DELETE', `/api/channels/adapters/${encodeURIComponent(idR)}`);
  ok(dl.status === 409 && dl.body.code === 'account-referenced' && dl.body.detail.refs.length === 1 && dl.body.detail.refs[0].kind === 'access' && dl.body.detail.refs[0].principal.name === 'Helper', 'DELETE a referenced account → 409 account-referenced with detail.refs naming the access row', dl.raw);
  const dd = await api('DELETE', `/api/channels/adapters/${encodeURIComponent(du.body.adapter.id)}`);
  ok(dd.status === 200 && dd.body.removed === true && !eng.adapterRecords().adapters.some((x) => x.id === du.body.adapter.id), 'DELETE an unreferenced account → removed');
  const d404 = await api('DELETE', '/api/channels/adapters/gmail%3Anope');
  ok(d404.status === 404 && d404.body.code === 'no-such-adapter', 'DELETE an unknown id → 404');
  const dg = await api('GET', '/api/channels');
  // the 2.369.204 integration: slack-core adds Slack to the dialog's kinds (Lark, Gmail, Slack)
  ok(dg.status === 200 && dg.body.kinds.length === 3 && verdictOf(dg.body.kinds.some((k) => (k && (k.kind || k.id || k)) === 'slack')), 'GET /api/channels carries the dialog\'s `kinds` (Lark, Gmail, Slack)', dg.body.kinds);
  ok(!bodies.some((b) => b.includes(CUSTOM_SECRET) || b.includes(CUSTOM_SECRET2)), `NO route answer but the owner-only config carries a custom secret (${bodies.length} bodies checked)`);
  ok(!frames.some((f) => JSON.stringify(f).includes(CUSTOM_SECRET) || JSON.stringify(f).includes(CUSTOM_SECRET2)) && !logLines.some((l) => l.includes(CUSTOM_SECRET) || l.includes(CUSTOM_SECRET2)), 'no broadcast frame and no log line ever carried one');
  await eng.setAssignment(idR, 'thr_b', null);
  await new Promise((r) => server.close(r));
}

// ── ⑪ the Lark keyed rung: the keyed JSON env, the key read LIVE off the record ──
console.log('⑪ lark');
{
  const env = { VIBESPACE_INTEGRATIONS: JSON.stringify([
    { id: 'lark', key: 'tA', label: 'Tenant A', values: { appId: 'cli_fixture000a', appSecret: 'fs-a' } },
    { id: 'lark', key: 'tB', label: 'Tenant B', values: { appId: 'cli_fixture000b', appSecret: 'fs-b' } },
  ]) };
  const s2 = STORE.create({ dataDir: path.join(ROOT, 'store-lark'), env, now, broadcast: () => {}, log: quiet });
  const d = s2.resolveIntegration('lark');
  ok(d.source === 'none' && d.whyCode === 'ambiguous' && d.credentialKey === null, 'two tenants: the row\'s keyless pick is ambiguous and names no key');
  const b = s2.resolveIntegration('lark', { credentialKey: 'cluster:tB' });
  ok(b.source === 'cluster' && b.values.appId === 'cli_fixture000b' && b.clusterLabel === 'Tenant B' && b.credentialKey === 'cluster:tB', '`cluster:tB` resolves tenant B by key through the keyed JSON entries');
  ok(JSON.stringify(s2.presetsFor('lark')) === JSON.stringify([{ key: 'tA', label: 'Tenant A' }, { key: 'tB', label: 'Tenant B' }]) && s2.offeredCredentials('lark').map((o) => o.key).join() === 'cluster:tA,cluster:tB', 'Lark presets from the store\'s env reader, key + label only; no `own`');
  const calls = [];
  const fetchFn = async (url, init = {}) => {
    const u = new URL(String(url));
    let body = null; try { body = init.body ? JSON.parse(String(init.body)) : null; } catch {}
    calls.push({ host: u.hostname, path: u.pathname, body });
    if (u.pathname === '/open-apis/authen/v2/oauth/token') return jsonRes({ code: 0, access_token: 'ua-2', expires_in: 7200, refresh_token: 'ur-2', refresh_token_expires_in: 2592000, scope: 'im:message' });
    if (u.pathname === '/open-apis/im/v1/chats') return jsonRes({ code: 0, data: { items: [], has_more: false } });
    return jsonRes({ code: 99991663, msg: `unrouted ${u.pathname}` }, 404);
  };
  const reg = CH.createChannelRegistry(); reg.register(lark.adapter);
  const st = { token: { access_token: 'u-old', expiresAt: now() + 1000, refresh_token: 'ur-1', refreshExpiresAt: now() + 86400e3, scopes: ['im:message'], name: 'Member B' } };
  const tokens = { read: () => ({ token: st.token, why: null }), write: async (t) => { st.token = t; }, clear: async () => { st.token = null; } };
  const rec = { id: 'lark:0badcafe', kind: 'lark', options: {}, credentialKey: null };
  const a = reg.create('lark', rec, { now, fetch: fetchFn, tokens, resolveIntegration: (id, o) => s2.resolveIntegration(id, o), log: quiet });
  const s0 = await a.auth.state();
  ok(s0.state === 'needs-credentials' && s0.whyCode === 'ambiguous' && s0.credentialKey === null, 'with no key the adapter follows the row (ambiguous ⇒ needs-credentials), naming no key');
  rec.credentialKey = 'cluster:tB';
  const s1 = await a.auth.state();
  ok(s1.state === 'connected' && s1.credentialKey === 'cluster:tB' && s1.clusterKey === 'tB' && s1.user === 'Member B', 'the stamp is read LIVE: connected, auth.state names cluster:tB', JSON.stringify(s1));
  await a.listConversations({ limit: 10 });
  const rf = calls.find((c) => c.path === '/open-apis/authen/v2/oauth/token');
  ok(gateOf(rf) && rf.body.grant_type === 'refresh_token' && rf.body.client_id === 'cli_fixture000b' && rf.body.client_secret === 'fs-b' && rf.body.refresh_token === 'ur-1', 'the refresh named tenant B\'s app — the account\'s key, with the row itself ambiguous', JSON.stringify(rf && rf.body));
  ok(verdictOf(calls.every((c) => /\.feishu\.cn$/.test(c.host))), 'NEGATIVE CONTROL: every call stayed on the declared egress hosts (the fake)');
}

eng.oauth.stopAll(); eng.stop();

// ── ⑫ verify r5: a refresh in flight vs disconnect / rebind; whose account a consent may land on ──
console.log('⑫ verify r5: refresh races + the identity door');
{
  const P12 = [{ key: 'org1', label: 'Org 1', clientId: 'org1.apps.googleusercontent.com', clientSecret: 'org1-secret-000000' }, { key: 'channels', label: 'Channels', clientId: 'ch.apps.googleusercontent.com', clientSecret: 'channels-secret-0000' }];
  /** a scripted Google that KNOWS which client issued each refresh token, which person each consent code is, and when each access token expires */
  function google12() {
    const st = { refreshes: 0, sends: 0, holdRefresh: null, holdFor: null, issued: new Map(), access: new Map(), who: new Map(), n: 0, refreshLog: [], profileFail: false };
    const client = (id) => (id || '').split('.')[0];
    const emailFor = (code) => (/intruder/.test(code) ? 'intruder@example.com' : 'member.a@example.com');
    const issue = (c, who) => { st.n++; const at = `ya29.${c}-${st.n}`; st.access.set(at, clock + 3599e3); if (who) st.who.set(at, who); return at; };
    const fetchFn = async (url, init = {}) => {
      const u = new URL(String(url)); const form = init.body ? Object.fromEntries(new URLSearchParams(String(init.body))) : null;
      if (u.hostname === 'oauth2.googleapis.com') {
        if (form.grant_type === 'authorization_code') { const c = client(form.client_id); const rt = `1//${c}-${++st.n}`; st.issued.set(rt, c); return jsonRes({ access_token: issue(c, emailFor(form.code)), expires_in: 3599, refresh_token: rt, scope: gmail.SCOPE, token_type: 'Bearer' }); }
        st.refreshes++; const c = client(form.client_id); st.refreshLog.push({ client: c, token: form.refresh_token, family: st.issued.get(form.refresh_token) || null });
        if (st.holdRefresh && (!st.holdFor || st.holdFor(form))) { const h = st.holdRefresh; await h; }
        if (st.issued.get(form.refresh_token) !== c) return jsonRes({ error: 'invalid_grant', error_description: 'Token has been expired or revoked.' }, 400);
        return jsonRes({ access_token: issue(c, st.who.get(form.refresh_token) || null), expires_in: 3599, scope: gmail.SCOPE, token_type: 'Bearer' });
      }
      const at = String((init.headers || {}).Authorization || '').replace(/^Bearer /, ''); const exp = st.access.get(at);
      if (!exp || exp <= clock) return jsonRes({ error: { code: 401, message: 'Invalid Credentials' } }, 401);
      st.sends++;
      const p = u.pathname.replace('/gmail/v1/users/me', '');
      if (p === '/profile') {
        st.profileCalls = (st.profileCalls || 0) + 1;
        if (st.holdProfile) { const h = st.holdProfile; await h; }   // verify r7: the consent's completion held mid-flight
        return st.profileFail ? jsonRes({ error: { code: 500, message: 'Backend Error' } }, 500) : jsonRes({ emailAddress: st.who.get(at) || 'member.a@example.com', historyId: '100' });
      }
      if (p === '/threads') return jsonRes({ threads: [{ id: 'thr_a' }] });
      if (/^\/threads\/[^/]+$/.test(p)) return jsonRes({ id: 'thr_a', messages: [{ id: 'm1', internalDate: String(T0), payload: { headers: [{ name: 'Subject', value: 'S' }, { name: 'From', value: 'x@example.com' }] } }] });
      if (p === '/history') return jsonRes({ historyId: '100' });
      return jsonRes({ error: { code: 404, message: 'unrouted' } }, 404);
    };
    return { st, fetchFn };
  }
  const boot12 = (name) => { const v = google12(); const dir = path.join(ROOT, name); fs.mkdirSync(dir, { recursive: true }); const ints = STORE.create({ dataDir: path.join(dir, 'int'), env: {}, now, broadcast: () => {}, drivePresets: () => P12, log: quiet }); const e = ENG.create({ dataDir: dir, env: {}, now, broadcast: () => {}, integrations: ints, fetch: v.fetchFn, log: quiet, ...FAST_PACE }); return { eng: e, v, dir }; };
  const row = (e) => e.adapterRecords().adapters.find((x) => x.id === 'gmail');
  // (a) a DISCONNECT while the entry's refresh is in flight: the late refresh writes nothing back, the record carries no failure of a pass that outlived it
  {
    const { eng: e, v, dir } = boot12('r5-dc');
    const r = await e.connect('gmail', { credentialKey: 'cluster:channels' }); await land(r.flow, 'c1');
    await e.pass('gmail', { force: true }); clock += 3600e3;
    let release; v.st.holdRefresh = new Promise((x) => { release = x; });
    // B-5ab4's 453 follow (主开发 r14530 / r14782): no sleep before a judgment — the refresh in flight is a FACT (its counter rises
    // before the hold) awaited under a ceiling, and the record read only once the store's adapters file holds what memory holds
    const p = e.pass('gmail', { force: true }); const inFlight = !!(await until(() => v.st.refreshes === 1, 5000, '(a) the pass\'s refresh POST in flight'));
    if (!inFlight) { ok(false, 'NOT FORMED: (a) the pass\'s refresh POST never reached the vendor inside 5 s — nothing judged', JSON.stringify({ refreshes: v.st.refreshes })); release(); await p; }
    else {
      ok(v.st.refreshes === 1, 'fixture: the pass\'s refresh POST is in flight (held)');
      await e.disconnect('gmail'); release(); await p; await e.store.adapters.landed();
      const rec = row(e); const disk = diskOf(dir).find((x) => x.id === 'gmail'); const view = e.adapterView(rec);
      const s0 = v.st.sends; clock += 10e3; await e.pass('gmail', { force: true });
      ok(!rec.auth.tokenEnc && !disk.auth.tokenEnc && rec.lastPass === null && rec.consecutiveFailures === 0 && view.auth.state !== 'connected' && view.auth.state !== 'expired' && v.st.sends === s0, `a disconnect during the refresh: no token written back (live ${!!rec.auth.tokenEnc} / disk ${!!disk.auth.tokenEnc}), the late failure stamped nothing (lastPass ${JSON.stringify(rec.lastPass)}), state ${view.auth.state}, ${v.st.sends - s0} vendor calls by the next pass`);
    }
    e.stop();
  }
  // (b) a CLIENT-SWITCH rebind that lands while the OLD client's refresh is in flight: the record ends with the rebind's token, the next refresh carries the new client and ITS family
  {
    const { eng: e, v } = boot12('r5-rebind');
    const r = await e.connect('gmail', { credentialKey: 'cluster:org1' }); await land(r.flow, 'c1');
    await e.pass('gmail', { force: true }); clock += 3600e3;
    let release; v.st.holdRefresh = new Promise((x) => { release = x; }); v.st.holdFor = (form) => /org1/.test(form.client_id);
    const r0 = v.st.refreshes, p = e.pass('gmail', { force: true });
    const oldHeld = !!(await until(() => v.st.refreshes > r0 && (v.st.refreshLog[v.st.refreshLog.length - 1] || {}).client === 'org1', 5000, '(b) the old client\'s refresh in flight'));   // the OLD client's refresh in flight (a fact, held)
    if (!oldHeld) { ok(false, 'NOT FORMED: (b) the old client\'s refresh never reached the vendor inside 5 s — the rebind would not land during it; nothing judged', JSON.stringify({ refreshes: v.st.refreshes, log: v.st.refreshLog })); release(); await p; }
    else {
      const rb = await e.reauthorize('gmail', { credentialKey: 'cluster:channels' }); await land(rb.flow, 'c2');
      release(); await p; await e.store.adapters.landed();
      clock += 3600e3; v.st.refreshLog.length = 0; await e.pass('gmail', { force: true });
      const rec = row(e); const view = e.adapterView(rec); const last = v.st.refreshLog[v.st.refreshLog.length - 1];
      ok(view.credentialKey === 'cluster:channels' && view.auth.state === 'connected' && gateOf(last) && last.client === 'ch' && last.family === 'ch' && gateOf(rec.lastPass) && rec.lastPass.ok === true, `a rebind landing during the old client's refresh: connected under ${view.credentialKey}, the next refresh carried ${last && last.client} + a token issued by ${last && last.family} (never the old client's), the pass ok`, JSON.stringify({ state: view.auth.state, last, lastPass: rec.lastPass }));
    }
    e.stop();
  }
  // (c) WHOSE ACCOUNT: a consent naming another identity is refused at the ONE token door; the same person under another client is what re-authorize is for
  {
    const { eng: e } = boot12('r5-id');
    const r = await e.connect('gmail', { credentialKey: 'cluster:org1' }); await land(r.flow, 'c1');
    const rec0 = row(e); const tok0 = rec0.auth.tokenEnc;
    ok(rec0.auth.user === 'member.a@example.com' && gateOf(rec0.identity) && rec0.identity.email === 'member.a@example.com', `connected as member.a, the identity stamped on the record (${JSON.stringify(rec0.identity)})`);
    const r1 = await e.reauthorize('gmail', {}); await land(r1.flow, 'c-intruder');
    const rec1 = row(e);
    ok(rec1.auth.tokenEnc === tok0 && rec1.auth.user === 'member.a@example.com' && verdictOf(/connected as member\.a@example\.com; this sign-in is intruder@example\.com/.test(rec1.lastAuthError || '')), 'a same-client re-authorize as another Google user: refused by name (the token is the old one, the last sign-in line names both)', rec1.lastAuthError);
    const r2 = await e.reauthorize('gmail', { credentialKey: 'cluster:channels' }); await land(r2.flow, 'c-intruder');
    const rec2 = row(e);
    ok(rec2.credentialKey === 'cluster:org1' && rec2.auth.tokenEnc === tok0 && verdictOf(/this sign-in is intruder@example\.com/.test(rec2.lastAuthError || '')), `a rebind as another user keeps the client (${rec2.credentialKey}) and the token, refused by name`);
    rec2.unsavedItem = { id: 'made-up', text: 'made up', unsealed: true };   // a renewed sign-in is owed: its key file did not say (round 973)
    const r3 = await e.reauthorize('gmail', { credentialKey: 'cluster:channels' }); await land(r3.flow, 'c-same');
    const rec3 = row(e); ok(!rec3.unsavedItem, 'the word that a renewed sign-in is not saved yet goes with the sign-in it renewed');
    ok(rec3.credentialKey === 'cluster:channels' && rec3.auth.tokenEnc !== tok0 && rec3.lastAuthError === null && e.adapterView(rec3).auth.state === 'connected', 'the same person under the other client: client + token replaced, connected');
    await e.disconnect('gmail');
    const r4 = await e.reauthorize('gmail', {}); await land(r4.flow, 'c-intruder');
    const rec4 = row(e);
    ok(!rec4.auth.tokenEnc && gateOf(rec4.identity) && rec4.identity.email === 'member.a@example.com' && verdictOf(/this sign-in is intruder@example\.com/.test(rec4.lastAuthError || '')), 'the identity survives a disconnect: a re-connect as another user is refused, no token stored');
    const r5 = await e.reauthorize('gmail', {}); await land(r5.flow, 'c-same');
    ok(!!row(e).auth.tokenEnc && e.adapterView(row(e)).auth.state === 'connected', '…and the same person re-connects');
    const r6 = await e.connect('gmail', { credentialKey: 'cluster:org1', newAccount: true }); await land(r6.flow, 'c-intruder');
    const other = e.adapterRecords().adapters.find((x) => x.id !== 'gmail');
    ok(gateOf(other) && other.auth.user === 'intruder@example.com' && other.identity.email === 'intruder@example.com', 'a NEW account connects as the other person — its own record, its own identity');
    e.stop();
  }
  // (d) the PURE identity table + the door's wiring pins moved to test-channels-accounts-model (fast — the
  //     credential law's push-blocking half, B-f4cb 2026-09-27); this suite (heavy) keeps the door's behaviour.
  // (e) CONTROL: an engine copy without the identity check stores the stranger's consent (RED as asserted)
  {
    const src = engineSource(REPO);
    const noCheck = src.replace("            if (mm) { verdict = { written: false, mismatch: mm }; return; }\n", '');   // verify r7: the check sits INSIDE the serialized callback
    ok(noCheck !== src, 'CONTROL fixture: the token door\'s identity check removed from a copy');
    const ENG2 = ownHook(require(MUTA.write(ENGINE_PATH, noCheck, 'no-identity')));
    const v = google12(); const dir = path.join(ROOT, 'r5-ctl'); fs.mkdirSync(dir, { recursive: true });
    const ints = STORE.create({ dataDir: path.join(dir, 'int'), env: {}, now, broadcast: () => {}, drivePresets: () => P12, log: quiet });
    const e = ENG2.create({ dataDir: dir, env: {}, now, broadcast: () => {}, integrations: ints, fetch: v.fetchFn, log: quiet, ...FAST_PACE });
    const r = await e.connect('gmail', { credentialKey: 'cluster:org1' }); await land(r.flow, 'c1');
    const r1 = await e.reauthorize('gmail', {}); await land(r1.flow, 'c-intruder');
    const rec = row(e);
    ok(rec.auth.user === 'intruder@example.com' && !rec.lastAuthError, `CONTROL: without the check the stranger's consent is STORED on member.a's record (user ${rec.auth.user})`);
    e.stop();
  }
  // ── verify r6 ──
  // (f) A CONSENT MUST NAME ITS ACCOUNT: the profile read fails ⇒ refused, nothing bound (a nameless token used to bind nothing and the record then took ANYONE's next consent); a stranger's nameless consent never lands on a bound record (it used to: "no common key")
  {
    const { eng: e, v } = boot12('r6-nameless');
    v.st.profileFail = true;
    const r = await e.connect('gmail', { credentialKey: 'cluster:org1' }); await land(r.flow, 'c1');
    const rec0 = row(e);
    ok(gateOf(rec0) && !rec0.auth.tokenEnc && !rec0.identity && verdictOf(/did not say which account signed in/.test(rec0.lastAuthError || '')), `(f) a first consent the profile could not name: refused by name, no token, no identity (${rec0 && rec0.lastAuthError})`);
    v.st.profileFail = false;
    const r1 = await e.reauthorize('gmail', {}); await land(r1.flow, 'c1');
    const rec1 = row(e); const tok1 = rec1.auth.tokenEnc;
    ok(!!tok1 && gateOf(rec1.identity) && rec1.identity.email === 'member.a@example.com' && rec1.lastAuthError === null, 'the owner signs in again: bound to member.a');
    v.st.profileFail = true;
    const r2 = await e.reauthorize('gmail', {}); await land(r2.flow, 'c-intruder');
    const rec2 = row(e);
    ok(rec2.auth.tokenEnc === tok1 && rec2.identity.email === 'member.a@example.com' && verdictOf(/did not say which account signed in/.test(rec2.lastAuthError || '')), '(f) a stranger\'s consent whose profile read failed never lands on the bound record (member.a\'s token kept)');
    v.st.profileFail = false;
    e.stop();
  }
  // (g) a LEGACY record (pre-r5, no stamp) is stamped at boot from the token it holds, so a disconnect after the upgrade (auth.user wiped) still refuses a stranger
  {
    const { eng: e0, v, dir } = boot12('r6-legacy');
    const r = await e0.connect('gmail', { credentialKey: 'cluster:org1' }); await land(r.flow, 'c1'); e0.stop();
    const file = path.join(dir, 'channels', 'adapters.json'); const j = JSON.parse(fs.readFileSync(file, 'utf-8')); delete j.adapters.find((x) => x.id === 'gmail').identity; fs.writeFileSync(file, JSON.stringify(j));
    const ints = STORE.create({ dataDir: path.join(dir, 'int'), env: {}, now, broadcast: () => {}, drivePresets: () => P12, log: quiet });
    const e = ENG.create({ dataDir: dir, env: {}, now, broadcast: () => {}, integrations: ints, fetch: v.fetchFn, log: quiet, ...FAST_PACE });
    await until(() => row(e) && row(e).identity && (diskOf(dir).find((x) => x.id === 'gmail') || {}).identity, 3000, '(g) the boot stamp on the legacy record (live + disk)');
    const rec0 = row(e); const disk0 = diskOf(dir).find((x) => x.id === 'gmail');
    ok(gateOf(rec0.identity) && rec0.identity.email === 'member.a@example.com' && gateOf(disk0.identity) && disk0.identity.email === 'member.a@example.com', `(g) a legacy record is stamped at boot from the token it holds (live + disk: ${JSON.stringify(disk0.identity)})`);
    const rep = e.stampIdentities(); await rep.write;
    ok(rep.stamped.length === 0 && verdictOf(rep.skipped.some((x) => x.id === 'gmail' && x.why === 'already')), 'the stamp runs once (a second run skips the record as already stamped)');
    await e.disconnect('gmail');
    const r1 = await e.reauthorize('gmail', {}); await land(r1.flow, 'c-intruder');
    const rec1 = row(e);
    ok(!rec1.auth.tokenEnc && rec1.identity.email === 'member.a@example.com' && verdictOf(/this sign-in is intruder@example\.com/.test(rec1.lastAuthError || '')), '(g) disconnected after the upgrade (auth.user wiped), a stranger is still refused — the boot stamp holds');
    e.stop();
  }
  // (h) a LEGACY LARK record — auth.user is the display NAME, never an id (heldIdentity read {} and a stranger's consent BOUND it): judged by the open_id its token holds, stamped at boot; a stranger under the same app refused, the holder accepted
  {
    const OAUTH = require(path.join(REPO, 'src/oauth-loopback.js'));
    const LENV = { VIBESPACE_INTEGRATIONS: JSON.stringify([{ id: 'lark', key: 'tA', label: 'Tenant app A', values: { appId: 'cli_appa', appSecret: 'fs-a' } }]) };
    // the fake vendor: the person by the code (`-x` = Stranger X, else Member A); B-c756's sibling, round 357: the open id PER APP (the
    // client the token was minted for: cli_appb ⇒ «ou_appb_…», else «ou_appa_…» as before), and a `-bare` code's user_info naming the
    // open id alone (no union id, no user id)
    const larkV = () => { const st = { n: 0, access: new Map(), app: new Map(), bare: new Map() }; const who = (code) => (/-x\b/.test(code) ? 'x' : 'a'); const fetchFn = async (url, init = {}) => { const u = new URL(String(url)); let body = null; try { body = init.body ? JSON.parse(String(init.body)) : null; } catch {} const at = String((init.headers || {}).Authorization || '').replace(/^Bearer /, ''); if (u.pathname === '/open-apis/authen/v2/oauth/token') { const code = body.grant_type === 'authorization_code'; const w = code ? who(body.code) : (st.access.get(body.refresh_token) || 'a'); const app = code ? (body.client_id === 'cli_appb' ? 'appb' : 'appa') : (st.app.get(body.refresh_token) || 'appa'); const bare = code ? /-bare\b/.test(String(body.code)) : !!st.bare.get(body.refresh_token); const atk = `u-${w}-${++st.n}`; const rt = `ur-${w}-${st.n}`; for (const k of [atk, rt]) { st.access.set(k, w); st.app.set(k, app); st.bare.set(k, bare); } return jsonRes({ code: 0, access_token: atk, expires_in: 7200, refresh_token: rt, refresh_token_expires_in: 2592000, scope: 'im:message' }); } const w = st.access.get(at); if (!w) return jsonRes({ code: 99991668, msg: 'Invalid access token' }, 401); if (u.pathname === '/open-apis/authen/v1/user_info') return jsonRes({ code: 0, data: { open_id: `ou_${st.app.get(at) || 'appa'}_${w}`, ...(st.bare.get(at) ? {} : { union_id: `on_${w}`, user_id: `uid_${w}` }), name: w === 'a' ? 'Member A' : 'Stranger X' } }); if (u.pathname === '/open-apis/im/v1/chats') return jsonRes({ code: 0, data: { items: [], has_more: false } }); return jsonRes({ code: 404, msg: 'unrouted' }, 404); }; return { st, fetchFn }; };
    let intSeq = 0;   // round 357: an engine booted under ANOTHER cluster env reads it through an integrations folder of its own
    const bootL = async (dir, v, E = ENG, reg = null, env = LENV) => { fs.mkdirSync(dir, { recursive: true }); const ints = STORE.create({ dataDir: path.join(dir, env === LENV ? 'int' : `int-${++intSeq}`), env, now, broadcast: () => {}, log: quiet }); const port = await freePort(); const oauth = OAUTH.createOAuthLoopback({ now, log: quiet, fixedCallbackUrl: `http://127.0.0.1:${port}/lark/cb` }); const e = E.create({ dataDir: dir, env: {}, now, broadcast: () => {}, integrations: ints, fetch: v.fetchFn, log: quiet, oauth, ...(reg ? { registry: reg } : {}), ...FAST_PACE }); return { e, stop: () => { oauth.stopAll(); e.stop(); } }; };
    // (主开发 r265: red then green on the hosted run 44755316257) given the engine, the PASS the landing kicked is waited for too, as land()
    // does: a pass still in flight when its engine stops writes the record AFTER close (the store writes a change after close at once)
    const landL = async (flow, code, eng = null) => { const before = eng ? passMarks(eng) : null; const cu = new URL(flow.consentUrl); const u = new URL(flow.redirectUri); u.searchParams.set('state', cu.searchParams.get('state')); u.searchParams.set('code', code); const r = await get(u.toString()); const h = await until(() => HOOKS.get(flow.flowId), 5000, `the done hook of the Lark ${flow.flowId} landing`); if (eng && h && h.ok) await until(() => passMoved(eng, before, h.id), 5000, `the pass the Lark ${flow.flowId} landing kicked (${h.id})`); return r; };
    const dir = path.join(ROOT, 'r6-lark-legacy'); const v = larkV();
    // (r265) THE PREMISE: the next engine boots on the record the fixture edits below — so this engine's pass ENDS before it stops (a pass
    // still in flight wrote its record over the edit while the next engine booted: identity with union_id, «already stamped»)
    const b0 = await bootL(dir, v); const r = await b0.e.connect('lark', { credentialKey: 'cluster:tA' }); await landL(r.flow, 'c-a', b0.e); b0.stop();
    const box = SB.secretBox(path.join(dir, '.channels-key'));
    const file = path.join(dir, 'channels', 'adapters.json'); const j = JSON.parse(fs.readFileSync(file, 'utf-8')); const lr = j.adapters.find((x) => x.id === 'lark');
    ok(gateOf(lr) && gateOf(lr.auth.tokenEnc) && gateOf(lr.identity) && lr.identity.openId === 'ou_appa_a', `fixture: a Lark account connected through the engine (${JSON.stringify(lr && lr.identity)}; ${lr && lr.lastAuthError})`);
    delete lr.identity; const t = JSON.parse(box.dec(lr.auth.tokenEnc)); delete t.unionId; delete t.userId; lr.auth.user = t.name; lr.auth.tokenEnc = box.enc(JSON.stringify(t)); fs.writeFileSync(file, JSON.stringify(j)); const sealed = lr.auth.tokenEnc;
    const b1 = await bootL(dir, v);
    const lrow = () => b1.e.adapterRecords().adapters.find((x) => x.id === 'lark');
    await until(() => lrow() && lrow().identity && lrow().identity.openId, 3000, '(h) the boot stamp on the legacy Lark record');
    const rec0 = lrow(); const tok0 = rec0.auth.tokenEnc;
    ok(tok0 === sealed, `(h) PREMISE: the engine booted on the fixture's legacy record (its re-sealed token) — ${tok0 === sealed ? 'the fixture\'s' : 'ANOTHER record: the stopped engine wrote over the fixture before this boot read it'}`);
    ok(gateOf(rec0.identity) && rec0.identity.openId === 'ou_appa_a' && !rec0.identity.unionId, `(h) the legacy Lark record (auth.user "${rec0.auth.user}") is stamped at boot from its token's open_id — judged ${JSON.stringify(rec0.identity || null)}`);
    const r1 = await b1.e.reauthorize('lark', {}); await landL(r1.flow, 'c-x');
    const rec1 = lrow();
    ok(rec1.auth.tokenEnc === tok0 && verdictOf(/connected as ou_appa_a; this sign-in is ou_appa_x/.test(rec1.lastAuthError || '')), `(h) a stranger under the same app: refused by name (${rec1.lastAuthError})`);
    const r2 = await b1.e.reauthorize('lark', {}); await landL(r2.flow, 'c-a');
    const rec2 = lrow();
    ok(rec2.auth.tokenEnc !== tok0 && rec2.lastAuthError === null && rec2.identity.unionId === 'on_a' && rec2.identity.userId === 'uid_a', '(h) the holder re-authorizes: accepted, the stamp completed with union_id / user_id');
    b1.stop();
    // B-c756 round 348 (5): THE DROP AT THE REMOVAL of a kind that KEEPS its folder and never takes its archive back (Lark): the people
    // memo goes with the removal — its file gone once the drop settles, and the next hub life reads nobody under that id
    const larkDrop = async (E, tag) => {
      const d2 = path.join(ROOT, tag), v2 = larkV(), b = await bootL(d2, v2, E);
      const r2 = await b.e.connect('lark', { credentialKey: 'cluster:tA' }); await landL(r2.flow, 'c-a', b.e);
      const pf = path.join(d2, 'channels', 'lark', 'people.json');
      b.e.store.peopleWrite('lark', { self: 'u-lark-self', people: { 'u-lark-friend': { name: 'A person the Lark account knew', at: 1 } } });
      const landed = await untilC(() => textOrNull(pf) !== null);
      await b.e.remove('lark');
      const settled = await untilC(() => textOrNull(pf) === null, 3000);
      b.stop();
      return { landed, settled, fileAbsent: textOrNull(pf) === null, next: nextLifePeople(pf, tag, 'lark') };
    };
    const ld = await larkDrop(ENG, 'c756-lark-removal');
    ok(ld.landed && ld.settled && ld.fileAbsent && ld.next.self === null && ld.next.people.length === 0,
      'B-c756 (round 348 (5)): a Lark account removed — a kind that keeps its folder and never takes its archive back — takes its people memo with it: the file gone, the next hub life reads nobody under its id', JSON.stringify(ld));
    const NORMDROP = patchedEngine([['      if (!purgesOnRemove(rec) && !back && typeof store.peopleDrop === \'function\') store.peopleDrop(rec.id).catch(() => { }); }', '      }']]);
    const ldr = await larkDrop(NORMDROP, 'c756-lark-removal-red');
    ok(ldr.landed && !ldr.fileAbsent && ldr.next.file === true && (ldr.next.self !== null || ldr.next.people.length > 0),
      'RED B-c756 (the removal\'s drop cut, in a copy): the removed Lark account\'s people memo stays on disk and the next hub life reads it under the id', JSON.stringify({ fileAbsent: ldr.fileAbsent, next: ldr.next }));
    // B-c756's SIBLING (主开发 r14470; round 357, r14553): A RECORD SIGNED IN AGAIN — «ANOTHER PERSON» JUDGED ONLY BY WHAT CAN BE
    // COMPARED (an open id is per app; the union id and the user id compare across apps; nothing compared keeps). THE SETUP, by the
    // product: person a's Lark account under app A, its people memo holding a person a knew, made the TRUE shape of an older release's
    // record (round 358: no identity, a token naming no one and no app — a token from before identities); on a second engine the
    // adapter reads who the account is (its own resolveSelf) and the memo's self is written WITH what it was learned under — the union
    // id and the user id (that token names no app, so none). THEN, on a third engine, the re-sign-in as `code`'s person — on the
    // record's OWN client (onAuthDone's road; `env` LENVB = the preset's app replaced behind the same word) or on ANOTHER client (`to`:
    // the switched client's road, applyRebind). `madeApp`: a MADE record no product writes today (its token keeps its app with no open
    // id) — the branch for a self learned from now on, the open ids compared under one app. `held`: the memo's read fails on the third
    // engine and is lifted after the landing. `nextBoot`: a fourth engine (the next start) makes its adapter
    const LENV3 = { VIBESPACE_INTEGRATIONS: JSON.stringify([{ id: 'lark', key: 'tA', label: 'Tenant app A', values: { appId: 'cli_appa', appSecret: 'fs-a' } }, { id: 'lark', key: 'tB', label: 'Tenant app B', values: { appId: 'cli_appb', appSecret: 'fs-b' } }, { id: 'lark', key: 'tC', label: 'Tenant app A, a second word', values: { appId: 'cli_appa', appSecret: 'fs-a' } }]) };
    const LENVB = { VIBESPACE_INTEGRATIONS: JSON.stringify([{ id: 'lark', key: 'tA', label: 'Tenant app A, its app replaced', values: { appId: 'cli_appb', appSecret: 'fs-b' } }]) };
    const FRIEND = () => ({ 'u-a-friend': { name: 'A person member a knew', at: 1 } });
    // the RECORD's adapters only — those handed a people door (a rebind's pending adapter is made with none: it holds no memo; the first
    // heavy read of fd7a8efa5 crashed at the switched client's road on one)
    const regOf = (into) => { const reg = CH.createChannelRegistry(); reg.register({ ...lark.adapter, create: (rec, deps) => { const a = lark.adapter.create(rec, deps); if (deps && deps.people && typeof deps.people.write === 'function') into.push({ a, people: deps.people }); return a; } }); return reg; };
    // round 358 (4): the memo's file refuses every read (EIO) until let go — the store HOLDS it (its self unknown), as test-channel-people-held
    const refusePeople = (file) => { const R1 = fs.readFileSync, P1 = fs.promises.readFile, eio = () => Object.assign(new Error('EIO: placed'), { code: 'EIO' });
      fs.readFileSync = function (q, ...x) { if (path.resolve(String(q)) === file) throw eio(); return R1.call(this, q, ...x); };
      fs.promises.readFile = async function (q, ...x) { if (path.resolve(String(q)) === file) throw eio(); return P1.call(this, q, ...x); };
      return () => { fs.readFileSync = R1; fs.promises.readFile = P1; }; };
    const larkSwap = async (E, tag, { code, env = LENV3, to = null, madeApp = false, held = false }, nextBoot = null) => {
      const d3 = path.join(ROOT, tag), v3 = larkV(), pf = path.join(d3, 'channels', 'lark', 'people.json');
      const b = await bootL(d3, v3, ENG, null, LENV3);
      const r3 = await b.e.connect('lark', { credentialKey: 'cluster:tA' }); await landL(r3.flow, 'c-a', b.e);
      b.e.store.peopleWrite('lark', { self: null, people: FRIEND() });
      const planted = await untilC(() => (textOrNull(pf) || '').includes('u-a-friend'));
      b.stop();
      const f3 = path.join(d3, 'channels', 'adapters.json'), j3 = JSON.parse(fs.readFileSync(f3, 'utf-8')), l3 = j3.adapters.find((x) => x.id === 'lark'), box3 = SB.secretBox(path.join(d3, '.channels-key'));
      delete l3.identity; const t3 = JSON.parse(box3.dec(l3.auth.tokenEnc)); delete t3.openId; delete t3.unionId; delete t3.userId; if (!madeApp) delete t3.appId; l3.auth.tokenEnc = box3.enc(JSON.stringify(t3)); fs.writeFileSync(f3, JSON.stringify(j3));
      const made2 = [], b2 = await bootL(d3, v3, ENG, regOf(made2), LENV3);
      await b2.e.pass('lark', { force: true }).catch(() => { });   // its adapter made
      if (made2.length) await made2[made2.length - 1].a.resolveSelf().catch(() => null);
      const learned = await untilC(() => (textOrNull(pf) || '').includes('"selfOf"'));
      let memo0 = {}; try { memo0 = JSON.parse(textOrNull(pf) || '{}'); } catch { memo0 = {}; }
      b2.stop();
      // every Lark adapter the landing engine makes, by its OWN people door (the write its flush makes from the memo it holds in memory)
      const letGo = held ? refusePeople(pf) : null;
      let heldAtLanding = null, lifted = null, rr = null, n0 = 0, made = [], b3 = null;
      try {
        b3 = await bootL(d3, v3, E, regOf(made), env);
        rr = await b3.e.reauthorize('lark', to ? { credentialKey: to } : {}); n0 = made.length;
        await landL(rr.flow, code);   // its done hook ENDED = its landing's door ended (onAuthDone / applyRebind), the judgment made
        if (held) heldAtLanding = !!(b3.e.store.peopleHeld && b3.e.store.peopleHeld('lark'));
      } finally { if (letGo) letGo(); }
      if (held) lifted = await SRH.readAgainOf('people.json');   // the read again ANSWERS now: the lift (the engine's wrapped hook first)
      const lr = b3.e.adapterRecords().adapters.find((x) => x.id === 'lark') || {}, idn = lr.identity || {};
      const remade = made.length > n0;
      // THE ADAPTER THAT RAN THE SIGN-IN writes the earlier memo LATE (what its own flush writes from memory); a held memo's adapter
      // never held it (the lift's hook is the adapter's only road to it)
      const late = n0 && !held ? made[n0 - 1].people.write({ self: memo0.self || null, ...(memo0.selfOf ? { selfOf: memo0.selfOf } : {}), people: FRIEND() }) : undefined;
      const m = b3.e.store.peopleRead('lark'), kept = !!(m.people || {})['u-a-friend'];
      const fileClean = kept ? null : await untilC(() => !(textOrNull(pf) || '').includes('u-a-friend'), 3000);
      b3.stop();
      let next = null;
      if (nextBoot) { const b4 = await bootL(d3, v3, nextBoot, null, env); await b4.e.pass('lark', { force: true }).catch(() => { }); const m4 = b4.e.store.peopleRead('lark'); next = { kept: !!(m4.people || {})['u-a-friend'], self: m4.self }; b4.stop(); }
      return { planted, learned, selfOf: memo0.selfOf || null, memoSelf: memo0.self || null, who: idn.openId || null, union: idn.unionId || null, lastErr: lr.lastAuthError || null, made: made.length, remade, lateRefused: late === null, heldAtLanding, lifted, self: m.self, kept, fileClean, next };
    };
    const formedS = (s) => s.planted && s.learned && s.memoSelf === 'ou_appa_a' && s.lastErr === null;
    const KEPT = (s) => formedS(s) && s.kept;
    const GONE = (s) => formedS(s) && !s.kept && s.self !== 'ou_appa_a' && s.fileClean === true;
    // THE RECORD's OWN CLIENT's road (onAuthDone)
    const o1 = await larkSwap(ENG, 'c756-own-a', { code: 'c-a' });
    ok(formedS(o1) && JSON.stringify(o1.selfOf) === JSON.stringify({ unionId: 'on_a', userId: 'uid_a' }),
      'B-c756 SIBLING (round 357): the memo\'s self is written WITH what it was learned under — the union id and the user id; an older record\'s token names no app, so none', JSON.stringify(o1));
    ok(KEPT(o1) && o1.who === 'ou_appa_a' && !o1.remade,
      'B-c756 SIBLING POSITIVE CONTROL (own client): the SAME person under the same app keeps the memo and its adapter', JSON.stringify(o1));
    const o2 = await larkSwap(ENG, 'c756-own-x', { code: 'c-x' });
    ok(GONE(o2) && o2.who === 'ou_appa_x',
      'B-c756 SIBLING (own client): ANOTHER person under the same app is shown none of the earlier person\'s people — the memo dropped at the re-sign-in, on disk too', JSON.stringify(o2));
    ok(o2.remade && o2.lateRefused,
      'B-c756 SIBLING (own client): the adapter that held the earlier memo in memory is made again — its late write of that memo is kept from the store', JSON.stringify(o2));
    const o3 = await larkSwap(ENG, 'c756-own-a-appb', { code: 'c-a', env: LENVB });
    ok(KEPT(o3) && o3.who === 'ou_appb_a' && o3.union === 'on_a' && !o3.remade,
      'B-c756 SIBLING (own client, the preset\'s app replaced behind the same word): the SAME person under another app keeps the memo — an app change alone is never another person', JSON.stringify(o3));
    const o4 = await larkSwap(ENG, 'c756-own-x-appb', { code: 'c-x', env: LENVB });
    ok(GONE(o4) && o4.who === 'ou_appb_x' && o4.union === 'on_x',
      'B-c756 SIBLING (own client, another app): a common key that DIFFERS (the union id, the user id) — another person, the memo dropped', JSON.stringify(o4));
    const o5 = await larkSwap(ENG, 'c756-own-xbare-appb', { code: 'c-x-bare', env: LENVB });
    ok(KEPT(o5) && o5.who === 'ou_appb_x' && o5.union === null,
      'B-c756 SIBLING (own client, another app): NO common key (the sign-in names its open id alone, under another app) — unknown, the memo kept', JSON.stringify(o5));
    const o7 = await larkSwap(ENG, 'c756-own-xbare-appa', { code: 'c-x-bare' });
    ok(KEPT(o7) && o7.who === 'ou_appa_x' && o7.union === null,
      'B-c756 SIBLING (own client, the same app): an older record\'s self carries no app — an open id alone is never compared: unknown, the memo kept (as at the release)', JSON.stringify(o7));
    // round 358 (3): THE BRANCH FOR A SELF LEARNED FROM NOW ON — formed by a MADE record (no product writes a token keeping its app with
    // no open id today): the self carries its app, and the open ids compare under that one app
    const o6 = await larkSwap(ENG, 'c756-own-xbare-made', { code: 'c-x-bare', madeApp: true });
    ok(GONE(o6) && o6.who === 'ou_appa_x' && o6.union === null && !!o6.selfOf && o6.selfOf.app === 'cli_appa',
      'B-c756 SIBLING (a MADE record — the branch for a self learned from now on): the self carries its app, and another person under that same app naming the open id alone is judged by the open id — the memo dropped', JSON.stringify(o6));
    // round 358 (4): A MEMO HELD AT THE LANDING (its read failing) lifts after it — judged at the lift, before the adapter's merge
    const h1 = await larkSwap(ENG, 'c756-own-x-held', { code: 'c-x', held: true });
    ok(GONE(h1) && h1.who === 'ou_appa_x' && h1.heldAtLanding === true && h1.lifted === true,
      'B-c756 SIBLING (a held memo): held at a landing as another person, it lifts after it — the engine\'s wrapped lift hook judges it before the adapter merges it, and the memo is dropped', JSON.stringify(h1));
    // THE SWITCHED CLIENT's road (applyRebind)
    const s1 = await larkSwap(ENG, 'c756-switch-a-appb', { code: 'c-a', to: 'cluster:tB' });
    ok(KEPT(s1) && s1.who === 'ou_appb_a' && s1.union === 'on_a',
      'B-c756 SIBLING (switched client, another app): the SAME person keeps the memo', JSON.stringify(s1));
    const s2 = await larkSwap(ENG, 'c756-switch-x-appa', { code: 'c-x', to: 'cluster:tC' });
    ok(GONE(s2) && s2.who === 'ou_appa_x',
      'B-c756 SIBLING (switched client, the same app under another word): ANOTHER person — the memo dropped, on disk too', JSON.stringify(s2));
    const s3 = await larkSwap(ENG, 'c756-switch-x-appb', { code: 'c-x', to: 'cluster:tB' });
    ok(GONE(s3) && s3.who === 'ou_appb_x' && s3.union === 'on_x',
      'B-c756 SIBLING (switched client, another app): a common key that DIFFERS — another person, the memo dropped', JSON.stringify(s3));
    const s4 = await larkSwap(ENG, 'c756-switch-xbare-appb', { code: 'c-x-bare', to: 'cluster:tB' });
    ok(KEPT(s4) && s4.who === 'ou_appb_x' && s4.union === null,
      'B-c756 SIBLING (switched client, another app): NO common key — unknown, the memo kept', JSON.stringify(s4));
    // THE REDS, each a copy
    const DOOR = '    if (typeof store.peopleDrop !== \'function\' || !peopleOther(rec)) return false;';
    const rd1 = await larkSwap(patchedEngine([[DOOR, '    return false;']]), 'c756-red-door-own', { code: 'c-x' });
    ok(formedS(rd1) && rd1.kept && rd1.who === 'ou_appa_x',
      'RED B-c756 SIBLING (the one door cut, in a copy — own client): another person under the same app keeps the earlier person\'s people', JSON.stringify(rd1));
    const rd2 = await larkSwap(patchedEngine([[DOOR, '    return false;']]), 'c756-red-door-switch', { code: 'c-x', to: 'cluster:tC' });
    ok(formedS(rd2) && rd2.kept && rd2.who === 'ou_appa_x',
      'RED B-c756 SIBLING (the one door cut, in a copy — switched client): another person under the same app keeps the earlier person\'s people', JSON.stringify(rd2));
    const rapp = await larkSwap(patchedEngine([['if (low(of.app) && app && low(of.app) === app) pairs.push(', 'pairs.push(']]), 'c756-red-app', { code: 'c-x-bare', env: LENVB });
    ok(formedS(rapp) && !rapp.kept,
      'RED B-c756 SIBLING (open ids compared across apps, in a copy): a sign-in under another app with no common key DROPS the memo — on a doubt', JSON.stringify(rapp));
    const rlive = await larkSwap(patchedEngine([["    if (r && r.ok && peopleOther(rec)) dropLive(rec.id, 'another person signed in');", '   ']]), 'c756-red-live', { code: 'c-x' }, ENG);
    ok(formedS(rlive) && rlive.kept && !rlive.remade && !rlive.lateRefused,
      'RED B-c756 SIBLING (the own client\'s road keeping its adapter live, in a copy): the earlier person\'s people stay with the live adapter', JSON.stringify(rlive));
    ok(!!rlive.next && rlive.next.kept === false,
      'B-c756 SIBLING: a hub stopped between the sign-in\'s stamp and its drop (that copy) — the NEXT start\'s first adapter is judged at the one door and the memo is dropped', JSON.stringify(rlive));
    const rlift = await larkSwap(patchedEngine([['store.onPeopleLift(rec.id, (m) => (peopleJudged(rec) ? undefined : fn(m)))', 'store.onPeopleLift(rec.id, fn)']]), 'c756-red-lift', { code: 'c-x', held: true });
    ok(formedS(rlift) && rlift.heldAtLanding === true && rlift.lifted === true && rlift.kept,
      'RED B-c756 SIBLING (the lift\'s wrap cut, in a copy): the held memo lifts after the landing as another person\'s and the earlier person\'s people are shown', JSON.stringify(rlift));
    const rent = await larkSwap(patchedEngine([['le.record === rec && (!own || le === own()) ?', 'le.record === rec ?']]), 'c756-red-entry', { code: 'c-x' });
    ok(formedS(rent) && rent.remade && !rent.lateRefused && rent.kept,
      'RED B-c756 SIBLING (the people write judged by its record alone, in a copy): the adapter is made again, yet the dropped one\'s late write lands the earlier person\'s people under the same record', JSON.stringify(rent));
  }
  // (i) THE DOOR'S COMPARE-AND-SWAP IS LOAD-BEARING: an adapter copy with a 150 ms await between its re-read and its persist (the shape one edit reopens — r5 relied on there being none) still cannot revert a re-authorize on the real engine; an engine copy without the CAS does
  {
    const gsrc = fs.readFileSync(path.join(REPO, 'src/channels/gmail.js'), 'utf-8');
    // r107: THE WINDOW IS MADE, never raced — the copy WAITS at a gap placed after the refresh's re-read (the leg opens it once the
    // re-authorize's write has been SEEN to land) and says when its late persist returned; the order is asserted before either leg judges
    const gap = anchored(anchored(gsrc, "    const w = await persistToken(next, String(token.refresh_token || ''));", "    await (globalThis.__casGap ? globalThis.__casGap() : null);   // CONTROL: a MADE gap between the refresh's re-read and its persist\n    const w = await persistToken(next, String(token.refresh_token || ''));", 'the made gap after the refresh\'s re-read'), "    if (w && w.superseded) return null;\n    return next.access_token;", "    if (globalThis.__casGapAfter) globalThis.__casGapAfter(w);\n    if (w && w.superseded) return null;\n    return next.access_token;", 'the mark when the late persist returned');
    ok(gap !== gsrc && gateOf(gap.includes('globalThis.__casGap()')) && verdictOf(gap.includes('globalThis.__casGapAfter(w)')), 'CONTROL fixture: a gmail copy with a MADE gap (held by the leg) between the refresh\'s re-read and its persist, and a mark when the persist returned');
    const gmailGap = MUTA.load('src/channels/gmail.js', gap, 'await-gap');
    const esrc = engineSource(REPO);
    const noCas = esrc.replace("            if (supersedes !== undefined) {\n              const { token: cur, why } = read(); const curRt = cur ? String(cur.refresh_token || '') : '';\n              if (!cur && !holdsNone(why)) { verdict = { written: false, unopened: true }; return; }   // it does not open now: that is no word that it was replaced\n              if (!cur || curRt !== supersedes) { verdict = { written: false, superseded: true, held: cur ? curRt : null }; return; }\n            }\n", '');
    ok(noCas !== esrc, 'CONTROL fixture: the door\'s compare-and-swap removed from an engine copy');
    const ENG3 = ownHook(require(MUTA.write(ENGINE_PATH, noCas, 'no-cas')));
    const run = async (engineModule, tag) => {
      const v = google12(); const dir = path.join(ROOT, 'r6-cas-' + tag); fs.mkdirSync(dir, { recursive: true });
      const ints = STORE.create({ dataDir: path.join(dir, 'int'), env: {}, now, broadcast: () => {}, drivePresets: () => P12, log: quiet });
      const reg = CH.createChannelRegistry(); reg.register(gmailGap.adapter);
      const e = engineModule.create({ dataDir: dir, env: {}, now, broadcast: () => {}, integrations: ints, fetch: v.fetchFn, log: quiet, registry: reg, ...FAST_PACE });
      const r = await e.connect('gmail', { credentialKey: 'cluster:org1' }); await land(r.flow, 'c1');
      await e.pass('gmail', { force: true }); clock += 3600e3;
      const order = [], rtNow = () => { const rc = row(e); return rc && rc.auth && rc.auth.tokenEnc ? JSON.parse(SB.secretBox(path.join(dir, '.channels-key')).dec(rc.auth.tokenEnc)).refresh_token : null; };
      let openGap; const gapHeld = new Promise((x) => { openGap = x; });
      globalThis.__casGap = async () => { order.push('re-read'); await gapHeld; };
      globalThis.__casGapAfter = (w) => { order.push(w && w.superseded ? 'late persist (superseded)' : 'late persist'); };
      const p = e.pass('gmail', { force: true }).catch(() => {});
      await until(() => order.includes('re-read'), 5000, `(i) ${tag}: the refresh held at its gap, past its re-read`);
      const rr = await e.reauthorize('gmail', {}); await land(rr.flow, 'c1');   // the re-authorize lands while the refresh is HELD in its gap
      const consentRt = [...v.st.issued.keys()].pop();
      if (await until(() => rtNow() === consentRt, 5000, `(i) ${tag}: the re-authorize's write landing`)) order.push('consent write');
      openGap(); await p;
      await until(() => order.some((x) => x.startsWith('late persist')), 5000, `(i) ${tag}: the late persist returning`);
      delete globalThis.__casGap; delete globalThis.__casGapAfter;
      const box = SB.secretBox(path.join(dir, '.channels-key')); const rec = row(e); const held = JSON.parse(box.dec(rec.auth.tokenEnc)); const disk = diskOf(dir).find((x) => x.id === 'gmail');
      e.stop();
      return { order: order.join(' → '), made: order[0] === 're-read' && order[1] === 'consent write' && /^late persist/.test(order[2] || ''), held: held.refresh_token, consentRt, reverted: held.refresh_token !== consentRt, diskSame: disk.auth.tokenEnc === rec.auth.tokenEnc, refreshes: v.st.refreshes };
    };
    const real = await run(ENG, 'real'); const ctl = await run(ENG3, 'nocas');
    ok(gateOf(real.made) && real.refreshes === 1 && !real.reverted && gateOf(real.diskSame) && verdictOf(/superseded/.test(real.order)), `(i) the real door, in a MADE window (${real.order}): a re-authorize landing inside the adapter's gap is KEPT (held ${real.held} = the consent's; the late persist superseded at apply time)`, JSON.stringify(real));
    ok(gateOf(ctl.made) && verdictOf(ctl.reverted), `CONTROL, in the same made window (${ctl.order}): without the compare-and-swap the late persist REVERTS the re-authorize (held ${ctl.held}, the consent's ${ctl.consentRt})`, JSON.stringify(ctl));
  }
  // ── verify r7 ──
  // (j) A HUMAN ACT DURING THE CONSENT'S COMPLETION WINS: a disconnect / a cancel / a newer sign-in / a client-switch
  // rebind's disconnect landing while the consent's profile read is in flight — the consent that completes late
  // writes nothing (live + disk), the record stays as the owner left it, no vendor call on an account the owner ended
  // (it used to: the token landed after the disconnect, the pass ran 4 calls; an older flow overwrote the newer sign-in's token)
  {
    const landAsync = (flow, code) => { const cu = new URL(flow.consentUrl); return get(`${flow.redirectUri}/?state=${cu.searchParams.get('state')}&code=${code}`); };
    const rtOf = (dir, rec) => JSON.parse(SB.secretBox(path.join(dir, '.channels-key')).dec(rec.auth.tokenEnc)).refresh_token;
    const run = async (engineModule, act, tag) => {
      const v = google12(); const dir = path.join(ROOT, `r7-cancel-${tag}-${act}`); fs.mkdirSync(dir, { recursive: true });
      const ints = STORE.create({ dataDir: path.join(dir, 'int'), env: {}, now, broadcast: () => {}, drivePresets: () => P12, log: quiet });
      const e = engineModule.create({ dataDir: dir, env: {}, now, broadcast: () => {}, integrations: ints, fetch: v.fetchFn, log: quiet, ...FAST_PACE });
      const r = await e.connect('gmail', { credentialKey: 'cluster:org1' }); await land(r.flow, 'c1');
      await e.pass('gmail', { force: true });
      if (act === 'cancel') await e.disconnect('gmail');
      let release; v.st.holdProfile = new Promise((x) => { release = x; }); const pc0 = v.st.profileCalls || 0;
      const r1 = await e.reauthorize('gmail', act === 'rebind' ? { credentialKey: 'cluster:channels' } : {}); const landing = landAsync(r1.flow, 'c1');
      // B-5ab4's 453 follow: the consent's profile read in flight (held) is a FACT awaited under a ceiling — never 60 × 5 ms
      await until(() => (v.st.profileCalls || 0) > pc0, 5000, `(j) the ${act} run's consent profile read in flight`);
      const held = (v.st.profileCalls || 0) === pc0 + 1;
      let newerRt = null;
      if (act === 'disconnect' || act === 'rebind') await e.disconnect('gmail');
      else if (act === 'cancel') await e.cancelAuth('gmail');
      else if (act === 'newer') { v.st.holdProfile = null; const r2 = await e.reauthorize('gmail', {}); await land(r2.flow, 'c1'); newerRt = rtOf(dir, row(e)); }
      clock += 1; const s0 = v.st.sends; const before = passMarks(e); release(); await landing;   // (one tick: a second ok pass at a FIXED clock writes the same lastPass)
      // r349 (the class): the held flow's done hook ENDED (the door's refusal, or in a control copy its write); a flow that reported ok kicked a pass — it moved
      const h1 = await until(() => HOOKS.get(r1.flow.flowId), 5000, `(j) the ${act} run's held flow's done hook`);
      const p1 = h1 && h1.ok ? !!(await until(() => passMoved(e, before, h1.id), 5000, `(j) the pass the ${act} run's held flow kicked`)) : null;
      ok(!!h1 && p1 !== false, `(j) [${tag}] ${act}: what the judgement waits for happened — the held flow's done hook${p1 === null ? '' : ', the pass it kicked'}`, JSON.stringify({ hook: !!h1, pass: p1 }));
      const rec = row(e); const disk = diskOf(dir).find((x) => x.id === 'gmail'); const view = e.adapterView(rec);
      const out = { held, live: !!rec.auth.tokenEnc, disk: !!disk.auth.tokenEnc, state: view.auth.state, key: rec.credentialKey, calls: v.st.sends - s0, err: rec.lastAuthError, rt: rec.auth.tokenEnc ? rtOf(dir, rec) : null, newerRt };
      e.stop();
      return out;
    };
    for (const act of ['disconnect', 'cancel', 'newer', 'rebind']) {
      const o = await run(ENG, act, 'real');
      if (!o.held) { ok(false, `NOT FORMED: (j) ${act} — the consent's profile read never reached the vendor inside 5 s (held false); nothing judged`, JSON.stringify(o)); continue; }
      const good = o.held && (act === 'newer' ? o.rt === o.newerRt && o.err === null && o.state === 'connected' : !o.live && !o.disk && o.state !== 'connected' && o.calls === 0 && /was cancelled while it was being completed/.test(o.err || '') && (act !== 'rebind' || o.key === 'cluster:org1'));
      ok(verdictOf(good), `(j) ${act} while the consent's profile read is in flight: ${act === 'newer' ? `the NEWER sign-in's token is held (${o.rt}), connected, no error line from the older flow` : `nothing written (live ${o.live} / disk ${o.disk}), state ${o.state}, ${o.calls} vendor calls after`}; the late consent refused by name`, JSON.stringify(o));
    }
    // CONTROL: an engine copy whose door ignores `consent.cancelled` — the disconnect is undone by the late consent (RED as asserted)
    const ENG5 = patchedEngine([["              if (c) { verdict = { written: false, cancelled: String(c), held: !!read().token }; return; }\n", '']]);
    const c = await run(ENG5, 'disconnect', 'nocancel');
    ok(gateOf(c.held) && gateOf(c.live) && gateOf(c.disk) && c.state === 'connected', `CONTROL: without the door's cancelled check the consent lands after the disconnect (live ${c.live} / disk ${c.disk}, state ${c.state} — the record the owner ended is connected again)`, JSON.stringify(c));
  }
  // (k) THE DOOR HELD DIRECTLY (a wrapper kind captures the deps.tokens the engine hands its adapter): every judgement
  // runs INSIDE the serialized write — two consents of one tick on an UNBOUND record end with exactly ONE written
  // (the second judged against the first's stamp; the record used to end bound to whichever was enqueued last);
  // a CAS write (`supersedes`) never lands on a CLEARED store, even one naming '' (a writer that read nothing)
  {
    const fake = require(path.join(REPO, 'src/channels/fake.js'));
    const run = async (engineModule, tag) => {
      const captured = {};
      const wrap = { ...fake.fakePoll, create(record, deps) { captured.tokens = deps.tokens; captured.rec = record; return fake.fakePoll.create(record, deps); } };
      const reg = CH.createChannelRegistry(); reg.register(wrap);
      const dir = path.join(ROOT, `r7-door-${tag}`); fs.mkdirSync(path.join(dir, 'channels'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [{ id: 'fp', kind: 'fake-poll', label: 'fp', enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: { enabled: true, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null, samples: [] }, scan: null }] }));
      const e = engineModule.create({ dataDir: dir, registry: reg, env: {}, now, broadcast: () => {}, log: quiet, ...FAST_PACE });
      await e.pass('fp', { force: true }).catch(() => {});
      const door = captured.tokens; const rt = () => { const t = door.read().token; return t ? t.refresh_token : null; };
      const w = (t, meta) => door.write(t, meta).then((x) => x, (err) => ({ err: err.code }));
      const [c1, c2] = await Promise.all([w({ refresh_token: 'P', access_token: 'p', email: 'person@x.com' }, { consent: true }), w({ refresh_token: 'Q', access_token: 'q', email: 'stranger@x.com' }, { consent: true })]);
      const twoConsents = { c1, c2, held: rt(), identity: captured.rec.identity && captured.rec.identity.email };
      await door.clear();
      const cleared = { named: await w({ refresh_token: 'C', access_token: 'c', email: 'person@x.com' }, { supersedes: 'P' }), blank: await w({ refresh_token: 'D', access_token: 'd', email: 'person@x.com' }, { supersedes: null }), held: rt() };
      e.stop();
      return { twoConsents, cleared };
    };
    const real = await run(ENG, 'real');
    ok(real.twoConsents.c1.written === true && real.twoConsents.c2.err === 'forbidden' && real.twoConsents.held === 'P' && real.twoConsents.identity === 'person@x.com', `(k) two consents in one tick on an unbound record: the first lands, the second is judged against ITS stamp and refused (held ${real.twoConsents.held}, bound to ${real.twoConsents.identity})`, JSON.stringify(real.twoConsents));
    ok(real.cleared.named.superseded === true && real.cleared.named.held === null && real.cleared.blank.superseded === true && real.cleared.held === null, '(k) a CAS write never lands on a CLEARED store — naming the old token or naming nothing (a writer that read no token has nothing to persist; a landing would resurrect a disconnected account)', JSON.stringify(real.cleared));
    // CONTROL: the identity judgement lifted out of the serialized callback (judged once, before the store's await — the r6 shape) ⇒ both consents land, the record ends bound to the stranger
    const src = engineSource(REPO);
    const hoisted = src.replace("            const held = heldIdentity(rec, read().token);\n            const mm = identityMismatch(held, offered);\n            if (mm) { verdict = { written: false, mismatch: mm }; return; }\n", '')
      .replace("        let verdict = { written: true };\n        try {\n          await store.adapters.update(() => {\n            if (consent) {", "        let verdict = { written: true };\n        { const held0 = heldIdentity(rec, read().token); const mm0 = identityMismatch(held0, offered); if (mm0) throw new ChannelError('forbidden', mismatchSentence(rec.label || rec.id, mm0), { retryable: false, detail: { identityMismatch: mm0 } }); }\n        try {\n          await store.adapters.update(() => {\n            if (consent) {");
    ok(hoisted !== src && hoisted.split('heldIdentity(rec, read().token)').length === src.split('heldIdentity(rec, read().token)').length, 'CONTROL fixture: the identity judgement hoisted out of the serialized callback in an engine copy');
    const ENG6 = ownHook(require(MUTA.write(ENGINE_PATH, hoisted, 'hoisted-judgement')));
    const ctl = await run(ENG6, 'hoisted');
    ok(ctl.twoConsents.c1.written === true && ctl.twoConsents.c2.written === true && ctl.twoConsents.identity === 'stranger@x.com', `CONTROL: judged before the await, BOTH consents land and the record ends bound to the stranger (${ctl.twoConsents.identity})`, JSON.stringify(ctl.twoConsents));
  }
  // ── verify r8 ──
  // (l) THE WRITE IS THE FACT — a cancel landing BETWEEN the door's callback (the consent on disk) and the loopback's
  // report: r7's loopback overrode the report ({ok:false, "nothing was connected"}) over a token on disk — the record
  // connected, its last sign-in line contradicting it, no pass kicked; a stop() there stamped adapters.json AFTER
  // store.close(). Now the loopback reports what the exchange DID (resolved = landed; a late cancel is CARRIED for the
  // pending path, whose durable write is still ahead), onAuthDone judges a disconnect-since by the record, and nothing
  // is written after stop() — the engine's stop is a cancel the door reads too.
  {
    const OL_PATH = path.join(REPO, 'src/oauth-loopback.js'); const OL8 = require(OL_PATH);
    const landAsync = (flow, code) => { const cu = new URL(flow.consentUrl); return get(`${flow.redirectUri}/?state=${cu.searchParams.get('state')}&code=${code}`); };
    const rtOf = (dir, rec) => (rec && rec.auth && rec.auth.tokenEnc ? JSON.parse(SB.secretBox(path.join(dir, '.channels-key')).dec(rec.auth.tokenEnc)).refresh_token : null);
    /** a WRITE is the atomic rename (a new inode) — the same bytes rewritten are still a write after stop */
    const stamp = (dir) => { const f = path.join(dir, 'channels', 'adapters.json'); const st = fs.statSync(f); return `${st.ino}:${st.mtimeMs}:${fs.readFileSync(f, 'utf-8')}`; };
    /** google12 with PER-CODE profile holds (two consents in flight at once) and a per-code refresh token */
    const googleR8 = () => {
      const st = { sends: 0, n: 0, issued: new Map(), access: new Map(), codeOf: new Map(), holds: new Map(), profileCalls: new Map() };
      const client = (id) => (id || '').split('.')[0];
      const issue = (c, code) => { st.n++; const at = `ya29.${c}-${st.n}`; st.access.set(at, clock + 3599e3); if (code) st.codeOf.set(at, code); return at; };
      const fetchFn = async (url, init = {}) => {
        const u = new URL(String(url)); const form = init.body ? Object.fromEntries(new URLSearchParams(String(init.body))) : null;
        if (u.hostname === 'oauth2.googleapis.com') {
          if (form.grant_type === 'authorization_code') { const c = client(form.client_id); const rt = `1//${c}-${form.code}-${++st.n}`; st.issued.set(rt, c); return jsonRes({ access_token: issue(c, form.code), expires_in: 3599, refresh_token: rt, scope: gmail.SCOPE, token_type: 'Bearer' }); }
          const c = client(form.client_id); if (st.issued.get(form.refresh_token) !== c) return jsonRes({ error: 'invalid_grant', error_description: 'Token has been expired or revoked.' }, 400);
          return jsonRes({ access_token: issue(c, null), expires_in: 3599, scope: gmail.SCOPE, token_type: 'Bearer' });
        }
        const at = String((init.headers || {}).Authorization || '').replace(/^Bearer /, ''); const exp = st.access.get(at);
        if (!exp || exp <= clock) return jsonRes({ error: { code: 401, message: 'Invalid Credentials' } }, 401);
        st.sends++;
        const p = u.pathname.replace('/gmail/v1/users/me', '');
        if (p === '/profile') { const code = st.codeOf.get(at) || null; st.profileCalls.set(code, (st.profileCalls.get(code) || 0) + 1); const h = st.holds.get(code); if (h) await h.p; return jsonRes({ emailAddress: 'member.a@example.com', historyId: '100' }); }
        if (p === '/threads') return jsonRes({ threads: [{ id: 'thr_a' }] });
        if (/^\/threads\/[^/]+$/.test(p)) return jsonRes({ id: 'thr_a', messages: [{ id: 'm1', internalDate: String(T0), payload: { headers: [{ name: 'Subject', value: 'S' }, { name: 'From', value: 'x@example.com' }] } }] });
        if (p === '/history') return jsonRes({ historyId: '100' });
        return jsonRes({ error: { code: 404, message: 'unrouted' } }, 404);
      };
      const hold = (code) => { let release; const p = new Promise((x) => { release = x; }); st.holds.set(code, { p, release }); return () => { st.holds.delete(code); release(); }; };
      const waitHeld = async (code) => !!(await until(() => st.profileCalls.get(code) > 0, 5000, `the ${code} consent's profile read in flight`));   // B-5ab4's 453 follow: a FORMATION fact under a 5 s ceiling (it was 200 × 5 ms)
      return { st, fetchFn, hold, waitHeld };
    };
    /** the real loopback (or a copy), `exchange` wrapped so a human act runs AFTER the adapter's write and BEFORE the exchange returns */
    const wrapped = (OL, { timeoutMs = null } = {}) => { const real = OL.createOAuthLoopback({ now: () => Date.now(), log: quiet }); const h = { after: null }; return { ...real, h, begin: (o) => real.begin({ ...o, ...(timeoutMs ? { timeoutMs } : {}), exchange: async (a) => { const r = await o.exchange(a); if (h.after) { const f = h.after; h.after = null; await f(); } return r; } }) }; };
    // B-5ab4's 453 follow ((l3) «deadline-after», 主开发 r14530): THE FLOW's OWN DEADLINE, CAPTURED — the timer the loopback arms at its
    // begin (the one with the flow's own delay, a value nothing else uses) is held by the leg instead of the clock, so the leg FIRES it
    // after the write has landed (by construction, whatever the machine's speed) and sees whether the loopback released it at the end
    const captured = (base, cap) => ({ ...base, begin: async (o) => {
      if (!cap.on) return base.begin(o);   // only the flow the leg names (cap.on) — the connect before it keeps its own clock
      cap.on = false;
      const ST = globalThis.setTimeout, CT = globalThis.clearTimeout, handle = { unref() { return handle; }, ref() { return handle; }, hasRef() { return false; } };
      globalThis.setTimeout = function (fn, ms, ...a) { if (ms === cap.ms && !cap.fire) { cap.fire = () => fn(...a); return handle; } return ST.call(this, fn, ms, ...a); };
      globalThis.clearTimeout = function (t) { if (t === handle) { cap.released = true; return undefined; } return CT.call(this, t); };
      cap.restore = () => { globalThis.clearTimeout = CT; };
      try { return await base.begin(o); } finally { globalThis.setTimeout = ST; }
    } });
    const boot = (engineModule, name, { OL = null, timeoutMs = null, capture = null } = {}) => {
      const v = googleR8(); const dir = path.join(ROOT, `r8-${name}`); fs.mkdirSync(dir, { recursive: true });
      const ints = STORE.create({ dataDir: path.join(dir, 'int'), env: {}, now, broadcast: () => {}, drivePresets: () => P12, log: quiet });
      const lines = []; const log = { log: (...a) => lines.push(a.join(' ')), warn: (...a) => lines.push(a.join(' ')), error: (...a) => lines.push(a.join(' ')) };
      const oauth = OL ? (capture ? captured(wrapped(OL, { timeoutMs }), capture) : wrapped(OL, { timeoutMs })) : null;
      const e = engineModule.create({ dataDir: dir, env: {}, now, broadcast: () => {}, integrations: ints, fetch: v.fetchFn, log, ...(oauth ? { oauth } : {}), ...FAST_PACE });
      return { e, v, dir, oauth, lines };
    };
    const connected = async (c) => { const r = await c.e.connect('gmail', { credentialKey: 'cluster:org1' }); await land(r.flow, 'c0'); await c.e.pass('gmail', { force: true }); return rtOf(c.dir, row(c.e)); };
    // 主开发 r12288 (lane nl-mounts): THE CONNECTED LINE AS THE PRODUCT WRITES IT NOW — onAuthDone (src/server/channels-auth.js) says
    // `[channels] <row id>: connected`, the account by its row id and never the person's address (B-ae8c, r11934). The reader of the
    // old words «connected as member» read a line no longer written: the positive legs red, the negative legs blind. The WHOLE line is
    // read, so a negative leg can fail on it again; the product's line is pinned below beside its two reds
    const CONNECTED_LINE = '[channels] gmail: connected';
    let isConnectedLine = (l) => l === CONNECTED_LINE;
    // 主开发 r12714 / r12736 (lane bl-tests-a, on r12288's reader): THE ANCHOR — the product's two connected lines (onAuthDone's, the one
    // read above, and the connect's «connected (KEY)»), each found exactly once in the engine's text (the ANCHOR leg below): a later cut
    // of those words is red here by name. `saidFor` renders those very lines for this row — what each «no line» leg must cross on
    const CONNECTED_SAID = ["log.log(`[channels] ${rec.id}: connected (${rec.credentialKey})`);", "if (r && r.ok) log.log(`[channels] ${rec.id}: connected`);"];
    const saidFor = (key) => CONNECTED_SAID.map((n) => n.slice(n.indexOf('`') + 1, n.lastIndexOf('`')).replace('${rec.id}', 'gmail').replace('${rec.credentialKey}', key));
    const snap = (c, s0) => { const rec = row(c.e); const disk = diskOf(c.dir).find((x) => x.id === 'gmail'); const view = c.e.adapterView(rec); return { live: rtOf(c.dir, rec), disk: rtOf(c.dir, disk), state: view.auth.state, key: rec.credentialKey, err: rec.lastAuthError, calls: c.v.st.sends - s0, connectedLine: c.lines.some((l) => isConnectedLine(l)), plantedLine: [...c.lines, ...saidFor((rec && rec.credentialKey) || 'cluster:org1')].some((l) => isConnectedLine(l)) }; };
    // (l1) the five acts in the window — cancel / a newer sign-in / the timer's cancel / disconnect / stop()
    const STARTS_PASS = new Set(['cancel', 'timeout', 'newer']);   // the consent stands on a connected record of a running engine (disconnect / stop: none)
    const late = async (engineModule, OL, act, tag) => {
      const c = boot(engineModule, `late-${act}-${tag}`, { OL }); const { e, v, dir, oauth, lines } = c;
      const t0 = await connected(c);
      const rel = v.hold('cA'); const r1 = await e.reauthorize('gmail', {}); const flowA = r1.flow.flowId; const landing = landAsync(r1.flow, 'cA'); const held = await v.waitHeld('cA');
      let stampAtStop = null; let acted = false; let actEnded = false;
      oauth.h.after = async () => { acted = true; if (act === 'cancel') await e.cancelAuth('gmail'); else if (act === 'newer') await e.reauthorize('gmail', {}); else if (act === 'timeout') e.oauth.cancel(flowA, 'timeout'); else if (act === 'disconnect') await e.disconnect('gmail'); else if (act === 'shutdown') { e.stop(); e.oauth.stopAll(); stampAtStop = stamp(dir); } actEnded = true; };
      // (the suite's clock is FIXED: a second ok pass at the same clock writes the SAME lastPass — one tick makes this pass's own end seen)
      clock += 1; const s0 = v.st.sends; lines.length = 0; const before = passMarks(e); rel(); await landing;
      // r349 (主开发; hosted 44774335413 try 1 printed «acted false», the flow's report still empty — read too early): WHAT HAPPENED,
      // never a fixed sleep. The landing answers the browser BEFORE its exchange returns: the act inside the exchange ENDED (the stop
      // act judged on the act itself), flow A's done hook ENDED (where a write after stop would land), and an act whose consent stands
      // and so starts a pass (onAuthDone kicks one when the flow reports ok on a connected record of a running engine) — that pass MOVED
      const waited = { act: !!(await until(() => actEnded, 5000, `(l) the ${act} act inside flow A's exchange ending`)) };
      const hA = await until(() => HOOKS.get(flowA), 5000, `(l) flow A's done hook after the ${act} act`); waited.hook = !!hA;
      waited.pass = hA && hA.ok && STARTS_PASS.has(act) ? !!(await until(() => passMoved(e, before, hA.id), 5000, `(l) the pass flow A's report kicked after the ${act} act`)) : null;
      // what the judgement waits for HAPPENED — a wait that never came is red by name, never a slow green at its bound
      ok(gateOf(waited.act) && gateOf(waited.hook) && waited.pass !== false, `(l) [${tag}] ${act}: what the judgement waits for happened — the act's end, flow A's done hook${waited.pass === null ? '' : ', the pass it kicked'}`, JSON.stringify(waited));
      const o = { held, acted, t0, ...snap(c, s0) }; const st = e.oauth.status(flowA) || {}; o.flowOk = st.ok; o.flowCancelled = st.cancelled; o.landed = o.disk !== null && o.disk !== t0;
      o.newerRunning = !!e.oauth.runningFor('gmail'); o.writtenAfterStop = stampAtStop !== null && stamp(dir) !== stampAtStop;
      if (act !== 'shutdown') { if (act === 'newer') await e.cancelAuth('gmail'); e.stop(); }
      return o;
    };
    { const src = engineSource(REPO), at = CONNECTED_SAID.map((n) => src.split(n).length - 1);
      ok(at.every((k) => k === 1), `(l) r12736 ANCHOR: the product's two connected lines, each found exactly once in the engine's text (${at.join(' / ')}) — «${saidFor('KEY').join('» / «')}»; the reader takes the first one onAuthDone writes, the shown reds below plant them`, CONNECTED_SAID); }
    for (const act of ['cancel', 'timeout']) {
      const o = await late(ENG, OL8, act, 'real');
      ok(gateOf(o.held) && gateOf(o.acted) && gateOf(o.landed) && o.flowOk === true && o.flowCancelled === (act === 'cancel' ? 'cancelled' : act) && o.err === null && o.state === 'connected' && gateOf(o.connectedLine) && o.calls > 0, `(l) ${act} between the door's callback and the report: the write stands (${o.disk}), the flow reports ok:${o.flowOk} (cancelled carried: ${o.flowCancelled}), no error line, connected, the pass kicked (${o.calls} calls)`, JSON.stringify(o));
    }
    // r12288's reds — the reader can fail both ways: (a) pointed at the OLD words it reads no connected line where the product writes one
    // (the positive legs above would be red); (b) a copy of the engine that writes the connected line on the DISCONNECTED road turns the
    // negative leg red. And the product's own line, once, where onAuthDone reports a consent that stands
    ok(engineSource(REPO).split("    if (r && r.ok) log.log(`[channels] ${rec.id}: connected`);").length === 2, `r12288: onAuthDone writes the connected line the reader reads — «${CONNECTED_LINE}» for the gmail row, by its row id`);
    { const keep = isConnectedLine; isConnectedLine = (l) => /: connected as member/.test(l);
      let o = null; try { o = await late(ENG, OL8, 'cancel', 'old-reader'); } finally { isConnectedLine = keep; }
      ok(gateOf(o.held) && gateOf(o.acted) && gateOf(o.landed) && o.state === 'connected' && o.calls > 0 && o.connectedLine === false,
        'r12288 RED CONTROL (the reader of the old words «connected as member»): the same cancel leg, the consent standing and its pass run, reads NO connected line — the positive legs above go red on it', JSON.stringify(o)); }
    { const o = await late(ENG, OL8, 'newer', 'real');
      ok(gateOf(o.held) && gateOf(o.acted) && gateOf(o.landed) && o.flowOk === true && o.err === null && o.state === 'connected' && verdictOf(o.newerRunning), `(l) a NEWER sign-in begun after the older's write: the older's consent stands (${o.disk}) and reports ok, no error line, the newer flow running`, JSON.stringify(o)); }
    { const o = await late(ENG, OL8, 'disconnect', 'real');
      ok(gateOf(o.held) && gateOf(o.acted) && o.live === null && o.disk === null && o.state !== 'connected' && o.err === null && !o.connectedLine && o.calls === 0 && o.flowOk === true, `(l) a disconnect after the write, before the report: the disconnect stands (live ${o.live} / disk ${o.disk}), no "connected" line, no pass (${o.calls} calls), no error line — the flow itself reports ok (its consent DID land)`, JSON.stringify(o));
      ok(o.connectedLine === false && o.plantedLine === true, `(l) r12736 RED SHOWN, the disconnect: the product's own connected line said in this scene's journal ⇒ this leg's «no "connected" line» CROSSES on it (it reads the product's words, never a dead pattern)`, JSON.stringify({ connectedLine: o.connectedLine, plantedLine: o.plantedLine })); }
    { const ENGP = patchedEngine([["the sign-in landed and the account was disconnected since — the disconnect stands`); if (!engineCtx.stopped) notify([]); return; }",
        "the sign-in landed and the account was disconnected since — the disconnect stands`); log.log(`[channels] ${rec.id}: connected`); if (!engineCtx.stopped) notify([]); return; }"]]);   // r12288 (b): the connected line planted on the disconnected road
      const o = await late(ENGP, OL8, 'disconnect', 'planted');
      ok(gateOf(o.held) && gateOf(o.acted) && o.live === null && o.disk === null && o.connectedLine === true,
        'r12288 RED CONTROL (a connected line planted on the disconnected road, in a copy): the disconnect leg reads it — its «no "connected" line» goes red', JSON.stringify(o)); }
    { const o = await late(ENG, OL8, 'shutdown', 'real');
      ok(gateOf(o.held) && gateOf(o.acted) && gateOf(o.landed) && !o.writtenAfterStop && o.calls === 0 && !o.connectedLine, `(l) stop() after the write, before the report: the write stands (${o.disk}), NOTHING written after stop, no pass, no "connected" line`, JSON.stringify(o));
      ok(o.connectedLine === false && o.plantedLine === true, `(l) r12736 RED SHOWN, the stop: the product's own connected line said in this scene's journal ⇒ this leg's «no "connected" line» CROSSES on it (it reads the product's words, never a dead pattern)`, JSON.stringify({ connectedLine: o.connectedLine, plantedLine: o.plantedLine })); }
    // CONTROL: a loopback copy with r7's override (a cancel mid-exchange ⇒ {ok:false} whatever the exchange did) ⇒ the report contradicts the disk (RED as asserted)
    { const src = fs.readFileSync(OL_PATH, 'utf-8'); const needle = "      st.error = null;\n      if (st.cancelled) log.warn && log.warn(`[oauth-loopback] ${st.id}: a ${st.cancelled} arrived after the exchange had completed — the consent stands, the report says ok`);\n";
      if (src.split(needle).length !== 2) throw new Error('control needle (loopback r8 report) not found exactly once');
      const OL7 = require(MUTA.write(OL_PATH, src.replace(needle, "      st.error = st.cancelled ? 'the sign-in was cancelled while it was being completed — nothing was connected' : null;\n      if (st.cancelled) st.result = null;\n"), 'r7-override'));
      const o = await late(ENG, OL7, 'cancel', 'ctl');
      ok(gateOf(o.held) && gateOf(o.acted) && gateOf(o.landed) && o.flowOk === false && o.state === 'connected' && gateOf(/nothing was connected/.test(o.err || '')) && !o.connectedLine && o.calls === 0, `CONTROL: with r7's override the report says cancelled ("${o.err}") while the token is on disk (${o.disk}, state ${o.state}) and no pass runs — the contradiction`, JSON.stringify(o));
      ok(o.connectedLine === false && o.plantedLine === true, `(l) r12736 RED SHOWN, the r7 control: the product's own connected line said in this scene's journal ⇒ this leg's «no "connected" line» CROSSES on it (it reads the product's words, never a dead pattern)`, JSON.stringify({ connectedLine: o.connectedLine, plantedLine: o.plantedLine })); }
    // CONTROL: an engine copy without onAuthDone's stop guard ⇒ adapters.json written after store.close() (RED as asserted)
    { const ENG7 = patchedEngine([["    if (engineCtx.stopped) { log.log(`[channels] ${rec.id}: a sign-in completed after the engine stopped — nothing is written after stop (${r && r.ok ? 'its consent had landed and stands' : (r && r.error) || 'the consent flow failed'})`); return; }\n", '']]);
      const o = await late(ENG7, OL8, 'shutdown', 'ctl');
      ok(gateOf(o.held) && gateOf(o.acted) && verdictOf(o.writtenAfterStop), `CONTROL: without the stop guard onAuthDone writes adapters.json after stop() (written after stop: ${o.writtenAfterStop})`, JSON.stringify(o)); }
    // (l2) stop() while the exchange is IN FLIGHT, the engine's OWN loopback: refused by name, nothing written after stop, the listener closed
    { const c = boot(ENG, 'stop-inflight'); const { e, v, dir, lines } = c; const t0 = await connected(c);
      const rel = v.hold('cA'); const r1 = await e.reauthorize('gmail', {}); const landing = landAsync(r1.flow, 'cA'); await v.waitHeld('cA');
      const s0 = v.st.sends; lines.length = 0; e.stop(); const b0 = stamp(dir); const st0 = e.oauth.status(r1.flow.flowId);
      rel(); await landing; const h2 = await until(() => HOOKS.get(r1.flow.flowId), 5000, '(l2) the stopped flow\'s done hook, its released exchange refused');   // r349 (the class): the exchange reports once when it returns
      const o = snap(c, s0); const st = e.oauth.status(r1.flow.flowId) || {}; const port = await get(`${r1.flow.redirectUri}/`);
      ok(!!h2 && gateOf(st0) && st0.cancelled === 'shutdown' && o.disk === t0 && o.live === t0 && st.ok === false && gateOf(/ended by a shutdown/.test(st.error || '')) && stamp(dir).split(':').slice(2).join(':') === b0.split(':').slice(2).join(':') && o.calls === 0 && port.status === 0, `(l2) stop() mid-exchange: the door refused by name ("${st.error}"), the token untouched (${o.disk}), adapters.json's STATE unchanged after stop (the refused door still rides the store's unconditional atomic rewrite — same bytes, new inode: recorded), no vendor call, the listener closed (${port.body})`, JSON.stringify({ o, st, st0, sameBytes: stamp(dir).split(':').slice(2).join(':') === b0.split(':').slice(2).join(':'), sameInode: stamp(dir).split(':')[0] === b0.split(':')[0] })); }
    // (l3) the flow's OWN deadline (a real 300 ms one): mid-exchange ⇒ refused by name, untouched; after the write ⇒ stands
    { const c = boot(ENG, 'deadline-mid', { OL: OL8, timeoutMs: 300 }); const { e, v } = c; const t0 = await connected(c);
      const rel = v.hold('cA'); const r1 = await e.reauthorize('gmail', {}); const landing = landAsync(r1.flow, 'cA'); await v.waitHeld('cA');
      await until(() => (e.oauth.status(r1.flow.flowId) || {}).cancelled === 'timeout', 3000, '(l3) the flow\'s own 300 ms deadline firing mid-exchange');
      const st0 = e.oauth.status(r1.flow.flowId); const s0 = v.st.sends; rel(); await landing; await until(() => HOOKS.get(r1.flow.flowId), 5000, '(l3) the refused landing\'s done hook');
      const o = snap(c, s0);
      ok(gateOf(st0) && st0.cancelled === 'timeout' && o.disk === t0 && gateOf(/past its time limit/.test(o.err || '')) && o.calls === 0 && o.state === 'connected', `(l3) the deadline fired mid-exchange: refused by name ("${o.err}"), the record untouched (${o.disk}), no pass`, JSON.stringify(o)); e.stop();
      // B-5ab4's 453 follow (r14530): the deadline AFTER the write, by construction — the reauthorize's own deadline CAPTURED (the leg
      // holds the timer the loopback armed: a real 300 ms one raced the landing on a slow runner) and FIRED once the write has landed
      const cap = { ms: 30011, on: false, fire: null, released: false, restore: null };
      const c2 = boot(ENG, 'deadline-after', { OL: OL8, timeoutMs: cap.ms, capture: cap }); const t02 = await connected(c2);
      cap.on = true; const r2 = await c2.e.reauthorize('gmail', {}); const s02 = c2.v.st.sends; await land(r2.flow, 'cA'); const w = snap(c2, s02);
      const armed = typeof cap.fire === 'function', released = cap.released; if (armed) cap.fire();   // the deadline fires NOW — after the write
      const a = snap(c2, s02); const st2 = c2.e.oauth.status(r2.flow.flowId) || {}; if (cap.restore) cap.restore();
      if (!armed) ok(false, '(l3) NOT FORMED: the reauthorize\'s flow armed no deadline the leg could hold — nothing judged', JSON.stringify({ w, st2 }));
      else ok(w.disk !== t02 && a.disk === w.disk && a.err === null && st2.ok === true && st2.cancelled === null && released === true, `(l3) the deadline after the write: the write stands (${a.disk}), no refusal, the flow ok:${st2.ok} cancelled:${st2.cancelled} — its deadline released at the flow's end (${released}) and, fired after the write, a no-op`, JSON.stringify({ w, a, st2, released }));
      c2.e.stop(); }
    // (l4) THE PENDING PATH UNDER `superseded` — 20 orderings on the real engine (10 the record's door = a same-client
    // re-authorize, 10 the pending path = a client-switch rebind): A's exchange in flight, B (same account) begins ⇒ A
    // superseded; A answering first / after B's write is refused (never a second write); B cancelled or the account
    // disconnected while A is in flight ⇒ nothing written, the record as the owner left it; the refusal's tail says
    // what the record holds ("keeps its current sign-in" on a connected one, "nothing was connected" after a disconnect)
    const SEQS = [['A', 'B', 'rA', 'Bl', 'rB'], ['A', 'B', 'Bl', 'rB', 'rA'], ['A', 'B', 'Bl', 'rA', 'rB'], ['A', 'B', 'cB', 'rA'], ['A', 'B', 'Bl', 'cB', 'rB', 'rA'], ['A', 'B', 'Bl', 'cB', 'rA', 'rB'], ['A', 'B', 'dc', 'rA'], ['A', 'B', 'Bl', 'dc', 'rB', 'rA'], ['A', 'B', 'Bl', 'dc', 'rA', 'rB'], ['A', 'B', 'Bl', 'rB', 'dc', 'rA']];
    // THE VERDICT READS THE DISK — so it waits for the EVENT, the memory record's token ON disk: the record's write runs
    // after the browser's landing answers (onPendingDone / the door's write), is applied in memory, and lands when the
    // off-loop writer lands it (the hosted try 1 of 2.369.410 at load 2.3 read the file 120 ms after B's landing: live
    // 1//ch-cB-5, disk still the pre-flow token). Bounded by a COUNT of turns, then the store's own landed().
    const settled = async (c) => {
      for (let turn = 0; turn < 250; turn++) {
        const rec = row(c.e), disk = diskOf(c.dir).find((x) => x.id === 'gmail');
        if (rtOf(c.dir, rec) === rtOf(c.dir, disk)) break;
        await sleep(20);
      }
      await c.e.store.adapters.landed();
    };
    for (const pth of ['door', 'pend']) for (const [i, seq] of SEQS.entries()) {
      const c = boot(ENG, `ord-${pth}-${i}`); const { e, v } = c; const t0 = await connected(c); const key0 = row(e).credentialKey;
      const flows = {}; const rels = {}; const landings = {}; let cancelledB = false, disconnected = false; let sDc = 0; let tokenWrites = 0; const missed = [];
      const orig = e.store.adapters.update; e.store.adapters.update = (fn) => orig((ad) => { const rec = ad.adapters.find((x) => x.id === 'gmail'); const b = rec && rec.auth && rec.auth.tokenEnc; const r = fn(ad); const a = rec && rec.auth && rec.auth.tokenEnc; if (a && a !== b) tokenWrites++; return r; });
      const s0 = v.st.sends;
      for (const step of seq) {
        if (step === 'A' || step === 'B') { rels[step] = v.hold(`c${step}`); const r = await e.reauthorize('gmail', pth === 'pend' ? { credentialKey: 'cluster:channels' } : {}); flows[step] = r.flow; if (step === 'A') { landings.A = landAsync(r.flow, 'cA'); await v.waitHeld('cA'); } }
        else if (step === 'Bl') { landings.B = landAsync(flows.B, 'cB'); await v.waitHeld('cB'); }
        else if (step === 'rA' || step === 'rB') { rels[step[1]](); await landings[step[1]]; if (!(await until(() => HOOKS.get(flows[step[1]].flowId), 5000, `(l4) flow ${step[1]}'s done hook (${seq.join(' ')})`))) missed.push(step); }   // r349 (the class): the next step waits for this flow's report, never a sleep
        else if (step === 'cB') { cancelledB = true; await e.cancelAuth('gmail'); }
        else if (step === 'dc') { disconnected = true; await e.disconnect('gmail'); sDc = v.st.sends; }
      }
      await settled(c);   // the disk verdict waits for the write to land (never a longer sleep; r349: each release above waited for its flow's report)
      const r = snap(c, disconnected ? sDc : s0); const wroteA = /cA/.test(r.disk || ''); const wroteB = /cB/.test(r.disk || '');
      const bLanded = seq.includes('rB'); const bCancelled = cancelledB && (seq.indexOf('cB') < seq.indexOf('rB') || !bLanded); const dcAfterB = disconnected && bLanded && seq.indexOf('dc') > seq.indexOf('rB');
      let good, why;
      if (disconnected) { good = r.live === null && r.disk === null && r.state !== 'connected' && !wroteA && r.calls === 0 && tokenWrites === (dcAfterB ? 1 : 0) && (r.err === null || /nothing was connected/.test(r.err)); why = `disconnected — nothing of A written, token writes ${tokenWrites}, ${r.calls} calls after the disconnect, line ${JSON.stringify(r.err)}`; }
      else if (bCancelled) { good = r.disk === t0 && r.live === t0 && r.state === 'connected' && r.key === key0 && tokenWrites === 0 && (r.err === null || /keeps its current sign-in/.test(r.err)); why = `B cancelled — the pre-flow record (${r.disk}, ${r.key}), 0 token writes, line ${JSON.stringify(r.err)}`; }
      else { good = wroteB && !wroteA && tokenWrites === 1 && r.state === 'connected' && r.err === null && r.key === (pth === 'pend' ? 'cluster:channels' : key0); why = `B's consent is the ONE write (${r.disk}, ${r.key}), A refused, no error line`; }
      ok(gateOf(good) && !missed.length, `(l4) [${pth}] ${seq.join(' ')} ⇒ ${why}${missed.length ? ` — a report NEVER CAME for ${missed.join(', ')}` : ''}`, JSON.stringify({ ...r, tokenWrites, t0, missed }));
      e.stop();
    }
  }
}

// ── THE TREE IS NEVER WRITTEN (B-0220 generalized, batch r1) ──────────────
// Measured HERE, while the patched engine copies still exist (the scratch dir
// goes at exit). They used to be gitignored siblings,
// src/server/.channels-engine.prefix-*, that every src/ scanner running beside
// this suite read as a second engine. Five are unconditional (the pre-r4
// copies SKIP on a shallow clone).
// ── ⑬ lane channel-reauth-visible (userW inc-mvl9qdru-dlew: every Gmail account's refresh refused at 07:14 PT, nothing
// standing; his re-connect ended «not finished in time» and nothing was raised again): THE REAL GMAIL ADAPTER over the fake
// Google — a refused refresh files ONE urgent item at the first pass; Re-authorize in flight says `pending` and retracts
// nothing; a consent that fails re-asserts the SAME item; a good consent + the pass after it retract it. ──
console.log('⑬ lane channel-reauth-visible: a dead Gmail sign-in, end to end');
{
  const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
  const v13 = mkVendor();
  let refuse = false;
  const fetch13 = async (url, init = {}) => {
    const u = new URL(String(url));
    if (refuse && u.hostname === 'oauth2.googleapis.com' && /grant_type=refresh_token/.test(String(init.body || ''))) return jsonRes({ error: 'invalid_grant', error_description: 'Token has been expired or revoked.' }, 400);
    return v13.fetchFn(url, init);
  };
  const st13 = STORE.create({ dataDir: path.join(ROOT, 'store13'), env: {}, now, broadcast: () => {}, drivePresets: () => PRESETS, log: quiet });
  const d13 = path.join(ROOT, 'eng13'); fs.mkdirSync(d13, { recursive: true });
  const ut13 = new UserTodoManager({ dataDir: d13, expirySweepMs: 0 });
  const e13 = ENG.create({ dataDir: d13, env: {}, now, serverSetting: (k) => (/^channels\.(lark|gmail)RelayUrl$/.test(k) ? '' : undefined), broadcast: () => {}, integrations: st13, fetch: fetch13, log: quiet, userTodos: ut13, ...FAST_PACE });
  engines.push(e13);
  const items = () => ut13.snapshot().open.filter((i) => i.sessionKey === 'channels' && i.action && i.action.type === 'channel-reauth');
  const A13 = await consent(e13, 'gmail', { credentialKey: 'cluster:org1' }, 'c-a');
  const view = () => rowOf(e13, A13.id) || {};
  ok(gateOf(view().auth) && view().auth.state === 'connected' && view().authState === 'ok' && items().length === 0, 'fixture: member.a connected under org1, nothing to say');
  refuse = true; clock += 3600e3;
  await e13.pass(A13.id, { force: true });
  const it1 = items();
  ok(it1.length === 1 && it1[0].urgency === 'urgent' && it1[0].text === 'member.a@example.com (Gmail): sign-in expired — re-authorize' && it1[0].i18n.text.params.cause.key === 'the vendor refused the refresh token' && view().authState === 'expired' && view().authCause === 'refresh-refused',
    `Google's invalid_grant at the FIRST pass ⇒ ONE urgent item naming the login (${JSON.stringify(it1.map((i) => i.text))}), the view expired / refresh-refused`, JSON.stringify(view().authState));
  const r1 = await e13.reauthorize(A13.id, {});
  ok(gateOf(r1.flow) && view().authState === 'pending' && items().length === 1 && items()[0].id === it1[0].id, 'Re-authorize in flight: the view says pending, the item stands (a started consent retracts nothing)');
  await land(r1.flow, 'c-unknown');
  const it2 = items();
  ok(it2.length === 1 && it2[0].id === it1[0].id && it2[0].i18n.text.params.cause.key === 'the sign-in was not finished' && view().authState === 'expired' && view().authCause === 'consent-unfinished',
    'a consent that FAILED re-asserts the SAME item — its words «the sign-in was not finished»', JSON.stringify(it2.map((i) => i.i18n && i.i18n.text)));
  ut13.setStatus(it1[0].id, 'dismissed');
  const r2 = await e13.reauthorize(A13.id, {});
  await land(r2.flow, 'c-unknown');
  ok(items().length === 1 && items()[0].id === it1[0].id, 'dismissed, then another unfinished consent: the item is back (the account still cannot sign in)');
  refuse = false;
  const r3 = await e13.reauthorize(A13.id, {});
  // r349 (the class): the landing's PASS waited for (land with the engine), then the item's own resolution — the engine retracts the
  // sign-in item AFTER that pass's lastPass write (channels-engine retractSignin), never a sleep
  clock += 1; await land(r3.flow, 'c-a', { eng: e13 });   // (one tick: the pass's own lastPass is then seen to move)
  await until(() => (ut13.get(it1[0].id) || {}).status === 'done', 5000, '⑬ the sign-in item retracted by the pass after the good consent');
  const done = ut13.get(it1[0].id) || {};
  ok(items().length === 0 && done.status === 'done' && done.resolvedBy === 'system' && view().authState === 'ok' && view().auth.state === 'connected',
    'a good consent + the pass after it: the item is done by the engine, the view ok', JSON.stringify({ status: done.status, by: done.resolvedBy, a: view().authState }));
  e13.oauth.stopAll(); e13.stop(); ut13.stop();
}

console.log('tree: the patched copies never touch the tree');
console.log('⑳ B-5ab4 (主开发 r13975): THE SAME MAILBOX ADDED BACK TAKES ITS EARLIER LINK\'s ARCHIVE BACK — by the address the vendor states at the consent; never another mailbox\'s, never the earlier link\'s grants');
{
  const CDm = require(path.join(REPO, 'src/server/channels-cold-doors.js'));
  const WORKER = { kind: 'agent', id: 'agent-1', name: 'Worker' };
  // (B) an attachment of an old thread KEPT under the account's id (data/channels/files: its path is the account id's, src/channel-files.js layoutOf)
  const ATT_AT = now() - 3 * 86400e3, SPEC = (id) => ({ account: id, kind: 'gmail', conv: 'old_0', msg: 'm-old-0', msgAt: ATT_AT, att: 'k1', name: 'deck.pdf', mime: 'application/pdf' });
  const linkAs = async (e, code) => { const s = await e.startOAuth({ kind: 'gmail', clientPreset: 'org1' }); await land(s.flow, code); return (await e.connect('gmail', { flowId: s.flowId, credentialKey: 'cluster:org1', newAccount: true })).adapter.id; };
  const recOf = (e, id) => e.adapterRecords().adapters.find((r) => r.id === id);
  // 主开发 r13977 K1: the raw-API tier rows keyed by an id (the grants store's own door), and a tier the person gives on that id
  const APIm = require(path.join(REPO, 'src/channel-api.js'));
  const apiRowsOf = (e, id) => e.apiGrants().filter((g) => g && g.scope && g.scope.id === id).length;
  const plantTier = (e, id) => e.setApiGrants(id, [APIm.apiGrant({ principal: WORKER, cred: id, tier: 'read' })], { by: 'user' });
  const { UserTodoManager: UTM } = require(path.join(REPO, 'src/user-todos.js'));
  const todos = [];
  // the earlier link's archive of older mail, landed through the store as the walk lands it (three made-up threads)
  const archiveFor = async (e, id, n = 3) => {
    const LT = now() - 86400e3;
    await e.store.adapters.update(() => { recOf(e, id).linkedAt = LT; });
    e.store.cold.start();
    await e.store.cold.ready(id, { owner: CDm.ownerOf(recOf(e, id)), linkedAt: LT });
    await e.store.cold.land(id, Array.from({ length: n }, (_, i) => ({ id: `old_${i}`, title: `Made-up older thread ${i}`, participants: 'userL, userW', lastAt: LT - (i + 1) * 3600e3 })));
    await e.store.cold.settled(id);
    await e.store.adapters.update(() => { recOf(e, id).archive = { next: 1, bytes: 1 }; });
    return LT;
  };
  const scene = async ({ e, woke, dir }) => {
    const holder = await linkAs(e, 'c-a');   // another mailbox (member.a) holds the bare id, so the earlier link of member.d's is «gmail:<hex>»
    const first = await linkAs(e, 'c-d');
    const LT = await archiveFor(e, first);
    await e.setAccess(first, { kind: 'account' }, [{ principal: WORKER }]);
    const tierSet = !!((await plantTier(e, first)) || {}).ok && apiRowsOf(e, first) === 1;   // r13977 K1 (a): a raw-API tier the person gave the earlier link
    await e.store.files.put({ ...SPEC(first), stream: require('stream').Readable.from([Buffer.from('DECK!')]) });
    const hadGrant = (((e.adapterView(recOf(e, first)) || {}).accountGrain || {}).access || []).some((a) => a && a.principal && a.principal.id === WORKER.id);
    // the removal refuses an account still referenced (account-referenced, by design): the person releases the agent's access first;
    // what a removal does NOT count — the raw-API tier row — is what K1 (a) proves gone with it
    await e.setAccess(first, { kind: 'account' }, []);
    // B-c756 (主开发 r14451): the people memo of member.d's earlier link — the take-back of the SAME mailbox keeps it (its own)
    e.store.peopleWrite(first, { self: 'u-d-self', people: { 'u-d-friend': { name: 'A person member.d knows', at: 1 } } });
    const log0 = logLines.length;
    await e.remove(first);
    const tierAfterRemoval = apiRowsOf(e, first);   // K1 (a): none — a removed account keeps no grant of any kind
    // K1 (b): a tier row an OLDER removal left on the id (the release kept the tiers), planted now as a store written before this update holds it
    const stale = !!((await plantTier(e, first)) || {}).ok && apiRowsOf(e, first) === 1;
    const again = await linkAs(e, 'c-d');   // the SAME address, added back
    const againMemo = e.store.peopleRead(again);   // B-c756: the take-back's people — its own memo, kept
    const grantNow = (((e.adapterView(recOf(e, again)) || {}).accountGrain || {}).access || []).some((a) => a && a.principal && a.principal.id === WORKER.id);
    const tierNow = apiRowsOf(e, again);
    // r13976 (3) THE READ STATE: a watcher of the new link waits on its conversation BEFORE the archive is re-bound and served; the take-back
    // raises no unread count and wakes nobody — and the same counters count ONE for one live message after it (the positive control)
    await e.pass(again, { force: true });
    const C = Object.keys(e.store.index.live()).filter((k) => k.startsWith(`${again}/`)).map((k) => k.slice(again.length + 1)).sort()[0] || null;
    const ga = C ? await e.setGrain(again, { kind: 'account' }, { access: [{ principal: WORKER, authority: 'draft' }] }) : null;
    const gw = C ? await e.setGrain(again, { kind: 'conversation', convId: C }, { watchers: [{ principal: WORKER, delivery: 'wake' }] }) : null;
    const unread = () => (e.digest({ scope: 'totals' }) || {}).unreadTotal;
    const u0 = unread(), w0 = woke();
    await e.coldDoors.coldReady(recOf(e, again));
    // K7: the awaited FACT, never a sleep — the taken-back archive served by the store (a copy that took nothing back has nothing to wait for)
    if (recOf(e, again).archive) await until(() => { const x = e.store.cold.verdictOf(again); return x && x.verdict === null ? x : null; }, 5000, '⑳ the taken-back archive served');
    await e.pass(again, { force: true }); await e.settleWakes();
    const u1 = unread(), w1 = woke();
    const r = recOf(e, again);
    const v = e.store.cold.verdictOf(again);
    const row = (e.digest().adapters || []).find((a) => a.id === again) || {};
    const kb = await e.store.files.get(SPEC(again));   // the open's own kept check (channels-engine attachment): served from disk before any vendor read
    const keptBack = !!(kb && kb.file && fs.readFileSync(kb.file, 'utf8') === 'DECK!');
    let u2 = null, w2 = null;
    if (C) {
      // POSITIVE CONTROL (r14194's cure): one LIVE mail the vendor serves on the same mailbox, ingested by the real pass — the store's count
      // and the watcher's wake both see it (a record handed to onFresh alone is wakes only: it is never stored, so it counts no unread)
      // the adapter answers its mailbox's history from a memo for 20 s of the engine's clock (src/channels/gmail.js MAILBOX_MEMO_MS): the
      // scene's own pass above set it and this suite's clock has not moved since — the control's pass steps past it, else no /history is read
      clock += 25e3;
      VENDOR.accounts['c-d'].more = [...(VENDOR.accounts['c-d'].more || []), { id: 'live-1', threadId: 'thr_d', labelIds: ['INBOX', 'UNREAD'], internalDate: String(now() + 60e3), payload: { headers: [{ name: 'Subject', value: 'a live line' }, { name: 'From', value: 'Peer <peer@example.com>' }, { name: 'Date', value: 'x' }] } }];
      {
        await e.pass(again, { force: true });
        await e.settleWakes();
        u2 = await until(() => { const x = unread(); return typeof x === 'number' && x > u1 ? x : null; }, 3000, '⑳ the live message counted');
        w2 = woke();
        VENDOR.accounts['c-d'].more = [];   // the live mail taken off the mailbox again once the control has counted (主开发 r14275): later scenes link c-d afresh
      }
    }
    const journal = logLines.slice(log0).filter((l) => /take-back/.test(l));   // K7: the journal's take-back lines — the id and a code word
    // ANOTHER MAILBOX after it: member.d's archive removed again; member.e links — nothing of it is taken. The removal refuses an account
    // still referenced (account-referenced, by design): the scene releases what it granted above first (the agent's access, the watcher)
    await e.setAccess(again, { kind: 'account' }, []);
    if (C) await e.setGrain(again, { kind: 'conversation', convId: C }, { watchers: [] });
    await e.remove(again);
    const otherId = await linkAs(e, 'c-e');
    const o = recOf(e, otherId);
    // K1 (b) THE BARE ID REUSED BY ANOTHER MAILBOX: member.a's account removed, a tier row an older removal left on «gmail», member.b links
    // B-c756: member.a's people memo stands at its removal (a Gmail removal with no archive there keeps its folder)
    e.store.peopleWrite(holder, { self: 'u-a-self', people: { 'u-a-friend': { name: 'A person member.a knows', at: 1 } } });
    const holderFile = path.join(dir, 'channels', holder, 'people.json');
    const holderLanded = await untilC(() => (textOrNull(holderFile) || '').includes('u-a-self'));   // round 348 (5): ON DISK before the removal (the next life's half)
    await e.remove(holder);
    const staleBare = !!((await plantTier(e, holder)) || {}).ok && apiRowsOf(e, holder) === 1;
    const bId = await linkAs(e, 'c-b');
    const bMemo = e.store.peopleRead(bId);   // B-c756: what the agent of member.b's mailbox is shown as its people
    const peopleOf = (m) => ({ self: m.self, people: Object.keys(m.people || {}) });
    // round 348 (5): once the drop settles the earlier file is gone (or holds no earlier person), and the NEXT hub life reads nobody there
    const settled = await untilC(() => !(textOrNull(holderFile) || '').includes('u-a-self'), 3000);
    const people = { again: peopleOf(againMemo), bare: peopleOf(bMemo), holderLanded, settled, fileAbsent: textOrNull(holderFile) === null, next: nextLifePeople(holderFile, `scene-${path.basename(dir)}`, bId) };
    return { people, holder, first, again, LT, keptBack, takenFrom: r && r.archive ? r.archive.takenFrom : null, served: !!(v && v.verdict === null), line: !!(row.walk && row.walk.takenBack), hadGrant, grantNow,
      tierSet, tierAfterRemoval, stale, tierNow, read: { watched: !!(ga && ga.ok && gw && gw.ok), u0, u1, u2, w0, w1, w2 }, journal,
      other: { id: otherId, archive: !!(o && o.archive), line: !!(((e.digest().adapters || []).find((a) => a.id === otherId) || {}).walk || {}).takenBack },
      bare: { staleBare, id: bId, tier: apiRowsOf(e, bId) } };
  };
  // the wakes and notifications an engine hands its delivery (a wake, or a next-turn stash): counted, never sent anywhere
  const mkEng = (E, tag, more = {}) => {
    const d = path.join(ROOT, tag); fs.mkdirSync(d, { recursive: true });
    const handed = [];
    const deliver = { async deliverToConversation(cid, text, o) { handed.push({ cid, o }); return { ok: true, lane: 'message' }; }, stashFor(cid, en) { handed.push({ cid, stash: true }); return { stored: true }; } };
    const ut = new UTM({ dataDir: d, expirySweepMs: 0 }); todos.push(ut);
    const x = E.create({ dataDir: d, env: {}, now, serverSetting: (k) => (/^channels\.(lark|gmail)RelayUrl$/.test(k) ? '' : undefined), broadcast: () => {}, integrations, fetch: v.fetchFn, log: capLog, deliver, userTodos: ut, liveSessions: () => [{ cid: WORKER.id, name: WORKER.name, groups: [] }], ...FAST_PACE, ...more });
    engines.push(x); return { e: x, woke: () => handed.length, dir: d };
  };
  const a = await scene(mkEng(ENG, 'b5ab4-takeback'));
  ok(a.first !== 'gmail' && a.again === a.first && a.takenFrom === a.LT && a.served && a.line,
    `the same address added back TAKES its earlier link's id (${a.again}) and archive: the earlier link's time named once (re-bound), served, and the card says it once`, a);
  ok(a.keptBack, `(B) an attachment of an old thread kept under the earlier link's id is the taken-back archive's again: found by the same identity under ${a.again}, its bytes as kept — nothing fetched again`, a);
  ok(a.hadGrant && !a.grantNow, 'who may use the channel is the NEW link\'s own: the earlier link\'s grant of the account (an agent) was removed with it and never comes back with the archive', a);
  ok(a.tierSet && a.tierAfterRemoval === 0 && a.stale && a.tierNow === 0,
    'r13977 K1: the earlier link\'s raw-API tier leaves with its removal (none after it), and a tier row an older removal left on the id is CLEARED at the take-back\'s link before the record is made — the new link carries no tier', a);
  ok(a.bare.staleBare && a.bare.id === a.holder && a.bare.tier === 0, `r13977 K1: the bare id «${a.holder}» reused by ANOTHER mailbox (member.b) carries no tier an older removal left on it`, a.bare);
  const R = a.read;
  ok(R.watched && typeof R.u0 === 'number' && R.u1 === R.u0 && R.w0 === 0 && R.w1 === 0 && R.u2 === R.u1 + 1 && R.w2 === R.w1 + 1,
    `r13975 (i) / r13976 (3) THE READ STATE: the take-back raises no unread count (${R.u0} → ${R.u1}) and wakes or notifies nobody (${R.w1}) while a watcher waits — POSITIVE CONTROL: one live message on the same conversation counts ONE on both counters (${R.u2}, ${R.w2})`, R);
  ok(a.journal.some((l) => l.includes(`${a.again}: an earlier link's archive is taken back (take-back`)) && !a.journal.some((l) => /@/.test(l)),
    'K7: the journal names the take-back by the account\'s id and a code word — never the mailbox\'s address', a.journal);
  ok(a.other.id !== a.first && !a.other.archive && !a.other.line, `ANOTHER mailbox linked after it takes nothing (${a.other.id}: no archive, no line) — the archive belongs to the mailbox the vendor names`, a.other);
  const REL = patchedEngine([['const backOk = !!back && !recs.adapters.some((r) => r.id === back.acct);', 'const backOk = false;']]);
  const ar = await scene(mkEng(REL, 'b5ab4-release'));
  ok(ar.again !== ar.first && !ar.line && ar.takenFrom === null && !ar.keptBack, `RED (the release: no take-back, in a copy): the same address added back gets a NEW id (${ar.again}), its earlier archive stays dark and its kept attachment is not reachable`, ar);
  // RED K1 (b): the tip WITHOUT the clear at a link (both roads, placed changes in a copy) — the row an older removal left comes back with the id
  const NOCLEAR = patchedEngine([['    await clearIdGrants(rec, mod, avoid0, !tb0.unread);', '   '], ['    await clearIdGrants(rec, mod, avoid, !tb.unread);', '   ']]);
  const an = await scene(mkEng(NOCLEAR, 'b5ab4-noclear'));
  ok(an.stale && an.tierNow === 1 && an.bare.staleBare && an.bare.tier === 1, 'RED K1 (b) (the tip without the clear at a link, in a copy): the taken-back id and the reused bare id each carry the tier row an older removal left', { tierNow: an.tierNow, bare: an.bare });

  // B-c756 (主开发 r14451): THE PEOPLE MEMO — a new mailbox on a reused id is shown none of a removed mailbox's people (a leak across
  // accounts: an agent asking whom that mailbox knows); the same mailbox taken back keeps its own
  ok(a.bare.id === a.holder && a.people.bare.self === null && a.people.bare.people.length === 0,
    `B-c756: ANOTHER mailbox (member.b) linked on the bare id «${a.holder}» a removed mailbox (member.a) held is shown NONE of its people — neither its own id nor a person it knew`, JSON.stringify(a.people));
  ok(a.people.again.self === 'u-d-self' && a.people.again.people.includes('u-d-friend'),
    'B-c756 POSITIVE CONTROL: the SAME mailbox taken back keeps its people memo — its own id and the people it knew', JSON.stringify(a.people));
  ok(a.people.holderLanded && a.people.settled && a.people.fileAbsent && a.people.next.self === null && a.people.next.people.length === 0,
    'B-c756 (round 348 (5)) THE NEXT HUB LIFE: member.a\'s memo was on disk before its removal; once the drop settles its file is gone (by the writer\'s own door) and a second store over that folder reads nobody', JSON.stringify({ holderLanded: a.people.holderLanded, settled: a.people.settled, fileAbsent: a.people.fileAbsent, next: a.people.next }));
  // RED B-c756 (by construction): the tip WITHOUT the drop at a link (both roads, placed changes in a copy) — the reused id shows member.a's people
  const NODROP = patchedEngine([['    freshPeople(rec);   // B-c756: …and no people memo an earlier account left (dropped BEFORE the live adapter below reads it)', '   '], ['    freshPeople(rec);   // B-c756: …and no people memo an earlier account left — unless this is the same mailbox\'s take-back (kept)', '   ']]);
  const ad = await scene(mkEng(NODROP, 'c756-nodrop'));
  ok(ad.bare.id === ad.holder && ad.people.bare.self === 'u-a-self' && ad.people.bare.people.includes('u-a-friend') && ad.people.next.self === 'u-a-self',
    'RED B-c756 (the tip without the drop at a link, in a copy): the reused bare id shows member.a\'s own id and the people member.a knew to member.b\'s mailbox — in this life and in the next (the file kept)', JSON.stringify(ad.people));

  // K7 HELD OTHERS, end to end: two earlier archives of the same mailbox — the fuller is taken back, the other stays held and the card says so
  const heldScene = async ({ e }) => {
    const first = await linkAs(e, 'c-d');
    const LT = await archiveFor(e, first, 3);
    const owner = CDm.ownerOf(recOf(e, first));
    const Y = 'gmail:0000beef';   // an earlier link of the same mailbox whose record is long gone: one thread in its archive
    await e.store.cold.ready(Y, { owner, linkedAt: LT - 86400e3 });
    await e.store.cold.land(Y, [{ id: 'older_0', title: 'Made-up oldest thread', participants: 'userL, userW', lastAt: LT - 3 * 86400e3 }]);
    await e.store.cold.settled(Y);
    await e.remove(first);
    const again = await linkAs(e, 'c-d');
    const r = recOf(e, again);
    await e.coldDoors.coldReady(r);
    const row = (e.digest().adapters || []).find((x) => x.id === again) || {};
    const tb = row.walk && row.walk.takenBack;
    return { first, Y, again, threads: r && r.coldTakenBack ? r.coldTakenBack.threads : null, held: tb && Array.isArray(tb.heldOthers) ? tb.heldOthers.length : null };
  };
  const h = await heldScene(mkEng(ENG, 'b5ab4-held'));
  ok(h.again === h.first && h.threads === 3 && h.held === 1, `K7 held others: of two earlier archives of member.d's mailbox the fuller (3 threads, ${h.first}) is taken back; the other (${h.Y}, 1 thread) stays held and the card says one more is held`, h);
  const FEWER = patchedEngine([['back: list.length ? { ...list[0], others: list.slice(1) } : null', 'back: list.length ? { ...list[list.length - 1], others: list.slice(0, -1) } : null']]);
  const hr = await heldScene(mkEng(FEWER, 'b5ab4-held-red'));
  ok(hr.again !== hr.first, `RED (the last of the listing taken, in a copy): the smaller archive (${hr.again}) is taken back over the fuller one`, hr);

  // K7 TWO LINKS AT ONE STEP: both connects pass their listing together and mint from the records each read — neither sees the other's yet;
  // the update re-mints the second INSIDE the write (and clears that id's grants), so two mailboxes never share an id
  const twoScene = async ({ e }) => {
    const staleBare = !!((await plantTier(e, 'gmail')) || {}).ok && apiRowsOf(e, 'gmail') === 1;
    const s1 = await e.startOAuth({ kind: 'gmail', clientPreset: 'org1' }); await land(s1.flow, 'c-b');
    const s2 = await e.startOAuth({ kind: 'gmail', clientPreset: 'org1' }); await land(s2.flow, 'c-c');
    const doors = e.coldDoors, orphanFor0 = doors.orphanFor;
    let met = 0, open = null, openedBy = null; const both = new Promise((z) => { open = z; });
    // B-5ab4's 453 follow (主开发 r14530): the gate opens on the FACT (both connects listed); the ceiling — three times the product's own
    // 4000 ms take-back bound, never a 3000 ms clock under it — only ends a scene that never formed, said NOT FORMED by name (`openedBy`)
    const fallback = setTimeout(() => { if (!openedBy) openedBy = 'ceiling'; open(); }, 12000);
    doors.orphanFor = async (...args) => { const res = await orphanFor0(...args); if (++met === 2) { if (!openedBy) openedBy = 'both'; open(); } await both; return res; };
    let ids = null, threw = null;
    try { ids = (await Promise.all([s1, s2].map((s) => e.connect('gmail', { flowId: s.flowId, credentialKey: 'cluster:org1', newAccount: true })))).map((x) => x.adapter.id); }
    catch (err) { threw = (err && err.code) || String(err); }
    finally { clearTimeout(fallback); doors.orphanFor = orphanFor0; }
    const live = e.adapterRecords().adapters.map((x) => x.id);
    return { staleBare, met, openedBy, ids, threw, live, tiers: (ids || []).map((id) => apiRowsOf(e, id)) };
  };
  const once = (t) => !!(t.ids && t.ids.length === 2 && t.ids[0] !== t.ids[1] && t.ids.every((id) => t.live.filter((x) => x === id).length === 1));
  const t2 = await twoScene(mkEng(ENG, 'b5ab4-two'));
  if (t2.openedBy !== 'both') ok(false, 'NOT FORMED: K7 two links at one step — both connects did not list inside the ceiling (12 s); nothing judged', JSON.stringify(t2));
  else ok(t2.staleBare && t2.met === 2 && !t2.threw && once(t2) && t2.ids.includes('gmail') && t2.tiers.every((n) => n === 0),
    'K7 two links at one step: two mailboxes, two ids (the second re-minted as its write finds the first), each held once, neither with the tier row an older removal left on the bare id', JSON.stringify(t2));
  const REMINT = patchedEngine([['await store.adapters.update((a) => { taken = a.adapters.some((r) => r.id === rec.id);', 'await store.adapters.update((a) => { taken = !!rec.coldTakenBack && a.adapters.some((r) => r.id === rec.id);']]);
  const t2r = await twoScene(mkEng(REMINT, 'b5ab4-two-red'));
  if (t2r.openedBy !== 'both') ok(false, 'NOT FORMED: the K7 red (two links at one step, in a copy) — both connects did not list inside the ceiling; nothing judged', JSON.stringify(t2r));
  else ok(t2r.met === 2 && !once(t2r), 'RED (the re-mint only for a take-back, the release\'s condition, in a copy): the two links at one step share one id', JSON.stringify(t2r));

  // 主开发 r14065 V1: AN UNREAD LISTING NEVER HANDS OUT THE BARE ID — member.d's earlier archive stands in the bare kind's folder; the link's
  // listing FAILS (主开发 r14521: formed by construction — orphanFor reads a rejected listing as not read, r14105 W1 — never a held listing
  // against a short bound: the hosted runner's third link lost that race to a cold reader's start): the new record takes a random id, the
  // orphan stays an orphan, and the next link (the listing read, under the product's OWN take-back bound — a ceiling, its answer ends the
  // wait) takes it back
  // 主开发 r14524 / r14530 (round 355): SCENE ONE — THE BOUND EXPIRES, judged at the unread link: ONLY that link runs under the small
  // bound, by construction — THE SETUP (the bare kind's first link, its archive, its removal) on an engine with the product's OWN bound
  // over the same data folder, then the small-bound engine (50 ms) over that folder with its listing HELD until after the link returned
  // (the hold outlasts the bound whatever the machine's speed); once that late listing has ENDED, a third engine with the product's own
  // bound over the same folder gives the third link — it takes the archive back. A setup that did not take the bare id is NOT FORMED
  const boundScene = async (E, tag) => {
    const d = path.join(ROOT, tag); fs.mkdirSync(d, { recursive: true });
    const mk = (extra = {}) => E.create({ dataDir: d, env: {}, now, serverSetting: (k) => (/^channels\.(lark|gmail)RelayUrl$/.test(k) ? '' : undefined), broadcast: () => {}, integrations, fetch: v.fetchFn, log: capLog, ...extra, ...FAST_PACE });
    const halt = (x) => { try { x.oauth && x.oauth.stopAll(); x.stop(); } catch { } };
    const a = mk(); engines.push(a); let b = null, c = null;
    try {
      const first = await linkAs(a, 'c-d');   // alone on the hub, the product's own bound: the bare kind
      if (first !== 'gmail') return { formed: false, first };
      await archiveFor(a, first);
      await a.remove(first);
      halt(a);
      b = mk({ takeBackWaitMs: 50 }); engines.push(b);
      const cold = b.store.cold, archivesOf0 = cold.archivesOf;
      let letGo = null, endedNow = null; const held = new Promise((z) => { letGo = z; }), ended = new Promise((z) => { endedNow = z; });
      cold.archivesOf = async (...args) => { await held; try { return await archivesOf0(...args); } finally { endedNow(); } };
      const unreadId = await linkAs(b, 'c-d');   // returns once the bound expired — the listing is let go only below, after it
      const unreadRec = recOf(b, unreadId) || {};
      letGo(); await ended; cold.archivesOf = archivesOf0;   // the late listing has ENDED (its own answer, never a nap)
      await b.remove(unreadId);
      halt(b); b = null;
      c = mk(); engines.push(c);   // the product's own bound for the third link
      const backId = await linkAs(c, 'c-d');
      const back = recOf(c, backId) || {};
      return { formed: true, first, unreadId, said: !!unreadRec.coldTakeBackUnread, tookNothing: !unreadRec.coldTakenBack && !unreadRec.archive, backId, takenBack: !!back.coldTakenBack };
    } finally { for (const x of [a, b, c]) if (x) halt(x); }
  };
  // SCENE TWO — a REJECTED listing, then the removal, then the third link under the product's own bound takes the archive back
  const unreadScene = async (E, tag) => {
    const d = path.join(ROOT, tag); fs.mkdirSync(d, { recursive: true });
    const e = E.create({ dataDir: d, env: {}, now, serverSetting: (k) => (/^channels\.(lark|gmail)RelayUrl$/.test(k) ? '' : undefined), broadcast: () => {}, integrations, fetch: v.fetchFn, log: capLog, ...FAST_PACE });
    engines.push(e);
    const first = await linkAs(e, 'c-d');   // alone on the hub: the bare kind
    await archiveFor(e, first);
    await e.remove(first);
    const cold = e.store.cold, archivesOf0 = cold.archivesOf;
    cold.archivesOf = async () => { throw Object.assign(new Error('the scene: the listing of earlier archives failed'), { code: 'EIO' }); };
    const unreadId = await linkAs(e, 'c-d');
    const unreadRec = recOf(e, unreadId) || {};
    cold.archivesOf = archivesOf0;
    await e.remove(unreadId);
    const backId = await linkAs(e, 'c-d');
    const back = recOf(e, backId) || {};
    return { first, unreadId, said: !!unreadRec.coldTakeBackUnread, backId, takenBack: !!back.coldTakenBack };
  };
  const u0 = await boundScene(ENG, 'b5ab4-unread-bound');
  if (!u0.formed) ok(false, `V1 (the bound expires) NOT FORMED: the setup link (the product's own bound) did not take the bare id — nothing judged`, JSON.stringify(u0));
  else {
    ok(u0.said && u0.unreadId !== 'gmail' && u0.tookNothing,
      `V1 (the bound expires): a link whose listing does not answer inside its bound takes a random id (${u0.unreadId}), says the listing was not read, and takes nothing — the orphan stays an orphan`, JSON.stringify(u0));
    ok(u0.backId === 'gmail' && u0.takenBack,
      `V1 (after the late listing ENDED): the next link, under the product's own bound, takes that archive back (${u0.backId})`, JSON.stringify(u0));
  }
  const u1 = await unreadScene(ENG, 'b5ab4-unread');
  ok(u1.first === 'gmail' && u1.said && u1.unreadId !== 'gmail' && u1.backId === 'gmail' && u1.takenBack,
    `V1: a link whose listing could not be read takes a random id (${u1.unreadId}), never the bare kind where the earlier archive stands; the next link takes that archive back (${u1.backId})`, JSON.stringify(u1));   // r14521: the facts printed (an object read «[object Object]»)
  const BARE = patchedEngine([['mintAdapterId(mod.kind, avoid, { bare: !tb.unread })', 'mintAdapterId(mod.kind, avoid)']]);
  const u1r = await boundScene(BARE, 'b5ab4-unread-red');   // r14524: the red in the scene that carries the bound's expiry, by construction
  ok(u1r.formed === true && u1r.said && u1r.unreadId === 'gmail', `RED V1 (the tip's mint on the unread road, in a copy): on the UNREAD road (its word said) the new record is born over the earlier archive's bare id (${u1r.unreadId}) — that archive is held under a live id`, JSON.stringify(u1r));

  // B-5ab4's 453 follow (主开发 r14530 / r14782) V3: THE STORE's OWN «NOT READ», END TO END — V1 forms «not read» at the door (its bound
  // expired; a rejected call the door reads as none); here the COLD STORE itself answers it (src/channel-cold-store.js archivesOf: a store
  // STOPPED, and a call whose reader ENDED under it — rejected) and the link carries it: a random id, the word said, nothing taken.
  // Formed by construction: the store stopped before the link; the reader stopped right after the listing's call was posted
  const storeUnreadScene = async (E, tag, how) => {
    const d = path.join(ROOT, tag); fs.mkdirSync(d, { recursive: true });
    const e = E.create({ dataDir: d, env: {}, now, serverSetting: (k) => (/^channels\.(lark|gmail)RelayUrl$/.test(k) ? '' : undefined), broadcast: () => {}, integrations, fetch: v.fetchFn, log: capLog, ...FAST_PACE });
    engines.push(e);
    const first = await linkAs(e, 'c-d');   // alone on the hub: the bare kind
    if (first !== 'gmail') return { formed: false, first };
    await archiveFor(e, first);
    await e.remove(first);
    const cold = e.store.cold, archivesOf0 = cold.archivesOf;
    let answer = null;
    // «ended»: the warm reader the setup used is let go first (no account needs it), so the link STARTS A FRESH ONE, posts its listing,
    // and the leg stops it at once — a thread that has not booted answers nothing: its exit rejects the call (the store's own answer)
    const letGo = how === 'ended' ? cold.release() : null;
    if (how === 'stopped') cold.stop();
    cold.archivesOf = (...args) => { const p = archivesOf0(...args); if (how === 'ended') { try { cold.stop(); } catch { } } return p.then((r) => { answer = r; return r; }); };
    const unreadId = await linkAs(e, 'c-d');
    cold.archivesOf = archivesOf0;
    const rec = recOf(e, unreadId) || {};
    return { formed: (how !== 'ended' || letGo === true) && !!answer && answer.unread === true, how, first, letGo, answer, unreadId, said: !!rec.coldTakeBackUnread, tookNothing: !rec.coldTakenBack && !rec.archive };
  };
  for (const how of ['stopped', 'ended']) {
    const s3 = await storeUnreadScene(ENG, `b5ab4-store-unread-${how}`, how);
    if (!s3.formed) ok(false, `V3 (the store's own «not read», ${how}) NOT FORMED: the setup link did not take the bare id, ${how === 'ended' ? 'the warm reader was not let go, ' : ''}or the store answered other than «not read» — nothing judged`, JSON.stringify(s3));
    else ok(!!s3.answer && s3.answer.unread === true && s3.said && s3.unreadId !== 'gmail' && s3.tookNothing,
      `V3: the cold store's OWN «not read» (a store ${how === 'stopped' ? 'stopped' : 'whose reader ended under the listing'}) reaches the link — a random id (${s3.unreadId}), the word said, nothing taken`, JSON.stringify(s3));
  }
  const s3r = await storeUnreadScene(BARE, 'b5ab4-store-unread-red', 'stopped');
  ok(s3r.formed === true && !!s3r.answer && s3r.answer.unread === true && s3r.said && s3r.unreadId === 'gmail',
    `RED V3 (the tip's mint on the unread road, in a copy): the store's own «not read» said, yet the new record is born over the earlier archive's bare id (${s3r.unreadId})`, JSON.stringify(s3r));

  // V4: THE RELEASE REFUSES WHILE ANOTHER LISTING IS IN FLIGHT (the store's guard a link's reader rests on: a reader a link started
  // alone ends after it only when no account and no OTHER listing needs it). Over a removed mailbox's archive (made by the product, the
  // engine then stopped), a cold store of that folder: a listing begins and release() is asked while it is in flight — by construction
  // (archivesOf counts its listing before its first await): refused, the listing read (the archive's id listed); once it has ended,
  // release() ends the reader. RED: a copy of the store whose release judges the accounts alone — the reader ends under the listing,
  // whose call is then answered «not read»
  const CCS_PATH = path.join(REPO, 'src/channel-cold-store.js'), CCS = require(CCS_PATH), { safeSeg } = require(path.join(REPO, 'src/channel-store.js'));
  const GUARD = '    if (accts.size || listing) return false;';
  const guardScene = async (CS, tag) => {
    const d = path.join(ROOT, tag); fs.mkdirSync(d, { recursive: true });
    const e = ENG.create({ dataDir: d, env: {}, now, serverSetting: (k) => (/^channels\.(lark|gmail)RelayUrl$/.test(k) ? '' : undefined), broadcast: () => {}, integrations, fetch: v.fetchFn, log: capLog, ...FAST_PACE });
    engines.push(e);
    const first = await linkAs(e, 'c-d');
    if (first !== 'gmail') return { formed: false, first };
    await archiveFor(e, first); await e.remove(first);
    try { e.oauth && e.oauth.stopAll(); e.stop(); } catch { }
    const cs = CS.createColdStore({ dir: path.join(d, 'channels'), writer: require(path.join(REPO, 'src/store-writer.js')).storeWriter(), log: quiet, segOf: safeSeg });
    cs.start();
    let r = null, refused = null, endedAfter = null;
    try {
      const p = cs.archivesOf('gmail', { owner: null, liveIds: [] });
      refused = cs.release() === false;   // a listing in flight: the reader stays
      r = await p;
      endedAfter = cs.release() === true;   // nothing needs it now: it ends
    } finally { try { cs.stop(); } catch { } }
    return { formed: true, refused, unread: !!(r && r.unread), ids: r ? r.ids : null, endedAfter };
  };
  const g4 = await guardScene(CCS, 'b5ab4-guard');
  if (!g4.formed) ok(false, 'V4 (the release under a listing in flight) NOT FORMED: the setup link did not take the bare id — nothing judged', JSON.stringify(g4));
  else ok(g4.refused === true && g4.unread === false && Array.isArray(g4.ids) && g4.ids.includes('gmail') && g4.endedAfter === true,
    'V4: the release REFUSES while another listing is in flight — the listing reads the archive (its id listed); once it ended, the release ends the reader', JSON.stringify(g4));
  const CCS_SRC = fs.readFileSync(CCS_PATH, 'utf-8');
  if (CCS_SRC.split(GUARD).length !== 2) throw new Error('control needle (the cold store release guard) not found exactly once');
  const g4r = await guardScene(require(MUTA.write(CCS_PATH, CCS_SRC.replace(GUARD, '    if (accts.size) return false;'), 'release-no-listing')), 'b5ab4-guard-red');
  ok(g4r.formed === true && g4r.refused === false && g4r.unread === true,
    'RED V4 (the release judging the accounts alone, in a copy): the reader ends under the listing in flight, and that listing is answered «not read»', JSON.stringify(g4r));

  // 主开发 r14065 V2: A LINK THAT TAKES AN ARCHIVE BACK SERVES IT AT ONCE — one mailbox alone on the hub, its reader idle (as after a start
  // where no record holds an archive): removed with its archive and linked again, its earlier rows are read and paged with no walk press
  // and no restart
  const aloneScene = async (E, tag) => {
    const d = path.join(ROOT, tag); fs.mkdirSync(d, { recursive: true });
    const e = E.create({ dataDir: d, env: {}, now, serverSetting: (k) => (/^channels\.(lark|gmail)RelayUrl$/.test(k) ? '' : undefined), broadcast: () => {}, integrations, fetch: v.fetchFn, log: capLog, ...FAST_PACE });
    engines.push(e);
    const first = await linkAs(e, 'c-d');
    await archiveFor(e, first);
    await e.remove(first);
    const idle = e.store.cold.release();   // the reader ends: no account needs it (a hub after a start with no archive on any record)
    const again = await linkAs(e, 'c-d');
    const st = e.store.cold.stats();
    const ready = await e.coldDoors.coldReady(recOf(e, again));
    let rows = null;
    try { const pg = await e.store.cold.page(again, null, 50); rows = pg && Array.isArray(pg.rows) ? pg.rows.length : (Array.isArray(pg) ? pg.length : null); } catch (err) { rows = (err && err.code) || 'threw'; }
    return { first, again, idle, started: !!st.started, ready: ready && ready.state, rows };
  };
  const a1 = await aloneScene(ENG, 'b5ab4-alone');
  ok(a1.idle && a1.again === a1.first && a1.started && a1.ready === 'ready' && a1.rows === 3,
    `V2: the one mailbox of the hub linked again takes its archive back and it is served at once — the store started by the engine's own rule, ready, its three earlier rows paged (${a1.rows}) with no walk press and no restart`, a1);
  const NOSTART = patchedEngine([['    if (rec.coldTakenBack) { try { coldStartOwed(); } catch { } }', '   ']]);
  const a1r = await aloneScene(NOSTART, 'b5ab4-alone-red');
  ok(a1r.again === a1r.first && (!a1r.started || a1r.ready !== 'ready'), `RED V2 (the reader released at the listing's end and nothing starting it again, in a copy): the archive just taken back is not served (${a1r.ready})`, a1r);

  // 主开发 r14105 W1: A LISTING NOT READ IS NEVER «NOTHING FOUND» — member.d's archive stands in the bare kind's folder and the cold store is
  // STOPPED (its reader cannot list): ANOTHER mailbox's link takes a random id and the card says «not read now»; the hub started again (the
  // reader idle), member.d links and takes its archive back. (The store's own answer and its red: test-channel-cold-store e2, W1.)
  const stoppedScene = async (E, tag) => {
    const d = path.join(ROOT, tag); fs.mkdirSync(d, { recursive: true });
    const boot = () => { const x = E.create({ dataDir: d, env: {}, now, serverSetting: (k) => (/^channels\.(lark|gmail)RelayUrl$/.test(k) ? '' : undefined), broadcast: () => {}, integrations, fetch: v.fetchFn, log: capLog, ...FAST_PACE }); engines.push(x); return x; };
    const e = boot();
    const first = await linkAs(e, 'c-d');   // alone: the bare kind
    await archiveFor(e, first);
    await e.remove(first);
    await e.store.cold.stop();
    const otherId = await linkAs(e, 'c-b');
    const said = !!(recOf(e, otherId) || {}).coldTakeBackUnread;
    try { e.stop(); } catch { }
    const e2 = boot();   // the hub started again over the same folder
    const backId = await linkAs(e2, 'c-d');
    return { first, otherId, said, backId, takenBack: !!(recOf(e2, backId) || {}).coldTakenBack };
  };
  const w1 = await stoppedScene(ENG, 'b5ab4-stopped');
  ok(w1.first === 'gmail' && w1.otherId !== 'gmail' && w1.said && w1.backId === 'gmail' && w1.takenBack,
    `W1: with the store stopped, another mailbox's link takes a random id (${w1.otherId}) and says «not read now»; the earlier archive stays an orphan, and member.d's link after a start takes it back (${w1.backId})`, w1);
  const w1r = await stoppedScene(patchedEngine([['mintAdapterId(mod.kind, avoid, { bare: !tb.unread })', 'mintAdapterId(mod.kind, avoid)']]), 'b5ab4-stopped-red');
  ok(w1r.otherId === 'gmail' && w1r.backId !== 'gmail', `RED W1 (the unread answer not heeded at the mint, in a copy): another mailbox is born over the earlier archive's bare id (${w1r.otherId}) and member.d cannot take it back (${w1r.backId})`, w1r);

  // 主开发 r14105 W2: THE CONFIRM SPEAKS OF WHAT IS TRUE NOW — its memo keeps the listing's FACT (the largest earlier archive's rows) and each
  // view compares it with THIS archive's present rows by the same measure; the memo of a kind is asked again when an account of it is removed
  const CCm = require(path.join(REPO, 'src/channel-caps.js'));
  const walkOf = (e, id) => ((e.digest().adapters || []).find((x) => x.id === id) || {}).walk || null;
  const confirmOf = async (e, id) => { const w = await until(() => { const x = walkOf(e, id); return x && x.archiveTruth && x.archiveTruth.fuller !== null ? x : null; }, 5000, '⑳ W2 the confirm\'s memo read'); return w ? { fuller: w.archiveTruth.fuller, again: /if this same mailbox is added back, it is shown again/.test(String(CCm.archiveKeptText({ walk: w }) || '')) } : null; };
  const plantOrphan = async (e, owner, acct, n, linkedAt) => { await e.store.cold.ready(acct, { owner, linkedAt }); await e.store.cold.land(acct, Array.from({ length: n }, (_, i) => ({ id: `orph_${acct.slice(-4)}_${i}`, title: `Made-up held thread ${i}`, participants: 'userL, userW', lastAt: linkedAt - (i + 1) * 3600e3 }))); await e.store.cold.settled(acct); };
  const fullerScene = async (E, tag) => {
    const { e } = mkEng(E, tag);
    const X = await linkAs(e, 'c-d');
    const LT = await archiveFor(e, X, 1);
    const owner = CDm.ownerOf(recOf(e, X));
    await plantOrphan(e, owner, 'gmail:0000aaaa', 3, LT - 86400e3);   // an earlier link of the same mailbox: 3 threads, its record long gone
    await e.coldDoors.coldReady(recOf(e, X));
    const s1 = await confirmOf(e, X);   // this archive 1 row, the earlier one 3: a re-add takes THAT one — «nothing shows it again»
    await e.store.cold.land(X, [1, 2, 3, 4].map((i) => ({ id: `old_${i}`, title: `Made-up older thread ${i}`, participants: 'userL, userW', lastAt: LT - (i + 1) * 3600e3 })));
    await e.store.cold.settled(X);
    const s2 = await until(async () => { const c = await confirmOf(e, X); return c && c.fuller === false ? c : null; }, 5000, '⑳ W2 the grown archive judged again') || await confirmOf(e, X);   // 5 rows now: THIS one is taken back
    // scene 2: a FULLER earlier archive of the same mailbox becomes an orphan — another account of the kind is removed (the only road a
    // new orphan has): the memo is asked again
    const H = await linkAs(e, 'c-a');
    await plantOrphan(e, owner, 'gmail:0000bbbb', 9, LT - 2 * 86400e3);
    await e.remove(H);
    const s3 = await until(async () => { const c = await confirmOf(e, X); return c && c.fuller === true ? c : null; }, 5000, '⑳ W2 the new orphan judged') || await confirmOf(e, X);
    return { s1, s2, s3 };
  };
  const w2 = await fullerScene(ENG, 'b5ab4-fuller');
  ok(w2.s1 && w2.s1.fuller === true && !w2.s1.again && w2.s2 && w2.s2.fuller === false && w2.s2.again && w2.s3 && w2.s3.fuller === true && !w2.s3.again,
    'W2: the confirm says «nothing shows it again» while a fuller earlier archive stands, «shown again» once THIS archive is the fuller, and «nothing shows it again» once a fuller one becomes an orphan — each the sentence that is true then', w2);
  const STUCK = patchedEngine([['    const mine = cold.rowsOf(rec.id);\n    return mine === null ? null : m.largest > mine;', '    if (m.first === undefined) m.first = (cold.rowsOf(rec.id) || 0) < m.largest;\n    return m.first;']]);
  const w2r = await fullerScene(STUCK, 'b5ab4-fuller-red');
  ok(!(w2r.s2 && w2r.s2.again), 'RED W2 (the answer of its first view kept, as the tip\'s memo, in a copy): the grown archive still reads «nothing shows it again» — and a re-add takes it back', w2r);

  // 主开发 r14105 W4: A LINK IS REFUSED BEFORE THE FINISHED SIGN-IN IS SPENT — the grants store owed (its boot step at a start): the link is
  // refused by the store's own name (503 store_owed) and its sign-in is KEPT; once the store settles, the same sign-in connects
  const GSm = require(path.join(REPO, 'src/server/grants-store.js'));
  const owedScene = async (E, tag) => {
    const { e } = mkEng(E, tag);
    const gs = GSm.forDir(path.join(ROOT, tag));
    const s = await e.startOAuth({ kind: 'gmail', clientPreset: 'org1' }); await land(s.flow, 'c-b');
    gs.owe('the test: data/grants.json waits for its boot step');
    const tryConnect = async () => { try { const c = await e.connect('gmail', { flowId: s.flowId, credentialKey: 'cluster:org1', newAccount: true }); return { ok: true, id: c.adapter.id }; } catch (err) { return { status: err.status, code: err.code }; } };
    const first = await tryConnect();
    gs.settle();
    const again = await tryConnect();
    return { first, again };
  };
  const w4 = await owedScene(ENG, 'b5ab4-owed');
  ok(w4.first.status === 503 && w4.first.code === 'store_owed' && w4.again.ok === true,
    `W4: a link while the grants store is owed is refused by the store's own name (${w4.first.status} ${w4.first.code}) before the sign-in is spent; the same sign-in connects once it settles (${w4.again.id})`, w4);
  // (a refusal behind the taking gives the sign-in back too, r17882 below: what the judgment alone keeps is read in two copies without that)
  const GIVEN_BACK = ['catch (e) { if (p && p.spent) signInBack(p); throw e; }', 'catch (e) { throw e; }'], NOBACK = patchedEngine([GIVEN_BACK]), w4b = await owedScene(NOBACK, 'b5ab4-owed-kept');
  ok(w4b.first.code === 'store_owed' && w4b.again.ok === true, `W4: …and nothing had to be given back: a copy that never does keeps it too (${w4b.again.id})`, w4b);
  const SPENT = patchedEngine([GIVEN_BACK, ['    { const g = grantsStoreRefusal(); if (g) throw g; }   // 主开发 r14105 W4: the grants store judged BEFORE the finished sign-in is spent (kept for another try)', '   ']]);
  const w4r = await owedScene(SPENT, 'b5ab4-owed-red');
  ok(w4r.again.ok !== true && w4r.again.code === 'no-flow', `RED W4 (that same copy, the store judged only after the sign-in was taken): the refused link spent the sign-in — the next try answers ${w4r.again.code}`, w4r);
  // 主开发 r17882: …AND BY A REFUSAL THAT COMES BEHIND THE TAKING IT IS GIVEN BACK: the list of the accounts takes no change now, the link is refused, and the same sign-in connects at the next press
  const connectOf = (e, s) => async () => { try { const c = await e.connect('gmail', { flowId: s.flowId, credentialKey: 'cluster:org1', newAccount: true }); return { ok: true, id: c.adapter.id }; } catch (err) { return { status: err.status || null, code: err.code }; } };
  const backScene = async (E, tag) => {
    const { e } = mkEng(E, tag), s = await e.startOAuth({ kind: 'gmail', clientPreset: 'org1' }), press = connectOf(e, s), real = e.store.adapters.update; await land(s.flow, 'c-b');
    e.store.adapters.update = async () => { throw Object.assign(new Error('placed by the suite'), { code: 'not-now' }); };
    const first = await press(); e.store.adapters.update = real;
    const again = await press(), third = await press();
    return { first, again, third, accounts: e.adapterRecords().adapters.filter((r) => r.kind === 'gmail').length };
  };
  const bk = await backScene(ENG, 'r17882-back'), bkr = await backScene(NOBACK, 'r17882-back-red');
  ok(bk.first.code === 'not-now' && bk.again.ok === true && bk.third.code === 'no-flow' && bk.accounts === 1, `r17882: a link refused behind the taking of its sign-in gives it back: the next press connects (${bk.again.id}), and only once`, bk);
  ok(bkr.first.code === 'not-now' && bkr.again.code === 'no-flow' && bkr.accounts === 0, 'RED r17882 (a sign-in never given back, in a copy): the refused link spent it — the person signs in again', bkr);
  // THE ACCOUNT STANDS AND ITS WRITE ALONE FAILED: it is there and works, For you says that it is not saved till it is, and the sign-in is spent: no second account of the same mailbox
  // (the vendor answers nothing from that write on, so no pass of the account ends the item; `dies`: the hub ends as the write lands, before the item does, and the next start reads the account)
  const unsavedScene = async (E, tag, { dies = false } = {}) => {
    let down = false; const more = { fetch: (...x) => (down ? Promise.reject(new Error('placed by the suite: the vendor is away')) : v.fetchFn(...x)) };
    const { e } = mkEng(E, tag, more), ut = todos[todos.length - 1], add = ut.add.bind(ut), said = [], WORDS = /: the account you connected could not be saved to disk \(/; ut.add = (k, x) => { if (WORDS.test(String(x && x.text))) said.push(x); return add(k, x); };
    const s = await e.startOAuth({ kind: 'gmail', clientPreset: 'org1' }), press = connectOf(e, s), real = e.store.adapters.update; await land(s.flow, 'c-b');
    e.store.adapters.update = async (fn) => { e.store.adapters.update = real; await real(fn, { paced: true }); down = true; throw Object.assign(new Error('placed by the suite'), { code: 'EIO' }); };
    if (dies) e.store.adapters.whenLanded = () => false;
    const first = await press(), again = await press(), accounts = e.adapterRecords().adapters.filter((r) => r.kind === 'gmail').length;
    const open = () => ut.openItems().some((i) => WORDS.test(String(i.text))); await e.store.adapters.landed(); await new Promise((r) => setImmediate(r)); let gone = !open(), next = null;
    if (dies) { await e.stop(); const n = mkEng(E, tag, { ...more, userTodos: ut }).e; n.start(); next = { there: n.adapterRecords().adapters.some((r) => r.id === first.id), gone: !open() }; await n.stop(); }
    return { first, again, accounts, said: said.length, next, keyed: !!(said[0] && said[0].i18n && said[0].i18n.text.key && (said[0].i18n.detail || []).length === 1), gone };
  };
  const THROWS = patchedEngine([['catch (err) { if (!adapterRecords().adapters.includes(rec)) throw err; speakUnsaved(rec, err, { fresh: true }); }', 'catch (err) { throw err; }']]);
  const us = await unsavedScene(ENG, 'r17882-unsaved'), usr = await unsavedScene(THROWS, 'r17882-unsaved-red');
  ok(us.first.ok === true && us.again.code === 'no-flow' && us.accounts === 1 && us.said === 1 && us.keyed && us.gone === true, 'r17882: the account stands and its write alone failed: connected, one For you item says that it is not saved and leaves once it is, and its sign-in is spent', us);
  ok(usr.first.code === 'EIO' && usr.again.ok === true && usr.accounts === 2, 'RED r17882 (the write\'s refusal handed on, in a copy): an error over an account that is there, and the next press makes a second one of the same mailbox', usr);
  const STAYS = patchedEngine([[' if (!unsealed) store.adapters.whenLanded(() => landedUnsaved(rec));', '']]), UNREAD = patchedEngine([["    for (const rec of adapterRecords().adapters) if (rec) retractUnsaved(rec, rec.unsavedItem && rec.unsavedItem.unsealed ? 'VibeSpace stopped before that' : null);", '    ']]);
  const st = await unsavedScene(STAYS, 'r17882-stays-red'), dy = await unsavedScene(ENG, 'r17882-dies', { dies: true }), dyr = await unsavedScene(UNREAD, 'r17882-dies-red', { dies: true });
  ok(st.said === 1 && st.gone === false, 'RED r17882 (an item that waits for a pass of the account, in a copy): the account is saved, its vendor is away, and the item still says that it is not', st);
  ok(dy.gone === false && !!dy.next && dy.next.there && dy.next.gone, 'r17882: the hub ends as the account lands: the next start reads it from the disk and ends the item', dy);
  ok(dyr.said === 1 && !!dyr.next && dyr.next.there && !dyr.next.gone, 'RED r17882 (a start that looks at no such item, in a copy): the account is there, and For you says for good that it is not saved', dyr);
  // …AND A LINK ON AN ID DRAWN BY CHANCE WAITS FOR NO WRITE THAT IS NOT ITS OWN: data/grants.json takes nothing now, and what waits for it is the row of a machine's exit. The kind's own id may have rows on their way, so it is not taken; an id drawn by chance has none
  const HG = heldGrants(path.join(ROOT, 'held'));
  const othersScene = HG.leg(async (E, tag, { back = false } = {}) => {
    const w = HG.world({ bound: 300 }), { e } = mkEng(E, tag, { dataDir: w.data, grants: w.g }), give = (to) => { const r = w.g.set('exit', 'h1:use', { to }); if (!r.ok) throw new Error(`the harness: the row of the exit (${r.code})`); };
    // `back`: the mailbox had an account here before, and its archive of older mail stands
    let was = null; if (back) { was = await linkAs(e, 'c-d'); await archiveFor(e, was); await e.remove(was); }
    give([{ kind: 'conversation', key: 'conv-b' }]); w.lands(); w.fails(true); give([]); await w.failed();
    const s = await e.startOAuth({ kind: 'gmail', clientPreset: 'org1' }), press = connectOf(e, s); await land(s.flow, back ? 'c-d' : 'c-b');
    const first = await press(), owed = !!w.W.pending(w.F); w.lands(); const again = first.ok ? null : await press(), id = (first.ok ? first : again).id;
    const out = { first, owed, again, was, id, archive: !!(recOf(e, id) || {}).archive }; await e.stop?.(); return out;
  });
  const EVERYBODY = patchedEngine([[', own: rec.id !== mod.kind && !rec.archive });', ' });']]);
  const ot = await othersScene(ENG, 'r17882-others'), otr = await othersScene(EVERYBODY, 'r17882-others-red');
  ok(ot.first.ok === true && /^gmail:[0-9a-f]{8}$/.test(ot.first.id) && ot.owed, `r17882: a link while the disk takes no write of the grants, and what waits is another door's row: it connects, on an id drawn by chance (${ot.first.id})`, ot);
  ok(otr.first.status === 503 && otr.first.code === 'grants-not-cleared' && !!otr.again && otr.again.ok === true, `RED r17882 (a link that waits for everybody's rows, in a copy): refused (${otr.first.status} ${otr.first.code}); its sign-in is given back, and connects once the disk writes again`, otr);
  const GIVENUP = patchedEngine([['    if (!(rec.archive && cl && cl.half)) {', '    {']]);
  const ar1 = await othersScene(ENG, 'r17882-archive', { back: true }), ar2 = await othersScene(GIVENUP, 'r17882-archive-red', { back: true });
  ok(ar1.first.status === 503 && ar1.first.code === 'grants-not-cleared' && ar1.id === ar1.was && ar1.archive, `r17882: the same disk, and a mailbox whose earlier archive would be taken back: refused, and the next press takes its earlier id (${ar1.id}) and its archive`, ar1);
  ok(ar2.first.ok === true && ar2.id !== ar2.was && !ar2.archive, 'RED r17882 (a fresh id there too, in a copy): connected without its older mail, and nobody is told', ar2);
  for (const ut of todos) { try { ut.stop(); } catch { } }
}

for (const r of copiesCensus(MUTA.files, MUTA.dir, REPO, { minCopies: 5 })) ok(verdictOf(r.pass), 'tree: ' + r.name, r.pass ? undefined : r.detail);
cleanup();
console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
