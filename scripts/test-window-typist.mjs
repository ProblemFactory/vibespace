#!/usr/bin/env node
// test-window-typist — B-7baf (主开发 r16071 / r16076): A CHARACTER THE KEYBOARD MAP LACKS, TYPED AS A KEY, IS NOT LOST. FAST,
// in-process + small children: a stand-in xdotool, a stand-in helper (sh), and the REAL src/window-typist-helper.py over a
// stand-in keyboard map (scripts/fixtures/window-typist-fake-x.py). No display, no real vault: made-up values.
//   ① THE ORDER (src/window-targets.js typeOut): the characters are bound BEFORE the typing program starts; a text past the
//      empty keys goes in batches cut at whole characters; the pointer, the focus and ctrl+a go with the first alone; an ASCII
//      text starts no helper; the keys are given back at the end, after an error and after a cancel's release pass, never before it
//   ② THE ANSWERS: a map changed meanwhile, or a helper that died, is refused by name as partial; a machine that cannot bind
//      first types by xdotool's own way and SAYS so
//   ③ A VAULT VALUE: it goes to the helper and to xdotool on their STDIN; no argument, no environment and no answer holds it
//   ④ ONE HELPER A DISPLAY (src/window-typist.js): the next text uses it again, one text at a time; a killed one is swept after
//   ⑤ THE HELPER ITSELF: only empty keys, at most the pool's number, moved only after the gap; every key given back at the end
//      of the hold, at the hub's death, at a SIGTERM, at a silent hub, by the next helper after a SIGKILL; a capital lands as one
//   ⑥ BOTH TOGETHER: at each start of the typing program the map holds every character of its part
// Each law has a RED: a copy of the product with that one line cut.
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { endChild } from './lib/ends-by-identity.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { ok, report } = checker();
const DIR = scratchDir('window-typist');
const MUT = mutantCopies('window-typist', REPO);
const SRC = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const WT = require('../src/window-targets.js');
const TY = require('../src/window-typist.js');
const WT_SRC = SRC('src/window-targets.js'), PY_SRC = SRC('src/window-typist-helper.py');

/** wait for a judged fact (the ceiling names a miss, never stands in for the fact) */
const until = async (pred, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (pred()) return true; await new Promise((r) => setTimeout(r, 10)); } return !!pred(); };
const text = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const lines = (f) => text(f).split('\n').filter(Boolean);
const CJK = (n, from = 0x4e00) => Array.from({ length: n }, (_, i) => String.fromCodePoint(from + i)).join('');

// ── the stand-in display: the stock map of a fresh one, in a file ─────────────────────────────────────────────────────
const STOCK = {};
for (const l of text(path.join(REPO, 'scripts/fixtures/evdev-us-pke.txt')).split('\n')) {
  const m = /^keycode\s+(\d+) =(.*)$/.exec(l); if (!m) continue;
  const row = m[2].trim().split(/\s+/).filter(Boolean).slice(0, 2);
  STOCK[m[1]] = row.map((w, i) => (w === 'NoSymbol' ? 0 : w.length === 1 ? w.charCodeAt(0) : 0xf000 + Number(m[1]) * 2 + i));
}
const EMPTY = Object.keys(STOCK).filter((k) => !STOCK[k].some(Boolean)).map(Number);
const readX = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const writeX = (f, s) => { fs.writeFileSync(f + '.suite', JSON.stringify(s)); fs.renameSync(f + '.suite', f); };
const newX = (f, over = {}) => { writeX(f, { map: { ...STOCK, ...over }, prop: null, log: [] }); return f; };
const symOf = (ch) => { const c = ch.codePointAt(0); return c < 0x100 ? c : 0x1000000 + c; };
/** the keys that differ from the map the display started with: «178=1004e2d,1004e2d …» */
const changed = (f, base = STOCK) => { const m = readX(f).map; return Object.keys(m).filter((k) => JSON.stringify(m[k]) !== JSON.stringify(base[k])).map((k) => `${k}=${m[k].map((n) => n.toString(16)).join()}`).join(' '); };
const PYLIB = path.join(DIR, 'pylib');
fs.mkdirSync(path.join(PYLIB, 'ctypes'), { recursive: true });
fs.copyFileSync(path.join(REPO, 'scripts/fixtures/window-typist-fake-x.py'), path.join(PYLIB, 'ctypes', '__init__.py'));
fs.writeFileSync(path.join(PYLIB, 'ctypes', 'util.py'), 'def find_library(_name):\n    return None\n');
const envOf = (display) => ({ PATH: process.env.PATH || '/usr/bin:/bin', DISPLAY: display, PYTHONPATH: PYLIB, PYTHONDONTWRITEBYTECODE: '1' });

