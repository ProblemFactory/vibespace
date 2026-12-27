#!/usr/bin/env node
// test-vault-policy-stands — A YES OF THE VAULT'S POLICY JUDGE HOLDS FOR WHAT STANDS WHEN IT COMES (row B-1a36, 主开发 r17899, lane bl-scratch).
// A run whose every entry carries the owner's policy may be asked of the judge in place of its card (src/server/vault-run-door.js, off by default). The judge is away for seconds. Whatever a person
// changes meanwhile is asked again in ONE question, `policyStands`: before the facts are sent and once more before a yes is taken. No longer so: the run goes on as if nobody had judged.
// THE RIG: the ONE world of the run door's suites (scripts/vault-run-world.mjs: a real vault, the real For-you store, the real door on a cluster, a `curl` of its own). The judge is the suite's, and it
// keeps the engine's order: it books, asks `stands`, sends, answers; the leg speaks in one of the two waits. The engine's own half is scripts/test-decision-journal.mjs ④. No vendor call.
//   ① nothing changed · ② each change, said before the send and said before the answer: the switch off, other words, no words, a Revoke of that shape, the entry off, the entry gone, the vault locked, locked
//   and opened again · ③ a NO about words that no longer stand is not told · ④ the hour's slot of a run a lock cut short, and a count that could not be saved · ⑤ what the hub hands the engine
//   ⑥ the two waits left after the yes, the scrubber's start and a sealed file's read: asked again behind each, for a run the judge let through and for that one alone (主开发 r17929)
//   ⑦ the wait before a remembered approval, a sealed program's hash
//   A RED CONTROL stands beside each part of the question, by a changed copy of the door.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { anchored } from './scratch.mjs';   // FIRST after node's own (§113)
import { checker } from './lib/check.mjs';
import { REPO, R, DOOR, M, PW, BIN, GHBIN, CURL, NODE, FILESHOW, ROWS, SUITE_ENV, copiesCensus, doorCopy, world, runAnswered } from './vault-run-world.mjs';

const { ok, report } = checker();
const DM = R('src/decision-model.js');
const ID = 'mounts:m1#secretKey', REF = 'vault://mounts/m1/secretKey', WORDS = 'only status calls to api.example.test';
const FILE = 'keyfile:0a0b0c0d0e', ID2 = 'app-secrets:app1#item.0.1', REF2 = 'vault://app-secrets/app1/item.0.1', GH = path.join(GHBIN, 'gh');
ROWS.secrets.push({ entry: FILE, field: 'file', label: 'a key of the owner', bytes: 200 });
const HOST = (what) => `https://api.example.test/${what}`;
// what a leg runs: a value in the environment · two of them · a sealed file (its read is a wait of its own) · a program that is sealed (its hash is one)
const KINDS = {
  env: { ids: [ID], cmd: (what) => ['--env', `T=${REF}`, '--', CURL, HOST(what)] },
  two: { ids: [ID, ID2], cmd: (what) => ['--env', `T=${REF}`, '--env', `U=${REF2}`, '--', CURL, HOST(what)] },
  file: { ids: [`secrets:${FILE}#file`], cmd: (what) => ['--file', `K=vault://secrets/${FILE}/file`, '--', NODE, FILESHOW, '$VAULT_FILE{K}', what] },
  tool: { ids: [ID], cmd: () => ['--env', `GH_TOKEN=${REF}`, '--', GH, 'issue', 'list'] },
};
const QUIET = 10007;   // the scrubber's own bound here, a figure nobody else sets: the first timer of it is a scrubber that starts
const breath = () => new Promise((r) => setImmediate(r));

/** a door with a policy on each entry of `kind` and a judge that says `p`; `D.say` is spoken in the wait `D.when` ('send' | 'answer' | 'start' | 'read' | 'hash').
 *  `once`: the entry's switch is off, one run of it was allowed on a request · `clock`: the door's clock stands still */
