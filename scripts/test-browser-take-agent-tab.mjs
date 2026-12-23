#!/usr/bin/env node
// ROW B-b134 (主开发 r15565 / r15595): A PERSON SEES, AND DRIVES, THE TAB THE AGENT WORKS IN. The agent asked the person to act on its
// page; Take over drove a blank tab of another window, because the driver's stream marked that one active, and the agent's tab — which the
// hub remembers (the dialog watch's rememberedTabOf) and the request names — was asked neither when a view opened nor when Take over was
// pressed in a view that stood open. The REAL bridge (src/server/browser-stream.js) over a stand-in stream server, keeper and memory;
// every law beside its red (a patched copy with the one line changed, over the same scene):
//   A  the ask's Take over opens the view: ONE move, the takeover WAITS for it and begins there; an input meanwhile is refused by name;
//      a picture of the tab being left is never handed, a still page's is asked for
//   B  a relay the recorder's tap keeps since the attach: the first person's view asks, a second does not, the recorder never; once
//   C  «not known» ⇒ nothing is asked; a remembered tab that is gone ⇒ the view, its picture and its takeover stay as they are
//   D  a takeover that stands, and an input of a person on its way ⇒ nothing moves
//   E  the page the ask's card names (viewTabFor) is the page the view opens on, or none
//   F  THE PRESS in a view that stands open: it answers an ask (no request ⇒ the tab on show); every view of it moves; a tab the person
//      chose there stands (watched, or switched to while they drove), asked or not; one that is not this conversation's is not driven, and
//      that is said; not reached ⇒ NOTHING is taken over, the person is told and chooses
//   G  the opening from the card goes to the tab the REQUEST names, whatever the hub forgot since; a page lost before the press is said
//   H  NO TAKEOVER BEGINS UNDER A VERB OF THE HUB, AND NONE OF ITS OWN MOVES LANDS UNDER ONE: its own given-up one, an opening's, a
//      report's (and the report after that one), one that a takeover by another door met; two people press; the person who pressed leaves
//   I  NOTHING IS DRIVEN UNSEEN: after the move an input waits for a picture of the new tab, asked again at each refusal; a picture asked of
//      the old one is not it, nor is the background check's; on the display road the seat waits for the new tab's window
//   J  THE AGENT'S REPORT UNDER A PERSON WHO DRIVES (row B-1202 moves them with it): what they sent lands first — a long text to its last
//      piece, a mouse button they hold let go — or, past a press's own bound, nothing moves; no input crosses the move or reaches the new tab
//      before its picture, whoever was quicker, the hub's verb or the agent's own; a tab they press meanwhile is theirs; a move that fails, runs
//      out or is overtaken leaves the gate open; the browser coming to the reported tab by itself, late or before its report, ties nobody; the
//      controls handed on, or taken over by another door, meanwhile
// The hub's own table (whose tab a report names), the memory after a tab verb and the card's page run over the real watch, keeper and
// routes in test-browser-site-reset (agentTabLegs). The scenes run beside each other, port 0, no browser, no vendor call.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import './scratch.mjs';   // FIRST of this repo's own: the re-home comes before any other code
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname;
const { WebSocket, WebSocketServer } = require('ws');
const B0 = require('../src/server/browser-stream.js');
const S = require('../src/browser-stream.js');

let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + JSON.stringify(extra).slice(0, 1400) : '')); } return !!c; };
/** A red control's edit: its anchor stands in the product exactly once, else the copy is not the control it says (a red row by name). */
function editAnchor(text, from, to, file) {
  const n = text.split(from).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(from).slice(0, 100)} — found ${n} times, one meant: the copy is not the control it says`);
  return text.replace(from, () => to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 4000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(10); } return !!(await f()); };
const QUIET_MS = 150; // an absence is read this long after the road's own last fact, never at a bound waited out
const servers = new Set();
process.on('exit', () => { for (const s of servers) { try { s.close(); } catch { /* closed */ } } });
const M = mutantCopies('browser-take-agent-tab', REPO);
const FILE = 'src/server/browser-stream.js', SRC = fs.readFileSync(path.join(REPO, FILE), 'utf8');
const copyOf = (tag, from, to) => M.load(FILE, editAnchor(SRC, from, to, FILE), tag);

const T = (n) => n.toString(16).toUpperCase().padStart(4, '0') + 'C'.repeat(28);
const BLANK = T(2), WORK = T(5), OTHER = T(7), PID = 'bp-0000b134', KEY = 'bk-0000b134', RQ = 'tr-0000b134';
const same = (a, b) => String(a || '').toUpperCase() === b;
const tabsRec = (active) => JSON.stringify({ type: 'tabs', tabs: [[BLANK, 't2', '', 'about:blank'], [WORK, 't5', 'Sign in', 'https://signin.example/'], [OTHER, 't7', 'Help', 'https://help.example/']].map(([targetId, tabId, title, url]) => ({ tabId, targetId, title, url, active: active === targetId })) });
const frameRec = (data) => JSON.stringify({ type: 'frame', data, metadata: { deviceWidth: 10, deviceHeight: 10 } });
const OLD = 'T0xE', NEW = 'TkVX', KEPT = 'S0VQ'; // the stream's pictures: of the tab being left, of the agent's tab, the last one before
const FRESH = 'RlJT', FROM = { [BLANK]: 'QkxO', [WORK]: FRESH, [OTHER]: 'T1RI' }; // …and the ones the hub asks a page for, each its own tab's
const POLLED = { [BLANK]: 'UEJM', [WORK]: 'UFdP', [OTHER]: 'UE9U' }; // …and those its background check polls

const latch = () => { let go = () => {}; return { p: Promise.resolve(), hold() { this.p = new Promise((r) => { go = r; }); }, letGo: () => go() }; };
/** One world: the bridge under test, its stream server (names `active` first), its keeper and its memory (`mem.tab`, null = not known).
 *  `gate` holds the keeper before its last word to the bridge, `run` the verb itself after it, `fresh` a picture asked of a page, `win` the
 *  display's answer. `records` false = the stream never says that a move landed; `driven` = a person drives already; `door` = the input side
 *  is the keeper's to tell (`w.input`); `movable` = what the keeper says of this browser's session; `other` = whose the third tab is;
 *  `hidden` = every tab answers that it is hidden (the hub then polls its picture, on short clocks). `w.clock(ms)` steps the bridge's clock.
 *  `drain` = the driver types the pieces of a text one after the other, so many ms each: `w.strays()` = how many it did after its tab changed
 *  (read off its clock, never off a timer). `credit` = a mediated lease, `credits` holds its answers. `act` holds the person's tab act before it runs (`act.fails`: it is refused then). */
async function world(Bmod, steps, { active = BLANK, remembered = WORK, follow = null, drain = 0, namesTab = true, moveMs = 4000, records = true, driven = false, door = false, movable = true, other = 'agent', x = false, hidden = false, credit = false } = {}) {
  const follows = [], sent = [], bounds = [], since = [], asked = [], dropped = [], told = [], up = { ws: null, got: [], active, typed: [], left: 0 }, acts = [], mem = { tab: remembered }, lines = [], movers = [], gate = latch(), run = latch(), win = latch(), credits = latch(), act = Object.assign(latch(), { fails: false }), fresh = Object.assign(latch(), { n: 0, fails: false }); let req = null, asks = 0, input = null, skew = 0;
  const upWss = new WebSocketServer({ port: 0, host: '127.0.0.1' }); await new Promise((r) => upWss.on('listening', r)); servers.add(upWss);
  const names = (id) => { if (id !== up.active) up.left = Date.now(); up.active = id; up.ws.send(tabsRec(id)); };
  const types = (m) => { if (drain && m.type === 'input_keyboard') up.typed.push(Math.max(Date.now(), up.typed.at(-1) || 0) + drain); };
  upWss.on('connection', (ws) => { up.ws = ws; ws.on('message', (d) => { try { const m = JSON.parse(String(d)); up.got.push(m); types(m); } catch { /* binary */ } }); ws.send(JSON.stringify({ type: 'status', connected: true })); if (namesTab) names(up.active); });
  const drives = (viewerId) => ({ input: 'user', takenAt: Date.now(), takenBy: { viewerId, at: Date.now() } });
  const relay = () => [...br._relays.values()][0] || null;
  const keeper = {
    setFor: () => ({ attachments: [{ profileId: PID, alias: 'work', isDefault: true, label: 'Work' }], handles: ['work'], defaultId: PID, children: [] }),
    list: () => ({ profiles: [{ id: PID, label: 'Work' }] }),
    streamPortFor: async () => ({ ok: true, port: upWss.address().port }), inputStateFor: () => (driven ? drives(990) : { input: 'agent' }),
    tabOwnersFor: async () => ({ ok: true, owners: { [BLANK]: 'agent', [WORK]: 'agent', [OTHER]: other }, mediated: false, adoptable: false }),
    agentTabFollowable: () => ({ ok: movable }),
    agentTabFollow: async ({ targetId, stillWanted, timeoutMs }) => { follows.push(targetId); bounds.push(timeoutMs); since.push(Date.now() - relay().landAt); await gate.p; if (stillWanted && !stillWanted()) return { ok: false, code: 'superseded' }; sent.push(targetId); await run.p; const own = follow && follow(targetId); if (own) return own; if (records) names(targetId); return { ok: true, targetId }; },
    userTabAct: async (q) => { acts.push(q.targetId); await act.p; if (act.fails) throw Object.assign(new Error('that tab is gone'), { code: 'no_such_tab' }); names(q.targetId); return { ok: true, act: q.act, targetId: q.targetId, switchedTo: q.targetId }; },
    watchTabFor: async () => ({ ok: true, close() {} }), noteViewSwitch: (bk, pid, row) => told.push(`${bk}|${pid}|${row && row.url}`),
    takeover: ({ viewerId, holderAlive }) => { const now = relay(); return door || (now.mode === 'takeover' && now.holder !== viewerId && holderAlive !== false) ? { ok: false, code: 'held', error: 'held' } : (mem.tab = null, { ok: true, state: drives(viewerId) }); },
    openRequestFor: () => req, dropRequestPage: (id) => { dropped.push(id); req = req && { ...req, url: '', targetId: '' }; return true; },
    freshFrameFor: async (t, o) => { fresh.n++; const data = FROM[o.targetId]; await fresh.p; return fresh.fails ? { ok: false, code: 'unreadable', error: 'the page gave no picture' } : { ok: true, data, clientWidth: 10, clientHeight: 10 }; },
    ...(hidden ? { tabVisibilityFor: async () => ({ ok: true, visibility: 'hidden' }), captureTabFor: async (t, id) => ({ ok: true, data: POLLED[String(id).toUpperCase()], clientWidth: 10, clientHeight: 10 }) } : {}),
    ...(credit ? { creditUserInput: async () => { await credits.p; return { ok: true }; } } : {}), // a mediated lease: the browser answers each record
    ...(door ? { onInput: (fn) => { input = fn; return () => {}; } } : {}),
    ...(x ? { pictureSourceFor: () => XSRC, xWindowFor: async (pid, o) => { await win.p; return { wid: { [BLANK]: 11, [WORK]: 12 }[o.targetId], windowId: { [BLANK]: 1, [WORK]: 2 }[o.targetId], why: 'bounds', source: XSRC }; } } : {}),
  };
  const dialogs = { rememberedTabOf: (q, o) => { asked.push(!!(o && o.own)); return mem.tab; }, moveTab: (why, q) => { movers.push(q); mem.tab = null; } /* as the real watch: a mover makes it forget; so do a takeover and a handback */, noteActiveTab: (t, id) => { if (t.profileId === PID && t.browserKey === KEY) mem.tab = id; }, openOn: () => null, arm: async () => ({ ok: true }), onChange: () => () => {} };
  const say = (l) => lines.push(String(l));
  const br = Bmod.create({ keeper, dialogs, activeSessions: new Map([['sess-a', { _browserKey: KEY, webuiId: 'sess-a' }]]), requestAuthed: () => true, tabMoveMs: moveMs, now: () => Date.now() + skew, ...(hidden ? { bgSilenceMs: 80, bgTickMs: 25, bgPollMs: 40 } : {}), log: { log: say, warn: say, error: say } });
  const hs = http.createServer(); servers.add(hs); hs.on('upgrade', (q, k, h) => br.handleUpgrade(q, k, h));
  await new Promise((r) => hs.listen(0, '127.0.0.1', r));
  const shown = () => String((relay() || {}).activeTarget || '').toUpperCase(), presses = () => up.got.filter((m) => m.type === 'input_mouse').length;
  const open = async (first = null) => {
    const ws = new WebSocket(`ws://127.0.0.1:${hs.address().port}/api/browser/stream?session=sess-a`), got = [];
    let sentFirst = false, rid = 100;
    ws.on('message', (d) => { let m = null; try { m = JSON.parse(String(d)); } catch { return; } got.push(m); if (first && !sentFirst && m.type === 'hello') { sentFirst = true; ws.send(JSON.stringify(first)); } });
    await new Promise((r, e) => { ws.on('open', r); ws.on('error', e); });
    await until(() => got.some((m) => m.type === 'hello'));
    const says = (t) => got.filter((m) => m.type === t), tell = (o) => ws.send(JSON.stringify(o));
    // a press and its release: «forwarded» only where the receipt says so AND the stream server got it; «silent» where nobody answers
    const clickNow = () => { const n = (rid += 2); for (const [i, eventType] of ['mousePressed', 'mouseReleased'].entries()) tell({ type: 'input_mouse', eventType, x: 5, y: 5, button: 'left', clickCount: 1, modifiers: 0, rid: n + i }); return n; };
    const click = async () => {
      const had = presses(), n = clickNow(), of = (k) => got.find((m) => m.type === 'input-receipt' && m.rid === k);
      if (!(await until(() => of(n) && of(n + 1)))) return 'silent';
      if (!of(n).ok) return of(n).code;
      return (await until(() => presses() >= had + 2)) ? 'forwarded' : 'lost';
    };
    const answered = () => got.filter((m) => m.type === 'mode-ack' || m.type === 'refused').length;
    const btn = async (eventType) => { const n = (rid += 2), of = () => got.find((m) => m.type === 'input-receipt' && m.rid === n); tell({ type: 'input_mouse', eventType, x: 5, y: 5, button: 'left', clickCount: 1, modifiers: 0, rid: n }); return (await until(of)) ? (of().ok ? 'forwarded' : of().code) : 'silent'; }; // one half of a click
    const press = async (o = {}) => { const n = answered(); tell({ type: 'takeover', ...o }); return until(() => answered() > n); };
    const handBack = async () => { const n = answered(); tell({ type: 'handback' }); await until(() => answered() > n); mem.tab = null; };
    const chip = async (type, id) => { const kind = type === 'tab-act' ? 'tab-ack' : 'watching', n = says(kind).length; tell({ type, targetId: id, rid: 7, ...(type === 'tab-act' ? { act: 'switch' } : {}) }); await until(() => says(kind).length > n); return says(kind)[n] || null; };
    return { ws, got, says, click, clickNow, btn, press, handBack, chip, tell, answered: (n = 0) => until(() => answered() > n), begun: () => says('mode-ack').filter((m) => m.mode === 'takeover').length, refused: () => says('refused').map((m) => `${m.code}${m.why ? ':' + m.why : ''}`), frames: () => says('frame').map((m) => m.data) };
  };
  const shows = (id) => until(() => shown() === id);
  const wire = { br, open, relay, movers, clock: (ms) => { skew += ms; }, shown, shows, follows, sent, bounds, since, asked, mem, up, lines, gate, run, win, credits, act, acts, strays: () => up.typed.filter((at) => up.left && at > up.left).length, dropped, told, fresh, names, presses, input: (state) => input({ browserKey: KEY, profileId: PID, kind: 'takeover', cause: 'takeover', state }), drives, tap: (fn = () => {}) => br.tap('sess-a', '', fn), viewTab: () => br.viewTabFor({ sessionId: 'sess-a', browserKey: KEY, profileId: PID, ephemeral: false }),
    paint: (d) => up.ws.send(frameRec(d)), report: (id) => br.noteAgentTab({ sessionId: 'sess-a', browserKey: KEY, profileId: PID, targetId: id }), ask: (id) => { req = { id: RQ, asks: ++asks, url: id ? 'https://signin.example/' : '', targetId: id }; }, request: () => req };
  try { const out = await steps(wire); return { ...out, leak: lines.filter((l) => /^\[browser-live\].*(moved |stays on|was dropped|could not follow|it had been asked for)/.test(l) && [BLANK, WORK, OTHER].some((id) => l.includes(id.slice(0, 8)))).length }; }
  finally { for (const g of [gate, run, win, credits, act, fresh]) g.letGo(); br.shutdown?.(); for (const c of upWss.clients) c.terminate(); hs.closeAllConnections?.(); hs.close(); upWss.close(); }
}
const XSRC = { source: 'x', why: 'attach', displaySession: 'da-x1' };
const anchorOf = (r) => (r && r.anchor ? { target: String(r.anchor.target || '').toUpperCase(), switched: !!r.anchor.switched } : null);
const drives = (r, id) => !!r.anchor && r.anchor.target === id && r.anchor.switched === false;

