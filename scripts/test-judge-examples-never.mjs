#!/usr/bin/env node
// test-judge-examples-never — «NEVER JUDGE THIS ACCOUNT» IS HEARD FOR WHAT THE PERSON MARKED THERE TOO (row B-6a35, 主开发 r17907, lane bl-scratch).
// A ✓ / ✗ on a row keeps a label: its title and the first line of its message (data/decision-examples.json). Labels go along with each judgment of any row, «Draft from my recent decisions» asks about
// each of them, and the drafter reads them. One door hands them out, `givenNow` (src/server/channels-attention.js): only those whose account may be judged as it stands then. They stay on the disk.
// THE RIG: the real module; the judge and the text model are the suite's, and keep the engine's order: they book, ask `stands`, send, answer; a leg speaks while one is being booked. The engine's own half
// (nothing leaves, the booking given back) is scripts/test-decision-journal.mjs ④ and ⑧. ⑥ is the real channels engine over the real decision engine and a made-up provider. No vendor call.
//   ① each road takes the labels of the accounts that may be judged · ② set to never, gone, another account under its id since, nobody can say: on each road · ③ an account is its whole id
//   ④ said while a call is being booked · ⑤ the memo's key, the disk, and «Judge this account again» · ⑥ what the hub hands the module
//   A RED COPY stands beside each road, beside the whole id, the link's time, the memo's key and each second asking.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { createFakeJudge, createDecisionEngine } from './lib/attention-facts-world.mjs';

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const DM = require(path.join(REPO, 'src/decision-model.js'));
const FILE = 'src/server/channels-attention.js', AT = require(path.join(REPO, FILE)), SRC = fs.readFileSync(path.join(REPO, FILE), 'utf8');
const ROOT = scratch('judge-examples-never'), MUT = mutantCopies('judge-examples-never', REPO);
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const T0 = Date.parse('2026-12-01T12:00:00Z'), GIVEN_AT = T0 - 86400e3;
const quiet = { log() { }, warn() { }, error() { } }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const breath = () => new Promise((r) => setImmediate(r));
/** a copy of the module with each of `edits` ([from, to]) made */
const copy = (tag, ...edits) => MUT.load(FILE, edits.reduce((t, [a, b]) => anchored(t, a, b, tag), SRC), tag);

// the labels, newest first: two accounts, the second one's id begins with the first one's
const LABELS = [
  { key: 'im:2/c', snippet: 'Gamma — approve the budget', verdict: 'needs' },
  { key: 'im/a', snippet: 'Alpha — sign the lease', verdict: 'needs' },
  { key: 'im:2/d', snippet: 'Delta — the weekly digest', verdict: 'not' },
  { key: 'im/b', snippet: 'Beta — lunch poll', verdict: 'not' },
].map((x) => ({ ...x, lastAt: GIVEN_AT - 60e3, clauses: [], at: GIVEN_AT }));
const NAMES = ['Alpha', 'Beta', 'Delta', 'Gamma'], who = (t) => NAMES.filter((w) => t.includes(w)).map((w) => w[0]).join('') || 'none';

