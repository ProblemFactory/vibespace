#!/usr/bin/env node
// test-status-word — A STATUS WORD IS WRITTEN ON ITS CARD, THE LIST IS NOT DRAWN ANEW FOR IT (主开发 r19458, lane hub-loop-stalls; src/lib/sidebar-status.js), judged without a page:
//   ① the card whose word it is, and no other; no whole draw; measured behind all that is written. RED: the whole draw of every word
//   ② what comes within one picture of the screen is written once; a whole draw between has the words already. RED: each at once
//   ③ its place: the one card moves, nobody else is touched; the rows stand as they are drawn (▶ starts them so); a row of the flat list goes with its bars. RED: it stays where it was. RED: the others move round it
//   ④ under a state filter a row that comes or goes is a whole draw, any other word is none. RED: nobody asks
//   ⑤ a conversation without an id of its own is found by its window; WHAT CAME ALONG WITH A WORD while it was a whole draw (主开发 r19525): every row takes the facts of the newest one, its card, its place and a folder drawn later with it. RED: as
//     they were drawn. What nobody writes in place has the list drawn whole. RED: nobody asks
//   ⑥ the ⚠ of the groups: a word that stands on the board draws it no second time; a window that waits does. RED: as it was. On another list the card of a window that blinks is written in place. RED: it waits for a whole draw
//   ⑦ whoever puts a list in the order that goes by status says so (`_ordered`), or is in the table with its reason
//   ⑧ each fact of its row that a card reads asks for a draw by itself, is written in place, or has the list drawn whole at the next word
//   ⑨ what was CLEARED is no word: the list is drawn whole and at once, on whatever tab. RED: as it was at first
//   ⑩ A RUN OF CHANGES IN THE GROUPS (task 29): ten in ten seconds, the first drawn at once, no two draws within a second, the last one drawn. RED: as it was, ten draws. A whole draw between has what was owed. Not while a row is pressed or held, or a
//     field is written in (RED: the row goes from under the hand); a hand whose end was lost keeps nothing back for good
// The page itself, 190 rows: test-sidebar-scroll. Run: node scripts/test-status-word.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), href = (f) => pathToFileURL(f).href, J = JSON.stringify;
const { ok, report } = checker(), MK = mutantCopies('status-word', REPO), WORD = 'src/lib/sidebar-status.js', TASKS = 'src/lib/sidebar-tasks.js';
const without = async (from, to, name) => import(href(MK.write(WORD, anchored(text(WORD), from, to, name), name, { esm: true })));
const NOW = await import(href(path.join(REPO, WORD)));