// ── the scenes ──
const sceneA = async (w) => {
  w.gate.hold();
  const p = await w.open({ type: 'takeover' });
  await w.shows(BLANK); await until(() => w.follows.length > 0 || p.begun() > 0);
  w.paint(OLD); w.names(BLANK); await sleep(40); // the tab being left paints, and its record comes once more, while the move is on its way
  const waits = p.says('takeover-waits').length, early = p.begun(), during = await p.click(), stood = anchorOf(w.relay()), chip = (await p.chip('tab-act', OTHER) || {}).code || null, look = (await p.chip('watch-tab', OTHER) || {}).refused || null;
  w.gate.letGo();
  await until(() => w.shown() === WORK, 1000); await p.answered(); w.paint(NEW); await until(() => p.frames().includes(NEW), 1000);
  return { follows: [...w.follows], waits, early, during, stood, chip, look, bound: w.bounds[0], begun: p.begun(), after: await p.click(), anchor: anchorOf(w.relay()), frames: p.frames(), followed: p.says('agent-tab-followed'), shown: w.shown(), person: [...w.asked] };
};
const sceneStill = async (w) => { // the agent's page is still: it painted before the stream named it, and never again
  await w.tap(); await w.shows(BLANK); w.paint(OLD); await until(() => !!w.relay().lastFrame);
  w.gate.hold(); const p = await w.open(); await until(() => w.follows.length > 0); await sleep(40); const held = p.frames();
  w.gate.letGo(); await w.shows(WORK); await until(() => p.frames().includes(FRESH));
  return { held, frames: p.frames() };
};
const sceneB = async (w) => {
  await w.tap(); await w.shows(BLANK); await sleep(60);
  const atTap = { asked: w.asked.length, follows: w.follows.length };
  const p1 = await w.open(); await until(() => w.follows.length > 0, 1000); await until(() => w.shown() === WORK, 1000);
  const first = { follows: [...w.follows], shown: w.shown() };
  w.names(BLANK); await w.shows(BLANK); await sleep(QUIET_MS); // the driver's own later choice is never fought
  const once = w.follows.length, askedNow = w.asked.length;
  await w.open(); await sleep(QUIET_MS);
  return { atTap, first, once, second: { asked: w.asked.length - askedNow, follows: w.follows.length - once }, told: p1.says('agent-tab-followed').length };
};
const sceneC = async (w) => {
  await w.tap(); await w.shows(BLANK); w.paint(KEPT); await until(() => !!w.relay().lastFrame);
  const p = await w.open({ type: 'takeover' }); await p.answered(); await sleep(QUIET_MS); if (w.follows.length) await until(() => p.frames().includes(FROM[BLANK]), 600);
  return { asked: w.asked.length, follows: w.follows.length, frames: p.frames(), told: p.says('agent-tab-follow-failed').length + p.says('agent-tab-followed').length + p.refused().length, begun: p.begun(), input: await p.click(), anchor: anchorOf(w.relay()), line: w.lines.filter((l) => /the view stays on the tab it shows/.test(l)).length };
};
const sceneD1 = async (w) => { // a view opened where a person drives (from another view of theirs, on another relay), then a press there
  const p = await w.open(); await w.shows(BLANK); await sleep(QUIET_MS);
  const opened = { asked: w.asked.length, follows: w.follows.length };
  w.ask(WORK); w.br._relays.set('other', { key: 'other', target: { kind: 'attachment', profileId: null }, viewers: new Map([[990, {}]]), activeTarget: null }); // …whose socket lives
  let r; try { await p.press(); r = { refused: p.refused(), begun: p.begun() }; } finally { w.br._relays.delete('other'); }
  return { opened, mode: w.relay().mode, ...r, follows: w.follows.length, shown: w.shown() };
};
const sceneD2 = async (w) => { // the person's last click is handed to the stream, they hand back, and press Take over at once
  const p = await w.open(); await w.shows(BLANK); await p.press(); const n = p.got.length; w.ask(WORK);
  p.clickNow(); p.tell({ type: 'handback' }); p.tell({ type: 'takeover' });
  await until(() => p.says('mode-ack').length >= 3); await sleep(20);
  return { clicks: w.presses(), follows: [...w.follows], since: w.since[0], begun: p.begun(), refused: p.refused(), anchor: anchorOf(w.relay()), n };
};
const sceneE = async (w) => {
  const cold = w.viewTab();               // no relay: a view opened now would be brought to the remembered tab
  await w.tap(); await w.shows(BLANK);
  const warm = w.viewTab();
  const p = await w.open(); await w.shows(WORK);
  const opened = w.shown(), standing = w.viewTab();
  w.mem.tab = null; w.names(BLANK); await w.shows(BLANK);
  const unknown = w.viewTab();            // not known ⇒ none, whatever the view shows
  await p.press(); w.mem.tab = WORK;
  return { cold, warm, opened, standing, unknown, driven: w.viewTab() }; // a person drives ⇒ the tab they drive, whatever the memory says
};
/** A view that opened by itself on the blank tab (nothing was known then), and a second one beside it. */
const standing = async (w) => { const p1 = await w.open(), p2 = await w.open(); await w.shows(BLANK); await until(() => p1.says('tab-owners').length > 0); w.paint(OLD); await until(() => p2.frames().length > 0); return [p1, p2]; };
const sceneF = async (w) => { // THE REPORT: the view stands on the blank tab, the agent asks, the card names its page, Take over is pressed on another device
  const [p1, p2] = await standing(w); w.ask(WORK); const seen = p2.frames().length;
  w.gate.hold(); p2.tell({ type: 'takeover' }); p2.tell({ type: 'takeover' });
  await until(() => w.follows.length > 0 || p2.begun() > 0); await sleep(40); const early = p2.begun();
  w.gate.letGo(); await until(() => w.shown() === WORK, 1000); await p2.answered(); w.paint(NEW); await until(() => p1.frames().includes(NEW) && p2.frames().includes(NEW), 1000);
  return { follows: [...w.follows], early, begun: p2.begun(), told: [p1, p2].map((p) => p.says('agent-tab-followed').length), sees: [p1, p2].map((p) => p.frames().includes(NEW)), after: p2.frames().slice(seen), anchor: anchorOf(w.relay()), input: await p2.click(), other: p1.says('mode').map((m) => `${m.mode}/${m.mine}`), shown: w.shown(), page: w.request().targetId };
};
const sceneNoAsk = async (w) => { const [, p2] = await standing(w); w.mem.tab = WORK; await p2.press(); return { follows: w.follows.length, begun: p2.begun(), anchor: anchorOf(w.relay()), shown: w.shown() }; };
const scenePick = async (w) => { // the person took the asked page, went to another tab by its chip, and handed back while the request still stands
  const [p1, p2] = await standing(w); w.ask(WORK); await p1.press(); await w.shows(WORK); const page = w.request().targetId; await p1.chip('tab-act', OTHER); await w.shows(OTHER); await p1.handBack();
  await p1.press(); await sleep(QUIET_MS);
  const r = { page, follows: [...w.follows], begun: p1.begun(), anchor: anchorOf(w.relay()), dropped: [...w.dropped], card: w.request().targetId, next: w.viewTab() };
  for (const p of [p1, p2]) p.ws.close(); await until(() => !w.relay()); const p3 = await w.open(); await until(() => w.shown()); await sleep(QUIET_MS); // the phone lost its connection: a view opened anew
  return { ...r, again: [w.follows.length - r.follows.length, w.shown()], told: p3.says('agent-tab-followed').length };
};
const sceneLook = async (w) => { // the view shows another tab of the agent's (a chip while watching): the press drives THAT one
  const [p1, p2] = await standing(w); const at = await p1.chip('watch-tab', OTHER); w.ask(WORK); await p1.press();
  return { looked: at && at.targetId, follows: [...w.follows], anchor: anchorOf(w.relay()), told: p2.says('agent-tab-followed').length, dropped: w.dropped.length, agent: [...w.told], ended: p1.says('watching').map((m) => m.ended).filter(Boolean).join(), back: p1.says('watching').pop() };
};
const sceneLookFree = async (w) => { // …and nobody asked for the person: their choice stands all the same
  const [p1, p2] = await standing(w); await p1.chip('watch-tab', OTHER); await p1.press(); await sleep(20);
  const r = { follows: [...w.follows], begun: p1.begun(), refused: p1.refused(), anchor: anchorOf(w.relay()), told: p2.says('agent-tab-followed').length + p2.says('agent-tab-follow-failed').length, agent: [...w.told], ended: p1.says('watching').map((m) => m.ended).filter(Boolean).join(), back: p1.says('watching').pop() };
  if (r.begun) return { ...r, input: (await until(() => p1.frames().includes(FROM[w.shown()]), 1000)) ? await p1.click() : null };
  await p1.press({ here: true }); return { ...r, here: p1.begun(), anchor: anchorOf(w.relay()) }; // a browser whose session the hub cannot move
};
const sceneGone = async (w) => {
  const [p1, p2] = await standing(w); w.ask(WORK); await p1.press(); await sleep(QUIET_MS);
  const first = { refused: p1.refused(), begun: p1.begun(), mode: w.relay().mode, other: p2.says('agent-tab-follow-failed').map((m) => m.code), dropped: [...w.dropped] };
  await p1.press({ here: true });
  return { ...first, here: p1.begun(), anchor: anchorOf(w.relay()), input: await p1.click(), follows: w.follows.length };
};
const sceneBusy = async (w) => { // the driver's list is not answered: given up at the bound, and that move never runs once the person chose the tab on show
  const [p1] = await standing(w), seen = p1.frames().length; w.ask(WORK); w.mem.tab = OTHER; w.gate.hold(); await p1.press(); await until(() => p1.frames().length > seen, 1000);
  const first = { refused: p1.refused(), mode: w.relay().mode, dropped: w.dropped.length, again: p1.frames().slice(seen) };
  p1.tell({ type: 'takeover', here: true }); await sleep(40); const early = p1.begun(); const memory = w.mem.tab; w.gate.letGo(); await until(() => p1.begun() > 0); await sleep(QUIET_MS);
  return { ...first, early, memory, begun: p1.begun(), sent: w.sent.length, shown: w.shown(), anchor: anchorOf(w.relay()) };
};
const sceneRunning = async (w) => { // …and one whose verb runs past the bound: the choice waits for its end, and it lands before the takeover, never under it
  const [p1, p2] = await standing(w); w.ask(WORK); w.run.hold(); await p1.press(); const refused = p1.refused();
  p1.tell({ type: 'takeover', here: true }); await sleep(QUIET_MS); const early = p1.begun(); w.run.letGo(); await until(() => p1.begun() > 0); await w.shows(WORK); await sleep(QUIET_MS);
  return { refused, early, begun: p1.begun(), anchor: anchorOf(w.relay()), told: [p1, p2].map((p) => p.says('agent-tab-followed').length), input: await p1.click() };
};
const sceneMute = async (w) => { const [p1] = await standing(w); w.ask(WORK); await p1.press(); w.paint(KEPT); await until(() => p1.frames().includes(KEPT), 1000); return { refused: p1.refused(), sent: w.sent.length, frames: p1.frames().includes(KEPT) }; };
const sceneNewer = async (w) => { // the agent itself goes to another tab while the press waits for the page the card names
  const [p1] = await standing(w); w.ask(WORK); w.gate.hold(); p1.tell({ type: 'takeover' }); await until(() => w.follows.length > 0);
  w.report(OTHER); await sleep(40); const early = p1.begun(); w.gate.letGo(); await p1.answered(); await sleep(QUIET_MS);
  return { early, follows: [...w.follows], begun: p1.begun(), refused: p1.refused(), anchor: anchorOf(w.relay()), shown: w.shown() };
};
const sceneReport = (asks) => async (w) => { // Take over is pressed while the view follows the agent to a tab it reported
  const [p1] = await standing(w); if (asks) w.ask(WORK); w.gate.hold(); w.report(OTHER); await until(() => w.follows.length > 0); p1.tell({ type: 'takeover' }); await sleep(QUIET_MS);
  const early = p1.begun(), on = w.shown(); w.gate.letGo(); await p1.answered(); await sleep(QUIET_MS);
  return { early, on, follows: [...w.follows], begun: p1.begun(), refused: p1.refused(), anchor: anchorOf(w.relay()), shown: w.shown() };
};
const sceneNewest = (named) => async (w) => { // …and the agent reports one more tab while that verb runs: the press is older than that report. `named`: the stream names the verb's tab before the verb has answered
  const [p1] = await standing(w); w.run.hold(); w.report(OTHER); await until(() => w.sent.length > 0); p1.tell({ type: 'takeover' }); await until(() => p1.says('takeover-waits').length > 0); w.report(WORK); w.gate.hold(); if (named) { w.names(OTHER); await w.shows(OTHER); } w.run.letGo();
  await until(() => w.follows.length > 1); await sleep(40); const early = p1.begun(); w.gate.letGo(); await until(() => p1.begun() > 0); await w.shows(WORK); await sleep(QUIET_MS);
  return { early, follows: [...w.follows], begun: p1.begun(), anchor: anchorOf(w.relay()) };
};
const sceneJoin = async (w) => { // the opening goes to a remembered tab; the agent asks about another meanwhile, and Take over is pressed
  w.gate.hold(); const p = await w.open(); await until(() => w.follows.length > 0); w.ask(WORK); p.tell({ type: 'takeover' }); await sleep(40);
  const early = p.begun(); w.gate.letGo(); await p.answered(); await sleep(20);
  return { early, follows: [...w.follows], begun: p.begun(), refused: p.refused(), anchor: anchorOf(w.relay()), dropped: w.dropped.length };
};
const sceneElse = async (w) => { // the request names another page by the time the press's one move came
  const [p1] = await standing(w); w.ask(WORK); w.gate.hold(); p1.tell({ type: 'takeover' }); await until(() => w.follows.length > 0); w.ask(OTHER); w.gate.letGo(); await p1.answered(); await sleep(QUIET_MS);
  return { follows: [...w.follows], begun: p1.begun(), refused: p1.refused() };
};
const sceneTwo = async (w) => { // two people press; and one who presses, then leaves
  const [p1, p2] = await standing(w); w.ask(WORK); w.gate.hold(); p1.tell({ type: 'takeover' }); await until(() => w.follows.length > 0); p2.tell({ type: 'takeover' }); await sleep(40); w.gate.letGo(); await Promise.all([p1.answered(), p2.answered()]);
  return { follows: [...w.follows], begun: [p1.begun(), p2.begun()], refused: p2.refused(), anchor: anchorOf(w.relay()) };
};
const sceneLeaves = async (w) => {
  const [p1, p2] = await standing(w); w.ask(WORK); w.gate.hold(); p1.tell({ type: 'takeover' }); await until(() => w.follows.length > 0); p1.ws.close(); await until(() => w.relay().viewers.size === 1); w.gate.letGo(); await w.shows(WORK); await sleep(QUIET_MS);
  return { mode: w.relay().mode, follows: w.follows.length, told: p2.says('agent-tab-followed').length, waiting: w.relay().presses.length };
};
const sceneDoor = async (w) => { // another door (a window of the desktop) takes this browser over while the hub's verb runs
  const [p1] = await standing(w); w.ask(WORK); w.run.hold(); p1.tell({ type: 'takeover' }); await until(() => w.sent.length > 0); w.input(w.drives(990)); await sleep(QUIET_MS); w.run.letGo(); await w.shows(WORK); await p1.answered(); await sleep(20);
  return { mode: w.relay().mode, anchor: anchorOf(w.relay()), refused: p1.refused(), begun: p1.begun() };
};
const sceneUnnamed = async (w) => { // Take over opens the view before the stream has named any tab
  w.ask(WORK); const p = await w.open({ type: 'takeover' }); await until(() => p.says('takeover-waits').length > 0); await sleep(60); const early = [w.follows.length, p.begun()], during = await p.click(); w.names(BLANK); await p.answered();
  return { early, during, follows: [...w.follows], begun: p.begun(), anchor: anchorOf(w.relay()) };
};
const sceneUnseen = async (w) => { // the new tab has shown no picture yet
  const [p1] = await standing(w); w.ask(WORK); w.fresh.hold(); await p1.press(); await w.shows(WORK); await sleep(20);
  const before = [await p1.click(), w.presses()]; w.fresh.letGo(); await until(() => p1.frames().includes(FRESH));
  return { begun: p1.begun(), before, after: await p1.click() };
};
const sceneOwed = async (w) => { // the new tab's first picture could not be taken: the person's own click asks for it again
  const [p1] = await standing(w); w.ask(WORK); w.fresh.fails = true; await p1.press(); await w.shows(WORK); await until(() => w.fresh.n > 1); await sleep(40); w.fresh.fails = false; w.clock(2100); // (asked at the landing and once more a second later: nothing asks by itself after that)
  const n = w.fresh.n, first = await p1.click(); await sleep(QUIET_MS); const seen = p1.frames().includes(FRESH);
  return { begun: p1.begun(), first, asked: w.fresh.n - n, seen, then: seen ? await p1.click() : null };
};
const sceneHidden = async (w) => { // the tab on show is a background tab of its window: the hub polls its picture, and Take over leaves it
  const [p1] = await standing(w), polled = () => p1.frames().filter((x) => x === POLLED[BLANK]).length; const stood = await until(() => polled() > 0, 2000); w.ask(WORK); w.gate.hold(); p1.tell({ type: 'takeover' }); await until(() => w.follows.length > 0); await sleep(60);
  const n = polled(); await sleep(QUIET_MS + 100); const more = polled() - n; w.gate.letGo(); await p1.answered(); return { stood, more, begun: p1.begun(), anchor: anchorOf(w.relay()) };
};
const sceneFollowed = async (w) => { // nobody asked for the person; they took over, clicked, pressed a key, and the agent's report of another tab comes just then
  const [p1] = await standing(w); await p1.press(); const own = await p1.click(), last = w.relay().landAt; w.gate.hold(); w.fresh.hold();
  p1.tell({ type: 'input_keyboard', eventType: 'keyDown', key: 'a', code: 'KeyA', modifiers: 0, rid: 55 }); for (const t0 = Date.now(); w.relay().landAt === last && Date.now() - t0 < 4000;) await new Promise(setImmediate); // (a key handed to the stream this very moment)
  w.report(OTHER); for (let i = 0; i < 20; i++) await null; const atOnce = w.follows.length; // (asked in the report's own turn, or not)
  const during = [await p1.click()]; await until(() => w.follows.length > 0); during.push(await p1.click()); w.gate.letGo(); await w.shows(OTHER); await sleep(40);
  const before = await p1.click(), reached = w.presses(); w.fresh.letGo(); await until(() => p1.frames().includes(FROM[OTHER]), 1000);
  return { own, atOnce, during, before, reached, since: w.since[0], bound: w.bounds[0], after: await p1.click(), follows: [...w.follows], mode: w.relay().mode, anchor: anchorOf(w.relay()) };
};
const sceneLate = async (w) => { // a picture was asked of the tab on show, and is answered after the view left it
  const [p1] = await standing(w); w.fresh.hold(); p1.tell({ type: 'refresh' }); await until(() => w.fresh.n > 0); w.ask(WORK); await p1.press(); await w.shows(WORK); const seen = p1.frames().length;
  w.fresh.letGo(); await until(() => p1.frames().length > seen); await sleep(40);
  return { frames: p1.frames().slice(seen) };
};
const sceneWindow = async (w) => { // the display road: the ticket drew the window of the tab that was left
  const [p1] = await standing(w), ticket = () => p1.says('x-ticket').filter((m) => m.ok).pop() || {}; p1.tell({ type: 'x-ticket' }); await until(() => ticket().ticket); const first = ticket().ticket;
  w.ask(WORK); w.win.hold(); await p1.press(); await w.shows(WORK); const before = w.br.xSeat('da-x1', first); await sleep(QUIET_MS); w.win.letGo(); await until(() => ticket().ticket !== first);
  return { begun: p1.begun(), before, moved: ticket().ticket !== first, after: w.br.xSeat('da-x1', ticket().ticket) };
};
const sceneCard = async (w) => { w.ask(WORK); const p = await w.open(); await w.shows(BLANK); await until(() => w.shown() === WORK, 600); const at = { follows: [...w.follows], shown: w.shown() }; await until(() => w.mem.tab !== null, 600); at.page = w.viewTab(); at.movers = w.movers.map((q) => Object.keys(q).join()); await p.press(); return { ...at, begun: p.begun(), anchor: anchorOf(w.relay()), all: w.follows.length }; };
const sceneMissed = async (w) => { // the opening did not reach the page, and the press comes after
  w.ask(WORK); const p = await w.open(); await until(() => p.says('agent-tab-follow-failed').length > 0, 1000); const told = p.says('agent-tab-follow-failed').map((m) => m.code);
  await p.press(); const first = { refused: p.refused(), begun: p.begun() }; await p.press({ here: true });
  return { told, first, here: p.begun(), follows: w.follows.length };
};
const sceneMissedAsked = async (w) => { // …and the agent asks again, naming no page: what was missed is not this ask's
  w.ask(WORK); const p = await w.open(); await until(() => p.says('agent-tab-follow-failed').length > 0, 1000); w.ask(''); await p.press();
  return { refused: p.refused(), begun: p.begun(), anchor: anchorOf(w.relay()) };
};
const sceneFixed = async (w) => { const card = w.viewTab(); w.ask(WORK); const p = await w.open(); await w.shows(BLANK); await sleep(40); await p.press(); return { card, follows: w.follows.length, refused: p.refused(), begun: p.begun() }; };

