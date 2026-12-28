#!/usr/bin/env node
// lane browser-resource-care (B-afeb): memory pressure reaches the owner (ONE For-you item per episode naming who started
// each top process group, self-resolving), a conversation's own Chrome is told, a browser VibeSpace launches keeps its
// daemon scratch off the RAM-backed /tmp, and a profile's disk budget is a reported verdict. PURE tables + one stubbed
// watch run + a patched-copy control (a step that files per sample must read RED here). ⑦ ⑧ (row B-0bb2) = the saying half: what
// the system ended for memory is said in the episode's one item, and to the agent whose program is gone — over a planted tree, a
// planted process table and the real store.
import './scratch.mjs';
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { verdictOf, gateOf } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MP = require(path.join(ROOT, 'src/memory-pressure.js'));
let pass = 0, fail = 0;
const ok = (c, m) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; } else { fail++; console.log('  ✗ ' + m); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const G = 2 ** 30;

console.log('① the episode (on ≥ 90 %, off < 80 %, ONE open per episode, self-resolve)');
const drive = (step, pcts) => { let st = null, opens = 0, closes = 0; for (const p of pcts) { const r = step(st, { used: p * G, limit: 100 * G, at: 1 }); st = r.state; opens += r.open ? 1 : 0; closes += r.close ? 1 : 0; } return { opens, closes, st }; };
const SEQ = [50, 91, 95, 99, 92, 85, 81, 90, 79, 70, 93, 60];
const real = drive(MP.pressureStep, SEQ);
ok(real.opens === 2 && real.closes === 2, `two episodes in ${SEQ.join(',')} → 2 opens / 2 closes (got ${real.opens}/${real.closes})`);
ok(drive(MP.pressureStep, [95, 95, 95, 95]).opens === 1, 'a held 95 % files ONE item');
ok(drive(MP.pressureStep, [95, 85, 95]).opens === 1, '85 % (between off and on) does not end the episode');
ok(drive(MP.pressureStep, [89.9, 80, 89]).opens === 0, 'below 90 % never opens');
ok(MP.pressureStep(null, { used: 5, limit: 0 }).open === false, 'a sample without a limit changes nothing');
ok(drive(MP.pressureStep, [95]).st.episode === 1 && drive(MP.pressureStep, [95, 70, 95]).st.episode === 2, 'episodes are counted');
// CONTROL: a patched copy that files per sample over the line must read RED by the same judge
const src = fs.readFileSync(path.join(ROOT, 'src/memory-pressure.js'), 'utf8');
const mutSrc = editAnchor(src, 'if (!s.on && pct >= ON_PCT)', 'if (pct >= ON_PCT)', "src/memory-pressure.js");
ok(mutSrc !== src, 'control: the patch applied');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-mp-'));
try {
  fs.writeFileSync(path.join(dir, 'mp.js'), mutSrc);
  const MUT = require(path.join(dir, 'mp.js'));
  const m = drive(MUT.pressureStep, SEQ);
  ok(m.opens > 2, `CONTROL red: a per-sample filer opens ${m.opens} items on the same sequence (the judge above wants 2)`);
} finally { fs.rmSync(dir, { recursive: true, force: true }); }

console.log('② attribution (keeper mark / wrapper chain / job pid / app / own Chrome / unknown)');
const MB = 2 ** 20;
const P = (pid, ppid, mb, comm, args) => ({ pid, ppid, pss: mb * MB, comm, args });
const procs = [
  P(1, 0, 10, 'systemd', '/sbin/init'),
  P(100, 1, 50, 'node', 'node pty-wrapper.js'), P(101, 100, 300, 'claude', 'claude'), P(102, 101, 5, 'bash', 'bash -c x'),
  P(103, 102, 900, 'chrome', '/opt/google/chrome/chrome --headless=new --remote-debugging-port=9333 --user-data-dir=/tmp/cdp-prof-1'),
  P(104, 103, 1500, 'chrome', '/opt/google/chrome/chrome --type=renderer'),
  P(200, 1, 20, 'agent-browser', 'agent-browser daemon'), P(201, 200, 700, 'chrome', '/opt/google/chrome/chrome --vibespace-keeper=p-work --remote-debugging-port=0'),
  P(202, 201, 1200, 'chrome', '/opt/google/chrome/chrome --type=renderer'),
  P(300, 1, 400, 'python3', 'python3 batch.py'), P(301, 300, 100, 'python3', 'python3 worker'),
  P(400, 1, 250, 'libreoffice', 'soffice'),
  P(500, 1, 3000, 'wechat', '/opt/wechat/wechat'), P(501, 500, 10, 'wechat', 'helper'),
  P(600, 100, 40, 'chrome', '/opt/google/chrome/chrome --remote-debugging-port=9222 --vibespace-keeper=eph-key'),
];
const groups = MP.attribute(procs, { sessions: [{ pid: 100, name: 'refactor-lane' }], jobs: [{ pid: 300, name: 'nightly-batch' }], apps: [{ pid: 400, name: 'LibreOffice' }], keepers: { 'p-work': { label: 'Work', holders: ['research-chat'] } } });
const by = Object.fromEntries(groups.map((g) => [g.key, g]));
ok(gateOf(by['unknown:500']) && by['unknown:500'].pss === 3010 * MB && groups[0].key === 'unknown:500', 'an unknown tree is one group by its root, largest first');
ok(gateOf(by['own:refactor-lane']) && by['own:refactor-lane'].pss === 2400 * MB && by['own:refactor-lane'].chromes.join() === '103' && by['own:refactor-lane'].dirs[0] === '/tmp/cdp-prof-1', "a debugging-port Chrome without the mark under a wrapper = that conversation's own Chrome (renderers included)");
ok(gateOf(by['session:refactor-lane']) && by['session:refactor-lane'].pss === 355 * MB, "the conversation's own tree (wrapper + CLI + shell) is its session group");
ok(gateOf(by['keeper:p-work']) && by['keeper:p-work'].pss === 1900 * MB && by['keeper:p-work'].holders[0] === 'research-chat', 'a keeper-marked Chrome + its renderers = the profile with its holders');
ok(gateOf(by['keeper:eph-key']) && !by['own:refactor-lane'].chromes.includes(600), 'a keeper-marked Chrome under a wrapper is the keeper\'s, never "own"');
ok(gateOf(by['job:nightly-batch']) && by['job:nightly-batch'].pss === 500 * MB, 'a Background Work job = its pid tree');
ok(gateOf(by['app:LibreOffice']) && by['app:LibreOffice'].n === 1, 'a desktop app = its row');
ok(groups.reduce((a, g) => a + g.n, 0) === procs.length, 'every process lands in exactly one group');
ok(gateOf(MP.isOwnChromeRoot(procs[4])) && !MP.isOwnChromeRoot(procs[5]) && !MP.isOwnChromeRoot(procs[7]), 'own-Chrome root: browser process only, never a renderer or a keeper mark');

console.log('③ the words (bounds, every key worded in zh/ja)');
const item = MP.pressureItem({ pct: 95.4, used: 58 * G, limit: 61 * G, groups, tmpfs: { mount: '/tmp', used: 38.8 * G, size: 61.3 * G }, roots: [{ path: '/tmp/agent-browser-chrome-*', bytes: 8.9 * G }] });
ok(verdictOf(item.text.startsWith('Memory is 95% full (58.0 of 61.0 GB) — the most is held by a process VibeSpace did not start: wechat (500)')), 'text: percent, GB, the largest holder: ' + item.text);
ok(item.text.length <= MP.TEXT_MAX && item.detail.length <= MP.DETAIL_MAX, 'user-todos bounds');
ok(gateOf(/Chrome started by refactor-lane outside vibespace-browser/.test(item.detail)) && gateOf(/the agent browser "Work" \(used by research-chat\)/.test(item.detail)) && verdictOf(/the Background Work job nightly-batch/.test(item.detail)), 'detail names who started each group');
ok(gateOf(/\/tmp is in RAM: 38\.8 of 61\.3 GB used/.test(item.detail)) && verdictOf(/8\.9 GB · \/tmp\/agent-browser-chrome-\*/.test(item.detail)), 'detail: the RAM-backed /tmp and its largest roots');
ok(item.detail.split('\n').filter((l) => / · .* · \d+ process/.test(l)).length === MP.TOP_GROUPS, 'top 5 groups only');
const long = MP.pressureItem({ pct: 99, used: G, limit: G, groups: [{ kind: 'session', name: 'x'.repeat(900), pss: G, n: 1 }] });
ok(long.text.length === MP.TEXT_MAX, 'an over-long name is cut at the text bound');
const ZH = require(path.join(ROOT, 'src/lib/i18n-zh.js')), JA = require(path.join(ROOT, 'src/lib/i18n-ja.js'));
const dict = (m) => (m && m.default) || m;
const keys = [item.i18n.text.key, ...item.i18n.detail.map((r) => r.key).filter((k) => !k.startsWith('- {size} GB')), ...groups.map((g) => MP.whoOf(g).key), require(path.join(ROOT, 'src/inbox-origin.js')).ORIGIN_LABELS.server];
const zh = dict(ZH), ja = dict(JA);
const flat = (d) => (d && typeof d === 'object' && !Array.isArray(d) ? (d.strings || d) : {});
const miss = keys.filter((k) => !(k in flat(zh)) || !(k in flat(ja)));
ok(miss.length === 0, 'every key has zh + ja: missing ' + miss.join(' | '));
// B-6ae9 (主开发 r10202 (5), (6)): THE ITEM's ONE NEW LINE — the cache the system takes back, not counted (its size now; r10277 (3): «cache») — and the
// group's OWN two facts beside the ONE trigger, each only when it was read: a fact not read is LEFT OUT, never said as nought. RED: a
// copy that says an unread kill count as nought
const facts2 = MP.pressureItem({ pct: 92, used: 9 * G, limit: 10 * G, groups, back: 6 * G, facts: { stallPct10: 3.5, kills: 0 } });
const facts0 = MP.pressureItem({ pct: 92, used: 9 * G, limit: 10 * G, groups, back: 6 * G, facts: {} });
const lines2 = facts2.detail.split('\n'), keys2 = facts2.i18n.detail.map((r) => r.key);
ok(lines2.includes('Cache the system takes back is not counted (6.0 GB now).') && lines2.includes('Memory pressure now: some work waited for memory 3.5% of the last 10 seconds.') && lines2.includes('Processes the kernel killed for memory since the container started: 0.'),
  'B-6ae9: the item says the cache the system takes back (not counted, its size) and the group\'s two facts as read (a read nought is a fact)', lines2.slice(-6));
ok(facts0.detail.includes('Cache the system takes back is not counted') && !/Memory pressure now|Processes the kernel killed/.test(facts0.detail), 'B-6ae9: facts NOT read are left out of the item — never said as nought', facts0.detail.split('\n').slice(-4));
const newKeys = keys2.filter((k) => /Cache the system takes back|Memory pressure now|Processes the kernel killed/.test(k));
ok(newKeys.length === 3 && newKeys.every((k) => k in flat(zh) && k in flat(ja)), 'B-6ae9: the three new lines have zh + ja', newKeys);
const mutFacts = editAnchor(src, '  if (facts && Number.isFinite(facts.kills)) {', '  if (facts) {', "src/memory-pressure.js");
const dirF = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-mp-facts-'));
try {
  fs.writeFileSync(path.join(dirF, 'mp.js'), editAnchor(mutFacts, 'killed for memory since the container started: ${facts.kills}.`', 'killed for memory since the container started: ${facts.kills || 0}.`', "src/memory-pressure.js"));
  const MUTF = require(path.join(dirF, 'mp.js'));
  const red = MUTF.pressureItem({ pct: 92, used: 9 * G, limit: 10 * G, groups, back: 6 * G, facts: {} });
  ok(/Processes the kernel killed for memory since the container started: 0\./.test(red.detail), 'RED (an unread kill count said as nought, in a copy): the item claims no kill it never read (the law above bites)');
} finally { fs.rmSync(dirF, { recursive: true, force: true }); }
const told = MP.ownChromeNotice({ count: 3, dirs: ['/tmp/cdp-prof-1'], tmpfsDirs: ['/tmp/cdp-prof-1'], bytes: 2.5 * G });
ok(told === 'You started 3 Chrome processes outside vibespace-browser (profile dirs on tmpfs: /tmp/cdp-prof-1, 2.5 GB). Use vibespace-browser (it keeps profiles off RAM and reports their size); if you must run your own, give it --user-data-dir under your cwd.', 'the told line: ' + told);
ok(verdictOf(MP.renderOwnChromeNotice({ text: told }).startsWith('<system-reminder>\nYou started 3')), 'rendered as a system reminder');
const SS = require(path.join(ROOT, 'src/session-status.js'));
ok(verdictOf(SS.NOTICE_KINDS.includes(MP.NOTICE_KIND)), 'session-status renders the browser-own-chrome kind');
ok(require(path.join(ROOT, 'src/inbox-origin.js')).normalizeOrigin('server') === 'server', "inbox origin 'server' is in the closed set");

console.log('④ the disk budget (reported, never a stop)');
const RG = require(path.join(ROOT, 'src/runaway-guard.js'));
const L = require(path.join(ROOT, 'src/keeper-limits.js'));
ok(L.BROWSER_DISK_BYTES === 2 * G, 'BROWSER_DISK_BYTES = 2 GiB');
const over = RG.diskVerdict(2.4 * G), under = RG.diskVerdict(0.3 * G);
ok(gateOf(over.over) && over.overKind === 'disk' && RG.diskLine(over) === 'profile 2.4 GB of 2 GiB — the cache can be cleared', 'over: ' + RG.diskLine(over));
ok(!under.over && gateOf(under.clear) && RG.diskLine(under) === 'profile 0.3 GB of 2 GiB', 'under: ' + RG.diskLine(under));
ok(RG.diskVerdict(NaN).over === null && RG.diskLine(RG.diskVerdict(NaN)) === '', 'unmeasured: no verdict, no line');
const t1 = RG.reportTransition(null, over, { now: 1 }), t2 = RG.reportTransition(t1.state, over, { now: 2 });
ok(gateOf(t1.fire) && !t2.fire, 'the report floor applies: one report per crossing');

console.log('⑤ the daemon TMPDIR (every launching path under data/, never /tmp)');
const V = require(path.join(ROOT, 'src/browser-verbs.js'));
const built = V.childEnv({ TMPDIR: '/tmp', PATH: '/bin' }, { spawnEnv: [], tmpDir: '/srv/data/browser-env/tmp' });
ok(built.env.TMPDIR === '/srv/data/browser-env/tmp', 'vibespace-browser: the answer\'s tmpDir becomes the child\'s TMPDIR');
ok(V.childEnv({ TMPDIR: '/tmp' }, { spawnEnv: [] }).env.TMPDIR === '/tmp' && V.childEnv({ TMPDIR: '/tmp' }, { spawnEnv: [], tmpDir: 'rel/x' }).env.TMPDIR === '/tmp', 'no / a relative tmpDir: the shell\'s stands');
const F = require(path.join(ROOT, 'src/browser-facts.js'));
const seen = [];
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-mp-rt-'));
try {
  const rt = F.createBrowserRuntime({ cmd: 'ab-stub', env: { PATH: '/bin', TMPDIR: '/tmp' }, daemonCwd: scratch, tmpDir: () => path.join(scratch, 'data/browser-env/tmp'), execFileImpl: (bin, args, opts, cb) => { seen.push(opts.env.TMPDIR); cb(null, '{"success":true,"data":{}}', ''); } });
  await rt.info('vs-x');
  ok(seen[0] === path.join(scratch, 'data/browser-env/tmp'), 'keeper runtime: every CLI call carries the data/ TMPDIR (got ' + seen[0] + ')');
  const BE = require(path.join(ROOT, 'src/server/browser-env.js'));
  const be = BE.create({ dataDir: path.join(scratch, 'data'), log: { log() {}, warn() {} } });
  const td = be.tmpDir();
  ok(td === path.join(scratch, 'data/browser-env/tmp') && be.TMP_DIR === td && (fs.statSync(td).mode & 0o777) === 0o700, 'browser-env: TMP_DIR under data/browser-env, made 0700');
  const RS = fs.readFileSync(path.join(ROOT, 'src/routes/browser.js'), 'utf8');
  ok(verdictOf(/out\.tmpDir = t;/.test(RS)), '/resolve names tmpDir for a local session (envBasis)');
  const KS = fs.readFileSync(path.join(ROOT, 'src/server/browser-keeper.js'), 'utf8');
  ok(gateOf(/createBrowserRuntime\(\{ env: rtEnv, log, pinned: pinnedCli, tmpDir: daemonTmp, socketDir: \(\) => keeperSocket\.use \|\| null \}\)/.test(KS)) && verdictOf(KS.includes('F.makeBrowserTmpDir({ dataDir, log })')), "the keeper hands its runtime the TMPDIR verdict (data/browser-env/tmp while Chrome's socket fits — test-browser-tmpdir)");
} finally { fs.rmSync(scratch, { recursive: true, force: true }); }

console.log('⑥ the watch (one item per episode, self-resolve; the own-Chrome tell)');
const W = require(path.join(ROOT, 'src/server/memory-pressure-watch.js'));
// r10277 (4): the watch reads its group's own facts under a PLANTED root (a suite opens only what it made): pressure and kills planted
const mpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-mp-root-'));
process.on('exit', () => { try { fs.rmSync(mpRoot, { recursive: true, force: true }); } catch { } });   // the planted tree ends with the suite
fs.mkdirSync(path.join(mpRoot, 'sys/fs/cgroup'), { recursive: true });
fs.writeFileSync(path.join(mpRoot, 'sys/fs/cgroup/memory.pressure'), 'some avg10=4.00 avg60=1.00 avg300=0.50 total=1\nfull avg10=0.00 avg60=0.00 avg300=0.00 total=0\n');
fs.writeFileSync(path.join(mpRoot, 'sys/fs/cgroup/memory.events'), 'low 0\nhigh 0\nmax 3\noom 0\noom_kill 1\n');
const rootWas = process.env.VIBESPACE_SYSINFO_ROOT;
process.env.VIBESPACE_SYSINFO_ROOT = mpRoot;
const items = [], statuses = [], notices = [];
const todos = { add: (k, it) => { items.push({ k, ...it }); return { id: 'i' + items.length }; }, get: () => ({ status: 'open' }), setStatus: (id, s) => statuses.push([id, s]) };
const w = W.create({ activeSessions: new Map(), BUFFERS_DIR: '/nonexistent', getUserTodos: () => todos, getSessionStatus: () => ({ pushNotice: (...a) => notices.push(a) }), sessionStatusKey: (s, id) => id, log: { warn() {} } });
try {
  for (const p of [95, 96, 97]) w.onSample({ used: p * G, raw: (p + 2) * G, limit: 100 * G });   // r10277: the group's total 2 GB beyond the figure
  for (let i = 0; i < 200 && !items.length; i++) await new Promise((r) => setTimeout(r, 50));
  ok(items.length === 1 && items[0].origin === 'server' && items[0].k === W.INBOX_KEY && verdictOf(/^Memory is 9\d% full/.test(items[0].text)), 'three samples over the line → ONE item, origin server');
  const wl = String(items[0] && items[0].detail || '').split('\n');
  ok(wl.includes('Cache the system takes back is not counted (2.0 GB now).') && wl.includes('Memory pressure now: some work waited for memory 4% of the last 10 seconds.') && wl.includes('Processes the kernel killed for memory since the container started: 1.'),
    'r10277 (4): the item\'s size AS THE WATCH COMPUTES IT (the group\'s total beyond the figure: 2.0 GB) and the group\'s two facts the watch read under the planted root', wl.slice(-4));
  w.onSample({ used: 85 * G, limit: 100 * G }); await w.idle();   // B-0bb2: a sample's second half (the count, the item) runs after it, off the loop
  ok(statuses.length === 0, '85 %: still the same episode');
  w.onSample({ used: 70 * G, limit: 100 * G }); await w.idle();
  ok(statuses.length === 1 && statuses[0][0] === 'i1' && statuses[0][1] === 'done', 'below 80 %: the item resolves itself');
} finally { w.stop(); if (rootWas === undefined) delete process.env.VIBESPACE_SYSINFO_ROOT; else process.env.VIBESPACE_SYSINFO_ROOT = rootWas; }
console.log('⑦ the saying half (B-0bb2): what the system ended for memory is said in the one item, and stays');
const CS = require(path.join(ROOT, 'src/server/child-starter.js'));
const { UserTodoManager } = require(path.join(ROOT, 'src/user-todos.js'));
const COPY = mutantCopies('memory-pressure', ROOT);
const WATCH = 'src/server/memory-pressure-watch.js', PURE = 'src/memory-pressure.js';
const wsrc = fs.readFileSync(path.join(ROOT, WATCH), 'utf8');
/** a red copy of the watch: edits of its own text and / or of the PURE half it requires */
function redWatch(tag, { watch = [], pure = [] }) {
  let s = wsrc;
  for (const [a, b] of watch) s = editAnchor(s, a, b, WATCH);
  if (pure.length) {
    let p = src;
    for (const [a, b] of pure) p = editAnchor(p, a, b, PURE);
    s = editAnchor(s, "require('../memory-pressure.js')", `require(${JSON.stringify(COPY.write(PURE, p, tag + '-pure'))})`, WATCH);
  }
  return COPY.load(WATCH, s, tag);
}
const scratchDirs = [];
process.on('exit', () => { for (const d of scratchDirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } });
const mk = (name) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), name)); scratchDirs.push(d); return d; };
const PIDS = 5000000;   // above the kernel's largest pid (4194304): no read of a planted pid can ever open a real process
const T0 = Date.UTC(2026, 11, 22, 3, 10, 20), SAMPLE_MS = 45 * 1000;
/** For you's real store on a clock of its own; `held`: its file cannot be read (a folder stands there) until `read()` */
const world = ({ held = false } = {}) => {
  const clock = { t: T0 }, dataDir = mk('vs-mp-store-'), f = path.join(dataDir, 'user-todos.json');
  if (held) fs.mkdirSync(f);
  const store = new UserTodoManager({ dataDir, expirySweepMs: 0, now: () => clock.t, unreadRetry: { firstMs: 60_000, maxMs: 60_000 } });
  return { clock, store, read: async (items = []) => { fs.rmdirSync(f); fs.writeFileSync(f, JSON.stringify({ items })); return store.readAgain(); },
    waits: () => store._readWaiters.filter((w) => w.step === 'the memory notice').length };   // this notice's own waits (the watch door waits there too)
};
/** ONE START OF THE WATCH over a planted /proc + /sys, a planted `ps` (the starter's seam) and the real For-you store: `run(S)` drives it */
async function scene(Watch, run, { cg = '0::/unit\n', countFile = 'sys/fs/cgroup/unit/memory.events', sessions = [['s-a', 'Build', 100]], goingMs = 5, on = world() } = {}) {
  const root = mk('vs-mp-kills-'), table = new Map(), lines = [], was = process.env.VIBESPACE_SYSINFO_ROOT;
  const put = (rel, text) => { const f = path.join(root, rel); if (text === null) { fs.rmSync(f, { recursive: true, force: true }); return; } fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
  const S = {
    put, lines, notes: [], other: [], ps: 0, held: null, onPs: null, onWait: null, broken: false, statusHeld: false, live: new Map(sessions.map(([id, name, n, key]) => [id, { name, key: key || id, _childPid: PIDS + n }])),
    kills: (n) => put(countFile, n === null ? null : `low 0\nhigh 0\nmax 9\noom 0\noom_kill ${n}\n`),
    /** process `n` under `parent` (null = init), `gbs` GB resident; `start` its start time, `at` its group */
    start: (n, parent, gbs, comm, { start = 700 + n, at = '0::/unit/chats\n', state = 'S', args = comm } = {}) => {
      const pid = PIDS + n, ppid = parent === null ? 1 : PIDS + parent;
      table.set(pid, { pid, ppid, kb: Math.round(gbs * 1048576), comm, args });
      put(`proc/${pid}/stat`, `${pid} (${comm}) ${state} ${ppid} ${Array(17).fill(0).join(' ')} ${start} 0\n`);
      put(`proc/${pid}/cgroup`, at);
    },
    end: (n) => { table.delete(PIDS + n); put(`proc/${PIDS + n}`, null); },
    sample: async (pct, step = SAMPLE_MS) => { on.clock.t += step; w7.onSample({ used: pct * G, raw: pct * G, limit: 100 * G }); await w7.idle(); },
    scan: () => w7.scanOwnChrome(), store: on.store,
    items: () => on.store._state.items.filter((i) => i.sessionKey === W.INBOX_KEY).sort((a, b) => a.createdAt - b.createdAt),
    /** the `n`th opening of this start is through: its item filed (the journal line is open()'s last act) */
    opened: async (n = 1) => { for (let i = 0; i < 1000 && lines.filter((l) => / memory pressure episode /.test(l)).length < n; i++) await new Promise((r) => setTimeout(r, 5)); },
    /** a conversation's wrapper and its large program, both standing */
    build: () => { S.start(100, null, 0.2, 'node'); S.start(101, 100, 40, 'next-server'); },
    /** what the one item says, for a judge */
    said: (i = S.items()[0]) => ({ n: S.items().length, status: i ? i.status : null, text: i ? i.text : '', detail: i ? i.detail : '', last: i && i.i18n && i.i18n.detail ? i.i18n.detail[i.i18n.detail.length - 1].key : null, kept: !!(i && i.facts && i.facts.memoryKept) }),
  };
  put('proc/self/cgroup', cg); S.kills(4);
  process.env.VIBESPACE_SYSINFO_ROOT = root;
  CS.setChildStarter({ stats: {}, run: async (cmd) => {
    if (cmd !== 'ps') return { started: true, code: 0, stdout: '' };
    S.ps++;
    if (S.onPs) { const f = S.onPs; S.onPs = null; f(); }
    if (S.held) await S.held;
    if (S.broken) return { started: true, code: 1, stdout: '', error: 'a planted failure' };
    return { started: true, code: 0, stdout: [...table.values()].map((p) => `${p.pid} ${p.ppid} ${p.kb} ${p.comm} ${p.args}`).join('\n') };
  } });
  const road = { pushNotice: (to, n, o) => { if (S.statusHeld) return 0; S.notes.push({ to, kind: n.kind, text: n.text, replaceKind: !!(o && o.replaceKind) }); return 1; } };
  const status = new Proxy(road, { get: (t, k) => { if (k !== 'pushNotice') S.other.push(String(k)); return t[k]; } });   // the ONE road: any other door of a conversation's status is seen
  const wait = { valueOf: () => { const f = S.onWait; S.onWait = null; if (f) f(); return goingMs; } };   // the timer asks its length as the wait begins: what `onWait` does happens after the first judgement, on no clock
  const w7 = Watch.create({ activeSessions: S.live, BUFFERS_DIR: '/nonexistent', getUserTodos: () => on.store, getSessionStatus: () => status, sessionStatusKey: (s) => s.key, log: { warn: (l) => lines.push(String(l)) }, now: () => on.clock.t, goingMs: wait });
  const alive = setInterval(() => { }, 1000);   // the watch's own waits hold no process open (unref), and no hub stands around this one
  try { return await run(S); } finally { clearInterval(alive); w7.stop(); CS.setChildStarter(null); if (was === undefined) delete process.env.VIBESPACE_SYSINFO_ROOT; else process.env.VIBESPACE_SYSINFO_ROOT = was; }
}
/** one judge over the product and over each red copy: `want(o)` must hold for the watch and fail for the copy, which shows `saw(o)` */
async function leg(name, act, want, reds, opts) {
  const o = await act(W, opts);
  ok(want(o), `${name} — ${JSON.stringify(o).slice(0, 900)}`);
  for (const [what, edits, saw] of reds) {
    const r = await act(redWatch('red-' + (++redSeq), edits), opts);
    ok(!want(r) && saw(r), `RED (${what}): the judge above must fail on this copy — ${JSON.stringify(r).slice(0, 900)}`);
  }
}
let redSeq = 0;
const NAMED = 'The system ended at least one program to free memory, between 2026-12-22 03:11 UTC and 2026-12-22 03:12 UTC — seen earlier, now gone: next-server (the conversation Build)';
const UNNAMED = 'The system ended at least one program to free memory, between 2026-12-22 03:11 UTC and 2026-12-22 03:12 UTC';
const NOT_TOLD = 'Which conversation: not known. VibeSpace reads how many programs the system ended, not which.';
const STAYS = 'VibeSpace stopped nothing. This item stays until you mark it done.', ENDS = 'VibeSpace stopped nothing. This item resolves itself when memory falls below 80%.';
const namesNobody = (o) => o.status === 'open' && o.text === UNNAMED && o.detail.startsWith(NOT_TOLD);
const namesIt = (o) => /now gone: next-server/.test(o.text);

await leg('the count rose in an episode and memory fell to 70 %: the ONE item says how many, between which two reads, which large program was seen before and is gone, and it STAYS open; the journal line carries numbers only',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(95); await S.opened(); S.end(101); S.kills(5); await S.sample(96); await S.sample(70); return { ...S.said(), journal: S.lines.join('\n') }; }),
  (o) => o.n === 1 && o.status === 'open' && o.kept && o.text === NAMED && o.last === STAYS
    && o.detail.split('\n').slice(0, 3).join('\n') === 'Seen earlier, now gone:\n- next-server, 40.0 GB · the conversation Build · last seen at 2026-12-22 03:11 UTC\nVibeSpace reads how many programs the system ended, not which: a program listed here may also have ended by itself.'
    && o.detail.includes('Memory was 95% full (95.0 of 100.0 GB) at 2026-12-22 03:11 UTC.') && o.detail.includes('- 40.2 GB (RSS) · the conversation Build · 2 processes')
    && /ended 1 program\(s\) for memory between/.test(o.journal) && !/Build|next-server|50001/.test(o.journal),
  [
    ["today's close(): the item resolves itself although a program was ended", { watch: [['|| ep.ended || !ep.id) return;', '|| !ep.id) return;']] }, (o) => o.status === 'done'],
    ['the last look is never compared: nobody is named', { pure: [['.filter((r) => stands(r) === false)', '.filter(() => false)']] }, namesNobody],
    ["a program's name in the journal", { watch: [['${gone.length} large program(s) seen before', "${gone.map((g) => g.program).join(' ')} large program(s) seen before"]] }, (o) => /next-server/.test(o.journal)],
  ]);
