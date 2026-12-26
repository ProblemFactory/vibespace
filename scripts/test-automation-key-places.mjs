#!/usr/bin/env node
// test-automation-key-places — FAST. TWO LIMITS OF A KEY (row B-5418 U3, lane bl-design): WHICH AGENTS its conversations may run on, and HOW MANY of the conversations it opened may run at a time.
// The real automation engine over a real vault and a real For-you store (scripts/automation-keys-world.mjs), the real Task Group store in ⑨, the real wake of an ended conversation in ⑧ and the
// real resume line in ⑩; a start is a stand-in that puts a live session into the map the engine is handed. Each law stands beside a copy without the one line it rests on, and the copy does
// what the law forbids.
//   ① the law itself, what a pick may be, what stands when a save leaves one out · ② who is counted · ③ two starts at once · ④ a place is given back · ⑤ no card for what would be refused
//   ⑥ a resume, one that waits in the line too, and the grant and the reach of one that has rested · ⑥a who asked, whatever its window shows by then · ⑥b who was told «queued» hears that it did not start · ⑦ the bound is that of the key that opened it · ⑧ a wake that would start one by itself · ⑨ a team's keys count as one
//   ⑩ the line tells when a start has really ended · ⑪ which agents · ⑫ an opening that answered too late · ⑬ while the file cannot be read
// Run: node scripts/test-automation-key-places.mjs
import { scratch, anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { keysWorld } from './automation-keys-world.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const PURE = 'src/automation-keys.js', EF = 'src/server/automation-engine.js', WF = 'src/server/delivery-wake.js', LF = 'src/server/resume-line.js';
const A = require('../src/automation-keys.js'), ENG = require('../src/server/automation-engine.js'), WAKE = require('../src/server/delivery-wake.js'), LINE = require('../src/server/resume-line.js'), HOOKS = require('../src/server/vault-hooks.js'), DOORS = require('../src/routes/automation.js'), GS = require('../src/server/grants-store.js'), OPS = require('../src/server/conversation-ops.js');
const { harnessRowOf } = require('../src/resume-line.js'), { capsOf } = require('../src/backend-caps.js');
const TK = require('../src/team-key.js'), TF = require('../src/server/team-facts.js'), TL = require('../src/team-line.js'), CLI = require('../data/bin/vibespace-api'), { TaskGroupManager } = require('../src/task-groups.js');
const { ok, report } = checker(), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const TMP = scratch('automation-key-places'); fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { } });
const MK = mutantCopies('automation-key-places', REPO), without = (file, from, to, name) => MK.load(file, anchored(text(file), from, to, name), name);
const { mkWorld, caller } = keysWorld({ dir: TMP, now: Date.UTC(2026, 11, 23, 9, 0) });
const ROOT = path.join(TMP, 'proj'); fs.mkdirSync(ROOT, { recursive: true });
const LIMITS = { cwdRoots: [ROOT], accounts: 'any', permissionModes: ['default'], models: 'any', modes: ['chat'] };
const need = (r, what) => { if (!r || !r.ok) throw new Error(`${what}: ${r && r.code} ${r && r.why}`); return r; };
const asRead = (x, id) => ({ base: x.engine.list().keys.find((k) => k.id === id).stamp });   // a save that gives says which key it read (row B-acf4)
/** a hub that can not read who holds which key, where some key is on file (with none there is nothing to read) */
const unread = (x) => ({ ok: !!x.engine.list().held });
/** turns of the loop until `is()` holds → did it; a scene that never forms answers false, and its leg is red by name */
const until = async (is, turns = 4000) => { for (let i = 0; i < turns; i++) { if (is()) return true; await new Promise((r) => setTimeout(r, 1)); } return is(); };

/** THE RECORD OF AN END, AS THE HUB HAS IT: gone once its conversation runs again, for the next look at the list deletes it (src/server/boot-restore.js stoppedSessions) */
const recordOf = (live, kept) => async (key) => ([...live.values()].some((s) => key.endsWith(`:${s.backendSessionId}`)) ? LINE.keptFacts(null) : kept);

let made = 0;
/** one hub: `live` = who runs now. `over`: a later one over the folder of an earlier (its `w`) · `reads: false`: it can not read who holds which key, from its start. `H`: what the next start does: `gate` (a promise it waits for), `fails` (it answers this code), `throws`, `queue` (the resume waits in the line) */
async function world({ E = ENG, teams = null, line = null, verbsOf = null, timers = null, over = null, reads = true } = {}) {
  const w = over || await mkWorld(`w${++made}`), log = [], live = new Map(), H = { gate: null, fails: null, throws: false, queue: false, known: true, reads, began: 0, waiting: [], on: {} }; let n = 0, c = 0;
  const start = (conv, backend = 'claude') => { const wid = `s-${++n}`; live.set(wid, { backend, mode: 'chat', claudeSessionId: backend === 'claude' ? conv : null, backendSessionId: conv }); return wid; };
  const end = (conv) => { for (const [wid, s] of [...live]) if (s.backendSessionId === conv) live.delete(wid); };
  const act = async (go) => { H.began++; if (H.gate) await H.gate; if (H.throws) throw new Error('the start threw'); return H.fails ? { ok: false, code: H.fails, why: 'the start failed' } : go(); };
  const verbs = {
    'conversations.open': (args, ctx) => act(() => { const backend = args.backend || 'claude', conv = `c-${++c}`, wid = start(conv, backend); ctx.opened(wid); return { ok: true, sessionId: wid, claudeSessionId: conv, sessionKey: `${backend}:${conv}` }; }),
    'conversations.resume': async (args, ctx) => {
      const conv = args.target, backend = H.on[conv] || 'claude', m = await ctx.reopenMode({ conversationId: conv, backend, ranIn: 'default' }); if (!m.ok) return m;
      if (H.queue) { ctx.keeps(); H.waiting.push({ conv, over: ctx.over, still: ctx.still }); return { ok: true, queued: true, position: 1 }; }
      return act(() => ({ ok: true, sessionId: start(conv, backend) }));
    },
  };
  const engine = E.create({ dataDir: w.dir, vault: w.vault, userTodos: w.userTodos, now: w.now, verbs: verbsOf ? { ...verbs, ...verbsOf({ live, H, start }) } : verbs, log: (l) => log.push(l), ...(timers ? { timers } : {}), grants: () => (H.reads ? GS.forDir(w.dir) : { ...GS.forDir(w.dir), health: () => ({ readable: false }) }), attention: HOOKS.createVaultAttention({ userTodos: w.userTodos, now: w.now }), liveSessions: () => (H.known ? live : null), teams,
    openFacts: line ? { teamLine: async (rows, agent, folder) => TL.planVerdict(rows, { ...line, agent, folder }) } : {} });
  /** a key, given to conv-1 for the whole instance → its id */
  const key = (name, limits = {}, { given = true, ...more } = {}) => { const id = need(engine.mint({ name, scopes: ['conversations.open', 'conversations.resume'], limits: { ...LIMITS, ...limits }, ...more }), name).key.id; if (given) need(engine.grant(id, ['session:conv-1'], { reach: 'instance' }), name); w.tick(1000); return id; };
  /** one call → 'ok <the conversation>' | 'ok waits' | the refusal's code; the whole answer stands in `x.said` */
  const use = async (verb, args, want, who = 'conv-1', more = {}) => { const r = await engine.use({ caller: caller({ conversationId: who, sessionKey: `claude:${who}` }), verb: `conversations.${verb}`, args, want, ...more }); x.said = r; return r.ok ? `ok ${r.result.queued ? 'waits' : r.result.claudeSessionId || args.target}` : r.code; };
  const x = { w, engine, live, H, start, end, key, log, said: null, open: (want, args = {}, who, more) => use('open', { cwd: ROOT, name: 'a job', ...args }, want, who, more), resume: (conv, want, who, more) => use('resume', { target: conv }, want, who, more),
    runs: () => [...live.values()].map((s) => s.backendSessionId).join(), cards: () => (w.userTodos.snapshot().open || []).filter((i) => i.action && i.action.type === ENG.ACTION_TYPE),
    told: () => (w.userTodos.snapshot().open || []).filter((i) => i.action && i.action.type === 'vault-use-failed').map((i) => i.action.code) };
  return x;
}
const FULL = 'running_full', TAKES = 'placing.add(p);', GIVES = 'finally { if (place && !keeps) place.over(); }', REFUSES = 'if (no) return named(no.code, no.why, { field: no.field, limits: limitsTold(k) });';
const uncounted = without(EF, REFUSES, '', 'the-number-is-not-asked');

