#!/usr/bin/env node
// test-store-slow-storage — NO STORE WRITE HOLDS THE MAIN THREAD, on SLOW STORAGE (lane hub-loop-stalls, commit 2 item 0).
// HEAVY: real scratch hubs of THIS WORKING TREE (its files copied, never `git worktree add HEAD` — the change under test may be
// uncommitted), each with its data dir on a REAL FUSE mount (bindfs of a scratch dir — mounted and unmounted here) and run
// under strace's seccomp-bpf DELAY INJECTION on its OWN renames / fsyncs (rename, renameat, renameat2, fsync, fdatasync —
// never write/openat: those would also slow its sockets, logs and module loads). The holds are injected delays, not CPU, so
// another suite's load cannot make them up. Production's reading this stands in for (the owner's hub, six hours): 64 holds
// ≥ 1 s, 58 of them the channels index's rename (21.7 MB rewritten whole, 1.3 s median, 2.6 s max), data/ on fuse.bindfs.
// The busy stretch is driven through the product's own doors: a channel conversation marked read every 200 ms over a
// production-sized index (2 032 conversations, ~22 MB), three chat conversations ending a turn every 10 s (session-meta),
// GET /api/usage-stats every 10 s (the usage walk ⇒ the cursors). The preload scripts/fixtures/store-slow-preload.cjs times
// every main-thread sync fs call BY SITE and keeps the loop's gaps.
//   (a) 500 ms per call: in a ≥ 30 s busy stretch the four moved stores (channels/index.json, session-meta, the usage
//       cursors, usage-estimator's rates.json) cause NO main-thread hold ≥ 250 ms; every other hold ≥ 250 ms is LISTED by
//       its site (the census's debt — said, not failed);
//   (b) THE PACE on the busy index at local speed (0 ms injected): index writes a minute and MB a minute, after vs before;
//   (c) SIGTERM right after changes (500 ms per call): the last index change is on disk, and the exit flush leaves
//       nothing — round 6 (E1): no bound of ours; its own line names what it wrote;
//   (d) SIGKILL while a JOURNAL append is in flight (1.1 s per call; 主开发 r2151 — the index's changes ride its journal):
//       the index family still parses whole and every answered mark is on disk — the one in flight on disk or not; then a
//       restart over that family and a stop, the SIGKILL INSIDE the exit's whole index write: it parses whole (old or new).
//       r17149: the marks begin when THE START'S OWN WORK IS ON DISK (startDone below), and the stop is judged only where the
//       writer owed the index nothing before it: a stop writes what is owed, and that is no breach of its law;
//   (e) the canary / witness words for a data dir on bindfs (1.1 s per call — it speaks of a call ≥ 1 s): never
//       «not under a mount»;
//   (f) the boot at 500 ms per call: boot-to-ready split at the first loop turn (performance.nodeTiming.loopStart); the
//       migrations' own step (/api/boot-trace `steps` 'migrations') and its share of boot-to-Ready; after the first turn
//       NO hold ≥ 250 ms is a moved store's write (the index's ordering writes are awaited, never a sync flush);
//   (g) THE EXIT, round 6 (E1): SIGTERM right after a mark and a usage walk at 500, 1 200 and 2 600 ms per call, under a
//       stated 6 s grace (rounds 3–5 cut it at 2 s) and the default one: nothing left, the last mark on disk, no bound of
//       ours named; r17152: read to the hub's own end, past the service's grace of 90 s — a hub the harness ended is said so,
//       and so is one that is gone without its own exit line, never «nothing left». LAW D (round 2) by behaviour: the index's last change is written BY THE EXIT FLUSH (its line names
//       channels-index.write) — the shutdown's beginExit deferred the store's own flush; the RED CONTROL is a hub of this
//       tree with that one call removed from server.js (the round-1 slip: it sat inside a comment) — the store's own flush
//       writes it on the loop;
//   (i) THE CRASH PATH at 500 ms per call: an act owed behind a status write in flight — rank 0 written FIRST, nothing left,
//       the process ends by itself (round 6: no bound of ours);
//   (k) THE KEEPER FROM BOOT (round 6, E3 a): the real server.js booted, its install tree hanging and the disk under the
//       telemetry shard not answering, a crash ⇒ the line «after the crash» and the end at the crash + the grace. Beside it
//       the same scene with a PIPE at the shard: refused at once, so the hub ends by itself and names what it did not write;
//   (h) THE BUSY MINUTE at 1 200 ms per call (round 2, law C): 60 s of marks every 200 ms — every act's answer time
//       (p50 / max / unanswered) and, from the writer's own numbers (the preload), the writes and MB a minute of EVERY
//       file it wrote.
// THE RED CONTROL (default on): the same busy legs on the tree BEFORE the store writer — `git archive` of the parent of the
// commit that added src/store-writer.js (HEAD while it is uncommitted; a clone without that object SKIPS the control, said): (a) and (b) are red there.
//   --tree <dir>   run the legs against ANOTHER tree only (no expectations — a report)   --no-control   skip the control
//   (o) channel-store-off-loop (commit 1): THE FAKE ADAPTER ON A SLOW MOUNT at 500 ms per call — its passes' stamps and
//       the channel store's moved doors (adapters, groups, the outbox, the aliases, people, the poll-stamps snapshot) are
//       the writer thread's: none of their files is written, made or opened for write on the main thread;
//   STORE_SLOW_LEGS=k,i   a maintainer's subset (b a d g D i k j h o control); =all every leg. 主开发 r13228 — THE ROW IS SPLIT: this file's
//   row runs b, a, d, g and D; its twin scripts/test-store-slow-storage-crash.mjs runs i, k, j, h, o and the base controls
// Out: STORE_SLOW_OUT (default a scratch dir, kept on failure): table.json, hub-*.log, strace-*.log.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, freePort, vncEnv, endRootedProcesses } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { idOf } from './lib/ends-by-identity.mjs';   // B-a2fc (主开发 r16009): an end goes by the number AND the start, and its answer is read
import { heldEnds } from './lib/held-ends.mjs';
const require = createRequire(import.meta.url);
const ixFamily = (chDir) => require(path.join(path.resolve(new URL('..', import.meta.url).pathname), 'src/channel-store.js')).readIndexFamily(chDir);   // B-360d unit 1 (law 8): the channels index ON DISK = index.json + its journal, read by the store's one reader
const { WebSocket } = require('ws');
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const argv = process.argv.slice(2);
const ti = argv.indexOf('--tree'), OTHER = ti >= 0 ? path.resolve(argv[ti + 1]) : null;
const CONTROL = !OTHER && !argv.includes('--no-control');
// 主开发 r13228 — THE ROW IS SPLIT by the suite's own leg names, each half its own 1200 s budget (the whole ran 1202.9 s at 155c7c78c):
// THIS row (no STORE_SLOW_LEGS) runs b, a, d, g and D; the twin test-store-slow-storage-crash.mjs sets i, k, j, h, o and the base
// controls. STORE_SLOW_LEGS=all runs every leg; STORE_SLOW_LEGS=k,i a maintainer's subset
const HALF = ['b', 'a', 'd', 'g', 'D'];
const LEGS0 = String(process.env.STORE_SLOW_LEGS || '').split(',').filter(Boolean), LEGS = LEGS0.length ? LEGS0 : HALF, leg = (x) => LEGS.includes('all') || LEGS.includes(x);
const DELAY = 500, DELAY_KILL = 1100, BUSY_MS = +(process.env.STORE_SLOW_BUSY_MS || 30000), CONVS = 2032, RECENT = 40;
const CALLS = 'rename,renameat,renameat2,fsync,fdatasync';
const MOVED = /(^|\/)channels\/index\.json$|(^|\/)session-meta\/|_cursors\.json$|(^|\/)rates\.json$/;
const OUT = process.env.STORE_SLOW_OUT || scratch('store-slow-out');
fs.mkdirSync(OUT, { recursive: true });
// NOT a /tmp/vs-* fixture root: the conversations' folders must read as real ones (discovery, the usage walk)
const ROOT = `/tmp/storeslow-${process.pid}`, BACK = path.join(ROOT, 'back'), MNT = path.join(ROOT, 'mnt'), HOME = path.join(ROOT, 'home'), WORK = path.join(ROOT, 'work'), BIN = path.join(ROOT, 'bin');
const PRELOAD = path.join(REPO, 'scripts/fixtures/store-slow-preload.cjs');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra ? '\n    ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1500) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const info = (s) => console.log('  · ' + s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { endKnown, endRest } = heldEnds((name, answer) => { ok(false, name, answer); process.exitCode = 1; });
const HUBS = [], HUB_ROOTS = () => [WORK, HOME, BIN, path.join(MNT, 'trees')];   // each hub this suite booted, by its number and its start: read again at the end
let strace = null, hubId = null, mounted = false, boots = 0;
function endHub() { if (hubId) endKnown(hubId, 'the hub under strace'); try { if (strace) strace.kill('SIGKILL'); } catch { } hubId = null; strace = null; for (const r of HUB_ROOTS()) { try { endRootedProcesses(r); } catch { } } }
function cleanup() {
  endHub();
  if (mounted) { try { execFileSync('fusermount', ['-u', MNT], { stdio: 'ignore' }); } catch { try { execFileSync('fusermount', ['-uz', MNT], { stdio: 'ignore' }); } catch { } } mounted = false; }
  try { endRootedProcesses(ROOT); } catch { }
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
}
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(1); });
// THE THERMAL GUARD (optional): a box that logs its CPU temperature names that log's directory in
// VIBESPACE_THERMAL_LOG_DIR (files temps-*.csv, «<time>,<°C>» a line) — two readings ≥ 85 °C in a row stop the suite
// between hubs. Unset: no guard, said once.
const THERMAL_DIR = process.env.VIBESPACE_THERMAL_LOG_DIR || '';
if (!THERMAL_DIR) console.log('  · no thermal guard (VIBESPACE_THERMAL_LOG_DIR is not set)');
function guard() {
  if (!THERMAL_DIR) return null;
  try { const dir = THERMAL_DIR; const f = fs.readdirSync(dir).filter((n) => /^temps-.*\.csv$/.test(n)).map((n) => path.join(dir, n)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
    if (f) { const l = fs.readFileSync(f, 'utf8').trim().split('\n').slice(-2).map((x) => +x.split(',')[1]); if (l.length === 2 && l.every((t) => t >= 85)) return `k10temp ${l.join(', ')} °C`; } } catch { }
  return null;
}

let have = { strace: false, bindfs: false, fuse: false };
try { execFileSync('strace', ['-V'], { stdio: 'ignore' }); have.strace = true; } catch { }
try { execFileSync('bindfs', ['--version'], { stdio: 'ignore' }); have.bindfs = true; } catch { }
have.fuse = fs.existsSync('/dev/fuse');
if (!have.strace || !have.bindfs || !have.fuse) { console.log(`  ⊘ SKIP — the slow stand-in needs strace, bindfs and /dev/fuse (${JSON.stringify(have)})`); console.log('SKIPPED (evidence above)'); process.exit(0); }

// ── a production-shaped channels index: the row fields the store writes (its key `agents/<id>`), ~22 MB ──
function seedChannels(dir) {
  let seed = 12345; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ri = (n) => Math.floor(rnd() * n), pick = (a) => a[ri(a.length)];
  const hex = (n) => { let s = ''; while (s.length < n) s += ri(0x10000000).toString(16).padStart(7, '0'); return s.slice(0, n); };
  const uuid = () => `${hex(8)}-${hex(4)}-${hex(4)}-${hex(4)}-${hex(12)}`;
  const W = 'the quick brown fox jumps over a lazy dog while agents build lanes and gates turn green after review of every census row'.split(' ');
  const text = (n) => { let s = ''; while (s.length < n) s += pick(W) + ' '; return s.slice(0, n); };
  const NOW = Date.now(), DAY = 864e5, convs = {}, stamps = {}, ids = [];
  for (let i = 0; i < CONVS; i++) { const id = uuid(), k = `agents/${id}`; ids.push(id); convs[k] = { key: k, id, adapterId: 'agents', vendorId: id, title: text(4 + ri(40)), kind: pick(['dm', 'group']), participants: text(4), lastAt: null, unread: ri(9), anchor: null, filterId: null, policy: null, pendingTodoId: null, reachEntries: [], stats: { hits7d: ri(9), msgs7d: ri(90) }, convCaps: { read: 'ok', sendAs: ['user'], why: null, at: NOW }, lane: { via: 'poll', lastPushAt: null, firstSeenByPoll: NOW - DAY, firstSeenTotal: 1 }, readAt: NOW - ri(9e8), createdAt: NOW - ri(9e9), listedAt: NOW, walkedAt: NOW, access: [], watchers: [], recent: Array.from({ length: RECENT }, () => ({ at: NOW - ri(9e8), from: text(12), text: text(180) })) }; stamps[k] = [NOW, NOW, NOW]; }
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ v: 1, conversations: convs, updatedAt: NOW, accountAssignments: {} }, null, 1));
  fs.writeFileSync(path.join(dir, 'adapters.json'), JSON.stringify({ v: 1, adapters: [{ id: 'agents', kind: 'agents', label: 'agents', enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: { enabled: false }, scan: null }] }));
  fs.writeFileSync(path.join(dir, 'poll-stamps.json'), JSON.stringify({ v: 1, fields: ['lastPollAt', 'lastScanAt', 'walkStartedAt'], stamps }));
  return { ids, bytes: fs.statSync(path.join(dir, 'index.json')).size };
}

