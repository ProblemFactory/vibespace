// scripts/lib/looks-panel.mjs — A CHANNELS ENGINE OVER THE WORLD OF THE LOOK (lane hub-loop-stalls, B-54e3 c3a): test-spend-looks-owed's own fixture, moved here so that
// test-held-deliver-press has the same one — the real channels engine over one made-up account, its deliverer, guard and hand-over the rig's (payer-world.mjs, looks-world.mjs), and a
// second conversation with a turn out on the watcher's own account. Every account, room and message is made up. Each suite has its own check.
import { scratch } from '../scratch.mjs';
import { untilFact } from './disk-answers.mjs';
import { REPO, sleep, until, GUARD, wakeRig } from './payer-world.mjs';
import { talks } from './looks-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = scratch('looks-panel'), ENGF = 'src/server/channels-engine.js', J = (x) => JSON.stringify(x);
/** what `p` came to within `n` short waits: { v }, or null while it still waits (a delivery that waits for an account holds its call ten seconds: LEDGER_WAIT_MS) */
const soon = async (p, n = 1500) => { let got = null; p.then((v) => { got = { v }; }, (e) => { got = { v: { threw: String((e && e.message) || e) } }; }); for (let i = 0; i < n && !got; i++) await sleep(2); return got; };
const shortly = async (fn) => { const was = GUARD.LEDGER_WAIT_MS; GUARD.LEDGER_WAIT_MS = 25; try { return await fn(); } finally { GUARD.LEDGER_WAIT_MS = was; } };

/** one made-up account, its rooms in the leg's hand, watched by the conversation of the rig; the real channels engine over the rig's own deliverer. `rooms`: how many (the first one has the news);
 *  `grain`: whose row the watcher is, the conversation's, the account's or a rule's; `everyone`: it is an «All agents» row; `digest`: told once in a window; `todos`: the For you list a held digest is filed on;
 *  `from`: the panel of the hub before this one, over whose files this one starts */