// ── the stand-ins of one scene, in its own folder: a typing program, and a helper that answers what the scene laid down ──
function scene(name, { answers = [], ended = { ok: true, moved: false }, X = {} } = {}) {
  const D = path.join(DIR, name); fs.mkdirSync(D);
  const at = (f) => path.join(D, f);
  fs.writeFileSync(at('answers'), answers.map((a) => (typeof a === 'string' ? a : JSON.stringify(a)) + '\n').join(''));
  fs.writeFileSync(at('ended'), JSON.stringify(ended) + '\n');
  fs.writeFileSync(at('xdotool'), `#!/bin/sh
D="${D}"
case " $* " in *" keyup "*) echo keyup >> "$D/order"; exit 0 ;; esac
for last; do :; done
case " $* " in *" --file - "*) last=$(cat; echo .); last=\${last%.} ;; esac
echo type >> "$D/order"
printf '%s\\n' "$@" >> "$D/x-argv"; echo == >> "$D/x-argv"; env >> "$D/x-env"
printf '%s\\036' "$last" >> "$D/parts"
cp "$DISPLAY" "$D/map.$(grep -c '^type$' "$D/order")" 2> /dev/null
[ -f "$D/hold" ] && { echo held >> "$D/order"; exec sleep 30; }
[ -f "$D/fail" ] && { echo "a typing error" >&2; exit 1; }
exit 0
`, { mode: 0o755 });
  fs.writeFileSync(at('helper'), `#!/bin/sh
D="${D}"
case "$1" in *window-typist-helper.py) ;; *) cat > /dev/null; echo release >> "$D/order"; echo '{"ok":true,"keycodes":0,"buttons":[]}'; exit 0 ;; esac
echo born >> "$D/order"; printf '%s\\n' "$@" >> "$D/h-argv"; env >> "$D/h-env"
echo '{"hello":true}'
while IFS= read -r q; do
  printf '%s\\n' "$q" >> "$D/h-in"
  case "$q" in
    *'"sweep"'*) echo sweep >> "$D/order"; break ;;
    *'"end"'*) echo end >> "$D/order"; cat "$D/ended"; continue ;;
    *'"next"'*) echo next >> "$D/order" ;;
    *) echo text >> "$D/order" ;;
  esac
  n=$(cat "$D/n" 2> /dev/null || echo 0); n=$((n + 1)); echo "$n" > "$D/n"
  a=$(sed -n "\${n}p" "$D/answers")
  [ "$a" = die ] && exit 9
  printf '%s\\n' "$a"
done
echo '{"bye":true}'
`, { mode: 0o755 });
  const xenv = envOf(newX(at('X.json'), X));
  return {
    D, at, xenv, bins: { xdotool: at('xdotool'), locale: null }, python: at('helper'),
    order: () => lines(at('order')).join(' '), parts: () => text(at('parts')).split('\x1e').slice(0, -1),
    runs: () => text(at('x-argv')).split('==\n').slice(0, -1).map((r) => r.split('\n').slice(0, -1)),
    maps: () => fs.readdirSync(D).filter((f) => /^map\.\d+$/.test(f)).sort((a, b) => a.slice(4) - b.slice(4)).map((f) => readX(at(f)).map),
    ask: () => ({ bins: { xdotool: at('xdotool'), locale: null }, xenv, python: at('helper') }),
  };
}
const up = (n) => ({ ok: true, upto: n });

