#!/usr/bin/env node
// THE IDENTITY's ONE RECORD AND ONE COMPARISON (row B-87fd, unit 2 — src/account-identity.js, PURE). The step order, the conflict
// rule (r1477 [1]: a declared address that differs from the folder's is nobody's twin), and the laws over generated pairs whose
// TRUTH the generator knows — never a FALSE MERGE, never a PROVEN SPLIT, «unproven» only where no fact can tell. Every fact here is
// made up (example.invalid addresses, generated ids): a seat's or an organisation's id and a compared address are never a real one's.
// THE FOLDER's READ: each harness's folderIdentityOf over a sign-in folder as its CLI writes it, the kept facts' landing and
// AccountManager.identityRecordOf on the decision road — and the ids never leave memory (no row, push, finalize answer).
// ROUND wvjd20mpa's follow: strings only, the address alone case-folded, the seat's two parts kept apart, null for nothing handed;
// no default reader; ONE parse a landing; a config naming another login (or beside a long-lived token) names no seat; malformed
// files and tokens ⇒ null; a codex row through the product; a planted «one address is the same account» mutant.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';   // FIRST after node's own (§113); anchored(): the red controls' edits, by their anchors
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
// A HOME OF ITS OWN, said (scratch.mjs re-homes the suite too): AccountManager's home readers read only this
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-acid-home-'));
process.env.HOME = HOME;
process.env.CODEX_HOME = path.join(HOME, '.codex');
process.on('exit', () => { try { fs.rmSync(HOME, { recursive: true, force: true }); } catch { } });
const { identityRecordOf: R, sameAccount } = require(path.join(REPO, 'src/account-identity.js'));

// ── THE STEP ORDER, case by case ──
const c = (h, auth, declared = null) => R({ harness: h, declared, auth });
ok(sameAccount(c('claude', { email: 'a@example.invalid' }), c('codex', { email: 'a@example.invalid' })) === 'different', '1 a different harness ⇒ different, whatever the address');
ok(sameAccount(c('claude', { email: 'a@example.invalid' }, 'typo@example.invalid'), c('claude', { email: 'a@example.invalid' })) === 'unproven', '2 a row whose declared address differs from its folder\'s is NOBODY\'s twin — unproven, even beside its own folder\'s twin');
ok(R({ harness: 'claude', declared: 'typo@example.invalid', auth: { email: 'a@example.invalid' } }).conflict === true && R({ harness: 'claude', declared: 'A@Example.invalid', auth: { email: 'a@example.invalid' } }).conflict === false, '…the conflict is a DIFFERENT address, not a different case');
ok(sameAccount(c('claude', { seat: 's1', orgId: 'O1', email: 'a@example.invalid' }), c('claude', { seat: 's1', orgId: 'O1', email: 'b@example.invalid' })) === 'same' && sameAccount(c('claude', { seat: 's1', orgId: 'O1', email: 'a@example.invalid' }), c('claude', { seat: 's2', orgId: 'O1', email: 'a@example.invalid' })) === 'different', '3 both carry a seat ⇒ the seat decides alone (the same person in the same organisation ⇒ same; two persons ⇒ different, one address or not)');
ok(sameAccount(c('claude', { seat: 's1', orgId: 'O1' }), c('claude', { seat: 's1', orgId: 'O2' })) === 'different', '…a seat is the PAIR (person, organisation): one person in two organisations holds two seats ⇒ different');
ok(c('claude', { seat: 's1', email: 'a@example.invalid' }).seat === null, '…no organisation, no seat: a person\'s id alone is no seat');
ok(sameAccount(c('codex', { seat: 'a/b', orgId: 'c' }), c('codex', { seat: 'a', orgId: 'b/c' })) === 'different', '…the pair is compared PART BY PART (round wvjd20mpa (3)): a joined «a/b/c» would read both as one seat');
ok(sameAccount(c('codex', { seat: 'user-AbC1', orgId: 'ws-1' }), c('codex', { seat: 'user-abc1', orgId: 'ws-1' })) === 'different' && sameAccount(c('codex', { email: 'a@example.invalid', orgId: 'ws-A' }), c('codex', { email: 'a@example.invalid', orgId: 'ws-a' })) === 'different', '…a seat\'s and an organisation\'s id keep their CASE (codex user ids are mixed case): two ids that differ only in case are two');
ok(sameAccount(c('claude', { email: 'A@Example.invalid', orgId: 'O1' }), c('claude', { email: 'a@example.invalid', orgId: 'O1' })) === 'same' && sameAccount(c('claude', { email: 'a@example.invalid' }), c('claude', { email: 'b@example.invalid' })) === 'different', '4 both carry an address: one address (the ADDRESS alone case-folded) under ONE named organisation ⇒ same; two addresses ⇒ different');
ok(sameAccount(c('claude', { email: 'a@example.invalid', orgId: 'o1' }), c('claude', { email: 'a@example.invalid', orgId: 'o2' })) === 'different' && sameAccount(c('claude', { email: 'a@example.invalid', orgId: 'o1' }), c('claude', { email: 'a@example.invalid' })) === 'unproven', '…one address in two named organisations is two accounts; an organisation one row does not name ⇒ unproven (a false merge moves money, a missed one costs a turn)');
ok(sameAccount(c('claude', { orgId: 'o1' }), c('claude', { orgId: 'o1' })) === 'unproven' && sameAccount(c('claude', {}), c('claude', {})) === 'unproven', '5 an organisation alone (two seats of one Team look exactly like this), or nothing ⇒ unproven — never merged');
ok(sameAccount(c('claude', { seat: 's1', orgId: 'O1' }), c('claude', { email: 'a@example.invalid' })) === 'unproven', '…a seat on one side and an address on the other prove nothing together ⇒ unproven');
ok(sameAccount(null, c('claude', {})) === 'unproven', 'a missing record ⇒ unproven');
{ const typedOnly = (declared) => R({ harness: 'claude', declared, auth: { orgId: 'O1' } });   // a signed-out row: its folder names no address
  ok(typedOnly('typo-a@example.invalid').address === null && typedOnly('typo-a@example.invalid').conflict === false
    && sameAccount(typedOnly('typo-a@example.invalid'), c('claude', { email: 'a@example.invalid', orgId: 'O1' })) === 'unproven'
    && sameAccount(typedOnly('b@example.invalid'), c('claude', { email: 'b@example.invalid', orgId: 'O1' })) === 'unproven',
    'a TYPED address no folder confirms decides nothing — its typo splits no account, a colleague\'s address typed onto a signed-out row merges none (gate 1\'s find)'); }
