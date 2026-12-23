#!/usr/bin/env node
// 主开发 r15380 / r15416 — THE LIVE VIEW STOOD ON A DRIVER THAT NO LONGER SERVED. Two drivers of ONE session can stand (a command that finds
// the session's socket silent takes its files away and starts another, looking at nobody) and the older one neither ends nor closes its
// stream: the relay asked for the port once, the recorder's tap kept it for ever, so every new viewer, a takeover and the recorder stood on
// the old driver (an empty tab closed long ago, no step recorded).
// Fast, in-process: THE REAL bridge (src/server/browser-stream.js), the REAL route (src/routes/browser.js), the REAL recorder
// (src/server/browser-trace.js), the REAL keeper's two questions (tabVisibilityFor, servingPortFor) and the REAL runtime's one
// (servingPort) over STAND-INS — two stream servers for one session, the first staying open for ever, a stub keeper that answers «which
// port» and counts the asks, a stand-in CLI that counts what a call would start; no browser, no driver, no vendor call.
//   ① a new viewer: the relay moves; the viewers that stand and the tap move with it and get the new `tabs` and `url` records BEFORE a
//      frame (the new stream's first frame comes first here: held, never dropped). RED: the bridge that never asks again; the one that
//      holds no picture;
//   ② the holder of a takeover stays the holder, with the claim; a takeover is itself a fact; a tab the person chose by its chip stands; a
//      follow of the hub's in flight across the move holds nothing;
//   ③ an act in flight on the old stream is failed by name ONCE and never sent again, and so is a queued one; after the move a click, a key
//      and a paste reach no stream before the new one's first picture went out, and no clock opens that gate. RED: each;
//   ④ the same port does nothing; an ask that fails, throws, or a stream that does not open keeps the old one; facts at once make one ask;
//      a relay that ends while an ask is out or a stream is opening leaves nothing;
//   ⑤ a tab that is GONE is told from one that HANGS — in the keeper (the browser's own target list, never the error's text) and in the
//      bridge (gone asks, never «does not answer»; said as closed where the same driver still names it). RED: both;
//   ⑥ the tab an agent's verb reported that the stream does not list asks, once a tab and port; a verb the stream mirrored nothing of asks
//      once a relay. RED: an ask for every command;
//   ⑦ an ephemeral browser's relay, a helper's, the person's own and a linked holder's are judged each, and none moves another;
//   ⑧ the fenced tab verbs of a shared profile report their tab at the door that ran them (row B-1202's follow); a verb the driver ran tells
//      its end. RED: the route without the tab;
//   ⑨ THE RECORDER alone (no viewer): a step of the present driver is recorded after the move, with its own address; the steps in flight at
//      the swap end there. RED: never asked; never told;
//   ⑩ THE ASK STARTS NOTHING: one launch-free read for every kind of target, and a silent driver is left alone. RED: the opening's road;
//   ⑪ WITH ROW B-b134 (the view goes to the page the agent asked about, at a press of Take over): that page stands in the PRESENT driver's
//      browser while the view is on the replaced one's stream. The press itself asks which driver serves; the hub's move that is out goes on
//      across the swap; a tab the person was watching stays theirs; a move given up after the swap leaves no window without a picture. RED: each.
// Port 0, scratch dirs only.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import net from 'node:net';
import { createRequire } from 'node:module';
import { scratch, anchored, deadPort } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const { WebSocket, WebSocketServer } = require('ws');
const express = require('express');
const { ok, report } = checker();
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** `ms` under 4000 = a wait that may run out (a red copy's, «nothing comes»). A wait at its whole bound that nobody answered makes the run
 *  4 s slower and says nothing by itself: each is kept by its own words, and the last check of the suite is that there was none. */
const ranOut = [];
async function until(fn, ms = 4000, step = 5) { const t0 = Date.now(); for (;;) { let v; try { v = await fn(); } catch { v = false; } if (v) return v; if (Date.now() - t0 > ms) { if (ms >= 4000) ranOut.push(String(fn).slice(0, 160)); return null; } await sleep(step); } }
const parts = []; const part = (title) => { parts.push([title[0], Date.now()]); console.log('— ' + title); };
const quiet = { log() { }, warn() { }, error() { }, info() { } };
const ROOT = scratch('driver-moved');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true, mode: 0o700 });
const M = mutantCopies('driver-moved', REPO);
const closers = [];
const SB = require('../src/browser-stream.js');
const F = require('../src/browser-facts.js');
const BRIDGE = 'src/server/browser-stream.js', KEEPER = 'src/server/browser-keeper.js', ROUTE = 'src/routes/browser.js';
const BR = require('../' + BRIDGE);
const bsrc = read(BRIDGE);
/** RED (1): the bridge as it was — the port asked once, at the relay's first connection (① and ⑨ judge it) */
const DEAF = M.load(BRIDGE, anchored(bsrc, "    if (relays.get(relay.key) !== relay || !relay.upstream || !keeper || typeof keeper.servingPortFor !== 'function' || d.asking || d.next) return; // an ask (or a move) in flight answers this fact too\n", '    return;\n', 'r15380 RED (1): the port asked once'), 'never-asks');

const P1 = 'bp-0000c0f1', KA = 'bk-0000c0a1', KID = KA + '.1', HUMAN = 'hu-0000c0f1', LINKED = 'bk-0000c0b2';
const T = (n) => n.toString(16).toUpperCase().padStart(4, '0') + 'E'.repeat(28);
const OLD_TAB = T(1), NEW_TAB = T(2), THIRD = T(3);
const OLD_URL = 'about:blank', NEW_URL = 'https://work.example/now';
const pic = (tag) => Buffer.from('picture ' + tag).toString('base64');
const tabsRec = (...rows) => ({ type: 'tabs', tabs: rows.map(([targetId, url, active], i) => ({ tabId: 't' + (i + 1), targetId, title: url, url, active: !!active })) });
const frameRec = (tag) => ({ type: 'frame', data: pic(tag), metadata: { deviceWidth: 10, deviceHeight: 10 } });

/** ONE STAND-IN DRIVER's stream. At a connection: its status; then (unless `mute`) `early`'s frame, its tabs, its url, `late`'s frame. */
async function driver({ tabs, url = null, early = null, late = null, mute = false }) {
  const wss = new WebSocketServer({ port: 0, host: '127.0.0.1' });
  await new Promise((r) => wss.on('listening', r));
  const d = { port: wss.address().port, opened: 0, conns: new Set(), acts: [], say: (...recs) => { for (const ws of d.conns) for (const r of recs) ws.send(JSON.stringify(r)); }, close: () => { for (const ws of d.conns) ws.terminate(); wss.close(); } };
  wss.on('connection', (ws) => {
    d.opened++; d.conns.add(ws); ws.on('close', () => d.conns.delete(ws));
    ws.on('message', (t) => { const m = JSON.parse(String(t)); if (/^input_/.test(m.type)) d.acts.push(m); });
    const out = [{ type: 'status', connected: true }];
    if (!mute) { if (early) out.push(frameRec(early)); out.push(tabs); if (url) out.push({ type: 'url', url }); if (late) out.push(frameRec(late)); }
    for (const r of out) ws.send(JSON.stringify(r));
  });
  closers.push(d.close);
  return d;
}
const oldDriver = (o = {}) => driver({ tabs: tabsRec([OLD_TAB, OLD_URL, true]), url: OLD_URL, late: 'old', ...o });
const newDriver = (o = {}) => driver({ tabs: tabsRec([NEW_TAB, NEW_URL, true]), ...o });

/** ONE WORLD: the bridge over a stub keeper. `serve` = the port the session's CLI answers now; `past()` = the few seconds between two asks
 *  go by (the bridge's own clock is moved, nothing waits). */
async function world({ mod = BR, set = null, env = null, keeper: extra = {}, opts = {} } = {}) {
  let skew = 0;
  const w = { asks: [], journal: [], serve: 0, answer: null, follows: [] };
  const say = (x) => w.journal.push(String(x));
  const port = (how) => async (t) => { w.asks.push({ how, kind: t.kind, key: t.key || t.handle || t.holderKey || null }); return w.answer ? w.answer(t) : { ok: true, port: w.serve }; };
  const keeper = {
    setFor: () => set || { attachments: [{ profileId: P1, alias: 'work', isDefault: true, label: 'Work' }], handles: ['work'], defaultId: P1, children: [] },
    list: () => ({ profiles: [{ id: P1, label: 'Work' }] }),
    streamPortFor: port('opens'), servingPortFor: port('serving'),       // a view's OPENING, and «which driver serves it now» (a read)
    inputStateFor: () => ({ input: 'agent' }),
    takeover: ({ viewerId }) => ({ ok: true, state: { input: 'user', takenAt: Date.now(), takenBy: { viewerId, at: Date.now() } } }),
    tabOwnersFor: async () => ({ ok: true, owners: {}, mediated: false, adoptable: false }),
    agentTabFollow: async ({ targetId }) => { w.follows.push(targetId); return { ok: true, targetId }; },
    ...extra,
  };
  const sess = { _browserKey: KA, webuiId: 'sess-a', agentToken: 'vsst_' + 'a'.repeat(24), name: 'Fix login', ...(env ? { _browserEnv: env } : {}) };
  w.active = new Map([['sess-a', sess]]); w.sess = sess; w.keeper = keeper;
  w.br = mod.create({ keeper, activeSessions: w.active, requestAuthed: () => true, log: { log: say, warn: say }, now: () => Date.now() + skew, ...opts });
  const hs = http.createServer(); hs.on('upgrade', (req, sock, head) => w.br.handleUpgrade(req, sock, head));
  await new Promise((r) => hs.listen(0, '127.0.0.1', r));
  const base = `ws://127.0.0.1:${hs.address().port}${SB.STREAM_PATH}?`;
  w.past = () => { skew += 60000; }; w.now = () => Date.now() + skew;
  w.relay = (i = 0) => [...w.br._relays.values()][i] || null;
  w.view = async (query = 'session=sess-a') => {
    const ws = new WebSocket(base + query, { headers: { Origin: `http://127.0.0.1:${hs.address().port}` } }), v = { ws, got: [], id: null };
    ws.on('message', (d) => { try { v.got.push(JSON.parse(String(d))); } catch { /* binary */ } });
    await new Promise((r, e) => { ws.on('open', r); ws.on('error', e); });
    const hello = await until(() => v.got.some((m) => m.type === 'viewers') && v.got.find((m) => m.type === 'hello')); // `viewers` = the last word of the attach: its ask is judged in the same step
    v.id = hello ? hello.you : null;
    v.send = (o) => ws.send(JSON.stringify(o));
    v.receipts = () => v.got.filter((m) => m.type === 'input-receipt');
    return v;
  };
  /** the fact's ask is answered and any stream it opened has opened or failed */
  w.settled = (n, ms) => until(() => { const r = w.relay(); return w.asks.length >= n && (!r || (!r.driver.asking && !r.driver.next)); }, ms);
  w.end = () => { try { w.br.shutdown?.(); } catch { /* ended */ } hs.closeAllConnections?.(); hs.close(); };
  closers.push(w.end);
  return w;
}
const at = (got, f, from = 0) => got.findIndex((m, i) => i >= from && f(m));
const isTab = (id) => (m) => m.type === 'tabs' && m.tabs.some((t) => t.targetId === id && t.active);
const isUrl = (u) => (m) => m.type === 'url' && m.url === u;
const isPic = (tag) => (m) => m.type === 'frame' && m.data === pic(tag);
/** the new driver's tab, then its address, then a picture — and no picture between them */
const inOrder = (got, tag, from = 0) => { const t = at(got, isTab(NEW_TAB), from), u = at(got, isUrl(NEW_URL), from), f = at(got, isPic(tag), from); return t >= 0 && u > t && f > u && !got.slice(t, f).some((m) => m.type === 'frame'); };
const click = (rid) => ({ type: 'input_mouse', eventType: 'mousePressed', x: 3, y: 4, button: 'left', clickCount: 1, rid });