console.log('① THE ORDER — bound before the typing program starts, given back after it');
const T1 = 'ab中文é z';
{
  const s = scene('order', { answers: [up(7)] });
  const r = await WT.injectType({ ...s.ask(), text: T1, replace: true, focus: { x: 10, y: 20 } });
  ok(r.ok && r.did.keys === 'bound-first' && !r.note && s.order() === 'born text type end' && s.parts().join() === T1,
    'the characters are bound, then ONE typing of the whole text, then the keys are given back', { r, order: s.order(), parts: s.parts() });
  const a = scene('ascii');
  const ra = await WT.injectType({ ...a.ask(), text: 'plain ~text' });
  ok(ra.ok && ra.did.keys === undefined && !ra.note && a.order() === 'type' && a.parts().join() === 'plain ~text', 'a plain ASCII text is one typing as before: no helper is started', { ra, order: a.order() });

  // a text past the empty keys: the cut is at whole characters (a character outside the BMP is two units of a JS string)
  const T2 = '𠮷野家é𠮷';
  const b = scene('batches', { answers: [up(2), up(3), up(5)] });
  const rb = await WT.injectType({ ...b.ask(), text: T2, replace: true, focus: { x: 10, y: 20 }, window: '0x2a' });
  const lead = b.runs().map((x) => [x.includes('mousemove'), x.includes('ctrl+a'), x.slice(0, x.indexOf('type')).length].join());
  ok(rb.ok && b.order() === 'born text type next type next type end' && b.parts().join('|') === '𠮷野|家|é𠮷' && rb.did.chars === T2.length,
    'more characters than empty keys: batches, cut at whole characters, none twice and none missing', { order: b.order(), parts: b.parts() });
  ok(lead.length === 3 && lead[0].startsWith('true,true,') && lead[1] === 'false,false,0' && lead[2] === 'false,false,0',
    'the pointer, the focus and ctrl+a go with the FIRST batch alone (a second ctrl+a would wipe what was typed)', lead);

  // RED: the binding cut — the release's road: the typing program alone, the helper never asked
  const CUT = anchored(WT_SRC, '  const job = await typist.open({ text: s, xenv, python, secret });\n', "  const job = { ok: false, why: 'cut' };\n", 'test-window-typist ① the binding cut');
  const c = scene('red-order', { answers: [up(7)] });
  await MUT.load('src/window-targets.js', CUT, 'no-bind').injectType({ ...c.ask(), text: T1 });
  ok(c.order() === 'type' && c.order() !== s.order(), 'RED CONTROL: with the binding cut the typing program starts with nothing bound', c.order());
}
{
  // an error, and a cancel: the keys are given back on both, after a cancel only once the release pass is over
  const e = scene('error', { answers: [up(7)] }); fs.writeFileSync(e.at('fail'), '');
  const re = await WT.injectType({ ...e.ask(), text: T1 });
  ok(!re.ok && re.code === 'inject_failed' && re.partial === true && e.order() === 'born text type end', 'a typing that failed: refused as partial, the keys given back', { re, order: e.order() });

  const stopped = async (WTX, s, verb) => {
    fs.writeFileSync(s.at('hold'), '');
    const ac = new AbortController();
    const run = WTX[verb]({ ...s.ask(), text: T1, signal: ac.signal });
    const started = await until(() => / held$/.test(s.order()));
    ac.abort('the lease went');
    return { started, r: await run };
  };
  const k = scene('cancel', { answers: [up(7)] }), kv = scene('cancel-value', { answers: [up(7)] });
  const rk = await stopped(WT, k, 'injectType'), rv = await stopped(WT, kv, 'injectTypeStdin');
  ok(rk.started && rk.r.cancelled === true && rk.r.partial === true && k.order() === 'born text type held release end',
    'a cancel in the middle: what it held is released FIRST (a held key is found by its character), then the keys are given back', { r: rk.r, order: k.order() });
  ok(rv.started && rv.r.cancelled === true && rv.r.partial === true && kv.order() === 'born text type held release end', 'the same for a vault value', { r: rv.r, order: kv.order() });
  const EARLY = anchored(WT_SRC, "    await afterKill(r, { what: 'typing a value',", "    await t.end();\n    await afterKill(r, { what: 'typing a value',", 'test-window-typist ① given back before the release');
  const kr = scene('red-cancel', { answers: [up(7)] });
  await stopped(MUT.load('src/window-targets.js', EARLY, 'early-end'), kr, 'injectTypeStdin');
  ok(kr.order() === 'born text type held end release', 'RED CONTROL: keys given back before the release pass — the held key can no longer be found by its character', kr.order());

  // a cancel BETWEEN two batches: nothing runs that could be killed, and nothing more is typed
  const m = scene('cancel-between', { answers: [up(3), up(7)] });
  const ac = new AbortController();
  const src = anchored(WT_SRC, '    out.at = b.upto;\n', '    out.at = b.upto; globalThis.__betweenBatches();\n', 'test-window-typist ① a cancel between two batches');
  globalThis.__betweenBatches = () => ac.abort('the lease went');
  const rm = await MUT.load('src/window-targets.js', src, 'between').injectType({ ...m.ask(), text: T1, signal: ac.signal });
  delete globalThis.__betweenBatches;
  ok(!rm.ok && rm.cancelled === true && m.parts().join('|') === 'ab中' && / end$/.test(m.order()) && (m.order().match(/type/g) || []).length === 1,
    'a cancel between two batches: the rest is not typed, the answer says cancelled, the keys are given back', { rm, order: m.order(), parts: m.parts() });
}

