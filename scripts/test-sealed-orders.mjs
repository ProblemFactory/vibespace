#!/usr/bin/env node
// SEALED-ORDERS emergency reflex (design §Pool management) vs a REAL daemon:
// the device executes a LOCAL pool fallback switch ONLY under the double
// condition (limit banner observed in live session stdout AND no orchestrator
// connection), logs it, and reports on reconnect. Single-brain preserved:
// with a server CONNECTED the reflex must NOT fire.
import { scratchDir, keepScratch, endDaemonsAndWait, birthRecordsUnder } from './scratch.mjs';   // FIRST (B-ba47); B-a2fc slice A: its root and the agents' end
import { armSignalEnd } from './lib/keeper-record-ends.mjs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { agentdBundle, stampPlugin } from './agentd-bundle.mjs';   // B-ba47's class: the daemon bundled at a stamp, nothing written under src/
import { verdictOf } from './lib/check.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(dir, '..');
const tmp = scratchDir('sealed-orders');   // B-a2fc slice A: every agent root of this suite (agentd, agentd-two, agentd-mut) under its own scratch root
const ROOT = path.join(tmp, 'agentd');
process.env.VIBESPACE_AGENTD_ROOT = ROOT;
process.env.HOME = path.join(tmp, 'home'); fs.mkdirSync(process.env.HOME, { recursive: true });
const dataDir = path.join(tmp, 'data'); fs.mkdirSync(dataDir, { recursive: true });

let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e ? '\n    ' + e : ''}`); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); check(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// fake pool: link → dirA; ranked fallback = B
const subs = path.join(tmp, 'subs'); fs.mkdirSync(path.join(subs, 'sub-a'), { recursive: true }); fs.mkdirSync(path.join(subs, 'sub-b'), { recursive: true });
fs.writeFileSync(path.join(subs, 'sub-a', '.credentials.json'), '{}');
fs.writeFileSync(path.join(subs, 'sub-b', '.credentials.json'), '{}');
const link = path.join(subs, 'pool-x');
fs.symlinkSync(path.join(subs, 'sub-a'), link);

const version = require('../package.json').version;
const bundle = path.join(tmp, 'agentd.js');
await agentdBundle({ version, outfile: bundle });   // build:agentd's own bundle, the stamp answered in the build (scripts/agentd-bundle.mjs): nothing written under src/

const { DeviceManager } = require('../src/agentd/client.js');
// B-a2fc slice A (主开发 r11465 / r11469): ONE end, armed BEFORE the agent starts — on exit, on a throw and on SIGTERM / SIGINT / SIGHUP —
// ends what the agents' own birth records under this run's root name (each one's pid, start and boot: endDaemonsAndWait), never a name
// pattern, never a number alone; the root is removed only after that end saw every recorded agent gone, else it stays for the reaper
let endDone = null;
const endAll = () => {
  if (endDone) return endDone;
  let r = { pids: [], gone: false, killed: false }, standing = null;
  // a process the shared ender saw GONE (no entry, or a zombie: every fd closed — the agents are this suite's own children, reaped only
  // when this loop runs again) is gone, though its birth record's identity reads until that reap; still standing = a birth record under
  // the root naming a live process the ender did not see gone
  try { r = endDaemonsAndWait(tmp); const seenGone = new Set(r.gone ? r.pids : []); standing = new Set([...birthRecordsUnder(tmp)].filter((k) => !seenGone.has(Number(String(k).split(':')[0])))); } catch (e) { console.error(`  the agents' end: ${e && e.message}`); }
  const clear = r.gone === true && !!standing && standing.size === 0;
  if (clear) fs.rmSync(tmp, { recursive: true, force: true });
  else { keepScratch(tmp); console.error(`  the agents' end: ${standing ? standing.size : 'unread'} recorded agent(s) still stand — ${tmp} kept for the gate's reaper`); }
  endDone = { r, standing, clear, line: clear ? 'no agent of the run stands' : `${standing ? standing.size : 'unread'} agent(s) of the run stand; the root kept` };
  return endDone;
};
process.on('exit', () => { try { endAll(); } catch { /* the end at exit: said above */ } });
armSignalEnd(endAll);
const mk = () => { const d = new DeviceManager({ dataDir, bundlePath: bundle, version, log: () => {} }); d.installLocal(); return d; };
const dm1 = mk();
const conn = await dm1.connect();
check('hello-ack advertises pool-orders', verdictOf(conn.info.capabilities.includes('pool-orders')));

