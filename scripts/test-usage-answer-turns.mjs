#!/usr/bin/env node
// A PRESS OF ⟳ IS ONE ASK OF THE VENDOR, ALSO BESIDE A SILENT NEIGHBOUR (lane bl-accounts, 主开发 r18256, round 873), through the real refresh
// route, the real engine and the real panel road (scripts/usage-answer-world.mjs):
//   ① «refresh all» over three rows whose first chat never answers: the turn over the program's one store cannot be had, so the other two are
//     read by their own panels, one ask each, and nobody is told «not certain» for a neighbour's silence; a row whose panel cannot be asked, or
//     has failed, has its chat asked all the same. Where every chat answers, a chat that hands on its neighbour's figure costs no second ask
//   ② where there is no road of the row's own (the machine's sign-in), a figure nobody can place ends the press: nothing written, no second
//     ask, and never «not recorded»; a row without a week of its own is not refused for another row's
//   ③ what reaches the file: the store's own time on both roads, what the chat last heard, a row of another program left out
//   ④ whoever asked, the hub too, leaves the marks of an old answer; a figure by the token road ends the row's old sentence; the hub's own read
//     within a neighbour's minute asks once more when that is over
//   ⑤ a limit banner over one login in two rows dates its own window alone; a refusal is written and remembered at one instant
// Red controls: copies of the product files with anchored edits (scripts/mutant-copy.mjs).
// Run: node scripts/test-usage-answer-turns.mjs
import './scratch.mjs';   // FIRST (§113)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { worldsOf, MIN, H, T, sec, iso, R5, R7, R7B, body, store } from './usage-answer-world.mjs';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, msg, detail) => {
  if (typeof msg !== 'string' || msg.length === 0) throw new TypeError(`ok(cond, name): the name is a ${typeof msg} — the arguments are swapped`);
  if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean (${msg})`);
  if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (detail === undefined ? '' : ` — ${String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 700)}`)); }
};
const M = mutantCopies('usage-answer-turns', REPO);
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const quotaModel = require(path.join(REPO, 'src/quota-model.js')), turnState = require(path.join(REPO, 'src/turn-state.js'));
const ENGINE = 'src/server/usage-pool-engine.js', ROUTES = 'src/usage-routes.js';
/** a copy of a product file with these edits, each anchored: [[from, to], …] */
const copyOf = (file, edits, tag) => M.write(file, edits.reduce((s, [from, to], i) => anchored(s, from, to, `${tag} ${i + 1}`), read(file)), tag);

// the clock: `skew` ahead, and on by every wait of the product's that the world makes shorter
const realNow = Date.now; let skew = 0;
Date.now = () => realNow() + skew;
const world = worldsOf({ name: 'usage-answer-turns', ahead: (ms) => { skew += ms; }, stamp: require(path.join(REPO, 'src/window-stamp.js')).writeWindowStamp });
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

// ── ① «refresh all», the first row's chat silent ────────────────────────────
{
  const NOT_ASKED = ["      if (had || !(opts && opts.ownRoad", "      if (true || !(opts && opts.ownRoad"];
  const PLACED = ["      if (told.kind !== 'vendor' || (!told.ours && !told.at)) {", "      if (told.kind !== 'vendor') {"];
  /** three named rows, a running chat on each, the first one silent; each chat's true reply leaves the store as this very ask's */
  const all = async (o, prep = null) => {
    const w = fresh(o), ids = ['One', 'Two', 'Three'].map((n) => w.named(n)); w.later = w.named('Four'); ids.forEach((id, i) => w.chat(id, { id: 'chat-' + (i + 1), silent: i === 0 }));
    w.reply = body(...V); w.setStore(store(Date.now() + 30e3, ...V)); if (prep) prep(w);
    const js = await w.all(ids); return { w, ids, rows: ids.map((id, i) => ({ code: js[i].code || null, rung: js[i].rung || null, ok: js[i].success === true, chats: w.asked.filter((x) => x === 'chat-' + (i + 1)).length, panels: w.panels(id), five: five(w, id) })), sends: road.sends, skipped: js.map((j) => (j.skipped || []).map((x) => x.why).join(' · ')) };
  };
  const asks = (r) => r.rows.slice(1).map((x) => x.chats + x.panels).join();
  const a = await all({});
  ok(a.rows.slice(1).every((x) => x.ok && x.rung === 'panel' && x.chats === 0 && x.panels === 1 && x.five === 30) && a.sends === 0, '① the two rows behind a silent one: their chats are not asked, their own panels are, one ask each, and the figures are written', a.rows);
  ok(a.rows[0].ok && a.rows[0].chats === 1 && a.rows[0].panels === 1, '① …the silent row itself: its panel after its chat, as before', a.rows[0]);
  ok(a.skipped.slice(1).every((x) => /another account's check is still open/.test(x)), '① …and the answer says why no chat was asked', a.skipped);
  const late = a.w.later; a.w.chat(late, { id: 'chat-4' }); const l = await a.w.press(late);
  ok(l.success === true && l.rung === 'panel' && !a.w.asked.includes('chat-4') && a.w.panels(late) === 1, '① a row pressed after the silent ask was given up, while the program may still write the store: its panel too, at once', l);
  const ended = async (o) => { const w = fresh(o), a1 = w.named('Silent'), b1 = w.named('Behind'); w.chat(a1, { id: 'chat-1', silent: 400 }); w.chat(b1, { id: 'chat-2' }); w.reply = body(...V); w.setStore(store(Date.now() + 200e3, ...V)); await w.press(a1); await w.press(b1); return w.asked.join(); };
  ok(await ended({ engine: copyOf(ENGINE, [['if (silent) usageAsks.lost(ask); else usageAsks.ended(ask);', 'usageAsks.ended(ask);']], 'eng-silent-ended') }) === 'chat-1,chat-2' && await ended({}) === 'chat-1', '① RED: a chat that ran out of time taken for one that is over, the next row’s chat is asked beside a program that may still write the store');
  // one row beside such an ask: what its panel does, and what the next press begins at
  const beside = async (o, prep) => { const w = fresh(o), id = w.named('Beside'); w.chat(id); w.week(id); w.reply = body(...V); w.setStore(store(Date.now() + 200e3, ...V)); if (prep) await prep(w, id); w.lostAsk();
    const j = await w.press(id); return { w, id, j, code: j.code || null, rung: j.rung || null, ok: j.success === true, chats: w.chats, panels: w.panels(id), sends: road.sends, five: five(w, id), why: (j.skipped || []).map((x) => x.why).join(' · ') }; };
  const brief = ({ w, id, j, ...r }) => r;
  const s = await beside({}, (w) => w.panelSilent());
  ok(s.code === 'old-answer' && s.chats === 0 && s.panels === 1 && s.sends === 0, '① …a panel that brings no figure ends such a press: the vendor is not asked by the token road behind it', brief(s));
  const free = async (r) => { skew += 80e3; r.w.freed(); const j = await r.w.press(r.id); return `${j.success === true} ${r.w.chats},${r.w.panels(r.id)}`; };
  const sNext = await free(s);
  ok(sNext === 'true 1,1', '① …and the press after it, the neighbour’s minute over, asks the chat: that silence costs a row whose panel prints no figure one press, not two (its red: test-usage-answer-roads ②)', sNext);
  const bare = async () => { const w = fresh({}), id = w.am.createSubscription({ name: 'No sign-in' }).id; w.reply = body(...V); w.setStore(store(Date.now() + 30e3, ...V)); w.chat(id, { id: 'chat-9' }); w.week(id); w.lostAsk(); const j = await w.press(id); return { ok: j.success === true, rung: j.rung, five: five(w, id), panels: w.panels(id), why: (j.skipped || []).length }; };
  const un = await bare();
  ok(un.ok && un.rung === 'control' && un.five === 30 && un.panels === 0 && un.why === 0, '① a row its panel cannot read has no road of its own: its chat is asked beside the open ask, and its week places the answer', un);
  const ends = await beside({}, (w) => w.panelNoLogin()), LATE = '    if (await askChat(true)) return;\n', endsRed = await beside({ routes: copyOf(ROUTES, [[LATE, '']], 'routes-no-late-chat') }, (w) => w.panelNoLogin());
  ok(ends.ok && ends.rung === 'control' && ends.chats === 1 && ends.panels === 1 && ends.sends === 0 && ends.five === 30, '① a panel that finds the sign-in ended has asked nobody: the chat is asked after all, one ask', brief(ends));
  ok(!endsRed.ok && endsRed.chats === 0 && endsRed.five === null, '① RED: without that the row gets no figure, beside a chat that has it', brief(endsRed));
  const broke = await beside({}, (w) => w.panelFails()), brokeNext = await free(broke);
  ok(broke.code === 'old-answer' && /broken/.test(broke.j.why) && broke.chats === 0 && broke.panels === 1 && brokeNext === 'true 1,1', '① a panel that failed ends that press with its own reason, and the next one, the neighbour’s minute over, asks the chat', { first: brief(broke), next: brokeNext });
  // every chat answers: the first one asks the vendor, the others hand on what it left in the program's one store
  const plain = async (o) => { const w = fresh(o), ids = ['One', 'Two', 'Three'].map((n) => w.named(n)); ids.forEach((id, i) => w.chat(id, { id: 'chat-' + (i + 1) })); w.setStore(store(T - 10 * MIN, 11, 12)); w.reply = body(...V); w.onAsk = (c) => { if (c === 'chat-1') w.setStore(store(Date.now(), ...V)); };
    const js = await w.all(ids); return { rows: ids.map((id, i) => ({ code: js[i].code || null, rung: js[i].rung || null, ok: js[i].success === true, panels: w.panels(id), five: five(w, id), why: (js[i].skipped || []).map((x) => x.why).join(' · ') })), chats: w.chats, sends: road.sends }; };
  const pl = await plain({}), plr = await plain({ engine: copyOf(ENGINE, [["(!told.ours && !told.at)) {", "!told.ours) {"]], 'eng-handed-on') });
  ok(pl.rows[0].ok && pl.rows[0].rung === 'control' && pl.rows[0].panels === 0 && pl.rows.slice(1).every((x) => x.ok && x.rung === 'panel' && x.panels === 1 && x.five === 30 && /not read for this account/.test(x.why)) && pl.chats === 3 && pl.sends === 0, '① «refresh all» where every chat answers: the first one’s figure, handed on by the next row’s chat out of the program’s store, is not filed there; that press goes on to the row’s own panel, the one ask of it', pl);
  ok(plr.rows.slice(1).every((x) => x.code === 'old-answer' && x.five === null), '① RED: ended there, every row behind the first one gets no figure', plr.rows);
  // reds: the chats asked out of turn; and with the end of the press gone too, what stood before this cure
  const out = await all({ engine: copyOf(ENGINE, [NOT_ASKED], 'eng-asked-out-of-turn') });
  ok(out.rows.slice(1).every((x) => x.code === 'old-answer' && x.chats === 1 && x.five === null), '① RED: asked out of turn, both are told «not certain» for their neighbour’s silence', out.rows);
  const before = await all({ engine: copyOf(ENGINE, [NOT_ASKED, PLACED], 'eng-thrown-away') }, (w) => w.panelSilent());
  ok(asks(before) === '2,2' && before.sends === 3, '① RED: with the true reply thrown away and the press going on, three asks for each of them', { rows: before.rows, sends: before.sends });
}

// ── ② a figure nobody can place ─────────────────────────────────────────────
{
  const both = async (o) => { const w = fresh(o); w.reply = body(...V); w.setStore(store(Date.now() + 30e3, ...V)); w.lostAsk(); return w; };
  const w = await both({}); w.chat(null, { id: 'chat-2' }); const p0 = w.panels();
  const g1 = await w.press('__global__');
  ok(g1.code === 'old-answer' && g1.old.kind === 'unsure' && g1.rung === 'control' && w.asked.filter((x) => x === 'chat-2').length === 1 && w.panels() === p0 && road.sends === 0 && w.file('__global__') === null, '② the machine’s own sign-in beside a silent ask: its chat is asked, the answer cannot be placed, and the press ends there, nothing written', { g1, chats: w.asked, panels: w.panels() - p0, sends: road.sends });
  skew = 80e3; w.lostAsk(); w.setStore(store(Date.now() + 30e3, ...V)); const g2 = await w.press('__global__');
  ok(g2.code === 'old-answer' && g2.rung === 'panel' && w.panels() === p0 + 1 && road.sends === 0 && w.file('__global__') === null, '② …its next press, at the panel, beside another silent ask: still not to be placed, and never «not recorded»', { g2, panels: w.panels() - p0 });
  const r = await both({ routes: copyOf(ROUTES, [["  if (told.kind !== 'vendor' || !told.ours) {\n", "  if (told.kind !== 'vendor') {\n"]], 'routes-placed-anyway') }), rg = await r.press('__global__');
  ok(rg.success === true && five(r, '__global__') === 30, '② RED: a panel road that does not ask whose it is files it here', rg);
  // an ask that is over: a program that has ended, a reply that states no figure. Nothing will be written for it, and the next row's turn is had
  const after = async (o, first) => { const w = fresh(o), id = w.named('Next'); w.chat(id, { id: 'chat-2' }); await first(w); w.reply = body(...V); w.panel(30, 40); w.setStore(store(Date.now() + 200e3, ...V)); const j = await w.press(id); return `${j.rung} ${j.success === true} ${w.asked.filter((x) => x === 'chat-2').length},${w.panels(id)}`; };
  const noLogin = async (w) => { w.panelNoLogin(); await w.press('__global__'); }, noFigure = async (w) => { w.chat(null); w.reply = null; await w.press('__global__'); };
  const e1 = await after({}, noLogin), e2 = await after({}, noFigure);
  ok(e1 === 'control true 1,0' && e2 === 'control true 1,0', '② a panel that has ended without a figure, and a chat that answered without one, hold up nobody: the next row’s chat is asked, and its answer is its own', { panel: e1, chat: e2 });
  const e1r = await after({ routes: copyOf(ROUTES, [['usageAsks().ended(ask);', 'usageAsks().lost(ask);']], 'routes-ended-lost') }, noLogin), e2r = await after({ engine: copyOf(ENGINE, [['if (silent) usageAsks.lost(ask); else usageAsks.ended(ask);', 'usageAsks.lost(ask);']], 'eng-ended-lost') }, noFigure);
  ok(e1r === 'panel true 0,1' && e2r === 'panel true 0,1', '② RED: taken for silent ones, they keep the next row from its chat for a minute', { panel: e1r, chat: e2r });
  // a row without a week of its own, another row on the week of the answer
  const n = fresh({ before: (x) => { x.other = x.named('Other'); x.week(x.other); } }), nid = n.named('New'); n.chat(nid); n.reply = body(...V); n.setStore(store(Date.now() + 30e3, ...V)); const nj = await n.press(nid);
  ok(nj.success === true && nj.rung === 'control' && n.chats === 1 && n.panels() === 0 && five(n, nid) === 30, '② a row without a week of its own keeps the true answer to its own ask, whoever else stands on that week', nj);
}

// ── ③ what reaches the file ─────────────────────────────────────────────────
{
  // the program answers out of a store half a minute old, unasked: true to the minute, and dated as stored, on either road
  const half = async (o, chat) => { const w = fresh(o), at = realNow() - 30e3; w.week('__global__'); w.passive('__global__', T - 40 * MIN, 20, 38); if (chat) w.chat(null); w.reply = { ...body(...V), model_scoped: [{ display_name: 'Fable', utilization: 60, resets_at: iso(R7) }] }; w.setStore({ at, utilization: w.reply }); const j = await w.press('__global__'), f = w.file('__global__'); return { ok: j.success === true, rung: j.rung, late: f ? f.fetchedAt - at : null, caps: f ? f.scopedFetchedAt - at : null }; };
  const c = await half({}, true), p = await half({}, false);
  ok(c.ok && c.rung === 'control' && c.late === 0 && c.caps === 0 && p.ok && p.rung === 'panel' && p.late === 0 && p.caps === 0, '③ a figure out of a store half a minute old is filed with the store’s time, the models’ limits too, from the chat and from the panel', { chat: c, panel: p });
  const cr = await half({ engine: copyOf(ENGINE, [["      if (told.at) { parsed.fetchedAt = told.at;", "      if (false) { parsed.fetchedAt = told.at;"]], 'eng-store-time') }, true);
  const pr = await half({ routes: copyOf(ROUTES, [["  if (told.at) cliPanel.fetchedAt = told.at;\n", ""], ["  if (told.at) u.scopedFetchedAt = told.at;\n", ""]], 'routes-store-time') }, false);
  ok(cr.ok && cr.late > 20e3 && pr.ok && pr.late > 20e3, '③ RED: with that time left out on either road the same figure is dated by its arrival', { chat: cr, panel: pr });
  // the program's own memory of its last turn: dated by what this chat last heard, through its stream
  const heard = async (o) => { const w = fresh(o), s = w.chat(null), at = Date.now(); w.setStore(store(T - 10 * MIN, ...V));
    for (const [type, u, reset] of [['five_hour', 0.36, R5], ['seven_day', 0.42, R7]]) w.eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: type, utilization: u, resetsAt: sec(reset) } });
    const f0 = w.file('__global__'); skew = 3 * MIN; w.reply = body(36, 42, { own: true }); const j = await w.press('__global__'); return { code: j.code, old: j.old, same: !!j.old && !!f0 && j.old.at === f0.fetchedAt && f0.fetchedAt - at < MIN && w.file('__global__').fetchedAt === f0.fetchedAt }; };
  const h = await heard({}), hr = await heard({ engine: copyOf(ENGINE, [["heard: s._usageHeard || null,", "heard: null,"]], 'eng-deaf') });
  ok(h.code === 'old-answer' && h.old.kind === 'known' && h.same, '③ a chat that answers with the figures of its last turn: «no new figure», and the one shown is from that turn', h);
  ok(hr.code === 'old-answer' && hr.old.kind !== 'known', '③ RED: with what the chat heard not handed on, nobody can say when', hr);
  // the week of a row of another program says nothing here
  const codex = async (o) => { const w = fresh({ ...o, before: (x) => { x.week('__global__'); x.week(x.am.createCodexSubscription({ name: 'Other program' }).id); } }); w.passive('__global__', T - 40 * MIN, 20, 38); w.chat(null); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(...V, { list: false }); const j = await w.press('__global__'); return `${j.code} ${j.old && j.old.kind} ${five(w, '__global__')}`; };
  const cx = await codex({}), cxr = await codex({ engine: copyOf(ENGINE, [["windows: (k) => establishedWindowsOf(windowHarnessOf(k)), ownIds:", "windows: () => establishedWindows(), ownIds:"]], 'eng-all-programs') });
  ok(cx === 'old-answer known 30' && cxr === 'old-answer unsure 20', '③ a window left on a row of another program does not hide whose the week is; RED: with every program’s rows compared, it does', { product: cx, red: cxr });
}

// ── ④ the marks, and the end of the old sentence ────────────────────────────
{
  const hub = async (o) => { const w = fresh(o); w.chat(null); w.week('__global__'); w.passive('__global__', T - 3 * MIN, 50, 45); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(...V, { list: false });
    const read1 = await w.usage.refreshViaCliPanel('__global__'); skew = 20e3; const soon = await w.press('__global__'); skew = 25e3; const own = await w.press('__global__', { silent: true }), held = w.chats + w.panels(); skew = 100e3; const next = await w.press('__global__');
    return { read1, soon: soon.code || soon.reason, own: own.throttled === true && own.reason === 'old-answer' && held === 1, rung: next.rung, chats: w.chats, panels: w.panels() }; };
  const m = await hub({});
  ok(m.read1 === false && m.soon === 'old-answer' && m.own && m.rung === 'control' && m.chats === 1 && m.panels === 1, '④ the hub’s own read brought an old answer: a person’s press right behind it is told so, the page’s own ask is held, and the next press begins at the chat, as the panel had its turn', m);
  const mr = await hub({ routes: copyOf(ROUTES, [["    noteOld(key, { kind: old.kind, rung: 'panel', why });", ""]], 'routes-unmarked') });
  ok(mr.soon === 'paced' && !mr.own, '④ RED: without those marks the person is told that it was read less than a minute ago, and the page is not held for half an hour', mr);
  // the ladder of a conversation on the machine's own sign-in, stopped at a limit: its read falls 15 s after a neighbour's, whose figure the program hands on, unasked
  const ladder = async (o) => { const armed = [], w = fresh({ ...o, autoResume: { enabledFor: () => true, askUnpressedRead: () => ({ ok: true }), armIfEnabled: (id, x, until, why) => { armed.push(why); } } }), HERE = '__global__', s = w.chat(null); w.setStore(store(Date.now() - 15e3, ...V));
    w.eng._scheduleWallProbe(s, HERE, null, 1); const L = w.eng._ladderOf(HERE); clearTimeout(L.timer); L.timer = null; const real = globalThis.setTimeout; let waited = 0;
    globalThis.setTimeout = (fn, ms, ...a) => (ms > 2e3 && ms <= 45e3 ? real(() => { waited++; skew += ms; w.setStore(store(Date.now() + 30e3, ...V)); fn(...a); }, 1) : real(fn, ms, ...a));   // that minute is over at once, and the program asks the vendor again
    try { await w.eng._ladderRung(HERE); } finally { globalThis.setTimeout = real; } return { panels: w.panels(), waited, five: five(w, HERE), armed, rung: (w.eng._ladderOf(HERE) || {}).rung ?? null, reads: (w.eng._ladderOf(HERE) || {}).reads ?? null }; };
  const ld = await ladder({}), ldr = await ladder({ engine: copyOf(ENGINE, [['probeQuotaForKey(target, { session, again: true })', 'probeQuotaForKey(target, { session })']], 'eng-next-rung') });
  ok(ld.panels === 2 && ld.waited === 1 && ld.five === 30 && ldr.panels === 1 && ldr.waited === 0 && ldr.five === null, '④ the hub’s own read within a neighbour’s minute asks once more when that is over, and files the figure; RED: nobody was asked, and the next read is half an hour away', { product: ld, red: ldr });
  // a true figure by the token road: the row's «no new figure» is over
  const token = async (o) => { const w = fresh(o), id = w.am.createSubscription({ name: 'Token' }).id; w.am.usageToken = () => 'made'; w.am.noteProbe(id, { at: realNow() - 5 * MIN, ok: false, old: 'known', oldAt: realNow() - 5 * MIN, why: 'made' });   // no sign-in in its folder: the panel is not run, and books nothing
    road.answer = { five_hour: { utilization: 33, resets_at: iso(R5) }, seven_day: { utilization: 41, resets_at: iso(R7) } }; const j = await w.press(id); return { ok: j.success === true, sends: road.sends, five: five(w, id), old: (w.am.probeOf(id) || {}).old || null }; };
  const t = await token({}), tr = await token({ routes: copyOf(ROUTES, [["Object.assign(u, w.object); endOldWord(key); }", "Object.assign(u, w.object); }"]], 'routes-old-word') });
  ok(t.ok && t.sends === 1 && t.five === 33 && t.old === null, '④ a figure that came by the token road ends the row’s «the last read brought no new figure»', t);
  ok(tr.ok && tr.old === 'known', '④ RED: without that the row goes on saying it', tr);
}

// ── ⑤ a limit banner over one login in two rows ─────────────────────────────
{
  const org = { orgUuid: 'made-org-1' }, who = { emailAddress: 'seat-a@example.invalid', accountUuid: 'p-made-up', organizationUuid: 'made-org-1', organizationName: 'Org' };
  const banner = async (o) => { const w = fresh({ ...o, before: (x) => { x.a = x.named('Row', who); x.b = x.named('Twin', who); x.passive(x.a, T - 3 * H, 10, 30, org); x.passive(x.b, T - H, 50, 44, org); } }), s = w.chat(w.a);
    await w.am.signinFactsSettled(null, { withinMs: 0 }); skew = 40e3; w.eng.markLimitBanner(s, "You've reached your 5-hour limit"); const lanes = quotaModel.lanesOfReading(w.file(w.a)), of = (l) => { const x = lanes.find((y) => y.lane === l) || {}; return { pct: x.usedPct, at: x.at ? x.at - T : null }; }; return { five: of('plan:5h'), week: of('plan:7d') }; };
  const b = await banner({}), br = await banner({ engine: copyOf(ENGINE, [["    const spreadFrom = base && baseId !== key ? structuredClone(base) : null;", "    const spreadFrom = null;"]], 'eng-banner-blind') });
  ok(b.five.pct === 100 && b.five.at >= 40e3 && b.week.pct === 44 && b.week.at === -H, '⑤ a banner dates the window it names; the week it takes over from the login’s other row keeps that row’s time', b);
  ok(br.week.pct === 44 && br.week.at === br.five.at, '⑤ RED: without it an hour-old week is dated now', br);
  /** a limit refused on a row, and in the same request a reading of another row's week: the wall is taken back. No two readings of the clock are the same instant here, as on a slow machine */
  const back = async (o) => { const w = fresh(o), a = w.named('Walled'), b = w.named('Other week'); w.passive(a, T - H, 10, 30); w.week(a); w.week(b, R7B); const s = Object.assign(w.chat(a), { _isStreaming: true, _turnState: 'running' }), now = Date.now, rec = (info) => w.eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: info }); let n = 0;
    Date.now = () => now() + ++n; try { turnState.noteRequestSent(s, Date.now()); rec({ status: 'rejected', rateLimitType: 'five_hour', resetsAt: sec(R5) }); const walled = five(w, a); rec({ status: 'allowed', rateLimitType: 'seven_day', utilization: 0.4, resetsAt: sec(R7B) }); return `${walled} ${five(w, a)}`; } finally { Date.now = now; } };
  const bk = await back({}), bkr = await back({ engine: copyOf(ENGINE, [['noteWallWrite(session, writeKey, tW, wo);', 'noteWallWrite(session, writeKey, Date.now(), wo);']], 'eng-two-clocks') });
  ok(bk === '100 10' && bkr === '100 100', '⑤ a refusal is written and remembered at one reading of the clock: a wall that is taken back finds its window again; RED: read twice, the row stays used up', { product: bk, red: bkr });
}

https.request = request0; Date.now = realNow;
console.log(`\n${fail === 0 ? 'ALL PASS' : 'FAILED'} — ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