const GONE = { follow: () => ({ ok: false, code: 'no_such_tab', error: 'gone' }) }, GONE_WORK = { follow: (id) => (id === WORK ? GONE.follow() : null) }, NONE = { remembered: null };
// …what they had sent, or hold, when that report comes. 600 pieces of a text at 1.5 ms each: 900 ms at the driver, 1 200 + 300 by the bridge's
// count. So the green has 600 ms of room, and so has the red whose view moves 300 ms after the last piece was sent
const PIECES = 600, LONG = { type: 'input_text', text: 'x'.repeat(3 * PIECES), rid: 9 }, SLOW = { ...NONE, drain: 1.5 }, KEY1 = { type: 'input_keyboard', eventType: 'keyDown', key: 'a', code: 'KeyA', modifiers: 0, rid: 55 };
const typedAt = (w) => w.up.got.filter((m) => m.type === 'input_keyboard').length; // the records of a key or a text the stream server has
const driven = async (w) => { const [p1, p2] = await standing(w); await p1.press(); return [p1, p2]; };
const endOf = (w, p) => ({ follows: [...w.follows], shown: w.shown(), mode: w.relay().mode, anchor: anchorOf(w.relay()), refused: p.refused() });
const sceneText = async (w) => { // a long text is still being typed
  const [p1] = await driven(w); p1.tell(LONG); await until(() => w.up.typed.length >= PIECES); w.report(OTHER); const during = await p1.click();
  await until(() => w.shown() === OTHER, 3000); await until(() => p1.frames().includes(FROM[OTHER]), 1000);
  return { during, typed: w.up.typed.length, strays: w.strays(), after: await p1.click(), ...endOf(w, p1) };
};
const sceneTextPress = async (w) => { // …and the same before a press: they hand back with it on its way, and take over again
  const [p1] = await driven(w); w.ask(WORK); p1.tell(LONG); p1.tell({ type: 'handback' }); p1.tell({ type: 'takeover' }); await until(() => p1.begun() > 1);
  return { typed: w.up.typed.length, strays: w.strays(), begun: p1.begun(), ...endOf(w, p1) };
};
const sceneTextLong = async (w) => { // …and one that lands later than a press would wait
  const [p1] = await driven(w); p1.tell(LONG); await until(() => w.up.typed.length >= PIECES); w.report(OTHER); const during = await p1.click(); await sleep(QUIET_MS);
  const at = { during, fresh: w.relay().agentTabFresh, said: w.lines.filter((l) => l.includes('a long text of theirs is still landing there')).length, ...endOf(w, p1) };
  w.names(OTHER); return { ...at, came: await cameBy(w, p1) }; // …and the browser comes to that tab by itself after all
};
/** The browser came to the reported tab by itself: what the person who drives may do there, once its picture was shown and it was named again. */
const cameBy = async (w, p, id = OTHER) => { await w.shows(id); await until(() => p.frames().includes(FROM[id]), 1000); w.names(id); await sleep(40); return { after: await p.click(), anchor: anchorOf(w.relay()) }; };
/** A paste, handed back, and Take over again a while later (`ms` on the bridge's clock): the request names another tab. */
const scenePaste = (n, ms) => async (w) => {
  const [p1] = await driven(w); p1.tell({ type: 'input_text', text: 'x'.repeat(n), rid: 9 }); await until(() => typedAt(w) >= Math.ceil(n / 3)); await p1.handBack(); w.clock(ms); w.ask(WORK); await p1.press();
  return { begun: p1.begun(), ...endOf(w, p1) };
};
const sceneQuicker = (sent, n) => async (w) => { // the agent's own switch reaches that tab while the follow still waits for what they sent to land
  const [p1] = await driven(w); w.fresh.hold(); p1.tell(sent); await until(() => typedAt(w) >= n); w.report(OTHER); const waits = !!w.relay().following && !w.relay().followTo; w.names(OTHER); await w.shows(OTHER);
  const during = await p1.click(); await until(() => !w.relay().following, 3000); const before = await p1.click(), reached = w.presses(); w.fresh.letGo();
  return { waits, during, before, reached, sent: [...w.sent], came: await cameBy(w, p1), ...endOf(w, p1) };
};
const sceneTooLate = async (w) => { // the follow's verb answered, the stream did not name the tab in its second, and names it now
  const [p1] = await driven(w); w.report(OTHER); await until(() => p1.says('agent-tab-followed').length > 0); await until(() => !w.relay().landing, 2000); await until(() => p1.frames().includes(FROM[BLANK]), 600);
  const on = await p1.click(); await sleep(80); w.names(OTHER); return { on, came: await cameBy(w, p1), ...endOf(w, p1) };
};
const sceneHeldNamed = async (w) => { // the report waits for the button they hold, and the browser comes to its tab by itself
  const [p1] = await driven(w); await sleep(80); const down = await p1.btn('mousePressed'); w.report(OTHER); w.fresh.hold(); w.names(OTHER); await w.shows(OTHER); const up = await p1.btn('mouseReleased'); w.fresh.letGo();
  return { down, up, came: await cameBy(w, p1), ...endOf(w, p1) };
};
const sceneNamedFirst = async (w) => { // the agent's verb had begun before they drove: the stream names its tab, then its report comes
  const [p1] = await driven(w); await sleep(80); w.names(OTHER); await w.shows(OTHER); const tied = await p1.click(); w.report(OTHER); return { tied, came: await cameBy(w, p1), ...endOf(w, p1) };
};
const sceneDoorWaits = async (w) => { // the person who drives hands back while the follow waits, and another one takes over by another door
  const [p1, p2] = await standing(w), ids = [...w.relay().viewers.keys()]; w.input(w.drives(ids[0])); await until(() => w.relay().holder === ids[0]); p1.tell(KEY1); await until(() => typedAt(w) >= 1); w.report(OTHER); const waits = !!w.relay().following && !w.relay().followTo;
  w.input({ input: 'agent' }); w.input(w.drives(ids[1])); await until(() => !w.relay().following && w.shown() === OTHER, 1500); return { waits, came: await cameBy(w, p2), ...endOf(w, p2) };
};
const sceneDeadLook = async (w) => { // they watch another tab because the one on show is dead, press for the tab on show while a verb of the hub is out, and are refused
  const [p1] = await standing(w); await p1.chip('watch-tab', OTHER); w.gate.hold(); w.report(WORK); await until(() => w.follows.length > 0); p1.tell({ type: 'takeover', here: true }); await until(() => p1.says('takeover-waits').length > 0); const waits = watches(w, 0);
  Object.assign(w.relay().bg, { state: 'unresponsive', targetId: BLANK }); w.gate.letGo(); await p1.answered(); await until(() => (p1.says('watching').pop() || {}).targetId === OTHER, 400);
  return { waits, refused: p1.refused(), begun: p1.begun(), watch: watches(w, 0), told: (p1.says('watching').pop() || {}).targetId };
};
const sceneHeld = async (w) => { // they hold a mouse button (a drag)
  const [p1] = await driven(w); const down = await p1.btn('mousePressed'); w.report(OTHER); await until(() => w.follows.length > 0, 600); const early = w.follows.length, up = await p1.btn('mouseReleased'), on = w.shown();
  await until(() => p1.frames().includes(FROM[OTHER]), 1500);
  return { down, early, up, on, since: w.since[0], after: await p1.click(), ...endOf(w, p1) };
};
const sceneHeldLong = async (w) => { // …for longer than a press would wait
  const [p1] = await driven(w); await p1.btn('mousePressed'); w.report(OTHER); await until(() => !w.relay().agentTabFresh, 1000); const up = await p1.btn('mouseReleased'); await until(() => w.follows.length > 0, 600);
  const at = { up, said: w.lines.filter((l) => l.includes('holds a mouse button there')).length, after: await p1.click(), ...endOf(w, p1) };
  await sleep(80); w.names(OTHER); return { ...at, came: await cameBy(w, p1) };
};
/** The report was used up and the view did not go (its verb failed, or the hub cannot move this browser), and the driver does the switch after
 *  all. `watch`: it came while they watched, before their press; `text`: characters they had sent before it, `ms` on the bridge's clock after it. */
