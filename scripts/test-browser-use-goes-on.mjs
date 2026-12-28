#!/usr/bin/env node
// A NAMED BROWSER PROFILE THAT A PERSON PICKED FOR A WINDOW GOES ALONG WITH IT (row B-8656, part three; 主开发 r18328 a and d). The window's browser goes on with the conversation that is begun there
// (scripts/test-browser-goes-on.mjs) at the first word to it (主开发 r18431); who may use which profile is asked of the conversation of now. The pick put the conversation on that profile's list: it is the window's, as what is ticked at a start is.
//   ① a pick, a clear, the next one's first word · ② what nobody picked there: refused by name, and the lease ends at that word · ③ a Task Group and «all agents»: nothing is noted, and the group is asked at the first word; a place in a team goes along by itself ·
//   ④ taken back, left out, the list full or unread · ⑤ a list that names the browser's key · ⑥ the profiles cannot be read at that moment · ⑦ what the page says · ⑧ where the hub wires it ·
//   ⑨ the one that was left has its own pick again, and its number of browsers · ⑩ before the first word: judged as the last one's, over a Restart too · ⑪ what it had asked a person: one write, one telling
// The real keeper of the profiles over a folder of its own, the real store of the grants, the real payer of what a window gives, the real rule of what is begun in a window. No browser and no program is started. Beside a
// rule, a copy of the product without it, red for it. Run: node scripts/test-browser-use-goes-on.mjs
import { scratch, anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), ROOT = scratch('browser-use-goes-on');
const { ok, report } = checker({ whole: true });
const J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), same = (a, b) => J(a) === J(b);
const KEEPER = 'src/server/browser-keeper.js', HUB = 'src/server/start-ticks.js';
const K = require('../' + KEEPER), GO = require('../src/browser-goes-on.js'), ENV = require('../src/server/browser-env.js'), BK = require('../src/server/browser-key.js'), PAY = require('../' + HUB), T = require('../src/start-ticks.js'), OPS = require('../src/server/conversation-ops.js'), WHO = require('../src/caller-facts.js'), { goneOn } = require('../src/window-standing.js'), GOES = require('../src/server/browser-goes-on.js'), GS = require('../src/server/grants-store.js'), STATED = require('../src/stated-picks.js'), LOCK = require('../src/claude-lock-capture.js'), B = require('../src/browser-profiles.js'), { startedBy } = require('../src/grant-model.js');
const MC = mutantCopies('browser-use-goes-on', REPO), cutOf = (f, a, b, tag) => MC.load(f, anchored(read(f), a, b, tag), tag);
/** the keeper over a copy of the lists' own rules (it takes them at its load) */
const PROFILES = 'src/browser-profiles.js', overProfiles = (a, b, tag) => { const slot = require.cache[require.resolve('../' + PROFILES)], real = slot.exports, copy = cutOf(PROFILES, a, b, tag); slot.exports = copy; try { return MC.load(KEEPER, read(KEEPER), `over-${tag}`, { same: true }); } finally { slot.exports = real; } };
const quietly = async (fn) => { const { log, warn } = console; console.log = console.warn = () => { }; try { return await fn(); } finally { console.log = log; console.warn = warn; } };
let made = 0; const cid = () => `0000beef-0000-4000-8000-${String(++made).padStart(12, '0')}`; const newKey = () => `bk-${(0xcd000000 + ++made).toString(16)}`;
const GROUP = 'T-261227-harbour', EVERYONE = { kind: 'everyone' }, conv = (key) => ({ kind: 'conversation', key });

