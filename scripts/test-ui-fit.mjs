#!/usr/bin/env node
// THE FIT LAWS AS THE TREE STATES THEM (lane ui-phone-and-fit — the owner's «走查一下所有界面», 108 findings; pick 1 = the
// rail, the check row and four one-rule majors). In-process, no browser: the drawn half is test-ui-fit-chrome. Every list is
// read off the tree (scripts/ui-fit-census.mjs), so a new rail door, a new check-row label or a new rule is counted at once.
//   ① THE RAIL'S PANELS: every door of PANEL_TABS (src/lib/sidebar-rail.js) names how its rows read at the sidebar's 260 px
//      and its 200 px floor — the rail row (railRow), the button-bar rule, or a stated reason; a door with no line is red
//   ② THE ROW AND THE BAR: the rail row and the button-bar rules as written; the Agents panel's bars wear the bar (its
//      status rows by selector — their class is the phone fold's census); NO rule cuts the words of a rail control
//      (text-overflow on a class a rail renderer gives a button — the base's «+ 添加 ChatGPT 账号…» drew «+ 添加 Ch…»)
//   ③ THE PORTS PANEL RENDERS ONCE (#9): ONE latest render (utils.js latestRender since the .407 move), committed whole (the base cleared, awaited,
//      appended — two renders drew the forwards, the scan and the input twice)
//   ④ THE TOUR STEPS ASIDE (#4): a guided window opened from the tour hides the tour while it is up and brings it back
//   ⑤ THE DISK NOTICE TAKES ITS OWN LINE (#3): the editor's bar wraps while «the file on disk changed» stands
//   ⑤b the code editor and the finger rule (B-9b12)
//   ⑥ THE CHECK ROW (M6): the row rule comes after `.dialog-body label` at its weight; no class a check-row label wears
//      (70-odd labels the client builds around a checkbox or a radio) stacks the row (a column, centred text, a block)
//   ⑧ A ROW's QUESTION AND ITS PRESSES (2.369.468, a person: «我也没法回复这个问题啊»): in every template of an account's row, nothing
//      that draws a press stands inside the name's line (.acct-key-line and its .acct-key-tail), which is one line, cut at its end:
//      a question, its answers and a press beside a sentence are blocks of their own under the row (.acct-row-ask), wrapped
//   ⑨ THE MARK AT A MOUNTED SERVICE (src/lib/svc-mark.js): whatever draws a service's address under ours draws the mark in the same row, and the
//      window that names a mount says the same sentence; the sentence is there in each language; a finger gets the box alone, a mouse the tip
// Each census has its RED control (a planted site / rule, or the base's shape) printed beside it.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { clientSources, checkLabelSites, stackingRules, railPanels } from './ui-fit-census.mjs';
import { linesGrew } from './lib/fit-ladder.mjs';
import { cssRules, selectorList, lastCompound } from './lib/css-rules.mjs';
import { createRequire } from 'node:module';
import { installPageDom } from './lib/page-dom.mjs';

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(repo, p), 'utf8');
let pass = 0, fail = 0;
const check = (n, c, e) => { if (typeof n !== 'string') throw new Error(`check: the name goes FIRST (got a ${typeof n})`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.log(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : ''}`); } };
const CSS = Object.fromEntries(fs.readdirSync(path.join(repo, 'public')).filter((f) => f.endsWith('.css')).map((f) => [f, read('public/' + f)]));
const RULES = Object.entries(CSS).flatMap(([f, s]) => cssRules(s, f));
const STYLE = read('public/style.css');
const RAIL = read('src/lib/sidebar-rail.js'), PLUG = read('src/lib/plugins-ui.js'), JOBS = read('src/lib/jobs-panel.js'), AGENTS = read('src/lib/manage-agents.js'), ROW = read('src/lib/rail-row.js');

// ① THE RAIL'S PANELS — each door's line: how its rows read at 260 and at 200 (pictures: the lane's pick-1 folder)
const LEDGER = {
  plugins: { how: 'railRow', pin: () => /const row = railRow\(\{ className: 'plugin-row'/.test(PLUG) },
  jobs: { how: 'railRow + btn-bar', pin: () => /railRow\(\{ row: l1, lead: dot, main: \[name, st\]/.test(JOBS) && /bar\.className = 'jobs-rail-bar btn-bar'/.test(JOBS) && /bar\.className = 'jobs-toolbar btn-bar'/.test(JOBS) },
  agents: { how: 'the programs\' cards: one line a row, two, or folded, by the width of the card itself (container rules: test-account-folds, and drawn at each width in test-account-lines-chrome)', pin: () => /const card = programCard\(body, b\.key\)/.test(AGENTS) && ['789.98px', '319.98px'].every((w) => STYLE.includes(`@container prog (max-width: ${w}) {`)) && /\.rail-panel\.agents-dialog-body > \.agents-tabs \{ flex-wrap: wrap; \}/.test(STYLE) },
  ports: { how: 'reason: a row is a mono port, its process and icon buttons — no worded control; drawn whole at 200', pin: () => /_renderPortsPanel\(c\)/.test(RAIL) },
  channels: { how: 'reason: its rows are the channels list (ellipsized names, a count) — no worded control in a row; drawn whole at 200', pin: () => /renderChannelsPanel\(this\.app, c\)/.test(RAIL) },
  system: { how: 'reason: charts and stat lines; its process rows are icon buttons — drawn at 200', pin: () => /_renderSystemPanel\(c\)/.test(RAIL) },
};
const tabs = railPanels(RAIL);
check(`① the rail's doors read off the tree: ${tabs.join(', ')} (PANEL_TABS)`, tabs.length >= 6, tabs);
for (const t of tabs) check(`① «${t}» names how its rows read at 260 and 200 — ${LEDGER[t] ? LEDGER[t].how : 'NO LINE'}`, !!LEDGER[t] && LEDGER[t].pin(), LEDGER[t] ? 'the pin of its line no longer holds' : 'a new rail door: give it the rail row, the bar, or a reason');
check('① CONTROL: a planted door (PANEL_TABS + «zz») has no line', !railPanels(RAIL.replace("'system']", "'system', 'zz']")).every((t) => LEDGER[t]));
for (const t of Object.keys(LEDGER)) check(`① the line «${t}» names a door that exists`, tabs.includes(t));

// ② THE ROW AND THE BAR
const rule = (sel) => RULES.find((r) => r.sel === sel);
const has = (sel, ...decl) => { const r = rule(sel); return !!r && decl.every((d) => r.body.replace(/\s+/g, ' ').includes(d)); };
check('② the rail row: a wrapping flex row; the name block keeps 9 em beside the controls, else the controls take the next line',
  has('.rail-row', 'display: flex', 'flex-wrap: wrap') && has('.rail-row > .rail-row-main', 'flex: 1 1 9em', 'min-width: 0') && has('.rail-row-name', 'overflow-wrap: break-word', 'word-break: normal'));
check('② …a control keeps its whole width and never cuts its words (text-overflow: clip; it wraps inside itself only when alone wider than the line)',
  has('.rail-row > .rail-row-ctl > *', 'flex: 0 0 auto', 'text-overflow: clip') && has('.rail-row > .rail-row-ctl', 'flex-wrap: wrap', 'margin-left: auto'));
check('② the rail row\'s main keeps its parts apart: a wrapping flex with a gap (a job\'s name and its state never run together — the reader\'s must-fix «dev-serverdown»), a block part on its own line',
  has('.rail-row > .rail-row-main', 'display: flex', 'flex-wrap: wrap', 'column-gap: 0.5em') && has('.rail-row > .rail-row-main > div', 'flex: 1 1 100%'));
check('② CONTROL: the shape the reader caught (the main a plain block — 419127b57) is red', !(() => { const r = cssRules('.rail-row > .rail-row-main { flex: 1 1 9em; min-width: 0; }').find((x) => x.sel === '.rail-row > .rail-row-main'); return !!r && /display: flex/.test(r.body) && /column-gap/.test(r.body); })());
check('② the button bar: words take 12 em, buttons wrap WHOLE to the next line',
  has('.btn-bar', 'flex-wrap: wrap') && has('.btn-bar > .btn-bar-text', 'flex: 1 1 12em') && has('.btn-bar > :is(button, .btn-bar-group)', 'flex: 0 0 auto', 'white-space: nowrap'));
const offRows = (src) => /const menuRows = rest\.flatMap\(\(c\) => \(c\.tagName === 'BUTTON' \? \[c\] : \[\.\.\.c\.querySelectorAll\('button'\)\]\)\);/.test(src) && /const rows = menuRows;/.test(src) && /rows\.map\(\(c\) => \(c\.disabled \? \{ label: labelOf\(c\), off: c\.title \|\| t\('not available'\) \} : \{ label: labelOf\(c\), title: c\.title \|\| '', action: \(\) => c\.click\(\) \}\)\)/.test(src) && !/showToast|disabled: false/.test(src);
check('② the «⋯» of a rail row lists a folded GROUP as its buttons; a control that cannot act is an OFF row that says why ON the row (ui-controls\' rule, 2.369.402) — never a toast, never a silent nothing', offRows(ROW));
check('② CONTROL: the toast form (a live row whose press toasts its tip, dd3b18e0a\'s) is refused', !offRows(ROW.replace(/rows\.map\(\(c\) => \(c\.disabled \? [^\n]*\)\)\);/, "rows.map((c) => ({ label: labelOf(c), title: c.title || '', disabled: false, action: () => { if (c.disabled) showToast(c.title); else c.click(); } })));")));
const keeperRule = (src) => /const keeper = \(c\) => c\.getAttribute\?\.\('aria-hidden'\) === 'true';/.test(src) && /const acts = list\.filter\(\(c\) => !keeper\(c\)\);/.test(src)
  && /rowActionsFold\(\{ items: acts\.map\(/.test(src) && /if \(keeper\(c\) \|\| !folded\.has\(String\(acts\.indexOf\(c\)\)\)\) ctl\.appendChild\(c\);/.test(src) && /const rest = acts\.filter\(/.test(src);
check('② a PLACE-KEEPER is no control: an unseen slot (aria-hidden — a plugin\'s ⚙ with nothing to configure) never counts toward the fold and never folds (the .408 prep mirror: counted, it folded into a «⋯» with an EMPTY menu)', keeperRule(ROW)
  && /none\.setAttribute\('aria-hidden', 'true'\); return none;/.test(PLUG));
check('② CONTROL: the rail row that counted every control (the .408 train\'s tip bf915109d) is refused', !keeperRule(ROW.replace(/const keeper = [^\n]*\n\s*const acts = [^\n]*\n/, '').replace('items: acts.map(', 'items: list.map(').replace(/list\.forEach\(\(c\) => \{ if \(keeper\(c\) \|\| !folded\.has\(String\(acts\.indexOf\(c\)\)\)\) ctl\.appendChild\(c\); \}\);/, "list.forEach((c, i) => { if (!folded.has(String(i))) ctl.appendChild(c); });").replace('const rest = acts.filter(', 'const rest = list.filter(')));
// the hosted fit run's two rows (the .408 prep mirror: a runner with no rclone and a worktree checkout drew them; this box drew neither)
const MOUNTS_SRC = read('src/lib/sidebar-mounts.js');
const rcloneCard = (src, css) => /warn\.className = 'mounts-env-card mounts-rclone-warn btn-bar';/.test(src) && /<div class="mounts-env-head btn-bar-text"><b>\$\{escHtml\(tr\('One-time setup needed'\)\)\}<\/b><span>\$\{escHtml\(tr\('Connecting storage needs a small helper tool\. Install it here — no terminal required\.'\)\)\}<\/span><\/div>/.test(src)
  && /ib\.textContent = tr\('Install rclone'\);/.test(src) && /\.mounts-rclone-warn \.mounts-env-head span \{ white-space: normal; overflow: visible; \}/.test(css);
check('② the Remote column\'s set-up card (no rclone) is a button bar — its sentence wraps, «安装 rclone» wraps WHOLE — in the person\'s language', rcloneCard(MOUNTS_SRC, STYLE));
check('② CONTROL: the card the runner drew (a space-between row, an English one-line preview) is refused', !rcloneCard(MOUNTS_SRC.replace("warn.className = 'mounts-env-card mounts-rclone-warn btn-bar';", "warn.className = 'mounts-env-card mounts-rclone-warn';"), STYLE));
const columnRules = (css) => /\.rail-panel :is\(\.ob-warn, \.ob-ok, \.ob-bad, \.ob-ver\) \{ overflow-wrap: anywhere; \}/.test(css)
  && /\.rail-row > \.rail-row-ctl > \[aria-hidden="true"\] \{ display: none; \}/.test(css);
check('② the rail column\'s refusals and receipts break anywhere (a path or a variable name has no break of its own — every such line, not one site), and a place-keeper keeps no place', columnRules(STYLE));
check('② CONTROL: the sheet without those rules is refused', !columnRules(STYLE.replace('.rail-panel :is(.ob-warn, .ob-ok, .ob-bad, .ob-ver) { overflow-wrap: anywhere; }', '')));
// B-db5d (the owner, 2026-11-18, a manifest plugin's row at a narrow width: «更新 卸载应该收进...里»): the row's Update… / Uninstall…
// cluster ALWAYS folds — the control says it (data-rail-fold="always"), railRow hands it to the PURE model as `always` (uncounted,
// so the ⚙ keeps its place), and no rule of the sheet draws that cluster inline any more
const alwaysFold = (plug, row, css) => /actions\.className = 'plugin-row-actions'; actions\.dataset\.railFold = 'always';/.test(plug)
  && /always: c\.dataset\?\.railFold === 'always' \}\)\), widthPx: 1e9, max \}\);/.test(row) && !/\.plugin-row-actions\b/.test(css);   // stale-pins: kept (a deliberate absence: no rule draws the cluster)
check('② B-db5d: a manifest plugin\'s Update… / Uninstall… cluster always folds into the row\'s «⋯» (data-rail-fold="always" → rowActionsFold `always`), and no rule draws it inline', alwaysFold(PLUG, ROW, STYLE));
check('② CONTROL: the checkpoint f6ad84f50\'s row (the cluster counted like any control — the ⚙ folded, the two buttons inline) is refused', !alwaysFold(PLUG.replace(" actions.dataset.railFold = 'always';", ''), ROW, STYLE)
  && !alwaysFold(PLUG, ROW.replace(", always: c.dataset?.railFold === 'always'", ''), STYLE));
check('② CONTROL: a sheet that draws the cluster again (the checkpoint\'s `.plugin-row .rail-row-ctl > .plugin-row-actions` rule) is refused', !alwaysFold(PLUG, ROW, STYLE + '\n.plugin-row .rail-row-ctl > .plugin-row-actions { display: flex; gap: 6px; }\n'));
const noEmptyMenu = (row) => /const menuRows = rest\.flatMap\(\(c\) => \(c\.tagName === 'BUTTON' \? \[c\] : \[\.\.\.c\.querySelectorAll\('button'\)\]\)\);\n\s+if \(menuRows\.length\) \{/.test(row);
check('② B-db5d: a «⋯» is drawn only when its menu has a row — a folded group with no button gives none (never a menu that opens empty)', noEmptyMenu(ROW));
check('② CONTROL: the rail row that drew a «⋯» for any fold (if (folded.size)) is refused', !noEmptyMenu(ROW.replace('if (menuRows.length) {', 'if (folded.size) {')));
// B-db5d — THE NAME KEEPS ITS ROOM (the coordinator's law, 04:47Z: at no width of the ladder does a plugin's NAME stand on more lines
// than at the checkpoint; the controls go UNDER the name before it is squeezed): an INSTALLED row (plugins-ui marks it; its name
// carries the id in brackets) gives the name block a 16 em basis, so where name and controls do not fit on one line the controls
// take their own line. The MEASURED walks (bl-chat-b's pics-db5d.mjs over each built tree — the checkpoint f6ad84f50, B-db5d's 9 em
// row, the cure — at the rail's 200 / 260 / 280 / 320 (+1440) and the phone dialog's 280 / 320 / 390 / 768, en + zh) are kept in
// scripts/fixtures/plugin-row-name-lines.json; PURE fit-ladder linesGrew judges them; the rule and its mark are pinned.
const NL = JSON.parse(read('scripts/fixtures/plugin-row-name-lines.json'));
const roomRule = (css, plug) => /\n\.rail-row\.plugin-row-installed > \.rail-row-main \{ flex-basis: 16em; \}/.test(css) && /if \(installed\) row\.classList\.add\('plugin-row-installed'\);/.test(plug) && /fact, installed: true \}\)\);/.test(plug);
check(`② B-db5d: at every width of the ladder an installed plugin's name stands on no more lines than at the checkpoint (${NL.after.length} widths measured; grew: ${JSON.stringify(linesGrew(NL.before, NL.after))})`, NL.after.length >= 18 && linesGrew(NL.before, NL.after).length === 0, linesGrew(NL.before, NL.after));
check(`② CONTROL: B-db5d's 9 em row (the measured walk the law was read on) is caught — the name grew at ${linesGrew(NL.before, NL.nineEm).map((g) => g.at).join(', ')}`, linesGrew(NL.before, NL.nineEm).length >= 1);
check('② B-db5d: the installed row\'s rule and its mark stand (the 16 em basis; plugins-ui marks only the installed rows)', roomRule(STYLE, PLUG));
check('② CONTROL: the 9 em basis back (the rule gone) or the mark gone is refused', !roomRule(STYLE.replace('\n.rail-row.plugin-row-installed > .rail-row-main { flex-basis: 16em; }', ''), PLUG) && !roomRule(STYLE, PLUG.replace("  if (installed) row.classList.add('plugin-row-installed');\n", '')));
// B-a139 (the release scoped it to the three web-login dialogs; «the general law: B-a139»): THE LOCK'S WORDS ARE NEVER CUT, ON ANY
// DOOR — the house picker's block wraps a locked row's words and a locked chip's words (and the row / chip with short room), no door
// keeps a scoped copy, and the automation-key dialogs' 320 px floor is never wider than a phone. Every door that hands the picker
// LOCKED rows (a principalPicker call with a `locked` option) is named here with the chrome suite that fits it at 280 and 360.
const lockRules = (css) => /\n\.pp-row\.pp-locked > \.pp-lock-why \{ white-space: normal; overflow-wrap: anywhere; \}/.test(css) && /\n\.pp-row\.pp-locked \{ flex-wrap: wrap; \}/.test(css)
  && /\n\.pp-chip-locked \{ flex-wrap: wrap; \}/.test(css) && /\n\.pp-chip-locked > \.pp-chip-why \{ white-space: normal; overflow-wrap: anywhere; \}/.test(css) && /\n\.pp-chip-locked > \.pp-chip-name \{ white-space: normal; overflow-wrap: anywhere; \}/.test(css)
  && !/\.vw-login-(grant-dialog|site-pick|totp-dialog) \.pp-(row|chip)/.test(css)
  && /\.vw-ak-dialog \.dialog-body \{[^}]*min-width: min\(320px, calc\(100vw - 48px\)\);/.test(css);
