#!/usr/bin/env node
// A CHAT THAT WAS CLEARED, THE PAGE's HALF (row B-8656; the hub's: scripts/test-cleared-chat.mjs). The window goes on with a new conversation: a quiet line says so and names the one before, and a
// press on that name opens it. What stands above the line stays to be read, and is another conversation's: no fork and no rewind starts there, and at the top the line is the word.
// In-process: the REAL methods of the page (src/lib/chat-view.js, chat-cleared.js, chat-renderers.js, internal-link-ui.js, internal-link-door.js) over the stand-in window of ./lib/chat-window-stand.mjs.
//   ① the line's words   ② its press   ③ it comes live   ④ which conversation the window asks for   ⑤ no road from above it   ⑥ at the top, and a typed /clear where the program has none   ⑦ while the window cannot hold the new one yet   ⑧ what still waits for the one before
// REDS: one cure taken out of a copy by a string-exact edit, judged on the witness its own leg names.
import { anchored } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { El, maker, windowOf, talk, slab } from './lib/chat-window-stand.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, { MessageManager } = require('../src/message-manager.js');
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), load = (rel) => import(pathToFileURL(path.join(REPO, rel)).href);
const MU = mutantCopies('cleared-chat-page', REPO), toasts = globalThis.__clearedToasts = [];
const copyOf = async (rel, tag, edits) => import(pathToFileURL(MU.write(rel, edits.reduce((s, [from, to]) => anchored(s, from, to, `${tag}: ${rel}`), read(rel)), tag, { esm: true })).href);
const VIEW = 'src/lib/chat-view.js', LINE = 'src/lib/chat-cleared.js', DRAW = 'src/lib/chat-renderers.js', PRESS = 'src/lib/internal-link-ui.js';
globalThis.requestAnimationFrame = (f) => setTimeout(f, 0); globalThis.cancelAnimationFrame = clearTimeout; globalThis.fetch = async () => ({ ok: true, json: async () => ({}) });
/** the page's window, its toasts kept; with one cure taken out of it */
const viewWithout = async (tag, edits = []) => (await copyOf(VIEW, tag, [['copyText, escHtml, showToast, showConfirmDialog,', 'copyText, escHtml, showConfirmDialog,'], ['\nclass ChatView {', '\nconst showToast = (text) => { globalThis.__clearedToasts.push(text); return { remove() { } }; };\nclass ChatView {'], ...edits])).ChatView;
const View = await viewWithout('page'), { ChatRenderers } = await load(DRAW), CLEARED = await load(LINE), UI = await load(PRESS), DOOR = await load('src/lib/internal-link-door.js');
globalThis.window = globalThis.window || globalThis; globalThis.document = { visibilityState: 'visible', addEventListener() { }, querySelectorAll: () => [], getElementById: () => null, ...maker };

const WAS = '0e0e0e0e-1111-4222-8333-444455556666', NOW = '0e0e0e0e-1111-4222-8333-777788889999', KEY = `claude:${WAS}`, SID = 'web-1', soon = () => new Promise((r) => setTimeout(r, 8));
/** the line, made by the hub's own list of cards (src/message-manager.js vs_cleared) */
const lineOf = (name = 'Harbour plan', id = WAS, of = NOW, more = {}) => { const mm = new MessageManager(SID); mm._processSystem({ type: 'system', subtype: 'vs_cleared', uuid: `vscleared-${of}`, of, before: { id, name }, ...more }, false); return { ...JSON.parse(J(mm.messages.at(-1))), ts: Date.UTC(2026, 11, 24) }; };
/** a page: its list of conversations, its windows, and what it was asked to do */
const pageOf = ({ rows = [], wins = [], archived = false } = {}) => {
  const log = [], rec = (name) => (...a) => { log.push([name, ...a]); };
  const app = { sessions: new Map(wins.map(([w, sid]) => [w, { sessionId: sid }])), wm: { windows: new Map(wins.map(([w, , cid]) => [w, { _openSpec: { backend: 'claude', backendSessionId: cid } }])) },
    sidebar: { _allSessions: rows, _getSessionStateKey: (s) => `${s.backend || 'claude'}:${s.sessionId}`, getCustomName: () => '', isArchived: () => archived }, desktopManager: { desktops: [{ id: 'd1', name: 'Desktop 1' }], activeDesktopId: 'd1', heldRowOf: () => null },
    goToWinId: rec('goToWinId'), viewSession: rec('viewSession'), resumeSession: rec('resumeSession'), attachSession: rec('attachSession'), forkFromMessage: rec('forkFromMessage') };
  return { app, log, io: { toast: (w) => log.push(['toast', w]), menu: (x, y, items) => log.push(['menu', items.map((i) => i.label)]) } };
};
const doorOf = (p, ui = UI) => DOOR.registerInternalLinks({ targetOf: (kind, ref) => ui.targetOf(p.app, kind, ref), press: (kind, ref, at) => ui.pressLink(p.app, kind, ref, at, p.io) });
const ended = { backend: 'claude', sessionId: WAS, backendSessionId: WAS, cwd: '/w/p', name: 'Harbour plan', status: 'stopped' };

console.log('— ① the line, by the page\'s own drawing of a notice');
{
  const draw = (Of, msg, rows) => { doorOf(pageOf({ rows })); const r = Object.assign(Object.create(Of.prototype), { backend: 'claude', _machineName: () => '' }); const el = r.renderSystemMsg(msg)?.el; return { html: String(el?.innerHTML || ''), cls: el?.className || '' }; };
  const link = (x) => /<span class="chat-link chat-vs-link" data-vs-kind="conversation" data-vs-ref="([^"]*)" title="Go to this conversation">/.exec(x.html)?.[1] || null, words = (x) => x.html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]*>/g, '').trim();
  const known = draw(ChatRenderers, lineOf('Old name'), [{ ...ended, name: 'Harbour plan, renamed' }]), none = draw(ChatRenderers, lineOf(), [{ ...ended, sessionId: NOW, backendSessionId: NOW }]), bare = draw(ChatRenderers, lineOf(null), []);
  ok(words(known) === 'Cleared. Before it: Harbour plan, renamed' && link(known) === KEY && known.cls.split(' ').includes(CLEARED.CLEARED_LINE_CLASS) && !/title="Harness message/.test(known.html), 'it names the conversation before by the name it has now, the name is a link to it, and nothing calls the line a message of the program', known);
  ok(words(none) === 'Cleared. Before it: Harbour plan' && link(none) === KEY && words(bare) === 'Cleared. Before it: the conversation before' && link(bare) === KEY, 'a list that does not have that one yet: the name it was left with, or none, and a link all the same', { none, bare });
  const far = draw(ChatRenderers, lineOf('Harbour plan', WAS, NOW, { begun: true }), []);
  ok(words(far) === 'This conversation began at a clear. Before it: Harbour plan' && link(far) === KEY, 'where older cards can still come above it, it says that the conversation began at a clear, with the same link', far);
  const odd = draw(ChatRenderers, lineOf('<img src=x onerror=1> $& {name}'), []);
  ok(!odd.html.includes('<img') && odd.html.includes('&lt;img src=x onerror=1&gt; $&amp; {name}'), 'a name is words, whatever it holds', odd);
  const asks = MU.write(LINE, anchored(read(LINE), ", target: { state: 'known', name } });", ' });', 'the list alone'), 'listed', { esm: true }), drawer = (await copyOf(DRAW, 'listed', [["from './chat-cleared.js';", `from '${pathToFileURL(asks).href}';`], ["from 'marked';", `from '${import.meta.resolve('marked')}';`]])).ChatRenderers;   // (a copy lies in a folder with no packages)
  const red = draw(drawer, lineOf(), [{ ...ended, sessionId: NOW, backendSessionId: NOW }]);
  ok(link(red) === null && red.html.includes('unknown conversation'), `RED (the list alone is asked): the line has no link a moment after the clear: «${words(red)}»`, red);
}