const sceneAfterAll = ({ watch = false, text = 0, ms = 0 } = {}) => async (w) => {
  const [p1] = await standing(w); if (!watch) await p1.press();
  if (text) { w.credits.hold(); p1.tell({ type: 'input_text', text: 'x'.repeat(text), rid: 9 }); await until(() => typedAt(w) > 0); }
  w.report(OTHER); await until(() => !w.relay().agentTabFresh && !w.relay().following, 1000); if (watch) await p1.press();
  const on = text ? '' : await p1.click(), follows = w.follows.length; await sleep(80); w.clock(ms); w.names(OTHER); w.credits.letGo();
  return { on, came: await cameBy(w, p1), ...endOf(w, p1), follows };
};
const sceneHandedBack = async (w) => { // …and where they had handed back meanwhile, and taken over again
  const [p1] = await driven(w); w.report(OTHER); await until(() => p1.says('agent-tab-follow-failed').length > 0, 1000); const kept = (w.relay().owed || {}).tab === OTHER; await p1.handBack(); const left = !!w.relay().owed;
  await p1.press(); await sleep(80); w.names(OTHER); return { kept, left, begun: p1.begun(), came: await cameBy(w, p1) };
};
const sceneChip = ({ ran = false, fails = false } = {}) => async (w) => { // they press a tab while the follow is out; `ran`: its verb has run and its answer is late; `fails`: their own act is refused
  const [p1] = await driven(w); (ran ? w.run : w.gate).hold(); w.report(OTHER); await until(() => (ran ? w.sent : w.follows).length > 0);
  w.act.hold(); w.act.fails = fails; const ack = p1.chip('tab-act', WORK); await until(() => w.acts.length > 0); if (!ran) { w.gate.letGo(); await sleep(40); } const first = [...w.sent]; w.act.letGo(); const a = await ack;
  const at = fails ? null : await p1.click(); w.run.letGo(); if (fails) await until(() => w.shown() === OTHER, 1000); await sleep(QUIET_MS);
  return { ack: a.ok ? a.switchedTo : a.code, first, sent: [...w.sent], at, ...endOf(w, p1) };
};
const sceneChipFirst = async (w) => { // …and the report comes while their act is out
  const [p1] = await driven(w); w.act.hold(); const ack = p1.chip('tab-act', WORK); await until(() => w.acts.length > 0); w.report(OTHER); await sleep(40); const early = w.follows.length; w.act.letGo(); await ack; await sleep(QUIET_MS);
  return { early, ...endOf(w, p1) };
};
const sceneFails = async (w) => { // the browser refuses the move
  const [p1, p2] = await driven(w); w.report(OTHER); await until(() => p1.says('agent-tab-follow-failed').length > 0, 1000);
  return { told: [p1, p2].map((p) => p.says('agent-tab-follow-failed').map((m) => m.code).join()), line: w.lines.filter((l) => l.includes('could not follow the agent')).join(' '), after: await p1.click(), ...endOf(w, p1) };
};
const sceneRunsOut = async (w) => { // its verb answers, and the stream never names that tab
  const [p1] = await driven(w); w.report(OTHER); await until(() => p1.says('agent-tab-followed').length > 0); const during = await p1.click(); await until(() => !w.relay().landing, 2000);
  await until(() => p1.frames().includes(FROM[BLANK]), 600); await sleep(80); w.names(BLANK); await sleep(40); // …and names the old one once more, later than a takeover's first moments
  return { during, line: w.lines.filter((l) => l.includes('did not come to the agent')).join(' '), after: await p1.click(), ...endOf(w, p1) };
};
const scenePassed = async (w) => { // they hand the controls to another person's view while the view moves
  const [p1, p2] = await driven(w), ids = [...w.relay().viewers.keys()]; w.gate.hold(); w.report(OTHER); await until(() => w.follows.length > 0); p1.tell({ type: 'pass', to: ids[1] }); await until(() => w.relay().holder === ids[1]);
  const during = await p2.click(); w.gate.letGo(); await w.shows(OTHER); await until(() => p2.frames().includes(FROM[OTHER]), 1000);
  return { during, after: await p2.click(), first: await p1.click(), holder: w.relay().holder === ids[1], ...endOf(w, p2) };
};
const sceneOvertaken = async (w) => { // the agent's own verb brings the stream to that tab before the hub's has run
  const [p1] = await driven(w); w.gate.hold(); w.report(OTHER); await until(() => w.follows.length > 0); w.names(OTHER); await w.shows(OTHER); await sleep(80); w.gate.letGo(); await until(() => !w.relay().following); w.names(OTHER); await until(() => p1.frames().includes(FROM[OTHER]), 1000); await sleep(20);
  return { sent: [...w.sent], after: await p1.click(), ...endOf(w, p1) };
};
const sceneQuiet = async (w) => { const [p1] = await driven(w), n = w.fresh.n; w.report(OTHER); await w.shows(OTHER); await sleep(40); const asked = w.fresh.n - n; return { asked, seen: asked > 0 && (await until(() => p1.frames().includes(FROM[OTHER]), 600)) }; }; // the new tab is still: nothing paints it, and nobody clicks
const sceneLetGo = async (w) => { // a button they held is let go where no input is taken: the browser had moved to another tab
  const [p1] = await driven(w); await sleep(80); const down = await p1.btn('mousePressed'); w.names(WORK); await w.shows(WORK); await until(() => (anchorOf(w.relay()) || {}).switched, 600);
  const up = await p1.btn('mouseReleased'), held = w.relay().btnDown.size; w.relay().btnDown = new Set(['touch']); p1.tell({ type: 'input_touch', eventType: 'touchEnd', touchPoints: [], modifiers: 0, rid: 77 }); // …and a finger, on a phone
  await until(() => p1.says('input-receipt').some((m) => m.rid === 77));
  return { down, up, held, finger: w.relay().btnDown.size };
};
const watches = (w, i) => String((([...w.relay().viewers.values()][i] || {}).watch || {}).targetId || '');
const sceneD1Look = async (w) => { // where a person drives, another one watches a tab of the agent's, and presses Take over
  const p = await w.open(); await w.shows(BLANK); await until(() => p.says('tab-owners').length > 0); await p.chip('watch-tab', OTHER); w.br._relays.set('other', { key: 'other', target: { kind: 'attachment', profileId: null }, viewers: new Map([[990, {}]]), activeTarget: null });
  try { await p.press(); return { refused: p.refused(), begun: p.begun(), watch: watches(w, 0), ended: p.says('watching').filter((m) => !m.targetId).length }; } finally { w.br._relays.delete('other'); }
};
const sceneTwoLook = async (w) => { // two press; the second was watching another tab, and is refused after the wait
  const [p1, p2] = await standing(w); await p2.chip('watch-tab', OTHER); w.ask(WORK); w.gate.hold(); p1.tell({ type: 'takeover' }); await until(() => w.follows.length > 0); p2.tell({ type: 'takeover' }); await until(() => p2.says('takeover-waits').length > 0); const waits = watches(w, 1); w.gate.letGo(); await Promise.all([p1.answered(), p2.answered()]); await until(() => (p2.says('watching').pop() || {}).targetId === OTHER, 400);
  return { waits, begun: [p1.begun(), p2.begun()], refused: p2.refused(), watch: watches(w, 1), told: (p2.says('watching').pop() || {}).targetId, follows: [...w.follows] };
};
const sceneMissedLook = async (w) => { // the opening did not reach the page the request names; the person went to look at another tab, and presses there
  w.ask(WORK); const p = await w.open(); await until(() => p.says('agent-tab-follow-failed').length > 0, 1000); await until(() => p.says('tab-owners').length > 0); await p.chip('watch-tab', OTHER); await p.press();
  return { looked: p.says('watching').some((m) => m.targetId === OTHER), begun: p.begun(), told: p.says('agent-tab-follow-failed').map((m) => m.code), ...endOf(w, p) };
};
const UNDER = ['      if (moving(relay)) return;\n      if (!there) {', '      if (!there) {']; // a press judged while a verb of the hub is out
const WANT = "{ return p.here ? '' : p.look || tabIdOf((requestOf(relay) || {}).targetId); }"; // the tab a press drives
const LOOKLESS = copyOf('look-lost', WANT, WANT.replace('p.look || ', '')); // …the tab the person was watching not read
const LANDED = [" relay.followTo = null; landed(relay); }", " relay.followTo = null; }"], RAN = ["      if (onShow(relay) !== want) { relay.tabSeq = relay.frameSeq; awaitLanding", "      if (onShow(relay) !== want && relay.mode !== 'takeover') { relay.tabSeq = relay.frameSeq; awaitLanding"]; // the two marks of a report's follow
const EATS = ['if (relay.tabActs && relay.agentTab === want) relay.agentTabFresh = true; ', ''];
const TEXT_FIXED = copyOf('text-fixed', 'settleTextChunk(it, rec, res), true);', 'settleTextChunk(it, rec, res));'); // a long text held to land as soon as a click
const USED_UP = copyOf('used-up-not-owed', '    owe(relay, want); // row', '    // row'); // a report used up is owed nothing
const FROM_THE_REPORT = copyOf('owed-from-the-report', 'until: now() + stillLands(relay) + FOLLOW_HOLD_MS };', 'until: now() + FOLLOW_HOLD_MS };'); // …owed from that moment, not from the text's landing
const OWED_UNREAD = copyOf('owed-unread', '      else if (came && owedTab(relay, came)) goAlong(relay); //', '      //'); // the browser's own way to the reported tab, not read
const plan = {
  a: [B0, sceneA], still: [B0, sceneStill], b: [B0, sceneB], c1: [B0, sceneC, NONE], c2: [B0, sceneC, GONE], d1: [B0, sceneD1, { driven: true }], d2: [B0, sceneD2, NONE],
  e: [B0, sceneE], eNone: [B0, async (w) => ({ v: w.viewTab() }), NONE], f: [B0, sceneF, NONE], noAsk: [B0, sceneNoAsk, NONE], pick: [B0, scenePick, NONE], look: [B0, sceneLook, NONE], foreign: [B0, sceneLook, { ...NONE, other: 'other' }],
  lookFree: [B0, sceneLookFree, NONE], lookFixed: [B0, sceneLookFree, { ...NONE, movable: false }], foreignFree: [B0, sceneLookFree, { ...NONE, other: 'other' }], newest: [B0, sceneNewest(false), NONE], newestNamed: [B0, sceneNewest(true), NONE], owed: [B0, sceneOwed, NONE], hidden: [B0, sceneHidden, { ...NONE, hidden: true }], followed: [B0, sceneFollowed, NONE],
  gone: [B0, sceneGone, { ...NONE, ...GONE }], busy: [B0, sceneBusy, { ...NONE, moveMs: 150 }], mute: [B0, sceneMute, { ...NONE, moveMs: 150, records: false }],
  card: [B0, sceneCard, NONE], missed: [B0, sceneMissed, { ...NONE, ...GONE }], missedAsked: [B0, sceneMissedAsked, { ...NONE, ...GONE }], fixed: [B0, sceneFixed, { movable: false }],
  running: [B0, sceneRunning, { ...NONE, moveMs: 150 }], newer: [B0, sceneNewer, NONE], report: [B0, sceneReport(false), NONE], reportAsked: [B0, sceneReport(true), NONE], join: [B0, sceneJoin, { remembered: OTHER }], joinGone: [B0, sceneJoin, GONE],
  other: [B0, sceneElse, NONE], two: [B0, sceneTwo, NONE], leaves: [B0, sceneLeaves, NONE], door: [B0, sceneDoor, { ...NONE, door: true }], unnamed: [B0, sceneUnnamed, { ...NONE, namesTab: false }],
  missedLook: [B0, sceneMissedLook, { ...NONE, ...GONE_WORK }], heldPress: [B0, sceneD1Look, { ...NONE, driven: true }], twoLook: [B0, sceneTwoLook, NONE],
  paste: [B0, scenePaste(4500, 3400), { ...NONE, moveMs: 400 }], mediated: [B0, scenePaste(1200, 0), { ...NONE, moveMs: 400, movable: false, credit: true }], quicker: [B0, sceneQuicker(KEY1, 1), NONE], quickerText: [B0, sceneQuicker(LONG, PIECES), NONE],
  tooLate: [B0, sceneTooLate, { ...NONE, records: false }], heldNamed: [B0, sceneHeldNamed, NONE], namedFirst: [B0, sceneNamedFirst, NONE], doorWaits: [B0, sceneDoorWaits, { ...NONE, door: true }], deadLook: [B0, sceneDeadLook, { ...NONE, ...GONE }],
  failsCame: [B0, sceneAfterAll(), { ...NONE, ...GONE }], fixedCame: [B0, sceneAfterAll(), { ...NONE, movable: false }], watchCame: [B0, sceneAfterAll({ watch: true }), { ...NONE, movable: false }], handedBack: [B0, sceneHandedBack, { ...NONE, ...GONE }],
  textCame: [B0, sceneAfterAll({ text: 4500, ms: 6500 }), { ...NONE, moveMs: 400 }], answersCame: [B0, sceneAfterAll({ text: 1200, ms: 6500 }), { ...NONE, movable: false, credit: true }],
  text: [B0, sceneText, SLOW], textPress: [B0, sceneTextPress, SLOW], textLong: [B0, sceneTextLong, { ...SLOW, moveMs: 400 }], held: [B0, sceneHeld, NONE], heldLong: [B0, sceneHeldLong, { ...NONE, moveMs: 400 }],
  chip: [B0, sceneChip(), NONE], chipRan: [B0, sceneChip({ ran: true }), { ...NONE, records: false }], chipFails: [B0, sceneChip({ fails: true }), NONE], chipFirst: [B0, sceneChipFirst, NONE],
  fails: [B0, sceneFails, { ...NONE, ...GONE }], failsNoCode: [B0, sceneFails, { ...NONE, follow: () => ({ ok: false, error: 'words of the browser' }) }], runsOut: [B0, sceneRunsOut, { ...NONE, records: false }], passed: [B0, scenePassed, NONE], overtaken: [B0, sceneOvertaken, NONE], quiet: [B0, sceneQuiet, NONE], letGo: [B0, sceneLetGo, NONE],
  unseen: [B0, sceneUnseen, NONE], late: [B0, sceneLate, NONE], window: [B0, sceneWindow, { ...NONE, x: true }],
  // the reds: the same scenes over the bridge with one line changed
  aNoAsk: [copyOf('no-ask', '    if (opens) openOnAgentTab(relay); //', '    //'), sceneA],
  aAtOnce: [copyOf('at-once', '    judgePresses(relay);\n    if (!waitingPress(relay, viewer.id)) return;\n', '    relay.presses.pop(); beginTakeover(relay, viewer); return;\n'), sceneA],
  aInput: [copyOf('input-unnamed', '      if (waitingPress(relay, viewer.id)) { receipt(S.tabMovingReceipt()); return; } //', '      //'), sceneUnnamed, { ...NONE, namesTab: false }],
  stillOld: [copyOf('old-picture', '    if (relay.lastFrame && !mayShow(relay)) viewer.sentSeq = relay.frameSeq; //', '    if (false) viewer.sentSeq = 0; //'), sceneStill],
  stillNone: [copyOf('no-fresh', "    relay.navAt = now(); armFresh(relay); captureFresh(relay, 'navigation');\n", ''), async (w) => sceneStillShort(w)],
  bEvery: [copyOf('every-view', '    if (opens) openOnAgentTab(relay); //', '    openOnAgentTab(relay); //'), sceneB],
  c2Held: [copyOf('held-lost', "      if (b.out && !b.ran && code !== 'superseded') showHeld(relay);\n", ''), sceneC, GONE],
  d1Into: [copyOf('into-takeover', "if (isHuman(relay) || isHolder(relay) || relay.mode === 'takeover' || relay.toTab) return;", 'if (isHuman(relay) || isHolder(relay) || relay.toTab) return;'), sceneD1, { driven: true }],
  d2Unread: [copyOf('input-unread', ' || landsIn(relay) > 0;', ';'), sceneD2, NONE],
  eGuess: [copyOf('card-guess', "`vs-${browserKey || ''}` } })) ? id : '';", "`vs-${browserKey || ''}` } })) ? id : onShow(relay);"), sceneE],
  fToday: [copyOf('press-today', WANT, "{ return ''; }"), sceneF, NONE],
  noAskMoves: [copyOf('press-unasked', WANT, WANT.replace('p.look || ', 'p.look || rememberedTab({ sessionId: relay.sessionId, browserKey: relay.browserKey, profileId: relayProfileId(relay) }) || ')), sceneNoAsk, NONE],
  pickCard: [copyOf('card-kept', " if (relay.activeTarget !== prevAct && relay.mode === 'takeover') cardFollows(relay);", ''), scenePick, NONE],
  cardForgot: [copyOf('move-forgotten', 'if (ran && profileId && dialogs', 'if (false && dialogs'), sceneCard, NONE],
  lookLost: [LOOKLESS, sceneLook, NONE], lookFreeLost: [LOOKLESS, sceneLookFree, NONE],
  foreignMute: [copyOf('foreign-mute', "ownWatched(relay, viewer) ? null : 'not_drivable'", 'null'), sceneLookFree, { ...NONE, other: 'other' }],
  lookUntold: [copyOf('look-untold', '    if (r.ok && looked && keeper', '    if (false && keeper'), sceneLook, NONE],
  foreignTried: [copyOf('foreign-tried', "[id] === (isHuman(relay) ? 'you' : 'agent') ? id : '';", "[id] ? id : '';"), sceneLook, { ...NONE, other: 'other' }],
  goneSilent: [copyOf('silent', 'if (why) { relay.presses.shift(); sayUnreached(relay, v, why); continue; }', 'if (why) { relay.presses.shift(); beginTakeover(relay, v); continue; }'), sceneGone, { ...NONE, ...GONE }],
  busyLands: [copyOf('lands-later', "const wanted = () => relay.toTab === b && relays.get(relay.key) === relay && relay.mode !== 'takeover' && ", 'const wanted = () => relays.get(relay.key) === relay && '), sceneBusy, { ...NONE, moveMs: 150 }],
  cardMemory: [copyOf('card-memory', 'const id = asked || (relay.following', 'const id = (relay.following'), sceneCard, NONE],
  missedSilent: [copyOf('missed-silent', 'if (!here && !look && m && rq && m.id === rq.id', 'if (false && m.id === rq.id'), sceneMissed, { ...NONE, ...GONE }],
  missedKept: [copyOf('missed-kept', ' && m.asks === rq.asks', ''), sceneMissedAsked, { ...NONE, ...GONE }],
  runningUnder: [copyOf('under-1', ...UNDER), sceneRunning, { ...NONE, moveMs: 150 }],
  reportUnder: [copyOf('under-2', ...UNDER), sceneReport(false), NONE],
  newerMoves: [copyOf('report-moves', '    if (r.ok && chose) relay.personTab = onShow(relay);\n', ''), sceneNewer, NONE],
  joinSilent: [copyOf('join-silent', 'if (wantOf(relay, p) === b.tab) p.miss = { tab: b.tab, code };', 'void p;'), sceneJoin, GONE],
  otherTwice: [copyOf('two-moves', "!there && p.moved ? 'other_page' : null;", 'null;'), sceneElse, NONE],
  doorSwitched: [copyOf('door-anchor', 'S.takeoverAnchor(followHolds(relay) ? relay.followTo : relay.following ? relay.following.want : relay.activeTarget, now()); //', 'S.takeoverAnchor(relay.activeTarget, now()); //'), sceneDoor, { ...NONE, door: true }],
  unseenPress: [copyOf('unseen-press', '      if (v.forward && unseenTab(relay, viewer)) { receipt(S.tabMovingReceipt()); pictureOwed(relay); return; } //', '      //'), sceneUnseen, NONE],
  lateShown: [copyOf('late-picture', '      if (askedOf && relay.activeTarget && relay.activeTarget !== askedOf) { captureFresh(relay, why); return; } //', '      //'), sceneLate, NONE],
  newestUnder: [copyOf('newer-under', "      if (!want && !p.here && relay.agentTabFresh) { judgeFollow(relay, 'a newer report, before a takeover begins'); if (moving(relay)) return; }\n", ''), sceneNewest(true), NONE],
  owedOnce: [copyOf('owed-once', 'receipt(S.tabMovingReceipt()); pictureOwed(relay); return; } //', 'receipt(S.tabMovingReceipt()); return; } //'), sceneOwed, NONE],
  hiddenShown: [copyOf('polled-shown', "!r || !r.ok || followHolds(relay)) return; // row B-b134", "!r || !r.ok) return; // row B-b134"), sceneHidden, { ...NONE, hidden: true }],
  followedInto: [copyOf('follow-input', '      if (v.forward && between(relay)) {', '      if (false) {'), sceneFollowed, NONE],
  followedUnseen: [M.load(FILE, editAnchor(editAnchor(SRC, ...LANDED, FILE), ...RAN, FILE), 'follow-unseen'), sceneFollowed, NONE],
  followedAtOnce: [copyOf('follow-at-once', 'const lands = driven ? landsIn(relay) : 0, until', 'const lands = 0, until'), sceneFollowed, NONE],
  followSaid: [copyOf('follow-said', "the session moved by its own tab verb (${why})`", "the session moved to ${want.slice(0, 8)} by its own tab verb (${why})`"), sceneReport(false), NONE],
  cardWide: [copyOf('mover-wide', 'movedBy(relay, { profileId, browserKey: relay.browserKey, driver: true });', 'movedBy(relay);'), sceneCard, NONE],
  missedOver: [copyOf('missed-over-look', 'if (!here && !look && m && rq', 'if (!here && m && rq'), sceneMissedLook, { ...NONE, ...GONE_WORK }],
  heldPressEnds: [copyOf('refused-ends-watch', 'if (r.ok) endWatchAtPress(relay, viewer); //', 'endWatchAtPress(relay, viewer); //'), sceneD1Look, { ...NONE, driven: true }],
  twoLookLost: [copyOf('watch-not-given-back', 'if (v && !beginTakeover(relay, v)) watchBack(relay, v, p); continue; }', 'if (v) beginTakeover(relay, v); continue; }'), sceneTwoLook, NONE],
  deadLookLost: [copyOf('watch-lost-to-a-dead-tab', 'looked: p.moved && !!p.look && onShow(relay) === p.look })) watchBack(relay, v, p);', 'looked: p.moved && !!p.look && onShow(relay) === p.look })) void p;'), sceneDeadLook, { ...NONE, ...GONE }],
  quickerUnseen: [copyOf('quicker-unseen', '      else if (came && relay.following && came === relay.following.want) landed(relay); //', '      //'), sceneQuicker(KEY1, 1), NONE],
  tooLateTied: [copyOf('late-not-owed', ' owe(relay, l.tab); captureFresh(', ' captureFresh('), sceneTooLate, { ...NONE, records: false }],
  heldNamedTied: [OWED_UNREAD, sceneHeldNamed, NONE], textLongTied: [USED_UP, sceneTextLong, { ...SLOW, moveMs: 400 }],
  failsCameTied: [copyOf('failed-not-owed', 'owe(relay, want); return; } // (', 'return; } // ('), sceneAfterAll(), { ...NONE, ...GONE }],
  fixedCameTied: [USED_UP, sceneAfterAll(), { ...NONE, movable: false }], watchCameTied: [USED_UP, sceneAfterAll({ watch: true }), { ...NONE, movable: false }],
  heldLongTied: [copyOf('held-not-owed', '{ owe(relay, relay.agentTab); stays(', '{ stays('), sceneHeldLong, { ...NONE, moveMs: 400 }],
  textCameTied: [FROM_THE_REPORT, sceneAfterAll({ text: 4500, ms: 6500 }), { ...NONE, moveMs: 400 }], answersCameTied: [FROM_THE_REPORT, sceneAfterAll({ text: 1200, ms: 6500 }), { ...NONE, movable: false, credit: true }],
  handedBackKept: [copyOf('owed-past-the-handback', '{ relay.personTab = null; relay.owed = null; }', '{ relay.personTab = null; }'), sceneHandedBack, { ...NONE, ...GONE }],
  namedFirstTied: [copyOf('report-after', 'relay.anchor && relay.anchor.switched && !between(relay)) goAlong(relay);', 'false) goAlong(relay);'), sceneNamedFirst, NONE],
  doorWaitsTied: [copyOf('door-waits', ' : relay.following ? relay.following.want : relay.activeTarget, now()); //', ' : relay.activeTarget, now()); //'), sceneDoorWaits, { ...NONE, door: true }],
  pasteWaits: [copyOf('paste-at-the-receipts-pace', 'S.landedBy(relay.landAt, now(), { text });', 'Math.max(relay.landAt, now()) + (text ? 10 : 0);'), scenePaste(4500, 3400), { ...NONE, moveMs: 400 }],
  mediatedWaits: [copyOf('answered-and-counted', 'if (mediated) relay.inflight++; else relay.landAt', 'if (mediated) relay.inflight++; relay.landAt'), scenePaste(1200, 0), { ...NONE, moveMs: 400, movable: false, credit: true }],
  textFixed: [TEXT_FIXED, sceneText, SLOW], textPressFixed: [TEXT_FIXED, sceneTextPress, SLOW],
  textLongWaits: [copyOf('text-past-the-bound', 'if (lands > tabMoveMs) {', 'if (false) {'), sceneTextLong, { ...SLOW, moveMs: 400 }],
  heldUnread: [copyOf('button-unread', 'held = driven && relay.btnDown.size > 0;', 'held = false;'), sceneHeld, NONE],
  heldNoEnd: [copyOf('button-no-bound', '}, tabMoveMs); if (relay.heldTimer.unref)', '}, 60000); if (relay.heldTimer.unref)'), sceneHeldLong, { ...NONE, moveMs: 400 }],
  chipCrossed: [copyOf('chip-unread', 'relay.following === f && !relay.tabActs && ', 'relay.following === f && '), sceneChip(), NONE],
  chipHeld: [copyOf('chip-waits', 'if (relay.following) { relay.following = null; relay.followTo = null; } endLanding(relay); }', '}'), sceneChip({ ran: true }), { ...NONE, records: false }],
  chipEats: [copyOf('chip-eats-report', ...EATS), sceneChip({ fails: true }), NONE],
  chipLate: [M.load(FILE, editAnchor(editAnchor(SRC, ' || !!relay.toTab || relay.tabActs > 0 });', ' || !!relay.toTab });', FILE), ...EATS, FILE), 'report-crosses-chip'), sceneChipFirst, NONE], // (…and the report used up, else that judgement and the last word would ask each other for ever)
  failsKept: [copyOf('failed-kept', "      if (!r || !r.ok) { notMoved(); log.warn", "      if (!r || !r.ok) { log.warn"), sceneFails, { ...NONE, ...GONE }],
  failsWords: [copyOf('failed-words', "(${(r && r.code) || 'failed'}) — it stays", "(${(r && (r.code || r.error)) || 'failed'}) — it stays"), sceneFails, { ...NONE, follow: () => ({ ok: false, error: 'words of the browser' }) }],
  runsOutShut: [copyOf('never-came-kept', '    if (!l.late && onShow(relay) !== l.tab && relay.anchor && relay.anchor.target === l.tab) {', '    if (false) {'), sceneRunsOut, { ...NONE, records: false }],
  passedInto: [copyOf('pass-input', '      if (v.forward && between(relay)) {', '      if (false) {'), scenePassed, NONE],
  overtakenBack: [copyOf('anchor-put-back', 'if (relay.anchor && relay.anchor.target === want && onShow(relay) !== want) relay.anchor', 'if (relay.anchor) relay.anchor'), sceneOvertaken, NONE],
  quietUnasked: [copyOf('landing-unasked', LANDED[0], ' relay.followTo = null; relay.tabSeq = relay.frameSeq; relay.movedTab = onShow(relay); }'), sceneQuiet, NONE],
  letGoKept: [copyOf('button-kept', "      if (v.forward && ['mouseReleased', 'touchEnd', 'touchCancel'].includes(msg.eventType)) noteButtons(relay, msg); //", '      //'), sceneLetGo, NONE],
  windowOld: [copyOf('old-window', "const xLeft = (relay, t) => relay.mode === 'takeover' && ", 'const xLeft = (relay, t) => false && '), sceneWindow, { ...NONE, x: true }],
};
async function sceneStillShort(w) { await w.tap(); await w.shows(BLANK); const p = await w.open(); await w.shows(WORK); await sleep(1300); return { frames: p.frames() }; } // past the second a fresh picture waits for the stream's own
const R = {};
const LANES = 24, todo = Object.entries(plan); // so many worlds beside each other: a wait of one is not starved by the opening of all
await Promise.all(Array.from({ length: LANES }, async () => { while (todo.length) { const [k, [B, scene, o]] = todo.shift(); try { R[k] = await world(B, scene, o); } catch (e) { R[k] = { threw: String((e && e.stack) || e) }; } } }));
for (const [k, r] of Object.entries(R)) if (r.threw) ok(false, `the scene ${k} ran to its end`, r.threw);
if (fail) { console.log(`\n✗ test-browser-take-agent-tab: ${pass} passed, ${fail} failed (a scene broke off, named above; the judgements are not read)`); process.exit(1); }