check('② B-a139: the lock\'s words wrap on EVERY door (the picker\'s own rules, no scoped copy) and the automation-key dialogs\' floor is never wider than a phone', lockRules(STYLE));
check('② CONTROL: the release\'s sheet (the wrap scoped to the three login dialogs, the 320 px floor) is refused', !lockRules(STYLE.replace('\n.pp-row.pp-locked > .pp-lock-why { white-space: normal; overflow-wrap: anywhere; }', '')) && !lockRules(STYLE.replace('min-width: min(320px, calc(100vw - 48px));', 'min-width: 320px;')) && !lockRules(STYLE + '\n.vw-login-grant-dialog .pp-row.pp-locked { flex-wrap: wrap; }\n'));
const LOCK_DOORS = { 'src/lib/vault-login-grants.js': 'scripts/test-login-grant-chrome.mjs' };   // a door that passes locked rows → the suite that fits it
const pickerCalls = (src) => [...src.matchAll(/\bprincipalPicker\(/g)].map((m) => { let d = 0, j = m.index + m[0].length - 1; for (; j < src.length; j++) { const ch = src[j]; if (ch === '(') d++; else if (ch === ')' && --d === 0) break; } return src.slice(m.index, j + 1); });   // each call's own text, balanced
const lockDoors = (srcs) => Object.entries(srcs).filter(([f, src]) => f !== 'src/lib/principal-picker.js' && pickerCalls(src).some((c) => /[,{(]\s*locked\s*[,}:)]/.test(c) || /^principalPicker\(\s*(\{\s*\.\.\.|[A-Za-z_$])/.test(c))).map(([f]) => f).sort();   // an options object spread in, or passed by name, is counted too: it may carry `locked`
const doorsNamed = (srcs) => { const found = lockDoors(srcs); return { found, unnamed: found.filter((f) => !LOCK_DOORS[f]), unfit: found.filter((f) => LOCK_DOORS[f] && !(() => { const t = read(LOCK_DOORS[f]); return /\[280, \d+, true\]/.test(t) && /\[360, \d+, true\]/.test(t) && t.includes('.pp-row.pp-locked .pp-lock-why'); })()) }; };
{ const SRC = clientSources(repo), d = doorsNamed(SRC);
  check(`② B-a139: every door that hands the picker locked rows is named with a chrome suite that fits its lock's words at 280 and 360 (${d.found.join(', ')})`, d.found.length >= 1 && !d.unnamed.length && !d.unfit.length, d);
  const planted = doorsNamed({ ...SRC, 'src/lib/zz-new-door.js': "const p = principalPicker({ items, multi: true, locked });\n" });
  check('② CONTROL: a new door passing locked rows with no fit suite named is caught', planted.unnamed.includes('src/lib/zz-new-door.js'), planted); }
check('② railRow folds more than ROW_INLINE_MAX controls into ONE «⋯» (the PURE rowActionsFold) whose rows are their own words',
  /import \{ rowActionsFold, ROW_INLINE_MAX \} from '\.\/row-fold-model\.js'/.test(ROW) && /rowActionsFold\(/.test(ROW) && /showContextMenu\(/.test(ROW) && /max = ROW_INLINE_MAX/.test(ROW));   // stale-pins: kept — asked of the side panel's rows (src/lib/rail-row.js)
// the census: the classes rail renderers give a BUTTON, and the rules that would cut its words
const RAIL_FILES = { 'src/lib/plugins-ui.js': PLUG, 'src/lib/jobs-panel.js': JOBS, 'src/lib/manage-agents.js': AGENTS, 'src/lib/program-cards.js': read('src/lib/program-cards.js'), 'src/lib/sidebar-rail.js': RAIL, 'src/lib/rail-row.js': ROW };
const buttonClasses = (files) => {
  const out = new Set(); const add = (c) => String(c || '').split(/\s+/).forEach((x) => /^[a-z][\w-]+$/.test(x) && out.add(x));
  for (const s of Object.values(files)) {
    for (const m of s.matchAll(/(\w+)\s*=\s*document\.createElement\('button'\)/g)) add((new RegExp(`\\b${m[1]}\\.className\\s*=\\s*'([^']*)'`).exec(s.slice(m.index, m.index + 400)) || [])[1]);
    for (const m of s.matchAll(/\bmk\(\s*'button'\s*,\s*'([^']*)'/g)) add(m[1]);
    for (const m of s.matchAll(/<button[^>]*class="([^"$]*)/g)) add(m[1]);
    for (const m of s.matchAll(/iconButton\(\{[^\n]*?\bcls: '([^']*)'/g)) add(m[1]);   // (row B-6631: the ONE maker of an icon that is pressed)
  }
  for (const x of ['primary', 'danger']) out.delete(x);   // state classes, not controls of their own
  return out;
};
const cuts = (rules, cls) => rules.filter((r) => /text-overflow:\s*ellipsis/.test(r.body) && selectorList(r.sel).some((x) => [...lastCompound(x).matchAll(/\.([\w-]+)/g)].some((m) => cls.has(m[1]))));
const BTN = buttonClasses(RAIL_FILES);
const cutNow = cuts(RULES, BTN);
check(`② CENSUS: no rule cuts the words of a rail control (${BTN.size} button classes in the five rail renderers, every rule of public/*.css)`, BTN.size > 30 && cutNow.length === 0, cutNow.map((r) => `${r.file}: ${r.sel}`));
check('② CONTROL: the base\'s «.acct-roster-head .acct-add { … text-overflow: ellipsis }» is caught', cuts(cssRules('.acct-roster-head .acct-add { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }'), BTN).length === 1);

// ③ THE PORTS PANEL RENDERS ONCE
// (the .407 move: ui-controls-and-bugs cured the same double draw with ONE helper, utils.js latestRender, which the move kept —
// the law is read through it: the Ports render is a latestRender, and the helper builds off-DOM, drops an older build after
// its await and commits ONE replaceChildren; the panel's own body never writes the container)
const UTL = read('src/lib/utils.js');
const latestBody = (() => { const i = UTL.indexOf('export function latestRender('), j = UTL.indexOf('\n}\n', i); return i >= 0 && j > i ? UTL.slice(i, j + 3) : ''; })();
const portsBody = (() => { const i = RAIL.indexOf('const render = latestRender(c, async (out) => {'), j = RAIL.indexOf('\n      });\n', i); return i > 0 && j > i ? RAIL.slice(i, j) : ''; })();
const rendersOnce = (b) => /const mine = \+\+gen;/.test(b) && /const out = document\.createElement\('div'\);/.test(b) && /await build\(out\);\s*\n\s*if \(mine !== gen \|\| !container\.isConnected\) return false;/.test(b)
  && /container\.replaceChildren\(\.\.\.out\.childNodes\);/.test(b) && !/container\.(appendChild|append)\(|container\.innerHTML = ''/.test(b);
check('③ the Ports panel: ONE latest render (utils.js latestRender) — built off-DOM, an older build dropped after its await, ONE replaceChildren commits; the panel\'s body never writes its container', rendersOnce(latestBody) && portsBody.length > 0 && !/\bc\.(appendChild|append|replaceChildren)\(|\bc\.innerHTML = /.test(portsBody), portsBody.slice(0, 200));
check('③ CONTROL: the base\'s shape (the container cleared before the await, appended after) is caught', !rendersOnce("export function latestRender(container, build) { let gen = 0; return async () => { const mine = ++gen; container.innerHTML = ''; await build(container); if (mine !== gen || !container.isConnected) return false; container.appendChild(x); }; }"));

// ④ THE TOUR STEPS ASIDE
const FLOWS = read('src/lib/setup-flows.js');
check('④ a guided window opened from the tour (#welcome.onboarding) hides the tour while its outcome pends and brings it back whatever ended it',
  /const welcome = own && document\.getElementById\('welcome'\);/.test(FLOWS) && /welcome\.classList\.add\('ob-yield'\);\s*outcome\.finally\(\(\) => welcome\.classList\.remove\('ob-yield'\)\);/.test(FLOWS)
  && has('#welcome.onboarding.ob-yield', 'visibility: hidden'));

// ⑤ THE DISK NOTICE IS ITS OWN ROW (the restack for 2.369.412 — ui-needs-a-button's need line MEETS ui-phone-and-fit's wrap mark;
// 主开发's ruling 2026-11-11 14:09Z, restated 2026-11-18 20:10Z): the notice is the NEED LINE on its own row under the toolbar, with its
// two doors (reload from disk · keep my changes); the bar carries no wrap mark — nothing in the toolbar wraps. The phone-width
// geometry (the bar one line with the notice shown and after each door) is test-ui-fit-chrome ⑤'s
const ED = read('src/lib/code-editor.js'), VW = CSS['viewers.css'];
const diskLaw = (ed, vw) => ({
  ownRow: /container\.append\(toolbar, this\._diskChip, /.test(ed),
  notInBar: !/toolbarLeft\.append\([^)\n]*this\._diskChip/.test(ed),
  doors: /door: 'disk-reload'/.test(ed) && /door: 'disk-keep'/.test(ed),
  noMark: !/ce-disk-changed/.test(ed) && !/ce-disk-changed/.test(vw),
});
const dl = diskLaw(ED, VW);
check('⑤ the disk notice is the need line on its OWN row under the toolbar (both doors: reload from disk, keep my changes), never inside the bar — and the bar carries no wrap mark in the editor or viewers.css', dl.ownRow && dl.notInBar && dl.doors && dl.noMark, dl);
// RED CONTROL, its plant proven first: the release's mark put back on the notice's show line
const SHOW = "if (this.modified) this._diskChip.style.display = '';";
const plantedED = ED.replace(SHOW, "if (this.modified) { this._diskChip.style.display = ''; this._toolbarEl?.classList.add('ce-disk-changed'); }");
const plantIn = ED.includes(SHOW) && plantedED !== ED && /classList\.add\('ce-disk-changed'\)/.test(plantedED);   // stale-pins: kept — the release's wrap mark, read in the copy this RED control plants
check('⑤ RED CONTROL: the plant is in its copy (the release\'s wrap mark on the show line) — and the law reads that copy red', plantIn && !diskLaw(plantedED, VW).noMark, { plantIn });

// ⑤b THE FINGER RULE IN THE EDITOR (B-9b12): on a touch screen the code editor DRAWS max(16, the chosen size) — public/style.css
// «EVERY FIELD AT 16 PX ON A FINGER» (a phone zooms the page into a smaller field) — and SAYS so: the size control shows the size
// drawn, «−» at 16 says why in ONE toast (a title is for a mouse), «+» counts from the size drawn; the size is written on the
// SCROLLER too, because the rule's `1em` is the parent's size (the release drew 16 for every chosen size, 12 to 24, measured under
// touch emulation). The editor's OWN methods run here on a stand-in (its source sliced), with a touch switch; the Ctrl+G pane
// (external-editor.js) reads the same stored size through the same helpers
const EXT = read('src/lib/external-editor.js');
const fnSrc = (src, name) => { const i = src.indexOf(`export function ${name}(`), j = src.indexOf('\n}\n', i); return i >= 0 && j > i ? src.slice(i + 'export '.length, j + 2) : ''; };
const methSrc = (src, head) => { const i = src.indexOf('\n  ' + head); if (i < 0) return ''; const eol = src.indexOf('\n', i + 1), line = src.slice(i + 1, eol); if (/\}\s*$/.test(line)) return line; const j = src.indexOf('\n  }\n', i); return j > i ? src.slice(i + 1, j + 4) : ''; };
const METHS = ['_finger() {', '_paintFontSize() {', '_applyFontSize() {', '_changeFontSize(delta) {', '_getFontSizeExtension() {'];
const rigOf = (ed) => (touch, chosen) => {
  const srcs = [fnSrc(ed, 'editorFontFace'), fnSrc(ed, 'editorFontTheme')], meths = METHS.map((h) => methSrc(ed, h));
  if (srcs.some((x) => !x) || meths.some((x) => !x)) return null;
  const calls = { toast: 0, saved: [] };
  const proto = new Function('isTouchDevice', 'EditorView', 't', 'sayFingerFloor', 'saveEditorSettings', `${srcs.join('\n')}\nreturn {\n${meths.join(',\n')}\n};`)(
    () => touch, { theme: (o) => o }, (w, v) => (v && v.n != null ? w.replace('{n}', v.n) : w), () => { calls.toast++; }, (st) => { calls.saved.push(st.fontSize); });
  const o = Object.assign(Object.create(proto), { _settings: { fontSize: chosen }, fontSizeDisplay: { textContent: '', title: '' }, _sizeDown: { title: '', setAttribute() {} }, _fontSizeCompartment: { reconfigure: (x) => x } });
  o.editorView = { dispatch: (x) => { o.lastTheme = x.effects; } };
  return { o, calls };
};
const SEL = '.cm-scroller, .cm-content, .cm-gutters';
const scenes = (ed) => {
  const rig = rigOf(ed), bad = [];
  if (!rig) return ['the editor\'s methods or helpers are not in code-editor.js'];
  { const { o, calls } = rig(true, 14); o._paintFontSize(); const th = o._getFontSizeExtension();
    if (o.fontSizeDisplay.textContent !== '16px') bad.push(`touch, chosen 14: the control shows «${o.fontSizeDisplay.textContent}», not the size drawn «16px»`);
    if (!th || !th[SEL] || th[SEL].fontSize !== '16px') bad.push(`touch, chosen 14: the theme writes ${JSON.stringify(th)} — not 16px on the scroller, the content and the gutters`);
    o._changeFontSize(-1); if (calls.toast !== 1 || o._settings.fontSize !== 14 || calls.saved.length) bad.push(`touch at 16: «−» must say why and change nothing (toasts ${calls.toast}, size ${o._settings.fontSize}, saved ${calls.saved})`);
    o._changeFontSize(1); if (o._settings.fontSize !== 17 || o.fontSizeDisplay.textContent !== '17px' || !o.lastTheme || o.lastTheme[SEL]?.fontSize !== '17px' || calls.saved.join() !== '17') bad.push(`touch: «+» from the size drawn ⇒ 17, shown and written (size ${o._settings.fontSize}, shown «${o.fontSizeDisplay.textContent}», theme ${JSON.stringify(o.lastTheme)}, saved ${calls.saved})`); }
  { const { o, calls } = rig(true, 24); o._paintFontSize(); const th = o._getFontSizeExtension();
    if (o.fontSizeDisplay.textContent !== '24px' || th[SEL]?.fontSize !== '24px') bad.push(`touch, chosen 24: drawn 24 (shown «${o.fontSizeDisplay.textContent}», theme ${JSON.stringify(th)})`);
    o._changeFontSize(-1); if (o._settings.fontSize !== 23 || calls.toast) bad.push('touch, chosen 24: «−» steps to 23, no toast'); }
  { const { o, calls } = rig(false, 14); o._paintFontSize(); const th = o._getFontSizeExtension();
    if (o.fontSizeDisplay.textContent !== '14px' || th[SEL]?.fontSize !== '14px') bad.push(`a mouse screen, chosen 14: shown and drawn 14 (shown «${o.fontSizeDisplay.textContent}», theme ${JSON.stringify(th)})`);
    o._changeFontSize(-1); if (o._settings.fontSize !== 13 || calls.toast) bad.push(`a mouse screen: «−» steps to 13, no toast (size ${o._settings.fontSize}, toasts ${calls.toast})`); }
  return bad;
};
// sayFingerFloor: ONE toast at a time (a second press while it stands adds none)
const sayOnce = (() => { const src = fnSrc(ED, 'sayFingerFloor'); if (!src) return null; let shown = 0; const f = new Function('showToast', 't', `let fingerFloorToast = null;\n${src}\nreturn sayFingerFloor;`)(() => { shown++; return { isConnected: true }; }, (w) => w); f(); f(); f(); return shown; })();
const paneLaw = {
  helpers: /import \{ CodeEditor, [^}]*editorFontFace, editorFontTheme, sayFingerFloor \} from '\.\/code-editor\.js';/.test(EXT),
  theme: /fontSizeComp\.of\(editorFontTheme\(edSettings\.fontSize, isTouchDevice\(\)\)\)/.test(EXT) && /fontSizeComp\.reconfigure\(editorFontTheme\(edSettings\.fontSize, finger\)\)/.test(EXT),
  step: /if \(delta < 0 && floor\) \{ sayFingerFloor\(\); return; \}\n\s*edSettings\.fontSize = Math\.max\(8, Math\.min\(32, drawn \+ delta\)\);/.test(EXT),
  noOld: !EXT.includes("'.cm-content, .cm-gutters': { fontSize: edSettings.fontSize + 'px' }"),   // stale-pins: kept — a deliberate GONE check: the pane's old theme line must not come back
};
const listener = /matchMedia\(FINGER_MQ\)\.addEventListener\?\.\('change', \(\) => this\._applyFontSize\(\)/.test(ED) && /const FINGER_MQ = '\(hover: none\) and \(pointer: coarse\)';/.test(ED);
const fingerRule = (CSS["style.css"] || read("public/style.css")).includes('[contenteditable]:not([contenteditable="false"]) { font-size: max(16px, 1em) !important; }');
const sc = scenes(ED);
check(`⑤b the editor and the finger rule — its OWN methods on a stand-in: on a touch screen the size drawn shown and written on the scroller, the content and the gutters, «−» at 16 says why (one toast at a time: ${sayOnce} of 3 presses), «+» from the size drawn, a chosen 24 drawn 24; a mouse screen as before; the Ctrl+G pane the same; a screen that turns redraws`, sc.length === 0 && sayOnce === 1 && Object.values(paneLaw).every(Boolean) && listener && fingerRule, { sc, sayOnce, paneLaw, listener, fingerRule });
// RED CONTROL, its plant proven first: the release's theme line (the chosen size, the content and the gutters) put back in editorFontTheme
const CUR = "EditorView.theme({ '.cm-scroller, .cm-content, .cm-gutters': { fontSize: drawn + 'px' } })";
const plantedFinger = ED.replace(CUR, "EditorView.theme({ '.cm-content, .cm-gutters': { fontSize: chosen + 'px' } })");   // stale-pins: kept — the release's theme line, planted by this RED control on purpose
const fingerPlantIn = ED.includes(CUR) && plantedFinger !== ED && plantedFinger.includes("'.cm-content, .cm-gutters': { fontSize: chosen + 'px' }");
check('⑤b RED CONTROL: the plant is in its copy (the release\'s theme line in editorFontTheme) — and the editor\'s own methods run on that copy red', fingerPlantIn && scenes(plantedFinger).length > 0, { fingerPlantIn, red: scenes(plantedFinger).slice(0, 2) });

// ⑥ THE CHECK ROW
const ROW_SEL = '.dialog-body label:where(:has(> input:is([type="checkbox"], [type="radio"])))';
const iBase = RULES.findIndex((r) => r.file === 'style.css' && r.sel === '.dialog-body label');
const iRow = RULES.findIndex((r) => r.file === 'style.css' && r.sel === ROW_SEL);
check('⑥ the check row: a label whose own child is a box is a grid row (box · words), at `.dialog-body label`\'s weight (:where) and AFTER it',
  iBase >= 0 && iRow > iBase && /display: grid/.test(RULES[iRow].body) && /grid-template-columns: auto minmax\(0, 1fr\)/.test(RULES[iRow].body) && /flex-direction: row/.test(RULES[iRow].body), { iBase, iRow });
const SITES = checkLabelSites(clientSources(repo));
const classes = [...new Set(SITES.flatMap((s) => s.classes))].filter((c) => !/^\d/.test(c));
const stacking = classes.flatMap((c) => stackingRules(RULES, c).map((r) => `${c} ← ${r.file}: ${r.sel}`));
check(`⑥ CENSUS: ${SITES.length} labels the client builds around a checkbox or a radio (${SITES.filter((s) => s.how === 'markup').length} in markup, ${SITES.filter((s) => s.how === 'dom').length} built), ${classes.length} classes — none stacks the row`, SITES.length >= 50 && classes.length >= 30 && !stacking.length, stacking);
const inlineStack = SITES.filter((s) => /flex-direction:\s*column|text-align:\s*center/.test(s.inline));
check('⑥ …and no such label stacks itself inline', !inlineStack.length, inlineStack.map((s) => `${s.file}:${s.line}`));
const planted = checkLabelSites({ 'src/lib/zz.js': "const lab = mk('label', 'zz-pick');\nconst cb = document.createElement('input'); cb.type = 'checkbox';\nlab.append(cb, words);\n" });
check('⑥ CONTROL: a planted label (zz-pick around a checkbox) is found, and a rule giving it a column is caught',
  planted.length === 1 && planted[0].classes[0] === 'zz-pick' && stackingRules(cssRules('.zz-pick { display: flex; flex-direction: column; }'), 'zz-pick').length === 1);
check('⑥ CONTROL: the row rule placed BEFORE `.dialog-body label` (it would lose to the column) is caught',
  (() => { const rs = cssRules(`${ROW_SEL} { display: grid; } .dialog-body label { display: flex; flex-direction: column; }`); return rs.findIndex((r) => r.sel === ROW_SEL) < rs.findIndex((r) => r.sel === '.dialog-body label'); })());
for (const [f, re] of [['src/lib/vault-paste-box.js', /mk\('label', 'ut-login-allow dialog-check-row'\)/g], ['src/lib/design-window.js', /mk\('label', 'design-publish-public dialog-check-row'\)/g], ['src/lib/file-explorer-ops.js', /<label class="dialog-check-row" style="margin-bottom:10px"><input type="checkbox" id="pp-public"/g]])
  check(`⑥ ${path.basename(f)}: its box-and-words label is the house check row (#10 / #39 / #49)`, (read(f).match(re) || []).length >= 1);
check('⑥ the webhook pick row (#1): its «why» sits under the words in the row\'s grid, never in the box\'s column', has('.chan-wh-why', 'grid-column: 2') && !/flex-basis: 100%/.test(rule('.chan-wh-why').body));

// ⑦ test-ui-fit-chrome's FIRST CLAIM (e4404e6d1) — each a pin, each with the shape it caught refused
// (row B-6631: the page has no foot any more: what it said is a machine's line with its press, at the head)
const awayOk = (src) => /const said = \(w, cls = ''\) => \{ const el = document\.createElement\('div'\); el\.className = 'ob-backend usage-warn' \+ cls; el\.textContent = w; body\.appendChild\(el\); \};/.test(src) && /if \(st\.error \|\| st\.away\) \{ said\([^\n]*body\.lastChild\.append\(iconButton\(\{ icon: UI_ICONS\.refresh, tip: t\('Re-check'\)/.test(src);
check('⑦ a machine that does not answer is a line of words, wrapped whole, with the press that asks again behind them (it was a foot whose button was squeezed to 48 px, one glyph a line)', awayOk(AGENTS) && !/agents-foot/.test(AGENTS));
check('⑦ CONTROL: the line without its press is refused', !awayOk(AGENTS.replace("body.lastChild.append(iconButton({ icon: UI_ICONS.refresh, tip: t('Re-check')", "void (iconButton({ icon: UI_ICONS.refresh, tip: t('Re-check')")));
const CARDS = read('src/lib/program-cards.js'), namesTipped = (src) => /<span class="acct-key-name" title="\$\{escHtml\(tip \|\| name\)\}">\$\{nameHtml\(name\)\}<\/span>/.test(src);
check('⑦ an account\'s name cut to one line carries its WHOLE name as its tip: every roster row is of the one template', namesTipped(CARDS) && !/class="acct-key-name"/.test(AGENTS));
check('⑦ CONTROL: a name without its tip is refused', !namesTipped(CARDS.replace(' title="${escHtml(tip || name)}">', '>')));
check('⑦ the System panel in the rail: a row\'s figure takes its own line under the name and wraps whole (it was cut to «已用 8…» at the 200 px floor)', has('.rail-panel .sys-mem-row > .sys-mem-sub', 'grid-column: 1 / -1', 'white-space: normal', 'text-overflow: clip') && has('.rail-panel .sys-mem-row', 'grid-template-columns: minmax(0, 1fr) auto'));
check('⑦ the System panel in the rail: a row\'s NAME wraps whole too (it was «usage ledger cold col…» past the 200 px floor, an ellipsis with no tip)', has('.rail-panel .sys-mem-row > .sys-mem-name', 'white-space: normal', 'overflow: visible', 'text-overflow: clip'));
check('⑦ the Jobs panel: a crontab or unit line never runs past the column (it ran past the 200 px floor)', has('.jobs-esc-line', 'overflow-wrap: anywhere'));
const JOBS_PANEL = read('src/lib/jobs-panel.js');
const escJoints = (src) => /const escLine = \(line\) => \{[^\n]*String\(line\)\.split\(\/\(\?<=\[\.\/_@:\]\)\/\)\) e\.append\(part, document\.createElement\('wbr'\)\)/.test(src) && (src.match(/root\.appendChild\(escLine\(line\)\)/g) || []).length === 2 && !/e\.className = 'jobs-esc-line'; e\.textContent = line;/.test(src);
check('⑦ …and it breaks at its OWN joints (a <wbr> after . / _ @ :) in both doors, never inside «snapd» (the third claim: a unit name cut mid-word)', escJoints(JOBS_PANEL));
check('⑦ CONTROL: the line drawn as one text (332d8a6c2\'s) is refused', !escJoints(JOBS_PANEL.replace(/root\.appendChild\(escLine\(line\)\);/g, "{ const e = document.createElement('div'); e.className = 'jobs-esc-line'; e.textContent = line; root.appendChild(e); }")));
const LADDER_SRC = read('scripts/lib/fit-ladder.mjs');
check('⑦ the column facts: an ellipsis inside its OWN box whose tip holds the whole words is a preview, not a cut — one without the tip still is', /const tipped = cs\(el\)\.textOverflow === 'ellipsis' && el\.getBoundingClientRect\(\)\.right <= pr\.right \+ 1 && \[el, el\.parentElement, el\.parentElement\?\.parentElement\]\.some/.test(LADDER_SRC) && /if \(!tipped && Math\.max\(/.test(LADDER_SRC));

// ⑧ A ROW's QUESTION AND ITS PRESSES — the row as it is drawn, and what each call of the one template puts where
{ const acorn = createRequire(import.meta.url)('acorn'), dom = installPageDom(), PC = await import('../src/lib/program-cards.js'), RA = await import('../src/lib/relogin-ask.js');
  const asks = RA.reloginAskHtml({ id: 'a', reloginAsk: { at: 1, was: { address: 'a@example.invalid' }, now: { address: 'b@example.invalid' } } }), drawn = (html) => { const list = dom.el(`<div class="acct-list">${html}</div>`), row = list.firstElementChild, q = row.querySelector('.acct-asks'); return !!q && q.parentElement === row && !!q.previousElementSibling && q.previousElementSibling.matches('.acct-key-actions') && q.querySelectorAll('button').length === 2 && !row.querySelector('.acct-key-name button') && row.querySelector('.acct-words').hasAttribute('hidden'); };
  const html = PC.rowHtml({ id: 'a', icon: '', name: 'A', words: '<button>x</button>', asks });
  check('⑧ a question stands under its row, a child of the row itself behind its two buttons, with both presses; the name holds no press, and the words behind the signs are drawn nowhere', drawn(html));
  check('⑧ CONTROL: a question in the name\'s line is refused', !drawn(PC.rowHtml({ id: 'a', icon: '', name: 'A', after: asks })));
  dom.restore();
  // what draws words with a press goes into `asks` (a line of its own) or `words` (behind a sign, whose press opens them), in every call of the template
  const PRESSED = ['reloginAskHtml', 'reloginDoneHtml', 'fallbackRowHtml', 'loginExpiryChipHtml', 'markTryHtml', 'oatTagHtml', 'resetChipHtml', 'windowUnknownHtml', 'heldFiveHourHtml'], OWN = new Set(['words', 'asks']);
  const found = (src) => { const bad = [], calls = [], walk = (n, up) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { for (const x of n) walk(x, up); return; } if (typeof n.type !== 'string') return; if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && ['rowHtml', 'poolRowHtml'].includes(n.callee.name)) calls.push(n); for (const k in n) if (k !== 'type') walk(n[k], n); }; walk(acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module' }));
    for (const c of calls) for (const p of (c.arguments.find((x) => x.type === 'ObjectExpression') || { properties: [] }).properties) { const text = src.slice(p.start, p.end), name = p.key && p.key.name; for (const m of PRESSED) if (new RegExp(`\\b${m}\\(`).test(text) && !OWN.has(name)) bad.push(`${m} in ${name}`); } return { calls: calls.length, bad }; };
  const now = found(AGENTS); check(`⑧ in each of the ${now.calls} calls of the template what draws words with a press stands in the question's line or behind a sign`, now.calls >= 7 && now.bad.length === 0 && PRESSED.every((x) => AGENTS.includes(x + '(')), now);
  const once = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('⑧ the control\'s anchor: ' + a.slice(0, 80)); return s.replace(a, b); };
  const was = { 'the question behind the name (the release)': once(AGENTS, 'asks: reloginAskHtml(a) + reloginDoneHtml(a), cell:', "after: reloginAskHtml(a), asks: reloginDoneHtml(a), cell:") };
  for (const [k, src] of Object.entries(was)) check(`⑧ CONTROL: ${k} is red by name`, found(src).bad.length > 0, found(src));
  const css = (sel) => (RULES.find((r) => r.sel === sel) || { body: '' }).body.replace(/\s+/g, ' ');
  check('⑧ the block takes the row\'s whole width and wraps, its presses break inside themselves', /grid-column: 2 \/ -1/.test(css('.acct-asks, .acct-answered')) && /flex-wrap: wrap/.test(css('.acct-relogin-ask, .acct-answers')) && /flex-wrap: wrap/.test(css('.acct-sides')) && /overflow-wrap: anywhere/.test(css('.acct-sides')) && /white-space: normal/.test(css('.acct-asks .btn-create')) && /max-width: 100%/.test(css('.acct-asks .btn-create')) && !RULES.some((r) => selectorList(r.sel).some((x) => !/:has\(/.test(lastCompound(x)) && /\.acct-asks|\.acct-answers|\.acct-sides/.test(lastCompound(x))) && /text-overflow|overflow: hidden|line-clamp|display: none/.test(r.body))); }

// ⑨ THE MARK AT A MOUNTED SERVICE — where it is drawn, and what a mouse and a finger each get
{ const M = await import('../src/lib/svc-mark.js'), RAIL = read('src/lib/sidebar-rail.js'), EN = (read('src/lib/svc-mark.js').match(/t\("([^"]+)"\)/) || [])[1], once = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('⑨ the control\'s anchor: ' + a); return s.replace(a, b); };
  const marked = (src) => { const i = src.indexOf("const rel = `/svc/"), row = src.slice(i, src.indexOf('sec.appendChild(ur)', i)); return i > 0 && /wireSvcMark\(mark,/.test(row) && /ur\.append\([^)]*\bmark\b/.test(row) && /showInputDialog\(\{ title: tr\('Mount under this domain'\)[^\n]*note: \(\) => svcMarkWords\(\)/.test(src); };
  const others = Object.entries(clientSources(repo)).filter(([f, src]) => !f.endsWith('sidebar-rail.js') && /\.pathMount\b/.test(src)).map(([f]) => f);
  check('⑨ the row of a mounted service draws the mark beside its address, and the window that names the mount says the same sentence; no other page file draws a mount', marked(RAIL) && others.length === 0, others);
  check('⑨ CONTROL: a row with no mark, or a window with no sentence, is red', !marked(once(RAIL, 'ur.append(a, mark, lock, cp)', 'ur.append(a, lock, cp)')) && !marked(once(RAIL, ', note: () => svcMarkWords()', '')));
  check('⑨ the sentence stands in each language', !!EN && ['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).split(JSON.stringify(EN) + ': ').length === 2), EN);
  const said = (pointerType) => { const on = {}, b = { dataset: {}, classList: { add() { } }, setAttribute(k, v) { this[k] = v; }, addEventListener: (k, f) => { on[k] = f; } }, opened = []; M.wireSvcMark(b, (w) => opened.push(w), 'W'); on.pointerenter({ pointerType }); const over = b.dataset.tip || null; on.click({}); return { over, after: b.dataset.tip || null, opened, label: b['aria-label'] }; };
  const mouse = said('mouse'), finger = said('touch');
  check('⑨ a mouse reads it in the quick tip and a press opens the box in its stead; a finger gets the box alone, never both', mouse.over === 'W' && mouse.after === null && mouse.opened.join() === 'W' && finger.over === null && finger.after === null && finger.opened.join() === 'W' && finger.label === 'W', { mouse, finger }); }

console.log(`\n${fail ? `${fail} FAILED` : 'ALL PASS'} (${pass}${fail ? ' passed, ' + fail + ' failed' : ''})`);
process.exit(fail ? 1 : 0);
