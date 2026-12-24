#!/usr/bin/env node
// test-draft-follows-conversation — A DRAFT GOES ON WITH ITS CONVERSATION (row B-8e40, lane bl-fleet, 主开发 r16934). A draft in the Outbox keeps the id its
// conversation had when it was filed. A resume may give that conversation another one, and the old id may be opened again as a conversation of its own.
// Whose the draft is NOW is asked at each door, of the Task Groups' list of those changes: the conversation that went on, and that one alone.
//   ① the word of what the person decided (the receipt) goes to the id of now, whole, once, also where both ids run
//   ② every door by the id of now: status, collect, resend, replace, withdraw, the two lists; the old id opened again is answered as any other conversation
//     · the receipt a command waits for, once, also where the list is held meanwhile, and for each of several recipients · the count in `list` · whose another reply is · whose pace a wake is asked by
//   ③ two changes in a row · a fork takes nothing along · what the old id files after the change is its own
//   ④ «there is one already» counts one's own alone, both ways · what one's files hold
//   ⑤ the list held unread: refused by name, nothing filed, nothing told; the receipt waits on its card and goes out once, after a restart too · a replace cut in half, or crossed by a change
//   ⑥ a change the list does not show: refused by name; the receipt stays on the card and is sent to nobody · a list that goes back too short tells no stranger that something may be theirs
//   ⑦ the person's page counts the draft for the conversation that went on
// Each law has its red control: a copy of the engine with that law taken out, put to the same legs.
import fs from 'node:fs';
import path from 'node:path';
import { scratch, anchored } from './scratch.mjs';   // FIRST after node's own (§113)
import { mutantCopies } from './mutant-copy.mjs';
import { ok, fail, pass, REPO, require, mkEngine, prime, settled, engineSource, CH, P, fake, AGENT, A, C } from './channel-outbox-world.mjs';   // the outbox suites' ONE world

const DIR = scratch('draft-follows'); fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true }); process.on('exit', () => { try { fs.rmSync(DIR, { recursive: true, force: true }); } catch { } });
const at = (f) => path.join(REPO, f), HOLD = require(at('src/server/groups-hold.js')), WIRE = require(at('src/server/task-groups-wiring.js')), GRANTS = require(at('src/server/grants-store.js')), TM = require(at('src/task-membership.js')), CHIP = require(at('src/outbox-chip.js')), { TaskGroupManager } = require(at('src/task-groups.js'));
const who = (id) => ({ ...AGENT, id, groups: [], msgLevelFor: () => 'none' }), OLD = AGENT.id, NEW = 'agent-2', THIRD = 'agent-3', OTHER = 'agent-9';
const M = mutantCopies('draft-follows', REPO), SRC = engineSource(REPO);
/** the engine with one law taken out ([its line, what stands there instead]…) */
const red = (tag, ...edits) => M.load('src/server/channels-engine.js', edits.reduce((t, [a, b]) => anchored(t, a, b, tag), SRC), tag);
const beat = () => new Promise((z) => setTimeout(z, 3));   // the clock goes on: what comes after a change is after it
const turns = async (k = 12) => { for (let i = 0; i < k; i++) await new Promise((z) => setImmediate(z)); };

/** the real engine over the real store, and the real Task Groups, whose list of changed ids it asks. `runs` = the ids that run now; `engine` = a copy with one law taken out; `on` = the world before a restart */
let n = 0;
async function world({ runs = [OLD], engine = undefined, on = null, start = false, ...o } = {}) {
  const k = on ? on.k : ++n, dir = path.join(DIR, `g${k}`); fs.mkdirSync(path.join(dir, 'home'), { recursive: true });
  const tasks = on ? on.tasks : new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home'), onChange: () => HOLD.noteChange() }), names = HOLD.namesOver({ getTasks: () => tasks });
  const st = { held: !!o.held }; HOLD.setHeld(() => st.held); HOLD.setNames(names);
  const registry = CH.createChannelRegistry(); fs.writeFileSync(path.join(dir, 'revisions.json'), '{"revisions":{}}');
  const mod = fake.makeFakeAdapter({ kind: A, receive: 'poll', sendAs: ['user'], revisionsFile: path.join(dir, 'revisions.json'), files: true }), nobody = { notifies: [], unresolved: [], plain: [], mentions: [], tooLong: false, sendMax: 4000 };
  // `each`: an account that sends to each of several recipients by itself (a webhook's callers)
  registry.register(!o.each ? mod : { ...mod, caps: { ...mod.caps, prepareSend: true, replyEnvelope: true }, create: (...a) => Object.assign(Object.create(mod.create(...a)), { replyEnvelope: async () => ({}), prepareSend: async (_c, { text, recipients }) => ({ ...nobody, text, ...(recipients ? { recipients, skipped: [] } : {}) }) }) });
  const live = runs.map((cid) => ({ cid, name: 'Worker', groups: [], inherited: [] })), W = mkEngine({ name: `draft${k}`, live, registry, namesNow: HOLD.namesNow, whenNames: HOLD.whenNames, engine, settings: { 'channels.guardOffHours': false } });
  if (!on) await prime(W.eng);
  if (start) W.eng.start();
  /** a resume gave the conversation another id: THE ONE hook hears it, and moves what it moves in the hub (its grants among them) */
  const change = (from = OLD, to = NEW, { copy = true } = {}) => { const s = { backend: 'claude', claudeSessionId: to }, x = live.find((l) => l.cid === from); if (x && copy) x.cid = to;
    return WIRE.followIdChange({ session: s, oldId: from, newId: to, copy }, { activeSessions: new Map([['s-now', s]]), tasks, grants: GRANTS.forDir(W.dataDir), keyOf: (_s, id) => `claude:${id}`, log() { } }); };
  const all = () => Object.values(W.eng.store.outbox.snapshot().proposals);
  return { ...W, k, tasks, live, change, all, of: (id) => W.eng.store.outbox.snapshot().proposals[id],
    hold: (v) => { st.held = v; HOLD.noteChange(); },
    /** the channel shared with `id` (again): what it is refused then is refused for whose the draft is, never for want of access */
    sees: (id) => W.eng.setReach(A, C, { principal: { kind: 'agent', id, name: 'Worker' }, level: 'visible' }),
    filed: async (id = OLD, text = 'the build is done') => (await W.eng.propose(who(id), A, C, { text })).proposal.id,
    told: () => W.delivered.map((d) => d.cid).join(), kept: () => W.stash.map((s) => s.cid).join() };
}
/** what each of the five doors answers `id` of a draft: status, collect, send the rest, replace, withdraw (the last one last: it ends the draft) */
const word = (r) => (r && r.ok ? (r.pending ? 'pending' : 'ok') : (r && r.code) || 'nothing');
const doors = async (W, id, draft) => { await beat(); const ctx = who(id), e = W.eng;   // …asked after the change, not in its very millisecond
  return [word(e.statusFor(ctx, draft)), word(await e.collectReceipt(ctx, draft)), word(await e.resendRest(draft, { ctx })), word(await e.replaceProposal({ replaces: draft, by: ctx, make: async () => ({ ok: false, code: 'asked' }) })), word(await e.withdrawProposal({ proposalId: draft, by: ctx }))].join(' '); };