console.log('— ② its press, by the chat\'s own click');
{
  /** a press on the name, in the line or in an agent's words → what the page did */
  const press = (p, { cls = CLEARED.CLEARED_LINE_CLASS, ui = UI, Of = ChatRenderers, ctx = { cwd: '/w/p', host: null } } = {}) => {
    doorOf(p, ui); let click = null; const row = new El('div', 20, `chat-msg ${cls}`), name = Object.assign(row.appendChild(new El('span', 0, 'chat-link chat-vs-link')), { textContent: 'Harbour plan' });
    Object.assign(name.dataset, { vsKind: 'conversation', vsRef: KEY });
    const r = Object.assign(Object.create(Of.prototype), { app: p.app, _messageList: { addEventListener: (what, f) => { if (what === 'click') click = f; } }, _sessionCtx: () => ctx, _linkOp() { } });
    r.setupLinkHandler(); click({ target: name, clientX: 3, clientY: 4, preventDefault() { }, stopPropagation() { } }); return p.log;
  };
  const views = (log) => log.length === 1 && log[0][0] === 'viewSession' ? [log[0][1], log[0][2], log[0][3], log[0][4]?.backendSessionId ?? log[0][4]?.backend ?? null] : log;
  const inList = press(pageOf({ rows: [ended] })), away = press(pageOf({ rows: [ended], archived: true })), notYet = press(pageOf({ rows: [{ ...ended, sessionId: NOW }] }), { ctx: { cwd: '/w/p', host: 'h-2' } });
  ok(views(inList)[0] === WAS && views(inList)[1] === '/w/p' && views(away)[0] === WAS, 'one press opens the conversation before, to be read: no menu, and an archived one too', { inList, away });
  ok(J(notYet) === J([['viewSession', WAS, '/w/p', 'Harbour plan', { backend: 'claude', backendSessionId: WAS, hostId: 'h-2' }]]), 'a list that does not have it yet: opened by its id, on the machine of this window', notYet);
  const open = press(pageOf({ rows: [ended], wins: [['w2', 'web-2', WAS]] }));
  ok(J(open) === J([['goToWinId', 'w2']]), 'it stands open: that window comes forward', open);
  const said = [press(pageOf({ rows: [ended] }), { cls: 'chat-assistant' }), press(pageOf({ rows: [{ ...ended, sessionId: NOW }] }), { cls: 'chat-assistant' })];
  ok(J(said) === J([[['menu', ['Resume here', 'Read its history']]], [['toast', 'unknown conversation']]]), 'the same link in an agent\'s words: as before, the menu, or that it is not known', said);
  // a copy of the same id on another machine is not the one that was cleared
  const TWIN = [{ ...ended, host: 'h-9', cwd: '/other' }], twin = press(pageOf({ rows: TWIN })), twinRed = press(pageOf({ rows: TWIN }), { ui: await copyOf(PRESS, 'any-machine', [['(listed.host || null) !== (opens.host || null)', 'false']]) });
  ok(J(twin) === J([['viewSession', WAS, '/w/p', 'Harbour plan', { backend: 'claude', backendSessionId: WAS }]]) && views(twinRed)[1] === '/other', 'the list knows that id on another machine alone: the one of this window\'s machine is opened (RED, whichever the list has: the other machine\'s)', { twin, twinRed });
  // …and the same by the name's own menu
  const byMenu = async (p, Of = ChatRenderers) => {
    doorOf(p); let open = null; const row = new El('div', 20, `chat-msg ${CLEARED.CLEARED_LINE_CLASS}`), name = Object.assign(row.appendChild(new El('span', 0, 'chat-link chat-vs-link')), { textContent: 'Harbour plan' }); Object.assign(name.dataset, { vsKind: 'conversation', vsRef: KEY });
    const r = Object.assign(Object.create(Of.prototype), { app: p.app, _messageList: { addEventListener: (what, f) => { if (what === 'contextmenu') open = f; } }, _sessionCtx: () => ({ cwd: '/w/p', host: null }), _linkOp() { }, flashLink() { } });
    globalThis.__clearedMenu = null; r.setupLinkHandler(); open({ target: name, clientX: 3, clientY: 4, preventDefault() { }, stopPropagation() { } }); return (globalThis.__clearedMenu || [])[0];
  };
  const withMenu = (tag, ...edits) => copyOf(DRAW, tag, [["from 'marked';", `from '${import.meta.resolve('marked')}';`], ...edits]);
  const atOf = async (tag, ...edits) => (await byMenu(pageOf({ rows: [ended] }), (await withMenu(tag, ['internalLinkMenu(kind, ref, { x:', 'globalThis.__clearedMenu = [{ x:'], [' }, (w) => this.flashLink(el, w));\n        return;', ' }];\n        return;'], ...edits)).ChatRenderers))?.opens || null, go = await atOf('menu'), goRed = await atOf('menu-red', ['y: e.clientY, ...opensOf(el) }', 'y: e.clientY }']);
  ok(J(go) === J({ name: 'Harbour plan', cwd: '/w/p', host: null }) && goRed === null, 'its menu\'s «Go» is told the same as a press on the name (RED, told nothing: it is any link, with a menu behind the menu)', { go, goRed });
  const plain = await copyOf(PRESS, 'plain', [['  if (at.opens && kind === ', '  if (false && kind === ']]), red = [press(pageOf({ rows: [ended] }), { ui: plain }), press(pageOf({ rows: [{ ...ended, sessionId: NOW }] }), { ui: plain })];
  ok(J(red) === J(said), 'RED (the line is any link): a menu, and «unknown conversation»', red);
}

/** a window over a conversation of ten cards, whose list of conversations says `held`; `more`: what stands in it besides */
const windowed = (Of, { held = WAS, readOnly = false, msgs = talk(10).map((m) => ({ ...m, uuid: m.id, srcLine: m.line })) } = {}) => {
  const p = pageOf({ rows: held ? [{ ...ended, sessionId: held, backendSessionId: held, webuiId: SID, status: 'live' }] : [] }), seen = { anew: 0, bar: [], forgot: [] };
  const spec = { backend: 'claude', backendSessionId: WAS, sessionKey: KEY, cwd: '/w/p' };
  const w = windowOf(Of, { sessionId: SID, _readOnly: readOnly, app: p.app, winInfo: { _openSpec: spec }, _statusBar: { cleared: () => seen.bar.push('begins anew') }, _forgetCopy() { seen.forgot.push('the file before'); }, _forgetResident() { seen.forgot.push('its start'); }, _reattach() { seen.anew++; }, _noteEndedForkOf() { }, _noteRecordKind() { }, _liveInitModel() { }, _judgeLostSends() { }, applyStatus(s) { seen.bar.push(s.says); }, _hideTyping() { } });
  const s = slab(msgs, 1); w.v.loadHistory(s.messages, s.totalCount, false, { normEpoch: 1 });
  return Object.assign(w, { spec, seenBy: seen, log: p.log, app: p.app, comes: async (message) => { w.v._onOp({ op: 'create', message, seq: 1 }); await soon(); return w; } });
};
const marks = (w) => w.v._messages.map((m) => (m.beforeClear === true ? 'x' : '.')).join('');

