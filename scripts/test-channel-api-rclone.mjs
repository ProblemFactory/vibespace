#!/usr/bin/env node
// test-channel-api-rclone — B-1e09 (主开发 r14128 / r14129 / r14130 / r14146 / r14162 / r14213, lane lg-providers): A STORAGE USED DIRECTLY,
// rclone over the storage's own remote, on the API access tiers (docs/design-channel-raw-api.md §9). HEAVY (主开发 r14213: real children and a
// binary): the door over a stand-in rclone, the CLI, the real-binary section. Its PURE lists and card words stay FAST in test-channel-api ⑪ / ⑪a.
//  ⑪b THE DOOR over a stand-in rclone (a node script): the remote in the child's environment, the sealed config, the folder, the mark,
//      the tiers, the card, the pace, the bounds, the ends, the masker, the bounded scan, the Approve in the background, the re-asks,
//      the next start's sweep over a stand-in process table, the CLI's cut and exit status, the wiring's pins — each with its red.
//      r16166: a VARIABLE of rclone's or of AWS's reaches the child from nobody but the storage (the hub's own, a call's body).
//  ⑪c the real-binary section: only on the box's own row (VS_RCLONE_REAL_ROW=1), at the pinned path; a named skip elsewhere.
//      r16166: the program is asked for its own settings and flags: one that nobody has read is red by its name.
//      r16692 (⑪c and ⑪d): each start of it is handed a made, EMPTY folder as its search path and four dead proxy names; a leg says so by names.
//  ⑪d B-e23d (the same row, the same skip): the storage sign-in's client rides the authorize child's ENVIRONMENT — the pinned binary's
//      authorize, offline against a local consent and token server, is handed that client while its words hold neither value.
//      A request to a cloud is made IMPOSSIBLE, not only unexpected (主开发 r14386): the code is returned only on the local consent
//      address (a redirect elsewhere = the premise false: the child ended, a red by name), and the child's proxy names all point at a
//      dead loopback address (the loopback itself is never proxied by its runtime).
//      THE ONE LEG THAT MEETS THE PROGRAM'S REAL SIGN-IN NUMBER (row B-4893, 主开发 r16059): a connection as ours are stands on it, and the
//      real program opens there all the same. Its other legs, on numbers of their own, are in test-signin-port.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf } from './lib/check.mjs';
import { commandsOfHelp, flagsOfHelp, shapesOfHelp } from './lib/rclone-help.mjs';   // the ONE parse (its fast proof: test-channel-api ⑪)
import { SETTINGS, unread } from './lib/rclone-settings.mjs';   // ⑪c: what was read, held to the program's own list
import { deadUrl } from './scratch.mjs';   // ⑪c, ⑪d (主开发 r14386 (ii), r16692): the child's proxies name a dead loopback address
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const F = require(path.join(REPO, 'src/channel-api.js'));
const ACL = require(path.join(REPO, 'src/channel-acl.js'));
const ORCH = require(path.join(REPO, 'src/server/channel-api.js'));
const CARD = require(path.join(REPO, 'src/channel-api-card.js'));
const { MountManager } = require(path.join(REPO, 'src/mounts.js'));
let pass = 0, fail = 0;
const ok = (c, name, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 400) : ''}`); } };
// a red control's product edit, its anchor judged BY NAME (one, exactly) — as test-channel-api judges its own
const mutate = (src, a, b) => { const n = String(src).split(String(a)).length - 1; if (n !== 1) throw new Error(`mutant anchor ${n ? 'not unique' : 'missing'}: ${String(a).slice(0, 80)}`); return String(src).replace(a, b); };
const TEXTS = new Map();
const textOf = (rel) => { let t = TEXTS.get(rel); if (t === undefined) TEXTS.set(rel, t = fs.readFileSync(path.join(REPO, rel), 'utf8')); return t; };
const SRC = textOf('src/channel-api.js');
const OSRC = textOf('src/server/channel-api.js');
const MUT = mutantCopies('channel-api-rclone', REPO);
// the store writer a world is handed: writes in place, at once (a suite's own; the hub's is off the loop)
const LW = () => ({ dirty(file, o = {}) { const b = o.produce ? o.produce() : null; if (b == null) return; if (o.makeDir) fs.mkdirSync(path.dirname(file), { recursive: true }); if (b && typeof b === 'object' && typeof b.append === 'string') { if (o.rotateAt > 0) { let sz = 0; try { sz = fs.statSync(file).size; } catch { } if (sz > 0 && sz + Buffer.byteLength(b.append) > o.rotateAt) fs.renameSync(file, o.rotateTo || file + '.1'); } fs.appendFileSync(file, b.append); if (o.onWritten) o.onWritten(true); return; } const tmp = `${file}.${process.pid}.tmp`; fs.writeFileSync(tmp, b); fs.renameSync(tmp, file); }, flushSync: () => ({ written: [], left: [] }), durable: () => Promise.resolve(true), pending: () => false, owed: () => null, forget() { } });
// the engine as the door reads it: the tier rows in memory (no vendor account here — the storage's road sends nothing to a vendor)
function fakeEngine() {
  const e = { rows: [] };
  e.apiAccounts = () => [];
  e.apiGrants = () => e.rows;
  e.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows);
  e.setApiGrants = async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; };
  e.apiCredential = () => null;
  return e;
}
// no vendor is ever called on this road: a fetch here is a fault, said
const fetchFn = async (url) => { throw new Error(`no vendor fetch on the storage's road (${String(url).slice(0, 80)})`); };
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-chapi-rclone-'));
const A = { kind: 'agent', id: 'conv-A', name: 'Agent A', groups: [] };
// r16692: WHAT EACH START OF THE REAL PROGRAM IS HANDED (⑪c, ⑪d). Its search path is a made, EMPTY folder: it is started by its whole path itself, and finds no
// ssh, no git, nothing else by a name. Its four proxy names stand at one dead loopback address (why: ⑪d). Frozen: what a leg says of it holds for each start
const DEAD_PROXY = ['http_proxy', 'HTTP_PROXY', 'https_proxy', 'HTTPS_PROXY'];
const realEnv = async (home, more) => { const dead = await deadUrl('http'); return Object.freeze({ ...more, PATH: fs.mkdtempSync(path.join(tmpRoot, 'no-program-')), HOME: home, RCLONE_CONFIG: MountManager.DIRECT_SEAL, ...Object.fromEntries(DEAD_PROXY.map((n) => [n, dead])) }); };
// …and what of it is not so, by names alone, never a value ([] = all is so); `more` = the names the section adds
const notHanded = (env, more) => {
  const want = ['PATH', 'HOME', 'RCLONE_CONFIG', ...DEAD_PROXY, ...more], made = (at) => String(at).startsWith(tmpRoot), empty = (at) => { try { return fs.readdirSync(at).length === 0; } catch { return false; } };
  return [...Object.keys(env).filter((n) => !want.includes(n)).map((n) => `${n}: one name too many`), ...want.filter((n) => !Object.hasOwn(env, n)).map((n) => `${n}: not handed`), ...(made(env.PATH) && empty(env.PATH) ? [] : ['PATH: not a made, empty folder']),
    ...(made(env.HOME) ? [] : ['HOME: not a made folder']), ...(env.RCLONE_CONFIG === MountManager.DIRECT_SEAL ? [] : ['RCLONE_CONFIG: not the seal']), ...DEAD_PROXY.filter((n) => Object.hasOwn(env, n) && !(env[n] === env.http_proxy && /^http:\/\/127\.0\.0\.1:\d+$/.test(env[n]))).map((n) => `${n}: not the dead address`)];
};
const handedLeg = (env, more) => { const wrong = notHanded(env, more); ok(wrong.length === 0, `r16692: each start of the real program in this section is handed these names and no other: ${Object.keys(env).sort().join(' ')} — PATH is a made, empty folder, the four proxy names one dead loopback address`, wrong); };
// a program it wanted by a name and did not find, as its own words tell it (Go's exec); said beside the legs: a leg that fails for it is a finding
const wantedOf = (said) => [...String(said).matchAll(/exec: "([^"]+)": executable file not found/g)].map((m) => m[1]);
const wantedLine = (names) => console.log(`  · by its own words it wanted a program by a name and did not find it: ${[...new Set(names)].join(' ') || 'none'}`);

