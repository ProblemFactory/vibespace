#!/usr/bin/env node
// test-browser-geo-hold's REDs, MOVED VERBATIM TO THE HEAVY TIER (B-7e49, lane bl-tests-a, 主开发 r6517). Each is a copy of the hold
// (src/server/browser-geo-hold.js) with one law cut, run over the fast file's OWN legs (legsOf(<the copy>, [its leg])): released
// before its place; no bound; a re-arm judged by state; a mid-job death said as unplaced; the re-arm on the address it was armed
// with; the timer that keeps its socket; rearmNow that only ends a socket; the open handler's race; and, side by side, the (B) /
// r2311 / r2497 / r2767 reds over the listed sites, the grant phase and the take-back; and the taint leg's control PLACED at will
// (r6534: the release's form, judged at the arm's answer, over grant calls the browser takes in late). Most spend a bound their broken copy
// never answers (a tab never released, a re-arm never held, a take-back never sent): 6.7 of the fast file's 10.6 s in the
// never-lined probe b332a3942 (machine 2, run b332a3942-20261130170741-box). Everything below is test-browser-geo-hold.mjs's own
// text in its order but this head and the opening print: the prelude (every line from the first import through legsOf) is copied
// whole, and the fast file pins that it is the same text, byte for byte (§T there), so each red judges the legs that file runs.
// Run: node scripts/test-browser-geo-hold-reds.mjs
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

console.log('— B-9584 U2c: the place hold\'s REDs — copies of the hold, each over the fast file\'s own legs (moved from test-browser-geo-hold, B-7e49)');

