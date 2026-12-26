#!/usr/bin/env node
// test-team-act — A READY-MADE TEAM IS MADE WHOLE OR NOT AT ALL, AND THE RIGHT COMES LAST (src/server/team-act.js, src/team-plan.js, src/routes/teams.js; row B-5418, 主开发 r16006 /
// r16113 / r16127, lane bl-design). The real Task Group store on a real disk, the real automation engine over a real vault and the real grants, and the real reader of a worker's
// line over real settings files. Each law stands beside a copy without the one line it rests on, and the copy does what the law forbids.
//   ① the plan: what the key would hold, nothing written; what stands in its record is what the plan said, and nothing beside it
//   ② the order: at the key the two groups are on disk, at the grant the lead is, at the answer nothing is left to land
//   ③ a fault at each step, and ④ a hub that ends before each: no right stands, nothing is left, and a second press makes one team with one key
//   ⑤ refused by name, before anything is made · ⑥ who leads: another one, nobody, the former one out of the group; the key taken back and given anew
//   ⑦ the team goes, the right first · ⑧ a worker starts under the line the person confirmed: an opening, and one brought back · ⑨ the doors are the person's · ⑩ the hub's half
// Run: node scripts/test-team-act.mjs
import { scratch, anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { heldGrants } from './lib/held-grants.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const AF = 'src/server/team-act.js', PF = 'src/team-plan.js', EF = 'src/server/automation-engine.js', RF = 'src/routes/teams.js', WF = 'src/server/team-wiring.js';
const ACT = require('../' + AF), P = require('../' + PF), ENG = require('../' + EF), READ = require('../src/server/team-line-read.js'), TF = require('../src/server/team-facts.js'), TK = require('../src/team-key.js'), A = require('../src/automation-keys.js'), GS = require('../src/server/grants-store.js');
const VE = require('../src/server/vault-engine.js'), { UserTodoManager } = require('../src/user-todos.js'), { TaskGroupManager } = require('../src/task-groups.js'), { SafeFs } = require('../src/safe-fs.js'), { capsOf } = require('../src/backend-caps.js');
const CO = require('../src/server/conversation-ops.js'), RL = require('../src/server/resume-line.js'), { harnessRowOf } = require('../src/resume-line.js'), { ENDED_REASON } = require('../src/delivery-wake.js');
const { ok, report } = checker(), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const TMP = (() => { const d = scratch('team-act'); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); return fs.realpathSync(d); })();
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { } });
const MK = mutantCopies('team-act', REPO), without = (file, from, to, name) => MK.load(file, anchored(text(file), from, to, name), name), pool = new SafeFs({ poolSize: 1, name: 'team-act' });
const QUIET = { log() { }, warn() { }, error() { } }, PW = 'correct horse battery staple', LEAD = 'claude:c-lead', NEXT = 'claude:c-next', AGENTS = require('../src/harnesses').chatHarnessIds();
const NONE = '/etc/claude-code';   // a machine's own managed settings are no part of a leg: the pool is not asked for them
const json = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const until = async (is, turns = 4000) => { for (let i = 0; i < turns && !is(); i++) await new Promise((r) => setTimeout(r, 1)); return is(); };
const eio = (f) => { if (f) throw Object.assign(new Error('EIO'), { code: 'EIO' }); };
/** THE RECORD OF AN END GOES ONCE ITS CONVERSATION RUNS AGAIN: the hub deletes it at the next look at its list (src/server/boot-restore.js stoppedSessions), so every world here has none for one that is live */
const runsNow = (on, key) => [...(on.live || new Map()).values()].some((s) => `claude:${s.claudeSessionId}` === key);
/** the resume verb as the hub builds it, over one line, one kept record and what a person saved. `on`: `away` (archived; null = the list is not read), `unsaved` (what was saved is not read), `comes` (what happens once its record is asked for) · `factsOf`: another reader of its facts · `agent`: whose row its harness has · `live`: who runs · `told`: who was told what of a resume that did not start */
const resumeVerb = (Ops, { line, w, facts, on = {}, factsOf = async (key) => { if (on.comes) on.comes(); on.comes = null; return runsNow(on, key) ? RL.keptFacts(null) : { ...facts }; }, agent = 'claude', told = [] }) => {
  return Ops.automationVerbs({ activeSessions: on.live || new Map(), resumeLine: line, resumeFactsOf: factsOf, isArchived: () => (on.away === undefined ? false : on.away), resumeRowOf: () => harnessRowOf(capsOf(agent)), listedRow: async () => ({ answered: true, row: { cwd: w.proj } }), tellAsker: (who, x) => told.push(`${who.id} ${x.code}`),
    savedModeOf: () => { eio(on.unsaved); return on.saved || null; }, deadOf: (t) => ({ conversationId: t, sessionKey: `claude:${t}`, name: 'A worker', groups: [] }) })['conversations.resume']; };
/** the hub's own reader over the record a restart of the hub kept and its wrapper's own file. `on`: `gone` (the record cannot be read), `torn` (the file cannot), `none` (there is no such file) */
const hubFacts = (R, w, on) => R.factsReaderOver({ buffersDir: w.at, road: { kept: async (key) => { eio(on.gone); return runsNow(on, key) ? null : { sockFile: 'cw-7', meta: { webuiSessionId: 'sess-7', mode: 'chat', cwd: w.proj, stopReason: 'dead-socket-at-boot', stoppedAt: 5, permissionMode: 'acceptEdits' } }; } },
  readJson: async () => { eio(on.torn); if (on.none) throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }); return { mode: 'chat', goal: null, goalStatus: null, queueReadAt: 1, queue: [] }; } });
/** the kept record of a worker that its lead has ended */
const endedFacts = (w) => ({ goal: 'none', queue: 0, timerMark: null, mode: 'chat', cwd: w.proj, hostId: null, kept: true, run: { id: 'sess-1', at: 1 }, stoppedAt: 5, stopReason: ENDED_REASON, endedBy: { kind: 'agent', actorId: 'automation:ak-1' }, permission: 'acceptEdits' });

let made = 0;
/** one hub over a folder. `fresh`: a new vault, else what stands in the folder is opened (`shut`: and the vault stays locked) · `Act`, `E`: the act and the engine it runs on · `wrap`: the engine as the act sees it · `on`: the grants of that folder, else the store of a hub */
async function hub(dir, { fresh = true, shut = false, Act = ACT, E = ENG, facts: Facts = TF, wrap = (e) => e, on = GS.forDir, Groups = TaskGroupManager } = {}) {
  let its = null; const store = () => (its ||= on(dir));   // (THE ONE STORE of the grants: the engine's and the Task Groups', as the hub hands it)
  fs.mkdirSync(path.join(dir, 'home', '.claude'), { recursive: true });
  const vault = VE.create({ dataDir: dir, kdf: { N: 1024, r: 8, p: 1 }, log: QUIET, idleTimer: false, register: false }); if (fresh) await vault.setup(PW, {}); else if (!shut) await vault.unlock(PW, {});
  const tg = new Groups({ dataDir: dir, homeDir: path.join(dir, 'home'), grants: store }), said = [], opens = [], live = new Map(), notices = [], sight = { reads: true, reading: null };   // `sight.reads: false`: which key was given to whom cannot be read, so no key can be judged · `sight.reading`: what happens while a folder's settings are read, once
  tg.setCodes({ groupHolds: () => ({ ok: true, names: [] }) });   // (the list of the two-step codes is open, and none was given to a group)
  const reader = READ.create({ call: (op, p, o) => (p.path.startsWith(NONE) ? Promise.reject(Object.assign(new Error('none here'), { code: 'ENOENT' })) : pool.call(op, p, o)), home: () => path.join(path.dirname(dir), 'person'), configDir: () => '', sandbox: async () => true });
  let n = 0; const run = (args, ctx) => { const id = `w-${path.basename(dir)}-${++n}`; opens.push({ id, ...args }); ctx.opened(`s-${id}`); if (args.task) tg.bind(args.task, `claude:${id}`); return { ok: true, sessionId: `s-${id}`, claudeSessionId: id, sessionKey: `claude:${id}` }; };
  const verbs = { 'conversations.open': async (a, c) => run(a, c), 'conversations.end': async (a, c) => { const v = c.reach({ conversationId: a.target, webuiId: `s-${a.target}` }); return v.ok ? { ok: true } : { ok: false, code: v.code, why: v.why }; },
    'conversations.resume': async (a, c) => { const m = await c.reopenMode(facts.get(a.target)); if (!m.ok) return { ok: false, code: m.code, why: m.why }; return { ok: true, permission: m.mode }; } }, facts = new Map();
  const engine = E.create({ dataDir: dir, grants: () => (sight.reads ? store() : { ...store(), health: () => ({ readable: false }) }), vault, userTodos: new UserTodoManager({ dataDir: dir, expirySweepMs: 3600e3 }), verbs, log: () => { }, attention: { useFailed: (x) => notices.push(x.code) }, teams: Facts.over(() => tg),
    openFacts: { teamLine: async (...a) => { const v = await reader.mayStart(...a), go = sight.reading; sight.reading = null; if (go) await go(); return v; }, defaults: () => ({ accountId: null, model: null }), realpathAsync: fs.promises.realpath } });
  const conv = (key, more = {}) => live.set(key, { backend: key.split(':')[0], mode: 'chat', elsewhere: false, caller: { conversationId: key.split(':')[1], groups: [] }, ...more });
  conv(LEAD); conv(NEXT);
  const acts = Act.create({ tasks: () => tg, engine: wrap(engine), lineOf: reader.lineOf, liveOf: (k) => live.get(k) || null, agents: () => AGENTS, agentOf: (a) => ({ caps: capsOf(a), words: a !== 'shell', account: null, model: null }), log: (m) => said.push(m) });
  /** one call of a verb by a conversation → 'ok <the key it rode>' | the refusal's code */
  const use = async (verb, args = {}, who = LEAD, want = null) => { const id = who.split(':')[1], r = await engine.use({ caller: { conversationId: id, sessionKey: who, name: id, live: true, groups: tg.memberIds({ sessionKey: who }) }, verb: `conversations.${verb}`, args, want }); return r.ok ? `ok ${r.keyId}` : r.code; };
  const disk = () => ({ groups: Object.values((json(path.join(dir, 'task-groups.json')) || { tasks: {} }).tasks), keys: (json(path.join(dir, A.STORE_FILE)) || { keys: [] }).keys });
  /** what stands: the groups, the live keys of a team, and every grant that is not of the lead's own */
  const stands = () => { const d = disk(), live = d.keys.filter((k) => k.team && !k.revokedAt), ids = new Set(live.map((k) => k.id)); return { groups: tg.list().length, teams: tg.list().filter((g) => tg.teamOf(g.id)).length, keys: live.length, grants: engine.list().keys.filter((k) => ids.has(k.id)).flatMap((k) => k.grants).length }; };
  return { dir, vault, tg, engine, acts, said, opens, live, conv, use, disk, stands, facts, notices, verbs, sight };
}
/** a hub of its own, and beside it a person's home and a folder to work in */
async function world(o = {}) {
  const at = path.join(TMP, `w${++made}`), proj = path.join(at, 'proj'); for (const d of [proj, path.join(at, 'person', '.claude')]) fs.mkdirSync(d, { recursive: true });
  const h = await hub(path.join(at, 'data'), o), put = (where, body) => { const f = path.join(at, where); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(body)); return f; };
  return Object.assign(h, { at, proj, put, picks: { folders: [proj], agents: ['claude'] } });
}
/** the press: the plan is drawn, and what was drawn is confirmed */
const press = async (h, more = {}, picks = h.picks) => h.acts.make({ title: 'Harbour works', objective: 'Repair the wall', words: 'You lead.', lead: LEAD, ...picks, lines: ((await h.acts.plan(picks)).lines || []), ...more });
const need = (r, what) => { if (!r || !r.ok) throw new Error(`${what}: ${r && r.code} ${r && r.why}`); return r; };
/** what the page read of the team's key: a confirm says over which it is made (row B-acf4) */
const asRead = (acts, team) => { const s = acts.state(team); return s.ok && s.key ? { base: s.key.stamp } : {}; };
const U = 'person/.claude/settings.json', S = 'proj/.claude/settings.json';

