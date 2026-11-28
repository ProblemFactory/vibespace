#!/usr/bin/env node
// THE MENU PLACEMENT's SOURCE PIN (fast, text only — lane text-legs, B-94d3). MOVED VERBATIM from the heavy scripts/test-menu-bounds-chrome.mjs (its browser /
// hub legs and every mutant CONTROL stay there): ONE placement — showContextMenu (src/lib/utils.js) and the file explorer's builder (src/lib/file-explorer-ops.js) both end in placeMenu. Each reads the file it pins BY NAME, so ci.mjs's affected rule
// selects this suite on a change of that file.
// + THE SUBMENU's PLACE (B-87fd (1), 主开发 r5632 (e)): the pure utils.js submenuPlace over six scenes from 390 to 1280 px wide — inside
//   the window in each (below its row on a phone, where neither side holds it); its RED the release's rule (flipped to the left, off-screen)
// + r5639: a submenu taller than the window is capped to it and scrolls inside (S4; RED the first cure's rule), and a second tap on its open
//   row closes it (S3: the pure submenuTapStep and its wiring; RED the rule before, a tap only opened)
// + r5642: the one sequence (openSubmenu: DRAW, MEASURE, PLACE) over a layout MODEL of the CSS shrink-to-fit rule — the below case placed from
//   the height it HAS (MUST 1), the left case drawn in the release's form at its measured width (MUST 2); REDs the present tip's sequence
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
  // r5642: below, the box is DRAWN at the window's width less its margins — its left comes from THAT width, not a narrower first measure
  const NARROW = { width: 340, height: 130 }, nb = submenuPlace({ row: SCENES[0].row, sub: NARROW, vw: 390, vh: 844 });
  const nbR = SCENES[0].row.left + nb.left + nb.width;
  check(`…below, a submenu measured narrower than the window (340 px) is placed by the width it is drawn at (${nb.width} px): its right edge at ${nbR} of 390`, nb.below === true && nb.width === 390 - 8 && SCENES[0].row.left + nb.left >= 4 && nbR <= 390 - 4, nb);
  const oldLeft = Math.max(4, Math.min(SCENES[0].row.left, 390 - 4 - Math.min(NARROW.width, 390 - 8))) - SCENES[0].row.left;
  check(`RED: the left taken from its first measure (the first form of r5642's cure) draws it from ${SCENES[0].row.left + oldLeft} px — its right edge at ${SCENES[0].row.left + oldLeft + 382} of 390`, SCENES[0].row.left + oldLeft + 382 > 390);
  // RED: the release's rule — its right, else flipped to its left whatever room the left has (and moved up past the bottom)
  const releaseRule = ({ row, vw, vh }) => { const left = row.left + row.width + SUB.width <= vw ? row.width : -SUB.width; let top = -4; const ob = row.top + top + SUB.height - vh; if (ob > 0) top = -4 - ob - 4; return { left, top, maxWidth: null }; };
  const r0 = releaseRule(SCENES[0]);
  check(`RED: the release's rule flips the 390 px submenu to its row's left — outside the window (its left edge at ${SCENES[0].row.left + r0.left} px)`, !inside(box(SCENES[0].row, r0), 390, 844));
  check('showContextMenu\'s submenu opens through submenuPlace, at every open (a hover, a tap and the keys reach the same showSub — its one sequence, openSubmenu)', /openSubmenu\(\{\s*box: \{/.test(usrc) && /let p = submenuPlace\(\{ row, sub: box\.size\(\), vw, vh, margin \}\);/.test(usrc) && /el\._showSub = showSub;/.test(usrc) && /el\.addEventListener\('mouseenter', showSub\);/.test(usrc) && !/sub\.style\.right = '100%'/.test(usrc));   // stale-pins: kept — an absence check: the release's flip is gone
}

console.log('— r5639: a submenu TALLER than the window scrolls inside (S4); a SECOND TAP on its open row closes it (S3)');
{
  const usrc = fs.readFileSync(path.join(ROOT, 'src/lib/utils.js'), 'utf8');
  const { submenuPlace, submenuTapStep } = await import('../src/lib/utils.js');
  const TALL = { width: 480, height: 30 * 40 };   // a pool of thirty members: thirty rows of the billing switcher's submenu
  const boxOf = (row, p, sub) => ({ l: row.left + p.left, t: row.top + p.top, r: row.left + p.left + Math.min(sub.width, p.maxWidth == null ? Infinity : p.maxWidth), b: row.top + p.top + Math.min(sub.height, p.maxHeight == null ? Infinity : p.maxHeight) });
  const inside = (b, vw, vh) => b.l >= -0.5 && b.t >= -0.5 && b.r <= vw + 0.5 && b.b <= vh + 0.5;
  const tallScenes = [
    { name: '390×700, the pool row in the middle', vw: 390, vh: 700, row: { left: 41, top: 300, width: 339, height: 40 } },
    { name: '1280×900, room to the right', vw: 1280, vh: 900, row: { left: 41, top: 200, width: 339, height: 40 } },
  ];
  const tall = tallScenes.map((s) => { const p = submenuPlace({ row: s.row, sub: TALL, vw: s.vw, vh: s.vh }); return { ...s, p, b: boxOf(s.row, p, TALL) }; });
  check(`S4: a submenu of thirty rows is never taller than the window less its margins and lies inside it (${tall.map((x) => `${x.name}: max-height ${x.p.maxHeight} px`).join(' · ')})`,
    tall.every((x) => x.p.maxHeight === x.vh - 8 && inside(x.b, x.vw, x.vh)), tall.map((x) => ({ n: x.name, p: x.p, b: x.b })));
  check('S4: …and it scrolls inside: the open gives a capped submenu its height and overflow-y auto (its last row reachable), reset at every open', /\.\.\.\(p\.maxHeight != null \? \{ maxHeight: `\$\{p\.maxHeight \/ Z\}px`, overflowY: 'auto' \} : \{\}\)/.test(usrc) && /maxWidth: '', maxHeight: '', overflowY: '' \} \}\);/.test(usrc));
  // RED (S4): the first cure's rule (48d2a18af: no cap) moves the tall submenu up to the window's top, its last rows below the bottom
  const firstCure = ({ row, vw, vh }) => { let left, top = -4; if (row.left + row.width + TALL.width <= vw) left = row.width; else if (row.left - TALL.width >= 0) left = -TALL.width; else { left = 4 - row.left; top = row.height; } const bottom = row.top + top + TALL.height; if (bottom > vh) top -= bottom - vh + 4; if (row.top + top < 4) top = 4 - row.top; return { left, top, maxWidth: null, maxHeight: null }; };
  const fc = firstCure(tallScenes[0]);
  check(`S4 RED: the first cure's rule leaves the thirty rows past the window's bottom at 390×700 (its bottom at ${Math.round(boxOf(tallScenes[0].row, fc, TALL).b)} px)`, !inside(boxOf(tallScenes[0].row, fc, TALL), 390, 700));
  // S3: the press on a row that holds a submenu
  const TAPS = [
    [{ pointer: 'mouse', openAtDown: false, action: true }, 'action'], [{ pointer: 'mouse', openAtDown: true, action: false }, 'open'],
    [{ pointer: 'touch', openAtDown: false, action: true }, 'open'], [{ pointer: 'touch', openAtDown: true, action: true }, 'close'],
    [{ pointer: 'pen', openAtDown: true, action: false }, 'close'],
  ];
  const bad = TAPS.filter(([a, w]) => submenuTapStep(a) !== w);
  check('S3: a tap opens, a second tap on the open row closes it; a mouse\'s press is unchanged (its row\'s action, else open)', bad.length === 0, bad);
  check('S3: …the row\'s click goes through submenuTapStep, with the submenu\'s state read at pointerdown (before the tap\'s emulated hover)', /openAtDown = sub\.style\.display !== 'none'; \}\);/.test(usrc) && /const step = submenuTapStep\(\{ pointer: lastPointer, openAtDown, action: !!item\.action && !item\.disabled \}\);/.test(usrc) && /if \(step === 'close'\) \{ sub\.style\.display = 'none';/.test(usrc));
  // RED (S3): 9d3d2b554's rule — a tap only opens — keeps the submenu open over the covered rows on a second tap
  const onlyOpens = ({ pointer, action }) => (pointer === 'mouse' && action ? 'action' : 'open');
  check('S3 RED: the rule before r5639 keeps the submenu open on a second tap (the covered rows stay unreachable without closing the menu)', onlyOpens({ pointer: 'touch', openAtDown: true, action: true }) === 'open');
}