const OWN = 'ok pending rest-not-sent asked ok', ANOTHER = 'not-found not-found not-found not-yours not-yours', UNREAD = 'owner_unread pending owner_unread owner_unread owner_unread', UNSHOWN = Array(5).fill('owner_not_shown').join(' ');
const listed = (W, id) => { const a = W.eng.statusFor(who(id)), b = W.eng.proposalsListFor(who(id)); return `${a.proposals.length} ${b.proposals.length}${a.note && a.note === b.note ? ' noted' : a.note || b.note ? ' noted in one' : ''}`; };

// the laws taken out, by their lines
const SB = "const SB = require('./stored-by.js');   // row B-8e40", SB_BUT = (more) => [SB, `const SB = ((m) => ({ ...m, ${more} }))(require('./stored-by.js'));   // row B-8e40`];
const FILED_ID = SB_BUT('doersNow: (_n, asks) => m.doersNow(null, asks), doneBy: (_n, ...a) => m.doneBy(null, ...a)');   // the release: nobody asks the list
const BOTH_IDS = SB_BUT('doneBy: (n, me, at, list, of, sees) => { const w = m.doneBy(n, me, at, list, of, sees); return { ...w, own: list.filter((p) => w.own.includes(p) || of(p).id === me) }; }');
const NO_TIME = SB_BUT('doersNow: (n, asks) => m.doersNow(n, asks.map((q) => ({ ...q, at: 0 }))), doneBy: (n, me, at, list, of, sees) => m.doneBy(n, me, at, list, (p) => ({ ...of(p), at: 0 }), sees)');
const FILED = red('draft-filed-id', FILED_ID);
const VERDICT_FILED = ['const asNow = (p) => { if (!agentDrafted(p)) return p;', 'const asNow = (p) => { if (p) return p;'];
const TOLD_FILED = ['const toldAt = (q) => String(q.receiptTo || q.draftedBy.id);', 'const toldAt = (q) => String(q.draftedBy.id);'];
const GUESS = ['if (!who.id) return receiptKept(id, rc, who);', 'if (!who.id) who.id = p.draftedBy.id;'];

console.log('① the word of what the person decided');
{
  const leg = async (engine) => { const W = await world({ engine }), id = await W.filed(), f = W.change();
    const scene = W.of(id).draftedBy.id === OLD && f.verdict.go === true && f.moved.grantRows === 1 && W.tasks.ownersNow([{ id: OLD, at: W.of(id).at, kept: true }])[0].id === NEW;
    W.live.push({ cid: OLD, name: 'Worker', groups: [], inherited: [] });   // …and the old id, opened again beside it
    await W.eng.approve(id, { text: 'the build is done (checked)' }); await settled('the receipt handed over', () => W.delivered.length > 0 && !!(W.of(id).receiptDelivery || {}).at);
    const words = W.delivered.map((d) => d.text).join('\n'), out = { scene, told: W.told(), kept: W.kept(), whole: words.includes('the build is done (checked)') && !/no longer have access|access removed/.test(words), to: W.of(id).receiptTo || null, by: W.of(id).draftedBy.id };
    // the ladder's own word of it, by the id it waits under: the card follows
    await W.eng.reconcileReceiptFates(); out.start = (P.receiptFateOf(W.of(id)) || {}).kind; W.deliver.drain(NEW); await turns(); out.fate = (P.receiptFateOf(W.of(id)) || {}).kind; W.eng.stop(); return out; };
  const g = await leg(); ok(g.scene, '① (the scene) a draft filed under the old id; a resume gave its conversation another one: its grant moved, and the list of those changes says who it is now', g);
  ok(g.told === NEW && g.kept === NEW && g.to === NEW && g.by === OLD, '① the person approves it: the receipt goes to the conversation that filed it, under the id it has now, once, though the old id runs again; the draft goes on saying who filed it', JSON.stringify(g));
  ok(g.whole, '① …whole: it still sees the channel by the grant that moved with it', JSON.stringify(g));
  ok(g.start === 'waiting' && g.fate === 'handed', '① …the card says it waits, as a start finds it waiting; and read with its next message, it says so', JSON.stringify(g));
  const r = await leg(FILED); ok(r.scene && r.told === OLD && r.kept === OLD && !r.whole, '① RED, the filed id alone (the release): the word goes to the old id, and not whole', JSON.stringify(r));
  const r2 = await leg(red('draft-fate-filed', TOLD_FILED, ['(toldAt(q) !== String(cid) && drafterIdOf(q) !== String(cid))', '(toldAt(q) !== String(cid))'])); ok(r2.told === NEW && r2.start === 'handed' && r2.fate === 'handed', '① RED, the card looks where the draft was filed: at a start it says «handed» of a word that waits still', JSON.stringify(r2));
}
{
  // an ended conversation is owed no wake by a receipt: the id of now changes the address, never that rule
  const W = await world(), id = await W.filed(); W.change(); W.live.length = 0;
  await W.eng.approve(id, { deliver: 'wake-now' }); await settled('the receipt kept for its next turn', () => W.stash.length > 0);
  ok(W.kept() === NEW && W.delivered.every((d) => d.cid === NEW && d.opts.noWake === true), '① an ended conversation: it waits for its next turn, under the id of now; nobody is woken, though the person asked for it', JSON.stringify({ kept: W.kept(), opts: W.delivered.map((d) => d.opts.noWake) }));
  W.eng.stop();
}
{
  // the id changes while the ladder looks for a lane: no turn takes the words, and they are kept where the conversation that goes on reads them
  const leg = async (engine) => { const W = await world({ engine }), id = await W.filed(); let open = null; const until = new Promise((z) => { open = z; }); W.deliver.gate = { match: () => true, wait: until };
    const press = W.eng.approve(id, {}); await settled('the ladder is asked', () => W.delivered.length === 1); W.change(); open(); await press; await settled('the receipt kept', () => W.stash.length > 0 && !!(W.of(id).receiptDelivery || {}).at);
    const out = { asked: W.told(), kept: W.kept(), to: W.of(id).receiptTo || null }; W.eng.stop(); return out; };
  const g = await leg(), r = await leg(red('draft-ladder-crossed', ["        follow();   // …or in the ladder's: the words wait where its conversation reads them\n", '']));
  ok(g.asked === OLD && g.kept === NEW && g.to === NEW, '① the id changes while the receipt is on its way: it waits for the next turn of the conversation that goes on', JSON.stringify(g));
  ok(r.asked === OLD && r.kept === OLD, '① RED, not asked again after the ladder: it waits under the id nobody goes on with', JSON.stringify(r));
}

