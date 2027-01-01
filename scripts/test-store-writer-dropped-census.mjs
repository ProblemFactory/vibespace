#!/usr/bin/env node
// test-store-writer-dropped-census — r12547 F1 (主开发 r12585 (2), r12608 (1), r12667 M1 / R2 / R6, r12670): THE CENSUSES of the store
// writer's drop, by their own read (acorn), never by a list of names. FAST, PURE (the tree's text):
//   C  every producer handed to the store writer in src/ and server.js — KIND ONE (a mark its next answer reads) and its hook's road for
//      the drop; R2: every hook's class AT A DROP (reads EDROPPED · on a landing only · acts on a false: a ROW says what it does); R6: a
//      producer that gives up what it returns declares noCopy. RED: a planted hook with no road. A hook ROW stands only while its hook
//      acts on a false (r12716 (2): a stale row is red).
//   C2 every caller of the synchronous flush whose answer is read — the deferred word, or a ROW (at the exit's answer, left EMPTY: does it
//      act on «on disk»? then it must read the deferred word). THE ANSWER's word (r12716 (4)): the name the answer is bound to, or its own
//      member — never any «.owed» in the function. REDS: the channel store's flush without its deferred word; a reader naming only the
//      writer's owed(). What it cannot see (one level up, an alias, a wrapper) is said, and needs a row.
//   C4 RED: a planted producer that empties what it returns without noCopy.
//   C5 (r12716 (1)) the channels engine's readers of the store's durable ask that say «failed» at a false read the deferral first
//      (store.index.deferred(): a deferral is said as that or not at all). RED: one reader's read taken away.
// The writer's roads: test-store-writer-dropped (split by the fast tier's ten seconds: roads 6.3 s, censuses 3.6 s).
// Run: node scripts/test-store-writer-dropped-census.mjs
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { world } from './lib/store-dropped-world.mjs';
const { require, REPO, srcOf, close } = world('store-dropped-census');
const { ok, report } = checker();
const PART = { at: Date.now() };
const partSaid = (name) => { const now = Date.now(); console.log(`    · ${name} took ${now - PART.at} ms`); PART.at = now; };