console.log('① the plan');
{
  const w = await world(), before = JSON.stringify([w.disk(), w.stands()]), other = path.join(w.at, 'other'); fs.mkdirSync(other);
  w.put(U, { permissions: { defaultMode: 'acceptEdits', allow: ['Bash(npm test:*)'] } });
  const p = await w.acts.plan({ folders: [w.proj, other], agents: ['claude', 'codex'], lead: LEAD });
  ok(p.ok === true && same(p.lines.map((l) => [l.agent, l.how, l.mode, l.folder || null]), [['claude', 'read', 'acceptEdits', w.proj], ['claude', 'read', 'acceptEdits', other], ['codex', 'given', 'default', null]]), 'a line for each folder where its settings decide, and one line where VibeSpace\'s own start does', p.lines);
  ok(same(p.key, { scopes: A.VERBS.filter((v) => TK.TEAM_VERBS.includes(v)), reach: 'opened', limits: { cwdRoots: [w.proj, other], accounts: ['subscription'], permissionModes: [], models: ['default'], modes: ['chat'], agents: ['claude', 'codex'] } }) && p.vault === 'unlocked' && same(p.alsoHolds, { lead: [], workers: [] }), 'the verbs, the reach and every limit; where the person named no account and no model, those an opening uses by itself; and no list of permission modes', p.key);
  ok(JSON.stringify([w.disk(), w.stands()]) === before, 'nothing is written for it');
  w.conv('codex:c-x'); w.conv('antigravity:c-a');
  const ticked = async (lead, agents, more = {}) => { const r = await w.acts.plan({ folders: [w.proj], agents, lead, ...more }); return r.ticked; };
  const t = [await ticked(LEAD, AGENTS), await ticked('codex:c-x', AGENTS), await ticked('antigravity:c-a', AGENTS), await ticked(LEAD, ['codex'])]; const torn = w.put(S, 0); fs.writeFileSync(torn, '{ not json'); t.push(await ticked(LEAD, AGENTS)); fs.rmSync(torn);
  ok(same(t, ['claude', 'codex', null, null, null]), 'what comes ticked is the lead\'s own agent, where its line can be read: not Antigravity, no agent that was not asked for, and none whose file is torn', t);
  // what else they hold is told by name
  const mint = (name, subject) => { const k = need(w.engine.mint({ name, scopes: ['conversations.list'], limits: {} }), name).key.id; need(w.engine.grant(k, [subject]), name); return { id: k, name }; }, own = mint('The lead\'s own', 'session:c-lead'), all = mint('For all agents', A.EVERYONE_SUBJECT);
  ok(same((await w.acts.plan({ ...w.picks, lead: LEAD })).alsoHolds, { lead: [own, all], workers: [all] }), 'the keys the lead and the workers hold beside the team\'s are told by name: they are outside its limits');
  // twenty lines are read a few at a time: the workers that read them are the file window's too
  const atOnce = async (Mod) => { let now = 0, most = 0; const l = await Mod.linesOf({ folders: Array.from({ length: 10 }, (_, i) => `/f${i}`), agents: ['claude', 'codex'] }, async (agent, folder) => { most = Math.max(most, ++now); await new Promise((r) => setImmediate(r)); now--; return { agent, folder, how: 'read' }; }); return [most, l.length, l[0].folder, l[19].folder, l[9].agent, l[10].agent]; };
  const few = await atOnce(P), many = await atOnce(without(PF, 'Array.from({ length: LINES_AT_ONCE }', 'Array.from({ length: LINES_MAX }', 'all-at-once'));
  ok(same(few, [4, 20, '/f0', '/f9', 'claude', 'codex']) && many[0] === 20, 'the lines of a plan are read four at a time and stand in the order they were asked in (RED: all of them at once)', { few, many });
  const m = need(await press(w, {}, { folders: [w.proj, other], agents: ['claude', 'codex'] }), 'the press');
  /** what a team's record on disk holds that the plan did not say */
  const beyond = (h, r, plan) => { const k = h.disk().keys.find((x) => x.id === r.key), g = h.engine.list().keys.find((x) => x.id === r.key).grants, { id, name, createdAt, createdBy, revokedAt, lastUsedAt, digest, team, ...rest } = k; void [id, name, createdAt, createdBy, revokedAt, lastUsedAt, digest, team];
    const said = { scopes: plan.key.scopes, limits: plan.key.limits, plan: plan.lines }; return [...Object.keys(rest).filter((f) => !same(rest[f], said[f])), ...(same(g.map((x) => [x.subject, x.mode, x.reach]), [[`group:${r.place}`, 'always', plan.key.reach]]) ? [] : ['grants'])]; };
  ok(same(beyond(w, m, p), []), 'the record of the key holds what the plan said, field by field, and one grant, to the lead\'s place', beyond(w, m, p));
  const wide = await world({ Act: without(AF, 'scopes: held.scopes, limits: held.limits,', "scopes: [...held.scopes, 'conversations.bind'], limits: { ...held.limits, models: 'any' },", 'more-than-was-said') }), pw = await wide.acts.plan(wide.picks), mw = need(await press(wide), 'the wide one');
  ok(same(beyond(wide, mw, pw), ['scopes', 'limits']), 'RED (a verb and a model added to the record alone): each is found by its field', beyond(wide, mw, pw));
}

console.log('② the order');
{
  const order = async (Act) => {
    const seen = {}, w = await world({ Act, wrap: (e) => ({ ...e, mint: (o) => { seen.key = w.disk(); return e.mint(o); }, grantLanded: (...x) => { seen.grant = w.disk(); return e.grantLanded(...x); } }) }), r = need(await press(w), 'the press'); seen.answer = w.disk();
    const M = (d) => d.groups.find((g) => g.team) || null, led = (d) => { const m = M(d); return m ? [m.team.key === r.key, same(m.sessions, [LEAD]), !!m.team.making] : 'no place'; };
    return { key: [!!M(seen.key), seen.key.groups.some((g) => g.id === r.team), seen.key.keys.length], grant: [...[led(seen.grant)].flat(), seen.grant.keys.length], answer: [led(seen.answer)].flat(), made: w.tg.leadOf(r.team) === LEAD && w.tg.get(r.team).sessions.includes(LEAD) && w.tg.get(r.place).objective === 'You lead.' };
  };
  const now = await order(ACT);
  ok(same(now, { key: [true, true, 0], grant: [true, true, true, 1], answer: [true, true, false], made: true }), 'at the key both groups are on disk; at the grant the key is, and the lead\'s place names it and has the lead; at the answer the mark of the making is gone from the disk', now);
  const r1 = await order(without(AF, "      await onDisk(tk);\n      const K = await giveKey(", '      const K = await giveKey(', 'the-key-at-once')), r2 = await order(without(AF, "    await onDisk(tk);\n    must(await engine.grantLanded(", '    must(await engine.grantLanded(', 'the-right-at-once'));
  ok(!r1.key[0] && !r1.key[1] && r2.grant[0] !== true, 'RED, each wait out: the key is made for a team the disk does not know; the right is given while the disk names no lead', { r1: r1.key, r2: r2.grant });
}

console.log('③ a fault at each step');
{
  const no = () => ({ ok: false, code: 'failed', why: 'the disk is full' });
  const FAULTS = { 'the groups are not on disk': (w) => { const go = w.tg.persisted.bind(w.tg); w.tg.persisted = async () => { w.tg.persisted = go; return false; }; }, 'the key is not made': (w) => { w.fault = 'mint'; },
    'the lead is not on disk': (w) => { const go = w.tg.persisted.bind(w.tg); let n = 0; w.tg.persisted = async () => { if (++n < 2) return go(); w.tg.persisted = go; return false; }; }, 'the lead cannot be named': (w) => { const go = w.tg.setLead.bind(w.tg); w.tg.setLead = () => { w.tg.setLead = go; throw new Error('no'); }; },
    'the right is not given': (w) => { w.fault = 'grantLanded'; }, 'the end of the making is not on disk': (w) => { const go = w.tg.persisted.bind(w.tg); let n = 0; w.tg.persisted = async () => { if (++n < 3) return go(); w.tg.persisted = go; return false; }; } };
  const tried = async (Act) => { const out = {}; for (const [what, plant] of Object.entries(FAULTS)) {
    const w = await world({ Act, wrap: (e) => ({ ...e, ...Object.fromEntries(['mint', 'grantLanded'].map((f) => [f, (...x) => { if (w.fault === f) { w.fault = null; return no(); } return e[f](...x); }])) }) }), g = w.tg.create({ title: 'Another group' }).id; w.tg.bind(g, LEAD); plant(w);
    const r = await press(w), left = w.stands(), again = await press(w), after = w.stands(); out[what] = { code: r.ok ? 'made' : r.code, left: Object.values(left).join(), again: again.ok ? Object.values(after).join() : again.code, else: w.tg.get(g).sessions.includes(LEAD), opens: await w.use('open', { cwd: w.proj, name: 'a job' }) === `ok ${again.key}` }; } return out; };
  const now = await tried(ACT), codes = Object.values(now).map((x) => x.code);
  ok(Object.values(now).every((x) => x.left === '1,0,0,0' && x.again === '3,1,1,1' && x.else && x.opens), 'after it no group of the team, no key and no grant stands, the lead\'s other group is as it was, and the same press again makes one team with one key', now);
  ok(same(codes, ['not_on_disk', 'failed', 'not_on_disk', 'failed', 'failed', 'not_on_disk']), 'each is told by its name', codes);
  const red = await tried(without(AF, '      try { await takeBack(tk, { team: T, whole: false, by }); }', '      try { }', 'left-as-it-fell'));
  ok(Object.values(red).every((x) => x.left !== '1,0,0,0'), 'RED (nothing is taken back): what was made stays standing', Object.fromEntries(Object.entries(red).map(([k, v]) => [k, v.left])));
  // the disk takes everything but the right (the grants are written off the event loop, and a grant that has answered may not be there yet): a team whose right did not land was not made
  const held = heldGrants(path.join(TMP, 'held')), unlanded = async (Act) => {
    let d = null; const w = await world({ Act, on: (dir) => (d = held.world({ dir: path.dirname(dir) })).g }); w.engine.list(); d.fails(true);
    const r = await press(w), at = { code: r.ok ? 'made' : r.code, says: /the storage did not write it/.test(r.why || ''), rows: ((d.disk() || {}).rows || []).length, left: Object.values(w.stands()).join() }; d.lands();
    const again = await press(w); return { ...at, again: again.ok ? Object.values(w.stands()).join() : again.code, opens: await w.use('open', { cwd: w.proj, name: 'a job' }) === `ok ${again.key}`, there: ((d.disk() || {}).rows || []).filter((x) => x.door === 'automation-key-use').length };
  };
  // …and a disk that goes on refusing, with somebody else's grant on it: the team's end does not wait for the row that could not be written, so nothing is left half (主开发 r17863)
  const refused = async (Groups) => { let d = null; const w = await world({ Groups, on: (dir) => (d = held.world({ dir: path.dirname(dir) })).g }); w.engine.list(); if (!d.g.set('exit', 'h1:use', { to: [{ kind: 'conversation', key: 'c-other' }] }).ok) throw new Error('NOT FORMED: another grant'); d.lands(); d.fails(true);
    const r = await press(w), left = w.stands(); d.lands(); return { code: r.code, whole: !/could not be taken back/.test(r.why || ''), left: Object.values(left).join(), rows: d.disk().rows.length }; };
  const TGF = 'src/task-groups.js', un = await unlanded(ACT), unRed = await unlanded(without(AF, 'must(await engine.grantLanded(', 'must(engine.grant(', 'the-right-in-memory')), rf = await refused(TaskGroupManager), rfRed = await refused(without(TGF, '}, { own: by.team === true });', '});', 'it-waits-for-every-row').TaskGroupManager); held.over();
  ok(same(rf, { code: 'not_written', whole: true, left: '0,0,0,0', rows: 1 }), 'the disk refuses the right and every try after it: no part of the team stands, and the press is told what failed and nothing else', rf);
  ok(rfRed.left === '2,1,0,0' && rfRed.whole === false, 'RED (its end waits for whatever is on its way): the team\'s two Task Groups stay on the list, and each further press leaves two more', rfRed);
  ok(same(un, { code: 'not_written', says: true, rows: 0, left: '0,0,0,0', again: '2,1,1,1', opens: true, there: 1 }), 'a right that the disk did not take is none: the press is told so, nothing of the team stands, and the next press makes it whole', un);
  ok(unRed.code === 'made' && unRed.rows === 0, 'RED (the right in memory is enough): a team is told as made whose right is not on the disk', unRed);
  // the last step fails, and then the key can not be revoked either: the team is not made, and what is left of it is of no use to anybody
  const both = async (Act) => {
    const w = await world({ Act, wrap: (e) => ({ ...e, revoke: (...x) => (w.fault ? no() : e.revoke(...x)) }) }); FAULTS['the end of the making is not on disk'](w); w.fault = true; const r = await press(w), T = w.tg.list().find((g) => !w.tg.teamOf(g.id)).id;
    const at = { code: r.code, team: r.team === T, says: /nobody leads it and it holds no right/.test(r.why || ''), lead: w.tg.leadOf(T), opens: (await w.use('open', { cwd: w.proj, name: 'a job' })).startsWith('ok'), state: w.acts.state(T).unfinished === true, lines: w.said.length };
    w.fault = false; const lines = (await w.acts.plan(w.picks)).lines, asked = [await w.acts.lead(T, NEXT), await w.acts.lead(T, null), await w.acts.words(T, 'You lead.'), await w.acts.renew(T, { ...asRead(w.acts, T), ...w.picks, lines })].map((x) => x.code || 'done');
    return { w, T, at, asked, look: await w.acts.look(), after: w.stands(), again: (await press(w)).ok === true };
  };
  const b = await both(ACT), bRed = await both(without(AF, '    if (!whole) nobody();\n', '', 'the-lead-stays')), bOpen = await both(without(AF, 'const m = placeOf(tk, team); if (tk.teamOf(m).making) throw', 'const m = placeOf(tk, team); if (false) throw', 'as-if-whole'));
  ok(same(b.at, { code: 'not_on_disk', team: true, says: true, lead: null, opens: false, state: true, lines: 1 }), 'a take-back that cannot revoke the key: nobody leads what is left and it opens nobody; the answer and the journal say so', b.at);
  ok(same(b.asked, Array(4).fill('team_unfinished')) && b.look === 1 && same(b.after, { groups: 0, teams: 0, keys: 0, grants: 0 }) && b.again, 'to a team that is not whole no lead, no words and no key are given, by that name: they would be gone with it. The next look takes it away, and the press makes one team', { asked: b.asked, look: b.look, after: b.after });
  ok(bRed.at.opens === true && bRed.at.lead === LEAD && bOpen.asked.every((c) => c === 'done') && bOpen.look !== 0, 'RED (the key first, or nothing): a team nobody was told of stands, and its lead opens. RED (taken for whole): the words and the lead are taken, and go with it', { at: bRed.at, asked: bOpen.asked });
}