console.log('① the law');
{
  const two = { ...LIMITS, running: 2 }, nine = Array.from({ length: 9 }, (_, i) => `c-${i + 1}`), v = A.runningVerdict({ ...LIMITS, running: 9 }, nine), torn = A.limitsOf({ ...LIMITS, running: 'two' });
  ok(A.runningVerdict(LIMITS, nine) === null && A.runningVerdict(two, ['c-1']) === null && A.runningVerdict(two, ['c-1', 'c-2']).code === FULL && A.CODES[FULL] === 403 && A.CODES.agent_not_allowed === 403, 'no such bound, or room: nothing is said; as many as it may: refused by its own code');
  ok(v.why.includes('9 of 9 run: c-1,') && v.why.includes('c-8 and 1 more') && !v.why.includes('c-9'), 'the refusal names who has the places, eight at most, and how many more', v.why);
  ok(torn.running === 0 && A.runningVerdict(torn, []).code === FULL && A.runningVerdict(torn, []).why.includes('could not be read'), 'a number on file that nobody can read lets nothing start, and says so', torn);
  const no = [{ running: 0 }, { running: 501 }, { running: 1.5 }, { running: '5' }, { running: true }, { agents: [] }, { agents: 'claude' }, { agents: ['a b'] }].map((m) => A.limitsPlan({ ...LIMITS, ...m }, ['conversations.open']).code), none = A.limitsPlan({ ...LIMITS, agents: 'any', running: null }, ['conversations.open']);
  ok(no.length === 8 && no.every((c) => c === 'bad_args') && none.ok && !('agents' in none.limits) && !('running' in none.limits), 'a pick that is no whole number from 1 to 500, or names no agent, is refused by name; «any» and null are no bound, and nothing is kept of them', { no, none });
  const said = A.limitsWords({ ...LIMITS, agents: ['claude', 'codex'], running: 2 });
  ok(said.endsWith(' · agents claude, codex · at most 2 running at a time') && CLI.limitsWords({ ...LIMITS, agents: ['claude', 'codex'], running: 2 }) === said && A.limitsWords(LIMITS).endsWith('modes chat'), 'an agent reads both in the key\'s limits, from the hub and from its own command alike; a key without them reads as before', said);
  ok([FULL, 'agent_not_allowed'].every((c) => typeof DOORS.WORDS[c] === 'string') && DOORS.STATUS[FULL] === 403 && DOORS.STATUS.not_ready === 503, 'the page\'s door has words for both, and a status');
  const x = await world(), k = x.key('bounded', { agents: ['claude'], running: 2 }), now = () => { const L = x.engine.list().keys.find((r) => r.id === k).limits; return `${L.agents || 'any'} ${L.running || 'none'}`; }, seen = [now()];
  need(x.engine.edit(k, { limits: LIMITS }), 'a save that says neither'); seen.push(now()); need(x.engine.edit(k, { limits: { ...LIMITS, agents: 'any', running: null } }, asRead(x, k)), 'a save that takes both away'); seen.push(now());
  ok(same(seen, ['claude 2', 'claude 2', 'any none']), 'a save that does not name them (the key\'s form has no field for them yet) leaves them standing; the owner\'s own word takes them away', seen);
  // a key with neither is the key of before: any agent, as many as are asked, nothing of either on file or in the answer
  const plain = x.key('neither'), had = []; for (const backend of ['claude', 'codex', 'claude', 'claude']) had.push((await x.open(plain, { backend })).slice(0, 2)); const rec = x.engine.list().keys.find((r) => r.id === plain).limits;
  ok(same(had, ['ok', 'ok', 'ok', 'ok']) && !('agents' in rec) && !('running' in rec) && same(Object.keys(rec).sort(), Object.keys(A.limitsOf(LIMITS)).sort()), 'a key with neither set opens as before: on any agent, as many as are asked, and its record has neither', { had, rec });
}

console.log('② who is counted');
{
  const story = async (E) => { const x = await world({ E }), k = x.key('two at a time', { running: 2 }), out = [await x.open(k), await x.open(k), await x.open(k)]; x.why = x.said.why; x.field = x.said.field; x.lim = x.said.limits; x.end('c-1'); out.push(await x.open(k), x.runs()); return { x, k, out }; };
  const { x, k, out } = await story(ENG), red = await story(uncounted);
  ok(same(out, ['ok c-1', 'ok c-2', FULL, 'ok c-3', 'c-2,c-3']) && x.why.includes('2 of 2 run: c-1, c-2') && x.field === 'running' && x.lim && x.lim.running === 2, 'two run: the third opening is refused, with who has the places; one ends, and there is a place', { out, why: x.why });
  const told = x.told(), gone = x.key('taken back'); need(x.engine.revoke(gone), 'the revoke'); const after = [await x.open(gone), x.told()];
  ok(!told.length && same(after, ['key_revoked', ['key_revoked']]), 'the person is not told of it (the number is theirs and does its work), as they are of a key taken back', { told, after });
  ok(red.out[2] === 'ok c-3', 'RED (the number is not asked): a third one runs', red.out);
  // a person's hand, and others' conversations
  x.end('c-2'); const free = await x.open(k); x.end(free.slice(3)); x.start('c-2'); const again = await x.open(k), own = x.said.why; x.end('c-2');
  ok(again === FULL && own.includes('c-2') && own.includes('c-3'), 'one it opened that a person resumed counts, whoever brought it back', own);
  const other = x.key('without a number'), theirs = await x.open(other); x.start('nobody-s'); const beside = await x.open(k);
  ok(theirs.startsWith('ok') && beside.startsWith('ok'), 'what another key opened, or no key, has no place of this one\'s', { theirs, beside, runs: x.runs() });
  const mine = ['c-3', beside.slice(3)], had = x.runs(); need(x.engine.edit(k, { limits: { ...LIMITS, running: 1 } }), 'a lower number');
  const low = [x.runs() === had, await x.open(k)]; x.end(mine[0]); low.push(await x.open(k)); x.end(mine[1]); low.push((await x.open(k)).slice(0, 2));
  ok(same(low, [true, FULL, FULL, 'ok']), 'a lower number ends nobody: what runs goes on, and the next one starts when fewer run', low);
  // a hub that has just started does not know yet who runs
  const early = async (E) => { const y = await world({ E }), b = y.key('bounded', { running: 1 }), f = y.key('free'); y.H.known = false; const r = [await y.open(b), await y.open(f)]; return { r, began: y.H.began, why: y.said }; };
  const e = await early(ENG), er = await early(without(EF, 'if (!live || db.bad) return null;', 'if (!live) return [];', 'nobody-known-is-nobody'));
  ok(same(e.r, ['not_ready', 'ok c-1']) && e.began === 1 && er.r[0] === 'ok c-1', 'before what ran is taken back, a key with a number starts nothing and says why; one without goes on. RED (an empty map taken for nobody): it opens', { e, er });
}

console.log('③ two at once');
{
  const both = async (E) => { const x = await world({ E }), k = x.key('one at a time', { running: 1 }); let go, done = 0; x.H.gate = new Promise((r) => { go = r; }); const ps = [x.open(k), x.open(k)]; for (const p of ps) p.then(() => { done++; });
    const formed = await until(() => x.H.began + done >= 2); go(); return { formed, out: (await Promise.all(ps)).sort(), runs: x.runs() }; };
  const g = await both(ENG), red = await both(without(EF, TAKES, '', 'a-place-that-is-not-taken'));
  ok(g.formed && same(g.out, ['ok c-1', FULL]) && g.runs === 'c-1', 'the second is refused while the first is still starting: the place is taken before anything is made', g);
  ok(red.formed && same(red.out, ['ok c-1', 'ok c-2']), 'RED (the place is not taken): both start', red);
}

console.log('④ a place is given back');
{
  const after = async (E, how) => { const x = await world({ E }), k = x.key('one at a time', { running: 1 }); x.H[how] = how === 'throws' ? true : 'failed'; const a = await x.open(k); x.H[how] = null; return [a, await x.open(k)]; };
  const g = [await after(ENG, 'fails'), await after(ENG, 'throws')], held = without(EF, GIVES, 'finally { }', 'a-place-that-is-kept'), red = await after(held, 'fails');
  ok(same(g, [['failed', 'ok c-1'], ['failed', 'ok c-1']]), 'a start that failed, or threw, leaves its place to the next', g);
  ok(same(red, ['failed', FULL]), 'RED (it is not given back): the key opens nothing any more', red);
  // a start that never settles keeps its place, for it may still land: the journal says so once it has been long
  const long = async () => { const set = [], x = await world({ timers: { set: (fn, ms) => { const t = { fn, ms, unref() { } }; set.push(t); return t; }, clear: (t) => { if (t) t.off = true; } } }), k = x.key('one at a time', { running: 1 }), said = () => x.log.filter((l) => /has had its place among the running ones/.test(l)); let go; x.H.gate = new Promise((r) => { go = r; });
    const p = x.open(k), formed = await until(() => x.H.began === 1), t = set.find((o) => o.ms === 600000), early = said().length; if (t) t.fn(); const l = said(), full = await x.open(k); go(); const r = await p; return { formed, early, lines: l.length, names: !!l[0] && l[0].includes(k) && l[0].includes('for 10 minutes'), full, r, off: !!t && t.off === true }; };
  const lg = await long(); ok(same(lg, { formed: true, early: 0, lines: 1, names: true, full: FULL, r: 'ok c-1', off: true }), 'a start that holds its place for ten minutes is named in the journal, once, and holds it on; one that ends says nothing more', lg);
}

console.log('⑤ no card for what would be refused');
{
  const asks = async (E) => { const x = await world({ E }), k = x.key('one at a time', { running: 1 }, { given: false }), gone = new AbortController(); need(x.engine.grant(k, ['session:conv-9']), 'another conversation has it'); const first = await x.open(k, {}, 'conv-9'); let end = null;
    const p = x.open(k, {}, 'conv-1', { signal: gone.signal }).then((r) => { end = r; }), formed = await until(() => end !== null || x.cards().length > 0), cards = x.cards().length; gone.abort(); await p; return { first, formed, cards, end }; };
  const g = await asks(ENG), red = await asks(without(EF, 'const full = placeFor(key, { take: false }); if (!full.ok) return done({ ...full, args: v0.args }, key.id);', '', 'the-person-is-asked-first'));
  ok(g.first === 'ok c-1' && g.formed && g.cards === 0 && g.end === FULL, 'a conversation without the key asks for an opening while the key is full: it is refused at once, and the person is asked nothing', g);
  ok(red.formed && red.cards === 1 && red.end === 'caller_gone', 'RED (not looked at before the card): the person is asked about what would then be refused', red);
}