// ── C · THE CENSUS (主开发 r12585 (2), r12608 (1)): every call that hands a store writer a PRODUCER (a `produce` in its options) in src/
// and server.js, found by its own read (an acorn walk), never by a list of names. A producer that SETS OR CLEARS A MARK ITS NEXT ANSWER
// READS (a member or an outer name it both writes and reads — `this._dirty`, `q.ids`, `stampsDirty`) is KIND ONE: since r12608 a
// waiter's TRUE after a drop is honest only because such a store owes its bytes again, so its HOOK must have a road for the drop — it
// reads EDROPPED, or it writes that mark again on a road a false answer takes. Kind one with no such road: RED BY NAME. Every site is
// PRINTED with what the read found (its marks, its hook's road); a ROW below only adds a reason where the read cannot see (each row's
// claim carries a PIECE of the code that says it, checked once in its file); a row whose site is gone is red by name.
console.log('C the census: every producer handed to the store writer — kind one by its own read, its hook\'s road for the drop');
const acorn = require('acorn');
const parseJs = (src) => { for (const sourceType of ['script', 'module']) { try { return acorn.parse(src, { ecmaVersion: 'latest', sourceType, allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }); } catch { } } return null; };
const walkJs = (n, fn, anc = []) => { if (!n || typeof n.type !== 'string') return; fn(n, anc); anc.push(n); for (const k in n) { if (k === 'type' || k === 'start' || k === 'end') continue; const v = n[k]; if (Array.isArray(v)) { for (const c of v) walkJs(c, fn, anc); } else if (v && typeof v.type === 'string') walkJs(v, fn, anc); } anc.pop(); };
const FN = new Set(['ArrowFunctionExpression', 'FunctionExpression', 'FunctionDeclaration']);
const MUTATORS = new Set(['clear', 'delete', 'add', 'set', 'push', 'pop', 'shift', 'unshift', 'splice']);
const OKNAMES = ['ok', 'landed', 'written', 'success', 'good', 'fine'];
/** the census of ONE file's text → [{ rel, line, name, kind1, marks, road, why }] */
function censusOf(rel, src) {
  const ast = parseJs(src); if (!ast) return [{ rel, line: 0, name: '(the file does not parse)', kind1: false, marks: [], road: 'unread', why: 'unparsed' }];
  const text = (n) => src.slice(n.start, n.end);
  const chain = (n) => (n && (n.type === 'Identifier' || n.type === 'ThisExpression' || (n.type === 'MemberExpression' && !n.computed && chain(n.object))) ? true : false);
  const fnsByName = new Map();   // a name → the function nodes it names in this file (declarations, const x = () =>, methods, object properties)
  const addFn = (k, f) => { if (!k || !f || !FN.has(f.type)) return; if (!fnsByName.has(k)) fnsByName.set(k, []); fnsByName.get(k).push(f); };
  walkJs(ast, (n) => {
    if (n.type === 'FunctionDeclaration' && n.id) addFn(n.id.name, n);
    else if (n.type === 'VariableDeclarator' && n.id && n.id.type === 'Identifier') addFn(n.id.name, n.init);
    else if (n.type === 'MethodDefinition' && n.key && !n.computed) addFn(n.key.name || n.key.value, n.value);
    else if (n.type === 'Property' && n.key && !n.computed && n.value && FN.has(n.value.type)) addFn(n.key.name || n.key.value, n.value);
  });
  const resolve = (v) => { if (!v) return null; if (FN.has(v.type)) return v; if (v.type === 'Identifier') return (fnsByName.get(v.name) || [])[0] || null; if (v.type === 'MemberExpression' && !v.computed && v.property) return (fnsByName.get(v.property.name) || [])[0] || null; return null; };
  const calledIn = (f) => { const out = []; walkJs(f.body, (n) => { if (n.type === 'CallExpression') { const g = n.callee.type === 'Identifier' ? resolve(n.callee) : n.callee.type === 'MemberExpression' && !n.callee.computed && n.callee.object.type === 'ThisExpression' ? resolve(n.callee) : null; if (g && g !== f) out.push(g); } }); return out; };
  // a WRAPPER (its whole body one call: `() => this._archiveProduce(file)`) is read through to that call's function
  const through = (f) => { if (!f) return f; const b = f.body, one = b.type === 'BlockStatement' ? (b.body.length === 1 ? (b.body[0].type === 'ReturnStatement' ? b.body[0].argument : b.body[0].type === 'ExpressionStatement' ? b.body[0].expression : null) : null) : b; if (one && one.type === 'CallExpression') { const g = one.callee.type === 'Identifier' || (one.callee.type === 'MemberExpression' && !one.callee.computed) ? resolve(one.callee) : null; if (g && g !== f) return g; } return f; };
  const localsOf = (f) => { const s = new Set(); const pat = (p) => { if (!p) return; if (p.type === 'Identifier') s.add(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach((x) => pat(x.value || x.argument)); else if (p.type === 'ArrayPattern') p.elements.forEach(pat); else if (p.type === 'AssignmentPattern') pat(p.left); else if (p.type === 'RestElement') pat(p.argument); };
    walkJs(f, (n) => { if (FN.has(n.type)) n.params.forEach(pat); if (n.type === 'VariableDeclarator') pat(n.id); }); return s; };
  /** the writes of a function: [{ key, node, target }] (a local name never; a member or an outer name) */
  const writesOf = (f, locals) => { const out = []; walkJs(f.body, (n, anc) => {
    const keyOf = (x) => { if (!x) return null; if (x.type === 'Identifier') return locals.has(x.name) ? null : x.name; if (x.type === 'MemberExpression') { const o = x.computed ? x.object : x; return chain(o) ? text(o) : null; } return null; };
    if (n.type === 'AssignmentExpression') { const k = keyOf(n.left); if (k) out.push({ key: k, node: n, target: n.left, anc: anc.slice() }); }
    else if (n.type === 'UpdateExpression') { const k = keyOf(n.argument); if (k) out.push({ key: k, node: n, target: n.argument, anc: anc.slice() }); }
    else if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed && MUTATORS.has(n.callee.property.name)) { const o = n.callee.object; const k = o.type === 'Identifier' ? (locals.has(o.name) ? null : o.name) : chain(o) ? text(o) : null; if (k) out.push({ key: k, node: n, target: o, anc: anc.slice() }); }
  }); return out; };
  const readsOf = (f, targets) => { const out = new Set(); walkJs(f.body, (n, anc) => { const up = anc[anc.length - 1];
    if (n.type === 'Identifier' && up && ((up.type === 'MemberExpression' && !up.computed && up.property === n) || (up.type === 'Property' && up.key === n && !up.computed))) return;   // a property's name is no read of an outer name
    if ((n.type === 'Identifier' || (n.type === 'MemberExpression' && !n.computed)) && chain(n) && !targets.has(n)) out.add(text(n)); }); return out; };
  /** a hook's ROAD for the drop → 'EDROPPED' | 'owes <key>' | null */
  const roadOf = (hook, marks) => {
    if (!hook) return null;
    const fns = [hook, ...calledIn(hook)];
    let edropped = false; for (const f of fns) walkJs(f.body, (n) => { if (n.type === 'Literal' && n.value === 'EDROPPED') edropped = true; });
    if (edropped) return 'EDROPPED';
    for (const f of fns) {
      const okName = (f.params.find((p) => p.type === 'Identifier' && OKNAMES.includes(p.name)) || f.params[0] || {}).name || null;
      const isOk = (x) => !!x && x.type === 'Identifier' && x.name === okName, isNotOk = (x) => !!x && x.type === 'UnaryExpression' && x.operator === '!' && isOk(x.argument);
      const endsInReturn = (s) => !!s && (s.type === 'ReturnStatement' || (s.type === 'BlockStatement' && s.body.length && s.body[s.body.length - 1].type === 'ReturnStatement'));
      for (const w of writesOf(f, new Set()).filter((x) => marks.includes(x.key))) {
        const chainUp = [...w.anc, w.node];
        let okOnly = false;
        for (let i = 0; i < chainUp.length - 1; i++) { const a = chainUp[i], c = chainUp[i + 1]; if (a.type === 'IfStatement' && ((isOk(a.test) && c === a.consequent) || (isNotOk(a.test) && c === a.alternate))) okOnly = true; }
        const body = f.body.type === 'BlockStatement' ? f.body.body : [], top = chainUp.find((x) => body.includes(x)), at = top ? body.indexOf(top) : -1;
        for (let j = 0; j < at; j++) { const s = body[j]; if (s.type === 'IfStatement' && isNotOk(s.test) && endsInReturn(s.consequent)) okOnly = true; }
        if (!okOnly) return 'owes ' + w.key;
      }
    }
    return null;
  };
  /** a producer FACTORY (`produce: jsonOf(() => ad)`, `memoBytes(file)`): the function it RETURNS is the producer */
  const madeBy = (v) => { if (!v || v.type !== 'CallExpression') return null; const F = resolve(v.callee); if (!F) return null; if (FN.has(F.body.type)) return F.body;
    let got = null; walkJs(F.body, (n) => { if (!got && n.type === 'ReturnStatement' && n.argument && FN.has(n.argument.type)) got = n.argument; }); return got; };
  /** a hook handed through a SPREAD of a call (`...firstWrite(file, indexWritten)`): that call's function argument */
  const spreadHook = (a) => { for (const x of a.properties) if (x.type === 'SpreadElement' && x.argument.type === 'CallExpression') for (const g of x.argument.arguments) { const f = resolve(g); if (f) return f; } return null; };
  /** r12667 R2: a hook's class AT A DROP — 'reads EDROPPED' (its road named) · 'on a landing only' (its false road does nothing) · 'acts on a
   *  false' (it says, counts, refuses or owes something at any false: a ROW says what it does at a drop) · 'no hook' */
  const hookClassOf = (hook) => {
    if (!hook) return 'no hook';
    const fns = [hook, ...calledIn(hook)];
    let ed = false; for (const f of fns) walkJs(f.body, (n) => { if (n.type === 'Literal' && n.value === 'EDROPPED') ed = true; });
    if (ed) return 'reads EDROPPED';
    const f = through(hook) || hook;
    const okName = (f.params.find((x) => x.type === 'Identifier' && OKNAMES.includes(x.name)) || f.params[0] || {}).name || null;
    const isOk = (x) => !!x && ((x.type === 'Identifier' && x.name === okName) || (x.type === 'BinaryExpression' && x.operator === '===' && x.left.type === 'Identifier' && x.left.name === okName && x.right.type === 'Literal' && x.right.value === true));
    const isNotOk = (x) => !!x && x.type === 'UnaryExpression' && x.operator === '!' && isOk(x.argument);
    const body = f.body.type === 'BlockStatement' ? f.body.body : [{ type: 'ExpressionStatement', expression: f.body }];
    let acts = false;
    for (const s of body) {
      if (s.type === 'IfStatement' && isNotOk(s.test) && (s.consequent.type === 'ReturnStatement' || (s.consequent.type === 'BlockStatement' && s.consequent.body.length === 1 && s.consequent.body[0].type === 'ReturnStatement'))) break;   // if (!ok) return; — nothing after it runs at a false
      if (s.type === 'IfStatement' && isOk(s.test) && !s.alternate) continue;   // if (ok) { … } — a landing only
      if (s.type === 'ExpressionStatement' && s.expression.type === 'LogicalExpression' && s.expression.operator === '&&' && isOk(s.expression.left)) continue;
      if (s.type === 'ReturnStatement' && !s.argument) break;
      acts = true; break;
    }
    return acts ? 'acts on a false' : 'on a landing only';
  };
  /** r12667 R6 (the rule): a producer that GIVES UP what it returns — its return is a name it took from an outer name that it (or a function
   *  it calls) then empties (`= null`) — declares that it keeps no copy (noCopy) */
  const givesUp = (pf) => {
    if (!pf) return false;
    const alias = new Map(); walkJs(pf.body, (n) => { if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init && n.init.type === 'Identifier') alias.set(n.id.name, n.init.name); });
    const returned = new Set(); walkJs(pf.body, (n) => { if (n.type === 'ReturnStatement' && n.argument) walkJs(n.argument, (x) => { if (x.type === 'Identifier' && alias.has(x.name)) returned.add(alias.get(x.name)); }); });
    if (!returned.size) return false;
    let emptied = false; for (const f of [pf, ...calledIn(pf)]) walkJs(f.body, (n) => { if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier' && returned.has(n.left.name) && ((n.right.type === 'Literal' && n.right.value === null) || (n.right.type === 'Identifier' && n.right.name === 'undefined'))) emptied = true; });
    return emptied;
  };
  const sites = [];
  walkJs(ast, (n) => {
    if (n.type !== 'CallExpression') return;
    for (const a of n.arguments) {
      if (!a || a.type !== 'ObjectExpression') continue;
      const prop = (k) => a.properties.find((x) => x.type === 'Property' && !x.computed && x.key && (x.key.name === k || x.key.value === k));
      const pr = prop('produce'); if (!pr) continue;
      const nm = prop('name'); const name = nm ? (nm.value.type === 'Literal' ? String(nm.value.value) : text(nm.value)) : '(no name)';
      const line = src.slice(0, n.start).split('\n').length;
      const pf0 = pr.shorthand ? resolve(pr.key) : (resolve(pr.value) || madeBy(pr.value)), pf = through(pf0);
      const ow = prop('onWritten'), hook = ow ? (ow.shorthand ? resolve(ow.key) : resolve(ow.value)) : spreadHook(a);
      const noCopy = !!prop('noCopy');
      if (!pf) { sites.push({ rel, line, name, kind1: null, marks: [], road: hook ? (roadOf(hook, []) || 'none') : 'no hook', why: 'its producer is not read here (' + text(pr.value).slice(0, 60) + ')', noCopy }); continue; }
      const locals = localsOf(pf), ws = writesOf(pf, locals), reads = readsOf(pf, new Set(ws.map((w) => w.target)));
      const marks = [...new Set(ws.map((w) => w.key))].filter((k) => [...reads].some((r) => r === k || r.startsWith(k + '.')));
      const kind1 = marks.length > 0;
      sites.push({ rel, line, name, kind1, marks, road: kind1 ? roadOf(hook, marks) : null, why: null, noCopy, hook: !!hook, hookClass: hookClassOf(hook), givesUp: givesUp(pf) });
    }
  });
  return sites;
}
const listJs = (dir, out = []) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { if (e.name === 'node_modules' || e.name.startsWith('.')) continue; const f = path.join(dir, e.name); if (e.isDirectory()) listJs(f, out); else if (/\.(c?js)$/.test(e.name)) out.push(f); } return out; };
const CENSUS_FILES = [...listJs(path.join(REPO, 'src')), path.join(REPO, 'server.js')].filter((f) => fs.existsSync(f));
const SITES = CENSUS_FILES.flatMap((f) => { const src = fs.readFileSync(f, 'utf8'); return src.includes('produce') ? censusOf(path.relative(REPO, f), src) : []; });
// THE ROWS: a reason where the read cannot see — keyed «file · store name»; `piece` = the code that says it (found ONCE in that file)
const ROWS = {
  'src/server/sent-record.js · STORE_NAME': { why: 'its two «marks» are a MEMO of an encoding (filled at the making, emptied at a change): the bytes are the whole record from memory at every ask — a drop makes them again whole', piece: '(fromEnc === null ? (fromEnc = JSON.stringify(Object.fromEntries(fromIds))) : fromEnc)' },
  'src/turn-carry.js · turn-carry-outstanding.write': { why: 'its «mark» is a suite\'s PLANTED fault, cleared only by a making that THROWS (a failure, never a made job): a made job\'s bytes are the whole table from memory', piece: "produce: () => { if (planted) { planted = false; throw new Error('planted at the file write'); } return JSON.stringify(rows); }" },
  'src/usage-history.js · usage-cursors.write': { why: 'what it owes (_cursorsOwed) is cleared only at a LANDING; _cursorsWriting / _cursorsWritingGen are noted again at each making — a drop\'s next ask answers the owed cursors again (store-hold\'s form)', piece: 'produce: () => { const t = this._cursorsOwed; this._cursorsWriting = t; this._cursorsWritingGen = this._markCommittedGen;' },
  'src/hosts.js · remote-jsonl-meta.write': { why: 'its producer is the cell `() => held` of _landCacheBytes: it answers the fetched bytes while durable() waits, emptied only once that wait answered — a drop leaves the waiter waiting (r12608), so the re-make answers the same bytes', piece: 'hand(W, () => held);' },
  'src/store-hold.js · name': { why: '主开发 r12596 (1): AT THE NEXT ASK AFTER A DROP its producer answers the bytes of the store\'s value NOW (the dropped one, or a newer change); producedValue / producedSeq are noted again at that making, so the value told at the landing is the one whose bytes landed — leg B3', piece: 'produce: () => { const v = value; const bytes = bytesOf(v); producedValue = v; producedSeq++; return bytes; }' },
};
const keyOfSite = (s) => `${s.rel} · ${s.name}`;
// r12667 R2: WHAT A HOOK THAT ACTS ON A FALSE (and reads no EDROPPED) DOES AT A DROP — a row each, keyed «file · store name»
const HOOK_ROWS = {
  'src/channel-store.js · channels-index.write': 'indexWritten owes the index again at any false (dirty, its bytes owed) — nothing said; its firstWrite wrapper acts on EEXIST only',
  'src/channel-store.js · name': 'owe(): its firstWrite wrapper acts on EEXIST only; a caller\'s own hook (the stamps\') owes again',
  'src/channel-store.js · channels-stamps.write': 'stampsWritten owes the stamps and the compaction again at any false — nothing said',
  'src/server/browser-kept.js · browser-kept.write': 'owes the act again (actOwed, owe at its gap) — nothing said',
  'src/server/browser-peer-client.js · peer-link-copies.write': 'acts on EEXIST only (the hold appeared); landedSeq does not move, so the copies stay owed',
  'src/server/channels-attention.js · decision-examples.write': 'acts on EEXIST only (the hold appeared: the first landing\'s road, record 4153) — a drop runs nothing; the writer writes the labels again from memory',
  'src/server/cli-env.js · models.write': 'acts on EEXIST only (the file appeared) — a drop runs nothing',
  'src/server/connections-store.js · connections.write': 'acts on EEXIST only (the hold appeared) — a drop runs nothing',
  'src/server/host-tokens.js · host-token.write': 'a journal line while the renewed token is owed («its link stays refused, the writer tries again») — the link waits for the landing as it already did',
  'src/server/hub-memory.js · hub-run.write': 'acts on TRUE only (the reading it landed — record 4240); a false, a drop or a failure, takes nothing as landed and the writer writes the owed mark again — nothing said',
  'src/server/machine-looks.js · machine-looks.write': 'acts on EEXIST only (the hold appeared) — a drop runs nothing; the next look at a machine writes them all again from memory',   // row B-6631
  'src/server/cleared-line.js · cleared-lines.write': 'acts on EEXIST only (the hold appeared) — a drop runs nothing; the writer writes the lines again from memory',
  'src/server/deleted-list.js · deleted-conversations.write': 'acts on EEXIST only (the hold appeared) — a drop runs nothing; the act waits for its landing by durable(), and where it did not land nothing is taken away',
  'src/server/id-changes-store.js · id-changes.write': 'acts on EEXIST only (the hold appeared) — a drop runs nothing; the writer writes the list again from memory',
  'src/server/folder-known.js · known-folders.write': 'acts on EEXIST only (the hold appeared) — a drop runs nothing; the writer writes the list again from memory',
  'src/server/pod-update-engine.js · STORE_NAME': 'acts on EEXIST only (the hold appeared) — a drop runs nothing',
  'src/server/session-stdout.js · session-meta.write': 'metaWritten lets go of what flew; the pending meta and its owed patch stay (owed again) — nothing said',
};
const bad = [];
for (const s of SITES) {
  const row = ROWS[keyOfSite(s)];
  const word = s.kind1 === null ? `NOT READ (${s.why})` : s.kind1 ? `KIND ONE — marks ${s.marks.join(', ')} — its hook's road: ${s.road || 'NONE'}` : 'whole (no mark its next answer reads)';
  const hrow = HOOK_ROWS[keyOfSite(s)];
  console.log(`    ${s.rel}:${s.line} ${s.name}${s.noCopy ? ' (noCopy)' : ''} — ${word} · at a drop: ${s.hookClass}${hrow ? ` (row: ${hrow})` : ''}${row ? ` · row: ${row.why}` : ''}`);
  if (s.hookClass === 'acts on a false' && !hrow) bad.push(`${s.rel}:${s.line} ${s.name}: its hook ACTS ON A FALSE and does not read EDROPPED — no row says what it does at a drop (r12667 R2)`);
  if (s.givesUp && !s.noCopy) bad.push(`${s.rel}:${s.line} ${s.name}: its producer GIVES UP what it returns and does not declare noCopy (r12667 R6)`);
  if (s.kind1 && !s.road && !row) bad.push(`${s.rel}:${s.line} ${s.name}: KIND ONE (its producer sets and reads ${s.marks.join(', ')}) and its hook has NO ROAD for the drop (no EDROPPED, no owe-again of its mark on a false answer)`);
  if (s.kind1 === null && !row) bad.push(`${s.rel}:${s.line} ${s.name}: its producer is NOT READ by the census (${s.why}) — a row names where it lives`);
}
// F1's tiny follow (主开发 r12716 (2)): a HOOK row stands only while its hook still acts on a false — a hook that reads EDROPPED now (or has
// gone) leaves a stale row, red by name
for (const k of Object.keys(HOOK_ROWS)) { const ss = SITES.filter((x) => keyOfSite(x) === k); if (!ss.length) bad.push(`hook row «${k}»: its site is gone`); else if (!ss.some((s) => s.hookClass === 'acts on a false')) bad.push(`hook row «${k}»: its hook ${ss.map((s) => s.hookClass).join(' / ')} now — the row is stale`); }
for (const k of Object.keys(ROWS)) { const s = SITES.find((x) => keyOfSite(x) === k); if (!s) { bad.push(`row «${k}»: its site is gone`); continue; }
  const r = ROWS[k]; const src = fs.readFileSync(path.join(REPO, s.rel), 'utf8'); if (!r.piece || src.split(r.piece).length !== 2) bad.push(`row «${k}»: its piece «${String(r.piece).slice(0, 60)}» is not in ${s.rel} once — the row's reason is no longer the code's`); }