console.log('④ a hub that ends before each step');
{
  // the folder as it was at that moment, opened by a hub that starts
  const cuts = async () => { const w = await world({ wrap: (e) => ({ ...e, mint: (o) => { cut('before the key'); const r = e.mint(o); cut('before the lead'); return r; }, grantLanded: async (...x) => { cut('before the right'); const r = await e.grantLanded(...x); cut('before the answer'); return r; } }) }), dirs = {}; const cut = (what) => { const d = path.join(w.at, what.replaceAll(' ', '-')); fs.cpSync(w.dir, d, { recursive: true }); dirs[what] = d; }; need(await press(w), 'the press'); cut('after it'); return { w, dirs }; };
  const { w, dirs } = await cuts(), began = {}, red = {}, Red = without(AF, 'for (const team of tk.teamsInMaking()) {', 'for (const team of []) {', 'no-look-at-the-mark');
  for (const [what, d] of Object.entries(dirs)) {
    fs.cpSync(d, `${d}-red`, { recursive: true });
    const h = await hub(d, { fresh: false, shut: true }), n = await h.acts.look(); await h.vault.unlock(PW, {});
    const left = Object.values(h.stands()).join(), again = what === 'after it' ? null : await press(Object.assign(h, { picks: w.picks })), lines = h.said.length;
    began[what] = { n, left, lines, again: again ? (again.ok ? Object.values(h.stands()).join() : again.code) : null, opens: String(await h.use('open', { cwd: w.proj, name: 'a job' })).startsWith('ok') };
    const r = await hub(`${d}-red`, { fresh: false, Act: Red }); await r.acts.look(); red[what] = Object.values(r.stands()).join();
  }
  const { 'after it': whole, ...parts } = began;
  ok(Object.values(parts).every((x) => x.n === 1 && x.left === '0,0,0,0' && x.lines === 1 && x.again === '2,1,1,1' && x.opens), 'the next start finds the mark and takes all of it back, the vault still locked, one line in the journal each; the press again makes one team with one key', parts);
  ok(whole.n === 0 && whole.left === '2,1,1,1' && whole.lines === 0 && whole.opens, 'CONTROL: a team whose press was answered stands, and its lead opens', whole);
  ok(red['before the answer'] === '2,1,1,1' && red['before the key'] === '2,1,0,0' && red['before the right'] === '2,1,0,0', 'RED (the mark is not looked at): a right nobody was told of stands, and the lead of a half-made team can be given no other', red);
  // a renewal cut short: the team stays, the key nobody ever got goes
  const { h: half, k } = await (async () => { const x = await world(), r = need(await press(x), 'a team'); x.engine.revoke(r.key); const key = need(x.engine.mint({ name: 'Never given', scopes: TK.TEAM_VERBS.slice(), limits: { cwdRoots: [x.proj], accounts: 'any' }, plan: (await x.acts.plan(x.picks)).lines, team: r.team }), 'a key').key.id; return { h: x, k: key }; })();
  const n = await half.acts.look();
  ok(n === 1 && same(half.stands(), { groups: 2, teams: 1, keys: 0, grants: 0 }) && half.said.length === 1 && half.said[0].includes(k), 'a new key of a standing team that was never given is revoked at the start, and the team stays', { n, said: half.said });
  const held = await (async () => { const x = await world(); need(await press(x), 'a team'); const was = x.tg._state; x.tg._state = { version: 1, tasks: {} }; x.tg._unread = { file: 'task-groups.json', code: 'EIO', why: 'EIO', at: Date.now() }; const r = await x.acts.look(), keys = x.stands().keys; x.tg._unread = null; x.tg._state = was; return { r, keys }; })();
  ok(held.r === null && held.keys === 1, 'while the Task Groups cannot be read nothing is judged: no key of a team is taken for one whose team is gone', held);
}

console.log('⑤ refused before anything is made');
{
  const w = await world(), first = need(await press(w), 'the first team'); await w.use('open', { cwd: w.proj, name: 'a job' }); const worker = `claude:${w.opens[0].id}`; w.conv(worker); w.conv('codex:c-term', { mode: 'terminal' }); w.conv('opencode:c-o'); w.conv('shell:c-s', { mode: 'terminal' }); w.conv('claude:c-far', { elsewhere: true });
  const before = () => JSON.stringify([w.tg._state.tasks, w.disk().keys]), was = before(), code = async (more, picks) => { const r = await press(w, { lead: NEXT, ...more }, picks); return r.ok ? 'made' : r.code; };
  const who = {}; for (const [what, lead] of Object.entries({ 'it leads one': LEAD, 'a worker': worker, 'nobody': '', 'not running': 'claude:c-gone', 'Codex in a terminal': 'codex:c-term', 'an agent that takes no message': 'opencode:c-o', 'a plain terminal': 'shell:c-s', 'on another machine': 'claude:c-far' })) who[what] = await code({ lead });
  ok(same(Object.values(who), ['leads_already', 'is_worker', ...Array(6).fill('cannot_lead')]), 'who leads a team, who works in one, and who cannot hear a worker, or is told nothing, leads none', who);
  const lines = (await w.acts.plan(w.picks)).lines, seen = {}; seen['no line was drawn'] = await code({ lines: [] }); seen['another folder\'s was'] = await code({ lines: [{ ...lines[0], folder: '/elsewhere' }] }); seen['another agent\'s'] = await code({ lines: [{ ...lines[0], agent: 'codex' }] });
  const f = w.put(S, { permissions: { allow: ['Bash(rm:*)'] } }), moved = await press(w, { lead: NEXT, lines }); seen['a rule came since'] = moved.code; fs.writeFileSync(f, '{'); seen['the file is torn now'] = await code({ lines }); fs.rmSync(f); seen['an agent without a line'] = await code({}, { folders: [w.proj], agents: ['opencode'] });
  ok(same(Object.values(seen), ['plan_unseen', 'plan_unseen', 'plan_unseen', 'plan_moved', 'plan_unread', 'agent_no_line']) && moved.plan.lines[0].own.length === 1, 'the press is held against the lines the page drew: one nobody saw, one that moved since (its answer brings the new one), one not read, one that is not offered', seen);
  const picks = {}; for (const [what, p] of Object.entries({ 'no folder': { agents: ['claude'] }, 'no absolute one': { folders: ['proj'], agents: ['claude'] }, 'no agent': { folders: [w.proj], agents: [] }, 'an unknown one': { folders: [w.proj], agents: ['somebody'] }, 'too many lines': { folders: Array.from({ length: P.LINES_MAX }, (_, i) => `${w.proj}/${i}`), agents: ['claude', 'codex'] }, 'a list of modes': null })) picks[what] = p ? (await w.acts.plan(p)).code : (A.limitsPlan({ cwdRoots: [w.proj], accounts: 'any', permissionModes: ['bypassPermissions'] }, TK.TEAM_VERBS, { team: true })).code;
  ok(Object.values(picks).every((c) => c === 'bad_args'), 'picks that say nothing are refused at the plan already, and a team\'s key takes no list of modes', picks);
  w.vault.lock(); const locked = [await code({}), (await w.acts.plan(w.picks)).vault]; await w.vault.unlock(PW, {});
  ok(same(locked, ['vault_locked', 'locked']) && before() === was && w.stands().teams === 1, 'the vault locked: refused by its name, the plan says it before the press; and after all of these the groups and the keys are what they were', locked);
  const red = await world({ Act: without(AF, '    const led = leader(tk, raw.lead), held', '    const led = raw.lead, held', 'any-lead') }); need(await press(red), 'one'); red.conv('opencode:c-o');
  const r1 = await press(red, { lead: 'opencode:c-o' }), blind = await world({ Act: without(AF, 'if (moved) throw stop({ ...moved, plan: p });', '', 'whatever-was-drawn') }), r2 = await press(blind, { lines: [] });
  ok(r1.ok === true && r2.ok === true, 'RED: not asked who can lead, a conversation that hears nobody leads; not held against what was drawn, a line nobody saw is confirmed', { r1: r1.code, r2: r2.code });
  void first;
}

