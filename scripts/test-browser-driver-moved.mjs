#!/usr/bin/env node
// 主开发 r15380 — THE LIVE VIEW STOOD ON A DRIVER THAT WAS REPLACED. The driver of a session can be started anew for the SAME session (its
// launch print changed) while the OLD one neither ends nor closes its stream: the relay asked for the port once, the recorder's tap kept it
// for ever, so every new viewer, a takeover and the recorder stood on the old driver (an empty tab closed long ago, no step recorded).
// Fast, in-process: THE REAL bridge (src/server/browser-stream.js), the REAL route (src/routes/browser.js), the REAL recorder
// (src/server/browser-trace.js) and the REAL keeper's one question (tabVisibilityFor) over STAND-INS — two stream servers for one session,
// the first staying open for ever, a stub keeper that answers «which port» and counts the asks, no browser, no driver, no vendor call.
//   ① a new viewer: the relay moves; the viewers that stand and the tap move with it and get the new `tabs` and `url` records BEFORE a
//      frame (the new stream's first frame comes first here: held, never dropped). RED: the bridge that never asks again; the one that
//      holds no picture;
//   ② the holder of a takeover stays the holder, with the claim; a takeover is itself a fact; a tab the person chose by its chip stands;
//   ③ an act in flight on the old stream is failed by name ONCE and never sent again, and so is a queued one. RED: not failed;
//   ④ the same port does nothing; an ask that fails, throws, or a stream that does not open keeps the old one; facts at once make one ask;
//   ⑤ a tab that is GONE is told from one that HANGS — in the keeper (the browser's own target list, never the error's text) and in the
//      bridge (gone asks, never «does not answer»). RED: both;
//   ⑥ the tab an agent's verb reported that the stream does not list asks, once a tab;
//   ⑦ an ephemeral browser's relay, a helper's, the person's own and a linked holder's are judged each, and none moves another;
//   ⑧ the fenced tab verbs of a shared profile report their tab at the door that ran them (row B-1202's follow). RED: the route without it;
//   ⑨ THE RECORDER alone (no viewer): a step of the present driver is recorded after the move, with its own address. RED: never.
// ~4 s, port 0, scratch dirs only.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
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
async function until(fn, ms = 4000, step = 5) { const t0 = Date.now(); for (;;) { let v; try { v = await fn(); } catch { v = false; } if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(step); } }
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
const DEAF = M.load(BRIDGE, anchored(bsrc, "    if (relays.get(relay.key) !== relay || !relay.upstream || !keeper || d.asking || d.next) return; // an ask (or a move) in flight answers this fact too\n", '    return;\n', 'r15380 RED (1): the port asked once'), 'never-asks');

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
  const keeper = {
    setFor: () => set || { attachments: [{ profileId: P1, alias: 'work', isDefault: true, label: 'Work' }], handles: ['work'], defaultId: P1, children: [] },
    list: () => ({ profiles: [{ id: P1, label: 'Work' }] }),
    streamPortFor: async (t) => { w.asks.push({ kind: t.kind, key: t.key || t.handle || t.holderKey || null }); return w.answer ? w.answer(t) : { ok: true, port: w.serve }; },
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
  w.past = () => { skew += 60000; };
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
console.log('— ① a new viewer: the relay moves, and who stands on it moves with it');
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
console.log('— ② a takeover: its holder stays the holder; a takeover is itself a fact');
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
  const O = await oldDriver(), N = await newDriver({ late: 'new' });
  const w = await world(); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  v1.send({ type: 'takeover' }); await until(() => v1.got.some((m) => m.type === 'mode-ack'));
  const r = w.relay(); r.personTab = OLD_TAB;                  // planted: the person pressed that tab's chip while driving
  w.past(); w.serve = N.port; await w.view(); await w.settled(2); await until(() => v1.got.some(isPic('new')));
  v1.send(click(1)); await until(() => v1.receipts().length > 0);
  ok(v1.receipts()[0].ok === false && v1.receipts()[0].code === 'tab_switched' && N.acts.length === 0, 'a tab the person CHOSE by its chip stands: on the present driver\'s other tab a click is refused by its name (tab_switched), never landed unseen', v1.receipts());
  w.end(); O.close(); N.close();
}

