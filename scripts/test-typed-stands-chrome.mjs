#!/usr/bin/env node
// test-typed-stands-chrome — WHAT A PERSON TYPED STANDS WHILE THE PAGE DRAWS AGAIN, and goes only by their own press (row B-b4ff; 主开发 r18867: the Activity
// note of a Task Group, first). Heavy, chrome: a scratch hub, its page, its own groups, real presses and typing. Beside each scene its RED: the same presses on
// a copy of that file with the old fault put back.
//   A DRAW takes the box out: the log window at a conversation's first line in that group; the Task Group window, its log empty, at another group's new name
//     and at the first line of its own log; the same window while the groups cannot be read. It stands, and NOTHING IS SENT.
//   NOBODY LEFT IT: the page goes to the back (another tab in front), the window is closed on another device. Nothing is sent; back, then left: sent, once.
//   REFUSED, or no hub: the words come back and it is said why; «Saved…» stands behind a yes alone.
//   TAKEN, its answer lost: the note stands in the group once, also when it is left again.
//   (seen in a picture of it) A LINE the page hears behind the hub's answer is one row.
//   …and the other boxes that save as they are left: a Context row's key file, the Backlog's «+ Park an item».
//   AN ACT ON THE CONTEXT TABLE changes its own row alone (r19123); what was typed for a row that is gone stands under the table. A row is itself under a new path (round 987), and one
//     that was opened to more groups meanwhile takes no path typed before that.
//   THE OPEN EDITOR of a Backlog item stands over another tab, a draw and its window's end (r19123).
//   TOO LONG (r19123): nothing is sent, the line under the box says by how much, and the words stand until they are shortened.
// Run: node scripts/test-typed-stands-chrome.mjs [--shots <dir>]   (SKIPs without chrome)
import fs from 'node:fs';
import { stillPresser } from './scratch.mjs';
import { typedPage, NO_TYPE, NO_ACTION } from './lib/typed-page.mjs';

const { ok, end, J, sleep, CDP_PORT, target, cdp, evalJs, until, run, shot, press, type, key, val, text, inUse, over, sent, noToasts, scene, all, holds, group, line } = await typedPage('typed-stands', { copies: { before: {
  'blur-commit.js': [["left(input, () => commit('blur')); });", "afterPointerUp(() => commit('blur')); });"], ['export function left(input, fn) {\n', 'export function left(input, fn) {\n  if (fn) { afterPointerUp(fn); return; }\n']],   // every «blur» a leaving
  'task-detail.js': [NO_TYPE, ["from './task-log.js';", "from './task-log-before.js';"], ["from './blur-commit.js';", "from './blur-commit-before.js';"], ["':scope > .empty-hint:only-child'", "'.empty-hint:only-child'"], ['if (viewer) viewer.render(); else sayHeld();', 'sayHeld();'],
    ['if (d || d === false) return;', 'if (d || !d) return;'], ['x_.onclick = () => rowAct(h, { keys: { drop: k } });', 'x_.onclick = () => patch({ ctx: (task.ctx || []).map((o) => (o === r ? { ...o, keys: keys.filter((v) => v !== k) } : o)) });'], ['if (words) { leftOver(h, words); gone = true; }', 'if (words) gone = true;'], ['note.dataset.noteOf = h.key; ', ''], ['wordsTyped.set(keyOf(), box.value); if (busy) return;', 'if (busy) return; wordsTyped.set(keyOf(), box.value);'], ['stored = words; if (', 'if ('], ['(sanitizeRow({ path: a.set.path }) || {}).path', 'a.set.path'], ['for (const [k, words] of [...m]) if (', 'for (const [k, words] of [...m]) if (null && '], ["add.value = keyTyped.get(rk) || '';", ''], ['if (line.stops() || !await send(words)) break;', 'if (!await send(words)) break;'], ['box.value = wordsTyped.has(keyOf()) ? wordsTyped.get(keyOf()) : stored;', 'box.value = stored;']],
  'task-log.js': [NO_ACTION, ["from './blur-commit.js';", "from './blur-commit-before.js';"], ['(state.noteBox || (state.noteBox = makeNoteBox()))', 'makeNoteBox()'], ['if (r && !r.error) continue;', 'if (!r || !r.error) continue;'], ['state.noteEnds?.(); parkEnds(); ', ''], ['if (!note || over.stops()) return;', 'if (!note) return;'], ['if ([addOver, ...(typedDetail ? [detOver] : [])].map((x) => x.stops()).includes(true)) return;', ''], ['if (!text || [tiOver, taOver].map((x) => x.stops()).includes(true)) return;', 'if (!text) return;'], ['return older.list.filter((p) => !has.has(keyOf(p))).concat(live); };', 'return older.list.concat(live); };']],
}, drawn: {   // round 987: a row's new path in a map for as long as the window stands; the box compared, its words kept and its caret looked for by the row as it was drawn; an act that says nothing of what it saw; a refused path let go
  'task-detail.js': [NO_TYPE, ['let handles = [];', 'let handles = []; const renamed = new Map();'], ['const was = h.key; h.key = to; h.next = null;', 'const was = h.key; h.key = to; h.next = null; renamed.set(was, to);'], ['if (!a || ((h.gone || h.said) && a.remove)) return true;', 'if (!a) return true;'], ['{ path: h.key }), ...a', '{ path: ctxNow().some((o) => o.path === h.key) ? h.key : renamed.get(h.key) || h.key }), ...a'],
    ['(text === h.key && !h.next ? null : ', '(text === r.path ? null : '], ["return wordsBox(note, () => 'note:' + h.key,", "const at = 'note:' + h.key; return wordsBox(note, () => at,"], ['[data-note-of="${CSS.escape(_ae._row.key)}"]', '[data-note-of="${CSS.escape(_ae.dataset.noteOf)}"]'], ['...(to ? { expect: { share: saw.share, children: saw.children } } : {})', ''], ["pathAnswer('+add', text, d, why, addInput);", ''],
    [", [byRow, '']]) if (m.has(of + was))", ']) if (m.has(of + was))'], ['for (const f of fields) fieldEnds(f);', 'for (const f of fields) f.destroy();'], ['[[notTaken, (n) => n.text], [unresolved, (v) => v]])', '[[notTaken, (n) => n.text]])'], ["const to = h.share ? null : 'ro';", "const to = r.share ? null : 'ro';"], ['if (a.remove) gone = h.said = true; if (words)', 'if (a.remove) return gone = true; if (words)'], ['const on = h.tags.includes(key);', 'const on = tags.includes(key);']],
}, live: {   // …the same as it is now, but for what a path was typed upon (the tags as they are at the press), the field that waits behind its tab (it is let run), a window that another device closes (asked for as if a person had left it), a tag's direction (read as its turn comes) and the table a draw reads (a broadcast behind this window's own answer)
  'task-detail.js': [NO_TYPE, [' task = sidebar._taskById(taskId) || task;', ''], ['const saw = h.typed || seenNow(h);', 'const saw = seenNow(h);'], ['if (h.waits && h.waits !== pf && text !== h.key) {', 'if (null) {'], ['if (!byPerson) {', 'if (null) {'], ['pressRow(h, r, () => { h.share = to; }, { set: { share: to } });', "rowAct(h, () => ({ set: { share: h.share ? null : 'ro' } }));"]],
}, late: {   // r18889: «is it drawn» asked too late, behind the press that hides its pane
  'blur-commit.js': [['if (inUse(input) || !drawn(input)) return;', 'if (inUse(input)) return;'], ['if (input.isConnected !== false) afterPointerUp(', 'if (input.isConnected !== false && drawn(input)) afterPointerUp(']],
  'task-log.js': [NO_ACTION, ["from './blur-commit.js';", "from './blur-commit-late.js';"]],
}, twice: {   // r18915: a note, and an item, know nothing of what the hub took behind a lost answer
  'task-log.js': [NO_ACTION, ['headOf(here) === progAdd.value.trim();', 'headOf(here) === null;'], ['if (here.back.some(isIn)) layBack(', 'if (null) layBack('], ['if (!sent || state.blAdding || !now) return;', 'return;']],
}, under: {   // round 972: the box set anew under the caret and an open input method; an item laid under a caret, and a browser's fill, taken for the person's words
  'task-log.js': [NO_ACTION, ['if (at) box.setSelectionRange(', 'if (null) box.setSelectionRange('], ['if (!h.composing) fn();', 'if (h) fn();'], ['if (draft[f] === draft.opened[k])', 'if (null)'], ['if (under.length && mine.told !== over)', 'if (null)'], ["if (o && state.blFocus && ['add', 'addDetail'].includes(state.blFocus.where)) {", 'if (null) {'], ["text: x.fill && x.text !== state.blLaid ? '' : x.text,", 'text: x.text,']],
} }, probe: `export { openTaskDetail as detailBefore } from './src/lib/task-detail-before.js'; export { openTaskDetail as detailDrawn } from './src/lib/task-detail-drawn.js'; export { openTaskDetail as detailLive } from './src/lib/task-detail-live.js'; export { openTaskLog as logBefore } from './src/lib/task-log-before.js'; export { openTaskLog as logLate } from './src/lib/task-log-late.js'; export { openTaskLog as logTwice } from './src/lib/task-log-twice.js'; export { openTaskLog as logUnder } from './src/lib/task-log-under.js';` });
const toasts = () => evalJs(`[...document.querySelectorAll('#global-toasts .global-toast-body')].map((x) => x.textContent).join(' | ')`);
/** what a box's words were sent as since the last look: a note, a Backlog row, a row's key files */
const sentWords = async () => (await sent()).map((x) => x.body?.note || x.body?.backlogAdd?.text || x.body?.ctxRow?.keys?.add || (x.body?.ctx && x.body.ctx.flatMap((c) => c.keys || []).join())).filter(Boolean);
/** a finger on `sel`: the release comes before the press the browser makes of it, and with that press the box is left → what the page heard */
const finger = stillPresser({ evalJs, cdp }), tap = async (sel) => { await run(`window.__finger = null; document.addEventListener('pointerdown', (e) => { window.__finger = e.pointerType; }, { once: true, capture: true })`); const hit = await finger(sel, { touch: true }); await sleep(400); return hit && evalJs('window.__finger'); };
/** another tab of the browser in front of the page, and back. Counted in the page: the «blur» its box heard while it was still the one in use */
const away = async (sel) => {
  await run(`const b = document.querySelector(${J(sel)}); window.__heard = 0; b.addEventListener('blur', () => { if (document.activeElement === b) window.__heard++; })`);
  const tab = async (what, how = 'GET') => (await fetch(`http://127.0.0.1:${CDP_PORT}/json/${what}`, { method: how })).text(), { id } = JSON.parse(await tab('new?about:blank', 'PUT')); await tab(`activate/${id}`); let how = 'another tab', heard = await until('window.__heard > 0', 3000);
  if (!heard) { how = 'the focus taken from the page'; await cdp('Emulation.setFocusEmulationEnabled', { enabled: true }); await sleep(200); await cdp('Emulation.setFocusEmulationEnabled', { enabled: false }); heard = await until('window.__heard > 0', 3000); }
  await sleep(500); return { heard, how, back: async () => { await tab(`close/${id}`); await tab(`activate/${target.id}`); await cdp('Page.bringToFront'); await sleep(400); } };
};

const notesOf = (id) => evalJs(`(async () => (await (await __ts.real('/api/tasks/${id}/progress')).json()).entries.map((p) => p.note))()`), rowOf = (id) => evalJs(`(async () => (await (await __ts.real('/api/tasks')).json()).tasks.find((x) => x.id === ${J(id)}))()`);
const change = (id, patch) => run(`await __ts.real('/api/tasks/${id}', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: ${J(J(patch))} })`);
const BOX = '.task-log-progadd', PARK = '.task-log-add:not(.task-log-progadd)', HALF = 'half a sen', FIND = '.task-log-search', SAVED = 'Saved when you left the box', TAB = (k) => `.task-detail-tabs .sidebar-subtab[data-tab="${k}"]`;
const openLog = async (now, id, tab = 'activity', old = 'logBefore') => { await run(`${now ? 'app.openTaskLog' : `__typedProbe.${old}.bind(null, app)`}(${J(id)}, { tab: '${tab}' })`); const there = await until(`!!document.querySelector('.task-log-body')`); await sleep(300); return there; };
const openGroup = async (now, id, tab, old = 'detailBefore') => { await run(`${now ? 'app.openTaskDetail' : `__typedProbe.${old}.bind(null, app)`}(${J(id)}, { tab: '${tab}', full: true })`); const there = await until(`!!document.querySelector('.task-detail-tabs')`); await sleep(300); return there; };
const half = async (sel = BOX, words = HALF) => { await press(sel); await type(words); await run(`document.querySelector(${J(sel)}).dataset.was = '1'`); await sent(); };
const stands = async (sel = BOX) => ({ same: await evalJs(`document.querySelector(${J(sel)})?.dataset.was === '1'`), inUse: await inUse(sel), words: await val(sel), sent: await sentWords() });
const whole = (x) => !!x && x.same && x.inUse && x.words === HALF && x.sent.length === 0;