console.log('⑥ who leads, and the key');
{
  const w = await world(), t = need(await press(w), 'a team'), job = { cwd: w.proj, name: 'a job' }; await w.use('open', job); const worker = w.opens[0].id, by = (who) => w.use('open', job, who);
  w.conv(`claude:${worker}`); const no = [(await w.acts.lead(t.team, `claude:${worker}`)).code, (await w.acts.lead(t.team, 'claude:c-gone')).code, (await w.acts.lead('T-none', NEXT)).code];
  ok(same(no, ['is_worker', 'cannot_lead', 'team_none']), 'another lead is held to the same as the first, and a group that is no team has none', no);
  const a = await w.acts.lead(t.team, NEXT), after = [await by(LEAD), await by(NEXT), await w.use('end', { target: worker }, NEXT)];
  ok(a.ok && a.was === LEAD && same(after, ['not_granted', `ok ${t.key}`, `ok ${t.key}`]) && w.tg.get(t.team).sessions.includes(LEAD), 'another lead: it opens, and has the worker the former one opened; the former one opens nobody and stays in the team\'s group', { a, after });
  const b = await w.acts.lead(t.team, null, { out: true }), gone = [await by(NEXT), await w.use('open', { ...job, task: t.team }, NEXT)];
  ok(b.ok && b.was === NEXT && b.lead === null && w.tg.leadOf(t.team) === null && !w.tg.get(t.team).sessions.includes(NEXT) && same(gone, ['not_granted', 'team_key_only']) && w.stands().keys === 1, 'taken back: nobody leads, the former lead is out of the team\'s group where the person said so, and the key waits for the next one', { b, gone });
  need(await w.acts.lead(t.team, LEAD), 'the lead again'); const stood = asRead(w.acts, t.team); need(w.engine.revoke(t.key), 'the vault window'); const none = [await by(LEAD), w.acts.state(t.team).key];
  const lines = (await w.acts.plan(w.picks)).lines, late = await w.acts.renew(t.team, { ...stood, ...w.picks, lines });   // row B-acf4: the page was drawn while the key stood
  ok(!!stood.base && late.code === 'key_revoked' && w.stands().keys === 0, 'its key revoked while a page of the team stood open: the confirm of that page says so, and makes none anew', { code: late.code, keys: w.stands().keys });
  { const o = await world({ Act: without(AF, 'if (raw.base != null && !given(tk, M, was))', 'if (false)', 'a-revoked-key-made-anew') }), r = need(await press(o), 'a team'), page = asRead(o.acts, r.team); need(o.engine.revoke(r.key), 'revoked'); const back = await o.acts.renew(r.team, { ...page, ...o.picks, lines: (await o.acts.plan(o.picks)).lines }); ok(back.ok && o.stands().keys === 1, 'RED (what the page read is not asked): the right taken away in the Vault window stands again', { back: back.code || 'made', keys: o.stands().keys }); }
  const n = need(await w.acts.renew(t.team, { ...asRead(w.acts, t.team), ...w.picks, lines }), 'a new key'), then = [await by(LEAD), await w.use('end', { target: worker })];
  ok(same(none, ['team_no_key', null]) && n.renewed === true && same(then, [`ok ${n.key}`, `ok ${n.key}`]) && w.stands().keys === 1, 'its key revoked in the vault window: the lead opens nobody, the page says there is none; a new one is made on the same page, and has the old one\'s workers', { none, then });
  const f = w.put(S, { permissions: { allow: ['Bash(rm:*)'] } }), stop = await by(LEAD), drawn = await w.acts.plan({ ...w.picks, team: t.team }), c = need(await w.acts.renew(t.team, { ...asRead(w.acts, t.team), ...w.picks, lines: drawn.lines }), 'confirmed'), goes = await by(LEAD); fs.rmSync(f);
  ok(stop === 'plan_moved' && c.renewed === false && c.key === n.key && goes === `ok ${n.key}`, 'a line that moved stops the openings, and confirmed anew on the page it is the same key that opens again', { stop, goes });
  // how many of its workers may run at a time (row B-5418 U3) is a limit of the key like the others: it stands until it is said again
  const runs = () => w.engine.teamKeys()[0].limits.running || null, conf = async (more) => { const d = await w.acts.plan({ ...w.picks, team: t.team, ...more }); need(await w.acts.renew(t.team, { ...asRead(w.acts, t.team), ...w.picks, ...more, lines: d.lines }), 'confirmed'); return [d.key.limits.running || null, runs()]; }, many = [await conf({ running: 3 }), await conf({}), await conf({ running: null }), (await w.acts.plan({ ...w.picks, running: 0 })).code];
  ok(same(many, [[3, 3], [3, 3], [null, null], 'bad_args']), 'the number of workers that may run at a time is said by the plan as the key keeps it, stands where the page does not name it, and goes by the person\'s word', many);
  const failing = await world({ wrap: (e) => ({ ...e, grantLanded: (...x) => (failing.fault ? { ok: false, code: 'failed', why: 'the disk is full' } : e.grantLanded(...x)) }) }), ft = need(await press(failing), 'a team'); failing.engine.revoke(ft.key); failing.fault = true;
  const fr = await failing.acts.renew(ft.team, { ...asRead(failing.acts, ft.team), ...failing.picks, lines: (await failing.acts.plan(failing.picks)).lines });
  ok(!fr.ok && failing.stands().keys === 0 && failing.stands().teams === 1 && failing.tg.teamOf(ft.place).key === null, 'a new key that cannot be given is taken back, and the team stays', { fr, left: failing.stands() });
  const wrote = need(await w.acts.words(t.team, 'You lead the harbour.'), 'the words'), st = w.acts.state(t.team), stands = (await w.acts.plan({ ...w.picks, team: t.team })).lines;   // (the lines of the last «confirmed» above, a rule less than `drawn`)
  ok(wrote.ok && st.words === 'You lead the harbour.' && st.lead === LEAD && st.key.id === n.key && same(st.key.lines, stands) && st.workers.includes(`claude:${worker}`) && !st.workers.includes(LEAD), 'the team\'s parts by name: who leads and what that one is told, the key with its lines, the workers', st);
  // put away, it rests whole
  w.tg.update(t.team, { archived: true }); const rest = [w.tg.groupsForSession({ sessionKey: LEAD }).length, await by(LEAD)]; w.tg.update(t.team, { archived: false });
  ok(same(rest, [0, 'team_resting']) && w.tg.groupsForSession({ sessionKey: LEAD }).length === 2 && await by(LEAD) === `ok ${n.key}`, 'put away, the lead\'s place rests with the team: its lead is told nothing of it and opens nobody; brought back, both stand', rest);
  // two presses at once: one after the other, each over what the first left
  const two = await world(), lp = (await two.acts.plan(two.picks)).lines, both = await Promise.all(['One', 'Two'].map((title) => two.acts.make({ title, lead: LEAD, ...two.picks, lines: lp })));
  ok(both[0].ok === true && both[1].code === 'leads_already' && same(two.stands(), { groups: 2, teams: 1, keys: 1, grants: 1 }), 'two presses at once with one lead: the first makes its team, the second is refused by name and leaves nothing', both.map((r) => r.code || 'made'));
  // while the keys cannot be read nobody can say whose worker a conversation is: none is named the lead then. The take-back goes on
  const shut = async (Act) => { let held = false; const h = await world({ Act, wrap: (e) => ({ ...e, teamKeys: () => (held ? [] : e.teamKeys()), workerOf: (...x) => (held ? null : e.workerOf(...x)), held: () => (held ? { code: 'automation_unread', why: 'a stand-in' } : e.held()) }) }), t0 = need(await press(h), 'a team'); await h.use('open', { cwd: h.proj, name: 'a job' }); const one = `claude:${h.opens[0].id}`; h.conv(one);
    held = true; const back = (await h.acts.lead(t0.team, null)).ok, named = (await h.acts.lead(t0.team, one)).code || 'leads'; held = false; return [back, named, h.tg.leadOf(t0.team)]; };
  const sg = await shut(ACT), sr = await shut(without(AF, '    teamKeys();   // (while the keys are not read nobody can say whose worker it is: refused by the hold\'s name. The take-back asks nothing here)\n', '', 'whose-worker-is-not-known'));
  ok(same(sg, [true, 'automation_unread', null]) && sr[1] === 'leads' && /^claude:w-/.test(sr[2] || ''), 'the keys cannot be read: the lead is taken back, and nobody is named, by the name of the hold. RED (it is not asked): a worker of the team leads it', { sg, sr });
}

console.log('⑦ the team goes');
{
  const w = await world(), t = need(await press(w), 'a team'), job = { cwd: w.proj, name: 'a job' }; await w.use('open', job); const g = w.tg.create({ title: 'Another group' }).id; w.tg.bind(g, LEAD);
  const d = await w.acts.drop(t.team), left = w.stands();
  ok(d.ok && d.was.title === 'Harbour works' && d.was.lead === LEAD && d.was.key.id === t.key && d.was.workers.length === 1 && same(left, { groups: 1, teams: 0, keys: 0, grants: 0 }) && w.tg.get(g).sessions.includes(LEAD), 'its key with the grant, the lead\'s place and its Task Group go, each named in the answer; the lead\'s other group stays', { was: d.was, left });
  ok(['not_granted', 'team_key', 'key_revoked'].includes(await w.use('open', job)) && w.acts.state(t.team).code === 'team_none' && w.disk().groups.every((x) => !x.team), 'who led it opens nobody, and the disk holds no part of it');
  // …and whom it opened is a worker of nobody: it may lead a team of its own
  const freed = async (o) => { const x = await world(o), r = need(await press(x), 'a team'); await x.use('open', { cwd: x.proj, name: 'a job' }); const id = `claude:${x.opens[0].id}`; x.conv(id); const was = (await press(x, { lead: id })).code, gone = await x.acts.drop(r.team), n = await press(x, { lead: id }); return [was, gone.ok, n.code || 'made']; };
  const fr = await freed({}), frRed = await freed({ facts: without('src/server/team-facts.js', '|| !tk.leadPlaceOf(T)) return true;', ') return true;', 'kept-for-good') });
  ok(same(fr, ['is_worker', true, 'made']) && same(frRed, ['is_worker', true, 'is_worker']), 'whom a team opened leads none while it stands; once it is deleted that conversation is like any other (RED: it stays the worker of a team nobody can find)', { fr, frRed });
  // a group cannot go just now (what the archive holds of it does not go, say), the team's own or the lead's place: what is left holds no right
  const stuck = async (Act, which, then = (x, r) => x.acts.drop(r.team).then((d) => d.ok)) => { const x = await world({ Act }), r = need(await press(x), 'a team'), go = x.tg._archiveDrop.bind(x.tg); x.tg._archiveDrop = (id) => { if (id === r[which]) throw Object.assign(new Error('busy'), { code: 'EVSARCHIVEBUSY' }); return go(id); };
    const a = await x.acts.drop(r.team), st = x.acts.state(r.team), at = { ...x.stands(), opens: (await x.use('open', { cwd: x.proj, name: 'a job' })).startsWith('ok'), state: [st.ok, st.unfinished, st.key, st.lead] }; x.tg._archiveDrop = go; return { code: a.code, says: /half deleted: nobody leads it and it holds no right/.test(a.why || ''), at, again: await then(x, r), after: x.stands() }; };
  const LAST = "    for (const k of teamKeys()) if (k.team === team) must(engine.revoke(k.id, { by }));\n    nobody();\n    if (has(tk, team)) await removed((answer) => tk.remove(team, { answer, team: true }));\n    if (M) await removed((answer) => tk.dropLeadPlace(M, { answer }));\n", [KEY, ...REST] = LAST.split(/(?<=\n)/);
  const s = await stuck(ACT, 'team'), s2 = await stuck(ACT, 'place', (x) => x.acts.look()), red = await stuck(without(AF, LAST, [...REST, KEY].join(''), 'the-right-last'), 'team');
  ok([s, s2].every((x) => x.code === 'TASK_ARCHIVE_KEPT' && x.says && x.at.teams === 1 && x.at.keys === 0 && x.at.grants === 0 && !x.at.opens && same(x.at.state, [true, true, null, null]) && same(x.after, { groups: 0, teams: 0, keys: 0, grants: 0 })) && s.at.groups === 2 && s2.at.groups === 1 && s.again === true && s2.again === 1, 'a delete that stops half way, at the team\'s own group or at the lead\'s place, has taken the right first and says what is left; its page says so too; the next press ends it, or the next start\'s look', { s, s2 });
  ok(red.at.keys === 1 && red.at.grants === 1, 'RED (the right goes last): the key and its grant stand on after a delete that stopped', red.at);
  // …and a hub that ENDS half way through it: the folder as it was at that moment, opened by a hub that starts, the vault still locked
  const ended = await (async () => {
    const x = await world({ wrap: (e) => ({ ...e, revoke: (...a) => { const v = e.revoke(...a); cut('after the key'); return v; } }) }), dirs = {}, go = x.tg.remove.bind(x.tg); function cut(what) { const to = path.join(x.at, what.replaceAll(' ', '-')); fs.cpSync(x.dir, to, { recursive: true }); fs.cpSync(x.dir, `${to}-red`, { recursive: true }); dirs[what] = to; }
    x.tg.remove = (id, o) => go(id, { ...o, answer: (err) => { x.tg.persisted().then(() => { cut(id === r.team ? 'after its group' : 'after its place'); o.answer(err); }); } }); const r = need(await press(x), 'a team'); need(await x.acts.drop(r.team), 'the delete'); const out = {}, Red = without(AF, 'for (const team of tk.teamsInMaking()) {', 'for (const team of []) {', 'no-look-at-the-mark-of-the-end');
    for (const [what, to] of Object.entries(dirs)) { const n1 = await hub(to, { fresh: false, shut: true }), looked = await n1.acts.look(), left = Object.values(n1.stands()).join(), opens = (await n1.vault.unlock(PW, {}), await n1.use('open', { cwd: x.proj, name: 'a job' })), again = n1.tg.leadPlaceOf(r.team) ? (await n1.acts.drop(r.team)).ok : null; const n2 = await hub(`${to}-red`, { fresh: false, shut: true, Act: Red }); await n2.acts.look();
      out[what] = { looked, left, opens: ['not_granted', 'team_key', 'key_revoked', 'team_no_key'].includes(opens) ? 'nobody' : opens, again, last: Object.values(n1.stands()).join(), red: Object.values(n2.stands()).join() }; }
    return out; })();
  ok(same(ended['after its group'], { looked: 1, left: '0,0,0,0', opens: 'nobody', again: null, last: '0,0,0,0', red: ended['after its group'].red }) && ended['after its group'].red !== '0,0,0,0', 'a hub that ended after the team\'s own group was gone: the next start\'s look takes the lead\'s place away (RED, no look at the mark: it stays, a lead\'s place of no team)', ended['after its group']);
  ok(same(ended['after the key'], { looked: 0, left: '2,1,0,0', opens: 'nobody', again: true, last: '0,0,0,0', red: '2,1,0,0' }), '…and one that ended when only the key was gone: the team stands as one whose key was taken back, opens nobody, and is deleted by the next press', ended['after the key']);
  const bad = await world(), bt = need(await press(bad), 'a team'), KF = path.join(bad.dir, A.STORE_FILE); await bad.tg.persisted(); fs.renameSync(KF, `${KF}-aside`); fs.mkdirSync(KF);   // (a read of it fails; it is read at a start)
  const next = await hub(bad.dir, { fresh: false }), h = await next.acts.drop(bt.team), l = await next.acts.look();
  ok(h.code === 'automation_unread' && next.tg.leadPlaceOf(bt.team) === bt.place && next.tg.leadOf(bt.team) === LEAD && !next.tg.teamOf(bt.place).making && l === null, 'the list of the keys cannot be read: the team stays whole, for a key nobody can see would keep its right; and the start\'s look judges nothing', { h, l });
}

