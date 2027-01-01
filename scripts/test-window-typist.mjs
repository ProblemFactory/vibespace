#!/usr/bin/env node
// test-window-typist — B-7baf (主开发 r16071 / r16076): A CHARACTER THE KEYBOARD MAP LACKS, TYPED AS A KEY, IS NOT LOST. FAST,
// in-process + small children: a stand-in xdotool, a stand-in helper (sh), and the REAL src/window-typist-helper.py over a
// stand-in keyboard map (scripts/fixtures/window-typist-fake-x.py). No display, no real vault: made-up values.
//   ① THE ORDER (src/window-targets.js typeOut): the characters are bound BEFORE the typing program starts; a text past the
//      empty keys goes in batches cut at whole characters; the pointer, the focus and ctrl+a go with the first alone; an ASCII
//      text starts no helper; the keys are given back at the end, after an error and after a cancel's release pass, never before it;
//      a cancel that comes before the first batch, in the line, or between two batches types nothing more;
//      the field is focused and the lease asked when the text's turn has come, right before its first key (two fields, through the engine)
//   ② THE ANSWERS: a map changed meanwhile, or a helper that died, is refused by name as partial and says which characters went
//      in, which are in doubt and which were not sent; so does one whose time was over (its wait for its turn counts); a machine that cannot bind
//      first types by xdotool's own way and SAYS so
//   ③ A VAULT VALUE: it goes to the helper and to xdotool on their STDIN; no argument, no environment and no answer holds it, and
//      the answer never tells by which road it was typed; a machine that cannot prepare keys is told, the same for every value
//   ④ ONE HELPER A DISPLAY (src/window-typist.js): the next text uses it again; one text at a time, in a line that outlives a helper; what a
//      killed one left is swept once the text typed on it is over, and the next text waits for that;
//      a sweep or a helper that hangs is ended; one X server spelled two ways is one display
//   ⑤ THE HELPER ITSELF: only empty keys, at most the pool's number, moved only after the gap since their last use; every key given back at the end
//      of the hold, 1 s after the hub's death, at a stop signal (also one that comes in the middle of a change), at a silent hub, by the
//      next helper after a SIGKILL; a capital lands as one
//   ⑥ BOTH TOGETHER: at each start of the typing program the map holds every character of its part
//   ⑦ THE WORDS: the tool's answer, its usage and the manual say «sent, not read back» and the limits by their numbers
// RED CONTROL = a copy of the product with that one line cut. The real X server, xdotool and GTK are read by test-window-targets §3.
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
const F = require('../src/window-fill.js');
const WT_SRC = SRC('src/window-targets.js'), TY_SRC = SRC('src/window-typist.js'), PY_SRC = SRC('src/window-typist-helper.py');

/** wait for a judged fact (the ceiling names a miss, never stands in for the fact) */
const until = async (pred, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (pred()) return true; await new Promise((r) => setTimeout(r, 10)); } return !!pred(); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
[ -f "$D/focus" ] && printf '%s %s\\036' "$(cat "$D/focus")" "$last" >> "$D/into"
cp "$DISPLAY" "$D/map.$(grep -c '^type$' "$D/order")" 2> /dev/null
k=$(grep -c '^type$' "$D/order")
{ [ -f "$D/hold" ] || [ -f "$D/hold.$k" ]; } && { echo held >> "$D/order"; exec sleep 30; }
{ [ -f "$D/fail" ] || [ -f "$D/fail.$k" ]; } && { echo "a typing error" >&2; exit 1; }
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
    *'"sweep"'*) while [ -f "$D/slow-sweep" ] && kill -0 "$PPID" 2> /dev/null; do sleep 0.02; done; echo sweep >> "$D/order"; [ -f "$D/dead-sweep" ] && exec sleep 30; break ;;
    *'"end"'*) echo end >> "$D/order"; cat "$D/ended"; [ -f "$D/dies-after" ] && { rm "$D/dies-after"; exit 9; }; continue ;;
    *'"next"'*) echo next >> "$D/order" ;;
    *) echo text >> "$D/order" ;;
  esac
  n=$(cat "$D/n" 2> /dev/null || echo 0); n=$((n + 1)); echo "$n" > "$D/n"
  a=$(sed -n "\${n}p" "$D/answers")
  [ "$a" = die ] && exit 9
  [ "$a" = hang ] && exec sleep 30
  [ "$a" = bye ] && { echo '{"bye":true}'; exit 0; }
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
    slow: () => fs.writeFileSync(at('slow-sweep'), ''), go: () => fs.rmSync(at('slow-sweep'), { force: true }),   // its sweep waits for go() and for no number of steps (r18113: red once at load 67); a suite that is gone holds nothing
  };
}
const up = (n) => ({ ok: true, upto: n });