/** ONE HUB WITH ONE WINDOW: its conversation `A` is its own and was spoken to, and it browses with the key `K`. `groups`: the Task Groups its start gave it (paid to each that begins there at its first word) */
async function hub(tag, { KEEPERM = K, PAYER = PAY, groups = [], mode = 'chat' } = {}) {
  const dir = path.join(ROOT, tag), dataDir = path.join(dir, 'data'), homeDir = path.join(dir, 'home'); fs.mkdirSync(dataDir, { recursive: true }); fs.mkdirSync(homeDir, { recursive: true });
  const active = new Map(), lines = [], timers = [], flying = new Set(), log = { log: (m) => lines.push(String(m)), warn: (m) => lines.push(String(m)), error: (m) => lines.push(String(m)), info() { } }, grants = GS.create({ memory: true }), records = new Map(); let state = { sessionConfigs: {}, customNames: {} };
  const h = { active, lines, grants, records, K: newKey(), dataDir, writers: [], sent: [], env: null }, keyOf = (s) => { const c = LOCK.addressableId(s); return c ? `${s.backend}:${c}` : ''; };
  const windowOf = (bk) => [...active.values()].find((s) => s._browserKey === bk) || null;
  const make = (M = KEEPERM) => M.create({ dataDir, homeDir, env: () => ({ PATH: '/nonexistent', HOME: homeDir }), log, tickMs: 3600e3, install: false, grants, unreadRetry: { firstMs: 5, maxMs: 10 }, remoteKeys: () => new Set(h.far ? [h.K] : []),
    taskIdsForKey: (bk) => { const s = windowOf(bk); return s ? { ids: s._nextWaits ? [] : h.groups, unreadable: false, live: true } : { ids: [], live: false }; }, lastSpoken: (bk) => (windowOf(bk) && h.from) || '',
    conversationKeysForKey: (bk) => { const s = windowOf(bk); return s ? { keys: WHO.namesOf(s, 'sess-1').conversationKeys, live: true, ...(goneOn(s) ? { gone: true } : {}) } : { keys: h.from ? [h.from] : [], live: false }; }, browserKeyForConversation: (c) => { for (const s of active.values()) if (LOCK.addressableId(s) === c) return s._browserKey; return null; },
    onPicked: ({ profileId, label, browserKey, conversation }) => h.ticks.picked('browser', profileId, conversation, { name: label, browserKey }), useOwed: (bk, id) => h.ticks.owesUse(bk, id), leftPickOf: (c) => GOES.current().leaving(c) || (h.env ? h.env.bindings.leftPick(c) : null), broadcast: (m) => { h.sent.push(m); } });
  grants.onChange(({ by }) => { h.writers.push(String(by)); }); h.groups = groups; h.k = make(); h.again = (M) => { h.k.shutdown(); h.k = make(M); return h.k; };
  const savePicks = (rows) => { let n = 0; for (const { key, ...row } of rows) { const next = STATED.picksInto(state, key, row); if (next) { state = { ...state, ...next }; n++; } } return n; };
  const real = PAYER.storesOver({ browsers: () => (h.shut ? { ...h.k, conversationStands: () => null } : h.k), savePicks, configOf: (key) => state.sessionConfigs[key], answering: (fn) => grants.answering(fn) }), fly = (p) => { const q = Promise.resolve(p).catch(() => { }).finally(() => flying.delete(q)); flying.add(q); return p; };
  const stores = Object.fromEntries(Object.entries(real).map(([k, st]) => [k, { ...st, stand: (...x) => fly(st.stand(...x)), give: (...x) => fly(st.give(...x)) }]));
  h.ticks = PAYER.create({ activeSessions: () => active, keyOf, stores, keepRecord: async (s, ticked, id, own) => { records.set(s.sockName, J({ ticked, own })); return true; }, saveOffers: (key, offers) => savePicks([{ key, config: {}, over: [], offers, waited: true }]), offersOf: (key) => (state.sessionConfigs[key] || {}).offered,
    keysOf: (c) => Object.keys(state.sessionConfigs).filter((k) => k.endsWith(':' + c)), offersLanded: async () => true, timer: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, clear: (n) => { if (timers[n - 1]) timers[n - 1].fn = null; }, log });
  PAYER.hears(grants, { keyOfGrant: () => null, touched: (...a) => h.ticks.touched(...a), takesBack: (...a) => h.ticks.takesBack(...a), log });
  h.rest = async () => { for (let calm = 0; calm < 8;) { if (flying.size) { await Promise.all([...flying]); calm = 0; } await new Promise((r) => { setImmediate(r); }); calm++; } };
  h.tick = async () => { const n = timers.find((x) => x.fn); if (!n) return null; const fn = n.fn; n.fn = null; fn(); await h.rest(); return n.ms; };
  h.ops = OPS.opsOver(() => ({ activeSessions: active, getSessionKey: () => null, savePicks: () => 0, ticks: h.ticks }));
  const A = h.A = cid(), s = h.s = { _webuiId: 'sess-1', backend: 'claude', mode, host: null, sockName: 'cw-sess-1', createdAt: Date.now() - 60000, cwd: '/tmp', claudeSessionId: A, backendSessionId: A, _begunId: A, _begunNot: null, _nextWaits: false, _nobody: null, _ticked: null, _ticksHere: null, _browserKey: h.K }; active.set('sess-1', s);
  /** a profile with that list, and a lease of the window's browser on it */
  h.profile = (label, to, except = []) => { const p = h.k.createProfile({ label }, {}), w = grants.set('browser-profile', p.id, { to, except, removeExcept: [] }, 'user'); if (!w.ok) throw new Error(`NOT FORMED: the list of ${label} (${w.code})`); return p.id; };
  h.lease = (id) => { h.k._reg().leases.push({ profileId: id, browserKey: h.K, sessionId: 'sess-1', targetId: null, since: Date.now(), input: 'agent', viewers: 0, carrierLostAt: null }); return id; };
  h.pick = async (id) => { h.k.setPin(h.K, id, { origin: 'chosen', by: 'user' }); await h.rest(); return id; };
  h.holds = (id) => !!B.findLease(h.k._reg().leases, id, h.K);
  h.list = (id) => (grants.rowsFor('browser-profile', id)[0] || { to: [] }).to.map((e) => e.key || e.id || e.kind);
  h.on = (id, ...who) => who.map((c) => h.list(id).includes(c));
  /** may the window's conversation of now use it? By the door every command asks, with the names its caller has there (src/caller-facts.js: the browser's key is one of them till its window goes on) → 'ok' or the refusal's name */
  h.may = (id) => { const v = h.k.admitsFor({ browserKey: h.K, conversationKeys: WHO.namesOf(s, 'sess-1', { browserKey: true }).conversationKeys, taskIds: s._nextWaits ? [] : h.groups }).find((x) => x.resource === id); return v.ok ? 'ok' : v.code; };
  /** the next one is begun there, as window-standing carries it out (letGo, then adopt), and its browser waits: it is `h.from`'s, the last one that somebody spoke to · `speaks`: its first word is heard, and the browser goes along (browser-goes-on.js `moved`) */
  h.begins = (o = {}) => quietly(async () => { const was = LOCK.addressableId(s), c = cid(); if (s._nextWaits) h.ops.ticksOf(s); else h.ops.owedLeft('sess-1', s, was); s._letGoThreads = [...(s._letGoThreads || []), was]; s.claudeSessionId = s.backendSessionId = null; h.ops.beginsHere(s, c); h.from = h.from || was; h.ticks.settle(); await h.rest(); if (o.speaks) await h.speaks(); return c; });
  h.speaks = () => quietly(async () => { const first = h.from; h.ops.firstPrompt('sess-1', s); h.from = ''; if (first) h.k.wentOn(h.K, { first, to: LOCK.addressableId(s) }); h.ticks.settle(); await h.rest(); });
  h.offered = (c) => ((state.sessionConfigs['claude:' + c] || {}).offered || []).map((x) => `${x.kind} ${x.why}`);
  h.ours = () => ((s._ticksHere || {}).rows || []).map((r) => [r.kind, r.id, r.had]);
  /** a person's own list of it, as the panel writes it */
  h.write = async (id, to, except = [], removeExcept = []) => { const w = grants.set('browser-profile', id, { to, except, removeExcept }, 'user'); if (!w.ok) throw new Error(`NOT FORMED: the list is written (${w.code}: ${w.error})`); await h.rest(); };
  return h;
}