console.log('⑧ the line a worker starts under');
{
  const opening = async (o, more = {}) => {
    const w = await world(o); w.put(U, { permissions: { defaultMode: 'acceptEdits' } }); w.put(S, { permissions: { allow: ['Bash(npm test:*)'] } }); fs.mkdirSync(path.join(w.proj, 'sub'));
    need(await press(w, {}, { folders: [w.proj], agents: ['claude', 'codex'] }), 'a team'); const run = (args = {}) => w.use('open', { cwd: w.proj, name: 'a job', ...args }), last = () => w.opens[w.opens.length - 1], out = { w, run, last }; Object.assign(out, more); return out; };
  const x = await opening(), first = await x.run(), mode = x.last().permission, codex = await x.run({ backend: 'codex' }), cm = x.last().permission, sub = await x.run({ cwd: path.join(x.w.proj, 'sub') });
  ok([first, codex, sub].every((r) => r.startsWith('ok')) && same([mode, cm], ['acceptEdits', 'default']) && !x.w.engine.list().keys.find((k) => k.team).limits.permissionModes.length, 'a worker is started in the mode of its line, by name, a folder below a picked one too; the key has no list of modes', { first, codex, sub, mode, cm });
  const steps = {}, n = x.w.opens.length, put = (f, b) => x.w.put(f, b), back = () => { put(U, { permissions: { defaultMode: 'acceptEdits' } }); put(S, { permissions: { allow: ['Bash(npm test:*)'] } }); };
  put(U, { permissions: { defaultMode: 'bypassPermissions' } }); steps['another mode in the person\'s own file'] = await x.run(); back(); put(S, { permissions: { allow: ['Bash(npm test:*)', 'Bash(curl:*)'] } }); steps['a pull brings a rule'] = await x.run(); steps['Codex beside it'] = (await x.run({ backend: 'codex' })).slice(0, 2); back();
  const own = put('proj/sub/.claude/settings.json', { permissions: { allow: ['Bash(rm:*)'] } }); steps['a folder below with a file of its own'] = await x.run({ cwd: path.join(x.w.proj, 'sub') }); steps['the picked one meanwhile'] = (await x.run()).slice(0, 2); fs.rmSync(own); fs.writeFileSync(path.join(x.w.at, S), '{'); steps['a torn file'] = await x.run(); back(); steps['an agent nobody ticked'] = await x.run({ backend: 'antigravity' }); steps['the mode named by the lead'] = await x.run({ permission: 'bypassPermissions' });
  ok(same(Object.values(steps), ['plan_moved', 'plan_moved', 'ok', 'folder_differs', 'ok', 'plan_unread', 'agent_not_allowed', 'permission_by_person']) && x.w.opens.length === n + 2 && !x.w.notices.length, 'what a worker may do there is not what the person confirmed any more: it is not started, by that name, and no card and no notice is filed; the others go on', steps);
  const told = await opening({ E: without(EF, 'if (!r.ok && keyId && (keyById(keyId) || {}).team && Object.values(A.LIMIT_CODES).includes(r.code)) r.callerMistake = true;', '', 'a-limit-is-told-to-the-person') }); await told.run({ backend: 'antigravity' });
  ok(same(told.w.notices, ['agent_not_allowed']), 'RED (a limit of the team\'s key is told as any key\'s): a notice for the person each time its lead asks for an agent the team has not', told.w.notices);
  const EL = '    if (k.team) { const l = await byLine(k, eff.backend, v.cwd); if (!l.ok) return { ...l, args }; judged = l.mode; }', y = await opening({ E: without(EF, EL, "    if (k.team) judged = 'acceptEdits';", 'the-line-of-the-press') }); y.w.put(S, { permissions: { allow: ['Bash(curl:*)'] } });
  ok((await y.run()).startsWith('ok'), 'RED (the line is asked at the press alone): the worker starts with a rule nobody confirmed');
  // brought back
  const again = async (h, facts) => { const id = h.w.opens[0].id; h.w.facts.set(id, { backend: 'claude', conversationId: id, cwd: h.w.proj, hostId: null, ranIn: 'acceptEdits', saved: null, builtIn: 'default', offered: () => true, ...facts }); const r = await h.w.engine.use({ caller: { conversationId: 'c-lead', sessionKey: LEAD, name: 'lead', live: true, groups: h.w.tg.memberIds({ sessionKey: LEAD }) }, verb: 'conversations.resume', args: { target: id } }); return r.ok ? `ok ${r.result.permission}` : r.code; };
  const r = { 'as it ran': await again(x, {}), 'it ran in another one last': await again(x, { ranIn: 'plan' }), 'a person picked one for its next start': await again(x, { saved: 'bypassPermissions' }), 'its record says nothing': await again(x, { ranIn: null }), 'on another machine': await again(x, { hostId: 'h-1' }), 'its folder is not known': await again(x, { cwd: null }), '…yet': await again(x, { cwd: null, folderLate: true }) };
  ok(same(Object.values(r), ['ok acceptEdits', 'ok acceptEdits', 'ok bypassPermissions', 'ok acceptEdits', 'plan_unread', 'plan_unread', 'store_unread']), 'brought back by its lead it runs in the mode of its line, or in the one a person picked for it (the hub saves such a pick); the mode it ran in last is no such word; where its folder is not known here only the person brings it back', r);
  x.w.put(S, { permissions: { allow: ['Bash(curl:*)'] } }); const m = [await again(x, {}), await again(x, { saved: 'plan' })]; back(); x.w.put(U, { permissions: { defaultMode: 'default' } }); need(await x.w.acts.renew(x.w.tg.teamsLedBy(LEAD)[0], { ...asRead(x.w.acts, x.w.tg.teamsLedBy(LEAD)[0]), folders: [x.w.proj], agents: ['claude', 'codex'], lines: (await x.w.acts.plan({ folders: [x.w.proj], agents: ['claude', 'codex'] })).lines }), 'confirmed'); m.push(await again(x, {}));
  ok(same(m, ['plan_moved', 'plan_moved', 'ok default']), 'a line that moved keeps it down too; and once the person has confirmed another mode, that is the one it comes back in', m);
  // the line changes twice: the mode it ran in is no person's hand (主开发 r16842 M1)
  const twice = async (o) => { const h = await opening(o), out = [], confirm = async (mode) => { h.w.put(U, { permissions: { defaultMode: mode } }); need(await h.w.acts.renew(h.w.tg.teamsLedBy(LEAD)[0], { ...asRead(h.w.acts, h.w.tg.teamsLedBy(LEAD)[0]), folders: [h.w.proj], agents: ['claude', 'codex'], lines: (await h.w.acts.plan({ folders: [h.w.proj], agents: ['claude', 'codex'] })).lines }), 'confirmed'); }; await h.run();
    await confirm('bypassPermissions'); out.push(await again(h, { ranIn: 'acceptEdits' })); await confirm('default'); out.push(await again(h, { ranIn: 'bypassPermissions' }), await again(h, { ranIn: 'bypassPermissions', saved: 'plan' })); return out; };
  const tw = await twice({}), twRed = await twice({ E: without(EF, "const pick = typeof saved === 'string' ? saved.trim() : ''", "const pick = String(saved || arguments[1].ranIn || '')", 'the-mode-it-ran-in-is-a-hand') });
  ok(same(tw, ['ok bypassPermissions', 'ok default', 'ok plan']), 'brought back under a line that was confirmed anew, and once more after the next one: each time in the mode of the line that stands; one a person picked for it stays', tw);
  ok(same(twRed, ['ok acceptEdits', 'ok bypassPermissions', 'ok plan']), 'RED (the mode it ran in is taken for a person\'s hand): it comes back in the mode the person has just taken back', twRed);
  // it waits its turn in the hub's line, and is judged again when that comes
  const waited = async (change, { CO: Ops = CO, RLine = RL, saved = null, mend = null, reader = false, asks = 1, ...o } = {}) => {
    const h = await opening(o), w = h.w, on = { saved, away: false, live: new Map() }; await h.run(); await h.run(); const [a, b] = w.opens.map((x) => x.id), T = w.tg.teamsLedBy(LEAD)[0], began = [], ends = [], said = [], told = [], met = {}, rests = []; let free = null, first = null, over = false; const held = new Promise((r) => { free = r; }), at = new Promise((r) => { first = r; });
    const facts = endedFacts(w);
    const line = RL.createResumeLine({ maxStarts: 1, againMs: 3, setTimer: (fn, ms) => { if (ms === 3) { rests.push(fn); return null; } const t = setTimeout(fn, ms); t.unref(); return t; }, log: (l) => said.push(l), start: RLine.startThrough({ reopen: async (s, by) => { began.push(`${s.sessionKey === `claude:${b}` ? 'the second' : 'the first'} in ${by.judged.permission}`); if (began.length === 1) { first(); await held; } return { ok: true, sessionId: 's-x' }; } }) });
    w.verbs['conversations.resume'] = resumeVerb(Ops, { w, facts, on, told, ...(reader ? { factsOf: hubFacts(RLine, w, on), agent: 'codex' } : {}), line: { submit: (x) => { const q = line.submit(x); ends.push(q.result); return q; } } });
    const one = w.use('resume', { target: a }); if (await Promise.race([at, one])) free(); const two = await w.use('resume', { target: b }); for (let i = 1; i < asks; i++) await w.use('resume', { target: b }); await change({ w, T, b, facts, h, on });
    const hear = (p) => p.then((r) => (r && r.rests ? hear(line.submit({ target: `claude:${b}` }).result) : r)), done = hear(ends[1]); done.then(() => { over = true; }); free();   // (its answer at a rest says so: the end is the last one)
   
    // (what rests is asked again when its time is up; the time is the suite's to say: once while nothing can be read yet, and once after)
    if (mend) { await until(() => over || rests.length); met.early = over; if (!over) { const { running, waiting } = line.state(); met.rests = [running, waiting]; const q = line.submit({ target: 'claude:c-other', payload: { judged: { permission: 'acceptEdits' } } }); met.passes = (await q.result).ok === true; rests.shift()(); await until(() => over || rests.length); met.still = !over; }
      met.told = said.filter((l) => /asked again/.test(l)).length; await mend({ w, T, b, facts, h, on }); if (rests.length) rests.shift()(); }
    const r = await done, r1 = await one; return { asked: [r1.slice(0, 2), two.slice(0, 2)], end: !r.ok ? r.code : r.already ? 'already' : 'started', began, told, ...(r.why ? { why: r.why } : {}), ...(mend ? { met } : {}) };
  };
  const confirmed = async ({ w, T }) => { w.put(U, { permissions: { defaultMode: 'default' } }); need(await w.acts.renew(T, { ...asRead(w.acts, T), folders: [w.proj], agents: ['claude', 'codex'], lines: (await w.acts.plan({ folders: [w.proj], agents: ['claude', 'codex'] })).lines }), 'confirmed'); };
  const CHANGES = { 'nothing': () => { }, 'its key is taken back': ({ w, T }) => { need(w.engine.revoke(w.acts.state(T).key.id), 'the revoke'); }, 'another leads': async ({ w, T }) => { need(await w.acts.lead(T, NEXT), 'another'); }, 'the team is put away': ({ w, T }) => { w.tg.update(T, { archived: true }); }, 'a rule comes': ({ w }) => { w.put(S, { permissions: { allow: ['Bash(curl:*)'] } }); },
    'another mode is confirmed': confirmed, 'a person takes it out': ({ w, T, b }) => { w.tg.unbind(T, `claude:${b}`, { by: 'person' }); }, 'a person has ended it since': ({ facts }) => { facts.endedBy = { kind: 'person' }; }, 'a person archived it': ({ on }) => { on.away = true; },
    'another leads while its settings are read': ({ w, T }) => { w.sight.reading = async () => { need(await w.acts.lead(T, NEXT), 'another'); }; } };
  const turn = {}; for (const [what, f] of Object.entries(CHANGES)) turn[what] = await waited(f);
  ok(Object.values(turn).every((x) => same(x.asked, ['ok', 'ok'])) && same(turn.nothing, { asked: ['ok', 'ok'], end: 'started', began: ['the first in acceptEdits', 'the second in acceptEdits'], told: [] }), 'two at once with room for one: both are taken, the second waits, and starts in its turn where nothing changed', turn.nothing);
  ok(same(Object.values(turn).slice(1).map((x) => x.end), ['key_revoked', 'team_key', 'team_resting', 'plan_moved', 'plan_moved', 'team_key_only', 'ended_by_person', 'archived', 'team_key']) && Object.values(turn).slice(1).every((x) => same(x.told, [`c-lead ${x.end}`])) && Object.values(turn).slice(1).every((x) => x.began.length === 1), 'what allowed it is asked again when its turn comes: the key taken back, another lead, the team put away, a rule or another mode since, a person who took it out, ended it or archived it, another lead named while its settings were read: it does not start, and its lead is told so once, by that name', turn);
  const lateLead = await waited(CHANGES['another leads while its settings are read'], { E: without(EF, 'return itsTeam() || (hasRested', 'return (hasRested', 'who-leads-is-asked-before-the-read') }); ok(lateLead.end === 'started', 'RED (who leads is asked before its settings are read, and not after): a lead that was taken back starts a worker', lateLead);
  const LF = 'src/server/resume-line.js', late = await waited(CHANGES['a rule comes'], { RLine: without(LF, "typeof x.yet === 'function' ? await x.yet() : null", 'null', 'asked-once') });
  ok(late.end === 'started' && late.began.length === 2, 'RED (asked at the call alone): it starts with a rule nobody confirmed', late);
  // what a person saved for its next start is read at the turn, not at the call
  const calmer = ({ on }) => { on.saved = 'plan'; }, OPF = 'src/server/conversation-ops.js', sv = await waited(calmer, { saved: 'bypassPermissions' }), svRed = await waited(calmer, { saved: 'bypassPermissions', CO: without(OPF, 'ranIn: ranIn(f), saved: s.saved, ...(rested ?', '...(rested ?', 'saved-as-it-was') });
  const svSays = await waited(calmer, { saved: 'bypassPermissions', E: without(EF, 'm.byHand || ran0.byHand ?', 'false ?', 'whatever-moved-was-confirmed') }), HAND = /^a person picked another permission mode for it by hand/;
  ok(HAND.test(sv.why) && /was confirmed anew while it waited/.test(turn['another mode is confirmed'].why) && !HAND.test(svSays.why), 'its lead is told which it was: a mode a person picked for it by hand, or a line that was confirmed anew. RED (one reason for both): it hears of a confirmation nobody made', { sv: sv.why, confirmed: turn['another mode is confirmed'].why, red: svSays.why });
  ok(sv.end === 'plan_moved' && sv.began.length === 1 && svRed.end === 'started' && svRed.began[1] === 'the second in bypassPermissions', 'a person who saved a calmer mode for it while it waited: it does not start in the one before (RED: judged by what was read at the call, it skips every question)', { sv, svRed });
  // …and where something could not be read at that instant, its asker was told «queued»: it rests in line, others pass it, and it starts once that can be read (主开发 r16842 C1)
  const REST = { 'its folder\'s settings': [({ w }) => { fs.writeFileSync(path.join(w.at, S), '{'); }, ({ w }) => { fs.rmSync(path.join(w.at, S)); }], 'the Task Groups': [({ w, on }) => { const tg = w.tg; on.was = tg._state; tg._state = { version: 1, tasks: {} }; tg._unread = { file: 'task-groups.json', code: 'EIO', why: 'EIO', at: Date.now() }; }, ({ w, on }) => { w.tg._unread = null; w.tg._state = on.was; }],
    'the list of the archived': [({ on }) => { on.away = null; }, ({ on }) => { on.away = false; }], 'which key was given to whom': [({ w }) => { w.sight.reads = false; w.engine.list(); }, ({ w }) => { w.sight.reads = true; }],
    'its kept record': [({ on }) => { on.gone = true; }, ({ on }) => { on.gone = false; }, { reader: true }], 'its wrapper\'s own file': [({ on }) => { on.torn = true; }, ({ on }) => { on.torn = false; }, { reader: true }], 'what a person saved for it': [({ on }) => { on.unsaved = true; }, ({ on }) => { on.unsaved = false; }] };
  const rests = {}; for (const [what, [tear, mend, more]] of Object.entries(REST)) rests[what] = await waited(tear, { mend, ...more });
  ok(Object.values(rests).every((x) => x.end === 'started' && x.began.length === 3 && x.began[2] === 'the second in acceptEdits' && same(x.met, { early: false, rests: [0, 1], passes: true, still: true, told: 1 })), 'where something could not be read at its turn it is not dropped: it rests in line, another start passes it, it is asked again and rests on, one line in the journal says so, and it starts once that can be read', rests);
  const [tear, mend] = REST['its folder\'s settings'], gone = await waited(tear, { mend, RLine: without(LF, '...(L.restsNow(no) ? { rests: true } : {})', '', 'dropped-in-the-journal') }), taken = await waited(tear, { mend: (x) => { mend(x); need(x.w.engine.revoke(x.w.acts.state(x.T).key.id), 'the revoke'); } });
  ok(gone.end === 'plan_unread' && gone.met.early === true && gone.began.length === 1, 'RED (it is not said that it may be asked again): the resume whose asker was told «queued» is gone, and only the journal says so', gone);
  ok(taken.end === 'key_revoked' && taken.began.length === 2, 'one that rests and has lost its right meanwhile ends then, by name', taken);
  const [noFile, fileBack, viaHub] = REST['its wrapper\'s own file'], [noKeys, keysBack] = REST['which key was given to whom'];
  // …nor does it start once more what has run since: a person resumed it from its window, and its lead has ended it again
  const OP2 = 'src/server/conversation-ops.js', both = (x) => { mend(x); x.facts.run = { id: 'sess-2', at: 9 }; }, ran = await waited(tear, { mend: both }), ranRed = await waited(tear, { mend: both, CO: without(OP2, 'if (rested && f && f.run && facts && !facts.unread && f.run.id !== (facts.run || {}).id) return {', 'if (false) return {', 'which-run-ended-is-not-asked') });
  ok(ran.end === 'not_ended' && ran.began.length === 2 && ranRed.end === 'started' && ranRed.began.length === 3, 'one that rested while its conversation was brought back by hand, and ended again, ends then, by name (RED: a minute later it is started again, and nobody asked for that)', { ran, ranRed });
  // THE PERSON BROUGHT IT BACK, AND IT RUNS (主开发 r17863): the hub has deleted the record of its end by then. That is «already», whether it only waited or rested, and nobody is told that it did not start
  const byHand = ({ on, b }) => { on.live.set('s-by-hand', { backend: 'claude', mode: 'chat', claudeSessionId: b, backendSessionId: b }); }, later = { mend: (x) => { mend(x); byHand(x); } }, comes = (x) => { x.on.comes = () => byHand(x); }, RUNS = 'const live = findSession(d.sessionKey); return live ?';
  const brought = { 'while it waited': await waited(byHand), 'while it rested': await waited(tear, later), 'while its record was read': await waited(comes) };
  ok(Object.values(brought).every((x) => x.end === 'already' && !x.told.length) && brought['while it waited'].began.length === 1 && brought['while it rested'].began.length === 2, 'a worker that a person brought back while its resume waited its turn, rested, or was being judged runs already: nothing is started, and its lead is told nothing', brought);
  const broughtRed = [await waited(byHand, { CO: without(OP2, RUNS, 'const live = rested && findSession(d.sessionKey); return live ?', 'who-runs-is-asked-behind-a-rest-alone') }), await waited(tear, { ...later, CO: without(OP2, RUNS, 'const live = null; return live ?', 'who-runs-is-not-asked') }), await waited(comes, { CO: without(OP2, 'return no && (runs() || no); };', 'return no; };', 'who-runs-is-asked-once') })];
  ok(broughtRed.every((x) => x.end === 'ended_by_person' && same(x.told, ['c-lead ended_by_person'])), 'RED, three copies (it is asked behind a rest alone; not at all; only before its record is read): its lead hears that nobody knows how it ended, and that it may open another one, while the worker runs', broughtRed);
  const lineRed = await waited(byHand, { RLine: without(LF, 'if (r.ok === true) return r; ', '', 'already-is-a-refusal') }); ok(lineRed.end !== 'already' && lineRed.told.length === 1, 'RED (the line takes «already» for a refusal): its lead is told that it did not start', lineRed);
  // ONCE AN ASKER, NOT ONCE AN ASK: the answer «queued» itself invites to ask again
  const thrice = await waited(CHANGES['a rule comes'], { asks: 3 }), thriceRed = await waited(CHANGES['a rule comes'], { asks: 3, CO: without(OP2, 'if (tells.get(slot) !== asked) return; ', '', 'each-ask-is-told') });
  ok(same(thrice.told, ['c-lead plan_moved']) && thriceRed.told.length === 3, 'a lead that asked three times for the same worker is told once that it did not start (RED: once for each ask)', { thrice: thrice.told, red: thriceRed.told });
  const away = async (Ops) => { const x = await waited(({ on }) => { on.torn = true; on.away = true; }, { mend: fileBack, ...viaHub, CO: Ops }); return [x.end, x.met.early]; }, aw = await away(CO), awRed = await away(without(OP2, "return unread && no.code !== 'archived' ? {", 'return unread ? {', 'an-archived-one-rests'));
  ok(same(aw, ['archived', true]) && awRed[1] === false, 'one a person archived ends by that name, whatever else could not be read (RED: it rests on, and is looked at each minute)', { aw, awRed });
  const none = await waited(({ on }) => { on.none = true; }, { mend: () => { }, ...viaHub }), nRed = await waited(noFile, { mend: fileBack, ...viaHub, RLine: without(LF, "if (e && e.code && e.code !== 'ENOENT') unread = true; ", '', 'unread-is-none') }), kRed = await waited(noKeys, { mend: keysBack, E: without(EF, "if (gone) return db.bad ? named('store_unread', unreadWords()) : gone;", 'if (gone) return gone;', 'keys-unread-is-a-failure') });
  ok(none.end === 'queue_unknown' && none.met.early === true && none.began.length === 1, 'a wrapper\'s file that is not there is an answer: what nobody can tell of its queue refuses it then, by name', none);
  ok(nRed.end === 'queue_unknown' && nRed.met.early === true && kRed.end === 'failed' && kRed.met.early === true, 'RED (one that cannot be read is taken for none) and RED (the keys that cannot be read are a failure): the resume whose asker was told «queued» is gone', { nRed, kRed });
  const z = await opening({ E: without(EF, 'const m = k.team ? await lineAgain(k, facts) : await reopenMode(k, facts), offered', 'const m = await reopenMode(k, facts), offered', 'by-the-list') }); await z.run();
  ok(await again(z, {}) === 'permission_not_allowed', 'RED (judged by the key\'s list of modes, which a team has not): no worker ever comes back');
}