console.log('① THE ORDER — bound before the typing program starts, given back after it');
const T1 = 'ab中文é z';
const BIND = '  const job = await typist.open({ text: s, xenv, python, secret, signal, within: left() });\n';
const GIVE = '  } finally { await job.end(); }\n';
{
  const s = scene('order', { answers: [up(7)] });
  const r = await WT.injectType({ ...s.ask(), text: T1, replace: true, focus: { x: 10, y: 20 } });
  ok(r.ok && r.did.keys === 'bound-first' && !r.note && s.order() === 'born text type end' && s.parts().join() === T1,
    'the characters are bound, then ONE typing of the whole text, then the keys are given back', { r, order: s.order(), parts: s.parts() });
  const a = scene('ascii');
  const ra = await WT.injectType({ ...a.ask(), text: 'plain ~text' });
  ok(ra.ok && ra.did.keys === undefined && !ra.note && a.order() === 'type' && a.parts().join() === 'plain ~text', 'a plain ASCII text is one typing as before: no helper is started', { ra, order: a.order() });

  // a text past the empty keys: the cut is at whole characters (a character outside the BMP is two units of a JS string)
  const T2 = '𠮷野家é𠮷', LEAD = 'mousemove 10 20 windowfocus 42';
  const batches = async (name, WTX, verb) => {
    const s = scene(name, { answers: [up(2), up(3), up(5)] });
    const r = await WTX[verb]({ ...s.ask(), text: T2, replace: true, focus: { x: 10, y: 20 }, window: 42 });
    return { r, order: s.order(), parts: s.parts().join('|'), lead: s.runs().map((x) => x.slice(0, x.indexOf('type')).join(' ')) };
  };
  const b = await batches('batches', WT, 'injectType'), bv = await batches('batches-value', WT, 'injectTypeStdin');
  ok([b, bv].every((x) => x.r.ok && x.order === 'born text type next type next type end' && x.parts === '𠮷野|家|é𠮷') && b.r.did.chars === T2.length,
    'more characters than empty keys: batches, cut at whole characters, none twice and none missing (an agent\'s text and a vault value)', { b, bv });
  ok(b.lead.join('|') === `${LEAD} key --clearmodifiers ctrl+a||` && bv.lead.join('|') === `${LEAD}||`,
    'the pointer, the focus and ctrl+a go with the FIRST batch alone (a second ctrl+a would wipe what was typed)', { lead: b.lead, value: bv.lead });
  const AGAIN = anchored(WT_SRC, '[...(first ? lead : []), \'type\',', '[...lead, \'type\',', 'test-window-typist ① the lead on every batch');
  const br = await batches('red-batches', MUT.load('src/window-targets.js', AGAIN, 'lead-again'), 'injectType');
  ok(br.lead.length === 3 && br.lead.every((l) => l.endsWith('ctrl+a')), 'RED CONTROL: a copy that gives it to every batch selects and overwrites its own text twice', br.lead);

  // RED: the binding cut — the release's road: the typing program alone, the helper never asked
  const CUT = anchored(WT_SRC, BIND, "  const job = { ok: false, why: 'cut', end: async () => {} };\n", 'test-window-typist ① the binding cut');
  const c = scene('red-order', { answers: [up(7)] });
  await MUT.load('src/window-targets.js', CUT, 'no-bind').injectType({ ...c.ask(), text: T1 });
  ok(c.order() === 'type' && c.order() !== s.order(), 'RED CONTROL: with the binding cut the typing program starts with nothing bound', c.order());
}
{
  // an error, and a cancel: the keys are given back on both, after a cancel only once the release pass is over
  const failed = async (name, WTX, verb) => { const e = scene(name, { answers: [up(7)] }); fs.writeFileSync(e.at('fail'), ''); const r = await WTX[verb]({ ...e.ask(), text: T1 }); return { r, order: e.order() }; };
  const e = await failed('error', WT, 'injectType'), ev = await failed('error-value', WT, 'injectTypeStdin');
  ok([e, ev].every((x) => !x.r.ok && x.r.code === 'inject_failed' && x.r.partial === true && x.order === 'born text type end'), 'a typing that failed: refused as partial, the keys given back (an agent\'s text and a vault value)', { e, ev });
  const KEPT = MUT.load('src/window-targets.js', anchored(WT_SRC, GIVE, '  } finally { /* kept */ }\n', 'test-window-typist ① never given back'), 'kept');
  const er = await failed('red-error', KEPT, 'injectTypeStdin');
  ok(er.order === 'born text type', 'RED CONTROL: with the give-back cut the keys of a failed typing stay bound', er);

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
  const EARLY = anchored(WT_SRC, '    return await done(out);\n', '    await job.end(); return await done(out);\n', 'test-window-typist ① given back before the release');
  const kr = scene('red-cancel', { answers: [up(7)] });
  await stopped(MUT.load('src/window-targets.js', EARLY, 'early-end'), kr, 'injectTypeStdin');
  ok(kr.order() === 'born text type held end release', 'RED CONTROL: keys given back before the release pass — the held key can no longer be found by its character', kr.order());

  // a cancel BETWEEN two batches: nothing runs that could be killed, and the typing program is not started again
  const between = async (name, from = '', to = '', verb = 'injectType', then = up(7)) => {
    const m = scene(name, { answers: [up(3), then] }), ac = new AbortController();
    globalThis.__between = { runs: 0, typed: () => ac.abort('the lease went') };
    let src = anchored(WT_SRC, '      out.at = b.upto;\n', '      out.at = b.upto; globalThis.__between.typed();\n', 'test-window-typist ① a cancel between two batches');
    src = anchored(src, '      out.r = await run(', '      globalThis.__between.runs++; out.r = await run(', 'test-window-typist ① the runs counted');
    if (from) src = anchored(src, from, to, 'test-window-typist ① the cancel not looked at');
    const r = await MUT.load('src/window-targets.js', src, name)[verb]({ ...m.ask(), text: T1, signal: ac.signal });
    const runs = globalThis.__between.runs; delete globalThis.__between;
    return { r, runs, order: m.order(), parts: m.parts().join('|') };
  };
  const m = await between('cancel-between'), mv = await between('cancel-between-value', '', '', 'injectTypeStdin'), mr = await between('red-cancel-between', '      if (signal && signal.aborted) { out.r = CANCELLED; break; }\n');
  ok(!m.r.ok && m.r.cancelled === true && m.r.partial === true && m.r.why === 'the typing was cancelled; characters 1 to 3 went in before that; characters 4 to 7 not sent' && m.parts === 'ab中' && m.order === 'born text type next end' && m.runs === 1, 'a cancel between two batches: the rest is not typed, the answer says cancelled and what went in, no release pass (nothing ran), the keys are given back', m);
  ok(mr.runs === 2, 'RED CONTROL: a copy that does not look at the cancel there starts the typing program once more', mr);
  // …and the helper answers at that very moment that the map was changed (a person opens a viewer AND takes the window over)
  const both = await between('cancel-and-moved', '', '', 'injectType', { ok: false, moved: true }), bothV = await between('cancel-and-moved-value', '', '', 'injectTypeStdin', { ok: false, moved: true });
  ok(both.r.cancelled === true && both.r.partial === true && /keyboard map was changed/.test(both.r.why), 'a cancel while the map was changed too: the answer is still one of a cancel (the engine then says who took the window)', both.r);

  // a cancel BEFORE the first batch, and one that comes while another text is typed on that display: nothing is bound for it, and no
  // release pass runs (it could let go of a key the other text presses)
  const none = (r) => !r.ok && r.cancelled === true && r.partial === false && r.why === 'the typing was cancelled before it began — nothing was typed';
  const g = scene('cancel-before', { answers: [up(7)] }), gone = AbortSignal.abort('the lease went');
  const rg = await WT.injectType({ ...g.ask(), text: T1, signal: gone }), rgv = await WT.injectTypeStdin({ ...g.ask(), text: T1, signal: gone });
  ok(none(rg) && g.order() === '' && g.parts().length === 0, 'a cancel before anything was bound: nothing is started, and the answer says that nothing was typed', { rg, order: g.order() });
  ok([rgv, mv.r, bothV.r].every((r) => JSON.stringify(r) === JSON.stringify(rv.r)), 'for a vault value the answer is one, whenever the cancel comes: before it began, between two batches, over a changed map, in the middle (another one would say what the value holds)', { before: rgv, between: mv.r, moved: bothV.r, middle: rv.r });
  const q = scene('cancel-waiting', { answers: [up(1), up(1)] }), on = { xenv: q.xenv, python: q.python }, ac = new AbortController();
  const first = await TY.open({ ...on, text: '中' });
  const wait = WT.injectType({ ...q.ask(), text: T1, signal: ac.signal });
  await sleep(60); ac.abort('the lease went');
  const rq = await wait, third = TY.open({ ...on, text: '文' });
  await first.end(); const j = await third; await j.end();
  ok(none(rq) && j.ok && q.parts().length === 0 && q.order() === 'born text end text end', 'a cancel while it waits for its turn: answered at once, nothing bound for it, and the next text has its turn', { rq, order: q.order() });
}

