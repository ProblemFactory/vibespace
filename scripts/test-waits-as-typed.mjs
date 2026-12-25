#!/usr/bin/env node
// WHAT WAITS RUNS AS IT WAS TYPED: THE ONE RULE (row B-b79a; src/waits-as-typed.js), and a row for each program: Codex, the Agent Client Protocol, Antigravity.
//   ① which of two modes is the narrower   ② the mode a message runs in   ③ what its row in the list says   ④ the wrapper's file names what waits, by the id its end has
//   ⑤ the three wrappers and the hub's press go by this one, and no line of it asks which program it is   ⑥ what a wrapper cannot start without
// What the rule makes of a conversation: scripts/test-codex-waits-*.mjs, test-acp-waits-*.mjs, test-agy-waits-*.mjs. A red copy for each part.
import { anchored, scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { NEEDS, needsAt } from './lib/wrapper-needs.mjs';
import { modeFromWords } from '../src/lib/notice-words.js';

const { ok, report } = checker();
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), REL = 'src/waits-as-typed.js', SRC = read(REL);
const M = mutantCopies('waits-as-typed', REPO), redOf = (tag, from, to) => M.load(REL, anchored(SRC, from, to, tag), tag), show = (x) => JSON.stringify(x), is = (a, b) => show(a) === show(b);
const W = require(path.join(REPO, REL)), { capsOf } = require(path.join(REPO, 'src/backend-caps.js')), { orderOf } = require(path.join(REPO, 'src/mode-args.js')), { leftWaitingOf, droppedRecordFor } = require(path.join(REPO, 'src/queue-putback.js'));
const OC = capsOf('opencode').modeOrder, AGY = capsOf('antigravity').modeOrder;

console.log('① which of two modes is the narrower');
/** every pair the judge gets wrong. `whole`: the order holds all there are, so none named ('' or null) stands between its two ends */
const wrong = (mod, order, whole) => {
  const at = orderOf(order), names = [...at.keys()], noWider = mod.byName(order, { whole }), last = Math.max(...at.values()), out = [], pair = (a, b, want) => { if (noWider(a, b) !== want) out.push(`${a} ≤ ${b}`); };
  for (const a of [...names, '', 'mine']) for (const b of [...names, '', 'mine']) pair(a, b, a === b || (at.has(a) && at.has(b) ? at.get(a) <= at.get(b) : whole && (b === '' ? at.get(a) === 0 : a === '' && at.get(b) === last)));
  pair(null, '', true); pair(null, names.at(-1), whole);
  return out;
};
const pairs = [[OC, false], [AGY, true], ['a < b = c < d', true], ['a < b = c < d', false]].map(([o, whole]) => wrong(W, o, whole)), blind = wrong(redOf('unknown-is-narrow', 'if (!known(A)) return most(a) && B.every((i, k) => i === scales[k].last);', 'if (!known(A)) return true;'), OC, false), own = wrong(redOf('own-setting-unread', 'none = (mode) => whole && !mode;', 'none = (mode) => !mode;'), OC, false);
ok(pairs.every((p) => p.length === 0), `by the program's own order; a name that is not there counts as wider; none named, where the order holds all there are: no narrower than its first, no wider than its last (${OC} · ${AGY})`, show(pairs));
ok(blind.includes('mine ≤ build') && own.includes('plan ≤ '), 'RED: a mode nobody knows is taken for a narrower one; the setting nobody read is judged where a person\'s config may add modes', show([blind, own]));
const none = W.byName('', { whole: true });
ok(none('x', 'x') && !none('plan', 'build') && !none('plan', '') && !none('', 'plan') && !none.knows('plan') && W.byName(OC).knows('plan') && !W.byName(OC).knows('mine'), 'no order given: nothing but the same mode is no wider');
const two = [W.halfOf((m) => m[0], ['none', 'some', 'all']), W.halfOf((m) => m[1], ['asks', 'never'])], halves = W.noWiderBy(two, { least: () => true, most: () => true });
ok(halves(['none', 'never'], ['some', 'asks']) && !halves(['some', 'never'], ['some', 'asks']) && halves(['none', 'never'], ['?', '?']) && !halves(['some', 'asks'], ['?', '?']) && halves(['?', '?'], ['all', 'never']) && !halves(['?', '?'], ['all', 'asks']), 'a mode of two halves (Codex: its sandbox, then how seldom it asks): the weightier one first, the other where the two stand at one step');
const less = W.narrowerBy(W.byName(AGY, { whole: true }));
ok(less('plan', 'auto') && !less('auto', 'plan') && !less('auto', 'auto') && less('plan', '') && !less('auto', '') && less('', 'bypassPermissions') && !less('mine', 'auto'), 'known to be narrower: no wider, and not the same the other way round');

