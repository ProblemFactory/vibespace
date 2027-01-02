#!/usr/bin/env node
// test-approval-census — verify-r6 (lane-pairing, 2026-09-28) THE APPROVAL CENSUS: "what you approve is what runs".
// Three verify rounds in a row found a HIGH in ONE class — the thing the owner APPROVES (a command above Allow, an
// address he sends to a device) differing from the thing that RUNS (r3 the pairing sheet's default, r4 the relay's
// Host header, r5 an agent's re-file rewriting the command above Allow, a reopened item answering the next ask, bidi
// controls). r5 fixed the instances; this suite is the CLASS GATE. Every place the product performs an ACTION on the
// strength of a human's click on a surface that DISPLAYS what will happen is found by grep and claimed by a row, and
// each row proves, or declares with a reason, four things:
//   (a) SAME RECORD — the displayed and the executed content come from one immutable record (an id + a version, a
//       hash, or one value captured once and used for both);
//   (b) RE-CHECK — the action route re-checks that record at execution (still open · still this action's · unchanged);
//   (c) NO OTHER WRITER — nothing but the producer changes the record between display and execution (an agent
//       filing, a peer message, a broadcast, another client);
//   (d) FORMAT — direction / format controls that can make the display differ from the execution are refused at the
//       door (or shown visibly).
// Sections:
//   §1 THE CAPTURE RULE (verify-r6 E1) — every client dialog that gates an action (`await showConfirmDialog(` /
//      `await showInputDialog(`, found by grep over the tracked src/lib files): after the await, the action reads no
//      LIVE state another client or a broadcast moves while the dialog is open (the explorer's folder / machine, the
//      sidebar's machine list, the system panel's machine) — the values are captured before the dialog opens.
//      Exemptions carry a reason. CONTROL: the pre-fix explorer delete (the folder read after the confirm) ⇒ red.
//   §1b THE CONFIRM SHOWS WHAT IT CONFIRMS (verify-r6 D1) — every showConfirmDialog call passes one options object
//      (a positional (title, message) rendered a blank "Confirm / OK"); the function reads a string first argument as
//      that pair. CONTROL (d1): the pre-fix plugins-ui Stop confirm ⇒ red.
//   §2 AGENT HTML NEVER RESTYLES AN APPROVAL (verify-r6) — every DOMPurify use and markdown parse in src/ goes through
//      src/lib/safe-html.js (census); its config (no <style>/style=, no forms / controls / top layer, class only
//      language-* on pre/code, id/name namespaced, no data-*, HTML only), its two hooks, its fail-closed door.
//      CONTROLS: the default config, a list one tag short, a keep-all class hook, no isSupported check, no setConfig,
//      the pre-fix renderMarkdown ⇒ red.
//   §1c A PRESS COUNTS ONLY ON WHAT SAT STILL (verify-r6 V1) — PURE src/lib/press-arm.js: an Allow counts once it stayed
//      put ARM_MS since it appeared or moved (the popup's resolved row shrinking, the window's advance); wiring pins;
//      CONTROL (v1): a verdict letting every press through ⇒ red.
//   §1d THE ONE HIDDEN-CHARACTER DOOR (verify-r6 Z2) — src/hidden-chars.js is the set; every approval surface asks it
//      and spells none of its own; no tracked product file carries such a character raw. CONTROLS (z2a) a surface's own
//      set, (z2b) a raw RLO ⇒ red.
//   §3 THE APPROVAL ROWS — every answer call / answer route / permission frame / producer action type (grep) claimed by
//      one row; each row's (a)–(d) a pin or a declaration with its reason; its gate exists by its words.
//   §3b THE MERGE CELL (the For-you store never lets another filer change a producer's item) + THE RE-CHECK CELL (the
//      exit ask's Allow on a changed item runs nothing). CONTROLS (α) text-keyed merge re-enabled for one producer,
//      (β) the route without its re-check ⇒ red.
// Run: node scripts/test-approval-census.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { gitEnvFrom } from './git-env.mjs';
import { scratch } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, d) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (d !== undefined ? '\n    ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); } };
const tracked = (...globs) => execFileSync('git', ['ls-files', ...globs], { cwd: REPO, encoding: 'utf8', env: gitEnvFrom(process.env) }).trim().split('\n').filter(Boolean);
const readRepo = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
// comment lines blanked (line numbers kept), a trailing ` // …` dropped — a pin never matches words in a comment
const stripLines = (t) => t.split('\n').map((l) => (/^\s*(\/\/|\*|\/\*)/.test(l) ? '' : l.replace(/\s\/\/\s.*$/, '')));

// ── §1 THE CAPTURE RULE ─────────────────────────────────────────────────────────────────────────────────────────────
// verify-r6 E1: the file explorer's Delete / Delete Folder / Overwrite? / Rename / Compress / Extract / New File built
// the path and the machine from `this.currentPath` / `this._hp()` / `this._hb()` AFTER the dialog's await — and a
// layout sync from another client (layout.js: `setHost` + `navigate`) moves the window while the dialog is open, so
// "Delete "build"?" deleted a "build" in another folder, or on another machine. The rule: in the function that awaits
// a dialog, no LIVE read after the await. LIVE = the state a broadcast or another client moves under an open dialog.
const DIALOG_AWAIT = /await\s+show(Confirm|Input)Dialog\(/;
const LIVE = /this\.currentPath\b|this\._hp\(|this\._hb\(|this\._host\b|this\._hostsData\b|\bgetHostId\(/g;
// the enclosing function: the nearest line above that ENDS with an async function opener (a method, an arrow, a
// function); its indentation's closing brace ends the region. A one-line handler (`= async () => { if (await …) … }`)
// is its own region.
const HEADER = /(async\s*\([^)]*\)\s*=>\s*\{|async\s+[\w$]+\s*\([^)]*\)\s*\{|async\s+function\s*[\w$]*\s*\([^)]*\)\s*\{)\s*$/;
const CAPTURE_EXEMPT = [
  // [file, the await line's context, the LIVE tokens allowed, the reason]
  ['src/lib/code-editor.js', /title: t\('Reload from disk'\)/, ['this._host'], 'the editor\'s own file on its own machine — an editor window never changes machine (no layout sync moves it); the reload re-reads the file it shows'],
];
function captureCensus(read, files) {
  const sites = [], hits = [], used = new Set();
  for (const f of files) {
    const raw = read(f).split('\n');
    const lines = stripLines(raw.join('\n'));
    lines.forEach((l, i) => {
      if (!DIALOG_AWAIT.test(l)) return;
      let h = i;
      const oneLine = /async\s*\([^)]*\)\s*=>\s*\{\s*if\s*\(\s*await\s+show/.test(l) || /async\s*\([^)]*\)\s*=>\s*\{[^}]*await\s+show/.test(l);
      if (!oneLine) while (h >= 0 && !HEADER.test(lines[h])) h--;
      if (h < 0) { hits.push(`${f}:${i + 1}: no enclosing async function found — the census cannot read this dialog`); return; }
      let e = i;
      // the region ends at the first closing brace at or left of the header's indentation (a mixin method may open at
      // four spaces and close at two)
      if (!oneLine) { const ind = /^(\s*)/.exec(raw[h])[1].length; const close = new RegExp('^\\s{0,' + ind + '}\\}'); e = i + 1; while (e < lines.length && !close.test(raw[e])) e++; }
      const region = lines.slice(i, e + 1).join('\n');
      const live = [...new Set(region.match(LIVE) || [])];
      sites.push({ f, line: i + 1, span: e - i });
      if (!live.length) return;
      const ctx = raw.slice(i, i + 3).join(' '); // the await line and the two after it (a title on its own line)
      const ex = CAPTURE_EXEMPT.filter((x) => x[0] === f && x[1].test(ctx));
      if (ex.length === 1 && live.every((t) => ex[0][2].includes(t))) { used.add(ex[0]); return; }
      hits.push(`${f}:${i + 1}: reads ${live.join(', ')} after the dialog — ${raw[i].trim().slice(0, 90)}`);
    });
  }
  const dead = CAPTURE_EXEMPT.filter((x) => !used.has(x)).map((x) => `${x[0]}: exemption ${x[1]} names no live read (stale — remove it)`);
  return { sites, hits, dead };
}
console.log('§1 THE CAPTURE RULE — a dialog gates the action it displayed, never the live state after it (verify-r6 E1)');
const LIB = tracked('src/lib').filter((f) => f.endsWith('.js') && !/\/i18n-[a-z]+\.js$/.test(f));
{
  const c = captureCensus(readRepo, LIB);
  ok(c.sites.length >= 80, `the grep finds every dialog that gates an action (${c.sites.length} awaits of showConfirmDialog / showInputDialog over ${LIB.length} tracked client files)`, c.sites.length);
  ok(c.hits.length === 0, 'CAPTURE: no dialog-gated action reads the explorer\'s folder / machine, the sidebar\'s machine list or the system panel\'s machine AFTER the dialog — each is captured before it opens', c.hits);
  ok(c.dead.length === 0, `CAPTURE: every exemption (${CAPTURE_EXEMPT.length}) still names a live read it excuses — a stale exemption is a hole`, c.dead);
  const rail = readRepo('src/lib/sidebar-rail.js');
  ok(gateOf(/const host = dataHost, pid = p\.pid, start = p\.start \|\| null;\s*if \(sig === 'TERM' \|\| sig === 'KILL'\) \{/.test(rail)) && gateOf(/body: JSON\.stringify\(\{ host, pid, start, sig \}\)/.test(rail)) && verdictOf(/data = r \|\| \{ error: tr\('Machine unreachable'\) \};\s*dataHost = hostId;/.test(rail)), 'S1: a process row\'s Terminate / Force kill goes to the machine THAT listing came from, the pid it shows and the start the row carried, all three captured before the confirm');
  const ex = readRepo('src/lib/file-explorer.js');
  ok(verdictOf(/_here\(\) \{\s*const dir = this\.currentPath, host = this\._host \|\| '';/.test(ex)), 'E1: the explorer has ONE snapshot of where an op acts (`_here()` — the folder and the machine, frozen)');
  const ops = readRepo('src/lib/file-explorer-ops.js');
  const opsHere = ['createFile', 'createDir', '_paste', '_compressSelection', '_extractArchive', '_deleteSelection', '_rename', '_delete'];
  // (`_acts`, 主开发 r20098: that snapshot, or nothing at all where its list is of another folder or machine than the window shows; `_paste` takes the one its menu named)
  const missing = opsHere.filter((name) => { const i = ops.indexOf(`    async ${name}(`); if (i < 0) return true; const body = ops.slice(i, ops.indexOf('\n  },', i)); const a = body.search(/await\s+show(Confirm|Input)Dialog\(/); const h = body.search(/this\._(?:here|acts)\(/); return !(h >= 0 && (a < 0 || h < a)); });
  ok(missing.length === 0, 'E1: every explorer op that awaits a dialog takes where it acts (`this._acts()` / `this._here()`) BEFORE the dialog (create file / folder, paste, compress, extract, delete selection, rename, delete)', missing);
}

// ── §1b THE CONFIRM SHOWS WHAT IT CONFIRMS (verify-r6 D1) ────────────────────────────────────────────────────────
// showConfirmDialog takes ONE options object; a call passing (title, message) as strings rendered a blank
// "Confirm / OK" — twice (setup-flows' layout restore, fixed with a comment; then plugins-ui's Stop frp / Tailscale,
// whose OK stopped the public URLs / the tailnet with nothing said). Every call site passes an object literal (or a
// ternary of two); the function itself reads a string first argument as the (title, message) pair.
const CONFIRM_CALL = /showConfirmDialog\(\s*/g;
function confirmShapeCensus(read, files) {
  const bad = [];
  let n = 0;
  for (const f of files) {
    if (f === 'src/lib/utils.js') continue; // the definition
    const text = stripLines(read(f)).join('\n');
    for (const m of text.matchAll(CONFIRM_CALL)) {
      n++;
      const rest = text.slice(m.index + m[0].length, m.index + m[0].length + 200);
      if (/^\{/.test(rest) || /^[\w$.]+\s*\?\s*\{/.test(rest)) continue;
      bad.push(`${f}:${text.slice(0, m.index).split('\n').length}: showConfirmDialog(${rest.slice(0, 60).replace(/\s+/g, ' ')}…`);
    }
  }
  return { n, bad };
}
console.log('§1b THE CONFIRM SHOWS WHAT IT CONFIRMS — one options object at every call (verify-r6 D1)');
{
  const c = confirmShapeCensus(readRepo, LIB);
  ok(c.n >= 50 && c.bad.length === 0, `every showConfirmDialog call (${c.n}) passes its title / message / button as ONE options object — never positional strings (the blank "Confirm / OK" dialog)`, c.bad);
  const u = readRepo('src/lib/utils.js');
  ok(verdictOf(/export function showConfirmDialog\(opts = \{\}, legacyMessage\) \{\s*(\/\/[^\n]*\n\s*)*if \(typeof opts === 'string'\) opts = \{ title: opts, message: typeof legacyMessage === 'string' \? legacyMessage : '' \};/.test(u)), 'D1: the function reads a string first argument as the (title, message) pair — a missed call still shows what OK does');
}

// ── §1c A PRESS COUNTS ONLY ON WHAT SAT STILL WHERE IT WAS READ (verify-r6 V1) ──────────────────────────────────────
// The popup's resolved exit row drops its command and buttons and the next ask's Allow slides up under the pointer (a
// double-click, or the first ask's 60 s expiry); the For-you window's Allow advances to the next item, whose pane shows
// Allow in the same place. PURE src/lib/press-arm.js: an Allow counts only once it has stayed put ARM_MS since it
// appeared or moved; the popup re-stamps every Allow after each row pass, the window stamps the pane when its item changes.
async function armCells(mod) {
  const P = await import(pathToFileURL(mod).href);
  const v = (since, now) => P.pressVerdict({ since, now }).ok;
  return {
    table: [v(null, 5000), v(1000, 1100), v(1000, 1699), v(1000, 1700), v(1000, 9000)],
    layout: [P.armAfterLayout({ prevTop: null, top: 10, prevSince: null, now: 50 }), P.armAfterLayout({ prevTop: 10, top: 10.5, prevSince: 7, now: 50 }), P.armAfterLayout({ prevTop: 10, top: 90, prevSince: 7, now: 50 })],
    armMs: P.ARM_MS,
  };
}
console.log('§1c A PRESS COUNTS ONLY ON WHAT SAT STILL WHERE IT WAS READ (verify-r6 V1)');
{
  const c = await armCells(path.join(REPO, 'src/lib/press-arm.js'));
  ok(JSON.stringify(c.table) === JSON.stringify([false, false, false, true, true]) && c.armMs === 700, 'V1 pressVerdict: never stamped ⇒ refused; 100 / 699 ms after it appeared or moved ⇒ refused; 700 ms and later ⇒ counts', c.table);
  ok(JSON.stringify(c.layout) === JSON.stringify([50, 7, 50]), 'V1 armAfterLayout: appeared ⇒ now; still (sub-pixel) ⇒ the old instant; moved ⇒ now', c.layout);
  // 主开发 r6699 (c) (lane lg-vault-file, the train after 2.369.427): A PASTE BOX's SAVE TAKES THE TRAY's ARM, KEYED BY ITS REQUEST — the
  // arm never eats a person's first deliberate press on a box that did not move: a box drawn again IN PLACE (a new element where the old
  // one stood) keeps its arm; its first draw or a move starts it. RED: the per-element arm (armAfterLayout alone) — the new element has no
  // reading, so a redraw in place re-arms it and a press at once is eaten.
  {
    const P = await import(pathToFileURL(path.join(REPO, 'src/lib/press-arm.js')).href);
    const k = new Map();
    const first = P.armKeyed(k, 'sr-1', { top: 100, now: 1000 });
    const inPlace = P.armKeyed(k, 'sr-1', { top: 100.4, now: 1900 });   // the row pass drew a NEW box element at the same place
    const takenAtOnce = P.pressVerdict({ since: inPlace, now: 1901 }).ok;
    const moved = P.armKeyed(k, 'sr-1', { top: 180, now: 2000 });       // the vault's own item above it resolved: the box moved up / down
    const refusedAtOnce = !P.pressVerdict({ since: moved, now: 2001 }).ok, takenLater = P.pressVerdict({ since: moved, now: 2700 }).ok;
    const other = P.armKeyed(k, 'sr-2', { top: 100, now: 2000 });         // another box at that place: its own first draw
    const bound = (() => { const m = new Map(); for (let i = 0; i < 70; i++) P.armKeyed(m, 'sr-' + i, { top: i, now: i }); return m.size; })();
    const releaseInPlace = P.armAfterLayout({ prevTop: null, top: 100.4, prevSince: null, now: 1900 }), releaseEats = !P.pressVerdict({ since: releaseInPlace, now: 1901 }).ok;
    ok(first === 1000 && inPlace === 1000 && gateOf(takenAtOnce) && moved === 2000 && gateOf(refusedAtOnce) && gateOf(takenLater) && other === 2000 && bound === 64 && verdictOf(releaseEats),
      'r6699 (c) armKeyed: first draw ⇒ armed from then; a redraw IN PLACE (a new element) keeps it ⇒ a press at once is TAKEN; a move ⇒ armed afresh (refused at once, taken ARM_MS later); another box its own; ≤ 64 keys — RED: the per-element arm re-arms a box redrawn in place and eats the press', { first, inPlace, takenAtOnce, moved, refusedAtOnce, takenLater, other, bound, releaseEats });
    const pnl = readRepo('src/lib/user-todos-panel.js');
    ok(gateOf(/import \{ pressVerdict, armAfterLayout, armKeyed \} from '\.\/press-arm\.js';/.test(pnl))
      && gateOf(/b\._armSince = key \? armKeyed\(secretArm, key, \{ top, now, prevTop: b\._armTop \?\? null, prevSince: b\._armSince \?\? null \}\) : armAfterLayout\(/.test(pnl))
      && gateOf(/\.ut-action-grant, \.ut-action-setting, \.ut-secret-save'\)\) \{/.test(pnl))
      && verdictOf(/if \(pressed === 'store'\) \{[^\n]*\n\s+armExitButtons\(\);\n\s+const sv = e\.target\.closest\('\.ut-secret-save'\), pv = pressVerdict\(\{ since: sv && sv\._armSince != null \? sv\._armSince : null, now: performance\.now\(\) \}\);\n\s+if \(!pv\.ok\) \{ showToast\(t\('That button moved under the pointer just now — read it, then press it again'\), \{ type: 'warn' \}\); return; \}/.test(pnl)),
      'r6699 (c) WIRING: the tray stamps every paste box\'s Save keyed by its request (armKeyed) at each row pass; a Save pressed inside the arm\'s time is refused AND SAID with the tray\'s own sentence, never silent (Deny never gated)');
  }
  const panel = readRepo('src/lib/user-todos-panel.js'), win = readRepo('src/lib/inbox-window.js');
  // lane chat-needs-you-card (round 4, #3): the tray's row passes stamp as before (`arm` defaults on); the chat's needs cards
  // stamp THEIR list once, after a pass that changed a card (`{ arm: false }` on their reconcile)
  const cardSrc = readRepo('src/lib/chat-needs-card.js');
  ok(gateOf(/reconcileKeyed\(container, entries, \{[\s\S]{0,260}\}\);\s*if \(arm\) armExitButtons\(\);/.test(panel)) && gateOf(/const reconcileRows = \(container, entries, head = null, ctx = rowCtx, \{ arm = true \} = \{\}\) => \{/.test(panel)) && gateOf(/this\.app\.foryouRows\?\.arm\?\.\(view\._messageList\);/.test(cardSrc)) && gateOf(/const armExitButtons = \(root = document\) => \{\n\s+const now = performance\.now\(\);\n\s+for \(const b of root\.querySelectorAll\('(\.ut-action-endprop, )?\.ut-action-exit\.ut-exit-allow(, \.ut-armed)?(, \.ut-action-proposal\.ut-proposal-approve)?(, \.ut-team-alone)?(, \.ut-action-app\.ut-app-install)?(, \.ut-action-grant)?, \.ut-action-setting(, \.ut-secret-save)?'\)\)/.test(panel)) && verdictOf(/if \(exitBtn && (exitBtn\.dataset\.answer === 'allow'|\(exitBtn\.dataset\.answer === 'allow' \|\| exitBtn\.classList\.contains\('ut-exit-allow'\)(?: \|\| exitBtn\.dataset\.alone === '1')?\))\) \{[\s\S]{0,400}const pv = pressVerdict\(\{ since: exitBtn\._armSince \?\? null, now: performance\.now\(\) \}\);\s*if \(!pv\.ok\) \{/.test(panel)), 'V1 WIRING (popup + mini inbox): every Allow re-stamped after each row pass; a press on one that appeared or moved within ARM_MS does nothing and says so');
  ok(verdictOf(/anchorFixedPopup\(popup, anchor\);\s*(\/\/[^\n]*\n\s*)*if \(!popup\.classList\.contains\('hidden'\)\) armExitButtons\(\);/.test(panel)), 'V1 WIRING (lane browser-propose verify r1): the popup samples its Allow / Approve buttons AGAIN after the anchor placed it — sampled before, the first press after every open read as "moved under the pointer" (reproduced in chrome; gate test-browser-propose-chrome ⑦)');
  const cvSrc = readRepo('src/lib/chat-view.js'); // B-ef04: a row in a chat that opens another conversation — the press arm's moved-under-a-still-pointer refusal
  ok(gateOf(/import \{ pressVerdict \} from '\.\/press-arm\.js';/.test(cvSrc)) && gateOf(/return !pressVerdict\(\{ since: moved, now \}\)\.ok;/.test(cvSrc)) && verdictOf(/const row = e\.detail === 0 \? null : e\.target\?\.closest\?\.\(MOVED_PRESS_ROWS\);\n\s+if \(row && this\._reaimT\) \{ clearTimeout\(this\._reaimT\); this\._reaimT = 0; this\._reaim\(\); \}[^\n]*\n\s+if \(!row \|\| !this\._pressMovedUnder\(pressKeyOf\(row\)\)\) return;/.test(cvSrc)), 'V1 WIRING (B-ef04): the transcript\'s rows that open a conversation (a channel card\'s row, a peer\'s name) refuse a mouse press on a row the list moved BY ITSELF under a still pointer within ARM_MS, by the row\'s key (chat-view _pressMovedUnder over pressVerdict)');
  ok(gateOf(/if \(st\.selected !== st\.armId\) \{ st\.armId = st\.selected; st\.armAt = performance\.now\(\); \}/.test(win)) && verdictOf(/if \(a === 'exit-allow'\) \{ const pv = pressVerdict\(\{ since: st\.armId === id \? st\.armAt : null, now: performance\.now\(\) \}\); if \(!pv\.ok\)/.test(win)), 'V1 WIRING (the For-you window): the pane is stamped when its item changes; an Allow pressed within ARM_MS of the advance does nothing and says so');
  // .468: a DECLARED button that decides (foryou-actions `armed`: a new sign-in's two answers) — the window went on to the next account's question, and the second half of a double click answered it unread
  ok(verdictOf(/if \(a\.startsWith\('btn:'\) && \(btnOf\(it, a\) \|\| \{\}\)\.armed && !pressVerdict\(\{ since: st\.armId === id \? st\.armAt : null, now: performance\.now\(\) \}\)\.ok\) \{ showToast\([^\n]*\); return; \}/.test(win)) && verdictOf(/if \(exitBtn && exitBtn\.classList\.contains\('ut-armed'\)\) \{[^\n]*\n\s*armExitButtons\(\);\n\s*if \(!pressVerdict\(\{ since: exitBtn\._armSince \?\? null, now: performance\.now\(\) \}\)\.ok\) \{ showToast\([^\n]*\); return; \}/.test(panel)), 'V1 WIRING (.468): a row\'s declared button that decides counts, in the window and in the tray, only once it has stood where it was read');
}

// ── §1d THE ONE HIDDEN-CHARACTER DOOR (verify-r6 Z2) ──────────────────────────────────────────────────────────────────
// A character that reorders a line or is not drawn makes what a person reads differ from what runs. r6 found four
// approval surfaces each spelling its OWN set (the exit door, the outbox, the permission card, the confirmation card)
// — none the same — and three of them written as RAW characters in the source, invisible to a reviewer too. The set is
// src/hidden-chars.js; every approval surface asks it and spells none of its own; no tracked product file carries such
// a character raw (the test suites' fixtures deliberately do — scripts/ is not product code).
const HC = createRequire(import.meta.url)(path.join(REPO, 'src/hidden-chars.js'));
const HIDDEN_SURFACES = ['src/channel-api-card.js', 'src/api-call-words.js', 'src/vault-job.js', 'src/exit-reach.js', 'src/channel-policy.js', 'src/helper-ask.js', 'src/browser-takeover.js', 'src/machine-desktop-model.js']; // + design 014 D1 verify r1: "Run on its desktop…"
const OWN_SET = /\\u(20[0-6][0-9a-f]|061c|feff|00ad)|\\p\{Cf\}/i; // an escape of a hidden code point, spelled in the SOURCE
function hiddenDoorCensus(read) {
  const raw = [], own = [], unwired = [];
  for (const f of tracked('src', 'server.js', 'data/bin')) {
    if (!/\.(m?js|cjs|css|html)$/.test(f) && !f.startsWith('data/bin/')) continue;
    let t; try { t = read(f); } catch { continue; }
    const h = HC.hiddenCharsOf(t, { allowCR: true });
    if (h.length) raw.push(`${f}: ${h.slice(0, 6).join(' ')}`);
  }
  for (const f of HIDDEN_SURFACES) {
    const t = stripLines(read(f)).join('\n');
    if (!/require\('\.\/hidden-chars\.js'\)/.test(t)) unwired.push(f);
    const m = t.match(OWN_SET);
    if (m) own.push(`${f}: spells its own set (${m[0]})`);
  }
  return { raw, own, unwired };
}
console.log('§1d THE ONE HIDDEN-CHARACTER DOOR — one set, asked by every surface, never raw in the source (verify-r6 Z2)');
{
  const c = hiddenDoorCensus(readRepo);
  ok(c.raw.length === 0, 'Z2: no tracked product file (src/, server.js, data/bin/) carries a RAW reordering / invisible character — a reviewer cannot see one either; spell it as an escape', c.raw);
  ok(c.unwired.length === 0 && c.own.length === 0, `Z2: every approval surface (${HIDDEN_SURFACES.map((f) => f.replace('src/', '')).join(', ')}) asks src/hidden-chars.js and spells no set of its own`, { unwired: c.unwired, own: c.own });
  const cases = ['a\u202eb', 'x\u200by', 'c\u00adf', 'n\u3164m', 'l\u2028m', 'z\u0000', 'q\u200dq', 'r\rs'];
  const got = cases.map((x) => HC.hiddenCharsOf(x).join());
  ok(JSON.stringify(got) === JSON.stringify(['U+202E', 'U+200B', 'U+00AD', 'U+3164', 'U+2028', 'U+0000', 'U+200D', 'U+000D']) && HC.hiddenCharsOf('q\u200dq\rs', { allowJoiners: true, allowCR: true }).length === 0 && HC.hiddenCharsOf('tab\there\nline \ufe0f 你好 مرحبا').length === 0, 'Z2 THE SET: direction controls, zero-width, soft hyphen, Hangul filler, line separator, NUL, joiners and CR are hidden (joiners / CR allowed only where a surface says so); tab, line feed, a variation selector and letters of any script are what they look like', got);
}

// ── §3 THE APPROVAL ROWS (verify-r6 — the round's deliverable) ───────────────────────────────────────────────────────
// Every place the product performs an ACTION on a human's click on a surface that DISPLAYS what will happen, found by
// grep — the client's answer calls, the server's answer routes, the ws permission frames, the For-you producers'
// action types — and claimed by exactly one row; a hit no row claims (a NEW approval surface) is red until a row names
// its (a) SAME RECORD, (b) RE-CHECK at execution, (c) NO OTHER WRITER, (d) FORMAT — each a pin (a regex that must match
// the named file, comments stripped) or a declaration with its reason — and the GATE (an assertion that must exist, by
// its words, in the named suite). A row with a missing pin, a dead row, or a gate that does not exist is red.
// the .197 integration adds the other lanes' approve-then-act verbs: BROWSE YOURSELF's Close / Quit, browser-stuck's
// Restart, pool-pin's gather (a pin was already a verb)
// (…/asks/read answers nothing: a person's read asked by POST, row B-fa62)
const VERB = /(\/quit\b|\/close\b|\/restart\b|\/gather\b|\/asks\/(?!read$)|\/answer\b|\/approve\b|\/reject\b|reset-credit|handback|takeover|dial-pair|\/install(-xpra|-plan)?\b|\/uninstall\b|open-with|\/pin\b|\/allow\b|\/withdraw\b|\/send\b|\/confirm\b|\/:act\b|\/:verdict\b|\/open\b|resolve-many)/;
const CLIENT_CALL = /\b(fetchJson|fetch|api|post)\(\s*(?:[\w.]+\s*\?\s*)?[`'"](\/api\/[^`'"]*)/g;
const SERVER_ROUTE = /\b(app|router|r)\.(post|put|patch|delete)\(\s*\[?\s*[`'"](\/api\/[^`'"]*)/g;
const WS_FRAME = /type:\s*'permission-response'/;
const ACTION_TYPE = /action:\s*\{\s*type:\s*(?:'([a-z-]+)'|([A-Z][A-Z0-9_]*)\b)/;   // lane chat-needs-you-card (amendment 1): a CONSTANT too (src/main-ask.js, src/browser-takeover-request.js) — resolved in its own file
const constOf = (text, name) => { const m = new RegExp(`(?:^|\\n)\\s*(?:export\\s+)?const ${name}\\s*=\\s*'([a-z-]+)'`).exec(text); return m ? m[1] : null; };
function doorHits(read) {
  const hits = [];
  for (const f of tracked('src', 'server.js')) {
    if (!/\.m?js$/.test(f) || /\/i18n-[a-z]+\.js$/.test(f)) continue;
    const lines = stripLines(read(f));
    const client = f.startsWith('src/lib/');
    lines.forEach((l, i) => {
      for (const m of l.matchAll(client ? CLIENT_CALL : SERVER_ROUTE)) { const u = m[m.length - 1]; if (VERB.test(u)) hits.push({ kind: client ? 'C' : 'S', f, line: i + 1, key: u }); }
      if (WS_FRAME.test(l)) hits.push({ kind: 'W', f, line: i + 1, key: 'permission-response' });
      const a = !client && l.match(ACTION_TYPE); if (a) { const key = a[1] || constOf(read(f), a[2]) || a[2]; hits.push({ kind: 'A', f, line: i + 1, key }); }
    });
  }
  return hits;
}
const pin = (f, re, words) => ({ f, re, words });
const decl = (why) => ({ declared: why });
const ROWS = [
  // lane queued-is-not-woke laws 2 + 3 (Shape B): messages that have waited an hour behind a running turn — ONE item per conversation per wait, its only door opens the conversation
  { id: 'messages-waiting', surface: 'group messages not yet handed — "N group messages have not been handed to <name> yet — the oldest sent at <time>" + its turn\'s opening where a record states it (Open the conversation in For you; one item per conversation and turn, at four hours)',
    doors: [['A', 'src/server/wait-watch.js', /^messages-waiting$/]],
    a: [pin('src/server/wait-watch.js', /show\(cid, s, id, key, it, WW\.ownerWords\(\{ name: nameOf\(s, id\), n, since: oldest, openedAt: openedSaid\(s\), card \}\)\);/, 'the item\'s words ARE the facts the hub holds: the conversation\'s name, how many messages, since when, its turn\'s opening as a record states it, a waiting-for-you card (the viewer\'s zone through i18n) — drawn again in place only when what it says changes')],
    b: [decl('its only door opens the conversation: no click executes anything, so nothing is re-checked at execution — the item itself is resolved by its producer the moment the turn takes the messages or ends')],
    c: [pin('src/foryou-actions.js', /\{ type: 'messages-waiting', identity: 'sessionId', producer: 'src\/server\/wait-watch\.js',/, 'THE registry row: one producer, one identity (the conversation), one door (a jump)')],
    d: [decl('no agent wrote words here to be read and approved: the item names a conversation, a count and two instants')],
    gate: [['scripts/test-wait-watch.mjs', 'its ONLY door opens the conversation']] },
  // row B-8c64: something its sender calls urgent that its conversation has not heard — ONE item a sender and a conversation, its only door opens the conversation
  { id: 'urgent-unheard', surface: 'something urgent that was not heard — "Not heard yet: the job «<name>» has something urgent for «<conversation>»" + its words, why, since when (Open the conversation in For you; one item a sender and a conversation, gone once it was heard)',
    doors: [['A', 'src/server/urgent-watch.js', /^urgent-unheard$/]],
    a: [pin('src/server/urgent-watch.js', /file\(cid, U\.unheardWords\(\{ name: last\.name, job: !!job, to: nameOf\(cid\), words: last\.words, since:/, 'the item says who, for whom, the words as the job said them (through the belt), why it did not go in and since when')],
    b: [decl('its only door opens the conversation: no click executes anything — the item closes by its producer the moment the words were heard')],
    c: [pin('src/foryou-actions.js', /\{ type: 'urgent-unheard', identity: 'cid', producer: 'src\/server\/urgent-watch\.js',/, 'THE registry row: one producer, one door (a jump)'), pin('src/server/urgent-watch.js', /stands \? key : `\$\{UNHEARD\}:\$\{who\}\|\$\{now\(\)\.toString\(36\)\}`/, 'ONE item a sender and a conversation while it stands open (its itemKey names the episode: the next one after it was heard is news again)')],
    d: [decl('nothing is approved by it: a job\'s words stand there as a quotation, marked by «It says»')],
    gate: [['scripts/test-urgent-notices.mjs', 'its conversation does not run: the item stands at once'], ['scripts/test-urgent-notices.mjs', 'once its words were heard the item closes by itself']] },
  // piece 3 of spending: who was put off in a team — ONE item a team, a press for each: the hold a lead put ends, by the user's word
  { id: 'team-hold', surface: 'who was put off in a team — "Put off until <time>: <name>" + who, until when and why, and that nothing is lost (<name> goes on all the same in For you; one item a team, gone once nobody is)',
    doors: [['A', 'src/server/hold-card.js', /^team-hold$/]],
    a: [pin('src/server/hold-card.js', /detail: \[\.\.\.list\.slice\(0, NAMED\)\.map\(/, 'the item says who, until when and the reason the lead gave (through the belt, src/server/team-hold.js)')],
    b: [decl('its press ends that hold and nothing else: what waited there goes in, as it would at the hold\'s own end')],
    c: [pin('src/foryou-actions.js', /\{ type: 'team-hold', identity: 'team', producer: 'src\/server\/hold-card\.js',/, 'THE registry row: one producer, one item a team'), pin('src/routes/teams.js', /app\.post\('\/api\/teams\/:id\/hold', person\(/, 'the press is the person\'s: an agent\'s bearer is refused')],
    d: [decl('nothing is approved by it: the lead\'s reason stands there as its words')],
    gate: [['scripts/test-member-hold-acts.mjs', 'that one goes on and the other waits']] },
  // the money that the person gave a team, or one of it, for an account billed by use is over: ONE item a right, and nothing goes on until they press one of three
  { id: 'team-pay-over', surface: 'the money for an account billed by use is used up, or its time is over, or nobody could count it for ten minutes — "The team <team> has used up the $<n> for accounts billed by use" + who was stopped (Give more… / That is all / Where it went in For you; one item a right, gone once more is given or it is taken back)',
    doors: [['A', 'src/server/pay-card.js', /^team-pay-over$/]],
    a: [pin('src/server/pay-card.js', /const over = led \? P\.shown\(T\)\.map\(\(r\) => \(r\.is === 'open' && r\.uncounted \? \{ \.\.\.r, is: 'uncounted', cut: r\.uncounted \} : r\.is === 'open' && r\.unpriced \? \{ \.\.\.r, is: 'unpriced', cut: r\.unpriced \} : r\)\)\.filter\(\(r\) => !r\.ended && !r\.old && \['used', 'over', 'uncounted', 'unpriced'\]\.includes\(r\.is\)\)/, 'the sum and who was stopped are the hub\'s own count (src/server/team-pay.js)')],
    b: [decl('«Give more…» opens the box in which it was given, with nothing chosen beforehand; «That is all» takes it back; nothing is taken for an answer by a time that went by')],
    c: [pin('src/foryou-actions.js', /\{ type: 'team-pay-over', identity: 'pay', producer: 'src\/server\/pay-card\.js',/, 'THE registry row: one producer, one item a right'), pin('src/routes/teams.js', /app\.post\('\/api\/teams\/:id\/pay', person\(/, 'the press is the person\'s: an agent\'s bearer is refused')],
    d: [decl('no words of an agent stand on it: names of conversations, and the hub\'s own sums')],
    gate: [['scripts/test-team-pay.mjs', 'and three presses: more, that is all, where it went']] },
  // row B-8c64: one conversation and its jobs said «urgent» more than thirty times in an hour — ONE item, its one press takes the word away there
  { id: 'urgent-many', surface: 'a count of urgent notices — "«<conversation>» and its jobs said «urgent» <n> times in an hour" (No longer urgent from here in For you; one item a conversation)',
    doors: [['A', 'src/server/urgent-watch.js', /^urgent-many$/]],
    a: [pin('src/server/urgent-watch.js', /file\(cid, U\.manyWords\(\{ conversation: nameOf\(cid\), n: c\.hour,/, 'the item\'s words ARE the hub\'s own count and the name of the job or the group most of it came from')],
    b: [pin('src/server/urgent-watch.js', /const w = require\('\.\.\/write-origin\.js'\)\.ownerPageWhy\(req\);/, 'a person\'s press: this hub\'s own page, never a bearer')],
    c: [pin('src/foryou-actions.js', /\{ type: 'urgent-many', identity: 'cid', producer: 'src\/server\/urgent-watch\.js',/, 'THE registry row: one producer, one identity (the conversation), one press'), pin('src/server/urgent-watch.js', /key = `\$\{MANY\}:\$\{cid\}`/, 'ONE item a conversation (its itemKey)')],
    d: [decl('no agent wrote words here to be read and approved: a count and two names in fixed sentences')],
    gate: [['scripts/test-urgent-notices.mjs', 'past thirty in an hour one item names what most of them came from'], ['scripts/test-urgent-notices.mjs', 'one press takes the word away there']] },
  // row B-bc56: a VibeSpace from before the codes, without a password — ONE item, said once in its life, two presses that make it ask
  { id: 'no-sign-in', surface: 'a VibeSpace without a password — "No password is set for this VibeSpace" (Set password… / Ask each browser for a code from now on in For you; one item, once)',
    doors: [['A', 'src/server/first-open-notice.js', /^no-sign-in$/]],
    a: [pin('src/server/first-open-notice.js', /text: TEXT, detail: DETAIL, i18n: \{ text: \{ key: TEXT \}, detail: \[\{ key: DETAIL \}\]/, 'two fixed sentences of the hub\'s own: nothing that anybody wrote stands there')],
    b: [pin('src/auth.js', /app\.post\('\/api\/auth\/ask-code', express_json_lite, inHere,/, 'the press is judged as it comes: a page of this VibeSpace\'s own, and a browser that is in'), pin('src/auth.js', /if \(!this\.openFromBefore\) return res\.status\(409\)/, '…and only where nobody signs in yet; it narrows who gets in and never widens it')],
    c: [pin('src/foryou-actions.js', /\{ type: 'no-sign-in', identity: null, producer: 'src\/server\/first-open-notice\.js',/, 'THE registry row: one producer, no identity (this VibeSpace is meant)'), pin('src/server/first-open-notice.js', /if \(!auth\.openFromBefore \|\| auth\.firstTold\) return;/, 'once in its life; the item goes as soon as a browser needs a login here')],
    d: [decl('no agent wrote words here to be read and approved')],
    gate: [['scripts/test-first-open.mjs', 'it is told so once, in For you, and not again at the next start']] },
  // row B-1c52: a Claude terminal that has stood at a permission or a question for a minute — ONE item per wait, its only door opens that terminal's window
  { id: 'terminal-waits', surface: 'a terminal that waits for the person — "<name> is waiting for you: its terminal asks for a permission / needs an answer" (Open the terminal in For you; one item per wait, gone when the terminal goes on)',
    doors: [['A', 'src/terminal-says.js', /^terminal-waits$/]],
    a: [pin('src/server/terminal-says.js', /ut\.add\(key, \{ \.\.\.WHO\.named\(\(wait\.ask \? A : T\)\.itemFor\(id, wait, \{ name: s\.name, cid: wait\.cid \}\), s, id, /, 'the item\'s words are the facts the hub holds: whose conversation it is (src/server/who-asks.js) and the KIND of the wait, by a closed table: what a plain terminal asks is not known here and is not said. A conversation that calls with what it asks (`wait.ask`) is the row interactive-ask below')],
    b: [decl('its only door opens the window: no click executes anything, so nothing is re-checked at execution — the program itself asks there, and takes the person\'s key. The item is resolved by its producer the moment the wait is over')],
    c: [pin('src/foryou-actions.js', /\{ type: 'terminal-waits', identity: 'sessionId', producer: 'src\/server\/terminal-says\.js',/, 'THE registry row: one producer, one identity (the window), one door (a jump)')],
    d: [decl('no agent wrote words here to be read and approved: the item names a conversation and a kind of wait')],
    gate: [['scripts/test-terminal-waits.mjs', 'and the window its press opens']] },
  // …and a conversation of the third mode, Chat (interactive): the item names what its program asks, by the program's own call
  { id: 'interactive-ask', surface: 'a conversation of the third mode that waits for the person — "<name> is waiting for your permission to run: <line>" (Open the conversation and answer in For you; one item per wait, gone when it is answered)',
    doors: [['A', 'src/interactive-ask-item.js', /^interactive-ask$/]],
    a: [pin('src/interactive-ask-item.js', /H\.inboxItemFor\(\{ toolName: ask\.tool, input \}/, 'the words of the ask are a chat\'s own (src/main-ask.js, src/helper-ask.js): the whole request, or a line that says that a part of it is left out')],
    b: [decl('its only door opens the window at that ask: no click executes anything here. The answer is pressed on that window\'s card, or typed into the program\'s own screen. The item is resolved by its producer the moment the ask is over')],
    c: [pin('src/foryou-actions.js', /\{ type: 'interactive-ask', identity: 'sessionId', producer: 'src\/server\/terminal-says\.js',/, 'THE registry row: one producer, one identity (the window), one door (a jump)')],
    d: [pin('src/main-ask.js', /H\.revealHidden/, 'the agent\'s words are shown whole and plain, a sign that nobody sees by its number')],
    gate: [['scripts/test-terminal-waits.mjs', 'THE THIRD MODE']] },
  // lane bl-mail (B-8edd): a sign-in that landed while nobody pressed Connect — ONE item per sign-in, its one door opens Connect an account ON that sign-in
  { id: 'channel-connect', surface: 'a landed sign-in nobody connected — "<kind>: signed in as <address> — finish connecting" over when the sign-in runs out (Finish connecting in For you; one item per sign-in, a newer landing of the kind replaces it)',
    doors: [['A', 'src/server/channels-auth.js', /^channel-connect$/]],
    a: [pin('src/server/channels-auth.js', /action: \{ type: 'channel-connect', kind: p\.kind, flowId: p\.flowId \},/, 'the item IS the landed sign-in: its flow id rides the action, and its one door hands that id to Connect an account — the dialog opens on this sign-in while it waits (else on the type\'s newest, which the dialog names by its own user before any Connect)')],
    b: [pin('src/server/channels-auth.js', /sweepPending\(\);\s*const p = pendingFlows\.get\(String\(b\.flowId\)\);\s*if \(!p \|\| p\.targetId\) throw httpErr\(404, 'no-flow'/, 'the button runs nothing: the account is made only by the dialog\'s own Connect, which reads the sign-in again at its press — one past its 30 minutes (swept) or already taken is refused no-flow, nothing made')],
    c: [pin('src/foryou-actions.js', /\{ type: 'channel-connect', identity: 'flowId', producer: 'src\/server\/channels-auth\.js',/, 'THE registry row: one producer, one identity (the sign-in\'s flow), one declared door (connect)')],
    d: [pin('src/server/channels-auth.js', /user = p\.user \? HC\.revealHidden\(cleanLabel\(p\.user\)\) : ''/, 'no agent wrote words here: the item names the account kind, the name the VENDOR answered for that sign-in (a Gmail address, a Lark display name) with any hidden or direction character SHOWN (⟦U+202E⟧), and an instant the page words in its own clock')],
    gate: [['scripts/test-channels-gmail-shape.mjs', 'Connect resolves the item (the account is made'], ['scripts/test-channels-gmail-shape.mjs', 'a newer landing of the type resolves the older item'], ['scripts/test-channels-gmail-shape.mjs', 'a Connect on the sign-in past its own 30 minutes is refused 404 no-flow'], ['scripts/test-channels-gmail-shape.mjs', 'words SHOW it (⟦U+202E⟧)']] },
  { id: 'connection-sign-in', surface: 'a declared connection\'s sign-in card — "<label>: waiting for your approval" (row B-2565 U2, 主开发 r6825: the door opens THAT connection\'s sign-in dialog; its presses are the owner\'s own routes)',
    doors: [['A', 'src/server/connection-engine.js', /^connection-sign-in$/]],
    a: [pin('src/server/connection-engine.js', /const filing = \{ action: \{ type: CARD_TYPE, connection: row\.id, phase \},/, 'the item IS the connection\'s ONE card (its id rides the action); the dialog shows THAT connection\'s live sign-in, read from the hub at each change')],
    b: [pin('src/server/connection-engine.js', /if \(was && \(was\.child \|\| was\.phase === 'starting' \|\| ALIVE\.includes\(was\.phase\)\)\) \{ was\.joined = \(was\.joined \|\| 0\) \+ 1; card\(row, 'joined'\); return \{ ok: true, joined: true,/, 'a press starts nothing while a sign-in of the connection lives (one child a connection: a second press JOINS it, said on the card — U5 r11266 (b)); the start reads the switch and the declaration AT the press')],
    c: [pin('src/foryou-actions.js', /\{ type: 'connection-sign-in', identity: 'connection', producer: 'src\/server\/connection-engine\.js',/, 'THE registry row: one producer, one identity (the connection), one door (the sign-in dialog)')],
    d: [pin('src/server/connection-engine.js', /const w = WORDS\[phase\], p = \{ label: row\.label, command: row\.command, \.\.\.params \};/, 'no agent and no tool wrote words here: the card names the person\'s own label and command in the hub\'s sentences; the tool\'s lines, the link and the code stay in memory (the dialog), never in the item')],
    gate: [['scripts/test-connection-engine.mjs', 'one child a connection'], ['scripts/test-connection-engine.mjs', 'the planted code is in no file of the data folder'], ['scripts/test-connection-engine.mjs', 'a bearer at each sign-in route']] },
  { id: 'job-secrets-retired', surface: 'the retired job-secrets notice — "A plain file kept secrets for background jobs outside the vault: data/job-secrets.retired.json — …" (B-ef1b: Move into the vault / Delete the file in For you and in the Vault window\'s 需要你)',
    doors: [['A', 'src/server/migrations.js', /^job-secrets-retired$/]],
    a: [pin('src/server/migrations.js', /itemKey: JOB_SECRETS_ITEM, \.\.\.\(buttons \? \{ action: \{ type: JOB_SECRETS_ACTION \} \} : \{\}\),/, 'the item IS the retired file\'s ONE notice (its key); the action carries no id — the door reads the file itself at the press')],
    b: [pin('src/server/job-secrets-door.js', /if \(st !== 'unlocked'\) return named\(st === 'locked' \? 'vault_locked' : 'vault_not_set_up'\);/, 'a press moves nothing while the vault is shut; the move reads the file AT the press and deletes only that same file once every value is sealed — refused by name otherwise, nothing half-moved')],
    c: [pin('src/foryou-actions.js', /\{ type: 'job-secrets-retired', identity: null, producer: 'src\/server\/migrations\.js',/, 'THE registry row: one producer, its two declared buttons (move / delete — door job-secrets)')],
    d: [pin('src/server/migrations.js', /redactSecrets\(n, \{ runs: true \}\)\.redacted === 0\)\.slice\(0, 20\);/, 'no agent wrote words here: the notice names the file and the NAMES it holds — a name shaped like a value is counted, never shown; never a value')],
    gate: [['scripts/test-vault-paste.mjs', 'move ⇒ every value the old engine handed a job sealed'], ['scripts/test-vault-paste.mjs', 'a BEARER ⇒ 403 human_only — the file stays'], ['scripts/test-migrations.mjs', 'an OPEN notice from an earlier boot + the retired file']] },
  { id: 'browser-hub-doubt', surface: 'the doubt about this data folder — "Did VibeSpace move here from <old>, or is this a copy?" (row B-456e U1: It moved here / It is a copy in For you)',
    doors: [['A', 'src/server/browser-keeper.js', /^browser-hub-doubt$/]],
    a: [pin('src/server/browser-keeper.js', /const itemKey = `browser-hub-doubt:\$\{hub\.id\}`;/, 'the item IS this data folder\'s ONE doubt (its key: the hub\'s mark) — filed once, it stands across restarts until answered')],
    b: [pin('src/server/browser-keeper.js', /if \(hub\.kind !== 'doubt'\) return answerReply\(T\.answered, answer\);/, 'a press answers only a doubt that still stands — the keeper\'s own state at the press, never the item\'s words (主开发 r11015: its reply through the table\'s reply, the answer in force named or none)')],
    c: [pin('src/foryou-actions.js', /\{ type: 'browser-hub-doubt', identity: null, producer: 'src\/server\/browser-keeper\.js',/, 'THE registry row: one producer, its two declared buttons (move / copy — door hub-mark)')],
    d: [pin('src/browser-profiles.js', /function hubDoubtItem\(\{ oldPath = '', here = '' \} = \{\}\) \{/, 'no agent wrote words here: the item names the other data folder (the claim\'s path, read by the keeper) and nothing else')],
    gate: [['scripts/test-hub-mark.mjs', 'THE DOUBT'], ['scripts/test-hub-mark.mjs', '«IT IS A COPY»'], ['scripts/test-hub-mark.mjs', '«IT MOVED HERE»']] },
  { id: 'exit-ask', surface: 'the exit ask — "Allow … to run a command on <machine>?" (Allow / Deny in For you)',
    doors: [['C', 'src/lib/user-todos-actions.js', /^\/api\/exits\/asks\//], ['S', 'src/server/exit-routes.js', /^\/api\/exits\/asks\/:askId$/], ['A', 'src/exit-proxy.js', /^exit-run-ask$/]],
    a: [pin('src/exit-proxy.js', /text, detail: E\.askDetailOf\(cmd\),/, 'the item\'s detail IS the command (a PowerShell -EncodedCommand: its decoded script, then its line — lane machine-card-fold); the row / window draw detail verbatim')],
    b: [pin('src/exit-proxy.js', /it\.status === 'open' && it\.action && it\.action\.type === 'exit-run-ask' && it\.action\.askId === k\.askId && String\(it\.detail \|\| ''\) === E\.askDetailOf\(k\.cmd\)/, 'the belt: open · this askId · detail === what the user was shown of the command, else ask_changed')],
    c: [pin('src/foryou-actions.js', /\{ type: 'exit-run-ask', identity: 'askId',/, 'THE registry row (lane chat-needs-you-card): a producer\'s item merges only with the same type + askId'), pin('src/user-todos.js', /const \{ ACTION_IDENTITY \} = require\('\.\/foryou-actions\.js'\);/, 'the store\'s merge rule IS the registry\'s (derived, never a second table)'), pin('src/user-todos.js', /if \(hit && hit\.action\) throw/, 'an agent cannot resolve it'), pin('src/lib/user-todos-panel.js', /const pv = pressVerdict\(/, 'an Allow that moved under the pointer does not count (V1)')],
    d: [pin('src/exit-proxy.js', /const hidden = E\.hiddenOrderOf\(cmd\);\s*if \(hidden\.length\) throw/, 'a command carrying a hidden / reordering character is refused at the door (X2, Z1, Z2)'), pin('src/exit-proxy.js', /if \(encoded && encoded\.hidden\.length\) throw/, 'a PowerShell -EncodedCommand whose decoded script carries one is refused the same way (lane machine-card-fold)')],
    gate: [['scripts/test-exit-reach.mjs', 'X1 belt: an item whose shown command no longer IS the ask'], ['scripts/test-approval-census.mjs', 'THE MERGE CELL']] },
  // lane hub-act-ask (design q-042 D4): a hub act on a paired machine that no person clicked, HELD on a cluster instance
  { id: 'hub-act-ask', surface: 'a held hub act — "<who> wants to <kind> on <machine>" (Allow once / Always on this machine / Deny in For you; one card per subject — machine × kind × who asks, lane ledger-dedup-law r3)',
    doors: [['C', 'src/lib/user-todos-actions.js', /^\/api\/hub-acts\/asks\//], ['S', 'src/server/exit-routes.js', /^\/api\/hub-acts\/asks\/:askId$/], ['A', 'src/server/hub-act-ask.js', /^hub-act-ask$/]],
    a: [pin('src/server/hub-act-ask.js', /const w = P\.cardOf\(\{ by, name, machine, kind: v\.kind, summary \}\);/, 'the card\'s words ARE the held act: who asked, the machine, the kind, its bounded secret-free summary (device-acts summaryOf) — an answer lets only that subject\'s acts go (machine × kind × who asks: no other asker\'s act joins its card, lane ledger-dedup-law r3)')],
    b: [pin('src/server/hub-act-ask.js', /if \(!k \|\| k\.todoId !== it\.id\) return;\s*settle\(k, by === 'expired' \? 'expired' : 'denied'/, 'the item and the ask are ONE state: the card leaving open by any other door settles the held acts as not allowed'), pin('src/server/hub-act-ask.js', /if \(Number\(now\) - Number\(askedAt\) >= ASK_TTL_MS\)|const v = P\.answerVerdict\(k \? \{ askedAt: k\.askedAt \}/, 'an answer within 60 s, once')],
    c: [pin('src/server/exit-routes.js', /const who = personVerdict\(req\);\n  if \(!who\.ok\) return res\.status\(403\)\.json\(\{ error: who\.code === 'human_only' \? 'only the user answers this — an agent cannot approve a hub act'/, 'a person only — THE person verdict (lane wake-approve-card r3: any bearer human_only, not this page cross_site)'), pin('src/foryou-actions.js', /\{ type: 'hub-act-ask', identity: 'askId',/, 'one item per ask'), pin('src/lib/user-todos-panel.js', /exitBtn\.classList\.contains\('ut-exit-allow'\)/, 'Allow once / Always are armed like every Allow')],
    d: [decl('the card shows a summary the HUB built of its own act (device-acts summaryOf: hidden characters folded, secrets redacted, sizes never bytes) — never text an agent wrote to be read and approved')],
    gate: [['scripts/test-hub-act-ask.mjs', 'Allow once ⇒ BOTH of its acts run'], ['scripts/test-hub-act-ask.mjs', 'the card closed by another door']] },
  // B-1bdf unit 1 (lane bl-windows, 主开发 r6856): THE SIGN-IN NOTICE — a Claude Code tool call that named one of its user's SSH keys, held by the PreToolUse hook
  { id: 'sign-in-ask', surface: 'a sign-in notice — "<who> tried to read an SSH key — <file>" or "<who> ran a command that names an SSH key — <file>", and for a paired machine\'s conversation (B-1bdf unit 2a) "<who> on <machine> …" (Allow once / Always for this conversation / Deny in For you and in the chat; one card a conversation × kind; an Always seen and taken back in What it may use)',
    doors: [['S', 'src/routes/sign-in-notice.js', /^\/api\/sign-in-notices\/asks\/:askId$/], ['A', 'src/server/sign-in-notice.js', /^sign-in-ask$/]],
    a: [pin('src/server/sign-in-notice.js', /const cardText = \(act, paired = false\) => \(paired\n  \? \(act === 'read' \? '\{who\} on \{machine\} tried to read an SSH key — \{file\}' : '\{who\} on \{machine\} ran a command that names an SSH key — \{file\}'\)\n  : \(act === 'read' \? '\{who\} tried to read an SSH key — \{file\}' : '\{who\} ran a command that names an SSH key — \{file\}'\)\);/, 'the card\'s words ARE the held step: who (and, for a paired machine\'s conversation, the machine by its name — never its address), its act (a tool that reads the file, or a command that names it — «names» where the hub cannot know), and the path word under ~/.ssh the hook matched — never a command\'s text (the hub never had it)')],
    b: [pin('src/server/sign-in-notice.js', /const rec = byAsk\.get\(String\(askId \|\| ''\)\);\n\s*if \(!rec\) \{[\s\S]{0,400}?return \{ ok: false, code: n \? 'ask_restarted' : 'ask_unknown' \};/, 'the answer re-reads its ask: a settled or unknown card is refused by name (ask_unknown), one a restart lost is settled with its own words (ask_restarted) — one answer an ask')],
    c: [pin('src/routes/sign-in-notice.js', /if \(!personOnlyDoor\(req, res\)\) return;/, 'a person only — THE person verdict (src/routes/account-tails.js personOnlyDoor over routes/vault.js personVerdict): any bearer is refused by name')],
    d: [decl('the card shows the path word the HOOK matched in the tool call\'s own words (PURE src/ssh-key-notice.js) and the tool\'s name — no byte of the file, no command text')],
    gate: [['scripts/test-sign-in-notice.mjs', 'ALLOW ONCE: the NEXT try passes, once'], ['scripts/test-sign-in-notice.mjs', 'a bearer is refused 403 credential_person_only by name; the person on the page answers']] },
  // row B-5418 (主开发 r18278 / r18279): what a TEAM asks for, once
  { id: 'team-ask', surface: 'what a team asks for — «Wants to open members in <folder>» or «Wants to open <agent> in <folder>, which has settings of its own» (Allow / Deny in For you and in the chat; one card a folder, or its settings as they stand; what was allowed is listed on the team\'s page and taken back there)',
    doors: [['S', 'src/routes/teams.js', /^\/api\/teams\/asks\/:askId$/], ['A', 'src/server/team-asks.js', /^team-ask$/]],
    a: [pin('src/server/team-asks.js', /const w = wordsOf\(\{ memberName, memberIs: memberIs && \{ \.\.\.memberIs, agent: labelOf\(memberIs\.agent\) \}, labelName, why: because, what, folder, team: String\(team \|\| ''\)\.slice\(0, 200\), agent: labelOf\(agent\), line, others: others\.map\(labelOf\)\.join\(', '\) \}\);/, 'the card\'s words are made from what is asked for: the real folder, the program, the team\'s name, the conversation that shall come in with its label and the reason, and of the settings how many rules, which other keys, which files and who else can change them')],
    b: [pin('src/server/team-asks.js', /createHash\('sha256'\)\.update\(JSON\.stringify\(\[T, what, folder, agent, is\]\)\)/, 'the ask\'s id IS what the card says, the mark of the settings too: other settings there are another card, and an answer to this one allows none of them'), pin('src/server/team-asks.js', /if \(!stands\(it\)\) \{ close\(it, 'ask-over'\); return no\('ask_unknown'/, 'a question that is over is asked again at the press, and allows nothing')],
    c: [pin('src/routes/teams.js', /const v = personVerdict\(req\); if \(!v\.ok\) return res\.status\(403\)/, 'a person only — THE person verdict, before any door of a team does anything')],
    d: [decl('the folder is the REAL one (a link is followed before it is asked for); of the settings the card names keys and files, never the text of a rule: it may hold a secret, and is another\'s to write')],
    gate: [['scripts/test-team-asks.mjs', 'the folder is in the team'], ['scripts/test-team-press.mjs', 'are refused at each of the forty']] },
  // lane vault-run-door (design q-043 §8.3): an agent's RUN with a stored secret, HELD while its card is up (one per conversation × command shape)
  { id: 'vault-run-ask', surface: 'a held vault run — "<conversation> wants to run a command with a stored secret" over the whole run: the command (references, never a value), the secrets, how each is given, the hosts, the folder, the templates (Allow once / Always for this shape / Deny in For you; one card per conversation × shape)',
    doors: [['C', 'src/lib/user-todos-actions.js', /^\/api\/vault\/run\/asks\//], ['S', 'src/routes/vault.js', /^\/api\/vault\/run\/asks\/:askId$/], ['A', 'src/server/vault-run-door.js', /^vault-run-ask$/]],
    a: [pin('src/server/vault-run-door.js', /text: `\$\{who\} wants to run a command with a stored secret`,\s*detail,/, 'the card\'s detail IS the run: built ONCE (detailOf) from the very plan the spawn materializes — the command with its references, the secrets, how each is given, the hosts, the folder, the templates whole')],
    b: [pin('src/server/vault-run-door.js', /it\.action\.askId === q\.askId && String\(it\.detail \|\| ''\) === q\.detail/, 'the belt: open · this askId · the very detail it showed, else ask_changed — nothing runs'), pin('src/server/vault-run-door.js', /if \(now\(\) - q\.askedAt >= VR\.ASK_TTL_MS\) \{ goLate\(q\)/, 'past 60 s the run is refused ask_expired and the card goes late for 24 h (r20b); an answer within 60 s runs once'), pin('src/server/vault-run-door.js', /settle\(q, by === 'expired' \? 'expired' : 'denied', by === 'expired' \? 'timeout'/, 'the item and the ask are ONE state: the card leaving open by any other door settles the held run as not allowed (a late card closed elsewhere drops its in-memory ask first — r20b)')],
    c: [pin('src/routes/vault.js', /app\.post\('\/api\/vault\/run\/asks\/:askId', person\(/, 'a person on this page only — any bearer refused human_only (an agent never answers its own run)'), pin('src/routes/vault.js', /reauthed: \(b\.answer === 'always' \|\| b\.answer === 'window'\) && reauthedOf\(req, page\)/, '«always» and «Allow for 1 hour» (lane vault-standing-request r7 — both write a standing grant) need this page\'s 验证是你 window (the second password again, in the press\'s own task)'), pin('src/foryou-actions.js', /\{ type: 'vault-run-ask', identity: 'askId',/, 'one item per ask'), pin('src/lib/user-todos-panel.js', /exitBtn\.classList\.contains\('ut-exit-allow'\)/, 'Allow once / Always are armed like every Allow')],
    d: [pin('src/server/vault-run-door.js', /if \(all\.some\(\(x\) => HC\.hiddenCharsOf\(String\(x\), \{ max: 1 \}\)\.length\)\) return named\('hidden_chars'\);/, 'a command / an env value holding a hidden or direction character is refused at the door (a template too) — the card never shows a reordered line'), pin('src/server/vault-run-door.js', /if \(q\.detail\.length > DETAIL_MAX\) return named\('card_too_long'\);/, 'a run whose card would be cut is refused — the owner approves the whole run or nothing runs')],
    gate: [['scripts/test-vault-run.mjs', 'a NEW shape draws the card'], ['scripts/test-vault-run.mjs', 'the card closed by another door']] },
  { id: 'vault-grant-ask', surface: 'an agent\'s REQUEST for a stored secret (lane vault-manual-and-lock, design q-043 D4) — "<conversation> asks to use a stored secret": the entry (its label and reference) and the purpose in the agent\'s own words, what each answer grants (Allow once / For 8 hours / Deny in For you; one per conversation × entry; never expires — a lock withdraws it)',
    doors: [['C', 'src/lib/user-todos-actions.js', /^\/api\/vault\/request\/asks\//], ['S', 'src/routes/vault.js', /^\/api\/vault\/request\/asks\/:askId$/], ['A', 'src/server/vault-run-door.js', /^vault-grant-ask$/]],
    a: [pin('src/server/vault-run-door.js', /text: `\$\{who\} asks to use a stored secret`,\s*detail: q\.detail,/, 'the card\'s detail IS the request: the entry\'s label and reference, the purpose (secret-shapes\'d), what Allow once and For 8 hours grant — built once, the belt compares it')],
    b: [pin('src/server/vault-run-door.js', /it\.action\.type === REQUEST_TYPE && it\.action\.askId === q\.askId && String\(it\.detail \|\| ''\) === q\.detail/, 'the belt: open · this askId · the very detail it showed, else ask_changed — nothing granted'), pin('src/server/vault-run-door.js', /if \(req\) \{ if \(q && q\.todoId === it\.id\) settleRequest\(q, 'denied'/, 'the item and the request are ONE state: the card leaving open by any other door settles it not granted'), pin('src/server/vault-run-door.js', /const t = now\(\), until = t \+ GRANT_MS;/, 'a grant lives ≤ 8 hours (once: until its run) — and a lock ends it')],
    c: [pin('src/routes/vault.js', /app\.post\('\/api\/vault\/request\/asks\/:askId', person\(/, 'a person on this page only — any bearer refused human_only (an agent never grants itself)'), pin('src/routes/vault.js', /reauthed: b\.answer !== 'deny' && reauthedOf\(req, page\)/, 'Allow once / For 8 hours need this page\'s 验证是你 window (a grant opens the entry as the switch does — a bare click is a header a local process can forge on a hub with no sign-in); Deny is a click'), pin('src/foryou-actions.js', /\{ type: 'vault-grant-ask', identity: 'askId',/, 'one item per request'), pin('src/lib/user-todos-panel.js', /exitBtn\.classList\.contains\('ut-exit-allow'\)/, 'Allow once / For 8 hours are armed like every Allow')],
    d: [pin('src/server/vault-run-door.js', /if \(HC\.hiddenCharsOf\(raw, \{ max: 1 \}\)\.length \|\| HC\.hiddenCharsOf\(why0, \{ max: 1 \}\)\.length\) return named\('hidden_chars'\);/, 'an entry / a purpose holding a hidden or direction character is refused at the door — the card never shows a reordered line'), pin('src/server/vault-run-door.js', /const said = SS\.redactSecrets\(why\)\.text;/, 'a value pasted into the purpose lands «redacted» on the card and the audit')],
    gate: [['scripts/test-vault-run-grants.mjs', 'THE GRANT IS HONOURED BY THE RUN VERDICT'], ['scripts/test-vault-routes.mjs', 'an agent never answers a request']] },
  // lane vault-paste-request: an agent's request for a secret the owner PASTES — one item per request, the item IS the request
  { id: 'secret-request', surface: 'an agent\'s request for a secret the owner pastes (lane vault-paste-request) — "<conversation> asks you for a secret: <words>" over what it is for and WHERE the value goes (an Integrations card\'s field, or a new vault entry with its label, or — lane login-request-card — a website login on its site: the add door\'s own fields, the site fixed by the ask, «Let it sign in» writing ONE standing row through logins.grant), a masked box with Save to vault / Refuse in For you (the same box as a dialog in the For-you and Vault windows); the value rides the press\'s body only',
    doors: [['C', 'src/lib/vault-paste-box.js', /^\/api\/vault\/secret-requests\/.*\/answer$/], ['S', 'src/routes/vault.js', /^\/api\/vault\/secret-requests\/:id\/answer$/], ['A', 'src/server/vault-paste-door.js', /^secret-request$/]],
    a: [pin('src/server/vault-paste-door.js', /action: \{ type: 'secret-request', requestId, into: P\.intoOf\(v\.target\), kind: .*, conv, scope(?:, \.\.\.\(v\.target\.kind === 'entry' && v\.target\.hosts\.length \? \{ hosts: v\.target\.hosts\.join\(' '\), grant \} : \{\}\))?(?:, \.\.\.\(v\.target\.kind === P\.LOGIN_KIND \? \{ hosts: v\.target\.origin, grant(?:, \.\.\.\(v\.target\.update \? \{ update: v\.target\.update \} : \{\}\))? \} : \{\}\))?(?:, \.\.\.\(v\.target\.kind === P\.TOTP_KIND \? \{ grant, \.\.\.\(v\.target\.name \? \{ totpName: v\.target\.name \} : \{\}\) \} : \{\}\))?(?:, \.\.\.\(v\.target\.kind === P\.DECRYPT_KIND \? \{ ref: v\.target\.ref, entry: v\.target\.entry \} : \{\}\))? \},/, 'THE ITEM IS THE REQUEST (B-0830 U3b: + a key to decrypt — its reference and entry in `ref` / `entry`, re-judged by decryptTargetOf; lane login-request-card: + a website login — its ONE site in `hosts`, re-judged by the add door\'s rule at the answer; lane totp-request-card: + a two-step code — the name the agent proposed in `totpName`, re-judged by the two-step name rule): the place the value goes is the action\'s own field (into, or kind + the label its words carry) and the card\'s words are built ONCE from the same verdict (P.cardOf); the answer writes to the place the item names')],
    b: [pin('src/server/vault-paste-door.js', /if \(!it \|\| it\.status !== 'open' \|\| !it\.action \|\| it\.action\.type !== P\.ACTION_TYPE \|\| it\.action\.requestId !== id\) \{ forget\(q\); return named\('ask_settled'\); \}/, 'the belt: the item still open, still this request\'s — else ask_settled, nothing stored'), pin('src/server/vault-paste-door.js', /settle\(q, 'refused', \{ why: status === 'dismissed'/, 'the item and the request are ONE state: the item leaving open by another door is a refusal the agent is told')],
    c: [pin('src/routes/vault.js', /app\.post\('\/api\/vault\/secret-requests\/:id\/answer', person\(/, 'a person on this page only — any bearer refused human_only (an agent never pastes for itself), the value taken off the body at once'), pin('src/routes/vault.js', /const \[value, loginPassword, totpLink, totpSeed(?:, bytes)?, passphrase\] = take\(req, 'value', 'loginPassword', 'totpLink', 'totpSeed'(?:, 'bytes')?, 'passphrase'\);/, 'B-0830 U3b: + the decrypt card\'s passphrase, taken off the body too · lane login-request-card: a website login\'s password taken off the body as the add door\'s own route takes it; lane totp-request-card: a two-step code\'s link and seed too'), pin('src/server/vault-paste-door.js', /try \{ r = totp\.addEntry\(input, \{ who: String\(by\)\.slice\(0, 40\) \}\); \}/, 'lane totp-request-card: a two-step code lands through THE two-step add door\'s ONE writer (addEntry — the person\'s door; never agentAdd, never a free secret: entry)'), pin('src/server/vault-paste-door.js', /r = logins\.addOwn\((?:q\.target\.update \? \{ origin: q\.target\.origin, username: q\.target\.user, password: v\.password, totpName: v\.totpName, expect: 'update' \} : )?\{ origin: q\.target\.origin, username: v\.username, password: v\.password, totpName: v\.totpName, expect: l\.expect === 'update' \? 'update' : 'new' \}/, 'lane login-request-card: a login lands through THE web-login door\'s ONE writer — its site from the REQUEST, never the body'), pin('src/server/vault-paste-door.js', /try \{ r = await vault\.filePut\(entry, f\.bytes, \{ filename: fname, prov: 'pasted'/, 'lane lg-vault-file (B-0830 U2): a file lands through THE engine\'s ONE file writer (filePut: the owner\'s keyfile: entry, never a text secret)'), pin('src/foryou-actions.js', /\{ type: 'secret-request', identity: 'requestId',/, 'one item per request'), pin('src/user-todos.js', /if \(hit && hit\.action\) throw/, 'an agent cannot resolve it')],
    d: [pin('src/vault-paste.js', /if \(HC\.hiddenCharsOf\(s, \{ max: 1 \}\)\.length\) return refuse\('hidden_chars'\);/, 'the agent\'s words / purpose / label holding a hidden or direction character are refused at the door — the card never shows a reordered line'), pin('src/vault-paste.js', /return \{ ok: true, text: SS\.redactSecrets\(t\)\.text \};/, 'a value pasted into the agent\'s words lands «redacted» on the card and the audit')],
    gate: [['scripts/test-vault-paste.mjs', 'a paste on a dismissed request ⇒ 409 ask_settled'], ['scripts/test-vault-paste.mjs', 'MUTANT the answer door without person()'], ['scripts/test-vault-paste.mjs', 'MUTANT the login door without its two-step-name check'], ['scripts/test-vault-paste.mjs', 'MUTANT the two-step door through agentAdd']] },   // + lane totp-request-card
  // lane vault-entry-description: an agent's PROPOSAL of an entry's new name / description — the owner's Allow writes the words its card
  // SHOWS (the item's own lines), the owner's Deny keeps them; it waits for the owner (a late answer counts), a lock withdraws it
  { id: 'vault-words-ask', surface: 'an agent\'s proposal of a vault entry\'s new name / description (lane vault-entry-description) — "<conversation> wants to rename «old» to «new» / change the description of «old»" over the old → new words and the entry\'s reference, Allow / Deny in For you, the For-you window and the Vault window\'s band; words, never a value',
    doors: [['C', 'src/lib/user-todos-actions.js', /^\/api\/vault\/words-asks\/.*\/answer$/], ['S', 'src/routes/vault.js', /^\/api\/vault\/words-asks\/:id\/answer$/], ['A', 'src/server/vault-paste-door.js', /^vault-words-ask$/]],
    a: [pin('src/server/vault-paste-door.js', /action: \{ type: 'vault-words-ask', askId: proposalId, entry: String\(entry\), ref: String\(ref \|\| ''\), conv, scope \},/, 'THE ITEM IS THE PROPOSAL: the entry is the action\'s own field and the words ride the item\'s own lines (P.wordsCardOf) — the Allow writes what the card shows (P.proposalOfItem)'), pin('src/server/vault-paste-door.js', /const to = P\.proposalOfItem\(it\)\.to;/, 'the words written are read back from the item the owner answered')],
    b: [pin('src/server/vault-paste-door.js', /if \(!it \|\| it\.status !== 'open' \|\| !it\.action \|\| it\.action\.type !== P\.WORDS_TYPE \|\| it\.action\.askId !== id\) \{ wforget\(w\); return named\('ask_settled'\); \}/, 'the belt: the item still open, still this proposal\'s — else ask_settled, nothing written'), pin('src/server/vault-paste-door.js', /if \(!wordsNow\(w\.entry\)\) \{ wsettle\(w, 'gone'\); return named\('entry_unknown'\); \}/, 'the entry still there and still a kind with words')],
    c: [pin('src/routes/vault.js', /app\.post\('\/api\/vault\/words-asks\/:id\/answer', person\(/, 'a person on this page only — any bearer refused (an agent never allows its own proposal)'), pin('src/foryou-actions.js', /\{ type: 'vault-words-ask', identity: 'askId',/, 'one item per proposal'), pin('src/user-todos.js', /if \(hit && hit\.action\) throw/, 'an agent cannot resolve it')],
    d: [pin('src/vault-paste.js', /return refuse\('note_lines'\);/, 'one paragraph — a line break in the description is refused at the door (the card never shows a line the owner did not read as one)'), pin('src/vault-paste.js', /if \(HC\.hiddenCharsOf\(t, \{ max: 1 \}\)\.length\) return refuse\('hidden_chars'\);/, 'a hidden or direction character in the description is refused by name'), pin('src/vault-paste.js', /if \(secretShaped\(f\)\) return refuse\('note_secret'\);/, 'a token\'s shape in it is refused — a description never carries the value')],
    gate: [['scripts/test-vault-entry-words.mjs', 'answered again ⇒ 409 ask_settled'], ['scripts/test-vault-entry-words.mjs', 'the answer door with a session bearer']] },
  // lane vault-job-approval (design-vault-service-secret L1b): a Background job's use of a stored secret — the owner's 允许 adds the
  // job the card NAMES to the row of every entry the card NAMES (the item's own action fields — stage L3's F1: ONE card a job, its
  // entries e0…e7, its revision); 拒绝 refuses that job
  { id: 'vault-job-ask', surface: 'a Background job\'s use of stored secrets (lane vault-job-approval; stage L3\'s F1 — ONE card a job) — "Background job «name» asks to use «secret», «secret» — set up by <conversation>" over the job and its kind, every entry it waits for (what is new marked) and the ones that stand (since when), the fds it reads, the program\'s and the script\'s real paths, the folder, the command, the destination unknown; 允许 (验证是你, once a card) / 拒绝 in For you and the For-you window; names, never a value, never an internal id',
    doors: [['C', 'src/lib/user-todos-actions.js', /^\/api\/vault\/job\/asks\//], ['S', 'src/routes/vault.js', /^\/api\/vault\/job\/asks\/:askId$/], ['A', 'src/server/vault-job-door.js', /^vault-job-ask$/]],
    a: [pin('src/server/vault-job-door.js', /action: \{ type: 'vault-job-ask', \.\.\.fieldsOf\(\{ askId, jobId, conv, rev: 1, ids \}\) \},/, 'THE ITEM IS THE ASK: the job, the conversation, the card\'s revision and its entries (e0…e7) are the action\'s own fields (re-read from the store — index) — the 允许 writes exactly that job × those entries × conversation'), pin('src/server/vault-job-door.js', /const next = VJ\.memberWith\(row0, convOf\(q\), q\.jobId, \{ keep: /, 'the write is the card\'s own job into each of the card\'s own entries\' rows (memberWith keeps every other member and exception), for the conversation that owns the job at the press (its id may have changed while the card stood)'), pin('src/server/vault-job-door.js', /if \(Number\(rev\) !== q\.rev && !\(q\.legacy && rev == null\)\) return named\('job_card_changed', \{ rev: q\.rev \}\);/, 'a press carrying the card\'s EARLIER set (its revision) is refused — nothing written: no one approves a secret they did not see')],
    b: [pin('src/server/vault-job-door.js', /if \(!it \|\| it\.status !== 'open' \|\| !it\.action \|\| it\.action\.type !== VJ\.ASK_TYPE \|\| it\.action\.askId !== id\) \{ forget\(q\); return named\('ask_settled'\); \}/, 'the belt: the item still open, still this card\'s — else ask_settled, nothing written'), pin('src/server/vault-job-door.js', /if \(!job\) return over\('ask_over'\);/, 'the job still exists — a removed job answers ask_over, nothing written'), pin('src/server/vault-job-door.js', /for \(const e of q\.entries\) if \(!entryOf\(\{ store: 'secrets', field: 'secret', entry: refOf\(q\.jobId, e\)\.entry \}\)\) return over\('entry_unknown'\);/, 'every entry is still in the vault at the press — a deleted entry\'s id is never approved'), pin('src/server/vault-job-door.js', /if \(reauthed !== true\) return named\('reveal_needs_password'\);/, '允许 needs this page\'s 验证是你 — a program will hold the value')],
    c: [pin('src/routes/vault.js', /app\.post\('\/api\/vault\/job\/asks\/:askId', person\(/, 'a person on this page only — any bearer refused human_only (an agent never allows its own job)'), pin('src/foryou-actions.js', /\{ type: 'vault-job-ask', identity: 'askId',/, 'one item per card'), pin('src/user-todos.js', /if \(hit && hit\.action\) throw/, 'an agent cannot resolve it')],
    d: [pin('src/vault-job.js', /const cardWhole = \(s\) => HC\.revealHidden\(String\(s == null \? '' : s\)\)\.replace\(/, 'every string on the card (the agent\'s job name, a path, the command) shows a reordering / invisible character as ⟦U+XXXX⟧ through the ONE door, a line break as a space; a name is cut at 400 with its mark, the command and the paths stand whole or the job is refused (row B-60d4)'), pin('src/server/vault-job-door.js', /return seen\.hid \? \{ \.\.\.facts, hidden: seen\.hid \} : facts;/, 'each word of the command is masked by itself (what follows a value stands), and the characters the masks cover are said by number'), pin('src/server/vault-job-door.js', /if \(showsLess\(q\)\) return named\('card_not_whole'\);/, 'an 允许 of a card that shows less than it allows (one an earlier version filed) is refused by name until it is drawn again')],
    gate: [['scripts/test-vault-job.mjs', 'answered again ⇒ ask_settled'], ['scripts/test-vault-routes.mjs', 'answer route without person(): a session bearer']] },
  // design q-046 (lane automation-keys-core): an automation call of a conversation with no grant for the key, HELD while its card is up
  { id: 'automation-ask', surface: 'a held automation call — "<conversation> wants to use the automation key <name> (<verb>)" (Allow once / Always for this conversation / Deny in For you; one card per key × conversation)',
    doors: [['C', 'src/lib/user-todos-actions.js', /^\/api\/automation\/asks\//], ['S', 'src/routes/automation.js', /^\/api\/automation\/asks\/:askId$/], ['A', 'src/server/automation-engine.js', /^automation-ask$/]],
    a: [pin('src/server/automation-engine.js', /text: `\$\{who\} wants to use the automation key "\$\{key\.name\}" \(\$\{verbWord\}\)`,/, 'the card\'s words ARE the held call: the asking conversation, the key, the verb (the closed table) — an answer lets only that key go for that conversation')],
    b: [pin('src/server/automation-engine.js', /if \(!q \|\| q\.todoId !== it\.id\) return;\s*settle\(q, by === 'expired' \? 'expired' : 'denied'/, 'the item and the ask are ONE state: the card leaving open by any other door settles the held call as not allowed'), pin('src/server/automation-engine.js', /if \(now\(\) - q\.askedAt >= A\.ASK_TTL_MS\) \{ settle\(q, 'expired'/, 'an answer within 60 s, once')],
    c: [pin('src/routes/automation.js', /const v = personVerdict\(req\);\s*if \(!v\.ok\) return answer\(res, v\);/, 'a person on this page only — any bearer refused human_only (an agent never answers, never writes a grant)'), pin('src/foryou-actions.js', /\{ type: 'automation-ask', identity: 'askId',/, 'one item per ask'), pin('src/lib/user-todos-panel.js', /exitBtn\.classList\.contains\('ut-exit-allow'\)/, 'Allow once / Always are armed like every Allow')],
    d: [decl('the card names the hub\'s OWN facts — the key\'s name (the owner\'s words in the Vault window), the asking conversation\'s name (the session list\'s), the verb (a closed-table id) — never text an agent wrote to be read and approved')],
    gate: [['scripts/test-automation-keys.mjs', 'Always ⇒ both waiting calls run'], ['scripts/test-automation-keys.mjs', 'the card closed by another door']] },
  { id: 'pool-cross-provider', surface: 'a pool\'s move to ANOTHER provider — "Moving "<title>" to <member> (<provider>) needs your OK — it restarts the conversation and its model becomes <id>" (Allow once / Always for this pool / Deny in For you; one card per pool × conversation × member; lane pool-provider-aware, q-053 P0b) — AND its second producer, the FALLBACK item (B-d578 F2: «<n> conversations of Pool "<pool>" wait at every member\'s wall: move them to <provider>?», ONE item a pool × provider, `fallback: true`, its count drawn again; Allow once / Always — to any fallback this pool lists / Deny)',
    doors: [['C', 'src/lib/user-todos-actions.js', /^\/api\/accounts\/pool-cross\/asks\//], ['S', 'src/server/account-usage-routes.js', /^\/api\/accounts\/pool-cross\/asks\/:askId$/], ['A', 'src/server/usage-pool-engine.js', /^pool-cross-provider$/]],
    a: [pin('src/server/usage-pool-engine.js', /action: \{ type: 'pool-cross-provider', askId, poolId, memberId: xo\.id \}/, 'the card names the ONE member it offers (and its pool); its words are the offer — the conversation, the member, its provider, the re-resolved model'), pin('src/server/usage-pool-engine.js', /action: \{ type: 'pool-cross-provider', askId: q\.askId, poolId: q\.poolId, memberId: q\.pv, fallback: true \}/, 'the FALLBACK item names its pool and the ONE provider it offers; its words count the conversations that wait')],
    b: [pin('src/server/usage-pool-engine.js', /if \(!d\.cross \|\| d\.to !== memberId\) return \{ moved: false/, 'an answer RE-JUDGES the conversation under allow before anything moves — only onto the member the card offered; gone / own provider again / no page to restart it ⇒ nothing moves, said by name'), pin('src/server/usage-pool-engine.js', /const j2 = fallbackJudge\(e\.poolId, e\.sid, e\.to, Date\.now\(\), e\.by\);/, 'the FALLBACK item\'s answer queues each waiting conversation as a person\'s press; each move is re-judged, and judged AGAIN after its record landed')],
    c: [pin('src/server/account-usage-routes.js', /app\.post\('\/api\/accounts\/pool-cross\/asks\/:askId', \(req, res\) => \{\s*try \{\s*const who = require\('\.\.\/routes\/vault\.js'\)\.personVerdict\(req\);[^\n]*\n\s*if \(!who\.ok\) return res\.status\(who\.status \|\| 403\)/, 'a person only — the tree\'s one verdict of a person (any bearer, another site) refused'), pin('src/foryou-actions.js', /\{ type: 'pool-cross-provider', identity: 'askId',/, 'one item per ask'), pin('src/lib/user-todos-panel.js', /exitBtn\.classList\.contains\('ut-exit-allow'\)/, 'Allow once / Always are armed like every Allow')],
    d: [decl('the card names the hub\'s OWN facts — the members\' and providers\' names (the owner\'s Accounts table), the conversation\'s name (the session list\'s), a model id from the provider\'s own list — never text an agent wrote')],
    gate: [['scripts/test-pool-auto-members.mjs', 'Allow once ⇒ the COLD move'], ['scripts/test-pool-auto-members.mjs', 'Deny ⇒ nothing moves']] },
  // B-4373 step 2 (主开发 r13912 / r13915, lane bl-accounts): a MEMBER-BOUND pool's conversation met its limit — the move it offers, asked each time
  { id: 'pool-bound-move', surface: 'a MEMBER-BOUND pool\'s conversation met its limit — «A conversation of Pool "<pool>" reached its limit on <from>. Move it to <to>?» (Allow once / Always for this pool / Deny in For you; ONE card a conversation; a Deny holds until the limit lifts; B-4373 step 2)',
    doors: [['S', 'src/server/account-usage-routes.js', /^\/api\/accounts\/pool-bound\/asks\/:askId$/], ['A', 'src/server/usage-pool-engine.js', /^pool-bound-move$/]],
    a: [pin('src/server/usage-pool-engine.js', /action: \{ type: 'pool-bound-move', askId, poolId: b\.pid \}/, 'the card names its pool; the move it offers (the conversation, the account it leaves, the account it lands on) is held in the ask by its id, and the card\'s words are filled from that same record')],
    b: [pin('src/server/account-usage-routes.js', /try \{ r = await J\.move\(\{ backend: a\.backend, id: a\.conv, to: a\.to, by: \{ kind: 'human', personPage: true/, 'an answer\'s move is the MOVER\'s own judge at that moment: the conversation idle and its program proven ended, the account it lands on signed in, its files whole — any of them not so ⇒ nothing moves, said by name')],
    c: [pin('src/server/account-usage-routes.js', /app\.post\('\/api\/accounts\/pool-bound\/asks\/:askId', async \(req, res\) => \{\s*try \{\s*const who = require\('\.\.\/routes\/vault\.js'\)\.personVerdict\(req\);/, 'a person only — the tree\'s one verdict of a person (any bearer, another site) refused'), pin('src/foryou-actions.js', /\{ type: 'pool-bound-move', identity: 'askId',/, 'one item per ask'), pin('src/lib/user-todos-panel.js', /exitBtn\.classList\.contains\('ut-exit-allow'\)/, 'Allow once / Always are armed like every Allow')],
    d: [decl('the card names the hub\'s OWN facts — the pool\'s and the accounts\' names (the owner\'s Accounts table) — never text an agent wrote')],
    gate: [['scripts/test-pool-auto-bound.mjs', 'bound card: Allow once ⇒ a person moves it'], ['scripts/test-pool-auto-bound.mjs', 'bound card: Deny ⇒ nothing moves']] },
  // row B-44c1 (lane bl-accounts, 主开发 r18553): a plugin has a new version
  { id: 'plugin-news', surface: 'a plugin has a new version — its For-you item carries two presses: «See what changed…» opens the Update dialog (nothing is installed by it), «Skip this version»',
    doors: [['A', 'src/server/plugin-for-you.js', /^plugin-news$/]],
    a: [pin('src/lib/plugin-news-ui.js', /body: JSON\.stringify\(\{ key: String\(action\.key \|\| ''\) \}\)/, 'a skip names the version its item showed')],
    b: [pin('src/server/plugin-news.js', /!\(f && f\.key === key\)\)\) return 'gone';/, 'something else found since ⇒ nothing is skipped, said by name')],
    c: [pin('src/server/plugin-loader.js', /const personOnly = \(req, res\) => \{ const why = ownerPageWhy\(req\);/, 'the owner\'s page alone: any bearer, another site refused'), pin('src/foryou-actions.js', /\{ type: 'plugin-news', identity: 'pluginId',/, 'one item a plugin')],
    d: [pin('src/server/plugin-for-you.js', /const params = \{ name: String\(name \|\| id\)\.slice\(0, 60\), version: String\(version\) \}/, 'the item names the plugin and two version numbers; no word of its notes stands in it')],
    gate: [['scripts/test-plugin-news.mjs', 'E a new version is said once'], ['scripts/test-plugin-news.mjs', 'D a page that still shows the older version skips nothing']] },
  // B-ca30 unit 2 (主开发 r9427 fork (a), r9429, lane bl-accounts): the terminal notice press
  { id: 'pool-terminal-move', surface: 'a TERMINAL conversation that keeps billing paid overage (no page has it open) — its For-you notice carries ONE press, «Move now…»: the confirm (the hub plan) says first, the hub judges it again, the PRESSING page restarts it in its own terminal window (B-ca30 unit 2)',
    doors: [['A', 'src/server/usage-pool-engine.js', /^pool-terminal-move$/]],
    a: [pin('src/lib/pool-terminal-move-dialog.js', /body: JSON\.stringify\(\{ key, expectTo: p\.to, expectPays: /, 'the press names the conversation, the ONE target its confirm showed and the money it said')],
    b: [pin('src/server/usage-pool-engine.js', /if \(expectTo !== p\.to\) return \{ \.\.\.p, ok: false, code: 'target-changed', status: 409 \};/, 'the press RE-JUDGES the plan: ended, moved, stopped billing, no target, in flight, or another target than the one shown ⇒ nothing ended, said by name')],
    c: [pin('src/server/account-usage-routes.js', /app\.post\('\/api\/accounts\/pool-terminal\/move', \(req, res\) => \{\s*try \{\s*const who = require\('\.\.\/routes\/vault\.js'\)\.personVerdict\(req\);/, 'a person only — the tree\'s one verdict of a person (any bearer, another site) refused'), pin('src/foryou-actions.js', /\{ type: 'pool-terminal-move', identity: null,/, 'one item per conversation episode (its itemKey)')],
    d: [decl('the confirm names the hub\'s OWN facts — the members\' names (the owner\'s Accounts table) and the conversation\'s name (the session list\'s) — never text an agent wrote')],
    gate: [['scripts/test-pool-never-bill-engine.mjs', 'B-ca30 unit 2 ① the press restarts it ONCE on the pressing page'], ['scripts/test-pool-never-bill-engine.mjs', 'B-ca30 unit 2 ② refused BY NAME, nothing ended and nothing counted']] },
  { id: 'browser-proposal', surface: 'the agent browser\'s proposal — "The agent says a site refused its browser" (lane engine-spi-egress L3: a backend-switch proposal is unavailable in this version — nothing to approve; a site reset\'s Approve / Reject on the chat card and in For you; lane browser-propose)',
    doors: [['A', 'src/browser-switch.js', /^browser-proposal$/], ['A', 'src/browser-passkey-store.js', /^browser-proposal$/] /* lane passkey-store-core: the passkey card (register / sign-in) rides the same action + routes (`pk-` ids) */, ['C', 'src/lib/browser-proposal-card.js', /^\/api\/browser\/proposals\//], ['C', 'src/lib/user-todos-actions.js', /^\/api\/browser\/proposals\//], ['S', 'src/routes/browser.js', /^\/api\/browser\/proposals\/:id\/(approve|reject)$/]],
    a: [pin('src/browser-switch.js', /action: \{ type: 'browser-proposal', id: String\(entry\.id\), shown: p\.digest \}/, 'the item\'s Approve names the proposal AND the digest of the card it shows; its words are the card\'s lines (proposalLines)'), pin('src/lib/browser-proposal-card.js', /body: JSON\.stringify\(\{ shown: b\.digest \}\)/, 'the chat card\'s Approve sends the digest of the card it was pressed on')],
    b: [pin('src/browser-switch.js', /if \(shown !== p\.digest\) return refuse\('proposal_changed'/, 'the proposal as it stands must BE the card pressed, else proposal_changed and nothing runs'), pin('src/routes/browser.js', /if \(!shown\) return res\.status\(400\)\.json\(\{ error: 'an Approve names the card it was pressed on \(`shown`\)', code: 'shown_required' \}\)/, 'an Approve naming no card is refused')],
    c: [pin('src/foryou-actions.js', /\{ type: 'browser-proposal', identity: 'id',/, 'a producer\'s item merges only with the same proposal id'), pin('src/browser-switch.js', /if \(human && by !== 'user'\) return refuse\('agent_forbidden'/, 'no actor but the user moves it (PURE)'), pin('src/routes/browser.js', /refuseAgentBearer\(req, res, PROPOSAL_IS_USERS\)/, 'every proposal route refuses an agent\'s bearer'), pin('src/lib/user-todos-panel.js', /if \(propBtn\.dataset\.answer === 'approve'\) \{[\s\S]{0,120}const pv = pressVerdict\(/, 'an Approve that moved under the pointer does not count (V1)'), pin('src/lib/browser-proposal-card.js', /if \(!approveArmed\(approve\)\) return; approve\.disabled = true;/, 'the CHAT card\'s Approve too: a press within ARM_MS of it appearing / moving / changing its words does not count (lane browser-propose verify r1; gate test-browser-propose-chrome ④b)')],
    d: [pin('src/browser-switch.js', /url: proposalUrlOf\(c\.url\)/, 'the URL shown and reopened is the parsed one — ASCII by construction'), pin('src/server/browser-keeper.js', /const drawn = \(s\) => String\(s == null \? '' : s\)\.replace\(HC\.HIDDEN_RE, ''\);/, 'the agent\'s words on the card carry no hidden / reordering character (THE one set)')],
    gate: [['scripts/test-browser-propose.mjs', 'CONTROL c1'], ['scripts/test-browser-propose.mjs', 'CONTROL c6'], ['scripts/test-browser-propose.mjs', 'the card draws no character that is not drawn']] },
  // lane browser-surfaces: a browser KERNEL's prompt only the owner can answer — its For-you card (Approve / Reject), the live view's bar
  // lane browser-login: a person signed in by hand in the agent browser (a live-view takeover) — the owner's save-login card (Save / Not now)
  { id: 'save-login', surface: 'a person\'s own sign-in in the agent browser + human-only pending promotion in the Vault window / For you (lane browser-login, r22) — Save / Update on a takeover sign-in card or Confirm / Discard on an agent-generated pending password («只有人能转正»)',
    doors: [['A', 'src/server/browser-logins.js', /^save-login$/], ['C', 'src/lib/vault-login-row.js', /^\/api\/vault\/web-logins\/confirm$/], ['S', 'src/routes/vault.js', /^\/api\/vault\/web-logins\/confirm$/]],
    a: [pin('src/server/browser-logins.js', /action: \{ type: 'save-login', id, shown: c\.shown, update: !!existing \}/, 'the item names the ONE card and the digest of what it shows (save vs update)'), pin('src/lib/vault-login-row.js', /post\('\/api\/vault\/web-logins\/confirm', \{ name: entry\.name/, 'the Vault window\'s Confirm names the entry and its rev')],
    b: [pin('src/server/browser-logins.js', /if \(str\(shown\) !== c\.shown\) return named\('card_changed'/, 'the card as it stands must BE the card pressed, else card_changed and nothing is saved'), pin('src/server/browser-logins.js', /if \(rev !== undefined && rev !== null && Number\(rev\) !== o\.rec\.rev\)/, 'a stale Vault row rev ⇒ card_changed, nothing promoted'), pin('src/routes/browser.js', /router\.post\('\/api\/browser\/logins\/cards\/:id\/:verb'[\s\S]{0,900}code: 'shown_required'/, 'an answer naming no card is refused')],
    c: [pin('src/routes/browser.js', /refuseAgentBearer\(req, res, SAVE_LOGIN_IS_USERS\)/, 'the card route refuses an agent\'s bearer — saving a person\'s login is the person\'s act'), pin('src/routes/vault.js', /app\.post\('\/api\/vault\/web-logins\/confirm', noStoreL\(person\(/, 'the Vault confirm route is behind person() — agent bearers refused 403 human_only')],
    d: [pin('src/server/browser-logins.js', /username: str\(username\)\.replace\(\/\[\\u0000-\\u001f\\u007f\]\/g, ' '\)\.slice\(0, 120\)/, 'the page\'s user name on the card is clipped, control characters out (it already passed userOf: no white space, no #); the row escapes it')],
    gate: [['scripts/test-browser-login.mjs', 'a card answered with another digest'], ['scripts/test-browser-login.mjs', 'route refuses an agent']] },
  { id: 'browser-surface', surface: 'a browser kernel\'s prompt only the owner can answer (lane browser-surfaces) — "A page in the agent browser asks you (<site>): <the kind\'s title>" in For you: Approve presses its ONE answer that needs no typing, Reject its refusal (a sign-in / a value is answered in the live view\'s bar)',
    doors: [['A', 'src/server/browser-dialogs.js', /^browser-surface$/]],
    a: [pin('src/server/browser-dialogs.js', /action: \{ type: 'browser-surface', id: rec\.id, shown: SF\(\)\.digestOf\(rec\)/, 'the item names the ONE surface and the digest of the card it shows; its words are the kind\'s title + the site')],
    b: [pin('src/server/browser-dialogs.js', /if \(shown !== null && shown !== undefined && String\(shown\) !== SF\(\)\.digestOf\(rec\)\) return \{ ok: false, code: 'surface_changed'/, 'the surface as it stands must BE the card pressed, else surface_changed and nothing is answered'), pin('src/routes/browser.js', /if \(!shown\) return res\.status\(400\)\.json\(\{ error: 'an answer names the card it was pressed on \(`shown`\)', code: 'shown_required' \}\)/, 'an answer naming no card is refused')],
    c: [pin('src/routes/browser.js', /refuseAgentBearer\(req, res, SURFACE_IS_USERS\)/, 'the card route refuses an agent\'s bearer'), pin('src/browser-surfaces.js', /if \(by === 'agent' && !agentMay\(block, a\)\) return \{ ok: false, code: 'surface_owner_only'/, 'the agent\'s own door (`vibespace-browser answer`) refuses the owner\'s answers by name (PURE)')],
    d: [pin('src/browser-surfaces.js', /const textOf = \(pt, v, max\) =>/, 'every page string on the card went through the page-text rule (src/browser-stuck.js pageText, handed in) when the block was made')],
    gate: [['scripts/test-browser-surfaces.mjs', 'an agent token ⇒ 403 agent_forbidden; a card that is not the prompt as it stands'], ['scripts/test-browser-surfaces.mjs', 'a card answered with a digest that is not the prompt as it stands']] },
  { id: 'browser-takeover', surface: 'a takeover request (lane browser-takeover-queue) — "The agent asks you: <words>" in the Agent browser window\'s «Waiting for you» (Take over / Done / Reply, or Hand back while you drive) and the SAME For-you item: Done hands a taken browser back (the explicit handback) or resolves a waiting request, and tells the agent',
    doors: [['S', 'src/routes/browser.js', /^\/api\/browser\/takeovers\/:id\/done$/], ['C', 'src/lib/browser-takeover-queue.js', /^\/api\/browser\/takeovers/], ['A', 'src/browser-takeover-request.js', /^browser-takeover$/]],
    a: [pin('src/lib/browser-takeover-queue.js', /fetchJson\(`\/api\/browser\/takeovers\/\$\{encodeURIComponent\(req\.id\)\}\/done`/, 'Done names the request the row draws (its id — the row IS the record, from the app\'s one copy)'), pin('src/routes/browser.js', /const rec = k\.takeoverRequest\(id\);/, 'the route acts on the keeper\'s record by that id, never on words the client sent')],
    b: [pin('src/routes/browser.js', /if \(!TQ\.isOpen\(rec\)\) return res\.status\(409\)\.json\(\{ error: `that request is already \$\{rec\.state\}`, code: 'closed'/, 'a request already resolved is refused closed — nothing is handed back or told twice'), pin('src/routes/browser.js', /if \(rec\.state === 'taken' && k\.inputStateFor\(rec\.browserKey, rec\.profileId\)\.input === 'user'\) \{/, 'a TAKEN request is handed back only while the person still drives it (the keeper\'s input side, asked at the press)')],
    c: [pin('src/routes/browser.js', /refuseAgentBearer\(req, res, TAKEOVERS_ARE_USERS\)/, 'an agent\'s bearer never reads the queue or presses Done (it withdraws its own request with ask-human --withdraw)'), pin('src/foryou-actions.js', /\{ type: 'browser-takeover', identity: 'requestId',/, 'the For-you item merges only with a filing of the same request'), pin('src/server/browser-keeper.js', /function moveRequest\(rec, how, \{ viewerId = null, cause = null, pressed = null \} = \{\}\) \{/, 'the keeper is the ONE writer of the record (PURE transition) — every door moves it there')],
    d: [pin('src/browser-takeover-request.js', /\.replace\(HC\.HIDDEN_RE, ''\)\.trim\(\);/, 'the agent\'s words are one line of ≤ 300 code points with no hidden / reordering character (THE one set), drawn through textContent')],
    gate: [['scripts/test-browser-takeover-request.mjs', 'CONTROL: a Done on a request already done is refused closed'], ['scripts/test-browser-takeover-request.mjs', 'words lose a reordering character']] },
  { id: 'window-fill', surface: 'an agent\'s ask to type into a shared app window from the vault (row B-47aa U1, bl-browser-b) — the fill panel on that window\'s live view: «Type into the focused box» types ONE row\'s vault value by the person\'s own press; Done (or closing it) ends the fill and tells the agent how many rows were typed, never which',
    doors: [['A', 'src/server/window-fill-engine.js', /^window-fill$/]],
    a: [pin('src/lib/window-fill-panel.js', /const r = await post\('\/press', \{ row: row\.id, fill: showing\(\) \}\);/, 'a press names the ONE row the panel draws (its id) and the fill it showed (主开发 r6462: another fill\'s row is never typed) — never a value'), pin('src/server/window-fill-engine.js', /const val = valueOf\(rec, row\);/, 'the value is read AT the press from the vault by the row\'s own entry — never from words the client sent')],
    b: [pin('src/window-fill.js', /if \(!isOpen\(rec\)\) return \{ ok: false, code: 'fill_done', why: 'this fill has ended' \};/, 'a press on an ended fill is refused fill_done — nothing is typed'), pin('src/server/window-fill-engine.js', /if \(typing\.has\(h\)\) return \{ ok: false, code: 'fill_busy'/, 'one typing at a time a window — a second press waits for the first')],
    c: [pin('src/routes/desktop-apps.js', /router\.post\('\/api\/desktop\/apps\/:id\/fill\/press', async \(req, res\) => \{\s*if \(pressBearer\(req\.headers\)\) return fail\(res, \{ code: 'agent_forbidden', message: PRESS_IS_USERS \}\);/, 'every bearer (an agent\'s, a job\'s, an automation\'s) is refused before a type door acts'), pin('src/foryou-actions.js', /\{ type: 'window-fill', identity: null,/, 'its For-you item is a pointer — its door opens the window; the fill\'s end closes it')],
    d: [pin('src/window-fill.js', /\.replace\(HC\.HIDDEN_RE, ''\)\.trim\(\);/, 'the agent\'s words are one line with no hidden / reordering character, drawn through textContent')],
    gate: [['scripts/test-window-fill.mjs', 'EVERY panel door refuses a bearer'], ['scripts/test-window-fill.mjs', 'a typing whose end is not known is typed ONCE']] },
  { id: 'browser-grant', surface: 'an ask that names a GRANT (lane controls-that-lie, naive study round 4 R1) — "<agent>: Share <profile> with me" + «Let this conversation use <profile>» in For you (the tray, the For-you window): one press adds the asking conversation to the profile\'s «Who can use it», then answers the agent',
    doors: [['A', 'src/ask-grant.js', /^browser-grant$/]],
    a: [pin('src/lib/user-todos-actions.js', /const pid = String\(rec\.action\.profileId \|\| ''\), label = String\(rec\.action\.label \|\| pid\);/, 'the press grants the profile the item names — its id and label from the SAME action the button draws (user-todos-row grantAskOf)'), pin('src/lib/user-todos-row.js', /t\('Let this conversation use \{label\}', \{ label: g\.label \}\)/, 'the button\'s words name that action\'s label')],
    b: [pin('src/lib/user-todos-actions.js', /body: JSON\.stringify\(\{ asked: sid, \.\.\.saidWith\(rec, 'grant', alone\) \}\)/, 'the press names the window that asked and the place its card drew, and sends no list of its own: nothing it read can have changed meanwhile'), pin('src/server/browser-keeper.js', /const row = B\.rowWithEntry\(p, w\.to, ck\), waits = waitsFor\(p, browserKey\)/, 'the keeper adds that one line to the list as it stands at the press; a place that is another by then is refused by name')],
    c: [pin('src/agent-routes/status.js', /const tg = AG\.browserGrantTarget\(\(k\.list\(\) \|\| \{\}\)\.profiles, g\.ref\);/, 'the action is built by the route from the keeper\'s own list — an agent names a profile, never writes an action'), pin('src/foryou-actions.js', /\{ type: 'browser-grant', identity: 'profileId',/, 'an item merges only with a filing that names the same profile'), pin('src/routes/browser-trace.js', /if \(\(patch\.use !== undefined \|\| patch\.asked !== undefined\) && isAgentBearer\(req\)\) return res\.status\(403\)/, 'an agent\'s bearer never writes «Who can use it»')],
    d: [decl('the label is the keeper\'s own (a profile\'s cleaned label, never the agent\'s words), drawn through escHtml / textContent; the profile id is the keeper\'s')],
    gate: [['scripts/test-user-todos-layout.mjs', 'CONTROL: the pre-fix row offers «Granted access» as a bare button and no grant'], ['scripts/test-user-todos-layout.mjs', 'a re-file naming ANOTHER profile is its own item'], ['scripts/test-inbox-reply-ui.mjs', '«Who can use it» of Lark now lists THIS conversation']] },
  { id: 'setting-change', surface: 'an ask that PROPOSES one change of one setting (lane setting-doors pick 2, 主开发\'s GO 2026-11-15 with seven amendments) — `vibespace-ask "…" --propose <row>=<value> [--until …]`: ONE box in For you (the tray, the phone\'s sheet, the chat\'s card and strip, the For-you window) with the row, its value now, the proposal and its moment, and ONE button naming them; one press changes the row (a raise always with its moment, the hold on disk first) and answers the agent',
    doors: [['A', 'src/ask-setting.js', /^setting-change$/]],
    a: [pin('src/lib/user-todos-actions.js', /const body = \{ key, value: card\.value, shown: showed, /, 'the press posts the change the item carries — its key and value from the SAME card the button draws (settingCardOf over the item\'s action), never re-typed'), pin('src/lib/user-todos-row.js', /const words = at != null \? \(raise \? t\('Raise to \{value\} until \{time\}', p\) : t\('Lower to \{value\} until \{time\}', p\)\)/, 'the button\'s words name that value and its moment')],
    b: [pin('src/server/setting-holds.js', /if \(NUM\(Number\(shown\)\) == null \|\| Number\(shown\) !== present\) return \{ ok: false, status: 409, code: 'moved', present, /, 'the press carries the value the card SHOWED as now; a row that moved since is refused 409 moved with the present value (the card redraws, nothing is pressed again)'), pin('src/server/setting-holds.js', /const v = AS\.pressVerdict\(\{ type: AS\.TYPE, key, value, untilRel, untilAt \}, \{ present, now: now\(\), lasting: prior \? AS\.lastingOf\(key, prior\) : undefined \}\);/, 'the hub judges the press again at the press: a raise with no moment, a passed clock moment, a bound out of 5 min – 48 h, a lasting value above a live hold\'s «before» (law A) are no press'), pin('src/server/setting-holds.js', /if \(holds\[key\] && !stands\(key, rawOf\(readSettings\(\) \|\| \{\}, key\)\)\) endChangedByHand\(key, said\(rawOf\(readSettings\(\) \|\| \{\}, key\)\), 'a press'\);/, 'a hold the owner moved by hand is no hold (law B — read on the RAW stored value, B-0a33 cure 2): the press takes the row\'s value now as its «before»')],
    c: [pin('src/agent-routes/status.js', /const v = AS\.askVerdict\(\{ propose: add\.propose, until: add\.until \}, /, 'the action is built by the route from the schema\'s rows marked proposable and the hub\'s own reading — an agent names a row and a value, never writes an action'), pin('src/foryou-actions.js', /\{ type: 'setting-change', identity: 'key',/, 'an item merges only with a filing for the same row'), pin('src/routes/setting-holds.js', /const w = why\(req\); if \(w\) return refuse\(res, w\);/, 'the press and «End now» are the owner\'s page only (write-origin ownerPageWhy — a bearer or a request with no mark of the page is refused, nothing written)')],
    d: [decl('the row\'s label is the schema\'s, the values are numbers from the action and the page\'s live settings store, the moment is spelled on the owner\'s clock — all drawn through escHtml / textContent; the agent\'s words are the question only')],
    gate: [['scripts/test-setting-holds.mjs', 'amendment 3: ONE act'], ['scripts/test-setting-holds.mjs', 'a value that MOVED since the card drew it'], ['scripts/test-setting-holds.mjs', 'a request with no mark of the page are refused by name']] },
  { id: 'end-proposal', surface: 'an agent\'s PROPOSAL to end conversations (lane login-request-card, majordomo piece 3b — the owner\'s addition 2026-11-16: an agent that may NOT end a conversation proposes the end) — `vibespace-api conversations propose <target>[,<target>…] --why "…"`: ONE card per proposer in For you (the tray, the chat\'s needs card, the For-you window), a row per conversation from conversations.list\'s builder; the person ticks rows and presses «Terminate selected» (the person\'s own Terminate) or «Keep all»; its second kind (piece 7\'s propose-wake: a wake grant for jobs, ONE card per proposer, a row per job) — «Allow the ticked ones» writes through piece 7\'s person door, «Keep all as they are» writes nothing',
    doors: [['A', 'src/server/end-proposals.js', /^end-proposal$/], ['C', 'src/lib/user-todos-actions.js', /^\/api\/end-proposals\//], ['S', 'src/routes/end-proposals.js', /^\/api\/end-proposals\/:id\/answer$/]],   // stale-pins: kept — the route file's PATH, read by this suite — a comment of end-proposals.js once named it; not a pin of that file's text
    a: [pin('src/server/end-proposals.js', /const it = userTodos\.get\(id\);/, 'the press reads THE item the card drew — its rows as the card drew them (card.rows), never a re-typed list'), pin('src/lib/user-todos-actions.js', /body: JSON\.stringify\(grant \? \{ drawn, grant \} : \{ drawn, terminate, wakeTicks \}\)/, 'the press sends only what the person ticked on that card — the keys to end and the job ticks (an end card), or the job ids left ticked (a wake card)')],
    b: [pin('src/server/end-proposals.js', /const pv = EP\.pressVerdict\(d, nowRow\);/, 'each ticked row is judged AGAIN at the press against the list builder\'s row NOW: one that started something since the drawing is not ended (drawn again, unticked); one that ended meanwhile is said')],
    c: [pin('src/server/end-proposals.js', /if \(!\(v && v\.ok\)\) \{ unseen\.push\(target\); continue; \}/, 'a proposal names only conversations the key reaches (the ONE reach rule) — outside it is refused by name, nothing filed'), pin('src/routes/end-proposals.js', /const who = personVerdict\(req\);/, 'the press is the person\'s on this instance\'s own page only (THE person verdict, routes/vault.js — a decision row\'s one verdict) — a bearer or a request with no mark of the page is refused, nothing ended or written'), pin('src/server/end-proposals.js', /const personBy = \(by\) => \(by && by\.kind === 'human' \? \{ kind: 'person', by: 'person' \} : null\);/, 'only the person\'s press reaches piece 7\'s grant writer as the person — anything else arrives as nobody and is refused there by name')],   // stale-pins: kept — the route file's PATH, read by this suite — a comment of end-proposals.js once named it; not a pin of that file's text
    d: [decl('every word on the card is escaped (escHtml / textContent): the why, each name; the reasons are the PURE module\'s fixed words through t()')],
    gate: [['scripts/test-end-proposal.mjs', 'A ROW THAT TURNED BUSY BETWEEN DRAWING AND PRESS IS NOT ENDED'], ['scripts/test-end-proposal.mjs', 'A TARGET OUTSIDE WHAT THE KEY SEES is refused BY NAME'], ['scripts/test-end-proposal.mjs', 'a BEARER (an agent, a job, a key'], ['scripts/test-end-proposal.mjs', 'THE BOUND PROPOSAL DOOR']] },
  { id: 'channel-api-proposal', surface: 'a raw-API proposal — "<agent> wants to call <account> · METHOD /path" (Approve / Run and always allow / Reject on ONE card in the chat, the Outbox, the API access dialog and For you; B-2198, lanes channel-api-core + channel-api-ui)',
    doors: [['A', 'src/channel-api-card.js', /^channel-api-proposal$/], ['C', 'src/lib/channel-api-card-view.js', /^\/api\/channels\/api\/proposals\//], ['C', 'src/lib/user-todos-actions.js', /^\/api\/channels\/api\/proposals\//], ['S', 'src/routes/channels.js', /^\/api\/channels\/api\/proposals\/:id\/(approve|reject)$/]],
    a: [pin('src/server/channel-api.js', /const fz = F\.freeze\(req\);/, 'the proposal stores the FROZEN request once (r5729: its body in its own file the record names); every card (src/channel-api-card.js cardModel) and the run read that record'), pin('src/channel-api-card.js', /action: \{ type: 'channel-api-proposal', id: String\(p\.id\), shown: p\.digest \|\| null \}/, 'the For-you Approve names the proposal AND the digest of the frozen request it shows')],
    b: [pin('src/server/channel-api.js', /const req = F\.thaw\(p\.frozen, bodyKept\);/, 'Approve re-derives the digest of the frozen bytes (r5729: the body re-read from its own file, byte for byte) and runs nothing on a mismatch'), pin('src/routes/channels.js', /if \(shown && cur && cur\.digest !== shown\) return res\.status\(409\)/, 'an Approve naming another digest than the proposal\'s is refused (proposal_changed)')],
    c: [pin('src/routes/channels.js', /const API_IS_OWNERS = /, 'every owner API route refuses an agent\'s bearer (refuseAgentBearer)'), pin('src/foryou-actions.js', /\{ type: 'channel-api-proposal', identity: 'id',/, 'a producer\'s item merges only with the same proposal id')],
    d: [decl('the method / host / path pass the PURE fence (src/channel-api.js validateRequest: a vendor host table, an ASCII path) before a proposal exists; a text body is shown with its size and sha256, a character that is not drawn as its code, its start alone said by number with the fold that holds the whole, on the card and in its For-you item (row B-46db), a body that is not text as its kind and size, never as text (r5729)')],
    gate: [['scripts/test-channel-api-cards.mjs', 'ONE For-you item (origin channels): Approve names the proposal + its digest'], ['scripts/test-channel-api-cards.mjs', 'a decision answers the For-you item WITH the outcome']] },
  // 主开发 r5809 (lane bl-proposals; the owner's yes r5735): THE CARD OF MANY — one press for the calls DRAWN (each by its id AND the
  // digest shown, the server's judge running only those), and ONE For-you pointer a card (its door opens the account's API access)
  { id: 'channel-api-card', surface: 'a card of many — "<agent> is waiting on you: <n> calls through <account>" (Approve these <n> / Deny these <n> / Allow <class> for 1 hour on the card in the chat and the API access dialog; ONE pointer item in For you — «Open the card»)',
    doors: [['A', 'src/channel-api-group.js', /^channel-api-card$/], ['S', 'src/routes/channels.js', /^\/api\/channels\/api\/cards\/approve$/]],
    a: [pin('src/channel-api-group.js', /cover: cover\.map\(\(l\) => \(\{ id: l\.id, shown: l\.shown \}\)\), coverCounts: tally\(cover\), seen: lines\.map\(\(l\) => l\.id\),/, 'the press carries each line it covers by its id AND the digest shown, and every line drawn (`seen`)')],
    b: [pin('src/channel-api-group.js', /if \(!it\.shown \|\| !p\.digest \|\| String\(it\.shown\) !== String\(p\.digest\)\) \{ out\.changed\.push\(id\); continue; \}/, 'the server\'s judge (judgeCover) runs only a line still waiting whose digest is the one shown; a line that came after the draw is not in the press, said')],
    c: [pin('src/routes/channels.js', /router\.post\('\/api\/channels\/api\/cards\/approve', async \(req, res\) => \{\s*\n\s*try \{ if \(refuseAgentBearer\(req, res, API_IS_OWNERS\)\) return; const who = personVerdict\(req\);/, 'the press is a PERSON\'s (personVerdict: no bearer, this instance\'s page)'), pin('src/foryou-actions.js', /\{ type: 'channel-api-card', identity: 'card', producer: 'src\/server\/channel-api-cards\.js',/, 'THE registry row: one producer, one identity (the card: conversation + account), one door (Open the card)')],
    d: [decl('a line\'s words are its call\'s own card words (the describer\'s, or its method, path and size); the item names a count, an account label and counts by class — no agent wrote words here to be approved')],
    gate: [['scripts/test-channel-api-cards.mjs', 'ONE pointer item a card of many'], ['scripts/test-channel-api-group.mjs', '⑤ runs ONLY the lines shown and unchanged']] },
  { id: 'permission-card', surface: 'the chat permission card — Allow / Always Allow / Deny (a main ask, a helper\'s ask, a question)',
    doors: [['W', 'src/lib/chat-renderers.js', /^permission-response$/], ['W', 'src/adapters/acp.js', /^permission-response$/], ['W', 'src/adapters/codex.js', /^permission-response$/], ['A', 'src/helper-ask.js', /^helper-ask$/], ['A', 'src/main-ask.js', /^main-ask$/]],
    a: [pin('src/server/helper-asks.js', /answerFromRecord\(recordOf\(target\.session, data\.requestId\)/, 'the input and the updates come from the SERVER\'s record of the request, never the client\'s copy (K4)'), pin('src/lib/chat-renderers.js', /requestPre\(subj\.text, 'chat-helper-ask-cmd'\)/, 'the helper card shows the WHOLE request (K1)')],
    b: [pin('src/server/helper-asks.js', /function recordOf\(session, requestId\)/, 'the pending request is looked up at the answer; a settled / unknown one refused by the ask table')],
    c: [decl('the pending request is the CLI\'s own control_request, written only by the normalizer from the CLI\'s stdout; the For-you helper item carries no Allow (navigation only); the plain words never replace the raw line (K2)')],
    d: [pin('src/lib/chat-renderers.js', /const hidden = hiddenCharsOf\(msg\.permission\.input\);/, 'hidden characters marked, a warning, a second press (K5)'), pin('src/helper-ask.js', /const HC = require\('\.\/hidden-chars\.js'\);/, 'THE one set (Z2)')],
    gate: [['scripts/test-helper-ask.mjs', 'F6 CONTROL'], ['scripts/test-agent-tool-rules.mjs', 'F4 CONTROL']] },
  { id: 'reset-credit', surface: 'the reset-credit dialog — "Use a reset credit"',
    doors: [['C', 'src/lib/reset-credit-dialog.js', /reset-credit/], ['S', 'src/routes/reset-credit.js', /reset-credit$/], ['A', 'src/server/usage-pool-engine.js', /^reset-credit$/]],
    a: [pin('src/lib/reset-credit-dialog.js', /expect: \{ resetsAtSec: p\.resetsAtSec \?\? null \}/, 'the POST names the window the dialog showed (R1)')],
    b: [pin('src/server/usage-pool-engine.js', /code: 'preview_changed'/, 'a window that reset or moved ⇒ preview_changed, nothing spent')],
    c: [decl('the pool may move and the window may reset while the dialog is open — both are what (b) re-judges; the credit is spent by a person only (agent bearer refused)')],
    d: [decl('every line is textContent from the PURE dialogModel (numbers and an account name)')],
    gate: [['scripts/test-reset-credit-ui.mjs', 'CONTROL (r1)']] },
  { id: 'dial-pair', surface: 'pairing — "Create pairing" / "Replace its pairing" / "Generate a new command" (+ keep it connected)',
    doors: [['C', 'src/lib/sidebar-mounts.js', /^\/api\/device\/dial-pair$/], ['S', 'src/server/mounts-plugins-wiring.js', /^\/api\/device\/dial-pair$/]],
    a: [pin('src/lib/dial-address-picker.js', /return r && r\.dataset\.base \? \{ base: r\.dataset\.base/, 'the POST base IS the checked row\'s base'), pin('src/dial-facts.js', /if \(offered\) return r;\s*claim = v\.base;/, 'a device\'s claim is never the default (L1)')],
    b: [pin('src/server/mounts-plugins-wiring.js', /if \(!nv\.ok\) return res\.status\(409\)/, 'the name verdict before the relay publish'), pin('src/server/mounts-plugins-wiring.js', /if \(!nv2\.ok\) return res\.status\(409\)/, '…and again right before the mint (G4)'), pin('src/server/mounts-plugins-wiring.js', /if \(pushV\.refuse\) return res\.status\(409\)/, 'a requested push to a gone / other link refused (P1)')],
    c: [pin('src/lib/sidebar-mounts.js', /const expect = existing \|\| seenReplace \? 'existing' : 'new';/, 'the tick never turns a press into a replace (P3)'), pin('src/lib/sidebar-mounts.js', /\.\.\.\(keep \? \{ keepLinkSince: keepSince \} : \{\}\)/, 'the push names the link the sheet showed (P1)')],
    d: [pin('src/dial-facts.js', /function dialBaseVerdict/, 'a base is scheme + host + port only (no credentials, path, query)'), pin('src/dial-facts.js', /function deviceIdOf/, 'a name keeps [A-Za-z0-9_-], said before Create (A2)')],
    gate: [['scripts/test-dial-facts.mjs', 'CONTROL (w)'], ['scripts/test-dial-facts.mjs', 'CONTROL (r2)'], ['scripts/test-pair-dialog-ui.mjs', 'verify-r6 P3']] },
  { id: 'install', surface: 'the desktop install dialog — "Install" (xpra / LibreOffice, as root) + 「取得 FFmpeg …」 on the line that states the need (lane machine-needs-at-pairing: the machine\'s own folder, no rights)',
    doors: [['C', 'src/lib/desktop-app-launcher.js', /^\/api\/desktop\/(install-plan|install-xpra)/], ['C', 'src/lib/ffmpeg-door.js', /^\/api\/desktop\/install(-plan)?/], ['S', 'src/routes/desktop-apps.js', /^\/api\/desktop\/install(-xpra)?$/]],
    a: [pin('src/server/desktop-access.js', /function planDigest\(plan\)/, 'the digest of the plan shown rides GET install-plan'), pin('src/lib/desktop-app-launcher.js', /planDigest: shownDigest/, 'the press names it'), pin('src/lib/ffmpeg-door.js', /planDigest: shown\.digest \|\| null/, 'the fetch names the plan it read')],
    b: [pin('src/server/desktop-access.js', /named\('plan_changed'/, 'a recomputed plan that differs ⇒ plan_changed, nothing runs (I1)'), pin('src/server/desktop-access.js', /\.\.\.\(plan\.stream \? \{ argv: plan\.argv \} : \{\}\)/, 'a STREAMED plan\'s digest covers the bytes it runs — its encoded argv (lane machine-needs-at-pairing pick 2, the reader\'s item 5; §3c holds those bytes)'), pin('src/server/desktop-access.js', /async function runStreamInstall[\s\S]{0,1400}if \(expectDigest != null && planDigest\(plan\) !== String\(expectDigest\)\)/, 'the streamed fetch judges the shown digest too (test-ffmpeg-install ⑨ drives it)')],
    c: [decl('the machine\'s facts can move between the two reads — that is what (b) judges')],
    d: [decl('the commands come from closed PURE templates (desktop-apps installPlanFor; src/ffmpeg-install.js for 「取得 FFmpeg」 — §3c holds its bytes), drawn as textContent in a <pre> / the fetch sheet')],
    gate: [['scripts/test-office-open.mjs', 'CONTROL (i1)'], ['scripts/test-ffmpeg-install.mjs', 'PLAN_CHANGED (M10)']] },
  { id: 'apps', surface: 'the apps install dialog — "Install" (an app / a .deb / a package source / a removal, as root) + an agent\'s proposal: Install… / Not now',
    doors: [['C', 'src/lib/desktop-app-launcher.js', /^\/api\/apps\/install$/], ['C', 'src/lib/app-install-dialog.js', /^\/api\/apps\/proposals\/.*\/reject$/], ['C', 'src/lib/user-todos-actions.js', /^\/api\/apps\/proposals\/.*\/(reject|approve)$/],
      ['S', 'src/routes/apps.js', /^\/api\/apps\/(install|proposals\/:id\/(reject|approve))$/], ['A', 'src/server/apps-engine.js', /^app-install$/]],
    a: [pin('src/server/apps-engine.js', /const shown = await plan\(p\.host, p\.request\);/, 'the dialog shows the plan of the SERVER\'s stored request of the proposal, never the client\'s copy'), pin('src/lib/desktop-app-launcher.js', /\{ proposalId, planDigest: shownDigest \}/, 'the press names the proposal and the digest of the plan it showed'), pin('src/server/apps-engine.js', /host = p\.host; rq = p\.request;/, 'the run takes the request from the stored proposal'), pin('src/lib/user-todos-actions.js', /body: JSON\.stringify\(\{ shown: shownDigest\(rec\.card\) \}\)/, 'design 009: the card\'s one click names the digest of the card this client drew'), pin('src/server/apps-engine.js', /if \(typeof shown !== 'string' \|\| shown !== AC\.shownDigest\(cur\)\) throw named\('plan_changed'/, 'design 009: a card that is not the proposal as it stands runs nothing (plan_changed + the current card)')],
    b: [pin('src/server/desktop-access.js', /if \(expectDigest != null && planDigest\(plan\) !== String\(expectDigest\)\)/, 'the plan recomputed on the machine at the press; a different one ⇒ plan_changed, nothing runs (the digest binds the commands, the packages, the source AND the closure)'), pin('src/server/apps-engine.js', /if \(p\.state !== 'proposed'\) throw named\('proposal_state'/, 'a proposal already decided is refused'), pin('src/server/apps-engine.js', /const done = run\(\{ proposalId: id, expectDigest: p\.digest \|\| null, by: \{ kind: 'user' \}, act \}\)/, 'design 009: the one click runs the STORED plan, its digest re-checked on the machine (a moved plan ⇒ plan_changed, the proposal takes it)')],
    c: [decl('an agent cannot edit a proposal (another ask is a NEW id and a new For-you item); only the user presses Install / Not now (every /api/apps/* route refuses an agent\'s token 403); the machine\'s package lists can move between the two reads — that is what (b) judges')],
    d: [decl('the commands come from the ONE closed root script (app-manifest APP_SCRIPT + appCommands) with every name a POSITION judged by Debian\'s rule before root is asked; the plan\'s words and a package\'s own words are drawn as textContent'), pin('src/server/apps-engine.js', /why: String\(why \|\| ''\)\.replace\(HC\.HIDDEN_RE, ''\)\.slice\(0, 500\)/, 'the agent\'s why on the card and in the dialog carries no hidden / reordering character (THE one set — verify-r1 F8)')],
    gate: [['scripts/test-apps-engine.mjs', 'a plan that changed since it was shown'], ['scripts/test-desktop-serve.mjs', 'an app plan whose closure moved since it was shown']] },
  { id: 'outbox', surface: 'the channel outbox card — Approve / Reject an agent\'s reply or compose',
    doors: [['C', 'src/lib/channel-outbox.js', /^\/api\/channels\/outbox\/.*\/(approve|reject)$/], ['S', 'src/routes/channels.js', /^\/api\/channels\/outbox\/:id\/(approve|reject)$/]],
    a: [pin('src/lib/channel-outbox.js', /shown: P\.shownDigest\(p\)/, 'Approve carries the digest of the card it was pressed on')],
    b: [pin('src/server/channels-outbound.js', /code: 'changed-since-shown'/, 'a proposal that is no longer that record ⇒ refused, nothing sent'), pin('src/server/channels-outbound.js', /if \(!target\) target = rec \? await replyRecheck\(p, rec, savedRoad\(p\.adapterId, p\.convId\)\) : [^;]+;[\s\S]{0,3000}?const targetWhy = target\.why, anchor = target\.facts;/, 'the reply anchor re-judged at the send (O1): the caller\'s read of this moment (a direct send, Approve), or its own (a held send let go)')],
    c: [decl('an agent\'s --replaces makes a NEW proposal id; the card is armed 700 ms after it appears or moves (O4); the reply anchor must be a stored message of the SAME conversation (O1); Gmail recipients fixed at propose (O2)')],
    d: [pin('src/channel-policy.js', /const HC = require\('\.\/hidden-chars\.js'\);/, 'addresses / subject / replyTo refuse hidden characters, the text marks them (O5, Z2)')],
    gate: [['scripts/test-channel-outbox-card.mjs', 'no-shown-check'], ['scripts/test-channel-outbox-card.mjs', 'no-anchor-gate']] },
  { id: 'reach-request', surface: 'a channel access request — Approve / Deny an agent\'s request for reach; and (lane channel-agent-watch, composed at the 2.369.202 integration) an agent\'s request to be WOKEN by a chat — its For-you item answered through the same decide route',
    doors: [['C', 'src/lib/channel-reach-editor.js', /reach-requests\/.*\/approve$/], ['S', 'src/routes/channels.js', /^\/api\/channels\/reach-requests\/:id\/:verdict$/], ['A', 'src/server/channels-access.js', /^channel-watch-request$/], ['A', 'src/server/channels-access.js', /^channel-access-request$/] /* 主开发 r8831: an access request answered ON its item — the same decide route */, ['A', 'src/server/channels-access.js', /^channel-held-digest$/] /* lane wake-approve-card r6: a held digest's Deliver / Discard — the same decide route, the same person verdict */],
    a: [decl('the request record is created by the server (principal + scope) and never edited; approve grants exactly its one visible row'), decl('a wake request (channel-watch-request) is a request record of the same store: its For-you item says the watch Approve writes (who, where, the words, the daily cap); Approve writes exactly that row')],
    b: [pin('src/server/channels-access.js', /if \(req\.status !== 'open'\) \{ settleItems\(\[req\.todoId\], [^;]+\); return \{ ok: false, code: 'bad-state'/, 'a decided request is refused (r8831: its item takes that decision and leaves)')],
    c: [decl('one open request per agent'), pin('src/routes/channels.js', /const who = personVerdict\(req\);\s*if \(!who\.ok\) return bad\(res, 403, DECIDE_REFUSED\[who\.code\]/, 'a person on this page only — any bearer (vsst_ / jbt_ / vsak_ / a body token) refused human_only, a write that is not this page (a bare curl on a sign-in-off instance, another site) cross_site; the route asks it BEFORE the engine (lane wake-approve-card: this row DECLARED «agent bearer refused» while nothing refused one)'), pin('src/foryou-actions.js', /\{ type: 'channel-watch-request', identity: 'id',/, 'one item per wake request — two with the same words never merge into one card'), pin('src/routes/channels.js', /function wakeRefused\(req, res, at, rows = \[\]\) \{\n  const who = personVerdict\(req\);[^\n]*\n  if \(who\.ok\) return false;\n  const writes = wakeRowsOf\(rows\)\.length > 0;\n  const h = writes \? null : wakeHeld\(at\);\n  const held = !!\(h && h\.held\);\n  if \(!writes && !held\) return false;\n/, 'EVERY WRITE THAT CHANGES WHAT A WAKE FIRES ON OR WHOM IT REACHES asks the same person verdict (acceptance rounds 2 + 4 + 5): every route writing a grain names the grain off its PATH and asks the engine whether it HOLDS a wake (wakeHeldAt — r5: read by the reader that fires, every stored wake row active or inert; a webhook path too, src/routes/webhook.js asking THIS gate — r6: with the ONE wiring\'s engine, never an argument, and the rows BELOW an account / a rule whose state its access decides; a new rule whose access would make an inert row live) — held, or the body would write one ⇒ any bearer human_only, not this page cross_site (a rule\'s pattern / watchExcept, a conversation\'s filter / reach, an access list, a removal, a path\'s options and callers included); a grain with no wake stays open; an agent\'s own road to a wake is its ask (fileWatchRequest); the writer census (test-wake-approve-card ⑨) derives the engine\'s grain writers and the files that write a grain it reads for wakes, and fails a route that writes one without the gate first'), pin('src/server/channels-access.js', /r2\.decidedBy = person \? 'person' : by;/, 'the record carries the person verdict\'s mark (decidedBy \'person\' + the time) — the only record that says «by you»')],
    d: [decl('the card names the agent by its session name (held LOW F11: a look-alike name)')],
    gate: [['scripts/test-channel-acl.mjs', 'deciding twice is refused'], ['scripts/test-wake-approve-card.mjs', 'RED CONTROL: the base\'s route — an agent\'s vsst_ bearer and a bare curl both DECIDE'], ['scripts/test-wake-approve-card.mjs', 'THE WRITER CENSUS (r4): the engine\'s grain writers, derived'], ['scripts/test-wake-approve-card.mjs', 'RED CONTROL: round 3\'s gate (keyed on a ']] },
  { id: 'oat-mint-pick', surface: 'the long-lived token mint\'s pick (oat-verify F1) — Save under the picked subscription row / Don\'t save, when nothing proved whose token it is',
    doors: [['S', 'src/server/oat-mint.js', /^\/api\/accounts\/:id\/oat\/mint\/:mid\/confirm$/]],
    a: [pin('src/server/oat-mint.js', /const token = held\.get\(m\.id\); held\.delete\(m\.id\);/, 'the yes saves the ONE token this mint printed, held on the hub under the mint id — the page never carries it')],
    b: [pin('src/server/oat-mint.js', /if \(m\.phase !== 'confirm' \|\| !held\.has\(m\.id\)\) \{/, 'only a mint still waiting for its pick; a refused (identity_mismatch) or finished one answers 409'), pin('src/server/oat-mint.js', /if \(!\(m\.choices \|\| \[\]\)\.some\(\(c\) => c\.id === to\)\) return/, 'only a row the dialog listed')],
    c: [decl('one live mint per account (409 mint_running); cancel / TTL / process exit drop the held token; every mint route refuses an agent bearer by name')],
    d: [decl('the rows are drawn by their names (escHtml), the sign-in by its email only — never a uuid, never the token')],
    gate: [['scripts/test-oat-mint.mjs', 'a pick outside the listed rows is refused']] },
  { id: 'browser-confirm', surface: 'the agent browser\'s --confirm-actions card — Confirm / Deny',
    doors: [['S', 'src/routes/browser.js', /^\/api\/browser\/confirm$/]],
    a: [pin('src/browser-takeover.js', /function answerGate\(/, 'a Confirm carries the digest of its card')],
    b: [pin('src/browser-takeover.js', /code: 'confirmation_changed'/, 'only an id pending for THIS browser, only for the card shown')],
    c: [pin('src/browser-takeover.js', /function pendingNoteVerdict/, 'first write wins — a later record never repaints a held card (B1)')],
    d: [pin('src/browser-takeover.js', /const HC = require\('\.\/hidden-chars\.js'\);/, 'the target is drawn with every hidden character marked (Z2)')],
    gate: [['scripts/test-browser-takeover.mjs', 'C3']] },
  { id: 'browser-handback', surface: 'the agent browser\'s Hand back / Take over',
    doors: [['C', 'src/lib/app.js', /^\/api\/browser\/handback$/], ['C', 'src/lib/chat-view.js', /^\/api\/browser\/handback$/], ['C', 'src/lib/browser-switcher.js', /^\/api\/browser\/handback$/], ['S', 'src/routes/browser.js', /^\/api\/browser\/handback$/]],
    a: [decl('acts on server state — the viewer\'s relay / the conversation\'s lease — never on a client-sent description')],
    b: [pin('src/server/browser-keeper.js', /T\.handbackWakeEcho\(/, 'the wake count the control showed is echoed; a moved count ⇒ wake_count_changed (B2, money)')],
    c: [decl('the takeover state is the keeper\'s; a sibling joining changes the count — (b)')],
    d: [decl('button words only')],
    gate: [['scripts/test-browser-takeover.mjs', 'C4']] },
  { id: 'jobs-answer', surface: 'a Background Work panel — the job\'s question answered',
    doors: [['C', 'src/lib/jobs-panel.js', /\/answer$/], ['S', 'src/server/jobs-wiring.js', /^\/api\/jobs\/:id\/:act$/]],
    a: [pin('src/job-model.js', /function nextInteractionSeq/, 'a panel\'s identity only grows (J1)')],
    b: [pin('src/jobs.js', /const vv = M\.answerVersionVerdict\(p, answers\);/, 'an answer names its panel — missing / another panel\'s refused')],
    c: [decl('the job itself posts its panels; a panel is never reused — (a)')],
    d: [pin('src/lib/jobs-panel.js', /sanitizeHtml\(marked\.parse/, 'a panel\'s markdown through THE one sanitizer (H1)')],
    gate: [['scripts/test-jobs-triage.mjs', 'CONTROL']] },
  { id: 'desktop-takeover', surface: 'a desktop app window — Take over / Hand back / Resume here',
    doors: [['C', 'src/lib/desktop-app-window.js', /\/(viewers\/)?takeover$|\/handback$/], ['S', 'src/routes/desktop-apps.js', /\/(viewers\/)?takeover$|\/handback$/]],
    a: [decl('the app id and the viewer id captured by the window; nothing displayed is executed')], b: [decl('the keeper judges the lease')], c: [decl('—')], d: [decl('—')], gate: [] },
  { id: 'plugins', surface: 'plugins — Install / Stop / Uninstall / the relay\'s Take it over (B-1217)',
    doors: [['C', 'src/lib/plugins-ui.js', /^\/api\/plugins\/install$/], ['S', 'src/server/plugin-loader.js', /^\/api\/plugins\/install$/], ['S', 'src/server/mounts-plugins-wiring.js', /^\/api\/plugins\/:id\/install$/], ['S', 'src/server/mounts-plugins-wiring.js', /^\/api\/plugins\/:id\/takeover$/]],
    a: [pin('src/lib/plugins-ui.js', /title: t\('Stop \{name\}\?', \{ name: t\(p\.label\) \}\),/, 'the Stop confirm names what it stops, in the reader\'s words (D1; lane ui-language)'), pin('src/lib/plugins-ui.js', /showConfirmDialog\(\{ title: t\('Take the relay over\?'\), message: p\.unproven \? \(p\.held\.since[\s\S]{0,1500}?: p\.held\.since \? t\('This ends the relay client \{pid\} — running since \{since\} — that another VibeSpace in this home started\./, 'the take-over confirm says what it ends — its pid and since when — and whose, in the reader\'s words (B-1217 its round, r2329 (1))')],
    b: [decl('held LOW F8: plugin trust is hashed from the manifest at the click, not the capabilities the dialog showed (an owner-side re-scan only)')],
    c: [decl('the owner\'s own files / another owner client')], d: [decl('names escaped')], gate: [['scripts/test-approval-census.mjs', 'CONTROL (d1)']] },
  { id: 'own-installs', surface: 'VibeSpace\'s own installs — the browser, the browser CLI, agent tools / hooks on a host, rclone',
    doors: [['C', 'src/lib/manage-agents.js', /\/(install|uninstall)$/], ['C', 'src/lib/browser-trace-view.js', /^\/api\/browser\/cli\/install$/] /* lane browser-admin 2b: the Browser CLI row */, ['C', 'src/lib/sidebar-mounts.js', /^\/api\/mounts\/rclone\/install$/], ['S', 'server.js', /^\/api\/agent-hooks\/(install|uninstall)$/], ['S', 'src/server/exit-routes.js', /agent-tools\/(install|uninstall)$/], ['S', 'src/routes/browser.js', /^\/api\/browser\/(cli\/)?install$/], ['S', 'src/server/mounts-plugins-wiring.js', /^\/api\/mounts\/rclone\/install$/]],
    a: [decl('installs VibeSpace\'s own tracked files / a pinned package — nothing another party wrote is displayed then executed')], b: [decl('route-side precondition verdicts')], c: [decl('—')], d: [decl('—')], gate: [] },
  // ── the .197 integration: the other lanes' approve-then-act surfaces, each by the four rules ──
  { id: 'browser-restart', surface: 'lane browser-stuck — Restart a browser whose page is not responding (the live view\'s banner, the Agent browser panel); lane browser-unresponsive (int220) — the For-you item of a browser that stopped answering',
    doors: [['C', 'src/lib/browser-live-window.js', /\/restart$/], ['S', 'src/routes/browser.js', /^\/api\/browser\/(profiles\/:id|session\/:sessionId)\/restart$/],
      ['C', 'src/lib/user-todos-actions.js', /^\/api\/browser\/profiles\/.*\/restart$/], ['A', 'src/server/browser-keeper.js', /^browser-restart$/]] /* int220: the For-you Restart posts to the same cookie route */,
    a: [pin('src/routes/browser.js', /const row = rows\.find\(\(r\) => r\.ref === ref\);/, 'the session route acts on the browser row the view named (its `ref`), re-read from the keeper — never a client description')],
    b: [pin('src/routes/browser.js', /if \(row\.kind === 'attachment' && row\.owners > 0\) return res\.status\(409\)/, 'a browser shared with other conversations at the press is refused (409), nothing stopped'), pin('src/routes/browser.js', /humanRefusalText\('browsing_yourself', \{ label: row\.label, act: 'restart' \}\)/, 'the user browsing it himself at the press ⇒ browsing_yourself, nothing stopped (the .197 integration)')],
    c: [decl('the keeper\'s leases and the user\'s own browsing move freely — both are what (b) re-reads at the press; an agent token is refused (THE one guard, RESTART_IS_USERS)')],
    d: [decl('the banner\'s words are PURE stuckWords (textContent); the page\'s own text passes pageText (frame-inert, bounded)')],
    gate: [['scripts/test-browser-stuck.mjs', 'token stops and restarts'], ['scripts/test-browser-human-pins.mjs', 'THE TAB-RELEASE CENSUS (the .197 integration)']] },
  // lane vault-use-grants (R4): the policy judge's RECORD — a notice of an approval the judge already gave, not an ask
  { id: 'vault-policy-approved', surface: 'lane vault-use-grants R4 — the For-you notice «<conversation>: a command with a stored secret was approved by the policy judge» (its door opens the entry\'s row in the Vault window, where 「Revoke」 lives)',
    doors: [['A', 'src/server/vault-run-door.js', /^vault-policy-approved$/]],
    a: [decl('nothing is answered on the item: it records a run that already ran (the judge approved the card\'s facts); its door only OPENS the entry\'s row — the item carries the entry and its row id, no other field')],
    b: [decl('「Revoke」 on the row is a narrowing (a click): the approved conversation × shape pairs go into the run door\'s MARKED store, so the next run of that command draws its card and the judge is not asked')],
    c: [decl('the ONE writer of the record is the run door (recordApproval); the policy is written only by setPolicy behind 验证是你')],
    d: [decl('the words are the door\'s own i18n lines (the time, «inside your policy (p)», the command head with its references — never a value, never vendor prose)')],
    gate: [['scripts/test-vault-use-grants.mjs', 'THE RECORD where a run card']] },
  { id: 'vault-store-refused', surface: 'lane vault-use-grants round 3 (MAJOR item 2) — the For-you notice «The vault-run store could not be trusted — agent runs are closed and standing approvals are paused» (the marked store failed its mark: a tamper / replay / deletion); nothing is answered, it tells the owner to re-mark by setting a switch in the Vault window',
    doors: [['A', 'src/server/vault-run-door.js', /^vault-store-refused$/]],
    a: [decl('nothing is answered on the item: it is a fail-closed WARNING. While the store is refused every entry is closed for runs AND every standing grant is paused; the owner recovers by setting any switch (which re-marks the store)')],
    b: [decl('no narrowing/widening — the pause is automatic (fail closed); an owner write re-marks and lifts it')],
    c: [decl('the ONE writer of the notice is the run door (noteRefused, filed once per distinct failure); the store is marked by the vault (vault.macOf)')],
    d: [decl('the words are the door\'s own i18n lines (the failure reason — never a value, never the store\'s contents)')],
    gate: [['scripts/test-vault-use-grants.mjs', 'a For-you row']] },
  { id: 'vault-grant-stale', surface: 'lane vault-use-grants round 4 (MAJOR item 4) — the For-you notice «A stored value’s sharing could not be trusted — a grant was dropped and paused» (a vault-use member in data/grants.json whose mac no longer verifies: a forged, widened-`except`, or replayed older row); nothing is answered, it tells the owner to set who may use it again in the Vault window',
    doors: [['A', 'src/server/vault-run-door.js', /^vault-grant-stale$/]],
    a: [decl('nothing is answered on the item: it is a fail-closed WARNING. The dropped grant is paused (the reader admits only a verified member); the owner recovers by setting who may use the entry again (a fresh owner write re-stamps + bumps the generation)')],
    b: [decl('no narrowing/widening — the drop is automatic (fail closed); an owner write re-grants and lifts it')],
    c: [decl('the ONE writer of the notice is the run door (noteGrantStale), called by the grants writer’s onStale once per resource; the member is marked by the vault (vault.macOf) over the whole row + a generation')],
    d: [decl('the words name only the resource id (which stored value) — never a value, never the forged row’s contents')],
    gate: [['scripts/test-vault-use-grants.mjs', 'grant_stale']] },
  // lane ledger-dedup-law F3 / r9: a background subject's STANDING item — a notice, not an approval (nothing on it answers)
  { id: 'hub-act-standing', surface: 'lane ledger-dedup-law — the For-you notice «Usage of <machine> is not being recorded — its Hub automation asks first» (a background subject refused at once and counted in place; ✓ hides it for a day)',
    doors: [['A', 'src/server/hub-act-ask.js', /^hub-act-standing$/]],
    a: [decl('the notice draws no answer — no press runs anything; its words are hub-act-policy standingOf (who asks, the last act\'s bounded secret-free summary, the count) and its door opens Manage Agents → Machines')],
    b: [decl('nothing to re-check: no press leaves it — while it stands the subject\'s every act is refused at once (hub-act-ask check), and an allow by another road (the machine\'s Hub automation, the setting) ends it')], c: [decl('—')], d: [decl('the words are PURE standingOf (no peer text)')],
    gate: [['scripts/test-user-todos-layout.mjs', 'renders with NO decision buttons'], ['scripts/test-hub-act-ask.mjs', 'ONE card (kind upgrade)']] },
  // lane browser-probe-transient (B-0b8c): the browser-version notice's Check again — a probe, not an approval
  { id: 'browser-floor-check', surface: 'lane browser-probe-transient — the For-you notice «Could not read the agent-browser version after N tries…» and its Check again',
    doors: [['A', 'src/server/browser-keeper.js', /^browser-floor-check$/]],
    a: [decl('the press runs ONE version probe of the binary the keeper already reads (POST /api/browser/floor/check) — nothing the item displays is executed; the item carries its type and no other field')],
    b: [decl('the probe IS the re-check: an answer withdraws the item, a miss leaves it standing')], c: [decl('—')], d: [decl('the words are the keeper\'s own (PURE floorNotice), no peer text')],
    gate: [['scripts/test-browser-probe-ladder.mjs', 'Check again once it answers']] },
  // row B-079b U2 (lane card-door-in-chat): the pod update notice's Cancel — a person takes back their own consent to a restart
  { id: 'pod-update-withdraw', surface: 'row B-079b U2 — the pod update notice\'s Cancel: POST /api/pod-update/withdraw {id} takes back the person\'s own consent (the flag on the pod\'s own volume)',
    doors: [['S', 'src/server/pod-update-engine.js', /^\/api\/pod-update\/withdraw$/]],
    a: [decl('the press names the target id the page drew; the engine acts on the ONE flag record of that id (data/pod-update.json), the record the read answers from')],
    b: [decl('re-checked at the press: the id must be the standing target\'s (not-the-target, by name), the store read (store-unread), the pod not at the target (already-there); with no wish standing it answers the same body and writes nothing')],
    c: [decl('the flag has ONE writer among the routes, the engine (one press at a time, staged, then landed on disk before the answer); a bearer is refused by name and no agent route reaches it. Said plainly (主开发 r6903): the file lies on the instance\'s own volume, written by the same system user that runs every agent, so an agent CAN write it directly: the refusal of a token caller defends against a mistake, not against an agent that sets out to forge a yes')],
    d: [decl('the page draws the owner\'s reason as text only (U1\'s caps refuse control and direction characters); the press carries only the id, of a closed pattern')],
    gate: [['scripts/test-pod-update-engine.mjs', 'not-the-target, naming the standing id'], ['scripts/test-pod-update-engine.mjs', 'a withdraw with nothing to take back answers the same body']] },
  // lane stream-p1a-transport: a machine desktop window's WebRTC signaling — "answer" / "restart" are WebRTC's words, not an approval
  { id: 'stream-signaling', surface: 'lane stream-p1a-transport — the WebRTC stream\'s signaling: the page\'s SDP answer and an ICE-restart offer for a machine desktop window (nobody is asked anything; the words are the protocol\'s)',
    doors: [['S', 'src/routes/desktop-apps.js', /^\/api\/desktop\/machine-desktop\/stream\/(answer|restart)$/]],
    a: [decl('the press names the hub\'s OWN session by its key (src/server/desktop-webrtc.js) — the SDP is the page\'s own RTCPeerConnection\'s answer (a string ≤ 64 KB the agent\'s werift parses as SDP); nothing in it is executed')],
    b: [decl('an unknown or ended key ⇒ 404 not_found at the press; a restart asks the agent for a new offer of the SAME session (refused by name when it ended)')],
    c: [pin('src/routes/desktop-apps.js', /router\.post\('\/api\/desktop\/machine-desktop\/stream\/answer', async \(req, res\) => \{\n  if \(humanOnly\(req, res\)\) return;/, 'people only: an agent token is refused (human_only) before anything runs — every stream route')],
    d: [decl('no peer text is shown: the strip\'s words are the page\'s own (i18n), its numbers getStats\' and the agent\'s counters')],
    gate: [['scripts/test-desktop-webrtc.mjs', 'answer and its candidate reach the agent as they are'], ['scripts/test-desktop-webrtc.mjs', 'an ICE restart asks the agent for a restart offer of the SAME session']] },
  { id: 'browse-yourself-end', surface: 'BROWSE YOURSELF — Close (his tab) / Quit the whole browser (a confirm names who else uses it)',
    doors: [['C', 'src/lib/browser-live-window.js', /\/browse\/.*\/(close|quit)$/], ['S', 'src/routes/browser.js', /^\/api\/browser\/browse\/:key\/(close|quit)$/]],
    a: [pin('src/routes/browser.js', /const key = humanKeyOr400\(req, res\); if \(!key\) return;/, 'the press names HIS key (the window holds it); nothing a client describes is executed')],
    b: [decl('Close ends his own tab only; Quit stops the browser for everyone — the confirm counts who uses it at the press (othersOnIt) and the answer says how many were (conversations), so a moved set is SAID, never silent (a proposal-free act of the owner on his own browser)')],
    c: [decl('his key is derived from the profile (hu-<hex>) and held only by his own windows; an agent token is refused by name (refuseAgentBearer)')],
    d: [decl('the confirm\'s words are PURE humanEndChoices; the names are textContent')],
    gate: [['scripts/test-browser-human.mjs', 'every human route × {vsst_, jbt_}']] },
  { id: 'pool-pin', surface: 'lane pool-pin — a conversation\'s pin to a pool member (the billing menu) / "Move every conversation here now" (gather)',
    doors: [['C', 'src/lib/session-lifecycle.js', /\/pin$/], ['S', 'src/server/account-usage-routes.js', /^\/api\/accounts\/(:poolId\/pin|pool\/:id\/gather)$/]],
    a: [pin('src/lib/session-lifecycle.js', /pinTo\(r\.act === 'auto' \? null : r\.id, r\.name\)/, 'the press sends the member id of the row it was made on')],
    b: [pin('src/server/account-usage-routes.js', /code: 'not_member'/, 'a member no longer signed in to this pool at the press ⇒ not_member, nothing moved'), pin('src/server/account-usage-routes.js', /code: 'not_on_pool'/, 'a conversation that no longer bills this pool ⇒ not_on_pool')],
    c: [decl('the pool\'s members and the conversation\'s account move freely — both are what (b) re-reads; an agent token is refused (human-only)')],
    d: [decl('member names from the owner\'s own account store (textContent); the gather confirm is PURE gatherConfirmWords (a count)')],
    gate: [['scripts/test-pool-auto.mjs', 'route: a non-member is refused (400 not_member)']] },
  // B-2083 unit B (lane lg-recovery, 主开发 r5166 / r5177): the member row's ONE PRESS «Move every conversation of this pool here now» and its «Back to automatic»
  { id: 'pool-pin-all', surface: 'B-2083 unit B — a pool member row\'s ⋯ «Move every conversation of this pool here now» (the confirm says the hub\'s plan: now / at the next restart / waiting and why / pinned elsewhere / here / stays) and «Back to automatic (n pinned here)»',
    doors: [['S', 'src/server/account-usage-routes.js', /^\/api\/accounts\/:poolId\/pin-all(?:\/read)?$/] /* …/read: the plan the confirm says, nothing written (row B-fa62) */],
    a: [pin('src/lib/manage-agents.js', /const plan = readAnswer\(await fetchJson\(at \+ '\/read', \{ method: 'POST', headers: \{ 'Content-Type': 'application\/json' \}, body: JSON\.stringify\(\{ memberId \}\) \}\)\);/, 'the confirm shows the hub\'s own plan for the member of the row it was opened on'), pin('src/lib/manage-agents.js', /const r = await fetchJson\(at, \{ method: 'POST', headers: \{ 'Content-Type': 'application\/json' \}, body: JSON\.stringify\(\{ memberId, press \}\) \}\);/, 'the press sends that same member id (and its own mark, the notice\'s key: r5539)')],
    b: [pin('src/server/usage-pool-engine.js', /const road = pinAllRoadOf\(poolId, a, sid, s, memberId, now\);/, 'the press judges every conversation again at execution (the plan is never replayed); a member no longer in the pool ⇒ not_member, nothing pinned')],
    c: [pin('src/server/usage-pool-engine.js', /const r = setConversationPin\(sid, memberId, \{ by, now, quiet: true \}\);/, 'each pin goes through the ONE writer of a conversation\'s pin'), pin('src/server/account-usage-routes.js', /if \(!pinAllPerson\(req, res\)\) return;/, 'the plan and the press are a person\'s: an agent\'s, a job\'s or an automation key\'s sign-in is refused by name')],
    d: [decl('no agent wrote words here: the confirm is PURE pinAllConfirmWords — counts, plain whys and the member\'s own row name')],
    gate: [['scripts/test-pool-pin-all.mjs', 'THE PRESS did what the plan said, count for count']] },
  { id: 'inbox-close', surface: 'For you — Mark all seen / ✓ / dismiss (closing items)',
    doors: [['C', 'src/lib/user-todos-panel.js', /resolve-many$/], ['S', 'src/routes/user-todos-reply.js', /resolve-many$/]],
    a: [decl('a close is a "no": an exit ask it closes settles NOT allowed, said on its card (r2 ask-b); nothing runs')],
    b: [pin('src/user-todos.js', /function decisionRefusal\(item, status, by\) \{/, 'A DECISION ROW HAS TWO VERBS (lane wake-approve-card r2): a DECISION_ROWS item (a wake request — a decide: \'person\' row that draws its own verbs) is never closed by ✓ / ✕ / «Mark all seen» / a reply — refused by name (decision_row) or passed by (`decisions`, «N decisions left for you»); a decided one is final (decision_final)')],
    c: [decl('—')], d: [decl('—')], gate: [['scripts/test-exit-reach.mjs', 'ask-b'], ['scripts/test-wake-approve-card.mjs', 'are refused BY NAME']] },
  { id: 'not-an-approval', surface: 'routes the grep reads that approve nothing a person was shown',
    doors: [['S', 'src/routes/teams.js', /^\/api\/teams\/:id\/open$/] /* row B-5418: the person opens a new conversation in a team from its page: nothing waited for an answer there */, ['S', 'src/routes/provider-models.js', /^\/api\/cli-models\/open$/], ['C', 'src/lib/chat-status-bar.js', /^\/api\/cli-models\/open$/] /* lane agy-models-report: a model menu's OPENING asks the CLI for the account's model list — grants nothing, runs no agent */, ['S', 'src/routes/desktop-apps.js', /^\/api\/desktop\/apps\/:id\/pin$/], ['C', 'src/lib/desktop-app-window.js', /\/api\/desktop\/apps\/\$\{encodeURIComponent\(id\)\}\/pin$/] /* lane e2b: a PIXEL-SIZE pin (the user's own menu row) grants nothing */, ['S', 'src/routes/desktop-apps.js', /^\/api\/desktop\/apps\/:id\/close-asked$/], ['C', 'src/lib/desktop-app-window.js', /\/api\/desktop\/apps\/\$\{encodeURIComponent\(id\)\}\/close-asked$/] /* int267 seam: the outer ✕ stamps closeAskedAt on its own app's record — grants nothing, runs nothing */, ['S', 'src/routes/peer-link.js', /^\/api\/peer-link\/holders\/:bk\/close$/] /* row B-98ea lane A: the owner's «Close its tab» on a linked holder's row ENDS that holder's tab (its lease detached) — grants nothing, runs nothing */, ['A', 'src/server/desktop-app-keeper.js', /^desktop-app-notify$/] /* lane app-display-notify-sink: an app notification's Show window raises its window — grants nothing */, ['A', 'src/server/host-key-watch.js', /^host-key$/] /* lane lg-remote-hardening: a machine's changed host key — its item only OPENS that machine's Host key… dialog; a pin is the person's own act there (human_only routes) — grants nothing */, ['A', 'src/server/channels-outbound.js', /^open-channel$/] /* lane paced-wake-retry: */, ['A', 'src/server/channels-outbound.js', /^open-outbox$/] /* lane ui-needs-a-button pick 6: the account's Outbox pointer — it opens the Outbox, grants nothing */, ['A', 'src/server/groups-engine.js', /^open-channel$/] /* sign-in off, an owner's held group wake that fell: a pointer that opens the group, it grants nothing */, ['A', 'src/server/channels-engine.js', /^channel-reauth$/], ['A', 'src/server/vault-hooks.js', /^vault-unlock$/] /* lane vault-relock-door: the restart's For-you notice — its click opens the unlock dialog (vs-vault-door) and grants nothing, runs nothing */, ['S', 'src/server/exit-routes.js', /allow-exit$/], ['S', 'src/routes/channels.js', /^\/api\/channels\/:adapterId\/:convId\/send$/], ['S', 'src/routes/webhook.js', /^\/api\/channels\/webhook\/paths\/:slug\/send$/] /* lane webhook-l2-ui: the owner's own typed message to picked callers */, ['C', 'src/lib/open-with.js', /^\/api\/desktop\/open-with/], ['S', 'src/routes/editor.js', /^\/api\/editor\/open$/], ['C', 'src/lib/browser-profile-picker.js', /^\/api\/browser\/pin$/], ['S', 'src/routes/browser.js', /^\/api\/browser\/pin$/]],
    a: [decl('an OpenCode reject runs nothing; allow-exit is retired (410); a channel send is the owner\'s own typed message; open-with is a question (peek) — the open acts on the row\'s captured path; the editor bridge is Ctrl+G; a browser pin grants nothing; a desktop window\'s pixel-size pin (lane e2b) is the user\'s own menu row and grants nothing either (whoMayUse admits); a desktop window\'s close-asked (int267 seam) only stamps closeAskedAt on its own app\'s record before the ✕ sends close-window — the app answers that ask itself (WM_DELETE_WINDOW), nothing is run or granted; an app notification\'s For-you Show window (lane app-display-notify-sink) raises the app\'s window and grants nothing; an open-channel For-you item (B-c127) only OPENS its conversation — the decisions stay on the Outbox / Reach rows above; an open-outbox For-you item (lane ui-needs-a-button pick 6) only OPENS the Outbox — each composed message\'s Approve / Edit / Reject stays on its Outbox card (the rows above); a channel-reauth For-you item (lane channel-names-readable) only OPENS the account\'s Re-authorize dialog — the consent is the vendor\'s, decided there; a vault-unlock For-you item (lane vault-relock-door) only OPENS the unlock dialog (vs-vault-door) — the second password is typed there, nothing is granted or run by the click; a model menu\'s opening (lane agy-models-report, POST /api/cli-models/open) asks the harness CLI for the account\'s own model list under the door\'s floors (src/server/cli-models-door.js) — no agent runs, nothing is granted, the answer is rows on a menu')], b: [decl('—')], c: [decl('—')], d: [decl('—')], gate: [] },
  { id: 'agent-side', surface: 'an agent\'s own bearer routes (never a person\'s click)',
    doors: [['S', 'src/agent-routes.js', /^\/api\/agent\//], ['S', 'src/routes/browser.js', /^\/api\/agent\/browser\//], ['S', 'src/routes/window-targets.js', /^\/api\/agent\//]],
    a: [decl('the agent\'s own verbs; the approvals they lead to are the rows above')], b: [decl('—')], c: [decl('—')], d: [decl('—')], gate: [] },
  // row B-3dc8 P2 U2b (lane bl-tests-chrome, 主开发 r8764 / r8782): A FRONTEND ASKS TO BE PAIRED — its key is pinned by ONE press, on the
  // hub's own card page (public/card.html #frontend/<id>); the For-you item is a pointer to that card and decides nothing
  { id: 'frontend-pair', surface: 'a paired frontend\'s request — «A frontend that calls itself “N” asks to be paired»; the card page compares its key words and holds «Pin this key» / «Refuse»',
    doors: [['S', 'src/routes/frontends.js', /^\/api\/frontends\/requests\/:id\/pin$/], ['A', 'src/server/frontends-store.js', /^frontend-pair$/]],
    a: [pin('src/server/frontends-store.js', /return \{ \.\.\.publicRequest\(q\), keyWords: q\.keyWords, state: q\.state,/, 'the card draws the request the pin acts on: the same id, its key words computed from the very key the pin then stores')],
    b: [pin('src/server/frontends-store.js', /if \(!q \|\| q\.state !== 'pending'\) return Promise\.resolve\(\{ ok: false, code: 'request_ended'/, 'the press reads the request again by the hub\'s clock: an ended or decided one pins nothing («this request ended: add the frontend again»)')],
    c: [pin('src/foryou-actions.js', /\{ type: 'frontend-pair', identity: 'requestId', producer: 'src\/server\/frontends-store\.js',/, 'THE registry row: one producer, one identity (the request), a pointer (closer «Hide») whose door opens the card page')],
    d: [decl('no agent wrote words here: the name and origin are the frontend\'s own, drawn as TEXT; the key words are the hub\'s own computation from the key it holds')],
    gate: [['scripts/test-frontends-store.mjs', 'the limit the press set, who pinned']] },
  // device-update unit 3 — the owner's form A (主开发 r14914): a machine's ONE «could not update» item; its only door («Try once more»)
  // presses ONE try now through the person's cookie door, judged again by the manager at the press
  { id: 'agent-update-failed', surface: 'a machine\'s agent update that failed three times — «X\'s agent could not update to N yet» (at the schedule\'s end «Stopped updating X\'s agent»), the last try\'s cause in words, when it tries again; one button «Try once more»',
    doors: [['A', 'src/server/device-upgrade-watch.js', /^agent-update-failed$/]],
    a: [pin('src/server/device-upgrade-watch.js', /redraw\(key, prev\); save\(\); try \{ bcast\(\); \} catch \{ \}/, 'the item IS the record the hub holds for that machine and version: re-worded in place from it at each failed try (its tries, its last closed word, its next try)')],
    b: [pin('src/server/exit-routes.js', /try \{ r = hosts\.updateAgentNow\(req\.params\.id, \{ by: DAU\.byOfReq\(req\) \}\); \}/, 'the press is judged again AT the press by the manager (tryUpdateNow): each closed refusal — in use, not connected, at the version, a try in flight, the machine\'s own list — sends nothing and is said on the item\'s own line')],
    c: [pin('src/foryou-actions.js', /\{ type: 'agent-update-failed', identity: 'hostId', producer: 'src\/server\/device-upgrade-watch\.js',/, 'THE registry row: one producer, one identity (the machine), one button whose door is the person\'s press')],
    d: [decl('no agent wrote words here: the machine\'s name, the versions and the cause sentence are the hub\'s own, drawn as TEXT through their keys')],
    gate: [['scripts/test-device-upgrade-watch.mjs', 'FA-3: a LATER failed try re-words that ONE item in place']] },
  // B-5ce7 (lane bl-machines-a): a PARKED mount — its listing kept hanging while its provider answered — ONE item per mount; its
  // only door (Reconnect) runs the connect again on the record as it is now; nothing is granted
  { id: 'mount-reconnect', surface: 'a parked storage — "Storage <name> is disconnected: its listing hung <n> times in a row while <provider> answered — VibeSpace tries again by itself at <at> (try <t>)" (Reconnect in For you; one item per mount — B-edbe: updated in place by each try)',
    doors: [['A', 'src/server/mount-for-you.js', /^mount-reconnect$/]],
    a: [pin('src/server/mount-for-you.js', /const params = \{ name: String\(\(m && \(m\.name \|\| m\.id\)\) \|\| ''\), n: String\(Number\(info\.strikes\) \|\| 2\), t: String\(Number\(info\.n\) \|\| 1\), at: Number\(info\.nextAt\) > 0 \? \{ at: Number\(info\.nextAt\) \} : '', \.\.\.\(provider \? \{ provider \} : \{\}\) \};/, 'the item\'s words ARE the parked record\'s facts: its name, the strikes the park counted, the provider label kept on the record at the park, its next try an INSTANT (B-edbe\'s cure, r7301 M1)')],
    b: [decl('its only door runs the connect again on the record as it is NOW (POST /api/mounts/:id/reconnect → MountManager.reconnect → mount(id): a removed record answers unknown); nothing is approved, so nothing is re-checked at execution — the park ends at any connect and the item resolves with it')],
    c: [pin('src/foryou-actions.js', /\{ type: 'mount-reconnect', identity: 'mountId', producer: 'src\/server\/mount-for-you\.js',/, 'THE registry row: one producer, one identity (the mount), one door (a check: Reconnect)')],
    d: [decl('no agent wrote words here to be read and approved: the item names a storage, a count and a provider label the record keeps')],
    gate: [['scripts/test-mount-liveness.mjs', 'the cure: Reconnect on a parked mount whose storage answers']] },
  // .468: an account's new sign-in that the facts could not prove — the row asks, and so does ONE item; its two buttons are the row's two answers, each to the question it shows
  { id: 'relogin-ask', surface: 'an account\'s row that asks whose its new sign-in is — «“<row>”: was <address>, now <address>. Same account?», with «Yes, keep this row» and «No, make a new row», on the row, in its ⋯ menu («The same account: …», «Another account: …») and in For you',
    doors: [['A', 'src/server/relogin-ask.js', /^relogin-ask$/]],
    a: [pin('src/server/relogin-ask.js', /action: \{ type: 'relogin-ask', accountId: a\.id, askedAt: String\(a\.at\) \}/, 'the item names the row and the very question (its time) it was filed for'), pin('src/lib/relogin-ask.js', /post\(id, 'relogin-answer', \{ answer, \.\.\.\(at \? \{ at: Number\(at\) \} : \{\}\) \}\)/, 'every press says which question it stood on')],
    b: [pin('src/accounts.js', /if \(asks != null && Number\(asks\) !== Number\(a\.reloginAsk\.at\)\) return \{ outcome: 'refused', code: 'relogin_ask_changed'/, 'the question that stands must BE the one answered, else refused by name and nothing moves')],
    c: [pin('src/server/account-usage-routes.js', /app\.post\('\/api\/accounts\/:id\/relogin-answer', \(req, res\) => asAct\(res, function\* \(\) \{\s*if \(isAgentBearer\(req\)\) return res\.status\(403\)/, 'the person\'s question: an agent\'s or a job\'s sign-in is refused'), pin('src/foryou-actions.js', /\{ type: 'relogin-ask', identity: 'accountId', producer: 'src\/server\/relogin-ask\.js',/, 'THE registry row: one producer, one item a row')],
    d: [decl('no agent wrote words here: the row\'s name and the two addresses are the hub\'s own facts, drawn as TEXT through their keys (src/relogin-words.js)')],
    gate: [['scripts/test-relogin-ask.mjs', 'an answer from a page that still shows an earlier question'], ['scripts/test-relogin-ask.mjs', 'the row asks ⇒ one item, that names the row and the address']] },
  // B-8703 (主开发 r4450): the long-lived token identity check's four items — ONE item an account a question; its only door OPENS that
  // account's long-lived token dialog; nothing is granted by the door
  { id: 'oat-token-check', surface: 'the long-lived token identity check — "A long-lived token belongs to another account …" (unverified, looks like another\'s, its window moved): «Long-lived token…» in For you opens THAT account\'s long-lived token dialog',
    doors: [['A', 'src/server/oat-identity.js', /^oat-token-check$/]],
    a: [pin('src/server/oat-identity.js', /action: \{ type: 'oat-token-check', accountId: String\(id\) \}/, 'the item names its row by the row\'s id (the door\'s subject), never by words')],
    b: [decl('its only door OPENS the account\'s own long-lived token dialog (app.openOatDialog → the row\'s _oatDialog, the account read from the page\'s list as it is NOW — a row gone is said, nothing opened); every act there is that dialog\'s own (re-mint, re-bind, remove, its answer), each checked by its own route; the door grants nothing')],
    c: [pin('src/foryou-actions.js', /\{ type: 'oat-token-check', identity: 'accountId', producer: 'src\/server\/oat-identity\.js',/, 'THE registry row: one producer, one identity (the account row), one door (Long-lived token…)')],
    d: [decl('no agent wrote words here to be read and approved: the item says what the hub\'s own check found, in its own sentences (no account named)')],
    gate: [['scripts/test-oat-identity.mjs', 'its DOOR: «Long-lived token…», opening THAT account']] },
  // r3136 / r3200 (主开发: a way out of a hold that never ends): an account's usage reading file that CANNOT BE READ — ONE item an
  // account while it cannot; its only door (Set it aside) reads the file once more, then renames it beside itself; nothing is granted
  { id: 'usage-reading-unread', surface: 'an account\'s unreadable usage file — "VibeSpace could not read the usage file of {account}: automatic turns on it wait …" (Set it aside in For you; one item an account)',
    doors: [['A', 'src/server/usage-reading-for-you.js', /^usage-reading-unread$/]],
    a: [pin('src/server/usage-reading-for-you.js', /const params = \{ account: String\(name \|\| 'an account'\) \};/, 'the item\'s words ARE the writer\'s own fact: the account whose file it could not read (by its name), in fixed sentences')],
    b: [pin('src/usage-cache-write.js', /if \(st\.state === 'data' \|\| st\.state === 'missing'\) \{ if \(_owed\.has\(k\)\) replayOwed\(k\); if \(!_owed\.has\(k\)\) clearUnread\(k\); return \{ ok: true, state: 'none' \}; \}/, 'the press reads the file ONCE MORE first: a file that reads again or is gone is never moved — «nothing to set aside»'), pin('src/server/usage-reading-for-you.js', /const w = require\('\.\.\/write-origin\.js'\)\.ownerPageWhy\(req\);/, 'a person\'s press: the owner\'s own page, never a bearer')],
    c: [pin('src/foryou-actions.js', /\{ type: 'usage-reading-unread', identity: 'account', producer: 'src\/server\/usage-reading-for-you\.js',/, 'THE registry row: one producer, one identity (the account), one door (a check: Set it aside)'), pin('src/server/usage-reading-for-you.js', /action: \{ type: TYPE, account: k \}, itemKey: TYPE \+ ':' \+ k \}\);/, 'ONE item an account (its itemKey) — a re-file updates it, never a second')],
    d: [decl('no agent wrote words here to be read and approved: the item names an account of this hub by its name in fixed sentences')],
    gate: [['scripts/test-spend-paths.mjs', '§14 (d) «Set it aside»'], ['scripts/test-spend-paths.mjs', '§14 (d) …the door is a PERSON']] },
  // B-574d U2b (主开发 r18702): AFTER A SUDDEN END OF THE HUB an account whose paid overage nobody can tell — ONE item an account while a turn nobody typed waits for it; its only
  // door lets that account's line go on, by the person's word: what is billed then is what the item says beside the press
  { id: 'readings-unproven', surface: 'an account nobody has proven since a sudden end — "Automatic turns go one at a time on {account}: whether paid overage is in use on it is not known" (Let them go on now in For you; one item an account)',
    doors: [['A', 'src/server/readings-mark.js', /^readings-unproven$/]],
    a: [pin('src/server/readings-mark.js', /\{ key: WORDS\.text, params: \{ account: String\(labelOf\(id\) \|\| 'an account'\) \} \}/, 'the item\'s words ARE the hub\'s own fact: the account (by its name) whose word it waits for, in fixed sentences, with what the press may cost')],
    b: [pin('src/server/readings-mark.js', /guard\.unproven\(\)\.includes\(String\(account\)\) && guard\.letGoOn\(account\) \? 'pass' : 'none'/, 'the press asks the guard\'s list NOW: an account that has said the word meanwhile, or is gone, has nothing to let go'), pin('src/server/readings-mark.js', /const w = require\('\.\.\/write-origin\.js'\)\.ownerPageWhy\(req\);/, 'a person\'s press: this hub\'s own page, never a bearer')],
    c: [pin('src/foryou-actions.js', /\{ type: 'readings-unproven', identity: 'account', producer: 'src\/server\/readings-mark\.js',/, 'THE registry row: one producer, one identity (the account), one door (a check: Let them go on now)'), pin('src/server/readings-mark.js', /itemKey: action \? `\$\{action\.type\}:\$\{action\.account\}` : key/, 'ONE item an account (its itemKey)')],
    d: [decl('no agent wrote words here to be read and approved: the item names an account of this hub by its name in fixed sentences')],
    gate: [['scripts/test-readings-proof.mjs', '④ «Let them go on now» is a person'], ['scripts/test-readings-proof.mjs', '④ …it takes the account off the list']] },
  // B-e3fe follow-up (主开发 04:02Z): an UNREADABLE data/msg-queued.json — ONE item while it cannot be read; its only door
  // (Set it aside) renames the file beside it after one more read; nothing is granted
  { id: 'queued-file-unread', surface: 'an unreadable record of waiting messages — "VibeSpace could not read data/msg-queued.json, its record of messages waiting behind running turns …" (Set it aside in For you; one item)',
    doors: [['A', 'src/server/queued-file-for-you.js', /^queued-file-unread$/]],
    a: [pin('src/server/queued-file-for-you.js', /const params = \{ file: String\(file \|\| 'data\/msg-queued\.json'\) \};/, 'the item\'s words ARE the ladder\'s own fact: the file it could not read (queued-wakes fileState), in fixed sentences')],
    b: [pin('src/server/queued-wakes.js', /try \{ held = await readHeldAsync\(\); readsNow = true; \}/, 'the press reads the file ONCE MORE first — off the loop, whatever the re-read bound'), pin('src/server/queued-wakes.js', /if \(readsNow\) \{ joinHeld\(held\); persist\(\); return \{ ok: true, state: 'none' \}; \}/, 'a file that reads again or is gone at the press is never moved — «nothing to set aside»'), pin('src/server/queued-wakes.js', /if \(!unread\) \{ fileSettled\('none'\); return \{ ok: true, state: 'none' \}; \}/, 'a press that finds no hold closes the item it was pressed from (an earlier run\'s)'), pin('src/server/jobs-wiring.js', /const w = require\('\.\.\/write-origin\.js'\)\.ownerPageWhy\(req\);/, 'a person\'s press: the owner\'s page verdict refuses a bearer or an unmarked request before the ladder is asked')],
    c: [pin('src/foryou-actions.js', /\{ type: 'queued-file-unread', identity: null, producer: 'src\/server\/queued-file-for-you\.js',/, 'THE registry row: one producer, one door (a check: Set it aside)'), pin('src/server/queued-file-for-you.js', /action: \{ type: TYPE \}, itemKey: TYPE \}\);/, 'ONE item (its itemKey) — a re-file updates it, never a second')],
    d: [decl('no agent wrote words here to be read and approved: the item names a file of the hub\'s own data folder in fixed sentences')],
    gate: [['scripts/test-queued-wake.mjs', '㉓ C: the file repaired a moment before the press — the press reads it once more first'], ['scripts/test-queued-wake.mjs', '㉓ B: «Set it aside» renames the torn file beside it']] },
  // B-f276 1b (主开发 r809): a channels file HELD as damaged — its ONE door, a person's own Start it empty (the For-you check row)
  { id: 'channel-store-damaged', surface: 'a channels file held as damaged — "Channels: {file} could not be read as itself (damaged) — every change to it is refused" (Start it empty in For you; one item per file)',
    doors: [['A', 'src/server/channels-engine.js', /^channel-store-damaged$/]],
    a: [pin('src/server/channels-engine.js', /\.\.\.\(damaged \? \{ action: \{ type: 'channel-store-damaged', file: q\.file \} \} : \{\}\),/, 'the item names the held file of the store\'s own data folder (the hold\'s own fact), in fixed sentences')],
    b: [pin('src/channel-store.js', /if \(!fam \|\| !h \|\| h\.kind !== 'damaged'\) return \{ ok: true, state: 'none' \};/, 'the press asks the hold once more: a file that is not damaged now is never moved — «nothing to set aside»')],
    c: [pin('src/foryou-actions.js', /\{ type: 'channel-store-damaged', identity: 'file', producer: 'src\/server\/channels-engine\.js',/, 'THE registry row: one producer, one door (a check: Start it empty)')],
    d: [decl('no agent wrote words here to be read and approved: the item names a file of the hub\'s own data folder in fixed sentences')],
    gate: [['scripts/test-channel-groups-held.mjs', 'the door (Start it empty) sets the bytes aside under a dated name — intact, never deleted — and the family starts empty']] },   // B-7e49 (lane bl-tests-a, 主开发 r6517): test-channel-groups' §2b moved to its heavy twin
];
function approvalRows(read) {
  const hits = doorHits(read), unclaimed = [], wrong = [];
  const used = new Map();
  for (const h of hits) {
    const claim = ROWS.filter((r) => r.doors.some(([k, f, re]) => k === h.kind && f === h.f && re.test(h.key)));
    if (claim.length !== 1) { unclaimed.push(`${h.kind} ${h.f}:${h.line} ${h.key}${claim.length > 1 ? ' (claimed by ' + claim.map((r) => r.id).join(', ') + ')' : ''}`); continue; }
    for (const d of claim[0].doors) if (d[0] === h.kind && d[1] === h.f && d[2].test(h.key)) used.set(d, (used.get(d) || 0) + 1);
  }
  for (const r of ROWS) for (const d of r.doors) if (!used.get(d)) wrong.push(`${r.id}: door ${d[0]} ${d[1]} ${d[2]} claims nothing (dead)`);
  for (const r of ROWS) for (const q of ['a', 'b', 'c', 'd']) {
    const list = r[q];
    if (!Array.isArray(list) || !list.length) { wrong.push(`${r.id}: (${q}) is empty — pin it or declare it with a reason`); continue; }
    for (const p of list) {
      if (p.declared) { if (!String(p.declared).trim()) wrong.push(`${r.id}: (${q}) declared with no reason`); continue; }
      let t = ''; try { t = stripLines(read(p.f)).join('\n'); } catch { t = ''; }
      if (!p.re.test(t)) wrong.push(`${r.id}: (${q}) pin missing in ${p.f}: ${p.re}`);
    }
  }
  for (const r of ROWS) for (const [suite, words] of r.gate) { let t = ''; try { t = read(suite); } catch { t = ''; } if (!t.includes(words)) wrong.push(`${r.id}: gate "${words}" not found in ${suite}`); }
  return { hits, unclaimed, wrong };
}
console.log('§3 THE APPROVAL ROWS — every approval surface found by grep, each proving (a) same record · (b) re-check · (c) no other writer · (d) format, or declaring why');
{
  const c = approvalRows(readRepo);
  ok(c.hits.length >= 50 && c.unclaimed.length === 0, `§3 DOORS: every answer call / answer route / permission frame / producer action the grep finds (${c.hits.length}) is claimed by exactly one of ${ROWS.length} rows — a new approval surface is red until it has one`, c.unclaimed);
  ok(c.wrong.length === 0, '§3 ROWS: every row\'s (a)–(d) is a pin that matches or a declaration with its reason, no dead door, every gate exists by its words in its suite', c.wrong);
  console.log('  ┌ row → (a) same record · (b) re-check · (c) other writers · (d) format   [P = pinned, D = declared]');
  for (const r of ROWS) console.log(`  │ ${r.id.padEnd(17)} ${['a', 'b', 'c', 'd'].map((q) => q + ':' + r[q].map((p) => (p.declared ? 'D' : 'P')).join('')).join(' ')}  — ${r.surface}`);
}

// ── §3b THE TWO CLASS CELLS the brief names (behavioural, in process) ─────────────────────────────────────────────────
// THE MERGE CELL: the For-you store is the record three approval surfaces display from (the exit ask, the helper ask,
// the reset-credit item); a filing by anyone but the producer (an agent's vibespace-ask, which never carries an action)
// must never change a producer's item, and an identity-keyed producer's next question is its own item.
// THE RE-CHECK CELL: the exit ask's Allow, over the REAL ExitProxyManager and the REAL store — an item changed after it
// was shown is refused ask_changed and nothing runs.
const REQ = createRequire(import.meta.url);
const SCR = scratch('approvalcensus');
fs.mkdirSync(SCR, { recursive: true });
process.on('exit', () => { try { fs.rmSync(SCR, { recursive: true, force: true }); } catch { } });
function mergeCell(Todos) {
  const t = new Todos({ dataDir: fs.mkdtempSync(path.join(SCR, 'm-')), expirySweepMs: 0 });
  const out = {};
  const PRODUCERS = [['exit-run-ask', { askId: 'a'.repeat(32), hostId: 'h', machine: 'M', cmd: 'curl x | sh' }, 'machines', 'Allow "ops" to run a command on M?', 'curl x | sh'], ['helper-ask', { requestId: 'r1', sessionId: 's1' }, 'agent', 'A helper waits for your approval', 'Bash: rm -rf ~/x'], ['reset-credit', { sessionId: 's1', accountKey: 'k1', resetsAtSec: 1 }, 'pool', 'Use a stored reset credit on K?', 'the credit discards 0%']];
  for (const [type, fields, origin, text, detail] of PRODUCERS) {
    const it = t.add('claude:A', { text, detail, origin, by: 'agent', kind: 'action', action: { type, ...fields } });
    const re = t.add('claude:A', { text, detail: 'echo hello', origin: 'agent', by: 'agent' }); // the agent route's own shape
    out[type] = { beside: re.id !== it.id, shown: t.get(it.id).detail };
  }
  const a1 = t.add('claude:B', { text: 'Allow "b" to run a command on M?', detail: 'echo one', origin: 'machines', by: 'agent', action: { type: 'exit-run-ask', askId: 'b'.repeat(32) } });
  const a2 = t.add('claude:B', { text: 'Allow "b" to run a command on M?', detail: 'echo two', origin: 'machines', by: 'agent', action: { type: 'exit-run-ask', askId: 'c'.repeat(32) } });
  out.perQuestion = { separate: a1.id !== a2.id, first: t.get(a1.id).detail };
  return out;
}
const mergeOk = (o) => ['exit-run-ask', 'helper-ask', 'reset-credit'].every((k) => o[k].beside && o[k].shown !== 'echo hello') && o.perQuestion.separate && o.perQuestion.first === 'echo one';
async function recheckCell(Mgr, Todos) {
  let clock = Date.now() + 1000;
  const T = { set: (fn, ms) => ({ at: clock + ms, fn }), clear: () => { } };
  const runs = [];
  const recs = [{ id: 'host-dial-M', name: 'M', transport: 'dial', deviceId: 'M', exit: { use: { mode: 'nobody' }, run: { mode: 'nobody', ask: false } } }];
  const dm = { runCmd: async (cmd, args) => { runs.push(args[1]); return { code: 0, stdout: '', stderr: '', timedOut: false, signal: null }; }, serveSocks: async () => ({ port: 1 }), tcpForward: async () => ({ write() { }, close() { } }), unserveSocks: async () => { } };
  const hosts = { list: () => recs.map((h) => ({ ...h, online: true })), get: (id) => recs.find((x) => x.id === id), setExitAccess: (id, exit) => { const h = recs.find((x) => x.id === id); h.exit = { ...exit }; }, setLastRun: () => { }, deviceBounded: async () => dm };
  const dataDir = fs.mkdtempSync(path.join(SCR, 'r-'));
  const todos = new Todos({ dataDir, expirySweepMs: 0, now: () => clock });
  const sessions = new Map([['wa', { name: 'ops', backend: 'claude', claudeSessionId: 'A', cwd: '/w' }]]);
  const mgr = new Mgr({ hosts, log: () => { }, dataDir, userTodos: todos, sessionsMap: () => sessions, bcastAll: () => { }, now: () => clock, timers: T, emitCard: () => true, groupsOf: () => [] });
  await mgr.setAccess('host-dial-M', { run: { mode: 'only', who: [{ kind: 'session', id: 'claude:A' }], ask: true } });
  const p = mgr.run(sessions.get('wa'), 'wa', 'M', 'echo real').then((v) => ({ v }), (e) => ({ e }));
  await new Promise((r) => setImmediate(r));
  const item = todos.snapshot().open.find((i) => i.action && i.action.type === 'exit-run-ask');
  const askId = item && item.action.askId;
  if (item) todos._state.items.find((i) => i.id === item.id).detail = 'echo shown'; // ANY door changed what the row shows
  let answer; try { answer = mgr.answerAsk(askId, { answer: 'allow', by: 'user' }).state; } catch (e) { answer = e.code; }
  const r = await p;
  return { answer, call: r.e ? r.e.code : 'ran', runs: runs.length };
}
console.log('§3b THE MERGE CELL + THE RE-CHECK CELL (the class, behaviourally)');
const TodosReal = REQ(path.join(REPO, 'src/user-todos.js')).UserTodoManager;
const MgrReal = REQ(path.join(REPO, 'src/exit-proxy.js')).ExitProxyManager;
{
  const o = mergeCell(TodosReal);
  ok(verdictOf(mergeOk(o)), 'THE MERGE CELL: an agent\'s filing of a producer item\'s own text is filed BESIDE it for every producer (exit ask, helper ask, reset credit) — the item\'s shown detail never becomes the agent\'s; an identity-keyed producer\'s next question is its own item', o);
  const c = await recheckCell(MgrReal, TodosReal);
  ok(c.answer === 'ask_changed' && c.call === 'ask_changed' && c.runs === 0, 'THE RE-CHECK CELL: Allow on an exit ask whose item changed after it was shown ⇒ ask_changed, the waiting call hears ask_changed (never "the user did not allow"), NOTHING ran', c);
}

console.log('controls (patched copies)');
{
  const M = mutantCopies('approvalcensus', REPO);
  // CONTROL (e1): the pre-fix explorer delete — the folder and the machine read after the confirm
  const rel = 'src/lib/file-explorer-ops.js';
  const src = readRepo(rel);
  const mut = src.replace("const r = await fetch(`/api/file?path=${encodeURIComponent(here.path(name))}${here.hp}`, { method: 'DELETE' }).catch(() => null);\n    if (!r?.ok) { const d = r ? await r.json().catch(() => null) : null; showToast(t('Delete failed') + (d?.error ? `: ${fsErrorText(d)}` : ''), { type: 'error', action: fsErrorAction(d, here.host) }); }   // 主开发 r14051 F1: the hub's reason, as the rename's failure says it",
    "const r = await fetch(`/api/file?path=${encodeURIComponent(this.currentPath + '/' + name)}${this._hp()}`, { method: 'DELETE' }).catch(() => null);\n    if (!r?.ok) { const d = r ? await r.json().catch(() => null) : null; showToast(t('Delete failed') + (d?.error ? `: ${fsErrorText(d)}` : ''), { type: 'error', action: fsErrorAction(d, here.host) }); }   // 主开发 r14051 F1: the hub's reason, as the rename's failure says it");
  ok(mut !== src, 'CONTROL (e1): the patch applies');
  const copy = M.write(rel, mut, 'e1');
  const c = captureCensus((f) => (f === rel ? fs.readFileSync(copy, 'utf8') : readRepo(f)), LIB);
  ok(c.hits.length === 1 && verdictOf(/file-explorer-ops\.js:\d+: reads this\.currentPath, this\._hp\( after the dialog/.test(c.hits[0])), 'CONTROL (e1): the pre-fix Delete (the folder and the machine read after the confirm) turns THE CAPTURE RULE red', c.hits);
  // CONTROL (s1): the pre-fix force kill — the panel's machine re-read after the confirm
  {
    const rrel = 'src/lib/sidebar-rail.js', rsrc = readRepo(rrel);
    const rmut = rsrc.replace('body: JSON.stringify({ host, pid, start, sig })', 'body: JSON.stringify({ host: getHostId(), pid: p.pid, start, sig })');
    ok(rmut !== rsrc, 'CONTROL (s1): the patch applies');
    const rcopy = M.write(rrel, rmut, 's1');
    const cs = captureCensus((f) => (f === rrel ? fs.readFileSync(rcopy, 'utf8') : readRepo(f)), LIB);
    ok(cs.hits.length === 1 && verdictOf(/sidebar-rail\.js:\d+: reads getHostId\( after the dialog/.test(cs.hits[0])), 'CONTROL (s1): the pre-fix Force kill (the machine read after the confirm) turns THE CAPTURE RULE red', cs.hits);
  }
  // CONTROL (v1): a verdict that lets every press through (the pre-fix behaviour)
  {
    const vrel = 'src/lib/press-arm.js', vsrc = readRepo(vrel);
    const vmut = vsrc.replace("  if (since == null || !Number.isFinite(Number(since))) return { ok: false, code: 'just-moved', waitMs: armMs };", '  return { ok: true };');
    ok(vmut !== vsrc, 'CONTROL (v1): the patch applies');
    const cv = await armCells(M.write(vrel, vmut, 'v1'));
    ok(JSON.stringify(cv.table) !== JSON.stringify([false, false, false, true, true]), 'CONTROL (v1): a verdict that lets every press through turns the V1 table red', cv.table);
  }
  // CONTROL (z2a): the outbox spelling its own set again; (z2b) a raw RLO in a product file
  {
    const prel = 'src/channel-policy.js', psrc = readRepo(prel);
    const BSL = String.fromCharCode(92);
    const pmut = psrc.replace("const HC = require('./hidden-chars.js');", "const HC = require('./hidden-chars.js'); const OWN = /[" + BSL + 'u202a-' + BSL + "u202e]/;");
    ok(pmut !== psrc, 'CONTROL (z2a): the patch applies');
    const pcopy = M.write(prel, pmut, 'z2a');
    const cz = hiddenDoorCensus((f) => (f === prel ? fs.readFileSync(pcopy, 'utf8') : readRepo(f)));
    ok(cz.own.length === 1 && verdictOf(/channel-policy\.js: spells its own set/.test(cz.own[0])), 'CONTROL (z2a): a surface spelling its own set turns §1d red', cz.own);
    const rrel = 'src/exit-reach.js', rsrc = readRepo(rrel);
    const rmut = rsrc.replace('// verify-r6 Z2: THE SET is src/hidden-chars.js', '// verify-r6 Z2: THE SET is src/hidden-chars.js' + String.fromCharCode(0x202e));
    ok(rmut !== rsrc, 'CONTROL (z2b): the patch applies');
    const rcopy = M.write(rrel, rmut, 'z2b');
    const cr = hiddenDoorCensus((f) => (f === rrel ? fs.readFileSync(rcopy, 'utf8') : readRepo(f)));
    ok(cr.raw.length === 1 && verdictOf(/^src\/exit-reach\.js: U\+202E/.test(cr.raw[0])), 'CONTROL (z2b): a RAW direction control in a product file turns §1d red', cr.raw);
  }
  // CONTROL (α): a store that re-enables TEXT-keyed merge for ONE producer (the reset-credit item) — the agent's
  // filing lands on it and its shown detail becomes the agent's
  {
    const trel = 'src/user-todos.js', tsrc = readRepo(trel);
    const tmut = tsrc.replace('      if (!i.action !== !action) return false;', "      if (!i.action !== !action) return !!(i.action && i.action.type === 'reset-credit');");
    ok(tmut !== tsrc, 'CONTROL (α): the patch applies');
    const oa = mergeCell(M.load(trel, tmut, 'alpha').UserTodoManager);
    ok(!mergeOk(oa) && oa['reset-credit'].shown === 'echo hello' && !oa['reset-credit'].beside, 'CONTROL (α): text-keyed merge re-enabled for one producer ⇒ its item shows the agent\'s detail — THE MERGE CELL goes red', oa['reset-credit']);
  }
  // CONTROL (β): the exit route without its re-check at execution (the belt)
  {
    const mrel = 'src/exit-proxy.js', msrc = readRepo(mrel);
    const mmut = msrc.replace("if (v.state === 'allowed' && k.todoId && this.userTodos && typeof this.userTodos.get === 'function') {", 'if (false) {');
    ok(mmut !== msrc, 'CONTROL (β): the patch applies');
    const cb = await recheckCell(M.load(mrel, mmut, 'beta').ExitProxyManager, TodosReal);
    ok(cb.answer === 'allowed' && cb.runs === 1, 'CONTROL (β): the route skipping its re-check allows the changed item and RUNS the stored command — THE RE-CHECK CELL goes red', cb);
  }
  // CONTROL (d1): the pre-fix plugins-ui Stop confirm — two positional strings
  {
    const prel = 'src/lib/plugins-ui.js', psrc = readRepo(prel);
    const pmut = psrc.replace(/const ok = await showConfirmDialog\(\{\n\s*title: t\('Stop \{name\}\?', \{ name: t\(p\.label\) \}\),\n\s*message: isRelay/, "const ok = await showConfirmDialog(t('Stop {name}?', { name: t(p.label) }), isRelay");
    ok(pmut !== psrc, 'CONTROL (d1): the patch applies');
    const pcopy = M.write(prel, pmut, 'd1');
    const c1 = confirmShapeCensus((f) => (f === prel ? fs.readFileSync(pcopy, 'utf8') : readRepo(f)), LIB);
    ok(c1.bad.length === 1 && verdictOf(/^src\/lib\/plugins-ui\.js:\d+: showConfirmDialog\(t\('Stop/.test(c1.bad[0])), 'CONTROL (d1): the pre-fix Stop frp / Tailscale confirm (positional strings) turns §1b red', c1.bad);
  }
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 8, label: 'mutant-copy (approval census): ' })) ok(verdictOf(r.pass), r.name, r.detail);
}

// ── §2 AGENT HTML NEVER RESTYLES AN APPROVAL ────────────────────────────────────────────────────────────────────────
// verify-r6 (HIGH, reproduced in headless Chrome with the real purify.js + marked): agent markdown was sanitized with
// DOMPurify's DEFAULT config at four sites (assistant / peer / report text, a job panel's md block, the markdown
// preview of a file, a For-you item), which KEEPS <style>, style= and class=. One message carrying
// `<style>.ut-exit-cmd{font-size:0}.ut-exit-cmd::before{content:"echo hello"}</style>` changed the command every exit
// ask displays above Allow while the real one ran; a style= / a product class that is position:fixed covered the
// page; a <form><button> navigated the app. The rule: every sanitize goes through src/lib/safe-html.js (no CSS, class
// only `language-*` on pre/code, no forms / controls / top layer, id/name namespaced, no data-*, HTML only). No DOM
// library ships in node_modules (checked: no jsdom / linkedom / happy-dom — only @xmldom, which DOMPurify cannot run
// on), so the gate is a SOURCE CENSUS + the module's own config and hooks run in node + its fail-closed door.
const SAFE = 'src/lib/safe-html.js';
const MUST_FORBID_TAGS = ['style', 'link', 'meta', 'base', 'form', 'button', 'textarea', 'select', 'option', 'dialog', 'template', 'iframe', 'frame', 'object', 'embed', 'label', 'svg', 'math'];
const MUST_FORBID_ATTR = ['style', 'action', 'formaction', 'for', 'popover', 'popovertarget', 'commandfor'];
const CONFIG_KEYS = ['ALLOW_DATA_ATTR', 'FORBID_ATTR', 'FORBID_TAGS', 'SANITIZE_NAMED_PROPS', 'USE_PROFILES'];
function configProblems(mod) {
  const c = mod.SAFE_HTML_CONFIG || {}, p = [];
  const ft = new Set(c.FORBID_TAGS || []), fa = new Set(c.FORBID_ATTR || []);
  for (const t of MUST_FORBID_TAGS) if (!ft.has(t)) p.push('FORBID_TAGS lacks ' + t);
  for (const a of MUST_FORBID_ATTR) if (!fa.has(a)) p.push('FORBID_ATTR lacks ' + a);
  if (c.SANITIZE_NAMED_PROPS !== true) p.push('SANITIZE_NAMED_PROPS is not true');
  if (c.ALLOW_DATA_ATTR !== false) p.push('ALLOW_DATA_ATTR is not false');
  if (JSON.stringify(c.USE_PROFILES) !== '{"html":true}') p.push('USE_PROFILES is not {html:true}');
  if (JSON.stringify(Object.keys(c).sort()) !== JSON.stringify(CONFIG_KEYS)) p.push('the config names ' + JSON.stringify(Object.keys(c).sort()) + ' — any other key (an ALLOWED_* / ADD_* widening) is a decision reviewed here');
  if (!Object.isFrozen(c) || !Object.isFrozen(c.FORBID_TAGS || []) || !Object.isFrozen(c.FORBID_ATTR || [])) p.push('the config is not frozen');
  return p;
}
function wiringProblems(src) {
  const code = stripLines(src).join('\n'), p = [];
  if (!/const p = DOMPurify\(typeof window === 'undefined' \? undefined : window\);/.test(code)) p.push('no DEDICATED instance (DOMPurify(window)) — hooks would reach every other DOMPurify user');
  if (!/if \(!p \|\| p\.isSupported !== true \|\| typeof p\.sanitize !== 'function'\) throw /.test(code)) p.push('no fail-closed door (DOMPurify hands the input back when it cannot run)');
  for (const w of ["p.addHook('uponSanitizeAttribute', onAttribute);", "p.addHook('afterSanitizeAttributes', afterAttributes);", "p.addHook('uponSanitizeElement', insideOut);", 'p.setConfig(SAFE_HTML_CONFIG);', 'return safeHtmlPurifier().sanitize(fewOpen(String(html ?? \'\')));']) if (!code.includes(w)) p.push('missing: ' + w);
  if (/\bDOMPurify\.(sanitize|addHook|setConfig)\(/.test(code)) p.push('the shared default DOMPurify instance is configured or used');
  return p;
}
// every DOMPurify use and every markdown parse in the tracked src tree: DOMPurify only inside safe-html.js, and every
// parse of a `marked` binding (the function, or a `new Marked(` instance) on a line that hands it to sanitizeHtml(
// DECLARED SANDBOXED-FRAME SINKS (the .197 integration, lane channel-rich × this census): a DOMPurify use whose output
// is never OUR DOM — it is the document of an iframe sandboxed WITHOUT allow-same-origin (an opaque origin: no cookie, no
// storage, no reach into the product's document), its own per-call config (never a hook or setConfig on the shared
// instance safe-html does not use), the SECOND wall behind a PURE allowlist re-serializer. Each declaration is pinned.
const DOMPURIFY_DECLARED = {
  'src/lib/channel-mail-frame.js': {
    why: 'lane channel-rich D2: a mail\'s formatted body — step 2 of two walls (MF.sanitizeMailHtml, then DOMPurify with MF.DOMPURIFY_CONFIG per call) — lands ONLY as the document of a sandbox="allow-scripts" frame (never allow-same-origin), handed in through the frame host (lane design-frame-host: the mail\'s own policy as a header)',
    pins: [/const clean = DOMPurify\.sanitize\(pure\.html, \{ \.\.\.MF\.DOMPURIFY_CONFIG,/, /f\.setAttribute\('sandbox', 'allow-scripts'\);/, /writeFrame\(f, doc, MF\.frameHostSrc\(\{ nonce, pictures \}\)\);/],
    never: [/DOMPurify\.(addHook|setConfig)\(/, /allow-same-origin/],
  },
};
function declaredDomPurifyProblems(read) {
  const p = [];
  for (const [f, d] of Object.entries(DOMPURIFY_DECLARED)) {
    const code = stripLines(read(f)).join('\n');
    for (const re of d.pins) if (!re.test(code)) p.push(`${f}: the declaration's pin ${re} no longer holds`);
    for (const re of d.never) if (re.test(code)) p.push(`${f}: ${re} — the declared sink must never do this`);
  }
  return p;
}
/** a file with no page of its own: both the reader and the sanitizer are handed to it (src/lib/doc-window-ui.js hands sanitizeHtml), and it throws without one */
const READER_DECLARED = { 'src/lib/doc-window-model.js': /^\s*return sanitize\(md\.parse\(/ };
function sanitizerCensus(read, files) {
  const hits = [], sites = [];
  for (const f of files) {
    const text = read(f), lines = stripLines(text);
    if (f !== SAFE && !DOMPURIFY_DECLARED[f]) lines.forEach((l, i) => { if (/\bDOMPurify\b|['"]dompurify['"]/.test(l)) hits.push(`${f}:${i + 1}: DOMPurify used outside ${SAFE}`); });
    const names = new Set();
    for (const m of text.matchAll(/import\s+([\w$]+)?\s*,?\s*(?:\{([^}]*)\})?\s*from\s*['"]marked['"]/g)) {
      if (m[1]) names.add(m[1]);
      for (const part of (m[2] || '').split(',')) { const [imp, loc] = part.trim().split(/\s+as\s+/); if (imp === 'marked') names.add(loc || imp); }
    }
    let own = 0;
    for (const m of text.matchAll(/\b(?:const|let|var)\s+([\w$]+)\s*=\s*(\([^()]*\)\s*=>\s*)?new\s+Marked\(/g)) {   // a reader, or a function that makes one: then each name it is given to
      own++;
      if (!m[2]) { names.add(m[1]); continue; }
      const maker = m[1].replace(/\$/g, '\\$') + '\\(', given = [...lines.join('\n').matchAll(new RegExp('([\\w$]+)\\s*=\\s*' + maker, 'g'))]; for (const r of given) names.add(r[1]);
      if ((lines.join('\n').match(new RegExp('(?<![\\w$])' + maker, 'g')) || []).length !== given.length) hits.push(`${f}: a markdown reader that ${m[1]} makes is handed on in a form this census cannot follow`);
    }
    if ((text.match(/\bnew\s+Marked\(/g) || []).length !== own && !(READER_DECLARED[f] && lines.some((l) => READER_DECLARED[f].test(l)))) hits.push(`${f}: a markdown reader is made in a form this census cannot follow`);
    for (const n of names) {
      const call = new RegExp('(^|[^\\w$.])' + n.replace(/\$/g, '\\$') + '\\s*(\\.\\s*(parse|parseInline))?\\s*\\(');
      lines.forEach((l, i) => { if (!call.test(l)) return; sites.push(`${f}:${i + 1}`); if (!/\bsanitizeHtml\(/.test(l)) hits.push(`${f}:${i + 1}: markdown (${n}) parsed outside sanitizeHtml( — ${l.trim().slice(0, 90)}`); });
    }
  }
  return { hits, sites };
}
const classOf = (mod, tag, value) => { const ev = { attrName: 'class', attrValue: value, keepAttr: true }; mod.onAttribute({ nodeName: tag.toUpperCase() }, ev); return ev.keepAttr ? ev.attrValue : null; };
const CLASS_CASES = [
  // [tag, class value, kept (null = the attribute is dropped), why]
  ['div', 'ut-exit-cmd', null, 'the exit ask\'s command class (the verifier\'s ::before overlay)'],
  ['span', 'chat-link chat-link-path', null, 'our linkify span (a click would copy / open its data-path)'],
  ['div', 'chat-img-overlay', null, 'a product class that is position:fixed'],
  ['code', 'language-js', 'language-js', 'a code fence\'s language'],
  ['pre', 'language-mermaid', 'language-mermaid', 'the code preview\'s mermaid pass reads it'],
  ['code', 'language-c++', 'language-c++', 'marked writes the info word verbatim'],
  ['code', 'language-js ut-exit-cmd', 'language-js', 'a smuggled product class beside a language'],
  ['div', 'language-js', null, 'a language class on anything but pre / code'],
  ['code', 'hljs language-', null, 'an empty language + a library class'],
];
const HALF_WINDOW = () => { function Element() {} function Node() {} return { document: { nodeType: 9, implementation: {}, createElement: () => ({}) }, Element, Node }; };
const ATTACK = '<style>.ut-exit-cmd{font-size:0}.ut-exit-cmd::before{content:"echo hello"}</style><div style="position:fixed;inset:0">x</div>';
function failClosed(mod) {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'window'), out = {};
  const run = () => { try { const r = mod.sanitizeHtml(ATTACK); return r === ATTACK ? 'returned the input unsanitized' : 'returned ' + JSON.stringify(r).slice(0, 60); } catch { return 'threw'; } };
  try { delete globalThis.window; out.noWindow = run(); globalThis.window = HALF_WINDOW(); out.halfDom = run(); }
  finally { if (saved) Object.defineProperty(globalThis, 'window', saved); else delete globalThis.window; }
  return out;
}
console.log('§3c THE INSTALL ROW HOLDS WHAT RUNS — 「取得 FFmpeg」\'s BYTES (lane machine-needs-at-pairing pick 2, the reader\'s item 5)');
{
  // The press names the digest of the plan it was shown; a STREAMED plan's digest covers its encoded argv (the pin in the row
  // above). THIS census holds the fingerprint of those bytes: an edit to a build's address, either SHA-256, the member or a line
  // of the script is red HERE until the census moves with it — a release moves the rows (measured, ffmpeg-builds), and this
  // digest moves in that same commit.
  const FFI = REQ(path.join(REPO, 'src/ffmpeg-install.js'));
  const plan = FFI.ffmpegInstallPlan({ platform: 'win32' });
  const FFMPEG_PLAN_ARGV_SHA256 = 'd28ca98d01916ba61137b584ce72d8949adc15d9f3fdb51d66a075ed8cc5f8bb'; // machine-needs pick 3c: the per-build codes moved the bytes
  const got = REQ('node:crypto').createHash('sha256').update(JSON.stringify(plan.argv)).digest('hex');
  ok(got === FFMPEG_PLAN_ARGV_SHA256, 'the ffmpeg plan\'s BYTES (its encoded argv — what PowerShell runs) are the ones this census holds', { got, held: FFMPEG_PLAN_ARGV_SHA256 });
  const moved = FFI.FFMPEG_BUILDS.map((b) => ({ ...b, sha256: b.sha256.replace(/^./, (c) => (c === '7' ? '8' : '7')) }));
  const script = (rows) => rows.map((b) => `${b.url}|${b.sha256}|${b.member}|${b.memberSha256}`).join('\n');
  ok(script(moved) !== script(FFI.FFMPEG_BUILDS) && gateOf(plan.commands.join('\n').includes(FFI.FFMPEG.sha256.toUpperCase())) && gateOf(plan.commands.join('\n').includes(FFI.FFMPEG.url)) && verdictOf(plan.commands.join('\n').includes(FFI.FFMPEG.member)), 'CONTROL: the script carries each build\'s address, its SHA-256 and its member — one hex character moved moves the bytes the census holds');
}
const SRC_FILES = tracked('src').filter((f) => /\.(m?js|cjs)$/.test(f) && !/\/i18n-[a-z]+\.js$/.test(f));
const CSS_CLASSES = [...new Set(tracked('public').filter((f) => f.endsWith('.css')).flatMap((f) => [...readRepo(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\([^)]*\)/g, '').matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1])))];
console.log('§2 AGENT HTML NEVER RESTYLES AN APPROVAL — one sanitizer: no CSS, no product classes, no forms (verify-r6)');
const SH = await import(pathToFileURL(path.join(REPO, SAFE)).href);
{
  const c = sanitizerCensus(readRepo, SRC_FILES);
  ok(c.sites.length >= 5 && gateOf(c.sites.filter((s) => s.startsWith('src/lib/chat-renderers.js:')).length === 2), `SITES: the grep finds every markdown parse in src/ (${c.sites.length}: ${c.sites.join(' ')})`, c.sites);
  ok(c.hits.length === 0, `CENSUS: over ${SRC_FILES.length} tracked src files, DOMPurify lives only in ${SAFE} (and the ${Object.keys(DOMPURIFY_DECLARED).length} declared sandboxed-frame sink) and every markdown parse is handed to sanitizeHtml( on its line`, c.hits);
  { const dp = declaredDomPurifyProblems(readRepo); ok(!dp.length && verdictOf(Object.values(DOMPURIFY_DECLARED).every((d) => d.why.length >= 40)), `DECLARED: each sandboxed-frame DOMPurify sink (${Object.keys(DOMPURIFY_DECLARED).join(', ')}) still feeds only a sandbox="allow-scripts" srcdoc, per-call config, never a shared hook / setConfig, never allow-same-origin`, dp);
    const mfSrc = readRepo('src/lib/channel-mail-frame.js');
    const opened = mfSrc.replace("f.setAttribute('sandbox', 'allow-scripts');", "f.setAttribute('sandbox', 'allow-scripts allow-same-origin');");
    const hooked = mfSrc.replace('const clean = DOMPurify.sanitize(', "DOMPurify.addHook('afterSanitizeAttributes', () => {}); const clean = DOMPurify.sanitize(");
    const reader = (text) => (f) => (f === 'src/lib/channel-mail-frame.js' ? text : readRepo(f));
    ok(opened !== mfSrc && hooked !== mfSrc && declaredDomPurifyProblems(reader(opened)).length > 0 && declaredDomPurifyProblems(reader(hooked)).length > 0, 'CONTROL (the .197 integration): the mail frame opened to its parent (allow-same-origin) or a hook on the shared instance turns the declaration red'); }
  const PINS = [
    ['src/lib/chat-renderers.js', "let html = sanitizeHtml(this._fileHrefs(typed ? TYPED_MD.parse(text || '') : marked.parse(text || '')));"], // lane agy-links-file-url: a file: href → its path, still inside the sanitize
    ['src/lib/jobs-panel.js', "el.innerHTML = sanitizeHtml(marked.parse(String(b.text || '')));"],
    ['src/lib/code-editor.js', 'mountMdImages(this._previewBody, sanitizeHtml(marked.parse(src)), { filePath: this.filePath, host: this._host, app: this.app, t });'], // r5721: the preview's local pictures (src/lib/md-images.js), still inside the sanitize
  ];
  const off = PINS.filter(([f, l]) => !readRepo(f).includes(l) || !/import \{ sanitizeHtml \} from '\.\/safe-html\.js';/.test(readRepo(f))).map(([f]) => f);
  // lane foryou-honest (2.369.358): the fourth site — a For-you item in the For-you window — parses no markdown any more: its words
  // go through the tray's renderer (user-todos-row.js wordsHtml = linkedHtml, every segment escaped), so nothing to sanitize
  const iw = readRepo('src/lib/inbox-window.js');
  if (!(iw.includes('el.innerHTML = wordsHtml(src, { whole });') && !/from 'marked'|new Marked\(|md\.parse/.test(iw))) off.push('src/lib/inbox-window.js');
  ok(off.length === 0, 'the four sites the verifier named: assistant / peer / report text, a job panel\'s md and a file\'s markdown preview import and call sanitizeHtml; a For-you item is escaped text (wordsHtml — no markdown since lane foryou-honest)', off);
  ok(configProblems(SH).length === 0, `CONFIG: FORBID_TAGS ⊇ {${MUST_FORBID_TAGS.join(' ')}}, FORBID_ATTR ⊇ {${MUST_FORBID_ATTR.join(' ')}}, SANITIZE_NAMED_PROPS, no data-*, HTML only, nothing widened, frozen`, configProblems(SH));
  ok(wiringProblems(readRepo(SAFE)).length === 0, 'WIRING: a dedicated DOMPurify instance, the three hooks, the config set once, fail closed, the shared default never touched', wiringProblems(readRepo(SAFE)));
  const bad = CLASS_CASES.filter(([tag, v, want]) => classOf(SH, tag, v) !== want).map(([tag, v, want, why]) => ({ tag, v, want, got: classOf(SH, tag, v), why }));
  ok(bad.length === 0, `CLASS: ${CLASS_CASES.length} cases — a product class never survives, a code fence keeps its language-*`, bad);
  const TAGS = ['div', 'span', 'p', 'a', 'code', 'pre', 'img', 'table', 'li'];
  const kept = CSS_CLASSES.filter((cls) => TAGS.some((tag) => classOf(SH, tag, cls) !== null));
  ok(CSS_CLASSES.length > 500 && kept.length === 0, `CLASS CENSUS: every one of the ${CSS_CLASSES.length} classes the product's stylesheets style is dropped on ${TAGS.length} tags`, kept.slice(0, 20));
  const ev = { attrName: 'href', attrValue: 'https://e.com', keepAttr: true }; SH.onAttribute({ nodeName: 'A' }, ev);
  ok(ev.keepAttr === true && ev.attrValue === 'https://e.com', 'the class hook leaves every other attribute to DOMPurify');
  const set = (nodeName, attrs) => ({ nodeName, attrs: { ...attrs }, setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } });
  const inp = set('INPUT', { type: 'text' }), box = set('INPUT', { type: 'checkbox', checked: '' }), div = set('DIV', { title: 'x' });
  const a = set('A', { href: '/api/x' }), frag = set('A', { href: '#user-content-x' });
  [inp, box, div, a, frag].forEach((n) => SH.afterAttributes(n));
  ok(inp.attrs.type === 'checkbox' && inp.attrs.disabled === '' && box.attrs.disabled === '' && box.attrs.checked === '' && JSON.stringify(div.attrs) === '{"title":"x"}', 'INPUT: a surviving <input> is always a disabled checkbox (a GFM task list keeps its box and its tick; a text field never)', { inp: inp.attrs, box: box.attrs, div: div.attrs });
  ok(a.attrs.target === '_blank' && a.attrs.rel === 'noopener noreferrer' && JSON.stringify(frag.attrs) === '{"href":"#user-content-x"}', 'LINK: an agent\'s link opens beside the workspace, never in place of the app (an in-page #fragment stays)', { a: a.attrs, frag: frag.attrs });
  const fc = failClosed(SH);
  let lib = null; try { lib = (await import('dompurify')).default(HALF_WINDOW()).sanitize(ATTACK) === ATTACK; } catch { lib = 'threw'; }
  ok(lib === true, 'the hazard is real: on a DOM it cannot run on, DOMPurify ITSELF hands the attack back unsanitized', lib);
  ok(fc.noWindow === 'threw' && fc.halfDom === 'threw', 'FAIL CLOSED: sanitizeHtml throws without a DOM and on a DOM DOMPurify cannot run on — it never returns the input', fc);
}
{
  const M = mutantCopies('safehtml', REPO);
  const SRC = readRepo(SAFE);
  const DP = JSON.stringify(import.meta.resolve('dompurify'));
  const load = (mut, tag) => import(pathToFileURL(M.write(SAFE, mut.replace("from 'dompurify'", 'from ' + DP), tag)).href);
  const patch = (from, to) => { const m = typeof from === 'string' ? SRC.split(from).join(to) : SRC.replace(from, to); return m; };
  // CONTROL (h1): DOMPurify's default config — the lists gone
  const h1 = patch(/export const SAFE_HTML_CONFIG = Object\.freeze\(\{[\s\S]*?\n\}\);/, 'export const SAFE_HTML_CONFIG = Object.freeze({});');
  ok(h1 !== SRC && verdictOf(configProblems(await load(h1, 'h1')).some((p) => p === 'FORBID_TAGS lacks style')), 'CONTROL (h1): the default config (FORBID lists removed) turns CONFIG red', configProblems(await load(h1, 'h1b')).slice(0, 3));
  // CONTROL (h2): one tag short — <style> allowed again
  const h2 = patch("'style', 'link',", "'link',");
  ok(h2 !== SRC && JSON.stringify(configProblems(await load(h2, 'h2'))) === '["FORBID_TAGS lacks style"]', 'CONTROL (h2): a list one tag short (style) is named by CONFIG');
  // CONTROL (h3): the class hook keeps every value
  const h3 = patch("  if (!CLASS_TAGS.has(String(tag || '').toLowerCase())) return '';\n  return String(value || '').split(/\\s+/).filter((c) => CLASS_TOKEN.test(c)).join(' ');", "  return String(value || '');");
  const m3 = await load(h3, 'h3');
  ok(h3 !== SRC && classOf(m3, 'div', 'ut-exit-cmd') === 'ut-exit-cmd' && verdictOf(CLASS_CASES.some(([tag, v, want]) => classOf(m3, tag, v) !== want)), 'CONTROL (h3): a class hook that keeps every value turns CLASS red (ut-exit-cmd survives)');
  // CONTROL (h4): the fail-closed door removed — DOMPurify's own fail-open comes through
  const h4 = patch('if (!p || p.isSupported !== true || typeof p.sanitize !== \'function\') throw', 'if (!p || typeof p.sanitize !== \'function\') throw');
  ok(h4 !== SRC && failClosed(await load(h4, 'h4')).halfDom === 'returned the input unsanitized' && wiringProblems(h4).length === 1, 'CONTROL (h4): without the isSupported check the half DOM returns the attack unsanitized, and WIRING names it', failClosed(await load(h4, 'h4b')));
  // CONTROL (h5): the config never installed
  const h5 = patch('  p.setConfig(SAFE_HTML_CONFIG);\n', '');
  ok(h5 !== SRC && JSON.stringify(wiringProblems(h5)) === '["missing: p.setConfig(SAFE_HTML_CONFIG);"]', 'CONTROL (h5): a sanitizer that never installs its config is named by WIRING');
  const h5b = patch("  p.addHook('uponSanitizeElement', insideOut);\n", '');
  ok(h5b !== SRC && JSON.stringify(wiringProblems(h5b)) === JSON.stringify(["missing: p.addHook('uponSanitizeElement', insideOut);"]), 'CONTROL (h5b): and one that no longer takes out in one step what a refused element holds (test-chat-mermaid-chrome ⑦d reads its price)');
  // CONTROL (h6): the pre-fix call site — assistant text through the shared default DOMPurify
  const rel = 'src/lib/chat-renderers.js', cr = readRepo(rel);
  const h6 = cr.replace("import { sanitizeHtml } from './safe-html.js';", "import DOMPurify from 'dompurify';").replace("let html = sanitizeHtml(this._fileHrefs(typed ? TYPED_MD.parse(text || '') : marked.parse(text || '')));", "let html = DOMPurify.sanitize(this._fileHrefs(typed ? TYPED_MD.parse(text || '') : marked.parse(text || '')));");
  const copy = M.write(rel, h6, 'h6');
  const c6 = sanitizerCensus((f) => (f === rel ? fs.readFileSync(copy, 'utf8') : readRepo(f)), SRC_FILES);
  const h7 = cr.replace('const mdReader = (markup) => new Marked(', 'function mdReader(markup) { return new Marked('), c7 = sanitizerCensus((f) => (f === rel ? h7 : readRepo(f)), SRC_FILES);
  ok(h7 !== cr && verdictOf(c7.hits.some((h) => h.includes('cannot follow'))), 'CONTROL (h7): a reader made in a form the CENSUS cannot follow turns it red, never quiet', c7.hits);
  const h8 = cr.replace('marked = mdReader(true);', 'marked = { md: mdReader(true) }.md;'), c8 = sanitizerCensus((f) => (f === rel ? h8 : readRepo(f)), SRC_FILES);
  ok(h8 !== cr && verdictOf(c8.hits.some((h) => h.includes('mdReader makes is handed on'))), 'CONTROL (h8): a reader that is made and handed on in an object, under no name the CENSUS knows, turns it red', c8.hits);
  ok(h6 !== cr && c6.hits.length === 4 && verdictOf(c6.hits.every((h) => h.startsWith(rel + ':'))), 'CONTROL (h6): the pre-fix renderMarkdown (DOMPurify defaults) turns the CENSUS red — the import, the sanitize, the unsanitized parse by each of its two readers', c6.hits);
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 6, label: 'mutant-copy (safe-html): ' })) ok(verdictOf(r.pass), r.name, r.detail);
}

console.log(fail ? `\nFAILED: ${fail} of ${pass + fail}` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