await leg('the count did not rise, and once was NOT READ: the item resolves itself as before and claims nothing',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(95); await S.opened(); S.kills(null); await S.sample(96); S.kills(4); await S.sample(95); await S.sample(70); return S.said(); }),
  (o) => o.n === 1 && o.status === 'done' && !o.kept && o.text.startsWith('Memory is 95% full') && !/The system ended/.test(o.text + o.detail) && o.last === ENDS,
  [['an unread count taken as nought', { pure: [['if (!Number.isInteger(n) || n < 0) return { state: state || null, rose: 0, from: null, to: null };', 'if (!Number.isInteger(n) || n < 0) n = 0;']] }, (o) => /The system ended at least 4 programs/.test(o.text)]]);
await leg('A LOWER COUNT IS A NEW BASE (the group was made again): no rise by itself, and the next one is counted from it',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(85); S.kills(2); await S.sample(85); const lower = S.items().length; S.end(101); S.kills(3); await S.sample(85); return { lower, ...S.said() }; }),
  (o) => o.lower === 0 && o.n === 1 && /^The system ended at least one program .*now gone: next-server \(the conversation Build\)$/.test(o.text),
  [['a lower count is a rise like another', { pure: [['if (!state || n < state.n) return', 'if (!state) return']] }, (o) => o.lower === 1]]);
