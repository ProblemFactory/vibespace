#!/usr/bin/env node
// test-window-press — WHAT A PRESS ON A WINDOW MAY COST (lane bl-storage, «the page follows the hand»). Which window is in front is a class on
// its frame. A style rule that hangs on that class and ENDS in a part with no class, id or tag («> :not(.window-title)») gives the browser
// nothing to look for: it restyles everything inside the window, at every press, a long chat too. Two such rules of the phone's head reached
// every computer: one stands under «landscape», one under no screen condition. They name a title bar's parts now, so both halves are held here:
//   ① no rule on a mark that changes with a press ends in such a part, wherever a computer's screen reads it (a phone's own conditions are let be:
//     there the window that comes to the front is drawn anew anyway). RED: the two rules as they were
//   ② the names in the two rules ARE the parts that the code puts into a title bar, read out of the code. RED: a part nobody wrote into the rules
// The cost itself is measured in a browser: scripts/test-window-press-chrome.mjs. Run: node scripts/test-window-press.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { checker } from './lib/check.mjs';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), J = JSON.stringify;
const { ok, report } = checker();
const CSS = read('public/style.css');
/** the classes that a press on a window puts on frames or takes off them (window.js focusWindow) */
const MARKS = ['window-active', 'highlight-subtle', 'highlight-strong'];

/** cut at `at` where no bracket is open */
const cut = (s, at) => { const out = []; let deep = 0, one = ''; for (const c of s) { if (c === '(' || c === '[') deep++; else if (c === ')' || c === ']') deep--; if (!deep && at.includes(c)) { out.push(one); one = ''; } else one += c; } out.push(one); return out.map((x) => x.trim()).filter(Boolean); };
/** every rule of a sheet: { sel, under: the conditions it stands under, line } */
const rulesOf = (css) => { const s = css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')), out = [], open = []; let from = 0;
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === ';') { from = i + 1; continue; } if (c === '{') { const head = s.slice(from, i).trim(); if (!head.startsWith('@')) out.push({ sel: head, under: open.filter((h) => h.startsWith('@')), line: css.slice(0, i).split('\n').length }); open.push(head); from = i + 1; } else if (c === '}') { open.pop(); from = i + 1; } }
  return out; };