async function desk(doorMod = DOOR, { p = 0.95, kind = 'env', once = false, clock = false } = {}) {
  const K = KINDS[kind], at0 = Date.now(), D = { on: true, when: null, say: null, sent: 0, p, id: K.ids[K.ids.length - 1], cmd: K.cmd, started: 0, scrubbers: 0, opened: 0 };
  const sayNow = (when) => { if (D.when !== when || !D.say) return null; const say = D.say; D.say = null; return say(D); };
  const speak = async (when) => { await breath(); await sayNow(when); };
  const policyJudge = async (parts, o) => {
    await speak('send');
    if (typeof o.stands === 'function' && !o.stands()) return { ok: false, why: DM.RECORD_GONE };
    D.sent++;
    await speak('answer');
    return { ok: true, answers: [{ name: 'within_policy', probability: D.p }] };
  };
  D.w = await world({ instance: 'cluster', doorMod, doorExtra: { policyJudge, policyOn: () => D.on, scrubSilenceMs: QUIET, spawnImpl: (...a) => { D.started++; return spawn(...a); },
    timers: { set: (fn, ms) => { if (ms === QUIET) { D.scrubbers++; sayNow('start'); } return setTimeout(fn, ms); }, clear: (h) => clearTimeout(h) },
    ...(clock ? { now: () => at0 } : {}), ...(kind === 'tool' ? { toolSealed: () => true, toolDigest: async () => { await speak('hash'); return 'ab'.repeat(32); }, agentEnv: () => ({ ...SUITE_ENV, PATH: `${GHBIN}:${SUITE_ENV.PATH}` }) } : {}) } });
  const formed = (r, what) => { if (!r || !r.ok) throw new Error(`NOT FORMED: ${what}: ${(r && r.code) || r}`); };
  if (kind === 'file') { formed(await D.w.vault.filePut(FILE, Buffer.from('a line of the key that is long enough\n'.repeat(5)), { filename: 'deploy.key', prov: 'uploaded', label: 'a key of the owner' }), 'the file'); const open = D.w.vault.fileOpen; D.w.vault.fileOpen = async (...a) => { D.opened++; await speak('read'); return open.apply(D.w.vault, a); }; }
  for (const id of K.ids) { if (!once) formed(D.w.door.setRunnable({ id, on: true, reauthed: true }), 'the entry on'); formed(D.w.door.setPolicy({ id, text: WORDS, reauthed: true }), 'the policy'); }
  if (once) { const q = D.w.door.request({ caller: D.w.caller, entry: K.cmd('')[1].slice(2), purpose: 'one run of it' }); formed(q, 'the request'); D.ask = (D.w.userTodos.snapshot().open || []).find((i) => i.action && i.action.askId === q.askId); formed(D.w.door.answerRequest(q.askId, { answer: 'once', reauthed: true, person: true }), 'allowed once'); }
  D.store = () => JSON.parse(fs.readFileSync(path.join(D.w.dataDir, DOOR.STORE_FILE), 'utf8'));
  D.slots = () => Object.values(D.store().policyHours || {}).reduce((n, a) => n + a.length, 0);
  D.kept = () => Object.values(D.store().policyApproved || {}).reduce((n, a) => n + a.shapes.length, 0);
  D.told = () => (D.w.userTodos.snapshot().open || []).filter((i) => i.action && i.action.type === 'vault-policy-approved').length;
  return D;
}
/** one run, its card refused (or answered) if one comes. → what a person, and the agent, meet */
async function goes(D, what = 'a', answer = 'deny') {
  const was = { ...D }, slots0 = D.slots(), { r, card } = await runAnswered(D.w, D.cmd(what), { answer });
  return { by: r.ok ? r.by : r.code, card: !!card, judgeNamed: !!card && /policy judge/i.test(card.detail), sent: D.sent - was.sent, slots: D.slots() - slots0, kept: D.kept(), told: D.told(),
    started: D.started - was.started, scrubbers: D.scrubbers - was.scrubbers, opened: D.opened - was.opened, grants: D.w.door._grants.size, words: String(r.words || ''), detail: card ? card.detail : '' };
}
const met = (x) => `${x.by}${x.card ? ', a card' : ''}${x.judgeNamed ? ' that names the judge' : ''}`;
const told = (x) => `${met(x)}; sent ${x.sent}, slots ${x.slots}, remembered ${x.kept}, told ${x.told}`;