// ── A DRAW takes the box out ──
{
  const [N, O] = await scene('the log window, a conversation\'s first line:', async (s, now) => {
    const id = await group(now ? 'note-now' : 'note-before'); await line(id, 'the first', 'one'); await openLog(now, id); await half(); await run(`document.querySelector('.task-log-head').dataset.was = '1'`);
    await line(id, 'from another conversation', 'two'); s.drawn = await until(`!!document.querySelector('.task-log-head') && !document.querySelector('.task-log-head[data-was]')`, 5000); await sleep(600);
    s.is = await stands(); s.inTheGroup = (await notesOf(id)).includes(HALF); if (now) { await shot('note-log-window'); await type('tence'); await key('Enter', 13); await sleep(500); s.notes = await notesOf(id); s.empty = await val(BOX); }
  });
  ok(holds(() => N.drawn && O.drawn), 'the log window: premise, both: a conversation\'s first line in the group drew the tab anew', [N, O]);
  ok(holds(() => whole(N.is) && !N.inTheGroup), 'the log window: half a sentence stands over it, still in use, and NOTHING IS SENT', N);
  ok(holds(() => J(N.notes.filter((x) => x.startsWith('half'))) === J(['half a sentence']) && N.empty === ''), 'the log window: …ended with Enter it is in the group, whole and once', N.notes);
  ok(holds(() => !O.is?.inUse && O.inTheGroup === true && J(O.is.sent) === J([HALF])), 'the log window: RED: what stood in the box is IN THE GROUP, nobody having pressed anything', O);

  const other = await group('another-group');
  const [G, H] = await scene('the Task Group window, its log empty:', async (s, now) => {
    const title = now ? 'empty-now' : 'empty-before', id = await group(title); await openGroup(now, id, 'activity'); s.empty = await until(`!!document.querySelector('.task-detail-body .task-log-body .empty-hint:only-child')`); await half();
    await change(other, { title: `renamed ${title}` }); s.told = await until(`app.sidebar._taskById(${J(other)}).title === 'renamed ${title}'`, 5000); await sleep(500); s.is = await stands();
    if (now) { await run(`document.querySelector('.task-log-head').dataset.was = '1'`); await line(id, 'the first line here', 'one'); s.line = await until(`document.querySelector('.task-detail-body .task-log-body').textContent.includes('the first line here') && !document.querySelector('.task-log-head[data-was]')`, 5000); await sleep(500); s.overLine = await stands(); await shot('note-group-window'); await run(`document.querySelector('${BOX}').value = ''`); }
  });
  ok(holds(() => G.empty && H.empty && G.told && H.told), 'the Task Group window: premise, both: an empty log, half a sentence in its box, another group renamed', [G, H]);
  ok(holds(() => whole(G.is)), 'the Task Group window: the same box, still in use, nothing sent', G);
  ok(holds(() => G.line && !!G.overLine && whole(G.overLine)), 'the Task Group window: …and over the first line of its own log, which drew the tab anew', G.overLine);
  ok(holds(() => !H.is?.same && J(H.is?.sent) === J([HALF])), 'the Task Group window: RED: it opens its tab anew at another group\'s new name, and the half sentence is sent', H);

  const [K, L] = await scene('the groups cannot be read for a while:', async (s, now) => {
    const id = await group(now ? 'held-now' : 'held-before'); await line(id, 'the first', 'one'); await openGroup(now, id, 'settings'); await press(TAB('activity')); await until(`!!document.querySelector('${BOX}')`); await half();
    await run(`__ts.on['GET /api/tasks'] = { unread: { code: 'torn' } }; app.sidebar._fetchTasks()`); s.held = await until(`document.querySelector('.task-detail-body').textContent.includes('cannot be read right now') && !document.querySelector('${BOX}')`, 5000); await sleep(400); s.sent = await sentWords();
    await run(`delete __ts.on['GET /api/tasks']; app.sidebar._fetchTasks()`); s.lifted = await until(`!!document.querySelector('${BOX}')`, 5000); await sleep(300); s.words = await val(BOX); s.after = await sentWords(); s.inTheGroup = (await notesOf(id)).includes(HALF); await run(`document.querySelector('${BOX}').value = ''`);
    if (now) {   // …the caret goes nowhere as they read again: a person who typed in the Backlog's box, and went to another one meanwhile, types on there
      await press(TAB('backlog')); await until(`!!document.querySelector('${PARK}')`); await half(PARK); await run(`__ts.on['GET /api/tasks'] = { unread: { code: 'torn' } }; app.sidebar._fetchTasks()`); s.boxWent = await until(`!document.querySelector('${PARK}')`, 5000); await run(`document.body.insertAdjacentHTML('beforeend', '<textarea id="ts-else" style="position:fixed;left:0;bottom:0;z-index:99999"></textarea>'); document.getElementById('ts-else').focus()`);
      await run(`delete __ts.on['GET /api/tasks']; app.sidebar._fetchTasks()`); s.boxBack = await until(`!!document.querySelector('${PARK}')`, 5000); await sleep(300); s.caret = await inUse('#ts-else'); s.parked = await val(PARK); await run(`document.getElementById('ts-else').remove(); document.querySelector('${PARK}').value = ''`);
    }
  });
  ok(holds(() => K.held && L.held && K.lifted && L.lifted), 'the groups cannot be read: premise, both: the window said so over the half sentence, and filled in again', [K, L]);
  ok(holds(() => K.sent.length === 0 && K.after.length === 0 && K.words === HALF && !K.inTheGroup), 'the groups cannot be read: nothing is sent, and the half sentence is in its box when they read again', K);
  ok(holds(() => K.boxWent && K.boxBack && K.caret === true && K.parked === HALF), 'the groups cannot be read: …half an item in the Backlog\'s box is kept as well, and the caret stays where the person went meanwhile', K);
  ok(holds(() => J(L.sent) === J([HALF]) && L.words === ''), 'the groups cannot be read: RED: it is sent, and gone from the box', L);
}
// ── (seen in a picture of this suite) A LINE THE PAGE HEARS BEHIND THE HUB'S ANSWER ──
{
  const [N, O] = await scene('the log opened before the page heard the line:', async (s, now) => {
    const id = await group(now ? 'late-line-now' : 'late-line-before'), rows = () => evalJs(`[...document.querySelectorAll('.task-log-act')].map((r) => (r.textContent.match(/the (first|second)/) || [''])[0])`); await line(id, 'the first', 'one');
    await run(`app.sidebar._taskById(${J(id)}).progress = []`); await openLog(now, id); s.asked = await until(`document.querySelectorAll('.task-log-act').length === 1`, 5000); s.older = await rows(); await run('app.sidebar._fetchTasks()'); s.heard = await until(`app.sidebar._taskById(${J(id)}).progress.length === 1`, 5000); await sleep(300); await line(id, 'the second', 'one'); await sleep(400); s.rows = await rows(); if (now) await shot('log-one-row');
  });
  ok(holds(() => all([N, O], (s) => s.asked && s.heard && J(s.older) === J(['the first']))), 'the log opened before the page heard the line: premise, both: the hub answered with it', [N, O]);
  ok(holds(() => J(N.rows) === J(['the second', 'the first']) && O.rows.filter((x) => x === 'the first').length > 1), 'the log opened before the page heard the line: once it hears it, one line is one row; RED: it stands there twice or more', [N.rows, O.rows]);
}
// ── NOBODY LEFT IT ──
{
  const [N, O] = await scene('another tab in front:', async (s, now) => {
    const id = await group(now ? 'away-now' : 'away-before'); await line(id, 'the first', 'one'); await openLog(now, id); await half();
    const a = await away(BOX); s.heard = a.heard; s.how = a.how; s.sentAway = await sentWords(); await a.back(); s.is = await stands();
    if (now) { await type('tence'); await press(FIND); await sleep(600); s.notes = await notesOf(id); s.said = await toasts(); s.empty = await val(BOX); }
  });
  ok(holds(() => N.heard && O.heard), 'another tab in front: premise, both: the box heard «blur» while it was still the one in use', [N, O]);
  ok(holds(() => N.sentAway.length === 0 && whole(N.is)), 'another tab in front: nothing is sent, and back in front the half sentence is there, the box in use', N);
  ok(holds(() => J((N.notes || []).filter((x) => x.startsWith('half'))) === J(['half a sentence']) && N.empty === '' && N.said.includes(SAVED)), 'another tab in front: …then ended and left in earnest: it is sent as ever, whole and once, and that is said', N);
  ok(holds(() => J(O.sentAway) === J([HALF])), 'another tab in front: RED: the half sentence is sent as the page goes to the back', O);

  const [C, D] = await scene('the window closed on another device:', async (s, now) => {
    const id = await group(now ? 'closed-now' : 'closed-before'); await line(id, 'the first', 'one'); await openLog(now, id); await half();
    await run(`for (const w of [...app.wm.windows.values()]) if (w._taskLogId === ${J(id)}) app.wm.closeWindow(w.id)`); s.closed = await until(`!document.querySelector('${BOX}')`, 3000); await sleep(500); s.sent = await sentWords(); s.inTheGroup = (await notesOf(id)).includes(HALF);
    await openLog(now, id); s.again = await val(BOX); await run(`document.querySelector('${BOX}').value = ''`);
  });
  ok(holds(() => C.closed && D.closed && C.sent.length === 0 && !C.inTheGroup && C.again === HALF), 'the window closed on another device: nothing is sent, and the half sentence stands in the box when the window opens again', [C, D]);
  ok(holds(() => D.inTheGroup === true && D.again === ''), 'the window closed on another device: RED: the half sentence is in the group', D);
}
{
  const [N, O] = await scene('its window hidden by the page:', async (s, now) => {
    const id = await group(now ? 'hidden-now' : 'hidden-before'), show = (how) => run(`for (const w of [...app.wm.windows.values()]) if (w._taskLogId === ${J(id)}) w.element.style.display = '${how}'`); await line(id, 'the first', 'one'); await openLog(now, id); await half();
    await run(`window.__heard = 0; document.querySelector('${BOX}').addEventListener('blur', () => { window.__heard++; })`); await show('none'); s.heard = await until('window.__heard > 0', 3000); await sleep(500); s.sent = await sentWords(); await show(''); await sleep(200); s.words = await val(BOX); s.inTheGroup = (await notesOf(id)).includes(HALF); await run(`document.querySelector('${BOX}').value = ''`);
  });
  ok(holds(() => N.heard && O.heard), 'its window hidden by the page: premise, both: the box heard «blur»', [N, O]);
  ok(holds(() => N.sent.length === 0 && N.words === HALF && !N.inTheGroup && O.inTheGroup === true), 'its window hidden by the page (as a drag over another window\'s tabs does): nothing is sent and the words stand; RED: the half sentence is in the group', [N, O]);
}
// ── LEFT BY THE PERSON, each way there is ──
{
  const [N, O] = await scene('left by the person:', async (s, now) => {
    const id = await group(now ? 'left-now' : 'left-before'), WIN = '.window:has(.task-detail-tabs) .win-close'; await line(id, 'the first', 'one'); await openGroup(now, id, 'activity'); await until(`!!document.querySelector('${BOX}')`);
    await press(BOX); await type('by a press'); await press(FIND); await sleep(500); await press(BOX); await type('by touch'); await noToasts(); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true }); s.touched = await tap(FIND); await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await sleep(600); await press(BOX); await type('by Tab'); await key('Tab', 9); await sleep(500); await press(BOX); await type('by another tab of the window'); await press(TAB('backlog')); await sleep(600);
    const again = async () => { await until(`!!document.querySelector('${BOX}')`); await sleep(300); s.shown.push(await val(BOX)); }; s.shown = [];
    await press(TAB('activity')); await again(); await press(BOX); await type('by a press on its own tab'); await press(TAB('activity')); await sleep(600); await again();
    await press(BOX); await type('by closing the window'); await press(WIN); await sleep(700); await openGroup(now, id, 'activity'); await again(); s.notes = (await notesOf(id)).filter((x) => x.startsWith('by ')).reverse();
  });
  ok(holds(() => all([N, O], (s) => s.touched === 'touch' && J(s.notes) === J(['by a press', 'by touch', 'by Tab', 'by another tab of the window', 'by a press on its own tab', 'by closing the window']) && J(s.shown) === J(['', '', '']))), 'left by the person, by a press, by touch, by Tab, by another tab of the window, by its own tab or by closing it: the note is sent once, as before, and stands in no box after it', [N, O]);

  // …by a press in the strip of its frame: another window's tab, which is shown at the press itself
  const FRAME = '[data-host] ', winOf = (id) => `[...app.wm.windows.values()].find((w) => w._taskLogId === ${J(id)})`, tabOf = async (id) => `.tab-item[data-win-id="${await evalJs(`${winOf(id)}.id`)}"]`;
  const [S, R] = await scene('left by the person, another window\'s tab in the same frame:', async (s, now) => {
    const id = await group(now ? 'strip-now' : 'strip-late'), id2 = await group(now ? 'strip-other-now' : 'strip-other-late'); await line(id, 'the first', 'one'); await openLog(now, id, 'activity', 'logLate'); await openLog(true, id2);
    await run(`const a = ${winOf(id)}; a.content.dataset.host = '1'; app.wm.createTabChain(a, ${winOf(id2)}, { show: false })`); await until(`!!document.querySelector('${await tabOf(id2)}')`); await sleep(300); const own = await tabOf(id), other = await tabOf(id2), seenNow = () => evalJs(`document.querySelector('${FRAME}${BOX}').getClientRects().length > 0`);
    await press(FRAME + BOX); await type('by the strip'); await press(other); await sleep(600); s.said = await toasts(); s.hidden = !(await seenNow()); s.notes = [(await notesOf(id)).filter((x) => x === 'by the strip').length]; await press(own); await sleep(300); s.shown = [await seenNow(), await val(FRAME + BOX)]; await run(`document.querySelector('${FRAME}${BOX}').value = ''`);
    await press(FRAME + BOX); await type('by a finger there'); await noToasts(); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true }); s.touched = await tap(other); await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await sleep(600); s.hidden2 = !(await seenNow()); s.notes.push((await notesOf(id)).filter((x) => x === 'by a finger there').length); await press(own); await sleep(300); s.shown2 = await val(FRAME + BOX); await run(`document.querySelector('${FRAME}${BOX}').value = ''`);
  }, 'late');
  ok(holds(() => all([S, R], (s) => s.hidden && s.hidden2 && s.shown[0] && s.touched === 'touch')), 'another window\'s tab in the same frame: premise, both: pressed by mouse and by finger, the pane went, and came back at its own tab', [S, R]);
  ok(holds(() => J(S.notes) === J([1, 1]) && S.shown[1] === '' && S.shown2 === '' && S.said.includes(SAVED)), 'another window\'s tab in the same frame: the note is sent once each time, and the box is empty behind it', S);
  ok(holds(() => J(R.notes) === J([0, 0]) && R.said === ''), 'another window\'s tab in the same frame: RED, «is it drawn» asked behind the press: nothing is sent, and nothing is said', R);

  const [Y] = await scene('side by side, a tab of the other side pressed:', async (s, now) => {
    const ids = []; for (const k of ['left', 'right', 'right-two']) { ids.push(await group(`${k}-${now ? 'now' : 'before'}`)); await openLog(now || k !== 'left', ids.at(-1)); }
    await run(`const [a, b, c] = [${ids.map(winOf).join(', ')}]; a.content.dataset.host = '1'; a.element.style.width = '1100px'; app.wm.bindSplit(a, b, { side: 'right' }); app.wm.addToTabChain(a._tabChain, c, { afterId: b.id }, { show: false })`); const third = await tabOf(ids[2]); await until(`!!document.querySelector('${third}')`); await sleep(500);
    const shows = () => evalJs(`[${ids.map((i) => `${winOf(i)}.content.getClientRects().length > 0`).join(', ')}]`); s.before = await shows(); await half(FRAME + BOX); await press(third); await sleep(500); s.after = await shows(); s.is = await stands(FRAME + BOX); if (now) await shot('note-side-by-side'); await run(`document.querySelector('${FRAME}${BOX}').value = ''`);
  });
  ok(holds(() => J(Y.before) === J([true, true, false]) && J(Y.after) === J([true, false, true])), 'side by side: premise: the pressed tab came up on the right, the left side stayed', Y);
  ok(holds(() => whole(Y.is)), 'side by side: the caret and the half sentence stay on the left, and nothing is sent', Y);

  const [V, X] = await scene('left by the person, the log open in two windows:', async (s, now) => {
    const id = await group(now ? 'two-now' : 'two-before'), HERE = `.task-detail-body ${BOX}`, THERE = `.task-log:not(.task-log-embedded) ${BOX}`; await line(id, 'the first', 'one'); await openLog(now, id); await openGroup(now, id, 'activity'); await until(`!!document.querySelector('${HERE}')`); s.two = await evalJs(`document.querySelectorAll('${BOX}').length === 2`);
    await press(HERE); await type('once from here'); await press(TAB('backlog')); await sleep(600); s.shown = [await val(THERE)]; await press(TAB('activity')); await until(`!!document.querySelector('${HERE}')`); await sleep(200); s.shown.push(await val(HERE), await val(THERE));
    await press(HERE); await type('and once more'); await press('.window:has(.task-detail-tabs) .win-close'); await sleep(700); s.shown.push(await val(THERE)); await openGroup(now, id, 'activity'); await until(`!!document.querySelector('${HERE}')`); await sleep(200); s.shown.push(await val(HERE), await val(THERE)); s.notes = (await notesOf(id)).filter((x) => x.includes('once')).reverse();
  });
  ok(holds(() => all([V, X], (s) => s.two && J(s.notes) === J(['once from here', 'and once more']) && s.shown.length === 6 && s.shown.every((x) => x === ''))), 'left by the person, the log open in two windows: sent once, and it stands in neither box', [V, X]);
}
// ── REFUSED, or no hub ──
{
  const [N, O] = await scene('refused:', async (s, now) => {
    const id = await group(now ? 'refused-now' : 'refused-before'), at = `POST /api/tasks/${id}/progress`; await line(id, 'the first', 'one'); await openLog(now, id);
    await run(`__ts.on[${J(at)}] = { status: 503, code: 'TASK_GROUPS_UNREAD', error: 'unread' }`); await press(BOX); await type('not taken'); await press(FIND); await sleep(700); s.words = await val(BOX); s.said = await toasts(); if (now) await shot('note-refused'); await run(`document.querySelector('${BOX}').value = ''`);
    await run(`delete __ts.on[${J(at)}]; __ts.gone = ${J(at)}`); await press(BOX); await type('nobody there'); await press(FIND); await sleep(700); s.words2 = await val(BOX); s.said2 = await toasts();
    await run('__ts.gone = null'); if (now) { await press(BOX); await press(FIND); await sleep(600); s.notes = await notesOf(id); s.said3 = await toasts(); }
    // …its box gone by the time the refusal comes: a press on another tab of the Task Group window
    const id2 = await group(now ? 'refused-tab-now' : 'refused-tab-before'); await line(id2, 'the first', 'one'); await openGroup(now, id2, 'activity'); await until(`!!document.querySelector('.task-detail-tabs') && !!document.querySelector('.task-detail-body ${BOX}')`); await run(`__ts.on['POST /api/tasks/${id2}/progress'] = { status: 503, error: 'the scene refuses' }`);
    await press(`.task-detail-body ${BOX}`); await type('refused behind the tab'); await press(TAB('backlog')); await sleep(700); await press(TAB('activity')); await until(`!!document.querySelector('.task-detail-body ${BOX}')`); await sleep(200); s.behindTheTab = await val(`.task-detail-body ${BOX}`); await run(`delete __ts.on['POST /api/tasks/${id2}/progress']; document.querySelector('.task-detail-body ${BOX}').value = ''`);
    // …and refused first, the words back in the box; then another tab, then the cross, the box not touched
    await run(`__ts.on['POST /api/tasks/${id2}/progress'] = { status: 503, error: 'the scene refuses' }`); await press(`.task-detail-body ${BOX}`); await type('back in the box'); await press(`.task-detail-body ${FIND}`); await sleep(700); const back = async () => { await until(`!!document.querySelector('.task-detail-body ${BOX}')`); await sleep(200); return val(`.task-detail-body ${BOX}`); };
    s.untouched = [await back()]; await press(TAB('backlog')); await sleep(300); await press(TAB('activity')); s.untouched.push(await back()); await press('.window:has(.task-detail-tabs) .win-close'); await sleep(400); await openGroup(now, id2, 'activity'); s.untouched.push(await back());
    await run(`delete __ts.on['POST /api/tasks/${id2}/progress']`); if (now) { await press(`.task-detail-body ${BOX}`); await press(TAB('backlog')); await sleep(600); s.notes2 = (await notesOf(id2)).filter((x) => x.includes('back in the box')); await press(TAB('activity')); s.after2 = await back(); }
  });
  ok(holds(() => N.words === 'not taken' && N.said.includes('cannot be read right now') && !N.said.includes(SAVED)), 'refused: the words come back, and it is said why, never «Saved…»', N);
  ok(holds(() => N.words2 === 'nobody there' && N.said2.includes('server unreachable') && !N.said2.includes(SAVED)), 'no hub: the same', N);
  ok(holds(() => (N.notes || []).includes('nobody there') && !!N.said3 && N.said3.includes(SAVED)), '…and left again with the hub there: it is sent, and «Saved…» is said', N);
  ok(holds(() => N.behindTheTab === 'refused behind the tab' && O.behindTheTab === ''), 'refused as another tab of the window was pressed: the words stand in the box when that tab is opened again; RED: they are gone', [N.behindTheTab, O.behindTheTab]);
  ok(holds(() => J(N.untouched) === J(['back in the box', 'back in the box', 'back in the box']) && J(O.untouched) === J(['', '', ''])), 'refused, the words back in the box: they stand there over another tab of the window and over ✕, the box not touched; RED: they are gone', [N.untouched, O.untouched]);
  ok(holds(() => J(N.notes2) === J(['back in the box']) && N.after2 === ''), '…then left in earnest: sent once, and the box is empty', [N.notes2, N.after2]);
  const [E, F] = await scene('two notes refused one behind the other:', async (s, now) => {
    const id = await group(now ? 'order-now' : 'order-before'), at = `POST /api/tasks/${id}/progress`; await line(id, 'the first', 'one'); await openLog(now, id); await run(`__ts.on[${J(at)}] = { status: 503, error: 'the scene refuses' }; __ts.hold = ${J(at)}`);
    await press(BOX); await type('one'); await key('Enter', 13); await type('two'); await key('Enter', 13); await type('three'); s.held = await evalJs('__ts.held.length'); await run('__ts.go()'); await sleep(500); s.words = await val(BOX); await run(`document.querySelector('${BOX}').value = ''`);
  });
  ok(holds(() => E.held === 2 && F.held === 2 && E.words === 'one two three' && F.words === 'three'), 'two notes refused one behind the other come back in the order they were written, before what was typed since; RED: both are gone', [E, F]);
  const [T1, U1] = await scene('taken by the hub, its answer lost:', async (s, now) => {
    const id = await group(now ? 'taken-now' : 'taken-twice'), at = `POST /api/tasks/${id}/progress`, count = async (x) => (await notesOf(id)).filter((n) => n === x).length, leave = async () => { await press(BOX); await press(FIND); await sleep(700); }; await line(id, 'the first', 'one'); await openLog(now, id, 'activity', 'logTwice');
    const deaf = () => run(`__ts.deaf(); __ts.lost = ${J(at)}`), hears = () => run('__ts.hears(); __ts.lost = null; app.sidebar._fetchTasks()');
    // the page has not heard of it either: it is left again as it came back
    await deaf(); await press(BOX); await type('left again'); await press(FIND); await sleep(700); s.back = await val(BOX); s.said = await toasts(); await run('__ts.lost = null'); await leave(); s.empty = await val(BOX); s.again = await count('left again'); await hears(); await sleep(400);
    // …two of them, left again together: each is the note it was
    await deaf(); await run('__ts.wait = []; __ts.after = () => new Promise((r) => { __ts.wait.push(r); })'); await press(BOX); await type('two: one'); await key('Enter', 13); await type('two: other'); await key('Enter', 13); await until('__ts.wait.length === 2', 6000); await run('for (const r of __ts.wait.splice(0)) r()'); await sleep(400); s.pair = await val(BOX); await run('__ts.after = null; __ts.lost = null'); await leave(); s.pairs = (await notesOf(id)).filter((n) => n.startsWith('two: ')).reverse(); await hears(); await sleep(400); await run(`document.querySelector('${BOX}').value = ''`);
    // …typed on behind it, then the page hears the log
    await deaf(); await press(BOX); await type('heard later'); await press(FIND); await sleep(700); await press(BOX); await key('End', 35); await type(' and more'); s.both = await val(BOX); await hears(); s.rest = await until(`document.querySelector('${BOX}').value === 'and more'`, 4000); await press(FIND); await sleep(700); s.notes = (await notesOf(id)).filter((n) => /heard later|and more/.test(n)).reverse(); await run(`document.querySelector('${BOX}').value = ''`);
    // …the page hears it before it knows that the answer is lost
    const sees = (list, words) => run(`__ts.after = async () => { const has = () => (app.sidebar._taskById(${J(id)}).${list} || []).some((x) => (x.note || x.text) === ${J(words)}); for (let i = 0; i < 100 && !has(); i++) await new Promise((r) => setTimeout(r, 50)); __ts.saw = has(); }; __ts.saw = false`);
    await sees('progress', 'heard at once'); await run(`__ts.lost = ${J(at)}`); await press(BOX); await type('heard at once'); await press(FIND); await sleep(300); await until('__ts.saw', 6000); await sleep(300); s.saw = await evalJs('__ts.saw'); s.atOnce = await val(BOX); await run(`__ts.lost = null; document.querySelector('${BOX}').value = ''`);
    // …an item of the Backlog
    await run(`for (const w of [...app.wm.windows.values()]) app.wm.closeWindow(w.id)`); await until(`!document.querySelector('.task-log')`, 3000); await openLog(now, id, 'backlog', 'logTwice'); await sees('backlog', 'parked at once'); await run(`__ts.lost = 'PATCH /api/tasks/${id}'`); await press(PARK); await type('parked at once'); await press(FIND); await sleep(300); await until('__ts.saw', 6000); await sleep(300); s.sawItem = await evalJs('__ts.saw'); s.item = await val(PARK); s.items = ((await rowOf(id)).backlog || []).map((b) => b.text); await run(`__ts.lost = null; document.querySelector('${PARK}').value = ''`);
  }, 'twice');
  ok(holds(() => all([T1, U1], (s) => s.back === 'left again' && s.said.includes('server unreachable') && s.empty === '' && s.both === 'heard later and more' && s.saw === true && s.sawItem === true && J(s.items) === J(['parked at once']))), 'taken by the hub, its answer lost: premise, both: the words came back and it was said; the hub has the item once', [T1, U1]);
  ok(holds(() => T1.again === 1 && U1.again === 2), '…left again as it came back, it is in the group once; RED, no mark of its own: twice', [T1.again, U1.again]);
  ok(holds(() => T1.pair === 'two: one two: other' && U1.pair === T1.pair && J(T1.pairs) === J(['two: one', 'two: other']) && U1.pairs.length > 2), '…two of them left again together: each is in the group once, as the note it was; RED: they stand there again', [T1.pair, T1.pairs, U1.pairs]);
  ok(holds(() => T1.rest === true && J(T1.notes) === J(['heard later', 'and more']) && J(U1.notes) === J(['heard later', 'heard later and more'])), '…typed on behind it: as the page hears the log, the note that is in goes out of the box and what was typed since stays; RED: it is sent again with it', [T1, U1]);
  ok(holds(() => T1.atOnce === '' && T1.item === '' && U1.atOnce === 'heard at once' && U1.item === 'parked at once'), '…a note and an item the page sees in the log and the list do not stay in their boxes; RED: they stand there still', [T1, U1]);
  const [C1, C2] = await scene('the log hears a note while the person types on behind it:', async (s, now) => {
    const id = await group(now ? 'caret-now' : 'caret-under'), at = `POST /api/tasks/${id}/progress`; await line(id, 'the first', 'one'); await openLog(now, id, 'activity', 'logUnder');
    const deaf = () => run(`__ts.deaf(); __ts.lost = ${J(at)}`), hears = () => run('__ts.hears(); __ts.lost = null; app.sidebar._fetchTasks()'), lostOne = async (words) => { await deaf(); await press(BOX); await type(words); await press(FIND); await sleep(700); await press(BOX); await key('End', 35); };
    await lostOne('one'); await type(' and more'); for (const n of [0, 1, 2]) await key('ArrowLeft', 37); await hears(); s.rest = await until(`document.querySelector('${BOX}').value === 'and more'`, 5000); s.caret = await evalJs(`document.querySelector('${BOX}').selectionStart`); await type('X'); s.typed = await val(BOX); await over(BOX, 'x'); await key('Backspace', 8);
    // …in the middle of a word of an input method
    await lostOne('two'); await type(' '); await cdp('Input.imeSetComposition', { text: 'zhong', selectionStart: 5, selectionEnd: 5 }); await sleep(200); await hears(); await until(`(app.sidebar._taskById(${J(id)}).progress || []).some((p) => p.note === 'two')`, 5000); await sleep(400); s.during = await val(BOX); await cdp('Input.insertText', { text: '中' }); await sleep(300); s.after = await val(BOX); await over(BOX, 'x'); await key('Backspace', 8);
  }, 'under');
  ok(holds(() => C1.rest && C2.rest && C1.caret === 5 && C1.typed === 'and mXore' && C2.caret === 8 && C2.typed === 'and moreX'), 'the log hears a note while the person types on behind it: the caret stays at its letter; RED: it jumps to the end', [C1, C2]);
  ok(holds(() => C1.during === 'two zhong' && C1.after === '中' && C2.during !== 'two zhong'), '…and a word of an input method is not broken off: the note leaves the box as that word ends; RED: the box is set anew under it', [C1, C2]);
  const [W1] = await scene('refused as no box stands, and one written over:', async (s, now) => {
    const id = await group(now ? 'order2-now' : 'order2-before'), at = `POST /api/tasks/${id}/progress`, hold = () => run(`__ts.on[${J(at)}] = { status: 503, error: 'the scene refuses' }; __ts.hold = ${J(at)}`); await line(id, 'the first', 'one'); await openLog(now, id); await hold();
    await press(BOX); await type('one'); await key('Enter', 13); await type('two'); await run(`for (const w of [...app.wm.windows.values()]) app.wm.closeWindow(w.id)`); s.closed = await until(`!document.querySelector('${BOX}')`, 3000); s.held = await evalJs('__ts.held.length'); await run('__ts.go()'); await sleep(500); await openLog(now, id); s.words = await val(BOX);
    if (now) { await run(`document.querySelector('${BOX}').value = ''`); await press('.window:has(.task-log) .win-close'); await sleep(300); await openLog(now, id); s.none = await val(BOX); await hold(); await press(BOX); await type('fix'); await key('Enter', 13); await type('b'); await key('Enter', 13); await run('__ts.held.shift()()'); s.fix = await until(`document.querySelector('${BOX}').value === 'fix'`, 3000); await over(BOX, 'fix the build'); await run('__ts.go()'); await sleep(500); s.over = await val(BOX); }
    await run(`document.querySelector('${BOX}').value = ''`);
  });
  ok(holds(() => W1.closed && W1.held === 1 && W1.words === 'one two'), 'refused as no box stands: the next box holds it before what was typed behind it', W1);
  ok(holds(() => W1.none === '' && W1.fix === true && W1.over === 'b fix the build'), 'a refused note written over is the person\'s own words: the next one that comes back does not go between them', W1);
  const [M1] = await scene('refused late, the log open in two windows:', async (s, now) => {
    const id = await group(now ? 'late-two-now' : 'late-two-before'), at = `POST /api/tasks/${id}/progress`, HERE = `.task-detail-body ${BOX}`, THERE = `.task-log:not(.task-log-embedded) ${BOX}`; await line(id, 'the first', 'one'); await openLog(now, id); await openGroup(now, id, 'activity'); s.two = await until(`document.querySelectorAll('${BOX}').length === 2`, 5000);
    await run(`__ts.on[${J(at)}] = { status: 503, error: 'the scene refuses' }; __ts.hold = ${J(at)}`); await press(HERE); await type('sent from there'); await press('.window:has(.task-detail-tabs) .win-close'); s.gone = await until(`document.querySelectorAll('${BOX}').length === 1`, 5000); await until('__ts.held.length === 1', 4000); s.held = await evalJs('__ts.held.length'); await run('__ts.go()'); await sleep(500); s.words = await val(THERE); await run(`document.querySelector('${BOX}').value = ''`);
  });
  ok(holds(() => M1.two && M1.gone && M1.held === 1 && M1.words === 'sent from there'), 'refused late, the log open in two windows, the one it was sent from closed meanwhile: the words come back into the box that stands', M1);
  ok(holds(() => O.words === '' && O.words2 === '' && O.said.includes(SAVED) && O.said2.includes(SAVED)), 'refused, or no hub: RED: the words are gone, and the page says «Saved…»', O);
}
// ── the other boxes that save as they are left ──
{
  const KEY = '.ctx-key-add', NAME = 'NOTES-HERE.md';
  const [N, O] = await scene('a Context row\'s key file:', async (s, now) => {
    const id = await group(now ? 'key-now' : 'key-before'), ctx = (await rowOf(id)).ctx; await change(id, { ctx: ctx.map((r, k) => (k ? r : { ...r, tell: 'index' })) }); await sleep(400); await openGroup(now, id, 'settings'); s.there = await until(`!!document.querySelector('${KEY}')`); await run(`document.querySelector('${KEY}').scrollIntoView({ block: 'center' })`); await sleep(300);
    const at = `PATCH /api/tasks/${id}`, keys = async () => ((await rowOf(id)).ctx[0].keys || []).includes(NAME);
    await half(KEY, 'NOTES-'); const a = await away(KEY); s.heard = a.heard; s.sentAway = await sentWords(); await a.back(); s.keysAway = ((await rowOf(id)).ctx[0].keys || []).includes('NOTES-'); await run(`document.querySelector('${KEY}').value = ''`);
    await run(`__ts.on[${J(at)}] = { status: 503, code: 'TASK_GROUPS_UNREAD', error: 'unread' }`); await press(KEY); await type(NAME); await press('.ctx-keys .task-detail-hint'); await sleep(700); s.words = await val(KEY); s.said = await toasts(); await run(`delete __ts.on[${J(at)}]`);
    await run(`document.querySelector('${KEY}').dataset.old = '1'`); await line(id, 'said meanwhile', 'one'); s.drawn = await until(`!!document.querySelector('${KEY}:not([data-old])')`, 5000); await sleep(300); s.overADraw = await val(KEY); if (now) { await press(KEY); await key('Enter', 13); for (let i = 0; i < 20 && !(await keys()); i++) await sleep(150); s.taken = await keys(); s.empty = await val(KEY); }
  });
  ok(holds(() => N.there && O.there && N.heard && O.heard), 'a Context row\'s key file: premise, both: the box is there, and heard «blur» as another tab came in front', [N, O]);
  ok(holds(() => N.sentAway.length === 0 && !N.keysAway && O.keysAway === true), 'a Context row\'s key file: half a name is not written as the page goes to the back; RED: it is', [N, O]);
  ok(holds(() => N.words === NAME && N.said.includes('nothing was recorded') && N.drawn === true && N.overADraw === NAME && N.taken === true && N.empty === ''), 'a Context row\'s key file: refused, the name comes back, stands over a draw, and Enter writes it', N);
  ok(holds(() => O.words === '' && O.drawn === true && O.overADraw === ''), 'a Context row\'s key file: RED: refused, it is gone', O);

  const [L1, L2] = await scene('a key file\'s name refused behind its window\'s end:', async (s, now) => {
    const id = await group(now ? 'keylate-now' : 'keylate-before'), ctx = (await rowOf(id)).ctx, at = `PATCH /api/tasks/${id}`; await change(id, { ctx: ctx.map((r, k) => (k ? r : { ...r, tell: 'index' })) }); await sleep(400); await openGroup(now, id, 'settings'); await until(`!!document.querySelector('${KEY}')`); await run(`document.querySelector('${KEY}').scrollIntoView({ block: 'center' })`); await sleep(300);
    await run(`__ts.on[${J(at)}] = { status: 503, error: 'the scene refuses' }; __ts.hold = ${J(at)}`); await press(KEY); await type('LATE.md'); await key('Enter', 13); s.held = await until('__ts.held.length === 1', 4000); await press('.window:has(.task-detail-tabs) .win-close'); s.gone = await until(`!document.querySelector('${KEY}')`, 3000); await openGroup(now, id, 'settings'); await until(`!!document.querySelector('${KEY}')`); await sleep(300);
    s.before = await val(KEY); await run('__ts.go()'); await sleep(600); s.words = await val(KEY); await run(`const b = document.querySelector('${KEY}'); b.value = ''; b.dispatchEvent(new Event('input', { bubbles: true }))`);
  });
  ok(holds(() => L1.held && L2.held && L1.gone && L1.before === '' && L1.words === 'LATE.md' && L2.words === ''), 'a key file\'s name refused as its window was closed and opened again: it stands in the box of the window that is there; RED: it is gone', [L1, L2]);
  const [Q1, R1] = await scene('two Context rows with key files:', async (s, now) => {
    const id = await group(now ? 'rows-now' : 'rows-before'), ctx = (await rowOf(id)).ctx, second = (await rowOf(await group(now ? 'rows-two-now' : 'rows-two-before'))).ctx[0].path, two = [{ ...ctx[0], tell: 'index' }, { path: second, note: '', tags: [], tell: 'index' }]; await change(id, { ctx: two }); await sleep(400); await openGroup(now, id, 'settings'); s.boxes = await until(`document.querySelectorAll('${KEY}').length === 2`, 8000);
    await run(`document.querySelectorAll('${KEY}')[1].id = 'ts-second'; document.getElementById('ts-second').scrollIntoView({ block: 'center' })`); await sleep(200); await press('#ts-second'); await type('A.md'); await key('Enter', 13); await until(`!document.getElementById('ts-second')`, 5000); await sleep(400);
    s.caret = await evalJs(`[...document.querySelectorAll('${KEY}')].indexOf(document.activeElement)`); await type('sub/B.md'); await key('Enter', 13); await sleep(300); s.slash = await evalJs(`document.querySelectorAll('${KEY}')[1].value`); s.said = await toasts();
    s.keys = (await rowOf(id)).ctx.map((c) => (c.keys || []).filter((x) => /A\.md|B\.md/.test(x))); await press('.window:has(.task-detail-tabs) .win-close'); await sleep(300); await openGroup(now, id, 'settings'); await until(`document.querySelectorAll('${KEY}').length === 2`, 8000); await sleep(300); s.again = await evalJs(`document.querySelectorAll('${KEY}')[1].value`); await run(`for (const b of document.querySelectorAll('${KEY}')) { b.value = ''; b.dispatchEvent(new Event('input', { bubbles: true })); }`);
  });
  ok(holds(() => Q1.boxes && R1.boxes && J(Q1.keys) === J([[], ['A.md']]) && Q1.caret === 1), 'two Context rows with key files: Enter in the second writes its row, and the caret is in that box again', Q1);
  ok(holds(() => Q1.slash === 'sub/B.md' && Q1.said.includes('without its folder') && Q1.again === 'sub/B.md'), 'two Context rows: a name with a folder is not written, it is said, and it stands in its box, over the window\'s own end as well', Q1);

  const [P, Q] = await scene('the Backlog\'s «+ Park an item»:', async (s, now) => {
    const id = await group(now ? 'park-now' : 'park-before'), parked = async () => ((await rowOf(id)).backlog || []).map((b) => b.text); await openLog(now, id, 'backlog'); await half(PARK);
    const a = await away(PARK); s.heard = a.heard; s.away = await parked(); await a.back(); if (now) { await type('tence'); await press(FIND); await sleep(700); s.left = await parked(); }
  });
  ok(holds(() => P.heard && Q.heard), 'the Backlog\'s «+ Park an item»: premise, both: the box heard «blur» as another tab came in front', [P, Q]);
  ok(holds(() => P.away.length === 0 && J(P.left) === J(['half a sentence']) && J(Q.away) === J([HALF])), 'the Backlog\'s «+ Park an item»: half an item is not parked as the page goes to the back; left in earnest it is, once; RED: the half one is parked', [P, Q]);

  const [P2, Q2] = await scene('the Backlog\'s «+ Park an item», over its window:', async (s, now) => {
    const id = await group(now ? 'park2-now' : 'park2-before'), at = `PATCH /api/tasks/${id}`, parked = async () => ((await rowOf(id)).backlog || []).map((b) => b.text), back = async () => { await until(`!!document.querySelector('${PARK}')`); await sleep(300); return val(PARK); }; await openGroup(now, id, 'backlog'); await back();
    await run(`__ts.on[${J(at)}] = { status: 503, error: 'the scene refuses' }`); await press(PARK); await type('refused behind the tab'); await press(TAB('members')); await sleep(600); await press(TAB('backlog')); s.words = [await back()]; await press('.window:has(.task-detail-tabs) .win-close'); await sleep(500); await openGroup(now, id, 'backlog'); s.words.push(await back());
    await run(`delete __ts.on[${J(at)}]`); if (now) { await press(PARK); await press(TAB('members')); await sleep(700); s.parked = await parked(); await press(TAB('backlog')); s.after = await back(); }
    if (now) {   // the answer comes two viewers later, the one between not touched: it goes on through that one
      await run(`__ts.hold = ${J(at)}`); await press(PARK); await type('handed on'); for (const n of [0, 1]) { await press(TAB('members')); await sleep(400); await press(TAB('backlog')); (s.on ||= []).push(await back()); if (!n) await sent(); }
      s.onHeld = await evalJs('__ts.held.length'); await run('__ts.deaf(); __ts.go()'); s.onLeft = await until(`document.querySelector('${PARK}').value === ''`, 5000); await run('__ts.hears(); app.sidebar._fetchTasks()'); await sleep(300); s.onOnce = (await parked()).filter((x) => x === 'handed on').length;
      // …sent from the second one as well
      await run(`__ts.hold = ${J(at)}`); await press(PARK); await type('answered late'); await press(TAB('members')); await sleep(400); await press(TAB('backlog')); s.walk = [await back()]; await press(PARK); await press(TAB('members')); await sleep(400); await press(TAB('backlog')); s.walk.push(await back()); s.held = await evalJs('__ts.held.length');
      await run('__ts.deaf(); __ts.go()'); s.left = await until(`document.querySelector('${PARK}').value === ''`, 5000); await run('__ts.hears(); app.sidebar._fetchTasks()'); await sleep(400); s.once = (await parked()).filter((x) => x === 'answered late').length;
      // …and the same words again, once the hub has them: another item
      await sleep(5); await press(PARK); await type('answered late'); await key('Enter', 13); for (let i = 0; i < 20 && (await parked()).filter((x) => x === 'answered late').length < 2; i++) await sleep(150); s.twice = (await parked()).filter((x) => x === 'answered late').length;
    }
  });
  ok(holds(() => J(P2.words) === J(['refused behind the tab', 'refused behind the tab']) && J(Q2.words) === J(['', ''])), 'the Backlog\'s «+ Park an item»: refused as another tab of the window was pressed, the words stand there when it is opened again, and over ✕; RED: they are gone', [P2, Q2]);
  ok(holds(() => J(P2.parked) === J(['refused behind the tab']) && P2.after === ''), '…then left by a press on another tab: parked once, and the box is empty behind it', P2);
  ok(holds(() => P2.held === 2 && J(P2.walk) === J(['answered late', 'answered late']) && P2.left === true && P2.once === 1), '…the hub answers two openings of that tab later: the words stood in each, sent twice they are ONE item, and they leave the box that shows them', P2);
  ok(holds(() => P2.onHeld === 1 && J(P2.on) === J(['handed on', 'handed on']) && P2.onLeft === true && P2.onOnce === 1), '…sent once and handed on through an opening nobody touched: the hub\'s late yes takes the words out of the box that shows them by then', P2);
  ok(holds(() => P2.twice === 2), '…the same words typed again behind that are a second item', P2.twice);

  const [U1, U2] = await scene('the Backlog\'s «+ Park an item», an item laid under a caret:', async (s, now) => {
    const id = await group(now ? 'under-now' : 'under-under'), HERE = `.task-detail-body ${PARK}`, THERE = `.task-log:not(.task-log-embedded) ${PARK}`, items = async () => ((await rowOf(id)).backlog || []).map((b) => b.text), add = (text, by) => change(id, { backlogAdd: { text, addedBy: by, status: 'open' } });
    // the log window of the form that is tried stands twice: one is closed by another device with half an item in its box, the other one holds the caret in its empty box
    await openLog(now, id, 'backlog', 'logUnder'); await run(`const w = [...app.wm.windows.values()].find((x) => x._taskLogId === ${J(id)}); w._taskLogId = 'aside'; w.content.dataset.aside = '1'`); await openLog(now, id, 'backlog', 'logUnder'); await until(`document.querySelectorAll('${PARK}').length === 2`, 5000);
    const A = `[data-aside] ${PARK}`, B = `${PARK}:not([data-aside] *)`; s.two = await evalJs(`!!document.querySelector(${J(A)}) && !!document.querySelector(${J(B)})`); await add('a row', 'claude:one'); await sleep(600);
    await run(`document.querySelector(${J(A)}).focus()`); await type('half an item'); await run(`for (const w of [...app.wm.windows.values()]) if (w._taskLogId === 'aside') app.wm.closeWindow(w.id)`); await until(`!document.querySelector('[data-aside]')`, 3000); await sleep(400); await press(PARK); s.empty = await val(PARK); await add('another row', 'claude:two'); s.laid = await until(`document.querySelector('${PARK}').value === 'half an item'`, 5000); s.inUse = await inUse(PARK);
    await press(FIND); await sleep(800); s.items = (await items()).filter((x) => x === 'half an item').length; s.stands = await val(PARK); if (now) { await press(PARK); await key('Enter', 13); await sleep(800); s.entered = (await items()).filter((x) => x === 'half an item').length; }
  }, 'under');
  ok(holds(() => all([U1, U2], (s) => s.two && s.empty === '' && s.laid && s.inUse)), 'an item laid under a caret: premise, both: the other window closed with half an item, and a draw laid it into the empty box that was in use', [U1, U2]);
  ok(holds(() => U1.items === 0 && U1.stands === 'half an item' && U1.entered === 1 && U2.items === 1), 'an item laid under a caret: leaving the box sends nothing, the words stand, and Enter sends them; RED: the half item is in the list', [U1, U2]);
  const [F1, F2] = await scene('the Backlog\'s «+ Park an item», filled in by the browser:', async (s, now) => {
    const id = await group(now ? 'fill-now' : 'fill-under'); await openLog(now, id, 'backlog', 'logUnder'); await run(`const b = document.querySelector('${PARK}'); b.value = 'a saved name'; b.dispatchEvent(new Event('input', { bubbles: true }))`); await sleep(100);
    await run(`for (const w of [...app.wm.windows.values()]) app.wm.closeWindow(w.id)`); await until(`!document.querySelector('${PARK}')`, 3000); await openLog(now, id, 'backlog', 'logUnder'); s.next = await val(PARK); s.items = ((await rowOf(id)).backlog || []).length;
  }, 'under');
  ok(holds(() => F1.next === '' && F1.items === 0 && F2.next === 'a saved name' && F2.items === 0), 'what a browser filled into «+ Park an item» goes with its box; RED: the next window shows it as words of the person', [F1, F2]);

  // two windows on one group end with an item half typed in each: neither is lost
  const [T2] = await scene('the Backlog\'s «+ Park an item», in two windows:', async (s, now) => {
    const id = await group(now ? 'park3-now' : 'park3-before'), HERE = `.task-detail-body ${PARK}`, THERE = `.task-log:not(.task-log-embedded) ${PARK}`, put = (sel, words) => run(`document.querySelector(${J(sel)}).focus()`).then(() => type(words)); await openLog(now, id, 'backlog'); await openGroup(now, id, 'backlog'); await until(`!!document.querySelector(${J(HERE)})`);
    const quiet = () => run(`__ts.on['PATCH /api/tasks/${id}'] = { status: 503, error: 'the scene refuses' }`); await quiet(); await put(THERE, 'from the log window'); await put(HERE, 'from the group window'); await sleep(500);
    await run(`for (const w of [...app.wm.windows.values()]) app.wm.closeWindow(w.id)`); await until(`!document.querySelector('${PARK}')`, 3000); await sleep(400); const back = async () => { await openLog(now, id, 'backlog'); await until(`!!document.querySelector('${PARK}')`); await sleep(300); return val(PARK); };
    s.first = await back(); await run(`delete __ts.on['PATCH /api/tasks/${id}']`); await press(PARK); await key('Enter', 13); await sleep(900); s.second = await val(PARK); await press(PARK); await key('Enter', 13); await sleep(900); s.empty = await val(PARK); s.parked = ((await rowOf(id)).backlog || []).map((b) => b.text).sort();
  });
  ok(holds(() => J([T2.first, T2.second].sort()) === J(['from the group window', 'from the log window']) && T2.empty === '' && J(T2.parked) === J(['from the group window', 'from the log window'])), 'the Backlog\'s «+ Park an item», half typed in two windows of one group, both closed: one item stands in the box, the other one behind it, and none is lost', T2);
}
// ── TOO LONG (r19123) ── the hub cut it to its bound, and nobody was told: the page counts first, sends nothing, and says by how much
{
  const LINE = '.task-too-long:not([hidden])', LONG = (n) => 'w'.repeat(n), lines = () => evalJs(`[...document.querySelectorAll('${LINE}')].map((e) => e.textContent.slice(0, 40))`);
  const shorter = async (n) => { for (let i = 0; i < n; i++) await key('Backspace', 8); await sleep(150); }, atEnd = async (sel) => { await press(sel); await run(`const b = document.querySelector(${J(sel)}); b.setSelectionRange(b.value.length, b.value.length)`); };
  const [N, O] = await scene('a note that is too long:', async (s, now) => {
    const id = await group(now ? 'long-now' : 'long-before'); await openGroup(now, id, 'activity'); await until(`!!document.querySelector('${BOX}')`); await sent();
    await press(BOX); await type(LONG(2003)); s.typed = await lines(); await key('Enter', 13); await sleep(600); s.sent = (await sentWords()).length; s.stands = ((await val(BOX)) || '').length; s.notes = (await notesOf(id)).length;
    if (now) {
      await shot('note-too-long'); await press(TAB('members')); await sleep(500); await press(TAB('activity')); await until(`!!document.querySelector('${BOX}')`); await sleep(300); s.again = [(await val(BOX)).length, await lines(), (await sentWords()).length];
      await atEnd(BOX); await shorter(2); s.nearly = await lines(); await shorter(1); s.fits = await lines(); await key('Enter', 13); for (let i = 0; i < 20 && !(await notesOf(id)).length; i++) await sleep(150); s.taken = (await notesOf(id)).map((x) => x.length); s.empty = await val(BOX);
    }
  });
  ok(holds(() => N.typed.length === 1 && N.typed[0].startsWith('Too long by 3: at most 2000')), 'a note of 2003 characters: the line under its box says «too long by 3» as it is typed', N.typed);
  ok(holds(() => N.sent === 0 && N.stands === 2003 && N.notes === 0 && O.sent === 1), '…Enter sends nothing, and it stands whole in its box; RED (nothing counted): it is sent', [N, O]);
  ok(holds(() => J([N.again[0], N.again[1].length, N.again[2]]) === J([2003, 1, 0])), '…over another tab of the window as well, with its line', N.again);
  ok(holds(() => N.nearly.length === 1 && N.nearly[0].startsWith('Too long by 1:') && N.fits.length === 0 && J(N.taken) === J([2000]) && N.empty === ''), '…shortened to the bound the line goes, and Enter puts the whole of it into the group', N);

  const [G, H] = await scene('a group\'s name and standing instructions that are too long:', async (s, now) => {
    const id = await group(now ? 'longset-now' : 'longset-before'), NAME = '.task-detail-title', RULES = '.task-detail-objective', from = `(app.sidebar._taskById(${J(id)}) || {})`; await openGroup(now, id, 'settings'); await until(`!!document.querySelector('${RULES}')`); await sent();
    await over(NAME, LONG(121)); await press(RULES); await sleep(400); await type(LONG(20002)); await press(NAME); await sleep(700); s.sent = (await sent()).filter((x) => x.to.endsWith(id)).map((x) => Object.keys(x.body).sort().join()); s.lines = await lines(); if (now) await shot('settings-too-long');
    await run(`document.activeElement.blur(); document.querySelector('${NAME}').dataset.old = '1'`); await change(id, { color: '#336699' }); s.drawn = await until(`!!document.querySelector('${NAME}:not([data-old])')`, 5000); await sleep(300); s.stands = [(await val(NAME)).length, (await val(RULES)).length]; s.after = (await lines()).length;
    if (now) { await atEnd(RULES); await shorter(2); await atEnd(NAME); await shorter(1); await press('.task-detail-footer'); s.taken = await until(`${from}.title === ${J(LONG(120))} && ${from}.objective === ${J(LONG(20000))}`, 6000); await sleep(400); s.gone = (await lines()).length; }
  });
  ok(holds(() => G.sent.length === 0 && G.lines.length === 2 && G.lines[0].startsWith('Too long by 1: at most 120') && G.lines[1].startsWith('Too long by 2: at most 20000') && H.sent.length > 0), 'a name of 121 and standing instructions of 20002: neither is sent, each says so under its box; RED: they are sent', [G, H]);
  ok(holds(() => G.drawn && H.drawn && J(G.stands) === J([121, 20002]) && G.after === 2 && H.stands[0] !== 121), '…both stand over a draw, with their lines; RED: they are gone', [G, H]);
  ok(holds(() => G.taken === true && G.gone === 0), '…shortened and left, both are the group\'s', G);

  const [P, Q] = await scene('a Backlog item that is too long:', async (s, now) => {
    const id = await group(now ? 'longitem-now' : 'longitem-before'), items = async () => ((await rowOf(id)).backlog || []).map((b) => [b.text.length, (b.detail || '').length]), EDIT = '.task-log-edit[data-bl-id]'; await change(id, { backlogAdd: { text: 'an item', addedBy: 'user', status: 'open', addedAt: 1 } }); await openLog(now, id, 'backlog'); await until(`!!document.querySelector('.task-log-bl')`); await sent();
    await press(PARK); await type(LONG(501)); await key('Enter', 13); await sleep(500); s.add = [(await sentWords()).length, (await val(PARK)).length, (await lines()).length]; await run(`const b = document.querySelector('${PARK}'); b.value = ''; b.dispatchEvent(new Event('input', { bubbles: true }))`);
    await press('.task-log-bl .task-log-blbtn[title="Edit text and detail"]'); await until(`!!document.querySelector('${EDIT}')`, 3000); await press(`${EDIT} textarea`); await type(LONG(6001)); await sent(); await press(`${EDIT} .btn-create`); await sleep(700); s.edit = [(await sent()).filter((x) => x.to.endsWith(id)).length, ((await val(`${EDIT} textarea`)) || '').length, (await lines()).length];
    if (now) { await atEnd(`${EDIT} textarea`); await shorter(1); await press(`${EDIT} .btn-create`); for (let i = 0; i < 20 && !(await items())[0][1]; i++) await sleep(150); s.items = await items(); }
  });
  ok(holds(() => J(P.add) === J([0, 501, 1]) && Q.add[0] === 1), 'an item of 501 characters: not sent, it stands, and its line says so; RED: it is sent', [P, Q]);
  ok(holds(() => J(P.edit) === J([0, 6001, 1]) && J(P.items) === J([[7, 6000]]) && Q.edit[0] === 1), 'a detail of 6001 in an open editor: Save sends nothing and it stays open; shortened by one it is saved; RED: it is sent', [P, Q]);
}