// STRINGS ONLY, and nothing handed is no record (round wvjd20mpa (3), (4))
{ let threw = null, rs = [];
  try { rs = [R(null), R(), R('claude'), R(42)]; } catch (e) { threw = e.message; }
  ok(!threw && rs.every((x) => x === null), 'identityRecordOf with nothing handed (null, none, not an object) ⇒ null, never a throw', threw);
  const obj = c('claude', { seat: {}, orgId: {}, email: {} }), num = c('claude', { seat: 7, orgId: 7, email: 7 });
  ok([obj, num].every((x) => x.seat === null && x.org === null && x.address === null) && sameAccount(obj, c('claude', { seat: {}, orgId: {}, email: {} })) === 'unproven', 'STRINGS ONLY: an object or a number is no fact (two objects never read «same» as «[object Object]»)');
  ok(R({ harness: {}, auth: { email: 'a@example.invalid' } }).harness === null && R({ harness: 'claude', auth: 'not-an-object' }).address === null, '…a harness that is no string is none; facts that are no object are none'); }
ok(JSON.stringify(Object.keys(R({ harness: 'claude', declared: null, auth: { email: 'a@example.invalid', seat: 'S', orgId: 'O', accessToken: 'never-kept' } })).sort()) === JSON.stringify(['address', 'conflict', 'harness', 'org', 'seat']), 'the record carries exactly its five facts (nothing else of the folder\'s auth — no token)');

// ── THE LAWS over generated pairs (seeded): the truth is the generator's — over a module (the product's, or a planted copy) ──
const lawsOver = (mod) => {
  let seed = 0x87fd; const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
  let n = 0; const id = (p) => `${p}${++n}`;
  const persons = new Map();   // ONE person per address (its id as the folder names it): one person holds a seat in each organisation
  const personOf = (m) => { if (!persons.has(m)) persons.set(m, id('Person-')); return persons.get(m); };
  const account = ({ org = undefined, address = undefined } = {}) => { const m = address === undefined ? `${id('u')}@example.invalid` : address; return { harness: 'claude', seat: personOf(m), address: m, org: org === undefined ? id('Org-') : org }; };
  // a ROW shows a subset of its account's facts; `declared` may be its own address (a backfill), a typo, the OTHER row's account's
  // address (a colleague's, typed onto it), or none
  const rowOf = (a, other) => {
    const showSeat = rnd() < 0.5, showAddr = rnd() < 0.7, showOrg = !!a.org && rnd() < 0.6;
    const d = rnd(); const declared = d < 0.12 ? `typo-${a.address}` : d < 0.2 ? other.address : d < 0.3 ? a.address.toUpperCase() : null;
    return { record: mod.identityRecordOf({ harness: a.harness, declared, auth: { ...(showSeat ? { seat: a.seat } : {}), ...(showAddr ? { email: a.address } : {}), ...(showOrg ? { orgId: a.org } : {}) } }), account: a };
  };
  const KINDS = [
    () => { const a = account(); return [a, a]; },                                        // one account in two rows
    () => { const o = id('Org-'); return [account({ org: o }), account({ org: o })]; },   // two seats of one organisation
    () => { const m = `${id('u')}@example.invalid`; return [account({ address: m }), account({ address: m })]; },   // one person (one address) in two organisations
    () => [account(), account()],                                                          // strangers
    () => { const a = account({ org: null }); return [a, a]; },                            // one account with no organisation
  ];
  const viol = { falseMerge: [], provenSplit: [], wrongUnproven: [] };
  let pairs = 0;
  for (let i = 0; i < 4000; i++) {
    const [ax, ay] = KINDS[i % KINDS.length]();
    const x = rowOf(ax, ay), y = rowOf(ay, ax);
    const truth = ax === ay ? 'same' : 'different';
    const v = mod.sameAccount(x.record, y.record);
    pairs++;
    const conflict = x.record.conflict || y.record.conflict;
    const fact = !conflict && ((x.record.seat && y.record.seat) || (x.record.address && y.record.address && x.record.org && y.record.org));
    if (v === 'same' && truth === 'different') viol.falseMerge.push(i);
    if (v === 'different' && truth === 'same') viol.provenSplit.push(i);
    if (v === 'unproven' && fact) viol.wrongUnproven.push(i);
    if (truth === 'same' && fact && v !== 'same') viol.provenSplit.push(i);
  }
  return { viol, pairs, KINDS };
};
const { viol, pairs, KINDS } = lawsOver({ identityRecordOf: R, sameAccount });
console.log(`  · ${pairs} generated pairs (5 kinds), seed 0x87fd — false merges ${viol.falseMerge.length}, proven splits ${viol.provenSplit.length}, «unproven» with a fact ${viol.wrongUnproven.length}`);
ok(viol.falseMerge.length === 0, 'NEVER A FALSE MERGE: «same» only for one account (no two seats, no one-address-two-organisations, no strangers)', viol.falseMerge.slice(0, 5).join(','));
ok(viol.provenSplit.length === 0, 'NEVER A PROVEN SPLIT: one account whose two rows both carry a seat, or both an address AND an organisation (no conflict), is «same»', viol.provenSplit.slice(0, 5).join(','));
ok(viol.wrongUnproven.length === 0, '«UNPROVEN» ONLY WITHOUT A FACT: a conflict, or neither a shared seat nor a shared address with both organisations named', viol.wrongUnproven.slice(0, 5).join(','));
// the generator's own premises (laws that cannot fail prove nothing)
{ const one = KINDS[0](), two = KINDS[1](), addr = KINDS[2]();
  ok(one[0] === one[1] && two[0].org === two[1].org && two[0].seat !== two[1].seat && addr[0].address === addr[1].address && addr[0].seat === addr[1].seat && addr[0].org !== addr[1].org, 'the generator draws one account in two rows, two seats of one organisation, and ONE person (one address, one person id) in two organisations'); }
