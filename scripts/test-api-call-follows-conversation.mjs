#!/usr/bin/env node
// test-api-call-follows-conversation — A RAW API CALL THAT WAITS FOR THE PERSON GOES ON WITH ITS CONVERSATION (row B-8e40's second half, lane bl-fleet, 主开发 r16934). Its record keeps the id
// the conversation had when it asked; a resume may give that conversation another one, and its API access moves along. Whose the call is NOW is asked at each door, as a draft's is
// (test-draft-follows-conversation): the conversation that went on, and that one alone. The real orchestrator and its cards, over the real grants and the real list of those changes.
//   ① a waiting call is not ended by the change; approved, it runs by the access of the id of now; how it ended goes there, once
//   ② read back by the conversation that went on, not by the old id opened again; two changes in a row
//   ③ how many wait is counted a conversation, by the id of now
//   ④ the list held unread: nothing filed, nothing run, nothing ended, one answer to everyone; what a card owes its conversation goes out once at the lift
//   ⑤ a change the list does not show: refused by name, the card stays; how it ended is sent to nobody
//   ⑥ the person's page · ⑦ the hour · ⑧ a redirected call filed again · ⑨ what a press gives for longer than the one call: always, an hour, a new card · ⑩ how it ended, where the id changes on the way
// Each law has its red control: a copy with that law taken out, put to the same legs.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored, landingWriter } from './scratch.mjs';   // FIRST after node's own (§113)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), at = (f) => path.join(REPO, f), { ok, report } = checker();
const DIR = scratch('api-follows'); fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true }); process.on('exit', () => { try { fs.rmSync(DIR, { recursive: true, force: true }); } catch { } });
const API = 'src/server/channel-api.js', CARDS = 'src/server/channel-api-cards.js', M = mutantCopies('api-follows', REPO);
const HOLD = require(at('src/server/groups-hold.js')), WIRE = require(at('src/server/task-groups-wiring.js')), GRANTS = require(at('src/server/grants-store.js')), CGM = require(at('src/server/channels-grants.js')), ACL = require(at('src/channel-acl.js')), LARK = require(at('src/channels/lark.js')), F = require(at('src/channel-api.js')), TM = require(at('src/task-membership.js')), CHIP = require(at('src/outbox-chip.js')), { TaskGroupManager } = require(at('src/task-groups.js'));
/** a copy with one law taken out ([its line, what stands there instead]…) */
const red = (file, tag, ...edits) => M.load(file, edits.reduce((t, [a, b]) => anchored(t, a, b, tag), fs.readFileSync(at(file), 'utf8')), tag);
const OLD = 'conv-1', NEW = 'conv-2', THIRD = 'conv-3', OTHER = 'conv-9', CRED = 'lark-1', who = (id) => ({ kind: 'agent', id, name: 'Worker', groups: [] });
const WRITE = { cred: CRED, method: 'POST', path: '/open-apis/im/v1/messages', headers: { 'content-type': 'application/json' }, body: Buffer.from('{"receive_id":"oc_1","msg_type":"text"}') }, GONE = (i) => ({ cred: CRED, method: 'DELETE', path: `/open-apis/drive/v1/files/fld${i}` }), READ = { cred: CRED, method: 'GET', path: '/open-apis/im/v1/chats' };
const UPLOAD = (i) => ({ cred: CRED, method: 'POST', path: '/open-apis/drive/v1/files/upload_all', headers: { 'content-type': 'multipart/form-data; boundary=zz' }, body: Buffer.from(`--zz\r\nContent-Disposition: form-data; name="file"; filename="photo-${i}.jpg"\r\nContent-Type: image/jpeg\r\n\r\nJPG${i}\r\n--zz--\r\n`) });
const J = JSON.stringify, beat = () => new Promise((z) => setTimeout(z, 3)), turns = async (k = 12) => { for (let i = 0; i < k; i++) await new Promise((z) => setImmediate(z)); };