console.log('— PURE: the judgement of a move a person asks for');
{
  const v = (o) => S.followVerdict({ agentTab: WORK, fresh: true, active: BLANK, ...o });
  const a = v({ born: true }), b = v({ born: true, input: true }), c = v({ input: true }), h = v({ takeover: true, personTab: OTHER, input: true }), d = v({ born: true, active: null }), e = v({ born: true, active: WORK, input: true }), f = v({ born: true, takeover: true }), g = v({ takeover: true });
  ok(a.act === 'move' && b.act === 'wait' && b.consumed === false && c.act === 'wait' && c.consumed === false && h.act === 'none' && h.consumed === true && d.act === 'wait' && e.act === 'none' && /agree/.test(e.why) && f.act === 'none' && g.act === 'move', 'the tab a person\'s opening or press asks for moves the view; an input that holds the tab on show holds back that move and a REPORT\'s, which is not used up by it; a person who drives ends the first, a tab they chose the second; the stream not named yet ⇒ wait', { a, b, c, d, e, f, g, h });
  const r = S.tabMovingReceipt(), u = S.takeoverUnreached('no_such_tab');
  ok(r.ok === false && r.code === 'tab_moving' && r.error.length > 20 && u.code === 'agent_tab_unreached' && u.why === 'no_such_tab' && u.error.length > 20, 'an input while the view moves, and a Take over whose page was not reached, each have an answer by name', { r, u });
}