console.log('② every door, by the id of now');
{
  const leg = async (engine) => { const W = await world({ engine }), id = await W.filed(); W.change(); await W.sees(OLD); await W.sees(OTHER);
    const out = [listed(W, OLD), listed(W, NEW), await doors(W, OLD, id), await doors(W, OTHER, id), await doors(W, NEW, id)]; out.push(W.of(id).state); W.eng.stop(); return out; };
  const g = await leg(); ok(g[4] === OWN && g[5] === 'withdrawn' && g[1] === '1 1', '② the conversation that went on reads its draft back, finds it in both lists, may replace it, and takes it back', JSON.stringify(g));
  ok(g[2] === ANOTHER && g[2] === g[3] && g[0] === '0 0', '② the old id opened again, which sees the channel, is answered at every door as any other conversation is', JSON.stringify(g));
  const r = await leg(FILED); ok(r[2] === OWN && r[4].startsWith('not-found not-found not-found not-') && r[0] === '1 1', '② RED, the filed id alone (the release): the old id opened again takes the draft back, and the one that filed it is told there is none', JSON.stringify(r));
  const b = await leg(red('draft-both-ids', BOTH_IDS)); ok(b[2].startsWith('ok pending rest-not-sent') && b[0] === '1 1', '② RED, both ids (the vault\'s rule for a thing stored): the old id opened again reads the draft', JSON.stringify(b));
  const v = await leg(red('draft-verdict-filed', VERDICT_FILED)); ok(v[2].endsWith('asked ok') && v[5] === 'withdrawn', '② RED, the withdrawal judged by the filed id: the old id opened again takes the draft back', JSON.stringify(v));
}
{
  // nothing is told that is not told to anyone: one that does not see the channel hears «not found», the old id too
  const W = await world(), id = await W.filed(); W.change(); const a = await doors(W, OLD, id), b = await doors(W, OLD, 'p-none');
  ok(a === b && a === Array(5).fill('not-found').join(' '), '② …and without the channel it is told what it is told of a draft that is not there', JSON.stringify({ a, b })); W.eng.stop();
}