let n = 0;
async function world({ api: Orch = require(at(API)), cards: Cards = require(at(CARDS)), fetch = null } = {}) {
  const dir = path.join(DIR, `g${++n}`), quiet = { log() { }, info() { }, warn() { }, error() { } }; fs.mkdirSync(path.join(dir, 'home'), { recursive: true });
  const tasks = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home'), onChange: () => HOLD.noteChange() }), st = { held: false, tier: null, ladder: null };
  HOLD.setHeld(() => st.held); HOLD.setNames(HOLD.namesOver({ getTasks: () => tasks }));
  const grants = GRANTS.create({ memory: true }), CG = CGM.create({ grants }), sent = [], told = [], events = []; let cards = null;
  const engine = {
    apiAccounts: () => [{ id: CRED, kind: 'lark', label: 'Lark · ops' }], apiGrants: () => CG.apiGrants(), apiTierFor: (ctx, cred) => { if (st.tier) st.tier(); return ACL.effectiveApi(ctx, cred, CG.apiGrants()); },
    setApiGrants: async (cred, rows) => ({ ...CG.setApiRows(cred, rows, { by: 'user' }), rows: CG.apiGrants() }), setApiWindow: async (cred, p, fn, o) => CG.setApiWindow(cred, p, fn, o), apiWindows: () => CG.apiWindows(), apiEntryOf: (cred, p) => CG.apiEntryOf(cred, p),
    apiCredential: (id) => (id === CRED ? { id, kind: 'lark', api: LARK.API_ROW, label: 'Lark · ops', source: 'channels', bearer: async () => 'u-TOKEN', gate: () => null, charge() { }, rateLimited() { } } : null),
  };
  const api = Orch.create({ dataDir: dir, engine, fetchFn: async (url, init) => { sent.push(String(url)); return fetch ? fetch(url, init) : new Response('{"code":0}', { status: 200, headers: { 'content-type': 'application/json' } }); }, broadcast: (m) => { events.push(m); if (cards) cards.onUpdate(m); }, writer: landingWriter(), log: quiet });
  cards = Cards.create({ dataDir: dir, api, deliver: { deliverToConversation: async (cid, text, opts) => { told.push({ cid, text, opts }); return st.ladder ? st.ladder() : { ok: true }; }, stashFor: (cid) => { told.push({ cid, stashed: true }); return { stored: true }; } }, writer: landingWriter(), timer: false, log: quiet });
  const W = { api, cards, tasks, CG, sent, told, events, dir, st, of: (id) => api.ownerView().proposals.find((p) => p.id === id), rec: (id) => cards.records().find((p) => p.id === id), all: () => api.ownerView().proposals.length,
    /** who holds «asks before it writes» there now, each by an entry of its own */
    tiers: (ids) => api.setTiers(CRED, ids.map((id) => ({ principal: { kind: 'agent', id, name: 'Worker' }, tier: 'write-ask' })), { by: 'user' }),
    /** a resume gave the conversation another id: THE ONE hook hears it, and moves what it moves in the hub (its API access among them). The clock goes on before anything is asked: in the change's own millisecond the old id is still
     *  the conversation that has just left it */
    change: (oldId = OLD, newId = NEW) => { const s = { backend: 'claude', claudeSessionId: newId }, f = WIRE.followIdChange({ session: s, oldId, newId, copy: true }, { activeSessions: new Map([['s-now', s]]), tasks, grants, keyOf: (_s, id) => `claude:${id}`, log() { } }), at = Date.now(); while (Date.now() === at); return f; },
    hold: (v) => { st.held = v; HOLD.noteChange(); }, asked: async (id, req = WRITE) => (await api.call(who(id), req)).proposal.id, passes: async () => { for (let i = 0; i < 3; i++) { await turns(); await cards.sync(); } },
    approve: (id, o = {}) => api.approve(id, { digest: W.of(id).digest, ...o }), toldTo: () => told.map((d) => d.cid).join(), mute: () => { cards.stop(); cards = null; }, end: () => { if (cards) cards.stop(); api.close(); } };
  await W.tiers([OLD]); return W;
}
const word = (r) => (r && r.ok ? (r.proposal && r.proposal.status) || 'ok' : (r && r.code) || 'nothing'), tellOf = (W) => ({ told: W.toldTo(), wakes: W.told.filter((d) => !(d.stashed || (d.opts && d.opts.noWake === true))).length });