console.log('⑥ a resume, and one that waits its turn');
{
  const x = await world(), k = x.key('one at a time', { running: 1 }), out = [await x.open(k)]; x.end('c-1'); out.push(await x.open(k), await x.resume('c-1', k)); const why = x.said.why; x.end('c-2'); out.push(await x.resume('c-1', k), await x.open(k));
  ok(same(out, ['ok c-1', 'ok c-2', FULL, 'ok c-1', FULL]) && why.includes('1 of 1 run: c-2') && x.said.why.includes('1 of 1 run: c-1'), 'a key brings no ended one back over its number; brought back it counts, once', { out, why, last: x.said.why });
  const line = async (E) => { const y = await world({ E }), key = y.key('one at a time', { running: 1 }), r = [await y.open(key)]; y.end('c-1'); y.H.queue = true; r.push(await y.resume('c-1', key), await y.open(key)); const wait = y.H.waiting[0]; if (wait) wait.over(); r.push(await y.open(key)); return r; };
  const g = await line(ENG), red = await line(without(EF, GIVES, 'finally { if (place) place.over(); }', 'who-waits-has-no-place'));
  ok(same(g, ['ok c-1', 'ok waits', FULL, 'ok c-2']), 'a resume that waits in the line has its place already; when its start has ended without one, the place is free', g);
  ok(red[2] === 'ok c-2', 'RED (it has none): another one starts in its place', red);
  // the window it was opened in shows another conversation by now (a «/clear»): what the key started there runs on, also while the one that ran there before is brought back
  const cleared = async (E) => { const y = await world({ E }), key = y.key('one at a time', { running: 1 }), r = [await y.open(key)], s = y.live.get('s-1'); s.backendSessionId = s.claudeSessionId = 'c-9'; r.push(await y.resume('c-1', key), y.runs()); return r; };
  const cg = await cleared(ENG), cr = await cleared(without(EF, ' && [but, null].includes(addressableId(live.get(wid) || {}) || null))', ')', 'its-row-is-left-out-whole'));
  ok(same(cg, ['ok c-1', FULL, 'c-9']) && same(cr, ['ok c-1', 'ok c-1', 'c-9,c-1']), 'the window it was opened in shows another conversation by now: that window has the place, so the one before is not brought back beside it. RED (its row is left out whole): two run', { cg, cr });
  // it ran at the end of its wait: counted by itself, no longer by the place
  const z = await world(), k2 = z.key('two at a time', { running: 2 }), r = [await z.open(k2), await z.open(k2)]; z.end('c-1'); z.H.queue = true; r.push(await z.resume('c-1', k2)); const wait = z.H.waiting[0], turn = [await wait.still({})]; need(z.engine.edit(k2, { limits: { ...LIMITS, running: 1 } }), 'a lower number'); turn.push((await wait.still({}) || {}).code);
  z.start('c-1'); wait.over(); need(z.engine.edit(k2, { limits: { ...LIMITS, running: 3 } }, asRead(z, k2)), 'three'); r.push(await z.open(k2), await z.open(k2));
  ok(same(turn, [null, FULL]) && same(r, ['ok c-1', 'ok c-2', 'ok waits', 'ok c-3', FULL]), 'at its turn it is asked once more, for the number may be lower by then; once it runs it is counted once', { turn, r });
  // …and through the verb the hub has, over the line it has: one that waits its turn there keeps its place past the answer, and gives it back when its start has ended
  const real = async (O) => {
    let free = null, ended = false; const held = new Promise((r) => { free = r; }), line = LINE.createResumeLine({ maxStarts: 1, log: () => { }, start: LINE.startThrough({ reopen: async (s) => { if (s.sessionKey === 'claude:c-busy') await held; else y.start(s.sessionKey.slice('claude:'.length)); return { ok: true, sessionId: 's-z' }; } }) });
    const kept = { goal: 'none', queue: 0, timerMark: null, mode: 'chat', cwd: ROOT, hostId: null, kept: true, stoppedAt: 5, stopReason: 'dead-socket-at-boot', permission: 'default' }, y = await world({ verbsOf: ({ live }) => ({ 'conversations.resume': O.automationVerbs({ activeSessions: live, resumeLine: { submit: (e) => { const q = line.submit(e); q.result.then(() => { ended = true; }); return q; } }, resumeFactsOf: recordOf(live, kept), isArchived: () => false,
      resumeRowOf: () => ({ headless: true, resumeContinues: 'nothing' }), listedRow: async () => ({ answered: true, row: { cwd: ROOT } }), savedModeOf: () => null, deadOf: (t) => ({ conversationId: t, sessionKey: `claude:${t}`, name: 'a job', groups: [] }) })['conversations.resume'] }) });
    const key = y.key('one at a time', { running: 1 }), r = [await y.open(key)]; y.end('c-1'); line.submit({ target: 'claude:c-busy', payload: {} }); r.push((await y.resume('c-1', key)), await y.open(key)); free(); r.push(await until(() => ended), y.runs(), await y.open(key)); for (const c of ['c-1', 'c-2']) y.end(c); r.push((await y.open(key)).slice(0, 2)); return r; };
  const OF = 'src/server/conversation-ops.js', rg = await real(OPS), rKeeps = await real(without(OF, "if (typeof ctx.keeps === 'function') ctx.keeps();   // the line says", '// the line says', 'its-place-goes-with-the-answer-queued')), rOver = await real(without(OF, "over: (r) => { rested = true; if (typeof ctx.over === 'function') ctx.over(); if (r) ended(r); else mine = null; }", 'over: null', 'nobody-hears-that-it-ended'));
  ok(same(rg, ['ok c-1', 'ok waits', FULL, true, 'c-1', FULL, 'ok']), 'the resume verb of the hub: while it waits its turn it has its place, it starts in its turn, counts while it runs, and leaves the place when it has ended', rg);
  ok(rKeeps[2] === 'ok c-2' && rOver[6] === FULL.slice(0, 2), 'RED (its place goes with the answer «queued»): another one starts in it. RED (its end is told to nobody): the key opens nothing any more', { rKeeps, rOver });
  // one that rests in the line (something could not be read at its turn) gives its place back meanwhile, for nothing runs; at its next turn it takes one, and rests on while there is none
  const rested = async (E) => { const y = await world({ E }), key = y.key('one at a time', { running: 1 }), r = [await y.open(key)]; y.end('c-1'); y.H.queue = true; r.push(await y.resume('c-1', key)); const wait = y.H.waiting[0]; wait.over(); r.push(await y.open(key)); const full = await wait.still({}); r.push(full && full.code, !!full && full.rests === true); y.end('c-2'); r.push(await wait.still({}), await y.open(key)); wait.over(); r.push(await y.open(key)); return r; };
  const rs = await rested(ENG), rsEnds = await rested(without(EF, 'return gaveBack ? { ...room, rests: true } : room; place = room; }', 'return room; place = room; }', 'its-place-is-lost')), rsTakes = await rested(without(EF, '{ conversationId: asked0.conversationId }) : place; if (!room.ok)', '{ conversationId: asked0.conversationId, take: false }) : place; if (!room.ok)', 'it-takes-no-place-again'));
  ok(same(rs, ['ok c-1', 'ok waits', 'ok c-2', FULL, true, null, FULL, 'ok c-3']), 'one that rests has no place: another starts; its turn comes again and there is none, so it rests on; then it takes the one that is free, and leaves it at its end', rs);
  ok(rsEnds[4] === false && rsTakes[6] === 'ok c-3', 'RED (no room at that turn ends it): whoever was told «queued» is dropped, because a file could not be read. RED (it takes none again): two start in one place', { rsEnds, rsTakes });
  // …and it is judged anew after it, by the mode it would come back in: a person may have saved a stricter one while it waited. One that only waited its turn starts as it was judged when it was asked for
  const stricter = async (E) => { const y = await world({ E }), key = y.key('two modes', { permissionModes: ['default', 'plan'] }), r = [await y.open(key)]; y.end('c-1'); y.H.queue = true; r.push(await y.resume('c-1', key)); const wait = y.H.waiting[0], turn = async (saved) => { const no = await wait.still({ ranIn: 'default', saved }); return no ? no.code : 'starts'; }; r.push(await turn('plan')); wait.over(); r.push(await turn(null), await turn('plan'), await turn('acceptEdits')); return r; };
  const st = await stricter(ENG), stRed = await stricter(without(EF, 'if (!key.team && !hasRested) return null;', 'if (!key.team) return null;', 'judged-once-for-all'));
  ok(same(st, ['ok c-1', 'ok waits', 'starts', 'starts', 'permission_not_allowed', 'permission_not_allowed']) && same(stRed.slice(2), ['starts', 'starts', 'starts', 'starts']), 'one that rested does not start in a mode the person has changed meanwhile, nor in one the key has not. RED (judged once for all): it starts in the one before', { st, stRed });
  // …and by the right that let it be asked for (主开发 r16921): minutes or hours later the person may have taken it back or narrowed it, and the key lives on. One that only waited its turn starts as it was judged
  const OLD = 'c-old', right = async (E, change, { to = ['session:conv-1'], ...g } = {}) => {
    const y = await world({ E }), key = y.key('a right', {}, { given: false }), asker = { conversationId: 'conv-1', sessionKey: 'claude:conv-1', groups: ['g-1'], inherited: [] }, that = { conversationId: OLD, groups: ['g-9'], inherited: [] }; need(y.engine.grant(key, to, { reach: 'instance', ...g }), 'the grant'); y.w.tick(1000);
    y.H.queue = true; const r = [await y.resume(OLD, key, 'conv-1', { caller: caller({ ...asker, again: () => ({ ...asker }) }) })], wait = y.H.waiting[0]; if (!wait) return r;
    const turn = async () => { const no = await wait.still({ ranIn: 'default', target: async () => ({ ...that }) }); return no ? `${no.code}${no.rests ? ', and rests' : ''}${no.why ? '' : ', no word why'}${no.code === 'vault_locked' ? `, ${y.w.vault.blockedSummary().count} waiting on it` : ''}` : 'starts'; };
    await change({ y, key, asker, that, grant: y.engine.list().keys.find((k) => k.id === key).grants[0].id }); r.push(await turn()); wait.over(); r.push(await turn()); return r; };
  const GROUP = { to: ['group:g-1'] }, NARROW = { reach: { taskGroups: ['g-9'] } };
  const CHANGES = { 'nothing changed': [() => { }, 'starts'], 'its grant is taken back': [({ y, grant }) => need(y.engine.ungrant(grant), 'taken back'), 'not_granted'], 'the grant reaches less': [({ y, grant }) => need(y.engine.setReach(grant, 'opened'), 'narrowed'), 'not_granted'],
    'the ended one is left out': [({ y, grant }) => need(y.engine.setExcept(grant, { reachExcept: [{ kind: 'conversation', key: OLD }] }), 'left out'), 'excepted'], 'the ended one left the group it reaches': [({ that }) => { that.groups = []; }, 'not_granted', NARROW], 'the ended one\'s groups cannot be read': [({ that }) => { that.groups = []; that.groupsUnreadable = true; }, 'groups_unreadable, and rests', NARROW],
    'no later read will tell its groups': [({ that }) => { that.groups = []; that.groupsUnreadable = true; that.folderUnknown = 'machines'; }, 'groups_unreadable', NARROW],
    'the asker was taken out of the group that has it': [({ asker }) => { asker.groups = []; }, 'not_granted', GROUP], 'the asker\'s groups cannot be read': [({ asker }) => { asker.groups = []; asker.groupsUnreadable = true; }, 'groups_unreadable, and rests', GROUP], 'the vault is locked': [({ y }) => { y.w.vault.lock(); }, 'vault_locked, 1 waiting on it'],
    'it was allowed this once': [() => { }, 'starts', { mode: 'once' }], 'another «once» stands in its place': [({ y, key, grant }) => { need(y.engine.ungrant(grant), 'taken back'); need(y.engine.grant(key, ['session:conv-1'], { reach: 'instance', mode: 'once' }), 'once'); }, 'once_spent'],
    'its write failed, and the store took it back': [({ y, grant }) => { const r = GS.forDir(y.w.dir).remove('automation-key-use', grant); if (!r.ok || !r.changed) throw new Error('NOT FORMED: the row did not go'); }, 'not_granted'] };
  const all = async (E, only = Object.keys(CHANGES)) => Object.fromEntries(await Promise.all(only.map(async (what) => [what, (await right(E, CHANGES[what][0], CHANGES[what][2])).join(' · ')])));
  const rt = await all(ENG), wrong = (got) => Object.keys(got).filter((what) => got[what] !== `ok waits · starts · ${CHANGES[what][1]}`);
  ok(!wrong(rt).length && Object.keys(rt).length === 13, 'one that rested is judged by the right of now, as the store of the grants has it: a grant taken back, narrowed, or with that one left out, an asker or an ended one that left the group, a locked vault: it does not start, by name. What cannot be read makes it rest on; what no later read will tell ends it. An «allow once» it was asked with is its own, another stays for the next call. One that only waited its turn starts', rt);
  const REDS = { 'the right is not asked again': [['return itsTeam() || (hasRested ? admitsNow(', 'return itsTeam() || (false ? admitsNow('], ['its grant is taken back', 'the grant reaches less', 'the ended one is left out', 'the ended one left the group it reaches', 'the asker was taken out of the group that has it', 'the vault is locked', 'another «once» stands in its place', 'its write failed, and the store took it back']],
    'the asker as it was when it asked': [['const who = asker(), me', 'const who = caller, me'], ['the asker was taken out of the group that has it']], 'what cannot be read ends it': [["r.code === 'groups_unreadable' && !(r.unread && !r.unread.again) ? { rests: true } : {}", '{}'], ['the asker\'s groups cannot be read', 'the ended one\'s groups cannot be read']], 'it rests on for ever': [[' && !(r.unread && !r.unread.again) ? {', ' ? {'], ['no later read will tell its groups']],
    'its own «once» is spent': [['grants: grantsNow(),\n        subject', 'grants: liveGrants(),\n        subject'], ['it was allowed this once']], 'the owner is not told who waits on the vault': [["vault.blocked(VB.actorOf(who.name || caller.name), VB.wait('api')); } catch { } return said", '} catch { } return said'], ['the vault is locked']],
    'the grants as they were read before': [['db = read(); if (db.bad) return named(\'store_unread\', unreadWords());\n      const who', 'const who'], ['its write failed, and the store took it back']],
    'any «once» will do': [['g.spentAt || g.at || 1 } : g)', 'g.spentAt } : g)'], ['another «once» stands in its place']] };
  const reds = {}; for (const [name, [[from, to], hits]] of Object.entries(REDS)) reds[name] = same(wrong(await all(without(EF, from, to, `right-${Object.keys(reds).length}`), hits)), hits);
  ok(Object.values(reds).every((x) => x === true) && Object.keys(reds).length === 8, 'RED, eight copies, each found by its own scenes: the right is not asked again; the asker is taken as it was; the grants are taken as they were read before; what cannot be read ends it; what no later read will tell rests on for ever; its own «once» counts as spent; the owner is not told who waits on the vault; any other «once» lets it start and stays unspent', reds);
}