{
  // a message that is sent at once: its command prints the receipt, and says that it read it
  const atOnce = async (o) => { const W = await world(o); await W.eng.setPolicy(A, C, 'direct'); await W.eng.propose({ kind: 'user' }, A, C, { text: 'the person writes here' }); await W.eng.setGrain(A, { kind: 'conversation', convId: C }, { access: [{ principal: { kind: 'everyone' }, authority: 'send' }] }); return W; };
  const printed = (r) => /SENT/.test((r && r.receiptText) || '');
  const leg = async (then, askers, engine) => { const W = await atOnce({ engine }), r = await W.eng.propose(who(OLD), A, C, { text: 'sent at once' }, { collect: true }), out = [printed(r)]; await beat(); then(W); await beat();
    for (const x of askers) { const c = await W.eng.collectReceipt(who(x), r.proposal.id); out.push(`${word(c)}${c.proposal ? ' and of it' : ''} ${(W.of(r.proposal.id).receiptDelivery || {}).collected === true}`); } W.hold(false); await turns(); out.push(W.told()); W.eng.stop(); return out.join(); };
  const now = (W) => W.change(), held = (W) => W.hold(true), g = await leg(now, [OLD, NEW]), r = await leg(now, [NEW, OLD], FILED);
  ok(g === 'true,not-found false,ok and of it true,', '② the receipt a command waits for is read by the conversation that went on, and not by the old id opened again', g); ok(r === 'true,not-found false,ok and of it true,', '② RED, the filed id alone (the release): the other way round', r);
  const h = await leg(held, [OTHER, OLD]), b = await leg(held, [OTHER, OLD], red('draft-collect-unread-first', ['const handed = had && !!p &&', 'const handed = false && had && !!p &&']));
  ok(h === 'true,pending false,ok true,', '② the list held between the words and the command\'s «read it»: what was printed is taken, of the one it was printed to alone, and nothing more is said of the draft', h); ok(b === 'true,pending false,pending false,', '② RED, whose it is asked first: what was printed is not taken as read', b);
  // one for each of several recipients, the second written long after the command came in: each is printed once, and none comes as a message too
  const several = async (engine) => { const W = await atOnce({ engine, each: true }), push = W.events.push.bind(W.events); let late = false; W.events.push = (m) => { if (!late && m.type === 'channel-outbox-updated' && W.all().some((p) => (p.receiptDelivery || {}).road === 'inline')) { late = true; W.advance(25e3); } return push(m); };
    const r = await W.eng.composeEach(who(OLD), A, C, { text: 'the build is done', recipients: ['c-0000000a', 'c-0000000b'] }, { collect: true }); await turns(); const out = `${late} ${(r.proposals || []).map(printed).join()} ${W.delivered.length}`; W.eng.stop(); return out; };
  const e = await several(), l = await several(red('draft-window-from-the-verb', ['const written = Number(p.history && p.history[0] && p.history[0].at) || Number(p.at) || 0,', 'const written = Number(p.at) || 0,']));
  ok(e === 'true true,true 0', '② one message for each of several recipients, the later one past the time a receipt is held from when the command came in: each receipt is told once', e); ok(l === 'true true,true 1', '② RED, the time counted from when the command came in: the later one is told twice', l);
}
{
  // the count beside the channel in `list`, in the words of the CLI's own two lines
  const LINES = fs.readFileSync(at('data/bin/vibespace-channels'), 'utf8').split('\n').filter((l) => /^ +(else )?if \(c\.awaiting/.test(l)), chips = new Function('c', 'chips', `${LINES.join('\n')}\nreturn chips.join(' · ');`), beside = (W, id) => { const c = W.eng.listFor(who(id)).conversations.find((q) => q.id === C) || {}; return `${c.awaiting} «${chips(c, [])}»`; };
  const leg = async (engine) => { const W = await world({ engine }); await W.eng.setReach(A, C, { principal: { kind: 'everyone' }, level: 'visible' }); const id = await W.filed(); W.change(); await beat(); const out = [beside(W, OLD), beside(W, NEW)]; W.hold(true); out.push(beside(W, NEW), beside(W, OTHER)); W.hold(false); await W.eng.withdrawProposal({ proposalId: id, by: who(NEW) }); W.hold(true); out.push(beside(W, OTHER)); W.hold(false); W.eng.stop(); return out; };
  const g = await leg(), r = await leg(FILED), ONE = '1 «1 of your proposals awaiting approval»';
  ok(LINES.length === 3 && g[0] === '0 «»' && g[1] === ONE, '② the count in `list` is of the conversation that went on, and of the old id opened again there is none', JSON.stringify(g)); ok(g[2] === 'null «how many of your proposals await approval is not known just now»' && g[3] === g[2] && g[4] === g[2], '② …and while nobody can say, the line says that, never nothing, and the same to another conversation and where none waits: nobody learns from it that one does', JSON.stringify(g.slice(2))); ok(r[0] === ONE && r[1] === '0 «»', '② RED, the filed id alone (the release): the other way round', JSON.stringify(r));
}
{
  // two answers to one message: whether the other one is «yours», by what both conversations are called now
  const leg = async (engine) => { const W = await world({ engine }), msg = W.eng.store.readTail(A, C, { limit: 50 }).find((r) => r && r.vendorId && !(r.author && r.author.isSelf)).vendorId; await W.eng.setReach(A, C, { principal: { kind: 'everyone' }, level: 'visible' });
    const reply = async (id) => { const r = await W.eng.propose(who(id), A, C, { text: 'an answer', replyTo: msg }); return r.ok ? (r.proposal.also || []).map((a) => a.mine).join('+') : r.code; };
    await reply(OLD); W.change(); await beat(); const out = [await reply(NEW), await reply(OLD)]; W.hold(true); out.push(await reply(NEW)); W.hold(false); W.eng.stop(); return out.join(); };
  const g = await leg(), r = await leg(FILED);
  ok(g === 'true,false+false,++', '② another reply to the same message: «yours» to the conversation that went on, another\'s to the old id opened again, and not known (never «not yours») while nobody can say', g); ok(r === 'false,true+false,false+true+false', '② RED, the filed id alone (the release): its own answer is another\'s', r);
}
{
  // a wake for the receipt is asked of the pace of the conversation that is to be woken
  const leg = async (engine) => { const W = await world({ engine }), id = await W.filed(), asked = []; W.change(); await beat(); await W.eng.approve(id, { deliver: 'wake-now', mayWake: (cid) => { asked.push(cid); return true; } }); await settled('the receipt handed over', () => W.delivered.length > 0); W.eng.stop(); return asked.join(); };
  const g = await leg(), r = await leg(FILED); ok(g === NEW, '② whether a wake may go out now is asked by the id of now', g); ok(r === OLD, '② RED, the filed id alone (the release): the pace of a conversation that is not woken', r);
}

console.log('③ two changes, a fork, and what the old id files itself');
{
  const leg = async (engine) => { const W = await world({ engine }), id = await W.filed(); W.change(); await beat(); W.change(NEW, THIRD); const mid = await doors(W, NEW, id), out = [mid, await doors(W, THIRD, id)]; W.eng.stop(); return out; };
  const g = await leg(); ok(g[1] === OWN && !/ok/.test(g[0]), '③ two changes in a row: the third id is the one that filed it, and the one in between is not', JSON.stringify(g));
  const r = await leg(FILED); ok(!/ok/.test(r[1]), '③ RED, the filed id alone (the release): the conversation that filed it is told there is none', JSON.stringify(r));
  const F = await world(), id = await F.filed(), f = F.change(OLD, NEW, { copy: false }); const o = await doors(F, NEW, id), m = await doors(F, OLD, id);
  ok(f.verdict.go === false && m === OWN && !/ok/.test(o), '③ a fork is a conversation of its own: the draft stays with the one that filed it', JSON.stringify({ f: f.verdict, o, m })); F.eng.stop();
  const own = async (engine) => { const W = await world({ engine }); W.change(); await beat(); await W.sees(OLD); const late = await W.filed(OLD, 'something else'); const a = await doors(W, NEW, late), b = await doors(W, OLD, late); W.eng.stop(); return { a, b }; };
  const w = await own(), t = await own(red('draft-no-time', NO_TIME)); ok(w.b === OWN && w.a === ANOTHER, '③ what the old id, opened again, files after the change is its own, and not the other\'s', JSON.stringify(w)); ok(t.a === OWN && !/ok/.test(t.b), '③ RED, asked without the time it was filed: the other takes it', JSON.stringify(t));
}

{
  // the change lands while a verb waits on its way: the draft is its conversation's by the time the verb came in, though the old id, opened again, sees the channel too
  const real = Date.now, crossed = async (W, ask) => { const t0 = real(); Date.now = () => t0 - 50; let r; try { r = ask(); Date.now = () => t0 - 25; W.change(); } finally { Date.now = real; } return r; };
  const leg = async (engine) => { const W = await world({ engine }), msg = W.eng.store.readTail(A, C, { limit: 50 }).find((r) => r && r.vendorId && !(r.author && r.author.isSelf)).vendorId, out = [];
    await W.eng.setReactionPolicy(A, 'propose'); await W.eng.setReach(A, C, { principal: { kind: 'everyone' }, level: 'visible' }); await W.eng.setReach(A, '', { principal: { kind: 'everyone' }, level: 'visible' }).catch(() => { });
    const first = await W.eng.proposeReaction(who(OLD), A, C, { msg, key: 'thumbsup' }); await beat();
    const r = await crossed(W, () => W.eng.proposeReaction(who(OLD), A, C, { msg, key: 'hourglass' })), same = word(r); out.push(same, r.ok ? await doors(W, NEW, r.proposal.id) : '-', r.ok ? W.of(r.proposal.id).draftedBy.id === OLD : null, first.ok === true); W.eng.stop(); return out; };
  const g = await leg(), r = await leg(red('draft-late-time', ["why: v.proposal.why, attachments: [],\n        draftedBy: drafter, ...drafterGroupsOf(ctx), authority, at: cameAt,", "why: v.proposal.why, attachments: [],\n        draftedBy: drafter, ...drafterGroupsOf(ctx), authority, at: t,"]));
  ok(g.join() === ['ok', OWN, true, true].join(), '③ the id changes while a reaction waits on its way: the card is the conversation\'s that went on, though it says the id it was asked under', JSON.stringify(g)); ok(r[0] === 'ok' && !/ok/.test(r[1]), '③ RED, filed by the time it was written: the conversation that asked is told there is none', JSON.stringify(r));
  const twice = async (engine) => { const W = await world({ engine }), msg = W.eng.store.readTail(A, C, { limit: 50 }).find((x) => x && x.vendorId && !(x.author && x.author.isSelf)).vendorId; await W.eng.setReactionPolicy(A, 'propose'); await W.eng.setReach(A, C, { principal: { kind: 'everyone' }, level: 'visible' });
    await W.eng.proposeReaction(who(OLD), A, C, { msg, key: 'hourglass' }); await beat(); await new Promise((z) => setTimeout(z, 60)); const r = await crossed(W, () => W.eng.proposeReaction(who(OLD), A, C, { msg, key: 'hourglass' })), out = `${word(r)} ${r.already === true} ${W.all().length}`; W.eng.stop(); return out; };
  const a = await twice(), b = await twice(red('draft-already-late', ['q.reaction.op === op), cameAt);', 'q.reaction.op === op));'])); ok(a === 'ok true 1', '③ …and asked again on the way, it is shown the one that stands', a); ok(b === 'ok false 2', '③ RED, the asker taken for who has that id now: a second card for one act', b);
  // …and each other verb that waits first (for what is under way on the draft, for the draft it replaces, for the files it sends again, for the recipients before): the draft is taken for its own, and what it files is
  const EACH = { back: (W, id) => W.eng.withdrawProposal({ proposalId: id, by: who(OLD) }), rest: (W, id) => W.eng.resendRest(id, { ctx: who(OLD) }), each: (W) => W.eng.composeEach(who(OLD), A, C, { text: 'the build is done', recipients: ['c-0000000a', 'c-0000000b'] }),
    replace: (W, id) => W.eng.replaceProposal({ replaces: id, by: who(OLD), make: async (came) => { await beat(); return W.eng.propose(who(OLD), A, C, { text: 'the build is done, and tested' }, came); } }) };
  const waited = async (verb, engine) => { const W = await world({ engine, each: verb === 'each' }); await W.eng.setReach(A, C, { principal: { kind: 'everyone' }, level: 'visible' });
    const id = verb === 'each' ? null : (await W.eng.propose(who(OLD), A, C, { text: 'the build is done', attachments: [{ name: 'a.txt', data: Buffer.from('made up').toString('base64') }] })).proposal.id;
    if (verb === 'rest') await W.eng.store.outbox.update((ob) => { Object.assign(ob.proposals[id], { state: 'sent', result: { parts: [{ part: 'attachment', name: 'a.txt', ok: false, code: 'transport' }] } }); });
    await new Promise((z) => setTimeout(z, 60)); const r = await crossed(W, () => EACH[verb](W, id)), made = r.proposals ? r.proposals.map((x) => x.proposal) : r.proposal ? [r.proposal] : [];
    const out = [word(r), ...made.map((q) => [OLD, NEW].filter((x) => W.eng.statusFor(who(x), q.id).ok).join('+') || 'nobody'), ...(id ? [W.of(id).state] : [])].join(' '); W.eng.stop(); return out; };
  const each = {}, EDITS = { back: [['() => withdrawNow(id, by, why, { cameAt }));', '() => withdrawNow(id, by, why));']], rest: [['whoseDraft(ctx, p, cameAt)', 'whoseDraft(ctx, p)']], restFiled: [['{ forceReview: true, cameAt }', '{ forceReview: true }']], each: [['{ ...guards, cameAt })) });', 'guards)) });']],
    replace: [['const p0 = store.outbox.snapshot().proposals[oldId], whose = whoseDraft(by, p0, cameAt)', 'const p0 = store.outbox.snapshot().proposals[oldId], whose = whoseDraft(by, p0)']], replaceFiled: [['const r = await make({ cameAt });', 'const r = await make();']] };
  for (const v of Object.keys(EACH)) each[v] = await waited(v); for (const [v, e] of Object.entries(EDITS)) each['RED ' + v] = await waited(v.replace('Filed', ''), red('draft-waited-' + v, ...e));
  ok(each.back === `ok ${NEW} withdrawn` && each.replace === `ok ${NEW} withdrawn` && each.rest === `ok ${NEW} sent` && each.each === `ok ${NEW} ${NEW}`, '③ …it changes while a draft is taken back, replaced, sent the rest of, or one is filed for each of several recipients: done, and every draft is the conversation\'s that went on', JSON.stringify(each));
  ok(each['RED back'] === 'not-yours awaiting-approval' && each['RED replace'] === 'not-yours awaiting-approval' && each['RED rest'] === 'not-found sent', '③ RED, asked as of when its turn came: the conversation that filed it is told it is another\'s', JSON.stringify(each));
  ok(each['RED replaceFiled'] === `ok ${OLD} withdrawn` && each['RED restFiled'] === `ok ${OLD} sent` && each['RED each'] === `ok ${OLD} ${OLD}`, '③ RED, filed by the time it was written: what it filed is the old id\'s, opened again', JSON.stringify(each));
  ok(fs.readFileSync(at('src/agent-routes.js'), 'utf8').split(/const make[RC] = \(came\) => eng\.(?:propose|compose)\([^\n]*, \.\.\.came \}\);/).length === 3, '③ …the two routes that replace hand that time on');
}