// the laws taken out, by their lines
const ASK = "const SB = require('./stored-by.js'), { namesNow, whenNames } = require('./groups-hold.js');", FILED_ID = red(API, 'api-filed-id', [ASK, "const SB = require('./stored-by.js'), namesNow = null, { whenNames } = require('./groups-hold.js');"]);   // the release: nobody asks the list
const ASKER_FILED = red(API, 'api-asker-filed', ['const askerCtx = (p) => { const who = askerNow(p); return', 'const askerCtx = (p) => { const who = {}; return']);
const LIVE_FILED = red(CARDS, 'api-live-filed', ['id: p.convNow || p.principal.id, name:', 'id: p.principal.id, name:']);

console.log('① the call that waits, and how it ended');
{
  const leg = async (o) => { const W = await world(o), id = await W.asked(OLD); await W.passes(); const f = W.change(); await W.passes();
    const out = { scene: f.verdict.go === true && f.moved.grantRows === 1, waits: W.of(id).status, why: W.of(id).decidedBy || null }; await W.tiers([NEW, OLD]);   // …and the old id opened again beside it, with access of its own
    out.press = word(await W.approve(id)); await W.passes(); await W.passes(); Object.assign(out, { ends: W.of(id).status, sent: W.sent.length, by: W.of(id).conv }, tellOf(W)); W.end(); return out; };
  const g = await leg(); ok(g.scene, '① (the scene) a call filed under the old id waits; a resume gave its conversation another one, and its API access moved along', g);
  ok(g.waits === 'pending' && g.press === 'ran' && g.ends === 'ran' && g.sent === 1, '① it goes on waiting; the person approves it, and it runs once', g);
  ok(g.told === NEW && g.wakes === 0 && g.by === OLD, '① how it ended goes to the conversation that asked, under the id it has now, once, and wakes nobody, though the old id runs again; the record goes on saying who asked', g);
  const r = await leg({ api: FILED_ID }); ok(r.scene && r.waits === 'rejected' && r.why === 'withdrawn' && r.sent === 0 && r.told === OLD, '① RED, the filed id alone (the release): the call is ended as if its access had been taken away, and the old id is told', r);
  const l = await leg({ cards: LIVE_FILED }); ok(l.waits === 'rejected' && l.why === 'withdrawn' && l.told === NEW, '① RED, the cards ask for the access of the filed id: ended the same way', l);
}
{
  const leg = async (o) => { const W = await world(o), id = await W.asked(OLD); W.change(); const press = word(await W.approve(id)), out = `${press} ${W.of(id).status} ${W.sent.length}`; W.end(); return out; };
  const g = await leg(), r = await leg({ api: ASKER_FILED }); ok(g === 'ran ran 1', '① approved right after the change: judged by the access of the id of now', g); ok(r === 'api_not_granted failed 0', '① RED, judged by the filed id: the card is used up on «no longer holds API access»', r);
}

console.log('② read back');
{
  const readBack = async (o, twice = false) => { const W = await world(o), id = await W.asked(OLD); W.change(); if (twice) { await beat(); W.change(NEW, THIRD); } await W.tiers([NEW, OLD, OTHER, THIRD]);
    const q = (x, p = id) => { const r = W.api.proposalFor(who(x), p); return r.ok ? r.proposal.status : `${r.code} ${r.error}`; }, none = q(OTHER, 'api-none'), out = [q(OLD), q(NEW), q(THIRD), q(OTHER)].map((x) => (x === none ? '-' : x)).join(); W.end(); return out; };
  const g = await readBack(), t = await readBack({}, true), r = await readBack({ api: FILED_ID });
  ok(g === '-,pending,-,-', '② the conversation that went on reads its call back; the old id opened again, and any other, is told what it is told of a call that is not there', g);
  ok(t === '-,-,pending,-', '② two changes in a row: the third id is the one that asked, and the one in between is not', t);
  ok(r === 'pending,-,-,-', '② RED, the filed id alone (the release): the old id opened again reads it, and the one that asked is told there is none', r);
}

