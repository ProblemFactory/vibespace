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
//      src/machine-mounts.js _unmountPush (a mount point), each driven for real; ⑤c the probe's mt() where sh is zsh (r11683 F1)
//   ⑥ the length: the longest name and the deepest path through the longest built script stay under the bound; past it, refused by name
//   ⑦ THE CENSUS of every call into the seven runners and every ssh spawn (scripts/fixtures/remote-command-census.json): built, argv,
//      none, or listed debt — the debt only falls, BY A LEDGER (FOUNDING, a count a file: r11683 F3 (a)); a runner reached under
//      another name (called bare, bound, taken as a value, destructured) is in the reach (F3 (b)); A FOUNDING COUNT RISES ONLY BY THE
//      COORDINATOR'S WORD AT A PICK's MEETING, each row named with the record that brought it (r12024)
//   ⑧ nothing the SIGNED device agent bundles is touched: src/agentd/agentd.js's require graph reaches none of the files units (i) and
//      (ii-a) change
//   ⑨ (ii-a, 主开发 r11682) src/remote-fs.js's ROADS a person presses, driven for real through its REAL runners (a stand-in ssh first on
//      the path runs each command as sshd does, «<shell> -c <command>»): a folder of hostile names listed, read, previewed, downloaded,
//      zipped, archived, moved — no marker made, every name byte for byte; the listing's link test under the fish MODEL (the release's
//      line two commands); under busybox sh and ash (r11898) the listing with busybox's OWN find and stat lists every name, the
//      release's lines (scripts/fixtures/b3972-release-listing.txt) none; the stat form asked ONCE a listing (r11901): N entries, N
//      starts and the probe, under each form (the unit's first lines, each entry asking both, twice that under the BSD form)
//   ⑨b (ii-b, 主开发 r11682) src/routes/files.js's ROADS, driven for real through RemoteFs's REAL runners and the routes' own ssh starts
//      (the same stand-in ssh, run by each LOGIN shell): a file replaced, a file moved with Replace, a folder replaced (the three-layer road:
//      reader and merge ONE script), du, the paste sweep; between two machines a file, a new folder and a folder replaced — byte for byte,
//      no marker, every command the builder's
//   ⑩ THE RUNNER LAST: remote-fs's _run and _spawn take only the builder's form (RC.isBuilt, parsed), a bare string refused by name
//   ⑪ (r11685) A NAME IS NEVER AN OPTION OF THE PROGRAM IT IS HANDED TO: a member named as tar's to-command previewed, files named as
//      tar's checkpoint action archived, a folder named as a zip option zipped — the real tar and zip in this scratch, the harm a marker
//      there; a root refused as one archive
//   ⑫ (r11787, (ii-a)'s follow; r11806 L1; r11812 M2 — an archive its archiver FINISHED, zip 18 / GNU tar 1, is made and its words said; r11815 the same on this machine's road) WHAT FIT AT THE RELEASE STILL FITS: 300 names of 15 Chinese characters archived by a real zip and a
//      real tar in PARTS under the bound (the tip before refused them whole); the links test's last link broken; an empty, «.» or «..»
//      name refused by name; a name past the bound leaves no out file; a member whose name begins with «-» read through a real unzip
// A SHELL THIS MACHINE LACKS is said NOT FORMED by name in the closing line, never dropped (F3 (c)); every red reads that its scene
// formed before its harm (F3 (d))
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
const SHELL_LIST = [['sh', ['sh']], ['dash', ['dash']], ['bash', ['bash']], ['zsh', ['zsh']], ['ksh', ['ksh']], ['mksh', ['mksh']], ['busybox sh', ['busybox', 'sh']], ['busybox ash', ['busybox', 'ash']]];
const SHELLS = SHELL_LIST.filter(([, argv]) => !!has(argv[0]));
const MISSING = SHELL_LIST.filter(([, argv]) => !has(argv[0])).map(([n]) => n);   // r11683 F3 (c): said NOT FORMED, never dropped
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
  for (const n of MISSING) notFormed(`the shell ${n}`, 'not on this machine: no leg here ran under it (NOT MEASURED)');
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
    const redFiles = names.map((_, i) => path.join(dro, String(i + 1)));
    const redFormed = rr.status === 0 && redFiles.every((f) => fs.existsSync(f));   // F3 (d): its scene — it ran, every name handed
    const redHarm = redFormed && names.some((n, i) => bytesOf(n).at(-1) === 0x0a && !fs.readFileSync(redFiles[i]).equals(bytesOf(n)));
    ok(rows.every((x) => x.okay) && redFormed && redHarm,
      `the octal form decodes to its byte under ${rows.map((x) => x.name).join(', ')} — every byte 1..255, «-», an empty name, «a\\n», «end\\n\\n» — RED (the decode without its sentinel, a copy, under ${SHELLS[0][0]}; its scene formed: ${redFormed}): the trailing newlines lost`, JSON.stringify({ rows, red: { rc: rr.status, formed: redFormed } }));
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
    const rr3 = runIn(SHELLS[0][1], KEEP_ALL.remoteCommand(DUMP, [dro, ...names]), [], { cwd: dr });
    const red3Formed = rr3.status !== null && fs.readdirSync(dro).length > 0;   // F3 (d): its scene — the command ran, names were handed
    ok(rows.every((x) => x.okay) && red3Formed && (marked(dr) || !dumped(dro, names)),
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
        if (c === "'") { w = w ?? ''; i++; while (i < s.length && s[i] !== "'") { if (s[i] === '\n') return { error: 'a newline inside single quotes (Unmatched \')' }; if (s[i] === '!') hist++; w += s[i++]; } if (i >= s.length) return { error: 'an unclosed single quote' }; i++; continue; }   // r11683 F3 (f): «!» is history inside single quotes too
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
    const KEEP_BANG = rcCopy('const KEPT = /^[A-Za-z0-9._/-]$/;', 'const KEPT = /^[A-Za-z0-9._/!-]$/;', 'a «!» kept');   // F3 (f)
    const bangCsh = cshModel(KEEP_BANG.remoteCommand(DUMP, ['/out', '!x']));
    ok(oneCommand(fishModel, built, want) && oneCommand(cshModel, built, want) && release.cmds && release.cmds.length === 2 && !!releaseCsh.error && !bangCsh.error && bangCsh.hist > 0,
      `MODELS, not real shells: the built command for ${names.length} names reads as ONE command, its words the intended ones, under the fish model and the csh model — RED (the release's sh-only quoting): «cat» of a name holding \\' reads as ${release.cmds ? release.cmds.length : '?'} commands under the fish model; a name with a newline: «${releaseCsh.error}» under the csh model; a «!» let into the kept alphabet (a copy): ${bangCsh.hist} history mark(s) under the csh model`);
    // the two sites' own commands under both models
    Object.assign(globalThis, { __vsB3972Models: { fishModel, cshModel, oneCommand } });
    // B-3972 unit 2 (主开发 r14384 / r14388): THE SAVE's command — today's built one reads as ONE command, its words the intended ones,
    // under the fish and the csh model; the release's (scripts/fixtures/remote-save-release.cjs, frozen: line breaks and sixteen «!»
    // in one quoted script) fails the csh model whole — a machine whose login is csh or tcsh could not save over ssh
    {
      const RS2 = require(path.join(REPO, 'src/remote-shell.js')), REL2 = require(path.join(REPO, 'scripts/fixtures/remote-save-release.cjs'));
      const file = "/w/it's a \\x \"file\".txt", script = RS2.saveScriptOf({ syncFile: 'sync_file() { :; }' }), args = RS2.saveArgsOf({ file, bytes: 3, rnd: 'abc123' });
      const builtSave = RC.remoteCommand(script, args), wantSave = ['sh', '-c', script, 'sh', ...args.map((a) => RC.encodeArg(a))];
      const relCsh = cshModel(REL2.buildRemoteSave({ file, bytes: 3, rnd: 'abc123', syncFile: 'sync_file() { :; }' }));
      ok(oneCommand(fishModel, builtSave, wantSave) && oneCommand(cshModel, builtSave, wantSave) && !!relCsh.error,
        `MODELS: the save's built command (its fixed script; the file and its four other values encoded) reads as ONE command, its words the intended ones, under the fish and the csh model — RED (the release's save command, the oracle): «${relCsh.error || 'no fault'}» under the csh model`);
    }
    // B-3972 unit 3 (主开发 r14604): ctx-sync's rsync road — its mkdir (the folder its one encoded argument) and its probe read as ONE
    // command, their words the intended ones, under the fish and the csh model; the release's mkdir text (the folder inside it, quoted
    // for sh alone) fails the csh model on a line break
    {
      const CS3 = require(path.join(REPO, 'src/ctx-sync.js'));
      const MK3 = `${RC.decodeArg('d', 1)}; mkdir -p -- "$d"`, dir3 = "/home/a b/.vibespace/ctx/it's \\x";
      const builtMk = RC.remoteCommand(MK3, [dir3]), builtProbe = RC.remoteCommand(CS3.FAR_RSYNC_PROBE);
      const wantMk = ['sh', '-c', MK3, 'sh', RC.encodeArg(dir3)], wantProbe = ['sh', '-c', CS3.FAR_RSYNC_PROBE, 'sh'];
      const relCsh3 = cshModel(`mkdir -p "/home/a\nb/.vibespace/ctx/g1"`);
      ok(oneCommand(fishModel, builtMk, wantMk) && oneCommand(cshModel, builtMk, wantMk) && oneCommand(fishModel, builtProbe, wantProbe) && oneCommand(cshModel, builtProbe, wantProbe) && !!relCsh3.error,
        `MODELS: ctx-sync's built mkdir and its rsync probe read as ONE command each, their words the intended ones, under the fish and the csh model — RED (the release's mkdir text): «${relCsh3.error || 'no fault'}» under the csh model`);
    }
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
    const RED_MM = MC.load(MM_REL, anchored(MM_SRC, "this._run(rec.hostId, 'sh', ['-c', PP.FREE, 'sh', String(rec.mountpoint), ...this._sharesPoint(rec)], { by });", "this._run(rec.hostId, 'sh', ['-c', `fusermount -u '${rec.mountpoint}' 2>/dev/null || umount '${rec.mountpoint}' 2>/dev/null || true`], { by });", 'the release\'s unmount line'), 'mm-unmount-release').MachineMounts;
    const MP = `/nowhere/vibespace-remote/a'; touch ${MARK}; '`;
    const unmount = async (MMC) => {
      const d = freshDir('mm'); let asked = null;
      const runCmd = async (cmd, args) => { asked = [cmd, ...args]; const r = cp.spawnSync(cmd, args, { cwd: d, env: { ...ENV, HOME: d }, encoding: 'utf8', timeout: 15000 }); return { code: r.status, stdout: r.stdout, stderr: r.stderr }; };
      const fake = { _hostListed: () => true, _notReached: () => false, _sharesPoint: () => [], hosts: { get: (id) => ({ id, transport: 'dial' }), dataPlaneOn: () => true, deviceBounded: async () => ({ runCmd }) } };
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

  // ⑤c r11683 F1: the workflow probe's mt() WHERE sh IS zsh (a Mac whose sh was pointed at it: zsh reads its argv[0] «sh» and emulates
  // it) — a stat whose first form answers nothing must be asked its second form. zsh's test reads an EMPTY value as the integer nought
  // (reasoned from its documented test), so the test alone would pass the empty answer; «not empty AND an integer» asks the second.
  // RED: the test without its first half (the tip before the follow), under the same zsh
  console.log('⑤c THE PROBE\'s mt() where sh is zsh (r11683 F1): an empty first answer asks the second form');
  {
    const rawMt = /\+ `(mt\(\)\{[^`]*)`/.exec(readRel('src/hosts.js'));
    const zsh = has('zsh');
    if (!rawMt || !zsh) notFormed('⑤c mt() under zsh as sh', !zsh ? 'no zsh on this machine: NOT MEASURED' : 'mt() not found in src/hosts.js');
    else {
      const MT = rawMt[1].replace(/\\\\/g, '\\');   // the template's own escape (\\n) read as the script's (\n)
      const RED_MT = MT.split('[ -n "$vs_v" ] && [ "$vs_v" -ge 0 ]').join('[ "$vs_v" -ge 0 ]');
      const d = freshDir('mt-zsh'), bin = path.join(d, 'bin'), asked = path.join(d, 'asked'), f = path.join(d, 'file');
      fs.mkdirSync(bin); fs.writeFileSync(f, 'x');
      fs.writeFileSync(path.join(bin, 'stat'), `#!/bin/sh\nprintf '%s\\n' "$1" >> '${asked}'\ncase "$1" in -f) echo 1234567890 ;; *) exit 1 ;; esac\n`, { mode: 0o755 });   // GNU's form answers nothing; BSD's answers
      const env = { ...ENV, PATH: `${bin}:${ENV.PATH}`, HOME: d };
      const runMt = (argv, script, argv0) => { fs.rmSync(asked, { force: true }); const r = cp.spawnSync(argv[0], [...argv.slice(1), '-c', `${script} mt "$1"`, 'sh', f], { cwd: d, env, encoding: 'utf8', timeout: 15000, ...(argv0 ? { argv0 } : {}) }); return { out: String(r.stdout || '').trim(), rc: r.status, asked: fs.existsSync(asked) ? fs.readFileSync(asked, 'utf8').split('\n').filter(Boolean) : [] }; };
      const now = runMt(['zsh'], MT, 'sh'), red = runMt(['zsh'], RED_MT, 'sh');
      const others = SHELLS.map(([name, argv]) => ({ name, ...runMt(argv, MT) }));
      const redFormed = red.rc !== null && red.asked[0] === '-c';   // its scene: the first form was asked, and answered nothing
      const redHarm = redFormed && red.out !== '1234567890' && !red.asked.includes('-f');
      // r11791 THE LAW: A LEG's STAND-IN IS READ ONLY WHERE THE SHELL UNDER TEST REALLY RAN IT — a shell that never asked the stand-in
      // stat first on the PATH (e.g. a busybox built to prefer its own applets) answered by ITS OWN program: for that shell this leg's
      // scene did not form — NOT FORMED by name, never a cross and never counted as «the same». Every shell's answer is printed whole
      const ranIt = others.filter((x) => x.asked.length > 0), ownProgram = others.filter((x) => !x.asked.length);
      for (const x of ownProgram) notFormed(`⑤c under ${x.name}`, `it never asked the stand-in stat first on the PATH (it answered «${x.out}», rc ${x.rc}, by a program of its own): this leg's scene did not form there`);
      const said = others.map((x) => `${x.name} «${x.out}» (asked ${x.asked.join(' then ') || 'nothing'})`).join('; ');
      ok(now.out === '1234567890' && now.asked.join() === '-c,-f' && ranIt.length > 0 && ranIt.every((x) => x.out === '1234567890' && x.asked.join() === '-c,-f'),
        `zsh as sh: the first form answered nothing, the second was asked (${now.asked.join(' then ')}): ${now.out}; every shell's answer: ${said}${redHarm ? ` — RED (the test without its first half, a copy, zsh as sh): «${red.out}», the second form never asked` : ''}`, JSON.stringify({ now, red, others }));
      if (!redHarm) notFormed('⑤c the red (zsh as sh, the test without its first half)', `this zsh asked the second form anyway (${JSON.stringify(red)}): the harm was NOT MEASURED here`);
    }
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
    // r11683 F3 (a): THE DEBT ONLY FALLS BY A LEDGER — FOUNDING, a count a FILE (the form of src/test-hub-start-failures' ratchet): a file's
    // debt may fall, never rise; a file not named here holds none. Raising one is an edit HERE, beside the fixture. Founded at this
    // follow of record 3918 (src/server/remote-cli.js 2: its wrapper's caller, a row found, not added). RAISED ONCE at the train's
    // pick onto 2.369.443 (主开发 r12024, the meeting of records built on bases that never held this census — no new class):
    //   src/routes/files.js 15 → 17: the far Cancel's mark — its removal «rm -f -- <mark>» (369066f0e, a far Cancel held from the
    //   branch's start) and its write «: > <mark>» (f7b64a31a, B-420a's walk cure), a person's path in a raw command: OWED TO UNIT (ii-b)
    //   with the fifteen, the count falls back when it lands them;
    //   src/spawn/ssh.js 9 → 10: the hook register's ask in a call of its own (78ad2dc21, B-1bdf unit 2a's follow: the sign-in notice's
    //   bounded register), a SECOND ssh process after the tools' ship, a fixed command
    const FOUNDING = {
      'src/hosts.js': 26, 'src/remote-fs.js': 3,   // row B-6631: hosts 28 → 26 (the three asks of taking VibeSpace's tools off go through one line, over ssh or a device's link); B-3972 unit 2 (主开发 r14384 / r14388): remote-fs 4 → 3 (the save built); B-3972 slice 1 of the order by harm (主开发 r14161): hosts 29 → 28 (findKeeperFor built); B-3972 S1 (主开发 r14049): hosts 31 → 29 (the folder field: dirComplete and dirSlice built); (ii-a): hosts 34 → 31 (the transcript fetch), remote-fs 27 → 4; (ii-b): src/routes/files.js 15 → none (its fifteen sites built); the train form's three staged sites (r12427 (2)) → none: built by their own unit (r12439 (1))
      'src/spawn/ssh.js': 6, 'src/server/mounts-plugins-wiring.js': 3,   // B-3972 slice 3, THE CENSUS WORDS (主开发 r14161 / r14163): ssh.js 8 → 6 (the terminal's and the keeper road's program word, S14), mounts-plugins-wiring 5 → 3 (the graduation's precheck and installer, built by record 4445); (ii-c): ssh.js 9 → 7 (the terminal, the chat's keeper road); THE CHAIN's TRAIN FORM (a rise at the pick's
      // meeting, 主开发's word r12439): ssh.js 7 → 8 — the train's own bounded register call, entering the census for the first time (record 3285, B-1bdf unit 2a's follow: the train's 78ad2dc21)
      'src/ws-create.js': 0, 'src/server/sysinfo-wiring.js': 2, 'src/server/design-engine.js': 0, 'src/server/boot-restore.js': 1,   // B-55ac (主开发 r16314): sysinfo-wiring 3 → 2 (the process table's listing built); B-3972 slice 2 of the order by harm (主开发 r14161): design-engine 3 → 0 (the sh rung's read, meta and user.json write built); (ii-c): boot-restore 3 → 1 (the restore, its probe); B-3972 S2 (主开发 r14049): ws-create 3 → 1 (the create preflight's probe and recreate built); B-3972 S3 (主开发 r14049, built on S2 by r14124): 1 → 0 (the worktree preflight built)
      'src/server/account-usage-routes.js': 2, 'src/ctx-sync.js': 1,   /* B-3972 unit 3 (主开发 r14604): ctx-sync 2 → 1 — its mkdir built; the rsync program call stays a row, its far path on -s or the closed safe set */ 'src/server/remote-cli.js': 2, 'src/ws-handler.js': 0, 'src/writer-sweep.js': 0,   /* B-3972 slice 3 (主开发 r14161): writer-sweep 1 → 0 (the sweep's ssh road built) */   // r13927 S0 (b): ws-handler 1 → 0 (the ssh Terminate built: its id an argument)
      'src/server/stdout/claude-stream-json.js': 0, 'src/incident.js': 1,   /* B-3972 unit 1 of the next order (主开发 r14384): the worktree probe built (1 → 0) */ 'src/agentd/client.js': 1, 'src/agentd/attach-cli.js': 1,
    };
    const FIX = JSON.parse(readRel('scripts/fixtures/remote-command-census.json'));
    const RUNNER = [/\._ssh\(/, /\._hostShell\(/, /\._run\(/, /\.runScript\(/], SPAWN_RUNNER = /\._spawn\(/, BUILDER = /\bsshArgs\(/;
    const PROG_CALL = /\b(?:spawn|execFile|execFileSync|execFileAsync|spawnSync|execSync)\(\s*(?:[\w.]+\s*\|\|\s*)?['"](?:ssh|rsync)['"]/;
    const PROG_FIELD = /\b(\w+)\s*[:=]\s*['"](?:ssh|rsync)['"]/g, PROG_ARGV = /\[\s*['"](?:ssh|rsync)['"]\s*,/;
    const LABELS = new Set(['kind', 'transport', 'via', 'id', 'name', 'type', 'label', 'scheme', 'road']);
    // r11683 F3 (b): A RUNNER UNDER ANOTHER NAME — called bare (a wrapper handed in: src/server/remote-cli.js `hostShell(`), taken as a
    // value (bound, called through .call/.apply, handed on), or destructured. Its own definition and a comment line aside.
    const NAMES = '_ssh|_hostShell|_run|runScript|_spawn|_runBuilt|_spawnBuilt|hostShell';
    const BARE_CALL = new RegExp(`(?<![.\\w$])(?:${NAMES})\\s*\\(`), DEFINITION = new RegExp(`^(?:async\\s+)?(?:${NAMES})\\s*\\(.*\\)\\s*\\{`);
    const AS_VALUE = new RegExp(`\\.(?:${NAMES})\\s*(?:\\.\\s*(?:bind|call|apply)\\b|[,;)}\\]]|$)`), DESTRUCTURED = new RegExp(`\\b(?:const|let|var)\\s*\\{[^}]*\\b(?:${NAMES})\\b[^}]*\\}\\s*=`);   // a const/let/var taking a runner out (a function's parameter is its definition: its calls are BARE_CALL's)
    const COMMENT = /^(?:\/\/|\/\*|\*)/;
    const inReach = (file, line) => {
      const t = line.trim();
      if (RUNNER.some((r) => r.test(line))) return true;
      if (SPAWN_RUNNER.test(line) && file !== 'src/jobs.js') return true;   // jobs.js's _spawn: its own LOCAL job spawner (named in the fixture)
      if (BUILDER.test(line) && !t.startsWith('sshArgs(')) return true;   // the builder's own definition aside
      if (PROG_CALL.test(line) || PROG_ARGV.test(line)) return true;
      if (!COMMENT.test(t) && ((BARE_CALL.test(line) && !DEFINITION.test(t)) || AS_VALUE.test(line) || DESTRUCTURED.test(line))) return true;   // F3 (b)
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
    const rfsGate = (readRel('src/remote-fs.js').match(/^    if \(!unbuilt\) RC\.mustBeBuilt\(cmd\);/gm) || []).length === 2;   // (ii-a): _run's and _spawn's gate, both
    const mm = readRel('src/machine-mounts.js'), argvProof = mm.includes("'--', RC.remoteCommand(RC.ARGV_SCRIPT, [cmd, ...args])];");
    // 主开发 r14161 / r14163 (THE CENSUS WORDS, riding the first slice built on S0): a line that names ssh as a PROGRAM, or hands a command
    // held in a variable, whose command IS the builder's at the line that makes it — BUILT by the coordinator's word, read with its PROOF
    // TIED TO ITS SITE (r14212 (5)): every occurrence of the row's line has a proof — the builder's own form at the line that makes that
    // command — within its window of lines (win: [from, to] relative to the occurrence); a proof gone or moved away: the row is red. A key
    // naming a spawn of ssh is joined from two pieces (ci.mjs's tier rule reads a spawn of a real program in a string too)
    const WORD_PROOF = {
      "src/spawn/ssh.js\u0000spawnCmd = 'ssh';": { win: [-3, -1], proofs: ['RC.remoteCommand(TERMINAL_SCRIPT(id, tPri.priority), [innerT])];', "'-T', '--', RC.remoteCommand(KEEPER_SCRIPT, [inner])];"] },   // S14: the terminal's and the keeper road's program word, each two lines below its built argv
      [`src/server/mounts-plugins-wiring.js\u0000${['execFile(', "'ssh', [...hosts.sshArgs(h, { multiplex: true }), '--', script],"].join('')}`]: { win: [1, 16], proofs: ['const chk = await sshRun(RCG.remoteCommand(RCG.ARGV_SCRIPT, DFG.gradPrecheckArgv(base)), 20000);'] },   // row 44: the graduation's sshRun, its one call (the precheck, built: record 4445) below it in the same function
      [`src/server/mounts-plugins-wiring.js\u0000${['const child = execFile(', "'ssh', [...hosts.sshArgs(h, { multiplex: true }), '--', inv.remote],"].join('')}`]: { win: [-4, -1], proofs: ['built: RCG.remoteCommand(RCG.ARGV_SCRIPT, DFG.gradInstallArgv(base, dialUrl)) });'] },   // row 45: the installer, inv.remote = the built command three lines above (record 4445; src/dial-facts.js sshInstallInvocation)
    };
    const wordOk = (r) => {
      const p = WORD_PROOF[`${r.file}\u0000${r.at}`]; if (!p) return false;
      const lines = ((texts.find(([f]) => f === r.file) || ['', ''])[1]).split('\n');
      const at = lines.map((l, i) => (l.trim().slice(0, 200) === r.at ? i : -1)).filter((i) => i >= 0);
      return at.length === r.n && at.every((i) => p.proofs.some((needle) => lines.slice(Math.max(0, i + p.win[0]), i + p.win[1] + 1).some((l) => l.includes(needle))));
    };
    const classOk = FIX.rows.every((r) => {
      if (r.cls === 'built') return r.at.includes('remoteCommand(') || wordOk(r) || (r.file === 'src/machine-mounts.js' && r.at.includes(['execFile(', "'ssh', sshArgs"].join('')) && argvProof)
        || (r.file === 'src/remote-fs.js' && /\bthis\._(?:run|spawn)\(/.test(r.at) && !/\bunbuilt: true\b/.test(r.at) && rfsGate);   // (ii-a): its runners refuse a bare string   // the needle in two pieces: ci.mjs's tier rule reads a spawn-family call naming ssh in one literal as a run of ssh
      if (r.cls === 'argv') return r.file === 'src/machine-mounts.js' && r.at.includes('._run(') && argvProof;
      if (r.cls === 'none') return /\['-G',|'-O', 'exit'|'ProxyCommand=' \+ \['ssh'/.test(r.at) || (r.file === 'src/sysinfo.js' && /\b_run\(bin, args/.test(r.at));   // sysinfo: the hub's own starter of a LOCAL program
      return r.cls === 'debt';
    });
    const debt = FIX.rows.filter((r) => r.cls === 'debt').reduce((a, r) => a + r.n, 0), built = FIX.rows.filter((r) => r.cls === 'built').length;
    const debtOf = (rows) => rows.filter((r) => r.cls === 'debt').reduce((m, r) => { m[r.file] = (m[r.file] || 0) + r.n; return m; }, {});
    const overLedger = (rows) => Object.entries(debtOf(rows)).filter(([f, n]) => FOUNDING[f] == null || n > FOUNDING[f]).map(([f, n]) => `${f} ${n}/${FOUNDING[f] ?? 'none'}`);
    const over = overLedger(FIX.rows);
    // the six start roads r11657 named stand in rows (the terminal start, the chat start, the attach helper, the restore, the agent's transport, rsync);
    // B-3972 unit (ii-c) (主开发 r11876) moved THREE onto the builder — the terminal, the chat's keeper road, the restore: BUILT rows now; the
    // other three stay in the debt
    const SIX = [['src/spawn/ssh.js', "try { spawnArgs = [...hosts.sshArgs(h, { tty: true, reverse: ra.reverse }), '--', RC.remoteCommand(TERMINAL_SCRIPT(", 'built'], ['src/spawn/ssh.js', "try { spawnArgs = [...hosts.sshArgs(h, { reverse: ra.reverse }), '-T', '--', RC.remoteCommand(KEEPER_SCRIPT, [inner])]; }", 'built'],
      ['src/spawn/ssh.js', 'sshArgs: hosts.sshArgs(h, { reverse: ra.reverse }),', 'debt'], ['src/server/boot-restore.js', 'try { sshArgs = [...hosts.sshArgs(h, rport ?', 'built'], ['src/hosts.js', "sshBin: 'ssh', sshArgs: this.sshArgs(h, { multiplex: true }), get remoteCmd()", 'debt'], ['src/ctx-sync.js', "execFile('rsync', args,", 'debt']];
    const sixSeen = SIX.every(([f, needle, cls]) => FIX.rows.some((r) => r.file === f && r.at.includes(needle) && r.cls === cls));
    // RED (r11657): one more start whose program is held in a VARIABLE, planted in a copy of src/spawn/ssh.js's text — unseen
    const planted = texts.map(([f, t]) => (f === 'src/spawn/ssh.js' ? [f, `${t}\nconst __prog = 'ssh'; require('child_process').spawn(__prog, ['-T', __host, __cmd]);\n`] : [f, t]));
    // r13180: THE TREE SCANNED ONCE — a red re-scans only the ONE file it plants into; that file's sites from its planted text REPLACE its
    // own (never added to them), every other file's are the one scan's (their text the same); the same scan and inReach read the planted text
    const withFile = (file, text) => { const m = new Map([...sites].filter(([, x]) => x.file !== file)); for (const [k, x] of scan([[file, text]])) m.set(k, x); return m; };
    const textOf = (file) => (texts.find(([f]) => f === file) || [file, ''])[1];
    const red = census(FIX.rows, withFile('src/spawn/ssh.js', planted.find(([f]) => f === 'src/spawn/ssh.js')[1]));
    // RED (F3 (b)): a runner taken as a value — bound — and called under its new name, planted in a copy of src/hosts.js's text: unseen
    const aliasLine = 'const __run = this._ssh.bind(this); await __run(h, `cat ${__p}`);';
    const redAlias = census(FIX.rows, withFile('src/hosts.js', `${textOf('src/hosts.js')}\n${aliasLine}\n`));
    // RED (F3 (a)): one more debt site in src/hosts.js, its row added to a copy of the fixture beside it — the census sees it, the ledger refuses it
    const raisedLine = 'const __out = await this._ssh(h, `cat ${__p}`);';
    const raisedRows = [...FIX.rows, { file: 'src/hosts.js', at: raisedLine, n: 1, cls: 'debt' }];
    const redRaise = census(raisedRows, withFile('src/hosts.js', `${textOf('src/hosts.js')}\n${raisedLine}\n`));
    const raiseOver = overLedger(raisedRows);
    ok(c.unseen.length === 0 && c.stale.length === 0 && classOk && !over.length && built >= 3 && argvProof && sixSeen && red.unseen.length === 1 && redAlias.unseen.length === 1 && redRaise.unseen.length === 0 && raiseOver.length === 1,
      `${[...sites.values()].reduce((a, s) => a + s.n, 0)} lines in the reach, each in its row: ${built} built rows, the machine-mounts runner building every command (argv), the six start roads in their rows (three built by (ii-c), three in the debt), ${debt} debt sites, each file at or under its FOUNDING count (the ledger: it only falls) — RED (a start whose program is held in a variable, planted in a copy of src/spawn/ssh.js): ${red.unseen.length} unseen; RED (a runner bound and called under another name, planted in a copy of src/hosts.js): ${redAlias.unseen.length} unseen; RED (one more debt site in src/hosts.js, its row added to a copy of the fixture): the ledger refuses ${raiseOver.join(', ')}`,
      JSON.stringify({ unseen: c.unseen.map((s) => `${s.file} ${s.at.slice(0, 90)} ×${s.n}`), stale: c.stale.map((r) => `${r.file} ${r.at.slice(0, 90)} ×${r.n}`), debt, over, sixSeen }));
  }

  console.log('⑧ NOTHING THE SIGNED DEVICE AGENT BUNDLES: its require graph reaches none of the files units (i) and (ii-a) change');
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
    const THREE = ['src/remote-command.js', 'src/hosts.js', 'src/machine-mounts.js', 'src/loop-census.js', 'src/remote-fs.js', 'src/routes/files.js'];   // r11683 F3 (e); (ii-a) the two it changes
    const g = reach('src/agentd/agentd.js'), redG = reach('src/agentd/agentd.js', "\nrequire('../remote-command.js');\n");
    ok(g.size > 10 && THREE.every((f) => !g.has(f)) && redG.has('src/remote-command.js'),
      `the agent's require graph (${g.size} files from src/agentd/agentd.js) holds none of ${THREE.join(', ')}: the hub builds the command, the machine's sh runs it as it runs any — RED (a require planted in a copy of its text): reached`);
  }
  console.log('⑨ (ii-a) src/remote-fs.js\'s ROADS, driven for real through its REAL runners: no marker, every name byte for byte');
  {
    const { RemoteFs } = require(path.join(REPO, 'src/remote-fs.js'));
    const HOSTILE = ["a'b", `x\\'; touch ${MARK}; #`, `$(touch ${MARK})`, `\`touch ${MARK}\``, `;touch ${MARK}`, '-n', '*', '漢字 名前', 'a\\', '!x', 'a b'];
    const hasTar = !!has('tar'), hasZip = !!has('zip');
    if (!SHELLS.length) notFormed('⑨ the roads', 'no shell found on this machine');
    else {
      const rows = [], LINK = `$(touch ${MARK}) link`;
      const shell9 = async ([sname, argv]) => {   // r13180: one shell's scene — its own folder, home, bin, sent log, stand-in ssh and RemoteFs: the shells run side by side
        const d = freshDir('rfs9'), home = path.join(d, 'home'), dir = path.join(home, 'dir'), bin = path.join(d, 'bin'), sentLog = path.join(d, 'sent');
        fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(bin); fs.mkdirSync(path.join(dir, 'sub dir'));
        HOSTILE.forEach((n, i) => fs.writeFileSync(path.join(dir, n), `content of ${i}\n`));
        fs.symlinkSync(path.join(dir, 'sub dir'), path.join(dir, LINK));
        // the stand-in ssh: its LAST argument is the command; run as sshd runs it, by THIS login shell, in the scene's folder
        fs.writeFileSync(path.join(bin, 'ssh'), `#!/bin/sh\nfor a; do last=$a; done\nprintf '%s\\0' "$last" >> '${sentLog}'\ncd '${d}' && exec ${argv.join(' ')} -c "$last"\n`, { mode: 0o755 });   // one record a command, NUL-separated (the save's own script spans lines)
        const env = { ...ENV, PATH: `${bin}:${ENV.PATH}`, HOME: home };
        const hosts = { get: (id) => ({ id, name: 'm9', transport: 'ssh' }), sshArgs: () => ['m9'], sshEnv: () => env, dataPlaneOn: () => false };
        const rfs = new RemoteFs(hosts); rfs._win = async () => null; rfs._dev = async () => null;
        const streamed = (child) => new Promise((resolve) => { const out = []; child.stdout.on('data', (b) => out.push(b)); child.on('close', (code) => resolve({ code, bytes: Buffer.concat(out) })); });
        const got = {}, bad = [];
        const step = async (name, fn) => { try { got[name] = await fn(); } catch (e) { bad.push(`${name}: ${(e && e.message) || e}`); } };
        await step('home', () => rfs.home('h9'));
        await step('list', () => rfs.list('h9', dir));
        const f0 = path.join(dir, HOSTILE[1]), f2 = path.join(dir, HOSTILE[2]);
        await step('info', () => rfs.info('h9', f0));
        await step('read', () => rfs.readText('h9', f2));
        await step('range', () => rfs.readBinary('h9', f2, 3, 4));
        await step('stat', () => rfs.stat('h9', f0));
        await step('standsAt', () => rfs.standsAt('h9', f0));
        await step('standsMany', () => rfs.standsMany('h9', [...HOSTILE.map((n) => path.join(dir, n)), path.join(dir, 'not here')]));
        await step('tildeStands', () => rfs.standsAt('h9', `~/dir/${HOSTILE[0]}`));
        const nd = path.join(dir, `new ${HOSTILE[3]}`);
        await step('mkdir', async () => { await rfs.mkdir('h9', nd); return fs.statSync(nd).isDirectory(); });
        await step('copy', async () => { await rfs.copy('h9', f0, path.join(nd, HOSTILE[4])); return fs.readFileSync(path.join(nd, HOSTILE[4]), 'utf8'); });
        await step('rename', async () => { await rfs.rename('h9', path.join(nd, HOSTILE[4]), path.join(nd, HOSTILE[5])); return fs.existsSync(path.join(nd, HOSTILE[5])) && !fs.existsSync(path.join(nd, HOSTILE[4])); });
        await step('move', async () => { await rfs.move('h9', path.join(nd, HOSTILE[5]), path.join(nd, HOSTILE[6])); return fs.existsSync(path.join(nd, HOSTILE[6])); });
        await step('remove', async () => { await rfs.remove('h9', path.join(nd, HOSTILE[6])); return !fs.existsSync(path.join(nd, HOSTILE[6])); });
        // r11917 W2: a person's everyday writes and the folder's size, by RemoteFs write (the save, the upload) and stat with its du
        await step('write', async () => { await rfs.write('h9', path.join(dir, `new ${HOSTILE[9]}`), Buffer.from('a new file\n')); return fs.readFileSync(path.join(dir, `new ${HOSTILE[9]}`), 'utf8'); });
        await step('save', async () => { await rfs.write('h9', path.join(dir, HOSTILE[8]), Buffer.from('saved again\n')); return fs.readFileSync(path.join(dir, HOSTILE[8]), 'utf8'); });
        await step('statDu', () => rfs.stat('h9', dir, true));
        await step('download', () => { let child = null; rfs._streamChild = (c) => { child = c; }; rfs.downloadTo('h9', f2, { headersSent: false, setHeader() {}, removeHeader() {}, status() { return this; }, json() {} }); return child ? streamed(child) : null; });
        if (hasTar) {
          const tarAt = path.join(home, `pack ${HOSTILE[7]}.tar`), ARCH = [0, 2, 3, 10].map((i) => HOSTILE[i]);   // no backslash: GNU tar's verbose listing escapes it
          await step('makeArchive', async () => { await rfs.makeArchive('h9', tarAt, dir, ARCH); return fs.existsSync(tarAt); });
          await step('archiveList', () => rfs.archiveList('h9', tarAt));
          const outLocal = path.join(d, 'entry.out');
          await step('archiveEntry', async () => { await rfs.archiveExtractEntry('h9', tarAt, HOSTILE[2], outLocal); return fs.readFileSync(outLocal, 'utf8'); });
          const xd = path.join(home, `out ${HOSTILE[8]}`);
          await step('archiveExtract', async () => { await rfs.archiveExtract('h9', tarAt, xd); return fs.readFileSync(path.join(xd, HOSTILE[0]), 'utf8'); });
          await step('fetchToLocal', async () => { await rfs.fetchToLocal('h9', f0, path.join(d, 'fetched')); return fs.readFileSync(path.join(d, 'fetched'), 'utf8'); });
        }
        if (hasZip) await step('zip', () => { let child = null; rfs._streamChild = (c) => { child = c; }; rfs.downloadZipTo('h9', path.join(dir, 'sub dir'), { headersSent: false, setHeader() {}, removeHeader() {}, status() { return this; }, json() {} }); return child ? streamed(child) : null; });
        const sent = fs.existsSync(sentLog) ? fs.readFileSync(sentLog, 'utf8').split('\0').filter(Boolean) : [];
        const names = (got.list && got.list.items || []).map((i) => i.name);
        const want = {
          home: got.home === home,
          list: HOSTILE.every((n) => names.includes(n)) && (got.list.items.find((i) => i.name === LINK) || {}).isDirectory === true,
          info: !!got.info && got.info.isDirectory === false && got.info.size === 'content of 1\n'.length,
          read: !!got.read && got.read.content === 'content of 2\n',
          range: Buffer.isBuffer(got.range) && got.range.toString() === 'tent',
          stat: !!got.stat && got.stat.size === 'content of 1\n'.length,
          standsAt: got.standsAt === true && got.tildeStands === true,
          standsMany: Array.isArray(got.standsMany) && got.standsMany.join() === [...HOSTILE.map(() => true), false].join(),
          writes: got.mkdir === true && got.copy === 'content of 1\n' && got.rename === true && got.move === true && got.remove === true,
          saved: got.write === 'a new file\n' && got.save === 'saved again\n',
          sized: !!got.statDu && got.statDu.du > 0 && /directory/i.test(String(got.statDu.kind)),
          download: !!got.download && got.download.code === 0 && got.download.bytes.toString() === 'content of 2\n',
          ...(hasTar ? { archive: got.makeArchive === true && !!got.archiveList && [0, 2, 3, 10].every((i) => got.archiveList.entries.some((e) => e.name === HOSTILE[i])) && got.archiveEntry === 'content of 2\n' && got.archiveExtract === 'content of 0\n' && got.fetchToLocal === 'content of 1\n' } : {}),
          ...(hasZip ? { zip: !!got.zip && got.zip.code === 0 && got.zip.bytes.subarray(0, 2).toString() === 'PK' } : {}),
        };
        // r11917 W2 · B-3972 unit 2 (主开发 r14384 / r14388): the save's own command is the builder's now (its fixed script, its five
        // values encoded arguments): EVERY command is the builder's; the saves are counted by their script's own word
        const saveLine = (c) => RC.isBuilt(c) && c.includes('VS-SAVE-SAFE');
        return { shell: sname, failed: Object.keys(want).filter((k) => !want[k]), bad, marked: marked(d) || marked(home) || marked(dir), unbuilt: sent.filter((c) => !RC.isBuilt(c)).length, saves: sent.filter(saveLine).length, sent: sent.length };
      };
      for (const row of await Promise.all(SHELLS.map(shell9))) rows.push(row);   // the rows in SHELLS' order
      if (!hasTar) notFormed('⑨ the archive roads', 'no tar on this machine');
      if (!hasZip) notFormed('⑨ the folder zip', 'no zip on this machine');
      // the listing's link test under the fish MODEL: the release's line (names inline through shq) for a link named «x\'; touch M; #»
      // reads as TWO commands; the built command this tree sends reads as ONE with its intended words (MODELS, said as models)
      const M = globalThis.__vsB3972Models, shq9 = (x) => `'${String(x).replace(/'/g, `'\\''`)}'`, LN = `x\\'; touch ${MARK}; #`;
      const releaseLine = `[ -d ${shq9(path.posix.join('/w', LN))} ] && echo ${shq9(LN)}`;
      const rfsSrc = readRel('src/remote-fs.js'), linksSh = /const LINKS_SH = `([^`]*)`;/.exec(rfsSrc);
      const LINKS = linksSh ? linksSh[1].split("${dec('b', 1)}").join(RC.decodeArg('b', 1)).split('\\${n%.}').join('${n%.}').split('\\\\n').join('\\n') : null;
      const builtLine = LINKS ? RC.remoteCommand(LINKS, ['/w', LN]) : '';
      const fishRelease = M ? M.fishModel(releaseLine) : null;
      ok(rows.every((x) => !x.failed.length && !x.bad.length && !x.marked && x.unbuilt === 0 && x.saves >= 2 && x.sent > 10) && !!M && !!LINKS && fishRelease && fishRelease.cmds && fishRelease.cmds.some((c) => c[0] === 'touch' && c[1] === MARK) && M.oneCommand(M.fishModel, builtLine, ['sh', '-c', LINKS, 'sh', RC.encodeArg('/w'), RC.encodeArg(LN)]),
        `the roads under ${rows.map((x) => `${x.shell} (${x.sent} commands, every one the builder's — the ${x.saves} saves' among them)`).join(', ')}: a folder of ${HOSTILE.length} hostile names and a link named «${LINK}» — listed (the link a folder), read, previewed, a range read, stated, stood (a «~/» path as shqp read it), made, copied, renamed, moved, removed, written (a new file and a save over one), its folder sized (du), downloaded${hasTar ? ', archived, listed, an entry previewed, extracted, fetched' : ''}${hasZip ? ', zipped' : ''}; no marker made — the listing's link test under the fish MODEL: the release's line ${fishRelease && fishRelease.cmds ? fishRelease.cmds.length : '?'} commands, a «touch» among them; the built one ONE (said as a model)`, JSON.stringify(rows));
      // r11898 (B-3972): the listing under busybox, its RED — busybox's sh and ash run busybox's OWN find (no -printf) and stat (its «stat -f»
      // is the FILE SYSTEM's status): the release's lines (scripts/fixtures/b3972-release-listing.txt, in a copy of this tree's
      // remote-fs.js) list NOTHING of the folder under the same shell; the tip's list every name (and the rows above hold it to every road)
      // the tip's listing loop, from its one stat probe to its sort: what a red copy replaces with older lines (fixtures from git)
      const LISTING_RE = /^      \+ `sf=; case \$\(stat -c[\s\S]*?\| LC_ALL=C sort`, \[d\]\);$/m;
      const BUSY = SHELLS.filter(([sname]) => /^busybox /.test(sname));
      if (!BUSY.length) notFormed('⑨ the listing under busybox (its red)', 'no busybox on this machine');
      else {
        const OLD = MC.load('src/remote-fs.js', anchored(rfsSrc, LISTING_RE, () => readRel('scripts/fixtures/b3972-release-listing.txt').trimEnd(), 'the release listing (r11898)'), 'release-listing').RemoteFs;
        const busy = [];
        for (const [sname, argv] of BUSY) {
          const d = freshDir('rfs9b'), home = path.join(d, 'home'), dir = path.join(home, 'dir'), bin = path.join(d, 'bin');
          fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(bin);
          HOSTILE.forEach((n, i) => fs.writeFileSync(path.join(dir, n), `content of ${i}\n`));
          fs.writeFileSync(path.join(bin, 'ssh'), `#!/bin/sh\nfor a; do last=$a; done\ncd '${d}' && exec ${argv.join(' ')} -c "$last"\n`, { mode: 0o755 });
          const env = { ...ENV, PATH: `${bin}:${ENV.PATH}`, HOME: home };
          const hosts = { get: (id) => ({ id, name: 'm9', transport: 'ssh' }), sshArgs: () => ['m9'], sshEnv: () => env, dataPlaneOn: () => false };
          const listed = async (RF) => { const r = new RF(hosts); r._win = async () => null; r._dev = async () => null; try { const items = (await r.list('h9', dir)).items; return HOSTILE.filter((n) => items.some((i) => i.name === n)).length; } catch (e) { return `threw: ${(e && e.message) || e}`; } };
          busy.push({ shell: sname, tip: await listed(RemoteFs), old: await listed(OLD), marked: marked(d) || marked(home) || marked(dir) });
        }
        ok(busy.every((x) => x.tip === HOSTILE.length && x.old === 0 && !x.marked),
          `the listing under ${busy.map((x) => x.shell).join(', ')} (busybox's OWN find and stat): the tip lists all ${HOSTILE.length} hostile names — RED (the release's lines, scripts/fixtures/b3972-release-listing.txt, in a copy): ${busy.map((x) => `${x.shell} ${x.old}`).join(', ')} of them listed`, JSON.stringify(busy));
      }
      // r11901 W1 (B-3972): the stat form asked ONCE a listing — a stand-in find without -printf (the loop's road) and a stand-in stat
      // that counts its starts, answering the format-letter form (GNU's), the BSD form, or neither: a folder of N entries costs N starts
      // and the probe (one start where the format-letter form answers, two where only the BSD one does or none does — and then none an
      // entry); every name listed, the folder a folder, each size known where a form answered and NOT KNOWN (null) where none did.
      // RED: the unit's first lines (each entry asking both forms, scripts/fixtures/b3972-listing-each-entry.txt) in a copy: 2N under BSD
      const realStat = has('stat'), realFind = has('find');
      if (!realStat || !realFind) notFormed('⑨ the stat form asked once a listing (r11901)', 'no stat or find on this machine');
      else {
        const EACH = MC.load('src/remote-fs.js', anchored(rfsSrc, LISTING_RE, () => readRel('scripts/fixtures/b3972-listing-each-entry.txt').trimEnd(), 'the listing each entry asking both forms (r11901)'), 'listing-each-entry').RemoteFs;
        const STAT_OF = {
          gnu: `case "$1" in -c) exec ${realStat} "$@";; *) exit 1;; esac`,
          bsd: `case "$1" in -f) [ "$2" = '%HT|%z|%m' ] || exit 1; t=$(${realStat} -c %F -- "$3") || exit 1; case $t in directory) t=Directory;; 'symbolic link') t='Symbolic Link';; *) t='Regular File';; esac; printf '%s|%s|%s\\n' "$t" "$(${realStat} -c %s -- "$3")" "$(${realStat} -c %Y -- "$3")";; *) echo "stat: illegal option -- \${1#-}" >&2; exit 1;; esac`,
          none: 'exit 1',
        };
        const N = HOSTILE.length + 1, once = [];
        for (const [form, which, RF] of [['gnu', 'tip', RemoteFs], ['bsd', 'tip', RemoteFs], ['none', 'tip', RemoteFs], ['bsd', 'first', EACH]]) {
          const d = freshDir('rfs9w'), home = path.join(d, 'home'), dir = path.join(home, 'dir'), bin = path.join(d, 'bin'), count = path.join(d, 'stat-starts');
          fs.mkdirSync(path.join(dir, 'sub dir'), { recursive: true }); fs.mkdirSync(bin);
          HOSTILE.forEach((n, i) => fs.writeFileSync(path.join(dir, n), `content of ${i}\n`));
          fs.writeFileSync(path.join(bin, 'stat'), `#!/bin/sh\necho x >> '${count}'\n${STAT_OF[form]}\n`, { mode: 0o755 });
          fs.writeFileSync(path.join(bin, 'find'), `#!/bin/sh\nfor a; do [ "$a" = -printf ] && exit 1; done\nexec ${realFind} "$@"\n`, { mode: 0o755 });
          fs.writeFileSync(path.join(bin, 'ssh'), `#!/bin/sh\nfor a; do last=$a; done\ncd '${d}' && exec sh -c "$last"\n`, { mode: 0o755 });
          const env = { ...ENV, PATH: `${bin}:${ENV.PATH}`, HOME: home };
          const hosts = { get: (id) => ({ id, name: 'm9', transport: 'ssh' }), sshArgs: () => ['m9'], sshEnv: () => env, dataPlaneOn: () => false };
          const r = new RF(hosts); r._win = async () => null; r._dev = async () => null;
          let items = null, err = '';
          try { items = (await r.list('h9', dir)).items; } catch (e) { err = String((e && e.message) || e).slice(0, 200); }
          const starts = fs.existsSync(count) ? fs.readFileSync(count, 'utf8').split('\n').filter(Boolean).length : 0;
          const named = items ? HOSTILE.filter((n) => items.some((i) => i.name === n)).length : 0;
          const sub = items && items.find((i) => i.name === 'sub dir');
          const sized = !!items && HOSTILE.every((n, i) => { const it = items.find((x) => x.name === n); return !!it && it.isDirectory === false && it.size === (form === 'none' ? null : `content of ${i}\n`.length); });
          once.push({ form, which, starts, named, folder: !!sub && sub.isDirectory === true, sized, err });
        }
        const WANT = { gnu: N + 1, bsd: N + 2, none: 2 }, tipRows = once.filter((x) => x.which === 'tip'), first = once.find((x) => x.which === 'first');
        ok(tipRows.every((x) => x.starts === WANT[x.form] && x.named === HOSTILE.length && x.folder && x.sized && !x.err) && !!first && first.starts === 2 * N,
          `the listing's stat form asked ONCE a listing (r11901): a folder of ${N} entries (a stand-in find without -printf, a stand-in stat counting its starts) — ${tipRows.map((x) => `${x.form} form ${x.starts} starts`).join(', ')} (${N} an entry and the probe; none answering: the probe alone); every name listed, the folder a folder, each size known where a form answered, NOT KNOWN (null) where none did — RED (the unit's first lines, each entry asking both forms, in a copy): ${first ? first.starts : '?'} starts under the BSD form`, JSON.stringify(once));
      }
      // r11915 (B-3972): THE ARCHIVE ON A TAR THAT READS NO LIST OF NAMES (busybox's own: no «--null», no «-T»). Under busybox sh and ash the
      // tip makes an archive of hostile names in ONE command (the roads above hold every name of it); a selection past one command is
      // refused BY NAME before anything is written — the folder and its parent as they were (the probe wrote nothing) — where GNU tar
      // under sh makes the same selection in parts — RED (the follow's own road, a copy: the list always): under busybox, not made
      if (!BUSY.length || !hasTar) notFormed('⑨ the archive on a tar that reads no list (busybox)', !BUSY.length ? 'no busybox on this machine' : 'no tar on this machine');
      else {
        const LISTONLY = MC.load('src/remote-fs.js', anchored(rfsSrc, 'if tar -cf /dev/null --null -T /dev/null >/dev/null 2>&1; then : > "$l" || exit 1; echo list; else echo args; fi', ': > "$l" || exit 1; echo list', 'the follow\'s own road (the list always)'), 'archive-list-only').RemoteFs;
        // r11917 W1: NO START MORE WHERE TAR READS A LIST — the road is said by the first step's own command; RED (the unit's first form, its
        // probe a command of its own: scripts/fixtures/b3972-archive-probe-own-start.txt, its makeArchive from git, in a copy): one start more
        const MA = rfsSrc.slice(rfsSrc.indexOf('  async makeArchive('), rfsSrc.indexOf('\n  // Directory autocomplete'));
        const OWNSTART = MC.load('src/remote-fs.js', anchored(rfsSrc, MA, () => readRel('scripts/fixtures/b3972-archive-probe-own-start.txt'), 'the unit\'s first archive (its probe its own start)'), 'archive-probe-own-start').RemoteFs;
        // r11971: a name beginning with a dash and one beginning with an at-sign ride the one-command road too — the dash's member stands as
        // typed after «--» (inert, measured), the at-sign's is «./@…» (on every tar: both roads put it behind «./»)
        const DASH_N = '-n x', AT_N = '@at name', SMALL = [...[0, 2, 3, 10].map((i) => HOSTILE[i]), DASH_N, AT_N];
        const membersOf = (tarAt) => { const r = cp.spawnSync(has('tar'), ['-tf', tarAt], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.split('\n').filter(Boolean) : null; };
        const membersRight = (ms) => !!ms && SMALL.every((n) => ms.includes(n === AT_N ? `./${n}` : n)) && !ms.includes(AT_N);
        const MANY = Array.from({ length: 300 }, (_, i) => `${String(i).padStart(4, '0')} ${'名'.repeat(20)} ${'x'.repeat(40)}`);   // ~357 encoded characters each: past one command
        const sceneOf = (argv) => {
          const d = freshDir('rfs9t'), home = path.join(d, 'home'), dir = path.join(home, 'dir'), bin = path.join(d, 'bin');
          fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(bin);
          [...SMALL, ...MANY].forEach((n, i) => fs.writeFileSync(path.join(dir, n), `content of ${i}\n`));
          const startsF = path.join(d, 'starts');   // one line a start (W1: the starts counted)
          fs.writeFileSync(path.join(bin, 'ssh'), `#!/bin/sh\necho x >> '${startsF}'\nfor a; do last=$a; done\ncd '${d}' && exec ${argv.join(' ')} -c "$last"\n`, { mode: 0o755 });
          const env = { ...ENV, PATH: `${bin}:${ENV.PATH}`, HOME: home };
          const hosts = { get: (id) => ({ id, name: 'm9', transport: 'ssh' }), sshArgs: () => ['m9'], sshEnv: () => env, dataPlaneOn: () => false };
          const rfsOf = (RF) => { const r = new RF(hosts); r._win = async () => null; r._dev = async () => null; return r; };
          const starts = () => (fs.existsSync(startsF) ? fs.readFileSync(startsF, 'utf8').split('\n').filter(Boolean).length : 0);
          return { d, home, dir, rfsOf, starts };
        };
        const tried = async (fn) => { try { await fn(); return { made: true }; } catch (e) { return { made: false, code: e && e.code, words: String((e && e.message) || e).slice(0, 220) }; } };
        const both = (sc) => [...fs.readdirSync(sc.dir), '|', ...fs.readdirSync(sc.home)].sort().join('\n');
        const arch = [];
        for (const [sname, argv] of [...BUSY, ['sh', ['sh']]]) {
          const busy = argv[0] === 'busybox', sc = sceneOf(argv), small = path.join(sc.home, 'small.tar'), many = path.join(sc.home, 'many.tar');
          const s0 = sc.starts(), tip = await tried(() => sc.rfsOf(RemoteFs).makeArchive('h9', small, sc.dir, SMALL)), s1 = sc.starts();
          const own = await tried(() => sc.rfsOf(OWNSTART).makeArchive('h9', path.join(sc.home, 'small-own.tar'), sc.dir, SMALL)), s2 = sc.starts();
          const red = busy ? await tried(() => sc.rfsOf(LISTONLY).makeArchive('h9', path.join(sc.home, 'small-red.tar'), sc.dir, SMALL)) : null;
          const before = both(sc), m = await tried(() => sc.rfsOf(RemoteFs).makeArchive('h9', many, sc.dir, MANY)), after = both(sc);
          arch.push({ shell: sname, busy, tip: { ...tip, there: fs.existsSync(small), starts: s1 - s0, members: fs.existsSync(small) ? membersRight(membersOf(small)) : false }, own: { ...own, starts: s2 - s1 }, red, many: { ...m, there: fs.existsSync(many), untouched: before === after }, marked: marked(sc.d) || marked(sc.home) || marked(sc.dir) });
        }
        const bb = arch.filter((x) => x.busy), gnu = arch.find((x) => !x.busy);
        ok(bb.every((x) => x.tip.made && x.tip.there && x.tip.starts === 2 && x.tip.members && x.red && !x.red.made && !x.many.made && x.many.code === 'archive_too_many_names' && !x.many.there && x.many.untouched && !x.marked)
          && !!gnu && gnu.tip.made && gnu.tip.starts === 3 && gnu.tip.members && gnu.own.made && gnu.own.starts === 4 && gnu.many.made && gnu.many.there,
          `the archive on a tar that reads no list of names (${bb.map((x) => x.shell).join(', ')}): ${SMALL.length} hostile names archived in ONE command (2 starts, the first saying the road), «${DASH_N}» a member as typed after «--» and «${AT_N}» stored as «./${AT_N}» (as on GNU tar's list road); ${MANY.length} long names past one command refused by name («archive_too_many_names»), the folder and its parent as they were — GNU tar under sh made the same ${MANY.length} in parts, and the ${SMALL.length} in ${gnu ? gnu.tip.starts : '?'} starts (the first step, one part, the last: no start more) — RED (the follow's own road, a copy: the list always): under busybox, not made; RED (the unit's first form, its probe its own start, a copy): ${gnu ? gnu.own.starts : '?'} starts`,
          JSON.stringify(arch));
      }
    }
  }

  console.log('⑨b (ii-b) src/routes/files.js\'s ROADS, driven for real through RemoteFs\'s REAL runners and its own ssh starts: no marker, every name byte for byte, every command the builder\'s');
  {
    // B-3972 unit (ii-b) (主开发 r11682): files.js's fifteen sites, each road as a person presses it — the REAL files routes (doCopy / doMove,
    // through a handle on a copy of src/routes/files.js) over a REAL RemoteFs (its runners and the routes' own ssh starts reach a stand-in
    // ssh that runs the command by THE LOGIN SHELL UNDER TEST, in the scene's folder, as sshd does): on one machine a FILE replaced and a
    // FILE moved with Replace (the FILE road, the door's own question first: the probe and its mark), a FOLDER replaced (THE THREE-LAYER
    // ROAD: its reader and its merge one script), the size by du, the paste sweep; between two machines a file copied (its reader, the
    // source's size probe, the far writer), a folder copied (its reader, the far staged extract) and a folder replaced (the far merge).
    // Names: the hostile corpus of ⑨, a «~/» path among them. Every command the stand-in got is the builder's (RC.isBuilt); no marker
    // anywhere. The Cancel mark rides test-same-host-merge's legs (its press, under sh). fish / csh / tcsh: rule models (④), said as models
    const { RemoteFs } = require(path.join(REPO, 'src/remote-fs.js'));
    const FR_REL = 'src/routes/files.js', SFW_REL = 'src/safe-fs-worker.js';
    const FR = MC.load(FR_REL, readRel(FR_REL) + '\nmodule.exports.__doCopy = doCopy; module.exports.__doMove = doMove; module.exports.__du = remoteDuBytes; module.exports.__sweep = sweepPasteTemps; module.exports.__scb = stagedCopyBuilt; module.exports.__scl = stagedCopyLine; module.exports.__shsc = sameHostStagedCopy;   // the suite\'s own handles (this copy only)\n', 'files-roads');
    const FRREL = MC.load(FR_REL, anchored(readRel(FR_REL), "RC.remoteCommand('find ~/.vibespace/paste -type f -mtime +0 -exec rm -f -- {} + 2>/dev/null || true')", "RC.remoteCommand('find ~/.vibespace/paste -type f -mmin +1440 -delete 2>/dev/null || true')", 'the release\'s sweep') + '\nmodule.exports.__sweep = sweepPasteTemps;\n', 'files-sweep-release');
    const W = MC.load(SFW_REL, readRel(SFW_REL), 'w-live', { same: true });   // this machine's worker as it is (the routes ask it for local facts only)
    const pool = { call: async (op, x) => W.runOp(op, x).result };
    const answer = () => ({ code: 200, body: null, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; } });
    const H = ["a'b", `x\\'; touch ${MARK}; #`, `$(touch ${MARK})`, `\`touch ${MARK}\``, `;touch ${MARK}`, '-n', '*', '漢字 名前', 'a\\', '!x', 'a b', 'two\nlines'];
    // 主开发 r12142 F4: the corpus holds a name with a new line; the folders read (on one machine and between two) and a far file's folder
    // begin with a dash, under an absolute path (they land); the reader that fails mid-way (a file of the source its owner may not read)
    // under ONE login shell that is not sh (zsh where it stands, else bash, else the first other; sh's own: test-same-host-merge ⑦) —
    // said, the move keeps its source; RED (the source tar's failure unsaid, a copy): the source removed, its unread file LOST
    const ROOTED = typeof process.getuid === 'function' && process.getuid() === 0;   // root reads any file: an unreadable source has no meaning there
    const NOT_SH = (SHELLS.find(([n]) => n === 'zsh') || SHELLS.find(([n]) => n === 'bash') || SHELLS.find(([n]) => n !== 'sh') || [null])[0];
    const FRNOSRC = MC.load(FR_REL, anchored(readRel(FR_REL), ' || echo "VS-SRC-FAILED $?" >&2; } | ( ${merge} ); fi`;', '; } | ( ${merge} ); fi`;', 'the source tar\'s failure said') + '\nmodule.exports.__doMove = doMove;\n', 'files-no-src');
    const rows = [];
    // (主开发 r12439 (1)) the staged start's RED: a copy handing the same script with its names as words of a «set --» line, quoted into the
    // script text and handed as a string the builder did not make (the train form's ledger debt, before this unit)
    const FRSTR = MC.load(FR_REL, anchored(readRel(FR_REL), 'try { child = R.fs._spawn(R.host, RC.remoteCommand(stagedCopyLine(built), stagedCopyArgs(built))); }',
      "try { child = R.fs._spawn(R.host, `sh -c ${require('../remote-fs').shq(`set -- ${[built.from, built.to, path.posix.dirname(built.to), '', '', String(built.replace || '')].map((x) => require('../remote-fs').shq(x)).join(' ')}\n${SYNC_FILE}\n${SYNC_TREE}\n${stagedCopyScript(built)}`)}`, { unbuilt: true }); }",
      'the staged start a string') + '\nmodule.exports.__doCopy = doCopy;\n', 'files-staged-string');
    let stagedRed = [];
    if (!SHELLS.length) notFormed('⑨b the files roads', 'no shell found on this machine');
    const shell9b = async ([sname, argv]) => {   // r13180: one shell's scene — its own folder, home, bin, sent log, stand-in ssh and RemoteFs: the shells run side by side
      const d = freshDir('files9b'), home = path.join(d, 'home'), bin = path.join(d, 'bin'), sentLog = path.join(d, 'sent');
      fs.mkdirSync(home, { recursive: true }); fs.mkdirSync(bin);
      fs.writeFileSync(path.join(bin, 'ssh'), `#!/bin/sh\nfor a; do last=$a; done\nprintf '%s\\0' "$last" >> '${sentLog}'\ncd '${d}' && exec ${argv.join(' ')} -c "$last"\n`, { mode: 0o755 });
      const env = { ...ENV, PATH: `${bin}:${ENV.PATH}`, HOME: home };
      const hosts = { get: (id) => ({ id, name: id, transport: 'ssh' }), sshArgs: () => ['m9b'], sshEnv: () => env, dataPlaneOn: () => false };
      const rfs = new RemoteFs(hosts); rfs._win = async () => null; rfs._dev = async () => null;
      const call = async (fn, body) => { const res = answer(); await fn({ body, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => rfs, safeFs: pool } } }, res); return res; };
      const put = (p, body) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); };
      const read = (p) => (fs.existsSync(p) && fs.statSync(p).isFile() ? fs.readFileSync(p, 'utf8') : null);
      const got = {}, bad = [];
      const step = async (name, fn) => { try { got[name] = await fn(); } catch (e) { bad.push(`${name}: ${(e && e.message) || e}`); } };
      // one machine (h9): a FILE replaced (the destination a «~/» path), a FILE moved with Replace, a FOLDER replaced
      put(path.join(home, 'src', H[1]), 'the new bytes\n'); put(path.join(home, 'rep', H[2]), 'old\n');
      await step('fileReplace', async () => { const r = await call(FR.__doCopy, { src: path.join(home, 'src', H[1]), dest: `~/rep/${H[2]}`, host: 'h9', overwrite: true }); return r.code === 200 && read(path.join(home, 'rep', H[2])) === 'the new bytes\n'; });
      put(path.join(home, 'mv', H[3]), 'moved bytes\n'); put(path.join(home, 'mv', H[4]), 'old\n');
      await step('fileMove', async () => { const r = await call(FR.__doMove, { src: path.join(home, 'mv', H[3]), dest: path.join(home, 'mv', H[4]), host: 'h9', overwrite: true }); return r.code === 200 && read(path.join(home, 'mv', H[4])) === 'moved bytes\n' && !fs.existsSync(path.join(home, 'mv', H[3])); });
      // B-420a's staged road for a copy to a NEW name (主开发 r12439 (1): its start built, the names its arguments): a file, and a folder of every
      // hostile name (its walk: the folders made private, the files, the modes deepest first) into a folder whose name begins with a dash
      put(path.join(home, 'new', H[9]), 'a new copy\n'); fs.mkdirSync(path.join(home, '-newto'), { recursive: true });
      await step('fileNew', async () => { const r = await call(FR.__doCopy, { src: path.join(home, 'new', H[9]), dest: path.join(home, '-newto', H[11]), host: 'h9' }); return r.code === 200 && read(path.join(home, '-newto', H[11])) === 'a new copy\n'; });
      const T0 = path.join(home, 'new', `tree ${H[0]}`), T0N = path.join(home, '-newto', `copied ${H[9]}`); H.forEach((n, i) => put(path.join(T0, 'in', n), `copied ${i}\n`));
      await step('folderNew', async () => { const r = await call(FR.__doCopy, { src: T0, dest: T0N, host: 'h9' }); return r.code === 200 && H.every((n, i) => read(path.join(T0N, 'in', n)) === `copied ${i}\n`) && !fs.readdirSync(path.dirname(T0N)).some((x) => x.includes('.vs-partial')); });
      // 主开发 r12517 (2): a move with Replace onto a FOLDER is refused in the move's own words, said WHOLE (the script fills «@@» with the name's
      // last part), the folder's name holding the two at-signs itself; nothing moved, nothing inside the folder touched
      put(path.join(home, 'mvr', H[1]), 'not moved\n'); const FD = path.join(home, 'mvr', `dir@@ ${H[0]}`); put(path.join(FD, 'inside.txt'), 'kept\n');
      await step('moveOntoFolder', async () => { const r = await call(FR.__doMove, { src: path.join(home, 'mvr', H[1]), dest: FD, host: 'h9', overwrite: true }); return r.code === 400 && !!r.body && r.body.error === `${path.posix.basename(FD)} is a folder, not a file — nothing was replaced` && read(path.join(home, 'mvr', H[1])) === 'not moved\n' && read(path.join(FD, 'inside.txt')) === 'kept\n'; });
      const T1 = path.join(home, '-from', `tree ${H[2]}`), T2 = path.join(home, 'into', `site ${H[7]}`);
      H.forEach((n, i) => put(path.join(T1, n), `new ${i}\n`)); put(path.join(T2, H[0]), 'old 0\n'); put(path.join(T2, 'keep.txt'), 'kept\n');
      await step('folderReplace', async () => { const r = await call(FR.__doCopy, { src: T1, dest: T2, host: 'h9', overwrite: true }); return r.code === 200 && H.every((n, i) => read(path.join(T2, n)) === `new ${i}\n`) && read(path.join(T2, 'keep.txt')) === 'kept\n' && !fs.readdirSync(T2).some((x) => x.startsWith('.vs-partial')); });
      await step('du', async () => (await FR.__du(rfs, 'h9', T1)) > 0);
      const stale = path.join(home, '.vibespace', 'paste', `old ${H[6]}`); put(stale, 'x\n'); const ago = (Date.now() - 2 * 86400000) / 1000; fs.utimesSync(stale, ago, ago);
      await step('sweep', async () => { FR.__sweep(rfs, `h9-${sname}`); for (let i = 0; i < 100 && fs.existsSync(stale); i++) await new Promise((r) => setTimeout(r, 50)); return !fs.existsSync(stale); });
      // its RED where the shell runs BusyBox's own find (machine 1): the release's «-mmin +1440 -delete» (a copy) removes nothing there
      // (主开发 r12111) the red reads the file only once the command it handed has ENDED: the copy's sweep gets a runner that keeps the
      // promise of what it runs — a command that never ran, or has not ended, is no red
      if (argv[0] === 'busybox') { const old = path.join(home, '.vibespace', 'paste', 'old red'); put(old, 'x\n'); fs.utimesSync(old, ago, ago); const ran = []; FRREL.__sweep({ _run: (h, c, o) => { const pr = rfs._run(h, c, o); ran.push(pr); return pr; } }, `h9r-${sname}`); const ends = await Promise.allSettled(ran); got.sweepRed = ran.length === 1 && ends[0].status === 'fulfilled' ? (fs.existsSync(old) ? true : 'the release swept') : `the release's sweep did not run to its end (${ran.length} started)`; }
      // two machines (h9 → h10, both this scene): a file, a folder new there, a folder replaced there
      put(path.join(home, 'x', H[5]), 'far bytes\n');
      await step('crossFile', async () => { const r = await call(FR.__doCopy, { src: path.join(home, 'x', H[5]), dest: path.join(home, '-y', H[8]), srcHost: 'h9', destHost: 'h10' }); return r.code === 200 && read(path.join(home, '-y', H[8])) === 'far bytes\n'; });
      const T3 = path.join(home, '-far', `tree ${H[3]}`); H.forEach((n, i) => put(path.join(T3, n), `far ${i}\n`));
      await step('crossFolder', async () => { const r = await call(FR.__doCopy, { src: T3, dest: path.join(home, 'there', `copy ${H[9]}`), srcHost: 'h9', destHost: 'h10' }); return r.code === 200 && H.every((n, i) => read(path.join(home, 'there', `copy ${H[9]}`, n)) === `far ${i}\n`); });
      const T4 = path.join(home, 'there2', `site ${H[10]}`); put(path.join(T4, H[0]), 'old 0\n'); put(path.join(T4, 'keep.txt'), 'kept\n');
      await step('crossReplace', async () => { const r = await call(FR.__doCopy, { src: T3, dest: T4, srcHost: 'h9', destHost: 'h10', overwrite: true }); return r.code === 200 && H.every((n, i) => read(path.join(T4, n)) === `far ${i}\n`) && read(path.join(T4, 'keep.txt')) === 'kept\n'; });
      if (sname === NOT_SH && !ROOTED) {
        const unread = (tag) => { const s = path.join(home, tag, 'proj'), t = path.join(home, tag, 'site'), y = path.join(s, 'sub', 'y.txt'); put(path.join(s, 'x.txt'), 'new x\n'); put(y, 'new y\n'); put(path.join(t, 'keep.txt'), 'kept\n'); fs.chmodSync(y, 0o000); return { s, t, y }; };
        const u = unread('-unread'), v = unread('-unread-red');
        await step('unreadMove', async () => { const r = await call(FR.__doMove, { src: u.s, dest: u.t, host: 'h9', overwrite: true }); const kept = fs.existsSync(u.y); if (kept) fs.chmodSync(u.y, 0o644); return r.code === 400 && /the source could not be read whole on that machine .*the move kept its source/.test(String(r.body && r.body.error)) && kept && read(path.join(u.t, 'keep.txt')) === 'kept\n'; });
        // its RED's scene formed: the merge ran (x.txt landed), y.txt alone lost
        await step('unreadRed', async () => { const r = await call(FRNOSRC.__doMove, { src: v.s, dest: v.t, host: 'h9', overwrite: true }); const lost = r.code === 200 && read(path.join(v.t, 'x.txt')) === 'new x\n' && !fs.existsSync(v.s) && !fs.existsSync(path.join(v.t, 'sub', 'y.txt')); if (fs.existsSync(v.y)) fs.chmodSync(v.y, 0o644); return lost; });
      }
      const sentNow = () => (fs.existsSync(sentLog) ? fs.readFileSync(sentLog, 'utf8').split('\0').filter(Boolean) : []);
      const sent = sentNow();
      if (sname === SHELLS[0][0]) {   // the RED, once: the staged start as a string (its names quoted into the script text, the release's way)
        put(path.join(home, 'red', H[1]), 'red bytes\n'); fs.mkdirSync(path.join(home, 'redto'), { recursive: true });
        try { await call(FRSTR.__doCopy, { src: path.join(home, 'red', H[1]), dest: path.join(home, 'redto', H[3]), host: 'h9' }); } catch { }
        stagedRed = sentNow().slice(sent.length).filter((c) => c.includes('VS-COPY-DONE')).map((c) => RC.isBuilt(c));
      }
      const failed = Object.keys(got).filter((k) => got[k] !== true);
      return { shell: sname, failed, bad, marked: marked(d) || marked(home), unbuilt: sent.filter((c) => !RC.isBuilt(c)).map((c) => c.slice(0, 120)), staged: sent.filter((c) => c.includes('VS-COPY-DONE')).length, sent: sent.length };
    };
    for (const row of await Promise.all(SHELLS.map(shell9b))) rows.push(row);   // the rows in SHELLS' order
    if (!SHELLS.some(([, a]) => a[0] === 'busybox')) notFormed('⑨b the paste sweep\'s red (the release\'s -mmin / -delete under BusyBox\'s own find)', 'no busybox on this machine');
    if (!NOT_SH || ROOTED) notFormed('⑨b the reader that fails mid-way under a login shell that is not sh', ROOTED ? 'run as root: a file its owner may not read is read all the same' : 'no login shell but sh on this machine');
    // 主开发 r12511 (1), r12517 THE STAGED COPY's BOUND, A NAMED LIMIT: a Replace's words never carry the destination a second time (argument 6
    // holds «@@» where the name stands), but the name's folder is an argument of its own: the WORST SHAPE is a DEEP destination with a short last
    // part, every byte encoded (five characters a byte for the source, the name and its folder). Printed: each form's largest path (in bytes,
    // source and name alike) that still builds — above it, up to the 4096 a path may have, the pair is refused by name (where the base carried
    // it); names in ASCII never come near it. RED (the old sixth argument, the words holding the whole destination, a copy of that rule): at the
    // Replace's own figure it is refused. A pair past the bound answers the builder's words in the road's own shape and NOTHING is started.
    {
      const deepOf = (c, n) => { let q = ''; while (Buffer.byteLength(q) + 201 + 2 <= n) q += '/' + c.repeat(100); q += '/'; while (Buffer.byteLength(q) + 4 <= n) q += c; while (Buffer.byteLength(q) + 2 < n) q += 'a'; return `${q}/x`; };
      const FORMS = { copy: () => ({}), 'a copy with Replace': (to) => ({ replace: `a folder stands at ${to}: a file is not copied over it` }), 'a move': () => ({ move: true }), 'a move with Replace': (to) => ({ move: true, replace: `${path.posix.basename(to)} is a folder, not a file — nothing was replaced` }) };
      const fits = (n, form) => { const from = deepOf('é', n), to = deepOf('è', n); try { FR.__scb({ from, to, rnd: 'abc123', ...form(to) }); return true; } catch (e) { if (e && e.code === 'remote_command_too_long') return false; throw e; } };
      const largest = (form) => { if (fits(4096, form)) return 4096; let lo = 64, hi = 4096; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (fits(mid, form)) lo = mid; else hi = mid; } return lo; };
      const fig = Object.fromEntries(Object.entries(FORMS).map(([k, form]) => [k, largest(form)]));
      const at = fig['a copy with Replace'], rf = deepOf('é', at), rt = deepOf('è', at), rw = `a folder stands at ${rt}: a file is not copied over it`;
      let red = null;
      try { RC.remoteCommand(FR.__scl({ rnd: 'abc123', replace: rw }), [rf, rt, path.posix.dirname(rt), '', '', rw]); red = 'built'; } catch (e) { red = (e && e.code) || String(e); }
      const spawned = [], far = `/${'é'.repeat(8000)}`, far2 = `/${'è'.repeat(8000)}`;
      const road = await FR.__shsc({ host: 'h9', fs: { _spawn: (h, c) => { spawned.push(c); throw new Error('nothing may start'); }, _run: async () => '' } }, { from: far, to: far2, rnd: 'abc123', replace: `a folder stands at ${far2}: a file is not copied over it` });
      ok(Object.values(fig).every((n) => n >= 3500 && n < 4096) && Math.abs(fig['a copy with Replace'] - fig.copy) <= 16 && red === 'remote_command_too_long' && !!road && road.status === 400 && /over the \d+ it may carry/.test(String(road.body && road.body.error)) && spawned.length === 0,
        `THE STAGED COPY's BOUND, A NAMED LIMIT (主开发 r12517): the worst shape (a deep destination with a short last part, every byte encoded) builds up to ${Object.entries(fig).map(([k, n]) => `${n} bytes a path for ${k}`).join(', ')} (a Replace's words never repeat the destination: its figure within a few bytes of the copy's, never the third it would lose) — above that, refused by name — RED (the old sixth argument, the words holding the whole destination, a copy) at the Replace's own ${at}: ${red}; a pair of ${Buffer.byteLength(far)}-byte names answers in the road's own shape (${road && road.status}: «${road && road.body && String(road.body.error).slice(0, 90)}») and nothing is started (${spawned.length} spawn)`, { fig, red, road });
    }
    if (SHELLS.length) ok(rows.every((x) => !x.failed.length && !x.bad.length && !x.marked && !x.unbuilt.length && x.sent >= 10 && x.staged >= 4) && stagedRed.length > 0 && stagedRed.every((b) => b === false),
      `files.js's roads under ${rows.map((x) => `${x.shell} (${x.sent} commands, every one the builder's, ${x.staged} of them the staged copy's)`).join(', ')}: on one machine a file replaced at a «~/» name, a file moved with Replace, a file and a folder of every hostile name copied to a new name into a folder whose name begins with a dash, a move with Replace onto a folder whose name holds the two at-signs refused in the move's own words, said whole (the staged road: 主开发 r12439 (1), its start built — RED (the staged start handed as a string, its names quoted into the script text, a copy): ${stagedRed.length ? stagedRed.map((b) => (b ? 'read the builder\'s' : 'read NOT the builder\'s')).join(', ') : 'nothing sent'}), a folder of ${H.length} hostile names (one holding a new line) replaced from a folder whose name begins with a dash (the three-layer road: reader and merge one script), its size by du, the paste sweep (POSIX's -mtime and -exec rm: RED under BusyBox's own find, the release's -mmin and -delete removed nothing); between two machines a file (into a folder whose name begins with a dash), a folder new there and a folder replaced there (read from a folder whose name begins with a dash) — each landed byte for byte, no marker made${NOT_SH && !ROOTED ? `; under ${NOT_SH} a move whose source cannot be read whole: said, the source KEPT — RED (the source tar's failure unsaid, a copy): the source removed, its unread file LOST` : ''}`,
      rows.filter((x) => x.failed.length || x.bad.length || x.marked || x.unbuilt.length).slice(0, 3));
  }

  console.log('⑨c B-3972 S3 (主开发 r14049): ws-create\'s worktree preflight on another machine — the folder the builder\'s encoded argument, run under each login shell');
  {
    // the script LIFTED from src/ws-create.js (its two parts, its decode line the builder's own), built with the folder as the one argument
    // and run by each login shell this machine holds in a scratch home that is not a repository: a folder «-repo» that IS one and holds a
    // WorktreeCreate hook in its own settings answers repo and hook (the hook's grep reads from inside the folder); a folder named with a
    // quote, a dollar-paren and a backquote that is no repository answers no repo, no marker — RED (the release's text, a copy): under sh
    // and bash «cd '-repo'» reads the folder as an option, so git and the grep ask the home: no repo, no hook — a wrong answer (主开发 r14124:
    // under zsh the release's form already answered right; every other shell's answer is said as read)
    const WSC = readRel('src/ws-create.js');
    const m9c = /RCW\.remoteCommand\(`(\$\{RCW\.decodeArg\('d', 1\)\}; cd -- [^`]*)`\s*\+\s*`([^`]*)`, \[cwd\]\)/.exec(WSC);
    const WT = m9c ? (m9c[1] + m9c[2]).replace("${RCW.decodeArg('d', 1)}", RC.decodeArg('d', 1)) : null;
    if (!SHELLS.length) notFormed('⑨c the worktree preflight', 'no shell found on this machine');
    else if (!WT || !has('git')) (WT ? notFormed('⑨c the worktree preflight', 'git is not on this machine') : ok(false, '⑨c the worktree preflight is found in src/ws-create.js in the builder\'s form'));
    else {
      const out = [];
      for (const [sname, argv] of SHELLS) {
        const home = path.join(freshDir('wsc9c'), 'home'), REPO9 = path.join(home, '-repo'), ODD = `it's $(touch ${MARK}) \`touch ${MARK}\``;
        fs.mkdirSync(path.join(REPO9, '.claude'), { recursive: true }); fs.mkdirSync(path.join(home, ODD), { recursive: true });
        fs.writeFileSync(path.join(REPO9, '.claude', 'settings.json'), '{ "hooks": { "WorktreeCreate": [] } }\n');
        cp.spawnSync('git', ['init', '-q'], { cwd: REPO9, env: { ...ENV, HOME: home } });
        const run = (cmd) => cp.spawnSync(argv[0], [...argv.slice(1), '-c', cmd], { cwd: home, env: { ...ENV, HOME: home, GIT_CEILING_DIRECTORIES: path.dirname(home) }, encoding: 'utf8', timeout: 8000 }).stdout || '';
        const rp = run(RC.remoteCommand(WT, ['-repo'])), odd = run(RC.remoteCommand(WT, [ODD]));
        const rel = run(`cd '-repo' 2>/dev/null && git rev-parse --is-inside-work-tree 2>/dev/null && echo __VS_GIT_OK__ || echo __VS_GIT_NO__; grep -l '"WorktreeCreate"' "$HOME/.claude/settings.json" .claude/settings.json .claude/settings.local.json 2>/dev/null | head -1 | grep -q . && echo __VS_WTHOOK_YES__ || echo __VS_WTHOOK_NO__`);   // stale-pins: kept — the RED: the release's text
        out.push({ sname, repo: rp.includes('__VS_GIT_OK__') && rp.includes('__VS_WTHOOK_YES__'), odd: odd.includes('__VS_GIT_NO__') && odd.includes('__VS_WTHOOK_NO__'), relWrong: rel.includes('__VS_GIT_NO__') && rel.includes('__VS_WTHOOK_NO__'), marked: marked(home) });
      }
      const shBash = out.filter((x) => x.sname === 'sh' || x.sname === 'bash');
      ok(out.every((x) => x.repo && x.odd && !x.marked) && shBash.length > 0 && shBash.every((x) => x.relWrong),
        `⑨c under ${out.map((x) => x.sname).join(', ')}: «-repo» answers repo and hook (the grep from inside it), a folder named with a quote, a dollar-paren and a backquote answers no repo, no marker — RED (the release's text, a copy): under ${shBash.map((x) => x.sname).join(' and ')} «-repo» ${shBash.every((x) => x.relWrong) ? 'answered no repo, no hook (cd read it as an option)' : 'ANSWERED RIGHT'}; the other shells, as read: ${out.filter((x) => !shBash.includes(x)).map((x) => `${x.sname} ${x.relWrong ? 'wrong' : 'right'}`).join(', ') || 'none here'}`, out);
    }
  }
  console.log('⑮ B-3972, slice 2 of the order by harm (主开发 r14161, r14163): the Design window\'s read on a machine without the agent, through the builder — driven for real on the ssh road under each login shell');
  {
    // the REAL design engine over the REAL RemoteFs's ssh road: a stand-in ssh on PATH runs its last argument as sshd does, by each login shell
    // this machine holds (⑨'s form); the machine has no agent, so the engine takes its sh rung. A design folder holding design.json and one
    // artboard and NO image of any kind: the read answers ok with both files read, its command the builder's. RED (the builder cut, a copy: the
    // read's script handed to the login shell as text through runScript, the release's road): under zsh the first kind of file the folder does
    // not hold aborts the whole read, and the window is told the machine did not answer (主开发 r14163: the zsh red is the unit's own); the
    // release's road under every other shell is said as read. The Tweaks meta read and the user.json write carry no bare glob: their built
    // commands are read as one under the fish and csh MODELS here, and run for real by test-design-routes and test-remote-copies-synced
    const DE_REL = 'src/server/design-engine.js', DE_SRC = readRel(DE_REL), DEm = require(path.join(REPO, DE_REL));
    const RED15 = MC.load(DE_REL, anchored(DE_SRC, 'rfs._run(host, RC.remoteCommand(remoteReadScript(), [dir]), ', 'rfs.runScript(host, `set -- ${JSON.stringify(dir)}; ${remoteReadScript()}`, ', 'the design read as text to the login shell'), 'design-read-text');
    const { RemoteFs } = require(path.join(REPO, 'src/remote-fs.js'));
    const NOTIMERS = { setInterval: () => ({ unref() { } }), clearInterval: () => { }, setTimeout: () => ({ unref() { } }) };
    const read15 = async (DEX, argv) => {
      const d = freshDir('design15'), dir = path.join(d, 'work', 'designs', 'plain'), bin = path.join(d, 'bin'), dataDir = path.join(d, 'data'), sentLog = path.join(d, 'sent');
      fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(bin); fs.mkdirSync(dataDir);
      fs.writeFileSync(path.join(dir, 'design.json'), JSON.stringify({ title: 'Plain' }));
      fs.writeFileSync(path.join(dir, 'Main.html'), '<!doctype html><html><head><meta charset="utf-8"></head><body><p>plain</p></body></html>');
      fs.writeFileSync(path.join(bin, 'ssh'), `#!/bin/sh\nfor a; do last=$a; done\nprintf '%s\\0' "$last" >> '${sentLog}'\ncd '${d}' && exec ${argv.join(' ')} -c "$last"\n`, { mode: 0o755 });
      const env = { ...ENV, PATH: `${bin}:${ENV.PATH}`, HOME: d };
      const hosts = { get: (id) => (id === 'm15' ? { id, name: 'm15', transport: 'ssh' } : null), sshArgs: () => ['m15'], sshEnv: () => env, dataPlaneOn: () => false };
      const rfs = new RemoteFs(hosts); rfs._win = async () => null; rfs._dev = async () => null;
      const eng = DEX.create({ dataDir, rootDir: d, getRemoteFs: () => rfs, timers: NOTIMERS, log: () => { } });
      let r; try { r = await eng.read('m15', dir); } catch (e) { r = { ok: false, code: 'threw', error: String((e && e.message) || e) }; }
      const sent = fs.existsSync(sentLog) ? fs.readFileSync(sentLog, 'utf8').split('\0').filter(Boolean) : [];
      return { ok: !!(r && r.ok), names: r && r.mtimes ? Object.keys(r.mtimes).sort() : [], code: (r && r.code) || null, err: r && r.error ? String(r.error).slice(0, 80) : null, sent };
    };
    const said = (x) => (x.ok ? `ok (${x.names.join(', ')})` : `${x.code}${x.err ? ` (${x.err})` : ''}`);
    if (!SHELLS.length) notFormed('⑮ the design read', 'no shell found on this machine');
    else {
      const rows = [];
      for (const [sname, argv] of SHELLS) rows.push({ sname, live: await read15(DEm, argv), red: await read15(RED15, argv) });
      const M = globalThis.__vsB3972Models;
      const one = (c) => !!M && M.fishModel(c).cmds?.length === 1 && !M.cshModel(c).error && M.cshModel(c).cmds?.length === 1;
      const others = [rows[0] && rows[0].live.sent[0], RC.remoteCommand(DEm.remoteMetaScript(), ['/w/designs/x']), RC.remoteCommand(DEm.remoteUserWriteScript(), ['/w/designs/x', Buffer.from('{"tweaks":{}}').toString('base64')])].filter(Boolean);
      const right = rows.every((x) => x.live.ok && x.live.names.join() === 'Main.html,design.json' && x.live.sent.length === 1 && RC.isBuilt(x.live.sent[0]));
      const z = rows.find((x) => x.sname === 'zsh');
      if (!z) notFormed('⑮ its red under zsh', 'zsh is not on this machine: the release\'s road NOT MEASURED under it');
      const elsewhere = rows.filter((x) => x.sname !== 'zsh').map((x) => `${x.sname}: ${said(x.red)}`).join('; ');
      ok(right && others.length === 3 && others.every(one) && (!z || (!z.red.ok && z.red.code === 'host_unreachable')),
        `under ${rows.map((x) => x.sname).join(', ')}, the read built (the folder its encoded argument): a design folder with design.json and one artboard and no image answers ok, both read, in ONE command; the read's, the meta's and the write's commands read as one under the fish and csh MODELS — RED (the builder cut, a copy: the read as text to the login shell)${z ? `: under zsh ${said(z.red)} — the window told the machine did not answer` : ' under zsh: NOT FORMED'}; under the others, as read: ${elsewhere || 'none'}`,
        rows.map((x) => ({ sname: x.sname, live: said(x.live), sent: x.live.sent.length, built: x.live.sent.every((c) => RC.isBuilt(c)) })));
    }
  }
  console.log('⑩ THE RUNNER LAST (ii-a): remote-fs\'s _run and _spawn take only the builder\'s form; a bare string refused by name');
  {
    const good = [RC.remoteCommand('echo x'), RC.remoteCommand("printf '%s' \"$1\"", ["it's"]), RC.remoteCommand(DUMP, ['/a', 'b c', '\n'])];
    const forged = ["sh -c 'echo x' sh 'a'; touch M", "sh -c 'echo x' sh 'a'b'", "sh -c 'echo hi!' sh", "sh -c 'x' sh '\\0'", "cat 'x'", "sh -c 'x'\\'' sh", "sh -c 'x' sh  'a'", `sh -c 'x' sh '${'a'.repeat(RC.MAX_COMMAND)}'`];
    const verdicts = forged.map((c) => RC.isBuilt(c));
    const { RemoteFs } = require(path.join(REPO, 'src/remote-fs.js'));
    const RFS_REL = 'src/remote-fs.js', RFS_SRC = readRel(RFS_REL);
    const OPEN = MC.load(RFS_REL, anchored(RFS_SRC, '    if (!unbuilt) RC.mustBeBuilt(cmd);\n    const h = this._host(id);', '    const h = this._host(id);', 'the runner without its gate'), 'rfs-runner-open').RemoteFs;
    const hostsOf = () => ({ get: (id) => ({ id, name: 'm10', transport: 'dial' }), dataPlaneOn: () => false });
    const tryRun = async (Cls, cmd, opts) => { const r = new Cls(hostsOf()); r._dev = async () => ({ runCmd: async (c, a) => ({ code: 0, stdout: `ran ${a[1].length}` }) }); try { await r._run('h10', cmd, opts); return 'ran'; } catch (e) { return (e && e.code) || String(e); } };
    const refused = await tryRun(RemoteFs, 'echo hi'), builtRan = await tryRun(RemoteFs, RC.remoteCommand('echo hi')), debtRan = await tryRun(RemoteFs, 'echo hi', { unbuilt: true }), openRan = await tryRun(OPEN, 'echo hi');
    let spawnRefused = null; try { new RemoteFs(hostsOf())._spawn('h10', 'cat x'); } catch (e) { spawnRefused = e && e.code; }
    ok(good.every((c) => RC.isBuilt(c)) && verdicts.every((v) => v === false) && refused === 'remote_command_unbuilt' && spawnRefused === 'remote_command_unbuilt' && builtRan === 'ran' && debtRan === 'ran' && openRan === 'ran',
      `the builder's form parsed (${good.length} built, each true); ${forged.length} forged look-alikes refused by the parse (a command after the last argument, a quote inside one, a «!», a backslash before a quote, a bare command, a doubled space, past the bound); _run and _spawn refuse a bare string by name (${refused}, ${spawnRefused}), the built one runs, the census's listed debt (unbuilt: true) runs — RED (the runner without its gate, a copy): a bare string ${openRan}`, JSON.stringify({ verdicts, refused, spawnRefused, builtRan, debtRan, openRan }));
  }
  console.log('⑯ B-3972, slice 3 of the order by harm (主开发 r14161, r14163): the resume\'s writer sweep on an ssh machine without the agent, through the builder — driven for real under each login shell');
  {
    // the REAL sweepWriters (src/writer-sweep.js) with the REAL claude descriptor's sweep, on a machine whose device road fails (no agent): its
    // ssh road runs under each login shell this machine holds (a stand-in execFileAsync runs «<shell> -c <command>» with the input on its
    // stdin, in a scratch home, and rejects on a status that is not 0, as ws-handler's does). The home holds NO agent store, and an old
    // keeper's record naming this conversation, its keeper program a stand-in that leaves a mark when told to stop. Built, under every shell:
    // the sweep answers (via ssh), and the keeper is told to stop. RED (the builder cut, a copy: the script as text to the login shell, the
    // release's road): under zsh the agent's state glob, which matches nothing here, aborts the whole text — the sweep rejects (the Resume
    // warns of a double write) and the keeper is never told (主开发 r14163: the zsh red is the unit's own); the other shells said as read
    const WS_REL = 'src/writer-sweep.js', WS_SRC = readRel(WS_REL), WSm = require(path.join(REPO, WS_REL));
    const MARK_READ16 = "if (new RegExp(`^${SWEEP_END}$`, 'm').test(String(out || '')) || sweepBlock(r)", UNREAD16 = 'if (true || sweepBlock(r)';   // r14212 (4): the end mark's read (cut in the release's road too)
    const RED16 = MC.load(WS_REL, anchored(anchored(WS_SRC, "rc.remoteCommand(rc.ARGV_SCRIPT, ['sh', '-s', '--', ...args])], { env: hosts.sshEnv(), timeout: timeoutMs, encoding: 'utf-8', input: text });", "script], { env: hosts.sshEnv(), timeout: timeoutMs, encoding: 'utf-8' });", 'the sweep as text to the login shell'), MARK_READ16, UNREAD16, 'no end mark on the release road'), 'sweep-text');
    const NOMARK16 = MC.load(WS_REL, anchored(WS_SRC, MARK_READ16, UNREAD16, 'the end mark read cut'), 'sweep-nomark');   // r14212 (4)'s red
    const SWEEP = require(path.join(REPO, 'src/harnesses/index.js')).harnessOf('claude').store.writerSweep;
    const shq16 = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`, RID16 = 'b3972-rid-16';
    const sweep16 = async (W, argv, { cut = false } = {}) => {
      const home = freshDir('sweep16'), run = path.join(home, '.vibespace', 'run'), bin = path.join(home, '.vibespace', 'bin');
      fs.mkdirSync(run, { recursive: true }); fs.mkdirSync(bin, { recursive: true });
      fs.writeFileSync(path.join(run, 'kp16.json'), JSON.stringify({ sid: 'kp16', args: ['--resume', RID16] }));
      fs.writeFileSync(path.join(bin, 'vibespace-remote-keeper'), "require('fs').writeFileSync(require('path').join(process.env.HOME, 'keeper-told-' + process.argv[3]), process.argv[2]);\n");
      const env = { ...ENV, PATH: `${path.dirname(process.execPath)}:${ENV.PATH}`, HOME: home };
      let fed = null;
      const exec = (cmd, args, opts = {}) => new Promise((resolve, reject) => {
        fed = opts.input == null ? null : String(opts.input);
        const inp = fed == null ? '' : fed, sent = cut ? inp.slice(0, inp.lastIndexOf('vs_sweep "$@"')) : inp;   // cut: the text ends at the function's closing brace
        const c = cp.execFile(argv[0], [...argv.slice(1), '-c', args[args.length - 1]], { cwd: home, env, timeout: 20000, encoding: 'utf8' }, (err, so) => (err ? reject(err) : resolve(so)));
        c.stdin.on('error', () => { }); c.stdin.end(sent);
      });
      const hosts = { deviceBounded: async () => { throw new Error('no agent on this machine'); }, get: () => ({ id: 'h16', name: 'm16', transport: 'ssh' }), sshArgs: () => ['m16'], sshEnv: () => env };
      let r; try { r = await W.sweepWriters(hosts, 'h16', RID16, { shq: shq16, execFileAsync: exec, rc: RC, sweep: SWEEP }); } catch (e) { r = { threw: String((e && e.message) || e).split('\n')[0].slice(0, 90) }; }
      const told = path.join(home, 'keeper-told-kp16');
      return { r, told: fs.existsSync(told) && fs.readFileSync(told, 'utf8') === 'stop', fed };
    };
    // 主开发 r14193 (a must): ON THIS ROAD A LOST ARGUMENT IS A MASS STOP — the text the road fed, run by sh with NO argument and with an
    // EMPTY first one, in a home holding two conversations' agent records (birthless, a live pid: the leg names a record it reads as this
    // conversation's, never signals it) and two old keepers (a stand-in leaves a mark when told to stop); every kill in the text is a
    // printing stand-in, so nothing is signalled. Refused: a status that is not nought, no record named, no keeper told, no signal. RED
    // (the guard line removed, a copy of the text): every record named, every keeper told
    const lost16 = (textL, argsL) => {
      const home = freshDir('sweep16lost'), st = path.join(home, '.vibespace', 'agentd', 'state', 'sessions'), run = path.join(home, '.vibespace', 'run'), bin = path.join(home, '.vibespace', 'bin');
      for (const d of [st, run, bin]) fs.mkdirSync(d, { recursive: true });
      for (const c of ['conv-one', 'conv-two']) {
        fs.writeFileSync(path.join(st, `${c}.json`), JSON.stringify({ sid: c, rid: c, childPid: process.pid }));
        fs.writeFileSync(path.join(run, `k-${c}.json`), JSON.stringify({ sid: `k-${c}`, args: ['--resume', c] }));
      }
      fs.writeFileSync(path.join(bin, 'vibespace-remote-keeper'), "require('fs').writeFileSync(require('path').join(process.env.HOME, 'keeper-told-' + process.argv[3]), process.argv[2]);\n");
      const env = { ...ENV, PATH: `${path.dirname(process.execPath)}:${ENV.PATH}`, HOME: home };
      const KILL = 'kill() { case "$1" in -0) command kill -0 "$2" 2>/dev/null ;; *) echo "SIGNAL:$*" ;; esac; }\n';   // the printing stand-in
      const r = cp.spawnSync('sh', argsL === null ? ['-s'] : ['-s', '--', ...argsL], { input: KILL + textL, cwd: home, env, encoding: 'utf8', timeout: 20000 });
      const out = String(r.stdout || '');
      return { rc: r.status, named: (out.match(/^(?:UNPROVEN|SWEPT|REFUSED):/gm) || []).length, signals: (out.match(/^SIGNAL:/gm) || []).length, told: fs.readdirSync(home).filter((n) => n.startsWith('keeper-told-')).length };
    };
    const GUARD16 = /^\[ "\$#" -eq \d+ \] && \[ -n "\$1" \] \|\| \{[^\n]*\}\n/m;
    const said = (x) => `${x.r.threw ? `a rejection (${x.r.threw})` : `answered via ${x.r.via}`}, the keeper ${x.told ? 'told to stop' : 'NEVER told'}`;
    if (!SHELLS.length) notFormed('⑯ the writer sweep', 'no shell found on this machine');
    else {
      const rows = [];
      for (const [sname, argv] of SHELLS) rows.push({ sname, live: await sweep16(WSm, argv), red: await sweep16(RED16, argv) });
      const right = rows.every((x) => !x.live.r.threw && x.live.r.via === 'ssh' && Array.isArray(x.live.r.swept) && x.live.told);
      const fedText = rows[0].live.fed || '', unguarded = fedText.replace(GUARD16, '');
      const none = lost16(fedText, null), empty = lost16(fedText, ['', '']), redNone = unguarded !== fedText ? lost16(unguarded, null) : null;
      // r14212 (3): A WRONG COUNT — one too many for claude's two, and codex's one of three (the ones that protect this hub's live windows)
      let codexFed = '';
      await WSm.sweepWriters({ deviceBounded: async () => { throw new Error('no agent on this machine'); }, get: () => ({ id: 'h16', name: 'm16', transport: 'ssh' }), sshArgs: () => ['m16'], sshEnv: () => ENV }, 'h16', 'conv-one',
        { shq: shq16, rc: RC, sweep: require(path.join(REPO, 'src/harnesses/index.js')).harnessOf('codex').store.writerSweep, protectSids: ['live-a'], execFileAsync: async (c, a, o) => { codexFed = String((o && o.input) || ''); return ''; } }).catch(() => { });
      const tooMany = lost16(fedText, ['conv-one', '', 'extra']), codexOne = lost16(codexFed, ['conv-one']);
      const lostSaid = (x) => `rc ${x.rc}, ${x.named} record(s) named, ${x.told} keeper(s) told, ${x.signals} signal(s)`;
      ok(GUARD16.test(fedText) && /^\[ "\$#" -eq 3 \]/m.test(codexFed) && [none, empty, tooMany, codexOne].every((x) => x.rc !== 0 && x.named === 0 && x.told === 0 && x.signals === 0) && !!redNone && redNone.named >= 2 && redNone.told >= 2,
        `(主开发 r14193 / r14212) A LOST ARGUMENT REFUSES THE SWEEP BEFORE ANY SCAN: the text the road fed, run with no argument (${lostSaid(none)}), with an empty first one (${lostSaid(empty)}), with one too many (${lostSaid(tooMany)}), and codex's text with one of its three (${lostSaid(codexOne)}) — RED (the guard line removed, a copy): ${redNone ? lostSaid(redNone) : 'no guard line found to remove'}`);
      // r14212 (4): A TEXT CUT between the function's closing brace and its call, ssh answering nought: the sweep did not run — RED (the end
      // mark's read cut, a copy): it reads as a sweep that found nothing
      const cutLive = await sweep16(WSm, SHELLS[0][1], { cut: true }), cutRed = await sweep16(NOMARK16, SHELLS[0][1], { cut: true });
      ok(!!cutLive.r.threw && /end mark/.test(cutLive.r.threw) && !cutLive.told && !cutRed.r.threw && cutRed.r.via === 'ssh' && Array.isArray(cutRed.r.swept) && cutRed.r.swept.length === 0 && !cutRed.told,
        `(主开发 r14212) A SWEEP WHOSE TEXT ENDED BEFORE ITS CALL (${SHELLS[0][0]}): ${said(cutLive)} — RED (the end mark's read cut, a copy): ${said(cutRed)}, a sweep that «found nothing»`);
      // row B-eccc: BEHIND A LOGIN TEXT THAT ENDS WITHOUT A NEWLINE the first answer is heard too: as a look, over a home whose one record names a program that lives (this suite's own, birthless: named, never signalled). RED (the call line begins with no empty one, a copy)
      const behindText = async (W) => {
        const home = freshDir('sweep16text'), st = path.join(home, '.vibespace', 'agentd', 'state', 'sessions'); fs.mkdirSync(st, { recursive: true }); fs.writeFileSync(path.join(st, 'conv-one.json'), JSON.stringify({ sid: 'conv-one', rid: 'conv-one', childPid: process.pid }));
        const env = { ...ENV, PATH: `${path.dirname(process.execPath)}:${ENV.PATH}`, HOME: home }, [, argv] = SHELLS[0];
        const exec = (cmd, args, opts = {}) => new Promise((resolve, reject) => { const c = cp.execFile(argv[0], [...argv.slice(1), '-c', `printf %s 'Welcome back'; ${args[args.length - 1]}`], { cwd: home, env, timeout: 20000, encoding: 'utf8' }, (err, so) => (err ? reject(err) : resolve(so))); c.stdin.on('error', () => { }); c.stdin.end(String(opts.input || '')); });
        const r = await W.sweepWriters({ deviceBounded: async () => { throw new Error('no agent on this machine'); }, get: () => ({ id: 'h16', name: 'm16', transport: 'ssh' }), sshArgs: () => ['m16'], sshEnv: () => env }, 'h16', 'conv-one', { shq: shq16, execFileAsync: exec, rc: RC, sweep: SWEEP, look: true });
        return `${r.swept.join() || 'none'} ended, ${r.unproven.map((p) => (String(p) === String(process.pid) ? 'that program' : p)).join() || 'none'} named`;
      };
      const textLive = await behindText(WSm), textRed = await behindText(MC.load(WS_REL, anchored(WS_SRC, '\\necho; vs_sweep "$@" </dev/null;', '\\nvs_sweep "$@" </dev/null;', 'its call line begins with no empty one'), 'sweep-glued'));
      ok(textLive === 'none ended, that program named' && textRed === 'none ended, none named', `(row B-eccc) BEHIND A LOGIN TEXT WITHOUT A NEWLINE the look's first answer is a line of its own: ${textLive} — RED (its call line begins with no empty one, a copy): ${textRed}, and the start it was asked for goes on beside it`, { textLive, textRed });
      const z = rows.find((x) => x.sname === 'zsh');
      if (!z) notFormed('⑯ its red under zsh', 'zsh is not on this machine: the release\'s road NOT MEASURED under it');
      const elsewhere = rows.filter((x) => x.sname !== 'zsh').map((x) => `${x.sname}: ${said(x.red)}`).join('; ');
      ok(right && (!z || (!!z.red.r.threw && !z.red.told)),
        `under ${rows.map((x) => x.sname).join(', ')}, the sweep built (sh -s, the script on its input, the id its argument): on a machine without the agent it answers via ssh, and the old keeper naming the conversation is told to stop — RED (the builder cut, a copy: the script as text to the login shell)${z ? `: under zsh ${said(z.red)} — the Resume warned of a double write` : ' under zsh: NOT FORMED'}; under the others, as read: ${elsewhere || 'none'}`,
        rows.map((x) => ({ sname: x.sname, live: said(x.live) })));
    }
  }
  console.log('⑪ (r11685) A NAME IS NEVER AN OPTION OF THE PROGRAM IT IS HANDED TO: the real tar and zip in this scratch, the harm a marker there');
  {
    const RFS_REL = 'src/remote-fs.js', RFS_SRC = readRel(RFS_REL);
    const { RemoteFs } = require(path.join(REPO, RFS_REL));
    const cut = (from, to, tag) => MC.load(RFS_REL, anchored(RFS_SRC, from, to, tag), tag.replace(/\W+/g, '-')).RemoteFs;
    const MEMBER_RED = cut('tar -xOf "$a" -- "$e"', 'tar -xOf "$a" "$e"', 'a member handed to tar with no end mark');
    // the names reach tar through a NUL list read VERBATIM («--null -T»: a leading «-» no option); RED: the list one name a line, read
    // without «--null» — GNU tar takes a «--checkpoint…» line as its option
    const MAKE_RED = MC.load(RFS_REL, anchored(anchored(RFS_SRC, "printf '%s\\\\0' \"$v\" >> \"$l\"", "printf '%s\\\\n' \"$v\" >> \"$l\"", 'the names list one a line'), 'tar -${kind} "$t" --null -T "$l"', 'tar -${kind} "$t" -T "$l"', 'the names list read without --null'), 'rfs-names-as-options').RemoteFs;
    const ZIP_RED = cut('cd "$p" && exec zip -r -nw - "./$b"', 'cd "$p" && exec zip -r -nw - "$b"', 'the folder handed to zip with no dot-slash');
    const tar = has('tar'), zip = has('zip'), shArgv = (SHELLS[0] || [])[1];
    // one machine: a stand-in ssh runs each command as sshd does (the scene's folder its cwd, so a program's own cwd is there too)
    const machine = (Cls, d, first = null) => {   // first: a folder before the PATH (the machine's own programs, e.g. its tar)
      const bin = path.join(d, 'bin'), home = path.join(d, 'home'); fs.mkdirSync(bin, { recursive: true }); fs.mkdirSync(home, { recursive: true });
      fs.writeFileSync(path.join(bin, 'ssh'), `#!/bin/sh\nfor a; do last=$a; done\ncd '${d}' && exec ${shArgv.join(' ')} -c "$last"\n`, { mode: 0o755 });
      const env = { ...ENV, PATH: `${first ? first + ':' : ''}${bin}:${ENV.PATH}`, HOME: home };
      const r = new Cls({ get: (id) => ({ id, name: 'm11', transport: 'ssh' }), sshArgs: () => ['m11'], sshEnv: () => env, dataPlaneOn: () => false });
      r._win = async () => null; r._dev = async () => null; return r;
    };
    // a member named as tar's to-command: under «-O» GNU tar keeps writing to stdout (measured at 0b89de033: no command ran), but the name
    // IS read as an option — every member printed, not its own; a member named as tar's compress program runs that program to read the
    // archive: the marker (r11685's harm, a command on the person's machine)
    const MEMBER = `--to-command=touch ${MARK}`, MEMBER_PROG = `--use-compress-program=sh -c "touch ${MARK}"`, CHECK = ['--checkpoint=1', `--checkpoint-action=exec=touch ${MARK}`], ZDIR = `--logfile-path=${MARK}`;
    if (!shArgv || !tar) notFormed('⑪ tar\'s two roads', !shArgv ? 'no shell found on this machine' : 'no tar on this machine: NOT MEASURED');
    else {
      // (1) AN ENTRY's PREVIEW: an archive (made here, by the real tar) whose member is named as tar's to-command
      const entry = async (Cls, member = MEMBER) => {
        const d = freshDir('opt-entry'), src = path.join(d, 'src'); fs.mkdirSync(src);
        fs.writeFileSync(path.join(src, member), 'the member\n'); fs.writeFileSync(path.join(src, 'plain.txt'), 'plain\n');
        const ar = path.join(d, 'hostile.tar'); const made = cp.spawnSync('tar', ['-cf', ar, '-C', src, '--', member, 'plain.txt']);
        const out = path.join(d, 'entry.out'); let err = null;
        try { await machine(Cls, d).archiveExtractEntry('h11', ar, member, out); } catch (e) { err = (e && e.message) || String(e); }
        return { formed: made.status === 0 && fs.existsSync(ar), content: fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : null, marked: marked(d), err };
      };
      // (2) THE MAKING OF AN ARCHIVE: a folder another party filled, two of its files named as tar's checkpoint and its action
      const make = async (Cls) => {
        const d = freshDir('opt-make'), dir = path.join(d, 'filled'); fs.mkdirSync(dir);
        const NAMES = [...CHECK, 'plain.txt'];   // with an ordinary file beside them (with none, tar refuses an empty archive first)
        for (const n of NAMES) fs.writeFileSync(path.join(dir, n), 'a file\n');
        const ar = path.join(d, 'made.tar'); let err = null;
        try { await machine(Cls, d).makeArchive('h11', ar, dir, NAMES); } catch (e) { err = (e && e.message) || String(e); }
        const list = fs.existsSync(ar) ? String(cp.spawnSync('tar', ['-tf', ar]).stdout || '').split('\n').filter(Boolean) : [];
        return { list, marked: marked(d) || marked(dir), err };
      };
      const e0 = await entry(RemoteFs), e1 = await entry(MEMBER_RED), p0 = await entry(RemoteFs, MEMBER_PROG), p1 = await entry(MEMBER_RED, MEMBER_PROG), m0 = await make(RemoteFs), m1 = await make(MAKE_RED);
      ok(e0.formed && e0.content === 'the member\n' && !e0.marked && e1.formed && e1.content !== 'the member\n'
        && p0.formed && p0.content === 'the member\n' && !p0.marked && p1.formed && p1.marked
        && [...CHECK, 'plain.txt'].every((n) => m0.list.includes(n)) && !m0.marked && (m1.marked || /unrecognized option/.test(m1.err || '')),
        `members named «${MEMBER}» and «${MEMBER_PROG}» previewed: each its own bytes, no marker; files named «${CHECK.join('» and «')}» archived: stored as names, no marker — RED (tar with no «--» before the member, a copy): the to-command member read as an option (every member printed: ${JSON.stringify(e1.content)}; «-O» kept its command from running), the compress-program member's marker ${p1.marked ? 'MADE' : 'not made'}; RED (the names list read without «--null», a copy): ${m1.marked ? 'the marker MADE' : `the names read as tar's options (${String(m1.err || '').match(/unrecognized option/) ? '«unrecognized option»: no archive' : 'not read as options'})`}`, JSON.stringify({ e0, e1, p0, p1, m0, m1 }));
    }
    // r11693: bsdtar (a Mac's tar) reads a NAME beginning with «@», in create mode, as ANOTHER archive whose entries it appends — past
    // its «--» (its manual, BUGS: «To archive a file called @foo … you must specify it as ./@foo»; a leading «./» is removed in create
    // mode). A selected file so named rides behind «./». Measured where a bsdtar is at hand (the machine's tar pointed at it); RED: the
    // fence cut, a copy — the made archive holds the OTHER archive's entries
    const bsd = has('bsdtar');
    if (!shArgv || !bsd) notFormed('⑪ bsdtar\'s «@» name', !bsd ? 'no bsdtar on this machine: NOT MEASURED (its manual, BUGS: «To archive a file called @foo or -foo you must specify it as ./@foo or ./-foo»)' : 'no shell found on this machine');
    else {
      const AT_RED = cut('case $v in @*) v=./$v;; esac; printf ', 'printf ', 'an @ name handed to tar bare');   // the LIST road's part (r11915: the one-command road names them the same way)
      const atScene = async (Cls) => {
        const d = freshDir('opt-at'), dir = path.join(d, 'filled'), tb = path.join(d, 'tarbin'), inner = path.join(d, 'inner');
        for (const x of [dir, tb, inner]) fs.mkdirSync(x);
        fs.symlinkSync(bsd, path.join(tb, 'tar'));   // the machine's tar IS bsdtar
        fs.writeFileSync(path.join(inner, 'smuggled.txt'), 'from another archive\n');
        cp.spawnSync(bsd, ['-cf', path.join(dir, '@other.tar'), '-C', inner, 'smuggled.txt']);
        fs.writeFileSync(path.join(dir, 'plain.txt'), 'plain\n');
        const ar = path.join(d, 'made.tar'); let err = null;
        try { await machine(Cls, d, tb).makeArchive('h11', ar, dir, ['@other.tar', 'plain.txt']); } catch (e) { err = (e && e.message) || String(e); }
        return { list: fs.existsSync(ar) ? String(cp.spawnSync(bsd, ['-tf', ar]).stdout || '').split('\n').filter(Boolean) : [], err };
      };
      const a0 = await atScene(RemoteFs), a1 = await atScene(AT_RED);
      ok(a0.list.includes('@other.tar') && a0.list.includes('plain.txt') && !a0.list.includes('smuggled.txt') && a1.list.includes('smuggled.txt'),
        `bsdtar: a selected file named «@other.tar» archived as itself (${a0.list.join(', ')}) — RED (the name handed bare, a copy): the archive holds the other archive's entries (${a1.list.join(', ')})`, JSON.stringify({ a0, a1 }));
    }
    if (!shArgv || !zip) notFormed('⑪ the folder zip', !shArgv ? 'no shell found on this machine' : 'no zip on this machine: NOT MEASURED');
    else {
      // (3) THE FOLDER ZIP: a folder named as a zip option (its log file's path: a file made where zip runs)
      const zipOf = async (Cls, folder) => {
        const d = freshDir('opt-zip'), parent = path.join(d, 'parent'); fs.mkdirSync(path.join(parent, folder), { recursive: true });
        fs.writeFileSync(path.join(parent, folder, 'inner.txt'), 'inside\n');
        const r = machine(Cls, d); let child = null; r._streamChild = (c) => { child = c; };
        const res = { statusCode: 200, body: null, headersSent: false, setHeader() {}, removeHeader() {}, status(n) { this.statusCode = n; return this; }, json(o) { this.body = o; return this; } };
        r.downloadZipTo('h11', path.join(parent, folder), res);
        const got = child ? await new Promise((resolve) => { const b = []; child.stdout.on('data', (x) => b.push(x)); child.on('close', (code) => resolve({ code, bytes: Buffer.concat(b) })); }) : null;
        return { code: got && got.code, zip: !!got && got.bytes.subarray(0, 2).toString() === 'PK', marked: marked(d) || marked(parent) || fs.existsSync(path.join(parent, MARK)), status: res.statusCode, body: res.body };
      };
      const z0 = await zipOf(RemoteFs, ZDIR), z1 = await zipOf(ZIP_RED, ZDIR);
      const roots = []; for (const p of ['/', '/home/u/..', '/home/u/.']) { const res = { statusCode: 200, body: null, setHeader() {}, removeHeader() {}, status(n) { this.statusCode = n; return this; }, json(o) { this.body = o; return this; } }; let spawned = false; const r = machine(RemoteFs, freshDir('opt-root')); r._spawn = () => { spawned = true; return null; }; r.downloadZipTo('h11', p, res); roots.push({ p, status: res.statusCode, code: res.body && res.body.code, spawned }); }
      // RED (the name with no «./», a copy): zip reads the folder's name as ITS OPTION — measured at 0b89de033 as nothing archived (exit 12);
      // a made file where an option writes one. Not formed only if zip archived the folder anyway
      const zipRed = z1.marked ? 'the marker MADE' : (!z1.zip && z1.code !== 0 ? `the name read as zip's option: nothing archived (exit ${z1.code})` : null);
      ok(z0.code === 0 && z0.zip && !z0.marked && roots.every((x) => x.status === 400 && x.code === 'zip_root_refused' && !x.spawned),
        `a folder named «${ZDIR}» zipped: an archive (exit ${z0.code}), no marker; «/», «..» and «.» as a folder: refused by name (zip_root_refused), nothing spawned${zipRed ? ` — RED (the name with no «./», a copy): ${zipRed}` : ''}`, JSON.stringify({ z0, z1, roots }));
      if (!zipRed) notFormed('⑪ the folder zip\'s red', `this zip archived a folder named «${ZDIR}» even with no «./» (${JSON.stringify(z1)}): its harm NOT MEASURED here`);
    }
  }
  console.log('⑰ B-3972, unit 1 of the next order (主开发 r14384): the chat\'s worktree probe on another machine — the folder the builder\'s encoded argument, run under each login shell');
  {
    // the probe's script LIFTED from src/server/stdout/claude-stream-json.js (its six parts, its decode line the builder's own: the REAL function
    // on a real sh, and its refusal of the builder, run in the heavy test-stdout-registry), built with the
    // chat's folder as the one argument and run by each login shell this machine holds in a scratch home that is no repository: a LINKED
    // WORKTREE named with a quote answers YES; a plain checkout's subfolder answers NO; a folder named with a quote, a dollar-paren and a
    // backquote that is no repository answers NO with no marker; a folder that is not there answers NO. The built command reads as ONE under
    // the fish and csh MODELS. RED (the release's text, a copy: the folder single-quoted inline): a name with a backslash before a quote
    // makes the fish model run a «touch» of its own; a name with a line break fails the csh model (主开发 r14384: the harm by the row's title)
    const CSJ = readRel('src/server/stdout/claude-stream-json.js');
    const m17 = /const script = `(\$\{RCP\.decodeArg\('d', 1\)\}; command -v git[^`]*)`\s*\+\s*`([^`]*)`\s*\+\s*`([^`]*)`\s*\+\s*`([^`]*)`\s*\+\s*`([^`]*)`\s*\+\s*`([^`]*)`;/.exec(CSJ);
    const WTP = m17 ? m17.slice(1).join('').replace("${RCP.decodeArg('d', 1)}", RC.decodeArg('d', 1)) : null;
    const releaseOf = (name) => WTP.replace(`${RC.decodeArg('d', 1)}; `, '').replace('case $d in -*) d=./$d ;; esac; cd "$d"', `cd '${name.replace(/'/g, "'\\''")}'`);
    if (!SHELLS.length) notFormed('⑰ the worktree probe', 'no shell found on this machine');
    else if (!WTP || !has('git')) (WTP ? notFormed('⑰ the worktree probe', 'git is not on this machine') : ok(false, '⑰ the worktree probe is found in src/server/stdout/claude-stream-json.js in the builder\'s form'));
    else {
      const G = ['-c', 'user.email=b3972@example.invalid', '-c', 'user.name=b3972'];
      const rows = [];
      for (const [sname, argv] of SHELLS) {
        const home = path.join(freshDir('wtp17'), 'home'), main = path.join(home, 'main'), sub = path.join(main, 'sub'), linked = path.join(home, "wt it's"), ODD = path.join(home, `it's $(touch ${MARK}) \`touch ${MARK}\``);
        fs.mkdirSync(sub, { recursive: true }); fs.mkdirSync(ODD, { recursive: true });
        const genv = { ...ENV, HOME: home, GIT_CEILING_DIRECTORIES: path.dirname(home) };
        cp.spawnSync('git', ['init', '-q'], { cwd: main, env: genv });
        cp.spawnSync('git', [...G, 'commit', '-q', '--allow-empty', '-m', 'b3972'], { cwd: main, env: genv });
        // a LINKED worktree laid out by hand in git's own layout (its .git file naming main/.git/worktrees/<id>, that folder's gitdir,
        // commondir and a detached HEAD): a fast row adds no checkout by command (ci.mjs's tier rule), and git's own add would name a branch
        // after the folder («wt it's» is no branch name)
        const admin = path.join(main, '.git', 'worktrees', 'wt17'); fs.mkdirSync(admin, { recursive: true }); fs.mkdirSync(linked, { recursive: true });
        fs.writeFileSync(path.join(linked, '.git'), `gitdir: ${admin}\n`); fs.writeFileSync(path.join(admin, 'gitdir'), `${path.join(linked, '.git')}\n`);
        fs.writeFileSync(path.join(admin, 'commondir'), '../..\n'); fs.writeFileSync(path.join(admin, 'HEAD'), `${(cp.spawnSync('git', ['rev-parse', 'HEAD'], { cwd: main, env: genv, encoding: 'utf8' }).stdout || '').trim()}\n`);
        const ask = (dir) => { const out = cp.spawnSync(argv[0], [...argv.slice(1), '-c', RC.remoteCommand(WTP, [dir])], { cwd: home, env: genv, encoding: 'utf8', timeout: 8000 }).stdout || ''; return out.includes('__VS_WT_YES__') ? 'YES' : out.includes('__VS_WT_NO__') ? 'NO' : 'UNKNOWN'; };
        rows.push({ sname, linked: ask(linked), sub: ask(sub), odd: ask(ODD), gone: ask(path.join(home, 'not-there')), marked: marked(home) || marked(main) });
      }
      const M = globalThis.__vsB3972Models, HOSTILE = `w\\'; touch ${MARK}; #`, NL = 'a\nb';
      const one = (c) => !!M && !M.fishModel(c).error && M.fishModel(c).cmds?.length === 1 && !M.cshModel(c).error && M.cshModel(c).cmds?.length === 1;
      const builtOne = one(RC.remoteCommand(WTP, [HOSTILE])) && one(RC.remoteCommand(WTP, [NL]));
      const relFish = !!M && (M.fishModel(releaseOf(HOSTILE)).cmds || []).some((c) => c[0] === 'touch'), relCsh = !!M && !!M.cshModel(releaseOf(NL)).error;
      ok(rows.every((x) => x.linked === 'YES' && x.sub === 'NO' && x.odd === 'NO' && x.gone === 'NO' && !x.marked) && builtOne && relFish && relCsh,
        `under ${rows.map((x) => x.sname).join(', ')}: a linked worktree named with a quote answers YES, a plain checkout's subfolder NO, a folder named with a quote, a dollar-paren and a backquote NO with no marker, a folder not there NO; the built command reads as one under the fish and csh MODELS (a backslash-quote name, a line-break name) — RED (the release's text, a copy): the fish model runs a «touch» of its own (${relFish}), the csh model fails a line-break name (${relCsh})`,
        rows);
    }
  }
  console.log('⑫ (r11787) WHAT FIT AT THE RELEASE STILL FITS — the archive in parts; the half-done law; an archive the release made is still made (r11812 M2), and on this machine (r11815); a name never an option here too (r11841), nor a pattern (r11844); the links test\'s last link; odd names; the build before the out file; a dash member by a real unzip');
  {
    const RFS_REL = 'src/remote-fs.js', RFS_SRC = readRel(RFS_REL);
    const { RemoteFs } = require(path.join(REPO, RFS_REL));
    const cut = (from, to, tag) => MC.load(RFS_REL, anchored(RFS_SRC, from, to, tag), tag.replace(/\W+/g, '-')).RemoteFs;
    const shArgv = (SHELLS[0] || [])[1];
    const machine = (Cls, d) => {   // a stand-in ssh: each command run as sshd runs it, in the scene's folder, counted
      const bin = path.join(d, 'bin'), home = path.join(d, 'home'), sent = path.join(d, 'sent'); fs.mkdirSync(bin, { recursive: true }); fs.mkdirSync(home, { recursive: true });
      fs.writeFileSync(path.join(bin, 'ssh'), `#!/bin/sh\nfor a; do last=$a; done\nprintf x >> '${sent}'\ncd '${d}' && exec ${shArgv.join(' ')} -c "$last"\n`, { mode: 0o755 });
      const env = { ...ENV, PATH: `${bin}:${ENV.PATH}`, HOME: home };
      const r = new Cls({ get: (id) => ({ id, name: 'm12', transport: 'ssh' }), sshArgs: () => ['m12'], sshEnv: () => env, dataPlaneOn: () => false });
      r._win = async () => null; r._dev = async () => null; r.sentCount = () => (fs.existsSync(sent) ? fs.readFileSync(sent, 'utf8').length : 0); return r;
    };
    const zipMembers = (file) => {   // the central directory's names (no unzip needed)
      const b = fs.readFileSync(file); let e = b.length - 22; while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) return [];
      const out = [], count = b.readUInt16LE(e + 10); let q = b.readUInt32LE(e + 16);
      for (let i = 0; i < count && q + 46 <= b.length && b.readUInt32LE(q) === 0x02014b50; i++) { const nl = b.readUInt16LE(q + 28); out.push(b.subarray(q + 46, q + 46 + nl).toString('utf8')); q += 46 + nl + b.readUInt16LE(q + 30) + b.readUInt16LE(q + 32); }
      return out;
    };
    if (!shArgv) notFormed('⑫', 'no shell found on this machine');
    else {
      // F1: 300 files named by 15 Chinese characters each (45 bytes raw, 228 characters encoded) — the release archived them (its list,
      // shq'd, four times under Linux's 128 KiB one-argument bound: about 55 KB); the tip before this follow built ONE command over 64 KiB
      const CJK_DIGITS = '〇一二三四五六七八九';   // 15 Chinese characters a name (45 bytes, 228 characters encoded), unique by its last three
      const NAMES = Array.from({ length: 300 }, (_, i) => `檔案名稱測試資料夾內容物${String(i).padStart(3, '0').replace(/\d/g, (c) => CJK_DIGITS[c])}`);
      const scene = (kindExt) => {
        const d = freshDir('arch-cjk'), dir = path.join(d, 'filled'); fs.mkdirSync(dir);
        NAMES.forEach((n, i) => fs.writeFileSync(path.join(dir, n), `file ${i}\n`));
        return { d, dir, dest: path.join(d, `out${kindExt}`) };
      };
      const oneCommand = (() => { try { RC.remoteCommand(`${RC.decodeArg('p', 1)}; ${RC.decodeArg('d', 2)}; shift 2; for a in "$@"; do v=$(printf %b. "$a"); set -- "$@" "\${v%.}"; shift; done; cd "$p" && zip -r -nw "$d" "$@"`, ['/a/folder', '/a/out.zip', ...NAMES]); return 'built'; } catch (e) { return (e && e.code) || String(e); } })();
      const rows = {};
      if (has('zip')) {
        const z = scene('.zip'), r = machine(RemoteFs, z.d); let err = null;
        try { await r.makeArchive('h12', z.dest, z.dir, NAMES); } catch (e) { err = (e && e.code) || String(e); }
        const members = fs.existsSync(z.dest) ? zipMembers(z.dest) : [];
        rows.zip = { err, sent: r.sentCount(), whole: NAMES.every((n) => members.includes(n)), members: members.length, temp: fs.readdirSync(z.d).filter((f) => /vs-part-/.test(f)) };
      } else notFormed('⑫ F1 the zip', 'no zip on this machine');
      if (has('tar')) {
        const t = scene('.tar.gz'), r = machine(RemoteFs, t.d); let err = null;
        try { await r.makeArchive('h12', t.dest, t.dir, NAMES); } catch (e) { err = (e && e.code) || String(e); }
        const members = fs.existsSync(t.dest) ? String(cp.spawnSync('tar', ['-tzf', t.dest]).stdout || '').split('\n').filter(Boolean) : [];
        rows.tar = { err, sent: r.sentCount(), whole: NAMES.every((n) => members.includes(n)), members: members.length, list: fs.readdirSync(t.d).filter((f) => /vs-names-/.test(f)) };
      } else notFormed('⑫ F1 the tar', 'no tar on this machine');
      const done = Object.values(rows);
      ok(done.length > 0 && done.every((x) => !x.err && x.whole && x.sent > 3) && (!rows.zip || !rows.zip.temp.length) && (!rows.tar || !rows.tar.list.length) && oneCommand === 'remote_command_too_long',
        `F1: ${NAMES.length} names of 15 Chinese characters archived WHOLE in parts — ${Object.entries(rows).map(([k, x]) => `${k}: ${x.members} members over ${x.sent} commands`).join('; ')}; nothing left beside the archive — RED (the one command of the tip before this follow): ${oneCommand}`, JSON.stringify({ rows, oneCommand }));
      // r11806 L1: THE HALF-DONE LAW — a selection in parts whose LATER step fails leaves the destination AS IT WAS (absent, or byte for
      // byte what stood), nothing beside it, the code and its step said. Zip's second part fails by a stand-in first on the PATH that runs
      // the real zip and ends 14 («zip I/O error») at its second run (r11812 M2: an unreadable file is zip's FINISHED end 18 now); tar's
      // own run by an unreadable file, last of 301 names (GNU tar ends 2, any other tar 1: a failure either way). RED (tar writing the
      // destination itself, e153cc134's last step, a copy): a partial archive there
      const ZIP_BIN = has('zip'), TAR_BIN = has('tar');
      const standIn = (d, prog, body) => { const bin = path.join(d, 'bin'); fs.mkdirSync(bin, { recursive: true }); fs.writeFileSync(path.join(bin, prog), `#!/bin/sh\n${body}\n`, { mode: 0o755 }); };
      const runsOf = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').length : 0);   // a stand-in is read only where the script ran it
      const TAR_DEST_RED = cut('o=$(tar -${kind} "$t" --null -T "$l" 2>&1); r=$?; rm -f "$l"; ${TAR_END}', 'tar -${kind} "$d" --null -T "$l"; r=$?; rm -f "$l"; exit "$r"; ${TAR_END}', 'tar writing the destination itself');   // r11915: tar's end is the one TAR_END text
      const half = async (Cls, ext, standing) => {
        const d = freshDir('half12'), dir = path.join(d, 'filled'); fs.mkdirSync(dir);
        NAMES.forEach((n, i) => fs.writeFileSync(path.join(dir, n), `file ${i}\n`));
        const zip = ext === '.zip', ran = path.join(d, 'ran'), bad = path.join(dir, 'unreadable.bin');
        if (zip) standIn(d, 'zip', `printf x >> '${ran}'\ncase $(cat '${ran}') in xx*) echo 'zip I/O error: a stand-in: the disk filled at this part' >&2; exit 14;; esac\nexec '${ZIP_BIN}' "$@"`);
        else { fs.writeFileSync(bad, 'secret\n'); fs.chmodSync(bad, 0o000); }
        const dest = path.join(d, `out${ext}`);
        if (standing && zip) { fs.writeFileSync(path.join(d, 'stood.txt'), 'the archive that stood\n'); cp.spawnSync(ZIP_BIN, ['-q', dest, 'stood.txt'], { cwd: d }); }   // a REAL archive: zip adds to it (a text file it refuses at once)
        else if (standing) fs.writeFileSync(dest, 'the archive that stood\n');
        const stood = standing && fs.existsSync(dest) ? fs.readFileSync(dest) : null;
        let code = null, msg = '';
        try { await machine(Cls, d).makeArchive('h12', dest, dir, zip ? NAMES : [...NAMES, 'unreadable.bin']); } catch (e) { code = e && e.code; msg = String(e && e.message); }
        const readable = !zip && (() => { try { fs.readFileSync(bad); return true; } catch { return false; } })();   // a root runner reads it: no scene
        if (!zip) fs.chmodSync(bad, 0o600);
        const now = fs.existsSync(dest) ? fs.readFileSync(dest) : null;
        return { formed: (zip ? runsOf(ran) >= 2 : !readable) && code !== null && (!standing || !!stood), code, step: (msg.match(/(part \d+ of \d+|its last step|its first step)/) || [])[1] || null, kept: standing ? (!!now && !!stood && Buffer.compare(now, stood) === 0) : now === null, beside: fs.readdirSync(d).filter((f) => /\.vs-(?:part|names)-/.test(f)) };
      };
      // r13180: L1's and M2's scenes STARTED AT ONCE (each its own folder, stand-in in its bin, run counter and explicit env: nothing global),
      // each row then read in the order it was; every one of them is awaited before the «here» legs below (they swap the process PATH) and F4
      // (it replaces the write stream): those run alone, after
      const held = (p) => p.then((v) => ({ v }), (e) => ({ e })), took = async (o) => { const out = {}; for (const [k, q] of Object.entries(o)) { const r = await q; if (r.e) throw r.e; out[k] = r.v; } return out; };
      const halfP = { ...(ZIP_BIN ? { zip: { absent: held(half(RemoteFs, '.zip', false)), standing: held(half(RemoteFs, '.zip', true)) } } : {}), ...(TAR_BIN ? { tar: { absent: held(half(RemoteFs, '.tar.gz', false)), standing: held(half(RemoteFs, '.tar.gz', true)), red: held(half(TAR_DEST_RED, '.tar.gz', false)) } } : {}) };
      const M2P = {};   // M2's scenes: all started at once below, where m2 and its ends stand, and read in their order
      const halfRows = {};
      if (ZIP_BIN) halfRows.zip = await took(halfP.zip);
      if (TAR_BIN) halfRows.tar = await took(halfP.tar);
      const halfScenes = Object.values(halfRows).flatMap((x) => [x.absent, x.standing]);
      if (!halfScenes.length) notFormed('⑫ L1 the half-done law', 'no zip and no tar on this machine');
      else if (!halfScenes.every((x) => x.formed)) notFormed('⑫ L1 the half-done law', `a step did not fail here (${JSON.stringify(halfRows)}): the stand-in zip not run twice, an unreadable file read (a root runner?) or the archiver ended 0 — NOT MEASURED`);
      else {
        const tarRed = halfRows.tar && halfRows.tar.red;
        ok(halfScenes.every((x) => x.code === 'archive_part_failed' && x.step && x.kept && !x.beside.length) && (!tarRed || (tarRed.formed && !tarRed.kept)),
          `L1: a later step failing (zip: a stand-in running the real zip, ending 14 at its second part; tar: an unreadable file among 301 names): ${Object.entries(halfRows).map(([k, x]) => `${k} — «${x.absent.step}» said, the destination absent after, and a standing one byte for byte as it was, nothing beside it`).join('; ')}${tarRed ? ` — RED (tar writing the destination itself, a copy): ${tarRed.kept ? 'nothing left (red NOT formed)' : 'a partial archive left at the destination'}` : ''}`, JSON.stringify(halfRows));
      }
      // r11812 M2: AN ARCHIVE THE RELEASE MADE IS STILL MADE — the archiver's own «finished, with something left out or changed» end lands
      // the archive WHOLE and the answer says made with the program's own words: a stand-in first on the PATH running the real program,
      // then ending zip's 18 / GNU tar's 1 with a warning line; a real zip leaving out an unreadable file (18); a real zip whose LAST part
      // holds only names that are not there (12: the other parts' archive made; a selection of which nothing is there: not made, as the
      // release's 12). A stand-in tar naming itself bsdtar ends 1 the same: not made. RED (the amend's lines, a copy): not made, the
      // archive removed
      const ZIP_AMEND = cut('done; ${ZIP}', 'done; zip -r -nw "$t" "$@"', 'the amend zip part');
      const TAR_AMEND = cut('o=$(tar -${kind} "$t" --null -T "$l" 2>&1); r=$?; rm -f "$l"; ${TAR_END}', 'tar -${kind} "$t" --null -T "$l"; r=$?; rm -f "$l"; [ "$r" -eq 0 ] || { rm -f "$t"; exit "$r"; }; o=; ${TAR_END}', 'the amend tar build');
      const ABSENT = NAMES.map((n) => `缺席${n.slice(2)}`);   // 300 names of the same length, none of them there
      const ENDS = {
        zip18: (ran) => `printf x >> '${ran}'\n'${ZIP_BIN}' "$@"; r=$?; [ "$r" -eq 0 ] || exit "$r"\necho 'zip warning: could not open for reading: a stand-in left this out'\nexit 18`,
        // (r11917) each stand-in hands the act's PROBE («-cf /dev/null», the first step's) to the real tar: it says which road; only the archive's own run ends 1
        gnu1: (ran) => `case $1 in --version) exec '${TAR_BIN}' --version;; esac\n[ "$1 $2" = "-cf /dev/null" ] && exec '${TAR_BIN}' "$@"\nprintf x >> '${ran}'\n'${TAR_BIN}' "$@"; r=$?; [ "$r" -eq 0 ] || exit "$r"\necho 'tar: a stand-in: file changed as we read it' >&2\nexit 1`,
        bsd1: (ran) => `case $1 in --version) echo 'bsdtar 3.7.2 - libarchive 3.7.2 (a stand-in)'; exit 0;; esac\n[ "$1 $2" = "-cf /dev/null" ] && exec '${TAR_BIN}' "$@"\nprintf x >> '${ran}'\n'${TAR_BIN}' "$@"; r=$?; [ "$r" -eq 0 ] || exit "$r"\necho 'tar: a stand-in: file changed as we read it' >&2\nexit 1`,
      };
      const m2 = async (Cls, prog, end, names = NAMES, unreadable = false) => {
        const d = freshDir('made12'), dir = path.join(d, 'filled'); fs.mkdirSync(dir);
        NAMES.forEach((n, i) => fs.writeFileSync(path.join(dir, n), `file ${i}\n`));
        const ran = path.join(d, 'ran'), bad = path.join(dir, 'unreadable.bin'); if (end) standIn(d, prog, ENDS[end](ran));
        if (unreadable) { fs.writeFileSync(bad, 'secret\n'); fs.chmodSync(bad, 0o000); }
        const dest = path.join(d, prog === 'zip' ? 'out.zip' : 'out.tar.gz');
        let made = null, code = null, msg = '';
        try { made = await machine(Cls, d).makeArchive('h12', dest, dir, unreadable ? [...names, 'unreadable.bin'] : names); } catch (e) { code = e && e.code; msg = String(e && e.message); }
        const readable = unreadable && (() => { try { fs.readFileSync(bad); return true; } catch { return false; } })();   // a root runner reads it: no scene
        if (unreadable) fs.chmodSync(bad, 0o600);
        const exists = fs.existsSync(dest);
        const members = exists ? (prog === 'zip' ? zipMembers(dest) : String(cp.spawnSync('tar', ['-tzf', dest]).stdout || '').split('\n').filter(Boolean)) : [];
        return { ran: end ? runsOf(ran) : null, readable, made: !!(made && made.success), warnings: (made && made.warnings) || null, code, msg: msg.slice(0, 400), exists, whole: NAMES.every((n) => members.includes(n)), members: members.length, beside: fs.readdirSync(d).filter((f) => /\.vs-(?:part|names)-/.test(f)) };
      };
      const GNU_TAR = !!TAR_BIN && /GNU tar/.test(String(cp.spawnSync(TAR_BIN, ['--version']).stdout || ''));
      if (ZIP_BIN) { M2P.zip18 = { tip: held(m2(RemoteFs, 'zip', 'zip18')), red: held(m2(ZIP_AMEND, 'zip', 'zip18')) }; M2P.zipReal18 = { tip: held(m2(RemoteFs, 'zip', null, NAMES, true)), red: held(m2(ZIP_AMEND, 'zip', null, NAMES, true)) };
        M2P.zip12 = { tip: held(m2(RemoteFs, 'zip', null, [...NAMES, ...ABSENT])), red: held(m2(ZIP_AMEND, 'zip', null, [...NAMES, ...ABSENT])), none: held(m2(RemoteFs, 'zip', null, ABSENT.slice(0, 3))) }; }
      if (TAR_BIN) { if (GNU_TAR) M2P.gnu1 = { tip: held(m2(RemoteFs, 'tar', 'gnu1')), red: held(m2(TAR_AMEND, 'tar', 'gnu1')) }; M2P.bsd1 = { tip: held(m2(RemoteFs, 'tar', 'bsd1')) }; }
      const madeWith = (x, words) => x.made && !x.code && x.whole && !x.beside.length && typeof x.warnings === 'string' && x.warnings.includes(words);
      const notMade = (x) => !x.made && !!x.code && !x.exists && !x.beside.length;
      const m2rows = {}, m2bad = [];
      if (ZIP_BIN) {
        m2rows.zip18 = await took(M2P.zip18);
        if (!(m2rows.zip18.tip.ran >= 2 && m2rows.zip18.red.ran >= 1)) { notFormed('⑫ M2 zip\'s 18 by a stand-in', `the stand-in zip was not run by every part (${JSON.stringify(m2rows.zip18)})`); delete m2rows.zip18; }
        else if (!(madeWith(m2rows.zip18.tip, 'a stand-in left this out') && notMade(m2rows.zip18.red) && m2rows.zip18.red.code === 'archive_part_failed')) m2bad.push('zip18');
        m2rows.zipReal18 = await took(M2P.zipReal18);
        if (m2rows.zipReal18.tip.readable || m2rows.zipReal18.red.readable) { notFormed('⑫ M2 zip\'s 18 by a real zip', 'the unreadable file was read here (a root runner?)'); delete m2rows.zipReal18; }
        else if (!(madeWith(m2rows.zipReal18.tip, 'unreadable.bin') && notMade(m2rows.zipReal18.red))) m2bad.push('zipReal18');
        m2rows.zip12 = await took(M2P.zip12);
        if (!(madeWith(m2rows.zip12.tip, 'not matched') && !/Nothing to do/.test(m2rows.zip12.tip.warnings || '') && notMade(m2rows.zip12.none) && m2rows.zip12.none.code === 'archive_nothing_added')) m2bad.push('zip12');
        if (!notMade(m2rows.zip12.red)) notFormed('⑫ M2 zip\'s 12 red', `the amend's zip part did not refuse a part of absent names here (${JSON.stringify(m2rows.zip12.red)}): this zip did not end 12 on it`);
      } else notFormed('⑫ M2 the zip', 'no zip on this machine');
      if (TAR_BIN) {
        if (GNU_TAR) {
          m2rows.gnu1 = await took(M2P.gnu1);
          if (!(m2rows.gnu1.tip.ran >= 1 && m2rows.gnu1.red.ran >= 1)) { notFormed('⑫ M2 GNU tar\'s 1 by a stand-in', `the stand-in tar was not run (${JSON.stringify(m2rows.gnu1)})`); delete m2rows.gnu1; }
          else if (!(madeWith(m2rows.gnu1.tip, 'file changed as we read it') && notMade(m2rows.gnu1.red) && m2rows.gnu1.red.code === 'archive_part_failed')) m2bad.push('gnu1');
        } else notFormed('⑫ M2 GNU tar\'s 1', 'this machine\'s tar is not GNU tar: NOT MEASURED');
        m2rows.bsd1 = await took(M2P.bsd1);
        if (!(m2rows.bsd1.tip.ran >= 1)) { notFormed('⑫ M2 a bsdtar\'s 1 by a stand-in', `the stand-in tar was not run (${JSON.stringify(m2rows.bsd1)})`); delete m2rows.bsd1; }
        else if (!(notMade(m2rows.bsd1.tip) && m2rows.bsd1.tip.code === 'archive_part_failed' && /its last step/.test(m2rows.bsd1.tip.msg) && /file changed as we read it/.test(m2rows.bsd1.tip.msg))) m2bad.push('bsd1');
      } else notFormed('⑫ M2 the tar', 'no tar on this machine');
      if (!Object.keys(m2rows).length) notFormed('⑫ M2 an archive the release made is still made', 'no scene formed on this machine');
      else ok(!m2bad.length,
        `M2: an archive its archiver FINISHED is made — ${Object.entries(m2rows).map(([k, x]) => ({ zip18: () => `zip ending 18 (a stand-in after the real zip, run by ${x.tip.ran} parts): made whole, its words «${String(x.tip.warnings).slice(0, 90)}» in the answer`, zipReal18: () => `a real zip leaving out an unreadable file (18): made whole, its words «${String(x.tip.warnings).slice(0, 90)}»`, zip12: () => `a real zip whose last part holds only absent names: made whole of the rest, «${String(x.tip.warnings).slice(0, 60)}…» said and no «Nothing to do»; three absent names alone: not made (${x.none.code})${notMade(x.red) ? ' — RED (the amend): not made' : ''}`, gnu1: () => `GNU tar ending 1 (a stand-in after the real tar): made whole, its words «${String(x.tip.warnings).slice(0, 90)}»`, bsd1: () => `a tar naming itself bsdtar ending 1: NOT made (${x.tip.code}, its last step said with its words), nothing left` })[k]()).join('; ')} — RED (the amend's lines, a copy): ${['zip18', 'zipReal18', 'gnu1'].filter((k) => m2rows[k]).map((k) => `${k} ${notMade(m2rows[k].red) ? 'not made, the archive removed' : 'MADE (red NOT formed)'}`).join(', ')}${m2bad.length ? ` — WRONG: ${m2bad.join(', ')}` : ''}`, JSON.stringify(m2rows));
      // r11815: THE SAME LAW ON THIS MACHINE — the route's local road (src/routes/files.js) keeps an archive its archiver finished: a
      // stand-in first on the hub's PATH running the real program, then ending zip's 18 / GNU tar's 1 with a warning line — 200, made,
      // the words and the size (two acts: tar's version line asked ONCE); a real zip run quiet leaving out an unreadable file (18): made,
      // its words or the hub's sentence for its end; a stand-in tar naming itself bsdtar ending 1: 400 and the archive removed, as
      // before. RED (the amend's local road, a copy): 400, the archive removed
      const FILES_REL = 'src/routes/files.js', FILES_SRC = readRel(FILES_REL);
      const FINISHED = "const finished = !err || (type === 'zip' && end === 18) || (type === 'tar' && end === 1 && await gnuTarHere());";
      let hereSeq = 0;
      const routerOf = (red) => MC.load(FILES_REL, red ? anchored(FILES_SRC, FINISHED, 'const finished = !err;', 'the amend local road') : FILES_SRC, `files-here-${red ? 'red' : 'tip'}-${++hereSeq}`, red ? {} : { same: true });
      const pool = { call: async (op, { path: p }) => { if (op === 'exists') return { exists: fs.existsSync(p) }; if (op === 'unlink') { fs.unlinkSync(p); return {}; } if (op === 'stat') return { size: fs.statSync(p).size }; throw new Error(`the stand-in pool has no ${op}`); } };
      const postHere = (router, body) => new Promise((resolve) => {
        const layer = router.stack.find((l) => l.route && l.route.path === '/api/archive' && l.route.methods.post);
        const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { resolve({ status: this.code, body: b }); return this; } };
        Promise.resolve(layer.route.stack[0].handle({ body, query: {}, headers: {}, get: () => undefined, socket: {}, app: { locals: { safeFs: pool } } }, res, (e) => resolve({ status: 'next', body: String(e) }))).catch((e) => resolve({ status: 'threw', body: String(e) }));
      });
      const HERE_ENDS = {
        zip18: (ran) => `printf x >> '${ran}'\n'${ZIP_BIN}' "$@"; r=$?; [ "$r" -eq 0 ] || exit "$r"\necho 'zip warning: could not open for reading: a stand-in left this out' >&2\nexit 18`,
        gnu1: (ran, asked) => `case $1 in --version) printf x >> '${asked}'; exec '${TAR_BIN}' --version;; esac\n[ "$1 $2" = "-cf /dev/null" ] && exec '${TAR_BIN}' "$@"\nprintf x >> '${ran}'\n'${TAR_BIN}' "$@"; r=$?; [ "$r" -eq 0 ] || exit "$r"\necho 'tar: a stand-in: file changed as we read it' >&2\nexit 1`,
        bsd1: (ran, asked) => `case $1 in --version) printf x >> '${asked}'; echo 'bsdtar 3.7.2 - libarchive 3.7.2 (a stand-in)'; exit 0;; esac\n[ "$1 $2" = "-cf /dev/null" ] && exec '${TAR_BIN}' "$@"\nprintf x >> '${ran}'\n'${TAR_BIN}' "$@"; r=$?; [ "$r" -eq 0 ] || exit "$r"\necho 'tar: a stand-in: file changed as we read it' >&2\nexit 1`,
      };
      const here = async (red, prog, end, { unreadable = false, acts = 1 } = {}) => {
        const d = freshDir('here12'), dir = path.join(d, 'filled'), bin = path.join(d, 'bin'); fs.mkdirSync(dir); fs.mkdirSync(bin, { recursive: true });
        const names = ['one.txt', 'two.txt', 'three.txt']; names.forEach((n, i) => fs.writeFileSync(path.join(dir, n), `file ${i}\n`));
        const ran = path.join(d, 'ran'), asked = path.join(d, 'asked'), bad = path.join(dir, 'unreadable.bin');
        if (end) standIn(d, prog, HERE_ENDS[end](ran, asked));
        if (unreadable) { fs.writeFileSync(bad, 'secret\n'); fs.chmodSync(bad, 0o000); }
        const router = routerOf(red), was = process.env.PATH, answers = [];
        process.env.PATH = `${bin}:${was}`;   // the hub's own PATH: its archiver and its version ask find the stand-in first
        try {
          for (let k = 0; k < acts; k++) {
            const dest = path.join(d, `out${k}${prog === 'zip' ? '.zip' : '.tar.gz'}`);
            const a = await postHere(router, { paths: (unreadable ? [...names, 'unreadable.bin'] : names).map((n) => path.join(dir, n)), dest });
            const exists = fs.existsSync(dest);
            const members = exists ? (prog === 'zip' ? zipMembers(dest) : String(cp.spawnSync(TAR_BIN, ['-tzf', dest]).stdout || '').split('\n').filter(Boolean)) : [];
            answers.push({ status: a.status, success: !!(a.body && a.body.success), warnings: (a.body && a.body.warnings) || null, size: (a.body && a.body.size) ?? null, error: (a.body && a.body.error) || null, exists, whole: names.every((n) => members.includes(n)) });
          }
        } finally { process.env.PATH = was; }
        const readable = unreadable && (() => { try { fs.readFileSync(bad); return true; } catch { return false; } })();   // a root runner reads it: no scene
        if (unreadable) fs.chmodSync(bad, 0o600);
        return { ran: end ? runsOf(ran) : null, asked: end ? runsOf(asked) : null, readable, answers };
      };
      const madeHere = (a, words) => a.status === 200 && a.success && a.exists && a.whole && a.size > 0 && typeof a.warnings === 'string' && a.warnings.length > 0 && a.warnings.includes(words);
      const removedHere = (a) => a.status === 400 && !a.success && !a.exists;
      const hereRows = {}, hereBad = [];
      if (ZIP_BIN) {
        const z = { tip: await here(false, 'zip', 'zip18'), red: await here(true, 'zip', 'zip18') };
        if (!(z.tip.ran >= 1 && z.red.ran >= 1)) notFormed('⑫ M2 here: zip\'s 18 by a stand-in', `the stand-in zip was not run by the route (${JSON.stringify(z)})`);
        else { hereRows.zip18 = z; if (!(madeHere(z.tip.answers[0], 'a stand-in left this out') && removedHere(z.red.answers[0]))) hereBad.push('zip18'); }
        const q = { tip: await here(false, 'zip', null, { unreadable: true }), red: await here(true, 'zip', null, { unreadable: true }) };
        if (q.tip.readable || q.red.readable) notFormed('⑫ M2 here: zip\'s 18 by a real zip', 'the unreadable file was read here (a root runner?)');
        else { hereRows.zipReal18 = q; if (!(madeHere(q.tip.answers[0], '') && removedHere(q.red.answers[0]))) hereBad.push('zipReal18'); }
      } else notFormed('⑫ M2 here: the zip', 'no zip on this machine');
      if (TAR_BIN) {
        if (/GNU tar/.test(String(cp.spawnSync(TAR_BIN, ['--version']).stdout || ''))) {
          const g = { tip: await here(false, 'tar', 'gnu1', { acts: 2 }), red: await here(true, 'tar', 'gnu1') };
          if (!(g.tip.ran >= 2 && g.red.ran >= 1)) notFormed('⑫ M2 here: GNU tar\'s 1 by a stand-in', `the stand-in tar was not run by the route (${JSON.stringify(g)})`);
          else { hereRows.gnu1 = g; if (!(g.tip.answers.every((a) => madeHere(a, 'file changed as we read it')) && g.tip.asked === 1 && removedHere(g.red.answers[0]))) hereBad.push('gnu1'); }
        } else notFormed('⑫ M2 here: GNU tar\'s 1', 'this machine\'s tar is not GNU tar: NOT MEASURED');
        const b = { tip: await here(false, 'tar', 'bsd1') };
        if (!(b.tip.ran >= 1)) notFormed('⑫ M2 here: a bsdtar\'s 1 by a stand-in', `the stand-in tar was not run by the route (${JSON.stringify(b)})`);
        else { hereRows.bsd1 = b; if (!(removedHere(b.tip.answers[0]) && /file changed as we read it/.test(b.tip.answers[0].error || '') && b.tip.asked === 1)) hereBad.push('bsd1'); }
      } else notFormed('⑫ M2 here: the tar', 'no tar on this machine');
      // r11841: A NAME IS NEVER AN OPTION, ON THIS MACHINE TOO — a folder another party filled: files named as zip's log-file option and as
      // tar's checkpoint and its action (each beginning with a dash; the action a harmless marker write in the scratch), handed to the
      // route's local road: archived as MEMBERS by the real zip and the real tar, no marker. RED (the amend's line — the names bare, a
      // copy): the marker made
      const BARE = anchored(anchored(FILES_SRC, "...names.map((n) => './' + n)]; }", '...names]; }', 'zip names bare'), "'--', ...names.map((x) => (x.startsWith('@') ? './' + x : x))]", '...names]', 'tar names bare');
      const CHECK_HERE = ['--checkpoint=1', `--checkpoint-action=exec=touch ${MARK}`], ZOPT_HERE = `--logfile-path=${MARK}`;
      let bareSeq = 0;
      const bare = async (red, prog) => {
        const d = freshDir('bare12'), dir = path.join(d, 'filled'); fs.mkdirSync(dir);
        const names = prog === 'zip' ? [ZOPT_HERE, 'plain.txt'] : [...CHECK_HERE, 'plain.txt'];   // an ordinary file beside them (none: an empty archive refused first)
        for (const n of names) fs.writeFileSync(path.join(dir, n), 'a file\n');
        const dest = path.join(d, prog === 'zip' ? 'out.zip' : 'out.tar');
        const router = MC.load(FILES_REL, red ? BARE : FILES_SRC, `files-bare-${red ? 'red' : 'tip'}-${++bareSeq}`, red ? {} : { same: true });
        const a = await postHere(router, { paths: names.map((n) => path.join(dir, n)), dest });
        const members = fs.existsSync(dest) ? (prog === 'zip' ? zipMembers(dest) : String(cp.spawnSync(TAR_BIN, ['-tf', dest]).stdout || '').split('\n').filter(Boolean)) : [];
        return { status: a.status, error: (a.body && a.body.error) || null, members, whole: names.every((n) => members.includes(n)), marked: marked(d) || marked(dir) };
      };
      const bareRows = {};
      if (ZIP_BIN) bareRows.zip = { tip: await bare(false, 'zip'), red: await bare(true, 'zip') }; else notFormed('⑫ N1 here: the zip', 'no zip on this machine');
      if (TAR_BIN) bareRows.tar = { tip: await bare(false, 'tar'), red: await bare(true, 'tar') }; else notFormed('⑫ N1 here: the tar', 'no tar on this machine');
      for (const [k, x] of Object.entries(bareRows)) if (!x.red.marked) { notFormed(`⑫ N1 here: the ${k} red`, `the names handed bare made no marker here (${JSON.stringify(x.red)}): this ${k} did not read them as its options — its harm NOT MEASURED`); x.unformed = true; }
      if (!Object.keys(bareRows).length) notFormed('⑫ N1 here: a name is never an option', 'no zip and no tar on this machine');
      else ok(Object.values(bareRows).every((x) => x.tip.status === 200 && x.tip.whole && !x.tip.marked),
        `N1 HERE (r11841, the route's local road): ${Object.entries(bareRows).map(([k, x]) => `${k} — files named «${(k === 'zip' ? [ZOPT_HERE] : CHECK_HERE).join('» and «')}» archived as members (${x.tip.members.length}), no marker${x.unformed ? '' : ' — RED (the names bare, a copy): the marker MADE'}`).join('; ')}`, JSON.stringify(bareRows));
      // r11844: ON THIS ROAD ZIP READS NO NAME AS A PATTERN — two files, «a[1].txt» and «a1.txt», only the first selected: the archive holds
      // exactly that one (zip's «-nw», as the other machine's road). RED (the amend's line, no «-nw», a copy): another member in its place,
      // or the selected one left out
      const WILD_RED = anchored(FILES_SRC, "args = ['-r', '-q', '-y', '-nw', destPath,", "args = ['-r', '-q', '-y', destPath,", 'zip reading a name as a pattern');
      const wild = async (red) => {
        const d = freshDir('wild12'), dir = path.join(d, 'filled'); fs.mkdirSync(dir);
        for (const n of ['a[1].txt', 'a1.txt']) fs.writeFileSync(path.join(dir, n), `${n}\n`);
        const dest = path.join(d, 'out.zip');
        const router = MC.load(FILES_REL, red ? WILD_RED : FILES_SRC, `files-wild-${red ? 'red' : 'tip'}-${++bareSeq}`, red ? {} : { same: true });
        const a = await postHere(router, { paths: [path.join(dir, 'a[1].txt')], dest });
        return { status: a.status, error: (a.body && a.body.error) || null, members: fs.existsSync(dest) ? zipMembers(dest) : [] };
      };
      if (!ZIP_BIN) notFormed('⑫ N2 here: zip reads no name as a pattern', 'no zip on this machine');
      else {
        const w0 = await wild(false), w1 = await wild(true);
        const exact = (x) => x.status === 200 && JSON.stringify(x.members) === JSON.stringify(['a[1].txt']);
        if (exact(w1)) notFormed('⑫ N2 here: the red', `this zip read «./a[1].txt» as the name itself even with no «-nw» (${JSON.stringify(w1)}): its harm NOT MEASURED`);
        ok(exact(w0), `N2 HERE (r11844): «a[1].txt» and «a1.txt» in one folder, only the first selected — the archive holds exactly «a[1].txt»${exact(w1) ? '' : ` — RED (no «-nw», a copy): ${w1.status === 200 ? `the archive holds ${JSON.stringify(w1.members)}` : `refused (${String(w1.error).slice(0, 120)})`}`}`, JSON.stringify({ w0, w1 }));
      }
      try { require(path.join(REPO, 'src/server/child-starter.js')).childStarter().closePipe(); } catch { }
      if (!Object.keys(hereRows).length) notFormed('⑫ M2 here: the local road', 'no scene formed on this machine');
      else ok(!hereBad.length,
        `M2 HERE (r11815, the route's local road): ${Object.entries(hereRows).map(([k, x]) => ({ zip18: () => `zip ending 18 (a stand-in after the real zip): 200, made whole (${x.tip.answers[0].size} bytes), «${String(x.tip.answers[0].warnings).slice(0, 80)}»`, zipReal18: () => `a real zip run quiet leaving out an unreadable file (18): 200, made whole, ${String(x.tip.answers[0].warnings).startsWith('zip ended 18:') ? 'the hub\'s sentence for its end (zip said nothing)' : 'zip\'s own words'} «${String(x.tip.answers[0].warnings).slice(0, 80)}»`, gnu1: () => `GNU tar ending 1 (a stand-in after the real tar), two acts: 200 both, made whole, «${String(x.tip.answers[0].warnings).slice(0, 80)}», its version line asked ${x.tip.asked} time(s)`, bsd1: () => `a tar naming itself bsdtar ending 1: ${x.tip.answers[0].status}, the archive removed, its first line the error` })[k]()).join('; ')} — RED (the amend's local road, a copy): ${['zip18', 'zipReal18', 'gnu1'].filter((k) => hereRows[k]).map((k) => `${k} ${removedHere(hereRows[k].red.answers[0]) ? '400, the archive removed' : 'KEPT (red NOT formed)'}`).join(', ')}${hereBad.length ? ` — WRONG: ${hereBad.join(', ')}` : ''}`, JSON.stringify(hereRows));
      // F2: the links test's LAST link broken — the folder link before it is still a folder; RED (today's line, a copy): read as a file
      const LINKS_RED = cut(`[ -d "$b/$n" ] && printf '%s\\\\n' "$a"; done; exit 0\``, `[ -d "$b/$n" ] && printf '%s\\\\n' "$a"; done\``, 'the links test ending on its test');
      const links = async (Cls) => {
        const d = freshDir('links12'), dir = path.join(d, 'dir'); fs.mkdirSync(path.join(dir, 'real folder'), { recursive: true });
        // sorted LAST: the listing's «LC_ALL=C sort» orders a link by its size AS TEXT (its target's length) — both targets of two digits
        // (11 and 17 characters, relative to the folder), the broken one longer (an absolute target of three digits sorted FIRST: red never formed)
        fs.symlinkSync('real folder', path.join(dir, 'a folder link')); fs.symlinkSync('gone, never there', path.join(dir, 'z broken link'));
        const l = await machine(Cls, d).list('h12', dir); const it = (n) => l.items.find((i) => i.name === n) || {};
        return { folderLink: it('a folder link').isDirectory === true, broken: it('z broken link').isDirectory === true };
      };
      const k0 = await links(RemoteFs), k1 = await links(LINKS_RED);
      ok(k0.folderLink && !k0.broken && !k1.folderLink,
        `F2: two links, the last one broken — the folder link read as a folder, the broken one not — RED (the loop ending on its test, a copy): the folder link read as a file`, JSON.stringify({ k0, k1 }));
      // F3: an empty, «.» or «..» name refused by name, nothing sent
      const odd = [];
      for (const n of ['', '.', '..']) { const d = freshDir('odd12'), r = machine(RemoteFs, d); let code = null; try { await r.makeArchive('h12', path.join(d, 'x.zip'), d, ['fine.txt', n]); } catch (e) { code = e && e.code; } odd.push({ n, code, sent: r.sentCount() }); }
      ok(odd.every((x) => x.code === 'archive_name_refused' && x.sent === 0),
        `F3: a selected name empty, «.» or «..» refused by name (archive_name_refused), nothing sent`, JSON.stringify(odd));
      // F4: a name past the bound — refused, and NO out file left; RED (the out file opened before the build, a copy): an empty file left
      const OPEN_FIRST = cut(`    const cmd = h?.transport === 'dial' ? RC.remoteCommand(script, args) : RC.remoteCommand(\`n=$1; shift; { \${script}; } | head -c "$n"\`, [String(cap + 1), ...args]);\n    let wsFault = null;\n    const ws = fs.createWriteStream(outPath);`,
        `    let wsFault = null;\n    const ws = fs.createWriteStream(outPath);\n    const cmd = h?.transport === 'dial' ? RC.remoteCommand(script, args) : RC.remoteCommand(\`n=$1; shift; { \${script}; } | head -c "$n"\`, [String(cap + 1), ...args]);`, 'the out file opened before the build');
      const longPath = '/' + 'é'.repeat(8000);   // 16000 bytes outside the plain set: 80000 characters encoded
      // the out file is read after the stream's OWN open event (a write stream opens its file after the call returned: read at once, the
      // red's empty file was not there yet and the red never formed) — the streams opened on the out path counted, each one awaited, closed
      const f4 = async (Cls) => {
        const d = freshDir('f4'), out = path.join(d, 'out.bin'), opened = [], real = fs.createWriteStream; let code = null;
        fs.createWriteStream = function (p, ...a) { const s = real.call(this, p, ...a); if (String(p) === out) opened.push(s); return s; };
        try { await machine(Cls, d).fetchToLocal('h12', longPath, out); } catch (e) { code = e && e.code; } finally { fs.createWriteStream = real; }
        for (const s of opened) { if (s.pending !== false) await new Promise((r) => { s.once('open', r); s.once('error', r); s.once('close', r); }); }
        const left = fs.existsSync(out); for (const s of opened) s.destroy();
        return { code, opened: opened.length, left };
      };
      const g0 = await f4(RemoteFs), g1 = await f4(OPEN_FIRST);
      ok(g0.code === 'remote_command_too_long' && !g0.opened && !g0.left && g1.code === 'remote_command_too_long' && g1.opened === 1 && g1.left,
        `F4: a path past the bound refused by name (${g0.code}) and no out file left — RED (the out file opened before the build, a copy): an empty file left behind`, JSON.stringify({ g0, g1 }));
      // F5: a member whose name begins with «-», previewed through a REAL unzip («\\-»: its pattern reads it as a plain dash); RED: the
      // escape cut — unzip reads the member's name as its own option
      if (!has('zip') || !has('unzip')) notFormed('⑫ F5 a dash member by a real unzip', 'no zip or no unzip on this machine: NOT MEASURED');
      else {
        const DASH_RED = cut(`.replace(/^-/, '\\\\-')`, '', 'the dash escape cut');
        const dash = async (Cls) => {
          const d = freshDir('dash12'), src = path.join(d, 'src'); fs.mkdirSync(src);
          fs.writeFileSync(path.join(src, '-x'), 'the dash member\n'); fs.writeFileSync(path.join(src, 'other.txt'), 'other\n');
          const ar = path.join(d, 'a.zip'); cp.spawnSync('zip', ['-q', '-nw', ar, './-x', './other.txt'], { cwd: src });
          const out = path.join(d, 'entry.out'); let err = null;
          try { await machine(Cls, d).archiveExtractEntry('h12', ar, '-x', out); } catch (e) { err = (e && e.message) || String(e); }
          return { members: zipMembers(ar), content: fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : null, err };
        };
        const h0 = await dash(RemoteFs), h1 = await dash(DASH_RED);
        ok(h0.members.includes('-x') && h0.content === 'the dash member\n' && h1.content !== 'the dash member\n',
          `F5: a member named «-x» previewed through a real unzip: its own bytes — RED (the escape cut, a copy): ${JSON.stringify(h1.content)}${h1.err ? ` (${h1.err.slice(0, 80)})` : ''}`, JSON.stringify({ h0, h1 }));
      }
    }
  }
  console.log('⑭ B-3972, the first slice of the order by harm (主开发 r14161, r14163): findKeeperFor, the Resume\'s keeper probe, through the builder — driven for real under each login shell');
  {
    // the REAL findKeeperFor on a stand-in machine whose _hostShell runs the command it is handed under each login shell this machine holds, in
    // a scratch home, and REJECTS on a status that is not 0 (as _ssh does): (i) an agent store holding this conversation's live session (its
    // child the suite's own process) and no old keeper folder answers that session; (ii) a store with no run in it, and (iii) a home with no store at
    // all, a machine that was just added, answer no keeper (null), never the probe's failure. RED (the builder cut, a copy: the same script handed to the login shell as text, the release's road): under zsh
    // the first glob that matched nothing aborts the whole text, and (i) and (ii) answer the failure sentinel the Resume refuses as the machine not
    // responding (主开发 r14163: the zsh red is the unit's own); the release's road under every other shell is said as read
    const H_REL = 'src/hosts.js', H_SRC = readRel(H_REL), { HostManager } = require(path.join(REPO, H_REL));
    const RED14 = MC.load(H_REL, anchored(H_SRC, "RC.remoteCommand(RC.ARGV_SCRIPT, ['sh', '-c', held ? `${look}\\n${held[1]}` : look, 'sh', conversationId, ...(held ? held.slice(4) : [])])", '`set -- ${JSON.stringify(conversationId)}; ${look}`', 'the keeper probe as text to the login shell'), 'hosts-keeper-text').HostManager;
    const CID = 'b3972_cid-14', SID = 'agentd-sid-14';
    const drive = async (HM, argv, holds) => {   // `holds`: 'run' | 'no run' | 'no store'
      const home = freshDir('kp14');
      const d = path.join(home, '.vibespace', 'agentd', 'state', 'sessions'); if (holds !== 'no store') fs.mkdirSync(d, { recursive: true });   // (with no run in it a pattern names no file, which ends the text of a login shell that is zsh)
      if (holds === 'run') fs.writeFileSync(path.join(d, `${SID}.json`), JSON.stringify({ sid: SID, args: ['--resume', CID], childPid: process.pid }));
      let sent = null;
      const fake = { get: (id) => ({ id, name: id }), _hostShell: async (h, cmd) => { sent = cmd; const r = runIn(argv, cmd, [], { cwd: home, home }); if (r.status !== 0) throw new Error(String(r.stderr || '').trim().slice(0, 120) || `status ${r.status}`); return String(r.stdout || ''); } };
      let val; try { val = await HM.prototype.findKeeperFor.call(fake, 'h14', CID); } catch (e) { val = { threw: String((e && e.message) || e) }; }
      return { val, sent };
    };
    const said = (v) => (v == null ? 'none' : v.error ? `the failure sentinel (${String(v.reason || '').slice(0, 60)})` : v.threw ? `a throw (${v.threw.slice(0, 60)})` : `${v.kind}|${v.sid}`);
    if (!SHELLS.length) notFormed('⑭ the keeper probe', 'no shell found on this machine');
    else {
      const rows = [];
      for (const [sname, argv] of SHELLS) {
        const live = await drive(HostManager, argv, 'run'), none = await drive(HostManager, argv, 'no run'), bare = await drive(HostManager, argv, 'no store');
        const rLive = await drive(RED14, argv, 'run'), rNone = await drive(RED14, argv, 'no run');
        rows.push({ sname, live: live.val, none: none.val, bare: bare.val, sent: live.sent || '', rLive: rLive.val, rNone: rNone.val });
      }
      const M = globalThis.__vsB3972Models, sent = rows[0].sent;
      const modelsOne = !!M && M.fishModel(sent).cmds?.length === 1 && !M.cshModel(sent).error && M.cshModel(sent).cmds?.length === 1;
      const right = rows.every((x) => x.live && x.live.kind === 'agentd' && x.live.sid === SID && x.none === null && x.bare === null && RC.isBuilt(x.sent));
      const z = rows.find((x) => x.sname === 'zsh');
      if (!z) notFormed('⑭ its red under zsh', 'zsh is not on this machine: the release\'s road NOT MEASURED under it');
      const others = rows.filter((x) => x.sname !== 'zsh').map((x) => `${x.sname}: ${said(x.rLive)} / ${said(x.rNone)}`).join('; ');
      ok(right && modelsOne && (!z || !!(z.rNone && z.rNone.error)),
        `under ${rows.map((x) => x.sname).join(', ')}, the probe built (the id its encoded argument): an agent store holding the conversation's live session and no old keeper folder answers agentd|${SID}; a store with no run in it, and a home with no store at all, answer none, never the failure; its command reads as one under the fish and csh MODELS — RED (the builder cut, a copy: the script as text to the login shell)${z ? `: under zsh ${said(z.rLive)} / ${said(z.rNone)} (the Resume refused as the machine not responding)` : ' under zsh: NOT FORMED'}; under the others, as read: ${others || 'none'}`,
        rows.map((x) => ({ sname: x.sname, live: said(x.live), none: said(x.none), built: RC.isBuilt(x.sent) })));
    }
  }
  console.log('⑬ B-3972 S2 (主开发 r14049): ws-create\'s create preflight on another machine — the folder probe and the recreate, the folder the builder\'s encoded argument, run under each login shell');
  {
    // the two scripts LIFTED from src/ws-create.js (their decode line the builder's own), built with the folder as the one argument and run
    // by each login shell this machine holds in a scratch home (the start's `cd` reads the folder as written: no home step) — RED (the
    // release's recreate text, a copy): mkdir reads a folder «-dash2» as its options and makes nothing
    const WSC = readRel('src/ws-create.js');
    const lift = (marker) => { const m = /RCW\.remoteCommand\(`(\$\{RCW\.decodeArg\('d', 1\)\}; [^`]*)`, \[cwd\]\)/g; for (const x of WSC.matchAll(m)) if (x[1].includes(marker)) return x[1].replace("${RCW.decodeArg('d', 1)}", RC.decodeArg('d', 1)); return null; };
    const PROBE = lift('__VS_DIR_MISSING__'), MAKE = lift('__VS_MKDIR_OK__');
    if (!SHELLS.length) notFormed('⑬ the create preflight', 'no shell found on this machine');
    else if (!PROBE || !MAKE) ok(false, '⑬ the probe and the recreate are found in src/ws-create.js in the builder\'s form', { PROBE: !!PROBE, MAKE: !!MAKE });
    else {
      const out = [];
      for (const [sname, argv] of SHELLS) {
        const home = path.join(freshDir('wsc13'), 'home'), ODD = `it's $(touch ${MARK}) \`touch ${MARK}\``; fs.mkdirSync(path.join(home, ODD), { recursive: true });
        const run = (cmd) => cp.spawnSync(argv[0], [...argv.slice(1), '-c', cmd], { cwd: home, env: { ...ENV, HOME: home }, encoding: 'utf8', timeout: 8000 }).stdout || '';
        const there = run(RC.remoteCommand(PROBE, [ODD])), gone = run(RC.remoteCommand(PROBE, ['no such folder'])), made = run(RC.remoteCommand(MAKE, ['-dash']));
        const relMade = run("mkdir -p '-dash2' && echo __VS_MKDIR_OK__");   // stale-pins: kept — the RED: the release's recreate text
        out.push({ sname, there: there.includes('__VS_DIR_OK__'), gone: gone.includes('__VS_DIR_MISSING__'), made: made.includes('__VS_MKDIR_OK__') && fs.existsSync(path.join(home, '-dash')), relMade: relMade.includes('__VS_MKDIR_OK__') || fs.existsSync(path.join(home, '-dash2')), marked: marked(home) });
      }
      ok(out.every((x) => x.there && x.gone && x.made && !x.relMade && !x.marked),
        `⑬ under ${out.map((x) => x.sname).join(', ')}: a folder named with a quote, a dollar-paren and a backquote is FOUND, a missing one said MISSING, a folder «-dash» MADE, no marker — RED (the release's recreate text, a copy): «-dash2» ${out.every((x) => !x.relMade) ? 'not made (read as an option)' : 'MADE'}`, out);
    }
  }
} catch (e) { ok(false, `the suite itself failed: ${(e && e.stack) || e}`); }
report();