console.log('— ③ the line comes live');
{
  const after = { id: `${SID}:u:first`, role: 'user', content: [{ type: 'text', text: 'the first word after it' }], ts: Date.UTC(2026, 11, 24, 1), uuid: 'first' };
  const w = await windowed(View).comes(lineOf()); await w.comes(after);
  ok(marks(w) === 'xxxxxxxxxx..' && w.v._messages.slice(0, 10).every((m) => m.srcLine === null), 'what stands above it is marked as the conversation\'s before, and names no place in this one\'s file; the line and what follows are not', { marks: marks(w) });
  ok(w.spec.backendSessionId === NOW && w.spec.sessionKey === `claude:${NOW}` && J(w.seenBy.bar) === '["begins anew"]', 'the window is the new conversation\'s, and its bar begins anew: no goal, no context and no cost of the one before', { spec: w.spec, bar: w.seenBy.bar });
  ok(w.seenBy.anew === 1 && w.v._seqPoisoned === true && w.v._listOther === true, 'it is drawn anew once, by the road of a window whose list is another one', { anew: w.seenBy.anew });
  { const was = windowed(View); was.v._messages[2].wentAlong = true; await was.comes(lineOf()); ok(was.v._messages[2].wentAlong === false && was.v._messages[2].beforeClear === true, 'one that went along at an earlier clear is not taken for one that goes along at this one (the hub says who does)', was.v._messages[2]); }
  const again = await w.comes(lineOf()); ok(again.seenBy.anew === 1 && again.seenBy.bar.length === 1, 'the same line sent once more does nothing', { anew: again.seenBy.anew, bar: again.seenBy.bar });
  // the page was away (asleep, no connection) as the line came: it is handed the list of now, whole
  const away = async (Of) => {
    const w = windowed(Of), list = [...w.v._messages.map((m) => ({ ...m, srcLine: null, beforeClear: true })), lineOf(), after], whole = { messages: list, totalCount: list.length, isStreaming: false, normEpoch: 1, chatStatus: { says: 'what the new one says' } };
    w.v._fullViewReset(whole); await soon(); w.v._fullViewReset({ ...whole, messages: [...list, { ...after, id: `${SID}:u:second`, uuid: 'second' }], totalCount: list.length + 1 }); await soon(); return { bar: w.seenBy.bar, forgot: w.seenBy.forgot, marks: marks(w) };
  };
  const slept = await away(View); ok(J(slept.bar) === J(['begins anew', 'what the new one says', 'what the new one says']) && J(slept.forgot) === J(['the file before']) && slept.marks === 'xxxxxxxxxx...', 'cleared while the page was away: the bar begins anew before it hears of the new one, and what was known of the other one\'s file goes, once', slept);
  const redAway = await away(await viewWithout('away', [['    if (this._clearedAway?.(msg.messages, msg)) this._listOther = true;', '    if (false) this._listOther = true;'], ['this._clearedAway?.(messages, meta);', ';']])); ok(!redAway.bar.includes('begins anew') && redAway.forgot.length === 0, 'RED (not asked): the bar says the goal and the context of the one before until the first answer, and its map stays', redAway);
  // …and the line lies above what that answer brings: the hub says in two ids that this window's conversation began at a clear
  const SRC = read(VIEW), missed = /const missedCut = [^\n]*\n\s*if \(\(this\._seqPoisoned \|\| missedCut\)[\s\S]*?\n {6}\}/.exec(SRC)?.[0] || '', far = async (Of, lines = missed) => {
    const w = windowed(Of), told = { messages: Array.from({ length: 50 }, (_, i) => ({ ...after, id: `${SID}:u:n${i}`, uuid: `n${i}` })), totalCount: 120, isStreaming: false, normEpoch: 1, chatStatus: { says: 'what the new one says' }, begunAtClear: { of: NOW, before: WAS } }; let anew = 0;
    const answers = (msg) => { const real = w.v._fullViewReset; w.v._fullViewReset = function (m) { anew++; return real.call(this, m); }; try { new Function('msg', lines).call(w.v, msg); } finally { delete w.v._fullViewReset; } };
    answers({ ...told, begunAtClear: null }); const before = anew; answers(told); await soon(); answers(told); await soon(); return { before, anew, bar: w.seenBy.bar, of: w.spec.backendSessionId, asks: w.v._getSessionIds().backendSessionId };
  };
  const long = await far(View), WANT = { before: 0, anew: 1, bar: ['begins anew', 'what the new one says'], of: NOW, asks: NOW };
  ok(!!missed && J(long) === J(WANT), 'fifty words were said behind the line meanwhile: the window is drawn anew by that answer, once, and is the new conversation\'s; an answer that names no clear changes nothing', long);
  const redFar = await far(View, anchored(missed, ' || this._clearedSince?.(msg) === true', '', 'the-cut-alone'));
  ok(redFar.anew === 0 && redFar.of === WAS, 'RED (a cut alone is looked for): what came after is laid under the cards of the one before, and the window stays that one\'s', redFar);
  const kept = windowed(View, { msgs: [lineOf(), ...talk(4)] }); await soon();
  ok(marks(kept) === '.....' && kept.seenBy.anew === 0 && kept.spec.backendSessionId === WAS, 'a window that finds the line in its history changes nothing: that history is the new conversation\'s already', { marks: marks(kept), anew: kept.seenBy.anew });
  const seen = await windowed(View, { readOnly: true }).comes(lineOf());
  ok(seen.seenBy.anew === 0 && marks(seen) === 'xxxxxxxxxx.', 'a window that only reads is not drawn anew', { anew: seen.seenBy.anew });
  const red = await windowed(await viewWithout('deaf', [['        if (!drawnBefore && isClearedLine(op.message)) this._clearedHere(op.message);\n', '']])).comes(lineOf());
  ok(marks(red) === '...........' && red.spec.backendSessionId === WAS && red.seenBy.anew === 0, 'RED (the line is a card like any other): nothing is marked, and the window stays the old one\'s', { marks: marks(red), spec: red.spec });
}

console.log('— ④ which conversation the window asks for');
{
  const asks = async (Of) => {
    const out = {}; for (const [say, held] of Object.entries({ before: WAS, none: null, own: SID, now: NOW, later: '0e0e0e0e-1111-4222-8333-aaaabbbbcccc' })) { const w = await windowed(Of, { held }).comes(lineOf()); out[say] = w.v._getSessionIds().backendSessionId.slice(-4); } return J(out);
  };
  const said = await asks(View), WANT = J({ before: '9999', none: '9999', own: '9999', now: '9999', later: 'cccc' });
  ok(said === WANT, 'the new one, from the line on: also where the list of conversations is a moment behind, or has no row yet; a later one is believed', said);
  const w = windowed(View); ok(w.v._getSessionIds().backendSessionId === WAS, 'with no clear: what the list says', w.v._getSessionIds());
  const red = await asks(await viewWithout('listed', [['this._idSinceClear(match?.backendSessionId || match?.sessionId || spec.backendSessionId || null)', 'match?.backendSessionId || match?.sessionId || spec.backendSessionId || null']]));
  ok(red !== WANT && JSON.parse(red).before === '6666', 'RED (the list alone): a moment after the clear it asks for the old one\'s pages', red);
}

console.log('— ⑤ no road from above the line');
{
  const reply = { id: `${SID}:u:r2`, role: 'assistant', content: [{ type: 'text', text: 'an answer after it' }], ts: Date.UTC(2026, 11, 24, 1), uuid: 'r2' };
  const button = (Of, msg) => { const el = new El('div'); Object.assign(Object.create(Of.prototype), { _onFork() { }, backend: 'claude', sessionId: SID }).addForkBtn(el, msg); return el.children.length; };
  const forks = async (Of) => { const w = await windowed(Of).comes(lineOf()); await w.comes(reply); toasts.length = 0; const [above, below] = [w.v._messages[1], w.v._messages.at(-1)]; w.v._forkFromMessage(above.uuid, above); const n = w.log.length, told = toasts.length; w.v._forkFromMessage(below.uuid, below); return { above: n, told, below: w.log.slice(n).map((x) => [x[0], x[1].backendSessionId, x[2]]), cards: [above, below] }; };
  const got = await forks(View);
  ok(got.above === 0 && got.told === 1 && J(got.below) === J([['forkFromMessage', NOW, 'r2']]), 'a fork from a card above it: not made, and said why; from one below: of the new conversation', { above: got.above, told: got.told, below: got.below });
  ok(button(ChatRenderers, got.cards[0]) === 0 && button(ChatRenderers, got.cards[1]) === 1, 'no such button on a card above it, one on a card below');
  const prompt = { id: 'p', role: 'user', uuid: 'p', typed: true, startsTurn: true, content: [{ type: 'text', text: 'a word' }] }, row = require('../src/backend-caps.js').capsOf('claude').checkpoints, point = (m) => require('../src/rewind-door.js').rewindPointOf(row, m);
  ok(!!point(prompt) && !point({ ...prompt, beforeClear: true }), 'and no rewind goes back to a word said before the clear', [point(prompt), point({ ...prompt, beforeClear: true })]);
  const red = await forks(await viewWithout('forks', [['    if (msg?.beforeClear === true) { showToast(beforeClearWords()', '    if (false) { showToast(beforeClearWords()']]));
  ok(red.above === 1, 'RED (not asked): a fork of the new conversation from a message it never held', red.above);
}