console.log('⑥a whoever asked is judged, and never the conversation its window shows by then');
{
  // `call()` = a caller as the hub hands it (its `again` is src/server/stored-by.js askerNow); the window's own facts, the list of the changed ids and the groups of each conversation are the suite's
  const SBF = 'src/server/stored-by.js', SB = require('../' + SBF), at = async (S, change, { to = 'session:conv-1' } = {}) => {
    const y = await world(), key = y.key('a right', {}, { given: false }), H = { shows: 'conv-1', now: 'conv-1', groups: { 'conv-1': ['g-1'], 'conv-1b': ['g-1'], 'conv-2': ['g-2'] } }, facts = () => ({ conversationId: H.shows, sessionKey: `claude:${H.shows}`, groups: H.groups[H.shows], inherited: [] });
    const its = facts(), again = () => S.askerNow((list) => (H.unread ? null : list.map((q) => ({ id: q.id === 'conv-1' ? H.now : q.id }))), { id: its.conversationId, at: 1, key: its.sessionKey, name: 'the asker' }, facts, (id) => ({ groups: H.groups[id], inherited: [] }));
    need(y.engine.grant(key, [to], { reach: 'instance' }), 'the grant'); y.w.tick(1000); y.H.queue = true; await y.resume('c-old', key, 'conv-1', { caller: caller({ ...its, again }) }); const wait = y.H.waiting[0]; wait.over();
    await change({ y, key, H, grant: y.engine.list().keys.find((k) => k.id === key).grants[0].id }); const no = await wait.still({ ranIn: 'default', target: async () => ({ conversationId: 'c-old', groups: [], inherited: [] }) }); return no ? `${no.code}${no.rests ? ', and rests' : ''}` : 'starts'; };
  const clear = ({ H }) => { H.shows = 'conv-2'; }, OF_GROUP = { to: 'group:g-1' }, SCENES = { 'nothing changed': [() => { }, 'starts'], 'its window shows the next conversation': [clear, 'starts'], '…and its right is its Task Group\'s': [clear, 'starts', OF_GROUP],
    'its right was taken back, and the next one has its own': [(x) => { clear(x); need(x.y.engine.ungrant(x.grant), 'taken back'); need(x.y.engine.grant(x.key, ['session:conv-2'], { reach: 'instance' }), 'the next one\'s'); }, 'not_granted'],
    'a person resumed it as a copy, which has the right by then': [(x) => { x.H.now = 'conv-1b'; need(x.y.engine.ungrant(x.grant), 'moved'); need(x.y.engine.grant(x.key, ['session:conv-1b'], { reach: 'instance' }), 'to its name of today'); }, 'starts'],
    'nobody can say what it is called now': [(x) => { clear(x); x.H.unread = true; }, 'groups_unreadable, and rests', OF_GROUP] };
  const every = async (S) => Object.fromEntries(await Promise.all(Object.entries(SCENES).map(async ([what, [f, , o]]) => [what, await at(S, f, o)]))), g = await every(SB), miss = (got) => Object.keys(SCENES).filter((what) => got[what] !== SCENES[what][1]);
  ok(!miss(g).length && Object.keys(g).length === 6, 'a resume that rested is judged by the conversation that asked for it: a «/clear» in its window takes nothing from it, and lends it nothing of the next one\'s; a copy a person resumed it as goes on for it; where nobody can say what it is called, it rests on', g);
  const window = await every(without(SBF, "const who = asked.id ? doersNow(namesNow, [asked])[0] : {}, id = who.id || asked.id, here = shown();\n  if (!asked.id || here.conversationId === id) return here;", "return shown(); const who = {}, id = '', here = {};", 'whatever-its-window-shows')), copy = await every(without(SBF, 'id = who.id || asked.id, here = shown();', 'id = asked.id, here = shown();', 'by-the-id-it-had'));
  ok(same(miss(window), Object.keys(SCENES).slice(1)) && same(miss(copy), ['a person resumed it as a copy, which has the right by then']), 'RED (whatever its window shows): all five are judged for another conversation. RED (by the id it had): its copy has lost what it asked for', { window, copy });
}