console.log('② THE ANSWERS — a changed map, a dead helper, a machine that cannot bind first');
{
  const mv = scene('moved', { answers: [up(7)], ended: { ok: false, moved: true } });
  const r = await WT.injectType({ ...mv.ask(), text: T1 });
  ok(!r.ok && r.code === 'inject_failed' && r.partial === true && /keyboard map was changed while the text was typed/.test(r.why), 'the map was changed while it was typed: refused by name as partial, never «ok»', r);
  const mb = scene('moved-between', { answers: [up(3), { ok: false, moved: true }] });
  const rb = await WT.injectType({ ...mb.ask(), text: T1 });
  ok(!rb.ok && rb.partial === true && mb.parts().join('|') === 'ab中', 'the same between two batches: the rest is not typed onto a map that is not ours', { rb, parts: mb.parts() });
  const DEAF = anchored(WT_SRC, '  out.broke = !(await job.end()).ok;\n', '  await job.end();\n', 'test-window-typist ② the helper\'s word at the end not read');
  const md = scene('red-moved', { answers: [up(7)], ended: { ok: false, moved: true } });
  const rd = await MUT.load('src/window-targets.js', DEAF, 'deaf').injectType({ ...md.ask(), text: T1 });
  ok(rd.ok === true, 'RED CONTROL: a copy that does not read the helper\'s last word answers ok over a changed map', rd);

  const dead = scene('dead', { answers: [up(3), 'die'] });
  const rx = await WT.injectType({ ...dead.ask(), text: T1 });
  ok(!rx.ok && rx.partial === true && dead.parts().join('|') === 'ab中', 'a helper that dies between two batches: refused as partial, the rest not typed', { rx, parts: dead.parts() });
  ok(await until(() => / born sweep$/.test(dead.order())), 'and a second helper is started to give back what the dead one left', dead.order());

  const no = scene('no-python');
  const rn = await WT.injectType({ ...no.ask(), python: no.at('there-is-none'), text: T1 });
  ok(rn.ok && rn.did.keys === 'one-by-one' && /one key at a time/.test(rn.note || '') && /ENOENT/.test(rn.note) && no.order() === 'type' && no.parts().join() === T1,
    'a machine with no python3 keeps xdotool\'s own way, and the answer SAYS so (did.keys and the note)', { rn, order: no.order() });
  const full = scene('no-key', { answers: [{ ok: false, why: 'this display\'s keyboard map has no empty key to borrow' }] });
  const rf = await WT.injectType({ ...full.ask(), text: T1 });
  ok(rf.ok && rf.did.keys === 'one-by-one' && /no empty key to borrow/.test(rf.note) && full.order() === 'born text type', 'a display with no empty key: the same, with that reason', { rf, order: full.order() });
}

