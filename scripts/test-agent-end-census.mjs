#!/usr/bin/env node
// test-agent-end-census — B-a2fc slice C piece one (主开发 r11469 / r11642; lane bl-tests-a, 2026-12-13): A DEVICE AGENT A MODULE STARTS
// IS ENDED BY ITS OWN BIRTH RECORD. The law (r11469): the agent's root under the suite's own scratch root, STAMPED with its run record
// (a root with no record is never read by the gate's reaper); ONE end, armed BEFORE the start, on exit, on a throw and on SIGTERM /
// SIGINT / SIGHUP, that ends what the birth records under that root name (scripts/scratch.mjs endDaemonsAndWait / endDaemonsOf, or
// scripts/lib/ends-by-identity.mjs endAgent), never a call of a kill-by-name program, never a kill call aimed at a number (whatever its
// source: a lock or pid file's, a log line's, a held handle's pid — census piece two, r11859).
// READ: every module under scripts/ and scripts/lib/ (.mjs, .js, .cjs), its comments taken out. A START SHAPE: a DeviceManager made
// in it; a spawn, fork or exec whose line hands it the agent's file (its built name or its release name), a name bound to that file,
// or a dial flag; a spawn, fork or exec whose options hand an agent root (either root name: 主开发 r11651 — a program that reaches
// the line as a value from a helper is seen by its root); a --stdio start in a module that names the agent; the hosts install road.
// THE LIMIT, named: a start of the node program through a value from a helper with NO root in its environment. Each module with one is a ROW of
// scripts/fixtures/agent-end-census.json: meets / debt / not-a-start / manual / hub-owned (the hub boot's own rooted end, by its line) /
// boot and by-boot (slice A4, 主开发 r15069: a boot module that arms the end for its parts, and a part ended by it, followed by its import).
// A test that imports a helper row is that row's by the import. A shape in no row is UNSEEN and red; a dead row is red; a meets row
// that lacks anything is red; a debt row whose lacks are not exactly the ones read is red (a cured lack leaves its row; a new one is
// a regression); THE LIST ONLY FELL, and since slice A5 (主开发 r15090) it is PAID: no debt row, debtCeiling nought. A debt row, or a ceiling
// raised to hold one, is red in ① whatever it says it lacks: a new start meets the law or is a by-boot row.
// CONTROLS: planted modules under this suite's own scratch folder, judged by the same census. This suite starts no agent and
// signals nothing; its own words name no start (each planted shape is built from pieces).
import './scratch.mjs';   // FIRST of the lib imports: the suite runs on its own temp home
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { anchored, scratchDir } from './scratch.mjs';

const { ok, report } = checker();
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TABLE = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/agent-end-census.json'), 'utf8'));

// ── THE READER ── (its keywords: a '/' after one of them opens a regex literal)
const KW = new Set(['return', 'typeof', 'case', 'in', 'of', 'void', 'throw', 'delete', 'new', 'else', 'do', 'instanceof', 'yield', 'await']);
/** THE READER OF A WHOLE FILE (B-a2fc slice C census piece two, 主开发 r11858 / r11859 (c)): ONE pass carries a template string and a
 *  block comment ACROSS lines — read line by line, the inner lines of a template that spans lines (a fake program's source written to a
 *  file) read as code, and so did a block comment's. Two views, column for column (each line keeps its length):
 *    kept — comments blanked, strings and regex literals KEPT (a path, a flag, a program's word lives in a string);
 *    code — strings, template text and regex literals blanked too; a template's ${…} is code and stays. */
function lexOf(text) {
  const kept = [], code = [], stack = [];   // stack: the braces opened inside each ${…} still open
  let st = null, lastSig = '';   // st: null (code) | "'" | '"' | '`' | '*' (a block comment); lastSig: the last significant code character
  for (const line of String(text).split('\n')) {
    let k = '', c = '';
    const n = line.length;
    for (let i = 0; i < n;) {
      const ch = line[i];
      if (st === '*') { if (ch === '*' && line[i + 1] === '/') { k += '  '; c += '  '; i += 2; st = null; } else { k += ' '; c += ' '; i++; } continue; }
      if (st === "'" || st === '"' || st === '`') {
        if (ch === '\\') { const t = line.slice(i, i + 2); k += t; c += ' '.repeat(t.length); i += t.length; continue; }
        if (st === '`' && ch === '$' && line[i + 1] === '{') { k += '${'; c += '  '; i += 2; stack.push(0); st = null; lastSig = '{'; continue; }
        if (ch === st) { k += ch; c += ' '; i++; st = null; lastSig = 'x'; continue; }   // a string's end is a value
        k += ch; c += ' '; i++; continue;
      }
      if (stack.length && ch === '}') {
        if (stack[stack.length - 1] === 0) { stack.pop(); k += '}'; c += ' '; i++; st = '`'; continue; }   // the ${…} closes: back in the template
        stack[stack.length - 1]--;
      } else if (stack.length && ch === '{') stack[stack.length - 1]++;
      if (ch === "'" || ch === '"' || ch === '`') { st = ch; k += ch; c += ' '; i++; continue; }
      if (ch === '/' && line[i + 1] === '/') { k += ' '.repeat(n - i); c += ' '.repeat(n - i); break; }
      if (ch === '/' && line[i + 1] === '*') { st = '*'; k += '  '; c += '  '; i += 2; continue; }
      // a '/' opens a regex literal after an operator, an opening, the file's start, or a keyword — the word read only here, from the line's
      // own code view (no work for every character). ITS TWO NAMED LIMITS (主开发 r11878; neither stands in the tree today): (1) a keyword, then
      // a literal, then a '/' on ONE line reads as a regex's opening (the literal is blanks in the code view, so the keyword is the word read);
      // (2) a '/' that opens a line after a line ending in a keyword reads as a division (the word is read within the line only)
      if (ch === '/' && (lastSig === '' || '(,=:[!&|?{};+-*%<>~^'.includes(lastSig) || KW.has((/([A-Za-z_$][\w$]*)\s*$/.exec(c) || [])[1]))) {
        let j = i + 1, cls = false;   // a regex literal: kept as it is, blanked in the code view
        while (j < n) { const x = line[j]; if (x === '\\') { j += 2; continue; } if (x === '[') cls = true; else if (x === ']') cls = false; else if (x === '/' && !cls) { j++; break; } j++; }
        while (j < n && /[A-Za-z]/.test(line[j])) j++;
        j = Math.min(j, n); k += line.slice(i, j); c += ' '.repeat(j - i); i = j; lastSig = 'x'; continue;
      }
      k += ch; c += ch; i++;
      if (ch > ' ') lastSig = ch;
    }
    if (st === "'" || st === '"') st = null;   // a plain string never spans a line
    kept.push(k); code.push(c.split('...').join('   '));
  }
  return { kept, code };
}

// ── THE FACTS of one module, by its text ── (each shape's words built from pieces: this file's own lines are no shape)
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const AGENT_FILE = new RegExp([['agentd', 'js'], ['vibespace-device', 'js']].map((p) => esc(p.join('.'))).join('|'));
const MANAGER = new RegExp('\\bnew\\s+(?:[A-Za-z_$][\\w$]*\\.)*' + ['Device', 'Manager'].join('') + '\\s*\\(');
const SPAWN = new RegExp('(?:(?<![\\w$.])(?:' + ['sp' + 'awn', 'sp' + 'awnSync', 'fo' + 'rk', 'exec' + 'File', 'exec' + 'FileSync'].join('|') + ')|\\b(?:cp|child_process|childProcess)\\.(?:' + ['sp' + 'awn', 'sp' + 'awnSync', 'fo' + 'rk', 'exec' + 'File', 'exec' + 'FileSync', 'ex' + 'ec', 'ex' + 'ecSync'].join('|') + '))\\s*\\(');
const DIAL = ["'", '--', 'dial', "'"].join(''), STDIO = ['--', 'stdio'].join('');
const ROOT_ENV = new RegExp('\\b' + ['VIBESPACE', '(?:AGENTD|DEVICE)', 'ROOT'].join('_') + '\\b');   // 主开发 r11651: a start handed an agent root
const INSTALL = new RegExp('\\b' + ['install', 'Agentd'].join('') + '\\s*\\(');
const ENDERS = ['endDaemonsAndWait', 'endDaemonsOf', 'endAgent'];
// 主开发 r13177 (lane bl-ci, a speed unit): THE WORDS A START NEEDS — every start kind below needs one of them in the raw text (the manager's
// class, the agent's file, the quoted dial flag, the stdio flag, the install call, the agent root): the two views only BLANK characters,
// never make them, so a module that holds none of them can hold no start, and the census does not read it (a row's module is read always)
const START_WORDS = Object.freeze([['Device', 'Manager'].join(''), ...[['agentd', 'js'], ['vibespace-device', 'js']].map((p) => p.join('.')), DIAL, STDIO,
  ['install', 'Agentd'].join(''), ...['AGENTD', 'DEVICE'].map((x) => ['VIBESPACE', x, 'ROOT'].join('_'))]);