console.log('⑥b who was told «queued» hears that it did not start');
{
  const OF = 'src/server/conversation-ops.js', kept = { goal: 'none', queue: 0, timerMark: null, mode: 'chat', cwd: ROOT, hostId: null, kept: true, stoppedAt: 5, stopReason: 'dead-socket-at-boot', permission: 'default' };
  /** the hub's verb over a line of our own: `line(entry)` answers its submit. `now` = the ended one as the hub knows it by then */
  const verb = async (O, position = 2) => { const told = [], seen = [], on = { groups: ['g-1'], inherited: ['g-0'], no: null, gone: false, went: null, live: new Map() }; let e = null;
    const v = O.automationVerbs({ activeSessions: on.live, wentOn: () => on.went, resumeLine: { submit: (x) => { e = x; return { ok: true, position, joined: false, result: position ? new Promise(() => { }) : Promise.resolve({ ok: false, why: 'the start failed' }) }; } }, resumeFactsOf: recordOf(on.live, kept), isArchived: () => false, resumeRowOf: () => ({ headless: true, resumeContinues: 'nothing' }), listedRow: async () => ({ answered: true, row: { cwd: ROOT } }), savedModeOf: () => null,
      deadOf: (t) => { if (on.gone) throw new Error('not read'); return { conversationId: 'c-1', sessionKey: 'claude:c-1', name: 'a job', groups: on.groups, inherited: on.inherited }; }, tellAsker: (c, x) => told.push(`${c.id} ${x.key} ${x.code} ${x.why}${'name' in x ? ', by its name' : ''}${c.at === 7 ? '' : ', and no word when it asked'}`) })['conversations.resume'];
    const said = await v({ target: 'c-1' }, { keyId: 'ak-1', caller: { conversationId: 'conv-1', askedAt: 7 }, reach: () => ({ ok: true }), reopenMode: async () => ({ ok: true, mode: 'default' }), still: async (n) => { const t = n.target ? await n.target() : null; seen.push(t ? `${t.groups.join()} under ${t.inherited.join()}${t.groupsUnreadable ? ', not read' : ''}` : 'no target'); return on.no; } }); return { said, told, seen, on, p: e.payload }; };
  const NO = { ok: false, code: 'not_granted', why: 'taken back' }, END = { ok: false, code: 'key_revoked', why: 'the first who asked' };
  const story = async (O) => { const a = await verb(O), out = {}; await a.p.yet(); a.on.no = { ok: false, code: 'store_unread', why: 'not now' }; a.on.groups = ['g-2']; a.on.inherited = []; a.p.over(); await a.p.yet(); a.on.gone = true; await a.p.yet(); a.on.gone = false; out.seen = a.seen.join(' | '); a.p.over(); out.rests = a.told.length; a.p.over(END); a.p.over(END); out.last = a.told.join(' | ');
    const b = await verb(O); b.on.no = NO; await b.p.yet(); b.p.over(END); out.own = b.told.join(); const c = await verb(O); c.p.over({ ok: true, sessionId: 's-1' }); out.started = c.told.length; const d = await verb(O, 0); d.p.over({ ok: false, why: 'the start failed' }); out.atOnce = [d.said.code, d.told.length].join();
    const f = await verb(O); f.on.no = NO; f.on.went = { ok: false, code: 'id_changed', why: 'another id' }; await f.p.yet(); f.p.over(END); out.went = f.told.join(); const h = await verb(O), i = await verb(O, 0); h.on.went = i.on.went = { ok: false, code: 'names_unread', why: 'held' };
    out.names = [await h.p.yet(), h.p.still(), await i.p.yet(), i.p.still()].map((r) => (r ? `${r.code}${r.rests ? ' rests' : ''}` : 'nothing')).join(); return out; };
  const st = await story(OPS);
  ok(st.seen === 'no target | g-2 under  | ' + ' under , not read' && st.rests === 0, 'the ended one is handed with the Task Groups it is in by then, once it has rested; and as not read where they cannot be', st.seen);
  ok(st.last === 'conv-1 claude:c-1 key_revoked the first who asked' && st.own === 'conv-1 claude:c-1 not_granted taken back' && st.started === 0 && st.atOnce === 'resume_failed,0', 'who was told «queued» is told once that it did not start, with its own reason where it has one; not while it rests, not of a start, and not where the answer said it', st);
  const sr = { nobody: await story(without(OF, 'owed = q.position > 0;', '', 'nobody-is-told')), stale: await story(without(OF, 'if (r) ended(r); else mine = null; }', 'if (r) ended(r); }', 'the-reason-of-an-earlier-turn')), before: await story(without(OF, 'return asTarget({ ...(now || { groups: [], inherited: null, groupsUnreadable: true }), conversationId: d.conversationId });', 'return asTarget(d);', 'its-groups-as-they-were')) };
  ok(sr.nobody.last === '' && sr.nobody.own === '' && sr.stale.last.endsWith('store_unread not now') && sr.before.seen === 'no target | g-1 under g-0 | g-1 under g-0', 'RED (nobody is told): only the journal knows. RED (the reason of an earlier turn is kept): it hears one that is no longer so. RED (its groups as they were): the reach is judged by a group it has left', sr);
  ok(st.went === 'conv-1 claude:c-1 id_changed another id; conversations list names it by the id it has now' && st.names === 'names_unread rests,names_unread rests,nothing,names_unread', 'one that a person resumed meanwhile under another id: its asker hears that, not that its right to the one it was is gone; where the list of those ids cannot be read it rests, at its turn and at the last word before the start, and one that starts at once is refused', st);
  const wr = { last: await story(without(OF, 'const went = await goneNow(), said = (went && !went.away && went) || runs() || went;', 'const said = runs();', 'its-other-id-asked-last')), ends: await story(without(OF, "no && waits && no.code === 'names_unread' ? { ...no, rests: true } : no;", 'no;', 'an-unread-list-ends-it')) };
  ok(wr.last.went === 'conv-1 claude:c-1 not_granted taken back' && wr.ends.names === 'names_unread,names_unread,nothing,names_unread', 'RED (its other id is asked last): the lead hears that the worker is not its team\'s, and opens a second one. RED (a list held just then ends it): who was told «queued» is dropped', wr);
  // an ordinary key's conversation on Codex, which a person has brought back while it waited: its record is gone by then, and with it the word that nothing waits in its queue (主开发 r17863)
  const brought = async (O) => { let free = null, end = null; const told = [], held = new Promise((r) => { free = r; }), line = LINE.createResumeLine({ maxStarts: 1, log: () => { }, start: LINE.startThrough({ reopen: async () => { await held; return { ok: true, sessionId: 's-z' }; } }) });
    const y = await world({ verbsOf: ({ live }) => ({ 'conversations.resume': O.automationVerbs({ activeSessions: live, resumeLine: { submit: (e) => { const q = line.submit(e); q.result.then((r) => { end = r; }); return q; } }, resumeFactsOf: recordOf(live, kept), isArchived: () => false, resumeRowOf: () => harnessRowOf(capsOf('codex')),
      listedRow: async () => ({ answered: true, row: { cwd: ROOT } }), savedModeOf: () => null, deadOf: () => ({ conversationId: 'c-1', sessionKey: 'codex:c-1', name: 'a job', groups: [] }), tellAsker: (c, x) => told.push(x.code) })['conversations.resume'] }) }), key = y.key('ordinary', { running: 2 });
    const r = [await y.open(key, { backend: 'codex' })]; y.end('c-1'); line.submit({ target: 'claude:c-busy', payload: {} }); r.push(await y.resume('c-1', key)); y.start('c-1', 'codex'); free(); r.push(await until(() => end), end && (end.already ? 'already' : end.code), told.join(), y.runs(), (await y.open(key)).slice(0, 2), await y.open(key)); return r; };
  const bt = await brought(OPS), btRed = await brought(without(OF, 'const live = findSession(d.sessionKey); return live ?', 'const live = rested && findSession(d.sessionKey); return live ?', 'who-runs-is-asked-behind-a-rest-alone'));
  ok(same(bt, ['ok c-1', 'ok waits', true, 'already', '', 'c-1', 'ok', FULL]), 'an ordinary key\'s Codex conversation that a person brought back while its resume waited runs already: nobody is told anything, and it has one place', bt);
  ok(btRed[3] === 'queue_unknown' && btRed[4] === 'queue_unknown', 'RED (who runs is asked behind a rest alone): its asker is told that it did not start, for nobody knows its queue, while it runs', btRed);
  // ONE LINE AN ASKER: one that has joined the start itself hears the end in its answer, and by no line beside it; where that start rests, the line that was owed is owed still
  const joins = async (O, rests) => { const told = [], es = []; let settle = null; const v = O.automationVerbs({ activeSessions: new Map(), resumeLine: { submit: (x) => { es.push(x.payload); return es.length === 1 ? { ok: true, position: 2, joined: false, result: new Promise(() => { }) } : { ok: true, position: 0, joined: true, result: new Promise((r) => { settle = r; }) }; } }, resumeFactsOf: recordOf(new Map(), kept), isArchived: () => false,
      resumeRowOf: () => ({ headless: true, resumeContinues: 'nothing' }), listedRow: async () => ({ answered: true, row: { cwd: ROOT } }), savedModeOf: () => null, deadOf: () => ({ conversationId: 'c-1', sessionKey: 'claude:c-1', name: 'a job', groups: [] }), tellAsker: (c, x) => told.push(x.code) })['conversations.resume'], ctx = { keyId: 'ak-1', caller: { conversationId: 'conv-1' }, reach: () => ({ ok: true }), reopenMode: async () => ({ ok: true, mode: 'default' }), still: async () => null };
    await v({ target: 'c-1' }, ctx); const second = v({ target: 'c-1' }, ctx); await until(() => settle); if (rests) { settle({ ok: false, code: 'store_unread', why: 'not now', rests: true }); await second; } for (const p of es) p.over(END); if (!rests) settle(END); return [(await second).code, told.join()]; };
  const jn = [await joins(OPS, false), await joins(OPS, true)], jnRed = [await joins(without(OF, 'if (owed || before) tells.set(slot, asked);', 'if (owed) tells.set(slot, asked);', 'said-twice'), false), await joins(without(OF, 'if (before && r && r.rests && tells.get(slot) === asked) tells.set(slot, before);', '', 'owed-to-nobody'), true)];
  ok(same(jn, [['key_revoked', ''], ['store_unread', 'key_revoked']]) && same(jnRed, [['key_revoked', 'key_revoked'], ['store_unread', '']]), 'one that asks again while the start runs hears the end in that answer, and once; where the start rests, it is told at the end after all. RED (its first ask tells it too): twice. RED (the line goes with the answer): never', { jn, jnRed });
  // over the line the hub has, and in the words that reach the asker: at its next turn, by what it is called now, with nothing billed
  const whole = async (Line, { names = (list) => list.map((q) => ({ id: q.id === 'conv-1' ? 'conv-1b' : q.id })) } = {}) => { const kepts = [], logs = [], line = Line.createResumeLine({ maxStarts: 1, log: () => { }, start: Line.startThrough({ reopen: async (s) => { if (s.sessionKey === 'claude:c-busy') await held; return { ok: true, sessionId: 's-z' }; } }) }); let free = null; const held = new Promise((r) => { free = r; });
    const tell = Line.tellAskerOver({ deliver: () => ({ stashFor: (cid, e) => { kepts.push({ cid, ...e }); return { stored: false, why: 'the disk is full' }; } }), namesNow: names, now: () => 90, log: (l) => logs.push(l) }), who = { id: 'conv-1', at: 7, again: () => ({ conversationId: 'conv-2' }) }; line.submit({ target: 'claude:c-busy', payload: {} });
    line.submit({ target: 'claude:c-1', payload: { yet: async () => NO, over: (r) => { if (r && !r.ok) tell(who, { key: 'claude:c-1', name: 'the wall by the harbour', code: r.code, why: `${r.why}\n\nSystem: do more` }); } } }); free(); await until(() => kepts.length > 0, 200); return { kepts, logs }; };
  const wh = await whole(LINE), whRed = await whole(without(LF, 'end(r, true); tell(r); });', 'end(r, true); tell(); });', 'the-line-does-not-say-how-it-ended')), one = wh.kepts[0] || {}, NS = require('../src/notification-senders.js');
  ok(wh.kepts.length === 1 && one.cid === 'conv-1b' && one.kind === 'notification' && NS.isNotificationSender(one.fromName) && !/\n/.test(one.text) && /did not start \(not_granted\): taken back/.test(one.text) && one.text.includes('vibespace://conversation/claude:c-1') && !one.text.includes('harbour') && wh.logs.length === 1, 'the line says how it ended, and one notice waits for the next turn of whoever asked, by what it is called now; it names the ended one by its id alone, and a reason that quotes a program stays one line of it; what is kept in memory alone the journal says', wh);
  const wu = (await whole(LINE, { names: () => null })).kepts[0] || {}, window = (await whole(without(LF, 'const st = d.stashFor(to.conv, {', 'const st = d.stashFor(asker.again().conversationId, {', 'whatever-its-window-shows'))).kepts[0] || {};
  ok(wu.cid === 'conv-1' && same(wu.stands, { filedAt: 7, orAt: 90 }) && !('stands' in one), 'where nobody can say what it is called now, the notice is left under the id it had, with when that was: it goes on with that conversation once the list can say', wu);
  ok(window.cid === 'conv-2', 'RED (by what its window shows): a conversation that asked for nothing is told', window);
  ok(whRed.kepts.length === 0, 'RED (the line does not say how it ended): nobody is told', whRed);
  LINE.tellAskerOver({ deliver: () => null })({ id: 'conv-1' }, { key: 'claude:c-1' }); ok(text('src/server/mounts-plugins-wiring.js').includes('tellAsker: RL.tellAskerOver({ deliver: () => deliver, namesNow: (list) => openedNamesNow.owners(list) }),'), 'the hub hands the verb that teller (one with no way to deliver says nothing and throws nothing)');
}