// ═══ ③ AN ACT IN FLIGHT ═══════════════════════════════════════════════════════
console.log('— ③ an act of the person in flight on the old stream: failed by name, once, never sent again');
async function inFlight(mod) {
  const O = await oldDriver(), N = await newDriver({ mute: true });
  const credits = [];
  const w = await world({ mod, opts: { inputWindow: 1 }, keeper: { creditUserInput: () => new Promise((r) => credits.push(r)) } }); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  v1.send({ type: 'takeover' }); await until(() => v1.got.some((m) => m.type === 'mode-ack'));
  v1.send(click(1)); v1.send(click(2)); await until(() => O.acts.length === 1 && w.relay().inq.length === 1);
  w.past(); w.serve = N.port; await w.view(); await w.settled(2); await until(() => N.conns.size === 1);
  v1.send(click(3)); await until(() => v1.receipts().some((m) => m.rid === 3));
  const between = v1.receipts().map((m) => [m.rid, m.ok, m.code]), landed = N.acts.length;
  N.say(tabsRec([NEW_TAB, NEW_URL, true])); await until(() => !w.relay().moved);
  credits[0]({ ok: true });                                     // the old browser answers after all: nobody is told twice
  v1.send(click(4)); await until(() => N.acts.length > landed, mod === BR ? 4000 : 250); if (credits[1]) credits[1]({ ok: true });
  await until(() => v1.receipts().some((m) => m.rid === 4), mod === BR ? 4000 : 250);
  const out = { between, landed, all: v1.receipts().map((m) => [m.rid, m.ok, m.code]), n: N.acts.length, o: O.acts.length };
  w.end(); O.close(); N.close();
  return out;
}
{
  const g = await inFlight(BR), gone = (rid) => g.between.filter((x) => x[0] === rid && x[1] === false && x[2] === 'upstream_gone').length === 1;
  ok(gone(1) && gone(2) && g.o === 1 && g.landed === 0, 'the click written to the old stream and the one waiting behind it are failed `upstream_gone`, and the present driver is sent neither', g);
  ok(gone(3), 'a click pressed before the present driver has named its tab is failed by the same name — never landed on a tab nobody was shown', g);
  ok(g.all.length === 4 && g.all[3][0] === 4 && g.all[3][1] === true && g.n === 1, 'the old browser\'s late answer says nothing a second time, and the next click lands on the present driver, once', g);
  const red = await inFlight(M.load(BRIDGE, anchored(bsrc, "    for (const settle of [...relay.flying]) settle({ ok: false, code: 'upstream_gone', error: err });\n", '', 'r15380 RED: an act in flight not failed'), 'in-flight-kept'));
  ok(!red.between.some((x) => x[0] === 1), 'RED (the acts in flight left to themselves): the click on the old stream is answered by nobody when the view moves', red);
}

// ═══ ④ WHAT DOES NOT MOVE ═════════════════════════════════════════════════════
console.log('— ④ the same port does nothing; a failed ask keeps the old one; facts at once make one ask');
{
  const O = await oldDriver(), N = await newDriver({ late: 'new' });
  const w = await world(); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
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
  w.end(); O.close(); N.close();
}