console.log('— ① PICKED FOR THE WINDOW');
{
  const picked = async (tag, o = {}) => { const h = await hub(tag, o), other = cid(), id = h.lease(await h.pick(h.profile('Accounts', [conv(other)]))); h.k._reg().told[h.K] = { bids: 1 }; return { h, id, other }; };
  const one = await picked('picked'), { h, id } = one;
  ok(same(h.on(id, h.A, one.other), [true, true]) && same(h.ours(), [['browser', id, [h.A]]]) && same(JSON.parse(h.records.get('cw-sess-1')).own.rows.map((r) => [r.kind, r.name, r.had]), [['browser', 'Accounts', [h.A]]]), 'a person picks it: the conversation is on its list by name, and the window notes the pick, in its record too', { list: h.list(id), ours: h.ours() });
  const X = await h.begins(); const early = [h.holds(id), h.on(id, X)[0], h.ticks.shown({ s: h.s }).owed.map((r) => `${r.kind} ${r.name} ${r.waits}`), h.k._reg().told[h.K]];
  ok(same(early, [true, false, ['browser Accounts start'], { bids: 1 }]), 'cleared: the next one is owed it. Nobody gave it anything yet, and the browser and what hangs on it are the first one\'s still', early);
  await h.speaks(); ok(h.k._reg().told[h.K] === undefined, 'at its first word what the agent before was told of its profiles is told anew'); ok(same(h.on(id, h.A, X, one.other), [true, true, true]) && h.holds(id) && h.may(id) === 'ok' && !T.owes(h.s) && same(h.ours(), [['browser', id, [h.A, X]]]) && same(h.offered(X), []), 'at its first word it is on that list by its own name, beside the ones that were, and it goes on in that profile\'s browser', { list: h.list(id), ours: h.ours(), offered: h.offered(X) });
  h.writers.length = 0; const Y = await h.begins({ speaks: true }); ok(same(h.on(id, X, Y), [true, true]) && h.holds(id) && same(h.writers, [startedBy('claude')]), 'and the one after that as well. The hub alone added that name, and its entry says so: gone for good, the conversation leaves the list again', { list: h.list(id), writers: h.writers });
  h.k._reg().told[h.K] = { bids: 2 }; h.k.wentOn(h.K, { first: X, again: true }); ok(same(h.k._reg().told[h.K], { bids: 2 }), 'asked again at a start of the hub: what the one of now was told stays told');
  const ends = async (tag, o = {}) => { const c = await picked(tag, o), told = c.h.k._reg().told, at = (told[c.h.K] = { bids: 3, at: 20 }).at; c.h.k.wentOn(c.h.K, { first: c.h.A, at, again: true }); const later = !!told[c.h.K]; c.h.k.wentOn(c.h.K, { first: c.h.A, at: at + 1, again: true }); return [later, !!told[c.h.K]]; };
  const cutShort = await ends('told-cut-short'), staysTold = await ends('told-red', { KEEPERM: cutOf(KEEPER, 'if (reg.told[bk] && (!again || reg.told[bk].at < at))', 'if (reg.told[bk] && !again)', 'told-stays') });
  ok(same(cutShort, [true, false]), 'the hub ended behind the record and before the profiles\' file: what was told before the browser went along was told to the one before, and the start forgets it', cutShort); ok(same(staysTold, [true, true]), 'RED (a start leaves it): the next one is refused once over what the one before was told', staysTold);
  const twice = await picked('picked-twice'); twice.h.k.setPin(twice.h.K, null); await twice.h.pick(twice.id); ok(same(twice.h.ours(), [['browser', twice.id, [twice.h.A]]]), 'picked again: noted once', twice.h.ours());
  // …for an older conversation that the window shows: its browser goes along as well
  const old = await hub('picked-older'); old.s._begunId = null; old.s._begunNot = { id: old.A, is: 'older', why: 'before' }; const oid = old.lease(await old.pick(old.profile('Accounts', [conv(cid())]))), Z = await old.begins({ speaks: true }); ok(same(old.on(oid, old.A, Z), [true, true]) && old.holds(oid), 'picked while an older conversation was shown there: the same', old.list(oid));
  const unsaid = await picked('picked-red', { KEEPERM: cutOf(KEEPER, 'if (!conversation || typeof onPicked !== \'function\') return;', 'return;', 'pick-unsaid') }), V = await unsaid.h.begins({ speaks: true }); ok(same(unsaid.h.on(unsaid.id, unsaid.h.A, V), [true, false]) && !unsaid.h.holds(unsaid.id), 'RED (the pick is not noted with the window): the next one is not on the list, and its browser is let go of that profile', unsaid.h.list(unsaid.id));
  const hasty = await picked('picked-hasty', { KEEPERM: cutOf(KEEPER, "if (!peerRoad && may.code === 'not_owner' && owedUse(l.browserKey, profileId)) {", 'if (false) {', 'owed-unasked') }); await hasty.h.begins({ speaks: true }); ok(!hasty.h.holds(hasty.id), 'RED (what is owed is not asked for): the lease ends at the first word, though the next one is given it a moment later');
}

