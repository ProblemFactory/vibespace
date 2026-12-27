#!/usr/bin/env node
// test-channel-read-mark — B-574d's read mark (lane bl-accounts, 主开发 r15483 (3)): EVERY DOOR THAT HANDS A CONVERSATION'S CONTENT TO AN AGENT
// LEAVES THE MARK a person reads «this agent read this» from; a door that hands none leaves none. FAST, in-process: the REAL channels engine
// over two stand-in accounts and the REAL waiting list of src/server/conversation-deliver.js; no vendor, no server.
//   ① ONE WALK THROUGH THE DOORS, each asked alone (the marks taken off between two): the newest page, an older page, a thread,
//      a search of the stored messages, a search at the vendor, the messages around one, an attachment (when its file is open, not before),
//      a wake, a digest of one conversation, a digest of a rule, a watch's words TAKEN out of the waiting list (not when they are put
//      there), a refused wake's words taken. Each marks the conversations whose content it handed, by the agent's name, and no other.
//      Another agent, who may read none of it, leaves no mark at any door; words withheld at the last moment leave none.
//   ② A RED COPY A DOOR: the engine (or the waiting list) without that door's mark, the same walk — that door is red and no other; and three
//      copies that mark too much (every conversation for a search's hits; at the filing; the words of an agent's waiting list by any event).
//   ③ THE TWO FACTS OF ONE ROW: an agent's read of the newest page keeps its line and its time when the same agent is handed a part later
//      («new since» stays true); a read of the newest page a second after a part is news; the same again inside a minute is not; one search
//      = one broadcast that names its conversations.
//   ④ THE CENSUS: every function of the access family that copies a message toward an agent marks, and every place of the engine and the
//      outbound family that files or delivers a channel's words stands in a closed list, «marks» or «no message», why (a planted one is red).
//   ⑤ WHAT WAS ONLY COUNTED, AND WHAT A MARK MAY NOT DO (主开发 r15673): a rule's digest past its bound marks the conversations whose heading
//      stands in it and no other, delivered or refused and taken; a block with no message in it marks none; five later searches do not push
//      out the read of the page; a part alone puts no conversation on the first screen's list; a mark whose write is refused, or whose first
//      step throws after a wake went, fails nobody and says one line by its code; a frame that comes back keeps the mark of its hand-over.
// The tag a mark becomes (its place, its words) is test-channels-focus; the attachment's route is test-channels-images ③b.
// Run: node scripts/test-channel-read-mark.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, scratch } from './scratch.mjs';   // FIRST after node's own (§113)
import { checker } from './lib/check.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const ROOT = scratch('channel-read-mark');
const ENGF = 'src/server/channels-engine.js', DELF = 'src/server/conversation-deliver.js', ACCF = 'src/server/channels-access.js';
const ENG = require(path.join(REPO, ENGF)), DEL = require(path.join(REPO, DELF));
const FO = require(path.join(REPO, 'src/channel-focus.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const CH = require(path.join(REPO, 'src/channels/index.js'));
const REC = require(path.join(REPO, 'src/channel-record.js'));
const fake = require(path.join(REPO, 'src/channels/fake.js'));
const ESRC = engineSource(REPO), DSRC = fs.readFileSync(path.join(REPO, DELF), 'utf8');
const MUT = mutantCopies('channel-read-mark', REPO);
const quiet = { info() { }, log() { }, debug() { }, error() { }, warn() { } };
const J = (x) => JSON.stringify(x);

// ── the world: `im`, whose rooms this suite writes, and `srch`, the fake vendor whose archive only its own search reaches ──
const AGENT = { kind: 'agent', id: 'agent-1', name: 'Worker' }, STRANGER = { kind: 'agent', id: 'agent-2', name: 'Other' };
const asked = (p) => ({ ...p, groups: [], msgLevelFor: () => 'none' });
const AG = asked(AGENT), ST = asked(STRANGER);
const FILE_MSG = 'srch-ops-old-file', FILE_ID = 'file_v3_00fake_srch_q3plan';
/** the scene of ⑤: twelve rooms one rule watches, two rooms a rule only lets the agent read, five more readers */
const TWELVE = Array.from({ length: 12 }, (_, i) => `doz-${i + 1}`), FIVE = [1, 2, 3, 4, 5].map((n) => ({ kind: 'agent', id: `reader-${n}`, name: `Reader ${n}` }));
/** a room of `texts`, one a minute, the newest a minute old */
function roomsOf(clock, scene) {
  const rooms = new Map();
  const room = (id, texts, title = `Room ${id}`, extra = () => ({})) => rooms.set(id, { id, title, recs: texts.map((text, i) => ({ vendorId: `${id}-m${i}`, at: clock - (texts.length - i) * 60e3, author: { id: 'u1', name: 'Ada', isSelf: false, isBot: false }, text, ...extra(i) })) });
  room('page', ['one', 'two', 'three', 'four', 'five', 'six']);
  room('topic', ['a plan', 'yes', 'no'], 'Room topic', (i) => ({ threadKey: 'fthr_1', ...(i ? { replyTo: 'topic-m0', root: 'topic-m0' } : {}) }));
  room('find-a', ['the falcon lands']); room('find-b', ['nothing', 'a falcon again']); room('find-c', ['no bird here']); room('hidden', ['a falcon nobody shared']);
  for (const id of ['wake', 'digest', 'next', 'refused', 'gone']) room(id, ['hello']);
  room('scope-1', ['hello'], 'Scope one'); room('scope-2', ['hello'], 'Scope two');
  if (scene) { for (const id of TWELVE) room(id, ['hello'], `Dozen ${id}`); for (const id of ['quiet-1', 'quiet-2']) room(id, ['a heron stands'], `Quiet ${id}`); }
  return rooms;
}
function imModule(W) {
  return {
    kind: 'im',
    caps: { ...fake.fakePoll.caps, receive: 'poll', attachments: 'fetch', olderHistory: 'page', budget: { unit: 'request', default: 100000, settingKey: null, metered: true } },
    create(record, deps) {
      const meter = deps.meter || (() => { });
      const rec = (id, m) => REC.makeRecord({ adapterId: record.id, convId: id, vendorId: m.vendorId, at: m.at, author: m.author, text: m.text, attachments: [], threadKey: m.threadKey || null, replyTo: m.replyTo || null, root: m.root || null, raw: {} });
      return {
        auth: { async state() { return { state: 'connected', expiresAt: null, scopes: ['x'], why: null }; } },
        async listConversations() { meter(1); return { conversations: [...W.rooms.values()].map((x) => REC.makeConversation({ id: x.id, title: x.title, kind: 'group', lastAt: x.recs[x.recs.length - 1].at })), cursor: null, complete: true }; },
        async convCaps() { meter(1); return { read: 'yes', sendAs: [], why: 'read-only-mailbox', at: Date.now() }; },
        async history(id, { anchor = null, limit = 50 } = {}) {
          meter(1);
          const x = W.rooms.get(id), from = anchor ? x.recs.findIndex((m) => m.vendorId === anchor) + 1 : 0;
          const pending = x.recs.slice(from), page = pending.slice(0, limit), drained = page.length === pending.length;
          return { records: page.map((m) => rec(id, m)), anchor: page.length ? page[page.length - 1].vendorId : anchor, reachedAnchor: drained, complete: drained };
        },
        async older() { meter(1); return { records: [], exhausted: true }; },
      };
    },
  };
}
let seq = 0;
async function world({ ENGM = ENG, DELM = DEL, scene = false } = {}) {
  const dataDir = path.join(ROOT, `w${++seq}`);
  fs.mkdirSync(path.join(dataDir, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'channels', 'adapters.json'), J({ v: 1, adapters: ['im', 'srch'].map((id) => ({ id, kind: id, label: id, enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: { enabled: false, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null }, scan: null })) }));
  const W = { events: [], delivered: [], lines: [], words: 'news', refuse: false, clock: Date.now(), n: 0 };
  W.rooms = roomsOf(W.clock, scene);
  const writer = SW.create({ log: quiet });
  const list = DELM.create({ dataDir, activeSessions: new Map(), log: () => { }, writer });
  const deliver = {
    async deliverToConversation(cid, text) { W.delivered.push({ cid, text }); return W.refuse ? { ok: false, reason: 'the spend guard said no', refused: 'spend' } : { ok: true, lane: 'message' }; },
    stashFor: list.stashFor, drainStash: list.drainStash, stashPeek: list.stashPeek, onStash: list.onStash, registerStashGate: list.registerStashGate,
  };
  const registry = CH.createChannelRegistry();
  registry.register(imModule(W));
  registry.register(fake.makeFakeAdapter({ kind: 'srch', receive: 'poll', sendAs: ['user'], search: true, now: () => W.clock }));
  const eng = ENGM.create({ dataDir, registry, env: {}, now: () => W.clock, broadcast: (m) => W.events.push(m), serverSetting: () => undefined, liveSessions: () => [{ cid: AGENT.id, name: AGENT.name, groups: [] }], deliver, log: { ...quiet, warn: (...a) => { W.lines.push(a.join(' ')); } } });
  for (const id of ['im', 'srch']) await eng.pass(id, { force: true });
  const access = [{ principal: AGENT, authority: 'draft' }];
  const watch = (w) => [{ principal: AGENT, mode: 'all', dailyWakeCap: 50, ...w }];
  const set = async (adapterId, grain, body) => { const r = await eng.setGrain(adapterId, grain, body); if (!r.ok) throw new Error(`FIXTURE: ${J(grain)} — ${J(r)}`); return r; };
  for (const id of ['page', 'topic', 'find-a', 'find-b', 'find-c']) await set('im', { kind: 'conversation', convId: id }, { access });
  await set('srch', { kind: 'conversation', convId: 'srch-ops' }, { access });
  for (const [id, w] of [['wake', { delivery: 'wake', notify: 'wake' }], ['digest', { delivery: 'wake', notify: 'digest', digestMinutes: 60 }], ['next', { delivery: 'next-turn' }], ['gone', { delivery: 'next-turn' }], ['refused', { delivery: 'wake', notify: 'wake' }]]) await set('im', { kind: 'conversation', convId: id }, { access, watchers: watch(w) });
  const p = await set('im', { kind: 'pattern' }, { pattern: { match: 'any', rules: [{ kind: 'title', value: 'Scope' }] }, access, watchers: watch({ delivery: 'wake', notify: 'digest', digestMinutes: 60 }) });
  Object.assign(W, {
    eng, list, deliver, rule: p.grain.id, twelve: null,
    /** a peer writes in a room and the account's reader brings it */
    async news(...ids) {
      W.clock += 61e3;
      for (const id of ids) { W.n++; W.rooms.get(id).recs.push({ vendorId: `${id}-n${W.n}`, at: W.clock - 500, author: { id: 'u2', name: 'Brook', isSelf: false, isBot: false }, text: `${W.words} ${W.n}` }); await eng.refresh('im', id); }
      await eng.settleWakes();
    },
    waiting: () => list.stashPeek(AGENT.id).length,
    take: () => list.drainStash(AGENT.id).length,
    async stop() { try { await eng.stop(); } catch { } try { writer.stop(); } catch { } },
  });
  if (scene) {
    for (const id of W.rooms.keys()) await eng.refresh('im', id);   // every room read once, whatever one pass takes
    W.twelve = (await set('im', { kind: 'pattern' }, { pattern: { match: 'any', rules: [{ kind: 'title', value: 'Dozen' }] }, access, watchers: watch({ delivery: 'wake', notify: 'digest', digestMinutes: 60 }) })).grain.id;
    await set('im', { kind: 'pattern' }, { pattern: { match: 'any', rules: [{ kind: 'title', value: 'Quiet' }] }, access });
    await set('im', { kind: 'conversation', convId: 'find-a' }, { access: [...access, ...FIVE.map((principal) => ({ principal, authority: 'draft' }))] });
  }
  return W;
}
/** the mark's own write is off the answer's path: the index's one door is a line, one more job behind it is its end */
const written = async (W) => { await W.eng.store.index.update(() => { }); await new Promise((z) => setImmediate(z)); };
const rowsOf = (W) => Object.entries(W.eng.store.index.live());
/** who read what: {conversation: 'read Worker' | 'part Worker' | 'read Worker + part Worker'} */
function marksOf(W) {
  const out = {};
  for (const [k, en] of rowsOf(W)) { const { read, handed } = FO.readsOf(en.agentReads), s = [read && `read ${read.name}`, handed && `part ${handed.name}`].filter(Boolean).join(' + '); if (s) out[k] = s; }
  return out;
}
const wipe = (W) => W.eng.store.index.update(() => { for (const k of rowsOf(W).map(([key]) => key)) { const i = k.indexOf('/'), en = W.eng.store.index.entry(k.slice(0, i), k.slice(i + 1), { create: false }); if (en) delete en.agentReads; } });

// ── the doors: [name, the marks it leaves, the act → was the content really handed (or really not)] ──
const READ = 'read Worker', PART = 'part Worker';
const DOORS = [
  ['the newest page', { 'im/page': READ }, async (W) => { const r = await W.eng.readForAsync(AG, 'im', 'page', {}); return r.ok && r.records.length === 6; }],
  ['an older page', { 'im/page': PART }, async (W) => { const r = await W.eng.readForAsync(AG, 'im', 'page', { before: 'page-m3' }); return r.ok && r.records.length === 3; }],
  ['a thread', { 'im/topic': PART }, async (W) => { const r = await W.eng.readThreadFor(AG, 'im', 'topic', 'topic-m0'); return r.ok && r.records.length === 3; }],
  ['a search of the stored messages', { 'im/find-a': PART, 'im/find-b': PART }, async (W) => { const r = await W.eng.searchFor(AG, 'falcon', { adapterId: 'im' }); return r.ok && r.results.length === 2; }],
  ['a search at the vendor', { 'srch/srch-ops': PART }, async (W) => { const r = await W.eng.searchFor(AG, 'Q3-plan', { full: true, adapterId: 'srch' }); return r.ok && r.results.some((x) => x.vendorId === FILE_MSG); }],
  ['the messages around one', { 'srch/srch-ops': PART }, async (W) => { const r = await W.eng.readAroundFor(AG, 'srch', 'srch-ops', FILE_MSG); return r.ok && r.records.some((x) => x.vendorId === FILE_MSG); }],
  ['the messages around one, the command that asked ended meanwhile', {}, async (W) => { const end = new AbortController(), p = W.eng.readAroundFor(AG, 'srch', 'srch-ops', FILE_MSG, { signal: end.signal }); end.abort(); const r = await p; return r.code === 'gone' && !r.records; }],
  ['an attachment, its file not open yet', {}, async (W) => { W.att = await W.eng.attachment('srch', 'srch-ops', FILE_ID, { msg: FILE_MSG, by: 'agent', principal: AG }); return W.att.ok && fs.existsSync(W.att.file); }],
  ['an attachment', { 'srch/srch-ops': PART }, (W) => { W.att.handed(); return true; }],
  ['a wake', { 'im/wake': PART }, async (W) => { const n = W.delivered.length; await W.news('wake'); return W.delivered.length === n + 1; }],
  ['a digest of one conversation, its window open', {}, async (W) => { const n = W.delivered.length; await W.news('digest'); return W.delivered.length === n && W.eng.store.index.peek('im/digest').pending.length === 1; }],
  ['a digest of one conversation', { 'im/digest': PART }, async (W) => { const n = W.delivered.length, r = await W.eng.flushPending('im', 'digest', { kind: 'digest' }); return r.ok && W.delivered.length === n + 1; }],
  ['a digest of a rule', { 'im/scope-1': PART, 'im/scope-2': PART }, async (W) => { const n = W.delivered.length; await W.news('scope-1', 'scope-2'); const r = await W.eng.flushScope('im', 'pattern', W.rule, 'agent:agent-1'); return r.ok && W.delivered.length === n + 1; }],
  ['a watch\'s words put in the waiting list', {}, async (W) => { await W.news('next'); return W.waiting() === 1; }],
  ['a watch\'s words taken by the agent\'s next turn', { 'im/next': PART }, (W) => W.take() === 1],
  ['a wake the hub refused, its words waiting', {}, async (W) => { W.refuse = true; await W.news('refused'); W.refuse = false; return W.waiting() === 1; }],
  ['a refused wake\'s words taken', { 'im/refused': PART }, (W) => W.take() === 1],
  ['a watch\'s words withheld (the access went away while they waited)', {}, async (W) => { await W.news('gone'); const n = W.waiting(); await W.eng.setGrain('im', { kind: 'conversation', convId: 'gone' }, { access: [], watchers: [] }); return n === 1 && W.take() === 0; }],
  ['another agent, at every door it can ask', {}, async (W) => {
    const e = W.eng, all = [await e.readForAsync(ST, 'im', 'page', {}), await e.readForAsync(ST, 'im', 'page', { before: 'page-m3' }), await e.readThreadFor(ST, 'im', 'topic', 'topic-m0'), await e.readAroundFor(ST, 'srch', 'srch-ops', FILE_MSG), await e.attachment('srch', 'srch-ops', FILE_ID, { msg: FILE_MSG, by: 'agent', principal: ST })];
    const s = await e.searchFor(ST, 'falcon', { adapterId: 'im' });
    return all.every((r) => r.code === 'not-found' && !r.handed) && !(s.results || []).length;
  }],
];
async function walk(mods) {
  const W = await world(mods), out = [];
  try {
    for (const [name, want, act] of DOORS) {
      W.clock += 61e3;   // past every floor and past the minute a mark stands for
      await wipe(W);
      let formed = false, err = null;
      try { formed = !!(await act(W)); } catch (e) { err = String((e && e.message) || e); }
      await written(W);
      const got = marksOf(W);
      out.push({ name, formed, err, got, right: J(Object.entries(got).sort()) === J(Object.entries(want).sort()) });
    }
  } finally { await W.stop(); }
  return out;
}

console.log('① one walk through the doors: each marks the conversations whose content it handed, and no other');
for (const r of await walk()) ok(r.formed && r.right, `${r.name} — ${Object.keys(r.got).length ? Object.entries(r.got).map(([k, v]) => `${k}: ${v}`).join(', ') : 'no mark'}`, r);

console.log('② a red copy a door: the same walk, that door red and no other');
{
  const TAIL = '    if (stamp) stampAgentRead([en.key], ctx, upTo);\n    else if (records.length) stampAgentRead([en.key], ctx);\n';
  const SEARCH = "    stampAgentRead(results.map((x) => hotOf.get(x)).filter(Boolean).map(([a, c]) => `${a}/${c}`), ctx);\n";
  const HERE = '[`${rec.id}/${convId}`]', WATCHED = `handed: fresh.length ? ${HERE} : [], cid: target.cid }) }); }\n`, REFUSED = `handed: hits.length ? ${HERE} : [], cid: target.cid, wake: true })`;
  const eng = (tag, from, to) => ({ ENGM: MUT.load(ENGF, anchored(ESRC, from, to, tag), tag) });
  const COPIES = [
    ['no mark for the newest page', () => eng('no-newest', TAIL, '    if (!stamp && records.length) stampAgentRead([en.key], ctx);\n'), ['the newest page']],
    ['no mark for an older page', () => eng('no-older', TAIL, '    if (stamp) stampAgentRead([en.key], ctx, upTo);\n'), ['an older page']],
    ['no mark for a thread', () => eng('no-thread', '    if (recs.length) stampAgentRead([en.key], ctx);', ''), ['a thread']],
    ['no mark for a search', () => eng('no-search', SEARCH, ''), ['a search of the stored messages']],
    ['no mark for a vendor search', () => eng('no-full', '    stampAgentRead(handedOf, ctx);\n', ''), ['a search at the vendor']],
    ['no mark for the messages around one', () => eng('no-around', '    if (dv.messages.length || dv.drafts.length) stampAgentRead([en.key], ctx);', ''), ['the messages around one']],
    ['no mark for an attachment', () => eng('no-attachment', 'handed: () => stampAgentRead([`${adapterId}/${convId}`], ctx),', 'handed: () => { },'), ['an attachment']],
    ['no mark for a wake', () => eng('no-wake', '    if (ok && hits.length) stampAgentRead([`${rec.id}/${convId}`], readerOf(target.cid, target.name));', ''), ['a wake', 'a digest of one conversation']],
    ['no mark for a rule\'s digest', () => eng('no-scope', '      if (ok) stampAgentRead(shownKeys, readerOf(target.cid, target.name));', ''), ['a digest of a rule']],
    ['no mark for a watch\'s words', () => eng('no-news', WATCHED, 'cid: target.cid }) }); }\n'), ['a watch\'s words taken by the agent\'s next turn']],
    ['no mark for a refused wake\'s words', () => eng('no-refused', REFUSED, 'cid: target.cid, wake: true })'), ['a refused wake\'s words taken']],
    ['a waiting list that tells only of entries with a reference', () => ({ DELM: MUT.load(DELF, anchored(DSRC, "(e.ref || (['drained', 'evicted', 'dropped'].includes(ev) && e.about))", 'e.ref', 'ref-only'), 'ref-only') }), ['a watch\'s words taken by the agent\'s next turn', 'a refused wake\'s words taken']],
    ['a search that marks every conversation it looked in', () => eng('search-all', SEARCH, "    stampAgentRead(Object.keys(store.index.live()).filter((k) => k.startsWith('im/')), ctx);\n"), ['a search of the stored messages', 'another agent, at every door it can ask']],
    ['a mark at the filing', () => eng('at-filing', WATCHED, `handed: fresh.length ? ${HERE} : [], cid: target.cid }) }); stampAgentRead(${HERE}, readerOf(target.cid)); }\n`), ['a watch\'s words put in the waiting list', 'a watch\'s words withheld (the access went away while they waited)']],
    ['an attachment marked before its file is open', () => eng('att-early', 'handed: () => stampAgentRead([`${adapterId}/${convId}`], ctx),', 'handed: ((p) => () => p)(stampAgentRead([`${adapterId}/${convId}`], ctx)),'), ['an attachment, its file not open yet', 'an attachment']],
  ];
  for (const [what, make, want] of COPIES) {
    const r = await walk(make()), red = r.filter((x) => !x.right).map((x) => x.name), unformed = r.filter((x) => !x.formed).map((x) => `${x.name}${x.err ? ` (${x.err})` : ''}`);
    ok(!unformed.length && J(red) === J(want), `RED: ${what} — ${red.join(' · ') || 'nothing red'}`, { red, want, unformed });
  }
}

console.log('③ the two facts of one row: the read of the newest page keeps its line, a part stands beside it');
/** Worker reads the newest page; a peer writes; 10 minutes later a search hands Worker one message; a second later it reads the page again */
async function twoFacts(mods) {
  const W = await world(mods), at = {}, K = 'im/find-a';
  const row = () => W.eng.digest({ keys: [K] }).conversations.find((c) => c.key === K);
  const tag = () => FO.statusTag({ ...row(), assignment: null }, W.clock) || {};   // the access this scene gave is a tag of its own: put aside
  try {
    at.read = W.clock; await W.eng.readForAsync(AG, 'im', 'find-a', {}); await written(W);
    const line = row().touch.read;
    await W.news('find-a');
    W.clock += 600e3; at.part = W.clock;
    const e0 = W.events.length;
    const s = await W.eng.searchFor(AG, 'falcon', { adapterId: 'im' }); await written(W);
    const said = W.events.slice(e0).filter((m) => m.type === 'channels-updated' && m.partial === true && (m.changedKeys || []).includes(K));
    const t1 = row().touch, tag1 = tag();
    W.clock += 1000;
    await W.eng.searchFor(AG, 'falcon', { adapterId: 'im' }); await written(W);
    const again = W.events.slice(e0).filter((m) => m.type === 'channels-updated' && (m.changedKeys || []).includes(K)).length, t2 = row().touch;
    // the page read again up to the SAME message as before would be no news inside a minute — but a part's time is no read of the page
    await W.eng.store.index.update(() => { const en = W.eng.store.index.entry('im', 'find-a', { create: false }); en.agentReads[0].upTo = W.eng.store.readTail('im', 'find-a', { limit: 1 })[0].at; });
    W.clock += 1000; at.again = W.clock;
    await W.eng.readForAsync(AG, 'im', 'find-a', {}); await written(W);
    const t3 = row().touch;
    return { found: s.results.length, at, line, t1, tag1, said: said.map((m) => [...m.changedKeys].sort()), again, t2, t3 };
  } finally { await W.stop(); }
}
{
  const g = await twoFacts();
  ok(g.found === 2 && g.line.at === g.at.read && J(g.t1.read) === J(g.line) && !!g.t1.handed && g.t1.handed.at === g.at.part && g.t1.handed.name === 'Worker' && g.tag1.code === 'new-since-read' && g.tag1.at === g.at.read, 'a part handed later leaves the read\'s time and line where they were: «New since Worker» stays true, the part stands beside it', g);
  ok(J(g.said) === J([['im/find-a', 'im/find-b']]), 'one search = ONE broadcast, of the conversations it marked', g.said);
  ok(g.again === 1 && g.t2.handed.at === g.at.part, 'the same search a second later is no news: no write, no broadcast', { again: g.again, handed: g.t2.handed });
  ok(g.t3.read.at === g.at.again && !g.t3.handed, 'the newest page read a second after a part IS news: the line moves, and the mark is a read again', g.t3);
  const PARTROW = '{ ...row, upTo: Number(mine && mine.upTo) || 0, lineAt }', NEWS = 't - lineAt < AGENT_READ_RESTAMP_MS';
  const r1 = await twoFacts({ ENGM: MUT.load(ENGF, anchored(ESRC, PARTROW, '{ ...row, upTo: 0 }', 'part-is-read'), 'part-is-read') });
  ok(r1.t1.read.at === r1.at.part && r1.tag1.at === r1.at.part, 'RED: a part written as a read of the newest page — the person reads «New since Worker» counted from a search that showed it one message', r1);
  const r2 = await twoFacts({ ENGM: MUT.load(ENGF, anchored(ESRC, NEWS, 't - at < AGENT_READ_RESTAMP_MS', 'part-hides-read'), 'part-hides-read') });
  ok(r2.t3.read.at === r2.at.read, 'RED: a part\'s time taken for the read\'s — the newest page read a second later leaves no mark', r2.t3);
}

console.log('④ the census: every function of the access family that copies a message toward an agent marks');
{
  const fns = (src) => { const at = [...src.matchAll(/^ {2}(?:async )?function (\w+)\(/gm)]; return at.map((m, i) => ({ name: m[1], text: src.slice(m.index, i + 1 < at.length ? at[i + 1].index : src.length) })); };
  const doors = (src) => fns(src.replace(/^\s*(\/\/|\*|\/\*).*$/gm, '')).filter((f) => /agent: true[ ,]|agentCopy\(|agentText\(h\.snippet/.test(f.text)).map((f) => ({ name: f.name, marks: /stampAgentRead\(/.test(f.text) }));
  const ACC = fs.readFileSync(path.join(REPO, ACCF), 'utf8'), got = doors(ACC);
  ok(J(got.map((d) => d.name).sort()) === J(['readAroundFor', 'readReply', 'readThreadFor', 'searchFor', 'searchFullFor']) && got.every((d) => d.marks), `the doors: ${got.map((d) => d.name).join(', ')} — each marks (a new one joins this list and the walk above)`, got);
  const red = doors(anchored(ACC, '  async function readThreadFor(', '  function peekFor(ctx, en) {\n    return withView(null, [], { convId: en.id, agent: true });\n  }\n  async function readThreadFor(', 'a door with no mark'));
  ok(red.some((d) => d.name === 'peekFor' && !d.marks), 'RED: a new door that hands messages and marks nothing is named', red);
  // …and THE PLACES that put a channel's words before an agent unasked (filed for its next turn, or delivered), in the engine and the
  // outbound family: a closed list, each «marks» or «no message», why. A new place joins it by a row, or this is red. ITS LIMIT: it reads the
  // two spellings deliver.stashFor( and deliver.deliverToConversation( alone — a door that goes by another name has no row and is not seen
  const MARKS = 'marks', PLACES = {
    'channels-engine.js · reactionDigest · stashFor': 'no message: who reacted to the agent\'s own message',
    'channels-engine.js · noteRecall · stashFor': 'no message: that one was recalled, and when',
    'channels-engine.js · noteSkips · stashFor': 'no message: how many the judge skipped, and why',
    'channels-engine.js · stashHits · stashFor': MARKS,
    'channels-engine.js · flushScopeNow · deliverToConversation': MARKS,
    'channels-engine.js · flushScopeNow · stashFor': MARKS,
    'channels-engine.js · wakeNow · deliverToConversation': MARKS,
    'channels-engine.js · wakeNow · stashFor': MARKS,
    'channels-outbound.js · receiptNow · deliverToConversation': 'no message: what became of the agent\'s own proposal',
    'channels-outbound.js · receiptNow · stashFor': 'no message: the same receipt, for its next turn',
  };
  /** a place marks: words filed say which conversations they hand (`handed:`), a delivery's function stamps after it */
  const placesOf = (src) => fns(src.replace(/^\s*(\/\/|\*|\/\*).*$/gm, '')).flatMap((f) => [...f.text.matchAll(/\bdeliver\.(stashFor|deliverToConversation)\((.*)$/gm)].map((m) => [`${f.name} · ${m[1]}`, (m[1] === 'stashFor' ? /\bhanded: /.test(m[2]) : /\bstampAgentRead\(/.test(f.text)) ? MARKS : 'no mark']));
  const FILES = { 'channels-engine.js': fs.readFileSync(path.join(REPO, ENGF), 'utf8'), 'channels-outbound.js': fs.readFileSync(path.join(REPO, 'src/server/channels-outbound.js'), 'utf8') };
  const found = (files) => Object.entries(files).flatMap(([name, src]) => placesOf(src).map(([k, m]) => [`${name} · ${k}`, m])).sort();
  const listed = Object.entries(PLACES).map(([k, v]) => [k, v === MARKS ? MARKS : 'no mark']).sort();
  ok(J(found(FILES)) === J(listed), `the ${listed.length} places that file or deliver a channel's words for an agent, each by its row (${listed.filter(([, m]) => m === MARKS).length} mark)`, { found: found(FILES), listed });
  const planted = found({ ...FILES, 'channels-engine.js': anchored(FILES['channels-engine.js'], '  async function noteRecall(', '  function sayNew(cid, text) {\n    deliver.stashFor(cid, { text });\n  }\n  async function noteRecall(', 'a new place') });
  ok(J(planted) !== J(listed) && planted.some(([k]) => k === 'channels-engine.js · sayNew · stashFor'), 'RED: a new place with no row is named', planted.filter(([k]) => !(k in PLACES)));
}

console.log('⑤ what a block only counted was handed to nobody; a part lists nothing; the mark never fails its caller');
/** one world, eight facts: [name, was the scene formed, what came, is it right] */
async function counted(mods) {
  const W = await world({ ...mods, scene: true }), S = W.eng.store.index, out = [];
  const fact = (name, formed, got, right) => out.push({ name, formed: !!formed, got, right: !!right });
  const same = (a, b) => J([...a].sort()) === J([...b].sort()), marked = () => Object.keys(marksOf(W));
  const handedAt = (k) => { const { handed } = FO.readsOf(S.peek(k).agentReads); return handed ? handed.at : 0; };
  const standing = (text) => TWELVE.filter((id) => text.includes(` — ${id}\n`)).map((id) => `im/${id}`);   // a conversation's heading in the block: «#### <title> — <id>»
  const twelve = async () => { W.clock += 61e3; await wipe(W); W.words = 'a line of some length, '.repeat(12); await W.news(...TWELVE); await W.news(...TWELVE); W.words = 'news'; };
  const flush = () => W.eng.flushScope('im', 'pattern', W.twelve, 'agent:agent-1');
  /** the index's two verbs the mark uses, failing for the mark alone (by who asks) */
  const failing = async (how, act) => {
    const real = { peek: S.peek, update: S.update }, mine = () => /\bstampAgentRead\b/.test(String(new Error('who asks').stack));
    if (how === 'write') S.update = (...a) => (mine() ? Promise.reject(Object.assign(new Error('no room in /a/folder'), { code: 'ENOSPC' })) : real.update.apply(S, a));
    else S.peek = (...a) => { if (mine()) throw Object.assign(new Error('a row at /a/folder'), { code: 'EROW' }); return real.peek.apply(S, a); };
    W.lines.length = 0;
    try { return await act(); } catch (e) { return { threw: String((e && e.code) || e) }; } finally { await written(W); Object.assign(S, real); }
  };
  const said = () => W.lines.filter((l) => l.includes('not marked'));
  try {
    {
      await twelve();
      const n = W.delivered.length, r = await flush(); await written(W);
      const text = W.delivered.length === n + 1 ? W.delivered[n].text : '', st = standing(text);
      fact('a rule\'s digest past its bound, delivered', r.ok && r.conversations === 12 && st.length > 0 && st.length < 12 && text.includes(`(${12 - st.length} more conversations elided`), { stands: st.length, marked: marked() }, same(marked(), st));
    }
    {
      await twelve(); W.refuse = true; const r = await flush(); W.refuse = false; await written(W);
      const e = W.list.stashPeek(AGENT.id)[0] || { text: '', about: {} }, st = standing(e.text), before = marked();
      const taken = W.take(); await written(W);
      fact('…refused, then taken by the agent\'s next turn', r.ok === false && r.stashed && taken === 1 && (e.about.keys || []).length === 12 && st.length > 0 && st.length < 12, { stands: st.length, before, marked: marked() }, !before.length && same(marked(), st));
    }
    {   // the watch's words could not be filed once (the hit waits, parked), and what waits is a count only
      W.clock += 61e3; const file = W.deliver.stashFor; W.deliver.stashFor = () => { throw new Error('full'); };
      await W.news('next'); W.deliver.stashFor = file;
      const parked = S.peek('im/next').pending.length;
      await S.update(() => { const en = S.entry('im', 'next', { create: false }); en.pending = []; en.pendingElidedBy = { 'agent:agent-1': 3 }; });
      await wipe(W); const carried = W.eng.carryParked(AGENT.id); await W.eng.settleWakes();
      const e = W.list.stashPeek(AGENT.id)[0] || { text: '' }, taken = W.take(); await written(W);
      fact('a watch\'s words with no message in them («3 older elided»), taken', parked === 1 && carried === 1 && taken === 1 && e.text.includes('(3 older elided)') && !/^> /m.test(e.text), marked(), !marked().length);
    }
    {
      W.clock += 61e3; await wipe(W); const n = W.delivered.length;
      await S.update(() => { const en = S.entry('im', 'wake', { create: false }); en.pending = []; en.pendingElidedBy = { 'agent:agent-1': 3 }; });
      const r = await W.eng.flushPending('im', 'wake', { kind: 'coalesce' }); await written(W);
      const text = W.delivered.length === n + 1 ? W.delivered[n].text : '';
      fact('a wake with no message in it', r.ok && text.includes('(3 older elided)') && !/^> /m.test(text), marked(), !marked().length);
    }
    {
      W.clock += 61e3; await wipe(W); await W.eng.readForAsync(AG, 'im', 'find-a', {}); await written(W);
      await W.news('find-a');
      let found = 0;
      for (const p of FIVE) { W.clock += 1000; found += (await W.eng.searchFor(asked(p), 'falcon', { adapterId: 'im' })).results.length; await written(W); }
      const rows = S.peek('im/find-a').agentReads, tag = FO.statusTag({ ...W.eng.digest({ keys: ['im/find-a'] }).conversations[0], assignment: null }, W.clock) || {};
      fact('five other agents\' searches after the page was read', found === 5 && rows.length === 5, { rows: rows.map((r) => r.name), tag }, tag.code === 'new-since-read' && tag.name === 'Worker');
    }
    {
      W.clock += 61e3; await wipe(W);
      const list = () => ({ first: W.eng.digest().attention.total, page: W.eng.rows({ view: 'focus' }).total });
      const before = list(), s = await W.eng.searchFor(AG, 'heron', { adapterId: 'im' }); await written(W);
      const after = list(), tag = FO.statusTag(W.eng.digest({ keys: ['im/quiet-1'] }).conversations[0], W.clock) || {};
      fact('a search over two rooms nothing lists', s.results.length === 2 && same(marked(), ['im/quiet-1', 'im/quiet-2']) && tag.part === true, { before, after, tag }, J(after) === J(before));
    }
    {
      W.clock += 61e3; await wipe(W);
      const page = await failing('write', () => W.eng.readForAsync(AG, 'im', 'page', {})), l1 = said();
      W.clock += 61e3; await W.news('digest'); const n = W.delivered.length;
      const wake = await failing('first step', () => W.eng.flushPending('im', 'digest', { kind: 'digest' })), l2 = said();
      fact('a mark that cannot be written, and one whose first step throws after a wake went', W.delivered.length === n + 1, { page: page.threw || page.ok, l1, wake: wake.threw || wake.ok, l2 },
        page.ok && page.records.length === 6 && wake.ok === true && J([l1, l2]) === J([["[channels] an agent's read of 1 conversation(s) was not marked: ENOSPC"], ["[channels] an agent's read of 1 conversation(s) was not marked: EROW"]]));
    }
    {
      W.clock += 61e3; await wipe(W); await W.news('next');
      const got = W.list.drainStash(AGENT.id), t0 = W.clock; await written(W); const m0 = handedAt('im/next');
      W.clock += 61e3; const n = W.events.length; W.list.restoreStash(AGENT.id, got); await written(W);
      const back = W.waiting(), m1 = handedAt('im/next'), told = W.events.slice(n).filter((m) => m.type === 'channels-updated' && (m.changedKeys || []).includes('im/next')).length;
      W.clock += 61e3; W.take(); await written(W);
      fact('a frame that comes back after its hand-over', got.length === 1 && back === 1, { m0: m0 - t0, m1: m1 - t0, told, m2: handedAt('im/next') - W.clock }, m0 === t0 && m1 === t0 && told === 0 && handedAt('im/next') === W.clock);
    }
  } finally { await W.stop(); }
  return out;
}
{
  for (const r of await counted()) ok(r.formed && r.right, `${r.name}: ${J(r.got).slice(0, 260)}`, r);
  // by its id, never by its place: a conversation with no message is left out of the text
  const FILF = 'src/channel-filter.js', FSRC = fs.readFileSync(path.join(REPO, FILF), 'utf8');
  const two = (F) => { const shown = []; F.renderScopeDigestBlock({ groups: [{ title: 'A', convId: 'a', hits: [] }, { title: 'B', convId: 'b', hits: [{ record: { text: 'x', at: 1, author: { name: 'Ada' } }, why: [] }] }] }, { shown }); return shown; };
  ok(J(two(require(path.join(REPO, FILF)))) === J(['b']), 'the renderer says which conversations it showed by their ids: one with no message in the block is not among them');
  ok(J(two(MUT.load(FILF, anchored(FSRC, 'showed.push(g.convId);', 'showed.push(groups[shown - 1].convId);', 'by-place'), 'by-place'))) === J(['a']), 'RED: said by its place, the wrong conversation would be marked');
  // …and a digest whose FIRST conversation alone is past the bound shows none: the agent gets the head, the count and the hint, nobody is marked
  const none = (F) => { const shown = [], hit = (text) => [{ record: { text, at: 1, author: { name: 'Ada' } }, why: [] }]; const text = F.renderScopeDigestBlock({ groups: [{ title: 'A', convId: 'a', hits: hit('long '.repeat(60)) }, { title: 'B', convId: 'b', hits: hit('x') }] }, { shown, budget: 420 }); return { shown, count: text.includes('(2 more conversations elided'), head: text.startsWith('### Channel digest') && text.includes('2 conversations, 2 messages'), hint: text.includes('Read more: '), long: text.includes('long long') }; };
  const no = none(require(path.join(REPO, FILF))), noR = none(MUT.load(FILF, anchored(FSRC, '    if (bytes(next + closing) > budget) break;\n', '    if (bytes(next + closing) > budget) { if (Array.isArray(showed)) showed.push(g.convId); break; }\n', 'the one that did not fit'), 'said-before-it-fits'));
  ok(J(no) === J({ shown: [], count: true, head: true, hint: true, long: false }) && J(noR.shown) === J(['a']), 'a digest whose first conversation alone is past its bound shows none, and says so by its count; RED (said before it fits): the one that is not in the text would be marked', { no, noR });
  const eng = (tag, edits) => ({ ENGM: MUT.load(ENGF, edits.reduce((src, [from, to]) => anchored(src, from, to, tag), ESRC), tag) });
  const HERE = '[`${rec.id}/${convId}`]', FOCF = 'src/channel-focus.js';
  const listsParts = () => MUT.write(FOCF, anchored(anchored(fs.readFileSync(path.join(REPO, FOCF), 'utf8'), 'return tag && tag.part === true ? null : tag;', 'return tag;', 'part-lists'), 'within(tailReadAt(r), now, FOCUS_WINDOW_MS)) return true;', 'within(r.at, now, FOCUS_WINDOW_MS)) return true;', 'part-lists'), 'part-lists');
  const COPIES = [
    ['a digest that marks and files every conversation it held', () => eng('held-all', [['if (ok) stampAgentRead(shownKeys, readerOf(', 'if (ok) stampAgentRead(held.map((h) => h.key), readerOf('], ['handed: shownKeys,', 'handed: held.map((h) => h.key),']]), ['a rule\'s digest past its bound, delivered', '…refused, then taken by the agent\'s next turn']],
    ['a block that marks whatever stands in it, and a plain newest five', () => eng('no-message', [[`handed: fresh.length ? ${HERE} : [],`, `handed: ${HERE},`], ['if (ok && hits.length) stampAgentRead(', 'if (ok) stampAgentRead('], ['en.agentReads = keptReads([row,', 'en.agentReads = ((l, m) => l.sort((a, b) => b.at - a.at).slice(0, m))([row,']]), ['a watch\'s words with no message in them («3 older elided»), taken', 'a wake with no message in it', 'five other agents\' searches after the page was read']],
    ['a list that a part alone puts a conversation on, and a mark with no guard of its own', () => eng('part-lists-unguarded', [["const FO = require('../channel-focus.js');", `const FO = require(${J(listsParts())});`], ['    } catch (err) { unmarkedRead(n, err); }\n', '    } finally { }\n']]), ['a search over two rooms nothing lists', 'a mark that cannot be written, and one whose first step throws after a wake went']],
    ['a waiting list and an engine that mark at any event', () => ({ ...eng('any-event', [["if (ev !== 'drained') return;\n    const keys", 'const keys']]), DELM: MUT.load(DELF, anchored(DSRC, "(e.ref || (['drained', 'evicted', 'dropped'].includes(ev) && e.about))", '(e.ref || e.about)', 'any-event'), 'any-event') }), ['…refused, then taken by the agent\'s next turn', 'a frame that comes back after its hand-over']],
  ];
  for (const [what, make, want] of COPIES) {
    const r = await counted(make()), red = r.filter((x) => !x.right).map((x) => x.name), unformed = r.filter((x) => !x.formed).map((x) => x.name);
    ok(!unformed.length && J(red) === J(want), `RED: ${what} — ${red.join(' · ') || 'nothing red'}`, { red, want, unformed });
  }
}

for (const r of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 24 })) ok(r.pass === true, 'tree: ' + r.name, r.pass ? undefined : r.detail);
report();