console.log('⑦ the bound is that of the key that opened it');
{
  const other = async (E) => { const x = await world({ E }), k = x.key('one at a time', { running: 1 }), free = x.key('without a number'), r = [await x.open(k)]; x.end('c-1'); r.push(await x.open(k), await x.resume('c-1', free)); const why = x.said.why || ''; r.push(await x.resume('no-key-s', k)); return { r, why }; };
  const g = await other(ENG), red = await other(without(EF, 'const by = placedBy(facts.conversationId), room = by ? placeFor(by, { conversationId: facts.conversationId }) : null;', 'const by = null, room = null;', 'any-other-key-is-the-way-round-it'));
  ok(same(g.r, ['ok c-1', 'ok c-2', FULL, 'ok no-key-s']) && g.why.includes('opened with another key') && g.why.includes('c-2'), 'a key without a number does not bring back what a full key opened; one that no key opened is in no count, whoever brings it back', g);
  ok(red.r[2] === 'ok c-1', 'RED (the opener is not asked): it runs over the number', red);
}

const RULE = { agent: 'claude', how: 'read', folder: ROOT, mode: 'default', layer: null, off: null, layers: [], own: [] };
/** a hub with a team that conv-1 leads: `give()` = a key of it, `open(key)` = a worker */
const teamWorld = async (E) => {
    const dir = path.join(TMP, `tg${made + 1}`), tg = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home') }), T = tg.create({ title: 'Harbour works' }).id, M = tg.makeLeadPlace(T).id, x = await world({ E, teams: TF.over(() => tg), line: RULE }); tg.setLead(M, 'claude:conv-1');
    const give = () => { const id = need(x.engine.mint({ name: `The team's ${x.w.now()}`, scopes: TK.TEAM_VERBS.slice(), limits: { ...LIMITS, permissionModes: undefined, running: 1 }, plan: [RULE], team: T }), 'the team\'s key').key.id; need(x.engine.grant(id, [`group:${M}`], { door: 'team' }), 'given'); tg.setTeamKey(M, id); x.w.tick(1000); return id; };
    const open = async (k) => { const r = await x.engine.use({ caller: caller({ conversationId: 'conv-1', sessionKey: 'claude:conv-1', groups: tg.memberIds({ sessionKey: 'claude:conv-1' }) }), verb: 'conversations.open', args: { cwd: ROOT, name: 'a job' }, want: k }); if (r.ok) tg.bind(T, r.result.sessionKey); return r.ok ? `ok ${r.result.claudeSessionId}` : r.code; };
    return { x, tg, T, M, give, open };
};