// RED CONTROLS — the laws CAN fail, each a planted copy of the module through the same laws
const plantedModule = (anchor, to, name) => { const src = fs.readFileSync(path.join(REPO, 'src/account-identity.js'), 'utf8'); const planted = anchored(src, anchor, to, name); const m = { exports: {} }; new Function('module', 'exports', planted)(m, m.exports); return m.exports; };
{ const v2 = lawsOver(plantedModule('    address: folderAddress,\n', '    address: typed || folderAddress,\n', 'the typed-first address (RED control)')).viol;
  ok(v2.provenSplit.length > 0, `RED CONTROL (refinement a): the typed-first copy breaks «never a proven split» (${v2.provenSplit.length} pairs; false merges ${v2.falseMerge.length})`, { split: v2.provenSplit.length, merge: v2.falseMerge.length }); }
{ const v3 = lawsOver(plantedModule("    if (x.org && y.org) return x.org === y.org ? 'same' : 'different';\n    return 'unproven';\n", "    return 'same';\n", '«one address is the same account» (RED control)')).viol;
  ok(v3.falseMerge.length > 0, `RED CONTROL (refinement b, round wvjd20mpa (6)): a copy where ONE ADDRESS IS THE SAME ACCOUNT breaks «never a false merge» (${v3.falseMerge.length} pairs: one address in two organisations)`, v3.falseMerge.length); }

// ── THE TABLE OF WHAT IS PROVED OF THE ROW's OWN SIGN-IN (2.369.468, completedBefore): what is known is used; a line a row of the table, each red without its own rule ──
{ const ADDR = 'p@example.invalid', T0 = 1_000_000, L = 77_000, rec = (o = {}) => R({ harness: 'claude', declared: o.typed || null, auth: { email: o.email === undefined ? ADDR : o.email, orgId: o.org || null, seat: o.seat || null } });
  const own = (o = {}) => ({ login: L, email: ADDR, orgId: 'O1', at: T0 - 5000, ...o }), after = rec({ org: 'O1', seat: 'S1' });
  // each: what is handed, why it completes nothing (null: it does), the door's verdict — and the rule whose loss makes it a wrong «same»
  const TABLE = [
    ['K1 nothing is proved of it', { own: null }, 'nothing', 'ask'],
    ['K1 an address alone is', { own: own({ orgId: null }) }, 'nothing', 'ask'],
    ['K1 an organisation alone is', { own: own({ email: null }) }, 'nothing', 'ask'],
    ['K2 it was proved of another sign-in than the row\'s tie names (one nobody judged, a /login in a conversation, a row folded from two)', { own: own({ login: L + 1 }) }, 'sign-in', 'ask', "  if (!Number.isFinite(login) || o.login !== login) return no('sign-in');\n"],
    ['K2 no tie is known, and the word names no sign-in either', { login: null, own: own({ login: null }) }, 'sign-in', 'ask'],
    ['K3 it is not older than the press', { own: own({ at: T0 }) }, 'late', 'ask', "  if (!(Number.isFinite(o.at) && o.at > 0 && Number.isFinite(pressedAt) && o.at < pressedAt)) return no('late');\n"],
    ['K3 it has no time', { own: own({ at: null }) }, 'late', 'ask'],
    ['K4 the folder held a long-lived token', { token: true }, 'token', 'ask', "  if (token) return no('token');\n"],
    ['K5 the typed address and the folder\'s differ', { before: rec({ typed: 'typed@example.invalid' }) }, 'word', 'ask'],
    ['K6 BEFORE names no address', { before: rec({ email: null, org: 'O1' }) }, 'no-address', 'same'],   // (R1: a first sign-in names the row)
    ['K7 the folder names another address', { own: own({ email: 'q@example.invalid' }) }, 'address', 'ask', "  if (before.address !== address) return no('address');\n"],
    ['K8 the folder\'s own config names another organisation', { folder: { orgId: 'O2' } }, 'organisation', 'ask', "  if ((before.org && before.org !== org) || (heard && heard !== org)) return no('organisation');\n"],
    ['K8 …or another person in that organisation than was proved', { own: own({ seat: 'S1' }), folder: { orgId: 'O1', seat: 'S9' } }, 'person', 'ask', "  if (seat && there && seat !== there) return no('person');\n"],
    ['K9 …and the person it names is not the new sign-in\'s, though no person was proved', { folder: { orgId: 'O1', seat: 'S9' } }, null, 'ask'],
    ['K9 the folder names no organisation', { folder: null }, null, 'same'],
    ['K9 the folder\'s config and what was proved agree', { folder: { orgId: 'O1', seat: 'S1' } }, null, 'same'],
    ['K9 the address in another case', { own: own({ email: 'P@Example.invalid' }) }, null, 'same'],
  ];
  const run = (mod, o) => { const h = { before: rec(), own: own(), login: L, folder: null, token: false, pressedAt: T0, ...o }, c2 = mod.completedBefore(h); return { why: c2.why, verdict: mod.beforeAfterVerdict({ before: h.before, after, known: c2.record }) }; };
  const M = { completedBefore: require(path.join(REPO, 'src/account-identity.js')).completedBefore, beforeAfterVerdict: require(path.join(REPO, 'src/account-identity.js')).beforeAfterVerdict };
  const off = TABLE.filter(([, o, why, verdict]) => { const g = run(M, o); return g.why !== why || g.verdict !== verdict; }).map(([what, o]) => ({ what, got: run(M, o) }));
  ok(off.length === 0, `the table, row by row (${TABLE.length}): where what is proved of the row's own sign-in may complete what its folder named, and where it asks as before`, off);
  const reds = TABLE.filter((x) => x[4]).map(([what, o, , , rule]) => [what, run(plantedModule(rule.replaceAll('\\n', '\n'), '', what), o).verdict]);
  ok(reds.length === 6 && reds.every(([, v]) => v === 'same'), 'RED CONTROL, a rule at a time: without it that very row of the table is a wrong «same», which moves the owner\'s money', reds);
  const seat = "  return { record: { ...before, org, seat: seat || there }, why: null };", noSeat = run(plantedModule(seat, seat.replace('seat || there', 'seat'), 'the folder\'s person dropped'), TABLE[13][1]);
  ok(noSeat.verdict === 'same', 'RED CONTROL: a copy that drops the person the folder names takes another person of one organisation for the row\'s own', noSeat);
  const V = (x) => M.beforeAfterVerdict({ before: rec(), ...x }), known = M.completedBefore({ before: rec(), own: own(), login: L, pressedAt: T0 }).record;
  ok(V({ after: rec({ org: 'O2', seat: 'S2' }), known }) === 'ask' && V({ after: rec({ email: 'q@example.invalid', org: 'O1' }), known }) === 'different' && V({ after, known, lost: true }) === 'ask' && V({ after }) === 'ask',
    'what is proved never splits a row: a new sign-in in another organisation ASKS; it is not heard where the folder decided (another address is another account), nor where what the row was is lost; without it the row asks (the release)'); }