console.log('— ② FROM BEFORE: NOBODY PICKED IT THERE');
{
  const h = await hub('before'), id = h.lease(h.profile('Accounts', [conv(h.A)])), was = [h.may(id), h.ours()]; await h.begins(); const yet = h.holds(id); await h.speaks();
  ok(same(was, ['ok', []]) && yet && !h.holds(id) && h.may(id) !== 'ok' && same(h.list(id), [h.A]), 'its list names the one before, and no pick of this release is noted: that one keeps the use of it, the next one has none, and its browser is let go of that profile at the first word to it', { was, yet, may: h.may(id), list: h.list(id) });
  const red = await hub('before-red', { KEEPERM: cutOf(KEEPER, '    judgeKey(bk); if (!quiet) tellPages();', '    if (!quiet) tellPages();', 'unjudged') }), rid = red.lease(red.profile('Accounts', [conv(red.A)])); await red.begins({ speaks: true }); ok(red.holds(rid), 'RED (not judged at that moment): the next one goes on in a browser that only the one before may use');
}

console.log('— ③ BY A TASK GROUP, OR ALL AGENTS');
{
  const by = async (tag, to, o = {}) => { const h = await hub(tag, o), id = h.lease(await h.pick(h.profile('Accounts', to))), noted = h.ours().length; await h.begins(); h.k.judgeKey(h.K); const at = h.holds(id); if (o.leaves) h.groups = []; await h.speaks(); return [noted, at, h.holds(id), h.list(id).length]; };
  ok(same(await by('everyone', [EVERYONE]), [0, true, true, 1]), 'all agents may: nothing is noted, nobody is added, and nothing changes');
  const G = [{ kind: 'group', id: GROUP }], inIt = await by('group', G, { groups: [GROUP] }), out = await by('group-left', G, { groups: [GROUP], leaves: true });
  ok(same(inIt, [0, true, true, 1]), 'a Task Group of the window\'s start: the next one is in it from its first word on, so the lease waits for that word, whatever judges it meanwhile, and stands', inIt);
  ok(same(out, [0, true, false, 1]), 'one that is not in it by then: it ends there', out);
  // row B-5418: whoever leads a team has it by that place, which goes along with the window (src/task-groups.js placeMovesOn). Its name on the list would outlast the team
  const TEAM = 'T-261227-quay', led = async (tag, o = {}) => {
    const h = await hub(tag, o); let lead = h.A; h.grants.setTeams(() => ({ of: (t) => (t === TEAM && lead ? { lead, members: [{ key: lead, keys: [lead] }] } : null), facts: (_t, m) => ({ conversationKeys: [m.key], groupIds: [TEAM], inheritedGroupIds: [] }), kept: () => new Set() }));
    const id = h.lease(await h.pick(h.profile('Accounts', [{ kind: 'post', team: TEAM }]))), noted = h.ours().length, X = await h.begins(); if (!o.late) lead = X; h.k.judgeKey(h.K); const at = h.holds(id); await h.speaks(); lead = X; const then = [h.holds(id), h.may(id)], named = h.on(id, h.A, X); lead = null; h.k.judgeKey(h.K); return [noted, at, then, named, h.holds(id)];
  };
  const place = await led('place'); ok(same(place.slice(1), [true, [true, 'ok'], [false, false], false]), 'whoever leads a team has it by that place: the next one leads there and goes on in it by the place alone, it is not put on the list by name, and it ends for that one when the team has it no more', place);
  // …and where the place goes over a moment later: the list is asked as it is stored, not as it holds today, for today's names whoever leads by name
  const ofToday = cutOf(KEEPER, 'const row = B.grantRowOf(hydrateUse(p)); if (!row) return null;\n    const is =', "const rows1 = grantsOf().heldRows('browser-profile', p.id), row = { to: rows1.flatMap((r) => r.to), except: rows1.flatMap((r) => r.except || []) };\n    const is =", 'given-as-of-today');
  const late = await led('place-late', { late: true }), asNamed = await led('place-red', { late: true, KEEPERM: ofToday }); ok(same(late[3], [false, false]) && late[4] === false, 'the place goes over behind the first word: no name is written all the same', late); ok(same(asNamed[3], [false, true]) && asNamed[4] === true, 'RED (the list is asked as it holds today): the next one is on the list by name, and keeps the profile when the team has it no more', asNamed);
  const red = await by('group-red', G, { groups: [GROUP], KEEPERM: cutOf(KEEPER, '(facts || leaseFactsOf(l.browserKey))', '(facts || groupsOfKey(l.browserKey))', 'waits-unread') }); ok(red[1] === false, 'RED (judged by the next one\'s groups, before it has any): it ends then', red);
}

