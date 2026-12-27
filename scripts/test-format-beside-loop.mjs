#!/usr/bin/env node
// FORMAT IN THE CODE EDITOR, AND A MACHINE'S TOOL INSTALL, RUN BESIDE THE HUB'S LOOP (主开发 r18183 (1), lane hub-loop-stalls).
// Both waited for their program ON the loop: every window stood still for a formatter's whole run (10 s at the most, 20 s for
// Python) and for the tools' tar (15 s at the most). FAST: the real files route behind a real express app, the real starter, the
// real installAgentTools; stand-in programs on a sandbox PATH that log their start and end and wait for the scene's own word.
//   ① while a formatter runs the hub answers others — RED: a copy that waits for it as the release did
//   ② the words of a failure are the release's: a program that is not there, one that refuses the text, one that ends non-zero with
//      a text — and for Python a program that is not there never speaks over the one that answered (RED: the release's last word)
//   ③ a run that was cut is never handed back as the file: past the size, past the time; a text too large starts nothing —
//      RED: the release's rule (any output counts) hands a cut text back
//   ④ one at a time for a file, two files side by side, whoever has gone starts nothing, nothing kept after the end —
//      REDs: a copy that does not wait, a copy that does not ask who is still there
//   ⑤ the tools' tar beside the loop, the files landed whole; its failure in tar's own words, no answer in time said — RED: as ①
//   ⑥ the page: typed meanwhile ⇒ the text stays and the words say so (RED: laid over it); pressed again ⇒ one ask; closed ⇒ the ask
//      let go, nothing laid; no answer ⇒ said, the button free again; the mark of an unsaved text comes back after the words
// Run: node scripts/test-format-beside-loop.mjs
import './scratch.mjs';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { armWatchdog } from './suite-watchdog.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url), express = require('express');
const { ok, report } = checker();
armWatchdog({ capMs: 60e3 });
const MC = mutantCopies('format-beside-loop', REPO), ROOT = scratch('format-beside-loop');
const CTL = path.join(ROOT, 'ctl'), LOG = path.join(ROOT, 'log'); fs.mkdirSync(CTL, { recursive: true }); fs.writeFileSync(LOG, '');
const log = () => fs.readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean);
const go = (id) => fs.writeFileSync(path.join(CTL, 'go-' + id), '');
/** a fact waited for, by turns (never judged by the clock): true once it holds, false after 1500 looks */
const until = async (fact) => { for (let i = 0; i < 1500; i++) { if (fact()) return true; await new Promise((r) => setTimeout(r, 10)); } return false; };

// THE STAND-INS. A formatter reads its text whole; the text's first line says what it does: «# <id> <what>»
const OWN_PATH = process.env.PATH;
const HOLD = (id) => `i=0; while [ ! -e "${CTL}/go-${id}" ] && [ $i -lt 1000 ]; do sleep 0.02; i=$((i+1)); done`;
const place = (dir, name, body) => { fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, name); fs.writeFileSync(f, `#!/bin/sh\nPATH='${OWN_PATH}'; export PATH\n${body}\n`); fs.chmodSync(f, 0o755); };
const formatter = (name) => `in=$(cat; printf x); in=\${in%x}; set -- $(printf '%s\\n' "$in" | head -n 1); id=$2; what=$3
echo "start ${name} $id" >> '${LOG}'
case "$what" in
  hold) ${HOLD('$id')} ;;
  short) sleep 0.3 ;;
  no) echo "error: ${name} cannot read line 3" >&2; echo 'a second line' >&2; exit 2 ;;
  odd) printf 'left as it was by ${name}\\n'; exit 1 ;;
  part) printf 'half of it'; exec sleep 30 </dev/null ;;
  twelve) for n in 1 2 3 4 5 6 7 8 9 10 11 12; do printf '%s' "$in"; done ;;
esac
echo "end ${name} $id" >> '${LOG}'
printf 'laid out by ${name}\\n%s' "$in"`;
const bin = (tag, names) => { const d = path.join(ROOT, 'bin-' + tag); fs.mkdirSync(d, { recursive: true }); for (const n of names) place(d, n, formatter(n)); return d; };
const ALL = bin('all', ['ruff', 'black', 'shfmt', 'rustfmt']), RUFF = bin('ruff', ['ruff']), BLACK = bin('black', ['black']), NONE = bin('none', []);
const text = (id, what = '', rest = 'x = 1\n') => `# ${id} ${what}\n${rest}`;