console.log('— r5642: DRAW, MEASURE, PLACE (openSubmenu, the one sequence) over a layout MODEL of the CSS shrink-to-fit rule');
{
  const usrc = fs.readFileSync(path.join(ROOT, 'src/lib/utils.js'), 'utf8');
  const { openSubmenu, submenuPlace } = await import('../src/lib/utils.js');
  // A MODEL, said as one (not a browser — the browser's proof is test-menu-bounds-chrome ④b / ④c): an absolutely placed box with
  // width auto takes the room its insets leave (CSS 2.1 §10.3.7). `left:100%`, or `right:100%` with `left:auto`, leave none: its
  // min-content (here squeezed to its min-width). A px left leaves the row's width minus that left: it grows up to its max-content.
  // A set width is that width. min-width 340 (the billing rows' rule) unless the below class; max-width 480 unless written. Each row
  // is one line unless the below class lets it wrap: then it takes the lines its one-line width needs at the drawn width.
  const px = (v) => (typeof v === 'string' && v.endsWith('px') ? parseFloat(v) : null);
  const boxModel = ({ rowWidth, minContent, maxContent, rowsN, oneLine, lineH = 22 }) => {
    const st = {}; let below = false;
    const width = () => {
      const lo = below ? 0 : 340, hi = px(st.maxWidth) ?? 480;
      let w;
      if (px(st.width) != null) w = px(st.width);
      else if (st.left === '100%' || (st.left === 'auto' && st.right === '100%')) w = minContent;
      else w = Math.min(Math.max(minContent, rowWidth - (px(st.left) ?? 0)), maxContent);
      return Math.min(Math.max(w, lo), hi);
    };
    return {
      st,
      draw: ({ cls, style } = {}) => { if (cls === true) below = true; else if (cls === false) below = false; Object.assign(st, style || {}); },
      size: () => { const w = width(); const lines = below ? Math.max(1, Math.ceil(oneLine / (w - 24))) : 1; return { width: w, height: rowsN * lineH * lines + 8 }; },
    };
  };
  /** the drawn box in viewport px (scale 1): where the written insets put it, its drawn size, capped by its written max-height */
  const drawn = (row, m) => { const s = m.size(), st = m.st; const l = st.left === 'auto' && st.right === '100%' ? row.left - s.width : st.left === '100%' ? row.left + row.width : row.left + (px(st.left) ?? 0); const t = row.top + (px(st.top) ?? -4); return { l, t, r: l + s.width, b: t + Math.min(s.height, px(st.maxHeight) ?? Infinity), w: s.width, h: s.height }; };
  const inside = (b, vw, vh) => b.l >= -0.5 && b.t >= -0.5 && b.r <= vw + 0.5 && b.b <= vh + 0.5;
  /** RED: the present tip's own sequence (9d3d2b554 / b509eef6d showSub, written out): measure once at its first place, place, THEN add
   *  the below class and its max-width, and write a px left whatever the side */
  const presentTip = ({ box, row, vw, vh }) => { box.draw({ cls: false, style: { left: '100%', right: '', top: '-4px', maxWidth: '', maxHeight: '', overflowY: '' } }); const p = submenuPlace({ row, sub: box.size(), vw, vh }); if (p.below) box.draw({ cls: true, style: { maxWidth: `${p.maxWidth}px` } }); if (p.maxHeight != null) box.draw({ style: { maxHeight: `${p.maxHeight}px`, overflowY: 'auto' } }); box.draw({ style: { left: `${p.left}px`, top: `${p.top}px` } }); return p; };
  // MUST 1 — a phone, the pool row low in the window; four members whose rows wrap to two lines once below (the drawn height is NOT the
  // first measure's)
  const PHONE = { vw: 390, vh: 844, row: { left: 41, top: 640, width: 339, height: 40 } };
  const sub1 = () => boxModel({ rowWidth: PHONE.row.width, minContent: 340, maxContent: 700, rowsN: 4, oneLine: 600 });
  const m1 = sub1(), p1 = openSubmenu({ box: m1, row: PHONE.row, vw: PHONE.vw, vh: PHONE.vh }), b1 = drawn(PHONE.row, m1);
  const first = (() => { const m = sub1(); m.draw({ cls: false, style: { left: '100%' } }); return m.size().height; })();
  check(`MUST 1: below its row the submenu is placed from the height it HAS, drawn (${b1.h} px, its first measure ${first} px) — inside the window (its bottom at ${b1.b} of ${PHONE.vh})`, p1.below === true && b1.h > first && inside(b1, PHONE.vw, PHONE.vh), { p1, b1 });
  const r1 = sub1(); presentTip({ box: r1, row: PHONE.row, vw: PHONE.vw, vh: PHONE.vh }); const rb1 = drawn(PHONE.row, r1);
  check(`MUST 1 RED: the present tip's sequence places it from its first measure, then lets it wrap — its last rows past the bottom (${rb1.b} of ${PHONE.vh})`, !inside(rb1, PHONE.vw, PHONE.vh), rb1);
  // MUST 1 with S4 — thirty members below their row: drawn, measured, capped to the window and scrolling inside
  const m1t = boxModel({ rowWidth: PHONE.row.width, minContent: 340, maxContent: 700, rowsN: 30, oneLine: 600 }), p1t = openSubmenu({ box: m1t, row: PHONE.row, vw: PHONE.vw, vh: PHONE.vh }), b1t = drawn(PHONE.row, m1t);
  check(`MUST 1 + S4: thirty wrapped rows below their row — capped at ${p1t.maxHeight} px, scrolling inside (${m1t.st.overflowY}), inside the window`, p1t.maxHeight === PHONE.vh - 8 && m1t.st.overflowY === 'auto' && inside(b1t, PHONE.vw, PHONE.vh), { p1t, b1t });
  // MUST 2 — a wide window, the menu at its right edge, the submenu to its left; its labels wider than its min-width on one line
  const WIDE = { vw: 1280, vh: 900, row: { left: 900, top: 200, width: 340, height: 40 } };
  const sub2 = () => boxModel({ rowWidth: WIDE.row.width, minContent: 340, maxContent: 470, rowsN: 5, oneLine: 470 });
  const m2 = sub2(), p2 = openSubmenu({ box: m2, row: WIDE.row, vw: WIDE.vw, vh: WIDE.vh }), b2 = drawn(WIDE.row, m2);
  check(`MUST 2: beside its row, to its left, it is drawn in the release's form (left ${m2.st.left}, right ${m2.st.right}) at its measured width (${b2.w} px): its right edge on its row's left edge (${b2.r} = ${WIDE.row.left})`, p2.left < 0 && !p2.below && m2.st.left === 'auto' && m2.st.right === '100%' && b2.w === 340 && b2.r === WIDE.row.left, { p2, b2 });
  const r2 = sub2(); presentTip({ box: r2, row: WIDE.row, vw: WIDE.vw, vh: WIDE.vh }); const rb2 = drawn(WIDE.row, r2);
  check(`MUST 2 RED: the present tip's px left lets it grow to ${rb2.w} px — back over its own row (its right edge at ${rb2.r}, the row's left at ${WIDE.row.left})`, rb2.w > 340 && rb2.r > WIDE.row.left, rb2);
  // to its right: the release's own form too (left:100%), at its measured width
  const m3 = sub2(), p3 = openSubmenu({ box: m3, row: { left: 41, top: 200, width: 339, height: 40 }, vw: 1280, vh: 900 });
  check('…and to its right it is drawn in the release\'s form (left 100%), at its measured width', p3.left > 0 && !p3.below && m3.st.left === '100%' && m3.size().width === 340);
  check('showSub opens every submenu through openSubmenu: DRAW (its class, its width, its left) → MEASURE → PLACE below; the release\'s forms beside', /\} else if \(p\.left < 0\) box\.draw\(\{ style: \{ left: 'auto', right: '100%' \} \}\);/.test(usrc) && /p = submenuPlace\(\{ row, sub: box\.size\(\), vw, vh, margin \}\);   \/\/ the height it HAS/.test(usrc) && /box\.draw\(\{ style: \{ \.\.\.\(p\.below \? \{ left: `\$\{p\.left \/ Z\}px` \} : \{\}\), top: /.test(usrc) && /const w = maxWidth;/.test(usrc));
}

console.log(failed ? `${failed} FAILED (${passed} passed)` : `ALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