await leg('the count rose but the large program still stands: no conversation is named, the item says so',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(95); await S.opened(); S.kills(5); await S.sample(96); return S.said(); }),
  namesNobody, [['the largest one is always named', { pure: [['.filter((r) => stands(r) === false)', '.filter(() => true)']] }, namesIt]]);
await leg('a program the system ended takes a moment to go (the count is ahead of it): it is looked at once more, then named',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(95); await S.opened(); S.kills(5); S.onWait = () => S.end(101); await S.sample(96); return S.said(); }),
  (o) => o.text === NAMED, [['judged once, at once', { watch: [['if (gone.length < rows.length) {', 'if (false) {']] }, namesNobody]]);
const TWO = { sessions: [['s-a', 'Build', 100], ['s-b', 'Build', 200]] };
await leg('one large program ended by itself just then, the one the system ended still goes: looked at once more, both are listed and the headline names none',
  (Watch) => scene(Watch, async (S) => { S.build(); S.start(200, null, 0.2, 'node'); S.start(201, 200, 2, 'cargo'); await S.sample(95); await S.opened(); S.end(201); S.kills(5); S.onWait = () => S.end(101); await S.sample(96); return S.said(); }, TWO),
  (o) => o.text === UNNAMED && /^- next-server, 40\.0 GB/m.test(o.detail) && /^- cargo, 2\.0 GB/m.test(o.detail),
  [['as many gone as the count rose by is enough: the one that ended by itself is named alone', { watch: [['if (gone.length < rows.length) {', 'if (gone.length < c.rose) {']] }, (o) => /now gone: cargo/.test(o.text)]]);