// ── a list without a page: elements that know their place, and pictures of the screen that the leg takes ──
let moves = [], pictures = [];
globalThis.requestAnimationFrame = (f) => pictures.push(f);
const picture = () => { for (const f of pictures.splice(0)) f(); };
class El {
  constructor(cls = '', name = '') { this.cls = cls.split(' '); this.name = name; this.children = []; this.up = null; this.root = false; }
  get classList() { return { contains: (c) => this.cls.includes(c) }; }
  get isConnected() { return this.up ? this.up.isConnected : this.root; }
  get nextSibling() { const l = this.up.children; return l[l.indexOf(this) + 1] || null; }
  insertBefore(c, at) { if (c.up) { c.up.children.splice(c.up.children.indexOf(c), 1); moves.push(c.name); } this.children.splice(at ? this.children.indexOf(at) : this.children.length, 0, c); c.up = this; return c; }
  append(...l) { for (const c of l) this.insertBefore(c, null); return this; }
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  querySelectorAll(q) { return this.all().filter((c) => c.cls.includes(q.slice(1))); }
  querySelector(q) { return this.querySelectorAll(q)[0] || null; }
}
/** a sidebar over `rows` ({ key, webuiId?, says?, steps?, at? }), each on a card of its own in one box; `n`: how many of them stand by status; `live`: the newest list, `dark`: rows of a folder that is not drawn yet. A row's rank is its state's, then its time */
const RANK = { blocked: 3, working: 2, done: 0 };
function side(M, rows, { n = rows.length, flat = false, filter = null, live = rows, dark = [] } = {}) {
  moves = []; pictures = [];
  const listEl = new El('', 'list'), box = new El('', 'box'), did = []; listEl.root = true; listEl.append(box);
  for (const r of rows) { const c = new El('session-item-card', r.key); let steps = r.steps; Object.assign(c, { _row: r, _statusNow: () => did.push(`${r.key}${r.says ? ' ' + r.says.is : ''}`), _factsNow: () => { if (r.steps === steps) return false; steps = r.steps; did.push(`${r.key} ${steps}`); return true; }, _fitTags: () => did.push('fit') }); box.append(flat ? new El('task-view-row', r.key).append(c) : c); }
  box.append(new El('', 'the end'));
  class Side { } M.installSidebarStatus(Side);
  const s = Object.assign(new Side(), { listEl, _allSessions: live, _rowsDrawn: [...rows, ...dark], _rowsAs: rows, _getSessionStateKey: (r) => r.key, _sessionStatuses: {}, draws: 0, asked: 0, turned: 0, _statusKeyOf: (r) => (r.key[0] === '~' ? null : r.key), _waitingSet: () => new Set(), _lazyKeyOf: (l) => l[0].key,
    _taskViewMatch: (r) => filter === s.state(r), state: (r) => (s._sessionStatuses[r.key] || s._sessionStatuses['webui:' + r.webuiId] || {}).state || null, _attnOn: () => ({ rest: '', states: J(s._sessionStatuses) }),
    _sortSessions: (l) => l.sort((a, b) => (RANK[s.state(b)] ?? 1) - (RANK[s.state(a)] ?? 1) || (b.at || 0) - (a.at || 0)), _render() { s.draws++; s._statusOwed = null; }, refreshTaskAttention() { s.asked++; } });
  s._ordered(box, rows, { n, then: () => { s.turned++; } });
  if (filter) s._flatRows = { box, rows, on: new Set(rows.filter((r) => s._taskViewMatch(r))) };
  return Object.assign(s, { box, did, drawn: () => box.children.map((c) => c.name).join(), word: (key, state) => { s._sessionStatuses = { ...s._sessionStatuses, [key]: { state } }; s._statusWords([key]); } });
}
const rowsOf = (...keys) => keys.map((key) => ({ key }));

console.log('① THE CARD WHOSE WORD IT IS');
{
  const one = (M) => { const s = side(M, rowsOf('a', 'b', 'c')); s.word('b', 'review'); picture(); return { did: s.did, draws: s.draws, asked: s.asked }; };
  const now = one(NOW), red = one(await without('if (owed && !this._patchStatuses(owed)) this._render();', 'if (owed) this._render();', 'a-draw-for-every-word'));
  ok(J(now) === J({ did: ['b', 'fit'], draws: 0, asked: 1 }), 'one word: its card is written and no other, the list is not drawn, and what counts it is asked', now);
  ok(red.draws === 1 && red.did.length === 0, 'RED (as it was): the whole list is drawn for it', red);
  const s = side(NOW, rowsOf('a', 'b', 'c')); s.word('a', 'review'); s.word('c', 'review'); picture();
  ok(J(s.did) === J(['a', 'c', 'fit', 'fit']), 'two cards: both are written before one is measured', s.did);
  const away = side(NOW, rowsOf('a')); away.word('nobody', 'done'); picture(); ok(away.did.length === 0 && away.draws === 0 && away.asked === 1, 'a word of one that is not on the list writes nothing and draws nothing', { did: away.did, draws: away.draws });
}

console.log('② ONE PICTURE OF THE SCREEN');
{
  const three = (M) => { const s = side(M, rowsOf('a', 'b', 'c')); s.word('a', 'working'); s.word('b', 'review'); s.word('a', 'review'); picture(); return s.did.filter((x) => x !== 'fit').join(); };
  const now = three(NOW), red = three(await without('if (this._statusFrame) return;\n    if (typeof requestAnimationFrame', "if (this._statusFrame) return;\n    if (typeof requestAnimationFrame === 'function') { this._statusWordsNow(); return; }\n    if (typeof requestAnimationFrame", 'each-at-once'));
  ok(now === 'a,b', 'three words within one picture: each card is written once', now); ok(red === 'a,b,a', 'RED (each at once): one of them twice', red);
  const s = side(NOW, rowsOf('a', 'b')); s.word('a', 'review'); s._render(); picture(); ok(s.did.length === 0 && s.draws === 1 && s.asked === 1, 'a whole draw between has the words already: nothing is written again', { did: s.did, draws: s.draws });
  s.word('b', 'review'); picture(); ok(s.did.join() === 'b,fit', '…and the next word is written as any other', s.did);
}

