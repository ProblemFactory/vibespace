#!/usr/bin/env node
// B-87fd item (1), the owner's setting and its law (主开发 r5472 / r5491): THE DECISION ON A MEMBER THE POOL STILL LISTS over the modelled
// space (scripts/pool-walk-space.mjs): a wall's switch, or a conversation already on a member that bills, asked with «never» and with
// «allow» (decidePoolSwitch, the current member listed — as the engine's per-session pass asks it). THE MONEY PIN: no answer moves the
// conversation onto a member that bills, parks it on one, or leaves it on one. THE LAW (r5491 (A)), MEASURED: wherever the answer under
// «never» is not the release's own, byte for byte, the release's answer bills. The waits (`pool-waits`: a conversation on a member that
// bills with no member that bills nothing able to take it) are counted, with the ones that have nowhere free (the stop road). RED CONTROL:
// a copy that does not read «never» leaves conversations on members that bill. Every account is made up; pure calls only.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { CUR, fmt, costOf, costly, poolOf, scenes, memberOf, parkOf, stays, billsOf } from './pool-walk-space.mjs';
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
const M = mutantCopies('pool-never-bill-member', REPO);
const deafOf = (M) => { const src = fs.readFileSync(path.join(REPO, SRC), 'utf8');
  try { return M.load(SRC, anchored(anchored(anchored(anchored(src, "  const never = billing === 'never';", '  const never = false;', 'the decision\'s reading'), "    if (billing === 'never' && (tier === TIER_PAYING", "    if (false && (tier === TIER_PAYING", 'the list\'s reading'), "  if (billing === 'never') for (let k = rows.length - 1; k >= 0; k--) if (rows[k].costs) rows.splice(k, 1);", '', 'the park\'s reading'), "  const bills = pays || (args.billing === 'never' && ", '  const bills = pays || (false && ', 'the start\'s reading'), 'deaf'); }
  catch (e) { ck('RED CONTROL built (a copy that does not read «never»)', false); console.log('    ' + String(e && e.message).slice(0, 200)); return null; } };
const T = { pools: 0, waits: 0, waitNobody: 0 };
for (const sc of scenes()) for (const xMode of sc.modes) for (const cur of CUR) {
  const sp = poolOf(cur, sc.others, xMode); T.pools++;
  const sh = `${fmt(cur)} | ${sc.others.map(fmt).join(', ') || '(none)'} | ${xMode}`;
  const dm = memberOf(P, sp, NEVER), am = parkOf(dm), dma = memberOf(P, sp, ALLOW);
  law('member', dm, dma, billsOf(dma, sp, cur), sh);
  if (dm && dm.reason === 'pool-waits') { T.waits++; if (!dm.holdTo) T.waitNobody++; }
  if (am && costly(sp.st.get(am))) red('the decision on a listed member', sp, am, sh);
  if (costly(cur) && stays(dm)) red('the decision on a listed member: LEFT on its member that bills', sp, 'm0', sh);
}
console.log(`  · the space under «never»: ${T.pools} pools (${T.waits} conversations on a member that bills that WAIT, ${T.waitNobody} with nowhere free) in ${Math.round(performance.now() - T0)} ms`);
const nRed = moneyLine();
const LAW_PIN = { member: 83396 };   // measured at the build (run 566e21ffc-20261127215636-box)
lawLine(LAW_PIN);
ck(`THE MONEY PIN for «never»: no decision on a listed member moves, parks or leaves a conversation on a member that bills, or whose bill cannot be known (${nRed})`, nRed === 0);
const PIN = { pools: 211296, waits: 72258, waitNobody: 24021 };   // measured at the build (the same run)
ck(`the waits under «never», pinned: ${T.pools} pools, ${T.waits} waits (${T.waitNobody} with nowhere free)`, !!PIN && Object.keys(PIN).every((k) => T[k] === PIN[k]) && Object.keys(PIN).length === Object.keys(T).length);

// RED CONTROL: the copy that does not read «never» leaves conversations on members that bill (witness: the current member bills, by the model)
{ const deaf = deafOf(M);
  if (deaf) {
    let n = 0, w = 0;
    for (const sc of scenes()) { if (sc.cross) continue; for (const cur of CUR) { if (!costly(cur)) continue; const sp = poolOf(cur, sc.others, 'allow');
      const d = memberOf(deaf, sp, NEVER), at = parkOf(d);
      if ((at && costly(sp.st.get(at))) || stays(d)) { n++; if (['bills', 'unknown'].includes(costOf(at ? sp.st.get(at) : cur))) w++; } } }
    ck(`RED CONTROL: the copy that does not read «never» moves, parks or leaves conversations on members that bill (${n}; witness: each one bills or its bill cannot be known, ${w})`, n > 0 && w === n);
  } }

lastLines(M, 'never-bill-member: ');
