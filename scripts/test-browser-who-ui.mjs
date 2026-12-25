#!/usr/bin/env node
// "WHO CAN USE IT", SEEN (2026-09-27 — the owner's report, a Chinese UI: the Agent browser panel's "谁能使用" was a native
// dropdown of every live session, no Task Group, ONE choice). The cell is now a LIST (chips + 更改…) and the dialog is the
// principal picker. This suite drives both on a real page over a scratch server:
//
//   · a scratch COPY of the working tree (its own data/ and HOME, its own bundle), a stub `claude` behind the REAL
//     chat-wrapper for four live sessions, a fake agent-browser 0.38.1 on the server's PATH (the lease the "will lose it"
//     sentence counts is real), three Task Groups made through the real route; 36 more roster rows ride the page's
//     `active-sessions` frames (display-only: 40 sessions — three under 运维管理, four under Studio大开发, two on
//     another machine, one shell, the rest loose) — every row the suite PICKS is a real live session;
//   · zh at 1280×800 (the panel window 860 px), DejaVu Sans (the Actions runner's face), `vs-onboarded` pre-set:
//     ① the row reads 所有 agent (lane everyone-principal: the All chip — the old 我的所有会话), has NO <select>, and 更改…
//        is the house text button;
//     ② mirror-193's recipe: a write lands while the panel's copy is HELD stale (its housekeeping answers replayed) — the
//        dialog still draws the SERVER's list (a fresh GET …/use);
//     ③ type "Studio" ⇒ the Task Group row comes first; two groups picked with the keyboard (↓ Enter), one session with the
//        mouse, a chip removed with the mouse ⇒ the "will lose it" sentence for the seeded lease outside the draft;
//     ④ Save ⇒ ONE PATCH carrying `session:<webui id>` rows + the `base` it read; the toast 谁能使用 work：…; the lease gone;
//     ⑤ a SECOND page (≤ 768 px) had the row open: its unchanged chip is the SAME node after the broadcast (keyed in place),
//        the rest fold into "+N more" (the dictionary's zh word — 2.369.195's 另有 N 个, one key, one word);
//     ⑥ the 409 leg: a write between open and Save ⇒ the sentence, the dialog re-opened on the list as it is now;
//     ⑦ the empty list refused in place (no request); the remote sessions absent, the sentence present;
//     ⑨ (2026-09-28, the naive-user verifier) the phone at 360 px in zh / ja / en with BOTH notes shown (a lease the
//        empty list would take + the empty list refused): each a real line (glyph drawn, sentence in its own span, inside
//        the dialog, never over the other / the remote line / the footer); an in-page control puts the sentence back in
//        the glyph's span and the judge fails it;
//     ⑩ (lane everyone-principal, 2026-10-02) ALL AGENTS picked, zh: the dialog's FIRST row (no radios any more) picked with
//        a real mouse beside a list ⇒ its chip first, the kept sentence, ONE PATCH {mode:'all', who:[the list]}, the row
//        reads 所有 agent（另有 1 行）; re-opened with All + the kept row picked; its chip's ✕ ⇒ {mode:'only'} = the list restored;
//     ⑧ ja and en once each; the RECT CENSUS at 860 px (the panel) and 360 px (the dialog on a phone: picker rows ≥ 40 px,
//        chips ≥ 36 px, nothing past its cell or the viewport, no sideways scroll).
//     ⑪ (row B-98ea lane A — a linked VibeSpace may use a browser profile its owner ticks for it; the coordinator's take follows
//        PICTURES) the linked doors refuse while a hub has no sign-in (open_instance), so a SECOND hub, sign-in ON, boots through
//        the suite's ONE server start (bootServer — one spawn site in this file) from a second copy of the tree under the suite's
//        own scratch root (its own data/ and HOME there, ended by the same cleanup; its address the env road of
//        src/server/instance-url.js, VIBESPACE_PUBLIC_URL), and a THIRD tab of the SAME Chrome drives it, zh and en. The link is made
//        through the product's doors only: the dialog's mint, then the other side's pair (the code decoded by src/peer-link.js
//        decodeCode, a fresh vslk_ secret, its sha256 the proof). Each scene asserted by its words and shot as a PNG:
//        S1 the name TYPED in its box at the mint and the code shown (20-*); S2 the standing link TICKED, its box checked and the
//        hand-over sentence under it (21-*); S3 End link pressed, the link's row gone after the press (22-*); S4 the «not written»
//        answer End link gives when the profiles' rows could not be cleared — A PLANT, said in its file name and its words
//        (主开发 r10441 (a): each End's confirm pressed until the press lands, its reply read before its row, a reload named, the
//        link's going read from the hub's own links door as well as from the page):
//        data/grants.json written unparsable while the hub is down, the hub started again over it (24-*-PLANT). TWO SCENES NEED
//        LANE B's commits (the browser route's four bracket helpers exported, resolveUseRows passing a {kind:'peer'} row): S2b the
//        tick SAVED and read back (21b-*) and S5 a holder's newest commands in «Linked VibeSpaces» after three asks of its
//        conversation (23-*), and S5b (row B-98ea unit 2b) «Watch» on that row, pressed: the owner's own window of the holder, watch only (23b-*);
//        主开发 r8932 (3): that window kept in the layout with its names, the page reloaded (23c-*), and one replayed with none reads them
//        from the links list.
//        The two lift BY THE FACT, read from the tree the hub runs (never a flag or an env word); while it does not
//        hold, ONE named skip line each says which part is missing.
//        S7 (主开发 r12194 / r12199 / r12201 / r12229 / r12260, form A) THE ASKING SIDE: S7a ALWAYS RUNS, one hub of the suite's own (the
//        asking one: no sign-in, the loopback) — «Linked VibeSpaces» on a hub with no link = its heading and «Add a linked VibeSpace…»
//        only (25-zh-asking-no-link), the lifted setting's row in Settings (27-zh-settings-private-addresses), and the RED: today's
//        panel in that hub's copy — no button. S7b, the two-hub leg, ONLY where the row names VS_WHO_LINK_ADDRESS (this machine's
//        own private IPv4, checked against its interfaces): an owning hub, sign-in ON (a pass made at runtime), listening on that ONE
//        address (the asking side's fence refuses the loopback by law, r7199 (e)); the code pasted, its words the other side's own,
//        Add, the link standing, Remove — no picture and no output line naming the address on ANY path (主开发 r12264 / r12480 M2: one
//        masker over the suite, its planted control; the owning tab blank before its hub ends); each read and press waits on the FACT
//        (the panel's loads answered, the box unchanged over consecutive frames — r12480); every other hub keeps the
//        loopback host it is handed; where the row
//        names no such address S7b is SKIPPED BY NAME (a partial row there, never green).
//     ⑫ (row B-456e, 主开发 r10248 (2): THE LIST, the owner's PICTURES) a THIRD hub through the same server start, from a third
//        copy of the first tree under the scratch root, no sign-in, and a FOURTH tab. Before any plant an empty list shows NOTHING
//        AT ALL (no field in the housekeeping answer, no heading, no row). THE PLANT (said in its words and its pictures' names):
//        the hub stopped, a browser stand-in on the profile's own folder with its launch mark and no hub id (the copy's and the
//        update's case), the hub started again — its start scan lists ONE browser and ends nothing. The panel with ONE row: the
//        profile's name, whose it may be in words, no process number (30-*-PLANT); the confirm saying whose it may be (31-*-PLANT);
//        zh Cancel ends nothing; en «End it» ends exactly that browser by its identity, the hub and the page say so, the list
//        empties (32-en-*); a fresh zh load shows nothing of it (32-zh-*).
// Artifacts: PNG + JSON per leg under <tmpdir>/vibespace-who-shots/run-<pid>-<time>/ (the newest three kept;
// VIBESPACE_WHO_SHOTS names another root; else the kit's VS_UI_SHOTS_DIR, under its test-browser-who-ui/). SKIPs without chrome,
// dtach or DejaVu Sans. Run: node scripts/test-browser-who-ui.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, scratchHome, freePort, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, deadPort, CHROME_STORE, CHROME_QUIET, chromeBelt, anchored } from './scratch.mjs';
import { verdictOf as linkedVerdict } from './lib/check.mjs';   // the linked legs' conditions read as one verdict each (a value that is no boolean never throws)
import { frontState, becameFront, frontShot } from './cdp-front-shot.mjs';   // a picture is of the page in front (r1125)
import { verdictOf, gateOf } from './lib/check.mjs';
import { suiteBirths } from './lib/suite-births.mjs';   // B-a2fc (主开发 r16016): what the stand-in below starts is held by its own birth, pid AND start, and ended by it
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 S1 (主开发 r9296 / r9519, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 S1 follow (主开发 r9608): the starts' own temp folder
// B-1279 S1 follow (主开发 r9608, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private
// /tmp/vt-XXXXXX lies under no root a start names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-browser-who-ui'); fs.chmodSync(SCRUB_TMP, 0o700);
const DEAD_CDP = await deadPort(); // the fake's cdp-url: a port the kernel just released, never a fixed one (§81)
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop names for the server this suite boots (test-architecture §57)
const require = createRequire(import.meta.url);
const { WebSocket } = require('ws');

let pass = 0, fail = 0, skipped = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1800) : '')); } return !!c; };
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 80) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { const v = await pred(); if (v) return v; } catch { } await sleep(every); } try { return await pred(); } catch { return null; } };
const J = (x) => JSON.stringify(x);
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const zhDict = (await import('../src/lib/i18n-zh.js')).default;
const jaDict = (await import('../src/lib/i18n-ja.js')).default;
const tr = (lang, k, p) => { let s = (lang === 'zh' ? zhDict[k] : lang === 'ja' ? jaDict[k] : null) || k; if (p) s = s.replace(/\{(\w+)\}/g, (m, x) => (p[x] !== undefined ? String(p[x]) : m)); return s; };
const WHO_MODEL = await import('../src/lib/browser-who-model.js');   // ⑪: the hand-over sentence, worded as the page words it
const PLINK = require('../src/peer-link.js');                       // ⑪: the other side's half — decodeCode, LINK_SECRET_RE

const ROOT = scratch('who-ui');
fs.mkdirSync(ROOT, { recursive: true });
const BORN = suiteBirths(ROOT, ok);   // the stand-in writes the birth of what it starts there; the end of the suite reads them all
// the pictures' root: a person's VIBESPACE_WHO_SHOTS first, else the kit's VS_UI_SHOTS_DIR (one folder for every chrome suite: this
// suite's own name under it), else the temp folder
const SHOTS_ROOT = process.env.VIBESPACE_WHO_SHOTS ? path.resolve(process.env.VIBESPACE_WHO_SHOTS)
  : process.env.VS_UI_SHOTS_DIR ? path.join(path.resolve(process.env.VS_UI_SHOTS_DIR), 'test-browser-who-ui')
    : path.join(os.tmpdir(), 'vibespace-who-shots');
const SHOTS = path.join(SHOTS_ROOT, `run-${process.pid}-${Date.now()}`);
fs.mkdirSync(SHOTS, { recursive: true });
try { const runs = fs.readdirSync(SHOTS_ROOT).filter((d) => /^run-\d+-\d+$/.test(d)).sort((a, b) => Number(b.split('-')[2]) - Number(a.split('-')[2])); for (const d of runs.slice(3)) fs.rmSync(path.join(SHOTS_ROOT, d), { recursive: true, force: true }); } catch { }
console.log(`artifacts: ${SHOTS}`);

const procs = new Set();
let HOME_DIR = null;
function cleanup() {
  for (const p of procs) { try { p.kill('SIGKILL'); } catch { } }
  for (const r of [ROOT, HOME_DIR]) if (r) { try { endRootedProcesses(r); } catch { } }
  for (const r of [ROOT, HOME_DIR]) if (r) { try { fs.rmSync(r, { recursive: true, force: true }); } catch { } }
}
BORN.arm(cleanup);   // every road out (an exit, a throw, a signal: 130): the stand-in's own and this suite's children (the hub, its Chrome, what runs under them) are ended first, by number and start; the ends above run after it, over what is left

// ── in the page: the roster's extra rows ride every active-sessions frame; every fetch is recorded; the panel's copy can be HELD ──
function PAGE_WRAPPERS() {
  const S = (window.__who = { calls: [], holdHK: false, lastHK: null, stubs: [], keepAnswers: false, answers: [] });
  const realFetch = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const url = String((input && input.url) || input);
    const method = String((init && init.method) || 'GET').toUpperCase();
    let body = null; try { body = init && typeof init.body === 'string' ? JSON.parse(init.body) : null; } catch { body = null; }
    S.calls.push({ url, method, body, at: Date.now() });
    // ⑪ (the linked hub's tab only): what the linked doors and a profile's writes ANSWERED — the status and the body the page read
    if (S.keepAnswers && (/\/api\/peer-link\//.test(url) || (method !== 'GET' && /\/api\/browser\/profiles\//.test(url)))) {
      const r = await realFetch(input, init);
      let b = null; try { b = await r.clone().json(); } catch { b = null; }
      S.answers.push({ url, method, status: r.status, body: b, at: Date.now() });
      return r;
    }
    if (/\/api\/browser\/housekeeping(\?|$)/.test(url) && method === 'GET') {
      // ⑬ (r14992): the re-read HELD BACK — every list GET waits on the leg's gate, then asks the hub (late, never a stale copy)
      if (S.gateHK) { S.hkWaiting = (S.hkWaiting || 0) + 1; await S.gateHK; S.hkLanded = (S.hkLanded || 0) + 1; }
      // mirror-193's recipe: the panel's copy HELD a frame (many frames) behind the server
      if (S.holdHK && S.lastHK) return new Response(S.lastHK, { status: 200, headers: { 'Content-Type': 'application/json' } });
      const r = await realFetch(input, init);
      try { S.lastHK = await r.clone().text(); } catch { }
      return r;
    }
    return realFetch(input, init);
  };
  const Real = window.WebSocket;
  const rewrite = (e) => {
    if (typeof e.data !== 'string' || !e.data.startsWith('{"type":"active-sessions"')) return e;
    try { const d = JSON.parse(e.data); d.sessions = [...(d.sessions || []), ...S.stubs]; return new MessageEvent('message', { data: JSON.stringify(d) }); } catch { return e; }
  };
  window.WebSocket = class extends Real {
    set onmessage(fn) { super.onmessage = fn ? (e) => fn.call(this, rewrite(e)) : null; }
    get onmessage() { return super.onmessage; }
  };
}
const FONT_SOURCE = "document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.id = 'vs-who-face'; st.textContent = \"html, body, button, input, select, textarea { font-family: 'DejaVu Sans', sans-serif !important; }\"; document.head.appendChild(st); });";

// ── THE RECT CENSUS (in the page): every chip, row and button inside its cell and the viewport; no sideways overflow ──
function RECTS(o) {
  const out = { problems: [], n: 0 };
  const R = (b) => ({ x: Math.round(b.left), y: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) });
  const shown = (el) => { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return false; const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
  const inside = (a, c, slack = 1, h = false) => a.left >= c.left - slack && a.right <= c.right + slack && (h || (a.top >= c.top - slack && a.bottom <= c.bottom + slack));
  const vp = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  // a pair's third element {h:true}: HORIZONTAL containment only — rows inside a vertical scroller are clipped by design
  for (const [cellSel, partSel, opt] of o.pairs) {
    const h = !!(opt && opt.h);
    for (const cell of document.querySelectorAll(cellSel)) {
      if (!shown(cell)) continue;
      const cb = cell.getBoundingClientRect();
      if (o.viewport && !inside(cb, vp)) out.problems.push(`${cellSel} past the viewport ${J2(R(cb))} (vw ${innerWidth})`);
      if (cell.scrollWidth > cell.clientWidth + 1) out.problems.push(`${cellSel} overflows sideways (${cell.scrollWidth} > ${cell.clientWidth})`);
      for (const el of cell.querySelectorAll(partSel)) {
        if (!shown(el)) continue;
        out.n++;
        const b = el.getBoundingClientRect();
        if (!inside(b, cb, 1, h)) out.problems.push(`${partSel} "${(el.textContent || '').trim().slice(0, 30)}" past its cell ${cellSel} ${J2(R(b))} ⊄ ${J2(R(cb))}`);
        if (o.viewport && !inside(b, vp, 1, h)) out.problems.push(`${partSel} "${(el.textContent || '').trim().slice(0, 30)}" past the viewport ${J2(R(b))}`);
        if (el.scrollWidth > el.clientWidth + 1 && el.tagName === 'BUTTON') out.problems.push(`button clipped: "${(el.textContent || '').trim()}" (${el.scrollWidth} > ${el.clientWidth})`);
      }
    }
  }
  for (const [sel, min] of o.minHeights || []) for (const el of document.querySelectorAll(sel)) { if (!shown(el)) continue; const h = el.getBoundingClientRect().height; if (h < min - 0.5) out.problems.push(`${sel} "${(el.textContent || '').trim().slice(0, 24)}" is ${Math.round(h)} px < ${min}`); }
  if (document.documentElement.scrollWidth > innerWidth + 1) out.problems.push(`the page scrolls sideways (${document.documentElement.scrollWidth} > ${innerWidth})`);
  return out;
  function J2(x) { return JSON.stringify(x); }
}

// ── THE NOTE LINES (in the page; the naive-user verifier, 2026-09-28): the "will lose it" and the empty-list sentences were
// written into the alert glyph's line-height:0 span — a 0 px line, the two overlapping, the text running off the phone.
// Every shown note: ≥ 12 px tall, its glyph drawn, its sentence in its OWN text span, inside the dialog, nothing clipped;
// no two of the notes / the remote line / the footer intersect ──
function NOTES(dlg) {
  const out = { problems: [], shown: [] };
  const d = document.querySelector(dlg);
  if (!d) return { problems: ['no dialog'], shown: [] };
  const db = d.getBoundingClientRect();
  const vis = (el) => !!el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 0;
  const boxes = [];
  for (const cls of ['bwho-lose', 'bwho-refusal']) {
    const n = d.querySelector('.' + cls);
    if (!n || getComputedStyle(n).display === 'none') continue;
    const b = n.getBoundingClientRect();
    const ic = n.querySelector(':scope > .chan-ic'), tx = n.querySelector(':scope > .chan-note-text');
    const ib = ic && ic.querySelector('svg') ? ic.querySelector('svg').getBoundingClientRect() : null;
    out.shown.push({ cls, h: Math.round(b.height), text: tx ? tx.textContent : null });
    if (b.height < 12) out.problems.push(`${cls} is ${Math.round(b.height)} px tall`);
    if (!ib || ib.width < 6 || ib.height < 6) out.problems.push(`${cls}: the alert glyph is not drawn`);
    if (!tx || !tx.textContent.trim()) out.problems.push(`${cls}: no sentence in its own text span`);
    if (ic && ic.textContent.trim()) out.problems.push(`${cls}: a sentence written into the glyph's span`);
    if (b.left < db.left - 1 || b.right > db.right + 1) out.problems.push(`${cls} runs past the dialog (${Math.round(b.left)}–${Math.round(b.right)} ⊄ ${Math.round(db.left)}–${Math.round(db.right)})`);
    if (b.right > innerWidth + 1) out.problems.push(`${cls} runs past the screen`);
    if (tx && tx.scrollWidth > tx.clientWidth + 1) out.problems.push(`${cls}: its sentence is cut (${tx.scrollWidth} > ${tx.clientWidth})`);
    const r = document.createRange(); if (tx) { r.selectNodeContents(tx); for (const x of r.getClientRects()) if (x.right > db.right + 1 || x.bottom > b.bottom + 1 || x.top < b.top - 1) { out.problems.push(`${cls}: a line of its text lies outside its box`); break; } }
    boxes.push([cls, b, n]);
  }
  for (const [cls, sel] of [['bwho-remote', '.bwho-remote'], ['footer', '.bwho-footer']]) { const n = d.querySelector(sel); if (vis(n)) boxes.push([cls, n.getBoundingClientRect(), n]); }
  // what is SEEN: a box clipped by every scrolling ancestor up to the dialog (a line scrolled below the body's fold is not drawn)
  const seen = (el, b) => { let r = { left: b.left, top: b.top, right: b.right, bottom: b.bottom }; for (let a = el && el.parentElement; a && a !== d.parentElement; a = a.parentElement) { const cs = getComputedStyle(a); if (/(auto|scroll|hidden|clip)/.test(cs.overflowY + ' ' + cs.overflowX)) { const q = a.getBoundingClientRect(); r = { left: Math.max(r.left, q.left), top: Math.max(r.top, q.top), right: Math.min(r.right, q.right), bottom: Math.min(r.bottom, q.bottom) }; } } return r; };
  for (const x of boxes) { const el = x[2] || d.querySelector('.' + x[0]); x[1] = seen(el, x[1]); }
  for (const [cls, b] of boxes) if (/^bwho-(lose|refusal)$/.test(cls)) { const full = d.querySelector('.' + cls).getBoundingClientRect(); if (b.bottom - b.top < full.height - 1) out.problems.push(`${cls} is not fully on screen (${Math.round(b.bottom - b.top)} of ${Math.round(full.height)} px drawn)`); }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const [a, A] = boxes[i], [c, C] = boxes[j];
    const w = Math.min(A.right, C.right) - Math.max(A.left, C.left), h = Math.min(A.bottom, C.bottom) - Math.max(A.top, C.top);
    if (w > 0.5 && h > 0.5) out.problems.push(`${a} × ${c} overlap (${Math.round(w)}×${Math.round(h)})`);
  }
  return out;
}