console.log('③ how many wait');
{
  const leg = async (o) => { const W = await world(o); for (let i = 0; i < F.PENDING_MAX; i++) await W.asked(OLD, GONE(i)); W.mute(); W.change(); await beat(); await W.tiers([NEW, OLD]);
    const out = [word(await W.api.call(who(NEW), GONE('x'))), word(await W.api.call(who(OLD), GONE('y'))), W.all() - F.PENDING_MAX].join(); W.end(); return out; };
  const g = await leg(), r = await leg({ api: FILED_ID });
  ok(g === 'api_budget,api_pending,1', `③ ${F.PENDING_MAX} calls of one conversation wait: under its new id it files no more, and the old id opened again files its own`, g); ok(r === 'api_pending,api_budget,1', '③ RED, counted by the filed id: the one that went on starts anew, and the old id opened again pays for it', r);
}

console.log('④ the list held unread');
{
  const leg = async (o) => { const W = await world(o), id = await W.asked(OLD), more = await W.asked(OLD, GONE(1)); W.change(); await W.tiers([NEW, OTHER]); await W.passes(); W.hold(true);
    const q = (x, p) => { const r = W.api.proposalFor(who(x), p); return r.ok ? r.proposal.status : r.code; }, out = { doors: [q(NEW, id), q(OLD, id), q(OTHER, id), q(OTHER, 'api-none')].join(), files: word(await W.api.call(who(NEW), WRITE)), all: W.all(), read: word(await W.api.call(who(NEW), READ)) };
    out.press = word(await W.approve(more)); await W.passes(); out.stays = W.of(more).status; out.sent = W.sent.length; await W.api.reject(id, { by: 'user' }); await W.passes(); out.early = W.toldTo(); W.hold(false); for (let i = 0; i < 80 && !W.told.length; i++) await beat(); out.lift = W.toldTo(); W.hold(false); await W.passes(); out.told = W.toldTo(); W.end(); return out; };
  const g = await leg(); ok(g.doors === Array(4).fill('owner_unread').join() && g.files === 'owner_unread' && g.all === 2 && g.read === 'ok', '④ its own call, another\'s, and one that is not there: one answer, by name; a new one is refused by name, with nothing filed; a read runs as ever', g);
  ok(g.press === 'groups_unreadable' && g.stays === 'pending' && g.sent === 1, '④ the person approves one meanwhile: nothing runs, the card stays and says so, and no pass ends it', g);
  ok(g.early === '' && g.lift === NEW && g.told === NEW, '④ what a card owes its conversation waits, and goes out once when the list reads, to the id of now', g);
  const u = await leg({ api: red(API, 'api-ends-unread', ['const askerUnsaid = (p) => { const who = askerNow(p); return', 'const askerUnsaid = (p) => { const who = { id: p.conv }; return']) }); ok(u.press === 'api_not_granted' && u.stays === 'failed', '④ RED, «no access» of the filed id taken for an answer: the card is used up', u);
  const o = await leg({ api: red(API, 'api-owed-forgotten', ['if (said === askersSaid && !askersOwed) return;', 'if (said === askersSaid) return;']) }); ok(o.early === '' && o.lift === '', '④ RED, only a change is told and not the end of the hold: what is owed waits for the next pass, whenever that is', o);
  // …held again while a word is on its way to a conversation that cannot take it now: it is not left under the last id known, for the change may be one nobody has heard yet
  const midway = async (o2) => { const W = await world(o2), id = await W.asked(OLD); await W.passes(); W.st.ladder = () => { W.hold(true); return { ok: false }; }; await W.api.reject(id, { by: 'user' }); await W.passes();
    const out = { asked: W.told.length > 0, left: W.told.filter((d) => d.stashed).map((d) => d.cid).join() }; W.st.ladder = null; W.change(); W.told.length = 0; W.hold(false); for (let i = 0; i < 80 && !W.told.length; i++) await beat(); await W.passes(); out.then = W.toldTo(); W.end(); return out; };
  const mid = await midway(), MID = await midway({ cards: red(CARDS, 'api-held-midway', ['if (w1.unread) return;', '']) });
  ok(mid.asked && mid.left === '' && mid.then === NEW, '④ …held again while it is on its way: told to nobody yet, and once the list reads to the id of now', mid); ok(MID.left === OLD && MID.then === '', '④ RED, the last id known: it waits under that one, and the conversation that went on never hears it', MID);
}
{
  // the list goes while the call's body is being written to its own file: asked again after it
  const leg = async (o) => { const W = await world(o), dir = path.join(W.dir, 'channels', 'api-bodies'), bodies = () => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.body')).length : 0);
    W.st.tier = () => { if (!W.st.held && bodies()) W.hold(true); }; const r = word(await W.api.call(who(OLD), WRITE)); W.st.tier = null; for (let i = 0; i < 200 && r === 'owner_unread' && bodies(); i++) await turns(2); const out = `${r} ${W.all()} ${bodies()} ${W.st.held}`; W.end(); return out; };
  const g = await leg(), r = await leg({ api: red(API, 'api-asked-once', [': w2.no ? w2.no : w2.n >=', ': w2.n >=']) }); ok(g === 'owner_unread 0 0 true', '④ …and where the hold comes while the call\'s body is being kept: refused, nothing filed, its body gone', g); ok(r === 'api_pending 1 1 true', '④ RED, asked once: filed past the bound nobody could count', r);
}