console.log('② the mode a message runs in');
const rule = (mod, id, o = {}) => mod.ruleOf(mod.WAITS[id], mod.byName(AGY, { whole: true, ...o })), runs = (r) => [['auto', 'plan'], ['plan', 'auto'], ['auto', 'auto'], ['', 'plan'], ['', 'auto'], ['auto', 'mine']].map(([typed, now]) => r.modeFor(typed, now));
const told = redOf('any-pick', "row.reaches === 'as-it-starts' && narrower(now, typed) ? now : typed", "row.reaches === 'as-it-starts' ? now : typed");
ok(is(runs(rule(W, 'acp')), ['auto', 'plan', 'auto', '', '', 'auto']) && is(runs(rule(W, 'codex')), runs(rule(W, 'acp'))), 'a program that is told by a word: the one it was typed in, whatever is picked since', show(runs(rule(W, 'acp'))));
ok(is(runs(rule(W, 'agy')), ['plan', 'plan', 'auto', 'plan', '', 'auto']) && runs(rule(told, 'agy'))[1] === 'auto', 'one that takes its mode as it starts: a mode known to be narrower holds for what waits too, no other does; RED (any pick): the message is widened', show([runs(rule(W, 'agy')), runs(rule(told, 'agy'))]));

console.log('③ what its row in the list says');
const rows = (id) => { const r = rule(W, id); return [r.listed({ mode: 'plan' }), r.listed({ mode: 'plan', otherwise: true }), r.listed({ mode: 'plan', otherwise: true, narrowed: true }), r.listed({ mode: 'plan', begins: true }), r.listed()]; };
ok(is(rows('codex'), [...Array(3).fill({ held: 'mode', mode: 'plan', waits: true, steerable: false }), { held: 'mode', mode: 'plan', waits: false, steerable: false }, { held: 'mode', waits: true, steerable: false }]), 'Codex, which keeps a queue of its own: the row stands apart from the program\'s, names its mode, and is not steered; one whose start went out no longer says that it never ran', show(rows('codex')));
ok(['acp', 'agy'].every((id) => is(rows(id), [{ waits: true }, { asSent: true, mode: 'plan', waits: true }, { asSent: true, narrowed: true, mode: 'plan', waits: true }, { waits: false }, { waits: true }])), 'the two that keep none: every row says that it waits, and one that runs under another thing than stands now says so, in which mode, and whether that is a narrower one than it was sent in', show(rows('acp')));
const { queueRowOwn, waitsWithWrapper, programRowsOf } = require(path.join(REPO, 'src/queue-chips.js')), all = [...rows('codex'), ...rows('acp'), { id: 'the program\'s' }];
ok(is(all.map(queueRowOwn), [...Array(5).fill(true), ...Array(6).fill(false)]) && all.filter(waitsWithWrapper).length === 10 && is(programRowsOf(all), [{ id: 'the program\'s' }]), 'the page and the hub read it so: apart from the program\'s, or waiting with the wrapper; an older wrapper\'s row says neither');

console.log('④ the wrapper\'s file names what waits');
const said = (mod) => {
  const meta = {}, item = (id, text) => ({ id, msgId: 'm-' + id, ts: 1, text, attachments: [] }); let now = [item('1', 'one')], goal = false;
  const left = mod.leftIn(meta, { pid: 7, rows: () => now, goal: () => goal }), file = () => leftWaitingOf(JSON.parse(show(meta))), sees = () => { const r = file(); return r && `${r.dropId}: ${r.items.map((i) => i.text).join()}`; };
  const waits = sees(), own1 = now; now = []; const nothing = sees(), rec = left.ends(own1), after = sees(); now = [item('2', 'two')]; const next = sees(); now = []; goal = true; const paused = meta.left;
  return { waits, nothing, end: `${rec.dropId}: ${rec.items.map((i) => i.text).join()}`, by: rec.by, same: is(rec, { ...droppedRecordFor(own1, { dropId: '7-end-0', turnId: null }), by: 'exit' }), after, next, paused: [paused.goal, paused.items.length] };
};
const file = said(W), forgets = said(redOf('forgets-the-end', 'record(own, paused) : said || undefined;', 'record(own, paused) : undefined;')), oneId = said(redOf('one-id-for-all', 'n++; return out;', 'return out;'));
ok(is(file, { waits: '7-end-0: one', nothing: null, end: '7-end-0: one', by: 'exit', same: true, after: '7-end-0: one', next: '7-end-1: two', paused: [true, 0] }), 'whole, as the record of the end would be, by the same id; it goes on saying it behind that end; what waits after it has an id of its own; a goal paused for them is named', show(file));
ok(forgets.after === null && oneId.next === '7-end-0: two', 'RED: a hub that was away as the record was written finds nothing in the file; what waits behind an end is taken for what came back already', show([forgets.after, oneId.next]));