// ── AN ACT CHANGES ITS OWN ROW ALONE (r19123) ── the page wrote its copy of the whole Context table: the later of two acts undid the earlier one
{
  const KEY = '.ctx-key-add', NAME = 'MINE.md', NOTE = '.ctx-note-input', LEFT = '.ctx-left input', table = async (id) => (await rowOf(id)).ctx, ready = async (id, now, sel) => { await openGroup(now, id, 'settings'); await until(`!!document.querySelector(${J(sel)})`); await run(`document.querySelector(${J(sel)}).scrollIntoView({ block: 'center' })`); await sleep(300); };
  const [N, O] = await scene('a key file\'s name, then the cross of another one:', async (s, now) => {
    const id = await group(now ? 'acts-now' : 'acts-before'); await change(id, { ctxRow: { path: (await table(id))[0].path, set: { tell: 'index' } } }); await sleep(400); await ready(id, now, KEY); const keys = async () => (await table(id))[0].keys || [];
    await run(`__ts.slow['PATCH /api/tasks/${id}'] = 700; [...document.querySelectorAll('.ctx-key-x')].find((x) => x.title.includes('README.md')).id = 'ts-readme'`); await press(KEY); await type(NAME); await press('#ts-readme'); await sleep(2600); s.keys = await keys();
    // …and pressed while the name is on its way: this page's own table does not hold it yet
    const at = `PATCH /api/tasks/${id}`; await run(`__ts.slow = {}; __ts.hold = ${J(at)}; [...document.querySelectorAll('.ctx-key-x')].find((x) => x.title.includes('TASK.md')).id = 'ts-task'`); await press(KEY); await type('SECOND.md'); await key('Enter', 13); s.held = await until('__ts.held.length === 1', 4000); await press('#ts-task'); await sleep(300);
    await run('__ts.held.shift()()'); s.first = await until(`(((app.sidebar._taskById(${J(id)}).ctx || [])[0] || {}).keys || []).includes('SECOND.md')`, 5000); s.then = await until('__ts.held.length === 1', 4000); await run('__ts.go()'); await sleep(1200); s.behind = await keys();
  });
  ok(holds(() => N.keys.includes(NAME) && !N.keys.includes('README.md') && N.keys.length === 5), 'a key file\'s name typed, then the cross of another one: the name is in, the other one is out', N.keys);
  ok(holds(() => all([N, O], (s) => s.held && s.first && s.then) && N.behind.includes('SECOND.md') && !N.behind.includes('TASK.md')), '…pressed while another name is on its way: both hold again', N);
  ok(holds(() => !O.behind.includes('TASK.md') && !O.behind.includes('SECOND.md')), '…RED (the cross writes the whole table as this page has it): the name is undone', O);

  const [G, H] = await scene('a row that went while its note was typed:', async (s, now) => {
    const id = await group(now ? 'gone-now' : 'gone-before'), first = (await table(id))[0].path; await change(id, { ctxAdd: { path: '/nowhere/the-row', note: '' } }); await sleep(400); await openGroup(now, id, 'settings'); await until(`document.querySelectorAll('${NOTE}').length === 2`, 8000);
    await run(`const b = document.querySelectorAll('${NOTE}')[1]; b.id = 'ts-note'; b.scrollIntoView({ block: 'center' })`); await sleep(300); await press('#ts-note'); await type('what it is for'); await change(id, { ctxRow: { path: '/nowhere/the-row', remove: true } }); await until(`(app.sidebar._taskById(${J(id)}).ctx || []).length === 1`, 5000); await sleep(300); s.typing = await val('#ts-note');
    await press('.ctx-headrow'); await sleep(900); s.said = await toasts(); s.left = await val(LEFT); s.words = await text('.ctx-left .ctx-res'); s.table = (await table(id)).map((r) => [r.path === first, r.note]);
    if (now) { await shot('row-gone'); await press('.window:has(.task-detail-tabs) .win-close'); await sleep(400); await ready(id, now, NOTE); s.again = await val(LEFT); await press('.ctx-left .task-detail-x'); s.let = await val(LEFT); }
  });
  ok(holds(() => all([G, H], (s) => s.typing === 'what it is for' && J(s.table) === J([[true, '']]))), 'a row that went while its note was typed: premise, both: the box stood while it was typed in, and leaving it wrote nothing into another row', [G, H]);
  ok(holds(() => G.said.includes('The row /nowhere/the-row is gone — what it is for was not written') && G.left === 'what it is for' && G.words.includes('/nowhere/the-row')), '…it is said, and the words stand under the table, by the row\'s name; RED: they are nowhere', [G, H]);
  ok(holds(() => H.left === null && G.again === 'what it is for' && G.let === null), '…over the window\'s own end as well, until they are let go', G);
  // the draw behind the first note gives the caret back by the box's hint, which is the same in every row: the words went into the first row's note
  const [C, D] = await scene('two notes one behind the other:', async (s, now) => {
    const id = await group(now ? 'notes-now' : 'notes-before'); await change(id, { ctxAdd: { path: '/nowhere/the-second', note: '' } }); await sleep(400); await openGroup(now, id, 'settings'); await until(`document.querySelectorAll('${NOTE}').length === 2`, 8000);
    await run(`const [a, b] = document.querySelectorAll('${NOTE}'); a.id = 'ts-a'; b.id = 'ts-b'; b.scrollIntoView({ block: 'center' })`); await sleep(300); await press('#ts-a'); await type('for the first'); await press('#ts-b'); s.drawn = await until(`!document.getElementById('ts-b')`, 5000); await sleep(400); s.at = await evalJs(`[...document.querySelectorAll('${NOTE}')].indexOf(document.activeElement)`);
    await type('for the second'); await press('.ctx-headrow'); await sleep(900); s.notes = (await table(id)).map((r) => r.note);
  });
  ok(holds(() => C.drawn && D.drawn && C.at === 1 && J(C.notes) === J(['for the first', 'for the second'])), 'two notes one behind the other: the draw behind the first one leaves the caret in the second row\'s box, and each row has its own words', C);
  ok(holds(() => D.at === 0 && !D.notes.includes('for the second')), '…RED (the caret given back by the hint of the box): it stands in the first row\'s, and the second row\'s words go there', D);

  const [B1, B2] = await scene('a name changed again before the hub has answered:', async (s, now) => {
    const id = await group(now ? 'twice-now' : 'twice-before'), NAME = '.task-detail-title', at = `PATCH /api/tasks/${id}`, called = (words, ms = 4000) => until(`(app.sidebar._taskById(${J(id)}) || {}).title === ${J(words)}`, ms), hub = async () => (await rowOf(id)).title; await openGroup(now, id, 'settings'); await until(`!!document.querySelector('${NAME}')`);
    await run(`__ts.hold = ${J(at)}`); await over(NAME, 'Beta'); await key('Enter', 13); s.held = await until('__ts.held.length === 1', 4000); await type(' and more'); await press('.task-detail-footer'); await sleep(300); await run('__ts.go()'); await called('Beta and more'); await sleep(500); s.twice = await hub();
    await change(id, { title: 'as it stands' }); await called('as it stands'); await sleep(400); await over(NAME, 'Gamma'); await key('Enter', 13); s.gamma = await called('Gamma'); await over(NAME, 'as it stands'); await key('Enter', 13); await called('as it stands', 2500); s.back = await hub();
  });
  ok(holds(() => B1.held && B2.held && B1.twice === 'Beta and more' && B2.twice === 'Beta'), 'a name typed on and left before the hub has answered the first one goes behind that answer; RED: it is gone without a word', [B1, B2]);
  ok(holds(() => B1.gamma && B1.back === 'as it stands' && B2.gamma && B2.back === 'Gamma'), '…changed, and changed back in the same box: both are written; RED: the way back is taken for no change', [B1, B2]);

  const [R1, R2] = await scene('a row given another path, then a press on it:', async (s, now) => {
    const id = await group(now ? 'path-now' : 'path-before'), one = (await table(await group(now ? 'path-one-now' : 'path-one-before')))[0].path, two = (await table(await group(now ? 'path-two-now' : 'path-two-before')))[0].path, ROW = '.ctx-row[data-row="1"]'; await change(id, { ctxAdd: { path: one, note: '' } }); await sleep(400); await openGroup(now, id, 'settings'); await until(`!!document.querySelector(${J(`${ROW} .ctx-path-input`)})`, 8000); await run(`document.querySelector(${J(ROW)}).scrollIntoView({ block: 'center' })`); await sleep(300);
    await over(`${ROW} .ctx-path-input`, `${two}/`); s.found = await until(`document.querySelector(${J(`${ROW} .path-field`)}).dataset.state === 'ok'`, 8000); await key('Enter', 13); await until(`(app.sidebar._taskById(${J(id)}).ctx[1] || {}).path === ${J(two)}`, 5000); await press(`${ROW} .ctx-tag[data-tag="readonly"]`); await sleep(900); s.said = await toasts(); s.row = (await table(id)).slice(1).map((r) => [r.path === two, r.tags]);
  });
  ok(holds(() => R1.found && R2.found && J(R1.row) === J([[true, ['readonly']]]) && !R1.said.includes('is gone')), 'a row given a path with a slash at its end, which the hub keeps without: the next press finds the row', R1);
  ok(holds(() => J(R2.row) === J([[true, []]]) && R2.said.includes('is gone')), '…RED (the path as it was typed): the row is said to be gone, and the press does nothing', R2);

  const [W1, W2] = await scene('a note that is too long waits, and its row goes:', async (s, now) => {
    const id = await group(now ? 'stray-now' : 'stray-before'); await change(id, { ctxAdd: { path: '/nowhere/the-row', note: '' } }); await sleep(400); await openGroup(now, id, 'settings'); await until(`document.querySelectorAll('${NOTE}').length === 2`, 8000); await run(`const b = document.querySelectorAll('${NOTE}')[1]; b.id = 'ts-long'; b.scrollIntoView({ block: 'center' })`); await sleep(300);
    await press('#ts-long'); await type('w'.repeat(503)); await press('.ctx-headrow'); await sleep(500); s.waits = (await table(id))[1].note; await change(id, { ctxRow: { path: '/nowhere/the-row', remove: true } }); await until(`document.querySelectorAll('${NOTE}').length === 1`, 5000); await sleep(300); s.left = ((await val(LEFT)) || '').length; s.said = (await toasts()).includes('The row /nowhere/the-row is gone');
  });
  ok(holds(() => W1.waits === '' && W1.left === 503 && W1.said && W2.left === 0), 'a note of 503 characters waits in its box, and another device takes its row away: it stands under the table, and that is said; RED: it is nowhere', [W1, W2]);
}