console.log('— ⑥ at the top: the line is the word there');
{
  const top = async (Of, w) => { w.v._chatMinimap.full = null; w.seen.said.length = 0; w.v._noEarlierSaid = false; w.v._noEarlier(true); return w.seen.said.slice(); };
  const drawnLine = (w) => { w.v._elements.get(lineOf().id)?.classList.add(CLEARED.CLEARED_LINE_CLASS); return w; };   // (the stand-in window makes plain cards: the class is the drawing's, read in ①)
  const first = await top(View, drawnLine(windowed(View, { msgs: [lineOf(), ...talk(4)] }))), over = await top(View, drawnLine(await windowed(View).comes(lineOf()))), plain = await top(View, windowed(View));
  ok(first.length === 0 && J(over) === J([CLEARED.beforeClearWords()]) && J(plain) === J(['No earlier messages']), 'the line stands first: nothing is said under it; cards from before the clear: whose they are; any other conversation: that there is nothing earlier', { first, over, plain });
  const Deaf = await viewWithout('top', [['    if (lineStands || this._clearedAtTop()) return;', '    if (lineStands) return;']]), red = [await top(Deaf, drawnLine(windowed(Deaf, { msgs: [lineOf(), ...talk(4)] }))), await top(Deaf, drawnLine(await windowed(Deaf).comes(lineOf())))];
  ok(J(red) === J([['No earlier messages'], ['No earlier messages']]), 'RED (not asked): «No earlier messages», over a line that opens some', red);
}

console.log('— ⑥ …and a typed /clear where the program has none (主开发 r18488): it is said, and nothing is sent');
{
  const INPUT = 'src/lib/chat-input.js', { ChatInput } = await load(INPUT), CAPS = require('../src/backend-caps.js'), asked = globalThis.__clearedAsks = [];
  const ASKS = [["import { escHtml, showConfirmDialog, stripCwdHostLabel } from './utils.js';", "import { escHtml, stripCwdHostLabel } from './utils.js'; const showConfirmDialog = (o) => new Promise((yes) => { globalThis.__clearedAsks.push({ ...o, yes }); });"]];
  const Own = await copyOf(LINE, 'asks', ASKS);
  /** a chat of `backend` on another machine, its real composer and its real page half; `word` stands in the box and is sent */
  const typed = async (backend, word, { Line = Own, Input = ChatInput, commands = [], picture = false, press = null, meanwhile = null, twice = false } = {}) => {
    const sent = [], forms = [], ids = { backend, cwd: 'mac: /w/p', host: 'h1' }, row = { webuiId: SID, backend, host: 'h1' }; asked.length = 0; class Page { } Line.installChatCleared(Page);
    const sidebar = { _allSessions: [{ webuiId: 'web-9', backend }, row], _getSessionTaskGroups: (s) => (s === row ? [{ id: 'g1' }, { id: 'g2' }] : [{ id: 'g9' }]) }, page = Object.assign(new Page(), { sessionId: SID, _getSessionIds: () => ids, app: { sidebar, showNewSessionDialog: (o) => forms.push(o) } });
    const box = page._chatInput = Object.assign(Object.create(Input.prototype), { _sessionId: SID, _textarea: { value: word, style: {} }, _attachments: picture ? [{ mediaType: 'image/png', base64: 'AA' }] : [], _renderAttachments() { }, _slashCommands: commands, _queueCaps: {}, _disconnected: false,
      _editingQueueId: null, _heldDraft: null, _judgeHeldDraft() { }, _expanded: false, _isStreaming: false, _onSend() { }, showTyping() { }, _onClear: () => page._noClearHere(), _ws: { send: (f) => sent.push(f.type) } });
    const said = [box._send()]; if (twice) said.push(box._send()); const asks = asked.map((a) => a.title); if (meanwhile !== null) box._textarea.value = meanwhile; if (press !== null) { asked[0].yes(press); await soon(); }
    return { sent, asks, left: box._textarea.value, forms, said: said.map((x) => typeof x === 'string' ? 'sent' : x) };
  };
  const form = (backend) => ({ cwd: '/w/p', backend, hostId: 'h1', taskIds: ['g1', 'g2'] });
  const cx = await typed('codex', '/clear', { twice: true }), ag = await typed('antigravity', ' /CLEAR ');
  ok(J([cx.sent, ag.sent, cx.forms]) === '[[],[],[]]' && J(cx.said) === '[false,false]' && J(cx.asks) === J(['Codex has no /clear in a chat']) && J(ag.asks) === J(['Antigravity CLI has no /clear in a chat']) && cx.left === '/clear' && ag.left === ' /CLEAR ', 'Codex and Antigravity: nothing is sent, the word stays in the box, and one question says why, however often it is sent', { cx, ag });
  const yes = await typed('codex', '/clear', { press: true }), no = await typed('codex', '/clear', { press: false }), wrote = await typed('codex', '/clear', { press: true, meanwhile: 'and the pier' });
  ok(J(yes.forms) === J([form('codex')]) && yes.left === '' && J([no.forms, no.left]) === '[[],"/clear"]' && J([wrote.forms.length, wrote.left]) === '[1,"and the pier"]' && J([yes.sent, no.sent, wrote.sent]) === '[[],[],[]]', 'its press opens the New Session form with this chat\'s program, machine, folder and Task Groups, and the box is empty; Cancel leaves all as it is, and what was typed meanwhile stays', { yes, no, wrote });
  const cl = await typed('claude', '/clear'), oc = await typed('opencode', '/clear'), more = await typed('codex', '/clear the pier'), pic = await typed('codex', '/clear', { picture: true }), has = await typed('codex', '/clear', { commands: ['/compact', '/clear'] });
  ok([cl, oc, more, pic, has].every((x) => J([x.sent, x.asks, x.said]) === '[["chat-input"],[],["sent"]]'), 'it goes out as ever where it is a command (Claude), where nothing here proves what the program does with it (OpenCode), with more words or a picture beside it, and where the program names it among its commands', { cl, oc, more, pic, has });
  const wrapper = /const SLASH_COMMANDS = \[([^\]]*)\];/.exec(read('data/bin/codex-chat-wrapper.js')), agy = require('../src/harnesses/antigravity-slash.js');
  ok(!!wrapper && wrapper[1].includes("'compact'") && !wrapper[1].includes("'clear'") && agy.agySlashCommand('/model') === '/model' && agy.agySlashCommand('/clear') === null && J(Object.keys(CAPS.BACKEND_CAPS).filter((k) => CAPS.capsOf(k).chatClear === 'text')) === J(['codex', 'antigravity']) && read(VIEW).includes('onClear: () => this._noClearHere()'), 'the rows say what those two wrappers do: neither has it in its own list, so it goes on as a message; and the chat hands its composer the question', { codex: wrapper && wrapper[1] });
  const Mute = (await copyOf(INPUT, 'sends-it', [["    if (/^\\/clear$/i.test(text) && !hasAttachments && this._onClear && this._onClear() === true) return false;\n", '']])).ChatInput, r1 = await typed('codex', '/clear', { Input: Mute });
  ok(J([r1.sent, r1.asks, r1.left]) === '[["chat-input"],[],""]', 'RED (the composer asks nobody): the word goes out as a message', r1);
  const Every = await copyOf(LINE, 'asks-every', [...ASKS, ["capsOf(backend).chatClear !== 'text' || ", '']]), r2 = await typed('claude', '/clear', { Line: Every });
  ok(J(r2.sent) === '[]' && r2.asks.length === 1, 'RED (the program\'s row is not asked): Claude\'s own /clear never leaves the box', r2);
}