const k1 = SITES.filter((s) => s.kind1);
ok(SITES.length >= 80 && bad.length === 0, `C every one of the ${SITES.length} producers handed to the store writer read: ${k1.length} KIND ONE, each with its hook's road for the drop (${k1.filter((s) => s.road === 'EDROPPED').length} read EDROPPED, ${k1.filter((s) => s.road && s.road !== 'EDROPPED').length} owe their mark again); none unread without a row`, bad);
{ // RED: the status map with its hook's two owe-again lines taken away — a KIND ONE store whose hook has no road: red BY NAME
  const SS = srcOf('src/session-status.js');
  const planted = anchored(SS, "        this._dirty = true;\n        if (e && e.code === 'EDROPPED') return;", "        void 0;", 'c-planted');
  const got = censusOf('src/session-status.js', planted).filter((s) => s.name === 'session-status.write');
  ok(got.length === 1 && got[0].kind1 === true && got[0].road === null, 'C RED — the status map\'s hook with no road for the drop (its owe-again and its EDROPPED line taken away): KIND ONE with NO ROAD, red by name', got);
  const real = censusOf('src/session-status.js', SS).filter((s) => s.name === 'session-status.write');
  ok(real.length === 1 && real[0].kind1 === true && real[0].marks.includes('this._dirty') && real[0].road === 'EDROPPED', 'C …and the real one read: KIND ONE (this._dirty), its road EDROPPED', real);
}