let worlds = 0;
/** a module over the labels. `D.accounts`: id → since when it is here (null: never judged); `D.say` = {at, do}: spoken while the at-th call is being booked */
function desk(Mod = AT, labels = LABELS) {
  const dataDir = path.join(ROOT, 'w' + (++worlds)); fs.mkdirSync(dataDir, { recursive: true });
  const file = path.join(dataDir, 'decision-examples.json'); fs.writeFileSync(file, JSON.stringify({ v: 1, examples: labels }));
  const D = { file, accounts: { desk: 0, im: 0, 'im:2': 0 }, said: null, booked: 0, sent: [], say: null };
  const call = async (road, text, memo, o) => {
    const n = ++D.booked; await breath();
    if (D.say && D.say.at === n) D.say.do(D);
    if (typeof o.stands === 'function' && !o.stands()) return false;
    D.sent.push({ road, who: who(text), memo }); return true;
  };
  const GONE = { ok: false, why: DM.RECORD_GONE };
  const decision = {
    settings: () => ({ pluginOn: true, features: { attention: true } }),
    judge: async (use, parts, o) => ((await call(parts.rubric ? 'judgment' : 'draft', JSON.stringify(parts), JSON.stringify(o.memo), o)) ? { ok: true, answers: o.questions.map((q) => ({ type: 'predicate', name: q.name, probability: 0.2 })) } : GONE),
    textModel: { available: () => ({ exists: true }), complete: async (o) => ((await call('drafter', JSON.stringify(o.messages), null, o)) ? { ok: true, answer: '{}', usd: 0, model: 'made-up', label: 'made up' } : GONE) },
  };
  D.a = Mod.create({ dataDir, decision, now: () => T0, log: quiet, viewNow: () => row(), accountNever: (id) => D.accounts[id] !== 0, accountsSaid: () => (D.said ? D.said() : new Map(Object.entries(D.accounts))) });
  D.on = (road) => { const s = D.sent.filter((x) => x.road === road); return s.length ? [...new Set(s.map((x) => x.who).join('').replace(/none/g, ''))].sort().join('') || 'none' : 'nothing sent'; };
  return D;
}
// the row that is judged is of a third account, which may be judged throughout
const row = () => ({ key: 'desk/r', id: 'r', adapterId: 'desk', adapterLabel: 'Desk', kind: 'group', title: 'Row', lastAt: T0 - 60e3, lastText: 'Can somebody look at this?' });
const judged = async (D) => { const n = D.a.note([row()]); const t0 = Date.now(); while (!D.a.idle() && Date.now() - t0 < 60000) await sleep(5); return n; };
/** all three roads, one behind the other → whose words left on each */
async function roads(D) {
  await judged(D); await D.a.draft(); await D.a.learnDraft();
  return `judgment ${D.on('judgment')} · draft ${D.on('draft')} · drafter ${D.on('drafter')}`;
}
const all = (x) => `judgment ${x} · draft ${x} · drafter ${x}`;
// today's three doors, each put back to the release's shape: all the labels, and nobody asked
const OLD = {
  judgment: [['examples: M.examplesForInput(given), ...M.attentionRecord', 'examples: M.examplesForInput(examples), ...M.attentionRecord']],
  draft: [['const list = givenNow().slice(0, DRAFT_EXAMPLES);', 'const list = examples.slice(0, DRAFT_EXAMPLES);'], [' stands: () => mayLeave()(ex),', '']],
  drafter: [['const given = givenNow(), sent = M.examplesForInput(given, RL.LEARN', 'const given = [], sent = M.examplesForInput(examples, RL.LEARN']],
};
const never2 = (D) => { D.accounts['im:2'] = null; };

console.log('① both accounts may be judged');
{ const x = await roads(desk()); ok(x === all('ABDG'), 'PREMISE: the four labels go along with a judgment, are asked about by the draft, and are read by the drafter', x); }

console.log('② one account\'s labels may not leave');
const CASES = [
  ['set to «never judge this account»', never2, all('AB')],
  ['no longer here', (D) => { delete D.accounts['im:2']; }, all('AB')],
  ['gone, and another account came under its id since', (D) => { D.accounts['im:2'] = GIVEN_AT + 1; }, all('AB')],
  ['the accounts\' list not read: no account can be told', (D) => { D.said = () => new Map(); }, 'judgment none · draft nothing sent · drafter nothing sent'],
  ['the question about the accounts throws', (D) => { D.said = () => { throw new Error('a planted read that fails'); }; }, 'judgment none · draft nothing sent · drafter nothing sent'],
];
for (const [name, before, want] of CASES) { const D = desk(); before(D); const x = await roads(D); ok(x === want, `${name}: its labels leave by none of the three roads${want === all('AB') ? ', the other account\'s do' : '; the row itself is judged without any'}`, x); }
for (const [road, edits] of Object.entries(OLD)) {
  const D = desk(copy('old-' + road, ...edits)); never2(D); await roads(D);
  const others = Object.keys(OLD).filter((r) => r !== road).map((r) => D.on(r));
  ok(D.on(road) === 'ABDG' && others.every((x) => x === 'AB'), `CONTROL (a copy whose ${road} takes every label): what was marked in the account set to never leaves by that road — red`, { [road]: D.on(road), others });
}
{ const D = desk(copy('no-link-time', [' && (Number(x.at) || 0) >= since;', ';'])); D.accounts['im:2'] = GIVEN_AT + 1; const x = await roads(D);
  ok(x === all('ABDG'), 'CONTROL (a copy that does not ask since when the account is here): the labels of the account before it leave under its name — red', x); }