// ═══ ① A NEW VIEWER ═══════════════════════════════════════════════════════════
part('① a new viewer: the relay moves, and who stands on it moves with it');
async function newViewer(mod, { url = NEW_URL } = {}) {
  const O = await oldDriver(), N = await newDriver({ url, early: 'new' });
  const w = await world({ mod }); w.serve = O.port;
  const tap = []; await w.br.tap('sess-a', P1, (m) => tap.push(m));
  const v1 = await w.view();
  await until(() => v1.got.some(isPic('old')) && tap.some(isPic('old')));
  const r0 = w.relay(), asks0 = w.asks.length;
  w.serve = N.port;                                            // the driver was started anew; the old one stays, its stream open
  const v2 = await w.view(); const inGap = w.asks.length - asks0;
  w.past();
  const m1 = v1.got.length, m2 = v2.got.length, mt = tap.length;
  const v3 = await w.view();
  await w.settled(asks0 + 1, mod === DEAF ? 100 : 4000);        // the copy that never asks: nothing to wait for
  await until(() => [v1, v2, v3].every((v) => v.got.some(isPic('new'))) && tap.some(isPic('new')), mod === BR ? 4000 : 250);
  const r = w.relay();
  const out = { asks0, inGap, asks: w.asks.length - asks0, v1: inOrder(v1.got, 'new', m1), v2: inOrder(v2.got, 'new', m2), v3: inOrder(v3.got, 'new'), tap: inOrder(tap, 'new', mt), same: r === r0 && w.br._relays.size === 1, viewers: r.viewers.size, taps: r.taps.size, port: r.port === N.port, oldLeft: !!(await until(() => O.conns.size === 0, mod === BR ? 4000 : 50)), opened: N.opened, said: w.journal.filter((l) => /another driver serves this session/.test(l)).length };
  if (out.port) { const n = v1.got.length; N.say(frameRec('next')); out.next = !!(await until(() => v1.got.slice(n).some(isPic('next')) && tap.some(isPic('next')))); }
  w.end(); O.close(); N.close();
  return out;
}
{
  const g = await newViewer(BR);
  ok(g.asks0 === 1 && g.inGap === 0, 'the port is asked once for a relay; a second viewer inside the same few seconds asks nothing', g);
  ok(g.asks === 1 && g.port && g.opened === 1 && g.said === 1, 'a viewer that joins later asks ONCE — another port: the relay stands on the present driver, one line in the journal', g);
  ok(g.v3 && g.v1 && g.v2, 'the new viewer AND both that stood on it get the present driver\'s tabs, then its url, then its picture — the picture came first on the wire: held, never dropped', g);
  ok(g.tap === true, '…and so does the tap (the recorder\'s seam), in the same order', g);
  ok(g.same && g.viewers === 3 && g.taps === 1, 'it is the SAME relay: its three viewers and its tap are kept', g);
  ok(g.oldLeft && g.next === true, 'the old driver\'s stream is let go (it stays open on its side), and the present one\'s next picture reaches viewers and tap', g);
  const u = await newViewer(BR, { url: null });
  ok(u.v1 && u.v3 && u.tap, 'a driver that says no `url` of its own at a connection: the address of its active tab is said, before the picture', u);
  const deaf = await newViewer(DEAF);
  ok(deaf.asks === 0 && !deaf.port && !deaf.v3 && !deaf.v1 && !deaf.tap && !deaf.oldLeft, 'RED (the port asked once, as it was): the new viewer, the standing ones and the tap all stay on the replaced driver', deaf);
  const loose = await newViewer(M.load(BRIDGE, anchored(bsrc, '    if (relay.moved && movedHolds(relay, cls, msg, d)) return;', '', 'r15380 RED: no picture held'), 'holds-nothing'));
  ok(loose.port && !loose.v1 && !loose.tap, 'RED (no picture held): the new tab\'s picture reaches a viewer and the tap before anything says which tab it is', loose);
}

// ═══ ② THE HOLDER ═════════════════════════════════════════════════════════════
// THE LEGS THAT WAIT ON THE PRODUCT'S OWN CLOCKS (a fresh picture's second, a step's after picture) run in worlds of their own beside other sections; judged in theirs
const still = stillPages();                                   // ③'s
const meets = meetings();                                     // ⑪'s
part('② a takeover: its holder stays the holder; a takeover is itself a fact');
{
  const O = await oldDriver(), N = await newDriver({ late: 'new' });
  const w = await world(); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  v1.send({ type: 'takeover' }); await until(() => v1.got.some((m) => m.type === 'mode-ack'));
  const r = w.relay(); r.fitClaim = v1.id;                     // planted: «Fit here» was pressed in that view
  w.past(); w.serve = N.port; const n = v1.got.length;
  await w.view(); await w.settled(2); await until(() => v1.got.slice(n).some(isPic('new')));
  ok(r.port === N.port && r.mode === 'takeover' && r.holder === v1.id && r.fitClaim === v1.id && !v1.got.slice(n).some((m) => m.type === 'mode'), 'the relay moved under a takeover: the same holder, the same claim on the page\'s size, nothing said of the controls', { mode: r.mode, holder: r.holder, v1: v1.id, claim: r.fitClaim });
  v1.send(click(1)); await until(() => v1.receipts().length > 0);
  ok(v1.receipts()[0].ok === true && N.acts.length === 1 && O.acts.length === 0, 'the holder\'s next click lands on the present driver\'s tab, once, and on the old one never', { rec: v1.receipts(), n: N.acts.length, o: O.acts.length });
  w.end(); O.close(); N.close();
}
{
  const O = await oldDriver(), N = await newDriver({ late: 'new' });
  const w = await world(); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  w.past(); w.serve = N.port;
  v1.send({ type: 'takeover' }); await w.settled(2); await until(() => v1.got.some(isPic('new')));
  const r = w.relay(); v1.send(click(1)); await until(() => v1.receipts().length > 0);
  ok(w.asks.length === 2 && r.port === N.port && r.holder === v1.id && v1.receipts()[0].ok === true && N.acts.length === 1, 'a takeover asks too: the view moves under it and the click lands on the present driver', { asks: w.asks.length, rec: v1.receipts() });
  w.end(); O.close(); N.close();
}
{
  const O = await oldDriver(), N = await newDriver({ late: 'new' });
  const w = await world({ keeper: { takeover: () => ({ ok: false, code: 'held', error: 'held elsewhere' }) } }); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  w.past(); w.serve = N.port;
  v1.send({ type: 'takeover' }); await w.settled(2);
  ok(v1.got.some((m) => m.type === 'refused' && m.code === 'held') && !!(await until(() => v1.got.some(isPic('new')))), 'a takeover that is refused asks as well (the tab it was refused on may be a replaced driver\'s): the refusal is said, the view moves', { asks: w.asks.length });
  w.end(); O.close(); N.close();
}
{
  // THE REAL CHIP ROAD: the person presses a tab's chip while driving, the view moves, then they press the new driver's tab
  const O = await oldDriver(), N = await newDriver({ late: 'new' }), pressed = [];
  const w = await world({ keeper: { userTabAct: async ({ targetId }) => { pressed.push(targetId); return { ok: true, switchedTo: targetId }; } } }); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  v1.send({ type: 'takeover' }); await until(() => v1.got.some((m) => m.type === 'mode-ack'));
  const chip = async (id, rid) => { v1.send({ type: 'tab-act', act: 'switch', targetId: id, rid }); await until(() => v1.got.some((m) => m.type === 'tab-ack' && m.rid === rid)); };
  await chip(OLD_TAB, 1);
  w.past(); w.serve = N.port; await w.view(); await w.settled(2); await until(() => v1.got.some(isPic('new')));
  v1.send(click(2)); await until(() => v1.receipts().length > 0); const far = v1.receipts()[0];
  await chip(NEW_TAB, 3); v1.send(click(4)); await until(() => v1.receipts().length > 1 && N.acts.length > 0);
  ok(pressed.join() === [OLD_TAB, NEW_TAB].join() && far.ok === false && far.code === 'tab_switched' && v1.receipts()[1].ok === true && N.acts.length === 1, 'the tab the person CHOSE by its chip stands across a move: on the present driver\'s other tab a click is refused by its name (tab_switched); they press that tab\'s chip and the next click lands, once', { pressed, rec: v1.receipts() });
  w.end(); O.close(); N.close();
}
{
  // A FOLLOW IN FLIGHT: the hub's own move of the session (row B-1202) was out as the view moved, and fails after it; then the browser goes to a third tab by itself
  const inFlight = async (mod) => {
  const O = await oldDriver(), N = await newDriver({ late: 'new' }); let answer = null;
  const w = await world({ mod, opts: { driverListMs: 20 }, keeper: { agentTabFollow: () => new Promise((r) => { answer = r; }) } }); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  v1.send({ type: 'takeover' }); await until(() => v1.got.some((m) => m.type === 'mode-ack'));
  w.past(); w.serve = N.port; w.br.noteAgentTab({ sessionId: 'sess-a', browserKey: KA, profileId: P1, targetId: NEW_TAB });
  await until(() => !!answer); await until(() => v1.got.some(isPic('new')));
  const r = w.relay(), under = r.following; answer({ ok: false, code: 'stand-in' }); await until(() => !r.following);
  v1.send(click(1)); await until(() => v1.receipts().length > 0 && N.acts.length > 0);
  const out = { under, moved: r.port === N.port, anchor: r.anchor, followTo: r.followTo, first: v1.receipts()[0], landed: N.acts.length };
  w.past(); N.say(tabsRec([NEW_TAB, NEW_URL, false], [THIRD, 'https://third.example/', true])); await until(() => r.activeTarget === THIRD);
  v1.send(click(2)); await until(() => v1.receipts().length > 1); Object.assign(out, { third: v1.receipts()[1], acts: N.acts.length });
  w.end(); O.close(); N.close(); return out;
  };
  const g = await inFlight(BR), red = await inFlight(M.load(BRIDGE, anchored(bsrc, 'S.takeoverAnchor(relay.following ? relay.following.want : null, now()); // (a move', 'S.takeoverAnchor(null, now()); // (a move', 'RED: the swap forgets the tab the move goes to'), 'anchor-forgotten'));
  ok(g.under && g.moved && g.anchor && g.anchor.target === NEW_TAB && g.followTo === null && g.first.ok === true && g.landed === 1, 'a follow in flight across the move, failed after it: the old driver\'s tab is not put back under the takeover, the new picture is not held, the click lands', g);
  ok(g.third.ok === false && g.third.code === 'tab_switched' && g.acts === 1, '…and when the browser then goes to a third tab by itself, a click there is refused by its name: the takeover holds the tab the person was shown', { third: g.third, acts: g.acts });
  ok(red.moved && red.anchor && red.anchor.target === null && red.third.ok === true && red.acts === 2, 'RED (the swap forgets the tab the move goes to): the click lands on a tab nobody took over', red);
}

