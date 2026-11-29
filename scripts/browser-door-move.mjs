#!/usr/bin/env node
// THE MOVE THROUGH THE BROWSER DOOR (主开发 r5701 (2), lane bl-tests-chrome, 2026-11-28). A TOOL beside the census
// (scripts/browser-door-census.mjs), re-runnable, applied by the integrator's word alone as the FIRST pick of the train after
// .424 — never a pick of a lane's unit (230 suites while forty lanes edit suites). For every file the census reads OUTSIDE
// the door it either MOVES the file — each of its launches through the door's launcher, each of its waits handed the launch's
// child — or LEAVES it, with its reason, on the one-way list (a later slice moves it by hand). Every edit is read from the
// parse tree (acorn), never from a spelling:
//   1. THE LAUNCH: a call of `spawn` (its own name, an import alias, `<module>.spawn`) whose argv names the DevTools port switch
//      becomes `launchChrome(` — the same arguments, the same child back (the launcher keeps its stderr and stamps its spawn).
//      Left: a spawnSync / execFile launch (no child back), a WRAPPED launch (its program is a shell or a limit wrapper: the store
//      census reads such a launch only through its spawner), an argv the census cannot read, a launch whose child is no named
//      variable (the waiter could not be handed it).
//   2. THE WAIT, paired with the launch whose port expression it asks (the same source text), in the launch's scope and after it:
//      `child` — already handed (nothing more); `door` — `child: <var>` added to its options; an own PAGE loop of the canonical
//      form (`for (let i = 0; i < N && !X; i++) { try { X = (await (await fetch(<url>/json)).json()).find((t) => t.type === 'page');
//      } catch { } if (!X) await sleep(M); }`) → `X = await waitPageTarget(<port>, { polls: N, everyMs: M, child: <var> });`; an
//      `until(async () => <that find>, T, M)` → `waitPageTarget(<port>, { polls: ⌈T / M⌉, everyMs: M, child })`; an own BROWSER
//      loop (`for (let i = 0; i < N; i++) { try { await (await fetch(<url>)).json(); break; } catch { await sleep(M); } }`) →
//      `await waitBrowserTarget(<port>, { polls: N, everyMs: M, child: <var> });`. Any other wait LEAVES the file, said by form.
//   3. THE IMPORT: the names the edits use join the file's own import of './cdp-page-target.mjs', or ride the end of its last
//      import line — NO LINE MOVES (a multi-line loop's replacement keeps its line count with empty lines).
//   4. IT PROVES ITSELF over every file it would write: the line count unchanged, the new text parses, the census reads it
//      THROUGH (no launch outside), a second plan over it plans nothing. A file that fails is LEFT by name; nothing is written
//      unless every planned file stands; --apply writes them (a temp, then a rename) and lowers the list to what is left.
// Run: node scripts/browser-door-move.mjs --dry-run   (prints, for each suite, moved or left with its reason; writes nothing)
//      node scripts/browser-door-move.mjs --apply     (the integrator's: writes the moved files and the lowered list)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { census, readingOf, readList, LIST_FILE, PORT_SWITCH } from './browser-door-census.mjs';

