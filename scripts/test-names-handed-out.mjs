#!/usr/bin/env node
// A NAME THAT ONE FILE READS OFF ANOTHER IS ONE THAT THE OTHER HANDS OUT (主开发 r19142). The third commit of row B-9a0f asked `O.marksUnread()` of src/server/conversation-ops.js, where that function stood and was not in the exports: in the product every Restart of a Codex terminal that nobody had written in
// would have ended the terminal and begun nothing. No parser says it, two readers passed over it, and a suite finds it only where it presses that very button. Here every such read of the product is held against what that module hands out, by parse alone (scripts/lib/names-handed-out.mjs).
//   ① the table: each way to read a name, each way to hand one out · ② today's line without its word: red · ③ the product · ④ by name what cannot be judged: a module whose exports are put together as it runs
import { anchored } from './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { judge } from './lib/names-handed-out.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), { ok, report } = checker({ whole: true }), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log('— ① THE TABLE');
{
  const over = (files) => judge({ files: Object.keys(files), read: (f) => files[f] }), M = 'function a() {}\nfunction b() {}\n', out = (exp, use) => { const r = over({ 'src/m.js': M + exp, 'src/u.js': use }); return [r.finds.map((x) => `${x.name} ${x.how}`), [...r.open.values()].map((x) => x.why)]; };
  const HAS = 'module.exports = { a };', NO = [['b called'], []], YES = [[], []], TABLE = [
    ['read off a name', HAS, "const M = require('./m.js'); M.a(); M.b();", NO], ['…inside a function alone', HAS, "function f() { const M = require('./m'); return M.b(); }", NO], ['read off the require itself', HAS, "require('./m.js').b();", NO],
    ['by a function that brings it', HAS, "const M = () => require('./m.js'); M().a(); M().b();", NO], ['taken apart', HAS, "const { a, b } = require('./m.js');", [['b taken apart'], []]], ['taken apart off a name', HAS, "const M = require('./m.js'); const { b } = M;", [['b taken apart'], []]],
    ['imported by a page\'s file', HAS, "import { a, b } from './m.js';", [['b imported'], []]], ['…or whole', HAS, "import * as M from './m.js'; M.b();", NO], ['asked for its kind first', HAS, "const M = require('./m.js'); if (typeof M.b === 'function') M.a();", [['b asked for its kind'], []]], ['called where it is there', HAS, "const M = require('./m.js'); M.b?.();", [['b called if it is there'], []]],
    ['another thing of that name', HAS, "const M = require('./m.js'); function f(M) { M.b(); } { const M = {}; M.b(); }", YES], ['laid on it, not read', HAS, "const M = require('./m.js'); M.b = 1;", YES],
    ['handed out by name', 'module.exports = { a, b };', "require('./m.js').b();", YES], ['…one at a time', 'exports.a = a; module.exports.b = b;', "require('./m.js').b();", YES], ['…laid on behind', 'module.exports = { a };\nObject.assign(module.exports, { b });', "require('./m.js').b();", YES],
    ['a spread of an object of its own', 'const more = { b };\nmodule.exports = { a, ...more };', "require('./m.js').b();", YES], ['…of what a function of its own returns', 'function make() { const x = { b }; return x; }\nconst more = make();\nmodule.exports = { a, ...more };', "require('./m.js').b();", YES], ['a name for the whole', 'const api = { a };\napi.b = b;\nmodule.exports = Object.freeze(api);', "require('./m.js').b();", YES],
    ['…and what is not in it', 'const api = { a };\nmodule.exports = api;', "require('./m.js').b();", NO], ['a function with names of its own', 'module.exports = a;\na.b = b;', "const m = require('./m.js'); m.b(); m.c();", [['c called'], []]],
    ['put together as it runs', 'const x = {};\nfor (const k of [\'a\', \'b\']) x[k] = 1;\nmodule.exports = Object.fromEntries(Object.entries(x));', "require('./m.js').b();", [[], ['put together as it runs']]], ['a name put together', 'module.exports = { a, [\'b\' + 1]: b };', "require('./m.js').b1();", [[], ['a name put together']]],
  ], bad = TABLE.map(([what, exp, use, want]) => [what, out(exp, use), want]).filter(([, got, want]) => !same(got, want));
  ok(!bad.length, `${TABLE.length} cases: each way to read a name off a module, each way to hand one out, and what nobody can tell without running it`, bad);
  const chain = over({ 'src/m.js': M + HAS, 'src/n.js': "module.exports = require('./m.js');", 'src/p.js': "export * from './q.js';\nexport function c() {}", 'src/q.js': 'export const d = 1;', 'src/u.js': "const { a, b } = require('./n.js');", 'src/v.js': "import { c, d, e } from './p.js';" });
  ok(same(chain.finds.map((x) => `${x.name} ${x.of}`), ['b src/n.js', 'e src/p.js']), 'a module handed on whole is judged by the one it hands on, one of a page\'s by what it exports and passes on', chain.finds);
}

console.log('— ② TODAY\'S LINE WITHOUT ITS WORD');
{
  const OPS = 'src/server/conversation-ops.js', MADE = 'src/ws-create.js', without = judge({ files: [OPS, MADE], read: (f) => (f === OPS ? anchored(read(f), 'startAsOf, marksUnread, outAlong,', 'startAsOf, outAlong,', 'the word taken out') : read(f)) });
  ok(without.finds.some((x) => x.of === OPS && x.name === 'marksUnread' && x.at.startsWith('src/ws-create.js:') && x.how === 'called'), 'RED: with that word gone from the list of what conversation-ops hands out, the create\'s call of it is named, by its file and line', without.finds.filter((x) => x.of === OPS));
}

console.log('— ③ THE PRODUCT');
const LISTED = ['server.js']; (function walk(d) { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const f = `${d}/${e.name}`; if (e.isDirectory()) { if (e.name !== 'node_modules') walk(f); } else if (/\.[cm]?js$/.test(e.name)) LISTED.push(f); } })('src');
for (const f of fs.readdirSync(path.join(REPO, 'data/bin'))) if (/\.[cm]?js$/.test(f)) LISTED.push(`data/bin/${f}`);
const all = judge({ files: LISTED, read });
ok(!all.unparsed.length && LISTED.length > 1000 && all.reads > 10000, `${LISTED.length} files of the hub and of the page, ${all.reads} reads of a name off one of ours`, all.unparsed);
ok(!all.finds.length, 'each name is one that its module hands out', all.finds.map((x) => `${x.at} ${x.name} (${x.how}) of ${x.of}`));

console.log('— ④ WHAT CANNOT BE JUDGED');
{
  /** module → why nobody can tell without running it. A name read off one of these that it does not hand out by name is no find here */
  const OPEN = {};
  const got = Object.fromEntries([...all.open].sort().map(([f, o]) => [f, o.why])); ok(same(got, OPEN), `${Object.keys(OPEN).length} modules put their exports together as they run: each stands here by name, and a new one is a line of this table`, [...all.open].map(([f, o]) => `${f}: ${o.why}: ${o.reads.length} reads, ${o.reads.slice(0, 6).join(' · ')}`));
}
report();