// ── C2 · THE READERS OF THE SYNCHRONOUS FLUSH's ANSWER (主开发 r12667 M1, r12670): a flush deferred by the exit is OWED, never failed — every
//    caller whose answer is READ either reads the deferred word (deferred / owed) or has a ROW saying what it does at an exit's answer (left
//    EMPTY) — and a reader that takes that empty left for «on disk» and ACTS on it (a cursor moved, a source deleted, «saved» said, a request
//    sent) is red: such a reader reads the deferred word. A reader with no row is red by name ────────────────────────────────────────────
console.log('C2 the readers of the synchronous flush\'s answer');
const READ_ROWS = {
  'src/channel-store.js · writeNow': { exit: 'returns «written» false (nothing written: the flush deferred) and throws only for an entry of left — none at the exit', acts: false },
  'src/hosts.js · flushThrottled': { exit: 'hands the answer to its callers — _flushLanded reads the deferred word; the stop\'s own call reads nothing', acts: false },
  'src/server/session-stdout.js · writeSessionMeta': { exit: 'no line (left empty); the meta\'s first version noted known — its road is a rename by the boot\'s retire, which never runs at the exit', acts: false },
  'src/store-hold.js · readAtStart': { exit: 'a START\'s read (what this process owes, flushed before it reads) — never asked during the exit', acts: false },
};
const readersOf = (rel, src) => { const ast = parseJs(src); if (!ast) return []; const out = [];
  walkJs(ast, (n, anc) => {
    if (n.type !== 'CallExpression' || n.callee.type !== 'MemberExpression' || n.callee.computed || !n.callee.property || n.callee.property.name !== 'flushSync') return;
    const up = anc[anc.length - 1], line = src.slice(0, n.start).split('\n').length;
    if (up && up.type === 'ExpressionStatement') { out.push({ rel, line, fn: null, unread: true }); return; }
    let k = anc.length - 1; while (k >= 0 && !FN.has(anc[k].type)) k--;
    const fnNode = k >= 0 ? anc[k] : null, holder = k > 0 ? anc[k - 1] : null;
    const fn = fnNode ? ((fnNode.id && fnNode.id.name) || (holder && holder.type === 'VariableDeclarator' && holder.id.name) || (holder && (holder.type === 'Property' || holder.type === 'MethodDefinition') && holder.key && (holder.key.name || holder.key.value)) || '(a function)') : '(top level)';
    const text = fnNode ? src.slice(fnNode.start, fnNode.end) : src.slice(Math.max(0, n.start - 300), n.end + 600);
    // F1's tiny follow (主开发 r12716 (4)): THE FLUSH's ANSWER, never any member named so in the function (the writer's own owed() among
    // them) — the name the answer is bound to (`const r = W.flushSync(…)`, `r = W.flushSync(…)`) read for its deferred / owed word, or the
    // call's own member (`W.flushSync(…).deferred`)
    // the answer through what only hands it on (`c ? W.flushSync(…) : null`, `W.flushSync(…) || {}`, an await) to the name it is bound to
    let j = anc.length - 1, held = n;
    while (j >= 0 && (anc[j].type === 'LogicalExpression' || anc[j].type === 'AwaitExpression' || (anc[j].type === 'ConditionalExpression' && anc[j].test !== held))) { held = anc[j]; j--; }
    const bind = j >= 0 ? anc[j] : null;
    const name = bind && bind.type === 'VariableDeclarator' && bind.init === held && bind.id.type === 'Identifier' ? bind.id.name
      : bind && bind.type === 'AssignmentExpression' && bind.right === held && bind.left.type === 'Identifier' ? bind.left.name : null;
    const member = up && up.type === 'MemberExpression' && up.object === n && !up.computed && up.property ? up.property.name : null;
    const deferredRead = member ? member === 'deferred' || member === 'owed' : name ? new RegExp(`(?<![\\w$.])${name.replace(/\$/g, '\\$')}\\??\\.(?:deferred|owed)\\b`).test(text) : false;
    out.push({ rel, line, fn, unread: false, deferredRead, answer: member ? `its member .${member}` : name ? `bound to ${name}` : 'not bound to a name' });
  });
  return out; };