console.log('④ «there is one already», and what one\'s files hold');
{
  const leg = async (engine) => { const W = await world({ engine }), msg = W.eng.store.readTail(A, C, { limit: 50 }).find((r) => r && r.vendorId && !(r.author && r.author.isSelf)).vendorId, mine = 'm-of-the-person';
    await W.eng.setReactionPolicy(A, 'propose');
    await W.eng.store.appendRecords(A, C, [{ vendorId: mine, convId: C, at: Date.now() - 600e3, author: { id: 'ou_me', name: 'me', isSelf: true, isBot: false }, text: 'the numbers are wrong' }]);
    const two = async (id) => { const a = await W.eng.proposeReaction(who(id), A, C, { msg, key: 'hourglass' }), b = await W.eng.proposeRecall(who(id), A, C, { msg: mine }); return [a, b].map((r) => (r.ok ? `${r.already ? 'already' : 'filed'} ${W.all().findIndex((p) => p.id === r.proposal.id)}` : r.code)).join(', '); };
    const out = { before: await two(OLD) }; W.change(); await beat(); await W.sees(OLD); out.now = await two(NEW); out.again = await two(OLD); out.once = await two(OLD); out.still = await two(NEW); out.n = W.all().length;
    W.hold(true); out.held = await two(NEW); out.none = W.all().length; W.hold(false); W.eng.stop(); return out; };
  const g = await leg(); ok(g.before === 'filed 0, filed 1' && g.now === 'already 0, already 1' && g.still === g.now, '④ a reaction, and taking a message back: the conversation that went on is shown the one it proposed before the change, no second card', JSON.stringify(g));
  ok(g.again === 'filed 2, filed 3' && g.once === 'already 2, already 3' && g.n === 4, '④ …the old id opened again is not shown it, and files its own; each sees its own alone', JSON.stringify(g));
  ok(g.held === 'owner_unread, owner_unread' && g.none === 4, '④ …and while the list is held unread both are refused by name, with nothing filed', JSON.stringify(g));
  const r = await leg(FILED); ok(r.now === 'filed 2, filed 3' && r.again === 'already 0, already 1', '④ RED, the filed id alone (the release): one act on two cards, and the old id opened again is shown another\'s', JSON.stringify(r));
}
{
  const leg = async (engine) => { const W = await world({ engine }), file = [{ name: 'a.txt', data: Buffer.from('some words').toString('base64') }], first = await W.eng.propose(who(OLD), A, C, { text: 'with a file', attachments: file });
    await W.eng.store.outbox.update((ob) => { ob.proposals[first.proposal.id].attachments[0].bytes = 99999995; }); W.change(); await beat(); await W.sees(OLD);
    const a = await W.eng.propose(who(NEW), A, C, { text: 'one more', attachments: file }), b = await W.eng.propose(who(OLD), A, C, { text: 'one more', attachments: file }); W.eng.stop(); return [a, b].map((r) => (r.ok ? 'filed' : r.why || r.code)).join(); };
  const g = await leg(), r = await leg(red('draft-held-files', ['P.attachHeldVerdict(files.length ? countedNow(proposalsFor()) : [],', 'P.attachHeldVerdict(proposalsFor(),']));
  ok(g === 'attachments-held,filed', '④ what the undecided drafts of one conversation hold on disk is counted by the id it has now', g); ok(r === 'filed,attachments-held', '④ RED, counted by the filed id: the one that went on starts anew, and the old id opened again pays for it', r);
}