// ── THE ROW WHOSE FOLDER NAMES NOBODY (rememberedBefore, R4 and R5): another account's new sign-in was moved out of it, the person pressed once more and the browser was still on that account ──
{ const ADDR = 'p@example.invalid', L = 77_000, M = require(path.join(REPO, 'src/account-identity.js')), rec = (o = {}) => R({ harness: 'claude', declared: null, auth: { email: o.email === undefined ? ADDR : o.email, orgId: o.org || null, seat: o.seat || null } });
  const known = (o = {}) => ({ login: L, email: ADDR, orgId: 'O1', seat: 'S1', ...o }), own = rec({ org: 'O1', seat: 'S1' }), otherOrg = rec({ org: 'O2', seat: 'S1' }), stranger = rec({ email: 'q@example.invalid', org: 'O2', seat: 'S2' });
  // each: what is known, the row's word, the new sign-in, lost, whose it is not → why nothing is remembered (null: it is), the verdict — and the rule whose loss makes it a wrong «same»
  const R4 = ["  if (k) return k === 'same' && !lost ? 'same' : 'ask';\n", ''], R3K = [" && k !== 'different' ? 'same'", " ? 'same'"], R3S = [" && (!shared || (k === 'same' && !lost))", ''], R5 = ["  if (not && sameAccount(not, after) === 'same') return 'ask';\n", ''];
  const TABLE = [
    ['the row\'s own account again', { after: own }, null, 'same'],
    ['another person\'s', { after: stranger }, null, 'ask', R4],
    ['the same address in another organisation', { after: otherOrg }, null, 'ask', R4],
    ['the new sign-in names no organisation', { after: rec() }, null, 'ask', R4],
    ['an address alone is known, the same address', { known: known({ orgId: null }), after: own }, null, 'ask', R4],
    ['an address alone is known, another address', { known: known({ orgId: null }), after: stranger }, null, 'ask', R4],
    ['nothing is known: a first sign-in names the row', { known: null, after: stranger }, 'nothing', 'same'],
    ['it is known of another sign-in than the row\'s tie names', { known: known({ login: L + 1 }), after: stranger }, 'sign-in', 'same'],
    ['the row\'s word is the address of both, the organisations are two', { word: ADDR, after: otherOrg }, null, 'ask', R3K],
    ['the row\'s word is the address of both, the organisation is not said', { word: ADDR, after: rec() }, null, 'same'],
    ['the row\'s word says another address than is known: the person\'s word stands', { word: 'q@example.invalid', after: stranger }, 'word', 'same'],
    ['lost, no word: known or not, it asks', { lost: true, after: own }, null, 'ask', ["  if (k) return k === 'same' && !lost ? 'same' : 'ask';", "  if (k) return k === 'same' ? 'same' : 'ask';"]],
    ['lost, the word is the address, the organisations are two', { lost: true, word: ADDR, after: otherOrg }, null, 'ask', R3K],
    ['nothing is known, but the person answered «another account» about this very one', { known: null, after: stranger, not: stranger }, 'nothing', 'ask', R5],
    ['…and a third one names the row', { known: null, after: own, not: stranger }, 'nothing', 'same'],
    ['…about this very one, which is known to be the row\'s own', { after: own, not: own }, null, 'ask', R5],
    ['«another account» was answered on this row, an address alone is known', { known: known({ orgId: null }), word: ADDR, shared: true, after: otherOrg }, null, 'ask', R3S],
    ['…nothing is known', { known: null, word: ADDR, shared: true, after: otherOrg }, 'nothing', 'ask', R3S],
    ['…and what is known says the row\'s own account', { word: ADDR, shared: true, after: own }, null, 'same'],
    ['…but not where what the row was is lost', { word: ADDR, shared: true, lost: true, after: own }, null, 'ask', R3S],
    ['…and the row has no word, nothing is known', { known: null, shared: true, after: stranger }, 'nothing', 'ask', ["  return lost || shared ? 'ask' : 'same';", "  return lost ? 'ask' : 'same';"]],
    ['…and the new sign-in does not say whose it is', { shared: true, after: rec({ email: null }) }, null, 'ask', ["return shared ? 'ask' : 'same';\n  if (readNames(before))", "return 'same';\n  if (readNames(before))"]],
    ['the new sign-in does not say whose it is: in place, as ever', { after: rec({ email: null }) }, null, 'same'],
    ['…and without that answer the word vouches', { known: null, word: ADDR, after: own }, 'nothing', 'same'],
  ];
  const run = (mod, o) => { const h = { known: known(), login: L, word: null, lost: false, not: null, shared: false, ...o }, c2 = mod.rememberedBefore({ harness: 'claude', known: h.known, login: h.login, word: h.word }); return { why: c2.why, verdict: mod.beforeAfterVerdict({ before: null, after: h.after, word: h.word, lost: h.lost, known: c2.record, not: h.not, shared: h.shared }) }; };
  const off = TABLE.filter(([, o, why, verdict]) => { const g = run(M, o); return g.why !== why || g.verdict !== verdict; }).map(([what, o]) => ({ what, got: run(M, o) }));
  ok(off.length === 0, `a folder that names nobody, whose row it is known to be (${TABLE.length} cases): the row's own account goes on, any other one is asked about, never split`, off);
  const reds = TABLE.filter((x) => x[4]).map(([what, o, , , [cut, put]]) => [what, run(plantedModule(cut, put, what), o).verdict]);
  ok(reds.length === 15 && reds.every(([, v]) => v === 'same'), 'RED CONTROL, a rule at a time: without it that very case is a wrong «same»', reds); }

