#!/usr/bin/env node
// test-browser-geo-hold — B-9584 U2c: A PROFILE'S PLACE ON THE STOCK BROWSER, ROAD B (src/server/browser-geo-hold.js), fast.
// The REAL hold over a FAKE browser endpoint (an in-process CDP socket on loopback that answers as Chrome does, and lets a leg
// hold, refuse or never answer the place). The hold ADDS a place on top of the profile's own stored denial (the keeper's, measured
// fail-closed on a real Chrome). What it pins:
//   ① ORDER — every new tab is paused and its place set BEFORE it is released; the hold gives NO permission.
//   ② THE TABS OPEN AT THE ARM get their place before the arm answers (the start's first blank).
//   ③ THE BOUND — a place refused, or not answered inside it ⇒ the tab RELEASED unplaced (it runs DENIED by the stored setting, never
//      this machine's position) and SAID — never closed, never held for good; a socket dead mid-job says nothing false.
//   ⑤ THE HOLD LOST ⇒ said, armed again; every open tab placed again and released («held» after «lost»); its tries spent ⇒ «down».
//   r1264 must 2 — the browser relaunched on a NEW address ⇒ the re-arm reaches it there; the arm's timer ends its own socket.
//   r1707 — the timer on the RE-ARM path; rearmNow after «down» reaches the relaunched browser; a socket gone while its tabs are placed
//      is never «held».
//   ⑥ planOf: a place in range with its accuracy only («blocked» is the stored denial alone, no hold).
//   B-9584 (B): a listed site — the places first, then (own socket) the every-origin denial and the exact origin's grant; a new
//      context granted between its tab's place and release; an unplaced tab CLOSED with a list; a re-arm grants after its places.
//   REDs (anchored): released before its place; no bound; a re-arm judged by state; a mid-job death said as unplaced; the re-arm on
//   the address it was armed with; the timer that keeps its socket; rearmNow that only ends a socket; the open handler's race.
//   THE REDs RUN IN THE HEAVY TWIN scripts/test-browser-geo-hold-reds.mjs (B-7e49, lane bl-tests-a, 主开发 r6517): moved there
//   verbatim, each over this file's own legs (its prelude is this file's, byte for byte); §T pins it.
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { WebSocketServer, WebSocket } = require('ws');
const GH = require('../src/server/browser-geo-hold.js');
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (cond, ms) => { const t0 = Date.now(); while (!cond() && Date.now() - t0 < ms) await sleep(10); return cond(); };
const J = JSON.stringify;
const PLACE = Object.freeze({ kind: 'place', latitude: 12.5, longitude: 45.25, accuracy: 50 });   // a stand-in place: a round made-up pair (no person's, no city's — r2311)

/** A fake browser endpoint. `mode.place`: 'ok' | 'refuse' | 'never' (the override's answer); `mode.close`: 'ok' | 'never'. */
async function fakeBrowser({ pages = [{ targetId: 'T0', type: 'page', url: 'about:blank', browserContextId: 'D0' }] } = {}) {   // r2497 (3): the browser names its default context by its id
  const wss = new WebSocketServer({ host: '127.0.0.1', port: 0, path: '/devtools/browser/fake' });
  await new Promise((r) => wss.on('listening', r));
  const f = { calls: [], conns: 0, sockets: [], gone: 0, mode: { place: 'ok', close: 'ok', autoAttach: 'ok' }, refuseConnect: false, sid: 0, targets: new Map(pages.map((p) => [p.targetId, { ...p }])), closed: [], paused: new Set(), sessions: new Map() };   // paused: the targets a dead socket left paused (attached again «waiting»)
  f.url = `ws://127.0.0.1:${wss.address().port}/devtools/browser/fake`;
  f.sent = 0;   // r6534 (B-3dbd, lane bl-tests-a): every message the hold SENDS on a socket of f.WS, counted — a leg judges once each one reached this browser
  f.wsN = [];   // 主开发 r9022: each socket of f.WS in the order it was made (connection k is f.wsN[k - 1]), with what IT sent (sentN)
  f.WS = class extends WebSocket { constructor(...a) { super(...a); this.sentN = 0; f.wsN.push(this); } send(d, ...a) { f.sent++; this.sentN++; return super.send(d, ...a); } };
  wss.on('connection', (ws) => {
    if (f.refuseConnect) { ws.terminate(); return; }
    f.conns++; f.sockets.push(ws); ws.on('close', () => { f.gone++; });
    const send = (o) => { try { ws.send(J(o)); } catch { /* gone */ } };
    const attach = (t, waiting) => { const sessionId = `S${++f.sid}`; f.sessions.set(sessionId, t); send({ method: 'Target.attachedToTarget', params: { sessionId, targetInfo: t, waitingForDebugger: waiting } }); return sessionId; };
    f.open = (targetId, extra = {}) => { const t = { targetId, type: 'page', url: 'about:blank', browserContextId: 'D0', ...extra }; f.targets.set(targetId, t); return attach(t, true); };   // extra may carry its browserContextId
    ws.on('message', (d) => {
      const m = JSON.parse(String(d));
      if (f.heldIn && f.heldIn.method === m.method) { setTimeout(() => take(m), f.heldIn.ms); return; }   // r6534 PLACED: a method's messages taken in LATE (a stall in the window between the hold's send and this browser's read)
      take(m);
    });
    const take = (m) => {
      f.calls.push({ ...m, at: Date.now(), conn: f.conns });
      const answer = (result = {}) => send({ id: m.id, result });
      if (m.method === 'Target.setAutoAttach') { if (f.mode.autoAttach === 'never') return; for (const t of f.targets.values()) attach(t, f.paused.has(t.targetId)); return answer(); }
      if (m.method === 'Target.getTargets') return answer({ targetInfos: [...f.targets.values()] });
      if (m.method === 'Target.attachToTarget') { const s = `S${++f.sid}`; f.sessions.set(s, f.targets.get(String(m.params.targetId)) || {}); return answer({ sessionId: s }); }
      if (m.method === 'Browser.setPermission') { if (f.mode.permission === 'refuse') return send({ id: m.id, error: { code: -32000, message: 'refused (a stand-in)' } }); if (f.mode.permission === 'never') return; if (f.mode.permission === 'delay') { setTimeout(() => answer(), f.permDelayMs || 150); return; } }   // r2311: a browser that answers its permission calls late or never
      if (m.method === 'Emulation.setGeolocationOverride') { if (f.mode.place === 'never') return; if (f.mode.place === 'delay') { setTimeout(() => answer(), f.placeDelayMs || 150); return; } if (f.mode.place === 'refuse') return send({ id: m.id, error: { code: -32000, message: 'refused (a stand-in)' } }); return answer(); }
      if (m.method === 'Target.closeTarget') { if (f.mode.close === 'never') return; f.closed.push(m.params.targetId); f.targets.delete(m.params.targetId); return answer({ success: true }); }
      return answer();
    };
  });
  f.dropAll = () => { for (const s of f.sockets) { try { s.terminate(); } catch { /* gone */ } } f.sockets = []; };
  f.close = () => new Promise((r) => { f.dropAll(); wss.close(() => r()); });
  return f;
}
const of = (f, method, pred = () => true) => f.calls.filter((c) => c.method === method && pred(c));
const idx = (f, method, pred = () => true) => f.calls.findIndex((c) => c.method === method && pred(c));
const quiet = { log() { }, warn() { }, error() { } };

