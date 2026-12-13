#!/usr/bin/env node
// test-remote-command — B-3972 (主开发 r11638 / r11648, lane bl-scratch): NO BYTE OF A NAME BECOMES A SECOND COMMAND UNDER ANY LOGIN
// SHELL. ssh hands its command to the person's LOGIN shell ($SHELL -c <command>); a name inside it is another party's text (a cloned
// repository, an unpacked archive). The one road is src/remote-command.js: a FIXED script run by sh, every name ONE argument, encoded
// (printf's %b octal form for every byte outside [A-Za-z0-9._/-]), decoded inside the script. Its legs, each with its red (a copy with
// ONE named edit, scripts/mutant-copy.mjs):
//   ① the builder's law (pure): the script's alphabet, the encoding, the shape, the bound (refused by name, never cut)
//   ② THE DECODE under every shell this machine holds as the one that RUNS the script (dash, bash, zsh, busybox sh and ash, sh): every
//      byte from 1 to 255, a name of one dash, an empty name, a name ending in a newline
//   ③ THE CORPUS under every shell this machine holds as the LOGIN shell: a quote, a backslash-quote, a trailing backslash, «\\», a
//      newline, «$(…)», a backquote, «;» «&» «|» «#» «!», a «*», a leading dash, spaces, non-ASCII — no marker made, every argument
//      arriving byte for byte
//   ④ fish, csh and tcsh STAND ON NO TEST MACHINE (the kit, 2026-12-13): two RULE MODELS of their word reading, SAID AS MODELS, not
//      measured on a real shell — every built command reads as ONE command with its intended words under each; the release's
//      sh-only quoting reads as TWO commands under the fish model
//   ⑤ the two sites that broke under sh itself (r11648 line 1): src/hosts.js fetchWorkflowState (a conversation's folder) and
//      src/machine-mounts.js _unmountPush (a mount point), each driven for real
//   ⑥ the length: the longest name and the deepest path through the longest built script stay under the bound; past it, refused by name
//   ⑦ THE CENSUS of every call into the seven runners and every ssh spawn (scripts/fixtures/remote-command-census.json): built, argv,
//      none, or listed debt — the debt only falls
//   ⑧ nothing the SIGNED device agent bundles is touched: src/agentd/agentd.js's require graph reaches none of the three files
// Run: node scripts/test-remote-command.mjs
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
const unformed = [];
const { ok, report } = checker({ log: (l) => console.log(unformed.length && /^\n(?:ALL PASS \(\d+|\d+ FAILED \(\d+ passed)\)$/.test(l) ? `${l.slice(0, -1)}, ${unformed.length} NOT FORMED: ${unformed.join('; ')})` : l) });
const notFormed = (tag, why) => { unformed.push(tag); console.log(`  - SKIP — NOT FORMED: ${tag}: ${why}`); };
const readRel = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const RC_REL = 'src/remote-command.js', RC_SRC = readRel(RC_REL), RC = require(path.join(REPO, RC_REL));
const MC = mutantCopies('remote-command', REPO);
const rcCopy = (from, to, tag) => MC.load(RC_REL, anchored(RC_SRC, from, to, tag), tag.replace(/\W+/g, '-'));
const ROOT = scratch('remote-command'); fs.mkdirSync(ROOT, { recursive: true });
let seq = 0;
const freshDir = (tag) => { const d = path.join(ROOT, `${tag}-${++seq}`); fs.mkdirSync(d, { recursive: true }); return d; };

// ── the shells this machine holds ──
const has = (c) => cp.spawnSync('sh', ['-c', `command -v ${c}`], { encoding: 'utf8' }).stdout.trim();
const SHELLS = [['sh', ['sh']], ['dash', ['dash']], ['bash', ['bash']], ['zsh', ['zsh']], ['busybox sh', ['busybox', 'sh']], ['busybox ash', ['busybox', 'ash']]]
  .filter(([, argv]) => !!has(argv[0]));
const ENV = { PATH: process.env.PATH, LANG: process.env.LANG || 'C.UTF-8' };
/** run `<shell> -c <text> [args…]` in a fresh folder (a marker an injected command makes lands there) */
const runIn = (argv, text, args = [], { cwd, home } = {}) => cp.spawnSync(argv[0], [...argv.slice(1), '-c', text, ...args], { cwd, env: { ...ENV, HOME: home || cwd }, encoding: 'buffer', timeout: 15000 });
const MARK = 'VS-B3972-MARK';
const marked = (dir) => fs.existsSync(path.join(dir, MARK));

// the script every decode leg runs: its first argument the folder to write into, every other argument written to its own file there
const DUMP = `${RC.decodeArg('d', 1)}; shift; i=0; for a in "$@"; do i=$((i+1)); v=$(printf %b. "$a"); printf %s "\${v%.}" > "$d/$i"; done`;
const bytesOf = (n) => (Buffer.isBuffer(n) ? n : Buffer.from(String(n), 'utf8'));
const dumped = (out, names) => names.every((n, i) => { const f = path.join(out, String(i + 1)); return fs.existsSync(f) && fs.readFileSync(f).equals(bytesOf(n)); });
const firstWrong = (out, names) => { const i = names.findIndex((n, k) => { const f = path.join(out, String(k + 1)); return !(fs.existsSync(f) && fs.readFileSync(f).equals(bytesOf(n))); }); return i < 0 ? null : { i, want: JSON.stringify(String(bytesOf(names[i]))), got: fs.existsSync(path.join(out, String(i + 1))) ? JSON.stringify(String(fs.readFileSync(path.join(out, String(i + 1))))) : '(none)' }; };

const EVERY_BYTE = Buffer.from(Array.from({ length: 255 }, (_, i) => i + 1));
const EDGES = ['-', '', 'a\n', 'end\n\n'];
const CORPUS = ["'", `x\\'; touch ${MARK}; #`, 'a\\', '\\\\', 'a\nb', `$(touch ${MARK})`, `\`touch ${MARK}\``, `;touch ${MARK}`, `&touch ${MARK}`, `|touch ${MARK}`,
  '#x', '!x', '*', '-n', 'two words', '漢字 名前', 'a"b', '%s%n', '~/x', 'a\tb', `x'; touch ${MARK}; '`];

try {
  console.log(`① THE BUILDER's LAW (pure) — this machine's shells: ${SHELLS.map(([n]) => n).join(', ') || 'none'}`);
  {
    const faults = ['a\nb', 'a\rb', 'echo hi!', 'a\\\\b', "a\\'b", 'a\\', '', '   ', 'echo é'].map((s) => !!RC.scriptFault(s));   // r11657 (3): ASCII only, so the bound counts bytes
    const NO_BANG = rcCopy("  if (s.includes('!')) return 'it holds a «!» (csh history)';\n", '', 'the «!» let through');
    ok(faults.every(Boolean) && RC.scriptFault('printf \'%s\\n\' "$1"') === null && NO_BANG.scriptFault('echo hi!') === null,
      'a script rides only in its alphabet: a newline, a carriage return, a «!», a backslash before a backslash or a quote, one at its end, an empty script, a character outside printable ASCII (the bound counts bytes) — each refused by name; «printf \'%s\\n\'» rides — RED (the «!» let through, a copy): «echo hi!» rides', JSON.stringify(faults));
    const enc = RC.encodeArg("a'b c/d-e.f_g\\");
    ok(enc === 'a\\0047b\\0040c/d-e.f_g\\0134' && RC.encodeArg('') === '' && RC.encodeArg(Buffer.from([0xff, 0x41])) === '\\0377A',
      `a name's bytes: [A-Za-z0-9._/-] as they are, every other byte \\0ooo («${enc}»); an empty name empty; a byte of any value`);
    let nul = null; try { RC.encodeArg('a\0b'); } catch (e) { nul = e; }
    ok(!!nul && nul.code === 'remote_name_has_nul', `a NUL refused by name (${nul && nul.code})`);
    const c = RC.remoteCommand("echo 'x' \"$1\"", ["it's", '']);
    ok(c === "sh -c 'echo '\\''x'\\'' \"$1\"' sh 'it\\0047s' ''", `the command: «${c}» — the script's quotes as '\\'' (no backslash inside a span), every name one argument`);
    let bad = null; try { RC.remoteCommand('a\nb', []); } catch (e) { bad = e; }
    ok(!!bad && bad.code === 'remote_script_refused', `a script outside its alphabet is refused before anything is sent (${bad && bad.code})`);
  }

  console.log('② THE DECODE under every shell that may RUN the script (every byte 1 to 255, one dash, empty, a trailing newline)');
  if (!SHELLS.length) notFormed('② the decode', 'no shell found on this machine');
  else {
    const names = [EVERY_BYTE, ...EDGES];
    const NO_X = rcCopy('const decodeArg = (v, n) => `${v}=$(printf %b. "\\${${n}}"); ${v}=\\${${v}%.}`;', 'const decodeArg = (v, n) => `${v}=$(printf %b "\\${${n}}")`;', 'the decode without its sentinel');
    const rows = SHELLS.map(([name, argv]) => {
      const d = freshDir('decode'), out = freshDir('decode-out');
      const r = runIn(argv, DUMP, ['sh', RC.encodeArg(out), ...names.map((n) => RC.encodeArg(n))], { cwd: d });
      return { name, okay: r.status === 0 && dumped(out, names), wrong: firstWrong(out, names), rc: r.status, err: String(r.stderr || '').slice(0, 200) };
    });
    const dumpRed = `${NO_X.decodeArg('d', 1)}; shift; i=0; for a in "$@"; do i=$((i+1)); v=$(printf %b "$a"); printf %s "$v" > "$d/$i"; done`;
    const dr = freshDir('decode-red'), dro = freshDir('decode-red-out');
    const rr = runIn(SHELLS[0][1], dumpRed, ['sh', RC.encodeArg(dro), ...names.map((n) => RC.encodeArg(n))], { cwd: dr });
    ok(rows.every((x) => x.okay) && !dumped(dro, names),
      `the octal form decodes to its byte under ${rows.map((x) => x.name).join(', ')} — every byte 1..255, «-», an empty name, «a\\n», «end\\n\\n» — RED (the decode without its sentinel, a copy, under ${SHELLS[0][0]}): the trailing newlines lost`, JSON.stringify(rows));
  }
  // ②b r11657 (2): THE SENTINEL UNDER A DOUBLE-BYTE LOCALE — bash as sh in GBK, GB18030, Big5 or Shift-JIS: a name whose last byte is a lead
  // byte must not take the sentinel into one character. The «.» (below 0x30) is no encoding's trail byte — RED (the «x» sentinel, a copy
  // of the decode): «x» IS a trail byte there, the strip misses, the name arrives with an «x» added
  {
    const locs = String(cp.spawnSync('locale', ['-a'], { encoding: 'utf8' }).stdout || '').split('\n').map((l) => l.trim()).filter((l) => /gbk|gb18030|big5|sjis|shift_?jis/i.test(l));
    const bash = has('bash');
    if (!locs.length || !bash) notFormed('②b the sentinel under a double-byte locale', `${!bash ? 'no bash' : 'no GBK, GB18030, Big5 or Shift-JIS locale on this machine (locale -a)'}: NOT MEASURED`);
    else {
      const names = [Buffer.from([0x61, 0x81]), Buffer.from([0x81]), Buffer.from([0x61, 0xfe]), Buffer.from([0xe4, 0x81, 0x0a])];
      const DUMP_X = DUMP.split('%b.').join('%bx').split('%.}').join('%x}');
      const rows = locs.map((loc) => {
        const run = (script) => { const d = freshDir('loc'), out = freshDir('loc-out'); const r = cp.spawnSync('bash', ['-c', script, 'sh', RC.encodeArg(out), ...names.map((n) => RC.encodeArg(n))], { cwd: d, env: { ...ENV, LC_ALL: loc, HOME: d }, encoding: 'buffer', timeout: 15000 }); return { okay: r.status === 0 && dumped(out, names), wrong: firstWrong(out, names) }; };
        return { loc, now: run(DUMP), red: run(DUMP_X) };
      });
      ok(rows.every((x) => x.now.okay) && rows.some((x) => !x.red.okay),
        `bash as sh under ${rows.map((x) => x.loc).join(', ')}: a name ending in a lead byte arrives byte for byte with the «.» — RED (the «x», a copy of the decode): ${rows.map((x) => `${x.loc} ${x.red.okay ? 'same' : 'a name changed'}`).join('; ')}`, JSON.stringify(rows));
    }
  }

  console.log('③ THE CORPUS under every LOGIN shell this machine holds: no marker made, every argument byte for byte');
  if (!SHELLS.length) notFormed('③ the corpus', 'no shell found on this machine');
  else {
    const names = [...CORPUS, EVERY_BYTE, ...EDGES];
    const KEEP_ALL = rcCopy('const KEPT = /^[A-Za-z0-9._/-]$/;', 'const KEPT = /^[\\x20-\\x7e]$/;', 'every printable byte kept');
    const rows = SHELLS.map(([name, argv]) => {
      const d = freshDir('corpus'), out = freshDir('corpus-out');
      const r = runIn(argv, RC.remoteCommand(DUMP, [out, ...names]), [], { cwd: d });
      return { name, okay: r.status === 0 && !marked(d) && dumped(out, names), marked: marked(d), wrong: firstWrong(out, names), rc: r.status, err: String(r.stderr || '').slice(0, 200) };
    });
    const dr = freshDir('corpus-red'), dro = freshDir('corpus-red-out');
    runIn(SHELLS[0][1], KEEP_ALL.remoteCommand(DUMP, [dro, ...names]), [], { cwd: dr });
    ok(rows.every((x) => x.okay) && (marked(dr) || !dumped(dro, names)),
      `${names.length} names through the builder under ${rows.map((x) => x.name).join(', ')}: no marker, each arriving byte for byte — RED (every printable byte kept, a copy, under ${SHELLS[0][0]}): ${marked(dr) ? 'the marker MADE' : 'a name changed'}`, JSON.stringify(rows));
  }

  console.log('④ THE RULE MODELS — fish, csh and tcsh stand on no test machine: their word reading MODELLED (said as models, not measured)');
  {
    // fish (its documentation): inside single quotes only \' and \\ are escapes; inside double quotes \" \$ \\ and «$(»; outside, a
    // backslash escapes the next character, «(» and «$(» substitute, and «;» «&» «|» a newline end a command, «#» at a word's start a comment
    const fishModel = (s) => {
      const cmds = []; let words = [], w = null, subst = 0, i = 0;
      const end = () => { if (w !== null) { words.push(w); w = null; } }; const sep = () => { end(); if (words.length) cmds.push(words); words = []; };
      while (i < s.length) {
        const c = s[i];
        if (c === "'") { w = w ?? ''; i++; while (i < s.length && s[i] !== "'") { if (s[i] === '\\' && (s[i + 1] === "'" || s[i + 1] === '\\')) { w += s[i + 1]; i += 2; } else w += s[i++]; } if (i >= s.length) return { error: 'an unclosed single quote' }; i++; continue; }
        if (c === '"') { w = w ?? ''; i++; while (i < s.length && s[i] !== '"') { if (s[i] === '\\' && '"$\\\n'.includes(s[i + 1])) { w += s[i + 1]; i += 2; } else { if (s[i] === '$' && s[i + 1] === '(') subst++; w += s[i++]; } } if (i >= s.length) return { error: 'an unclosed double quote' }; i++; continue; }
        if (c === '\\') { w = (w ?? '') + (s[i + 1] ?? ''); i += 2; continue; }
        if (c === ' ' || c === '\t') { end(); i++; continue; }
        if (c === '\n' || c === ';' || c === '&' || c === '|') { sep(); i++; continue; }
        if (c === '#' && w === null) { while (i < s.length && s[i] !== '\n') i++; continue; }
        if (c === '(' || (c === '$' && s[i + 1] === '(')) subst++;
        w = (w ?? '') + c; i++;
      }
      sep(); return { cmds, subst };
    };
    // csh / tcsh (their manuals): inside single quotes every character is itself, but a NEWLINE is an error; inside double quotes a
    // backslash is itself and a backquote substitutes; outside, a backslash escapes the next character, a backquote substitutes, «!»
    // is history, and «;» «&» «|» a newline end a command
    const cshModel = (s) => {
      const cmds = []; let words = [], w = null, subst = 0, hist = 0, i = 0;
      const end = () => { if (w !== null) { words.push(w); w = null; } }; const sep = () => { end(); if (words.length) cmds.push(words); words = []; };
      while (i < s.length) {
        const c = s[i];
        if (c === "'") { w = w ?? ''; i++; while (i < s.length && s[i] !== "'") { if (s[i] === '\n') return { error: 'a newline inside single quotes (Unmatched \')' }; w += s[i++]; } if (i >= s.length) return { error: 'an unclosed single quote' }; i++; continue; }
        if (c === '"') { w = w ?? ''; i++; while (i < s.length && s[i] !== '"') { if (s[i] === '\n') return { error: 'a newline inside double quotes' }; if (s[i] === '`') subst++; if (s[i] === '!') hist++; w += s[i++]; } if (i >= s.length) return { error: 'an unclosed double quote' }; i++; continue; }
        if (c === '\\') { w = (w ?? '') + (s[i + 1] ?? ''); i += 2; continue; }
        if (c === ' ' || c === '\t') { end(); i++; continue; }
        if (c === '\n' || c === ';' || c === '&' || c === '|') { sep(); i++; continue; }
        if (c === '`') subst++; if (c === '!') hist++;
        w = (w ?? '') + c; i++;
      }
      sep(); return { cmds, subst, hist };
    };
    const intended = (script, names) => ['sh', '-c', script, 'sh', ...names.map((n) => RC.encodeArg(n))];
    const oneCommand = (model, cmd, words) => { const r = model(cmd); return !r.error && r.cmds.length === 1 && !r.subst && !r.hist && JSON.stringify(r.cmds[0]) === JSON.stringify(words); };
    const names = [...CORPUS, EVERY_BYTE, ...EDGES];
    const built = RC.remoteCommand(DUMP, ['/out', ...names]), want = intended(DUMP, ['/out', ...names]);
    const shq = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;   // the release's sh-only quoting (src/remote-fs.js shq)
    const release = fishModel(`cat ${shq(`x\\'; touch ${MARK}; #`)}`), releaseCsh = cshModel(`cat ${shq('a\nb')}`);
    ok(oneCommand(fishModel, built, want) && oneCommand(cshModel, built, want) && release.cmds && release.cmds.length === 2 && !!releaseCsh.error,
      `MODELS, not real shells: the built command for ${names.length} names reads as ONE command, its words the intended ones, under the fish model and the csh model — RED (the release's sh-only quoting): «cat» of a name holding \\' reads as ${release.cmds ? release.cmds.length : '?'} commands under the fish model; a name with a newline: «${releaseCsh.error}» under the csh model`);
    // the two sites' own commands under both models
    Object.assign(globalThis, { __vsB3972Models: { fishModel, cshModel, oneCommand } });
  }

  console.log('⑤ THE TWO SITES that broke under sh itself (r11648 line 1), driven for real');
  // (a) src/hosts.js fetchWorkflowState: a conversation's folder holding «$(…)» and a quote — its snapshot planted under that very name
  {
    const H_REL = 'src/hosts.js', H_SRC = readRel(H_REL), { HostManager } = require(path.join(REPO, H_REL));
    const RED_H = MC.load(H_REL, anchored(H_SRC, "${RC.decodeArg('pd', 1)}; ", 'pd=${JSON.stringify(projDir)}; ', 'the folder inside the script'), 'hosts-folder-inline').HostManager;
    const SID = 'b3972-sid', RID = 'wf_b3972run', CWD = `/w/a$(touch ${MARK})'b`;
    const projDir = CWD.replace(/[/._]/g, '-');
    const sites = SHELLS.map(([name, argv]) => ({ name, argv }));
    const drive = async (HM, argv) => {
      const home = freshDir('wf-home'); const snapDir = path.join(home, '.claude', 'projects', projDir, SID, 'workflows'); fs.mkdirSync(snapDir, { recursive: true });
      fs.writeFileSync(path.join(snapDir, `${RID}.json`), '{"the":"snapshot"}');
      let sent = null;
      const fake = { get: (id) => ({ id, name: id }), _hostShell: async (h, cmd) => { sent = cmd; const r = runIn(argv, cmd, [], { cwd: home, home }); return String(r.stdout || ''); } };
      let val = null, err = null; try { val = await HM.prototype.fetchWorkflowState.call(fake, 'h1', RID, SID, CWD); } catch (e) { err = e && e.message; }
      return { marked: marked(home), snap: val && val.snapText, err, sent };
    };
    if (!sites.length) notFormed('⑤ (a) the workflow probe', 'no shell found on this machine');
    else {
      const rows = []; for (const s of sites) rows.push({ name: s.name, ...(await drive(HostManager, s.argv)) });
      const red = await drive(RED_H, sites[0].argv);
      const M = globalThis.__vsB3972Models, sent = rows[0].sent || '';
      const modelsOne = !!M && M.fishModel(sent).cmds?.length === 1 && !M.cshModel(sent).error && M.cshModel(sent).cmds?.length === 1;
      ok(rows.every((x) => !x.marked && x.snap === '{"the":"snapshot"}') && modelsOne && red.marked,
        `a conversation's folder named «${CWD}»: the probe found its snapshot under that very name and made no marker, under ${rows.map((x) => x.name).join(', ')}; its command reads as one under the fish and csh MODELS — RED (the folder inside the script, the release's road, a copy): the marker MADE`, JSON.stringify({ rows: rows.map(({ sent: _s, ...x }) => x), red: { marked: red.marked, err: red.err } }));
    }
  }
  // (b) src/machine-mounts.js _unmountPush: a mount point holding a quote — the device road (argv) for real, and the ssh road's command
  {
    const MM_REL = 'src/machine-mounts.js', MM_SRC = readRel(MM_REL), { MachineMounts } = require(path.join(REPO, MM_REL));
    const RED_MM = MC.load(MM_REL, anchored(MM_SRC, "this._run(rec.hostId, 'sh', ['-c', 'fusermount -u \"$1\" 2>/dev/null || umount \"$1\" 2>/dev/null || true', 'sh', String(rec.mountpoint)]);", "this._run(rec.hostId, 'sh', ['-c', `fusermount -u '${rec.mountpoint}' 2>/dev/null || umount '${rec.mountpoint}' 2>/dev/null || true`]);", 'the release\'s unmount line'), 'mm-unmount-release').MachineMounts;
    const MP = `/nowhere/vibespace-remote/a'; touch ${MARK}; '`;
    const unmount = async (MMC) => {
      const d = freshDir('mm'); let asked = null;
      const runCmd = async (cmd, args) => { asked = [cmd, ...args]; const r = cp.spawnSync(cmd, args, { cwd: d, env: { ...ENV, HOME: d }, encoding: 'utf8', timeout: 15000 }); return { code: r.status, stdout: r.stdout, stderr: r.stderr }; };
      const fake = { _hostListed: () => true, _notReached: () => false, hosts: { get: (id) => ({ id, transport: 'dial' }), dataPlaneOn: () => true, deviceBounded: async () => ({ runCmd }) } };
      fake._run = MMC.prototype._run.bind(fake);
      const side = await MMC.prototype._unmountPush.call(fake, { id: 'mm-1', hostId: 'h1', method: 'rclone-webdav', mountpoint: MP });
      return { d, side, marked: marked(d), asked };
    };
    const now = await unmount(MachineMounts), red = await unmount(RED_MM);
    // the ssh road: the runner's ONE line builds `RC.remoteCommand(RC.ARGV_SCRIPT, [cmd, ...args])` (the census pins it, ⑦) — that very
    // command for this unmount, run as each login shell would run it
    const viaSsh = now.asked ? SHELLS.map(([name, argv]) => { const d = freshDir('mm-ssh'); runIn(argv, RC.remoteCommand(RC.ARGV_SCRIPT, now.asked), [], { cwd: d }); return { name, marked: marked(d) }; }) : [];
    ok(!now.marked && now.side === null && !!now.asked && now.asked[now.asked.length - 1] === MP && viaSsh.every((x) => !x.marked) && red.marked,
      `a mount point «${MP}»: unmounted with the point as an ARGUMENT — no marker on the device road, nor under ${viaSsh.map((x) => x.name).join(', ') || 'no shell'} on the ssh road's command — RED (the release's line, a copy): the marker MADE`, JSON.stringify({ now: { side: now.side, marked: now.marked, asked: now.asked }, viaSsh, red: { marked: red.marked } }));
  }

  console.log('⑥ THE LENGTH: the longest name and the deepest path stay under the bound; past it, refused by name, never cut');
  {
    const longest = Buffer.alloc(255, 0x27), deepest = Buffer.alloc(4096, 0x27);   // every byte encoded: 5 characters a byte
    const FILLER = 8000;   // a script longer than any the tree builds (the workflow probe of src/hosts.js, the longest, is about 3 KB)
    const big = RC.remoteCommand(DUMP + '; ' + 'x=1; '.repeat(FILLER / 5), [deepest, longest, longest, longest]);
    let past = null, cut = null; try { cut = RC.remoteCommand(DUMP, [Buffer.alloc(20000, 0x27)]); } catch (e) { past = e; }
    const NO_BOUND = rcCopy('  if (cmd.length > MAX_COMMAND) {', '  if (false) {', 'the bound cut');
    const redCmd = NO_BOUND.remoteCommand(DUMP, [Buffer.alloc(20000, 0x27)]);
    ok(big.length < RC.MAX_COMMAND && !!past && past.code === 'remote_command_too_long' && past.status === 413 && cut === null && redCmd.length > RC.MAX_COMMAND,
      `a path of 4096 bytes and three names of 255, every byte encoded, beside a script of ${FILLER} characters: ${big.length} of ${RC.MAX_COMMAND}; a name of 20000 such bytes: refused by name (${past && past.code}), no command handed on — RED (the bound cut, a copy): a command of ${redCmd.length}`);
  }

  console.log('⑦ THE CENSUS — every line in the reach (the seven runners, the ssh argument builder, ssh or rsync named as a program): built, argv, none, or listed debt (it only falls); a line with no row is RED');
  {
    const DEBT_SITES = 113;
    const FIX = JSON.parse(readRel('scripts/fixtures/remote-command-census.json'));
    const RUNNER = [/\._ssh\(/, /\._hostShell\(/, /\._run\(/, /\.runScript\(/], SPAWN_RUNNER = /\._spawn\(/, BUILDER = /\bsshArgs\(/;
    const PROG_CALL = /\b(?:spawn|execFile|execFileSync|execFileAsync|spawnSync|execSync)\(\s*(?:[\w.]+\s*\|\|\s*)?['"](?:ssh|rsync)['"]/;
    const PROG_FIELD = /\b(\w+)\s*[:=]\s*['"](?:ssh|rsync)['"]/g, PROG_ARGV = /\[\s*['"](?:ssh|rsync)['"]\s*,/;
    const LABELS = new Set(['kind', 'transport', 'via', 'id', 'name', 'type', 'label', 'scheme', 'road']);
    const inReach = (file, line) => {
      const t = line.trim();
      if (RUNNER.some((r) => r.test(line))) return true;
      if (SPAWN_RUNNER.test(line) && file !== 'src/jobs.js') return true;   // jobs.js's _spawn: its own LOCAL job spawner (named in the fixture)
      if (BUILDER.test(line) && !t.startsWith('sshArgs(')) return true;   // the builder's own definition aside
      if (PROG_CALL.test(line) || PROG_ARGV.test(line)) return true;
      for (const m of line.matchAll(PROG_FIELD)) if (!LABELS.has(m[1])) return true;   // a field or variable holding the program word
      return false;
    };
    const walk = (d, out = []) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) walk(p, out); else if (/\.(c|m)?js$/.test(e.name)) out.push(p); } return out; };
    const scan = (texts) => {
      const sites = new Map();
      for (const [file, text] of texts) for (const line of text.split('\n')) {
        if (!inReach(file, line)) continue;
        const at = line.trim().slice(0, 200), key = JSON.stringify([file, at]);
        const s = sites.get(key) || { file, at, n: 0 }; s.n++; sites.set(key, s);
      }
      return sites;
    };
    const census = (rows, sites) => {
      const want = new Map(rows.map((r) => [JSON.stringify([r.file, r.at]), r]));
      const unseen = [...sites.values()].filter((s) => { const r = want.get(JSON.stringify([s.file, s.at])); return !r || r.n !== s.n; });
      const stale = rows.filter((r) => { const s = sites.get(JSON.stringify([r.file, r.at])); return !s || s.n !== r.n; });
      return { unseen, stale };
    };
    const texts = walk('src').sort().map((f) => [f, readRel(f)]);
    const sites = scan(texts), c = census(FIX.rows, sites);
    const mm = readRel('src/machine-mounts.js'), argvProof = mm.includes("'--', RC.remoteCommand(RC.ARGV_SCRIPT, [cmd, ...args])];");
    const classOk = FIX.rows.every((r) => {
      if (r.cls === 'built') return r.at.includes('remoteCommand(') || (r.file === 'src/machine-mounts.js' && r.at.includes(['execFile(', "'ssh', sshArgs"].join('')) && argvProof);   // the needle in two pieces: ci.mjs's tier rule reads a spawn-family call naming ssh in one literal as a run of ssh
      if (r.cls === 'argv') return r.file === 'src/machine-mounts.js' && r.at.includes('._run(') && argvProof;
      if (r.cls === 'none') return /\['-G',|'-O', 'exit'|'ProxyCommand=' \+ \['ssh'/.test(r.at);
      return r.cls === 'debt';
    });
    const debt = FIX.rows.filter((r) => r.cls === 'debt').reduce((a, r) => a + r.n, 0), built = FIX.rows.filter((r) => r.cls === 'built').length;
    // the six start roads r11657 named stand in rows (the terminal start, the chat start, the attach helper, the restore, the agent's transport, rsync)
    const SIX = [['src/spawn/ssh.js', "spawnArgs = [...hosts.sshArgs(h, { tty: true, reverse: ra.reverse }), '--', `dtach -A"], ['src/spawn/ssh.js', "spawnArgs = [...hosts.sshArgs(h, { reverse: ra.reverse }), '-T', '--', inner];"],
      ['src/spawn/ssh.js', 'sshArgs: hosts.sshArgs(h, { reverse: ra.reverse }),'], ['src/server/boot-restore.js', 'const sshArgs = [...hosts.sshArgs(h, rport ?'], ['src/hosts.js', "sshBin: 'ssh', sshArgs: this.sshArgs(h, { multiplex: true }), remoteCmd"], ['src/ctx-sync.js', "execFile('rsync', args,"]];
    const sixSeen = SIX.every(([f, needle]) => FIX.rows.some((r) => r.file === f && r.at.includes(needle) && r.cls === 'debt'));
    // RED (r11657): one more start whose program is held in a VARIABLE, planted in a copy of src/spawn/ssh.js's text — unseen
    const planted = texts.map(([f, t]) => (f === 'src/spawn/ssh.js' ? [f, `${t}\nconst __prog = 'ssh'; require('child_process').spawn(__prog, ['-T', __host, __cmd]);\n`] : [f, t]));
    const red = census(FIX.rows, scan(planted));
    ok(c.unseen.length === 0 && c.stale.length === 0 && classOk && debt === DEBT_SITES && built >= 3 && argvProof && sixSeen && red.unseen.length === 1,
      `${[...sites.values()].reduce((a, s) => a + s.n, 0)} lines in the reach, each in its row: ${built} built rows, the machine-mounts runner building every command (argv), the six start roads among the debt, ${debt} debt sites (DEBT_SITES ${DEBT_SITES}: it only falls) — RED (a start whose program is held in a variable, planted in a copy of src/spawn/ssh.js): ${red.unseen.length} unseen`,
      JSON.stringify({ unseen: c.unseen.map((s) => `${s.file} ${s.at.slice(0, 90)} ×${s.n}`), stale: c.stale.map((r) => `${r.file} ${r.at.slice(0, 90)} ×${r.n}`), debt, sixSeen }));
  }

  console.log('⑧ NOTHING THE SIGNED DEVICE AGENT BUNDLES: its require graph reaches none of the three files this unit changes');
  {
    const reach = (entry, extra = null) => {
      const seen = new Set(), todo = [entry];
      while (todo.length) {
        const rel = todo.pop(); if (seen.has(rel)) continue; seen.add(rel);
        let text = ''; try { text = readRel(rel); } catch { continue; }
        if (extra && rel === entry) text += extra;
        for (const m of text.matchAll(/(?:require\(\s*|from\s+|import\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) {
          let p = path.posix.normalize(path.posix.join(path.posix.dirname(rel), m[1])); if (!/\.(c|m)?js(on)?$/.test(p)) p += '.js'; todo.push(p);
        }
      }
      return seen;
    };
    const THREE = ['src/remote-command.js', 'src/hosts.js', 'src/machine-mounts.js'];
    const g = reach('src/agentd/agentd.js'), redG = reach('src/agentd/agentd.js', "\nrequire('../remote-command.js');\n");
    ok(g.size > 10 && THREE.every((f) => !g.has(f)) && redG.has('src/remote-command.js'),
      `the agent's require graph (${g.size} files from src/agentd/agentd.js) holds none of ${THREE.join(', ')}: the hub builds the command, the machine's sh runs it as it runs any — RED (a require planted in a copy of its text): reached`);
  }
} catch (e) { ok(false, `the suite itself failed: ${(e && e.stack) || e}`); }
report();
