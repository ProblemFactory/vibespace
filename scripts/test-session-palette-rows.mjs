#!/usr/bin/env node
// THE CTRL+K PALETTE KEEPS WHAT A PERSON SELECTED (主开发 r12618, the owner's report: «the list refreshes wildly; Enter picks the wrong
// row»). src/lib/session-palette.js put the selection back on the first row and threw every row away at every refresh — and a 900 ms
// timer refreshed eight times after each open. The palette now asks PURE src/lib/palette-rows.js; this suite runs it on a STAND-IN
// PAGE (a list element that logs every touch to its nodes):
//   §1 L1 the selection is the ROW (its identity): kept where it is still listed, the row at its place where it left, the top only on typing
//   §2 L2 a refresh that changes nothing touches nothing: the same rows twice — no node made, moved, replaced or removed; a selection
//      change moves one mark
//   §3 L4 the discovery's ticks after the open: the same rows keep every node and the selection; a row that leaves goes alone; the
//      selected row stays selected; typing takes the top
//   §4 RED: today's refresh (a copy whose selection always goes back to the first row and whose list is emptied and rebuilt)
// The pointer (L3) and Enter (L5) on a real page: scripts/test-global-search-ui.mjs ⑤b (heavy, a real pointer resting on the list).
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const { ok, report } = checker();
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_REL = 'src/lib/palette-rows.js';
const SRC = fs.readFileSync(path.join(REPO, SRC_REL), 'utf8');
const PR = await import(pathToFileURL(path.join(REPO, SRC_REL)).href);
const J = JSON.stringify;

// THE STAND-IN PAGE: a list element and its rows; every touch to a node is logged (insert, replace, remove, a class change)
const LOG = [];
class El {
  constructor() { this.children = []; this.parent = null; this.dataset = {}; const cls = new Set(); const me = this;
    this.classList = { contains: (c) => cls.has(c), add: (c) => { cls.add(c); }, toggle: (c, on) => { const want = on === undefined ? !cls.has(c) : !!on; if (want) cls.add(c); else cls.delete(c); LOG.push(['class', me.dataset.key, c, want]); return want; } }; }
  _drop(n) { const i = this.children.indexOf(n); if (i >= 0) this.children.splice(i, 1); n.parent = null; }
  insertBefore(n, ref) { if (n.parent) n.parent._drop(n); const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(n); else this.children.splice(i, 0, n); n.parent = this; LOG.push(['insert', n.dataset.key]); return n; }
  replaceChild(nu, old) { const i = this.children.indexOf(old); if (nu.parent) nu.parent._drop(nu); this.children[i] = nu; nu.parent = this; old.parent = null; LOG.push(['replace', old.dataset.key]); return old; }
  remove() { if (this.parent) { const p = this.parent; p._drop(this); LOG.push(['remove', this.dataset.key]); } }
}
const make = (it) => { const el = new El(); el.label = it.label || it.q || it.cwd; return el; };
const ses = (id, label, live = true, host = '') => ({ s: { webuiId: id, host, status: live ? 'live' : 'stopped', cwd: '/w/' + id }, label });
const A = ses('w-a', 'alpha'), B = ses('w-b', 'bravo'), C = ses('w-c', 'charlie'), D = ses('w-d', 'delta', false);
const fresh = (it) => ({ ...it, s: { ...it.s } });   // the next refresh's objects: equal content, new objects
const keyOf = PR.paletteKeyOf;
const shown = (list) => list.children.filter((el) => el.classList.contains('active')).map((el) => el.dataset.key);

// one palette's state over a module (the tree's, or the red's copy): the refresh road session-palette.js takes
const palette = (M) => {
  const list = new El();
  let items = [], selKey = null;
  const selIndex = () => Math.max(0, M.paletteKeys(items).indexOf(selKey));
  const refresh = (next, { typed = false } = {}) => { selKey = M.keepSelected({ prevKey: selKey, prevIndex: selIndex(), items: next, typed }); items = next; return M.patchRows(list, items, { selKey, make }); };
  const down = () => { const k = M.paletteKeys(items), at = Math.max(0, k.indexOf(selKey)); selKey = k[Math.min(at + 1, k.length - 1)]; M.markSelected(list, selKey); };
  return { list, refresh, down, sel: () => selKey, nodes: () => list.children.slice() };
};

console.log('§1 L1 THE SELECTION IS THE ROW');
{
  const k = (it) => keyOf(it);
  ok(PR.keepSelected({ prevKey: null, items: [A, B] }) === k(A) && PR.keepSelected({ prevKey: k(C), prevIndex: 2, items: [B, A, C] }) === k(C)
    && PR.keepSelected({ prevKey: k(B), prevIndex: 1, items: [A, C, D] }) === k(C) && PR.keepSelected({ prevKey: k(D), prevIndex: 3, items: [A, B] }) === k(B)
    && PR.keepSelected({ prevKey: k(C), prevIndex: 2, items: [A, B, C], typed: true }) === k(A) && PR.keepSelected({ prevKey: k(A), items: [] }) === null,
    'L1: a refresh keeps the SAME row wherever it moved; where it left, the row now at its place (clamped to the list); only typing selects the top; an empty list selects nothing');
  ok(k(ses('x', 'one', true, 'host-1')) !== k(ses('x', 'one', true, 'host-2')) && keyOf({ newSession: true, cwd: '/a' }) === 'new:/a' && keyOf({ searchAll: true, q: 'z' }) === 'search'
    && PR.paletteKeys([A, A]).join() === `${k(A)},${k(A)}#1`,
    'a session is the same row only on the same machine; a «new session here» row by its folder; the search row by its kind; a key met twice is numbered (one node a key)');
}

