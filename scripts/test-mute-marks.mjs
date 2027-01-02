#!/usr/bin/env node
// lane bl-design (主开发 r19459 / r19462, the owner's wish: «switch off the blinking of one desktop, silence a conversation or a Task Group»): THE
// MUTE, in-process.
//   ① THE ONE DECISION (src/desktop-switch.js waitSign) over every combination: not muted, what waits blinks; muted, a finished turn shows
//      nothing and whatever waits for an answer stands still. RED: the copies that would hide a question, or let a finished turn blink
//   ② WHO IS MUTED (src/lib/mute-marks.js on stand-in windows): a conversation by its own mark, by its Task Group's, by that of a group above
//      it, by its desktop's (a tab: the desktop its group's first window stands on); one that has no id of its own yet; an archived group mutes
//      nobody; the mark drawn says which. A terminal that asks, or that says nothing of itself, keeps its point. Where nothing is muted nothing is looked at
//   ③ WHAT COMES WITHOUT A POP-UP: an item of a muted conversation, one whose desktop this page has not opened yet among them; not one that has a
//      window on another desktop. RED: the page that looks at its own windows alone
//   ④ KEPT WHERE THE THING IS KEPT, for every screen: a Task Group's in the real store (its patch, a backup, a file read again), a desktop's by the
//      hub's own message (the case's text run on a stand-in list), a conversation's among its settings (test-session-schema drives that writer)
//   ⑤ NOBODY DRAWS A WAIT BY THE CLASS: the writers of `window-waiting` and its readers, by name. RED: a surface that reads it by itself
//   ⑥ A LIST THAT WAITED IS NO NEWS: each layout record brings the whole list of desktops, and one that waits under a gate is laid later: it took back a mute told since (found by
//      test-mute-chrome on a page five seconds old). Two real pages and the hub's own handler (scripts/lib/two-pages.mjs). RED: the page that lets the waiting list stand
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify;
const read = (f) => fs.readFileSync(path.join(repo, f), 'utf8'), SW = require('../src/desktop-switch.js'), { isLoud } = require('../src/foryou-actions.js');