{
  // a change that lands while the call's body is being kept: it came in under the id it had then
  const leg = async (o) => { const W = await world(o), dir = path.join(W.dir, 'channels', 'api-bodies'), bodies = () => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.body')).length : 0); let crossed = false; W.mute(); await W.api.setTiers(CRED, [{ principal: { kind: 'everyone', id: '*' }, tier: 'write-ask', allWrite: true }], { by: 'user' });   // (access of the id's own would have moved with it, and the call be refused)

    W.st.tier = () => { if (crossed || !bodies()) return; crossed = true; const t = Date.now(); while (Date.now() === t); W.change(); const u = Date.now(); while (Date.now() === u); }; const r = await W.api.call(who(OLD), WRITE); W.st.tier = null;
    const out = `${crossed} ${word(r)} ${r.ok ? '' : r.proposal ? [OLD, NEW].filter((x) => W.api.proposalFor(who(x), r.proposal.id).ok).join() : 'none'}`; W.end(); return out; };
  const g = await leg(), r = await leg({ api: red(API, 'api-filed-late', ['why: vd.why, id: nid, bodyFile, at: cameAt }).id;', 'why: vd.why, id: nid, bodyFile }).id;']) });
  ok(g === `true api_pending ${NEW}`, '④ …and where the id changes in that very time: the call is the conversation\'s that went on, for it came in before', g); ok(r === `true api_pending ${OLD}`, '④ RED, filed as of when it was written down: it falls to the old id, opened again', r);
}

console.log('⑤ a change the list does not show');
{
  const leg = async (o) => { const W = await world(o), id = await W.asked(OLD), t = W.of(id).at, map = W.tasks._state.later || (W.tasks._state.later = {}); await W.tiers([OLD, NEW, OTHER]); TM.laterMove(map, `claude:${OLD}`, `claude:${NEW}`, t - 5, t + 5); HOLD.noteChange();
    const q = (x) => { const r = W.api.proposalFor(who(x), id); return r.ok ? r.proposal.status : r.code; }, out = { scene: !!W.tasks.ownersNow([{ id: OLD, at: t, kept: true }])[0].maybe, doors: [q(OLD), q(NEW), q(OTHER)].join() };
    await W.tiers([NEW, OTHER]); await W.passes(); out.waits = W.of(id).status; if (out.waits === 'pending') { out.press = word(await W.approve(id)); out.stays = W.of(id).status; } await W.api.reject(id, { by: 'user' }); await W.passes(); Object.assign(out, { sent: W.sent.length }, tellOf(W)); W.end(); return out; };
  const g = await leg(); ok(g.scene && g.doors === 'owner_not_shown,owner_not_shown,not-found', '⑤ a change learned from the records at an update: both that it may be are refused by name, and another hears what it hears of any call that is not its own', g);
  ok(g.waits === 'pending' && g.press === 'owner_not_shown' && g.stays === 'pending' && g.sent === 0, '⑤ the id it was asked under has no access any more: no pass ends the card, and an Approve is refused by name and leaves it', g);
  ok(g.told === '', '⑤ how it ended is sent to nobody on a guess', g);
  const l = await leg({ cards: red(CARDS, 'api-live-guess', ['if (p.convUnsaid) return null;', '']) }); ok(l.scene && l.waits === 'rejected', '⑤ RED, a card judged by an access nobody can name: it is ended', l);
  const s = await leg({ cards: red(CARDS, 'api-told-guess', ["if (p.convUnsaid === 'unread') return;", ''], ["if (p.convUnsaid) { st.receipt = { at: now(), how: 'kept',", "if (false) { st.receipt = { at: now(), how: 'kept',"]) }); ok(s.told === OLD, '⑤ RED, the filed id taken where nothing shows it: somebody is told', s);
}

