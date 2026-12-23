#!/usr/bin/env node
// test-ci-gate-watchdog — a PART of THE RELEASE GATE'S OWN GATE (scripts/test-ci-gate.mjs: its head says what the gate guards and why).
// lane fast-tier-ratchet (2026-10-20) split the one 37 s process into seven ≤ 10 s suites, every section's text unchanged;
// the shared kit is scripts/ci-gate-kit.mjs. This part: §12 a suite's own clock fires before the gate's and names its leg (scripts/suite-watchdog.mjs).
// §13 a suite stopped from outside says so itself (scripts/suite-stop.cjs): never a red of the suite, and a red never a stop (r16425).
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { SUITES, EXCLUDED, censusFindings, listSuiteFiles, heavyBlocker, machineGlobalFixtures, defaultLockPath, killedFromOutside, OUTSIDE_SIGNALS, scratchOrphans, judgeScratch, liveScratchPaths, SCRATCH_ROOT_RE, REAP_NAMES, reapReport, reapByHand, scratchRootsOf, ROOT_ENV, argvScratchRoots, PRODUCT_ROOT_RE, FAST_DISQUALIFIERS, FAST_MAX_MS, fastRuleFindings, FAST_SUM_CAP_MS } from './ci.mjs';
import { pathToFileURL } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { GIT_REDIRECTORS, gitEnvFrom } from './git-env.mjs';
import { REPO, GIT_ENV, ok, tmpDirs, mktmp, git, makeRepo, commit, STUB_SLICE, stubGateRepo, writeMarker, report } from './ci-gate-kit.mjs'; // the shared kit (lane fast-tier-ratchet: the gate is seven ≤ 10 s parts)

