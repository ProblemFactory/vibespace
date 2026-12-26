#!/usr/bin/env node
// test-vault-policy-stands — A YES OF THE VAULT'S POLICY JUDGE HOLDS FOR WHAT STANDS WHEN IT COMES (row B-1a36, 主开发 r17899, lane bl-scratch).
// A run whose every entry carries the owner's policy may be asked of the judge in place of its card (src/server/vault-run-door.js, off by default). The judge is away for seconds. Whatever a person
// changes meanwhile is asked again in ONE question, `policyStands`: before the facts are sent and once more before a yes is taken. No longer so: the run goes on as if nobody had judged.
// THE RIG: the ONE world of the run door's suites (scripts/vault-run-world.mjs: a real vault, the real For-you store, the real door on a cluster, a `curl` of its own). The judge is the suite's, and it
// keeps the engine's order: it books, asks `stands`, sends, answers; the leg speaks in one of the two waits. The engine's own half is scripts/test-decision-journal.mjs ④. No vendor call.
//   ① nothing changed · ② each change, said before the send and said before the answer: the switch off, other words, no words, a Revoke of that shape, the entry off, the entry gone, the vault locked, locked
//   and opened again · ③ a NO about words that no longer stand is not told · ④ the hour's slot of a run a lock cut short · ⑤ what the hub hands the engine
//   A RED CONTROL stands beside each part of the question, by a changed copy of the door.
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';   // FIRST after node's own (§113)
import { checker } from './lib/check.mjs';
import { REPO, R, DOOR, M, PW, BIN, GHBIN, CURL, ROWS, copiesCensus, doorCopy, world, runAnswered } from './vault-run-world.mjs';

const { ok, report } = checker();
const DM = R('src/decision-model.js');
const ID = 'mounts:m1#secretKey', REF = 'vault://mounts/m1/secretKey', WORDS = 'only status calls to api.example.test';
const CMD = (what) => ['--env', `T=${REF}`, '--', CURL, `https://api.example.test/${what}`];
const breath = () => new Promise((r) => setImmediate(r));

/** a door with a policy on its one entry and a judge that says `p`; `D.say` is spoken in the wait `D.when` ('send' | 'answer') */
async function desk(doorMod = DOOR, { p = 0.95 } = {}) {
  const D = { on: true, when: null, say: null, sent: 0, p };
  const speak = async (when) => { await breath(); if (D.when === when && D.say) { const say = D.say; D.say = null; await say(D); } };
  const policyJudge = async (parts, o) => {
    await speak('send');
    if (typeof o.stands === 'function' && !o.stands()) return { ok: false, why: DM.RECORD_GONE };
    D.sent++;
    await speak('answer');
    return { ok: true, answers: [{ name: 'within_policy', probability: D.p }] };
  };
  D.w = await world({ instance: 'cluster', doorMod, doorExtra: { policyJudge, policyOn: () => D.on } });
  const formed = (r, what) => { if (!r || !r.ok) throw new Error(`NOT FORMED: ${what}: ${(r && r.code) || r}`); };
  formed(D.w.door.setRunnable({ id: ID, on: true, reauthed: true }), 'the entry on'); formed(D.w.door.setPolicy({ id: ID, text: WORDS, reauthed: true }), 'the policy');
  D.store = () => JSON.parse(fs.readFileSync(path.join(D.w.dataDir, DOOR.STORE_FILE), 'utf8'));
  D.slots = () => Object.values(D.store().policyHours || {}).reduce((n, a) => n + a.length, 0);
  D.kept = () => Object.values(D.store().policyApproved || {}).reduce((n, a) => n + a.shapes.length, 0);
  D.told = () => (D.w.userTodos.snapshot().open || []).filter((i) => i.action && i.action.type === 'vault-policy-approved').length;
  return D;
}
/** one run, its card refused if one comes. → what a person, and the agent, meet */
async function goes(D, what = 'a') {
  const sent0 = D.sent, slots0 = D.slots(), { r, card } = await runAnswered(D.w, CMD(what), { answer: 'deny' });
  return { by: r.ok ? r.by : r.code, card: !!card, judgeNamed: !!card && /policy judge/i.test(card.detail), sent: D.sent - sent0, slots: D.slots() - slots0, kept: D.kept(), told: D.told() };
}
const told = (x) => `${x.by}${x.card ? ', a card' : ''}${x.judgeNamed ? ' that names the judge' : ''}; sent ${x.sent}, slots ${x.slots}, remembered ${x.kept}, told ${x.told}`;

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
  'other words': { say: (D) => { D.w.door.setPolicy({ id: ID, text: 'only one other host', reauthed: true }); }, meets: CARD },
  'no words any more': { say: (D) => { D.w.door.setPolicy({ id: ID, text: '' }); }, meets: CARD },
  // (the same shape was let through before: that is what a Revoke takes back)
  'a Revoke of that shape': { say: (D) => { D.w.door.revokeApprovals({ id: ID }); }, meets: CARD, first: (D) => goes(D, 'before') },
  'the entry off': { say: (D) => { D.w.door.setRunnable({ id: ID, on: false }); }, meets: 'entry_not_runnable' },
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
const SO = 'const so = stands();', RAN = 'policy; sent 1, slots 1, remembered 1, told 1';
const without = (from, to, tag) => doorCopy(from, to, tag);
const REDS = [
  ['the switch', 'the switch off', without('if (!policyOn() || refusesNow()) return false;', 'if (refusesNow()) return false;', 'stands-no-switch'), RAN],
  ['the words', 'other words', without('n.policies[r.id].text === pols[i]', 'true', 'stands-no-words'), RAN],
  ['the Revoke', 'a Revoke of that shape', without('|| revokedFor(n, caller, key)) return false;', ') return false;', 'stands-no-revoke'), RAN],
  ['the entry', 'the entry off', without('entries: entriesNow(), granted, remembered: null', 'entries, granted, remembered: null', 'stands-no-entry'), RAN],
  ['the lock', 'the vault locked and opened again', without("state: lockGen !== lg0 ? 'locked' : vaultState(), plan: spec, shape, entries: entriesNow()", "state: 'unlocked', plan: spec, shape, entries: entriesNow()", 'stands-no-lock'), 'vault_locked; sent 1, slots 1, remembered 1, told 1'],
];
for (const [part, name, Mod, want] of REDS) { const x = await scene(name, 'answer', Mod); ok(x === want, 'CONTROL (a copy whose question leaves out ' + part + '): ' + name + ', said before the answer, and ' + (want === RAN ? 'the run gets its secret by the judge\'s yes' : 'a run that never was is remembered and told as approved') + ' — red', x); }
{ const Mod = doorCopy(SO, 'const so = true;', 'stands-asked-once'), x = [await scene('the switch off', 'answer', Mod), await scene('other words', 'answer', Mod)];
  ok(x.every((y) => y === RAN), 'CONTROL (a copy that takes the yes without asking once more): the switch is off, the words are others, and it runs — red', x); }
{ const Mod = doorCopy('memo: null, stands });', 'memo: null });', 'stands-not-handed'), x = await scene('the switch off', 'send', Mod);
  ok(x === `ask_denied, a card; ${ASKED}`, 'CONTROL (a copy that hands the engine no question): the run\'s facts leave after the switch was turned off — red', x); }