let folders = 0;
async function panel(R, { ENGM = require(path.join(REPO, ENGF)), cap = 1, perHour = 0, rooms = 1, grain = 'conversation', everyone = false, digest = false, todos = null, from = null } = {}) {
  const CH = require(path.join(REPO, 'src/channels/index.js')), REC = require(path.join(REPO, 'src/channel-record.js')), fake = require(path.join(REPO, 'src/channels/fake.js')), F = require(path.join(REPO, 'src/channel-filter.js'));
  const dataDir = from ? from.dataDir : path.join(ROOT, `panel${++folders}`), quiet = { info() { }, log() { }, debug() { }, error() { }, warn() { } }, W = { clock: Date.now(), n: 0, lines: [], said: [] }, ROOMS = Array.from({ length: rooms }, (_, i) => (i ? `room${i + 1}` : 'room'));
  const recs = from ? from.recs : [{ vendorId: 'room-m0', at: W.clock - 60e3, author: { id: 'u1', name: 'Ada', isSelf: false, isBot: false }, text: 'hello' }];
  fs.mkdirSync(path.join(dataDir, 'channels'), { recursive: true });
  if (!from) fs.writeFileSync(path.join(dataDir, 'channels', 'adapters.json'), J({ v: 1, adapters: [{ id: 'im', kind: 'im', label: 'im', enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: { enabled: false, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null }, scan: null }] }));
  const registry = CH.createChannelRegistry(), rec = (m, room = 'room') => REC.makeRecord({ adapterId: 'im', convId: room, vendorId: m.vendorId, at: m.at, author: m.author, text: m.text, attachments: [], threadKey: null, replyTo: null, root: null, raw: {} });
  registry.register({ kind: 'im', caps: { ...fake.fakePoll.caps, receive: 'poll', olderHistory: 'page', budget: { unit: 'request', default: 100000, settingKey: null, metered: true } }, create: () => ({
    auth: { async state() { return { state: 'connected', expiresAt: null, scopes: ['x'], why: null }; } },
    async listConversations() { return { conversations: ROOMS.map((id) => REC.makeConversation({ id, title: id === 'room' ? 'A made-up room' : `A made-up room (${id})`, kind: 'group', lastAt: (id === 'room' ? recs[recs.length - 1] : recs[0]).at })), cursor: null, complete: true }; },
    async convCaps() { return { read: 'yes', sendAs: [], why: 'read-only-mailbox', at: Date.now() }; },
    async history(id, { anchor = null, limit = 50 } = {}) { const all = id === 'room' ? recs : recs.slice(0, 1), from = anchor ? all.findIndex((m) => m.vendorId === anchor) + 1 : 0, page = all.slice(from, from + limit); return { records: page.map((m) => rec(m, id)), anchor: page.length ? page[page.length - 1].vendorId : anchor, reachedAnchor: from + limit >= all.length, complete: from + limit >= all.length }; },
    async older() { return { records: [], exhausted: true }; },
  }) });
  const eng = ENGM.create({ dataDir, registry, env: {}, now: () => W.clock, broadcast: (m) => W.said.push(m), serverSetting: () => undefined, ...(todos ? { userTodos: todos } : {}), liveSessions: () => [{ cid: R.cid, name: 'Worker', groups: [] }], deliver: R.deliver, log: { ...quiet, log: (...a) => W.lines.push(a.join(' ')) } });
  await eng.pass('im', { force: true });
  const principal = everyone ? { kind: 'everyone', id: '*' } : { kind: 'agent', id: R.cid, name: 'Worker' }, lists = { access: [{ principal, authority: 'draft' }], watchers: [{ principal, mode: 'all', delivery: 'wake', notify: digest ? 'digest' : 'wake', digestMinutes: 60, dailyWakeCap: cap }] };
  const at = grain === 'conversation' ? ROOMS.map((convId) => ({ kind: 'conversation', convId })) : [{ kind: grain === 'rule' ? 'pattern' : 'account' }];
  if (!from) for (const g of at) { const set = await eng.setGrain('im', g, { ...(grain === 'rule' ? { pattern: { match: 'any', rules: [{ kind: 'title', value: 'made-up room' }] } } : {}), ...lists }, { person: true }); if (!set.ok) throw new Error(`FIXTURE: the rooms are not watched — ${J(set)}`); }
  const entry = () => eng.store.index.entry('im', 'room', { create: false });
  if (perHour) await eng.store.index.update(() => { const e = entry(); e.options = { ...(e.options || {}), wakesPerHour: perHour }; });
  /** a message arrives in the room, `ms` after the last one → the engine's pass over it, its wakes ended */
  const news = async (ms = 61e3) => { W.clock += ms; W.n++; recs.push({ vendorId: `room-n${W.n}`, at: W.clock - 500, author: { id: 'u2', name: 'Brook', isSelf: false, isBot: false }, text: `made-up news ${W.n}` }); await eng.refresh('im', 'room'); await eng.settleWakes(); };
  const holder = () => (grain === 'conversation' ? entry() : grain === 'account' ? (eng.store.index.table('accountAssignments') || {}).im : Object.values(eng.store.index.table('patternAssignments') || {})[0]);
  const rows = () => { const w = ((holder() || {}).watchers || [])[0], st = w && w.stats; return st ? (everyone ? Object.values(st.fan || {}).flatMap((f) => f.wakes || []) : st.wakes || []) : []; }, written = async () => { await eng.store.index.update(() => { }); await sleep(1); };
  const pk = `agent:${R.cid}`;
  /** the hub starts with old words waiting in each room: too old to go by themselves, a person decides → the decisions on For you, in the rooms' order */
  const heldSince = async (days = 3) => {
    await eng.store.index.update(() => { for (const id of ROOMS) { const e = eng.store.index.entry('im', id, { create: false }); e.pending = [...(e.pending || []), { record: rec({ vendorId: `${id}-old`, at: W.clock - days * 86400e3, author: { id: 'u3', name: 'Cleo' }, text: `old words of ${id}` }, id), why: [{ kind: 'all' }], at: W.clock - days * 86400e3, road: 'wake', for: pk }]; } });
    eng.start(); const open = () => (eng.store.index.table('watchRequests') || []).filter((r) => r && r.kind === 'held' && r.status === 'open');
    if (!(await until(() => open().length >= (grain === 'conversation' ? ROOMS.length : 1), 400))) throw new Error(`FIXTURE: nothing is held — ${J(open())}`);
    return open().sort((x, y) => (x.held.convs[0].id < y.held.convs[0].id ? -1 : 1));
  };
  /** the first room's row on a page that is open and asks for nothing: as the engine last sent it */
  const page = () => W.said.flatMap((m) => (m.digest && m.digest.conversations) || []).filter((c) => c.id === 'room').pop() || null;
  return { eng, W, dataDir, recs, page, news, rows, written, pk, heldSince, request: (id) => (eng.store.index.table('watchRequests') || []).find((r) => r && r.id === id) || null, counts: () => rows().filter(F.wakeCounts).length, of: () => (((entry().stats || {}).wakes) || []).filter(F.wakeCounts).length, stop: async () => { try { await eng.stop(); } catch { } } };
}
/** `b` has a turn out on the account that `a`, the watcher, is billed to */
async function busy({ Dl = null, Sh = null } = {}) { const t = await talks(2), [a, b] = t.all, at = { eng: null }, R = wakeRig(a, t.H, { live: true, channels: () => at.eng, ...(Dl ? { Dl } : {}), ...(Sh ? { Sh } : {}) }); t.yes(b); return { t, a, b, R, at, lift: async () => { await t.spoke(b); await t.again(); }, handed: async (n) => { for (let i = 0; i < 60 && R.posts.length < n; i++) { await R.run(50); await sleep(2); }
  if (R.posts.length >= n) await untilFact(() => !R.view.inFlight(R.cid), 'the end of a hand-over', { step: () => R.run(0) });   // behind the post its record lands on the disk, then what went is taken out of the list and the row has its stamp (主开发 r18391)
  await R.run(50); } }; }

export { soon, shortly, panel, busy, ENGF };
