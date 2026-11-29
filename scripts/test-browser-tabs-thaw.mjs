#!/usr/bin/env node
// test-browser-tabs' ③d ROWS B-98f5 / B-bcf8, MOVED VERBATIM TO THE HEAVY TIER (B-7e49, lane bl-tests-a, 主开发 r5905): THE THAW'S FLIP TAB
// IS ONE NO DRIVER TAKES — the real dialog watch (src/server/browser-dialogs.js) over a stand-in browser on loopback, its creates,
// births, late and silent replies, still tabs and their red controls. Its seconds are the stand-ins' own bounds (a create answered
// after the watch's bound, a birth never told, reads at 0.3 of the bounds): 6.1 of test-browser-tabs' 17.7 s in the never-lined
// profile 6765f079f (machine 2). Everything below is test-browser-tabs.mjs's own text, in its order, but this head, the imports,
// the checker (the shared one, the fast file's argument order and truthiness, a swap refused), the copy set's name (this suite's
// own), the section line, the block's frame and the copy census's floor. ③d's stand-in browser and the watch module's source are
// copied verbatim from ③d's own setup. The fast file pins that this one holds the moved block (§T there).
// Run: node scripts/test-browser-tabs-thaw.mjs
import { anchored } from './scratch.mjs';   // FIRST (主开发 r1845 2, test-architecture §113: the scratch import before every other)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname;
const CHK = checker();   // B-7e49 r3655 (3): a twin takes the shared checker (scripts/lib/check.mjs), never an inline helper of its own
const ok = (c, n, e) => { if (typeof n !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof n} — the arguments are swapped`); return CHK.ok(!!c, n, e); };   // the fast file's truthiness
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 4000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(15); } return !!(await f()); };
const J = (x) => JSON.stringify(x);
const M = mutantCopies('browser-tabs-thaw', REPO);   // test-browser-tabs.mjs's copy set, under this suite's own name
const T = (n) => (n.toString(16).toUpperCase().padStart(4, '0') + 'C'.repeat(28));
const HU = 'hu-0000c001', KA = 'bk-0000c0a1', KB = 'bk-0000c0a2';
const quiet = { log() { }, warn() { }, error() { } };

console.log('— ③d ROWS B-98f5 / B-bcf8 (moved from test-browser-tabs): the thaw\'s flip tab is one no driver takes');
{
  const TA0 = T(0x80), TA = T(0x81), TB = T(0x82), TB0 = T(0x83);
  const { WebSocketServer: WSS } = require('ws');
  const standIn = async ({ report = null, delayCreate = null, lateEvent = null, silent = null, failCreate = null, holdBack = false, flipWin = null, blindMade = null } = {}) => {
    const winOf = new Map([[TA0, 1], [TA, 1], [TB, 2], [TB0, 2]]), vis = new Map([[TA0, 'hidden'], [TA, 'visible'], [TB, 'visible'], [TB0, 'hidden']]);
    const st = { last: null, acts: [], made: [], blind: new Set(), creates: [], urls: new Map(), muteVis: new Set(), closed: [], muteAct: new Set(), life: new Map(), visAt: [], hid: new Set(), flipOf: new Map(), actAsks: new Map(), pendingLate: 0, heldActs: [] }; // blind: the tabs whose window read gets no answer (a busy Chrome)
    const wss = new WSS({ port: 0, host: '127.0.0.1' }); await new Promise((r) => wss.once('listening', r));
    wss.on('connection', (sock) => sock.on('message', (raw) => {
      let m; try { m = JSON.parse(String(raw)); } catch { return; }
      const p = m.params || {}; const re = (result) => { try { sock.send(JSON.stringify({ id: m.id, result })); } catch { /* closed */ } };
      if (m.method === 'Target.getTargets') return re({ targetInfos: [TA0, TA, TB, TB0].map((t) => ({ targetId: t, type: 'page', title: '', url: t === TA0 || t === TB0 ? 'about:blank' : `https://${t === TA ? 'a' : 'b'}.example/`, attached: false })) });
      if (m.method === 'Target.attachToTarget') return re({ sessionId: 'S' + p.targetId });
      if (m.method === 'Runtime.evaluate' && p.expression === 'document.visibilityState') st.visAt.push(Date.now());   // r4095 (2): when each read arrived
      if (m.method === 'Runtime.evaluate' && p.expression === 'document.visibilityState' && st.muteVis.has(String(m.sessionId || '').slice(1))) return;   // r4088: a loaded Chrome — this read never answers
      // r4176: a frozen tab reads hidden until a flip in its own window shows it (the thaw's own measured note: «active» alone leaves it hidden)
      if (m.method === 'Runtime.evaluate' && p.expression === 'document.visibilityState') { const tb = String(m.sessionId || '').slice(1); return re({ result: { type: 'string', value: st.hid.has(tb) ? 'hidden' : vis.get(tb) || 'hidden' } }); }
      if (m.method === 'Browser.getWindowForTarget') return st.blind.has(p.targetId) ? re({}) : re({ windowId: winOf.has(p.targetId) ? winOf.get(p.targetId) : null });
      // r4176 (the must's order): `holdBack` holds an activation's reply while a late create is pending — until just after its birth
      if (m.method === 'Target.activateTarget') { st.last = p.targetId; st.acts.push(p.targetId); if (holdBack && st.pendingLate > 0) { st.heldN = (st.heldN || 0) + 1; st.heldActs.push(() => re({})); return; } return re({}); }
      // r4095 (3): each tab's lifecycle as Chrome applied it; an activation of a tab in `muteAct` never answers (and is not applied);
      // a create `failCreate` names answers Chrome's own error (no tab made)
      if (m.method === 'Page.setWebLifecycleState') { const tb = String(m.sessionId || '').slice(1); if (p.state === 'active') st.actAsks.set(tb, (st.actAsks.get(tb) || 0) + 1); if (p.state === 'active' && st.muteAct.has(tb)) return; st.life.set(tb, p.state); if (p.state === 'frozen') st.hid.add(tb); return re({}); }
      if (m.method === 'Target.createTarget' && failCreate && failCreate(st.creates.length + 1)) { st.creates.push({ url: String(p.url == null ? '' : p.url), newWindow: !!p.newWindow, focus: p.focus, failed: true }); try { sock.send(JSON.stringify({ id: m.id, error: { code: -32000, message: 'Failed to open a new tab' } })); } catch { /* closed */ } return; }
      // rows B-98f5 / B-bcf8: every create recorded with its address; its BIRTH event sent first (as Chrome does), at the address
      // the leg makes Chrome report (`report`: another browser family, a policy, a later build), and Target.getTargetInfo answers it
      if (m.method === 'Target.createTarget') { const id = 'BLANK' + (st.made.length + 1); st.made.push(id); st.flipOf.set(id, st.last); winOf.set(id, flipWin && flipWin(st.made.length) != null ? flipWin(st.made.length) : winOf.get(st.last)); if (blindMade && blindMade(st.made.length)) st.blind.add(id); const url = String(p.url == null ? '' : p.url); st.creates.push({ url, newWindow: !!p.newWindow, focus: p.focus }); const n = st.creates.length, born = report ? report(url, n) : url, mute = !!(silent && silent(n)), delay = delayCreate ? delayCreate(n) : 0, late = !!(lateEvent && lateEvent(n)); if (!mute) st.urls.set(id, born);
        // r4058: a Chrome that answers a create after the watch's bound (`delayCreate`), its birth event at once or with the late reply (`lateEvent`), or never told (`silent`)
        const ev = () => { if (!mute) { try { sock.send(JSON.stringify({ method: 'Target.targetCreated', params: { targetInfo: { targetId: id, type: 'page', url: born, title: '', attached: false } } })); } catch { /* closed */ } } };
        if (!late) ev(); if (delay) { st.pendingLate += 1; setTimeout(() => { if (late) ev(); re({ targetId: id }); st.pendingLate -= 1; if (!st.pendingLate) for (const f of st.heldActs.splice(0)) f(); }, delay); return; } if (late) ev(); return re({ targetId: id }); }
      if (m.method === 'Target.closeTarget') { st.closed.push(p.targetId); const f = st.flipOf.get(p.targetId); if (f != null && winOf.get(p.targetId) === winOf.get(f)) st.hid.delete(f); return re({}); }
      if (m.method === 'Target.getTargetInfo') return st.urls.has(p.targetId) ? re({ targetInfo: { targetId: p.targetId, type: 'page', url: st.urls.get(p.targetId) } }) : re({});
      return re({});
    }));
    // r4186: `bring(t)` — the agent (or the person) brings tab t forward in its window: t visible, every other tab of that window hidden
    const bring = (t) => { for (const [x, wv] of winOf) if (x !== t && wv === winOf.get(t)) vis.set(x, 'hidden'); vis.set(t, 'visible'); st.hid.delete(t); };
    return { url: `ws://127.0.0.1:${wss.address().port}/devtools/browser/stand-in`, st, bring, close: () => new Promise((r) => { for (const c of wss.clients) c.terminate(); wss.close(() => r()); }) };
  };
  const DD = require('../src/server/browser-dialogs.js');
  const dsrc = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
  const hA = null, hB = null;   // ③d's keeper half (test-browser-tabs' real keeper, its (1)) is not run here: H takes ③d's own fallback, the holder that half asserts (browserKey KA, window 1)
  const H = { a: hA || { browserKey: KA, windowId: 1 }, b: hB || { browserKey: KB, windowId: 2 } };
  // ═══ ROWS B-98f5 / B-bcf8 — THE THAW'S FLIP TAB IS ONE NO DRIVER TAKES (box rows 715-725; src/browser-idle.js FLIP_TAB_URL): the
  //     flip tab is born at chrome://version/ (Chromium's kChromeUIVersionURL at 154.0.8037.57), which the driver's own filter never
  //     takes (agent-browser v0.38.2 should_track_target); the hub reads the birth address Chrome reports, and a browser whose flip
  //     tab a driver WOULD take is never frozen — said once by its code. A DRIVER UPDATE that changes its filter is read again here
  //     and in test-browser-hidden-paint leg g ═══
  {
    const BIdle = require('../src/browser-idle.js');
    const FLIP = BIdle.FLIP_TAB_URL;
    const FANCH = "      const b = await settle(call(w, 'Target.createTarget', { url: BI().FLIP_TAB_URL }, null, 2000));";
    if (!dsrc.includes(FANCH)) ok(false, 'the anchor of the control «the release\'s about:blank flip» is not in the source (src/server/browser-dialogs.js)');
    const DDf = dsrc.includes(FANCH) ? M.load('src/server/browser-dialogs.js', editAnchor(dsrc, FANCH, "      const b = await settle(call(w, 'Target.createTarget', { url: 'about:blank' }, null, 2000)); // the release: the blank a driver takes", 'src/server/browser-dialogs.js'), 'b98f5-blank-flip') : null;
    const guardLeg = async (Dmod, report, { stand = {}, clock = null, settleMs = 0, bounds = 1 } = {}) => {
      const SI = await standIn({ report, ...stand }); const PID = 'bp-0000c23c'; const said = [];
      const D = Dmod.create({ keeper: { cdpEndpointFor: async () => ({ ok: true, url: SI.url }), holdsDialogsFor: () => true }, log: { ...quiet, warn: (m) => said.push(String(m)) }, leaseCountOf: () => 2, boundScale: bounds, ...(clock ? { now: () => clock.t } : {}),
        tabsOf: (q) => (String(q && q.browserKey) === KA ? [TA0] : String(q && q.browserKey) === KB ? [TB0] : []) });
      try {
        await D.arm(PID, { budgetMs: 3000 });
        const opened = await until(() => !!D.paintFacts(PID), 3000);
        const fz = opened ? await D.freezePaint(PID) : null;
        const th = fz && fz.ok ? await D.thawPaint(PID, { holder: { ...H.a, profileId: PID } }) : null;
        if (settleMs) await new Promise((r) => setTimeout(r, settleMs));
        if (clock) clock.t += 61 * 1000;   // r4058: past the unread verdict's re-ask
        const fz2 = opened ? await D.freezePaint(PID) : null;
        const f = D.paintFacts(PID);
        return { opened, fz, th: th ? { thawed: !!th.thawed, shown: (th.shown || []).length } : null, fz2, flipTaken: f ? f.flipTaken : undefined, creates: SI.st.creates.slice(), made: SI.st.made.slice(), closed: SI.st.closed.slice(), held: SI.st.heldN || 0, said: said.filter((x) => x.includes('[idle_paint_flip_tab_taken]')) };
      } finally { try { D.shutdown(); } catch { /* */ } await SI.close(); }
    };
    const [g0, gc, g1, g2, g3] = await Promise.all([guardLeg(DD, null), DDf ? guardLeg(DDf, null) : Promise.resolve(null),
      guardLeg(DD, () => 'about:blank'), guardLeg(DD, () => ''), guardLeg(DD, (url, n) => (n === 1 ? url : 'about:blank'))]);
    const thawOf = (g) => (g ? g.creates.filter((c) => !c.newWindow) : []), checkOf = (g) => (g ? g.creates.filter((c) => c.newWindow) : []);
    ok(g0.fz && g0.fz.ok && g0.th && g0.th.thawed && g0.th.shown === 1 && thawOf(g0).length >= 1 && thawOf(g0).every((c) => c.url === FLIP) && checkOf(g0).length === 1 && checkOf(g0)[0].url === FLIP && checkOf(g0)[0].focus === false && g0.fz2 && g0.fz2.ok && !g0.flipTaken && g0.said.length === 0,
      `B-98f5 / B-bcf8: the thaw's flip tab is born at ${FLIP} — Chromium's kChromeUIVersionURL, an address the driver's own filter never takes — and so is the ONE check before the browser's first freeze, in a window of its own, unfocused (no window's front moves)`, g0);
    if (DDf) ok(gc && gc.fz && gc.fz.ok && thawOf(gc).some((c) => c.url === 'about:blank'), 'CONTROL (the release\'s flip: about:blank — the tab a driver takes, prepares and loses mid-prepare: the 30 s hold, the moved tab) — RED', gc);
    ok(g1.fz && g1.fz.ok === false && g1.fz.why === 'flip_tab_taken' && g1.fz2 && g1.fz2.ok === false && g1.fz2.why === 'flip_tab_taken' && !g1.th && thawOf(g1).length === 0 && g1.flipTaken === 'taken' && g1.said.length === 1,
      'B-98f5 / B-bcf8 THE GUARD ON THE FACT: Chrome reports the check\'s tab born at an address a driver takes (another browser family, a policy, a later build) ⇒ that browser is NEVER frozen (it keeps drawing), no flip made, said ONCE in the journal by its code', g1);
    ok(g2.fz && g2.fz.ok === false && g2.fz.why === 'flip_tab_taken' && g2.flipTaken === 'empty' && thawOf(g2).length === 0 && g2.said.length === 1,
      'B-98f5 / B-bcf8 THE GUARD: an EMPTY birth address (the driver\'s filter TAKES an empty one) ⇒ never frozen, said once', g2);
    ok(g3.fz && g3.fz.ok && g3.th && g3.th.thawed && g3.fz2 && g3.fz2.ok === false && g3.fz2.why === 'flip_tab_taken' && g3.flipTaken === 'taken' && g3.said.length === 1,
      'B-98f5 / B-bcf8 THE GUARD AT EVERY FLIP: the check passed, then a thaw\'s own flip tab is born at an address a driver takes ⇒ the browser is not frozen again, said once', g3);
    // ── r4088 (B-98f5): THE FREEZE REMEMBERS EVERY FRONT OR FREEZES NOTHING — A's front whose visibility read does not answer is
    //    UNKNOWN: that freeze refuses by its reason (front_unread) and the next one freezes and shows it; RED: the tip before it
    //    (ab1696c4c), where an unanswered read was «not in front» — the page frozen unremembered, the thaw shows nothing ──
    const FRONT_ANCH = "    if (unread) return { ok: false, why: 'front_unread', unread };";
    if (!dsrc.includes(FRONT_ANCH)) ok(false, 'the anchor of the control «an unanswered front read taken as not in front» is not in the source (src/server/browser-dialogs.js)');
    const DDv = dsrc.includes(FRONT_ANCH) ? M.load('src/server/browser-dialogs.js', editAnchor(dsrc, FRONT_ANCH, '    // ab1696c4c: an unanswered read is «not in front»', 'src/server/browser-dialogs.js'), 'b98f5-front-unread') : null;
    const frontLeg = async (Dmod) => {
      const SI = await standIn(); const PID = 'bp-0000c23e';
      const D = Dmod.create({ keeper: { cdpEndpointFor: async () => ({ ok: true, url: SI.url }), holdsDialogsFor: () => true }, log: quiet, leaseCountOf: () => 2, boundScale: 0.3,
        tabsOf: (q) => (String(q && q.browserKey) === KA ? [TA0] : String(q && q.browserKey) === KB ? [TB0] : []) });
      const shownOf2 = (x) => (x && Array.isArray(x.shown) ? x.shown.map((s2) => s2.targetId) : []);
      try {
        await D.arm(PID, { budgetMs: 3000 });
        const opened = await until(() => !!D.paintFacts(PID), 3000);
        SI.st.muteVis.add(TA);   // A's front: its visibility read never answers at this freeze
        const fz = opened ? await D.freezePaint(PID) : null;
        const frozenAfter = !!(D.paintFacts(PID) || {}).frozen;
        const th = fz && fz.ok ? shownOf2(await D.thawPaint(PID, { holder: { ...H.a, profileId: PID } })) : null;
        SI.st.muteVis.clear();
        const fz2 = opened && !(fz && fz.ok) ? await D.freezePaint(PID) : null;
        const th2 = fz2 && fz2.ok ? shownOf2(await D.thawPaint(PID, { holder: { ...H.a, profileId: PID } })) : null;
        return { opened, fz, frozenAfter, th, fz2, th2 };
      } finally { try { D.shutdown(); } catch { /* */ } await SI.close(); }
    };
    const [fv, fvc] = await Promise.all([frontLeg(DD), DDv ? frontLeg(DDv) : Promise.resolve(null)]);
    ok(!!fv.fz && fv.fz.ok === false && fv.fz.why === 'front_unread' && fv.fz.unread === 1 && !fv.frozenAfter && !!fv.fz2 && fv.fz2.ok === true && J(fv.th2) === J([TA]),
      'r4088 (B-98f5): a front whose visibility read does not answer is UNKNOWN — that freeze freezes nothing, by its reason (front_unread); the next freeze remembers it and the thaw shows it', fv);
    if (DDv) ok(!!fvc && !!fvc.fz && fvc.fz.ok === true && fvc.frozenAfter && J(fvc.th) === J([]), 'CONTROL (the tip before it, ab1696c4c: an unanswered read is «not in front»): the page is frozen unremembered and the thaw shows nothing — the live view blank — RED', fvc);
    // ── r4058, the follow: (1) a flip create answered AFTER the watch's bound left its tab open — the hub's own late flip tab is closed by
    //    its id (its birth seen during the flip, or arriving after it); RED: the unit as lined (363e3ae01), which drops it. An UNREAD
    //    verdict is asked again at a later freeze. (3) two first freezes at once share ONE check; a new watch after a restart measures
    //    again before it freezes ──
    const LANCH = '      await flipBorn(w, b, bid);';
    if (!dsrc.includes(LANCH)) ok(false, 'the anchor of the control «the late flip tab left open» is not in the source (src/server/browser-dialogs.js)');
    const DDl = dsrc.includes(LANCH) ? M.load('src/server/browser-dialogs.js', editAnchor(dsrc, LANCH, '      if (bid) await flipBirthLeft(w, bid); // 363e3ae01: a create with no reply is dropped', 'src/server/browser-dialogs.js'), 'b98f5-late-flip') : null;
    const lateLeg = (Dmod, lateEvent, holdBack = false) => guardLeg(Dmod, null, { stand: { delayCreate: (n) => (n === 2 ? 900 : 0), lateEvent: (n) => lateEvent && n === 2, holdBack }, settleMs: 600, bounds: 0.3 });   // r4176 (c): the bounds × 0.3
    // r4176 (its must, in the product's own order): the create held past its bound, its birth sent just before the late reply, and the
    // stand-in holding the flip's «back» activation reply until after that birth — the birth arrives WHILE the flip runs; RED: the
    // flip's end as it stood at 3ae970836 (the births cleared, a late one never closed)
    const MANCH = '    closeLateBirths(w);   // r4176: before the clear';
    if (!dsrc.includes(MANCH)) ok(false, 'the anchor of the control «the births cleared, a late one never closed» is not in the source (src/server/browser-dialogs.js)');
    const DDm = dsrc.includes(MANCH) ? M.load('src/server/browser-dialogs.js', editAnchor(dsrc, MANCH, '    // 3ae970836: the births cleared, a late one never closed', 'src/server/browser-dialogs.js'), 'r4176-late-in-flip') : null;
    const [l1, l2, lc, u1, l3, l3c] = await Promise.all([lateLeg(DD, false), lateLeg(DD, true), DDl ? lateLeg(DDl, true) : Promise.resolve(null),
      guardLeg(DD, null, { stand: { silent: (n) => n === 1 }, clock: { t: 1795000000000 } }), lateLeg(DD, true, true), DDm ? lateLeg(DDm, true, true) : Promise.resolve(null)]);
    ok(l3.held >= 1 && l3.closed.includes('BLANK2') && l3.said.length === 0,
      'r4176 (its must): a late flip tab whose birth arrives WHILE the flip still runs (the «back» activation answered after it, as Chrome answers in order) is closed by its id at the flip\'s end, before the births are cleared', { held: l3.held, closed: l3.closed, made: l3.made });
    if (DDm) ok(!!l3c && l3c.held >= 1 && !l3c.closed.includes('BLANK2'), 'CONTROL (3ae970836: the births cleared at the flip\'s end, a late one never closed): the tab stays open for the browser\'s life — RED', l3c && { held: l3c.held, closed: l3c.closed, made: l3c.made });
    ok(l1.closed.includes('BLANK2') && l2.closed.includes('BLANK2') && l1.said.length === 0 && l2.said.length === 0,
      'r4058 (1): a flip create Chrome answers AFTER the watch\'s bound leaves no tab open — the hub\'s own late flip tab is closed by its id, its birth seen during the flip or arriving after it', { l1: { closed: l1.closed, made: l1.made }, l2: { closed: l2.closed, made: l2.made } });
    if (DDl) ok(!!lc && !lc.closed.includes('BLANK2'), 'CONTROL (the unit as lined, 363e3ae01: a create with no reply is dropped): the late flip tab stays open — RED', lc && { closed: lc.closed, made: lc.made });
    ok(!!u1.fz && u1.fz.ok === false && !!u1.fz2 && u1.fz2.ok === true && u1.creates.filter((c) => c.newWindow).length === 2 && u1.said.length === 1,
      'r4058 (1): an UNREAD birth (Chrome told nothing) refuses that freeze, said once — and is asked again at a later freeze (a minute on): the browser is frozen then, never left drawing for the watch\'s life', { fz: u1.fz, fz2: u1.fz2, checks: u1.creates.filter((c) => c.newWindow).length, said: u1.said.length });
    { // (3) two first freezes at once: ONE check, one freeze; a new watch (a restart) on the same browser measures again before it freezes
      const SI = await standIn(); const PID = 'bp-0000c23d';
      const mk = () => DD.create({ keeper: { cdpEndpointFor: async () => ({ ok: true, url: SI.url }), holdsDialogsFor: () => true }, log: quiet, leaseCountOf: () => 2, tabsOf: () => [] });
      let both = null, again = null;
      const D1 = mk();
      try { await D1.arm(PID, { budgetMs: 3000 }); await until(() => !!D1.paintFacts(PID), 3000); both = await Promise.all([D1.freezePaint(PID), D1.freezePaint(PID)]); } finally { try { D1.shutdown(); } catch { /* */ } }
      const checks1 = SI.st.creates.filter((c) => c.newWindow).length;
      const D2 = mk();
      try { await D2.arm(PID, { budgetMs: 3000 }); await until(() => !!D2.paintFacts(PID), 3000); again = await D2.freezePaint(PID); } finally { try { D2.shutdown(); } catch { /* */ } await SI.close(); }
      const checks2 = SI.st.creates.filter((c) => c.newWindow).length;
      ok(checks1 === 1 && both.filter((x) => x && x.ok).length === 1 && checks2 === 2 && !!again && again.ok === true,
        'r4058 (3): two first freezes at once share ONE check and freeze once; a new watch after a restart measures again before its first freeze', { both, checks1, checks2, again });
    }
    // ── r4095, the follow for 2.369.420 (the short round wf_9b5fca5e-8f8's shoulds): (2) a browser whose tab never answers its
    //    visibility read is SAID once a stretch (its id and a count, never an address or a title), and the reads run at once, each its
    //    own bound; (3) the thaw's two unknown reads: an activation with no reply keeps the browser «frozen» (asked again at the next
    //    thaw), and a front whose show failed stays owed (shown by the next thaw). RED: each line as it stood at 3623606d5 ──
    const VANCH = "    const vr = await Promise.all(tabs.map((e) => settle(call(w, 'Runtime.evaluate', { expression: 'document.visibilityState', returnByValue: true }, e.sid, 1000))));";
    const SANCH = "    if (unread) frontUnread(w, unread);   // r4095 (2): said once a stretch — the browser's id and a count, never an address or a title";
    const AANCH = "if (unthawed) { w.unthawed = new Set(left); thawUnread(w, unthawed); } else { w.unthawed = null; w.paint = 'active'; w.thawedAt = now(); w.thawUnread = null; } }";
    const OANCH = 'if (s && s.failed) { failed.push(s); if (showFailed(w, tid, s.failed)) continue; } else if (s) shown.push(s);';
    for (const [a, n] of [[VANCH, 'the reads one after another'], [SANCH, 'front_unread never said'], [AANCH, '«active» whatever the replies'], [OANCH, 'a front forgotten before it is shown']]) if (!dsrc.includes(a)) ok(false, `the anchor of the control «${n}» is not in the source (src/server/browser-dialogs.js)`);
    const DDv2 = dsrc.includes(VANCH) ? M.load('src/server/browser-dialogs.js', editAnchor(dsrc, VANCH, "    const vr = []; for (const e of tabs) vr.push(await settle(call(w, 'Runtime.evaluate', { expression: 'document.visibilityState', returnByValue: true }, e.sid, 1000))); // 3623606d5: one after another", 'src/server/browser-dialogs.js'), 'r4095-reads-serial') : null;
    const DDs2 = dsrc.includes(SANCH) ? M.load('src/server/browser-dialogs.js', editAnchor(dsrc, SANCH, '    // 3623606d5: never said', 'src/server/browser-dialogs.js'), 'r4095-never-said') : null;
    const DDa2 = dsrc.includes(AANCH) ? M.load('src/server/browser-dialogs.js', editAnchor(dsrc, AANCH, "w.unthawed = null; w.paint = 'active'; w.thawedAt = now(); } // 3623606d5: «active» whatever the replies", 'src/server/browser-dialogs.js'), 'r4095-active-anyway') : null;
    const DDo2 = dsrc.includes(OANCH) ? M.load('src/server/browser-dialogs.js', editAnchor(dsrc, OANCH, 'if (s) shown.push(s); /* 3623606d5: forgotten before it is shown */', 'src/server/browser-dialogs.js'), 'r4095-forgot-first') : null;
    const mkD = (Dmod, SI, said, bounds = 1, clock = null) => Dmod.create({ keeper: { cdpEndpointFor: async () => ({ ok: true, url: SI.url }), holdsDialogsFor: () => true }, log: { ...quiet, warn: (m) => said.push(String(m)) }, leaseCountOf: () => 2, boundScale: bounds, ...(clock ? { now: () => clock.t } : {}),
      tabsOf: (q) => (String(q && q.browserKey) === KA ? [TA0] : String(q && q.browserKey) === KB ? [TB0] : []) });
    const ids2 = (x) => (x && Array.isArray(x.shown) ? x.shown.map((s2) => s2.targetId) : null);
    const hA2 = (PID) => ({ ...H.a, profileId: PID });
    // (2) TWO tabs that never answer (A's front and B's): refused twice, said once, the reads at once; then a freeze, a thaw — and a
    //     new stretch is said again
    const sayLeg = async (Dmod) => {
      const SI = await standIn(); const PID = 'bp-0000c23f'; const said = []; const D = mkD(Dmod, SI, said, 0.3);   // r4176 (c): the bounds × 0.3 (a read 300 ms)
      try {
        await D.arm(PID, { budgetMs: 3000 });
        const opened = await until(() => !!D.paintFacts(PID), 3000);
        SI.st.muteVis.add(TA); SI.st.muteVis.add(TB);
        const v0 = SI.st.visAt.length; const fz1 = opened ? await D.freezePaint(PID) : null; const at1 = SI.st.visAt.slice(v0);
        const fz2 = opened ? await D.freezePaint(PID) : null;
        const f1 = D.paintFacts(PID) || {}, said1 = said.filter((x) => x.includes('[idle_paint_front_unread]'));
        SI.st.muteVis.clear();
        const fz3 = opened ? await D.freezePaint(PID) : null; const f2 = D.paintFacts(PID) || {};
        if (fz3 && fz3.ok) await D.thawPaint(PID, { holder: hA2(PID) });
        SI.st.muteVis.add(TA);
        const fz4 = opened ? await D.freezePaint(PID) : null;
        return { opened, fz1, fz2, fz3, fz4, passes1: f1.frontUnread, passes2: f2.frontUnread, said1, said2: said.filter((x) => x.includes('[idle_paint_front_unread]')), reads1: at1.length, spanMs: at1.length ? at1[at1.length - 1] - at1[0] : null };
      } finally { try { D.shutdown(); } catch { /* */ } await SI.close(); }
    };
    // (3) A's activation does not answer at the thaw, then answers: the watch stays «frozen» and the next thaw thaws it
    const actLeg = async (Dmod) => {
      const SI = await standIn(); const PID = 'bp-0000c240'; const said = []; const D = mkD(Dmod, SI, said, 0.3);
      try {
        await D.arm(PID, { budgetMs: 3000 });
        const opened = await until(() => !!D.paintFacts(PID), 3000);
        const fz = opened ? await D.freezePaint(PID) : null;
        SI.st.muteAct.add(TA);
        const th1 = fz && fz.ok ? await D.thawPaint(PID, { holder: hA2(PID) }) : null; const f1 = D.paintFacts(PID) || {}; const life1 = SI.st.life.get(TA) || null;
        SI.st.muteAct.clear();
        const th2 = fz && fz.ok ? await D.thawPaint(PID, { holder: hA2(PID) }) : null; const f2 = D.paintFacts(PID) || {};
        return { opened, fz: fz && { ok: fz.ok, why: fz.why }, th1: th1 && { thawed: th1.thawed, unthawed: th1.unthawed, shown: ids2(th1) }, frozen1: f1.frozen, thawUnread1: f1.thawUnread, life1, th2: th2 && { thawed: th2.thawed, unthawed: th2.unthawed }, frozen2: f2.frozen, life2: SI.st.life.get(TA) || null, asks: Object.fromEntries([TA0, TA, TB, TB0].map((t) => [t, SI.st.actAsks.get(t) || 0])), said: said.filter((x) => x.includes('[idle_paint_thaw_unread]')) };
      } finally { try { D.shutdown(); } catch { /* */ } await SI.close(); }
    };
    // (3) the thaw's flip create fails (Chrome's own error: no tab): A's front stays owed — and the next thaw shows it
    const showLeg = async (Dmod) => {
      const SI = await standIn({ failCreate: (n) => n === 2 }); const PID = 'bp-0000c241'; const said = []; const D = mkD(Dmod, SI, said);
      try {
        await D.arm(PID, { budgetMs: 3000 });
        const opened = await until(() => !!D.paintFacts(PID), 3000);
        const fz = opened ? await D.freezePaint(PID) : null;
        const th1 = fz && fz.ok ? await D.thawPaint(PID, { holder: hA2(PID) }) : null; const h1 = (D.paintFacts(PID) || {}).hidden;
        const th2 = fz && fz.ok ? await D.thawPaint(PID, { holder: hA2(PID) }) : null; const h2 = (D.paintFacts(PID) || {}).hidden;
        return { opened, fz: fz && { ok: fz.ok, fronts: fz.fronts }, th1: ids2(th1), failed1: th1 && th1.failed ? th1.failed.map((x) => [x.targetId, x.failed]) : [], hidden1: h1, th2: ids2(th2), hidden2: h2, creates: SI.st.creates.map((c) => (c.failed ? 'failed' : c.newWindow ? 'check' : 'flip')) };
      } finally { try { D.shutdown(); } catch { /* */ } await SI.close(); }
    };
    // r4176 (its ruling on the cap): a failed show of ANY kind stays owed with no cap — but three shows in a row whose flip tab landed in
    // ANOTHER window than the front's (both windows known: measured at the show) leave the front as it is, said once. `stand` names the
    // stand-in's failure; each leg runs `n` thaws for A and reads A's front owed or not after each
    const CANCH2 = 'const SHOW_TRIES = 3;';
    if (!dsrc.includes(CANCH2)) ok(false, 'the anchor of the control «no cap» is not in the source (src/server/browser-dialogs.js)');
    const DDn2 = dsrc.includes(CANCH2) ? M.load('src/server/browser-dialogs.js', editAnchor(dsrc, CANCH2, 'const SHOW_TRIES = Infinity; // no cap', 'src/server/browser-dialogs.js'), 'r4176-no-cap') : null;
    const capLeg = async (Dmod, stand, n, pid) => {
      const SI = await standIn(stand); const said = []; const D = mkD(Dmod, SI, said);
      try {
        await D.arm(pid, { budgetMs: 3000 });
        const opened = await until(() => !!D.paintFacts(pid), 3000);
        const fz = opened ? await D.freezePaint(pid) : null; const hidden = [], failedN = [], shownN = [];
        for (let k = 0; k < n && fz && fz.ok; k++) { const th = await D.thawPaint(pid, { holder: hA2(pid) }); hidden.push((D.paintFacts(pid) || {}).hidden); failedN.push(th && th.failed ? th.failed.map((x) => x.failed).join() : ''); shownN.push((ids2(th) || []).length); }
        return { opened, fz: fz && fz.ok, hidden, failed: failedN, shown: shownN, flips: SI.st.creates.filter((c) => !c.newWindow).length, said: said.filter((x) => x.includes('[idle_paint_show_failed]')) };
      } finally { try { D.shutdown(); } catch { /* */ } await SI.close(); }
    };
    // (b) the keeper's sweep asks retryOwedShows while a viewer watches: the failed show of A's front is tried again — and only it
    const retryLeg = async (Dmod) => {
      const SI = await standIn({ failCreate: (n) => n === 2 }); const PID = 'bp-0000c243'; const said = []; const D = mkD(Dmod, SI, said);
      try {
        await D.arm(PID, { budgetMs: 3000 });
        const opened = await until(() => !!D.paintFacts(PID), 3000);
        const fz = opened ? await D.freezePaint(PID) : null;
        const th1 = fz && fz.ok ? await D.thawPaint(PID, { holder: hA2(PID) }) : null; const f1 = D.paintFacts(PID) || {};
        const r = fz && fz.ok ? await D.retryOwedShows(PID) : null; const f2 = D.paintFacts(PID) || {};
        return { opened, th1: ids2(th1), owed1: f1.owedShows, hidden1: f1.hidden, retried: r && r.retried, shown: ids2(r), owed2: f2.owedShows, hidden2: f2.hidden };
      } finally { try { D.shutdown(); } catch { /* */ } await SI.close(); }
    };
    // the round's should: a show counted failed that DID happen (the flip tab's window unread, the flip done) — at the next thaw A's front
    // is read first: «visible» ⇒ forgotten, never flipped again (a retry would activate it over the agent's own tab)
    const alreadyLeg = async (Dmod) => {
      const SI = await standIn({ blindMade: (n) => n === 2 }); const PID = 'bp-0000c244'; const said = []; const D = mkD(Dmod, SI, said);
      try {
        await D.arm(PID, { budgetMs: 3000 });
        const opened = await until(() => !!D.paintFacts(PID), 3000);
        const fz = opened ? await D.freezePaint(PID) : null;
        const th1 = fz && fz.ok ? await D.thawPaint(PID, { holder: hA2(PID) }) : null;
        const th2 = fz && fz.ok ? await D.thawPaint(PID, { holder: hA2(PID) }) : null;
        return { opened, failed1: th1 && th1.failed ? th1.failed.map((x) => [x.targetId, x.failed]) : [], already2: th2 && th2.already, shown2: ids2(th2), flips: SI.st.creates.filter((c) => !c.newWindow).length, hidden2: (D.paintFacts(PID) || {}).hidden };
      } finally { try { D.shutdown(); } catch { /* */ } await SI.close(); }
    };
    // r4186 (its must, law 2): a failed show leaves A's front owed; the agent's verb then brings TA0 forward in A's window. On the sweep's
    // retry AND on a verb's thaw, A is no longer its window's front: forgotten, never activated over TA0; an unanswered read keeps it owed,
    // nothing shown. RED: 6ed465256 (A's own visibility only — A activated over the agent's tab)
    const MVANCH = "    if (winA != null && near.some((x) => x.win === winA && x.vis === 'visible')) return 'moved';";
    if (!dsrc.includes(MVANCH)) ok(false, 'the anchor of the control «an owed front shown over the tab brought forward» is not in the source (src/server/browser-dialogs.js)');
    const DDmv = dsrc.includes(MVANCH) ? M.load('src/server/browser-dialogs.js', editAnchor(dsrc, MVANCH, '    // 6ed465256: only its own visibility read', 'src/server/browser-dialogs.js'), 'r4186-shown-over-moved') : null;
    const movedLeg = async (Dmod, road, { muteNear = false } = {}) => {
      const SI = await standIn({ failCreate: (n) => n === 2 }); const PID = road === 'retry' ? 'bp-0000c247' : 'bp-0000c248'; const said = []; const D = mkD(Dmod, SI, said, 0.3);
      try {
        await D.arm(PID, { budgetMs: 3000 });
        const opened = await until(() => !!D.paintFacts(PID), 3000);
        const fz = opened ? await D.freezePaint(PID) : null;
        const th1 = fz && fz.ok ? await D.thawPaint(PID, { holder: hA2(PID) }) : null;
        SI.bring(TA0); if (muteNear) SI.st.muteVis.add(TA0);
        const a0 = SI.st.acts.length;
        const r = road === 'retry' ? await D.retryOwedShows(PID) : await D.thawPaint(PID, { holder: hA2(PID) });
        const f = D.paintFacts(PID) || {};
        const th3 = muteNear ? null : await D.thawPaint(PID, { holder: hA2(PID) });
        return { opened, failed1: th1 && th1.failed ? th1.failed.length : 0, moved: r && r.moved, unread: r && r.unread, shown: ids2(r), actsOfA: SI.st.acts.slice(a0).filter((t) => t === TA).length, owed: f.owedShows, hidden: f.hidden, after: th3 && { thawed: th3.thawed, shown: ids2(th3) } };
      } finally { try { D.shutdown(); } catch { /* */ } await SI.close(); }
    };
    // r4186 (law 3): the sweep's retry backs off on a placed clock — tried at 0 s, then after 5, 10, 20, 40, 60 s; reset when shown
    const backLeg = async (Dmod) => {
      let failing = true; const clock = { t: 1795100000000 };
      const SI = await standIn({ failCreate: (n) => n >= 2 && failing }); const PID = 'bp-0000c249'; const said = []; const D = mkD(Dmod, SI, said, 1, clock);
      try {
        await D.arm(PID, { budgetMs: 3000 });
        const opened = await until(() => !!D.paintFacts(PID), 3000);
        const fz = opened ? await D.freezePaint(PID) : null;
        if (fz && fz.ok) await D.thawPaint(PID, { holder: hA2(PID) });
        const t0 = clock.t, tried = [], skipped = [];
        for (const at of [0, 1, 5, 9, 15, 34, 35, 75, 76, 140]) { clock.t = t0 + at * 1000; const r = await D.retryOwedShows(PID); (r && r.retried ? tried : skipped).push(at); }
        failing = false; clock.t = t0 + 200 * 1000;
        const back = await D.retryOwedShows(PID); const f = D.paintFacts(PID) || {};
        return { opened, tried, skipped, back: back && { retried: back.retried, shown: ids2(back) }, owed: f.owedShows };
      } finally { try { D.shutdown(); } catch { /* */ } await SI.close(); }
    };
    // the round's should: «four failed creates never give a front up» gets a red of its own — every reason counted toward the cap, as at 3ae970836
    const RANCH = "    if (why !== 'another window') { w.showOwed.add(tid); w.otherWin.delete(tid); return true; }";
    if (!dsrc.includes(RANCH)) ok(false, 'the anchor of the control «every reason counted toward the cap» is not in the source (src/server/browser-dialogs.js)');
    const DDrc = dsrc.includes(RANCH) ? M.load('src/server/browser-dialogs.js', editAnchor(dsrc, RANCH, '    // 3ae970836: every reason counted toward the cap', 'src/server/browser-dialogs.js'), 'r4186-every-reason-capped') : null;
    const [mvR, mvV, mvC, mvU, bk, slowC] = await Promise.all([movedLeg(DD, 'retry'), movedLeg(DD, 'verb'), DDmv ? movedLeg(DDmv, 'retry') : Promise.resolve(null), movedLeg(DD, 'retry', { muteNear: true }), backLeg(DD),
      DDrc ? capLeg(DDrc, { failCreate: (n) => n >= 2 && n <= 5 }, 5, 'bp-0000c24a') : Promise.resolve(null)]);
    ok(mvR.failed1 === 1 && J(mvR.moved) === J([TA]) && mvR.actsOfA === 0 && mvR.owed === 0 && mvR.hidden === 1 && !!mvR.after && mvR.after.thawed === false,
      'r4186 (its must, law 2) on the SWEEP\'s retry: A\'s owed front, its window now showing the tab the agent brought forward, is forgotten — never activated over it; the next verb\'s thaw has nothing to show (B\'s front still owed to B)', mvR);
    ok(mvV.failed1 === 1 && J(mvV.moved) === J([TA]) && mvV.actsOfA === 0 && mvV.owed === 0 && mvV.hidden === 1,
      'r4186 (law 2) on a VERB\'s thaw: the same — A forgotten, never activated over the tab brought forward', mvV);
    if (DDmv) ok(!!mvC && mvC.actsOfA >= 1 && J(mvC.shown) === J([TA]), 'CONTROL (6ed465256: an owed front read by its own visibility only): A is activated over the agent\'s tab — the moved tab, the live view jumps — RED', mvC);
    ok(J(mvU.unread) === J([TA]) && mvU.actsOfA === 0 && mvU.owed === 1,
      'r4186 (law 2): a read that decides it does not answer (the tab brought forward is silent) — A kept owed, nothing shown (unknown is never «not»)', mvU);
    ok(J(bk.tried) === J([0, 5, 15, 35, 75, 140]) && J(bk.skipped) === J([1, 9, 34, 76]) && !!bk.back && bk.back.retried === 1 && J(bk.back.shown) === J([TA]) && bk.owed === 0,
      'r4186 (law 3): the sweep\'s retry of a show that keeps failing backs off — tried at 0, 5, 15, 35, 75 and 140 s (the wait doubling 5 → 60 s), and shown when Chrome answers', bk);
    if (DDrc) ok(!!slowC && slowC.said.length === 1 && slowC.hidden[2] === 1, 'CONTROL (3ae970836: every reason counted toward the cap): three failed creates on a loaded Chrome give the front up for good — RED', slowC);
    const [sv, sv2, ss2, av, ac2, ov, oc2, slow5, other4, otherC, rt, al] = await Promise.all([sayLeg(DD), DDv2 ? sayLeg(DDv2) : Promise.resolve(null), DDs2 ? sayLeg(DDs2) : Promise.resolve(null),
      actLeg(DD), DDa2 ? actLeg(DDa2) : Promise.resolve(null), showLeg(DD), DDo2 ? showLeg(DDo2) : Promise.resolve(null),
      capLeg(DD, { failCreate: (n) => n >= 2 && n <= 5 }, 5, 'bp-0000c242'), capLeg(DD, { flipWin: (n) => (n >= 2 ? 9 : null) }, 4, 'bp-0000c245'), DDn2 ? capLeg(DDn2, { flipWin: (n) => (n >= 2 ? 9 : null) }, 4, 'bp-0000c246') : Promise.resolve(null),
      retryLeg(DD), alreadyLeg(DD)]);
    const plain = (x) => !/example|https?:/.test(x);
    ok(!!sv.fz1 && sv.fz1.why === 'front_unread' && sv.fz1.unread === 2 && !!sv.fz2 && sv.fz2.why === 'front_unread' && sv.passes1 === 2 && sv.said1.length === 1 && sv.said1[0].includes('bp-0000c23f') && sv.said1[0].includes('2 tab(s)') && sv.said1.every(plain)
      && !!sv.fz3 && sv.fz3.ok === true && sv.passes2 === 0 && !!sv.fz4 && sv.fz4.why === 'front_unread' && sv.said2.length === 2,
      'r4095 (2): a browser not frozen because two tabs never answer is SAID once a stretch — its id and the count, never an address or a title — the passes counted; the stretch ends at a freeze, the next one is said again', sv);
    ok(sv.reads1 === 4 && sv.spanMs != null && sv.spanMs < 250, `r4095 (2): the freeze's visibility reads run at once, each its own bound — all 4 asked within ${sv.spanMs} ms, two never answering (one after another: a bound each, 300 ms here)`, { reads: sv.reads1, spanMs: sv.spanMs });
    if (DDv2) ok(!!sv2 && sv2.reads1 === 4 && sv2.spanMs >= 500, 'CONTROL (3623606d5: the reads one after another): the reads span two bounds — a tab that never replies costs every keeper tick a second — RED', sv2 && { reads: sv2.reads1, spanMs: sv2.spanMs });
    if (DDs2) ok(!!ss2 && ss2.fz1 && ss2.fz1.why === 'front_unread' && ss2.said2.length === 0, 'CONTROL (3623606d5: never said): the browser keeps drawing for good and nothing says so — RED', ss2 && { said: ss2.said2.length });
    ok(!!av.th1 && av.th1.unthawed === 1 && av.frozen1 === true && av.thawUnread1 === 1 && av.life1 === 'frozen' && J(av.th1.shown) === J([TA]) && av.said.length === 1 && av.said[0].includes('1 tab(s)') && av.said.every(plain)
      && !!av.th2 && av.th2.thawed === true && !av.th2.unthawed && av.frozen2 === false && av.life2 === 'active' && J(av.asks) === J({ [TA0]: 1, [TA]: 2, [TB]: 1, [TB0]: 1 }),
      'r4095 (3) / r4176 (a): a tab whose activation did not answer is UNKNOWN — the watch stays «frozen» (said once, the fronts still shown) and the next thaw asks again ONLY that tab: it is active', av);
    if (DDa2) ok(!!ac2 && ac2.frozen1 === false && !!ac2.th2 && ac2.th2.thawed === false && ac2.life2 === 'frozen', 'CONTROL (3623606d5: «active» whatever the replies): the watch says active, the next thaw finds nothing to do — the tab stays frozen — RED', ac2);
    ok(!!ov.fz && ov.fz.ok && J(ov.th1) === J([]) && J(ov.failed1) === J([[TA, 'no flip tab']]) && ov.hidden1 === 2 && J(ov.th2) === J([TA]) && ov.hidden2 === 1,
      'r4095 (3): a show that failed (Chrome made no flip tab) leaves A\'s front owed — the next thaw shows it (B\'s stays owed to B)', ov);
    ok(slow5.fz === true && J(slow5.hidden) === J([2, 2, 2, 2, 1]) && J(slow5.failed) === J(['no flip tab', 'no flip tab', 'no flip tab', 'no flip tab', '']) && J(slow5.shown) === J([0, 0, 0, 0, 1]) && slow5.said.length === 0,
      'r4176 (the ruling): a front whose flip tab Chrome did not make, four thaws in a row (a loaded Chrome), is NEVER given up — owed until the fifth thaw shows it, nothing said', slow5);
    ok(other4.fz === true && J(other4.hidden) === J([2, 2, 1, 1]) && J(other4.failed) === J(['another window', 'another window', 'another window', '']) && other4.flips === 3 && other4.said.length === 1 && other4.said[0].includes('another window') && other4.said.every(plain),
      'r4176 (the ruling): three shows in a row whose flip tab landed in ANOTHER window than the front\'s (both known — the measure, as a popup window\'s front shows it) leave the front as it is, said once; never a flip at every verb', other4);
    if (DDn2) ok(!!otherC && J(otherC.hidden) === J([2, 2, 2, 2]) && otherC.flips === 4 && otherC.said.length === 0, 'CONTROL (no cap): a front whose flip always lands in another window is flipped at every thaw for good — RED', otherC);
    ok(J(rt.th1) === J([]) && rt.owed1 === 1 && rt.hidden1 === 2 && rt.retried === 1 && J(rt.shown) === J([TA]) && rt.owed2 === 0 && rt.hidden2 === 1,
      'r4176 (b): a failed show is retried by retryOwedShows (the keeper\'s sweep asks it while a viewer watches) — A\'s front shown without the agent\'s next verb, B\'s still owed to B', rt);
    ok(J(al.failed1) === J([[TA, 'window unread']]) && J(al.already2) === J([TA]) && J(al.shown2) === J([]) && al.flips === 1 && al.hidden2 === 1,
      'the round\'s should: a show counted failed that did happen (its flip tab\'s window unread) is read first at the next thaw — «visible», forgotten, never flipped again', al);
    if (DDo2) ok(!!oc2 && J(oc2.th1) === J([TA]) && !(oc2.th2 || []).length && oc2.hidden1 === 1, 'CONTROL (3623606d5: a front forgotten before it is shown): the failed show forgets it — still hidden, nothing shows it again — RED', oc2);
    // ═══ B-bcf8 (主开发 r4256): THE STILL TABS BY CODE — the watch's own marks as the keeper's digest carries them (stillTabs), over
    //     the same stand-in Chrome: each of the three appears while its fact stands and clears when it ends; a LEFT tab is dropped only
    //     when its read says «visible» (recheckLeft: reads only), kept while hidden or when the read does not answer; the watch's
    //     decisions are the ones above (its flips counted) ═══
    const stillOf = (D, PID) => (typeof D.stillTabs === 'function' ? D.stillTabs(PID) : null);   // a watch without it (the base) reads as nothing said
    const recheckOf = async (D, PID) => (typeof D.recheckLeft === 'function' ? D.recheckLeft(PID) : { cleared: null });
    const stillLeg = async (Dmod, sfx) => {
      const out = {};
      { // thaw-unread: A's front's activation never answers ⇒ still (frozen); the next thaw answered ⇒ gone
        const SI = await standIn(); const PID = 'bp-0000c25' + sfx; const D = mkD(Dmod, SI, []);
        try {
          await D.arm(PID, { budgetMs: 3000 }); const opened = await until(() => !!D.paintFacts(PID), 3000);
          const fz = opened ? await D.freezePaint(PID) : null; const s0 = stillOf(D, PID);
          SI.st.muteAct.add(TA); if (fz && fz.ok) await D.thawPaint(PID, { holder: hA2(PID) }); const s1 = stillOf(D, PID);
          SI.st.muteAct.clear(); if (fz && fz.ok) await D.thawPaint(PID, { holder: hA2(PID) }); const s2 = stillOf(D, PID);
          out.thaw = { fz: !!(fz && fz.ok), s0, s1, s2 };
        } finally { try { D.shutdown(); } catch { /* */ } await SI.close(); }
      }
      { // show-owed: the thaw's flip create fails (Chrome's own error) ⇒ still (A's front owed); the next thaw shows it ⇒ gone
        const SI = await standIn({ failCreate: (n) => n === 2 }); const PID = 'bp-0000c26' + sfx; const D = mkD(Dmod, SI, []);
        try {
          await D.arm(PID, { budgetMs: 3000 }); const opened = await until(() => !!D.paintFacts(PID), 3000);
          const fz = opened ? await D.freezePaint(PID) : null;
          if (fz && fz.ok) await D.thawPaint(PID, { holder: hA2(PID) }); const s1 = stillOf(D, PID);
          if (fz && fz.ok) await D.thawPaint(PID, { holder: hA2(PID) }); const s2 = stillOf(D, PID);
          out.owed = { fz: !!(fz && fz.ok), s1, s2 };
        } finally { try { D.shutdown(); } catch { /* */ } await SI.close(); }
      }
      { // show-left: A's flip lands in another window three thaws in a row ⇒ left (still); a recheck while it is hidden keeps it, a
        // read with no answer keeps it; brought forward (the person's press on its chip, the agent's own switch) ⇒ the recheck drops it
        const SI = await standIn({ flipWin: (n) => (n >= 2 ? 9 : null) }); const PID = 'bp-0000c27' + sfx; const D = mkD(Dmod, SI, []);
        try {
          await D.arm(PID, { budgetMs: 3000 }); const opened = await until(() => !!D.paintFacts(PID), 3000);
          const fz = opened ? await D.freezePaint(PID) : null; const seq = [];
          for (let k = 0; k < 4 && fz && fz.ok; k++) { await D.thawPaint(PID, { holder: hA2(PID) }); seq.push((stillOf(D, PID) || {})[TA] || null); }
          const r1 = await recheckOf(D, PID); const s1 = stillOf(D, PID);
          SI.st.muteVis.add(TA); const r2 = await recheckOf(D, PID); const s2 = stillOf(D, PID); SI.st.muteVis.clear();
          SI.bring(TA); const r3 = await recheckOf(D, PID); const s3 = stillOf(D, PID);
          out.left = { fz: !!(fz && fz.ok), seq, r1, s1, r2, s2, r3, s3, flips: SI.st.creates.filter((c) => !c.newWindow).length };
        } finally { try { D.shutdown(); } catch { /* */ } await SI.close(); }
      }
      return out;
    };
    // r4412 (3): THE FRONT IS REMEMBERED (row B-98f5's law: the freeze remembers every front) — A's page sits BEHIND A's blank in its
    // window; the person's press brings it forward (the session's own `tab <id>`: here the stand-in's bring); the browser idles into its
    // freeze and a thaw for A shows THAT page, never the blank it was behind. Its contrast: no press — the thaw shows the blank
    const frontKeptLeg = async (Dmod, pressed, sfx) => {
      const SI = await standIn(); const PID = 'bp-0000c28' + sfx; const D = mkD(Dmod, SI, []);
      try {
        await D.arm(PID, { budgetMs: 3000 }); const opened = await until(() => !!D.paintFacts(PID), 3000);
        SI.bring(TA0); if (pressed) SI.bring(TA);   // A's blank in front of its page; the press brings the page forward
        const fz = opened ? await D.freezePaint(PID) : null;
        const th = fz && fz.ok ? await D.thawPaint(PID, { holder: hA2(PID) }) : null;
        return { fz: fz && { ok: fz.ok, fronts: fz.fronts }, shown: ids2(th), pageHidden: SI.st.hid.has(TA) };
      } finally { try { D.shutdown(); } catch { /* */ } await SI.close(); }
    };
    const [fr, frNo] = await Promise.all([frontKeptLeg(DD, true, '0'), frontKeptLeg(DD, false, '1')]);
    ok(!!fr.fz && fr.fz.ok && J(fr.shown) === J([TA]) && fr.pageHidden === false && !!frNo.fz && frNo.fz.ok && J(frNo.shown) === J([TA0]),
      'B-bcf8 r4412 (3): the tab the person brings forward is the front the freeze remembers — after the idle freeze, the thaw for A shows THAT page (drawing again), never the blank it sat behind; without the press the thaw shows the blank', { pressed: fr, contrast: frNo });
    const judgeStill = (x) => !!x && !!x.thaw && x.thaw.fz && J(x.thaw.s0) === J({}) && J(x.thaw.s1) === J({ [TA]: 'thaw-unread' }) && J(x.thaw.s2) === J({})
      && !!x.owed && x.owed.fz && J(x.owed.s1) === J({ [TA]: 'show-owed' }) && J(x.owed.s2) === J({});
    const judgeLeft = (x) => !!x && !!x.left && x.left.fz && J(x.left.seq) === J(['show-owed', 'show-owed', 'show-left', 'show-left']) && x.left.flips === 3
      && x.left.r1.cleared === 0 && J(x.left.s1) === J({ [TA]: 'show-left' }) && x.left.r2.cleared === 0 && J(x.left.s2) === J({ [TA]: 'show-left' }) && x.left.r3.cleared === 1 && J(x.left.s3) === J({});
    // the reds, each built through anchored() (an anchor gone or spelled twice throws by name): the left tab never kept by id (the
    // watch as it was: a flag a browser), and a recheck that drops a left tab on any answer (a hidden one too)
    const NLANCH = '    (w.showLeft || (w.showLeft = new Set())).add(tid);', ANYANCH = "if (vis[i] === 'visible' && w.showLeft";
    for (const [a, n] of [[NLANCH, 'the left tab kept by id'], [ANYANCH, 'a left tab dropped only when it reads visible']]) if (!dsrc.includes(a)) ok(false, `the anchor of the B-bcf8 control «${n}» is not in the source (src/server/browser-dialogs.js)`);
    const DDnl = dsrc.includes(NLANCH) ? M.load('src/server/browser-dialogs.js', anchored(dsrc, NLANCH, '    /* B-bcf8 control: the tab left is not kept */', 'B-bcf8: the left tab kept by id'), 'bcf8-left-not-kept') : null;
    const DDany = dsrc.includes(ANYANCH) ? M.load('src/server/browser-dialogs.js', anchored(dsrc, ANYANCH, "if (vis[i] !== undefined && w.showLeft", 'B-bcf8: a left tab dropped only when it reads visible'), 'bcf8-left-any-answer') : null;
    const [stl, stlNl, stlAny] = await Promise.all([stillLeg(DD, '0'), DDnl ? stillLeg(DDnl, '1') : Promise.resolve(null), DDany ? stillLeg(DDany, '2') : Promise.resolve(null)]);
    ok(judgeStill(stl), 'B-bcf8 (r4256): the watch\'s still tabs by code — a thaw that got no reply from A\'s front: «thaw-unread» while it stands, gone at the thaw that answers; a failed show: «show-owed», gone when it is shown', { thaw: stl.thaw, owed: stl.owed });
    ok(judgeLeft(stl), 'B-bcf8 (r4256): a front whose flip landed in another window three thaws in a row is «show-left» (owed before it; three flips, as the watch decides) — kept while hidden and when its read does not answer (unknown is never «not»), dropped when it comes forward', stl.left);
    if (DDnl) ok(!judgeLeft(stlNl) && !(stlNl.left.seq || []).includes('show-left'), 'CONTROL (the watch as it was: the tab left is not kept by id): the page left hidden for good is said to nobody — RED', stlNl.left && stlNl.left.seq);
    if (DDany) ok(!judgeLeft(stlAny) && stlAny.left.r1.cleared === 1, 'CONTROL (a recheck that drops a left tab on ANY answer): a page still hidden is called come forward — RED', stlAny.left && stlAny.left.r1);
  }
}
for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 1 })) ok(r.pass, r.name, r.detail);   // a FLOOR: the moved block's copies

CHK.report();