await leg('A PID IS NEVER AN IDENTITY: the same pid with another start time is another program — the first is gone',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(95); await S.opened(); S.start(101, 100, 0.01, 'sh', { start: 99999 }); S.kills(5); await S.sample(96); return S.said(); }),
  (o) => o.text === NAMED, [['the pid alone is compared', { watch: [['st !== null && st[1] === row.start && ', 'st !== null && ']] }, namesNobody]]);
await leg('ended and not yet collected by its parent (a zombie): gone',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(95); await S.opened(); S.start(101, 100, 0, 'next-server', { state: 'Z' }); S.kills(5); await S.sample(96); return S.said(); }),
  (o) => o.text === NAMED, [['a zombie stands', { watch: [['st[1] === row.start && !/^[ZX]/.test(st[0]);', 'st[1] === row.start;']] }, namesNobody]]);
await leg('its process file cannot be read: not told — never «gone»',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(95); await S.opened(); S.put(`proc/${PIDS + 101}/stat`, null); fs.mkdirSync(path.join(process.env.VIBESPACE_SYSINFO_ROOT, `proc/${PIDS + 101}/stat`)); S.kills(5); await S.sample(96); return S.said(); }),
  namesNobody, [['not told taken as gone', { pure: [['stands(r) === false', 'stands(r) !== true']] }, namesIt]]);
await leg('the count rose between two samples under 90 % (no episode): ONE item of the same kind, and it stays',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(85); S.end(101); S.kills(5); await S.sample(84); await S.sample(60); return { ...S.said(), key: (S.items()[0] || {}).itemKey || '' }; }),
  (o) => o.n === 1 && o.status === 'open' && o.kept && o.text === NAMED && o.key === `ended:${T0 + 2 * SAMPLE_MS}`,
  [['the count is read inside an episode only', { watch: [['if (counting) return { rose: 0, read: false };', 'if (counting || !episode) return { rose: 0, read: false };']] }, (o) => o.n === 0]]);
await leg('memory fell while the item was still being read together (a machine that keeps no count): it is filed and ends resolved',
  (Watch) => scene(Watch, async (S) => { S.build(); S.kills(null); let go; S.held = new Promise((r) => { go = r; }); await S.sample(95); await S.sample(70); const early = S.items().length; go(); await S.opened(); return { early, ...S.said() }; }),
  (o) => o.early === 0 && o.n === 1 && o.status === 'done', [["today's order: close() found no item", { watch: [['    settle(ep);   // B-0bb2', '    // B-0bb2']] }, (o) => o.status === 'open']]);
await leg('two conversations with one name stay two, by id: both programs gone ⇒ the headline names none, the lines list both',
  (Watch) => scene(Watch, async (S) => { S.build(); S.start(200, null, 0.2, 'node'); S.start(201, 200, 30, 'cargo'); await S.sample(95); await S.opened(); S.end(101); S.end(201); S.kills(6); await S.sample(96); return S.said(); }, TWO),
  (o) => o.text === UNNAMED.replace('at least one program', 'at least 2 programs') && /^- next-server, 40\.0 GB · the conversation Build/m.test(o.detail) && /^- cargo, 30\.0 GB · the conversation Build/m.test(o.detail),
  [['keyed by the name: the two are one, and the headline names it', { pure: [["key: 'session:' + (id || name), name, id }", "key: 'session:' + name, name, id }"]] }, namesIt]]);
await leg('a program that ended by itself BEFORE the count rose is no part of that rise (the look between them read no table)',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(85); S.end(101); S.broken = true; await S.sample(85); S.kills(5); await S.sample(85); return S.said(); }),
  (o) => o.n === 1 && !/now gone/.test(o.text) && o.detail.startsWith(NOT_TOLD), [['the last look is kept as it was', { watch: [['seen = high && seen ? seen.filter((row) => stands(row) !== false) : null;', 'seen = high ? seen : null;']] }, namesIt]]);
await leg("a program outside the hub's own group (a job in its own scope) is not one the count sees: it is never named",
  (Watch) => scene(Watch, async (S) => { S.start(100, null, 0.2, 'node'); S.start(101, 100, 40, 'next-server', { at: '0::/jobs/one.scope\n' }); await S.sample(95); await S.opened(); S.end(101); S.kills(5); await S.sample(96); return S.said(); }),
  namesNobody, [['its group is not asked', { watch: [['kills.holds(await textOf(`${sysRoot()}/proc/${row.pid}/cgroup`)) !== true', 'false']] }, namesIt]]);
await leg('the count rose WHILE the look was read: it is read again after the look, and judged by the look before it too',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(85); S.onPs = () => { S.end(101); S.kills(5); }; await S.sample(85); return S.said(); }),
  (o) => o.n === 1 && namesIt(o), [['this look alone', { watch: [['[...(seen || []), ...rows]', 'rows']] }, (o) => o.n === 1 && !namesIt(o)]]);