// ── A ROW IS ITSELF, WHATEVER IT IS CALLED BY NOW (round 987, 主开发 r19157) ── its new path was kept in a map for as long as the window stood, and the boxes held the row as it was drawn
{
  const NOTE = '.ctx-note-input', ROW = '.ctx-row[data-row="1"]', PATH = `${ROW} .ctx-path-input`, MINE = `${ROW} ${NOTE}`, table = async (id) => (await rowOf(id)).ctx;
  /** a group whose second row is the folder `one`; `two` is another folder that is there */
  const start = async (now, name, row = {}, old = 'detailDrawn') => {
    const dir = async (x) => (await table(await group(`${name}-${x}-${now ? 'now' : 'old'}`)))[0].path, one = await dir('one'), two = await dir('two'), id = await group(`${name}-${now ? 'now' : 'old'}`); await change(id, { ctxAdd: { path: one, note: '', ...row } }); await sleep(400);
    await openGroup(now, id, 'settings', old); await until(`!!document.querySelector(${J(PATH)})`, 8000); await run(`document.querySelector(${J(ROW)}).scrollIntoView({ block: 'center' })`); await sleep(300);
    const said = (path, k = 1) => until(`((app.sidebar._taskById(${J(id)}).ctx || [])[${k}] || {}).path === ${J(path)}`, 6000), typed = async (path) => { await over(PATH, path); return until(`document.querySelector(${J(`${ROW} .path-field`)}).dataset.state === 'ok'`, 8000); };
    return { id, one, two, dir, said, typed, name: (p) => (p === one ? 'one' : p === two ? 'two' : p), rows: async () => (await table(id)).slice(1) };
  };
  const [A1, A2] = await scene('a path that was a row\'s before is a row again, its cross pressed twice:', async (s, now) => {
    const g = await start(now, 'again', { note: 'the first' }); await g.typed(g.two); await key('Enter', 13); s.there = await g.said(g.two); await press('.ctx-headrow'); await sleep(500); await change(g.id, { ctxAdd: { path: g.one, note: 'the second' } }); s.both = await g.said(g.one, 2); await until(`!!document.querySelector('.ctx-row[data-row="2"] .ctx-del')`, 4000); await sleep(300); await noToasts();
    await run(`const x = document.querySelector('.ctx-row[data-row="2"] .ctx-del'); x.click(); x.click()`); await sleep(1500); s.said = await toasts(); s.rows = (await g.rows()).map((r) => [g.name(r.path), r.note]);
  }, 'drawn');
  ok(holds(() => A1.there && A2.there && A1.both && A2.both && J(A1.rows) === J([['two', 'the first']]) && A1.said === ''), 'a row\'s former path is a row of its own again, and its cross is pressed twice: that row goes, the other one stands, and nothing is said of the second press', A1);
  ok(holds(() => J(A2.rows) === J([])), '…RED (a new path remembered for ever): the other row is gone as well', A2);

  const [B1, B2] = await scene('a path changed, and changed back in the same box:', async (s, now) => {
    const g = await start(now, 'back'); await g.typed(g.two); await key('Enter', 13); s.there = await g.said(g.two); await g.typed(g.one); await key('Enter', 13); await g.said(g.one); await sleep(300); s.path = g.name((await g.rows())[0].path);
  }, 'drawn');
  ok(holds(() => B1.there && B2.there && B1.path === 'one' && B2.path === 'two'), 'a path changed and put back at once, both by Enter: both are written; RED (compared with the row as it was drawn): the second one is dropped', [B1, B2]);

  const [C1, C2] = await scene('a note typed right behind its row\'s new path:', async (s, now) => {
    const g = await start(now, 'note'); await g.typed(g.two); await run(`__ts.hold = ${J(`PATCH /api/tasks/${g.id}`)}`); await press(MINE); s.held = await until('__ts.held.length === 1', 4000); await type('hello'); s.typing = await val(MINE); await key('Tab', 9); await sleep(300); await run('__ts.go()'); s.there = await g.said(g.two); await sleep(1500); s.taken = (await g.rows())[0].note; await change(g.id, { ctxRow: { path: g.two, set: { note: 'world' } } }); await until(`((app.sidebar._taskById(${J(g.id)}).ctx || [])[1] || {}).note === 'world'`, 5000); await sleep(400);
    s.shown = await val(MINE); if (s.shown !== null) await press(MINE); await press('.ctx-headrow'); await sleep(900); s.after = (await g.rows())[0].note; s.left = await val('.ctx-left input');
  }, 'drawn');
  ok(holds(() => C1.held && C2.held && C1.there && C2.there && C1.typing === 'hello' && C1.taken === 'hello' && C1.shown === 'world' && C1.after === 'world' && C1.left === null), 'a note typed and left while its row\'s new path is on its way is taken and no longer waits: another device\'s note is shown, and leaving the box writes nothing over it', C1);
  ok(holds(() => C2.shown !== 'world' || C2.after !== 'world' || C2.left !== null), '…RED (waiting under the name of before): the words the hub has stand as not taken', C2);

  const [D1, D2] = await scene('the caret in a note as its row\'s new path is drawn:', async (s, now) => {
    const g = await start(now, 'caret'); await g.typed(g.two); await run(`document.querySelector(${J(MINE)}).dataset.old = '1'`); await press(MINE); s.there = await g.said(g.two); s.drawn = await until(`!!document.querySelector(${J(MINE)}) && !document.querySelector(${J(MINE)}).dataset.old`, 5000); await sleep(300); s.caret = await inUse(MINE); await type('goes here'); s.words = await val(MINE);
  }, 'drawn');
  ok(holds(() => D1.there && D2.there && D1.drawn && D2.drawn && D1.caret === true && D1.words === 'goes here' && D2.caret === false && D2.words === ''), 'the caret stands in the note of a row whose new path is drawn, and what is typed goes there; RED (looked for by the former name): it is in no box', [D1, D2]);

  const [E1, E2] = await scene('a row opened to other groups while a path is typed in it:', async (s, now) => {
    const g = await start(now, 'wider', {}, 'detailLive'), wide = async () => (await g.rows()).map((r) => [g.name(r.path), r.share, r.children === true]), LINE = `${ROW} .ctx-res.ctx-warn`; await g.typed(g.two); await change(g.id, { ctxRow: { path: g.one, set: { share: 'rw', children: true } } }); await until(`((app.sidebar._taskById(${J(g.id)}).ctx || [])[1] || {}).share === 'rw'`, 5000); await sleep(300);
    await press('.ctx-headrow'); await sleep(1500); s.first = await wide(); s.box = g.name(await val(PATH)); s.line = await text(LINE); s.tag = await evalJs(`document.querySelector(${J(`${ROW} .ctx-tag[data-tag="share"]`)}).classList.contains('on')`);
    if (now) { await shot('row-opened-meanwhile'); await press(TAB('members')); await sleep(400); await press(TAB('settings')); await until(`!!document.querySelector(${J(PATH)})`); await sleep(400); s.again = [g.name(await val(PATH)), ((await text(LINE)) || '').includes('open to more groups')]; await press(PATH); await key('Enter', 13); await g.said(g.two); await sleep(300); s.gone = [await inUse(PATH), await text(LINE)]; s.second = await wide(); }
  }, 'live');
  ok(holds(() => J(E1.first) === J([['one', 'rw', true]]) && E1.box === 'two' && E1.line.includes('open to more groups') && E1.tag === true), 'a path typed into a row that another device opened to other groups meanwhile is refused by name as the box is left: the row keeps its path, the typed one stands in its box, and the tags show what is new', E1);
  ok(holds(() => J(E1.again) === J(['two', true]) && J(E1.second) === J([['two', 'rw', true]]) && J(E1.gone) === J([true, null])), '…it stands there over a change of tab, with its line, and is not asked again by that; Enter, the tags seen, and it is taken: the line goes at once, the caret still in the box', E1);
  ok(holds(() => J(E2.first) === J([['two', 'rw', true]])), '…RED (the tags as they are at the press, not as the path was typed): the folder is open to them at once', E2);

  const [F1, F2] = await scene('a path that is refused in «+ Add a path»:', async (s, now) => {
    const g = await start(now, 'add'), ADD = '.ctx-add-input', at = `PATCH /api/tasks/${g.id}`, WARN = '.ctx-add .ctx-warn'; await run(`document.querySelector('${ADD}').scrollIntoView({ block: 'center' }); __ts.on[${J(at)}] = { status: 503, error: 'the scene refuses' }`); await over(ADD, g.two); await until(`document.querySelector('.ctx-add .path-field').dataset.state === 'ok'`, 8000); await key('Enter', 13); await sleep(1200); s.box = g.name(await val(ADD)); s.line = await text(WARN);
    await press(TAB('members')); await sleep(400); await press(TAB('settings')); await until(`!!document.querySelector('${ADD}')`); await sleep(500); s.again = [g.name(await val(ADD)), await text(WARN)]; await run(`delete __ts.on[${J(at)}]`); if (now) { await press(ADD); await key('Enter', 13); s.taken = await g.said(g.two, 2); await sleep(600); s.empty = [await val(ADD), await text(WARN)]; }
  }, 'drawn');
  ok(holds(() => F1.box === 'two' && F1.line.includes('Not taken') && F1.again[0] === 'two' && F1.again[1].includes('Not taken') && F1.taken && J(F1.empty) === J(['', null])), 'a path refused in «+ Add a path» stands there and says that it was not taken, over a change of tab; Enter again, and it is a row', F1);
  ok(holds(() => F2.again[0] === '' && F2.again[1] === null), '…RED: it is gone', F2);

  // …and what a reader of the cure found beside them: orders of the answer, the hub's word and the next press
  const [G1, G2] = await scene('a second path in the box of a new one, left by a press beside it:', async (s, now) => {
    const g = await start(now, 'second'), three = await g.dir('three'); await g.typed(g.two); await key('Enter', 13); s.there = await g.said(g.two); await sleep(700); await g.typed(three); await press('.ctx-headrow'); s.taken = await g.said(three); s.path = (await g.rows())[0].path === three;
  }, 'drawn');
  ok(holds(() => G1.there && G2.there && G1.taken && G1.path && !G2.path), 'a row\'s new path is taken, and the next one typed in the same box is written as the box is left; RED (its field filed under the former name): a draw makes a new box, and that path goes without a word', [G1, G2]);

  const [H1, H2] = await scene('a path left by a press on another tab, and by the window\'s cross:', async (s, now) => {
    const g = await start(now, 'leave'), three = await g.dir('three'), ADD = '.ctx-add-input'; await g.typed(g.two); await press(TAB('members')); s.tab = await g.said(g.two); await press(TAB('settings')); await until(`!!document.querySelector('${ADD}')`); await run(`document.querySelector('${ADD}').scrollIntoView({ block: 'center' })`); await sleep(300);
    await over(ADD, three); await until(`document.querySelector('.ctx-add .path-field').dataset.state === 'ok'`, 8000); await press('.window:has(.task-detail-tabs) .win-close'); s.cross = await g.said(three, 2);
  }, 'drawn');
  ok(holds(() => H1.tab && H1.cross && !H2.tab && !H2.cross), 'a path typed in a row and left by a press on another tab is written, and one typed in «+ Add a path» as the window is closed; RED: both go without a word', [H1, H2]);

  const [I1, I2] = await scene('Enter, and then a press beside the box, in a row opened meanwhile:', async (s, now) => {
    const g = await start(now, 'twice'), at = `PATCH /api/tasks/${g.id}`; await g.typed(g.two); await change(g.id, { ctxRow: { path: g.one, set: { share: 'rw' } } }); await until(`((app.sidebar._taskById(${J(g.id)}).ctx || [])[1] || {}).share === 'rw'`, 5000); await sleep(300); s.asked = 0;
    await run(`__ts.hold = ${J(at)}`); await key('Enter', 13); s.held = await until('__ts.held.length === 1', 4000); await press('.ctx-headrow'); await sleep(600); await run('__ts.go()'); await sleep(1500); s.rows = (await g.rows()).map((r) => [g.name(r.path), r.share]); s.box = g.name(await val(PATH)); s.asked = (await sent()).filter((x) => x.to.endsWith(g.id)).length;
  }, 'drawn');
  ok(holds(() => I1.held && I2.held && I1.asked === 1 && J(I1.rows) === J([['one', 'rw']]) && I1.box === 'two' && J(I2.rows) === J([['two', 'rw']])), 'the box left while Enter\'s answer is on its way asks no second time: refused once, the row keeps its path; RED (nothing said of what the press saw): the folder is open to them', [I1, I2]);

  const [K1, K2] = await scene('a path that is not there, typed in a row that goes:', async (s, now) => {
    const g = await start(now, 'nowhere'), none = `${g.one}-nowhere`, n = (k) => `(app.sidebar._taskById(${J(g.id)}).ctx || []).length === ${k}`; await over(PATH, none); await key('Enter', 13); s.not = await until(`document.querySelector(${J(`${ROW} .path-field`)}).dataset.state === 'unresolved'`, 8000);
    await press(TAB('members')); await sleep(300); await change(g.id, { ctxRow: { path: g.one, remove: true } }); await until(n(1), 5000); await press(TAB('settings')); await sleep(600); s.left = (await val('.ctx-left input')) === none; await change(g.id, { ctxAdd: { path: g.one, note: '' } }); await until(n(2), 5000); await until(`!!document.querySelector(${J(PATH)})`); await sleep(400); s.box = g.name(await val(PATH));
    if (now) { await over(PATH, none); await key('Enter', 13); await until(`document.querySelector(${J(`${ROW} .path-field`)}).dataset.state === 'unresolved'`, 8000); await noToasts(); await press(`${ROW} .ctx-del`); await until(n(1), 5000); await sleep(800); s.mine = [await toasts(), await evalJs(`document.querySelectorAll('.ctx-left').length`)]; }
  }, 'drawn');
  ok(holds(() => K1.not && K2.not && K1.left && K1.box === 'one' && !K2.left && K2.box !== 'one'), 'a path that was not found stands under the table when its row goes behind another tab, and a later row of that path shows its own; RED: the words come back in the new row\'s box', [K1, K2]);
  ok(holds(() => J(K1.mine) === J(['', 1])), '…and the person\'s own press on the row\'s cross takes them along: nothing is said of them, and no second line stands under the table', K1);

  const [L1, L2] = await scene('a note left between the answer and the hub\'s word of its row\'s new path:', async (s, now) => {
    const g = await start(now, 'between', {}, 'detailLive'), at = `PATCH /api/tasks/${g.id}`; await g.typed(g.two); await run(`__ts.hold = ${J(at)}`); await key('Enter', 13); s.held = await until('__ts.held.length === 1', 4000); await press(MINE); await type('hello'); await change(g.id, { objective: 'said meanwhile' }); await until(`app.sidebar._taskById(${J(g.id)}).objective === 'said meanwhile'`, 5000); await sleep(300); await noToasts();
    await run('__ts.deaf(); __ts.go()'); s.there = await g.said(g.two); await run(`__ts.hold = ${J(at)}`); await press('.ctx-headrow'); s.waits = await until('__ts.held.length === 1', 4000); await sleep(500); await run('__ts.go()'); await sleep(1000); s.left = await val('.ctx-left input'); s.said = await toasts(); s.note = (await g.rows())[0].note; await run('__ts.hears()');
  }, 'live');
  ok(holds(() => all([L1, L2], (s) => s.held && s.there && s.waits) && L1.left === null && L1.said === '' && L1.note === 'hello' && L2.left === 'hello'), 'a note left as the new path of its row is answered and not yet told to the page is taken in peace; RED (drawn from the table of before): its row is said to be gone', [L1, L2]);

  const [M1, M2] = await scene('a tag pressed twice, and the cross of a row that has another name by now:', async (s, now) => {
    const g = await start(now, 'press'); await run(`const x = document.querySelector(${J(`${ROW} .ctx-tag[data-tag="share"]`)}); x.click(); x.click(); const y = document.querySelector(${J(`${ROW} .ctx-tag[data-tag="discover"]`)}); y.click(); y.click()`); await sleep(1500); const [row] = await g.rows(); s.share = row.share; s.tags = row.tags || []; await noToasts();
    await run('__ts.deaf()'); await change(g.id, { ctxRow: { path: g.one, set: { path: g.two } } }); await run(`const x = document.querySelector(${J(`${ROW} .ctx-del`)}); x.click(); x.click()`); await sleep(1200); s.said = await toasts(); s.rows = (await g.rows()).map((r) => g.name(r.path)); await run('__ts.hears()');
  }, 'drawn');
  ok(holds(() => M1.share === null && J(M1.tags) === J([]) && M1.said.split('is gone').length === 2 && J(M1.rows) === J(['two']) && M2.share === 'ro' && J(M2.tags) === J(['discover']) && M2.said === ''), 'a tag pressed twice at once is as it was; the cross of a row that another device gave a new name says once that the row is gone; RED: the tags stay on, and the cross says nothing', [M1, M2]);

  const [P1, P2] = await scene('a path left by a press on another tab before the machine answered, and a newer one:', async (s, now) => {
    const g = await start(now, 'waits', {}, 'detailLive'), three = await g.dir('three'); await run(`__ts.hold = 'GET /api/dir-complete'`); await over(PATH, g.two); await sleep(400); await press(TAB('members')); await sleep(300); s.held = await evalJs('__ts.held.length > 0'); await run('__ts.hold = null');
    await press(TAB('settings')); await until(`!!document.querySelector(${J(PATH)})`); await sleep(300); s.typed = await g.typed(three); await key('Enter', 13); s.newer = await g.said(three); s.older = await evalJs('__ts.held.length'); await run('for (const f of __ts.held.splice(0)) f()'); await sleep(2500); s.three = (await g.rows())[0].path === three;
  }, 'live');
  ok(holds(() => P1.held && P2.held && P1.newer && P2.newer && P1.three && !P2.three), 'a path that waits for its machine behind another tab gives way to the newer one typed in that row; RED (let run): the older path wins as its answer comes', [P1, P2]);

  const [Q1, Q2] = await scene('Browse… pressed in a row that is opened to other groups meanwhile:', async (s, now) => {
    // both rows under the home folder: the box asks nothing until it is touched, and Browse… opens at the row above (a folder outside home is test-path-field-chrome's)
    const g = await start(now, 'browse', {}, 'detailLive'), home = await evalJs('app._localHome'), at = (name) => `${home}/${name}-${now ? 'now' : 'old'}`, mine = at('browse'), above = at('browse-above'); for (const [k, to] of [above, mine].entries()) { fs.mkdirSync(to); await change(g.id, { ctxRow: { path: (await table(g.id))[k].path, set: { path: to } } }); await g.said(to, k); }
    s.drawn = await until(`[0, 1].every((k) => { const r = document.querySelector('.ctx-row[data-row="' + k + '"]'); return r && r.dataset.kind === 'dir' && r.querySelector('.ctx-path-input').value.startsWith(${J(home)}); })`, 8000); await sleep(300); if (!s.drawn) return; await press(`${ROW} .pf-pick`); s.open = await until(`!!document.querySelector('.pf-picker')`, 5000); await change(g.id, { ctxRow: { path: mine, set: { share: 'rw' } } }); await until(`document.querySelector(${J(`${ROW} .ctx-tag[data-tag="share"]`)}).classList.contains('on')`, 5000); await sleep(300);
    await run(`document.querySelector(${J(PATH)})._pathField.set(${J(g.two)}, { commit: true, how: 'picker' })`); await sleep(1800); s.rows = (await g.rows()).map((r) => [r.path === mine ? 'mine' : g.name(r.path), r.share]);   // (what the picker's own press does)
  }, 'live');
  ok(holds(() => Q1.drawn && Q2.drawn && Q1.open && Q2.open && J(Q1.rows) === J([['mine', 'rw']]) && J(Q2.rows) === J([['two', 'rw']])), 'a folder picked in Browse… counts from what the row showed as Browse… was pressed: opened to other groups since, it is refused by name; RED: the folder is open to them', [Q1, Q2]);

  // round 989 (主开发 r19199)
  const [R1, R2] = await scene('half a path in its box as another device closes the window:', async (s, now) => {
    const g = await start(now, 'half', {}, 'detailLive'), three = await g.dir('three'), ADD = '.ctx-add-input', shut = () => run(`app.wm.closeWindow([...app.wm.windows.values()].find((w) => w._taskDetailId === ${J(g.id)}).id)`);   // (what layout.js does with that device's record)
    await g.typed(g.two); s.caret = await inUse(PATH); await shut(); await sleep(1500); await openGroup(now, g.id, 'settings', 'detailLive'); await until(`!!document.querySelector('${ADD}')`, 8000); await run(`document.querySelector('${ADD}').scrollIntoView({ block: 'center' })`); await sleep(300);
    await over(ADD, three); await until(`document.querySelector('.ctx-add .path-field').dataset.state === 'ok'`, 8000); await shut(); await sleep(1500); s.rows = (await g.rows()).map((r) => (r.path === three ? 'three' : g.name(r.path)));
  }, 'live');
  ok(holds(() => R1.caret && R2.caret && J(R1.rows) === J(['one']) && J(R2.rows) === J(['two', 'three'])), 'nobody left the box: half a path that is a folder writes nothing as another device closes the window, neither in a row nor in «+ Add a path»; RED (asked for at any end): the row points there, and a new row stands', [R1, R2]);

  const [S1, S2] = await scene('a tag pressed off that another device has turned off already:', async (s, now) => {
    const g = await start(now, 'turned', { share: 'ro' }, 'detailLive'), at = `PATCH /api/tasks/${g.id}`, TAG = `${ROW} .ctx-tag[data-tag="share"]`; await press(MINE); await type('hello'); await change(g.id, { ctxRow: { path: g.one, set: { share: null } } }); await until(`!((app.sidebar._taskById(${J(g.id)}).ctx || [])[1] || {}).share`, 5000); await sleep(400);
    s.on = await evalJs(`document.querySelector(${J(TAG)}).classList.contains('on')`); await run(`__ts.hold = ${J(at)}`); await press(TAG); s.held = await until('__ts.held.length === 1', 4000); await sleep(600); s.drawn = await evalJs(`!document.querySelector(${J(TAG)}).classList.contains('on')`); await run('__ts.go()'); await sleep(1500); const [row] = await g.rows(); s.row = [row.note, row.share];
    if (now) {   // …and «Read-only» pressed on a row that is closed by now
      const SEG = `${ROW} .ctx-share [data-share="ro"]`, share = async (v) => { await change(g.id, { ctxRow: { path: g.one, set: { share: v } } }); await until(`(((app.sidebar._taskById(${J(g.id)}).ctx || [])[1] || {}).share || null) === ${J(v)}`, 5000); await sleep(400); };
      await share('rw'); await until(`!!document.querySelector(${J(SEG)})`, 4000); await press(MINE); await type('more '); await share(null); await press(SEG); await sleep(1500); s.seg = (await g.rows())[0].share;
    }
  }, 'live');
  ok(holds(() => [S1, S2].every((x) => x.on && x.held && x.drawn) && J(S1.row) === J(['hello', null]) && J(S2.row) === J(['hello', 'ro'])), 'a tag still drawn on, turned off by another device, is pressed off while the row\'s note is on its way: off is what the hub has; RED (its direction read as its turn comes, behind a draw): the folder is open again', [S1, S2]);
  ok(holds(() => S1.seg === null), '…and «Read-only», pressed on the switch of a row that another device has closed since, does not open it', S1);
}