const kidsOf = (n) => { const out = []; for (const k of Object.keys(n)) { if (k === 'loc' || k === 'start' || k === 'end') continue; const v = n[k]; if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') out.push(x); } else if (v && typeof v.type === 'string') out.push(v); } return out; };
const walk = (n, f, up = []) => { if (!n || typeof n.type !== 'string') return; f(n, up); const next = [...up, n]; for (const k of kidsOf(n)) walk(k, f, next); };
const FNS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);
const SLEEPS = /^(sleep|delay|pause|nap|wait)$/;
/** THE FENCE (主开发 r6023 (2)), by fixed strings: a suite that reads ITS OWN BROWSER before it is ready ON PURPOSE (a leg about its
 *  DevTools endpoint refused or not yet open, a start raced against the browser by design) — awaiting the browser's start at its launch
 *  would turn that scene into another one. The words name the browser's own endpoint (DevTools / CDP / its /json) beside a refusal or a
 *  «not yet», or the browser's start itself: a dialog, a card, a tab's socket or a product port that is «not open» is NOT the browser's
 *  start (the first dry run's ten fences were all such words, each read by hand). A suite they name is left out and NAMED, read by hand */
// (the second dry run fenced three more: a CDP METHOD refused by the product's mediation, a Fetch.failRequest with ConnectionRefused, a
// «CDP verb is refused» — words about CDP calls, not about the browser's endpoint before it is up: the words below name the ENDPOINT;
// the fourth fenced a product launch's failure words, «cannot open display» read as «not open»: «not» is a word of its own)
export const PRE_READY = /(?:DevTools (?:endpoint|port)|DevToolsActivePort|\/json(?:\/version|\/list)?\b)[^\n]{0,80}?(?:ECONNREFUSED|\bnot (?:yet )?(?:open|up|listening|ready))|(?:ECONNREFUSED|\bnot (?:yet )?(?:open|up|listening|ready))[^\n]{0,80}?(?:DevTools (?:endpoint|port)|\/json\b)|before (?:the|its) (?:browser|chrome)(?:'s start)? (?:is )?(?:ready|up|answers|starts)|raced? (?:against|with) (?:the|its) (?:browser|chrome)/i;
const num = (n) => (n && n.type === 'Literal' && typeof n.value === 'number' ? n.value : null);
const isId = (n, name) => !!n && n.type === 'Identifier' && (name === undefined || n.name === name);
const isPagePred = (fn) => {
  if (!fn || (fn.type !== 'ArrowFunctionExpression' && fn.type !== 'FunctionExpression') || fn.params.length !== 1 || !isId(fn.params[0])) return false;
  const b = fn.body.type === 'BlockStatement' ? (fn.body.body.length === 1 && fn.body.body[0].type === 'ReturnStatement' ? fn.body.body[0].argument : null) : fn.body;
  const p = fn.params[0].name;
  const side = (x) => x && x.type === 'MemberExpression' && !x.computed && isId(x.object, p) && isId(x.property, 'type');
  const lit = (x) => x && x.type === 'Literal' && x.value === 'page';
  return !!b && b.type === 'BinaryExpression' && (b.operator === '===' || b.operator === '==') && ((side(b.left) && lit(b.right)) || (side(b.right) && lit(b.left)));
};

/** the port expression a DevTools URL asks — `http://127.0.0.1:${P}/json…` (a template) → { port: source text, path } */
function urlPort(n, src) {
  if (!n || n.type !== 'TemplateLiteral' || n.expressions.length !== 1) return null;
  const a = n.quasis[0].value.cooked, b = n.quasis[1].value.cooked;
  if (!/^http:\/\/(127\.0\.0\.1|localhost):$/.test(a) || !/^\/json(\/list|\/version)?\/?$/.test(b)) return null;
  return { port: src.slice(n.expressions[0].start, n.expressions[0].end), path: b };
}
/** the one fetch(<devtools url>) call under `n` → its urlPort, or null when none or more than one */
function fetchPortIn(n, src) {
  const found = [];
  walk(n, (c) => { if (c.type === 'CallExpression' && isId(c.callee, 'fetch') && c.arguments.length >= 1) { const u = urlPort(c.arguments[0], src); found.push(u); } });
  return found.length === 1 ? found[0] : null;
}
/** E = `(<…fetch…>).find(<page predicate>)` → its urlPort */
function pageFind(e, src) {
  if (!e || e.type !== 'CallExpression' || e.callee.type !== 'MemberExpression' || !isId(e.callee.property, 'find') || e.arguments.length !== 1 || !isPagePred(e.arguments[0])) return null;
  const u = fetchPortIn(e.callee.object, src);
  return u && u.path.startsWith('/json') && !u.path.startsWith('/json/version') ? u : null;
}

/** the canonical own PAGE loop → { x, n, m, port } */
function pageLoop(loop, src) {
  if (loop.type !== 'ForStatement' || !loop.test || loop.test.type !== 'LogicalExpression' || loop.test.operator !== '&&') return null;
  const { left: l, right: r } = loop.test;
  if (!(l.type === 'BinaryExpression' && l.operator === '<' && isId(l.left) && num(l.right) !== null) || !(r.type === 'UnaryExpression' && r.operator === '!' && isId(r.argument))) return null;
  const x = r.argument.name, n = num(l.right), body = loop.body.type === 'BlockStatement' ? loop.body.body : null;
  if (!body || body.length !== 2 || body[0].type !== 'TryStatement' || body[1].type !== 'IfStatement') return null;
  const t = body[0];
  if (t.finalizer || !t.handler || t.handler.body.body.length !== 0 || t.block.body.length !== 1) return null;
  const s = t.block.body[0];
  if (s.type !== 'ExpressionStatement' || s.expression.type !== 'AssignmentExpression' || s.expression.operator !== '=' || !isId(s.expression.left, x)) return null;
  const u = pageFind(s.expression.right, src);
  if (!u) return null;
  const f = body[1];
  if (f.alternate || !(f.test.type === 'UnaryExpression' && f.test.operator === '!' && isId(f.test.argument, x))) return null;
  const c = f.consequent.type === 'BlockStatement' ? (f.consequent.body.length === 1 ? f.consequent.body[0] : null) : f.consequent;
  const aw = c && c.type === 'ExpressionStatement' && c.expression.type === 'AwaitExpression' ? c.expression.argument : null;
  if (!aw || aw.type !== 'CallExpression' || !isId(aw.callee) || !SLEEPS.test(aw.callee.name) || aw.arguments.length !== 1 || num(aw.arguments[0]) === null) return null;
  return { x, n, m: num(aw.arguments[0]), port: u.port };
}
/** `until(async () => <page find> | { try { return <page find>; } catch { return null; } }, T, M)` → { t, m, port } */
function pageUntil(call, src) {
  if (call.type !== 'CallExpression' || !isId(call.callee, 'until') || call.arguments.length !== 3 || num(call.arguments[1]) === null || num(call.arguments[2]) === null) return null;
  const fn = call.arguments[0];
  if (!fn || fn.type !== 'ArrowFunctionExpression' || !fn.async || fn.params.length) return null;
  let e = fn.body;
  if (e.type === 'BlockStatement') {
    const b = e.body;
    const ok = b.length === 1 && b[0].type === 'TryStatement' && !b[0].finalizer && b[0].block.body.length === 1 && b[0].block.body[0].type === 'ReturnStatement' && b[0].handler && b[0].handler.body.body.length === 1 && b[0].handler.body.body[0].type === 'ReturnStatement';
    if (!ok) return null;
    e = b[0].block.body[0].argument;
  }
  const u = pageFind(e, src);
  return u ? { t: num(call.arguments[1]), m: num(call.arguments[2]), port: u.port } : null;
}
/** the own BROWSER loop: `for (let i = 0; i < N; i++) { try { await (await fetch(<url>)).json(); break; } catch { await sleep(M); } }` */
function browserLoop(loop, src) {
  if (loop.type !== 'ForStatement' || !loop.test || loop.test.type !== 'BinaryExpression' || loop.test.operator !== '<' || num(loop.test.right) === null) return null;
  const body = loop.body.type === 'BlockStatement' ? loop.body.body : null;
  if (!body || body.length !== 1 || body[0].type !== 'TryStatement') return null;
  const t = body[0], b = t.block.body, h = t.handler && t.handler.body.body;
  if (t.finalizer || !h || b.length !== 2 || b[1].type !== 'BreakStatement' || b[1].label || b[0].type !== 'ExpressionStatement' || h.length !== 1) return null;
  const u = fetchPortIn(b[0], src);
  const aw = h[0].type === 'ExpressionStatement' && h[0].expression.type === 'AwaitExpression' ? h[0].expression.argument : null;
  if (!u || !aw || aw.type !== 'CallExpression' || !isId(aw.callee) || !SLEEPS.test(aw.callee.name) || num(aw.arguments[0]) === null) return null;
  return { n: num(loop.test.right), m: num(aw.arguments[0]), port: u.port };
}

/** PLAN one file → { moved: true, edits, what } | { moved: false, why } */
export function planFile(src, { acorn, reading = null }) {
  const code = String(src);
  let ast;
  try { ast = acorn.parse(code.replace(/^#!.*/, (m) => ' '.repeat(m.length)), { ecmaVersion: 'latest', sourceType: 'module', allowAwaitOutsideFunction: true, allowReturnOutsideFunction: true, allowHashBang: true, locations: true }); }
  catch (e) { return { moved: false, why: `it does not parse (${e.message})` }; }
  const R = reading || readingOf(code, { acorn });
  if (!R.parsed) return { moved: false, why: 'it does not parse' };
  if (R.hand) return { moved: false, why: 'a launch counted by hand (browser-door-census.mjs HAND_ROWS: its road the reading cannot follow) — moved by hand' };
  if (R.unread) return { moved: false, why: `a Chrome launch whose argv the census cannot read (line ${R.lines.join(', ')})` };
  // the spawn names: its own, an import alias, a require destructuring; `x.spawn` too
  const spawnNames = new Set(['spawn']);
  walk(ast, (n) => {
    if (n.type === 'ImportSpecifier' && (n.imported.name || n.imported.value) === 'spawn') spawnNames.add(n.local.name);
    if (n.type === 'VariableDeclarator' && n.id.type === 'ObjectPattern') for (const p of n.id.properties) if (p.type === 'Property' && !p.computed && (p.key.name || p.key.value) === 'spawn' && isId(p.value)) spawnNames.add(p.value.name);
  });
  const fns = []; walk(ast, (n) => { if (FNS.has(n.type)) fns.push(n); });
  const fnAt = (pos) => fns.filter((f) => f.start <= pos && pos < f.end).sort((a, b) => (a.end - a.start) - (b.end - b.start))[0] || null;
  const arrays = new Map(); walk(ast, (n) => { if (n.type === 'VariableDeclarator' && isId(n.id) && n.init && n.init.type === 'ArrayExpression') arrays.set(n.id.name, n.init); });
  // the PORT EXPRESSION a launch's argv names — every spelling the census reads (r5779): a template `${SW}=${p}`, a literal, a `+` join
  // `'${SW}=' + p`, a name of the file bound to one of those, a spread of an array variable of the file
  const strings = new Map(); walk(ast, (n) => { if (n.type === 'VariableDeclarator' && isId(n.id) && n.init && n.init.type !== 'ArrayExpression') strings.set(n.id.name, n.init); });
  const portOfEl = (e, d = 0) => {
    if (!e || d > 4) return null;
    if (e.type === 'TemplateLiteral' && e.expressions.length === 1 && e.quasis[0].value.cooked === `${PORT_SWITCH}=` && e.quasis[1].value.cooked === '') return code.slice(e.expressions[0].start, e.expressions[0].end);
    if (e.type === 'Literal' && typeof e.value === 'string' && e.value.startsWith(`${PORT_SWITCH}=`)) return e.value.slice(PORT_SWITCH.length + 1);
    if (e.type === 'BinaryExpression' && e.operator === '+' && e.left.type === 'Literal' && e.left.value === `${PORT_SWITCH}=`) return code.slice(e.right.start, e.right.end);
    if (isId(e) && strings.has(e.name)) return portOfEl(strings.get(e.name), d + 1);
    if (e.type === 'SpreadElement' && isId(e.argument) && arrays.has(e.argument.name)) return portEl(arrays.get(e.argument.name), d + 1);
    return null;
  };
  const portEl = (arr, d = 0) => { for (const e of (arr && arr.elements) || []) { const p = portOfEl(e, d); if (p) return p; } return null; };
  const launches = [], other = [];
  walk(ast, (n, up) => {
    if (n.type !== 'CallExpression' || n.arguments.length < 2) return;
    const a = n.arguments[1], arr = a.type === 'ArrayExpression' ? a : isId(a) ? arrays.get(a.name) : null;
    const port = portEl(arr) || null;
    if (!port) return;
    const cal = n.callee, name = isId(cal) ? cal.name : cal.type === 'MemberExpression' && !cal.computed && isId(cal.property) ? cal.property.name : null;
    const parent = up[up.length - 1];
    let child = null;
    if (parent && parent.type === 'VariableDeclarator' && parent.init === n && isId(parent.id)) child = parent.id.name;
    if (parent && parent.type === 'AssignmentExpression' && parent.right === n && isId(parent.left)) child = parent.left.name;
    // WRAPPED (the store census's chromeAt): Chrome's program is an ELEMENT of the argv — the spawned program is a shell or a wrapper
    const wrapped = !!arr && arr.elements.some((e) => !!e && ((e.type === 'Identifier' && /chrom/i.test(e.name)) || (e.type === 'Literal' && /\/(google-)?chrom(e|ium)(-stable|-browser)?$/i.test(String(e.value)))));
    // r6023 THE GENERAL FORM's place: the statement the launch stands in, when it is one of a statement list (its parent a block or the module)
    const si = up.map((a) => a.type).lastIndexOf('VariableDeclaration') >= 0 || up.map((a) => a.type).lastIndexOf('ExpressionStatement') >= 0 ? Math.max(up.map((a) => a.type).lastIndexOf('VariableDeclaration'), up.map((a) => a.type).lastIndexOf('ExpressionStatement')) : -1;
    const stmt = si > 0 && ['Program', 'BlockStatement', 'StaticBlock'].includes(up[si - 1].type) ? up[si] : null;
    const x = { call: n, name, child, port, stmt, fn: fnAt(n.start), wrapped, isSpawn: (isId(cal) && spawnNames.has(cal.name)) || (cal.type === 'MemberExpression' && name === 'spawn') };
    (x.isSpawn ? launches : other).push(x);
  });
  // the door's launchers under any name the file binds them by (an alias too: a second plan over a moved text meets its own doorLaunchChrome)
  const doorImpL = ast.body.find((n) => n.type === 'ImportDeclaration' && /^\.\/cdp-page-target\.mjs$/.test(n.source.value));
  const doorLaunchers = new Set(['launchChrome', 'startChrome', ...(doorImpL ? doorImpL.specifiers.filter((x) => x.type === 'ImportSpecifier' && /^(launchChrome|startChrome)$/.test(x.imported.name)).map((x) => x.local.name) : [])]);
  if (other.some((o) => !doorLaunchers.has(o.name))) { const o = other.find((y) => !doorLaunchers.has(y.name)); return { moved: false, why: `a launch by ${o.name || 'a call'}() at line ${o.call.loc.start.line} — no child back from it (by hand)` }; }
  if (!launches.length) return { moved: false, why: 'no spawn launch the tool can read (by hand)' };
  for (const l of launches) {
    if (l.wrapped) return { moved: false, why: `a WRAPPED launch at line ${l.call.loc.start.line} (its program is not Chrome)` };
    if (!l.child) return { moved: false, why: `the launch at line ${l.call.loc.start.line} gives its child to no named variable (the waiter could not be handed it)` };
  }
  const edits = [], what = [], need = new Set(['launchChrome']);
  // A NAME THE FILE ALREADY HOLDS (the fourth dry run: a suite's own `async function launchChrome()`): the door's function is imported
  // under an alias (door<Name>) and called by it — never a second declaration of one name (the proof's parse refused it)
  const doorImp0 = ast.body.find((n) => n.type === 'ImportDeclaration' && /^\.\/cdp-page-target\.mjs$/.test(n.source.value));
  const ours = new Map(doorImp0 ? doorImp0.specifiers.filter((x) => x.type === 'ImportSpecifier').map((x) => [x.imported.name, x.local.name]) : []);
  const declared = new Set();
  walk(ast, (n) => {
    if ((n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') && n.id) declared.add(n.id.name);
    if (n.type === 'VariableDeclarator' && isId(n.id)) declared.add(n.id.name);
    if (FNS.has(n.type)) for (const q of n.params) if (isId(q)) declared.add(q.name);
    if ((n.type === 'ImportSpecifier' || n.type === 'ImportDefaultSpecifier' || n.type === 'ImportNamespaceSpecifier') && !(doorImp0 && doorImp0.specifiers.includes(n))) declared.add(n.local.name);
  });
  const N = (name) => ours.get(name) || (declared.has(name) ? 'door' + name[0].toUpperCase() + name.slice(1) : name);
  for (const nm of ['launchChrome', 'waitPageTarget', 'waitBrowserTarget']) if (N(nm) !== nm && !ours.has(nm) && declared.has(N(nm))) return { moved: false, why: `the file holds both ${nm} and ${N(nm)}: no free name for the door's (by hand)` };
  for (const l of launches) edits.push({ start: l.call.callee.start, end: l.call.callee.end, text: N('launchChrome') });
  const pair = (port, pos) => {
    const c = launches.filter((l) => l.port === port && l.call.end <= pos && (!l.fn || (l.fn.start <= pos && pos < l.fn.end))).sort((a, b) => b.call.end - a.call.end)[0];
    return c || null;
  };
  // THE WAITS
  const waits = [];
  walk(ast, (n) => {
    if (n.type === 'CallExpression' && isId(n.callee) && /^wait(PageTarget|PageList|BrowserTarget)$/.test(n.callee.name)) waits.push({ kind: 'door', n });
    if (n.type === 'ForStatement') { const p = pageLoop(n, code); if (p) waits.push({ kind: 'pageLoop', n, p }); else { const b = browserLoop(n, code); if (b) waits.push({ kind: 'browserLoop', n, p: b }); } }
    if (n.type === 'CallExpression') { const u = pageUntil(n, code); if (u) waits.push({ kind: 'until', n, p: u }); }
  });
  // any other own wait on the endpoint: a fetch of a DevTools url outside the forms above
  const covered = (pos) => waits.some((w) => w.kind !== 'door' && w.n.start <= pos && pos < w.n.end);
  const strays = [];
  walk(ast, (n) => { if (n.type === 'CallExpression' && isId(n.callee, 'fetch') && n.arguments.length && urlPort(n.arguments[0], code) && !covered(n.start)) strays.push(n); });
  const strayWaits = strays.filter((s) => !/\/json\/(new|close|activate)/.test(code.slice(s.start, s.end)));
  const handed = new Set();
  for (const w of waits) {
    if (w.kind === 'door') {
      const portSrc = w.n.arguments[0] ? code.slice(w.n.arguments[0].start, w.n.arguments[0].end) : null, l = portSrc && pair(portSrc, w.n.start);
      if (!l) return { moved: false, why: `its ${w.n.callee.name}( at line ${w.n.loc.start.line} asks a port no launch before it names (by hand)` };
      const o = w.n.arguments[1];
      if (!o) { edits.push({ start: w.n.arguments[0].end, end: w.n.arguments[0].end, text: `, { child: ${l.child} }` }); what.push(`${w.n.callee.name} handed ${l.child}`); }
      else if (o.type !== 'ObjectExpression') return { moved: false, why: `its ${w.n.callee.name}( at line ${w.n.loc.start.line} takes options the tool cannot read` };
      else if (!o.properties.some((p) => p.type === 'Property' && !p.computed && isId(p.key, 'child'))) {
        const last = o.properties[o.properties.length - 1];
        edits.push(last ? { start: last.end, end: last.end, text: `, child: ${l.child}` } : { start: o.start + 1, end: o.start + 1, text: ` child: ${l.child} ` });
        what.push(`${w.n.callee.name} handed ${l.child}`);
      }
      handed.add(l);
      continue;
    }
    const l = pair(w.p.port, w.n.start);
    if (!l) return { moved: false, why: `its own wait at line ${w.n.loc.start.line} asks a port no launch before it names, in its scope (by hand)` };
    const lines = code.slice(w.n.start, w.n.end).split('\n').length - 1, pad = '\n'.repeat(lines);
    if (w.kind === 'pageLoop') { edits.push({ start: w.n.start, end: w.n.end, text: `${w.p.x} = await ${N('waitPageTarget')}(${w.p.port}, { polls: ${w.p.n}, everyMs: ${w.p.m}, child: ${l.child} });${pad}` }); need.add('waitPageTarget'); what.push(`its page loop (${w.p.n} × ${w.p.m} ms) → waitPageTarget`); }
    if (w.kind === 'until') { edits.push({ start: w.n.start, end: w.n.end, text: `${N('waitPageTarget')}(${w.p.port}, { polls: ${Math.ceil(w.p.t / w.p.m)}, everyMs: ${w.p.m}, child: ${l.child} })${pad}` }); need.add('waitPageTarget'); what.push(`its until (${w.p.t} ms / ${w.p.m} ms) → waitPageTarget`); }
    if (w.kind === 'browserLoop') { edits.push({ start: w.n.start, end: w.n.end, text: `await ${N('waitBrowserTarget')}(${w.p.port}, { polls: ${w.p.n}, everyMs: ${w.p.m}, child: ${l.child} });${pad}` }); need.add('waitBrowserTarget'); what.push(`its browser loop (${w.p.n} × ${w.p.m} ms) → waitBrowserTarget`); }
    handed.add(l);
  }
  const unhanded = launches.filter((l) => !handed.has(l));
  // r6023 (主开发: THE GENERAL FORM) — a launch no form above hands its child: the suite's OWN wait is kept as it is (it waits for what the
  // suite waits for — a tab it picks, a page it opens) and the DOOR's wait is ADDED on the launch's own line, after its statement:
  // `await waitBrowserTarget(<port>, { child: <its child> });` — the law and the time at the door, no line moved. ONLY where it can stand:
  // the launch a statement of its own in an ASYNC scope (or the module's), its port a FIXED expression (port 0 reads a port file: by hand).
  // THE FENCE (r6023 (2)) first: a suite whose own text reads the browser BEFORE it is ready on purpose is left out, named, by hand
  if (unhanded.length) {
    const fence = PRE_READY.exec(code);
    if (fence) return { moved: false, why: `THE FENCE: its text reads the browser before it is ready on purpose («${fence[0]}» at line ${code.slice(0, fence.index).split('\n').length}) — awaiting the start at its launch would change that scene (by hand)` };
    for (const l of unhanded) {
      const at = l.call.loc.start.line, stale = strayWaits.find((x) => x.start > l.call.end);
      if (!l.stmt) return { moved: false, why: `the launch at line ${at} is no statement of its own (inside an expression): the door's wait has no line to stand on (by hand)` };
      if (l.fn && !l.fn.async) return { moved: false, why: `the launch at line ${at} stands in a function that is not async: no await at its line (by hand)` };
      if (/^0$|^['"`]?0['"`]?$/.test(String(l.port).trim())) return { moved: false, why: `the launch at line ${at} asks port 0 (its port is read from a file): the port file's waiter, by hand` };
      edits.push({ start: l.stmt.end, end: l.stmt.end, text: ` await ${N('waitBrowserTarget')}(${l.port}, { child: ${l.child} });` });
      need.add('waitBrowserTarget');
      what.push(`the door's wait added on its launch line ${at}${stale ? `, its own wait (line ${stale.loc.start.line}) kept` : ''}`);
      handed.add(l);
    }
  }
  // THE IMPORT: join the file's own import of the door, else ride the end of its last import line
  const imports = ast.body.filter((n) => n.type === 'ImportDeclaration');
  const doorImp = imports.find((n) => /^\.\/cdp-page-target\.mjs$/.test(n.source.value));
  const have = new Set(doorImp ? doorImp.specifiers.filter((s) => s.type === 'ImportSpecifier').map((s) => s.imported.name) : []);
  const add = [...need].filter((n) => !have.has(n)).map((n) => (N(n) === n ? n : `${n} as ${N(n)}`));
  if (doorImp && add.length) {
    const specs = doorImp.specifiers.filter((s) => s.type === 'ImportSpecifier');
    if (!specs.length) return { moved: false, why: 'its import of the door is a namespace or a default (by hand)' };
    edits.push({ start: specs[specs.length - 1].end, end: specs[specs.length - 1].end, text: `, ${add.join(', ')}` });
  } else if (!doorImp) {
    if (!imports.length) return { moved: false, why: 'it has no import line to carry the door\'s' };
    edits.push({ start: imports[imports.length - 1].end, end: imports[imports.length - 1].end, text: ` import { ${add.join(', ')} } from './cdp-page-target.mjs';` });
  }
  what.unshift(`${launches.length} launch(es) → launchChrome`);
  return { moved: true, edits, what };
}

/** the edits applied (from the end; overlapping edits refused) */
export function applyEdits(src, edits) {
  const es = [...edits].sort((a, b) => b.start - a.start || b.end - a.end);
  for (let i = 1; i < es.length; i++) if (es[i].end > es[i - 1].start) throw new Error(`overlapping edits at ${es[i].start}`);
  let out = String(src);
  for (const e of es) out = out.slice(0, e.start) + e.text + out.slice(e.end);
  return out;
}

/** THE PLAN over the tree → { rows: [{ file, moved, why | what, text }], moved, left } — each planned file proved (head, 4.) */
export function plan(repo, { acorn = null, only = null, door = null } = {}) {   // `door`: a door census already read (test-architecture §47i)
  const A = acorn || createRequire(path.join(repo, 'package.json'))('acorn');
  const C = door || census(repo, { acorn: A });
  const rows = [];
  for (const file of [...C.outside].sort()) {
    if (only && !only.includes(file)) continue;
    const src = fs.readFileSync(path.join(repo, file), 'utf8');
    let p;
    try { p = planFile(src, { acorn: A, reading: C.per[file] }); } catch (e) { p = { moved: false, why: `the tool threw on it (${String(e && e.message).slice(0, 120)}) — by hand` }; }
    if (!p.moved) { rows.push({ file, moved: false, why: p.why, wait: C.per[file].wait }); continue; }
    let text = null, why = null;
    try { text = applyEdits(src, p.edits); } catch (e) { why = `its edits do not apply (${e.message})`; }
    if (!why && text.split('\n').length !== src.split('\n').length) why = 'its edits would move lines';
    const back = !why ? readingOf(text, { acorn: A }) : null;
    if (!why && !back.parsed) why = `the moved text does not parse (${back.error})`;
    if (!why && (back.outside || back.unread)) why = `the moved text still holds ${back.outside + back.unread} launch(es) outside the door`;
    if (!why) { const again = planFile(text, { acorn: A, reading: back }); if (again.moved || !/no spawn launch/.test(again.why)) why = `a second plan over the moved text is not empty (${again.why || 'it would move again'})`; }
    rows.push(why ? { file, moved: false, why: `the tool's own proof refused it: ${why}`, wait: C.per[file].wait } : { file, moved: true, what: p.what, text, wait: C.per[file].wait });
  }
  return { rows, moved: rows.filter((r) => r.moved).length, left: rows.filter((r) => !r.moved).length, census: C };
}

/** the list after a move: the left files' rows only (a row never added or raised) */
export function lowered(list, rows) {
  const left = new Set(rows.filter((r) => !r.moved).map((r) => r.file));
  return Object.fromEntries(Object.entries(list).filter(([f]) => left.has(f) || !rows.some((r) => r.file === f)));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  const dry = !process.argv.includes('--apply');
  const P = plan(repo);
  for (const r of P.rows) console.log(r.moved ? `moved ${r.file} — ${r.what.join('; ')}` : `left  ${r.file} — ${r.why}`);
  console.log(`\n${P.moved} moved, ${P.left} left of ${P.rows.length} outside the door${dry ? ' (a dry run: nothing written)' : ''}`);
  if (!dry) {
    const tmp = [];
    for (const r of P.rows.filter((x) => x.moved)) { const t = path.join(repo, `${r.file}.door-tmp`); fs.writeFileSync(t, r.text); tmp.push([t, path.join(repo, r.file)]); }
    for (const [t, f] of tmp) fs.renameSync(t, f);
    const L = readList(repo), j = JSON.parse(fs.readFileSync(path.join(repo, LIST_FILE), 'utf8'));
    j.files = lowered(L.files, P.rows);
    fs.writeFileSync(path.join(repo, LIST_FILE), JSON.stringify(j, null, 1) + '\n');
    console.log(`wrote ${tmp.length} file(s) and the lowered list (${Object.keys(j.files).length} rows)`);
  }
}
