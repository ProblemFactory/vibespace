#!/usr/bin/env node
// AGENT BROWSER P1 first half — THE REGISTRY, THE LEASE AND THE KEEPER
// (docs/design-agent-browser-v2.md §3.3–§3.5, §5.1, §8 steps 1–2; §9's
// `test-browser-pin` row). FAST tier: no real browser, no port claimed by name
// (the express app listens on 0), scratch dirs only, ~5 s.
//
// What it proves, in order:
//   ① the pin ladder as a PURE decision (explicit > conversation > Task-Group
//      > instance > none) with the ORIGIN each rung states, a FORK copying
//      the pin while MINTING a new key, and the two-site vocabulary: every
//      origin the ladder emits is in SPAWN_ORIGINS and the client mirror
//      labels it (an off-vocabulary string is the negative control);
//   ② the registry + lease model (§3.3/§3.4): the validator's named refusals,
//      ONE lease per (profile, conversation) with a resume re-carrying it,
//      `input` with one holder, child handles reaped by prefix, the boot
//      reconciliation rule (dropped at once at boot, after a grace at
//      runtime), the ceiling naming its holders, the keeper's verdicts;
//   ③ the REAL keeper over a FAKE `agent-browser` on PATH whose "daemon" is a
//      real `sleep`: attach → one browser per profile → detach → idle stop,
//      the ceiling, runaway stop + park + telemetry + notice, and ADOPTION
//      across a keeper "death" (the object is dropped without shutdown, a new
//      one boots on the same store): the orphaned lease is dropped BEFORE any
//      browser is kept alive, the leased browser is adopted by pid+starttime,
//      an unproven pid is recorded ended and NEVER signalled, a gone pid is
//      recorded ended;
//   ④ migration step 2 (§8): the machine's shared profile becomes the
//      "Shared (legacy)" record, idempotent, and any conversation may attach
//      to it (its own tab instead of a stolen one);
//   ⑤ the routes on an in-process express app (a non-local host refused by
//      name, every failure `{error, code}`, the UI answer never carries a CDP
//      url) and the shipped CLI (`use` prints no env and no CDP url, `close --all`
//      on an attachment closes only ITS session — never the namespace, whoever
//      else is attached (lane H verify r2 L6) — the wrapper form passes
//      `--pin-tab`, the no-token exit).
//
// The fake binary's shebang names the interpreter running THIS suite and its
// directory goes on PATH — a `#!/usr/bin/env node` fixture is a bet on where
// node lives (the r7 lesson). Every `sleep` the fake starts is killed on exit
// and on a signal; the suite owns its children's lifetime.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, spawn, execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, deadPort, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { withUse } from './grant-fixtures.mjs';   // lane grants-unify: a hand-built record's list mirrored as the keeper mirrors the store's row
import { verdictOf, gateOf } from './lib/check.mjs';
import { socketPlaces } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r15612): every keeper of mkKeeper on the run's own short socket folder
import { heldEnds, loggedBirths } from './lib/held-ends.mjs';
const DEAD_CDP = await deadPort(); // the fake's cdp-url: a port the kernel just released, never a fixed one (§81)
const require = createRequire(import.meta.url);
const landedU5b = () => { try { require('../src/store-writer.js').storeWriter().flushSync(); } catch { } };   // lane lg-store-writes U5b: browser-profiles.json is the store writer's — a read or a fixture write of the FILE lands what the writer owes first (the release's order)
const B = require('../src/browser-profiles.js');
const F = require('../src/browser-facts.js');
const K = require('../src/server/browser-keeper.js');
const LIMITS = require('../src/keeper-limits.js');
const RG = require('../src/runaway-guard.js');
const { SPAWN_ORIGINS } = require('../src/resume-continuity.js');

let pass = 0, fail = 0, CUR = null; const STRAY = [];   // r14411: CUR = the section running (a leg outside every section is STRAY)
const ok = (c, n) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (!CUR) STRAY.push(String(n).slice(0, 80)); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const REPO = new URL('..', import.meta.url).pathname;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms = 8000, step = 25) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await sleep(step); } return pred(); };
const threw = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };

// ── scratch world ──
const ROOT = scratch('browser-pin');
function cliTmpOf(root) { const d = path.join(root, 'cli-tmp'); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); return d; } // B-2241 (主开发 r5680): the shipped CLI's TMPDIR is this suite's own, so its run directory <TMPDIR>/vibespace-browser-cwd-<uid> is never the machine-shared /tmp one
fs.rmSync(ROOT, { recursive: true, force: true });
const HOME = path.join(ROOT, 'home'); fs.mkdirSync(path.join(HOME, '.agent-browser'), { recursive: true });
const DATA = path.join(ROOT, 'data'); fs.mkdirSync(DATA, { recursive: true });
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
const AB_STATE = path.join(ROOT, 'ab-state'); fs.mkdirSync(AB_STATE, { recursive: true });
const NODE_DIR = path.dirname(process.execPath);
const PATH_ENV = `${BIN}:${NODE_DIR}:${process.env.PATH || '/usr/bin:/bin'}`;
process.env.PATH = PATH_ENV;

