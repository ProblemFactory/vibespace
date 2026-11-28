#!/usr/bin/env node
// B-87fd item (1), THE OWNER's SETTING (主开发 r5465 / r5472, «甲，但是这个行为应该是可以调整的»; its law r5491): a pool set to NEVER bill by
// itself. Over the modelled space of the pool's walks (scripts/pool-walk-space.mjs, the space test-pool-walk-pins pins against the unit's
// base) these roads are asked with «never» and with «allow» (the decision on a listed member: test-pool-never-bill-member; the starts:
// test-pool-never-bill-starts):
//   the removed member's hold (decidePoolSwitch, the current member no longer listed);
//   the default's fallback (soonestUsableMember, the engine's fallbackDefaultTarget form);
//   the device's sealed order list (rankPoolMembers: EVERY row, not only its head).
// THE MONEY PIN for «never»: 0 automatic landings or parks on a member that bills, or whose bill cannot be known (the suite's own model,
// costOf). THE SETTING's LAW (r5491 (A)), MEASURED: wherever an answer under «never» is not the release's own, byte for byte, the
// release's answer bills; the device list is the release's list without its rows that bill, exactly. The predicate the law rests on
// (memberBills) is the model's on every state, and the three functions ask the release first (their source). RED CONTROL: a copy that does
// not read «never» parks on members that bill, each with its witness. Every account is made up; pure calls only.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { NOW, CUR, OWN, OTHER, fmt, costOf, costly, poolOf, removedOf, fallbackOf, scenes, listOf, parkOf, billsOf } from './pool-walk-space.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ck = (n, c) => { if (typeof c !== 'boolean') throw new TypeError(`ck() was handed a ${typeof c} as its condition: ${n}`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n); } };
const SRC = 'src/account-pool-auto.js';
const P = require(path.join(REPO, SRC));
const T0 = performance.now();
const NEVER = { billing: 'never' }, ALLOW = { billing: 'allow' }, J = JSON.stringify;
const RED = new Map(); const red = (road, sp, id, sh) => { const s = id ? sp.st.get(id) : null; const k = `${road} · ${fmt(s)}`; if (!RED.has(k)) RED.set(k, { n: 0, ex: [] }); const g = RED.get(k); g.n++; if (g.ex.length < 2) g.ex.push(sh); };
// r5491 (A), THE SETTING's LAW, MEASURED: wherever the answer under «never» is not the release's own (byte for byte), the release's answer
// lands, parks or leaves the conversation on a member that bills (the suite's model)
const LAW = { by: {}, apart: 0, ex: [] };
const law = (road, n, a, billsA, sh) => { if (J(n) === J(a)) return; LAW.by[road] = (LAW.by[road] || 0) + 1; if (!billsA) { LAW.apart++; if (LAW.ex.length < 4) LAW.ex.push(`${road}: ${sh}`); } };
const moneyLine = () => { const nRed = [...RED.values()].reduce((s, g) => s + g.n, 0); for (const [k, g] of [...RED].sort((x, y) => y[1].n - x[1].n).slice(0, 12)) { console.log(`      ${g.n} × ${k}`); for (const e of g.ex) console.log('          ' + e); } return nRed; };
const lawLine = (pin, extra = '') => { for (const e of LAW.ex) console.log('    apart: ' + e); const total = Object.values(LAW.by).reduce((s, n) => s + n, 0);
  ck(`r5491 (A) THE SETTING's LAW: «never» acts only where a bill would otherwise be made — ${total} answers not the release's (${Object.entries(LAW.by).map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}), every one where the release's bills (${LAW.apart} where it does not)${extra}`, LAW.apart === 0 && !!pin && Object.keys(pin).every((k) => LAW.by[k] === pin[k]) && Object.keys(LAW.by).length === Object.keys(pin).length); };