const READERS = CENSUS_FILES.filter((f) => !f.endsWith(path.join('src', 'store-writer.js'))).flatMap((f) => { const src = fs.readFileSync(f, 'utf8'); return src.includes('flushSync(') ? readersOf(path.relative(REPO, f), src) : []; });
const rbad = [];
// WHAT THIS CENSUS CANNOT SEE (主开发 r12716 (4)), said, never silent: a reader ONE LEVEL UP (the answer returned to a caller — a row
// names where it goes), an ALIAS (the answer copied to another name before its word is read), a WRAPPER (the answer handed to a helper
// that reads it): each is NOT counted as reading the deferred word — it needs a row, or it is red by name
console.log('    what it cannot see: a reader one level up (the answer returned to its caller), an alias (the answer under another name), a wrapper (the answer handed to a helper) — each needs a row');
for (const r of READERS) {
  if (r.unread) { console.log(`    ${r.rel}:${r.line} — its answer is not read (a flush asked, nothing acted on)`); continue; }
  const k = `${r.rel} · ${r.fn}`, row = READ_ROWS[k];
  console.log(`    ${r.rel}:${r.line} ${r.fn} (the answer ${r.answer}) — ${r.deferredRead ? 'reads the deferred word' : row ? `row: at the exit ${row.exit}; acts on «on disk»: ${row.acts === false ? 'no' : row.acts}` : 'NO ROW'}`);
  if (r.deferredRead) continue;
  if (!row) rbad.push(`${r.rel}:${r.line} ${r.fn}: reads the flush's answer without the deferred word and has NO ROW`);
  else if (row.acts !== false) rbad.push(`${r.rel}:${r.line} ${r.fn}: takes an empty left at the exit for «on disk» and ACTS (${row.acts}) — it must read the deferred word`);
}
for (const k of Object.keys(READ_ROWS)) if (!READERS.some((r) => !r.unread && `${r.rel} · ${r.fn}` === k)) rbad.push(`row «${k}»: its reader is gone`);
// the floor (a census that finds next to nothing is no census) follows the tree: B-574d, S-groups' import doors (lane lg-store-writes,
// 主开发 r13005): −2 — task-groups.js's _archiveSettle and _landNow, two readers of the deferred word, gone with their synchronous flushes
ok(READERS.length >= 39 && rbad.length === 0, `C2 every one of the ${READERS.length} callers of the synchronous flush: ${READERS.filter((r) => r.unread).length} read no answer, ${READERS.filter((r) => r.deferredRead).length} read the deferred word, ${Object.keys(READ_ROWS).length} rows — none takes the exit's empty left for «on disk» and acts`, rbad);
{ // RED (planted in a copy's text): the channel store's durable ask on a closed store WITHOUT the deferred word — a reader that acts, red by name
  const CSS = srcOf('src/channel-store.js');
  const planted = anchored(CSS, '    if (r && r.deferred) { flushDeferred = true; return false; }', '', 'c2-planted');
  const pr = readersOf('src/channel-store.js', planted.replace(/flushDeferred/g, 'flushHeld')).filter((x) => !x.unread && !x.deferredRead && !READ_ROWS[`${x.rel} · ${x.fn}`]);
  ok(pr.length >= 1, 'C2 RED — the channel store\'s flush with its deferred word taken away: its reader reads no deferred word and has no row — red by name', pr.map((x) => `${x.rel}:${x.line} ${x.fn}`)); }
{ // C4 RED (planted): a producer that empties what it returns and declares no noCopy — red by name (r12667 R6)
  const planted = "const W = require('./store-writer.js').storeWriter(); let buf = Buffer.from('x');\nW.dirty('/tmp/x', { name: 'planted.write', produce: () => { const x = buf; buf = null; return x; } });\n";
  const got = censusOf('src/planted.js', planted);
  ok(got.length === 1 && got[0].givesUp === true && got[0].noCopy === false, 'C4 RED — a producer that GIVES UP what it returns (its name emptied) and declares no noCopy is found by the rule', got.map((s) => ({ givesUp: s.givesUp, noCopy: s.noCopy }))); }