// ── WHAT SEVERAL WITNESSES SAY OF ONE ROW (agreedRecord, .469): the config beside a sign-in that ended, what was proved of it, the row's folder on a paired computer ──
{ const ADDR = 'p@example.invalid', M = require(path.join(REPO, 'src/account-identity.js')), rec = (o = {}) => R({ harness: 'claude', declared: o.typed || null, auth: { email: o.email === undefined ? ADDR : o.email, orgId: o.org || null, seat: o.seat || null } });
  const apart = (what) => [`apart(a.${what}, r.${what})`, 'false'], TABLE = [   // the witnesses → the row beside organization O1's sign-in of that address (its person S1), and the rule whose loss makes it a wrong «same»
    ['nobody says anything', [null, undefined, rec({ email: null })], 'nothing'],
    ['one alone', [null, rec({ org: 'O1' })], 'same'],
    ['the first names the address, the second its organization too', [rec(), rec({ org: 'O1' })], 'same'],
    ['two that agree', [rec({ org: 'O1', seat: 'S1' }), rec({ org: 'O1' })], 'same'],
    ['two organizations', [rec({ org: 'O1' }), rec({ org: 'O2' })], 'unproven', apart('org')],
    ['two addresses', [rec({ org: 'O1' }), rec({ email: 'q@example.invalid' })], 'unproven', apart('address')],
    ['two people in one organization', [rec({ org: 'O1', seat: 'S1' }), rec({ org: 'O1', seat: 'S2' })], 'unproven', ['(a.org === r.org && apart(a.seat, r.seat))', 'false']],
    ['one of them is not what the person typed', [rec({ org: 'O1' }), rec({ typed: 'q@example.invalid' })], 'unproven', ['a.conflict || r.conflict || ', '']],
    ['…whichever comes first', [rec({ typed: 'q@example.invalid' }), rec({ org: 'O1' })], 'unproven', ['a.conflict || r.conflict || ', '']],
    ['a third one that differs from both', [rec(), rec({ org: 'O1' }), rec({ org: 'O2' })], 'unproven', apart('org')],
    ['a person\'s id is its own organization\'s alone', [rec({ org: 'O1' }), rec({ org: 'O2', seat: 'S9' })], 'unproven'],
  ];
  const run = (mod, witnesses) => { const a = mod.agreedRecord(witnesses); return a ? mod.sameAccount(a, rec({ org: 'O1', seat: 'S1' })) : 'nothing'; }, off = TABLE.filter(([, w, want]) => run(M, w) !== want).map(([what, w]) => ({ what, got: run(M, w) }));
  const own = rec({ org: 'O1' }), before = JSON.stringify(own), seatOf = M.agreedRecord([rec({ org: 'O1' }), rec({ org: 'O2', seat: 'S9' })]).seat; M.agreedRecord([own, rec({ org: 'O2' })]);
  ok(off.length === 0 && seatOf === null && JSON.stringify(own) === before && M.agreedRecord(null) === null, `several witnesses of one row (${TABLE.length} cases): what one leaves out another completes, and where two differ the row is nobody's twin`, off);
  const reds = TABLE.filter((x) => x[3]).map(([what, w, , [cut, put]]) => [what, run(plantedModule(cut, put, what), w)]);
  ok(reds.length === 6 && reds.every(([, v]) => v === 'same'), 'RED CONTROL, a rule at a time: without it that very case is a wrong «same»', reds); }