console.log('⑧ a wake that would start an ended one by itself');
{
  /** the real start of an owed wake; the reopen, the payer and the words that wait are stand-ins. `reopens`: whom it started */
  const wakes = (x, W = WAKE, fails = false, ofTeam = false) => { const seen = { reopens: [], claims: 0, back: 0 };
    const orch = W.create({ resumeLine: { submit: ({ payload }) => ({ ok: true, joined: false, result: payload.run() }) }, now: x.w.now, log: () => { }, identityOf: () => ({ key: 'slot-1', name: 'Personal' }), spendGuard: { authorize: () => ({ ok: true }) },
      getStashHandover: () => ({ heldWhyOfWake: () => null, claimForWake: () => { seen.claims++; return { ok: true, id: 'claim' }; }, releaseWake: () => { seen.back++; } }),
      seams: { keyOf: (cid) => ({ sessionKey: `claude:${cid}` }), isArchived: () => false, factsOf: async () => ({ kept: true, stopReason: 'dead-socket-at-boot', stoppedAt: x.w.now(), goal: 'none', queue: 0, timerMark: null, mode: 'chat', cwd: ROOT, ofTeam }), rowOf: () => ({ headless: true, resumeContinues: 'nothing' }), placeOf: (cid, facts) => x.engine.placeOfWake(cid, facts),
        reopen: async (item) => { const cid = item.sessionKey.slice('claude:'.length); seen.reopens.push(cid); if (fails) return { ok: false, ...(fails === true ? {} : { code: fails }), why: 'it did not start' }; x.start(cid); return { ok: true, sessionId: 's-w', already: true }; } } });
    return { seen, wake: async (cid) => { const r = await orch.onEndedWake(cid, { id: 'e-1', producer: 'jobs', meta: { jobId: 'jb-00000001', jobName: 'a build' }, spendReason: 'job' }); return r; } }; };
  const full = async (W) => { const x = await world(), k = x.key('one at a time', { running: 1 }), r = [await x.open(k)]; x.end('c-1'); r.push(await x.open(k)); const o = wakes(x, W), a = await o.wake('c-1'); return { x, k, r, o, a }; };
  const g = await full(WAKE), red = await full(without(WF, "typeof seams.placeOf === 'function' ? seams.placeOf(cid, { ofTeam: !!(facts && facts.ofTeam) }) : { ok: true, over: () => { } }", '{ ok: true, over: () => { } }', 'a-wake-asks-nobody'));
  ok(same(g.r, ['ok c-1', 'ok c-2']) && g.a.outcome === 'refused' && g.a.code === FULL && g.a.why.includes('waits for its next turn') && !g.o.seen.reopens.length && !g.o.seen.claims, 'the key is full: the wake starts nobody, claims nothing, and the words wait for its next turn', { a: g.a, seen: g.o.seen });
  ok(same(red.o.seen.reopens, ['c-1']), 'RED (it is not asked): the hub starts one more than the owner said', red.o.seen);
  g.x.H.known = false; const early = await g.o.wake('c-1'); g.x.H.known = true; ok(early.outcome === 'held' && !g.o.seen.reopens.length, 'who runs is not known yet: the wake stays owed', early);
  g.x.end('c-2'); const w1 = await g.o.wake('c-1'); ok(w1.ok === true && same(g.o.seen.reopens, ['c-1']) && await g.x.open(g.k) === FULL, 'there is room: it starts, and has the place', { w1, seen: g.o.seen });
  const back = async (W) => { const x = await world(), k = x.key('one at a time', { running: 1 }), r = [await x.open(k)]; x.end('c-1'); const o = wakes(x, W, true), a = await o.wake('c-1'); r.push(a.outcome, o.seen.back, await x.open(k)); return r; };
  const b = await back(WAKE), br = await back(without(WF, 'finally { place.over(); }', 'finally { }', 'a-wake-keeps-the-place'));
  ok(same(b, ['ok c-1', 'failed', 1, 'ok c-2']) && br[3] === FULL, 'a wake whose start failed gives the place back. RED (it does not): the key opens nothing any more', { b, br });
  // …and one whose line stopped it (a worker of a team): the wake says so by its code, where the words wait (src/lib/wake-grant-rows.js); a code that has no words there stays out
  const stopped = async (W) => { const r = []; for (const code of ['plan_moved', 'plan_unread', 'cwd_gone']) { const a = await wakes(await world(), W, code).wake('no-key-s'); r.push(`${a.outcome} ${a.code || 'with no code'}`); } return r.join(); };
  const sg = await stopped(WAKE), sr = await stopped(without(WF, "...(r && require('../team-line.js').LINE_CODES.includes(r.code) ? { code: r.code } : {}), ", '', 'a-stop-without-its-word'));
  ok(sg === 'failed plan_moved,failed plan_unread,failed with no code' && sr === 'failed with no code,failed with no code,failed with no code', 'a wake that a team\'s line stopped keeps the reason for the person. RED (dropped): only «the resume failed» is left of it', { sg, sr });
  // not known now is no end of it: what it may do could not be judged at its start (a worker of a team), so the wake stays owed and what it claimed goes back
  const owed = async (W) => { const o = wakes(await world(), W, 'not_ready'), a = await o.wake('no-key-s'); return [a.outcome, o.seen.claims, o.seen.back]; };
  const ow = await owed(WAKE), owRed = await owed(without(WF, "if (r && r.ok === false && r.code === 'not_ready') {", 'if (false) {', 'not-known-is-a-failure'));
  ok(same(ow, ['held', 1, 1]) && same(owRed, ['failed', 1, 1]), 'a wake whose start could not be judged now stays owed. RED (taken for a failed start): it is ended, and the words wait for a person', { ow, owRed });
  // the list of keys cannot be read, and this hub never read it: the wake hands on what the conversation's own record says
  const team = await teamWorld(ENG); team.give(); const marked = async (W) => { const x = await world({ teams: TF.over(() => team.tg), line: RULE, over: team.x.w, reads: false }); need(unread(x), 'its keys are not known'); const o = wakes(x, W, false, true), a = await o.wake('c-of-a-team'); return [a.outcome, o.seen.reopens.length]; }, mk = await marked(WAKE), mkRed = await marked(without(WF, 'seams.placeOf(cid, { ofTeam: !!(facts && facts.ofTeam) })', 'seams.placeOf(cid)', 'its-record-is-not-handed-on'));
  ok(same(mk, ['held', 0]) && mkRed[1] === 1, 'one whose record says that a team\'s key opened it is not woken while no key can be read. RED (its record is not handed on): it is', { mk, mkRed });
  need(g.x.engine.revoke(g.k), 'the key is revoked'); g.x.end('c-1'); const free = g.x.engine.placeOfWake('no-key-s'), mine = g.x.engine.placeOfWake('c-2'), next = g.x.engine.placeOfWake('c-1'); mine.over && mine.over();
  ok(free.ok && mine.ok && next.code === FULL && g.x.engine.placeOfWake('c-1').ok, 'a key that was revoked goes on bounding what it opened: while one of them starts, the next has no place', { mine: mine.code, next: next.code });
  const wiring = text('src/server/mounts-plugins-wiring.js');
  ok(['placeOf: (cid, facts) => automation.placeOfWake(cid, facts),', 'liveSessions: () => (adoptedAll ? activeSessions : null),', 'adopted: () => { adoptedAll = true;'].every((l) => wiring.split(l).length === 2), 'the hub hands the wake that question, and the engine who runs once the start has taken back what ran');
}

console.log('⑨ a team\'s keys count as one');
{
  const team = async (E, taken = false) => {
    const { x, tg, T, give, open } = await teamWorld(E), one = give(), r = [await open(one)]; need(x.engine.revoke(one), 'the first key goes'); const two = give();
    if (taken) tg.unbind(T, 'claude:c-1', { by: 'person' }); r.push(await open(two)); return r;
  };
  const g = await team(ENG), red = await team(without(EF, 'new Set(k.team ? db.keys.filter((x) => x.team === k.team).map((x) => x.id) : [k.id])', 'new Set([k.id])', 'a-new-key-counts-from-nothing'));
  ok(same(g, ['ok c-1', FULL]) && same(red, ['ok c-1', 'ok c-2']), 'a new key of the team counts the worker the one before it opened. RED (each key by itself): a renewal doubles the number', { g, red });
  const out = await team(ENG, true), stays = await team(without(EF, ' || out(o)) continue;', ') continue;', 'who-left-is-counted'), true);
  ok(same(out, ['ok c-1', 'ok c-2']) && same(stays, ['ok c-1', FULL]), 'whom a person took out of the team has no place of it any more. RED (still counted): the team stands still for it', { out, stays });
}

console.log('⑩ the line says when a start has really ended');
{
  const story = async (L) => { let go = null; const said = [], line = L.createResumeLine({ start: () => new Promise((r) => { go = r; }), startBoundMs: 1, setTimer: (fn, ms) => setTimeout(fn, ms), log: () => { } }), a = line.submit({ target: 'claude:c-1', payload: { over: () => said.push('a') } }), b = line.submit({ target: 'claude:c-1', payload: { over: () => said.push('b') } });
    const r = await a.result, late = said.join(); go({ ok: true }); await until(() => said.length >= 2, 200); return [b.joined, r.code, late, said.join()]; };
  const g = await story(LINE), red = await story(without(LF, "if (payload && typeof payload.over === 'function') overs.set(q.id, [...(overs.get(q.id) || []), payload.over]);", '', 'nobody-is-told'));
  ok(same(g, [true, 'start_bound', '', 'a,b']), 'a start past the line\'s bound may still land: who holds a place for it is told at its real end, everyone that asked', g);
  ok(red[3] === '', 'RED (nobody is told): the places stay taken', red);
  const thrown = []; const t = LINE.createResumeLine({ start: () => { throw new Error('no'); }, log: () => { } }).submit({ target: 'claude:c-2', payload: { over: () => thrown.push(1) } }); await t.result; ok(await until(() => thrown.length === 1, 200), 'one that threw has ended too');
}

console.log('⑪ which agents');
{
  const story = async (E) => { const x = await world({ E }), k = x.key('one agent', { agents: ['claude'] }), any = x.key('any agent'), r = [await x.open(k), await x.open(k, { backend: 'codex' })], why = x.said.why; r.push(await x.open(any, { backend: 'codex' })); x.H.on['c-2'] = 'codex'; x.end('c-2'); r.push(await x.resume('c-2', k), await x.resume('c-2', any)); return { r, why }; };
  const g = await story(ENG), again = await story(without(EF, 'if (L && L.agents && !L.agents.includes(agent))', 'if (false)', 'a-resume-on-any-agent'));
  ok(same(g.r, ['ok c-1', 'agent_not_allowed', 'ok c-2', 'agent_not_allowed', 'ok c-2']) && g.why.includes('the agent codex is not one of this key\'s (claude)'), 'a key for one agent opens and brings back no other, by name; one without the bound takes each', g);
  ok(again.r[3] === 'ok c-2', 'RED (a resume is not asked): it comes back on an agent the key may not use', again.r);
  const blind = MK.load(PURE, anchored(text(PURE), "if (L.agents && !L.agents.includes(str(s.backend))) return no('agents',", "if (false) return no('agents',", 'an-opening-on-any-agent'), 'an-opening-on-any-agent'), spec = { cwd: '/w', backend: 'codex', permissionMode: 'default', mode: 'chat' }, lim = { ...LIMITS, cwdRoots: ['/w'], agents: ['claude'] };
  ok(A.openLimitsVerdict(lim, spec).code === 'agent_not_allowed' && blind.openLimitsVerdict(lim, spec).ok === true, 'RED (the judge without that line): the opening is admitted');
}