// ═══ ⑤ GONE IS NOT HUNG ═══════════════════════════════════════════════════════
console.log('— ⑤ a tab that is gone is no busy page: the keeper reads the browser\'s own list, the bridge asks');
async function keeperAnswers(mod) {
  const st = { vis: null, list: null, lists: 0 };
  const env = { PATH: path.join(ROOT, 'no-programs'), HOME: path.join(ROOT, 'home') }, sock = path.join(ROOT, 'sock');
  const k = mod.create({ dataDir: path.join(ROOT, 'keeper'), homeDir: env.HOME, socketDirBase: sock, attachSocketBase: sock, env: () => env, serverSetting: () => undefined, liveKeys: () => new Set([KA]), log: quiet, install: false,
    runtime: { ...F.createBrowserRuntime({ env }), cdpUrl: async () => ({ ok: true, url: 'ws://127.0.0.1:9/devtools/browser/stand-in' }) }, facts: F.createBrowserFacts({ env }),
    visibilityOf: async () => st.vis, readTargets: async () => { st.lists++; return st.list; } });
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

// ═══ ⑥ THE TAB AN AGENT's VERB REPORTED ═══════════════════════════════════════
console.log('— ⑥ a reported tab the stream does not list asks which driver serves the session, once a tab');
async function reported({ seen = false, moved = true, tab = NEW_TAB, listed = false, twice = false } = {}) {
  const O = await oldDriver(), N = await newDriver({ late: 'new' });
  const w = await world({ opts: { driverListMs: 40 } }); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  w.past(); w.serve = moved ? N.port : O.port;
  const tell = () => w.br.noteAgentTab({ sessionId: 'sess-a', browserKey: KA, profileId: P1, targetId: tab, ...(seen ? { seen: true } : {}) });
  tell(); if (listed) O.say(tabsRec([OLD_TAB, OLD_URL, false], [tab, NEW_URL, true]));
  if (moved) await until(() => v1.got.some(isPic('new'))); else await until(() => w.asks.length > 1, 120);
  if (twice) { await until(() => !w.relay().driver.asking); w.past(); tell(); await sleep(90); }
  const out = { asks: w.asks.length, moved: w.relay().port === N.port, follows: w.follows.length, on: w.relay().activeTarget };
  w.end(); O.close(); N.close();
  return out;
}
{
  const a = await reported();
  ok(a.asks === 2 && a.moved && a.on === NEW_TAB && a.follows === 1, 'a tab verb\'s tab the stream does not list: one ask, the view moves to the driver that has it (row B-1202\'s follow judged as ever)', a);
  const s = await reported({ seen: true });
  ok(s.asks === 2 && s.moved && s.follows === 0, 'the tab a NAVIGATION ended on does the same and moves no tab of the session', s);
  const l = await reported({ moved: false, tab: OLD_TAB }), late = await reported({ moved: false, tab: THIRD, listed: true });
  ok(l.asks === 1 && late.asks === 1, 'a tab the stream lists asks nothing — nor one its next record lists', { l, late });
  const t = await reported({ moved: false, tab: THIRD, twice: true });
  ok(t.asks === 2, 'the same driver serves it: the same tab reported again asks nothing more', t);
}

// ═══ ⑦ EACH KIND OF RELAY ═════════════════════════════════════════════════════
console.log('— ⑦ an ephemeral browser\'s relay, a helper\'s, the person\'s own, a linked holder\'s');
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
console.log('— ⑧ the fenced tab verbs of a shared profile tell the view their tab at the door that ran them');
async function fenced(Rmod) {
  const O = await oldDriver(), N = await newDriver({ late: 'new' });
  const w = await world({ opts: { driverListMs: 20 } }); w.serve = O.port;
  const v1 = await w.view(); await until(() => v1.got.some(isPic('old')));
  const told = []; let verb = null;
  const k = { ...w.keeper, agentTabAct: async () => verb, profileByRef: () => ({ id: P1, label: 'Work' }), profile: () => ({ id: P1, label: 'Work' }), leasesFor: () => [], noteLeaseUrl() { }, audit() { } };
  Rmod.setup({ keeper: k, activeSessions: w.active, notice() { }, tasksForSession: () => [], agentTab: (q) => { told.push(q); return w.br.noteAgentTab(q); } });
  const app = express(); app.use(express.json()); app.use(Rmod.router);
  const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); closers.push(() => { srv.closeAllConnections?.(); srv.close(); });
  const post = async (p, body) => { const res = await fetch(`http://127.0.0.1:${srv.address().port}/api/agent/browser/${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + w.sess.agentToken }, body: JSON.stringify(body) }); const n = told.splice(0); return { status: res.status, told: n }; };
  const tab = async (r) => { verb = r; return post('tab', { argv: ['tab'] }); };
  const out = {
    list: await tab({ ok: true, profileId: P1, view: { tabs: [] } }), closed: await tab({ ok: true, profileId: P1, closed: { targetId: NEW_TAB } }), pass: await tab({ ok: true, passthrough: true, switched: { targetId: NEW_TAB } }), refused: await tab({ ok: false, code: 'not_your_tab', error: 'not yours', status: 403 }),
    own: await tab({ ok: true, profileId: P1, switched: { targetId: OLD_TAB } }),
    auditTab: await post('audit', { profile: P1, verb: 'tab', ok: true, tab: { switched: true, targetId: OLD_TAB } }), auditNav: await post('audit', { profile: P1, verb: 'open', ok: true, activeTab: OLD_TAB }), auditClick: await post('audit', { profile: P1, verb: 'click', ok: true }),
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
  ok(one(g.auditTab, OLD_TAB, false) && one(g.auditNav, OLD_TAB, true) && g.auditClick.told.length === 0, 'the audit road: a tab verb\'s tab is reported as before, the tab a navigation ended on only as SEEN, any other verb\'s nothing', { tab: g.auditTab, nav: g.auditNav, click: g.auditClick });
  const rsrc = read(ROUTE), CALL = 'if (tidR && !r.passthrough && typeof ctx.agentTab === \'function\')';
  const red = await fenced(M.load(ROUTE, anchored(rsrc, CALL, 'if (false)', 'r15380 RED (3): the fenced verb reports nothing'), 'fenced-silent'));
  ok(red.opened.status === 200 && red.opened.told.length === 0 && !red.moved, 'RED (the fenced road without its report, as it was): the tab is opened, the view is told nothing and stays', red.opened);
}

// ═══ ⑨ THE RECORDER ═══════════════════════════════════════════════════════════
console.log('— ⑨ the recorder alone (no viewer): a step of the present driver is recorded after the move');
async function recorded(mod, tag) {
  const O = await oldDriver(), N = await newDriver({ late: 'new' });
  const w = await world({ mod, opts: { driverListMs: 20 } }); w.serve = O.port;
  const dataDir = path.join(ROOT, 'trace-' + tag); fs.mkdirSync(dataDir, { recursive: true });
  const reg = { profiles: [{ id: P1, label: 'Work', provider: 'chromium', dir: path.join(ROOT, 'p1'), record: false, host: null }], leases: [], browsers: { [P1]: { state: 'ready', pid: 1 } } };
  const tk = { ...w.keeper, profile: (id) => reg.profiles.find((p) => p.id === id) || null, browserOf: (id) => reg.browsers[id] || null, leasesOn: () => [], _reg: () => reg, isEphemeral: () => false, onLease: () => () => { }, addDigest: () => () => { }, holdersFor: () => [] };
  const tr = require('../src/server/browser-trace.js').create({ dataDir, homeDir: path.join(ROOT, 'home'), keeper: tk, bridge: w.br, serverSetting: (k) => (k === 'browser.actionTrace' ? true : undefined), broadcast() { }, log: quiet, sweepEveryMs: 0, execFileImpl: (c, a, o, cb) => setTimeout(() => cb(null, '', ''), 1) });
  const armed = await tr.watch({ sessionId: 'sess-a', profileId: P1, browserKey: KA });
  const steps = () => { try { return fs.readFileSync(path.join(dataDir, 'browser-trace', P1, 'index.ndjson'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  /** one agent step as a driver mirrors it: the command, its result, a picture once the page settled */
  const step = async (d, id, tagP) => { const rec = { action: 'click', id, params: { action: 'click', id, x: 5, y: 6 } }; d.say({ type: 'command', ...rec }, { type: 'result', ...rec, success: true, data: {} }); await sleep(430); d.say(frameRec(tagP)); };
  await until(() => w.relay().lastFrame);
  await step(O, 'r1', 'old after'); await until(() => steps().length === 1);
  w.past(); w.serve = N.port;                                  // the driver is started anew; the agent's next tab verb is reported
  w.br.noteAgentTab({ sessionId: 'sess-a', browserKey: KA, profileId: P1, targetId: NEW_TAB });
  await until(() => N.conns.size === 1 && w.relay().lastFrame && w.relay().lastFrame.includes(pic('new')), mod === BR ? 4000 : 200);
  await step(N, 'r2', 'new after'); await until(() => steps().length === 2, mod === BR ? 4000 : 200);
  const all = steps(), dir = path.join(dataDir, 'browser-trace', P1), bytes = (f) => { try { return fs.readFileSync(path.join(dir, f.file), 'utf8'); } catch { return null; } };
  const last = all[all.length - 1] || {};
  const out = { armed: !!(armed && armed.ok), viewers: w.relay().viewers.size, n: all.length, urls: all.map((e) => e.url), before: last.before ? bytes(last.before) : null, after: last.after ? bytes(last.after) : null };
  try { tr.shutdown?.(); } catch { /* ended */ } w.end(); O.close(); N.close();
  return out;
}
{
  const [g, red] = await Promise.all([recorded(BR, 'green'), recorded(DEAF, 'red')]);
  ok(g.armed && g.viewers === 0 && g.n === 2 && g.urls[1] === NEW_URL, 'the tap kept the relay with no viewer; after the move the present driver\'s step is on record, at its own address', g);
  ok(g.before === 'picture new' && g.after === 'picture new after', '…with the present driver\'s pictures before and after it, never the replaced one\'s', { before: g.before, after: g.after });
  ok(red.armed && red.n === 1 && red.urls[0] === OLD_URL, 'RED (the port asked once, as it was): the replaced driver\'s step is on record, the present driver\'s never', red);
}

for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 6 })) ok(r.pass === true, r.name, r.detail);
for (const c of closers) { try { c(); } catch { /* closed */ } }
report();
