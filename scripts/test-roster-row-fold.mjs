#!/usr/bin/env node
// A PHONE ROW'S ACTIONS FOLD BEYOND THREE, AND A SUITE JUDGES THE CLI SHAPE IT INJECTS (lane phone-roster-fold — nightly380's
// roster red, B-7671: with claude AND codex on the owner's ~/.local/bin, the Codex row of Manage Agents drew Re-check · Log
// in · Update · Rules & checks — 362 px in the 352 px phone section — while every lane and the runner, whose boxes had no
// CLI, judged «not installed» and passed). FAST, in-process:
//   ① THE VERDICT — PURE src/lib/row-fold-model.js rowActionsFold over hand-computed tables: three that fit stand; four that
//     FIT still fold beyond three (the count); three that do not fit fold by width right-to-left; the primary never folds;
//     the «…» charged once, exactly (the boundary px); a width sweep is monotone. Four patched copies are each RED by name:
//     no count cap (barLayout alone), no width step, a «…» the count opened charged nothing, a primary that folds.
//     B-db5d (the owner on a manifest plugin's row: «更新 卸载应该收进...里»): an item's `always` field — the «…» menu's at every
//     width, uncounted, opening the «…» like a count fold; primary + always refused by name. Three more patched copies RED by
//     name: the field ignored, an always item counted toward the maximum, the refusal dropped.
//   ② THE ACTS OF THE PAGE (row B-6631: Manage agents, made anew). The fold stood on the strips of buttons beside a program;
//     there are none any more, on a phone or on a desk: what there is to do with a program, a machine or an account is a line
//     of its ONE «…», the same lines at every width and tier — so the row can never be 362 px wide in 352 again. The «…» says
//     what it is and that a menu follows (zh + ja), it opens ONE context menu (one class + its modifiers), whose lines are
//     44 px high on a phone. A DRAWING'S LISTENERS DIE WITH IT (r3) stands: the surface owns ONE controller (its end: the
//     form's onClose, the rail panel's dispose), each drawing its own, aborted by the next one before it draws. THE LEAK PROBE
//     runs the real machineLine over a page that is never told of a width (a display:none surface): five drawings stay flat,
//     the end ⇒ 0; the teardown that waits inside a resize callback is the planted control, RED by name. (The verdict of ①
//     serves the side panel's rows, src/lib/rail-row.js.)
//   ③ THE CLI-PRESENCE CENSUS (the twin-sets law; r2: its universe is DERIVED FROM THE PRODUCT, never a selector's spelling):
//     THE DOORS — every call of the Agents renderer (_showAgentsDialog) in src/ is a door, named here with the names a suite
//     reaches it by (each must stand in the product's text); a call the table does not name reds the census. THE SUITES —
//     every suite that boots a hub (test-architecture §57's spawn spelling, or a harness that does) and whose code reaches
//     any door is a row naming its doors, and either INJECTS the CLI shape (its mark is in its text) or says why its verdict
//     cannot depend on it (a «why not» suite reads no CLI row
//     selector). CONTROLS: a new product door, a planted suite with no row (the dialog's and the rail panel's), a row whose
//     doors are not its code's, a «why not» suite that reads
//     .agent-actions — each named; the r1 predicate (a selector's spelling) misses the rail / re-login / overview suites, RED
//     by name.
// The chrome legs (the rows and the «…» at a phone's width, the side panel's and a desk's, a rotation on the open dialog) are
// scripts/test-account-lines-chrome.mjs and scripts/test-roster-reset-eta.mjs.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { installPageDom } from './lib/page-dom.mjs';
// scope-census: installs document
// B-1279 (主开发 r9481, lane bl-ci): a PLANT's start is BUILT AT RUN TIME FROM PIECES, so this file's text holds no start
// (scripts/test-start-scrub-debt.mjs); every planted text passes plantText(), and their digest is printed at the end — the same
// before and after the rebuild (a plant that lost a character by it is seen)
const PLANT_SPAWN = ['sp', 'awn'].join('');
const PLANTED_TEXTS = [];
const plantText = (t) => { PLANTED_TEXTS.push(t); return t; };
const plantDigest = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SELF = path.basename(fileURLToPath(import.meta.url));
const MUT = mutantCopies('roster-row-fold', repo);
const read = (f) => fs.readFileSync(path.join(repo, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1600) : ''}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ── ① the verdict ──
console.log('① rowActionsFold — beyond three a phone row folds; three that do not fit fold too');
const MODEL = 'src/lib/row-fold-model.js', MODEL_SRC = read(MODEL);
const RF = await import('../' + MODEL);
ok(RF.ROW_INLINE_MAX === 3, `at most THREE buttons stand inline (ROW_INLINE_MAX = ${RF.ROW_INLINE_MAX})`);
// Re-check 76 · Log in 56 (primary) · Update 64 · Rules & checks 109 — gap 6, «…» 34 (the default font's widths, rounded)
const R = { key: 'recheck', px: 76 }, L = { key: 'login', px: 56, primary: true }, U = { key: 'update', px: 64 }, C = { key: 'rules', px: 109 };
const judge = (M) => {
  const bad = [];
  const T = (name, args, want) => { const v = M.rowActionsFold({ gapPx: 6, moreW: 34, ...args }); const got = { shown: v.shown, folded: v.folded, fits: v.fits }; const { need, ...w } = want; if (!same(got, w) || (need !== undefined && v.need !== need)) bad.push(`${name}: got ${JSON.stringify({ ...got, need: v.need })}, want ${JSON.stringify(want)}`); };
  T('three that fit stand — nothing folds, no «…» charged', { items: [R, L, U], widthPx: 300 }, { shown: ['recheck', 'login', 'update'], folded: [], fits: true, need: 208 });
  T('four that FIT still fold beyond three (THE COUNT): the last non-primary goes, the «…» charged its width + one gap', { items: [R, L, U, C], widthPx: 400 }, { shown: ['recheck', 'login', 'update'], folded: ['rules'], fits: true, need: 248 });
  T('the measured nightly shape (the wide font\'s widths, a 322 px row): three inline + «…»', { items: [{ key: 'recheck', px: 84 }, { key: 'login', px: 60, primary: true }, { key: 'update', px: 68 }, { key: 'rules', px: 117 }], widthPx: 322, moreW: 36 }, { shown: ['recheck', 'login', 'update'], folded: ['rules'], fits: true, need: 266 });
  T('three that do NOT fit fold by WIDTH, right-to-left — the primary stays', { items: [R, L, U], widthPx: 200 }, { shown: ['recheck', 'login'], folded: ['update'], fits: true, need: 178 });
  T('count AND width: four in a narrow row — the count takes Rules & checks, the width takes Update', { items: [R, L, U, C], widthPx: 230 }, { shown: ['recheck', 'login'], folded: ['update', 'rules'], fits: true, need: 178 });
  T('the boundary is exact: a row exactly as wide as three + «…» keeps three', { items: [R, L, U, C], widthPx: 248 }, { shown: ['recheck', 'login', 'update'], folded: ['rules'], fits: true, need: 248 });
  T('…one px narrower folds the next (right-to-left)', { items: [R, L, U, C], widthPx: 247 }, { shown: ['recheck', 'login'], folded: ['update', 'rules'], fits: true, need: 178 });
  T('the primary never folds — even as the rightmost button the count takes the last NON-primary', { items: [R, U, C, L], widthPx: 400 }, { shown: ['recheck', 'update', 'login'], folded: ['rules'], fits: true, need: 248 });
  T('an absent button (px 0 — hidden) is neither shown, folded nor counted', { items: [R, L, U, { key: 'rules', px: 0 }], widthPx: 400 }, { shown: ['recheck', 'login', 'update'], folded: [], fits: true, need: 208 });
  T('a row narrower than the primary + «…»: every foldable button folds and the verdict says it does not fit', { items: [R, L, U, C], widthPx: 60 }, { shown: ['login'], folded: ['recheck', 'update', 'rules'], fits: false, need: 96 });
  // B-db5d — A CONTROL THAT ALWAYS FOLDS (the owner on a manifest plugin's row: «更新 卸载应该收进...里»): `always` = the «…» menu's
  // at every width, never counted, never pushing another control out; it opens the «…» like a count fold (charged once)
  const X = { key: 'more-only', px: 150, always: true };
  T('B-db5d: an ALWAYS control folds though the row is wide and three stand — the «…» charged its width + one gap', { items: [R, L, U, X], widthPx: 1000 }, { shown: ['recheck', 'login', 'update'], folded: ['more-only'], fits: true, need: 248 });
  T('B-db5d: an always control is no inline control — in the MIDDLE it pushes none of the three out', { items: [R, X, L, U], widthPx: 1000 }, { shown: ['recheck', 'login', 'update'], folded: ['more-only'], fits: true, need: 248 });
  T('B-db5d: alone beside one control it still opens the «…» (nothing is counted out)', { items: [L, X], widthPx: 1000 }, { shown: ['login'], folded: ['more-only'], fits: true, need: 96 });
  T('B-db5d: four others + an always control — the count still takes the last non-primary of the FOUR', { items: [R, L, U, C, X], widthPx: 1000 }, { shown: ['recheck', 'login', 'update'], folded: ['rules', 'more-only'], fits: true, need: 248 });
  T('B-db5d: always + a narrow row — the width folds further, right-to-left, the «…» charged once', { items: [R, L, U, X], widthPx: 200 }, { shown: ['recheck', 'login'], folded: ['update', 'more-only'], fits: true, need: 178 });
  T('B-db5d: an absent always control (px 0) opens nothing', { items: [R, L, { key: 'more-only', px: 0, always: true }], widthPx: 1000 }, { shown: ['recheck', 'login'], folded: [], fits: true, need: 138 });
  // …and a primary that is also always is REFUSED BY NAME (a primary control never folds) — never a silent pick of one of the two
  try { M.rowActionsFold({ items: [R, { key: 'both-ways', px: 40, primary: true, always: true }], widthPx: 1000, gapPx: 6, moreW: 34 }); bad.push('B-db5d refusal: a primary AND always control was taken'); }
  catch (e) { if (!/«both-ways» is primary AND always-fold/.test(String(e && e.message))) bad.push('B-db5d refusal: refused without its name — ' + String(e && e.message)); }
  // the sweep: a wider row never folds more; at most three stand; a verdict that fits occupies no more than the row
  let prev = Infinity, sweepBad = null;
  for (let w = 0; w <= 500 && !sweepBad; w++) {
    const v = M.rowActionsFold({ items: [R, L, U, C], widthPx: w, gapPx: 6, moreW: 34 });
    if (v.folded.length > prev) sweepBad = `at ${w} px ${v.folded.length} folded after ${prev}`;
    else if (v.shown.length > 3) sweepBad = `at ${w} px ${v.shown.length} stand inline`;
    else if (v.fits && v.need > w) sweepBad = `at ${w} px need ${v.need} > the row`;
    prev = v.folded.length;
  }
  if (sweepBad) bad.push('the width sweep: ' + sweepBad);
  return bad;
};
{ const bad = judge(RF); ok(bad.length === 0, `rowActionsFold matches every hand-computed table and the 0–500 px sweep (${bad.length} wrong)`, bad); }
const MUTANTS = [
  ['no count cap (barLayout alone — the base\'s rule for a bar)', 'order.slice(0, Math.max(0, list.length - cap))', 'order.slice(0, 0)'],
  ['no width step (the count alone)', 'barLayout({ widthPx: width,', 'barLayout({ widthPx: 1e9,'],
  ['a «…» the count opened is charged nothing', "items: byCount.size ? [...kept, { key: OPENED, px: width + 1, priority: Number.MAX_SAFE_INTEGER }] : kept", 'items: kept'],
  ['the primary folds like any other button', 'priority: it.primary ? 0 : 1', 'priority: 1'],
  ['B-db5d: the always field ignored (counted like any control)', 'const always = new Set(all.filter((it) => it.always).map((it) => String(it.key)));', 'const always = new Set();'],
  ['B-db5d: an always control counts toward the maximum', 'list.length - cap', '(list.length + always.size) - cap'],
  ['B-db5d: a primary AND always control taken silently', '  if (both) throw new Error(', '  if (false) throw new Error('],
];
for (const [name, from, to] of MUTANTS) {
  if (!MODEL_SRC.includes(from)) { ok(false, `CONTROL (${name}): the patch site is gone from ${MODEL}`, from); continue; }
  const f = MUT.write(MODEL, MODEL_SRC.replace(from, to), 'm');
  const bad = judge(await import(pathToFileURL(f).href));
  ok(bad.length > 0, `CONTROL: ${name} — RED by name (${bad.length} wrong: ${bad.map((b) => b.split(':')[0]).join(' | ').slice(0, 300)})`);
}

