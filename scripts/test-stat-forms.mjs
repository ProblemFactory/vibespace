#!/usr/bin/env node
// test-stat-forms — 主开发 r6759 (lane bl-scratch): EACH FORM OF stat IS ASKED ON ITS OWN AND ONLY DIGITS ARE TAKEN; A FORM's FAILURE IS NEVER
// READ AS THE MACHINE's. The shell lines of seven sites asked `stat -c FMT f || stat -f FMT2 f`; on GNU `-f` is the FILE SYSTEM's form and
// FMT2 a file name, so a `-c` that failed (a stat without it: a minimal busybox) printed the file system's text where a number was read.
// THE ONE THAT TOLD A PERSON A WRONG THING: src/hosts.js's transcript probe — its failing second form ended the probe non-zero, `_ssh`
// rejects any non-zero end, and the catch read that as «host unreachable» (a minute's down memo, the stale transcript served); «nothing
// found» ended the same way. FAST: in-process + sh under a stand-in `stat` on a sandbox PATH — NOC (no -c: the machine's own -f) and BSD
// (-f takes a format, answered from the machine's own -c). Each RED is the line as taken (an anchored copy); a RED whose premise is this
// runner's GNU -f text is MEASURED first, else a named SKIP. Run: node scripts/test-stat-forms.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const MC = mutantCopies('stat-forms', REPO), ROOT = scratch('stat-forms');
const real = (c) => cp.spawnSync('sh', ['-c', `command -v ${c}`], { encoding: 'utf8' }).stdout.trim();
const RSTAT = real('stat'), src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const stub = (dir, name, body) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name), `#!/bin/sh\n${body}\n`); fs.chmodSync(path.join(dir, name), 0o755); };
const NOC = path.join(ROOT, 'bin-noc'), BSD = path.join(ROOT, 'bin-bsd');
stub(NOC, 'stat', `case " $* " in *" -c "*) echo 'stat: unrecognized option: c' >&2; exit 1 ;; esac; exec ${RSTAT} "$@"`);
stub(BSD, 'stat', `case " $* " in *" -c "*) echo 'stat: illegal option -- c' >&2; exit 1 ;; esac; if [ "$1" = -f ]; then fmt=$2; shift 2; [ "$1" = -- ] && shift; g=$(printf '%s' "$fmt" | sed -e 's/%Sm/%y/g' -e 's/%z/%s/g' -e 's/%m/%Y/g'); exec ${RSTAT} -c "$g" -- "$@"; fi; exec ${RSTAT} "$@"`);
const HOME = path.join(ROOT, 'home'); fs.mkdirSync(HOME, { recursive: true });
const run = (script, bin) => { const r = cp.spawnSync('sh', ['-c', script], { encoding: 'utf8', env: { ...process.env, PATH: bin ? `${bin}:${process.env.PATH}` : process.env.PATH, HOME } }); return { code: r.status, out: r.stdout || '' }; };
const BYTES = 'a made-up transcript line\n'.repeat(3);
const file = (rel, text = BYTES) => { const p = path.join(HOME, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); return p; };
const mtimeOf = (p) => String(Math.floor(fs.statSync(p).mtimeMs / 1000));
// THE PREMISE of every RED: this runner's own `stat -f FMT -- f` answers the FILE SYSTEM's text (a GNU stat), not a number
const PF = file('premise.txt'), fsForm = (cp.spawnSync(RSTAT, ['-f', '%m', '--', PF], { encoding: 'utf8' }).stdout || '').trim(), PREMISE = fsForm !== '' && !/^\d+$/.test(fsForm);
if (!PREMISE) console.log(`  ⚠ SKIP every RED that needs a GNU -f: this runner's stat -f answers «${fsForm.slice(0, 40)}» (no file system's text to mix)`);
const evalTpl = (tpl, names = [], vals = []) => new Function(...names, `return ${tpl};`)(...vals);   // a template's runtime string (its \\n made real)
const lines = (s) => s.split('\n').filter(Boolean);