console.log('⑧b a worker that comes back without its team\'s key: a wake, a person\'s reply in For you');
{
  const IRF = 'src/server/inbox-reopen.js', IR = require('../' + IRF), LIVE = 'bypassPermissions', wide = { permission: LIVE, extraArgs: '--dangerously-skip-permissions' }, RUN = { restartOf: 'sess-1', restartAt: 7, accountJudged: true };
  /** a team with one worker under the line «acceptEdits», and the hub's one road that starts an ended conversation again; the instance's own setting skips every question */
  const down = async ({ Road = IR, ask = (w) => w.engine.teamStart, seenOn = null, ...o } = {}) => {
    const w = await world(o), us = { sessionConfigs: {} }, starts = [], said = [], lines = async (mode) => { w.put(U, { permissions: { defaultMode: mode } }); return (await w.acts.plan(w.picks)).lines; };
    w.put(U, { permissions: { defaultMode: 'acceptEdits' } }); need(await press(w), 'a team'); await w.use('open', { cwd: w.proj, name: 'a job' }); const id = w.opens[0].id, T = w.tg.teamsLedBy(LEAD)[0], key = `claude:${id}`, meta = { backend: 'claude', backendSessionId: id, permissionMode: 'acceptEdits', cwd: w.proj, mode: 'chat', webuiSessionId: 'sess-1', createdAt: 7 };
    const road = Road.create({ getOpenConversation: () => async (data, by, { ws }) => { const no = seenOn ? require('../src/team-line.js').elsewhere(ws, seenOn) : null; if (no) { ws.send(JSON.stringify({ type: 'error', ...no })); return; } starts.push({ mode: data.permissionMode || null, args: data.extraArgs || null, states: data.restartOf ? data.restartOf.states.join() : null, byKey: ws._byKey === true }); ws.send(JSON.stringify({ type: 'created', sessionId: `s-again-${starts.length}`, name: 'a job' })); }, activeSessions: new Map(), discover: async () => ({ cwd: w.proj }), readUserState: () => us, defaultsFor: () => wide, teamStart: ask(w), keptOf: async () => ({ meta }), log: (l) => said.push(l) });
    /** one start → 'mode, arguments, what it states, whose' | the refusal's code */
    const again = async (item = {}, by = null) => { const n = starts.length, r = await road.reopen({ sessionKey: key, cwd: w.proj, ...item }, { by }), s = starts[n]; out.last = r; return s ? [s.mode, s.args, s.states, s.byKey ? 'a key\'s run' : 'nobody\'s'].map(String).join(' · ') : r.code; };
    const confirm = async (mode) => { const l = await lines(mode); need(await w.acts.renew(T, { ...asRead(w.acts, T), ...w.picks, lines: l }), 'confirmed'); }, out = { w, us, id, T, key, meta, road, again, confirm, starts, said, last: null }; return out;
  };
  const x = await down(), reply = await x.again({}, 'someone'), wake = await x.again(RUN, 'vibespace'), pool = await x.again({ restartOf: 'sess-1', pool: 'p-1' }, 'pool-restart');
  ok(reply === 'acceptEdits · null · null · a key\'s run' && wake === 'acceptEdits · null · account,permission · a key\'s run', 'a person\'s reply and a wake start it in the mode of its line, by name, with none of the instance\'s arguments, and it stays a key\'s run', { reply, wake });
  ok(pool === `null · ${wide.extraArgs} ·  · nobody's`, 'the pool\'s move goes on with what that run had: the create reads that itself (test-restart-kept-run)', pool);
  const red = await down({ ask: () => null });
  ok(await red.again({}, 'someone') === `${LIVE} · ${wide.extraArgs} · null · nobody's`, 'RED (nobody asks whether it is a worker): the reply starts it as the instance is set, and it skips every question', red.starts);
  // a mode a person picked for it stays, and one the team let go is like any other
  x.us.sessionConfigs[x.key] = { permission: 'plan' }; const saved = await x.again(RUN, 'vibespace'); delete x.us.sessionConfigs[x.key]; x.meta.permissionMode = 'plan'; const ran = await x.again(RUN, 'vibespace'); x.meta.permissionMode = 'acceptEdits';
  ok(saved.startsWith('plan · null ') && ran.startsWith('acceptEdits · null '), 'a mode a person picked for it (the hub saves such a pick) is theirs and stays; the mode it ran in last is nobody\'s word, and it comes back in its line\'s', { saved, ran });
  // the line moved: down it stays, by name; the person is told what they can do
  x.w.put(S, { permissions: { allow: ['Bash(curl:*)'] } }); const n = x.starts.length, moved = [await x.again({}, 'someone'), await x.again(RUN, 'vibespace')], told = x.last; fs.rmSync(path.join(x.w.at, S));
  fs.writeFileSync(path.join(x.w.at, S), '{'); const torn = await x.again({}, 'someone'), told2 = x.last; fs.rmSync(path.join(x.w.at, S));
  ok(same(moved, ['plan_moved', 'plan_moved']) && torn === 'plan_unread' && x.starts.length === n && /is no longer what you confirmed/.test(told.i18n.key) && /could not be read/.test(told2.i18n.key) && /not what the person confirmed/.test(told.why), 'what it may do there is not what the person confirmed, or cannot be read: neither a wake nor a reply starts it', { moved, torn, told });
  // the line changes twice, and each start is in the mode of the line that stands (主开发 r16842 M1)
  const twice = async (o) => { const h = await down(o), out = []; for (const mode of ['default', LIVE]) { await h.confirm(mode); out.push((await h.again(mode === LIVE ? {} : RUN, mode === LIVE ? 'someone' : 'vibespace')).split(' · ')[0]); h.meta.permissionMode = out[out.length - 1]; } return out; };
  const tw = await twice({}), twRed = await twice({ Road: without(IRF, 'saved: (saved && saved.permission) || null, ofTeam:', 'saved: (saved && saved.permission) || (kept && kept.permissionMode) || null, ofTeam:', 'the-mode-it-ran-in-is-a-hand') });
  ok(same(tw, ['default', LIVE]) && same(twRed, ['acceptEdits', 'acceptEdits']), 'a wake and a reply under a line that was confirmed anew, and once more: each in the mode of the line that stands (RED, the mode it ran in is held for a person\'s hand: it stays in the first one)', { tw, twRed });
  // Claude Code has two words for one mode: «manual», picked by a person, is the one it is started in as «default»
  const manual = async (o) => { const h = await down(o); h.us.sessionConfigs[h.key] = { permission: 'manual' }; return (await h.again({}, 'someone')).split(' · ')[0]; };
  const mn = await manual({}), mnRed = await manual({ Road: without(IRF, 'builtInAlso: own.permissionBuiltInAlso || null,', '', 'two-words-two-modes') });
  ok(mn === 'default' && mnRed === 'manual', 'the program\'s other word for a mode is that mode (RED: it is started in a word of its own)', { mn, mnRed });
  // the hub's list of keys cannot be read, and this hub never read it: the conversation's own record says that a team's key opened it (主开发 r16842 C1)
  const blind = async (openedMode, o = {}) => { let judge = null; const h = await down({ ...o, ask: (w) => { judge = w.engine; return (...a) => judge.teamStart(...a); } }), KF = path.join(h.w.dir, A.STORE_FILE); h.meta.openedMode = openedMode; await h.w.tg.persisted(); fs.renameSync(KF, `${KF}-aside`); fs.mkdirSync(KF); judge = (await hub(h.w.dir, { fresh: false })).engine; return (await h.again({}, 'someone')).split(' · ')[0]; };
  const MARK = { named: '', is: null, ofTeam: true }, bl = [await blind(MARK), await blind({ named: '', is: null })], blRed = await blind(MARK, { Road: without(IRF, ", ofTeam: !!kept && require('./resume-line.js').keptFacts({ meta: kept }).ofTeam }", ' }', 'its-record-is-not-asked') });
  ok(same(bl, ['not_ready', LIVE]) && blRed === LIVE, 'one whose record says so waits until it is known what it may do; every other conversation starts as ever, whatever the list of keys says (RED, the record is not asked: a worker starts as the instance is set, and skips every question)', { bl, blRed });
  // not known is not «no worker»
  const held = async (o) => { const h = await down(o), tg = h.w.tg, was = tg._state; tg._state = { version: 1, tasks: {} }; tg._unread = { file: 'task-groups.json', code: 'EIO', why: 'EIO', at: Date.now() }; const r = await h.again({}, 'someone'), i = h.last.i18n; tg._unread = null; tg._state = was; return [r, i ? /Try again in a moment/.test(i.key) : null, (await h.again({}, 'someone')).split(' · ')[0]]; };
  const hn = await held({}), hr = await held({ E: without(EF, '    if (held) return named(PLACES_UNKNOWN, held);\n', '', 'held-is-no-worker') });
  ok(same(hn, ['not_ready', true, 'acceptEdits']) && hr[0].startsWith(LIVE), 'while the Task Groups cannot be read it is not started, and at once when they are (RED: held as nobody\'s worker, it skips every question)', { hn, hr });
  // …nor does what could not be read say that the line moved: whoever answers so, the person hears «try again in a moment» (主开发 r16921 (3))
  const unsaid = async (Road) => { const h = await down({ Road, ask: () => async () => ({ ok: false, code: 'store_unread', why: 'not read' }) }); return [await h.again({}, 'someone'), /Try again in a moment/.test(h.last.i18n.key)]; }, un = await unsaid(IR), unRed = await unsaid(without(IRF, " || code === 'store_unread' ? 'soon'", " ? 'soon'", 'unread-is-moved'));
  ok(same(un, ['store_unread', true]) && same(unRed, ['store_unread', false]), 'a store that could not be read is told as such (RED: the person hears that the line is no longer what they confirmed)', { un, unRed });
  x.w.tg.unbind(x.T, x.key, { by: 'person' }); const out = await x.again({}, 'someone'), other = await (async () => { const w = await world(); return w.engine.teamStart('c-any', { cwd: w.proj }); })();
  ok(out === `${LIVE} · ${wide.extraArgs} · null · nobody's` && other === null, 'one that a person took out of the team, and any conversation where no team stands, starts as ever', { out, other });
  // it was last seen on a paired machine: its line was read here, so nothing starts and nothing is attached there, whoever asks (src/team-line.js elsewhere; its place in the create: test-session-spawn-line)
  const there = async (Road = IR) => { const h = await down({ Road, seenOn: 'box-9' }), r = [await h.again(RUN, 'system:deliveries'), await h.again({}, 'someone')], said = h.last; h.w.tg.unbind(h.T, h.key, { by: 'person' }); return { r, said, starts: h.starts.length, free: (await h.again({}, 'someone')).split(' · ')[0] }; };
  const th = await there(), thR = await there(without(IRF, '...(lineHere ? { _lineHere: true } : {}), ', '', 'nobody-says-where-it-was-read'));
  ok(same(th.r, ['plan_unread', 'plan_unread']) && !th.starts && /could not be read/.test(th.said.i18n.key) && /box-9/.test(th.said.why) && th.free === LIVE, 'a worker last seen on a paired machine: neither a wake nor a person\'s reply starts it there, for its line was read here, and the person is told so; one of no team goes on there as ever', th);
  ok(same(thR.r, ['acceptEdits · null · account,permission · a key\'s run', 'acceptEdits · null · null · a key\'s run']), 'RED (the start does not say where its line was read): it runs on the other machine under a line nobody read there', thR.r);
  // …its lead's own resume there: through the verb, the line and the road, each the hub's own. What stops it inside the start is told to the lead by its name, and to nobody else
  const led = async ({ CO: Ops = CO, Road = IR } = {}) => { const h = await down({ Road, seenOn: 'box-9' }), line = RL.createResumeLine({ log() { }, start: RL.startThrough(h.road) }); h.w.verbs['conversations.resume'] = resumeVerb(Ops, { line, w: h.w, facts: endedFacts(h.w) }); return [(await h.w.use('resume', { target: h.id })).slice(0, 13), h.starts.length, h.w.notices]; };
  const OF = 'src/server/conversation-ops.js', le = await led(), leHere = await led({ CO: without(OF, '...(ctx.team ? { here: true } : {})', '', 'where-its-line-was-read-is-not-said') }), leTold = await led({ CO: without(OF, "...require('../team-key.js').TEAM_CODES, ", '', 'a-line-is-a-failure') });
  ok(same(le, ['plan_unread', 0, []]) && leHere[0].startsWith('ok') && leHere[1] === 1 && same(leTold, ['resume_failed', 0, ['resume_failed']]), 'a lead\'s own resume of a worker last seen on a paired machine: nothing starts, the lead is told by the name of the line and the person gets no notice (RED, the start does not say where the line was read: it runs there. RED, the line\'s names are not known to the verb: a general failure, and a notice)', { le, leHere, leTold });
  // …and whoever joins a start that is being judged hears its end by the name it has: a line's word, a limit's, or that it rests now
  const joined = async (Ops) => { const w = await world(), out = []; for (const a of [{ code: 'plan_moved' }, { code: 'running_full' }, { code: 'store_unread', rests: true }, { code: 'cwd_gone' }]) { const v = resumeVerb(Ops, { w, facts: endedFacts(w), line: { submit: () => ({ ok: true, position: 0, joined: true, result: Promise.resolve({ ok: false, why: 'a stand-in', ...a }) }) } });
    out.push((await v({ target: 'c-x' }, { keyId: 'ak-1', reach: () => ({ ok: true }), reopenMode: async () => ({ ok: true, mode: 'default' }) })).code); } return out.join(); };
  const jn = await joined(CO), jLimit = await joined(without(OF, ", ...Object.values(require('../automation-keys.js').LIMIT_CODES)]", ']', 'a-limit-is-a-failure')), jRest = await joined(without(OF, 'if (r && r.rests) return {', 'if (false) return {', 'a-rest-is-a-failure'));
  ok(jn === 'plan_moved,running_full,store_unread,resume_failed' && jLimit === 'plan_moved,resume_failed,store_unread,resume_failed' && jRest === 'plan_moved,running_full,resume_failed,resume_failed', 'who joins a start whose turn has just come hears its end by its name (RED, a limit\'s names are not known to the verb; RED, nor that it rests: a general failure)', { jn, jLimit, jRest });
  ok(text('server.js').includes("teamStart: (id, facts) => require('./src/server/conversation-ops.js').callOp('teamStart', id, facts) })") && text(WF.replace('team-wiring', 'mounts-plugins-wiring')).includes('teamStart: (id, facts) => automation.teamStart(id, facts), '), 'the hub hands that road the engine\'s judge (that a wake it cannot judge now stays owed: test-automation-key-places ⑧)');
}