// ── THE OPEN EDITOR of a Backlog item (r19123) ── another tab of the window, and ✕, dropped it with what was typed in it
{
  const EDIT = '.task-log-edit[data-bl-id]', TI = `${EDIT} input`, TA = `${EDIT} textarea`, OPEN = '.task-log-bl .task-log-blbtn[title="Edit text and detail"]', item = async (id) => ((await rowOf(id)).backlog || []).map((b) => [b.text, b.detail || '', b.priority]);
  const start = async (id, now) => { await change(id, { backlogAdd: { text: 'an item', detail: 'as it was', addedBy: 'user', status: 'open', addedAt: 1 } }); await openGroup(now, id, 'backlog'); await until(`!!document.querySelector('.task-log-bl')`); await press(OPEN); return until(`!!document.querySelector('${EDIT}')`, 3000); };
  const tabs = async () => { await press(TAB('members')); await sleep(400); await press(TAB('backlog')); await until(`!!document.querySelector('.task-log-addwrap')`); await sleep(300); }, seenNow = async () => [await val(TI), await val(TA)];
  const [N, O] = await scene('an item\'s open editor:', async (s, now) => {
    const id = await group(now ? 'edit-now' : 'edit-before'), at = `PATCH /api/tasks/${id}`; s.open = await start(id, now); await over(TI, 'another line'); await over(TA, 'half a det'); await sent();
    await tabs(); s.overATab = await seenNow(); s.nothing = (await sent()).filter((x) => x.to.endsWith(id)).length;
    if (now) {
      await line(id, 'said meanwhile', 'one'); s.overADraw = await seenNow(); await press('.window:has(.task-detail-tabs) .win-close'); await sleep(400); await openGroup(now, id, 'backlog'); await until(`!!document.querySelector('.task-log-addwrap')`); await sleep(300); s.overItsWindow = await seenNow(); await shot('editor-stands');
      // saved behind the tab: the hub's late yes closes it where it stands by then; typed on meanwhile it stays, and goes from what was saved
      await run(`__ts.hold = ${J(at)}`); await press(`${EDIT} .btn-create`); s.held = await until('__ts.held.length === 1', 4000); await tabs(); s.waits = await seenNow(); await run('__ts.go()'); s.closed = await until(`!document.querySelector('${EDIT}')`, 5000); s.item = await item(id);
      await until(`!!document.querySelector(${J(OPEN)})`, 5000); await press(OPEN); await until(`!!document.querySelector('${EDIT}')`, 3000); await over(TA, 'sent'); await run(`__ts.hold = ${J(at)}`); await press(`${EDIT} .btn-create`); await until('__ts.held.length === 1', 4000); await press(TA); await run(`const b = document.querySelector('${TA}'); b.setSelectionRange(b.value.length, b.value.length)`); await type(' and more'); await run('__ts.go()'); await sleep(900);
      s.onIt = await seenNow(); s.after = await item(id); await press(`${EDIT} .btn-create`); s.end = await until(`!document.querySelector('${EDIT}')`, 5000); s.last = await item(id);
    }
  });
  ok(holds(() => N.open && O.open && J(N.overATab) === J(['another line', 'half a det']) && N.nothing === 0 && J(O.overATab) === J([null, null])), 'an item\'s open editor stands with what is in it over another tab of its window, and nothing is sent; RED: it is gone', [N, O]);
  ok(holds(() => all([N.overADraw, N.overItsWindow], (v) => J(v) === J(['another line', 'half a det']))), '…over a line of the group\'s log and over the window\'s own end as well', N);
  ok(holds(() => N.held && J(N.waits) === J(['another line', 'half a det']) && N.closed && J(N.item) === J([['another line', 'half a det', 'normal']])), '…saved behind the tab, it closes where it stands as the hub answers, and the item is as it was written', N);
  ok(holds(() => J(N.onIt) === J(['another line', 'sent and more']) && J(N.after) === J([['another line', 'sent', 'normal']]) && N.end && J(N.last) === J([['another line', 'sent and more', 'normal']])), '…typed on while the hub takes it, it stays open with that, and Save sends the rest', N);

  const [T] = await scene('an item\'s editor open in two windows of one group:', async (s, now) => {
    const id = await group(now ? 'edit2-now' : 'edit2-before'), HERE = '.task-detail-body ', THERE = '.task-log:not(.task-log-embedded) '; await start(id, now); await over(`${HERE}${TI}`, 'from the group window'); await openLog(now, id, 'backlog'); await until(`!!document.querySelector(${J(THERE + '.task-log-bl')})`); await press(THERE + OPEN); await until(`!!document.querySelector(${J(THERE + EDIT)})`, 3000); await over(`${THERE}${TI}`, 'from the log window');
    await run(`for (const w of [...app.wm.windows.values()]) app.wm.closeWindow(w.id)`); await until(`!document.querySelector('${EDIT}')`, 3000); await sleep(300); await openLog(now, id, 'backlog'); await until(`!!document.querySelector('.task-log-addwrap')`); await sleep(300); s.first = await val(TI); if (now) { await press(`${EDIT} .task-detail-btn`); await sleep(400); s.second = await val(TI); await press(`${EDIT} .task-detail-btn`); await sleep(400); s.none = await val(TI); }
  });
  ok(holds(() => J([T.first, T.second].sort()) === J(['from the group window', 'from the log window']) && T.none === null), 'the same item\'s editor open in two windows, both closed: one stands in the next window, the other one comes as it is let go, and none is lost', T);

  const [A1, A2] = await scene('an item written elsewhere while its editor is open:', async (s, now) => {
    const id = await group(now ? 'meanwhile-now' : 'meanwhile-under'), log = async () => { await openLog(now, id, 'backlog', 'logUnder'); await until(`!!document.querySelector('.task-log-addwrap')`); await sleep(300); }, elsewhere = async (detail) => { await change(id, { backlogRow: { id: ((await rowOf(id)).backlog || [])[0].id, set: { detail } } }); await until(`((app.sidebar._taskById(${J(id)}).backlog || [])[0] || {}).detail === ${J(detail)}`, 5000); await sleep(300); };
    await change(id, { backlogAdd: { text: 'an item', detail: 'as it was', addedBy: 'user', status: 'open', addedAt: 1 } }); await log(); await press(OPEN); await until(`!!document.querySelector('${EDIT}')`, 3000); await run(`for (const w of [...app.wm.windows.values()]) app.wm.closeWindow(w.id)`); await sleep(300); await elsewhere('newer words'); await log(); s.follows = await val(TA);
    await over(TA, 'mine'); await elsewhere('the newest words'); await press(`${EDIT} .btn-create`); await sleep(700); s.asked = (await item(id))[0][1]; s.words = await text(`${EDIT} .ctx-warn:not([hidden])`); if (now) { await shot('editor-asks'); await press(`${EDIT} .btn-create`); s.closed = await until(`!document.querySelector('${EDIT}')`, 5000); s.last = (await item(id))[0][1]; }
  }, 'under');
  ok(holds(() => A1.follows === 'newer words' && A2.follows === 'as it was'), 'an open editor nobody typed in comes back with the item as it is by then; RED: with the words of before', [A1, A2]);
  ok(holds(() => A1.asked === 'the newest words' && A1.words.includes('the newest words') && A1.words.includes('Press Save again') && A1.closed && A1.last === 'mine' && A2.asked === 'mine'), '…what was typed would write over what another device wrote meanwhile: Save says so and asks for a second press; RED: it is written over without a word', [A1, A2]);
}
end();