console.log('⑤ the list held unread');
{
  const leg = async (engine) => { const W = await world({ engine }), id = await W.filed(); W.change(); await W.sees(OTHER); W.eng.start(); W.hold(true); const out = { doors: [await doors(W, NEW, id), await doors(W, OTHER, id), await doors(W, NEW, 'p-none')], lists: listed(W, NEW), state: W.of(id).state };
    await W.eng.approve(id, { deliver: 'wake-now', pressed: null }); await settled('the decision taken', () => !!(W.of(id).receiptDelivery || {}).at); await turns(); W.hold(true); await turns();
    out.told = W.told() || W.kept(); out.fate = P.receiptFateOf(W.of(id)); out.words = P.receiptFateText(out.fate); out.toast = P.receiptPacedText(W.of(id)); W.eng.stop(); return { ...out, W, id }; };
  const g = await leg(); ok(g.doors.every((d) => d === UNREAD) && g.state === 'awaiting-approval', '⑤ its own draft, another\'s, and one that is not there: one answer, by name, and nothing done; the command that waits for its receipt goes on waiting', JSON.stringify(g.doors));
  ok(g.lists === '0 0 noted', '⑤ …and both lists say why they are empty, never «you have none»', g.lists);
  ok(g.told === '' && g.fate.kind === 'kept' && g.fate.why === 'unread' && /not known yet/.test(g.words) && g.toast === g.words, '⑤ the person decides meanwhile: the receipt is told to nobody and stays on its card, which says so, and so does the word after the press', JSON.stringify({ told: g.told, fate: g.fate, words: g.words }));
  // a restart, with the list still held: the kept receipt is on disk; it goes out once, by its one road, when the list reads
  await beat(); const N = await world({ on: g.W, held: true, runs: [NEW, OLD], start: true }); await turns(); const first = N.told();
  N.hold(false); await settled('the kept receipt handed over', () => N.delivered.length > 0); await turns(); N.hold(false); await turns();
  ok(first === '' && N.told() === NEW && N.delivered[0].opts.spendReason === 'channel-receipt' && N.delivered[0].opts.noWake === false && (P.receiptFateOf(N.of(g.id)) || {}).kind !== 'kept', '⑤ …after a restart too it waits, and goes out ONCE when the list reads, to the id of now, by the road a receipt nobody is pressing for goes', JSON.stringify({ first, told: N.told(), opts: N.delivered.map((d) => d.opts), fate: P.receiptFateOf(N.of(g.id)) })); N.eng.stop();
  const r = await leg(red('draft-guess', GUESS)); ok(r.told !== '' && r.told.split(',').every((x) => x === OLD), '⑤ RED, the filed id taken where it is not known: the word goes to the old id', JSON.stringify({ told: r.told }));
  // the same with no restart: the lift alone
  const W = await world({ start: true }), id = await W.filed(); W.change(); W.hold(true); await W.eng.approve(id, {}); await settled('kept', () => (W.of(id).receiptDelivery || {}).kept === 'unread');
  /** what an open page reads on the card each time it is told to read it again */
  const reads = (X, p) => { const l = []; X.events.push = (m) => { if (m.type === 'channel-outbox-updated') l.push((P.receiptFateOf(X.of(p)) || {}).kind); return 0; }; return l; }, page = reads(W, id);
  W.hold(false); await settled('handed over at the lift, and its card told', () => W.delivered.length > 0 && page.length > 0 && page[page.length - 1] !== 'kept'); ok(page.length > 0 && page[page.length - 1] !== 'kept', '⑤ …and an open page is told once it is out', JSON.stringify(page));
  ok(W.told() === NEW && W.kept() === NEW, '⑤ …with no restart, the lift alone sends it, for its next turn where nobody asked for a wake', JSON.stringify({ told: W.told(), kept: W.kept() }));
  // the page is told that nobody can say it (an open filter takes no id from such a row)
  W.hold(true); const un = W.eng.outboxView().proposals.find((p) => p.id === id), its = W.eng.statusFor(who(NEW)); W.hold(false); const said = W.eng.outboxView().proposals.find((p) => p.id === id); ok(un.drafterUnsaid === 'unread' && !un.drafterNow && !('drafterUnsaid' in said) && said.drafterNow === NEW && its.proposals.length === 0, '⑤ …the page\'s own view says that nobody can say whose it is, and says whose at the lift', JSON.stringify([un.drafterUnsaid, said.drafterNow]));
  // a plain message asks nothing about an earlier draft: it is filed under the id its conversation has, at the time it has
  W.hold(true); const plain = await W.eng.propose(who(NEW), A, C, { text: 'a plain message' }); W.hold(false); ok(plain.ok && W.of(plain.proposal.id).draftedBy.id === NEW && (await doors(W, NEW, plain.proposal.id)) === OWN, '⑤ …a new message needs no answer of the list: it is filed, and is its own', word(plain)); W.eng.stop();
  const U = await world({ start: true, engine: red('draft-page-untold', ['{ await receipt(id); notifyOutbox([id]); }', '{ await receipt(id); }']) }), uid = await U.filed(); U.change(); U.hold(true); await U.eng.approve(uid, {}); await settled('kept', () => (U.of(uid).receiptDelivery || {}).kept === 'unread'); const old = reads(U, uid); U.hold(false); await settled('handed over at the lift, and its card written', () => U.delivered.length > 0 && (P.receiptFateOf(U.of(uid)) || {}).kind !== 'kept'); await turns(); U.eng.stop();
  ok(old.length > 0 && old[old.length - 1] === 'kept', '⑤ RED, not told: its card goes on saying that it is kept here', JSON.stringify(old));
  // the end of «not known» is told where no draft has gone on as well: a page opened or told meanwhile has each of them as nobody's to say
  const end = async (engine) => { const X = await world({ start: true, engine }), xid = await X.filed(), l = []; await turns(); X.events.push = (m) => { if (m.type === 'channel-outbox-updated') l.push((m.outbox.proposals.find((p) => p.id === xid) || {}).drafterUnsaid || 'known'); return 0; };
    X.hold(true); const page = X.eng.outboxView().proposals.find((p) => p.id === xid).drafterUnsaid; X.hold(false); await turns(); X.hold(false); await turns(); X.eng.stop(); return `${page}, told ${l.join()}`; };
  const e = await end(), u = await end(red('draft-page-end-untold', ['(namesOwed && all.length)', '(namesOwed && moved.length)']));
  ok(e === 'unread, told known', '⑤ …and an open page is told of the end of that time, once, though no draft has gone on', e); ok(u === 'unread, told ', '⑤ RED, told only of drafts that have gone on: the page keeps «nobody can say» until the next word about any draft', u);
}
{
  // a replace a stop had cut in half (the new one filed, the old one not yet taken back), across a change of the id and a start with the list held
  const leg = async (engine) => { const W = await world(), a = await W.filed(); W.change(); await beat(); const b = await W.filed(NEW, 'the build is done, and tested'); await W.eng.store.outbox.update((ob) => { ob.proposals[b].replaces = a; }); W.eng.stop();
    const N = await world({ on: W, held: true, runs: [NEW], engine, start: true }); await turns(); const early = N.of(a).state; N.hold(false); for (let i = 0; i < 10 && N.of(a).state !== 'withdrawn'; i++) await turns(4); const out = `${early}, ${N.of(a).state} ${N.of(a).replacedBy === b ? 'for it' : ''}`; N.eng.stop(); return out; };
  const g = await leg(), r = await leg(red('draft-half-asked', ['{ replacedBy: q.id, shown: true })).then(', '{ replacedBy: q.id })).then(']));
  ok(g === 'withdrawn, withdrawn for it', '⑤ a replace cut in half by a stop: finished at the start, before the list reads and though its two drafts were filed under two ids', g); ok(r.startsWith('awaiting-approval, awaiting-approval'), '⑤ RED, whose it is asked again: at a start nobody can say, and the person has both cards', r);
}
{
  // …and a replace whose new draft was being filed as the id changed, or as the list was held
  const leg = async (then, engine) => { const W = await world({ engine }), a = await W.filed(); const r = await W.eng.replaceProposal({ replaces: a, by: who(OLD), make: async () => { const made = await W.eng.propose(who(OLD), A, C, { text: 'the build is done, and tested' }); await beat(); then(W); return made; } });
    const out = `${word(r)} ${W.of(a).state} ${W.of(a).replacedBy === (r.proposal || {}).id} ${W.all().filter((p) => p.state === 'awaiting-approval').length}`; W.hold(false); W.eng.stop(); return out; };
  const asked = red('draft-replace-asked-twice', ['{ replacedBy: newId, notifyNow: false, shown: true });', '{ replacedBy: newId, notifyNow: false });']), change = (W) => W.change(), hold = (W) => W.hold(true), g = [await leg(change), await leg(hold)], r = [await leg(change, asked), await leg(hold, asked)];
  ok(g.join() === 'ok withdrawn true 1,ok withdrawn true 1', '⑤ a change of the id, or a hold, while the new draft is being filed: the old one is taken back all the same, and one card stands', g.join()); ok(r.join() === 'ok awaiting-approval false 2,ok awaiting-approval false 2', '⑤ RED, whose it is asked again after the new one was filed: both stand, and the same message could go out twice', r.join());
}