const orders = { poolId: 'pool-x', linkPath: link, currentId: 'sub-a',
  ranked: [{ id: 'sub-a', dir: path.join(subs, 'sub-a'), creds: path.join(subs, 'sub-a', '.credentials.json') },
           { id: 'sub-b', dir: path.join(subs, 'sub-b'), creds: path.join(subs, 'sub-b', '.credentials.json') }] };
await dm1.poolOrders(orders, undefined, { by: 'system:test' });
check('orders accepted + persisted', verdictOf(fs.existsSync(path.join(ROOT, 'state', 'pool-orders.json'))));

// a fake LIVE pipe session the tailer will scan
const SESS = path.join(ROOT, 'state', 'sessions'); fs.mkdirSync(SESS, { recursive: true });
// the meta's spawn line must reference the pool credential dir — that is how
// the daemon tells "this session bills the pool" from "some other session"
fs.writeFileSync(path.join(SESS, 'sess-t1.json'), JSON.stringify({ childPid: process.pid, startedAt: Date.now(),
  cmd: ['sh', '-lc', `exec env CLAUDE_SECURESTORAGE_CONFIG_DIR=${link} claude`] }));
// …and a FOREIGN session (its own credentials) must never trigger the reflex
fs.writeFileSync(path.join(SESS, 'sess-foreign.json'), JSON.stringify({ childPid: process.pid, startedAt: Date.now(),
  cmd: ['sh', '-lc', 'exec env CLAUDE_SECURESTORAGE_CONFIG_DIR=/somewhere/else claude'] }));
fs.writeFileSync(path.join(SESS, 'sess-foreign.out'), 'quiet\n');
fs.writeFileSync(path.join(SESS, 'sess-t1.out'), 'normal output line\n');
await sleep(3200); // let the tailer register the current size

// ── CONNECTED server: banner must NOT trigger the reflex (single-brain) ──
fs.appendFileSync(path.join(SESS, 'sess-t1.out'), JSON.stringify({ type: 'user', text: "You've reached your 5-hour limit" }) + '\n');
await sleep(4000);
check('with a server CONNECTED the reflex does NOT fire', verdictOf(fs.readlinkSync(link).endsWith('sub-a')));

// ── server goes away → the double condition is met ──
await dm1.stop?.();
await sleep(2500);
fs.appendFileSync(path.join(SESS, 'sess-t1.out'), JSON.stringify({ type: 'user', text: "You've hit your session limit · resets 3am" }) + '\n');
let flipped = false;
for (let i = 0; i < 24 && !flipped; i++) { await sleep(500); flipped = fs.readlinkSync(link).endsWith('sub-b'); }
check('server down + banner ⇒ the device re-points the pool symlink to the ranked fallback', verdictOf(flipped));
// a FOREIGN session's banner must NOT move the pool (adversarial review)
{
  const before2 = fs.readlinkSync(link);
  fs.appendFileSync(path.join(SESS, 'sess-foreign.out'), JSON.stringify({ type: 'user', text: "You've reached your 5-hour limit" }) + '\n');
  await sleep(5000);
  check('a banner from a session that does NOT bill this pool is ignored', fs.readlinkSync(link) === before2);
}
check('execution logged for the reconnect report', verdictOf(fs.existsSync(path.join(ROOT, 'state', 'pool-orders-log.ndjson'))));

// ── reconnect: the executed report arrives + ack clears the log ──
const dm2 = mk();
const reported = [];
await dm2.connect();
// the server re-pushes orders at boot/eval — the report rides that reply
await dm2.poolOrders(orders, (evs) => { reported.push(...evs); dm2.ackPoolOrdersLog(); }, { by: 'system:test' });
check('the next orders push delivers the executed report', reported.length === 1 && reported[0].to === 'sub-b' && reported[0].poolId === 'pool-x');
for (let i = 0; i < 20 && fs.existsSync(path.join(ROOT, 'state', 'pool-orders-log.ndjson')); i++) await sleep(300);
check('ack clears the execution log (no duplicate reports)', !fs.existsSync(path.join(ROOT, 'state', 'pool-orders-log.ndjson')));