await leg('with no episode open a rise within half an hour is told in the SAME item, a later one in its own',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(85); S.end(101); S.kills(5); await S.sample(85); S.start(102, 100, 20, 'cargo'); await S.sample(85); S.end(102); S.kills(6); await S.sample(85); const first = S.said(); S.start(103, 100, 20, 'webpack'); await S.sample(85); S.end(103); S.kills(7); await S.sample(85, 31 * 60 * 1000); return { first: first.text, n: S.items().length, detail: first.detail, second: S.said(S.items()[1]).text }; }),
  (o) => o.n === 2 && o.first === 'The system ended at least 2 programs to free memory, between 2026-12-22 03:11 UTC and 2026-12-22 03:14 UTC — seen earlier, now gone: next-server (the conversation Build)' && /^- cargo, 20\.0 GB/m.test(o.detail) && /^The system ended at least one program .*now gone: webpack \(the conversation Build\)$/.test(o.second),
  [['every rise in its own item', { watch: [['const JOIN_MS = 30 * 60 * 1000;', 'const JOIN_MS = 0;']] }, (o) => o.n === 3]]);
await leg('… and when the count could NOT be read after that look, what went meanwhile is still judged at the next rise',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(85); S.onPs = () => { S.end(101); S.kills(null); }; await S.sample(85); S.kills(5); await S.sample(85); return S.said(); }),
  (o) => o.n === 1 && namesIt(o), [['the look alone is remembered', { watch: [['seen = c.read ? rows : both;', 'seen = rows;']] }, (o) => o.n === 1 && !namesIt(o)]]);
{ // the bound on a look: the product's 30 s for every look but the one held here (its timer asks its length as it is set)
  const wedged = (Watch, wait) => scene(Watch, async (S) => {
    S.build(); await S.sample(85);
    let go, t = null; S.held = new Promise((r) => { go = r; }); globalThis.lookHeld = true;
    const sample = S.sample(85), home = await Promise.race([sample.then(() => 'home'), new Promise((r) => { t = setTimeout(() => r('hung'), wait); })]);
    clearTimeout(t); globalThis.lookHeld = false;
    if (home === 'home') { S.end(101); S.kills(5); await S.sample(85); }
    go(); await sample;
    return { home, ...S.said() };
  });
  const BOUND = ['const LOOK_BOUND_MS = 30 * 1000;', 'const LOOK_BOUND_MS = { valueOf: () => (globalThis.lookHeld ? 1 : 30 * 1000) };'];
  const o = await wedged(redWatch('bound', { watch: [BOUND] }), 10000);
  ok(o.home === 'home' && namesIt(o), `a look that does not come home holds no sample past its bound, is no look, and the one before it still counts — ${JSON.stringify(o).slice(0, 400)}`);
  const r = await wedged(redWatch('no-bound', { watch: [BOUND, ['const rows = await within(p, LOOK_BOUND_MS);', 'const rows = await p;']] }), 300);
  ok(r.home === 'hung', 'RED (no bound on the look): the samples wait for it');
}
// THE DRIVE WITH THE SIDE FILES DOES NOT ANSWER (row B-e5ba): each call that stands there holds one of the hub's thirty-two threads
await leg('five scans over a drive that does not answer: one read stands there, not one a scan; it answers, and the next scan reads again',
  (Watch) => scene(Watch, async (S) => {
    const real = fs.promises.readFile, waits = []; let away = true, asked = 0;
    fs.promises.readFile = function (p, ...a) { if (!String(p).startsWith('/nonexistent/')) return real.call(this, p, ...a); asked++; return away ? new Promise((_, no) => { waits.push(() => no(Object.assign(new Error('x'), { code: 'ENOENT' }))); }) : Promise.reject(Object.assign(new Error('x'), { code: 'ENOENT' })); };
    try {
      S.start(100, null, 0.2, 'node'); const scans = [1, 2, 3, 4, 5].map(() => S.scan()); for (let i = 0; i < 50 && !waits.length; i++) await new Promise((r) => setTimeout(r, 2)); await new Promise((r) => setTimeout(r, 20));
      const stood = waits.length; away = false; for (const w of waits) w(); await Promise.all(scans); const was = asked; await S.scan(); return { stood, after: asked - was };
    } finally { fs.promises.readFile = real; }
  }),
  (o) => o.stood === 1 && o.after === 1, [['a scan beside each scan', { watch: [['function scanOwnChrome() { return scanning || (scanning = scanOnce().finally(() => { scanning = null; })); }', 'function scanOwnChrome() { return scanOnce(); }']] }, (o) => o.stood === 5]]);
// FOR YOU's OWN STATE: its list not read yet · an item its person ended or cleared · many items that stay
await leg('the count rose while For you could not read its list: the item is filed ONCE, at its read, with all it says',
  async (Watch) => { const on = world({ held: true }); return scene(Watch, async (S) => { S.build(); await S.sample(95); await S.opened(); S.end(101); S.kills(5); await S.sample(96); await S.sample(70); const before = S.items().length, waits = on.waits(); await on.read(); return { before, waits, ...S.said(), journal: S.lines.join('\n') }; }, { on }); },
  (o) => o.before === 0 && o.waits === 1 && o.n === 1 && o.status === 'open' && o.kept && o.text === NAMED && /For-you item waits for its list to be read/.test(o.journal),
  [
    ['filed at once: refused, and never said', { watch: [['if (heldUnread(todos)) {', 'if (false) {']] }, (o) => o.n === 0],
    ['one more wait at every filing', { watch: [['if (!ep.waits) {', 'if (true) {']] }, (o) => o.waits > 1],
  ]);
await leg('… memory rose and fell while it could not, and nothing was ended: nothing is filed at the read',
  async (Watch) => { const on = world({ held: true }); return scene(Watch, async (S) => { S.build(); await S.sample(95); await S.opened(); await S.sample(70); const waits = on.waits(); await on.read(); return { waits, n: S.items().length }; }, { on }); },
  (o) => o.waits === 1 && o.n === 0, [['filed at the read whatever happened since', { watch: [['if (!ep.over || ep.ended) file(ep);', 'file(ep);']] }, (o) => o.n === 1]]);
await leg('its person marked it done while the episode was still being read together: it stays done',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(85); let go; S.held = new Promise((r) => { go = r; }); S.end(101); S.kills(5); const sample = S.sample(95); for (let i = 0; i < 1000 && !S.items().length; i++) await new Promise((r) => setTimeout(r, 5)); const first = S.said(); S.store.setStatus(S.items()[0].id, 'done', 'user'); go(); await sample; await S.opened(); return { first: first.text, n: S.items().length, status: S.said().status }; }),
  (o) => namesIt({ text: o.first }) && o.n === 1 && o.status === 'done', [['filed again over it', { watch: [['if (writable(ep)) file(ep);', 'file(ep);']] }, (o) => o.status === 'open']]);
/** its person ends the item of a rise (`by`), in an episode and with none open; then another program is ended */
const overThenRise = (by) => async (Watch) => {
  const out = [];
  for (const pct of [95, 85]) out.push(await scene(Watch, async (S) => { S.build(); await S.sample(pct); if (pct === 95) await S.opened(); S.end(101); S.kills(5); await S.sample(pct); const first = S.items()[0].id; by(S.store, first); S.start(102, 100, 20, 'cargo'); await S.sample(pct); S.end(102); S.kills(6); await S.sample(pct); const next = S.items().filter((i) => i.id !== first), was = S.store.get(first); return { n: next.length, text: next.map((i) => i.text).join(), again: next.some((i) => /next-server/.test(JSON.stringify(i))), first: `${was.status} ${was.text === NAMED}` }; }));
  return out;
};
const ALONE = /^The system ended at least one program .*now gone: cargo \(the conversation Build\)$/;
const WRITABLE = "const writable = (ep) => [null, 'open'].includes(standing(ep));";
await leg('an item its person CLEARED (in an episode, and with none open): a later rise is an item of its own and says nothing of the first', overThenRise((store, id) => store.clearItems([id])),
  (o) => o.length === 2 && o.every((x) => x.n === 1 && !x.again && ALONE.test(x.text)),
  [['said again from the hub\'s memory', { watch: [[WRITABLE, WRITABLE.replace('[null,', "[null, 'cleared',")]] }, (o) => o.every((x) => x.again)]]);
await leg('an item its person marked DONE is over too: the next rise is an item of its own with that rise alone, and the first stays done, word for word', overThenRise((store, id) => store.setStatus(id, 'done', 'user')),
  (o) => o.length === 2 && o.every((x) => x.n === 1 && !x.again && ALONE.test(x.text) && x.first === 'done true'),
  [['the done one is opened again with both', { watch: [[WRITABLE, WRITABLE.replace('[null,', "[null, 'done',")]] }, (o) => o.every((x) => x.n === 0 && x.first === 'open false')]]);
const statusesOf = (S) => S.items().map((i) => i.status).join();
/** its person clears the item (four ways it may stand), a sample at `pct`, then one at 70 % */
const clearedThenFell = async (Watch) => {
  const out = {};
  for (const [what, pct, ended, again] of [['nothing ended', 95, false, false], ['ended', 95, true, false], ['ended, then a rise', 95, true, true], ['no episode', 85, true, false]]) {
    out[what] = await scene(Watch, async (S) => {
      S.build(); await S.sample(pct); if (pct === 95) await S.opened();
      if (ended) { S.end(101); S.kills(5); await S.sample(pct); }
      S.store.clearItems([S.items()[0].id]);
      if (again) { S.start(102, 100, 20, 'cargo'); await S.sample(pct); S.end(102); S.kills(6); }
      await S.sample(pct); const high = statusesOf(S);
      await S.sample(70); return `${high} > ${statusesOf(S)}`;
    });
  }
  return out;
};
await leg('an item whose words its person CLEARED is resolved when memory falls under 80 %, whatever it said, or as the next is filed — and the rise after it stays', clearedThenFell,
  (o) => o['nothing ended'] === 'open > done' && o.ended === 'open > done' && o['ended, then a rise'] === 'done,open > done,open' && o['no episode'] === 'open > done',
  [
    ['asked by its record alone: «cleared» is not «open», nobody ends it', { watch: [['if (!high) endLoose();', '']] }, (o) => ['nothing ended', 'ended', 'no episode'].every((k) => o[k] === 'open > open')],
    ["an earlier start's alone", { watch: [['if (!i.clearedAt && (!first || stays(i))) continue;', 'if (!first || stays(i)) continue;']] }, (o) => Object.values(o).every((x) => !/done/.test(x))],
  ]);