console.log('① nothing changed while the judge was away');
{
  const D = await desk(), a = await goes(D), b = await goes(D);
  ok(told(a) === 'policy; sent 1, slots 1, remembered 1, told 1', 'the judge\'s yes runs it, once asked; it is remembered and told in For you', told(a));
  ok(told(b) === 'policy; sent 0, slots 0, remembered 1, told 1', 'the very same command again: by what is remembered, the judge not asked', told(b));
}

console.log('② each thing a person can change meanwhile');
const EMPTY = 'sent 0, slots 0, remembered 0, told 0', ASKED = 'sent 1, slots 0, remembered 0, told 0';
const m1 = ROWS.mounts.find((x) => x.entry === 'm1');
// `say`: what is said · `meets`: what the run meets · `first`: what was before · `inFile`: the slots its file still shows
const CARD = 'ask_denied, a card';
const CHANGES = {
  'the switch off': { say: (D) => { D.on = false; }, meets: CARD },
  'other words': { say: (D) => { D.w.door.setPolicy({ id: D.id, text: 'only one other host', reauthed: true }); }, meets: CARD },
  'no words any more': { say: (D) => { D.w.door.setPolicy({ id: D.id, text: '' }); }, meets: CARD },
  // (the same shape was let through before: that is what a Revoke takes back)
  'a Revoke of that shape': { say: (D) => { D.w.door.revokeApprovals({ id: D.id }); }, meets: CARD, first: (D) => goes(D, 'before') },
  'the entry off': { say: (D) => { D.w.door.setRunnable({ id: D.id, on: false }); }, meets: 'entry_not_runnable' },
  'the entry gone': { say: () => { ROWS.mounts = ROWS.mounts.filter((x) => x !== m1); }, meets: 'entry_unknown' },
  // (its store cannot be written: the slot stays in the file, out of the count all the same: ④)
  'the vault locked': { say: (D) => { D.w.vault.lock(); }, meets: 'vault_locked', inFile: 1 },
  'the vault locked and opened again': { say: async (D) => { D.w.vault.lock(); await D.w.vault.unlock(PW); }, meets: 'vault_locked' },
};
const scene = async (name, when, doorMod = DOOR, more = {}) => {
  const C = CHANGES[name], D = await desk(doorMod, more);
  if (C.first) await C.first(D);
  D.when = when; D.say = C.say;
  try { return told(await goes(D, 'b')); } finally { if (!ROWS.mounts.includes(m1)) ROWS.mounts.unshift(m1); }
};
for (const [name, C] of Object.entries(CHANGES)) {
  const s = await scene(name, 'send'), a = await scene(name, 'answer');
  const says = (x) => C.meets + '; ' + x.replace('slots 0', 'slots ' + (C.inFile || 0));
  const goesOn = C.meets === CARD ? 'its card is drawn, with no word of a judge' : 'it is refused as it would be now: ' + C.meets;
  ok(s === says(EMPTY) && a === says(ASKED), name + ': said before the send, nothing leaves; said before the answer, the yes is not taken. The run goes on as if nobody had judged (' + goesOn + '); nothing is remembered or told, and the slot of the hour goes back', { send: s, answer: a });
}
const says0 = (x) => `${CARD}; ${x}`;
const SO = 'const so = stands();', RAN = 'policy; sent 1, slots 1, remembered 1, told 1';
const without = (from, to, tag) => doorCopy(from, to, tag);
const REDS = [
  ['the switch', 'the switch off', without('if (!policyOn() || refusesNow()) return false;', 'if (refusesNow()) return false;', 'stands-no-switch'), RAN],
  ['the words', 'other words', without('n.policies[r.id].text === pols[i]', 'true', 'stands-no-words'), RAN],
  ['the Revoke', 'a Revoke of that shape', without('|| revokedFor(n, caller, key)) return false;', ') return false;', 'stands-no-revoke'), RAN],
  ['the entry', 'the entry off', without('entries: entriesNow(sure()), granted, remembered: null', 'entries, granted, remembered: null', 'stands-no-entry'), RAN],
  ['the lock', 'the vault locked and opened again', without("state: lockGen !== lg0 ? 'locked' : vaultState(), plan: spec, shape, entries: entriesNow(sure())", "state: 'unlocked', plan: spec, shape, entries: entriesNow(sure())", 'stands-no-lock'), 'vault_locked; sent 1, slots 1, remembered 1, told 1'],
];
for (const [part, name, Mod, want] of REDS) { const x = await scene(name, 'answer', Mod); ok(x === want, 'CONTROL (a copy whose question leaves out ' + part + '): ' + name + ', said before the answer, and ' + (want === RAN ? 'the run gets its secret by the judge\'s yes' : 'a run that never was is remembered and told as approved') + ' — red', x); }
{ const Mod = doorCopy(SO, 'const so = true;', 'stands-asked-once'), x = [await scene('the switch off', 'answer', Mod), await scene('other words', 'answer', Mod)];
  ok(x.every((y) => y === 'use_not_granted; sent 1, slots 1, remembered 1, told 1'), 'CONTROL (a copy that takes the yes without asking once more): the switch is off, the words are others, and the run is remembered and told as approved, its card never drawn (⑥ holds it) — red', x); }
{ const Mod = doorCopy('memo: null, stands });', 'memo: null });', 'stands-not-handed'), x = await scene('the switch off', 'send', Mod);
  ok(x === `ask_denied, a card; ${ASKED}`, 'CONTROL (a copy that hands the engine no question): the run\'s facts leave after the switch was turned off — red', x); }

