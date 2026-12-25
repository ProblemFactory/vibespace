#!/usr/bin/env node
// WHAT A PERSON TICKED IN THE NEW SESSION FORM GOES TO THE CONVERSATION THAT START BEGINS, AND TO NO OTHER (row B-604a). The channel accounts, the automation keys and the tools ticked
// there name one conversation by its id, and the id comes after the start. The hub owes them, in the session's record, and gives them once by the one word on whose conversation the window
// shows; what it does not give it offers with the conversation, with why, for a person to give or to let go.
//   ① what a create may say · ② begun here: each kind given once, beside what others have · ③ older, or nobody can tell: offered; not known yet: waits · ④ what a person did since stands
//   ⑤ the hub ended at any moment of a giving · ⑥ a store that says no, not now, or cannot be read · ⑦ the window ends, or goes on, first · ⑧ a restart of the program goes on with it
//   ⑨ a person's Give and No, and nobody else's · ⑩ what is offered is the hub's word · ⑪ what a page says and does
//   ⑫ what was ticked is the window's: each conversation its own program begins there has it, less what a person took back from any that had it · ⑬ what the form knows before the tick
//   ⑭ given means on the disk (row B-574d): what its write did not get there was not given, and nobody took it back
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

/** One hub: the three stores over a folder of its own, the payer over them, windows as a create leaves them, and a clock that a leg moves. `store` = 'channel' | 'key' laid over the real one (`shut`: it cannot be read, `fails`: it cannot be written, `during`: called once as the store has written and nobody has its answer yet) */
async function hub(tag, { PAYER = PAY, WIRE = PAYER, torn = false, writer = null, KEYS = AE } = {}) {   // `torn`: its file of the grants cannot be read · `writer`: that file is written, by this one
  const dir = path.join(ROOT, tag); fs.mkdirSync(dir, { recursive: true }); if (torn) fs.writeFileSync(path.join(dir, 'grants.json'), '{"rows": [');
  const grants = GS.create(torn || writer ? { dataDir: dir, ...(writer ? { writer } : {}) } : { memory: true }), automation = KEYS.create({ dataDir: dir, vault: VAULT, grants, verbs: { 'conversations.status': () => ({ ok: true, state: 'idle' }) } });
  const channels = CE.create({ dataDir: path.join(dir, 'channels'), env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast() { }, log: quiet, grants, serverSetting: () => undefined, liveSessions: () => [] }); ends.push(() => channels.stop()); await channels.pass(FEED, { force: true });
  const active = new Map(), records = new Map(), windows = new Map(), trace = [], lines = [], told = [], timers = [], laid = { channel: {}, key: {}, settings: {} }, flying = new Set(); let state = { sessionConfigs: {}, customNames: {} }, landed = true;
  const log = { log: (m) => lines.push(m), warn: (m) => lines.push(m) }, keyOf = (s) => { const c = LOCK.addressableId(s); return c ? `${s.backend}:${c}` : ''; };
  const savePicks = (rows) => { if (laid.settings.shut) { laid.settings.asked = rows.flatMap((x) => (x.offers ? [...x.offers.add, ...x.offers.drop] : [])).length; return null; } let n = 0; for (const { key, ...row } of rows) { const next = STATED.picksInto(state, key, row); if (next) { state = { ...state, ...next }; n++; } } return n; };
  const real = WIRE.storesOver({ automation: () => ({ ...automation, ...(laid.key.shut ? { keyStands: () => null, grant: () => ({ ok: false, code: 'automation_unread' }) } : laid.key.fails ? { grant: () => ({ ok: false, code: 'failed' }) } : {}) }),
    channels: () => ({ accountsBrief: channels.accountsBrief, accountStands: laid.channel.shut ? () => { throw Object.assign(new Error('blocked'), { code: 'store-blocked' }); } : channels.accountStands, giveAccount: laid.channel.shut ? async () => ({ ok: false, code: 'store-blocked' }) : laid.channel.fails ? async () => ({ ok: false, code: 'not_written' }) : async (...x) => { const r = await channels.giveAccount(...x), fn = laid.channel.during; laid.channel.during = null; if (fn) fn(); return r; } }),
    savePicks, configOf: (key) => { if (laid.settings.shut) throw Object.assign(new Error('held'), { code: 'store_unread' }); return state.sessionConfigs[key]; }, answering: (fn) => grants.answering(fn) });
  const fly = (p) => { const q = Promise.resolve(p).catch(() => { }).finally(() => flying.delete(q)); flying.add(q); return p; };
  const stores = Object.fromEntries(Object.entries(real).map(([k, st]) => [k, { ...st, give: (row, at) => { trace.push(`${k} is asked`); return fly(st.give(row, at)); } }]));
  const keep = async (s, ticked, id, own) => { if (own !== undefined) windows.set(s.sockName || s._webuiId, J(own)); const kept = ticked ? J(ticked) : null; records.set(s.sockName || s._webuiId, kept); trace.push(ticked ? `kept: ${ticked.rows.map((r) => `${r.kind} ${r.state}`).join(', ')}` : 'kept: nothing'); return at.keeps; };
  const payer = (K = PAYER) => K.create({ activeSessions: () => active, keyOf, stores, keepRecord: keep, saveOffers: (key, offers) => savePicks([{ key, config: {}, over: [], offers, past: true }]), offersOf: (key) => { if (laid.settings.shut) throw Object.assign(new Error('held'), { code: 'store_unread' }); return (state.sessionConfigs[key] || {}).offered; },
    keysOf: (cid) => Object.keys(state.sessionConfigs).filter((k) => k.endsWith(':' + cid)), offersLanded: async () => landed, ask: (id) => { trace.push(`asks about ${id}`); }, tell: (m) => told.push(m), timer: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, clear: (n) => { if (timers[n - 1]) timers[n - 1].fn = null; }, log });
  const at = { grants, automation, channels, active, records, windows, trace, lines, told, timers, laid, state: () => state, keeps: true, land: (on) => { landed = on; }, ticks: payer() };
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
    if (tools) s._ticked = T.withRow(s._ticked, T.toolsRow(tools)); s._ticksHere = T.hereOf(s._ticked); active.set(id, s); records.set(s.sockName, J(s._ticked)); windows.set(s.sockName, J(s._ticksHere)); return s;
  };
  at.shows = (s, cid) => { s.backendSessionId = cid; if (s.backend === 'claude') s.claudeSessionId = cid; return cid; };
  /** VibeSpace starts anew: that window by its record alone, and a payer that remembers nothing */
  at.anew = (id) => { const s = active.get(id), kept = records.get(s.sockName); at.ticks = payer(); active.set(id, { ...s, _ticked: T.tickedBack(kept ? JSON.parse(kept) : null), _ticksHere: T.hereBack(JSON.parse(windows.get(s.sockName))) }); return active.get(id); };
  /** …what conversation `c` has by now: the account, the key, the tools, and what is offered with it */
  at.has = (c, key = null) => ({ account: (channels.accountStands(FEED, c) || {}).given === true, key: key ? automation.keyStands(key, c).given : false, tools: ((state.sessionConfigs['codex:' + c] || {}).tools) || null });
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
  ok(LOCK.begunWord(s) === 'asking' && T.owes(s) && !h.has(c).account && h.trace.includes('asks about sess-1'), 'while its own machine is asked: owed, and the hub\'s one question goes on', h.trace);
  s._begunId = c; await h.settle(); ok(h.has(c).account && !T.owes(s), '…and given at the answer');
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
  const DEAF = { WIRE: cutOf(HUB, "  return store.onChange(({ door, resource, row, was, by, why = '' }) => {", "  return (() => { })(({ door, resource, row, was, by, why = '' }) => {", 'deaf'), PAYER: PAY };
  for (const kind of ['channel', 'key']) { const now = await back(`back-${kind}`, kind), red = await back(`back-${kind}-red`, kind, DEAF); ok(same(now, [false, false]) && same(red, [true, true]), `a person gives the ${kind} by hand and takes it back before the start has given it: owed no more, and not given (RED, the store is not heard: it is given over their act)`, { now, red }); }
  const PROG = cutOf(HUB, "person = /^user\\b/.test(String(by)) && why !== 'not-landed';", 'person = true;', 'anybodys-act'), notMine = async (tag, WIRE) => { const h = await hub(tag, { WIRE, PAYER: PAY }), s = h.open('sess-1', { channels: [FEED], backend: 'claude' }), c = h.shows(s, untimed()); for (const access of [[{ principal: { kind: 'agent', id: c }, authority: 'draft' }], []]) await h.channels.setGrain(FEED, { kind: 'account' }, { access }, { by: 'sweep' }); await h.rest(); return T.owes(s); };
  ok(await notMine('swept', PAY) === true && await notMine('swept-red', PROG) === false, 'what the hub itself moves in that list is no person\'s word: it stays owed (RED: every change ends it)');
  // left out of it before the start could give it
  const h = await hub('left-out'), s = h.open('sess-1', { channels: [FEED], backend: 'claude' }), c = h.shows(s, untimed()), out = await h.channels.setGrain(FEED, { kind: 'account' }, { access: [{ principal: { kind: 'everyone', id: '*' }, authority: 'draft' }], except: [{ kind: 'conversation', key: c }] }, { by: 'user' });
  if (!out.ok) throw new Error(`NOT FORMED: it is left out (${J(out).slice(0, 200)})`);
  await h.rest(); s._begunId = c; await h.settle(); ok(!h.has(c).account && !T.owes(s), 'a person leaves it out of the account meanwhile: not given', { has: h.has(c), owed: s._ticked });
  // its agent asks for the key by itself meanwhile: allowed once is no giving, and what was ticked stands; refused is a word against it
  const asked = async (tag, answer, { shows = null, PAYER = PAY, WIRE = PAY } = {}) => {
    const h1 = await hub(tag, { PAYER, WIRE }), k1 = h1.key('Night report'), s1 = h1.open('sess-1', { keys: [k1], backend: 'claude', ...(shows ? { shows: untimed(), not: shows } : {}) }), c1 = shows ? s1.claudeSessionId : h1.shows(s1, untimed()); await h1.settle();
    const use = h1.automation.use({ caller: { conversationId: c1, sessionKey: 'claude:' + c1, name: 'Worker', groups: [], live: true }, verb: 'conversations.status', args: { target: c1 }, want: k1 }); await h1.rest(); const q = [...h1.automation._asks.keys()][0]; if (!q) throw new Error(`NOT FORMED: its use of the key is asked (${J(await Promise.race([use, null]))})`);
    h1.automation.answer(q, { answer, answeredBy: 'user' }); await use; await h1.rest(); const owes = T.owes(s1), offered = ((h1.state().sessionConfigs['claude:' + c1] || {}).offered || []).map((x) => x.why); if (!shows) { s1._begunId = c1; await h1.settle(); } return [owes, offered, h1.has(c1, k1).key];
  };
  const OLDER = { is: 'older', why: 'before' }, onceRed = cutOf(HUB, "if (await has(r, { cid, key: '' }) !== true) return;", '', 'a-row-is-a-giving'), once = [await asked('once', 'once'), await asked('once-offered', 'once', { shows: OLDER })], onceReds = [await asked('once-red', 'once', { PAYER: onceRed }), await asked('once-offered-red', 'once', { shows: OLDER, PAYER: onceRed })];
  ok(same(once, [[true, [], true], [false, ['older'], false]]), 'a person allows its agent the key once: what was ticked is owed or offered as before, and the one that began there has it for good', once); ok(same(onceReds, [[false, [], false], [false, [], false]]), 'RED (any row of it is a giving): neither owed nor offered any more, and nobody has it', onceReds);
  const denied = await asked('denied', 'deny'), deniedRed = await asked('denied-red', 'deny', { WIRE: cutOf(HUB, '(is.left || is.denied) && !over', 'is.left && !over', 'over-a-no') }); ok(same(denied, [true, [], false]) && deniedRed[2] === true, 'a person refuses it the key: what was ticked before is not given over that No (RED: it is)', { denied, deniedRed });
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
  // …and as long as they cannot, each pass asks for the same few changes, not for more of them
  const grows = async (tag, o = {}) => { const g = await hub(tag, o), w = g.open('sess-1', { channels: [FEED], shows: before() }), c = w.backendSessionId; g.laid.settings.shut = true; await g.settle(); const gone = await g.ticks.act({ id: 'sess-1', s: w, key: 'codex:' + c, cid: c, kind: 'channel', tid: FEED, act: 'no' }); for (let i = 0; i < 8; i++) await g.settle(); return [gone.ok, g.laid.settings.asked]; };
  const few = await grows('few'), many = await grows('few-red', { PAYER: cutOf(HUB, 'not(was.drop, [...add, ...drop])', 'not(was.drop, add)', 'grows'), WIRE: PAY }); ok(same(few, [true, 1]) && many[1] > 100, 'let go while the settings cannot be written: every pass asks for that one change again (RED: the list doubles with each)', { few, many });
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
  // a paired machine's terminal opens a new program: the thread before it is let go (src/server/boot-restore.js letGoThread), and what was not given yet is offered with that one; the next is owed it anew (⑫)
  const opens = async (tag, o = {}) => { const p = await hub(tag, o), v = p.open('sess-1', { channels: [FEED], shows: here() }), old = v.backendSessionId; p.laid.channel.shut = true; await p.settle(); OPS.provide({ ticks: p.ticks }); OPS.ticksLeft('sess-1', v, old); p.laid.channel.shut = false; const then = p.shows(v, here()); await p.settle(); return { p, old, then }; };
  const { p, old, then } = await opens('new-program'), late = await opens('new-program-red', { PAYER: cutOf(HUB, 'if (c.timer) { clear(c.timer); c.timer = null; } c.held = [];', '', 'waits-on'), WIRE: PAY });
  ok(!late.p.has(late.then).account && late.p.ticks.shown({ s: late.p.active.get('sess-1') }).owed.length === 1, 'RED (the wait of the one before stands): the next one has it only once that wait is over');
  ok(same(p.why(old), ['channel went-on']) && !p.has(old).account && p.has(then).account && /require\('\.\/conversation-ops\.js'\)\.ticksLeft\(id, s, threadId\);/.test(read('src/server/boot-restore.js')), 'a terminal of a paired machine opens a new program before that: offered to the one it was ticked for, and the one that program begins has it', { why: p.why(old), has: p.has(then) });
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
console.log('— ⑫ WHAT WAS TICKED IS THE WINDOW\'S');
{
  const RUNS = (h, O) => O.opsOver(() => ({ activeSessions: h.active, getSessionKey: () => null, savePicks: () => 0, ticks: h.ticks }));
  /** a Claude terminal with both ticked, its first conversation begun and spoken to; and its program begins another there, as window-standing carries it out (letGo, then adopt), spoken to or not */
  const window1 = async (tag, o = {}, more = {}) => { const h = await hub(tag, o), k = h.key('Night report'), s = h.open('sess-1', { channels: [FEED], keys: [k], backend: 'claude', ...more }), a = h.shows(s, untimed()); if (more.brought) s._begunNot = { id: a, is: 'older', why: 'before' }; else s._begunId = a; await h.settle(); return { h, k, s, a, got: (c) => { const x = h.has(c, k); return [x.account, x.key]; } }; };
  const begins = async (w, { O = OPS, spoken = true } = {}) => quietly(async () => { const { h, s } = w, ops = RUNS(h, O), was = s.claudeSessionId, c = untimed(); if (s._nextWaits) ops.ticksOf(s); else ops.owedLeft('sess-1', s, was); s._letGoThreads = [...(s._letGoThreads || []), was]; s.claudeSessionId = s.backendSessionId = null; ops.beginsHere(s, c); await h.settle(); if (spoken) { ops.firstPrompt('sess-1', s); await h.rest(); } return c; });
  const takes = (w, c) => w.h.channels.setGrain(FEED, { kind: 'account' }, { access: w.h.grants.rowsFor('channel-reach', `account:${FEED}`).flatMap((r) => r.to).filter((e) => e.kind === 'conversation' && e.key !== c).map((e) => ({ principal: { kind: 'agent', id: e.key }, authority: 'draft' })) }, { by: 'user' }).then((r) => { if (!r.ok) throw new Error(`NOT FORMED: it is taken back (${J(r).slice(0, 200)})`); return w.h.rest(); });
  const offers = (w, c) => ((w.h.state().sessionConfigs['claude:' + c] || {}).offered || []).map((x) => `${x.kind} ${x.why}`);

  const w = await window1('window'), silent = await begins(w, { spoken: false }), before1 = [w.got(silent), T.owes(w.s)], b = await begins(w), c = await begins(w);
  ok(same(w.got(w.a), [true, true]) && same(before1, [[false, false], true]) && same(w.got(silent), [false, false]) && same(offers(w, silent), []), 'the next conversation its program begins there is owed it, and has it from its first prompt on: one nobody spoke to has nothing, and is offered nothing', { before1, offers: offers(w, silent) });
  ok(same([w.got(b), w.got(c)], [[true, true], [true, true]]) && !T.owes(w.s) && w.h.records.get('cw-sess-1') === null && same(T.hereRow(w.s._ticksHere, { kind: 'key', id: w.k }).had, [w.a, b, c]), 'each one spoken to has both, and the window knows which have it by the tick', { b: w.got(b), c: w.got(c), here: w.s._ticksHere });
  const n = await window1('window-red'), none = await begins(n, { O: cutOf(OPSF, '...(ticks && !first ? { ticked: ticks.owesNext(s) } : {})', '', 'owed-once') }); ok(same(n.got(none), [false, false]), 'RED (owed once, to the first): the next one has neither', n.got(none));

  // THE NEXT ONE BEGINS AND IS SPOKEN TO AS THE ACCOUNT IS GIVEN TO THE ONE BEFORE IT (the store has written, its answer is on the way)
  const amid = async (tag, PAYER = PAY) => {
    const h = await hub(tag, { PAYER, WIRE: PAY }), k = h.key('Night report'), s = h.open('sess-1', { channels: [FEED], keys: [k], backend: 'claude' }), a = h.shows(s, untimed()), b = untimed(), ops = RUNS(h, OPS), got = (c) => { const x = h.has(c, k); return [x.account, x.key]; }; s._begunId = a; let met = false;
    h.laid.channel.during = () => { met = true; ops.owedLeft('sess-1', s, a); s._letGoThreads = [a]; s.claudeSessionId = s.backendSessionId = null; ops.beginsHere(s, b); ops.firstPrompt('sess-1', s); };
    await quietly(() => h.settle()); return { met, one: got(a), offered: offers({ h }, a), next: got(b), owes: T.owes(s) };
  };
  const amidst = await amid('amid'), struck = await amid('amid-struck', cutOf(HUB, 'if (addressableId(s) !== cid) { if (v.done) {', 'if (false) { if (v.done) {', 'struck-for-the-next')), passed = await amid('amid-passed', cutOf(HUB, 'if (addressableId(s) !== cid) { settle(); return; }', '', 'passed-over'));
  ok(same(amidst, { met: true, one: [true, false], offered: ['key went-on'], next: [true, true], owes: false }), 'the next one begins and is spoken to while the account is being given to the one before it: that one has the account and is offered the key, the next one has both', amidst);
  ok(struck.met && struck.next[0] === false && passed.met && same(passed.next, [false, false]), 'RED, each by itself: what the one before was given counts for the next one too, which has no account; the next one, passed over meanwhile, has nothing', { struck, passed });

  // ① + ② TAKEN BACK FROM ONE THAT HAS IT: no next one gets it, whichever runs there by then, and also where a person gives it to that one again
  const away = async (tag, { from = 'a', again = false, o = {} } = {}) => { const x = await window1(tag, o), y = from === 'before' ? await begins(x) : null; await takes(x, x.a); if (again) { await x.h.channels.giveAccount(FEED, x.a, { by: 'user' }); await x.h.rest(); } const z = await begins(x); return { one: x.got(x.a), running: y && x.got(y), next: x.got(z) }; };
  const HEARS = cutOf(HUB, 'if (taken && w && (had || its)) { quiet(leaves(id, s, r)); continue; }', '', 'takes-unheard'), ASKS = cutOf(HUB, 'is = await has(r, a), list', 'is = true, list', 'takes-unasked'), DEAF = cutOf(HUB, '  return store.onChange((', '  return (() => { })((', 'deaf-window');
  const back = await away('back-a'), left = await away('back-left', { from: 'before' }), twice = await away('back-twice', { again: true }), missed = await away('back-missed', { o: { WIRE: DEAF, PAYER: PAY } });
  ok(same([back.one, back.next], [[false, true], [false, true]]), 'a person takes the account back from the one that runs there: the next one has the key and not the account', back);
  ok(same(left, { one: [false, true], running: [true, true], next: [false, true] }), '…from one the terminal went on from: the one that runs now keeps its own, and none after it gets it', left);
  ok(same([twice.one, twice.next], [[true, true], [false, true]]), '…and gives it to that one again by hand: that is that conversation\'s own, and the window\'s is gone for good', twice);
  ok(same(missed.next, [false, true]), '…while nobody here listened: every one that had it is asked before the next is given it', missed);
  const red2 = await away('back-twice-red', { again: true, o: { PAYER: HEARS, WIRE: PAY } }), red3 = await away('back-missed-red', { o: { WIRE: DEAF, PAYER: ASKS } }); ok(red2.next[0] === true && red3.next[0] === true, 'RED, each half alone: what is only asked forgets a taking back that was undone, what is only heard misses one', { red2, red3 });

  // ③ THE LIST CANNOT BE READ: owed, and given at the read, by what stands then
  const shut = async (tag, { since = false, o = {} } = {}) => { const x = await window1(tag, o); x.h.laid.channel.shut = true; const y = await begins(x), then = x.got.bind(null, y), word = x.h.ticks.shown({ s: x.s }).owed.map((r) => `${r.kind} ${r.waits}`), waits = await x.h.tick(); if (since) await takes(x, x.a); x.h.laid.channel.shut = false; const held = T.owes(x.s); await x.h.tick(); return [word, waits, held, then()]; };
  const read1 = await shut('window-shut'), read2 = await shut('window-shut-taken', { since: true }), red4 = await shut('window-shut-red', { o: { PAYER: cutOf(HUB, 'const ours = there === null ? null : await standsHere(s, r0),', 'const ours = there === null ? false : await standsHere(s, r0),', 'unread-is-no'), WIRE: PAY } });
  ok(same(read1, [['channel unread'], T.HELD_MS, true, [true, true]]), 'the account\'s list cannot be read as the next one is spoken to: nothing is given, the row says so, and it has it once the list can be read', read1); ok(same(read2, [['channel unread'], T.HELD_MS, false, [false, true]]), 'taken back from the one before in the meantime: not given', read2);
  ok(same(red4[3], [false, true]), 'RED (not read, taken for taken back): it never gets it', red4);

  // …the file of the grants itself, torn: a start of the hub reads no row, and no row is no word that somebody took it back
  const unread = async (tag, WIRE = PAY) => { const h = await hub(tag, { PAYER: PAY, WIRE, torn: true }), a = untimed(), s = h.open('sess-1', { channels: [FEED], backend: 'claude' }), b = h.shows(s, untimed()), r = { kind: 'channel', id: FEED }; s._ticksHere = T.hereHad(s._ticksHere, r, a); s._letGoThreads = [a]; s._begunId = b; await h.settle(); return [h.channels.accountStands(FEED, a), (await h.channels.giveAccount(FEED, b)).code, h.ticks.shown({ s }).owed.map((x) => x.waits), !!T.hereRow(s._ticksHere, r)]; };
  const tornNow = await unread('window-torn'), CH = 'const is = stands(row.id, cid); return ', tornRed = await unread('window-torn-red', MC.load(HUB, anchored(anchored(read(HUB), 'if (!a || !a.given) return a ? false : null;', 'if (!a || !a.given) return false;', 'unread-is-not-given'), CH + 'is ? is.left : null;', CH + '!!(is && is.left);', 'unread-is-not-left-out'), 'unread-is-not-given'));
  ok(same(tornNow, [null, 'store_unreadable', ['unread'], true]), 'the file of the grants is torn: whether it stands there is not known, nothing is written, the next one is owed it still and the window keeps it', tornNow); ok(same(tornRed.slice(2), [[], false]), 'RED (not known, taken for not there): the window has lost it, by nobody\'s act', tornRed);

  // ④ ONE THAT DID NOT BEGIN THERE, AND A BRANCH OF ONE THAT IS LEFT OUT
  const paired = async (tag, shows, o = {}, not = null) => { const h = await hub(tag, o), s = h.open('sess-1', { channels: [FEED], shows: here() }), a = s.backendSessionId; await h.settle(); s._letGoThreads = [a]; s.backendSessionId = null; OPS.provide({ ticks: h.ticks }); OPS.ticksLeft('sess-1', s, a); const x = h.shows(s, shows); s._begunNot = not && { id: x, ...not }; await h.settle(); const mid = [h.has(x).account, h.why(x)]; s._letGoThreads = [a, x]; s.backendSessionId = null; s._begunNot = null; OPS.ticksLeft('sess-1', s, x); const y = h.shows(s, here()); await h.settle(); return [...mid, h.has(y).account]; };
  const older = await paired('older-there', before()), dark = await paired('cannot-there', here(), {}, { is: 'cannot', why: 'no-birth' }), red5 = await paired('older-there-red', before(), { PAYER: cutOf(HUB, "if (word === 'older' && next(s)) { unspoken(s); keep(id, s); } else offer(", 'offer(', 'older-offered'), WIRE: PAY });
  ok(same(older, [false, [], true]) && same(dark, [false, ['channel cannot'], true]), 'an older conversation brought back where another began has nothing by the tick, and nothing is offered with it; one that nobody can tell is offered it; the next one begun there has it', { older, dark }); ok(same(red5[1], ['channel older']), 'RED: the older one is offered what nobody ticked for it', red5);
  /** an older one brought back where another began (`first`: in place of any, so it was offered both), left out of the account by a person, and a branch made of it there */
  const branch = async (tag, { first = false, ...o } = {}) => { const w2 = await window1(tag, o, { brought: first }), { h, s, k, a } = w2, ops = RUNS(h, OPS), c2 = untimed(); let x = a;
    if (!first) { await quietly(async () => { ops.owedLeft('sess-1', s, a); s._letGoThreads = [a]; x = h.shows(s, untimed()); s._begunId = null; s._begunNot = { id: x, is: 'older', why: 'before' }; await h.settle(); }); if (!same(w2.got(a), [true, true]) || !same(w2.got(x), [false, false]) || offers(w2, x).length) throw new Error(`NOT FORMED: the first has both, the older one nothing (${J([w2.got(a), w2.got(x), offers(w2, x)])})`); }
    const out = await h.channels.setGrain(FEED, { kind: 'account' }, { access: [{ principal: { kind: 'everyone', id: '*' }, authority: 'draft' }, ...(first ? [] : [{ principal: { kind: 'agent', id: a }, authority: 'draft' }])], except: [{ kind: 'conversation', key: x }] }, { by: 'user' }); if (!out.ok) throw new Error(`NOT FORMED: the older one is left out (${J(out).slice(0, 200)})`); await h.rest();
    return quietly(async () => { s._letGoThreads = [...(s._letGoThreads || []), x]; s._begunNot = null; s.claudeSessionId = s.backendSessionId = null; const al = h.grants.leaveOutAlong(x, c2); if (!al.ok) throw new Error(`NOT FORMED: the branch is left out too (${J(al)})`); ops.beginsHere(s, c2); ops.firstPrompt('sess-1', s); await h.rest(); return [h.has(c2, k).account, h.has(c2, k).key, offers(w2, c2), !!T.hereRow(s._ticksHere, { kind: 'channel', id: FEED })]; }); };
  const strict = await branch('branch-out'), offeredFirst = await branch('branch-out-offered', { first: true }), red6 = await branch('branch-out-red', { PAYER: cutOf(HUB, "const at = (s, by = 'start') => ({ cid: addressableId(s), key: keyOf(s), by });", "const at = (s, by = 'start') => ({ cid: addressableId(s), key: keyOf(s), by, over: true });", 'over-the-except'), WIRE: PAY });
  ok(same(strict, [false, true, [], true]), 'a branch begun there of an older one that a person left out of the account: left out too, not given it, and nothing offered; it has the key', strict); ok(same(offeredFirst, [false, true, [], false]), '…where that older one was offered both: that is a word about the tick, and the window gives the account to none any more', offeredFirst); ok(red6[0] === true, 'RED (given over it): the branch has what its source is left out of', red6);

  // A PERSON'S No, WHAT NOBODY TOOK BACK, AND WHAT IS NOT THERE ANY MORE
  const no = await window1('window-no'); no.h.laid.channel.fails = true; const d = await begins(no); for (let i = 0; i < 4; i++) await no.h.tick(); const said = offers(no, d); no.h.laid.channel.fails = false; const pressed = await no.h.ticks.act({ id: 'sess-1', s: no.s, key: 'claude:' + d, cid: d, kind: 'channel', tid: FEED, act: 'no' }), e = await begins(no);
  ok(same(said, ['channel failed']) && pressed.ok && same([no.got(d), no.got(e)], [[false, true], [false, true]]), 'one that could not be saved is offered with that conversation; a No there is a word about the tick: no next one gets it', { said, d: no.got(d), e: no.got(e) });
  const clears = async (tag, WIRE = PAY) => { const x = await window1(tag, { WIRE, PAYER: PAY }), y = await begins(x), gone = x.h.automation.pruneEnded(x.k, new Set([`session:${y}`])); await x.h.rest(); if (!gone.ok || gone.removed.length !== 1) throw new Error(`NOT FORMED: the ended one's grant is cleared away (${J(gone)})`); const z = await begins(x); return [x.got(x.a)[1], x.got(z)[1]]; };
  const swept = await clears('window-pruned'), red7 = await clears('window-pruned-red', cutOf(HUB, "person = /^user\\b/.test(String(by)) && why !== 'not-landed';", 'person = true;', 'anybody-takes')); ok(same(swept, [false, true]) && same(red7, [false, false]), 'the key\'s ended grants are cleared away: nobody took it back, so the next one has it (RED: every removal is a taking back)', { swept, red7 });
  const rev = await window1('window-revoked'); rev.h.automation.revoke(rev.k, { by: 'user' }); await rev.h.rest(); const f = await begins(rev); ok(same(rev.got(f), [true, false]) && same(offers(rev, f), []) && !T.hereRow(rev.s._ticksHere, { kind: 'key', id: rev.k }), 'the key is revoked: it leaves the window, and nothing is offered in its place', { got: rev.got(f), offers: offers(rev, f) });
  const tl = await hub('window-tools'), ts = tl.open('sess-1', { channels: [FEED], tools: TOOLS, shows: here() }); await tl.settle(); ok(same(T.nextOf(ts._ticksHere).rows.map((r) => r.kind), ['channel']) && same(tl.has(ts.backendSessionId).tools, TOOLS), 'the tools are spent with the first that has them: a next one takes how the one before it is saved to run, narrowed or cleared as that is by then', ts._ticksHere);

  // A RESTART IS THE SAME WINDOW, whichever road it takes: the hub's note of the run, the kept record, a window that was nobody; and the hub started again
  const RC = require('../src/resume-continuity.js'), WS = require('../src/window-standing.js'), r = await window1('window-restart'), noted = RC.runValuesOf(r.s).ticksHere, facts = JSON.parse(J(RC.keptRunFacts(r.s))), kept = RC.keptRunValues({ webuiSessionId: 'sess-1', createdAt: 5, backend: 'claude', claudeSessionId: r.a, backendSessionId: r.a, permissionMode: null, ...facts }, { id: 'sess-1', at: 5 }), over = WS.startAsNow({ ...r.s, _nobody: null, _startAs: {} });
  ok(same(noted, r.s._ticksHere) && kept.run && same(kept.run.ticksHere, r.s._ticksHere) && same(over.ticksHere, r.s._ticksHere) && same(MEMBER.startBack(r.s, { ticksHere: JSON.parse(r.h.windows.get('cw-sess-1')) })._ticksHere, r.s._ticksHere), 'what was ticked for the window is in the note of its run, in its kept record, in what a Restart of a window that is nobody starts with, and in the record a start of the hub reads', { noted, facts: facts.ticksHere, kept });
  const s2 = { ...r.s, sockName: 'cw-sess-2', createdAt: Date.now(), _ticked: null, _letGoThreads: [], _begunId: null, _begunNot: { id: r.a, is: 'older', why: 'resumed' }, _ticksHere: kept.run.ticksHere }; r.h.active.delete('sess-1'); r.h.active.set('sess-1', s2); const on = await begins({ ...r, s: s2 }); await takes(r, r.a); const off = await begins({ ...r, s: s2 });
  ok(same([r.got(on), r.got(off)], [[true, true], [false, true]]), 'after a Restart the next one begun there has it, and one taken back from the conversation that had it before the Restart still counts', { on: r.got(on), off: r.got(off) });
  const WC = read('src/ws-create.js'); ok(/session\._ticksHere = ticks\.said \? TICKS\.hereOf\(session\._ticked\) : over \? over\.ticksHere : \(ended && ended\.ticksHere && ended\.ids\.includes\(String\(data\.resumeId\)\) && ended\.ticksHere\) \|\| null;\n\s+if \(over && over\.ticksHere\) session\._ticked = TICKS\.nextOf\(over\.ticksHere\);/.test(WC), 'the create lays it: of its own form, of the window it begins over, or of the very run its restart names');
  // RESTARTED BEFORE ITS FIRST WORD: owed it still, by the note of that run, by its kept record, and by the record of a run that a start of the hub finds dead
  const unsaid = async (tag, how = 'note', o = {}) => {
    const x = await window1(tag, o), c = await begins(x, { spoken: false }), at5 = { webuiSessionId: 'sess-1', createdAt: 5, backend: 'claude', claudeSessionId: c, backendSessionId: c, permissionMode: null }, back5 = (m) => RC.keptRunValues(JSON.parse(J({ ...at5, ...m })), { id: 'sess-1', at: 5 }).run;
    const run = how === 'note' ? RC.runValuesOf(x.s) : how === 'kept' ? back5(RC.keptRunFacts(x.s)) : back5({ nextWaits: true, begunId: c, ticked: null, ticksHere: x.s._ticksHere });
    x.h.ticks.ended('sess-1', x.s); x.h.active.delete('sess-1'); await x.h.settle(); const between = offers(x, c), on = OPS.stillOwed('claude:' + c, JSON.parse(J(run.owes)));
    const t = { ...x.s, sockName: 'cw-sess-2', createdAt: Date.now(), _ticked: null, _nextWaits: false, _letGoThreads: [], _begunId: null, _begunNot: { id: c, is: 'older', why: 'resumed' }, _ticksHere: run.ticksHere, ...(on ? MEMBER.startGoesOn(on) : {}) }; x.h.active.set('sess-2', t); OPS.provide({ ticks: x.h.ticks }); await x.h.settle(); return [between, x.got(c), offers(x, c)];
  };
  const waited = [await unsaid('unsaid'), await unsaid('unsaid-kept', 'kept'), await unsaid('unsaid-dead', 'dead')], waitedRed = await unsaid('unsaid-red', 'note', { PAYER: overRule('if (ticked && ticked.waits === true) return tickedBack(ticked);', '', 'offered-ones-alone'), WIRE: PAY });
  ok(waited.every((x) => same(x, [[], [true, true], []])), 'restarted before anybody spoke to it, the next one has both: by the note of that run, by its kept record, by the record of a run that a start of the hub finds dead', waited); ok(same(waitedRed[1], [false, false]), 'RED (only what stands offered goes on): it has neither, and nothing says so', waitedRed);
  // WHAT A PERSON SAID ON THE STOPPED CONVERSATION counts for the window after a Restart: one that was offered it is asked too
  const stopped = async (tag, says = async () => { }, o = {}) => {
    const h = await hub(tag, o), s = h.open('sess-1', { channels: [FEED], backend: 'claude' }), c = h.shows(s, untimed()); await h.settle(); const run = JSON.parse(J(RC.runValuesOf(s))); h.ticks.ended('sess-1', s); h.active.delete('sess-1'); await h.settle(); await says(h, c); await h.settle();
    OPS.provide({ ticks: h.ticks }); const on = OPS.stillOwed('claude:' + c, run.owes), t = { ...s, sockName: 'cw-sess-2', createdAt: Date.now(), _ticked: null, _letGoThreads: [], _begunNot: { id: c, is: 'older', why: 'resumed' }, _ticksHere: run.ticksHere, ...(on ? MEMBER.startGoesOn(on) : {}) }; h.active.set('sess-1', t);
    const n = await begins({ h, s: t, a: c }); return [h.has(c).account, h.has(n).account, !!T.hereRow(t._ticksHere, { kind: 'channel', id: FEED })];
  };
  const press = (act) => (h, c) => h.ticks.act({ key: 'claude:' + c, cid: c, kind: 'channel', tid: FEED, act }), undone = async (h, c) => { await press('give')(h, c); await h.rest(); await takes({ h }, c); };
  const word = [await stopped('stopped'), await stopped('stopped-no', press('no')), await stopped('stopped-give', press('give')), await stopped('stopped-undone', undone)], saidRed = await stopped('stopped-red', press('no'), { PAYER: cutOf(HUB, 'if (out || (!is && !list.some((x) => T.same(x, r)))) return false;', 'if (out) return false;', 'a-no-unheard'), WIRE: PAY });
  ok(same(word, [[false, true, true], [false, false, false], [true, true, true], [false, false, false]]), 'offered with the stopped conversation: not answered, the next one after a Restart has it; let go, or given and taken back there, it does not, and the window\'s is gone; given there, it has it', word); ok(same(saidRed, [false, true, true]), 'RED (a No on the stopped one is not asked for): the next one has what a person refused', saidRed);
  // …and one that has it, or was only offered it, and was left out of it while nobody here listened
  const except = async (tag, PAYER, brought = false) => { const x = await window1(tag, { WIRE: DEAF, PAYER }, { brought }), g = x.h.automation.grant(x.k, ['everyone:*'], { by: 'user', except: [{ kind: 'conversation', key: x.a }] }); if (!g.ok) throw new Error(`NOT FORMED: it is left out of the key (${J(g)})`); await x.h.rest(); const n = await begins(x); return [x.got(x.a)[1], x.got(n)[1]]; };
  const UNASKED = cutOf(HUB, 'if (out || (!is &&', 'if (false || (!is &&', 'left-out-unasked'), outNow = [await except('window-except', PAY), await except('window-except-offered', PAY, true)], outRed = [await except('window-except-red', UNASKED), await except('window-except-offered-red', UNASKED, true)];
  ok(same(outNow, [[true, false], [false, false]]) && same(outRed, [[true, true], [false, true]]), 'one that has the key by the tick, or was only offered it, and was left out of it since: the next one does not get it (RED, only whether it stands there is asked: it does)', { outNow, outRed });
  ok(T.hereBack({ rows: [{ kind: 'channel', id: 'a', had: ['x', 'x', 7, 'has space'] }, { kind: 'channel', id: 'a' }, { kind: 'room', id: 'b' }] }).rows.length === 1 && same(T.hereBack({ rows: [{ kind: 'channel', id: 'a', had: ['x', 'x', 7, 'has space'] }] }).rows[0].had, ['x']) && T.hereBack('x') === null, 'the record\'s own is read strictly');
}