console.log('— ④ THE FOUR EDGES');
{
  const both = async (tag, o = {}) => { const h = await hub(tag, o), other = conv(cid()), id = h.lease(await h.pick(h.profile('Accounts', [other]))); return { h, id, other }; };
  const a = await both('back-now'); await a.h.write(a.id, [a.other]); const gone = [a.h.holds(a.id), a.h.ours()], X = await a.h.begins({ speaks: true }); ok(same(gone, [false, []]) && same(a.h.on(a.id, a.h.A, X), [false, false]), 'a person takes it back from the one that runs there: its lease ends, and no next one has it', { gone, list: a.h.list(a.id) });
  const b = await both('back-before'), Y = await b.h.begins({ speaks: true }); await b.h.write(b.id, [b.other, conv(Y)]); const Z = await b.h.begins({ speaks: true }); ok(same(b.h.on(b.id, b.h.A, Y, Z), [false, true, false]), 'from the one before: the one of now keeps its own, and none after it gets it', b.h.list(b.id));
  const c = await both('left-out'), P = await c.h.begins(); await c.h.write(c.id, [c.other, conv(c.h.A)], [conv(P)]); await c.h.speaks(); ok(!c.h.on(c.id, P)[0] && !c.h.holds(c.id) && c.h.may(c.id) === 'excepted', 'the next one is left out of it before its first word: it is not given, and the lease ends', { may: c.h.may(c.id), list: c.h.list(c.id), holds: c.h.holds(c.id) });
  const e = await both('again-by-hand'); await e.h.write(e.id, [e.other]); e.h.lease(await e.h.pick(e.id)); const N = await e.h.begins({ speaks: true }); ok(same(e.h.on(e.id, e.h.A, N), [true, true]), 'taken back and picked once more: a new pick is the window\'s as the first one was', e.h.list(e.id));
  const u = await both('unread'), U = await u.h.begins(); u.h.shut = true; await u.h.speaks(); const then = [u.h.on(u.id, U)[0], u.h.holds(u.id), u.h.ticks.shown({ s: u.h.s }).owed.map((r) => r.waits)]; u.h.shut = false; const waits = await u.h.tick(); ok(same(then, [false, true, ['unread']]) && waits === T.HELD_MS && u.h.on(u.id, U)[0] && u.h.holds(u.id), 'the profiles cannot be read at its first word: nothing is given, the lease is told nothing, and it has it at the read', { then, waits });
  const f = await both('full'), F1 = await f.h.begins(); await f.h.write(f.id, [f.other, conv(f.h.A), ...Array.from({ length: 254 }, () => conv(cid()))]); await f.h.speaks(); ok(!f.h.on(f.id, F1)[0] && same(f.h.offered(F1), ['browser full']) && !f.h.holds(f.id), 'its list is full: the next one is offered it, with that reason, and the lease ends once that is known', { offered: f.h.offered(F1), holds: f.h.holds(f.id) });
  const give = () => quietly(() => f.h.ticks.act({ s: f.h.s, id: 'sess-1', key: `claude:${F1}`, cid: F1, kind: 'browser', tid: f.id, act: 'give' })), no = await give(); await f.h.write(f.id, [f.other, conv(f.h.A)]); const yes = await give(); ok(no.code === 'full' && yes.ok === true && f.h.on(f.id, F1)[0] && same(f.h.offered(F1), []), 'a person\'s «Give it» there says so too, and gives it once there is room', { no, yes, offered: f.h.offered(F1) });
  const far = await both('elsewhere'), W = await far.h.begins(); far.h.far = true; await far.h.speaks(); ok(!far.h.on(far.id, W)[0] && far.h.k.giveConversation(far.id, W).code === 'remote', 'one that runs on another machine uses no profile of this one, and is given none', far.h.list(far.id));
  const lost = await both('gone'), L = await lost.h.begins(); lost.h.k._reg().leases.length = 0; lost.h.k.removeProfile(lost.id, { unpin: true }); await lost.h.speaks(); ok(!T.owes(lost.h.s) && same(lost.h.ours(), []) && same(lost.h.offered(L), []), 'the profile is deleted meanwhile: owed no more, and offered to nobody', { ours: lost.h.ours(), offered: lost.h.offered(L) });
}