// THE HUB: the files router behind express; `held` = what the log held at the moment the route's handler gave the loop back
const F = 'src/routes/files.js', SRC = fs.readFileSync(path.join(REPO, F), 'utf8');
const serve = async (router) => {
  const app = express(), S = { came: 0, left: [], held: [] };
  app.use(express.json({ limit: '50mb' }));
  app.get('/ping', (req, res) => res.json({ pong: true }));
  app.use((req, res, next) => { S.came++; res.on('close', () => { S.left.push(String(req.body.code).split('\n')[0]); }); next(); S.held.push(log().join('|')); });
  app.use(router);
  const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const ask = (method, url, body, signal) => new Promise((resolve) => {
    const q = http.request({ host: '127.0.0.1', port: srv.address().port, path: url, method, agent: false, headers: { 'Content-Type': 'application/json' }, signal }, (res) => { let d = ''; res.setEncoding('utf8'); res.on('data', (c) => { d += c; }); res.on('end', () => resolve({ code: res.statusCode, body: JSON.parse(d) })); });
    q.on('error', (e) => resolve({ gone: e.name })); q.end(body === undefined ? undefined : JSON.stringify(body));
  });
  return { S, end: () => srv.close(), ping: () => ask('GET', '/ping'), format: (code, o = {}, signal) => ask('POST', '/api/format', { code, language: 'shell', ...o }, signal) };
};
const onPath = async (dir, fn) => { const was = process.env.PATH; process.env.PATH = dir; try { return await fn(); } finally { process.env.PATH = was; } };
const RUN = 'const r = await childStarter().run(cmd, args, { timeoutMs: FORMAT_MS, maxBuffer: FORMAT_MAX, capture: true, input: code, envAdd });';
const WAITS = "const x = require('child_process').spawnSync(cmd, args, { input: code, encoding: 'utf8', timeout: FORMAT_MS, maxBuffer: FORMAT_MAX }), r = { started: !x.error || x.error.code !== 'ENOENT', error: x.error && x.error.code, code: x.status, stdout: x.stdout, stderr: x.stderr };";
const hub = await serve(require(path.join(REPO, F)));