console.log('⑤ one judge for the wrappers and the hub');
const WRAPPERS = { codex: 'data/bin/codex-chat-wrapper.js', acp: 'data/bin/acp-wrapper.js', agy: 'data/bin/agy-wrapper.js' }, src = Object.fromEntries(Object.entries(WRAPPERS).map(([k, f]) => [k, read(f)]));
const uses = (k, t) => t.split("'src', 'waits-as-typed.js'").length === 2 && new RegExp(`WT\\.ruleOf\\(WT\\.WAITS\\.${k}, `).test(t) && ['WAITS.listed(', 'WAITS.modeFrom', 'WT.leftIn(meta, '].every((x) => t.includes(x)) && !/\bfunction (noWider|narrower|doesMore)\b|\bMODE_PLACE\b|defineProperty\(meta, 'left'/.test(t);
ok(Object.entries(src).every(([k, t]) => uses(k, t)) && !uses('acp', src.acp + '\nfunction noWider(a, b) { return true; }'), 'each wrapper goes by its row of the one rule, and keeps no judge, no row word and no `left` of its own', show(Object.entries(src).map(([k, t]) => [k, uses(k, t)])));
const body = SRC.slice(SRC.indexOf('const halfOf'), SRC.indexOf('module.exports')).replace(/\/\*[\s\S]*?\*\//g, '');
const NAMES = [...new Set([...require(path.join(REPO, 'src/harnesses/index.js')).list().map((h) => h.id), ...Object.keys(W.WAITS)])], asks = (t) => NAMES.filter((id) => new RegExp(`\\b${id}\\b`, 'i').test(t)), CODE = (t) => t.replace(/\s*\/\/ .*$/gm, '');
ok(body.length > 500 && NAMES.length > 6 && is(asks(CODE(body)), []) && is(asks("if (id === 'codex') return typed;"), ['codex']), 'no line of the rule asks which program it is: that is a fact of the row', show(asks(CODE(body))));
const lines = Object.values(W.WAITS).map((r) => modeFromWords(r.modeFrom, (s) => s)); ok(lines.every(Boolean) && new Set(lines).size === 3 && [undefined, null, '', 'soon'].every((v) => modeFromWords(v, (s) => s) === ''), 'from when on a pick holds: the page has a line of its own for the word of each row, and none for a word it does not know');
/** the judge as the wrapper makes it, over the order its program's row hands it, against the hub's own where a mode is picked behind a message that still lands */
const { narrows } = require(path.join(REPO, 'src/server/press-road.js'));
const held = [['acp', 'opencode', 'ACP_WEBUI_MODE_ORDER', OC], ['agy', 'antigravity', 'AGY_WEBUI_MODE_ORDER', AGY]].map(([k, backend, name, order]) => {
  const line = /^const WAITS = .*;$/m.exec(src[k])[0], judge = new Function('WT', 'process', `${line}\nreturn WAITS;`)(W, { env: { [name]: order } }), names = [...orderOf(order).keys(), '', 'mine'];
  return { n: names.length ** 2, off: names.flatMap((a) => names.map((b) => [a, b])).filter(([a, b]) => judge.narrower(a, b) !== narrows({ backend, _permissionMode: b }, a)) };
});
ok(is(held, [{ n: 16, off: [] }, { n: 49, off: [] }]), 'OpenCode\'s and Antigravity\'s wrapper and the hub answer alike for every pair of names, with none named and an unknown one too', show(held));

console.log('⑥ what a wrapper cannot start without');
const bare = createRequire(import.meta.url)(path.join(needsAt(scratch('waits-as-typed-bare')), REL)), byNameThere = (() => { try { bare.byName(OC); return 'found'; } catch (e) { return e.code; } })();
ok(NEEDS.length === 2 && bare.ruleOf(bare.WAITS.codex, bare.noWiderBy(two)).modeFor(['none', 'asks'], ['all', 'asks'])[0] === 'none' && byNameThere === 'MODULE_NOT_FOUND', 'the rule and the record it writes, nothing more: a Codex wrapper whose table of the modes is not there still starts, read-only (scripts/test-codex-permission-table.mjs); only an order of names asks for more', byNameThere);
report();