{ const x = await scene('other words', 'answer', DOOR, { kind: 'two' }), y = await scene('other words', 'answer', doorCopy('&& n.policies[r.id].text === pols[i]', '&& (i > 0 || n.policies[r.id].text === pols[i])', 'stands-first-entry'), { kind: 'two' });
  ok(x === says0(ASKED), 'a command with two entries, the words of the second changed before the answer: the yes is not taken', x);
  ok(y === 'policy; sent 1, slots 1, remembered 2, told 1', 'CONTROL (a copy that compares the first entry\'s words alone): it runs — red', y); }

console.log('③ a NO about words that no longer stand');
{
  const x = await scene('other words', 'answer', DOOR, { p: 0.2 }), D = await desk(DOOR, { p: 0.2 }), same = told(await goes(D)), red = await scene('other words', 'answer', doorCopy('if (!so) verdict = refusesNow() || verdict; else if (j.line)', 'if (j.line)', 'stands-old-no'), { p: 0.2 });
  ok(x === `ask_denied, a card; ${ASKED}` && same === `ask_denied, a card that names the judge; ${ASKED}`, 'the card says «did not find it inside your policy» of the policy that stands, and is silent where the words were changed meanwhile', { x, same });
  ok(red === `ask_denied, a card that names the judge; ${ASKED}`, 'CONTROL (a copy that says it all the same): the card speaks of a policy the person has just rewritten — red', red);
}