console.log('③ an account is its whole id, not a beginning of it');
{ const one = desk(), two = desk(); never2(one); two.accounts.im = null;
  const x = await roads(one), y = await roads(two);
  ok(x === all('AB') && y === all('DG'), '«im:2» set to never leaves «im» its labels, and «im» set to never leaves «im:2» its own', { x, y });
  const prefix = copy('by-a-beginning', ['said && x ? accountOfKey(x.key, said) : null', 'said && x ? [...said.keys()].find((k) => x.key.startsWith(k)) || null : null']), D = desk(prefix); never2(D); const z = await roads(D);
  ok(z === all('ABDG'), 'CONTROL (a copy that takes a beginning of the key for the account): «im» answers for «im:2» — red', z); }

console.log('④ said while a call is being booked');
{ const D = desk(); D.say = { at: 1, do: never2 }; await judged(D);
  ok(D.booked === 2 && D.sent.length === 1 && D.sent[0].who === 'AB', 'a judgment: the call that carried the label is not sent, and the row is asked again without it', { booked: D.booked, sent: D.sent });
  const R = desk(copy('judgment-asked-once', [' && given.every(mayLeave()), perHour', ', perHour'])); R.say = { at: 1, do: never2 }; await judged(R);
  ok(R.sent.length === 1 && R.sent[0].who === 'ABDG', 'CONTROL (a copy that asks only before the booking): it goes out with the label — red', R.sent);
  const L = desk(copy('row-dropped', ['{ if (!given.every(mayLeave())) queue.set(v.key, v); return; }', 'return;'])); L.say = { at: 1, do: never2 }; await judged(L);
  ok(L.booked === 1 && L.sent.length === 0, 'CONTROL (a copy that drops the row with the call): the row is not judged at all — red', { booked: L.booked, sent: L.sent }); }
{ const D = desk(); D.say = { at: 2, do: never2 }; const r = await D.a.draft();   // asked newest first: Gamma, Alpha, Delta, Beta
  ok(D.sent.map((x) => x.who).join() === 'G,A,B' && r.read === 3, 'the draft that asks about each one in turn: what was asked before stays, and from there on that account is left out', { sent: D.sent.map((x) => x.who), read: r.read });
  const R = desk(copy('draft-asked-once', [' stands: () => mayLeave()(ex),', ''])); R.say = { at: 2, do: never2 }; await R.a.draft();
  ok(R.sent.map((x) => x.who).join() === 'G,A,D,B', 'CONTROL (a copy that asks only at the press): the rest of it leaves too — red', R.sent.map((x) => x.who)); }
{ const D = desk(); D.say = { at: 1, do: never2 }; const r = await D.a.learnDraft();
  ok(D.booked === 2 && D.sent.length === 1 && D.sent[0].who === 'AB' && r.read === 2, 'the drafter: the draft is not sent, and is made once more without that account', { booked: D.booked, sent: D.sent, read: r.read });
  const R = desk(copy('drafter-asked-once', [', stands: () => given.every(mayLeave()) });', ' });'])); R.say = { at: 1, do: never2 }; await R.a.learnDraft();
  ok(R.sent.length === 1 && R.sent[0].who === 'ABDG', 'CONTROL (a copy that asks only at the press): it goes out with every label — red', R.sent); }

