#!/usr/bin/env node
// test-billing-answer-names — B-54e3 (主开发 r17942 (b)): AN ANSWER OF THE MODEL ASKS WHO PAYS, NOT WHETHER THAT SIGN-IN IS STILL GOOD.
// Each answer notes which model it asked of which account (noteTurnAsk) and prices itself (liveCostKeyFor). Both use the account's NAME
// alone, and the name is the link's whatever the member's sign-in files say; both had those files read. Now they are not asked for.
// THE TABLE: every scene of billing-slot-world.mjs and every way the name or the sign-in can be wrong, with a request that left just now and one that left
// before the last move. In each case the engine is set against its own text with the sign-in asked for again: THE SAME ACCOUNT, by name, in
// all three places it is written, and not one read of a sign-in file, where the other reads them.
// Every account and token is made up; each world is a temp folder of its own; nothing is spawned.
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { conv, tick, withExports, worldOf } from './billing-slot-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker();
const quiet = async (fn) => { const o = console.log, w = console.warn, e = console.error; console.log = () => { }; console.warn = () => { }; console.error = () => { }; try { return await fn(); } finally { console.log = o; console.warn = w; console.error = e; } };
const ENG_REL = 'src/server/usage-pool-engine.js', engText = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8'), { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const M = mutantCopies('billing-answer-names', REPO), engX = M.load(ENG_REL, withExports(engText), 'exports'), { world, COST_SCENES } = worldOf({ name: 'billing-answer-names', engX });

