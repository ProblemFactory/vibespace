#!/usr/bin/env node
// WHERE A PRESS OF ⟳ BEGINS, AND WHEN NOBODY WAS ASKED (lane bl-accounts, 主开发 r18256, round 873), through the real refresh route, the real
// engine and the real panel road (scripts/usage-answer-world.mjs):
//   ① within a minute of another row's read the program hands on that row's figure, unasked: the machine's own sign-in, and a row its panel
//     cannot read, are told when to press again, and no mark of an old answer is left
//   ② a panel that brought nothing is not put first again: where its store is not seen here, where its figure was refused, and after an hour it is
//   ③ one ask a press while an old answer stands, also at a panel that was not first; and never longer than an hour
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
  ok(m.first && m.code === 'store-young' && m.rung === 'control' && m.left > 30 && m.left <= 41 && m.panels === 0 && m.none && m.sends === 0, '① the machine’s own sign-in, 20 s after a named row: its chat hands on that row’s figure, nothing is written, no second program is started, and the answer says when to press again', m);
  ok(m.own === 'control' && m.five === 30, '① …that is no old answer: when the minute is over the page may ask by itself, and the chat is asked first', m);
  ok(p.code === 'store-young' && p.rung === 'panel' && p.panels === 1 && p.none && p.own === 'panel' && p.five === 30, '① …with no chat on it, its panel hands on the same figure: the same answer, and no pause of a minute from there', p);
  ok(m.bare === 'store-young', '① …and a row its panel cannot read, whose chat handed that figure on: told the same, never that it has no sign-in', m.bare);
  const r = await minute(routes([["if (parsedVia && viaSession.unplaced) {", "if (false) {"], ["  if (told.kind === 'vendor' && told.at && !told.ours) {", "  if (false) {"], ["  if (!token && youngAt) return storeYoung(youngAt, 'control');\n", ""]], 'routes-young'));
  ok(r.code === 'old-answer' && r.panels === 1 && r.own === 'old-answer' && r.five === null && r.bare !== 'store-young', '① RED: taken for an old answer, the page’s own ask is held for half an hour, though nobody was asked', r);
  const { refreshAnswerWords, broughtNothingNew, REFRESH_ANSWER_CODES, REFRESH_WORD_KEYS } = await import(path.join(REPO, 'src/lib/account-wall-words.js'));
  const said = refreshAnswerWords({ error: 'x', code: 'store-young', retryAt: Date.now() + 40e3 }, { name: 'Work' }), key = REFRESH_WORD_KEYS.find((k) => /for a minute Claude Code answers/.test(k)) || '';
  ok(/^Work was not read now: .*another account’s — read it again in (39|40) s\.$/.test(said.text) && said.type === null && broughtNothingNew({ code: 'store-young' }) && !broughtNothingNew({ code: 'read-failed' }) && REFRESH_ANSWER_CODES.includes('store-young'), '① the page says it in a sentence of its own, with the seconds, and not as an error', said);
  ok(!!key && ['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).includes(JSON.stringify(key) + ': ')), '① …in Chinese and Japanese too', key);
}

// ── ② a panel that brought nothing ──────────────────────────────────────────
{
  // the hub does not see the store this machine's program prints from: of its panel's figure nobody can say when it was read
  const unseen = async (o, on = false) => { const w = fresh(o); w.chat(null); w.noStore(); w.reply = body(36, 42, { own: true }); for (let i = 0; i < 4; i++) { await w.press(HERE); skew += 80e3; } const four = `${w.chats},${w.panels()}`; if (!on) return four;
    skew = 62 * MIN; await w.press(HERE); skew += 80e3; await w.press(HERE); return `${four} then ${w.chats},${w.panels()}`; };
  const u = await unseen({}, true), ur = await unseen(routes([["    if (told.kind === 'unknown') _panelOut.set(key, { at: Date.now() });", "    "]], 'routes-unseen'));
  ok(u === '3,1 then 4,2' && ur === '1,3', '② the machine’s own sign-in where the hub does not see the program’s store: its panel is tried once, then the chat is asked at each press, and after an hour the panel again; RED: the chat never', { product: u, red: ur });
  // no old answer stands, a neighbour is silent, and the panel's figure is refused: remembered all the same
  const refused = async (o) => { const w = fresh(o), id = w.named('Refused'), f = path.join(w.cacheDir, id + '.json'); w.chat(id); w.reply = body(...V); w.setStore(store(Date.now() + 200e3, ...V)); fs.mkdirSync(f); w.lostAsk(); const j = await w.press(id); fs.rmdirSync(f); skew = 80e3; w.lostAsk(); await w.press(id); return `${j.code} ${j.rung} ${w.chats},${w.panels(id)}`; };
  const f = await refused({}), fr = await refused(routes([['  if (panelFirst && !cliOk) _panelOut.set(', '  if (panelFirst && !cliOk && standing) _panelOut.set(']], 'routes-forgets'));
  ok(f === 'not-recorded panel 1,1' && fr === 'not-recorded panel 0,2', '② beside a silent neighbour, a panel whose figure was refused: the next press asks the chat; RED: remembered only with an old answer, the panel is run at every press', { product: f, red: fr });
}

// ── ③ one ask a press ───────────────────────────────────────────────────────
{
  /** a chat's old answer, two panels without a figure, then the chat is closed: the press begins at the chat's rung, finds none, and the panel comes second */
  const closed = async (o, on = false) => { const w = fresh(o), id = w.named('Closed'); w.chat(id); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(36, 42, { own: true }); w.panelSilent(); for (let i = 0; i < 3; i++) { await w.press(id); skew += 80e3; }
    w.sessions.delete('chat-1'); const j = await w.press(id), four = `${j.code} ${w.chats},${w.panels(id)},${road.sends}`; if (!on) return four;
    skew = 62 * MIN; road.answer = { five_hour: { utilization: 33, resets_at: iso(R5) }, seven_day: { utilization: 41, resets_at: iso(R7) } }; const late = await w.press(id); return `${four} then ${late.success === true} ${road.sends} ${five(w, id)}`; };
  const c = await closed({}, true), cr = await closed(routes([['  if ((panelFirst && !notAsked) || (standing && blank)) return', '  if (panelFirst && !notAsked) return']], 'routes-second-ask'));
  ok(c === 'old-answer 1,3,0 then true 1 33', '③ while an old answer stands, a panel that prints no figure ends the press also where it was not first: one ask; an hour after the first old answer the token road is open again', c);
  ok(cr === 'read-failed 1,3,1', '③ RED: without that the token road asks the vendor a second time, into the same wait', cr);
}

// ── ④ nobody was asked, a door that closed, a figure not written ────────────
{
  const gone = async (o) => { const w = fresh(o), id = w.named('Replaced'); w.chat(id); w.week(id); w.reply = body(...V); w.setStore(store(Date.now() + 200e3, ...V)); w.panelGone(); w.lostAsk(); const j = await w.press(id); return `${j.code || j.success} ${j.rung} ${w.chats} ${road.sends} ${five(w, id)}`; };
  const g = await gone({}), gr = await gone(routes([["unstarted = /^spawn/.test(String(err.syscall || ''));", ""]], 'routes-unstarted'));
  ok(g === 'true control 1 0 30' && gr === 'old-answer panel 0 0 null', '④ a program that is not there (it is being replaced) asked nobody: beside a silent neighbour the chat is asked after all; RED: taken for a panel that failed, the press ends', { product: g, red: gr });
  const shut = async (o) => { const w = fresh(o), id = w.named('Shut'); w.chat(id); w.reply = null; let off = false; w.setting = (k) => (off && k === 'accounts.onDemandQuotaRefresh' ? 'off' : undefined); w.onAsk = () => { off = true; }; const j = await w.press(id); return `${j.code} ${w.panels()} ${road.sends}`; };
  const s = await shut({}), sr = await shut(routes([['  if (!cliOk && pv && pv.at >= t0 && DOOR_CODES.includes(pv.code)) return', '  if (false) return']], 'routes-door'));
  ok(s === 'refresh-off 0 0' && sr === 'read-failed 0 1', '④ the reading of usage turned off while a press waits for its chat: the press ends with that word; RED: the token road asks the vendor all the same', { product: s, red: sr });
  const kept = async (o) => { const w = fresh(o), id = w.named('Kept'); w.chat(id); w.reply = body(...V); w.setStore(store(Date.now() + 30e3, ...V)); fs.mkdirSync(path.join(w.cacheDir, id + '.json')); const j = await w.press(id); return `${j.code || j.success} ${j.rung} ${w.chats},${w.panels(id)},${road.sends}`; };
  const k = await kept({}), kr = await kept(routes([['if (viaSession.wrote === false && viaSession.target === key) {', 'if (false) {']], 'routes-unwritten'));
  ok(k === 'not-recorded control 1,0,0' && kr === 'true control 1,0,0', '④ a chat’s figure that the row’s file did not take is «not kept», and the vendor is not asked again; RED: told as a success', { product: k, red: kr });
}

https.request = request0; Date.now = realNow;
console.log(`\n${fail === 0 ? 'ALL PASS' : 'FAILED'} — ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