// ── WHO A SIGN-IN FOLDER IS SIGNED IN AS: the harnesses' own readers over folders written as their CLIs write them ──
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-acid-'));
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { } });
const PERSON = '0000a001-0000-4000-8000-00000000a001', ORG = '0000b001-0000-4000-8000-00000000b001', ORG2 = '0000b002-0000-4000-8000-00000000b002';   // made up
const PERSON_Y = '0000a002-0000-4000-8000-00000000a002';
let dn = 0; const folder = () => path.join(TMP, `f${++dn}`);
const claudeLogin = (dir, { email = 'p1@example.invalid', person = PERSON, org = ORG, token = true, refresh = true, credEmail = null, mark = false } = {}) => {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, '.credentials.json'), JSON.stringify({ claudeAiOauth: { ...(token ? { accessToken: 'at-acid' } : {}), ...(token && refresh ? { refreshToken: 'rt-acid' } : {}), expiresAt: Date.now() + 3600e3, ...(credEmail ? { email: credEmail } : {}) }, ...(mark ? { vibespaceOat: { id: 'made-up' } } : {}) }));
  fs.writeFileSync(path.join(dir, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: email, ...(person !== null ? { accountUuid: person } : {}), ...(org !== null ? { organizationUuid: org, organizationName: 'Org A' } : {}) } }));
  return dir;
};
const jwt = (claims) => `h.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.s`;
const codexLogin = (dir, { email = 'c1@example.invalid', user = 'user-acid1', ws = 'ws-acid1', userKey = 'chatgpt_user_id', idToken = true } = {}) => {
  fs.mkdirSync(dir, { recursive: true });
  const claims = { email, 'https://api.openai.com/auth': { chatgpt_plan_type: 'pro', ...(user !== null ? { [userKey]: user } : {}), ...(ws !== null ? { chatgpt_account_id: ws } : {}) } };
  fs.writeFileSync(path.join(dir, 'auth.json'), JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: 'a-acid', ...(idToken ? { id_token: jwt(claims) } : {}), ...(ws !== null ? { account_id: ws } : {}) }, last_refresh: '2026-11-22T00:00:00Z' }));   // as the codex CLI writes it (the workspace beside the tokens)
  return dir;
};
const rd = { facts: (p) => { const st = fs.statSync(p); return { text: fs.readFileSync(p, 'utf8'), mtimeMs: st.mtimeMs, size: st.size }; }, readText: (p) => fs.readFileSync(p, 'utf8') };   // a plain reader (run-reads' shape)
const { get: harnessOf } = require(path.join(REPO, 'src/harnesses'));
const CL = harnessOf('claude').creds, CX = harnessOf('codex').creds;
const rec = (h, f) => R({ harness: h, declared: null, auth: f });
ok(typeof CL.folderIdentityOf === 'function' && typeof CX.folderIdentityOf === 'function', 'claude and codex each declare folderIdentityOf on their creds descriptor');
{ const d1 = claudeLogin(folder()), f1 = CL.folderIdentityOf(d1, rd);
  ok(f1 && f1.email === 'p1@example.invalid' && f1.seat === PERSON && f1.orgId === ORG, 'claude: the folder\'s .claude.json oauthAccount names the person and the organisation — kept apart', f1);
  ok(CL.folderIdentityOf(d1) === null && CL.folderIdentityOf(d1, null) === null, 'claude: NO DEFAULT READER — without the handed snapshot ⇒ null (never a synchronous read of the folder)');
  const f2 = CL.folderIdentityOf(claudeLogin(folder(), { org: null }), rd);
  ok(f2 && f2.orgId === null && rec('claude', f2).seat === null && f2.email === 'p1@example.invalid', 'claude: a record naming no organisation names NO seat in the record (the address stays)', f2);
  ok(CL.folderIdentityOf(claudeLogin(folder(), { token: false }), rd) === null && CL.folderIdentityOf(folder(), rd) === null, 'claude: no sign-in (no token, or no folder) ⇒ null — no claim');
  const same = CL.folderIdentityOf(claudeLogin(folder()), rd), other = CL.folderIdentityOf(claudeLogin(folder(), { org: ORG2 }), rd);
  ok(sameAccount(rec('claude', f1), rec('claude', same)) === 'same' && sameAccount(rec('claude', f1), rec('claude', other)) === 'different', 'claude: one login in two folders ⇒ same; ONE person in two organisations ⇒ two seats ⇒ different');
  // (5) A CONFIG NAMING ANOTHER LOGIN THAN THE CREDENTIALS DO
  const mis = CL.folderIdentityOf(claudeLogin(folder(), { credEmail: 'cred@example.invalid' }), rd);
  ok(mis && mis.email === 'cred@example.invalid' && mis.seat === null && mis.orgId === null, 'claude (round wvjd20mpa (5)): the credentials\' own address and the config\'s differ ⇒ the config is another login\'s: NO seat, NO organisation (the credentials\' address stays)', mis);
  const caseOnly = CL.folderIdentityOf(claudeLogin(folder(), { credEmail: 'P1@Example.invalid' }), rd);
  ok(caseOnly && caseOnly.seat === PERSON && caseOnly.orgId === ORG, '…the same address in another case is the same login (the seat stays)', caseOnly);
  // (5) A LONG-LIVED TOKEN beside an old login's config: ours (the mark) or one pasted — no refresh token, no seat from the config
  const ours = CL.folderIdentityOf(claudeLogin(folder(), { refresh: false, mark: true, person: PERSON_Y }), rd), pasted = CL.folderIdentityOf(claudeLogin(folder(), { refresh: false, person: PERSON_Y }), rd);
  const realY = CL.folderIdentityOf(claudeLogin(folder(), { person: PERSON_Y }), rd);
  ok(ours === null && pasted === null && sameAccount(rec('claude', ours), rec('claude', realY)) === 'unproven', 'claude (round wvjd20mpa (5)): a long-lived token (ours, or pasted) names no seat from the config — beside an old login of Y it is NOT «same» as Y (the false merge this row ends)', { ours, pasted });
  // malformed: not JSON, ids that are no strings, a file the keeper refused (E2BIG) ⇒ null or no id, never a throw
  const badCreds = folder(); fs.mkdirSync(badCreds, { recursive: true }); fs.writeFileSync(path.join(badCreds, '.credentials.json'), '{not json');
  const badCfg = claudeLogin(folder()); fs.writeFileSync(path.join(badCfg, '.claude.json'), 'not json either');
  const badIds = CL.folderIdentityOf(claudeLogin(folder(), { person: 42, org: { x: 1 } }), rd);
  const e2big = { facts: () => { throw Object.assign(new Error('too large'), { code: 'E2BIG' }); }, readText: () => { throw Object.assign(new Error('too large'), { code: 'E2BIG' }); } };
  let threw = null, got = [];
  try { got = [CL.folderIdentityOf(badCreds, rd), CL.folderIdentityOf(badCfg, rd), CL.folderIdentityOf(d1, e2big)]; } catch (e) { threw = e.message; }
  ok(!threw && got.every((x) => x === null) && badIds && badIds.seat === null && badIds.orgId === null && badIds.email === 'p1@example.invalid', 'claude: malformed files (not JSON), a refused file (E2BIG) ⇒ null; ids that are no strings ⇒ no seat, no organisation — never a throw', { threw, got, badIds });
  const pa = JSON.stringify(CL.parseAuth(d1, rd));
  ok(JSON.parse(pa).loggedIn === true && !pa.includes(PERSON) && !pa.includes(ORG), 'claude: parseAuth\'s answer (finalize spreads it to the person\'s page) carries neither id', pa); }
{ const d1 = codexLogin(folder()), f1 = CX.folderIdentityOf(d1, rd);
  ok(f1 && f1.email === 'c1@example.invalid' && f1.seat === 'user-acid1' && f1.orgId === 'ws-acid1', 'codex: the id_token names the ChatGPT user and its workspace — kept apart', f1);
  ok(CX.folderIdentityOf(d1) === null, 'codex: NO DEFAULT READER — without the handed snapshot ⇒ null (never a synchronous read of the folder)');
  ok(CX.folderIdentityOf(codexLogin(folder(), { userKey: 'user_id' }), rd).seat === 'user-acid1', 'codex: user_id when the token has no chatgpt_user_id');
  const f3 = CX.folderIdentityOf(codexLogin(folder(), { ws: null }), rd);
  ok(f3 && f3.orgId === null && rec('codex', f3).seat === null, 'codex: a token naming no workspace names NO seat in the record', f3);
  ok(CX.folderIdentityOf(codexLogin(folder(), { idToken: false }), rd) === null, 'codex: no id_token ⇒ null — no person named');
  const badJson = folder(); fs.mkdirSync(badJson, { recursive: true }); fs.writeFileSync(path.join(badJson, 'auth.json'), '{not json');
  const badTok = folder(); fs.mkdirSync(badTok, { recursive: true }); fs.writeFileSync(path.join(badTok, 'auth.json'), JSON.stringify({ tokens: { access_token: 'a', id_token: 'not-a-token' } }));
  const numTok = folder(); fs.mkdirSync(numTok, { recursive: true }); fs.writeFileSync(path.join(numTok, 'auth.json'), JSON.stringify({ tokens: { access_token: 'a', id_token: 5 } }));
  const badIds = CX.folderIdentityOf(codexLogin(folder(), { user: 7, ws: { x: 1 } }), rd);
  let threw = null, got = [];
  try { got = [CX.folderIdentityOf(badJson, rd), CX.folderIdentityOf(badTok, rd), CX.folderIdentityOf(numTok, rd)]; } catch (e) { threw = e.message; }
  ok(!threw && got.every((x) => x === null) && badIds && badIds.seat === null && badIds.orgId === null && badIds.email === 'c1@example.invalid', 'codex: a file that is not JSON, a token that is no JWT (or no string) ⇒ null; ids that are no strings ⇒ no seat, no workspace — never a throw', { threw, got, badIds });
  const pa = JSON.stringify(CX.parseAuth(d1, rd));
  ok(JSON.parse(pa).loggedIn === true && !pa.includes('user-acid1') && !pa.includes('ws-acid1'), 'codex: parseAuth\'s answer carries neither id', pa); }