const ASK_AT = 'requestSlotFor(session, Date.now(), { login: false })', COST_AT = '{ requestOutAt: handed ? opts.requestOutAt : null, login: false }', NAME_AT = '  const slot = login ? validateBillingSlot(poolId, linkedId) : {';
const engAsks = M.load(ENG_REL, anchored(anchored(withExports(engText), ASK_AT, 'requestSlotFor(session, Date.now(), { login: true })', 'noteTurnAsk has the sign-in read again'), COST_AT, '{ requestOutAt: handed ? opts.requestOutAt : null, login: true }', 'liveCostKeyFor has the sign-in read again'), 'answer-asks-sign-in');
const engDefault = M.load(ENG_REL, anchored(withExports(engText), NAME_AT, '  if (!login) linkedId = accounts.poolCurrent(poolId);   /* RED: the name without the sign-in is the pool default\'s */\n' + NAME_AT, 'the name alone is the default\'s'), 'answer-names-default');
const SIGN_IN = new Set(['.credentials.json', '.claude.json', 'auth.json']);
const B_DIR = (w) => w.am.subDir(w.id.B);
/** a conversation on B by a link of its own, the pool's default A; `then` = what is wrong with it */
const onB = (then) => async (W) => { const w = W(), sid = 'sess-diff-an'; w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick(); w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }); await tick(); const s = conv(w, sid); await then(w, s, sid); return { w, s }; };
const plain = (AMC) => world({ AMC }), codex = (AMC) => world({ AMC, backend: 'codex' });
const relink = (w, sid, how) => { const at = w.am.sessionPoolLinkPath(w.P, sid); fs.unlinkSync(at); how(at); };
const CASES = [...COST_SCENES.map((sc) => ({ scene: true, what: `${sc.key}: ${sc.what}`, make: sc.make, W: sc.W })),
  { what: 'the member\'s sign-in file is gone', early: true, W: plain, make: onB((w) => fs.rmSync(path.join(B_DIR(w), '.credentials.json'))) },
  { what: 'the member\'s sign-in has run out', W: plain, make: onB((w) => fs.writeFileSync(path.join(B_DIR(w), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: ['tok', 'old'].join('-'), refreshToken: ['r', 'old'].join('-'), expiresAt: 1, refreshTokenExpiresAt: 1, subscriptionType: 'max' } }), { mode: 0o600 })) },
  { what: 'the member\'s sign-in file does not read (a folder stands there)', W: plain, make: onB((w) => { const f = path.join(B_DIR(w), '.credentials.json'); fs.rmSync(f); fs.mkdirSync(f); }) },
  { what: 'the member must sign in again', W: plain, make: onB((w) => { w.am._state.accounts.find((x) => x.id === w.id.B).reloginAsk = { at: Date.now() }; }) },
  { what: 'the member was taken off the pool\'s list, its link still there', W: plain, make: onB((w) => { w.am._state.accounts.find((x) => x.id === w.P).members = [w.id.A]; }) },
  { what: 'the link does not read (a file stands there)', W: plain, make: onB((w, s, sid) => relink(w, sid, (at) => fs.writeFileSync(at, 'no link'))) },
  { what: 'the link names an account nobody knows', W: plain, make: onB((w, s, sid) => relink(w, sid, (at) => fs.symlinkSync(path.join(path.dirname(B_DIR(w)), 'sub-nobody'), at))) },
  { what: 'its link is gone: the pool\'s default answers', W: plain, make: onB((w, s, sid) => relink(w, sid, () => { })) },
  { what: 'its link and the pool\'s default are gone', W: plain, make: onB((w, s, sid) => { relink(w, sid, () => { }); fs.unlinkSync(w.am.subDir(w.P)); }) },
  { what: 'the slot record is held', early: true, W: plain, make: onB((w) => { w.app.locals.slotTransitions.all = () => { throw Object.assign(new Error('a placed held slot ledger'), { code: 'ELEDGERHELD' }); }; }) },
  { what: 'a pool bound to its members (it has no link by design)', W: plain, make: async (W) => { const w = W(); w.am.memberBoundPool = (a) => !!a && a.id === w.P; return { w, s: conv(w, 'sess-diff-an-bound') }; } },
  { what: 'a Codex process whose member nothing names', W: codex, make: async (W) => { const w = W(); return { w, s: conv(w, 'sess-diff-an-cx', { createdAt: 1 }) }; } },
  { what: 'a conversation of one account, no pool', W: plain, make: async (W) => { const w = W(); return { w, s: conv(w, 'sess-diff-an-own', { _accountId: w.id.B }) }; } },
  { what: 'a conversation of the machine\'s own login', W: plain, make: async (W) => { const w = W(); return { w, s: conv(w, 'sess-diff-an-machine', { _accountId: null }) }; } },
];
let n = 0;
const REC = () => ({ type: 'assistant', requestId: 'req-an-' + (++n), message: { id: 'm-an-' + n, role: 'assistant', model: 'claude-sonnet-4-5', usage: { input_tokens: 10, output_tokens: 5 }, content: [{ type: 'text', text: 'hi' }] } });
/** one answer of the model in one case, in a run of its own → the account in each place it is written, and the sign-in files read */
const answer = async (E, c, early) => {
  const { w, s } = await quiet(() => c.make(() => c.W(AccountManager)(E)));
  let rows = []; try { rows = w.am.slotTransitions.all(); } catch { }
  const last = rows[rows.length - 1]; await tick();
  s._lastRequestOutAt = early && last ? Number(last.at) - 1 : Date.now(); w.sessions.set(s._webuiId, s); await tick();
  const read = [], was = { openSync: fs.openSync, readFileSync: fs.readFileSync, statSync: fs.statSync };
  for (const k of Object.keys(was)) fs[k] = function (p, ...a) { if (typeof p === 'string' && SIGN_IN.has(path.basename(p))) read.push(path.basename(p)); return was[k].call(this, p, ...a); };
  let cost, name, slot, filed;
  try { cost = await quiet(() => { w.eng.noteModelRequest(s, REC()); return w.eng.liveCostKeyFor(s); }); name = read.length; await tick(); slot = await quiet(() => w.eng.requestSlotFor(s)); await tick(); filed = await quiet(() => w.eng.readingSlotFor({ ...s })); } finally { Object.assign(fs, was); }
  return { told: JSON.stringify({ asked: Object.entries(s._turnAsks || {}).map(([k, f]) => `${w.name(k)} for ${f}`), served: w.name(s._lastRequestMember), cost: w.name(cost) }), read: name, slotOk: slot ? slot.slotOk : 'no request known', filedOk: filed ? filed.slotOk : 'filed nowhere' };
};
const rows = [];
for (const c of CASES) for (const early of c.scene || c.early ? [false, true] : [false]) {
  const real = await answer(engX, c, early), asks = await answer(engAsks, c, early), dflt = c.scene ? await answer(engDefault, c, early) : null;
  rows.push({ what: `${c.what} · a request that left ${early ? 'before the last move' : 'just now'}`, early, real, asks, dflt });
}
for (const r of rows) console.log(`    ${r.real.told}  files ${r.real.read} (were ${r.asks.read})  · ${r.what}`);
const parts = rows.filter((r) => r.real.told !== r.asks.told);
ok(rows.length === CASES.length + CASES.filter((c) => c.scene || c.early).length && !parts.length, `THE SAME ACCOUNT in every case of the table (${rows.length}), in the place the two engines could part (under whom its model is noted) and in the two beside it (who served it, whom its cost is booked on)`, parts.map((r) => ({ what: r.what, now: r.real.told, was: r.asks.told })));
const reads = rows.filter((r) => r.real.read), were = rows.filter((r) => r.asks.read);
ok(!reads.length, 'NO SIGN-IN FILE IS READ by an answer, in any case of the table', reads.map((r) => `${r.what}: ${r.real.read}`));
ok(were.length >= 12, `CONTROL: the same answers with the sign-in asked for read it in ${were.length} of the cases (the watch sees it)`, were.length);
const named = (k) => rows.filter((r) => r.real.told.includes(k)).length;
ok(named('"cost":"A"') >= 5 && named('"cost":"B"') >= 5 && named('R (the provider)') >= 1 && named('"asked":[]') >= 3, `the table is no table of nobody: A is named in ${named('"cost":"A"')} cases, B in ${named('"cost":"B"')}, a provider in ${named('R (the provider)')}, nobody in ${named('"asked":[]')}`);
const bad = rows.filter((r) => !r.early && /sign-in file|sign-in has run out|sign in again|off the pool/.test(r.what) && !(r.real.slotOk === false && r.real.filedOk === false)), good = rows.filter((r) => r.what.startsWith('H1: ') && !(r.real.slotOk === true && r.real.filedOk === true));
ok(!bad.length && !good.length && rows.filter((r) => r.what.startsWith('H1: ')).length === 2, 'a READING still asks whether that sign-in is good: the same question with it says no where the file is gone, has run out or does not read, where the member must sign in again and where it is off the list; and yes where it is good, for a request that left before the last move too — both the request\'s own question and the place a reading is filed', { bad: bad.map((r) => [r.what, r.real.slotOk, r.real.filedOk]), good: good.map((r) => [r.what, r.real.slotOk, r.real.filedOk]) });
const red = rows.filter((r) => r.dflt && r.dflt.told !== r.asks.told);
ok(red.length >= 3 && red.every((r) => !r.early), `RED CONTROL (the name alone answered by the pool's default): the table parts in ${red.length} cases, each a conversation whose own link is not the default's`, red.map((r) => r.what));
report();