// ── the stand-in conversation: a chat that ends a turn every 10 s (stdout + its transcript, usage-bearing) ──
function setupStubs() {
  for (const d of [HOME, WORK, BIN, BACK, MNT, path.join(HOME, '.claude/projects'), path.join(HOME, '.claude/sessions')]) fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(BIN, 'turns.cjs'), `const fs=require('fs');const [SID,T]=process.argv.slice(2);let n=0;
setInterval(()=>{n++;const a={type:'assistant',message:{id:'msg_'+SID.slice(-6)+'_'+n,type:'message',role:'assistant',model:'claude-fable-5',content:[{type:'text',text:'turn '+n+' done'}],stop_reason:'end_turn',usage:{input_tokens:10,output_tokens:5,cache_read_input_tokens:0,cache_creation_input_tokens:0}},requestId:'req_'+SID.slice(-8)+'_'+n,parent_tool_use_id:null,session_id:SID,uuid:'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),timestamp:new Date().toISOString(),cwd:process.cwd()};
const r={type:'result',subtype:'success',is_error:false,duration_ms:1000,num_turns:1,result:'turn '+n+' done',session_id:SID,total_cost_usd:0,usage:a.message.usage};
process.stdout.write(JSON.stringify(a)+'\\n'+JSON.stringify(r)+'\\n');try{fs.appendFileSync(T,JSON.stringify(a)+'\\n');}catch{}},10000);process.stdin.resume();`);
  fs.writeFileSync(path.join(BIN, 'claude'), `#!/bin/sh
SID="5e551000-0000-4000-8000-$(printf '%012d' $$)"
CWD="$(pwd)"; D="$HOME/.claude/projects/$(printf '%s' "$CWD" | sed 's#[/._]#-#g')"
case " $* " in
  *" --version "*) echo "2.1.312 (Claude Code)"; exit 0;;
  *" --output-format "*) mkdir -p "$D"; : > "$D/$SID.jsonl"; sleep 1; printf '{"type":"system","subtype":"init","session_id":"%s","cwd":"%s","model":"claude-fable-5","apiKeySource":"none","tools":[],"mcp_servers":[]}\\n' "$SID" "$CWD"
    PS=$(sed 's/^.*) //' /proc/$$/stat | cut -d' ' -f20); mkdir -p "$HOME/.claude/sessions"
    printf '{"pid":%s,"sessionId":"%s","cwd":"%s","startedAt":%s,"kind":"interactive","procStart":"%s"}' "$$" "$SID" "$CWD" "$(date +%s%3N)" "$PS" > "$HOME/.claude/sessions/$$.json"
    exec ${JSON.stringify(process.execPath)} ${JSON.stringify(path.join(BIN, 'turns.cjs'))} "$SID" "$D/$SID.jsonl";;
  *) exit 0;;
esac
`, { mode: 0o755 });
}
const TREE_FILES = ['src', 'public', 'server.js', 'package.json', 'release', 'tools', 'editor-helper.sh', 'data/bin'];
/** the tree BEFORE the store writer: `git archive` of the parent of the commit that added it (HEAD while uncommitted) */
function controlTree() {
  try {
    let add = ''; try { add = execFileSync('git', ['-C', REPO, 'log', '-1', '--diff-filter=A', '--format=%H', '--', 'src/store-writer.js'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { add = ''; }
    const ref = add ? `${add}~1` : 'HEAD';
    const sha = execFileSync('git', ['-C', REPO, 'rev-parse', '--short=9', ref], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const dir = path.join(ROOT, 'control-src'); fs.mkdirSync(dir, { recursive: true });
    const tar = execFileSync('git', ['-C', REPO, 'archive', ref, ...TREE_FILES.filter((f) => f !== 'public')], { maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'ignore'] });
    execFileSync('tar', ['-x', '-C', dir], { input: tar, maxBuffer: 1 << 30 });
    fs.cpSync(path.join(REPO, 'public'), path.join(dir, 'public'), { recursive: true });   // the built assets (never in git)
    return { dir, sha };
  } catch (e) { return { error: (e && e.message ? e.message.split('\n')[0] : String(e)).slice(0, 200) }; }
}

let PORT = 0, VNC = {};
const logs = {};
/** ONE scratch hub of `tree` on the bindfs mount, under strace with `delayMs` per call (0 = traced, not delayed). */
async function boot(tag, tree, delayMs, extraEnv = {}, { reuseOf = null, patch = null, also = null } = {}) {   // also: one more preload, a scene's own
  // round 3 (law 3): `reuseOf` — boot AGAIN over another hub's tree and data dir (a restart: its conversations' dtach
  // sessions still alive), never a fresh copy
  const dirTag = reuseOf || tag, wtB = path.join(BACK, 'trees', dirTag, 'wt'), wt = path.join(MNT, 'trees', dirTag, 'wt');
  let seed = null;
  if (!reuseOf) {
    fs.rmSync(path.join(BACK, 'trees', tag), { recursive: true, force: true }); fs.mkdirSync(wtB, { recursive: true });
    for (const f of TREE_FILES) fs.cpSync(path.join(tree, f), path.join(wtB, f), { recursive: true });
    fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(wtB, 'node_modules'));
    seed = seedChannels(path.join(wtB, 'data/channels'));
    if (patch) patch(wtB);   // a mutant of the booted copy (a law's red), never the tree
    for (const f of fs.readdirSync(path.join(HOME, '.claude/sessions'))) fs.rmSync(path.join(HOME, '.claude/sessions', f), { force: true });
  }
  const sl = path.join(OUT, `strace-${tag}.log`), logf = path.join(OUT, `hub-${tag}.log`); logs[tag] = logf;
  const args = ['-f', '--seccomp-bpf', '-qq', '-ttt', '-o', sl, '-e', `trace=${CALLS}`, ...(delayMs > 0 ? ['-e', `inject=${CALLS}:delay_enter=${delayMs * 1000}`] : []), process.execPath, '-r', PRELOAD, ...(also ? ['-r', also] : []), 'server.js'];
  const fd = fs.openSync(logf, 'w'); const t0 = Date.now();
  boots++; strace = spawn('strace', args, { cwd: wt, env: { ...process.env, ...VNC, PATH: BIN + ':' + (process.env.PATH || ''), CLAUDE_CMD: path.join(BIN, 'claude'), PORT: String(PORT), HOME, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', VS_NO_REAL_CLI: '1', STORE_SLOW_OUT: OUT, STORE_SLOW_TAG: tag, STORE_SLOW_TREE: wt, ...extraEnv }, stdio: ['ignore', fd, fd] });
  fs.closeSync(fd);
  let readyAt = 0; while (Date.now() - t0 < 120000) { if (fs.readFileSync(logf, 'utf8').includes('Ready.')) { readyAt = Date.now(); break; } await sleep(100); }
  // the hub is strace's own child: each child's start first, then the listing again and the program it runs
  const kids = () => { try { return fs.readFileSync(`/proc/${strace.pid}/task/${strace.pid}/children`, 'utf8').trim().split(/\s+/).map(Number).filter(Boolean); } catch { return []; } };
  const isNode = (p) => { try { return fs.readlinkSync(`/proc/${p}/exe`) === process.execPath; } catch { return false; } };
  const ids = kids().map(idOf).filter(Boolean), again = kids();
  hubId = ids.find((x) => again.includes(x.pid) && isNode(x.pid)) || null;
  if (hubId) HUBS.push([hubId, `the hub of ${tag}`]);
  return { tag, wt, wtB, seed, logf, sl, readyAt, bootMs: readyAt ? readyAt - t0 : null, spawnedAt: t0, hub: hubId ? hubId.pid : 0, hubId };
}
const slowOf = (h) => { try { return JSON.parse(fs.readFileSync(path.join(OUT, `slow-${h.tag}-${h.hub}.json`), 'utf8')); } catch { return null; } };
/** round 3 (law 3): end ONLY the hub (its conversations' dtach sessions live on, as at a real restart) — the strace that
 *  followed it is told to detach (SIGTERM: it lets its tracees go) */
async function stopHubOnly(h, waitMs = 60000) {
  const t0 = Date.now();
  if (h.hubId) endKnown(h.hubId, `the hub of ${h.tag}`, 'SIGTERM');
  while (Date.now() - t0 < waitMs) { try { process.kill(h.hub, 0); } catch { break; } await sleep(50); }
  try { if (strace) strace.kill('SIGTERM'); } catch { } await sleep(500); strace = null; hubId = null;
  return Date.now() - t0;
}
async function stopHub(h, sig = 'SIGTERM', waitMs = 30000) {
  const t0 = Date.now();
  if (h.hubId) endKnown(h.hubId, `the hub of ${h.tag}`, sig);
  while (Date.now() - t0 < waitMs) { try { process.kill(h.hub, 0); } catch { break; } await sleep(50); }
  const ms = Date.now() - t0; h.byItself = !alive(h);   // r17152: read BEFORE the harness's own end below
  endHub(); await sleep(300); return ms;
}
/** r17152: a hub's exit in words: its OWN line alone says what it wrote and left. A hub that is gone without one may have died on its way out,
 *  and one that the harness ended at its bound is said so (at 2 600 ms a call a hub still at its writes was cut at 60 s and read as «under
 *  250 ms, nothing left»): what was left is not known in either. Every scene here stops a hub that owes a write, so its line is asked */
const alive = (h) => { try { process.kill(h.hub, 0); return true; } catch { return false; } };
const exitSaid = (h, line, ms) => line || (h.byItself ? `(NO EXIT LINE: the hub was gone ${(ms / 1000).toFixed(1)} s after the stop was asked, with no line «exit: N stores written» — what was left is not known)` : `(NO EXIT LINE: the hub had not ended ${(ms / 1000).toFixed(1)} s after the stop was asked and THE HARNESS ENDED IT there — what was left is not known)`);
/** what the exit waited for, in the hub's own words: «<store> <seconds> s» */
const exitWaits = (log) => [...String(log).matchAll(/WAITED ([\d.]+) s on (\S+?)(?:\.write)?'s write \(the exit[;)]/g)].map((m) => `${m[2]} ${m[1]} s`);
// 主开发 r17149 — WHAT A FRESH HUB's START STILL OWES THE INDEX. Its first complete listing of the Agents account finds none of the seed's
// conversations in the roster and marks each as no longer listed: one change of every row, past the journal's 8 MB bound, so ONE WHOLE WRITE of
// index.json (the journal's law 4). The listing waits for that write and only then keeps in adapters.json that it is complete. A hub killed
// before it leaves an account never listed whole: the next hub lists it again and owes the whole write anew — box row 3886 at 15d: owed 9.4 s
// and not begun at the kill (the writer's lane held the start's other files), and the second hub's stop wrote it, as a stop must
const DUMP = { STORE_SLOW_DUMP_MS: '250' };   // these scenes read the writer's own list: the preload's dump four times a second
/** what the writer's OWN list says of index.json, at its first dump from `since` on → { owed: true | false | null (not read), words, row } */
const owedIndex = async (h, since) => {
  const t0 = Date.now(); let sl = null;
  while (Date.now() - t0 < 10000) { sl = slowOf(h); if (sl && Array.isArray(sl.writer) && sl.at >= since) break; sl = null; await sleep(50); }
  if (!sl) return { owed: null, row: null, words: 'the writer\'s own list was not read in 10 s' };
  const row = sl.writer.find((x) => /channels\/index\.json$/.test(x.file)) || null, owed = !!row && (row.inflight || row.dirty);
  return { owed, row, words: !owed ? 'nothing was owed for index.json' : row.inflight ? 'the whole write of index.json was in flight' : `the whole write of index.json was owed for ${(row.oldestAgeMs / 1000).toFixed(1)} s and not begun` };
};
/** WHAT THE HUB'S OWN LOG SAYS OF ITS ONE-TIME STEPS → { began: [id], missing: [words] } (主开发 r17164). The runner says «<id> ✓ (stepped)»
 *  BEHIND the durable write of the ledger it was handed (src/migration-runner.js), so a step is on disk where that line stands, and no ledger
 *  is known by name here: migrations.json holds most, the channels engine keeps one of its own (channels/files-moved.json). A ledger whose
 *  write FAILED is said on the line right before that ✓, and is no end */
const stepsOf = (log) => {
  const began = [...new Set([...log.matchAll(/^\[migrate\] (\S+) started \(stepped/gm)].map((m) => m[1]))], landed = new Map();
  for (const m of log.matchAll(/^(\[migrate\] ledger write failed[^\n]*\n)?\[migrate\] (\S+) ✓ \(stepped\)/gm)) landed.set(m[2], !m[1]);
  const threw = new Set([...log.matchAll(/^\[migrate\] (\S+) FAILED /gm)].map((m) => m[1]));
  const missing = began.filter((id) => landed.get(id) !== true).map((id) => (landed.has(id) ? `the step ${id} ended and the write of its ledger FAILED` : threw.has(id) ? `the step ${id} FAILED` : `the step ${id} began and has not ended`));
  return { began, missing: began.length ? missing : ['no one-time step was read in the hub\'s log'] };
};
/** THE RUNNER'S OWN LINES for one step that ended, in the order it says them (主开发 r17173): src/migration-runner.js itself, run here over a
 *  ledger of this suite's own that takes its write, or (`refused`) one that does not, a folder standing at the name of its temp. The
 *  control in (b) types none of the runner's words, so a line the runner comes to word otherwise turns it red */
const stepSaid = async (id, refused) => {
  const dir = path.join(ROOT, refused ? 'ledger-refused' : 'ledger-kept'), ledgerPath = path.join(dir, 'migrations.json'), said = [], say = (l) => said.push(String(l));
  fs.mkdirSync(refused ? ledgerPath + '.tmp' : dir, { recursive: true });
  await new Promise((r) => require(path.join(REPO, 'src/migration-runner.js')).runMigrations({ ledgerPath, migrations: [{ id, run: async () => {} }], log: say, warn: say, onLate: r }));
  return said;
};
/** THE START'S OWN WORK IS ON DISK, bounded: every one-time step the hub's log says it began has ended behind its ledger, the Agents account's
 *  listing is kept as complete in adapters.json (written only after index.json), and nothing is owed for index.json. Past the bound NOT FORMED,
 *  what is missing by name; a hub that is GONE meanwhile is `dead`, a red of its leg and never a skip. `index: false` = the first two alone
 *  (a busy index is owed most of the time) */
const startDone = async (h, { boundMs = 180000, index = true } = {}) => {
  const read = (f) => { try { return JSON.parse(fs.readFileSync(path.join(h.wtB, 'data', f), 'utf8')); } catch { return null; } };
  const t0 = Date.now(); let began = [], miss = [];
  do {
    const owed = index ? await owedIndex(h, Date.now()) : { owed: false };
    const steps = stepsOf(fs.readFileSync(h.logf, 'utf8')); began = steps.began;
    const acct = ((read('channels/adapters.json') || {}).adapters || []).find((a) => a && a.id === 'agents');
    miss = [...steps.missing];
    if (!(acct && acct.discovery && acct.discovery.complete === true)) miss.push('the first listing of the Agents account is not kept as complete in adapters.json');
    if (owed.owed !== false) miss.push(owed.words);
    if (!alive(h)) return { ms: Date.now() - t0, steps: began.length, dead: true, notFormed: `the hub was gone ${((Date.now() - t0) / 1000).toFixed(1)} s into the wait for its start's own work (${miss.join('; ') || 'all of it on disk'})` };
    if (!miss.length) return { ms: Date.now() - t0, steps: began.length };
    await sleep(250);
  } while (Date.now() - t0 < boundMs);
  return { ms: Date.now() - t0, steps: began.length, notFormed: `the start's own work was not on disk in ${Math.round(boundMs / 1000)} s: ${miss.join('; ')}` };
};
/** a stop asked, the folder watched until index.json's temp file is seen, the hub has ended or 60 s went by; then a SIGKILL */
const stopAndLook = async (h, dir) => {
  endKnown(h.hubId, `the hub of ${h.tag}`, 'SIGTERM');
  let tmp = null; const t0 = Date.now();
  while (Date.now() - t0 < 60000 && !tmp) { tmp = fs.readdirSync(dir).find((f) => /^index\.json\.tmp/.test(f)) || null; if (!tmp) { try { process.kill(h.hub, 0); } catch { break; } await sleep(20); } }
  const ms = Date.now() - t0, ended = !alive(h);   // read BEFORE the SIGKILL below
  await sleep(150);
  const inWhole = !!tmp && fs.existsSync(path.join(dir, tmp));
  const said = /\[store-write\] exit: \d+ stores? written/.test(fs.readFileSync(h.logf, 'utf8'));   // the hub's own word of its exit
  await stopHub(h, 'SIGKILL', 5000);
  return { tmp, ms, ended, inWhole, said };
};
/** THE JUDGE of such a stop. Its law (row B-f37d A1) speaks of a stop with nothing owed for index.json: the journal lands and index.json is not
 *  written, by a hub that says its exit and ends. Where the whole write WAS owed the scene is not formed, and a temp file is that owed write
 *  (`asks: false` = its red, which does not ask) */
const stopJudge = ({ owed, tmp, ms, ended, inWhole, said, asks = true }) => {
  const secs = (ms / 1000).toFixed(1), end = ended ? (said ? 'the hub ended by itself' : `the hub was gone after ${secs} s with no line «exit: N stores written»`) : tmp ? `the hub was still at its exit when that file was seen, ${secs} s after the stop, and was ended there` : `the hub had not ended in ${secs} s (the harness bound) — then SIGKILL`;
  if (asks && owed.owed !== false) return { formed: false, law: null, words: `before the stop ${owed.words}${owed.owed ? ` — a stop writes what is owed${tmp ? `, so the temp file ${tmp} is that owed write` : ''}` : ''}` };
  return { formed: true, law: !tmp && ended && said, words: `the exit ${tmp ? `WROTE index.json (its temp ${tmp} seen${inWhole ? ', the SIGKILL inside it' : ''})` : 'wrote no index.json'}; ${end}` };
};
/** a leg not judged, by name — COUNTED: the closing line of a run with one never reads as green (主开发 r17154) */
let skips = 0; const skipLeg = (words) => { skips++; console.log(`  ⊘ SKIP${words}`); };
const notFormed = (what, why) => skipLeg(`: ${what} — NOT JUDGED: NOT FORMED, ${why} (主开发 r17149)`);
const req = (method, p, body) => new Promise((r) => { const b = body ? JSON.stringify(body) : null; const q = http.request({ host: '127.0.0.1', port: PORT, method, path: p, headers: b ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(b) } : {} }, (res) => { res.resume(); res.on('end', () => r(res.statusCode)); }); q.on('error', () => r(0)); if (b) q.end(b); else q.end(); });
async function createChats(n) {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); const got = []; ws.on('message', (d) => { try { const m = JSON.parse(d); if (m.type === 'created') got.push(m.reqId); } catch { } }); ws.on('error', () => { });
  // round 2: at 1 200 ms per call the hub's socket took longer than 5 s to open (the (h) run threw «not open»): up to 30 s, and a
  // socket that never opened is SAID (no conversation made) — never a throw that ends the suite
  await new Promise((r) => { ws.on('open', r); setTimeout(r, 30000); });
  if (ws.readyState !== 1) { info(`the hub's socket did not open in 30 s (readyState ${ws.readyState}) — no conversation created`); try { ws.terminate(); } catch { } return 0; }
  for (let i = 0; i < n; i++) { fs.mkdirSync(path.join(WORK, 'P' + i), { recursive: true }); ws.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: path.join(WORK, 'P' + i), cols: 80, rows: 24, reqId: 'q' + i })); const t = Date.now(); while (Date.now() - t < 30000 && !got.includes('q' + i)) await sleep(50); }
  ws.close(); return got.length;
}
/** the busy stretch: a mark every 200 ms, a usage walk every 10 s — the marks' times kept */
async function busy(h, ms) {
  const marks = [], codes = {}; let i = 0; const from = Date.now();
  const mt = setInterval(async () => { const at = Date.now(); const id = h.seed.ids[(i++ * 7) % h.seed.ids.length]; const m = { at, id, ms: null }; marks.push(m); const c = await req('POST', `/api/channels/agents/${id}/read`, { at }); m.ms = Date.now() - at; codes[c] = (codes[c] || 0) + 1; }, 200);
  const st = setInterval(() => { req('GET', '/api/usage-stats'); }, 10000);
  await sleep(ms); clearInterval(mt); clearInterval(st); await sleep(400);
  return { from, to: Date.now(), marks, codes };
}
/** the index's writes in [from, to] from strace's own renames (any thread): count, MB, a minute */
function paceOf(h, from, to) {
  let n = 0;   // one START line per rename (a delayed one is «<unfinished …>», resumed later)
  try { for (const l of fs.readFileSync(h.sl, 'utf8').split('\n')) { const m = /^\d+\s+(\d+\.\d+)\s+rename(?:at2?)?\(.*"[^"]*channels\/index\.json"(?:[,)]| <unfinished)/.exec(l); if (!m) continue; const t = +m[1] * 1000; if (t >= from && t <= to) n++; } } catch { }
  const min = (to - from) / 60000; return { writes: n, perMin: +(n / min).toFixed(1), mbPerMin: +((n * h.seed.bytes) / 1048576 / min).toFixed(0) };
}
/** round 3 (law 1): every whole-file store's writes in [from, to] from strace's OWN rename starts (any thread) → Map(relative
 *  file → [ms…]) — the longest stretch between two writes of a store that changes all the time is its oldest change's age */
function renamesOf(h, from, to) {
  const by = new Map();
  try { for (const l of fs.readFileSync(h.sl, 'utf8').split('\n')) {
    const m = /^\d+\s+(\d+\.\d+)\s+rename(?:at2?)?\((.*)$/.exec(l); if (!m || /^\s*<\.\.\./.test(m[2])) continue;
    const q = [...m[2].matchAll(/"([^"]*)"/g)].map((x) => x[1]); const dest = q[1]; if (!dest || !dest.includes('/data/')) continue;
    const t = +m[1] * 1000; if (t < from || t > to) continue;
    const rel0 = dest.slice(dest.indexOf('/data/') + 1); (by.get(rel0) || by.set(rel0, []).get(rel0)).push(t);
  } } catch { }
  return by;
}
/** the main loop's gaps ≥ 250 ms in [from, to], each with the main-thread sync calls inside it (by site, by file) */
function holdsOf(h, from, to) {
  const s = slowOf(h); if (!s) return null;
  const big = s.gaps.filter((g) => g.end >= from && g.end - g.ms <= to && g.ms >= 250);
  const rows = big.map((g) => { const inside = s.calls.filter((c) => c.at < g.end && c.at + c.ms > g.end - g.ms); return { ms: g.ms, end: g.end, calls: inside.map((c) => ({ site: c.site, fn: c.fn, file: c.file, ms: c.ms })) }; });
  const movedCalls = s.calls.filter((c) => c.at >= from && c.at <= to && c.ms >= 250 && MOVED.test(c.file || ''));
  return { gaps: rows, movedCalls, s };
}
const siteSummary = (gaps) => { const m = new Map(); for (const g of gaps) { const k = g.calls.length ? [...new Set(g.calls.map((c) => `${c.site} ${c.fn}(${c.file})`))].join(' + ') : '(no sync fs call on the main thread)'; const r = m.get(k) || { n: 0, ms: 0, max: 0 }; r.n++; r.ms += g.ms; r.max = Math.max(r.max, g.ms); m.set(k, r); } return [...m].sort((a, b) => b[1].ms - a[1].ms); };

const table = { tree: OTHER || REPO, delayMs: DELAY, busyMs: BUSY_MS, runs: {}, loads: [] };
// THE BOX'S LOAD beside every number (the coordinator's rule: measure under whatever the box carries, state it, never add load)
const loadNow = (leg) => { try { const l = fs.readFileSync('/proc/loadavg', 'utf8').split(' ').slice(0, 3).join(' '); table.loads.push({ leg, at: new Date().toISOString(), load: l }); return l; } catch { return '?'; } };
const save = () => fs.writeFileSync(path.join(OUT, 'table.json'), JSON.stringify(table, null, 1));
async function busyRun(tag, tree, delayMs, { settleMs = 0 } = {}) {
  info(`${tag}: the box's load ${loadNow(tag)}`);
  const h = await boot(tag, tree, delayMs);
  if (!h.readyAt || !h.hub) { ok(false, `${tag}: the hub became ready (${delayMs} ms per call)`, fs.readFileSync(h.logf, 'utf8').slice(-1500)); await stopHub(h, 'SIGKILL', 2000); return null; }
  if (settleMs) await sleep(settleMs);   // (f): the boot's own holds after its first loop turn, before any conversation exists
  const createsAt = Date.now(); const chats = await createChats(3); await sleep(1500);
  const b = await busy(h, BUSY_MS);
  return { h, chats, b, createsAt };
}

console.log(`test-store-slow-storage — tree ${OTHER || REPO}; data dir on bindfs; ${CALLS} delayed per call; out ${OUT}`);
const T0 = Date.now();
VNC = await vncEnv(); PORT = await freePort(); setupStubs();
execFileSync('bindfs', ['--no-allow-other', BACK, MNT]); mounted = true;
const fsLine = (fs.readFileSync('/proc/self/mountinfo', 'utf8').split('\n').find((l) => l.includes(` ${MNT} `)) || '').split(' - ')[1] || '';
ok(verdictOf(/^fuse\.bindfs /.test(fsLine)), `the scratch data dirs live on a real FUSE mount (${fsLine.split(' ').slice(0, 2).join(' ')})`);
const TREE = OTHER || REPO;
const label = OTHER ? 'other tree' : 'this tree';

// ── (b) after: the pace at local speed ──
console.log(`— (b) the pace of the busy index at local speed (${label})`);
const r0 = leg('b') ? await busyRun('tree0', TREE, 0) : null;
if (r0) {
  const p = paceOf(r0.h, r0.b.from, r0.b.to); table.runs.tree0 = { pace: p, marks: r0.b.codes, chats: r0.chats }; save();
  ok(r0.b.codes['200'] > 0 && !Object.keys(r0.b.codes).some((c) => c !== '200'), `the index is marked through POST /api/channels/agents/<id>/read every 200 ms (${JSON.stringify(r0.b.codes)})`);
  info(`${label}: ${p.writes} index writes in ${Math.round((r0.b.to - r0.b.from) / 1000)} s = ${p.perMin} a minute, ${p.mbPerMin} MB a minute (index ${(r0.h.seed.bytes / 1048576).toFixed(1)} MB)`);
  if (!OTHER) ok(p.perMin <= 10 && p.mbPerMin <= 250, `AFTER: the busy ${(r0.h.seed.bytes / 1048576).toFixed(0)} MB index is written at its stated pace — ${p.perMin} writes / ${p.mbPerMin} MB a minute (≤ 10 / ≤ 250)`);
  // 主开发 r17154 (4): at local speed no storage holds the start's own work back: a listing or a step that is not kept there is a find about the product
  if (!OTHER) { const s0 = await startDone(r0.h, { boundMs: 15000, index: false }); ok(!s0.notFormed, `(b) at local speed the start's own work is kept: its ${s0.steps} one-time step(s) ended behind their ledgers, its first listing of the Agents account complete`, s0.notFormed);
    // the reader's CONTROL over this very log: one step's end taken out, or said behind a ledger whose write failed, is named; so is a log with no step.
    // What is taken out and what is laid in are the runner's own lines (stepSaid), read by the same reader first
    const log0 = fs.readFileSync(r0.h.logf, 'utf8'), one = stepsOf(log0).began[0], names = (t) => stepsOf(t).missing.some((w) => w.includes(one));
    const kept = one ? await stepSaid(one, false) : [], refused = one ? await stepSaid(one, true) : [], end0 = kept.at(-1) || '(no line)', behind = refused.slice(-2).join('\n');
    ok(!!one && !names(kept.join('\n')) && names(refused.join('\n')) && !names(log0) && log0.includes(`\n${end0}\n`) && names(log0.split(end0).join('')) && names(log0.split(end0).join(behind)) && stepsOf('').missing.length === 1, `(b) CONTROL: the same reader names a step whose end is not in the log, one whose ledger was not written, and a log with no step at all (planted on ${one}, in the runner's own lines)`, { kept, refused }); }
  await stopHub(r0.h);
}

// ── (a) + (f) + (c) at 500 ms per call ──
console.log(`— (a) (f) (c) ${DELAY} ms per call (${label})`);
if (guard()) { ok(false, `thermal stop: ${guard()}`); process.exit(1); }
const r5 = !leg('a') ? null : await busyRun('tree500', TREE, DELAY, { settleMs: OTHER ? 0 : 12000 });
if (r5) {
  const H = holdsOf(r5.h, r5.b.from, r5.b.to);
  const movedGaps = H ? H.gaps.filter((g) => g.calls.some((c) => MOVED.test(c.file || ''))) : [];
  table.runs.tree500 = { holds: H && H.gaps, bootMs: r5.h.bootMs }; save();
  const sum = H ? siteSummary(H.gaps) : [];
  info(`${label}: ${H ? H.gaps.length : '?'} main-loop holds ≥ 250 ms in the ${Math.round((r5.b.to - r5.b.from) / 1000)} s busy stretch`);
  for (const [k, v] of sum) info(`   ${v.n} × ${k} — ${(v.ms / 1000).toFixed(1)} s in all, max ${v.max} ms`);
  if (!OTHER) {
    ok(gateOf(H) && movedGaps.length === 0 && H.movedCalls.length === 0, `(a) the four moved stores (channels index, session-meta, usage cursors, rates.json) cause NO main-thread hold ≥ 250 ms at ${DELAY} ms per call`, { movedGaps: movedGaps.slice(0, 4), movedCalls: H && H.movedCalls.slice(0, 4) });
    // (f) the boot split at the first loop turn — /api/boot-trace's own numbers: `mainMs` (the main module) + the listen
    //     callback's hold (it ran before the first turn and printed «Ready.»), then the holds AFTER the first turn until the
    //     creates began (hub-relative ms = epoch − startedAt)
    let bt = null; try { bt = JSON.parse(await new Promise((r) => http.get({ host: '127.0.0.1', port: PORT, path: '/api/boot-trace' }, (res) => { let d = ''; res.on('data', (c) => { d += c; }); res.on('end', () => r(d)); }).on('error', () => r('null')))); fs.writeFileSync(path.join(OUT, 'boot-trace-tree500.json'), JSON.stringify(bt)); } catch { bt = null; }
    if (bt && Number.isFinite(bt.mainMs)) {
      const listen = (bt.holds || []).find((x) => x.name === 'listen' || x.label === 'listen' || x.step === 'listen') || null;
      const firstTurn = bt.mainMs + (listen ? listen.ms : 0) + (bt.startAt || 0);
      const endAt = r5.createsAt - bt.startedAt + (bt.startAt || 0);
      const after = (bt.holds || []).filter((x) => x !== listen && x.at >= firstTurn - 5 && x.at < endAt && x.ms >= 250);
      const readyRel = r5.h.readyAt - bt.startedAt + (bt.startAt || 0);
      table.runs.tree500.boot = { mainMs: bt.mainMs, listenHoldMs: listen ? listen.ms : null, firstTurnMs: Math.round(firstTurn), readyMs: Math.round(readyRel), afterTurn: { holds: after.length, ms: after.reduce((n, x) => n + x.ms, 0), largest: after.slice().sort((p2, q) => q.ms - p2.ms).slice(0, 3).map((x) => ({ ms: x.ms, at: x.at, name: x.name || x.label || x.step || null })) }, untilMs: Math.round(endAt) };
      const mig = (bt.steps || []).find((x) => x.name === 'migrations') || null;
      table.runs.tree500.boot.migrations = mig ? { at: Math.round(mig.at), ms: Math.round(mig.ms), shareOfReady: +(mig.ms / readyRel).toFixed(3) } : null;
      info(`(f) the migrations' own step: ${mig ? `${Math.round(mig.ms)} ms at ${(mig.at / 1000).toFixed(1)} s — ${(100 * mig.ms / readyRel).toFixed(1)} % of boot-to-Ready (${(readyRel / 1000).toFixed(1)} s)` : 'not in the trace'}`);
      info(`(f) boot at ${DELAY} ms per call: the FIRST LOOP TURN at ${(firstTurn / 1000).toFixed(1)} s (main module ${(bt.mainMs / 1000).toFixed(1)} s + the listen callback ${listen ? (listen.ms / 1000).toFixed(1) : '?'} s, which printed «Ready.» at ${(readyRel / 1000).toFixed(1)} s); AFTER it, until the first conversation was created (${(endAt / 1000).toFixed(1)} s), ${after.length} hold(s) ≥ 250 ms = ${(after.reduce((n, x) => n + x.ms, 0) / 1000).toFixed(1)} s (largest ${after.map((x) => x.ms).sort((p2, q) => q - p2).slice(0, 3).join(', ')} ms)`);
    }
    if (bt && Number.isFinite(bt.mainMs)) {   // each boot hold after the first turn, by the main-thread sync calls inside it
      const sl = slowOf(r5.h), base = bt.startedAt - (bt.startAt || 0), b0 = table.runs.tree500.boot;
      for (const x of (bt.holds || []).filter((y) => y.at >= b0.firstTurnMs - 5 && y.at < b0.untilMs && y.ms >= 250).sort((p2, q) => q.ms - p2.ms)) {
        const a0 = base + x.at, e0 = a0 + x.ms, by = new Map();
        for (const c of (sl ? sl.calls : [])) if (c.at < e0 && c.at + c.ms > a0) { const k = `${c.site} ${c.fn}(${c.file})`; by.set(k, (by.get(k) || 0) + c.ms); }
        info(`   boot hold ${x.ms} ms${x.name ? ` (${x.name})` : ''}: ${[...by].sort((p2, q) => q[1] - p2[1]).slice(0, 4).map(([k, v]) => `${k} ${Math.round(v)} ms`).join(' + ') || '(no sync fs call on the main thread)'}`);
      }
    }
    ok(!!(bt && Number.isFinite(bt.mainMs)), '(f) the boot split is read from /api/boot-trace (mainMs, the listen hold, the holds after the first turn)');
    ok(!!(table.runs.tree500.boot && table.runs.tree500.boot.migrations), `(f) the migrations' step is in the boot trace (${JSON.stringify(table.runs.tree500.boot && table.runs.tree500.boot.migrations)})`);
    if (bt && Number.isFinite(bt.mainMs)) {
      const sl = slowOf(r5.h), base = bt.startedAt - (bt.startAt || 0), b0 = table.runs.tree500.boot;
      const movedBoot = (sl ? sl.calls : []).filter((c) => c.at >= base + b0.firstTurnMs - 5 && c.at < base + b0.untilMs && c.ms >= 250 && MOVED.test(c.file || '')).map((c) => `${c.site} ${c.fn}(${c.file}) ${Math.round(c.ms)} ms`);
      ok(movedBoot.length === 0, `(f) after the first turn no main-thread call ≥ 250 ms is a moved store's write (the index's ordering writes are awaited off the loop)`, movedBoot.slice(0, 4));
    }
    // (c) SIGTERM right after a change of every moved store
    const id = r5.h.seed.ids[11], at = Date.now() + 7;
    const c1 = await req('POST', `/api/channels/agents/${id}/read`, { at });
    await req('GET', '/api/usage-stats');
    const sigAt = Date.now();
    const stopMs = await stopHub(r5.h, 'SIGTERM', 30000);
    const log = fs.readFileSync(r5.h.logf, 'utf8'); const line = (log.match(/\[store-write\] exit: \d+ stores? written[^\n]*/) || [''])[0];
    let row = null; try { row = ixFamily(path.join(r5.h.wtB, 'data/channels')).conversations[`agents/${id}`]; } catch (e) { row = { error: e.message }; }
    const flushMs = +((/written in (\d+) ms/.exec(line) || [])[1] || NaN);
    table.runs.tree500.sigterm = { stopMs, line, readAtOnDisk: row && row.readAt, want: at }; save();
    info(`(c) SIGTERM ${c1 === 200 ? 'right after a mark + a usage walk' : '(the mark answered ' + c1 + ')'}: ${r5.h.byItself ? 'the hub ended by itself' : 'the hub was ended by the harness'} after ${stopMs} ms; ${exitSaid(r5.h, line, stopMs)}`);
    ok(c1 === 200 && ((gateOf(row) && row.readAt === at) || verdictOf(/NOT written[^\n]*channels-index/.test(line))), `(c) the last index change is on disk (readAt ${row && row.readAt} = ${at}) — or the exit line names the index`, { line, row: row && { readAt: row.readAt } });
    // round 6 (E1): no bound of ours — the exit writes every store owed and says what it wrote; nothing «NOT written»
    ok(gateOf(r5.h.byItself) && gateOf(line) && !/NOT written|bound/.test(line) && !/after the stop signal/.test(log) && verdictOf(Number.isFinite(flushMs)), `(c) the exit flush leaves nothing and no bound of ours is named (${exitSaid(r5.h, line, stopMs)}); the hub ${r5.h.byItself ? 'ended by itself' : 'did NOT end by itself'} in ${stopMs} ms`);
    // LAW D by behaviour: during the shutdown the index reaches its file only through the WRITER — the exit flush (named in its
    // line) or the writer's thread (a write already in flight) — never the store's own flush on the loop, unnamed (what the
    // shutdown did with beginExit() inside a comment: law D's control below)
    const namedD = /\] exit: \d+ stores? written in \d+ ms \([^)]*channels-index\.write/.test(line);
    const ixMainD = (((slowOf(r5.h) || {}).calls) || []).filter((c) => c.at >= sigAt - 50 && /channels\/index\.json/.test(c.file || '') && c.ms >= 250).map((c) => `${c.site} ${c.fn} ${Math.round(c.ms)} ms`);
    ok(verdictOf(namedD) || !ixMainD.length, `(c) LAW D: during the shutdown the index reached its file through the writer — ${namedD ? 'written BY THE EXIT FLUSH (named in its line)' : 'by the writer\'s own thread (no main-thread write of it, none named)'}: ${line.slice(0, 200)}`, { line, ixMainD });
  }
  if (r5.h.hub) await stopHub(r5.h);
}

// ── (d) + (e) at 1.1 s per call ──
// 主开发 r13213 (A): pick 4 reads the channels index IN STEPS AFTER THE PORT OPENS (57e8dee49) — every reader is refused by name, 503
// «being read», until it lands (20–45 s after Ready at 1.1–2.6 s a call). A scene's marks wait for that landing first, in (i)'s warm-loop
// form: a mark on a seed conversation of its own until one answers 200. What the suite NO LONGER reads: a mark made before the landing
// 主开发 r13279: a hub booted AGAIN over another's data folder (reuseOf) holds no seed of its own — its conversations are the first hub's:
// `from` names that hub. A helper that cannot name a conversation says NOT FORMED by name (a cross follows only from the scene's own
// checks), never a throw that ends the suite
const indexLanded = async (h, { from = null, boundMs = 180000 } = {}) => {
  const ids = (h && h.seed && h.seed.ids) || (from && from.seed && from.seed.ids) || null;
  if (!ids || ids.length < 32) return { code: null, notFormed: 'NOT FORMED — no seed conversation to mark (this hub reuses a data folder and no first hub was named)' };
  const t0 = Date.now(); let code = 0, tries = 0;
  while (code !== 200 && Date.now() - t0 < boundMs) { tries++; code = await req('POST', `/api/channels/agents/${ids[31]}/read`, { at: Date.now() }); if (code !== 200) await sleep(500); }
  return code === 200 ? { code, tries, ms: Date.now() - t0 } : { code, tries, ms: Date.now() - t0, notFormed: `NOT FORMED — the index did not land in ${Math.round(boundMs / 1000)} s (the last mark answered ${code})` }; };
if (!OTHER && leg('d')) {
  console.log(`— (d) (e) ${DELAY_KILL} ms per call: SIGKILL with a journal append in flight (the index's changes' road); the witness's words for a bindfs data dir`);
  if (guard()) { ok(false, `thermal stop: ${guard()}`); process.exit(1); }
  const h = await boot('tree1100', TREE, DELAY_KILL, DUMP);
  let waitedD = 0;   // (d)'s wait for the start and its red's below share one bound: the row has 1200 s for all its hubs
  if (!h.readyAt || !h.hub) ok(false, '(d) the hub became ready at 1.1 s per call', fs.readFileSync(h.logf, 'utf8').slice(-1500));
  else formed: {
    // 主开发 r2151 (B-360d unit 1, line 267): a mark's change rides the index's JOURNAL (index-acts.ndjson; index.json is
    // written whole only at its bound, a whole touch, a burst or a stop) — the kill lands with a JOURNAL APPEND IN FLIGHT: a
    // mark's line seen in the file (it grew) while the mark's POST is still unanswered (a durable act answers when the append
    // carrying it lands; the stand-in holds that append's fsync 1.1 s). Three marks land first, one at a time (each answered).
    // The law the leg guards, NOTHING LOST AT A KILL: after it the family parses whole and every answered mark is on disk
    const landedD = await indexLanded(h); info(`(d) the index landed before the marks: ${JSON.stringify(landedD)}`);
    if (landedD.notFormed) { ok(false, `(d) no mark was answered 200 in the whole wait before the kill: ${landedD.notFormed}`, fs.readFileSync(h.logf, 'utf8').slice(-1500)); await stopHub(h, 'SIGKILL', 5000); break formed; }
    const startD = await startDone(h); waitedD = startD.ms; info(`(d) the start's own work before the marks: ${startD.notFormed ? 'NOT on disk' : 'on disk'} after ${(startD.ms / 1000).toFixed(1)} s more (${startD.steps} one-time step(s) began)`);
    if (startD.dead) { ok(false, `(d) the hub lives until its start's own work is on disk: ${startD.notFormed}`, fs.readFileSync(h.logf, 'utf8').slice(-1500)); await stopHub(h, 'SIGKILL', 5000); break formed; }
    if (startD.notFormed) { notFormed('(d) the kill with a journal append in flight, (e) and (d2)', startD.notFormed); await stopHub(h, 'SIGKILL', 5000); break formed; }
    const dir = path.join(h.wtB, 'data/channels'), actsF = path.join(dir, 'index-acts.ndjson'); const before = fs.readFileSync(path.join(dir, 'index.json'));
    const size = () => { try { return fs.statSync(actsF).size; } catch { return 0; } };
    const lineIn = (from, at) => { try { return fs.readFileSync(actsF).subarray(from).toString('utf8').includes(`"readAt":${at}`); } catch { return false; } };   // THIS mark's line, never any growth
    const marks = []; let seen = null; const t0 = Date.now(); let k = 0;
    while (Date.now() - t0 < 60000 && !seen) {
      const id = h.seed.ids[(k++ * 13) % h.seed.ids.length], at = Date.now(), s0 = size(), m = { id, at, code: null, grew: null }; marks.push(m);
      const p = req('POST', `/api/channels/agents/${id}/read`, { at }).then((c) => { m.code = c; });
      while (m.code === null && Date.now() - t0 < 60000) { const s = size(); if (m.grew === null && s > s0 && lineIn(s0, at)) m.grew = { from: s0, to: s, afterMs: Date.now() - at }; if (m.grew && k > 3) break; await sleep(10); }
      if (m.grew && m.code === null && k > 3) { seen = m; break; }
      await Promise.race([p, sleep(65000)]);
    }
    await sleep(100);
    const inFlight = !!seen && seen.code === null;   // its POST still unanswered at the kill: the append carrying it not landed
    await stopHub(h, 'SIGKILL', 5000);
    let fam = null, err = null; try { fam = ixFamily(dir); } catch (e) { err = e.message; }
    const rows = (fam && fam.conversations) || {}, onDisk = (m) => !!rows[`agents/${m.id}`] && rows[`agents/${m.id}`].readAt === m.at;
    const answered = marks.filter((m) => m.code === 200), lost = answered.filter((m) => !onDisk(m)).map((m) => m.id.slice(0, 8));
    const old = fs.readFileSync(path.join(dir, 'index.json')).equals(before), flying = !!seen && onDisk(seen);
    ok(verdictOf(inFlight), `(d) a JOURNAL append was IN FLIGHT when the hub was killed (${seen ? `a mark's line in index-acts.ndjson, ${seen.grew.from} → ${seen.grew.to} bytes ${seen.grew.afterMs} ms after its POST; the POST unanswered at the kill` : 'no unanswered mark\'s line seen in 60 s'})`, marks.slice(-4));
    ok(!!fam && Object.keys(rows).length === CONVS, `(d) after SIGKILL the index family (index.json + its journal, the store's one reader) parses whole — ${Object.keys(rows).length} conversations; the mark in flight ${flying ? 'ON disk (its line whole)' : 'not on disk (the old version)'}; index.json itself ${old ? 'untouched (the journal carried every mark)' : 'rewritten'}`, err);
    ok(marks.length >= 4 && verdictOf(marks.slice(0, 3).every((m) => m.code === 200)), `(d) the three marks before the kill answered 200, one at a time (${marks.slice(0, 3).map((m) => m.code).join(' ') || 'none'})`);
    ok(answered.length >= 3 && !lost.length, `(d) nothing lost at the kill: every mark answered before it is on disk (${answered.length - lost.length} of ${answered.length} answered${lost.length ? '; lost: ' + lost.join(' ') : ''})`, marks.map((m) => ({ id: m.id.slice(0, 8), at: m.at, code: m.code })));
    // (e)'s reader (主开发 r11784): the journal names a mount by its KIND and never by a path since record 3871 (2b1b7df65), so the
    // reader asks no path: the canary's and the witness's lines of THIS hub's own log (the file is this hub's alone); it ticks when at
    // least one names the kind fuse.bindfs and none says «not under a mount»
    const mountWords = (text) => String(text).split('\n').filter((l) => /\[(canary|sync-fs)\]/.test(l));
    const heardMount = (lines) => lines.some((l) => /fuse\.bindfs/.test(l)) && !lines.some((l) => /not under a mount/.test(l));
    const words = mountWords(fs.readFileSync(h.logf, 'utf8'));
    table.runs.tree1100 = { inFlight, seen: seen && seen.grew, marks: marks.length, answered: answered.length, lost: lost.length, flying, indexUntouched: old, words: words.slice(0, 6) }; save();
    info(`(e) ${words.length} canary / witness line(s) in this hub's own log${words[0] ? ': ' + words[0].slice(0, 260) : ''}`);
    ok(heardMount(words), `(e) the canary / witness name the bindfs data dir's mount kind and never say «not under a mount» (${words.length} line(s); ${words.filter((l) => /fuse\.bindfs/.test(l)).length} name fuse.bindfs)`);
    ok(!heardMount([...words, '[sync-fs] a planted line: under no fuse.bindfs mount — not under a mount']), '(e) CONTROL: the same reader over this log with one planted line saying «not under a mount» answers no');
    // (d2) THE STOP WITHOUT ONE TURN (row B-f37d A1, 主开发 r6728 — THE LAW MOVED; was r2287 (3)'s scene, which leaned on the exit's
    // whole index write, close()'s flush({ full: true })): the hub restarted over this very family (its journal replayed at the load),
    // one more mark answered (its journal line landed), a stop asked (SIGTERM) — the exit lands the journal and writes NO index.json
    // (no temp file of it seen until the hub has ended; index + journal = the map), then a SIGKILL after it: the family parses
    // whole, nothing lost. A release stop (a whole write at the exit) is named by its temp file: «the exit wrote index.json»
    // r17149 (2): ITS PREMISE IS READ BEFORE THE STOP, once and without waiting (a restart that owes a whole write of its own is then seen,
    // by name): nothing owed for index.json in the writer's own list; else NOT FORMED, never a red of the law
    const h2 = await boot('tree1100b', TREE, DELAY_KILL, DUMP, { reuseOf: 'tree1100' });
    if (!h2.readyAt || !h2.hub) ok(false, '(d2) the hub restarted over the killed family at 1.1 s per call', fs.readFileSync(h2.logf, 'utf8').slice(-1500));
    else {
      const landedD2 = await indexLanded(h2, { from: h }); info(`(d2) the index landed before the mark: ${JSON.stringify(landedD2)}`);
      const m2 = { id: h.seed.ids[2000], at: Date.now() }; m2.code = await req('POST', `/api/channels/agents/${m2.id}/read`, { at: m2.at });
      const before2 = fs.readFileSync(path.join(dir, 'index.json')), owed2 = await owedIndex(h2, Date.now()), up2 = alive(h2);
      const s2 = await stopAndLook(h2, dir), j2 = stopJudge({ owed: owed2, ...s2 });
      let fam2 = null, err2 = null; try { fam2 = ixFamily(dir); } catch (e) { err2 = e.message; }
      const rows2 = (fam2 && fam2.conversations) || {}, on2 = (m) => !!rows2[`agents/${m.id}`] && rows2[`agents/${m.id}`].readAt === m.at;
      const all2 = [...answered, ...(m2.code === 200 ? [m2] : [])], lost2 = all2.filter((m) => !on2(m)).map((m) => m.id.slice(0, 8));
      const old2 = fs.readFileSync(path.join(dir, 'index.json')).equals(before2);
      if (m2.code === 200 && up2 && !j2.formed) notFormed('(d2) the stop lands the journal only (row B-f37d A1)', j2.words);
      else ok(m2.code === 200 && gateOf(up2) && verdictOf(j2.law), `(d2) restarted over that family, a mark answered (${m2.code}), ${owed2.words}, ${up2 ? 'then a stop' : 'THE HUB GONE BEFORE ITS STOP'}: ${j2.words} — the stop lands the journal only (row B-f37d A1)`);
      ok(!!fam2 && Object.keys(rows2).length === CONVS && !lost2.length, `(d2) after that SIGKILL the family parses whole — index.json the ${old2 ? 'OLD' : 'NEW'} version, ${Object.keys(rows2).length} conversations — and every answered mark is on disk (${all2.length - lost2.length} of ${all2.length}${lost2.length ? '; lost: ' + lost2.join(' ') : ''})`, err2);
      table.runs.tree1100.whole = { owed: owed2, formed: j2.formed, exitWroteIndex: !!s2.tmp, inWhole: s2.inWhole, ended: s2.ended, stopMs: s2.ms, tmp: s2.tmp, version: old2 ? 'old' : 'new', lost: lost2.length }; save();
    }
  }
  // (d2)'s RED (r17149 (3)): a fresh hub stopped WHILE its first listing's whole write is owed. The temp file is seen; the judge names it an owed
  // write, and the judge that does not ask the premise calls it the exit's own, as this suite did
  const h3 = await boot('tree1100r', TREE, DELAY_KILL, DUMP);
  if (!h3.readyAt || !h3.hub) { ok(false, '(d2) RED: the hub became ready at 1.1 s per call', fs.readFileSync(h3.logf, 'utf8').slice(-1500)); await stopHub(h3, 'SIGKILL', 2000); }
  else {
    const t3 = Date.now(), bound3 = Math.max(60000, 180000 - waitedD); let owed3 = await owedIndex(h3, 0);
    while (Date.now() - t3 < bound3 && alive(h3) && !(owed3.row && (owed3.row.writes > 0 || (owed3.owed && !owed3.row.inflight)))) { await sleep(25); owed3 = await owedIndex(h3, 0); }
    if (!alive(h3)) { ok(false, `(d2) RED: the hub lives until its stop — it was gone ${((Date.now() - t3) / 1000).toFixed(1)} s after it was ready`, fs.readFileSync(h3.logf, 'utf8').slice(-1500)); await stopHub(h3, 'SIGKILL', 5000); }
    else if (!(owed3.owed && owed3.row && !owed3.row.inflight)) { notFormed('(d2) RED', `the whole write of the first listing was never read owed and not begun (${owed3.words}, ${((Date.now() - t3) / 1000).toFixed(1)} s)`); await stopHub(h3, 'SIGKILL', 5000); }
    else {
      const s3 = await stopAndLook(h3, path.join(h3.wtB, 'data/channels')), asks = stopJudge({ owed: owed3, ...s3 }), blind = stopJudge({ owed: owed3, ...s3, asks: false });
      table.runs.tree1100r = { owed: owed3, ...s3, asks, blind }; save();
      ok(gateOf(s3.tmp) && !asks.formed && blind.formed && blind.law === false, `(d2) RED: a hub stopped while its start's whole write is owed — NOT FORMED to the judge (${asks.words}); a judge that does not ask the premise makes it a breach of the law (${blind.words})`, { owed3, s3 });
    }
  }
}

// ── (g) THE EXIT, round 6 (E1 — no bound of ours): SIGTERM at 500, 1 200 and 2 600 ms per call, under a stated 6 s grace and
//    the default one — rounds 3–5 cut the first at a third of the grace (2 s); now each writes everything it owes ──
if (!OTHER && leg('g')) {
  console.log('— (g) the exit: SIGTERM right after a mark and a usage walk — a stated 6 s grace and the default, no bound of ours in either');
  const P = require(path.join(TREE, 'src/store-pace.js'));
  table.runs.exitBound = [];
  const SERVICE_MS = P.stopGraceOf({}).graceMs;   // r17152: the service's own grace (90 s): past it the service manager would end the hub in the middle of its writes
  for (const delayMs of [500, 1200, 2600]) {   // 2 600 ms: the owner's hub's measured max rename — where one owed write outgrows the old 2 s bound
    for (const [label2, env2] of [['a stated 6 s grace (rounds 3–5: a 2 s bound)', { VIBESPACE_STOP_GRACE_S: '6' }], ['the default grace', {}]]) {
      if (guard()) { ok(false, `thermal stop: ${guard()}`); process.exit(1); }
      const bnd = P.stopGraceOf({ ...process.env, ...env2 });
      const h = await boot(`exit${delayMs}-${env2.VIBESPACE_STOP_GRACE_S ? 'old' : 'new'}`, TREE, delayMs, env2);
      loadNow(`exit${delayMs}`);
      if (!h.readyAt || !h.hub) { ok(false, `(g) the hub became ready at ${delayMs} ms per call`, fs.readFileSync(h.logf, 'utf8').slice(-800)); await stopHub(h, 'SIGKILL', 2000); continue; }
      await sleep(3000);
      const landedG = await indexLanded(h); info(`(g) ${delayMs} ms per call: the index landed before the mark: ${JSON.stringify(landedG)}`);
      const id = h.seed.ids[23], at = Date.now() + 3;
      const c1 = await req('POST', `/api/channels/agents/${id}/read`, { at });
      await req('GET', '/api/usage-stats');
      const stopMs = await stopHub(h, 'SIGTERM', SERVICE_MS + 30000);   // read to the hub's own end
      const log = fs.readFileSync(h.logf, 'utf8'); const line = (log.match(/\[store-write\] exit: \d+ stores? written[^\n]*/) || [''])[0], keeperSaid = (log.match(/\[store-write\] exit: [\d.]+ s after the stop signal[^\n]*/) || [''])[0];
      let row = null; try { row = ixFamily(path.join(h.wtB, 'data/channels')).conversations[`agents/${id}`]; } catch (e) { row = { error: e.message }; }
      const written = +((/exit: (\d+) stores? written/.exec(line) || [])[1] || 0), flushMs = +((/written in (\d+) ms/.exec(line) || [])[1] || 0);
      const left = /NOT written[^:]*: (.*?) — their last changes/.exec(line);
      const r = { delayMs, grace: label2, graceMs: bnd.graceMs, mark: c1, stopMs, byItself: h.byItself, waits: exitWaits(log), written, flushMs, left: left ? left[1] : null, markOnDisk: !!(row && row.readAt === at), keeperSaid: keeperSaid || null };
      table.runs.exitBound.push(r); save();
      info(`(g) ${delayMs} ms per call, ${label2} (${bnd.graceMs / 1000} s): ${h.byItself ? 'ended by itself' : 'ended by the harness'} after ${(stopMs / 1000).toFixed(1)} s; ${exitSaid(h, line, stopMs)}; the last mark ${r.markOnDisk ? 'ON disk' : 'NOT on disk'}${keeperSaid ? `; the keeper: ${keeperSaid.slice(0, 120)}…` : ''}`);
      const inTime = h.byItself && !!line && stopMs <= SERVICE_MS;   // by its own word: a hub gone without its exit line may have died on its way out
      ok(c1 === 200 && gateOf(r.markOnDisk) && !r.left && !/bound/.test(line) && gateOf(inTime), `(g) ${label2} at ${delayMs} ms per call: nothing left, the last mark on disk — no bound of ours (${inTime ? `ended by itself after ${(stopMs / 1000).toFixed(1)} s, inside the service's own ${SERVICE_MS / 1000} s` : h.byItself && !line ? `GONE after ${(stopMs / 1000).toFixed(1)} s with no line «exit: N stores written»: what was left is not known; it waited for ${r.waits.join(', ') || 'nothing it named'}` : `NOT ended inside the service's own ${SERVICE_MS / 1000} s: ${h.byItself ? 'by itself' : 'by the harness'} after ${(stopMs / 1000).toFixed(1)} s; it waited for ${r.waits.join(', ') || 'nothing it named'}`})`, r);
    }
  }
}

// ── LAW D's RED CONTROL: this tree with the shutdown's beginExit() removed (the round-1 slip — it sat inside a comment) ──
if (!OTHER && leg('D')) {
  console.log('— LAW D control: the same SIGTERM with the shutdown\'s exit START removed (beginExit + the rank-0 flush) — the stores\' own flushes write the index outside the exit');
  if (guard()) { ok(false, `thermal stop: ${guard()}`); process.exit(1); }
  const mutDir = path.join(ROOT, 'mut-d'); fs.mkdirSync(mutDir, { recursive: true });
  for (const f of TREE_FILES) fs.cpSync(path.join(TREE, f), path.join(mutDir, f), { recursive: true });
  // round 3: exitFlush({only:'rank0'}) begins the exit by itself, so the mutant removes the whole START of the exit
  const sj = fs.readFileSync(path.join(mutDir, 'server.js'), 'utf8'), ANCHOR = "try { const SW0 = require('./src/store-writer.js').storeWriter(); SW0.beginExit(); SW0.exitFlush({ only: 'rank0' }); } catch {} ";
  ok(sj.split(ANCHOR).length === 2, 'LAW D control premise: the shutdown begins its exit once (beginExit + the rank-0 flush — the mutant removes exactly that statement)');
  fs.writeFileSync(path.join(mutDir, 'server.js'), editAnchor(sj, ANCHOR, '', "server.js", 'join'));
  const h = await boot('exitD-mut', mutDir, DELAY);
  loadNow('exitD-mut');
  if (!h.readyAt || !h.hub) { ok(false, 'LAW D control: the hub became ready', fs.readFileSync(h.logf, 'utf8').slice(-800)); await stopHub(h, 'SIGKILL', 2000); }
  else {
    await sleep(3000);
    const id = h.seed.ids[29], at = Date.now() + 5;
    const c1 = await req('POST', `/api/channels/agents/${id}/read`, { at });
    const sigAt = Date.now();
    const stopMs = await stopHub(h, 'SIGTERM', 60000);
    const log = fs.readFileSync(h.logf, 'utf8'); const line = (log.match(/\[store-write\] exit:[^\n]*/) || [''])[0];
    const sl = slowOf(h); const onLoop = (sl ? sl.calls : []).filter((c) => c.at >= sigAt - 50 && /channels\/index\.json/.test(c.file || '') && c.ms >= 250).map((c) => `${c.site} ${c.fn} ${Math.round(c.ms)} ms`);
    table.runs.exitDmut = { mark: c1, stopMs, line, onLoop }; save();
    info(`LAW D control: ${h.byItself ? 'ended by itself' : 'ended by the harness'} after ${(stopMs / 1000).toFixed(1)} s; ${line || '(no exit line)'}; the index on the main thread: ${onLoop.slice(0, 3).join(' · ') || 'none ≥ 250 ms'}`);
    // round 3 (law 2): every write goes through the thread now, so the mutant's sign is not a main-thread write — it is the
    // index written by the stores' OWN flushes, outside the exit's order and bound: the line names neither it nor a rank-0 pass
    ok(c1 === 200 && gateOf(h.byItself) && gateOf(/\] exit: \d+ stores? written/.test(line)) && !/\] exit: \d+ stores? written in \d+ ms \([^)]*channels-index\.write/.test(line) && !/the first \d+ before the shutdown/.test(line), `LAW D control is RED without the exit's start: the index was written by the stores' own shutdown flushes, outside the exit's one order and bound — the line names neither it nor a rank-0 pass (${line.slice(0, 160) || 'no exit line'})`, { line, onLoop });
  }
}

// ── (i) THE CRASH PATH (round 3, law 2): the server's own uncaughtException handler on slow storage — a status write in
//    flight, a person's act owed: rank 0 on disk FIRST (before the unmoved stores), inside the crash's own bound, the exit ends
if (!OTHER && leg('i')) {
  console.log('— (i) the crash path at 500 ms per call: a status write in flight, an act owed behind its own file\'s append (two lanes) — rank 0 first; the exit writes everything and ends by itself');
  if (guard()) { ok(false, `thermal stop: ${guard()}`); process.exit(1); }
  // THE SCENE, primed (a first act's append in flight on the act's own lane, so the probed act is OWED at the crash) or not — its RED
  const crashScene = async (tag, prime, patch = null) => {
  const CF = path.join(OUT, `crash-${tag}`);
  const h = await boot(tag, TREE, DELAY, { STORE_SLOW_CRASH_FILE: CF, STORE_SLOW_DUMP_MS: '100' }, { patch });   // r11282: the writer's record every 100 ms — the scene's steps wait by it
  loadNow(tag);
  if (!h.readyAt || !h.hub) { ok(false, `(i) the hub became ready (${tag})`, fs.readFileSync(h.logf, 'utf8').slice(-800)); await stopHub(h, 'SIGKILL', 2000); return null; }
  {
    await sleep(3000);
    // the channels engine answers marks first (its 22 MB index loaded): one mark awaited, then the scene
    let warm = 0; for (let k = 0; k < 20 && warm !== 200; k++) { warm = await req('POST', `/api/channels/agents/${h.seed.ids[30]}/read`, { at: Date.now() }); if (warm !== 200) await sleep(500); }
    // r5897 (law 9 — the scene by a FACT, never a wait): the journal must be the APPEND lane's store in this life before the scene, so
    // the probed act's line is an append. A journal's first write after a start can be a WHOLE write (the store is then the whole lane's
    // until it appends once — the writer's order since r5776 can bring that whole write right before the scene): warm marks until the
    // writer's own record (the preload's dump) says the journal appended, settled; else the scene is not formed — a named skip
    const jRow = () => { const sl = slowOf(h); return sl && (sl.writer || []).find((x) => /channels\/index-acts\.ndjson$/.test(x.file)); };
    let appended = false, warmMarks = 1;
    for (let k = 0; k < 6 && !appended; k++) {
      await sleep(1200);   // the preload's dump is at most 1 s old after it
      const jr = jRow(); appended = !!(jr && jr.appends && jr.lane === 'A' && !jr.dirty && !jr.inflight);
      if (!appended) { warmMarks++; await req('POST', `/api/channels/agents/${h.seed.ids[30]}/read`, { at: Date.now() }); }
    }
    if (!appended) { await stopHub(h, 'SIGKILL', 2000); return { skip: `the journal never appended in this life after ${warmMarks} warm marks (the writer's own record: ${JSON.stringify(jRow() || null)})` }; }
    // 主开发 r20211 (rows 5135 and 5137 of 2027.1.2): EACH STEP STANDS ON A FACT, NONE ON THE CLOCK. What formed the scene for eight rows was luck: the start's last two stepped migrations are written down on the
    // loop (four calls, two seconds here) once the channels' own file has landed. Between 3b4864cb1 and 10f22197a the hub came to open its doors two seconds sooner, so agent-door.json and jobs.lock are
    // asked for before that file and go ahead of it, and the two seconds on the loop fell behind Ready, into the scene: the first act's append landed inside them, and nothing was left for the probed act to wait behind. So: the start's own steps are over; the two files are
    // at rest; the hub is told at which word of the writer it is to crash (the preload), before the acts; and a pair of acts that missed each other is followed by another pair
    const notFormed = async (step) => { await stopHub(h, 'SIGKILL', 2000); return { skip: `not formed: ${step} (the writer's own record: ${JSON.stringify(jRow() || null)})` }; };
    const startSteps = () => { const on = new Set(); for (const m of fs.readFileSync(h.logf, 'utf8').matchAll(/^\[migrate\] (\S+) (started \(stepped|✓ \(stepped\)|FAILED)/gm)) { if (m[2][0] === 's') on.add(m[1]); else on.delete(m[1]); } return [...on]; };
    for (const t0 = Date.now(); startSteps().length && Date.now() - t0 < 60000;) await sleep(100);
    if (startSteps().length) return notFormed(`the start's own steps had not ended in 60 s (${startSteps().join(', ')})`);
    // THE WRITER'S TWO LANES (line 320; the coordinator's r2150 / r2248): in the RUNNING hub an act's journal line is an APPEND, and an
    // append never waits behind ANOTHER file's whole write (law 2: the status write above flies on the whole lane). So the act is
    // made OWED at the crash by its OWN file: a first act's journal append is in flight on the append lane (500 ms per call), and
    // the probed act's line waits behind it (the fence: one job of a file at a time). THE EXIT's order is another: every lane's job
    // in flight settled first (the status write's too), then the owed rank-0 writes, then the road's unmoved stores
    const jFact = async (want) => { const t0 = Date.now(); while (Date.now() - t0 < 5000) { const jr = jRow(); if (jr && want(jr)) return true; await sleep(25); } return false; };
    // 主开发 r13291 (2): THE CONTROL IS FORMED BY CONSTRUCTION. Its premise — the act's append in flight at the crash, NOTHING of the
    // journal owed after the exit's in-flight pass — breaks when the INDEX's whole write is owed or in flight at the crash: its landing
    // inside the exit owes the journal a COMPACTION (one whole rewrite of the lines it does not hold, each once), which the rank-0 pass
    // writes under the rank the act left on the store — the journal's STORE in the first pass, never the act's line again (row 3335: the
    // index in flight from 252 ms before the trigger, landed at +0.267 s; the compaction renamed at +2.276 s; the journal 3 writes, two
    // appends and the compaction). So the control waits for the index to be quiet before its act, and is NOT FORMED by name otherwise
    const iRow = () => { const sl = slowOf(h); return sl && (sl.writer || []).find((x) => /channels\/index\.json$/.test(x.file)); };
    // 主开发 r13311 (1): BOTH the index and the journal quiet by the writer's own record before the act — the compaction an index landing
    // leaves has LANDED (row 3336: the index landed 0.73 s before the trigger, and the act then rode that compaction on W), so the act's
    // line takes its OWN APPEND on the append lane; else NOT FORMED by name, naming what it saw
    const word = (r, what) => (!r ? 'quiet' : r.inflight ? (what === 'journal' ? `in flight on ${r.lane === 'A' ? 'the append lane' : `${r.lane || 'W'} (a compaction)`}` : 'in flight') : r.dirty ? 'owed' : 'quiet');
    const quiet = () => { const ir = iRow(), jr = jRow(); return (!ir || (!ir.inflight && !ir.dirty)) && (!jr || (!jr.inflight && !jr.dirty)); };
    // 主开发 r18680 (the box row at 2.369.463's candidate: 15 s were over while the journal's FIRST compaction of this life was in flight): BY THE TWO FILES' OWN WORD, no clock. What is waited for is a
    // chain that ends: the index's whole write lands when its size and its pace let it, and that landing owes the journal one compaction. While their record goes on it is on its way. Given up, and why
    // said, where the record of both has stood still for longer than the writer lets an owed write wait (30 s for a very large file: MIN_GAP_CEIL_MS, src/store-pace.js), or where more than eight writes of the two have begun: then one follows the other for good
    const atRest = async () => {
      const begun = new Set(), rec = () => [['index', iRow()], ['journal', jRow()]].map(([n, r]) => { if (r && r.inflight) begun.add(n + r.writes); return r ? `${r.writes}/${!!r.inflight}/${!!r.dirty}` : '-'; }).join(' ');
      let was = rec(), since = Date.now(), t0 = since;
      while (!quiet() && begun.size <= 8 && Date.now() - since < 45000) { await sleep(50); const now = rec(); if (now !== was) { was = now; since = Date.now(); } }
      return quiet() ? null : (`before the probed act the index and the journal did not both come to rest: ${begun.size > 8 ? `${begun.size} writes of the two have begun in ${Math.round((Date.now() - t0) / 1000)} s, one behind the other` : 'their record has stood still for 45 s'} (the index ${word(iRow(), 'index')}; the journal ${word(jRow(), 'journal')}) — the act's carrier would not be its own append`);
    };
    const drop = (f) => { try { fs.unlinkSync(f); } catch { } }, struck = () => { const sl = slowOf(h); return (sl && (sl.calls || []).find((c) => c.site === 'crash-trigger')) || null; };
    let id = null, at = 0, pm = null, trig = null, tries = 0;
    while (!trig && tries < 6) {
      const restless = await atRest(); if (restless) return notFormed(restless);
      id = h.seed.ids[31 + 2 * tries]; const first = h.seed.ids[32 + 2 * tries]; at = Date.now() + 9; tries++;
      req('POST', '/api/session-status', { sessionKey: 'crash-probe', state: 'working', reason: `the crash path ${tries}` });   // its durable write: owed or in flight
      if (!(await jFact(() => ((slowOf(h) || {}).writer || []).some((x) => /session-status\.json$/.test(x.file) && (x.inflight || x.dirty))))) return notFormed('the status write was never read');
      fs.writeFileSync(CF, JSON.stringify({ file: 'data/channels/index-acts.ndjson', owed: prime, ...(prime ? {} : { rests: 'data/channels/index.json' }) }));   // it crashes where the journal's append is in flight and (primed) the probed line is owed behind it, or (the control) nothing is, and the index rests too: where its own write began with the act, that pair is passed over, and another one follows
      for (const t0 = Date.now(); !fs.existsSync(CF + '.armed') && Date.now() - t0 < 10000;) await sleep(10);
      if (!fs.existsSync(CF + '.armed')) return notFormed('the hub was never told at which word of the writer to crash');
      let code = null;
      // primed: a first act's append in flight on the append lane, read there; the probed act's line then waits behind it
      if (prime) { req('POST', `/api/channels/agents/${first}/read`, { at: at - 1 }); if (!(await jFact((jr) => jr.inflight && !jr.dirty))) code = 'the first one was not read in flight'; }
      if (code === null) { pm = req('POST', `/api/channels/agents/${id}/read`, { at }); pm.then((c) => { code = c; }); }
      for (const t0 = Date.now(); code === null && !(trig = struck());) { if (Date.now() - t0 > 30000) code = 'the probed act was not answered in 30 s'; await sleep(25); }
      for (let k = 0; !trig && code === 0 && k < 40; k++) { trig = struck(); await sleep(25); }   // (the hub is ending: its last record says so)
      if (!trig) { drop(CF); for (const t0 = Date.now(); fs.existsSync(CF + '.armed') && Date.now() - t0 < 10000;) await sleep(10); trig = struck(); if (!trig) info(`(i) pair ${tries} missed: ${typeof code === 'string' ? code : `the probed act was answered (${code}) before its line stood as asked`}`); }
    }
    if (!trig) return notFormed(`${tries} pairs of acts, and in none was the probed act's line ${prime ? 'owed behind the append in flight' : 'in flight with nothing owed'}`);
    const tC = trig.at; let ended = 0; while (Date.now() - tC < 60000) { try { process.kill(h.hub, 0); } catch { ended = Date.now(); break; } await sleep(25); }
    await pm.catch(() => null);
    const crashMs = ended ? ended - tC : null; endHub(); await sleep(300);
    const log = fs.readFileSync(h.logf, 'utf8'); const line = (log.match(/\[store-write\] exit after the crash: \d+ stores? written[^\n]*/) || [''])[0];
    // r11282: the crash-time dump (the preload's, at the trigger) must still read the scene — the journal in flight, the probed line owed
    // (primed) or not (the control); else the order moved between the last read and the crash: NOT FORMED, by name
    let carrier = null;   // r13311: the carrier of the act's line at the crash — its own append (lane A) or the journal's compaction (a whole write)
    { const sl = slowOf(h), trig = sl && (sl.calls || []).find((c) => c.site === 'crash-trigger'), tick = trig && (sl.series || []).find((x) => x.at >= trig.at), jc = tick && tick.rows.find((x) => /channels\/index-acts\.ndjson$/.test(x.f));
      carrier = jc ? (jc.lane === 'A' ? 'its own append on the append lane' : `the journal's compaction (a whole write on ${jc.lane || 'W'})`) : 'none read';
      if (!prime && jc && jc.lane !== 'A') return { skip: `not formed at the crash: the act's carrier was ${carrier}, not its own append — the exit's pass writes that carrier, which the control cannot tell from a write of that pass (主开发 r13311)` };
      const ic = tick && tick.rows.find((x) => /channels\/index\.json$/.test(x.f));   // r13291 (2): the control's index quiet at the crash too
      if (!prime && ic && (ic.i || ic.d)) return { skip: `not formed at the crash: the index's whole write was ${ic.i ? 'in flight' : 'owed'} at the trigger — its landing inside the exit owes the journal a compaction (the journal's store in the rank-0 pass, never the act's line again; 主开发 r13291)` };
      if (!(jc && jc.i === 1 && jc.d === (prime ? 1 : 0))) return { skip: `not formed at the crash: the crash-time record of the journal reads ${JSON.stringify(jc || null)} (${prime ? 'in flight with the probed line owed' : 'in flight, nothing owed'} was asked)` }; }
    const acts = (() => { try { return fs.readFileSync(path.join(h.wtB, 'data/channels/index-acts.ndjson'), 'utf8'); } catch { return ''; } })();
    let row = null; try { row = ixFamily(path.join(h.wtB, 'data/channels')).conversations[`agents/${id}`]; } catch { }
    const onDisk = acts.includes(`"readAt":${at}`) || !!(row && row.readAt === at);
    const m = /written in (\d+) ms \(([^)]*)\)(?:; the first (\d+) before the crash road's own unmoved stores \(census debt\), which took (\d+) ms)?/.exec(line) || [];
    // 主开发 r13228 (2): the exit line names a store written N times ONCE («x ×N») — expanded to N names before a slice by the COUNT of
    // rank-0 writes (else a store written seven times makes the slice swallow six later names)
    const first = m[3] ? +m[3] : 0, debtMs = m[4] ? +m[4] : null, names = (m[2] || '').split(', ').filter(Boolean).flatMap((x) => { const k = /^(.*) ×(\d+)$/.exec(x); return k ? Array(+k[2]).fill(k[1]) : [x]; });
    const markCode = await Promise.race([pm, sleep(100).then(() => 'no answer (the process ended)')]);
    table.runs[tag] = { crashMs, line, onDisk, first, debtMs, warm, markCode, prime, carrier }; save();
    info(`(i) ${patch ? 'RED scene (no rank-0 pass), ' : prime ? '' : 'CONTROL scene, '}crashed ${crashMs != null ? `→ gone in ${(crashMs / 1000).toFixed(1)} s` : '(never ended in 60 s)'}; ${line || '(no exit line)'}; the act ${onDisk ? 'ON disk' : 'NOT on disk'}; its carrier at the crash: ${carrier}`);
    // r13311: the scene WITH its first act passes on either carrier (its law: the act among the exit's first writes, on disk) — it names it
    return { crashMs, line, onDisk, first, debtMs, names, log, carrier, law: crashMs != null && first >= 1 && /channels-acts\.write/.test(names.slice(0, first).join(',')) && onDisk && !/NOT written|bound|signal|shutdown's/.test(line) && !/exit after the crash: [\d.]+ s after the crash/.test(log) };
  }
  };
  const r = await crashScene('crash500', true);
  const skipped = (x, words) => { if (x && x.skip) { skipLeg(`: ${words} — NOT JUDGED: its scene was not formed (${x.skip}; 主开发 r5135 law 1)`); return true; } return false; };
  if (r && !skipped(r, '(i) LAW 2 on the crash path')) ok(verdictOf(r.law), `(i) LAW 2 on the crash path (its act's carrier: ${r.carrier} — the law holds on either): the act (rank 0) written FIRST — before the crash road's own unmoved stores (${r.debtMs} ms of census debt) — on disk; nothing left, and the process ended BY ITSELF ${r.crashMs} ms after the crash (no keeper: inside the grace)`, { line: r.line, onDisk: r.onDisk, crashMs: r.crashMs });
  // ITS CONTROL (the scene, r2248): no first act (the one-lane scene). On the two lanes the probed act's append is IN FLIGHT at the crash
  // (an append fsyncs, at 500 ms a call), so the exit's in-flight pass settles it — a pass the exit line does not count as first — and
  // the ACT is owed for no rank-0 pass: the same check fails here, so the leg above measures an act that IS owed. Another rank-0 store
  // may still go first (box row 349 at d5128b563: the status write, owed at the crash) — the control judges the act, not the count
  const r0 = await crashScene('crash500-unprimed', false);
  if (r0 && !skipped(r0, '(i) CONTROL (the scene without its first act)')) ok(!r0.law && gateOf(r0.onDisk) && !r0.names.slice(0, r0.first).includes('channels-acts.write'), `(i) CONTROL (the scene without its first act): the act's append was in flight at the crash and settled by the exit's in-flight pass — the act NOT among the exit's first writes (on disk: ${r0.onDisk}; first ${r0.first}${r0.first ? ': ' + r0.names.slice(0, r0.first).join(', ') : ''}) — the check above fails here, as it must`, { line: r0.line, onDisk: r0.onDisk, first: r0.first });
  // ITS RED (the LAW, r2248): the booted copy's crash road with its rank-0 pass REMOVED, so the owed act is written only by the last pass,
  // after the road's own unmoved stores (the census debt) — the check above must fail on the order itself
  const NO_RANK0 = (wt) => { const f = path.join(wt, 'server.js'), s = fs.readFileSync(f, 'utf8'), a = "w0.beginExit({ crash: true }); w0.exitFlush({ only: 'rank0' }); }"; if (s.split(a).length !== 2) throw new Error('the anchor of the red «no rank-0 pass on the crash road» is not in the booted server.js'); fs.writeFileSync(f, s.replace(a, 'w0.beginExit({ crash: true }); }')); };
  const rM = await crashScene('crash500-no-rank0', true, NO_RANK0);
  // pinned to the line it removes (r2719): the law is a conjunction — it also fails when the hub does not end by itself or the exit
  // line changes — so the red asks that the hub DID end by itself, its exit line there, and the act is NOT among the exit's first writes
  if (rM && !skipped(rM, '(i) RED (the crash road\'s rank-0 pass removed)')) { const byItself = rM.crashMs != null && !!rM.line && !/exit after the crash: [\d.]+ s after the crash/.test(rM.log), actFirst = rM.names.slice(0, rM.first).includes('channels-acts.write');
    ok(!rM.law && gateOf(byItself) && !actFirst && verdictOf(rM.onDisk), `(i) RED (the crash road's rank-0 pass removed: the act written only after the unmoved stores): the check above fails FOR THAT LINE — the hub ended by itself (${rM.crashMs} ms after the crash, its exit line there) and the act is NOT among the exit's first writes (first ${rM.first}${rM.first ? ': ' + rM.names.slice(0, rM.first).join(', ') : ''}; ${rM.line || 'no exit line'})`, { line: rM.line, first: rM.first, crashMs: rM.crashMs }); }
}

// ── (k) THE KEEPER IS THERE FROM BOOT (round 6, E3 a): the REAL server.js booted (a stated grace of 3 s), then the install
//    tree (the keeper's own file + store-pace: pipes nobody writes, so an open for reading waits) hangs AND the disk under
//    the telemetry shard the crash road appends to does not answer, and a crash: the keeper's line «after the crash» and the
//    end, one grace after the crash.
//    B-574d (lane card-door-in-chat, 主开发 r11321 / r11376): the crash road's telemetry no longer opens the shard on the main
//    thread — its flush hands the lines to the shard's journal and the writer's exit flush appends them on ITS thread, the
//    main thread waiting for it (futex): the keeper's line names telemetry.write IN FLIGHT and the main thread in futex
//    Round 5's keeper was born at the FIRST store write (a hub that had written nothing loaded it at the crash, from the
//    hanging install: no line, no end)
//    主开发 r18458 (box row 4313): A PIPE AT THE SHARD HANGS NOBODY since the writer's thread opens an append store's file without
//    waiting (ENXIO at once). So the disk is played where it stands: HELD_DISK is preloaded into every thread of the hub, and
//    while the pipe it names is there an open of the shard waits in the kernel for a reader that never comes. The pipe at the
//    shard is the second scene, and all else in it is the same: refused at once, the hub ends BY ITSELF inside the grace ──
if (!OTHER && leg('k')) {
  console.log('— (k) the real server booted, its install tree hanging, then a crash: the disk under the telemetry shard does not answer (the keeper, born at the boot, says the line and ends it at the crash + the grace); a pipe at the shard (refused at once, the hub ends by itself)');
  const GRACE = 3000, d = new Date(), SHARD = `events-${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}.ndjson`;
  // the pipe bears the shard's name, so that a thread that waits in its open reads «openat on …/events-…» to the keeper
  const heldPipe = path.join(ROOT, 'held-disk', SHARD), HELD_DISK = path.join(ROOT, 'held-disk.cjs'), askedBy = heldPipe + '.asked';
  fs.mkdirSync(path.dirname(heldPipe), { recursive: true });
  fs.writeFileSync(HELD_DISK, `'use strict'; const fs = require('fs'), { isMainThread } = require('worker_threads'), PIPE = ${JSON.stringify(heldPipe)}, note = fs.writeFileSync;
const held = (p) => typeof p === 'string' && /\\/data\\/telemetry\\/events-[^/]*\\.ndjson$/.test(p) && fs.existsSync(PIPE);
for (const k of ['openSync', 'appendFileSync', 'writeFileSync']) { const was = fs[k]; fs[k] = function (p, ...a) {
  if (!held(p)) return was.call(fs, p, ...a);
  note.call(fs, ${JSON.stringify(askedBy)}, isMainThread ? 'the main thread' : 'a thread of its own');
  return was.call(fs, PIPE, ...(k === 'openSync' ? ['a'] : a));   // 'a' waits for a reader: the flags of the asker (O_NONBLOCK) would not
}; }
`);
  /** one hub and its crash, its install tree hanging; `how`: 'disk' (the shard's disk does not answer) | 'pipe' (a pipe stands at the shard) */
  const crashed = async (tag, how) => {
    if (guard()) { ok(false, `thermal stop: ${guard()}`); process.exit(1); }
    const CF = path.join(OUT, `crash-${tag}`);
    const h = await boot(tag, TREE, 0, { STORE_SLOW_CRASH_FILE: CF, VIBESPACE_STOP_GRACE_S: String(GRACE / 1000) }, { also: HELD_DISK });
    if (!h.readyAt || !h.hub) { ok(false, `(k) the hub became ready (${tag})`, fs.readFileSync(h.logf, 'utf8').slice(-800)); await stopHub(h, 'SIGKILL', 2000); return null; }
    await sleep(1500);
    // for the table, read before anything hangs: the hub's thread count and the writer's own count of the store writes it
    // made so far (a fresh hub writes some at its boot; the keeper was started before any)
    const threads = (() => { try { return fs.readdirSync(`/proc/${h.hub}/task`).length; } catch { return null; } })();
    const sl0 = slowOf(h), writesBeforeCrash = sl0 && sl0.writer ? sl0.writer.reduce((n, r) => n + (r.writes || 0), 0) : null;
    const inst = path.join(h.wtB, 'src'), shard = path.join(h.wtB, 'data/telemetry', SHARD);
    for (const n of ['store-exit-keeper.js', 'store-pace.js']) { fs.renameSync(path.join(inst, n), path.join(inst, n + '.away')); execFileSync('mkfifo', [path.join(inst, n)]); }
    try { fs.unlinkSync(askedBy); } catch { }
    if (how === 'pipe') { fs.mkdirSync(path.dirname(shard), { recursive: true }); try { fs.renameSync(shard, shard + '.away'); } catch { } execFileSync('mkfifo', [shard]); }
    else execFileSync('mkfifo', [heldPipe]);
    const tC = Date.now(); fs.writeFileSync(CF, '1');
    let gone = 0; while (Date.now() - tC < 30000) { try { process.kill(h.hub, 0); } catch { gone = Date.now(); break; } await sleep(25); }
    const crashMs = gone ? gone - tC : null; endHub(); await sleep(300);
    for (const n of ['store-exit-keeper.js', 'store-pace.js']) { try { fs.unlinkSync(path.join(inst, n)); fs.renameSync(path.join(inst, n + '.away'), path.join(inst, n)); } catch { } }
    if (how === 'pipe') { try { fs.unlinkSync(shard); fs.renameSync(shard + '.away', shard); } catch { } } else { try { fs.unlinkSync(heldPipe); } catch { } }
    const log = fs.readFileSync(h.logf, 'utf8'), kl = (log.match(/\[store-write\] exit after the crash: [\d.]+ s after the crash[^\n]*/) || [''])[0], line = (log.match(/\[store-write\] exit after the crash: \d+ stores? written[^\n]*/) || [''])[0];
    const asked = (() => { try { return fs.readFileSync(askedBy, 'utf8'); } catch { return 'nobody'; } })();
    const what = how === 'pipe' ? 'a pipe at the shard' : 'the disk under the shard does not answer, asked for it by ' + asked;
    info(`(k) ${what}: the crash → gone in ${crashMs != null ? (crashMs / 1000).toFixed(1) + ' s' : '(never, 30 s)'}; the writer had written ${writesBeforeCrash == null ? '?' : writesBeforeCrash} store write(s) before it; ${kl ? kl.slice(0, 220) + '…' : '(no keeper line)'}${line && ' ' + line}`);
    return { crashMs, line: kl, exitLine: line, asked, writesBeforeCrash, threads, tail: log.slice(-600) };
  };
  const row = ({ tail, ...rest }) => rest;
  const onDisk = await crashed('bootkeeper', 'disk');
  if (onDisk) {
    const { crashMs, line: kl } = onDisk; table.runs.bootKeeper = row(onDisk); save();
    ok(crashMs != null && crashMs >= GRACE - 100 && crashMs < GRACE + 4000 && gateOf(/the grace a service manager gives a stop \(3\.0 s, VIBESPACE_STOP_GRACE_S\) is spent/.test(kl)) && gateOf(/in flight [^;]*\btelemetry\.write\b/.test(kl)) && gateOf(/the main thread is still in futex/.test(kl)) && !/the main thread is still in openat on [^ ]*events-/.test(kl) && gateOf(/ — the writer's exit keeper ends the process now$/.test(kl)) && !/signal|shutdown's/.test(kl),
      `(k) E3 (a): the real server.js, its install tree hanging and its telemetry shard's disk not answering, then a crash — the keeper born at the BOOT said «after the crash» (the telemetry shard's append in flight on the writer's thread, the main thread waiting for it in futex — never in openat on the shard) and ended it ${crashMs} ms after the crash (the grace 3 s)`, onDisk);
  }
  const onPipe = await crashed('bootkeeper-pipe', 'pipe');
  if (onPipe) {
    table.runs.bootKeeperPipe = row(onPipe); save();
    const notWritten = (/; NOT written: ([^\n]*)/.exec(onPipe.exitLine) || ['', ''])[1];
    ok(onPipe.crashMs != null && onPipe.crashMs < GRACE && gateOf(/\btelemetry\.write — /.test(notWritten)) && !onPipe.line,
      `(k) a PIPE at the telemetry shard holds no exit (its open is refused at once): the hub ended BY ITSELF ${onPipe.crashMs} ms after the crash, inside the grace of 3 s, with no word of the keeper, and its exit line names telemetry.write as not written`, onPipe);
  }
}
// ── (j) THE RESTART (round 3, law 3): a file's first version is a fact of the DISK — a hub restarted over its conversations
//    (their dtach sessions alive) updates their metas through the writer: no session-meta write on the main thread ──
if (!OTHER && leg('j')) {
  console.log('— (j) the restart at 1 200 ms per call: the restored conversations\' metas — none written on the main thread');
  if (guard()) { ok(false, `thermal stop: ${guard()}`); process.exit(1); }
  const h1 = await boot('restartA', TREE, DELAY);
  if (!h1.readyAt || !h1.hub) { ok(false, '(j) the first hub became ready', fs.readFileSync(h1.logf, 'utf8').slice(-800)); await stopHub(h1, 'SIGKILL', 2000); }
  else {
    const chats = await createChats(3); await sleep(4000);
    await stopHubOnly(h1);
    const metasOnDisk = (() => { try { return fs.readdirSync(path.join(h1.wtB, 'data/session-meta')).filter((f) => f.endsWith('.json')).length; } catch { return 0; } })();
    loadNow('restartB');
    const h2 = await boot('restartB', TREE, 1200, {}, { reuseOf: 'restartA' });
    if (!h2.readyAt || !h2.hub) { ok(false, '(j) the restarted hub became ready', fs.readFileSync(h2.logf, 'utf8').slice(-800)); }
    else {
      await sleep(15000);   // the restore, the reattaches and their first meta updates
      const sl = slowOf(h2);
      const mainMeta = (sl ? sl.sites : []).filter((r) => /session-meta\//.test(Object.keys(r.files || {}).join(' ')) && /renameSync|writeFileSync/.test(r.fn));
      const mainMetaCalls = mainMeta.reduce((n, r) => n + r.n, 0), holds = (sl ? sl.calls : []).filter((c) => /session-meta\//.test(c.file || '') && c.ms >= 250).map((c) => `${c.site} ${c.fn} ${Math.round(c.ms)} ms`);
      const writer = ((sl && sl.writer) || []).filter((r) => /session-meta\//.test(r.file));
      table.runs.restart = { chats, metasOnDisk, mainMetaCalls, holds, writerMetaWrites: writer.reduce((n, r) => n + r.writes, 0) }; save();
      info(`(j) ${chats} conversations, ${metasOnDisk} metas on disk at the restart: after it ${mainMetaCalls} session-meta write${mainMetaCalls === 1 ? '' : 's'} on the MAIN thread${holds.length ? ` (${holds.slice(0, 3).join(' · ')})` : ''}; ${table.runs.restart.writerMetaWrites} through the writer`);
      ok(chats >= 2 && metasOnDisk >= 2 && mainMetaCalls === 0 && !holds.length, `(j) LAW 3: a hub restarted over ${metasOnDisk} existing metas at 1 200 ms per call writes none of them on the main thread (${table.runs.restart.writerMetaWrites} meta writes went through the writer)`, table.runs.restart);
    }
    await stopHub(h2.hub ? h2 : h1, 'SIGTERM', 60000);
  }
}

// ── (h) THE BUSY MINUTE at 1 200 ms per call (law C): every act answered; every file's writes and MB a minute ──
if (!OTHER && leg('h')) {
  console.log('— (h) the busy minute at 1 200 ms per call: every act\'s answer (p50 / max / unanswered) and MB a minute for EVERY file');
  if (guard()) { ok(false, `thermal stop: ${guard()}`); process.exit(1); }
  const DH = 1200, load0 = loadNow('busy1200');
  const h = await boot('busy1200', TREE, DH);
  if (!h.readyAt || !h.hub) { ok(false, `(h) the hub became ready at ${DH} ms per call`, fs.readFileSync(h.logf, 'utf8').slice(-800)); await stopHub(h, 'SIGKILL', 2000); }
  else {
    const chats = await createChats(3); await sleep(2500);
    const s0 = slowOf(h);
    // the journal's own writes through the minute, by the writer's own numbers (the preload's dump, rewritten every second)
    const jSeries = []; let jOn = true;
    const jPoll = (async () => { while (jOn) { const s = slowOf(h), r = s && (s.writer || []).find((x) => /channels\/index-acts\.ndjson$/.test(x.file)); if (r && (!jSeries.length || jSeries[jSeries.length - 1].at !== s.at)) jSeries.push({ at: s.at, writes: r.writes }); await sleep(250); } })();
    const b = await busy(h, 60000);
    jOn = false; await jPoll;
    await sleep(5000 + 1100);   // the acts still owed get 5 s past the stretch; the preload's dump is at most 1 s old after it
    const s1 = slowOf(h), load1 = loadNow('busy1200-end');
    const lat = b.marks.filter((m) => m.ms != null).map((m) => m.ms).sort((x, y) => x - y);
    const unanswered = b.marks.length - lat.length, p50 = lat[Math.floor(lat.length / 2)] ?? null, max = lat.length ? lat[lat.length - 1] : null;
    const min = (b.to - b.from) / 60000;
    const w0 = new Map(((s0 && s0.writer) || []).map((r) => [r.file, r]));
    const rn = renamesOf(h, b.from, b.to);
    const stretchOf = (f) => { const ts = (rn.get(f) || []).slice().sort((x, y) => x - y); if (!ts.length) return null; let m = ts[0] - b.from; for (let i = 1; i < ts.length; i++) m = Math.max(m, ts[i] - ts[i - 1]); return Math.round(Math.max(m, b.to - ts[ts.length - 1])); };
    const files = ((s1 && s1.writer) || []).map((r) => { const a = w0.get(r.file) || { writes: 0, bytesWritten: 0 }; return { name: r.name, file: r.file, writes: r.writes - a.writes, bytes: r.bytesWritten - a.bytesWritten, maxMs: r.maxMs, failures: r.failures,
      gapMs: r.gapMs, stretchMs: stretchOf(r.file), oldestNowMs: r.oldestAgeMs || 0, maxAgeSinceBootMs: r.maxAgeMs, urgent: !!r.urgent }; })
      .filter((r) => r.writes > 0).map((r) => ({ ...r, perMin: +(r.writes / min).toFixed(1), mbPerMin: +(r.bytes / 1048576 / min).toFixed(3) })).sort((x, y) => y.bytes - x.bytes);
    const okCodes = b.codes['200'] || 0;
    table.runs.busy1200 = { delayMs: DH, load: [load0, load1], chats, acts: { n: b.marks.length, answered: lat.length, ok: okCodes, codes: b.codes, p50, max, unanswered }, files }; save();
    info(`(h) ${b.marks.length} acts in ${Math.round(min * 60)} s at ${DH} ms per call (load ${load0} → ${load1}; ${chats} chat conversations ending turns): answered ${lat.length}, p50 ${p50} ms, max ${max} ms, unanswered ${unanswered} (${JSON.stringify(b.codes)})`);
    for (const r of files) info(`   ${r.file} (${r.name}): ${r.writes} writes = ${r.perMin} a minute, ${r.mbPerMin} MB a minute; its slowest write ${r.maxMs} ms${r.failures ? `, ${r.failures} failures` : ''}; the longest stretch between two of its writes ${r.stretchMs == null ? '(appends — no rename)' : `${(r.stretchMs / 1000).toFixed(1)} s`}; its oldest change still owed at the end ${(r.oldestNowMs / 1000).toFixed(1)} s (the writer's measured max since boot ${(r.maxAgeSinceBootMs / 1000).toFixed(1)} s; its gap ${(r.gapMs / 1000).toFixed(1)} s)`);
    ok(files.length > 0, `(h) the writer's own per-file numbers were read (${files.length} files)`);
    ok(unanswered === 0 && okCodes === b.marks.length, `(h) every act was answered 200 — ${okCodes} of ${b.marks.length} (none waits on an index write; a durable act is the NEXT write)`, b.codes);
    // ROUND 3 (law 1, bound a): an act is on disk within 2K + 1 writes, K = the durable stores owed (here the act journal and
    // the conversations' metas — a binding / a person's act each); the writes' own time is the storage's (each ~${DH} ms)
    const PA = require(path.join(TREE, 'src/store-pace.js')), Kd = Math.max(1, files.filter((r) => /index-acts|session-meta|session-status/.test(r.file)).length), slowA = Math.max(DH, ...files.map((r) => r.maxMs || 0));
    const actBound = PA.actBoundWrites ? PA.actBoundWrites(Kd) * slowA + 1500 : 3 * DH + 1500;
    ok(max != null && max <= actBound, `(h) LAW 1 (a): the slowest act answered in ${max} ms (p50 ${p50} ms) ≤ ${PA.actBoundWrites ? PA.actBoundWrites(Kd) : 3} writes of ${slowA} ms + 1.5 s = ${actBound} ms (${Kd} durable stores could be owed)`);
    const ix = files.find((r) => /channels\/index\.json$/.test(r.file));
    // ROUND 3 (law 1, bound b): the busy index — changed by every mark — is written within its gap plus PACED_BOUND writes,
    // under the stream of acts (round 2: once in the minute; the act queue starved it). 主开发 r2151 (B-360d unit 1, line
    // 267): its changes ride its JOURNAL (index.json is whole only at its bound) — the law is the journal's own pace, quiet
    // (rank 1) lines and acts alike (one file: an append takes every line owed). An append has no rename: its landings are
    // read from the WRITER'S OWN count (the preload's dump every second) — a landing lies between the two dumps where the
    // count rose, and the stretch is measured outermost (the dumps' second counts against the law, never for it)
    const PW = require(path.join(TREE, 'src/store-pace.js')), nPaced = files.filter((r) => !/index-acts/.test(r.file)).length, slowest = Math.max(DH, ...files.map((r) => r.maxMs || 0));
    const jr = files.find((r) => /channels\/index-acts\.ndjson$/.test(r.file));
    const rises = []; for (let n = 1; n < jSeries.length; n++) if (jSeries[n].writes > jSeries[n - 1].writes && jSeries[n].at >= b.from && jSeries[n - 1].at <= b.to) rises.push({ lo: jSeries[n - 1].at, hi: jSeries[n].at });
    const jStretch = rises.length ? Math.round(Math.max(rises[0].hi - b.from, b.to - rises[rises.length - 1].lo, ...rises.slice(1).map((x, n) => x.hi - rises[n].lo))) : null;
    table.runs.busy1200.journal = { stretchMs: jStretch, dumps: jSeries.length, rises: rises.length }; save();
    const jBound = jr ? Math.max(jr.gapMs || 0, 500) + PW.pacedBoundWrites(nPaced) * slowest + 1500 : null;
    ok(!!jr && jr.writes >= 2 && jStretch != null && jStretch <= jBound, `(h) LAW 1 (b): under 5 acts a second at ${DH} ms per call the busy index's journal (index-acts.ndjson — its changes' road) is written ${jr && jr.writes} times; the longest stretch between two of its writes ${jStretch} ms (the writer's own count, ${jSeries.length} dumps) ≤ its gap + ${PW.pacedBoundWrites(nPaced)} writes (${nPaced} paced files) = ${jBound} ms`, jr);
    ok(!ix || ix.mbPerMin <= 250, `(h) the busy index at ${DH} ms per call: ${ix ? `${ix.writes} whole writes, ${ix.mbPerMin} MB a minute` : 'no whole write in the minute'} (≤ 250 MB)`);
    await stopHub(h);
  }
}

// ── (o) channel-store-off-loop (commit 1): THE FAKE ADAPTER ON A SLOW MOUNT at 500 ms per call — the channel store's moved
//    doors never write on the main thread; the writer's own numbers say it wrote them ──
if (!OTHER && leg('o')) {
  console.log('— (o) the fake adapter\'s passes at 500 ms per call: adapters / groups / the outbox / aliases / people / the stamps snapshot never on the main thread');
  if (guard()) { ok(false, `thermal stop: ${guard()}`); process.exit(1); }
  const h = await boot('fake500', TREE, DELAY, { VIBESPACE_CHANNELS_FAKE: '1' });
  loadNow('fake500');
  if (!h.readyAt || !h.hub) { ok(false, '(o) the hub became ready', fs.readFileSync(h.logf, 'utf8').slice(-800)); await stopHub(h, 'SIGKILL', 2000); }
  else {
    // the fake accounts' passes run on their own schedule: wait for the writer's OWN word that adapters.json was written
    const MOVED = /channels\/(adapters|groups|outbox|aliases|poll-stamps)\.json|channels\/poll-stamps\.log|channels\/[^/]+\/people\.json/;   // the stamps' journal too: the store writer's since row B-e5ba
    const adWrites = (sl) => ((sl && sl.writer) || []).filter((r) => /channels\/adapters\.json$/.test(r.file)).reduce((n, r) => n + r.writes, 0);
    let sl = null; const t0 = Date.now();
    while (Date.now() - t0 < 180000) { sl = slowOf(h); if (adWrites(sl) >= 2) break; await sleep(1000); }
    await sleep(3000); sl = slowOf(h);
    const onMain = ((sl && sl.sites) || []).filter((r) => /^src\/channel-store\.js:/.test(r.site) && Object.keys(r.files || {}).some((f) => MOVED.test(f))).map((r) => `${r.site} ${r.fn} ×${r.n}`);
    const holds = ((sl && sl.calls) || []).filter((c) => MOVED.test(c.file || '') && c.ms >= 250).map((c) => `${c.site} ${c.fn} ${Math.round(c.ms)} ms`);
    const journal = ((sl && sl.sites) || []).filter((r) => Object.keys(r.files || {}).some((f) => /channels\/poll-stamps\.log$/.test(f))).reduce((n, r) => n + r.n, 0);
    table.runs.fake500 = { adaptersWrites: adWrites(sl), onMain, holds, journalCalls: journal }; save();
    info(`(o) the writer wrote adapters.json ${adWrites(sl)} time(s); on the main thread: ${onMain.length ? onMain.join(' · ') : 'none of the moved doors\' files'}; the stamps' journal ${journal} call(s)`);
    ok(adWrites(sl) >= 1 && !onMain.length && !holds.length, `(o) at 500 ms per call the fake adapter's passes wrote adapters.json through the writer (${adWrites(sl)}×) and NO moved door's file was written, made or opened for write on the main thread (no hold ≥ 250 ms at them)`, { onMain, holds });
    await stopHub(h, 'SIGTERM', 60000);
  }
}

// ── THE RED CONTROL: the tree before the store writer ──
if (CONTROL && leg('control')) {
  const C = controlTree();
  if (C.error) skipLeg(` the red control — the tree before the store writer could not be read from git (${C.error})`);
  else console.log(`— RED CONTROL: the same busy legs on ${C.sha} (before the store writer)`);
  const b0 = C.error ? null : await busyRun('base0', C.dir, 0);
  if (b0) { const p = paceOf(b0.h, b0.b.from, b0.b.to); table.runs.base0 = { pace: p, sha: C.sha }; save(); info(`before (${C.sha}): ${p.writes} index writes = ${p.perMin} a minute, ${p.mbPerMin} MB a minute`); ok(p.perMin >= 30, `CONTROL (b) is RED before: the busy index is rewritten whole ${p.perMin} times / ${p.mbPerMin} MB a minute`); await stopHub(b0.h); }
  if (guard()) { ok(false, `thermal stop: ${guard()}`); process.exit(1); }
  const b5 = C.error ? null : await busyRun('base500', C.dir, DELAY);
  if (b5) {
    const H = holdsOf(b5.h, b5.b.from, b5.b.to); const moved = H ? H.gaps.filter((g) => g.calls.some((c) => MOVED.test(c.file || ''))) : [];
    table.runs.base500 = { holds: H && H.gaps, sha: C.sha }; save();
    info(`before (${C.sha}) at ${DELAY} ms per call: ${H ? H.gaps.length : '?'} holds ≥ 250 ms, ${moved.length} of them a moved store's write`);
    for (const [k, v] of (H ? siteSummary(H.gaps) : []).slice(0, 6)) info(`   ${v.n} × ${k} — ${(v.ms / 1000).toFixed(1)} s, max ${v.max} ms`);
    ok(moved.length > 0, `CONTROL (a) is RED before: ${moved.length} main-thread holds ≥ 250 ms were a moved store's write`);
    await stopHub(b5.h);
  }
}
{ // B-a2fc (主开发 r16009): what this suite booted, read again at its end by number and start; then its conversations under the four roots
  const rest = await endRest(HUBS, { ms: 10000 }), first = HUB_ROOTS().flatMap((r) => endRootedProcesses(r)), left = HUB_ROOTS().flatMap((r) => endRootedProcesses(r));
  ok(rest.ok && left.length === 0, `B-a2fc: the ${rest.held} hubs this suite identified, of ${boots} it booted, are over, each read by its number and its start, and nothing they started runs on (${first.length} ended here)`, { rest, left });
}
const secs = Math.round((Date.now() - T0) / 1000);
console.log(`\n${fail ? `${fail} FAILED` : skips ? 'NOT WHOLE' : 'ALL PASS'} (${pass}${fail ? ` passed, ${fail} failed` : skips ? ' passed' : ''}) — ${skips} leg(s) skipped${skips ? ', each by its name above' : ''} — ${secs} s; table ${path.join(OUT, 'table.json')}`);
process.exit(fail ? 1 : 0);