console.log('— A: Take over opens the view on the tab the agent works in');
{
  const a = R.a;
  ok(a.follows.length === 1 && a.follows[0] === WORK && a.shown === WORK && a.followed.length === 1 && Object.keys(a.followed[0]).join() === 'type' && a.leak === 0, 'the hub remembers the agent\'s tab, the stream names a blank one ⇒ the session is moved ONCE, by its own tab verb; the view says it, and neither that record nor the journal\'s line carries a tab\'s id', a);
  ok(a.person.length > 0 && a.person.every(Boolean), 'the memory is asked FOR A PERSON: in a conversation\'s own browser that is every tab of it, not the one its view stands on (its answer and its red: test-browser-login)', a.person);
  ok(a.waits === 1 && a.early === 0 && a.begun === 1 && drives(a, WORK) && a.after === 'forwarded', 'the takeover WAITS for the move and begins on the agent\'s tab: the person\'s input after it is forwarded, never «the browser moved to another tab»', a);
  ok(a.during === 'tab_moving' && a.chip === 'tab_moving' && a.look === 'tab_moving' && a.bound === 4000, 'an input, or a chip of another tab, while the view moves is refused by name — it reaches neither tab; the verb the person waits for is bounded by the same time as the wait', a);
  ok(!a.frames.includes(OLD) && a.frames.includes(NEW), 'the picture of the tab being left is never handed; the first one is the agent\'s tab\'s', a.frames);
  ok(R.still.held.length === 0 && R.still.frames.length > 0 && R.still.frames.every((x) => x === FRESH), 'a view opened over the recorder\'s relay is not handed its last picture (the old tab\'s), and a still page\'s picture is asked for', R.still);
  ok(R.aNoAsk.follows.length === 0 && R.aNoAsk.early === 1 && drives({ anchor: R.aNoAsk.stood }, BLANK) && R.aNoAsk.during === 'forwarded' && R.aNoAsk.frames.includes(OLD), 'RED (the release: the memory never asked at the opening): the person drives the blank tab', R.aNoAsk);
  ok(R.aAtOnce.during === 'forwarded' && R.aAtOnce.early === 1, 'RED (the takeover begun at once): the person\'s press goes to the tab being left', R.aAtOnce);
  ok(R.aInput.during === 'watch-mode' && R.unnamed.during === 'tab_moving', 'RED (the waiting press not read, before any tab is named): the person is told that they are not driving, not that the view moves', R.aInput);
  ok(R.stillOld.held.includes(OLD), 'RED (the last picture handed as it is): the first thing the person sees is the tab being left', R.stillOld);
  ok(R.stillNone.frames.length === 0, 'RED (no picture asked for): a still page leaves the view with none', R.stillNone);
}

console.log('— B: a relay the recorder keeps since the attach');
{
  const b = R.b;
  ok(b.atTap.asked === 0 && b.atTap.follows === 0, 'the recorder\'s own tap asks nothing and moves nothing — nobody watches', b);
  ok(b.first.follows.length === 1 && b.first.follows[0] === WORK && b.first.shown === WORK && b.told === 1, 'the first person\'s view on that standing relay opens on the agent\'s tab', b);
  ok(b.once === 1, '…once: the driver\'s own later choice of a tab is never fought', b);
  ok(b.second.asked === 0 && b.second.follows === 0, 'a second view beside it asks nothing — a view that is watched is never moved by another\'s opening', b);
  ok(R.bEvery.second.asked > 0 && R.bEvery.second.follows === 1, 'RED (asked at every view): the second person\'s opening moves the first person\'s view', R.bEvery);
}

console.log('— C: not known, and a tab that is gone');
{
  const { c1, c2, c2Held } = R;
  ok(c1.asked === 1 && c1.follows === 0 && c1.told === 0 && c1.frames.includes(KEPT) && c1.begun === 1 && c1.input === 'forwarded' && drives(c1, BLANK), '«not known» (the driver followed a popup, or no tab stands) ⇒ nothing moves: the view stays as it was, the person drives what they see', c1);
  ok(c2.follows === 1 && c2.told === 0 && c2.begun === 1 && c2.input === 'forwarded' && drives(c2, BLANK) && c2.line === 1 && c2.leak === 0, 'a REMEMBERED tab that is gone (no request named it) ⇒ the person drives the tab on show; the journal says it, and nobody is told of a page they were never promised', c2);
  ok(c2.frames.includes(KEPT) && c2.frames.includes(FROM[BLANK]), '…and the picture held back meanwhile is shown, with a fresh one after it', c2.frames);
  ok(!c2Held.frames.includes(KEPT) && !c2Held.frames.includes(FROM[BLANK]), 'RED (the held picture forgotten): the person drives over an empty picture', c2Held.frames);
}

console.log('— D: a person\'s own drive is never moved');
{
  const { d1, d1Into, d2, d2Unread } = R;
  ok(d1.mode === 'takeover' && d1.opened.asked === 0 && d1.follows === 0 && d1.shown === BLANK && d1.begun === 0 && d1.refused.join() === 'held', 'a takeover that stands: a view opened into it asks nothing, and a press there is refused as held — the tab under the person who drives never moves', d1);
  ok(d1Into.opened.asked === 1, 'RED (the standing takeover not read at the opening): the memory is asked for a view into it', d1Into);
  ok(d2.clicks === 2 && d2.follows.join() === WORK && d2.since >= 300 && d2.begun === 2 && d2.refused.length === 0 && drives(d2, WORK), 'a click handed to the stream a moment ago ⇒ the move waits until it has landed on the tab it was meant for, then the takeover goes to the page the agent asked about', d2);
  ok(d2Unread.follows.length === 1 && d2Unread.since < d2.since, 'RED (the input not read): the move is asked while the person\'s click lands', d2Unread);
}

console.log('— E: the card and the view name one page');
{
  const { e, eNone, eGuess, fixed } = R;
  ok(e.cold === WORK && e.warm === WORK && e.opened === WORK && e.standing === WORK, 'before the view opens the card\'s page is the remembered tab, and that is the tab the view opens on', e);
  ok(e.unknown === '' && e.driven === BLANK && eNone.v === '', '«not known» ⇒ no page is named (the card says that it does not know), a view open or not; while a person drives ⇒ the tab they drive', { e, eNone });
  ok(eGuess.unknown === BLANK, 'RED (the tab on show named for the agent\'s): the card names a page the agent is not on', eGuess);
  ok(fixed.card === '' && fixed.follows === 0 && fixed.begun === 0 && fixed.refused.join() === 'agent_tab_unreached:not_movable', 'a browser whose session the hub cannot move: the card names no page, nothing is tried, and a press for a page named otherwise is answered by name', fixed);
}

console.log('— F: Take over pressed in a view that stands open');
{
  const { f, fToday, noAsk, noAskMoves, pick, pickCard, look, lookLost, lookUntold, lookFree, lookFreeLost, lookFixed, foreign, foreignTried, foreignFree, foreignMute, gone, goneSilent, busy, busyLands, mute } = R;
  ok(f.follows.length === 1 && f.follows[0] === WORK && f.shown === WORK && f.early === 0 && f.begun === 1 && drives(f, WORK) && f.input === 'forwarded', 'THE REPORT: the view stood on the blank tab, the card names the agent\'s page ⇒ Take over (pressed twice) moves the view once, and the takeover begins there, after the move', f);
  ok(f.told.join() === '1,1' && f.sees.join() === 'true,true' && !f.after.includes(OLD) && f.other.includes('takeover/false') && f.page === WORK, '…for every view of it: the press on the second device brings the first one to the same page, and the card still names it', f);
  ok(fToday.follows.length === 0 && drives(fToday, BLANK), 'RED (the press as it was): the person drives the blank tab while the card names the agent\'s page', fToday);
  ok(noAsk.follows === 0 && noAsk.begun === 1 && drives(noAsk, BLANK), 'NO REQUEST OPEN ⇒ the press drives what the view shows, whatever the hub remembers', noAsk);
  ok(noAskMoves.follows === 1, 'RED (the memory asked at a press): a view moves although nobody asked for the person', noAskMoves);
  ok(pick.page === WORK && pick.follows.join() === WORK && pick.begun === 2 && drives(pick, OTHER), 'A PERSON\'S OWN CHOICE STANDS: they went to another tab by its chip while they drove ⇒ the next press drives that one, and nothing moves', pick);
  ok(pick.dropped.join() === RQ && pick.card === '' && pick.next === OTHER, '…the card names no page any more: it would name another than the one they drive; a new ask would name that one', pick);
  ok(pick.again.join() === [0, OTHER].join() && pick.told === 0, '…a view opened anew (a phone that lost its connection) stays on it too', pick);
  ok(pickCard.follows.join() === [WORK, WORK].join() && pickCard.card === WORK, 'RED (the switch not told to the card): the press takes the person away from the tab they chose', pickCard);
  ok(look.looked === OTHER && look.follows.join() === OTHER && drives(look, OTHER) && look.told === 0 && look.dropped === 1, 'the tab a view was watching (a chip, without driving) is the person\'s pick too: the press drives that one', look);
  ok(look.agent.join() === `${KEY}|${PID}|https://help.example/` && look.ended === '' && look.back.targetId === null, '…the agent is told of the switch at the handback, and nobody is told that the watched tab is gone', look);
  ok(lookLost.follows.join() === WORK, 'RED (the watched tab not read): the press goes to another tab than the one they looked at', lookLost);
  ok(lookUntold.agent.length === 0, 'RED (the switch not noted): the agent never hears that its current tab is another one', lookUntold);
  ok(foreign.looked === OTHER && foreign.follows.join() === WORK && drives(foreign, WORK) && foreign.agent.length === 0, 'a watched tab that is ANOTHER conversation\'s cannot be driven from here ⇒ the press drives the page the agent asked about', foreign);
  ok(foreignTried.follows.join() === OTHER, 'RED (whose tab it is not read): the hub tries another conversation\'s tab', foreignTried);
  ok(lookFree.follows.join() === OTHER && lookFree.begun === 1 && drives(lookFree, OTHER) && lookFree.input === 'forwarded' && lookFree.told === 0 && lookFree.agent.join() === `${KEY}|${PID}|https://help.example/` && lookFree.ended === '', 'NOBODY ASKED, and the person had picked a tab of this conversation in the view: Take over drives that one, the agent is told at the handback, and no word says that a watch ended', lookFree);
  ok(lookFreeLost.follows.length === 0 && drives(lookFreeLost, BLANK), 'RED (their choice read only while a request is open): the takeover stands on the agent\'s tab, not on the one they picked', lookFreeLost);
  ok(lookFixed.follows.length === 0 && lookFixed.begun === 0 && lookFixed.refused.join() === 'agent_tab_unreached:not_movable' && lookFixed.told === 0 && lookFixed.here === 1 && drives(lookFixed, BLANK), '…in a browser whose session the hub cannot move: nothing is taken over, they are told and choose, as with a request; the people beside them hear nothing', lookFixed);
  ok(foreign.ended === 'not_drivable' && foreignFree.follows.length === 0 && foreignFree.begun === 1 && drives(foreignFree, BLANK) && foreignFree.ended === 'not_drivable' && foreignFree.agent.length === 0, 'a watched tab that is NOT this conversation\'s, asked or not: it is not driven, and the end of that watch carries its one reason (the page says it as a sentence)', { foreign: foreign.ended, foreignFree });
  ok(foreignMute.begun === 1 && foreignMute.ended === '', 'RED (the reason left out): the picture they picked is gone from the view, and nobody says why', foreignMute);
  ok(gone.refused.join() === 'agent_tab_unreached:no_such_tab' && gone.begun === 0 && gone.mode === 'watch' && gone.other.join() === 'no_such_tab' && gone.dropped.join() === RQ, 'NOT REACHED ⇒ nothing is taken over: the person who pressed is told why, the other view too, and the card names no page that is gone', gone);
  ok(gone.here === 1 && drives(gone, BLANK) && gone.input === 'forwarded' && gone.follows === 1, '…and their choice «the page on show» takes over at once, with no second try', gone);
  ok(goneSilent.begun === 1 && goneSilent.refused.length === 0, 'RED (begun anyway): the person drives another page than the one the card named, and nobody says so', goneSilent);
  ok(busy.refused.join() === 'agent_tab_unreached:no_answer' && busy.mode === 'watch' && busy.dropped === 0 && busy.again[0] === OLD, 'A DRIVER THAT DOES NOT ANSWER: given up at the bound, said by name, the picture shown again; the card keeps the page (another press tries again)', busy);
  ok(busy.early === 0 && busy.memory === OTHER && busy.sent === 0 && busy.begun === 1 && busy.shown === BLANK && drives(busy, BLANK), '…the person chooses the tab on show: it begins once that move is really over, the move never runs, and the hub has forgotten nothing for it', busy);
  ok(busyLands.sent === 1, 'RED (the given-up move still wanted): the tab changes although they were told that it would not', busyLands);
  ok(mute.refused.join() === 'agent_tab_unreached:no_answer' && mute.sent === 1 && mute.frames, 'the verb answered but the stream never names that tab ⇒ not reached, and the pictures go on', mute);
}