async function legsOf(G, only = null, { heldIn = null } = {}) {
  const out = {};
  const evs = [];
  const run = (k) => !only || only.includes(k);
  // ① + ② a place: the tab at the arm placed before the arm answers; a new tab paused, placed, THEN released; no permission given
  if (run('place')) {
    const f = await fakeBrowser();
    const h = G.create({ WebSocketImpl: WebSocket, log: quiet, boundMs: 400, closeMs: 300, armMs: 3000, rearmMs: [40, 80], onEvent: (e) => evs.push(e) });
    const r = await h.arm('bp-00000001', { url: () => f.url, plan: PLACE });
    const t0Override = idx(f, 'Emulation.setGeolocationOverride');
    out.armOk = r.ok === true;
    out.firstTabPlaced = t0Override >= 0 && J(f.calls[t0Override].params) === J({ latitude: 12.5, longitude: 45.25, accuracy: 50 });
    const sid = f.open('T1');
    await until(() => idx(f, 'Runtime.runIfWaitingForDebugger', (c) => c.sessionId === sid) >= 0, 1000);
    const iO = idx(f, 'Emulation.setGeolocationOverride', (c) => c.sessionId === sid), iR = idx(f, 'Runtime.runIfWaitingForDebugger', (c) => c.sessionId === sid);
    out.placeOrder = iO >= 0 && iR > iO;
    // B-23e3 unit (a) (主开发 r9705): THE HOLD's OWN «PLACE SET» ANSWER, read only — the new tab T1 placed; a profile with no hold: null at
    // once (nothing to wait for); a tab never placed: false at the bound
    { const wp = await h.whenPlaced('bp-00000001', 'T1', { ms: 400 }), order = [];
      const [wb, wn] = await Promise.all([h.whenPlaced('bp-00000001', 'TNEVER', { ms: 60 }).then((v) => { order.push('bound'); return v; }), h.whenPlaced('bp-0000ffff', 'T1', { ms: 400 }).then((v) => { order.push('no hold'); return v; })]);   // by ORDER, never a span against a literal
      out.whenPlaced = { wp, wn, wb, order }; out.placedAnswers = wp.placed === true && wn.placed === null && wn.why === 'no place held' && order[0] === 'no hold' && wb.placed === false && wb.why === 'the bound'; }
    out.noPermission = of(f, 'Browser.setPermission', (c) => c.params.setting === 'granted').length === 0 && of(f, 'Browser.setPermission', (c) => c.params.setting === 'denied' && !c.params.origin).length >= 1;   // B-9584 (B): no grant without a listed site; the every-origin denial on its own socket
    out.held = J(h.heldOf('bp-00000001')) === J({ ...PLACE, sites: [] }) && h.factOf('bp-00000001').state === 'held';
    // ⑤ lost ⇒ said, armed again on its own, every open tab placed again and THEN released
    const n0 = f.calls.length;
    f.dropAll();
    await until(() => evs.some((e) => e.kind === 'held' && e.after === 'lost'), 2000);
    out.lostSaid = evs.some((e) => e.kind === 'lost' && e.profileId === 'bp-00000001');
    out.heldAgain = evs.some((e) => e.kind === 'held' && e.after === 'lost') && f.conns === 2 && f.calls.slice(n0).some((c) => c.method === 'Emulation.setGeolocationOverride');
    await until(() => f.calls.slice(n0).filter((c) => c.conn === 2 && c.method === 'Runtime.runIfWaitingForDebugger').length >= 2, 1000);
    { const again = f.calls.slice(n0).filter((c) => c.conn === 2); const sids = [...new Set(again.filter((c) => c.method === 'Emulation.setGeolocationOverride').map((c) => c.sessionId))];
      out.rearmReleased = sids.length >= 2 && sids.every((x) => { const a = again.findIndex((c) => c.method === 'Emulation.setGeolocationOverride' && c.sessionId === x), b = again.findIndex((c) => c.method === 'Runtime.runIfWaitingForDebugger' && c.sessionId === x); return a >= 0 && b > a; }); }
    out.noValueInEvents = !evs.some((e) => /12\.5|45\.25/.test(J(e)));
    // ⑤ tries spent ⇒ down (said; the tabs stay on the stored denial)
    f.refuseConnect = true; f.dropAll();
    await until(() => evs.some((e) => e.kind === 'down'), 2000);
    out.down = evs.some((e) => e.kind === 'down' && e.profileId === 'bp-00000001');
    // B-23e3 unit (a)'s small follow (主开发 r9875 (a)): a hold that is DOWN is answered AT ONCE, said as not placed (no wait that cannot
    // be won) — judged by ORDER against a profile with no hold, which answers at once by itself
    { const order = [], pd = h.whenPlaced('bp-00000001', 'TNEW', { ms: 400 }).then((v) => { order.push('down'); return v; }), pn = h.whenPlaced('bp-0000ffff', 'TNEW', { ms: 400 }).then((v) => { order.push('no hold'); return v; });
      const [vd] = await Promise.all([pd, pn]); out.downAnswered = { vd, order }; out.downAtOnce = order[0] === 'down' && vd.placed === false && vd.why === 'the hold is down'; }
    h.dispose(); await f.close();
  }
  // ③ THE BOUND: a place refused, or not answered inside it ⇒ the tab RELEASED unplaced (it runs denied by the stored setting) and SAID — never held for good
  for (const mode of run('bound') ? ['never', 'refuse'] : []) {
    const f = await fakeBrowser({ pages: [] });
    const e2 = [];
    const h = G.create({ WebSocketImpl: WebSocket, log: quiet, boundMs: 300, closeMs: 300, armMs: 3000, rearmMs: [40], onEvent: (e) => e2.push(e) });
    await h.arm('bp-00000003', { url: f.url, plan: PLACE });
    f.mode.place = mode;
    const t0 = Date.now(), sid = f.open('T3');
    await until(() => idx(f, 'Runtime.runIfWaitingForDebugger', (c) => c.sessionId === sid) >= 0, 1000);
    const ms = Date.now() - t0;
    out[`${mode}Released`] = idx(f, 'Runtime.runIfWaitingForDebugger', (c) => c.sessionId === sid) >= 0 && ms < (mode === 'never' ? 300 + 400 : 300);   // a refusal released before its bound (300 ms) would have run out
    out[`${mode}NeverClosed`] = of(f, 'Target.closeTarget').length === 0;
    out[`${mode}Said`] = e2.some((e) => e.kind === 'unplaced' && e.why === (mode === 'never' ? 'not answered' : 'refused') && e.opened === true) && h.factOf('bp-00000003').unplaced === 1;
    out[`${mode}Ms`] = ms;
    h.dispose(); await f.close();
  }
  // a socket that dies MID-JOB (its place never answered) files no «unplaced» — the next arm takes the tab
  if (run('midjob')) {
    const f = await fakeBrowser({ pages: [] });
    const e3 = [];
    const h = G.create({ WebSocketImpl: WebSocket, log: quiet, boundMs: 5000, closeMs: 300, armMs: 3000, rearmMs: [5000], onEvent: (e) => e3.push(e) });
    await h.arm('bp-00000004', { url: f.url, plan: PLACE });
    f.mode.place = 'never';
    f.open('T4');
    await sleep(120);
    f.dropAll();
    await until(() => e3.some((e) => e.kind === 'lost'), 1500);
    await sleep(100);
    out.midJobQuiet = e3.some((e) => e.kind === 'lost') && !e3.some((e) => e.kind === 'unplaced');
    h.dispose(); await f.close();
  }
  // r1264 must 2: the browser MOVED (a relaunch on a new address) ⇒ the re-arm reaches it there (the url is the record's, read at each try)
  if (run('moved')) {
    const f1 = await fakeBrowser(), f2 = await fakeBrowser();
    let cur = f1.url;
    const e4 = [];
    const h = G.create({ WebSocketImpl: WebSocket, log: quiet, boundMs: 300, closeMs: 300, armMs: 3000, rearmMs: [40, 80, 160], onEvent: (e) => e4.push(e) });
    await h.arm('bp-00000006', { url: () => cur, plan: PLACE });
    cur = f2.url;                // the record now names the relaunched browser
    h.rearmNow('bp-00000006');   // the keeper's word at the heal
    await until(() => e4.some((e) => e.kind === 'held' && e.after === 'lost'), 2000);
    out.movedHeld = f2.conns === 1 && f1.conns === 1 && of(f2, 'Emulation.setGeolocationOverride').length >= 1 && !e4.some((e) => e.kind === 'down');
    h.dispose(); await f1.close(); await f2.close();
  }
  // the arm's timer ends its socket (never a second auto-attach beside the next try)
  if (run('timer')) {
    const f = await fakeBrowser();
    f.mode.autoAttach = 'never';
    const h = G.create({ WebSocketImpl: WebSocket, log: quiet, boundMs: 300, closeMs: 300, armMs: 400, rearmMs: [5000] });
    const r = await h.arm('bp-00000007', { url: f.url, plan: PLACE });
    await until(() => f.gone >= 1, 1000);
    out.timerEnds = r.ok === false && f.gone === 1;
    h.dispose(); await f.close();
  }
  // r1707 (8): the arm's timer on the RE-ARM path ends its own socket — never a second auto-attach left open beside the next try
  if (run('retimer')) {
    const f = await fakeBrowser();
    const h = G.create({ WebSocketImpl: WebSocket, log: quiet, boundMs: 2000, closeMs: 300, armMs: 150, rearmMs: [40, 300] });   // a call's bound far past the arm's timer: only the TIMER can end a re-arm's socket in time (else the open handler's own refusal closes it, and the RED could not bite)
    const r = await h.arm('bp-00000008', { url: f.url, plan: PLACE });
    f.mode.autoAttach = 'never';
    f.dropAll();                                  // lost: its re-arms' auto-attach is never answered
    await until(() => f.conns >= 3, 3000);        // the second try connected (the first try's timer ran out well before)
    await sleep(50);
    out.retimerOpen = f.conns - f.gone;           // the sockets still open on the browser: the second try's alone
    out.retimerEnds = r.ok === true && f.conns >= 3 && out.retimerOpen === 1;
    h.dispose(); await f.close();
  }
  // r1707 (7): rearmNow after «down» (every try spent) starts the re-arm itself and reaches the relaunched browser
  if (run('downmoved')) {
    const f1 = await fakeBrowser(), f2 = await fakeBrowser();
    let cur = f1.url;
    const e5 = [];
    const h = G.create({ WebSocketImpl: WebSocket, log: quiet, boundMs: 300, closeMs: 300, armMs: 1000, rearmMs: [40, 80], onEvent: (e) => e5.push(e) });
    await h.arm('bp-00000009', { url: () => cur, plan: PLACE });
    f1.refuseConnect = true; f1.dropAll();
    await until(() => e5.some((e) => e.kind === 'down'), 3000);
    cur = f2.url;                                 // the heal relaunched Chrome on a new address
    h.rearmNow('bp-00000009');
    await until(() => e5.some((e) => e.kind === 'held' && e.after === 'lost'), 1500);   // a held browser comes back in ~100 ms here; the RED spends this bound
    out.downMovedHeld = e5.some((e) => e.kind === 'down') && f2.conns === 1 && e5.some((e) => e.kind === 'held' && e.after === 'lost') && (h.factOf('bp-00000009') || {}).state === 'held';
    h.dispose(); await f1.close(); await f2.close();
  }
  // r1707 (7): the open handler's race — a re-arm whose socket goes WHILE its tabs are being placed is never said «held»
  if (run('race')) {
    const f = await fakeBrowser();
    const e6 = [];
    const h = G.create({ WebSocketImpl: WebSocket, log: quiet, boundMs: 1500, closeMs: 300, armMs: 4000, rearmMs: [40, 80], onEvent: (e) => e6.push(e) });
    await h.arm('bp-0000000a', { url: f.url, plan: PLACE });
    f.mode.place = 'never';
    f.dropAll();                                                                   // lost: the re-arm's tab waits on a place never answered
    await until(() => f.calls.some((c) => c.conn === 2 && c.method === 'Emulation.setGeolocationOverride'), 2000);
    f.refuseConnect = true; f.dropAll();                                           // its socket goes while the open handler waits on that job
    await until(() => e6.some((e) => e.kind === 'down'), 2000);
    out.raceQuiet = e6.some((e) => e.kind === 'down') && !e6.some((e) => e.kind === 'held' && e.after === 'lost');
    h.dispose(); await f.close();
  }
  // B-9584 (B, 主开发 r1898): A LISTED SITE — the place on every open tab FIRST, then (on the hold's own socket) the every-origin denial
  // and the listed grant; a tab the hold could not place is CLOSED (never released); a new context's grants after its tab's place and
  // before its release; a re-arm grants again on its new socket, after its places
  if (run('sites')) {
    const f = await fakeBrowser();
    const e7 = [];
    const SITE = 'http://127.0.0.1:9';
    const h = G.create({ WebSocketImpl: f.WS, log: quiet, boundMs: 600, closeMs: 300, armMs: 3000, rearmMs: [40, 80], onEvent: (e) => e7.push(e) });   // 主开发 r9022: f.WS — what the hold sent is counted
    f.mode.place = 'delay'; f.placeDelayMs = 150;   // the browser answers each place 150 ms late: a grant sent before that answer is seen
    const r = await h.arm('bp-0000000b', { url: () => f.url, plan: { ...PLACE, sites: [SITE + '/a/path', SITE] } });
    const iPlace = idx(f, 'Emulation.setGeolocationOverride'), iDeny = idx(f, 'Browser.setPermission', (c) => c.params.setting === 'denied' && !c.params.origin), iGrant = idx(f, 'Browser.setPermission', (c) => c.params.setting === 'granted');
    out.sitesOrder = r.ok === true && iPlace >= 0 && iDeny > iPlace && iGrant > iDeny && f.calls[iDeny].at - f.calls[iPlace].at >= 140;   // the grants only once the place was ANSWERED
    out.sitesExact = J(of(f, 'Browser.setPermission', (c) => c.params.setting === 'granted').map((c) => c.params.origin)) === J([SITE]) && J(h.heldOf('bp-0000000b').sites) === J([SITE]);
    // a new context: its tab placed, then its grants, then its release
    const sidC = f.open('T10', { browserContextId: 'C2' });
    await until(() => idx(f, 'Runtime.runIfWaitingForDebugger', (c) => c.sessionId === sidC) >= 0, 1000);
    const cO = idx(f, 'Emulation.setGeolocationOverride', (c) => c.sessionId === sidC), cG = idx(f, 'Browser.setPermission', (c) => c.params.browserContextId === 'C2' && c.params.setting === 'granted'), cR = idx(f, 'Runtime.runIfWaitingForDebugger', (c) => c.sessionId === sidC);
    out.sitesNewCtx = cO >= 0 && cG > cO && cR > cG;
    // a tab whose place is refused, with sites on the list: CLOSED, never released, said with its target id (no value)
    f.mode.place = 'refuse';
    const sidX = f.open('T11');
    await until(() => f.closed.includes('T11'), 1000);
    out.sitesClosed = f.closed.includes('T11') && idx(f, 'Runtime.runIfWaitingForDebugger', (c) => c.sessionId === sidX) < 0 && e7.some((e) => e.kind === 'closed' && e.targetId === 'T11' && e.shut === true) && !e7.some((e) => e.kind === 'unplaced');
    // the hold lost and armed again: on the new socket, every place before its grants
    f.mode.place = 'ok';
    const n0 = f.calls.length;
    f.paused.add('T0');   // r1898 (7): a tab the dead socket left PAUSED
    if (heldIn) f.heldIn = heldIn;   // 主开发 r9022 PLACED (the twin's control): the re-arm's releases taken in late
    f.dropAll();
    await until(() => e7.some((e) => e.kind === 'held' && e.after === 'lost'), 2000);
    // 主开发 r9022 (hosted run 47528014007, a first try): «held» is said right after the releases are SENT (a release has no answer
    // the hold waits for), and this browser reads them on a later turn of the loop: a 10-ms poll falling due between the two read
    // none (the flag false, the order right). The verdict waits on its FACT, r6534's form: every call the hold sent on its new
    // socket reached this browser
    const rearmOf = () => {
      const again = f.calls.slice(n0).filter((c) => c.conn === 2);
      const aPlaceLast = again.map((c) => c.method).lastIndexOf('Emulation.setGeolocationOverride'), aGrantFirst = again.findIndex((c) => c.method === 'Browser.setPermission' && c.params.setting === 'granted');
      const aRel = again.map((c, i) => (c.method === 'Runtime.runIfWaitingForDebugger' ? i : -1)).filter((i) => i >= 0);
      const ctxOf = (sid) => String((f.sessions.get(String(sid)) || {}).browserContextId || '');
      return { order: aGrantFirst > aPlaceLast && aPlaceLast >= 0, release: aGrantFirst >= 0 && aRel.length > 0 && aRel.every((i) => { const cx = ctxOf(again[i].sessionId); const g = again.findIndex((c) => c.method === 'Browser.setPermission' && c.params.setting === 'granted' && String(c.params.browserContextId || '') === cx); return g >= 0 && i > g; }) };   // each paused tab released only once ITS context's grants are set
    };
    out.sitesRearmReleaseAtHeld = rearmOf().release;   // the form read at «held» (kept for its placed control)
    out.sitesRearmArrived = await until(() => { const w2 = f.wsN[1]; return !!w2 && f.calls.filter((c) => c.conn === 2).length >= w2.sentN; }, 5000);
    const ra = rearmOf();
    out.sitesRearm = ra.order;
    out.sitesRearmRelease = out.sitesRearmArrived && ra.release;
    out.noOriginInEvents = !e7.some((e) => /127\.0\.0\.1:9/.test(J(e)));
    h.dispose(); await f.close();
  }
  // an arm with no loopback address or nothing to hold — never armed; «blocked» is no hold (the stored denial alone)
  if (run('refused')) {
    const h = G.create({ WebSocketImpl: WebSocket, log: quiet });
    const a = await h.arm('bp-00000005', { url: 'ws://203.0.113.9:9222/devtools/browser/x', plan: PLACE });
    const b = await h.arm('bp-00000005', { url: 'ws://127.0.0.1:9/devtools/browser/x', plan: null });
    const c = await h.arm('bp-00000005', { url: 'ws://127.0.0.1:9/devtools/browser/x', plan: { kind: 'blocked' } });
    out.refusedArm = a.ok === false && a.code === 'place_not_held' && b.ok === false && c.ok === false && h.heldOf('bp-00000005') === null;
  }
  // r2311 MUST (2): A CONTEXT HOLDING A TAB THE HOLD COULD NEITHER PLACE NOR CLOSE has no grant — (a) the default context, named by its
  // id (as the browser names it), is never granted under the empty name; (b) a context ALREADY granted has its listed origins set back
  // to «denied» at once
  const SITE_T = 'http://127.0.0.1:9';
  if (run('taintD')) {
    const SITE = SITE_T;
    const f = await fakeBrowser({ pages: [{ targetId: 'T0', type: 'page', url: 'about:blank', browserContextId: 'D' }] });
    // r6534 (B-3dbd, lane bl-tests-a): the arm's bound is generous (it only ends an arm that will never answer); the verdict waits on
    // its FACT — every call the hold sent has reached the browser. The release judged at the arm's answer: a grant call sent past its
    // own bound (300 ms) and not yet read by this browser was not there, so the empty-name copy's grant read as none (its RED green)
    const h = G.create({ WebSocketImpl: f.WS, log: quiet, boundMs: 300, closeMs: 100, armMs: 60000, rearmMs: [600000] });
    f.mode.place = 'refuse'; f.mode.close = 'never';
    if (heldIn) f.heldIn = heldIn;
    const r = await h.arm('bp-0000000d', { url: () => f.url, plan: { ...PLACE, sites: [SITE] } });
    const none = () => of(f, 'Browser.setPermission', (c) => c.params.setting === 'granted').length === 0 && of(f, 'Browser.setPermission', (c) => !c.params.browserContextId).length === 0;
    out.taintDefaultAtAnswer = none();   // the release's form, judged at the arm's answer (kept for its RED CONTROL)
    out.taintDArrived = await until(() => f.calls.length >= f.sent, 10000);
    out.taintDefault = r.ok === true && out.taintDArrived && none();
    h.dispose(); await f.close();
  }
  if (run('taintG')) {
    const SITE = SITE_T;
    const f2 = await fakeBrowser({ pages: [{ targetId: 'T0', type: 'page', url: 'about:blank', browserContextId: 'D' }] }), e = [];
    const h2 = G.create({ WebSocketImpl: WebSocket, log: quiet, boundMs: 300, closeMs: 100, armMs: 3000, rearmMs: [600000], onEvent: (x) => e.push(x) });
    const r2 = await h2.arm('bp-0000000e', { url: () => f2.url, plan: { ...PLACE, sites: [SITE] } });
    const granted0 = of(f2, 'Browser.setPermission', (c) => c.params.setting === 'granted' && c.params.browserContextId === 'D').length === 1;
    f2.mode.place = 'refuse'; f2.mode.close = 'never';
    const n0 = f2.calls.length, back = () => f2.calls.slice(n0).some((c) => c.method === 'Browser.setPermission' && c.params.setting === 'denied' && c.params.origin === SITE && c.params.browserContextId === 'D');
    const told = () => e.some((x) => x.kind === 'closed' && x.targetId === 'T5' && x.shut === false);   // said only once the take-back is answered
    f2.open('T5', { browserContextId: 'D' });
    await until(() => back() && told(), 1000);
    out.taintGranted = r2.ok === true && granted0 && back() && told();
    h2.dispose(); await f2.close();
  }
  // r2311 (small): THE GRANT PHASE's OWN BOUND — a browser that never answers its permission calls holds the arm for the phase's bound
  // (300 ms here), never twenty sites × the call bound; every site not granted is counted, the tab still released. The bound is the
  // hold's OWN call bound handed to it (GB_CALL_MS): the arm answers inside ONE call's bound, never twenty (its RED waits a whole one
  // on the first call alone) — the mechanism's constant, never a literal clock (test-ci-gate §2e)
  if (run('gbound')) {
    const GB_CALL_MS = 900;
    const f = await fakeBrowser();
    const SITES = Array.from({ length: 20 }, (_, i) => `https://s${i}.example`);
    const h = G.create({ WebSocketImpl: WebSocket, log: quiet, boundMs: GB_CALL_MS, closeMs: 300, armMs: 8000, grantMs: 300, rearmMs: [600000] });
    f.mode.permission = 'never';
    const t0 = Date.now();
    const r = await h.arm('bp-0000000f', { url: () => f.url, plan: { ...PLACE, sites: SITES } });
    const ms = Date.now() - t0;
    await until(() => idx(f, 'Runtime.runIfWaitingForDebugger') >= 0, 1000);   // the release reaches the fake a moment after the arm answers
    const fact = h.factOf('bp-0000000f');
    out.grantBound = r.ok === true && ms < GB_CALL_MS && !!fact && fact.ungranted === 20 && idx(f, 'Runtime.runIfWaitingForDebugger') >= 0;
    out.grantBoundMs = ms;
    h.dispose(); await f.close();
  }
  // r2311 (lens 2): TWO TABS BORN AT ONCE IN A NEW CONTEXT — the second waits for the first one's grants (still in flight), never
  // released before them
  if (run('twotabs')) {
    const f = await fakeBrowser();
    const h = G.create({ WebSocketImpl: WebSocket, log: quiet, boundMs: 1500, closeMs: 300, armMs: 3000, rearmMs: [600000] });
    await h.arm('bp-00000010', { url: () => f.url, plan: { ...PLACE, sites: ['http://127.0.0.1:9'] } });
    f.mode.permission = 'delay'; f.permDelayMs = 120;
    const sA = f.open('TA', { browserContextId: 'C3' }), sB = f.open('TB', { browserContextId: 'C3' });
    await until(() => [sA, sB].every((s) => idx(f, 'Runtime.runIfWaitingForDebugger', (c) => c.sessionId === s) >= 0), 3000);
    const lastGrant = f.calls.filter((c) => c.method === 'Browser.setPermission' && c.params.browserContextId === 'C3').pop();
    const rel = [sA, sB].map((s) => f.calls.find((c) => c.method === 'Runtime.runIfWaitingForDebugger' && c.sessionId === s));
    out.twoTabs = !!lastGrant && lastGrant.params.setting === 'granted' && rel.every((c) => !!c && c.at >= lastGrant.at + 100);   // its answer came 120 ms after it was sent
    h.dispose(); await f.close();
  }
  // r2497 (3): A TARGET THAT NAMES NO BROWSER CONTEXT is never granted (a grant with no id is the default context's, whatever it holds):
  // no permission call at all, the tab still placed and released
  if (run('noctx')) {
    const f = await fakeBrowser({ pages: [{ targetId: 'T0', type: 'page', url: 'about:blank' }] });
    const h = G.create({ WebSocketImpl: WebSocket, log: quiet, boundMs: 300, closeMs: 100, armMs: 3000, rearmMs: [600000] });
    const r = await h.arm('bp-00000011', { url: () => f.url, plan: { ...PLACE, sites: [SITE_T] } });
    await until(() => idx(f, 'Runtime.runIfWaitingForDebugger') >= 0, 1000);
    out.noCtx = r.ok === true && of(f, 'Browser.setPermission').length === 0 && idx(f, 'Emulation.setGeolocationOverride') >= 0 && idx(f, 'Runtime.runIfWaitingForDebugger') >= 0;
    h.dispose(); await f.close();
  }
  // r2497 (4): THE TAKE-BACK's CALLS share one deadline — every listed origin's «denied» sent at once (five sites, a browser that no longer
  // answers its permission calls): the tab is said closed after about ONE call bound, never five
  // the take-back's bound is the hold's own constants handed to it: under three call bounds and the close's (TB_CALL_MS, TB_CLOSE_MS),
  // where five calls one by one take five call bounds and the close's — the mechanism's constants, never a literal clock (§2e)
  if (run('taintBound')) {
    const TB_CALL_MS = 300, TB_CLOSE_MS = 100;
    const SITES = Array.from({ length: 5 }, (_, i) => `https://t${i}.example`);
    const f = await fakeBrowser({ pages: [{ targetId: 'T0', type: 'page', url: 'about:blank', browserContextId: 'D' }] }), e = [];
    const h = G.create({ WebSocketImpl: WebSocket, log: quiet, boundMs: TB_CALL_MS, closeMs: TB_CLOSE_MS, armMs: 3000, rearmMs: [600000], onEvent: (x) => e.push(x) });
    await h.arm('bp-00000012', { url: () => f.url, plan: { ...PLACE, sites: SITES } });
    f.mode.permission = 'never'; f.mode.place = 'refuse'; f.mode.close = 'never';
    const n0 = f.calls.length, t0 = Date.now(), told = () => e.some((x) => x.kind === 'closed' && x.targetId === 'T6');
    f.open('T6', { browserContextId: 'D' });
    await until(told, 4000);
    const ms = Date.now() - t0, sent = f.calls.slice(n0).filter((c) => c.method === 'Browser.setPermission' && c.params.setting === 'denied' && c.params.origin).length;
    out.taintBound = told() && ms < 3 * TB_CALL_MS + TB_CLOSE_MS && sent === 5; out.taintBoundMs = ms;
    h.dispose(); await f.close();
  }
  // r2311 (i) THE HOLD GRANTS AGAIN on its own live socket (after another client reset or left); not held ⇒ nothing. (ii) after every
  // grant job with a list, how many were not given — told (no origin)
  if (run('regrant')) {
    const f = await fakeBrowser(), e = [];
    const h = G.create({ WebSocketImpl: WebSocket, log: quiet, boundMs: 300, closeMs: 100, armMs: 3000, rearmMs: [600000], onEvent: (x) => e.push(x) });
    await h.arm('bp-00000013', { url: () => f.url, plan: { ...PLACE, sites: [SITE_T] } });
    const okAtArm = e.some((x) => x.kind === 'grants' && x.failed === 0 && x.of === 1);
    const n0 = f.calls.length;
    const again = await h.regrant('bp-00000013');
    const after = f.calls.slice(n0).filter((c) => c.method === 'Browser.setPermission' && c.params.browserContextId === 'D0');
    out.regrantGrants = again === true && after.some((c) => c.params.setting === 'denied' && !c.params.origin) && after.some((c) => c.params.setting === 'granted' && c.params.origin === SITE_T);
    f.mode.permission = 'refuse';
    const e0 = e.length;
    await h.regrant('bp-00000013');
    const failedEv = e.slice(e0).find((x) => x.kind === 'grants');
    out.grantsTold = okAtArm && !!failedEv && failedEv.failed === 1 && failedEv.of === 1 && !/127\.0\.0\.1:9/.test(JSON.stringify(e));
    f.mode.permission = 'ok';
    f.dropAll();
    await until(() => h.factOf('bp-00000013') && h.factOf('bp-00000013').state !== 'held', 1000);
    out.regrantNotHeld = (await h.regrant('bp-00000013')) === false && (await h.regrant('bp-0000dead')) === false;
    h.dispose(); await f.close();
  }
  // r2767 REQUIRED: A CONTEXT ONCE GRANTED ON THIS SOCKET IS ALWAYS TAKEN BACK WHEN TAINTED — a regrant in flight (its answers slow) has
  // cleared the jobs; a tab opening in the second context, neither placed nor closed, before the regrant reaches it: the take-back runs
  if (run('regrantTaint')) {
    const f = await fakeBrowser(), e = [];
    const h = G.create({ WebSocketImpl: WebSocket, log: quiet, boundMs: 600, closeMs: 100, armMs: 3000, rearmMs: [600000], onEvent: (x) => e.push(x) });
    await h.arm('bp-00000014', { url: () => f.url, plan: { ...PLACE, sites: [SITE_T] } });
    f.open('T20', { browserContextId: 'C4' });
    await until(() => of(f, 'Browser.setPermission', (c) => c.params.browserContextId === 'C4' && c.params.setting === 'granted').length === 1, 1000);   // C4 granted on this socket
    f.mode.permission = 'delay'; f.permDelayMs = 150;
    const pending = h.regrant('bp-00000014');   // in flight: D0's denial and grant first (150 ms each), C4 after them
    await sleep(40);
    f.mode.place = 'refuse'; f.mode.close = 'never';
    const n0 = f.calls.length;
    f.open('T21', { browserContextId: 'C4' });
    const back = () => f.calls.slice(n0).some((c) => c.method === 'Browser.setPermission' && c.params.setting === 'denied' && c.params.origin === SITE_T && c.params.browserContextId === 'C4');
    await until(back, 1500);
    await pending;
    out.regrantTaint = back() && e.some((x) => x.kind === 'closed' && x.targetId === 'T21' && x.shut === false);
    h.dispose(); await f.close();
  }
  return out;
}

