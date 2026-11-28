#!/usr/bin/env node
// THE MENU PLACEMENT's SOURCE PIN (fast, text only — lane text-legs, B-94d3). MOVED VERBATIM from the heavy scripts/test-menu-bounds-chrome.mjs (its browser /
// hub legs and every mutant CONTROL stay there): ONE placement — showContextMenu (src/lib/utils.js) and the file explorer's builder (src/lib/file-explorer-ops.js) both end in placeMenu. Each reads the file it pins BY NAME, so ci.mjs's affected rule
// selects this suite on a change of that file.
// + THE SUBMENU's PLACE (B-87fd (1), 主开发 r5632 (e)): the pure utils.js submenuPlace over six scenes from 390 to 1280 px wide — inside
//   the window in each (below its row on a phone, where neither side holds it); its RED the release's rule (flipped to the left, off-screen)
// Run: node scripts/test-menu-bounds-pins.mjs
import './scratch.mjs';
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof n !== 'string') throw new TypeError('a leg\'s name is not a string — its arguments are swapped (test-ci-gate-tiers §7b)'); if (c) { passed++; console.log('  ✓ ' + n); } else { failed++; console.error('  ✗ ' + n + (e ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };

console.log('— ONE placement (source pin)');
{
  const src = fs.readFileSync(path.join(ROOT, 'src/lib/utils.js'), 'utf8'), ops = fs.readFileSync(path.join(ROOT, 'src/lib/file-explorer-ops.js'), 'utf8');
  check('ONE placement: showContextMenu and the file explorer\'s builder both end in placeMenu (no clamp of their own); only the explorer\'s builder follows its rows', /\n  placeMenu\(pop, x, y, \{ up, placesItself \}\);\n  return pop;\n\}/.test(src) && /\n    placeMenu\(menu, x, y, \{ follow: true \}\);/.test(ops) && !/if \(mr\.bottom > vh\) menu\.style\.top/.test(ops));
}

console.log('— THE SUBMENU\'s PLACE (B-87fd (1), 主开发 r5632 (e)): inside the window at every width — a hover, a tap and the keys alike');
{
  const usrc = fs.readFileSync(path.join(ROOT, 'src/lib/utils.js'), 'utf8');
  const { submenuPlace } = await import('../src/lib/utils.js');
  const SUB = { width: 480, height: 130 };   // the billing switcher's pool submenu (rows that carry usage: 340–480 px wide)
  const box = (row, p) => ({ l: row.left + p.left, t: row.top + p.top, r: row.left + p.left + Math.min(SUB.width, p.maxWidth == null ? Infinity : p.maxWidth), b: row.top + p.top + SUB.height });
  const inside = (b, vw, vh) => b.l >= -0.5 && b.t >= -0.5 && b.r <= vw + 0.5 && b.b <= vh + 0.5;
  const SCENES = [
    { name: '390×844, the menu spans the window', vw: 390, vh: 844, row: { left: 41, top: 200, width: 339, height: 40 } },
    { name: '390×844, a row near the bottom', vw: 390, vh: 844, row: { left: 41, top: 790, width: 339, height: 40 } },
    { name: '768×1024, a row in the middle', vw: 768, vh: 1024, row: { left: 200, top: 300, width: 340, height: 40 } },
    { name: '1280×900, room to the right', vw: 1280, vh: 900, row: { left: 41, top: 200, width: 339, height: 40 } },
    { name: '1280×900, a menu at the right edge', vw: 1280, vh: 900, row: { left: 900, top: 200, width: 340, height: 40 } },
    { name: '1280×900, a row near the bottom', vw: 1280, vh: 900, row: { left: 41, top: 860, width: 339, height: 40 } },
  ];
  const all = SCENES.map((s) => { const p = submenuPlace({ row: s.row, sub: SUB, vw: s.vw, vh: s.vh }); return { ...s, p, b: box(s.row, p) }; });
  const where = (x) => (x.p.below ? 'below' : x.p.left >= 0 ? 'right' : 'left');
  check(`the submenu lies INSIDE the window in every scene (${all.map((x) => `${x.name}: ${where(x)}`).join(' · ')})`, all.every((x) => inside(x.b, x.vw, x.vh)), all.filter((x) => !inside(x.b, x.vw, x.vh)).map((x) => ({ n: x.name, b: x.b })));
  check('…beside its row wherever a side holds it (its right first, then its left, as the release), below it only where neither side does (a phone)', where(all[3]) === 'right' && all[3].p.left === all[3].row.width && where(all[4]) === 'left' && all[4].p.left === -SUB.width && where(all[0]) === 'below' && where(all[1]) === 'below' && all[0].p.maxWidth === 390 - 8);
  // RED: the release's rule — its right, else flipped to its left whatever room the left has (and moved up past the bottom)
  const releaseRule = ({ row, vw, vh }) => { const left = row.left + row.width + SUB.width <= vw ? row.width : -SUB.width; let top = -4; const ob = row.top + top + SUB.height - vh; if (ob > 0) top = -4 - ob - 4; return { left, top, maxWidth: null }; };
  const r0 = releaseRule(SCENES[0]);
  check(`RED: the release's rule flips the 390 px submenu to its row's left — outside the window (its left edge at ${SCENES[0].row.left + r0.left} px)`, !inside(box(SCENES[0].row, r0), 390, 844));
  check('showContextMenu\'s submenu opens through submenuPlace, at every open (a hover, a tap and the keys reach the same showSub)', /const p = submenuPlace\(\{ row:/.test(usrc) && /el\._showSub = showSub;/.test(usrc) && /el\.addEventListener\('mouseenter', showSub\);/.test(usrc) && !/sub\.style\.right = '100%'/.test(usrc));   // stale-pins: kept — an absence check: the release's flip is gone
}

console.log(failed ? `${failed} FAILED (${passed} passed)` : `ALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