console.log('② THE ANSWERS — a changed map, a dead helper, a machine that cannot bind first');
{
  const says = (r, words) => !r.ok && r.code === 'inject_failed' && r.partial === true && r.why.endsWith(` — ${words}` + '. Read the field before you type any of it again');
  const MOVED = /^the display's keyboard map was changed while the text was typed /;
  const mv = scene('moved', { answers: [up(7)], ended: { ok: false, moved: true } });
  const r = await WT.injectType({ ...mv.ask(), text: T1 });
  ok(says(r, 'characters 1 to 7 may be missing or wrong') && MOVED.test(r.why), 'the map was changed while it was typed: refused by name as partial, never «ok», and it says which characters may be wrong', r);
  const mb = scene('moved-between', { answers: [up(3), { ok: false, moved: true }] });
  const rb = await WT.injectType({ ...mb.ask(), text: T1 });
  ok(says(rb, 'characters 1 to 3 may be missing or wrong; characters 4 to 7 not sent') && mb.parts().join('|') === 'ab中', 'the same between two batches: the rest is not typed onto a map that is not ours', { rb, parts: mb.parts() });
  const m3 = scene('moved-third', { answers: [up(2), up(6), { ok: false, moved: true }] });
  const r3 = await WT.injectType({ ...m3.ask(), text: T1 });
  ok(says(r3, 'characters 1 to 2 went in before that; characters 3 to 6 may be missing or wrong; character 7 not sent') && MOVED.test(r3.why), 'the answer tells the three parts of a text apart: in before that, in doubt, not sent (an agent never types all of it again blind)', r3);
  const DEAF = anchored(WT_SRC, '      if (!b.ok) out.broke = b;\n      else if (last)', '      if (last)', 'test-window-typist ② the helper\'s word at the end not read');
  const md = scene('red-moved', { answers: [up(7)], ended: { ok: false, moved: true } });
  const rd = await MUT.load('src/window-targets.js', DEAF, 'deaf').injectType({ ...md.ask(), text: T1 });
  ok(rd.ok === true, 'RED CONTROL: a copy that does not read the helper\'s last word answers ok over a changed map', rd);

  const NOKEY = { ok: false, why: 'this display\'s keyboard map has no empty key to borrow' };
  const late = scene('no-key-later', { answers: [up(3), NOKEY] });
  const rl = await WT.injectType({ ...late.ask(), text: T1 });
  ok(says(rl, 'characters 1 to 3 went in before that; characters 4 to 7 not sent') && /no empty key to borrow/.test(rl.why) && !MOVED.test(rl.why) && late.order() === 'born text type next end', 'no empty key for a LATER batch: that reason, what went in before it is in no doubt, the keys given back', { rl, order: late.order() });
  // a text that would go past the time its caller waits stops BETWEEN two batches (here the clock is the scene's: none left after the
  // first), its wait for its turn counts, and a run gets no more than what is left
  const CLOCK = MUT.load('src/window-targets.js', anchored(WT_SRC, ' left = () => TEXT_WITHIN_MS - (performance.now() - t0);\n', ' left = () => globalThis.__left.shift();\n', 'test-window-typist ② the clock of the scene'), 'clock');
  const STOPPED = JSON.stringify({ ok: false, code: 'inject_failed', why: 'the typing was stopped part-way — whatever it had pressed was released', partial: true });
  const timed = async (s, left, verb = 'injectType') => { globalThis.__left = left; try { return await CLOCK[verb]({ ...s.ask(), text: T1 }); } finally { delete globalThis.__left; } };
  const slow = scene('too-long', { answers: [up(3), up(7)] }), rs = await timed(slow, [50000, 50000, 50000, 11]);
  ok(says(rs, 'characters 1 to 3 went in before that; characters 4 to 7 not sent') && /more than the 50 s one text may take/.test(rs.why) && slow.parts().join('|') === 'ab中' && / end$/.test(slow.order()), 'a text that would take longer than its caller waits: stopped between two batches, and the answer says how far it came', { rs, order: slow.order() });
  const queue = scene('too-late', { answers: [up(1), up(1)] }), qo = { xenv: queue.xenv, python: queue.python }, ahead = await TY.open({ ...qo, text: '中' });
  const rw = await timed(queue, [30]), rwv = await timed(queue, [30], 'injectTypeStdin'), after = TY.open({ ...qo, text: '文' }); await ahead.end(); const ja = await after; await ja.end();
  ok(!rw.ok && rw.partial === undefined && / — characters 1 to 7 not sent\.$/.test(rw.why) && queue.parts().length === 0 && ja.ok && queue.order() === 'born text end text end', 'a text that waited for its turn until its caller gave up: nothing of it is typed, the answer says so, and the next one has its turn', { rw, order: queue.order() });
  ok(JSON.stringify(rwv) === STOPPED, 'a vault value that waited too long answers the one fixed sentence of a value that did not go in whole', rwv);
  const stuck = scene('stuck-run', { answers: [up(3), up(7)] }); fs.writeFileSync(stuck.at('hold.2'), '');
  const rk = await timed(stuck, [50000, 50000, 50000, 50000, -4700]);
  ok(!rk.ok && rk.partial === true && /did not finish within 300 ms and was killed .*; characters 1 to 3 went in before that; characters 4 to 7 may be missing or wrong$/.test(rk.why) && / next (type )?(held )?release end$/.test(stuck.order()), 'the run of a later batch gets what is left of that time; killed, the answer names the characters of the batches before it', { rk, order: stuck.order() });
  const err2 = scene('error-later', { answers: [up(3), up(7)] }); fs.writeFileSync(err2.at('fail.2'), '');
  const re2 = await WT.injectType({ ...err2.ask(), text: T1 });
  ok(!re2.ok && re2.partial === true && /^xdotool type failed \(exit 1\).*; characters 1 to 3 went in before that; characters 4 to 7 may be missing or wrong$/.test(re2.why), 'the same when the run of a later batch fails', re2);
  const err1 = scene('error-first', { answers: [up(3)] }), errv = scene('error-later-value', { answers: [up(3), up(7)] }); fs.writeFileSync(err1.at('fail'), ''); fs.writeFileSync(errv.at('fail.2'), '');
  const re1 = await WT.injectType({ ...err1.ask(), text: T1 }), rev = await WT.injectTypeStdin({ ...errv.ask(), text: T1 });
  ok(re1.partial === true && /already be in the window; characters 1 to 3 may be missing or wrong; characters 4 to 7 not sent$/.test(re1.why), '…or the run of the FIRST of several: what was not sent is told too', re1);
  ok(JSON.stringify(rev) === STOPPED, 'for a vault value a later run that failed answers the fixed sentence (its own would say that the value went in several)', rev);
  const { BUDGETS } = require('../src/cli-call.js');
  ok(WT.TEXT_WITHIN_MS + WT.TEXT_SLACK_MS < BUDGETS.wake, `one text may take ${WT.TEXT_WITHIN_MS / 1000} s, its last run ${WT.TEXT_SLACK_MS / 1000} more: less than the ${BUDGETS.wake / 1000} s the tool waits`, BUDGETS);
  const dead = scene('dead', { answers: [up(3), 'die'] });
  const rx = await WT.injectType({ ...dead.ask(), text: T1 });
  ok(says(rx, 'characters 1 to 3 may be missing or wrong; characters 4 to 7 not sent') && /the keyboard helper ended/.test(rx.why) && dead.parts().join('|') === 'ab中', 'a helper that dies between two batches: refused as partial, the rest not typed', { rx, parts: dead.parts() });
  ok(await until(() => / born sweep$/.test(dead.order())), 'and a second helper is started to give back what the dead one left', dead.order());

  const no = scene('no-python');
  const rn = await WT.injectType({ ...no.ask(), python: no.at('there-is-none'), text: T1 });
  ok(rn.ok && rn.did.keys === 'one-by-one' && /one key at a time/.test(rn.note || '') && /ENOENT/.test(rn.note) && no.order() === 'type' && no.parts().join() === T1,
    'a machine with no python3 keeps xdotool\'s own way, and the answer SAYS so (did.keys and the note)', { rn, order: no.order() });
  const odd = scene('odd-python'), ro = await WT.injectType({ ...odd.ask(), python: 'py\0thon', text: T1 });   // spawn THROWS for such a name, and its words hold it
  ok(ro.ok && ro.did.keys === 'one-by-one' && /ERR_INVALID_ARG_VALUE/.test(ro.note) && !/null bytes|must be/.test(ro.note), 'an interpreter that cannot even be spawned: the answer holds the error\'s code, never its words (they can name a path)', ro);
  const full = scene('no-key', { answers: [NOKEY] });
  const rf = await WT.injectType({ ...full.ask(), text: T1 });
  ok(rf.ok && rf.did.keys === 'one-by-one' && /no empty key to borrow/.test(rf.note) && full.order() === 'born text type', 'a display with no empty key: the same, with that reason', { rf, order: full.order() });
  const d1 = scene('dead-first', { answers: ['die'] }); d1.slow();
  const go1 = until(() => / born$/.test(d1.order())).then(() => sleep(150)).then(d1.go);   // the sweep is held a while: typing beside it would come first
  const r1 = await WT.injectType({ ...d1.ask(), text: T1 }); await go1;
  ok(r1.ok && r1.did.keys === 'one-by-one' && /the keyboard helper ended/.test(r1.note) && d1.order() === 'born text born sweep type', 'a helper that dies while it binds: what it left is given back BEFORE the text is typed the other way', { r1, order: d1.order() });
  const RACE = anchored(TY_SRC, '      w = await waited(SWEEPS.get(key));\n      if (w) return no(w);\n      return { ok: false, bare:', '      return { ok: false, bare:', 'test-window-typist ② the sweep not waited for');
  const d2 = scene('red-dead-first', { answers: ['die'] }); d2.slow();
  const j2 = await MUT.load('src/window-typist.js', RACE, 'race').open({ xenv: d2.xenv, python: d2.python, text: '中' }), then = d2.order(); d2.go();
  ok(!j2.ok && !/sweep/.test(then), 'RED CONTROL: without that wait the other way starts on keys that are about to be blanked', then);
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
  ok(!rw.ok && rw.partial === true && rw.why === 'the typing was stopped part-way — whatever it had pressed was released', 'a map changed under a value: one fixed sentence, the same for every value (no count, no reason)', rw);
  // by which road THIS value went is not told (it would say what the value holds). That the MACHINE cannot prepare keys is, r16355 (3):
  // the helper is asked at every fill, whatever the value holds, so the answer is the same for every value there
  const p5 = scene('value-plain', { answers: [up(5)] }), rp = await WT.injectTypeStdin({ ...p5.ask(), text: 'plain' });
  ok(rp.ok && p5.order() === 'born text type end' && !('unprepared' in rp) && JSON.stringify(rp) === JSON.stringify(r), 'a plain value asks the helper too, and its answer is that of a value with characters off the map', { rp, r, order: p5.order() });
  const there = async (name, WTX, answersOf, python) => {
    const say = [];
    for (const [k, t] of [['wide', VALUE], ['plain', 'plain']]) { const s = scene(`${name}-${k}`, { answers: answersOf(k) }); say.push(JSON.stringify(await WTX.injectTypeStdin({ ...s.ask(), ...(python ? { python: s.at(python) } : {}), text: t }))); }
    return say;
  };
  const TOLD = JSON.stringify({ ...r, unprepared: true }), NONE = { ok: false, why: 'this display\'s keyboard map has no empty key to borrow', room: 0 };
  const noPy = await there('value-no-python', WT, () => [], 'there-is-none'), noKey = await there('value-no-key', WT, (k) => [k === 'wide' ? NONE : { ok: true, upto: 5, room: 0 }]), died = await there('value-helper-dies', WT, (k) => [k === 'wide' ? 'die' : up(5)]);
  ok([...noPy, ...noKey].every((x) => x === TOLD), 'a machine with no python3, and a display with no empty key: the answer says that keys cannot be prepared there, the same for a plain value and for one that needs them', { noPy, noKey });
  ok(died.every((x) => x === JSON.stringify(r)), 'a helper that died over a value is NOT told (over a plain one it would not have died)', died);
  const HALF = await there('red-value-no-python', MUT.load('src/window-targets.js', anchored(WT_SRC, '  if (!secret && !firstNonAscii(s)) {\n', '  if (!firstNonAscii(s)) {\n', 'test-window-typist ③ a plain value does not ask'), 'plain-not-asked'), () => [], 'there-is-none');
  ok(HALF[0] !== HALF[1], 'RED CONTROL: a copy where a plain value does not ask the helper tells the two kinds of value apart', HALF);
  const p = scene('text-asked', { answers: [up(7)] });
  await WT.injectType({ ...p.ask(), text: T1 });
  ok(JSON.parse(lines(p.at('h-in'))[0]).secret === false, 'an agent\'s own text is not marked secret (its keys stand the longer hold)');
}