console.log('⑨ the doors');
{
  const called = [], teams = Object.fromEntries(['plan', 'make', 'renew', 'lead', 'words', 'drop', 'state'].map((f) => [f, (...a) => { called.push([f, ...a]); return f === 'drop' ? { ok: false, code: 'TASK_GROUPS_UNREAD', why: 'held' } : f === 'make' ? { ok: false, code: 'not_on_disk', why: 'full' } : { ok: true, f }; }]));
  const mount = (R) => { const routes = {}; R.registerTeamRoutes(Object.fromEntries(['get', 'post', 'delete'].map((m) => [m, (p, h) => { routes[`${m.toUpperCase()} ${p}`] = h; }])), { teams, who: () => 'someone' }); return routes; }, R = require('../' + RF), routes = mount(R);
  const PAGE = { host: 'hub.test', origin: 'http://hub.test', 'sec-fetch-site': 'same-origin' }, go = (r, headers, body = {}) => new Promise((done) => { let code = 200; const res = { set() { }, status: (c) => { code = c; return res; }, json: (o) => done({ code, o }) }; r({ headers, params: { id: 'T-1' }, body, query: {} }, res); });
  const BODY = { 'POST /api/teams/:id/lead': { lead: null, out: true }, 'POST /api/teams/:id/words': { words: 'x' } }, names = Object.keys(routes), ask = async (rs, headers) => { const out = []; for (const n of names) out.push((await go(rs[n], headers, BODY[n] || {})).code); return out; };
  const bearer = await ask(routes, { ...PAGE, authorization: 'Bearer vsst_agent' }), job = await ask(routes, { ...PAGE, authorization: 'Bearer jbt_x' }), far = await ask(routes, { host: 'hub.test', origin: 'http://evil.test', 'sec-fetch-site': 'cross-site' });
  ok(names.length === 7 && [bearer, job, far].every((l) => l.every((c) => c === 403)) && !called.length, 'seven doors: an agent\'s token, a job\'s, and another site\'s page are refused at each, and nothing is asked of the team', { names, bearer });
  const page = await ask(routes, PAGE);
  ok(same(page, [200, 503, 200, 200, 200, 200, 503]) && same(called.map((c) => c[0]), ['plan', 'make', 'state', 'renew', 'lead', 'words', 'drop']) && same(called[4], ['lead', 'T-1', null, { out: true }]) && called[1][2].by === 'user:someone', 'the person\'s own page passes, each door asks its act, who pressed is written, and a refusal has its status', { page, called });
  const odd = [(await go(routes['POST /api/teams/:id/lead'], PAGE, {})).code, (await go(routes['POST /api/teams/:id/words'], PAGE, {})).code];
  ok(same(odd, [400, 400]), 'nobody said is not «nobody leads»: a press without a word changes nothing', odd);
  const red = mount(without(RF, 'if (!v.ok) return res.status(403)', 'if (false) return res.status(403)', 'anybody')); called.length = 0;
  ok((await ask(red, { ...PAGE, authorization: 'Bearer vsst_agent' })).includes(200) && called.length === 7, 'RED (the person is not asked for): an agent makes itself a team and leads it');
}