console.log('③ A VAULT VALUE — on the stdin of both programs, nowhere else');
{
  const VALUE = 'Qé7中' + 'wübß'.repeat(3), n = [...VALUE].length;
  const v = scene('value', { answers: [up(6), up(n)] });
  const r = await WT.injectTypeStdin({ ...v.ask(), text: VALUE });
  const asked = lines(v.at('h-in')).map((l) => JSON.parse(l));
  ok(r.ok && v.parts().join('') === VALUE && v.parts().length === 2 && asked[0].text === VALUE && asked[0].secret === true, 'the value goes to the helper and to the typing program on their stdin, marked secret', { r, asked: asked.map((q) => Object.keys(q)) });
  const bits = [VALUE, ...v.parts(), 'é7中', 'übß'];
  const told = { 'the helper\'s arguments': text(v.at('h-argv')), 'its environment': text(v.at('h-env')), 'the typing program\'s arguments': text(v.at('x-argv')), 'its environment too': text(v.at('x-env')), 'the answer': JSON.stringify(r) };
  const held = Object.entries(told).filter(([, t]) => !t || bits.some((b) => t.includes(b))).map(([k]) => k);
  ok(held.length === 0, `no argument, no environment and no answer holds any part of it (${Object.keys(told).length} places read, none empty)`, held);
  const w = scene('value-moved', { answers: [up(n)], ended: { ok: false, moved: true } });
  const rw = await WT.injectTypeStdin({ ...w.ask(), text: VALUE });
  ok(!rw.ok && rw.partial === true && rw.why === 'the typing was stopped part-way — whatever it had pressed was released', 'a map changed under a value: the one fixed sentence (it never says that the value holds such a character)', rw);
  const p = scene('text-asked', { answers: [up(7)] });
  await WT.injectType({ ...p.ask(), text: T1 });
  ok(JSON.parse(lines(p.at('h-in'))[0]).secret === false, 'an agent\'s own text is not marked secret (its keys stand the longer hold)');
}

console.log('④ ONE HELPER A DISPLAY — used again, one text at a time, swept after when it is killed');
{
  const s = scene('two', { answers: [up(1), up(1), up(1)] });
  const o = { xenv: s.xenv, python: s.python };
  const a = await TY.open({ ...o, text: '中' });
  let second = null; const wait = TY.open({ ...o, text: '文' }).then((j) => { second = j; return j; });
  await new Promise((r) => setTimeout(r, 60));
  const early = second !== null;
  const ends = [await a.end(), await a.end()];
  const b = await wait; await b.end();
  ok(a.ok && b.ok && !early && s.order() === 'born text end text end', 'two texts on one display: ONE helper, and the second is bound only when the first is over', { early, order: s.order() });
  ok(ends[0].ok && ends[0] === ends[1], 'the end is asked once, however often it is called', ends);

  const d = scene('swept', { answers: ['die', up(1)] });
  const j = await TY.open({ xenv: d.xenv, python: d.python, text: '中' });
  const j2 = await TY.open({ xenv: d.xenv, python: d.python, text: '中' }); if (j2.ok) await j2.end();
  ok(!j.ok && j2.ok && d.order() === 'born text born sweep born text end', 'a helper that died: the next text waits for the sweep, then has a helper of its own', { j, order: d.order() });

  const P = await import('../src/lib/xpra-proto.js');
  const same = [...TY.SPARE_KEYCODES].sort((x, y) => x - y).join() === [...P.IME_KEYCODES].sort((x, y) => x - y).join();
  ok(same && TY.GAP_MS === P.IME_GAP_MS && TY.SPARE_KEYCODES.every((k) => EMPTY.includes(k)), `the keys that may be borrowed are the viewer's own ${P.IME_KEYCODES.length}, each empty on the stock map, with the viewer's own gap (${P.IME_GAP_MS} ms)`, { ours: TY.SPARE_KEYCODES, theirs: P.IME_KEYCODES, gap: [TY.GAP_MS, P.IME_GAP_MS] });
  ok(TY.HOLD_SECRET_MS < TY.HOLD_MS && TY.GUARD_MS > WT.typeTimeoutMs(1500), 'a value\'s keys stand the shorter hold, and a silent hub is given up only after the longest typing', { hold: TY.HOLD_MS, secret: TY.HOLD_SECRET_MS, guard: TY.GUARD_MS, longest: WT.typeTimeoutMs(1500) });
}