const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
const hasDejaVu = (() => { try { return /DejaVu Sans/.test(execFileSync('fc-list', [':', 'family'], { encoding: 'utf8' })); } catch { return false; } })();
const hasDtach = (() => { try { execFileSync('which', ['dtach'], { stdio: 'ignore' }); return true; } catch { return false; } })();
if (!CHROME) skip('no chrome/chromium on this box — every leg needs one');
else if (!hasDejaVu) skip("no 'DejaVu Sans' on this box (fc-list : family) — the panel is judged under the Actions runner's face");
else if (!hasDtach) skip('no dtach on this box — the live sessions run under it');
else await (async () => {
  // ── the scratch app: a COPY of the working tree (its own data/ + HOME) and its own bundle ──
  const WT = path.join(ROOT, 'app');
  fs.mkdirSync(WT, { recursive: true });
  for (const f of ['src', 'public']) fs.cpSync(path.join(repo, f), path.join(WT, f), { recursive: true });
  for (const f of ['server.js', 'package.json']) fs.copyFileSync(path.join(repo, f), path.join(WT, f));
  const BIN_FILES = execFileSync('git', ['-C', repo, 'ls-files', 'data/bin'], { encoding: 'utf8' }).split('\n').filter(Boolean);   // (⑪'s second copy reuses the list)
  for (const f of BIN_FILES) {
    const to = path.join(WT, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(repo, f), to); fs.chmodSync(to, fs.statSync(path.join(repo, f)).mode);
  }
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(WT, 'node_modules'));
  const version = JSON.parse(fs.readFileSync(path.join(WT, 'package.json'), 'utf8')).version;
  fs.writeFileSync(path.join(WT, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(version)};\n`);
  await require('esbuild').build({ entryPoints: [path.join(WT, 'src/client.js')], bundle: true, outfile: path.join(WT, 'public/bundle.js'), format: 'iife', platform: 'browser', target: 'es2020', loader: { '.css': 'css' }, minify: true, logLevel: 'silent' });
  ok(fs.statSync(path.join(WT, 'public/bundle.js')).size > 500000, 'the scratch copy built its own bundle');
  HOME_DIR = scratchHome('who-ui-home', fs);
  // the folders the Task Groups own, and the loose ones
  const DIRS = { ops: path.join(ROOT, 'w', 'ops'), studio: path.join(ROOT, 'w', 'studio'), comp: path.join(ROOT, 'w', 'compliance'), loose: path.join(ROOT, 'w', 'loose') };
  for (const d of Object.values(DIRS)) fs.mkdirSync(d, { recursive: true });
  // ── a stub `claude` (announces its init, idles where the real CLI waits for a turn) ──
  const STUB = path.join(ROOT, 'claude');
  fs.writeFileSync(STUB, `#!${process.execPath}
const a = process.argv.slice(2);
if (a.includes('--version')) { console.log('2.1.281 (Claude Code) stub'); process.exit(0); }
if (a.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
const at = (f) => { const i = a.indexOf(f); return i >= 0 ? a[i + 1] : null; };
const SID = at('--session-id') || at('--resume') || ('0e1a0000-0000-4000-8000-' + String(process.pid).padStart(12, '0'));
process.stdout.write(JSON.stringify({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-fable-5', cwd: process.cwd(), tools: [], permissionMode: 'default', claude_code_version: '2.1.281' }) + '\\n');
process.stdin.on('data', () => {}); process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });
  // ── a fake agent-browser 0.38.1 on the server's PATH (a daemon is a real `sleep`; the lease is real) ──
  const FAKE_BIN = path.join(ROOT, 'fakebin'), FAKE_ST = path.join(ROOT, 'fakeab');
  fs.mkdirSync(FAKE_BIN, { recursive: true }); fs.mkdirSync(FAKE_ST, { recursive: true });
  fs.writeFileSync(path.join(FAKE_BIN, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
${BORN.src}
const st = ${J(FAKE_ST)}; const ns = process.env.AGENT_BROWSER_NAMESPACE || 'default'; const sess = process.env.AGENT_BROWSER_SESSION || ns;
const f = path.join(st, ns + '__' + sess + '.json');
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const out = (o) => { process.stdout.write(JSON.stringify(o) + '\\n'); };
const argv = process.argv.slice(2).filter((x) => x !== '--pin-tab' && x !== '--json');
const [a, b] = argv;
fs.appendFileSync(path.join(st, 'calls.log'), JSON.stringify({ ns, sess, argv }) + '\\n');
const daemon = () => { let s = read(); if (s && alive(s.pid)) return s; const c = spawn('sleep', ['900'], { detached: true, stdio: 'ignore' }); c.unref(); born(c.pid, 'the browser of ' + sess); s = { pid: c.pid }; fs.writeFileSync(f, JSON.stringify(s)); return s; };
if (a === '--version') { console.log('agent-browser 0.38.1'); process.exit(0); }
if (a === 'session' && b === 'info') { const s = read(); const act = !!(s && alive(s.pid)); out({ success: true, data: { active: act, namespace: ns, pid: act ? s.pid : null, session: sess } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { const s = read(); if (!(s && alive(s.pid))) { out({ success: false, error: 'fake: no browser' }); process.exit(1); } out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:${DEAD_CDP}/devtools/browser/fake-' + ns } }); process.exit(0); }
if (a === 'close') { const s = read(); if (s && alive(s.pid)) signalBorn(s.pid, 'SIGKILL'); try { fs.unlinkSync(f); } catch { } out({ success: true, data: { closed: 1 } }); process.exit(0); }
if (a === 'stream' && b === 'status') { daemon(); out({ success: true, data: { enabled: true, connected: true, port: 21999, screencasting: false } }); process.exit(0); }
if (['open', 'snapshot', 'get', 'click'].includes(a)) { daemon(); out({ success: true, data: { ok: true } }); process.exit(0); }
out({ success: false, error: 'fake: unknown verb ' + argv.join(' ') }); process.exit(1);
`, { mode: 0o755 });

  // ── the server ──
  const PORT = await freePort(), CDP = await freePort();
  const baseEnv = { ...process.env };
  for (const k of Object.keys(baseEnv)) if (k.startsWith('AGENT_BROWSER_')) delete baseEnv[k];
  // ONE SERVER START for every hub this suite runs — the first (no sign-in), ⑪'s second (sign-in on) and that one's start again
  // over S4's plant: ONE spawn site of server.js in this file (test-architecture §57c counts the sites; its ratchet does not move),
  // the same env, the same ends — its handle in procs, and the cleanup's endRootedProcesses over ROOT (§57b): every tree and HOME
  // handed in here lies under ROOT or is HOME_DIR. → { srv, port, ready, journalOf(), api }
  // (`home` defaults to HOME_DIR, the scratchHome the hub-home census follows; ⑪ hands a HOME under ROOT)
  async function bootServer({ cwd, port, home = HOME_DIR, password = '', extraEnv = {} }) {
    let journal = '';
    const srv = spawn(process.execPath, ['server.js'], { cwd, env: { ...driverEnv(baseEnv), ...VNC_ENV, PATH: `${FAKE_BIN}:${baseEnv.PATH || '/usr/bin:/bin'}`, PORT: String(port), HOME: home, CLAUDE_CMD: STUB, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: password, ...extraEnv, TMPDIR: SCRUB_TMP }, stdio: ['ignore', 'pipe', 'pipe'] });
    procs.add(srv);
    srv.stdout.on('data', (d) => { journal = (journal + d).slice(-40000); }); srv.stderr.on('data', (d) => { journal = (journal + d).slice(-40000); });
    const ready = !!(await until(() => journal.includes('Ready.'), 60000, 200));
    const api = async (method, p, body) => { const res = await fetch(`http://127.0.0.1:${port}${p}`, { method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : {}, body: body !== undefined ? J(body) : undefined }); let json = null; try { json = await res.json(); } catch { } return { status: res.status, json }; };
    return { srv, port, ready, journalOf: () => journal, api };
  }
  const hub1 = await bootServer({ cwd: WT, port: PORT, home: HOME_DIR });
  if (!ok(hub1.ready, 'the scratch server booted', hub1.journalOf().slice(-800))) return;
  const api = hub1.api;

  // ── the Task Groups (the real route) ──
  const TG = {};
  for (const [k, title, dir] of [['ops', '运维管理', DIRS.ops], ['studio', 'Studio大开发', DIRS.studio], ['comp', '合规助手', DIRS.comp]]) {
    const r = await api('POST', '/api/tasks', { title, folders: [{ path: dir, recursive: true }] });
    TG[k] = r.json && r.json.task ? r.json.task.id : null;
  }
  if (!ok(gateOf(TG.ops) && gateOf(TG.studio) && verdictOf(TG.comp), 'three Task Groups made through the real route (运维管理 / Studio大开发 / 合规助手)', TG)) return;
  // ── four LIVE sessions through the real create path ──
  const ctl = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  const frames = []; ctl.on('message', (d) => { if (d.length > 262144) return; try { frames.push(JSON.parse(String(d))); } catch { } });
  await new Promise((r, e) => { ctl.on('open', r); ctl.on('error', e); });
  const REAL = [['ops', '运维巡检', DIRS.ops], ['learn', 'Example 学习', DIRS.studio], ['west', 'Example West', DIRS.loose], ['draft', '草稿本', DIRS.loose]];
  const SID = {};
  for (const [k, name, cwd] of REAL) {
    ctl.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd, reqId: 'c-' + k, sessionName: name, cols: 80, rows: 24 }));
    await until(() => frames.some((m) => (m.type === 'created' || m.type === 'error') && m.reqId === 'c-' + k), 25000, 100);
    const c = frames.find((m) => m.type === 'created' && m.reqId === 'c-' + k);
    SID[k] = c ? c.sessionId : null;
  }
  if (!ok(verdictOf(Object.values(SID).every(Boolean)), 'four live chat sessions created through the real path (stub claude behind the real wrapper)', { SID, err: frames.filter((m) => m.type === 'error').slice(-2) })) return;
  const liveRows = await until(async () => { const a = frames.filter((m) => m.type === 'active-sessions').pop(); const rows = a ? a.sessions.filter((s) => Object.values(SID).includes(s.id) && /^bk-[0-9a-f]{8}$/.test(String(s.browserKey || ''))) : []; return rows.length === 4 ? rows : null; }, 20000, 200);
  if (!ok(!!liveRows, 'each live session carries its conversation\'s browser key', frames.filter((m) => m.type === 'active-sessions').pop())) return;
  const KEY = Object.fromEntries(REAL.map(([k]) => [k, liveRows.find((s) => s.id === SID[k]).browserKey]));
  // the profile + the seeded lease (Example West, loose — the "will lose it" row)
  const made = await api('POST', '/api/browser/profiles', { label: 'work' });
  const WORK = made.json && made.json.profile && made.json.profile.id;
  const at = await api('POST', '/api/browser/attach', { sessionId: SID.west, profile: 'work' });
  if (!ok(gateOf(WORK) && at.status === 200 && gateOf(at.json.lease) && at.json.lease.browserKey === KEY.west, 'the profile "work" + Example West\'s tab in it (a real lease through the UI\'s attach, the fake 0.38.1 as the browser)', { made: made.json, at: at.json })) return;

  // ── the 36 display-only rows (40 sessions in the roster) ──
  const STUBS = [];
  const bk = (n) => 'bk-00ab' + String(n).padStart(4, '0');
  const stubRow = (n, name, cwd, extra = {}) => STUBS.push({ id: 'stub-' + n, name, cwd, host: null, backend: 'claude', backendSessionId: '5b0b0000-0000-4000-8000-' + String(n).padStart(12, '0'), claudeSessionId: '5b0b0000-0000-4000-8000-' + String(n).padStart(12, '0'), createdAt: Date.now() - n * 60000, mode: 'chat', browserKey: bk(n), ...extra });
  stubRow(1, '值班告警', path.join(DIRS.ops, 'a')); stubRow(2, '容量评估', path.join(DIRS.ops, 'b'));
  stubRow(3, 'TTS 调参', path.join(DIRS.studio, 'a')); stubRow(4, 'Voice clone review', path.join(DIRS.studio, 'b')); stubRow(5, 'Studio 发布', path.join(DIRS.studio, 'c'));
  stubRow(6, 'Remote box one', '/srv/one', { host: 'box1', hostName: 'box1' }); stubRow(7, 'Remote box two', '/srv/two', { host: 'box2', hostName: 'box2' });
  stubRow(8, 'A shell', DIRS.loose, { backend: 'shell' });
  const LOOSE = ['客户周报', 'Invoice sync', 'Éxample notes', 'Release notes', '会议纪要', 'Data backfill', 'Pager rota', 'Spec review', '测试清单', 'Bug triage', 'Docs pass', 'Onboarding', '数据看板', 'SQL tuning', 'Log search', 'Design crit', '预算表', 'Hiring loop', 'Vendor call', 'Perf audit', '翻译校对', 'Legal read', 'Kaggle try', 'Roadmap', '备份检查', 'Inbox zero', 'Retro', '周会准备'];
  LOOSE.forEach((name, i) => stubRow(10 + i, name, path.join(DIRS.loose, 'x' + i), { backend: i % 3 === 1 ? 'codex' : 'claude' }));
  ok(STUBS.length === 36 && REAL.length + STUBS.length === 40, `40 sessions in the roster (${REAL.length} live + ${STUBS.length} display-only): 3 under 运维管理, 4 under Studio大开发, 2 on other machines, 1 shell, the rest loose`);

  // ── chrome ──
  // ⑪ S7b (主开发 r12260 / r12264): the row's own address, read ONCE and checked (a private IPv4 among this machine's own interfaces).
  // Every suite Chrome resolves the loopback's names alone (scratch.mjs chromeNames, B-9dd0: «MAP * ^NOTFOUND», an address literal
  // too), so where the row names one the Chrome takes THE BELT for it (scratch.mjs chromeBelt: a dead proxy bypassed for that one
  // address, the names rule opened for it alone) — the kit's first S7b read (e380a9372-20261215051236-box) found the owning hub's
  // page unreachable without it. Never printed.
  const WHO_LINK = (() => {
    const named = String(process.env.VS_WHO_LINK_ADDRESS || '').trim();
    const mine = Object.values(os.networkInterfaces()).flat().filter((a) => a && (a.family === 'IPv4' || a.family === 4) && !a.internal).map((a) => String(a.address));
    const ok4 = /^(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}$/.test(named) && mine.includes(named);
    return { named: !!named, address: ok4 ? named : null, count: mine.length };
  })();
  // 主开发 r12480 M2: THE MASKER STANDS OVER THE WHOLE SUITE where the row names its address — every printed error, stack and failing
  // detail that could hold it passes it, on EVERY path (an early return, a throw), not only where the leg passes (r12264's law)
  const maskOf = (addr) => (v) => { const t0 = typeof v === 'string' ? v : J(v); const t = t0 === undefined ? String(v) : t0; return addr ? t.split(addr).join("<the row's own address>") : t; };
  const masked = maskOf(WHO_LINK.address);
  const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, ...(WHO_LINK.address ? chromeBelt([WHO_LINK.address]) : []), '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--force-device-scale-factor=1', '--disable-background-timer-throttling', `--user-data-dir=${path.join(ROOT, 'chrome')}`, '--window-size=1280,800', 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
  procs.add(chrome);
  let first = null;
  for (let i = 0; i < 120 && !first; i++) { try { first = (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).find((x) => x.type === 'page'); } catch { } if (!first) await sleep(250); }
  if (!ok(!!first, 'chrome exposed a CDP page target')) return;
  /** One page = one CDP connection with its own helpers. */
  // A PICTURE IS OF THE PAGE IN FRONT (主开发 r1125; test-ci-gate §2o): ONE front state for p1 and p2 — the page made last is in front
  // (the launch's tab, then the tab /json/new opened), front() and load() move it; every picture goes through frontShot (its page
  // brought to the front only when it is not there, bounded, one retry said, the front handed back): p2's pictures after p1.front()
  const FS = frontState();
  // `o` (⑪, the linked hub's tab): `origin` () => the hub it loads (a getter: that hub starts again on another port), `stubs` the
  // roster rows its frames carry, `answers` keeps the linked doors' answers, `signIn` (P) => true once the page signed in (before
  // every load), `settled` the page's own ready expression. None given = the first hub's pages, as before.
  async function pageOf(target, o = {}) {
    const origin = o.origin || (() => `http://127.0.0.1:${PORT}`);
    const settled = o.settled || `!!(window.app._browserProfiles && (window.app._browserProfiles.profiles || []).length && (window.app.sidebar._webuiSessions || []).length >= 40 && (window.app.sidebar._tasks || []).length >= 3)`;
    const cdp = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 256 * 1024 * 1024 });
    await new Promise((r) => cdp.on('open', r));
    procs.add({ kill: () => { try { cdp.close(); } catch { } } });
    let seq = 0; const pend = new Map(); const errors = [];
    cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params?.exceptionDetails?.exception?.description || m.params?.exceptionDetails?.text || '?'); });
    const send = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(J({ id, method, params })); });
    const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error((r.result.exceptionDetails.exception?.description || 'eval threw').slice(0, 600)); return r.result?.result?.value; };
    await send('Page.enable'); await send('Runtime.enable');
    await send('Emulation.setFocusEmulationEnabled', { enabled: true }); // both pages keep their focus (two tabs, one window)
    await send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47: the first-run wizard never covers the panel
    await send('Page.addScriptToEvaluateOnNewDocument', { source: FONT_SOURCE });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `(${PAGE_WRAPPERS.toString()})(); window.__who.stubs = ${J(o.stubs || STUBS)};${o.answers ? ' window.__who.keepAnswers = true;' : ''}` });
    let langScript = null;
    const key = target.id || target.webSocketDebuggerUrl, bring = () => send('Page.bringToFront');
    becameFront(FS, key, bring);
    const P = {
      send, ev, errors,
      /** The tab this leg drives is the visible one (a hidden tab gets no animation frames). */
      front: async () => { await bring(); becameFront(FS, key, bring); },
      async load(lang, w, h, mobile = false) {
        await P.front();
        if (langScript) await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: langScript });
        langScript = (await send('Page.addScriptToEvaluateOnNewDocument', { source: lang === 'en' ? "try { localStorage.removeItem('vibespace.lang'); } catch {}" : `try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {}` })).result.identifier;
        await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
        if (o.signIn && !(await o.signIn(P))) throw new Error(`the page could not sign in to ${origin()}`);   // ⑪: a hub with a sign-in
        await send('Page.navigate', { url: `${origin()}/?cb=${Date.now()}` });
        const up = await until(() => ev('(async () => { if (!window.app || !window.app.ready) return false; return await Promise.race([window.app.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 150))]); })()'), 40000, 250);
        if (!up) throw new Error('the app did not boot');
        await until(() => ev(`(() => { const s = document.getElementById('loading-screen'); return !s || getComputedStyle(s).display === 'none' || getComputedStyle(s).opacity === '0'; })()`), 10000);
        await until(() => ev(settled), 20000, 150);
      },
      frames: () => ev('new Promise((r) => { const t = setTimeout(r, 400); requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); r(); }, 40))); })'),
      text: (sel) => ev(`(() => { const el = document.querySelector(${J(sel)}); return el ? el.textContent.replace(/\\s+/g, ' ').trim() : null; })()`),
      async center(sel) { return ev(`(() => { const e = document.querySelector(${J(sel)}); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); const x = q.left + q.width / 2, y = q.top + q.height / 2; const hit = document.elementFromPoint(x, y); return { x, y, hits: !!hit && (hit === e || e.contains(hit)) }; })()`); },
      async click(sel) {
        const r = await P.center(sel);
        if (!r || !r.hits) return false;
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y });
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 });
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 });
        return true;
      },
      async key(k, code, vk) { await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }); },
      async type(text) { await send('Input.insertText', { text }); },
      async shot(file, sel = null) {
        let clip;
        if (sel) { const r = await ev(`(() => { const el = document.querySelector(${J(sel)}); if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, width: b.width, height: b.height }; })()`); if (r) clip = { x: Math.max(0, r.x - 4), y: Math.max(0, r.y - 4), width: r.width + 8, height: r.height + 8, scale: 1 }; }
        const img = await frontShot(FS, key, bring, () => send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip } : {}) }), { name: `the picture ${file}` });
        if (img.result && img.result.data) fs.writeFileSync(path.join(SHOTS, file + '.png'), Buffer.from(img.result.data, 'base64'));
      },
      rects: (o) => ev(`(${RECTS.toString()})(${J(o)})`),
      notes: (dlg) => ev(`(${NOTES.toString()})(${J(dlg)})`),
      async openPanel() {
        await ev(`(() => { for (const id of [...window.app.wm.windows.keys()]) { try { window.app.wm.closeWindow(id); } catch {} } window.app.openBrowserProfiles(); return true; })()`);
        return until(() => ev(`!!document.querySelector('.bprof-profile[data-profile-id="${WORK}"] .bprof-who')`), 10000, 80);
      },
    };
    return P;
  }
  const p1 = await pageOf(first);
  const ROW = `.bprof-profile[data-profile-id="${WORK}"]`;
  const DLG = '#browser-who-dialog .dialog';
  const patches = (p) => p.ev(`window.__who.calls.filter((c) => c.method === 'PATCH' && c.url.includes('/api/browser/profiles/${WORK}')).map((c) => c.body)`);
  const gets = (p) => p.ev(`window.__who.calls.filter((c) => c.method === 'GET' && c.url.includes('/api/browser/profiles/${WORK}/use')).length`);
  const chipsOf = (p, sel) => p.ev(`[...document.querySelectorAll(${J(sel)})].filter((e) => getComputedStyle(e).display !== 'none').map((e) => ({ key: e.dataset.key, name: (e.querySelector('.pp-chip-name, .bprof-who-name') || e).textContent.trim() }))`);
  const useNow = async () => (await api('GET', `/api/browser/profiles/${WORK}/use`)).json;
  let p3 = null;   // ⑪: the third tab (the linked hub's)
  let p4 = null;   // ⑫: the fourth tab (the list's hub)
  let p5 = null, p6 = null;   // ⑪ S7: the asking hub's tab and the owning hub's tab
  try {
    // ═══ ① zh at 1280×800: the row reads 所有 agent, NO <select>, 更改… the house text button ═══
    console.log('— ① zh: the panel row');
    await p1.load('zh', 1280, 800);
    ok(verdictOf(await p1.openPanel()), '① the Agent browser panel shows the row "work" with its who cell');
    const who0 = await p1.text(`${ROW} .bprof-who-all`);
    const sel0 = await p1.ev(`document.querySelectorAll('.bprof select').length`);
    const chg = await p1.ev(`(() => { const b = document.querySelector('${ROW} .bprof-who-change'); return b ? { text: b.textContent, cls: b.className } : null; })()`);
    ok(who0 === tr('zh', 'All agents') && sel0 === 0 && gateOf(chg) && chg.text === '更改…' && gateOf(/\bmounts-btn\b/.test(chg.cls)) && !/file-tool-btn/.test(chg.cls), `① the row reads "${who0}", the panel has NO <select> (${sel0}), and "${chg && chg.text}" is the house text button (${chg && chg.cls})`);
    await p1.shot('01-zh-row-all', `${ROW}`);

    // ═══ ② the panel's copy HELD stale while a write lands — the dialog draws the SERVER's list ═══
    console.log('— ② a fresh read: the panel holds a stale copy, the dialog does not');
    await p1.ev('window.__who.holdHK = true');
    const u0 = await useNow();
    const w1 = await api('PATCH', `/api/browser/profiles/${WORK}`, { use: { mode: 'only', who: [{ kind: 'task', id: TG.ops }, { kind: 'session', key: KEY.west }] }, base: u0.base });
    await sleep(2200); // the broadcast lands, the panel reloads — and is answered with its HELD copy
    const stale = await p1.text(`${ROW} .bprof-who-all`);
    ok(w1.status === 200 && stale === tr('zh', 'All agents'), `② a write lands (only 运维管理 + Example West) while the panel's copy is held: the row still says "${stale}" (stale on purpose)`, w1.json);
    const g0 = await gets(p1);
    ok(verdictOf(await p1.click(`${ROW} .bprof-who-change`)), '② 更改… clicked (a real mouse)');
    const opened = await until(() => p1.ev(`!!document.querySelector('${DLG} .pp-chip')`), 8000, 60);
    const title = await p1.text(`${DLG} .dialog-header h3`);
    const chips1 = await chipsOf(p1, `${DLG} .pp-chip`);
    // lane everyone-principal: no radios — the list's own chips (no All chip) ARE "only these"
    const radios = await p1.ev(`document.querySelectorAll('${DLG} input[type="radio"]').length`);
    ok(gateOf(opened) && title === '谁能使用 work？' && radios === 0 && chips1.map((c) => c.name).join('|') === '运维管理|Example West' && (await gets(p1)) === g0 + 1, `② the dialog opens on a FRESH GET: "${title}", no radios (${radios}), chips ${chips1.map((c) => c.name).join(' · ')} — the server's list, not the panel's (no All chip)`, { chips1, title, radios });
    await p1.ev('window.__who.holdHK = false');
    await p1.shot('02-zh-dialog-fresh', DLG);

    // ═══ ③ type "Studio" ⇒ the group first; two groups by keyboard, one session by mouse, a chip removed by mouse ═══
    console.log('— ③ the picker: keyboard and mouse');
    await p1.click(`${DLG} .pp-input`);
    await p1.type('Studio');
    await p1.frames();
    const firstRow = await p1.ev(`(() => { const r = [...document.querySelectorAll('${DLG} .pp-list .pp-row:not(.pp-row-everyone)')].find((e) => e.offsetParent); const head = r ? r.previousElementSibling : null; return r ? { key: r.dataset.key, name: r.querySelector('.pp-name').textContent, head: head && head.classList.contains('pp-sec') ? head.textContent : null } : null; })()`);
    const allTop = await p1.ev(`(() => { const r = [...document.querySelectorAll('${DLG} .pp-list .pp-row')].find((e) => e.offsetParent); return r ? { key: r.dataset.key, name: r.querySelector('.pp-name').textContent } : null; })()`);
    ok(gateOf(firstRow) && firstRow.key === 'task:' + TG.studio && firstRow.name === 'Studio大开发' && firstRow.head === '任务组', `③ type "Studio" ⇒ the first NAMED row is the Task Group "${firstRow && firstRow.name}" under "${firstRow && firstRow.head}"`, firstRow);
    ok(gateOf(allTop) && allTop.key === 'everyone:*' && allTop.name === tr('zh', 'All agents'), `③ …and the search never hides ALL AGENTS: the list's first row is still "${allTop && allTop.name}" (↓ lands past it on the first match)`, allTop);
    await p1.key('ArrowDown', 'ArrowDown', 40); await p1.key('Enter', 'Enter', 13);
    await p1.frames();
    await p1.type('合规');
    await p1.frames();
    await p1.key('ArrowDown', 'ArrowDown', 40); await p1.key('Enter', 'Enter', 13);
    await p1.frames();
    const chips2 = await chipsOf(p1, `${DLG} .pp-chip`);
    ok(chips2.map((c) => c.name).join('|') === '运维管理|Example West|Studio大开发|合规助手', `③ two Task Groups picked with the keyboard (↓ Enter): ${chips2.map((c) => c.name).join(' · ')}`, chips2);
    const learnRow = `${DLG} .pp-row[data-key="session:${SID.learn}"]`;
    ok(verdictOf(await p1.click(learnRow)), '③ the live session "Example 学习" clicked in the list (a real mouse)');
    await p1.frames();
    const loseBefore = await p1.ev(`(() => { const l = document.querySelector('${DLG} .bwho-lose'); return l && getComputedStyle(l).display !== 'none' ? l.textContent.trim() : ''; })()`);
    ok(verdictOf(await p1.click(`${DLG} .pp-chip[data-key="session:${SID.west}"] .pp-chip-x`)), '③ Example West\'s chip removed with its × (a real mouse)');
    await p1.frames();
    const chips3 = await chipsOf(p1, `${DLG} .pp-chip`);
    const lose = await p1.ev(`(() => { const l = document.querySelector('${DLG} .bwho-lose'); return l && getComputedStyle(l).display !== 'none' ? l.textContent.trim() : ''; })()`);
    ok(chips3.map((c) => c.name).join('|') === '运维管理|Studio大开发|合规助手|Example 学习' && !loseBefore && lose === tr('zh', '{n} conversation(s) using it now will lose it when you save (their pages in it close).', { n: 1 }), `③ the draft: ${chips3.map((c) => c.name).join(' · ')}; the "will lose it" sentence appears for Example West's tab: "${lose}"`, { chips3, loseBefore, lose });
    const n3 = await p1.notes(DLG);
    ok(n3.shown.length === 1 && n3.shown[0].cls === 'bwho-lose' && !n3.problems.length, `③ the "will lose it" line is a real line: ${n3.shown.map((x) => x.h + ' px').join(', ')}, its glyph drawn, its sentence in its own span, inside the dialog`, n3.problems);
    await p1.shot('03-zh-dialog-draft', DLG);

    // ═══ ⑤ (set up before the save) a SECOND page at ≤ 768 px with the row open: mark its unchanged chip ═══
    console.log('— ⑤ a second page (≤ 768 px) holds the row open');
    const t2 = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: 'PUT' })).json();
    const p2 = await pageOf(t2);
    await p2.load('zh', 700, 900);
    ok(verdictOf(await p2.openPanel()), '⑤ page 2 (700 px wide) shows the row');
    const p2chips0 = await chipsOf(p2, `${ROW} .bprof-who-chip`);
    const marked = await p2.ev(`(() => { const c = document.querySelector('${ROW} .bprof-who-chip[data-key="task:${TG.ops}"]'); if (!c) return false; c.__who_mark = 'kept'; document.querySelector('${ROW} .bprof-who').__who_mark = 'kept'; return true; })()`);
    const p2more0 = await p2.ev(`(() => { const m = document.querySelector('${ROW} .bprof-who-more'); return m && getComputedStyle(m).display !== 'none' ? Number((m.textContent.match(/\\d+/) || [0])[0]) : 0; })()`);
    ok(gateOf(marked) && p2chips0.length >= 1 && p2chips0[0].name === '运维管理' && p2chips0.length + p2more0 === 2 && (p2chips0.length === 2 ? p2chips0[1].name === 'Example West' : true), `⑤ page 2 draws the list as chips (${p2chips0.map((c) => c.name).join(' · ')}${p2more0 ? ' + "+' + p2more0 + '"' : ''} — folded by the cell's width); its 运维管理 chip is marked`, { p2chips0, cell: await p2.ev(`(() => { const r = document.querySelector('${ROW}'); const l = r && r.querySelector('.bprof-who-line'); return l ? { stacked: !!document.querySelector('.bprof-stacked'), lineW: l.clientWidth, rowW: r.clientWidth, kids: [...l.querySelectorAll('.bprof-who-chip, .bprof-who-more, .bprof-who-change')].map((e) => [e.className, getComputedStyle(e).display, Math.round(e.getBoundingClientRect().width)]) } : null; })()`) });

    // ═══ ④ Save ⇒ ONE PATCH (session:<webui id> rows + base), the toast, the lease gone ═══
    console.log('— ④ Save');
    await p1.front();
    const baseRead = (await useNow()).base;
    await p1.ev(`document.querySelectorAll('.global-toast').forEach((t) => t.remove())`);
    ok(verdictOf(await p1.click(`${DLG} .bwho-footer .mounts-btn-primary`)), '④ 保存 clicked');
    const toast = await until(() => p1.ev(`(() => { const t = [...document.querySelectorAll('.global-toast .global-toast-body')].pop(); return t ? t.textContent : null; })()`), 8000, 60);
    const sent = await patches(p1);
    const body = sent[sent.length - 1] || {};
    const whoSent = (body.use && body.use.who) || [];
    ok(sent.length === 1 && body.base === baseRead && body.use.mode === 'only' && gateOf(whoSent.some((w) => w.kind === 'session' && w.session === SID.learn)) && gateOf([TG.ops, TG.studio, TG.comp].every((id) => whoSent.some((w) => w.kind === 'task' && w.id === id))) && !whoSent.some((w) => w.key === KEY.west || w.session === SID.west), `④ ONE PATCH with the picked session as session:<webui id>, the three Task Groups and the base it read (${sent.length} sent)`, body);
    ok(gateOf(toast) && gateOf(toast.startsWith('谁能使用 work：')) && gateOf(/运维管理/.test(toast)) && gateOf(/Example 学习/.test(toast)) && verdictOf(/不再使用 work|1/.test(toast)), `④ the toast: "${toast}"`);
    const u1 = await useNow();
    ok(u1.use.mode === 'only' && gateOf(u1.use.who.some((w) => w.kind === 'session' && w.key === KEY.learn)) && !u1.usedBy.some((x) => x.key === KEY.west && x.leased), '④ the server holds the list (Example 学习 by its KEY) and Example West\'s tab is gone', u1);
    await until(() => p1.ev(`!document.getElementById('browser-who-dialog')`), 4000);

    // ═══ ⑤ page 2: the unchanged chip is the SAME node; the rest fold into the dictionary's "+N more" ═══
    await p2.front();
    const moreN = (p, sel) => p.ev(`(() => { const m = document.querySelector(${J(sel)}); return m && getComputedStyle(m).display !== 'none' ? Number((m.textContent.match(/\\d+/) || [0])[0]) : 0; })()`);
    const p2done = await until(async () => { const c = await chipsOf(p2, `${ROW} .bprof-who-chip`); return c.length >= 1 && c[0].key === 'task:' + TG.ops && (c.length < 2 || c[1].key === 'task:' + TG.studio) && c.length + (await moreN(p2, `${ROW} .bprof-who-more`)) === 4 ? c : null; }, 10000, 150);
    const same = await p2.ev(`(() => { const c = document.querySelector('${ROW} .bprof-who-chip[data-key="task:${TG.ops}"]'); const cell = document.querySelector('${ROW} .bprof-who'); return { chip: !!c && c.__who_mark === 'kept', cell: !!cell && cell.__who_mark === 'kept' }; })()`);
    const more = await p2.text(`${ROW} .bprof-who-more`);
    ok(gateOf(p2done) && gateOf(same.chip) && gateOf(same.cell) && (p2done.length === 4 ? !more || (await moreN(p2, `${ROW} .bprof-who-more`)) === 0 : more === '+' + (4 - p2done.length)), `⑤ page 2 after the broadcast: ${p2done && p2done.map((c) => c.name).join(' · ')}${more ? ' + "' + more + '"' : ''} (the four rows, folded by the cell's width); the 运维管理 chip and the cell are the SAME nodes (keyed in place)`, { p2done, same, more });
    await p2.shot('05-zh-page2-700', ROW);

    // ═══ ⑥ the 409 leg: a write between open and Save ⇒ the sentence, re-opened on the list as it is now ═══
    console.log('— ⑥ a write between open and Save');
    await p1.front();
    ok(verdictOf(await p1.click(`${ROW} .bprof-who-change`)), '⑥ 更改… again');
    await until(() => p1.ev(`!!document.querySelector('${DLG} .pp-chip')`), 8000, 60);
    const u2 = await useNow();
    const w2 = await api('PATCH', `/api/browser/profiles/${WORK}`, { use: { mode: 'only', who: [{ kind: 'task', id: TG.ops }] }, base: u2.base });
    await p1.ev(`document.querySelectorAll('.global-toast').forEach((t) => t.remove())`);
    const n0 = (await patches(p1)).length;
    await p1.click(`${DLG} .bwho-footer .mounts-btn-primary`);
    const t409 = await until(() => p1.ev(`(() => { const t = [...document.querySelectorAll('.global-toast .global-toast-body')].pop(); return t ? t.textContent : null; })()`), 8000, 60);
    const reopened = await until(async () => { const c = await chipsOf(p1, `${DLG} .pp-chip`); return c.length === 1 && c[0].name === '运维管理' ? c : null; }, 8000, 100);
    ok(w2.status === 200 && t409 === tr('zh', 'The list changed while this dialog was open (another window, or an agent) — here it is as it is now; nothing was saved') && !!reopened && (await patches(p1)).length === n0 + 1, `⑥ Save over a moved list ⇒ "${t409}" and the dialog re-opened on the list as it is now (${reopened && reopened.map((c) => c.name).join(' · ')})`, { t409, reopened });
    const u3 = await useNow();
    ok(u3.use.who.length === 1 && u3.use.who[0].id === TG.ops, '⑥ …nothing of the stale draft was saved');

    // ═══ ⑦ the empty list refused in place; the remote sessions absent, the sentence present ═══
    console.log('— ⑦ the empty list; the remote sessions');
    const listNames = await p1.ev(`[...document.querySelectorAll('${DLG} .pp-list .pp-row .pp-name')].map((e) => e.textContent)`);
    const remoteLine = await p1.ev(`(() => { const l = document.querySelector('${DLG} .bwho-remote'); return l && getComputedStyle(l).display !== 'none' ? l.textContent : ''; })()`);
    ok(!listNames.includes('Remote box one') && !listNames.includes('Remote box two') && !listNames.includes('A shell') && gateOf(listNames.includes('Example West')) && remoteLine === tr('zh', 'Conversations on other machines are not listed — the Agent browser runs on this machine only.'), `⑦ the list has no session on another machine and no shell (${listNames.length} rows); the sentence: "${remoteLine}"`);
    await p1.click(`${DLG} .pp-chip[data-key="task:${TG.ops}"] .pp-chip-x`);
    await p1.frames();
    const n1 = (await patches(p1)).length;
    await p1.click(`${DLG} .bwho-footer .mounts-btn-primary`);
    await p1.frames();
    const refusal = await p1.ev(`(() => { const l = document.querySelector('${DLG} .bwho-refusal'); return l && getComputedStyle(l).display !== 'none' ? l.textContent.trim() : ''; })()`);
    ok(refusal === tr('zh', 'Pick All agents, or at least one conversation or Task Group.') && (await patches(p1)).length === n1 && (verdictOf(await p1.ev(`!!document.getElementById('browser-who-dialog')`))), `⑦ Save with no chip (not even All agents) is refused IN PLACE: "${refusal}" — no request, the dialog stays`);
    const n7 = await p1.notes(DLG);
    ok(gateOf(n7.shown.some((x) => x.cls === 'bwho-refusal')) && !n7.problems.length, `⑦ the refusal is a real line (${n7.shown.map((x) => x.cls + ' ' + x.h + ' px').join(', ')}), never over the remote line or the footer`, n7.problems);
    await p1.shot('07-zh-dialog-empty', DLG);

    // ═══ ⑩ ALL AGENTS picked (zh): beside a list, kept, restored ═══
    console.log('— ⑩ All agents picked beside a list (zh)');
    await p1.ev(`document.getElementById('browser-who-dialog')?.remove()`);
    const u10 = await useNow();
    const w10 = await api('PATCH', `/api/browser/profiles/${WORK}`, { use: { mode: 'only', who: [{ kind: 'task', id: TG.ops }] }, base: u10.base });
    ok(w10.status === 200, '⑩ the list is 运维管理 alone (written through the route)', w10.json);
    await p1.front();
    ok(verdictOf(await p1.click(`${ROW} .bprof-who-change`)), '⑩ 更改…');
    await until(() => p1.ev(`!!document.querySelector('${DLG} .pp-chip')`), 8000, 60);
    const allRow = `${DLG} .pp-list .pp-row.pp-row-everyone`;
    const allFacts = await p1.ev(`(() => { const r = document.querySelector('${allRow}'); const first = [...document.querySelectorAll('${DLG} .pp-list > *')][0]; return r ? { first: first === r, name: r.querySelector('.pp-name').textContent, hint: (r.querySelector('.pp-hint') || {}).textContent || '', on: r.getAttribute('aria-selected'), disabled: r.getAttribute('aria-disabled') } : null; })()`);
    ok(gateOf(allFacts) && gateOf(allFacts.first) && allFacts.name === tr('zh', 'All agents') && allFacts.hint === tr('zh', 'every conversation, now and later') && allFacts.on === 'false' && allFacts.disabled === null, `⑩ the dialog's FIRST row: "${allFacts && allFacts.name}" · "${allFacts && allFacts.hint}", not picked, never greyed`, allFacts);
    ok(verdictOf(await p1.click(allRow)), '⑩ ALL AGENTS clicked (a real mouse)');
    await p1.frames();
    const chips10 = await chipsOf(p1, `${DLG} .pp-chip`);
    const meaning10 = await p1.text(`${DLG} .bwho-meaning:not(.bwho-kept)`);
    const kept10 = await p1.ev(`(() => { const l = document.querySelector('${DLG} .bwho-kept'); return l && getComputedStyle(l).display !== 'none' ? l.textContent : ''; })()`);
    ok(chips10.map((c) => c.name).join('|') === `${tr('zh', 'All agents')}|运维管理` && meaning10 === tr('zh', 'Any of your conversations can use this browser and its logins — one browser, each conversation in its own tab.') && kept10 === tr('zh', 'The others you picked are kept for when you take All agents away.'), `⑩ the chips: ${chips10.map((c) => c.name).join(' · ')} (All first); the sentence "${meaning10}" and, on its own line, "${kept10}"`, { chips10, meaning10, kept10 });
    await p1.shot('11-zh-dialog-all', DLG);
    await p1.ev(`document.querySelectorAll('.global-toast').forEach((t) => t.remove())`);
    const n10 = (await patches(p1)).length;
    await p1.click(`${DLG} .bwho-footer .mounts-btn-primary`);
    const toast10 = await until(() => p1.ev(`(() => { const t = [...document.querySelectorAll('.global-toast .global-toast-body')].pop(); return t ? t.textContent : null; })()`), 8000, 60);
    const sent10 = (await patches(p1)).slice(n10);
    const b10 = sent10[0] || {};
    ok(sent10.length === 1 && gateOf(b10.use) && b10.use.mode === 'all' && J(b10.use.who) === J([{ kind: 'task', id: TG.ops }]) && toast10 === tr('zh', 'Who can use {label}: All agents', { label: 'work' }), `⑩ ONE PATCH {mode:'all', who:[运维管理]} — the list rides along, kept; the toast "${toast10}"`, { b10, toast10 });
    const u10b = await useNow();
    ok(u10b.use.mode === 'all' && u10b.use.who.length === 1 && u10b.use.who[0].id === TG.ops, '⑩ the server: every conversation may (all), 运维管理 KEPT beside it', u10b.use);
    const row10 = await until(async () => { const v = await p1.text(`${ROW} .bprof-who-all`); return v === tr('zh', 'All agents ({n} more rows)', { n: 1 }) ? v : null; }, 8000, 120);
    ok(!!row10, `⑩ the panel row reads "${row10}" — All first, the kept row counted`);
    ok(verdictOf(await p1.click(`${ROW} .bprof-who-change`)), '⑩ 更改… again');
    await until(() => p1.ev(`!!document.querySelector('${DLG} .pp-chip')`), 8000, 60);
    const chips10b = await chipsOf(p1, `${DLG} .pp-chip`);
    ok(chips10b.map((c) => c.name).join('|') === `${tr('zh', 'All agents')}|运维管理`, `⑩ re-opened: ${chips10b.map((c) => c.name).join(' · ')} — All and the kept row picked`, chips10b);
    ok(verdictOf(await p1.click(`${DLG} .pp-chip[data-key="everyone:*"] .pp-chip-x`)), '⑩ All\'s chip removed with its × (a real mouse)');
    await p1.frames();
    const n10b = (await patches(p1)).length;
    await p1.click(`${DLG} .bwho-footer .mounts-btn-primary`);
    await until(() => p1.ev(`!document.getElementById('browser-who-dialog')`), 8000, 60);
    const b10b = (await patches(p1)).slice(n10b)[0] || {};
    const u10c = await useNow();
    ok(gateOf(b10b.use) && b10b.use.mode === 'only' && u10c.use.mode === 'only' && J(u10c.use.who.map((w) => w.id)) === J([TG.ops]), '⑩ taking All away restores EXACTLY the kept list (only 运维管理) — never a silent loss of the rows', { b10b, use: u10c.use });

    // ═══ ⑧ the RECT CENSUS at 860 px (the panel) + the dialog at 1280 ═══
    console.log('— ⑧ the rect census');
    await p1.ev(`document.getElementById('browser-who-dialog')?.remove()`);
    const u4 = await useNow();
    const w8 = await api('PATCH', `/api/browser/profiles/${WORK}`, { use: { mode: 'only', who: [{ kind: 'task', id: TG.ops }, { kind: 'task', id: TG.studio }, { kind: 'task', id: TG.comp }, { kind: 'session', key: KEY.learn }, { kind: 'session', key: KEY.draft }, { kind: 'session', key: KEY.west }] }, base: u4.base });
    ok(w8.status === 200 && w8.json.profile.use.who.length === 6, '⑧ a six-row list written (three Task Groups, three conversations)', w8.json);
    await p1.front();
    const shownOf = async () => (await chipsOf(p1, `${ROW} .bprof-who-chip`)).length;
    await until(async () => (await shownOf()) + (await moreN(p1, `${ROW} .bprof-who-more`)) === 6, 8000, 150);
    const winW = await p1.ev(`Math.round(document.querySelector('${ROW}').closest('.window').getBoundingClientRect().width)`);
    const r860 = await p1.rects({ pairs: [[`${ROW} .bprof-who`, '.bprof-who-chip, .bprof-who-more, button, .bprof-who-label'], ['.bprof-body', '.bprof-profile, .bprof-who']], viewport: true });
    const more860 = await p1.text(`${ROW} .bprof-who-more`);
    const shown860 = await shownOf(), n860 = await moreN(p1, `${ROW} .bprof-who-more`);
    ok(winW >= 850 && winW <= 870 && r860.n >= 3 && !r860.problems.length && shown860 >= 1 && shown860 + n860 === 6 && n860 >= 2 && more860 === '+' + n860, `⑧ 860 px (the panel window ${winW} px): ${r860.n} parts inside their cells and the viewport, no sideways overflow; ${shown860} chips + "${more860}" (six rows folded by the who column's WIDTH — design 015 §2b)`, r860.problems);
    await p1.shot('08-zh-row-860', ROW);
    ok(verdictOf(await p1.click(`${ROW} .bprof-who-change`)), '⑧ the dialog at 1280');
    await until(() => p1.ev(`!!document.querySelector('${DLG} .pp-chip')`), 8000, 60);
    const rDlg = await p1.rects({ pairs: [[DLG, '.pp-chip, button, .bwho-answer, .pp-input'], [`${DLG} .pp-list`, '.pp-row', { h: true }]], viewport: true });
    ok(!rDlg.problems.length && rDlg.n >= 20, `⑧ the dialog at 1280: ${rDlg.n} parts inside the dialog / the list and the viewport`, rDlg.problems);
    await p1.shot('08-zh-dialog-1280', DLG);
    await p1.ev(`document.getElementById('browser-who-dialog')?.remove()`);

    // ═══ ⑧ the dialog on a phone (360 × 740): picker rows ≥ 40 px, chips ≥ 36 px, nothing past the viewport ═══
    await p2.load('zh', 360, 740, true);
    await p2.ev(`(() => { window.app.openBrowserProfiles(); return true; })()`);
    await until(() => p2.ev(`!!document.querySelector('${ROW} .bprof-who-change')`), 10000, 100);
    await p2.ev(`(() => { const b = document.querySelector('${ROW} .bprof-who-change'); b.scrollIntoView({ block: 'center' }); return true; })()`);
    ok(verdictOf(await p2.click(`${ROW} .bprof-who-change`)), '⑧ 更改… on the phone');
    await until(() => p2.ev(`!!document.querySelector('${DLG} .pp-chip')`), 8000, 60);
    const r360 = await p2.rects({ pairs: [[DLG, '.pp-chip, button, .bwho-answer, .pp-input'], [`${DLG} .pp-list`, '.pp-row', { h: true }]], viewport: false, minHeights: [[`${DLG} .pp-row`, 40], [`${DLG} .pp-chip`, 36]] });
    // 主开发 r7540 (F-b): WHAT THE ROOM HOLDS at 360 × 740, said beside the census — the dialog's box, its scrolling body's room against
    // its scroll height, and each part's height (the body's own parts, then the dialog's) — the phone form is chosen from these numbers
    const room360 = await p2.ev(`(() => { const d = document.querySelector('${DLG}'); if (!d) return null; const b = d.querySelector('.bwho-body') || d; const h = (e) => Math.round(e.getBoundingClientRect().height); const nm = (e) => String(e.className || e.tagName).split(' ')[0] || e.tagName; return { vh: innerHeight, dialog: h(d), body: { room: b.clientHeight, scroll: b.scrollHeight }, bodyParts: [...b.children].filter((c) => getComputedStyle(c).display !== 'none').map((c) => nm(c) + ' ' + h(c)), dialogParts: [...d.children].map((c) => nm(c) + ' ' + h(c)), peers: [...d.querySelectorAll('.bwho-peers > *')].filter((c) => getComputedStyle(c).display !== 'none').map((c) => nm(c) + ' ' + h(c)) }; })()`);
    console.log(`    (⑧ 360 px, the room: ${J(room360)})`);
    const dW = await p2.ev(`Math.round(document.querySelector('${DLG}').getBoundingClientRect().width)`);
    const docW = await p2.ev('document.documentElement.scrollWidth');
    ok(!r360.problems.length && dW <= 360 && docW <= 360, `⑧ 360 px: the dialog ${dW} px, the page ${docW} px wide; picker rows ≥ 40 px, chips ≥ 36 px, every part inside the dialog`, r360.problems);
    // 主开发 r7621: WHERE A LINK CANNOT BE MADE AND NONE STANDS (this hub runs with no sign-in) the linked section draws NOTHING — read
    // once the dialog's links answered (the section's own mark), never before
    const read360 = await until(() => p2.ev(`(() => { const p = document.querySelector('${DLG} .bwho-peers'); return p && p.dataset.linksRead ? { read: p.dataset.linksRead, shown: getComputedStyle(p).display !== 'none', parts: p.querySelectorAll('input, button, .bwho-peer-row').length } : null; })()`), 8000, 80);
    ok(!!read360 && read360.shown === false, `⑧ 360 px, a hub with NO sign-in (no link can be made, none stands): the linked section draws nothing — no row, no box, no button: the release's dialog (${J(read360)})`);
    await p2.shot('08-zh-dialog-360', DLG);

    // ═══ ⑧ ja and en once each ═══
    for (const [lang, want] of [['ja', { title: 'work を使える会話', all: 'すべてのエージェント', change: '変更…', ph: '会話やタスクグループを追加…' }], ['en', { title: 'Who can use work?', all: 'All agents', change: 'Change…', ph: 'Add a conversation or Task Group…' }]]) {
      console.log(`— ⑧ ${lang}`);
      await p1.load(lang, 1280, 800);
      await p1.openPanel();
      const c = await p1.text(`${ROW} .bprof-who-change`);
      await p1.click(`${ROW} .bprof-who-change`);
      await until(() => p1.ev(`!!document.querySelector('${DLG} .pp-chip')`), 8000, 60);
      const got = { title: await p1.text(`${DLG} .dialog-header h3`), all: await p1.text(`${DLG} .pp-list .pp-row-everyone .pp-name`), change: c, ph: await p1.ev(`document.querySelector('${DLG} .pp-input').placeholder`) };
      const rL = await p1.rects({ pairs: [[DLG, '.pp-chip, button, .bwho-answer, .pp-input'], [`${DLG} .pp-list`, '.pp-row', { h: true }]], viewport: true });
      ok(J(got) === J(want) && !rL.problems.length, `⑧ ${lang}: ${J(got)}`, { got, want, problems: rL.problems });
      await p1.shot(`09-${lang}-dialog`, DLG);
      await p1.ev(`document.getElementById('browser-who-dialog')?.remove()`);
    }
    // ═══ ⑨ the phone (360 × 740) in zh / ja / en with BOTH notes shown — the verifier's shots: 0 px lines overlapping each
    // other and the remote line, the sentence cut at the screen's edge (zh "会关闭）", en "(th", ja "（その中") ═══
    console.log('— ⑨ the two notes on the phone, zh / ja / en');
    const at9 = await api('POST', '/api/browser/attach', { sessionId: SID.west, profile: 'work' });
    ok(at9.status === 200 && verdictOf(at9.json.lease), '⑨ Example West holds a tab in work again (the list admits it) — the lease the empty list would take away', at9.json);
    for (const lang of ['zh', 'ja', 'en']) {
      await p2.load(lang, 360, 740, true);
      await p2.ev(`(() => { window.app.openBrowserProfiles(); return true; })()`);
      await until(() => p2.ev(`!!document.querySelector('${ROW} .bprof-who-change')`), 10000, 100);
      await p2.ev(`(() => { const b = document.querySelector('${ROW} .bprof-who-change'); b.scrollIntoView({ block: 'center' }); return true; })()`);
      await p2.click(`${ROW} .bprof-who-change`);
      await until(() => p2.ev(`!!document.querySelector('${DLG} .pp-chip')`), 8000, 60);
      for (let i = 0; i < 12 && (await p2.ev(`document.querySelectorAll('${DLG} .pp-chip').length`)); i++) { await p2.click(`${DLG} .pp-chip .pp-chip-x`); await p2.frames(); }
      const nPatch = (await patches(p2)).length;
      await p2.click(`${DLG} .bwho-footer .mounts-btn-primary`);
      await p2.frames();
      const n9 = await p2.notes(DLG);
      const cls9 = n9.shown.map((x) => x.cls).join(',');
      ok(cls9 === 'bwho-lose,bwho-refusal' && !n9.problems.length && (await patches(p2)).length === nPatch, `⑨ ${lang} 360 px: both notes are real lines (${n9.shown.map((x) => x.h + ' px').join(' + ')}), wrapped inside the dialog, never over each other, the remote line or the footer — and no request was sent`, { shown: n9.shown, problems: n9.problems });
      await p2.shot(`10-${lang}-dialog-notes-360`, DLG);
      if (lang === 'zh') {
        // CONTROL (in the page): the pre-fix write — the sentence put into the glyph's span — is caught by the same judge
        const ctl9 = await p2.ev(`(() => { const n = document.querySelector('${DLG} .bwho-lose'); const ic = n.querySelector('.chan-ic'), tx = n.querySelector('.chan-note-text'); const keep = { ic: ic.innerHTML, tx: tx.textContent }; ic.textContent = tx.textContent; tx.textContent = ''; const r = (${NOTES.toString()})(${J(DLG)}); ic.innerHTML = keep.ic; tx.textContent = keep.tx; return r.problems; })()`);
        ok(verdictOf(ctl9.some((x) => /bwho-lose/.test(x))), `CONTROL: the pre-fix note (the sentence inside the glyph's span) fails the judge (${ctl9.slice(0, 3).join('; ')})`);
      }
      await p2.ev(`document.getElementById('browser-who-dialog')?.remove()`);
    }

    // ═══ ⑪ LINKED VIBESPACES, SEEN (row B-98ea lane A; the header says what and why): a SECOND hub, sign-in ON, through the suite's
    // ONE server start (bootServer) from a second copy of the tree UNDER ROOT — so the cleanup's endRootedProcesses over ROOT ends it
    // and all it started, as it ends the first — and a THIRD tab of the same Chrome (/json/new — a tab, never a second launch) ═══
    await (async () => {
      console.log('— ⑪ linked VibeSpaces: a second hub (sign-in on), a third tab');
      const T2 = path.join(ROOT, 'app2'), HOME2 = path.join(ROOT, 'home2');
      for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(HOME2, d), { recursive: true });   // scratchHome's folders
      for (const f of ['src', 'public']) fs.cpSync(path.join(WT, f), path.join(T2, f), { recursive: true });   // the scratch copy's own bundle, built once above
      for (const f of ['server.js', 'package.json']) fs.copyFileSync(path.join(WT, f), path.join(T2, f));
      for (const f of BIN_FILES) { const to = path.join(T2, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(repo, f), to); fs.chmodSync(to, fs.statSync(path.join(repo, f)).mode); }
      fs.symlinkSync(path.join(repo, 'node_modules'), path.join(T2, 'node_modules'));

      // THE FACTS THAT LIFT THE TWO SCENES (the coordinator's condition, r7416: by a FACT read from the tree, never a flag; 主开发 r7703 (4):
      // each fact reads the road its scene really uses):
      //   S2b (the tick SAVED) — the who-dialog's OWN Save door (src/routes/browser-trace.js) hands its rows to the one resolver
      //     (src/who-rows.js) and that resolver passes a linked VibeSpace's row whole (walked here, a row of the model's own shape);
      //   S5 (a holder's newest commands) — lane B: src/routes/browser.js EXPORTS dialogAnswerFor / dialogTargetFor / endVerb / foreignOf
      //     as functions (src/server/browser-peer-door.js answers peer_unavailable without the four); and it needs S2b's grant
      const ROUTES2 = path.join(T2, 'src', 'routes', 'browser.js');
      const roadS2b = await (async () => {
        const missing = [];
        let text = ''; try { text = fs.readFileSync(path.join(T2, 'src', 'routes', 'browser-trace.js'), 'utf8'); } catch { text = ''; }
        if (!text.includes('resolveWhoRows(')) missing.push('the who-dialog\'s Save door (src/routes/browser-trace.js) does not hand its rows to resolveWhoRows');
        try {
          const W = require(path.join(T2, 'src', 'who-rows.js')), B2 = require(path.join(T2, 'src', 'browser-profiles.js'));
          const sv = B2.useShapeVerdict({ mode: 'only', who: [{ kind: 'peer', peer: 'pl-0a1b2c3d', of: 'everyone' }] });
          const r = sv.ok ? await W.resolveWhoRows(sv, {}) : null;
          if (!(r && r.ok && r.use.who[0] && r.use.who[0].kind === 'peer')) missing.push(`the one resolver does not pass a linked VibeSpace's row whole (${JSON.stringify(sv.ok ? r : sv)})`);
        } catch (e) { missing.push(`src/who-rows.js does not load in the suite (${String((e && e.message) || e).slice(0, 80)})`); }
        return { runs: !missing.length, missing };
      })();
      const laneB = (() => {
        const missing = [];
        let r = null; try { r = require(ROUTES2); } catch (e) { missing.push(`src/routes/browser.js does not load in the suite (${String((e && e.message) || e).slice(0, 80)})`); }
        const absent = r ? ['dialogAnswerFor', 'dialogTargetFor', 'endVerb', 'foreignOf'].filter((n) => typeof r[n] !== 'function') : [];
        if (absent.length) missing.push(`src/routes/browser.js exports no ${absent.join(' / ')} as a function`);
        if (!roadS2b.runs) missing.push('S2b\'s grant (its road, above)');
        return { runs: !missing.length, missing };
      })();
      console.log(`  · ⑪ the scenes' facts: S2b ${roadS2b.runs ? 'RUNS (the dialog\'s Save door hands a linked VibeSpace\'s row to the one resolver, which passes it whole)' : 'skipped'}; S5 ${laneB.runs ? 'RUNS (lane B stands: the four helpers exported)' : 'skipped'}`);
      if (!roadS2b.runs) skip(`⑪ S2b, the tick SAVED and read back (zh + en, 21b-*-linked-tick-saved) — its road is not in this tree: ${roadS2b.missing.join('; ')}`);
      if (!laneB.runs) skip(`⑪ S5, a holder's newest commands in «Linked VibeSpaces» (zh + en, 23-*-linked-holder-commands) — it needs lane B of row B-98ea, not in this tree: ${laneB.missing.join('; ')}`);

      // ── the second hub: sign-in ON (a made-up password — the linked doors refuse a hub without one: open_instance) ──
      const SIGN_IN2 = 'who-linked-sign-in-7';
      const H2 = { hub: null, port: 0, origin: '' };
      const VNC2 = await vncEnv();   // its own singleton-Desktop names: two hubs run at once
      // a start (and S4's start again): a free port each time; the address the mint names is that port's (src/server/instance-url.js,
      // the env road VIBESPACE_PUBLIC_URL — the hub has no other address a code could carry)
      const bootHub2 = async () => {
        H2.port = await freePort(); H2.origin = `http://127.0.0.1:${H2.port}`;
        H2.hub = await bootServer({ cwd: T2, port: H2.port, home: HOME2, password: SIGN_IN2, extraEnv: { ...VNC2, VIBESPACE_PUBLIC_URL: H2.origin } });
        return H2.hub.ready;
      };
      if (!ok(linkedVerdict(await bootHub2()), `⑪ the second hub booted through the suite's one server start — sign-in on, its tree and HOME under ROOT, its address ${H2.origin}`, H2.hub && H2.hub.journalOf().slice(-800))) return;

      // ── the other side's half, by the product's own doors: the code decoded (src/peer-link.js decodeCode), a fresh link secret
      // (vslk_ + 43 base64url characters, LINK_SECRET_RE), its sha256 the proof; the secret is kept here, never printed ──
      const SECRETS = new Map();
      const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
      const pairWith = async (code, name) => {
        const d = PLINK.decodeCode(code, { now: Date.now() });
        if (!d.ok) return { ok: false, why: `the code does not decode (${d.code})` };
        const secret = PLINK.LINK_SECRET_PREFIX + crypto.randomBytes(32).toString('base64url');
        if (!PLINK.LINK_SECRET_RE.test(secret)) return { ok: false, why: 'the made secret is no link secret' };
        const r = await fetch(`${H2.origin}/api/peer-link/pair`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: J({ v: 1, nonce: d.n, proof: sha256(secret), name }) });
        let json = null; try { json = await r.json(); } catch { json = null; }
        const link = json && json.link;
        const done = r.status === 200 && !!(json && json.ok) && /^pl-[0-9a-f]{8}$/.test(String(link || ''));
        if (done) SECRETS.set(link, secret);
        return { ok: done, status: r.status, json, link, address: d.u, name: d.m };
      };
      const askRun = async (link, profile) => {
        const r = await fetch(`${H2.origin}/api/peer-link/ask`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SECRETS.get(link)}` }, body: J({ v: 1, ask: 'browser.run', conversation: { key: 'conv-b-1', name: 'Planner' }, profile, argv: ['get', 'title'] }) });
        let json = null; try { json = await r.json(); } catch { json = null; }
        return { status: r.status, ok: !!(json && json.ok), code: (json && json.code) || null, why: (json && json.why) || null };
      };
      // the page signs in as a person's browser does: the sign-in page, then POST /api/login with the password (the cookie it sets)
      const signIn2 = async (P) => {
        await P.send('Page.navigate', { url: `${H2.origin}/login?cb=${Date.now()}` });
        return !!(await until(async () => (await P.ev(`location.origin === ${J(H2.origin)} && document.readyState === 'complete' ? fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: ${J(SIGN_IN2)} }) }).then((r) => r.status) : 0`)) === 200, 20000, 250));
      };
      const t3 = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: 'PUT' })).json();
      p3 = await pageOf(t3, { origin: () => H2.origin, stubs: [], answers: true, signIn: signIn2, settled: '!!(window.app._browserProfiles && (window.app._browserProfiles.profiles || []).length)' });
      await p3.front();
      if (!ok(linkedVerdict(await signIn2(p3)), '⑪ the third tab signed in to the second hub (POST /api/login with its password)')) return;
      // (asked again while the hub's browser side still starts: a refused create makes nothing)
      let made2 = null;
      await until(async () => { made2 = await p3.ev(`fetch('/api/browser/profiles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ label: 'work' }) }).then((r) => r.json())`); return !!(made2 && made2.profile && made2.profile.id); }, 15000, 500);
      const P2 = made2 && made2.profile && made2.profile.id;
      if (!ok(linkedVerdict(/^bp-[0-9a-f]{8}$/.test(String(P2 || ''))), `⑪ the profile "work" made on the second hub through the page's own door (${P2})`, made2)) return;
      const ROW2 = `.bprof-profile[data-profile-id="${P2}"]`;

      // ── the third tab's helpers: what the page read back, a mark on the element a real mouse presses, the panel and the dialog ──
      const nAnswers = () => p3.ev('window.__who.answers.length');
      const answersFrom = (n, re) => p3.ev(`window.__who.answers.slice(${n}).filter((a) => ${re}.test(a.method + ' ' + a.url))`);
      const mark = (name, expr) => p3.ev(`(() => { document.querySelectorAll('[data-who-test="${name}"]').forEach((e) => e.removeAttribute('data-who-test')); const e = ${expr}; if (!e) return false; e.setAttribute('data-who-test', '${name}'); return true; })()`);
      const press = async (name, expr) => (await mark(name, expr)) && p3.click(`[data-who-test="${name}"]`);
      const openPanel2 = async (sel) => {
        await p3.ev(`(() => { for (const id of [...window.app.wm.windows.keys()]) { try { window.app.wm.closeWindow(id); } catch {} } window.app.openBrowserProfiles(); return true; })()`);
        return !!(await until(() => p3.ev(`!!document.querySelector(${J(sel)})`), 10000, 80));
      };
      const openWho2 = async () => {
        await p3.ev(`document.getElementById('browser-who-dialog')?.remove()`);
        if (!(await p3.click(`${ROW2} .bprof-who-change`))) return false;
        return !!(await until(() => p3.ev(`!!document.querySelector('${DLG} .bwho-peer-name')`), 10000, 80));
      };
      const linkNames = () => p3.ev(`[...document.querySelectorAll('.bprof-linked-row .bprof-linked-name')].map((e) => e.textContent)`);
      const endOf = (name, word) => `[...document.querySelectorAll('.bprof-linked-row')].filter((r) => (r.querySelector('.bprof-linked-name') || {}).textContent === ${J(name)}).map((r) => [...r.querySelectorAll('button')].find((b) => b.textContent === ${J(word)}))[0]`;
      const confirmOf = (word) => `[...document.querySelectorAll('button.btn-create')].filter((b) => b.textContent === ${J(word)}).pop()`;
      // 主开发 r10441 (a) — THE END's LEG READS WHAT IT SAYS (2.369.438's own run read S4 zh red on its first try: the confirm never pressed,
      // no End asked, the row «gone» by the page alone): the confirm's own button marked and pressed UNTIL THE PRESS LANDS (a press is
      // dispatched only when its hit lands — never twice); the page marked, so a reload during the press is NAMED (a reload empties the page's
      // rows and its record of answers); the link's going read from the HUB's own links door (the page's sign-in) as well as from the page
      const pressConfirm = async (word) => !!(await until(async () => (await mark('end-ok', confirmOf(word))) && (await p3.click('[data-who-test="end-ok"]')), 5000, 100));
      const docMark = (tag) => p3.ev(`(() => { window.__whoDoc = ${J(tag)}; return true; })()`);
      const docIs = async (tag) => (await p3.ev(`window.__whoDoc === ${J(tag)}`)) === true;
      const linksDoor = () => p3.ev(`fetch('/api/peer-link/links').then((r) => r.json()).then((j) => (j.links || []).map((l) => l.name)).catch(() => null)`);
      const replyOf = async (n, re) => (await until(async () => { const a = await answersFrom(n, re); return a.length ? a : null; }, 8000, 100)) || [];
      const shotLinked = async (file) => { await p3.ev(`(() => { const l = document.querySelector('.bprof-linked'); if (l) l.scrollIntoView({ block: 'nearest' }); return true; })()`); await p3.frames(); await p3.shot(file, '.bprof-linked'); };
      const scrollTo = (sel, block) => p3.ev(`(() => { const e = ${sel}; if (e) e.scrollIntoView({ block: ${J(block)} }); return true; })()`);

      // the names: this side's, as its owner types it at the mint; each linked VibeSpace's own (a row draws each as that side's own words)
      const LINKED = {
        zh: { typed: '书房的 VibeSpace', main: '桌面 B', spare: '桌面 D' },
        en: { typed: 'Study VibeSpace', main: 'Desk B', spare: 'Desk D' },
      };
      const spare = {};
      for (const lang of ['zh', 'en']) {
        const L = LINKED[lang], w = (k, p) => tr(lang, k, p);
        console.log(`— ⑪ ${lang}: S1 the mint, S2 the tick${roadS2b.runs ? (laneB.runs ? ' (S2b saved, S5 the holder)' : ' (S2b saved)') : ''}, S3 End link`);
        await p3.load(lang, 1280, 800);
        ok(linkedVerdict(await openPanel2(`${ROW2} .bprof-who-change`)), `⑪ ${lang}: the second hub's Agent browser panel shows the row "work"`);

        // ── S1: the name TYPED in its box at the mint, the code shown ──
        ok(linkedVerdict(await openWho2()), `⑪ S1 ${lang}: the who-dialog opens on "work", its linked section drawn (the name box)`);
        await p3.click(`${DLG} .bwho-peer-name`);
        await p3.type(L.typed);
        ok(linkedVerdict(await press('mint', `[...document.querySelectorAll('${DLG} .bwho-peers button')].find((b) => b.textContent === ${J(w('Link another VibeSpace…'))})`)), `⑪ S1 ${lang}: «${w('Link another VibeSpace…')}» pressed (a real mouse) with "${L.typed}" typed`);
        const code = await until(() => p3.ev(`(() => { const i = document.querySelector('${DLG} .bwho-peer-code-text'); return i && i.value ? i.value : null; })()`), 10000, 80);
        const s1 = await p3.ev(`(() => { const d = document.querySelector('${DLG}'); const n = d && d.querySelector('.bwho-peer-name'), note = d && d.querySelector('.bwho-peer-code .agents-note'), refused = d && d.querySelector('.bwho-peer-refused'); return { typed: n ? n.value : null, note: note ? note.textContent : null, refused: refused ? refused.textContent : null }; })()`);
        const dec = code ? PLINK.decodeCode(code, { now: Date.now() }) : { ok: false, code: 'no code shown' };
        const note1 = w('Give this code to the person of the other VibeSpace. It works once, for 10 minutes. A link by itself lets nobody use anything.');
        ok(linkedVerdict(/^vsil_/.test(String(code || '')) && s1 && s1.typed === L.typed && s1.note === note1 && !s1.refused && dec.ok && dec.m === L.typed && dec.u === H2.origin),
          `⑪ S1 ${lang}: the name typed in its box ("${s1 && s1.typed}") and the code shown (${String(code || '').slice(0, 12)}…, ${String(code || '').length} characters) — it carries this VibeSpace's address (${dec.u}) and the typed name ("${dec.m}"); under it "${s1 && s1.note}"`, { s1, dec });
        await scrollTo(`document.querySelector('${DLG} .bwho-peer-code')`, 'nearest');
        await p3.frames();
        await p3.shot(`20-${lang}-linked-mint-typed-name`, DLG);
        const pr = code ? await pairWith(code, L.main) : { ok: false, why: 'no code was shown' };
        if (!ok(linkedVerdict(pr.ok && pr.json.name === L.typed), `⑪ S1 ${lang}: the other side pairs with it (POST /api/peer-link/pair — a fresh link secret's sha256 the proof, its own name "${L.main}") ⇒ ${pr.link}; the answer names this side as typed ("${pr.json && pr.json.name}")`, pr)) return;

        // ── S2: the standing link TICKED — its box checked, the hand-over sentence under it ──
        ok(linkedVerdict(await openWho2()), `⑪ S2 ${lang}: the dialog opened again (its links are read at the open)`);
        const rowWords = w('All conversations of {name}', { name: L.main });
        const boxOf = `[...document.querySelectorAll('${DLG} .bwho-peer-row')].filter((l) => l.textContent.trim() === ${J(rowWords)}).map((l) => l.querySelector('input[type="checkbox"]'))[0]`;
        ok(linkedVerdict(!!(await until(() => mark('tick', boxOf), 8000, 100))), `⑪ S2 ${lang}: the link's row «${rowWords}» is drawn`);
        await scrollTo(`(document.querySelector('[data-who-test="tick"]') || {}).parentElement`, 'start');
        ok(linkedVerdict(await p3.click('[data-who-test="tick"]')), `⑪ S2 ${lang}: its box ticked (a real mouse)`);
        await p3.frames();
        const hand = WHO_MODEL.peerHandOverSentence(L.main, w);
        const tick = () => p3.ev(`(() => { const b = document.querySelector('[data-who-test="tick"]'), s = document.querySelector('${DLG} .bwho-peer-sentence'); if (!b || !s) return null; const lb = b.closest('label').getBoundingClientRect(), sb = s.getBoundingClientRect(); return { checked: b.checked, shown: getComputedStyle(s).display !== 'none' && sb.height > 0, under: sb.top >= lb.bottom - 1, text: s.textContent }; })()`);
        const s2 = await tick();
        ok(linkedVerdict(s2 && s2.checked && s2.shown && s2.under && s2.text === hand), `⑪ S2 ${lang}: the box is checked and the hand-over sentence stands under it ("${s2 && String(s2.text).slice(0, 70)}…")`, { s2, want: hand });
        await p3.shot(`21-${lang}-linked-tick-handover`, DLG);

        if (roadS2b.runs) {
          // ── S2b (the dialog's own Save door): the tick SAVED — ONE PATCH, the server's list holds it, the dialog opened again draws it checked ──
          const n2 = await nAnswers();
          ok(linkedVerdict(await p3.click(`${DLG} .bwho-footer .mounts-btn-primary`)), `⑪ S2b ${lang}: «${w('Save')}» pressed`);
          await until(() => p3.ev(`!document.getElementById('browser-who-dialog')`), 8000, 80);
          const saved = await answersFrom(n2, new RegExp(`^PATCH /api/browser/profiles/${P2}$`));
          const read2 = await p3.ev(`fetch('/api/browser/profiles/${P2}/use').then((r) => r.json())`);
          const heldTick = ((read2 && read2.use && read2.use.who) || []).some((x) => x && x.kind === 'peer' && x.peer === pr.link);
          ok(linkedVerdict(saved.length === 1 && saved[0].status === 200 && heldTick), `⑪ S2b ${lang}: ONE PATCH, answered ${saved[0] && saved[0].status}; the server's list holds the tick {kind:'peer', peer:'${pr.link}'}`, { saved, use: read2 && read2.use });
          ok(linkedVerdict(await openWho2()), `⑪ S2b ${lang}: the dialog opened again`);
          const s2b = await until(async () => ((await mark('tick', boxOf)) ? tick() : null), 8000, 100);
          ok(linkedVerdict(s2b && s2b.checked && s2b.shown && s2b.under && s2b.text === hand), `⑪ S2b ${lang}: the saved tick read back — its box checked at the open, the sentence under it`, s2b);
          await scrollTo(`(document.querySelector('[data-who-test="tick"]') || {}).parentElement`, 'start');
          await p3.frames();
          await p3.shot(`21b-${lang}-linked-tick-saved`, DLG);
        }
        await p3.ev(`document.getElementById('browser-who-dialog')?.remove()`);
        if (roadS2b.runs) {
          // ── S2c (主开发 r7853): WHOEVER MAY USE A PROFILE IS DRAWN ON ITS ROW — the panel's row of "work" draws the linked grant as a chip
          //    of its own, beside «All agents» (All admits no linked holder), named by its tooltip; no «nobody» ──
          ok(linkedVerdict(await openPanel2(`${ROW2} .bprof-who-chip.is-linked`)), `⑪ S2c ${lang}: the panel's row of "work" draws a linked VibeSpace's chip`);
          const chipName = L.main, chipReach = w('all its conversations');
          const s2c = await until(async () => { const v = await p3.ev(`(() => { const row = document.querySelector(${J(ROW2)}); if (!row) return null; const c = [...row.querySelectorAll('.bprof-who-chip.is-linked')].map((e) => ({ text: (e.querySelector('.bprof-who-name') || {}).textContent || '', reach: (e.querySelector('.bprof-who-reach') || {}).textContent || '', title: e.title || '' })); const all = row.querySelector('.bprof-who-all'); const nb = row.querySelector('.bprof-who-nobody'); const an = all && all.querySelector('.bprof-who-name'); return { c, all: !!all && all.style.display !== 'none', allName: an ? an.textContent : null, allCut: !!an && an.scrollWidth > an.clientWidth + 1, ownLine: !!row.querySelector('.bprof-who-linked .bprof-who-chip.is-linked'), nobody: !!nb && nb.style.display !== 'none' && !!nb.textContent }; })()`); return v && v.c.some((x) => x.text === chipName) ? v : null; }, 8000, 100);
          ok(linkedVerdict(s2c && s2c.all && s2c.allName === w('All agents') && !s2c.allCut && s2c.ownLine), `⑪ S2c ${lang}: BOTH NAMES READABLE (主开发 r7996): «${w('All agents')}» whole on its line, the linked chip on a line of its own`, s2c);
          ok(linkedVerdict(s2c && s2c.all && !s2c.nobody && s2c.c.some((x) => x.text === chipName && x.reach === chipReach && x.title.startsWith(chipName + ' — '))), `⑪ S2c ${lang}: «${chipName}» («${chipReach}») drawn beside «${w('All agents')}», named by its tooltip, no «nobody»`, s2c);
          await scrollTo(`document.querySelector(${J(ROW2)})`, 'nearest');
          await p3.frames();
          await p3.shot(`21c-${lang}-linked-chip-row`, ROW2);
        }

        if (roadS2b.runs) {
          // ── S6 (row B-98ea unit 3, 主开发 r11081 R6 — THE PICTURES for the owner): each conversation of ‹B› that ASKED drawn under «All
          //    conversations of ‹B›», by the name ‹B› gave it — an asker, a refused asker (left out), one not asking now (a stored left-out
          //    that never asked), the dead row (a resume that copied it: its new key said «from» the old), one with no lasting id (no input);
          //    «All» ticked with one left out, then «All» unticked (each an «Allow» choice); one allowed BY NAME saved and read back ──
          //    The follow (主开发 r11206, narrowed by r11280): M2 no input at all where nothing can be chosen; H1 a leave-out holds for the id
          //    it names: a LEFT-OUT conversation (Dot) copied under a new id that states Dot's as «from» is ADMITTED; H3 the words say exactly
          //    that — Dot's row «its new id comes in … leave its row out», the copy an ORDINARY row with its box and one line more, and the
          //    group's one sentence; R2 two rows of one name each with a short tail of its key; M1 the card's chip names the one conversation
          //    allowed by name
          // S6 runs BEFORE S5 and puts the grant back as it stood (S2b's) when it ends — S5's holder, S3's count and the next
          // language's S2c read that grant, never S6's narrowed one
          const before6 = await p3.ev(`fetch('/api/browser/profiles/${P2}/use').then((r) => r.json())`);
          const askAs = async (conv) => {
            const r = await fetch(`${H2.origin}/api/peer-link/ask`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SECRETS.get(pr.link)}` }, body: J({ v: 1, ask: 'browser.profiles', conversation: conv }) });
            let json = null; try { json = await r.json(); } catch { json = null; }
            return { status: r.status, n: json && Array.isArray(json.profiles) ? json.profiles.length : null };
          };
          const ADA = { key: 'conv-u3-ada', name: 'Ada <i>notes</i>' }, BEE = { key: 'conv-u3-bee', name: 'Bee' }, FRESH = { key: 'webui:sess-u3-1', name: 'Fresh' };
          const OLD = { key: 'conv-u3-old', name: 'Copy' }, NEW = { key: 'conv-u3-new', name: 'Copy', from: 'conv-u3-old' }, GONE = { key: 'conv-u3-gone', name: 'Gone' };
          const DOT = { key: 'conv-u3-dot', name: 'Dot' }, DOT2 = { key: 'conv-u3-dot2', name: 'Dot', from: ['conv-u3-dot'] };   // M3: «from» as the list
          const one = (c) => ({ kind: 'peer', peer: pr.link, of: 'conversation', key: c.key, name: c.name });
          const put = await p3.ev(`fetch('/api/browser/profiles/${P2}', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ use: { mode: 'only', who: [{ kind: 'peer', peer: ${J(pr.link)}, of: 'everyone' }], except: [${J(one(BEE))}, ${J(one(GONE))}, ${J(one(DOT))}] }, base: ${J(before6 && before6.base)} }) }).then((r) => r.status)`);
          const asked = [];
          for (const c of [OLD, ADA, FRESH, BEE, NEW, DOT, DOT2]) asked.push(await askAs(c));
          ok(linkedVerdict(put === 200 && asked.every((a) => a.status === 200) && asked[1].n === 1 && asked[3].n === 0 && asked[4].n === 1),
            `⑪ S6 ${lang}: «All conversations of ${L.main}» with Bee, Gone and Dot LEFT OUT written (${put}); conversations asked (browser.profiles) — Ada admitted, Bee refused (left out), a copy of one not left out asking «from» its old key admitted`, { put, asked });
          ok(linkedVerdict(asked[5].n === 0 && asked[6].n === 1),
            `⑪ S6 ${lang}: H1 — Dot left out is refused; its COPY asking under a new id, stating Dot's as «from», is ADMITTED (a leave-out holds for the id it names; «from» reads into no verdict)`, { dot: asked[5], copy: asked[6] });
          // P1 (主开发 r11278): the card's chip is never wider than the row — «All conversations of ‹B›» with Bee, Gone and Dot left out reads
          // «‹B› · all but 3» (its tooltip says it whole), both parts drawn whole
          ok(linkedVerdict(await openPanel2(`${ROW2} .bprof-who-chip.is-linked`)), `⑪ S6 ${lang}: the panel's row of "work" draws the linked chip (P1)`);
          const p1 = await until(async () => { const v = await p3.ev(`(() => { const row = document.querySelector(${J(ROW2)}); if (!row) return null; return [...row.querySelectorAll('.bprof-who-chip.is-linked')].map((e) => { const n = e.querySelector('.bprof-who-name'), r = e.querySelector('.bprof-who-reach'); return { text: (n || {}).textContent || '', reach: (r || {}).textContent || '', title: e.title || '', name: n ? n.clientWidth : 0, nameWhole: n ? n.scrollWidth : 0, reachW: r ? r.clientWidth : 0, reachWhole: r ? r.scrollWidth : 0 }; }); })()`); return v && v.some((x) => x.text === L.main && x.reach === w('all but {n}', { n: 3 })) ? v : null; }, 8000, 100);
          const p1c = (p1 || []).find((x) => x.text === L.main) || {};
          ok(linkedVerdict(!!p1 && p1c.title.includes(w('all its conversations but {n} left out', { n: 3 })) && p1c.name >= p1c.nameWhole - 1 && p1c.reachW >= p1c.reachWhole - 1 && !(p1 || []).some((x) => x.text === L.main && x.reach === w('all its conversations'))),
            `⑪ S6 ${lang}: P1 — with three left out the chip reads «${L.main}» · «${w('all but {n}', { n: 3 })}», both drawn whole, its tooltip «${w('all its conversations but {n} left out', { n: 3 })}» — never «${w('all its conversations')}»`, p1);
          await scrollTo(`document.querySelector(${J(ROW2)})`, 'nearest');
          await p3.frames();
          await p3.shot(`24f-${lang}-linked-chip-all-but-three`, ROW2);
          ok(linkedVerdict(await openWho2()), `⑪ S6 ${lang}: the dialog opened (its links and their asked lists read at the open)`);
          const rowsNow = () => p3.ev(`[...document.querySelectorAll('${DLG} .bwho-peer-conv')].map((r) => ({ key: r.dataset.key, state: r.dataset.state, what: (r.querySelector('.bwho-peer-conv-what') || {}).textContent || '', name: (r.querySelector('.bwho-peer-conv-name') || {}).textContent, markup: !!r.querySelector('.bwho-peer-conv-name *'), words: (r.querySelector('.bwho-peer-conv-words') || {}).textContent, checked: !!(r.querySelector('input') || {}).checked, input: !!r.querySelector('input'), more: (r.querySelector('.bwho-peer-conv-more') || {}).textContent || '' }))`);
          const r6 = await until(async () => { const v = await rowsNow(); return v && v.length >= 8 ? v : null; }, 8000, 100);
          const byKey = (k) => (r6 || []).find((x) => x.key === k) || {};
          const states = Object.fromEntries((r6 || []).map((x) => [x.key, x.state]));
          ok(linkedVerdict(states[ADA.key] === 'asker' && states[BEE.key] === 'refused' && states[FRESH.key] === 'nobox' && states[OLD.key] === 'dead' && states[NEW.key] === 'asker' && states[GONE.key] === 'stored' && states[DOT.key] === 'dead' && states[DOT2.key] === 'asker'),
            `⑪ S6 ${lang}: each row kind drawn — an asker, a refused asker, one with no lasting id, the dead row, its new key's own row, one not asking now, a left-out one's dead row and its copy (an ordinary asker)`, r6);
          ok(linkedVerdict(byKey(ADA.key).name === ADA.name && byKey(ADA.key).markup === false), `⑪ S6 ${lang}: R2 — the name ‹B› gave («${ADA.name}») drawn as TEXT (no element made of its markup)`, byKey(ADA.key));
          ok(linkedVerdict(byKey(BEE.key).checked && byKey(GONE.key).checked && !byKey(ADA.key).checked && byKey(FRESH.key).input === false && byKey(FRESH.key).what === '' && byKey(BEE.key).what === w('Leave out')
            && byKey(GONE.key).words === w('as {b} reported it · not asking now', { b: L.main })
            && String(byKey(OLD.key).words).includes(w('now asks under a new id on {b} (the conversation was resumed as a copy); its new id comes in under «All conversations of {b}»: leave its row out to keep it out', { b: L.main }))
            && byKey(FRESH.key).words === w('has no lasting id on {b} yet; it can be chosen once it asks again', { b: L.main }) && String(byKey(BEE.key).words).endsWith(w('its last ask was refused'))),
            `⑪ S6 ${lang}: «All» ticked — each row a «${w('Leave out')}» choice, Bee and Gone left out (checked); M2: the one with no lasting id has NO INPUT (its name and its one sentence); H3: the dead row says its new id comes in (leave ITS row out); each row's words this side's own`, r6);
          ok(linkedVerdict(byKey(DOT.key).checked && byKey(DOT.key).input && String(byKey(DOT.key).words).includes(w('now asks under a new id on {b} (the conversation was resumed as a copy); its new id comes in under «All conversations of {b}»: leave its row out to keep it out', { b: L.main }))
            && byKey(DOT2.key).input === true && !byKey(DOT2.key).checked && byKey(DOT2.key).what === w('Leave out') && byKey(DOT2.key).more === w('as {b} reports it, a copy of {name}, which is left out', { b: L.main, name: 'Dot' })),
            `⑪ S6 ${lang}: H3 — Dot's row (its tick on) says its new id comes in and how to keep it out; its copy is an ORDINARY row with its box and one line more «${w('as {b} reports it, a copy of {name}, which is left out', { b: L.main, name: 'Dot' })}»`, { dot: byKey(DOT.key), copy: byKey(DOT2.key) });
          const holds = await p3.ev(`[...document.querySelectorAll('${DLG} .bwho-peer-holds')].map((e) => e.textContent)`);
          ok(linkedVerdict(Array.isArray(holds) && holds.includes(w('Leave out holds for the conversation as it is now: resumed as a copy on {b} it gets a new id and comes in again. To keep one out for good, allow the others by name.', { b: L.main }))),
            `⑪ S6 ${lang}: H3 — ONE sentence where the leave-outs are chosen: what a leave-out holds for, and the form that holds (allow by name)`, holds);
          const tailOf = (k) => w('id …{tail}', { tail: k.slice(-6) });
          ok(linkedVerdict([OLD, NEW, DOT, DOT2].every((c) => String(byKey(c.key).words).endsWith(' · ' + tailOf(c.key))) && ![ADA, BEE, GONE, FRESH].some((c) => String(byKey(c.key).words).includes(tailOf(c.key)))),
            `⑪ S6 ${lang}: R2 — two rows of one name (Copy, Copy; Dot, Dot) each end with a short tail of their keys; a name that stands alone shows none`, r6);
          // each conversation on a row of its own (the owner's first picture drew them run together: no style of their own)
          const stacked = await p3.ev(`(() => { const r = [...document.querySelectorAll('${DLG} .bwho-peer-conv')].map((e) => e.getBoundingClientRect()); return r.length > 1 && r.every((b, i) => i === 0 || b.top >= r[i - 1].bottom - 1); })()`);
          ok(linkedVerdict(stacked === true), `⑪ S6 ${lang}: each conversation drawn on a row of its own (every row below the one before it)`, stacked);
          // the second look at the pictures: nothing wider than the section (its list scrolled sideways under a row's own line)
          // (the fourth look, 485533497's pictures: 1 px over drew a sideways bar) — the content at most a pixel's rounding over, and the list
          // never draws a sideways bar
          const wide = await p3.ev(`(() => { const l = document.querySelector('${DLG} .bwho-peer-list'); return l ? { over: l.scrollWidth - l.clientWidth, x: getComputedStyle(l).overflowX } : null; })()`);
          ok(linkedVerdict(!!wide && wide.over <= 1 && wide.x === 'hidden'), `⑪ S6 ${lang}: nothing in the linked list is wider than it and it draws no sideways bar (${wide && wide.over} px over, overflow-x ${wide && wide.x})`, wide);
          // the third look (f753585e0's pictures): the rows scroll with the list, never in a box of their own nested in it
          const ownScroll = await p3.ev(`(() => { const c = document.querySelector('${DLG} .bwho-peer-convs'); if (!c) return null; const st = getComputedStyle(c); return st.overflowY + '/' + st.overflowX; })()`);
          ok(linkedVerdict(ownScroll === 'visible/visible'), `⑪ S6 ${lang}: the conversation rows scroll with the section's one list (no scroll box of their own: ${ownScroll})`, ownScroll);
          await scrollTo(`document.querySelector('${DLG} .bwho-peer-convs')`, 'nearest');
          await p3.frames();
          await p3.shot(`24-${lang}-linked-conversations-all-one-left-out`, DLG);
          // the list is bounded (主开发 r7621: the room the phone has): a second picture scrolled to its end shows the rows below
          await p3.ev(`(() => { const l = document.querySelector('${DLG} .bwho-peer-list'); if (l) l.scrollTop = l.scrollHeight; return true; })()`);
          await p3.frames();
          await p3.shot(`24c-${lang}-linked-conversations-all-rest`, DLG);
          // the follow's picture (H3, for the owner): the pair with the true words — Dot's row (its new id comes in), its copy an ordinary row
          // with its box and one line more
          await scrollTo(`[...document.querySelectorAll('${DLG} .bwho-peer-conv')].find((r) => r.dataset.key === ${J(DOT2.key)})`, 'start');
          await p3.frames();
          await p3.shot(`24d-${lang}-linked-copy-left-out`, DLG);
          // r11305: THE SENTENCE FOLLOWS THE STATE — the owner takes the row's own advice and leaves the copy out too: Dot's row then says its
          // new id is left out too. r11314: FROM THE KEYS — the copy's box focused and pressed with Space; after the tick the focus stands on
          // the SAME conversation's box (the rows are drawn again; a tick never takes the keyboard's place away), and Space again takes it back
          const dot2Box = `[...document.querySelectorAll('${DLG} .bwho-peer-conv')].filter((r) => r.dataset.key === ${J(DOT2.key)}).map((r) => r.querySelector('input'))[0]`;
          const focusAt = () => p3.ev(`(() => { const a = document.activeElement; const row = a && a.closest && a.closest('.bwho-peer-conv'); return { tag: a ? a.tagName : null, key: row ? row.dataset.key : null }; })()`);
          const tooOut = w('now asks under a new id on {b} (the conversation was resumed as a copy); its new id is left out too', { b: L.main });
          const dotWords = async () => { const v = await rowsNow(); return ((v || []).find((x) => x.key === DOT.key) || {}).words || ''; };
          ok(linkedVerdict(await p3.ev(`(() => { const b = ${dot2Box}; if (!b) return false; b.focus(); return document.activeElement === b; })()`)), `⑪ S6 ${lang}: r11314 — the copy's box takes the keyboard's focus`);
          await p3.key(' ', 'Space', 32);
          const rT = await until(async () => (String(await dotWords()).includes(tooOut) ? rowsNow() : null), 5000, 80);
          const fT = await focusAt(), cT = (rT || []).find((x) => x.key === DOT2.key) || {};
          ok(linkedVerdict(!!rT && cT.checked === true && fT.tag === 'INPUT' && fT.key === DOT2.key),
            `⑪ S6 ${lang}: r11305 + r11314 — Space on the copy's box: it is left out too, Dot's row says «…${tooOut.split(';').pop()}» at once, and the focus STILL stands on the copy's box (${fT.tag} of ${fT.key})`, { focus: fT, copy: cT, dot: (rT || []).find((x) => x.key === DOT.key) });
          await scrollTo(`[...document.querySelectorAll('${DLG} .bwho-peer-conv')].find((r) => r.dataset.key === ${J(DOT2.key)})`, 'start');
          await p3.frames();
          await p3.shot(`24g-${lang}-linked-copy-left-out-too`, DLG);
          await p3.ev(`(() => { const b = ${dot2Box}; if (b) b.focus({ preventScroll: true }); return true; })()`);   // the picture's scroll took nothing; the focus asked again in case
          await p3.key(' ', 'Space', 32);
          const backT = await until(async () => (!String(await dotWords()).includes(tooOut) ? true : null), 5000, 80);
          const fB = await focusAt();
          ok(linkedVerdict(backT === true && fB.tag === 'INPUT' && fB.key === DOT2.key), `⑪ S6 ${lang}: Space again takes the copy's tick back — Dot's row says again that its new id comes in, the focus still on the copy's box`, fB);
          ok(linkedVerdict(await press('all6', boxOf)), `⑪ S6 ${lang}: «All conversations of ${L.main}» unticked (a real mouse)`);
          const r6b = await until(async () => { const v = await rowsNow(); return v && v.length && v.every((x) => x.what === (x.state === 'nobox' ? '' : w('Allow'))) ? v : null; }, 5000, 80);
          ok(linkedVerdict(!!r6b && r6b.every((x) => !x.checked)), `⑪ S6 ${lang}: «All» unticked — each row an «${w('Allow')}» choice, none allowed yet`, r6b);
          ok(linkedVerdict(await press('ada6', `[...document.querySelectorAll('${DLG} .bwho-peer-conv')].filter((r) => r.dataset.key === ${J(ADA.key)}).map((r) => r.querySelector('input'))[0]`)), `⑪ S6 ${lang}: Ada allowed BY NAME (a real mouse)`);
          const unex = await p3.ev(`(document.querySelector('${DLG} .bwho-unexcept') || {}).textContent || ''`);
          ok(linkedVerdict(unex.includes(w('{name} will no longer be excluded', { name: 'Bee' })) && unex.includes(w('{name} will no longer be excluded', { name: 'Gone' })) && unex.includes(w('{name} will no longer be excluded', { name: 'Dot' }))), `⑪ S6 ${lang}: before Save the dialog SAYS the left-out ones it takes away ("${unex}")`);
          await p3.frames();
          await p3.shot(`24b-${lang}-linked-conversations-allow-by-name`, DLG);
          const n6 = await nAnswers();
          ok(linkedVerdict(await p3.click(`${DLG} .bwho-footer .mounts-btn-primary`)), `⑪ S6 ${lang}: «${w('Save')}» pressed`);
          await until(() => p3.ev(`!document.getElementById('browser-who-dialog')`), 8000, 80);
          const saved6 = await answersFrom(n6, new RegExp(`^PATCH /api/browser/profiles/${P2}$`));
          const read6 = await p3.ev(`fetch('/api/browser/profiles/${P2}/use').then((r) => r.json())`);
          const who6 = (read6 && read6.use && read6.use.who) || [], ex6 = (read6 && read6.use && read6.use.except) || [];
          ok(linkedVerdict(saved6.length === 1 && saved6[0].status === 200 && who6.some((x) => x && x.kind === 'peer' && x.of === 'conversation' && x.key === ADA.key && x.name === ADA.name) && !who6.some((x) => x && x.kind === 'peer' && x.of === 'everyone') && !ex6.some((x) => x && x.kind === 'peer')),
            `⑪ S6 ${lang}: ONE PATCH (${saved6[0] && saved6[0].status}); the list holds Ada of ${L.main} BY NAME (its key, its name as ‹B› gave it), no «All», the left-out ones taken away by name`, { saved6, use: read6 && read6.use });
          const after = [await askAs(ADA), await askAs(BEE)];
          ok(linkedVerdict(after[0].n === 1 && after[1].n === 0), `⑪ S6 ${lang}: Ada (allowed by name) is admitted, Bee is not`, after);
          // M1: the card's own summary says what the row IS — Ada by the name ‹B› gave it, «one conversation of ‹B›», never «all its conversations»
          ok(linkedVerdict(await openPanel2(`${ROW2} .bprof-who-chip.is-linked`)), `⑪ S6 ${lang}: the panel's row of "work" draws the linked chip again`);
          const m1 = await until(async () => { const v = await p3.ev(`(() => { const row = document.querySelector(${J(ROW2)}); if (!row) return null; return [...row.querySelectorAll('.bprof-who-chip.is-linked')].map((e) => ({ text: (e.querySelector('.bprof-who-name') || {}).textContent || '', markup: !!e.querySelector('.bprof-who-name *'), reach: (e.querySelector('.bprof-who-reach') || {}).textContent || '', title: e.title || '' })); })()`); return v && v.some((x) => x.text === ADA.name) ? v : null; }, 8000, 100);
          ok(linkedVerdict(!!m1 && m1.some((x) => x.text === ADA.name && x.markup === false && x.reach === L.main && x.title.includes(w('one conversation of {name}', { name: L.main }))) && !m1.some((x) => x.reach === w('all its conversations'))),
            `⑪ S6 ${lang}: M1 — the card's chip reads «${ADA.name}» beside «${L.main}», its name drawn as text, «${w('one conversation of {name}', { name: L.main })}» in its tooltip — never «${w('all its conversations')}»`, m1);
          // the first picture of 24e (cfb21b324) drew the English chip's name as ONE LETTER: «one conversation of ‹B›» took the room and the
          // check above reads text only; the second (de7d67f55) shared the room and cut BOTH halves — the DRAWN widths are read here: the
          // name whole or at least 64 px of it, ‹B›'s name whole
          const fit = await p3.ev(`(() => { const row = document.querySelector(${J(ROW2)}); const c = row && [...row.querySelectorAll('.bprof-who-chip.is-linked')].find((e) => (e.querySelector('.bprof-who-name') || {}).textContent === ${J(ADA.name)}); const n = c && c.querySelector('.bprof-who-name'), r = c && c.querySelector('.bprof-who-reach'); return n && r ? { name: n.clientWidth, whole: n.scrollWidth, reach: r.clientWidth, reachWhole: r.scrollWidth, chip: c.clientWidth } : null; })()`);
          ok(linkedVerdict(!!fit && fit.name > 0 && fit.name >= Math.min(fit.whole, 64) && fit.reach >= fit.reachWhole - 1), `⑪ S6 ${lang}: M1 — the chip's conversation name stays READABLE (${fit && fit.name} of ${fit && fit.whole} px drawn) and «${L.main}» beside it is drawn whole (${fit && fit.reach} of ${fit && fit.reachWhole} px)`, fit);
          await scrollTo(`document.querySelector(${J(ROW2)})`, 'nearest');
          await p3.frames();
          await p3.shot(`24e-${lang}-linked-chip-one-conversation`, ROW2);
          const now6 = await p3.ev(`fetch('/api/browser/profiles/${P2}/use').then((r) => r.json())`);   // a list saved whole names the list it was read as
          const back = await p3.ev(`fetch('/api/browser/profiles/${P2}', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ use: ${J((before6 && before6.use) || null)}, base: ${J(now6 && now6.base)} }) }).then((r) => r.status)`);
          ok(linkedVerdict(back === 200), `⑪ S6 ${lang}: the grant put back as it stood before S6 (${back}) — S5 and the scenes after read S2b's`, { back, use: before6 && before6.use });
        }

        if (laneB.runs) {
          // ── S5 (lane B; after S2b's grant): three asks of the linked conversation «Planner»; «Linked VibeSpaces» draws the holder's newest commands ──
          const asks = [];
          for (let i = 0; i < 3; i++) asks.push(await askRun(pr.link, P2));
          ok(linkedVerdict(asks.every((a) => a.status === 200 && a.ok)), `⑪ S5 ${lang}: three asks of the linked conversation «Planner» (POST /api/peer-link/ask with its link's secret: browser.run get title, on "work") answered 200`, asks);
          ok(linkedVerdict(await openPanel2('.bprof-linked-recent')), `⑪ S5 ${lang}: «${w('Linked VibeSpaces')}» draws a holder's newest commands`);
          const holderWords = w('in use by {who} of {name} · {label}', { who: 'Planner', name: L.main, label: 'work' });
          const recentHead = w('its last commands: {list}', { list: '' });
          const s5 = await until(async () => { const v = await p3.ev(`({ head: (document.querySelector('.bprof-linked .bprof-section-title') || {}).textContent || null, holders: [...document.querySelectorAll('.bprof-linked-holder')].map((e) => e.textContent), recent: [...document.querySelectorAll('.bprof-linked-recent')].map((e) => e.textContent) })`); return v && v.recent.some((x) => (x.match(/\bget\b/g) || []).length >= 3) ? v : null; }, 10000, 150);
          ok(linkedVerdict(s5 && s5.head === w('Linked VibeSpaces') && s5.holders.some((x) => x.startsWith(holderWords)) && s5.recent.some((x) => x.startsWith(recentHead) && (x.match(/\bget\b/g) || []).length === 3)),
            `⑪ S5 ${lang}: "${s5 && s5.head}" — "${holderWords}", its newest commands "${s5 && s5.recent.join(' | ')}"`, s5);
          await shotLinked(`23-${lang}-linked-holder-commands`);
          // ── S5b (row B-98ea unit 2b, 主开发 r8725): «Watch» on the holder's row; pressed, the owner's OWN live window of that holder
          // opens WATCH ONLY — its badge says watching, no control that drives stands in it; then it is closed by its own ✕ ──
          const watchWord = w('Watch'), watchingTitle = w('{label} · watching {who} of {name}', { label: 'work', who: 'Planner', name: L.main });
          const wb = await until(() => p3.ev(`(() => { const b = document.querySelector('.bprof-linked-watch'); return b ? b.textContent : null; })()`), 5000, 80);
          ok(linkedVerdict(wb === watchWord), `⑪ S5b ${lang}: the holder's row offers «${watchWord}» beside «${w('Close its tab')}»`, wb);
          ok(linkedVerdict(await press('watch', `document.querySelector('.bprof-linked-watch')`)), `⑪ S5b ${lang}: «${watchWord}» pressed (a real mouse)`);
          const wv = await until(() => p3.ev(`(() => { const t = [...document.querySelectorAll('.window-title')].find((x) => x.textContent === ${J(watchingTitle)}); const win = t && t.closest('.window'); const root = win && win.querySelector('.browser-live'); if (!root) return null; win.setAttribute('data-who-test', 'watchwin'); const badge = root.querySelector('.browser-live-mode'); const drive = [...root.querySelectorAll('.browser-live-mode-btn')].filter((b) => b.style.display !== 'none' && b.offsetParent !== null).map((b) => b.textContent); const tb = root.querySelector('.browser-live-side-btn[data-pane="tabs"]'); return { badge: badge ? badge.textContent : null, drive, tabsPane: !!(tb && tb.offsetParent !== null) }; })()`), 10000, 120);
          ok(linkedVerdict(!!wv && wv.badge === w('Watching') && wv.drive.join() === w('Take over') && wv.tabsPane === false), `⑪ S5b ${lang}: the window "${watchingTitle}" opens WATCHING — its badge «${wv && wv.badge}», its one control «${w('Take over')}» (unit 2c; no Hand back while the linked agent drives: ${J(wv && wv.drive)}), no Tabs pane (r8932 (1))`, wv);
          await p3.frames();
          const settled = await until(() => p3.ev(`(() => { const win = document.querySelector('[data-who-test="watchwin"]'); const t = win && win.querySelector('.window-title'); return t && t.textContent === ${J(watchingTitle)} ? t.textContent : null; })()`), 3000, 100);
          ok(linkedVerdict(settled === watchingTitle), `⑪ S5b ${lang}: once the stream has answered, the window still says whose use it watches ("${settled}")`, settled);
          await p3.shot(`23b-${lang}-linked-watch`, '[data-who-test="watchwin"]');
          // ── S5b (主开发 r8932 (3)): RELOADED, the watch window keeps whose use it watches — its names are stored with it (the layout's
          //    own record read back first), the page is reloaded and the layout replays it; then a window replayed with NO names (an
          //    older layout's record, another client's) reads them from the links list ──
          const closeWatch = async () => { await p3.ev(`(() => { const win = document.querySelector('[data-who-test="watchwin"]'); const x = win && win.querySelector('.win-close'); if (x) x.click(); return !!x; })()`); await until(() => p3.ev(`!document.querySelector('[data-who-test="watchwin"]')`), 5000, 100); };
          const watchTitled = (ms) => until(() => p3.ev(`(() => { const t = [...document.querySelectorAll('.window-title')].find((x) => x.textContent === ${J(watchingTitle)}); const win = t && t.closest('.window'); if (!win || !win.querySelector('.browser-live')) return null; win.setAttribute('data-who-test', 'watchwin'); return t.textContent; })()`), ms, 150);
          const findSpec = `fetch('/api/layouts').then((r) => r.json()).then((j) => { let f = null; const walk = (o) => { if (f || !o || typeof o !== 'object') return; if (o.action === 'openBrowserLive' && o.linked) { f = o; return; } for (const v of Object.values(o)) walk(v); }; walk(j); return f; }).catch(() => null)`;
          const spec = await until(async () => { const f = await p3.ev(findSpec); return f && f.who === 'Planner' && f.name === L.main ? f : null; }, 10000, 250);
          ok(linkedVerdict(!!spec), `⑪ S5b ${lang}: the layout keeps the watch window WITH whose use it watches (${J(spec && { who: spec.who, name: spec.name })})`, spec);
          if (spec) {
            await p3.load(lang, 1280, 800);
            const rl = await watchTitled(15000);
            await p3.frames();
            const rl2 = await until(() => p3.ev(`(() => { const win = document.querySelector('[data-who-test="watchwin"]'); const t = win && win.querySelector('.window-title'); return t && t.textContent === ${J(watchingTitle)} ? t.textContent : null; })()`), 3000, 100);
            ok(linkedVerdict(rl === watchingTitle && rl2 === watchingTitle), `⑪ S5b ${lang}: the page reloaded, the replayed watch window still says "${rl2}"`, { rl, rl2 });
            await p3.shot(`23c-${lang}-linked-watch-reloaded`, '[data-who-test="watchwin"]');
            await closeWatch();
            await p3.ev(`(() => { window.app.openBrowserLinked({ profileId: ${J(spec.profileId)}, key: ${J(spec.linked)} }); return true; })()`);
            const ln = await watchTitled(10000);
            ok(linkedVerdict(ln === watchingTitle), `⑪ S5b ${lang}: a watch window replayed with no names reads them from the links list ("${ln}")`, ln);
          }
          await closeWatch();
        }

        // the link S4 ends under its plant: made the same way (the owner's code door, from this page; the other side's pair)
        const minted = await p3.ev(`fetch('/api/peer-link/codes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: ${J(L.typed)} }) }).then((r) => r.json())`);
        const sp = minted && minted.ok && minted.code ? await pairWith(minted.code, L.spare) : { ok: false, minted };
        ok(linkedVerdict(sp.ok), `⑪ ${lang}: a second link "${L.spare}" (${sp.link}) made the same way — the owner's code door, the other side's pair — kept standing for S4`, sp);
        spare[lang] = sp.link;

        // ── S3: End link pressed — the link's row gone after the press (the other link stands) ──
        ok(linkedVerdict(await openPanel2('.bprof-linked-row')), `⑪ S3 ${lang}: «${w('Linked VibeSpaces')}» lists the links`);
        const before = await until(async () => { const n = await linkNames(); return n.includes(L.main) && n.includes(L.spare) ? n : null; }, 8000, 100);
        ok(linkedVerdict(!!before), `⑪ S3 ${lang}: before the press the section lists ${J(before)}`);
        await shotLinked(`22-${lang}-linked-end-before`);
        await docMark(`S3-${lang}`);
        const n3 = await nAnswers();
        ok(linkedVerdict(await press('end', endOf(L.main, w('End link')))), `⑪ S3 ${lang}: «${w('End link')}» pressed on "${L.main}" (a real mouse)`);
        const ask3 = await until(() => p3.ev(`(() => { const b = ${confirmOf(w('End link'))}; const d = b && b.closest('.dialog'); const h = d && d.querySelector('.dialog-hint'); return b ? (h ? h.textContent : '') : null; })()`), 5000, 80);
        const nUsed = laneB.runs ? 1 : 0;   // the profiles its holders use here (lane B: Planner's tab in "work")
        ok(linkedVerdict(ask3 === w('{name} loses the use of {n} profile(s) here', { name: L.main, n: nUsed })), `⑪ S3 ${lang}: the confirm says "${ask3}"`);
        ok(linkedVerdict(await pressConfirm(w('End link'))), `⑪ S3 ${lang}: the confirm's «${w('End link')}» pressed (its own button; the press landed)`);
        const a3 = await replyOf(n3, new RegExp(`^POST /api/peer-link/links/${pr.link}/end$`));   // the reply first
        const same3 = await docIs(`S3-${lang}`);
        const gone = await until(async () => { const n = await linkNames(); return !n.includes(L.main) && n.includes(L.spare) ? n : null; }, 8000, 100);
        const door3 = await linksDoor();
        ok(linkedVerdict(same3 && !!gone && a3.length === 1 && a3[0].status === 200 && !!a3[0].body && a3[0].body.ok === true && Array.isArray(door3) && !door3.includes(L.main) && door3.includes(L.spare)),
          `⑪ S3 ${lang}: ${same3 ? '' : 'THE PAGE RELOADED during the press — '}End link answered ${a3[0] && a3[0].status} ${J(a3[0] && a3[0].body)}; the hub's links door lists ${J(door3)} — "${L.main}" ended there, "${L.spare}" stands; the page's rows ${J(gone)}`, { gone, a3, door3, same3 });
        await shotLinked(`22-${lang}-linked-end-row-gone`);
      }

      // ═══ ⑪ S6 — THE PHONE ROOM (主开发 r7540 / r7621, F-b): 360 × 740 on the second hub with FOUR standing links (the spares of zh and
      // en, two more made the same way): ⑧'s census GREEN (every chip, button, answer and box inside the dialog; picker rows and links
      // rows excused inside their own scrolling lists); the LAST link's row reachable by a scroll of its list (inside the list's box after
      // scrollIntoView, the list inside the dialog) and the list BOUNDED (it scrolls). RED: the bound taken off (one rule planted at the
      // end of the second hub's style.css, which is served unbuilt) — the list no longer scrolls: unbounded, said by name ═══
      for (const nm of ['Desk E', 'Desk F']) {
        const m6 = await p3.ev(`fetch('/api/peer-link/codes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Study VibeSpace' }) }).then((r) => r.json())`);
        const s6 = m6 && m6.ok && m6.code ? await pairWith(m6.code, nm) : { ok: false, m6 };
        ok(linkedVerdict(s6.ok), `⑪ S6: a link "${nm}" made the same way (the owner's code door, the other side's pair)`, s6);
      }
      const stand6 = await p3.ev(`fetch('/api/peer-link/links').then((r) => r.json()).then((j) => (j.links || []).map((l) => l.name))`);
      ok(linkedVerdict(Array.isArray(stand6) && stand6.length === 4), `⑪ S6: FOUR links stand (${J(stand6)})`);
      const phone6 = async (tag) => {
        await p3.load('zh', 360, 740, true);
        // 主开发 r8978 (a first try's red at 19791d19f: the who-dialog never opened, two windows on the phone): the scene starts from the
        // panel ALONE — every window the phone load restored is closed first, as the desktop's openPanel2 does — its click is judged, and
        // a dialog that does not open names the windows standing and the element at the click point
        await p3.ev(`(() => { for (const id of [...window.app.wm.windows.keys()]) { try { window.app.wm.closeWindow(id); } catch {} } window.app.openBrowserProfiles(); return true; })()`);
        await until(() => p3.ev(`!!document.querySelector('${ROW2} .bprof-who-change')`), 10000, 100);
        await p3.ev(`(() => { const b = document.querySelector('${ROW2} .bprof-who-change'); b.scrollIntoView({ block: 'center' }); return true; })()`);
        const clicked = await p3.click(`${ROW2} .bprof-who-change`);
        const opened = !!(await until(() => p3.ev(`!!document.querySelector('${DLG} .bwho-peers[data-links-read]')`), 10000, 80));
        const stood = opened ? null : await p3.ev(`(() => { const b = document.querySelector('${ROW2} .bprof-who-change'); const q = b && b.getBoundingClientRect(); const at = q ? document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2) : null; return { windows: [...window.app.wm.windows.values()].map((x) => ({ type: x.type || null, title: x.title || null })), at: at ? at.tagName + '.' + (typeof at.className === 'string' ? at.className : '') : null }; })()`);
        if (stood) console.log(`    (⑪ S6 ${tag}: the who-dialog did not open — its click ${clicked ? 'was sent' : 'found its button covered'}; standing: ${J(stood)})`);
        const r = await p3.rects({ pairs: [[DLG, '.pp-chip, button, .bwho-answer, .pp-input'], [`${DLG} .pp-list`, '.pp-row', { h: true }], [`${DLG} .bwho-peer-list`, '.bwho-peer-row, .bwho-peer-head', { h: true }]], viewport: false, minHeights: [[`${DLG} .pp-row`, 40], [`${DLG} .pp-chip`, 36]] });
        const last = await p3.ev(`(() => { const d = document.querySelector('${DLG}'), l = d && d.querySelector('.bwho-peer-list'); if (!l) return null; const rows = l.querySelectorAll('.bwho-peer-row'); const z = rows[rows.length - 1]; if (!z) return { rows: 0 }; z.scrollIntoView({ block: 'nearest' }); const a = z.getBoundingClientRect(), b = l.getBoundingClientRect(), c = d.getBoundingClientRect(); return { rows: rows.length, inList: a.top >= b.top - 1 && a.bottom <= b.bottom + 1, listInDialog: b.top >= c.top - 1 && b.bottom <= c.bottom + 1, bounded: l.scrollHeight > l.clientHeight + 1, list: Math.round(b.height) }; })()`);
        console.log(`    (⑪ S6 ${tag}: ${J({ problems: r.problems, last })})`);
        return { r, last, clicked, opened, stood };
      };
      const g6 = await phone6('the cure');
      ok(linkedVerdict(g6.clicked && g6.opened && !g6.r.problems.length && !!g6.last && g6.last.rows === 4 && g6.last.inList && g6.last.listInDialog && g6.last.bounded),
        `⑪ S6 (zh, 360 × 740, FOUR links): ⑧'s census green, every part inside the dialog; the links list bounded (${g6.last && g6.last.list} px, it scrolls) and its LAST row reached by a scroll, inside the list and the list inside the dialog`, { problems: g6.r.problems, last: g6.last, clicked: g6.clicked, opened: g6.opened, stood: g6.stood });
      await p3.frames();
      await p3.shot('25-zh-linked-360-four-links', DLG);
      // its RED: the bound taken off by ONE rule at the end of the second hub's style.css (the page reloads it; nothing is built)
      const CSS2 = path.join(T2, 'public', 'style.css'), css2 = fs.readFileSync(CSS2, 'utf8');
      fs.writeFileSync(CSS2, css2 + '\n.bwho-peer-list { max-height: none !important; overflow: visible !important; }   /* test-browser-who-ui S6 RED: the bound taken off */\n');
      const r6 = await phone6('RED: the bound taken off');
      fs.writeFileSync(CSS2, css2);
      ok(linkedVerdict(!!r6.last && r6.last.rows === 4 && !r6.last.bounded), `⑪ S6 RED as it must be: with the bound taken off the links list does not scroll (unbounded, ${r6.last && r6.last.list} px)${r6.r.problems.length ? `; the census: ${r6.r.problems.length} part(s) past their cell` : ''}`, { problems: r6.r.problems, last: r6.last });

      // ═══ ⑪ S4 — A PLANT (said in its leg's words and in its pictures' names): End link's «not written» answer when the profiles'
      // rows could not be cleared. The hub stopped, data/grants.json written UNPARSABLE, the hub started again over it: the grants
      // store reads it as unreadable (its health says so; every write refused), so End link ends the link and its own file lands,
      // and the drop of the link's entries from the rows is refused — 503 not_written, said on the page by act()'s toast ═══
      console.log('— ⑪ S4 PLANT: the second hub stopped, data/grants.json written unparsable, the hub started again over it');
      // the hub alone, by the handle this suite holds (as a restart does); what it started lives under ROOT and ends at the cleanup
      try { H2.hub.srv.kill('SIGKILL'); } catch { }
      const down = await until(() => H2.hub.srv.exitCode !== null || H2.hub.srv.signalCode !== null, 10000, 50);
      if (!ok(linkedVerdict(!!down), `⑪ S4 PLANT: the second hub stopped by its handle (${H2.hub.srv.signalCode || H2.hub.srv.exitCode})`)) return;
      const GRANTS2 = path.join(T2, 'data', 'grants.json');
      try { fs.renameSync(GRANTS2, `${GRANTS2}.before-plant`); } catch { /* none written yet */ }
      fs.mkdirSync(path.dirname(GRANTS2), { recursive: true });
      fs.writeFileSync(GRANTS2, '{ "PLANT": test-browser-who-ui S4 wrote this on purpose — not JSON, so the grants store cannot read it\n');
      if (!ok(linkedVerdict(await bootHub2()), `⑪ S4 PLANT: the second hub started again over the planted file, through the same server start (its address now ${H2.origin})`, H2.hub && H2.hub.journalOf().slice(-800))) return;
      const unread = await until(() => (H2.hub.journalOf().split('\n').find((l) => /\[grants\] grants\.json could not be read/.test(l)) || null), 15000, 100);
      ok(linkedVerdict(!!unread), `⑪ S4 PLANT: the hub says the planted grants.json could not be read ("${String(unread || '').trim().slice(0, 140)}")`, H2.hub.journalOf().slice(-800));
      for (const lang of ['zh', 'en']) {
        const L = LINKED[lang], w = (k, p) => tr(lang, k, p);
        console.log(`— ⑪ S4 ${lang} (PLANT)`);
        await p3.load(lang, 1280, 800);
        ok(linkedVerdict(await openPanel2('.bprof-linked-row')), `⑪ S4 ${lang} (PLANT): «${w('Linked VibeSpaces')}» lists the links`);
        ok(linkedVerdict(!!(await until(async () => (await linkNames()).includes(L.spare), 8000, 100))), `⑪ S4 ${lang} (PLANT): "${L.spare}" stands`);
        await p3.ev(`document.querySelectorAll('.global-toast').forEach((t) => t.remove())`);
        await docMark(`S4-${lang}`);
        const n4 = await nAnswers();
        ok(linkedVerdict(await press('end', endOf(L.spare, w('End link')))), `⑪ S4 ${lang} (PLANT): «${w('End link')}» pressed on "${L.spare}" (a real mouse)`);
        ok(linkedVerdict(await pressConfirm(w('End link'))), `⑪ S4 ${lang} (PLANT): the confirm's «${w('End link')}» pressed (its own button; the press landed)`);
        const a4 = await replyOf(n4, new RegExp(`^POST /api/peer-link/links/${spare[lang]}/end$`));   // the reply first
        const said = (a4[0] && a4[0].body && a4[0].body.error) || '';
        const toast = await until(() => p3.ev(`[...document.querySelectorAll('.global-toast .global-toast-body')].map((e) => e.textContent).find((x) => x.startsWith(${J(w('End link'))})) || null`), 8000, 80);
        const same4 = await docIs(`S4-${lang}`);
        const gone = await until(async () => !(await linkNames()).includes(L.spare), 8000, 100);
        const door4 = await linksDoor();
        ok(linkedVerdict(same4 && a4.length === 1 && a4[0].status === 503 && !!a4[0].body && a4[0].body.code === 'not_written' && /could not be removed from the profiles/.test(said) && /the grants store could not be read/.test(said)
          && toast === w('{what} — {reason}', { what: w('End link'), reason: said }) && !!gone && Array.isArray(door4) && !door4.includes(L.spare)),
          `⑪ S4 ${lang} (PLANT): ${same4 ? '' : 'THE PAGE RELOADED during the press — '}End link answered ${a4[0] && a4[0].status} ${a4[0] && a4[0].body && a4[0].body.code}; the page says "${toast}"; the hub's links door lists ${J(door4)} — the link "${L.spare}" is ended there, and its row is gone from the page`, { a4, toast, door4, same4 });
        await p3.frames();
        await p3.shot(`24-${lang}-end-not-written-PLANT`);
      }

      // ═══ ⑪ RED CONTROL OF F-a (主开发 r7540): the panel's render WITHOUT the cure's append of «Linked VibeSpaces». The second hub
      // stopped by its handle, the cure's ONE line cut from its tree's copy (found once, by the line and the Maintenance line under it),
      // its bundle built again by the suite's own esbuild call (as its first copy's), S4's planted grants.json taken back (this control
      // plants one thing), the hub started again: a link that STANDS (the links door lists it) and the panel that ASKED for the links,
      // yet no row of it in the page — the release's render took the section away; the cure is what puts it back ═══
      console.log('— ⑪ RED (F-a): the panel built without its render\'s append of «Linked VibeSpaces»');
      try { H2.hub.srv.kill('SIGKILL'); } catch { }
      const downR = await until(() => H2.hub.srv.exitCode !== null || H2.hub.srv.signalCode !== null, 10000, 50);
      const BTV2 = path.join(T2, 'src', 'lib', 'browser-trace-view.js'), MT = "    const mt = section(t('Maintenance'), '');\n", CURE = '    body.appendChild(linked);\n' + MT;
      const btv2 = fs.readFileSync(BTV2, 'utf8'), plantedR = btv2.split(CURE).length === 2;
      if (plantedR) fs.writeFileSync(BTV2, btv2.replace(CURE, MT));
      let rebuiltR = false;
      if (plantedR) { try { await require('esbuild').build({ entryPoints: [path.join(T2, 'src/client.js')], bundle: true, outfile: path.join(T2, 'public/bundle.js'), format: 'iife', platform: 'browser', target: 'es2020', loader: { '.css': 'css' }, minify: true, logLevel: 'silent' }); rebuiltR = true; } catch { rebuiltR = false; } }
      if (!ok(linkedVerdict(!!downR && plantedR && rebuiltR), `⑪ RED (F-a): planted — the second hub stopped, the cure's one line cut from its tree's copy (${plantedR ? 'found once' : 'NOT found once'}), its bundle built again (${rebuiltR ? 'built' : 'NOT built'})`)) return;
      try { fs.renameSync(`${GRANTS2}.before-plant`, GRANTS2); } catch { try { fs.rmSync(GRANTS2, { force: true }); } catch { } }
      if (!ok(linkedVerdict(await bootHub2()), `⑪ RED (F-a): the second hub started again over the planted bundle (its address now ${H2.origin})`, H2.hub && H2.hub.journalOf().slice(-800))) return;
      await p3.load('en', 1280, 800);
      const mintedR = await p3.ev(`fetch('/api/peer-link/codes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Study VibeSpace' }) }).then((r) => r.json())`);
      const spR = mintedR && mintedR.ok && mintedR.code ? await pairWith(mintedR.code, 'Desk R') : { ok: false, mintedR };
      const standsR = await p3.ev(`fetch('/api/peer-link/links').then((r) => r.json()).then((j) => (j.links || []).map((l) => l.name))`);
      const nR = await nAnswers();
      await p3.ev(`(() => { for (const id of [...window.app.wm.windows.keys()]) { try { window.app.wm.closeWindow(id); } catch {} } window.app.openBrowserProfiles(); return true; })()`);
      const askedR = await until(async () => (await answersFrom(nR, /^GET \/api\/peer-link\/links$/)).length > 0, 10000, 80);
      await until(() => p3.ev(`!!document.querySelector('.bprof-section-title')`), 8000, 80);
      await sleep(1000);   // the panel's own loader answered (askedR) and drew what it draws; a second's grace, never a judged wait
      const rowsR = await p3.ev(`document.querySelectorAll('.bprof-linked-row').length`);
      ok(linkedVerdict(spR.ok === true && Array.isArray(standsR) && standsR.includes('Desk R') && !!askedR && rowsR === 0),
        `⑪ RED (F-a) as it must be: the link "Desk R" stands (the links door lists it) and the panel asked for the links, yet ${rowsR} rows of it are in the page — without the render's append the section is never seen`, { spR, standsR, askedR: !!askedR, rowsR });
    })();


    // ═══ ⑪ S7 — THE ASKING SIDE (主开发 r12194 / r12199 / r12201 / r12229 / r12260, form A: the owner was told «the heading and ONE
    // button»). ONE hub of the suite's own always (the ASKING hub: a copy of the first tree under ROOT, through the suite's ONE server
    // start, no sign-in, on the LOOPBACK it names), ended by the handle this scene holds:
    //   S7a (ALWAYS RUNS) — «Linked VibeSpaces» on a hub with no link: its heading and «Add a linked VibeSpace…», nothing more
    //       (25-zh-asking-no-link); the setting this commit lifts from its hold, in Settings (27-zh-settings-private-addresses)
    //   S7b (ONLY WHERE THE ROW NAMES VS_WHO_LINK_ADDRESS) — the two-hub leg: a second hub of the suite's own, the OWNING side, sign-in
    //       ON with a pass made here at runtime, listening on that ONE address alone: the row's own name for this machine's own private
    //       IPv4, checked to be one (the asking side's fence refuses this machine's loopback BY LAW, r7199 (e); no seam is cut into it
    //       for a test). The button pressed, its code pasted, what it decodes said as the other side's OWN words, Add, THE LINK STANDING
    //       in the rows, Remove — NO picture (主开发 r12264: its row shows the owning hub's address). Every other hub keeps the loopback it is handed. Where the row
    //       names no such address (every box row, every ordinary kit row) S7b SKIPS BY NAME, once: a PARTIAL row there, never green.
    //   RED (ALWAYS RUNS) — the asking hub's copy rewritten to TODAY's panel (the import, the call, its destroy and the section's
    //       display rule put back, each edit anchored), its bundle built again, the hub started again: no button. No real instance,
    //       no address outside this machine, nothing fetched from outside it ═══
    await (async () => {
      console.log('— ⑪ S7 the asking side: «Linked VibeSpaces» on a hub with no link; the lifted setting; the two-hub leg where the row names its address');
      const LANG = 'zh';   // the owner's language: the pictures are for the owner
      const copyOf = (name) => {
        const T = path.join(ROOT, name), HOME = path.join(ROOT, name + '-home');
        for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(HOME, d), { recursive: true });   // scratchHome's folders
        for (const f of ['src', 'public']) fs.cpSync(path.join(WT, f), path.join(T, f), { recursive: true });   // the FIRST copy's tree and bundle
        for (const f of ['server.js', 'package.json']) fs.copyFileSync(path.join(WT, f), path.join(T, f));
        for (const f of BIN_FILES) { const to = path.join(T, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(repo, f), to); fs.chmodSync(to, fs.statSync(path.join(repo, f)).mode); }
        fs.symlinkSync(path.join(repo, 'node_modules'), path.join(T, 'node_modules'));
        return { T, HOME };
      };
      const stopOf = async (H) => {   // a stop as the service's (SIGTERM: the stores flush), by the handle this scene holds
        if (!H.hub) return true;
        const down = () => H.hub.srv.exitCode !== null || H.hub.srv.signalCode !== null;
        try { H.hub.srv.kill('SIGTERM'); } catch { }
        if (await until(down, 15000, 50)) return true;
        try { H.hub.srv.kill('SIGKILL'); } catch { }
        return !!(await until(down, 5000, 50));
      };
      const CA = copyOf('app-ask');
      const A = { hub: null, port: 0, origin: '' }, O = { hub: null, port: 0, origin: '' };
      const VNCA = await vncEnv();
      const bootA = async () => {
        A.port = await freePort(); A.origin = `http://127.0.0.1:${A.port}`;
        A.hub = await bootServer({ cwd: CA.T, port: A.port, home: CA.HOME, extraEnv: { ...VNCA, HOST: '127.0.0.1' } });   // the asking hub: the loopback, named
        return A.hub.ready;
      };
      const HEAD = tr(LANG, 'Linked VibeSpaces'), ADD = tr(LANG, 'Add a linked VibeSpace…');
      try {
        if (!ok(linkedVerdict(await bootA()), `⑪ S7 the asking hub booted through the suite's one server start — no sign-in, the loopback named (${A.origin})`, A.hub && masked(A.hub.journalOf().slice(-800)))) return;
        let madeA = null;
        await until(async () => { madeA = await A.hub.api('POST', '/api/browser/profiles', { label: 'work' }); return !!(madeA && madeA.json && madeA.json.profile && madeA.json.profile.id); }, 20000, 250);
        if (!ok(linkedVerdict(!!(madeA && madeA.json && madeA.json.profile)), '⑪ S7 a profile "work" made on the asking hub through its own door (the panel draws its rows above «Linked VibeSpaces»)', madeA)) return;
        const tA = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: 'PUT' })).json();
        p5 = await pageOf(tA, { origin: () => A.origin, stubs: [], settled: '!!(window.app._browserProfiles && (window.app._browserProfiles.profiles || []).length)' });
        await p5.load(LANG, 1280, 800);
        const openPanel = () => p5.ev(`(() => { for (const id of [...window.app.wm.windows.keys()]) { try { window.app.wm.closeWindow(id); } catch {} } window.app.openBrowserProfiles(); return true; })()`);
        const sectionNow = () => p5.ev(`(() => { const s = document.querySelector('.bprof-linked'); if (!s) return null; s.scrollIntoView({ block: 'nearest' }); return { shown: s.offsetParent !== null, text: s.innerText.replace(/\\s+/g, ' ').trim(), add: !!document.querySelector('.bprof-linked .bprof-linked-asking .peer-links-add'), rows: [...document.querySelectorAll('.bprof-linked-asking .peer-link-row')].map((r) => ({ name: ((r.querySelector('.peer-link-name') || {}).textContent || '').trim(), state: ((r.querySelector('.peer-link-state') || {}).textContent || '').trim() })) }; })()`);

        // 主开发 r12480: A READ AND A PRESS WAIT ON THE FACT, never on a clock — the panel's loads answered since it opened (its owning list,
        // GET /api/peer-link/links; its asking list, GET /api/browser/peer-links: the page's own resource timings, cleared at the open), then
        // the element's box unchanged over consecutive frames (a frame, or 50 ms where none comes); a press then measures and presses in
        // one step (click). What was seen rides each check's failing detail
        const LOADS = ['/api/peer-link/links', '/api/browser/peer-links'];
        const openPanelFresh = async () => { await p5.ev(`(() => { performance.setResourceTimingBufferSize(4000); performance.clearResourceTimings(); return true; })()`); return openPanel(); };
        const loadsAnswered = (want) => p5.ev(`(() => { const e = performance.getEntriesByType('resource').filter((x) => x.responseEnd > 0).map((x) => { try { return new URL(x.name).pathname; } catch { return ''; } }); return ${J(want)}.every((u) => e.includes(u)); })()`);
        const steady = (sel) => p5.ev(`new Promise((res) => { const box = () => { const e = document.querySelector(${J(sel)}); if (!e) return ''; const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map(Math.round).join(); }; const next = (f) => { let done = false; const go = () => { if (!done) { done = true; f(); } }; requestAnimationFrame(go); setTimeout(go, 50); }; let last = box(), same = 0, n = 0; const step = () => { const now = box(); same = now && now === last ? same + 1 : 0; last = now; if (same >= 3) res(true); else if (++n > 240) res(false); else next(step); }; next(step); })`);
        const settledOn = async (sel, want = LOADS) => ({ loads: want.length ? !!(await until(() => loadsAnswered(want), 10000, 80)) : 'none asked', steady: !!(await steady(sel)) });

        // ── S7a (always): a hub with NO link — the heading and ONE button; the lifted setting's row in Settings ──
        await openPanelFresh();
        await until(() => p5.ev(`!!document.querySelector('.bprof-linked-asking .peer-links-add')`), 10000, 80);
        const ready0 = await settledOn('.bprof-linked');   // r12480: both loads answered, the section's box unchanged over consecutive frames
        const s0 = await sectionNow();
        ok(linkedVerdict(!!s0 && s0.shown && s0.add && s0.rows.length === 0 && s0.text === `${HEAD} ${ADD}`),
          `⑪ S7a ${LANG}: a hub with NO link — «${HEAD}» stands with its heading and ONE button «${ADD}», nothing more (no row, no sentence, no unread line)`, { section: s0, ready: ready0 });
        await p5.shot(`25-${LANG}-asking-no-link`);
        const ROW = tr(LANG, 'Let a linked VibeSpace be reached on a private address');
        await p5.ev(`(() => { const k = 'peerLinks.privateAddresses'; if (typeof window.app.openSettingAt === 'function') window.app.openSettingAt(k); else window.app._settingsUI.open({ focusKey: k }); return true; })()`);
        const rowUp = await until(() => p5.ev(`(() => { const w = document.querySelector('.settings-window'); return !!(w && w.textContent.includes(${J(ROW)})); })()`), 10000, 100);
        ok(linkedVerdict(!!rowUp), `⑪ S7a ${LANG}: the lifted row stands in Settings — «${ROW}» (no longer held: a person can make a link now)`);
        await p5.frames();
        await p5.shot(`27-${LANG}-settings-private-addresses`);
        await p5.ev(`(() => { for (const id of [...window.app.wm.windows.keys()]) { try { window.app.wm.closeWindow(id); } catch {} } return true; })()`);

        // ── S7b (only where the row names VS_WHO_LINK_ADDRESS): the two-hub leg. 主开发 r12264: NO OUTPUT LINE OF A SUITE PRINTS AN
        // ADDRESS OF THE MACHINE IT RUNS ON (a run's logs are fetched home): every line and every failing detail says «the row's own
        // address», never its number (the compares stay compares: equal or not, and the port); S7b takes NO picture (its row shows the
        // owning hub's address in the product's own words) ──
        { // CONTROL (主开发 r12480 M2): the masker every printed error, stack and failing detail passes — a planted stack and a detail
          // holding an address come out masked; an unmasked print keeps it (the check can fail). Always runs, a made-up address
          const PLANT = '192.0.2.77', m = maskOf(PLANT), st = `TypeError: Failed to fetch\n    at http://${PLANT}:41234/bundle.js:1:99`;
          ok(!m(st).includes(PLANT) && m(st).includes("<the row's own address>") && !m({ origin: `http://${PLANT}:41234` }).includes(PLANT) && maskOf(null)(st).includes(PLANT),
            '⑪ S7b CONTROL (r12480 M2): a planted stack and a detail holding an address come out of the masker with «the row\'s own address» in its place');
        }
        if (!WHO_LINK.named) skip('⑪ S7b (the asking side pressed, two hubs): this row names no VS_WHO_LINK_ADDRESS — the owning hub would listen on this machine\'s own private address, which only a row that names it allows: a PARTIAL row by name');
        else if (!WHO_LINK.address) skip(`⑪ S7b (the asking side pressed, two hubs): the row's VS_WHO_LINK_ADDRESS is not a private IPv4 of this machine's own (the machine has ${WHO_LINK.count} non-loopback IPv4 address(es)) — a PARTIAL row by name`);
        else {
          const own4 = WHO_LINK.address, CO = copyOf('app-own'), VNCO = await vncEnv();
          const PASS_O = ['own', crypto.randomBytes(9).toString('base64url'), 'side'].join('-');   // the owning hub's sign-in, made here (never a literal)
          O.port = await freePort(); O.origin = `http://${own4}:${O.port}`;
          O.hub = await bootServer({ cwd: CO.T, port: O.port, home: CO.HOME, password: PASS_O, extraEnv: { ...VNCO, HOST: own4, VIBESPACE_PUBLIC_URL: O.origin } });
          if (!ok(linkedVerdict(O.hub.ready), `⑪ S7b the owning hub booted through the suite's one server start — sign-in on (a pass made at runtime), listening on ONE address, the row's own`, O.hub && masked(O.hub.journalOf().slice(-800)))) return;
          // the owning side's code: its own signed-in page (the sign-in page, POST /api/login), then its mint door from that page
          const tO = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: 'PUT' })).json();
          p6 = await pageOf(tO, { origin: () => O.origin, stubs: [] });
          await p6.send('Page.navigate', { url: `${O.origin}/login?cb=${Date.now()}` });
          let signLast = null;
          const signedO = await until(async () => (signLast = await p6.ev(`location.origin === ${J(O.origin)} && document.readyState === 'complete' ? fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: ${J(PASS_O)} }) }).then((r) => r.status) : 0`)) === 200, 20000, 250);
          if (!ok(linkedVerdict(!!signedO), '⑪ S7b the owning hub\'s own page signed in (POST /api/login with the pass made here)', { lastAnswer: signLast, onItsPage: await p6.ev(`location.origin === ${J(O.origin)}`).catch(() => null) })) return;
          const minted = await p6.ev(`fetch('/api/peer-link/codes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Study VibeSpace' }) }).then((r) => r.json())`);
          const code = minted && minted.ok && minted.code ? String(minted.code) : '';
          const dec = code ? PLINK.decodeCode(code, { now: Date.now() }) : { ok: false };
          if (!ok(linkedVerdict(!!code && dec.ok === true && dec.m === 'Study VibeSpace' && dec.host === `${own4}:${O.port}`), `⑪ S7b the owning hub made a code at its mint door — its own name and its own address (the row's own address, port ${O.port}) in it`, { ok: !!(minted && minted.ok), decoded: dec.ok === true, name: dec.ok ? dec.m : null, address: dec.ok && dec.host === `${own4}:${O.port}` ? 'equal' : 'not equal', port: O.port })) return;
          // the asking page: the vault set up and the private-address switch ON, each by a person's own door
          const papi = (method, p, body) => p5.ev(`fetch(${J(p)}, { method: ${J(method)}, headers: { 'Content-Type': 'application/json' }${body ? `, body: ${J(J(body))}` : ''} }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }))`);
          const vaultA = await papi('POST', '/api/vault/setup', { password: ['ask', crypto.randomBytes(9).toString('base64url'), 'vault'].join('-') });
          const privA = await papi('PATCH', '/api/settings', { 'peerLinks.privateAddresses': true });
          if (!ok(linkedVerdict(vaultA.status === 200 && privA.status === 200), '⑪ S7b the asking hub\'s vault set up (the Add seals the link secret first) and «Let a linked VibeSpace be reached on a private address» ON — each by its own door', { vault: vaultA.status, setting: privA.status })) return;
          await openPanelFresh();
          await until(() => p5.ev(`!!document.querySelector('.bprof-linked-asking .peer-links-add')`), 10000, 80);
          // the kit's second S7b read (82330fc02-20261215062203-box) missed a press made at once; 主开发 r12480: the press waits on the FACT
          const readyAdd = await settledOn('.bprof-linked-asking .peer-links-add');
          if (!ok(linkedVerdict(await p5.click('.bprof-linked-asking .peer-links-add')), `⑪ S7b ${LANG}: «${ADD}» pressed with the mouse`)) return;
          const dlgUp = await until(() => p5.ev(`!!document.querySelector('.peer-link-add textarea.peer-link-code')`), 8000, 80);
          if (!ok(linkedVerdict(!!dlgUp), `⑪ S7b ${LANG}: the paste dialog opened («${tr(LANG, 'Add a linked VibeSpace')}»)`, masked({ ready: readyAdd, met: await p5.ev(`(() => { const b = document.querySelector('.bprof-linked-asking .peer-links-add'); const q = b ? b.getBoundingClientRect() : null; const h = q ? document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2) : null; return { button: !!b, hits: !!(b && h && (h === b || b.contains(h))), covering: h && !(b && (h === b || b.contains(h))) ? String(h.className || h.tagName).slice(0, 60) : null, dialogs: [...document.querySelectorAll('.dialog')].map((d) => String(d.className).slice(0, 60)), shell: !!document.getElementById('peer-link-add'), windows: [...window.app.wm.windows.values()].map((w) => w.type) }; })()`).catch((e) => String(e)) }))) return;
          await p5.click('.peer-link-add textarea.peer-link-code');
          await p5.type(code);
          const WORDS = tr(LANG, '{name} ({host}) offers a link — its own name, as the code says.', { name: 'Study VibeSpace', host: dec.host });
          const said = await until(async () => { const v = await p5.text('.peer-link-add .peer-link-decoded'); return v && v === WORDS ? v : null; }, 10000, 100);
          const shownNow = await p5.text('.peer-link-add .peer-link-decoded');
          ok(linkedVerdict(!!said), `⑪ S7b ${LANG}: the pasted code decoded and said as the other side's OWN words — its name and its address as the code says (nothing asked of it yet)`, { equal: shownNow === WORDS, shown: masked(shownNow) });
          await p5.click('.peer-link-add .peer-link-name-input');
          await p5.type('Desk A');
          if (!ok(linkedVerdict(await p5.click('.peer-link-add .peer-link-add-press')), `⑪ S7b ${LANG}: Add pressed with the mouse`)) return;
          const stood = await until(async () => { const s = await sectionNow(); return s && s.rows.length === 1 ? s : null; }, 20000, 150);
          const LINKED = tr(LANG, 'Linked.'), ITS = tr(LANG, '{name} · its own name', { name: 'Study VibeSpace' });
          const ownSide = await p6.ev(`fetch('/api/peer-link/links').then((r) => r.json()).then((j) => (j.links || []).map((l) => l.name))`);
          ok(linkedVerdict(!!stood && stood.rows[0].name === ITS && stood.rows[0].state === LINKED && Array.isArray(ownSide) && ownSide.includes('Desk A')),
            `⑪ S7b ${LANG}: THE LINK STANDS — the asking side's row «${ITS}» «${LINKED}» (the pair through the asking client, its copies' store read back by the panel), and the owning hub lists «Desk A», the name typed here`, masked({ stood, ownSide }));
          // Remove: this side's copy forgotten (its vault entry with it), nothing sent; the section back to its heading and button
          const readyRm = await settledOn('.bprof-linked-asking .peer-link-remove', []);   // r12480: the row drawn (its read answered above); its box unchanged over consecutive frames
          if (!ok(linkedVerdict(await p5.click('.bprof-linked-asking .peer-link-remove')), `⑪ S7b ${LANG}: Remove pressed with the mouse`, { ready: readyRm })) return;
          const gone = await until(async () => { const s = await sectionNow(); return s && s.rows.length === 0 ? s : null; }, 10000, 100);
          ok(linkedVerdict(!!gone && gone.add && gone.text === `${HEAD} ${ADD}`), `⑪ S7b ${LANG}: Remove — the row gone (the client's remove), the section back to its heading and its one button`, masked(gone || await sectionNow()));
          await p6.send('Page.navigate', { url: 'about:blank' });   // the owning hub's tab leaves its address before the hub ends (no later page error names it)
          for (let i = 0; i < p6.errors.length; i++) p6.errors[i] = masked(p6.errors[i]);
          await stopOf(O);   // the owning hub ended here, by its handle (before the red: it is S7b's alone)
        }

        // ── RED (always): TODAY's panel — the asking hub's copy with the cure's lines put back as they were, each edit anchored ──
        console.log('— ⑪ S7 RED: the asking hub over today\'s panel (no import, no call, the section hidden while this hub owns no link)');
        const BTVA = path.join(CA.T, 'src', 'lib', 'browser-trace-view.js');
        let today = null;
        try {
          today = fs.readFileSync(BTVA, 'utf8');
          today = anchored(today, /^import \{ mountLinkedVibeSpaces \} from '\.\/browser-peer-links\.js';[^\n]*\n/m, '', '⑪ S7 RED: the import');
          today = anchored(today, /^ {2}const linkedAsk = mountLinkedVibeSpaces\(linkedAsking, \{ app \}\);[^\n]*\n/m, '', '⑪ S7 RED: the call');
          today = anchored(today, " try { linkedAsk.destroy(); } catch { /* optional */ }", '', '⑪ S7 RED: the destroy');
          today = anchored(today, "  linkedUnread.style.display = 'none'; linkedRows.style.display = 'none';\n", "  linked.style.display = 'none';\n", '⑪ S7 RED: the section hidden at its build');
          today = anchored(today, /^ {4}linkedUnread\.style\.display = lr\.shown \? '' : 'none'; linkedRows\.style\.display = lr\.shown \? '' : 'none';[^\n]*\n/m, "    linked.style.display = lr.shown ? '' : 'none';\n", '⑪ S7 RED: the section hidden while empty');
        } catch (e) { today = null; ok(false, `⑪ S7 RED: an anchor of today's panel is gone (${String((e && e.message) || e).slice(0, 160)})`); }
        if (!today) return;
        const downA = await stopOf(A);
        fs.writeFileSync(BTVA, today);
        let rebuilt = false;
        try { await require('esbuild').build({ entryPoints: [path.join(CA.T, 'src/client.js')], bundle: true, outfile: path.join(CA.T, 'public/bundle.js'), format: 'iife', platform: 'browser', target: 'es2020', loader: { '.css': 'css' }, minify: true, logLevel: 'silent' }); rebuilt = true; } catch { rebuilt = false; }
        if (!ok(linkedVerdict(downA && rebuilt), `⑪ S7 RED: planted — the asking hub stopped by its handle, today's panel written into its copy, its bundle built again (${rebuilt ? 'built' : 'NOT built'})`)) return;
        if (!ok(linkedVerdict(await bootA()), `⑪ S7 RED: the asking hub started again over today's panel (${A.origin})`, A.hub && masked(A.hub.journalOf().slice(-800)))) return;
        await p5.load(LANG, 1280, 800);
        await openPanelFresh();
        await until(() => p5.ev(`!!document.querySelector('.bprof-section-title')`), 10000, 80);
        const readyR = await settledOn('.bprof-section-title', ['/api/peer-link/links']);   // r12480: today's panel reads its owning list alone
        const sR = await p5.ev(`(() => { const s = document.querySelector('.bprof-linked'); return { add: !!document.querySelector('.peer-links-add'), shown: !!(s && s.offsetParent !== null) }; })()`);
        ok(linkedVerdict(!!sR && !sR.add && !sR.shown), `⑪ S7 RED as it must be: on today's panel a hub with no link has NO «${ADD}» and «${HEAD}» is not shown — no page lets a person add a link`, { section: sR, ready: readyR });
      } finally {
        // 主开发 r12480 M2: on EVERY path (an early return, a throw) the owning tab leaves its address BEFORE its hub ends; its errors masked
        if (p6) { try { await p6.send('Page.navigate', { url: 'about:blank' }); } catch { } for (let i = 0; i < p6.errors.length; i++) p6.errors[i] = masked(p6.errors[i]); }
        await stopOf(A); await stopOf(O);   // ended by the handles this scene holds (the cleanup's walk over ROOT ends anything left)
        if (p6) for (let i = 0; i < p6.errors.length; i++) p6.errors[i] = masked(p6.errors[i]);
      }
    })();

    // ═══ ⑫ THE LIST, SEEN (row B-456e, 主开发 r10248 (2): «PICTURES in the line for the owner: the panel with one row, the confirm,
    // and the panel when the list is empty»). A THIRD hub through the suite's ONE server start (bootServer), from a third copy of the
    // first tree UNDER ROOT (its own data/ and HOME there, ended by the same cleanup), no sign-in, and a FOURTH tab of the same Chrome.
    // THE PLANT (said in its words and its pictures' names) is the copy's and the update's case: a browser a VibeSpace started that
    // wrote no hub id — the profile's own folder, the profile's launch mark on its command line (made by the product's own maker),
    // nothing of this hub's, no daemon above it, no record of this hub naming it (a stand-in: node, idle, a child of this suite).
    // The hub's start scan (src/server/browser-keeper.js scanAtStart — the installed keeper's, once at its boot) lists it; nothing
    // ends it but the person's End, behind a confirm that says whose it may be ═══
    await (async () => {
      console.log('— ⑫ the list: a third hub, a browser it cannot prove it started, its start scan, the End');
      const T3 = path.join(ROOT, 'app3'), HOME3 = path.join(ROOT, 'home3');
      for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(HOME3, d), { recursive: true });   // scratchHome's folders
      for (const f of ['src', 'public']) fs.cpSync(path.join(WT, f), path.join(T3, f), { recursive: true });   // the FIRST copy's tree and bundle (⑪ cut a line of its own copy)
      for (const f of ['server.js', 'package.json']) fs.copyFileSync(path.join(WT, f), path.join(T3, f));
      for (const f of BIN_FILES) { const to = path.join(T3, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(repo, f), to); fs.chmodSync(to, fs.statSync(path.join(repo, f)).mode); }
      fs.symlinkSync(path.join(repo, 'node_modules'), path.join(T3, 'node_modules'));
      const H3 = { hub: null, port: 0, origin: '' };
      const VNC3 = await vncEnv();   // its own singleton-Desktop names: three hubs run at once
      const bootHub3 = async () => {
        H3.port = await freePort(); H3.origin = `http://127.0.0.1:${H3.port}`;
        H3.hub = await bootServer({ cwd: T3, port: H3.port, home: HOME3, extraEnv: { ...VNC3 } });
        return H3.hub.ready;
      };
      // a stop as the service's (SIGTERM: the stores flush), by the handle this suite holds; what it started lives under ROOT
      const stopHub3 = async () => {
        const down = () => H3.hub.srv.exitCode !== null || H3.hub.srv.signalCode !== null;
        try { H3.hub.srv.kill('SIGTERM'); } catch { }
        if (await until(down, 15000, 50)) return true;
        try { H3.hub.srv.kill('SIGKILL'); } catch { }
        return !!(await until(down, 5000, 50));
      };
      if (!ok(!!(await bootHub3()), `⑫ the third hub booted through the suite's one server start — no sign-in, its tree and HOME under ROOT (${H3.origin})`, H3.hub && H3.hub.journalOf().slice(-800))) return;
      // (asked again while the hub's browser side still starts: a refused create makes nothing)
      let made4 = null;
      await until(async () => { made4 = await H3.hub.api('POST', '/api/browser/profiles', { label: 'work' }); return !!(made4 && made4.json && made4.json.profile && made4.json.profile.id); }, 20000, 250);
      const P4 = made4 && made4.json && made4.json.profile && made4.json.profile.id;
      if (!ok(/^bp-[0-9a-f]{8}$/.test(String(P4 || '')), `⑫ the profile "work" made on the third hub through its own door (${P4})`, made4)) return;

      // ── the fourth tab and what it reads of THE LIST: the section whose heading is the list's, its rows (name, words, button),
      // the section's whole text, and the panel's last housekeeping answer (an empty list answers NO field) ──
      const t4 = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: 'PUT' })).json();
      p4 = await pageOf(t4, { origin: () => H3.origin, stubs: [], settled: '!!(window.app._browserProfiles && (window.app._browserProfiles.profiles || []).length)' });
      await p4.front();
      const HEAD = (lang) => tr(lang, 'Browsers VibeSpace could not prove it started');
      const WHOSE = (lang) => tr(lang, "VibeSpace could not tell whether it started this browser — it may be from before an update, or another VibeSpace's.");
      const listNow = (lang) => p4.ev(`(() => {
        const heads = [...document.querySelectorAll('.bprof-section-title')].filter((e) => e.textContent.trim() === ${J(HEAD(lang))});
        const sec = heads[0] ? heads[0].closest('.bprof-section') : null;
        const rows = [...document.querySelectorAll('.bprof-unproven')].map((r) => ({ label: ((r.querySelector('.bprof-label') || {}).textContent || '').trim(), why: ((r.querySelector('.bprof-why') || {}).textContent || '').trim(), end: ((r.querySelector('.bprof-end-held') || {}).textContent || '').trim() }));
        let hk = null; try { hk = JSON.parse(window.__who.lastHK || 'null'); } catch { hk = null; }
        return { heads: heads.length, rows, text: sec ? sec.textContent : '', answered: !!hk, field: !!(hk && Object.prototype.hasOwnProperty.call(hk, 'unprovenBrowsers')), n: hk && Array.isArray(hk.unprovenBrowsers) ? hk.unprovenBrowsers.length : 0 };
      })()`);
      // 主开发 r10448 (2): a row's name is «u», this run's six letters, then its count (the route's own /^u[a-p]{6}\d{1,9}$/)
      const endAsks = () => p4.ev(`window.__who.calls.filter((c) => c.method === 'POST' && /\\/api\\/browser\\/unproven\\/u[a-p]{6}\\d{1,9}\\/end$/.test(c.url)).length`);
      // the panel as the person opens it (each load is a fresh page: its housekeeping answer is this load's), its profile row standing
      const openPanel4 = async () => {
        await p4.ev(`(() => { for (const id of [...window.app.wm.windows.keys()]) { try { window.app.wm.closeWindow(id); } catch {} } window.app.openBrowserProfiles(); return true; })()`);
        const drawn = !!(await until(() => p4.ev(`!!window.__who.lastHK && !!document.querySelector('.bprof-profile[data-profile-id="${P4}"]') && !!document.querySelector('.bprof-section-title')`), 10000, 80));
        await p4.frames();
        return drawn;
      };
      // the confirm's own button: the LAST dialog footer's (the page keeps other dialogs' footers), marked, pressed until the press lands
      const markConfirm = (which) => p4.ev(`(() => { document.querySelectorAll('[data-who-test="list-confirm"]').forEach((e) => e.removeAttribute('data-who-test')); const f = [...document.querySelectorAll('.dialog-footer')].pop(); const b = f && f.querySelector(${J(which)}); if (!b) return false; b.setAttribute('data-who-test', 'list-confirm'); return true; })()`);
      const pressConfirm = async (which) => !!(await until(async () => (await markConfirm(which)) && (await p4.click('[data-who-test="list-confirm"]')), 5000, 100));
      const sectionInView = (title) => p4.ev(`(() => { const h = [...document.querySelectorAll('.bprof-section-title')].find((e) => e.textContent.trim() === ${J(title)}); if (h) h.closest('.bprof-section').scrollIntoView({ block: 'center' }); return !!h; })()`);

      // ── BEFORE the plant: the list is empty — nothing of it in the answer, nothing of it in the page ──
      await p4.load('en', 1280, 800);
      ok(await openPanel4(), '⑫ (before the plant) the third hub\'s Agent browser panel drawn from its own housekeeping answer');
      const L0 = await listNow('en');
      ok(L0.answered && !L0.field && L0.heads === 0 && L0.rows.length === 0, `⑫ (before the plant) an EMPTY list shows NOTHING AT ALL: no field in the answer, no heading, no row (${L0.heads} heading(s), ${L0.rows.length} row(s))`, L0);
      await p4.send('Page.navigate', { url: 'about:blank' });   // the page off the hub before it stops
      if (!ok(await stopHub3(), `⑫ PLANT: the third hub stopped by its handle (SIGTERM, as the service stops) (${H3.hub.srv.signalCode || H3.hub.srv.exitCode})`)) return;

      // ── THE PLANT: the profile's folder held by a browser started by a VibeSpace that wrote no hub id ──
      const B3 = require(path.join(T3, 'src', 'browser-profiles.js'));
      const DIR4 = path.join(HOME3, '.agent-browser', B3.profileDirName(P4));
      fs.mkdirSync(DIR4, { recursive: true });
      const plant = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1e6)', '--', `--user-data-dir=${DIR4}`, B3.keeperMarkArg(P4)], { stdio: 'ignore' });
      procs.add(plant);
      const plantGone = () => plant.exitCode !== null || plant.signalCode !== null;
      const planted = !!(await until(() => { try { return fs.readFileSync(`/proc/${plant.pid}/cmdline`, 'utf8').includes(B3.keeperMarkArg(P4)); } catch { return false; } }, 5000, 25));
      if (!ok(planted, `⑫ PLANT: a browser stand-in holds the profile's folder with its launch mark (${B3.keeperMarkArg(P4)}) and NO hub id`)) return;
      if (!ok(!!(await bootHub3()), `⑫ PLANT: the third hub started again with that browser running (${H3.origin})`, H3.hub && H3.hub.journalOf().slice(-800))) return;
      const scanSaid = await until(() => (H3.hub.journalOf().split('\n').find((l) => /the start's scan: \d+ browser\(s\)/.test(l)) || null), 20000, 100);
      ok(!!scanSaid && /the start's scan: 1 browser\(s\)/.test(scanSaid) && !plantGone(), `⑫ PLANT: the hub's start scan listed ONE browser and ended nothing ("${String(scanSaid || '').trim().slice(0, 170)}")`, H3.hub.journalOf().slice(-800));

      // ── the panel with ONE row, then the confirm — zh, then en ──
      const seeOne = async (lang) => {
        const w = (k, p) => tr(lang, k, p);
        await p4.load(lang, 1280, 800);
        ok(await openPanel4(), `⑫ ${lang} (PLANT): the panel drawn from a fresh housekeeping answer`);
        await until(async () => (await listNow(lang)).rows.length > 0, 8000, 80);
        const L1 = await listNow(lang);
        ok(L1.field && L1.n === 1 && L1.heads === 1 && L1.rows.length === 1 && L1.rows[0].label === 'work' && L1.rows[0].why === WHOSE(lang) && L1.rows[0].end === w('End it…') && !L1.text.includes(String(plant.pid)),
          `⑫ ${lang} (PLANT): «${HEAD(lang)}» holds ONE row — the profile's name "${L1.rows[0] && L1.rows[0].label}", whose it may be in words, «${w('End it…')}», and no process number`, L1);
        await sectionInView(HEAD(lang));
        await p4.frames();
        await p4.shot(`30-${lang}-list-one-row-PLANT`);
        ok(!!(await until(() => p4.click('.bprof-unproven .bprof-end-held'), 5000, 100)), `⑫ ${lang} (PLANT): «${w('End it…')}» pressed (a real mouse)`);
        const dlg = await until(() => p4.ev(`(() => { const f = [...document.querySelectorAll('.dialog-footer')].pop(); const d = f && f.closest('.dialog'); return d ? { text: d.textContent, ok: ((d.querySelector('.dialog-footer .btn-create') || {}).textContent || '').trim() } : null; })()`), 5000, 80);
        ok(!!dlg && dlg.text.includes(w('End this browser?')) && dlg.text.includes(WHOSE(lang)) && dlg.text.includes(w('Its processes are ended by their identity; its tabs close, the logins in its folder stay. Nothing else is touched.')) && dlg.ok === w('End it'),
          `⑫ ${lang} (PLANT): the confirm «${w('End this browser?')}» says whose it may be and what the End does and keeps; its button «${w('End it')}»`, dlg);
        await p4.frames();
        await p4.shot(`31-${lang}-list-confirm-PLANT`);
      };
      await seeOne('zh');
      // zh: Cancel ends nothing — no ask, the row stands, the browser runs
      ok(await pressConfirm('.btn-cancel'), '⑫ zh (PLANT): the confirm\'s Cancel pressed');
      const closed = !!(await until(() => p4.ev(`!document.querySelector('[data-who-test="list-confirm"]')`), 5000, 80));
      const LC = await listNow('zh');
      ok(closed && (await endAsks()) === 0 && LC.rows.length === 1 && !plantGone(), '⑫ zh (PLANT): Cancel ends nothing — no End asked, the row stands, the browser runs', { closed, LC });
      await seeOne('en');
      // en: «End it» — exactly that browser ended by its identity, said, and the list empties
      ok(await pressConfirm('.btn-create'), '⑫ en (PLANT): the confirm\'s «End it» pressed');
      const gone = !!(await until(() => plantGone(), 10000, 50));
      const endSaid = await until(() => (H3.hub.journalOf().split('\n').find((l) => /the person's End of a browser VibeSpace could not prove/.test(l)) || null), 8000, 80);
      const toast = await until(() => p4.ev(`[...document.querySelectorAll('.global-toast .global-toast-body')].map((e) => e.textContent).find((x) => x === ${J(tr('en', 'Ended that browser'))}) || null`), 8000, 80);
      const emptied = await until(async () => { const L = await listNow('en'); return L.heads === 0 && L.rows.length === 0 ? L : null; }, 8000, 80);
      ok(gone && (await endAsks()) === 1 && !!endSaid && /: ended\s*$/.test(endSaid) && !!toast && !!emptied,
        `⑫ en (PLANT): ONE End asked; exactly that browser ended (${plant.signalCode || plant.exitCode}); the hub says "${String(endSaid || '').trim().slice(-60)}"; the page says "${toast}"; the list's heading and row are gone`, { endSaid, toast, emptied });
      // the panel when the list is empty: the place it stood, just above «Unregistered directories»
      await sectionInView(tr('en', 'Unregistered directories'));
      await p4.frames();
      await p4.shot('32-en-list-empty');
      // zh, a fresh load after the End: nothing of the list in the answer or the page
      await p4.load('zh', 1280, 800);
      ok(await openPanel4(), '⑫ zh (after the End): the panel drawn from a fresh housekeeping answer');
      const L3 = await listNow('zh');
      ok(L3.answered && !L3.field && L3.heads === 0 && L3.rows.length === 0, `⑫ zh (after the End): an empty list shows NOTHING AT ALL — no field in the answer, no heading, no row`, L3);
      await sectionInView(tr('zh', 'Unregistered directories'));
      await p4.frames();
      await p4.shot('32-zh-list-empty');
    })();

    // ═══ ⑬ THE STOP ROW (r14992 / r14995 — the owner: «in the Browser panel, after pressing Stop the row still shows running»): «work»
    // RUNS and a conversation's lease stands; the person's Stop is a REAL press (the row's ⋯ → Stop). With every re-read of the list
    // HELD BACK (S.gateHK — late, never stale), the row says «stopped · held by a conversation» AT ONCE: only the press's own answer can
    // have moved it there (the release's handler, which applied no answer, kept the row's «in use» through this window). Released, the
    // hub's own re-read lands and the row agrees; sampled through the release, never «in use» (state-in-use) nor «running» (state-live) ═══
    await (async () => {
      console.log('— ⑬ the person\'s Stop with a conversation\'s lease standing: the row says stopped at once');
      // A FRESH RUN of the browser first: the stand-in's cdp-url is a dead port (DEAD_CDP), so one that has run for a minute is judged
      // «not answering» by the keeper and its row says THAT (state-unresponsive) — read 4 of 4 at 62f59f89d, where this leg pressed Stop on
      // the browser ⑨ had started. Another pid is a new run of asks: the row is «in use» for the whole minute after this start
      const s13 = await api('POST', `/api/browser/profiles/${WORK}/stop`, {});
      const a13 = await api('POST', '/api/browser/attach', { sessionId: SID.west, profile: 'work' });
      const rowOf = async () => { const hk = (await api('GET', '/api/browser/housekeeping')).json; const r = hk && (hk.profiles || []).find((p) => p.id === WORK); return r ? { state: r.state, live: r.live, held: r.held, unanswering: !!r.unresponsive } : null; };
      const r0 = await rowOf();
      if (!ok(!!r0 && r0.live === true && Number(r0.held) > 0 && r0.state === 'in-use' && r0.unanswering === false, `⑬ the scene: «work» RUNS (started anew) and a conversation's lease stands (the hub's row: ${JSON.stringify(r0)}) — else NOT FORMED`, { stop: s13.status, attach: a13.status, r0 })) return;
      await p1.load('en', 1280, 800);
      ok(verdictOf(await p1.openPanel()), '⑬ the panel shows «work»');
      const word = () => p1.ev(`(() => { const s = document.querySelector('${ROW} .bprof-state'); return s ? { cls: s.className, l1: ((s.querySelector('.bprof-state-word') || {}).textContent || '').trim(), text: s.textContent.trim() } : null; })()`);
      let seen = null; // the last word drawn: a row that never says «in use» is named by what it did say
      const w0 = await until(async () => { const w = await word(); seen = w || seen; return w && /\bstate-in-use\b/.test(w.cls) ? w : null; }, 8000, 80);
      ok(!!w0, `⑬ before the press the row reads «${w0 ? w0.l1 : seen ? seen.l1 : 'no row'}» (its browser runs, a conversation uses it)`, w0 || seen);
      await p1.ev(`(() => { const S = window.__who; S.hkWaiting = 0; S.hkLanded = 0; S.gateHK = new Promise((go) => { S.openHK = go; }); return true; })()`);
      await p1.click(`${ROW} .bprof-more`);
      await until(() => p1.ev(`!!document.querySelector('.context-menu .bprof-mi[data-act="stop"]')`), 4000, 50);
      await p1.click('.context-menu .bprof-mi[data-act="stop"]');
      const toast = await until(() => p1.ev(`[...document.querySelectorAll('.global-toast .global-toast-body')].map((e) => e.textContent).find((x) => x === 'Stopped work') || null`), 8000, 50);
      const w1 = await until(async () => { const w = await word(); return w && /\bstate-held\b/.test(w.cls) ? w : null; }, 3000, 30);
      const waiting = await p1.ev('({ waiting: window.__who.hkWaiting || 0, landed: window.__who.hkLanded || 0 })');
      ok(!!toast && !!w1 && w1.l1 === 'stopped · held by a conversation' && /1 conversation holds it/.test(w1.text) && waiting.landed === 0,
        `⑬ AT ONCE, by the press's own answer (the re-read held back: ${waiting.waiting} waiting, ${waiting.landed} landed): the toast «${toast}», the row «${w1 ? w1.l1 : 'not moved'}» — «${w1 ? w1.text.slice(0, 120) : ''}»`, { w1, waiting });
      await p1.shot('13-en-stopped-held');
      // released: the hub's own re-read lands; the row sampled every 25 ms through it
      await p1.ev(`(() => { const S = window.__who; const go = S.openHK; S.gateHK = null; S.openHK = null; if (go) go(); return true; })()`);
      const samples = []; const t13 = Date.now();
      while (Date.now() - t13 < 2500) { const w = await word(); if (w) samples.push(w.cls); if (Date.now() - t13 > 600 && (await p1.ev('window.__who.hkLanded || 0')) > 0 && samples.length > 10) break; await sleep(25); }
      const w2 = await word(), r2 = await rowOf();
      const bad = samples.filter((c) => !/\bstate-held\b/.test(c)); // every sample is the held word: «in use», «running», «not answering» or any other is a row that went back
      ok(!!w2 && /\bstate-held\b/.test(w2.cls) && !!r2 && r2.state === 'held' && r2.live === false && Number(r2.held) > 0 && bad.length === 0,
        `⑬ …and after the re-read lands the row AGREES with the hub (${JSON.stringify(r2)}); through the release, ${samples.length} samples, each «stopped · held» — never «in use» nor «running» (${bad.length} other)`, { w2, r2, bad: bad.slice(0, 3) });
    })();

    const errs = [...p1.errors, ...p2.errors, ...(p3 ? p3.errors : []), ...(p4 ? p4.errors : []), ...(p5 ? p5.errors : []), ...(p6 ? p6.errors : [])].filter((e) => !/ResizeObserver/.test(e));
    ok(!errs.length, `no page exception on any page — the two tabs of the first hub${p3 ? ' and the linked hub\'s tab' : ''}${p4 ? ' and the list hub\'s tab' : ''}${p5 ? ' and the asking and owning hubs\' tabs (⑪ S7)' : ''} (${errs.length})`, errs.slice(0, 3).map((e) => masked(e)));   // r12480 M2: every printed error passes the masker
  } catch (e) { ok(false, 'the legs threw', masked(e && (e.stack || e.message))); }   // …and a thrown leg's stack
  finally {
    try { for (const id of Object.values(SID)) if (id) ctl.send(J({ type: 'kill', sessionId: id })); } catch { }
    await sleep(500);
    try { ctl.close(); } catch { }
  }
})();

BORN.sceneEnd('the dialogs over the real hubs', { last: true });   // the hubs and their Chrome too: this suite's own children
cleanup();
console.log(fail ? `\n${fail} FAILED (${pass} passed${skipped ? ', ' + skipped + ' skipped' : ''})` : `\nALL PASS (${pass}${skipped ? ', ' + skipped + ' skipped' : ''})`);
process.exit(fail ? 1 : 0);