// ── ② the acts of the page ──
console.log('② the acts of a program, a machine and an account are the lines of ONE «…», the same at every width and tier');
const MA = read('src/lib/manage-agents.js'), PC = read('src/lib/program-cards.js'), CSS = read('public/style.css'), VS = read('src/lib/viewport-switch.js'), noComments = (s) => s.split('\n').filter((l) => !/^\s*(?:\/\/|\*|\/\*)/.test(l)).join('\n');
ok(!/agent-actions|foldRowByTier|\bROW_MORE\b/.test(noComments(MA) + noComments(PC) + CSS) && !/bar-fold/.test(noComments(MA) + noComments(PC)), 'no strip of buttons stands beside a program: neither the drawing nor the style sheet knows one, so nothing has to fold away at a phone\'s width');
const block = (from, to) => { const i = MA.indexOf(from); return i < 0 ? '' : MA.slice(i, MA.indexOf(to, i) + to.length); };
const progMore = block("const more = iconButton({ icon: ROSTER_ICONS.DOTS, tip: t('{name}: more actions', { name: b.label })", '\n        } });'), pageMore = block("const more = iconButton({ icon: ROSTER_ICONS.DOTS, cls: 'agents-more'", '}]) });');
ok(progMore.length > 1000 && pageMore.length > 300 && !/isMobile|isTouch|matchMedia|clientWidth/.test(progMore + pageMore) && /pageMenu\(btn\.getBoundingClientRect\(\), \[/.test(progMore) && /pageMenu\(btn\.getBoundingClientRect\(\), \[/.test(pageMore), 'the «…» of a program and of the page build their lines without asking for a width or a tier: what a desk offers a phone offers', [progMore.length, pageMore.length]);
ok(/const pageMenu = \(r, items, row = null\) => \{[^\n]*showContextMenu\(r\.left, r\.bottom \+ 4, \[[^\n]*\], 'context-menu', \{ extraClass: 'row-more-menu row-head-menu' \}\)/.test(MA), 'it opens ONE context menu — one class name, its modifiers as extraClass (Esc closes it: the global [data-popover] door)');
ok(verdictOf(/@media \(max-width: 768px\), \(pointer: coarse\) and \(max-width: 1023px\) \{ (?:\.row-more-menu \.row-head-talk \{[^}]*\} )?\.row-more-menu \.context-menu-item \{ min-height: 44px; font-size: 16px;/.test(CSS)), 'on a phone the «…» menu\'s rows are 44 px with 16 px words (the touch scale)');
{ const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js'); ok(['More actions', '{name}: more actions'].every((k) => [zh, ja].every((d) => new RegExp('^\\s*"' + k.replace(/[{}]/g, '\\$&') + '": "[^"]+",', 'm').test(d))), '«More actions» and «{name}: more actions» have their zh + ja words'); }   // stale-pins: kept — two rows of the dictionaries
ok(/\.\.\.\(withHub && !b\.ownSignIns && programs\.find\([^\n]*\? this\._rulesAndChecksItems\(b\.key\)\.filter\(/.test(progMore) && !/chkBtn/.test(MA), '«Rules & checks» are lines of that menu, no button that opens a menu of its own');
const dom = installPageDom(), realRO = globalThis.ResizeObserver;
try {
  const Cards = await import(pathToFileURL(path.join(repo, 'src/lib/program-cards.js')).href), LIST = [{ id: '', name: 'hub', home: true, up: true }, { id: 'h1', name: 'one', up: true }, { id: 'h2', name: 'two', up: false }], line = (Mod, o = {}) => Mod.machineLine({ list: LIST, chosen: 'h1', pick() { }, more() { }, add() { }, ...o });
  { let said = null; const b = Cards.iconButton({ icon: '<svg></svg>', tip: 'one: more actions', cls: 'x', pops: 'menu', act: (x) => { said = x; } }), bar = line(Cards, { more: (m) => { said = m.id; } }), dots = bar.querySelectorAll('.mach-more');
    ok(b.localName === 'button' && b.getAttribute('aria-label') === 'one: more actions' && b.title === 'one: more actions' && b.getAttribute('aria-haspopup') === 'menu' && !!b.querySelector('svg') && b.textContent === '' && dots.length > 0 && dots.every((x) => x.getAttribute('aria-haspopup') === 'menu' && x.getAttribute('aria-label') === 'one: more actions'), 'the «…» is a button with the dots, an SVG; it is named after what it acts on and announces its menu; the chosen machine\'s in the line of machines too', dots.map((x) => x.outerHTML));
    ok((MA.match(/icon: ROSTER_ICONS\.DOTS, /g) || []).length === (MA.match(/icon: ROSTER_ICONS\.DOTS, [^\n]*?pops: 'menu'/g) || []).length && /class="acct-icon acct-menu" title="\$\{escHtml\(t\('More actions'\)\)\}"[^\n]*aria-haspopup="menu"/.test(MA), '…and so is every «…» of the page');
    b.click(); const first = said; dots[0].click(); ok(first === b && said === 'h1', 'a press on it calls its act, with the button (the menu stands beside it); the machine\'s with that machine', [!!first, said]); }
  // THE LEAK PROBE (r3): observers that count what they watch, on a page that is NEVER told of a width (a display:none surface: 0×0 → 0×0). Five drawings, each aborting the last before it draws, then the surface's end, then a
  // drawing under a dead signal
  const leakProbe = (Mod) => {
    const obs = new Set(); globalThis.ResizeObserver = class { observe() { obs.add(this); } unobserve() { obs.delete(this); } disconnect() { obs.delete(this); } };
    const counts = [], page = document.createElement('div'); document.body.append(page); let ctl = null;
    for (let k = 0; k < 5; k++) { ctl?.abort(); ctl = new AbortController(); page.replaceChildren(line(Mod, { signal: ctl.signal })); counts.push(obs.size); }
    ctl.abort(); counts.push(obs.size); const dead = new AbortController(); dead.abort(); page.replaceChildren(line(Mod, { signal: dead.signal })); counts.push(obs.size); page.remove(); return counts;
  };
  const got = leakProbe(Cards);
  ok(same(got, [2, 2, 2, 2, 2, 0, 0]), `THE LEAK PROBE: a hidden page drawn five times keeps the observers of its line of machines FLAT (${got.slice(0, 5).join(' → ')}), its end ⇒ ${got[5]}, a drawing under a dead signal attaches nothing`, got);
  // CONTROL — a teardown that waits for the callback (as this line had at first, and r2's before it): RED by name
  const from = "if (typeof ResizeObserver !== 'function' || signal?.aborted) return; const see = new ResizeObserver(f); see.observe(bar); signal?.addEventListener('abort', () => see.disconnect(), { once: true });";
  const bad = leakProbe(await import(pathToFileURL(MUT.write('src/lib/program-cards.js', anchored(PC, from, "if (typeof ResizeObserver !== 'function') return; const see = new ResizeObserver(() => (bar.isConnected ? f() : see.disconnect())); see.observe(bar);", 'the teardown inside the callback'), 'm')).href));
  ok(bad[4] === 10 && bad[5] === 10, `CONTROL (the teardown inside the callback): the probe is RED by name — ${bad.join(' → ')} (every drawing left its observers behind; the end freed none)`, bad);
} finally { if (realRO === undefined) delete globalThis.ResizeObserver; else globalThis.ResizeObserver = realRO; dom.restore(); }
{ const iRen = MA.indexOf('      renderCtl?.abort(); renderCtl = new AbortController();'), iDraw = MA.indexOf('const release = place.redraw({ keep: tab === drawnTab, stays, holds: before });', iRen), iLine = MA.indexOf('stand(machineLine({ signal: renderCtl.signal, ', iDraw), stale = MA.lastIndexOf('if (stale() || surface.signal.aborted) return;', iRen);   // (r18451: what is typed in the instructions stays)
  const RAIL = read('src/lib/sidebar-rail.js');
  ok(gateOf(/const surface = new AbortController\(\);\n    const shell = container \?/.test(MA)) && gateOf(/escapeToClose: true, onClose: \(\) => \{ surface\.abort\(\); onClose\?\.\(\); \}, opener,/.test(MA))
    && gateOf(/let renderCtl = null;\n    surface\.signal\.addEventListener\('abort', \(\) => renderCtl\?\.abort\(\), \{ once: true \}\);/.test(MA)) && iRen > 0 && iDraw > iRen && iDraw - iRen < 1000 && iLine > iDraw && stale > 0
    && gateOf(/draw\(\{ byItself \}\);\n    if \(container\) return \(\) => surface\.abort\(\);/.test(MA))
    && verdictOf(/else if \(this\._activeTab === 'agents'\) \{ const d = this\.app\._showAgentsDialog\?\.\(\{ container: c, byItself: this\._panelPress !== true \}\); this\._panelDispose = typeof d === 'function' \? d : null; \}/.test(RAIL)),
  'THE OWNER: one controller per drawn surface, aborted by its end (every door of the form runs onClose; the rail panel takes the returned dispose as its _panelDispose) — each drawing holds its own, aborted by the NEXT one right before it draws, and hands it to what it draws (a surface that ended draws nothing)', { iRen, iDraw, iLine }); }
{ const iMob = VS.indexOf('app.isMobile = isPhoneClass(next);'), iTier = VS.indexOf('(v.phone ? enterPhone : enterDesktop)(app);'), iSig = VS.indexOf("window.dispatchEvent(new CustomEvent('vs-viewport-class'");
  ok(iMob > 0 && iTier > iMob && iSig > iTier, 'viewport-switch signals vs-viewport-class AFTER app.isMobile is the new tier and the forms are re-hosted (the verdict reads the tier it signals, on the host it lands in)', { iMob, iTier, iSig }); }

// ── ③ the CLI-presence census ──
console.log('③ every door into Manage Agents\' CLI rows is named from the product; every suite that boots a hub and reaches one injects the CLI shape — or says why its verdict cannot depend on it');
// test-architecture §57's spelling of «boots a hub»
const SPAWN_HUB = /\b(?:spawn|fork)\(\s*(?:(?:process\.execPath|nodeBin|'node'|"node")\s*,\s*\[[^\]]*?|[A-Za-z_$][\w$.]*\s*,\s*\[[^\]]*?(?:process\.execPath|'node'|"node")\s*,[^\]]*?)(?:['"`]server\.js['"`]|path\.join\([^)]*?['"`]server\.js['"`]\s*\))\s*\]/;
const RENDERER = 'src/lib/manage-agents.js';
// a CALL of the renderer (`x._showAgentsDialog(` / `x._showAgentsDialog?.(`) — its definition (a method at a line's start) is none
const DOOR_CALL = /\.\s*_showAgentsDialog\s*(?:\?\.)?\s*\(/g;
const codeOf = (src) => src.split('\n').filter((l) => !/^\s*(?:\/\/|\*|\/\*)/.test(l)).join('\n'); // a comment line names a door, it never reaches one
// THE DOORS into the rows. `at` — the product file of each call of the renderer (once per call: the doors census counts
// them); `names` — the door's own words in the product's text (each must stand there: a door is reached by what the product
// spells); `reach` — a suite's CODE reaches the door by those names (any one; an inner array = all of them)
const DOORS = {
  renderer: { door: 'the Agents manager itself — the renderer called, or its modal / its own sections and rows read', at: [],
    names: { [RENDERER]: ['_showAgentsDialog({ container', 'agents-dialog-overlay', 'agents-machine-sec', "'.prog-card'", 'prog-more'] },
    reach: [/_showAgentsDialog\s*(?:\?\.)?\s*\(/, /agents-dialog-overlay/, /\.ob-backend\b|ob-backends|agents-machine-sec|\.prog-(?:card|head|acts|more|notes)\b/] },
  rail: { door: 'the Agents rail panel (the desktop\'s door: the renderer drawn into the panel)', at: ['src/lib/sidebar-rail.js'],
    names: { 'src/lib/sidebar-rail.js': ['_railGo(id, ', "item('agents'", 'b.dataset.rail', "'rail-panel-'", "this._activeTab === 'agents'"] },
    reach: [/_railGo\(\s*['"`]agents/, /data-rail=\\?["']agents/, /rail-panel-agents/, [/_railGo\(\s*(?!['"`])/, /['"`]agents['"`]/]] },
  relogin: { door: 'the resume bar\'s 「重新登录」 (openResumeAccountDoor)', at: ['src/lib/session-lifecycle.js'],
    names: { 'src/lib/session-lifecycle.js': ['openResumeAccountDoor(door)'], 'src/lib/resume-account-bar.js': ["button('chat-account-relogin'"] },
    reach: [/chat-account-relogin|openResumeAccountDoor/] },
  billing: { door: 'the billing switcher\'s OFF row «Manage agents…» (an account this session cannot switch to — lane ui-controls-and-bugs: the why and its door on the row)', at: ['src/lib/session-lifecycle.js'],
    names: { 'src/lib/session-lifecycle.js': [": { label: t('Manage agents…'), action: () => this._showAgentsDialog?.({ opener: 'billing' }) } }", "opener: 'billing'"] }, reach: [/opener: ['"`]billing|context-menu-off-door/] },   // B-8703 unit 2: an EXPIRED long-lived token's row offers its own «Long-lived token…» instead (test-needs-doors presses both)
  gear: { door: 'the gear menu\'s «Manage agents…»', at: ['src/lib/gear-menu.js'],
    names: { 'src/lib/gear-menu.js': ["t('Manage agents…')", 'gs-menu-item'] },
    reach: [[/Manage agents/, /gs-menu|btn-global-settings|_pressGlobalSettings/]] },
  refusedmodel: { door: 'the refused model\'s card «Open Manage agents» (主开发 r13471 B1) opens Manage agents FOR that machine (B-e243, lane lg-providers: _showAgentsFor — that machine chosen)', at: ['src/lib/chat-renderers.js'],
    names: { 'src/lib/chat-renderers.js': ['app._showAgentsFor(hostId)'] }, reach: [/appendModelRefusedCard/, /errorKind: 'model-refused'/] },   // r12808 F5: a MARKED message drawn through the error branch reaches it too
  climissing: { door: 'the «{cli} was not found» dialog\'s «Open Manage agents»', at: ['src/lib/cli-missing-dialog.js'],
    names: { 'src/lib/cli-missing-dialog.js': ["'btn-create cli-missing-manage'"] }, reach: [/cli-missing-manage/] },
  wizard: { door: 'the setup wizard\'s «Accounts & pool…»', at: ['src/lib/setup-flows.js'],
    names: { 'src/lib/setup-flows.js': ["'.ob-accounts'"] }, reach: [/ob-accounts/] },
  usage: { door: 'the usage popup\'s «Full overview»', at: ['src/lib/usage-meter.js'],
    names: { 'src/lib/usage-meter.js': ["'.usage-overview-link'"] }, reach: [/usage-overview-link/] },
  todos: { door: 'a For-you item KEYED «accounts» (its jump: Manage agents) or «machines» (since row B-6631 the machines, in Remote); one that names its account opens at that row (openAccountRow)', at: ['src/lib/user-todos-actions.js'],
    names: { 'src/lib/user-todos-actions.js': ["key === 'accounts'", "key === 'machines'", 'const jump = (key, item'], [RENDERER]: ['openAccountRow(id) { this._agentsFocusAccount ='] },
    // the item's KEY (its sessionKey, or the key a seed hands between the id and the item's fields) — an item's origin, a tab, a
    // filter, a check's word are no key
    reach: [[/sessionKey\s*:\s*['"`](?:accounts|machines)['"`]|,\s*['"`](?:accounts|machines)['"`]\s*,\s*\{/, /\.ut-item\b|\bjump\(/], /\bopenAccountRow\(/] },
  vault: { door: 'the Vault window\'s Add… → «Account…»', at: ['src/lib/vault-window.js'],
    names: { 'src/lib/vault-window.js': ["t('Account…')", "'vw-add vw-primary'"] }, reach: [[/vw-add\b/, /Account…/]] },
  recheck: { door: 'the Settings «not in use here» chip of a harness whose CLI is not found here: «Re-check» (B-544d r2 — Manage agents, its next status read re-asks the shell)', at: ['src/lib/settings-ui.js'],
    names: { 'src/lib/settings-ui.js': ["'btn-cancel settings-chip-recheck'", 'a._cliRecheckDue = true'] }, reach: [/settings-chip-recheck/] },
  agentsfor: { door: 'the «{cli} was not found» dialog opens Manage agents FOR a machine (B-3d6a: _showAgentsFor — that machine is chosen in the line of machines, so its programs and its sign-ins stand there)', at: [RENDERER],
    names: { [RENDERER]: ['_showAgentsFor(hostId = null, opts = {})', "localStorage.setItem('vibespace.agentsMachine', hostId ? String(hostId) : 'all')"], 'src/lib/cli-missing-dialog.js': ['app._showAgentsFor(remote ? String(msg.hostId) : null)'], 'src/lib/chat-renderers.js': ['app._showAgentsFor(hostId)'] /* r12916 R3 (lane lg-providers): a Codex resume's too-large notice where excludeTurns was not asked — «Open Manage agents» at that machine */ }, reach: [/_showAgentsFor/] },
  loginwatch: { door: 'a machine login the watch noticed re-opens the manager', at: [RENDERER],
    names: { [RENDERER]: ['_watchHostLogin(hostId'] }, reach: [/_watchHostLogin|_hostLoginWatch/] },
  comesback: { door: 'on a phone the page made room for a terminal: it comes back once that terminal is closed (row B-6631)', at: [RENDERER],
    names: { [RENDERER]: ['_agentsComeBack() {'] }, reach: [/_agentsComeBack|_agentsLeft/] },
};
function doorsCensus(prod, doors) {
  const sites = {};
  for (const [f, src] of Object.entries(prod)) { if (!src.includes('_showAgentsDialog')) continue; const n = (codeOf(src).match(DOOR_CALL) || []).length; if (n) sites[f] = n; }
  const named = {};
  for (const d of Object.values(doors)) for (const f of d.at) named[f] = (named[f] || 0) + 1;
  const bad = [];
  for (const [f, n] of Object.entries(sites)) if ((named[f] || 0) !== n) bad.push(`${f}: ${n} call(s) of the Agents renderer, the census names ${named[f] || 0} — ${n > (named[f] || 0) ? 'a NEW door: name it in DOORS with the names a suite reaches it by' : 'a door is gone: drop it'}`);
  for (const f of Object.keys(named)) if (!sites[f]) bad.push(`${f}: the census names ${named[f]} door(s) here and the product no longer calls the renderer from it (stale)`);
  for (const [k, d] of Object.entries(doors)) for (const [f, ws] of Object.entries(d.names)) for (const w of ws) if (!(prod[f] || '').includes(w)) bad.push(`door «${k}»: «${w}» is not in ${f} — a door is reached by the product's own names`);
  return { sites, bad };
}
const READS_ROWS = /\.ob-backend\b|ob-backends|\.prog-(?:head|acts|more|chip|many|notes)\b/;
const NO_ROW = 'no verdict reads a CLI row, a button or a width';
const CLI_PRESENCE = {
  'test-roster-reset-eta.mjs': { doors: ['renderer', 'rail'], injects: 'both shapes: a scratch login shell + claude / codex stand-ins minted in its own HOME; §6 re-boots with neither', mark: /SHELL: path\.join\(SHAPE\[shape\], 'login-shell'\)/ },
  'test-roster-badges-chrome.mjs': { doors: ['renderer', 'rail'], injects: 'the INSTALLED shape: a scratch login shell + claude / codex stand-ins minted in its own HOME (hotfix .401 — the owner\'s four rows)', mark: /SHELL: path\.join\(SHAPE, 'login-shell'\)/ },
  'test-cli-missing-chrome.mjs': { doors: ['renderer', 'climissing'], injects: 'a scratch login shell (a codex, no claude) + the hub\'s own PATH (a claude the shell cannot see); CLAUDE_CMD / CODEX_CMD deleted', mark: /SHELL: LOGIN_SH/ },
  'test-agents-place-chrome.mjs': { doors: ['renderer', 'agentsfor'], injects: 'a scratch login shell that finds no agent program: each program\'s row stands as «not installed», and the suite reads where the rows stand (row B-6631)', mark: /SHELL: LOGIN,/ },
  'test-account-lines-chrome.mjs': { doors: ['renderer', 'agentsfor'], injects: 'what the page is told of the programs, here and on two other machines, is the suite\'s own answer (the contents of the accepted sample, row B-6631)', mark: /scripts\/fixtures\/agents-page-plant\.js/ },
  'test-cli-update-hold-chrome.mjs': { doors: ['renderer', 'agentsfor'], injects: 'the INSTALLED shape: a scratch login shell whose PATH is a fake-bin with a claude stand-in (--version «2.1.335 (Claude Code)») and a codex — the one condition of the row\'s «Update»; the update door\'s answer is the browser\'s own (CDP Fetch), the hold\'s confirm dialog the subject; CLAUDE_CMD / CODEX_CMD deleted', mark: /SHELL: LOGIN_SH/ },
  'test-opencode-row-chrome.mjs': { doors: ['renderer', 'agentsfor'], injects: 'a scratch login shell whose PATH is a scratch npm folder: no program at first, then a stand-in opencode that the suite\'s own «install» lays there (row B-6631); CLAUDE_CMD / CODEX_CMD / OPENCODE_CMD deleted', mark: /SHELL: LOGIN,/ },
  'test-machine-programs-chrome.mjs': { doors: ['renderer', 'agentsfor'], injects: 'a scratch login shell for the hub and one for each of its two machines, each with claude / codex (and, there, agy) stand-ins of the suite\'s own, named by CLAUDE_CMD / CODEX_CMD / ANTIGRAVITY_CMD (row B-6631)', mark: /SHELL: hub\.shell/ },
  'test-ui-fit-chrome.mjs': { doors: ['renderer', 'gear'], injects: 'the owner\'s layout: a claude and a codex stand-in in the scratch HOME\'s ~/.local/bin behind a scratch login shell — the Agents column\'s widest rows, read at 260 / 200 px', mark: /SHELL: path\.join\(SHAPE_DIR, 'login-shell'\)/ },
  'test-phone-surface-fit-chrome.mjs': { doors: ['renderer'], injects: 'the owner\'s layout (test-ui-fit-chrome\'s): a claude and a codex stand-in in the scratch HOME\'s ~/.local/bin behind a scratch login shell — the Agents dialog\'s widest rows, measured at 390 × 844 (the 390 census)', mark: /SHELL: path\.join\(SHAPE_DIR, 'login-shell'\)/ },
  'test-turn-truth-ui.mjs': { doors: ['agentsfor', 'refusedmodel'], whyNot: `its B-e243 leg draws a marked message through the error branch, stubs app._showAgentsFor and reads only the machine the refused model's card hands it — the manager never opens — ${NO_ROW}` },
  'test-dialog-yield-chrome.mjs': { doors: ['renderer'], whyNot: `㉓ counts the Agents manager's roots and reads its refresh hook — ${NO_ROW}` },
  'test-codex-waits-chrome.mjs': { doors: ['renderer'], whyNot: `closes the Manage agents window that a card's button opened on the phone, so that the Stop button is not under it — ${NO_ROW}` },
  'test-ssh-hub-acts-chrome.mjs': { doors: ['agentsfor'], whyNot: 'opens the accounts of a machine whose answer is given to the page, and reads the one line under two account rows that were not joined there, whole and not cut: no verdict reads a CLI row or a button' },
  'test-vault-window-chrome.mjs': { doors: ['renderer', 'vault'], whyNot: `reads one API-key account row's ⋯ menu (Show key…) and the Vault's Add… list (Account… among its doors, never pressed) — ${NO_ROW}` },
  'test-exit-access-ui.mjs': { doors: ['renderer'], whyNot: `goes from a machine's chip and its «…» to its row in Remote (scripts/pairing-ui-harness.mjs rowByAgents) and reads the chip's tooltip — ${NO_ROW}` },
  'test-host-stale-dialer-ui.mjs': { doors: ['renderer'], whyNot: `reads the tooltips of the machines' chips (which Node each agent runs) — ${NO_ROW}` },
  'test-pair-dialog-ui.mjs': { doors: ['renderer'], whyNot: `goes from a machine's chip and its «…» to its row in Remote, and reads the chip's tooltip — ${NO_ROW}` },
  'test-sidebar-rail.mjs': { doors: ['rail'], injects: 'a Claude Code stand-in that only says its version (CLAUDE_CMD): the plus that adds an account stands at a program that is there', mark: /CLAUDE_CMD: STAND_IN/ },
  'test-agents-overview.mjs': { doors: ['renderer', 'rail', 'usage'], whyNot: `the rail panel and the usage popup's Full overview: reads the machine sections, the tabs, the account rows (acct-key-row) and their refresh errors — ${NO_ROW}` },
  'test-agy-pool-pages-chrome.mjs': { doors: ['renderer'], injects: 'the Antigravity CLI shape: the fake agy (scripts/fixtures/antigravity-agy) handed as ANTIGRAVITY_CMD, claude a version-only stand-in (CLAUDE_CMD) — B-4373 unit C\'s pictures read the Antigravity roster under its CLI row', mark: /ANTIGRAVITY_CMD: AGY/ },
  'test-resume-account-chrome.mjs': { doors: ['renderer', 'relogin'], whyNot: `the resume bar's 「重新登录」: reads that Manage agents opened (the rail tab or the modal) and the spied re-login of ITS account — ${NO_ROW}` },
  'test-phone-six-chrome.mjs': { doors: ['gear'], whyNot: `① opens «⚙ Manage agents…» as one phone door's surface among all of them and measures each focusable field's font size (≥ 16 px) — ${NO_ROW}` }, // lane phone-six (ported onto .397)
  'test-gear-menu.mjs': { doors: ['gear'], whyNot: `reads the gear menu's «Manage agents…» row — its place, its words, the arrow keys over it; never presses it — ${NO_ROW}` },
  'test-inbox-reply-ui.mjs': { doors: ['todos'], whyNot: `seeds For-you items keyed «accounts» (spend / login notices) and reads the For-you rows — ${NO_ROW}` },
  'test-inbox-window-ui.mjs': { doors: ['todos'], whyNot: `seeds For-you items keyed «accounts» (spend notices) and reads the For-you window's rows — ${NO_ROW}` },
  'test-vault-totp-add-chrome.mjs': { doors: ['vault'], whyNot: `reads the Vault's Add… list (Account… among its doors) and picks Two-step code… — never Account… — ${NO_ROW}` },
};
const hitOf = (code, alts) => alts.some((x) => Array.isArray(x) ? x.every((r) => r.test(code)) : x.test(code));
const memo = (fn) => { const m = new Map(); return (src) => { let v = m.get(src); if (v === undefined) { v = fn(src); m.set(src, v); } return v; }; }; // the controls re-judge the same texts
// a suite on THE SUITES' ONE HUB BOOT (lane boot-helper, 2026-11-17) spawns no server.js itself: it imports and CALLS startHub from
// scripts/hub-boot.mjs — it boots a hub all the same. Read the way test-architecture §57d reads a suite on the helper: an import
// STATEMENT outside a comment, a string, a template or a regex literal (the same scanner, dataRanges), the specifier
// './hub-boot.mjs' in either quote; then a CALL, outside data, of the name that statement binds — `startHub`, `startHub as X`,
// or `NS.startHub` under `import * as NS`. A comment or a string that spells `startHub(` calls nothing.
const dataRanges = (t) => { // test-architecture's scanner, verbatim: offsets inside a comment, a string, a template's text or a regex literal
  const out = [], tpl = []; let depth = 0;
  const chunk = (j) => {
    let k = j + 1;
    while (k < t.length && t[k] !== '`' && !(t[k] === '$' && t[k + 1] === '{')) k += t[k] === '\\' ? 2 : 1;
    out.push([j, k + 1]);
    if (t[k] === '$') { tpl.push(depth); depth++; return k + 1; }
    return k;
  };
  for (let j = 0; j < t.length; j++) {
    const c = t[j], n = t[j + 1];
    if (c === '/' && (n === '/' || n === '*')) { const e = n === '/' ? t.indexOf('\n', j) : t.indexOf('*/', j + 2); const end = e < 0 ? t.length : e + (n === '/' ? 0 : 2); out.push([j, end]); j = end - 1; continue; }
    if (c === '"' || c === "'") { let k = j + 1; while (k < t.length && t[k] !== c && t[k] !== '\n') k += t[k] === '\\' ? 2 : 1; out.push([j, k + 1]); j = k; continue; }
    if (c === '/' && /(?:^|[(,=:[!&|?{};+\-*%<>~^]|\breturn|\btypeof)\s*$/.test(t.slice(Math.max(0, j - 12), j))) {
      let k = j + 1, cls = false;
      while (k < t.length && t[k] !== '\n' && (cls || t[k] !== '/')) { if (t[k] === '\\') k++; else if (t[k] === '[') cls = true; else if (t[k] === ']') cls = false; k++; }
      out.push([j, k + 1]); j = k; continue;
    }
    if (c === '`') { j = chunk(j); continue; }
    if (c === '}' && tpl.length && depth - 1 === tpl[tpl.length - 1]) { depth--; tpl.pop(); j = chunk(j); continue; }
    if (c === '{') depth++; else if (c === '}') depth--;
  }
  return out;
};
const HELPER_HUB = (src) => {
  if (!src.includes('hub-boot.mjs')) return false;
  const data = dataRanges(src), code = (m) => !data.some(([x, y]) => m.index >= x && m.index < y);
  const esc = (n) => n.replace(/\$/g, '\\$');
  const calls = [];
  for (const m of [...src.matchAll(/^import\s+([^;]*?)\s*\bfrom\s*(?=['"])/gm)].filter(code)) {
    if (!/^(['"])\.\/hub-boot\.mjs\1/.test(src.slice(m.index + m[0].length))) continue;
    const ns = /^\*\s*as\s+([A-Za-z_$][\w$]*)\s*$/.exec(m[1]);
    if (ns) calls.push(new RegExp(`(?<![\\w$.])${esc(ns[1])}\\s*\\.\\s*startHub\\s*\\(`, 'g'));
    const named = /\{([^}]*)\}/.exec(m[1]);
    if (named) for (const part of named[1].split(',')) { const b = /^\s*startHub(?:\s+as\s+([A-Za-z_$][\w$]*))?\s*$/.exec(part); if (b) calls.push(new RegExp(`(?<![\\w$.])${esc(b[1] || 'startHub')}\\s*\\(`, 'g')); }
  }
  return calls.some((re) => [...src.matchAll(re)].some(code));
};
const spawnsHub = memo((src) => SPAWN_HUB.test(src) || HELPER_HUB(src));
const doorsMemo = new Map();
function census(srcs, table, doors, { reach = null } = {}) {
  const names = Object.keys(srcs);
  const harnesses = names.filter((f) => /-harness\.mjs$/.test(f) && spawnsHub(srcs[f]));
  const boots = (f) => spawnsHub(srcs[f]) || harnesses.some((h) => srcs[f].includes(`'./${h}'`));
  if (!doorsMemo.has(doors)) doorsMemo.set(doors, memo((src) => { const code = codeOf(src); return Object.keys(doors).filter((k) => hitOf(code, doors[k].reach)); }));
  const doorsOf = (f) => doorsMemo.get(doors)(srcs[f]);
  const reaches = reach || ((f) => doorsOf(f).length > 0);
  const universe = names.filter((f) => /^test-.*\.mjs$/.test(f) && f !== SELF && boots(f) && reaches(f)).sort();
  const bad = [];
  for (const f of universe) {
    const row = table[f], src = srcs[f], ds = doorsOf(f);
    if (!row) { bad.push(`${f}: boots a hub and reaches the door(s) ${ds.join(' + ') || '?'} — and has no row (inject the CLI shape, or say why not)`); continue; }
    if (JSON.stringify([...(row.doors || [])].sort()) !== JSON.stringify([...ds].sort())) bad.push(`${f}: its row names the door(s) ${(row.doors || []).join(' + ') || 'none'}, its code reaches ${ds.join(' + ') || 'none'}`);
    if (row.injects && !(row.mark && row.mark.test(src))) bad.push(`${f}: says it injects (${row.injects}) and its mark is not in its text`);
    if (row.whyNot && READS_ROWS.test(src)) bad.push(`${f}: says its verdict cannot depend on the CLI shape — and it reads a CLI row selector (${src.match(READS_ROWS)[0]})`);
    if (!row.injects && !row.whyNot) bad.push(`${f}: its row neither injects nor says why not`);
  }
  const stale = Object.keys(table).filter((f) => !universe.includes(f));
  return { universe, harnesses, bad, stale, doorsOf };
}
// the doors, from the product
const SRC = path.join(repo, 'src');
const prod = Object.fromEntries(fs.readdirSync(SRC, { recursive: true }).filter((f) => /\.js$/.test(f)).map((f) => ['src/' + f.split(path.sep).join('/'), fs.readFileSync(path.join(SRC, f), 'utf8')]));
const dc = doorsCensus(prod, DOORS);
console.log(`  · the doors (${Object.values(dc.sites).reduce((x, y) => x + y, 0)} calls of the renderer in ${Object.keys(dc.sites).length} of ${Object.keys(prod).length} product files):`);
for (const [k, d] of Object.entries(DOORS)) console.log(`      ${k} — ${d.door}${d.at.length ? ' (' + [...new Set(d.at)].join(', ') + ')' : ''}`);
ok(dc.bad.length === 0 && Object.keys(dc.sites).length >= 8, `every call of the Agents renderer in src/ is a named door, each door's names stand in the product's text (${dc.bad.length} wrong)`, dc.bad.length ? dc.bad : dc.sites);
{
  const planted = doorsCensus({ ...prod, 'src/lib/zz-planted.js': "export function zz(app) { document.querySelector('.zz').onclick = () => app._showAgentsDialog?.(); }\n" }, DOORS);
  const twice = doorsCensus({ ...prod, 'src/lib/gear-menu.js': prod['src/lib/gear-menu.js'] + "\nexport const zz = (c) => c.app._showAgentsDialog();\n" }, DOORS);
  const comment = doorsCensus({ ...prod, 'src/lib/zz-planted.js': '// app._showAgentsDialog() — a comment names a door, it never opens one\n' }, DOORS);
  ok(gateOf(planted.bad.some((b) => b.startsWith('src/lib/zz-planted.js: 1 call(s) of the Agents renderer, the census names 0 — a NEW door'))) && gateOf(twice.bad.some((b) => b.startsWith('src/lib/gear-menu.js: 2 call(s)'))) && comment.bad.length === 0,
    'CONTROL: a new product door (a planted file) and a second call in a named door\'s file are each named; a comment that names the renderer is no door', { planted: planted.bad.slice(-1), twice: twice.bad.slice(-1), comment: comment.bad });
{ const IMP = "import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';\n";
  const counts = { named: IMP + 'const hub = startHub({ root });', renamed: "import { mintRoot, startHub as boot } from './hub-boot.mjs';\nconst hub = boot({ root });",
    namespace: "import * as HB from './hub-boot.mjs';\nconst hub = HB.startHub({ root });", doubleQuoted: 'import { startHub } from "./hub-boot.mjs";\nconst hub = startHub({ root });',
    multiLine: "import {\n  mintRoot,\n  startHub,\n} from './hub-boot.mjs';\nconst hub = startHub({ root });" };
  const never = { neverCalled: IMP + 'const x = 1;', commentBeside: "import { startHub } from './hub-boot.mjs'; // startHub({ root }) boots the hub\nconst x = 1;",
    stringCall: IMP + "const s = 'startHub(';", templateCall: IMP + 'const s = `startHub(${1})`;', aString: 'const s = `startHub(`;',
    renamedButOldName: "import { startHub as boot } from './hub-boot.mjs';\n// boot() — a comment, never a call\nconst hub = startHub({ root });",
    importInTemplate: "const FIX = `\nimport { startHub } from './hub-boot.mjs';\nstartHub({ root });\n`;", importInComment: "/*\nimport { startHub } from './hub-boot.mjs';\n*/\nstartHub({ root });",
    otherModule: "import { startHub } from './hub-boot-old.mjs';\nstartHub({ root });" };
  const wrongC = Object.entries(counts).filter(([, t]) => !HELPER_HUB(t)).map(([k]) => k), wrongN = Object.entries(never).filter(([, t]) => HELPER_HUB(t)).map(([k]) => k);
  ok(wrongC.length === 0 && wrongN.length === 0,
    `CONTROL: a suite on the boot helper boots a hub for this census when startHub is imported (named, renamed, a namespace, double quotes, over lines) AND called by its bound name; an import never called, a comment beside it, a string or a template that spells the call, the old name under a rename, an import inside a template or a comment, another module — none does (${Object.keys(counts).length} count, ${Object.keys(never).length} do not)`, { counted: wrongN, missed: wrongC }); }
}
// the suites that reach a door
const SCRIPTS = path.join(repo, 'scripts');
const srcs = Object.fromEntries(fs.readdirSync(SCRIPTS).filter((f) => /^test-.*\.mjs$/.test(f) || /-harness\.mjs$/.test(f)).map((f) => [f, fs.readFileSync(path.join(SCRIPTS, f), 'utf8')]));
const c = census(srcs, CLI_PRESENCE, DOORS);
console.log(`  · the suites (${c.universe.length} boot a hub and reach a door; harnesses that boot a hub: ${c.harnesses.join(', ') || 'none'}):`);
for (const f of c.universe) { const r = CLI_PRESENCE[f]; console.log(`      ${f} [${c.doorsOf(f).join(' + ')}] — ${r ? (r.injects ? 'INJECTS: ' + r.injects : 'WHY NOT: ' + r.whyNot) : 'NO ROW'}`); }
ok(c.universe.length >= 12 && verdictOf(['test-roster-reset-eta.mjs', 'test-cli-missing-chrome.mjs'].every((f) => c.universe.includes(f))), `the census scope is non-vacuous (${c.universe.length} suites — a harness's boot counts for the suites that import it)`, c.universe);
{ const want = { 'test-sidebar-rail.mjs': ['rail'], 'test-agents-overview.mjs': ['renderer', 'rail', 'usage'], 'test-resume-account-chrome.mjs': ['renderer', 'relogin'] };
  const got = Object.fromEntries(Object.keys(want).map((f) => [f, c.universe.includes(f) ? c.doorsOf(f) : null]));
  ok(verdictOf(Object.entries(want).every(([f, ds]) => JSON.stringify(got[f]) === JSON.stringify(ds) && !!CLI_PRESENCE[f])), 'the suites a selector\'s spelling missed are rows by their doors: test-sidebar-rail (the rail panel), test-agents-overview (the rail panel + the usage popup\'s Full overview), test-resume-account-chrome (the resume bar\'s 「重新登录」)', got); }
ok(c.bad.length === 0, `every suite that reaches a door names its doors and injects the shape or says why not, each claim checked (${c.bad.length} wrong)`, c.bad);
ok(c.stale.length === 0, `no row names a suite outside the census (${c.stale.length} stale)`, c.stale);
{
  const boot = plantText(`const srv = ${PLANT_SPAWN}(process.execPath, ['server.js'], { cwd: wt, env: { ...process.env } });\n`);
  const planted = census({ ...srcs, 'test-zz-planted.mjs': boot + "await evalJs(`app._showAgentsDialog(); document.querySelector('.prog-head .prog-acts')`);\n" }, CLI_PRESENCE, DOORS);
  const railOnly = census({ ...srcs, 'test-zz-planted.mjs': boot + "await evalJs(`app.sidebar._railGo('agents'); document.querySelector('.rail-panel').scrollWidth`);\n" }, CLI_PRESENCE, DOORS);
  const wrongDoors = census({ ...srcs, 'test-zz-planted.mjs': boot + "await evalJs(`app.sidebar._railGo('agents')`);\n" }, { ...CLI_PRESENCE, 'test-zz-planted.mjs': { doors: ['renderer'], whyNot: 'reads nothing about the CLI' } }, DOORS);
  const reads = census({ ...srcs, 'test-zz-planted.mjs': boot + "await evalJs(`app._showAgentsDialog(); document.querySelectorAll('.prog-acts button').length`);\n" }, { ...CLI_PRESENCE, 'test-zz-planted.mjs': { doors: ['renderer'], whyNot: 'reads nothing about the CLI' } }, DOORS);
  const pick = (r, re) => r.bad.some((b) => re.test(b));
  // the ONE boot counts as a boot: a planted suite that starts its hub through hub-boot.mjs and reaches the dialog with no row is named;
  // RED: the census's spawn-only spelling (the form before) lets it pass unseen
  const viaHelper = "import { mintRoot, startHub } from './hub-boot.mjs';\nconst hub = startHub({ root, tree: wt, port: PORT, env });\n";
  const plantedH = census({ ...srcs, 'test-zz-planted.mjs': viaHelper + "await evalJs(`app._showAgentsDialog(); document.querySelector('.prog-head .prog-acts')`);\n" }, CLI_PRESENCE, DOORS);
  ok(gateOf(pick(plantedH, /^test-zz-planted\.mjs: boots a hub and reaches the door\(s\) renderer — and has no row/)) && !SPAWN_HUB.test(viaHelper),
    'CONTROL: a planted suite that boots through hub-boot.mjs startHub (no spawn of its own) and reaches the dialog with no row is named — the spawn-only spelling alone would miss it', plantedH.bad.slice(-1));
  ok(gateOf(pick(planted, /^test-zz-planted\.mjs: boots a hub and reaches the door\(s\) renderer — and has no row/)) && gateOf(pick(railOnly, /^test-zz-planted\.mjs: boots a hub and reaches the door\(s\) rail — and has no row/)) && gateOf(pick(wrongDoors, /^test-zz-planted\.mjs: its row names the door\(s\) renderer, its code reaches rail/)) && verdictOf(pick(reads, /^test-zz-planted\.mjs: says its verdict cannot depend/)),
    'CONTROL: a planted suite with no row (through the dialog, and through the rail panel alone), a row whose doors are not its code\'s and a «why not» suite that reads a program\'s acts are each named',
    { planted: planted.bad.slice(-1), railOnly: railOnly.bad.slice(-1), wrongDoors: wrongDoors.bad.slice(-1), reads: reads.bad.slice(-1) });
  // MUTANT (r1's predicate — a selector's spelling): the rail / re-login / overview suites fall outside it, their rows stale, RED by name
  const R1_DRAWS = /_showAgentsDialog\s*\(|\.ob-backend\b|ob-backends|\.prog-(?:head|acts)\b/;
  const r1 = census(srcs, CLI_PRESENCE, DOORS, { reach: (f) => R1_DRAWS.test(srcs[f]) });
  const missed = ['test-sidebar-rail.mjs', 'test-agents-overview.mjs', 'test-resume-account-chrome.mjs'];
  ok(verdictOf(missed.every((f) => r1.stale.includes(f) && !r1.universe.includes(f))), `MUTANT (r1's predicate, a selector's spelling): ${r1.universe.length} suites — ${missed.join(', ')} fall outside it, RED by name (${r1.stale.length} rows stale: ${r1.stale.join(', ')})`, { universe: r1.universe, stale: r1.stale });
}

for (const r of copiesCensus(MUT.files, MUT.dir, repo, { minCopies: 4 })) ok(verdictOf(r.pass), 'tree: ' + r.name + (r.pass ? '' : ' — ' + r.detail));
console.log(`  · B-1279 (主开发 r9481): the planted texts this run read — ${PLANTED_TEXTS.length}, ${PLANTED_TEXTS.reduce((a, t) => a + t.length, 0)} chars in all, fnv-1a ${plantDigest(PLANTED_TEXTS.join('\u0000'))} (the same before and after their starts were built from pieces)`);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