console.log('— ⑦ while what the one before was left out of is not saved for the new one: the window is nobody, says why, and is not restarted');
{
  const STAND = 'src/lib/window-standing-view.js', LIFE = 'src/lib/session-lifecycle.js', UTILS = "import { fetchJson, showConfirmDialog, showToast, stripCwdHostLabel } from './utils.js';", hub = globalThis.__clearedHub = { asked: 0, says: null };
  const standOf = (tag, ...edits) => copyOf(STAND, tag, [[UTILS, "const { showConfirmDialog, stripCwdHostLabel } = {}, fetchJson = async () => { globalThis.__clearedHub.asked++; return globalThis.__clearedHub.says; }, showToast = (text) => { globalThis.__clearedToasts.push(text); };"], ...edits]);
  const ST = await standOf('stand'), waits = (more = {}) => ({ is: 'other', named: NOW, why: 'left-out', was: null, late: true, ...more }), wordsOf = (more) => ST.standingWords(waits(more), { chat: true });
  const said = ['locked', 'unread', 'full', 'list'].map((out) => wordsOf({ out, ...(out === 'full' ? { full: { kind: 'Browser', name: 'Shopping' } } : {}) })), SAYS = [/only while the vault is unlocked.*Unlock the vault/, /cannot read right now what the one before it is left out of.*at your next message/, /out of “Browser · Shopping”, and the list of who is left out there is full/, /could not save that for the new one yet.*at your next message/];
  ok(said.every((w, i) => SAYS[i].test(w.text) && /^This chat went on with a new conversation\./.test(w.text) && !/terminal/i.test(w.text) && w.presses.length === 0) && ST.standingWords({ is: 'asking', named: NOW, late: false }, { chat: true }) === null && /^Saving what you left/.test(ST.standingWords({ is: 'asking', named: NOW, late: true }, { chat: true }).text), 'why, in four sentences of a chat\'s own, with no press beside them, for it is tried again by itself; for the first moment nothing', said.map((w) => w.text));
  // a page with that chat in it: its row says so, its bar stands above the status line, and a restart is asked of the hub first
  const lifeOf = (tag, ...edits) => copyOf(LIFE, tag, [["import { TerminalSession } from './terminal.js';", 'const TerminalSession = class { };'], ["import { InteractiveWindow } from './interactive-window.js';", 'const InteractiveWindow = class { };'], ['import { registerWindowType, replayOpenSpec', 'const registerWindowType = () => { };\nimport { replayOpenSpec'], ['showContextMenu, showToast, stripCwdHostLabel }', 'showContextMenu, stripCwdHostLabel }'], ['export function installSessionLifecycle(App, ctx = {}) {', 'export function installSessionLifecycle(App, ctx = {}) {\n  const showToast = (text) => { globalThis.__clearedToasts.push(text); };'], ...edits]), LV = await lifeOf('life');
  const page = async ({ says = null, view = ST, life = LV, act = null, standing = waits({ out: 'locked' }), went = false } = {}) => {   // `went`: the hub ends nothing, for the chat has gone on just then
    const App = class { }; view.installWindowStanding(App); const Life = class { }; (await life).installSessionLifecycle(Life);
    const row = { backend: 'claude', status: 'live', webuiId: SID, webuiMode: 'chat', webuiName: 'Harbour', name: 'Harbour', sessionId: SID, backendSessionId: null, cwd: '/w/p', standing }, did = [], box = new El('div', 100, 'chat-container'), foot = box.appendChild(new El('div', 20, 'chat-status'));
    const chat = { sessionId: SID, winInfo: { content: new El('div') }, _statusBar: { element: foot } }; let on = null;
    const p = Object.assign(new App(), { sessions: new Map([['w1', chat]]), sidebar: { _allSessions: [row], _standRows: view.standRowsOf([row]), getCustomName: () => null }, wm: { windows: new Map() }, ws: { onGlobal: (f) => { on = f; }, offGlobal() { } }, _openStartNow: () => 0,
      restartConversationInPlace: Life.prototype.restartConversationInPlace, killSession: (id) => { if (went) { did.push(['asks', id]); queueMicrotask(() => { for (let i = 0; i < 2; i++) on({ type: 'killed', sessionId: id, ok: false, reason: 'went-on' }); }); return; } did.push(['ends', id]); if (on) on({ type: 'exited', sessionId: id }); }, resumeSession: (id) => { did.push(['starts', id]); }, createSession: (x) => { did.push(['begins', x.mode]); }, endConversation: () => { did.push(['ends', SID]); } });
    Object.assign(hub, { asked: 0, says }); toasts.length = 0; const real = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => real(f, Math.min(ms, 5), ...a);
    try { if (act) act(p, row, chat); for (let i = 0; i < 6; i++) await new Promise((r) => real(r, 8)); } finally { globalThis.setTimeout = real; }
    return { p, row, chat, box, did, asked: hub.asked, told: toasts.slice() };
  };
  const drawn = await page({ act: (p) => p.paintStandings() }), bar = drawn.box.children[0], line = drawn.p._standLineOf(drawn.row);
  ok(drawn.box.children.length === 2 && /term-standing-bar/.test(bar.className) && bar.children[0].textContent === said[0].text && line.text === said[0].text && !line.press, 'the bar stands in the chat above its status line, and the row of the list says the same', { bar: bar.className, line });
  drawn.row.standing = undefined; drawn.p.paintStandings(); ok(drawn.box.children.length === 1, 'the window is the new one\'s: the bar goes', drawn.box.children.length);
  const restart = (p) => p.restartConversationInPlace({ webuiId: SID }), still = { is: 'nobody', id: null, standing: waits({ out: 'locked' }) }, own = { is: 'own', id: NOW, standing: null };
  const no = await page({ says: still, act: restart }), yes = await page({ says: own, act: restart }), mute = await page({ act: restart });
  ok(J([no.did, no.asked, no.told.length]) === J([[], 1, 1]) && /^This chat was not restarted yet\. This chat went on/.test(no.told[0]), 'its Restart: the hub looks once more; not saved still: why is said, and nothing ends', { did: no.did, told: no.told });
  ok(J(yes.did) === J([['ends', SID], ['starts', NOW]]) && J(mute.did) === '[]' && /did not answer, so nothing was ended/.test(mute.told[0]), 'saved by now: it ends, and the NEW conversation is started; no answer: nothing ends', { yes: yes.did, mute: mute.told });
  // a mode, or an account, picked in the window, as the page asks it of the row
  const mode = (Of) => (p, row, chat) => { const v = Object.assign(Object.create(Of.prototype), { app: p, sessionId: SID, winInfo: { id: 'w1', _openSpec: { backend: 'claude', backendSessionId: WAS, cwd: '/w/p' } }, _persistSessionConfig() { }, _ownsWindow: () => true }); v._getSessionIds = () => ({ backend: 'claude', backendSessionId: null, cwd: '/w/p' }); v._restartWithPermission('plan'); };
  const picked = await page({ says: still, act: mode(View) }), later = await page({ says: own, act: mode(View) });
  ok(J([picked.did, later.did]) === '[[],[]]' && /^This chat was not restarted yet/.test(picked.told[0]) && /has just begun a new conversation\. Press again/.test(later.told[0]), 'another mode picked in it: the same, and once it is saved the person presses again', { picked: picked.told, later: later.told });
  const NOASK = ['if (!row || !this.app._goesOnByItself?.(row)) { restart(); return; }', 'restart(); return;'], oldWay = await page({ says: still, act: mode(await viewWithout('mode', [['if (row?.standing) { this.app._restartId(row,', 'if (false) { this.app._restartId(row,'], NOASK])) });
  ok(J(oldWay.did) === J([['ends', SID], ['starts', WAS]]), 'RED (not asked): the page goes by the id it opened the window with, and the conversation that was cleared is back', oldWay.did);
  // the account of a window, switched: the menu and its question stood open since, and the chat was cleared on another page meanwhile. The product's own lines, from the yes to the end of the program
  const from = '      if (live?.webuiId && (await this._stillRuns?.(live, backendSessionId)) === false) return;', to = 'this.killSession(live.webuiId, backendSessionId);', LSRC = read(LIFE), a0 = LSRC.indexOf(from), lines = LSRC.slice(a0, LSRC.indexOf(to, a0)) + `${to}\n}`, names = ['live', 'backendSessionId', 'backend', 'spec', 'win', 'acctVal', 'hostOfSwitch', 't'];
  const switched = (now, { src = lines, says = own, view = ST } = {}) => page({ says, view, standing: null, act: (p, row) => { const live = { ...row, backendSessionId: WAS }; Object.assign(row, { backendSessionId: WAS }, now); p._persistAccountOnCreate = () => () => { }; new (async () => { }).constructor(...names, src).call(p, live, WAS, 'claude', { cwd: '/w/p' }, null, 'acc-2', null, (x) => x).catch((e) => { did0.push(String(e)); }); } }), did0 = [];
  const asBefore = { is: 'own', id: WAS, standing: null }, since = await switched({ backendSessionId: NOW }), same = await switched({}, { says: asBefore }), held = await switched({ backendSessionId: null, standing: waits({ out: 'locked' }) }, { says: still }), blind = await switched({ backendSessionId: NOW }, { src: lines.replace(from, '') });
  ok(a0 > 0 && !did0.length && J([since.did, same.did, held.did]) === J([[], [['ends', SID]], []]) && /has just begun a new conversation\. Press again/.test(since.told[0]) && !same.told.length && /^This chat was not restarted yet/.test(held.told[0]), 'its account switched, with the menu open since before the clear: nothing ends, and the person presses again; not cleared: as ever', { since: [since.did, since.told], same: same.did, held: held.told, did0 });
  ok(J(blind.did) === J([['ends', SID]]), 'RED (not asked): the new conversation is ended, and the one from before the clear is started in its place', blind.did);
  // A PAGE THAT HAS NOT HEARD OF THE CLEAR (it slept, or the word is on its way): its row names the one that was cleared, and nothing on it says that the window waits. The hub is asked at each of the three presses
  const RESTARTS = ['Restarting the session…'], slept = (press) => (p, row, chat) => { row.sessionId = row.backendSessionId = WAS; press(p, row, chat); }, three = async (view, Of = View, says = own) => [await page({ says, view, standing: null, act: slept(restart) }), await page({ says, view, standing: null, act: slept(mode(Of)) }), await switched({}, { says, view })];
  const asked = await three(ST), quiet = await three(ST, View, asBefore), AGAIN = /has just begun a new conversation\. Press again/;
  ok(J(asked.map((x) => [x.did, x.asked, x.told.length])) === J([[[], 1, 1], [[], 1, 1], [[], 1, 1]]) && asked.every((x) => AGAIN.test(x.told[0])), 'a Restart, another mode and another account: each ends nothing, for it was pressed on the conversation from before the clear, and the person presses again', asked.map((x) => [x.did, x.told]));
  const takes = await page({ says: own, standing: null, act: slept(restart), life: lifeOf('takes-the-next', ['this._restartId(live, on, { exact: chat })', 'this._restartId(live, cid)']) }); ok(J(takes.did) === J([['ends', SID], ['starts', NOW]]) && J(takes.told) === J(RESTARTS), 'RED (that Restart is taken for the new conversation, as a terminal\'s is): a conversation the person has not seen is ended, and started again', takes.did);
  // the page has heard, and the card or the dialog that was pressed was drawn before
  const drawnBefore = (life) => page({ says: own, standing: null, life, act: (p, row) => { Object.assign(row, { sessionId: NOW, backendSessionId: NOW }); p.restartConversationInPlace({ webuiId: SID, sessionId: WAS, backendSessionId: WAS }); } }), older = await drawnBefore(LV), olderRed = await drawnBefore(lifeOf('by-the-list', ["const on = !chat || chatWaits ? cid : [sessLike.sessionId, sessLike.backendSessionId].find((x) => x && x !== live.webuiId) || cid;", 'const on = cid;']));
  ok(J(older.did) === '[]' && AGAIN.test(older.told[0]) && J(olderRed.did) === J([['ends', SID], ['starts', NOW]]), 'pressed on a card that was drawn before the clear, on a page whose list has heard since: the same (RED, it goes by the list: the new one is ended)', { older: [older.did, older.told], red: olderRed.did });
  // the clear comes between that look and the end: the hub ends nothing and says so, and the press starts nothing either, now or when its wait for an end is over
  const POOL = 'src/lib/manage-agents.js', DROPS = (x, more = '') => ` else if (msg.type === 'killed' && msg.reason === 'went-on' && msg.sessionId === ${x}) { done = true; this.ws.offGlobal(onExit);${more} }`, whole = LSRC.slice(a0, LSRC.indexOf('      } else finish();', a0)) + '      }', PSRC = read(POOL), p0 = PSRC.indexOf('  _poolColdRestart(sess, poolId) {'), poolText = PSRC.slice(p0, PSRC.indexOf('\n  },', p0) + 4);
  const byPool = (text, seen) => (p, row) => { Object.assign(row, { sessionId: WAS, backendSessionId: WAS }); new Function('window', `return { ${text} };`)({})._poolColdRestart.call(p, { serverId: SID, backend: 'claude', backendSessionId: WAS, cwd: '/w/p' }, 'pool-1').then((x) => { seen.push(x); }); };
  const between = async ({ life = LV, src = whole, text = poolText } = {}) => { const seen = [], o = { says: asBefore, standing: null, went: true }, a = await page({ ...o, life, act: slept(restart) }), b = await page({ ...o, act: (p, row) => { Object.assign(row, { backendSessionId: WAS }); p._persistAccountOnCreate = () => () => { }; new (async () => { }).constructor(...names, src).call(p, { ...row }, WAS, 'claude', { cwd: '/w/p' }, null, 'acc-2', null, (x) => x).catch((e) => { did0.push(String(e)); }); } }), c = await page({ ...o, act: byPool(text, seen) }); return [a.did, b.did, c.did, seen]; };
  const dropped = await between(), endless = await between({ life: lifeOf('waits-on', [DROPS('webuiId'), '']), src: anchored(whole, DROPS('live.webuiId').slice(1), '', 'the switch waits on'), text: anchored(poolText, DROPS('sess.serverId', ' settle(false);'), '', 'the pool waits on') }), ASKS = [['asks', SID]], ON = [['asks', SID], ['starts', WAS]];
  ok(!did0.length && J(dropped) === J([ASKS, ASKS, ASKS, [false]]), 'cleared between that look and the end: the hub ends nothing, and neither a Restart nor a switch nor the pool\'s own restart starts anything behind it', { dropped, did0 });
  ok(J(endless) === J([ON, ON, ON, [true]]), 'RED three times (the wait for an end stands on): 15 seconds later each starts the conversation that was cleared', endless);
  // the hub has no such window any more (started again on another page, and this list is old): the press goes on, as before a chat was asked for
  const NONE = { error: 'no such active session', code: 'no_window' }, away = await three(ST, View, NONE), mum = await three(await standOf('gone-is-unread', ["r && r.code === 'no_window' ? 'gone' : 'unread'", "'unread'"]), View, NONE);
  ok(J(away.map((x) => x.did)) === J([[['ends', SID], ['starts', WAS]], [['ends', SID], ['starts', WAS]], [['ends', SID]]]) && mum.every((x) => x.did.length === 0 && /did not answer/.test(x.told[0])), 'a window the hub does not have any more: each goes on as it was pressed (RED, taken for no answer: «did not answer», which is not so)', { away: away.map((x) => x.did), mum: mum.map((x) => x.told) });
  ok(J(quiet.map((x) => x.did)) === J([[['ends', SID], ['starts', WAS]], [['ends', SID], ['starts', WAS]], [['ends', SID]]]) && quiet.every((x, i) => x.asked === 1 && J(x.told) === J(i ? [] : RESTARTS)), 'not cleared: the hub says so, and each of the three goes on as it was pressed', quiet.map((x) => [x.did, x.told]));
  const asleep = await three(await standOf('sleeps', ['capsOf(row.backend).chatGoesOn === true :', 'capsOf(row.backend).chatGoesOn === true && !!row.standing :'])), OLD = [['ends', SID], ['starts', WAS]];
  ok(J(asleep.map((x) => [x.did, x.asked])) === J([[OLD, 0], [OLD, 0], [[['ends', SID]], 0]]), 'RED (a chat is asked for only where its row says that it waits): each of the three ends the new conversation and brings the cleared one back', asleep.map((x) => x.did));
  // the two frames of one press (the page's own killSession): each says which conversation it is for, since the second is sent again alone where a socket died with both
  class Kills { } LV.installSessionLifecycle(Kills); const frames = (...a) => { const out = []; Kills.prototype.killSession.apply(Object.assign(new Kills(), { ws: { send: (m) => { out.push(m); }, request: (m) => { out.push(m); return () => { }; } } }), a); return out.map((m) => [m.type, m.backendSessionId || null, m.saw || null]); };
  ok(J([frames(SID, WAS), frames(SID)]) === J([[['kill', WAS, null], ['kill', null, WAS]], [['kill', null, null]]]), 'a Restart names in both frames of its press the conversation it is for; a plain Terminate names none', { restart: frames(SID, WAS), plain: frames(SID) });
  const unheard = await three(ST, View, null); ok(unheard.every((x) => x.did.length === 0 && /did not answer, so nothing was ended/.test(x.told[0])), 'the hub does not answer: nothing ends', unheard.map((x) => [x.did, x.told]));
  // WHAT THE LIST SAYS ON THE ROW OF THE ONE BEFORE: a chat's own words, never a terminal's
  const gone = (mode) => ST.rowWords({ backend: 'claude', status: 'stopped', backendSessionId: WAS }, [{ backend: 'claude', status: 'live', webuiId: SID, webuiMode: mode, wentOn: { was: WAS, hand: ['Lighthouse'] }, letGo: [WAS] }], {}).text;
  ok(gone('chat').startsWith('Its chat went on with a new conversation.') && /not in “Lighthouse”/.test(gone('chat')) && gone('terminal').startsWith('Its terminal went on with another conversation.'), 'the old row: its chat went on, with the groups the next one is not in; under a terminal its own words', [gone('chat'), gone('terminal')]);
  const WORDS = ['Its chat went on with a new conversation.', 'This chat went on with a new conversation, and nothing is granted to it yet. The chat itself says why.', 'This chat went on with a new conversation, so the Task Group was not changed. The chat itself says why.'], tongues = ['zh', 'ja'].map((l) => read(`src/lib/i18n-${l}.js`)), shown = ['src/lib/window-standing-view.js', 'src/lib/may-use-section.js', 'src/lib/sidebar-tasks.js'].map(read);
  ok(WORDS.every((w, i) => shown[i].includes(`t${i === 2 ? 'r' : ''}('${w}')`) && tongues.every((x) => x.split(`\n  ${JSON.stringify(w)}: `).length === 2)), 'the three sentences that called such a chat a terminal say chat, in three languages');
  const asTerminal = await page({ says: still, act: restart, life: lifeOf('any-kind', ["const chatWaits = !!live.standing && live.webuiMode === 'chat';", 'const chatWaits = false;']) });
  ok(asTerminal.did.some(([x]) => x === 'ends'), 'RED (a chat is a terminal here): its program ends for a new conversation nobody asked for', asTerminal.did);
}
console.log('— ⑧ what still waits for the conversation before');
{
  const STAND = 'src/lib/window-standing-view.js', ST = await load(STAND), wait = (n, id = WAS, name = 'Harbour plan') => ({ id, n, ...(name ? { name } : {}) }), five = [1, 2, 3, 4, 5].map((i) => wait(i, `${WAS.slice(0, -1)}${i}`, `Plan ${i}`)), same = (a, b) => J(a) === J(b);
  const words = (waits, chat = true) => { const l = ST.waitsLine(waits, { chat }); return l && [l.text, ...l.go.map((x) => x.label), ...(l.more ? [l.more] : [])]; };
  ok(same(words([wait(1)]), ['1 notice is waiting for the conversation before the clear:', 'Harbour plan']) && same(words([wait(3)]), ['3 notices are waiting for the conversation before the clear:', 'Harbour plan']) && same(words([wait(2, WAS, null)], false), ['2 notices are waiting for the conversation that ran here before:', WAS.slice(0, 8)]) && [undefined, [], [wait(0)]].every((x) => words(x) === null),
    'one conversation: how many wait, and its name to press; of a terminal in words that hold for a resume too; where nothing waits there is no line', [words([wait(1)]), words([wait(3)]), words([wait(2, WAS, null)], false)]);
  ok(same(words(five.slice(0, 2)), ['Notices are waiting for conversations from before the clear:', 'Plan 1 · 1', 'Plan 2 · 2']) && same(words(five), ['Notices are waiting for conversations from before the clear:', 'Plan 1 · 1', 'Plan 2 · 2', 'Plan 3 · 3', 'and 2 more']) && words(five, false)[0] === 'Notices are waiting for conversations that ran here before:', 'several: each with its own number, in the order the hub gives (the newest first), three at most and then how many more', words(five));
  /** a page with that window: `says` draws and reads the line; w1 was opened on the conversation that is cleared by now */
  const pageWith = (view, { mode = 'chat', waitsBefore = [wait(3)], rows = [], standing } = {}) => {
    const App = class { }; view.installWindowStanding(App); const row = { backend: 'claude', status: 'live', webuiId: SID, webuiMode: mode, webuiName: 'Harbour', name: 'Harbour', sessionId: NOW, backendSessionId: NOW, cwd: '/w/p', host: 'h-2', waitsBefore, standing }, box = new El('div', 100), chat = mode === 'chat';
    const foot = box.appendChild(new El('div', 20, chat ? 'chat-status' : 'terminal')), term = { sessionId: SID, winInfo: { content: box }, ...(chat ? { _statusBar: { element: foot } } : { terminal: {} }) }, windows = new Map([['w1', { _openSpec: { backend: 'claude', backendSessionId: WAS } }]]);
    const p = Object.assign(new App(), { sessions: new Map([['w1', term]]), sidebar: { _allSessions: [row, ...rows], _standRows: view.standRowsOf([row]), getCustomName: () => null }, wm: { windows } }), bar = () => box.children.find((x) => /term-waits-line/.test(x.className)) || null;
    return { p, row, box, windows, bar, anew: () => { p.sessions.set('w1', { sessionId: SID, winInfo: term.winInfo, ...(chat ? { _statusBar: term._statusBar } : { terminal: {} }) }); }, says: () => { p.paintStandings(); const b = bar(); return b && b.children.filter((x) => !/hint-x/.test(x.className)).map((x) => x.textContent); }, order: () => { p.paintStandings(); return box.children.map((x) => (/term-waits-line/.test(x.className) ? 'waits' : /term-standing-bar/.test(x.className) ? 'why' : 'window')); } };
  };
  const c = pageWith(ST), THREE = words([wait(3)]), first = c.says(), el = c.bar(), why = { is: 'other', named: NOW, why: 'left-out', was: null, late: true, out: 'locked' }, both = (mode) => { const x = pageWith(ST, { mode, waitsBefore: [], standing: why }), a = x.order(); x.row.waitsBefore = [wait(1)]; const b = x.order(); x.row.standing = undefined; x.order(); x.row.standing = why; return [a, b, x.order()]; };
  ok(same(first, THREE) && same(c.says(), THREE) && c.bar() === el && same(c.order(), ['waits', 'window']) && same(pageWith(ST, { mode: 'terminal' }).order(), ['waits', 'window']), 'the line stands above the status line of a chat, and at the top of a terminal; a second drawing of the same leaves it alone', { first, order: c.order() });
  ok(same(both('chat'), [['why', 'window'], ['why', 'waits', 'window'], ['why', 'waits', 'window']]) && same(both('terminal'), both('chat')), 'and under the bar of a window that is nobody for a moment, whichever of the two came first', both('chat'));
  // the press: the conversation, on the machine of this window, by the door that the line «Cleared» asks too (②)
  const asked = [], press = (x) => { DOOR.registerInternalLinks({ press: (kind, ref, at) => { asked.push([kind, ref, at.opens]); } }); x.says(); x.bar().children[1].onclick({ clientX: 3, clientY: 4, stopPropagation() { } }); DOOR.registerInternalLinks(null); return asked.pop(); };
  ok(same(press(c), ['conversation', KEY, { name: 'Harbour plan', cwd: '/w/p', host: 'h-2' }]), 'a press on the name opens that conversation, on the machine of this window', asked);
  const renamed = pageWith(ST, { rows: [{ ...ended, host: 'h-2', webuiName: null, name: 'The old plan' }] }); ok(same(renamed.says(), [THREE[0], 'The old plan']), 'its name is the one the list has for it now; else the one it had at the clear', renamed.says());
  // it stands open: its own bar says what waits for it
  const life = (view) => { const x = pageWith(view), out = [x.says() !== null]; x.windows.set('w2', { _openSpec: { backend: 'claude', backendSessionId: WAS } }); out.push(x.says() !== null); x.windows.delete('w2'); out.push(x.says() !== null); x.row.waitsBefore = [wait(4)]; out.push((x.says() || [null])[0]); x.row.waitsBefore = undefined; out.push(x.says() !== null); x.row.waitsBefore = [wait(1)]; out.push((x.says() || [null])[0]); return out; };
  const l = life(ST), WANT = [true, false, false, words([wait(4)])[0], false, words([wait(1)])[0]], blind = life(await copyOf(STAND, 'not-looked-at', [['list = news.filter((w) => !open.has(w.id));', 'list = news;']])), itself = life(await copyOf(STAND, 'by-its-own-window', [['&& this.sessions?.get(winId)?.sessionId !== s.webuiId) open.add', ') open.add']]));
  ok(same(l, WANT), 'opened, the line is gone, and closed again it stays gone; one more comes, and it says how many wait now; nothing waits any more, and it goes; then the next one is said again', l);
  ok(blind[1] === true && blind[2] === true && itself[0] === false, 'RED twice: nobody looks whether it stands open, and the line stays beside it; or this window counts itself, by the conversation it was once opened on, and nothing is ever said', { blind, itself });
  // WHAT WAS SEEN IS THE HUB's TO REMEMBER (row B-5e94, src/server/hints-seen.js: it leaves such a row out of the window's `waitsBefore`): told once, by the opening or by the line's ✕, so a page loaded anew says nothing of it
  const posts = [], net = globalThis.fetch; globalThis.fetch = async (url, o) => { posts.push([url, JSON.parse(o.body)]); return { ok: true, json: async () => ({ ok: true }) }; };
  const closed = async (view, how) => { posts.length = 0; const x = pageWith(view); x.says(); if (how === 'x') x.bar().children.at(-1).onclick({ stopPropagation() { } }); else { x.windows.set('w2', { _openSpec: { backend: 'claude', backendSessionId: WAS } }); x.says(); x.says(); x.windows.delete('w2'); } const gone = x.says(), told = posts.slice(); await soon(); if (told.length) x.row.waitsBefore = undefined; x.anew(); return [gone, told, x.says()]; };
  const TOLD = [[`/api/sessions/${SID}/hints/put-away`, { what: 'before', seen: [{ id: WAS, n: 3 }] }]], byX = await closed(ST, 'x'), cl = await closed(ST), clr = await closed(await copyOf(STAND, 'kept-with-the-page', [["      putAway(s.webuiId, { what: 'before', seen }, pressed", "      if (!s) putAway(s.webuiId, { what: 'before', seen }, pressed"]])); globalThis.fetch = net;
  ok(same(byX, [null, TOLD, null]) && same(cl, [null, TOLD, null]) && same(clr, [null, [], THREE]), 'put away by its ✕, or seen because that conversation was opened: the hub is told once what was seen, and a page loaded anew says nothing of it (RED, kept with the page as before: the line is back)', { byX, cl, clr });
  const KEYS = ['1 notice is waiting for the conversation before the clear:', '{n} notices are waiting for the conversation before the clear:', '1 notice is waiting for the conversation that ran here before:', '{n} notices are waiting for the conversation that ran here before:', 'Notices are waiting for conversations from before the clear:', 'Notices are waiting for conversations that ran here before:'], tongues = ['zh', 'ja'].map((x) => read(`src/lib/i18n-${x}.js`));
  ok(KEYS.every((k) => read(STAND).includes(`t('${k}'`) && tongues.every((x) => x.split(`\n  ${J(k)}: `).length === 2)), 'its six sentences, in three languages');
  // the page takes the fact off the hub's list with the others of a live window (src/lib/sidebar.js), for a window that nothing else changed in
  ok(/\n {2}waitsBefore: \{ digest: null \},\n/.test(read('src/lib/sidebar.js')), '(by the text) and the list of live windows brings it to the page');
}