console.log('③ ITS PLACE');
{
  const up = async (M, o = {}) => { const rows = rowsOf('a', 'b', 'c', 'd'), s = side(M, rows, o); moves = []; s.word('d', 'blocked'); picture(); return { drawn: s.drawn(), moves: moves.join(), rows: rows.map((r) => r.key).join(), turned: s.turned }; };
  const now = await up(NOW), flat = await up(NOW, { flat: true });
  ok(J(now) === J({ drawn: 'd,a,b,c,the end', moves: 'd', rows: 'd,a,b,c', turned: 1 }), 'the one that is blocked now goes to the front, alone; whoever starts them by ▶ has the new order', now);
  ok(flat.drawn === now.drawn && flat.moves === 'd', 'in the flat list its row goes with it, the bars of its groups included', flat);
  const stays = await up(await without('placeCards(o.box, is, moved); ', '', 'stays-where-it-was')), round = await up(await without('  for (let i = drawn.length - 1; i >= 0; i--) if (moved(drawn[i])) put(i);\n', '', 'the-others-move'));
  ok(stays.drawn === 'a,b,c,d,the end', 'RED (nobody moves it): the list says «blocked» at its end', stays); ok(round.drawn === now.drawn && round.moves !== 'd', 'RED (no matter whose word it was): the others are taken out and put back round it', round);
  const tail = await up(NOW, { n: 2 }); ok(tail.drawn === 'a,b,c,d,the end' && tail.turned === 0, 'whoever stands behind those that go by status stays there', tail);
  const s = side(NOW, rowsOf('a', 'b', 'c')); s.word('c', 'blocked'); s.word('a', 'done'); moves = []; picture(); ok(s.drawn() === 'c,b,a,the end' && moves.length === 2, 'two words, two moves', { drawn: s.drawn(), moves });
  const gone = side(NOW, rowsOf('a', 'b')); gone.box.up = null; gone.word('b', 'blocked'); picture(); ok(gone.drawn() === 'a,b,the end' && gone.turned === 0, 'a list that is not on the page any more is left alone');
}

console.log('④ UNDER A STATE FILTER');
{
  const at = async (M, state) => { const s = side(M, rowsOf('a', 'b'), { filter: 'blocked' }); s.word('a', state); picture(); return { draws: s.draws, did: s.did.length }; };
  const comes = await at(NOW, 'blocked'), stays = await at(NOW, 'review'), red = await at(await without('return false; }\n    const wrote', '{ } }\n    const wrote', 'nobody-asks'), 'blocked');
  ok(comes.draws === 1 && comes.did === 0, 'a word that lets its row in: the list is drawn, and nothing is written beside it', comes); ok(stays.draws === 0, 'a word that leaves it out as before: no draw', stays); ok(red.draws === 0, 'RED (nobody asks): the row that is blocked now is not on the list of the blocked', red);
  const T = text(TASKS), says = T.indexOf('this._flatRows = { box: list,'), empty = T.indexOf("empty.className = 'empty-hint task-view-empty';"); ok(says > 0 && empty > says, 'a list on which nobody is says so too, before it is left empty (the page: test-sidebar-scroll)', { says, empty });
}

