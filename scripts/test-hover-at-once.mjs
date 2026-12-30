#!/usr/bin/env node
// lane bl-design (主开发 r19463 / the plan's unit 10): THE LOOK UNDER THE POINTER COMES AT ONCE AND FADES WHEN IT LEAVES, AND EACH FADE NAMES WHAT IT MOVES.
//   ① no sheet and no script starts a fade of «all»: the one shared value (style.css `--moves`) names its properties, whatever moves another one
//      names it beside its own time. A switch of desktops changes `visibility`: a fade of «all» made one of it in every button of every window
//   ② every rule for the pointer that changes what its subject fades is in the ONE place (style.css «THE LOOK UNDER THE POINTER COMES AT ONCE»);
//      a thing that only slides (an arrow that turns) is not: under a resting pointer it would jump
//   ③ no name there without such a rule
//   RED CONTROLS: a fade of «all», in a sheet (marked important, by its longhand, behind another one) and in a script; a new look that nobody named; a
//      name left behind
// What a person sees of it, in the browser: test-page-at-rest-chrome ④.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { cssRules, selectorList, lastCompound } from './lib/css-rules.mjs';
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), read = (f) => fs.readFileSync(path.join(repo, f), 'utf8');
const SHEETS = fs.readdirSync(path.join(repo, 'public')).filter((f) => f.endsWith('.css')).sort().map((f) => [f, read('public/' + f)]);
const partsOf = (c) => new Set(c.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '').match(/::[\w-]+|\.[\w-]+|#[\w-]+/g) || []);
const within = (a, b) => a.size > 0 && [...a].every((x) => b.has(x));
const saidIn = (body, prop) => [...body.matchAll(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, 'g'))].map((m) => m[1].replace(/\s*!important\s*$/, '').trim());
/** every fade a rule states: its shorthands, each of them, and the properties of its longhand; a duration with no property beside it moves all */
const fadesOf = (body) => { const short = saidIn(body, 'transition').filter((v) => v !== 'none').flatMap(itemsOf), long = saidIn(body, 'transition-property').filter((v) => v !== 'none').flatMap(itemsOf).map((x) => x + ' 0s'); return short.length || long.length || !saidIn(body, 'transition-duration').some((v) => !/^0(?:\.0+)?m?s$|^0?\.01ms$/.test(v)) ? [...short, ...long] : ['all']; };
/** what a list of declarations changes, by the names a fade uses */
const LONG = { background: ['background-color'], border: ['border-color'], 'border-left-color': ['border-color'], 'border-top-color': ['border-color'], 'border-bottom-color': ['border-color'], outline: ['outline-color'] };
const props = (list) => new Set(list.flatMap((p) => LONG[p] || [p]));
const itemsOf = (v) => { const out = []; let d = 0, cur = ''; for (const ch of v) { if (ch === '(') d++; else if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };
const NAMED = /^(?:color|background|background-color|border|border-color|border-left-color|outline-color|opacity|transform|box-shadow|filter|width|height|min-width|max-height|left|right|top|bottom|margin|margin-left|padding|flex-basis|grid-template-rows|stroke|stroke-dashoffset|fill|fill-opacity|clip-path|inset|gap|rotate|scale|translate|visibility)\s/;
function census(sheets) {
  const rules = sheets.flatMap(([f, text]) => cssRules(text, f)), moving = [], looks = [];
  const shared = itemsOf((/--moves:\s*([^;]+);/.exec((sheets.find(([f]) => f === 'style.css') || [])[1] || '') || [])[1] || '').map((x) => x.split(/\s/)[0]);
  const unnamed = rules.flatMap((r) => fadesOf(r.body).filter((x) => x !== 'var(--moves)' && !NAMED.test(x + ' ')).map((x) => `${r.file}: ${r.sel.slice(0, 80)} — ${x}`));
  for (const r of rules) if (fadesOf(r.body).length) for (const s of selectorList(r.sel)) moving.push({ parts: partsOf(lastCompound(s)), props: props(fadesOf(r.body).flatMap((x) => (x === 'var(--moves)' ? shared : [x.split(/\s/)[0]]))) });
  const one = rules.filter((r) => r.sel.startsWith(':is(') && /transition-duration: 0s/.test(r.body)), kids = one.flatMap((r) => selectorList(r.sel).filter((s) => !s.startsWith(':is('))), lit = one.flatMap((r) => selectorList(r.sel).filter((s) => s.startsWith(':is(')).flatMap((s) => selectorList(s.slice(4, s.lastIndexOf(')')))));
  for (const r of rules) if (!one.includes(r)) for (const s of selectorList(r.sel)) if (/:hover/.test(s) && r.body) { const c = lastCompound(s), p = partsOf(c), changes = props([...r.body.matchAll(/(?:^|;)\s*([a-z-]+)\s*:/g)].map((m) => m[1])); if (moving.some((m) => within(m.parts, p) && [...changes].some((x) => m.props.has(x) || m.props.has('all')))) looks.push({ file: r.file, sel: s, self: /:hover/.test(c.replace(/::[\w-]+$/, '')) && !/::/.test(c), parts: p }); }
  const names = (l) => (l.self && lit.some((x) => within(partsOf(x), l.parts))) || kids.includes(l.sel);
  return { rules, looks, lit, kids, unnamed, late: looks.filter((l) => !names(l)).map((l) => `${l.file}: ${l.sel}`), idle: [...lit.filter((x) => !looks.some((l) => l.self && within(partsOf(x), l.parts))), ...kids.filter((k) => !looks.some((l) => l.sel === k))] };
}
const now = census(SHEETS), LIB = fs.readdirSync(path.join(repo, 'src/lib')).filter((f) => f.endsWith('.js') && !f.startsWith('i18n-')).map((f) => [f, read('src/lib/' + f)]);
const inScripts = (texts) => texts.flatMap(([f, s]) => [...s.matchAll(/transition(?:-property)?\s*(?:[:=]|['"`]\s*,)\s*['"`]?([^;'"`\n]{1,160})/gi)].flatMap((m) => itemsOf(m[1]).filter((x) => /^(?:all\b|var\(--transition\)|\.?\d+(?:\.\d+)?m?s\b)/.test(x)).map((x) => `${f}: ${x}`)));
ok(now.looks.length > 80 && now.lit.length > 60, '① the sheets are read: the rules for the pointer whose subject fades, and the one place', { looks: now.looks.length, lit: now.lit.length, kids: now.kids.length });
ok(now.unnamed.length === 0 && inScripts(LIB).length === 0, '① every fade names what it moves, in the sheets and in the scripts', [...now.unnamed, ...inScripts(LIB)]);
const moves = /--moves:\s*([^;]+);/.exec(read('public/style.css').replace(/\/\*[\s\S]*?\*\//g, '')); ok(!!moves && itemsOf(moves[1]).length === 7 && itemsOf(moves[1]).every((x) => /^(?:color|background-color|border-color|opacity|transform|box-shadow|filter) var\(--transition\)$/.test(x)), '① the shared value: seven properties by name, all of the one length, none of them `visibility`', moves && moves[1]);
ok(now.late.length === 0, '② what the pointer lights comes at once, wherever a fade stands under it', now.late);
ok(now.idle.length === 0, '③ no name in the one place without its rule', now.idle);
const plant = (css) => census([...SHEETS, ['planted.css', css]]);
const REDS = ['.a { transition: all var(--transition); }', '.a { transition: 0.2s; }', '.a { transition: all .2s !important; }', '.a { transition: opacity .2s; transition: all .2s; }', '.a { transition-property: all; }', '.a { transition-duration: .2s; }', '.a { transition: opacity .2s, all .3s; }'].map((css) => plant(css).unnamed.length);
const BY = ["el.style.transition = 'all .2s';", "el.style.transition = 'opacity .2s, all .3s';", "el.style.setProperty('transition', 'all .2s');", 'const h = `transition:.2s`;'].map((js) => inScripts([['p.js', js]]).length);
ok(REDS.every((n) => n === 1) && BY.every((n) => n === 1), 'RED CONTROL: a fade of «all», one with a time alone, one marked important, one behind another, one by its longhands, one behind a comma; four by a script', { REDS, BY });
ok(plant('.a-new-arrow { transition: transform .1s; } .a-new-arrow:hover { color: red; }').late.length === 0, '② an arrow that only turns is no look under the pointer');
ok(plant('.a-new-row { transition: var(--moves); } .a-new-row:hover { color: red; }').late.join() === 'planted.css: .a-new-row:hover' && plant('.a-new-box .bit { transition: opacity .1s; } .a-new-box:hover .bit { opacity: 1; }').late.join() === 'planted.css: .a-new-box:hover .bit', 'RED CONTROL: a new look with a fade that nobody named, lit itself or inside something that is');
ok(census(SHEETS.map(([f, s]) => [f, s.replace('.chat-run-bar-btn):hover', '.chat-run-bar-btn, .long-gone):hover')])).idle.join() === '.long-gone', 'RED CONTROL: a name left behind');
report();