console.log('— G: the opening from the card');
{
  const { card, cardMemory, cardForgot, cardWide, missed, missedSilent, missedAsked, missedKept } = R;
  ok(card.follows.join() === WORK && card.shown === WORK && card.begun === 1 && drives(card, WORK) && card.all === 1, 'the hub forgot the tab after the ask (another conversation opened one, or it restarted) ⇒ the view still opens on the tab the request names', card);
  ok(cardMemory.follows.length === 0 && cardMemory.shown === BLANK, 'RED (the memory alone): the view opens on the blank tab', cardMemory);
  ok(card.page === WORK, '…and the hub knows from then on that the session stands there: the next ask\'s card names it', card);
  ok(cardForgot.page === '', 'RED (the move not remembered): the next ask\'s card would say that it does not know', cardForgot);
  ok(card.movers.length > 0 && card.movers.every((x) => x === 'profileId,browserKey,driver'), '…and the move is noted for THIS session on THIS browser alone: another conversation there, this one on another browser and a helper of its own stand where they stood, and the next ask of each names its page', card.movers);
  ok(cardWide.movers.length > 0 && cardWide.movers.every((x) => x === 'profileId'), 'RED (noted for the whole browser): every conversation on it is said to be on a tab that nobody knows', cardWide.movers);
  ok(missed.told.join() === 'no_such_tab' && missed.first.begun === 0 && missed.first.refused.join() === 'agent_tab_unreached:no_such_tab' && missed.here === 1 && missed.follows === 1, 'the page was lost before the press came ⇒ the view says so, the press takes nothing over, and the person chooses', missed);
  ok(missedSilent.first.begun === 1, 'RED (the loss forgotten): the press drives the other page in silence', missedSilent);
  const { missedLook, missedOver } = R;
  ok(missedLook.looked && missedLook.told.join() === 'no_such_tab' && missedLook.refused.length === 0 && missedLook.begun === 1 && missedLook.shown === OTHER && drives(missedLook, OTHER), '…and where the person went to look at another tab of the agent\'s before they pressed, the press drives THAT one: the lost page is no refusal of it', missedLook);
  ok(missedOver.begun === 0 && missedOver.refused.join() === 'agent_tab_unreached:no_such_tab', 'RED (the tab they picked not read there): the press is refused for a page they had left', missedOver);
  ok(missedAsked.refused.length === 0 && missedAsked.begun === 1 && drives(missedAsked, BLANK), 'the agent asked again since, and names no page ⇒ the press drives the tab on show: the earlier loss is not told of this ask', missedAsked);
  ok(missedKept.refused.join() === 'agent_tab_unreached:no_such_tab', 'RED (the ask\'s number not read): the person is told of a page this ask never named', missedKept);
}

console.log('— H: no takeover begins under a verb of the hub, and no move of its own lands under one');
{
  const { running, runningUnder, newer, newerMoves, report, reportAsked, reportUnder, newest, newestNamed, newestUnder, followSaid, join, joinGone, joinSilent, other, otherTwice, two, leaves, door, doorSwitched, unnamed } = R;
  ok(running.refused.join() === 'agent_tab_unreached:no_answer' && running.early === 0 && running.begun === 1 && drives(running, WORK) && running.told.join() === '1,1' && running.input === 'forwarded' && running.leak === 0, 'a verb that runs past the bound: the person is told, their choice waits for the verb\'s end, and the takeover begins on the tab it reached — every view is told that it moved', running);
  ok(runningUnder.early === 1 && runningUnder.anchor.switched === true, 'RED (begun while the verb runs): the tab changes under the person who drives', runningUnder);
  ok(report.early === 0 && report.follows.join() === OTHER && report.begun === 1 && drives(report, OTHER), 'Take over pressed while the view follows the agent to a tab it reported ⇒ it begins there, when that move ended', report);
  ok(reportUnder.early === 1 && reportUnder.on === BLANK, 'RED (begun at once): it begins while the view still shows the tab that is being left', reportUnder);
  ok(reportAsked.early === 0 && reportAsked.follows.join() === [OTHER, WORK].join() && reportAsked.begun === 1 && drives(reportAsked, WORK), '…and with a request open it goes on from there to the page the request names, by its own one move', reportAsked);
  ok([newest, newestNamed].every((x) => x.early === 0 && x.follows.join() === [OTHER, WORK].join() && x.begun === 1 && drives(x, WORK)), '…and where the agent reported one more tab while that verb ran, the takeover begins on THAT one, after the second move — whether the stream named the first tab before that verb answered or after', { newest, newestNamed });
  ok(newestUnder.early === 1, 'RED (the newer report not judged before the takeover begins): it begins, and the view leaves for the other tab under the person who drives', newestUnder);
  ok(report.leak === 0 && newest.leak === 0 && followSaid.leak === 1, 'no line of a report\'s follow names a tab; RED: a line that does is found', { report: report.leak, newest: newest.leak, red: followSaid.leak });
  ok(newer.early === 0 && newer.follows.join() === WORK && newer.begun === 1 && newer.refused.length === 0 && drives(newer, WORK) && newer.shown === WORK, 'the agent goes to another tab while the press waits ⇒ the person drives the page the card names, and the later report moves nothing under them', newer);
  ok(newerMoves.follows.join() === [WORK, OTHER].join(), 'RED (the page they pressed for not kept): the view leaves with the agent under the person who drives', newerMoves);
  ok(join.early === 0 && join.follows.join() === [OTHER, WORK].join() && join.begun === 1 && join.refused.length === 0 && drives(join, WORK), 'an opening is on its way to a remembered tab when the agent asks about another ⇒ the press waits for it, then goes to the page asked about', join);
  ok(joinGone.follows.length === 1 && joinGone.begun === 0 && joinGone.refused.join() === 'agent_tab_unreached:no_such_tab' && joinGone.dropped === 1, '…and where that opening finds the very page gone, the press is told so: no second try, no takeover, no page on the card', joinGone);
  ok(joinSilent.begun === 1 && joinSilent.refused.length === 0, 'RED (the opening\'s loss not told to the press): the person drives the other tab, and nobody says so', joinSilent);
  ok(other.follows.join() === WORK && other.begun === 0 && other.refused.join() === 'agent_tab_unreached:other_page', 'ONE PRESS, ONE MOVE: the request names another page by the time the move came ⇒ the person is told, and nothing is taken over', other);
  ok(otherTwice.follows.length === 2, 'RED (its one move not counted): the press moves the view twice', otherTwice);
  ok(two.follows.join() === WORK && two.begun.join() === '1,0' && two.refused.join() === 'held' && drives(two, WORK), 'two people press: one move, the first one drives, the second is told that the controls are held', two);
  const { heldPress, heldPressEnds, twoLook, twoLookLost } = R;
  ok(heldPress.refused.join() === 'held' && heldPress.begun === 0 && heldPress.watch === OTHER && heldPress.ended === 0, 'a press that is refused because somebody drives ends nothing: the tab that person was watching stays in their view', heldPress);
  ok(heldPressEnds.refused.join() === 'held' && heldPressEnds.watch === '' && heldPressEnds.ended === 1, 'RED (the watch ended before the answer): the refused press takes the tab they watched out of their view', heldPressEnds);
  ok(twoLook.waits === '' && twoLook.begun.join() === '1,0' && twoLook.refused.join() === 'held' && twoLook.watch === OTHER && twoLook.told === OTHER, '…and one that was refused after it had waited gets the tab they were watching back', twoLook);
  ok(twoLookLost.refused.join() === 'held' && twoLookLost.watch === '', 'RED (not given back): their view stands on the agent\'s tab, and they did not choose it', twoLookLost);
  ok(leaves.mode === 'watch' && leaves.follows === 1 && leaves.told === 1 && leaves.waiting === 0, 'the person who pressed leaves while the view moves ⇒ nobody drives; the view stays on the agent\'s page', leaves);
  ok(door.mode === 'takeover' && drives(door, WORK) && door.begun === 0 && door.refused.join() === 'held', 'another door takes the browser over while the verb runs ⇒ that takeover stands on the tab the verb goes to, and this press is told that it is held', door);
  ok(doorSwitched.anchor.switched === true, 'RED (its anchor on the tab being left): every input of theirs is refused as «the browser moved»', doorSwitched);
  ok(unnamed.early.join() === '0,0' && unnamed.follows.join() === WORK && unnamed.begun === 1 && drives(unnamed, WORK), 'Take over before the stream named any tab waits for that name, then goes to the page', unnamed);
}

console.log('— I: nothing is driven unseen');
{
  const { unseen, unseenPress, owed, owedOnce, late, lateShown, hidden, hiddenShown, window: win, windowOld } = R;
  ok(unseen.begun === 1 && unseen.before.join() === 'tab_moving,0' && unseen.after === 'forwarded', 'after the move no input reaches the new tab before a picture of it was shown to the person; then it does', unseen);
  ok(unseenPress.before.join() === 'forwarded,2', 'RED (the picture not waited for): they press on the picture of one page, and another one gets it', unseenPress);
  ok(owed.begun === 1 && owed.first === 'tab_moving' && owed.asked === 1 && owed.seen && owed.then === 'forwarded', 'the new tab\'s first picture could not be taken: the refused click itself asks for it again, and the next one is forwarded', owed);
  ok(owedOnce.first === 'tab_moving' && owedOnce.asked === 0 && !owedOnce.seen, 'RED (asked once, at the landing): a still page stays without a picture, and every click on it is refused', owedOnce);
  ok(hidden.stood && hidden.more === 0 && hidden.begun === 1 && drives(hidden, WORK), 'the tab being left was a background tab whose picture the hub polls: while the move is out none of those pictures is handed', hidden);
  ok(hiddenShown.stood && hiddenShown.more > 0, 'RED (the poll does not know of the move): the old page goes on arriving in the view that waits for the new one', hiddenShown);
  ok(late.frames.length > 0 && !late.frames.includes(FROM[BLANK]) && late.frames.includes(FRESH), 'a picture that was asked of the tab being left is not shown as the new one\'s: the new one is asked again', late);
  ok(lateShown.frames.includes(FROM[BLANK]), 'RED (whose picture it is not read): the old page is shown as the one they drive', lateShown);
  ok(win.begun === 1 && win.before === 'watch' && win.moved && win.after === 'active', 'on the display road the person\'s keys wait too: the ticket of the window that was left only watches, the one of the new tab\'s window drives', win);
  ok(windowOld.before === 'active', 'RED (the old window\'s ticket kept its seat): what they type goes into the window that was left', windowOld);
}

