#!/usr/bin/env node
// WHERE A PRESS OF ⟳ BEGINS, AND WHEN NOBODY WAS ASKED (lane bl-accounts, 主开发 r18256, round 873), through the real refresh route, the real
// engine and the real panel road (scripts/usage-answer-world.mjs):
//   ① within a minute of another row's read the program hands on that row's figure, unasked: the machine's own sign-in, and a row its panel
//     cannot read, are told when to press again, and no mark of an old answer is left; where this row's own week has moved, its figure is no
//     other row's
//   ② while an old answer stands, a panel that failed, stated no figure or read another account's week is not the first at the next press: the
//     chat is; one that finds no sign-in asked nobody, and hands the press to the chat; for want of a turn the panel is asked all the same
//   ③ a panel without a figure ends the press where it came first, or behind a chat that only handed on a stored figure: one ask; where it had
//     its turn before and no chat answers, the ladder goes on to the token road, as ever
//   ④ a program that could not be started asked nobody either; a figure that the row's file did not take is said so, and whether it is still to be written
// Red controls: copies of the product files with anchored edits (scripts/mutant-copy.mjs).
// Run: node scripts/test-usage-answer-roads.mjs
import './scratch.mjs';   // FIRST (§113)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { worldsOf, MIN, T, sec, iso, R5, R7, R7B, body, store } from './usage-answer-world.mjs';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, msg, detail) => {
  if (typeof msg !== 'string' || msg.length === 0) throw new TypeError(`ok(cond, name): the name is a ${typeof msg} — the arguments are swapped`);
  if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean (${msg})`);
  if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (detail === undefined ? '' : ` — ${String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 700)}`)); }
};
const M = mutantCopies('usage-answer-roads', REPO), ROUTES = 'src/usage-routes.js', ENGINE = 'src/server/usage-pool-engine.js', HERE = '__global__';
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
/** the refresh route with these edits, each anchored: [[from, to], …] */
const routes = (edits, tag) => ({ routes: M.write(ROUTES, edits.reduce((s, [from, to], i) => anchored(s, from, to, `${tag} ${i + 1}`), read(ROUTES)), tag) });

// the clock: `skew` ahead, and on by every wait of the product's that the world makes shorter
const realNow = Date.now; let skew = 0;
Date.now = () => realNow() + skew;
const world = worldsOf({ name: 'usage-answer-roads', ahead: (ms) => { skew += ms; }, stamp: require(path.join(REPO, 'src/window-stamp.js')).writeWindowStamp });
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
    return { first: first.success === true && first.rung === 'control', code: j.code || null, sole: j.sole, rung: j.rung, left, panels, bare: b.code || null, none, own: own.success === true ? own.rung : own.reason || own.code || null, five: five(w, HERE), sends: road.sends };
  };
  const m = await minute({}), p = await minute({}, { chat: false });
  ok(m.first && m.code === 'store-young' && m.sole === false && m.rung === 'control' && m.left > 20 && m.left <= 60 && m.panels === 0 && m.none && m.sends === 0, '① the machine’s own sign-in, 20 s after a named row: its chat hands on that row’s figure, nothing is written, no second program is started, and the answer says when to press again', m);
  ok(m.own === 'control' && m.five === 30, '① …that is no old answer: when the minute is over the page may ask by itself, and the chat is asked first', m);
  ok(p.code === 'store-young' && p.rung === 'panel' && p.panels === 1 && p.none && p.own === 'panel' && p.five === 30, '① …with no chat on it, its panel hands on the same figure: the same answer, and no pause of a minute from there', p);
  ok(m.bare === 'store-young', '① …and a row its panel cannot read, whose chat handed that figure on: told the same, never that it has no sign-in', m.bare);
  const r = await minute(routes([["if (parsedVia && viaSession.unplaced) {", "if (false) {"], ["  if (told.kind === 'vendor' && told.at && !told.ours && Date.now()", "  if (false && Date.now()"], ["  if (!token && youngAt && notAsked) return storeYoung(youngAt, 'control');\n", ""]], 'routes-young'));
  ok(r.code === 'old-answer' && r.panels === 1 && r.own === 'old-answer' && r.five === null && r.bare !== 'store-young', '① RED: taken for an old answer, the page’s own ask is held for half an hour, though nobody was asked', r);
  // the minute's edge: asked while the store is 45 s old, answered when it is over a minute: the vendor may have been asked, and what came is an old answer, with its pause
  const edge = async (o, chat) => { const w = fresh(o), a = w.named('First'); let left = 0; w.chat(a); w.reply = body(...V); w.setStore(store(T - 10 * MIN, 11, 12)); w.onAsk = (id) => { if (id === 'chat-1') { left = Date.now(); w.setStore(store(left, ...V)); } }; await w.press(a);
    skew += left + 45e3 - Date.now(); if (chat) { w.chat(null, { id: 'chat-2' }); w.hold = true; } else w.panelHeld(); const asked = () => w.waiting.length + w.panels() > 0, look = setInterval(() => { if (asked()) { clearInterval(look); skew += 25e3; w.go(); w.release(); } }, 5);
    const j = await w.press(HERE); skew += 5e3; const k = await w.press(HERE); return `${j.code} ${k.code} ${w.chats - 1},${w.panels()}`; };
  const EDGE = [[" && !told.ours && Date.now() - told.at < answerLaw.SNAPSHOT_MS) {", " && !told.ours) {"], ["if (Date.now() - youngAt < answerLaw.SNAPSHOT_MS) storeYoung(", "if (true) storeYoung("]];
  const e = [await edge({}), await edge({}, true), await edge(routes(EDGE, 'routes-edge')), await edge(routes(EDGE, 'routes-edge-chat'), true)];
  ok(e[0] === 'old-answer old-answer 0,1' && e[1] === 'old-answer old-answer 1,0' && /^store-young \S+ 0,2$/.test(e[2]) && /^store-young \S+ 2,0$/.test(e[3]), '① a store that passes its minute while the panel runs, or while the chat answers: an old answer, and the pause of a minute holds; RED: asked again five seconds later', e);
  // the week of the machine's own sign-in has moved: the window guard keeps the chat's true figure out, and the panel asked behind it prints the same store,
  // a moment old (the row has a reading on file: the guard knows the week of such a row alone). It is this row's: refused by the panel's own check of the login, or written where that check has nothing against it
  const moved = async (o, { known = true, young = 0 } = {}) => { const other = R7 + 24 * 60 * MIN, w = fresh({ ...o, before: (x) => { x.passive(HERE, T - 20 * MIN, 5, 6); x.week(HERE); }, deps: known ? { apiDerivedWindow: () => ({ sevenDay: sec(R7), fiveHour: null, scoped: {} }) } : {} }), week = { r7: R7B }; w.chat(null); w.setStore(store(young ? Date.now() - young : T - 10 * MIN, 11, 12, { r7: other })); w.reply = body(...V, week); if (young) w.panel(11, 12, other); else w.panel(...V, R7B);
    w.onAsk = young ? () => { skew += 100; } : () => { w.setStore(store(Date.now(), ...V, week)); skew += 5; }; const j = await w.press(HERE), said = `${j.code || 'ok'} ${j.rung} ${w.chats},${w.panels()},${road.sends} ${five(w, HERE)}`; if (!young) return said;
    skew += 20e3; const k = await w.press(HERE); return `${said} then ${k.code || k.reason} ${w.chats}`; };
  const UNSAID = routes([['if (keptOut && (said', 'if (false && (said']], 'routes-kept-out-unsaid'), UNNOTED = { engine: M.write(ENGINE, anchored(read(ENGINE), 'if (told.ours) usageAsks.note(ask, told,', 'if (wrote && wrote.ok) usageAsks.note(ask, told,', '① noted where it is written alone'), 'eng-unnoted') };
  const mv = [await moved({}), await moved({}, { known: false }), await moved(UNNOTED, { known: false }), await moved({ ...UNNOTED, ...UNSAID })];
  ok(mv[0] === 'not-recorded panel 1,1,0 5' && mv[1] === 'ok panel 1,1,0 30' && mv[2] === 'not-recorded control 1,1,0 5' && mv[3] === 'store-young panel 1,1,0 5', '① a figure of this very ask that the window guard kept out, printed again by the panel behind the chat: the panel’s own check says of it what it says of any, one ask; RED: noted only where it is written, it is another account’s to that panel, and the figure is lost; the person was told to read it again', mv);
  // …and where the program leaves its store alone, a neighbour's figure 20 s old: the vendor answered that chat all the same, and the panel hands on the neighbour's
  const nv = [await moved({}, { young: 20e3 }), await moved(UNSAID, { young: 20e3 }), await moved({}, { young: 59950 }), await moved(UNSAID, { young: 59950 })];
  ok(nv[0] === 'not-recorded control 1,1,0 5 then paced 1' && nv[1] === 'store-young panel 1,1,0 5 then store-young 2' && /^not-recorded control 1,1,0 5 then \S+ 1$/.test(nv[2]) && /^old-answer panel 1,1,0 5 then \S+ 1$/.test(nv[3]), '① …the panel behind that chat handing on a neighbour’s figure: the row was read, and its figure not kept, with the pause of a minute, also where that figure passes its minute meanwhile; RED: «read it again», and the vendor is asked at every press; or no new figure, though the chat brought one', nv);
  const al = fresh({}); al.chat(null); al.reply = body(...V); al.setStore(store(Date.now() - 20e3, ...V)); const alone = await al.press(HERE);
  const { refreshAnswerWords, broughtNothingNew, REFRESH_ANSWER_CODES, REFRESH_WORD_KEYS } = await import(path.join(REPO, 'src/lib/account-wall-words.js'));
  const said = refreshAnswerWords({ error: 'x', code: 'store-young', retryAt: Date.now() + 40e3 }, { name: 'Work' }), keys = REFRESH_WORD_KEYS.filter((k) => /for a minute Claude Code answers|is not written yet/.test(k));
  ok(/^Work was not read now: .*another account’s — read it again in (39|40) s\.$/.test(said.text) && said.type === null && broughtNothingNew({ code: 'store-young' }) && !broughtNothingNew({ code: 'read-failed' }) && REFRESH_ANSWER_CODES.includes('store-young'), '① the page says it in a sentence of its own, with the seconds, and not as an error', said);
  const lone = refreshAnswerWords({ ...alone, retryAt: Date.now() + 300e3 }, { name: 'Here' });
  ok(alone.code === 'store-young' && alone.sole === true && lone.text === 'Here was not read now: for a minute Claude Code answers with the last figure it read — read it again in 60 s.', '① …where no other account is known here it speaks of none; on a device whose clock is minutes behind it says a minute at most', { alone, said: lone.text });
  ok(keys.length === 3 && ['zh', 'ja'].every((l) => { const d = read(`src/lib/i18n-${l}.js`); return keys.every((k) => d.includes(JSON.stringify(k) + ': ')); }), '① …in Chinese and Japanese too', keys);
}

// ── ② the chat and the panel take turns ─────────────────────────────────────
{
  /** so many presses, 80 s apart → who was asked: chats, panels, the token road */
  const go = async (w, key, n) => { for (let i = 0; i < n; i++) { await w.press(key); skew += 80e3; } return `${w.chats},${w.panels()},${road.sends}`; };
  const STAYS = routes([["!!standing && standing.last !== 'panel' &&", '!!standing &&']], 'routes-panel-stays-first');
  // the vendor refuses for ten minutes: a new program asks at each start, the chat keeps that wait and asks nobody
  const waits = async (o) => { const w = fresh(o); w.chat(null); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(...V, { list: false }); return go(w, HERE, 6); };
  // the hub does not see the store this machine's program prints from: of its panel's figure nobody can say when it was read
  const unseen = async (o) => { const w = fresh(o); w.chat(null); w.noStore(); w.reply = body(36, 42, { own: true }); return go(w, HERE, 4); };
  const t = [await waits({}), await unseen({}), await waits(STAYS), await unseen(STAYS)];
  ok(t[0] === '3,3,0' && t[1] === '2,2,0' && t[2] === '1,5,0' && t[3] === '1,3,0', '② the machine’s own sign-in, while the vendor refuses, and where the program’s store is not seen: the chat and the panel take turns; RED: a new program at every press, and the chat never', t);
  // a panel that finds no sign-in asked nobody: that very press asks the chat, which knows the vendor's wait; a sign-in that could be lent is not sent into it
  const noSignIn = async (o, named = true) => { const w = fresh(o), id = named ? w.named('Ended') : HERE; w.chat(named ? id : null); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(36, 42, { own: true }); w.panelNoLogin(); return go(w, id, 3); };
  const LENT = routes([['if (notAsked && panelFirst) {', 'if (notAsked && (noTurn || !refusedByName)) {']], 'routes-lent'), n = [await noSignIn({}), await noSignIn({}, false), await noSignIn(LENT), await noSignIn(LENT, false)];
  ok(n[0] === '3,2,0' && n[1] === '3,2,0' && n[2] === '1,2,2' && n[3] === '1,2,2', '② …a panel that finds the sign-in ended, a row’s or the machine’s own: the chat is asked in the same press; RED: the token road sends a sign-in straight into the vendor’s wait', n);
  const ended = async (o) => { const w = fresh(o), id = w.named('Ended'); w.chat(id); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(36, 42, { own: true }); w.panelNoLogin(); await go(w, id, 1); const j = await w.press(id); return `${j.code} ${j.rung} ${(j.skipped || []).some((x) => /^no login in the folder/.test(x.why))}`; };
  const en = await ended({}), enr = await ended(routes([["    skipped.push({ sessionId: null, why: pv.why || pv.code });", '    ']], 'routes-unnamed'));
  ok(en === 'old-answer control true' && enr === 'old-answer control false', '② …and that answer says beside it that the panel found no sign-in; RED: said by nobody', { product: en, red: enr });
  // …and one whose figure the row's file did not take has not: the vendor answered it
  const unkept = async (o) => { const w = fresh(o), id = w.named('Unkept'); w.chat(id); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(36, 42, { own: true }); fs.mkdirSync(path.join(w.cacheDir, id + '.json')); return go(w, id, 3); };
  const u = await unkept({}), ur = await unkept(routes([["|| v.code === 'identity')) panelHadTurn(key);", "|| v.code === 'write' || v.code === 'identity')) panelHadTurn(key);"]], 'routes-unkept'));
  ok(u === '1,2,0' && ur === '2,1,0', '② …one whose figure could not be written stays the first; RED: taken for one that brought none', { product: u, red: ur });
  // the hub's own read counts as well: a panel of its that stated none, and the press behind it asks the chat
  const own = async (o) => { const w = fresh(o), id = w.named('Read'); w.chat(id); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(36, 42, { own: true }); await go(w, id, 1); w.panelSilent(); await w.usage.refreshViaCliPanel(id); return go(w, id, 1); };
  const h = await own({}), hr = await own(routes([['if (v && (NO_FIGURE.includes(v.code) ||', 'if (v && false && (NO_FIGURE.includes(v.code) ||']], 'routes-deaf'));
  ok(h === '2,1,0' && hr === '1,2,0', '② …and so does the hub’s own read; RED: a second program right behind the first, into the same wait', { product: h, red: hr });
}

/** the vendor's body by the token road · what a press asked, and its answer, in words */
const BODY = { five_hour: { utilization: 33, resets_at: iso(R5) }, seven_day: { utilization: 41, resets_at: iso(R7) } };
const did = async (w, id) => { const c = w.chats, p = w.panels(id), s = road.sends, j = await w.press(id); skew += 80e3; return [[w.chats > c && 'chat', w.panels(id) > p && 'panel', road.sends > s && 'token'].filter(Boolean).join('+') || 'nobody', j.success ? 'ok' : j.code].join(' '); };
{
  // for want of a turn the row's own panel is taken at every press (r18256 (1)), whatever it brought before
  const beside = async (o) => { const w = fresh(o), id = w.named('Beside'), out = []; w.chat(id); w.reply = body(...V); w.panelSilent(); for (let i = 0; i < 3; i++) { w.setStore(store(Date.now() + 200e3, ...V)); w.lostAsk(); if (i === 2) w.panel(...V); out.push(await did(w, id)); } return `${out.join(', ')}: ${five(w, id)}`; };
  const b = await beside({}), br = await beside(routes([["!behind && key !== '__global__' && await ownPanel() });", "!behind && key !== '__global__' && !(standing && standing.last === 'panel') && await ownPanel() });"]], 'routes-chat-for-want'));
  ok(b === 'panel old-answer, panel old-answer, panel ok: 30' && br === 'panel old-answer, chat old-answer, panel ok: 30', '② beside a chat that hangs for good a row’s own panel is asked at each press, and its figure is filed as soon as it has one; RED: the chat in between, whose true answer nobody can place', { product: b, red: br });
}

{
  // the row's folder is signed in as somebody else: its panel's week is not the row's own
  const foreign = async (o) => { const w = fresh({ ...o, deps: { apiDerivedWindow: () => ({ sevenDay: sec(R7B), fiveHour: null, scoped: {} }) } }), id = w.named('Foreign'), out = []; w.chat(id); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(36, 42, { own: true }); for (let i = 0; i < 3; i++) out.push(await did(w, id)); return `${out.join(', ')}: ${five(w, id)}`; };
  const f = await foreign({}), fr = await foreign(routes([[" || v.code === 'identity')) panelHadTurn(key);", ')) panelHadTurn(key);']], 'routes-foreign'));
  ok(f === 'chat old-answer, panel not-recorded, chat old-answer: null' && fr === 'chat old-answer, panel not-recorded, panel not-recorded: null', '② a panel that read another account’s week has had its turn: the next press asks the chat; RED: refused at every press, and the chat never asked', { product: f, red: fr });
}

// ── ③ where a press ends ────────────────────────────────────────────────────
{
  /** a chat's old answer, a panel that brings none, then the chat is closed: there is nobody of its turn. → what the next press did, and the figure */
  const closed = async (o) => { const w = fresh(o), id = w.named('Closed'), out = []; w.chat(id); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(36, 42, { own: true }); w.panelSilent(); out.push(await did(w, id), await did(w, id)); w.sessions.delete('chat-1'); road.answer = BODY; out.push(await did(w, id)); return `${out.join(', ')}: ${five(w, id)}`; };
  const c = await closed({}), cr = await closed(routes([['(youngAt && none)', '((standing || youngAt) && none)']], 'routes-ends-for-good'));
  ok(c === 'chat old-answer, panel old-answer, panel+token ok: 33' && cr === 'chat old-answer, panel old-answer, panel old-answer: null', '③ a panel that stated no quota, and no chat any more: the token road behind it, as in a press without an old answer; RED: ended at the panel for as long as the old answer stands, the row gets no figure', { product: c, red: cr });
  // a chat that hands on a neighbour's figure, unasked, and then a panel without a figure: that was the one ask
  const handed = async (o, prep = (w) => w.panelSilent()) => { const w = fresh(o), first = w.named('First'), id = w.named('Second'); w.chat(first); w.chat(id, { id: 'chat-2' }); w.reply = body(...V); w.onAsk = (x) => { if (x === 'chat-1') w.setStore(store(Date.now(), ...V)); }; w.setStore(store(T - 10 * MIN, 11, 12)); await w.press(first); skew += 20e3; prep(w); const j = await w.press(id); return `${j.code} ${w.chats},${w.panels(id)},${road.sends}`; };
  const h = await handed({}), hx = await handed({}, (w) => w.panelFails()), hr = await handed(routes([['(youngAt && none)', '(false && none)']], 'routes-handed-on'));
  ok(h === 'old-answer 2,1,0' && hx === h && hr === 'read-failed 2,1,1', '③ one ask too behind a chat that handed on its neighbour’s figure, where the panel states none or fails; RED: the token road asks the vendor a second time', { product: h, fails: hx, red: hr });
}

// ── ④ nobody was asked, a door that closed, a figure not written ────────────
{
  const gone = async (o) => { const w = fresh(o), id = w.named('Replaced'); w.chat(id); w.week(id); w.reply = body(...V); w.setStore(store(Date.now() + 200e3, ...V)); w.panelGone(); w.lostAsk(); const j = await w.press(id); return `${j.code || j.success} ${j.rung} ${w.chats} ${road.sends} ${five(w, id)}`; };
  const g = await gone({}), gr = await gone(routes([["unstarted = /^spawn/.test(String(err.syscall || ''));", ""]], 'routes-unstarted'));
  const later = async (o) => { const w = fresh(o), id = w.named('Replaced'); w.chat(id); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(36, 42, { own: true }); await w.press(id); skew = 80e3; w.panelGone(); const j = await w.press(id); w.panel(...V); skew = 160e3; const k = await w.press(id); return `${j.code} ${j.rung} ${w.chats} ${road.sends} then ${k.success === true} ${k.rung}`; };
  const lt = await later({}), lr = await later(routes([['if (notAsked && panelFirst) {', 'if (notAsked && noTurn) {']], 'routes-into-the-token-road'));
  ok(lt === 'old-answer control 2 0 then true panel' && /^read-failed \S+ 1 1 /.test(lr), '④ …and behind an old answer: the chat, which knows the vendor’s wait, and the panel again once the program is there; RED: the token road asks straight into that wait', { product: lt, red: lr });
  /** an old answer stands, the program is not there, and a healthy neighbour's chat is answering: whose figures are filed */
  const healthy = async (o) => { const w = fresh(o), id = w.named('Replaced'), nb = w.named('Neighbour'); w.chat(id); w.chat(nb, { id: 'chat-2' }); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(36, 42, { own: true }); await w.press(id); skew = 80e3; w.panelGone();
    const law = w.app.locals.usageAsks, turn = law.turn, soon = () => setTimeout(w.release, 20);   // the neighbour is answered once this row waits for its turn, or has asked without it
    law.turn = (k) => (k !== id ? turn(k) : (async () => { soon(); let had = false; for (let i = 0; i < 20 && !had; i++) had = (await turn(k)) !== false; return had; })());   // …which it waits for as long as this machine takes
    w.reply = body(...V); w.onAsk = (x) => { w.setStore(store(Date.now(), ...V)); if (x === 'chat-1') soon(); }; w.hold = true; const js = await w.all([nb, id]); return js.map((j) => j.code || j.rung).join(); };
  const lost = async (o) => { const w = fresh(o), id = w.named('Replaced'); w.chat(id); w.week(id); w.setStore(store(T - 10 * MIN, 11, 12)); w.reply = body(36, 42, { own: true }); await did(w, id); w.panelGone(); w.reply = body(...V); w.setStore(store(Date.now() + 200e3, ...V)); w.lostAsk(); return did(w, id); };
  const lo = await lost({}), lor = await lost(routes([['!behind && key !==', 'key !==']], 'routes-late-turned-away'));
  ok(lo === 'chat ok' && lor === 'token read-failed', '④ …beside an ask that is lost the chat is asked all the same: nothing else can be; RED: turned away again, the token road', { product: lo, red: lor });
  const hl = await healthy({}), hlr = await healthy(routes([['waited: behind && noTurn,', 'waited: behind,']], 'routes-out-of-turn'));
  ok(hl === 'control,control' && hlr === 'old-answer,old-answer', '④ …beside a healthy neighbour that chat waits for its turn, and both rows get their figure; RED: out of turn, neither does', { product: hl, red: hlr });
  ok(g === 'true control 1 0 30' && gr === 'old-answer panel 0 0 null', '④ a program that is not there (it is being replaced) asked nobody: beside a silent neighbour the chat is asked after all; RED: taken for a panel that failed, the press ends', { product: g, red: gr });
  const uw = require(path.join(REPO, 'src/usage-cache-write.js')), write0 = uw.writeCacheObject;
  /** the row's file does not take the figure: it cannot be read (the writer keeps the figure and files it later), or the write itself fails */
  const kept = async (o, { chat = true, fails = false } = {}) => { const w = fresh(o), id = w.named('Kept'); if (chat) w.chat(id); w.reply = body(...V); w.setStore(store(Date.now() + 30e3, ...V)); if (fails) uw.writeCacheObject = () => ({ ok: false, why: 'made', writeFailed: true, code: 'EMADE' }); else fs.mkdirSync(path.join(w.cacheDir, id + '.json'));
    try { const j = await w.press(id); return `${j.code || j.success}${j.owed ? ' yet' : ''} ${j.rung} ${w.chats},${w.panels(id)},${road.sends}`; } finally { uw.writeCacheObject = write0; } };
  const k = [await kept({}), await kept({}, { chat: false }), await kept({}, { fails: true }), await kept(routes([['if (viaSession.wrote && !viaSession.wrote.ok) {', 'if (false) {']], 'routes-unwritten'))];
  ok(k[0] === 'not-recorded yet control 1,0,0' && k[1] === 'not-recorded yet panel 0,1,0' && k[2] === 'not-recorded control 1,0,0' && k[3] === 'true control 1,0,0', '④ a true figure that the row’s file did not take, a chat’s or a panel’s: «not written yet» while the writer keeps it, «not kept» where the write failed, and the vendor is not asked again; RED: told as a success', k);
  const { refreshAnswerWords } = await import(path.join(REPO, 'src/lib/account-wall-words.js')), says = (owed) => refreshAnswerWords({ error: 'x', code: 'not-recorded', owed }, { name: 'Work' }).text;
  ok(says(true) === 'Work answered, but its reading is not written yet — VibeSpace files it as soon as it can.' && says(false) === 'Work answered, but its reading was not kept.', '④ …each by a sentence of its own', [says(true), says(false)]);
}

https.request = request0; Date.now = realNow;
console.log(`\n${fail === 0 ? 'ALL PASS' : 'FAILED'} — ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