console.log('⑤ the memo\'s key, the disk, and «Judge this account again»');
{ const D = desk(), before = fs.readFileSync(D.file, 'utf8');
  const n1 = await judged(D), n2 = await judged(D); never2(D); const n3 = await judged(D); D.accounts['im:2'] = 0; const n4 = await judged(D);
  const [a, b, c] = D.sent;
  ok([n1, n2, n3, n4].join() === '1,0,1,1' && D.sent.map((x) => x.who).join() === 'ABDG,AB,ABDG' && a.memo !== b.memo && a.memo === c.memo, 'a judgment made with those labels does not stand for one without: asked again under another key; judged again, the first key is back', { asked: [n1, n2, n3, n4], sent: D.sent.map((x) => x.who) });
  ok(fs.readFileSync(D.file, 'utf8') === before && D.a.examples().length === 4, 'and nothing left the disk: the four labels are kept as they were');
  const R = desk(copy('memo-of-every-label', ['examples: hash16(JSON.stringify(M.examplesForInput(given)))', 'examples: hash16(JSON.stringify(M.examplesForInput(examples)))'])); await judged(R); never2(R);
  ok((await judged(R)) === 0, 'CONTROL (a copy whose key names every label): the row is not asked again, the answer given with them stands — red'); }

console.log('⑥ what the hub hands the module: the real channels engine, its accounts\' own switch');
{
  const ENG_FILE = 'src/server/channels-engine.js', CH = require(path.join(REPO, 'src/channels/index.js')), { fakePoll } = require(path.join(REPO, 'src/channels/fake.js'));
  const registry = CH.createChannelRegistry(); registry.register({ ...fakePoll, kind: 'im' });
  const J = createFakeJudge({ sleep: async () => { } }), plug = { enabled: true, config: { attention: true } };
  const decisionEngine = createDecisionEngine({ REPO, fetch: J.fetch, now: () => T0, quiet, plug: () => plug });
  const account = (id, more = {}) => ({ id, kind: 'im', label: 'Made up', enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, scan: null, ...more });
  const hub = (Mod, accounts) => {
    const dataDir = path.join(ROOT, 'hub' + (++worlds)), F = path.join(dataDir, 'channels', 'adapters.json'); fs.mkdirSync(path.dirname(F), { recursive: true });
    if (accounts) fs.writeFileSync(F, JSON.stringify({ v: 1, adapters: accounts })); else fs.mkdirSync(F);   // a folder where the file should be: a list that cannot be read
    fs.writeFileSync(path.join(dataDir, 'decision-examples.json'), JSON.stringify({ v: 1, examples: LABELS }));
    return Mod.create({ dataDir, registry, env: {}, now: () => T0, broadcast: () => { }, serverSetting: () => undefined, liveSessions: () => [], deliver: null, log: quiet, decisionEngine: decisionEngine(dataDir) });
  };
  const asked = async (eng) => { const n = J.got.length; await eng.attention.draft(); return [...new Set(J.got.slice(n).map((g) => who(String(g.body.input))))].sort().join('') || 'nothing sent'; };
  const ENG = require(path.join(REPO, ENG_FILE)), two = [account('im'), account('im:2')];
  const open = await asked(hub(ENG, two)), eng = hub(ENG, two), set = await eng.setJudge('im:2', 'never'), never = await asked(eng);
  await eng.setJudge('im:2', null); const back = await asked(eng);
  ok(open === 'ABDG' && set.ok === true && never === 'AB' && back === 'DG', 'the account\'s menu: «never judge this account» keeps its labels here, «judge this account again» lets them go (the other two are answered by the memo)', { open, never, back });
  const since = await asked(hub(ENG, [account('im'), account('im:2', { linkedAt: GIVEN_AT + 1 })])), gone = await asked(hub(ENG, [account('im')])), unread = await asked(hub(ENG, null));
  ok(since === 'AB' && gone === 'AB' && unread === 'nothing sent', 'an account linked later under that id, an account removed, and an accounts\' list that cannot be read', { since, gone, unread });
  const deaf = MUT.load(ENG_FILE, anchored(fs.readFileSync(path.join(REPO, ENG_FILE), 'utf8'), "[r.id, r.judge === 'never' ? null : Number(r.linkedAt) || 0]", '[r.id, Number(r.linkedAt) || 0]', 'hub-deaf-to-never'), 'hub-deaf-to-never'), d = hub(deaf, two); await d.setJudge('im:2', 'never');
  const x = await asked(d);
  ok(x === 'ABDG', 'CONTROL (a hub that does not hand on the word never): the labels leave — red', x);
}
for (const r of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 11, label: 'CONTROL: ' })) ok(!!r.pass, r.name, r.detail);
report();