console.log('④ ONE HELPER A DISPLAY — used again, one text at a time, swept after when it is killed');
{
  // nobody is waited for without a bound: a sweep that hangs, and a helper that does not answer. The one that hangs has the short
  // patience, the healthy ones beside it a long one (a loaded machine is no verdict); the two scenes at once, beside those below
  const SHORT = MUT.load('src/window-typist.js', anchored(anchored(TY_SRC, "catch { /* gone */ } }, ASK_MS);\n", "catch { /* gone */ } }, q.text === '中' ? 1500 : 12000);\n", 'test-window-typist ④ the patience with a helper'),
    "catch { /* gone */ } r(); }, ASK_MS);\n", "catch { /* gone */ } r(); }, /sweep-hangs/.test(xenv.DISPLAY) ? 1500 : 12000);\n", 'test-window-typist ④ the patience with a sweep'), 'short-ask');
  const h = scene('sweep-hangs', { answers: ['die', up(1)] }), m = scene('hangs', { answers: ['hang', up(1)] }); fs.writeFileSync(h.at('dead-sweep'), '');
  const two = async (s, first) => { const o = { xenv: s.xenv, python: s.python }, a = await SHORT.open({ ...o, text: first }); await a.end(); const b = await SHORT.open({ ...o, text: '文' }); await b.end(); return { a: a.ok, b: b.ok, order: s.order() }; };
  let hs = null; const hung = Promise.all([two(h, '字'), two(m, '中')]).then((v) => { hs = v; });

  const s = scene('two', { answers: [up(1), up(1), up(1)] });
  const o = { xenv: s.xenv, python: s.python };
  const a = await TY.open({ ...o, text: '中' });
  let second = null; const wait = TY.open({ ...o, text: '文' }).then((j) => { second = j; return j; });
  await sleep(60);
  const early = second !== null;
  const ends = [await a.end(), await a.end()];
  const b = await wait; await b.end();
  ok(a.ok && b.ok && !early && s.order() === 'born text end text end', 'two texts on one display: ONE helper, and the second is bound only when the first is over', { early, order: s.order() });
  ok(ends[0].ok && ends[0] === ends[1], 'the end is asked once, however often it is called', ends);

  // the module with its births and its sweeps counted: what it starts at once is read from it, no clock is asked
  const COUNT = anchored(anchored(TY_SRC, 'function start({ xenv, python, key }) {\n', 'function start({ xenv, python, key }) {\n  globalThis.__born++;\n', 'test-window-typist ④ the births counted'),
    'function sweep({ xenv, python }) {\n', 'function sweep({ xenv, python }) {\n  globalThis.__swept++;\n', 'test-window-typist ④ the sweeps counted');
  const TYC = MUT.load('src/window-typist.js', COUNT, 'counted');

  const turn = async (name, M) => {
    const s = scene(name, { answers: ['die', up(1)] }), o = { xenv: s.xenv, python: s.python, text: '中' }, j = await M.open(o), next = M.open(o);
    globalThis.__born = 0; await sleep(20); const soon = globalThis.__born;
    await j.end(); const j2 = await next; await j2.end();
    return { first: j.ok, soon, then: j2.ok, order: s.order() };
  };
  const d = await turn('died-binding', TYC);
  ok(!d.first && d.soon === 0 && d.then && d.order === 'born text born sweep born text end', 'a helper that died while it bound: its text keeps its turn (it is typed the other way now), then the next one has a helper of its own', d);
  const dr = await turn('red-died-binding', MUT.load('src/window-typist.js', anchored(COUNT, "      return { ok: false, bare:", "      free(); return { ok: false, bare:", 'test-window-typist ④ the turn given up'), 'turn-given-up'));
  ok(dr.soon === 1, 'RED CONTROL: a copy that gives its turn up there binds the next text beside it', dr);

  // THE LINE IS THE DISPLAY'S: a helper dies under a text that is typed; one text waits already, another comes after the death
  const line = async (name, M, alone) => {
    const s = scene(name, { answers: [up(1), 'die', up(1), up(1)] }), o = { xenv: s.xenv, python: s.python, text: '中' }, a = await M.open(o), more = alone ? [] : [M.open(o)];
    globalThis.__born = globalThis.__swept = 0;
    const n = await a.next(); more.push(M.open(o)); await sleep(20);
    const beside = { born: globalThis.__born, swept: globalThis.__swept };
    await a.end(); let all = true; for (const p of more) { const j = await p; all = all && j.ok; await j.end(); }
    return { n, beside, all, order: s.order() };
  };
  const li = await line('line', TYC);
  ok(li.n.gone === true && li.beside.born === 0 && li.beside.swept === 0 && li.all && li.order === 'born text next born sweep born text end text end',
    'a helper that dies under a text: nobody types beside it and its keys stay until it is over; then the sweep, and the two that waited have their turn, one after the other', li);
  const lr = await line('red-line', MUT.load('src/window-typist.js', anchored(COUNT, 'const before = LINES.get(key), tail', 'const before = null, tail', 'test-window-typist ④ no line'), 'no-line'), true);
  ok(lr.beside.born === 1 && lr.beside.swept === 0, 'RED CONTROL: without that line another text is bound while the first is still typed', lr);
  const ls = await line('red-swept-under', MUT.load('src/window-typist.js', anchored(COUNT, 'if (h.owed && !h.typing)', 'if (h.owed)', 'test-window-typist ④ swept under the text'), 'swept-under'));
  ok(ls.beside.swept === 1, 'RED CONTROL: a copy that sweeps at once blanks the keys under the text that is still typed', ls);

  const old = scene('killed-in-hold', { answers: [up(1), 'die', up(1)] }), oo = { xenv: old.xenv, python: old.python, text: '中' };
  await (await TY.open(oo)).end(); const again = await TY.open(oo); await again.end();
  ok(again.ok && old.order() === 'born text end text born sweep born text end', 'a helper killed in its hold, seen only when the next text asks it: swept, and the text is asked of a fresh one', old.order());

  // a helper that dies in its hold, nothing being typed: swept at once, the next text (and its cancel) waits for that sweep
  const idle = async (name, M, how) => {
    const s = scene(name, { answers: [up(1), up(1)] }), o = { xenv: s.xenv, python: s.python, text: '中' }, ac = new AbortController();
    s.slow(); fs.writeFileSync(s.at('dies-after'), '');
    await (await M.open(o)).end(); const swept = await until(() => / end born$/.test(s.order()));
    let j = null; const p = M.open({ ...o, signal: ac.signal }).then((v) => { j = v; return v; });
    await (how === 'red' ? p : sleep(60)); const held = !j;
    if (how === 'cancel') ac.abort('the lease went'); else if (how !== 'red') s.go();
    await p; const then = s.order(); s.go(); if (j.end) await j.end();   // the copy's answer came beside the sweep: it is read first, and the sweep let go after
    return { swept, held, ok: j.ok, cancelled: j.cancelled, then };
  };
  const id = await idle('idle', TY), ic = await idle('idle-cancel', TY, 'cancel');
  ok(id.swept && id.held && id.ok && id.then === 'born text end born sweep born text', 'a helper killed after its text: swept at once, and the next text waits for the sweep', id);
  ok(ic.swept && ic.held && ic.cancelled === true && ic.then === 'born text end born', 'a cancel ends that wait too', ic);
  const NOWAIT = anchored(TY_SRC, '      w = await waited(SWEEPS.get(key));\n      if (w) return no(w);\n      let h =', '      let h =', 'test-window-typist ④ the sweep not waited for');
  const ir = await idle('red-idle', MUT.load('src/window-typist.js', NOWAIT, 'no-sweep-wait'), 'red');
  ok(ir.swept && ir.then === 'born text end born born text', 'RED CONTROL: without that wait it is bound beside the sweep', ir);

  await Promise.race([hung, until(() => hs, 30000)]);
  ok(!!hs && !hs[0].a && hs[0].b && hs[0].order === 'born text born sweep born text end', 'a sweep that never ends is ended: it does not hold every later text of that display', hs);
  ok(!!hs && !hs[1].a && hs[1].b && hs[1].order === 'born text born sweep born text end', 'a helper that never answers is ended, and swept after', hs);
  // one X server spelled two ways (the map is the server's, «:5.0» only names a screen of it): one line, one helper. No server is asked: the stand-in helper answers
  const spelled = async (name, M, red) => {
    const s = scene(name, { answers: [up(1), up(1)] }), on = (d) => ({ xenv: { ...s.xenv, DISPLAY: d }, python: s.python, text: '中' });
    const a = await M.open(on(':5')); let b = null; const p = M.open(on(':5.0')).then((j) => { b = j; return j; });
    await (red ? p : sleep(60)); const beside = !!b;
    await a.end(); const j = await p; await j.end();
    return { beside, ok: a.ok && j.ok, order: s.order() };
  };
  const sp = await spelled('spelled', TY), spr = await spelled('red-spelled', MUT.load('src/window-typist.js', anchored(TY_SRC, ".replace(/(:\\d+)\\.\\d+$/, '$1')", '', 'test-window-typist ④ the display as spelled'), 'as-spelled'), true);
  ok(sp.ok && !sp.beside && sp.order === 'born text end text end', 'one display spelled «:5» and «:5.0»: ONE helper, and the second text waits for the first', sp);
  ok(spr.beside && spr.order === 'born text born text end end', 'RED CONTROL: keyed as spelled, a second helper binds the same keys beside the first', spr);
  const y = scene('just-ended', { answers: ['bye', up(1)] });
  const j4 = await TY.open({ xenv: y.xenv, python: y.python, text: '中' }); if (j4.ok) await j4.end();
  ok(j4.ok && y.order() === 'born text born text end', 'a helper whose hold ran out just then: the text is asked of a fresh one', { j4, order: y.order() });

  const P = await import('../src/lib/xpra-proto.js');
  const viewerGap = Number((/^const IME_GAP_MS = (\d+);/m.exec(SRC('src/lib/xpra-client.js')) || [])[1]);
  const same = [...TY.SPARE_KEYCODES].sort((x, y) => x - y).join() === [...P.IME_KEYCODES].sort((x, y) => x - y).join();
  ok(same && TY.GAP_MS === viewerGap && TY.SPARE_KEYCODES.every((k) => EMPTY.includes(k)), `the keys borrowed first are the viewer's own ${P.IME_KEYCODES.length}, each empty on the stock map, with the viewer's own gap (${viewerGap} ms)`, { ours: TY.SPARE_KEYCODES, theirs: P.IME_KEYCODES, gap: [TY.GAP_MS, viewerGap] });
  ok(TY.HOLD_SECRET_MS < TY.HOLD_MS && TY.GUARD_MS > WT.typeTimeoutMs(1500), 'a value\'s keys stand the shorter hold, and a silent hub is given up only after the longest typing', { hold: TY.HOLD_MS, secret: TY.HOLD_SECRET_MS, guard: TY.GUARD_MS, longest: WT.typeTimeoutMs(1500) });
}