console.log('— B-9584 U2c: the place hold over a fake browser endpoint (on top of the profile\'s own stored denial)');
ok(J(GH.planOf({ kind: 'place', latitude: 12.5, longitude: 45.25, accuracy: 100 })) === J({ kind: 'place', latitude: 12.5, longitude: 45.25, accuracy: 100, sites: [] }) && GH.planOf({ kind: 'blocked' }) === null
  && GH.planOf(null) === null && GH.planOf({ kind: 'place', latitude: 95, longitude: 0, accuracy: 10 }) === null && GH.planOf({ kind: 'place', latitude: 1, longitude: 2 }) === null,
  '⑥ planOf: a place in range with its accuracy only; «blocked» is no hold (the profile\'s own stored denial alone); nothing, out of range, no accuracy ⇒ null', null);
ok(J(GH.overrideOf(PLACE)) === J({ latitude: 12.5, longitude: 45.25, accuracy: 50 }), '⑥ overrideOf: the place with its accuracy', null);
ok(J(GH.planOf({ ...PLACE, sites: ['https://B.example/x', 'https://a.example'] }).sites) === J(['https://a.example', 'https://b.example']) && J(GH.planOf({ ...PLACE, sites: ['*.example.com'] }).sites) === '[]' && J(GH.planOf(PLACE).sites) === '[]', '(B) planOf: the sites judged again at the hold (exact origins, sorted); a list that does not pass gives NO site the place', null);
const R = await legsOf(GH);
ok(R.armOk && R.firstTabPlaced, '② the tab open at the arm (the start\'s first blank) has its place BEFORE the arm answers', R);
ok(R.placeOrder, '① a new tab is paused, its place set, THEN released (Runtime.runIfWaitingForDebugger after the override)', R);
ok(!!R.placedAnswers, 'B-23e3 unit (a) (r9705): the hold\'s own «place set» answer, read only — a placed tab answers placed; a profile with no hold answers null at once; a tab never placed answers false at the bound', R.whenPlaced);
ok(!!R.downAtOnce, 'B-23e3 unit (a)\'s small follow (r9875 (a)): a hold that is DOWN (its re-arms spent) answers «not placed» AT ONCE — before a profile with no hold answers; never the bound', R.downAnswered);
ok(R.noPermission && R.held, '① the hold gives NO grant without a listed site — only its every-origin denial on its own socket (the stored denial stands under the place); it names its plan', R);
ok(R.neverReleased && R.neverNeverClosed && R.neverSaid, `③ THE BOUND: a place not answered within it ⇒ the tab RELEASED unplaced (${R.neverMs} ms for a 300 ms bound) — it runs denied by the stored setting, never closed — and said («not answered»)`, R);
ok(R.refuseReleased && R.refuseNeverClosed && R.refuseSaid, `③ a place REFUSED by the browser ⇒ the tab released unplaced at once (${R.refuseMs} ms), said («refused»)`, R);
ok(R.midJobQuiet, '③ a socket that dies mid-job files NO «unplaced» (the tab waits for the next arm — never a false word)', R);
ok(R.lostSaid && R.heldAgain && R.rearmReleased && R.noValueInEvents, '⑤ the hold LOST ⇒ said, armed again on its own, every open tab placed again and THEN released («held» after «lost»); no event carries a value of the place', R);
ok(R.down, '⑤ its tries spent (the browser takes no new socket) ⇒ «down» (said; the tabs stay on the stored denial)', R);
ok(R.movedHeld, 'r1264 must 2: the browser relaunched on a NEW address ⇒ the re-arm reaches it THERE (the record\'s address, read at each try), never «down» against the dead one', R);
ok(R.timerEnds, 'the arm\'s timer ends its own socket (never a second auto-attach beside the next try)', R);
ok(R.retimerEnds, `r1707 (8): the arm's timer on the RE-ARM path ends its own socket — one socket open on the browser while the next try runs (${R.retimerOpen})`, R);
ok(R.downMovedHeld, 'r1707 (7): rearmNow after «down» (every try spent) starts the re-arm itself and reaches the relaunched browser — its place held again', R);
ok(R.raceQuiet, 'r1707 (7): a re-arm whose socket goes while its tabs are placed is never said «held» over a dead socket (no false «given again»)', R);
ok(R.sitesOrder && R.sitesExact, 'B-9584 (B): a listed site — every open tab holds the place FIRST, then the every-origin denial, then the grant of the EXACT origin (a path dropped, once), on the hold\'s own socket', R);
ok(R.sitesNewCtx, '(B) a new browser context: its tab placed, THEN its grants, THEN its release', R);
ok(R.sitesClosed, '(B) with sites on the list, a tab whose place is refused is CLOSED (never released), said with its target id', R);
ok(R.taintDefault, 'r2311 (2a) a tab in the DEFAULT context (named by its id) that the hold could neither place nor close: no grant reaches that context — none under the empty name (judged once every call the hold sent reached the browser, r6534)', R);
ok(R.taintGranted, 'r2311 (2b) a context ALREADY granted that then holds a tab the hold could neither place nor close: its listed origins set back to «denied» there at once (the tab said closed: false)', R);
ok(R.grantBound, `r2311 (small) the grant phase has its OWN bound: a browser that never answers its permission calls held the arm ${R.grantBoundMs} ms for twenty sites (the phase\'s bound 300 ms; inside ONE call\'s bound, 900 ms, never twenty), every site counted ungranted, the tab still released`, R);
ok(R.twoTabs, 'r2311 two tabs born at once in a NEW context: the second waits for the first one\'s grants still in flight — neither is released before them', R);
ok(R.noCtx, 'r2497 (3) a target that names NO browser context: never granted (no permission call at all — a grant with no id is the default context\'s), the tab still placed and released', R);
ok(R.taintBound, `r2497 (4) the take-back's calls share ONE deadline: five listed origins set back to «denied» at once, the tab said closed after ${R.taintBoundMs} ms (under three call bounds of 300 ms and the close\'s 100 ms; one by one, five bounds)`, R);
ok(R.regrantGrants && R.regrantNotHeld, 'r2311 (i) the hold GRANTS AGAIN on its own live socket (the every-origin denial, then the listed origin) — after another client reset or left; a hold not held, or none, does nothing', R);
ok(R.grantsTold, 'r2311 (ii) after every grant job with a list: how many sites were not given the place, told (0 at a good arm, 1 when the browser refused) — never an origin', R);
ok(R.regrantTaint, 'r2767 REQUIRED: a context once granted on this socket is ALWAYS taken back when tainted — a regrant in flight had cleared the jobs, a tab there neither placed nor closed: its listed origin set back to «denied»', R);
ok(R.sitesRearmRelease, '(B) r1898 (7) the hold armed again: a tab its dead socket left PAUSED is released only AFTER its context\'s grants (released at its place, a listed site read «denied» on a real browser) — judged once every call the hold sent on its new socket reached the browser (r9022)', R);
ok(R.sitesRearm && R.noOriginInEvents, '(B) the hold armed again: on its new socket every place BEFORE its grants (between the death and then, «denied»); no event names a site', R);
ok(R.refusedArm, 'an arm with no loopback address, nothing to hold, or «blocked» ⇒ refused by name (place_not_held), nothing held', R);