try {
  // ① src/hosts.js _fetchRemoteByFindOnce: the transcript probe (judged as `_ssh` judges: any non-zero end is a rejection)
  console.log('① the transcript probe (src/hosts.js _fetchRemoteByFindOnce): a form\'s failure, and «nothing found», end 0 — never «host unreachable»');
  {
    const H = src('src/hosts.js'), probeOf = (t) => new Function('root', 'findExpr', 'later', `${/const pick = later [^\n]*\n *const probe = `[^`]*`;/.exec(t)[0]}\nreturn probe;`);   // the text as the product builds it: the first file alone, or (`later`) every name of a conversation of several files
    const TAKEN = anchored(H, /const probe = `f=\$\(find \$\{root\} \$\{findExpr\}[^`]*`;/, "const probe = `f=$(find ${root} ${findExpr} 2>/dev/null | sort | head -1); [ -n \"$f\" ] && { stat -c '%s %Y' \"$f\" 2>/dev/null || stat -f '%z %m' \"$f\"; } && echo \"$f\"`;", 'the probe as taken');   // stale-pins: kept — the RED restores the taken probe
    const p = file('projects/x/abc.jsonl'), at = (t, name, bin, later = null) => run(probeOf(t)('"$HOME"/projects', `-name '${name}'`, later), bin);
    const n = at(H, 'abc.jsonl', NOC), b = at(H, 'abc.jsonl', BSD), g = at(H, 'abc.jsonl', null), none = at(H, 'none.jsonl', NOC);
    ok(n.code === 0 && lines(n.out)[0] === `${BYTES.length} 0` && lines(n.out)[1] === p, `a stat without -c: the probe ends 0 with «${lines(n.out)[0]}» (the size by wc, the time unknown) and the path`, n);
    ok(b.code === 0 && lines(b.out)[0] === `${BYTES.length} ${mtimeOf(p)}` && g.code === 0 && lines(g.out)[0] === `${BYTES.length} ${mtimeOf(p)}`, `a BSD stat (-f with a format) and this machine's own: «size mtime» read from the form that answers`, { b, g });
    ok(none.code === 0 && none.out === '', 'NOTHING FOUND ends 0 with no answer (the road\'s «gone remotely»), never a rejection', none);
    // B-437e unit 1 B3: a conversation of several files — the first one's facts as ever, then every name of it, one a line, in every stat form
    const several = [file('projects/y/rollout-1-abcd.jsonl'), file('projects/y/rollout-2-abcd_ef01.jsonl', 'another\n')], every = [NOC, BSD, null].map((bin) => at(H, 'rollout-*abcd*.jsonl', bin, 'abcd_')), first = at(H, 'rollout-*abcd*.jsonl', null);
    const want = (time) => [`${BYTES.length} ${time}`, several[0]].join(), facts = (r) => lines(r.out).filter((l) => l[0] !== '+').slice(0, 2).join(), names = (r) => lines(r.out).filter((l) => l[0] === '+').map((l) => l.slice(1)).join();
    ok(every.every((r) => r.code === 0 && names(r) === several.join()) && facts(every[0]) === want(0) && [every[1], every[2]].every((r) => facts(r) === want(mtimeOf(several[0]))) && names(first) === '' && facts(first) === facts(every[2]), 'several files of one conversation: the first one\'s size, time and path as every form gives them, then both names; a conversation of one file is asked for the first name alone', { every, first });
    const only = at(H, 'rollout-2-*.jsonl', NOC, 'abcd_'), nothing = at(H, 'none.jsonl', BSD, 'abcd_');
    ok(only.code === 0 && names(only) === several[1] && facts(only) === '' && nothing.code === 0 && nothing.out === '', 'its first file gone from there: the other name alone, no facts; nothing found: no word, and no failure', { only, nothing });
    const tn = at(TAKEN, 'none.jsonl', NOC);
    ok(tn.code !== 0, `RED (the probe as taken): «nothing found» ended ${tn.code} — _ssh rejects it and the catch says «host unreachable»`, tn);
    if (PREMISE) { const tc = at(TAKEN, 'abc.jsonl', NOC); ok(tc.code !== 0, `RED (the probe as taken): a stat without -c ended ${tc.code} — read as «host unreachable» for a machine that answered`, tc); }
  }
  // ② src/hosts.js accountsStatus: the credential files' times (CMT / XMT, read by /CMT:(\d+)/)
  console.log('② the credential files\' times (src/hosts.js accountsStatus): digits or nothing, never the file system\'s text');
  {
    const H = src('src/hosts.js'), part = (t, re) => evalTpl(re.exec(t)[1]);
    const c = file('.claude/.credentials.json', '{}'), x = file('.codex/auth.json', '{}');
    const liveScript = (t) => part(t, /\+ (`vsmt\(\)\{[^`]*`)/) + part(t, /\+ (`M=\$\(vsmt[^`]*`)/) + part(t, /\+ (`MX=\$\(vsmt[^`]*`)/);
    const n = run(liveScript(H), NOC), b = run(liveScript(H), BSD);
    ok(n.code === 0 && n.out === 'CMT:\nXMT:\n', 'a stat without -c: «CMT:» and «XMT:» with no number (the time unknown), two lines', n);
    ok(new RegExp(`^CMT:${mtimeOf(c)}\\nXMT:${mtimeOf(x)}\\n$`).test(b.out), 'a BSD stat: both times read from its -f form', b);
    if (PREMISE) {
      const T = anchored(H, /      \/\/ 主开发 r6759 \(the stat forms\)[^\n]*\n[^\n]*\n      \+ `vsmt\(\)\{[^\n]*\n      \+ `M=\$\(vsmt[^\n]*\n      \+ `MX=\$\(vsmt[^\n]*\n/, "      + `M=$(stat -c %Y \"$HOME/.claude/.credentials.json\" 2>/dev/null || stat -f %m \"$HOME/.claude/.credentials.json\" 2>/dev/null); echo \"CMT:$M\"; `\n      + `MX=$(stat -c %Y \"$HOME/.codex/auth.json\" 2>/dev/null || stat -f %m \"$HOME/.codex/auth.json\" 2>/dev/null); echo \"XMT:$MX\"; `\n", 'the two lines as taken');   // stale-pins: kept
      const t = run(part(T, /\+ (`M=\$\(stat[^`]*`)/) + part(T, /\+ (`MX=\$\(stat[^`]*`)/), NOC);
      ok(lines(t.out).length > 2, `RED (the lines as taken): a stat without -c answered ${lines(t.out).length} lines — the file system's text where a time was read`, t);
    }
    // row B-a69b: no time read is not «no file» — whose login is there is said «not known» then, and «no sign-in was found» only where the script said that no file stands
    fs.rmSync(x); const gone = run(liveScript(H), NOC), readX = (o) => new Function('xmt', 'out', `return ${/codexAuthMtime: (.+?),  \/\/ seconds/.exec(H)[1]};`)(/XMT:(\d+)/.exec(o), o);
    ok(gone.out.endsWith('XMT:\nXNONE\n') && !n.out.includes('XNONE') && !b.out.includes('XNONE') && readX(gone.out) === null && readX(n.out) === undefined && readX(b.out) === Number(mtimeOf(c) && /XMT:(\d+)/.exec(b.out)[1]), 'the ChatGPT sign-in file: gone from there is said by itself (null), its time not read is «not known» (nothing), else its time', { gone, n, b });
  }
  // ③ src/hosts.js fetchWorkflowState: mt()
  console.log('③ a workflow\'s file times (src/hosts.js fetchWorkflowState mt): digits or nothing');
  {
    const H = src('src/hosts.js'), mt = (t) => evalTpl(/\+ (`mt\(\)\{[^`]*`)/.exec(t)[1]), p = file('wf/journal.jsonl');
    const n = run(`${mt(H)} mt "${p}"`, NOC), b = run(`${mt(H)} mt "${p}"`, BSD);
    ok(n.out === '' && n.code !== 0 && b.out.trim() === mtimeOf(p), `a stat without -c: no answer; a BSD stat: ${b.out.trim()}`, { n, b });
    if (PREMISE) { const T = anchored(H, /      \+ `mt\(\)\{ vs_v[^\n]*\n/, "      + `mt(){ stat -c %Y \"$1\" 2>/dev/null || stat -f %m \"$1\" 2>/dev/null; }; `\n", 'mt as taken'); const t = run(`${mt(T)} mt "${p}"`, NOC); ok(/[^0-9\s]/.test(t.out), `RED (mt as taken): the file system's text for a time («${t.out.trim().split('\n')[0].slice(0, 40)}»)`, t); }   // stale-pins: kept
  }
  // ④ src/ctx-sync.js syncGroupCtxOverDevice (A DEVICE INPUT): the remote inventory's time column
  console.log('④ the context folder\'s inventory (src/ctx-sync.js, a device input): one line a file, its time digits or 0');
  {
    const CS = 'src/ctx-sync.js', remoteDir = path.join(ROOT, 'ctx-remote'), local = path.join(ROOT, 'ctx-local'); fs.mkdirSync(remoteDir, { recursive: true }); fs.mkdirSync(local, { recursive: true });
    fs.writeFileSync(path.join(remoteDir, 'a.md'), 'made up\n'); fs.writeFileSync(path.join(remoteDir, 'b.md'), 'also made up\n');
    const scriptOf = async (modPath) => { let s = null; try { await require(modPath).syncGroupCtxOverDevice({ hosts: { deviceBounded: async () => ({ runCmd: async (sh, args) => { s = args[1]; throw new Error('the scene stops here'); } }) }, hostId: 'h-made-up', group: { contextDir: local }, remoteDir }); } catch { } return s; };
    const live = await scriptOf(path.join(REPO, CS));
    const n = run(live, NOC), b = run(live, BSD), clock = /^VS-NOW\t\d{9,}$/, told = [n, b].every((r) => clock.test(lines(r.out)[0])); for (const r of [n, b]) r.out = lines(r.out).filter((l) => !clock.test(l)).join('\n');   // (its first line: that machine's own clock, 主开发 r19209)
    ok(told && !!live && lines(n.out).length === 2 && lines(n.out).every((l) => /^0\t[0-9a-f]{64}\t\.\/[ab]\.md$/.test(l)) && lines(b.out).every((l) => /^\d{9,}\t/.test(l)), `a stat without -c: two lines, the time 0; a BSD stat: the times read (${lines(b.out).map((l) => l.split('\t')[0]).join(', ')})`, { n, b });
    if (PREMISE) { const T = anchored(src(CS), /    \/\/ 主开发 r6759 \(the stat forms\)[^\n]*\n[^\n]*\n    `vsmt\(\)\{[^\n]*\n/, '', 'the function'), T2 = anchored(T, '"$(vsmt "$f")"', '"$(stat -c %Y "$f" 2>/dev/null || stat -f %m "$f" 2>/dev/null || echo 0)"', 'the column as taken'); const t = run(await scriptOf(MC.write(CS, T2, 'ctx-taken')), NOC); ok(lines(t.out).length > 2, `RED (the column as taken): ${lines(t.out).length} lines for two files — the file system's text in the inventory`, t); }   // stale-pins: kept
  }
  // ⑤ src/dir-slice-script.js (A DEVICE INPUT): a folder's files, their size and time
  console.log('⑤ a folder\'s slice (src/dir-slice-script.js, a device input): its F lines whole, the size and time digits or empty');
  {
    const DS = 'src/dir-slice-script.js', d = path.join(ROOT, 'slice'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'one.txt'), BYTES);
    // 主开发 r14049 (B-3972 S1): the fixed text, the product's arguments above it (`set --`, the positional parameters it reads)
    const at = (modPath, bin) => { const m = require(modPath), r = run(`set -- ${m.sliceArgs({ list: [d], files: true }).map((x) => `'${x.replace(/'/g, `'\\''`)}'`).join(' ')}\n${m.SLICE_TEXT}`, bin); return { ...r, parsed: m.parseSlice(r.out) }; };
    const n = at(path.join(REPO, DS), NOC), b = at(path.join(REPO, DS), BSD), fl = (x) => (x.parsed.dirs.find((y) => y.path.replace(/\/$/, '') === d) || {}).files || [];
    ok(fl(n).length === 1 && fl(n)[0].name === 'one.txt' && lines(n.out).every((l) => /^[A-Za-z]\t/.test(l) || l === 'VS-SLICE-END') && fl(b)[0] && fl(b)[0].size === BYTES.length, `a stat without -c: the file listed, every line a tagged line; a BSD stat: its size ${fl(b)[0] && fl(b)[0].size}`, { n: n.out, b: b.out });
    if (PREMISE) { const T = anchored(src(DS), /  \/\/ 主开发 r6759 \(the stat forms\)[^\n]*\n[^\n]*\n  L\.push\(`mt\(\) \{ vs_v[^\n]*\n  L\.push\(`sz\(\) \{ vs_v[^\n]*\n/, "  L.push(`mt() { stat -c %Y \"$1\" 2>/dev/null || stat -f %m \"$1\" 2>/dev/null; }`);\n  L.push(`sz() { stat -c %s \"$1\" 2>/dev/null || stat -f %z \"$1\" 2>/dev/null; }`);\n", 'mt and sz as taken'); const t = at(MC.write(DS, T, 'slice-taken'), NOC); ok(lines(t.out).some((l) => !/^[A-Za-z]\t/.test(l) && l !== 'VS-SLICE-END'), `RED (mt and sz as taken): the slice answers ${lines(t.out).filter((l) => !/^[A-Za-z]\t/.test(l) && l !== 'VS-SLICE-END').length} lines no tag made (the file system's text)`, t.out); }   // stale-pins: kept
  }
  // ⑥ src/incident.js REMOTE_SCRIPT probe_transcript: «size=N mtime=…»
  console.log('⑥ an incident\'s transcript facts (src/incident.js): «size=…» from the form that answers, or none');
  {
    const IN = 'src/incident.js', fnOf = (modPath) => { const s = require(modPath).REMOTE_SCRIPT([], []); return /probe_transcript\(\) \{[\s\S]*?\n\}\n/.exec(s)[0]; }, p = file('inc/t.jsonl');
    const n = run(`${fnOf(path.join(REPO, IN))}\nprobe_transcript "${p}" x`, NOC), b = run(`${fnOf(path.join(REPO, IN))}\nprobe_transcript "${p}" x`, BSD);
    ok(!/size=|File:/.test(n.out) && new RegExp(`size=${BYTES.length} mtime=`).test(b.out), 'a stat without -c: no size line and no file system\'s text; a BSD stat: «size=… mtime=…»', { n: n.out, b: b.out });
    if (PREMISE) { const T = anchored(src(IN), /  # r6759 \(the stat forms\)[^\n]*\n  vs_v=[^\n]*\n/, "  stat -c 'size=%s mtime=%y' \"$1\" 2>/dev/null || stat -f 'size=%z mtime=%Sm' \"$1\" 2>/dev/null\n", 'the line as taken'); const t = run(`${fnOf(MC.write(IN, T, 'incident-taken'))}\nprobe_transcript "${p}" x`, NOC); ok(/File:/.test(t.out), 'RED (the line as taken): the file system\'s text in the incident\'s facts', t.out); }   // stale-pins: kept
  }
  // ⑦ src/server/design-engine.js remoteReadScript / remoteMetaScript: «@@F size time …»
  console.log('⑦ a design read on another machine (src/server/design-engine.js): every «@@F» line whole, its time digits or 0');
  {
    const DE = 'src/server/design-engine.js', d = path.join(ROOT, 'design'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'design.json'), '{"made":"up"}');
    const RCF = require(path.join(REPO, 'src/remote-command.js'));   // B-3972 slice 2: each script FIXED text, the folder the one builder's argument
    const at = (modPath, bin, kind) => { const m = require(modPath), r = run(RCF.remoteCommand(kind === 'meta' ? m.remoteMetaScript() : m.remoteReadScript(), [d]), bin); return { ...r, parsed: m.parseRemoteRead(r.out) }; };
    const live = path.join(REPO, DE), rn = at(live, NOC, 'read'), mn = at(live, NOC, 'meta'), rb = at(live, BSD, 'read');
    ok(rn.parsed.ok && rn.parsed.files.has('design.json') && /@@F \d+ 0 /.test(rn.out) && /@@F \d+ 0 /.test(mn.out) && rb.parsed.ok && new RegExp(`@@F \\d+ ${mtimeOf(path.join(d, 'design.json'))} `).test(rb.out), 'a stat without -c: the read parses, its time 0 (read and meta); a BSD stat: the time read', { rn: rn.out.slice(0, 200), mn: mn.out.slice(0, 200) });
    if (PREMISE) {
      const T = anchored(anchored(src(DE), 'm=$(stat -c %Y -- "$1" 2>/dev/null); [ -n "$m" ] && [ "$m" -ge 0 ] 2>/dev/null || m=$(stat -f %m -- "$1" 2>/dev/null); [ -n "$m" ] && [ "$m" -ge 0 ] 2>/dev/null || m=0;', 'm=$(stat -c %Y -- "$1" 2>/dev/null || stat -f %m -- "$1" 2>/dev/null || echo 0);', 'the read\'s time as taken'),   // stale-pins: kept — the RED restores both
        'm=$(stat -c %Y -- "$f" 2>/dev/null); [ -n "$m" ] && [ "$m" -ge 0 ] 2>/dev/null || m=$(stat -f %m -- "$f" 2>/dev/null); [ -n "$m" ] && [ "$m" -ge 0 ] 2>/dev/null || m=0;', 'm=$(stat -c %Y -- "$f" 2>/dev/null || stat -f %m -- "$f" 2>/dev/null || echo 0);', 'the meta\'s time as taken');   // stale-pins: kept — the RED restores both
      const tm = MC.write(DE, T, 'design-taken'), tr = at(tm, NOC, 'read'), tmm = at(tm, NOC, 'meta');
      ok((!tr.parsed.ok || !tr.parsed.files.has('design.json')) && !/@@F \d+ \d+ /.test(tmm.out), `RED (the times as taken): the design's file is not read (${tr.parsed.ok ? 'no design.json' : tr.parsed.error || tr.parsed.code || 'a failed read'}) and the meta's «@@F» line breaks`, { tr: tr.out.slice(0, 200) });
    }
  }
} finally { fs.rmSync(ROOT, { recursive: true, force: true }); }
report();