console.log('§2 L2 A REFRESH THAT CHANGES NOTHING TOUCHES NOTHING');
{
  const P = palette(PR);
  P.refresh([A, B, C, D], { typed: true });
  const first = P.nodes();
  LOG.length = 0;
  const r = P.refresh([A, B, C, D].map(fresh));
  ok(r.made === 0 && r.moved === 0 && r.removed === 0 && LOG.length === 0 && P.nodes().every((n, i) => n === first[i]),
    'L2: the same rows again (new objects, the same words) — no node made, moved, replaced or removed, no class touched', { r, LOG });
  LOG.length = 0; P.down();
  ok(J(shown(P.list)) === J([keyOf(B)]) && LOG.length === 2 && LOG.every((x) => x[0] === 'class'), 'L2: an arrow press moves ONE mark (two class changes), no row is made again', LOG);
  LOG.length = 0;
  const changed = [A, { ...B, label: 'bravo two' }, C, D];
  const r2 = P.refresh(changed);
  ok(r2.made === 1 && r2.removed === 0 && P.nodes()[0] === first[0] && P.nodes()[2] === first[2] && P.nodes()[1] !== first[1] && J(shown(P.list)) === J([keyOf(B)]),
    'L2: a row whose words changed is the ONE row made again; the others keep their nodes; the selection stays on it', { r2, LOG });
}

console.log('§3 L4 THE DISCOVERY\'S TICKS AFTER THE OPEN');
const ticks = (M) => {
  const P = palette(M);
  P.refresh([A, B, C, D], { typed: true }); P.down(); P.down();   // the person selects «charlie»
  const before = P.nodes(), out = {};
  LOG.length = 0;
  for (let i = 0; i < 8; i++) P.refresh([A, B, C, D].map(fresh));   // the timer's eight ticks with the same rows
  out.same = { sel: P.sel(), shown: shown(P.list), log: LOG.length, nodes: P.nodes().every((n, i) => n === before[i]) };
  LOG.length = 0;
  P.refresh([A, C, D].map(fresh));   // a tick where «bravo» left the list
  out.left = { sel: P.sel(), shown: shown(P.list), kept: P.nodes()[0] === before[0] && P.nodes()[1] === before[2] && P.nodes()[2] === before[3], removed: LOG.filter((x) => x[0] === 'remove').map((x) => x[1]) };
  P.refresh([A, D].map(fresh));      // a tick where the selected row left: the row now at its place
  out.selLeft = { sel: P.sel() };
  P.refresh([C, B, A].map(fresh), { typed: true });   // the person types: the top
  out.typed = { sel: P.sel() };
  return out;
};
const T = ticks(PR);
ok(T.same.sel === keyOf(C) && J(T.same.shown) === J([keyOf(C)]) && T.same.log === 0 && T.same.nodes,
  'L4: eight ticks with the same rows — the selection stays on the row the person chose, and not one node is touched', T.same);
ok(T.left.sel === keyOf(C) && J(T.left.shown) === J([keyOf(C)]) && T.left.kept && J(T.left.removed) === J([keyOf(B)]),
  'L4: a row that leaves goes ALONE; the others keep their nodes; the selected row stays selected', T.left);
ok(T.selLeft.sel === keyOf(D) && T.typed.sel === keyOf(C),
  'L1: where the selected row left, the row now at its place; the person\'s typing selects the top', { selLeft: T.selLeft, typed: T.typed });

console.log('§4 RED: today\'s refresh (the selection back on the first row, the list emptied and rebuilt)');
{
  // the copy has no import of its own: it loads from a data: URL (no file, no temp folder)
  let red = anchored(SRC, '  if (typed || prevKey == null) return keys[0];\n', '  return keys[0];\n', 'palette-today-first-row');
  red = anchored(red, '  const keep = new Set();\n', '  for (const el of Array.from(listEl.children)) el.remove();\n  have.clear();\n  const keep = new Set();\n', 'palette-today-rebuild');
  const RED = await import('data:text/javascript;base64,' + Buffer.from(red).toString('base64'));
  const R = ticks(RED);
  ok(R.same.sel === keyOf(A) && R.same.log > 0 && !R.same.nodes, 'RED CONTROL (today\'s refresh, a copy): the ticks throw the selection back on the first row and make every row again — the leg sees both', R.same);
}

report();