console.log('① while a formatter runs the hub answers others');
{
  const p = onPath(ALL, () => hub.format(text('a1', 'hold')));
  const began = await until(() => log().includes('start shfmt a1')), pong = await hub.ping(), out = log().includes('end shfmt a1');
  go('a1'); const r = await p;
  const red = await serve(MC.load(F, anchored(SRC, RUN, WAITS, 'the formatter waited for'), 'waits'));
  const r0 = await onPath(ALL, () => red.format(text('a2', 'short'))); red.end();
  ok(began && pong.body.pong === true && !out && r.code === 200 && r.body.formatted === 'laid out by shfmt\n' + text('a1', 'hold')
    && r0.code === 200 && red.S.held[0].includes('end shfmt a2') && !hub.S.held[0].includes('a1'),
    'a formatter that is still running: the hub answers another request, then hands the formatted text; RED (the release\'s wait, in a copy): the route gave the loop back only after the program had ended', { r, r0, held: [hub.S.held, red.S.held] });
}
console.log('② the words of a failure');
{
  const say = async (dir, language, what, H = hub) => { const r = await onPath(dir, () => H.format(text('b', what), { language })); return r.code === 200 ? r.body.formatted.split('\n')[0] : `${r.code} ${r.body.error}`; };
  const got = [await say(ALL, 'go', ''), await say(ALL, 'shell', 'no'), await say(ALL, 'rust', 'odd'), await say(ALL, 'cobol', ''), await say(ALL, 'constructor', '')];
  ok(JSON.stringify(got) === JSON.stringify(['422 spawnSync gofmt ENOENT', '422 error: shfmt cannot read line 3', 'left as it was by rustfmt', '400 No server-side formatter for cobol', '400 No server-side formatter for constructor']),
    'a program that is not there, the first line of what a program says, a text that came with a non-zero end, a language with no formatter: as the release said them', got);
  const py = [await say(ALL, 'python', ''), await say(BLACK, 'python', ''), await say(ALL, 'python', 'no'), await say(RUFF, 'python', 'no'), await say(NONE, 'python', '')];
  const red = await serve(MC.load(F, anchored(SRC, 'if (!said || !e.missing || said.missing) said = e;', 'said = e;', 'the last word always'), 'last-word'));
  const py0 = await say(RUFF, 'python', 'no', red); red.end();
  ok(JSON.stringify(py) === JSON.stringify(['laid out by ruff', 'laid out by black', '422 error: black cannot read line 3', '422 error: ruff cannot read line 3', '422 spawnSync black ENOENT']) && py0 === '422 spawnSync black ENOENT',
    'Python: ruff first, black where ruff gave no text, black\'s words where both speak; with ruff alone on the machine ruff\'s own words; RED (the release\'s last word, in a copy): a text ruff refused is told as «black is not there»', { py, py0 });
}
console.log('③ a run that was cut is never the file');
{
  const small = anchored(SRC, 'FORMAT_MAX = 4 * 1024 * 1024;', 'FORMAT_MAX = 64 * 1024;', 'a small bound'), long = 'y = 2\n'.repeat(7000), code = text('c1', 'twelve', long);   // 42 KB in, thirteen times that out: the runtime hands back what it had read when the bound was passed, a pipe's worth or two of it
  const S1 = await serve(MC.load(F, small, 'small')), over = await onPath(ALL, () => S1.format(code)), large = await onPath(ALL, () => S1.format(text('c2', '', long + long)));
  const S0 = await serve(MC.load(F, anchored(anchored(small, RUN, WAITS, 'the wait'), 'const no = (words, missing = false)', 'if (r.stdout) return r.stdout;\n  const no = (words, missing = false)', 'any output counts'), 'any-output')), cut = await onPath(ALL, () => S0.format(code));
  S1.end(); S0.end();
  ok(over.code === 422 && over.body.error === 'the formatted text is over 4 MB: nothing changed' && large.code === 422 && /^the text is over 4 MB/.test(large.body.error) && !log().some((l) => l.endsWith(' c2'))
    && cut.code === 200 && cut.body.formatted.length < code.length * 12 && code.startsWith(cut.body.formatted.slice(0, 100)),
    'an answer past the bound: refused, never its first part; a text past the bound: refused, no program started; RED (the release\'s rule, any output counts, in a copy): the cut text handed back as the file formatted', { over, large, cut: [cut.code, cut.body.formatted && cut.body.formatted.length] });
  const ST = await serve(MC.load(F, anchored(SRC, 'const FORMAT_MS = 10000,', 'const FORMAT_MS = 400,', 'a short bound'), 'short')), late = await onPath(ALL, () => ST.format(text('c3', 'part'))); ST.end();
  ok(late.code === 422 && late.body.error === 'spawnSync shfmt ETIMEDOUT', 'a program that wrote a part and never ended: refused at the bound, in the release\'s words, its part never handed on', late);
}
console.log('④ one at a time for a file');
await onPath(ALL, async () => {   // one PATH for the whole section: a press that waits reads it later
  const at = (H, id, what, o = {}, signal) => H.format(text(id, what), { filePath: '/w/run.sh', ...o }, signal);
  const mine = (ids) => log().filter((l) => ids.some((i) => l.endsWith(' ' + i)));
  const listed = MC.load(F, anchored(SRC, 'const formatsOut = new Map();', 'const formatsOut = router.formatsOut = new Map();', 'the list, to be read'), 'listed'), watched = await serve(listed), kept = listed.formatsOut;
  const scene = async (H, t) => {
    const n = H.S.came, one = at(H, t + '1', 'hold'); await until(() => log().includes(`start shfmt ${t}1`));
    const two = at(H, t + '2', ''); await until(() => H.S.came === n + 2);
    const far = await at(H, t + '3', '', { host: 'h-9' }), other = await at(H, t + '4', '', { filePath: '/w/b.sh' });
    const ctl = new AbortController(), gone = at(H, t + '5', '', {}, ctl.signal); await until(() => H.S.came === n + 5); ctl.abort(); await gone; await until(() => H.S.left.includes(`# ${t}5 `));
    return { far, other, before: mine([t + '1', t + '2']), end: async () => { go(t + '1'); const r = [await one, await two, await at(H, t + '6', '')]; return { codes: r.map((x) => x.code), log: mine([t + '1', t + '2', t + '5', t + '6']) }; } };
  };
  const s = await scene(watched, 'd'), size = kept.size, e = await s.end(), after = kept.size;
  ok(s.far.code === 200 && s.other.code === 200 && JSON.stringify(s.before) === JSON.stringify(['start shfmt d1']) && size === 1, 'while one is out for a file, a second for that file waits; the same path on another machine and another file are formatted beside it', { before: s.before, size });
  ok(JSON.stringify(e.codes) === JSON.stringify([200, 200, 200]) && JSON.stringify(e.log) === JSON.stringify(['start shfmt d1', 'end shfmt d1', 'start shfmt d2', 'end shfmt d2', 'start shfmt d6', 'end shfmt d6']) && after === 0,
    'then each in its turn, one at a time; the one whose editor closed while it waited (d5) started nothing, a later press is served, and nothing is kept', { e, after });
  watched.end();
  const R1 = await serve(MC.load(F, anchored(SRC, 'if (before) await before;', '', 'no wait'), 'no-wait')), one = at(R1, 'e1', 'hold'); await until(() => log().includes('start shfmt e1'));
  await at(R1, 'e2', ''); const side = mine(['e1', 'e2']); go('e1'); await one; R1.end();
  const R2 = await serve(MC.load(F, anchored(SRC, '      if (gone) return;\n      try {', '      try {', 'no look at who is there'), 'no-look')), s2 = await scene(R2, 'f'), e2 = await s2.end(); R2.end();
  ok(JSON.stringify(side) === JSON.stringify(['start shfmt e1', 'start shfmt e2', 'end shfmt e2']) && e2.log.includes('start shfmt f5'), 'RED (a copy that does not wait): two programs at once for one file; RED (a copy that does not ask who is still there): a program run for nobody', { side, log: e2.log });
});
hub.end();
console.log('⑤ a machine\'s tool install: the tar beside the loop');
{
  const HF = 'src/hosts.js', HSRC = fs.readFileSync(path.join(REPO, HF), 'utf8'), real = (c) => OWN_PATH.split(':').map((d) => path.join(d, c)).find((f) => fs.existsSync(f)) || c;
  const BIN = path.join(ROOT, 'bin-tools'), LAND = path.join(ROOT, 'landed'), TOOLS = path.join(ROOT, 'tools'); fs.mkdirSync(LAND); fs.mkdirSync(TOOLS);
  place(BIN, 'tar', `m=$(cat '${CTL}/tar'); id=\${m#* }; echo "start tar $id" >> '${LOG}'\ncase "$m" in hold*) ${HOLD('$id')} ;; short*) sleep 0.3 ;; no*) echo 'tar: made up' >&2; exit 2 ;; esac\necho "end tar $id" >> '${LOG}'\nexec '${real('tar')}' "$@"`);
  place(BIN, 'ssh', `echo 'start ssh' >> '${LOG}'\n'${real('tar')}' -x -C '${LAND}' && echo VS-INSTALLED`);
  const M = require(path.join(REPO, HF)), names = M.HostManager.agentTools().slice(0, 2), bytes = Buffer.alloc(3 << 20, 0xe9);   // no text: a byte that is no whole UTF-8 letter
  for (const n of names) fs.writeFileSync(path.join(TOOLS, n), bytes);
  const install = (HM, mode) => { fs.writeFileSync(path.join(CTL, 'tar'), mode); const H = Object.create(HM.prototype); Object.assign(H, { get: () => ({ id: 'h-1' }), sshArgs: () => ['h-1'], _ownerWriteRefusal: () => null, _cliConfigPlanB64: () => '' }); const p = H.installAgentTools('h-1', TOOLS).then((r) => ({ r }), (x) => ({ e: x.message })); return { p, held: log() }; };
  const sshes = () => log().filter((l) => l === 'start ssh').length;
  await onPath(BIN, async () => {
    const a = install(M.HostManager, 'hold g1'), began = await until(() => log().includes('start tar g1')), still = !log().includes('end tar g1'); go('g1');
    const ra = await a.p, whole = names.every((n) => fs.readFileSync(path.join(LAND, n)).equals(bytes));
    const M0 = MC.load(HF, anchored(HSRC, /await new Promise\(\(resolve, reject\) => execFile\('tar', [^\n]*\n[^\n]*\n/, "require('child_process').execFileSync('t' + 'ar', ['-c', '-C', toolDir, ...present], { timeout: 15000, maxBuffer: 8 * 1024 * 1024 });\n", 'the tar waited for'), 'tar-waits');
    const b = install(M0.HostManager, 'short g2'), rb = await b.p;
    ok(names.length === 2 && began && still && !a.held.some((l) => l.endsWith(' g1')) && !!ra.r && ra.r.installed.length === 2 && whole && b.held.includes('end tar g2') && !!rb.r,
      'the tools are packed while the hub goes on, and land byte for byte; RED (the release\'s wait, in a copy): the call gave the loop back only after tar had ended', { ra, rb, held: [a.held.slice(-2), b.held.slice(-2)] });
    const n = sshes(), rc = await install(M.HostManager, 'no g3').p;
    const M1 = MC.load(HF, anchored(HSRC, "encoding: 'buffer', timeout: 15000,", "encoding: 'buffer', timeout: 300,", 'a short bound'), 'tar-bound'), rd = await install(M1.HostManager, 'hold g4').p;
    const M2 = MC.load(HF, anchored(HSRC, 'timeout: 15000, maxBuffer: 8 * 1024 * 1024 },\n      (e, out)', 'timeout: 15000, maxBuffer: 4096 },\n      (e, out)', 'a small bound'), 'tar-small'), re = await install(M2.HostManager, 'go g5').p;
    ok(/^Command failed: tar -c -C /.test(rc.e) && /tar: made up/.test(rc.e) && rd.e === 'the agent tools could not be packed: tar gave no answer in 15 s' && /maxBuffer/.test(re.e) && sshes() === n,
      'a tar that fails, one with no answer in time, one past the size: each fails the install in words of its own, and nothing is sent', { rc, rd, re });
  });
}
console.log('⑥ the page: what the person sees meanwhile');
{
  const CE = fs.readFileSync(path.join(REPO, 'src/lib/code-editor.js'), 'utf8');
  const cut = (src, head) => { const i = src.indexOf('\n  ' + head), j = src.indexOf('\n  }\n', i); if (i < 0 || j < 0) throw new Error('not in the editor: ' + head); return src.slice(i + 1, j + 4); };
  const docOf = (s) => ({ s, toString: () => s, eq: (o) => o.s === s });
  const t = (s, o = {}) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
  const editor = (src = CE) => {
    const timers = [], asks = [];
    const fetch = (url, o) => new Promise((resolve, reject) => { asks.push({ body: JSON.parse(o.body), signal: o.signal, answer: (b) => resolve({ json: async () => b }) }); o.signal?.addEventListener('abort', () => reject(new Error('aborted'))); });
    const methods = new Function('detectLang', 'PRETTIER_PARSERS', 'EXT_TO_PARSER', 'SERVER_FORMATTERS', 'EXT_TO_SERVER_FMT', 'EditorSelection', 't', 'fetch', 'setTimeout', 'clearTimeout', `return ({\n${cut(src, 'async format() {')},\n${cut(src, '_formatStatus(text, color, clearAfter) {')}\n});`)(
      () => 'python', {}, {}, { python: 'python' }, {}, { cursor: (n) => n }, t, fetch, (fn, ms) => timers.push({ fn, ms }), (n) => { if (timers[n - 1]) timers[n - 1].off = true; });
    const E = Object.assign(methods, { winInfo: { _listenerCtl: new AbortController() }, filePath: '/w/a.py', _host: 'h-9', langSelect: { value: 'auto' }, saveIndicator: { textContent: '', style: {} }, modified: false, laid: [] });
    E.editorView = { state: { doc: docOf('a=1\n'), selection: { main: { head: 2 } } }, dispatch: (x) => { E.laid.push(x.changes); E.modified = true; } };
    return { E, asks, timers, words: () => E.saveIndicator.textContent, ring: (ms) => timers.filter((x) => x.ms === ms && !x.off).forEach((x) => x.fn()) };
  };
  const a = editor(), pa = a.E.format(); await a.E.format(); const during = a.words(), n = a.asks.length; a.asks[0].answer({ formatted: 'a = 1\n' }); await pa;
  const done = a.words(); a.ring(2000); const later = a.words(); a.E.format(); const again = a.asks.length;
  ok(n === 1 && during === 'Formatting…' && a.E.laid.length === 1 && a.E.laid[0].insert === 'a = 1\n' && done === '✓ Formatted' && later === '● Unsaved' && again === 2 && JSON.stringify(a.asks[0].body) === JSON.stringify({ code: 'a=1\n', language: 'python', filePath: '/w/a.py', host: 'h-9' }),
    'pressed again while one is out: one ask, the words still say it; the answer laid once, the unsaved mark back after the words; the next press asks anew', { n, during, laid: a.E.laid, done, later, again });
  const typed = async (src) => { const b = editor(src), p = b.E.format(); b.E.editorView.state.doc = docOf('a=1\nand what was typed\n'); b.asks[0].answer({ formatted: 'a = 1\n' }); await p; return { laid: b.E.laid, words: b.words() }; };
  const b1 = await typed(), b0 = await typed(anchored(CE, /\n {6}if \(!this\.editorView\.state\.doc\.eq\(doc\)\) \{[^\n]*\}/, '', 'the text not looked at'));
  ok(!b1.laid.length && b1.words === 'The text changed while it was being formatted, so it stays as it is — press Format again' && b0.laid.length === 1 && b0.laid[0].to === 4,
    'typed meanwhile: the text stays as it is now, and the words say to press again; RED (the release\'s road, in a copy): the answer of the old text laid over the first of what stands there', { b1, b0 });
  const c = editor(), pc = c.E.format(); c.E.winInfo._listenerCtl.abort(); await pc; const c2 = editor(), pc2 = c2.E.format(); c2.asks[0].answer({ formatted: 'a = 1\n' }); c2.E.winInfo._listenerCtl.abort(); await pc2;
  const d = editor(), pd = d.E.format(); d.ring(45000); await pd; const dw = d.words(); d.E.format();
  ok(c.asks[0].signal.aborted && !c.E.laid.length && c.words() === 'Formatting…' && !c2.E.laid.length && dw === 'Format error: no answer in 45 s' && d.asks.length === 2 && !d.E.laid.length,
    'the window closed meanwhile: the ask is let go and nothing is laid, also when the answer was already on its way; no answer in 45 s: said, and the next press asks', { c: c.words(), laid: [c.E.laid, c2.E.laid], dw, asks: d.asks.length });
}
report();