/** what is left of a compound that a browser can look an element up by: `:not()` and `:has()` say what it is not, `:is()` is each of its own */
const named = (part) => { let s = '', i = 0; while (i < part.length) { const m = /^:(not|has|is|where)\(/.exec(part.slice(i)); if (!m) { s += part[i++]; continue; } let deep = 0, j = i + m[0].length - 1; do { if (part[j] === '(') deep++; if (part[j] === ')') deep--; j++; } while (deep); const own = part.slice(i + m[0].length, j - 1); i = j; if ((m[1] === 'is' || m[1] === 'where') && cut(own, ',').every((x) => named(cut(x, ' >+~').at(-1)))) return true; } return /[.#][\w-]/.test(s) || /^[a-z]/i.test(s); };
const PHONE = /max-width:\s*768px/;   // the phone layout's own condition (window.js _mobileLayout)
/** → the rules on a mark that end in a part no element can be looked up by, on a computer's screen */
const endless = (css) => rulesOf(css).filter((r) => !r.under.some((u) => PHONE.test(u))).flatMap((r) => cut(r.sel, ',').map((sel) => ({ sel, line: r.line, parts: cut(sel, ' >+~') }))).filter(({ parts }) => MARKS.some((m) => parts.some((p) => new RegExp(`\\.${m}(?![\\w-])`).test(p))) && !named(parts.at(-1))).map(({ sel, line }) => `${line} ${sel}`);

console.log('① A RULE ON THE FRONT WINDOW\'S MARK SAYS WHAT IT IS ABOUT');
const LANDSCAPE = /  html\[data-vc="regular"\] \.window\.window-active > \.window-titlebar > (:is\([^)]*\)) \{ display: none !important; \}\n/, COLUMN = /html\[data-vc="compact"\]\[data-sidecol\] \.window\.window-active > \.window-titlebar > (:is\([^)]*\)):not\(\.tab-bar-tabs\) \{ display: none !important; \}/;
const one = LANDSCAPE.exec(CSS), two = COLUMN.exec(CSS), all = rulesOf(CSS), onMark = all.filter((r) => MARKS.some((m) => r.sel.includes('.' + m))).length;
ok(all.length > 5000 && onMark > 25, `the sheet is read: ${all.length} rules, ${onMark} of them on a mark of the front window`);
ok(!!one && !!two, 'the two heads of the phone name the parts they hide');
const bad = endless(CSS); ok(bad.length === 0, 'none of them, on a computer\'s screen, ends in a part without a class, an id or a tag', bad);
const was = anchored(anchored(CSS, one?.[1] || '\0', ':not(.window-title)', 'the landscape head as it was'), two?.[1] || '\0', ':not(.window-title)', 'the column\'s head as it was'), red = endless(was);
ok(red.length === 2 && red.every((r) => r.endsWith(':not(.window-title)') || r.endsWith(':not(.window-title):not(.tab-bar-tabs)')), 'RED: the two rules as they were are both named', red);
ok(endless('.window.window-active > * { color: red }').length === 1 && endless('.window.window-active :is(.a, :not(.b)) { color: red }').length === 1 && endless('@media (max-width: 768px) { .window.window-active > * { color: red } }').length === 0 && endless('.window.window-active :is(.a, div) { color: red } .window.window-active > .b:not(.c) { color: red } .chat > * { color: red }').length === 0, 'the reader itself: «*» and a list with one nameless part are named; a phone\'s own rule, a list of names and a rule on no mark are not');

console.log('② THE NAMES IN THEM ARE THE PARTS OF A TITLE BAR');
const LIB = ['window.js', 'tab-group.js', 'phone-split-view.js'].map((f) => [f, read('src/lib/' + f)]);
/** the parts the code puts into a title bar: those made with it, those laid before its buttons, and those it looks for as its children */
const partsOf = (files) => { const out = new Set(); let doors = 0; const add = (c) => { if (c) out.add(c); };
  for (const [, src] of files) {
    for (const m of src.matchAll(/titleBar\.(?:append|prepend|appendChild|insertBefore)\(([^)]*)\)/g)) { doors++; for (const name of m[1].split(',').map((x) => x.trim()).filter((x) => /^\w+$/.test(x))) { const made = [...src.slice(0, m.index).matchAll(new RegExp(`\\b${name}\\.className = '([\\w-]+)`, 'g'))].at(-1); if (made) add(made[1]); } }
    for (const m of src.matchAll(/titleBar\??\.querySelector\((['"`]):scope > \.([\w-]+)/g)) add(m[2]);
    for (const m of src.matchAll(/:scope > \.window-titlebar > \.([\w-]+)/g)) add(m[1]);
  } return { parts: [...out].sort(), doors }; };
const own = partsOf(LIB), listed = (m) => [...(m?.[1] || '').matchAll(/\.([\w-]+)/g)].map((x) => x[1]).sort(), but = (list, ...no) => list.filter((x) => !no.includes(x));
ok(own.doors === 3 && own.parts.includes('window-title') && own.parts.length >= 9, `the code puts ${own.parts.length} kinds of part into a title bar`, own);
ok(J(listed(one)) === J(but(own.parts, 'window-title')), 'the landscape head hides each of them but the title', { listed: listed(one), parts: own.parts });
ok(J(listed(two)) === J(but(own.parts, 'window-title', 'tab-bar-tabs')), 'the column\'s head hides each but the title and the tabs', { listed: listed(two), parts: own.parts });
const more = partsOf([...LIB, ['new.js', "const el = win.titleBar.querySelector(':scope > .win-new-mark');"]]);
ok(J(listed(one)) !== J(but(more.parts, 'window-title')) && more.parts.includes('win-new-mark'), 'RED: a new part of a title bar that the rules do not name is found out', more.parts);
// no other file lays a part into a title bar itself (a part inside its buttons' box is that box's)
const others = fs.readdirSync(path.join(REPO, 'src/lib')).filter((f) => f.endsWith('.js') && !LIB.some(([n]) => n === f)).filter((f) => /titleBar\??\.(append|prepend|appendChild|insertBefore)\(/.test(read('src/lib/' + f)));
ok(others.length === 0, 'and no other file of the page lays one there', others);
report();
