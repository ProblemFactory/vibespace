#!/usr/bin/env node
// test-vault-run-landing — FAST (in-process: a real vault engine, the real grants store and the real run door over a store writer whose thread the suite holds; the runs start a fake curl).
// WHICH STORED VALUES AGENTS MAY USE IN A RUN IS SAVED BESIDE THE HUB'S LOOP (row B-574d, 主开发 r18248; data/vault-run.json). The door wrote that file on the hub's own thread, a sync and a rename at each press and at each booking
// of the policy judge. Now a change is in memory at once, marked there and then, and lands behind it:
//   A what stands where a change did not land (src/vault-run.js narrowerRuns, PURE) · B a person's act (the switch, ↻, the policy, its Revoke) is answered once it is on the disk; refused: what was given is taken back, what was taken
//   away stays, and the answer says which; a run uses it once it is there · C several acts while the disk has none of them; a list that could not be trusted · D the vault locked in between · E the policy judge is asked once its count of the hour is on the disk · F the old «always» rows' line
// A press on a card, its rows and its switch: scripts/test-card-ends-landing.mjs ⑦. A write is held till it is lifted, or refused, by the file's name, never by a clock. Beside each rule the product without it, red.
// Run: node scripts/test-vault-run-landing.mjs
import { scratch, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { heldGrants, asked, until } from './lib/held-grants.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), R = (f) => require(path.join(REPO, f));
const DF = 'src/server/vault-run-door.js', DOOR = R(DF), VR = R('src/vault-run.js'), VE = R('src/server/vault-engine.js'), VC = R('src/server/vault-contents.js'), UG = R('src/server/vault-use-grants.js'), { UserTodoManager } = R('src/user-todos.js');
const { ok, report } = checker(), HOLD = setInterval(() => { }, 1 << 30);   // (what the doors wait on holds no process open; the suite ends by its report)
const ROOT = scratch('run-landing'); fs.rmSync(ROOT, { recursive: true, force: true });
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true }); fs.writeFileSync(path.join(BIN, 'curl'), '#!/bin/sh\necho ran\n', { mode: 0o555 }); fs.chmodSync(BIN, 0o555);
process.prependListener('exit', () => { try { fs.chmodSync(BIN, 0o755); } catch { } try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const M = mutantCopies('run-landing', REPO), SRC = fs.readFileSync(path.join(REPO, DF), 'utf8'), copy = (tag, ...edits) => M.load(DF, edits.reduce((t, [a, b]) => anchored(t, a, b, tag), SRC), tag);
const H = heldGrants(ROOT), quiet = { log() { }, warn() { }, error() { } }, turn = () => new Promise((n) => setImmediate(n));
const PW = 'the second password of this suite', CID = 'cid-asker-1', OTHER = 'cid-other-2', RUNS = 'vault-run.json', API = 'https://api.tts.example/v1/x', POLICY = 'read the invoices, never write';

/** One hub on the folder `dir` (a start after another one's end), its run door `D`; `more`: what the door is made with beside. The judge says yes and is counted (`w.judged`) */
async function world({ D = DOOR, dir, ...more } = {}) {
  const g = H.world(dir ? { dir } : {}), work = path.join(g.dir, 'work'), F = path.join(g.data, RUNS); fs.mkdirSync(work, { recursive: true });
  const vault = VE.create({ dataDir: g.data, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, register: false, bcast: () => { } });
  if (dir) await vault.unlock(PW); else await vault.setup(PW);
  const w = { g, F, vault, judged: 0, judgeOn: true, logs: [] }, log = (m) => w.logs.push(String(m));
  w.todos = new UserTodoManager({ dataDir: g.data, expirySweepMs: 0 }); w.use = UG.create({ grants: () => g.g, vault, dataDir: g.data, log });
  w.door = D.create({ dataDir: g.data, writer: g.W, vault, userTodos: w.todos, sources: { secrets: () => VC.secretSource({ vault }) }, instanceKind: () => 'cluster', runRoot: () => path.join(g.dir, 'run'), home: g.dir, agentEnv: () => ({ ...process.env, PATH: `${BIN}:${process.env.PATH}` }), killGraceMs: 400, pipeGraceMs: 300, liveOf: () => true, log,
    useGrants: w.use, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }), isRootOwned: (p) => p === BIN || String(p).startsWith(BIN + '/'), policyOn: () => w.judgeOn, policyJudge: async () => { w.judged++; return { ok: true, answers: [{ name: 'within_policy', probability: 0.95 }] }; }, ...more });
  fs.mkdirSync(path.join(g.dir, 'run'), { recursive: true });
  const nameOf = (n) => `secret:${String(n).repeat(10)}`, entry = (n) => ({ id: `secrets:${nameOf(n)}#secret`, ref: `vault://secrets/${nameOf(n)}/secret` });
  if (!dir) for (const n of [1, 2]) { const p = vault.secretPut(nameOf(n), `v-${crypto.randomBytes(9).toString('hex')}`, { prov: 'owner', label: `Key ${n}`, kind: 'api-key', hosts: [] }); if (!p.ok) throw new Error(`the harness: ${p.code}`); }
  w.one = entry(1); w.two = entry(2);
  w.turned = (on, e = w.one) => w.door.setRunnable({ id: e.id, on, reauthed: on });
  w.facts = (e = w.one) => w.door.rowFacts({ id: e.id }); w.is = (e = w.one) => (w.facts(e).open ? 'on' : 'off');
  w.told = (words) => (w.todos.snapshot().open || []).filter((i) => words.test(i.text || '')).length;
  // the disk: it has the next write in its hands till `lift`, it refuses, or it takes all that is owed now
  w.hold = () => g.hang(RUNS); w.inHand = () => g.hangs(RUNS); w.lift = () => g.lift(RUNS); w.next = () => g.next(RUNS); w.refuses = (yes) => g.fails(yes, RUNS); w.refused = () => g.failed(RUNS);
  w.takes = () => { g.S.failOn(RUNS, false); g.S.unhold(RUNS); if (g.W.pending(F)) g.W.flushSync([F], { waitedBy: 'a suite of the run list' }); g.lands(); };
  w.lines = (event) => { try { return fs.readFileSync(path.join(g.data, 'vault-audit.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((l) => l.event === event); } catch { return []; } };
  /** a start of the hub on what the disk has now */
  w.again = async () => { const n = await world({ dir: g.dir }); n.is(); return n; };
  return w;
}
const must = (r, what) => { if (!r || !r.ok) throw new Error(`the harness: ${what}: ${r && r.code}`); return r; };
const said = ({ status, body }) => (body.ok ? 'saved' : `${status} ${body.code}${body.grantHalf ? ` (${body.grantHalf})` : ''}`);
/** a run of the fake curl with the entry `e`: `r` once it ended, `card` once one is up */
const runs = async (w, e = w.one, cid = CID) => {
  const b = { r: null, gone: new AbortController() }, up = () => (w.todos.snapshot().open || []).find((i) => i.action && i.action.type === 'vault-run-ask' && i.sessionKey === `claude:${cid}`) || null;
  b.p = w.door.run({ caller: { conversationId: cid, sessionKey: `claude:${cid}`, name: cid, cwd: path.join(w.g.dir, 'work'), scope: cid }, args: ['--env', `T=${e.ref}`, '--', 'curl', API], cwd: path.join(w.g.dir, 'work'), signal: b.gone.signal }).then((r) => { b.r = r; return r; });
  b.ends = () => until(() => b.r || up(), 'the run\'s card, or its end').then(() => { b.card = b.r ? null : { ...up() }; return b; }); return b;
};

console.log('A what stands where a change did not land (PURE)');
{
  const S = (o = {}) => ({ runnable: new Set(o.on || []), suspended: new Set(o.off || []), opened: o.opened || {}, touched: o.touched || {}, policies: o.policies || {}, policyApproved: o.approved || {}, policyRevoked: o.revoked || [], policyHours: o.hours || {}, pressing: o.pressing || [], always: o.always || [] });
  const press = (...gs) => ({ e: { at: 5, resumed: Object.fromEntries(gs.map((g) => [g, 1])) } }), usable = (d, g) => d.runnable.has('e') && (!d.opened.e || !!d.opened.e.resumed[g]);
  const FORMS = { 'never on': S(), 'switched off': S({ off: ['e'] }), 'on for all': S({ on: ['e'] }), 'on for nobody': S({ on: ['e'], opened: press() }), 'on for g1': S({ on: ['e'], opened: press('g1') }), 'on for g2': S({ on: ['e'], opened: press('g2') }), 'on for both': S({ on: ['e'], opened: press('g1', 'g2') }) };
  // (an entry that made room for another one is off with no switch of its own as well, and `room` says so: the legs below)
  const wrong = (rule) => Object.entries(FORMS).flatMap(([a, d]) => Object.entries(FORMS).filter(([b, m]) => {
    const r = rule(d, m); if (['g1', 'g2', 'g3'].some((g) => usable(r.stays, g) !== (usable(d, g) && usable(m, g)))) return true;
    const gives = ['g1', 'g2', 'g3'].some((g) => usable(m, g) && !usable(d, g)), takes = ['g1', 'g2', 'g3'].some((g) => usable(d, g) && !usable(m, g)); return (gives && !r.gave.has('e')) || (takes && !r.took.has('e')) || r.less !== r.gave.size > 0;
  }).map(([b]) => `${a} -> ${b}`));
  const w1 = wrong(VR.narrowerRuns), w2 = wrong((d, m) => ({ ...VR.narrowerRuns(d, m), stays: m }));
  ok(w1.length === 0, `an entry in each of ${Object.keys(FORMS).length} forms, changed into each other one: a member may use it afterwards only where both forms let it, and the change is named for what it gives and what it takes`, w1);
  ok(w2.length > 10, 'RED (memory stays as it is): members may use it whom the disk never let', w2.length);
  const N = (d, m, o) => { const r = VR.narrowerRuns(S(d), S(m), o); return `${[...r.stays.runnable].sort().join('+') || '-'} | ${[...r.stays.suspended].sort().join('+') || '-'} | gave ${[...r.gave].sort().join('+') || '-'}, took ${[...r.took].sort().join('+') || '-'}${r.less ? '' : ', nothing back'}`; };
  ok(N({ on: ['a'], touched: { a: 1 } }, { on: ['b'], touched: { b: 2 } }, { max: 1, room: () => true }) === 'a | - | gave b, took -' && N({ on: ['a'] }, { on: ['b'] }, { max: 1 }) === '- | - | gave b, took a', 'an entry that made room for the one switched on comes back with its going; one that is off for any other reason does not', [N({ on: ['a'] }, { on: ['b'] }, { max: 1, room: () => true }), N({ on: ['a'] }, { on: ['b'] }, { max: 1 })]);
  ok(N({ on: ['a', 'c'], touched: { a: 1, c: 3 } }, { on: ['b'], off: ['c'], touched: { b: 9, c: 8 } }, { max: 2, room: () => true }) === 'a | c | gave b, took c', '…nor does one that made room and that a person switched off since', N({ on: ['a', 'c'], touched: { a: 1, c: 3 } }, { on: ['b'], off: ['c'] }, { max: 2, room: () => true }));
  const U = [VR.narrowerRuns({ ...S(), refused: 'its mark' }, S({ on: ['a'] })), VR.narrowerRuns({ ...S(), refused: 'its mark' }, S())].map((r) => `${r.stays.refused}, ${r.stays.runnable.size} on, ${r.less ? 'goes back' : 'stays'}`);
  ok(U.join(' | ') === 'its mark, 0 on, goes back | its mark, 0 on, goes back', 'a list that could not be trusted is one yet, whatever was written over it in memory', U);
  const P = (d, m) => { const r = VR.narrowerRuns(S({ policies: d }), S({ policies: m })); return `${Object.entries(r.stays.policies).map(([k, v]) => `${k} ${v.text}`).join() || '-'} ${r.gave.size}/${r.took.size}`; }, T = (text) => ({ e: { text, at: 1, by: 'user' } });
  ok([P({}, T('x')), P(T('x'), {}), P(T('x'), T('y')), P(T('x'), T('x'))].join(' ; ') === '- 1/0 ; - 0/1 ; e x 1/0 ; e x 0/0', 'a policy: a new one goes, a cleared one stays cleared, a changed one is again what it was', [P({}, T('x')), P(T('x'), {}), P(T('x'), T('y')), P(T('x'), T('x'))]);
  const shape = (key) => ({ conv: 'c', key, at: 1 }), A = VR.narrowerRuns(S({ approved: { e: { n: 1, lastAt: 1, items: ['i'], shapes: [shape('k1')] } }, revoked: [] }), S({ approved: { e: { n: 2, lastAt: 2, items: ['i', 'j'], shapes: [shape('k1'), shape('k2')] } }, revoked: [shape('r')], hours: { h: [1, 2] } }));
  ok(A.stays.policyApproved.e.shapes.map((x) => x.key).join() === 'k1' && A.stays.policyApproved.e.n === 2 && A.less && A.gave.size === 0 && A.stays.policyRevoked.length === 1 && A.stays.policyHours.h.length === 2, 'what the judge approved and the disk does not know of is judged again; a Revoke and the count of the hour stay', A.stays);
  const row = (o) => ({ conv: 'c', key: 'k', entries: ['a', 'b'], until: null, ...o }), L = (d, m) => { const r = VR.narrowerRuns(S({ always: d }), S({ always: m })); return `${r.stays.always.map((x) => `${x.entries.join('+')} ${x.until}`).join() || '-'} gave ${r.gave.size} took ${r.took.size}`; };
  ok([L([], [row()]), L([row()], []), L([row({ until: 9 })], [row()]), L([row()], [row({ entries: ['a'] })])].join(' ; ') === '- gave 2 took 0 ; - gave 0 took 2 ; a+b 9 gave 2 took 0 ; a null gave 0 took 1', 'an «always» row of before the grants: a new one goes, one taken out stays out, a longer one is as short as it was', [L([], [row()]), L([row()], []), L([row({ until: 9 })], [row()]), L([row()], [row({ entries: ['a'] })])]);
}

console.log('B a person\'s act on the run list is answered once it is on the disk');
const reads = { is: (w) => w.is(), policy: (w) => ((w.facts().use || {}).policy || {}).text || 'no policy', approved: (w) => `${((w.facts().use || {}).approved || { n: 0 }).n} approved`, mine: (w) => { const m = ((w.facts().use || {}).to || []).find((x) => x.key === CID); return !m ? 'no member' : m.paused ? 'paused' : 'let through'; } };
const member = (cid) => (w) => must(w.use.addMember(w.one.id, { kind: 'conversation', key: cid, name: cid }, { hosts: ['api.tts.example'], until: null, source: 'request' }, { by: 'user' }), 'a member');
/** the entry is on by a press for another conversation, and this one's older permission there is paused */
const pausedMember = async (w) => {
  member(CID)(w); w.g.lands(); const q = must(await w.door.request({ caller: { conversationId: OTHER, sessionKey: `claude:${OTHER}`, name: OTHER, cwd: path.join(w.g.dir, 'work'), scope: OTHER }, entry: w.one.ref, purpose: 'to call it', standing: true, hosts: ['other.example'], cwd: path.join(w.g.dir, 'work') }), 'the request');
  must((await asked(() => w.door.answerRequest(q.askId, { answer: 'standing', reauthed: true, person: true }))).body, 'its Allow');
};
const approvedOnce = async (w) => { must(w.turned(true), 'on'); must(w.door.setPolicy({ id: w.one.id, text: POLICY, reauthed: true }), 'the policy'); w.takes(); const b = await (await runs(w)).ends(); if (!b.r || !b.r.ok) throw new Error(`the harness: the judge's run ${b.r ? b.r.code : 'asked'}`); };
const ACTS = [
  ['the switch on', () => { }, (w) => w.turned(true), 'is', 'waiting, on | saved, on | on', 'waiting, on | 503 not_written (given), off | off'],
  ['the switch off', (w) => must(w.turned(true), 'on'), (w) => w.turned(false), 'is', 'waiting, off | saved, off | off', 'waiting, off | 503 not_written (taken), off | off'],
  ['a policy', (w) => must(w.turned(true), 'on'), (w) => w.door.setPolicy({ id: w.one.id, text: POLICY, reauthed: true }), 'policy', `waiting, ${POLICY} | saved, ${POLICY} | ${POLICY}`, `waiting, ${POLICY} | 503 not_written (given), no policy | no policy`],
  ['a policy cleared', (w) => { must(w.turned(true), 'on'); must(w.door.setPolicy({ id: w.one.id, text: POLICY, reauthed: true }), 'the policy'); }, (w) => w.door.setPolicy({ id: w.one.id, text: '' }), 'policy', 'waiting, no policy | saved, no policy | no policy', 'waiting, no policy | 503 not_written (taken), no policy | no policy'],
  ['a Revoke of what the judge approved', approvedOnce, (w) => w.door.revokeApprovals({ id: w.one.id }), 'approved', 'waiting, 0 approved | saved, 0 approved | 0 approved', 'waiting, 0 approved | 503 not_written (taken), 0 approved | 0 approved'],
  ['a paused permission let through again (↻)', pausedMember, (w) => w.door.resumeGrant({ id: w.one.id, principal: ((w.facts().use || {}).to || []).find((x) => x.key === CID).principal, reauthed: true }), 'mine', 'waiting, let through | saved, let through | let through', 'waiting, let through | 503 not_written (given), paused | paused'],
];
/** the disk has the write in its hands as the person acts → what was so while it waited | what was answered, and what is so in memory by then | what the next start reads once the disk took all */
const acts = (first, act, by, { lands = true, D } = {}) => H.leg(async () => {
  const w = await world({ D }); await first(w); w.takes(); w.hold(); let a = null; const p = asked(() => act(w)).then((r) => { a = r; }); await w.inHand(); await turn();
  const then = `${a ? 'answered' : 'waiting'}, ${reads[by](w)}`; if (!lands) w.refuses(true); w.lift(); await p; if (!lands) await w.refused(); await turn(); const now = `${said(a)}, ${reads[by](w)}`; w.takes(); return `${then} | ${now} | ${reads[by](await w.again())}`;
})();
{
  const got = await Promise.all(ACTS.map(([, first, act, by]) => Promise.all([acts(first, act, by), acts(first, act, by, { lands: false })])));
  for (const [i, [name, , , , landed, no]] of ACTS.entries()) { ok(got[i][0] === landed, `${name}: in memory at once, answered once it is on the disk, and there at the next start`, got[i][0]); ok(got[i][1] === no, `…the disk refuses it: ${no.includes('(given)') ? 'it is as it was before, in memory and at the next start' : 'it stays in effect, and is written by itself'}, and the answer says so`, got[i][1]); }
  const DEAF = copy('nobody-hears', ['if (GS.note(act) || pressActs) asked.add(act);', '']), STAYS = copy('memory-stays', ['    if (!less) return;\n', '    return;\n']);
  const red = await Promise.all([acts(ACTS[0][1], ACTS[0][2], 'is', { D: DEAF, lands: false }), acts(ACTS[0][1], ACTS[0][2], 'is', { D: STAYS, lands: false })]);
  ok(red[0].startsWith('answered, on | saved, '), 'RED (nobody waits): the person hears that it is on before the disk has a byte of it, and the disk refuses it', red[0]);
  ok(red[1] === 'waiting, on | 503 not_written (given), on | on', 'RED (memory is left as it is): the person hears that it was not saved, and agents may use it from then on', red[1]);
  // the writer's thread is lost with the write in its hands: nothing refused it, the same is made again by the next thread, and nothing is taken back in between
  const lost = (D) => H.leg(async () => { const w = await world({ D }); w.takes(); w.g.S.die(RUNS); const a = await asked(() => w.turned(true)), now = `${said(a)}, ${w.is()}`; w.takes(); return `${now} | ${(await w.again()).is()}`; })();
  const [l, lRed] = await Promise.all([lost(), lost(copy('a-lost-thread-refuses', ["    if (err && err.code === 'EDROPPED') return;", '    ']))]);
  ok(l === 'saved, on | on', 'the switch on, the writer\'s thread lost with it: it is written again, and the person hears that it is on', l);
  ok(lRed.startsWith('503 not_written (given), off'), 'RED (a lost thread is taken for a refusal): what was given is taken back, and the person hears that it was not saved', lRed);
  // THE PAGE'S SWITCH (src/lib/vault-window.js setRun, its own text) after a press that the disk refuses: it shows what stands
  const WIN = fs.readFileSync(path.join(REPO, 'src/lib/vault-window.js'), 'utf8'), UT = fs.readFileSync(path.join(REPO, 'src/lib/utils.js'), 'utf8'), HALF = (/^export (function halfStands\(r\) \{.*\})$/m.exec(UT) || [])[1];
  const from = WIN.indexOf('  async function setRun(row, box) {'), text = WIN.slice(from, WIN.indexOf('\n  }\n', from) + 4), LINE = 'const half = halfStands(r); if (half) row.run = { ...(row.run || {}), open: on };';
  const press = async (code, on, answer) => { const toasts = [], none = () => { }; const setRun = new Function('fetchJson', 'revealLeftMs', 'askRevealPassword', 'revealHeaders', 'forgetReveal', 'revealWords', 'showToast', 't', `${HALF}\n${code}\nreturn setRun;`)(async () => answer, () => 1, none, () => ({}), none, (r) => r.error || r.code, (m) => toasts.push(m), (x) => x);
    const row = { id: 'x', run: { open: !on } }, box = { checked: on }; await setRun(row, box); return `the switch ${box.checked ? 'on' : 'off'}, its row ${row.run.open ? 'on' : 'off'}${toasts.length === 1 ? '' : `, ${toasts.length} told`}`; };
  const refused = (first, on) => H.leg(async () => { const w = await world(); if (first) must(w.turned(true), 'on'); w.takes(); w.hold(); const p = asked(() => w.turned(on)); await w.inHand(); w.refuses(true); w.lift(); const r = (await p).body; w.takes(); return r; })();
  const [off, on] = await Promise.all([refused(true, false), refused(false, true)]), pages = [await press(text, false, off), await press(text, true, on), await press(anchored(text, LINE, 'const half = false;', 'the half unread'), false, off)];
  ok(!!HALF && from > 0 && pages[0] === 'the switch off, its row off' && pages[1] === 'the switch off, its row off', 'the page\'s switch, the disk refusing: switched off it stays off (the hub keeps what was taken away), switched on it goes back to off', { pages, off: off && off.grantHalf, on: on && on.grantHalf });
  ok(pages[2] === 'the switch on, its row on', 'RED (the page does not read which half stands): the person hears that it is off, beside a switch that is drawn on', pages[2]);
  // a run that comes while what lets it through is on its way: it waits for that, and what is not on the disk lets nothing through
  const SWITCH = [(w) => member(CID)(w), (w) => w.turned(true)], RESUME = [pausedMember, (w) => w.door.resumeGrant({ id: w.one.id, principal: ((w.facts().use || {}).to || []).find((x) => x.key === CID).principal, reauthed: true })];
  const TEXT = [(w) => must(w.turned(true), 'on'), (w) => w.door.setPolicy({ id: w.one.id, text: POLICY, reauthed: true })];
  const meets = ([first, act], how, D) => H.leg(async () => {
    const w = await world({ D, bookMs: how === 'stands' ? 40 : 6000 }); await first(w); w.takes(); w.hold(); const p = asked(() => act(w)); await w.inHand(); const b = await runs(w); for (let n = 0; n < 6; n++) await turn(); const early = b.r ? (b.r.ok ? `ran by ${b.r.by}` : b.r.code) : 'waits';
    if (how === 'stands' || D) await b.ends(); if (how === 'refused') w.refuses(true); w.lift(); await b.ends(); const e = b.r ? (b.r.ok ? `ran by ${b.r.by}` : b.r.code) : 'asks'; await p; b.gone.abort(); await b.p; w.takes(); return `${early}, ${e}`;
  })();
  const NOW = copy('memory-lets-through', ['    if (spec.refs.some((r) => inAir(r.id))) {', '    if (false) {'], ['const d = load(); if (!d || d !== way.now || !owes()) return d;', 'return load();']), WAITS = copy('waited-for-alone', ['const d = load(); if (!d || d !== way.now || !owes()) return d;', 'return load();']);
  const used = await Promise.all([SWITCH, RESUME, TEXT].map((k) => Promise.all(['lands', 'refused', 'stands'].map((how) => meets(k, how)))));
  ok(used.every((k) => k.slice(0, 2).every((x) => x.startsWith('waits, '))), 'a run that needs a switch, a ↻ or a policy that is on its way to the disk waits for it', used);   // (the third one's wait is short on purpose: a slow machine finds it over)
  ok(used[0].map((x) => x.split(', ')[1]).join() === 'ran by grant,entry_not_runnable,entry_not_runnable', 'the switch: it is there, and the run goes; the disk refuses it, or has it in its hands yet when the wait is over: the entry is off for this run', used[0]);
  ok(used[1].map((x) => x.split(', ')[1]).join() === 'ran by grant,asks,asks' && used[2].map((x) => x.split(', ')[1]).join() === 'ran by policy,asks,asks', 'a ↻ and a policy: there, the run goes by it; not there, the person is asked', used.slice(1));
  const early = await Promise.all([meets(SWITCH, 'refused', NOW), meets(RESUME, 'refused', NOW), meets(SWITCH, 'stands', WAITS)]);   // (a policy has a second guard: the judge's count goes into the same file, and is waited for)
  ok(early.every((x) => x.endsWith('ran by grant')), 'RED (memory lets it through, or what is not there when the wait is over does): the value is used under a switch, or a ↻, that its owner then hears was not saved', early);
  // a refused act is in the audit as one
  const lines = await H.leg(async () => { const w = await world(); w.takes(); w.refuses(true); const r = await asked(() => w.turned(true)); await w.refused(); await until(() => w.lines('vault-run-not-saved').length, 'the audit\'s line'); w.takes(); return `${said(r)}: ${w.lines('vault-run-switch').length} switched, ${w.lines('vault-run-not-saved').map((l) => `${(l.entries || []).length} not saved, ${l.why}`).join(' + ')}`; })();
  ok(lines === '503 not_written (given): 1 switched, 1 not saved, EIO', 'the audit has the line of the switch, and behind it the one that says it was not saved', lines);
}

console.log('C several acts while the disk has none of them');
{
  /** `list`: the acts in their order, each while the first one's write is in the disk's hands; the disk refuses it → what each was told | what is so then | what the next start reads */
  const both = (first, list, show, D) => H.leg(async () => { const w = await world({ D }); await first(w); w.takes(); w.hold(); const ps = [asked(() => list[0](w))]; await w.inHand(); for (const a of list.slice(1)) ps.push(asked(() => a(w))); await turn(); w.refuses(true); w.lift(); const r = (await Promise.all(ps)).map(said); await w.refused(); const now = show(w); w.takes(); return `${r.join(' + ')} | ${now} | ${show(await w.again())}`; })();
  const on = (w) => must(w.turned(true), 'on'), off = (w) => w.turned(false), back = (w) => w.turned(true), is = (w) => w.is();
  const DISK = copy('over-the-disk-alone', ['way.low = narrower(way.low || d, d).stays;', 'way.low = narrower(way.disk || d, d).stays;']);
  const [x, r] = await Promise.all([both(on, [off, back], is), both(on, [off, back], is, DISK)]);
  ok(x === '503 not_written (taken) + 503 not_written (given) | off | off', 'an entry switched off and on again while the disk takes neither: the one is told that it is off, the other that this was not saved, and it is off', x);
  ok(r.startsWith('503 not_written (taken) + ') && r.endsWith(' | on | on'), 'RED (over what the disk has alone): whoever switched it off was told that it is off, and it is on', r);
  // the same act twice, a moment apart: the second one finds nothing to change, and that is not «saved»
  const twice = (D) => H.leg(async () => { const w = await world({ D }); on(w); w.takes(); w.hold(); let b = null; const p = asked(() => off(w)); await w.inHand(); const q = asked(() => off(w)).then((v) => { b = v; }); await turn(); const then = b ? 'answered' : 'waiting'; w.lift(); await p; await q; return `${then}, then ${said(b)}`; })();
  const t = await Promise.all([twice(), twice(copy('already-is-saved', ['{ if (owes()) heard([key]); return { ok: true, id: key, open: wasRun, already: true }; }', 'return { ok: true, id: key, open: wasRun, already: true };']))]);
  ok(t[0] === 'waiting, then saved' && t[1] === 'answered, then saved', 'switched off from two windows a moment apart: the second one waits as well (RED: it hears «saved» at once, while the disk has nothing)', t);
  // the first act lands, the one behind it is refused: what landed stays
  const behind = await H.leg(async () => { const w = await world(); w.takes(); w.hold(); const p = asked(() => w.turned(true)); await w.inHand(); const q = asked(() => w.turned(true, w.two)); await turn(); w.next(); await w.inHand(); const a = said(await p); w.refuses(true); w.lift(); const b = said(await q); await w.refused(); const now = `${w.is()} ${w.is(w.two)}`; w.takes(); const n = await w.again(); return `${a} + ${b} | ${now} | ${n.is()} ${n.is(n.two)}`; })();
  ok(behind === 'saved + 503 not_written (given) | on off | on off', 'one entry\'s switch lands and the next one\'s is refused: the first stays on', behind);
  // the most entries that may be on is one here: the switch of the second turns the first one off
  const cap = (lands, D) => H.leg(async () => { const w = await world({ D, entryMax: 1 }), OFF = /switched off/; must(w.turned(true, w.two), 'on'); w.takes(); w.hold(); const p = asked(() => w.turned(true)); await w.inHand(); await turn(); const then = `${w.is()} ${w.is(w.two)}, ${w.told(OFF)} told`; if (!lands) w.refuses(true); w.lift(); const r = said(await p); if (!lands) await w.refused(); await turn(); return `${then} | ${r} | ${w.is()} ${w.is(w.two)}, ${w.told(OFF)} told`; })();
  const c = await Promise.all([cap(true), cap(false), cap(false, copy('told-at-once', ['const told = offNews.filter((n) => n.seq <= way.landed); offNews = offNews.filter((n) => n.seq > way.landed);', 'const told = offNews; offNews = [];']))]);
  ok(c[0] === 'on off, 0 told | saved | on off, 1 told' && c[1] === 'on off, 0 told | 503 not_written (given) | off on, 0 told', 'a switch that needs another entry\'s room: saved, the person is told which one went off; refused, that one is on again and nobody is told a thing that is not so', c.slice(0, 2));
  ok(c[2] === 'on off, 1 told | 503 not_written (given) | off on, 1 told', 'RED (told at the press): For you says that the entry was switched off, and it is on', c[2]);
  // a request's press switches an entry on that was never on; its switch lands, its permission does not, and the disk takes none of the way back. Then another entry is switched on, and refused: that one alone goes back
  const never = (D) => H.leg(async () => {
    const w = await world({ D }), who = { conversationId: CID, sessionKey: `claude:${CID}`, name: CID, cwd: path.join(w.g.dir, 'work'), scope: CID }, q = must(await w.door.request({ caller: who, entry: w.one.ref, purpose: 'to call it', standing: true, hosts: ['api.tts.example'], cwd: who.cwd }), 'the request');
    w.takes(); w.g.hang('grants.json'); const p = asked(() => w.door.answerRequest(q.askId, { answer: 'standing', reauthed: true, person: true })); await w.g.hangs('grants.json'); await until(() => !w.g.W.pending(w.F), 'the switch to land'); const on = w.is();
    w.refuses(true); w.g.fails(true, 'grants.json'); w.g.lift('grants.json'); const a = said(await p); await w.refused(); await turn(); const back = w.is(); const b = said(await asked(() => w.turned(true, w.two))); await turn(); const now = `${w.is()} ${w.is(w.two)}`; w.takes(); const n = await w.again(); return `${on}, ${/not_written/.test(a) ? 'not saved' : a}, ${back} | ${b} | ${now} | ${n.is()} ${n.is(n.two)}`;
  })();
  const nv = await Promise.all([never(), never(copy('any-way-off-is-room', ['return roomed.has(id) && !!rowOf(', 'return !!rowOf(']))]);
  ok(nv[0] === 'on, not saved, off | 503 not_written (given) | off off | off off', 'an entry that a press had switched on, and that went back with it, stays off when the next switch is refused', nv[0]);
  ok(/\| on off \| on off$/.test(nv[1]), 'RED (whatever is off without a switch of its own made room): the refusal of another entry\'s switch turns it on again, and nobody is told', nv[1]);
  // the file does not verify: every entry is off, and what another conversation was given on its own entry is paused, till a person's act is on the disk
  const torn = (lands, D) => H.leg(async () => {
    const w0 = await world({ D }); must(w0.turned(true), 'on'); w0.takes(); fs.writeFileSync(w0.F, fs.readFileSync(w0.F, 'utf8').replace(/"mark": "[0-9a-f]{4}/, '"mark": "0000')); const w = await world({ D, dir: w0.g.dir }), all = () => (w.facts(w.two).paused ? 'closed' : 'trusted'), was = `${w.is()} ${all()}`;
    w.hold(); const p = asked(() => w.turned(true)); await w.inHand(); if (!lands) w.refuses(true); w.lift(); const a = said(await p); if (!lands) await w.refused(); await turn(); const now = `${w.is()} ${all()}`; w.takes(); return `${was} | ${a} | ${now} | ${w.is()} ${all()}`;
  })();
  const tn = await Promise.all([torn(true), torn(false), torn(false, copy('a-press-is-trust', ["log(`data/${STORE_FILE} was not saved (${why || 'not yet'})", "delete d.refused; delete way.low.refused; log(`data/${STORE_FILE} was not saved (${why || 'not yet'})"]))]);
  ok(tn[0] === 'off closed | saved | on trusted | on trusted' && tn[1] === 'off closed | 503 not_written (given) | off closed | off trusted', 'a list that could not be trusted: a switch that lands makes it anew; one that is refused leaves it closed, as the file is, till a write of it is there', tn.slice(0, 2));
  ok(tn[2] === 'off closed | 503 not_written (given) | off trusted | off trusted', 'RED (the press alone makes it trusted): what was paused with it goes on, over a file that nobody can vouch for', tn[2]);
}

console.log('D the vault is locked while a change is on its way');
{
  const REFUSED = /could not be trusted/, state = (w) => `${w.is()}, ${w.told(REFUSED)} warned`;
  /** switched on, locked before the disk has it, and unlocked `when`: 'before' the disk takes it, or 'after' */
  const locked = (when, D) => H.leg(async () => { const w = await world({ D }); must(w.turned(true, w.two), 'on'); w.takes(); w.hold(); const p = asked(() => w.turned(true)); await w.inHand(); w.vault.lock(); if (when === 'after') { w.lift(); await p; await turn(); } await w.vault.unlock(PW); const now = state(w); w.lift(); const r = said(await p); w.takes(); return `${now} | ${r} | ${state(w)} | ${(await w.again()).is()}`; })();
  const L = await Promise.all([locked('before'), locked('after'), locked('before', copy('the-file-is-read', ['    if (owes()) {   // row B-574d', '    if (false) {   // row B-574d']))]);
  ok(L[0] === 'on, 0 warned | saved | on, 0 warned | on' && L[1] === L[0], 'locked, and unlocked before the disk has it or after: the switch stands, and is on the disk', L.slice(0, 2));
  ok(L[2].startsWith('off, 1 warned | '), 'RED (the unlock reads the file): it reads as an older copy, every entry is off, and For you warns of a store that cannot be trusted', L[2]);
  // …and the disk refuses it while the vault is locked, when nothing can be marked: memory goes back all the same, and what was taken away beside it is written at the next unlock
  const shut = (D) => H.leg(async () => { const w = await world({ D }); must(w.turned(true, w.two), 'on'); w.takes(); w.hold(); const p = asked(() => w.turned(false, w.two)); await w.inHand(); const q = asked(() => w.turned(true)); await turn(); w.vault.lock(); w.refuses(true); w.lift(); const r = `${said(await p)} + ${said(await q)}`; await w.refused(); await turn(); await w.vault.unlock(PW); const now = `${w.is()} ${w.is(w.two)}`; w.takes(); const n = await w.again(); return `${r} | ${now} | ${n.is()} ${n.is(n.two)}`; })();
  const s = await Promise.all([shut(), shut(copy('never-marked-again', ['if (!way.text) hand(); carryOwed = true;', 'carryOwed = true;']))]);
  ok(s[0] === '503 not_written (taken) + 503 not_written (given) | off off | off off', 'one entry switched off and another one on, the vault locked, the disk refuses: neither is on after the unlock, and the file says so', s[0]);
  ok(s[1] === '503 not_written (taken) + 503 not_written (given) | off off | off on', 'RED (nothing marks it at the unlock): the file keeps the entry on that the person switched off, and the next start has it', s[1]);
  // another vault by then: what the one before it marked is not this one's word
  const other = (D) => H.leg(async () => { const w = await world({ D }), mac = w.vault.macOf.bind(w.vault); w.takes(); w.hold(); const p = asked(() => w.turned(true)); await w.inHand(); w.vault.lock(); w.vault.macOf = (label, body) => (label === DOOR.MARK_LABEL ? mac(label, `another vault ${body}`) : mac(label, body)); await w.vault.unlock(PW); const now = w.is(); w.lift(); await p; return now; })();
  const o = await Promise.all([other(), other(copy('any-mark-will-do', ['if (way.key && way.key.mark === vault.macOf(MARK_LABEL, way.key.body)) {', 'if (way.key) {']))]);
  ok(o[0] === 'off' && o[1] === 'on', 'a vault with another key by then does not take over what is on its way (RED: the switch of the one before it is on there)', o);
}

console.log('E the policy judge is asked once its count of the hour is on the disk');
{
  const desk = async (more = {}) => { const w = await world(more); must(w.turned(true), 'on'); must(w.door.setPolicy({ id: w.one.id, text: POLICY, reauthed: true }), 'the policy'); w.takes(); return w; };
  const slots = (w) => { w.takes(); const h = JSON.parse(fs.readFileSync(w.F, 'utf8')).policyHours || {}; return Object.values(h).reduce((n, l) => n + l.length, 0); }, UNSAVED = /its count of the hour could not be saved/;
  const end = (w, b) => (b.r ? (b.r.ok ? `ran by ${b.r.by}` : b.r.code) : `asks${UNSAVED.test(b.card.detail || '') ? ', for the count could not be saved' : ''}`);
  const judged = (then, more = {}) => H.leg(async () => { const w = await desk(more); w.hold(); const b = await runs(w); await w.inHand(); await turn(); await turn(); const early = w.judged; await then(w, b); await b.ends(); const e = end(w, b), n = w.judged; return `${early} asked, then ${n}: ${e}, ${slots(w)} booked`; })();
  const lands = (w) => w.lift(), no = async (w) => { w.refuses(true); w.lift(); await w.refused(); }, off = (w) => { must(w.turned(false), 'off'); w.lift(); }, gone = (w, b) => { b.gone.abort(); w.lift(); }, never = () => { };
  const AT_ONCE = copy('asked-at-once', ['else if (!(await onDisk(bookMs)) || !stands()', 'else if (!stands()']), UNASKED = copy('not-asked-again', ['(await onDisk(bookMs)) || !stands() ||', '(await onDisk(bookMs)) ||']);
  const [a, b, c, d, e, r1, r2] = await Promise.all([judged(lands), judged(no), judged(off), judged(never, { bookMs: 40 }), judged(gone), judged(no, { D: AT_ONCE }), judged(off, { D: UNASKED })]);
  ok(a === '0 asked, then 1: ran by policy, 1 booked', 'the count is on its way: nobody is asked yet; it is there: the judge is asked, the run goes, and the hour counts it', a);
  ok(b === '0 asked, then 0: asks, for the count could not be saved, 0 booked', 'the disk refuses the count: the judge is not asked, the card says why, and the hour does not count it', b);
  ok(d === b, '…and the same where the disk has not taken it within the bound', d);
  ok(c.startsWith('0 asked, then 0: entry_not_runnable'), 'the entry is switched off while the count is on its way: nobody is asked, and the run is refused by what stands now', c);
  ok(e === '0 asked, then 0: caller_gone, 0 booked', 'whoever ran the command is gone by then: nobody is asked, and the hour does not count it', e);
  ok(r1.startsWith('1 asked, then 1: ran by policy'), 'RED (asked at once): a run goes by a count that is on no disk', r1);
  ok(r2.startsWith('0 asked, then 1: '), 'RED (not looked at again): the judge is asked for an entry that its owner has switched off', r2);
}

console.log('F the «always» rows of before the grants leave the file once it is written, and their line says so');
{
  const carried = (lands) => H.leg(async () => {
    const w = await world(), key = VR.shapeKeyOf(VR.shapeOf(must(VR.planOf({ argv: ['curl', API], env: [['T', w.one.ref]], file: [], resolved: path.join(BIN, 'curl'), templates: {} }), 'the plan'))), body = JSON.stringify({ v: 1, gen: 1, runnable: [w.one.id], always: [{ conv: CID, key, until: null, entries: [w.one.id], at: 1, by: 'user' }] });
    fs.writeFileSync(w.F, JSON.stringify({ ...JSON.parse(body), mark: w.vault.macOf(DOOR.MARK_LABEL, body) })); w.refuses(!lands); w.is(); await until(() => (lands ? w.lines('vault-run-always-carried').length : w.g.S.applied(RUNS).includes('fail')), 'the carry'); await until(() => w.lines('vault-run-always-carried').length, 'its line');
    const l = w.lines('vault-run-always-carried')[0], left = JSON.parse(fs.readFileSync(w.F, 'utf8')).always.length; w.takes(); return `${l.carried} carried, saved ${l.saved}, ${left} left, then ${JSON.parse(fs.readFileSync(w.F, 'utf8')).always.length}`;
  })();
  const f = await Promise.all([carried(true), carried(false)]);
  ok(f[0] === '1 carried, saved true, 0 left, then 0' && f[1] === '1 carried, saved false, 1 left, then 0', 'taken: the row is out of the file, and the line says that it is saved; refused: the line says that it is not, and the next write takes it out', f);
}
clearInterval(HOLD); H.over();
report();