console.log('— J: the agent\'s report under a person who drives');
{
  const { followed: j, followedInto, followedUnseen, followedAtOnce } = R;
  ok(j.own === 'forwarded' && j.follows.join() === OTHER && j.mode === 'takeover' && drives(j, OTHER) && j.after === 'forwarded', 'a takeover nobody asked for goes with the agent to the tab it reports just then (row B-1202), and the person drives there once they see it', j);
  ok(j.during.join() === 'tab_moving,tab_moving' && j.before === 'tab_moving' && j.reached === 2, '…NO INPUT CROSSES IT: a click while the view moves, and one after the landing before a picture of the new tab, are each refused by that name; the stream got the first click alone', j);
  ok(j.atOnce === 0 && j.since >= 295 && j.bound >= 1000 && j.bound <= 3800, /* 300 ms by a timer, read on another clock */ '…what they sent a moment before lands on the tab it was meant for, and that wait and the verb together have the bound of a press\'s own', j);
  ok(followedInto.during.join() === 'forwarded,forwarded', 'RED (the release: nothing refuses it while the view moves): the clicks go to the tab that is being left', followedInto);
  ok(followedUnseen.before === 'forwarded', 'RED (the release: no mark at a landing in a takeover): they press on the picture of one page, and another one gets it', followedUnseen);
  ok(followedAtOnce.atOnce === 1, 'RED (the move not held for what they sent): it is asked in the report\'s own turn, while their click lands', { red: followedAtOnce.atOnce, now: j.atOnce });
  const { text, textFixed, textPress, textPressFixed, textLong, textLongWaits, held, heldUnread, heldLong, heldNoEnd } = R;
  ok(text.typed === PIECES && text.strays === 0 && text.during === 'tab_moving' && text.follows.join() === OTHER && drives(text, OTHER) && text.after === 'forwarded', 'A LONG TEXT is waited for to its last piece: all of it is typed on the tab it was written for, then the view goes with the agent', text);
  ok(textFixed.typed === PIECES && textFixed.strays > 0, 'RED (held to land as soon as a click): the rest of the text is typed into the agent\'s other page', { strays: textFixed.strays });
  ok(textPress.typed === PIECES && textPress.strays === 0 && textPress.begun === 2 && textPress.refused.length === 0 && textPress.follows.join() === WORK && drives(textPress, WORK), '…and so before a press\'s own move', textPress);
  ok(textPressFixed.strays > 0, 'RED (the same line): its rest goes to the page the request names', { strays: textPressFixed.strays });
  ok(textLong.during === 'forwarded' && textLong.fresh === false && textLong.said === 1 && textLong.follows.length === 0 && textLong.shown === BLANK && drives(textLong, BLANK), 'a text that lands later than a press would wait moves nothing: the person goes on typing, the report is used up as for a tab they chose, and the journal says why', textLong);
  ok(textLongWaits.during === 'tab_moving', 'RED (no bound): every input of theirs is refused until it has landed', textLongWaits);
  ok(held.down === 'forwarded' && held.early === 0 && held.up === 'forwarded' && held.on === BLANK && held.since >= 295 && held.follows.join() === OTHER && drives(held, OTHER) && held.after === 'forwarded', 'A MOUSE BUTTON THEY HOLD is waited for: the drag ends on the page it began on, lands, and then the view goes with the agent', held);
  ok(heldUnread.early === 1 && heldUnread.on === OTHER, 'RED (the button not read): the tab changes in the middle of the drag', heldUnread);
  ok(heldLong.up === 'forwarded' && heldLong.said === 1 && heldLong.follows.length === 0 && heldLong.shown === BLANK && heldLong.after === 'forwarded', '…no longer than a press would wait: then the report is used up, and the view stays on their page', heldLong);
  ok(heldNoEnd.follows.join() === OTHER, 'RED (no bound): the view leaves whenever they let go, however old the report is', heldNoEnd);
  const tied = (r) => r.came.after === 'tab_switched' && !!r.came.anchor && r.came.anchor.switched, goes = (r) => r.came.after === 'forwarded' && drives({ anchor: r.came.anchor }, OTHER);
  const { paste, pasteWaits, mediated, mediatedWaits, quicker, quickerText, quickerUnseen, tooLate, tooLateTied, heldNamed, heldNamedTied, textLongTied, namedFirst, namedFirstTied, doorWaits, doorWaitsTied, deadLook, deadLookLost } = R;
  ok(paste.begun === 2 && paste.refused.length === 0 && paste.follows.join() === WORK && drives(paste, WORK), 'A PRESS AFTER A LONG PASTE waits for its landing and no longer: 4 500 characters, handed back, and three and a half seconds later Take over goes to the page the request names', paste);
  ok(pasteWaits.begun === 1 && pasteWaits.refused.join() === 'agent_tab_unreached:input', 'RED (each piece counted at its receipt\'s 10 ms): the press is refused for a text that landed long ago', pasteWaits.refused);
  ok(mediated.refused.join() === 'agent_tab_unreached:not_movable' && mediatedWaits.refused.join() === 'agent_tab_unreached:input', 'where the browser answers each record, its answer is the landing: the press hears at once why the page is not reached; RED (counted beside the answers): it hears of an input on its way', { now: mediated.refused, red: mediatedWaits.refused });
  { let at = 0; for (let i = 0; i < 20000; i++) at = S.landedBy(at, 1000, { text: true }); const pace = (6667 * S.TEXT_LAND_MS) / 3600; // (6 667 pieces took the driver 3.6 s)
    ok(S.landedBy(0, 1000) === 1000 && S.landedBy(5000, 1000) === 5000 && S.landedBy(0, 1000, { text: true }) === 1000 + S.TEXT_LAND_MS && pace > 3 && pace < 4 && at === 1000 + S.TEXT_LAND_MAX_MS && at < 1000 + 20000 * S.TEXT_LAND_MS, 'PURE: a record lands now, a piece of a text at between three and four times the measured pace after the one before it, and never later than the ceiling, however much was pasted', { pace, at }); }
  for (const [q, what] of [[quicker, 'a key'], [quickerText, 'a long text']]) ok(q.waits && q.during === 'tab_moving' && q.before === 'tab_moving' && q.reached === 0 && q.sent.length === 0 && q.shown === OTHER && goes(q), `THE AGENT'S OWN SWITCH IS QUICKER while the view still waits for ${what} of theirs to land: the tab it reached is a landing too, no input goes there before its picture was shown`, q);
  ok(quickerUnseen.waits && quickerUnseen.before === 'forwarded' && quickerUnseen.reached > 0, 'RED (a landing read only for a move that had begun): their click goes to a page they have not been shown', quickerUnseen);
  ok(tooLate.on === 'forwarded' && tooLate.shown === OTHER && goes(tooLate) && tied(tooLateTied), 'a follow whose tab is named LATER THAN IT WAS WAITED FOR: they drove on where they were, and go along when it comes; RED (no longer wanted): every input is refused until they hand back', { now: tooLate, red: tooLateTied.came });
  ok(heldNamed.down === 'forwarded' && heldNamed.up === 'tab_moving' && heldNamed.follows.length === 0 && goes(heldNamed) && tied(heldNamedTied), 'a report that WAITS FOR THEIR BUTTON, and the browser comes to its tab by itself: they go along; RED: tied until they hand back', { now: heldNamed, red: heldNamedTied.came });
  ok(goes(textLong) && tied(textLongTied), '…and so for a report that a long text had used up; RED: tied', { now: textLong.came, red: textLongTied.came });
  const { failsCame, failsCameTied, fixedCame, fixedCameTied, watchCame, watchCameTied, heldLongTied, textCame, textCameTied, answersCame, answersCameTied, handedBack, handedBackKept } = R;
  ok(goes(R.heldLong) && tied(heldLongTied), '…or a button held for too long; RED: tied', { now: R.heldLong.came, red: heldLongTied.came });
  ok(failsCame.on === 'forwarded' && failsCame.follows === 1 && goes(failsCame) && tied(failsCameTied), 'THE FOLLOW\'S VERB FAILED, and the driver does the switch all the same: they drove on where they were, and go along when it comes; RED (nothing kept): tied until they hand back', { now: failsCame, red: failsCameTied.came });
  ok(fixedCame.on === 'forwarded' && fixedCame.follows === 0 && goes(fixedCame) && tied(fixedCameTied), '…and where the hub cannot move this browser at all; RED: tied', { now: fixedCame, red: fixedCameTied.came });
  ok(watchCame.on === 'forwarded' && watchCame.follows === 0 && goes(watchCame) && tied(watchCameTied), '…also for a report that came just before their press; RED: tied', { now: watchCame, red: watchCameTied.came });
  ok(textCame.follows === 0 && goes(textCame) && tied(textCameTied), 'THE WAIT FOR THAT TAB BEGINS WHERE THEIR TEXT HAS LANDED: 4 500 characters sent before the report, the switch six and a half seconds after it; RED (from the report on): tied', { now: textCame, red: textCameTied.came });
  ok(answersCame.follows === 0 && goes(answersCame) && tied(answersCameTied), '…and so where the browser answers each piece, and is slow to; RED: tied', { now: answersCame, red: answersCameTied.came });
  ok(handedBack.kept && !handedBack.left && handedBack.begun === 2 && tied(handedBack) && handedBackKept.left && goes(handedBackKept), 'IT ENDS WITH THE TAKEOVER, as the tab they chose does: handed back and taken over again, the new takeover has no tab owed to it; RED: it outlives its takeover', { now: handedBack, red: handedBackKept });
  ok(namedFirst.tied === 'tab_switched' && namedFirst.follows.length === 0 && goes(namedFirst) && tied(namedFirstTied), '…and where the stream named the tab before its report came: refused until the hub knows whose tab it is, then they go along; RED: tied', { now: namedFirst, red: namedFirstTied.came });
  ok(doorWaits.waits && doorWaits.follows.join() === OTHER && goes(doorWaits) && doorWaitsTied.waits && tied(doorWaitsTied), 'HANDED BACK WHILE THE FOLLOW WAITS, and taken over by another door: the new takeover stands on the tab the view goes to; RED (on the one it leaves): tied', { now: doorWaits, red: doorWaitsTied });
  ok(deadLook.waits === '' && deadLook.refused.join() === 'tab_unresponsive' && deadLook.begun === 0 && deadLook.watch === OTHER && deadLook.told === OTHER && deadLookLost.refused.join() === 'tab_unresponsive' && deadLookLost.watch === '', 'a press that waited and is refused because the tab on show is dead gives them back the tab they were watching; RED: the view is left on the dead one', { now: deadLook, red: deadLookLost });
  const { chip, chipCrossed, chipRan, chipHeld, chipFails, chipEats, chipFirst, chipLate } = R;
  ok(chip.ack === WORK && chip.first.length === 0 && chip.sent.length === 0 && chip.shown === WORK && drives(chip, WORK) && chip.at === 'forwarded', 'A TAB THEY PRESS WHILE THE VIEW GOES WITH THE AGENT is their choice: the hub\'s move is dropped before it runs, and they drive the tab they pressed', chip);
  ok(chipCrossed.first.join() === OTHER, 'RED (their act not read at the last word): the hub\'s move runs beside it, and the later of the two wins', chipCrossed);
  ok(chipRan.sent.join() === OTHER && chipRan.at === 'forwarded' && chipRan.shown === WORK && drives(chipRan, WORK), '…and where that move had run already, its late answer is waited for no more', chipRan);
  ok(chipHeld.at === 'tab_moving', 'RED (still waited for): their input on the tab they chose is refused', chipHeld);
  ok(chipFails.ack === 'no_such_tab' && chipFails.first.length === 0 && chipFails.follows.join() === [OTHER, OTHER].join() && chipFails.shown === OTHER && drives(chipFails, OTHER), '…a press of a tab that is gone chooses nothing: the move that gave way to it is made after all', chipFails);
  ok(chipEats.follows.length === 1 && chipEats.shown === BLANK, 'RED (the report used up by it): the view stays behind, and nobody chose that', chipEats);
  ok(chipFirst.early === 0 && chipFirst.follows.length === 0 && chipFirst.shown === WORK && drives(chipFirst, WORK), '…and a report that comes while their act is out waits for its end', chipFirst);
  ok(chipLate.follows.length > 0, 'RED (their act not read by the judgement): the hub moves the tab under it', chipLate);
  const { fails, failsKept, failsNoCode, failsWords, runsOut, runsOutShut, passed, passedInto, overtaken, overtakenBack, quiet, quietUnasked, letGo, letGoKept } = R;
  ok(fails.told.join() === 'no_such_tab,no_such_tab' && fails.line.includes('(no_such_tab)') && fails.after === 'forwarded' && fails.mode === 'takeover' && fails.shown === BLANK && drives(fails, BLANK), 'A MOVE THAT FAILS under a person who drives: every view is told, and they go on driving the tab on show', fails);
  ok(failsKept.after === 'tab_moving', 'RED (what the move had changed not put back): their input is refused as if it were still on its way', failsKept);
  ok(failsNoCode.line.includes('(failed)') && !failsNoCode.line.includes('words of') && failsWords.line.includes('words of the browser'), 'the journal\'s line names the refusal\'s code, or «failed»; RED: the browser\'s own words, which may name anything, stand in it', { now: failsNoCode.line, red: failsWords.line });
  ok(runsOut.during === 'tab_moving' && runsOut.line.includes('(no_answer)') && runsOut.after === 'forwarded' && runsOut.shown === BLANK && drives(runsOut, BLANK), '…one that RUNS OUT (its verb answers, the stream never names the tab): refused by name while it is waited for, then a picture of the tab on show is asked, and they drive on', runsOut);
  ok(runsOutShut.after === 'tab_moving', 'RED (that end not read): their input goes on being refused, for the tab the view never came to', runsOutShut);
  ok(passed.holder && passed.during === 'tab_moving' && passed.first === 'watch-mode' && passed.after === 'forwarded' && passed.follows.join() === OTHER && drives(passed, OTHER), 'THE CONTROLS HANDED ON while the view moves: the other person\'s input waits for the new tab\'s picture as the first one\'s did, then drives it', passed);
  ok(passedInto.during === 'forwarded', 'RED (the move not read for them): their click goes to the tab that is being left', passedInto);
  ok(overtaken.sent.length === 0 && overtaken.after === 'forwarded' && overtaken.shown === OTHER && drives(overtaken, OTHER), 'a move that the agent\'s own verb was quicker than puts back only what is not so: the person drives the tab the stream came to', overtaken);
  ok(overtakenBack.after === 'tab_switched', 'RED (all of it put back): they are told that the browser moved away from them, for good', overtakenBack);
  ok(quiet.asked > 0 && quiet.seen && quietUnasked.asked === 0, 'a page that does not paint has its picture asked for as the view lands on it, by no click of theirs; RED: nothing is asked', { quiet, quietUnasked });
  ok(letGo.down === 'forwarded' && letGo.up === 'tab_switched' && letGo.held === 0 && letGo.finger === 0 && letGoKept.held === 1 && letGoKept.finger === 1, 'a mouse button, or a finger, let go where its release is refused is held no more; RED: it is read as held for good, and every later move waits for it', { letGo, letGoKept });
}

console.log('— the words');
{
  const rd = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), words = S.tabMovingReceipt().error, lw = rd('src/lib/browser-live-window.js');
  ok(lw.split(`t('${words}')`).length === 3 && ['src/lib/i18n-zh.js', 'src/lib/i18n-ja.js'].every((f) => rd(f).split(`${JSON.stringify(words)}: `).length === 2), 'PIN: the live view says the refusal in the person\'s language, for an input and for a tab\'s own button (zh and ja have it)');
  ok(lw.includes("if (m.code === 'agent_tab_unreached') { takeHere(m.why); break; }") && lw.includes("!send({ type: 'takeover', here: true })) takeLost();") && lw.includes("case 'takeover-waits': st.takeWaits = true; renderMode(); break;"), 'PIN: the page says that a Take over waits, and asks the person when its page was not reached');
  ok(lw.includes('if (st.takeWaits) { if (st.closed) st.takeWaits = false; else { takeLost(); renderMode(); } }') && lw.includes("if (st.takeWaits) { showToast(t('The view is still changing its tab.") && !/takeBtn\.disabled = [^;]*takeWaits/.test(lw), 'PIN: a Take over that waited is said lost when its connection goes; the button stays live and says why a second press does nothing');
  ok(["code === 'input' ? t('your last click or key was still on its way')", "code === 'other_page' ? t('the agent asks about another page now')"].every((x) => lw.includes(x)) && rd('src/browser-windows.js').includes(`case 'tab_moving': return t('${words}');`), 'PIN: each reason has its own words — never «the browser did not answer» for another one');
  const GONE_WATCH = 'The tab you were watching cannot be taken over from here. This view no longer shows it.';
  ok(lw.includes("m.ended === 'not_drivable'") && lw.split(`t('${GONE_WATCH}')`).length === 2 && ['src/lib/i18n-zh.js', 'src/lib/i18n-ja.js'].every((f) => rd(f).split(`${JSON.stringify(GONE_WATCH)}: `).length === 2) && lw.includes("if (st.takeWaits && m.verb === 'takeover') { st.takeWaits = false; renderMode(); }"), 'PIN: the page says in the person\'s language why the tab they were watching left the view; only the answer to a Take over ends its waiting');
  const kp = rd('src/server/browser-keeper.js'), line = kp.split('\n').find((l) => l.includes("the live view's bridge moved the session")) || '';
  ok(line.length > 0 && !/\$\{(id|targetId)\b/.test(line), 'PIN: the keeper\'s own line of the move names no tab');
  const wiring = rd('src/server/mounts-plugins-wiring.js');
  ok(wiring.includes("viewTab: (q) => (browserStream && typeof browserStream.viewTabFor === 'function' ? browserStream.viewTabFor(q) : null),"), 'PIN: the wiring hands the ask\'s route the bridge\'s own word on the tab');
}
for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 71, label: '' })) ok(verdictOf(r.pass), r.name, r.detail);
console.log(`\n${fail ? '✗' : '✓'} test-browser-take-agent-tab: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