console.log('⑤ THE HELPER ITSELF — the real program over a stand-in keyboard map');
const OPT = { pool: [...TY.SPARE_KEYCODES], gap: 80, hold: 160, holdSecret: 60, guard: 8000 };
const LONG = { ...OPT, hold: 20000, holdSecret: 20000 };   // a scene that asks again after a text: the hold never ends in between; SIGTERM ends it
const POOL = OPT.pool;
/** one real helper: ask(q) → its next answer; `ended` settles at its exit; `closed()` = the hub is gone */
function drive(display, { opt = OPT, file = path.join(REPO, 'src/window-typist-helper.py') } = {}) {
  const c = spawn('python3', [file, JSON.stringify(opt)], { env: envOf(display), stdio: ['pipe', 'pipe', 'inherit'] });
  const got = [], want = []; let buf = '', over = false;
  const give = () => { while (want.length && (got.length || over)) want.shift()(got.length ? got.shift() : { gone: true }); };
  c.stdin.on('error', () => { /* it ended first */ });
  c.stdout.on('data', (d) => { buf += d; for (let i = buf.indexOf('\n'); i >= 0; i = buf.indexOf('\n')) { got.push(JSON.parse(buf.slice(0, i))); buf = buf.slice(i + 1); } give(); });
  const ended = new Promise((r) => { c.on('error', (e) => { over = true; give(); r({ error: String(e && e.code) }); }); c.on('close', (code, sig) => { over = true; give(); r({ code, sig }); }); });
  const next = () => new Promise((r) => { want.push(r); give(); });
  return { c, ended, next, ask: (q) => { c.stdin.write(JSON.stringify(q) + '\n'); return next(); }, closed: () => c.stdin.end(), end: (sig) => endChild(c, sig) };
}
let seq = 0;
const freshX = (over) => newX(path.join(DIR, `x${++seq}.json`), over);
const mutPy = (src, tag) => { const f = path.join(MUT.dir, `helper-${tag}.py`); fs.writeFileSync(f, src); return f; };
const now = () => Number(process.hrtime.bigint()) / 1e9;   // the clock of python's time.monotonic
{
  const X = freshX(), h = drive(X);
  const hello = await h.next(), a = await h.ask({ text: 'a中Éz' }), stood = changed(X), noted = readX(X).prop;
  const t0 = now(), e = await h.ask({ end: true }), bye = await h.next(), out = await h.ended;
  const given = readX(X).log.filter(([, , k]) => k === 0).map(([t]) => t - t0);
  ok(hello.hello === true && a.ok && a.upto === 4 && stood === `${POOL[0]}=c9,c9 ${POOL[1]}=1004e2d,1004e2d`, 'the missing characters stand on empty keys, in code order, a CAPITAL on both levels', { hello, a, stood });
  ok(noted.join() === [POOL[0], 0xc9, POOL[1], 0x1004e2d].join(), 'what is borrowed is written on the root window', noted);
  ok(e.ok && !e.moved && given.length === 2 && given.every((t) => t >= OPT.hold / 1000) && bye.bye === true && out.code === 0 && changed(X) === '' && readX(X).prop === null, 'after the text they stand the hold, then every key is given back and the helper ends', { e, given, bye, out, left: changed(X) });
  const X2 = freshX(), l = drive(X2, { file: mutPy(anchored(PY_SRC, 'dpy, kc, 2 if k else 1, (L * 2)(k, k), 1)', 'dpy, kc, 1, (L * 2)(k, k), 1)', 'test-window-typist ⑤ one level'), 'one-level') });
  await l.next(); await l.ask({ text: 'É' }); const low = changed(X2); l.closed(); await l.ended;
  ok(low === `${POOL[0]}=e9,c9`, 'RED CONTROL: bound on one level alone, É lies as é on the first level (the X protocol\'s rule)', low);
}
{
  // more characters than keys: batches of the pool's size, a key moved only after the gap, never one that was not empty
  const X = freshX(), h = drive(X), T = 'x' + CJK(30) + 'y'; await h.next();
  const a1 = await h.ask({ text: T }), n1 = changed(X).split(' ').length, t1 = now(), a2 = await h.ask({ next: true }), n2 = changed(X).split(' ').length;
  const moved = readX(X).log.filter(([t]) => t > t1), a3 = await h.ask({ next: true }), n3 = changed(X).split(' ').length;
  const e = await h.ask({ end: true }); await h.ended;
  const p = POOL.length;
  ok(a1.upto === 1 + p && a2.upto === 1 + 2 * p && a3.upto === T.length && [n1, n2, n3].every((n) => n === p) && e.ok, `30 different characters go in three batches; never more than ${p} keys at a time`, { a1, a2, a3, n: [n1, n2, n3] });
  ok(moved.length === p && moved.every(([t]) => t - t1 >= OPT.gap / 1000), 'a key moves to another character only after the gap since its last use', moved.map(([t, kc]) => [kc, Math.round((t - t1) * 1000)]));
  const touched = [...new Set(readX(X).log.map(([, kc]) => kc))];
  ok(touched.length === p && touched.every((k) => EMPTY.includes(k)) && changed(X) === '', 'no key that held something was touched, and the map is what it was', touched);

  const X2 = freshX(), few = Object.fromEntries(EMPTY.slice(3).map((k) => [k, [0xf9ff]])), s = readX(X2); Object.assign(s.map, few); writeX(X2, s);
  const f = drive(X2); await f.next();
  const b1 = await f.ask({ text: CJK(5) }), b2 = await f.ask({ next: true }); await f.ask({ end: true }); await f.ended;
  ok(b1.upto === 3 && b2.upto === 5 && changed(X2, { ...STOCK, ...few }) === '', 'a display with three empty keys: batches of three, on those three', { b1, b2 });
  const X3 = freshX(Object.fromEntries(EMPTY.map((k) => [k, [0xf9ff]]))), z = drive(X3); await z.next();
  const none = await z.ask({ text: 'ab中' }); z.closed(); await z.ended;
  ok(none.ok === false && /no empty key/.test(none.why) && readX(X3).log.length === 0, 'a display with none: said, and no key is touched', none);

  // the same keys again for the next text: the count does not grow
  const X4 = freshX(), g = drive(X4, { opt: LONG }); await g.next();
  const counts = [];
  for (let i = 0; i < 4; i++) { await g.ask({ text: CJK(4, 0x5000 + 16 * i) }); counts.push(changed(X4).split(' ').length); await g.ask({ end: true }); }
  g.end('SIGTERM'); await g.ended;
  ok(counts.every((n) => n <= p) && changed(X4) === '', `four texts in a row: at most ${p} keys (${counts.join(', ')}), all given back`, counts);
}
{
  // a vault value: the short hold, no order told, and never kept for the next text
  const X = freshX(), h = drive(X, { opt: LONG }); await h.next();
  await h.ask({ text: 'ü中é', secret: true }); const set = changed(X);
  await h.ask({ end: true }); await h.ask({ text: '文' }); const next = changed(X);
  h.end('SIGTERM'); await h.ended;
  ok(set === `${POOL[0]}=e9,e9 ${POOL[1]}=fc,fc ${POOL[2]}=1004e2d,1004e2d`, 'a value\'s characters stand in code order, never in the value\'s', set);
  ok(/^\d+=1006587,1006587$/.test(next), 'the next text\'s map holds nothing of the value any more', next);
  const kept = anchored(PY_SRC, '    wipe = secret or dirty  #', '    wipe = False  #', 'test-window-typist ⑤ a value kept');
  const X2 = freshX(), k = drive(X2, { opt: LONG, file: mutPy(kept, 'kept') }); await k.next();
  await k.ask({ text: 'ü中é', secret: true }); await k.ask({ end: true }); await k.ask({ text: '文' }); const left = changed(X2); k.end('SIGTERM'); await k.ended;
  ok(left.includes('1004e2d'), 'RED CONTROL: without that rule the value\'s characters are still on the map under the next text', left);
}
{
  // every other end: the hub gone, a SIGTERM, a hub that says nothing, a SIGKILL
  const ends = {};
  for (const [name, opt, stop] of [['the hub gone', OPT, (h) => h.closed()], ['SIGTERM', OPT, (h) => h.end('SIGTERM')], ['a silent hub', { ...OPT, guard: 700 }, () => { }]]) {
    const X = freshX(), h = drive(X, { opt }); await h.next(); await h.ask({ text: '中é', secret: true }); const stood = changed(X) !== '';
    stop(h); const out = await h.ended; ends[name] = { stood, out, left: changed(X), prop: readX(X).prop };
  }
  ok(Object.values(ends).every((e) => e.stood && e.out.code === 0 && e.left === '' && e.prop === null), 'the hub gone, a SIGTERM, a hub that says nothing: each time every key is given back', ends);

  const killed = async (file) => {
    const X = freshX(), h = drive(X, file ? { file } : {}); await h.next(); await h.ask({ text: '中é', secret: true });
    h.end('SIGKILL'); await h.ended; const stood = changed(X);
    const s = drive(X); await s.next(); const bye = await s.ask({ sweep: true }); await s.ended;
    return { stood, bye, left: changed(X) };
  };
  const k = await killed();
  ok(k.stood !== '' && k.bye.bye === true && k.left === '', 'a helper killed outright leaves its keys bound; the next one reads the root window and gives them back', k);
  const UNMARKED = anchored(PY_SRC, '        mark()  # before the first change:', '        pass  # before the first change:', 'test-window-typist ⑤ nothing written on the root window');
  const u = await killed(mutPy(UNMARKED, 'unmarked'));
  ok(u.left === u.stood && u.left !== '', 'RED CONTROL: with nothing written on the root window they stay bound', u);
}
{
  // both typing at once: a viewer's keyboard table takes our keys away, or moves a key a character of the text was found on
  const X = freshX(), h = drive(X); await h.next(); await h.ask({ text: '中é' });
  const s = readX(X); s.map = { ...STOCK, [POOL[0]]: [0x1009999, 0x1009999] }; writeX(X, s);
  const e = await h.ask({ end: true }); await h.ended;
  ok(e.ok === false && e.moved === true && changed(X) === `${POOL[0]}=1009999,1009999`, 'a viewer\'s table replaced the map: «moved», and the viewer\'s own key is never blanked', { e, left: changed(X) });
  const X2 = freshX({ 8: [0x1004e2d, 0x1004e2d] }), g = drive(X2); await g.next();
  const a = await g.ask({ text: '中' }), touched = readX(X2).log.length;
  const s2 = readX(X2); s2.map['8'] = [0x1006587, 0x1006587]; writeX(X2, s2);
  const e2 = await g.ask({ end: true }); g.closed(); await g.ended;
  ok(a.ok && a.upto === 1 && touched === 0 && e2.moved === true, 'a character found on a key a viewer had bound: no second key is taken, and «moved» when the viewer moves it', { a, touched, e2 });
}