console.log('⑥ a change the list does not show');
{
  const leg = async (engine) => { const W = await world({ engine, start: true }), id = await W.filed(); await W.sees(NEW); await W.sees(OTHER); const map = W.tasks._state.later || (W.tasks._state.later = {}), t = W.of(id).at; TM.laterMove(map, `claude:${OLD}`, `claude:${NEW}`, t - 5, t + 5);
    const out = { scene: !!(W.tasks.ownersNow([{ id: OLD, at: t, kept: true }])[0].maybe), doors: [await doors(W, OLD, id), await doors(W, NEW, id), await doors(W, OTHER, id)], lists: listed(W, NEW), state: W.of(id).state }, row = W.eng.listFor(who(NEW)).conversations.find((q) => q.id === C) || {}; out.count = `${row.awaiting} ${row.awaitingUnshown}`;
    await W.eng.approve(id, {}); await settled('the decision taken', () => !!(W.of(id).receiptDelivery || {}).at); W.hold(false); await turns(); W.hold(false); await turns(); out.told = W.told() || W.kept(); out.fate = P.receiptFateOf(W.of(id)); out.words = P.receiptFateText(out.fate); W.eng.stop(); return out; };
  const g = await leg(); ok(g.scene, '⑥ (the scene) a change learned from the records at an update: whether the draft went over with it is not shown', JSON.stringify(g));
  ok(g.doors[0] === UNSHOWN && g.doors[1] === UNSHOWN && g.doors[2] === ANOTHER && g.state === 'awaiting-approval' && g.lists === '0 0 noted' && g.count === '0 1', '⑥ both that it may be are refused by name at every door; to another conversation it is another\'s; nothing is done, and the lists, and the count beside the channel, say what they leave out', JSON.stringify(g));
  ok(g.told === '' && g.fate.kind === 'kept' && g.fate.why === 'not-shown' && /tell Worker in its chat/.test(g.words), '⑥ the receipt is sent to nobody on a guess: it stays on its card, and the person is told to tell the agent', JSON.stringify({ told: g.told, fate: g.fate, words: g.words }));
  const r = await leg(red('draft-guess-unshown', GUESS)); ok(r.scene && r.told !== '', '⑥ RED, the filed id taken where nothing shows it: somebody is told', JSON.stringify({ told: r.told }));
}