try {


// ── §12 A SUITE'S OWN CLOCK FIRES FIRST AND NAMES ITS LEG (lane suite-watchdog-census, 2026-10-15) ──
// rel281's mirror: test-voice-teach-chrome's own `setTimeout(() => { console.log('✗ TIMEOUT (300 s)'); end(1); }, 300e3)`
// ended the suite twice with that one line — its stdout stopped in ⑤, and the gate's hang report (§11) never ran: the
// row's budget is 900 s, the suite had exited at 300. THE TWO-CLOCK RULE: a suite's own deadline fires BEFORE the
// gate's (budget − margin), from inside (it can name its leg and read its own report), and the gate's clock stays the
// backstop for a main thread that cannot run a timer (busy / blocked — §11's /proc line). One shared clock,
// scripts/suite-watchdog.mjs; the gate tells the child its budget + where a report goes. The census: a timer that ends
// a suite with a failure IS that clock; no timer in a suite can only fire after its gate's budget; a cap fires first.
console.log('\n§12 a suite\'s own clock fires before the gate\'s and names its leg (scripts/suite-watchdog.mjs)');
{
  const WD = await import('./suite-watchdog.mjs');
  const CI = await import('./ci.mjs');
  // PURE: when it fires
  const B = WD.SUITE_BUDGET_ENV;
  const d900 = WD.watchdogDeadline({ env: { [B]: '900000' }, capMs: 300e3 }), dGate = WD.watchdogDeadline({ env: { [B]: '600000' } }), dHand = WD.watchdogDeadline({ env: {} });
  ok(d900.ms === 300000 && d900.capped && dGate.ms === 570000 && dGate.fromGate && !dGate.capped && dHand.ms === 270000 && !dHand.fromGate,
    `deadline = min(the suite's own cap, the gate's budget − 30 s): cap 300 s under 900 s ⇒ ${d900.ms / 1000} s; 600 s ⇒ ${dGate.ms / 1000} s; by hand (300 s) ⇒ ${dHand.ms / 1000} s`);
  const dLate = WD.watchdogDeadline({ env: { [B]: '600000' }, capMs: 25 * 60 * 1000 }), dShort = WD.watchdogDeadline({ env: { [B]: '3000' } });
  ok(dLate.ms === 570000 && !dLate.capped && dShort.ms === 2700 && WD.marginFor(3000) === 300 && WD.marginFor(900000) === 30000,
    `a cap at or past the gate's budget never wins (25 min under 600 s ⇒ ${dLate.ms / 1000} s); a short budget keeps a tenth (3 s ⇒ ${dShort.ms} ms)`);
  ok(['① Connect with Fish Audio', '\nⓐ two sessions'.trim(), '§12 a suite', '— §1 the fixed pool', '  ㉑ the scale'].every(WD.isSectionHeader) && !['  ✓ the card says 已连接', 'agent-browser (real binary)', '    (PNG x.png)', ''].some(WD.isSectionHeader),
    'a section header is what the suites already print: ① … ㊿ / ⓐ … / §N / — §N (a ✓ line, a note, a blank are not)');
  const wl = WD.watchdogLines({ elapsedMs: 300120, deadline: d900, section: '⑤ the context switch ⇒ the first-time preview', sectionMs: 251400, lastLine: '  ✓ the first dictation opens the PREVIEW', pending: ['CDP Page.captureScreenshot (250.9 s)'] });
  ok(wl[0] === "✗ WATCHDOG at 300.1 s (the suite's own ceiling; the gate's budget 900.0 s) — in ⑤ the context switch ⇒ the first-time preview, 251.4 s into it"
    && wl[1] === '  [watchdog] its last line: ✓ the first dictation opens the PREVIEW' && wl[2] === '  [watchdog] waiting on: CDP Page.captureScreenshot (250.9 s)',
    `the lines it says first: the section, how long in it, its last line, what it waits on — ${wl[0]}`);

  // THE CENSUS — every timer call in scripts/test-*.mjs (acorn at each `setTimeout(` / `setInterval(`; comments skipped)
  const acorn = createRequire(import.meta.url)('acorn');
  const MIN_SUITE_CLOCK_MS = 60000; // shorter = a leg's own bound (test-notify-retry's 20 s hot-loop guard names its leg)
  const num = (n) => !n ? NaN : n.type === 'Literal' && typeof n.value === 'number' ? n.value
    : n.type === 'BinaryExpression' ? ({ '*': (a, b) => a * b, '+': (a, b) => a + b, '-': (a, b) => a - b, '/': (a, b) => a / b }[n.operator] || (() => NaN))(num(n.left), num(n.right)) : NaN;
  const ENDS = /process\.exit\(\s*(?!0\s*\))[^)]|\b(?:end|finish|done|die|bail|fatal|quit|abort)\w*\(\s*[1-9]|process\.kill\(\s*process\.pid/;
  const lineAt = (src, i) => src.slice(src.lastIndexOf('\n', i) + 1, i);
  const timersOf = (src) => {
    const out = [], RE = /\bset(?:Timeout|Interval)\s*\(/g;
    for (let m; (m = RE.exec(src));) {
      if (src[m.index - 1] === '.' || /^\s*(?:\/\/|\*)/.test(lineAt(src, m.index))) continue;
      let n; try { n = acorn.parseExpressionAt(src, m.index, { ecmaVersion: 'latest', sourceType: 'module' }); } catch { continue; }
      while (n && !(n.type === 'CallExpression' && n.callee.type === 'Identifier')) n = n.type === 'CallExpression' ? n.callee : n.type === 'MemberExpression' ? n.object : null;
      if (!n || n.arguments.length < 2) continue;
      const cb = n.arguments[0], fnCb = /Function/.test(cb.type);
      out.push({ at: m.index, line: src.slice(0, m.index).split('\n').length, ms: num(n.arguments[1]), delay: src.slice(n.arguments[1].start, n.arguments[1].end), ends: fnCb && ENDS.test(src.slice(cb.start, cb.end)) });
    }
    return out;
  };
  const armsOf = (src) => {
    const out = [], RE = /\barmWatchdog\s*\(/g;
    for (let m; (m = RE.exec(src));) {
      if (/^\s*(?:\/\/|\*)|\bfunction\s+$/.test(lineAt(src, m.index)) || /^export\s/.test(lineAt(src, m.index))) continue;
      let n; try { n = acorn.parseExpressionAt(src, m.index, { ecmaVersion: 'latest', sourceType: 'module' }); } catch { continue; }
      const o = n.arguments && n.arguments[0], cap = o && o.type === 'ObjectExpression' ? o.properties.find((p) => p.key && p.key.name === 'capMs') : null;
      out.push({ at: m.index, line: src.slice(0, m.index).split('\n').length, capMs: cap ? num(cap.value) : 0 });
    }
    return out;
  };
  const rowOf = new Map(SUITES.map((s) => [s.name, s]));
  // a hit is judged only where it is CODE: the name tokens acorn's tokenizer sees (a planted line in a string — this
  // section's own controls, a child program's source — is text); tokenized only for a file with something to judge
  const codeAt = (src) => { const at = new Set(); try { for (const t of acorn.tokenizer(src, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true, allowAwaitOutsideFunction: true })) if (t.type === acorn.tokTypes.name && /^(?:set(?:Timeout|Interval)|armWatchdog)$/.test(t.value)) at.add(t.start); } catch { return null; } return at; };
  const judge = (name, src) => {
    const row = rowOf.get(name), budget = row ? CI.budgetFor(row) : WD.DEFAULT_BUDGET_MS, last = budget - WD.marginFor(budget), reds = [];
    let code = null; const real = (h) => { code = code || codeAt(src); return !code || code.has(h.at); }; // a file acorn cannot read: every hit counts
    for (const t of timersOf(src).filter((h) => ((h.ends && !(h.ms < MIN_SUITE_CLOCK_MS)) || h.ms >= last) && real(h))) {
      if (t.ends && !(t.ms < MIN_SUITE_CLOCK_MS)) reds.push(`${name}:${t.line} a self-kill on its own clock (${t.delay}) — it names no leg; armWatchdog (scripts/suite-watchdog.mjs)`);
      else if (t.ms >= last) reds.push(`${name}:${t.line} a timer (${t.delay}) that can only fire at or after the gate's budget − margin (${last / 1000} s of ${budget / 1000} s)`);
    }
    const arms = armsOf(src).filter(real);
    for (const a of arms) if (a.capMs && !(a.capMs < last)) reds.push(`${name}:${a.line} armWatchdog capMs ${a.capMs} is not before the gate's budget − margin (${last} ms)`);
    return { reds, arms: arms.length, budget };
  };
  const census = listSuiteFiles(REPO).map((name) => ({ name, ...judge(name, fs.readFileSync(path.join(REPO, 'scripts', name + '.mjs'), 'utf-8')) }));
  const reds = census.flatMap((c) => c.reds), armed = census.filter((c) => c.arms).map((c) => `${c.name} (${c.budget / 1000} s)`);
  ok(census.length > 500 && !reds.length, `CENSUS: ${census.length} suites — no self-kill on its own clock, no timer past its gate's budget; armed: ${armed.join(', ')}${reds.length ? '\n      RED: ' + reds.join('\n      RED: ') : ''}`);
  ok(['test-voice-teach-chrome', 'test-voice-chrome', 'test-phone-composer-chrome', 'test-browser-resources'].every((n) => (census.find((c) => c.name === n) || {}).arms === 1),
    'the four suites that held their own clock (voice-teach 300 s, voice 240 s, phone-composer 150 s — rows of 900 s; browser-resources 25 min under a 600 s row) arm the shared one');
  const vt = fs.readFileSync(path.join(REPO, 'scripts', 'test-voice-teach-chrome.mjs'), 'utf-8');
  const OLD_VT = "setTimeout(() => { console.log('✗ TIMEOUT (300 s)'); end(1); }, 300e3).unref();";
  const planted = judge('test-voice-teach-chrome', vt.replace(/^armWatchdog\(.*$/m, OLD_VT)), late = judge('test-browser-resources', "const W = setTimeout(() => { reap(); process.exit(1); }, 25 * 60 * 1000);");
  ok(planted.reds.length === 1 && /self-kill on its own clock \(300e3\)/.test(planted.reds[0]) && late.reds.length === 1,
    `CONTROL (RED): rel281's line planted back into test-voice-teach-chrome ⇒ ${planted.reds[0]}; browser-resources' old 25-min one ⇒ red too`);
  const capLate = judge('test-voice-chrome', 'armWatchdog({ capMs: 900e3, exit: end });'), pastGate = judge('test-browser-resources', 'setTimeout(() => ch.kill("SIGKILL"), 590000);');
  ok(capLate.reds.length === 1 && /capMs 900000/.test(capLate.reds[0]) && pastGate.reds.length === 1 && /at or after the gate's budget/.test(pastGate.reds[0]),
    'CONTROL (RED): a cap that cannot fire before the gate (900 s on a 900 s row), a child-kill timer at 590 s on a 600 s row');

  // WIRING: the budget is ONE number (ci.mjs budgetFor) told to the child, with the report's path when the tier arms one
  // (the lane's base env is runSuiteAsync's envOf, laneEnv by default: test-home-verdict drives the hand-off's refusal through it)
  const CISRC = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8');
  ok(CISRC.includes(`const env = signinStripped(s.name, { ...envOf(lane), ${WD.SUITE_BUDGET_ENV}: String(budgetFor(s)) });`) && /\benvOf = laneEnv \}/.test(CISRC) && CISRC.includes(`if (hr.armed) env.${WD.SUITE_HANG_ENV} = hr.file; else delete env.${WD.SUITE_HANG_ENV};`) && /\{ cwd: root, stdio: \['ignore', 'pipe', 'pipe'\], env \}\);/.test(CISRC),
    `WIRING: runSuiteAsync tells every suite ${WD.SUITE_BUDGET_ENV} (budgetFor) and ${WD.SUITE_HANG_ENV} (or removes an outer run's)`);

  // REAL: a planted hang through the gate's own runner — the NEW clock and rel281's OLD one, at once, under a 4 s row
  const root = mktmp('watchdog'), hangDir = path.join(root, 'fail-logs'), sha = 'fedcba9876543210';
  fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
  for (const f of ['suite-watchdog.mjs', 'hang-report.mjs']) fs.copyFileSync(path.join(REPO, 'scripts', f), path.join(root, 'scripts', f));
  const SHAPES = [['sk', 'ant'].join('-'), 'xo' + 'xb-'], tokens = SHAPES.map((x, i) => x + 'planted' + i + 'Q'.repeat(24)).join(' ');
  const body = `process.env.VS_PLANTED_TOKENS = ${JSON.stringify(tokens)};
console.log('① planted: a leg that passes');
console.log('  ✓ the first leg');
console.log('② planted: an until that never resolves');
console.log('  · waiting for an answer nobody sends');
setInterval(() => {}, 1000);
await new Promise(() => {});
`;
  fs.writeFileSync(path.join(root, 'scripts', 'test-planted-watchdog.mjs'), `import { armWatchdog } from './suite-watchdog.mjs';\narmWatchdog({ pending: () => ['the planted answer'] });\n` + body);
  fs.writeFileSync(path.join(root, 'scripts', 'test-planted-selfkill.mjs'), `setTimeout(() => { console.log('✗ TIMEOUT (3 s)'); process.exit(1); }, 3000).unref();\n` + body);
  const row = (name) => ({ name, tier: 'fast', budgetMs: 4000 });
  const [nw, old] = await Promise.all([
    CI.runSuiteAsync(row('test-planted-watchdog'), { root, sha, lane: 1, hang: { dir: hangDir, attempt: 1 } }),
    CI.runSuiteAsync(row('test-planted-selfkill'), { root, sha, lane: 2, hang: { dir: hangDir, attempt: 1 } }),
  ]);
  const file = path.join(hangDir, 'fedcba98.test-planted-watchdog.1.hang.json'), tail = nw.lines[1] || '';
  console.log([nw.lines[0].trim(), ...tail.split('\n').filter((l) => /WATCHDOG|\[watchdog\]|\[hang\]/.test(l))].map((l) => '      ' + l).join('\n'));
  ok(!nw.ok && nw.ms < 4000 && !/ETIMEDOUT|SIGUSR2|SIGTERM/.test(nw.lines[0]) && nw.lines[0].trim().split('\n')[0].endsWith(` — hang report (the suite's own watchdog): ${file}`) && nw.hangReport === file,
    `the planted hang ends at ITS clock (${nw.ms} ms of a 4 s row, exit 1 — the gate never asked, no SIGUSR2) and the ✗ row names the report the suite wrote`);
  ok(/✗ WATCHDOG at 3\.\d s \(the gate's budget 4\.0 s − 0\.4 s\) — in ② planted: an until that never resolves, \d\.\d s into it/.test(tail) && tail.includes('[watchdog] its last line: · waiting for an answer nobody sends') && tail.includes('[watchdog] waiting on: the planted answer'),
    'its output ends with the leg it was in (②, not the first leg), its last line, and what it waited on');
  ok(/\[hang\] JS main: idle at the watchdog/.test(tail) && /\[hang\] handles holding the loop: timer ×1 —/.test(tail) && tail.includes(`[watchdog] report: ${file}`),
    '…then the gate\'s own digest (hang-report.mjs) over its in-process report: the loop idle, the interval holding it');
  const rep = fs.existsSync(file) ? fs.readFileSync(file, 'utf-8') : '';
  ok(rep && JSON.parse(rep).libuv && !rep.includes('environmentVariables') && !SHAPES.some((x) => rep.includes(x)) && !rep.includes('networkInterfaces'),
    'the report it wrote is whole, with no environment (no planted token shape) and no network interfaces');
  ok(!old.ok && /✗ TIMEOUT \(3 s\)/.test(old.lines[1] || '') && !/WATCHDOG|\[hang\]|hang report/.test(old.lines.join('\n')) && !fs.existsSync(path.join(hangDir, 'fedcba98.test-planted-selfkill.1.hang.json')),
    'CONTROL (RED): rel281\'s shape — a self-kill on the suite\'s own clock — says `✗ TIMEOUT (3 s)` and nothing else: no leg, no digest, no report');
}

// ── §13 A SUITE STOPPED FROM OUTSIDE IS NEVER A RED OF IT, AND A RED IS NEVER A STOP (主开发 r16425 unit two / r16435, lane bl-jobs, 2026-12-23) ──
// The runner told a stop by the child's DEATH of the signal; 372 suites arm a listener of their own on it and leave with a code — a plain
// red. The suite's own process says it now (scripts/suite-stop.cjs): one line with the word the runner gave that one start. Here: what the
// preload leaves as it was, who can say the line, and what the runner and the fast tier make of it — each with the copy that gets it wrong.
console.log('\n§13 a suite stopped from outside: its own word for it, no red of the suite; a red stays a red (scripts/suite-stop.cjs)');
{
  const CI = await import('./ci.mjs');
  const STOP = createRequire(import.meta.url)('./suite-stop.cjs'), SAMPLER = CI.EGRESS_SAMPLER;
  ok(STOP.NAME === CI.SUITE_STOP_ENV && STOP.MARK === CI.SUITE_STOP_MARK && STOP.SIGNALS.join() === OUTSIDE_SIGNALS.join(), `one spelling on both sides: ${STOP.NAME}, ${STOP.MARK}, ${STOP.SIGNALS.join(' ')}`);
  const root = mktmp('stopped'), sha = '5709ed0123456789', J = JSON.stringify, dir = path.join(root, 'scripts');
  fs.mkdirSync(dir, { recursive: true });
  const plant = (name, body, ext = '.mjs') => { const f = path.join(dir, name + ext); fs.writeFileSync(f, body); return f; };
  const HOLD = `console.log('ready');\nsetInterval(() => { }, 1000);\nsetTimeout(() => process.exit(9), 40000);\n`;   // its own bound: never an orphan
  const CODES = { SIGTERM: 143, SIGINT: 130, SIGHUP: 1 };
  // a child of this suite, by hand: with or without a preload, its word given as the runner gives one; signalled by its handle once it is ready
  const kid = (file, { preload = null, word = '', sig = 'SIGTERM', env = {} } = {}) => new Promise((res) => {
    const ch = spawn(process.execPath, [...(preload ? ['--require', preload] : []), file], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...GIT_ENV, VIBESPACE_SUITE_EGRESS_FILE: '', ...(word ? { [STOP.NAME]: `${word}.${process.pid}` } : {}), ...env } });
    let out = '', err = '', sent = false;
    ch.stdout.on('data', (d) => { out += d; if (!sent && /^ready$/m.test(out)) { sent = true; ch.kill(sig); } });
    ch.stderr.on('data', (d) => { err += d; });
    ch.on('close', (code, signal) => res({ code, signal, out, err, sent }));
  });
  const word = () => CI.suiteStopWord().word;

  // (a) THE PRELOAD CHANGES NOTHING OF A SUITE'S LIFE. No listener ⇒ it still DIES of each of the three; listeners ⇒ the same ones in the
  // same order, what each was given, and the exit code they chose — read beside the same file started with no preload at all
  const bare = plant('bare', HOLD);
  const armed = plant('armed', `const CODES = ${J(CODES)};
process.on('exit', (c) => console.log('exit, first: ' + c));
for (const s of Object.keys(CODES)) {
  process.on(s, (...a) => console.log('second: ' + a.join(' ')));
  process.prependListener(s, () => console.log('first'));
  process.once(s, () => console.log('once'));
  process.on(s, () => { console.log('leaves'); process.exit(CODES[s]); });
  process.on(s, () => console.log('never: behind the exit'));
}
process.on('exit', (c) => console.log('exit, last: ' + c));
console.log(Object.keys(CODES).map((s) => s + ' ' + process.listenerCount(s)).join(', ') + '; keys: ' + Object.keys(process).includes('emit'));
` + HOLD);
  const both = async (file, sig) => { const w = word(), [without, withIt] = await Promise.all([kid(file, { sig }), kid(file, { sig, preload: SAMPLER, word: w })]); return { sig, w, without, withIt }; };
  const [bares, armeds] = await Promise.all([Promise.all(OUTSIDE_SIGNALS.map(async (sig) => ({ sig, k: await kid(bare, { sig, preload: SAMPLER, word: word() }) }))), Promise.all(OUTSIDE_SIGNALS.map((g) => both(armed, g)))]);
  ok(bares.every(({ sig, k }) => k.sent && k.signal === sig && k.code === null && !k.err.includes(STOP.MARK)),
    `(a) a suite with NO listener still dies of the signal, by the kernel's default, and says nothing: ${bares.map((x) => `${x.sig} → died of ${x.k.signal || 'none, code ' + x.k.code}`).join(', ')}`);
  ok(armeds.every((x) => x.without.code === CODES[x.sig] && x.withIt.code === CODES[x.sig] && x.withIt.out === x.without.out && /^second: SIG\w+ \d+$/m.test(x.withIt.out) && !/never/.test(x.withIt.out) && x.without.out.split('\n').filter(Boolean).length === 8),
    `(a) an armed suite: its listeners in their order, what they were given, both exit listeners and the code are the same with the preload and without: ${armeds.map((x) => `${x.sig} → ${x.withIt.code}`).join(', ')}`);
  ok(armeds.every((x) => CI.stopSaidOf(x.withIt.err, x.w) === x.sig && x.withIt.err.split(STOP.MARK).length === 2 && !x.without.err.includes(STOP.MARK)),
    '(a) …and it says the signal it left on, once, with the word it was given');
  // RED COPY: the obvious preload — a listener of its own on the signal — takes the default death away
  const listens = plant('listens', `for (const s of ${J(OUTSIDE_SIGNALS)}) process.on(s, () => { console.log('heard'); setTimeout(() => process.exit(7), 20); });\n`, '.cjs'), deafR = await kid(bare, { preload: listens });
  ok(deafR.sent && deafR.signal === null && deafR.code === 7 && /^heard$/m.test(deafR.out), `(a) RED COPY: under a preload that LISTENS the same suite with no listener of its own LIVES through the signal (it heard it, and left only when that preload ended it: code ${deafR.code}) — the reason the module wraps and never listens`);

  // (b) THE LINE CANNOT BE SAID BY ANYONE ELSE
  const quotes = plant('quotes', `console.error('${STOP.MARK} SIGTERM');\nconsole.error('${STOP.MARK} ${'0'.repeat(24)} SIGTERM');\nconsole.error('in its env: ' + (process.env[${J(STOP.NAME)}] || 'nothing'));\nprocess.exit(1);\n`);
  // a child given the suite's own STARTING environment (the kernel's copy still holds the word) and the same preload, stopped by the suite
  const leaves = plant('leaves', `process.on('SIGTERM', () => process.exit(1));\n` + HOLD);
  const parentOf = (name, valueOf) => plant(name, `import fs from 'node:fs';\nimport { spawn } from 'node:child_process';
const mine = fs.readFileSync('/proc/self/environ', 'utf8').split('\\0').find((x) => x.startsWith(${J(STOP.NAME + '=')})) || '';
const c = spawn(process.execPath, ['--require', process.env.VS_PLANT_PRELOAD, ${J(leaves)}], { stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, ${J(STOP.NAME)}: ${valueOf} } });
c.stdout.on('data', () => c.kill('SIGTERM'));
c.on('close', (code) => { console.log('its child left with ' + code); process.exit(1); });
`);
  const childOf = parentOf('child-of', `mine.slice(mine.indexOf('=') + 1)`), nested = parentOf('nested-runner', `'${'a1'.repeat(12)}.' + process.pid`);
  const M = mutantCopies('ci-suite-stop', REPO), anchored = (src, from, to, what) => { ok(src.split(from).length === 2, `RED COPY «${what}»: its anchor stands once`); return src.replace(from, to); };
  const STOPSRC = fs.readFileSync(path.join(REPO, 'scripts', 'suite-stop.cjs'), 'utf-8'), CISRC = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8');
  const noParent = plant('no-parent', `require(${J(M.write('scripts/suite-stop.cjs', anchored(STOPSRC, 'if (!m || Number(m[2]) !== process.ppid) return false;', 'if (!m) return false;', 'whose child it is, unasked'), 'no-parent'))}).arm();\n`, '.cjs');
  // two copies of the runner: one takes the line whoever's word it carries, and calls its own stop an outside one; one reads a stop by the death alone and keeps no list of its own (the runner before)
  const anyWord = await import(pathToFileURL(M.write('scripts/ci.mjs', anchored(anchored(CISRC, '.includes(`${SUITE_STOP_MARK} ${word} ${sig}`)', '.some((l) => l.startsWith(SUITE_STOP_MARK) && l.endsWith(sig))', 'any word'), "(child.killed ? 'STOPPED BY THIS RUNNER — no verdict' : 'STOPPED FROM OUTSIDE — no verdict')", "'STOPPED FROM OUTSIDE — no verdict'", 'whose stop, unasked'), 'any-word', { esm: true })).href);
  const before = await import(pathToFileURL(M.write('scripts/ci.mjs', anchored(anchored(CISRC, ', stopped = stoppedFromOutside(r);', ', stopped = killedFromOutside(r);', 'by the death alone'), '      if (r.killedFromOutside) { const w = stoppedName(s.name, r);', '      if (false) { const w = stoppedName(s.name, r);', 'no list of its own'), 'before', { esm: true })).href);
  // …and a copy of the module that never forgets the signal: a red a turn after it would be told as a stop
  const noForget = plant('no-forget', `require(${J(M.write('scripts/suite-stop.cjs', anchored(STOPSRC, 'try { return Reflect.apply(base, this, [name, ...args]); } finally { by = \'\'; }', 'return Reflect.apply(base, this, [name, ...args]);', 'the signal never forgotten'), 'no-forget'))}).arm();\n`, '.cjs');
  const later = plant('later', `process.on('SIGTERM', () => setTimeout(() => process.exit(1), 20));\n` + HOLD);
  const w = word();
  const [l1, l0] = await Promise.all([kid(later, { preload: SAMPLER, word: w }), kid(later, { preload: noForget, word: w })]);
  ok(l1.code === 1 && !l1.err.includes(STOP.MARK) && l0.code === 1 && CI.stopSaidOf(l0.err, w) === 'SIGTERM',
    'a suite that took the signal as a scene and left RED a turn later says nothing: a red stays a red; RED COPY: the module that never forgets the signal tells that red as a stop');
  const [q, c1, c0, n1] = await Promise.all([kid(quotes, { preload: SAMPLER, word: w }), kid(childOf, { preload: SAMPLER, word: w, env: { VS_PLANT_PRELOAD: SAMPLER } }), kid(childOf, { preload: noParent, word: w, env: { VS_PLANT_PRELOAD: noParent } }), kid(nested, { preload: SAMPLER, word: w, env: { VS_PLANT_PRELOAD: SAMPLER } })]);
  ok(q.code === 1 && /in its env: nothing/.test(q.err) && CI.stopSaidOf(q.err, w) === '' && anyWord.stopSaidOf(q.err, w) === 'SIGTERM',
    '(b) a suite that QUOTES the line, with no word and with one of its own, says nothing to the runner (and its environment no longer holds the word); RED COPY: a reader of any word takes it for a stop');
  ok(c1.code === 1 && /its child left with 1/.test(c1.out) && !c1.err.includes(STOP.MARK) && CI.stopSaidOf(c0.err, w) === 'SIGTERM' && /its child left with 1/.test(c0.out),
    '(b) a CHILD of the suite, started with the suite\'s own starting environment and stopped by it, cannot say the line (its parent is not the runner); RED COPY: the module that does not ask whose child it is lets it say so');
  ok(n1.code === 1 && n1.err.includes(`${STOP.MARK} ${'a1'.repeat(12)} SIGTERM`) && CI.stopSaidOf(n1.err, w) === '' && anyWord.stopSaidOf(n1.err, w) === 'SIGTERM',
    '(b) a NESTED runner\'s child says its line with the nested runner\'s word, on this suite\'s stderr: not this suite\'s; RED COPY: a reader of any word takes it');
  ok(CI.stopSaidOf(`x ${STOP.MARK} ${w} SIGTERM`, w) === '' && CI.stopSaidOf(`${STOP.MARK} ${w} SIGKILL`, w) === '' && CI.stopSaidOf(`${STOP.MARK}  SIGTERM`, '') === '', '(b) a line that only holds the words, another signal, a start that was given no word: nothing said');
  const J1 = (r) => CI.stoppedFromOutside(r);
  ok(J1({ status: 1, said: 'SIGTERM' }) && J1({ status: null, signal: 'SIGHUP' }) && !J1({ status: 0, said: 'SIGTERM' }) && !J1({ status: 1, said: '' }) && !J1({ status: 143 }) && !J1({ status: null, signal: 'SIGSEGV', said: 'SIGTERM' }) && !J1({ status: 1, said: 'SIGTERM', error: { code: 'ETIMEDOUT' } }) && !J1(null),
    'the judge: a line beside an exit that is not nought, or the death as ever — never beside exit 0, never a code alone (143 too), never a crash after the line, never our own budget\'s end');

  // THE RUNNER AND THE FAST TIER, over planted suites. A stop from OUTSIDE is one the runner's own handle did not send: the planted suite
  // sends it (SENT), its listener standing — the kernel hands it over the same way. The runner's OWN stop goes by its handle, once the suite is up
  const SENT = `process.kill(process.pid, 'SIGTERM');\n`;
  const READY = (n) => path.join(root, `ready-${n}`), up = (n) => `import fs from 'node:fs';\nfs.writeFileSync(${J(READY(n))}, '1');\n`;
  plant('test-st-armed', `process.on('SIGTERM', () => { console.log('  ends its hub'); process.exit(1); });\n` + SENT + HOLD);
  plant('test-st-zero', `process.on('SIGTERM', () => process.exit(0));\n` + SENT + HOLD);
  plant('test-st-bare', SENT + HOLD);
  plant('test-st-said-red', `process.on('SIGTERM', () => process.exit(1));\nconsole.log('  ✗ planted: one');\nconsole.log('  ✗ planted: two');\n` + SENT + HOLD);
  // it took the signal as a scene of its own, went on, and is red by itself a turn later
  plant('test-st-late-red', `process.on('SIGTERM', () => setTimeout(() => { console.log('  ✗ planted: a red after the signal'); console.log('1 FAILED (0 passed)'); process.exit(1); }, 20));\n` + SENT + HOLD);
  plant('test-st-before', `process.on('SIGTERM', () => process.exit(1));\n` + SENT + HOLD);
  for (const n of ['test-st-ours', 'test-st-ours-too']) plant(n, `process.on('SIGTERM', () => process.exit(1));\n` + up(n) + HOLD);
  plant('test-st-budget', `process.on('SIGTERM', () => process.exit(1));\n` + HOLD);
  const run = async (M1, name, { lane = 1, budgetMs = 60000, ours = false, inflight = new Set() } = {}) => {
    const res = M1.runSuiteAsync({ name, tier: 'fast', budgetMs }, { root, sha, lane, inflight });
    let over = false; res.then(() => { over = true; });
    if (ours) { while (!over && !fs.existsSync(READY(name))) await new Promise((r) => setTimeout(r, 10)); for (const c of inflight) c.kill('SIGTERM'); }
    return res;
  };
  // the budget's end must find the suite UP (its listener said the line): a start slower than the first budget gets a larger one
  const byBudget = async () => { for (const budgetMs of [1200, 6000, 24000]) { const r = await run(CI, 'test-st-budget', { lane: 6, budgetMs }); if (r.full.includes(`${STOP.MARK} SIGTERM`) || budgetMs === 24000) return r; } return null; };
  const [ar, ze, ba, la, old, bud, our, ourToo, sr] = await Promise.all([run(CI, 'test-st-armed'), run(CI, 'test-st-zero', { lane: 2 }), run(CI, 'test-st-bare', { lane: 3 }), run(CI, 'test-st-late-red', { lane: 4 }), run(before, 'test-st-before', { lane: 5 }), byBudget(), run(CI, 'test-st-ours', { lane: 7, ours: true }), run(anyWord, 'test-st-ours-too', { lane: 8, ours: true }), run(CI, 'test-st-said-red', { lane: 9 })]);
  const head = (r) => String(r.lines[0]).trim().split('\n')[0];
  ok(!ar.ok && ar.killedFromOutside === true && /^⊘ test-st-armed STOPPED FROM OUTSIDE — no verdict \(\d+ms, SIGTERM\)/.test(head(ar)) && ar.exit.status === 1 && !/[0-9a-f]{24}/.test(ar.full) && ar.full.includes(`${STOP.MARK} SIGTERM`),
    `a suite that armed a listener and left with 1 is STOPPED, its kept output holds the line without the word: ${head(ar)}`);
  ok(ba.killedFromOutside === true && /^⊘ test-st-bare STOPPED FROM OUTSIDE — no verdict \(\d+ms, SIGTERM\)/.test(head(ba)) && ze.ok === true, 'a suite that died of the signal reads the same; one that answers the signal with exit 0 is green, as it was');
  ok(!la.ok && la.killedFromOutside === false && /^✗ test-st-late-red FAILED \(\d+ms\)/.test(head(la)), `a suite that took the signal, went on and is red a turn later is a RED: ${head(la)}`);
  ok(!bud.ok && bud.full.includes(`${STOP.MARK} SIGTERM`) && bud.killedFromOutside === false && /^✗ test-st-budget FAILED \(\d+ms, ETIMEDOUT/.test(head(bud)), `a suite this runner itself ended at its budget is a RED, though its process said the line: ${head(bud)}`);
  ok(!our.ok && our.killedFromOutside === true && /^⊘ test-st-ours STOPPED BY THIS RUNNER — no verdict \(\d+ms, SIGTERM\)/.test(head(our)) && /^⊘ test-st-ours-too STOPPED FROM OUTSIDE/.test(head(ourToo)),
    `a suite this runner stopped by its own handle (another red, a deadline, its own end) has no verdict and is never said to be stopped from outside: ${head(our)}; RED COPY: a runner that does not ask whose stop it was says so`);
  const told = [], tell = { log: (l) => told.push(l) };
  ok(await CI.stepStopped('the build', { ok: false, killedFromOutside: true }, tell) === true && await CI.stepStopped('the secret scan', { ok: false, killedFromOutside: false }, tell) === false && await CI.stepStopped('the build', { ok: false }, tell) === false
    && await CI.stepStopped('the secret scan', { ok: false, killedFromOutside: true }, { ...tell, only: ['test-a'], gap: 'its table names 2 rows not run' }) === true
    && told.length === 2 && /FAST TIER ABORTED — NO VERDICT: the build was stopped from outside; no suite ran/.test(told[0]) && /^\nTHE NAMED FAST SET ABORTED \(not the fast tier\) — NO VERDICT: the secret scan [^\n]* — its table names 2 rows not run\n$/.test(told[1]) && !/\bRED\b|FAILED/.test(told.join('')),
    'a step before the suites that a signal from outside ended is told in the stop\'s own words (a named set\'s, and an isolated run\'s gap, with them); one that ended red is not');
  ok(!old.ok && old.killedFromOutside === false && /^✗ test-st-before FAILED \(\d+ms, SIGTERM\)/.test(head(old)), `RED COPY (the runner before): the same stop is a red of the suite — ${head(old)}`);
  // the fast tier's loop over those very results (each suite ran above, for real): what it calls a stop, a red, and a retry's stop
  const green = { ok: true, ms: 1, lines: ['  ✓ planted'] };
  const tier = async (M1, rows, tag) => {
    const ledger = path.join(root, `ledger-${tag}`, 'reruns.jsonl'), said = [], tries = new Map();
    const res = await M1.runFastLanes({ parallel: Object.keys(rows).map((name) => ({ name, tier: 'fast', budgetMs: 60000 })), serial: [] }, { lanes: 1, keepGoing: true, failDir: path.join(root, `fail-${tag}`), ledger, sha, log: (l) => said.push(l),
      refusal: (s) => (rows[s.name].length > 1 ? '' : 'one try each here'), run: async (s) => { const k = tries.get(s.name) || 0; tries.set(s.name, k + 1); return rows[s.name][k]; } });
    return { ...res, said, ledgerLines: fs.existsSync(ledger) ? fs.readFileSync(ledger, 'utf-8').trim().split('\n').length : 0, logs: fs.readdirSync(path.join(root, `fail-${tag}`)).sort() };
  };
  const T = await tier(CI, { 'test-st-armed': [ar], 'test-st-bare': [ba], 'test-st-said-red': [sr], 'test-st-late-red': [la], 'test-st-again': [la, ar], 'test-st-green': [green] }, 'now'), T0 = await tier(before, { 'test-st-before': [old], 'test-st-bare': [ba], 'test-st-green': [green] }, 'before');
  const SR = 'test-st-said-red (2 red lines before the stop)';
  ok(T.stopped.join() === `test-st-armed,test-st-bare,${SR}` && T.reds.join() === 'test-st-late-red,test-st-again' && T.timings.map((x) => x.name).join() === 'test-st-green' && T.logs.includes('5709ed01.test-st-armed.1.log'),
    `the fast tier: the stopped suites stand on a list of their own, their output kept, and the tier goes on to the real red (stopped: ${T.stopped.join(', ')} · red: ${T.reds.join(', ')})`);
  ok(T.said.some((l) => l === `  · ${SR} was stopped from outside — no verdict, and not retried`) && T.said.some((l) => l === '  · test-st-armed was stopped from outside — no verdict: no red of the suite, and not retried'),
    'r16497 (a): a suite that had said red legs and was then stopped is named with their count, and «no red of the suite» stands only beside one that had said none');
  ok(T.ledgerLines === 0 && T.said.some((l) => /test-st-again: red on its first try; its retry was stopped from outside — red by its first/.test(l)), 'a retry stopped from outside: the row is red by its first try, and the rerun ledger holds no «red again»');
  ok(T0.stopped.length === 0 && T0.reds.join() === 'test-st-before,test-st-bare', `RED COPY (the runner before): both stops are among the reds (${T0.reds.join(', ')})`);
  const close = (o) => CI.fastClosing({ ran: 3, hangDir: '/x', env: { GITHUB_ACTIONS: 'true' }, ...o }), textOf = (r) => r.out.map(([, l]) => l).join('\n');
  const [cs, cb, cg, co] = [close({ reds: [], stopped: ['test-a', 'test-b'] }), close({ reds: ['test-r'], stopped: ['test-a'] }), close({ reds: [] }), close({ reds: [], stopped: ['test-a'], only: ['test-a'], gap: 'a gap' })];
  ok(cs.code === 4 && cb.code === 1 && cg.code === null && !/RED/.test(textOf(cs)) && /FAST TIER ABORTED — NO VERDICT: 2 of its suites were stopped from outside \(test-a, test-b\)/.test(textOf(cs)) && textOf(cs).includes('::error title=fast stopped::2 stopped, no verdict: test-a, test-b')
    && /✗ test-r — release gate is RED/.test(textOf(cb)) && /STOPPED FROM OUTSIDE, no verdict: test-a/.test(textOf(cb)) && !/✗[^\n]*test-a/.test(textOf(cb)),
    'the closing: a stop alone is exit 4 with no word of a red; beside a red it is exit 1, each on its own line; none ⇒ no code');
  const csr = textOf(close({ reds: [], stopped: ['test-a', SR] }));
  ok(/no verdict: test-a, test-st-said-red \(2 red lines before the stop\) — /.test(csr) && !/no red of the suite/.test(csr) && csr.includes(`::error title=fast stopped::2 stopped, no verdict: test-a, ${SR}`) && /no red of the suite, no green/.test(textOf(cs)),
    '…and in the closing and the hosted job\'s line: the count stands there, and never the words «no red of the suite» beside it (they stand where none had said one)');
  ok(co.code === 4 && /\nTHE NAMED FAST SET ABORTED \(not the fast tier\) — NO VERDICT: 1 of its suites was stopped from outside \(test-a\)[^\n]* — a gap/.test(textOf(co)) && !/FAST TIER ABORTED/.test(textOf(co)), '…a named set\'s stop is said of the named set, with an isolated run\'s gap');
  for (const x of copiesCensus(M.files, M.dir, REPO, { minCopies: 3, label: '§13 ' })) ok(x.pass, x.pass ? x.name : `${x.name} — ${x.detail}`);
}
} finally {
  for (const d of tmpDirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
}

report();