console.log('⑪b B-1e09: THE DOOR over a stand-in rclone — the remote in the child\'s environment, no stored value on argv, the config sealed (M3), the folder (M4), the mark, the tiers, the card, the pace, the bounds, the ends, the masker (M5), the bounded scan (R2), the Approve in the background (R3), the fate (R4), the re-asks (R5)');
{
  const SECRET = 'S3CRET-standin-' + 'value-XYZ987';
  const PLAIN_ID = 'AKID-plain-' + '0123456789';
  const LOGF = path.join(tmpRoot, 'standin-rclone.log');
  const STANDIN = path.join(tmpRoot, 'standin-rclone');
  fs.writeFileSync(STANDIN, `#!${process.execPath}
const fs = require('fs'); const a = process.argv.slice(2); const flag = (n) => { const w = a.find((x) => x.startsWith(n + '=')); return w ? w.slice(n.length + 1) : null; };
const say = flag('--standin-say'); if (say) process.stdout.write(say + '\\n');
fs.appendFileSync(process.env.STANDIN_LOG, JSON.stringify({ argv: a, config: process.env.RCLONE_CONFIG || null, mark: process.env.VS_DIRECT_RUN || null, cwd: process.cwd(), secretOnArgv: a.some((x) => x.includes(process.env.RCLONE_CONFIG_VS_SECRET_ACCESS_KEY || '\\u0000')), configExists: process.env.RCLONE_CONFIG ? fs.existsSync(process.env.RCLONE_CONFIG) : null, names: Object.keys(process.env).filter((k) => /^(?:RCLONE_|AWS_)/i.test(k)).sort() }) + '\\n');
process.stderr.write('2026/12/19 21:00:00 NOTICE: Config file "' + (process.env.RCLONE_CONFIG || '') + '" not found - using defaults\\nother words\\n');
if (flag('--standin-helper')) require('child_process').spawn(process.execPath, ['-e', "setTimeout(() => require('fs').writeFileSync(process.argv[1], 'x'), Number(process.argv[2]))", process.env.STANDIN_LOG + '.helper-done', String(Number(flag('--standin-helper')))], { stdio: ['ignore', 'inherit', 'inherit'] }).unref();
const big = Number(flag('--standin-big')) || 0; if (big) process.stdout.write('x'.repeat(big));
const bigErr = Number(flag('--standin-bigerr')) || 0; if (bigErr) process.stderr.write(('e'.repeat(99) + '\\n').repeat(Math.ceil(bigErr / 100)));
if (a[0] === 'lsf' || a[0] === 'ls') process.stdout.write('a.txt\\nb/\\nthe key is ' + process.env.RCLONE_CONFIG_VS_SECRET_ACCESS_KEY + ' and the id is ' + process.env.RCLONE_CONFIG_VS_ACCESS_KEY_ID + '\\n');
const ms = Number(flag('--standin-sleep')) || 0; setTimeout(() => { process.exitCode = Number(flag('--standin-exit')) || 0; }, ms);   // a NATURAL exit: its pipes drain first
`);
  fs.chmodSync(STANDIN, 0o755);
  const HELPER_MS = 3000;   // how long a stand-in's helper holds the pipes after rclone exits (the pipe grace answers well before it)
  const logs = () => { try { return fs.readFileSync(LOGF, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  // r14146 R5: a seam is a FACT waited for (the stand-in's own line, the live count), never a sleep a loaded machine reds or passes empty
  const waitFor = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { let v = false; try { v = await fn(); } catch { v = false; } if (v) return true; await new Promise((z) => setTimeout(z, 10)); } return false; };
  const mkMgr = (MM, { type = 's3', limited = false, locked = false } = {}) => {
    const m = Object.create(MM.prototype);
    m._state = { mounts: [{ id: 's1', type, name: 'Bucket', secretKeyEnc: SECRET, accessKeyId: PLAIN_ID }, { id: 'g1', type: 'gmail', name: 'Mail' }] };
    m.dataDir = fs.mkdtempSync(path.join(tmpRoot, 'mm-'));
    m._liveness = new Map(limited ? [['s1', { verdict: 'limited' }]] : []);
    m._getSetting = () => undefined; m._rcloneFlagsReady = async () => true; m._rcloneHasFlag = () => false; m._rcloneAEFlag = false; m.rcloneBin = () => STANDIN; m._connOf = (x) => x; m._dec = (x) => x; m.unreadWords = () => null;
    m._rcloneFor = () => { if (m._locked) { const e = new Error('the vault is locked'); e.code = 'vault_locked'; throw e; } return { env: { PATH: process.env.PATH, STANDIN_LOG: LOGF, RCLONE_CONFIG_VS_TYPE: type, RCLONE_CONFIG_VS_SECRET_ACCESS_KEY: SECRET, RCLONE_CONFIG_VS_ACCESS_KEY_ID: PLAIN_ID }, remote: 'VS:bucket' }; };
    m._locked = locked;
    return m;
  };
  const P = { kind: 'agent', id: 'conv-A', name: 'Agent A' };
  const world = async (opts = {}, OM = ORCH, MM = MountManager) => {
    const mgr = mkMgr(MM, opts), eng = fakeEngine(), dataDir = fs.mkdtempSync(path.join(tmpRoot, 'd-')), hooks = new Set();
    const set0 = eng.setApiGrants; eng.setApiGrants = async (cred, rows, o) => { const r0 = await set0(cred, rows, o); for (const h of hooks) h({ door: 'channel-api', resource: cred }); return r0; };
    const api = OM.create({ dataDir, engine: eng, getMounts: () => mgr, fetchFn, broadcast: () => {}, writer: LW() });
    // r14162 «one road»: a grants write re-judges the live runs through the store's change, on the next turn — as channels-wiring writes it
    hooks.add((c) => { if (c && c.door === 'channel-api') setImmediate(() => { try { api.directAccessChanged(); } catch { } }); });
    const grant = (tier) => api.setTiers('mount:s1', tier ? [{ principal: P, tier }] : []);
    return { mgr, eng, api, grant, dataDir };
  };
  const call = (api, args, extra = {}) => api.call(A, { cred: 'mount:s1', rclone: args, cwd: tmpRoot, ...extra });
  const card = (w, id) => (w.api.ownerView().proposals || []).find((x) => x.id === id) || null;
  const approveOf = (w, pr) => w.api.approve(pr.id, { digest: pr.digest });
  const door = async (OM = ORCH, MM = MountManager, only = null) => {
    const r = {}, want = (k) => !only || only.includes(k);
    const w = await world({}, OM, MM);
    if (want('read')) {
    await w.grant('read');
    const cr = await w.api.creds(A);
    r.creds = (cr.creds || []).map((c) => `${c.id}|${(c.roads || []).join('+')}|${c.remote || ''}`).join(',');
    fs.rmSync(LOGF, { force: true });
    const rd = await call(w.api, ['lsf', 'VS:bucket']);
    const l0 = logs()[0] || {};
    r.read = { ok: rd.ok, exitCode: rd.exitCode, started: rd.started, listed: /a\.txt/.test(rd.stdout || ''), secretOut: (rd.stdout || '').includes(SECRET), plainKept: (rd.stdout || '').includes(PLAIN_ID), notice: /NOTICE: Config file/.test(rd.stderr || ''), other: /other words/.test(rd.stderr || ''), argv: l0.argv, config: l0.config, sealed: !!l0.config && l0.configExists === false, mark: /^\d+\.[^:]*:[0-9a-f]{12}$/.test(l0.mark || ''), secretOnArgv: l0.secretOnArgv, cwd: l0.cwd === tmpRoot };
    }
    if (want('calls')) {
    await w.grant('read');
    r.tierRead = (await call(w.api, ['copy', './x', 'VS:bucket/x'])).code;
    r.refused = [(await call(w.api, ['config', 'show'])).code, (await call(w.api, ['lsf', 'VS:bucket', '--config=/tmp/x'])).code, (await call(w.api, ['lsf', 'VS:bucket'], { remote: true })).code, (await call(w.api, ['lsf', 'VS:bucket'], { cwd: 'relative/dir' })).code, (await call(w.api, ['lsf', 'VS:bucket'], { cwd: null })).code];
    r.http = (await w.api.call(A, { cred: 'mount:s1', method: 'GET', path: '/x' }));
    // r14130 M8: a READ of a name holding a direction character still runs (no card is drawn)
    r.hiddenRead = (await call(w.api, ['lsf', 'VS:bucket/‮abc'])).started === true;
    await w.grant('write-ask');
    fs.rmSync(LOGF, { force: true });
    const pend = await call(w.api, ['copy', './x', 'VS:bucket/x']);
    r.ask = { code: pend.code, ran: logs().length, offersAlways: pend.proposal ? pend.proposal.offersAlways : null };
    r.hiddenCard = (await call(w.api, ['copy', './x', 'VS:bucket/‮x'])).code;
    // row B-f7b2: a copy of a conversation that waits for its own, under «every conversation asks each»: it reads; its change is refused by name and draws no card
    { const w2 = await world({}, OM, MM), CP = { kind: 'agent', id: 'webui:sess-copy-1', forkOf: 'conv-A', copyWaits: true, name: 'Agent A', groups: [] }, as = async (args) => { const x = await w2.api.call(CP, { cred: 'mount:s1', rclone: args, cwd: tmpRoot }); return x.ok ? 'ok' : x.code; };
      await w2.api.setTiers('mount:s1', [{ principal: { kind: 'everyone', id: '*' }, tier: 'write-ask', allWrite: true }]);
      r.copyWaits = [await as(['lsf', 'VS:bucket']), await as(['copy', './x', 'VS:bucket/x']), w2.api.pending().length].join(); }
    fs.rmSync(LOGF, { force: true });
    const ap = pend.proposal ? await approveOf(w, pend.proposal) : null;
    await waitFor(() => logs().length > 0);
    const l1 = logs()[0] || {};
    await waitFor(() => (card(w, pend.proposal.id) || {}).status !== 'running');
    const c1 = card(w, pend.proposal.id) || {};
    r.approved = { ok: !!(ap && ap.ok), running: !!(ap && ap.running), argv: l1.argv, cwd: l1.cwd === tmpRoot, status: c1.status, exitCode: c1.result && c1.result.exitCode };
    await w.grant('write-auto');
    r.sensitive = [(await call(w.api, ['delete', 'VS:bucket/a'])).code, (await call(w.api, ['move', 'VS:bucket/a', './a'])).code, (await call(w.api, ['moveto', 'VS:bucket/a', 'vs:bucket/b'])).code, (await call(w.api, ['moveto', 'VS:bucket/a', 'VS:bucket/b'])).ok];
    await w.grant('write-all');
    r.fullTrust = (await call(w.api, ['delete', 'VS:bucket/a'])).ok;
    }
    // r14162 N3: an await (the folder's verdict) stands before the spawn — the access taken away there (by the engine's own rows: no hook
    // fires) and the caller gone there each start NOTHING
    if (want('n3')) {
    await w.grant('read');
    let release = null; w.mgr._cwdAsk = () => new Promise((z) => { release = () => z(null); });
    fs.rmSync(LOGF, { force: true });
    const p1 = call(w.api, ['lsf', 'VS:bucket']);
    await waitFor(() => !!release);
    w.eng.rows = w.eng.rows.filter((g) => !(g.scope && g.scope.id === 'mount:s1'));
    release(); const a1 = await p1;
    r.n3access = { code: a1.code, started: a1.started === true, ran: logs().length };
    await w.grant('read'); release = null;
    const stop = new AbortController();
    const p2 = call(w.api, ['lsf', 'VS:bucket'], { signal: stop.signal });
    await waitFor(() => !!release);
    stop.abort(); release(); const a2 = await p2;
    r.n3gone = { started: a2.started === true, ran: logs().length };
    w.mgr._cwdAsk = null;
    }
    // the tier asked AGAIN after the await, and the access ended ENDS the run: taken away during a run answers as no access (it ran)
    if (want('revoke')) {
    await w.grant('read');
    fs.rmSync(LOGF, { force: true });
    const slow = call(w.api, ['lsf', 'VS:bucket', '--standin-sleep=4000']);
    await waitFor(() => logs().length > 0); await w.grant(null);
    const sl = await slow; r.revoked = sl.code; r.revokedEnded = sl.ended || null;
    }
    // the lock's kill: a run in flight ends by its handle, answered vault_locked by name (M7)
    if (want('lock')) {
    await w.grant('read');
    fs.rmSync(LOGF, { force: true });
    const held = call(w.api, ['lsf', 'VS:bucket', '--standin-sleep=4000']);
    await waitFor(() => logs().length > 0); w.mgr.endDirectRuns('vault-locked');
    const hk = await held; r.lockKill = { ok: hk.ok, code: hk.code || null, started: hk.started, ended: hk.ended || null };
    }
    // r14146 R3 / R4 / R5 on the APPROVE road: the press answers at its mark; the run ends in the background and lands its OWN fate
    if (want('press')) {
    await w.grant('write-ask');
    fs.rmSync(LOGF, { force: true });
    const slowCard = await call(w.api, ['copy', './x', 'VS:bucket/x', '--standin-sleep=1200', '--standin-exit=1']);
    const apS = slowCard.proposal ? await approveOf(w, slowCard.proposal) : null;
    const runningSeen = (card(w, slowCard.proposal.id) || {}).status;
    await waitFor(() => (card(w, slowCard.proposal.id) || {}).status !== 'running');
    const cS = card(w, slowCard.proposal.id) || {};
    const lineS = ((w.api.logFor(A, 'mount:s1') || {}).lines || []).filter((l) => l && l.proposal === slowCard.proposal.id && l.verdict !== 'proposed').pop() || {};
    r.press = { running: !!(apS && apS.running), runningSeen, status: cS.status, exitCode: cS.result && cS.result.exitCode, outcome: CARD.outcomeOf(cS).key, verdict: lineS.verdict, code: lineS.code };
    }
    // the access taken away while an approved command runs: it is ENDED, and its output never reaches the conversation (R5's road)
    if (want('access')) {
    await w.grant('write-ask');
    fs.rmSync(LOGF, { force: true });
    const accCard = await call(w.api, ['copy', './x', 'VS:bucket/x', '--standin-say=OUTPUT-MARK-77', '--standin-sleep=4000']);
    if (accCard.proposal) await approveOf(w, accCard.proposal);
    await waitFor(() => logs().length > 0);   // the stand-in said its line BEFORE it logged: the bytes are in the pipe
    await w.grant(null);
    await waitFor(() => (card(w, accCard.proposal.id) || {}).status !== 'running');
    const cA = card(w, accCard.proposal.id) || {};
    r.accessCard = { status: cA.status, ended: cA.result && cA.result.ended, withheld: !!(cA.result && cA.result.withheld), leaked: JSON.stringify(cA.result || {}).includes('OUTPUT-MARK-77') };
    }
    // a lock while an approved command runs: «Ran · ended by the vault's lock»; the exit road: ended, never left running
    if (want('ends')) {
    await w.grant('write-ask');
    const ends = {};
    for (const [why, end] of [['lock', () => w.mgr.endDirectRuns('vault-locked')], ['exit', () => w.mgr.endDirectRuns('hub-exit')]]) {
      fs.rmSync(LOGF, { force: true });
      const pc = await call(w.api, ['copy', './x', 'VS:bucket/x', '--standin-sleep=4000']);
      if (pc.proposal) await approveOf(w, pc.proposal);
      await waitFor(() => logs().length > 0); end();
      await waitFor(() => (card(w, pc.proposal.id) || {}).status !== 'running');
      const cc = card(w, pc.proposal.id) || {};
      ends[why] = { status: cc.status, ended: cc.result && cc.result.ended, outcome: CARD.outcomeOf(cc).key };
    }
    r.ends = ends;
    }
    return r;
  };
  const d = await door();
  ok(d.creds === 'mount:s1|rclone|VS:bucket', `api creds lists the storage with its road and ITS REMOTE AS RCLONE NAMES IT; Gmail (no rclone remote) is not a credential (${d.creds})`, d.creds);
  ok(d.read.ok && d.read.exitCode === 0 && d.read.started === true && d.read.listed && JSON.stringify(d.read.argv) === JSON.stringify(['lsf', 'VS:bucket']) && d.read.sealed && d.read.mark && d.read.secretOnArgv === false && d.read.cwd,
    'a read under Read runs ONE child: the agent\'s words as given (no stored value on argv), RCLONE_CONFIG sealed, THIS door\'s mark (the hub\'s identity and the run), in the caller\'s directory', d.read);
  // r14130 M3: the seal is a path the hub's user cannot create — the vault run door's own kind, under the same root (the twin's pin)
  const seal = MountManager.DIRECT_SEAL, nowhere = (/const SEAL_NOWHERE = '([^']+)'/.exec(textOf('src/server/vault-run-door.js')) || [])[1] || '';
  ok(d.read.config === seal && seal.startsWith('/nonexistent/') && nowhere.startsWith('/nonexistent/') && seal.split('/')[1] === nowhere.split('/')[1], 'r14130 M3: RCLONE_CONFIG is DIRECT_SEAL, under /nonexistent like the vault run door\'s SEAL_NOWHERE (root-owned: never made by the hub\'s user)', { seal, nowhere, config: d.read.config });
  ok(!d.read.secretOut && d.read.plainKept && !d.read.notice && d.read.other, 'r14130 M5: the run masker is seeded with what the vault SEALED — the secret never reaches the answer, a plain field of the record (an access key\'s id) comes back whole; the sealed config\'s notice is dropped, the rest kept', d.read);
  ok(d.tierRead === 'api_tier_read' && JSON.stringify(d.refused) === JSON.stringify(['api_rclone_refused', 'api_rclone_refused', 'device_road_later', 'cwd_refused', 'cwd_refused']), 'a change under Read is refused; config and --config are refused by name; another machine is not served yet; a run with no ABSOLUTE folder is refused by name (r14130 M4 (a))', { tierRead: d.tierRead, refused: d.refused });
  ok(d.http.code === 'api_cred_unsupported' && /one road is rclone/.test(d.http.error || ''), 'r14146: an http call on a storage whose one road is rclone names that road', d.http);
  ok(d.hiddenRead && d.hiddenCard === 'hidden_chars', 'r14130 M8: where a card would be drawn a command holding a direction character is refused hidden_chars; a read of such a name still runs', { hiddenRead: d.hiddenRead, hiddenCard: d.hiddenCard });
  ok(d.ask.code === 'api_pending' && d.ask.ran === 0 && d.ask.offersAlways === false && d.approved.ok && d.approved.running && JSON.stringify(d.approved.argv) === JSON.stringify(['copy', './x', 'VS:bucket/x']) && d.approved.cwd && d.approved.status === 'ran' && d.approved.exitCode === 0,
    'a change under «ask each» waits for its card (nothing ran, no «always» offered — M2); Approve answers at its mark and runs the frozen command word for word in the folder it was asked from; the card lands «ran»', { ask: d.ask, approved: d.approved });
  ok(JSON.stringify(d.sensitive) === JSON.stringify(['api_pending', 'api_pending', 'api_pending', true]) && d.fullTrust === true, 'under «auto» a delete, a move out of the storage and a move to another spelling of it still ask, a move within runs; Full trust runs a delete', { sensitive: d.sensitive, fullTrust: d.fullTrust });
  { const cr = await door(MUT.load('src/server/channel-api.js', mutate(textOf('src/server/channel-api.js'), "    if (vd.action === 'propose' && ctx.copyWaits) {", '    if (false) {'), 'copy-command-card'), MountManager, ['calls']);
    ok(d.copyWaits === 'ok,fork_pending,0' && cr.copyWaits === 'ok,api_pending,1', 'row B-f7b2: a copy that waits for its own conversation reads; a command that needs the user\'s word is refused by name, no card filed (RED: without the line a card stands in the name it is about to lose)', { now: d.copyWaits, red: cr.copyWaits }); }
  ok(d.revoked === 'api_not_granted' && d.revokedEnded === 'access-ended', 'the access taken away during a run ENDS it (as a lock does) and the tier asked again answers as no access, saying it was ended', { revoked: d.revoked, ended: d.revokedEnded });
  ok(d.n3access.code === 'api_not_granted' && !d.n3access.started && d.n3access.ran === 0 && !d.n3gone.started && d.n3gone.ran === 0, 'r14162 N3: the access taken away while the folder is judged, and the caller gone then — no child starts (the tier asked again and the stop read after that await, before the spawn)', { access: d.n3access, gone: d.n3gone });
  ok(d.lockKill.ok === false && d.lockKill.code === 'vault_locked' && d.lockKill.started === true && d.lockKill.ended === 'vault-locked', 'r14130 M7: a lock ends a run in flight by its handle and answers vault_locked BY NAME, saying it had started', d.lockKill);
  ok(d.press.running && d.press.runningSeen === 'running' && d.press.status === 'ran' && d.press.exitCode === 1 && d.press.outcome === 'Ran · exit {exit}' && d.press.verdict === 'approved' && d.press.code === 'exit-1',
    'r14146 R3 / R4: the press answers at its LANDED mark while the command runs on; a command that ran and exited 1 is «ran», «Ran · exit N», its line approved with exit-1 — never «Not run», never «refused»', d.press);
  ok(d.accessCard.status === 'ran' && d.accessCard.ended === 'access-ended' && d.accessCard.withheld && !d.accessCard.leaked, 'r14146 R5: an approved command whose access is taken away while it runs is ended, and its output is WITHHELD from the card the conversation reads', d.accessCard);
  ok(d.ends.lock.status === 'ran' && d.ends.lock.outcome === 'Ran · ended by the vault\'s lock' && d.ends.exit.status === 'ran' && d.ends.exit.ended === 'hub-exit', 'R4: a lock during an approved run reads «Ran · ended by the vault\'s lock»; the exit road ends one and leaves no card running', d.ends);
  // r16166: A VARIABLE OF THE KIND (RCLONE_S3_ENDPOINT) counts ABOVE what the hub hands rclone for this one storage (kb-file-structure «src/channel-api.js»:
  // the order), and AWS's library has its own. The hub's own are kept out by the mounts' builder (test-mount-providers ⑦; a stand-in of it here): THE RUN adds none
  // to what that builder hands it, whether the hub's environment holds one or a call's body names it
  const ELSEWHERE = { RCLONE_S3_ENDPOINT: 'http://elsewhere.invalid', RCLONE_HTTP_PROXY: 'http://elsewhere.invalid', AWS_ENDPOINT_URL: 'http://elsewhere.invalid' };
  const named = async (MM = MountManager) => {
    const w = await world({}, ORCH, MM), was = Object.keys(ELSEWHERE).map((k) => [k, process.env[k]]);
    await w.grant('read'); fs.rmSync(LOGF, { force: true });
    Object.assign(process.env, ELSEWHERE);
    try { const r = await call(w.api, ['lsf', 'VS:bucket'], { env: ELSEWHERE, envAdd: ELSEWHERE }); return { ok: r.ok === true, names: (logs()[0] || {}).names || [] }; }
    finally { for (const [k, v] of was) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
  };
  const nm = await named();
  ok(nm.ok && JSON.stringify(nm.names) === JSON.stringify(['RCLONE_CONFIG', 'RCLONE_CONFIG_VS_ACCESS_KEY_ID', 'RCLONE_CONFIG_VS_SECRET_ACCESS_KEY', 'RCLONE_CONFIG_VS_TYPE']), 'r16166: THE RUN ADDS NONE: of rclone\'s and AWS\'s variables the child holds the storage\'s own, as the mounts\' builder handed them, and the sealed config; one in the hub\'s environment and one a call names both stay out', nm);
  // R3: AN APPROVE MET BY A LOCKED VAULT is refused before the mark — the card stays pending; A RUNNING COMMAND CARD MET AT A START ends in true words
  {
    const w = await world();
    await w.grant('write-ask');
    const pc = await call(w.api, ['copy', './x', 'VS:bucket/x']);
    w.mgr._locked = true;
    const ap = pc.proposal ? await approveOf(w, pc.proposal) : null;
    const kept = (card(w, pc.proposal.id) || {}).status;
    w.mgr._locked = false;
    ok(ap && ap.code === 'vault_locked' && kept === 'pending', 'R3: an Approve under a locked vault is refused BEFORE its mark — the card stays pending and can be approved again', { code: ap && ap.code, kept });
    fs.rmSync(LOGF, { force: true });
    const pr = await call(w.api, ['copy', './x', 'VS:bucket/x', '--standin-sleep=6000']);
    if (pr.proposal) await approveOf(w, pr.proposal);
    await waitFor(() => logs().length > 0);
    const api2 = ORCH.create({ dataDir: w.dataDir, engine: w.eng, getMounts: () => w.mgr, fetchFn, broadcast: () => {}, writer: LW() });
    await waitFor(() => ((api2.ownerView().proposals || []).find((x) => x.id === pr.proposal.id) || {}).status === 'ran', 3000);
    const c2 = (api2.ownerView().proposals || []).find((x) => x.id === pr.proposal.id) || {};
    w.mgr.endDirectRuns('hub-exit');
    ok(c2.status === 'ran' && c2.result && c2.result.ended === 'restart' && /restart of VibeSpace/.test(CARD.outcomeOf(c2).key), 'R3: a running command card met at a START is ended «by a restart of VibeSpace — what it had done by then stays done» (never «Not run», never left running)', { status: c2.status, result: c2.result });
  }
  // THE ROW's OWN PACE, the busy door, «limited», the vault locked, the bounds — over the stand-in mounts directly where the door adds nothing
  const od = await world({ type: 'onedrive' });
  await od.grant('write-all');
  fs.rmSync(LOGF, { force: true });
  const paced = await call(od.api, ['ls', 'VS:bucket']);
  const pl = logs()[0] || {};
  fs.rmSync(LOGF, { force: true });
  const busy1 = call(od.api, ['lsf', 'VS:bucket', '--standin-sleep=4000']);
  await waitFor(() => od.mgr.directBusy('s1') === 1 && logs().length > 0);
  const busy2 = await call(od.api, ['lsf', 'VS:bucket']);
  od.mgr.endDirectRuns('hub-exit'); await busy1;
  const own = await call(od.api, ['lsf', 'VS:bucket', '--tpslimit=9']);
  ok(JSON.stringify(pl.argv) === JSON.stringify(['ls', '--tpslimit=2', '--tpslimit-burst=4', '--max-depth=1', 'VS:bucket']) && /depth of one was added/.test(paced.depthSays || ''),
    'a paced row\'s rate is written FIRST in the joined form, and a bare listing gets its depth of one — said in the answer', { argv: pl.argv, depthSays: paced.depthSays });
  ok(busy2.code === 'storage_busy' && own.code === 'api_rclone_refused', 'on a paced row one direct run at a time (storage_busy says so); the agent\'s own --tpslimit there is refused by name', { busy: busy2.code, own: own.code });
  ok((await call((await (async () => { const x = await world({ limited: true }); await x.grant('read'); return x; })()).api, ['lsf', 'VS:bucket'])).code === 'storage_limited', 'refused while the folder reads «limited» (storage_limited)');
  ok((await call((await (async () => { const x = await world({ locked: true }); await x.grant('read'); return x; })()).api, ['lsf', 'VS:bucket'])).code === 'vault_locked', 'the vault locked: vault_locked by name, never swallowed');
  // r14162: ONE revoke made through the GRANTS STORE itself (not setTiers) ends the running command — a memory store, the engine reading it,
  // and the store's change wired as src/server/channels-wiring.js wires it (the re-judge on the next turn: every listener has run by then)
  {
    const GS = require(path.join(REPO, 'src/server/grants-store.js')), GM = require(path.join(REPO, 'src/grant-model.js'));
    const st = GS.create({ memory: true }), smgr = mkMgr(MountManager), seng = fakeEngine();
    const rowsOf = () => st.rowsOfDoor('channel-api').flatMap((row) => (row.to || []).map((en) => { const pr = GM.toChannelPrincipal(en); return pr && en.tier ? { principal: { kind: pr.kind, id: pr.id, name: pr.name || null }, scope: { kind: 'adapter', id: String(row.resource) }, level: 'hidden', origin: 'api', api: en.tier, at: en.at || null, by: en.by || null, except: [] } : null; }).filter(Boolean));
    seng.apiGrants = () => rowsOf(); seng.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, rowsOf());
    seng.setApiGrants = async (cred, rows) => { const w0 = st.set('channel-api', cred, { to: GM.fromChannelApiRows(rows).to }, 'user'); return w0 && w0.ok === false ? w0 : { ok: true, rows }; };
    const sapi = ORCH.create({ dataDir: fs.mkdtempSync(path.join(tmpRoot, 'gs-')), engine: seng, getMounts: () => smgr, fetchFn, broadcast: () => {}, writer: LW() });
    st.onChange((c) => { if (c && c.door === 'channel-api') setImmediate(() => { try { sapi.directAccessChanged(); } catch { } }); });
    const g0 = await sapi.setTiers('mount:s1', [{ principal: P, tier: 'read' }]);
    ok(g0 && g0.ok === true && seng.apiTierFor(A, 'mount:s1').tier === 'read', 'the store-backed world grants Read through the store (its setup)', g0);
    fs.rmSync(LOGF, { force: true });
    const run = call(sapi, ['lsf', 'VS:bucket', '--standin-sleep=4000']);
    await waitFor(() => logs().length > 0);
    const w1 = st.set('channel-api', 'mount:s1', { to: [] }, 'user');
    const rr = await run;
    ok(!(w1 && w1.ok === false) && rr.code === 'api_not_granted' && rr.ended === 'access-ended', 'r14162: a revoke written to the grants store itself (no setTiers) ENDS the running command, and its answer is no access', { w1, code: rr.code, ended: rr.ended });
    // row B-5418: it runs by a place in a team, whoever leads it changes, and no row is written: the Task Groups' own change ends the run
    const HOLDS = require(path.join(REPO, 'src/server/groups-hold.js')), judged = seng.apiTierFor, runsOut = async (tell) => { let has = true; seng.apiTierFor = (ctx, cred) => (has ? { tier: 'read', perDay: null } : { tier: 'none' }); fs.rmSync(LOGF, { force: true }); const r1 = call(sapi, ['lsf', 'VS:bucket', '--standin-sleep=1200']); await waitFor(() => logs().length > 0); has = false; if (tell) HOLDS.noteChange(); const e1 = await r1; seng.apiTierFor = judged; return [e1.code, e1.ended || null]; };
    const by = [await runsOut(true), await runsOut(false)]; ok(JSON.stringify(by) === JSON.stringify([['api_not_granted', 'access-ended'], ['api_not_granted', null]]), 'row B-5418: another leads the team by which it had the storage, and the running command ends there; RED (nobody is told): it runs to its end, and only its answer is held back', by);
  }
  // THE MOUNTS' OWN DOOR: bounds, ends, the folder's verdict, the scan's bound, the pipe grace, the spawn's slot
  const runs = async (MM = MountManager, only = null) => {
    const bm = mkMgr(MM), o = {};
    // r14162 N2: the leader exits, a helper holds the pipes, a lock and the exit road come inside the grace — no signal is sent
    const n2 = async () => { let kills = 0, exited = false; const pr = bm.runDirect('s1', ['size', 'VS:bucket', `--standin-helper=${HELPER_MS}`], { cwd: tmpRoot, pipeGraceMs: 800, killImpl: () => { kills++; }, onExit: () => { exited = true; } }); await waitFor(() => exited); bm.endDirectRuns('vault-locked'); bm.endDirectRuns('hub-exit'); const x = await pr; return { kills, ended: x.ended || null, exitCode: x.exitCode }; };
    if (only && only.includes('n2')) { o.n2 = await n2(); return o; }
    o.n2 = await n2();
    if (only && only.includes('flood')) { const fl = await bm.runDirect('s1', ['size', 'VS:bucket', '--standin-big=2000000', '--standin-bigerr=2000000'], { cwd: tmpRoot, outMax: 1000, errTail: 500 }); o.flood = { scanned: fl.scanned, bytes: fl.bytes, errLen: fl.stderr.length }; return o; }
    const bound = await bm.runDirect('s1', ['lsf', 'VS:bucket', '--standin-sleep=3000'], { cwd: tmpRoot, totalMs: 200 });
    o.bound = { ok: bound.ok, ended: bound.ended };
    const cut = await bm.runDirect('s1', ['size', 'VS:bucket', '--standin-big=5000'], { cwd: tmpRoot, outMax: 100 });
    o.cut = { truncated: cut.truncated, len: cut.stdout.length, bytes: cut.bytes, ended: cut.ended || null };
    const catCut = await bm.runDirect('s1', ['cat', 'VS:bucket/big', '--standin-big=200000', '--standin-sleep=4000'], { cwd: tmpRoot, outMax: 100, endAtCut: true });   // the orchestrator hands endAtCut for cat (PURE RCLONE_RESULT_ON_STDOUT, ⑪)
    o.catCut = { ended: catCut.ended };
    const flood = await bm.runDirect('s1', ['size', 'VS:bucket', '--standin-big=2000000', '--standin-bigerr=2000000'], { cwd: tmpRoot, outMax: 1000, errTail: 500 });
    o.flood = { scanned: flood.scanned, bytes: flood.bytes, errLen: flood.stderr.length };
    fs.rmSync(LOGF + '.helper-done', { force: true });
    const helper = await bm.runDirect('s1', ['size', 'VS:bucket', `--standin-helper=${HELPER_MS}`], { cwd: tmpRoot, pipeGraceMs: 200 });
    o.helper = { fast: !fs.existsSync(LOGF + '.helper-done'), exitCode: helper.exitCode, busy: bm.directBusy('s1') };
    const ac = new AbortController();
    const gone = bm.runDirect('s1', ['lsf', 'VS:bucket', '--standin-sleep=4000'], { cwd: tmpRoot, signal: ac.signal });
    await waitFor(() => bm.directBusy('s1') === 1); ac.abort();
    o.callerGone = (await gone).ended;
    const ex = bm.runDirect('s1', ['lsf', 'VS:bucket', '--standin-sleep=4000'], { cwd: tmpRoot });
    await waitFor(() => bm.directBusy('s1') === 1); bm.endDirectRuns('hub-exit');
    const exr = await ex; o.exitRoad = { ended: exr.ended, signal: exr.signal };
    const rm = bm.runDirect('s1', ['lsf', 'VS:bucket', '--standin-sleep=4000'], { cwd: tmpRoot });
    await waitFor(() => bm.directBusy('s1') === 1); bm.endDirectRunsOf('s1', 'storage-removed');
    o.removed = (await rm).ended;
    const noBin = mkMgr(MM); noBin.rcloneBin = () => path.join(tmpRoot, 'no-such-rclone');
    const sf = await noBin.runDirect('s1', ['lsf', 'VS:bucket'], { cwd: tmpRoot });
    o.spawn = { code: sf.code, started: sf.started, busy: noBin.directBusy('s1') };
    o.rel = (await bm.runDirect('s1', ['lsf', 'VS:bucket'], { cwd: 'relative' })).code;
    // r14130 M4 (b): the folder judged BEFORE the spawn as the vault run door judges one (the sweep's block)
    const DOOR = require(path.join(REPO, 'src/mount-door.js'));
    const blockedDir = fs.mkdtempSync(path.join(tmpRoot, 'blocked-'));
    fs.rmSync(LOGF, { force: true });
    DOOR.register({ pathBlocked: (p) => (String(p).startsWith(blockedDir) ? blockedDir : false), parkedAt: () => null });
    try { o.blocked = (await bm.runDirect('s1', ['lsf', 'VS:bucket'], { cwd: path.join(blockedDir, 'sub') })).code; } finally { DOOR.register(null); }
    o.blockedRan = logs().length;
    o.ready = { free: bm.directReadyOf('s1'), gone: (bm.directReadyOf('nope') || {}).code };
    bm._locked = true; o.ready.locked = (bm.directReadyOf('s1') || {}).code; bm._locked = false;
    // r14130 M6: the row's count from the grants store's channel-api rows; a change repaints the list through its own broadcast
    bm._grantsStore = { rowsFor: (door, res) => (door === 'channel-api' && res === 'mount:s1' ? [{ to: [{ tier: 'read' }, { tier: 'none' }, { tier: 'write-ask' }, { windows: [] }] }] : []) };
    let notified = 0; bm._notify = () => { notified++; };
    o.grants = { n: bm._directGrantCount('s1'), other: bm._directGrantCount('g1') };
    bm.directGrantsChanged(); o.grants.notified = notified;
    return o;
  };
  const o = await runs();
  ok(o.bound.ended === 'bound' && o.bound.ok === false && o.cut.truncated === true && o.cut.len === 100 && o.cut.bytes >= 5000 && o.cut.ended === null, 'a run past its bound is ended (said); stdout past its cut is cut and said, its whole count kept, and a command whose stdout is not its result goes on', o);
  ok(o.catCut.ended === 'output-bound', 'r14146 R2 (b): cat (its stdout IS its result) is ENDED at the cut — never runs on for its output', o.catCut);
  ok(o.flood.bytes >= 2000000 && o.flood.scanned < 60000 && o.flood.errLen <= 500, 'r14146 R2: a stand-in writing 2 MB on EACH pipe past the cut — the masker scans no more than the cut and the tail (stdout past it unread, stderr a ring masked once)', o.flood);
  ok(o.n2.kills === 0 && o.n2.ended === null && o.n2.exitCode === 0, 'r14162 N2: after the leader\'s exit (the pipe grace\'s window) a lock and the exit road signal nothing — the group is signalled only while its leader is unreaped', o.n2);
  ok(o.helper.fast && o.helper.exitCode === 0 && o.helper.busy === 0, 'a helper that holds the pipes after rclone exits holds neither the answer nor the slot past the grace', o.helper);
  ok(o.callerGone === 'caller-gone' && o.exitRoad.ended === 'hub-exit' && o.exitRoad.signal === 'SIGKILL' && o.removed === 'storage-removed', 'the caller gone, the hub\'s exit (killNow: at once) and a storage removed each end a run by its handle, said by its code', { callerGone: o.callerGone, exitRoad: o.exitRoad, removed: o.removed });
  ok(o.spawn.code === 'spawn-failed' && o.spawn.started === false && o.spawn.busy === 0 && o.rel === 'cwd_refused', 'a spawn that fails frees its slot and says it did not start; a relative folder is refused by name (never the hub\'s own)', { spawn: o.spawn, rel: o.rel });
  ok(o.blocked === 'storage_blocked' && o.blockedRan === 0, 'r14130 M4 (b): a run whose folder is on a blocked storage is refused storage_blocked BEFORE anything is spawned', { blocked: o.blocked, ran: o.blockedRan });
  ok(o.ready.free === null && o.ready.gone === 'mount-gone' && o.ready.locked === 'vault_locked', 'directReadyOf: the pre-spawn facts by name (what an Approve asks before its mark)', o.ready);
  ok(o.grants.n === 2 && o.grants.other === 0 && o.grants.notified === 1, 'r14130 M6: the row\'s directGrants counts the principals with a tier on mount:<id>; a grant change repaints through the list\'s own broadcast', o.grants);
  // THE NEXT START's SWEEP over a stand-in process table (r14130 M10 / r14146): identity first, the program's name, the mark at a NUL boundary
  const sweep = async (MM = MountManager, hang = false) => {
    const sm = mkMgr(MM);
    const read = [], killed = [];
    const env = { 100: 'A=1\0VS_DIRECT_RUN=555.9.b:aaaaaaaaaaaa\0', 101: 'VS_DIRECT_RUN=777.9.b:bbbbbbbbbbbb\0', 102: 'VS_DIRECT_RUN=555.9.b:cccccccccccc\0', 103: 'VS_DIRECT_RUN=555.9.b:dddddddddddd\0', 104: 'X=fooVS_DIRECT_RUN=555.9.b:eeeeeeeeeeee\0', 106: 'VS_DIRECT_RUN=555.9.b:ffffffffffff\0' };
    const comm = { 100: 'rclone\n', 101: 'rclone\n', 102: 'rclone\n', 103: 'bash\n', 104: 'rclone\n', 105: 'rclone\n', 106: 'rclone\n' };
    const PI = { identityOf: (pid) => (pid === 102 ? null : { pid, starttime: '9', bootId: 'b' }), aliveIdentity: (i) => i.pid === 777, signalIdentity: (t) => { killed.push(t.pid); return { ok: true }; } };
    const readFile = (f) => { read.push(f); const [, pid, what] = /\/(\d+)\/(\w+)$/.exec(f) || []; if (hang && pid === '105' && what === 'environ') return new Promise(() => {}); const v = what === 'comm' ? comm[pid] : env[pid]; return v == null ? Promise.reject(new Error('ENOENT')) : Promise.resolve(v); };
    const names = hang ? ['100', '105', '106'] : ['100', '101', '102', '103', '104', 'self'];
    // the product's bound ends on a timer that does not hold the process (right for a hub: it never holds an exit); a suite whose loop holds
    // nothing else at this leg would end before that bound fires (node's exit 13, an await never settled) — so the leg holds the loop for its
    // own length, and lets go after it (主开发 r14213)
    const hold = setInterval(() => { }, 50);
    let n = 0;
    try { n = await sm.sweepDirectOrphans({ procRoot: '/proc-standin', readdir: async () => names, readFile, PI, readMs: 100, self: 1 }); } finally { clearInterval(hold); }
    return { n, killed, read: read.filter((f) => /environ$/.test(f)).map((f) => Number(/\/(\d+)\//.exec(f)[1])) };
  };
  const sw = await sweep(), swHang = await sweep(MountManager, true);
  ok(sw.n === 1 && JSON.stringify(sw.killed) === JSON.stringify([100]) && !sw.read.includes(102) && !sw.read.includes(103),
    'the sweep ends ONLY a marked rclone of a hub provably gone: a live hub\'s mark is left, an unreadable identity is left (its environment never opened), another program is never opened, a mark inside another variable\'s value is no mark', sw);
  ok(JSON.stringify(swHang.killed) === JSON.stringify([100]) && !swHang.read.includes(106), 'a read that hangs is given up at its bound and the sweep stops there (at most one pool thread a start)', swHang);
  // THE CLI: the cut stands only where «rclone» is the word after the credential; the command exits with rclone's own status
  {
    const { rcloneCutAt } = require(path.join(REPO, 'data/bin/vibespace-channels'));
    const V = ['--body', '--header', '--host', '--json', '--out', '--timeout', '--why'];
    const T = 'rclone', cuts = { plain: rcloneCutAt(['api', 'mount:s1', 'rclone', 'ls'], V, T), why: rcloneCutAt(['api', 'mount:s1', '--why', 'rclone', 'rclone', 'ls'], V, T), outOnly: rcloneCutAt(['api', 'mount:s1', '--out', 'rclone', 'ls'], V, T), wait: rcloneCutAt(['api', 'mount:s1', '--wait', 'rclone', 'x'], V, T), docs: rcloneCutAt(['api', 'docs', 'mount:s1'], V, T), other: rcloneCutAt(['list', 'mount:s1', 'rclone'], V, T) };
    ok(JSON.stringify(cuts) === JSON.stringify({ plain: 2, why: 4, outOnly: -1, wait: 3, docs: -1, other: -1 }), 'the CLI cuts at «rclone» only right after the credential and its own flags: a --why or --out VALUE that is that word never cuts', cuts);
    const CLI_SRC = textOf('data/bin/vibespace-channels');
    const MC = MUT.load('data/bin/vibespace-channels', mutate(CLI_SRC, '    if (valued.includes(a)) { i++; continue; }\n', ''), 'rclone-cli-cut');
    ok(MC.rcloneCutAt(['api', 'mount:s1', '--why', 'rclone', 'rclone', 'ls'], V, T) === 3, 'RED (a flag\'s value not skipped, in a copy): «--why rclone» would cut the command at the why');
    const http = require('http');
    const srv = http.createServer((req, res) => { let b = ''; req.on('data', (x) => { b += x; }); req.on('end', () => { const body = JSON.parse(b || '{}'); res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ ok: false, road: 'rclone', started: true, command: body.rclone[0], exitCode: 3, stdout: `got ${body.rclone.join(' ')} in ${body.cwd}\n`, stderr: 'a failed transfer\n', bytes: 20, truncated: false, ms: 5, ended: null })); }); });
    await new Promise((rs) => srv.listen(0, '127.0.0.1', rs));
    const env = { ...process.env, VIBESPACE_API: `http://127.0.0.1:${srv.address().port}`, VIBESPACE_SESSION_TOKEN: 'vsst_test' };
    const runCli = (file) => new Promise((resolve) => { const pr = spawn(process.execPath, [file, 'api', 'mount:s1', '--why', 'rclone', 'rclone', 'lsf', 'VS:bucket', '--max-depth', '2', '--dry-run'], { env, cwd: tmpRoot }); let out = '', err = ''; pr.stdout.on('data', (x) => { out += x; }); pr.stderr.on('data', (x) => { err += x; }); pr.on('close', (code) => resolve({ code, out, err })); });
    const cr = await runCli(path.join(REPO, 'data/bin/vibespace-channels'));
    const CUT = "let RCLONE_TAIL = null;\n{ const ri = rcloneCutAt(args, CH_VERB_FLAGS.api.valued, CH_VERB_FLAGS.api.tail); if (ri > 1) { RCLONE_TAIL = args.slice(ri + 1); args.splice(ri + 1); } }\n";
    const below = MUT.write('data/bin/vibespace-channels', mutate(mutate(CLI_SRC, CUT, ''), "const verbSpec = verb === 'watch'", CUT + "const verbSpec = verb === 'watch'"), 'rclone-cli-cut-below-law');
    const crRed = await runCli(below);
    srv.close();
    ok(cr.code === 3 && /got lsf VS:bucket --max-depth 2 --dry-run in /.test(cr.out) && /a failed transfer/.test(cr.err), 'r14162 N1: the CLI hands the command WHOLE, rclone\'s long flags included (the docs\' own example), with its --why value kept out of it and its own folder; prints stdout and the stderr tail, and EXITS WITH RCLONE\'S STATUS', cr);
    ok(crRed.code !== 3 && !/got lsf/.test(crRed.out), 'RED (the cut below the flag law, in a copy): --max-depth is refused as this CLI\'s own flag and nothing is sent', crRed);
  }
  // THE PINS of the wiring (each a line of the tip's own text; their roads are heavy): the lock, the exit, the access ended, the removal, the page
  const WIRE = textOf('src/server/mounts-plugins-wiring.js'), CHW = textOf('src/server/channels-wiring.js'), SRV = textOf('server.js'), MSRC0 = textOf('src/mounts.js'), SBM = textOf('src/lib/sidebar-mounts.js'), ART = textOf('src/agent-routes.js');
  ok(/vault\.onLock\(\(\) => \{ try \{ mounts\.endDirectRuns\('vault-locked'\)/.test(WIRE) && /mounts\.endDirectRuns\('hub-exit'\)/.test(SRV) && /onChange\(\(c\) => \{ if \(c && c\.door === 'channel-api'[^\n]*directAccessChanged\(c\)/.test(CHW) && /onChange\(\(c\) => \{ if \(c && c\.door === 'channel-api'[^\n]*directGrantsChanged\(\)/.test(WIRE),
    'the wiring: a vault lock and the hub\'s exit end the runs; a grant change by any writer ends a run whose access ended and repaints the storage rows', null);
  { const at0 = MSRC0.indexOf('This credential still has mount points under it — remove those first.'), atEnd = MSRC0.indexOf("this.endDirectRunsOf(id, 'storage-removed')", at0), atFresh = MSRC0.indexOf('this._freshAfresh(id);', at0);
    ok(at0 > 0 && atEnd > at0 && atFresh > atEnd, 'a storage removed ends its runs — after the removal\'s two refusals (a refused removal ends nothing)', { at0, atEnd, atFresh }); }
  ok((OSRC.match(/directAccessChanged\(/g) || []).length === 2 && /unreadSince\.clear\(\);\n    directAccessChanged\(\);/.test(OSRC) && /endRunningCommandsAtStart\(\); \} catch \(e\) \{ log\.warn\(`\[channel-api\] a running command card was not ended at the lift/.test(OSRC) && /slice\(PROPOSALS_KEEP\)\.filter\(\(p\) => !F\.callStays\(p, now\(\), shownOf\(p\)\.status\)\)/.test(OSRC) && F.callStays({ status: 'running', at: 0 }, Date.now()) === true, 'r14162: ONE road for a grants change (setTiers calls no hook of its own), and one for a change of the Task Groups (row B-5418); a running command card is ended at a lift too; a running card is never pruned');
  ok(/if \(m\.direct === true\)/.test(SBM) && /Number\(m\.directGrants\)/.test(SBM) && !/_askDirectGrants|fetchJson\('\/api\/channels\/api'\)/.test(SBM), 'r14130 M6: the page draws the line by the row\'s own cells and asks the hub nothing at a render');
  ok(['cwd_refused: 400', 'hidden_chars: 400', 'storage_blocked: 503', "'spawn-failed': 503", "'mount-unreadable': 409"].every((x) => ART.includes(x)) && /out\.started === true && typeof out\.command === 'string' && !out\.code/.test(ART), 'the route answers the new refusals by name (never a bare 500), and a run that started with its output', null);
  // THE REDS of the door, each a placed change of the tip's own source
  const MSRC = textOf('src/mounts.js');
  const unsealed = await door(ORCH, MUT.load('src/mounts.js', mutate(MSRC, "    env.RCLONE_CONFIG = MountManager.DIRECT_SEAL;   // sealed: a path the hub's user cannot create (r14130 M3)", '    // (the config not sealed)'), 'rclone-unsealed').MountManager, ['read']);
  ok(unsealed.read.sealed === false, 'RED (the config not sealed, in a copy): the child would read the user\'s own rclone config', unsealed.read);
  const lent = await named(MUT.load('src/mounts.js', mutate(MSRC, "    env.RCLONE_CONFIG = MountManager.DIRECT_SEAL;   // sealed: a path the hub's user cannot create (r14130 M3)", '    env = { ...process.env, ...env }; env.RCLONE_CONFIG = MountManager.DIRECT_SEAL;'), 'rclone-hub-env').MountManager);
  ok(lent.names.includes('RCLONE_S3_ENDPOINT') && lent.names.includes('AWS_ENDPOINT_URL'), 'RED (the hub\'s own environment lent to the child, in a copy): a variable of the kind reaches it, above the storage\'s address', lent.names);
  const unmasked = await door(ORCH, MUT.load('src/mounts.js', mutate(MSRC, '      secrets = this._directSecrets(m, env);', '      secrets = [];'), 'rclone-unmasked').MountManager, ['read']);
  ok(unmasked.read.secretOut === true, 'RED (the masker seeded with nothing, in a copy): the storage\'s secret reaches the answer', unmasked.read);
  const plainSeeded = await door(ORCH, MUT.load('src/mounts.js', mutate(MSRC, '      if (!/Enc$/.test(f) || !cell) continue;', '      if (!cell) continue;'), 'rclone-plain-seeds').MountManager, ['read']);
  ok(plainSeeded.read.plainKept === false, 'RED (a plain field seeded, in a copy): an access key\'s id in a listing comes back with a hole (M5)', plainSeeded.read);
  const reask = "    if (tierNow(ctx, cred).tier === 'none') return { ...noTier(ctx, { ran: true }), ...fate, withheld: true };   // the access taken away during the run: «it ran», its output withheld";
  const noRecheck = await door(MUT.load('src/server/channel-api.js', mutate(OSRC, reask, '    // (runRclone\'s re-ask removed)'), 'rclone-no-recheck-approve'), MountManager, ['access']);
  ok(noRecheck.accessCard.leaked === true, 'RED (R5, runRclone\'s re-ask removed, in a copy): on the APPROVE road — its only re-ask — an approved run\'s output reaches a conversation whose access was taken away', noRecheck.accessCard);
  const noRecheck2 = await door(MUT.load('src/server/channel-api.js', mutate(mutate(OSRC, reask, '    // (runRclone\'s re-ask removed)'), "    if (tierNow(ctx, cred).tier === 'none') return { ...noTier(ctx, { ran }), ...(ran ? { started: true, ...(r.ended ? { ended: r.ended } : {}), withheld: true } : {}), ...(owed || {}) };", '    // (callRclone\'s re-ask removed)'), 'rclone-no-recheck-both'), MountManager, ['revoke']);
  ok(noRecheck2.revoked !== 'api_not_granted', 'RED (R5, BOTH re-asks removed, in a copy): on the call road the access taken away during the run still answers the output', noRecheck2.revoked);
  const awaited = await door(MUT.load('src/server/channel-api.js', mutate(OSRC, '      runRclone(runCtx, p.cred, runC, req, { card: pid }).then(', '      await runRclone(runCtx, p.cred, runC, req, { card: pid }).then('), 'rclone-press-holds'), MountManager, ['press']);
  ok(awaited.press.runningSeen !== 'running', 'RED (R3, the press awaiting the run, in a copy): an Approve holds its press for the whole run (its answer comes after the card already ran)', awaited.press);
  const noLock = await door(ORCH, MUT.load('src/mounts.js', mutate(MSRC, "  endDirectRuns(why = 'hub-exit') { for (const set of this._directLive().values()) for (const rec of [...set]) { try { if (why === 'hub-exit') rec.killNow(why); else rec.stop(why); } catch { } } }", "  endDirectRuns(why = 'hub-exit') { }"), 'rclone-no-lock-kill').MountManager, ['lock']);
  ok(noLock.lockKill.ended !== 'vault-locked', 'RED (a lock that ends nothing, in a copy): the run goes on with the sign-in after the lock', noLock.lockKill);
  const n2red = await runs(MUT.load('src/mounts.js', mutate(MSRC, '        rec.exited = true; clearTimeout(bound); if (rec.hard) { clearTimeout(rec.hard); rec.hard = null; }', '        clearTimeout(bound);'), 'rclone-signal-after-exit').MountManager, ['n2']);
  ok(n2red.n2.kills > 0, 'RED (N2, the exit not marked, in a copy): a lock inside the pipe grace signals the reaped leader\'s number', n2red.n2);
  const n3a = await door(ORCH, MUT.load('src/mounts.js', mutate(MSRC, "    if (typeof mayStart === 'function') { let no = null; try { no = mayStart(); } catch { no = { code: 'api_not_granted', error: 'the access could not be asked again — nothing ran' }; } if (no) return { ok: false, started: false, ...no }; }", '    // (the tier not asked again after the folder)'), 'rclone-no-mayStart').MountManager, ['n3']);
  ok(n3a.n3access.started === true, 'RED (N3, the tier not asked again after the folder\'s await, in a copy): a child starts for an access taken away', n3a.n3access);
  const n3b = await door(ORCH, MUT.load('src/mounts.js', mutate(MSRC, "    if (signal && signal.aborted) return { ok: false, started: false, code: stopWord(signal), error: 'the run was stopped while its folder was judged — nothing ran' };", '    // (a stop during the folder not read)'), 'rclone-no-abort-read').MountManager, ['n3']);
  ok(n3b.n3gone.started === true, 'RED (N3, a stop during the folder\'s await not read, in a copy): a child starts for a caller that is gone', n3b.n3gone);
  const unbounded = await runs(MUT.load('src/mounts.js', mutate(MSRC, '      if (truncated) return;   // (a) past the cut: unread', "      if (truncated) { try { masker.push('out', dOut.write(b)); } catch { } return; }"), 'rclone-scan-past-cut').MountManager, ['flood']);
  ok(unbounded.flood.scanned > 60000, 'RED (R2, stdout past the cut decoded and masked, in a copy): the loop scans every byte of the run', unbounded.flood);
  const sweepComm = await sweep(MUT.load('src/mounts.js', mutate(MSRC, "      if (comm == null || !programs.has(comm.replace(/\\n$/, ''))) continue;", '      // (any program opened)'), 'rclone-sweep-comm').MountManager);
  ok(sweepComm.read.includes(103), 'RED (the program\'s name not read first, in a copy): another program\'s environment is opened', sweepComm.read);
  const sweepNul = await sweep(MUT.load('src/mounts.js', mutate(MSRC, "      const at = environ.startsWith(needle) ? 0 : (() => { const i = environ.indexOf(`\\0${needle}`); return i < 0 ? -1 : i + 1; })();", '      const at = environ.indexOf(needle);'), 'rclone-sweep-nul').MountManager);
  ok(sweepNul.killed.includes(104), 'RED (the mark matched anywhere, in a copy): a mark inside another variable\'s value would be signalled', sweepNul.killed);
}

console.log('⑪c B-1e09: the real-binary section — only on the box\'s named opt-in (VS_RCLONE_REAL_ROW=1), only the pinned path (data/bin/rclone); a named skip everywhere else, an rclone on PATH included');
{
  const bin = path.join(REPO, 'data', 'bin', 'rclone');
  const optIn = process.env.VS_RCLONE_REAL_ROW === '1';
  const there = (() => { try { fs.accessSync(bin, fs.constants.X_OK); return true; } catch { return false; } })();
  {   // r16692, at every run (the real program is on one row alone): the judge of what it is handed, and that a child so handed finds not even a shell by its name
    const more = ['RCLONE_CONFIG_VS_TYPE'], set = { RCLONE_CONFIG_VS_TYPE: 'local' }, env = await realEnv(tmpRoot, set), was = { PATH: '/usr/bin:/bin', HOME: tmpRoot, RCLONE_CONFIG: MountManager.DIRECT_SEAL, ...set };
    const finds = (e) => !require('child_process').spawnSync('sh', ['-c', ':'], { env: e, stdio: 'ignore' }).error;
    ok(notHanded(env, more).length === 0 && finds(env) === false, 'r16692: what a start of the real program is handed is judged as it has to be, and a child handed it finds no program by its name', { wrong: notHanded(env, more), finds: finds(env) });
    const wrong = notHanded(was, more), one = notHanded({ ...env, SSH_AUTH_SOCK: 'x' }, more);
    ok(JSON.stringify(wrong) === JSON.stringify([...DEAD_PROXY.map((n) => `${n}: not handed`), 'PATH: not a made, empty folder']) && finds(was) === true && one.join() === 'SSH_AUTH_SOCK: one name too many', 'RED (the environment ⑪c had before, and one name more): each fault by its name, and there the shell is found', { wrong, one, finds: finds(was) });
  }
  if (!optIn) console.log('  · SKIPPED (named): the real-binary section runs only on the box\'s own row (VS_RCLONE_REAL_ROW=1 — 主开发\'s host-binary row, r14130)');
  else if (!there) ok(false, 'the box\'s row opted in but the pinned rclone is not at data/bin/rclone', bin);
  else {
    const { spawnSync } = require('child_process'), wanted = [];
    const dir = fs.mkdtempSync(path.join(tmpRoot, 'local-')); fs.mkdirSync(path.join(dir, 'a', 'b'), { recursive: true }); fs.writeFileSync(path.join(dir, 'top.txt'), 'x'); fs.writeFileSync(path.join(dir, 'a', 'b', 'deep.txt'), 'y');
    const env = await realEnv(dir, { RCLONE_CONFIG_VS_TYPE: 'local' });
    handedLeg(env, ['RCLONE_CONFIG_VS_TYPE']);
    const run = (argv) => { const r = spawnSync(bin, argv, { env, cwd: dir, encoding: 'utf8', timeout: 20000, maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] }); wanted.push(...wantedOf(r.stderr)); return r.error || r.status !== 0 ? `ERR ${r.status}` : r.stdout; };
    const lines = (s) => String(s).trim().split('\n').filter(Boolean).sort();
    const shallow = lines(run(F.rcloneArgv(['ls', `VS:${dir}`], { depthAdded: true })));
    const version = run(['version']);
    const help = run(['help']);
    const listed = commandsOfHelp(help) || [];   // the «Available commands:» block alone (r14189); none ⇒ the census below is RED
    ok(shallow.length === 1 && /top\.txt/.test(shallow[0]) && !fs.existsSync(path.dirname(MountManager.DIRECT_SEAL)), `the pinned rclone with the environment's remote and the sealed config: a first --max-depth=1 lists to depth one (${shallow.join(' | ')}), nothing is created at the seal`, shallow);
    ok(String(version).startsWith(`rclone ${F.RCLONE_VERSION}\n`), `the pinned path holds rclone ${F.RCLONE_VERSION}`, String(version).split('\n')[0]);
    ok(listed.length > 0 && JSON.stringify([...new Set(listed)].sort()) === JSON.stringify([...F.RCLONE_COMMANDS].sort()), 'THE CENSUS: the table holds exactly the pinned binary\'s own command list (its «Available commands:» block)', { notInTable: listed.filter((c) => !F.RCLONE_COMMANDS.includes(c)), notListed: F.RCLONE_COMMANDS.filter((c) => !listed.includes(c)), listed: listed.length });
    // r16166: WHERE THE SIGN-IN GOES is judged by names that were READ (scripts/lib/rclone-settings.mjs, their answers in test-channel-api-address): the program's own
    // list is held to it, so what a new version brings is red by its name, however it ends, until somebody has read it
    let providers = null; try { providers = JSON.parse(run(['config', 'providers'])); } catch { }
    const all = flagsOfHelp(run(['help', 'flags'])), said = Array.isArray(providers) && all && all.global.length ? unread(providers, all.global) : null;
    ok(!!said && said.settings.length === 0 && said.flags.length === 0, `r16166: every setting of the ${Object.keys(SETTINGS).length} kinds and every flag that is no kind's, as the pinned program lists them (${providers ? providers.length : 0} kinds, ${all ? all.global.length : 0} flags), was read: is one new? read it in the vendor's source, then write it in scripts/lib/rclone-settings.mjs and its answer in test-channel-api-address`, said || { providers: !!providers, flags: all });
    // …and the kinds that stand on another remote (a setting named remote or upstreams): a rule of their own wants that remote whole
    const onOther = (providers || []).filter((p) => (p.Options || []).some((o) => /^(?:remote|upstreams)$/.test(o.Name))).map((p) => p.Name).sort();
    ok(JSON.stringify(onOther) === JSON.stringify([...F.RCLONE_STANDS_ON, 'combine'].sort()), 'r16166: the kinds that stand on another remote are the ones the rule knows (and a combine, which opens its parts as they are written): is one new? read in the vendor\'s source how it joins its path, then write it in RCLONE_STANDS_ON', onOther);
    // r16217 (a): what «whole» leans on, measured over local folders alone: the outer path is rooted before the join (a climb stays under the inner remote), an
    // inner word the program cannot parse opens nothing, and a path behind half a remote DOES open the storage by a word nobody wrote (the class the rule closes)
    const door = (w) => F.validateRclone({ id: 'mount:s1', rclone: { name: 'VS', remote: 'VS:' } }, ['lsf', w]).ok === true, words = { climb: `:alias,remote="VS:${dir}/a":../b`, unread: `:alias,remote="a b,x y=1:":../VS,description=x:${dir}`, brought: `:alias,remote=.:VS,description=x:${dir}` };
    const opened = Object.fromEntries(Object.entries(words).map(([k, w]) => [k, { door: door(w), out: lines(run(['lsf', w])).join(' ') }]));
    ok(JSON.stringify(opened.climb) === JSON.stringify({ door: true, out: 'deep.txt' }) && opened.unread.door === false && /^ERR /.test(opened.unread.out) && opened.brought.door === false && opened.brought.out === 'a/ top.txt', 'r16217: a climb in the outer path stays under the inner remote (taken); an inner word rclone cannot parse opens nothing, and half an inner remote opens the storage from the path (both refused at the door)', opened);
    // …and (b): a flag's name in another spelling is no flag of the program's
    ok(/^ERR /.test(run(['lsf', `VS:${dir}`, '--max_depth=1'])) && /^ERR /.test(run(['lsf', `VS:${dir}`, '--Max-Depth=1'])) && !/^ERR /.test(run(['lsf', `VS:${dir}`, '--max-depth=1'])), 'r16217: the program knows no --max_depth and no --Max-Depth, --max-depth alone', null);
    if (said && said.gone.length) console.log(`  · read once, and no longer in the program: ${said.gone.join(' ')}`);
    // …and a command's own flags (`help flags` does not list them): the rule by the end of a name would refuse one that ends so
    const own = {}, mute = [];
    for (const c of F.RCLONE_COMMANDS.filter((x) => !Object.hasOwn(F.RCLONE_REFUSED, x))) {
      const text = run([c, '--help']);
      for (const words of [[c], ...(commandsOfHelp(text) || []).filter((s) => c !== 'help').map((s) => [c, s])]) { const f = flagsOfHelp(words.length > 1 ? run([...words, '--help']) : text); if (f) own[words.join(' ')] = f.own; else mute.push(words.join(' ')); }
    }
    const taken = Object.entries(own).flatMap(([c, list]) => list.filter((f) => F.rcloneFlagRefusal(`--${f}`)).map((f) => `${c} --${f}`));
    // r17035: the flags the door reads a command's paths past (`rclonePaths`): each is the program's own, and takes the next word or not as the door has it; a wrong one would move every path by a word
    const shapes = shapesOfHelp(run(['help', 'flags'])); for (const c of ['copy', 'copyurl', 'move', 'sync', 'delete', 'rmdirs', 'link']) Object.assign(shapes, shapesOfHelp(run([c, '--help'])));
    const says = (f, takes) => { const x = shapes[f.slice(2)]; return x && x.takes === takes ? null : `${f} ${x ? `takes ${x.takes ? 'a' : 'no'} value` : 'is no flag of it'}`; }, letters = (l, takes) => Object.values(shapes).some((x) => x.short === l && x.takes === takes);
    const wrongShape = [...F.RCLONE_TAKES_NONE.map((f) => says(f, false)), ...F.RCLONE_TAKES_ONE.map((f) => says(f, true)), ...[...'PqvnucIL'].filter((l) => !letters(l, false)).map((l) => `-${l}`), ...(letters('f', true) ? [] : ['-f'])].filter(Boolean);
    ok(Object.keys(shapes).length > 200 && wrongShape.length === 0, `r17035: the ${F.RCLONE_TAKES_NONE.length + F.RCLONE_TAKES_ONE.length} flags whose shape the door knows are the pinned program's, with that shape (${Object.keys(shapes).length} read): is one red? correct its list in src/channel-api.js and FLAG_SHAPES in scripts/lib/rclone-settings.mjs`, wrongShape);
    // r17094, over local folders alone: a trial run is taken at its word for these commands, so none of them may change a file with it (and each does without it: the leg measures something);
    // and with --copy-links a sync reaches the files behind a link inside the folder it changes, which is why such a one is untold
    const stands = (d) => fs.readdirSync(d, { recursive: true }).map(String).sort().map((f) => { const st = fs.statSync(path.join(d, f)); return st.isFile() ? `${f}=${fs.readFileSync(path.join(d, f), 'utf8')}` : f; }).join(' ');
    const goes = (cmd, ...flags) => { const at = fs.mkdtempSync(path.join(dir, 'trial-')), a = path.join(at, 'a'), b = path.join(at, 'b'), one = /to$/.test(cmd) ? '/one.txt' : ''; for (const [f, x] of [['a/one.txt', 'newer'], ['b/one.txt', 'old'], ['b/gone.txt', 'x'], ['out/far.txt', 'y']]) { fs.mkdirSync(path.join(at, path.dirname(f)), { recursive: true }); fs.writeFileSync(path.join(at, f), x); }
      fs.symlinkSync(path.join(at, 'out'), path.join(b, 'link')); const was = stands(at), far = stands(path.join(at, 'out')), said = run([cmd, ...(cmd === 'delete' ? [b] : [a + one, b + one]), ...flags]); return `${/^ERR /.test(said) ? 'failed' : stands(at) === was ? 'nothing' : 'changed'}${stands(path.join(at, 'out')) === far ? '' : ' outside'}`; };
    const trials = F.RCLONE_TRIAL.flatMap((c) => [`${c} ${goes(c, '--dry-run')}`, `${c} ${goes(c, '-n')}`, `${c} ${goes(c)}`]), links = [goes('sync', '--copy-links'), goes('sync')];
    ok(JSON.stringify(trials) === JSON.stringify(F.RCLONE_TRIAL.flatMap((c) => [`${c} nothing`, `${c} nothing`, `${c} changed`])) && / outside$/.test(links[0]) && links[1] === 'changed', 'r17094: with --dry-run, and with -n, none of the commands whose trial run is taken at its word changes a file, and without it each does; a sync that follows links takes files away outside the folder it is given, and one that does not leaves them', { trials, links });
    ok(Object.keys(own).length > 40 && mute.length === 0 && taken.length === 0, `r16166: no command's own flag is refused by the end of its name (${Object.keys(own).length} commands, ${new Set(Object.values(own).flat()).size} flags)`, { taken, mute });
    wantedLine(wanted);
  }
}

console.log('⑪d B-e23d: the storage sign-in\'s client in the authorize child\'s ENVIRONMENT — the pinned binary takes it (the box\'s own row, offline: a local consent and token server)');
{
  // THE MEASURE the row asked first (主开发's row B-e23d): rclone's authorize (v1.69.3 then, the pin now), its client handed by MountManager.authorizeClientEnv
  // alone (no client word), its consent and token addresses a local server's (RCLONE_DRIVE_AUTH_URL / _TOKEN_URL, the backend's own
  // options) — the leg plays the browser: it reads the consent address rclone redirects to, then returns a code to rclone's sign-in
  // port; the local token server reads the client the exchange is handed. Nothing leaves the machine; only the leg's own child is read
  const bin = path.join(REPO, 'data', 'bin', 'rclone');
  const optIn = process.env.VS_RCLONE_REAL_ROW === '1';
  const there = (() => { try { fs.accessSync(bin, fs.constants.X_OK); return true; } catch { return false; } })();
  if (!optIn) console.log('  · SKIPPED (named): the measure runs only on the box\'s own row (VS_RCLONE_REAL_ROW=1 — 主开发\'s host-binary row), its fast twin is test-mounts-oauth §5 (a stand-in)');
  else if (!there) ok(false, 'the box\'s row opted in but the pinned rclone is not at data/bin/rclone', bin);
  else {
    // THE PORT: rclone's authorize binds its own fixed sign-in port (lib/oauthutil bindPort, the same at v1.76.1) — the leg claims none of its own: it
    // reads the address rclone prints and answers there. Held by another program (a person's own sign-in?) ⇒ rclone cannot bind: NOT
    // MEASURED, red by name; the leg touches nothing of that program
    const http = require('http');
    const nap = (ms) => new Promise((r) => setTimeout(r, ms));
    {
      const seen = [];
      const srv = http.createServer((req, res) => {
        let body = ''; req.on('data', (d) => { body += d; });
        req.on('end', () => {
          if (!req.url.startsWith('/token')) { res.writeHead(404); res.end(); return; }
          const auth = String(req.headers.authorization || ''), basic = /^Basic /.test(auth) ? Buffer.from(auth.slice(6), 'base64').toString('utf8') : '', form = new URLSearchParams(body);
          const un = (s) => { try { return decodeURIComponent(String(s).replace(/\+/g, ' ')); } catch { return String(s); } };
          const i = basic.indexOf(':');
          seen.push({ grant: form.get('grant_type'), code: form.get('code'), id: form.get('client_id') || (i > 0 ? un(basic.slice(0, i)) : null), secret: form.get('client_secret') || (i > 0 ? un(basic.slice(i + 1)) : null) });
          res.writeHead(200, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ access_token: 'e23d-access', token_type: 'Bearer', refresh_token: 'e23d-refresh', expires_in: 3600 }));
        });
      });
      await new Promise((r) => srv.listen(0, '127.0.0.1', r));
      const base = `http://127.0.0.1:${srv.address().port}`;
      const home = fs.mkdtempSync(path.join(tmpRoot, 'authorize-'));
      const ID = 'e23d-measure.apps.googleusercontent.com', SEC = 'GOC' + 'SPX-e23d-measure-SSSSSSSSSSSSSSSSSS';
      const mask = (s) => String(s).split(SEC).join('«the secret»').split(ID).join('«the id»').split(base).join('«the local server»');
      // 主开发 r14386 (ii) NO ROAD OUT for the child, whatever it honours: the proxy names its runtime reads (Go's
      // golang.org/x/net/http/httpproxy FromEnvironment: http_proxy / HTTP_PROXY, https_proxy / HTTPS_PROXY, the lower case first)
      // all name a DEAD loopback address, so a request to any host but the loopback fails on the loopback before anything leaves the
      // machine; the loopback itself is never proxied (that package's ProxyFunc doc and useProxy: «localhost or a loopback address»
      // ⇒ no proxy) — and the leg proves it by reaching the local token server. No no_proxy is set
      const env = await realEnv(home, { ...MountManager.authorizeClientEnv('drive', ID, SEC), RCLONE_DRIVE_AUTH_URL: base + '/auth', RCLONE_DRIVE_TOKEN_URL: base + '/token' });
      handedLeg(env, ['RCLONE_DRIVE_CLIENT_ID', 'RCLONE_DRIVE_CLIENT_SECRET', 'RCLONE_DRIVE_AUTH_URL', 'RCLONE_DRIVE_TOKEN_URL']);
      let goVersion = ''; try { goVersion = (String(require('child_process').execFileSync(bin, ['version'], { env, cwd: home, encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] })).match(/go[/ ]version:?\s*(go[\w.]+)/i) || [])[1] || ''; } catch { }
      console.log(`  · the pinned binary's runtime: ${goVersion || 'its go version not read'} (the proxy rule above is that runtime's)`);
      // B-4893: a connection of this leg stands ON the program's own number while it starts, bound before it connects as each loopback dial of the
      // hub is (src/loopback-share.js): the number stays open to the program, and the connection goes on. A number someone else has: said below
      const net = require('net'), LS = require(path.join(REPO, 'src/loopback-share.js')), PORT = MountManager.AUTH_PORT;
      const echo = net.createServer((s) => { s.on('error', () => { }); s.on('data', (d) => s.write(d)); }); await new Promise((r) => echo.listen(0, '127.0.0.1', r));
      const ours = await new Promise((r) => { const c = net.connect({ host: '127.0.0.1', port: echo.address().port, localAddress: '127.0.0.1', localPort: PORT }); c.once('connect', () => { c.on('error', () => { }); r(c); }); c.once('error', () => r(null)); });
      const child = spawn(bin, ['authorize', 'drive', '--auth-no-open-browser'], { env, cwd: home, stdio: ['ignore', 'pipe', 'pipe'] });
      let out = ''; child.stdout.on('data', (d) => { out += d; }); child.stderr.on('data', (d) => { out += d; });
      let ended = false; const closed = new Promise((r) => child.on('close', (code) => { ended = true; r(code); }));
      let local = null; for (let i = 0; !local && !ended && i < 200; i++) { local = (out.match(/http:\/\/127\.0\.0\.1:\d+\/auth\?state=[\w-]+/) || [])[0] || null; if (!local) await nap(100); }
      if (!local) local = (out.match(/http:\/\/127\.0\.0\.1:\d+\/auth\?state=[\w-]+/) || [])[0] || null;   // printed as it ended
      const held = !local && /address already in use/i.test(out);
      let words = []; try { words = fs.readFileSync(`/proc/${child.pid}/cmdline`, 'utf8').split('\0').filter(Boolean); } catch { }   // the leg's OWN child: its words as any process listing shows them
      let consentOk = false, state = null, premiseFalse = false, elsewhere = '';
      if (local) {
        const loc = await new Promise((r) => http.get(local, (res) => { res.resume(); r(String(res.headers.location || '')); }).on('error', () => r('')));
        try { const u = new URL(loc); consentOk = loc.startsWith(base + '/auth') && u.searchParams.get('client_id') === ID; state = u.searchParams.get('state'); } catch { }
        // 主开发 r14386 (i): THE CODE IS RETURNED ONLY ON THE LOCAL CONSENT ADDRESS — a redirect anywhere else means the binary did not
        // read the consent address from its environment (the premise false): the child is ended by its handle, no code is returned
        if (state && loc.startsWith(base + '/auth')) { const back = new URL('/', local); back.search = `?state=${encodeURIComponent(state)}&code=e23d-code`; await new Promise((r) => http.get(back.href, (res) => { res.resume(); res.on('end', r); }).on('error', r)); }   // the browser's return, at the address rclone printed
        else { premiseFalse = true; try { elsewhere = loc ? new URL(loc).host : '(no redirect)'; } catch { elsewhere = '(not an address)'; } child.kill('SIGKILL'); }
      }
      const code = await Promise.race([closed, nap(20000).then(() => 'still running')]);
      if (code === 'still running') child.kill('SIGKILL');
      const alive = !!ours && await new Promise((r) => { const t = setTimeout(() => r(false), 4000); ours.once('data', (d) => { clearTimeout(t); r(String(d) === 'still here'); }); ours.write('still here'); });
      if (ours) ours.resetAndDestroy();   // a reset: nothing of it stays on the number
      await new Promise((r) => { echo.close(r); });
      const who = held ? (await LS.openFor(PORT, { waitMs: 0 })).who : null;   // read from the system's table of connections, no process opened
      const holder = !who ? 'nobody at the look after it' : who.listening ? 'another program that listens there' : who.connections.length ? 'a connection of another process' : 'a connection that has just ended';
      await new Promise((r) => srv.close(r));
      const handed = seen.find((s) => s.grant === 'authorization_code' && s.code === 'e23d-code') || null;
      const tok = (out.match(/--->\s*(\{[\s\S]*?\})\s*<---/) || [])[1] || '';
      if (premiseFalse) ok(false, 'THE PREMISE IS FALSE: the consent address rclone redirected to is not the local server\'s — the binary did not read RCLONE_DRIVE_AUTH_URL from its environment; NO code was returned, the child was ended by its handle, nothing was asked of a cloud', { elsewhere });
      if (held && ours) ok(false, `B-4893: a connection bound as the hub's are stood on the number and rclone could not open there — who has it now: ${holder}`, mask(out).slice(-300));
      else if (held) ok(false, `NOT MEASURED: rclone could not bind its sign-in port — who has it: ${holder}; the leg touched nothing of it: run the row again`, mask(out).slice(-300));
      else {
        if (!ours) ok(false, 'B-4893 NOT MEASURED: the number was taken when this leg\'s connection asked for it, and free when rclone did: run the row again');
        else ok(!!local && new URL(local).port === String(PORT) && alive, `B-4893, the real program at its real number (${PORT}): a connection bound as the hub's are stands on it, rclone opens there and answers, and the connection goes on`, { opened: !!local, alive });
        ok(words.length === 4 && words[0] === bin && JSON.stringify(words.slice(1)) === JSON.stringify(['authorize', 'drive', '--auth-no-open-browser']) && !words.some((w) => w.includes(SEC) || w.includes(ID)),
          'the authorize child\'s words (its /proc cmdline, what any process listing shows) hold neither the client id nor the secret', mask(words.join(' ')));
        ok(!!local && consentOk, 'THE MEASURE (1): the consent address rclone builds names the client id it read from its ENVIRONMENT (no client word given)', { local: !!local, consentOk, out: mask(out).slice(-400) });
        ok(!!handed && handed.id === ID && handed.secret === SEC && /"access_token":"e23d-access"/.test(tok) && code === 0,
          'THE MEASURE (2): the token exchange is handed the client id AND the secret from the environment (the local token server reads both), and rclone prints the token between its marks and exits 0', { handed: !!handed, id: !!handed && handed.id === ID, secret: !!handed && handed.secret === SEC, token: !!tok, code, out: mask(out).slice(-400) });
      }
      wantedLine(wantedOf(out));
    }
  }
}

for (const c of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 10, label: '' })) ok(verdictOf(c.pass), c.name, c.detail);
fs.rmSync(tmpRoot, { recursive: true, force: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