// ── MULTI-POOL (adversarial review): two pools must BOTH stay armed, and with
// several armed the device must refuse to guess which pool a banner belongs to
{
  const link2 = path.join(subs, 'pool-y');
  fs.symlinkSync(path.join(subs, 'sub-a'), link2);
  const orders2 = { poolId: 'pool-y', linkPath: link2, currentId: 'sub-a', ranked: orders.ranked };
  await dm2.poolOrders(orders, undefined, { by: 'system:test' });      // re-arm pool-x
  await dm2.poolOrders(orders2, undefined, { by: 'system:test' });     // arm pool-y — must NOT evict pool-x
  const stored = JSON.parse(fs.readFileSync(path.join(ROOT, 'state', 'pool-orders.json'), 'utf8'));
  check('both pools are stored (single-slot bug fixed)', !!(stored['pool-x'] && stored['pool-y']), Object.keys(stored).join(','));
  // clear one → the other survives
  await dm2.poolOrders({ clearPool: 'pool-y' }, undefined, { by: 'system:test' });
  const stored2 = JSON.parse(fs.readFileSync(path.join(ROOT, 'state', 'pool-orders.json'), 'utf8'));
  check('clearPool disarms ONLY that pool', !!stored2['pool-x'] && !stored2['pool-y'], Object.keys(stored2).join(','));
}