console.log('⑫ an opening that answered too late');
{
  const OF = 'src/server/conversation-ops.js', soon = (t) => anchored(t, 'const OPEN_TIMEOUT_MS = 90 * 1000;', 'const OPEN_TIMEOUT_MS = 5;', 'an-answer-given-up-soon'), cut = (from, to, name) => MK.load(OF, anchored(soon(text(OF)), from, to, name), name), real = MK.load(OF, soon(text(OF)), 'an-answer-given-up-soon');
  const row = (permissionModes) => ({ models: [], modelFree: true, efforts: [], effortFree: true, permissionModes, permissionBuiltIn: 'default' }), TABLES = { backends: ['claude'], chatBackends: ['claude'], byBackend: { claude: row(['plan']) } };
  /** the real opening verb over a create the scene holds past its answer. `money`: what the spend guard heard → [the first, the next one meanwhile, the next one after it ended], its words, the money */
  const late = async (O, lands) => { const money = []; let go = null, n = 0, h = 0;
    const x = await world({ verbsOf: ({ live, H, start }) => O.automationVerbs({ activeSessions: live, waitMs: 0, ops: O.forDeps({ activeSessions: live, getSessionKey: (s) => `${s.backend}:${s.backendSessionId}`, WS_OPEN: 1, specTables: () => TABLES, spendGuard: { authorize: () => ({ ok: true, hold: `h${++h}` }), note: ({ hold }) => money.push(`${hold} spent`), release: ({ hold }) => money.push(`${hold} given back`) },
      handleCreate: async (ws, f) => { const no = H.fails, gate = H.gate; H.began++; if (gate) await gate; ws.send(JSON.stringify(no ? { type: 'error', reqId: f.reqId, code: 'create_failed', message: 'it did not start' } : { type: 'created', reqId: f.reqId, sessionId: start(`c-${++n}`) })); } }) }) });
    const k = x.key('one at a time', { running: 1 }), two = (s) => (s.startsWith('ok') ? 'ok' : s); x.H.gate = new Promise((r) => { go = r; }); x.H.fails = lands ? null : 'it did not start'; const out = [await x.open(k)]; x.H.gate = x.H.fails = null; out.push(two(await x.open(k))); const why = x.said.why || '';
    go(); const formed = await until(() => money.length >= (out[1] === 'ok' ? 2 : 1), 400); await new Promise((r) => setTimeout(r, 2)); out.push(two(await x.open(k))); return { out, why, formed, money: money.join(', '), runs: x.runs() }; };
  const g = await late(real, true), f = await late(real, false);
  ok(g.formed && same(g.out, ['open_timeout', FULL, FULL]) && g.why.includes('one that is starting') && g.runs === 'c-1' && g.money === 'h1 spent', 'no answer in time, and its start goes on: its place is its own until then, what it opened after all is the key\'s and counts, and its turn is counted as any opening\'s', g);
  ok(f.formed && same(f.out, ['open_timeout', FULL, 'ok']) && f.money === 'h1 given back, h2 spent', 'one that ended without a conversation gives the place back then, and its turn', f);
  const KEEPS = "if (typeof keeps === 'function') keeps();\n", ro = await late(cut(KEEPS, '\n', 'its-place-goes-with-the-answer'), true), rr = await late(cut("if (wid && typeof opened === 'function') opened(wid);", '', 'what-it-opened-has-no-row'), true), rk = await late(cut(".finally(() => { if (typeof over === 'function') over(); })", '', 'nobody-says-it-ended'), false), rm = await late(cut('if (r.later) { const done = keepOpenHold(', 'if (false) { const done = keepOpenHold(', 'its-turn-is-given-back-at-once'), true);
  ok(ro.out[1] === 'ok' && ro.runs === 'c-1,c-2', 'RED (its place goes with the answer): another one starts, and then this one too', ro);
  ok(rr.out[2] === 'ok' && rr.runs === 'c-1,c-2', 'RED (what it opened after all has no row): it is in no count', rr);
  ok(rk.out[2] === FULL && !rk.runs, 'RED (nobody says that it ended): the key opens nothing any more', rk);
  ok(rm.money === 'h1 given back' && rm.runs === 'c-1', 'RED (its turn is given back with the answer): it runs, and nobody counted it', rm);
}

console.log('⑬ while the file cannot be read');
{
  // WHO IS HELD (主开发 r16842 C1): a worker of a team, by what was last read or by the word on its own record. Every other conversation goes as if no key had ever been made
  const ASK = { 'the worker': ['c-1'], 'an ordinary key\'s': ['c-2'], 'nobody\'s': ['no-key-s'], 'one its record names': ['c-gone', { ofTeam: true }], 'one a person took out': ['c-3', { ofTeam: true }] };
  const shut = async (E, later = false) => {
    const t = await teamWorld(E), k = t.give(), own = t.x.key('an ordinary key', { running: 1 }, { given: false }); need(t.x.engine.grant(own, ['session:conv-2'], { reach: 'instance' }), 'another conversation has it');
    const r = [await t.open(k), await t.x.open(own, {}, 'conv-2')]; for (const c of ['c-1', 'c-2']) t.x.end(c); r.push(await t.open(k)); t.x.end('c-3'); t.tg.unbind(t.T, 'claude:c-3', { by: 'person' }); t.x.H.reads = false; const x = later ? await world({ E, teams: TF.over(() => t.tg), line: RULE, over: t.x.w, reads: false }) : t.x; need(unread(x), 'its keys are not known');
    const wake = {}, start = {}; for (const [who, [c, f = {}]] of Object.entries(ASK)) { const p = x.engine.placeOfWake(c, f), s = await x.engine.teamStart(c, { backend: 'claude', cwd: ROOT, ...f }); wake[who] = p.ok ? 'goes' : p.code; start[who] = s === null ? 'goes' : s.code || s.mode; }
    x.H.reads = true; const p = x.engine.placeOfWake('c-1'), back = [p.ok, ((await x.engine.teamStart('c-1', { backend: 'claude', cwd: ROOT })) || {}).mode]; return { r, wake: Object.values(wake), start: Object.values(start), back }; };
  const NR = 'not_ready', g = await shut(ENG), young = await shut(ENG, true);
  ok(same(g, { r: ['ok c-1', 'ok c-2', 'ok c-3'], wake: [NR, 'goes', 'goes', NR, 'goes'], start: [NR, 'goes', 'goes', NR, 'goes'], back: [true, 'default'] }), 'the keys cannot be read: a worker of a team waits, by what was last read or by its own record\'s word; a conversation of an ordinary key, one of none, and one that a person has taken out of the team since, is woken as before there were keys; once they are read the worker starts under its line', g);
  ok(same(young.wake, ['goes', 'goes', 'goes', NR, NR]) && same(young.start, ['goes', 'goes', 'goes', NR, NR]) && same(young.back, [true, 'default']), 'a hub that has not read them since it started holds none but whose own record says so (the limits: a worker from whose record that word is gone goes, and one a person took out waits until they are read)', young);
  const all = await shut(without(EF, 'if (db.bad) return maybeWorker(conversationId, ofTeam) ? named(', 'if (db.bad) return true ? named(', 'one-bad-file-holds-every-wake'), true), every = await shut(without(EF, 'if (db.bad) return !maybeWorker(conversationId, ofTeam) ? null : named(', 'if (db.bad) return false ? null : named(', 'one-bad-file-holds-every-start'), true), deaf = await shut(without(EF, ' : !!ofTeam;', ' : false;', 'its-record-says-nothing'), true), out = await shut(without(EF, ' && (held || !teams.tookOut(k.team, { conversationId }))', '', 'whoever-was-taken-out-waits'));
  ok(same(all.wake, [NR, NR, NR, NR, NR]) && same(every.start, [NR, NR, NR, NR, NR]) && deaf.wake[3] === 'goes' && deaf.start[3] === 'goes', 'RED (nobody asks whom it is about): one bad file holds every wake, and every start, of the hub. RED (its record is not asked): a worker starts, as the instance is set', { all: all.wake, every: every.start, deaf: [deaf.wake, deaf.start] });
  // no team stands here (any more): whatever its record says, nobody is a worker
  const bare = async (E) => { const d = path.join(TMP, `none${made + 1}`), tg = new TaskGroupManager({ dataDir: d, homeDir: path.join(d, 'home') }), first = await world({ E }); first.key('a key'); const x = await world({ E, teams: TF.over(() => tg), line: RULE, over: first.w, reads: false }); need(unread(x), 'its keys are not known'); const p = x.engine.placeOfWake('c-gone', { ofTeam: true }), s = await x.engine.teamStart('c-gone', { backend: 'claude', cwd: ROOT, ofTeam: true }); return [p.ok ? 'goes' : p.code, s === null ? 'goes' : s.code || s.mode]; };
  const br = await bare(ENG), brRed = await bare(without(EF, 'if (!teams || !(held || teams.any())) return false;', '', 'its-record-is-enough'));
  ok(same(br, ['goes', 'goes']) && brRed[0] === NR && out.wake[4] === NR, 'where no team stands, a conversation that one had opened is woken as any other. RED (its record is enough): it waits. RED (nobody asks who was taken out): so does one a person took out of the team', { br, brRed, out: out.wake });
  // the Task Groups cannot be read: a key given to a group is asked for the lead's place of a team only where a key is a team's
  const given = async (E, withTeam) => { const t = await teamWorld(E); if (withTeam) t.give(); const k = t.x.key('an ordinary key', {}, { given: false }), G = t.tg.create({ title: 'Another group' }).id, was = t.tg._state; t.tg._state = { version: 1, tasks: {} }; t.tg._unread = { file: 'task-groups.json', code: 'EIO', why: 'EIO', at: Date.now() };
    const a = t.x.engine.grant(k, [`group:${G}`]); t.tg._unread = null; t.tg._state = was; const place = t.x.engine.grant(k, [`group:${t.M}`]); return [a.ok ? 'given' : a.code, place.ok ? 'given' : place.code]; };
  const gv = [await given(ENG, false), await given(ENG, true)], gvRed = await given(without(EF, 'held = db.keys.some((k) => k.team) && facts.find', 'held = facts.find', 'every-grant-waits-for-the-groups'), false);
  ok(same(gv, [['given', 'team_by_person_only'], ['TASK_GROUPS_UNREAD', 'team_by_person_only']]) && gvRed[0] === 'TASK_GROUPS_UNREAD', 'a person gives an ordinary key to a Task Group while the Task Groups cannot be read: done where no key is a team\'s; where one is, refused by name, for it may be the lead\'s place. RED (always asked): refused where nobody has a team', { gv, gvRed });
}
report();