// ── ONE PARSE A LANDING (round wvjd20mpa (1)): the kept facts' landing parses the folder's settings text ONCE — the harness's parse and
// its identity read share it (that file grows with a folder's history: megabytes on an old one)
{ const DISPLAY = require(path.join(REPO, 'src/account-display-facts.js'));
  const door = { call: async (op, a) => { if (op === 'stat') { const st = fs.statSync(a.path); return { isFile: st.isFile(), mtimeMs: st.mtimeMs, size: st.size }; } if (op === 'readText') return fs.readFileSync(a.path, 'utf8'); throw new Error(`no ${op} here`); } };
  const K = DISPLAY.create({ safeFs: () => door });
  const dir = claudeLogin(folder());   // the credentials carry no address: parseClaudeAuth opens the settings file too
  const cfgText = fs.readFileSync(path.join(dir, '.claude.json'), 'utf8');
  const countParses = async (fn) => { let n = 0; const P = JSON.parse; JSON.parse = function (s, ...rest) { if (s === cfgText) n++; return P.call(this, s, ...rest); }; try { await fn(); } finally { JSON.parse = P; } return n; };
  const landing = await countParses(() => K.refresh(dir, CL.displayFiles(dir), (r) => CL.parseAuth(dir, r), { keep: CL.displayKeep, identity: (r) => CL.folderIdentityOf(dir, r) }));
  const two = await countParses(async () => { CL.parseAuth(dir, rd); CL.folderIdentityOf(dir, rd); });
  const ident = K.identityOf(dir);
  ok(landing === 1 && ident && ident.seat === PERSON && K.get(dir).auth.email === 'p1@example.invalid', `ONE PARSE A LANDING: the settings text parsed ${landing} time(s) while parseAuth AND folderIdentityOf both read it (the landing's reader shares its parse)`, { landing, ident: !!ident });
  ok(two === 2, `RED CONTROL: the same two readers over a reader with no shared parse parse it ${two} times — the count above would see a second one`, two); }