// ── THE PROVIDER (lane pool-provider-latents, design q-055 M1): a TWO-PROVIDER order — the default link on a Claude
// subscription member, a per-session link on a DeepSeek member (a conversation the owner allowed onto it). Server down +
// a limit banner from the DeepSeek conversation ⇒ the device NEVER moves it onto a Claude member (its reflex is a HOT
// re-point; another provider is the hub's cold move or the owner's card), and says why; the Claude conversation still
// falls back (the control that the daemon is armed). MUTANT: a bundle whose src/sealed-orders.js drops the provider
// filter ⇒ the device moves the DeepSeek conversation onto the Claude member ⇒ RED.
const PK = 'pv-claude-subscription', QK = 'pv-deepseek';
async function twoProvider(bundlePath, tag, { control = true } = {}) {
  const R2 = path.join(tmp, 'agentd-' + tag);
  process.env.VIBESPACE_AGENTD_ROOT = R2; // its own daemon (the client reads the root at construction)
  const D2 = path.join(tmp, 'data-' + tag); fs.mkdirSync(D2, { recursive: true });
  const subs2 = path.join(tmp, 'subs-' + tag);
  for (const s of ['sub-a', 'sub-c', 'sub-q']) { fs.mkdirSync(path.join(subs2, s), { recursive: true }); fs.writeFileSync(path.join(subs2, s, '.credentials.json'), '{}'); }
  const def = path.join(subs2, 'pool-z'); fs.symlinkSync(path.join(subs2, 'sub-a'), def);
  const linksDir = path.join(tmp, 'links-' + tag, 'pool-z'); fs.mkdirSync(linksDir, { recursive: true });
  const lq = path.join(linksDir, 'sess-q'); fs.symlinkSync(path.join(subs2, 'sub-q'), lq);
  const row = (id) => ({ id, dir: path.join(subs2, id), creds: path.join(subs2, id, '.credentials.json'), provider: PK });
  const ord = { poolId: 'pool-z', linkPath: def, currentId: 'sub-a', ranked: [row('sub-a'), row('sub-c')], linkPaths: [], provider: PK,
    links: [{ path: lq, provider: QK }], members: { 'sub-a': PK, 'sub-c': PK, 'sub-q': QK } };
  const d = new DeviceManager({ dataDir: D2, bundlePath, version, log: () => {} }); d.installLocal();
  await d.connect();
  await d.poolOrders(ord, undefined, { by: 'system:test' });
  const S2 = path.join(R2, 'state', 'sessions'); fs.mkdirSync(S2, { recursive: true });
  const sess = (sid, lp) => { fs.writeFileSync(path.join(S2, sid + '.json'), JSON.stringify({ childPid: process.pid, startedAt: Date.now(), cmd: ['sh', '-lc', `exec env CLAUDE_SECURESTORAGE_CONFIG_DIR=${lp} claude`] })); fs.writeFileSync(path.join(S2, sid + '.out'), 'normal output line\n'); };
  sess('sess-q', lq); sess('sess-p', def);
  await sleep(3200); // the tailer registers the current sizes
  await d.stop?.();
  await sleep(2500);
  fs.appendFileSync(path.join(S2, 'sess-q.out'), JSON.stringify({ type: 'user', text: "You've reached your 5-hour limit" }) + '\n');
  let qNow = fs.readlinkSync(lq);
  for (let i = 0; i < 16 && qNow.endsWith('sub-q'); i++) { await sleep(500); qNow = fs.readlinkSync(lq); }
  let pMoved = null;
  if (control) {
    fs.appendFileSync(path.join(S2, 'sess-p.out'), JSON.stringify({ type: 'user', text: "You've hit your session limit · resets 3am" }) + '\n');
    for (let i = 0; i < 24 && !pMoved; i++) { await sleep(500); if (fs.readlinkSync(def).endsWith('sub-c')) pMoved = fs.readlinkSync(def); }
  }
  let logTail = ''; try { logTail = fs.readFileSync(path.join(R2, 'state', 'agentd.log'), 'utf8').slice(-4000); } catch { }
  return { qNow, pMoved, logTail };
}
{
  const real = await twoProvider(bundle, 'two');
  check('TWO-PROVIDER order, server down + a banner from the DeepSeek conversation ⇒ the device NEVER moves it onto a Claude member', verdictOf(real.qNow.endsWith('sub-q')), real.qNow);
  check('…and its log says why (no fallback member of its own provider: pv-deepseek)', verdictOf(/no usable fallback member of its own provider \(no-same-provider: pv-deepseek\)/.test(real.logTail)), real.logTail.slice(-600));
  check('CONTROL: the Claude conversation\'s banner on the same daemon still falls back to the next Claude member (the reflex is armed)', !!real.pMoved && verdictOf(real.pMoved.endsWith('sub-c')), String(real.pMoved));
  // MUTANT: the same daemon bundled with a src/sealed-orders.js whose provider filter is dropped (a copy outside the tree)
  const esbuild = require('esbuild');
  const soSrc = fs.readFileSync(path.join(repo, 'src/sealed-orders.js'), 'utf8');
  const SOA = 'const next = ranked.find((m) => m.provider != null && String(m.provider) === provider) || null;';
  check('mutant: the anchor (the device\'s provider filter) hits once', soSrc.split(SOA).length === 2);
  const mutFile = path.join(tmp, 'sealed-orders-filter-dropped.js');
  fs.writeFileSync(mutFile, editAnchor(soSrc, SOA, 'const next = ranked[0] || null; // PATCHED: the provider filter dropped', "src/sealed-orders.js"));
  const mutBundle = path.join(tmp, 'agentd-mut.js');
  await esbuild.build({ entryPoints: [path.join(repo, 'src/agentd/agentd.js')], bundle: true, platform: 'node', outfile: mutBundle, logLevel: 'silent',
    plugins: [stampPlugin(version), { name: 'sealed-orders-mutant', setup(b) { b.onResolve({ filter: /sealed-orders\.js$/ }, () => ({ path: mutFile })); } }] });   // the same stamp as the real bundle (agentd-bundle.mjs)
  const mut = await twoProvider(mutBundle, 'mut', { control: false });
  check('mutant RED: the filter dropped ⇒ the device moves the DeepSeek conversation onto the Claude member (the cross-provider reflex the order forbids)', verdictOf(mut.qNow.endsWith('sub-a')), mut.qNow);
}

if (failed) { try { console.error('--- daemon log ---\n' + fs.readFileSync(path.join(ROOT, 'state', 'agentd.log'), 'utf8').slice(-1200)); } catch { } }
try { await dm2.stop?.(); } catch { }
// B-a2fc slice A, THE RED: the release's end (the managers' sockets closed, then the root removed) leaves the run's agents — each agent
// root's own birth record still names its agent (agentd, agentd-two, agentd-mut: the reflex needs them running with no server)
{ const standing = birthRecordsUnder(tmp);
  check(`RED (the release's end): the sockets closed, ${standing.size} agent(s) of the run still stand, each named by its own birth record under the root`, standing.size >= 1); }
{ const e = endAll(); check(`no agent of the run stands at its end: ${e.r.pids.length} ended by the birth records under its root, ${e.standing ? e.standing.size : 'unread'} still named, the root ${e.clear ? 'removed after it' : 'kept'}`, e.clear === true); }
console.log(failed ? `FAIL (${failed})` : `ALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