// ═══ ③ AN ACT IN FLIGHT, AND NOTHING DRIVEN UNSEEN ════════════════════════════
part('③ an act in flight is failed by name, once; after the move nothing is driven before its first picture went out');
const release = (rid) => ({ ...click(rid), eventType: 'mouseReleased' });
async function inFlight(mod) {
  const O = await oldDriver(), N = await newDriver({ mute: true });
  const credits = [];
  const w = await world({ mod, opts: { inputWindow: 1 }, keeper: { creditUserInput: () => new Promise((r) => credits.push(r)) } }); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  v1.send({ type: 'takeover' }); await until(() => v1.got.some((m) => m.type === 'mode-ack'));
  v1.send(click(1)); v1.send(click(2)); await until(() => O.acts.length === 1 && w.relay().inq.length === 1);
  const r = w.relay(), heldWas = r.btnDown.size;                 // the button is down as the view moves
  w.past(); w.serve = N.port; await w.view(); await w.settled(2); await until(() => N.conns.size === 1);
  const held = r.btnDown.size, answered = (rid) => until(() => v1.receipts().some((m) => m.rid === rid), mod === BR ? 4000 : 250);
  v1.send(release(3)); await answered(3);
  const between = v1.receipts().map((m) => [m.rid, m.ok, m.code]), landed = N.acts.length;
  N.say(tabsRec([NEW_TAB, NEW_URL, true])); await until(() => r.activeTarget === NEW_TAB && !r.moved);
  credits[0]({ ok: true });                                     // the old browser answers after all: nobody is told twice
  // the present driver has NAMED its tab and sent no picture: the window still shows the old one
  v1.send(click(4)); v1.send({ type: 'input_keyboard', eventType: 'keyDown', key: 'a', code: 'KeyA', text: 'a', rid: 5 }); v1.send({ type: 'input_text', text: 'pasted', rid: 6 });
  await until(() => v1.receipts().length >= 6, mod === BR ? 4000 : 250);
  const unseen = v1.receipts().filter((m) => m.rid >= 4).map((m) => [m.rid, m.ok, m.code]), landedUnseen = N.acts.length;
  N.say(frameRec('new')); await until(() => v1.got.some(isPic('new')));
  v1.send(click(7)); await until(() => N.acts.length > landedUnseen, mod === BR ? 4000 : 250); for (const c of credits.slice(1)) c({ ok: true });
  await answered(7);
  const out = { between, landed, unseen, landedUnseen, heldWas, held, last: v1.receipts().filter((m) => m.rid === 7 || m.rid === 1).map((m) => [m.rid, m.ok, m.code]), n: N.acts.length, o: O.acts.length };
  w.end(); O.close(); N.close();
  return out;
}
{
  const g = await inFlight(BR), is = (list, rid, code) => list.filter((x) => x[0] === rid && x[1] === false && x[2] === code).length === 1;
  ok(is(g.between, 1, 'upstream_gone') && is(g.between, 2, 'upstream_gone') && g.o === 1 && g.landed === 0, 'the click written to the old stream and the one waiting behind it are failed `upstream_gone`, and the present driver is sent neither', g);
  ok(g.heldWas === 1 && g.held === 0 && is(g.between, 3, 'moved_unseen'), 'a button held at the swap is let go of, and its release reaches no driver', g);
  ok([4, 5, 6].every((rid) => is(g.unseen, rid, 'moved_unseen')) && g.landedUnseen === 0, 'THE GATE: the tab is named and no picture of it went out — a click, a key and a paste are refused by name and reach no stream', g);
  ok(g.last.length === 2 && g.last[0][0] === 1 && g.last[1][0] === 7 && g.last[1][1] === true && g.n === 1, 'its picture went out: the next click lands on the present driver, once; the old browser\'s late answer says nothing a second time', g);
  const red = await inFlight(M.load(BRIDGE, anchored(bsrc, "    for (const settle of [...relay.flying]) settle({ ok: false, code: 'upstream_gone', error: err });\n", '', 'r15380 RED: an act in flight not failed'), 'in-flight-kept'));
  ok(!red.between.some((x) => x[0] === 1), 'RED (the acts in flight left to themselves): the click on the old stream is answered by nobody when the view moves', red);
  const early = await inFlight(M.load(BRIDGE, anchored(bsrc, 'if (v.forward && unseenBy(relay, viewer)) {', 'if (v.forward && relay.moved && !relay.moved.tabs) {', 'r15416 RED (a): the gate opens at the tabs record'), 'opens-at-tabs'));
  ok(early.landedUnseen > 0, 'RED (the gate opened at the `tabs` record, as it was): the person\'s click lands on a tab their window does not show', early);
}
/** WHAT OPENS IT, AND WHAT DOES NOT: the hold's bound passes over a stream that names no tab; a fresh picture and a page reading begun before the move */
{
  const fresh = [], reads = [], later = (list) => (_t, o) => new Promise((r) => list.push({ target: o.targetId, r }));
  const O = await oldDriver(), N = await newDriver({ mute: true });
  const w = await world({ opts: { driverHoldMs: 60 }, keeper: { freshFrameFor: later(fresh), viewportFor: later(reads) } }); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  v1.send({ type: 'takeover' }); await until(() => v1.got.some((m) => m.type === 'mode-ack') && reads.length > 0);
  v1.send({ type: 'refresh' }); await until(() => fresh.length === 1);
  w.past(); w.serve = N.port; await w.view(); await w.settled(2); const r = w.relay(); await until(() => r.port === N.port && !r.moved);
  const press = async (rid) => { v1.send(click(rid)); await until(() => v1.receipts().some((m) => m.rid === rid)); return (v1.receipts().find((m) => m.rid === rid) || {}).code || 'landed'; };
  const bound = await press(1);
  ok(bound === 'moved_unseen' && N.acts.length === 0 && fresh.length === 1, 'the hold\'s bound passed and the new stream named no tab and sent no picture: NO CLOCK opens the gate, and no picture is asked of a tab nobody named', { bound, fresh: fresh.length });
  const old = { ok: true, data: pic('fresh of the old tab'), clientWidth: 10, clientHeight: 10, targetId: OLD_TAB }; fresh[0].r(old); for (const x of reads.splice(0)) x.r({ ok: true, clientWidth: 777, clientHeight: 555 });
  await until(() => !r.freshBusy && !r.vp.busy);                // both answers were judged (the page's size is read again with the new stream's first picture)
  ok(!v1.got.some(isPic('fresh of the old tab')) && r.lastFrame === null && (!r.viewport || r.viewport.clientWidth !== 777) && await press(2) === 'moved_unseen', 'a fresh picture and a page reading BEGUN BEFORE the move are the old tab\'s: neither is shown nor kept, the gate stays shut', { viewport: r.viewport });
  N.say(tabsRec([NEW_TAB, NEW_URL, true])); await until(() => r.activeTarget === NEW_TAB);
  const ask = async (n) => { w.past(); v1.send({ type: 'refresh' }); await until(() => fresh.length === n); return fresh[n - 1]; };
  const f2 = await ask(2); f2.r({ ...old, data: pic('another tab'), targetId: THIRD }); await until(() => !r.freshBusy);
  ok(f2.target === NEW_TAB && !v1.got.some(isPic('another tab')) && await press(3) === 'moved_unseen', 'a fresh picture that turns out to be ANOTHER tab\'s (the read falls back where the tab is not there) is not shown and opens nothing', { target: f2.target });
  const f3 = await ask(3); f3.r({ ...old, data: pic('fresh of the new tab'), targetId: NEW_TAB }); await until(() => v1.got.some(isPic('fresh of the new tab')));
  ok(await press(4) === 'landed' && !!(await until(() => N.acts.length === 1)), 'a fresh picture OF THE NEW TAB went out: the gate is open, the click lands once', { n: N.acts.length });
  w.end(); O.close(); N.close();
}
{
  // the picture came before the tab was named, and is held: a viewer that joins meanwhile is shown nothing of the old driver
  const O = await oldDriver(), N = await newDriver({ mute: true });
  const w = await world(); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  w.past(); w.serve = N.port; await w.view(); await w.settled(2); await until(() => N.conns.size === 1);
  const n = v1.got.length; N.say(frameRec('new')); await until(() => w.relay().moved && w.relay().moved.frame);
  const v3 = await w.view(); const early = [v1.got.slice(n), v3.got].some((g) => g.some((m) => m.type === 'frame' || m.type === 'tabs' || m.type === 'url'));
  N.say(tabsRec([NEW_TAB, NEW_URL, true]), { type: 'url', url: NEW_URL }); await until(() => v3.got.some(isPic('new')) && v1.got.some(isPic('new')));
  ok(!early && inOrder(v3.got, 'new') && inOrder(v1.got, 'new', n) && !v3.got.some(isPic('old')), 'a viewer that joins while the first picture is held gets no picture, no tab and no address of the old driver; then the new tab, its address, its picture', { early, v3: v3.got.map((m) => m.type) });
  w.end(); O.close(); N.close();
}
{
  // the hold's bound with a picture held: a stream that never names its tab still shows what it sends
  const O = await oldDriver(), N = await newDriver({ mute: true });
  const w = await world({ opts: { driverHoldMs: 120 } }); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  w.past(); w.serve = N.port; await w.view(); await w.settled(2); await until(() => N.conns.size === 1); N.say(frameRec('new'));
  await until(() => v1.got.some(isPic('new')));
  ok(!w.relay().moved && v1.got.some(isPic('new')) && !v1.got.some(isTab(NEW_TAB)), 'a stream that never names its tab: the held picture goes out at the bound, never lost', { moved: !!w.relay().moved });
  w.end(); O.close(); N.close();
}

/** A PERSON BEFORE A SHUT GATE ON A STILL PAGE (r15455): the new stream sends no picture that goes out — the hub asks the page for ONE, of a tab the stream
 *  named by its id. `named` = the hold ended with no tab, named later; `follow` = its first picture was held for a follow that then failed; `address` = its
 *  row carries an address and no id: nothing is asked, by no road. */