// ── THE DECISION ROAD: a real AccountManager, rows signed in and finished the product's way, the kept facts settled ──
{ const AccountManager = (() => { const m = require(path.join(REPO, 'src/accounts.js')); return m.AccountManager || m; })();
  const pushes = [];
  const am = new AccountManager({ dataDir: path.join(TMP, 'data'), onChange: (rows) => { try { pushes.push(JSON.stringify(rows)); } catch { } } });
  const row = (opts) => { const id = am.createSubscription({}).id; claudeLogin(am.subDir(id), opts); return { id, fin: am.finalizeSubscription(id) }; };
  const a1 = row(), a2 = row(), a3 = row({ org: ORG2 }), a4 = row();
  am.setEmail(a4.id, 'typo@example.invalid');   // the person typed another address: nobody's twin until resolved
  const a5 = am.createSubscription({}).id;      // never signed in
  const cx = am.createCodexSubscription({}).id;  // a CODEX row through the product (round wvjd20mpa (6))
  codexLogin(am.codexSubDir(cx), { email: 'c9@example.invalid', user: 'user-AcId9', ws: 'ws-AcId9' });
  const cxFin = am.finalizeCodexSubscription(cx);
  await am.signinFactsSettled(null, { withinMs: 0 });
  const r = (id, o) => am.identityRecordOf(id, o);
  ok(r(a1.id) && r(a1.id).seat === PERSON && r(a1.id).org === ORG && r(a1.id).harness === 'claude', 'AccountManager.identityRecordOf: the row\'s record — its folder\'s person and organisation read with the kept facts, its harness', r(a1.id) && Object.keys(r(a1.id)));
  ok(sameAccount(r(a1.id), r(a2.id)) === 'same' && sameAccount(r(a1.id), r(a3.id)) === 'different' && sameAccount(r(a1.id), r(a4.id)) === 'unproven' && r(a4.id).conflict === true, 'through the product: one login in two rows ⇒ same; one person in two organisations ⇒ different; a declared address ≠ the folder\'s ⇒ unproven (conflict)');
  ok(r(cx) && r(cx).harness === 'codex' && r(cx).seat === 'user-AcId9' && r(cx).org === 'ws-AcId9' && r(cx).address === 'c9@example.invalid' && sameAccount(r(cx), r(a1.id)) === 'different', 'a CODEX row through the product: its id_token\'s user and workspace (their case kept), its address — and never «same» as a claude row', r(cx) && Object.keys(r(cx)));
  ok(r(a5) && r(a5).seat === null && r(a5).address === null && sameAccount(r(a5), r(a1.id)) === 'unproven', 'a row never signed in has no fact ⇒ unproven');
  let threw = null, none = 'unset';
  try { none = am.identityRecordOf(); } catch (e) { threw = e.message; }
  ok(r('no-such-row') === null && !threw && none === null && r(a1.id, { since: Date.now() + 60e3 }) === null, 'no claim (null, never a throw) for nothing handed, a gone row, or facts not confirmed within the decider\'s bound (the decision road)', threw);
  // THE RECORD NEVER NAMES A SEAT BY A CONFIG IT CANNOT TIE TO THE CREDENTIALS BESIDE IT (主开发 r2779): a /login inside one of the row's
  // sessions writes another account's credentials beside the config of the login before (sessions relocate only the secret store)
  { const rt = am.createSubscription({}).id, d = am.subDir(rt), tok = (k, rte) => JSON.stringify({ claudeAiOauth: { accessToken: 'at-' + k, refreshToken: 'rt-' + k, expiresAt: Date.now() + 3600e3, ...(rte ? { refreshTokenExpiresAt: rte } : {}), scopes: ['user:inference'] } });
    claudeLogin(d); fs.writeFileSync(path.join(d, '.credentials.json'), tok('first', 1e15)); am.finalizeSubscription(rt);   // the product's own sign-in: tied
    await am.signinFactsSettled([rt], { withinMs: 0 });
    const r0 = am.identityRecordOf(rt);
    fs.writeFileSync(path.join(d, '.credentials.json'), tok('refreshed', 1e15)); await am.displayRefresh(rt);   // a refresh: the deadline kept
    const r1 = am.identityRecordOf(rt, { withinMs: 0 }) || am.identityRecordOf(rt);
    fs.writeFileSync(path.join(d, '.credentials.json'), tok('switched', 2e15)); await am.displayRefresh(rt);    // a /login inside a session: a new deadline, the config untouched
    const r2 = am.identityRecordOf(rt);
    ok(r0 && r0.seat === PERSON && r1 && r1.seat === PERSON && r2 && r2.seat === null && r2.org === null && sameAccount(r0, r2) !== 'same',
      'r2779 (A): a config is tied to the credentials by the login session the product\'s sign-in saw — a refresh (its deadline kept, the refresh token rotated) keeps the seat; another login beside the old config (a new deadline) names NO seat and NO organisation, never «same» as the login before', JSON.stringify([r0 && r0.seat, r1 && r1.seat, r2 && r2.seat]));
    // THE TICK FORCED (主开发 r3610): both files carry ONE mtime, so the keeper's stamp check (B-360d: the same size and mtime ⇒ the
    // kept facts CONFIRMED, never read again) is decided by the SIZE alone — the leg can no longer lose a race with the clock's tick
    const cp = path.join(d, '.credentials.json'), T0 = new Date(Math.floor(Date.now() / 1000) * 1000 - 60e3), atT0 = (f) => fs.utimesSync(f, T0, T0);
    fs.writeFileSync(cp, tok('nodeadline-b', null)); atT0(cp); am.finalizeSubscription(rt); fs.writeFileSync(cp, tok('nodeadline-other', null)); atT0(cp); await am.displayRefresh(rt);
    const r3 = am.identityRecordOf(rt);
    ok(r3 && r3.seat === null, '…credentials with no deadline: the refresh token the sign-in saw ties them; another refresh token unties them (no seat)', r3 && r3.seat);
    // CONTROL — the leg's old form, its race made certain: the other login's file of the SAME size in the SAME tick. The keeper confirms
    // the sign-in's kept facts and the seat stays named: what the leg lost in one zone under load (r3610). So the cure is the size, not a wait
    const rc = am.createSubscription({}).id, dc = am.subDir(rc), cc = path.join(dc, '.credentials.json');
    claudeLogin(dc); fs.writeFileSync(cc, tok('nodeadline-b', null)); atT0(cc); am.finalizeSubscription(rc); fs.writeFileSync(cc, tok('nodeadline-c', null)); atT0(cc); await am.displayRefresh(rc);
    const rcRec = am.identityRecordOf(rc);
    ok(rcRec && rcRec.seat === PERSON, 'CONTROL: the old form with its tick forced (one size, one mtime) — the keeper confirms the kept facts and the seat stays named (the race the leg lost; the cure is the size, never a wait)', rcRec && rcRec.seat); }
  // THE IDS STAY IN MEMORY (r1477's standing word): nothing the product shows or sends carries a seat's or an organisation's id
  await am.displaySettled();
  const shown = [JSON.stringify(am.list()), JSON.stringify(am.decisionList({ withinMs: 60e3 })), JSON.stringify(am.rowOf(a1.id)), JSON.stringify(am.rowOf(cx)), JSON.stringify(am.signinFacts(a1.id, { withinMs: 60e3 })), JSON.stringify(am.signinFacts(cx, { withinMs: 60e3 })),
    JSON.stringify(a1.fin), JSON.stringify(a3.fin), JSON.stringify(cxFin), JSON.stringify(am._display.get(am._acctDir('claude', a1.id))), JSON.stringify(am._display.get(am._acctDir('codex', cx))), ...pushes].join('\n');
  const ids = [PERSON, ORG, ORG2, 'user-AcId9', 'ws-AcId9'];
  ok(JSON.stringify(r(a1.id)).includes(PERSON) && JSON.stringify(r(a3.id)).includes(ORG2) && JSON.stringify(r(cx)).includes('ws-AcId9'), 'premise: the records themselves hold the ids (the search below would see them)');
  ok(!ids.some((v) => shown.includes(v)), `THE IDS STAY IN MEMORY: no list row, decision row, signinFacts answer, finalize answer (claude and codex), kept-facts answer or accounts push (${pushes.length}) carries a seat or organisation id`, ids.filter((v) => shown.includes(v)));
  ok(!('identity' in am._display.get(am._acctDir('claude', a1.id))), 'the keeper\'s get() answer has no identity field (identityOf is its own accessor)');
  { const rdx = am.displayReaderOf(cx); let kept = null; try { kept = rdx && rdx.readText(path.join(am._acctDir('codex', cx), 'auth.json')); } catch { kept = null; }
    ok(!!kept && kept.includes('auth_mode') && !kept.includes('ws-AcId9') && !kept.includes('user-AcId9') && !kept.includes('last_refresh'), 'r2779 (B): a codex row\'s kept text keeps its SHAPE only (its mode, the masked token fields) — never the workspace id (tokens.account_id) the CLI writes beside the tokens, nor the user id', kept && kept.slice(0, 160)); }
  am.close(); }

// PURE: the module imports nothing and opens nothing
{ const src = fs.readFileSync(path.join(REPO, 'src/account-identity.js'), 'utf8');
  ok(!/\brequire\(|^\s*import\s/m.test(src) && !/\bfs\.|process\.env/.test(src), 'PURE: src/account-identity.js imports nothing, reads no file, no environment'); }
report();