{ // C2 RED (r12716 (4), planted): a reader whose function names the WRITER's owed() — never the answer's word — is no reader of the deferred word
  const planted = "function planted() { const W = require('./store-writer.js').storeWriter(); const r = W.flushSync(['/tmp/x']); if (W.owed('/tmp/x') === null) return true; return r.left.length === 0; }\n";
  const got = readersOf('src/planted.js', planted);
  ok(got.length === 1 && got[0].deferredRead === false && got[0].answer === 'bound to r', 'C2 RED — a reader that reads its answer\'s left and names only the WRITER\'s owed() is NOT a reader of the deferred word (the old test took any «.owed» in the function)', got); }

// ── C5 · F1's tiny follow (主开发 r12716 (1)) — WORDS AT A CLEAN STOP: every reader in src/server/channels-engine.js of the store's durable
//    ask (store.index.durable()) whose false road says «… failed» reads the deferral first (indexDeferred(): the exit only deferred the
//    index — said as that or not at all) ──────────────────────────────────────────────────────────────────────────────────────────────
console.log('C5 the channels engine\'s readers of the durable ask: a deferral is no «failed»');
const durableSayersOf = (src) => { const ast = parseJs(src); if (!ast) return []; const out = [];
  walkJs(ast, (n, anc) => {
    if (n.type !== 'CallExpression' || n.callee.type !== 'MemberExpression' || n.callee.computed || !n.callee.property || n.callee.property.name !== 'durable' || src.slice(n.callee.object.start, n.callee.object.end) !== 'store.index') return;
    let k = anc.length - 1; while (k >= 0 && !/(Statement|Declaration)$/.test(anc[k].type)) k--;
    const st = k >= 0 ? anc[k] : n, s = src.slice(st.start, st.end), line = src.slice(0, n.start).split('\n').length;
    out.push({ line, says: /log\.warn\(/.test(s) && /failed/.test(s), readsDeferral: /indexDeferred\(\)/.test(s) });
  });
  return out; };
const ENG_SRC = srcOf('src/server/channels-engine.js');
const sayers = durableSayersOf(ENG_SRC).filter((x) => x.says);
for (const x of sayers) console.log(`    src/server/channels-engine.js:${x.line} — says «failed» at a false; ${x.readsDeferral ? 'reads the deferral first' : 'NO READ OF THE DEFERRAL'}`);
ok(sayers.length === 3 && sayers.every((x) => x.readsDeferral), `C5 the ${sayers.length} readers of the durable ask in the channels engine that say «failed» at a false each read the deferral first (a deferral says nothing: the writer's exit line names the owed file)`, sayers);
{ // C5 RED (planted in a copy's text): one reader's read of the deferral taken away — red by name
  const planted = anchored(ENG_SRC, "durable = false; if (!indexDeferred()) log.warn(", "durable = false; log.warn(", 'c5-planted');
  const bad = durableSayersOf(planted).filter((x) => x.says && !x.readsDeferral);
  ok(bad.length === 1, 'C5 RED — the change feed\'s reader with its read of the deferral taken away says «failed» at a deferral: red by name', bad.map((x) => `src/server/channels-engine.js:${x.line}`)); }

partSaid('the censuses');
close(ok, { minCopies: 0 });
report();