console.log('⑤ WHAT GOES ALONG');
{
  const s = side(NOW, [{ key: '~new', webuiId: 't2' }, { key: 'b' }]); s._sessionStatuses = { 'webui:t2': { state: 'review' } }; s._statusWords(['webui:t2']); picture(); ok(s.did.join() === '~new,fit', 'a conversation that has no id of its own yet is found by its window', s.did);
  const BRING = '    for (const [r, s] of is) { for (const k of Object.keys(r)) if (!(k in s)) delete r[k]; Object.assign(r, s); }\n', ASK = '    if (cards.some((c) => { const s = is.get(c._row); return !!s && wholeOf(s) !== wholeOf(c._row); })) return -1;\n';
  const along = (M) => {
    const rows = [{ key: 'a', at: 3, steps: '3/5', was: 1 }, { key: 'b', at: 2, webuiId: 't1', says: { is: 'working' } }, { key: 'c', at: 1 }], dark = [{ key: 'z', steps: '1/2' }, { key: 'two', steps: 'x' }, { key: 'two', steps: 'y' }];
    const s = side(M, rows, { dark, live: [{ key: 'c', at: 9 }, { key: 'a', at: 3, steps: '4/5' }, { key: 'b', at: 2, webuiId: 't1', says: { is: 'idle' } }, { key: 'z', steps: '2/2' }, { key: 'two', steps: 'n' }, { key: 'two', steps: 'n' }] });
    s.word('b', 'review'); picture(); const first = s.did.join(), n = s.did.length; s.word('b', 'working'); picture();
    return { first, then: s.did.slice(n).join(), drawn: s.drawn(), draws: s.draws, a: J(rows.find((r) => r.key === 'a')), dark: dark.map((r) => r.steps).join() };
  };
  const now = along(NOW), red = along(await without(BRING, '', 'as-they-were-drawn'));
  ok(J(now) === J({ first: 'a 4/5,b idle,fit,fit', then: 'b idle,fit', drawn: 'b,c,a,the end', draws: 0, a: '{"key":"a","at":3,"steps":"4/5"}', dark: '2/2,x,y' }), 'a word of b, and a list came since the draw: the steps on the card of a, a terminal\'s own word, the place of c by its time and a folder that is drawn later are of now; the next word asks nobody again', now);
  ok(red.first === 'b working,fit' && red.drawn === 'b,a,c,the end' && red.dark === '1/2,x,y', 'RED (each row as it was drawn): «3/5» stands beside the new word, and c where it stood', red);
  const whole = (M) => { const s = side(M, [{ key: 'a', status: 'stopped' }, { key: 'b' }], { live: [{ key: 'a', status: 'stopped', stopReason: 'ended' }, { key: 'b' }] }); s.word('b', 'review'); picture(); return `${s.draws} ${s.did.join()}`; };
  const w = whole(NOW), wr = whole(await without(ASK, '', 'nobody-asks-for-it')); ok(w === '1 ' && wr === '0 b,fit', 'a card shows why its conversation stopped, and that is another reason now: the list is drawn whole. RED: nobody asks, and it says the old one', { w, wr });
}

console.log('⑥ THE ⚠ OF THE GROUPS');
{
  const cut = (from) => { const t = text(TASKS), i = t.indexOf(from); if (i < 0) throw new Error('no ' + from); return t.slice(i, t.indexOf('\n  };\n', i) + 6); };
  const parts = `${cut('  proto.refreshTaskAttention = function() {')}${cut('  proto._attnOn = function() {')}`;
  const on = (code, tab = 'tasks', said = []) => {
    const proto = {}; new Function('proto', code)(proto); let waits = [], draws = 0;
    const s = Object.assign(Object.create(proto), { app: { getWaitingSessionKeys: () => new Set(waits) }, _sessionStatuses: {}, _sessionDigest: 'one', _activeTab: tab, el: null, anyTaskAttention: () => false, _statusWords(keys) { said.push(keys.join('+')); }, _render() { draws++; this._attnDrawn = this._attnOn(); } });
    const got = [], step = (f) => { const n = draws; f(); s.refreshTaskAttention(); got.push(draws - n); };
    s._render(); s.refreshTaskAttention();
    step(() => { s._sessionStatuses = { a: { state: 'blocked' } }; s._attnDrawn.states = s._attnOn().states; });   // written on the board already
    step(() => { s._sessionStatuses = { a: { state: 'done' } }; s._statusOwed = {}; });                              // it waits for the next picture
    step(() => { s._statusOwed = null; s._sessionStatuses = { a: { state: 'review' } }; });                          // nobody wrote it
    step(() => { waits = ['claude:a']; });                                                                           // a window waits for the person
    step(() => { s._sessionDigest = 'two'; s._render(); });                                                          // the list was drawn anew a moment ago
    step(() => { waits = ['claude:b']; });                                                                           // another one waits in its place
    step(() => { s._runTimer = 1; waits = ['claude:c']; });                                                          // …and a draw is owed already (⑩)
    return tab === 'tasks' ? got.join() : said.join();
  };
  const now = on(parts), red = on(anchored(parts, " && !(was && was.rest === on.rest && (was.states === on.states || this._statusOwed))", '', 'always'));
  const twice = on(anchored(parts, 'if (!this._runTimer) this._render();', 'this._render();', 'beside-what-is-owed'));
  ok(now === '0,0,1,1,1,1,0' && twice === '0,0,1,1,1,1,1', 'a word that is written on the board, or waits for the next picture, draws it no second time; one that nobody wrote, a window that waits and a new list do; where a draw is owed it has them along. RED: one more beside it', { now, twice });
  ok(red === '1,1,1,1,2,1,0', 'RED (as it was): each draws the board, and a new list twice', red);
  const chips = on(parts, 'folders'), none = on(anchored(parts, 'if (moved.length) this._statusWords(moved);', '', 'waits-for-a-draw'), 'folders');
  ok(chips === 'claude:a,claude:b+claude:a,claude:c+claude:b' && none === '', 'on the list of folders the cards of those whose window began or ceased to blink are written in place. RED: nobody writes them until the list is drawn', { chips, none });
}