console.log('④ the hour\'s slot of a run a lock cut short');
{
  const after = async (Mod) => { const D = await desk(Mod); D.when = 'answer'; D.say = (d) => { d.w.vault.lock(); }; const cut = await goes(D, 'b'); D.when = null; await D.w.vault.unlock(PW); const next = await goes(D, 'c'); return `${cut.by}, then ${next.by}: ${D.slots()} booked`; };
  const x = await after(DOOR), r = await after(doorCopy('if (r && r.ok) hourPaid(hk); else { hourOwed.push({ hk, ts });', 'if (r && r.ok) hourPaid(hk); else if (false) { hourOwed.push({ hk, ts });', 'slot-lost-to-a-lock'));
  ok(x === 'vault_locked, then policy: 1 booked', 'a store that cannot be written just then gives the slot back all the same: the hour counts the next run alone', x);
  ok(r === 'vault_locked, then policy: 2 booked', 'CONTROL (a copy that gives it back only through the store): the run that never was stays in the hour\'s count — red', r);
  // the mark of what is owed goes with the first save that lands: two bookings of one and the same moment are two all the same
  const same = async (Mod) => { const D = await desk(Mod, { clock: true }); D.when = 'answer'; D.say = (d) => { d.w.vault.lock(); }; const cut = await goes(D, 'b'); await D.w.vault.unlock(PW); const by = []; for (const what of ['c', 'd']) by.push((await goes(D, what)).by); return `${cut.by}, then ${by.join(', ')}: ${D.slots()} booked`; };
  const y = await same(DOOR), z = await same(doorCopy('unwritten: true }; hourPaid(hk); return { ok: true, ts };', 'unwritten: true }; return { ok: true, ts };', 'slot-owed-for-good'));
  ok(y === 'vault_locked, then policy, policy: 2 booked', 'the two runs after it are both counted', y);
  ok(z === 'vault_locked, then policy, policy: 1 booked', 'CONTROL (a copy that keeps the mark after the save): it takes a later run out of the count — red', z);
  // a count that cannot be saved is no count reached
  const full = async (Mod) => { const D = await desk(Mod), real = fs.renameSync; fs.renameSync = (a, b) => { if (path.basename(String(b)) === DOOR.STORE_FILE) throw Object.assign(new Error('placed by the suite'), { code: 'ENOSPC' }); return real(a, b); }; try { return await goes(D); } finally { fs.renameSync = real; } };
  const n = await full(DOOR), o = await full(doorCopy('verdict = refusesNow() || verdict; else policyNotes.push(', 'verdict = refusesNow() || verdict; else if (false) policyNotes.push(', 'unwritten-in-no-words')), THIRTY = /already approved \d+ commands/, UNSAVED = /its count of the hour could not be saved/;
  ok(told(n) === `ask_denied, a card that names the judge; ${EMPTY}` && UNSAVED.test(n.detail) && !THIRTY.test(n.detail), 'the store cannot be written: the judge is not asked, and the card says that the count could not be saved', { n: told(n), detail: n.detail.slice(-300) });
  ok(o.by === n.by && !THIRTY.test(o.detail) && !UNSAVED.test(o.detail), 'CONTROL (a copy without words for it): the card asks and does not say why the judge did not — red', o.detail.slice(-300));
}

console.log('⑤ what the hub hands the engine');
{
  const line = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8').split('\n').filter((l) => l.startsWith('  policyJudge: '));
  const judged = [], hands = (l) => { judged.length = 0; const w = new Function('decisionEngine', 'require', `return { ${l.replace(/\/\/ round 3[\s\S]*$/, '')} };`)({ judge: (...a) => { judged.push(a); return 'the answer'; } }, () => DM); const stands = () => true; const back = w.policyJudge({ command: 'x' }, { policy: WORDS, memo: null, stands }); return back === 'the answer' && judged.length === 1 && judged[0][0] === 'vault-use-policy' && judged[0][2].stands === stands && judged[0][2].memo === null; };
  ok(line.length === 1 && hands(line[0]) === true, 'the wiring hands the door\'s question to the engine\'s one judge() as it came', judged.map((a) => Object.keys(a[2] || {})));
  ok(line.length === 1 && hands(anchored(line[0], 'memo, stands, perHour', 'memo, perHour', 'wiring-no-stands')) === false, 'CONTROL (a line that drops it): the engine has nothing to ask — red', judged.map((a) => Object.keys(a[2] || {})));
}