// The FAKE agent-browser: launch-free, JSON always (the CLI's own `--json`
// shapes, measured 0.32.0), a "daemon" that is a real detached `sleep` recorded
// per NAMESPACE. It logs every launch (profile dir + idle value) and every
// `close --all` (session + whether `--pin-tab` was passed) so the suite can
// assert what the keeper and the wrapper actually sent.
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const st = process.env.FAKE_AB_STATE; const ns = process.env.AGENT_BROWSER_NAMESPACE || 'default';
const f = path.join(st, ns + '.json');
const writeState = (s) => { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); };   // the fake's state by a temp file of its own process and a rename: no verb's read meets a torn file when two of its processes run at once (lane bl-loop-b, 主开发 r5152)
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const startOf = (pid) => { try { const t = fs.readFileSync('/proc/' + pid + '/stat', 'utf8'); return t.slice(t.lastIndexOf(')') + 2).split(' ')[19]; } catch { return null; } };   // B-a2fc (r15612): each daemon is logged with its start
const out = (o) => { process.stdout.write(JSON.stringify(o) + '\\n'); };
const argv = process.argv.slice(2).filter((x) => x !== '--pin-tab');
const pinTab = process.argv.includes('--pin-tab');
const [a, b] = argv;
if (a === '--version') { console.log('agent-browser 0.38.0'); process.exit(0); }
// 主开发 r9426 (row B-ae3c): FAKE_SOCKET_BOUND — the driver's own 103-byte socket bound, judged BEFORE anything as the real CLI
// does, over the root it is handed (AGENT_BROWSER_SOCKET_DIR, else $XDG_RUNTIME_DIR/agent-browser, else $HOME/.agent-browser);
// every call's root and AGENT_BROWSER_* keys logged (socket.log) so the suite reads what each call was handed
if (process.env.FAKE_SOCKET_BOUND === '1') {
  const E = process.env, root = E.AGENT_BROWSER_SOCKET_DIR || (E.XDG_RUNTIME_DIR ? E.XDG_RUNTIME_DIR + '/agent-browser' : (E.HOME || '') + '/.agent-browser');
  const sess = E.AGENT_BROWSER_SESSION || ns, sock = root + '/namespaces/' + ns + '/run/' + sess + '.sock', nb = Buffer.byteLength(sock);
  const dirOk = E.AGENT_BROWSER_SOCKET_DIR ? (() => { try { const ls = fs.lstatSync(E.AGENT_BROWSER_SOCKET_DIR); return ls.isDirectory() && !ls.isSymbolicLink() && (ls.mode & 0o777) === 0o700 && ls.uid === process.getuid(); } catch { return false; } })() : null;   // r9635: the folder as it stands at this call
  fs.appendFileSync(path.join(st, 'socket.log'), JSON.stringify({ verb: a, ns, sess, socketDir: E.AGENT_BROWSER_SOCKET_DIR || null, dirOk, keys: Object.keys(E).filter((k) => k.startsWith('AGENT_BROWSER_')).sort(), bytes: nb }) + '\\n');
  if (nb > 103) { out({ success: false, error: "✗ Session name '" + sess + "' is too long. Socket path would be " + nb + " bytes (max 103). Use a shorter session name or set AGENT_BROWSER_SOCKET_DIR to a shorter path." }); process.exit(1); }
}
if (a === 'session' && b === 'info') { const s = read(); const act = !!(s && alive(s.pid)); out({ success: true, data: { active: act, namespace: ns, pid: act ? s.pid : null, session: process.env.AGENT_BROWSER_SESSION || null, socketDir: path.join(st, ns, 'run'), version: act ? '0.38.0' : null } }); process.exit(0); }
// 主开发 r9227: FAKE_OPEN_SAYS refuses the launch — «json»: the driver's own JSON reply on STDOUT, nothing on stderr (the real CLI's
// --json shape); «stderr»: its sentence on stderr, stdout empty. Exit 1 either way
if (a === 'open' && process.env.FAKE_OPEN_SAYS === 'json') { out({ success: false, error: 'fake agent-browser: Chrome refused to start here (the r9227 sentence)' }); process.exit(1); }
if (a === 'open' && process.env.FAKE_OPEN_SAYS === 'stderr') { process.stderr.write('fake agent-browser: the r9227 stderr sentence\\n'); process.exit(1); }
if (a === 'open') { let s = read(); if (!(s && alive(s.pid))) { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); s = { pid: c.pid, start: startOf(c.pid), profile: process.env.AGENT_BROWSER_PROFILE || null, idle: process.env.AGENT_BROWSER_IDLE_TIMEOUT_MS || null }; writeState(s); fs.appendFileSync(path.join(st, 'launches.log'), JSON.stringify({ ns, ...s, session: process.env.AGENT_BROWSER_SESSION || null }) + '\\n'); } out({ success: true, data: { url: b } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { const s = read(); if (!(s && alive(s.pid))) { out({ success: false, error: 'fake: no browser (the real CLI would LAUNCH here)' }); process.exit(1); } out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:${DEAD_CDP}/devtools/browser/fake-' + ns } }); process.exit(0); }
if (a === 'close' && b === '--all') { const s = read(); let closed = 0; if (s && alive(s.pid) && startOf(s.pid) === s.start) { try { process.kill(s.pid, 'SIGKILL'); closed = 1; } catch { } } try { fs.unlinkSync(f); } catch { } fs.appendFileSync(path.join(st, 'closes.log'), JSON.stringify({ ns, session: process.env.AGENT_BROWSER_SESSION || null, closed, pinTab, all: true }) + '\\n'); out({ success: true, data: { closed, failed: [], sessions: [] } }); process.exit(0); }
// MEASURED on 0.38.1 (lane H verify r2 L6): a plain \`close\` under a lease's session closes THAT session only — the
// namespace's other daemons (the keeper's, whose Chrome every lease shares) keep running; \`close --all\` (above) is the
// namespace-wide close ({closed:2, sessions:[both]}) that stopped the profile's browser
// FAKE_CLOSE_HOLD (lane H verify r3): the close says it started, then waits for the suite's go — a takeover begins meanwhile
if (a === 'close') { const h = process.env.FAKE_CLOSE_HOLD; if (h) { fs.writeFileSync(h + '.started', '1'); for (let i = 0; i < 500 && !fs.existsSync(h); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10); } fs.appendFileSync(path.join(st, 'closes.log'), JSON.stringify({ ns, session: process.env.AGENT_BROWSER_SESSION || null, closed: 1, pinTab, all: false }) + '\\n'); out({ success: true, data: { closed: true } }); process.exit(0); }
out({ success: false, error: 'fake agent-browser: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`, { mode: 0o755 });

const launches = () => { try { return fs.readFileSync(path.join(AB_STATE, 'launches.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const closes = () => { try { return fs.readFileSync(path.join(AB_STATE, 'closes.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const { endOwn, endKnown } = heldEnds((name, r) => ok(false, name, r));   // an end that was not sent is a red of this suite, by name
const own = new Set();   // the children this suite spawned, by their handles
function reapAll() {
  for (const id of loggedBirths(path.join(AB_STATE, 'launches.log'))) endKnown(id, 'a browser of the stand-in');
  for (const c of own) endOwn(c, 'a child of this suite');
}
let srv = null;
function cleanup() {
  reapAll();
  try { srv?.close(); } catch { }
  fs.rmSync(ROOT, { recursive: true, force: true });
}
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(130); });

const KEY_A = 'bk-0000000a', KEY_B = 'bk-0000000b', KEY_C = 'bk-0000000c';

// THE TWO HALVES (主开发 r14370 (2) / r14411 (6) (a); the house's form of test-dir-complete, r2332): the suite read 25.6 s quiet, so its
// sections run in two processes, each a fast row of its own. ONE table names each section's half: scripts/test-browser-pin-socket-root.mjs
// sets the part IN ITS OWN PROCESS (a global: no row, kit or machine hands it in) before it loads this file and runs ⑦ (B-ae3c, the
// socket root); this file run by itself runs the rest. A section is a section() call: one off the table runs in neither half, a leg
// outside every section in both — each red. Every run asserts the two halves are disjoint and cover the table
const HALVES = ['main', 'socket-root'], TWIN = { main: 'test-browser-pin-socket-root', 'socket-root': 'test-browser-pin' };
const PART = globalThis.__VS_BROWSER_PIN_PART === undefined ? 'main' : globalThis.__VS_BROWSER_PIN_PART;
const SECTIONS = [['①', 'main'], ['②', 'main'], ['③', 'main'], ['③a', 'main'], ['③b', 'main'], ['③c', 'main'], ['④', 'main'], ['⑤', 'main'],
  ['⑤ U5b', 'main'], ['⑥', 'main'], ['⑦', 'socket-root'], ['⑧', 'main'], ['⑨', 'main']];
const MET = new Map(), SPENT = [];   // SPENT: what each section took, printed at the end and judged by nobody — this suite reads 8 s alone and 26 s in some asks
const section = async (id, fn) => {
  MET.set(id, (MET.get(id) || 0) + 1);
  const row = SECTIONS.find(([x]) => x === id);
  if (!row || row[1] !== PART) { console.log(`    (${id}: ${row ? `the ${row[1]} half — ${TWIN[PART]}` : 'OFF THE TABLE'})`); return; }
  const at = performance.now(); CUR = id; try { await fn(); } finally { CUR = null; SPENT.push(`${id} ${Math.round(performance.now() - at)}`); }
};
// this run's half and its twin's are disjoint, their union the whole table (a pure check, its controls planted)
const halvesOf = (table, part) => {
  const ids = table.map(([x]) => x), mine = new Set(table.filter(([, q]) => q === part).map(([x]) => x));
  const theirs = new Set(table.filter(([, q]) => q !== part && HALVES.includes(q)).map(([x]) => x));
  const both = [...mine].filter((x) => theirs.has(x)), neither = ids.filter((x) => !mine.has(x) && !theirs.has(x));
  return { mine: mine.size, theirs: theirs.size, both, neither, whole: HALVES.includes(part) && new Set(ids).size === ids.length && !both.length && !neither.length && mine.size > 0 && theirs.size > 0 };
};
CUR = 'the table';
const H = halvesOf(SECTIONS, PART);
ok(verdictOf(H.whole), `r14411 THE TWO HALVES: this run is the ${PART} half (${H.mine} sections), its twin ${TWIN[PART] || '?'} the other (${H.theirs}) — disjoint, their union the whole table of ${SECTIONS.length}`);
const flip = (q) => (q === 'main' ? 'socket-root' : 'main');
ok(!halvesOf([...SECTIONS, [SECTIONS[0][0], flip(SECTIONS[0][1])]], PART).whole && !halvesOf([...SECTIONS, ['⑦x', 'neither']], PART).whole && !halvesOf(SECTIONS, 'both').whole,
  'r14411 CONTROLS: a section named in both halves, one in neither, a part that is no half — each is red');
CUR = null;

// ═══ ① the pin ladder, PURE ═══════════════════════════════════════════════
console.log('— ① the pin ladder (§3.2.5): five rungs, stated origins, the two-site vocabulary');
await section('①', async () => {
  const all = { explicit: 'bp-aaaaaaaa', conversation: 'bp-bbbbbbbb', taskGroup: 'bp-cccccccc', instanceDefault: 'bp-dddddddd' };
  const p1 = B.pinPick(all);
  ok(p1.value === 'bp-aaaaaaaa' && p1.origin === 'chosen', 'an explicit choice for THIS session wins every rung (origin chosen)');
  const p2 = B.pinPick({ ...all, explicit: '' });
  ok(p2.value === 'bp-bbbbbbbb' && p2.origin === 'conversation', 'then the conversation\'s own pin (origin conversation)');
  const p3 = B.pinPick({ ...all, explicit: '', conversation: '' });
  ok(p3.value === 'bp-cccccccc' && p3.origin === 'task-group', 'then the Task Group default (origin task-group)');
  const p4 = B.pinPick({ ...all, explicit: '', conversation: '', taskGroup: '' });
  ok(p4.value === 'bp-dddddddd' && p4.origin === 'instance', 'then the instance default (origin instance)');
  const p5 = B.pinPick({});
  ok(p5.value === '' && p5.origin === 'harness', 'nothing ⇒ ephemeral, origin harness (never a pinned value)');
  ok(B.pinPick({ explicit: 'bp-aaaaaaaa', taskGroup: 'bp-cccccccc' }).value === 'bp-aaaaaaaa', 'NEGATIVE CONTROL: a Task-Group default never beats a session\'s own choice');
  // pinForCreate: which prior applies to THIS create
  const r = B.pinForCreate({ prior: 'bp-11111111', forkParent: 'bp-22222222', instanceDefault: 'bp-dddddddd', resume: true });
  ok(r.value === 'bp-11111111' && r.origin === 'conversation', 'a RESUME restores the conversation\'s own pin');
  const f = B.pinForCreate({ prior: 'bp-11111111', forkParent: 'bp-22222222', instanceDefault: 'bp-dddddddd', fork: true });
  ok(f.value === 'bp-22222222' && f.origin === 'conversation', 'a FORK copies its PARENT\'s pin (D15), stated as the conversation rung');
  const n = B.pinForCreate({ prior: 'bp-11111111', forkParent: 'bp-22222222', instanceDefault: 'bp-dddddddd' });
  ok(n.value === 'bp-dddddddd' && n.origin === 'instance', 'a NEW session has no conversation rung — a stale prior is never consulted');
  // the fork copies the pin AND mints a new key (the key is an identity, the pin a preference)
  let minted = 0; const mint = () => `bk-${String(++minted).padStart(8, '0')}`;
  const k = B.browserKeyFor({ prior: KEY_A, fork: true, mint });
  ok(k.key !== KEY_A && k.origin === 'fork', `a fork MINTS a new browser key (${k.key}) while copying the pin`);
  ok(B.browserKeyFor({ prior: KEY_A, resume: true, mint }).key === KEY_A, 'while a resume keeps the conversation\'s key');
  // the two-site vocabulary
  const emitted = new Set([p1, p2, p3, p4, p5].map((x) => x.origin));
  ok(gateOf([...emitted].every((o) => SPAWN_ORIGINS.includes(o))) && emitted.size === 5, `every origin the ladder emits is in SPAWN_ORIGINS (${[...emitted].join(', ')})`);
  ok(verdictOf(B.PIN_ORIGINS.every((o) => SPAWN_ORIGINS.includes(o))), 'PIN_ORIGINS ⊆ SPAWN_ORIGINS (one vocabulary, two tiers)');
  const { spawnValueOrigin } = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  ok(verdictOf(B.PIN_ORIGINS.every((o) => spawnValueOrigin(o, 'x', 'x') === o)), 'the client mirror (agent-meta.spawnValueOrigin) recognises every pin origin — incl. the fifth value task-group');
  ok(spawnValueOrigin('off-vocabulary', 'x', 'x') !== 'off-vocabulary', 'NEGATIVE CONTROL: an off-vocabulary string is NOT passed through as its own label');
  const sp = fs.readFileSync(path.join(REPO, 'src/lib/session-props.js'), 'utf8');
  ok(verdictOf(B.PIN_ORIGINS.every((o) => new RegExp(`['"]?${o.replace('-', '\\-')}['"]?:\\s*\\(\\)\\s*=>`).test(sp))), 'Session Properties labels every pin origin (ORIGIN_LABEL has a row per value)');
  for (const dict of ['src/lib/i18n-zh.js', 'src/lib/i18n-ja.js']) ok(verdictOf(fs.readFileSync(path.join(REPO, dict), 'utf8').includes("'Task-Group default'")), `${dict} carries the task-group label`);
  // OWNER RULING A (2026-09-26): a pin OPENS the profile through the keeper (joined when running) — nothing is relaunched;
  // the P1 "RELAUNCHES the running browser" sentence described a second Chrome on the profile's directory (exit 21)
  { const live = B.pinApplyNotice({ liveBrowser: true, label: 'Work' }), idle = B.pinApplyNotice({ liveBrowser: false, label: 'Work' }), un = B.pinApplyNotice({ liveBrowser: true });
    ok(gateOf(/opens "Work"/.test(live)) && gateOf(/never relaunched/.test(live)) && gateOf(/left as it is/.test(live)) && !/RELAUNCH/.test(live + idle + un) && !/left as it is/.test(idle) && verdictOf(/temporary browser/.test(un)), 'owner ruling A: the mid-session pin says the next command OPENS the profile (joined, never relaunched) and leaves the running browser as it is; the unpin says a temporary browser', JSON.stringify({ live, idle, un })); }
});

// ═══ ② the registry + lease model, PURE ══════════════════════════════════
console.log('— ② the registry record, the lease and the keeper\'s verdicts (§3.3–§3.5)');
await section('②', async () => {
  const v = B.validateProfileInput({ label: '  Work  ', proxy: 'http://proxy.example:3128' });
  ok(gateOf(v.ok) && v.value.label === 'Work' && v.value.provider === 'chromium' && v.value.proxy === 'http://proxy.example:3128', 'a valid create: label cleaned, chromium by default, the proxy\'s address kept');
  // B-8b87: a login inside the address is refused at the create — it goes in the vault (test-browser-proxy ①)
  const vi = B.validateProfileInput({ label: 'Inline', proxy: 'http://user:secret@proxy.example:3128' });
  ok(!vi.ok && vi.code === 'bad_proxy_inline_credential' && !String(vi.error).includes('secret'), 'a proxy address carrying its user:password is refused BY NAME (bad_proxy_inline_credential) — the login goes in the vault', vi);
  ok(B.validateProfileInput({}).code === 'label_required', 'no label ⇒ label_required');
  ok(B.validateProfileInput({ label: 'work' }, { existing: [{ id: 'bp-00000001', label: 'Work' }] }).code === 'label_taken', 'a label is unique case-insensitively ⇒ label_taken');
  ok(B.validateProfileInput({ label: 'x', provider: 'nope' }).code === 'provider_unknown', 'an unknown provider is refused by name');
  ok(B.validateProfileInput({ label: 'x', provider: 'cloud:agentcore' }).code === 'provider_unavailable', 'a known but unwired provider (agentcore) is refused with its reason (§7.1 capability law; cloak is wired since its measurement)');
  // P4 (§7.3 / D5 (b)): the ROW admits a paired machine for chromium/cdp — whether
  // the id names one is the keeper's question (test-browser-providers); a key-bearing
  // row is refused there by name (D34), and a non-machine id never reaches the keeper
  ok(B.validateProfileInput({ label: 'x', host: 'remote-1' }).ok === true && B.validateProfileInput({ label: 'x', host: 'remote-1' }).value.host === 'remote-1', 'a host is admitted by the chromium row (P4: the keeper judges whether it is paired)');
  ok(B.validateProfileInput({ label: 'x', host: 'remote-1', provider: 'cloud:browserbase' }).code === 'provider_needs_local_key', 'a key-bearing provider on another machine is refused BY NAME (D34)');
  ok(B.validateProfileInput({ label: 'x', host: 'not a host!' }).code === 'unsupported-host', 'a host that is not a machine id is refused BY NAME');
  ok(B.validateProfileInput({ label: 'x', sharing: 'instance' }).code === 'sharing_refused', 'sharing:instance is refused until the mediating proxy ships (D6)');
  ok(B.validateProfileInput({ label: 'x', allowedDomains: ['example.com'] }).code === 'fence_refused', 'a domain fence on a persistent profile is refused (§6.3)');
  ok(B.validateProfileInput({ label: 'x', proxy: 'not a url' }).code === 'bad_proxy', 'a malformed proxy is refused');
  const rec = withUse(B.newProfileRecord({ id: 'bp-00000001', ...v.value, dir: '/tmp/x', owner: { kind: 'session', id: KEY_A }, now: 5 }));
  // a record saved BEFORE the law with its password in the address (built directly, as stored then) — the public view masks it
  const legacy = B.newProfileRecord({ id: 'bp-0000000f', label: 'Legacy', proxy: 'http://user:secret@proxy.example:3128', dir: '/tmp/y', owner: { kind: 'session', id: KEY_A }, now: 5 });
  ok(B.publicProfileView(legacy).proxy === 'http://***@proxy.example:3128' && B.publicProfileView(legacy).proxyPasswordInProfile === true && B.publicProfileView(rec).proxy === 'http://proxy.example:3128', 'the public view masks the proxy\'s secret half (a record saved before the law: drawn without it, flagged for «Move the password to the vault»)');
  ok(B.mintProfileId('deadbeef') === 'bp-deadbeef' && gateOf(B.isProfileId('bp-deadbeef')) && !B.isProfileId('bp-xyz'), 'profile ids are minted bp-<8 hex>');
  ok(!B.profileDirName('bp-00000001').includes('Work'), 'the label never reaches a path (the dir name is the id)');
  const profiles = [rec, withUse({ id: 'bp-00000002', label: 'Team', owner: { kind: 'instance', id: null } }), withUse({ id: 'bp-00000003', label: 'team', owner: { kind: 'task', id: 'tg-1' } })];
  ok(B.findProfile(profiles, 'bp-00000002').id === 'bp-00000002' && B.findProfile(profiles, 'work').id === 'bp-00000001', 'a profile resolves by id or by label (case-insensitive)');
  ok(verdictOf(Array.isArray(B.findProfile(profiles, 'TEAM').ambiguous)), 'two profiles differing only in case are AMBIGUOUS by label');
  ok(gateOf(B.mayAttach(profiles[1], { browserKey: KEY_B }).ok) && verdictOf(B.mayAttach(withUse({ ...rec, legacy: true, owner: { kind: 'session', id: KEY_A } }), { browserKey: KEY_B }).ok), 'an instance-owned or legacy profile admits any conversation');
  ok(gateOf(B.mayAttach(rec, { browserKey: KEY_A }).ok) && gateOf(B.mayAttach(rec, { browserKey: KEY_A + '.3' }).ok) && B.mayAttach(rec, { browserKey: KEY_B }).code === 'not_owner', 'a session-owned profile admits its conversation (children included) and refuses another');
  ok(gateOf(B.mayAttach(profiles[2], { browserKey: KEY_B, taskIds: ['tg-1'] }).ok) && B.mayAttach(profiles[2], { browserKey: KEY_B, taskIds: [] }).code === 'not_owner', 'a task-owned profile admits the sessions bound to that Task Group');
  // "WHO CAN USE IT" IS A LIST (2026-09-27): a PIN NEVER AUTHORIZES — the admission takes no `pinned` / `by` (the user's
  // pick WRITES the list, keeper.setPin); the refusal names the BUTTON, never a command line
  ok(B.mayAttach(rec, { browserKey: KEY_B, pinned: true }).code === 'not_owner' && B.mayAttach(rec, { browserKey: KEY_B, by: 'user' }).code === 'not_owner' && B.mayAttach(profiles[2], { browserKey: KEY_B, pinned: true }).code === 'not_owner', 'the list (2026-09-27): a pin or a `by:\'user\'` is no admission input any more — a profile kept to ANOTHER conversation refuses a pinned conversation (the user\'s pick writes the list instead)');
  { const r = B.mayAttach(rec, { browserKey: KEY_B }); ok(r.code === 'not_owner' && gateOf(/kept to some of the user's conversations and Task Groups/.test(r.error)) && gateOf(/"Who can use it" in the Agent browser panel \(Change…\)/.test(r.error)) && gateOf(/"All agents"/.test(r.error)) && !/vibespace-browser/.test(r.error + (r.remedy || '')) && verdictOf(/Never create a second profile/.test(r.error)), 'owner ruling A (5): not_owner names the buttons ("Who can use it" → Change… in the Agent browser panel, or "All agents" — lane everyone-principal) and no command line', r.error); }
  ok(B.scopeOf(profiles[1]) === 'all' && B.scopeOf(rec) === 'only' && B.scopeOf(profiles[2]) === 'only' && B.scopeOf(withUse({ ...rec, legacy: true })) === 'all' && B.scopeOf(withUse(B.newProfileRecord({ id: 'bp-0000000f', label: 'x', dir: '/tmp/x' }))) === 'all' && B.SCOPES.join() === 'all,only', 'owner ruling A: scopeOf reads ONE field (owner): instance/legacy = all, a list (or a pre-list single session / task owner) = only — and a new record with no owner is ALL');
  ok(rec.owner.kind === 'only' && rec.owner.who.length === 1 && rec.owner.who[0].kind === 'session' && rec.owner.who[0].id === KEY_A, 'a create handed a pre-list single `session` owner stores the WRITE shape: a one-row list');
  // the lease: ONE per (profile, conversation)
  let leases = [];
  const a1 = B.decideAttach({ profile: profiles[1], leases, browserKey: KEY_A, sessionId: 'sess-1', now: 10 });
  ok(gateOf(a1.ok) && gateOf(a1.created) && a1.lease.input === 'agent' && a1.lease.sessionId === 'sess-1' && a1.others === 0, 'first attach creates the lease with input held by the agent');
  leases = [a1.lease];
  const a2 = B.decideAttach({ profile: profiles[1], leases, browserKey: KEY_A, sessionId: 'sess-2', now: 20 });
  ok(gateOf(a2.ok) && !a2.created && gateOf(a2.resumed) && a2.lease.sessionId === 'sess-2' && a2.lease.since === 10, 'a resume (same conversation, new webui session) RE-CARRIES the lease in place — never a second one');
  const a3 = B.decideAttach({ profile: profiles[1], leases, browserKey: KEY_B, sessionId: 'sess-3', now: 30 });
  ok(gateOf(a3.ok) && gateOf(a3.created) && a3.others === 1, 'another conversation on the same profile gets its OWN lease and counts the other');
  leases.push(a3.lease);
  ok(B.decideAttach({ profile: profiles[1], leases, browserKey: 'nope', sessionId: 's' }).code === 'bad-request', 'a lease needs a browser key');
  const d = B.decideDetach({ leases, profileId: 'bp-00000002', browserKey: KEY_A });
  ok(gateOf(d.ok) && d.remaining.length === 1 && d.others === 1 && d.lease.browserKey === KEY_A, 'detach removes exactly that conversation\'s lease');
  ok(B.decideDetach({ leases: d.remaining, profileId: 'bp-00000002', browserKey: KEY_A }).code === 'no_lease', 'detaching twice ⇒ no_lease');
  leases.push({ profileId: 'bp-00000002', browserKey: KEY_A + '.1', sessionId: null, since: 40, input: 'agent' });
  ok(B.leasesOf(leases, KEY_A).length === 1 && B.leasesOf(leases, KEY_A, { children: true }).length === 2, 'a parent\'s set includes its children only when asked (§3.7 child handles)');
  ok(gateOf(B.isChildKey(KEY_A + '.12')) && B.parentKeyOf(KEY_A + '.12') === KEY_A && !B.isChildKey(KEY_A), 'a child handle is bk-<parent>.<n>');
  // reconciliation: boot drops at once, runtime after a grace
  const r0 = B.reconcileLeases({ leases, liveKeys: new Set([KEY_B]), now: 100, graceMs: 0 });
  ok(r0.kept.length === 1 && r0.dropped.length === 2 && verdictOf(r0.dropped.every((x) => /no live session carries/.test(x.why))), 'at BOOT (grace 0) every lease nobody carries is dropped at once, incl. the child of an absent parent');
  const r1 = B.reconcileLeases({ leases, liveKeys: new Set([KEY_B]), now: 100, graceMs: 1000 });
  ok(r1.kept.length === 3 && r1.stamped.length === 2 && r1.dropped.length === 0, 'at RUNTIME the loss is stamped first (a session restart must not cost a cold browser)');
  const r2 = B.reconcileLeases({ leases: r1.kept, liveKeys: new Set([KEY_B]), now: 1200, graceMs: 1000 });
  ok(r2.kept.length === 1 && r2.dropped.length === 2, '…and dropped once the grace has passed');
  const r3 = B.reconcileLeases({ leases: r1.kept, liveKeys: new Set([KEY_A, KEY_B]), now: 500, graceMs: 1000 });
  ok(verdictOf(r3.kept.every((l) => !l.carrierLostAt)), 'a carrier that comes back un-stamps its lease');
  // the ceiling
  const running = [{ profileId: 'bp-00000001', label: 'Work', state: 'ready' }, { profileId: 'bp-00000002', label: 'Team', state: 'ready' }, { profileId: 'bp-00000009', state: 'stopped' }];
  const cap = B.ceilingVerdict(running, leases, { CONCURRENT_CAP: 2 });
  // MULTIVIEW D4 / B-325a (docs/design-browser-multiview.zh.md): the machine ceiling names ONLY the asking
  // conversation's own holders — every other one is a COUNT (another session's name / lease id never reaches it)
  ok(gateOf(cap) && cap.code === 'cap' && cap.scope === 'machine' && cap.holders.length === 0 && cap.others === 2 && gateOf(/browser ceiling reached \(2\/2 running on this machine/.test(cap.error)) && !/bp-0000000|Work|Team|bk-/.test(cap.error), 'at the ceiling (nobody asking) the refusal names NO holder — "2 are in other conversations or desktop apps"', cap && cap.error);
  const owner = leases.find((l) => l.profileId === 'bp-00000002');
  const capMine = B.ceilingVerdict(running, leases, { CONCURRENT_CAP: 2 }, { browserKey: owner.browserKey });
  ok(gateOf(capMine) && capMine.holders.length === 1 && capMine.holders[0].label === 'Team' && capMine.others === 1 && gateOf(/yours: Team; 1 is in other conversations/.test(capMine.error)) && !/Work|bp-00000001/.test(capMine.error) && !capMine.holders.some((h) => h.sessions.length), 'asked BY a holder: only ITS holder is named (label only, no lease ids), the rest a count', capMine && capMine.error);
  ok(B.ceilingVerdict(running, leases, { CONCURRENT_CAP: 3 }) === null, 'below the ceiling nothing is refused (stopped records do not count)');
  // idle / runaway / pid / adoption verdicts
  ok(gateOf(B.browserIdle({ profileId: 'bp-00000002', startedAt: 0, lastLeaseDroppedAt: 100 }, [], 700, 500).expired) && !B.browserIdle({ profileId: 'bp-00000002', startedAt: 0, lastLeaseDroppedAt: 100 }, leases, 700, 500).expired, 'a browser is idle only with NO lease, from its last drop');
  ok(!B.browserIdle({ profileId: 'bp-00000002', startedAt: 0 }, [], 10 ** 9, 0).expired, 'idleMs 0 = never');
  // the per-provider numbers + the resource verdict live in src/runaway-guard.js since 2026-09-25 (test-runaway-guard
  // owns the verdict); here: chromium's numbers are the browser floor, and browser-profiles carries no park any more
  const guard = RG.providerGuard('chromium', LIMITS);
  ok(guard.GUARD_MEM_BYTES > LIMITS.GUARD_MEM_BYTES && guard.GUARD_CPU_PCT > LIMITS.GUARD_CPU_PCT && guard.GUARD_SAMPLE_MS === LIMITS.GUARD_SAMPLE_MS, 'chromium\'s resource numbers are per-PROVIDER (higher floor), the cadence shared');
  ok(!('runawayVerdict' in B) && !('runawayParkVerdict' in B) && !('providerGuard' in B) && !('runawayParkedUntil' in B.normalizeRegistry({ runawayParkedUntil: { 'bp-00000001': 9e15 } })), 'browser-profiles carries NO verdict and NO park: an old file\'s park map is dropped on read');
  ok(B.pidVerdict({ alive: false }) === 'gone' && B.pidVerdict({ alive: true, sameStart: false }) === 'unproven' && B.pidVerdict({ alive: true, sameStart: true }) === 'ours', 'pid verdicts: gone / unproven / ours');
  ok(B.adoptVerdict({ state: 'ready', pid: 7 }, { verdict: 'ours', active: true }).state === 'ready' && B.adoptVerdict({ state: 'ready', pid: 7 }, { verdict: 'unproven', active: true }).state === 'stopped' && gateOf(/never signalled/.test(B.adoptVerdict({ state: 'ready', pid: 7 }, { verdict: 'unproven' }).lastError)) && B.adoptVerdict({ state: 'ready', pid: 7 }, { verdict: 'ours', active: false }).state === 'stopped' && B.adoptVerdict({ state: 'stopped' }, { verdict: 'ours', active: true }) === null, 'adoption: ready only for a proven pid whose namespace answers; unproven ⇒ ended and never signalled');
  // naive study 2 (2026-09-25): THE KEEPER IS THE ONLY LAUNCHER — an attached session reaches the keeper's browser over its
  // CDP url, never the profile DIRECTORY (measured on 0.38.1: a second session given the directory starts its own Chrome
  // there and dies on SingletonLock). This pin said `AGENT_BROWSER_PROFILE=/p/dir` — the shape that broke "bank".
  const env = B.attachedEnvFor({ browserKey: KEY_A, profileId: 'bp-00000002', profileDir: '/p/dir', cdpUrl: 'ws://127.0.0.1:9333/devtools/browser/k' });
  ok(gateOf(env.includes(`AGENT_BROWSER_SESSION=vs-${KEY_A}`)) && gateOf(env.includes('AGENT_BROWSER_NAMESPACE=vs-bp-00000002')) && gateOf(env.includes('AGENT_BROWSER_CDP=ws://127.0.0.1:9333/devtools/browser/k')) && !env.some((kv) => kv.startsWith('AGENT_BROWSER_PROFILE=')) && verdictOf(env.includes('AGENT_BROWSER_IDLE_TIMEOUT_MS=0')), 'an attached session browses in the profile\'s namespace with its OWN context (the tab is the unit), over the keeper browser\'s CDP url — NEVER its directory — and the CLI timeout off (the keeper owns the clock)');
  ok(B.attachedEnvFor({ browserKey: KEY_A, profileId: 'bp-00000002', profileDir: '/p/dir' }) === null && B.attachedEnvFor({ browserKey: KEY_A, profileId: 'bp-00000002', profileDir: '/p/dir', cdpUrl: 'ws://10.0.0.5:9333/x' }) === null, 'no loopback CDP url ⇒ null (the keeper refuses `browser_no_cdp` by name) — never a directory fallback');
  const reg = B.normalizeRegistry({ profiles: [rec, { id: 'junk' }], leases: [{ profileId: 'bp-00000002', browserKey: 'zzz' }, a1.lease], browsers: { x: 1 }, pins: null, extra: 1 });
  ok(reg.profiles.length === 1 && reg.leases.length === 1 && reg.version === 1 && !('extra' in reg) && gateOf(reg.pins) && typeof reg.pins === 'object', 'normalizeRegistry keeps only well-formed rows and drops unknown keys');
});

// ═══ ③ the REAL keeper over the fake binary ═══════════════════════════════
console.log('— ③ the keeper (§3.5): attach/detach, one browser per profile, ceiling, idle, runaway, adoption across a "death"');
let skew = 0;
const now = () => Date.now() + skew;
const settings = { 'browser.idleTimeoutMs': 60000 };
const lines = [];
const log = { log: (...a) => lines.push(a.join(' ')), warn: (...a) => lines.push('WARN ' + a.join(' ')), error: (...a) => lines.push('ERROR ' + a.join(' ')) };
const bcast = [], notices = [], tel = [];
let noticeReaches = 1; // what server.js's serverNotice answers: the clients it reached (0 = nobody connected)
const keeperEnv = () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB_STATE });
const mkKeeper = (live, extra = {}) => K.create({
  ...socketPlaces(), dataDir: DATA, homeDir: HOME, env: keeperEnv, broadcast: (m) => bcast.push(m),
  serverSetting: (k) => settings[k], serverNotice: (k, t, o) => { notices.push({ k, t, o }); return noticeReaches; },
  getTelemetry: () => ({ record: (e) => tel.push(e) }), liveKeys: () => live,
  limits: { ...LIMITS, CONCURRENT_CAP: 2 }, log, now, tickMs: 3600e3, install: false, ...extra,
});
const reg = (k) => k._reg();
const alive = (pid) => F.pidAlive(pid);
let kA, workId, teamId, thirdId;
await section('③', async () => {
  const live = new Set([KEY_A, KEY_B]);
  kA = mkKeeper(live);
  await kA._facts.probeVersion();
  ok(kA._facts.lastVersion() === '0.38.0', 'the keeper probed the fake binary\'s version (0.38.0 ≥ the 0.37.1 floor ⇒ shared profiles ON)');
  const work = kA.createProfile({ label: 'Work' }, { owner: { kind: 'session', id: KEY_A } });
  workId = work.id;
  ok(gateOf(B.isProfileId(work.id)) && work.owner.kind === 'only' && work.owner.who.length === 1 && work.owner.who[0].id === KEY_A && work.scope === 'only' && work.use.mode === 'only' && work.use.who[0].key === KEY_A && work.dir === path.join(HOME, '.agent-browser', 'vs-' + work.id), `createProfile mints ${work.id} kept to the conversation (a one-row list; the digest's use names its key), dir under ~/.agent-browser/`);
  ok((fs.statSync(work.dir).mode & 0o777) === 0o700, 'the profile directory is 0700');
  ok(((landedU5b(), fs).statSync(kA.storeFile).mode & 0o777) === 0o600 && JSON.parse((landedU5b(), fs).readFileSync(kA.storeFile, 'utf8')).profiles.length === 1, 'data/browser-profiles.json is written 0600 and carries the record');
  ok(bcast.length >= 1 && bcast[bcast.length - 1].type === 'browser-profiles-updated' && bcast[bcast.length - 1].profiles.length === 1, 'every commit broadcasts browser-profiles-updated with the digest (multi-client law)');
  const e = await threw(() => kA.createProfile({ label: 'work' }));
  ok(gateOf(e) && e.code === 'label_taken', 'a duplicate label is refused with the PURE validator\'s code');
  teamId = kA.createProfile({ label: 'Team' }, { owner: { kind: 'instance', id: null } }).id;
  thirdId = kA.createProfile({ label: 'Third' }, { owner: { kind: 'instance', id: null } }).id;

  // attach KEY_A → Work: reuse-or-spawn
  const at1 = await kA.attach({ profile: 'Work', browserKey: KEY_A, sessionId: 'sess-1' });
  ok(gateOf(at1.created) && at1.lease.browserKey === KEY_A && at1.lease.sessionId === 'sess-1' && at1.browser.state === 'ready', 'attach creates the lease and starts the profile\'s browser (state ready)');
  const l1 = launches();
  ok(l1.length === 1 && l1[0].ns === 'vs-' + workId && l1[0].profile === work.dir && l1[0].idle === '0', `the browser launched ONCE, under the profile\'s namespace, on the profile\'s dir, with the CLI timeout OFF (the keeper owns the idle clock)`);
  const recW = reg(kA).browsers[workId];
  ok(gateOf(Number.isInteger(recW.pid)) && gateOf(alive(recW.pid)) && recW.starttime != null && verdictOf(F.sameProcess(recW.pid, recW.starttime)), 'the record carries the daemon\'s pid AND starttime, and the process is alive');
  ok(gateOf(/^ws:\/\//.test(at1.cdpUrl)) && at1.pinTab === true, 'the wrapper answer carries the CDP url and pinTab (floor satisfied)');
  ok(gateOf(at1.env.includes(`AGENT_BROWSER_CDP=${recW.cdpUrl}`)) && !at1.env.some((kv) => kv.startsWith('AGENT_BROWSER_PROFILE=')) && verdictOf(at1.env.includes('AGENT_BROWSER_NAMESPACE=vs-' + workId)), 'the session\'s env names the keeper browser\'s CDP url + the profile\'s namespace — never the directory (naive study 2: a second Chrome on it dies on SingletonLock)');
  ok(kA.list().browsers[workId].cdpUrl === undefined, 'the LIST view never carries a CDP url');
  const at2 = await kA.attach({ profile: workId, browserKey: KEY_A, sessionId: 'sess-2' });
  ok(!at2.created && gateOf(at2.resumed) && reg(kA).leases.filter((l) => l.profileId === workId).length === 1 && launches().length === 1, 'a resume re-carries the ONE lease (one holder) and launches nothing new');
  const e2 = await threw(() => kA.attach({ profile: 'Work', browserKey: KEY_B, sessionId: 'sess-9' }));
  ok(gateOf(e2) && e2.code === 'not_owner' && gateOf(/All agents/.test(e2.message)) && !/vibespace-browser/.test(e2.message), 'another conversation\'s AGENT cannot attach to a profile the user kept to one conversation — refused with the button sentence');
  // THE PICK WRITES THE LIST (2026-09-27): the USER pins Work for KEY_B (Session properties) — KEY_B is ADDED to Work's list
  // (said on the answer) and joins the SAME browser (no second launch on the directory); then the leg puts everything back
  {
    const e2a = await threw(() => kA.setPin(KEY_B, workId, { by: 'agent' }));
    ok(gateOf(e2a) && e2a.code === 'not_owner', 'an AGENT\'s own pin on a profile kept to another conversation is refused not_owner (only the user\'s pick writes the list)');
    const pinB = kA.setPin(KEY_B, workId, { by: 'user' });
    ok(gateOf(pinB) && gateOf(pinB.added) && pinB.added.profileId === workId && B.whoMayUse(kA.profile(workId)).who.map((w) => w.id).join() === [KEY_A, KEY_B].join(), 'the user\'s pick ADDS KEY_B to Work\'s list (the answer says `added`) — the list, not the pin, lets it in');
    const L0 = launches().length;
    const j2 = await kA.attach({ profile: 'Work', browserKey: KEY_B, sessionId: 'sess-9', by: 'pin' });
    ok(gateOf(j2.created) && j2.others === 1 && launches().length === L0 && gateOf(j2.env.some((kv) => kv === `AGENT_BROWSER_CDP=${reg(kA).browsers[workId].cdpUrl}`)) && reg(kA).leases.find((l) => l.profileId === workId && l.browserKey === KEY_B).via === 'pin', 'owner ruling A (1): the conversation now on the list is admitted and JOINS the running browser — same CDP endpoint, no second launch; the lease says the pin made it');
    kA.detach({ profileId: workId, browserKey: KEY_B, by: 'user' }); kA.setPin(KEY_B, null);
    kA.updateProfile(workId, { use: { mode: 'only', who: [{ kind: 'session', key: KEY_A }] } }); // back to "only KEY_A" for the legs below
  }
  // two conversations on Team share ONE browser
  const t1 = await kA.attach({ profile: 'Team', browserKey: KEY_A, sessionId: 'sess-1' });
  const t2 = await kA.attach({ profile: 'Team', browserKey: KEY_B, sessionId: 'sess-3' });
  ok(t1.others === 0 && t2.others === 1 && launches().length === 2 && reg(kA).leases.filter((l) => l.profileId === teamId).length === 2, 'two conversations on one profile = two leases, ONE browser');
  ok(gateOf(t2.env.includes(`AGENT_BROWSER_SESSION=vs-${KEY_B}`)) && verdictOf(t2.env.includes('AGENT_BROWSER_NAMESPACE=vs-' + teamId)), 'each keeps its OWN context inside the shared daemon');
  const st = kA.statusFor(KEY_A);
  ok(st.leases.length === 2 && st.leases.find((l) => l.profileId === teamId).others === 1 && st.leases.find((l) => l.profileId === workId).others === 0, 'statusFor names each lease with how many OTHER sessions share it');
  // the ceiling (cap 2)
  const e3 = await threw(() => kA.attach({ profile: 'Third', browserKey: KEY_B, sessionId: 'sess-3' }));
  // MULTIVIEW D4 / B-325a: KEY_B holds Team (shared) — it hears "yours: Team" and a COUNT for Work (KEY_A's), never KEY_A
  ok(gateOf(e3) && e3.code === 'cap' && e3.holders.length === 1 && e3.holders[0].label === 'Team' && gateOf(/yours: Team; 1 is in other conversations/.test(e3.message)) && !/Work/.test(e3.message) && !new RegExp(KEY_A).test(e3.message), 'at the ceiling the third browser is refused, naming only the asker\'s own holder (another conversation\'s browser is a count)', e3 && e3.message);
  ok(!reg(kA).leases.some((l) => l.profileId === thirdId) && launches().length === 2, '…and no lease, no launch');
  ok(kA.list().cap.used === 2 && kA.list().cap.cap === 2, 'the digest reports used/cap');
  // detach
  const d1 = kA.detach({ profile: 'Team', browserKey: KEY_A });
  ok(d1.others === 1 && reg(kA).browsers[teamId].lastLeaseDroppedAt == null, 'detach with another holder left: the browser stays leased');
  const d2 = kA.detach({ profileId: teamId, browserKey: KEY_B });
  ok(d2.others === 0 && reg(kA).browsers[teamId].lastLeaseDroppedAt > 0, 'the LAST detach stamps the idle clock');
  const e4 = await threw(() => kA.detach({ browserKey: KEY_B }));
  ok(gateOf(e4) && e4.code === 'no_lease', 'detaching with no lease ⇒ no_lease');
  // idle stop
  const teamPid = reg(kA).browsers[teamId].pid;
  skew += 60001;
  await kA.tick();
  ok(verdictOf(await until(() => reg(kA).browsers[teamId].state === 'stopped')), 'past browser.idleTimeoutMs with no lease the keeper STOPS the browser');
  ok(gateOf(await until(() => !alive(teamPid))) && verdictOf(/idle timeout/.test(reg(kA).browsers[teamId].lastError)), 'the daemon is gone and the record says idle');
  ok(reg(kA).browsers[workId].state === 'ready' && verdictOf(alive(reg(kA).browsers[workId].pid)), 'the still-leased browser is untouched');
  // the resource REPORT (2026-09-25, the owner's ruling: a browser a person or an agent is using is never stopped by a
  // resource guard — it is reported). An over-threshold sample leaves the browser RUNNING, files a notice when a
  // crossing begins (r2: re-armed only after REPORT_REARM_SAMPLES clear samples, never inside the per-session floor,
  // re-sent under the same key when nobody received it), parks nothing; a start is never refused by a past sample.
  const origTree = F.treeUsage;
  const overSample = (pid) => ({ cpuTicks: 0, memBytes: 4 * 1024 ** 3, memMetric: 'pss', rssBytes: 9 * 1024 ** 3, pids: [pid] });
  const normalSample = (pid) => ({ cpuTicks: 0, memBytes: 300 * 1024 ** 2, memMetric: 'pss', rssBytes: 900 * 1024 ** 2, pids: [pid] });
  const resourceNotices = () => notices.filter((n) => n.k.startsWith('browser-resource:' + workId + ':'));
  const workPid = reg(kA).browsers[workId].pid;
  const sampleTick = async (fn) => { F.treeUsage = async (pid) => fn(pid); skew += LIMITS.GUARD_SAMPLE_MS + 1; try { await kA.tick(); } finally { F.treeUsage = origTree; } };
  await sampleTick(overSample);
  await sleep(300);
  ok(reg(kA).browsers[workId].state === 'ready' && gateOf(alive(workPid)) && !/runaway/.test(reg(kA).browsers[workId].lastError || ''), 'NO KILL: a 4 GB (PSS) sample over chromium\'s 3 GB number leaves the browser RUNNING, its daemon alive, no runaway on the record');
  const u = kA.usageOf(workId);
  ok(gateOf(u) && u.memBytes === 4 * 1024 ** 3 && u.memMetric === 'pss' && gateOf(/^memory \(PSS\) 4\.0 GB \(limit 3\.0 GB\)$/.test(u.over || '')) && u.since > 0 && u.rssBytes === 9 * 1024 ** 3, 'the live row carries memBytes + memMetric, the report sentence (`over`, the metric named) and since when (rssBytes kept, deprecated)', u);
  ok(resourceNotices().length === 1 && resourceNotices()[0].t === 'The agent browser of profile "Work" is using 4.0 GB (PSS) — Stop it from the Browser panel if that is not what you expect', 'ONE server notice names the profile, the reading with its metric, and the user\'s own lever', resourceNotices());
  ok(gateOf(tel.some((e) => e.name === 'browser-resource' && e.value === 4096)) && !tel.some((e) => e.name === 'browser-runaway'), 'telemetry browser-resource (value = MB) — the fleet still sees a hot browser');
  ok(!('runawayParkedUntil' in reg(kA)) && !('runawayParkedUntil' in JSON.parse((landedU5b(), fs).readFileSync(kA.storeFile, 'utf8'))), 'nothing is parked: no park map in memory or on disk');
  await sampleTick(overSample);
  ok(resourceNotices().length === 1, 'still over on the next sample ⇒ no second notice (a level, not a timer)');
  const st0 = await kA.start(workId);
  ok(gateOf(st0) && st0.state === 'ready', 'a start is never refused by a past sample (there is no park)');
  await sampleTick(normalSample);
  ok(kA.usageOf(workId).over === null && kA.usageOf(workId).since === null && resourceNotices().length === 1, 'a normal sample clears the report (over null) and files nothing');
  await sampleTick(overSample);
  ok(resourceNotices().length === 1, 'HYSTERESIS: over again after ONE normal sample is the same crossing — no second notice (the oscillation storm, closed)', resourceNotices().map((n) => n.k));
  for (let i = 0; i < LIMITS.REPORT_REARM_SAMPLES; i++) await sampleTick(normalSample);
  await sampleTick(overSample);
  ok(resourceNotices().length === 1, 'FLOOR: re-armed by three clear samples, a crossing inside the hour after the last notice still waits');
  skew += LIMITS.REPORT_NOTICE_FLOOR_MS;
  await sampleTick(overSample);
  ok(resourceNotices().length === 2 && resourceNotices()[1].k === 'browser-resource:' + workId + ':2', '…and past the floor it files a second notice under its own key (the server dedupes keys per boot)', resourceNotices().map((n) => n.k));
  // DELIVERY: a crossing while nobody is connected (serverNotice → 0) is re-sent, under the SAME key, on the next
  // sample still over — the server latches a key only on delivery; once somebody got it, nothing more
  for (let i = 0; i < LIMITS.REPORT_REARM_SAMPLES; i++) await sampleTick(normalSample);
  skew += LIMITS.REPORT_NOTICE_FLOOR_MS;
  noticeReaches = 0;
  const telBefore = tel.filter((e) => e.name === 'browser-resource').length;
  await sampleTick(overSample); await sampleTick(overSample);
  noticeReaches = 1;
  await sampleTick(overSample); await sampleTick(overSample);
  const k3 = 'browser-resource:' + workId + ':3';
  ok(JSON.stringify(resourceNotices().slice(2).map((n) => n.k)) === JSON.stringify([k3, k3, k3]), 'DELIVERY: undelivered twice (nobody connected) ⇒ the SAME key re-sent on each over sample, then delivered once, then silence', resourceNotices().map((n) => n.k));
  ok(tel.filter((e) => e.name === 'browser-resource').length === telBefore + 1, '…and the re-sends are the notice only — one telemetry event per crossing');
  await sampleTick((pid) => ({ cpuTicks: 0, memBytes: 12 * 1024 ** 3, memMetric: 'rss', rssBytes: 12 * 1024 ** 3, pids: [pid] }));
  await sampleTick(normalSample);
  ok(reg(kA).browsers[workId].state === 'ready' && gateOf(alive(workPid)) && lines.filter((l) => /memory is not judged for this session/.test(l)).length === 1, 'a summed-RSS-only sample (12 GB) is not judged on memory — said ONCE in the journal — and the browser runs on');
  const at3 = await kA.attach({ profile: 'Work', browserKey: KEY_A, sessionId: 'sess-2' });
  ok(!at3.created && at3.browser.state === 'ready' && at3.browser.pid === workPid && launches().length === 2, 'the lease and the browser survived every report; re-attaching reuses the SAME daemon (no relaunch)');
  await kA.attach({ profile: 'Team', browserKey: KEY_B, sessionId: 'sess-3' });
  ok(launches().length === 3 && reg(kA).browsers[teamId].state === 'ready', 'Team is back up for KEY_B');
  ok(verdictOf(lines.some((l) => /dropped the lease|attached to/.test(l))), 'the keeper journals in words');
});

// "SIGKILL": keeper A is dropped without shutdown; keeper B boots on the same store
// NEGATIVE CONTROL (2026-09-25): a copy of the keeper that STOPS the browser on `over` (the pre-ruling policy) must
// FAIL the no-kill assertion above — else that assertion proves nothing about the report-only branch
console.log('— ③a control: a keeper copy that stops on `over` fails the NO KILL assertion');
const MUT = mutantCopies('browser-pin', REPO);
await section('③a', async () => {
  const src = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const needle = '        if (lvl.fire) {';
  ok(src.split(needle).length === 2, 'CONTROL setup: the report branch is found exactly once in the shipped keeper');
  const KM = MUT.load('src/server/browser-keeper.js', editAnchor(src, needle, needle + " stop(rec.profileId, { why: 'resource' }).catch(() => { });", "src/server/browser-keeper.js"), 'stops-on-over');
  const DATA_C = path.join(ROOT, 'data-ctl'); fs.mkdirSync(DATA_C, { recursive: true });
  const kc = KM.create({ dataDir: DATA_C, homeDir: HOME, env: keeperEnv, broadcast: () => { }, serverSetting: (k) => settings[k], serverNotice: () => { }, getTelemetry: () => null, liveKeys: () => new Set([KEY_A]), limits: { ...LIMITS, CONCURRENT_CAP: 6 }, log: { log() { }, warn() { }, error() { } }, now, tickMs: 3600e3, install: false });
  await kc._facts.probeVersion();
  const pc = kc.createProfile({ label: 'Ctl' }, { owner: { kind: 'session', id: KEY_A } });
  await kc.attach({ profile: 'Ctl', browserKey: KEY_A, sessionId: 'sess-ctl' });
  const cpid = kc._reg().browsers[pc.id].pid;
  const origT = F.treeUsage;
  F.treeUsage = async (pid) => ({ cpuTicks: 0, memBytes: 4 * 1024 ** 3, memMetric: 'pss', rssBytes: 9 * 1024 ** 3, pids: [pid] });
  skew += LIMITS.GUARD_SAMPLE_MS + 1;
  try { await kc.tick(); } finally { F.treeUsage = origT; }
  await until(() => kc._reg().browsers[pc.id].state !== 'ready', 4000);
  const noKillHolds = kc._reg().browsers[pc.id].state === 'ready' && alive(cpid);
  ok(!noKillHolds, 'CONTROL: the stop-on-over copy ends the browser — the NO KILL assertion is RED against it (it judges the branch, not luck)');
  try { await kc.stop(pc.id); } catch { /* already stopped */ }
  kc.shutdown();
  for (const r of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 1, label: '③a ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
});

console.log('— ③b adoption across a keeper death (§3.5 boot order: drop → judge → tick)');
await section('③b', async () => {
  const before = JSON.parse(fs.readFileSync(path.join(DATA, K.STORE_FILE), 'utf8'));
  ok(before.leases.length === 2 && Object.values(before.browsers).filter((b) => b.state === 'ready').length === 2, 'on disk: two leases (KEY_A on Work, KEY_B on Team), two ready browsers');
  const workPid = before.browsers[workId].pid, teamPid = before.browsers[teamId].pid;
  ok(gateOf(alive(workPid)) && verdictOf(alive(teamPid)), 'both daemons are alive with nobody keeping them (the keeper is "dead")');
  lines.length = 0;
  kA.detachGrants();   // the «SIGKILL»: a dead process answers nothing — here keeper A shares the process, so its grant hook goes (the moved2 cure 2: a removal's grant row goes at the landing, after keeper B's commit)
  const kB = mkKeeper(new Set([KEY_A])); // KEY_B did not survive the "restart"
  const r = await kB.boot();
  ok(r.droppedLeases === 1 && r.browsers === 2, `boot: ${r.droppedLeases} orphaned lease dropped, ${r.browsers} browsers adopted`);
  ok(reg(kB).leases.length === 1 && reg(kB).leases[0].browserKey === KEY_A, 'the lease nobody carries is gone; the carried one stays');
  const iDrop = lines.findIndex((l) => l.includes(`dropped the lease of ${KEY_B}`)), iAdopt = lines.findIndex((l) => l.includes('adopted'));
  ok(iDrop >= 0 && iAdopt > iDrop, 'the orphan is dropped BEFORE any browser is kept alive (log order)');
  ok(reg(kB).browsers[workId].state === 'ready' && reg(kB).browsers[workId].adoptedAt > 0 && reg(kB).browsers[workId].pid === workPid, 'the leased browser is ADOPTED by pid+starttime (same pid, ready, adoptedAt)');
  ok(reg(kB).browsers[teamId].state === 'ready' && reg(kB).browsers[teamId].lastLeaseDroppedAt > 0, 'the orphaned profile\'s browser is adopted too, on the ordinary idle clock');
  ok(kB.statusFor(KEY_A).leases.length === 1 && kB.statusFor(KEY_A).leases[0].browser.state === 'ready', 'the surviving conversation still holds its tab after the restart');
  skew += 60001;
  await kB.tick();
  ok(gateOf(await until(() => reg(kB).browsers[teamId].state === 'stopped')) && verdictOf(await until(() => !alive(teamPid))), 'the orphaned browser idles out; the leased one is kept');
  ok(reg(kB).browsers[workId].state === 'ready' && verdictOf(alive(workPid)), 'Work is still up for KEY_A');
  // the tick notices a daemon that died behind our back
  endKnown({ pid: workPid, starttime: before.browsers[workId].starttime }, 'the browser of Work');
  await until(() => !alive(workPid));
  await kB.tick();
  ok(reg(kB).browsers[workId].state === 'stopped' && verdictOf(/daemon exited/.test(reg(kB).browsers[workId].lastError)), 'a daemon that exits behind the keeper is recorded stopped by the tick');
  // stop() proper: the CLI's own close first, then a verified signal
  const at = await kB.attach({ profile: 'Work', browserKey: KEY_A, sessionId: 'sess-2' });
  const pid = reg(kB).browsers[workId].pid;
  const st = await kB.stop(workId);
  ok(st.state === 'stopped' && st.stoppedBy === 'user' && !st.lastError && gateOf(closes().some((c) => c.ns === 'vs-' + workId)) && verdictOf(await until(() => !alive(pid))), 'stop = the CLI\'s own close --all under that namespace, clean, daemon gone');
  ok(reg(kB).leases.length === 1, 'a stop keeps the lease (the browser restarts on the next attach)');
  const e = await threw(() => kB.removeProfile(workId));
  ok(gateOf(e) && e.code === 'leased', 'a leased profile cannot be removed');
  kB.detach({ profileId: workId, browserKey: KEY_A });
  const rm = kB.removeProfile(workId);
  ok(rm.removed === workId && gateOf(fs.existsSync(rm.dir)) && !reg(kB).profiles.some((p) => p.id === workId), 'removal drops the record and KEEPS the directory (deletion is a human act, D8)');
  // pins through the keeper
  const pin = kB.setPin(KEY_A, teamId, { origin: 'chosen' });
  ok(pin.profileId === teamId && pin.origin === 'chosen' && kB.pinFor(KEY_A).label === 'Team', 'setPin/pinFor record the conversation\'s pin with its origin');
  const pc = kB.pinForCreate({ priorKey: KEY_A, resume: true });
  ok(pc.profileId === teamId && pc.origin === 'conversation' && pc.dir === reg(kB).profiles.find((p) => p.id === teamId).dir, 'pinForCreate resolves a resume to the conversation\'s pin + dir');
  ok(kB.pinForCreate({ explicit: 'Third' }).profileId === thirdId && kB.pinForCreate({ explicit: 'Third' }).origin === 'chosen', 'an explicit label resolves through the registry');
  settings['browser.defaultProfile'] = 'Third';
  ok(kB.pinForCreate({}).profileId === thirdId && kB.pinForCreate({}).origin === 'instance', 'the instance default (setting) is the fourth rung');
  delete settings['browser.defaultProfile'];
  ok(kB.pinForCreate({}).profileId === '' && kB.pinForCreate({}).origin === 'harness', 'nothing ⇒ ephemeral');
  kB.setPin(KEY_B, thirdId, { origin: 'chosen' });
  // lane S2 (naive study 2, T7): a PINNED profile is never removed out from under a conversation — refused `pinned`
  // with the count; with `unpin` every pin that named it is cleared and MARKED (the browser fact says so)
  let pinnedRefusal = null; try { kB.removeProfile(thirdId); } catch (e) { pinnedRefusal = e; }
  ok(gateOf(pinnedRefusal) && pinnedRefusal.code === 'pinned' && pinnedRefusal.pinnedCount === 1 && verdictOf(reg(kB).profiles.some((p) => p.id === thirdId)), 'removing a PINNED profile is refused `pinned` (lane S2) — the record stays');
  kB.removeProfile(thirdId, { unpin: true });
  ok(!kB.pinFor(KEY_B) && kB.pinForCreate({ priorKey: KEY_B, resume: true }).origin === 'harness' && gateOf(reg(kB).pins[KEY_B]) && gateOf(reg(kB).pins[KEY_B].cleared) && reg(kB).pins[KEY_B].cleared.label === 'Third', 'removing it WITH unpin drops the pins that named it, each keeping the cleared mark the browser fact reads');
  ok(kB.setPin(KEY_A, null) === null && !reg(kB).pins[KEY_A], 'setPin(null) unpins');
  kB.shutdown();
});

// unproven / gone pids on a THIRD store: never signalled
console.log('— ③c an unproven pid is never signalled; a gone pid is recorded ended');
await section('③c', async () => {
  const DATA3 = path.join(ROOT, 'data3'); fs.mkdirSync(DATA3, { recursive: true });
  const stranger = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); stranger.unref(); own.add(stranger);
  await until(() => F.procStart(stranger.pid) != null);
  const goneChild = spawnSync('sleep', ['0']); // a pid that has exited
  const gonePid = goneChild.pid;
  const dirU = path.join(HOME, '.agent-browser', 'vs-bp-000000ee'), dirG = path.join(HOME, '.agent-browser', 'vs-bp-000000ff');
  fs.mkdirSync(dirU, { recursive: true }); fs.mkdirSync(dirG, { recursive: true });
  fs.writeFileSync(path.join(DATA3, K.STORE_FILE), JSON.stringify({
    version: 1,
    profiles: [B.newProfileRecord({ id: 'bp-000000ee', label: 'Unproven', dir: dirU, now: 1 }), B.newProfileRecord({ id: 'bp-000000ff', label: 'Gone', dir: dirG, now: 1 })],
    leases: [{ profileId: 'bp-000000ee', browserKey: KEY_C, sessionId: 's', since: 1, input: 'agent' }],
    browsers: {
      'bp-000000ee': { profileId: 'bp-000000ee', ns: 'vs-bp-000000ee', pid: stranger.pid, starttime: (F.procStart(stranger.pid) || 0) + 7, state: 'ready', startedAt: 1 },
      'bp-000000ff': { profileId: 'bp-000000ff', ns: 'vs-bp-000000ff', pid: gonePid, starttime: 123, state: 'ready', startedAt: 1 },
    }, pins: {}, runawayParkedUntil: {},
  }));
  const kC = mkKeeper(new Set([KEY_C]), { dataDir: DATA3 });
  const r = await kC.boot();
  ok(r.browsers === 0, 'neither record is adopted');
  const u = reg(kC).browsers['bp-000000ee'], g = reg(kC).browsers['bp-000000ff'];
  ok(u.state === 'stopped' && gateOf(/not provably the recorded daemon/.test(u.lastError)) && verdictOf(alive(stranger.pid)), 'a live pid whose starttime differs is recorded ended and the process is LEFT ALONE (still alive)');
  ok(g.state === 'stopped' && verdictOf(/exited while VibeSpace was down/.test(g.lastError)), 'a pid that is gone is recorded ended with the reason');
  ok(reg(kC).leases.length === 1, 'the carried lease survives — the next attach relaunches');
  const st = await kC.stop('bp-000000ee');
  ok(st.state === 'stopped' && verdictOf(alive(stranger.pid)), 'stop() on an ended record signals nothing');
  endOwn(stranger, 'the stranger');
  kC.shutdown();
});

// ═══ ④ migration step 2 ══════════════════════════════════════════════════
console.log('— ④ migration step 2 (§8): the shared profile becomes "Shared (legacy)", idempotent, attachable by anyone');
await section('④', async () => {
  const ROOT2 = path.join(ROOT, 'inst2'); const HOME2 = path.join(ROOT2, 'home');
  fs.mkdirSync(path.join(ROOT2, 'data'), { recursive: true });
  fs.mkdirSync(path.join(HOME2, '.claude', 'projects'), { recursive: true });
  fs.mkdirSync(path.join(HOME2, '.agent-browser', 'legacy-shared'), { recursive: true });
  fs.writeFileSync(path.join(HOME2, '.agent-browser', 'config.json'), JSON.stringify({ profile: 'legacy-shared', headed: true }));
  const { create } = require('../src/server/migrations.js');
  const m = create({ rootDir: ROOT2, homeDir: HOME2, serverNotice: () => { } });
  ok(verdictOf(m.MIGRATIONS.some((x) => x.id === '2026-09-adopt-legacy-browser-profile')), 'the migration is registered under a dated id');
  const res = m.runLocalMigrations();
  ok(res.find((x) => x.id === '2026-09-adopt-legacy-browser-profile')?.status === 'ran', 'it ran');
  const st = JSON.parse(fs.readFileSync(path.join(ROOT2, 'data', K.STORE_FILE), 'utf8'));
  const legacy = st.profiles.find((p) => p.legacy);
  ok(gateOf(legacy) && legacy.label === 'Shared (legacy)' && legacy.sharing === 'instance' && legacy.dir === path.join(HOME2, '.agent-browser', 'legacy-shared') && legacy.owner.kind === 'instance', 'the config\'s profile dir is the "Shared (legacy)" record — sharing instance, marked legacy, the directory untouched');
  ok(verdictOf(fs.readFileSync(path.join(HOME2, '.agent-browser', 'config.json'), 'utf8').includes('"headed":true')), 'the user\'s config file is read, never written (§8 step 4)');
  const res2 = m.runLocalMigrations();
  ok(res2.find((x) => x.id === '2026-09-adopt-legacy-browser-profile')?.status === 'already' && JSON.parse(fs.readFileSync(path.join(ROOT2, 'data', K.STORE_FILE), 'utf8')).profiles.length === 1, 'idempotent: the ledger skips it and the registry still holds ONE record');
  const k2 = mkKeeper(new Set([KEY_C]), { dataDir: path.join(ROOT2, 'data'), homeDir: HOME2 });
  ok(k2.adoptDirectory({ label: 'Shared (legacy)', dir: legacy.dir, legacy: true }).created === false, 'adoptDirectory is idempotent on the directory too');
  const at = await k2.attach({ profile: 'Shared (legacy)', browserKey: KEY_C, sessionId: 'sess-c' });
  ok(gateOf(at.created) && gateOf(at.env.some((kv) => kv.startsWith('AGENT_BROWSER_CDP=ws://'))) && !at.env.some((kv) => kv.startsWith('AGENT_BROWSER_PROFILE=')), 'a conversation that asks for the legacy profile gets its OWN tab in it (a pinned tab over its browser\'s CDP url instead of a stolen one — never a second Chrome on its directory)');
  await k2.stop(legacy.id);
  k2.shutdown();
  // a machine with no shared profile adopts nothing
  const ROOT3 = path.join(ROOT, 'inst3'); const HOME3 = path.join(ROOT3, 'home');
  fs.mkdirSync(path.join(ROOT3, 'data'), { recursive: true }); fs.mkdirSync(path.join(HOME3, '.claude', 'projects'), { recursive: true });
  create({ rootDir: ROOT3, homeDir: HOME3, serverNotice: () => { } }).runLocalMigrations();
  ok(!fs.existsSync(path.join(ROOT3, 'data', K.STORE_FILE)), 'NEGATIVE CONTROL: no shared profile on the machine ⇒ no registry is minted');
});

// ═══ ⑤ the routes + the shipped CLI ═══════════════════════════════════════
console.log('— ⑤ the routes (in-process express) and the shipped vibespace-browser CLI (§5.1)');
await section('⑤', async () => {
  const express = require('express');
  const R = require('../src/routes/browser.js');
  const kR = mkKeeper(new Set([KEY_A, KEY_B]));
  // NO explicit probe here: the attach path must probe the floor itself (the
  // keeper's facts instance is the only one that answers for `pinTab`).
  ok(kR._facts.lastVersion() === undefined, 'a fresh keeper has never probed the installed version');
  const TOKEN_A = 'vsst_' + 'a'.repeat(24), TOKEN_N = 'vsst_' + 'n'.repeat(24);
  const active = new Map([
    ['sess-1', { agentToken: TOKEN_A, _browserKey: KEY_A }],
    ['sess-nokey', { agentToken: TOKEN_N, _browserKey: null }],
  ]);
  const app = express(); app.use(express.json());
  R.setup({ keeper: kR, activeSessions: active, browserEnv: () => null });
  app.use(R.router);
  srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const API = `http://127.0.0.1:${srv.address().port}`;
  const j = async (method, p, body, headers = {}) => {
    const res = await fetch(API + p, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body !== undefined ? JSON.stringify(body) : undefined });
    let json = null; try { json = await res.json(); } catch { }
    return { status: res.status, json };
  };
  const bearer = (t) => ({ Authorization: 'Bearer ' + t });
  let r = await j('GET', '/api/browser/profiles');
  ok(r.status === 200 && gateOf(Array.isArray(r.json.profiles)) && gateOf(r.json.cap) && 'floor' in r.json && r.json.floor === null, 'GET /api/browser/profiles: the digest (profiles/leases/browsers/cap/floor — the floor is null, not a guess, until something probed it)');
  r = await j('GET', '/api/browser/profiles?host=other-box');
  ok(r.status === 400 && r.json.code === 'unsupported-host' && verdictOf(/other-box/.test(r.json.error)), 'a non-local host is refused BY NAME');
  r = await j('POST', '/api/browser/profiles', { label: 'Squad' });
  ok(r.status === 200 && r.json.profile.owner.kind === 'instance', 'POST creates an instance-owned profile');
  const teamId2 = r.json.profile.id;
  r = await j('POST', '/api/browser/profiles', { label: 'squad' });
  ok(r.status === 409 && r.json.code === 'label_taken' && verdictOf(r.json.error), 'every failure answers {error, code} with a status by code');
  r = await j('POST', '/api/browser/attach', { sessionId: 'sess-1', profile: 'Squad' });
  ok(r.status === 200 && r.json.lease.browserKey === KEY_A && !('cdpUrl' in r.json) && verdictOf(r.json.env.some((kv) => kv.startsWith('AGENT_BROWSER_NAMESPACE=vs-' + teamId2))), 'POST /attach: a live session\'s conversation leases the profile — the UI answer carries NO cdp url') || console.error('    ' + JSON.stringify({ status: r.status, json: r.json, mem: Object.values(reg(kR).browsers).map((b) => [b.profileId, b.state, b.pid, b.closed || null]), file: (() => { try { return Object.values(JSON.parse(fs.readFileSync(path.join(DATA, K.STORE_FILE), 'utf8')).browsers || {}).map((b) => [b.profileId, b.state, b.pid]); } catch (e) { return String(e.message); } })() }).slice(0, 2500));
  ok(r.json.pinTab === true && kR._facts.lastVersion() === '0.38.0', 'the attach path probed the floor ITSELF, so pinTab is answered on the first attach (the wrapper form then passes --pin-tab)');
  r = await j('POST', '/api/browser/attach', { sessionId: 'sess-nokey', profile: 'Squad' });
  // B-f7ab: a keyless live session now gets its key on first use (routes → ctx.ensureBrowserKey, test-browser-share-model ③);
  // this router is wired WITHOUT the engine, so the refusal is the named `unavailable` one — never the old dead end
  ok(r.status === 409 && r.json.code === 'no_browser_key' && r.json.why === 'unavailable' && gateOf(r.json.error) && gateOf(r.json.remedy) && !/predates/.test(r.json.error), 'a session with no browser key and no late-key engine is refused BY NAME (no_browser_key · unavailable), not silently');
  r = await j('POST', '/api/browser/attach', { sessionId: 'sess-none', profile: 'Squad' });
  ok(r.status === 404 && r.json.code === 'not-found', 'an unknown session ⇒ 404');
  r = await j('GET', '/api/browser/session/sess-1');
  ok(r.status === 200 && r.json.leases.length === 1 && r.json.leases[0].label === 'Squad', 'GET /session/:id answers that session\'s leases');
  r = await j('POST', '/api/browser/pin', { sessionId: 'sess-1', profile: 'Squad' });
  ok(r.status === 200 && r.json.pin.origin === 'chosen' && gateOf(/applies/.test(r.json.appliesFrom)) && active.get('sess-1')._browserProfileId === teamId2 && active.get('sess-1')._browserPinOrigin === 'chosen', 'POST /pin records the conversation\'s pin, stamps the live session and says when it applies');
  r = await j('POST', '/api/browser/pin', { sessionId: 'sess-1', profile: null });
  ok(r.status === 200 && r.json.pin === null && active.get('sess-1')._browserProfileId === null, 'profile:null unpins');
  r = await j('DELETE', '/api/browser/profiles/' + teamId2);
  ok(r.status === 409 && r.json.code === 'leased', 'DELETE refuses a leased profile');
  r = await j('DELETE', '/api/browser/profiles/not-an-id');
  ok(r.status === 400, 'a malformed id is refused');
  // agent routes
  r = await j('GET', '/api/agent/browser/status');
  ok(r.status === 401 && r.json.code === 'unauthorized', 'the agent routes need a session token');
  r = await j('GET', '/api/agent/browser/status', undefined, bearer('vsst_' + 'z'.repeat(24)));
  ok(r.status === 401, 'an unknown token is refused');
  r = await j('GET', '/api/agent/browser/status', undefined, bearer(TOKEN_A));
  ok(r.status === 200 && r.json.sessionId === 'sess-1' && r.json.leases.length === 1, 'GET /api/agent/browser/status resolves the token to its session');
  r = await j('POST', '/api/agent/browser/use', { profile: 'Squad' }, bearer(TOKEN_A));
  ok(r.status === 200 && !('cdpUrl' in r.json), 'POST /use (plain) never returns a CDP url (§5.1)');
  r = await j('POST', '/api/agent/browser/use', { profile: 'Squad', wrapper: true }, bearer(TOKEN_A));
  ok(r.status === 200 && verdictOf(/^ws:\/\//.test(r.json.cdpUrl)), '…only the WRAPPER form asks for it explicitly');
  r = await j('POST', '/api/agent/browser/new', { label: 'Mine' }, bearer(TOKEN_A));
  ok(r.status === 200 && !('owner' in r.json.profile) && !('createdBy' in r.json.profile) && r.json.profile.scope === 'all' && gateOf(r.json.profile.use) && r.json.profile.use.mode === 'all' && kR.profile(r.json.profile.id).owner.kind === 'instance' && kR.profile(r.json.profile.id).createdBy === KEY_A, 'owner ruling A: POST /new creates a profile EVERY conversation of the user\'s can use (created by THIS one); the answer is the agent\'s view (identity r3: no owner / createdBy on the wire)');
  r = await j('GET', '/api/agent/browser/profiles', undefined, bearer(TOKEN_A));
  ok(r.status === 200 && r.json.me.leases.length === 1 && gateOf(r.json.profiles.some((p) => p.label === 'Mine')) && verdictOf(r.json.profiles.some((p) => p.label === 'Squad')), 'GET /api/agent/browser/profiles = the digest + my status');

  // the shipped CLI
  const CLI = path.join(REPO, 'data/bin/vibespace-browser');
  const cliEnv = { TMPDIR: cliTmpOf(ROOT), PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB_STATE, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: TOKEN_A };
  // ASYNC on purpose: the router the CLI calls lives in THIS process, and a
  // spawnSync would block the event loop that has to answer it (measured: a
  // plain http.get from the child hangs until the timeout under spawnSync).
  const cli = (args, env = cliEnv) => new Promise((resolve) => execFile(process.execPath, [CLI, ...args], { env, encoding: 'utf8', timeout: 30000 }, (err, stdout, stderr) => resolve({
    status: err ? (typeof err.code === 'number' ? err.code : null) : 0, signal: (err && err.signal) || null, stdout: String(stdout || ''), stderr: String(stderr || ''),
  })));
  let c = await cli(['profiles'], { PATH: PATH_ENV, HOME });
  ok(c.status === 2 && verdictOf(/not inside a VibeSpace session/.test(c.stderr)), 'no token ⇒ exit 2 with the reason');
  c = await cli(['profiles']);
  ok(c.status === 0 && gateOf(/^\* Squad/m.test(c.stdout)) && gateOf(/^  Mine/m.test(c.stdout)) && verdictOf(/\d\/2 browsers running/.test(c.stdout)), '`profiles` lists every profile, marks mine with *, and says how many browsers run');
  c = await cli(['use', 'Squad', '--print']);
  ok(c.status === 1 && gateOf(/\[not_offered\]/.test(c.stderr)) && !/export /.test(c.stdout), '`use --print` is not offered (takeover C2): nothing to export');
  c = await cli(['use', 'Squad']);
  ok(c.status === 0 && !/export /.test(c.stdout) && verdictOf(/profile: Squad \(bp-/.test(c.stdout)), '`use` attaches and names the profile it acted on (§3.8 layer ①) — no env, no subshell');
  ok(!/ws:\/\/|devtools|cdpUrl/i.test(c.stdout + c.stderr), '…and NEVER a CDP url (§5.1)');
  c = await cli(['use', 'nope']);
  ok(c.status === 1 && verdictOf(/\[not-found\]/.test(c.stderr)), 'an unknown profile ⇒ exit 1 with the server\'s code');
  c = await cli(['status']);
  ok(c.status === 0 && gateOf(/Squad \(bp-/.test(c.stdout)) && verdictOf(/pin: none/.test(c.stdout)), '`status` shows my lease and my pin');
  // B-f7ab verify r1: a NON-page verb's refusal prints the way out too (`status` on a session that could not get its
  // browser key — this router has no late-key engine ⇒ no_browser_key · unavailable — says what happened AND what to do)
  c = await cli(['status'], { ...cliEnv, VIBESPACE_SESSION_TOKEN: TOKEN_N });
  ok(c.status === 1 && gateOf(/\[no_browser_key\]/.test(c.stderr)) && gateOf(/^  remedy: /m.test(c.stderr)) && !/predates/.test(c.stderr), '`status` on a session with no browser key: exit 1, the named refusal AND its remedy line (a non-page verb says the way out too)');
  c = await cli(['pin', 'Squad']);
  ok(c.status === 0 && verdictOf(/pinned this conversation to Squad/.test(c.stdout)), '`pin <profile>` pins the conversation');
  c = await cli(['status']);
  ok(verdictOf(/pin: Squad \(bp-.*origin: chosen/.test(c.stdout)), '…which `status` now reports with its origin');
  c = await cli(['pin', '--none']);
  ok(c.status === 0 && verdictOf(/unpinned/.test(c.stdout)), '`pin --none` unpins');
  c = await cli(['watch']);
  ok(c.status === 0 && gateOf(/browser_paused/.test(c.stdout)) && gateOf(/Take over/.test(c.stdout)) && !/not available yet/.test(c.stdout), '`watch` explains the user\'s live view, Take over and the typed browser_paused refusal (P3 — never "not available yet")');
  // LANE H VERIFY r2 L6: `close --all` under an ATTACHMENT closes MY session only — never the namespace. The binary's own
  // `close --all` closes every session of the namespace, and for a profile that is the keeper's daemon + the one Chrome
  // every lease shares (measured on 0.38.1: {closed:2, sessions:[s1,s2]}, the profile daemon dead). The CLI maps it to
  // its session's `close` (then drops its lease) — with another session attached AND alone.
  await kR.attach({ profile: 'Squad', browserKey: KEY_B, sessionId: 'sess-b' });
  const daemonPid = reg(kR).browsers[teamId2].pid;
  c = await cli(['--', 'close', '--all']);
  let last = closes()[closes().length - 1];
  ok(c.status === 0 && gateOf(last) && last.all === false && last.ns === 'vs-' + teamId2 && last.session === 'vs-' + KEY_A && last.pinTab === true && gateOf(/\[close_all_scoped\]/.test(c.stderr)) && verdictOf(/1 other session/.test(c.stderr)), 'r2 L6: with another session attached, `-- close --all` runs MY session\'s close (the profile\'s namespace, my session, `--pin-tab`) — never the namespace-wide one — and says so', JSON.stringify({ last, se: c.stderr.slice(0, 300) }));
  ok(gateOf(alive(daemonPid)) && reg(kR).browsers[teamId2].state === 'ready' && gateOf(reg(kR).leases.some((l) => l.browserKey === KEY_B && l.profileId === teamId2)) && !reg(kR).leases.some((l) => l.browserKey === KEY_A && l.profileId === teamId2) && verdictOf(/lease dropped/.test(c.stderr)), 'r2 L6: …the keeper\'s daemon still runs, the record is ready, the OTHER lease stands and only MY lease was dropped');
  kR.detach({ profileId: teamId2, browserKey: KEY_B });
  c = await cli(['use', 'Squad']);
  const closeAllAlone = async (cliPath) => { const c1 = await new Promise((resolve) => execFile(process.execPath, [cliPath, '--', 'close', '--all'], { env: cliEnv, encoding: 'utf8', timeout: 30000 }, (err, stdout, stderr) => resolve({ status: err ? (typeof err.code === 'number' ? err.code : null) : 0, stdout: String(stdout || ''), stderr: String(stderr || '') }))); return { c1, last: closes()[closes().length - 1], daemonAlive: alive(reg(kR).browsers[teamId2].pid), state: reg(kR).browsers[teamId2].state, leaseLeft: reg(kR).leases.some((l) => l.browserKey === KEY_A && l.profileId === teamId2) }; };
  const alone = await closeAllAlone(CLI);
  ok(c.status === 0 && alone.c1.status === 0 && alone.last.all === false && alone.last.session === 'vs-' + KEY_A && gateOf(alone.daemonAlive) && alone.state === 'ready' && !alone.leaseLeft && verdictOf(/\[close_all_scoped\]/.test(alone.c1.stderr)), 'r2 L6: the SINGLE holder\'s `-- close --all` leaves the keeper\'s daemon pid alive and the record ready (its session\'s close, then its lease dropped)', JSON.stringify({ last: alone.last, daemonAlive: alone.daemonAlive, state: alone.state }));
  // CONTROL (scripts/mutant-copy.mjs): the pre-fix CLI passes `--all` through — the namespace-wide close kills the profile's daemon
  {
    const M6 = mutantCopies('browser-pin-l6', REPO);
    const csrc = fs.readFileSync(CLI, 'utf8');
    const cmut = csrc.replace("  const argv = closeAllScoped ? framed.argv.filter((x) => x !== '--all') : [...framed.argv];", '  const argv = [...framed.argv];'); // the hand-over line since the 2.369.182 integration (lane L's in-frame argv)
    if (cmut !== csrc) {
      const cliCopy = M6.write('data/bin/vibespace-browser', cmut, 'close-all-namespace');
      c = await cli(['use', 'Squad']);
      const ctl = await closeAllAlone(cliCopy);
      ok(c.status === 0 && ctl.last.all === true && !ctl.daemonAlive, 'r2 L6 CONTROL: a CLI copy that passes `--all` through runs the namespace-wide close and the keeper\'s daemon is DEAD — the legs above can go red', JSON.stringify({ last: ctl.last, daemonAlive: ctl.daemonAlive }));
    } else ok(false, 'r2 L6 CONTROL: the argv line was not found in data/bin/vibespace-browser');
    for (const r of copiesCensus(M6.files, M6.dir, REPO, { minCopies: 1, label: 'r2 L6 ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
  }
  c = await cli(['detach']);
  ok(c.status === 1 && verdictOf(/\[no_lease\]/.test(c.stderr)), '`detach` with no lease ⇒ no_lease');
  // LANE H VERIFY r3 (the verifier's code-read note): a takeover that BEGINS while the binary runs a `close` on an attachment
  // makes the post-close detach `browser_paused` — the CLI says the close ran and the lease was NOT dropped, with the code
  // and the way out, and exits non-zero (r2: the detach sat in a bare `try { … } catch {}`)
  {
    const hold = path.join(ROOT, 'close-hold');
    const heldClose = async (cliPath) => {
      for (const f of [hold, hold + '.started']) { try { fs.unlinkSync(f); } catch { } }
      const u = await cli(['use', 'Squad']);
      const pr = new Promise((resolve) => execFile(process.execPath, [cliPath, 'close'], { env: { ...cliEnv, FAKE_CLOSE_HOLD: hold }, encoding: 'utf8', timeout: 30000 }, (err, stdout, stderr) => resolve({ status: err ? (typeof err.code === 'number' ? err.code : null) : 0, stdout: String(stdout || ''), stderr: String(stderr || '') })));
      for (let i = 0; i < 400 && !fs.existsSync(hold + '.started'); i++) await sleep(20);
      let took = null; try { took = kR.takeover({ browserKey: KEY_A, profileId: teamId2, viewerId: 'v-r3', sessionId: 'sess-1' }); } catch (e) { took = { error: e.code || e.message }; }
      fs.writeFileSync(hold, '1');
      const r = await pr;
      const leased = reg(kR).leases.some((l) => l.browserKey === KEY_A && l.profileId === teamId2);
      try { kR.handback({ browserKey: KEY_A, profileId: teamId2, viewerId: 'v-r3', cause: 'explicit' }); } catch { }
      const d = await cli(['detach']);
      return { ...r, use: u.status, took, leased, detachAfter: d.status };
    };
    const hc = await heldClose(CLI);
    ok(hc.use === 0 && gateOf(hc.took) && !hc.took.error && hc.status !== 0 && gateOf(/\[browser_paused\]/.test(hc.stderr)) && gateOf(/your `close` ran, but your lease on "Squad" was NOT dropped/.test(hc.stderr)) && gateOf(/after they hand it back/.test(hc.stderr)) && !/lease dropped/.test(hc.stderr) && gateOf(hc.leased) && hc.detachAfter === 0, `r3: a takeover begun DURING the binary's \`close\` — the post-close detach is refused browser_paused and the CLI says so (the close ran, the lease was NOT dropped, [browser_paused], exit ${hc.status}); the lease stands until the agent detaches after the handback (observed: exit ${hc.status}, last line "${hc.stderr.trim().split('\n').pop().slice(0, 200)}", lease ${hc.leased ? 'stands' : 'gone'})`);
    const M7 = mutantCopies('browser-pin-r3-detach', REPO);
    const csrc7 = fs.readFileSync(CLI, 'utf8');
    const R2LINE = "    if (rest[0] === 'close' && profileId && r.kind === 'attachment') { try { await call('POST', '/api/agent/browser/detach', { profile: profileId }); console.error(profileLine(r.profile, null, r.others, r.handle) + ' · lease dropped'); } catch { } }\n";
    const fixStart = csrc7.indexOf("    if (rest[0] === 'close' && profileId && r.kind === 'attachment') {\n");
    const fixEnd = fixStart < 0 ? -1 : csrc7.indexOf('\n    }\n', fixStart);
    if (fixStart >= 0 && fixEnd > fixStart) {
      const cmut7 = csrc7.slice(0, fixStart) + R2LINE + csrc7.slice(fixEnd + '\n    }\n'.length);
      const ctl7 = await heldClose(M7.write('data/bin/vibespace-browser', cmut7, 'r2-detach'));
      ok(!/was NOT dropped/.test(ctl7.stderr) && verdictOf(ctl7.leased), `r3 CONTROL: the r2 CLI (the detach in a bare try/catch) never says the lease was NOT dropped — it prints ${ctl7.status === 0 ? 'nothing (exit 0)' : 'only the server\'s refusal, exit ' + ctl7.status} while the lease stands: the leg above can go red (observed: exit ${ctl7.status}, last line "${ctl7.stderr.trim().split('\n').pop().slice(0, 200)}")`);
    } else ok(false, 'r3 CONTROL: the post-close detach block was not found in data/bin/vibespace-browser');
    for (const r of copiesCensus(M7.files, M7.dir, REPO, { minCopies: 1, label: 'r3 detach ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
  }
  c = await cli(['new', 'Fresh', '--notes', 'hello']);
  ok(c.status === 0 && gateOf(/created Fresh \(bp-/.test(c.stdout)) && gateOf(/every conversation of the user's can use it/.test(c.stdout)) && reg(kR).profiles.find((p) => p.label === 'Fresh').owner.kind === 'instance' && reg(kR).profiles.find((p) => p.label === 'Fresh').createdBy === KEY_A, 'owner ruling A: `new <label>` creates a profile every conversation of the user\'s can use (created by this one) and says so');
  await kR.stop(teamId2).catch(() => { });
  kR.shutdown();
  srv.close(); srv = null;
});

// ═══ lane lg-store-writes U5b (B-0248): THE KEEPER'S REGISTRY GOES THROUGH THE STORE WRITER — browser-profiles.json is never
// written on the main thread at a change; a change is an act the writer writes next; a lineage move lands it first ═══
await section('⑤ U5b', async () => {
  const SWb = require('../src/store-writer.js');
  const scene = async (Kmod, tag) => {
    const D5 = path.join(ROOT, 'data-u5b-' + tag); fs.mkdirSync(D5, { recursive: true });
    const k5 = Kmod.create({ dataDir: D5, homeDir: HOME, env: keeperEnv, broadcast: () => { }, serverSetting: (k) => settings[k], serverNotice: () => true,
      getTelemetry: () => ({ record: () => { } }), liveKeys: () => new Set(), limits: { ...LIMITS, CONCURRENT_CAP: 2 }, log, now, tickMs: 3600e3, install: false });
    await k5._facts.probeVersion();
    const before = fs.existsSync(k5.storeFile) ? fs.readFileSync(k5.storeFile, 'utf8') : '';
    k5.createProfile({ label: 'U5b Team' }, { owner: { kind: 'instance', id: null } });
    const after = fs.existsSync(k5.storeFile) ? fs.readFileSync(k5.storeFile, 'utf8') : '';
    return { k5, D5, writtenAtChange: after !== before && after.includes('U5b Team'), owed: SWb.storeWriter().pending(path.resolve(k5.storeFile)) };
  };
  const a = await scene(K, 'moved');
  ok(!a.writtenAtChange && verdictOf(a.owed), 'U5b: a profile made hands browser-profiles.json to the store writer — owed, NOT written on the main thread at the change', { written: a.writtenAtChange, owed: a.owed });
  SWb.storeWriter().flushSync([path.resolve(a.k5.storeFile)]);
  const doc = JSON.parse(fs.readFileSync(a.k5.storeFile, 'utf8'));
  ok(gateOf(doc.profiles.some((x) => x.label === 'U5b Team')) && (fs.statSync(a.k5.storeFile).mode & 0o777) === 0o600, 'U5b: …landed by the writer: the record is in the file, 0600 (the keeper\'s own mode)', doc.profiles.map((x) => x.label));
  // RED CONTROL: the change removed — the old synchronous save (the writer bypassed, a mutant copy)
  const kSrc = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'src/server/browser-keeper.js'), 'utf8');
  const aK = "  const writerOf = () => require('../store-writer.js').storeWriter();";
  const SyncK = mutantCopies('browser-pin-u5b', path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')).load('src/server/browser-keeper.js', anchored(kSrc, aK, "  const writerOf = () => ({ dirty: (f, o) => fs.writeFileSync(f, o.produce(), { mode: o.mode }), durable: async () => true, pending: () => false, flushSync: () => ({ written: [], left: [] }) });", 'the keeper\'s one writer line'), 'sync-save');   // ALSO CURED (the moved2 cure 2): through anchored()
  const r = await scene(SyncK, 'red');
  ok(gateOf(r.writtenAtChange) && !r.owed, 'U5b CONTROL: the old synchronous save ⇒ browser-profiles.json is written on the main thread at the change — the first check above would be red', { written: r.writtenAtChange });
  try { a.k5.shutdown(); r.k5.shutdown(); } catch { }
  // the U5b cure (keeper reader 3's should): «WRITTEN BEFORE THE MOVE», behaviourally — and nobody waits for the disk in place (主开发 r18896):
  // moveDirLineage hands the change to the writer and returns; what follows it (setsAside's step, a folder's rename) runs with the
  // lineage ON DISK under the new key, not the old. RED: the change not handed over (a mutant copy) — the step runs while the disk
  // names the old path. The folder is on its way meanwhile (goingAsideRows), and no longer once the step ran
  const moveLeg = async (Kmod, tag) => {
    const { k5 } = await scene(Kmod, 'mv-' + tag);
    SWb.storeWriter().flushSync([path.resolve(k5.storeFile)]);   // the scene's own create landed: only the move is owed below
    const from = path.join(ROOT, 'u5b-lineage-' + tag), to = from + '.forgotten-1';
    k5._reg().dirHosts = { ...(k5._reg().dirHosts || {}), [from]: { hosts: ['host-u5b'], at: 1 } };
    const disk = () => { try { return JSON.parse(fs.readFileSync(k5.storeFile, 'utf8')).dirHosts || {}; } catch { return {}; } };
    const mv = k5.moveDirLineage(from, to), atReturn = !!(mv && mv.key && disk()[mv.key]); let at = null, going = null;
    const L = k5.setsAside(from, () => { const d = disk(); at = { neu: !!(mv && mv.key && d[mv.key]), old: !!d[from] }; }, { replyMs: 10000 });
    going = k5.goingAsideRows().map((g) => [g.dir === from, g.kind, g.why].join(' ')).join();
    const landed = (await L).landed, after = k5.goingAsideRows().length;
    try { k5.shutdown(); } catch { }
    return { moved: !!(mv && mv.ok && mv.moved), atReturn, going, landed, at, after };
  };
  const mvOk = await moveLeg(K, 'moved');
  ok(JSON.stringify(mvOk) === JSON.stringify({ moved: true, atReturn: false, going: '', landed: true, at: { neu: true, old: false }, after: 0 }), 'U5b «written before the move», behaviourally: the move is handed to the writer and returns at once; the step behind it runs with the lineage ON DISK under the new key; a landing in time is in no list on its way', mvOk);
  const aMv = 'if (!save()) { reg.dirHosts = before;';
  const NoWaitK = mutantCopies('browser-pin-u5b-mv', path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')).load('src/server/browser-keeper.js', anchored(kSrc, aMv, 'if (false) { reg.dirHosts = before;', 'the move hands its change over'), 'move-not-handed');
  const mvRed = await moveLeg(NoWaitK, 'red');
  ok(mvRed.moved && mvRed.at && !mvRed.at.neu, 'U5b CONTROL: the change not handed to the writer ⇒ the step runs while the disk names no new path — the check above would be red', mvRed);
  // THE MOVED2 CURE 2 (主开发's ruling — THE STEP THAT CANNOT BE UNDONE RIDES THE LANDING; its must 2: no half-taken removal): a
  // profile's removal is TAKEN at once (out of the registry in memory, its store marked); its passkeys, grant row, marked config,
  // drop listeners and the machine's folder go only once the registry has LANDED — the reply waits its bound and says «not yet»,
  // the rest follows BY ITSELF when the storage answers; a kill first leaves the record whole on disk. The REAL shared writer
  // and the REAL helper: the registry's write FAILS while a directory stands at its temp path (the writer retries), then lands.
  // RED: a copy whose step runs at the act (its plant asserted by anchored())
  const rmLeg = async (Kmod, tag) => {
    const { k5 } = await scene(Kmod, 'rm-' + tag);
    const key = path.resolve(k5.storeFile), W = SWb.storeWriter(); W.flushSync([key]);
    const id = k5._reg().profiles.find((x) => x.label === 'U5b Team').id;
    const dropped = []; k5.setPasskeyDrop((pid) => { dropped.push(pid); return 2; });
    const tmps = [`${key}.tmp-${process.pid}-w`, `${key}.tmp-${process.pid}`]; for (const t of tmps) fs.mkdirSync(t, { recursive: true });   // the storage refuses: its write FAILS (EISDIR), stays owed
    const r = k5.removeProfile(id, { replyMs: 300 });
    const L = await r.landing;
    const before = { landed: L.landed, dropped: dropped.length, listed: !!k5.profile(id), onDisk: JSON.parse(fs.readFileSync(key, 'utf8')).profiles.some((x) => x.id === id) };
    for (const t of tmps) fs.rmSync(t, { recursive: true, force: true });   // the storage answers: the writer's retry lands it
    for (let n = 0; n < 80 && !dropped.length; n++) await sleep(50);
    const after = { dropped: dropped.length, onDisk: JSON.parse(fs.readFileSync(key, 'utf8')).profiles.some((x) => x.id === id) };
    try { k5.shutdown(); } catch { }
    return { before, after };
  };
  const rmOk = await rmLeg(K, 'real');
  ok(rmOk.before.landed === false && rmOk.before.dropped === 0 && !rmOk.before.listed && verdictOf(rmOk.before.onDisk),
    'THE STEP RIDES THE LANDING: a profile\'s removal not landed is TAKEN (gone from the list, never rolled back) and its passkeys are KEPT — the disk still holds the record whole (a start would find it with them); the reply says not yet', rmOk.before);
  ok(rmOk.after.dropped === 1 && !rmOk.after.onDisk, '…and once the storage answers the record lands and the passkeys (grant row, marked config, the machine\'s folder) go BY THEMSELVES — once, nothing half taken', rmOk.after);
  const RM_RIDE = "rideLanding(() => (ran = step()), { what: `profile ${id}'s removal`, timeoutMs: replyMs })";
  const RmK = mutantCopies('browser-pin-ride', path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')).load('src/server/browser-keeper.js', anchored(kSrc, RM_RIDE, 'Promise.resolve({ landed: true, value: (ran = step()) })   /* MUTANT: the step runs at the act */', 'the removal rides the landing'), 'ride-ignored');
  const rmX = await rmLeg(RmK, 'red');
  ok(rmX.before.dropped === 1 && verdictOf(rmX.before.onDisk), 'CONTROL (a copy whose step runs at the act): the passkeys are DROPPED while the disk still holds the record — a kill now leaves a profile without them (red)', rmX.before);
  // THE CENSUS CURE (主开发 2026-11-19 08:56Z — the hunt's finding 6): a launch stamps THIS machine's name on its record (the lineage
  // the next start reads to judge the profile's lock) and LANDS it before Chrome writes its lock into the folder — the storage
  // refusing the registry ⇒ the start is REFUSED by name (launch_not_on_disk) and nothing is launched. The three stamping roads
  // (start, attachStart, the ephemeral launch) carry the same landing; the leg drives start(). RED (anchored): its landing skipped
  // (row B-10dd: a synchronous flush of the registry's file IS the hub's loop standing still for the storage — counted at the writer's own door)
  const standsOn = (W, key) => { const real = W.flushSync; let n = 0; W.flushSync = (names, ...o) => { if (!names || names.includes(key)) n++; return real(names, ...o); }; return { n: () => n, end: () => { W.flushSync = real; return n; } }; };
  const launchLeg = async (Kmod, tag) => {
    const { k5 } = await scene(Kmod, 'launch-' + tag);
    const key = path.resolve(k5.storeFile), W = SWb.storeWriter(); W.flushSync([key]);
    const id = k5._reg().profiles.find((x) => x.label === 'U5b Team').id;
    const tmps = [`${key}.tmp-${process.pid}-w`, `${key}.tmp-${process.pid}`]; for (const t of tmps) fs.mkdirSync(t, { recursive: true });   // the storage refuses: its write FAILS (EISDIR)
    const stood = standsOn(W, key);
    let code = null, st = null; try { st = await k5.start(id); } catch (e) { code = (e && e.code) || String(e && e.message); }
    const rec = k5._reg().browsers[id] || null;
    const out = { stood: stood.end(), code, state: rec ? rec.state : null, pid: rec ? rec.pid : null, ready: !!(st && st.state === 'ready') };
    for (const t of tmps) fs.rmSync(t, { recursive: true, force: true });
    try { if (out.ready) await k5.stop(id); } catch { }
    try { k5.shutdown(); } catch { }
    W.flushSync();
    return out;
  };
  const lnOk = await launchLeg(K, 'real');
  ok(lnOk.code === 'launch_not_on_disk' && lnOk.state === 'failed' && !lnOk.pid && !lnOk.ready, 'FINDING 6: a start whose stamped launch record cannot land is REFUSED by name (launch_not_on_disk) — the record failed, NO browser launched (no lock of this machine left in the folder ahead of its lineage)', lnOk);
  const LAND_START = "      if (!(await commitKept())) throw failed('launch_not_on_disk', LAUNCH_NOT_ON_DISK);";
  ok(lnOk.stood === 0, `ROW B-10dd: …and that landing is waited for BESIDE the loop: the registry's file was flushed on it ${lnOk.stood} times while the start waited`, lnOk);
  ok((kSrc.match(/if \(!\(await commitKept\(\)\)\) (?:throw|\{ rec\.state = 'failed')[^\n]*'launch_not_on_disk'/g) || []).length === 3, 'FINDING 6: all three stamping roads (start, attachStart, the ephemeral launch) land the record before Chrome, refused by name');
  const LAND_ATTACH = "    if (!(await commitKept())) throw await refused('launch_not_on_disk', LAUNCH_NOT_ON_DISK);";
  const LAND_EPH = "        if (!(await commitKept())) { rec.state = 'failed'; rec.endedAt = now(); rec.lastError = LAUNCH_NOT_ON_DISK; commit(); throw namedError('launch_not_on_disk', LAUNCH_NOT_ON_DISK); }";
  const owedSrc = anchored(anchored(anchored(kSrc, LAND_START, "      commit();   // MUTANT: the record left owed when Chrome starts", 'the start lands its launch record first'),
    LAND_ATTACH, "    commit();   // MUTANT: the record left owed when Chrome starts", 'the attach start lands its launch record first'),
    LAND_EPH, "        commit();   // MUTANT: the record left owed when Chrome starts", 'the ephemeral launch lands its record first');
  const NoLandK = mutantCopies('browser-pin-launch', path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')).load('src/server/browser-keeper.js', owedSrc, 'launch-owed');
  const lnX = await launchLeg(NoLandK, 'red');
  ok(lnX.code !== 'launch_not_on_disk' && (verdictOf(lnX.ready) || !!lnX.pid), 'CONTROL (a copy whose start leaves the record owed): the browser LAUNCHES while the disk does not hold this machine\'s name on it (red)', lnX);
  // ═══ ROW B-10dd (主开发 r18183): AN ACT'S ANSWER, OR ITS CARD, WAITS FOR THE REGISTRY'S WRITE — THE HUB DOES NOT ═══ Each of these acts landed the
  // registry on the loop before it returned (up to the writer's bound, every window with it). Now the act returns with its write owed, never
  // flushed on the loop, and `keptAnswer` answers once the file holds it. RED: the release's order (a commit that lands where it stands)
  const LANDS_HERE = "  function commit() { if (batchDepth > 0) { batchDirty = true; return; } save(); notify(); }";
  const actsLeg = async (Kmod, tag) => {
    const { k5 } = await scene(Kmod, 'acts-' + tag), key = path.resolve(k5.storeFile), W = SWb.storeWriter(); W.flushSync([key]);
    const id = k5._reg().profiles.find((x) => x.label === 'U5b Team').id, disk = () => JSON.parse(fs.readFileSync(key, 'utf8')), here = (d) => d.profiles.find((x) => x.id === id);
    const cards = []; k5.onProposal((e) => cards.push({ id: e.id, onDisk: (disk().blocked || []).some((b) => b.id === e.id) }));
    const ACTS = [
      ['a pin', () => k5.setPin(KEY_A, id), (d) => !!d.pins[KEY_A]],
      ["a fork's copy of it", () => k5.copyPin(KEY_A, KEY_B), (d) => !!d.pins[KEY_B]],
      ["a late key's pin", () => k5.restorePin(KEY_C, { profileId: id, origin: 'chosen', at: 1, by: 'user' }), (d) => !!d.pins[KEY_C]],
      ['a pin taken away', () => k5.setPin(KEY_B, null), (d) => !d.pins[KEY_B]],
      ['a cap', () => k5.setCap(KEY_A, 2), (d) => d.caps[KEY_A].cap === 2],
      ['a profile changed', () => k5.updateProfile(id, { label: 'U5b Renamed' }), (d) => here(d).label === 'U5b Renamed'],
      ["a helper's handle", () => k5.newChild({ browserKey: KEY_A }), (d) => Object.values(d.children).some((c) => c.parent === KEY_A)],
      ['a site hint', () => k5.addSiteHint({ host: 'shop.example', tier: 2, by: 'user' }), (d) => d.siteHints.some((h) => h.host === 'shop.example')],
      ['a site hint dropped', () => k5.dropSiteHint('shop.example'), (d) => !d.siteHints.length],
      ['a claim with its card', () => k5.blocked({ url: 'https://shop.example/a', why: '403', browserKey: KEY_A }), (d) => d.blocked.some((b) => b.proposal)],
      ['a claim taken away', () => k5.clearBlocked(k5._reg().blocked[0].id), (d) => !d.blocked.length],
    ];
    const rows = [];
    for (const [what, act, holds] of ACTS) {
      const stood = standsOn(W, key), had = cards.length; let r = null, err = null;
      try { act(); r = { owed: W.pending(key), cardAtOnce: cards.length > had }; } catch (e) { err = (e && (e.code || e.message)) || 'threw'; }
      const n = stood.end(), kept = typeof k5.keptAnswer === 'function' ? await new Promise((resolve) => k5.keptAnswer(resolve)) : null;
      let on = false; try { on = holds(disk()) === true; } catch { }
      rows.push({ what, stood: n, ...r, err, kept, on });
    }
    try { k5.shutdown(); } catch { }
    return { rows, cards };
  };
  const acOk = await actsLeg(K, 'real');
  ok(acOk.rows.length === 11 && acOk.rows.every((r) => !r.err && r.stood === 0 && r.owed === true && r.kept === true && r.on === true), 'ROW B-10dd: eleven acts of a person or an agent on the registry (pins, a cap, a profile, a handle, hints, claims) each return with the write owed and NOT flushed on the hub\'s loop; the answer comes once the file holds it', acOk.rows.filter((r) => r.err || r.stood || !r.owed || !r.kept || !r.on));
  ok(!acOk.rows.some((r) => r.cardAtOnce) && acOk.cards.length === 1 && acOk.cards[0].onDisk === true, '…and a claim\'s card is shown once, over a claim the file holds', acOk.cards);
  const HereK = mutantCopies('browser-pin-acts', path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')).load('src/server/browser-keeper.js', anchored(kSrc, LANDS_HERE, "  function commit() { if (batchDepth > 0) { batchDirty = true; return; } save(); landNow(); notify(); }", 'a commit hands its write to the writer and goes on'), 'acts-here');
  const acX = await actsLeg(HereK, 'red');
  ok(acX.rows.length === 11 && acX.rows.filter((r) => r.stood > 0).length >= 10, 'CONTROL (a copy whose commit lands where it stands, the release\'s order): the acts stand on the loop for the storage (red)', acX.rows.map((r) => [r.what, r.stood]));
  // (its own copy, one landing on the loop: under the copy above every commit of a start stands for a storage that refuses, 18 s of it)
  const landHere = await launchLeg(mutantCopies('browser-pin-launch-here', path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')).load('src/server/browser-keeper.js', anchored(kSrc, "  function commitKept(o) { commit(); return registryKept(o); }", "  function commitKept() { commit(); return Promise.resolve(landNow()); }", 'a launch awaits its record\'s landing'), 'launch-here'), 'here');
  ok(landHere.code === 'launch_not_on_disk' && landHere.stood > 0, 'CONTROL (a copy whose launch lands its record where it stands): the same refusal, the loop standing for it (red)', landHere);
  // …THE ROUTES' ONE ANSWER: nothing goes out before the keeper's answer; a write not on disk is said by its code; the card's step runs first
  {
    const { answerKept } = require('../src/routes/browser.js'), said = (kk, then) => { const out = []; answerKept(kk, { headersSent: false, setHeader() { }, json: (b) => out.push(b) }, { n: 1 }, then ? (v) => out.push(['card', v]) : null); return out; };
    let tell = null; const late = said({ keptAnswer: (fn) => { tell = fn; } }, true), before = late.length; tell(false);
    ok(before === 0 && JSON.stringify(late) === JSON.stringify([['card', false], { n: 1, notOnDisk: true, code: 'finishes-on-landing' }]), 'ROW B-10dd: a route\'s answer waits for the keeper\'s; a write that is not on disk is said by its code (the page and the command line word it)', { before, late });
    ok(JSON.stringify([said({ keptAnswer: (fn) => fn(true) }), said({})]) === JSON.stringify([[{ n: 1 }], [{ n: 1 }]]), '…one that landed goes out as it is, and a keeper without the word (a stand-in) answers at once');
  }
  SWb.storeWriter().flushSync();
});

// ═══ 主开发 r9227: A FAILED START SAYS THE DRIVER's OWN WORDS ON THE OWNER's ROW. The runtime runs every driver call in its JSON mode,
// so the driver answers on STDOUT; the keeper read stderr, else the runtime's own message («Command failed: …», never empty on a
// failure), so the driver's sentence never reached the row. On the stand-in: its JSON refusal on stdout (exit 1, nothing on stderr)
// ⇒ the row says ITS sentence; its stderr alone (stdout empty) ⇒ as before. Every REPLY (the thrown error: an agent's answer, a
// linked asker's code, the owner's toast) keeps today's words. RED: the release's order on the row ═══
console.log('— ⑥ r9227: a failed start says the driver\'s own words on the owner\'s row');
await section('⑥', async () => {
  const SW6 = require('../src/store-writer.js');
  const SAYS = 'fake agent-browser: Chrome refused to start here (the r9227 sentence)', ERRS = 'fake agent-browser: the r9227 stderr sentence';
  const failLeg = async (Kmod, tag, says, runtime = null) => {
    const D6 = path.join(ROOT, 'data-r9227-' + tag); fs.mkdirSync(D6, { recursive: true });
    const k6 = Kmod.create({ dataDir: D6, homeDir: HOME, env: () => ({ ...keeperEnv(), FAKE_OPEN_SAYS: says }), broadcast: () => { }, serverSetting: (k) => settings[k], serverNotice: () => true,
      getTelemetry: () => ({ record: () => { } }), liveKeys: () => new Set(), limits: { ...LIMITS, CONCURRENT_CAP: 2 }, log, now, tickMs: 3600e3, install: false, ...(runtime ? { runtime } : {}) });
    await k6._facts.probeVersion();
    const p6 = k6.createProfile({ label: 'R9227 ' + tag }, { owner: { kind: 'instance', id: null } });
    let thrown = null; try { await k6.start(p6.id); } catch (e) { thrown = { code: (e && e.code) || null, message: String((e && e.message) || e) }; }
    const rec = k6._reg().browsers[p6.id] || null;
    const out6 = { thrown, state: rec ? rec.state : null, row: rec ? rec.lastError : null };
    try { k6.shutdown(); } catch { }
    SW6.storeWriter().flushSync();
    return out6;
  };
  const j6 = await failLeg(K, 'json', 'json');
  ok(j6.state === 'failed' && j6.row === `the browser did not start: ${SAYS}` && !!j6.thrown && j6.thrown.code === 'launch_failed' && !j6.thrown.message.includes(SAYS) && /Command failed/.test(j6.thrown.message),
    '⑥ r9227: the driver refuses with its JSON reply on stdout (exit 1, nothing on stderr) — the OWNER\'s row says the driver\'s own sentence; the thrown reply (an agent\'s answer, a linked asker\'s code) keeps today\'s words, never the sentence', j6);
  const e6 = await failLeg(K, 'stderr', 'stderr');
  ok(e6.state === 'failed' && e6.row === `the browser did not start: ${ERRS}` && !!e6.thrown && e6.thrown.code === 'launch_failed',
    '⑥ r9227: …and one whose stderr speaks with stdout empty: the row says the stderr sentence, as before', e6);
  const kSrc6 = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  ok((kSrc6.match(/const said = B\.driverFailText\(r\);/g) || []).length === 2, '⑥ r9227: both failure sites (the named start and the ephemeral start) read the ONE helper (browser-profiles.js driverFailText)');
  const relSrc = anchored(kSrc6, "\n        const said = B.driverFailText(r);", "\n        const said = { text, all: r.stderr || r.error || r.stdout || '' };   /* RED: the release's order */", 'the named start reads the driver\'s own words first');
  const RelK = mutantCopies('browser-pin-r9227', REPO).load('src/server/browser-keeper.js', relSrc, 'release-order');
  const r6 = await failLeg(RelK, 'red', 'json');
  ok(r6.state === 'failed' && !String(r6.row || '').includes(SAYS) && /Command failed/.test(String(r6.row || '')),
    'RED (the release\'s order: stderr, else the runtime\'s message): the row says only «Command failed …» — the driver\'s sentence never read; the first ⑥ leg is red on it', r6);
  // 主开发 r15311 (2): OUR OWN BOUND ENDED THE CALL and the driver had said no word (a Chrome that gives no sign: the driver waits for it longer than that) —
  // the row and the reply both say so, never «Command failed: <the driver's path>». The start's call is a stand-in, as the runtime answers one cut at its bound
  const silent6 = () => ({ ...F.createBrowserRuntime({ env: keeperEnv() }), launch: async () => ({ ok: false, code: 1, stdout: '', stderr: '', json: null, error: 'Command failed: /x/driver open about:blank', killed: true, signal: 'SIGTERM' }) });
  const c6 = await failLeg(K, 'silent', '', silent6()), saidCut = (o) => o.state === 'failed' && !!o.thrown && o.thrown.code === 'launch_failed' && o.row === `the browser did not start in time: ${B.START_NO_ANSWER}` && o.thrown.message === o.row;
  ok(saidCut(c6), '⑥ r15311: a driver that gave no answer inside the bound: the row and the reply say that, with the bound', c6);
  const RelC6 = mutantCopies('browser-pin-r15311', REPO).load('src/server/browser-keeper.js', anchored(kSrc6, '(B.launchFatalOf(said.all, { lineOf: ownConfigLine, cut: said.cut }) || {}).error', '(B.launchFatalOf(said.all, { lineOf: ownConfigLine }) || {}).error', 'the named start hands on that its call was cut'), 'cut-dropped');   // stale-pins: kept — the line without the fact, written back by this red control
  const d6 = await failLeg(RelC6, 'silent-red', '', silent6());
  ok(!saidCut(d6) && /Command failed: \/x\/driver/.test(String(d6.row)), 'RED (the named start does not hand it on): the person reads the driver\'s path and «Command failed»', d6);
  ok(kSrc6.split('{ lineOf: ownConfigLine, cut: said.cut }').length === 3, '⑥ r15311: both failure sites hand it on');
  // 主开发 r9767: ONE SCRUB at the one helper — an agent's status reads the record's lastError, so the sign-in part of ANY address in
  // the driver's words is masked before it is kept (no agent is answered a stored value); nothing else of the words changes
  // (the sign-in-shaped addresses are joined at run time: the tree's secret scan reads the source text, never a value)
  const SECRET6 = ['s3', 'cr', 'et-', 'pw'].join(''), NAME6 = 'alice', AT6 = String.fromCharCode(64);
  const said6 = { json: { error: `proxy refused the tunnel: http://${NAME6}:${SECRET6}${AT6}proxy.example:8080 (407) — also ${NAME6}:${SECRET6}${AT6}10.0.0.9:3128` }, stdout: '', stderr: '', error: 'Command failed: agent-browser open about:blank' };
  const m6 = B.driverFailText(said6);
  ok(!m6.text.includes(SECRET6) && !m6.text.includes(NAME6 + ':') && m6.text.includes('http://***@proxy.example:8080') && m6.text.includes('***@10.0.0.9:3128') && m6.text.includes('proxy refused the tunnel') && !m6.all.includes(SECRET6),
    '⑥ r9767: the ONE helper masks the sign-in of any address in the driver\'s words (a proxy address with a name and a secret, with or without its scheme) before they are kept; the rest of the words stand', m6.text);
  // 主开发 r9966 (iii): up to the LAST at-sign before the host — an unencoded at-sign inside a secret leaves nothing of it (built at run time)
  const S6b = ['p', AT6, 'ss'].join('');
  const m6b = B.driverFailText({ json: { error: `tunnel refused: http://${NAME6}:${S6b}${AT6}proxy.example:8080 — also ${NAME6}:${S6b}${AT6}10.0.0.9:3128` }, stdout: '', stderr: '', error: 'Command failed' });
  const lastOk = (t) => !t.includes('ss' + AT6) && t.includes('http://***' + AT6 + 'proxy.example:8080') && t.includes('***' + AT6 + '10.0.0.9:3128');
  ok(lastOk(m6b.text), '⑥ r9966 (iii): a secret holding an at-sign is masked whole — up to the LAST at-sign before the host, with its scheme and without it', m6b.text);
  { const bpSrc6 = fs.readFileSync(path.join(REPO, 'src/browser-profiles.js'), 'utf8');
    const firstAt = mutantCopies('browser-pin-r9966', REPO).load('src/browser-profiles.js', anchored(anchored(bpSrc6, ':\\/\\/)[^\\s/?#]*@/gi', ':\\/\\/)[^\\s/?#@]+@/gi', 'the scheme form'), ":[^\\s/?#]*@(?=[a-z0-9])/gi", ":[^\\s/?#@]+@(?=[a-z0-9])/gi", 'the bare form'), 'first-at');
    ok(!lastOk(firstAt.driverFailText({ json: { error: `tunnel refused: http://${NAME6}:${S6b}${AT6}proxy.example:8080 — also ${NAME6}:${S6b}${AT6}10.0.0.9:3128` }, stdout: '', stderr: '', error: 'Command failed' }).text), 'RED (masked to the FIRST at-sign) — the part of the secret after it stays in the words; the leg above is red on it'); }
  const pSrc6 = fs.readFileSync(path.join(REPO, 'src/browser-profiles.js'), 'utf8');
  const RelB6 = mutantCopies('browser-pin-r9767', REPO).load('src/browser-profiles.js', anchored(pSrc6, "function maskSignIns(s) { return String(s || '').replace(SIGNIN_IN_URL_RE, '$1***@').replace(SIGNIN_BARE_RE, '$1***@'); }", "function maskSignIns(s) { return String(s || ''); }   /* RED: unmasked */", 'the sign-in mask'), 'unmasked');
  ok(RelB6.driverFailText(said6).text.includes(SECRET6), 'RED (a helper that does not mask): the secret stands in the words an agent\'s status would read; the leg above is red on it');
});

// ═══ 主开发 r9426 (row B-ae3c): A NAMED PROFILE ON A LONG HOME WITH NO RUNTIME FOLDER STARTS — the keeper's socket root, decided
// ONCE at its creation, set on every named call and the leases, and answered to the agent's CLI (socketRootOf); THE ORDINARY STATE
// (a runtime folder, or a short home) hands the driver EXACTLY the release's environment; a planted short folder refuses by name.
// On the stand-in driver with its 103-byte bound (FAKE_SOCKET_BOUND). Every path lives under one short scratch root of the run's own,
// so the byte counts never depend on the suite's main scratch; removed in the finally. REDS: the release (no decision), and a copy that sets
// the short folder always (the ordinary state's pin) ═══
console.log('— ⑦ B-ae3c: a named profile on a long home with no runtime folder starts under the short socket folder');
await section('⑦', async () => {
  const SW7 = require('../src/store-writer.js');
  const SB = scratch('bae3c'); fs.mkdirSync(SB, { recursive: true });   // the run's own short temp root (scratch: /tmp/<prefix>bae3c-<pid>)
  const uid7 = typeof process.getuid === 'function' ? process.getuid() : null;
  const SHORT = path.join(SB, `vs-ab-${uid7}`);
  const HOME_L = path.join(SB, 'home-long-' + 'h'.repeat(30)), HOME_S = path.join(SB, 'h'), XDG = path.join(SB, 'x');
  for (const d of [HOME_L, HOME_S, XDG]) fs.mkdirSync(path.join(d, '.agent-browser'), { recursive: true });
  const sockLog = () => { try { return fs.readFileSync(path.join(AB_STATE, 'socket.log'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  const mk7 = (Kmod, tag, { home = HOME_L, xdg = null, base = SB, keys = [] } = {}) => {
    const D7 = path.join(ROOT, 'data-b-ae3c-' + tag); fs.mkdirSync(D7, { recursive: true });
    return Kmod.create({ dataDir: D7, homeDir: home, env: () => { const e = { ...keeperEnv(), HOME: home, FAKE_SOCKET_BOUND: '1' }; delete e.XDG_RUNTIME_DIR; if (xdg) e.XDG_RUNTIME_DIR = xdg; return e; }, socketDirBase: base,
      broadcast: () => { }, serverSetting: (k) => settings[k], serverNotice: () => true, getTelemetry: () => ({ record: () => { } }), liveKeys: () => new Set([KEY_A, ...keys]), limits: { ...LIMITS, CONCURRENT_CAP: 2 }, log, now, tickMs: 3600e3, install: false });
  };
  const start7 = async (k7, p7) => { try { return { st: await k7.start(p7.id), thrown: null }; } catch (e) { return { st: null, thrown: { code: (e && e.code) || null, message: String((e && e.message) || e) } }; } };
  const leg7 = async (Kmod, tag, opts = {}) => {
    const s0 = sockLog().length;
    const k7 = mk7(Kmod, tag, opts);
    await k7._facts.probeVersion();
    const p7 = k7.createProfile({ label: 'B-ae3c ' + tag }, { owner: { kind: 'instance', id: null } });
    const ns7 = B.sessionNameFor(p7.id);
    const { st: st7, thrown } = await start7(k7, p7);
    const ready = !!(st7 && st7.state === 'ready');
    let lease = null;
    if (ready) {
      try { await k7.attach({ profile: p7.label, browserKey: KEY_A, sessionId: 'sess-b-ae3c-' + tag }); lease = 'attached'; } catch (e) { lease = 'attach: ' + String(e && (e.code || e.message)); }
      try { await k7.agentTabAct({ browserKey: KEY_A, argv: ['tab'] }); } catch { /* the stand-in has no tab verb: the call itself is what is read */ }
    }
    const calls = sockLog().slice(s0).filter((x) => x.ns === ns7);
    const out7 = { ready, thrown, lease, root: k7.socketRootOf(null), calls: calls.map((x) => ({ verb: x.verb, sess: x.sess, socketDir: x.socketDir, bytes: x.bytes, keys: x.keys })), ns: ns7 };
    try { if (ready) await k7.stop(p7.id); } catch { }
    try { k7.shutdown(); } catch { }
    SW7.storeWriter().flushSync();
    return out7;
  };
  // r9530 (1): A REFUSAL IS DECIDED AGAIN — a planted short folder refuses the named start; once it is put right (the plant gone),
  // the SAME keeper's next start runs under it, with no restart (a hub's restart locks the vault)
  const again7 = async (Kmod, tag) => {
    const SBA = path.join(SB, 'a' + tag), elsewhereA = path.join(SB, 'e' + tag); for (const d of [SBA, elsewhereA]) fs.mkdirSync(d, { recursive: true });
    const shortA = path.join(SBA, `vs-ab-${uid7}`); fs.symlinkSync(elsewhereA, shortA);
    const k7 = mk7(Kmod, 'again-' + tag, { home: HOME_L, base: SBA });
    try {
      await k7._facts.probeVersion();
      const p7 = k7.createProfile({ label: 'B-ae3c again ' + tag }, { owner: { kind: 'instance', id: null } });
      const first = await start7(k7, p7);
      fs.unlinkSync(shortA);
      const s0 = sockLog().length;
      const second = await start7(k7, p7);
      const calls = sockLog().slice(s0).filter((x) => x.ns === B.sessionNameFor(p7.id));
      try { if (second.st && second.st.state === 'ready') await k7.stop(p7.id); } catch { }
      return { first: first.thrown, second: { state: second.st && second.st.state, thrown: second.thrown }, root: k7.socketRootOf(null), calls: calls.map((x) => x.socketDir), shortA };
    } finally { try { k7.shutdown(); } catch { } SW7.storeWriter().flushSync(); for (const d of [SBA, elsewhereA]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } }
  };
  const kSrc7 = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8'), sdSrc7 = fs.readFileSync(path.join(REPO, 'src/socket-dir.js'), 'utf8');
  const M7 = mutantCopies('browser-pin-b-ae3c', REPO);
  const DECIDE7 = "  const decideKeeperSocket = () => require('../socket-dir.js').decideSocketRoot(";
  try {
    const L7 = await leg7(K, 'long');
    const leaseCalls = L7.calls.filter((x) => x.sess !== L7.ns);
    ok(L7.ready && L7.calls.length > 0 && L7.calls.every((x) => x.socketDir === SHORT && x.bytes <= 103) && L7.root.socketDir === SHORT,
      `⑦ B-ae3c: a LONG HOME (${Buffer.byteLength(HOME_L)} bytes) with NO runtime folder — the named profile STARTS; every named call ran under the short folder ${SHORT}; the agent's CLI is answered that root`, { ready: L7.ready, thrown: L7.thrown, root: L7.root, calls: L7.calls.length });
    ok(leaseCalls.length > 0 && leaseCalls.every((x) => x.socketDir === SHORT),
      '⑦ B-ae3c: …and a LEASE\'s tab command (its own session in the namespace) ran under the same short folder', { lease: L7.lease, leaseCalls });
    // THE ORDINARY STATE (主开发 r9530 (3)): a runtime folder, or a short home — the keeper hands no root, answers the release's, and
    // its calls carry the release keeper's names; and the runtime's WHOLE environment of every call (names, order, values) is the
    // release runtime's (a copy of src/browser-facts.js with the release's line), handed no root or a reader that answers none
    const relK = M7.load('src/server/browser-keeper.js', anchored(kSrc7, DECIDE7, "  const decideKeeperSocket = () => ({ needed: false });   /* RED: the release — no decision */\n  const decideNot = () => require('../socket-dir.js').decideSocketRoot(", 'the keeper decides its socket root'), 'release');
    const X7 = await leg7(K, 'xdg', { home: HOME_L, xdg: XDG });
    const XR7 = await leg7(relK, 'xdg-release', { home: HOME_L, xdg: XDG });
    const S7 = await leg7(K, 'short', { home: HOME_S });
    const ordinary = (o, root) => o.ready && o.calls.length > 0 && o.calls.every((x) => x.socketDir === null && !x.keys.includes('AGENT_BROWSER_SOCKET_DIR')) && o.root.socketDir === root;
    const namesOf = (o) => JSON.stringify(o.calls.map((x) => [x.verb, x.sess === o.ns ? 'own' : 'lease', x.keys]));
    ok(ordinary(X7, path.join(XDG, 'agent-browser')) && ordinary(S7, path.join(HOME_S, '.agent-browser')) && namesOf(X7) === namesOf(XR7),
      '⑦ B-ae3c: THE ORDINARY STATE — a runtime folder, or a short home: no call carries AGENT_BROWSER_SOCKET_DIR, every call carries the release keeper\'s names, and the agent\'s CLI is answered the release\'s root', { xdg: { root: X7.root, keys: X7.calls.map((x) => x.keys) }, release: XR7.calls.map((x) => x.keys), short: { root: S7.root } });
    const fSrc7 = fs.readFileSync(path.join(REPO, 'src/browser-facts.js'), 'utf8');
    const relF = M7.load('src/browser-facts.js', anchored(fSrc7, "    let e = { ...base, ...(sockRootOf() || {}), ...extra, AGENT_BROWSER_JSON: '1' };", "    let e = { ...base, ...extra, AGENT_BROWSER_JSON: '1' };   /* the release's line */", "the runtime's environment"), 'release');
    const envCalls = async (Fmod, own = {}) => {
      const seen = [];
      const rt = Fmod.createBrowserRuntime({ env: { ...keeperEnv(), HOME: HOME_S }, daemonCwd: () => ({ ok: true, dir: SB }), execFileImpl: (bin, args, o, cb) => { seen.push([args.join(' '), Object.entries(o.env)]); cb(null, JSON.stringify({ success: true, data: { active: false } }) + '\n', ''); }, ...own });
      const NS = 'vs-bp-0000ae3c';
      await rt.info(NS, { dir: SB }); await rt.launch(NS, { dir: SB, idleMs: 0, extraEnv: { AGENT_BROWSER_HEADED: '0' } }); await rt.cdpUrl(NS, { dir: SB }); await rt.closeAll(NS, { dir: SB });
      await rt.streamStatus(NS, { session: 'vs-bk-0000ae3c', extraEnv: { AGENT_BROWSER_CDP: 'ws://127.0.0.1:1/x' } });
      return JSON.stringify(seen);
    };
    const envRel = await envCalls(relF), envNone = await envCalls(F), envNull = await envCalls(F, { socketDir: () => null }), envRoot = await envCalls(F, { socketDir: () => SHORT });
    ok(envNone === envRel && envNull === envRel && envRoot !== envRel && envRoot.includes(JSON.stringify(['AGENT_BROWSER_SOCKET_DIR', SHORT])),
      '⑦ B-ae3c: BYTE FOR BYTE — the runtime handed no root (or a reader answering none) builds every call\'s WHOLE environment, names, order and values, exactly as the release\'s runtime does (info, open, get cdp-url, close --all, a lease\'s stream); a root handed is the only change (the control)', { same: envNone === envRel, sameNull: envNull === envRel });
    // a planted short folder: a symlink in its place — refused BY NAME before the launch, the cause and the way out
    const SBP = path.join(SB, 'p'), elsewhere = path.join(SB, 'elsewhere'); for (const d of [SBP, elsewhere]) fs.mkdirSync(d, { recursive: true });
    try {
      fs.symlinkSync(elsewhere, path.join(SBP, `vs-ab-${uid7}`));
      const P7 = await leg7(K, 'planted', { home: HOME_L, base: SBP });
      ok(!P7.ready && !!P7.thrown && P7.thrown.code === 'socket_dir_unavailable' && /SYMLINK/.test(P7.thrown.message) && /no restart/.test(P7.thrown.message) && /XDG_RUNTIME_DIR/.test(P7.thrown.message) && P7.calls.length === 0,
        '⑦ B-ae3c: a PLANTED short folder (a symlink) — the named start is refused BY NAME (socket_dir_unavailable) with the cause and the way out (put it right, the next start tries again), before ANY call of the driver (r9530 (2))', P7.thrown);
    } finally { for (const d of [SBP, elsewhere]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } }
    const A7 = await again7(K, 'k');
    ok(!!A7.first && A7.first.code === 'socket_dir_unavailable' && A7.second.state === 'ready' && A7.root.socketDir === A7.shortA && A7.calls.length > 0 && A7.calls.every((x) => x === A7.shortA),
      '⑦ B-ae3c (r9530 (1)): A REFUSAL IS NOT KEPT FOR THE HUB\'s LIFE — the planted folder refused the start; put right, the SAME keeper\'s next start runs under it and the agent\'s CLI is answered it, with no restart', A7);
    // 主开发 r9635: THE LOOK at each named start. (i) The decided folder REMOVED while the keeper runs: the next start makes it again
    // (a real folder of this user's, 0700) before its first call of the driver. (ii) REPLACED by a planted link: refused by name before
    // any call; put right, the next start runs (the refusal is not kept)
    const look7 = async (Kmod, tag) => {
      const SBL = path.join(SB, 'k' + tag), elsewhereL = path.join(SB, 'q' + tag); for (const d of [SBL, elsewhereL]) fs.mkdirSync(d, { recursive: true });
      const shortL = path.join(SBL, `vs-ab-${uid7}`), out = { shortL };
      const k7 = mk7(Kmod, 'look-' + tag, { home: HOME_L, base: SBL });
      try {
        await k7._facts.probeVersion();
        const p7 = k7.createProfile({ label: 'B-ae3c look ' + tag }, { owner: { kind: 'instance', id: null } });
        const ns7 = B.sessionNameFor(p7.id);
        const run = async () => { const s0 = sockLog().length; const r = await start7(k7, p7); const calls = sockLog().slice(s0).filter((x) => x.ns === ns7); try { if (r.st && r.st.state === 'ready') await k7.stop(p7.id); } catch { } return { state: (r.st && r.st.state) || null, thrown: r.thrown, calls: calls.map((x) => ({ verb: x.verb, socketDir: x.socketDir, dirOk: x.dirOk })) }; };
        out.first = await run();
        fs.rmSync(shortL, { recursive: true, force: true });
        out.gone = await run();
        fs.rmSync(shortL, { recursive: true, force: true }); fs.symlinkSync(elsewhereL, shortL);
        out.planted = await run();
        fs.unlinkSync(shortL);
        out.right = await run();
      } finally { try { k7.shutdown(); } catch { } SW7.storeWriter().flushSync(); for (const d of [SBL, elsewhereL]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } }
      return out;
    };
    const ranUnder = (r, dir) => !!r && r.state === 'ready' && r.calls.length > 0 && r.calls.every((x) => x.socketDir === dir && x.dirOk === true);
    const lookedOk = (o) => ranUnder(o.gone, o.shortL);
    const plantRefused = (o) => o.planted.state !== 'ready' && !!o.planted.thrown && o.planted.thrown.code === 'socket_dir_unavailable' && /SYMLINK/.test(o.planted.thrown.message) && /Putting that folder right/.test(o.planted.thrown.message) && o.planted.calls.length === 0 && ranUnder(o.right, o.shortL);
    const LK7 = await look7(K, 'k');
    ok(ranUnder(LK7.first, LK7.shortL) && lookedOk(LK7), '⑦ B-ae3c (r9635): the decided folder REMOVED while the keeper runs — the next named start makes it again (a real folder of this user\'s, 0700) before its first call of the driver, and runs under it', { first: LK7.first, gone: LK7.gone });
    ok(plantRefused(LK7), '⑦ B-ae3c (r9635): the decided folder REPLACED by a planted link — the next named start is refused by name before any call of the driver; put right, the next start runs under it (the refusal is not kept)', { planted: LK7.planted, right: LK7.right });
    // 主开发 r9757 (2): A BROWSER KEEPS THE ROOT IT STARTED UNDER, AND A PERSON CAN ALWAYS END IT — browser A runs under the short folder;
    // the folder is then planted, so another start's look is refused; A's Stop still carries A's own root and reaches its daemon
    const keep7 = async (Kmod, tag) => {
      const SBK = path.join(SB, 'r' + tag), elsewhereK = path.join(SB, 'z' + tag); for (const d of [SBK, elsewhereK]) fs.mkdirSync(d, { recursive: true });
      const shortK = path.join(SBK, `vs-ab-${uid7}`), out = { shortK };
      const k7 = mk7(Kmod, 'keep-' + tag, { home: HOME_L, base: SBK });
      try {
        await k7._facts.probeVersion();
        const pa = k7.createProfile({ label: 'B-ae3c keeps A ' + tag }, { owner: { kind: 'instance', id: null } }), pb = k7.createProfile({ label: 'B-ae3c keeps B ' + tag }, { owner: { kind: 'instance', id: null } });
        out.a = await start7(k7, pa);
        fs.rmSync(shortK, { recursive: true, force: true }); fs.symlinkSync(elsewhereK, shortK);
        out.b = await start7(k7, pb);
        const s0 = sockLog().length;
        try { await k7.stop(pa.id); } catch (e) { out.stopErr = String(e && (e.code || e.message)); }
        out.stopCalls = sockLog().slice(s0).filter((x) => x.ns === B.sessionNameFor(pa.id)).map((x) => ({ verb: x.verb, socketDir: x.socketDir }));
        out.rootA = k7.socketRootOf([`AGENT_BROWSER_NAMESPACE=${B.sessionNameFor(pa.id)}`]).socketDir;
      } finally { try { k7.shutdown(); } catch { } SW7.storeWriter().flushSync(); for (const d of [SBK, elsewhereK]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } }
      return out;
    };
    const keptRoot = (o) => !!o.a.st && o.a.st.state === 'ready' && !!o.b.thrown && o.b.thrown.code === 'socket_dir_unavailable' && o.stopCalls.length > 0 && o.stopCalls.every((x) => x.socketDir === o.shortK) && o.rootA === o.shortK;
    const KR7 = await keep7(K, 'k');
    ok(keptRoot(KR7), '⑦ B-ae3c (r9757 (2)): A BROWSER KEEPS THE ROOT IT STARTED UNDER — after another start\'s look was refused (a planted folder), browser A\'s Stop still carries A\'s own short folder and reaches its daemon, and the agent\'s CLI is still answered A\'s root', KR7);
    // 主开发 r9757 (3): THE REFUSAL REACHES THE PERSON — the panel's press (the restart route; a refused named start writes no record) answers the
    // refusal's own words by name
    const route7 = async (Kmod = K, tag = 'route') => {
      const SBQ = path.join(SB, 'q7' + tag), elsewhereQ = path.join(SB, 'w7' + tag); for (const d of [SBQ, elsewhereQ]) fs.mkdirSync(d, { recursive: true });
      const shortQ = path.join(SBQ, `vs-ab-${uid7}`);
      const k7 = mk7(Kmod, tag, { home: HOME_L, base: SBQ });
      const R7 = require('../src/routes/browser.js'), express7 = require('express');
      let srv7 = null;
      try {
        await k7._facts.probeVersion();
        const pq = k7.createProfile({ label: 'B-ae3c the press' }, { owner: { kind: 'instance', id: null } });
        await start7(k7, pq); try { await k7.stop(pq.id); } catch { }
        fs.rmSync(shortQ, { recursive: true, force: true }); fs.symlinkSync(elsewhereQ, shortQ);
        R7.setup({ keeper: k7, activeSessions: new Map(), browserEnv: () => null });
        const app7 = express7(); app7.use(express7.json()); app7.use(R7.router);
        srv7 = await new Promise((r) => { const s = app7.listen(0, '127.0.0.1', () => r(s)); });
        const res = await fetch(`http://127.0.0.1:${srv7.address().port}/api/browser/profiles/${pq.id}/restart`, { method: 'POST' });
        let json = null; try { json = await res.json(); } catch { }
        return { status: res.status, json };
      } finally { try { srv7?.close(); } catch { } try { k7.shutdown(); } catch { } SW7.storeWriter().flushSync(); for (const d of [SBQ, elsewhereQ]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } }
    };
    const RT7 = await route7();
    ok(RT7.status >= 400 && !!RT7.json && RT7.json.code === 'socket_dir_unavailable' && /SYMLINK/.test(String(RT7.json.error)) && /Putting that folder right/.test(String(RT7.json.error)),
      '⑦ B-ae3c (r9757 (3)): THE PANEL\'s PRESS answers the refusal\'s own words by name (a refused named start writes no record: the words ride the answer)', RT7);
    const swallowK = M7.load('src/server/browser-keeper.js', anchored(kSrc7, "throw namedError('socket_dir_unavailable', B.socketRootRefusal(keeperSocket, keeperSocket.refused))", "throw namedError('launch_failed', 'the browser did not start')   /* RED: the refusal swallowed */", 'the named start\'s refusal'), 'swallow');
    const RTR7 = await route7(swallowK, 'swallow');
    ok(!(RTR7.json && RTR7.json.code === 'socket_dir_unavailable' && /SYMLINK/.test(String(RTR7.json.error))), 'RED (r9966 (iii): a keeper that swallows the refusal into a generic error) — the press answers no cause; the press leg is red on it', RTR7);
    // r9636 (3): AN EPHEMERAL START LOOKS TOO. The conversation's spawn met the planted folder (its pairs name no root) and the keeper's
    // own root was refused at creation; put right, the next ephemeral start runs under the short folder — the keeper's root, its
    // fallback under the pairs — and the agent's CLI is answered that root
    const BE7 = require('../src/server/browser-env.js');
    const eph7 = async (Kmod, tag, key) => {
      const SBE = path.join(SB, 'e' + tag), elsewhereE = path.join(SB, 'f' + tag); for (const d of [SBE, elsewhereE]) fs.mkdirSync(d, { recursive: true });
      const shortE = path.join(SBE, `vs-ab-${uid7}`); fs.symlinkSync(elsewhereE, shortE);
      const DE = path.join(ROOT, 'data-b-ae3c-eph-' + tag); fs.mkdirSync(DE, { recursive: true });
      const be = BE7.create({ dataDir: DE, homeDir: HOME_L, serverSetting: (k) => settings[k], log, socketDirBase: SBE });
      const env = await be.envFor({ browserKey: key, cwd: HOME_L });
      const k7 = mk7(Kmod, 'eph-' + tag, { home: HOME_L, base: SBE, keys: [key] });
      const out = { shortE };
      try {
        await k7._facts.probeVersion();
        out.pairsNameRoot = (env.pairs || []).some((x) => String(x).startsWith('AGENT_BROWSER_SOCKET_DIR='));
        fs.unlinkSync(shortE);
        const s0 = sockLog().length;
        try { await k7.ensureEphemeral({ browserKey: key, sessionId: 'sess-b-ae3c-' + tag, envPairs: env.pairs, sessionName: 'B-ae3c ' + tag, variant: env.variant }); out.ready = true; } catch (e) { out.ready = false; out.thrown = { code: (e && e.code) || null, message: String((e && e.message) || e).slice(0, 300) }; }
        const nsE = B.sessionNameFor(key);
        out.calls = sockLog().slice(s0).filter((x) => x.ns === nsE).map((x) => ({ verb: x.verb, socketDir: x.socketDir, dirOk: x.dirOk, bytes: x.bytes }));
        out.root = k7.socketRootOf(env.pairs).socketDir;
        try { for (const id of Object.keys(k7._reg().browsers || {})) await k7.stop(id); } catch { }
      } finally { try { k7.shutdown(); } catch { } SW7.storeWriter().flushSync(); for (const d of [SBE, elsewhereE]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } }
      return out;
    };
    const ephOk = (o) => o.pairsNameRoot === false && o.ready === true && o.calls.some((x) => x.verb === 'open') && o.calls.every((x) => x.socketDir === o.shortE && x.dirOk === true) && o.root === o.shortE;
    const EP7 = await eph7(K, 'k', 'bk-0000ae3e');
    ok(ephOk(EP7), '⑦ B-ae3c (r9636 (3)): an EPHEMERAL start looks too — its pairs named no root (the spawn met the planted folder) and the keeper\'s root was refused at creation; put right, the next ephemeral start runs under the short folder and the agent\'s CLI is answered it', EP7);
    // THE PURE DECISIONS (主开发 r9530 (3)): the one function the keeper and a paired machine both ask, its platform a parameter
    const SD7 = require('../src/socket-dir.js'), Sv7 = require('../src/browser-serve.js');
    const PB = path.join(SB, 'pure'), longBase = path.join(SB, 'b'.repeat(60));
    const w7 = SD7.decideSocketRoot({ env: { HOME: HOME_L }, platform: 'win32', base: PB });
    const mac7 = SD7.decideSocketRoot({ env: { HOME: HOME_L }, platform: 'darwin', base: PB }), macX7 = SD7.decideSocketRoot({ env: { HOME: HOME_L, XDG_RUNTIME_DIR: XDG }, platform: 'darwin', base: PB });
    const nf7 = SD7.decideSocketRoot({ env: { HOME: HOME_L }, platform: 'linux', base: longBase }), nfWords = B.socketRootRefusal(nf7, nf7.refused);
    ok(w7.needed === false && !w7.use && Sv7.machineSocketRoot({ env: { HOME: HOME_L }, homeDir: HOME_L, platform: 'win32', base: PB }).needed === false,
      '⑦ B-ae3c: WINDOWS — no decision at all on a long home (the driver keeps no unix socket there), the keeper\'s and a paired machine\'s alike', w7);
    ok(mac7.needed === true && mac7.use === path.join(PB, `vs-ab-${uid7}`) && macX7.needed === false && Sv7.machineSocketRoot({ env: { HOME: HOME_L }, homeDir: HOME_L, platform: 'darwin', base: PB }).use === mac7.use,
      '⑦ B-ae3c: macOS — a long home with no runtime folder takes the short per-uid folder (checked, made 0700), one with a runtime folder none; the paired machine decides the same', { mac: mac7.use, macX: macX7.needed });
    ok(nf7.needed === true && nf7.fits === false && !nf7.use && /that folder itself would make a socket path of \d+ bytes/.test(String(nf7.refused)) && !fs.existsSync(nf7.dir || longBase) && /runtime folder \(XDG_RUNTIME_DIR\) or a shorter home path/.test(nfWords) && !/no restart/.test(nfWords),
      '⑦ B-ae3c: A SHORT FOLDER THAT ITSELF DOES NOT FIT — refused with its own byte count, nothing made; its words name only the ways that can work (a runtime folder, a shorter home)', { refused: nf7.refused, words: nfWords.slice(0, 200) });
    const fileBase = path.join(SB, 'afile'); fs.writeFileSync(fileBase, 'x');
    const uw7 = SD7.decideSocketRoot({ env: { HOME: HOME_L }, platform: 'linux', base: path.join(fileBase, 'b') }), uwWords = B.socketRootRefusal(uw7, uw7.refused);
    const plWords = B.socketRootRefusal({ ...uw7, refusedKind: 'planted' }, 'it is a SYMLINK, not a directory');
    ok(uw7.needed === true && uw7.fits === true && !uw7.use && uw7.refusedKind === 'unwritable' && /could not be written/.test(uwWords) && !/Putting that folder right/.test(uwWords) && /Putting that folder right/.test(plWords),
      '⑦ B-ae3c (r9636 (2)): A FOLDER THAT CANNOT BE MADE (its base not writable) — its words name the temp folder and its free space or permission, never «putting that folder right», which only a planted or foreign folder\'s words say', { kind: uw7.refusedKind, words: uwWords.slice(0, 240) });
    const dLoop = SD7.decideSocketRoot({ env: { HOME: HOME_L }, platform: 'linux', base: PB }), shortP = path.join(PB, `vs-ab-${uid7}`);
    const turnedOf = async (Smod) => { fs.rmSync(shortP, { recursive: true, force: true }); let turned = false; setImmediate(() => { turned = true; }); const r = await Smod.lookSocketRoot(dLoop); return { turned, use: r.use || null, made: fs.existsSync(shortP) }; };
    const TL7 = await turnedOf(SD7);
    ok(TL7.turned && TL7.use === shortP && TL7.made, '⑦ B-ae3c (r9635 / r9636 (4)): THE LOOK RUNS OFF THE MAIN LOOP — the loop turns while it looks, and the folder that was gone is made again', TL7);
    const sleep7 = (ms) => new Promise((r) => setTimeout(r, ms));
    // r14411 (4): the window is the suite's own wait — a look with no bound must wait it WHOLE (its red); the green answers at its bound
    const hungOf = async (Smod, windowMs = 2000) => Promise.race([Smod.lookSocketRoot(dLoop, { check: () => new Promise(() => { }), boundMs: 200 }), sleep7(windowMs).then(() => 'hung')]);
    const HG7 = await hungOf(SD7);
    ok(HG7 !== 'hung' && HG7.refusedKind === 'unanswered' && !HG7.use && /did not answer in time/.test(B.socketRootRefusal(HG7, HG7.refused)),
      '⑦ B-ae3c (r9757 (1)): NO WAIT THAT CANNOT BE WON — a look the temp folder never answers is refused by name at its bound (the temp folder did not answer), nothing kept', HG7 === 'hung' ? 'hung' : { kind: HG7.refusedKind, refused: HG7.refused });
    const DECIDE_CALL = 'decideKeeperSocket()', LOOK_CALL = '        { const looked = await lookKeeperSocket();';   // r9966 (ii): the named start's look, guarded
    const syncPin = (t) => t.split(DECIDE_CALL).length - 1 === 1 && t.indexOf(DECIDE_CALL) < t.indexOf('  function configured(r) {') && t.includes(LOOK_CALL) && t.indexOf(LOOK_CALL) < t.indexOf('      const pproxy = await profileProxyFor(p,');
    ok(syncPin(kSrc7), '⑦ B-ae3c (r9757 (4)): THE KEEPER\'s ROAD — the synchronous decision is called ONCE, at the keeper\'s creation; the named start awaits the look before its proxy', { decides: kSrc7.split(DECIDE_CALL).length - 1 });
    // THE REDS on copies of the keeper
    const R7 = await leg7(relK, 'red-release');
    ok(!R7.ready && !!R7.thrown && R7.calls.some((x) => x.bytes > 103 && x.socketDir === null),
      'RED (the release: no decision) — on the long home the driver refuses the 104-byte socket and the named profile does not start; the first ⑦ leg is red on it', { thrown: R7.thrown, bytes: R7.calls.map((x) => x.bytes) });
    const sdAlways = M7.write('src/socket-dir.js', anchored(sdSrc7, "  if (!d.needed) return d;\n  if (!d.fits)", "  d.needed = true;   /* RED: the short folder always, on any home */\n  if (!d.fits)", 'the short folder only when needed'), 'always');
    const alwaysK = M7.load('src/server/browser-keeper.js', anchored(kSrc7, DECIDE7, `  const decideKeeperSocket = () => require(${JSON.stringify(sdAlways)}).decideSocketRoot(`, 'the keeper asks the one decision'), 'always');
    const AL7 = await leg7(alwaysK, 'red-always', { home: HOME_S });
    ok(!ordinary(AL7, path.join(HOME_S, '.agent-browser')) && AL7.calls.some((x) => x.socketDir === SHORT),
      'RED (a copy that sets the short folder always) — the ordinary state is no longer the release\'s environment; the ordinary-state leg is red on it', { root: AL7.root, socketDirs: AL7.calls.map((x) => x.socketDir) });
    const keptK = M7.load('src/server/browser-keeper.js', anchored(kSrc7, "        { const looked = await lookKeeperSocket(); if (looked.refusedKind === 'unanswered') throw namedError('socket_dir_unavailable', B.socketRootRefusal(looked, looked.refused)); keeperSocket = looked; }   // 主开发 r9966 (ii): an unanswered look never replaces the held root\n        if (keeperSocket.needed && !keeperSocket.use) throw namedError(", "        if (keeperSocket.needed && !keeperSocket.use) throw namedError(   /* RED: the decision at creation kept, never looked at again */", 'the look at each named start'), 'kept');
    const AK7 = await again7(keptK, 'kept');
    ok(AK7.second.state !== 'ready' && !!AK7.second.thrown && AK7.second.thrown.code === 'socket_dir_unavailable',
      'RED (a copy that never looks again) — the folder put right, its next start is still refused; the r9530 (1) leg is red on it', AK7.second);
    const LKR7 = await look7(keptK, 'kept');
    ok(!lookedOk(LKR7) && !plantRefused(LKR7), 'RED (the same copy) — the removed folder is not made again before the driver is handed it, and the planted link is handed to the driver: both look legs are red on it', { gone: LKR7.gone, planted: LKR7.planted });
    const ephK = M7.load('src/server/browser-keeper.js', anchored(kSrc7, "      if (keeperSocket.needed) { const looked = await lookKeeperSocket(); if (looked.refusedKind === 'unanswered') throw namedError('socket_dir_unavailable', B.socketRootRefusal(looked, looked.refused)); keeperSocket = looked; }\n", "      /* RED: the ephemeral start does not look */\n", 'the ephemeral start\'s look'), 'eph');
    const EPR7 = await eph7(ephK, 'r', 'bk-0000ae3f');
    ok(!ephOk(EPR7) && EPR7.calls.some((x) => x.bytes > 103 && x.socketDir === null), 'RED (a copy whose ephemeral start does not look) — the refused root stands, the driver refuses the long socket; the ephemeral leg is red on it', EPR7);
    const sdSync = M7.load('src/socket-dir.js', anchored(sdSrc7, "check = ownedSocketDirAsync, boundMs = LOOK_MS } = {}) {", "check = (dir, o) => ownedSocketDir(dir, o), boundMs = LOOK_MS } = {}) {   /* RED: the look on the loop */", 'the look off the loop'), 'loop');
    const TLR7 = await turnedOf(sdSync);
    ok(!TLR7.turned && TLR7.made, 'RED (a copy whose look runs on the loop) — the loop does not turn while it looks; the off-the-loop leg is red on it', TLR7);
    const sdNoBound = M7.load('src/socket-dir.js', anchored(sdSrc7, "Promise.race([inflight.p, late])", "inflight.p   /* RED: no bound */", 'the look\'s bound'), 'nobound');
    const HGR7 = await hungOf(sdNoBound, 1000);   // r14411 (4): the red's window 1000 ms — five times the 200 ms bound
    ok(HGR7 === 'hung', 'RED (a look with no bound) — it waits on the silent folder for as long as it stays silent; the bounded-look leg is red on it', HGR7 === 'hung' ? 'hung' : HGR7);
    // 主开发 r9966 (iii): ONE CHECK IN FLIGHT A FOLDER — two looks of one folder while its check pends JOIN it (one threadpool slot)
    const PJn = path.join(SB, 'join'), dJoin = SD7.decideSocketRoot({ env: { HOME: HOME_L }, platform: 'linux', base: PJn });
    const joinOf = async (Smod) => { let n = 0; const hang = () => { n++; return new Promise(() => { }); }; const rs = await Promise.all([Smod.lookSocketRoot(dJoin, { check: hang, boundMs: 150 }), Smod.lookSocketRoot(dJoin, { check: hang, boundMs: 150 })]); return { n, kinds: rs.map((x) => x.refusedKind) }; };
    // the look's bound is an UNREF'd timer and a hung check holds nothing: the leg holds the loop itself while it waits
    const held7 = async (pr) => { const keep = setInterval(() => { }, 1000); try { return await pr; } finally { clearInterval(keep); } };
    const JN7 = await held7(joinOf(SD7));
    ok(JN7.n === 1 && JN7.kinds.every((k) => k === 'unanswered'), '⑦ B-ae3c (r9966 (iii)): ONE CHECK IN FLIGHT A FOLDER — a second look of a folder whose check still pends joins it (a hung temp folder holds one threadpool slot, never one more a start); each look is still refused at its own bound', JN7);
    const sdNoJoin = M7.load('src/socket-dir.js', anchored(sdSrc7, '  let inflight = PENDING.get(d.dir);', '  let inflight = null;   /* RED: every look its own check */', 'the joined look'), 'nojoin');
    const JNR7 = await held7(joinOf(sdNoJoin));
    ok(JNR7.n === 2, 'RED (every look its own check) — two starts against a hung folder hold two threads; the join leg is red on it', JNR7);
    ok(sdSrc7.includes("if (timer && typeof timer.unref === 'function') timer.unref();"), '⑦ B-ae3c (r9966 (iii)): the bound\'s timer is UNREF\'d — it never holds the hub open by itself (its line pinned)');
    ok(kSrc7.includes('`${p.host}: ${B.startSentence(B.maskSignIns(e.said))}`'), '⑦ (r9966 (iii)): the hub masks a device\'s words AGAIN where it keeps them (an older device\'s said is not masked at its end)');
    // 主开发 r9966 (ii): ON THE HUB TOO, an unanswered look never replaces the held root — a browser running under it, its record from
    // before its own root (no socketRoot), keeps it: its Stop reaches it; the start that met the stall is refused by name
    const sdHangFile = M7.write('src/socket-dir.js', anchored(anchored(sdSrc7, 'const LOOK_MS = 5000;', 'const LOOK_MS = 300;', 'the bound'), 'check = ownedSocketDirAsync, boundMs = LOOK_MS } = {}) {', 'check = (dir, o) => (globalThis.__VS_LOOK_HANG ? new Promise(() => { }) : ownedSocketDirAsync(dir, o)), boundMs = LOOK_MS } = {}) {', 'the switchable stall'), 'hang');
    const hangK = (src, tag) => M7.load('src/server/browser-keeper.js', anchored(src, "require('../socket-dir.js').lookSocketRoot(keeperSocket,", `require(${JSON.stringify(sdHangFile)}).lookSocketRoot(keeperSocket,`, 'the keeper\'s look'), 'hangk-' + tag);
    const guard7 = async (Kmod, tag) => {
      const SBH = path.join(SB, 'h' + tag), shortH = path.join(SBH, `vs-ab-${uid7}`); fs.mkdirSync(SBH, { recursive: true });
      const keyG = 'bk-0000ae4a', DG = path.join(ROOT, 'data-b-ae3c-guard-' + tag); fs.mkdirSync(DG, { recursive: true });
      const envG = await BE7.create({ dataDir: DG, homeDir: HOME_L, serverSetting: (k) => settings[k], log, socketDirBase: SBH }).envFor({ browserKey: keyG, cwd: HOME_L });
      const k7 = mk7(Kmod, 'guard-' + tag, { home: HOME_L, base: SBH, keys: [keyG] }), out = { shortH };
      try {
        await k7._facts.probeVersion();
        const pa = k7.createProfile({ label: 'B-ae3c guard A ' + tag }, { owner: { kind: 'instance', id: null } }), pb = k7.createProfile({ label: 'B-ae3c guard B ' + tag }, { owner: { kind: 'instance', id: null } });
        out.a = await start7(k7, pa);
        delete k7._reg().browsers[pa.id].socketRoot;   // a record from before its own root: its calls read the keeper's held root
        globalThis.__VS_LOOK_HANG = true;
        try {
          out.b = await start7(k7, pb);
          // the should: an EPHEMERAL start that meets the stall is refused by name too, and leaves the held root standing
          try { await k7.ensureEphemeral({ browserKey: keyG, sessionId: 'sess-b-ae3c-guard-' + tag, envPairs: envG.pairs, sessionName: 'B-ae3c guard ' + tag, variant: envG.variant }); out.e = { ready: true }; } catch (e) { out.e = { ready: false, thrown: { code: (e && e.code) || null, message: String((e && e.message) || e).slice(0, 400) } }; }
        } finally { globalThis.__VS_LOOK_HANG = false; }
        const s0 = sockLog().length;
        try { await k7.stop(pa.id); } catch (e) { out.stopErr = String(e && (e.code || e.message)); }
        out.stopCalls = sockLog().slice(s0).filter((x) => x.ns === B.sessionNameFor(pa.id)).map((x) => ({ verb: x.verb, socketDir: x.socketDir }));
      } finally { try { k7.shutdown(); } catch { } SW7.storeWriter().flushSync(); try { fs.rmSync(SBH, { recursive: true, force: true }); } catch { } }
      return out;
    };
    const guardOk = (o) => !!o.a && !!o.a.st && o.a.st.state === 'ready' && !!o.b && !!o.b.thrown && o.b.thrown.code === 'socket_dir_unavailable' && /did not answer in time/.test(o.b.thrown.message) && !!o.e && !!o.e.thrown && o.e.thrown.code === 'socket_dir_unavailable' && /did not answer in time/.test(o.e.thrown.message) && Array.isArray(o.stopCalls) && o.stopCalls.length > 0 && o.stopCalls.every((x) => x.socketDir === o.shortH);
    const GD7 = await held7(guard7(hangK(kSrc7, 'k'), 'k'));
    ok(guardOk(GD7), '⑦ B-ae3c (r9966 (ii) + its should): ON THE HUB, a look the temp folder did not answer never replaces the held root — the named start and the ephemeral start that met it are refused by name, and a running browser whose record predates its own root still has its Stop carry the short folder', GD7);
    // 主开发 r14411 (3): A RED COPY's STOP GRACE. In each red below the CLI's close is refused under the long root (that is its fact), so
    // the stand-in's daemon never ends by itself and the copy's Stop waits the product's STOP_GRACE_MS (3000 ms) whole before its
    // SIGTERM — three times 3 s of the run. The red copies (copies of the keeper already) carry the grace at 300 ms by one anchored edit;
    // their verdict reads the Stop's calls (the stand-in's socket log: a socketDir off the held root), NEVER the grace; the product's
    // constant is not touched, and the green legs' copies keep it (their Stop answers at once)
    const graceOf = (t) => anchored(t, 'const STOP_GRACE_MS = 3000;', "const STOP_GRACE_MS = 300;   /* r14411: a red copy's grace — its verdict never reads it */", 'the stop grace of a red copy');
    const noGuardSrc = anchored(kSrc7, "        { const looked = await lookKeeperSocket(); if (looked.refusedKind === 'unanswered') throw namedError('socket_dir_unavailable', B.socketRootRefusal(looked, looked.refused)); keeperSocket = looked; }", "        keeperSocket = await lookKeeperSocket();   /* RED: the unanswered look written over the held root */", 'the named start\'s guard');
    const GDR7 = await held7(guard7(hangK(graceOf(noGuardSrc), 'r'), 'r'));
    ok(!guardOk(GDR7) && Array.isArray(GDR7.stopCalls) && GDR7.stopCalls.some((x) => x.socketDir !== GDR7.shortH), 'RED (the unanswered look written over the held root) — A\'s Stop falls to the long root; the guard leg is red on it', GDR7);
    const noEphGuardSrc = anchored(kSrc7, "      if (keeperSocket.needed) { const looked = await lookKeeperSocket(); if (looked.refusedKind === 'unanswered') throw namedError('socket_dir_unavailable', B.socketRootRefusal(looked, looked.refused)); keeperSocket = looked; }\n", "      if (keeperSocket.needed) keeperSocket = await lookKeeperSocket();   /* RED: the ephemeral's unanswered look written over the held root */\n", 'the ephemeral start\'s guard');
    const GER7 = await held7(guard7(hangK(graceOf(noEphGuardSrc), 'e'), 'e'));
    ok(!guardOk(GER7) && Array.isArray(GER7.stopCalls) && GER7.stopCalls.some((x) => x.socketDir !== GER7.shortH), 'RED (the ephemeral start\'s unanswered look written over the held root) — A\'s Stop falls to the long root; the guard leg is red on it', GER7);
    ok(!syncPin(anchored(kSrc7, LOOK_CALL, '        keeperSocket = decideKeeperSocket();   /* RED: the decision on the loop at the start */\n', 'the named start\'s look')), 'RED (a keeper that decides again, synchronously, at its named start) — the keeper-road pin is red on it');
    const noKeepK = M7.load('src/server/browser-keeper.js', graceOf(anchored(kSrc7, "      if (!rr || rr.socketRoot === undefined) return opts;\n", "      return opts;   /* RED: the live root for every call */\n", 'a browser\'s own root')), 'nokeep');
    const KRR7 = await keep7(noKeepK, 'red');
    ok(!keptRoot(KRR7) && KRR7.stopCalls.some((x) => x.socketDir !== KRR7.shortK), 'RED (calls that carry the keeper\'s live root) — after the refused look, A\'s Stop falls to the long root; the keeps-its-root leg is red on it', KRR7);
    // the ORDER, read in the source (r9530 (2)): the refusal stands before the road and the display probe of the named start
    const REFUSE7 = "        if (keeperSocket.needed && !keeperSocket.use) throw namedError('socket_dir_unavailable',";
    const orderOf = (t) => { const ref = t.indexOf(REFUSE7), at = (x) => t.indexOf(x), steps = { proxy: at('      const pproxy = await profileProxyFor(p,'), engine: at('        buildEnv = await launchEngineOf(p, buildEnv.engineChoice);'), tailnet: at('      const tn = await tailnetFor(p,'), road: at('      const road = AT.launchRoad('), disp: at("      rec.display = await displays.factFor({ baseFile: machineConfigFile('machine', p.id, { read: userRead })") }; return { ref, ...steps, ok: ref > 0 && Object.values(steps).every((x) => x > ref) }; };
    const lateText = anchored(anchored(kSrc7, REFUSE7, "        if (false) throw namedError('socket_dir_unavailable',", 'the refusal before the road'), "      const lk = await clearProfileLock(p, ns, prevRec);", REFUSE7 + " B.socketRootRefusal(keeperSocket, keeperSocket.refused));   /* RED: after the probes */\n      const lk = await clearProfileLock(p, ns, prevRec);", 'the lock');
    ok(orderOf(kSrc7).ok && !orderOf(lateText).ok, '⑦ B-ae3c (r9530 (2), r9636 (1)): the named start\'s refusal stands BEFORE the proxy, the engine, the tailnet door, the road and the display probe — nothing is probed, opened or spawned before it says its door; RED (a copy refusing after them) read', { tip: orderOf(kSrc7), late: orderOf(lateText) });
  } finally { try { fs.rmSync(SB, { recursive: true, force: true }); } catch { } }
});

// ⑧ 主开发 r9806 / r9809 (B-1279): THE HUB's ONE BROWSER SOCKET BASE (src/server/mounts-plugins-wiring.js browserSocketBaseOf) — read at the
// hub's boot from ONE env name and handed to its keeper as BOTH places (the driver road's short folder base, the attach road's config
// root); honoured only when absolute and shell-safe, short enough for the keeper's names under it, and a real folder of this user, 0700,
// through no link (the socket folder module's own judge, called as it is); otherwise NOTHING is handed — today's place — with the reason.
// PRODUCTION SETS NOTHING: the oracle is the release — with the name unset the keeper is handed no place, and the release's own deciders
// (src/browser-profiles.js socketDirDecision, src/browser-attach.js attachSocketDir — unchanged by this unit) put both roads at
// /tmp/vs-ab-<uid>, exactly as before. The name never reaches an agent's or a job's environment (src/agent-env.js, the one sanitizer).
await section('⑧', async () => {
  const W8 = require('../src/server/mounts-plugins-wiring.js'), AT8 = require('../src/browser-attach.js'), AE8 = require('../src/agent-env.js');
  const N8 = W8.BROWSER_SOCKET_BASE_ENV, UID8 = process.getuid(), SB8 = scratch('ps');   // a SHORT name: a base has 18 signs at the most (row B-3f56: a start's folder carries the VibeSpace's id)
  try {
    fs.mkdirSync(SB8, { recursive: true, mode: 0o700 }); fs.chmodSync(SB8, 0o700);
    const own8 = W8.browserSocketBaseOf({ [N8]: SB8 + '/' }), unset8 = W8.browserSocketBaseOf({});
    const rel8 = W8.browserSocketBaseOf({ [N8]: 'rel/x' }), odd8 = W8.browserSocketBaseOf({ [N8]: `${SB8}/$(x)` });
    const LINK8 = scratch('pl'); fs.symlinkSync(SB8, LINK8); const link8 = W8.browserSocketBaseOf({ [N8]: LINK8 });
    const LONG8 = path.join(SB8, 'l'.repeat(60)); const long8 = W8.browserSocketBaseOf({ [N8]: LONG8 });
    const ORPH8 = path.join(SB8, 'no', 'parent'); const orph8 = W8.browserSocketBaseOf({ [N8]: ORPH8 });
    // r9983 (g): THE JUDGE ONLY LOOKS — a real folder of this user NOT at 0700 is refused by name and its mode stays as it was (never re-moded)
    const M755 = scratch('pm'); fs.mkdirSync(M755, { mode: 0o755 }); fs.chmodSync(M755, 0o755); const m755 = W8.browserSocketBaseOf({ [N8]: M755 });
    const relDrv8 = B.socketDirDecision({ names: B.KEEPER_SOCKET_NAMES, home: '/', uid: UID8 }).dir, relAtt8 = AT8.attachSocketDir({ uid: UID8, profileId: 'bp-0000a0c8' }).parent;
    const wSrc8 = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
    const both8 = wSrc8.includes('    const sockBase = hubSocketBase();\n') && wSrc8.includes('      ...(sockBase.base ? { socketDirBase: sockBase.base, attachSocketBase: sockBase.base } : {}),')
      && wSrc8.includes("browserEnvMemo = require('./browser-env').create({ ...browserEnvSocketPlace(), ")   // r9827: the third, the conversations' environment
      && W8.hubSocketBase === W8.hubSocketBase && typeof W8.hubSocketBase === 'function';
    const agent8 = AE8.agentEnv({ [N8]: SB8, PATH: '/usr/bin' });
    // r9828: the THIRD door, the conversations' browser environment — before any judgement and UNSET it is handed nothing, so its place is
    // the release's own (browser-env's default, unchanged by this unit); judged with a base at the boot, it is handed that base; ws-create
    // reads it in ONE line (a read, never a judge — no environment read there; a read that throws keeps today's place, said once)
    const BE8 = require('../src/server/browser-env.js'), beOpts8 = (d) => ({ dataDir: path.join(SB8, d), homeDir: path.join(SB8, 'h8'), serverSetting: () => undefined, log: { log() {}, warn() {}, error() {} }, env: {} });
    const place0 = W8.browserEnvSocketPlace(), be0 = BE8.create({ ...beOpts8('be0'), ...place0 });
    const saved8 = process.env[N8]; process.env[N8] = SB8; const judged8 = W8.hubSocketBase(); if (saved8 === undefined) delete process.env[N8]; else process.env[N8] = saved8;
    const place1 = W8.browserEnvSocketPlace(), be1 = BE8.create({ ...beOpts8('be1'), ...place1 });
    const wc8 = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
    // r9983 (g) / r9986: THE REMOTE ROAD keeps the release's place — browser-env's two remote reads (a paired machine's prelude, the base the
    // host rung is told) read remoteSocketDirBase, else today's socketDirBase: unset, a paired shell is handed exactly what the release
    // hands; set, the release's place too, never the hub-local folder. RED: a copy whose host rung reads the local base hands it the hub's
    const beSrc8 = fs.readFileSync(path.join(REPO, 'src/server/browser-env.js'), 'utf8');
    const REMOTE_READ8 = '    socketDirBase: B.socketDirBaseOf(remoteSocketDirBase || socketDirBase),';
    const PRELUDE_READ8 = 'remotePrelude: B.remoteBrowserPrelude({ browserKey: key, socketDirBase: remoteSocketDirBase || socketDirBase }),';
    const reads8 = beSrc8.includes(PRELUDE_READ8) && beSrc8.includes(REMOTE_READ8);
    const BEr8 = mutantCopies('browser-pin-remote-base', REPO).load('src/server/browser-env.js', anchored(anchored(beSrc8, REMOTE_READ8, '    socketDirBase: B.socketDirBaseOf(socketDirBase),', 'the planted browser environment whose host rung reads the local base'),
      PRELUDE_READ8, 'remotePrelude: B.remoteBrowserPrelude({ browserKey: key, socketDirBase }),', 'the planted browser environment whose paired prelude reads the local base'), 'local-base');
    const be1r = BEr8.create({ ...beOpts8('be1r'), ...place1 });
    // r9986 (1): WHAT A PAIRED MACHINE's SHELL IS HANDED, BY ITS BYTES — a conversation's remote prelude (envFor, remote: true): unset, exactly
    // the release's; set, the release's place too, never the hub-local folder. RED: the copy whose prelude reads the local base hands it
    const RK8 = 'bk-0000c8b1', preOf8 = async (be) => String((await be.envFor({ browserKey: RK8, integrationOn: true, remote: true })).remotePrelude || '');
    const preRel8 = B.remoteBrowserPrelude({ browserKey: RK8, socketDirBase: B.SOCKET_DIR_BASE }), pre0 = await preOf8(be0), pre1 = await preOf8(be1), pre1r = await preOf8(be1r);
    ok(reads8 && preRel8.includes(`${B.SOCKET_DIR_BASE}/vs-ab-`) && pre0 === preRel8 && pre1 === preRel8 && !pre1.includes(SB8) && pre1r !== preRel8 && pre1r.includes(`${SB8}/vs-ab-`),
      "⑧ 主开发 r9986 (1): what a paired machine's shell is handed, by its bytes — with the name unset, exactly the release's prelude; with it set, the release's place too, never the hub-local folder; RED: the copy whose prelude reads the local base hands that folder to the other machine",
      { pre0: pre0 === preRel8, pre1: pre1 === preRel8, redHandsLocal: pre1r.includes(SB8) });
    const door8 = wc8.split('\n').filter((l) => l.includes('...browserEnvSocketPlace()')), wcEnv8 = /process\.env\.VIBESPACE_BROWSER_SOCKET_BASE|browserSocketBaseOf|hubSocketBase\(/.test(wc8);
    ok(own8.base === SB8 && own8.why === null && unset8.base === null && unset8.why === null
      && rel8.base === null && /absolute, shell-safe/.test(rel8.why) && odd8.base === null
      && link8.base === null && /not a real folder/.test(link8.why) && m755.base === null && /mode 755, not 0700 — it is never re-moded/.test(m755.why) && (fs.statSync(M755).mode & 0o777) === 0o755 && long8.base === null && /too long .* bytes/.test(long8.why) && !fs.existsSync(LONG8)
      && orph8.base === null && !fs.existsSync(path.dirname(ORPH8))
      && relDrv8 === `/tmp/vs-ab-${UID8}` && relAtt8 === `/tmp/vs-ab-${UID8}` && both8 && !(N8 in agent8) && agent8.PATH === '/usr/bin'
      && JSON.stringify(place0) === '{}' && be0.socketDirBase === B.SOCKET_DIR_BASE && judged8.base === SB8 && place1.socketDirBase === SB8
      && place1.remoteSocketDirBase === B.SOCKET_DIR_BASE && be1.socketDirBase === B.SOCKET_DIR_BASE && reads8 && be1r.socketDirBase === SB8
      && door8.length === 1 && /^\s*\.\.\.browserEnvSocketPlace\(\),/.test(door8[0]) && /browserEnvSocketPlace: \(\) => require\('\.\/src\/server\/mounts-plugins-wiring\.js'\)\.browserEnvSocketPlace\(\)/.test(fs.readFileSync(path.resolve(path.dirname(new URL(import.meta.url).pathname), '../server.js'), 'utf8')) && !wcEnv8,
      `⑧ 主开发 r9806 / r9809 (B-1279): the hub's ONE browser socket base (${N8}) — honoured for a short real folder of this user (0700); refused with its reason for a relative or shell-unsafe path, a link, a folder too long for the keeper's names (never made), one whose parent is absent (never made); handed to the keeper as BOTH places and to the conversations' browser environment (r9827: all three, one judgement at boot); UNSET — production — nothing is handed and both roads keep the release's place (/tmp/vs-ab-<uid>); the name never reaches an agent's environment (the one sanitizer)`);
    // its RED: a copy that hands the keeper the name UNJUDGED (any value, no folder check) honours a link and a too-long folder
    const MK8 = mutantCopies('browser-pin-sockbase', path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'));
    const R8 = MK8.load('src/server/mounts-plugins-wiring.js', anchored(wSrc8, "  const d = B.socketDirDecision({ names: B.KEEPER_SOCKET_NAMES, home: '/', uid, base: v });", "  return { base: v, why: null };\n  const d = B.socketDirDecision({ names: B.KEEPER_SOCKET_NAMES, home: '/', uid, base: v });", 'the planted unjudged wiring'), 'unjudged');
    ok(R8.browserSocketBaseOf({ [N8]: LINK8 }).base === LINK8 && R8.browserSocketBaseOf({ [N8]: LONG8 }).base === LONG8,
      '⑧ RED (a copy that hands the name unjudged) — a link and a folder too long for the keeper\'s names are honoured; the leg above is red on it');
  } finally { for (const d of [SB8, scratch('pl'), scratch('pm')]) try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
});

// ⑨ 主开发 r9818 (6) (B-1279): A KEEPER WITH THE ONE EXPORT (scripts/lib/keeper-record-ends.mjs socketPlaces) on a home too long for its
// names decides its socket root under THE RUN's OWN short socket folder (made at the first ask: exclusive, 0700, /tmp/vs-sk-<random>),
// never the machine's shared one; both places are that folder. RED (主开发 r9983 (a)): the same keeper handed a STAND-IN for the machine's
// base (a scratch folder of the run's, where production's /tmp would stand) decides <stand-in>/vs-ab-<uid> — the machine's own folder is
// never looked at, made or re-moded by a suite, the product's check included
await section('⑨', async () => {
  const KRE9 = await import('./lib/keeper-record-ends.mjs');
  const HOME9 = path.join(ROOT, 'home9-' + 'h'.repeat(40)); fs.mkdirSync(HOME9, { recursive: true });
  const env9 = () => ({ PATH: PATH_ENV, HOME: HOME9, FAKE_AB_STATE: AB_STATE });
  const places9 = KRE9.socketPlaces(), base9 = KRE9.runSocketBaseMade(), st9 = base9 ? fs.lstatSync(base9) : null;
  const k9 = mkKeeper(new Set(), { env: env9, homeDir: HOME9, ...places9 }), r9 = k9.socketRootOf(null);
  const MB9 = scratch('pin-mb'); fs.mkdirSync(MB9, { recursive: true, mode: 0o700 });   // the stand-in for the machine's base
  const k9r = mkKeeper(new Set(), { env: env9, homeDir: HOME9, socketDirBase: MB9, attachSocketBase: MB9 }), r9r = k9r.socketRootOf(null);
  ok(/^\/tmp\/vs-sk-[A-Za-z0-9]{6}$/.test(base9 || '') && !!st9 && st9.isDirectory() && !st9.isSymbolicLink() && (st9.mode & 0o777) === 0o700
    && places9.socketDirBase === base9 && places9.attachSocketBase === base9
    && r9.socketDir === `${base9}/vs-ab-${process.getuid()}` && r9.via === 'AGENT_BROWSER_SOCKET_DIR' && fs.existsSync(r9.socketDir),
    `⑨ r9818 (6): a keeper with the one export (socketPlaces) on a long home decides its socket root under the run's OWN short socket folder (${base9}), both places that folder — never the machine's shared one`);
  ok(r9r.socketDir === `${MB9}/vs-ab-${process.getuid()}`, '⑨ RED (the same keeper handed the stand-in for the machine\'s base) — its socket root is that stand-in\'s short folder, as production\'s is the machine\'s; the leg above is red on it');
  k9.shutdown(); k9r.shutdown();
});
CUR = 'the table';   // r14411: every row of the table met ONE section call, none off it, no leg outside a section
const unmet = SECTIONS.map(([x]) => x).filter((x) => MET.get(x) !== 1), offTable = [...MET.keys()].filter((x) => !SECTIONS.some(([y]) => y === x));
ok(unmet.length === 0 && offTable.length === 0 && STRAY.length === 0, `r14411 NO LEG FALLS BETWEEN THE TWO: each of the table's ${SECTIONS.length} rows met ONE section call (${H.mine} run here, ${H.theirs} named for the twin), none off the table, no leg outside a section${unmet.length || offTable.length || STRAY.length ? ' — ' + JSON.stringify({ unmet, offTable, stray: STRAY.slice(0, 4) }) : ''}`);
CUR = null;
console.log(`the ${PART} half (r14411) — its twin: ${TWIN[PART]} · its sections, ms: ${SPENT.join(' · ')}`);
reapAll();
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