// ── §T THE HEAVY TWIN HOLDS THE REDs (B-7e49, lane bl-tests-a, 主开发 r6517: a red cannot fall between the two files) ─────
// The REDs (copies of the hold, anchored, each over a leg of legsOf) moved VERBATIM to the heavy twin
// scripts/test-browser-geo-hold-reds.mjs: most of them spend a bound their broken copy never answers — 6.7 of this file's 10.6 s in
// the never-lined probe b332a3942. This file runs none of them (each line below is here once: in this list). The twin's prelude
// (every line from the first import through legsOf) is THIS file's, byte for byte, so each red judges the legs this file runs.
console.log('§T the heavy twin holds the REDs');
{
  const fsx = await import('node:fs');
  const twinRel = 'scripts/test-browser-geo-hold-reds.mjs';
  const twin = fsx.existsSync(path.join(REPO, twinRel)) ? fsx.readFileSync(path.join(REPO, twinRel), 'utf8') : '';
  const here = fsx.readFileSync(fileURLToPath(import.meta.url), 'utf8');
  const MOVED = ["'RED — released BEFORE its place", "'RED — rearmNow that only ends a socket", "BRED.push([legsOf(takeOneByOne, ['taintBound'])", "copiesCensus(MUT.files, MUT.dir, REPO, { label: 'geo hold REDs: ' })", "const placedTaint = await legsOf(seedEmpty, ['taintD']"];
  const holds = (t) => MOVED.every((h) => t.split(h).length === 2);
  const preludeOf = (t) => { const a = t.indexOf("import path from 'node:path';"), b = a < 0 ? -1 : t.indexOf('\n  return out;\n}\n', a); return b > a ? t.slice(a, b) : null; };
  const same = (t) => preludeOf(here) !== null && preludeOf(t) === preludeOf(here);
  ok(holds(twin) && MOVED.every((h) => here.split(h).length === 2), '§T the heavy twin holds the REDs — the released-early red, rearmNow\'s, the serial take-back\'s, the copies\' census and the taint leg\'s placed control (r6534) — and this file runs none of them',
    MOVED.map((h) => `${twin.split(h).length - 1} in the twin, ${here.split(h).length - 1} here: ${h.slice(0, 50)}`).join(' | '));
  ok(same(twin), '§T the twin\'s prelude (the first import through legsOf) is this file\'s, byte for byte: its REDs judge the legs this file runs',
    `${(preludeOf(twin) || '').length} / ${(preludeOf(here) || '').length} characters`);
  ok(/\{ name: 'test-browser-geo-hold-reds', tier: 'heavy',/.test(fsx.readFileSync(path.join(REPO, 'scripts/ci.mjs'), 'utf8')), '§T the twin is a HEAVY row of the tier');
  // RED CONTROLS, each judged on its witness (r5135 law 1): a plant is in force only if it changed the twin's text
  const noRed = twin.replace(MOVED[1], '');
  if (noRed === twin) ok(false, '§T RED CONTROL: its plant took rearmNow\'s red out of the twin', 'the plant was not in force — the twin holds no such line; nothing judged');
  else ok(!holds(noRed), 'RED CONTROL — a twin without rearmNow\'s red no longer holds the moved REDs: §T goes red');
  const drift = twin.replace("const h = G.create({ WebSocketImpl: WebSocket, log: quiet, boundMs: 400, closeMs: 300, armMs: 3000, rearmMs: [40, 80], onEvent: (e) => evs.push(e) });", "const h = G.create({ WebSocketImpl: WebSocket, log: quiet, boundMs: 401, closeMs: 300, armMs: 3000, rearmMs: [40, 80], onEvent: (e) => evs.push(e) });");
  if (drift === twin) ok(false, '§T RED CONTROL: its plant changed one line of the twin\'s prelude (the place leg\'s bound)', 'the plant was not in force — the twin holds no such line; nothing judged');
  else ok(!same(drift), 'RED CONTROL — a twin whose prelude differs by one line (the place leg\'s bound 400 → 401 ms) judges other legs than this file runs: §T goes red');
}

report();