{
  // so many changes since that the list goes back too short for this draft: it names nobody. It is said to one that sees the channel, and to no stranger, who would learn that something stands under that id
  const leg = async (engine) => { const W = await world({ engine }), id = await W.filed(), t = W.of(id).at, map = W.tasks._state.later || (W.tasks._state.later = {}); for (let i = 0; i <= TM.LATER_MAX; i++) TM.laterMove(map, `claude:x${i}`, `claude:y${i}`, t + 5 + i); const n = TM.laterBound(map); HOLD.noteChange();
    const lost = W.tasks.ownersNow([{ id: OLD, at: t, kept: true }])[0].lost === true, ask = (x, p) => word(W.eng.statusFor(who(x), p)); await W.sees(THIRD); const out = `${n} ${lost} ${ask(THIRD, id)} ${ask(OTHER, id)} ${ask(OTHER, 'p-none')}`; W.eng.stop(); return out; };
  const g = await leg(), r = await leg(red('draft-lost-to-all', [SB, "const SB = ((m) => ({ ...m, doneBy: (n, me, at, list, of) => m.doneBy(n, me, at, list, of, () => true) }))(require('./stored-by.js'));   // row B-8e40"]));
  ok(g === '1 true owner_not_shown not-found not-found', '⑥ a list that goes back too short for a draft: one that sees the channel hears that it is not shown; a stranger hears what it hears of a draft that is not there', g); ok(r === '1 true owner_not_shown owner_not_shown not-found', '⑥ RED, said to everybody: a stranger learns which ids stand', r);
}

console.log('⑦ the hub hands the list to its engine, and the person\'s page');
{
  const src = (f) => fs.readFileSync(at(f), 'utf8');   // every leg above hands the list over itself: the two lines that do it in a hub
  ok(/^require\('\.\/groups-hold\.js'\)\.setNames\(openedNamesNow\);/m.test(src('src/server/mounts-plugins-wiring.js')) && /^ +const channels = createEngine\(\{[^\n]* namesNow: HOLD\.namesNow, whenNames: HOLD\.whenNames/m.test(src('src/server/channels-wiring.js')), '⑦ the hub\'s own wiring: the Task Groups\' list is set, and the channels engine is handed it and its news');
}
{
  const W = await world({ start: true }), id = await W.filed(); const rows = () => W.eng.outboxView().proposals, chip = (k) => CHIP.outboxChipOf({ proposals: rows(), apiCards: [] }, k).waiting, was = [chip(OLD), chip(NEW)].join(); W.events.length = 0; W.change();
  const heard = W.events.filter((m) => m.type === 'channel-outbox-updated' && m.changed.includes(id)).map((m) => m.outbox.proposals.find((p) => p.id === id).drafterNow), row = rows().find((p) => p.id === id), one = W.eng.outboxView({ id }).proposals[0], chat = W.eng.outboxView({ ids: [id] }).proposals.map((p) => p.drafterNow).join();
  ok(was === '1,0' && [chip(OLD), chip(NEW)].join() === '0,1' && row.drafterNow === NEW && row.draftedBy.id === OLD && one.drafterNow === NEW && chat === NEW, '⑦ the chip of the chat and the Outbox\'s filter count the draft for the conversation that went on, and not for the old id opened again; its chat goes on drawing the card', JSON.stringify({ was, now: [chip(OLD), chip(NEW)], one: one.drafterNow, chat }));
  ok(heard.length === 1 && heard[0] === NEW, '⑦ an open page is told at the change', JSON.stringify(heard)); W.change(NEW, THIRD); HOLD.noteChange(); const seen = W.events.filter((m) => m.type === 'channel-outbox-updated').length; HOLD.noteChange(); ok(W.events.filter((m) => m.type === 'channel-outbox-updated').length === seen && rows().find((p) => p.id === id).drafterNow === THIRD, '⑦ …once a change, not once a signal of the store', String(seen)); W.eng.stop();
}
HOLD.setHeld(null); HOLD.setNames(null);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