{
  // a list that keeps its newest changes alone says «maybe» of everything older: said to those it names, and to one that has access there anyway
  const leg = async (o) => { const W = await world(o), id = await W.asked(OLD), t = W.of(id).at, map = W.tasks._state.later || (W.tasks._state.later = {}); W.mute(); for (let i = 0; i <= TM.LATER_MAX; i++) TM.laterMove(map, `claude:x${i}`, `claude:y${i}`, t + 1 + i); const gone = TM.laterBound(map); HOLD.noteChange(); await W.tiers([OLD, OTHER]);
    const q = (x) => { const r = W.api.proposalFor(who(x), id); return r.ok ? r.proposal.status : r.code; }, out = [gone, q(OLD), q(OTHER), q('conv-none')].join(); W.end(); return out; };
  const g = await leg(), r = await leg({ api: red(API, 'api-lost-to-all', ["askedBy, () => tierNow(ctx, p.cred).tier !== 'none')", 'askedBy, () => true)']) });
  ok(g === '1,owner_not_shown,owner_not_shown,not-found', '⑤ a list too long to go back that far: whose the call is is not shown to one with access there, and one with none hears that there is no such call', g); ok(r === '1,owner_not_shown,owner_not_shown,owner_not_shown', '⑤ RED, said to whoever asks: a stranger learns that the call exists', r);
}

console.log('⑥ the person\'s page');
{
  const leg = async (o) => { const W = await world(o), id = await W.asked(OLD), chips = () => [OLD, NEW].map((k) => CHIP.outboxChipOf({ proposals: [], apiCards: W.cards.records() }, k).waiting).join(), out = { was: chips() }; W.events.length = 0; W.change(); const heard = () => W.events.filter((m) => m.type === 'channel-api-updated' && m.changed.includes(id)).length;
    Object.assign(out, { now: chips(), heard: heard(), view: [W.of(id).conv, W.of(id).convNow || null].join(), tier: W.rec(id).tier || null }); HOLD.noteChange(); out.again = heard(); W.end(); return out; };
  const g = await leg(), r = await leg({ api: FILED_ID }); ok(g.was === '1,0' && g.now === '0,1' && g.view === `${OLD},${NEW}` && g.tier === 'write-ask', '⑥ the chip of the chat counts the call for the conversation that went on, its card shows the access it has, and says who asked', g);
  ok(g.heard === 1 && g.again === 1, '⑥ an open page is told at the change, once a change and not once a signal of the store', g); ok(r.now === '1,0' && r.heard === 0 && r.tier === null, '⑥ RED, the filed id alone (the release): the call stays with the old id, and its card shows no access', r);
}

