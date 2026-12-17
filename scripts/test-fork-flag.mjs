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
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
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
ok(spellers.length === 1 && spellers[0] === path.join('adapters', 'claude-code.js'), 'the --fork-session literal lives in src/adapters/claude-code.js only (the client copy removed)', JSON.stringify(spellers));
const sl = codeOnly(read('src/lib/session-lifecycle.js'));
const doFork = sl.slice(sl.indexOf('async _doForkSession('), sl.indexOf('viewSession(sessionId'));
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

console.log('— ③ a fork that cannot be made is refused by name, and not offered (主开发 r13382, lane lg-providers)');
{
  // THE DOOR: the hub's PURE refusal — a harness whose terminal spawn is the vendor's resume of the id (its caps row: forkTerminal
  // false) refuses a terminal fork by name before anything starts; a chat fork, another harness's terminal fork and a plain resume pass
  const WC = require(path.join(REPO, 'src/ws-create.js'));
  const SENT = 'A Codex conversation in terminal mode cannot be forked here.';
  const r1 = WC.forkRefusalOf({ fork: true, mode: 'terminal', resume: true, resumeId: 'th-1' }, 'codex');
  const r2 = WC.forkRefusalOf({ fork: true, resume: true, resumeId: 'th-1' }, 'codex');   // no mode: the create reads terminal
  const passes = [WC.forkRefusalOf({ fork: true, mode: 'chat', resume: true, resumeId: 'th-1' }, 'codex'), WC.forkRefusalOf({ fork: true, mode: 'terminal', resume: true, resumeId: 'u-1' }, 'claude'),
    WC.forkRefusalOf({ fork: true, mode: 'terminal', resume: true, resumeId: 's-1' }, 'opencode'), WC.forkRefusalOf({ resume: true, mode: 'terminal', resumeId: 'th-1' }, 'codex')];
  const wcSrc = read('src/ws-create.js');
  const CAPS_READ = "capsOf(backend).forkTerminal !== false) return null;";
  const cutSrc = editAnchor(wcSrc, CAPS_READ, 'true) return null;', 'src/ws-create.js');
  const WCcut = M.load('src/ws-create.js', cutSrc, 'fork-door-cut');
  const cut = WCcut.forkRefusalOf({ fork: true, mode: 'terminal', resume: true, resumeId: 'th-1' }, 'codex');
  const HAR = require(path.join(REPO, 'src/harnesses'));
  ok(!!r1 && r1.code === 'fork-not-here' && r1.message === SENT && !!r1.i18n && r1.i18n.key === 'A {agent} conversation in terminal mode cannot be forked here.' && r1.i18n.params && r1.i18n.params.agent === HAR.get('codex').label && !!r2 && passes.every((x) => x === null) && cut === null,
    '③ THE DOOR: a Codex fork in terminal mode (or with no mode — the create reads terminal) is REFUSED by name before anything starts, the harness named by its OWN label (r13395: the row and the words cannot part); a chat fork, a Claude or OpenCode terminal fork and a plain resume pass; RED (the caps read cut, in a copy): the terminal fork passes', { r1, r2, passes, cut });
  ok(gateOf(wcSrc.includes("          const refusedFork = forkRefusalOf(data, backend), spawnIsResume = !!refusedFork;\n          if (refusedFork) {")) && gateOf(wcSrc.includes("          const forkMintsNew = !!data.fork && !spawnIsResume;\n          if (capsOf(backend).streamProtocol && data.resume && data.resumeId && !forkMintsNew) {"))
    && verdictOf(wcSrc.indexOf('const refusedFork = forkRefusalOf(data, backend)') < wcSrc.indexOf('&& !forkMintsNew) {')),
    '③ the refusal stands BEFORE the guard against a second resume of a live conversation, and the guard waves through only a fork that mints a new conversation (never the word «fork» alone)');
  // THE MENU: the page's PURE predicate, and its two users (the «Fork…» command and the card's Fork button)
  const AM = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  ok(AM.forkCannotBeMadeIn('codex', 'terminal') === true && AM.forkCannotBeMadeIn('codex', 'chat') === false && AM.forkCannotBeMadeIn('claude', 'terminal') === false && AM.forkCannotBeMadeIn('opencode', 'terminal') === false,
    '③ THE MENU: a Codex conversation forking in terminal mode is a fork that cannot be made; in chat mode, and for Claude or OpenCode, it can');
  const sc = read('src/lib/session-card.js');
  ok(gateOf(sc.includes("c.s.status !== 'external' && !forkCannotBeMade(c.s, c.app) });")) && gateOf(sc.includes('    if (!forkCannotBeMade(s, app)) {\n      const forkBtn')) && verdictOf(sc.includes("  return forkCannotBeMadeIn((s && s.backend) || 'claude', mode);")),
    '③ «Fork…» and the card\'s Fork button are not drawn where the fork cannot be made (the mode read as forkSession reads it) — nothing greyed');
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  ok(zh.includes(JSON.stringify('A {agent} conversation in terminal mode cannot be forked here.') + ':') && ja.includes(JSON.stringify('A {agent} conversation in terminal mode cannot be forked here.') + ':'), '③ the refusal\'s sentence (the harness\'s label its part) has its Chinese and Japanese rows (the page words it by its key and the label)');
}

console.log(`\ntest-fork-flag: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