console.log('— ⑬ BEFORE THE TICK, AND A PAGE FROM BEFORE');
{
  const HX = require('../src/harnesses/index.js'), CAPS = require('../src/backend-caps.js'), shown = HX.list().filter((x) => x.id !== 'shell').filter((x) => CAPS.capsOf(x.id).terminalGoesOn === true || (x.spawn && typeof x.spawn.threadBaseline === 'function')).map((x) => x.id).sort();
  ok(same(shown, [...T.SHOWN_IN_TERMINAL].sort()), 'the programs whose own terminal shows which conversation runs are the ones the form names', { shown });
  const lines = [[], ['--continue'], ['-c'], ['--resume', 'x'], ['--resume=x'], ['-r'], ['-pc'], ['--from-pr', '7'], ['--teleport'], ['--conversation', 'x'], ['--conversation=x'], ['--model', 'm'], ['--verbose'], ['--permission-mode', 'plan'], ['--add-dir', '/tmp']], ADAPTERS = require('../src/adapters/index.js').createAdapterRegistry({ claudeCmd: '/opt/bin/claude', codexCmd: '/opt/bin/codex' });
  const every = HX.list().map((x) => x.id), odd = every.map((id) => [id, ADAPTERS.get(id)]).flatMap(([backend, a]) => lines.filter((args) => (a.bringsBack?.(args) === true) !== (T.beforeTick({ backend, args }).gives === 'back')).map((args) => `${backend} ${args.join(' ')}`)); ok(every.length > 3 && same(odd, []), 'which typed arguments bring an older conversation back: the form\'s word is the adapter\'s own answer, for every registered program', odd);
  const say = (o) => { const x = T.beforeTick({ ...o, goesOn: CAPS.capsOf(o.backend || 'claude').terminalGoesOn === true }); return `${x.gives}${x.next ? ' and the next' : ''}`; };
  ok(same([say({}), say({ terminal: true }), say({ terminal: true, args: ['-c'] }), say({ elsewhere: true, terminal: true }), say({ backend: 'antigravity', terminal: true }), say({ backend: 'antigravity' }), say({ backend: 'codex', terminal: true })], ['yes', 'yes and the next', 'back and the next', 'there', 'no-id', 'yes', 'yes']), 'a chat; a Claude terminal; one that brings an older one back; another machine; a terminal that shows none');
  // a page from before this release writes what was ticked by itself, to whatever its window shows
  const h = await hub('old-page'), k = h.key('Night report'), s = h.open('sess-1', { shows: before() }), cid = s.backendSessionId, asks = (t = h.ticks, x = cid) => t.refuses('key', k, ['someone-else', x]); const unmarked = await asks(); h.ticks.oldForm(s); const first = await asks(), second = await asks();
  ok(unmarked === null && first && first.code === 'old_page' && second === null, 'its write to a conversation that did not begin there is refused, once, by a word that says to reload; the next press is a person\'s', { unmarked, first, second });
  const o2 = await hub('old-page-own'), k2 = o2.key('Night report'), s3 = o2.open('sess-1', { shows: here() }); o2.ticks.oldForm(s3); ok(await o2.ticks.refuses('key', k2, [s3.backendSessionId]) === null, '…and to the one that window began: taken, as before');
  ok(/person\(async \(req\) => await formOf\(req\) \|\| engine\.grant\(/.test(read('src/routes/automation.js')) && /oldPageGives\('channel', req\.params\.id, /.test(read('src/routes/channels.js')) && /if \(!ticks\.said && Array\.isArray\(data\.taskIds\) && !\(data\.resume && data\.resumeId\)\) OPS\.oldForm\(session\);/.test(read('src/ws-create.js')), 'both doors that give one ask, and the create marks such a form');
}

console.log('— ⑭ GIVEN MEANS ON THE DISK');
{
  const SW = require('../src/store-writer.js'), STAND = require('./fixtures/store-stand-writer.cjs'), alive = setInterval(() => { }, 1000), FILE = 'grants.json';   // (the writer's thread keeps no process up)
  const until = async (fact, what) => { for (const t0 = Date.now(); !fact();) { if (Date.now() - t0 > 8000) throw new Error(`the harness waited for ${what}: it never came`); await new Promise((r) => setTimeout(r, 5)); } };
  /** a hub whose grants go to a file of its own, by the real store writer; the suite refuses that file's writes at its thread, and lets them through again */
  const onFile = async (tag, o = {}) => {
    const S = STAND.make(path.join(ROOT, tag + '-stand')), W = SW.create({ log: quiet, workerPath: S.path, durableMs: 6000 }), h = await hub(tag, { ...o, writer: W }), F = path.join(ROOT, tag, FILE); ends.push(() => W.stop());
    const k = h.key('Night report'), s = h.open('sess-1', { channels: [FEED], keys: [k], backend: 'claude' }), c = h.shows(s, untimed()), got = () => { const x = h.has(c, k); return [x.account, x.key]; };
    const refuse = (on) => { S.clearApplied(FILE); S.failOn(FILE, on); }, refused = async () => { await until(() => S.applied(FILE).includes('fail') && (W.whyNotDurable(F) || {}).code === 'EIO', 'a write that the disk refuses'); await h.rest(); };
    const lands = async () => { refuse(false); if (!h.grants.landNow('test-start-ticks')) throw new Error('NOT FORMED: what is owed lands'); await h.rest(); }, disk = () => { try { return JSON.parse(fs.readFileSync(F, 'utf8')).rows.filter((r) => J(r.to).includes(c)).map((r) => r.door).sort(); } catch { return []; } };
    return { h, k, s, c, got, refuse, refused, lands, disk, stop: () => W.stop() };
  };
  // the start gives, and the disk refuses it
  const starts = async (tag, o) => {
    const x = await onFile(tag, o), { h, s } = x; x.refuse(true); s._begunId = x.c; h.ticks.settle(); await x.refused(); await until(() => !T.owes(s) || h.timers.some((t) => t.fn), 'the end of that try'); await h.rest();
    const none = [T.owes(s), x.got()]; await x.lands(); for (let n = 0; n < 4 && T.owes(s); n++) { await h.tick(); await until(() => !T.owes(s) || h.timers.some((t) => t.fn), 'the end of the next try'); }
    await h.rest(); const then = [T.owes(s), x.got(), x.disk()]; x.stop(); return [...none, ...then];
  };
  // a person gives it by hand before the start does, and the disk refuses that
  const byHand = async (tag, o) => {
    const x = await onFile(tag, o), { h, s } = x; x.refuse(true); const g = await h.channels.giveAccount(FEED, x.c, { by: 'user', over: true }), g2 = h.automation.grant(x.k, [`session:${x.c}`], { by: 'user', reach: 'opened' }); if (!g.ok || !g2.ok) throw new Error('NOT FORMED: a person gives both by hand');
    await new Promise((r) => setImmediate(r)); await x.refused(); await until(() => same(x.got(), [false, false]) || !T.owes(s), 'what stands after it'); await h.rest(); const owes = s._ticked ? s._ticked.rows.map((r) => r.kind).sort() : [], here = s._ticksHere ? s._ticksHere.rows.length : 0; await x.lands(); x.stop(); return [owes, here];
  };
  // (side by side: a write that the disk refuses is tried again a second later, and each of these waits for that by itself)
  const DISK = ['automation-key-use', 'channel-reach'], [tries, unheard, stale, pressed, redNow, redWhy] = await Promise.all([
    starts('disk-refuses'), starts('disk-refuses-red', { WIRE: cutOf(HUB, 'return l.ok ? r : { ok: false,', 'return true ? r : { ok: false,', 'memory-is-given'), PAYER: PAY }),
    // (a key's own record outlives a row that was taken back: it is asked by the rows of that moment)
    starts('disk-key-red', { KEYS: cutOf('src/server/automation-engine.js', '    db = read(); if (db.bad) return null;\n    const its =', '    if (db.bad) db = read(); if (db.bad) return null;\n    const its =', 'the-record-alone') }),
    byHand('disk-by-hand'), byHand('disk-by-hand-red', { WIRE: cutOf(HUB, 'const l = await answering(() => ({ ok: true })).landed(), b = is();', 'const l = { ok: true }, b = is();', 'asked-of-memory'), PAYER: PAY }), byHand('disk-by-hand-red-2', { WIRE: cutOf(HUB, " && why !== 'not-landed'", '', 'the-hub-took-it-back'), PAYER: PAY })]);
  ok(same(tries, [true, [false, false], false, [true, true], DISK]), 'the disk refuses the write: it was not given, the start owes it still, and gives it once the disk takes it', tries); ok(unheard[0] === false && same(unheard[3], [false, false]), 'RED (what stands in memory counts as given): owed no more, and nobody has it', unheard);
  ok(same(pressed, [['channel', 'key'], 2]), 'a person gives both by hand and the disk refuses it: not saved, so the start owes both still, and both are the window\'s still', pressed);
  ok(same(redNow[0], []), 'RED (asked of memory alone): owed no more, for a grant that nobody has', redNow); ok(redWhy[1] < 2, 'RED (what the store took back itself is a person\'s word): it has left the window for good', redWhy);
  ok(stale[2] === false && same(stale[4], ['channel-reach']), 'RED (a key\'s grant by its record alone): one whose row was taken back counts as given, and the disk has none', stale); clearInterval(alive);
}
report();