console.log('⑥ the waits left after the yes');
{
  const RUNS = 'policy; sent 1, slots 1, remembered 1, told 1, started 1', D0 = ['the switch off', 'other words', 'no words any more', 'a Revoke of that shape', 'the entry off'];
  /** the yes is taken, and `name` is said in the wait `when`. → what the run meets, and whether its program started; `after`: the agent's next try */
  const late = async (name, when, Mod = DOOR, more = {}) => {
    const C = CHANGES[name], D = await desk(Mod, more);
    if (C && C.first) await C.first(D);
    if (more.ran) await goes(D, 'b');
    D.when = when; D.say = C ? C.say : null;
    const x = await goes(D, 'b', more.answer), over = !D.say, next = more.next ? await goes(D, 'b') : null;
    const ended = D.ask ? ((D.w.userTodos.get(D.ask.id) || {}).resolvedFact || {}).endedBy || null : null;
    return { x, said: `${told(x)}, started ${x.started}`, over, next: next && `${met(next)}, sent ${next.sent}`, ended };
  };
  // what the approval's own record says stays: it tells what the judge did (主开发 r17929). A Revoke takes it back
  const LATER = {
    'the switch off': ['use_not_granted', 1, 'ask_denied, a card, sent 0'],
    'other words': ['use_not_granted', 1, 'policy, sent 1'],   // the judge is asked again, of the words that stand
    'no words any more': ['use_not_granted', 1, 'ask_denied, a card, sent 0'],
    'a Revoke of that shape': ['use_not_granted', 0, 'ask_denied, a card that names the judge, sent 0'],
    'the entry off': ['entry_not_runnable', 1, 'entry_not_runnable, sent 0'],
  };
  const HELD = (name) => `${LATER[name][0]}; sent 1, slots 1, remembered ${LATER[name][1]}, told ${LATER[name][1]}, started 0`;
  for (const name of D0) {
    const s = await late(name, 'start', DOOR, { next: true });
    ok(s.over && s.said === HELD(name) && s.next === LATER[name][2] && (LATER[name][0] !== 'use_not_granted' || /changed before it could start/.test(s.x.words)), name + ', said while the run\'s scrubber starts: nothing is started (' + LATER[name][0] + '), and the next try meets what stands now (' + LATER[name][2] + ')', { s: s.said, next: s.next, words: s.x.words });
  }
  const f0 = await late(null, null, DOOR, { kind: 'file' }), f1 = await late('other words', 'read', DOOR, { kind: 'file' }), f2 = await late('the entry off', 'read', DOOR, { kind: 'file' }), f3 = await late('other words', 'start', DOOR, { kind: 'file' });
  ok(f0.said === RUNS && f0.x.opened === 1, 'a sealed file, nothing changed: it is read once and the run goes', f0.said);
  ok(f1.over && f1.said === HELD('other words') && f1.x.opened === 1 && f2.over && f2.said === HELD('the entry off'), 'other words, or the entry off, said while the sealed file is read: nothing is started', { f1: f1.said, f2: f2.said });
  ok(f3.over && f3.said === HELD('other words') && f3.x.opened === 0, 'said while the scrubber starts: the sealed file is not even read', { f3: f3.said, opened: f3.x.opened });
  const START = 'const undone = unjudged(); if (undone)', READ = 'const u = unjudged(); if (u) throw', noStart = [START, 'const undone = null; if (undone)'], noRead = [READ, 'const u = null; if (u) throw'];
  const r1 = await late('the switch off', 'start', doorCopy([noStart, noRead], null, 'later-not-asked')), r2 = await late('other words', 'read', doorCopy([noRead], null, 'later-not-asked-after-the-read'), { kind: 'file' }), r3 = await late('other words', 'start', doorCopy([noStart], null, 'later-not-asked-after-the-start'), { kind: 'file' });
  ok(r1.over && r1.said === RUNS, 'CONTROL (a copy that asks behind neither wait): the switch is off, and the program is started — red', r1.said);
  ok(r2.over && r2.said === RUNS, 'CONTROL (a copy that does not ask behind the file\'s read): the words are others, and the program is started with the file — red', r2.said);
  ok(r3.over && r3.x.started === 0 && r3.x.opened === 1, 'CONTROL (a copy that does not ask behind the scrubber\'s start): the sealed file is opened for a run that is refused — red', { r3: r3.said, opened: r3.x.opened });

  // a remembered approval is a yes of the judge's too
  const m = await late('the switch off', 'start', DOOR, { ran: true }), mr = await late('the switch off', 'start', doorCopy('judged = stands; head.policy = { memo: true };', 'head.policy = { memo: true };', 'later-not-for-a-remembered'), { ran: true });
  ok(m.over && m.said === 'use_not_granted; sent 0, slots 0, remembered 1, told 1, started 0', 'the same for a run by a remembered approval', m.said);
  ok(mr.over && mr.said === 'policy; sent 0, slots 0, remembered 1, told 1, started 1', 'CONTROL (a copy that leaves the remembered ones out): it is started — red', mr.said);

  // one run allowed on a request, its entry's switch off: spent right before the start, and back when nothing ran
  const o0 = await late(null, null, DOOR, { kind: 'file', once: true }), o1 = await late('other words', 'start', DOOR, { kind: 'file', once: true }), o2 = await late('other words', 'read', DOOR, { kind: 'file', once: true }), o3 = await late('the entry off', 'read', DOOR, { kind: 'file', once: true });
  const whole = (z) => `${z.said}, left ${z.x.grants}, ended ${z.ended}`;
  ok(whole(o0) === `${RUNS}, left 0, ended used`, 'an entry open for one run alone, nothing changed: that run goes, and it is used', whole(o0));
  ok(o1.over && o2.over && whole(o1) === `${HELD('other words')}, left 1, ended null` && whole(o2) === `${HELD('other words')}, left 1, ended null`, 'other words said in either wait: nothing is started, and the one run is there still', { o1: whole(o1), o2: whole(o2) });
  ok(o3.over && whole(o3) === `${HELD('the entry off')}, left 0, ended revoked`, 'the entry switched off meanwhile: refused as it stands now, and the one run is taken back, not used', whole(o3));
  const or = await late(null, null, doorCopy(' || spentOn(r.id)', '', 'later-own-grant-forgotten'), { kind: 'file', once: true }), ob = await late('the entry off', 'read', doorCopy("'owner_not_shown', 'entry_not_runnable', 'entry_unknown',", "'owner_not_shown', 'entry_unknown',", 'later-refused-as-used'), { kind: 'file', once: true });
  ok(or.x.by === 'entry_not_runnable' && or.x.started === 0, 'CONTROL (a copy that forgets what the run itself has just spent): a run that nobody stopped is refused — red', whole(or));
  ok(ob.x.by === 'entry_not_runnable' && ob.x.started === 0 && ob.ended === 'used', 'CONTROL (a copy that counts that refusal as a run): the one run ends as used, though nothing ran — red', whole(ob));

  // a person's own yes on the card is not asked again
  const p1 = await late('the switch off', 'start', DOOR, { p: 0.2, answer: 'once' }), p2 = await late('other words', 'start', DOOR, { p: 0.2, answer: 'once' });
  ok([p1, p2].every((z) => z.over && met(z.x) === 'once, a card that names the judge' && z.x.started === 1), 'a run a person let through on its card goes, whatever happens to the judge or its words then', [p1.said, p2.said]);
}