console.log('③ a NO about words that no longer stand');
{
  const x = await scene('other words', 'answer', DOOR, { p: 0.2 }), D = await desk(DOOR, { p: 0.2 }), same = told(await goes(D)), red = await scene('other words', 'answer', doorCopy('if (!so) verdict = refusesNow() || verdict; else if (j.line)', 'if (j.line)', 'stands-old-no'), { p: 0.2 });
  ok(x === `ask_denied, a card; ${ASKED}` && same === `ask_denied, a card that names the judge; ${ASKED}`, 'the card says «did not find it inside your policy» of the policy that stands, and is silent where the words were changed meanwhile', { x, same });
  ok(red === `ask_denied, a card that names the judge; ${ASKED}`, 'CONTROL (a copy that says it all the same): the card speaks of a policy the person has just rewritten — red', red);
}

console.log('④ the hour\'s slot of a run a lock cut short');
{
  const after = async (Mod) => { const D = await desk(Mod); D.when = 'answer'; D.say = (d) => { d.w.vault.lock(); }; const cut = await goes(D, 'b'); D.when = null; await D.w.vault.unlock(PW); const next = await goes(D, 'c'); return `${cut.by}, then ${next.by}: ${D.slots()} booked`; };
  const x = await after(DOOR), r = await after(doorCopy('if (!r || !r.ok) { hourOwed.push({ hk, ts });', 'if (false) { hourOwed.push({ hk, ts });', 'slot-lost-to-a-lock'));
  ok(x === 'vault_locked, then policy: 1 booked', 'a store that cannot be written just then gives the slot back all the same: the hour counts the next run alone', x);
  ok(r === 'vault_locked, then policy: 2 booked', 'CONTROL (a copy that gives it back only through the store): the run that never was stays in the hour\'s count — red', r);
}

console.log('⑤ what the hub hands the engine');
{
  const line = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8').split('\n').filter((l) => l.startsWith('  policyJudge: '));
  const judged = [], hands = (l) => { judged.length = 0; const w = new Function('decisionEngine', 'require', `return { ${l.replace(/\/\/ round 3[\s\S]*$/, '')} };`)({ judge: (...a) => { judged.push(a); return 'the answer'; } }, () => DM); const stands = () => true; const back = w.policyJudge({ command: 'x' }, { policy: WORDS, memo: null, stands }); return back === 'the answer' && judged.length === 1 && judged[0][0] === 'vault-use-policy' && judged[0][2].stands === stands && judged[0][2].memo === null; };
  ok(line.length === 1 && hands(line[0]) === true, 'the wiring hands the door\'s question to the engine\'s one judge() as it came', judged.map((a) => Object.keys(a[2] || {})));
  ok(line.length === 1 && hands(anchored(line[0], 'memo, stands, perHour', 'memo, perHour', 'wiring-no-stands')) === false, 'CONTROL (a line that drops it): the engine has nothing to ask — red', judged.map((a) => Object.keys(a[2] || {})));
}

try { fs.chmodSync(BIN, 0o755); fs.chmodSync(GHBIN, 0o755); } catch { }   // the read-only bins given back (the scratch dir is removed)
for (const row of copiesCensus(M.files, M.dir, REPO, { minCopies: 9, label: 'CONTROL: ' })) ok(!!row.pass, row.name, row.detail);
report();