console.log('— ⑨ a message says where it was typed (row B-f5dc), and one that comes back brings the page into step');
{
  const INPUT = 'src/lib/chat-input.js', { ChatInput } = await load(INPUT), hub = read('src/ws-handler.js');
  const boxOf = (shows, Input = ChatInput) => { const sent = [], box = Object.assign(Object.create(Input.prototype), { _sessionId: SID, _textarea: { value: '', style: {} }, _attachments: [], _renderAttachments() { }, _slashCommands: ['/clear'], _queueCaps: {}, _disconnected: false, _editingQueueId: null, _heldDraft: null, _judgeHeldDraft() { }, _expanded: false, _isStreaming: false, _onSend() { }, showTyping() { }, _getConversation: () => shows.id, _ws: { send: (f) => sent.push(f) } });
    return { box, says: (text, picture = false) => { box._textarea.value = text; if (picture) box._attachments = [{ mediaType: 'image/png', base64: 'AA' }]; box._send(); const f = sent.at(-1); return 'typedIn' in f ? f.typedIn : null; } }; };
  const shows = { id: WAS }, b = boxOf(shows), said = [b.says('go on'), b.says('with a picture', true), b.says('/clear'), b.says('the first word of the new one'), b.says('and one more')]; shows.id = NOW; said.push(b.says('now it is there')); shows.id = null; said.push(b.says('no id yet'));
  ok(J(said) === J([WAS, WAS, WAS, null, null, NOW, null]), 'each message says which conversation the page shows, one with a picture too; whoever typed the clear here means the new one behind it, and nothing is said until the page shows that one', said);
  const every = (await copyOf(INPUT, 'every', [[' || id === this._clearTyped', '']])).ChatInput, e = boxOf({ id: WAS }, every); e.says('/clear'); const red = e.says('the first word'); ok(red === WAS, 'RED (their own clear not remembered): the first word behind it would come back', red);
  // the page that had not heard of the clear: its message comes back, and the next press reaches the new one
  const w = windowed(View), back = []; w.v._chatInput = { refusedSend: (id) => { back.push(id); return 'restored'; } }; w.v._waits = null; toasts.length = 0; const idBefore = w.v._getSessionIds().backendSessionId;
  const frame = { type: 'error', code: 'send-refused', scope: 'action', reason: 'cleared_since', sessionId: SID, msgId: 'm1', typedIn: WAS, now: NOW, error: 'x' }; w.v._clearedMeanwhile(frame); w.v._giveRefusedBack(frame); await soon();
  ok(idBefore === WAS && w.v._getSessionIds().backendSessionId === NOW && w.spec.backendSessionId === NOW && w.seenBy.anew === 1 && J(back) === '["m1"]' && J(toasts) === J(['This chat was cleared just before your message arrived, and goes on as a new conversation. Your message was not sent; it is back in the box.']), 'the words are back in the box with the reason, the window is the new conversation\'s and is drawn anew', { id: w.v._getSessionIds(), anew: w.seenBy.anew, toasts });
  w.v._clearedMeanwhile(frame); await soon(); ok(w.seenBy.anew === 1, '…once: a second one that comes back draws nothing again', w.seenBy.anew);
  ok(/if \(msg\.reason === 'cleared_since'\) this\._clearedMeanwhile\(msg\);/.test(read(VIEW)) && read(VIEW).includes('getConversation: () => (this._readOnly ? null') && hub.includes("cleared_since: 'send-refused'") && hub.includes("r.code === 'cleared_since' ? { typedIn: data.typedIn, now: r.now }"), '(by the text) the window hands its box the question and hears the answer, and the hub\'s door sends it');
}
report();