console.log('⑦ the wait before a remembered approval: a sealed program\'s hash');
{
  let hashes = 0;
  /** the command ran once by the judge\'s yes; its program is hashed anew (another time on the file), and the entry\'s switch goes off meanwhile */
  const again = async (Mod) => { const D = await desk(Mod, { kind: 'tool' }), a = await goes(D); hashes++; fs.utimesSync(GH, new Date(), new Date(Date.now() + hashes * 5000)); D.when = 'hash'; D.say = CHANGES['the entry off'].say; const b = await goes(D); return { a: `${told(a)}, started ${a.started}`, b: `${told(b)}, started ${b.started}`, scrubbers: b.scrubbers, over: !D.say }; };
  const LOOK = ['else if (!stands()) verdict = refusesNow() || verdict;', ''], x = await again(DOOR), y = await again(doorCopy([LOOK], null, 'remembered-not-asked')), z = await again(doorCopy([LOOK, ['judged = stands; head.policy = { memo: true };', 'head.policy = { memo: true };']], null, 'remembered-never-asked'));
  const OFF = 'entry_not_runnable; sent 0, slots 0, remembered 1, told 1, started 0';
  ok(x.over && x.a === 'policy; sent 1, slots 1, remembered 1, told 1, started 1' && x.b === OFF && x.scrubbers === 0, 'the entry is switched off while the program is hashed: what is remembered is not used, and nothing of a run begins', x);
  ok(y.over && y.b === OFF && y.scrubbers > 0, 'CONTROL (a copy without the look before it): the run is held at the next one only, its scrubber started for nothing — red', y);
  ok(z.over && z.b === 'policy; sent 0, slots 0, remembered 1, told 1, started 1', 'CONTROL (a copy with neither look): an entry that is off is used — red', z);
}

try { fs.chmodSync(BIN, 0o755); fs.chmodSync(GHBIN, 0o755); } catch { }   // the read-only bins given back (the scratch dir is removed)
for (const row of copiesCensus(M.files, M.dir, REPO, { minCopies: 20, label: 'CONTROL: ' })) ok(!!row.pass, row.name, row.detail);
report();