console.log('— ⑤ A LIST THAT NAMES THE BROWSER\'S KEY');
{
  const by = async (tag, o = {}) => { const h = await hub(tag, o), id = h.lease(h.profile('Accounts', [conv(h.K)])), was = h.may(id); await h.begins({ speaks: true }); return [was, h.may(id), h.holds(id), h.on(id, h.K, h.A)]; };
  const r = await by('by-key'), red = await by('by-key-red', { KEEPERM: cutOf(KEEPER, "const r = out ? g.moveConversation(bk, String(first), 'window-went-on') : o;", 'const r = { ok: true };', 'key-row-stays') });
  ok(r[0] === 'ok' && r[1] !== 'ok' && !r[2] && same(r[3], [false, true]), 'a list from before a key was known by its conversation: it meant the one before, and names that one from here on. The next one is not on it', r); ok(red[1] !== 'ok' && same(red[3], [true, false]), 'RED (left as it is): it names a browser that the one before has no more, so that one has lost the profile, and the next one, which its window has gone on with, is not called by that key', red);
  // …and one that leaves that one out by the key: a person's narrower word goes along, so the next one is left out as well
  const out = async (tag, o = {}) => { const h = await hub(tag, o), id = h.lease(h.profile('Accounts', [EVERYONE], [conv(h.K), ...Array.from({ length: o.full || 0 }, () => conv(cid()))])), was = h.may(id), X = await h.begins({ speaks: true }); return [was, h.may(id), (h.grants.rowsFor('browser-profile', id)[0].except || []).map((e) => (e.key === X ? 'next' : e.key === h.A ? 'first' : e.key === h.K ? 'browser' : '')).filter(Boolean).sort()]; };
  const e1 = await out('out-by-key'), e2 = await out('out-by-key-red', { KEEPERM: cutOf(KEEPER, "const o = to && to !== first ? g.leaveOutAlong(bk, String(to), 'window-went-on') : { ok: true },", 'const o = { ok: true },', 'let-in-by-the-clear') });
  ok(e1[0] === 'excepted' && e1[1] === 'excepted' && same(e1[2], ['first', 'next']) && e2[1] === 'ok', 'a list open to all that leaves the one before out by that key: both are left out by their own names behind the clear (RED: the clear lets the next one in)', { e1, e2 });
  const f1 = await out('out-full', { full: 255 }), f2 = await out('out-full-red', { full: 255, KEEPERM: cutOf(KEEPER, 'const r = out ? g.moveConversation(', 'const r = true ? g.moveConversation(', 'moved-all-the-same') }), f3 = await out('out-full-unasked', { full: 255, KEEPERM: overProfiles("if (!isBrowserKey(K) || (conversationKeys || []).includes(K)) return null;", 'return null;', 'names-alone') });
  ok(same(f1, ['excepted', 'excepted', ['browser']]) && f2[1] === 'ok' && f3[1] === 'ok' && f3[2].length === 1, 'that list is full, and the next one cannot be left out by name: the row stays by the browser\'s key, and leaves out whoever browses with it (RED: it goes to the first one\'s name; it stays, and only the names of the next one are asked, that key not among them: both let it in)', { f1, f2, f3 });
  const named = await hub('out-full-named'), nid = named.profile('Accounts', [EVERYONE], [conv(named.K), ...Array.from({ length: 255 }, () => conv(cid()))]); await named.begins({ speaks: true }); const told = named.k.admitsFor({ browserKey: named.K, conversationKeys: WHO.namesOf(named.s, 'sess-1', { browserKey: true }).conversationKeys }).find((x) => x.resource === nid); ok(told.code === 'excepted' && same(told.except, conv(named.K)), 'and what its properties say of it names that row', told);
  // the lists as the panel shows them carry each conversation's browser of now
  const shows = async (tag, o = {}) => { const h = await hub(tag, o), id = h.profile('Accounts', [conv(h.A)]); await h.rest(); h.k.wentOn(h.K); const first = J(h.k.profile(id).grantUse.to); await h.begins({ speaks: true }); return [first.includes(h.K), J(h.k.profile(id).grantUse.to).includes(h.K), h.may(id)]; };
  const now = await shows('panel'), stale = await shows('panel-red', { KEEPERM: cutOf(KEEPER, 'function tellPages() { ensureLoaded(); hydrateAllUse(); notify(); }', 'function tellPages() { ensureLoaded(); notify(); }', 'as-it-was') }); ok(now[0] && !now[1] && now[2] !== 'ok', 'the row of the one before is shown with that browser until then, and without it from then on', now); ok(stale[1] === true, 'RED (the lists are not made anew): it is shown with the browser that is the next one\'s', stale);
}

console.log('— ⑥ THE PROFILES CANNOT BE READ AT THAT MOMENT');
{
  const h = await hub('held'), id = h.lease(h.profile('Accounts', [conv(h.K)])); h.k._reg().told[h.K] = { bids: 1 }; const F = path.join(h.dataDir, 'browser-profiles.json'); h.k.createProfile({ label: 'one more' }, {}); await h.k.whenLanded(); h.k.shutdown();
  const whole = fs.readFileSync(F, 'utf8'); if (!whole.includes(id) || !JSON.parse(whole).leases.length) throw new Error('NOT FORMED: the file of the profiles has the lease'); fs.rmSync(F); fs.mkdirSync(F);
  h.again(); const held = h.k.held(); await h.begins({ speaks: true }); const then = [held, h.list(id).includes(h.K)]; fs.rmdirSync(F); fs.writeFileSync(F, whole); for (let i = 0; i < 1000 && h.k.held(); i++) await new Promise((r) => { setTimeout(r, 5); }); for (let i = 0; i < 1000 && h.list(id).includes(h.K); i++) await new Promise((r) => { setTimeout(r, 5); });
  ok(same(then, [true, true]) && same(h.on(id, h.K, h.A), [false, true]) && !h.holds(id) && !h.k._reg().told[h.K], 'it is owed, and done as they are read: the list, the lease, and what is told anew', { then, list: h.list(id), holds: h.holds(id) }); h.k.shutdown();
}

console.log('— ⑦ WHAT THE PAGE SAYS');
{
  const UI = await import('../src/lib/start-ticks-ui.js'), row = (o) => ({ kind: 'browser', id: 'bp-1', name: 'Accounts', ...o }), words = [...T.WHYS.map((why) => UI.tickWords(row({ why }))), ...['start', 'unread', 'again'].map((waits) => UI.tickWords(row({ waits })))];
  ok(new Set(words).size === words.length && words.every((w) => w.includes('Browser profile “Accounts”') && !/ticked|Channels/.test(w)), 'one sentence for each reason and each wait, by the profile\'s name; it was picked, not ticked, and room for it is made in the browser panel', words);
  const head = (rows) => /ns-card-h">([^<]*)</.exec(UI.ticksHtml({ owed: rows, offered: [] }))[1], line = (offered) => UI.offeredLine({ offered }).text; ok(same([head([row({ waits: 'start' })]), head([{ kind: 'key', id: 'k', waits: 'start' }])], ['Ticked or picked for this window', 'Ticked at the start']) && same([line([row({ why: 'full' })]), line([{ kind: 'key', id: 'k', why: 'full' }])], ['Ticked or picked for its window, not given: 1', 'Ticked at its start, not given: 1']), 'the heading over the rows and the line in the list as well; where nothing was picked they are what they were');
}