console.log('⑥ BOTH TOGETHER — at each start of the typing program the map holds its characters');
{
  const T = 'ab' + CJK(20) + 'É “z”';
  const missing = (s) => s.parts().map((part, i) => [...part].filter((ch) => ch.codePointAt(0) > 0x9f && !Object.values(s.maps()[i]).some((row) => row[0] === symOf(ch))).length);
  const s = scene('together');
  const r = await WT.injectTypeStdin({ ...s.ask(), python: 'python3', text: T });   // the vault road: its hold is the shorter one
  ok(r.ok && s.parts().join('') === T && s.parts().length === 2 && missing(s).join() === '0,0', 'a typing with the real helper: two runs, and no character of either missing on the map at its start', { r, parts: s.parts().length, missing: missing(s) });
  ok(await until(() => changed(s.at('X.json')) === '' && readX(s.at('X.json')).prop === null), 'and the display\'s map is what it was once the hold is over', changed(s.at('X.json')));
  const c = scene('red-together');
  const CUT = anchored(WT_SRC, '  const job = await typist.open({ text: s, xenv, python, secret });\n', "  const job = { ok: false, why: 'cut again' };\n", 'test-window-typist ⑥ the binding cut');
  const rc = await MUT.load('src/window-targets.js', CUT, 'no-bind-again').injectTypeStdin({ ...c.ask(), python: 'python3', text: T });
  ok(rc.ok && missing(c).join() === '23', 'RED CONTROL: with the binding cut the program starts with every one of them missing (it binds and blanks one at a time)', missing(c));
}

for (const r of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 5, label: 'test-window-typist: ' })) ok(r.pass, r.name, r.detail);
report();
