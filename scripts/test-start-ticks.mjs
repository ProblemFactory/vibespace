#!/usr/bin/env node
// WHAT A PERSON TICKED IN THE NEW SESSION FORM GOES TO THE CONVERSATION THAT START BEGINS, AND TO NO OTHER (row B-604a). The channel accounts, the automation keys and the tools ticked
// there name one conversation by its id, and the id comes after the start. The hub owes them, in the session's record, and gives them once by the one word on whose conversation the window
// shows; what it does not give it offers with the conversation, with why, for a person to give or to let go.
//   ① what a create may say · ② begun here: each kind given once, beside what others have · ③ older, or nobody can tell: offered; not known yet: waits · ④ what a person did since stands
//   ⑤ the hub ended at any moment of a giving · ⑥ a store that says no, not now, or cannot be read · ⑦ the window ends, or goes on, first · ⑧ a restart of the program goes on with it
//   ⑨ a person's Give and No, and nobody else's · ⑩ what is offered is the hub's word · ⑪ what a page says and does
// The real stores (the channels' engine, the automation keys', the one store of the grants), the real rule of the conversations' settings, the real payer; no program is started. Beside a
// rule, a copy of the product without it, red for it.
// Run: node scripts/test-start-ticks.mjs
import { anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-start-ticks-'));
const ends = []; process.on('exit', () => { for (const fn of ends) try { fn(); } catch { } try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const { ok, report } = checker({ whole: true });
const J = JSON.stringify, same = (a, b) => J(a) === J(b), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const RULE = 'src/start-ticks.js', HUB = 'src/server/start-ticks.js', OPSF = 'src/server/conversation-ops.js';
const T = require('../src/start-ticks.js'), PAY = require('../src/server/start-ticks.js'), OPS = require('../src/server/conversation-ops.js'), STATED = require('../src/stated-picks.js'), MEMBER = require('../src/task-membership.js');
const GS = require('../src/server/grants-store.js'), AE = require('../src/server/automation-engine.js'), CE = require('../src/server/channels-engine.js'), MU = require('../src/server/may-use.js'), LOCK = require('../src/claude-lock-capture.js'), VAULTR = require('../src/routes/vault.js');
const MC = mutantCopies('start-ticks', REPO), cutOf = (f, a, b, tag) => MC.load(f, anchored(read(f), a, b, tag), tag);
/** the payer over a copy of the pure rule (`too`: and with a piece of its own changed) */
const overRule = (a, b, tag, too = (text) => text) => MC.load(HUB, too(anchored(read(HUB), "require('../start-ticks.js')", `require(${J(MC.write(RULE, anchored(read(RULE), a, b, tag), tag))})`, tag + '-hub')), tag + '-hub');

const OPENED = Date.now() - 60000, DAY = 86400000, FEED = 'fake-poll', quiet = { log() { }, warn() { }, error() { }, info() { } };
const idAt = (ms, n) => { const h = Math.floor(ms).toString(16).padStart(12, '0'); return `${h.slice(0, 8)}-${h.slice(8)}-7000-8000-${String(n).padStart(12, '0')}`; };
let made = 0; const here = () => idAt(OPENED + 5000, ++made), before = () => idAt(OPENED - DAY, ++made), untimed = () => `0000beef-0000-4000-8000-${String(++made).padStart(12, '0')}`;
const VAULT = { state: () => 'unlocked', onLock() { }, contentsChanged() { }, secretPut: () => ({ ok: true }), secretGet: () => ({ ok: true, value: Buffer.from('kept') }), secretDrop: () => ({ ok: true }), secretNames: () => [] };
const LIMITS = { cwdRoots: ['/tmp'], accounts: 'any', permissionModes: ['default'], models: 'any', modes: ['chat'] }, TOOLS = { allow: ['Read', 'Grep'] };
const PERSON = { _personPage: true };

/** One hub: the three stores over a folder of its own, the payer over them, windows as a create leaves them, and a clock that a leg moves. `store` = 'channel' | 'key' laid over the real one (`shut`: it cannot be read, `fails`: it cannot be written) */
async function hub(tag, { PAYER = PAY, WIRE = PAYER } = {}) {
  const dir = path.join(ROOT, tag); fs.mkdirSync(dir, { recursive: true });
  const grants = GS.create({ memory: true }), automation = AE.create({ dataDir: dir, vault: VAULT, grants, verbs: { 'conversations.status': () => ({ ok: true, state: 'idle' }) } });
  const channels = CE.create({ dataDir: path.join(dir, 'channels'), env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast() { }, log: quiet, grants, serverSetting: () => undefined, liveSessions: () => [] }); ends.push(() => channels.stop()); await channels.pass(FEED, { force: true });
  const active = new Map(), records = new Map(), trace = [], lines = [], told = [], timers = [], laid = { channel: {}, key: {}, settings: {} }, flying = new Set(); let state = { sessionConfigs: {}, customNames: {} }, landed = true;
  const log = { log: (m) => lines.push(m), warn: (m) => lines.push(m) }, keyOf = (s) => { const c = LOCK.addressableId(s); return c ? `${s.backend}:${c}` : ''; };
  const savePicks = (rows) => { if (laid.settings.shut) return null; let n = 0; for (const { key, ...row } of rows) { const next = STATED.picksInto(state, key, row); if (next) { state = { ...state, ...next }; n++; } } return n; };
  const real = WIRE.storesOver({ automation: () => ({ ...automation, ...(laid.key.shut ? { keyStands: () => null, grant: () => ({ ok: false, code: 'automation_unread' }) } : laid.key.fails ? { grant: () => ({ ok: false, code: 'failed' }) } : {}) }),
    channels: () => ({ accountsBrief: channels.accountsBrief, accountGiven: laid.channel.shut ? () => { throw Object.assign(new Error('blocked'), { code: 'store-blocked' }); } : channels.accountGiven, giveAccount: laid.channel.shut ? async () => ({ ok: false, code: 'store-blocked' }) : laid.channel.fails ? async () => ({ ok: false, code: 'not_written' }) : channels.giveAccount }),
    savePicks, configOf: (key) => { if (laid.settings.shut) throw Object.assign(new Error('held'), { code: 'store_unread' }); return state.sessionConfigs[key]; } });
  const fly = (p) => { const q = Promise.resolve(p).catch(() => { }).finally(() => flying.delete(q)); flying.add(q); return p; };
  const stores = Object.fromEntries(Object.entries(real).map(([k, st]) => [k, { ...st, give: (row, at) => { trace.push(`${k} is asked`); return fly(st.give(row, at)); } }]));
  const keep = async (s, ticked) => { const kept = ticked ? J(ticked) : null; records.set(s.sockName || s._webuiId, kept); trace.push(ticked ? `kept: ${ticked.rows.map((r) => `${r.kind} ${r.state}`).join(', ')}` : 'kept: nothing'); return at.keeps; };
  const payer = (K = PAYER) => K.create({ activeSessions: () => active, keyOf, stores, keepRecord: keep, saveOffers: (key, offers) => savePicks([{ key, config: {}, over: [], offers, past: true }]), offersOf: (key) => { if (laid.settings.shut) throw Object.assign(new Error('held'), { code: 'store_unread' }); return (state.sessionConfigs[key] || {}).offered; },
    keysOf: (cid) => Object.keys(state.sessionConfigs).filter((k) => k.endsWith(':' + cid)), offersLanded: async () => landed, ask: (id) => { trace.push(`asks about ${id}`); }, tell: (m) => told.push(m), timer: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, clear: (n) => { if (timers[n - 1]) timers[n - 1].fn = null; }, log });
  const at = { grants, automation, channels, active, records, trace, lines, told, timers, laid, state: () => state, keeps: true, land: (on) => { landed = on; }, ticks: payer() };
  WIRE.hears(grants, { keyOfGrant: (g) => automation.keyOfGrant(g), touched: (...a) => at.ticks.touched(...a) });
  /** whatever was asked and can be answered now has been */
  at.rest = async () => { for (let calm = 0; calm < 12;) { if (flying.size) { await Promise.all([...flying]); calm = 0; } await new Promise((r) => setImmediate(r)); calm++; } };
  at.settle = async () => { at.ticks.settle(); await at.rest(); };
  /** the next timer that waits fires → its wait in ms, or null: none waits */
  at.tick = async () => { const n = timers.find((x) => x.fn); if (!n) return null; const fn = n.fn; n.fn = null; fn(); await at.rest(); return n.ms; };
  at.key = (name) => { const k = automation.mint({ name, scopes: ['conversations.status'], limits: LIMITS, by: 'user' }); if (!k.ok) throw new Error(`NOT FORMED: a key is made (${k.code})`); return k.key.id; };
  /** a window as its create leaves it: `ticked` = what the form sent, judged by the hub's own reading of it */
  at.open = (id, { channels: accounts = [], keys = [], tools = null, shows = null, backend = 'codex', mode = 'terminal', not = null, more = {} } = {}) => {
    OPS.provide({ ticks: at.ticks }); const asked = OPS.ticksAsked({ channels: accounts, keys }, PERSON); if (!asked.ok) throw new Error(`NOT FORMED: the create is taken (${asked.code})`);
    const s = { backend, mode, host: null, sockName: 'cw-' + id, createdAt: OPENED, cwd: '/tmp', backendSessionId: shows, claudeSessionId: backend === 'claude' ? shows : null, _begunId: null, _begunNot: not && { id: shows, ...not }, _nextWaits: false, _nobody: null, _toolPick: tools, _ticked: asked.rows ? { rows: asked.rows } : null, ...more };
    if (tools) s._ticked = T.withRow(s._ticked, T.toolsRow(tools)); active.set(id, s); records.set(s.sockName, J(s._ticked)); return s;
  };
  at.shows = (s, cid) => { s.backendSessionId = cid; if (s.backend === 'claude') s.claudeSessionId = cid; return cid; };
  /** VibeSpace starts anew: that window by its record alone, and a payer that remembers nothing */
  at.anew = (id) => { const s = active.get(id), kept = records.get(s.sockName); at.ticks = payer(); active.set(id, { ...s, _ticked: T.tickedBack(kept ? JSON.parse(kept) : null) }); return active.get(id); };
  /** …what conversation `c` has by now: the account, the key, the tools, and what is offered with it */
  at.has = (c, key = null) => ({ account: channels.accountGiven(FEED, c), key: key ? automation.keyStands(key, c).given : false, tools: ((state.sessionConfigs['codex:' + c] || {}).tools) || null });
  at.offered = (c) => (state.sessionConfigs['codex:' + c] || {}).offered || [];
  at.why = (c) => at.offered(c).map((x) => `${x.kind} ${x.why}`);
  return at;
}
const ALL = (key) => ({ account: true, key, tools: TOOLS }), NONE = { account: false, key: false, tools: null };
const quietly = async (fn) => { const { log, warn } = console; console.log = console.warn = () => { }; try { return await fn(); } finally { console.log = log; console.warn = warn; } };

console.log('— ① WHAT A CREATE MAY SAY');
{
  const asks = (raw, o, K = T) => { const r = K.askedOf(raw, { person: true, nameOf: (kind, id) => `the ${kind} ${id}`, ...o }); return r.ok ? [r.said, (r.rows || []).map((x) => `${x.kind} ${x.id} (${x.name}) ${x.state}`)] : r.code; };
  ok(same(asks({ channels: ['a', 'a'], keys: ['k'] }), [true, ['channel a (the channel a) owed', 'key k (the key k) owed']]) && same(asks({ channels: [], keys: [] }), [true, []]) && same(asks(undefined), [false, []]), 'the ids of what was ticked, each once, under the hub\'s own names; a form with none ticked still says so, and a create that says nothing is an older page\'s');
  ok(same([{ channels: 'a' }, { keys: [''] }, { keys: ['a b'] }, { keys: [7] }, 'a', ['a'], { channels: ['x'.repeat(201)] }].map((r) => asks(r)), Array(7).fill('bad_ticks')), 'anything else is refused by name before anything starts');
  const many = { channels: Array.from({ length: 40 }, (_, i) => 'a' + i), keys: Array.from({ length: 25 }, (_, i) => 'k' + i) }, NO_BOUND = MC.load(RULE, anchored(read(RULE), "if (rows.length > TICKS_MAX) return no('too_many_ticks', TOO_MANY, { n: TICKS_MAX });", '', 'no-bound'), 'no-bound');
  ok(asks(many) === 'too_many_ticks' && asks(many, {}, NO_BOUND)[1].length === 65, 'over the bound: refused. RED, a copy without it takes all of them');
  const ANYBODY = MC.load(RULE, anchored(read(RULE), "if (rows.length && person !== true) return no('human_only', HUMAN);", '', 'anybody'), 'anybody'), agents = { person: false };
  ok(asks({ keys: ['k'] }, agents) === 'human_only' && same(asks({ keys: [] }, agents), [true, []]) && same(asks({ keys: ['k'] }, agents, ANYBODY)[0], true), 'a grant is a person\'s: a create by an agent or by a key that ticks one is refused (RED: a copy that does not ask who it is takes it)');
  const h = await hub('asked'), k = h.key('Night report'), all = (ws) => { OPS.provide({ ticks: h.ticks }); const r = OPS.ticksAsked({ channels: [FEED], keys: [k] }, ws); return r.ok ? r.rows.map((x) => x.name) : r.code; }, label = h.channels.accountsBrief().find((a) => a.id === FEED).label;
  ok(same(all(PERSON), [label, 'Night report']) && all({}) === 'human_only' && all(null) === 'human_only', 'as the hub asks it: by the proof the page\'s own connection has, with the names both stores have', { got: all(PERSON), label });
  const WC = read('src/ws-create.js'), judged = WC.indexOf('ticksAsked(data.ticked, ws);');
  ok(judged > 0 && judged < WC.indexOf('_picks: STATED.birthPicks(') && /if \(!ticks\.ok\) \{ ws\.send\([^\n]+\); break; \}/.test(WC.slice(judged, judged + 400)), 'the create asks it before it makes a session, and a refusal ends the create there');
}

console.log('— ② BEGUN HERE: EACH KIND GIVEN ONCE, BESIDE WHAT OTHERS HAVE');
{
  const h = await hub('own'), k = h.key('Night report'), other = { kind: 'group', id: 'T-261225-harbour', name: 'Harbour', only: true };
  const put = await h.channels.setGrain(FEED, { kind: 'account' }, { access: [{ principal: other, authority: 'draft' }] }, { by: 'user' }); if (!put.ok) throw new Error(`NOT FORMED: a group is given the account (${J(put).slice(0, 200)})`);
  const others = () => J(h.grants.rowsFor('channel-reach', `account:${FEED}`).map((r) => r.to.filter((e) => e.kind === 'group'))), was = others();
  const s = h.open('sess-1', { channels: [FEED], keys: [k], tools: TOOLS }); await h.settle(); const early = [T.owes(s), h.trace.some((x) => / is asked$/.test(x)), h.ticks.shown({ s }).owed.map((r) => `${r.kind} ${r.waits}`)];
  ok(same(early, [true, false, ['channel start', 'key start', 'tools start']]), 'before its id is known: owed, and no store is asked. A person is shown each, with what it waits for', early);
  const c = h.shows(s, here()); h.trace.length = 0; await h.settle();
  ok(same(h.has(c, k), ALL(true)) && !T.owes(s) && h.records.get('cw-sess-1') === null && same(h.offered(c), []), 'the conversation that start began has the account, the key and the tools, and nothing is owed or offered', { has: h.has(c, k), owed: s._ticked });
  ok(same(h.trace.filter((x) => / is asked$|giving/.test(x)), ['kept: channel giving, key owed, tools owed', 'channel is asked', 'kept: key giving, tools owed', 'key is asked', 'kept: tools giving', 'tools is asked']), 'one after another, and each stands in the record as being given before its store is asked', h.trace);
  const mine = h.grants.rowsFor('channel-reach', `account:${FEED}`).map((r) => r.to.filter((e) => e.kind === 'conversation').length);
  ok(others() === was && same(mine, [1]), 'one entry more in the account\'s list: a group\'s «this group only» beside it stands as it was', { was, now: others(), mine });
  const reach = h.automation.list().keys.find((x) => x.id === k); ok((reach.grants || []).length === 1 && reach.grants[0].reach === 'opened' && reach.grants[0].subject === `session:${c}`, 'the key: one grant of its own, by its narrowest reach', reach.grants);
  h.trace.length = 0; await h.settle(); await h.settle(); ok(same(h.trace, []), 'no later pass asks a store again', h.trace);
  // a chat is known by the start itself
  const chat = h.open('sess-2', { channels: [FEED], mode: 'chat', shows: here() }); await h.settle(); ok(h.has(chat.backendSessionId).account, 'a chat\'s conversation is its start\'s own: given at once');
  // THE PASS ITSELF: the hub's one, which pays everything else a start gives
  const g = await hub('by-the-pass'), t = g.open('sess-1', { channels: [FEED], shows: here() }), parts = { activeSessions: g.active, getSessionKey: () => null, savePicks: () => 0, ticks: g.ticks }, pass = async (O) => { O.opsOver(() => parts).settlePicks(); await g.rest(); return g.has(t.backendSessionId).account; };
  const none = await quietly(() => pass(cutOf(OPSF, 'D().ticks?.settle(); ', '', 'the-pass-forgets'))), paid = await quietly(() => pass(OPS)); ok(paid === true && none === false, 'it comes with the hub\'s one pass over what a start gives (RED: a pass without it gives nothing)', { paid, none });
  const words = OPS.opsOver(() => ({ activeSessions: new Map() })); ok(typeof words.settlePicks === 'function' && read(OPSF).includes('const waited = (id, s) => PICKS.asksWhose(s) || TICKS.owes(s) || groupWaits(id, s);'), 'a window that owes nothing else is asked about for its ticks too');
}

console.log('— ③ OLDER, OR NOBODY CAN TELL: OFFERED. NOT KNOWN YET: IT WAITS');
{
  const brought = async (tag, o = {}, shows = before(), not = null) => { const h = await hub(tag, o), k = h.key('Night report'), s = h.open('sess-1', { channels: [FEED], keys: [k], tools: TOOLS, shows, not }); await h.settle(); return { h, s, c: shows, has: h.has(shows, k), why: h.why(shows), owes: T.owes(s) }; };
  const old = await brought('older');
  ok(same(old.has, NONE) && same(old.why, ['channel older', 'key older', 'tools older']) && old.owes === false && old.h.records.get('cw-sess-1') === null, 'an older conversation that a person brought back in that window gets none of it: all three are offered with it, and the window owes nothing', old.why);
  const page = await brought('older-red', { PAYER: overRule("word === 'own' ? 'give' : word === 'older' || word === 'cannot' ? 'offer' : 'wait'", "word === 'none' || word === 'asking' ? 'wait' : 'give'", 'whoever-shows', (text) => anchored(text, "addressableId(s) === cid && begunWord(s) === 'own';", 'addressableId(s) === cid;', 'whoever-shows-now')), WIRE: PAY });
  ok(same([page.has.account, page.has.key], [true, true]), 'RED (whatever id the window shows, as the page did it): the older one has the account and the key', { has: page.has, trace: page.h.trace });
  const cannot = await brought('cannot', {}, here(), { is: 'cannot', why: 'no-birth' }); ok(same(cannot.has, NONE) && same(cannot.why, ['channel cannot', 'key cannot', 'tools cannot']), 'where nobody can tell: the same, with that reason', cannot.why);
  const h = await hub('asking'), s = h.open('sess-1', { channels: [FEED], backend: 'claude' }), c = h.shows(s, untimed()); await h.settle();
  ok(LOCK.begunWord(s) === 'asking' && T.owes(s) && !h.channels.accountGiven(FEED, c) && h.trace.includes('asks about sess-1'), 'while its own machine is asked: owed, and the hub\'s one question goes on', h.trace);
  s._begunId = c; await h.settle(); ok(h.channels.accountGiven(FEED, c) && !T.owes(s), '…and given at the answer');
  const n = await hub('nobody'), w = n.open('sess-1', { channels: [FEED], shows: here(), more: { _nobody: { named: 'x' } } }); await n.settle(); ok(T.owes(w) && !n.has(w.backendSessionId).account && same(n.offered(w.backendSessionId), []), 'a window that is nobody gives nothing and offers nothing');
  // A RESTART OF THE HUB OVER THE RECORD OF AN OFFER THAT IS NOT ON DISK YET
  const u = await hub('not-landed'), v = u.open('sess-1', { channels: [FEED], shows: before() }); u.land(false); await u.settle(); const kept = u.records.get('cw-sess-1'); u.land(true); await u.settle();
  ok(/"channel"/.test(kept) && u.records.get('cw-sess-1') === null && same(u.why(v.backendSessionId), ['channel older']), 'the record lets go of it once the list with the offer is on disk, and not before', { kept });
}

console.log('— ④ WHAT A PERSON DID SINCE STANDS');
{
  /** its conversation is known and its beginning is being asked: a person gives it by hand in the store's own window and takes it back there */
  const back = async (tag, kind, o = {}) => {
    const h = await hub(tag, o), k = h.key('Night report'), s = h.open('sess-1', kind === 'channel' ? { channels: [FEED], backend: 'claude' } : { keys: [k], backend: 'claude' }), c = h.shows(s, untimed()); await h.settle();
    if (kind === 'channel') { await h.channels.setGrain(FEED, { kind: 'account' }, { access: [{ principal: { kind: 'agent', id: c }, authority: 'draft' }] }, { by: 'user' }); await h.channels.setGrain(FEED, { kind: 'account' }, { access: [] }, { by: 'user' }); }
    else { const g = h.automation.grant(k, [`session:${c}`], { by: 'user', reach: 'opened' }); if (!g.ok) throw new Error(`NOT FORMED: the key is given by hand (${g.code})`); await h.rest(); h.automation.ungrant(h.automation.list().keys.find((x) => x.id === k).grants[0].id, { by: 'user' }); }
    await h.rest(); const owes = T.owes(s); s._begunId = c; await h.settle(); return [owes, h.has(c, k)[kind === 'channel' ? 'account' : 'key']];
  };
  const DEAF = { WIRE: cutOf(HUB, "  return store.onChange(({ door, resource, row, was, by }) => {", '  return (() => { })(({ door, resource, row, was, by }) => {', 'deaf'), PAYER: PAY };
  for (const kind of ['channel', 'key']) { const now = await back(`back-${kind}`, kind), red = await back(`back-${kind}-red`, kind, DEAF); ok(same(now, [false, false]) && same(red, [true, true]), `a person gives the ${kind} by hand and takes it back before the start has given it: owed no more, and not given (RED, the store is not heard: it is given over their act)`, { now, red }); }
  const PROG = cutOf(HUB, "if (!/^user\\b/.test(String(by)) || ", 'if (', 'anybodys-act'), notMine = async (tag, WIRE) => { const h = await hub(tag, { WIRE, PAYER: PAY }), s = h.open('sess-1', { channels: [FEED], backend: 'claude' }), c = h.shows(s, untimed()); for (const access of [[{ principal: { kind: 'agent', id: c }, authority: 'draft' }], []]) await h.channels.setGrain(FEED, { kind: 'account' }, { access }, { by: 'sweep' }); await h.rest(); return T.owes(s); };
  ok(await notMine('swept', PAY) === true && await notMine('swept-red', PROG) === false, 'what the hub itself moves in that list is no person\'s word: it stays owed (RED: every change ends it)');
  // left out of it before the start could give it
  const h = await hub('left-out'), s = h.open('sess-1', { channels: [FEED], backend: 'claude' }), c = h.shows(s, untimed()), out = await h.channels.setGrain(FEED, { kind: 'account' }, { access: [{ principal: { kind: 'everyone', id: '*' }, authority: 'draft' }], except: [{ kind: 'conversation', key: c }] }, { by: 'user' });
  if (!out.ok) throw new Error(`NOT FORMED: it is left out (${J(out).slice(0, 200)})`);
  await h.rest(); s._begunId = c; await h.settle(); ok(!h.has(c).account && !T.owes(s), 'a person leaves it out of the account meanwhile: not given', { has: h.has(c), owed: s._ticked });
}

console.log('— ⑤ THE HUB ENDED AT ANY MOMENT OF A GIVING');
{
  const ended = async (tag, { had = false, PAYER = PAY } = {}) => {
    const h = await hub(tag, { PAYER, WIRE: PAY }), s = h.open('sess-1', { channels: [FEED], shows: here() }), c = s.backendSessionId;
    h.records.set('cw-sess-1', J(T.withRow(s._ticked, s._ticked.rows[0], { state: 'giving' }))); if (had) await h.channels.giveAccount(FEED, c, { by: 'start' });
    const t = h.anew('sess-1'); h.trace.length = 0; await h.settle(); return [h.has(c).account, h.why(c), T.owes(t), h.trace.includes('channel is asked')];
  };
  const did = await ended('after-the-store', { had: true }), not = await ended('before-the-store'), red = await ended('before-the-store-red', { PAYER: cutOf(HUB, "if (r.state === 'giving') { offer(id, s, [r], 'restart'); continue; }", '', 'again') });
  ok(same(did, [true, [], false, false]), 'after the store had it: it is there, so nothing is owed, asked or offered', did);
  ok(same(not, [false, ['channel restart'], false, false]), 'before the store had it: nobody knows what a person did since, so it is offered with that reason, and not given', not);
  ok(red[0] === true && red[3] === true, 'RED (it is simply given again): over a person who may have taken it back while no hub listened', red);
  const h = await hub('unsaid'), s = h.open('sess-1', { channels: [FEED], shows: here() }); h.keeps = false; await h.settle(); const held = [h.trace.includes('channel is asked'), T.owes(s)]; h.keeps = true; const waited = await h.tick();
  ok(same(held, [false, true]) && waited === T.HELD_MS && h.has(s.backendSessionId).account, 'its record cannot be written: the store is not asked, and it is given once it can', { held, waited });
}

console.log('— ⑥ A STORE THAT SAYS NO, NOT NOW, OR CANNOT BE READ');
{
  const h = await hub('gone'), k = h.key('Night report'), s = h.open('sess-1', { keys: [k], channels: ['fake-none'], shows: here() }); h.automation.revoke(k, { by: 'user' }); await h.settle();
  ok(same(h.why(s.backendSessionId).sort(), ['channel gone', 'key gone']) && !h.timers.some((t) => t.fn) && !T.owes(s), 'the key was revoked, the account is not there: offered with that reason at once, and never tried again', h.why(s.backendSessionId));
  const ladder = async (tag, o = {}) => { const g = await hub(tag, o), w = g.open('sess-1', { channels: [FEED], shows: here() }); g.laid.channel.fails = true; await g.settle(); const waits = [], words = []; for (let i = 0; i < 6; i++) { words.push((g.ticks.shown({ s: w }).owed[0] || {}).waits || null); const ms = await g.tick(); if (ms === null) break; waits.push(ms); } return { g, w, waits, words, why: g.why(w.backendSessionId) }; };
  const end = await ladder('fails'), red = await ladder('fails-red', { PAYER: overRule("return row.tries < STEPS_MS.length ? { again: STEPS_MS[row.tries], tries: row.tries + 1 } : { offer: 'failed' };", 'return { again: STEPS_MS[0], tries: row.tries + 1 };', 'without-end'), WIRE: PAY });
  ok(same(end.waits, [...T.STEPS_MS]) && same(end.why, ['channel failed']) && !T.owes(end.w) && same(end.words.slice(0, 4), Array(4).fill('again')), 'a write that fails is tried again after 5 seconds, half a minute, two and ten minutes, and the row says so; then it is offered', { waits: end.waits, words: end.words, why: end.why });
  ok(red.waits.length === 6 && T.owes(red.w), 'RED (no last step): it goes on for as long as the window lives', red.waits);
  for (const [kind, what] of [['channel', { channels: [FEED] }], ['key', {}]]) {
    const g = await hub('shut-' + kind), key = g.key('Night report'), w = g.open('sess-1', { ...what, ...(kind === 'key' ? { keys: [key] } : {}), shows: here() }); g.laid[kind].shut = true; await g.settle(); const waits = [await g.tick(), await g.tick(), await g.tick()], word = g.ticks.shown({ s: w }).owed.map((r) => r.waits), tries = w._ticked.rows[0].tries;
    g.laid[kind].shut = false; await g.tick(); ok(same(waits, Array(3).fill(T.HELD_MS)) && same(word, ['unread']) && tries === 0 && g.has(w.backendSessionId, key)[kind === 'channel' ? 'account' : 'key'] && g.told.length > 1, `the ${kind}'s list cannot be read: neither a no nor a try; the row says what it waits for, and it is given once the list is read`, { waits, word, tries });
  }
  // the settings themselves cannot be written: what is to be offered waits here, and a reader finds it there
  const g = await hub('settings-shut'), w = g.open('sess-1', { channels: [FEED], shows: before() }), key = 'codex:' + w.backendSessionId; g.laid.settings.shut = true; await g.settle(); const seen = g.ticks.shown({ s: w, key }).offered.map((r) => r.why), record = g.records.get('cw-sess-1'); g.laid.settings.shut = false; await g.settle();
  ok(same(seen, ['older']) && /"channel"/.test(record) && same(g.why(w.backendSessionId), ['channel older']) && g.records.get('cw-sess-1') === null, 'the list of settings cannot be written: shown all the same, kept in the record, and written at a later pass', { seen, record });
}

console.log('— ⑦ THE WINDOW ENDS, OR GOES ON, BEFORE IT IS GIVEN');
{
  const h = await hub('ends'), s = h.open('sess-1', { channels: [FEED], backend: 'claude' }), c = h.shows(s, untimed()); await h.settle(); h.ticks.ended('sess-1', s); h.active.delete('sess-1'); await h.settle();
  const mine = ((h.state().sessionConfigs['claude:' + c] || {}).offered || []).map((x) => x.why); ok(same(mine, ['ended']) && /it ended with 1 channel account\(s\) still owed/.test(h.lines.join('\n')), 'it ends while its beginning is being asked: offered with its conversation, on the stopped row too', { mine, lines: h.lines });
  h.ticks.ended('sess-1', s); await h.settle(); ok(same(((h.state().sessionConfigs['claude:' + c] || {}).offered || []).length, 1), 'more than one body notes an end: heard once');
  const n = await hub('ends-unknown'), t = n.open('sess-1', { channels: [FEED], keys: [n.key('Night report')], tools: TOOLS }); n.ticks.ended('sess-1', t); await n.rest();
  ok(same(n.state().sessionConfigs, {}) && n.lines.length === 1 && /1 channel account\(s\), 1 automation key\(s\), 1 choice of tools ticked for it are given to nobody/.test(n.lines[0]) && !/Night report|fake-poll/.test(n.lines[0]), 'it ends before it has shown an id: there is nobody to offer it to; the journal says how many of each kind, never a name', n.lines);
  const g = await hub('goes-on'), w = g.open('sess-1', { channels: [FEED], backend: 'claude' }), first = g.shows(w, untimed()); g.ticks.wentOn('sess-1', w, first); const next = g.shows(w, untimed()); w._begunId = next; await g.settle();
  ok(same(((g.state().sessionConfigs['claude:' + first] || {}).offered || []).map((x) => x.why), ['went-on']) && !g.has(next).account, 'its terminal goes on with another conversation before that: offered to the one it was ticked for; the next one is not given it by that debt');
  // a paired machine's terminal opens a new program: the thread before it is let go (src/server/boot-restore.js letGoThread), and what was not given yet stays with that one
  const p = await hub('new-program'), v = p.open('sess-1', { channels: [FEED], shows: here() }), old = v.backendSessionId; p.laid.channel.shut = true; await p.settle(); OPS.provide({ ticks: p.ticks }); OPS.ticksLeft('sess-1', v, old); p.laid.channel.shut = false; const then = p.shows(v, here()); await p.settle();
  ok(same(p.why(old), ['channel went-on']) && !p.has(then).account && /require\('\.\/conversation-ops\.js'\)\.ticksLeft\?\.\(id, s, threadId\);/.test(read('src/server/boot-restore.js')), 'a terminal of a paired machine opens a new program before that: the same', { why: p.why(old), has: p.has(then) });
  // THE HUB'S OWN ENDS CALL IT: a run whose end is noted, and one that a start of the hub finds dead
  const NOTES = read(OPSF); ok(/noteTicks\(id, session, stands\);\n  noteOwed\(activeSessions, id, session, \{ stands \}\);/.test(NOTES) && /D\(\)\.ticks\?\.wentOn\(id, s, cid\);/.test(NOTES) && /if \(ticked\) OPS\.noteTicks\(id, s, o\.stands\);/.test(read('src/server/boot-restore.js')), 'every end of a run is told to the payer, one that a start of the hub finds dead too');
}

console.log('— ⑧ A RESTART OF THE PROGRAM GOES ON WITH IT');
{
  /** its window ended before its beginning was known; the conversation is started again by its id, in a window that opened later. `since` = what a person did in between */
  const again = async (tag, { since = null, PAYER = PAY, GOES = null } = {}) => {
    const h = await hub(tag, { PAYER, WIRE: PAY }), s = h.open('sess-1', { channels: [FEED] }), c = h.shows(s, here()), owes = JSON.parse(J(MEMBER.startCarried({ ...s, _ticked: s._ticked }))); h.ticks.ended('sess-1', s); h.active.delete('sess-1'); await h.settle(); const between = h.why(c); if (since) await since(h, c);
    OPS.provide({ ticks: h.ticks }); const on = OPS.stillOwed('codex:' + c, owes), t = { ...s, sockName: 'cw-sess-2', createdAt: Date.now(), _ticked: null, _begunNot: { id: c, is: 'older', why: 'resume' }, ...(on ? MEMBER.startGoesOn(on) : {}) }; h.active.set('sess-2', t); const word = LOCK.begunWord(t); await h.settle(); return { between, on: !!on, has: h.has(c).account, why: h.why(c), word };
  };
  const on = await again('goes-on-again'); ok(same(on, { between: ['channel ended'], on: true, has: true, why: [], word: 'own' }), 'the start it goes on with began that conversation, by that start\'s own times: given, and offered no more', on);
  const letGo = (h, c) => h.ticks.act({ key: 'codex:' + c, cid: c, kind: 'channel', tid: FEED, act: 'no' }), no = await again('let-go', { since: letGo }), red = await again('let-go-red', { since: letGo, PAYER: overRule("const list = offeredBack(offered).filter((x) => x.why === 'ended'), rows = ((tickedBack(ticked) || {}).rows || []).filter((r) => list.some((x) => same(x, r)))", "const rows = ((tickedBack(ticked) || {}).rows || [])", 'owed-whatever') });
  ok(same([no.on, no.has, no.why], [false, false, []]) && red.has === true, 'a person let it go in between: it is not owed again (RED, by its record alone: given over their No)', { no, red });
  const given = await again('given-between', { since: async (h, c) => { await h.ticks.act({ key: 'codex:' + c, cid: c, kind: 'channel', tid: FEED, act: 'give' }); await h.channels.setGrain(FEED, { kind: 'account' }, { access: [] }, { by: 'user' }); await h.rest(); } }); ok(same([given.on, given.has], [false, false]), '…or gave it and took it back: the same', given);
}

console.log('— ⑨ A PERSON\'S GIVE AND NO, AND NOBODY ELSE\'S');
{
  const h = await hub('presses'), k = h.key('Night report'), s = h.open('sess-1', { channels: [FEED], keys: [k], tools: TOOLS, shows: before() }), c = s.backendSessionId, key = 'codex:' + c; await h.settle();
  const routes = {}, mu = MU.create({ activeSessions: h.active, sessionKeyOf: (x, id) => { const i = LOCK.addressableId(x); return i ? `${x.backend}:${i}` : 'webui:' + id; }, addressableId: LOCK.addressableId, storedRow: (x) => (x === key ? { backend: 'codex', backendSessionId: c, cwd: '/tmp' } : null), groupsOf: () => [], ticks: h.ticks });
  mu.mount({ get: (p, fn) => { routes['GET ' + p] = fn; }, post: (p, fn) => { routes['POST ' + p] = fn; } }, { personVerdict: VAULTR.personVerdict });
  const press = (body, headers = { host: 'here.example.test', 'sec-fetch-site': 'same-origin' }) => new Promise((resolve) => { let code = 200; const res = { status: (n) => { code = n; return res; }, json: (o) => resolve({ http: code, ...o }) }; routes['POST /api/may-use/ticked']({ headers, body, query: {}, get: (n) => headers[String(n).toLowerCase()] }, res); });
  const view = async (o) => { const r = await mu.viewFor(key, o); return r.ticked ? [...r.ticked.owed, ...r.ticked.offered].map((x) => `${x.kind} ${x.why || x.waits}${x.on ? ' in force' : ''}`) : null; };
  ok(same(await view({ webuiId: 'sess-1' }), ['channel older', 'key older', 'tools older in force']), 'the answer to «What it may use» carries them, with why, and whether the tools are in force', await view({ webuiId: 'sess-1' }));
  const bearer = await press({ key, webuiId: 'sess-1', kind: 'channel', id: FEED, act: 'give' }, { authorization: 'Bearer vsst_x' }); ok(bearer.http === 403 && bearer.code === 'human_only' && !h.has(c).account, 'an agent\'s press is refused, and gives nothing', bearer);
  const one = await press({ key, webuiId: 'sess-1', kind: 'channel', id: FEED, act: 'give' }), two = await press({ key, webuiId: 'sess-1', kind: 'tools', id: 'tools', act: 'give' }), three = await press({ key, webuiId: 'sess-1', kind: 'key', id: k, act: 'no' }); await h.rest();
  ok(same([one.http, two.http, three.http], [200, 200, 200]) && same(h.has(c, k), { account: true, key: false, tools: TOOLS }) && same(h.offered(c), []) && same(three.ticked, { owed: [], offered: [] }), 'Give gives the one it stands beside, by its own store; No lets it go. Neither is offered any more', { one, two, three, has: h.has(c, k) });
  const late = await press({ key, webuiId: 'sess-1', kind: 'key', id: k, act: 'give' }), odd = await press({ key, webuiId: 'sess-1', kind: 'key', id: k, act: 'all' }), empty = await press({ key }); ok(late.http === 409 && !h.has(c, k).key && odd.http === 400 && empty.http === 400, 'a press on one that is not there any more gives nothing, whichever page it stands on still', { late, odd, empty });
  // a stopped conversation has them too, and an owed one can be let go before its conversation is known
  const g = await hub('presses-owed'), kg = g.key('Night report'), t = g.open('sess-1', { channels: [FEED], keys: [kg] }), act = (what, x = {}) => g.ticks.act({ id: 'sess-1', s: t, key: '', cid: '', kind: 'channel', tid: FEED, act: what, ...x });
  const early = await act('give'), gone = await act('no'); await g.rest(); const cid = g.shows(t, here()); await g.settle(); ok(early.code === 'no_id' && gone.ok === true && same(g.has(cid, kg), { account: false, key: true, tools: null }), 'let go while its window has no id yet: it is not given at the id, and the one beside it is', { early, gone });
  h.active.delete('sess-1'); h.ticks.ended('x', { ...s, _ticked: { rows: [{ kind: 'channel', id: 'fake', name: 'Harbour', state: 'owed', tries: 0 }] }, sockName: 'cw-x' }); await h.rest(); ok(same(await view({}), ['channel older']), 'on the stopped conversation the answer carries what is offered with it', await view({}));
  // «left out» is a person's word: the start does not go over it, that person's own press does
  const l = await hub('press-over'), w = l.open('sess-1', { channels: [FEED], backend: 'claude' }), lc = l.shows(w, untimed()); await l.channels.setGrain(FEED, { kind: 'account' }, { access: [{ principal: { kind: 'everyone', id: '*' }, authority: 'draft' }], except: [{ kind: 'conversation', key: lc }] }, { by: 'user' });
  const starts = await l.channels.giveAccount(FEED, lc, { by: 'start' }), person = await l.channels.giveAccount(FEED, lc, { by: 'user', over: true }); ok(starts.code === 'left_out' && person.ok === true && l.has(lc).account, 'left out of the account: the start\'s giving is refused there, a person\'s own Give is taken', { starts, person });
}

console.log('— ⑩ WHAT IS OFFERED IS THE HUB\'S WORD');
{
  const offer = { kind: 'channel', id: FEED, name: 'Harbour', why: 'older', at: 5 }, before1 = { 'codex:a': { model: 'm', offered: [offer] } }, page = (now, K = STATED) => K.handsKept({ sessionConfigs: before1 }, { sessionConfigs: now }).sessionConfigs, KEPT = MC.load('src/stated-picks.js', anchored(read('src/stated-picks.js'), "if (c === was[k] || JSON.stringify(((c && typeof c === 'object' && c) || {}).offered) === JSON.stringify(had)) continue;", 'continue;', 'pages-word'), 'pages-word');
  const lost = page({ 'codex:a': { model: 'n' } }), added = page({ 'codex:a': { model: 'm', offered: [offer] }, 'codex:b': { offered: [{ ...offer, id: 'other' }] } }), row = page({}), red = page({ 'codex:a': { model: 'n' } }, KEPT);
  ok(same(lost['codex:a'], { model: 'n', offered: [offer] }) && !('offered' in (added['codex:b'] || {})) && same(row['codex:a'], { offered: [offer] }) && !red['codex:a'].offered, 'a page that saves other settings takes none of it away and writes none (RED: a page that never heard of it erases it)', { lost, added, row });
  const goes = STATED.savedInto({ sessionConfigs: { 'codex:a': { model: 'm', offered: [offer] } } }, 'codex:a', 'codex:b', { settingsOnly: true }); ok(same(goes.state.sessionConfigs['codex:b'], { model: 'm' }), 'a terminal\'s next conversation takes how the one before it ran, and not what is offered to that one', goes.state.sessionConfigs);
  const twice = T.offeredAfter([offer], { add: [{ ...offer, why: 'ended', at: 9 }] }), many = T.offeredAfter(Array.from({ length: 64 }, (_, i) => ({ ...offer, id: 'a' + i })), { add: [offer] }); ok(twice.length === 1 && twice[0].why === 'ended' && many.length === T.OFFERED_MAX && T.offeredAfter([offer], { drop: [{ kind: 'key', id: FEED }] }) === null, 'one row for one thing, by the later word; at most sixty-four; nothing written where nothing changed');
  ok(same(T.tickedBack({ rows: [{ kind: 'channel', id: 'a', state: 'given' }, { kind: 'channel', id: 'a' }, { kind: 'room', id: 'b' }, { kind: 'key', id: 'has space' }, { kind: 'tools', id: 'tools' }, null] }), { rows: [{ kind: 'channel', id: 'a', name: '', state: 'owed', tries: 0 }] }) && T.tickedBack({ rows: 'x' }) === null && T.tickedBack(null) === null, 'a record is read strictly: a row of another shape is none');
}

console.log('— ⑪ WHAT A PAGE SAYS AND DOES');
{
  const UI = await import('../src/lib/start-ticks-ui.js'), { default: ZH } = await import('../src/lib/i18n-zh.js'), { default: JA } = await import('../src/lib/i18n-ja.js');
  const words = [...T.WHYS.map((why) => UI.tickWords({ kind: 'channel', id: 'a', name: 'Harbour', why })), ...['start', 'unread', 'again'].map((waits) => UI.tickWords({ kind: 'key', id: 'k', name: 'Night report', waits }))];
  ok(new Set(words).size === words.length && words.every((w) => /“(Harbour|Night report)”/.test(w)), 'each reason and each wait has a sentence of its own, with the name', words);
  const tools = [UI.tickWords({ kind: 'tools', id: 'tools', waits: 'start' }), UI.tickWords({ kind: 'tools', id: 'tools', why: 'older', on: true }), UI.tickWords({ kind: 'tools', id: 'tools', why: 'ended' })]; ok(new Set(tools).size === 3 && /in force while its program runs\. They are not kept/.test(tools[1]) && !/in force/.test(tools[2]), 'the tools say what is true of them: in force and kept later, in force and not kept, or not kept', tools);
  const html = UI.ticksHtml({ owed: [{ kind: 'channel', id: 'a"b', name: '<b>x</b>', waits: 'start' }], offered: [{ kind: 'key', id: 'k', name: 'Night report', why: 'older' }, { kind: 'key', id: 'g', name: 'Gone', why: 'gone' }] }), acts = [...html.matchAll(/data-tick-act="(\w+)" data-kind="(\w+)" data-id="([^"]*)"/g)].map((m) => m.slice(1).join(' '));
  ok(!html.includes('<b>x') && same(acts, ['no channel a&quot;b', 'give key k', 'no key k', 'no key g']), 'an owed one can be let go; an offered one given or let go; one that is gone has nothing to give. A name is text, never markup', acts);
  ok(UI.ticksHtml(null) === '' && UI.ticksHtml({ owed: [], offered: [] }) === '' && /data-ticks-unread/.test(UI.ticksHtml({ owed: [], offered: [], unread: true })), 'nothing to say: nothing drawn; a list that cannot be read is said');
  const line = UI.offeredLine({ offered: [{ kind: 'channel', id: 'a', why: 'older' }, { kind: 'tools', id: 'tools', pick: TOOLS, why: 'older' }] }); ok(line && /2/.test(line.text) && line.add.length > 0 && UI.offeredLine({ model: 'm' }) === null && UI.offeredLine(null) === null, 'its row of the list: one line with how many, and the press that opens the place; none where nothing is offered', line);
  const said = [read('src/lib/start-ticks-ui.js'), read(RULE)].flatMap((src) => [...src.matchAll(/(?:\bt|i18nKey)\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"))), missing = said.filter((k) => !ZH[k] || !JA[k]); ok(said.length > 25 && same(missing, []), 'every sentence in Chinese and Japanese too', missing);
  // THE PAGE KEEPS NONE OF IT FOR LATER
  const app = read('src/lib/app.js'), life = read('src/lib/session-lifecycle.js');   // (that no page keeps a list of its own for later: scripts/test-new-session-form.mjs ④, over every page file)
  ok(/const ticked = \{ channels: \(this\._nsChannelTicks\?\.\(\) \|\| \[\]\)\.map\(\(a\) => a\.id\), keys: \(this\._nsKeyTicks\?\.\(\) \|\| \[\]\)\.map\(\(k\) => k\.id\) \};/.test(app) && /this\.createSession\(\{ \.\.\.plan\.payload, ticked, openAt \}\);/.test(app) && /\n {6}ticked: \(!resumeId && ticked\) \|\| undefined,/.test(life),
    'what was ticked goes with the create, by its ids, and with no start of an older conversation');
}
report();