await leg('an item that resolved itself and that its person opened again by hand is left to its person',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(95); await S.opened(); await S.sample(70); const fell = statusesOf(S); S.store.setStatus(S.items()[0].id, 'open', 'user'); await S.sample(70); return { fell, after: statusesOf(S) }; }),
  (o) => o.fell === 'done' && o.after === 'open', [['every open one that does not stay is ended at every sample', { watch: [['if (!i.clearedAt && (!first || stays(i))) continue;', 'if (!i.clearedAt && stays(i)) continue;']] }, (o) => o.after === 'done']]);
await leg('FIVE items that stay are open: a further rise is told in the last of them, and an episode\'s own item resolves itself as ever',
  (Watch) => scene(Watch, async (S) => { S.build(); const one = async (i, pct) => { S.start(110 + i, 100, 20, 'cargo'); await S.sample(pct); S.end(110 + i); S.kills(4 + i); await S.sample(pct, 31 * 60 * 1000); }; for (let i = 1; i <= 6; i++) await one(i, 85); const six = S.items().map((i) => i.status).join(); await S.sample(95); await S.opened(); await one(7, 95); await S.sample(70); return { six, all: S.items().map((i) => i.status).join(), last: (S.items()[4] || {}).text }; }),
  (o) => o.six === 'open,open,open,open,open' && o.all === 'open,open,open,open,open,done' && /^The system ended at least 3 programs /.test(o.last),
  [['an item for every rise, until For you refuses them all', { watch: [['>= KEPT_OPEN_MAX', '>= 1000']] }, (o) => o.six.split(',').length === 6]]);
await leg("an earlier start's items: one that cannot be resolved keeps no other from it",
  async (Watch) => { const on = world(); for (const n of [1, 2]) on.store.add(W.INBOX_KEY, { itemKey: `episode:${n}`, origin: 'server', kind: 'notice', by: 'agent', text: `Memory is 9${n}% full` }); const real = on.store.setStatus.bind(on.store); let asked = 0; on.store.setStatus = (...a) => { if (!asked++) throw new Error('planted'); return real(...a); }; return scene(Watch, async (S) => { await S.sample(70); return { done: S.items().filter((i) => i.status === 'done').length, asked }; }, { on }); },
  (o) => o.asked === 2 && o.done === 1, [['the first refusal ends the round', { watch: [["was not resolved — ${(e && (e.code || e.name)) || 'an error'}`); }", "was not resolved — ${(e && (e.code || e.name)) || 'an error'}`); break; }"]] }, (o) => o.asked === 1 && o.done === 0]]);
await leg("an earlier start's item in a list that could not be read at first is still looked for once it is",
  async (Watch) => { const was = world().store, on = world({ held: true }); was.add(W.INBOX_KEY, { itemKey: 'episode:1', origin: 'server', kind: 'notice', by: 'agent', text: 'Memory is 91% full' }); return scene(Watch, async (S) => { await S.sample(70); await on.read(was._state.items); const read = statusesOf(S); await S.sample(70); return { read, after: statusesOf(S) }; }, { on }); },
  (o) => o.read === 'open' && o.after === 'done', [['one look, read or not', { watch: [['if (!mine) return;', 'if (!mine) { earlier = false; return; }']] }, (o) => o.after === 'open']]);
/** two starts over ONE store: the first leaves a kept item and an open one that says nothing was ended; the second files its own */
const twoStarts = async (Watch) => {
  const on = world();
  await scene(Watch, async (S) => { S.build(); await S.sample(95); await S.opened(); S.end(101); S.kills(5); await S.sample(96); await S.sample(70); await S.sample(95); await S.opened(2); }, { on });
  const words = (i) => JSON.stringify([i.text, i.detail, i.i18n, i.facts]);
  return scene(Watch, async (S) => { const kept = words(S.items()[0]); S.build(); await S.sample(70); const after = S.items().map((i) => i.status).join(); await S.sample(95); await S.opened(); return { after, n: S.items().length, same: words(S.items()[0]) === kept && S.items()[0].text === NAMED, open: S.items().map((i) => i.status).join() }; }, { on });
};
await leg("a restart: an earlier start's item that says programs were ended stays word for word, its other open one is resolved, a new episode is a new item", twoStarts,
  (o) => o.after === 'open,done' && o.n === 3 && o.same && o.open === 'open,done,open',
  [
    ['the key counts episodes from one again: the new item is written over the kept one', { watch: [['key: `episode:${at}`', 'key: `episode:${r.state.episode}`']] }, (o) => !o.same],
    ["an earlier start's item is never looked for", { watch: [['mine = openOnes(), first = earlier;', 'mine = openOnes(), first = false;']] }, (o) => o.after === 'open,open'],
  ]);
/** FIVE items that stay, left by an earlier start; this start's own rise after them */
const fiveThenRise = async (Watch) => {
  const on = world();
  await scene(Watch, async (S) => { S.build(); for (let i = 1; i <= 5; i++) { S.start(110 + i, 100, 20, 'cargo'); await S.sample(85); S.end(110 + i); S.kills(4 + i); await S.sample(85, 31 * 60 * 1000); } }, { on });
  return scene(Watch, async (S) => { const was = S.items().map((i) => i.text); S.build(); await S.sample(85); S.end(101); S.kills(5); await S.sample(85); const now = S.items(); return { five: was.length, n: now.length, open: now.every((i) => i.status === 'open'), same: now.slice(0, 4).every((i, k) => i.text === was[k]), last: S.said(now[4]) }; }, { on });
};
await leg("FIVE items that stay were left by an earlier start: this start's rise is told in the newest of them, beside what it said already", fiveThenRise,
  (o) => o.five === 5 && o.n === 5 && o.open && o.same && o.last.kept && /^The system ended at least 2 programs .*now gone: next-server \(the conversation Build\)$/.test(o.last.text) && /^- next-server, 40\.0 GB/m.test(o.last.detail) && /^- cargo, 20\.0 GB/m.test(o.last.detail),
  [
    ['which was the last is not known after a restart: a sixth', { watch: [['full ? recordOf(open) : null;', 'null;']] }, (o) => o.n === 6],
    ['the oldest of them', { watch: [['b.createdAt - a.createdAt', 'a.createdAt - b.createdAt']] }, (o) => o.n === 5 && !o.same],
  ]);
await leg("an earlier start's item that says nothing was ended is over as this start files its first, memory still high",
  async (Watch) => { const on = world(); await scene(Watch, async (S) => { S.build(); await S.sample(95); await S.opened(); }, { on }); return scene(Watch, async (S) => { S.build(); await S.sample(85); const before = statusesOf(S); S.end(101); S.kills(5); await S.sample(85); return { before, after: statusesOf(S), text: S.said(S.items()[1]).text }; }, { on }); },
  (o) => o.before === 'open' && o.after === 'done,open' && namesIt(o), [['looked for at a fall alone', { watch: [['    endLoose();   // a filing', '    // a filing']] }, (o) => o.after === 'open,open']]);
// WHAT AN ITEM THAT STAYS CARRIES FOR A LATER START, through the store's own bounds: fourteen programs of two conversations, the twelve largest one's
const factsKept = (M, name) => {
  const many = { pct: 92, used: 92 * G, limit: 100 * G, at: T0, ended: { n: 14, from: T0, to: T0 + 1000, goneN: 14, gone: Array.from({ length: 14 }, (_, i) => ({ pid: PIDS + i, start: '1', size: (20 - i) * G, program: 'node', at: T0, kind: 'session', id: i < 12 ? 's-a' : 's-b', owner: i < 12 ? 'session:s-a' : 'session:s-b', who: MP.whoOf({ kind: 'session', name: i < 12 ? name : 'Test' }), tellKey: 'claude:c-1' })) } };
  const st = world().store; st.add(W.INBOX_KEY, { itemKey: 'k', origin: 'server', kind: 'notice', by: 'agent', text: 'x', facts: M.keptFacts(many) });
  const facts = st._state.items[0].facts, back = M.keptRecord(facts), words = (r) => { const { text, detail, i18n } = M.endedItem(r); return JSON.stringify([text, detail, i18n]); };
  return { facts, stays: !!facts.memoryKept, cut: facts.cut || null, rows: back ? back.ended.gone.length : null, text: back ? M.endedItem(back).text : null, same: !!back && words(back) === words(many) };
};
const redPure = (tag, a, b) => require(COPY.write(PURE, editAnchor(src, a, b, PURE), tag));
const f12 = factsKept(MP, 'Build'), longNames = factsKept(MP, 'N'.repeat(1500));
ok(f12.stays && !f12.cut && f12.rows === 12 && f12.same && !/now gone/.test(f12.text) && !/c-1/.test(JSON.stringify(f12.facts)), `an item's facts, kept by the store whole, make the same words again; two conversations' programs are gone and twelve rows are at hand, all one's: the headline still names nobody — ${JSON.stringify({ ...f12, facts: undefined })}`);
const cutNamed = factsKept(redPure('named', 'gone.length >= (Number(ended.goneN) || 0) && ', ''), 'Build');
ok(!cutNamed.same && /now gone: node \(the conversation Build\)$/.test(cutNamed.text), `RED (the rows at hand are taken for all that are gone): the headline names one of two — ${cutNamed.text}`);
ok(longNames.stays && !longNames.cut && longNames.rows === 3, `names of any length cost rows, never the mark that the item stays — ${JSON.stringify({ stays: longNames.stays, cut: longNames.cut, rows: longNames.rows })}`);
const dropped = factsKept(redPure('long', 'while (rows.length && JSON.stringify(rows).length > FACTS_ROWS_MAX) rows.pop();', ''), 'N'.repeat(1500));
ok(!dropped.stays && dropped.facts.dropped === 'too-large', 'RED (every row whatever its length): the store drops the facts whole, and the next start would end the item');
const row0 = f12.facts.gone[0], noRecord = [null, { memoryKept: true }, { ...f12.facts, n: 'x' }, { ...f12.facts, to: 9e15 }, { ...f12.facts, gone: [{}] }, { ...f12.facts, gone: [{ ...row0, size: undefined }] }, { ...f12.facts, gone: [{ ...row0, at: 9e15 }] }, { ...f12.facts, gone: [{ ...row0, owner: '' }] }];
ok(MP.keptRecord({ ...f12.facts, gone: [row0] }) !== null && noRecord.every((x) => MP.keptRecord(x) === null), `facts that do not read make no record: nothing is made up — ${noRecord.map((x) => MP.keptRecord(x) === null).join()}`);
const looks = (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(70); await S.sample(70); const low = S.ps; await S.sample(85); await S.sample(85); const high = S.ps - low; await S.sample(95); const opening = S.ps - low - high; await S.opened(); S.kills(null); const was = S.ps; await S.sample(85); return { low, high, opening, noCount: S.ps - was }; });
await leg('THE COST: no look at the process table under 80 % or while the count is not read, one a sample at 80 % and more, and the one an opening item reads is shared', looks,
  (o) => o.low === 0 && o.high === 2 && o.opening === 1 && o.noCount === 0,
  [
    ['a look on every sample', { watch: [['if (c.read && high) await look(here);', 'await look(here);']] }, (o) => o.low === 2 && o.noCount === 1],
    ['the table in flight is not shared', { watch: [['=> table || (table = psTable()', '=> (table = psTable()']] }, (o) => o.opening === 2],
  ]);