async function stillPage(mod, how) {
  const asked = [], O = await oldDriver({ tabs: tabsRec([OLD_TAB, OLD_URL, true], [THIRD, 'https://third.example/', false]) }), N = await newDriver({ mute: true });
  let fail = null;
  const w = await world({ mod, opts: { driverHoldMs: 60 }, keeper: {
    freshFrameFor: async (_t, o) => { asked.push(o.targetId); return { ok: true, data: pic('asked for'), clientWidth: 10, clientHeight: 10, targetId: o.targetId || THIRD }; },
    agentTabFollow: () => new Promise((r) => { fail = () => r({ ok: false, code: 'stand_in' }); }) } }); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old'))); v1.send({ type: 'takeover' }); await until(() => v1.got.some((m) => m.type === 'mode-ack'));
  const r = w.relay(), press = async (rid) => { v1.send(click(rid)); await until(() => v1.receipts().some((m) => m.rid === rid)); return (v1.receipts().find((m) => m.rid === rid) || {}).code || 'landed'; };
  w.past();
  if (how === 'follow') { w.br.noteAgentTab({ browserKey: KA, profileId: P1, targetId: THIRD }); await until(() => fail); }
  w.serve = N.port; await w.view(); await until(() => r.port === N.port && N.conns.size === 1);
  if (how === 'follow') { N.say(tabsRec([NEW_TAB, NEW_URL, true]), { type: 'url', url: NEW_URL }, frameRec('held')); await until(() => r.stats.followHeld === 1 && !r.moved); }
  else await until(() => !r.moved);
  const shut = await press(1), before = asked.length;
  if (how === 'follow') fail();
  if (how === 'named') N.say(tabsRec([NEW_TAB, NEW_URL, true]));
  if (how === 'address') { N.say({ type: 'tabs', tabs: [{ tabId: 't1', title: 'now', url: NEW_URL, active: true }] }); await until(() => r.activeUrl === NEW_URL); v1.send({ type: 'refresh' }); await until(() => asked.length > 0, mod === BR ? 40 : 4000); }
  await until(() => v1.got.some(isPic('asked for')), how === 'address' ? (mod === BR ? 40 : 4000) : mod === BR ? 6000 : 1300);
  const p2 = await press(2); // after the refresh on the same socket: what it would have asked is asked by now
  const out = { shut, before, asked: asked.slice(), seen: v1.got.some(isPic('asked for')), held: v1.got.some(isPic('held')), press: p2 }; out.landed = !!(await until(() => N.acts.length > 0, out.press === 'landed' ? 4000 : 20));
  if (how === 'address') { N.say(frameRec('its own')); await until(() => v1.got.some(isPic('its own'))); out.own = await press(3); }
  w.end(); O.close(); N.close();
  return out;
}
function stillPages() {
  const nobody = M.load(BRIDGE, anchored(bsrc, '  function freshOwed(relay) { ', '  function freshOwed(relay) { if (relay) return; ', 'r15455 RED (1) (2): a picture owed and asked by nobody'), 'owed-by-nobody');
  const loose = M.load(BRIDGE, anchored(anchored(bsrc, '    if (relay.moves && !relay.activeTarget) return;', '    if (relay.moves && !relay.activeTarget && !relay.activeUrl) return;', 'r15455 RED (3): an address is enough to ask'),
    "if ((relay.moves || (relay.driver.gone && relay.activeTarget)) && String(r.targetId || '')", "if (relay.moves && r.targetId && relay.activeTarget && String(r.targetId || '')", 'r15455 RED (3): both ids needed to compare'), 'address-is-enough');
  return Promise.all([stillPage(BR, 'named'), stillPage(BR, 'follow'), stillPage(BR, 'address'), stillPage(nobody, 'named'), stillPage(nobody, 'follow'), stillPage(loose, 'address')]);
}
{
  const [named, follow, address, namedRed, followRed, addressRed] = await still;
  const opened = (x) => x.shut !== 'landed' && x.before === 0 && x.asked.join() === NEW_TAB && x.seen && x.press === 'landed' && x.landed, stuck = (x) => x.asked.length === 0 && !x.seen && x.press === 'moved_unseen' && !x.landed;
  ok(opened(named), 'the hold ended with NO TAB NAMED, and the stream names it later on a still page: one fresh picture is asked, of that tab, it goes out, and the next click lands', named);
  ok(opened(follow) && !follow.held, 'a FOLLOW in flight across the swap that then fails: the new stream\'s first picture was held for it and dropped — one fresh picture of the tab on show is asked, and the next click lands', follow);
  ok(stuck(address) && address.own === 'landed', 'a new stream whose row carries an ADDRESS AND NO ID (an old release): no picture is asked by any road, the click is refused; its own picture opens the gate', address);
  ok(stuck(namedRed) && stuck(followRed), 'RED (a picture owed, asked by nobody): both persons stand before a shut gate', { namedRed, followRed });
  ok(addressRed.seen && addressRed.press === 'landed', 'RED (an address is enough): another tab\'s picture is shown as this one\'s and the click lands unseen', addressRed);
}