// 主开发 r11858 / r11859 (a) THE NAME RULE, narrowed to a CALL: an exec or a spawn (by any of child_process's names) whose OWN arguments
// hold the program's word in a string — the program itself, or a shell text handed to it — or a name bound to such a string. A word in a
// comment, a string that is no call's argument, a regex or an assertion's message is no call.
// (b) THE NUMBER RULE, narrowed THE SAME WAY AND NO FURTHER: a KILL CALL whose target is a number — a process kill with a signal other than
// 0 (a held handle's pid too), or an exec of the kill program — WHATEVER the number's source. Only a handle's own kill and the identity
// helpers pass; a probe (signal 0) ends nothing. A pid file's or a log line's NAME that is no call is no lack.
const NAME_WORD = new RegExp('\\b(?:' + ['pk' + 'ill', 'pg' + 'rep'].join('|') + ')\\b');
const KILL_WORD = new RegExp('\\b' + ['ki', 'll'].join('') + '\\b(?!all)');
const EXEC_AT = new RegExp('(?<![\\w$])(?:(?:cp|child_process|childProcess)\\.)?(?:' + [['ex', 'ec'], ['ex', 'ecSync'], ['ex', 'ecFile'], ['ex', 'ecFileSync'], ['sp', 'awn'], ['sp', 'awnSync']].map((p) => p.join('')).join('|') + ')\\s*\\(', 'g');
/** the exec / spawn calls whose own arguments hold `word` in a string (or a name bound to a string holding it): their line numbers. The
 *  two views line up column for column, so a call's arguments are read in the code view (its parentheses) and their strings in the kept
 *  view; a call may span lines. */