// WHICH FILE IS THE COUNT: the hub's own group first (a machine under systemd keeps none at the root), a container's own root, v1's
const own2 = (Watch) => scene(Watch, async (S) => { S.build(); S.put('sys/fs/cgroup/memory.events', 'oom_kill 1\n'); await S.sample(85); S.put('sys/fs/cgroup/memory.events', 'oom_kill 9\n'); await S.sample(85); const other = S.items().length; S.end(101); S.kills(5); await S.sample(85); return { other, n: S.items().length }; });
await leg("the count is the hub's OWN group's: another group's rise is not told", own2, (o) => o.other === 0 && o.n === 1,
  [["the root's file first", { watch: [['...(own === null ? [] : [', '...(true ? [] : [']] }, (o) => o.other === 1]]);
for (const [what, opts, at] of [
  ["a container (the hub's group is the root)", { cg: '0::/\n', countFile: 'sys/fs/cgroup/memory.events' }, '0::/chats\n'],
  ['a group whose folder is not there: the root\'s', { cg: '0::/kubepods/pod1\n', countFile: 'sys/fs/cgroup/memory.events' }, '0::/kubepods/pod1\n'],
  ['the older layout (v1)', { cg: '9:memory:/docker/one\n', countFile: 'sys/fs/cgroup/memory/memory.oom_control' }, '9:memory:/docker/one\n'],
]) {
  const o = await scene(W, async (S) => { S.start(100, null, 0.2, 'node', { at }); S.start(101, 100, 40, 'next-server', { at }); await S.sample(85); S.end(101); S.kills(5); await S.sample(85); return S.said(); }, opts);
  ok(o.n === 1 && o.text === NAMED, `the count is read in ${what} — ${JSON.stringify(o).slice(0, 400)}`);
}
// THE TWELVE LINES the store keeps of an item's words: what does not fit is left out by the producer, never the last sentence
const full = { pct: 92, used: 92 * G, limit: 100 * G, tmpfs: { mount: '/tmp', used: G, size: 2 * G }, roots: [1, 2, 3, 4, 5].map((n) => ({ path: `/tmp/vs-${n}-*`, bytes: n * G })), back: G, facts: { stallPct10: 3, kills: 2 },
  groups: [{ kind: 'unknown', name: 'node', rootPid: PIDS + 1, topPid: PIDS + 2, topCmd: 'node a.js', rootCmd: 'node b.js', pss: 9 * G, n: 2 }, { kind: 'own-chrome', name: 'Build', pss: 8 * G, n: 3 }, ...['c', 'd', 'e'].map((n) => ({ kind: 'session', name: n, pss: G, n: 1 }))] };
const row = (n, name, owner = 'session:s-' + n) => ({ pid: PIDS + n, start: '1', size: (20 - n) * G, program: name, at: T0, kind: 'session', id: 's-' + n, owner, who: MP.whoOf({ kind: 'session', name: 'Build ' + n }) });
const manyGone = { ended: { n: 6, from: T0, to: T0 + 1000, gone: [1, 2, 3, 4, 5].map((n) => row(n, 'node')), goneN: 5 }, pct: 92, used: 92 * G, limit: 100 * G, at: T0, groups: full.groups };
const throughStore = (it) => { const st = world().store; st.add(W.INBOX_KEY, { itemKey: 'k', origin: 'server', kind: 'notice', by: 'agent', text: it.text, detail: it.detail, i18n: it.i18n }); return st._state.items[0].i18n.detail; };
const kept12 = throughStore(MP.pressureItem(full)), gone12 = throughStore(MP.endedItem(manyGone));
ok(kept12.length === 12 && kept12[11].key === ENDS && kept12.some((r) => r.key.startsWith('Processes the kernel killed')), `an item with every line there is: its last sentence stands after the store's twelve-line bound — ${kept12.length} lines, last «${kept12[kept12.length - 1].key}»`);
ok(gone12.length === 12 && gone12[11].key === STAYS && gone12[4].key === '- and {n} more' && gone12[4].params.n === 2, `… and so does the ended one's; the programs past three are counted — ${gone12.length} lines, last «${gone12[gone12.length - 1].key}»`);
const wide = throughStore(require(COPY.write(PURE, editAnchor(src, 'const ROWS_MAX = 12;', 'const ROWS_MAX = 40;', PURE), 'rows')).pressureItem(full));
ok(wide.length === 12 && wide[11].key !== ENDS, 'RED (no bound at the producer): the store cuts the last sentence');
// WHAT A LOOK REMEMBERS: at or over 5 % of the limit or 1 GB, whichever is less; the twelve largest; never pid 1
const pr = (pid, gbs) => ({ pid, rss: gbs * G });
ok(MP.bigOf([pr(1, 50), pr(2, 0.9), pr(3, 1), pr(4, 30)], 100 * G).map((p) => p.pid).join() === '4,3' && MP.bigOf([pr(2, 0.5), pr(3, 0.3)], 8 * G).map((p) => p.pid).join() === '2' && MP.bigOf(Array.from({ length: 30 }, (_, i) => pr(i + 2, i + 1)), 100 * G).length === 12 && MP.bigOf([pr(2, 5)], 0).length === 0, 'a look remembers the large programs alone, twelve at most');
// every sentence of the ended item has its zh + ja, and a program with no known owner is «not known», never named in the headline
const stranger = { ...row(1, 'node', 'unknown:1'), kind: 'unknown', id: null, who: MP.seenRows([{ pid: PIDS + 9, ppid: 1, rss: G, comm: 'node', args: 'node' }], {}, [{ pid: PIDS + 9, rss: G, comm: 'node' }], T0)[0].who };
const base = { pct: 92, used: G, limit: 2 * G, at: T0 }, step = (n, gone) => ({ n, from: T0, to: T0 + 1000, gone, goneN: gone.length });
const says = [MP.endedItem(manyGone), MP.endedItem({ ...base, ended: step(1, [row(1, 'node')]) }), MP.endedItem({ ...base, ended: step(2, [row(1, 'node')]) }), MP.endedItem({ ...base, ended: step(1, []), notRead: 'x' }), MP.endedItem({ ...base, ended: step(1, [stranger]) })];
const inner = (r) => [r.key, ...Object.values(r.params || {}).filter((v) => v && v.key).map((v) => v.key)];
const said7 = [...new Set(says.flatMap((i) => [i.i18n.text, ...i.i18n.detail].flatMap(inner)))];
const miss7 = said7.filter((k) => !(k in flat(zh)) || !(k in flat(ja)));
ok(said7.length >= 15 && miss7.length === 0, `every sentence of the ended item has zh + ja (${said7.length} keys) — missing ${miss7.join(' | ')}`);
ok(!/now gone/.test(says[4].text) && /^- node, 19\.0 GB · which conversation: not known · last seen at /m.test(says[4].detail), `a large program no conversation holds is listed as «not known» and the headline names none — ${says[4].text}`);
ok(says.every((i) => !/was ended by|has been killed|killed your/i.test(i.text + i.detail)), 'no sentence says WHICH program the system ended: a count and an absence were read');
console.log('⑧ the agent is told (B-0bb2, 主开发 r15135 (5)): free, at its next message, by the conversation\'s id');
const TOLD = 'Between 2026-12-22 03:11 UTC and 2026-12-22 03:12 UTC the system ended at least one program on this machine to free memory. This program of your conversation was seen running and is gone now: next-server (pid 5000101, 40.0 GB when last seen at 2026-12-22 03:11 UTC). VibeSpace reads how many programs the system ended, not which. If it did not end by itself, do not run the same command again unchanged: make it use less memory first.';
await leg('one rise ⇒ ONE note to the conversation whose program is gone, in place of an older one of its kind; samples after it say nothing more; nothing but the note road of its status is ever touched (no turn starts)',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(95); await S.opened(); S.end(101); S.kills(5); await S.sample(96); await S.sample(95); await S.sample(84); return { notes: S.notes, other: S.other }; }),
  (o) => o.notes.length === 1 && o.other.length === 0 && o.notes[0].to === 's-a' && o.notes[0].kind === MP.GONE_NOTICE_KIND && o.notes[0].text === TOLD && o.notes[0].replaceKind === true,
  [['told at every sample', { watch: [['if (c.rose) await rise(c, seen || [], here);', 'if (c.rose) await rise(c, seen || [], here); else if (kept) tellGone(kept.ended.gone, kept.ended);']] }, (o) => o.notes.length > 1],
    ['another door of its status is asked', { watch: [['try { if (st.pushNotice(key,', 'try { void st.statuses; if (st.pushNotice(key,']] }, (o) => o.other.length > 0]]);