const lastLines = (M, label) => { for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 1, label })) ck(r.name, r.pass); console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`); process.exit(fail ? 1 : 0); };
const M = mutantCopies('pool-never-bill', REPO);
const deafOf = (M) => { const src = fs.readFileSync(path.join(REPO, SRC), 'utf8');
  try { return M.load(SRC, anchored(anchored(anchored(anchored(src, "  const never = billing === 'never';", '  const never = false;', 'the decision\'s reading'), "    if (billing === 'never' && (tier === TIER_PAYING", "    if (false && (tier === TIER_PAYING", 'the list\'s reading'), "  if (billing === 'never') for (let k = rows.length - 1; k >= 0; k--) if (rows[k].costs) rows.splice(k, 1);", '', 'the park\'s reading'), "  const bills = pays || (args.billing === 'never' && ", '  const bills = pays || (false && ', 'the start\'s reading'), 'deaf'); }
  catch (e) { ck('RED CONTROL built (a copy that does not read «never»)', false); console.log('    ' + String(e && e.message).slice(0, 200)); return null; } };
const T = { pools: 0, sets: 0, holds: 0, holdNobody: 0 };
let lists = 0;
for (const sc of scenes()) {
  let walked = false;
  for (const xMode of sc.modes) for (const cur of CUR) {
    const sp = poolOf(cur, sc.others, xMode); T.pools++;
    const sh = `${fmt(cur)} | ${sc.others.map(fmt).join(', ') || '(none)'} | ${xMode}`;
    if (!walked) {   // the fallback and the device list hold no current member: once a set
      walked = true; T.sets++;
      const fb = fallbackOf(P, sp, NEVER), fbA = fallbackOf(P, sp, ALLOW);
      if (fb && costly(sp.st.get(fb))) red('the default\'s fallback', sp, fb, sh);
      law('fallback', fb, fbA, !!fbA && costly(sp.st.get(fbA)), sh);
      const lsN = listOf(P, sp, NEVER), lsA = listOf(P, sp, ALLOW);
      for (const id of lsN) if (costly(sp.st.get(id))) red('the device list (any row)', sp, id, sh);
      if (J(lsN) !== J(lsA)) lists++;
      if (J(lsN) !== J(lsA.filter((id) => !costly(sp.st.get(id))))) { LAW.apart++; if (LAW.ex.length < 4) LAW.ex.push(`the device list: ${sh}`); }
    }
    // the removed member's hold: never parks on a bill (with none free it names nobody: the engine stops it — r5472 (ii))
    const dr = removedOf(P, sp, NEVER), ar = parkOf(dr), dra = removedOf(P, sp, ALLOW);
    law('removed', dr, dra, billsOf(dra, sp, cur), sh);
    if (dr && dr.reason === 'removed-hold') { T.holds++; if (!dr.holdTo) T.holdNobody++; }
    if (ar && costly(sp.st.get(ar))) red('the removed decision', sp, ar, sh);
  }
}
console.log(`  · the space under «never»: ${T.pools} pools (${T.sets} sets walked; ${T.holds} removed-member holds, ${T.holdNobody} with nowhere free) in ${Math.round(performance.now() - T0)} ms`);
const nRed = moneyLine();
const LAW_PIN = { removed: 71730, fallback: 5272 };   // measured at the build (run 235af323c-20261127214307-box)
lawLine(LAW_PIN, `; ${lists} device lists shorter by their rows that bill, each exactly the release's without them`);
ck(`THE MONEY PIN for «never»: no removed member's hold, fallback or device list row lands or parks on a member that bills, or whose bill cannot be known (${nRed})`, nRed === 0);
const PIN = { pools: 211296, sets: 20336, holds: 126750, holdNobody: 48042, lists: 6530 };   // measured at the build (the same run)
ck(`the roads' counts under «never», pinned: ${T.pools} pools, ${T.sets} sets, ${T.holds} holds (${T.holdNobody} with nowhere free), ${lists} device lists`, !!PIN && Object.keys(PIN).every((k) => ({ ...T, lists })[k] === PIN[k]) && Object.keys(PIN).length === Object.keys(T).length + 1);

