#!/usr/bin/env node
// A FORK IS A FORK WHOEVER ASKS (B-8b7b, hit 2026-10-02): a ws `create
// {fork: true}` sent through the API spawned `claude --resume <parent>` with no
// `--fork-session` — the flag came only from the CLIENT's extraArgs — so the
// "fork" resumed the parent and wrote a stray turn into its transcript (two
// writers on one JSONL, the B-4058 class). Now:
//   ① the claude adapter derives --fork-session (+ --resume-session-at) from
//     the fork fact, the ONE producer; every transport (local dtach, daemon
//     pipe, ssh, dial) composes that argv; a client copy is dropped;
//   ② a pending fork whose own CLI holds its PARENT's id on two consecutive
//     sightings is a resume in disguise: the chain hands its lock to
//     onResumedParent (ws-create kills it before its first turn and answers
//     the creator `fork-resumed-parent`).
// Control: a patched adapter that reads the flag from the client's extraArgs
// again ⇒ an API fork resumes the parent ⇒ ① RED.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { buffersOf } from './lib/hub-data.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152: a planted process number no process can hold
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, m, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('  ✗   ' + m + (extra ? ' — ' + extra : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const read = (p) => fs.readFileSync(path.join(REPO, p), 'utf8');
const codeOnly = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map(l => l.replace(/^\s*\/\/.*$/, '').replace(/\s\/\/ .*$/, '')).join('\n');

const P = 'f2b9c1d0-1111-4222-8333-944455556666', AT = 'a1b2c3d4-0000-4000-8000-000000000001';
function table(mod) {
  const A = new mod.ClaudeCodeAdapter({});
  const argv = (o) => A.buildSessionArgs({ cwd: '/w', mode: 'chat', ...o }).args;
  const has = (a, f) => a.includes(f);
  const count = (a, f) => a.filter(x => x === f).length;
  const fork = argv({ resumeId: P, fork: true });
  const resume = argv({ resumeId: P });
  const at = argv({ resumeId: P, fork: true, forkAt: AT });
  const stale = argv({ resumeId: P, fork: true, forkAt: AT, extraArgs: ['--fork-session', '--resume-session-at', AT, '--verbose'] });
  const noFact = argv({ resumeId: P, extraArgs: ['--fork-session'] });
  const junkAt = argv({ resumeId: P, fork: true, forkAt: '$(touch x)' });
  const newSess = argv({ fork: true });
  return {
    fork: has(fork, '--fork-session') && fork[fork.indexOf('--resume') + 1] === P,
    resume: !has(resume, '--fork-session') && !has(resume, '--resume-session-at'),
    at: has(at, '--fork-session') && at[at.indexOf('--resume-session-at') + 1] === AT,
    staleOnce: count(stale, '--fork-session') === 1 && count(stale, '--resume-session-at') === 1 && has(stale, '--verbose'),
    noFact: !has(noFact, '--fork-session'),
    junkAt: has(junkAt, '--fork-session') && !has(junkAt, '--resume-session-at') && !junkAt.includes('$(touch x)'),
    newSess: !has(newSess, '--fork-session'),
    argv: { fork, at },
  };
}

console.log('— ① the adapter derives the fork flags from the fork fact');
const real = require(path.join(REPO, 'src/adapters/claude-code.js'));
const t = table(real);
ok(verdictOf(t.fork), 'fork:true + resumeId (no extraArgs — the API shape) ⇒ --resume <parent> --fork-session', JSON.stringify(t.argv.fork));
ok(verdictOf(t.resume), 'a plain resume ⇒ neither --fork-session nor --resume-session-at');
ok(verdictOf(t.at), 'forkAt ⇒ --resume-session-at <uuid> beside --fork-session', JSON.stringify(t.argv.at));
ok(verdictOf(t.staleOnce), 'a stale client\'s extraArgs copy ⇒ each flag spelled ONCE (the copy dropped, other extraArgs kept)');
ok(verdictOf(t.noFact), 'extraArgs --fork-session WITHOUT the fork fact ⇒ dropped (a guarded plain resume, never a half-fork the server does not track)');
ok(verdictOf(t.junkAt), 'a fork point that is not id-shaped never becomes an argv token (the fork still forks)');
ok(verdictOf(t.newSess), 'fork:true with no resume id ⇒ nothing to fork from, no flag');

console.log('— ① every transport composes that one argv');
const { buildRemoteExec } = require(path.join(REPO, 'src/remote-shell.js'));
const shq = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
const remote = buildRemoteExec({ cwd: '/w', shq, parts: ['claude', ...t.argv.at.map(shq)] });
ok(verdictOf(remote.includes(`'--resume' '${P}' '--fork-session' '--resume-session-at' '${AT}'`)), 'buildRemoteExec (ssh + dial) carries the adapter\'s fork flags verbatim', remote.slice(-160));
const wc = codeOnly(read('src/ws-create.js'));
ok(gateOf(/let spawnArgs = sessionSpec\.args \|\| \[\];/.test(wc)) && verdictOf(/exe: spawnCmd, args: spawnArgs,/.test(wc)), 'local dtach + daemon pipe: the ONE line (sessionSpawnLine) runs spawnArgs, seeded from the adapter\'s sessionSpec.args');
ok(verdictOf(/forkAt: data\.fork && data\.forkAtUuid \? String\(data\.forkAtUuid\) : null,/.test(wc)), 'ws-create hands the fork point (data.forkAtUuid) to buildSessionArgs, only on a fork');
const sshSrc = codeOnly(read('src/spawn/ssh.js')), dialSrc = codeOnly(read('src/spawn/dial.js'));
ok((sshSrc.match(/spawnArgs\.map\(shq\)/g) || []).length >= 1 && (dialSrc.match(/spawnArgs\.map\(shq\)/g) || []).length >= 1, 'ssh.js / dial.js compose spawnArgs (the adapter argv) into buildRemoteExec');

console.log('— ① ONE producer: no other src file spells the flag in code');
const files = fs.readdirSync(path.join(REPO, 'src'), { recursive: true }).filter(f => /\.(c?js|mjs)$/.test(f));
const spellers = files.filter(f => /['"`]--fork-session\b/.test(codeOnly(fs.readFileSync(path.join(REPO, 'src', f), 'utf8'))));
ok(spellers.length === 1 && spellers[0] === path.join('harnesses', 'claude-transport.js'), 'the --fork-session literal lives in src/harnesses/claude-transport.js only (B-60a0 U3: the claude harness\'s one spelling of its arguments — the adapter\'s builder and the in-wrapper restart read it; the client copy removed)', JSON.stringify(spellers));
const sl = codeOnly(read('src/lib/session-lifecycle.js'));
const doFork = sl.slice(sl.indexOf('async _doForkSession('), sl.indexOf('\n  viewSession(sessionId'));
ok(gateOf(/fork: true,/.test(doFork)) && gateOf(/forkAtUuid: resumeAt \|\| undefined,/.test(doFork)) && !/extraArgs/.test(doFork), 'the client\'s fork create sends the fact (fork + forkAtUuid), no extraArgs');

const M = mutantCopies('fork-flag', REPO);
const adSrc = read('src/adapters/claude-code.js');
const mutSrc = editAnchor(editAnchor(adSrc, "    args.push(...claudeForkArgs({ resumeId, fork: options.fork, forkAt: options.forkAt }));\n", '', "src/adapters/claude-code.js"), "    if (FORK_FLAGS.has(flag)) {", '    if (false) {', "src/adapters/claude-code.js");   // (billing pick alive's cure: the person's extra args are read by normalizeExtraArgs — the adapter's own, shared with the create)
ok(mutSrc !== adSrc && verdictOf(mutSrc.includes('if (false) {')), 'control edit applied (the adapter reads the flag from the client\'s extraArgs again)');
const mt = table(M.load('src/adapters/claude-code.js', mutSrc, 'client-flag'));
ok(!mt.fork && !mt.at, 'control: the client-extraArgs adapter ⇒ an API fork (no extraArgs) RESUMES the parent ⇒ ① RED', JSON.stringify(mt.argv.fork));

console.log('— ② a fork whose own CLI holds its parent\'s id is a resume in disguise');
const LC = require(path.join(REPO, 'src/claude-lock-capture.js'));
const T0 = Date.now() - 5000;
const depth = (m) => (pid) => m[pid] || 0;
const lock = (pid, sessionId, startedAt = T0 + 100) => ({ pid, sessionId, cwd: '/w', startedAt });
const v = (locks, m) => LC.forkResumedParent({ locks, createdAt: T0, seedId: P, pidDepth: depth(m) });
ok(v([lock(7001, P)], { 7001: 1 })?.pid === 7001, 'the nearest own lock names the parent ⇒ that lock (its pid is the writer to stop)');
ok(v([lock(7001, 'f-own')], { 7001: 1 }) === null, 'the fork\'s own new id ⇒ no verdict');
ok(v([lock(7001, P, T0 - 1)], { 7001: 1 }) === null, 'a lock older than the create ⇒ no verdict (never this spawn\'s)');
ok(v([lock(7001, P)], {}) === null, 'the parent\'s lock held by a process OUTSIDE the fork\'s tree (the live parent) ⇒ no verdict');
ok(v([lock(7001, 'f-own'), lock(7002, P)], { 7001: 1, 7002: 2 }) === null, 'a deeper descendant\'s parent-id lock (a claude the fork runs from a tool) ⇒ no verdict (nearest wins)');
ok(LC.pickClaudeLock({ locks: [lock(7001, P)], createdAt: T0, excludeId: P, pidDepth: depth({ 7001: 1 }) }) === null, 'the seed is still never a PICK (the parent never adopts the fork, the fork never adopts the parent)');

function chain({ sightings, proofFn = null }) {
  const session = { _forkRequested: true, claudeSessionId: P, backend: 'claude', createdAt: T0 };
  const active = new Map([['s1', session]]);
  const q = []; const got = { betrayed: null, adopted: null, attempts: 0, steps: 0 };
  let i = 0;
  LC.armLockCapture({ id: 's1', session, activeSessions: active, schedule: (fn) => { q.push(fn); return null; },
    attempt: () => { got.attempts++; return null; }, onAdopt: (x) => { got.adopted = x; },
    proof: proofFn || (() => sightings[i++] || null), onResumedParent: (l) => { got.betrayed = l; } });
  while (q.length && got.steps < 20) { got.steps++; q.shift()(); }
  return got;
}
const L = lock(7001, P);
const c2 = chain({ sightings: [L, L] });
ok(c2.betrayed === L && c2.adopted === null && c2.steps === 2, 'armLockCapture: two consecutive sightings ⇒ onResumedParent(lock), the chain ends, nothing adopted', JSON.stringify(c2));
const c1 = chain({ sightings: [L, null, L, null, null] });
ok(c1.betrayed === null && c1.steps === 20, 'one sighting between clean reads (a lock caught mid-rewrite) ⇒ never a verdict; the capture keeps running');
const cr = chain({ sightings: [], proofFn: () => { throw new Error('torn'); } });
ok(cr.betrayed === null && cr.attempts > 0, 'a proof that throws ⇒ no verdict, the id capture goes on');

const wcFull = read('src/ws-create.js');
const wire = codeOnly(wcFull.slice(wcFull.indexOf('armLockCapture({'), wcFull.indexOf('onAdopt: (lockId)')));
ok(gateOf(/proof: \(\) => captureForkProof\(\{ session, sessionsDir: SESSIONS_DIR, sidecarPath: metaFileW, readPpid \}\)/.test(wire))
  && gateOf(/process\.kill\(Number\(lock\.pid\), 'SIGKILL'\)/.test(wire)) && gateOf(/session\.pty\?\.kill\(\)/.test(wire))
  && gateOf(/code: 'fork-resumed-parent'/.test(wire)) && verdictOf(/reqId: data\.reqId/.test(wire)), 'ws-create: the create chain arms the proof; a verdict SIGKILLs the fork\'s CLI, ends its session and answers the creator fork-resumed-parent');

console.log('— ③ a request that carries the fork flag mints a new conversation or is refused by name (主开发 r13382 / r13426 / r13429, lane lg-providers)');
const KEY_T = 'This {agent} conversation in terminal mode cannot be forked here.', KEY_N = 'This {agent} conversation cannot be forked here.';   // r13536 small 3: «This {agent}…»
const KEY_M = 'This {agent} conversation on {machine} cannot be forked here — its fork would have to be made on that machine.';
const BC = require(path.join(REPO, 'src/backend-caps.js'));
const HAR = require(path.join(REPO, 'src/harnesses'));
const WC = require(path.join(REPO, 'src/ws-create.js'));
const AM = await import(path.join(REPO, 'src/lib/agent-meta.js'));
const labelOf = (b) => HAR.get(b).label;
const wcSrc = read('src/ws-create.js');
// THE TIP's FORM (8ee3f5b90): who mints read off the flag alone — the red of every leg below that names it
const TIP_FORM = editAnchor(wcSrc, 'function forkMinterHere(data, backend) {\n', "function forkMinterHere(data, backend) {\n  return data && data.fork ? 'adapter' : null;\n", 'src/ws-create.js');
const WCtip = M.load('src/ws-create.js', TIP_FORM, 'fork-minter-is-the-flag');
// THE FOLLOW's TIP FORM (90485e4a4, r13536's red): the hub's store minter read off the lazily verified cap (主开发 r13787: the lift lives in
// the one answer, src/backend-caps.js forkMinterOfSession — the red asks the raw row in its place)
const CAP_FORM = editAnchor(wcSrc, 'const who = forkMinterOfSession(backend, ', "const who = require('./backend-caps').forkMinterOf(capsOf(backend), ", 'src/ws-create.js');
const WCcap = M.load('src/ws-create.js', CAP_FORM, 'store-minter-reads-the-cap');
const ocWas = BC.capsOf('opencode').fork, ocPageWas = AM.BACKEND_META.opencode.caps.fork;
{
  // ONE FUNCTION, TWO COPIES OF THE ROWS (主开发 r13429, the one thing to show): forkMinterOf over every harness either side names,
  // both modes, this machine and a paired one — the page's copy (agent-meta) and the hub's rows (backend-caps) answer the same,
  // before the serve's probe has verified OpenCode's fork and after it (the hub's setVerifiedCap; the page's merge of the same answer)
  const ids = [...new Set([...Object.keys(BC.BACKEND_CAPS), ...Object.keys(AM.BACKEND_META)])];
  // r13536: THE HUB's minter is forkMinterHere (the store's fork the store's, verified cap or not); the page's is the function over its
  // copy — ONE direction only may differ: the hub mints for a store where the page was not yet told (never the hub refusing what a page offers)
  const hubOf = (b, mode, here) => WC.forkMinterHere({ fork: true, mode, ...(here ? {} : { hostId: 'h-x' }) }, b);
  const table = () => ids.flatMap((b) => ['chat', 'terminal'].flatMap((mode) => [true, false].map((here) => ({ b, mode, here, hub: hubOf(b, mode, here), page: BC.forkMinterOf(AM.backendFeatureCaps(b), mode, here), pageTold: AM.backendFeatureCaps(b).fork === true }))));
  const told = (r) => r.hub === 'store' && r.page === null && r.here && BC.capsOf(r.b).forkBy === 'store' && !r.pageTold;   // what the page had been told AT that table
  BC.setVerifiedCap('opencode', 'fork', false); Object.assign(AM.BACKEND_META.opencode.caps, { fork: false });
  const before = table();
  BC.setVerifiedCap('opencode', 'fork', true); Object.assign(AM.BACKEND_META.opencode.caps, { fork: true });
  const after = table();
  const at = (t, b, mode, here) => t.find((r) => r.b === b && r.mode === mode && r.here === here) || {};
  const parted = [...before, ...after].filter((r) => r.hub !== r.page && !told(r)), toldRows = before.filter(told);
  ok(parted.length === 0 && ids.length >= 4 && toldRows.length === 2 && after.filter(told).length === 0 && at(before, 'opencode', 'chat', true).hub === 'store' && at(before, 'opencode', 'chat', true).page === null
    && at(after, 'opencode', 'chat', true).page === 'store' && at(after, 'opencode', 'chat', false).hub === null && at(after, 'opencode', 'chat', false).page === null
    && at(after, 'codex', 'terminal', true).hub === null && at(after, 'codex', 'chat', false).hub === 'adapter' && at(after, 'claude', 'terminal', false).page === 'adapter' && at(after, 'antigravity', 'chat', true).hub === null,
    `③ ONE FUNCTION over the page's copy of the caps and the hub's rows: the same answer for every harness either names (${ids.length}), both modes, this machine and a paired one — but ONE direction (r13536): before the serve's probe has told the page, the hub mints OpenCode's store fork on this machine (${toldRows.length} rows) where the page offers none; after it, no row parts`, parted.slice(0, 4));
}
{
  // THE DOOR: the hub's refusal, before anything starts, under the one code — the harness by its own label, the machine by its name
  const ask = (W, b, more = {}) => W.forkRefusalOf({ fork: true, resume: true, resumeId: 'par-1', ...more }, b, more.hostId ? 'Lab box' : null);
  const said = (r, key, params) => !!r && r.code === 'fork-not-here' && !!r.i18n && r.i18n.key === key && JSON.stringify(r.i18n.params) === JSON.stringify(params) && r.message === key.replace(/\{(\w+)\}/g, (m, k) => params[k]);
  const rT = ask(WC, 'codex', { mode: 'terminal' }), rT2 = ask(WC, 'codex'), rN = ask(WC, 'antigravity', { mode: 'chat' }), rM = ask(WC, 'opencode', { mode: 'chat', hostId: 'h-lab' });
  const passes = [ask(WC, 'codex', { mode: 'chat' }), ask(WC, 'codex', { mode: 'chat', hostId: 'h-lab' }), ask(WC, 'claude', { mode: 'terminal' }), ask(WC, 'claude', { mode: 'chat', hostId: 'h-lab' }), ask(WC, 'opencode', { mode: 'chat' }),
    WC.forkRefusalOf({ resume: true, mode: 'terminal', resumeId: 'par-1' }, 'codex')];
  const tip = [ask(WCtip, 'codex', { mode: 'terminal' }), ask(WCtip, 'antigravity', { mode: 'chat' }), ask(WCtip, 'opencode', { mode: 'chat', hostId: 'h-lab' })];
  ok(said(rT, KEY_T, { agent: labelOf('codex') }) && said(rT2, KEY_T, { agent: labelOf('codex') }) && said(rN, KEY_N, { agent: labelOf('antigravity') }) && said(rM, KEY_M, { agent: labelOf('opencode'), machine: 'Lab box' })
    && passes.every((x) => x === null) && tip.every((x) => x === null),
    '③ THE DOOR: a fork nothing mints is REFUSED BY NAME under fork-not-here — a Codex fork in terminal mode (or with no mode: the create reads terminal), a harness that states no fork, an OpenCode fork asked for a conversation on a paired machine (its machine named) — the harness by its OWN label; a fork the adapter makes (Claude anywhere, Codex in chat, here or on a paired machine), OpenCode\'s store fork on this machine and a plain resume pass; RED (the tip\'s form, who mints read off the flag): not one is refused', { rT, rN, rM, passes, tip });
  // 主开发 r13536: A HUB WHOSE SERVE PROBE HAS NOT RUN (just restarted): the store's fork is the store's — the mint answers for itself
  BC.setVerifiedCap('opencode', 'fork', false);
  const ocUnv = ask(WC, 'opencode', { mode: 'chat' }), ocUnvPaired = ask(WC, 'opencode', { mode: 'chat', hostId: 'h-lab' }), ocUnvCap = ask(WCcap, 'opencode', { mode: 'chat' });
  BC.setVerifiedCap('opencode', 'fork', true);
  ok(ocUnv === null && said(ocUnvPaired, KEY_M, { agent: labelOf('opencode'), machine: 'Lab box' }) && said(ocUnvCap, KEY_N, { agent: labelOf('opencode') }),
    '③ r13536 — A HUB WHOSE SERVE PROBE HAS NOT RUN (a hub just restarted, a page open before it still offers Fork): OpenCode\'s store fork on this machine is NOT refused (the store mints; the mint answers for itself); on a paired machine the paired sentence still; RED (the follow\'s tip form, the hub\'s store minter read off the lazy cap): «cannot be forked here» — untrue', { ocUnv, ocUnvPaired, ocUnvCap });
  ok(gateOf(wcSrc.includes("          const forkMinter = data.fork ? forkMinterHere(data, backend) : null;\n          const machineNameOf = ")) && gateOf(wcSrc.includes("          if (data.fork && !forkMinter) {\n            const refusedFork = forkRefusalOf(data, backend, data.hostId ? machineNameOf(data.hostId) : null);"))
    && gateOf(wcSrc.includes("          if (forkMinter === 'store' && data.hostId) {") && wcSrc.indexOf("          if (forkMinter === 'store' && data.hostId) {") < wcSrc.indexOf("          if (data.fork && data.resume && data.resumeId && !data.hostId && typeof harnessOf(backend).store?.forkSession === 'function') {")) && gateOf(wcSrc.includes("          if (capsOf(backend).streamProtocol && data.resume && data.resumeId && !forkMinter) {"))
    && gateOf(wcSrc.includes("  let store = null; try { store = harnessOf(backend).store; } catch { store = null; }\n  return store && typeof store.forkSession === 'function' ? 'store' : null;"))
    && verdictOf(wcSrc.indexOf('const forkMinter = data.fork ? forkMinterHere(data, backend) : null;') < wcSrc.indexOf('&& !forkMinter) {') && !wcSrc.includes('forkMintsNew')),
    '③ the refusal stands BEFORE the guard against a second resume of a live conversation, and the guard waves through only a request that something MINTS (never the flag alone); the store\'s mint is read only where the harness\'s descriptor states the function; r13536 small 1: a store\'s fork that the host-less inference gave a machine is refused by the paired sentence BEFORE the store\'s road (never a fall-through to the parent\'s resume)');
}
{
  // THE MENU: the page's predicate (the same function over the page's copy of the rows), and its two users — the «Fork…» command's
  // condition and the card's Fork button, each read out of src/lib/session-card.js and run; RED: a copy of the page's caps rows with
  // Codex's forkTerminal row cut offers both again on a Codex conversation in terminal mode
  const termApp = { settings: { get: (k) => (k === 'session.defaultMode' ? 'terminal' : undefined) } };
  ok(AM.forkCannotBeMadeIn('codex', 'terminal') === true && AM.forkCannotBeMadeIn('codex', 'chat') === false && AM.forkCannotBeMadeIn('claude', 'terminal') === false && AM.forkCannotBeMadeIn('claude', 'chat', false) === false
    && AM.forkCannotBeMadeIn('opencode', 'chat', true) === false && AM.forkCannotBeMadeIn('opencode', 'chat', false) === true && AM.forkCannotBeMadeIn('antigravity', 'chat') === true
    && AM.forkCannotBeMade({ backend: 'opencode', host: 'h-lab' }, null) === true && AM.forkCannotBeMade({ backend: 'opencode', hostId: 'h-lab' }, null) === true && AM.forkCannotBeMade({ backend: 'opencode' }, null) === false && AM.forkCannotBeMade({ backend: 'codex', webuiMode: 'terminal' }, null) === true
    && AM.forkCannotBeMade({ backend: 'codex' }, termApp) === true && AM.forkCannotBeMade({ backend: 'codex', webuiMode: 'chat' }, termApp) === false,
    '③ THE MENU\'s predicate: a fork cannot be made for Codex in terminal mode (the conversation\'s own mode, else the default), for OpenCode on a paired machine, for a harness that states no fork; it can for Claude anywhere, Codex in chat, OpenCode on this machine (its fork verified)');
  const sc = read('src/lib/session-card.js');
  const cmdLine = sc.split('\n').find((l) => l.startsWith("  registerCommand({ id: 'session.fork',")) || '';
  const BTN_AT = '    if (!forkCannotBeMade(s, app)) {\n', BTN_END = '      actionsDiv.appendChild(forkBtn);\n    }\n';
  const btn = sc.includes(BTN_AT) && sc.includes(BTN_END) ? sc.slice(sc.indexOf(BTN_AT), sc.indexOf(BTN_END, sc.indexOf(BTN_AT)) + BTN_END.length) : '';
  const offers = (P, s) => {
    let cmd = null;
    new Function('registerCommand', 'tr', 'backendFeatureCaps', 'forkCannotBeMade', cmdLine)((c) => { cmd = c; }, (x) => x, AM.backendFeatureCaps, P.forkCannotBeMade);
    const drawn = [];
    new Function('forkCannotBeMade', 's', 'app', 'document', 'ICON', 'tr', 'actionsDiv', btn)(P.forkCannotBeMade, s, null, { createElement: () => ({}) }, { fork: '' }, (x) => x, { appendChild: (el) => drawn.push(el) });
    return { menu: !!cmd && cmd.when({ s, app: null }) === true, card: drawn.length === 1 };
  };
  const amSrc = read('src/lib/agent-meta.js');
  const AMcut = await import(M.write('src/lib/agent-meta.js', editAnchor(amSrc, "for (const k of ['forkTerminal', 'forkBy'])", "for (const k of ['forkBy'])", 'src/lib/agent-meta.js'), 'no-codex-fork-row', { esm: true }));
  const cxT = { backend: 'codex', webuiMode: 'terminal', status: 'stopped' }, cxC = { backend: 'codex', webuiMode: 'chat', status: 'stopped' }, ocM = { backend: 'opencode', host: 'h-lab', status: 'stopped' }, clT = { backend: 'claude', webuiMode: 'terminal', status: 'live' };
  const real = [offers(AM, cxT), offers(AM, cxC), offers(AM, ocM)], cut = offers(AMcut, cxT);
  ok(cmdLine.includes('!forkCannotBeMade(c.s, c.app)') && btn.length > 0 && JSON.stringify(real) === JSON.stringify([{ menu: false, card: false }, { menu: true, card: true }, { menu: false, card: false }]) && cut.menu === true && cut.card === true,
    '③ «Fork…» (the command\'s one condition, so the card\'s menu and the window\'s agree) and the card\'s Fork button are NOT DRAWN where the fork cannot be made (Codex in terminal mode, OpenCode on a paired machine) and drawn where it can — nothing greyed; RED (the page\'s copy of the caps without the forkTerminal field copied from the hub\'s rows, r13536 small 5): both offered again', { real, cut });
  // row B-0848: the row of a terminal whose program runs a conversation that is not its own stands for none, and names the window where an id is due
  const AMany = await import(M.write('src/lib/agent-meta.js', editAnchor(amSrc, '  if (s && (s.standing || onlyRead(s))) return true;\n', '', 'src/lib/agent-meta.js'), 'forks-a-window', { esm: true })), away = { ...clT, standing: { is: 'other' } }, rows = [offers(AM, clT), offers(AM, away), offers(AMany, away)];
  ok(JSON.stringify(rows) === JSON.stringify([{ menu: true, card: true }, { menu: false, card: false }, { menu: true, card: true }]), '③ …nor on the row of a terminal that runs another conversation than its own; that one\'s own row has it. RED: without it the fork is asked for of the window\'s name, which no program knows', rows);
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const rowed = [KEY_T, KEY_N, KEY_M].filter((k) => zh.includes(JSON.stringify(k) + ':') && ja.includes(JSON.stringify(k) + ':'));
  ok(rowed.length === 3, '③ the three refusal sentences (the harness\'s label and the machine their parts) have their Chinese and Japanese rows (the page words each by its key)', rowed);
}

console.log('— ④ the REAL create: a fork nothing mints starts nothing; every fork that worked at the base still works (主开发 r13426)');
{
  const { createAdapterRegistry } = require(path.join(REPO, 'src/adapters/index.js'));
  const { BackendAdapter } = require(path.join(REPO, 'src/adapters/base.js'));
  const { NULL_QUOTA } = require(path.join(REPO, 'src/harnesses/null-quota.js'));
  // A HARNESS THAT STATES NO FORK, standing in for Antigravity and the ACP ones: its spawn resumes the id it is handed (as theirs do)
  class ForklessAdapter extends BackendAdapter {
    constructor(cfg) { super(); this.config = cfg; }
    buildSessionArgs(o = {}) { return { cmd: 'forkless-cli', args: ['--forkless', ...(o.resumeId ? ['--resume', o.resumeId] : [])], env: {}, wrapper: this.config.ptyWrapper, mode: 'terminal' }; }
  }
  const FX = 'forkless-fixture';
  if (!HAR.has(FX)) HAR.register({ id: FX, label: 'Forkless fixture', kind: 'terminal', caps: {}, Adapter: ForklessAdapter, adapterConfig: (cfg) => ({ ptyWrapper: cfg.ptyWrapper }), wrapper: null, Normalizer: null, store: null, quota: NULL_QUOTA, resume: null, creds: { defaultIdField: 'defaultForklessAccountId' } });
  const W = (f) => '/w/' + f;
  const registry = createAdapterRegistry({ claudeCmd: '/opt/bin/claude', codexCmd: '/opt/bin/codex', chatWrapper: W('chat-wrapper.js'), codexChatWrapper: W('codex-chat-wrapper.js'),
    acpWrapper: W('acp-wrapper.js'), acpCommands: { opencode: '/opt/bin/opencode', antigravity: '/opt/bin/agy' }, ptyWrapper: W('pty-wrapper.js'), buffersDir: '/b' });
  const SOCK = scratchDir('fork-door-sock'), BUF = buffersOf('fork-door-hub'), CWD = scratchDir('fork-door-cwd');
  const hostsStub = new Proxy({ get: (id) => ({ id, name: 'Lab box', host: 'lab.local' }) }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' ? () => undefined : undefined)) });
  const OCS = HAR.get('opencode').store, ocFork = OCS.forkSession, minted = [];
  // the stand-in store records the mint it is asked for, then answers a failure: the create stops at its own «Fork failed» before any
  // read of an OpenCode serve (the road after the mint is the base's, unchanged)
  OCS.forkSession = async (id) => { minted.push(id); throw new Error('the stand-in store made no copy (no serve is reached here)'); };
  async function drive(mod, data, { hosts = null } = {}) {
    const sent = [], spawned = [], casts = [], active = new Map(), noop = () => undefined, m0 = minted.length;
    const ctx = new Proxy({
      activeSessions: active, WS_OPEN: 1, sessionCounterRef: { value: 0 }, adapterRegistry: registry, hosts, os, fs, path,
      accounts: { _state: { accounts: [], defaultAccountId: null }, resolveForSpawn: () => null, get: () => null, poolMembership: () => [], poolCurrent: () => null, subscriptionStatus: () => ({ loggedIn: true }), cliPrimaryKey: () => ({ present: false }) },
      execFileSync: require('child_process').execFileSync, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
      SOCKETS_DIR: SOCK, BUFFERS_DIR: BUF, PTY_WRAPPER: W('pty-wrapper.js'), CHAT_WRAPPER: W('chat-wrapper.js'),
      NODE_CMD: '/n/node', DTACH_CMD: '/stub/dtach', ENV_CMD: '/usr/bin/env', CLAUDE_CMD: '/opt/bin/claude', EDITOR_CMD: '/stub/editor/code', AGENT_BIN_DIR: '/stub/bin', PORT: 1, X_ENV: {},
      cliCmds: { forSpawn: async (b, c) => c }, USAGE_STATUSLINE_CMD: '/stub/vibespace-usage', userStatuslineCmd: () => '',
      serverSetting: noop, harnessSetting: noop, harnessDeclares: () => false, harnessSpawnSettings: () => ({}),
      integrationEnabled: () => false, readSessionMeta: () => null, readLayouts: () => ({}), getSyncStore: () => null, serverNotice: () => 1,
      broadcastActiveSessions: (...a) => { casts.push(['active', a.length]); }, broadcastToSession: (...a) => { casts.push(['session', a.length]); },
      pty: { spawn: (cmd, args, opts) => { spawned.push({ cmd, args, env: opts.env }); return { pid: noProcessPid(4545), onData() { }, onExit() { }, write() { }, resize() { }, kill() { } }; } },
      setupSessionPty: (s, id, p) => { s.pty = p; },
    }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' && /^[a-z]/.test(k) ? noop : undefined)) });
    const handler = mod.createWsCreateHandler({ ctx, agentEnv: () => ({ PATH: '/usr/bin:/bin' }), crashLoopRef: { map: new Map() }, noConvoRef: { map: new Map() },
      execFileAsync: async () => ({ stdout: '', stderr: '' }), pickCodexThreadCandidate: () => null, getSessionKey: (s) => `${s.backend}:${s.backendSessionId}`, normalizeComparablePath: (p) => p });
    let threw = null;
    try { await handler({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, { type: 'create', cwd: CWD, reqId: 'r1', ...data }, new Set()); } catch (e) { threw = String(e && e.message || e); }
    const refusals = sent.filter((m) => m.type === 'error' && m.code === 'fork-not-here');
    return { sent, spawned, casts, live: active.size, threw, refusals, minted: minted.slice(m0), errors: sent.filter((m) => m.type === 'error').map((m) => m.code || m.message) };
  }
  const nothing = (x) => x.refusals.length === 1 && x.sent.length === 1 && x.spawned.length === 0 && x.minted.length === 0 && x.casts.length === 0 && x.live === 0 && x.threw === null;
  const brief = (x) => ({ errors: x.errors, threw: x.threw, spawned: x.spawned.map((sp) => [sp.cmd, ...(sp.args || []).slice(-6)]), minted: x.minted, casts: x.casts.length, live: x.live });
  const ocPaired = await drive(WC, { backend: 'opencode', mode: 'chat', fork: true, resume: true, resumeId: 'ses_parent1', hostId: 'h-lab' }, { hosts: hostsStub });
  const forkless = await drive(WC, { backend: FX, mode: 'terminal', fork: true, resume: true, resumeId: 'par-9' });
  const r0 = ocPaired.refusals[0] || {}, r1 = forkless.refusals[0] || {};
  ok(nothing(ocPaired) && r0.i18n && r0.i18n.key === KEY_M && r0.i18n.params && r0.i18n.params.machine === 'Lab box' && r0.i18n.params.agent === labelOf('opencode')
    && nothing(forkless) && r1.i18n && r1.i18n.key === KEY_N && r1.i18n.params && r1.i18n.params.agent === 'Forkless fixture',
    '④ a fork asked for an OpenCode conversation on a PAIRED machine (its fork verified here), and one for a harness that states no fork: each REFUSED BY NAME (the machine named; the harness by its label), the one frame sent — nothing spawned, nothing minted, nothing broadcast, no session', { ocPaired: brief(ocPaired), forkless: brief(forkless) });
  const tipForkless = await drive(WCtip, { backend: FX, mode: 'terminal', fork: true, resume: true, resumeId: 'par-9' });
  ok(tipForkless.refusals.length === 0 && tipForkless.spawned.some((sp) => (sp.args || []).includes('forkless-cli') && (sp.args || []).includes('par-9')),
    '④ RED (the tip\'s form, who mints read off the flag): the same request skips the guard and SPAWNS THE PARENT\'s RESUME (--resume par-9) — a window named a fork, two programs on one conversation, nothing forked', brief(tipForkless));
  const P2 = 'c0ffee00-5555-4666-8777-888899990000', CX = '019b2c3d-1111-7222-8333-444455556666';
  const clT = await drive(WC, { backend: 'claude', mode: 'terminal', fork: true, resume: true, resumeId: P2 });
  const clC = await drive(WC, { backend: 'claude', mode: 'chat', fork: true, resume: true, resumeId: P2 });
  const cxC = await drive(WC, { backend: 'codex', mode: 'chat', fork: true, resume: true, resumeId: CX });
  const ocHere = await drive(WC, { backend: 'opencode', mode: 'chat', fork: true, resume: true, resumeId: 'ses_parent1' });
  const forked = (x, id) => x.refusals.length === 0 && x.spawned.some((sp) => JSON.stringify(sp.args || []).includes('--fork-session') && JSON.stringify(sp.args || []).includes(id));
  ok(forked(clT, P2), '④ the base\'s forks still work — Claude Code in TERMINAL mode: not refused, its spawn forks (--fork-session on the parent\'s id)', brief(clT));
  ok(forked(clC, P2), '④ …Claude Code in CHAT mode: not refused, its spawn forks (--fork-session on the parent\'s id)', brief(clC));
  ok(cxC.refusals.length === 0 && cxC.spawned.some((sp) => sp.env && sp.env.CODEX_WEBUI_FORK === '1'), '④ …Codex in CHAT mode: not refused, its spawn asks the wrapper for thread/fork (CODEX_WEBUI_FORK)', brief(cxC));
  ok(ocHere.refusals.length === 0 && JSON.stringify(ocHere.minted) === JSON.stringify(['ses_parent1']) && ocHere.errors.includes('fork-failed') && ocHere.spawned.length === 0,
    '④ …OpenCode on THIS machine (its fork verified): not refused, past the guard, its STORE is asked once to mint the copy from the parent (the stand-in store\'s failure is the create\'s own «Fork failed»; nothing spawned)', brief(ocHere));
  // 主开发 r13536: the REAL create on a hub whose serve probe has not run — the store mints (asked once); its failure is ITS OWN words
  BC.setVerifiedCap('opencode', 'fork', false);
  const ocCold = await drive(WC, { backend: 'opencode', mode: 'chat', fork: true, resume: true, resumeId: 'ses_parent2' });
  const ocColdCap = await drive(WCcap, { backend: 'opencode', mode: 'chat', fork: true, resume: true, resumeId: 'ses_parent2' });
  BC.setVerifiedCap('opencode', 'fork', true);
  const failSaid = (x) => x.sent.some((m) => m.type === 'error' && m.code === 'fork-failed' && /the stand-in store made no copy/.test(String(m.message || '')));
  ok(ocCold.refusals.length === 0 && JSON.stringify(ocCold.minted) === JSON.stringify(['ses_parent2']) && failSaid(ocCold) && ocCold.spawned.length === 0 && ocCold.live === 0,
    '④ r13536 — A HUB WHOSE SERVE PROBE HAS NOT RUN: OpenCode\'s fork on this machine MINTS by its store (asked once, from the parent); a mint that fails is refused by the STORE\'s OWN WORDS («Fork failed: …»), nothing spawned, never a resume', brief(ocCold));
  ok(ocColdCap.refusals.length === 1 && ocColdCap.minted.length === 0 && ocColdCap.spawned.length === 0,
    '④ RED (the follow\'s tip form, the hub\'s store minter read off the lazy cap): the same press is refused «cannot be forked here» — untrue — and the store is never asked', brief(ocColdCap));
  OCS.forkSession = ocFork;
}
BC.setVerifiedCap('opencode', 'fork', ocWas); AM.BACKEND_META.opencode.caps.fork = ocPageWas;

console.log('— ⑤ the fork\'s facts at the create: the flag only where a minter stands AND a source is named (主开发 r13676 (2) / r13680 (2a))');
{
  // THE CREATE's OWN LINE, run as written (its expression read off src/ws-create.js, evaluated over this suite's real rows and the one source
  // rule): a fork that names its source is flagged; a fork word with NO source (a hand-made create — no door of the product sends it) runs a
  // new conversation of its own (Codex thread/start) and carries no fork fact. RED: the release's line — the flag with no source, read as
  // pending for life (live, at the boot, at its end) and its stopped row swept at the next start
  const LC = require(path.join(REPO, 'src/claude-lock-capture.js'));
  const flagLine = (t) => { const m = /\n\s+_forkRequested: ([^\n]+?), \/\/ per-harness/.exec(t); return m ? new Function('data', 'backend', 'capsOf', 'forkSourceOf', 'forkMinterHere', `return ${m[1]};`) : null; };   // r13787: the create asks forkMinterHere
  const now = flagLine(wcSrc), was = flagLine(editAnchor(wcSrc, ' && !!forkSourceOf(data), // per-harness', ', // per-harness', 'src/ws-create.js'));
  const ask = (f, data, b = 'codex') => (f ? f(data, b, BC.capsOf, LC.forkSourceOf, WC.forkMinterHere) : null);
  const withSrc = ask(now, { fork: true, resume: true, resumeId: 'p-1', mode: 'chat' }), viaFrom = ask(now, { fork: true, forkedFromId: 'p-2', mode: 'chat' });
  const noSrc = ask(now, { fork: true, mode: 'chat' }), claudeNo = ask(now, { fork: true, mode: 'chat' }, 'claude'), plain = ask(now, { resume: true, resumeId: 'p-3', mode: 'chat' });
  const red = ask(was, { fork: true, mode: 'chat' });
  ok(!!(now && was && withSrc === true && viaFrom === true && noSrc === false && claudeNo === false && plain === false && red === true),
    `⑤ the create's flag: a fork naming its source (by resumeId or forkedFromId) is flagged; a fork word with NO source — Codex and Claude alike — carries no fork fact; a plain resume none — RED (the release's line): the flag with no source (${red})`, { withSrc, viaFrom, noSrc, claudeNo, plain, red });
  ok(WC.forkRefusalOf({ fork: true, mode: 'chat' }, 'codex') === null,
    '⑤ such a create is not refused (a harness that mints, in its mode): it runs as a new conversation of its own, with no fork fact — never «pending» for its life');
}

console.log('— ⑥ ONE ANSWER to who mints a session\'s fork — the create, the run-time record and the boot\'s copy ask it (主开发 r13787 (1) (2))');
{
  // src/backend-caps.js forkMinterOfSession: the hub's refusal (forkMinterHere), the create's flag and source, boot-restore's forkFactsOf and
  // its copy of a dead socket's live meta all read it — so a session's fork facts cannot part between the road that makes them and the
  // roads that keep them. OpenCode's fork is the STORE's: lifted as the hub lifts it, verified by the serve's lazy probe or not (r13536)
  const ids = [...new Set([...Object.keys(BC.BACKEND_CAPS), ...Object.keys(AM.BACKEND_META)])];
  const rows = () => ids.flatMap((b) => ['chat', 'terminal'].flatMap((mode) => [true, false].map((here) => ({ b, mode, here, one: BC.forkMinterOfSession(b, mode, here), hub: WC.forkMinterHere({ fork: true, mode, ...(here ? {} : { hostId: 'h-x' }) }, b) }))));
  BC.setVerifiedCap('opencode', 'fork', false);
  const cold = rows();
  BC.setVerifiedCap('opencode', 'fork', true);
  const warm = rows();
  BC.setVerifiedCap('opencode', 'fork', false);
  const at = (t, b, mode, here) => (t.find((r) => r.b === b && r.mode === mode && r.here === here) || {}).one;
  const parted = [...cold, ...warm].filter((r) => r.one !== r.hub);
  ok(parted.length === 0 && at(cold, 'opencode', 'chat', true) === 'store' && at(cold, 'opencode', 'chat', false) === null && at(cold, 'codex', 'terminal', true) === null
    && at(cold, 'codex', 'chat', false) === 'adapter' && at(cold, 'claude', 'terminal', false) === 'adapter' && at(cold, 'antigravity', 'chat', true) === null,
    `⑥ the ONE answer equals the hub's own for every harness (${ids.length}), both modes, this machine and a paired one, before the serve's probe and after it — OpenCode's store fork on this machine is the store's either way; a Codex terminal, a paired machine's store fork and a harness that states no fork: none`, parted);
  const BCnolift = M.load('src/backend-caps.js', editAnchor(read('src/backend-caps.js'), "  return forkMinterOf(caps.forkBy === 'store' ? { ...caps, fork: true } : caps, mode === 'chat'", "  return forkMinterOf(caps, mode === 'chat'", 'src/backend-caps.js'), 'one-answer-reads-the-cap');
  ok(BCnolift.forkMinterOfSession('opencode', 'chat', true) === null && BCnolift.forkMinterOfSession('codex', 'chat', true) === 'adapter',
    '⑥ RED (the raw row, the lazy cap unverified): OpenCode\'s fork made right after a hub start has no minter — its source would not be kept');
  // THE CREATE's TWO LINES, run as written, for an OpenCode fork made before the serve's probe verified the cap: flagged, its source kept —
  // RED (the release's lines: asked of the raw cap): no flag, no source (its kept record would keep no source fact)
  const lineOf = (t, head) => { const m = new RegExp('\\n\\s+' + head + ': ([^\\n]+?), +// ').exec(t); return m ? new Function('data', 'backend', 'capsOf', 'forkSourceOf', 'forkMinterHere', `return ${m[1]};`) : null; };
  const RELEASE = editAnchor(editAnchor(wcSrc, '_forkRequested: !!data.fork && !!forkMinterHere(data, backend) && ', '_forkRequested: !!data.fork && !!capsOf(backend).fork && ', 'src/ws-create.js'), '_forkSourceId: forkMinterHere(data, backend) ? ', '_forkSourceId: capsOf(backend).fork ? ', 'src/ws-create.js');
  const run = (t, head) => { const f = lineOf(t, head); return f ? f({ fork: true, resume: true, resumeId: 'ses_parent', mode: 'chat' }, 'opencode', BC.capsOf, LC6.forkSourceOf, WC.forkMinterHere) : 'no line'; };
  const LC6 = require(path.join(REPO, 'src/claude-lock-capture.js'));
  const flag = run(wcSrc, '_forkRequested'), src = run(wcSrc, '_forkSourceId'), flagR = run(RELEASE, '_forkRequested'), srcR = run(RELEASE, '_forkSourceId');
  ok(flag === true && src === 'ses_parent' && flagR === false && srcR === null,
    `⑥ the create of an OpenCode fork before the serve's probe: flagged (${flag}), its source kept («${src}») — RED (the release's lines, the raw cap): ${flagR} / ${srcR}`, { flag, src, flagR, srcR });
  ok(/\n\s+forkSourceId: session\._forkSourceId \|\| undefined,/.test(wcSrc),
    '⑥ the meta\'s source is the live session\'s (the one answer above), never written whoever mints');
  // (3) THE PAGE's OWN CREATE NAMES ITS SOURCE: the fork press's request (src/lib/session-lifecycle.js, its createSession literal run as
  // written over a card's facts) carries the fork word AND the conversation it forks — the one source rule reads it, so the create's two
  // lines flag it and keep that source. RED: the literal without the conversation it resumes — a fork word with no source, no fork fact
  const slSrc = read('src/lib/session-lifecycle.js');
  const litOf = (t) => { const m = /const forkGroups = forkGroupPlan\([^\n]*\n(?:[^\n]*\n){1,3}\s+this\.createSession\((\{[\s\S]*?\n {4}\})\);/.exec(t); return m ? new Function('sessionInfo', 'forkName', 'resumeId', 'mode', 'openAt', 'backend', 'forkWorktree', 'initialMessage', 'resumeAt', 'forkGroups', 'forkCfg', 'pays', `return (${m[1]});`) : null; };
  const reqOf = (t) => { const f = litOf(t); return f ? f({ cwd: '/w', host: null }, 'the card (forked)', 'thr-card-1', 'chat', null, 'codex', null, '', null, { taskId: null, joinIds: [] }, {}, {}) : null; };
  const pageReq = reqOf(slSrc), pageReqR = reqOf(editAnchor(slSrc, '      resumeId,\n      mode,\n      openAt,\n      backend,\n      backendSessionId: resumeId,\n      fork: true,', '      mode,\n      openAt,\n      backend,\n      fork: true,', 'src/lib/session-lifecycle.js'));
  const facts = (req) => { if (!req) return null; const f = lineOf(wcSrc, '_forkRequested'), g = lineOf(wcSrc, '_forkSourceId'); return f && g ? { flag: f(req, req.backend, BC.capsOf, LC6.forkSourceOf, WC.forkMinterHere), src: g(req, req.backend, BC.capsOf, LC6.forkSourceOf, WC.forkMinterHere) } : null; };
  const pf = facts(pageReq), pfr = facts(pageReqR);
  ok(!!(pageReq && pageReq.fork === true && pageReq.resumeId === 'thr-card-1' && LC6.forkSourceOf(pageReq) === 'thr-card-1' && pf && pf.flag === true && pf.src === 'thr-card-1' && WC.forkRefusalOf(pageReq, 'codex') === null && pfr && pfr.flag === false && pfr.src === null),
    `⑥ the page's own create (the fork press) names its source («${pageReq && pageReq.resumeId}»): the create flags it and keeps that source — RED (the literal without the conversation it resumes): ${pfr && pfr.flag} / ${pfr && pfr.src}`, { pageReq, pf, pfr });
  BC.setVerifiedCap('opencode', 'fork', ocWas);
}

console.log(`\ntest-fork-flag: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