console.log('⑤ THE HELPER ITSELF — the real program over a stand-in keyboard map · ⑥ BOTH TOGETHER, at each start of the typing program the map holds its characters (and ① through the engine: seven blocks side by side)');
const side = [];
const OPT = { pool: [...TY.SPARE_KEYCODES], gap: 80, hold: 160, holdSecret: 60, guard: 8000 };
const LONG = { ...OPT, hold: 20000, holdSecret: 20000 };   // a scene that asks again after a text: the hold never ends in between; SIGTERM ends it
const POOL = OPT.pool;
/** one real helper: ask(q) → its next answer; `ended` settles at its exit; `closed()` = the hub is gone */
function drive(display, { opt = OPT, file = path.join(REPO, 'src/window-typist-helper.py') } = {}) {
  const c = spawn('python3', [file, JSON.stringify(opt)], { env: envOf(display), stdio: ['pipe', 'pipe', 'inherit'] });
  const cap = setTimeout(() => endChild(c), 15000);   // a helper that never ends is ended here: its scene goes red, the suite never hangs
  const got = [], want = []; let buf = '', over = false;
  const give = () => { while (want.length && (got.length || over)) want.shift()(got.length ? got.shift() : { gone: true }); };
  c.stdin.on('error', () => { /* it ended first */ });
  c.stdout.on('data', (d) => { buf += d; for (let i = buf.indexOf('\n'); i >= 0; i = buf.indexOf('\n')) { got.push(JSON.parse(buf.slice(0, i))); buf = buf.slice(i + 1); } give(); });
  const ended = new Promise((r) => { c.on('error', (e) => { clearTimeout(cap); over = true; give(); r({ error: String(e && e.code) }); }); c.on('close', (code, sig) => { clearTimeout(cap); over = true; give(); r({ code, sig }); }); });
  const next = () => new Promise((r) => { want.push(r); give(); });
  return { c, ended, next, ask: (q) => { c.stdin.write(JSON.stringify(q) + '\n'); return next(); }, closed: () => c.stdin.end(), end: (sig) => endChild(c, sig) };
}
let seq = 0;
const freshX = (over) => newX(path.join(DIR, `x${++seq}.json`), over);
const mutPy = (src, tag) => { const f = path.join(MUT.dir, `helper-${tag}.py`); fs.writeFileSync(f, src); return f; };
const now = () => Number(process.hrtime.bigint()) / 1e9;   // the clock of python's time.monotonic
const at = (i, k) => `${POOL[i]}=${k},${k}`;
side.push((async () => {
  const X = freshX(), h = drive(X);
  const hello = await h.next(), a = await h.ask({ text: 'a中Éz' }), stood = changed(X), noted = readX(X).prop;
  const t0 = now(), e = await h.ask({ end: true }), bye = await h.next(), out = await h.ended;
  const log = readX(X).log, given = log.filter(([, , k]) => k === 0).map(([t]) => t - t0);
  ok(hello.hello === true && a.ok && a.upto === 4 && stood === `${at(0, 'c9')} ${at(1, '1004e2d')}`, 'the missing characters stand on empty keys, in code order, a CAPITAL on both levels', { hello, a, stood });
  ok(!!noted && noted.join() === [POOL[0], 0xc9, POOL[1], 0x1004e2d].join() && log.length === 4 && log.every(([, , , named, grab]) => grab && named), 'what is borrowed is written on the root window BEFORE a key changes, and every change is made under one grab of the server', { noted, log });
  ok(e.ok && !e.moved && given.length === 2 && given.every((t) => t >= OPT.hold / 1000) && bye.bye === true && out.code === 0 && changed(X) === '' && readX(X).prop === null, 'after the text they stand the hold, then every key is given back and the helper ends', { e, given, bye, out, left: changed(X) });
  const X2 = freshX(), l = drive(X2, { file: mutPy(anchored(PY_SRC, 'dpy, kc, 2 if k else 1, (L * 2)(k, k), 1)', 'dpy, kc, 1, (L * 2)(k, k), 1)', 'test-window-typist ⑤ one level'), 'one-level') });
  await l.next(); await l.ask({ text: 'É' }); const low = changed(X2); l.closed(); await l.ended;
  ok(low === `${POOL[0]}=e9,c9`, 'RED CONTROL: bound on one level alone, É lies as é on the first level (the X protocol\'s rule)', low);
})());
side.push((async () => {
  // more characters than keys: batches of the pool's size, a key moved only after the gap since its LAST USE (the typing takes
  // longer than the gap here, so a gap counted from the binding would be over already), never one that was not empty
  const T = 'x' + CJK(30) + 'y', p = POOL.length;
  const three = async (file, gap = OPT.gap) => {
    const X = freshX(), h = drive(X, { opt: { ...OPT, gap }, ...(file ? { file } : {}) }); await h.next();
    const a1 = await h.ask({ text: T }), n1 = changed(X).split(' ').length; await sleep(OPT.gap + 40);
    const t1 = now(), a2 = await h.ask({ next: true }), n2 = changed(X).split(' ').length;
    const moved = readX(X).log.filter(([t]) => t > t1), a3 = await h.ask({ next: true }), n3 = changed(X).split(' ').length;
    const e = await h.ask({ end: true }); await h.ended;
    return { X, upto: [a1.upto, a2.upto, a3.upto].join(), n: [n1, n2, n3], e, waits: moved.map(([t]) => Math.round((t - t1) * 1000)) };
  };
  const s = await three();
  ok(s.upto === [1 + p, 1 + 2 * p, T.length].join() && s.n.every((n) => n === p) && s.e.ok, `30 different characters go in three batches; never more than ${p} keys at a time`, s);
  ok(s.waits.length === p && s.waits.every((ms) => ms >= OPT.gap), 'a key moves to another character only after the gap since its last use', s.waits);
  const soon = await three(mutPy(anchored(PY_SRC, '        last = time.monotonic()\n', '', 'test-window-typist ⑤ the last use not noted'), 'no-last-use'), 400);
  ok(soon.waits.length === p && Math.min(...soon.waits) < 400, 'RED CONTROL: a helper that does not note the last use moves a key at once', soon.waits);
  const touched = [...new Set(readX(s.X).log.map(([, kc]) => kc))];
  ok(touched.join() === POOL.join() && changed(s.X) === '' && readX(s.X).log.every(([, , , named, grab]) => named && grab), 'only the pool\'s keys were touched, in its order, each named on the root window before it changed, and the map is what it was', touched);

  // where a display's map has filled the pool's keys, any other empty key serves
  const others = EMPTY.filter((k) => !POOL.includes(k)), few = [POOL[3], ...others.slice(0, 2)];
  const over = Object.fromEntries(EMPTY.filter((k) => !few.includes(k)).map((k) => [k, [0xf9ff]]));
  const X2 = freshX(over), f = drive(X2, { opt: LONG }); await f.next();
  const lone = await f.ask({ text: 'ab' }); await f.ask({ end: true });
  const b1 = await f.ask({ text: CJK(5) }), on = changed(X2, { ...STOCK, ...over }).split(' ').map((w) => Number(w.split('=')[0])), b2 = await f.ask({ next: true }); await f.ask({ end: true }); f.end('SIGTERM'); await f.ended;
  ok(others.length >= 2 && b1.upto === 3 && b2.upto === 5 && lone.room === 3 && b1.room === 3 && b2.room === 3 && on.join() === [...few].sort((x, y) => x - y).join() && changed(X2, { ...STOCK, ...over }) === '', 'a display with three empty keys, two of them outside the pool: batches of three, on those three', { b1, b2, on, few });
  const X3 = freshX(Object.fromEntries(EMPTY.map((k) => [k, [0xf9ff]]))), z = drive(X3, { opt: LONG }); await z.next();
  const none = await z.ask({ text: 'ab中' }), bareOf = await z.ask({ text: 'ab' }); z.closed(); await z.ended;
  ok(none.ok === false && /no empty key/.test(none.why) && readX(X3).log.length === 0, 'a display with none: said, and no key is touched', none);
  ok(none.room === 0 && bareOf.ok === true && bareOf.upto === 2 && bareOf.room === 0, 'how many keys can be lent is told with every answer, the same whatever the text holds (here none: also for a text that needs none)', { none, bareOf });

  // text after text: a key still empty is taken first (what a slow window has yet to read stands longer), and the pool is the ceiling
  const X4 = freshX(), g = drive(X4, { opt: LONG }); await g.next();
  const counts = [];
  for (let i = 0; i < 4; i++) { await g.ask({ text: CJK(4, 0x5000 + 16 * i) }); counts.push(changed(X4).split(' ').length); await g.ask({ end: true }); }
  g.end('SIGTERM'); await g.ended;
  ok(counts.join() === `4,8,12,${p}` && changed(X4) === '', `four texts in a row: ${counts.join(', ')} keys, all given back`, counts);
})());
side.push((async () => {
  // a vault value: the short hold, no order told, and never kept for the next text or the next batch
  const X = freshX(), h = drive(X, { opt: LONG }); await h.next();
  await h.ask({ text: 'ü中é', secret: true }); const set = changed(X);
  await h.ask({ end: true }); await h.ask({ text: '文' }); const next = changed(X);
  h.end('SIGTERM'); await h.ended;
  ok(set === `${at(0, 'e9')} ${at(1, 'fc')} ${at(2, '1004e2d')}`, 'a value\'s characters stand in code order, never in the value\'s', set);
  ok(/^\d+=1006587,1006587$/.test(next), 'the next text\'s map holds nothing of the value any more', next);
  const X1 = freshX(), b = drive(X1, { opt: LONG }), W = CJK(POOL.length + 2); await b.next();
  await b.ask({ text: W, secret: true }); await b.ask({ next: true }); const rest = changed(X1); b.end('SIGTERM'); await b.ended;
  ok(rest.split(' ').length === 2 && [...W].slice(-2).every((ch) => rest.includes(symOf(ch).toString(16))), 'nor does the map of its own next batch hold what the first one needed', rest);
  const kept = anchored(PY_SRC, '    wipe = dirty  #', '    wipe = False  #', 'test-window-typist ⑤ a value kept');
  const X2 = freshX(), k = drive(X2, { opt: LONG, file: mutPy(kept, 'kept') }); await k.next();
  await k.ask({ text: 'ü中é', secret: true }); await k.ask({ end: true }); await k.ask({ text: '文' }); const left = changed(X2); k.end('SIGTERM'); await k.ended;
  ok(left.includes('1004e2d'), 'RED CONTROL: without that rule the value\'s characters are still on the map under the next text', left);
  /** how long the keys of a value stand after it, in ms (lengths far apart, so a slow machine changes neither verdict) */
  const stand = async (opt, file) => { const X = freshX(), h = drive(X, { opt, ...(file ? { file } : {}) }); await h.next(); await h.ask({ text: 'é', secret: true }); const t = now(); await h.ask({ end: true }); await h.ended; const [back] = readX(X).log.filter(([, , k]) => k === 0); return back ? Math.round((back[0] - t) * 1000) : -1; };
  const short = await stand({ ...OPT, hold: 7000 });
  const long = await stand({ ...OPT, hold: 400 }, mutPy(anchored(PY_SRC, '        say({"ok": still, "moved": not still})\n        until = time.monotonic() + (HOLD_SECRET if dirty else HOLD)\n', '        say({"ok": still, "moved": not still})\n        until = time.monotonic() + HOLD\n', 'test-window-typist ⑤ one hold for both'), 'one-hold'));
  ok(short >= OPT.holdSecret && short < 7000, `after a value its keys stand the SHORTER hold (${short} ms; an agent's text would have had 7000)`, short);
  ok(long >= 400, 'RED CONTROL: with one hold for both they stand the longer one', long);
  // a value takes nothing from the text BEFORE it: every fill asks the helper (a plain value too), and an agent's keys keep their own hold under it
  const before = async (file) => { const X = freshX(), h = drive(X, { opt: LONG, ...(file ? { file } : {}) }); await h.next(); await h.ask({ text: '中' }); await h.ask({ end: true }); await h.ask({ text: 'plain', secret: true }); const on = changed(X); h.end('SIGTERM'); await h.ended; return on; };
  const kb = await before(), kr = await before(mutPy(anchored(PY_SRC, '    wipe = dirty  #', '    wipe = dirty or secret  #', 'test-window-typist ⑤ an agent\'s keys wiped under a value'), 'wiped-under'));
  ok(kb === at(0, '1004e2d') && kr === '', 'an agent\'s characters still stand when a value is typed right after them (a slow window has yet to read them); RED CONTROL: a copy that wipes for every value takes them away', { kept: kb, red: kr });
  /** the hub gone while a value stands: how long until its first key is blanked, in ms (an xdotool that outlives the hub types on) */
  const outlive = async (file) => { const X = freshX(), h = drive(X, { opt: { ...OPT, holdSecret: 1000 }, ...(file ? { file } : {}) }); await h.next(); await h.ask({ text: 'é', secret: true }); const t = now(); h.closed(); await h.ended; const back = readX(X).log.find(([, , k]) => k === 0); return back ? Math.round((back[0] - t) * 1000) : -1; };
  const [stay, cutOff] = await Promise.all([outlive(), outlive(mutPy(anchored(PY_SRC, '            if mine:\n                time.sleep(HOLD_SECRET)\n', '', 'test-window-typist ⑤ nothing waited for at the hub\'s death'), 'no-last-hold'))]);
  ok(stay >= 1000, `the hub gone: its keys stand the short hold first (${stay} ms of 1000), because a typing that outlives it types on`, stay);
  ok(cutOff >= 0 && cutOff < 1000, 'RED CONTROL: without that wait they are blanked at once, under what is still typed', cutOff);
})());
side.push((async () => {
  // every other end: the hub gone, a stop signal, a hub that says nothing, a SIGKILL
  const ends = {};
  const sig = (name) => [name, LONG, (h) => h.end(name)];   // LONG: a signal does not wait for the hold
  await Promise.all([['the hub gone', OPT, (h) => h.closed()], sig('SIGTERM'), sig('SIGINT'), sig('SIGHUP'), ['a silent hub', { ...OPT, guard: 1000 }, () => { }]].map(async ([name, opt, stop]) => {
    const X = freshX(), h = drive(X, { opt }); await h.next(); await h.ask({ text: '中é', secret: true }); const stood = name === 'a silent hub' ? readX(X).log.some(([, , k]) => k !== 0) : changed(X) !== '', t = now();   // (that one's second may be over before this side looks, on a machine at its limit: what the keyboard was told says it)
    stop(h); const out = await h.ended; ends[name] = { stood, out, s: now() - t, left: changed(X), prop: readX(X).prop };
  }));
  ok(Object.keys(ends).length === 5 && Object.values(ends).every((e) => e.stood && e.out.code === 0 && e.left === '' && e.prop === null && e.s < LONG.hold / 1000), 'the hub gone, SIGTERM, SIGINT, SIGHUP (none of them waits for a hold), a hub that says nothing: each time every key is given back', ends);

  ok(!/sys\.stdout|\bprint\s*\(/.test(PY_SRC), 'its answers go out in one write each, none through print or a buffered stdout: a stop signal in the middle of one can still say its own last word (through a buffered stdout python refused it, and the helper ended with an error)');
  const sweepOver = async (X) => { const s = drive(X); await s.next(); const bye = await s.ask({ sweep: true }); await s.ended; return bye; };
  // a stop signal that comes IN THE MIDDLE: right after the first change of the map (held off until the change is whole), and while the note
  // of a killed helper is read (all of its keys are taken over in one step, or none and the note stays for the next helper)
  const stopAt = async (what, file) => {
    const X = freshX();
    if (what === 'note') { const k = drive(X); await k.next(); await k.ask({ text: '中é' }); k.end('SIGKILL'); await k.ended; }
    writeX(X, { ...readX(X), stop: what, log: [] });
    const h = drive(X, file ? { file } : {}); if (what === 'change') { await h.next(); h.ask({ text: '中é', secret: true }); }
    const out = await h.ended, first = changed(X), note = readX(X).prop; writeX(X, { ...readX(X), stop: null });
    await sweepOver(X);
    return { out, first, note, left: changed(X) };
  };
  const OPEN = anchored(anchored(PY_SRC, '    signal.pthread_sigmask(signal.SIG_BLOCK, STOPS)\n', '', 'test-window-typist ⑤ the stop signals not held off'), '        signal.pthread_sigmask(signal.SIG_UNBLOCK, STOPS)\n', '', 'test-window-typist ⑤ nor let through again');
  const [c1, c2, a1, a2] = await Promise.all([stopAt('change'), stopAt('change', mutPy(OPEN, 'no-mask')), stopAt('note'),
    stopAt('note', mutPy(anchored(PY_SRC, '                found[kc] = (k, r[kc][:2])\n', '                found[kc] = mine[kc] = (k, r[kc][:2])\n', 'test-window-typist ⑤ taken over one by one'), 'one-by-one'))]);
  ok(c1.out.code === 0 && c1.first === '' && c1.note === null, 'a stop signal right after the first change of the map: the change is finished first, then every key is given back and the note is gone', c1);
  ok(c2.out.code === 0 && c2.first !== '', 'RED CONTROL: with the signals not held off it ends in the middle, a key left bound', c2);
  ok(a1.out.code === 0 && a1.first.split(' ').length === 2 && a1.note.length === 4 && a1.left === '', 'a stop signal while the note of a killed helper is read: nothing is half taken over, and the next helper gives back all of it', a1);
  ok(a2.out.code === 0 && a2.left !== '', 'RED CONTROL: taken over one by one, the note is removed with a key still bound that nobody knows of any more', a2);
  const killed = async (file) => {
    const X = freshX(), h = drive(X, file ? { file } : {}); await h.next(); await h.ask({ text: '中é', secret: true });
    h.end('SIGKILL'); await h.ended; const stood = changed(X);
    const bye = await sweepOver(X);
    return { stood, bye, left: changed(X), prop: readX(X).prop };
  };
  const k = await killed();
  ok(k.stood !== '' && k.bye.bye === true && k.left === '' && k.prop === null, 'a helper killed outright leaves its keys bound; the next one reads the root window and gives them back', k);
  const UNMARKED = anchored(anchored(PY_SRC, '        mark(set(h.items()) | set(new.items()))  # before', '        pass  # before', 'test-window-typist ⑤ nothing written on the root window'),
    '        mark(ours.items())  #', '        pass  #', 'test-window-typist ⑤ nor after');
  const u = await killed(mutPy(UNMARKED, 'unmarked'));
  ok(u.left === u.stood && u.left !== '', 'RED CONTROL: with nothing written on the root window they stay bound', u);
  // the next helper need not be a sweep: a text asked of it finds the map clean too, and a key it takes over moves only after the gap
  const GAP2 = 700, after = async (file, gap = GAP2) => {
    const X = freshX(), h = drive(X); await h.next(); await h.ask({ text: '中é', secret: true }); h.end('SIGKILL'); await h.ended;
    const t = now(), n = drive(X, { opt: { ...LONG, gap }, ...(file ? { file } : {}) }); await n.next(); const up1 = now(); await n.ask({ text: '文' }); const on = changed(X), { log, prop } = readX(X), ms = (from) => log.filter(([at0]) => at0 > from).map(([at0]) => Math.round((at0 - from) * 1000));
    n.end('SIGTERM'); await n.ended;
    return { on, prop, left: changed(X), named: log.every(([, , , named, grab]) => named && grab), waits: ms(t), soon: ms(up1) };
  };
  const cut = (tag, from, to, what) => mutPy(anchored(PY_SRC, from, to, `test-window-typist ⑤ ${what}`), tag);
  const [n1, n2, n3, n4] = await Promise.all([after(),
    after(cut('no-gap-across', 'dirty, last = True, time.monotonic()  # whoever', 'dirty = True  # whoever', 'the gap not kept across helpers')),
    after(cut('old-not-named', 'mark(set(h.items()) | set(new.items()))', 'mark(set(new.items()))', 'the old holders not named'), 1),
    after(cut('old-note', '        mark(ours.items())  #', '        pass  #', 'the note left as it was'), 1)]);
  ok(/^\d+=1006587,1006587$/.test(n1.on) && n1.left === '' && n1.named, 'the same when the next helper is asked for a text: what the killed one left is blanked before it types', n1);
  ok(n1.prop.join() === [POOL[2], 0x1006587].join(), 'and the note names the keys that are lent now, no old holder (a viewer may bind one of those next)', n1.prop);
  ok(n1.waits.length === 3 && Math.min(...n1.waits) >= GAP2, 'a key it took over from the killed one moves only after the gap: its last press may be that young', n1.waits);
  ok(n2.soon.length === 3 && Math.min(...n2.soon) < GAP2, 'RED CONTROL: a helper that takes them over as if nobody had typed on them moves them at once', n2.soon);
  ok(!n3.named, 'RED CONTROL: a note that names the new keys alone leaves one that is about to be blanked unnamed (killed there, nobody would give it back)', n3);
  ok(n4.prop.length === 6, 'RED CONTROL: a copy that leaves the note as it was names two keys that are nobody\'s any more', n4.prop);
  // a note that names a key which holds something else by now (a viewer's): the key stays, the note goes
  const X5 = freshX({ [POOL[0]]: [0x1009999, 0x1009999] }), s5 = readX(X5); writeX(X5, { ...s5, prop: [POOL[0], 0x1004e2d] });
  await sweepOver(X5);
  ok(readX(X5).log.length === 0 && readX(X5).prop === null, 'a key the note names that holds something else by now is never blanked, and the old note is removed', readX(X5).prop);
})());
side.push((async () => {
  // both typing at once: a viewer's keyboard table takes our keys away, or moves a key a character of the text was found on
  const table = async (file) => {
    const X = freshX(), h = drive(X, file ? { file } : {}); await h.next(); await h.ask({ text: '中é' });
    const s = readX(X); s.map = { ...STOCK, [POOL[0]]: [0x1009999, 0x1009999] }; writeX(X, s);
    const e = await h.ask({ end: true }); await h.ended; return { e, left: changed(X) };
  };
  const vt = await table(), vr = await table(mutPy(anchored(PY_SRC, ' for kc, (k, two) in mine.items() if r[kc][:2] == two}', ' for kc, (k, two) in mine.items()}', 'test-window-typist ⑤ blanked whatever it holds'), 'blind-blank'));
  ok(vt.e.ok === false && vt.e.moved === true && vt.left === `${POOL[0]}=1009999,1009999`, 'a viewer\'s table replaced the map: «moved», and the viewer\'s own key is never blanked', vt);
  ok(vr.left === '', 'RED CONTROL: a helper that blanks its keys whatever they hold by now takes the viewer\'s character away', vr);
  const X2 = freshX({ 8: [0x1004e2d, 0x1004e2d] }), g = drive(X2); await g.next();
  const a = await g.ask({ text: '中' }), touched = readX(X2).log.length;
  const s2 = readX(X2); s2.map['8'] = [0x1006587, 0x1006587]; writeX(X2, s2);
  const e2 = await g.ask({ end: true }); g.closed(); await g.ended;
  ok(a.ok && a.upto === 1 && touched === 0 && e2.moved === true, 'a character found on a key a viewer had bound: no second key is taken, and «moved» when the viewer moves it', { a, touched, e2 });
  // the same between two batches: nothing more is bound over a map that is no longer the one it left
  const between = async (file) => {
    const X = freshX(), h = drive(X, file ? { file } : {}); await h.next(); await h.ask({ text: CJK(20) });
    const s = readX(X); s.map = { ...STOCK }; s.log = []; writeX(X, s);
    const r = await h.ask({ next: true }), log = readX(X).log.length; h.closed(); await h.ended; return { r, log };
  };
  const b = await between(), br = await between(mutPy(anchored(PY_SRC, '    if "end" in q or not still:', '    if "end" in q:', 'test-window-typist ⑤ the map not looked at between two batches'), 'blind-between'));
  ok(b.r.ok === false && b.r.moved === true && b.log === 0, 'the map replaced between two batches: «moved», and not one key is bound for the next', b);
  ok(br.r.ok === true && br.log > 0, 'RED CONTROL: a helper that looks only at the end binds the next batch and the typing goes on', br);
})());

side.push((async () => {
  // ① THE TURN FIRST, THEN THE FOCUS (r16355 (2)), through the engine: two texts at once into two fields of one display, while a third text
  // is typed there. What the engine does before that wait is anybody's when it ends: a click, or the other text's own focus, has moved it
  const ENGINE = 'src/server/window-targets-engine.js', NAMES = ['One', 'Two'];
  // how many texts have asked for their turn on a display: `open` takes the place in the line before it answers anything
  const asked = {}, openTy = TY.open; TY.open = (o) => { const p = openTy(o); asked[o.xenv.DISPLAY] = (asked[o.xenv.DISPLAY] || 0) + 1; return p; };
  const fields = async (name, { WTX = WT, EN = require('../src/server/window-targets-engine.js') } = {}) => {
    const s = scene(name, { answers: [up(1), up(2), up(1)] }), say = (w) => fs.appendFileSync(s.at('order'), w + '\n');
    const rec = { id: 'da-two', label: 'Two fields', exec: 'x', state: 'ready', display: ':78', pids: { app: 4343, x: null, server: null, wm: null }, starts: {}, backend: 'xpra', startedAt: 1 };
    const node = (n, i) => ({ ref: `@e${i + 1}`, pid: 4343, path: [i], role: 'entry', name: n, actions: [], editable: false, states: ['editable', 'focusable'], bounds: { x: 1, y: 1 + 9 * i, w: 8, h: 4 } });   // editable by STATE alone: focused through the tree, then keys
    const snap = { apps: [], nodes: NAMES.map(node), census: { nodes: 2 }, unreadable: [], truncated: false, budget: 400, callTimeoutMs: 1, ms: 1, nodesPerSec: 1 };
    const wt = { ...WTX, probeInputBackends: async () => ({ rows: [], injection: { backend: 'xtest' }, ours: true }), displayGeometry: async () => ({ ok: true, w: 1920, h: 1200 }),
      snapshotTarget: async () => ({ ok: true, snapshot: snap, refs: WT.refTableOf(snap) }), probeA11y: async () => ({ ok: true, apps: 1 }), runHelper: async () => ({ ok: true, apps: [{ pid: 4343, name: 'Two fields', children: 2 }] }),
      focusNode: async ({ entry }) => { say(`focus:${entry.name}`); fs.writeFileSync(s.at('focus'), entry.name); return { ok: true, did: {} }; } };
    const E = EN.create({ keeper: { listApps: () => [rec], get: (id) => (id === rec.id ? rec : null), sessionPids: () => [4343], x11EnvFor: () => s.xenv, windows: async () => ({ ok: true, windows: [{ id: 9, title: 'Two fields', cls: 'app', x: 0, y: 0, w: 10, h: 10, mapped: true }] }) },
      dataDir: s.at('data'), env: () => ({}), activeSessions: new Map([['w-T', { agentToken: 'vsst_T', claudeSessionId: 'conv-two', backendSessionId: 'conv-two', backend: 'claude', name: 'typer', mode: 'chat' }]]),
      wt, bins: { ...s.bins, gdbus: null }, python: s.python, log: { warn() { }, log() { } }, procExe: () => null });
    const f = E.factsForToken('vsst_T'); E.grantReach(rec.id, { kind: 'session', id: 'w-T', name: 'typer' }); E.setShareMode(rec.id, 'tree'); E.attach(rec.id, f); await E.snapshot(rec.id, f);
    const ahead = await TY.open({ xenv: s.xenv, python: s.python, text: '字' });
    const type = (ref, t) => E.act(rec.id, f, { verb: 'type', ref, text: t }).then((r) => r.ok, (e) => e.code || String(e)), stands = (n) => until(() => asked[s.xenv.DISPLAY] === n, 20000);
    const one = type('@e1', 'é中'), inLine = [await stands(2)], other = type('@e2', '文'); inLine.push(await stands(3));   // each waits in the line now, in this order (the red ones have focused their fields)
    await ahead.end(); const ok2 = await Promise.all([one, other]);
    E.shutdown();
    return { said: ok2.join(), waited: inLine.join(), order: s.order(), into: text(s.at('into')).split('\x1e').filter(Boolean).join(' | ') };
  };
  const E_SRC = SRC(ENGINE), LOOP = '      if (aim && !out.at) await aim();\n';
  const early = anchored(anchored(E_SRC, ' signal, aim, python }));\n', ' signal, python }));\n', 'test-window-typist ① the engine\'s aim not handed on'), '        held(); // a lease lost from here on', '        await aim(); held(); // a lease lost from here on', 'test-window-typist ① the engine\'s aim before the wait');
  const soon = anchored(anchored(WT_SRC, LOOP, '', 'test-window-typist ① no aim at the turn'), BIND, '  if (aim) await aim();\n' + BIND, 'test-window-typist ① the aim before the line');
  const [c, re, rw] = await Promise.all([fields('fields'), fields('red-fields-engine', { EN: MUT.load(ENGINE, early, 'aim-early') }), fields('red-fields-road', { WTX: MUT.load('src/window-targets.js', soon, 'aim-before-line') })]);
  ok(c.said === 'true,true' && c.waited === 'true,true' && c.order === 'born text end text focus:One type end text focus:Two type end' && c.into === 'One é中 | Two 文', 'two texts at once into two fields, behind a third: each has its turn first, then its field is focused, then its keys: each lands in its own', c);
  ok([re, rw].every((x) => x.said === 'true,true' && x.waited === 'true,true' && /^born text focus:One focus:Two end text type end text type end$/.test(x.order) && x.into === 'Two é中 | Two 文'), 'RED CONTROL: focused before the wait (in the engine, or in the keys road), both texts land in one field and each answers ok', { re, rw });

  // the keys road alone: asked once, before the first of several batches; what it throws goes to the caller with nothing typed and the
  // keys given back; a lease lost while it looks; a plain ASCII text is asked too
  const road = async (name, answers, t, aim, signal = null) => { const s = scene(name, { answers }), say = () => fs.appendFileSync(s.at('order'), 'aim\n'); let r = null; try { r = await WT.injectType({ ...s.ask(), text: t, signal, aim: async () => { say(); if (aim) await aim(); } }); } catch (e) { r = { threw: e.code }; } return { r, order: s.order() }; };
  const ac = new AbortController(), cut = () => ac.abort('the lease went'), lost = () => { throw Object.assign(new Error('the lease went'), { code: 'not_exposed' }); };
  const [two, thrown, gone, plain, plainGone] = [await road('aim-batches', [up(3), up(7)], T1), await road('aim-throws', [up(7)], T1, lost), await road('aim-cancelled', [up(7)], T1, cut, ac.signal), await road('aim-plain', [], 'plain'), await road('aim-plain-cancelled', [], 'plain', () => { }, AbortSignal.abort('the lease went'))];
  ok(two.r.ok && two.order === 'born text aim type next type end' && plain.r.ok && plain.order === 'aim type', 'that last look is asked ONCE, before the first key: of several batches too, and of a plain text', { two, plain });
  ok(thrown.r.threw === 'not_exposed' && thrown.order === 'born text aim end', 'what it refuses is the answer: nothing is typed, the keys are given back', thrown);
  ok([gone, plainGone].every((x) => x.r.cancelled === true && x.r.partial === false && !/type/.test(x.order)) && gone.order === 'born text aim end', 'a lease lost while it looks: nothing is typed, and the answer says so', { gone, plainGone });
})());
side.push((async () => {
  const T = 'ab' + CJK(20) + 'É “z”';
  const missing = (s) => s.parts().map((part, i) => [...part].filter((ch) => ch.codePointAt(0) > 0x9f && !Object.values(s.maps()[i]).some((row) => row[0] === symOf(ch))).length);
  const s = scene('together');
  const r = await WT.injectTypeStdin({ ...s.ask(), python: 'python3', text: T });   // the vault road: its hold is the shorter one
  ok(r.ok && s.parts().join('') === T && s.parts().length === 2 && missing(s).join() === '0,0', 'a typing with the real helper: two runs, and no character of either missing on the map at its start', { r, parts: s.parts().length, missing: missing(s) });
  ok(await until(() => changed(s.at('X.json')) === '' && readX(s.at('X.json')).prop === null), 'and the display\'s map is what it was once the hold is over', changed(s.at('X.json')));
  const c = scene('red-together');
  const CUT = anchored(WT_SRC, BIND, "  const job = { ok: false, why: 'cut again', end: async () => {} };\n", 'test-window-typist ⑥ the binding cut');
  const rc = await MUT.load('src/window-targets.js', CUT, 'no-bind-again').injectTypeStdin({ ...c.ask(), python: 'python3', text: T });
  ok(rc.ok && missing(c).join() === '23', 'RED CONTROL: with the binding cut the program starts with every one of them missing (it binds and blanks one at a time)', missing(c));
})());

await Promise.all(side);

console.log('⑦ THE WORDS — what an agent reads of a text typed as keys');
{
  const cli = SRC('data/bin/vibespace-window'), manual = SRC('docs/agent/window-manual.md').replace(/\s+/g, ' '), usage = cli.replace(/\s+/g, ' ');
  const hold = `more than ${TY.HOLD_MS / 1000} s`, says = (t, list) => list.filter((w) => !t.includes(w));
  const miss = { answer: says(cli, ['`sent ${r.did.chars} character(s) as keys', ' again to read what landed (sent, not read back)`']), usage: says(usage, ['ok = sent, not read back', `a window that stands still ${hold}`]),
    manual: says(manual, ['is **sent, not read back**', `a window that stands still for **${hold}**`, `more than ${TY.SPARE_KEYCODES.length} different such characters`, `more than ${TY.GAP_MS / 1000} s late`, `one text may take ${WT.TEXT_WITHIN_MS / 1000} s`, 'takes the keyboard while a text is being typed', '`did.keys`', '`bound-first`', '`one-by-one`', F.UNPREPARED]) };
  ok(Object.values(miss).every((m) => m.length === 0), 'the tool\'s answer and its usage say «sent, not read back» and the hold by its number; the manual says every limit by its number, and names the field of the JSON answer', miss);
}
for (const r of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 23, label: 'test-window-typist: ' })) ok(r.pass, r.name, r.detail);
report();