// THE LAW's PREDICATE (memberBills, the walks' row `costs`): the model's own «bills, or its bill cannot be known» on every state of the space
{ let apart = 0; const ex = [];
  for (const s of [...OWN, ...OTHER]) { const sp = poolOf(s, [], 'allow'); const b = P.memberBills('m0', { readCache: sp.readCache, nowSec: NOW, readLogin: sp.readLogin, creditsIds: sp.creditsIds, payingIds: sp.payingIds }); if (b !== costly(s)) { apart++; if (ex.length < 4) ex.push(`${fmt(s)}: ${b}`); } }
  ck(`THE LAW's PREDICATE (memberBills) is the model's on every state: ${OWN.length + OTHER.length} states, ${apart} apart${ex.length ? ' — ' + ex.join(', ') : ''}`, apart === 0); }

// RED CONTROL: a copy that does not read «never» parks on members that bill (witness: the named member is one, by the suite's model)
{ const deaf = deafOf(M);
  if (deaf) {
    let n = 0, w = 0;
    for (const sc of scenes()) { if (sc.cross) continue; const sp = poolOf(CUR[0], sc.others, 'allow');
      const fb = fallbackOf(deaf, sp, NEVER); if (fb && costly(sp.st.get(fb))) { n++; if (['bills', 'unknown'].includes(costOf(sp.st.get(fb)))) w++; }
      const ar = parkOf(removedOf(deaf, sp, NEVER)); if (ar && costly(sp.st.get(ar))) { n++; if (['bills', 'unknown'].includes(costOf(sp.st.get(ar)))) w++; } }
    ck(`RED CONTROL: the copy that does not read «never» lands or parks on members that bill (${n}; witness: each named member bills or its bill cannot be known, ${w})`, n > 0 && w === n);
  } }

// THE INPUT'S SHAPE AND THE LAW's CONSTRUCTION: each function defaults its setting to «allow» (absent IS allow, by the language: r5472 (b)),
// every reading of it asks `=== 'never'`, and decidePoolSwitch, decideStart and soonestUsableMember ask the release's own answer first
// under «never», returning it wherever it bills nothing (r5491 (A)). test-pool-walk-pins asks every road with «allow»: its three pins
// against the unit's base are «under allow nothing moves»
{ const src = fs.readFileSync(path.join(REPO, SRC), 'utf8');
  const sig = (fn) => { const i = src.indexOf(`\nfunction ${fn}(`); return i < 0 ? '' : src.slice(i, src.indexOf('\n', i + 1)); };
  const four = ['decidePoolSwitch', 'rankPoolMembers', 'soonestUsableMember'].every((fn) => /billing = 'allow'/.test(sig(fn))) && /args\.billing === 'never'/.test(src);
  const reads = (src.match(/billing ===? '(\w+)'|billing !==? '(\w+)'/g) || []);
  ck(`the setting's input: decidePoolSwitch, rankPoolMembers and soonestUsableMember default it to «allow», decideStart hands it on, and every reading asks for «never» (${reads.length} readings)`, four && reads.length > 0 && reads.every((r) => /=== 'never'/.test(r)));
  const first = /if \(billing === 'never' && !arguments\[0\]\.releaseAsked\) \{ const ask = arguments\[0\], rel = decidePoolSwitch\(\{ \.\.\.ask, billing: 'allow' \}\); if \(!answerBills\(rel, ask\)\) return rel; \}/.test(src)
    && /if \(args\.billing === 'never'\) \{ const rel = decideStart\(\{ \.\.\.arguments\[0\], billing: 'allow' \}\); if \(!answerBills\(rel, args\)\) return rel; \}/.test(src)
    && /if \(billing === 'never'\) \{ const relId = soonestUsableMember\(\{ \.\.\.arguments\[0\], billing: 'allow' \}\); const rr = rows\.find\(\(r\) => r\.id === relId\); if \(!rr \|\| !rr\.costs\) return relId; \}/.test(src);
  ck('r5491 (A) BY CONSTRUCTION: decidePoolSwitch, decideStart and soonestUsableMember ask the release\'s own answer first under «never», and return it wherever it bills nothing', first); }

lastLines(M, 'never-bill: ');
