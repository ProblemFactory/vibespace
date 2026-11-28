#!/usr/bin/env node
// B-87fd item (1), the owner's setting and its law (主开发 r5472 / r5491): THE STARTS over the modelled space (scripts/pool-walk-space.mjs):
// decideStart, the chooser's one entry (the pool's default is the current member), its family named and with none, asked with «never» and
// with «allow». THE MONEY PIN: no start is placed on a member that bills, or whose bill cannot be known, and none is left on a default that
// bills. THE LAW (r5491 (A)), MEASURED: wherever a start under «never» is not the release's own, byte for byte, the release's start bills.
// RED CONTROL: a copy that does not read «never» leaves starts on a default that bills. Every account is made up; pure calls only.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { CUR, fmt, costOf, costly, poolOf, scenes, startOf, parkOf, stays, billsOf } from './pool-walk-space.mjs';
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
const M = mutantCopies('pool-never-bill-starts', REPO);
const deafOf = (M) => { const src = fs.readFileSync(path.join(REPO, SRC), 'utf8');
  try { return M.load(SRC, anchored(anchored(anchored(anchored(src, "  const never = billing === 'never';", '  const never = false;', 'the decision\'s reading'), "    if (billing === 'never' && (tier === TIER_PAYING", "    if (false && (tier === TIER_PAYING", 'the list\'s reading'), "  if (billing === 'never') for (let k = rows.length - 1; k >= 0; k--) if (rows[k].costs) rows.splice(k, 1);", '', 'the park\'s reading'), "  const bills = pays || (args.billing === 'never' && ", '  const bills = pays || (false && ', 'the start\'s reading'), 'deaf'); }
  catch (e) { ck('RED CONTROL built (a copy that does not read «never»)', false); console.log('    ' + String(e && e.message).slice(0, 200)); return null; } };
const T = { pools: 0, starts: 0, onBill: 0 };
for (const sc of scenes()) for (const xMode of sc.modes) for (const cur of CUR) {
  const sp = poolOf(cur, sc.others, xMode); T.pools++;
  const sh = `${fmt(cur)} | ${sc.others.map(fmt).join(', ') || '(none)'} | ${xMode}`;
  for (const family of ['opus', null]) {
    T.starts++; if (costly(cur)) T.onBill++;
    const road = family ? 'start (family named)' : 'start (no family)';
    const ds = startOf(P, sp, family, NEVER), as = parkOf(ds), dsa = startOf(P, sp, family, ALLOW);
    law(road, ds, dsa, billsOf(dsa, sp, cur), sh);
    if (as && costly(sp.st.get(as))) red(road, sp, as, sh);
    if (costly(cur) && stays(ds)) red(`${road}: LEFT on a default that bills`, sp, 'm0', sh);
  }
}
console.log(`  · the space under «never»: ${T.pools} pools, ${T.starts} starts (${T.onBill} on a default that bills) in ${Math.round(performance.now() - T0)} ms`);
const nRed = moneyLine();
const LAW_PIN = { 'start (family named)': 69108, 'start (no family)': 76585 };   // measured at the build (run 566e21ffc-20261127215636-box)
lawLine(LAW_PIN);
ck(`THE MONEY PIN for «never»: no start is placed on a member that bills, or whose bill cannot be known, and none is left on a default that bills (${nRed})`, nRed === 0);
const PIN = { pools: 211296, starts: 422592, onBill: 211296 };   // measured at the build (the same run)
ck(`the starts under «never», pinned: ${T.pools} pools, ${T.starts} starts, ${T.onBill} on a default that bills`, !!PIN && Object.keys(PIN).every((k) => T[k] === PIN[k]) && Object.keys(PIN).length === Object.keys(T).length);

// RED CONTROL: the copy that does not read «never» (the decision's and the start's own readings) leaves starts on a default that bills or
// places them on a member that bills (witness: that member bills, by the model) — asked on the defaults that bill, the family named
{ const deaf = deafOf(M);
  if (deaf) {
    let n = 0, w = 0;
    for (const sc of scenes()) { if (sc.cross) continue; for (const cur of CUR) { if (!costly(cur)) continue; const sp = poolOf(cur, sc.others, 'allow');
      const d = startOf(deaf, sp, 'opus', NEVER), at = parkOf(d);
      if ((at && costly(sp.st.get(at))) || stays(d)) { n++; if (['bills', 'unknown'].includes(costOf(at ? sp.st.get(at) : cur))) w++; } } }
    ck(`RED CONTROL: the copy that does not read «never» leaves or places starts on members that bill (${n}; witness: each one bills or its bill cannot be known, ${w})`, n > 0 && w === n);
  } }

lastLines(M, 'never-bill-starts: ');