console.log('⑩ the hub\'s half');
{
  const W = require('../' + WF), sessions = new Map([['s1', { backend: 'claude', claudeSessionId: 'c-lead', backendSessionId: 'c-lead', mode: 'chat', cwd: '/tmp' }], ['s2', { backend: 'codex', mode: 'terminal' }], ['s3', { backend: 'claude', claudeSessionId: 'c-far', backendSessionId: 'c-far', mode: 'chat', host: 'h-1' }]]), routes = {};
  const w = await world(), app = { locals: { safeFs: pool }, ...Object.fromEntries(['get', 'post', 'delete'].map((m) => [m, (p, h) => { routes[`${m} ${p}`] = h; }])) }, cfg = { codexSandboxAsked: null };
  const lines = W.linesOver({ app, adapterRegistry: { get: (id) => (id === 'codex' ? { config: cfg } : null) } }), one = async () => { const l = await lines.lineOf('codex', w.proj); return l.how === 'given' ? 'given' : l.why; };
  const s = [await one()]; let done = null; cfg.codexSandboxAsked = new Promise((r) => { done = r; }); const waits = one(); cfg.codexSandboxAnswer = true; done(); s.push(await waits); cfg.codexSandboxAnswer = false; s.push(await one()); cfg.codexSandboxAnswer = null; s.push(await one());
  ok(same(s, ['sandbox_unknown', 'given', 'no_sandbox', 'sandbox_unknown']), 'what the check of Codex\'s sandbox answered is waited for: a yes alone offers Codex', s);
  let looked = null; const firsts = [], teams = W.mount({ app, getTasks: () => w.tg, engine: w.engine, lines, activeSessions: sessions, sessionStatusKey: (x, id) => (x.claudeSessionId ? `${x.backend}:${x.claudeSessionId}` : `webui:${id}`), groupsRead: () => ({ ids: [], unreadable: false }), defaultsOf: () => ({ accountId: 'acc-1', model: 'opus' }), first: (fn) => { firsts.push(fn); }, who: () => null, log: (m) => { looked = m; } });
  const p = await teams.plan({ ...w.picks, lead: LEAD }), who = []; for (const lead of [LEAD, 'webui:s2', 'claude:c-far', 'claude:c-none']) { const r = await teams.make({ title: 'x', lead, ...w.picks, lines: [] }); who.push(r.code); }
  ok(p.ticked === 'claude' && same(p.key.limits.accounts, ['acc-1']) && same(p.key.limits.models, ['opus']) && same(who, ['plan_unseen', 'cannot_lead', 'cannot_lead', 'cannot_lead']) && Object.keys(routes).length === 7, 'the running conversations, the accounts and models of an opening, and the seven doors are handed over', { p: p.ticked, limits: p.key.limits, who });
  ok(firsts.length === 1 && await firsts[0]() === 0 && looked === null, 'and the start\'s look waits for the member lists');
  // a fork that waits for its first message still shows its source's id: a press on the source, which has ended, is none on the fork
  const forks = new Map([['s4', { backend: 'claude', claudeSessionId: 'c-src', backendSessionId: 'c-src', mode: 'chat', _forkRequested: true, _forkSourceId: 'c-src' }]]);
  const forked = async (Mod) => (await Mod.mount({ app: { ...app, get() { }, post() { }, delete() { } }, getTasks: () => w.tg, engine: w.engine, lines, activeSessions: forks, sessionStatusKey: (x) => `${x.backend}:${x.claudeSessionId}`, groupsRead: () => ({ ids: [], unreadable: false }), defaultsOf: () => ({}), first: () => { }, who: () => null, log: () => { } }).make({ title: 'x', lead: 'claude:c-src', ...w.picks, lines: [] })).code;
  const fw = [await forked(W), await forked(without(WF, 'memberNameOf(s, id, sessionStatusKey) !== key', 'sessionStatusKey(s, id) !== key', 'by-the-id-it-shows'))];
  ok(same(fw, ['cannot_lead', 'plan_unseen']), 'an ended conversation is not taken to run because a fork of it waits. RED (known by the id it shows): it could be made the lead', fw);
  // another list it needs is held unread at that moment: it is asked again, until it has been
  const again = async (Mod) => { const x = await world(), T = x.tg.create({ title: 'Half made' }).id; x.tg.makeLeadPlace(T, { making: true }); const was = x.tg._state; x.tg._state = { version: 1, tasks: {} }; x.tg._unread = { file: 'task-groups.json', code: 'EIO', why: 'EIO', at: Date.now() };
    const later = [], lines2 = [], f = []; Mod.mount({ app, getTasks: () => x.tg, engine: x.engine, lines, activeSessions: sessions, sessionStatusKey: () => '', groupsRead: () => ({ ids: [], unreadable: false }), defaultsOf: () => ({}), first: (fn) => { f.push(fn); }, who: () => null, log: (m) => { lines2.push(m); }, after: (fn, ms) => { later.push([fn, ms]); } });
    const got = [await f[0]()]; if (later[0]) got.push(await later[0][0]()); x.tg._unread = null; x.tg._state = was; if (later[1]) got.push(await later[1][0]()); return { got, waits: later.map((l) => l[1]), lines: lines2.length, left: x.stands().groups }; };
  const fails = async (Mod) => { const x = await world(), f = [], later = []; let n = 0; const E1 = new Proxy(x.engine, { get: (o, k) => (k === 'teamKeys' ? () => { if (!n++) throw new Error('a list that is not there yet'); return o.teamKeys(); } : o[k]) });
    Mod.mount({ app, getTasks: () => x.tg, engine: E1, lines, activeSessions: sessions, sessionStatusKey: () => '', groupsRead: () => ({ ids: [], unreadable: false }), defaultsOf: () => ({}), first: (fn) => { f.push(fn); }, who: () => null, log: () => { }, after: (fn) => { later.push(fn); } }); await f[0](); return later.length ? await later[0]() : 'never again'; };
  const fl = [await fails(W), await fails(without(WF, "typeof n === 'number'", 'n !== null', 'any-answer'))]; ok(same(fl, [0, 'never again']), 'a look that failed is made again (RED: its refusal is taken for the look)', fl);
  const g = await again(W), gRed = await again(without(WF, "    after(() => look(tries + 1), require('../store-read.js').retryDelay(tries + 1)); return null;", '    return null;', 'looked-once'));
  ok(same(g.got, [null, null, 1]) && same(g.waits, [30000, 60000]) && g.lines === 2 && g.left === 0, 'a start whose look met a list held unread looks again on the stores\' own ladder, says so once, and then takes the half-made team away', g);
  ok(same(gRed.got, [null]) && gRed.left === 2, 'RED (looked once): what a hub that ended left half made stays until one more start', gRed);
}
await pool.close();
report();