console.log('⑦ the hour, and ⑧ a redirected call filed again');
{
  const leg = async (o) => { const W = await world(o), id = await W.asked(OLD, UPLOAD(1)); W.change(); await W.tiers([NEW, OLD]); const p = W.of(id), r = await W.api.openWindow({ conv: OLD, cred: CRED, cls: 'upload', items: [{ id, shown: p.digest }], until: Date.now() + 30 * 60e3 });
    const out = `${word(r)} ${W.CG.apiWindows().map((w) => w.conv).join()} ${word(await W.api.call(who(NEW), UPLOAD(2)))} ${word(await W.api.call(who(OLD), UPLOAD(3)))}`; W.end(); return out; };
  const g = await leg(), r = await leg({ api: FILED_ID }); ok(g === `ok ${NEW} ok api_pending`, '⑦ «allow for an hour» on a card drawn before the change: the hour is the conversation\'s that went on, and not the old id\'s, opened again', g); ok(r === `ok ${OLD} api_pending ok`, '⑦ RED, the filed id alone (the release): the old id opened again uploads for an hour unasked', r);
}
{
  const to = 'https://open.feishu.cn/open-apis/drive/v1/permissions/doc_1/members', leg = async (o) => { const W = await world({ ...o, fetch: async () => new Response('', { status: 307, headers: { location: to } }) }), id = await W.asked(OLD); await W.approve(id); const scene = W.of(id).status; W.change();
    const r = await W.api.resubmit(id, { digest: W.of(id).digest }), out = `${scene} ${word(r)} ${r.ok ? W.of(r.proposal.id).conv : W.all()}`; W.end(); return out; };
  const g = await leg(), r = await leg({ api: ASKER_FILED }); ok(g === `failed pending ${NEW}`, '⑧ the person files a redirected call again after the change: the new card is the conversation\'s that went on', g); ok(r === 'failed api_not_granted 1', '⑧ RED, judged by the filed id: refused as if its access had been taken away', r);
}