// REDs — copies of the hold, anchored
const src = (await import('node:fs')).readFileSync(path.join(REPO, 'src/server/browser-geo-hold.js'), 'utf8');
const MUT = mutantCopies('geo-hold-reds', REPO);
const early = MUT.load('src/server/browser-geo-hold.js', anchored(src, "    const o = await call(h, 'Emulation.setGeolocationOverride', overrideOf(h.plan), sid, Math.max(1, deadline - now()));", "    call(h, 'Runtime.runIfWaitingForDebugger', {}, sid, closeMs); const o = await call(h, 'Emulation.setGeolocationOverride', overrideOf(h.plan), sid, Math.max(1, deadline - now()));", 'geo RED early'), 'released-early');
ok(!(await legsOf(early, ['place'])).placeOrder, 'RED — released BEFORE its place: the order leg goes red (the tab\'s first script would run without the place)', null);
const noBound = MUT.load('src/server/browser-geo-hold.js', anchored(src, '    const deadline = now() + boundMs;', '    const deadline = now() + 600000;', 'geo RED no bound'), 'no-bound');
ok(!(await legsOf(noBound, ['bound'])).neverReleased, 'RED — no bound: a place never answered keeps the tab paused (not released inside the bound)', null);
const noDown = MUT.load('src/server/browser-geo-hold.js', anchored(src, "if (h.state === 'down') return done({ placed: false, why: 'the hold is down' });", '', 'geo RED a down hold waited for'), 'down-waited');
{ const rd = await legsOf(noDown, ['place']); ok(!rd.downAtOnce && !!rd.downAnswered && rd.downAnswered.vd.why === 'the bound', 'RED — a hold that is DOWN waited for (unit (a) as lined): «not placed» comes only at the bound, after a profile with no hold answered', rd.downAnswered || null); }
const byState = MUT.load('src/server/browser-geo-hold.js', anchored(src, "    if (h.state === 'gone' || h.ws !== ws0 || ws0.readyState !== 1) return false;", "    if (h.state === 'gone' || h.state === 'lost') return false;", 'geo RED re-arm by state'), 're-arm-by-state');
ok(!(await legsOf(byState, ['place'])).rearmReleased, 'RED — a re-arm that judges «gone» by the hold\'s STATE (it reads «lost» until it holds): no tab it finds is released (a tab a dead hold left paused would hang)', null);
const midSaid = MUT.load('src/server/browser-geo-hold.js', anchored(src, "    if (h.state === 'gone' || h.ws !== ws0 || ws0.readyState !== 1) return false;", "    if (h.state === 'gone' || h.ws !== ws0) return false;", 'geo RED mid-job said'), 'mid-job-said');
ok(!(await legsOf(midSaid, ['midjob'])).midJobQuiet, 'RED — a socket that died mid-job read as a refusal: a FALSE «unplaced» is said', null);
const stale = MUT.load('src/server/browser-geo-hold.js', anchored(src, "      const url = typeof h.url === 'function' ? h.url() : h.url;", "      const url = typeof h.url === 'function' ? (h.url0 = h.url0 || h.url()) : h.url;", 'geo RED stale address'), 'stale-address');
ok(!(await legsOf(stale, ['moved'])).movedHeld, 'RED — the re-arm on the address it was ARMED with: the relaunched browser is never reached (down against the dead one)', null);
const reTerm = MUT.load('src/server/browser-geo-hold.js', anchored(src, 'const tArm = timer(() => { try { ws.terminate ? ws.terminate() : ws.close(); } catch { /* gone */ } done(', 'const tArm = timer(() => { done(', 'geo RED timer keeps its socket'), 'timer-keeps');
ok(!(await legsOf(reTerm, ['retimer'])).retimerEnds, 'RED — the arm\'s timer that leaves its socket open: on the re-arm path a second auto-attach stays beside the next try', null);
const downStuck = MUT.load('src/server/browser-geo-hold.js', anchored(src, "    if (h.state !== 'arming' && !h.rearming) lost(h, ws);", '    void ws;', 'geo RED rearm after down'), 'down-stuck');
ok(!(await legsOf(downStuck, ['downmoved'])).downMovedHeld, 'RED — rearmNow that only ends a socket: after «down» there is none to end, the relaunched browser is never held again', null);
const raceHeld = MUT.load('src/server/browser-geo-hold.js', anchored(src, '        if (h.ws !== ws || ws.readyState !== 1) return done(', '        if (false) return done(', 'geo RED race said held', { count: 2 }), 'race-held');   // (B): the check before the grants AND the one after them
ok(!(await legsOf(raceHeld, ['race'])).raceQuiet, 'RED — the open handler without its socket check: a FALSE «held» (the place «given again») over a dead socket', null);
// B-9584 (B) and r2311: these REDs run SIDE BY SIDE — each on its own fake browser and port, each judging an ORDER, a call
// made or not, or (gbound's) a time its mutant spends at least three times over: the fast tier's time, never a verdict moved
const BRED = [];
const grantEarly = MUT.load('src/server/browser-geo-hold.js', anchored(anchored(src, '        await grantAll(h, now() + grantMs);\n', '', 'geo RED grants early (drop)'), "        if (!fine(a)) { clearTimeout(tArm);", "        await grantAll(h, now() + grantMs);\n        if (!fine(a)) { clearTimeout(tArm);", 'geo RED grants early (add)'), 'grants-early');
BRED.push([legsOf(grantEarly, ['sites']), (o) => !o.sitesOrder, 'RED — the grants before the open tabs hold the place: a listed site\'s running tab would read this machine\'s position in between']);
// r2497 (3): the empty name is refused in TWO places (grantCtx's guard and grantAll's filter) — a RED that allows it again takes out both
const emptyAllowed = (t) => anchored(anchored(t, '    if (!ctx) return Promise.resolve(false);', '    void 0;', 'geo RED empty name (guard)'), '    const left = () => [...h.ctxs].filter((c) => c && !h.granting.has(c) && !h.dirty.has(c));', '    const left = () => [...h.ctxs].filter((c) => !h.granting.has(c) && !h.dirty.has(c));', 'geo RED empty name (filter)');
const seedEmpty = MUT.load('src/server/browser-geo-hold.js', anchored(emptyAllowed(src), '      h.ctxs = new Set(); h.granting = new Map();', "      h.ctxs = new Set(['']); h.granting = new Map();", 'geo RED empty seed'), 'empty-seed');
BRED.push([legsOf(seedEmpty, ['taintD']), (o) => !o.taintDefault, 'RED — the empty name seeded again: the default context is granted under it while its own id is tainted (a listed site there reads this machine\'s position)']);
const noTakeBack = MUT.load('src/server/browser-geo-hold.js', anchored(src, '    if (!job && !h.granted.has(ctx)) return;', '    return;', 'geo RED taint keeps grants'), 'taint-keeps');
BRED.push([legsOf(noTakeBack, ['taintG']), (o) => !o.taintGranted, 'RED — a tainted context keeps the grants it had: a listed site in the unplaced tab runs granted with no position']);
const callBound = MUT.load('src/server/browser-geo-hold.js', anchored(src, '    const ms = () => Math.max(1, Math.min(boundMs, deadline - now()));', '    const ms = () => boundMs;', 'geo RED grant phase unbounded'), 'grant-unbounded');
BRED.push([legsOf(callBound, ['gbound']), (o) => !o.grantBound, 'RED — each grant call on its own bound: the arm waits a call\'s whole bound, past the phase\'s']);
const notAwaited = MUT.load('src/server/browser-geo-hold.js', anchored(src, '    if (h.granting.has(ctx)) return h.granting.get(ctx);', '    if (h.granting.has(ctx)) return Promise.resolve(true);', 'geo RED in-flight grant not awaited'), 'grant-not-awaited');
BRED.push([legsOf(notAwaited, ['twotabs']), (o) => !o.twoTabs, 'RED — a second tab of a new context not waiting for the grants in flight: released before them']);
const ctxless = MUT.load('src/server/browser-geo-hold.js', emptyAllowed(src), 'ctxless-granted');
BRED.push([legsOf(ctxless, ['noctx']), (o) => !o.noCtx, 'RED — a target naming no context granted under the empty name: the default context\'s grant, whatever it holds']);
const takeOneByOne = MUT.load('src/server/browser-geo-hold.js', anchored(src, "    const takeBack = (origin) => call(h, 'Browser.setPermission', { permission: { name: 'geolocation' }, setting: 'denied', origin, ...at }, null, Math.max(1, Math.min(boundMs, by - now())));\n    const back = (await Promise.all(h.plan.sites.map(takeBack))).filter(fine).length;\n", "    let back = 0;\n    for (const origin of h.plan.sites) { const r = await call(h, 'Browser.setPermission', { permission: { name: 'geolocation' }, setting: 'denied', origin, ...at }); if (fine(r)) back++; }\n", 'geo RED take-back one by one'), 'takeback-serial');
BRED.push([legsOf(takeOneByOne, ['taintBound']), (o) => !o.taintBound, 'RED — the take-back one call at a time, each on its own bound: five bounds before the tab is said']);
const noClear = MUT.load('src/server/browser-geo-hold.js', anchored(src, '    h.granting = new Map();\n    return grantAll(h, now() + grantMs)', '    return grantAll(h, now() + grantMs)', 'geo RED regrant keeps its jobs'), 'regrant-keeps');
BRED.push([legsOf(noClear, ['regrant']), (o) => !o.regrantGrants, 'RED — a regrant that keeps the old jobs: every context reads as granted, nothing is sent (the listed site stays «denied»)']);
const notTold = MUT.load('src/server/browser-geo-hold.js', anchored(src, "  function told(h, failed, ctx = '') { if (h.plan.sites.length) emit(", "  function told(h, failed, ctx = '') { if (false) emit(", 'geo RED grants not told'), 'grants-untold');
const earlyReturn = MUT.load('src/server/browser-geo-hold.js', anchored(src, '    if (!job && !h.granted.has(ctx)) return;', '    if (!job) return;', 'geo RED taint returns on no job'), 'taint-early-return');
BRED.push([legsOf(earlyReturn, ['regrantTaint']), (o) => !o.regrantTaint, 'RED — the take-back returns when it finds no job: a context a regrant in flight had not reached keeps its grants (a listed site runs granted with no place)']);
BRED.push([legsOf(notTold, ['regrant']), (o) => !o.grantsTold, 'RED — a failed grant only counted, never told']);
const releaseEarly = MUT.load('src/server/browser-geo-hold.js', anchored(src, "    if (placed && h.state !== 'held') { h.release.add(sid); return placed; }\n", '', 'geo RED arm releases before grants'), 'release-early');
BRED.push([legsOf(releaseEarly, ['sites']), (o) => !o.sitesRearmRelease, 'RED — the arm releases each placed tab at its place: a paused tab of a listed site reads «denied» before its grant']);
const releaseUnplaced = MUT.load('src/server/browser-geo-hold.js', anchored(src, '      if (h.plan.sites.length) {   // B-9584 (B, 主开发 r1791)', '      if (false) {   // B-9584 (B, 主开发 r1791)', 'geo RED unplaced released'), 'unplaced-released');
BRED.push([legsOf(releaseUnplaced, ['sites']), (o) => !o.sitesClosed, 'RED — an unplaced tab RELEASED with sites on the list: a listed site there reads this machine\'s position']);
for (const [o, bad, name] of await Promise.all(BRED.map(async ([p, bad, name]) => [await p, bad, name]))) ok(bad(o), name, null);
// r6534 (B-3dbd, lane bl-tests-a) PLACED AT WILL (never by load): the empty-name copy's grant calls taken in by the browser 1000 ms
// late — past their 300 ms call bound, so the arm answers before either arrives. The release's form of the taint leg (judged at the
// arm's answer) reads that copy GREEN; the leg as it is (judged once every call the hold sent reached the browser) reads it red
const placedTaint = await legsOf(seedEmpty, ['taintD'], { heldIn: { method: 'Browser.setPermission', ms: 1000 } });
ok(placedTaint.taintDefaultAtAnswer === true && placedTaint.taintDArrived === true && placedTaint.taintDefault === false, 'RED CONTROL (the release\'s form of the taint leg, judged at the arm\'s answer): the empty-name copy\'s grant calls taken in 1000 ms late (past their 300 ms bound) read that copy GREEN; judged once every call the hold sent reached the browser, it reads red', placedTaint);
// 主开发 r9022 PLACED (hosted run 47528014007's first-try red, the re-arm leg): the re-arm's releases taken in 200 ms late. Read at
// «held» (the form before) the paused tab's release is not there yet; the wait for every call the hold sent on its new socket
// reads it, after its context's grants (the real hold, nothing cut)
const placedRearm = await legsOf(GH, ['sites'], { heldIn: { method: 'Runtime.runIfWaitingForDebugger', ms: 200 } });
ok(placedRearm.sitesRearmReleaseAtHeld === false && placedRearm.sitesRearmArrived === true && placedRearm.sitesRearmRelease === true, 'RED CONTROL (the re-arm\'s release judged at «held»): the releases taken in 200 ms late read none there (hosted run 47528014007\'s first try); judged once every call the hold sent on its new socket reached the browser, each comes after its context\'s grants', { atHeld: placedRearm.sitesRearmReleaseAtHeld, arrived: placedRearm.sitesRearmArrived, release: placedRearm.sitesRearmRelease });
for (const c of copiesCensus(MUT.files, MUT.dir, REPO, { label: 'geo hold REDs: ' })) ok(c.pass, c.name, c.detail);
report();