console.log('— ⑧ WHERE THE HUB WIRES IT');
{
  const W = read('src/server/mounts-plugins-wiring.js'), has = (...l) => l.every((x) => W.split(x).length === 2);
  ok(has('browsers: () => browserKeeper,', "startTicks.picked('browser', profileId, conversation, { name: label, browserKey })", 'startTicks.owesUse(bk, profileId)', "lastSpoken: (bk) => require('./browser-goes-on.js').current().holderOf(bk),"), 'the payer has the profiles for a store, and the keeper tells it of a pick, asks it what is owed, and asks the browser\'s half whose it is till the first word');
  ok(has('moved: ({ key, first, to, at, again, quiet }) => { browserKeeper?.wentOn?.(key, { first, to, at, again, quiet }); },', 'picked: (key) => browserKeeper?.pickedOf?.(key) || null,', 'changed: ({ start = false } = {}) => { if (start) browserKeeper?.tellPages?.();', "leftPickOf: (cid) => require('./browser-goes-on.js').current().leaving(cid) || (grantBindings ? grantBindings.leftPick(cid) : null),"), 'the keeper hears that a browser went along');
  const C = read('src/ws-create.js'), at = C.indexOf("if (pin.profileId && pin.origin === 'chosen') spawnPicked = "), then = C.indexOf('session._ticksHere = TICKS.hereWith(session._ticksHere, spawnPicked, String(data.resumeId));'); ok(at > 0 && then > at && /if \(spawnPicked && data\.resume && data\.resumeId && !data\.fork && !data\.hostId\) \{ const is = [^\n]*conversationStands\?\.\(spawnPicked\.id, \[String\(data\.resumeId\)\]\); if \(is && is\[0\]\.named\)/.test(C), 'and a start with a pick of its own, where the conversation it opens stands on that list by name');
}

console.log('— ⑨ THE ONE THAT WAS LEFT HAS ITS OWN PICK AGAIN');
{
  /** a person picks «Work» for the first one and lets it have four browsers; its chat is cleared, and then «Home» and one browser are picked for the next one. `h.env`: the hub's own store of whose browser which is, with the step of that clear */
  const left = async (tag, o = {}) => {
    const h = await hub(tag, o), work = await h.pick(h.profile('Work', [conv(h.A)])), home = h.profile('Home', [conv(h.A)]); h.k.setCap(h.K, 4); const had = h.k.pickedOf(h.K);
    h.env = ENV.create({ dataDir: h.dataDir, homeDir: path.join(ROOT, tag, 'home'), serverSetting: () => undefined, socketDirBase: path.join(ROOT, tag, 'sock'), log: { log() { }, warn() { }, error() { } } }); h.env.bindings.record(h.A, h.K); await h.env.bindings.judged(); const X = await h.begins({ speaks: true });
    h.env.bindings.goesOn([{ key: h.K, from: h.A, to: X, at: 50, ...(o.unsaid ? {} : had) }]); if (!o.unsaid) { h.k.setPin(h.K, home, { origin: 'chosen', by: 'user' }); h.k.setCap(h.K, 1); } await h.rest(); return Object.assign(h, { work, home, had, X, ref: h.env.leftRef(h.A) });
  };
  const is = (h, k) => { const p = h.k.pinFor(k) || {}; return [p.profileId === h.work ? 'work' : p.profileId === h.home ? 'home' : p.profileId || '', p.origin || '', h.k.capOf(k)]; };
  // opened again, as its start does it: the ladder of a fork, whose parent is named by the conversation
  const again = (h, fork = false) => { const N = newKey(), f = { explicit: '', priorKey: '', forkParentKey: h.ref, taskGroupDefault: '', resume: !fork, fork: true, ...(fork ? {} : { own: true }) }, pin = h.k.pinVerdictForCreate({ facts: f }); if (pin.profileId && pin.origin === 'conversation') h.k.copyPin(h.ref, N); if (!fork) h.k.copyLeftCap(h.ref, N); return { N, pin, is: is(h, N) }; };
  const h = await left('left'), r = again(h), f = again(h, true);
  ok(h.had.pick.profileId === h.work && h.had.cap === 4 && h.ref === `left:${h.A}` && r.pin.origin === 'conversation' && same(r.is, ['work', 'conversation', 4]) && same(is(h, h.K), ['home', 'chosen', 1]), 'the first one opened again has the profile and the number of browsers that a person had picked for it, under its new key; the next one keeps what was picked for it since', { had: h.had, again: r, next: is(h, h.K) });
  ok(same(f.is, ['work', 'conversation', null]), 'a fork of it has that profile, as a fork of any conversation has its source\'s, and not that number', f);
  const blind = await left('left-red', { KEEPERM: cutOf(KEEPER, 'return l ? (l.pick === undefined ? reg.pins[l.key] : l.pick) || null : reg.pins[k]; };', 'return reg.pins[k]; };', 'by-the-key-alone') }), b = again(blind); ok(same(b.is, ['', '', 4]) && b.pin.profileId === '', 'RED (a pick is a key\'s alone): the first one browses in a temporary browser, and nothing says that its profile is gone', b);
  const u = await left('left-unsaid', { unsaid: true }), ur = again(u); ok(same(ur.is, ['work', 'conversation', 4]), 'where the step could not say what was picked, what that browser has now counts', ur);
  // its first command where the start gave it no browser (src/server/browser-key.js), by the hub's own door
  const late = async (tag, BKM) => { const x = await left(tag), s = { claudeSessionId: x.A, backendSessionId: x.A, cwd: x.dataDir, name: 'made-up', backend: 'claude' }, keys = BKM.create({ browserEnv: () => x.env, keeper: () => x.k, activeSessions: new Map([['sess-2', s]]), log: { log() { }, warn() { } } }), v = await keys.ensureBrowserKey(s, { sessionId: 'sess-2' }); return [v.ok === true, v.key !== x.K, ...is(x, v.key), s._browserProfileId === x.work, s._browserCap]; };
  const l = await late('left-late', BK), lr = await late('left-late-red', cutOf('src/server/browser-key.js', "left = (typeof e.leftRef === 'function' && e.leftRef(v.conversationId)) || '';", "left = '';", 'late-and-blind')); ok(same(l, [true, true, 'work', 'conversation', 4, true, 4]) && same(lr.slice(0, 5), [true, true, '', '', null]), 'and so it is where it gets its browser only at its first command (RED: a new browser with nothing picked)', { l, lr });
  // the profiles could not be read as it was opened: its start owes the pick, and it is judged as they read, by the same names
  const owed = await left('left-owed'), N = newKey(), res = owed.k.owePin(N, { at: Date.now(), facts: { explicit: '', priorKey: '', forkParentKey: owed.ref, taskGroupDefault: '', resume: true, fork: true, own: true }, groupFacts: null, cap: null }); ok(same(is(owed, N), ['work', 'conversation', 4]), 'a pick that waits for the read of the profiles: the same', { res, is: is(owed, N) });
  const C = read('src/ws-create.js'), pins = ['left = be0.leftRef(data.fork ? data.forkedFromId || data.resumeId : resumeAsk); forkParentKey = left || forkParentKey;', '...(left && !data.fork ? { own: true } : {}) };', "if (left && !data.fork) kc?.copyLeftCap?.(left, bk.key);", "parentKey: data.fork || left ? forkParentKey : '', keeper: kq });", 'if (kq && left && !data.fork) kq.copyLeftCap?.(left, bk.key);']; ok(pins.every((x) => C.split(x).length === 2), 'WIRING: a start names it so wherever a fork names its parent\'s key, and the number is asked for before its group\'s is stamped', pins.map((x) => C.split(x).length - 1));
}

console.log('— ⑩ BEFORE THE FIRST WORD: THE LEASES ARE THE LAST ONE\'S, OVER A RESTART TOO');
{
  /** cleared, and judged then; its window ends and is judged while no window has that browser; a Restart has it in hand again, judged once more; and the first word (`lease` on a list that names the first one alone) */
  const over = async (tag, o = {}) => {
    const h = await hub(tag, o), id = h.lease(h.profile('Accounts', [conv(h.A)])), at = []; await h.begins(); const now = () => { h.k.judgeKey(h.K); at.push(h.holds(id)); };
    now(); h.active.delete('sess-1'); now(); h.active.set('sess-1', h.s); now(); await h.speaks(); at.push(h.holds(id)); return at;
  };
  const r = await over('restart'), red = await over('restart-red', { KEEPERM: cutOf(KEEPER, '(facts || leaseFactsOf(l.browserKey))', '(facts || groupsOfKey(l.browserKey))', 'as-the-next-one') });
  ok(same(r, [true, true, true, false]) && red[0] === false, 'cleared, its window ended and started once more, and nobody has written: the lease of the first one stands at each of these, and its page stays open; at the first word it is judged as the next one\'s (RED, by the next one\'s name: the open page is closed before a word)', { r, red });
  // a person picks another profile there before that word: it is the window's browser that has it
  const picks = async (tag, o = {}) => { const h = await hub(tag, o); await h.begins(); const id = h.lease(await h.pick(h.profile('Home', [conv(cid())]))), X = LOCK.addressableId(h.s); h.k.judgeKey(h.K); const at = h.holds(id); await h.speaks(); return [h.on(id, X)[0], at, h.holds(id)]; };
  const p = await picks('picks-there'), pRed = await picks('picks-there-red', { KEEPERM: cutOf(KEEPER, 'keys: [String(x), ...keys]', 'keys: [String(x)]', 'the-first-s-name-alone') }); ok(same(p, [true, true, true]) && pRed[1] === false, 'another profile picked there before that word: the pick put the next one on its list, and its lease stands (RED, by the first one\'s name alone: it ends)', { p, pRed });
}

console.log('— ⑪ WHAT IT HAD ASKED A PERSON: ONE WRITE BESIDE THE LOOP, ONE TELLING');
{
  const over = async (tag, o = {}) => {
    const h = await hub(tag, o), at = Date.now() - 1000, W = require('../src/store-writer.js').storeWriter(); await h.k.whenLanded(); h.sent.length = 0;
    for (let i = 0; i < 3; i++) h.k._reg().blocked.push({ id: `made-up-${i}`, browserKey: h.K, at, host: `site-${i}.example`, proposal: { v: 1, id: `made-up-${i}`, state: 'open', at, digest: 'made-up' } });
    let waited = 0; const real = W.flushSync; W.flushSync = (...a) => { waited++; return real.apply(W, a); }; try { h.k.conversationLeft(h.K, { before: Date.now() }); } finally { W.flushSync = real; }
    const told = h.sent.length, now = h.k._reg().blocked.map((e) => e.proposal.state); await h.k.whenLanded(); await h.rest(); return { waited, told, now };
  };
  const one = await over('asked-three'), red = await over('asked-three-red', { KEEPERM: cutOf(KEEPER, 'if (over.length) { commit(); rideLanding(', 'if (over.length) { for (const e of over) { commit(); landNow(); } rideLanding(', 'each-waits') });
  ok(one.waited === 0 && new Set(one.now).size === 1 && one.now[0] === 'over' && one.told <= 1, 'three asks of the one that is left are over in the turn of the clear: the hub\'s loop waits for no disk, and the pages hear at most one telling for them', one); ok(red.waited === 3, 'RED (each waits for its own write): a slow disk holds the hub three times', red);
}

report();