// ═══ ④ WHAT DOES NOT MOVE ═════════════════════════════════════════════════════
const records = Promise.all([recorded(BR, 'green'), recorded(DEAF, 'red')]);   // ⑨'s, beside this section and the next
part('④ the same port does nothing; a failed ask keeps the old one; facts at once make one ask');
{
  const O = await oldDriver(), N = await newDriver({ late: 'new' });
  const w = await world(); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old'))); await until(() => v1.got.some((m) => m.type === 'tab-owners')); // whose each tab is: the bridge says it a moment after the first list — not counted below
  const r = w.relay();
  const joins = async (n) => { w.past(); const from = v1.got.length, j0 = w.journal.length; await w.view(); await w.settled(n); await until(() => v1.got.slice(from).some((m) => m.type === 'viewers')); return { said: [...new Set(v1.got.slice(from).map((m) => m.type))], port: r.port === O.port, stands: O.conns.size === 1 && O.opened === 1, moves: r.moves, journal: w.journal.slice(j0) }; };
  const still = (x) => x.port && x.stands && x.moves === 0 && x.said.join() === 'viewers';
  const same = await joins(2);
  ok(still(same) && same.journal.length === 0, 'the same port again: the socket stands, nothing is said to a viewer, nothing in the journal', same);
  w.answer = () => ({ ok: false, code: 'stream_unavailable', error: 'the CLI did not answer' }); const refused = await joins(3);
  w.answer = () => { throw new Error('the CLI could not be started'); }; const threw = await joins(4);
  ok(still(refused) && still(threw) && refused.journal.length === 1 && threw.journal.length === 1, 'an ask that is refused, or that throws: the present stream stays, one line in the journal, nothing said to a viewer', { refused, threw });
  const dead = await deadPort(); w.answer = () => ({ ok: true, port: dead }); const shut = await joins(5);
  ok(still(shut) && shut.journal.some((l) => /its stream did not open/.test(l)), 'another port whose stream does not open: the present one stays, said in the journal', shut);
  // three viewers and a takeover while ONE ask is out
  let let1 = null; w.answer = () => new Promise((res) => { let1 = () => res({ ok: true, port: N.port }); });
  w.past(); const a0 = w.asks.length;
  await w.view(); await w.view(); v1.send({ type: 'takeover' }); await until(() => v1.got.some((m) => m.type === 'mode-ack')); w.br.noteAgentTab({ browserKey: KA, profileId: P1, targetId: OLD_TAB });
  const out1 = w.asks.length - a0; let1(); await until(() => v1.got.some(isPic('new')));
  ok(out1 === 1 && w.asks.length - a0 === 1 && N.opened === 1 && r.moves === 1, 'two viewers and a takeover at once: ONE ask, one new stream', { out1, asks: w.asks.length - a0, opened: N.opened });
  ok(w.asks.filter((x) => x.how === 'opens').length === 1 && w.asks[0].how === 'opens', 'the question that may start a driver is asked at the view\'s opening only; every later one is the read that starts nothing', w.asks.map((x) => x.how));
  w.end(); O.close(); N.close();
}
{
  // a stream that cannot even be dialled; then one that takes the connection and never answers it, and the relay ends meanwhile
  const O = await oldDriver(), bad = await deadPort();
  const WS2 = function (url, o) { if (url.endsWith(':' + bad)) throw Object.assign(new Error('stand-in: no socket today'), { code: 'EMFILE' }); return new WebSocket(url, o); };
  const w = await world({ opts: { WebSocketImpl: WS2 } }); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  w.past(); w.serve = bad; await w.view(); await w.settled(2); const r = w.relay();
  ok(r.port === O.port && r.moves === 0 && O.conns.size === 1 && w.journal.filter((l) => /its stream did not open \(EMFILE;/.test(l)).length === 1, 'the dial itself throws: the present stream stays, one line with the code, never an error\'s message', w.journal.slice(-2));
  w.end(); O.close();
}
/** a listener that takes a connection and never answers the handshake */
async function deafPort() { const st = { conns: new Set() }; const s = net.createServer((c) => { st.conns.add(c); c.resume(); c.on('error', () => { }); c.on('close', () => st.conns.delete(c)); }); await new Promise((r) => s.listen(0, '127.0.0.1', r)); st.port = s.address().port; st.close = () => { for (const c of st.conns) c.destroy(); s.close(); }; closers.push(st.close); return st; }
{
  const O = await oldDriver(), N = await newDriver({ late: 'new' }), D = await deafPort();
  const ends = async (answer) => {
    const w = await world(); w.serve = O.port; const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
    let let1 = null; w.past(); w.answer = answer === 'ask' ? () => new Promise((res) => { let1 = () => res({ ok: true, port: N.port }); }) : () => ({ ok: true, port: D.port });
    await w.view(); await until(() => (answer === 'ask' ? !!let1 : D.conns.size === 1));
    w.active.delete('sess-a'); w.br.closeForSession('sess-a', 'the session ended');
    if (let1) let1();
    const gone = await until(() => w.br._relays.size === 0 && O.conns.size === 0 && D.conns.size === 0 && v1.ws.readyState === 3);
    await sleep(20); const out = { gone: !!gone, opened: N.opened, relays: w.br._relays.size, said: w.journal.filter((l) => /moved to it|did not open/.test(l)).length }; w.end(); return out;
  };
  const a = await ends('ask'), b = await ends('open');
  ok(a.gone && a.opened === 0 && a.said === 0, 'a relay that ends while its ask is out: the late answer opens nothing', a);
  ok(b.gone && b.relays === 0 && b.said === 0, 'a relay that ends while the next driver\'s stream is being opened: that socket is let go with it, nothing is moved', b);
  // the view's FIRST stream has not opened yet when the present driver is found
  const w = await world(); w.serve = D.port; const v1 = await w.view(); await until(() => D.conns.size === 1);
  w.past(); w.serve = N.port; await w.view(); await until(() => v1.got.some(isPic('new')));
  const st = v1.got.filter((m) => m.type === 'status').map((m) => m.state);
  ok(st.filter((x) => x === 'upstream-open').length === 1 && !st.includes('error') && inOrder(v1.got, 'new') && !!(await until(() => D.conns.size === 0)), 'the first stream never answered and the view moves: the viewer is told «open» exactly once, then the tab, its address, its picture', { states: st });
  w.end(); O.close(); N.close(); D.close();
}


// ═══ ⑤ GONE IS NOT HUNG ═══════════════════════════════════════════════════════
const swaps = swapPair();                                     // ⑨'s, beside this section and the next
part('⑤ a tab that is gone is no busy page: the keeper reads the browser\'s own list, the bridge asks');
const KENV = { PATH: path.join(ROOT, 'no-programs'), HOME: path.join(ROOT, 'home') };
/** the REAL keeper over scratch folders and no program on its PATH */
const keeperOver = (mod, tag, extra) => mod.create({ dataDir: path.join(ROOT, tag), homeDir: KENV.HOME, socketDirBase: path.join(ROOT, 'sock'), attachSocketBase: path.join(ROOT, 'sock'), env: () => KENV, serverSetting: () => undefined, liveKeys: () => new Set([KA]), log: quiet, install: false, facts: F.createBrowserFacts({ env: KENV }), ...extra });
async function keeperAnswers(mod) {
  const st = { vis: null, list: null, lists: 0 };
  const k = keeperOver(mod, 'keeper', { runtime: { ...F.createBrowserRuntime({ env: KENV }), cdpUrl: async () => ({ ok: true, url: 'ws://127.0.0.1:9/devtools/browser/stand-in' }) }, visibilityOf: async () => st.vis, readTargets: async () => { st.lists++; return st.list; } });
  const ask = async (vis, list) => { st.vis = vis; st.list = list; st.lists = 0; const r = await k.tabVisibilityFor({ ok: true, kind: 'ephemeral', sessionName: 'vs-' + KA, envPairs: ['AGENT_BROWSER_SESSION=vs-' + KA] }, OLD_TAB); return { ok: r.ok, gone: r.gone === true, error: r.error || null, visibility: r.visibility || null, lists: st.lists }; };
  const has = { ok: true, targets: [{ targetId: OLD_TAB, type: 'page', url: OLD_URL }, { targetId: NEW_TAB, type: 'page', url: NEW_URL }] }, hasNot = { ok: true, targets: [has.targets[1]] }, unread = { ok: false, error: 'stand-in: not read' };
  const no = { ok: false, error: 'Unexpected server response: 500' };
  const out = { shows: await ask({ ok: true, visibility: 'visible' }, hasNot), gone: await ask(no, hasNot), hung: await ask(no, has), unread: await ask(no, unread), silent: await ask({ ok: false, error: 'timeout' }, hasNot) };
  try { k.shutdown(); } catch { /* nothing runs */ }
  return out;
}
{
  const g = await keeperAnswers(require('../' + KEEPER));
  ok(g.shows.ok && g.shows.visibility === 'visible' && g.shows.lists === 0, 'THE KEEPER: a page that answers is asked nothing more', g.shows);
  ok(!g.gone.ok && g.gone.gone && !g.silent.ok && g.silent.gone, 'a page that did not answer and that the browser\'s own list no longer holds is `gone` — whatever the error said (a 500, a timeout)', { gone: g.gone, silent: g.silent });
  ok(!g.hung.ok && !g.hung.gone && !g.unread.gone, 'the SAME 500 from a tab the list still holds is a page that does not answer; a list that was not read says nothing', { hung: g.hung, unread: g.unread });
  const red = await keeperAnswers(M.load(KEEPER, anchored(read(KEEPER), 'return list && !TBS.pageTargets(list).some((x) => x.targetId === id) ? { ...r, ok: false, gone: true } : r;', 'return r;', 'r15380 RED (2): the list not read'), 'gone-is-hung'));
  ok(!red.gone.gone && !red.gone.ok, 'RED (the keeper as it was): the gone tab reads like a hung one', red.gone);
}
async function silentTab(mod, vis, { moved = true, answer = null, rounds = 0 } = {}) {
  const O = await oldDriver(), N = await newDriver({ late: 'new' });
  let reads = 0;
  const w = await world({ mod, keeper: { tabVisibilityFor: async () => { reads++; return vis; } }, opts: { bgTickMs: 10, bgSilenceMs: 40, bgHungMs: 120, driverAskGapMs: 80 } }); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  const r = w.relay(); w.serve = moved ? N.port : O.port; if (answer) w.answer = answer;
  const hung = () => v1.got.some((m) => m.type === 'tab-background' && m.state === 'unresponsive');
  if (rounds) for (let i = 0; i < rounds; i++) { w.past(); const n = w.asks.length; await until(() => w.asks.length > n, 120); }
  else { await until(() => v1.got.some(isPic('new')) || hung() || (!moved && w.asks.length > 1), 3000); if (!moved) await until(() => !r.driver.asking); }
  const at0 = { asks: w.asks.length, reads }; if (!moved) { w.past(); await sleep(80); }   // nothing comes: eight of the check's own ticks, a minute of its clock
  const out = { asks: w.asks.length, asksAfter: w.asks.length - at0.asks, readsAfter: reads - at0.reads, moved: r.port === N.port, hung: hung(), picture: v1.got.some(isPic('new')) };
  w.end(); O.close(); N.close();
  return out;
}
{
  const GONE = { ok: false, error: 'Unexpected server response: 500', gone: true }, HUNG = { ok: false, error: 'Unexpected server response: 500' };
  const g = await silentTab(BR, GONE);
  ok(g.moved && g.picture && g.asks === 2 && !g.hung, 'THE BRIDGE: the tab on show is gone ⇒ one ask, the view moves to the present driver, «does not answer» is never said', g);
  const s = await silentTab(BR, GONE, { moved: false });
  ok(!s.moved && s.asks === 2 && s.asksAfter === 0 && s.readsAfter === 0 && !s.hung, 'gone, and the same driver answers: asked ONCE for that tab, then neither the CLI nor the browser is asked again', s);
  const f = await silentTab(BR, GONE, { moved: false, answer: () => ({ ok: false, error: 'the CLI did not answer' }), rounds: 6 });
  ok(f.asks === 4 && f.asksAfter === 0 && !f.hung, 'gone, and the ask FAILS: asked again when it is met again, three times in all, then no more', f);
  const h = await silentTab(BR, HUNG, { moved: false });
  ok(h.hung && h.asks === 1 && !h.moved, 'a tab that hangs is still said not to answer, and asks nothing', h);
  const red = await silentTab(M.load(BRIDGE, anchored(bsrc, '      if (r && r.gone === true) { tabGone(relay, id); return; }', '', 'r15380 RED (2): gone read as hung'), 'gone-is-busy'), GONE);
  ok(red.hung && !red.moved && red.asks === 1, 'RED (gone read as hung, as it was): «does not answer» is said of a closed tab and the view stays on the replaced driver', red);
}
{
  // THE FACT IS ANSWERED AND THE VIEW STAYS: the present driver itself shows a closed tab — said once, whose picture is shown with it
  const PICT = require('../src/browser-picture.js'), said = (v) => v.got.filter((m) => m.type === 'tab-background');
  const stays = async ({ answer = null, late = 'old' } = {}) => {
    const O = await oldDriver({ late });
    const w = await world({ keeper: { tabVisibilityFor: async () => ({ ok: false, gone: true, error: 'stand-in' }) }, opts: { bgTickMs: 10, bgSilenceMs: 40, driverAskGapMs: 30 } }); w.serve = O.port;
    const v1 = await w.view(); await until(() => v1.got.some(late ? isPic(late) : isUrl(OLD_URL))); if (answer) w.answer = answer;
    const again = async (f) => until(() => { w.past(); return f(); }, 4000, 15);   // the check's own clock goes on, nothing waits
    await again(() => said(v1).length > 0); const asks = w.asks.length; let n = 0; await again(() => ++n > 4); const after = w.asks.length - asks;   // …five more minutes of its clock
    const v2 = await w.view(); await until(() => said(v2).length > 0);
    const out = { asks, after, rec: said(v1), late: said(v2) };
    O.say(tabsRec([THIRD, NEW_URL, true])); await until(() => said(v1).length > 1); out.end = said(v1)[1] || null;
    w.end(); O.close(); return out;
  };
  const same = await stays(), failed = await stays({ answer: () => ({ ok: false, code: 'driver_silent', error: 'stand-in' }) }), none = await stays({ late: null });
  const gone = (x, own) => x.rec.length === 1 && x.rec[0].state === 'gone' && x.rec[0].targetId === OLD_TAB && x.rec[0].own === own && x.rec[0].polled === false && x.late.length === 1 && x.late[0].state === 'gone';
  ok(gone(same, true) && same.asks === 2 && same.after === 0 && same.end && same.end.targetId === null && same.end.cause === 'switch', 'the same driver still names the closed tab: `gone` is said ONCE, to a late viewer too, with «its own last picture is shown»; it ends when the stream names another tab', same);
  ok(gone(failed, true) && failed.asks === 4 && failed.after === 0, '…and so it is after three asks nobody answered', { asks: failed.asks, rec: failed.rec });
  ok(gone(none, false), '…and where no picture of that tab ever came, `own` is false (the line names no picture)', none.rec);
  const X = { source: PICT.PICTURE_X, why: 'x', words: 'x', displaySession: 's' }, v = (own) => PICT.pictureForView(X, { bg: { state: 'gone', targetId: OLD_TAB, own } });
  ok(v(true).why === 'unresponsive-own' && v(false).why === 'unresponsive-none' && PICT.pictureForView(X, { bg: { state: 'gone', targetId: OLD_TAB, own: true }, driving: true }) === X, 'a watcher of a closed tab is shown its own last picture or none, never its window\'s (another tab\'s page); who drives keeps the window', { own: v(true), none: v(false) });
  const live = read('src/lib/browser-live-window.js');
  ok(live.includes("m.state === 'unresponsive' || m.state === 'gone' ? m.state : 'hidden'") && live.includes("moved_unseen: t('") && ['zh', 'ja'].every((l) => ['the view was just connected to this browser again and waits for its first picture', 'This tab was closed — its last picture is shown. This view updates as soon as another tab is opened or chosen', 'This tab was closed. This view updates as soon as another tab is opened or chosen'].every((s) => live.includes(s) && read(`src/lib/i18n-${l}.js`).includes(s))), 'the view knows both facts by their own words, in three languages', {});
}

// ═══ ⑥ WHAT AN AGENT's VERB TELLS ═════════════════════════════════════════════
part('⑥ a reported tab the stream does not list asks, once a tab; so does a verb the stream mirrored nothing of, once a relay');
/** the hub waits driverListMs for the stream's own record of a verb: a leg that needs that record IN TIME (it answers null when the record
 *  came after the wait — a loaded machine) is done again with a longer wait, never judged by a race */
async function inTime(leg) { for (const ms of [40, 250, 1500]) { const r = await leg(ms); if (r) return r; } return {}; }
async function reported({ seen = false, moved = true, tab = NEW_TAB, listed = false, twice = false, ms = 40 } = {}) {
  const O = await oldDriver(), N = await newDriver({ late: 'new' });
  const w = await world({ opts: { driverListMs: ms } }); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  w.past(); w.serve = moved ? N.port : O.port; const r = w.relay(), quiet1 = () => !r.driver.farTimer && !r.driver.asking && !r.driver.next;
  const tell = (id = tab) => w.br.noteAgentTab({ sessionId: 'sess-a', browserKey: KA, profileId: P1, targetId: id, ...(seen ? { seen: true } : {}) });
  tell(); let late = false;
  if (listed) { O.say(tabsRec([OLD_TAB, OLD_URL, false], [tab, NEW_URL, true])); await until(() => r.activeTarget === tab); late = !r.driver.farTimer; }
  if (moved) await until(() => v1.got.some(isPic('new'))); else await until(quiet1);
  const out = { asks: w.asks.length, moved: r.port === N.port, follows: w.follows.length, on: r.activeTarget };
  if (twice) {
    w.past(); tell(); await until(quiet1); out.again = w.asks.length;
    w.serve = N.port; await w.view(); await until(() => v1.got.some(isPic('new'))); out.beforeN = w.asks.length;   // a later replacement: another port
    w.past(); tell(); await until(() => w.asks.length > out.beforeN); await until(quiet1); out.onN = w.asks.length;
  }
  w.end(); O.close(); N.close();
  return late ? null : out;
}
{
  const a = await reported();
  ok(a.asks === 2 && a.moved && a.on === NEW_TAB && a.follows === 1, 'a tab verb\'s tab the stream does not list: one ask, the view moves to the driver that has it (row B-1202\'s follow judged as ever)', a);
  const s = await reported({ seen: true });
  ok(s.asks === 2 && s.moved && s.follows === 0, 'the tab a NAVIGATION ended on does the same and moves no tab of the session', s);
  const l = await reported({ moved: false, tab: OLD_TAB }), late = await inTime((ms) => reported({ moved: false, tab: THIRD, listed: true, ms }));
  ok(l.asks === 1 && late.asks === 1, 'a tab the stream lists asks nothing — nor one its next record lists', { l, late });
  const t = await reported({ moved: false, tab: THIRD, twice: true });
  ok(t.asks === 2 && t.again === 2, 'the same driver serves it: the same tab reported again asks nothing more', t);
  ok(t.beforeN === 3 && t.onN === 4, '…AT THAT PORT: after a later replacement the same tab, unlisted there, asks once again', t);
}
/** r15413 (i): a driver mirrors every command as it begins — a verb that ended and was not mirrored ran on another one */
async function unmirrored(mod) {
  const O = await oldDriver(), N = await newDriver({ late: 'new' });
  const w = await world({ mod, opts: { driverListMs: 20 } }); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  const r = w.relay(), cmd = (d, id) => { const c0 = r.cmdAt; d.say({ type: 'command', action: 'click', id, params: { action: 'click', id } }); return until(() => r.cmdAt > c0); };
  const verb = async (since, o = {}) => { const n = w.br.noteAgentVerb({ sessionId: 'sess-a', browserKey: KA, profileId: P1, since, ...o }); await until(() => !r.driver.muteTimer && !r.driver.asking && !r.driver.next); return n; };
  const out = {}, asks = () => w.asks.length;
  out.early = [await verb(r.upAt - 5), asks()];                  // begun before this stream opened: it mirrors nothing it did not see
  w.past(); let since = w.now(); w.past(); await cmd(O, 'c1'); out.mirrored = [await verb(since), asks()];
  out.other = [await verb(w.now() + 1, { browserKey: LINKED, sessionId: 'sess-b' }), asks()];
  w.past(); out.first = [await verb(w.now()), asks()];
  for (let i = 0; i < 3; i++) { w.past(); await verb(w.now()); } out.more = asks();
  w.past(); await cmd(O, 'c2'); w.past(); await verb(w.now()); out.reopened = asks();
  w.past(); await cmd(O, 'c3'); w.serve = N.port; w.past(); await verb(w.now()); await until(() => v1.got.some(isPic('new')), mod === BR ? 4000 : 200); out.moved = [r.port === N.port, asks()];
  w.end(); O.close(); N.close();
  return out;
}
{
  const u = await unmirrored(BR);
  ok(u.early[1] === 1 && u.mirrored[0] === 1 && u.mirrored[1] === 1 && u.other.join() === '0,1', 'a verb begun before the stream opened, one the stream mirrored, another conversation\'s: nothing is asked', u);
  ok(u.first.join() === '1,2' && u.more === 2, 'a verb ended and the stream mirrored nothing of it: ONE ask; the same driver answers ⇒ the next three verbs ask nothing', u);
  ok(u.reopened === 3 && u.moved.join() === 'true,4', '…until a command is mirrored again; and where another port is answered, the view moves', u);
  const red = await unmirrored(M.load(BRIDGE, anchored(bsrc, '      if (f.left <= 0) continue;\n', '', 'r15413 RED: the un-mirrored verb never closed'), 'asks-each-verb'));
  ok(red.more === 5, 'RED (the fact never closed): an ask, a child process, for every command of the agent', red);
}

// ═══ ⑦ EACH KIND OF RELAY ═════════════════════════════════════════════════════
part('⑦ an ephemeral browser\'s relay, a helper\'s, the person\'s own, a linked holder\'s');
{
  const PAIRS = ['AGENT_BROWSER_SESSION=vs-' + KA], KPAIRS = ['AGENT_BROWSER_SESSION=vs-' + KID];
  const own = { set: { attachments: [], handles: [], children: [{ handle: KID }] }, env: PAIRS, keeper: { pairsForKey: () => KPAIRS } };
  const kinds = [
    ['the session\'s own (ephemeral)', own, 'session=sess-a', 'ephemeral', 'session=sess-a&profile=' + encodeURIComponent(KID)],
    ['a helper\'s', own, 'session=sess-a&profile=' + encodeURIComponent(KID), 'child', 'session=sess-a'],
    ['the person\'s own window', { keeper: { humanTargetFor: () => SB.humanTarget({ key: HUMAN, profileId: P1, label: 'Work' }), humanAttach: () => ({ ok: true, take: true }) } }, 'browse=' + HUMAN, 'human', 'session=sess-a'],
    ['a linked holder\'s', { keeper: { holderTargetFor: () => SB.holderTarget({ holderKey: LINKED, profileId: P1, label: 'Work' }), holderLive: () => true } }, `holder=${LINKED}&profile=${P1}`, 'attachment', 'session=sess-a'],
  ];
  for (const [name, o, query, kind, beside] of kinds) {
    const O = await oldDriver(), N = await newDriver({ early: 'new' });
    const w = await world(o); w.serve = O.port;
    const v1 = await w.view(query), other = await w.view(beside); await until(() => v1.got.some(isPic('old')) && other.got.some(isPic('old')));
    w.past(); const n = w.asks.length, m = v1.got.length; w.serve = N.port;
    const v2 = await w.view(query); await w.settled(n + 1); await until(() => v2.got.some(isPic('new')) && v1.got.some(isPic('new')));
    const last = w.asks[w.asks.length - 1], r = w.relay(0), r2 = w.relay(1);
    ok(w.asks.length === n + 1 && last.kind === kind && inOrder(v1.got, 'new', m) && inOrder(v2.got, 'new') && r.port === N.port && r.viewers.size === 2, `${name}: asked for ITS OWN target, moved with both viewers, the tab named before the picture`, { last, port: r.port === N.port, v1: inOrder(v1.got, 'new', m) });
    ok(w.br._relays.size === 2 && r2.port === O.port && r2.moves === 0 && !other.got.some(isPic('new')), `…and the relay beside it (${r2.target.kind}) is not moved by that fact`, { other: r2.target.kind, port: r2.port === O.port });
    w.end(); O.close(); N.close();
  }
}

// ═══ ⑧ THE FENCED TAB VERBS ═══════════════════════════════════════════════════
part('⑧ the fenced tab verbs of a shared profile tell the view their tab at the door that ran them');
async function fenced(Rmod) {
  const O = await oldDriver(), N = await newDriver({ late: 'new' });
  const w = await world({ opts: { driverListMs: 20 } }); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  const told = [], ran = []; let verb = null;
  const k = { ...w.keeper, agentTabAct: async () => verb, profileByRef: () => ({ id: P1, label: 'Work' }), profile: () => ({ id: P1, label: 'Work' }), leasesFor: () => [{ profileId: P1 }], holderTabs: () => [{ targetId: OLD_TAB }], noteLeaseUrl() { }, audit() { } };
  Rmod.setup({ keeper: k, activeSessions: w.active, notice() { }, tasksForSession: () => [], agentTab: (q) => { told.push(q); return w.br.noteAgentTab(q); }, agentVerb: (q) => { ran.push(q); return w.br.noteAgentVerb(q); } });
  const app = express(); app.use(express.json()); app.use(Rmod.router);
  const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); closers.push(() => { srv.closeAllConnections?.(); srv.close(); });
  const post = async (p, body) => { const res = await fetch(`http://127.0.0.1:${srv.address().port}/api/agent/browser/${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + w.sess.agentToken }, body: JSON.stringify(body) }); const n = told.splice(0); return { status: res.status, told: n, ran: ran.splice(0) }; };
  const tab = async (r) => { verb = r; return post('tab', { argv: ['tab'] }); };
  const out = {
    list: await tab({ ok: true, profileId: P1, view: { tabs: [] } }), closed: await tab({ ok: true, profileId: P1, closed: { targetId: NEW_TAB } }), pass: await tab({ ok: true, passthrough: true, switched: { targetId: NEW_TAB } }), refused: await tab({ ok: false, code: 'not_your_tab', error: 'not yours', status: 403 }),
    own: await tab({ ok: true, profileId: P1, switched: { targetId: OLD_TAB } }),
    auditTab: await post('audit', { profile: P1, verb: 'tab', ok: true, tab: { switched: true, targetId: OLD_TAB } }), auditNav: await post('audit', { profile: P1, verb: 'open', ok: true, activeTab: OLD_TAB }), auditFar: await post('audit', { profile: P1, verb: 'open', ok: true, activeTab: THIRD }), auditClick: await post('audit', { profile: P1, verb: 'click', ok: true }),
    // r15413 (i): every verb the driver itself ran tells its END with the hub's own instant it began; one the hub ran, a failed one, one with no instant do not
    ran: await post('audit', { profile: P1, verb: 'click', ok: true, since: 7 }), kid: await post('audit', { profile: P1, verb: 'snapshot', ok: true, since: 7, handle: KID }), ranNot: [await post('audit', { profile: P1, verb: 'fill', ok: true, since: 7 }), await post('audit', { profile: P1, verb: 'tab', ok: true, since: 7 }), await post('audit', { profile: P1, verb: 'click', ok: false, since: 7 }), await post('audit', { profile: P1, verb: 'click', ok: true })],
  };
  w.past(); w.serve = N.port;
  out.opened = await tab({ ok: true, profileId: P1, opened: { targetId: NEW_TAB, ack: null } });
  out.moved = !!(await until(() => v1.got.some(isPic('new')), Rmod === ROUTES ? 4000 : 200));
  w.end(); srv.closeAllConnections?.(); srv.close(); O.close(); N.close();
  return out;
}
const ROUTES = require('../' + ROUTE);
{
  const g = await fenced(ROUTES);
  const one = (x, id, seen) => x.status === 200 && x.told.length === 1 && x.told[0].targetId === id && x.told[0].sessionId === 'sess-a' && x.told[0].browserKey === KA && x.told[0].profileId === P1 && !!x.told[0].seen === seen;
  ok(one(g.opened, NEW_TAB, false) && one(g.own, OLD_TAB, false), 'a fenced `tab new` and a `tab <id>` report the conversation\'s tab ONCE, with its session, key and profile', { opened: g.opened, own: g.own });
  ok(g.moved, '…and the whole road runs: the present driver\'s tab is not in the old stream\'s list, the port is asked, the view shows it', g.opened);
  ok([g.list, g.closed, g.pass, g.refused].every((x) => x.told.length === 0) && g.refused.status === 403, 'a list, a close, a refused one, and a verb the CLI runs itself report nothing here', { list: g.list, closed: g.closed, pass: g.pass, refused: g.refused });
  ok(one(g.auditTab, OLD_TAB, false) && one(g.auditNav, OLD_TAB, true) && g.auditClick.told.length === 0 && g.auditFar.status === 200 && g.auditFar.told.length === 0, 'the audit road: a tab verb\'s tab is reported as before, the tab a navigation ended on only as SEEN, any other verb\'s nothing, and neither is one that is not this conversation\'s own by the hub\'s table', { tab: g.auditTab, nav: g.auditNav, click: g.auditClick, far: g.auditFar });
  const end = (x, key) => x.ran.length === 1 && x.ran[0].since === 7 && x.ran[0].browserKey === key && x.ran[0].profileId === P1 && x.ran[0].sessionId === 'sess-a';
  ok(end(g.ran, KA) && end(g.kid, KID) && g.ranNot.every((x) => x.status === 200 && x.ran.length === 0), 'a verb the driver ran tells its end, with the instant it began (a helper\'s under its own key); a verb the hub itself ran, a failed one and one with no instant tell nothing', { ran: g.ran, kid: g.kid, not: g.ranNot });
  const rsrc = read(ROUTE), CALL = 'if (tidR && !r.passthrough && typeof ctx.agentTab === \'function\')';
  const red = await fenced(M.load(ROUTE, anchored(rsrc, CALL, 'if (false)', 'r15380 RED (3): the fenced verb reports nothing'), 'fenced-silent'));
  ok(red.opened.status === 200 && red.opened.told.length === 0 && !red.moved, 'RED (the fenced road without its report, as it was): the tab is opened, the view is told nothing and stays', red.opened);
}

// ═══ ⑨ THE RECORDER ═══════════════════════════════════════════════════════════
part('⑨ the recorder alone (no viewer): a step of the present driver is recorded after the move');
/** the REAL recorder over a world's bridge: its steps on record, and a picture's bytes */
function recorder(w, tag, mod = null) {
  const dataDir = path.join(ROOT, 'trace-' + tag), dir = path.join(dataDir, 'browser-trace', P1); fs.mkdirSync(dataDir, { recursive: true });
  const reg = { profiles: [{ id: P1, label: 'Work', provider: 'chromium', dir: path.join(ROOT, 'p1'), record: false, host: null }], leases: [], browsers: { [P1]: { state: 'ready', pid: 1 } } };
  const tk = { ...w.keeper, profile: (id) => reg.profiles.find((p) => p.id === id) || null, browserOf: (id) => reg.browsers[id] || null, leasesOn: () => [], _reg: () => reg, isEphemeral: () => false, onLease: () => () => { }, addDigest: () => () => { }, holdersFor: () => [] };
  const tr = (mod || require('../src/server/browser-trace.js')).create({ dataDir, homeDir: path.join(ROOT, 'home'), keeper: tk, bridge: w.br, serverSetting: (k) => (k === 'browser.actionTrace' ? true : undefined), broadcast() { }, log: quiet, sweepEveryMs: 0, execFileImpl: (c, a, o, cb) => setTimeout(() => cb(null, '', ''), 1) });
  return { tr, steps: () => { try { return fs.readFileSync(path.join(dir, 'index.ndjson'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } }, bytes: (f) => { try { return fs.readFileSync(path.join(dir, f.file), 'utf8'); } catch { return null; } } };
}
async function recorded(mod, tag) {
  const O = await oldDriver(), N = await newDriver({ late: 'new' });
  const w = await world({ mod, opts: { driverListMs: 20 } }); w.serve = O.port;
  const { tr, steps, bytes } = recorder(w, tag), armed = await tr.watch({ sessionId: 'sess-a', profileId: P1, browserKey: KA });
  /** one agent step as a driver mirrors it: the command, its result, a picture once the page settled */
  const step = async (d, id, tagP) => { const rec = { action: 'click', id, params: { action: 'click', id, x: 5, y: 6 } }; d.say({ type: 'command', ...rec }, { type: 'result', ...rec, success: true, data: {} }); await sleep(430); d.say(frameRec(tagP)); };
  await until(() => w.relay().lastFrame);
  await step(O, 'r1', 'old after'); await until(() => steps().length === 1);
  w.past(); w.serve = N.port;                                  // the driver is started anew; the agent's next tab verb is reported
  w.br.noteAgentTab({ sessionId: 'sess-a', browserKey: KA, profileId: P1, targetId: NEW_TAB });
  await until(() => N.conns.size === 1 && w.relay().lastFrame && w.relay().lastFrame.includes(pic('new')), mod === BR ? 4000 : 200);
  await step(N, 'r2', 'new after'); await until(() => steps().length === 2, mod === BR ? 4000 : 200);
  const all = steps();
  const last = all[all.length - 1] || {};
  const out = { armed: !!(armed && armed.ok), viewers: w.relay().viewers.size, n: all.length, urls: all.map((e) => e.url), before: last.before ? bytes(last.before) : null, after: last.after ? bytes(last.after) : null };
  try { tr.shutdown?.(); } catch { /* ended */ } w.end(); O.close(); N.close();
  return out;
}
{
  const [g, red] = await records;
  ok(g.armed && g.viewers === 0 && g.n === 2 && g.urls[1] === NEW_URL, 'the tap kept the relay with no viewer; after the move the present driver\'s step is on record, at its own address', g);
  ok(g.before === 'picture new' && g.after === 'picture new after', '…with the present driver\'s pictures before and after it, never the replaced one\'s', { before: g.before, after: g.after });
  ok(red.armed && red.n === 1 && red.urls[0] === OLD_URL, 'RED (the port asked once, as it was): the replaced driver\'s step is on record, the present driver\'s never', red);
}
/** THE STEPS IN FLIGHT AT THE SWAP (r15416 (c)): a picture of the new driver's tab is no «after» of a step taken on the old one, and an old
 *  one no «before» of the new driver's first. Null = the swap came later than a step waits for its picture (a loaded machine): done again. */
async function swapped(tmod, tag) {
  const O = await oldDriver(), N = await newDriver({ mute: true });
  const w = await world({ opts: { driverListMs: 1 } }); w.serve = O.port;
  const { tr, steps, bytes } = recorder(w, tag, tmod); await tr.watch({ sessionId: 'sess-a', profileId: P1, browserKey: KA });
  await until(() => w.relay().lastFrame);
  const cmd = (id) => ({ type: 'command', action: 'click', id, params: { action: 'click', id, x: 5, y: 6 } }), res = (id) => ({ ...cmd(id), type: 'result', success: true, data: {} });
  const t0 = Date.now();
  O.say(cmd('pictured'), res('pictured'), frameRec('old after'), cmd('owed'), res('owed'), cmd('unanswered'));   // a picture after its result · none yet · no result either
  await until(() => w.relay().lastFrame && w.relay().lastFrame.includes(pic('old after')) && w.relay().cmds.has('unanswered'));
  w.past(); w.serve = N.port; w.br.noteAgentTab({ sessionId: 'sess-a', browserKey: KA, profileId: P1, targetId: NEW_TAB });
  const flying = () => tr.inFlightFor({ sessionId: 'sess-a', browserKey: KA, profileId: P1, at: w.now() }).map((x) => x.id).join(), inAir = [flying()];
  await until(() => N.conns.size === 1 && w.relay().port === N.port); inAir.push(flying()); const late = Date.now() - t0 > 1200;
  N.say(tabsRec([NEW_TAB, NEW_URL, true]), { type: 'url', url: NEW_URL }, cmd('first'), res('first')); await sleep(430); N.say(frameRec('new after'));
  await until(() => steps().length === 4, tmod ? 400 : 4000); await sleep(20);
  const all = steps(), of = (e) => (e ? { url: e.url, ok: e.ok, before: e.before ? bytes(e.before) : null, after: e.after ? bytes(e.after) : null } : null);
  try { tr.shutdown?.(); } catch { /* ended */ } w.end(); O.close(); N.close();
  return late ? null : { n: all.length, all: all.map(of), inAir };
}
function swapPair() {
  const TRACE = 'src/server/browser-trace.js', keeps = M.load(TRACE, anchored(read(TRACE), "if (msg.type === 'tap-moved') {", 'if (false) {', 'r15416 RED (c): the recorder not told'), 'recorder-not-told');
  let nth = 0; return Promise.all([inTime(() => swapped(null, 'swap-' + ++nth)), inTime(() => swapped(keeps, 'swap-red-' + ++nth))]);
}
{
  const [g, red] = await swaps, [pictured, owed, unanswered, first] = g.all || [];
  ok(g.n === 4 && owed.url === OLD_URL && owed.before === 'picture old after' && owed.after === null, 'a step whose after picture was owed at the swap: ONE entry, at its own address, WITHOUT an after picture', g);
  ok(pictured && pictured.after === 'picture old after' && pictured.url === OLD_URL, 'one that had a picture of the old tab after its result keeps it', pictured);
  ok(unanswered && unanswered.url === OLD_URL && unanswered.after === null, 'one whose result never came is written all the same', unanswered);
  ok(first && first.url === NEW_URL && first.before === null && first.after === 'picture new after', 'the new driver\'s first step takes no picture of the old tab as its before', first);
  ok(g.inAir && g.inAir.join('|') === 'unanswered|', 'a takeover right after the swap: the command the old driver never answered is in flight before it and named by nobody after it', g.inAir);
  ok(red.inAir && red.inAir.join('|') === 'unanswered|unanswered', 'RED (the recorder not told): a takeover on the new driver would tell the agent that command was interrupted', red.inAir);
  ok((red.all || []).some((e) => e && e.url === OLD_URL ? e.after === 'picture new after' : e && e.before === 'picture old after'), 'RED (the recorder not told of the move): a step of the old tab stands with the new driver\'s picture after it, or the reverse', red);
}


// ═══ ⑩ THE ASK STARTS NOTHING ═════════════════════════════════════════════════
part('⑩ «which driver serves it now» is ONE launch-free read for every kind of target; a silent driver is left alone');
const CWD = path.join(ROOT, 'cwd'), DRV = path.join(ROOT, 'drv'); for (const d of [CWD, DRV]) fs.mkdirSync(d, { recursive: true });
/** A STAND-IN CLI: `session info` answers what `info(env)` says; every OTHER command first makes sure of a driver, as the real one does — counted `started` */
function cli(info, port = 0) {
  const c = { calls: [], started: 0 };
  const execFileImpl = (_bin, args, o, cb) => {
    const words = args.filter((a) => !a.startsWith('--')).join(' '); c.calls.push({ words, session: o.env.AGENT_BROWSER_SESSION, ns: o.env.AGENT_BROWSER_NAMESPACE || null });
    if (words !== 'session info') c.started++;
    const out = words === 'session info' ? info(o.env) : { success: true, data: { enabled: true, connected: true, port, screencasting: false } };
    setImmediate(() => cb(null, typeof out === 'string' ? out : JSON.stringify(out), ''));
  };
  c.rt = F.createBrowserRuntime({ env: KENV, execFileImpl, daemonCwd: () => ({ ok: true, dir: CWD }) });
  return c;
}
/** what the releases answer: `runtime` = the driver itself answered; null = its process runs and its socket is silent */
const info = (o = {}) => (env) => ({ success: true, data: { session: env.AGENT_BROWSER_SESSION, namespace: env.AGENT_BROWSER_NAMESPACE || null, socketDir: DRV, active: true, pid: 1, version: '0.38.2', runtime: { engine: 'chrome' }, runtimeError: null, ...o } });
const PAIRS = ['AGENT_BROWSER_SESSION=vs-' + KA], KPAIRS = ['AGENT_BROWSER_SESSION=vs-' + KID];
{
  fs.writeFileSync(path.join(DRV, `vs-${KA}.stream`), '4321\n');
  const read1 = async (say, pairs = PAIRS) => { const c = cli(say), r = await c.rt.servingPort(null, { extraEnv: SB.pairsToEnv(pairs) }); return { ok: r.ok, port: r.port, code: r.code || null, calls: c.calls.map((x) => x.words).join(' · '), started: c.started }; };
  const a = { answers: await read1(info()), silent: await read1(info({ runtime: null, runtimeError: 'stand-in: no answer' })), none: await read1(info({ active: false, pid: null, runtime: null })), garbled: await read1(() => 'not json'), portless: await read1(info(), KPAIRS) };
  ok(a.answers.ok && a.answers.port === 4321, 'a driver that answers: the port IT wrote beside its socket', a.answers);
  ok(a.silent.code === 'driver_silent' && a.none.code === 'driver_silent' && a.garbled.code === 'driver_unasked' && a.portless.code === 'driver_no_stream' && Object.values(a).every((x) => x.ok === (x === a.answers)), 'a driver whose socket is silent, none at all, an unread answer, no port written: each refused by its name', a);
  ok(Object.values(a).every((x) => x.calls === 'session info' && x.started === 0), 'WHATEVER IT ANSWERED: that one read, no second call, nothing started', a);
}
{
  const c = cli(info()), k = keeperOver(require('../' + KEEPER), 'asks', { runtime: c.rt }), reg = (k.list(), k._reg()), P2 = 'bp-0000c0f2', P3 = 'bp-0000c0f3', EPH = 'bp-0000c0e1';
  const row = (id, o = {}) => ({ id, label: 'Work ' + id.slice(-2), provider: 'chromium', dir: path.join(ROOT, id), host: null, sharing: 'owner', owner: { kind: 'instance', id: null }, ...o });
  reg.profiles.push(row(P1), row(P2, { sharing: 'instance' }), row(P3, { host: 'lab-1' }), row(EPH, { ephemeral: true, owner: { kind: 'conversation', id: KID } })); reg.browsers[EPH] = { profileId: EPH, state: 'ready', envPairs: KPAIRS };
  const att = (id) => ({ ok: true, kind: 'attachment', profileId: id, browserKey: KA, ns: 'vs-' + id, sessionName: 'vs-' + KA });
  const want = [
    ['the conversation\'s own', { ok: true, kind: 'ephemeral', ns: 'vs-' + KA, sessionName: 'vs-' + KA, envPairs: PAIRS }, 'vs-' + KA, null],
    ['a helper\'s', { ok: true, kind: 'child', handle: KID }, 'vs-' + KID, null],
    ['a shared profile', att(P1), 'vs-' + KA, 'vs-' + P1],
    ['a mediated one', att(P2), 'vs-' + KA, `vs-${P2}-${KA}`],
    ['the person\'s own window', SB.humanTarget({ key: HUMAN, profileId: P1 }), 'vs-' + HUMAN, 'vs-' + P1],
    ['a linked holder\'s', SB.holderTarget({ holderKey: LINKED, profileId: P1 }), 'vs-' + LINKED, 'vs-' + P1],
  ];
  const got = []; let port = 5000;
  for (const [name, target, session, ns] of want) { fs.writeFileSync(path.join(DRV, session + '.stream'), String(++port)); c.calls.length = 0; const r = await k.servingPortFor(target); got.push({ name, r, calls: c.calls.slice(), pass: r.ok === true && r.port === port && c.calls.length === 1 && c.calls[0].words === 'session info' && c.calls[0].session === session && c.calls[0].ns === ns }); }
  ok(got.every((x) => x.pass) && c.started === 0, 'THE KEEPER, each kind of target (its own, a helper\'s, a shared profile, a mediated one, the person\'s, a linked holder\'s): one `session info` under that very session\'s name, and its port', got.filter((x) => !x.pass));
  c.calls.length = 0; const no = [await k.servingPortFor({ ok: true, kind: 'child', handle: KA + '.9' }), await k.servingPortFor(att(P3)), await k.servingPortFor({ ok: true, kind: 'ephemeral', envPairs: null }), await k.servingPortFor(null)];
  ok(no.every((r) => r.ok === false && r.code === 'driver_unasked') && c.calls.length === 0, 'a helper with no live browser, a profile of a paired machine, no pairs, no target: refused with no call at all', { no, calls: c.calls });
  k.shutdown();
}
/** THE DRIVER IS SILENT and the view asks: with the real keeper and the stand-in CLI — `started` = a driver begun beside the one that stands */
async function silentDriver(mod, tag, keep = require('../' + KEEPER)) {
  const O = await oldDriver(), N = await newDriver({ late: 'new' }), c = cli(info({ runtime: null }), N.port), k = keeperOver(keep, tag, { runtime: c.rt });
  let opened = false;
  const w = await world({ mod, env: PAIRS, set: { attachments: [], handles: [], children: [] }, keeper: { streamPortFor: (t) => (opened ? k.streamPortFor(t) : ((opened = true), { ok: true, port: O.port })), servingPortFor: (t) => k.servingPortFor(t) } });
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  const r = w.relay(); w.past(); await w.view(); await until(() => c.calls.length > 0 && !r.driver.asking && !r.driver.next); await sleep(20);
  const out = { calls: c.calls.map((x) => x.words), started: c.started, stays: r.port === O.port && O.conns.size === 1 && r.moves === 0, said: w.journal.filter((l) => /could not be read \(driver_silent;/.test(l)).length };
  w.end(); k.shutdown(); O.close(); N.close();
  return out;
}
{
  const s = await silentDriver(BR, 'silent');
  ok(s.calls.join() === 'session info' && s.started === 0 && s.stays && s.said === 1, 'the session\'s driver is SILENT: one read, no second call, nothing started, the view stays on the stream it has; the journal names it once', s);
  // the road a view OPENS by has a guard of its own since row B-5a6d (a number and no driver's own answer is no browser): asked by it, nothing is started either, and the silence goes unsaid; without that guard the command goes out
  const opening = M.load(BRIDGE, anchored(bsrc, 'keeper.servingPortFor(relay.target)', 'keeper.streamPortFor(relay.target)', 'r15416 RED (b): asked by the opening\'s road'), 'opening-asks'), red = await silentDriver(opening, 'silent-red');
  ok(red.started === 0 && red.said === 0, 'RED (asked by the road a view OPENS by): the driver that stands and is silent is called no browser, and no line names it', red);
  const both = await silentDriver(opening, 'silent-red-two', M.load(KEEPER, anchored(read(KEEPER), "if (!info || !info.active || info.silent) return { ok: false, port: null, code: 'no-browser', state: 'not-started',", "if (!info || !info.active) return { ok: false, port: null, code: 'no-browser', state: 'not-started',", 'the opening takes a silent number for a driver'), 'opening-takes-silent'));
  ok(both.started > 0, 'RED (…and that road takes the number for a driver, as it did): a command goes to the silent session, and a driver is started beside the one that stands', both);
}

// ═══ ⑪ THE PAGE THE AGENT ASKED ABOUT, IN THE PRESENT DRIVER's BROWSER ═════════
part('⑪ Take over goes to the page the agent asked about, and that page stands in the present driver\'s browser');
/** The person's view stands on the replaced driver's stream; the driver is started anew, and THIRD is one of its tabs (its own active one is
 *  NEW_TAB). `how`: `press` = the open request names THIRD; `look` = no request, the person was watching THIRD in that view, and the new
 *  stream names its tabs only after the press; `never` = the verb ran and the stream never names THIRD. The session's verb runs in the
 *  driver that serves it, so it answers once the view stands on the new stream (`red`: or after a moment, where it never comes there). */
async function meeting(mod, how, { red = false, moveMs = 4000 } = {}) {
  const asked = [], rows = (id) => tabsRec([NEW_TAB, NEW_URL, id === NEW_TAB], [THIRD, 'https://third.example/', id === THIRD]);
  const O = await oldDriver({ tabs: tabsRec([OLD_TAB, OLD_URL, true], [THIRD, 'https://third.example/', false]) }), N = await driver({ tabs: rows(NEW_TAB), url: NEW_URL, early: 'left', mute: how === 'look' });
  let req = null, r = null;
  const w = await world({ mod, opts: { tabMoveMs: moveMs }, keeper: {
    tabOwnersFor: async () => ({ ok: true, owners: { [OLD_TAB]: 'agent', [NEW_TAB]: 'agent', [THIRD]: 'agent' }, mediated: false, adoptable: false }), watchTabFor: async () => ({ ok: true, close() { } }),
    openRequestFor: () => req, dropRequestPage: () => { req = { ...req, targetId: '', url: '' }; return true; }, agentTabFollowable: () => ({ ok: true }),
    agentTabFollow: async ({ targetId, stillWanted }) => { await until(() => r.port === N.port && r.activeTarget === NEW_TAB && !r.moved && (how === 'look' || r.stats.followHeld || red), red ? 700 : 3900); if (stillWanted && !stillWanted()) return { ok: false, code: 'superseded' }; w.follows.push(targetId); if (how !== 'never') N.say(rows(THIRD)); return { ok: true, targetId }; },
    ...(how === 'never' ? { freshFrameFor: async (_t, o) => { asked.push(o.targetId); return { ok: true, data: pic('asked for'), clientWidth: 10, clientHeight: 10, targetId: o.targetId }; } } : {}) } });
  w.serve = O.port; const v1 = await w.view(); await until(() => v1.got.some(isPic('old')) && v1.got.some((m) => m.type === 'tab-owners')); r = w.relay();
  const of = (t) => v1.got.filter((m) => m.type === t), past = () => { w.past(); w.serve = N.port; };
  if (how === 'look') { v1.send({ type: 'watch-tab', targetId: THIRD }); await until(() => of('watching').length === 1); past(); await w.view(); await until(() => r.port === N.port && !r.lastOwners); }
  else { req = { id: 'tr-0000c0f1', asks: 1, targetId: THIRD, url: 'https://third.example/' }; past(); }
  const asks0 = w.asks.length; v1.send({ type: 'takeover' });
  if (how === 'look') { await until(() => of('takeover-waits').length + of('mode-ack').length > 0); N.say(rows(NEW_TAB)); }
  await until(() => of('mode-ack').length + of('refused').length > 0, 3990);
  const out = { asks: w.asks.length - asks0, moved: r.port === N.port, begun: of('mode-ack').length, refused: of('refused').map((m) => `${m.code}:${m.why || ''}`), ended: of('watching').map((m) => m.ended).filter(Boolean) };
  if (how === 'never') await until(() => v1.got.some(isPic('asked for')), red ? 1300 : 3990);
  else if (out.begun && out.moved) { await until(() => r.activeTarget && !r.moved); N.say(frameRec('work')); await until(() => v1.got.some(isPic('work'))); v1.send(click(9)); await until(() => v1.receipts().length > 0); out.click = v1.receipts()[0].ok; out.acts = N.acts.length; }
  Object.assign(out, { follows: w.follows.slice(), on: r.activeTarget, anchor: r.anchor && r.anchor.target, left: v1.got.some(isPic('left')), asked });
  w.end(); O.close(); N.close();
  return out;
}
function meetings() {
  const mute = M.load(BRIDGE, anchored(bsrc, "    askDriver(relay, 'a takeover asked'); // r15380: a page this stream never names", "    // r15380: a page this stream never names", 'B-b134 RED (1): the waiting press asks nothing'), 'press-asks-nothing');
  const lets = M.load(BRIDGE, anchored(bsrc, 'if (!relay.following && !(relay.toTab && relay.toTab.out)) relay.followTo = null;', 'if (!relay.following) relay.followTo = null;', 'B-b134 RED (2): the swap forgets the move that is out'), 'move-forgotten');
  const whose = M.load(BRIDGE, anchored(bsrc, "relay.lastOwners || relay.ownersWas || '{}'", "relay.lastOwners || '{}'", 'B-b134 RED (3): whose tab is not kept'), 'whose-not-kept');
  const bare = M.load(BRIDGE, anchored(bsrc, '      if (relay.moves) freshOwed(relay); // the view moved to another driver while this was out', '      // the view moved to another driver while this was out', 'B-b134 RED (4): no picture owed'), 'nothing-owed');
  return Promise.all([meeting(BR, 'press'), meeting(BR, 'look'), meeting(BR, 'never', { moveMs: 1500 }), meeting(mute, 'press', { red: true, moveMs: 900 }), meeting(lets, 'press', { red: true }), meeting(whose, 'look', { red: true }), meeting(bare, 'never', { red: true, moveMs: 1500 })]);
}
{
  const [press, look, never, muteRed, letsRed, whoseRed, bareRed] = await meets;
  const drives = (x) => x.moved && x.begun === 1 && x.refused.length === 0 && x.follows.join() === THIRD && x.on === THIRD && x.anchor === THIRD && x.click === true && x.acts === 1;
  ok(drives(press) && press.asks === 1 && !press.left, 'the request\'s page is in the present driver\'s browser: the press asks which driver serves (once), the view moves there, the takeover begins ON THAT PAGE, no picture of the tab in between is shown, and the click lands', press);
  ok(drives(look) && look.ended.length === 0, 'a tab the person was WATCHING as the driver changed is still theirs: the press goes to it, and nothing says that it cannot be driven', look);
  ok(never.moved && never.begun === 0 && never.refused.join() === 'agent_tab_unreached:no_answer' && !never.left && never.asked.join() === NEW_TAB, 'the verb ran and the stream never names the page: nobody drives, that is said, and the window gets ONE fresh picture of the tab on show', never);
  ok(!muteRed.moved && muteRed.begun === 0 && muteRed.refused.join() === 'agent_tab_unreached:no_answer', 'RED (a press that waits asks nothing): the view stays on the replaced driver\'s stream, which never names the page: «not reached»', muteRed);
  ok(letsRed.left, 'RED (the swap forgets the move that is out): the tab in between is shown', letsRed);
  ok(whoseRed.follows.length === 0 && whoseRed.ended.join() === 'not_drivable' && whoseRed.anchor === NEW_TAB, 'RED (whose each tab is, forgotten at the swap): their own tab «cannot be taken over from here», and another one is driven', whoseRed);
  ok(bareRed.refused.length === 1 && bareRed.asked.length === 0, 'RED (no picture owed after a move given up): the window keeps the replaced driver\'s picture', bareRed);
}

for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 17 })) ok(r.pass === true, r.name, r.detail);
ok(ranOut.length === 0, 'no wait of this suite ran out at its whole bound (4 s): a condition that never comes true is named here, by its own words', ranOut);
console.log('  a part\'s time, ms: ' + parts.map(([n, t0], i) => `${n} ${(parts[i + 1] ? parts[i + 1][1] : Date.now()) - t0}`).join(' · '));
for (const c of closers) { try { c(); } catch { /* closed */ } }
report();
