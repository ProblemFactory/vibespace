#!/usr/bin/env node
// WHERE A PRESS OF ⟳ BEGINS, AND WHEN NOBODY WAS ASKED (lane bl-accounts, 主开发 r18256, round 873), through the real refresh route, the real
// engine and the real panel road (scripts/usage-answer-world.mjs):
//   ① within a minute of another row's read the program hands on that row's figure, unasked: the machine's own sign-in, and a row its panel
//     cannot read, are told when to press again, and no mark of an old answer is left
//   ② while an old answer stands each road has its turn: the one that brought no figure is not the first at the next press, whatever the cause,
//     so that no road stands in the way of one that works
//   ③ one ask a press while an old answer stands, also at a panel that was not first
//   ④ a program that could not be started asked nobody; a row turned off meanwhile ends the press; a chat's figure that was not written is said so
// Red controls: copies of the product files with anchored edits (scripts/mutant-copy.mjs).
// Run: node scripts/test-usage-answer-roads.mjs
import './scratch.mjs';   // FIRST (§113)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { worldsOf, MIN, T, iso, R5, R7, body, store } from './usage-answer-world.mjs';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, msg, detail) => {
  if (typeof msg !== 'string' || msg.length === 0) throw new TypeError(`ok(cond, name): the name is a ${typeof msg} — the arguments are swapped`);
  if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean (${msg})`);
  if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (detail === undefined ? '' : ` — ${String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 700)}`)); }
};
const M = mutantCopies('usage-answer-roads', REPO), ROUTES = 'src/usage-routes.js', HERE = '__global__';
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
/** the refresh route with these edits, each anchored: [[from, to], …] */
const routes = (edits, tag) => ({ routes: M.write(ROUTES, edits.reduce((s, [from, to], i) => anchored(s, from, to, `${tag} ${i + 1}`), read(ROUTES)), tag) });

// the clock: `skew` ahead, and ten times as fast while a press is under way
const realNow = Date.now; let skew = 0, quickFrom = 0;
Date.now = () => realNow() + skew + (quickFrom ? (realNow() - quickFrom) * 9 : 0);
const world = worldsOf({ name: 'usage-answer-roads', quick: (on) => { quickFrom = on ? realNow() : 0; } });
// the token road's request is counted and never sent; `road.answer` = the vendor's body it brings (null = it fails)
const https = require('node:https'), request0 = https.request, road = { sends: 0, answer: null };
https.request = (url, opts, cb) => {
  const quota = /usage$/.test(String(url)); if (quota) road.sends++;
  const q = { on(ev, fn) { if (ev === 'error') q.fail = fn; return q; }, write() { }, setTimeout() { return q; }, destroy() { },
    end() { setImmediate(() => { if (!quota || !road.answer) return q.fail && q.fail(new Error('a stand-in: nothing is sent')); const on = {}; cb({ statusCode: 200, headers: {}, on: (ev, fn) => { on[ev] = fn; } }); on.data(JSON.stringify(road.answer)); on.end(); }); } };
  return q;
};
const V = [30, 40], five = (w, key) => { const f = w.file(key); return f && f.fiveHour ? Math.round(f.fiveHour.utilization * 100) : null; };
const fresh = (o) => { skew = 0; road.sends = 0; road.answer = null; return world(o); };

// ── ① within a minute of another row's read ─────────────────────────────────
{
  /** a named row is read by its chat, which leaves the program's one store with its figure; 20 s later the machine's own sign-in is pressed, and a
   *  row without a sign-in in its folder; 70 s after the first press the page asks by itself for the machine's own */
  const minute = async (o, { chat = true } = {}) => {
    const w = fresh(o), a = w.named('First'), bare = w.am.createSubscription({ name: 'No sign-in' }).id; w.chat(a, { id: 'chat-1' }); if (chat) w.chat(null, { id: 'chat-2' }); w.chat(bare, { id: 'chat-3' });
    w.setStore(store(T - 10 * MIN, 11, 12)); w.reply = body(...V); w.onAsk = (id) => { if (id === 'chat-1') w.setStore(store(Date.now(), ...V)); };
    const first = await w.press(a); skew = 20e3; const j = await w.press(HERE), left = Math.round(((j.retryAt || 0) - Date.now()) / 1000), panels = w.panels(), b = await w.press(bare), none = w.file(HERE) === null && w.file(bare) === null;
    skew = 75e3; w.setStore(store(Date.now() + 5e3, ...V)); const own = await w.press(HERE, { silent: true });
    return { first: first.success === true && first.rung === 'control', code: j.code || null, rung: j.rung, left, panels, bare: b.code || null, none, own: own.success === true ? own.rung : own.reason || own.code || null, five: five(w, HERE), sends: road.sends };
  };
  const m = await minute({}), p = await minute({}, { chat: false });
  ok(m.first && m.code === 'store-young' && m.rung === 'control' && m.left > 20 && m.left <= 60 && m.panels === 0 && m.none && m.sends === 0, '① the machine’s own sign-in, 20 s after a named row: its chat hands on that row’s figure, nothing is written, no second program is started, and the answer says when to press again', m);
  ok(m.own === 'control' && m.five === 30, '① …that is no old answer: when the minute is over the page may ask by itself, and the chat is asked first', m);
  ok(p.code === 'store-young' && p.rung === 'panel' && p.panels === 1 && p.none && p.own === 'panel' && p.five === 30, '① …with no chat on it, its panel hands on the same figure: the same answer, and no pause of a minute from there', p);
  ok(m.bare === 'store-young', '① …and a row its panel cannot read, whose chat handed that figure on: told the same, never that it has no sign-in', m.bare);
  const r = await minute(routes([["if (parsedVia && viaSession.unplaced) {", "if (false) {"], ["  if (told.kind === 'vendor' && told.at && !told.ours && Date.now()", "  if (false && Date.now()"], ["  if (!token && youngAt) return notAsked ? storeYoung(youngAt, 'control') : oldAnswer('unsure', 'panel', answerLaw.OLD_ANSWER_WHY.unsure);\n", ""]], 'routes-young'));
  ok(r.code === 'old-answer' && r.panels === 1 && r.own === 'old-answer' && r.five === null && r.bare !== 'store-young', '① RED: taken for an old answer, the page’s own ask is held for half an hour, though nobody was asked', r);
  // the minute's edge: asked while the store is 45 s old, answered when it is over a minute: the vendor may have been asked, and what came is an old answer, with its pause
  const edge = async (o, chat) => { const w = fresh(o), a = w.named('First'); let left = 0; w.chat(a); w.reply = body(...V); w.setStore(store(T - 10 * MIN, 11, 12)); w.onAsk = (id) => { if (id === 'chat-1') { left = Date.now(); w.setStore(store(left, ...V)); } }; await w.press(a);
    skew += left + 45e3 - Date.now(); if (chat) { w.chat(null, { id: 'chat-2' }); w.hold = true; } else w.panelHeld(); const asked = () => w.waiting.length + w.panels() > 0, look = setInterval(() => { if (asked()) { clearInterval(look); skew += 25e3; w.go(); w.release(); } }, 5);
    const j = await w.press(HERE); skew += 5e3; const k = await w.press(HERE); return `${j.code} ${k.code} ${w.chats - 1},${w.panels()}`; };
  const EDGE = [[" && !told.ours && Date.now() - told.at < answerLaw.SNAPSHOT_MS) {", " && !told.ours) {"], ["if (Date.now() - youngAt < answerLaw.SNAPSHOT_MS) storeYoung(", "if (true) storeYoung("]];
  const e = [await edge({}), await edge({}, true), await edge(routes(EDGE, 'routes-edge')), await edge(routes(EDGE, 'routes-edge-chat'), true)];
  ok(e[0] === 'old-answer old-answer 0,1' && e[1] === 'old-answer old-answer 1,0' && /^store-young \S+ 0,2$/.test(e[2]) && /^store-young \S+ 2,0$/.test(e[3]), '① a store that passes its minute while the panel runs, or while the chat answers: an old answer, and the pause of a minute holds; RED: asked again five seconds later', e);
  const { refreshAnswerWords, broughtNothingNew, REFRESH_ANSWER_CODES, REFRESH_WORD_KEYS } = await import(path.join(REPO, 'src/lib/account-wall-words.js'));
  const said = refreshAnswerWords({ error: 'x', code: 'store-young', retryAt: Date.now() + 40e3 }, { name: 'Work' }), key = REFRESH_WORD_KEYS.find((k) => /for a minute Claude Code answers/.test(k)) || '';
  ok(/^Work was not read now: .*another account’s — read it again in (39|40) s\.$/.test(said.text) && said.type === null && broughtNothingNew({ code: 'store-young' }) && !broughtNothingNew({ code: 'read-failed' }) && REFRESH_ANSWER_CODES.includes('store-young'), '① the page says it in a sentence of its own, with the seconds, and not as an error', said);
  ok(!!key && ['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).includes(JSON.stringify(key) + ': ')), '① …in Chinese and Japanese too', key);
}

// ── ② each road in its turn ─────────────────────────────────────────────────
const BODY = { five_hour: { utilization: 33, resets_at: iso(R5) }, seven_day: { utilization: 41, resets_at: iso(R7) } };   // the token road's own figure
{
  /** so many presses, 80 s apart → who was asked: chats, panels, the token road */
  const go = async (w, key, n) => { for (let i = 0; i < n; i++) { await w.press(key); skew += 80e3; } return `${w.chats},${w.panels()},${road.sends}`; };
  const STAYS = routes([["!!standing && _lastRoad.get(key) !== 'panel' &&", '!!standing &&']], 'routes-panel-stays-first');
  // the vendor refuses for ten minutes: a new program asks at each start, the chat keeps that wait and asks nobody
  const waits = async (o) => { const w = fresh(o); w.chat(null); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(...V, { list: false }); return go(w, HERE, 6); };
  // the hub does not see the store this machine's program prints from: of its panel's figure nobody can say when it was read
  const unseen = async (o) => { const w = fresh(o); w.chat(null); w.noStore(); w.reply = body(36, 42, { own: true }); return go(w, HERE, 4); };
  const t = [await waits({}), await unseen({}), await waits(STAYS), await unseen(STAYS)];
  ok(t[0] === '3,3,0' && t[1] === '2,2,0' && t[2] === '1,3,2' && t[3] === '1,2,1', '② the machine’s own sign-in, while the vendor refuses, and where the program’s store is not seen: the chat and the panel take turns; RED: with the panel put first all the same the chat, which keeps the vendor’s wait, is never asked again', t);
  // a panel that finds no sign-in answers with its remedy, leaves no old answer, and has had its turn too
  const noSignIn = async (o) => { const w = fresh(o), id = w.named('Ended'); w.am.usageToken = () => null; w.chat(id); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(36, 42, { own: true }); w.panelNoLogin(); return go(w, id, 3); };
  const n = await noSignIn({}), nr = await noSignIn(routes([["(pv.code === 'spawn' || pv.code === 'write'))) _lastRoad.set(key, 'panel');", "(pv.code === 'spawn' || pv.code === 'write'))) { }"]], 'routes-forgets'));
  ok(n === '2,1,0' && nr === '1,2,0', '② …a panel that finds the sign-in ended: the next press asks the chat; RED: remembered with an old answer alone, the panel is run at every press', { product: n, red: nr });
  // …and one whose figure the row's file did not take has not: the vendor answered it
  const unkept = async (o) => { const w = fresh(o), id = w.named('Unkept'); w.chat(id); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(36, 42, { own: true }); fs.mkdirSync(path.join(w.cacheDir, id + '.json')); return go(w, id, 3); };
  const u = await unkept({}), ur = await unkept(routes([["(pv.code === 'spawn' || pv.code === 'write'))) _lastRoad", "(pv.code === 'spawn'))) _lastRoad"]], 'routes-unkept'));
  ok(u === '1,2,0' && ur === '2,1,0', '② …one whose figure could not be written stays the first; RED: taken for one that brought none', { product: u, red: ur });
  /** a named row beside a neighbour whose chat hangs for good, with a week of its own or without; its panel prints none, `token` = what its sign-in's own read brings at each press → what each press was, and the figure */
  const beside = async (o, { week = false, token = [], panel = null, n: many = 2 } = {}) => { const w = fresh(o), id = w.named('Beside'), out = []; w.chat(id); if (week) w.week(id); w.reply = body(...V); w.panelSilent();
    for (let i = 0; i < many; i++) { w.setStore(store(Date.now() + 200e3, ...V)); w.lostAsk(); road.answer = token[i] || null; if (panel === i) w.panel(...V); const c = w.chats, p = w.panels(id), s = road.sends, j = await w.press(id); out.push([w.chats > c && 'chat', w.panels(id) > p && 'panel', road.sends > s && 'token'].filter(Boolean).join('+') + (j.success ? ' ok' : '')); skew += 80e3; } return `${out.join(', ')}: ${five(w, id)}`; };
  const b = [await beside({}, { token: [null, BODY] }), await beside({}, { week: true }), await beside(routes([[' || !usageAsks().ownWeek(key))', ')']], 'routes-any-week'), { token: [null, BODY] })];
  ok(b[0] === 'panel, token ok: 33' && b[1] === 'panel, chat ok: 30' && b[2] === 'panel, chat: null', '② a row beside a chat that hangs, its own panel without a figure: the next press asks its chat where the week can say whose the answer is, and else sends its sign-in’s own read; RED: the chat all the same, and its true answer cannot be placed', b);
  const c = [await beside({}, { panel: 2, n: 3 }), await beside(routes([["{ _lastRoad.set(key, 'token'); return res.json({ error: 'refresh failed", "{ return res.json({ error: 'refresh failed"]], 'routes-token-again'), { panel: 2, n: 3 })];
  ok(c[0] === 'panel, token, panel ok: 30' && c[1] === 'panel, token, token: null', '② …that read failed too: the panel’s turn again, which has a figure by now; RED: the token road for good', c);
  // a figure told since (a turn's) begins the turns anew
  const anew = async (o) => { const w = fresh(o), id = w.named('Anew'); w.chat(id); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(36, 42, { own: true }); w.panelSilent(); await go(w, id, 2); w.passive(id, Date.now() - 5e3, 37, 42); w.week(id); w.am.usageToken = () => null; w.panel(...V); w.lostAsk(); await w.press(id); return `${w.chats},${w.panels(id)}`; };
  const a = await anew({}), ar = await anew(routes([['{ _oldAnswer.delete(key); _lastRoad.delete(key); }', '{ _oldAnswer.delete(key); }']], 'routes-old-turns'));
  ok(a === '1,2' && ar === '2,1', '② a turn’s figure told since: the turns begin anew, and for want of a turn the panel is taken; RED: passed over for what it did not bring before', { product: a, red: ar });
}

// ── ③ one ask a press ───────────────────────────────────────────────────────
{
  /** a chat's old answer, a panel without a figure, then the chat is closed: there is nobody of its turn */
  const closed = async (o, { token = true, lapsed = false } = {}) => { const w = fresh(o), id = w.named('Closed'); w.chat(id); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(36, 42, { own: true }); w.panelSilent(); for (let i = 0; i < 2; i++) { await w.press(id); skew += 80e3; }
    w.sessions.delete('chat-1'); if (token) road.answer = BODY; else w.am.usageToken = () => null; if (lapsed) w.app.locals.memberServeLapsed = () => true; const j = await w.press(id); return `${j.code || j.success} ${w.chats},${w.panels(id)},${road.sends} ${five(w, id)}`; };
  const END = ['((standing || youngAt) && blank)', '(false && blank)'], c = [await closed({}), await closed(routes([["=== 'panel' && (standing || noTurn) && !lapsed", "=== 'panel' && false"], END], 'routes-second-ask')), await closed({}, { token: false }), await closed(routes([END], 'routes-no-end'), { token: false })];
  ok(c[0] === 'true 1,1,1 33' && c[1] === 'true 1,2,1 33', '③ a panel that brought no figure, and no chat any more: the sign-in’s own read, one ask; RED: the panel again before it, two asks in one press', c.slice(0, 2));
  ok(c[2] === 'old-answer 1,2,0 null' && c[3] === 'no-token 1,2,0 null', '③ …where there is no such sign-in either, the panel once more, and «no figure that is certainly new»; RED: «no valid sign-in», of a row whose panel has just answered', c.slice(2));
  const l = [await closed({}, { lapsed: true }), await closed(routes([["(standing || noTurn) && !lapsed ?", "(standing || noTurn) ?"]], 'routes-lapsed'), { lapsed: true })];
  ok(l[0] === 'lapsed 1,2,0 null' && l[1] === 'lapsed 1,1,0 null', '③ …a lapsed subscription has its panel alone: a figure by the sign-in’s own read is no word that it serves again; RED: «still does not answer», and nobody was asked', l);
  // a chat that hands on a neighbour's figure, unasked, and then a panel without a figure: that was the one ask
  const handed = async (o) => { const w = fresh(o), first = w.named('First'), id = w.named('Second'); w.chat(first); w.chat(id, { id: 'chat-2' }); w.reply = body(...V); w.onAsk = (x) => { if (x === 'chat-1') w.setStore(store(Date.now(), ...V)); }; w.setStore(store(T - 10 * MIN, 11, 12)); await w.press(first); skew += 20e3; w.panelSilent(); const j = await w.press(id); return `${j.code} ${w.chats},${w.panels(id)},${road.sends}`; };
  const h = await handed({}), hr = await handed(routes([['((standing || youngAt) && blank)', '(standing && blank)']], 'routes-handed-on'));
  ok(h === 'old-answer 2,1,0' && hr === 'read-failed 2,1,1', '③ so too behind a chat that handed on its neighbour’s figure; RED: the token road asks the vendor a second time', { product: h, red: hr });
}

// ── ④ nobody was asked, a door that closed, a figure not written ────────────
{
  const gone = async (o) => { const w = fresh(o), id = w.named('Replaced'); w.chat(id); w.week(id); w.reply = body(...V); w.setStore(store(Date.now() + 200e3, ...V)); w.panelGone(); w.lostAsk(); const j = await w.press(id); return `${j.code || j.success} ${j.rung} ${w.chats} ${road.sends} ${five(w, id)}`; };
  const g = await gone({}), gr = await gone(routes([["unstarted = /^spawn/.test(String(err.syscall || ''));", ""]], 'routes-unstarted'));
  const later = async (o) => { const w = fresh(o), id = w.named('Replaced'); w.chat(id); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(36, 42, { own: true }); await w.press(id); skew = 80e3; w.panelGone(); const j = await w.press(id); w.panel(...V); skew = 160e3; const k = await w.press(id); return `${j.code} ${j.rung} ${w.chats} ${road.sends} then ${k.success === true} ${k.rung}`; };
  const lt = await later({}), lr = await later(routes([['(noTurn || (panelFirst && !refusedByName))', 'noTurn']], 'routes-into-the-token-road'));
  ok(lt === 'old-answer control 2 0 then true panel' && /^read-failed \S+ 1 1 /.test(lr), '④ …and behind an old answer: the chat, which knows the vendor’s wait, and the panel again once the program is there; RED: the token road asks straight into that wait', { product: lt, red: lr });
  /** an old answer stands, the program is not there, and a healthy neighbour's chat is answering: whose figures are filed */
  const healthy = async (o) => { const w = fresh(o), id = w.named('Replaced'), nb = w.named('Neighbour'); w.chat(id); w.chat(nb, { id: 'chat-2' }); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(36, 42, { own: true }); await w.press(id); skew = 80e3; w.panelGone();
    w.reply = body(...V); w.onAsk = () => w.setStore(store(Date.now(), ...V)); w.hold = true; setTimeout(w.release, 400); const js = await w.all([nb, id]); return js.map((j) => j.code || j.rung).join(); };
  const hl = await healthy({}), hlr = await healthy(routes([['waited: behind && noTurn,', 'waited: behind,']], 'routes-out-of-turn'));
  ok(hl === 'control,control' && hlr === 'old-answer,old-answer', '④ …beside a healthy neighbour that chat waits for its turn, and both rows get their figure; RED: out of turn, neither does', { product: hl, red: hlr });
  ok(g === 'true control 1 0 30' && gr === 'old-answer panel 0 0 null', '④ a program that is not there (it is being replaced) asked nobody: beside a silent neighbour the chat is asked after all; RED: taken for a panel that failed, the press ends', { product: g, red: gr });
  const shut = async (o, turn = false) => { const w = fresh(o), id = w.named('Shut'); w.chat(id); if (turn) { w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(36, 42, { own: true }); w.panelSilent(); for (let i = 0; i < 2; i++) { await w.press(id); skew += 80e3; } } w.reply = null; let off = false; w.setting = (k) => (off && k === 'accounts.onDemandQuotaRefresh' ? 'off' : undefined); w.onAsk = () => { off = true; }; const j = await w.press(id); return `${j.code} ${j.http || 200} ${w.panels()} ${road.sends}`; };
  const s = await shut({}), sr = await shut(routes([['  if (!cliOk && pv && pv.at >= t0 && DOOR_CODES.includes(pv.code)) return', '  if (false) return']], 'routes-door'));
  ok(s === 'refresh-off 403 0 0' && sr === 'read-failed 200 0 1', '④ the reading of usage turned off while a press waits for its chat: the press ends with that word; RED: the token road asks the vendor all the same', { product: s, red: sr });
  const st = await shut({}, true), str = await shut(routes([['if (!ownRead?.token || panelDoorRefusal(serverSetting)) ownRead = null;', 'if (!ownRead?.token) ownRead = null;']], 'routes-door-own-read'), true);
  ok(st === 'refresh-off 403 1 0' && str === 'read-failed 200 1 1', '④ …also where it is the turn of the sign-in’s own read; RED: that read is sent', { product: st, red: str });
  const kept = async (o) => { const w = fresh(o), id = w.named('Kept'); w.chat(id); w.reply = body(...V); w.setStore(store(Date.now() + 30e3, ...V)); fs.mkdirSync(path.join(w.cacheDir, id + '.json')); const j = await w.press(id); return `${j.code || j.success} ${j.rung} ${w.chats},${w.panels(id)},${road.sends}`; };
  const k = await kept({}), kr = await kept(routes([['if (viaSession.wrote === false && viaSession.target === key) {', 'if (false) {']], 'routes-unwritten'));
  ok(k === 'not-recorded control 1,0,0' && kr === 'true control 1,0,0', '④ a chat’s figure that the row’s file did not take is «not kept», and the vendor is not asked again; RED: told as a success', { product: k, red: kr });
}

https.request = request0; Date.now = realNow;
console.log(`\n${fail === 0 ? 'ALL PASS' : 'FAILED'} — ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