console.log('① the one decision');
const WHYS = [[], ['turn'], ['ask'], ['other'], ['turn', 'ask']];
const table = (sign) => { const out = []; for (const muted of [false, true]) for (const waits of [false, true]) for (const asks of [false, true]) for (const why of WHYS) { const got = sign({ waits, why, asks, muted }), want = !muted ? (waits ? 'blinking' : 'none') : asks || (waits && J(why) !== '["turn"]') ? 'steady' : 'none'; if (got !== want) out.push({ muted, waits, asks, why, got, want }); } return out; };
ok(table(SW.waitSign).length === 0 && SW.waitSign() === 'none', '① every combination of «it waits», why, «it asks» and «muted»', table(SW.waitSign));
const src = read('src/desktop-switch.js'), load = (text) => { const m = { exports: {} }; new Function('module', 'exports', 'require', text)(m, m.exports, require); return m.exports; };
const hides = load(anchored(src, "return asks || (waits && !(r.length && r.every((x) => x === 'turn'))) ? 'steady' : 'none';", "return 'none';", 'a mute that hides a question')), loud = load(anchored(src, "  if (!muted) return waits ? 'blinking' : 'none';", "  if (waits) return 'blinking';", 'a mute that nothing asks'));
ok(table(hides.waitSign).some((x) => x.asks && x.want === 'steady') && table(loud.waitSign).some((x) => x.muted && x.got === 'blinking'), 'RED CONTROLS: a mute that hides a question; a mute that the decision does not ask');
ok(SW.loudest(['none', 'steady', 'blinking']) === 'blinking' && SW.loudest(['none', 'steady']) === 'steady' && SW.loudest([]) === 'none', '① of several drawn as one, the loudest');
const rowsOf = (wb) => SW.desktopRows({ desktops: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B', muted: true }], activeId: 'a', windowsByDesktop: { b: wb } })[1];
ok(rowsOf([{ id: '1', title: 'x', waiting: true, still: true }]).still === true && rowsOf([{ id: '1', title: 'x', waiting: true, still: true }, { id: '2', title: 'y', waiting: true, still: false }]).still === undefined && rowsOf([]).muted === true, '① a desktop\'s row in a list stands still only when each of its waits does, and says that it is muted');
const doors = (muted) => SW.desktopDoors({ desk: 'b', desktops: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B', ...(muted ? { muted: true } : {}) }] }).find((d) => d.id === 'mute').label;
ok(doors(false) === 'Mute this desktop' && doors(true) === 'Unmute this desktop', '① the desktop\'s door says what a press does');

console.log('② who is muted');
// a page's document as far as a mark needs one
class El { constructor(tag) { this.tag = tag; this.dataset = {}; this.attrs = {}; this.kids = []; this.cls = new Set(); this.classList = { contains: (c) => this.cls.has(c), add: (...c) => c.forEach((x) => this.cls.add(x)), remove: (...c) => c.forEach((x) => this.cls.delete(x)), toggle: (c, on) => { if (on === undefined ? !this.cls.has(c) : on) this.cls.add(c); else this.cls.delete(c); } }; }
  set className(v) { this.cls = new Set(String(v).split(' ')); } get className() { return [...this.cls].join(' '); } append(...k) { this.kids.push(...k); } setAttribute(k, v) { this.attrs[k] = v; } }
const MM = await import('../src/lib/mute-marks.js');   // before there is a document: what it brings with it (utils.js) wires a real page only where one stands
globalThis.document = { createElement: (t) => new El(t) };
const row = (id, over = {}) => ({ backend: 'claude', sessionId: id, claudeSessionId: id, sessionKey: 'claude:' + id, webuiId: 'w-' + id, status: 'live', ...over });
const world = (over = null) => {
  const rows = ['own', 'grp', 'under', 'free', 'arch', 'far'].map((x) => row(x)), member = { G: ['grp'], C: ['under'], A: ['arch'] };
  const app = { calls: [], placed: [], settings: {}, sidebar: { _allSessions: rows, _sessionConfigs: { 'claude:own': { muted: true, model: 'm' } }, _lastAttnSig: 'x',
    _tasks: [{ id: 'G', title: 'Night work', muted: true, sessions: [] }, { id: 'C', title: 'A team', ancestors: ['G'], sessions: [] }, { id: 'A', title: 'Old', muted: true, archived: true, sessions: [] }, { id: 'F', title: 'Free', sessions: [] }],
    renders: 0, asked: 0, getSessionConfig(s) { return this._sessionConfigs[s.sessionKey] || null; }, _getSessionStateKey: (s) => s.sessionKey, _membership(g, s) { this.asked++; return (member[g.id] || []).includes(s.sessionId) ? 'listed' : ''; }, setSessionConfig(s, c) { app.calls.push([s.sessionKey, c]); this._sessionConfigs[s.sessionKey] = Object.fromEntries(Object.entries(c).filter(([, v]) => v)); }, _render() { this.renders++; } },
    desktopManager: { desktops: [{ id: 'd1', name: 'One' }, { id: 'd2', name: 'Two', muted: true }], _savedStates: new Map([['d2', { windows: [{ winId: 'far', type: 'chat', openSpec: { action: 'attachSession', backend: 'claude', backendSessionId: 'far', serverId: 'w-far' } }, { winId: 'both', type: 'terminal', backendSessionId: 'free', openSpec: { action: 'attachSession', serverId: 'w-free' } }] }]]) }, updateTaskbar() { app.mutes.sync(); app.draws = (app.draws || 0) + 1; } };
  const win = (id, desk, over = {}) => { const el = new El('div'); return { id, element: el, _desktopId: desk, _openSpec: { backend: 'claude', backendSessionId: id, serverId: 'w-' + id }, ...over }; };
  app.wm = { windows: new Map([['own', 'd1'], ['grp', 'd1'], ['under', 'd1'], ['free', 'd1'], ['arch', 'd1']].map(([id, d]) => [id, win(id, d)])), placeMute: (w) => app.placed.push(w.id) };
  app.wm.windows.set('host', win('host', 'd2', { _tabChain: { tabs: ['host', 'tab'] } })); app.wm.windows.set('tab', win('tab', 'd1', { _tabChain: { tabs: ['host', 'tab'] } }));
  app.rowAsks = 0; app.mutes = (over || MM).createMutes(app, { rowOf: (w) => { app.rowAsks++; return rows.find((s) => s.sessionId === w.id) || null; } }); return app;
};
{
  const app = world(); app.mutes.sync(); const by = (id) => { const m = app.wm.windows.get(id)._muted; return m ? m.by + (m.name ? ':' + m.name : '') : null; };
  ok(by('own') === 'self' && by('grp') === 'group:Night work' && by('under') === 'group:Night work' && by('host') === 'desktop' && by('tab') === 'desktop' && by('free') === null && by('arch') === null, '② by its own mark, its group\'s, the group\'s above, its desktop\'s (a tab where its first window stands); an archived group mutes nobody', ['own', 'grp', 'under', 'host', 'tab', 'free', 'arch'].map(by));
  const w = app.wm.windows.get('own'), sees = () => { app.mutes.sync(); return w.element.dataset.wait; }, seen = [sees()];
  w.element.classList.add('window-waiting'); w._waitWhy = new Set(['turn']); seen.push(sees()); w._waitWhy.add('ask'); seen.push(sees()); w._waitWhy.clear(); w.element.classList.remove('window-waiting'); seen.push(sees()); w._inboxBadge = { count: 1 }; seen.push(sees()); w._inboxBadge = null; w._says = { is: 'waiting', kind: 'permission' }; seen.push(sees()); w._says = { is: 'waiting', kind: 'dialog' }; seen.push(sees());
  ok(J(seen) === J(['none', 'none', 'steady', 'none', 'steady', 'steady', 'none']), '② its sign: nothing · its turn is over · a question came · looked at · the question stands open in For you · its terminal asks for a permission · a menu that the person opened', seen);
  w._inboxBadge = { count: 1 }; app.mutes.sync(); const m1 = MM.windowMark(w), m2 = MM.windowMark(app.wm.windows.get('host')), m3 = MM.windowMark(app.wm.windows.get('free')), g = MM.windowMark(app.wm.windows.get('grp'));
  ok(!!m1 && /svg/.test(m1.innerHTML) && m1.kids.length === 1 && m1.title.startsWith('It waits for your answer · Muted · ') && m2 === null && m3 === null && !!g && g.kids.length === 0 && g.title.startsWith('Muted with the Task Group “Night work” · '), '② the mark before the title: the bell with its still point, and by whom; a window muted with its desktop has none of its own', { m1: m1 && m1.title, m2, g: g && g.title });
  app.wm.windows.get('host')._inboxBadge = { count: 2 }; app.mutes.sync(); const p = MM.windowMark(app.wm.windows.get('host')); ok(!!p && !p.innerHTML && p.kids.length === 1 && app.wm.windows.get('host').element.dataset.wait === 'steady', '② …but the still point where something of it waits for an answer');
  app.sidebar._lastAttnSig = 'x'; app.mutes.sync(); const same = app.sidebar._lastAttnSig; app.mutes.mute(app.sidebar._allSessions[0], false); const drawsNow = app.draws; app.mutes.mute(app.sidebar._allSessions[0], false);
  ok(same === 'x' && J(app.calls) === J([['claude:own', { muted: undefined, model: 'm' }]]) && by('own') === null && w.element.dataset.wait === undefined && app.sidebar._lastAttnSig === null && drawsNow === 1 && app.draws === 1, '② a press takes it back: its other settings stay, the window blinks as before, the board looks again; the same press once more, another screen having been first, changes nothing', { calls: app.calls, by: by('own') });
}
{ // THE BOARD IS DRAWN ANEW FOR A MUTE THAT CAME OR WENT. It draws itself for a waiting window, a row of the list or a status word (主开发 r19458), and a mute is none of these: the page's own refreshTaskAttention behind this page's own sync
  const TB = read('src/lib/sidebar-tasks.js'), i = TB.indexOf('  proto.refreshTaskAttention = function() {'), proto = {}; new Function('proto', TB.slice(i, TB.indexOf('\n  };', i) + 5))(proto);
  const draws = (mm, tab) => { const app = world(mm), s = app.sidebar, out = []; Object.assign(s, { _activeTab: tab, _attnOn: () => ({ rest: 'r', states: '', waits: [] }), anyTaskAttention: () => true, refreshTaskAttention: proto.refreshTaskAttention, _render() { this.renders++; this._attnDrawn = this._attnOn(); } });
    const step = () => { s.renders = 0; app.mutes.sync(); s.refreshTaskAttention(); out.push(s.renders); }; app.mutes.sync(); s._render(); s.refreshTaskAttention(); step(); s._sessionConfigs['claude:free'] = { muted: true }; step(); step(); delete s._sessionConfigs['claude:free']; step(); return out; };
  const cut = await import(pathToFileURL(mutantCopies('mute-board', repo).write('src/lib/mute-marks.js', anchored(read('src/lib/mute-marks.js'), ' if (app.sidebar._attnDrawn) app.sidebar._attnDrawn.rest = null;', '', 'the board is not told'), 'not-told', { esm: true })).href);
  const on = draws(null, 'tasks'), off = draws(null, 'folders'), red = draws(cut, 'tasks'); ok(J(on) === J([0, 1, 0, 1]) && J(off) === J([0, 0, 0, 0]), '② the board of the Task Groups is drawn once for a mute that another screen set or took back, never without one, and no other list is', { on, off });
  ok(J(red) === J([0, 0, 0, 0]), 'RED ②: a mute that does not tell it leaves its yellow and its pulse as they were drawn', red); }

{ // a conversation that has no id of its own yet: its settings stand under its live session's name
  const app = world(); app.sidebar._sessionConfigs['claude:sess-9'] = { muted: true }; const w = { id: 'new', element: new El('div'), _desktopId: 'd1', _openSpec: { backend: 'claude', serverId: 'sess-9' } }; app.wm.windows.set('new', w); app.mutes.sync();
  ok(!!w._muted && w._muted.by === 'self' && app.mutes.arrives('claude:sess-9'), '② one that is muted before it has an id of its own is muted at once', w._muted);
  // a terminal: its program's own word, and none at all
  const at = (says, over = {}) => { const el = new El('div'); el.classList.add('window-waiting'); const t = { id: 't', type: 'terminal', element: el, _desktopId: 'd2', _waitWhy: new Set(['turn']), _says: says, _openSpec: { backend: 'claude', serverId: 'w-t' }, ...over }; app.wm.windows.set('t', t); app.mutes.sync(); return el.dataset.wait; };
  const seen = [at({ is: 'waiting', kind: null }), at(null), at({ is: 'waiting', kind: 'permission' }), at({ is: 'idle', kind: null }), at({ is: 'waiting', kind: 'dialog' }), at(null, { _openSpec: { backend: 'shell', serverId: 'w-t' } })];
  const words = (says, over) => { at(says, over); return MM.windowMark(app.wm.windows.get('t'))?.title || ''; }, mute = words(null), open = words(null, { _inboxBadge: { count: 1 } });
  ok(mute.startsWith('It is idle. Whether it waits for an answer is not known here · ') && open.startsWith('It waits for your answer · ') && words({ is: 'waiting', kind: 'permission' }).startsWith('It waits for your answer · '), '② one that gives no word of itself is said to be idle, never to wait for an answer; one of which a question stands open, or that says so itself, is', [mute, open]);
  ok(J(seen) === J(['steady', 'steady', 'steady', 'none', 'none', 'none']), '② a muted terminal: it waits for what is not known, it says nothing of itself, it asks for a permission: the still point; its turn is over by its own word, a menu of the person\'s own, a plain shell: nothing', seen);
}
{ // nobody is muted: nothing is looked at
  const app = world(); app.sidebar._sessionConfigs = {}; app.sidebar._tasks.forEach((g) => { delete g.muted; }); delete app.desktopManager.desktops[1].muted; let records = 0; Object.defineProperty(app.desktopManager, '_savedStates', { get() { records++; return new Map(); } });
  app.mutes.sync(); const q = [app.mutes.quiet(app.sidebar._allSessions[0]), app.mutes.arrives('claude:far')]; const none = [app.sidebar.asked, app.rowAsks, records, app.placed.length, app.sidebar.renders]; await null;
  app.desktopManager.desktops[0].muted = true; app.mutes.sync(); app.mutes.sync();
  ok(J(q) === '[false,false]' && J(none) === '[0,0,0,0,0]' && app.sidebar.renders === 1, '② where nothing is muted no membership, no row and no record is read; the cards are drawn again once when a desktop is muted', { q, none, renders: app.sidebar.renders });
}

{ // a press does what the pressed row said: the desktop's (the manager's own two methods over a stand-in), the conversation's (its command over one menu's context)
  const DM = read('src/lib/desktop-manager.js'), cut = (text, head, end) => { const a = text.indexOf(head), z = text.indexOf(end, a); if (a < 0 || z < 0) throw new Error('not found: ' + head); return text.slice(a, z + end.length); };
  const deskOf = (text) => { const sent = [], me = { _desktops: [{ id: 'd1', name: 'One' }, { id: 'd2', name: 'Two' }], app: { ws: { send: (m) => sent.push(m.muted) }, updateTaskbar() { } }, _heldRefuse: () => false, _newerList() { }, _doorRefused: () => false }; const C = new Function('doorItems', 'desktopDoors', 't', `return class { ${cut(text, '  muteDesktop(', '\n  }\n')} ${cut(text, '  _deskItems(desk,', '\n  }\n')} }`)(SW.doorItems, SW.desktopDoors, (s, p) => Object.entries(p || {}).reduce((x, [k, v]) => x.replaceAll(`{${k}}`, v), s)); return Object.assign(Object.setPrototypeOf(me, C.prototype), { sent }); };
  const both = async (text) => { const m = deskOf(text), row = m._deskItems(m._desktops[1]).find((x) => x.door === 'mute'); m._desktops[1].muted = true; await row.action(); const first = !!m._desktops[1].muted; await m._deskItems(m._desktops[1]).find((x) => x.door === 'mute').action(); return [row.label, first, !!m._desktops[1].muted, m.sent]; };
  const now = await both(DM), red = await both(anchored(DM, 'this.muteDesktop(desk.id, mutes)', 'this.muteDesktop(desk.id, !this._desktops.find((d) => d.id === desk.id).muted)', 'as it stands at the press'));
  ok(J(now) === J(['Mute this desktop', true, false, [false]]) && red[1] === false, '② «Mute this desktop» pressed after another screen muted it leaves it muted; its next menu lets it speak again (RED, as it stands at the press: that press lets it speak)', { now, red });
  const CARD = read('src/lib/session-card.js'), one = (text) => { const rows = []; new Function('registerCommand', 'tr', cut(text, "  registerCommand({ id: 'session.toggleMute',", '});\n'))((c) => rows.push(c), (s) => s); return rows[0]; }, app = world(), s = app.sidebar._allSessions[3], ctx = { app, s }, cmd = one(CARD), said = cmd.title(ctx);
  app.sidebar._sessionConfigs['claude:free'] = { muted: true }; cmd.run(ctx); const still = app.mutes.isMuted(s), next = cmd.title(ctx); cmd.run(ctx);
  ok(said === 'Mute this conversation' && still && next === 'Unmute this conversation' && !app.mutes.isMuted(s), '② …and a conversation\'s row the same', { said, still, next });
  const NAV = read('src/lib/mobile-nav.js'); ok(NAV.includes('else if (seeing && windowWaits(want)) this._seen(wantId);'), '② the phone: whoever lands on a conversation that waits has seen it, muted or not');
}

console.log('③ what comes without a pop-up');
{
  const app = world(), says = (a = app) => ['claude:own', 'claude:grp', 'claude:under', 'claude:host', 'claude:far', 'webui:w-far', 'claude:free', 'job:1', 'channels', null].map((k) => a.mutes.arrives(k));
  ok(J(says()) === J([true, true, true, true, true, true, false, false, false, false]), '③ a muted conversation\'s item: by its own mark, its group\'s, its desktop\'s, also where this page has not opened that desktop yet; not one that has a window on another desktop too; no job\'s', says());
  ok(app.mutes.arrives('channels', 'claude:own') && !app.mutes.arrives('channels', 'claude:free') && app.mutes.quiet(app.sidebar._allSessions[5]) && !app.mutes.quiet(app.sidebar._allSessions[3]), '③ an item that is about a muted conversation is that one\'s alike, and its card is quiet with its desktop');
  const M = mutantCopies('mute-marks', repo), src2 = read('src/lib/mute-marks.js'), blind = await import(pathToFileURL(M.write('src/lib/mute-marks.js', anchored(src2, "for (const [desk, rec] of app.desktopManager?._savedStates || [])", 'for (const [desk, rec] of [])', 'the windows of this page alone'), 'own-windows', { esm: true })).href);
  ok(J(says(world(blind))) === J([true, true, true, true, false, false, false, false, false, false]), 'RED CONTROL (a page that looks at its own windows alone): the desktop it has not opened yet pops up');
  const panel = read('src/lib/user-todos-panel.js'), LINE = "if (!isLoud(i) && app.mutes?.arrives(i.sessionKey, i.about)) { annFlash(i); continue; }", at = panel.indexOf(LINE), gate = panel.indexOf('if (!toastWorthy(attentionRow(i, now), attnPolicy())) continue;'), toast = panel.indexOf('const el = showToast(`${head} · ', gate);
  ok(gate > 0 && at > gate && toast > at, '③ the arrival asks it after the one rule of what is worth a pop-up and before the pop-up; its window still learns that it asks', { gate, at, toast });
  // an alarm that could not be heard: the panel's own line, run over a muted conversation's items. RED: without its first word the alarm is as quiet as a finished turn, and its sender was told that the user sees it
  const comes = (line, type, key) => { let still = 0; const pops = new Function('app', 'i', 'annFlash', 'isLoud', `for (const _ of [0]) { ${line} return true; } return false;`)(app, { sessionKey: key, action: type ? { type } : undefined }, () => { still++; }, isLoud); return [pops, still]; };
  const all = (line) => [['urgent-unheard', 'claude:own'], ['urgent-unheard', 'claude:grp'], ['urgent-unheard', 'claude:host'], ['urgent-many', 'claude:own'], [null, 'claude:own'], [null, 'claude:free']].map(([type, key]) => comes(line, type, key)[0]);
  ok(J(all(LINE)) === J([true, true, true, false, false, true]) && comes(LINE, null, 'claude:own')[1] === 1, '③ an urgent notice that could not be heard pops up from a muted conversation, group or desktop too; everything else of theirs comes quietly', all(LINE));
  ok(J(all(anchored(LINE, '!isLoud(i) && ', '', 'a mute that knows no alarm'))) === J([false, false, false, false, false, true]), 'RED CONTROL (a mute that knows no alarm): nobody sees it');
}

console.log('④ kept where the thing is kept');
{
  const dir = scratchDir('mute-marks'), { TaskGroupManager } = require('../src/task-groups.js'), told = [], store = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home'), onChange: (...x) => told.push(x) }), g = store.create({ title: 'Night work' });
  // (a backup holds the store's own records: it is written down at once, as the file a person downloads is)
  store.update(g.id, { muted: true }); const on = store.get(g.id).muted, listed = (store.list().find((x) => x.id === g.id) || {}).muted, bundle = J(store.exportBundle());
  const own = path.join(dir, 'its-file.md'), again = (T, name) => { const at = path.join(dir, name); fs.mkdirSync(path.join(at, 'home'), { recursive: true }); const into = new T({ dataDir: at, homeDir: path.join(at, 'home'), onChange() { } }); into.importBundle(JSON.parse(bundle), { log() { } }); const back = into.get(g.id).muted; into.importFromFile(own); const read = into.get(g.id).muted; into.flush?.(); return [back, read]; };
  fs.writeFileSync(own, `---\nvibespace_task: ${g.id}\ntitle: "Night work"\n---\n`);
  const TGS = read('src/task-groups.js'), S = mutantCopies('mute-store', repo), kept = again(TaskGroupManager, 'again'), noBack = again(S.load('src/task-groups.js', anchored(TGS, '...(raw.muted === true ? { muted: true } : {}),', '', 'a backup without the mark'), 'no-back').TaskGroupManager, 'no-back'), noFile = again(S.load('src/task-groups.js', anchored(TGS, '...(existing?.muted === true ? { muted: true } : {}),', '', 'a file that takes the mark away'), 'no-file').TaskGroupManager, 'no-file');
  store.update(g.id, { muted: 'yes' }); const odd = store.get(g.id).muted; store.update(g.id, { muted: true }); store.update(g.id, { muted: false }); const offNow = Object.hasOwn(store.get(g.id), 'muted');
  ok(on === true && listed === true && odd === undefined && offNow === false, '④ a Task Group\'s: its patch, the list every page has; nothing but «true» mutes, and taken back it leaves no word', { on, listed, odd, offNow });
  ok(J(kept) === J([true, true]) && !noBack[0] && noFile[0] === true && !noFile[1], '④ …a backup brings it back into another store, and its file read again leaves it (RED: a store that does not read it from a backup; one whose file takes it away)', { kept, noBack, noFile });
  store.flush?.(); fs.rmSync(dir, { recursive: true, force: true });
  const ws = read('src/ws-handler.js'), a = ws.indexOf("        case 'desktop-mute': {"), body = ws.slice(ws.indexOf('\n', a) + 1, ws.indexOf('          break;\n        }', a)); const lay = { desktopMeta: [{ id: 'd1', name: 'One' }, { id: 'd2', name: 'Two' }], desktops: {} }, writes = [], heard = [], me = { readyState: 1, send: (t) => heard.push(['me', t]) }, other = { readyState: 1, send: (t) => heard.push(['other', JSON.parse(t)]) };
  const press = (data, held = false) => new Function('layoutsOrHeld', 'writeLayouts', 'wss', 'ws', 'WS_OPEN', 'data', 'for (;;) {' + body + '\nbreak; }')(() => (held ? null : lay), (x) => writes.push(J(x.desktopMeta)), { clients: new Set([me, other]) }, me, 1, data);
  press({ desktopId: 'd2', muted: true }); const one = J(lay.desktopMeta); press({ desktopId: 'd2', muted: 'yes' }); const two = J(lay.desktopMeta); press({ desktopId: 'gone', muted: true }); press({ desktopId: 'd1', muted: true }, true);
  ok(a > 0 && one === J([{ id: 'd1', name: 'One' }, { id: 'd2', name: 'Two', muted: true }]) && two === J([{ id: 'd1', name: 'One' }, { id: 'd2', name: 'Two' }]) && J(lay.desktopMeta) === two && writes.length === 3 && heard.every(([who, m]) => who === 'other' && m.type === 'desktop-updated') && heard[0][1].desktops[1].muted === true, '④ a desktop\'s: written into its record and told to every other screen; a store that cannot be read is left alone', { one, two, writes: writes.length, heard: heard.length });
}

console.log('⑤ nobody draws a wait by the class');
{
  // the class is the fact that something waits. Who may name it in src/lib, and how often: the writers, and what reads it for the fact's own sake
  const MAY = { 'chat-view.js': 6, 'terminal.js': 2, 'user-todos-panel.js': 5, 'tab-group.js': 2, 'app.js': 1 };   // (tab-group.js: a tab that is gone to, and a team's window seen as one: seenWhole)
  const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
  const named = (over = {}) => Object.fromEntries(fs.readdirSync(path.join(repo, 'src/lib')).filter((f) => f.endsWith('.js') && !f.startsWith('i18n-')).map((f) => [f, (code(over[f] || read('src/lib/' + f)).match(/window-waiting/g) || []).length]).filter(([, n]) => n));
  ok(J(named()) === J(Object.fromEntries(Object.entries(named()).map(([f]) => [f, MAY[f]]))) && Object.keys(MAY).every((f) => named()[f] === MAY[f]), '⑤ only the writers name the class, and the count of waiting conversations, which asks the decision next', named());
  const app = read('src/lib/app.js'); ok(/contains\('window-waiting'\)\) continue;\n\s+if \(this\.mutes\?\.hides\(winInfo\)\) continue;/.test(app) && /updateTaskbar\(\) \{\n\s+this\.mutes\?\.sync\(\);/.test(app), '⑤ the sidebar\'s count leaves out what a mute hides; who is muted is read before anything draws');
  ok(named({ 'taskbar.js': read('src/lib/taskbar.js') + "\nif (w.element.classList.contains('window-waiting')) blink();\n" })['taskbar.js'] === 1, 'RED CONTROL: a surface that reads the class by itself is named');
}

console.log('⑥ a list that waited is no news');
{
  const { pair, saves, E } = await import('./lib/two-pages.mjs'), { untilFact } = await import('./lib/disk-answers.mjs');   // LAST: that world lays a document of its own over this suite's
  /** the other page's record waits under this page's gate, then the list changes, then the gate opens: this page's list before and behind that record */
  const waited = async (change, red = false) => { const W = pair(), { A, B } = W, list = () => A.dm.desktops.map((d) => d.name + (d.muted ? ' (muted)' : '')); if (red) A.dm._newerList = () => { }; const send = A.app.ws.send; A.app.ws.send = (m) => { send(m); if (m.type.startsWith('desktop-')) A.sock().send(m); };   // (that world's pages send the hub their layouts alone)
    A.lm._pointerDown = true; saves(B); await untilFact(() => A.lm._pendingRemote.size, 'the record that waits'); const brought = [...A.lm._pendingRemote.values()][0].desktopMeta.map((d) => d.name + (d.muted ? ' (muted)' : ''));
    const old = J(list()); await change(W); await untilFact(() => J(list()) !== old, 'the change on this page'); const now = list(); A.lm._flushPending(); await untilFact(() => !A.lm._pendingRemote.size, 'that record laid'); return { brought, now, then: list(), laid: A.wins.get('x-1').gridBounds.left > 0 }; };
  const there = (W) => W.B.sock().send({ type: 'desktop-mute', desktopId: E, muted: true }), here = { mute: ({ A }) => A.dm.muteDesktop(E, true), rename: ({ A }) => A.dm.renameDesktop(E, 'Letters'), create: ({ A }) => A.dm.createDesktop('A new one'), reorder: ({ A }) => A.dm.reorderDesktop(E, 'desk-x'), delete: ({ A }) => A.dm.deleteDesktop('desk-v') };
  const names = Object.keys(here), [told, redTold, own, redOwn] = await Promise.all([waited(there), waited(there, true), Promise.all(names.map((k) => waited(here[k]))), Promise.all(names.map((k) => waited(here[k], true)))]);
  const stays = (r) => J(r.now) === J(r.then) && r.laid, back = (r) => J(r.now) !== J(r.then) && J(r.then) === J(r.brought) && r.laid;
  ok(stays(told) && told.then.includes('Desk Y (muted)') && back(redTold), '⑥ a desktop that another screen muted while a record waited stays muted behind it, and the record itself is laid (RED, the waiting list stands: the mute is gone)', { told, redTold });
  ok(own.every(stays) && redOwn.every(back), '⑥ so do a mute, a name, a new desktop, their order and a deleted one of this page\'s own (RED: each is taken back)', { own: Object.fromEntries(names.map((k, i) => [k, own[i]])), red: redOwn.map((r) => r.then) });
}
report();