function callsOf(code, kept, word) {
  const C = code.join('\n'), K = kept.join('\n'), out = [];
  const starts = [0]; for (const l of code) starts.push(starts[starts.length - 1] + l.length + 1);   // each line's offset in C
  const lineAt = (o) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= o) lo = mid; else hi = mid - 1; } return lo + 1; };
  const strOf = (a, b) => { let t = ''; for (let i = a; i < b; i++) t += C[i] === ' ' && K[i] !== ' ' ? K[i] : ' '; return t; };   // its strings only
  const strOfLine = (i) => { let t = ''; for (let j = 0; j < code[i].length; j++) t += code[i][j] === ' ' && kept[i][j] !== ' ' ? kept[i][j] : ' '; return t; };
  const bound = new Set();   // a name bound on a line whose strings hold the word (const PROG = '<the program>')
  code.forEach((c, i) => { const m = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/.exec(c); if (m && word.test(strOfLine(i))) bound.add(m[1]); });
  const boundRe = bound.size ? new RegExp('(?<![\\w$.])(?:' + [...bound].map(esc).join('|') + ')(?![\\w$])') : null;
  for (const m of C.matchAll(EXEC_AT)) {
    const from = m.index + m[0].length; let d = 0, to = from;
    for (; to < C.length; to++) { const ch = C[to]; if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) { if (d === 0) break; d--; } }
    if (word.test(strOf(from, to)) || (boundRe && boundRe.test(C.slice(from, to)))) out.push(lineAt(m.index));
  }
  return out;
}
/** the line of a loop that arms a signal by name: for (const sig of ['SIGTERM', …]) process.on(sig, …) */
const SIG_LOOP = /for\s*\(\s*const\s+([A-Za-z_$][\w$]*)\s+of\s+\[([^\]]*)\]\s*\)\s*process\.(?:on|once)\(\s*\1\b/;
/** AN ARM IS CODE (B-a2fc slice A3, 主开发 r15040): the first line where `rx` matches AND its first word stands in the code view too — a
 *  listener written inside a string (a stand-in program's source handed to the node program) is that program's own, never this module's arm */
const armLineOf = (kept, code, rx, keep = () => true) => { const g = new RegExp(rx.source, 'g'); const i = kept.findIndex((k, n) => [...k.matchAll(g)].some((m) => code[n].startsWith(m[0].slice(0, 3), m.index) && keep(m))); return i < 0 ? null : i + 1; };
const loopLineOf = (kept, code, sig) => armLineOf(kept, code, SIG_LOOP, (m) => m[2].includes(`'${sig}'`));
// B-a2fc slice C cut one (主开发 r11642 / r11666): A FILE THAT SCANS AND SIGNALS. A line that lists the process table or names an
// environment makes the file a SCANNING one. Then EVERY signal in it (a process kill with a signal other than 0, read on its code line)
// must be shown to take a number the suite holds, by the ONE shape this rule reads (主开发 r11666 named the two it may read):
//   checked — ONE number whose own environment the file reads (the /proc entry of that one name, its environ) on an EARLIER line, then
//             signals that same name: a one-number identity check before the kill (the rule reads the order and the one name, not the
//             branch; where the number came from is number-end's to judge).
// A signal-0 probe is no signal; a handle's own kill method (child.kill) signals no number and is no site. ANY OTHER signal in a
// scanning file — on the listing's line, through a name bound to it, a pid taken off any name (a name read anywhere in the file is no
// proof the one signalled is a spawn's handle), or a number the rule cannot follow — is a name-pattern end, said by name (unfollowed)
// and counted: a narrower rule never passes by silence.
const SCAN = /\/environ\b|'environ'|readdirSync\(\s*'\/proc'\s*\)/;
const SIGNAL_AT = /process\.kill\s*\(/g;
/** the arguments of the call whose `(` ends at `i` on one code line (its strings already blanked): null when the line ends first */
function argsOn(c, i) {
  const out = []; let depth = 0, cur = '';
  for (let j = i; j < c.length; j++) {
    const ch = c[j];
    if ('([{'.includes(ch)) { depth++; cur += ch; continue; }
    if (')]}'.includes(ch)) { if (depth === 0) { out.push(cur.trim()); return out; } depth--; cur += ch; continue; }
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  return null;
}
/** every signal of a file: [{ line, cls: 'checked' | 'unfollowed' }] — a signal-0 probe is none */
function signalsOf(kept, code) {
  const out = [];
  code.forEach((c, i) => {
    for (const m of c.matchAll(SIGNAL_AT)) {
      const a = argsOn(c, m.index + m[0].length);
      if (a && a.length >= 2 && a[1] === '0') continue;
      const first = a ? a[0].replace(/\s+/g, '') : '';
      const checked = /^[A-Za-z_$][\w$]*$/.test(first) && kept.slice(0, i).some((k) => new RegExp('/proc/\\$\\{\\s*' + esc(first) + '\\s*\\}/environ\\b').test(k));
      out.push({ line: i + 1, cls: checked ? 'checked' : 'unfollowed' });
    }
  });
  return out;
}
const LACKS = ['no-stamp', 'own-temp-root', 'no-birth-end', 'no-exit-end', 'signals-incomplete', 'name-pattern-end', 'number-end'];
function factsOf(text) {
  const { code, kept } = lexOf(text);
  const wholeCode = code.join('\n'), wholeKept = kept.join('\n');
  const named = new Set();   // a name bound to the agent's file (const X = path.join(…, '<the file>') or a string): a spawn handed it starts it too
  kept.forEach((k) => { if (AGENT_FILE.test(k)) for (const m of k.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:path\.(?:join|resolve)\s*\(|['"`])/g)) named.add(m[1]); });
  const namedRe = named.size ? new RegExp('(?<![\\w$.])(?:' + [...named].map(esc).join('|') + ')(?![\\w$])') : null;
  const starts = [];
  code.forEach((c, i) => {
    const k = kept[i];
    if (MANAGER.test(c)) starts.push({ kind: 'manager', line: i + 1 });
    if (SPAWN.test(c) && (AGENT_FILE.test(k) || k.includes(DIAL) || (namedRe && namedRe.test(c)))) starts.push({ kind: 'spawn', line: i + 1 });
    if (k.includes(STDIO) && /agentd/.test(wholeKept)) starts.push({ kind: 'stdio', line: i + 1 });
    if (INSTALL.test(c)) starts.push({ kind: 'install', line: i + 1 });
    if (SPAWN.test(c) && ROOT_ENV.test(k)) starts.push({ kind: 'root', line: i + 1 });   // r11651: a start whose options hand an agent root, whatever its program
  });
  const lineOf = (arr, rx) => { const i = arr.findIndex((x) => rx.test(x)); return i < 0 ? null : i + 1; };
  const f = {
    views: { code, kept },   // slice A4: a boot's and a part's rows read the same two views
    starts,
    stamp: /\bscratchDir\s*\(|\bscratchHome\s*\(|\bstampScratchRun\s*\(/.test(wholeCode),   // scratchHome stamps its home too (scripts/scratch.mjs)
    ownTemp: /\bmkdtempSync\s*\([^)]*\btmpdir\s*\(/.test(wholeCode),
    enders: ENDERS.filter((m) => new RegExp(`\\b${m}\\s*\\(`).test(wholeCode)),
    exitArm: armLineOf(kept, code, /process\.(?:on|once)\(\s*'exit'/),
    signalArm: lineOf(code, /\barmSignalEnd\s*\(/),
    sigs: ['SIGTERM', 'SIGINT', 'SIGHUP'].map((s) => armLineOf(kept, code, new RegExp(`process\\.(?:on|once)\\(\\s*'${s}'`)) || loopLineOf(kept, code, s)),   // a listener each, or a loop over the names
    scans: kept.some((k) => SCAN.test(k)),
    signals: signalsOf(kept, code),
    nameCalls: callsOf(code, kept, NAME_WORD),
    killCalls: callsOf(code, kept, KILL_WORD),
  };
  f.signalsAt = f.signalArm || (f.sigs.every(Boolean) ? Math.max(...f.sigs) : null);
  f.unfollowed = f.scans ? f.signals.filter((x) => x.cls === 'unfollowed').map((x) => x.line) : [];   // r11666: said by name, counted
  f.namePattern = f.nameCalls.length > 0 || f.unfollowed.length > 0;   // a call of the kill-by-name programs, or a scanning file's signal the rule cannot follow
  f.numberEnd = f.signals.length > 0 || f.killCalls.length > 0;   // every kill call aimed at a number (r11859 (b)): a process kill whose signal is not 0, an exec of the kill program
  f.lacks = [
    !f.stamp && 'no-stamp', f.ownTemp && 'own-temp-root', !f.enders.length && 'no-birth-end', !f.exitArm && 'no-exit-end',
    !f.signalsAt && 'signals-incomplete', f.namePattern && 'name-pattern-end', f.numberEnd && 'number-end',
  ].filter(Boolean);
  return f;
}

// ── THE CENSUS over a tree: its modules, the table's rows ──
const MODULE = /\.(?:mjs|js|cjs)$/;
const modulesOf = (root) => ['scripts', 'scripts/lib'].flatMap((d) => { let ents = []; try { ents = fs.readdirSync(path.join(root, d), { withFileTypes: true }); } catch { } return ents.filter((e) => e.isFile() && MODULE.test(e.name)).map((e) => `${d}/${e.name}`); }).sort();
const KINDS = new Set(['meets', 'debt', 'not-a-start', 'manual', 'hub-owned', 'boot', 'by-boot']);
// B-a2fc slice A4 (主开发 r15069): A PART ENDED BY ITS BOOT. A family of suites may start through ONE boot module that arms the end for
// all of them; a part has no exit listener of its own (test-ci-gate-tiers §8d refuses one), so its end is FOLLOWED THROUGH ITS IMPORT:
//   a boot row (door / ender / end / start) — the module's own end, judged by the same reader as a meets row: no lack, the named ender on
//     its `end` line, which stands in the function its exit and signal arms call, both arms before its own first start (`start`);
//   a by-boot row (boot / hands / start) — the part imports that module's door and calls it, hands its agent's root to the list the
//     boot's end line walks (`hands`), and only then starts the agent (`start`, which names that root); of its own it lacks at most the
//     end, the exit and the signals. WHAT THE BOOT LACKS, ITS PART LACKS: a boot whose end is cut is red on the boot and on every part.
const linesAt = (lines, want) => lines.map((l, i) => (l.trim() === String(want || '').trim() ? i + 1 : 0)).filter(Boolean);
/** why a boot module's end does not hold ([]: it does) */
function bootFaults(r, f, text) {
  const { kept } = f.views, lines = text.split('\n'), out = [];
  if (f.lacks.length) out.push(`it lacks ${f.lacks.join(', ')}`);
  if (!kept.some((k) => new RegExp(`^export\\s+(?:async\\s+)?function\\s+${esc(String(r.door || ''))}\\s*\\(`).test(k))) out.push(`it exports no door named ${r.door}`);
  const end = linesAt(lines, r.end), start = linesAt(lines, r.start);
  if (!f.enders.includes(r.ender) || !new RegExp(`\\b${esc(String(r.ender || ''))}\\s*\\(`).test(String(r.end))) out.push(`its named ender (${r.ender}) is not called on its end line`);
  if (end.length !== 1) { out.push(`its end line stands ${end.length} times in it, not once`); return out; }
  if (start.length !== 1) { out.push(`its start line («${r.start}») stands ${start.length} times in it, not once`); return out; }
  if (!f.exitArm || !f.signalsAt) return out;   // said above, as its lacks
  if (!(f.exitArm < start[0] && f.signalsAt < start[0])) out.push(`its end is armed AFTER its first start (exit at line ${f.exitArm}, signals at line ${f.signalsAt}, the start at line ${start[0]})`);
  const fn = (/process\.(?:on|once)\(\s*'exit'\s*,\s*([A-Za-z_$][\w$]*)\s*\)/.exec(kept[f.exitArm - 1]) || [])[1];
  const def = fn ? kept.findIndex((k) => new RegExp(`^\\s*(?:const\\s+${esc(fn)}\\s*=|function\\s+${esc(fn)}\\s*\\()`).test(k)) + 1 : 0;
  if (!def || !(def < end[0] && end[0] < f.exitArm) || !new RegExp(`(?<![\\w$.])${esc(fn)}\\s*\\(`).test(kept[f.signalsAt - 1])) out.push('its end line does not stand in the ONE function its exit and signal arms call');
  return out;
}
/** why a part's agent is not ended by the boot its row names ([]: it is) */
function partFaults(rel, r, f, text, boot) {
  const { code, kept } = f.views, lines = text.split('\n'), out = [];
  if (!boot) return [`its row names a boot (${r.boot}) that is no boot row`];
  out.push(...boot.faults.map((x) => `its boot ${r.boot} does not end it: ${x}`));
  const door = esc(String(boot.row.door || ''));
  const brought = kept.some((k) => { const m = new RegExp(`^import\\s*\\{[^}]*(?<![\\w$])${door}(?![\\w$])[^}]*\\}\\s*from\\s*'([^']+)'`).exec(k); return !!m && path.posix.join(path.posix.dirname(rel), m[1]) === r.boot; });
  if (!brought) out.push(`it does not import ${boot.row.door} from ${r.boot}`);
  const call = code.findIndex((c) => new RegExp(`(?<![\\w$.])${door}\\s*\\(`).test(c)) + 1;
  if (!call) out.push(`it never calls ${boot.row.door}`);
  const own = f.lacks.filter((x) => !['no-birth-end', 'no-exit-end', 'signals-incomplete'].includes(x));
  if (own.length) out.push(`of its own it lacks ${own.join(', ')}`);
  if (!f.lacks.length) out.push('it meets the law by itself — its row is a meets row');
  const hand = linesAt(lines, r.hands), start = linesAt(lines, r.start), h = /^([A-Za-z_$][\w$]*)\.push\(([A-Za-z_$][\w$]*)\);$/.exec(String(r.hands || '').trim());
  if (hand.length !== 1 || start.length !== 1) out.push(`its hand line stands ${hand.length} times in it and its start line ${start.length} times, not once each`);
  else {
    if (!(call && call < hand[0] && hand[0] < start[0]) || f.starts[0].line < start[0]) out.push(`it starts its agent before the boot holds its root (the boot's call at line ${call}, the hand at line ${hand[0]}, the start at line ${start[0]}, the first start shape at line ${f.starts[0].line})`);
    if (!h || !new RegExp(`\\bof ${esc(h[1])}\\)`).test(String(boot.row.end)) || !code.slice(0, call).some((c) => new RegExp(`(?<![\\w$.])${esc(h[1])}(?![\\w$])`).test(c))) out.push('its hand line hands no root to the list the boot\'s end line walks');
    else if (!new RegExp(`(?<![\\w$.])${esc(h[2])}(?![\\w$])`).test(code[start[0] - 1])) out.push(`its start line does not name the root it handed (${h[2]})`);
  }
  return out;
}
function census({ root, rows, debtCeiling, startWords = START_WORDS }) {
  const files = modulesOf(root), facts = {}, texts = new Map(), res = { unseen: [], dead: [], wrong: [], byImport: {}, kinds: {}, files: files.length, unfollowed: [] };
  const NO_START = Object.freeze({ starts: Object.freeze([]), unfollowed: Object.freeze([]) });   // r13177: a module holding no start word (and no row)
  for (const rel of files) { const text = fs.readFileSync(path.join(root, rel), 'utf8'); texts.set(rel, text); const f = rows[rel] || startWords.some((w) => text.includes(w)) ? factsOf(text) : NO_START; facts[rel] = f; if (f.starts.length && !rows[rel]) res.unseen.push(`${rel}:${f.starts[0].line} (${f.starts[0].kind})`); if (f.starts.length && f.unfollowed.length) res.unfollowed.push(`${rel}:${f.unfollowed.join(',')}`); }
  const boots = new Map();   // A4: each boot row judged ONCE, before the parts that name it
  for (const [rel, r] of Object.entries(rows)) if (r.kind === 'boot' && files.includes(rel)) boots.set(rel, { row: r, faults: bootFaults(r, facts[rel], texts.get(rel)) });
  for (const [rel, r] of Object.entries(rows)) {
    res.kinds[r.kind] = (res.kinds[r.kind] || 0) + 1;
    if (!files.includes(rel)) { res.dead.push(`${rel}: no such module`); continue; }
    if (!KINDS.has(r.kind)) { res.wrong.push(`${rel}: a kind the census does not know (${r.kind})`); continue; }
    const f = facts[rel];
    if (r.kind === 'boot') {   // it starts no agent itself: its parts do, and a boot row no part names is dead
      if (!Object.values(rows).some((x) => x.kind === 'by-boot' && x.boot === rel)) res.dead.push(`${rel}: a boot row no part's row names`);
      for (const x of boots.get(rel).faults) res.wrong.push(`${rel}: a boot row — ${x}`);
      continue;
    }
    if (r.kind === 'hub-owned') {
      const lines = fs.readFileSync(path.join(root, rel), 'utf8').split('\n');
      if (!r.witness || !lines.includes(r.witness) || !r.why) res.wrong.push(`${rel}: a hub-owned row whose witness line is not in it, word for word, or that says no why`);
      continue;
    }
    if (!f.starts.length) { res.dead.push(`${rel}: no start shape is left in it — its row is dead`); continue; }
    if (r.kind === 'not-a-start' || r.kind === 'manual') { if (!r.why || String(r.why).trim().length < 12) res.wrong.push(`${rel}: a ${r.kind} row with no why`); continue; }
    if (r.kind === 'by-boot') { for (const x of partFaults(rel, r, f, texts.get(rel), boots.get(r.boot))) res.wrong.push(`${rel}: a by-boot row — ${x}`); continue; }
    if (r.kind === 'meets') {
      const lines = fs.readFileSync(path.join(root, rel), 'utf8').split('\n'), at = lines.map((l, i) => (l.trim() === String(r.start || '').trim() ? i + 1 : 0)).filter(Boolean);
      if (f.lacks.length) res.wrong.push(`${rel}: a meets row that lacks ${f.lacks.join(', ')}`);
      else if (!f.enders.includes(r.ender)) res.wrong.push(`${rel}: a meets row whose named ender (${r.ender}) it does not call (it calls ${f.enders.join(', ') || 'none'})`);
      else if (at.length !== 1) res.wrong.push(`${rel}: its start line («${r.start}») stands ${at.length} times in it, not once`);
      else if (!(f.exitArm < at[0] && f.signalsAt < at[0])) res.wrong.push(`${rel}: its end is armed AFTER its first start (exit at line ${f.exitArm}, signals at line ${f.signalsAt}, the start at line ${at[0]})`);
      continue;
    }
    // debt: exactly the lacks read
    const want = [...(r.lacks || [])].sort(), got = [...f.lacks].sort();
    if (!got.length) res.wrong.push(`${rel}: it meets the law now — its row moves to meets (the list only falls)`);
    else if (want.join() !== got.join()) res.wrong.push(`${rel}: it lacks ${got.join(', ')}; its row says ${want.join(', ')} (a cured lack leaves the row; a new one is a regression)`);
    else if (want.some((x) => !LACKS.includes(x))) res.wrong.push(`${rel}: a lack the census does not read`);
  }
  const debts = Object.values(rows).filter((r) => r.kind === 'debt').length;
  if (debts > debtCeiling) res.wrong.push(`${debts} debt rows, over the ceiling ${debtCeiling} (the list only falls)`);
  if (debtCeiling > debts) res.wrong.push(`the ceiling ${debtCeiling} stands above the ${debts} debt rows: lower it (the list only falls)`);
  // a test that imports a helper row is that row's, by the import
  // r13177: each test's text as the first read took it, and ONE pass over its import specifiers (a helper by its file's name, under lib/ or not)
  const helpers = Object.keys(rows).filter((rel) => !/^scripts\/test-/.test(rel)), byName = new Map();
  for (const h of helpers) byName.set(path.basename(h), [...(byName.get(path.basename(h)) || []), h]);
  for (const rel of files.filter((x) => /^scripts\/test-/.test(x))) {
    const text = texts.get(rel), met = new Set();
    for (const m of text.matchAll(/(?:from\s+|require\(\s*)['"]\.\/(?:lib\/)?([^'"]+)['"]/g)) for (const h of byName.get(m[1]) || []) met.add(h);
    for (const h of helpers) if (met.has(h)) (res.byImport[h] = res.byImport[h] || []).push(rel);
  }
  return res;
}

console.log('① THE TREE: every module under scripts/ with a start shape is a row, every row holds');
const T = census({ root: REPO, rows: TABLE.rows, debtCeiling: TABLE.debtCeiling });
console.log(`  ${T.files} modules read; rows: ${Object.entries(T.kinds).map(([k, n]) => `${k} ${n}`).join(' · ')}; debt ceiling ${TABLE.debtCeiling}`);
for (const [h, ts] of Object.entries(T.byImport)) console.log(`  by import, ${h} (${TABLE.rows[h].kind}): ${ts.length} test(s)`);
const lackCount = {}; for (const r of Object.values(TABLE.rows)) for (const l of r.lacks || []) lackCount[l] = (lackCount[l] || 0) + 1;
console.log(`  the debt, by what it lacks: ${LACKS.map((l) => `${l} ${lackCount[l] || 0}`).join(' · ')}`);
console.log(`  said by name (主开发 r11666), a scanning file's signals the rule cannot follow (file:lines, its row's kind) — counted as name-pattern-end in a debt row: ${T.unfollowed.length ? T.unfollowed.map((u) => `${u} (${(TABLE.rows[u.split(':')[0]] || {}).kind || 'no row'})`).join(' · ') : 'none'}`);
const judgedUnfollowed = T.unfollowed.filter((u) => ['meets', 'debt'].includes((TABLE.rows[u.split(':')[0]] || {}).kind));
ok(judgedUnfollowed.every((u) => (TABLE.rows[u.split(':')[0]].lacks || []).includes('name-pattern-end')), `every meets or debt row the rule cannot follow is counted: its row lacks name-pattern-end (${judgedUnfollowed.length} of the ${T.unfollowed.length} said)`);
ok(T.unseen.length === 0, `no start shape is UNSEEN (in no row)${T.unseen.length ? ': ' + T.unseen.join('; ') : ''}`);
ok(T.dead.length === 0, `no row is dead${T.dead.length ? ': ' + T.dead.join('; ') : ''}`);
ok(T.wrong.length === 0, `every row holds: the meets rows meet the law, each debt row lacks exactly what it says, each other row says why, the ceiling is the debt's count${T.wrong.length ? ': ' + T.wrong.join('; ') : ''}`);
// slice A5 (主开发 r15090): THE DEBT IS PAID — a new debt row is refused outright, by its name, and so is a ceiling raised to hold one
const owing = (rows, ceiling) => [...Object.entries(rows).filter(([, r]) => r.kind === 'debt').map(([rel]) => `${rel}: a debt row`), ...(ceiling === 0 ? [] : [`the ceiling stands at ${ceiling}, not at nought`])];
const owed = owing(TABLE.rows, TABLE.debtCeiling), owedCtl = owing({ ...TABLE.rows, 'scripts/test-p-new.mjs': { kind: 'debt', lacks: ['no-exit-end'] } }, 1);
ok(owed.length === 0, `the debt is paid: no debt row, the ceiling at nought${owed.length ? ': ' + owed.join('; ') : ''}`);
ok(owedCtl.length === 2 && owedCtl[0] === 'scripts/test-p-new.mjs: a debt row', `RED: one debt row put in with its ceiling raised to 1 is refused by name, whatever it lacks (${owedCtl.join('; ')})`);
ok((T.kinds.meets || 0) >= 2 && (T.byImport['scripts/hub-boot.mjs'] || []).length > 0,`the census is not vacuous: ${T.kinds.meets || 0} meets rows (slice A's two), ${(T.byImport['scripts/hub-boot.mjs'] || []).length} test(s) hub-owned by their import`);

console.log('② CONTROLS — planted modules under this suite\'s own scratch folder, judged by the same census');
const P = scratchDir('agent-end-census');
const AG = ['agentd', 'js'].join('.'), PIDF = ['agentd', 'pid'].join('.'), MGR = ['Device', 'Manager'].join(''), SP = ['sp', 'awn'].join(''), PK = ['pk', 'ill'].join('');
// the planted signal and listing words are built too: test-pid-identity's two text ratchets (a signal by a number; a walk of the
// process table) read every suite's whole text, strings included — a control here is no site of either
const KILL = ['process', 'kill'].join('.'), LIST = ['readdir', "Sync('/proc')"].join('');
const plant = (rel, lines) => { fs.mkdirSync(path.dirname(path.join(P, rel)), { recursive: true }); fs.writeFileSync(path.join(P, rel), lines.join('\n') + '\n'); };
const MEETS = [
  "import { scratchDir, endDaemonsAndWait } from './scratch.mjs';", "import { armSignalEnd } from './lib/keeper-record-ends.mjs';",
  "const tmp = scratchDir('planted');", 'const endAll = () => endDaemonsAndWait(tmp);',
  "process.on('exit', endAll);", 'armSignalEnd(endAll);', `const dm = new ${MGR}({});`, 'const conn = await dm.connect();',
];
const meetsRow = { kind: 'meets', ender: 'endDaemonsAndWait', start: 'const conn = await dm.connect();' };
const run = (files, rows, debtCeiling = Object.values(rows).filter((r) => r.kind === 'debt').length) => {
  fs.rmSync(path.join(P, 'scripts'), { recursive: true, force: true });
  for (const [rel, lines] of Object.entries(files)) plant(rel, lines);
  return census({ root: P, rows, debtCeiling });
};
const clean = (c) => !c.unseen.length && !c.dead.length && !c.wrong.length;
{
  const c = run({ 'scripts/test-p-meets.mjs': MEETS }, { 'scripts/test-p-meets.mjs': meetsRow });
  ok(clean(c), `a planted module that meets the law (stamped root, the birth-record end armed on exit and on the signals before its start) passes${clean(c) ? '' : ': ' + JSON.stringify(c)}`);
}
{
  const c = run({ 'scripts/test-p-meets.mjs': MEETS, 'scripts/test-p-new.mjs': [`const dm = new ${MGR}({});`, 'await dm.connect();'] }, { 'scripts/test-p-meets.mjs': meetsRow });
  ok(c.unseen.length === 1 && /test-p-new\.mjs:1 \(manager\)/.test(c.unseen[0]), `RED: a start with no row is UNSEEN (${c.unseen.join('; ')})`);
}
{
  const c = run({ 'scripts/test-p-meets.mjs': [...MEETS, `execFileSync('${PK}', ['-f', tmp]);`] }, { 'scripts/test-p-meets.mjs': meetsRow });
  ok(c.wrong.some((w) => /lacks name-pattern-end/.test(w)), `RED: a meets row whose end also runs a name pattern (${c.wrong.join('; ')})`);
}
{
  const c = run({ 'scripts/test-p-meets.mjs': [...MEETS, `${KILL}(Number(fs.readFileSync(path.join(tmp, 'state', '${PIDF}'), 'utf8')));`] }, { 'scripts/test-p-meets.mjs': meetsRow });
  ok(c.wrong.some((w) => /lacks number-end/.test(w)), `RED: a meets row whose end kills by a pid file's number (${c.wrong.join('; ')})`);
}
{
  const late = [MEETS[0], MEETS[1], MEETS[2], MEETS[3], MEETS[6], MEETS[7], MEETS[4], MEETS[5]];
  const c = run({ 'scripts/test-p-meets.mjs': late }, { 'scripts/test-p-meets.mjs': meetsRow });
  ok(c.wrong.some((w) => /armed AFTER its first start/.test(w)), `RED: a meets row whose end is armed after its first start (${c.wrong.join('; ')})`);
}
{
  const lacking = [`const dm = new ${MGR}({});`, 'await dm.connect();', "const tmp = scratchDir('planted');"];
  const c = run({ 'scripts/test-p-debt.mjs': lacking }, { 'scripts/test-p-debt.mjs': { kind: 'debt', lacks: ['no-stamp', 'no-birth-end', 'no-exit-end', 'signals-incomplete'] } });
  ok(c.wrong.some((w) => /its row says .*no-stamp/.test(w) && !/it lacks [^;]*no-stamp/.test(w)), `RED: a debt row that still names a lack the module no longer has (its stamp came) — the lack leaves the row (${c.wrong.join('; ')})`);
  const cured = run({ 'scripts/test-p-debt.mjs': MEETS }, { 'scripts/test-p-debt.mjs': { kind: 'debt', lacks: ['no-stamp'] } });
  ok(cured.wrong.some((w) => /meets the law now/.test(w)), `RED: a debt row whose module meets the law now — it moves to meets (${cured.wrong.join('; ')})`);
}
{
  const c = run({ 'scripts/test-p-text.mjs': [`const text = fs.readFileSync(path.join(REPO, 'src/agentd/${AG}'), 'utf8');`] }, { 'scripts/test-p-text.mjs': { kind: 'not-a-start', why: 'reads the agent\'s text only' } });
  ok(c.dead.some((d) => /test-p-text\.mjs: no start shape is left/.test(d)) && !c.unseen.length, `RED: a row for a module with no start shape is dead — a text read of the agent's file is no start (${c.dead.join('; ')})`);
  const s = run({ 'scripts/test-p-standin.mjs': [`const d = ${SP}('sh', [path.join(dir, 'fake-daemon.sh')]);`] }, {});
  ok(clean(s), `a stand-in daemon (a shell script of its own) is no start shape: nothing to row${clean(s) ? '' : ': ' + JSON.stringify(s)}`);
}
{
  // the three readings of r11654's gate-eve correction: scratchHome stamps; a loop over the three names arms them; a scan of the
  // process table with a kill is a name pattern
  const homeLoop = [MEETS[0].replace('scratchDir', 'scratchHome'), MEETS[1].replace("import { armSignalEnd } from './lib/keeper-record-ends.mjs';", ''), "const tmp = scratchHome('planted');", MEETS[3], MEETS[4],
    "for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { endAll(); process.exit(1); });", MEETS[6], MEETS[7]];
  const c1 = run({ 'scripts/test-p-meets.mjs': homeLoop }, { 'scripts/test-p-meets.mjs': meetsRow });
  ok(clean(c1), `a module whose root is a stamped scratchHome and whose signals are armed by a loop over the three names meets the law${clean(c1) ? '' : ': ' + JSON.stringify(c1)}`);
  const two = homeLoop.map((l) => l.replace("['SIGTERM', 'SIGINT', 'SIGHUP']", "['SIGTERM', 'SIGINT']"));
  const c2 = run({ 'scripts/test-p-meets.mjs': two }, { 'scripts/test-p-meets.mjs': meetsRow });
  ok(c2.wrong.some((w) => /lacks signals-incomplete/.test(w)), `RED: a loop over two of the three names (no SIGHUP) leaves the signals incomplete (${c2.wrong.join('; ')})`);
  const scan = [...MEETS, `for (const d of fs.${LIST}) { if (homeOf(d) === tmp) ${KILL}(Number(d), 'SIGKILL'); }`];
  const c3 = run({ 'scripts/test-p-meets.mjs': scan }, { 'scripts/test-p-meets.mjs': meetsRow });
  ok(c3.wrong.some((w) => /lacks name-pattern-end/.test(w)), `RED: a scan of the process table that kills what it matches is a name pattern (${c3.wrong.join('; ')})`);
  // cut one (主开发 r11666): every shape the narrower rule reads as clean, with its planted control BOTH ways; what it cannot follow
  // is counted and said by name
  const meetsWith = (extra) => run({ 'scripts/test-p-meets.mjs': [...MEETS, ...extra] }, { 'scripts/test-p-meets.mjs': meetsRow });
  const counted = (c) => c.wrong.some((w) => /lacks name-pattern-end/.test(w)) && c.unfollowed.some((u) => u.startsWith('scripts/test-p-meets.mjs:'));
  const ENV_OF = (v) => '`/proc/${' + v + '}/' + 'environ`';
  // (a) a signal-0 probe of what a listing returned is no signal; the same call with a real signal is counted
  const probe = (sig) => [`const clientsOf = (s) => fs.${LIST}.filter((n) => cmdOf(n).includes(s));`, `ok(clientsOf(sock).every((p) => { try { ${KILL}(p, ${sig}); return false; } catch { return true; } }), 'gone');`];
  const c5 = meetsWith(probe('0')), c5r = meetsWith(probe("'SIGKILL'"));
  ok(clean(c5) && c5.unfollowed.length === 0, `a process-table listing that only observes, with a signal-0 probe of what it found, is no end${clean(c5) ? '' : ': ' + JSON.stringify(c5)}`);
  ok(counted(c5r), `RED: the same probe with a real signal is a name-pattern end, said by name (${c5r.wrong.join('; ')} | ${c5r.unfollowed.join('; ')})`);
  // (b) a kill of what a NAME bound to the listing returns: counted (the picture-path-nagle shape at the base)
  const c4 = meetsWith([`const homePids = (h) => fs.${LIST}.filter((d) => homeOf(d) === h).map(Number);`, `for (const p of homePids(tmp)) { try { ${KILL}(p, 'SIGKILL'); } catch { } }`]);
  ok(counted(c4), `RED: a kill of what a name bound to a process-table listing returns is a name-pattern end, said by name (${c4.wrong.join('; ')})`);
  // (c) ONE number's own environment read, then that number signalled: clean; another number, or the kill BEFORE the read: counted
  const check = (order, victim) => { const read = `const env = fs.readFileSync(${ENV_OF('pid')}, 'latin1');`, kill = `if (env.includes(tmp)) ${KILL}(${victim}, 'SIGKILL');`; return ['const pid = rec.pid, other = rec.ppid;', ...(order === 'read-first' ? [read, kill] : [kill, read])]; };
  const c6 = meetsWith(check('read-first', 'pid')), c6r = meetsWith(check('read-first', 'other')), c6b = meetsWith(check('kill-first', 'pid'));
  ok(!c6.wrong.some((w) => /lacks [^;]*name-pattern-end/.test(w)) && c6.wrong.some((w) => /lacks [^;]*number-end/.test(w)) && c6.unfollowed.length === 0, `one number whose own environment is read on an earlier line, then that number signalled, is a one-number identity check: no name pattern — and its kill of a number is still a NUMBER end (r11859 (b): whatever the number's source) (${c6.wrong.join('; ')})`);
  ok(counted(c6r), `RED: the check read of one number and ANOTHER number signalled is counted (${c6r.wrong.join('; ')})`);
  ok(counted(c6b), `RED: the number signalled BEFORE its environment is read is counted (${c6b.wrong.join('; ')})`);
  // (d) a handle's own kill method in a scanning file signals no number: clean; the same handle's pid signalled by number: counted
  const held = (end) => [`const child = ${SP}('sleep', ['9']);`, `const n = fs.${LIST}.length;`, `try { ${end}; } catch { }`];
  const c7 = meetsWith(held("child.kill('SIGKILL')")), c7r = meetsWith(held(`${KILL}(-child.pid, 'SIGKILL')`));
  ok(clean(c7) && c7.unfollowed.length === 0, `a scanning file that ends its own child through the handle's kill method signals no number: no name pattern${clean(c7) ? '' : ': ' + JSON.stringify(c7)}`);
  ok(counted(c7r), `RED: the same child's pid signalled by number in a scanning file is counted — a name is no proof of a handle (${c7r.wrong.join('; ')})`);
  // (e) a signal whose arguments the line does not close cannot be followed: counted, never passed
  const c8 = meetsWith([`const n = fs.${LIST}.length;`, `${KILL}(`, "  pid, 'SIGKILL');"]);
  ok(counted(c8), `RED: a signal whose call runs past its line in a scanning file is counted, never passed by silence (${c8.wrong.join('; ')})`);
}
{
  // census piece two (主开发 r11858 / r11859): THE NAME RULE is a CALL, THE NUMBER RULE every kill call aimed at a number, THE READER carries
  // a template string and a block comment across lines — each with its control BOTH ways (the planted words built from pieces)
  const meetsWith = (extra) => run({ 'scripts/test-p-meets.mjs': [...MEETS, ...extra] }, { 'scripts/test-p-meets.mjs': meetsRow });
  const has = (c, lack) => c.wrong.some((w) => new RegExp(`lacks [^;]*\\b${lack}\\b`).test(w));
  const EXS = ['ex', 'ecSync'].join(''), EXF = ['ex', 'ecFileSync'].join(''), SPS = SP + 'Sync', KW_ = ['ki', 'll'].join('');
  // (a) the name rule: a shell text handed to an exec, a call that spans lines, a name bound to the program's word — each a CALL; a module
  //     that only SAYS the word (a comment, a string no call is handed, an assertion's regex and message) is none
  const nShell = meetsWith([EXS + '(`' + PK + ' -f ${tmp}`);']);
  const nMulti = meetsWith([SPS + '(', "  '" + PK + "',", "  ['-f', tmp],", ');']);
  const nBound = meetsWith(["const PROG = '" + PK + "';", EXF + "(PROG, ['-f', tmp]);"]);
  const nSay = meetsWith(['// no ' + PK + ' here, ever', "const note = 'the installer holds no " + PK + "';", 'ok(!/' + PK + "/.test(note), 'no " + PK + " is left');"]);
  ok(has(nShell, 'name-pattern-end') && has(nMulti, 'name-pattern-end') && has(nBound, 'name-pattern-end'), `RED: a kill-by-name handed to a shell, a call that spans lines and a name bound to the program's word are each a name end (${[nShell, nMulti, nBound].map((c) => c.wrong.join('; ')).join(' | ')})`);
  ok(clean(nSay), `a module that only SAYS the word — a comment, a string no call is handed, an assertion's regex and message — is no name end${clean(nSay) ? '' : ': ' + JSON.stringify(nSay)}`);
  // (b) the number rule: a held handle's pid signalled by number, an exec of the kill program — each a NUMBER end; the handle's own kill,
  //     the identity helper, a probe (signal 0) and a pid file NAMED in a read are none
  const bHandle = meetsWith(['const child = ' + SP + "('sleep', ['9']);", KILL + "(child.pid, 'SIGTERM');"]);
  const bTool = meetsWith([EXF + "('" + KW_ + "', ['-9', String(rec.pid)]);"]);
  const bClean = meetsWith(['const child = ' + SP + "('sleep', ['9']);", "child.kill('SIGTERM');", "endId(rec, 'SIGKILL');", KILL + '(child.pid, 0);', "const n = Number(fs.readFileSync(path.join(tmp, 'state', '" + PIDF + "'), 'utf8'));"]);
  ok(has(bHandle, 'number-end') && has(bTool, 'number-end'), `RED: a held handle's pid signalled by number, and an exec of the kill program, are each a number end — whatever the number's source (${bHandle.wrong.join('; ')} | ${bTool.wrong.join('; ')})`);
  ok(clean(bClean), `the handle's own kill, the identity helper, a probe (signal 0) and a pid file named in a read are no number end${clean(bClean) ? '' : ': ' + JSON.stringify(bClean)}`);
  // (c) the reader: a kill and a kill-by-name INSIDE a template string that spans lines (a fake program's source written to a file) and inside
  //     a block comment are text; the same kill right after the template closes is code
  const TPL = "fs.writeFileSync(path.join(tmp, 'fake.js'), `#!/usr/bin/env node";
  const rTpl = meetsWith([TPL, KILL + "(Number(process.argv[2]), 'SIGKILL');", PK + ' -f x', '`);', '/*', '  ' + KILL + "(rec.pid, 'SIGKILL');", '  ' + EXF + "('" + PK + "', []);", '*/']);
  const rAfter = meetsWith([TPL, '`);', KILL + "(Number(process.argv[2]), 'SIGKILL');"]);
  ok(clean(rTpl), `a kill and a kill-by-name inside a template string that spans lines, and inside a block comment, are text, no end${clean(rTpl) ? '' : ': ' + JSON.stringify(rTpl)}`);
  ok(has(rAfter, 'number-end'), `RED: the same kill right after the template closes is code — a number end (${rAfter.wrong.join('; ')})`);
  // (d) AN ARM IS CODE (slice A3): a stand-in program's source, on one line, that listens for a signal by name AFTER the start — the module's
  //     own loop is the arm and it stands before the start; RED: a module whose only arms are the ones in such a source has none of its own
  const SRC = "const src = `process.on('exit', () => {}); process.on('SIGTERM', () => {}); process.on('SIGINT', () => {}); process.on('SIGHUP', () => {});`;";
  const looped = MEETS.map((l) => (l === 'armSignalEnd(endAll);' ? "for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { endAll(); process.exit(1); });" : l));
  const aOwn = run({ 'scripts/test-p-meets.mjs': [...looped, SRC] }, { 'scripts/test-p-meets.mjs': meetsRow });
  const aText = run({ 'scripts/test-p-meets.mjs': [SRC, ...looped.filter((l) => !/process\.on\(/.test(l))] }, { 'scripts/test-p-meets.mjs': meetsRow });
  ok(clean(aOwn), `a listener inside a stand-in program's source, after the start, is that program's: the module's own arms stand before its start${clean(aOwn) ? '' : ': ' + JSON.stringify(aOwn)}`);
  ok(has(aText, 'no-exit-end') && has(aText, 'signals-incomplete'), `RED: a module whose only listeners stand inside such a source has armed nothing (${aText.wrong.join('; ')})`);
}
{
  const c = run({ 'scripts/test-p-why.mjs': [`const dm = new ${MGR}({ transport: { kind: 'stream' } });`] }, { 'scripts/test-p-why.mjs': { kind: 'not-a-start', why: '' } });
  ok(c.wrong.some((w) => /a not-a-start row with no why/.test(w)), `RED: a not-a-start row that says no why (${c.wrong.join('; ')})`);
}
{
  const files = { 'scripts/p-harness.mjs': [`export const boot = (root) => ${SP}(process.execPath, [path.join(root, 'current', '${AG}')]);`], 'scripts/test-p-uses.mjs': ["import { boot } from './p-harness.mjs';"] };
  const c = run(files, { 'scripts/p-harness.mjs': { kind: 'debt', lacks: ['no-stamp', 'no-birth-end', 'no-exit-end', 'signals-incomplete'] } });
  ok(clean(c) && (c.byImport['scripts/p-harness.mjs'] || []).join() === 'scripts/test-p-uses.mjs', `a helper with a start shape is a row, and the test that imports it is that row's by the import (${JSON.stringify(c.byImport)})`);
  const u = run(files, {});
  ok(u.unseen.some((x) => /p-harness\.mjs:1 \(spawn\)/.test(x)), `RED: a helper's start in no row is UNSEEN (${u.unseen.join('; ')})`);
  // r11651: a test that is a row by its import AND starts an agent of its own through the helper's value (its program a destructured
  // name, bound by no path join or string here) — seen by the agent root its options hand
  const RK = ['VIBESPACE', 'AGENTD', 'ROOT'].join('_');
  const sinks = { ...files, 'scripts/test-p-sinks.mjs': ["import { bundle } from './p-harness.mjs';", `const d = ${SP}(process.execPath, [bundle], { detached: true, env: { ${RK}: root } });`] };
  const hRow = { 'scripts/p-harness.mjs': { kind: 'debt', lacks: ['no-stamp', 'no-birth-end', 'no-exit-end', 'signals-incomplete'] } };
  const s1 = run(sinks, hRow);
  ok(s1.unseen.some((x) => /test-p-sinks\.mjs:2 \(root\)/.test(x)), `RED (r11651): a test that is a helper's by its import but starts an agent of its own through the helper's value is UNSEEN by the root it hands — never passed as the helper's (${s1.unseen.join('; ')})`);
  const s2 = run(sinks, { ...hRow, 'scripts/test-p-sinks.mjs': { kind: 'debt', lacks: ['no-stamp', 'no-birth-end', 'no-exit-end', 'signals-incomplete'] } });
  ok(clean(s2), `…and with a row of its own beside the helper's it is judged by it${clean(s2) ? '' : ': ' + JSON.stringify(s2)}`);
}
{
  const rows = { 'scripts/test-p-meets.mjs': meetsRow, 'scripts/test-p-gone.mjs': { kind: 'debt', lacks: ['no-stamp'] } };
  const c = run({ 'scripts/test-p-meets.mjs': MEETS }, rows, 1);
  ok(c.dead.some((d) => /test-p-gone\.mjs: no such module/.test(d)), `RED: a row for a module that is gone (${c.dead.join('; ')})`);
  const lacking = [`const dm = new ${MGR}({});`, 'await dm.connect();'];
  const over = run({ 'scripts/test-p-a.mjs': lacking, 'scripts/test-p-b.mjs': lacking }, { 'scripts/test-p-a.mjs': { kind: 'debt', lacks: ['no-stamp', 'no-birth-end', 'no-exit-end', 'signals-incomplete'] }, 'scripts/test-p-b.mjs': { kind: 'debt', lacks: ['no-stamp', 'no-birth-end', 'no-exit-end', 'signals-incomplete'] } }, 1);
  ok(over.wrong.some((w) => /over the ceiling/.test(w)), `RED: a debt row added over the ceiling (the list only falls) (${over.wrong.join('; ')})`);
  const above = run({ 'scripts/test-p-a.mjs': lacking }, { 'scripts/test-p-a.mjs': { kind: 'debt', lacks: ['no-stamp', 'no-birth-end', 'no-exit-end', 'signals-incomplete'] } }, 3);
  ok(above.wrong.some((w) => /lower it/.test(w)), `RED: a ceiling left above the debt's count (${above.wrong.join('; ')})`);
}
{
  const hub = ['export function endHub() {', '  const rest = endRooted(root, {});', '}'];
  const c = run({ 'scripts/p-hub.mjs': hub }, { 'scripts/p-hub.mjs': { kind: 'hub-owned', witness: '  const rest = endRooted(root, {});', why: 'its hub starts the agent and its rooted end ends it' } });
  ok(clean(c), `a hub-owned row whose witness line stands in its file passes${clean(c) ? '' : ': ' + JSON.stringify(c)}`);
  const w = run({ 'scripts/p-hub.mjs': hub }, { 'scripts/p-hub.mjs': { kind: 'hub-owned', witness: '  endRooted(root);', why: 'x' } });
  ok(w.wrong.some((x) => /witness line is not in it/.test(x)), `RED: a hub-owned row whose witness line is not in its file (${w.wrong.join('; ')})`);
}
{
  // B-a2fc slice A4 (主开发 r15069): A PART ENDED BY ITS BOOT — the tree's own boot and its one part that starts an agent, their texts
  // planted whole with their two rows. Each cut is ONE anchored edit of one of the two texts, and a boot whose end does not hold is
  // red on the BOOT and on the PART: the census follows the part's end through its import
  const BOOT = 'scripts/xpra-window-boot.mjs', PART = 'scripts/test-desktop-xpra-window-open.mjs', row = { [BOOT]: TABLE.rows[BOOT] || {}, [PART]: TABLE.rows[PART] || {} };
  const bootText = fs.readFileSync(path.join(REPO, BOOT), 'utf8'), partText = fs.readFileSync(path.join(REPO, PART), 'utf8');
  const judged = ({ boot = bootText, part = partText } = {}, rows = row) => run({ [BOOT]: boot.split('\n'), [PART]: part.split('\n') }, rows);
  const said = (c) => c.wrong.map((w) => w.replace(/^scripts\//, '').slice(0, 220)).join('; ');
  const redOn = (c, rel, rx) => c.wrong.some((w) => w.startsWith(`${rel}: `) && rx.test(w));
  const c0 = judged();
  ok(row[BOOT].kind === 'boot' && row[PART].kind === 'by-boot' && clean(c0), `the tree's boot and its part, planted whole, hold: the boot's end is armed before its first start and walks the list the part hands its agent's root to${clean(c0) ? '' : ': ' + said(c0) + c0.dead.join('; ')}`);
  const EXIT = "  process.on('exit', cleanup);\n", END = `    ${row[BOOT].end}\n`, GRACED = '    endIdsGraced(held);   // r7311';
  const bootCuts = {   // the cut's name → [the boot's text after it, what both rows say]
    'its exit arm cut': [anchored(bootText, EXIT, '', 'the exit arm'), /it lacks [^;]*no-exit-end/],
    'one of its three signals dropped': [anchored(bootText, "['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig", "['SIGINT', 'SIGTERM']) process.on(sig", 'the signal loop'), /it lacks [^;]*signals-incomplete/],
    'its end line cut': [anchored(bootText, END, '', 'the end line'), /it lacks [^;]*no-birth-end/],
    'a kill by a recorded number put back': [anchored(bootText, GRACED, `    for (const p of recordedPids()) { try { ${KILL}(p, 'SIGKILL'); } catch {} }\n${GRACED}`, 'a kill by number'), /it lacks [^;]*number-end/],
    'a sweep of the process table put back': [anchored(bootText, GRACED, `    for (const d of fs.${LIST}) { try { if (cmdOf(d).includes(wt)) ${KILL}(Number(d), 'SIGKILL'); } catch {} }\n${GRACED}`, 'a sweep'), /it lacks [^;]*name-pattern-end/],
    'its exit armed after its first start': [anchored(anchored(bootText, EXIT, '', 'the exit arm'), '\n  bootServer();\n', `\n  bootServer();\n${EXIT}`, 'the exit arm, late'), /its end is armed AFTER its first start/],
    'its end line outside the function its arms call': [anchored(anchored(bootText, END, '', 'the end line'), '  const cleanup = () => {\n', `${END}  const cleanup = () => {\n`, 'the end line, elsewhere'), /its end line does not stand in the ONE function/],
  };
  for (const [name, [boot, rx]] of Object.entries(bootCuts)) {
    const c = judged({ boot });
    ok(redOn(c, BOOT, rx) && redOn(c, PART, new RegExp(`its boot .* does not end it: .*${rx.source}`)), `RED: the boot with ${name} — red on the boot and, through its import, on the part (${said(c)})`);
  }
  const HAND = `    ${row[PART].hands}\n`, START = row[PART].start;
  const partCuts = {
    'its import from another module': [anchored(partText, "from './xpra-window-boot.mjs';", "from './another-boot.mjs';", 'the import'), /it does not import bootXpraWindow from/],
    'its call of the boot gone': [anchored(partText, 'await bootXpraWindow(', 'await another(', 'the call'), /it never calls bootXpraWindow/],
    'its agent\'s root never handed to the boot': [anchored(partText, HAND, '', 'the hand'), /its hand line stands 0 times/],
    'the root handed after the start': [anchored(anchored(partText, HAND, '', 'the hand'), START, `${START}\n${HAND}`, 'the hand, late'), /it starts its agent before the boot holds its root/],
    'a kill of its own by a number': [anchored(partText, START, `${START}\n${KILL}(dev.pid, 'SIGKILL');`, 'a kill by number'), /of its own it lacks [^;]*number-end/],
  };
  for (const [name, [part, rx]] of Object.entries(partCuts)) {
    const c = judged({ part });
    ok(redOn(c, PART, rx) && !redOn(c, BOOT, /./), `RED: the part with ${name} — red on the part alone (${said(c)})`);
  }
  const noBoot = judged({}, { [PART]: row[PART] }), noPart = run({ [BOOT]: bootText.split('\n') }, { [BOOT]: row[BOOT] });
  ok(redOn(noBoot, PART, /that is no boot row/), `RED: a by-boot row whose boot has no row (${said(noBoot)})`);
  ok(noPart.dead.some((d) => d.startsWith(`${BOOT}: `) && /no part's row names/.test(d)), `RED: a boot row no part's row names is dead (${noPart.dead.join('; ')})`);
}
{
  // 主开发 r13177 (lane bl-ci, a speed unit): THE PREFILTER HOLDS EVERY START KIND — the census reads no module that holds none of
  // START_WORDS; each kind no control above plants, in a module that holds ONLY its own word, is read and UNSEEN with no row; and
  // its RED: a census whose list lacks the stdio flag does not read that module, so its start goes unseen by nobody
  const INST = ['install', 'Agentd'].join('');
  const kinds = {   // the module's name → [its lines, the kind its start is read as]
    stdio: [["const who = 'agentd';", `const args = ['${STDIO}'];`], 'stdio'],
    dial: [[`const d = ${SP}(process.execPath, ['x.js', ${DIAL}]);`], 'spawn'],
    install: [[`await ${INST}(root);`], 'install'],
  };
  for (const [name, [lines, kind]] of Object.entries(kinds)) {
    const words = START_WORDS.filter((w) => lines.join('\n').includes(w));
    const c = run({ [`scripts/test-p-${name}.mjs`]: lines }, {});
    ok(words.length === 1 && c.unseen.some((x) => x.startsWith(`scripts/test-p-${name}.mjs:`) && x.includes(`(${kind})`)),
      `a ${name} start (read as ${kind}), its module holding one start word only (${words.join(', ')}), is read and UNSEEN with no row (${c.unseen.join('; ')})`);
  }
  fs.rmSync(path.join(P, 'scripts'), { recursive: true, force: true }); plant('scripts/test-p-stdio.mjs', kinds.stdio[0]);
  const blind = census({ root: P, rows: {}, debtCeiling: 0, startWords: START_WORDS.filter((w) => w !== STDIO) });
  ok(!blind.unseen.length, `RED: a census whose start words lack the stdio flag does not read that module — its start is seen by nobody (${blind.unseen.length} unseen)`);
  ok(START_WORDS.length === 8 && START_WORDS.every((w) => typeof w === 'string' && w.length > 6), `the start words, one a kind's piece each: ${START_WORDS.length}`);
}
report();