console.log('⑨ what a press gives, for longer than the one call');
{
  // the old id was opened again and holds access of its own: judged by the filed id, a call would run and «always» would be ITS
  const NOTE = (i) => ({ cred: CRED, method: 'POST', path: '/open-apis/docx/v1/documents', headers: { 'content-type': 'application/json' }, body: Buffer.from(`{"title":"n${i}"}`) }), learn = (W, t) => { const map = W.tasks._state.later || (W.tasks._state.later = {}); TM.laterMove(map, `claude:${OLD}`, `claude:${NEW}`, t - 5, t + 5); HOLD.noteChange(); };
  const always = async (o, scene) => { const W = await world(o), id = await W.asked(OLD, NOTE(1)), t = W.of(id).at; W.mute(); if (scene === 'moved') W.change(); if (scene === 'not shown') learn(W, t); await W.tiers([NEW, OLD]); if (scene === 'unread') W.hold(true);
    const offers = W.of(id).offersAlways, press = word(await W.approve(id, { always: true })), stays = W.of(id).status; W.hold(false); const out = [offers, press, stays, W.sent.length, W.api.ownerView().creds[0].shapes.map((s) => s.principal).join('+') || 'nobody'].join(); W.end(); return out; };
  const UNSAID = "{ const no = gives || tierNow(ctx, p.cred).tier === 'none' ? askerUnsaid(p) : null; if (no)", TIER = "{ const no = tierNow(ctx, p.cred).tier === 'none' ? askerUnsaid(p) : null; if (no)", byTier = red(API, 'api-always-by-tier', [`${UNSAID} return no; }`, `${TIER} return no; }`], [`${UNSAID} { back(); return no; } }`, `${TIER} { back(); return no; } }`]);
  const g = await always({}, 'moved'), u = await always({}, 'unread'), s = await always({}, 'not shown'), r = await always({ api: FILED_ID }, 'moved'), rs = await always({ api: byTier }, 'not shown');
  ok(g === `true,ran,ran,1,agent:${NEW}`, '⑨ «always», after the change: given to the conversation that went on', g); ok(r === `true,ran,ran,1,agent:${OLD}`, '⑨ RED, the filed id alone (the release): the old id opened again never asks for such a call any more', r);
  ok(u === 'true,groups_unreadable,pending,0,nobody' && s === 'true,owner_not_shown,pending,0,nobody', '⑨ while whose the call is cannot be said, «always» is given to nobody: refused by name, the card stays', { u, s }); ok(rs === `true,ran,ran,1,agent:${OLD}`, '⑨ RED, asked only where the filed id has no access: given on a guess', rs);

  const hour = async (o, scene) => { const W = await world(o), ids = [await W.asked(OLD, UPLOAD(1))], t = W.of(ids[0]).at; W.mute(); if (scene === 'not shown') learn(W, t); else W.change(); await beat(); await W.tiers([NEW, OLD]); if (scene === 'two') ids.push(await W.asked(OLD, UPLOAD(4))); if (scene === 'unread') W.hold(true);
    const r = await W.api.openWindow({ conv: OLD, cred: CRED, cls: 'upload', items: ids.map((id) => ({ id, shown: W.of(id).digest })), until: Date.now() + 30 * 60e3 }); W.hold(false); const out = [word(r), W.sent.length, W.CG.apiWindows().map((w) => w.conv).join('+') || 'nobody'].join(); W.end(); return out; };
  const hu = await hour({}, 'unread'), hs = await hour({}, 'not shown'), h2 = await hour({}, 'two'), DRAWN = 'for (const p of drawn) { const no = askerUnsaid(p); if (no) return no; askers.add(askerNow(p).id); }';
  ok(hu === 'groups_unreadable,0,nobody' && hs === 'owner_not_shown,0,nobody', '⑨ an hour neither, and nothing runs with it', { hu, hs }); ok(h2 === 'window_refused,0,nobody', '⑨ …nor on a card that draws two conversations\' calls by now: which of them the person means is not said', h2);
  const rh = await hour({ api: red(API, 'api-hour-guess', [DRAWN, 'for (const p of drawn) askers.add(askerNow(p).id || p.conv);']) }, 'not shown'), r2 = await hour({ api: red(API, 'api-hour-of-two', ['if (askers.size > 1) return', 'if (false) return']) }, 'two');
  ok(rh === `ok,1,${OLD}`, '⑨ RED, the filed id where nothing is shown: the old id opened again has the hour', rh); ok(r2.startsWith('ok,'), '⑨ RED, the first line\'s conversation taken for the card\'s: an hour nobody gave', r2);

  const again = async (o, scene) => { const W = await world({ ...o, fetch: async () => new Response('', { status: 307, headers: { location: 'https://open.feishu.cn/open-apis/drive/v1/permissions/doc_1/members' } }) }), id = await W.asked(OLD), t = W.of(id).at; await W.approve(id); W.mute(); if (scene === 'not shown') learn(W, t); await W.tiers([NEW, OLD]); if (scene === 'unread') W.hold(true);
    const r = word(await W.api.resubmit(id, { digest: W.of(id).digest })), out = `${r},${W.all()}`; W.hold(false); W.end(); return out; };
  const au = await again({}, 'unread'), as = await again({}, 'not shown'), ar = await again({ api: red(API, 'api-again-guess', ['    { const no = askerUnsaid(p); if (no) return no; }\n', '']) }, 'not shown');
  ok(au === 'groups_unreadable,1' && as === 'owner_not_shown,1', '⑨ nor a new card for a redirected call: refused by name, nothing filed', { au, as }); ok(ar === 'pending,2', '⑨ RED, filed again under the id nothing vouches for', ar);
}

console.log('⑩ how it ended, where the id changes on the way');
{
  // the ladder has nobody running under the id, and while it looks the id changes: the words are kept for the next turn of the conversation that goes on
  const leg = async (o) => { const W = await world(o), id = await W.asked(OLD); await W.passes(); let crossed = false; W.st.ladder = () => { if (!crossed) { crossed = true; W.change(); } return { ok: false, reason: 'nobody runs under it' }; }; await W.api.reject(id, { by: 'user' }); await W.passes(); const out = W.told.map((d) => `${d.stashed ? 'kept' : 'sent'} ${d.cid}`).join(); W.end(); return out; };
  const g = await leg(), r = await leg({ cards: red(CARDS, 'api-told-late', ['      to = w1.id || to;\n', '']) });
  ok(g === `sent ${OLD},kept ${NEW}`, '⑩ kept for the conversation that went on', g); ok(r === `sent ${OLD},kept ${OLD}`, '⑩ RED, asked once: kept for the old id', r);
}
HOLD.setHeld(null); HOLD.setNames(null);
report();