console.log('⑦ WHOEVER GOES BY STATUS SAYS SO');
{
  const OWN = { 'src/lib/sidebar-team.js': { 'this._sortSessions(own);': 'both boards say it where they draw them' }, 'src/lib/sidebar-column.js': { 'this._sortSessions?.(live);': 'the next lines: the questions first, and then said' } };
  const open = (files) => files.flatMap(([f, t]) => t.split('\n').filter((l) => /this\._sortSessions(\?\.)?\((?!a\))/.test(l) && !/this\._ordered(\?\.)?\(/.test(l) && !Object.keys(OWN[f] || {}).some((k) => l.includes(k))).map((l) => `${f}: ${l.trim().slice(0, 90)}`));
  const files = fs.readdirSync(path.join(REPO, 'src/lib')).filter((f) => /^sidebar.*\.js$/.test(f)).map((f) => [`src/lib/${f}`, text(`src/lib/${f}`)]), now = open(files);
  ok(now.length === 0, 'each list that is put in the order of the status is said to be, so that a word moves its card there', now);
  ok(Object.entries(OWN).every(([f, o]) => Object.keys(o).every((k) => text(f).includes(k))) && /_ordered\?\.\(kids \|\| el, members/.test(text('src/lib/sidebar-team.js')) && text('src/lib/sidebar-tasks.js').includes('this._ordered(sessionsDiv, rows, { n: own.length, then: inOrder });') && text('src/lib/sidebar-column.js').includes('asksFirst(live); this._ordered(list, live,'), 'and each row of the table stands');
  ok(open([['src/lib/sidebar-new.js', '    this._sortSessions(items);\n']]).length === 1, 'RED CONTROL: a list that says nothing is named');
}

console.log('⑧ WHAT A CARD READS OF ITS ROW');
{
  const CARD = text('src/lib/session-card.js'), SB = text('src/lib/sidebar.js'), W = text(WORD), reads = (src) => new Set([...src.matchAll(/\bs\.([a-zA-Z]+)/g)].map((m) => m[1]));
  const at = (src, from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i); if (i < 0 || j < 0) throw new Error('no ' + from); return src.slice(i, j); };
  const gated = new Set([...reads(at(SB, 'const digest = JSON.stringify(this._allSessions.map(', '\n')), ...[...at(SB, 'const LIVE_SESSION_FACTS = Object.freeze({', '\n});').matchAll(/^\s*(?:[^\n/]*\}, )?(\w+): \{ digest: \(v\)/gm)].map((m) => m[1])]), whole = reads(at(W, 'const wholeOf = (s) =>', '\n'));
  const HERE = { auth: 'billMark', todo: 'stepsMark', startedAt: 'startedNow', staleAt: 'staleNow', stash: 'patchStashHints: at each list' }, HAND = { sessionId: 'its name', backend: 'its name', pid: 'a press reads it, and the row was brought along', tmuxTarget: 'as pid' };
  const open = (src) => [...reads(at(src, 'function billMark(s) {', '\n/** r11177 K1')), ...reads(src.slice(src.indexOf('export function renderSessionCard(')))].filter((k) => !gated.has(k) && !whole.has(k) && !(k in HERE) && !(k in HAND));
  const now = open(CARD); ok(now.length === 0 && gated.size > 15 && whole.size > 5, 'each of them asks for a draw by itself, is written in place, or has the list drawn whole at the next word', { now, gated: gated.size, whole: [...whole] });
  const paints = at(CARD, '  card._factsNow = () => {', '\n  };'); ok(['billMark(s)', 'stepsMark(s)', 'startedNow?.()', 'staleNow?.()'].every((x) => paints.includes(x)) && /patchStashHints\(this\.listEl, msg\.sessions\)/.test(SB), 'and whoever writes in place is asked for it');
  ok(J(open(CARD + '\nconst x = (s) => s.newFact;')) === J(['newFact']), 'RED CONTROL: a new one that nobody told is named', open(CARD + '\nconst x = (s) => s.newFact;'));
}

console.log('⑨ WHAT WAS CLEARED');
{
  const D = createRequire(import.meta.url)(path.join(REPO, 'src/task-delta.js')), T = text(TASKS), cut = (from) => { const i = T.indexOf(from); if (i < 0) throw new Error('no ' + from); return T.slice(i, T.indexOf('\n  };\n', i) + 6); };
  const on = (code, act) => { const proto = {}, said = []; new Function('proto', 'clears', 'metaChanged', code)(proto, D.clears, D.metaChanged); act(Object.assign(Object.create(proto), { app: {}, _sessionStatuses: { a: { state: 'working' } }, _render() { said.push('drawn'); }, refreshTaskAttention() { said.push('asked'); }, _statusWords(k) { said.push('word ' + k.join('+')); }, _drawRun() { this._render(); } })); return said.join(); };
  const st = (s) => { s._takeStatuses({ a: { state: 'working' } }, { cleared: [{ key: 'a', ats: [1] }] }, { statuses: {} }); s._takeStatuses({ a: { state: 'done' } }, {}, { statuses: { a: { state: 'done' } } }); s._takeStatuses({ a: { state: 'done' } }, {}, { statuses: { a: { state: 'done' } } }); };
  const TAKE = cut('  proto._takeStatuses = function(next, msg, delta) {'), now = on(TAKE, st), red = on(anchored(TAKE, 'if (cleared.length) { this._render(); this.refreshTaskAttention(); }\n    else if', 'if', 'no-word-no-draw'), st);
  ok(now === 'drawn,asked,word a' && red === 'word a', 'an entry of a status\'s history: the list is drawn at once; a word that moved is written, and the same once more is nothing. RED: the words stay on the open card', { now, red });
  const log = (tab) => (s) => { s._activeTab = tab; const go = (patch) => s._afterTasksChange({ changed: [{ id: 'T', patch }] }); go({ progress: [{ id: 'p' }] }); go({ progressSet: [{ id: 'p', clearedAt: 1 }] }); go({ title: 'another' }); };
  const AFTER = cut('  proto._afterTasksChange = function(msg) {'), folders = on(AFTER, log('folders')), board = on(AFTER, log('tasks')), was = on(anchored(AFTER, 'if (clears(msg)) this._render(); else if', 'if', 'the-board-for-what-it-draws'), log('folders'));
  ok(folders === 'asked,drawn,asked,asked' && board === 'asked,drawn,asked,drawn,asked' && was === 'asked,asked,asked', 'an Activity line: a new one draws nothing, a cleared one draws the list on every tab. RED: what stands drawn keeps the group with the words in it', { folders, board, was });
}

console.log('⑩ A RUN OF CHANGES IN THE GROUPS');
{
  const AS_IT_WAS = { from: '    if (this._runTimer) return; const at', to: '    this._render(); return; const at', name: 'each-at-once' }, UNDER_THE_HAND = { from: ' && !this._handOn(at)', to: '', name: 'under-the-hand' };
  const real = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, performance: Object.getOwnPropertyDescriptor(globalThis, 'performance'), document: globalThis.document };
  /** the list with a clock of its own: `acts` [[at, what]], what: 'change', 'whole' (a whole draw for another reason), or an event [where, its name] → when it was drawn, and with how many of the changes */
  const play = (M, acts, until = 30000) => {
    let T = 0, n = 0, id = 0, due = []; const drawn = [], list = Object.assign(new EventTarget(), { contains: () => true, matches: () => true }), page = Object.assign(new EventTarget(), {});
    globalThis.setTimeout = (f, ms) => { due.push({ f, at: T + ms, id: ++id }); return id; }; globalThis.clearTimeout = (x) => { due = due.filter((d) => d.id !== x); }; Object.defineProperty(globalThis, 'performance', { configurable: true, writable: true, value: { now: () => T } }); globalThis.document = page;
    try {
      class Side { } M.installSidebarStatus(Side); const s = Object.assign(new Side(), { listEl: list, _render() { this._runDrawn(); drawn.push(`${T}:${n}`); } }); s._handHeard();
      const all = acts.map(([at, what]) => ({ at, f: () => { if (what === 'change') { n++; s._drawRun(); } else if (what === 'whole') s._render(); else (what[0] === 'list' ? list : page).dispatchEvent(new Event(what[1])); } }));
      for (;;) { const next = [...all, ...due].filter((d) => d.at <= until).sort((a, b) => a.at - b.at || (a.id || 0) - (b.id || 0))[0]; if (!next) break; T = next.at; const i = all.indexOf(next); if (i >= 0) all.splice(i, 1); else due = due.filter((d) => d !== next); next.f(); }
    } finally { globalThis.setTimeout = real.setTimeout; globalThis.clearTimeout = real.clearTimeout; Object.defineProperty(globalThis, 'performance', real.performance); globalThis.document = real.document; }
    return drawn.join(' ');
  };
  const bad = async ({ from, to, name }) => without(from, to, name), was = await bad(AS_IT_WAS), hands = await bad(UNDER_THE_HAND);
  const ten = [0, 200, 400, 600, 1500, 1600, 4000, 4100, 9000, 9050].map((t) => [t, 'change']), now = play(NOW, ten), red = play(was, ten);
  ok(now === '0:1 1000:4 2000:6 4000:7 5000:8 9000:9 10000:10' && red.split(' ').length === 10, 'ten changes in ten seconds: the first is drawn at once, no two draws within a second, and the last one is drawn. RED (as it was): ten draws', { now, red });
  const between = play(NOW, [[0, 'change'], [200, 'change'], [500, 'whole'], [700, 'change']]); ok(between === '0:1 500:2 1500:3', 'a whole draw for another reason has along what was owed, and the next one keeps its distance from it', between);
  const held = (M, from, to) => play(M, [[0, 'change'], [100, from], [200, 'change'], [2600, to]]), kinds = [[['list', 'pointerdown'], ['page', 'pointerup']], [['list', 'dragstart'], ['page', 'dragend']], [['list', 'input'], ['list', 'focusout']]];
  const kept = kinds.map(([a, b]) => held(NOW, a, b)), gone = kinds.map(([a, b]) => held(hands, a, b));
  ok(kept.every((x) => x === '0:1 2600:2' || x === '0:1 2700:2') && gone.every((x) => x === '0:1 1000:2'), 'a row that is pressed, one that is dragged, a field that is written in: the list is drawn as that ends. RED: it goes from under the hand', { kept, gone });
  const lost = play(NOW, [[0, 'change'], [100, ['list', 'dragstart']], [200, 'change']]), over = play(NOW, [[0, 'change'], [100, ['list', 'dragstart']], [200, 'change'], ...Array.from({ length: 30 }, (_, i) => [600 + i * 500, ['page', 'dragover']]), [15600, ['page', 'drop']]]);
  ok(lost === '0:1 10100:2' && /^0:1 15[67]00:2$/.test(over), 'a hand whose end nobody told keeps nothing back for good, and one that holds something for longer is still a hand', { lost, over });
}
report();