await leg('a rise with no conversation named ⇒ no note', (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(95); await S.opened(); S.kills(5); await S.sample(96); return { said: S.said().text, notes: S.notes }; }),
  (o) => o.said === UNNAMED && o.notes.length === 0, [['the largest one\'s conversation is told', { watch: [['gone.map((r) => r.id).filter(Boolean)', '(seen || []).map((r) => r.id).filter(Boolean)']] }, (o) => o.notes.length === 1]]);
const byName = "([...activeSessions].find(([, s]) => s.name === 'Build') || [])[0]";
await leg('two conversations with one name: the one whose program is gone is told, by its id',
  (Watch) => scene(Watch, async (S) => { S.build(); S.start(200, null, 0.2, 'node'); S.start(201, 200, 30, 'cargo'); await S.sample(95); await S.opened(); S.end(201); S.kills(5); await S.sample(96); return { notes: S.notes }; }, TWO),
  (o) => o.notes.length === 1 && o.notes[0].to === 's-b' && / gone now: cargo \(pid 5000201, 30\.0 GB /.test(o.notes[0].text) && !/next-server/.test(o.notes[0].text),
  [['looked up by its name', { watch: [['tellSession(id, MP.GONE_NOTICE_KIND', `tellSession(${byName}, MP.GONE_NOTICE_KIND`]] }, (o) => o.notes.length === 1 && o.notes[0].to === 's-a']]);
await leg('… and so is the one that started its own Chrome (the older note beside it was handed to the first of that name)',
  (Watch) => scene(Watch, async (S) => { S.start(100, null, 0.2, 'node'); S.start(200, null, 0.2, 'node'); S.start(201, 200, 0.5, 'chrome', { args: '/opt/google/chrome/chrome --remote-debugging-port=9333' }); await S.scan(); return { notes: S.notes }; }, TWO),
  (o) => o.notes.length === 1 && o.notes[0].to === 's-b' && o.notes[0].kind === MP.NOTICE_KIND, [['the release\'s look by the name', { watch: [['const id = g.id;', `const id = ${byName};`]] }, (o) => o.notes.length === 1 && o.notes[0].to === 's-a']]);
await leg('two rises in one item: each conversation is told in its own rise alone',
  (Watch) => scene(Watch, async (S) => { S.build(); S.start(200, null, 0.2, 'node'); S.start(201, 200, 30, 'cargo'); await S.sample(85); S.end(101); S.kills(5); await S.sample(85); S.end(201); S.kills(6); await S.sample(85); return { n: S.items().length, to: S.notes.map((x) => x.to).join() }; }, { sessions: [['s-a', 'Build', 100], ['s-b', 'Test', 200]] }),
  (o) => o.n === 1 && o.to === 's-a,s-b', [['every conversation of the item is told again', { watch: [['new Set(gone.map(', 'new Set(ended.gone.map(']] }, (o) => o.to.split(',').length === 3]]);
await leg("two rises of ONE conversation in one item: its second note names THIS rise's program first, then the ones before it (the first note may not be read yet)",
  (Watch) => scene(Watch, async (S) => { S.build(); S.start(102, 100, 30, 'cargo'); S.start(103, 100, 20, 'webpack'); await S.sample(85); for (const n of [101, 102, 103]) S.end(n); S.kills(7); await S.sample(85); S.start(104, 100, 5, 'tsc'); await S.sample(85); S.end(104); S.kills(8); await S.sample(85); return { n: S.items().length, notes: S.notes.length, second: (S.notes[1] || {}).text || '' }; }),
  (o) => o.n === 1 && o.notes === 2 && / at least 4 programs .* are gone now: tsc \(pid 5000104, 5\.0 GB [^)]*\), next-server \([^)]*\), cargo \([^)]*\) and 1 more\./.test(o.second),
  [
    ['the largest first: what went now is «1 more»', { watch: [['gone: [...mine, ...before] })', 'gone: [...mine, ...before].sort((a, b) => b.size - a.size) })']] }, (o) => o.notes === 2 && !/tsc/.test(o.second)],
    ["this rise's alone: an unread first note is lost with its programs", { watch: [['gone: [...mine, ...before] })', 'gone: mine })']] }, (o) => / is gone now: tsc /.test(o.second) && !/next-server/.test(o.second)],
  ]);
/** the large program was the conversation's own agent: the conversation ended with it (`key` = where its notes waited then) */
const ownAgent = (Watch, key) => scene(Watch, async (S) => { S.build(); await S.sample(95); await S.opened(); S.end(101); S.end(100); S.live.delete('s-a'); S.kills(5); await S.sample(96); return S.notes.map((x) => x.to).join(); }, { sessions: [['s-a', 'Build', 100, key]] });
await leg('the conversation ended with its program: the note waits under its own key until it comes back — with no such key nobody is told',
  async (Watch) => ({ known: await ownAgent(Watch, 'claude:c-1'), not: await ownAgent(Watch, 'webui:s-a') }),
  (o) => o.known === 'claude:c-1' && o.not === '',
  [
    ['a conversation that does not run is told nothing', { watch: [["(was && !was.startsWith('webui:') ? was : null)", 'null']] }, (o) => o.known === ''],
    ['a note under a key that never comes back', { watch: [["(was && !was.startsWith('webui:') ? was : null)", 'was']] }, (o) => o.not === 'webui:s-a'],
  ]);
await leg('a conversation that got its own key after the look is told under the one it has now',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(95); await S.opened(); S.live.get('s-a').key = 'claude:c-1'; S.end(101); S.kills(5); await S.sample(96); return { to: S.notes.map((x) => x.to).join() }; }, { sessions: [['s-a', 'Build', 100, 'webui:s-a']] }),
  (o) => o.to === 'claude:c-1', [["the look's key first", { watch: [['const key = tellKeyOf(id) || (', 'const key = was || tellKeyOf(id) || (']] }, (o) => o.to === 'webui:s-a']]);
await leg('a note that was not taken (the status file is not read yet) counts as not told: the next round says it',
  (Watch) => scene(Watch, async (S) => { S.start(100, null, 0.2, 'node'); S.start(101, 100, 0.5, 'chrome', { args: '/opt/google/chrome/chrome --remote-debugging-port=9333' }); S.statusHeld = true; await S.scan(); S.statusHeld = false; const said = S.lines.join('\n'); await S.scan(); return { said, notes: S.notes.length }; }),
  (o) => o.notes === 1 && /was not queued — its status file is not read yet/.test(o.said), [['taken as told', { watch: [["throw new Error('its status file is not read yet');", 'return true;']] }, (o) => o.notes === 0]]);
await leg('… and one refused at a RISE is said in the journal and not told again: the item says it all the same',
  (Watch) => scene(Watch, async (S) => { S.build(); await S.sample(95); await S.opened(); S.end(101); S.kills(5); S.statusHeld = true; await S.sample(96); S.statusHeld = false; await S.sample(95); return { notes: S.notes.length, text: S.said().text, journal: S.lines.join('\n') }; }),
  (o) => o.notes === 0 && o.text === NAMED && /s-a: a note \(memory-program-gone\) was not queued — its status file is not read yet/.test(o.journal), [['refused without a word', { watch: [["throw new Error('its status file is not read yet');", 'return false;']] }, (o) => o.notes === 0 && !/was not queued/.test(o.journal)]]);
const ssrc = fs.readFileSync(path.join(ROOT, 'src/session-status.js'), 'utf8');
const noRow = COPY.load('src/session-status.js', editAnchor(ssrc, "  'memory-program-gone': (n) => require('./memory-pressure').renderGoneNotice(n),\n", '', 'src/session-status.js'), 'no-row');
const shown = (M) => M.NOTICE_KINDS.includes(MP.GONE_NOTICE_KIND) && M.SessionStatusManager.renderNotice({ kind: MP.GONE_NOTICE_KIND, text: TOLD }) === `<system-reminder>\n${TOLD}\n</system-reminder>`;
ok(shown(SS), 'the kind is listed and renders its one sentence as a system reminder, whole');
ok(!shown(noRow), 'RED (no renderer row): the kind is neither listed nor rendered');
const odd = MP.goneNotice({ n: 3, from: T0, to: T0, gone: [1, 2, 3, 4].map((n) => ({ ...row(n, n === 1 ? '</system-reminder>' : 'node') })) });
ok(!/[<>]/.test(odd) && /gone now: \?\?system-reminder\? \(pid/.test(odd) && / and 1 more\./.test(odd) && odd.length < 1000, `a program's name is what the process calls itself: no tag passes; three are named, the rest counted — ${odd}`);
const uncut = require(COPY.write(PURE, editAnchor(src, ".replace(/[^\\w.+:-]/g, '?')", '', PURE), 'name')).goneNotice({ n: 1, from: T0, to: T0, gone: [row(1, '</system-reminder>')] });
ok(/<\/system-reminder>/.test(uncut), "RED (the name as the process calls itself): a program's name closes the reminder it stands in");
console.log(`\n${fail ? '✗' : '✓'} test-memory-pressure: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
