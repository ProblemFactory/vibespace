#!/usr/bin/env node
// WINDOW TARGETS — agent browser P9 first half (docs/design-agent-browser-v2
// §4.9 / §5.1.1 / §6.6, D27 (a) / D28 / D29; 2026-09-21).
//   §1 PURE: the closed chord vocabulary (an argv-bound string never passes
//      through), the action preference (showContextMenu / clickAncestor are
//      never picked unnamed), the per-verb capability law (key / click --at
//      refused WITH the probe rows when no wired injection backend exists;
//      click @ref / type never gated by injection), refs, rows, views.
//   §2 THE BOUNDED SUBPROCESS over fake helpers: a hung helper is SIGKILLed at
//      the wall and answers helper_timeout with the child DEAD; garbage ⇒
//      helper_error; a missing interpreter ⇒ python3_missing; a missing file
//      ⇒ helper_missing; a11y_unavailable passed through; an unknown helper
//      code mapped to helper_error (the closed set holds).
//   §3 REAL: this box's own Xvfb + the GTK fixture through the real helper —
//      refs minted from the real tree (role/name/bounds), the census PRINTED
//      (§12.30: coverage is per desktop), click @ref changing the app's state
//      as read back from ITS OWN tree, the label-drawn "button" refused
//      node_has_no_action, type through EditableText, ref_stale, the budget
//      truncating, ctrl+s and a canvas point click landing (the fixture's own
//      witness labels) and BOTH refused with the probe when xdotool is taken
//      away, a PNG of the frame. SKIPs with evidence without python3-gi /
//      Atspi / Gtk or Xvfb; the session and accessibility buses are the
//      suite's OWN (r3097), a missing dbus-daemon / at-spi program named.
//   §4 THE ENGINE over a fake keeper + the routes: one holder per window,
//      not_attached / window_leased / resumed, refs per snapshot, the engine
//      refusing a node without Action BEFORE any helper call — and still with
//      an injection backend present (the rule is about the node, not the
//      column) — the audit line without text, the STATUS map covering every
//      typed refusal, 401 / 400 unsupported-host at the routes.
//      B-bfe6 r1: a desktop-app BROWSER row (or url / keepProfile in the body) is
//      refused browser_is_human (403) before the keeper; a patched copy (outside
//      the tree) without the refusal is the negative control (it launches).
//   takeover r2: a desktop-app BROWSER is the human's by row, exec name,
//      launcher program or running exe — the measured fixture
//      scripts/fixtures/window-targets/browser-execs.json, this box's installed
//      browsers, a shell copy named `chrome` behind an unknown wrapper; gedit /
//      chromium-thumbnailer / infobrowser stay attachable; the r1 rule in a
//      patched engine copy is the negative control.
//   LANE E (docs/design-desktop-apps-seamless §3.6, the owner's D1–D7): §4 now starts HIDDEN — `list` shows
//      nothing, attach / snapshot / act / screenshot / watch / detach answer not_exposed until the user shares
//      the window; the T6 browser legs keep the CLASSIFICATION pins and now expect not_exposed (unshared) and an
//      attach that works once shared (D4); §5 LANE E over the fake keeper + the real fixture: a revoke mid-lease
//      drops the lease (next verb not_exposed, audited by:user), a Task Group joined LATER reaches, the opener's
//      self-open row, the mode table at the engine (pixels refuses the tree, auto resolves by a probe, a switch
//      audited mode-changed), the pixel road on the fixture's own window (screenshot in window coordinates, a
//      point click mapped through the origin landing on the canvas), the scroll verb's refusals, the request
//      producer over a stub ladder (free = the stash, wake = deliverToConversation under window-share-request, a
//      spend refusal / a paced wake falling to the stash with the reason, endHold), and the HUMAN routes of
//      src/routes/desktop-apps.js (GET/POST/DELETE reach, PUT mode, POST request, the launch's `share`; an agent
//      token 403 agent_forbidden, a paired machine's window 400 share_local_only); the STATUS census covers
//      src/window-reach.js's refusals too. LANE E VERIFY: a revoke / a group left / a takeover landing WHILE a verb
//      awaits (a delayed fake wt) stops it — click --at, click @ref behind an auto probe, snapshot, attachWithMode,
//      key, type, screenshot (its image deleted) — with a patched engine copy without the re-check as the control.
//   LANE E VERIFY R2 (2026-09-25): the races are DETERMINISTIC (the user's act fires at the start of a named await) and
//      the re-check is pinned PER SITE (M1): every `held()` / `heldOrUnlink(` / `stillHeld(` call in the engine is
//      grep-derived and printed, a patched copy with only that call replaced by the unchecked lease must turn ≥ 1 leg
//      red (new legs: scroll, pixel-mode type, type @ref into a state-editable field, the window-plan screenshot, the
//      tier-3 screenshot with the switch going off), a `// no-await-before` site is listed as redundant by construction
//      (its claim checked in the code). L4: a THROWING Task Group store ⇒ reach_unreadable by name, the lease kept,
//      audited by:store (control: the old fold-to-[] copy). L5 (§2b + §5 + §3): an injection is the lease's
//      cancellable child — a takeover / a revoke 100 ms into a running type / scroll cancels it (window_paused /
//      not_exposed + did.partial; control: cancelActs neutered), the primitive kills THE child by its handle (a
//      same-named decoy survives) and releases what it held (on the real fixture display: a type cancelled mid-key
//      leaves exactly one character; control: no release ⇒ the key autorepeats), TYPE_MAX × delay fits the timeout
//      (control: the old 4000 / 20 s pair); the route carries `did` and the CLI says "stopped part-way".
//   LANE E VERIFY R3 (2026-09-26): F1 a running act belongs to the WINDOW HANDLE — two §5 legs re-attach (the same
//      session detaches + attaches / the user revokes + shares again + the agent attaches) while the input probe awaits,
//      then take over 100 ms into the type ⇒ window_paused + did.partial + the child killed + the lease kept (CONTROL = the
//      r2 lease-OBJECT-keyed act rebuilt as two edits ⇒ the type runs to its end through the takeover); F2 a type killed
//      by its TIMEOUT (the real primitive, a forced 150 ms limit) answers `did` {partial, released} on the refusal, the
//      audit line, the route and the CLI (CONTROL: fromHelper without `did`); F3 (§2b + §3) a non-ASCII text typed as keys
//      runs under the UTF-8 rule — on the real Xvfb with LANG / LC_* stripped "ab中文é" lands whole (CONTROL: no rule ⇒
//      xdotool fails, the entry holds "ab"), and with no UTF-8 locale it is refused no_utf8_locale naming the character
//      BEFORE anything lands; F4 `list` re-asks reach after its last await — a §5 leg + the census's 15th site
//      (`stillListed`, neutered = the rows decided before the await); F5 the launch audit counts a group row a throwing
//      store could not decide as `undecided`, never `unmatched` (CONTROL: the r2 fold).
//   MIRROR RED ON 2.369.181 (2026-09-26): the Actions mirror (ubuntu-latest — no gi binding, no a11y bus, no xdotool, no
//      DISPLAY) went 259/2/3 on two legs this box passed: the refusal's CODE depended on which capability was missing
//      (a @ref before any snapshot answered mode_pixels there — the auto probe ran first — and an auto snapshot answered
//      the helper's a11y_unavailable). Now: §2 pins the env-keyed probe memo (control: the memo keyed by nothing) and the
//      TREE_UNREACHABLE census (runHelper's own refusals + the helper's import refusal, grep-derived); §4 counts the
//      probes (the ref precondition spawns none); §4r CONSTRUCTS the runner's shape on every box — PATH empty, DISPLAY
//      and the buses unset, the tree unreachable four ways (no python3 / no gi / libatspi dying / no helper file), the
//      evidence line proving each — and asserts ONE code per call (ref_unknown, mode_pixels) with the reason varying;
//      the pre-fix order in a patched copy is the NEGATIVE CONTROL (it answers the machine: the mirror's red); §5's
//      no-tree window sits on a pid no box can hand out, so its mode legs run everywhere (no more `if (!real)`); a SKIP
//      names what is missing (§3's reason reaches §4's and §5's skips; the xdotool half of a control is skipped by name).
//      B-a38d (2026-10-03): §4r also RESTARTS the engine after an auto attach resolved pixels — `type` with no ref acts as
//      the resolved mode (no_injection_backend in all four shapes, as before the restart), CONTROL = a patched copy
//      without the pre-road probe answers the machine's code; §5 pins the two new re-checks (after that probe, after the
//      focused-node read) with a leg each.
//   B-f18a (2026-10-03): §2 — an injection killed from OUTSIDE releases what it held; `locale -a` is the third UTF-8
//      tier; a failed type quotes only xdotool's known stderr lines; a hanging `locale` is asked once (a time-scaled copy);
//      each with a patched copy of the pre-fix code as its CONTROL.
//   §6 WHERE A SCREENSHOT LANDS (2026-09-26, the owner's pixel-mode test: a PNG landed in the production checkout): the
//      shipped CLI against a stub route from a cwd that must stay empty — no --out ⇒ <tmpdir>/vibespace-window-<uid>/ (0700), a
//      relative --out ⇒ VIBESPACE_SESSION_CWD (else that temp dir), ~/.ssh / a home dot-entry / a symlinked `..` into one /
//      a final-component link / VibeSpace's data dir refused by name BEFORE any request; CONTROL: the old default in a
//      patched copy writes into the cwd.
//   §PIC / §DLG (lane window-frames, 2026-12-29, the owner's ask on an agent's report): a program NOBODY HAS LOOKED AT is seen by
//      its holder — the main's corral mapped (and put around its window) before the plan, only while the lease and the share stand,
//      never on a display the app does not own; RED = the law before it. A STREAM (§5's two legs; the rest is test-window-stream) is judged
//      again after its first picture, and stops with a takeover. ONE PICTURE IS QUICK — the saver asks the library for
//      level 1, a picture over PICTURE_MAX goes the flat road or as a JPEG (never where the caller named a .png); RED = level 6.
// No fixed display, no fixed port, no fixed /tmp name (scripts/scratch.mjs).
// Run: node scripts/test-window-targets.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus, sweepLegacy } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { endIdsGraced, idOf } from './lib/ends-by-identity.mjs';
import { heldEnds, shBirth, birthsIn } from './lib/held-ends.mjs';   // 主开发 r14719 / r16009, row B-a2fc: an END through the handle, or by the number AND the start
const require = createRequire(import.meta.url);

let pass = 0, fail = 0, skipped = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : ''}`); } };
// 主开发 r14719 (2) / r16009, row B-a2fc: an END of this suite's own child goes through its HANDLE and its answer is READ — sent, or the
// handle's own exit already in; an end that sent nothing to a child still standing is a red by name, on the exit's road too
const { endOwn, endKnown, endRest } = heldEnds((name, answer) => { ok(false, name, answer); process.exitCode = 1; });
const running = (c) => c.exitCode === null && c.signalCode === null, nameOf = (c) => path.basename(String(c.spawnfile));
const skip = (why) => { skipped++; console.log(`  ⚠ SKIP: ${why}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const run = (bin, args, env = process.env, timeout = 8000) => new Promise((res) => execFile(bin, args, { env, timeout, encoding: 'utf8' }, (err, stdout, stderr) => res({ err, stdout: String(stdout || ''), stderr: String(stderr || '') })));

const WT = require('../src/window-targets.js');
// lane owner-press-attended r2: a wake-now request is ATTENDED — only the PRESS a person's door minted makes one
const PRESS = require('../src/write-origin.js').pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });
const D = require('../src/desktop-display.js');
const TYP = require('../src/window-typist.js');   // B-7baf: the keys a typed text borrows
const ENGINE = require('../src/server/window-targets-engine.js');
const ROUTES = require('../src/routes/window-targets.js');
const RE = require('../src/window-reach.js');
const dir = scratch('window-targets');
// §4's negative control (a patched copy of the engine without the browser_is_human refusal) is written OUTSIDE
// the tree (scripts/mutant-copy.mjs, `require` re-bound to the real module's path — B-0220); §4 measures that
// while it exists.
const repo = path.resolve(path.dirname(require.resolve('../package.json')));
const MUTW = mutantCopies('wtargets', repo);
sweepLegacy(repo, ['src/server'], /^vs-wte-mut-(\d+)\.js$/);   // what a pre-fix run stranded (dead PIDs only)
fs.mkdirSync(dir, { recursive: true });
const children = new Set();
const cleanup = () => {
  for (const c of children) { try { c.kill('SIGCONT'); } catch { /* gone */ } }   // B-7baf: a fixture this suite has stopped takes no SIGTERM until it goes on
  const held = [...children].filter(running).map((c) => idOf(c.pid)).filter(Boolean);   // read while each handle is unreaped
  for (const c of children) endOwn(c, nameOf(c), 'SIGTERM');   // the exit's road (a throw): soft, an X server then takes its own socket and lock away; the plain road ended and read them before
  endIdsGraced(held);   // … waited for, and what stays is ended hard (主开发 r16474)
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });

// ─────────────────────────────────────────────────────────────────────────────
console.log('§1 PURE verdicts');
{
  let threw = null; try { WT.refuse('nope', 'x'); } catch (e) { threw = e; }
  ok(gateOf(threw) && verdictOf(/unknown refusal code/.test(threw.message)), 'the refusal set is CLOSED — an unknown code throws instead of leaking');
}
{
  const c = WT.parseChord('ctrl+s');
  ok(gateOf(c.ok) && c.xdotool === 'ctrl+s' && gateOf(c.hasModifier) && c.key === 's', 'ctrl+s → the xdotool spelling');
  ok(gateOf(WT.parseChord('Return').ok) && WT.parseChord('Return').xdotool === 'Return' && !WT.parseChord('Return').hasModifier, 'a bare named key');
  ok(WT.parseChord('alt+F4').xdotool === 'alt+F4' && WT.parseChord('CTRL+Shift+T').xdotool === 'ctrl+shift+t', 'named keys and case-insensitive modifiers');
  ok(WT.parseChord('ctrl++').xdotool === 'ctrl+plus', '"ctrl++" is ctrl and the plus key');
  ok(WT.parseChord('super+Page_Down').xdotool === 'super+Page_Down' && WT.parseChord('meta+pageup').xdotool === 'meta+Page_Up', 'aliases resolve to one spelling');
  for (const bad of ['', 'ctrl+s; rm -rf /', 'ctrl+', 'hyper+x', 'a+b+c+d+e', 'ctrl+ab', '$(x)', 'ctrl+s\nrm', '+s', '`ls`', 'ctrl+-']) {
    const r = WT.parseChord(bad);
    ok(!r.ok && r.code === 'bad_chord', `refused: ${JSON.stringify(bad)}`, r);
  }
  // negative control: the naive passthrough the vocabulary replaces would hand an argv to xdotool
  const naive = (s) => ({ ok: true, xdotool: String(s) });
  ok(naive('ctrl+s; rm -rf /').ok === true && WT.parseChord('ctrl+s; rm -rf /').ok === false, 'negative control: a passthrough accepts the shell-shaped chord, the vocabulary does not');
}
{
  ok(WT.pickAction(['showContextMenu', 'clickAncestor', 'press']).name === 'press', 'Chromium\'s per-node showContextMenu/clickAncestor are never picked over press');
  const only = WT.pickAction(['showContextMenu']);
  ok(!only.ok && only.code === 'action_unknown' && verdictOf(/--action/.test(only.why)), 'a node whose ONLY action is showContextMenu is not clicked by default — the refusal says to name it');
  ok(gateOf(WT.pickAction(['showContextMenu'], 'showContextMenu').ok) && WT.pickAction(['showContextMenu'], 'showContextMenu').index === 0, 'named explicitly ⇒ picked');
  ok(WT.pickAction(['click', 'activate']).name === 'click' && WT.pickAction(['activate', 'click']).name === 'click', 'preference order, not declaration order');
  ok(WT.pickAction(['a', 'b'], '1').name === 'b' && WT.pickAction(['a', 'b'], '5').code === 'action_unknown' && WT.pickAction(['a'], 'zzz').code === 'action_unknown', 'an index or a name; out of range / unknown are named');
  ok(WT.pickAction([]).code === 'node_has_no_action' && WT.pickAction(null).code === 'node_has_no_action', 'no actions ⇒ node_has_no_action');
  ok(WT.pickAction(['', 'weird']).name === 'weird', 'an empty action name (measured: 32 of 66 on this desktop) is skipped for a named one');
}
{
  const none = { rows: [{ backend: 'xtest', available: false, wired: true, why: 'xdotool not on PATH' }, { backend: 'portal', available: 'consent', wired: false, why: 'RemoteDesktop present' }, { backend: 'uinput', available: false, wired: false, why: '/dev/uinput absent' }], injection: null, ours: true };
  const v = WT.verbVerdicts({ a11y: { ok: true }, backends: none });
  ok(!v.key.ok && !v['click-at'].ok && gateOf(/no injection backend/.test(v.key.why)) && gateOf(/xdotool not on PATH/.test(v.key.why)) && verdictOf(/consent/.test(v['click-at'].why)), 'key and click --at are refused WITH the probe rows when no wired backend exists');
  ok(gateOf(v.click.ok) && gateOf(v.type.ok) && verdictOf(v.snapshot.ok), 'click @ref / type / snapshot ride the tree — never gated by injection');
  ok(gateOf(v.click.note) && verdictOf(/never degraded/.test(v.click.note)), 'the click verdict states the per-node rule');
  const some = { ...none, injection: { backend: 'xtest', available: true, wired: true } };
  const v2 = WT.verbVerdicts({ a11y: { ok: true }, backends: some });
  ok(gateOf(v2.key.ok) && v2.key.backend === 'xtest' && verdictOf(v2['click-at'].ok), 'a wired backend ⇒ both injection verbs allowed and named');
  const v3 = WT.verbVerdicts({ a11y: { ok: false, why: 'no bus' }, backends: some });
  ok(!v3.snapshot.ok && !v3.click.ok && !v3.type.ok && gateOf(/no bus/.test(v3.click.why)) && verdictOf(v3.key.ok), 'no accessibility tree ⇒ the tree verbs refuse; injection verbs are independent of it');
  const v4 = WT.verbVerdicts({ a11y: { ok: true }, backends: { ...some, ours: false } });
  ok(!v4.screenshot.ok && verdictOf(/D27/.test(v4.screenshot.why)), 'pixels only from our own display (D27 (a))');
  // a present-but-unwired rung never counts as injection (the consent portal, a writable uinput)
  const unwired = { rows: [{ backend: 'uinput', available: true, wired: false, why: 'not wired' }], injection: null, ours: true };
  ok(!WT.verbVerdicts({ backends: unwired }).key.ok && verdictOf(/present, not wired/.test(WT.verbVerdicts({ backends: unwired }).probe)), 'an available-but-unwired rung is spelled "present, not wired" and does not enable a verb');
}
{
  const snap = { nodes: [{ ref: '@e1', pid: 7, path: [], role: 'application', name: 'x', depth: 0 }, { ref: '@e2', pid: 7, path: [0], role: 'frame', name: 'Win', bounds: { x: 0, y: 0, w: 10, h: 10 }, text: 'secret body', depth: 1, parent: '@e1' }, { ref: '@e3', pid: 7, path: [0, 1], role: 'button', name: 'Go', actions: ['click'], depth: 2, states: ['focused', 'enabled', 'weird'] }] };
  const t = WT.refTableOf(snap);
  ok(t.size === 3 && t.get('@e2').pid === 7 && t.get('@e2').path.join() === '0' && t.get('@e2').role === 'frame' && t.get('@e2').text === undefined, 'the ref table is identity only (pid, path, role, name, bounds, actions) — never the text');
  ok(gateOf(WT.resolveRef(t, '@e3').ok) && WT.resolveRef(t, '@e3').entry.actions[0] === 'click', 'a ref resolves to its entry');
  ok(WT.resolveRef(t, '@e99').code === 'ref_unknown' && WT.resolveRef(t, 'e2').code === 'ref_unknown' && WT.resolveRef(null, '@e1').code === 'ref_unknown', 'unknown / malformed / no table ⇒ ref_unknown');
  const v = WT.nodeView(snap.nodes[2]);
  ok(v.ref === '@e3' && v.path === undefined && v.actions[0] === 'click' && v.states.join() === 'focused' && !('text' in v), 'nodeView drops the path, keeps the ref/role/name/actions, filters states to the meaningful ones');
  const v2 = WT.nodeView({ ...snap.nodes[1], text: 'Win' });
  ok(v2.text === undefined && WT.nodeView(snap.nodes[1]).text === 'secret body', 'text equal to the name is not repeated; other text is kept for the agent');
}
{
  const apps = [{ id: 'da-1', label: 'A', state: 'ready', display: ':9', pids: { app: 11, x: 12 }, exec: 'a', backend: 'vnc-display', startedAt: 1 }, { id: 'da-2', label: 'B', state: 'exited', pids: { app: 21 } }, { id: 'da-3', label: 'C', state: 'launching', pids: { app: 31 }, appId: 'gedit' }];
  const rows = WT.targetRows(apps, { a11yApps: [{ pid: 11, name: 'a', children: 1 }, { pid: 99, name: 'other' }] });
  ok(rows.length === 2 && rows[0].handle === 'da-1' && rows[1].handle === 'da-3' && verdictOf(rows.every((r) => r.origin === 'vibespace')), 'rows = the LIVE keeper records, handle = the record id, every row origin:vibespace (D27 (a))');
  ok(gateOf(rows[0].a11y) && rows[0].a11y.pid === 11 && rows[1].a11y === null && rows[1].appId === 'gedit', 'the a11y presence is matched by pid; a launching app without a tree says so');
  const viaSession = WT.targetRows(apps, { a11yApps: [{ pid: 555, name: 'child' }], sessionPids: (rec) => [...Object.values(rec.pids), 555] });
  ok(gateOf(viaSession[0].a11y) && viaSession[0].a11y.pid === 555, 'the session census (a launcher whose work is in a child) is what the tree is matched against');
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('§2 the bounded subprocess (fake helpers driven by node as the "interpreter")');
{
  const fake = (name, body) => { const p = path.join(dir, name); fs.writeFileSync(p, body); return p; };
  const pidFile = path.join(dir, 'hung.pid');
  const hung = fake('hung.js', `require('fs').writeFileSync(${JSON.stringify(pidFile)}, String(process.pid)); setInterval(() => {}, 1000);`);
  const t0 = Date.now();
  const r = await WT.runHelper({ op: 'snapshot' }, { python: process.execPath, helper: hung, wallMs: 1200 });
  const dt = Date.now() - t0;
  ok(!r.ok && r.code === 'helper_timeout' && dt >= 1100 && dt < 4000 && r.ms >= 1100, `a helper that never answers is killed at the wall (${dt} ms) and answers helper_timeout with the elapsed ms`, r);
  const hp = Number(fs.readFileSync(pidFile, 'utf8'));
  await sleep(100);
  let alive = true; try { process.kill(hp, 0); } catch { alive = false; }
  ok(!alive, 'the hung child is DEAD after the refusal (SIGKILL, not a dangling traversal)');
  const garbage = fake('garbage.js', `process.stdout.write('this is not json\\n'); process.stderr.write('boom\\n');`);
  const g = await WT.runHelper({ op: 'probe' }, { python: process.execPath, helper: garbage, wallMs: 3000 });
  ok(!g.ok && g.code === 'helper_error' && gateOf(/nothing parseable/.test(g.why)) && verdictOf(/boom/.test(g.why)), 'garbage on stdout ⇒ helper_error carrying the stderr tail', g);
  const unavailable = fake('unavail.js', `process.stdout.write(JSON.stringify({ok:false, code:'a11y_unavailable', why:'no gi'}) + '\\n'); process.exit(3);`);
  const u = await WT.runHelper({ op: 'probe' }, { python: process.execPath, helper: unavailable, wallMs: 3000 });
  ok(!u.ok && u.code === 'a11y_unavailable' && u.why === 'no gi', 'the helper\'s own typed refusal (exit 3) passes through');
  const unknown = fake('unknown.js', `process.stdout.write(JSON.stringify({ok:false, code:'something_new', why:'x'}) + '\\n');`);
  const k = await WT.runHelper({ op: 'probe' }, { python: process.execPath, helper: unknown, wallMs: 3000 });
  ok(!k.ok && k.code === 'helper_error' && k.helperCode === 'something_new', 'a code outside the closed set is mapped to helper_error (with the original beside it) — routes never see an unknown code');
  const echo = fake('echo.js', `let s=''; process.stdin.on('data', d => s += d).on('end', () => process.stdout.write(JSON.stringify({ok:true, got: JSON.parse(s)}) + '\\n'));`);
  const e = await WT.runHelper({ op: 'snapshot', pids: [1, 2], budget: 5 }, { python: process.execPath, helper: echo, wallMs: 3000 });
  ok(gateOf(e.ok) && e.got.op === 'snapshot' && e.got.pids.join() === '1,2' && e.got.budget === 5 && typeof e.wallMs === 'number', 'the request reaches the helper on stdin as one JSON object; the reply carries the wall time');
  const m = await WT.runHelper({ op: 'probe' }, { python: '/nonexistent/python3', helper: echo, wallMs: 3000 });
  ok(!m.ok && m.code === 'python3_missing' && verdictOf(/python3-gi/.test(m.why)), 'a missing interpreter ⇒ python3_missing naming the packages');
  const h = await WT.runHelper({ op: 'probe' }, { python: process.execPath, helper: path.join(dir, 'nope.py'), wallMs: 3000 });
  ok(!h.ok && h.code === 'helper_missing', 'a missing helper file ⇒ helper_missing');
  ok(gateOf(fs.existsSync(WT.HELPER_PATH)) && gateOf(/Atspi\.set_timeout/.test(fs.readFileSync(WT.HELPER_PATH, 'utf8'))) && verdictOf(/budget/.test(fs.readFileSync(WT.HELPER_PATH, 'utf8'))), 'the shipped helper sets libatspi\'s per-call timeout and walks under a node budget (grep pin)');
  ok(WT.TRAVERSAL_LIMITS.WALL_MS > WT.TRAVERSAL_LIMITS.CALL_TIMEOUT_MS && WT.TRAVERSAL_LIMITS.SNAPSHOT_MAX_BUDGET >= WT.TRAVERSAL_LIMITS.NODE_BUDGET, 'the wall outlives one call; the ceiling is above the default budget');
  // MIRROR RED ON 2.369.181 (a) — a remembered YES belongs to the ENVIRONMENT it was asked in: the memo was keyed 'a11y'
  // alone, so once this box's real bus answered, a caller asking from the runner's shape (§4r) heard that YES
  {
    const busHelper = fake('bus-gated.js', `process.stdout.write(JSON.stringify(process.env.DBUS_SESSION_BUS_ADDRESS ? { ok: true, apps: 1 } : { ok: false, code: 'a11y_unavailable', why: 'no bus (constructed)' }) + '\\n');`);
    const withBus = { PATH: path.join(dir, 'no-bin'), DBUS_SESSION_BUS_ADDRESS: 'unix:path=/nonexistent/vs-bus' }, noBus = { PATH: path.join(dir, 'no-bin') };
    const probeBoth = async (W) => { W.resetProbeMemo(); const y = await W.probeA11y({ env: withBus, python: process.execPath, helper: busHelper }); const n = await W.probeA11y({ env: noBus, python: process.execPath, helper: busHelper }); W.resetProbeMemo(); return { y, n }; };
    const { y, n } = await probeBoth(WT);
    ok(gateOf(y.ok) && !n.ok && n.code === 'a11y_unavailable', `a YES remembered in one environment is never the answer in another (with a bus: ${y.ok ? 'YES' : y.code}, then without one: ${n.ok ? 'YES (the memo)' : n.code})`);
    const srcW = fs.readFileSync(require.resolve('../src/window-targets.js'), 'utf8');
    const flat = srcW.replace(/const key = `a11y[^\n]*;/, "const key = 'a11y';");
    ok(flat !== srcW, 'control: the patch applies (the pre-fix memo key — no environment in it)');
    const c = await probeBoth(require(MUTW.write('src/window-targets.js', flat, 'flatmemo')));
    ok(gateOf(c.y.ok) && c.n.ok === true, `NEGATIVE CONTROL: the memo keyed by nothing hands the bus-less caller the other environment's YES (${c.n.ok ? 'YES' : c.n.code}) — the leg above is what catches it`);
  }
  // MIRROR RED ON 2.369.181 (b) — THE CENSUS of "this machine cannot read a tree": every refusal runHelper itself answers
  // (interpreter, helper file, wall, garbage) + the helper's own import refusal (no gi binding) must be in
  // TREE_UNREACHABLE — an auto share folds exactly that set into mode_pixels; a new failure road outside it would leak
  // its machine-specific code through the snapshot again
  {
    const srcW = fs.readFileSync(require.resolve('../src/window-targets.js'), 'utf8');
    const at = srcW.indexOf('function runHelper(');
    const body = srcW.slice(at, srcW.indexOf('\n}\n', at));
    const fromRunner = [...new Set([...body.matchAll(/refuse\('([a-z0-9_-]+)'/g)].map((m) => m[1]))];
    const pySrc = fs.readFileSync(WT.HELPER_PATH, 'utf8');
    const imp = pySrc.slice(pySrc.indexOf('    import gi'), pySrc.indexOf('sys.exit(3)'));
    const fromImport = [...imp.matchAll(/"code": "([a-z0-9_-]+)"/g)].map((m) => m[1]);
    console.log(`    runHelper's own refusals (grep-derived): ${fromRunner.join(', ')}; the helper's import refusal: ${fromImport.join(', ')}; TREE_UNREACHABLE = ${WT.TREE_UNREACHABLE.join(', ')}`);
    ok(fromRunner.length >= 4 && fromImport.length === 1 && verdictOf([...fromRunner, ...fromImport].every((c) => WT.TREE_UNREACHABLE.includes(c))), 'every way the helper can fail to REACH a tree is in TREE_UNREACHABLE (the census found them — a census that finds none judges nothing)');
    ok(gateOf(WT.TREE_UNREACHABLE.every((c) => WT.REFUSALS.includes(c))) && !WT.TREE_UNREACHABLE.includes('bad-request') && !WT.TREE_UNREACHABLE.includes('ref_stale'), 'TREE_UNREACHABLE ⊆ the closed refusal set, and a caller\'s error (bad-request) or a stale ref is never read as "no tree here"');
  }
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('§2b the cancellable injection (lane E verify r2, L5): killed by ITS handle, then what it held released');
{
  // L5's budget: a max-length type must be able to FINISH inside its own timeout (the old 4000 × 12 ms against a fixed
  // 20 s never could — killed after ~1,600 characters); the timeout scales with the text, twice the nominal rate
  const typeBudgetOk = (W) => W.TYPE_MAX * W.TYPE_DELAY_MS * 2 <= W.typeTimeoutMs(W.TYPE_MAX) && W.TYPE_MAX * 12.5 < W.typeTimeoutMs(W.TYPE_MAX);
  ok(WT.TYPE_MAX === 1500 && verdictOf(typeBudgetOk(WT)), `TYPE_MAX × delay ≤ the timeout: ${WT.TYPE_MAX} × ${WT.TYPE_DELAY_MS} ms (measured 12.5 ms a character) fits typeTimeoutMs = ${WT.typeTimeoutMs(WT.TYPE_MAX)} ms with a 2× margin`);
  ok(verdictOf(/const tmo = Number\(timeout\) > 0 \? Number\(timeout\) : typeTimeoutMs\(s\.length\)/.test(fs.readFileSync(require.resolve('../src/window-targets.js'), 'utf8'))), 'injectType\'s default timeout IS typeTimeoutMs(text length) (source pin)');
  const tooLong = await WT.injectType({ bins: { xdotool: '/bin/true' }, xenv: {}, text: 'x'.repeat(WT.TYPE_MAX + 1) });
  ok(tooLong.code === 'bad-request' && gateOf(/at most 1500 characters/.test(tooLong.why)) && verdictOf(/split/.test(tooLong.why)), 'a longer text is refused by name, telling the agent to split it');
  const srcW = fs.readFileSync(require.resolve('../src/window-targets.js'), 'utf8');
  const oldBudget = srcW.replace('const TYPE_MAX = 1500;', 'const TYPE_MAX = 4000;').replace('const typeTimeoutMs = (n) => 5000 + 2 * TYPE_DELAY_MS * Math.max(0, Number(n) || 0);', 'const typeTimeoutMs = () => 20000;');
  ok(oldBudget !== srcW && !typeBudgetOk(MUTW.load('src/window-targets.js', oldBudget, 'oldbudget')), 'control: the pre-r2 pair (4000 characters, a fixed 20 s) FAILS the budget pin');
  // a fake xdotool: an injection (type / key / click) sleeps like a long one; the release fallback (keyup / mouseup) is recorded
  const log = path.join(dir, 'xdo-cancel.log');
  const fake = path.join(dir, 'xdo-cancel.sh');
  fs.writeFileSync(fake, `#!/bin/sh\necho "$$ $*" >> ${JSON.stringify(log)}\ncase " $* " in *" keyup "*|*" mouseup "*) exit 0;; esac\nexec sleep 5\n`);
  fs.chmodSync(fake, 0o755);
  // a DECOY with the same program name, running the same way — a kill by NAME would take it too
  const decoy = spawn(fake, ['type', '--', 'decoy'], { stdio: 'ignore' }); children.add(decoy);
  await sleep(100);
  const xenv0 = { PATH: process.env.PATH }; // no DISPLAY: the XTEST release cannot open one ⇒ the xdotool fallback runs (recorded)
  const ac = new AbortController();
  setTimeout(() => ac.abort('takeover (test)'), 150);
  const t0 = Date.now();
  const r = await WT.injectType({ bins: { xdotool: fake }, xenv: xenv0, text: 'hello World\n', signal: ac.signal });
  const ms = Date.now() - t0;
  const lines = fs.readFileSync(log, 'utf8').trim().split('\n');
  const typeLine = lines.find((l) => / type --clearmodifiers /.test(l));
  const typePid = typeLine ? Number(typeLine.split(' ')[0]) : 0;
  let typeAlive = true; try { process.kill(typePid, 0); } catch { typeAlive = false; }
  let decoyAlive = true; try { process.kill(decoy.pid, 0); } catch { decoyAlive = false; }
  ok(!r.ok && r.code === 'inject_failed' && r.cancelled === true && r.partial === true && ms < 1500, `an aborted type answers at once (${ms} ms, not the child's 5 s): inject_failed {cancelled, partial}`, r);
  ok(typePid > 0 && !typeAlive && verdictOf(decoyAlive), `the cancel killed THE child the lease owned (pid ${typePid} gone) and nothing else — the same-named decoy (pid ${decoy.pid}) still runs`);
  const keyup = lines.find((l) => / keyup /.test(l)) || '';
  ok(gateOf(r.released) && r.released.via === 'xdotool' && gateOf(/\bU0068\b/.test(keyup)) && gateOf(/\bU0057\b/.test(keyup)) && gateOf(/\bReturn\b/.test(keyup)) && verdictOf(/\bShift_L\b/.test(keyup)), `…then the release pass: no display for XTEST here, so \`xdotool keyup\` of every key the text could hold (${keyup.split(' ').slice(2, 9).join(' ')} …)`);
  endOwn(decoy, 'the decoy');
  // the TIMEOUT kill releases too (the old fixed timeout killed a long type mid-text and left the key held)
  fs.writeFileSync(log, '');
  const k = await WT.injectKey({ bins: { xdotool: fake }, xenv: xenv0, chord: WT.parseChord('ctrl+s'), timeout: 200 });
  const kl = fs.readFileSync(log, 'utf8');
  ok(k.code === 'inject_failed' && gateOf(/did not finish within 200 ms/.test(k.why)) && !k.cancelled && gateOf(k.released) && verdictOf(/keyup Control_L Control_R s/.test(kl)), 'a chord killed by its TIMEOUT releases ctrl and s (the keys a kill mid-chord leaves down)', { k, kl });
  fs.writeFileSync(log, '');
  const ac2 = new AbortController(); setTimeout(() => ac2.abort('revoke (test)'), 100);
  const c = await WT.injectClick({ bins: { xdotool: fake }, xenv: xenv0, x: 1, y: 1, button: 3, signal: ac2.signal });
  ok(gateOf(c.cancelled) && verdictOf(/mouseup 3/.test(fs.readFileSync(log, 'utf8'))), 'a cancelled click releases its button (mouseup 3)');
  ok(!/\bpkill\b|\bkillall\b|process\.kill\(-/.test(srcW), 'window-targets.js never kills by name or by group (grep pin: no pkill / killall / negative-pid kill)');
  // LANE E VERIFY R3 (F3): xdotool decodes a typed text through the LOCALE — measured: with no UTF-8 locale it refuses
  // "Invalid multi-byte sequence encountered", and a mixed text LANDED its ASCII part first, then failed. So a text
  // holding a non-ASCII character runs under desktop-display.js's UTF-8 rule (LC_ALL=C.UTF-8, xwininfo's since
  // 2026-09-22) when `locale charmap` says that locale loads, else the env's own UTF-8 locale; when neither loads the
  // type is refused BY NAME before anything is typed. (The real-display leg is §3's; these run without a display.)
  {
    const xlog = path.join(dir, 'xdo-locale.log');
    const recXdo = path.join(dir, 'xdo-locale.sh');
    fs.writeFileSync(recXdo, `#!/bin/sh\necho "LC_ALL=$LC_ALL LANG=$LANG $*" >> ${JSON.stringify(xlog)}\n`); fs.chmodSync(recXdo, 0o755);
    const mkLocale = (name, body) => { const f = path.join(dir, `locale-${name}.sh`); fs.writeFileSync(f, `#!/bin/sh\n${body}\n`); fs.chmodSync(f, 0o755); return f; };
    const noUtf8 = mkLocale('none', 'echo "locale: Cannot set LC_CTYPE to default locale: No such file or directory" >&2\necho ANSI_X3.4-1968');
    const cUtf8 = mkLocale('c', 'case "$LC_ALL" in C.UTF-8) echo UTF-8;; *) echo ANSI_X3.4-1968;; esac');
    const enOnly = mkLocale('en', 'case "${LC_ALL:-$LANG}" in en_US.UTF-8) echo UTF-8;; *) echo ANSI_X3.4-1968;; esac');
    const bare = { PATH: process.env.PATH }; // a fleet pod's env: no LANG, no LC_*
    fs.writeFileSync(xlog, '');
    const refusedU = await WT.injectType({ bins: { xdotool: recXdo, locale: noUtf8 }, xenv: bare, text: 'ab中文' });
    ok(refusedU.code === 'no_utf8_locale' && gateOf(refusedU.why.includes('"中"')) && gateOf(/U\+4E2D/.test(refusedU.why)) && gateOf(/character 3\b/.test(refusedU.why)) && gateOf(/nothing was typed/.test(refusedU.why)) && fs.readFileSync(xlog, 'utf8') === '', `r3 F3: no UTF-8 locale loads ⇒ \`type "ab中文"\` is refused no_utf8_locale naming the first non-ASCII character BEFORE anything is typed — not even "ab" (${refusedU.code}: ${String(refusedU.why).slice(0, 140)})`);
    ok(verdictOf(WT.REFUSALS.includes('no_utf8_locale')), 'r3 F3: no_utf8_locale is a closed refusal code (the route census gives it a status)');
    fs.writeFileSync(xlog, '');
    const asciiU = await WT.injectType({ bins: { xdotool: recXdo, locale: noUtf8 }, xenv: bare, text: 'plain ASCII\n' });
    ok(asciiU.ok === true && verdictOf(/^LC_ALL= LANG= /.test(fs.readFileSync(xlog, 'utf8'))), 'r3 F3: an ASCII text is never refused and its env is untouched (C carries ASCII)');
    fs.writeFileSync(xlog, '');
    const cU = await WT.injectType({ bins: { xdotool: recXdo, locale: cUtf8 }, xenv: bare, text: 'ab中文' });
    ok(cU.ok === true && verdictOf(/^LC_ALL=C\.UTF-8 LANG= /.test(fs.readFileSync(xlog, 'utf8'))), `r3 F3: with no locale in the env, the text runs under LC_ALL=C.UTF-8 (xwininfo's rule) (${fs.readFileSync(xlog, 'utf8').trim().slice(0, 60)})`);
    fs.writeFileSync(xlog, '');
    const enU = await WT.injectType({ bins: { xdotool: recXdo, locale: enOnly }, xenv: { ...bare, LANG: 'en_US.UTF-8' }, text: 'é' });
    ok(enU.ok === true && verdictOf(/^LC_ALL= LANG=en_US\.UTF-8 /.test(fs.readFileSync(xlog, 'utf8'))), 'r3 F3: a machine without C.UTF-8 but with the env\'s own UTF-8 locale types under that one');
    fs.writeFileSync(xlog, '');
    const enNo = await WT.injectType({ bins: { xdotool: recXdo, locale: enOnly }, xenv: bare, text: 'é' });
    ok(enNo.code === 'no_utf8_locale' && gateOf(/"é" \(U\+00E9, character 1\)/.test(enNo.why)) && fs.readFileSync(xlog, 'utf8') === '', 'r3 F3: …the same machine with no locale in the env refuses by name (Latin-1 is non-ASCII too), nothing typed');
  }
  // B-f18a (2026-10-03, lane E verify r4 O1–O4, the injection leftovers): ① an injection killed by a signal nobody here
  // sent releases what it held (it skipped the release: `err.killed` is node's own kill only); ② a machine without
  // C.UTF-8 whose env names no locale types under a UTF-8 locale `locale -a` lists; ③ a failed type quotes only
  // xdotool's own known stderr lines (a tracing wrapper echoed the TEXT into the refusal); ④ a hanging `locale` is asked
  // once per verdict, and the NO is remembered. Each leg has a patched copy of the pre-fix code as its control.
  {
    const fx = (name, body) => { const f = path.join(dir, `f18a-${name}.sh`); fs.writeFileSync(f, `#!/bin/sh\n${body}\n`); fs.chmodSync(f, 0o755); return f; };
    const srcWf = fs.readFileSync(require.resolve('../src/window-targets.js'), 'utf8');
    const srcDf = fs.readFileSync(require.resolve('../src/desktop-display.js'), 'utf8');
    // ① killed from OUTSIDE (SIGTERM to the injection's own pid) mid-type
    const klog = path.join(dir, 'f18a-kill.log'), kborn = path.join(dir, 'f18a-kill.born');   // B-a2fc (主开发 r16009): the fake writes its own birth before its line
    const kxdo = fx('kill-xdo', `${shBirth(JSON.stringify(kborn))}\necho "$$ $*" >> ${JSON.stringify(klog)}\ncase " $* " in *" keyup "*|*" mouseup "*) exit 0;; esac\nexec sleep 5`);
    const killOutside = async (M) => {
      fs.writeFileSync(klog, ''); fs.writeFileSync(kborn, '');
      const p = M.injectType({ bins: { xdotool: kxdo }, xenv: { PATH: process.env.PATH }, text: 'hello World' });
      let pid = 0;
      for (let i = 0; i < 100 && !pid; i++) { await sleep(20); pid = Number((fs.readFileSync(klog, 'utf8').split('\n').find((l) => / type /.test(l)) || '0').split(' ')[0]); }
      if (pid) endKnown(birthsIn(kborn).find((x) => x.pid === pid) || { pid, starttime: null }, 'the injection\'s own program', 'SIGTERM');
      const r = await p;
      return { r, pid, keyup: fs.readFileSync(klog, 'utf8').split('\n').find((l) => / keyup /.test(l)) || '' };
    };
    const o1 = await killOutside(WT);
    ok(o1.pid > 0 && o1.r.code === 'inject_failed' && o1.r.partial === true && !o1.r.cancelled && gateOf(/killed part-way by SIGTERM \(not by VibeSpace\)/.test(o1.r.why)) && gateOf(o1.r.released) && o1.r.released.via === 'xdotool' && gateOf(/\bU0068\b/.test(o1.keyup)) && gateOf(/\bU0057\b/.test(o1.keyup)) && verdictOf(/\bShift_L\b/.test(o1.keyup)), `B-f18a ①: a type killed from OUTSIDE (SIGTERM to pid ${o1.pid}) runs the release pass — keyup of every key the text could hold — and says who killed it (${o1.r.why})`);
    const noOutside = srcWf.replace('killed: cancelled || !!(err && err.killed) || outside, outside,', 'killed: cancelled || !!(err && err.killed), outside,');
    ok(noOutside !== srcWf, 'B-f18a ① control: the patch applies (`killed` = cancelled || err.killed, the pre-fix rule)');
    const c1 = await killOutside(MUTW.load('src/window-targets.js', noOutside, 'f18a-nooutside'));
    ok(c1.pid > 0 && !c1.r.released && c1.keyup === '', `B-f18a ① CONTROL: the pre-fix rule answers a plain failure and releases NOTHING (${String(c1.r.why).slice(0, 90)})`);
    // ② `locale -a`: no C.UTF-8, no locale in the env, en_US.utf8 generated (de_DE.utf8 too — en_US is asked first)
    const llog = path.join(dir, 'f18a-locale.log');
    const locA = fx('locale-a', `echo "$1 LC_ALL=$LC_ALL" >> ${JSON.stringify(llog)}\nif [ "$1" = "-a" ]; then printf 'C\\nC.utf8\\nPOSIX\\nde_DE.utf8\\nen_US.utf8\\n'; exit 0; fi\ncase "$LC_ALL" in en_US.utf8|de_DE.utf8) echo UTF-8;; *) echo ANSI_X3.4-1968;; esac`);
    const locNone = fx('locale-a-none', `if [ "$1" = "-a" ]; then printf 'C\\nPOSIX\\n'; exit 0; fi\necho ANSI_X3.4-1968`);
    const xrec = path.join(dir, 'f18a-xdo-env.log');
    const xdoRec = fx('xdo-rec', `echo "LC_ALL=$LC_ALL $1" >> ${JSON.stringify(xrec)}`);
    fs.writeFileSync(llog, ''); fs.writeFileSync(xrec, '');
    const t2 = await WT.injectType({ bins: { xdotool: xdoRec, locale: locA }, xenv: { PATH: process.env.PATH }, text: 'é中' });
    const asked = fs.readFileSync(llog, 'utf8').trim().split('\n');
    ok(t2.ok === true && gateOf(/^LC_ALL=en_US\.utf8 type/.test(fs.readFileSync(xrec, 'utf8'))) && gateOf(asked.includes('-a LC_ALL=')) && !asked.some((l) => /de_DE/.test(l)), `B-f18a ②: no C.UTF-8 and an env naming no locale ⇒ the text is typed under the UTF-8 locale \`locale -a\` lists (en_US first; asked: ${asked.join(' | ')})`);
    const n2 = await D.utf8LocaleEnv({ PATH: process.env.PATH }, { bins: { locale: locNone } });
    ok(!n2.ok && verdictOf(/locale -a. lists no other UTF-8 locale/.test(n2.why)), `B-f18a ②: a machine whose \`locale -a\` lists no UTF-8 locale is still refused, and says so (${n2.why})`);
    const noLocaleA = srcDf.replace('  const listed = await utf8LocalesOf(tool, base, { now });', '  const listed = { names: [], hung: false }; // CONTROL');
    ok(noLocaleA !== srcDf, 'B-f18a ② control: the patch applies (no `locale -a` tier)');
    const c2 = await MUTW.load('src/desktop-display.js', noLocaleA, 'f18a-nolocalea').utf8LocaleEnv({ PATH: process.env.PATH }, { bins: { locale: locA } });
    ok(!c2.ok, `B-f18a ② CONTROL: without the tier the same machine is refused (tried ${c2.tried && c2.tried.join(', ')})`);
    // ③ an xdotool whose stderr echoes its argv (a tracing wrapper), then xdotool's own line
    const echoXdo = fx('xdo-echo', 'echo "+ xdotool $*" >&2\necho "Invalid multi-byte sequence encountered" >&2\necho "xdo_enter_text_window reported an error" >&2\nexit 1');
    const secret = 'my secret passphrase 42';
    const t3 = await WT.injectType({ bins: { xdotool: echoXdo }, xenv: { PATH: process.env.PATH }, text: secret });
    ok(t3.code === 'inject_failed' && !t3.why.includes('secret') && verdictOf(/Invalid multi-byte sequence encountered; xdo_enter_text_window reported an error; 1 other line withheld/.test(t3.why)), `B-f18a ③: a failed type quotes only xdotool's known lines and counts the rest — the echoed text never reaches the refusal (${t3.why})`);
    ok(WT.xdoStderr("Error: Can't open display: (null)\nFailed creating new xdo instance") === "Error: Can't open display: (null); Failed creating new xdo instance" && WT.xdoStderr("Error: Can't open display: hunter2") === '1 other line withheld' && WT.xdoStderr('') === 'no message', 'B-f18a ③: the closed set — the measured no-display lines pass, a display "name" carrying anything else is withheld');
    const oldQuote = srcWf.replace('${xdoStderr(r.stderr).slice(0, 200)}', "${([...new Set(String(r.stderr || '').split('\\n').map((l) => l.trim()).filter(Boolean))].join('; ') || 'no message').slice(0, 200)}");
    ok(oldQuote !== srcWf, 'B-f18a ③ control: the patch applies (stderr quoted raw)');
    const c3 = await MUTW.load('src/window-targets.js', oldQuote, 'f18a-rawstderr').injectType({ bins: { xdotool: echoXdo }, xenv: { PATH: process.env.PATH }, text: secret });
    ok(verdictOf(c3.why.includes(secret)), `B-f18a ③ CONTROL: the raw quote hands the typed text back in the refusal (${String(c3.why).slice(0, 110)})`);
    // ④ a `locale` that hangs — TIME-SCALED copies (LOCALE_PROBE_MS 3000 → 250, nothing else changed) so the leg costs < 1 s
    const scaled = srcDf.replace('const LOCALE_PROBE_MS = 3000;', 'const LOCALE_PROBE_MS = 250;');
    ok(scaled !== srcDf && scaled.replace('const LOCALE_PROBE_MS = 250;', 'const LOCALE_PROBE_MS = 3000;') === srcDf, 'B-f18a ④: the scaled copy differs from the shipped file in the probe limit only');
    const hangLog = path.join(dir, 'f18a-hang.log');
    const hangLoc = fx('locale-hang', `echo "$1" >> ${JSON.stringify(hangLog)}\nexec sleep 30`);
    const hangRun = async (Dm) => {
      fs.writeFileSync(hangLog, '');
      const t0 = Date.now(); const v1 = await Dm.utf8LocaleEnv({ PATH: process.env.PATH, LANG: 'en_US.UTF-8' }, { bins: { locale: hangLoc } }); const ms1 = Date.now() - t0;
      const n1 = fs.readFileSync(hangLog, 'utf8').trim().split('\n').filter(Boolean).length;
      const t1 = Date.now(); const v2 = await Dm.utf8LocaleEnv({ PATH: process.env.PATH, LANG: 'en_US.UTF-8' }, { bins: { locale: hangLoc } }); const ms2 = Date.now() - t1;
      const n2b = fs.readFileSync(hangLog, 'utf8').trim().split('\n').filter(Boolean).length - n1;
      return { v1, v2, ms1, ms2, n1, n2: n2b };
    };
    const o4 = await hangRun(MUTW.load('src/desktop-display.js', scaled, 'f18a-scaled'));
    ok(!o4.v1.ok && gateOf(/did not answer within 250 ms/.test(o4.v1.why)) && o4.n1 === 1 && o4.n2 === 0 && o4.ms2 < 100, `B-f18a ④: a hanging \`locale\` is asked ONCE (${o4.n1} call, ${o4.ms1} ms) and the NO is remembered (next verdict: ${o4.n2} calls, ${o4.ms2} ms) — ${o4.v1.why}`);
    const noStop = scaled.split('if (v.hung) return hung();').join('').replace('  if (listed.hung) return hung();\n', '');
    ok(noStop !== scaled, 'B-f18a ④ control: the patch applies (the walk no longer stops at a hang)');
    const c4 = await hangRun(MUTW.load('src/desktop-display.js', noStop, 'f18a-nostop'));
    ok(c4.n1 >= 3 && c4.ms1 >= 3 * 250, `B-f18a ④ CONTROL: without the stop every candidate waits out the limit (${c4.n1} calls, ${c4.ms1} ms — 3 s each unscaled)`);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('§3 REAL: this box\'s Xvfb + the GTK fixture through the real helper');
// r3097 (lane bl-machines-a; 主开发 r2305: a suite never uses the machine's session bus, it brings its own): these legs read the
// tree on the MACHINE's session bus, and wherever a run has none (the box, the first machine's desktop runs) they skipped «the
// accessibility bus did not answer». THE SUITE'S OWN BUSES, in its own 0700 runtime folder: a private session bus (dbus-daemon over
// a config of the product's own shape: src/desktop-apps.js portalPlan, one socket in the folder, EXTERNAL auth, ONE servicedir)
// whose ONE service is the a11y row of the product's PORTAL_SERVICES (org.a11y.Bus → at-spi-bus-launcher, found as the product
// finds it: D.portalBins over its A11Y_BINS), started by the product's own D.startPortalBus (its dirs 0700, its files 0600, resolved
// once the socket listens). The first ask activates the launcher, which starts the accessibility bus (its socket under the same
// folder) and registryd. The machine's bus, runtime folder and display names are never carried. A program missing: a SKIP that
// NAMES it.
const DAPPS = require('../src/desktop-apps.js');
const MACHINE_SESSION = Object.freeze(['DBUS_SESSION_BUS_ADDRESS', 'AT_SPI_BUS_ADDRESS', 'XDG_RUNTIME_DIR', 'DISPLAY', 'XAUTHORITY', 'WAYLAND_DISPLAY']);
const base = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !MACHINE_SESSION.includes(k))), WAYLAND_DISPLAY: D.NO_WAYLAND_DISPLAY };   // never delete WAYLAND_DISPLAY: unset means wayland-0, the machine's own screen
const busRT = path.join(dir, 'xrt');
fs.mkdirSync(busRT, { recursive: true, mode: 0o700 }); fs.chmodSync(busRT, 0o700);
base.XDG_RUNTIME_DIR = busRT;
/** the skip's words for what is missing: each program BY NAME */
const busMissingWhy = (missing) => `${missing.join(', ')} not found on this machine (${missing.map((n) => (n === 'dbus-daemon' ? 'dbus' : 'at-spi2-core')).filter((v, i, a) => a.indexOf(v) === i).join(', ')}) — the suite's own ${missing.includes('dbus-daemon') ? 'session bus' : 'accessibility bus'} cannot start`;
const busBins = { 'dbus-daemon': D.binOnPath('dbus-daemon', { env: process.env }), ...D.portalBins({ env: process.env, names: DAPPS.A11Y_BINS }) };
const busMissing = Object.entries(busBins).filter(([, p]) => !p).map(([n]) => n);
const ownBus = await (async () => {
  if (busMissing.length) return { ok: false, why: busMissingWhy(busMissing) };
  const root = path.join(busRT, 'bus.d'), sock = path.join(busRT, 'bus'), address = `unix:path=${sock}`;
  if (sock.length > 107) return { ok: false, why: `the suite's bus socket path is ${sock.length} bytes (over 107)` };
  const row = DAPPS.PORTAL_SERVICES.find(([name]) => name === 'org.a11y.Bus');
  if (!row) return { ok: false, why: 'the product names no org.a11y.Bus service (src/desktop-apps.js PORTAL_SERVICES)' };
  const xml = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const conf = ['<!DOCTYPE busconfig PUBLIC "-//freedesktop//DTD D-Bus Bus Configuration 1.0//EN" "http://www.freedesktop.org/standards/dbus/1.0/busconfig.dtd">',
    '<busconfig>', '  <type>session</type>', '  <keep_umask/>', `  <listen>${xml(address)}</listen>`, '  <auth>EXTERNAL</auth>', `  <servicedir>${xml(root)}/services</servicedir>`,
    '  <policy context="default"><allow send_destination="*" eavesdrop="true"/><allow eavesdrop="true"/><allow own="*"/></policy>', '</busconfig>', ''].join('\n');
  const plan = { ok: true, address, busArgv: [busBins['dbus-daemon'], '--nofork', `--config-file=${root}/bus.conf`], dirs: [root, `${root}/services`],
    files: [{ file: `${root}/bus.conf`, text: conf }, { file: `${root}/services/${row[0]}.service`, text: `[D-BUS Service]\nName=${row[0]}\nExec=${busBins[row[1]]}\n` }],
    env: { DBUS_SESSION_BUS_ADDRESS: address, XDG_RUNTIME_DIR: busRT } };
  try { const child = await D.startPortalBus({ plan, env: base }); children.add(child); return { ok: true, address, pid: child.pid }; }
  catch (e) { return { ok: false, why: `the suite's own session bus did not start: ${(e && e.message) || e}` }; }
})();
if (ownBus.ok) base.DBUS_SESSION_BUS_ADDRESS = ownBus.address;
ok(gateOf(busMissingWhy(['at-spi-bus-launcher']).startsWith('at-spi-bus-launcher not found on this machine (at-spi2-core)')) && verdictOf(busMissingWhy(['dbus-daemon']).includes('session bus')), 'r3097: a machine without an accessibility program skips NAMING it (never a silent count)');
console.log(`  the suite's own buses: ${ownBus.ok ? `session bus ${ownBus.address} (pid ${ownBus.pid})` : ownBus.why}; runtime folder ${busRT} (${(fs.statSync(busRT).mode & 0o777).toString(8)})`);
const py = await run('python3', ['-c', "import gi; gi.require_version('Atspi','2.0'); gi.require_version('Gtk','3.0'); from gi.repository import Atspi, Gtk; print('ok')"], base, 20000);
const xvfbBin = D.binOnPath('Xvfb', { env: base });
const a11y = py.err || !ownBus.ok ? null : await WT.probeA11y({ env: base, wallMs: 10000 });
let real = null; // { pid, xenv, display, snapshot, refs, bins }
// mirror red on 2.369.181: WHAT is missing when §3 cannot build its fixture is carried to every later SKIP that needs it
// (§4's tree legs, §5's pixel road) — a skip names the missing capability, never just "needs §3"
let realMissing = 'the fixture never came up (see §3 above)';
const skip3 = (why) => { realMissing = why; skip(why); };
if (py.err) skip3(`python3 gi Atspi/Gtk not importable: ${(py.stderr || py.err.message).trim().split('\n').pop()}`);
else if (!xvfbBin) skip3('Xvfb not on PATH');
else if (!ownBus.ok) skip3(ownBus.why);
else if (!a11y || !a11y.ok) skip3(`the suite's own accessibility bus did not answer (its session bus ${ownBus.address}): ${a11y && a11y.why}`);
else {
  console.log(`  a11y probe: ${a11y.apps} apps on the bus in ${a11y.ms} ms`);
  const a11yAt = await D.a11yBusAddress({ env: base, timeout: 3000 });
  ok(base.DBUS_SESSION_BUS_ADDRESS === ownBus.address && !MACHINE_SESSION.some((k) => k !== 'WAYLAND_DISPLAY' && process.env[k] && base[k] === process.env[k]) && (fs.statSync(busRT).mode & 0o777) === 0o700,
    `r3097: the tree legs run on the suite's OWN buses in its 0700 folder — the session bus ${ownBus.address}, the accessibility bus ${a11yAt || '(dbus-send absent: not asked)'} — never the machine's`);
  // an X server of our own, on a number -displayfd hands us
  const authFile = path.join(dir, 'Xauthority');
  const cookie = D.newCookie();
  D.writeXauthority(authFile, [{ display: '0', cookieHex: cookie }]);
  const xv = spawn(xvfbBin, ['-displayfd', '3', '-screen', '0', '800x600x24', '-nolisten', 'tcp', '-auth', authFile], { stdio: ['ignore', 'ignore', 'ignore', 'pipe'] });
  children.add(xv);
  const display = await new Promise((res) => { let s = ''; xv.stdio[3].on('data', (d) => { s += d; if (/\n/.test(s)) res(':' + s.trim()); }); setTimeout(() => res(null), 10000); });
  if (!display) skip3('Xvfb did not answer -displayfd within 10 s');
  else {
    D.writeXauthority(authFile, [{ display: '0', cookieHex: cookie }, { display, cookieHex: cookie }]);
    const xenv = D.x11Env(base, { display, authFile });
    const app = spawn('python3', [path.join(path.dirname(new URL(import.meta.url).pathname), 'fixtures', 'window-target-app.py')], { env: { ...xenv, VS_WT_TITLE: 'vs window fixture' }, stdio: ['ignore', 'pipe', 'pipe'] });
    children.add(app);
    let appErr = ''; app.stderr.on('data', (d) => { appErr = (appErr + d).slice(-2000); });
    const pid = await new Promise((res) => { let s = ''; app.stdout.on('data', (d) => { s += d; const m = /READY (\d+)/.exec(s); if (m) res(Number(m[1])); }); setTimeout(() => res(null), 15000); });
    if (!pid) skip3(`the GTK fixture did not map within 15 s: ${appErr.trim().split('\n').pop() || 'no stderr'}`);
    else {
      // wait for the app on the a11y bus
      let onBus = false;
      for (let i = 0; i < 40 && !onBus; i++) { const r = await WT.runHelper({ op: 'apps' }, { env: base, wallMs: 8000 }); onBus = !!(r.ok && (r.apps || []).some((a) => a.pid === pid)); if (!onBus) await sleep(250); }
      ok(verdictOf(onBus), `the fixture (pid ${pid}) registered on the suite\'s OWN accessibility bus from OUR display ${display}`);
      const snapRes = await WT.snapshotTarget({ pids: [pid], env: base });
      ok(verdictOf(snapRes.ok), 'snapshotTarget answers', snapRes);
      if (snapRes.ok) {
        const s = snapRes.snapshot; const refs = snapRes.refs;
        const c = s.census;
        console.log(`  census (this desktop, this app): ${c.nodes} nodes in ${s.ms} ms (${s.nodesPerSec} nodes/s) — Action ${c.action}/${c.nodes}, EditableText ${c.editableText}/${c.nodes}, Text ${c.text}/${c.nodes}, buttons with Action ${c.buttonsWithAction}/${c.buttons}; actions ${JSON.stringify(c.actionNames)}; unreadable ${s.unreadable.length}`);
        const byName = (role, name) => [...refs.values()].find((e) => e.role === role && e.name === name);
        const byRole = (role) => [...refs.values()].find((e) => e.role === role);
        const btn = byName('button', 'Count') || byName('push button', 'Count');
        const frame = byRole('frame');
        const fake = byName('label', 'Fake button (no Action)');
        const entry = [...refs.values()].find((e) => e.editable);
        ok(gateOf(frame) && gateOf(frame.bounds) && frame.bounds.w > 0 && verdictOf(/^@e\d+$/.test(frame.ref)), `the frame is a ref with bounds (${frame && frame.ref} ${frame && JSON.stringify(frame.bounds)})`);
        ok(gateOf(btn) && gateOf(btn.actions) && verdictOf(btn.actions.includes('click')), `the Count button declares \`click\` (${btn && btn.ref} ${btn && JSON.stringify(btn.actions)})`);
        ok(gateOf(fake) && (!fake.actions || fake.actions.length === 0) && verdictOf(fake.bounds), 'the label-drawn "button" exports NO Action (the negative-control node)');
        ok(gateOf(entry) && verdictOf(entry.editable), `an editable node exists (${entry && entry.ref} ${entry && entry.role})`);
        ok(c.nodes > 0 && c.action >= 2 && c.editableText >= 1 && s.truncated === false, 'the census counts the interfaces and the walk was not truncated');
        const nodesOf = (snap) => snap.snapshot.nodes;
        const labelText = (snap, prefix) => (nodesOf(snap).find((n) => n.role === 'label' && String(n.name).startsWith(prefix)) || {}).name;
        ok(labelText(snapRes, 'count ') === 'count 0', 'the app states count 0 before any act');
        // click @ref through the tree
        const pick = WT.pickAction(btn.actions);
        const clicked = await WT.actOnNode({ entry: btn, verb: 'do_action', action: pick.index, env: base });
        ok(gateOf(clicked.ok) && clicked.did.action === 'click', `do_action(click) on the Count button answered in ${clicked.ms} ms`, clicked);
        const after = await WT.snapshotTarget({ pids: [pid], env: base });
        ok(gateOf(after.ok) && labelText(after, 'count ') === 'count 1', 'the app\'s OWN tree reports count 1 — the state change is read back from the tree, not from pixels', after.ok && labelText(after, 'count '));
        // the node without Action: the helper refuses, never degrades
        const noact = await WT.actOnNode({ entry: fake, verb: 'do_action', env: base });
        ok(!noact.ok && noact.code === 'node_has_no_action' && verdictOf(/never degraded/.test(noact.why)), 'do_action on the label-drawn button is refused node_has_no_action by the helper itself');
        const still = await WT.snapshotTarget({ pids: [pid], env: base });
        ok(gateOf(still.ok) && labelText(still, 'canvas') === 'canvas none' && labelText(still, 'count ') === 'count 1', 'and nothing was clicked at its coordinates (the canvas witness is untouched)');
        // type through EditableText
        const typed = await WT.actOnNode({ entry: entry, verb: 'insert_text', text: 'hello tree', env: base });
        ok(gateOf(typed.ok) && typed.did.chars === 10, 'insert_text into the entry answered', typed);
        const echoed = await WT.snapshotTarget({ pids: [pid], env: base });
        ok(gateOf(echoed.ok) && labelText(echoed, 'entry ') === "entry 'hello tree'", 'the app echoes the typed text (its own tree)', echoed.ok && labelText(echoed, 'entry '));
        const replaced = await WT.actOnNode({ entry: entry, verb: 'set_text', text: 'x', env: base });
        const echoed2 = await WT.snapshotTarget({ pids: [pid], env: base });
        ok(gateOf(replaced.ok) && gateOf(echoed2.ok) && labelText(echoed2, 'entry ') === "entry 'x'", 'set_text replaces the content');
        const notEditable = await WT.actOnNode({ entry: frame, verb: 'insert_text', text: 'no', env: base });
        ok(!notEditable.ok && notEditable.code === 'node_not_editable', 'type on a non-editable node is refused node_not_editable');
        // a stale ref: the recorded identity no longer matches the node at that path
        const stale = await WT.actOnNode({ entry: { ...btn, name: 'Count (renamed)' }, verb: 'do_action', env: base });
        ok(!stale.ok && stale.code === 'ref_stale' && verdictOf(/new snapshot/.test(stale.why)), 'a ref whose node changed is ref_stale, never acted on');
        const gone = await WT.actOnNode({ entry: { ...btn, pid: 999999 }, verb: 'do_action', env: base });
        ok(!gone.ok && gone.code === 'app_gone', 'a pid no longer on the bus ⇒ app_gone');
        // the budget truncates
        const tiny = await WT.snapshotTarget({ pids: [pid], budget: 3, env: base });
        ok(gateOf(tiny.ok) && tiny.snapshot.nodes.length === 3 && tiny.snapshot.truncated === true, 'a 3-node budget yields 3 nodes and says TRUNCATED');
        ok((await WT.snapshotTarget({ pids: [pid], budget: 999999, env: base })).snapshot.budget === WT.TRAVERSAL_LIMITS.SNAPSHOT_MAX_BUDGET, 'the budget is clamped to the ceiling');
        // the focused node (whatever it is) is answered, never guessed
        const foc = await WT.focusedNode({ pids: [pid], env: base });
        ok(gateOf(foc.ok) && (foc.node === null || typeof foc.node.ref === 'string'), `focusedNode answers (${foc.node ? foc.node.role + ' ' + JSON.stringify(foc.node.name) : 'nothing focused'})`);
        // injection: the probe, then the two verbs — on OUR display, with and without xdotool
        const probe = await WT.probeInputBackends({ env: xenv, ours: true });
        console.log(`  input-backend probe on ${display}: ${probe.rows.map((r) => `${r.backend}=${r.available}${r.wired ? '' : '(unwired)'}${r.why ? ' [' + r.why + ']' : ''}`).join(' · ')}`);
        ok(probe.rows.length === 3 && probe.rows.map((r) => r.backend).join() === 'xtest,portal,uinput', 'the ladder has its three rungs in order');
        const without = await WT.probeInputBackends({ env: xenv, ours: true, bins: { xdotool: null, gdbus: null } });
        ok(without.injection === null && verdictOf(/xdotool not on PATH/.test(without.rows[0].why)), 'without xdotool there is NO wired injection backend (the probe says why)');
        const foreign = await WT.probeInputBackends({ env: xenv, ours: false, bins: { xdotool: '/usr/bin/xdotool', gdbus: null } });
        ok(foreign.injection === null && verdictOf(/D27/.test(foreign.rows[0].why)), 'a display that is not ours gets no injection even with xdotool present (D27 (a))');
        const noInj = WT.verbVerdicts({ a11y, backends: without });
        ok(!noInj.key.ok && !noInj['click-at'].ok && verdictOf(/xdotool not on PATH/.test(noInj.key.why)), 'key and click --at are refused with that probe');
        const inj = await WT.injectKey({ bins: { xdotool: null }, xenv, chord: WT.parseChord('ctrl+s') });
        ok(!inj.ok && inj.code === 'no_injection_backend', 'injectKey without a backend is a typed refusal, not a spawn');
        if (!probe.injection) skip(`xdotool absent — the live injection legs (ctrl+s, canvas point click) cannot run here (probe: ${probe.rows[0].why})`);
        else {
          const centre = { x: frame.bounds.x + frame.bounds.w / 2, y: frame.bounds.y + 20 };
          const key = await WT.injectKey({ bins: { xdotool: probe.injection.bin }, xenv, chord: WT.parseChord('ctrl+s'), focus: centre });
          ok(gateOf(key.ok) && key.did.chord === 'ctrl+s' && key.did.backend === 'xtest', 'ctrl+s injected through xtest on our display', key);
          let keyLabel = null;
          for (let i = 0; i < 20 && keyLabel !== 'key ctrl+s'; i++) { const k = await WT.snapshotTarget({ pids: [pid], env: base }); keyLabel = k.ok ? labelText(k, 'key ') : null; if (keyLabel !== 'key ctrl+s') await sleep(150); }
          ok(keyLabel === 'key ctrl+s', `the app\'s key witness reads "key ctrl+s" (got ${JSON.stringify(keyLabel)})`);
          const canvas = [...refs.values()].find((e) => e.role === 'drawing area') || null;
          const cb = canvas && canvas.bounds;
          if (!cb) skip(`the canvas is not a node with bounds in this GTK\'s tree (roles: ${[...new Set([...refs.values()].map((e) => e.role))].join(', ')}) — the point-click leg uses the canvas label\'s neighbourhood`);
          const target = cb ? { x: cb.x + cb.w / 2, y: cb.y + cb.h / 2 } : null;
          if (target) {
            const clickAt = await WT.injectClick({ bins: { xdotool: probe.injection.bin }, xenv, x: target.x, y: target.y });
            ok(gateOf(clickAt.ok) && clickAt.did.by === 'point', 'a point click injected through xtest', clickAt);
            let cv = null;
            for (let i = 0; i < 20 && !/^canvas click 1 at/.test(cv || ''); i++) { const k = await WT.snapshotTarget({ pids: [pid], env: base }); cv = k.ok ? labelText(k, 'canvas') : null; if (!/^canvas click 1/.test(cv || '')) await sleep(150); }
            ok(verdictOf(/^canvas click 1 at \d+,\d+$/.test(cv || '')), `the canvas witness reports the click (${JSON.stringify(cv)})`);
          }
          // L5 (lane E verify r2) ON THIS REAL DISPLAY: a type CANCELLED between a key's press and its release. Measured:
          // a bare SIGKILL there leaves the key HELD and the X server autorepeats it into the window the user just took
          // over; the release pass lets go of it. xdotool at a 3 s per-character delay presses "q" at ~0.05 s and would
          // release it at ~1.5 s — the cancel lands at 0.4 s, inside the press; the entry's own echo is the witness.
          const cancelType = async (W) => {
            await WT.actOnNode({ entry, verb: 'set_text', text: '', env: base });
            await WT.focusNode({ entry, env: base });
            await sleep(150);
            const acx = new AbortController();
            setTimeout(() => acx.abort('takeover (test)'), 400);
            const r = await W.injectType({ bins: { xdotool: probe.injection.bin }, xenv, text: 'qwerty', focus: centre, delay: 3000, signal: acx.signal });
            await sleep(1600); // past the server's autorepeat delay (660 ms) — a held key has typed ~20 more by now
            const a = await WT.snapshotTarget({ pids: [pid], env: base });
            return { r, text: a.ok ? labelText(a, 'entry ') : null };
          };
          const rel = await cancelType(WT);
          ok(rel.r.cancelled === true && gateOf(rel.r.released) && gateOf(rel.r.released.ok) && rel.text === "entry 'q'", `a type cancelled mid-key on the real display: the pressed key was RELEASED (${rel.r.released && rel.r.released.via}) — the entry holds exactly ${JSON.stringify(rel.text)}, no autorepeat`, rel.r);
          const noRel = fs.readFileSync(require.resolve('../src/window-targets.js'), 'utf8').replace('function releaseHeld({', "function releaseHeld() { return Promise.resolve({ ok: false, via: null, why: 'CONTROL: no release' }); }\nfunction releaseHeldUnused({");
          const Wn = MUTW.load('src/window-targets.js', noRel, 'norelease');
          const ctl = await cancelType(Wn);
          ok(verdictOf(/^entry 'q{4,}'$/.test(ctl.text || '')), `control: the cancel WITHOUT the release pass leaves "q" held and the server autorepeats it into the window (${JSON.stringify((ctl.text || '').slice(0, 40))}…)`);
          // THE CONTROL GIVES THE DISPLAY BACK before the next leg reads (主开发 r9336 / r9337, lane bl-windows): its copy leaves "q" HELD
          // on purpose, and the repeats the server sent while it was held sit in the fixture's own queue. Row 2660 (load 7.2) read on at
          // once: every read after it answered with no echo label, the frame blank, then no tree at all at §4 — the same tree's next
          // read (2663) was green. So the un-stick's answer is READ (once more if it did not land), and the entry is emptied and read
          // back EMPTY twice in a row, 300 ms apart (the repeat stopped, the queue drained), within a bound — never a fixed sleep
          const giveBack = async () => {
            const t0 = Date.now(), un = { bins: { xdotool: probe.injection.bin }, xenv, keysyms: WT.keysymsOfText('qwerty') };
            let released = await WT.releaseHeld(un);
            if (!released.ok) released = await WT.releaseHeld(un);
            let quiet = 0, last = null, reads = 0;
            while (quiet < 2 && Date.now() - t0 < 10000) {
              await WT.actOnNode({ entry, verb: 'set_text', text: '', env: base });
              await sleep(300);
              const a = await WT.snapshotTarget({ pids: [pid], env: base }); reads++;
              last = a.ok ? (labelText(a, 'entry ') ?? `(no echo label: ${nodesOf(a).length} node(s)${a.truncated ? ', truncated' : ''})`) : `(no tree: ${a.code || a.why || 'not ok'})`;
              quiet = last === "entry ''" ? quiet + 1 : 0;
            }
            return { released, back: quiet >= 2, last, reads, ms: Date.now() - t0 };
          };
          const gb = await giveBack();
          ok(gb.back, gb.back
            ? `the control GIVES THE DISPLAY BACK before the next leg reads: its held key released (${gb.released.ok ? gb.released.via : 'NOT released: ' + gb.released.why}), the entry read back empty twice in a row (${gb.reads} read(s), ${gb.ms} ms)`
            : `NOT FORMED: the control's held key — the display was not given back within 10 s (release ${JSON.stringify(gb.released).slice(0, 160)}; the entry last read ${JSON.stringify(gb.last)}, ${gb.reads} read(s)) — the F3 legs on this display are not judged`, gb);
          if (gb.back) {   // the F3 legs below run only on a display given back (guarded, never re-indented)
          // LANE E VERIFY R3 (F3) ON THIS REAL DISPLAY, with LANG / LANGUAGE / LC_* stripped — a fleet pod's env (the
          // Dockerfile sets no locale): a mixed text typed as keys lands WHOLE (the injection runs under LC_ALL=C.UTF-8);
          // CONTROL = a copy without the locale rule ⇒ xdotool fails on the first multi-byte character (the verifier's
          // "Invalid multi-byte sequence encountered") and the text does NOT land whole; and when no UTF-8 locale
          // loads, NOTHING lands — the type is refused by name before xdotool runs
          const bareX = Object.fromEntries(Object.entries(xenv).filter(([k]) => !/^(LANG|LANGUAGE|LC_[A-Z_]+)$/.test(k)));
          const typeInto = async (W, text, bins = { xdotool: probe.injection.bin }) => {
            await WT.actOnNode({ entry, verb: 'set_text', text: '', env: base });
            await WT.focusNode({ entry, env: base });
            await sleep(150);
            const r = await W.injectType({ bins, xenv: bareX, text, focus: centre });
            let echo = null;
            for (let i = 0; i < 12; i++) { const a = await WT.snapshotTarget({ pids: [pid], env: base }); echo = a.ok ? labelText(a, 'entry ') : null; if (echo === `entry '${text}'`) break; await sleep(150); }
            return { r, echo };
          };
          const mixed = 'ab中文é';
          const u8 = await typeInto(WT, mixed);
          ok(!Object.keys(bareX).some((k) => /^(LANG|LC_)/.test(k)) && gateOf(u8.r.ok) && u8.echo === `entry '${mixed}'`, `r3 F3: with NO LANG / LC_* in the env a mixed text lands WHOLE on the real display (${JSON.stringify(u8.echo)})`, u8.r);
          const srcW3 = fs.readFileSync(require.resolve('../src/window-targets.js'), 'utf8');
          const noRule = srcW3.replace('await display.utf8LocaleEnv(xenv, { bins })', '{ ok: true, env: xenv }');
          ok(noRule !== srcW3, 'control (F3): the patch applies (no locale rule — the display env as the keeper built it)');
          const u8c = await typeInto(MUTW.load('src/window-targets.js', noRule, 'nolocale'), mixed);
          ok(!u8c.r.ok && u8c.r.code === 'inject_failed' && u8c.echo !== `entry '${mixed}'`, `control (F3): WITHOUT the rule xdotool fails on the multi-byte text and it does not land whole (${u8c.r.code}: ${String(u8c.r.why || '').slice(0, 110)}; the entry reads ${JSON.stringify(u8c.echo)})`);
          ok(u8c.r.partial === true, 'r3 F3: …and a type xdotool gave up on AFTER it started says `partial` (the characters before the failure may have landed)', u8c.r);
          const noLoc3 = path.join(dir, 'locale-none-real.sh'); fs.writeFileSync(noLoc3, '#!/bin/sh\necho ANSI_X3.4-1968\n'); fs.chmodSync(noLoc3, 0o755);
          const u8r = await typeInto(WT, mixed, { xdotool: probe.injection.bin, locale: noLoc3 });
          await sleep(300);
          const after3 = await WT.snapshotTarget({ pids: [pid], env: base });
          ok(u8r.r.code === 'no_utf8_locale' && gateOf(u8r.r.why.includes('"中"')) && gateOf(after3.ok) && labelText(after3, 'entry ') === "entry ''", `r3 F3: when no UTF-8 locale loads the type is refused BY NAME and NOTHING lands — not even "ab" (${u8r.r.code}; the entry reads ${JSON.stringify(after3.ok && labelText(after3, 'entry '))})`);
          // B-7baf (主开发 r16071 / r16076): A CHARACTER THE KEYBOARD MAP LACKS IS NOT LOST ON A WINDOW THAT IS LATE. xdotool gives each
          // such character ONE spare key for a quarter of its delay (3 ms at 12) and blanks it; a window asks the X server for the map
          // only when it HANDLES the press, so one that comes later reads a blank key (the character is gone) or the next one's (a wrong
          // character), and the typing answers ok. Seen as a first-try red of the leg above (ab中é). HERE the lateness is made, never
          // waited for: this suite STOPS its own fixture by its handle, types, lets it go on. `z` ends every text: a plain key, so
          // reading it says the window has handled every press before it.
          const stateOf = () => { try { const t = fs.readFileSync(`/proc/${app.pid}/stat`, 'latin1'); return t.slice(t.lastIndexOf(')') + 2, t.lastIndexOf(')') + 3); } catch { return '?'; } };
          const standStill = async () => { app.kill('SIGSTOP'); for (let i = 0; i < 100 && stateOf() !== 'T'; i++) await sleep(10); return stateOf(); };
          const goOn = () => app.kill('SIGCONT');
          /** `how`: 'still' = stopped for the whole typing · 'late' = stopped 60 ms of every 100 while it is typed into (`longest` = the
           *  longest stop really made: a loaded machine can make it longer than the product promises to bear) · null = running. */
          const typeLate = async (send, text, how) => {
            await WT.actOnNode({ entry, verb: 'set_text', text: '', env: base });
            await WT.focusNode({ entry, env: base });
            await sleep(150);
            let r = null, stopped = null, on = true, pulses = 0, longest = 0;
            const pulse = how === 'late' ? (async () => { while (on) { const t = Date.now(); app.kill('SIGSTOP'); pulses++; await sleep(60); goOn(); longest = Math.max(longest, Date.now() - t); await sleep(40); } })() : null;
            try { if (how === 'still') stopped = await standStill(); r = await send(text); } finally { on = false; await pulse; goOn(); }
            let echo = null;
            for (let i = 0; i < 24; i++) { const a = await WT.snapshotTarget({ pids: [pid], env: base }); echo = a.ok ? labelText(a, 'entry ') : null; if (/z'$/.test(String(echo))) break; await sleep(150); }
            return { r, echo, stopped, pulses, longest, whole: echo === `entry '${text}'` };
          };
          const asAgent = (W) => (text) => W.injectType({ bins: { xdotool: probe.injection.bin }, xenv: bareX, text, focus: centre });
          const asFill = (W) => (text) => W.injectTypeStdin({ bins: { xdotool: probe.injection.bin }, xenv: bareX, text, focus: centre });
          /** The display's keyboard map as a third program reads it: keycode → its keysyms, the empty keys left out. */
          const KEYMAP_PY = 'import ctypes as c,ctypes.util as u,json\nx=c.CDLL(u.find_library("X11") or "libX11.so.6")\nx.XOpenDisplay.restype=c.c_void_p\nx.XGetKeyboardMapping.argtypes=[c.c_void_p,c.c_ubyte,c.c_int,c.POINTER(c.c_int)]\nx.XGetKeyboardMapping.restype=c.POINTER(c.c_ulong)\nd=x.XOpenDisplay(None)\nn=c.c_int(0)\nm=x.XGetKeyboardMapping(d,8,248,c.byref(n))\nw=n.value\nprint(json.dumps({str(8+i):[int(m[i*w+j]) for j in range(w)] for i in range(248) if any(m[i*w+j] for j in range(w))}))';
          const keymap = async () => { const k = await run('python3', ['-c', KEYMAP_PY], xenv); try { return JSON.parse(k.stdout); } catch { return null; } };
          const five = 'ab中文éz', TRIES = 3;
          const lent = TYP.SPARE_KEYCODES.map(String);
          /** the map once nothing is lent any more (the legs above typed too, and their keys stand a hold of 3 s) */
          const mapWhen = async (pred, n = 50) => { for (let i = 0; i < n; i++) { const m = await keymap(); if (m && pred(m)) return m; await sleep(200); } return null; };   // its bound run out: null, never its last read
          const atRest = () => mapWhen((m) => !lent.some((k) => k in m));
          const map0 = await atRest();
          ok(gateOf(map0) && app.pid === pid && Object.keys(map0).length > 200 && !lent.some((k) => k in map0), `B-7baf: the scene — the fixture is this suite's own child (pid ${pid}), and a third program reads the display's keyboard map (${map0 ? Object.keys(map0).length : 0} keys named, none lent)`);
          const stills = [];
          for (let i = 0; i < TRIES; i++) stills.push(await typeLate(asAgent(WT), five, 'still'));
          ok(stills.every((t) => t.stopped === 'T' && t.r.ok) && verdictOf(stills.every((t) => t.whole)), `B-7baf: a window that STANDS STILL while an agent types into it gets every character once it goes on, ${TRIES} of ${TRIES} (${stills.map((t) => t.echo).join(' · ')})`, stills.map((t) => ({ stopped: t.stopped, r: t.r })));
          // more characters off the map than the display has empty keys (18 on the stock map): every one its own
          const many = String.fromCodePoint(...Array.from({ length: 30 }, (_, i) => 0x4e00 + i * 7)) + 'z';
          let lateRun = null;
          for (let i = 0; i < 3 && !(lateRun && lateRun.longest <= 120); i++) lateRun = await typeLate(asAgent(WT), many, 'late');   // past 120 ms the scene is not the one it names: made again
          ok(gateOf(lateRun.r.ok) && lateRun.pulses >= 3 && gateOf(lateRun.longest <= 120) && verdictOf(lateRun.whole), `B-7baf: 30 different characters off the map, more than the empty keys, into a window that is up to ${lateRun.longest} ms late (${lateRun.pulses} stops): whole and in order (${lateRun.echo})`, lateRun.r);
          // a vault value's own road (the person's fill): the same law, and the display's keys are as they were
          const fillRun = await typeLate(asFill(WT), five, 'still');
          ok(gateOf(fillRun.r.ok) && fillRun.stopped === 'T' && !('unprepared' in fillRun.r) && verdictOf(fillRun.whole), `B-7baf: the vault fill's road into a window that stands still: every character lands, and a display with empty keys is not called one that cannot prepare them (${fillRun.echo})`, fillRun.r);
          // the X rule for a key that names ONE alphabetic keysym: its first level is the LOWER case
          const caps = await typeLate(asAgent(WT), 'ÉŽЖz', null);
          ok(gateOf(caps.r.ok) && verdictOf(caps.whole), `B-7baf: capitals off the map land as CAPITALS (${caps.echo})`, caps.r);
          // RED CONTROL: a copy that binds nothing first IS the release's road — every time a character is gone, every time it answers ok
          const cutBind = anchored(fs.readFileSync(path.join(repo, 'src/window-targets.js'), 'utf8'), '  const job = await typist.open({ text: s, xenv, python, secret, signal, within: left() });\n', "  const job = { ok: false, why: 'cut', end: async () => {} };\n", 'test-window-targets §3 the binding cut');
          const WTcut = MUTW.load('src/window-targets.js', cutBind, 'b7baf-nobind');
          await atRest();   // a character still lent would be found on the map, and land
          const lost = [];
          for (let i = 0; i < TRIES; i++) lost.push(await typeLate(asAgent(WTcut), five, 'still'));
          ok(lost.every((t) => t.stopped === 'T' && t.r.ok && t.r.did.keys === 'one-by-one' && !!t.r.note && /^entry 'ab.*z'$/.test(String(t.echo))) && verdictOf(lost.every((t) => !t.whole)), `B-7baf RED CONTROL: with the binding cut the same window loses or swaps a character ${TRIES} times of ${TRIES} and each typing still says ok (${lost.map((t) => t.echo).join(' · ')})`, lost.map((t) => t.r));
          console.log(`  B-7baf, measured: xdotool's own way types the capitals ÉŽЖz into a running window as ${(await typeLate(asAgent(WTcut), 'ÉŽЖz', null)).echo}`);
          // PAST THE GAP (r16084 (1)): the limit, by its number — a window that handles nothing until the keys are given back (3 s after an
          // agent's text) loses those characters, and the typing said ok long before. What a person then sees: the text without them
          await atRest();
          const past = await typeLate(async (text) => { const r = await asAgent(WT)(text); const m = await atRest(); return { ...r, given: !!m }; }, five, 'still');
          ok(gateOf(past.r.ok) && past.stopped === 'T' && gateOf(past.r.given) && verdictOf(past.echo === `entry 'abz'`), `B-7baf, the limit: a window that stands still until the keys are given back (more than ${TYP.HOLD_MS / 1000} s) shows the text without the characters off the map, with ok said (${past.echo})`, past.r);
          // BOTH TYPING AT ONCE (r16076 (2)(e)): somebody composes text in a viewer while the agent types. The viewer's side is a third
          // program on this display: it binds ONE empty key (what a VNC server does for a composed character), or replaces the whole map
          // (what xpra does with a viewer's keyboard table) — each once the agent's keys are seen lent, inside a typing of 500 ms a key
          const SETKEY_PY = 'import ctypes as c,ctypes.util as u,sys\nx=c.CDLL(u.find_library("X11") or "libX11.so.6")\nx.XOpenDisplay.restype=c.c_void_p\nx.XChangeKeyboardMapping.argtypes=[c.c_void_p,c.c_int,c.c_int,c.POINTER(c.c_ulong),c.c_int]\nx.XSync.argtypes=[c.c_void_p,c.c_int]\nd=x.XOpenDisplay(None)\nfor a in sys.argv[1:]:\n    k,s=[int(v) for v in a.split("=")]\n    x.XChangeKeyboardMapping(d,k,2 if s else 1,(c.c_ulong*2)(s,s),1)\nx.XSync(d,0)';
          const setKeys = (pairs) => run('python3', ['-c', SETKEY_PY, ...pairs], xenv);
          const VIEWERS = 0x1000000 + 0x4e8c, OURS = lent[0];   // 二: on the first empty key of the map, and on the very key the agent's first character stood on
          const meanwhile = (pairs) => async (text) => {
            const typing = WT.injectType({ bins: { xdotool: probe.injection.bin }, xenv: bareX, text, focus: centre, delay: 500 });
            for (let i = 0; i < 40; i++) { const m = await keymap(); if (m && lent.some((k) => k in m)) break; await sleep(50); }
            await setKeys(pairs);
            return typing;
          };
          const viewersKey = (m, k) => !!m && JSON.stringify(m[k] || null).startsWith(`[${VIEWERS}`);
          await atRest();
          const beside = await typeLate(meanwhile([`8=${VIEWERS}`]), five, null), mapB = await mapWhen((m) => !lent.some((k) => k !== '8' && k in m));
          ok(gateOf(beside.r.ok) && viewersKey(mapB, 8) && verdictOf(beside.whole), `B-7baf: a viewer binds its own character while the agent types: the agent's text is whole (${beside.echo}), and the viewer's key still stands after the agent's went`, { r: beside.r, key8: mapB && mapB[8] });
          await setKeys(['8=0']);
          const over = await typeLate(meanwhile([...lent.map((k) => `${k}=0`), `${OURS}=${VIEWERS}`]), five, null);
          await sleep(TYP.HOLD_MS + 1000); const mapO = await keymap();   // read once the agent's hold is over: what the helper gives back, it has given back
          ok(!over.r.ok && over.r.partial === true && gateOf(/keyboard map was changed while the text was typed.*characters 1 to 6 may be missing or wrong/.test(over.r.why)) && viewersKey(mapO, OURS), `B-7baf: a viewer's table replaces the whole map while the agent types: refused by name as partial, never ok (the window reads ${over.echo}), and the viewer's character stands untouched on a key the agent had`, { r: over.r, key: mapO && mapO[OURS] });
          await setKeys([`${OURS}=0`]);
          // THE HELPER ON A REAL DISPLAY: killed outright, the next one gives back what it left (it is written on the root window); the hub
          // gone (its stdin closed), it gives back by itself. The rest of its laws: scripts/test-window-typist.mjs
          await atRest();
          const helper = () => {
            const kid = spawn('python3', [TYP.HELPER_PATH, JSON.stringify({ pool: TYP.SPARE_KEYCODES, gap: 150, hold: 500, holdSecret: 300, guard: 20000 })], { env: xenv, stdio: ['pipe', 'pipe', 'inherit'] });
            const got = []; let buf = '';
            kid.stdout.on('data', (b) => { buf += b; const l = buf.split('\n'); buf = l.pop(); got.push(...l.map((t) => JSON.parse(t))); });
            kid.stdin.on('error', () => { /* it ended first: its close answers */ });
            const gone = new Promise((r) => { kid.on('close', r); kid.on('error', r); });
            return { kid, got, gone, ask: async (q, n) => { kid.stdin.write(JSON.stringify(q) + '\n'); for (let i = 0; i < 160 && got.length < n; i++) await sleep(50); return got[n - 1] || null; } };
          };
          const lentNow = async () => { const m = await keymap(); return m ? lent.filter((k) => k in m).length : -1; };
          const h1 = helper(), a1 = await h1.ask({ text: '中é', secret: true }, 2), n1 = await lentNow();
          endOwn(h1.kid, 'the helper killed in a value'); await h1.gone; const n2 = await lentNow();
          const h2 = helper(), a2 = await h2.ask({ sweep: true }, 2); await h2.gone; const n3 = await lentNow();
          const h3 = helper(), a3 = await h3.ask({ text: '中é', secret: true }, 2), n4 = await lentNow();
          h3.kid.stdin.end(); await h3.gone; const n5 = await lentNow();
          ok(gateOf(a1 && a1.ok) && n1 === 2 && n2 === 2 && gateOf(a2 && a2.bye) && verdictOf(n3 === 0), `B-7baf: a helper killed outright leaves its ${n2} keys lent, and the next one gives them back (${n3} left)`, { a1, a2, n: [n1, n2, n3] });
          ok(gateOf(a3 && a3.ok) && n4 === 2 && verdictOf(n5 === 0), `B-7baf: a helper whose hub is gone gives its keys back by itself (${n4} lent, ${n5} left)`, { a3, n: [n4, n5] });
          // …and THE PRODUCT's OWN ROAD (r16084 (3)): a vault value is being typed when its helper is killed outright (the first helper alone,
          // through a stand-in interpreter that ends it by SIGKILL after 3 s, the typing takes 6): the fixed words, and no key of the value stays
          const oncePy = path.join(dir, 'python-killed-once.sh');
          fs.writeFileSync(oncePy, `#!/bin/sh\ncase "$1" in *window-typist-helper.py) if mkdir "${oncePy}.first" 2> /dev/null; then exec timeout -s KILL 3 python3 "$@"; fi ;; esac\nexec python3 "$@"\n`, { mode: 0o755 });
          const cutFill = await typeLate((text) => WT.injectTypeStdin({ bins: { xdotool: probe.injection.bin }, xenv: bareX, text, focus: centre, delay: 1000, python: oncePy }), five, null);
          const cutRest = await atRest();
          ok(gateOf(fs.existsSync(`${oncePy}.first`)) && !cutFill.r.ok && cutFill.r.partial === true && cutFill.r.why === 'the typing was stopped part-way — whatever it had pressed was released' && verdictOf(!!cutRest), `B-7baf: a vault value's helper is killed in the middle of its typing: refused in the fixed words, and every key of the value is blank again (${cutRest ? 'none lent' : 'STILL LENT'})`, cutFill.r);
          const map1 = await mapWhen((m) => JSON.stringify(m) === JSON.stringify(map0)), mapNow = map1 || await keymap();
          ok(verdictOf(!!map1), 'B-7baf: after them all the display\'s keyboard map is what it was: no key left bound', mapNow && Object.keys({ ...map0, ...mapNow }).filter((k) => JSON.stringify(mapNow[k]) !== JSON.stringify(map0[k])));
          await WT.actOnNode({ entry, verb: 'set_text', text: '', env: base });
          }   // gb.back — the F3 legs' guard
        }
        // pixels: the fallback
        const shot = path.join(dir, 'frame.png');
        const sh = await WT.screenshotDisplay({ xenv, out: shot, bounds: frame.bounds });
        if (!sh.ok && sh.code === 'screenshot_unavailable') skip(`screenshot: ${sh.why}`);
        else {
          const magic = sh.ok ? fs.readFileSync(shot).slice(0, 8).toString('hex') : '';
          ok(gateOf(sh.ok) && magic === '89504e470d0a1a0a' && sh.w === frame.bounds.w && sh.h === frame.bounds.h, `a PNG of the frame (${sh.w}x${sh.h}, ${sh.bytes} bytes)`, sh);
        }
        real = { pid, xenv, display, refs, bins: probe.injection ? { xdotool: probe.injection.bin, gdbus: null } : { xdotool: null, gdbus: null }, hasInjection: !!probe.injection };
      }
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('§4 the engine over a fake keeper + the routes');
{
  const records = new Map();
  const mk = (id, extra = {}) => ({ id, label: `App ${id}`, exec: 'x', state: 'ready', display: real ? real.display : ':77', pids: { app: real ? real.pid : 4242, x: null, server: null, wm: null }, starts: {}, backend: 'vnc-display', startedAt: 1, ...extra });
  records.set('da-one', mk('da-one'));
  records.set('da-dead', mk('da-dead', { state: 'exited' }));
  let launched = 0;
  const keeper = {
    listApps: () => [...records.values()], get: (id) => records.get(id) || null,
    sessionPids: (rec) => Object.values(rec.pids).filter(Boolean),
    x11EnvFor: (id) => (records.get(id) ? (real ? real.xenv : D.x11Env(base, { display: ':77', authFile: path.join(dir, 'none') })) : null),
    launch: async (body) => { launched++; const rec = mk('da-new', { label: body.label || 'new', exec: body.exec || body.appId }); records.set(rec.id, rec); return rec; },
    // the keeper's catalog shape (B-bfe6): a browser row carries `browser`; the rest are ordinary apps
    registry: () => [{ id: 'gedit', label: 'gedit', exec: 'gedit', args: [], available: true, reason: null }, { id: 'chromium', label: 'Google Chrome', exec: 'google-chrome', args: [], category: 'browser', browser: 'chromium', available: true, reason: null }, { id: 'vs-browser', label: 'Fake browser', exec: 'vs-fake', args: [], category: 'browser', browser: 'firefox', available: true, reason: null }],
  };
  const sessions = new Map([['s1', { agentToken: 'vsst_aaaa', _browserKey: 'bk-11111111', name: 'alpha' }], ['s2', { agentToken: 'vsst_bbbb', _browserKey: 'bk-22222222', name: 'beta' }]]);
  let helperCalls = 0, probeCalls = 0;
  const wt = { ...WT, actOnNode: (o) => { helperCalls++; return WT.actOnNode(o); }, probeA11y: (o) => { probeCalls++; return WT.probeA11y(o); }, snapshotTarget: (o) => { probeCalls++; return WT.snapshotTarget(o); } };
  // takeover r2: the engine reads the RUNNING app's own executable — only for pids this suite owns (a fake
  // record's pid 4242 may be anybody's process on the box, a browser included)
  const ownedPids = new Set(real ? [real.pid] : []);
  const procExeOwned = (pid) => { if (!ownedPids.has(pid)) return null; try { return fs.readlinkSync(`/proc/${pid}/exe`); } catch { return null; } };
  const engine = ENGINE.create({ keeper, dataDir: dir, env: () => base, activeSessions: sessions, wt, bins: real ? real.bins : { xdotool: null, gdbus: null }, log: { warn() { } }, procExe: procExeOwned });
  const f1 = engine.factsForToken('vsst_aaaa'), f2 = engine.factsForToken('vsst_bbbb');
  ok(gateOf(f1) && f1.sessionId === 's1' && f1.browserKey === 'bk-11111111' && engine.factsForToken('vsst_zzzz') === null && engine.factsForToken('cookie') === null, 'a vsst_ token resolves to its session; anything else to nothing');
  const err = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
  // LANE E (D1): every window is HIDDEN until the user shares it — nothing listed, every verb refused by name, no lease
  {
    const hidden = await engine.list(f1);
    ok(hidden.targets.length === 0 && gateOf(/no window is shared with you/.test(hidden.note)) && hidden.scope === 'shared with you', 'D1: `list` shows NOTHING the user did not share (the note says where sharing happens)', hidden.note);
    const codes = [await err(() => engine.attach('da-one', f1)), await err(() => engine.snapshot('da-one', f1)), await err(() => engine.act('da-one', f1, { verb: 'click', ref: '@e1' })), await err(() => engine.screenshot('da-one', f1)), await err(() => engine.watch('da-one', f1)), await err(() => engine.detach('da-one', f1))].map((e) => e && e.code);
    ok(gateOf(codes.every((c) => c === 'not_exposed')) && !engine.leaseOf('da-one'), `attach / snapshot / act / screenshot / watch / detach on an UNSHARED window ⇒ not_exposed by name, no lease taken (${codes.join(', ')})`);
    const ne = await err(() => engine.attach('da-one', f1));
    ok(gateOf(/not shared with this session/.test(ne.message)) && verdictOf(ne.message.includes(RE.NOT_EXPOSED_SENTENCE)), 'the refusal names the remedy (the user shares it from the window\'s ⋯ menu)');
    const g = engine.grantReach('da-one', { kind: 'session', id: 's1' });
    engine.grantReach('da-one', { kind: 'session', id: 's2' });
    ok(g.rows.length === 1 && g.rows[0].principal.id === 'webui:s1' && g.rows[0].by === 'user' && g.granted.changed === true, 'the user shares it with a live session BY ITS ID — stored under its durable key (webui:<id> before a conversation exists)');
    // lane grants-unify: the share's ROWS are the ONE grants store's (data/grants.json, door `window`), its mode window-reach.json's
    require(path.join(repo, 'src/server/grants-store.js')).forDir(dir).landNow();   // (written off the loop: as it is on the disk)
    const stored = JSON.parse(fs.readFileSync(path.join(dir, 'grants.json'), 'utf8'));
    const srow = stored.rows.find((r) => r.door === 'window' && r.resource === 'da-one');
    ok(stored.v === 1 && gateOf(srow) && srow.to.length === 2 && gateOf(srow.to.every((e) => e.kind === 'conversation' && e.origin === 'user')) && (fs.statSync(path.join(dir, 'grants.json')).mode & 0o777) === 0o600, 'the share is PERSISTED (data/grants.json — one row, door window, each entry its origin — v1, 0600)');
  }
  const list = await engine.list(f1);
  ok(list.targets.length === 1 && list.targets[0].handle === 'da-one' && list.targets[0].lease === null && list.targets[0].via === 'session' && list.targets[0].mode === 'auto' && list.scope === 'shared with you' && gateOf(list.verbs) && typeof list.a11y.ok === 'boolean', 'shared: list = the live record with no lease, how it reaches me (session) and its mode, the scope named, the verbs and the a11y probe beside it');
  ok((await err(() => engine.snapshot('da-one', f1))).code === 'not_attached', 'snapshot without a lease ⇒ not_attached');
  ok((await err(() => engine.act('da-one', f1, { verb: 'click', ref: '@e1' }))).code === 'not_attached', 'act without a lease ⇒ not_attached');
  ok((await err(() => engine.attach('da-dead', f1))).code === 'not-found' && (await err(() => engine.attach('nope', f1))).code === 'not-found', 'an exited or unknown record is not-found');
  const a2 = engine.attach('da-one', f2);
  ok(a2.handle === 'da-one' && a2.resumed === false && a2.lease.sessionId === 's2', 'session 2 attaches');
  const leased = await err(() => engine.attach('da-one', f1));
  ok(gateOf(leased) && leased.code === 'window_leased' && leased.holder === 's2' && verdictOf(/beta/.test(leased.message)), 'one holder per window: session 1 is refused window_leased naming the holder');
  ok((await err(() => engine.detach('da-one', f1))).code === 'not_attached', 'a non-holder cannot detach');
  ok(engine.detach('da-one', f2).detached === true, 'the holder detaches');
  ok(engine.attach('da-one', f1).resumed === false && engine.attach('da-one', f1).resumed === true, 'attach is idempotent for the holder (resumed)');
  ok(gateOf(engine.list) && (await engine.list(f1)).targets[0].mine === true, 'list marks my lease');
  const opened = await engine.open({ appId: 'gedit', label: 'Notes' }, f2);
  ok(launched === 1 && opened.handle === 'da-new' && gateOf(opened.attached) && opened.lease.sessionId === 's2', 'open launches through the keeper and attaches the opener');
  ok(engine.reachOf('da-new').rows.length === 1 && engine.reachOf('da-new').rows[0].by === 'self-open' && engine.reachOf('da-new').rows[0].principal.id === 'webui:s2' && (await err(() => engine.attach('da-new', f1))).code === 'not_exposed', 'D1\'s ONE exception: the window an agent opened is shared with ITS session (self-open) — and with nobody else');
  // AN EXEC IS A HUMAN'S (design-desktop-apps §5 / design §5.1.1; 2026-09-21): refused BY NAME before the keeper is asked
  const ex = await err(() => engine.open({ exec: '/usr/bin/xterm', args: ['-e', 'sh'] }, f2));
  ok(gateOf(ex) && ex.code === 'exec_is_human' && gateOf(/registry app/i.test(ex.message)) && gateOf(/vibespace-window list/.test(ex.message)) && gateOf(Array.isArray(ex.apps)) && launched === 1, 'open with an exec is refused exec_is_human naming the remedy (registry ids via `list`) — the keeper never launched it');
  ok((await err(() => engine.open({ appId: 'gedit', cwd: '/tmp' }, f2))).code === 'exec_is_human' && (await err(() => engine.open({ appId: 'gedit', args: [] }, f2))).code === 'exec_is_human' && launched === 1, '…and so are args / cwd beside an appId (the whole exec triple is the user\'s)');
  ok(verdictOf(Array.isArray((await engine.list(f1)).apps)), 'list carries the registry ids an agent may open (the refusal\'s remedy is real)');
  // A BROWSER ROW IS A HUMAN'S (B-bfe6, design-desktop-apps §7.7; the 2026-09-23 verifier's probe1 §E launched a real
  // browser from the agent route with the agent's url/keepProfile silently dropped): refused BY NAME before the keeper
  {
    const br = await err(() => engine.open({ appId: 'chromium' }, f2));
    ok(gateOf(br) && br.code === 'browser_is_human' && gateOf(/vibespace-browser/.test(br.message)) && gateOf(/Google Chrome/.test(br.message)) && launched === 1, 'open {appId:chromium} is refused browser_is_human naming the agent browser (`vibespace-browser`) — the keeper never launched it');
    ok((await err(() => engine.open({ appId: 'vs-browser' }, f2))).code === 'browser_is_human' && (await err(() => engine.open({ app: 'chromium' }, f2))).code === 'browser_is_human' && launched === 1, '…any row carrying `browser` (a custom id too), by either spelling of the id');
    const u = await err(() => engine.open({ appId: 'gedit', url: 'https://agent.example/' }, f2));
    const kp = await err(() => engine.open({ appId: 'gedit', keepProfile: false }, f2));
    ok(gateOf(u) && u.code === 'browser_is_human' && gateOf(/^url/.test(u.message)) && gateOf(kp) && kp.code === 'browser_is_human' && gateOf(/^keepProfile/.test(kp.message)) && launched === 1, '`url` / `keepProfile` in the agent body are refused by name, never silently dropped');
    const apps = (await engine.list(f1)).apps.map((a) => a.id);
    ok(gateOf(apps.includes('gedit')) && !apps.includes('chromium') && !apps.includes('vs-browser'), `list's "apps you may open" leaves the browser rows out (${apps.join(', ')})`);
    const plain = await engine.open({ appId: 'gedit' }, f2);
    ok(plain.handle === 'da-new' && plain.lease.sessionId === 's2' && launched === 2, 'a non-browser registry row still opens through the keeper');
    ok(ROUTES.STATUS.browser_is_human === 403, 'the route maps browser_is_human to 403');
    // negative control: the engine WITHOUT the refusal (a patched copy in this process's scratch dir) launches the browser row
    const src = fs.readFileSync(require.resolve('../src/server/window-targets-engine.js'), 'utf8');
    const patched = src.replace(/\n\s*if \(\(b\.url !== undefined[^\n]*\n/, '\n').replace(/\n\s*if \(bRow\) throw namedError\('browser_is_human'[^\n]*\n/, '\n');
    ok(patched !== src && !/if \(bRow\) throw/.test(patched), 'the control patch removed both refusals');
    const mut = MUTW.write('src/server/window-targets-engine.js', patched, 'nobrowser');
    {
      const M2 = require(mut);
      const e2 = M2.create({ keeper, dataDir: path.join(dir, 'mut'), env: () => base, activeSessions: sessions, wt: WT, bins: { xdotool: null, gdbus: null }, log: { warn() { } } });
      const prevNew = records.get('da-new');   // the fake keeper mints ONE id — the control's launch overwrites the gedit record
      const o2 = await e2.open({ appId: 'chromium', url: 'https://agent.example/' }, f2);
      ok(gateOf(o2) && gateOf(o2.handle) && launched === 3, 'negative control: without the refusal the agent route LAUNCHES the browser row (and drops its url) — the leg above is what stops it');
      records.set('da-new', prevNew);   // the browser the control launched is not a fixture of the legs below (a launched browser is the human's: T6 omits it from `list`)
    }
    // the tree is never written (B-0220): measured while the copy still exists
    for (const r of copiesCensus(MUTW.files, MUTW.dir, repo, { minCopies: 1 })) ok(verdictOf(r.pass), '§4 tree: ' + r.name, r.pass ? undefined : r.detail);
  }
  ok((await err(() => engine.act('da-one', f1, { verb: 'key', chord: 'ctrl+s; x' }))).code === 'bad_chord', 'a bad chord is refused before any backend is consulted');
  ok((await err(() => engine.act('da-one', f1, { verb: 'click' }))).code === 'bad-request' && (await err(() => engine.act('da-one', f1, { verb: 'dance' }))).code === 'bad-request', 'click without a ref or --at, or an unknown verb ⇒ bad-request');
  {
    // mirror red on 2.369.181: the ref precondition used to FOLLOW the auto probe — ref_unknown on this box (the fixture's
    // tree answered), mode_pixels on the runner (no tree reachable). It is checked before any probe now: zero spawns.
    const p0 = probeCalls;
    const rc = await err(() => engine.act('da-one', f1, { verb: 'click', ref: '@e1' }));
    const rt = await err(() => engine.act('da-one', f1, { verb: 'type', ref: '@e1', text: 'x' }));
    ok(gateOf(rc) && rc.code === 'ref_unknown' && gateOf(rt) && rt.code === 'ref_unknown' && probeCalls === p0 && verdictOf(/no snapshot yet/.test(rc.message)), `a ref before any snapshot ⇒ ref_unknown (snapshot first) — click and type, BEFORE any probe (${rc && rc.code} / ${rt && rt.code}, probes spawned: ${probeCalls - p0})`);
  }
  const w = engine.watch('da-one', f1);
  ok(w.openSpec.action === 'openDesktopApp' && w.openSpec.id === 'da-one' && verdictOf(/Desktop-app window/.test(w.note)), 'watch names the Desktop-app window (the whole private display) honestly');
  ok(engine.dropSession('s2') === 1 && engine.leases().length === 1, 'the kill path drops a session\'s leases');

  // r9336 / r9337 (lane bl-windows): §3's fixture with NO TREE now (row 2660: «no accessibility tree — pixel mode», nodes 0, an
  // unhandled rejection that ended the suite) — said NOT FORMED by name, the tree legs below not judged, the suite goes on
  let snap = null, snapWhy = null;
  if (real) { try { snap = await engine.snapshot('da-one', f1); } catch (e) { snapWhy = `${e && e.code}: ${String(e && e.message || e).slice(0, 160)}${e && e.nodes !== undefined ? ` (nodes ${e.nodes})` : ''}`; } }
  if (real && !snap) ok(false, `NOT FORMED: §3's fixture (pid ${real.pid}) answers no accessibility tree to the engine's snapshot — ${snapWhy} — the engine's tree legs are not judged`);
  if (!real) skip(`no real display/tree — the engine's tree legs (snapshot / click / type / injection / audit content) need §3's fixture, and here: ${realMissing}`);
  else if (snap) {
    ok(snap.nodes.length > 0 && gateOf(snap.census) && verdictOf(snap.nodes.every((n) => n.path === undefined)), 'engine.snapshot returns agent views (no paths) with the census');
    const btn = snap.nodes.find((n) => (n.role === 'button' || n.role === 'push button') && n.name === 'Count');
    const fake = snap.nodes.find((n) => n.role === 'label' && n.name === 'Fake button (no Action)');
    const entry = snap.nodes.find((n) => n.editable);
    const before = helperCalls;
    const r = await engine.act('da-one', f1, { verb: 'click', ref: btn.ref });
    ok(gateOf(r.ok) && r.did.by === 'node' && r.did.action === 'click' && helperCalls === before + 1, 'click @ref acts on the node through the helper');
    const noact = await err(() => engine.act('da-one', f1, { verb: 'click', ref: fake.ref }));
    ok(gateOf(noact) && noact.code === 'node_has_no_action' && helperCalls === before + 1 && gateOf(/never degraded/.test(noact.message)) && verdictOf(/--at/.test(noact.message)), 'THE LAW: a node without Action is refused by the ENGINE before any helper call — the refusal names the bounds and the audited point path as the agent\'s own decision');
    // mirror red on 2.369.181 (never a silent pass): the "WITH a backend" half is asserted only where one exists, else SKIPPED by name
    if (real.hasInjection) ok(noact.code === 'node_has_no_action', 'negative control: the refusal holds WITH an injection backend present (xdotool)');
    else skip('xdotool not on PATH — the "refusal holds WITH an injection backend present" control needs one (the rule itself is asserted just above)');
    const typed = await engine.act('da-one', f1, { verb: 'type', ref: entry.ref, text: 'engine text' });
    ok(gateOf(typed.ok) && typed.did.chars === 11 && typed.did.ref === entry.ref, 'type @ref inserts through EditableText');
    const bad = await err(() => engine.act('da-one', f1, { verb: 'type', ref: fake.ref, text: 'x' }));
    ok(gateOf(bad) && bad.code === 'node_not_editable', 'type on a non-editable ref is refused');
    const stale = await err(() => engine.act('da-one', f1, { verb: 'click', ref: '@e9999' }));
    ok(gateOf(stale) && stale.code === 'ref_unknown', 'a ref not in the last snapshot ⇒ ref_unknown');
    // injection through the engine: refused without a backend, allowed with one
    // P9b: the lease PERSISTS — a second engine over the SAME data dir is a restart and session 1 still holds da-one
    { ENGINE.landedIn(dir);   // B-574d browser-stores: the writes on disk before the restart reads them
      const again = ENGINE.create({ keeper, dataDir: dir, env: () => base, activeSessions: sessions, wt: WT, bins: { xdotool: null, gdbus: null }, log: { warn() { } } });
      const l = again.leaseOf('da-one');
      ok(gateOf(l) && l.sessionId === 's1' && l.origin === 'vibespace' && l.input === 'agent', 'a new engine over the same data dir still says session 1 holds da-one (persisted lease, input side fresh = agent)');
      ok((await err(() => again.attach('da-one', f2))).code === 'window_leased', 'and refuses session 2 exactly as before the restart'); }
    const noBins = ENGINE.create({ keeper, dataDir: path.join(dir, 'nobins'), env: () => base, activeSessions: sessions, wt: WT, bins: { xdotool: null, gdbus: null }, log: { warn() { } } });
    noBins.grantReach('da-one', { kind: 'session', id: 's2' }); // lane E: its own data dir holds no share — the user shares it here
    noBins.attach('da-one', f2);
    const k = await err(() => noBins.act('da-one', f2, { verb: 'key', chord: 'ctrl+s' }));
    ok(gateOf(k) && k.code === 'no_injection_backend' && gateOf(Array.isArray(k.backends)) && verdictOf(/xdotool not on PATH/.test(k.message)), 'key without a wired backend ⇒ no_injection_backend carrying the probe rows');
    const at = await err(() => noBins.act('da-one', f2, { verb: 'click', at: '10,10' }));
    ok(gateOf(at) && at.code === 'no_injection_backend', 'click --at without a wired backend ⇒ the same refusal');
    ok((await err(() => noBins.act('da-one', f2, { verb: 'click', at: 'x,y' }))).code === 'bad-request', '--at wants integers');
    noBins.detach('da-one', f2);
    if (real.hasInjection) {
      const kk = await engine.act('da-one', f1, { verb: 'key', chord: 'ctrl+s' });
      ok(gateOf(kk.ok) && kk.did.backend === 'xtest', 'key through the engine with xdotool present');
      const frame = snap.nodes.find((n) => n.role === 'frame');
      const pt = await engine.act('da-one', f1, { verb: 'click', at: `${frame.bounds.x + 5},${frame.bounds.y + 5}` });
      ok(gateOf(pt.ok) && pt.did.by === 'point', 'a point click through the engine is by:point');
    }
    const shot = await engine.screenshot('da-one', f1);
    ok(gateOf(shot.file) && gateOf(fs.existsSync(shot.file)) && shot.cropped === true && shot.w > 0, 'engine.screenshot writes a PNG of the frame (cropped to the last snapshot\'s frame)');
    try { fs.unlinkSync(shot.file); } catch { }
    // the audit stream
    await engine.auditWritten();   // B-574d U1: the verbs' audit lines are queued for the store writer — landed before the read
    const lines = fs.readFileSync(engine.auditFile, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    const clickLine = lines.find((l) => l.verb === 'click' && l.by === 'node' && l.ok);
    const typeLine = lines.find((l) => l.verb === 'type' && l.ok);
    const refusedLine = lines.find((l) => l.verb === 'click' && l.ok === false && l.code === 'node_has_no_action');
    ok(gateOf(clickLine) && gateOf(clickLine.node.role) && clickLine.node.name === 'Count' && clickLine.node.action === 'click' && clickLine.sessionId === 's1' && clickLine.browserKey === 'bk-11111111', 'the audit line for a tree click names the node and its action ("clicked the button named Count")');
    ok(gateOf(typeLine) && typeLine.chars === 11 && !('text' in typeLine) && !JSON.stringify(typeLine).includes('engine text'), 'the audit line for type records the length and NEVER the text');
    ok(gateOf(refusedLine) && refusedLine.node.name === 'Fake button (no Action)', 'a refused act is audited with its code');
    if (real.hasInjection) { const pl = lines.find((l) => l.verb === 'click' && l.by === 'point'); ok(gateOf(pl) && gateOf(pl.at) && typeof pl.at.x === 'number', 'a point click is audited by:point with its coordinates'); }
  }

  // takeover C3 (T6, design-browser-takeover §8) → LANE E (D4): a desktop-app BROWSER window is CLASSIFIED (the mark),
  // hidden like every window until the user shares it, and — shared — a target like any app
  records.set('da-web', mk('da-web', { label: 'Firefox (yours)', browser: true }));            // lane-desk's record shape
  records.set('da-web2', mk('da-web2', { label: 'Chromium app', appId: 'chromium-app' }));    // the registry-row shape
  keeper.registry = () => [{ id: 'chromium-app', label: 'Chromium', browser: true, available: true }, { id: 'gedit', label: 'Text editor', available: true }];
  ok(gateOf(engine.isHumanBrowser(records.get('da-web'))) && gateOf(engine.isHumanBrowser(records.get('da-web2'))) && !engine.isHumanBrowser(records.get('da-one')), 'isHumanBrowser holds for BOTH shapes (a record carrying `browser`, a record whose registry row carries it) and not for an ordinary app');
  const hb = await err(() => engine.attach('da-web', f1));
  ok(gateOf(hb) && hb.code === 'not_exposed' && !engine.leaseOf('da-web'), 'attach on an UNSHARED desktop-app browser ⇒ not_exposed (D1: hidden like every window) — no lease taken', hb && hb.message);
  ok((await err(() => engine.attach('da-web2', f1))).code === 'not_exposed', '…and the registry-row shape the same');
  ok((await err(() => engine.snapshot('da-web', f1))).code === 'not_exposed' && (await err(() => engine.act('da-web2', f1, { verb: 'click', ref: '@e1' }))).code === 'not_exposed' && (await err(() => engine.screenshot('da-web', f1))).code === 'not_exposed' && (await err(() => engine.watch('da-web', f1))).code === 'not_exposed', 'snapshot / act / screenshot / watch on a guessed handle refuse the same (before any lease check)');
  const lw = await engine.list(f1);
  ok(!lw.targets.some((r) => r.handle === 'da-web' || r.handle === 'da-web2') && gateOf(lw.targets.some((r) => r.handle === 'da-one')) && !lw.apps.some((a) => a.id === 'chromium-app') && verdictOf(lw.apps.some((a) => a.id === 'gedit')), '`list` omits them (not shared), and a browser registry row is not an id an agent may open (the user starts their own browser)');
  // D4 (the owner: "浏览器窗口不是也应该能给agent操作吗？"): SHARED, the user's browser is a target like any app — marked
  engine.grantReach('da-web', { kind: 'session', id: 's1' });
  const sw = engine.attach('da-web', f1);
  ok(sw.handle === 'da-web' && sw.browser === true && gateOf(/vibespace-browser/.test(sw.browserNote)) && engine.leaseOf('da-web').sessionId === 's1', 'D4: once SHARED, the user\'s desktop-app browser attaches like any app — marked `browser`, with the note that the agent\'s own web work is `vibespace-browser`');
  const lw2 = await engine.list(f1);
  ok(gateOf(lw2.targets.some((r) => r.handle === 'da-web' && r.browser === true && /the user's own browser/.test(r.note))) && !lw2.targets.some((r) => r.handle === 'da-web2'), '…and `list` shows it (marked) while the unshared one stays out');
  engine.detach('da-web', f1);
  ok(engine.attach('da-one', f1).handle === 'da-one', 'CONTROL: the same engine attaches an ordinary shared app (no `browser`) as before');
  // r1 (finding 3): the REAL registry — spread the way desktop-app-keeper.registry() spreads it, records
  // stamped `appId: row.id` exactly as the keeper's launch stamps them (the fixture-from-real-data rule:
  // never a hand-written row). The lane's tree marked its browser rows by `category: 'browser'` ONLY (r1's
  // miss: the engine tested `browser`); B-bfe6 (2.369.166) added the `browser` kind beside it. The leg runs
  // on BOTH shapes — the real rows as they are, and the same rows with `browser` stripped (the r1 shape)
  const REAL0 = require('../src/desktop-apps.js').DEFAULT_REGISTRY;
  const withKind = REAL0.filter((r) => r.category === 'browser' && r.browser);
  ok(withKind.length >= 2, `the real registry marks its browsers by category AND kind (${withKind.map((r) => r.id + ':' + r.browser).join(', ')}) — the B-bfe6 shape`);
  for (const [shape, REAL] of [['real rows', REAL0], ['category only (the r1 shape)', REAL0.map(({ browser, ...r }) => r)]]) {
    const saved = keeper.registry;
    keeper.registry = () => REAL.map((row) => ({ ...row, args: [...row.args], available: true, path: '/usr/bin/' + row.exec, reason: null, parkedUntil: null }));
    const browserRows = REAL.filter((r) => r.category === 'browser').map((r) => r.id);
    ok(browserRows.length >= 2 && (shape === 'real rows' || verdictOf(REAL.every((r) => !('browser' in r)))), `[${shape}] the leg's registry has its browser rows (${browserRows.join(', ')}) in the shape it names`);
    for (const id of browserRows) records.set('da-real-' + id, mk('da-real-' + id, { label: REAL.find((r) => r.id === id).label, appId: id, exec: REAL.find((r) => r.id === id).exec }));
    records.set('da-real-gedit', mk('da-real-gedit', { label: 'gedit', appId: 'gedit', exec: 'gedit' }));
    records.set('da-real-adhoc', mk('da-real-adhoc', { label: 'chromium (ad hoc)', exec: '/usr/bin/chromium' }));
    for (const id of browserRows) {
      const e = await err(() => engine.attach('da-real-' + id, f1));
      ok(gateOf(engine.isHumanBrowser(records.get('da-real-' + id))) && gateOf(e) && e.code === 'not_exposed' && !engine.leaseOf('da-real-' + id), `[${shape}] the real \`${id}\` row's launch record is classified a browser — and, unshared, not_exposed, no lease taken`, e && (e.code + ' ' + e.message));
    }
    ok(verdictOf(engine.isHumanBrowser(records.get('da-real-adhoc'))), `[${shape}] an AD-HOC launch of a registry browser's executable is the human's too (the exec names it)`);
    engine.grantReach('da-real-gedit', { kind: 'session', id: 's1' });
    const lr = await engine.list(f1);
    ok(!lr.targets.some((r) => /^da-real-(?!gedit)/.test(r.handle)) && gateOf(lr.targets.some((r) => r.handle === 'da-real-gedit')) && !lr.apps.some((a) => browserRows.includes(a.id)) && verdictOf(lr.apps.some((a) => a.id === 'gedit')), `[${shape}] \`list\` omits them and \`open\` is never offered a browser row of the real registry`, JSON.stringify({ t: lr.targets.map((r) => r.handle), a: lr.apps.map((a) => a.id) }));
    ok(!engine.isHumanBrowser(records.get('da-real-gedit')) && engine.attach('da-real-gedit', f1).handle === 'da-real-gedit', `[${shape}] CONTROL: the real \`gedit\` row, shared, attaches as before (and is not classified a browser)`);
    engine.detach('da-real-gedit', f1);
    for (const id of [...browserRows.map((x) => 'da-real-' + x), 'da-real-gedit', 'da-real-adhoc']) records.delete(id);
    keeper.registry = saved;
  }

  // r2 (finding 3): a HUMAN's dialog-launched browser that is NOT one of the registry's two rows — Chrome,
  // Edge, Brave, a flatpak / snap Chromium, a wrapper that execs into one — is the human's too. The fixture
  // is measured (scripts/fixtures/window-targets/browser-execs.json: the dev box's present browsers + the
  // executables the verifier launched), the registry is the REAL one, controls are real non-browsers
  {
    const REAL = require('../src/desktop-apps.js').DEFAULT_REGISTRY;
    const saved = keeper.registry;
    keeper.registry = () => REAL.map((row) => ({ ...row, args: [...row.args], available: true, path: '/usr/bin/' + row.exec, reason: null, parkedUntil: null }));
    const FX = JSON.parse(fs.readFileSync(path.join(new URL('..', import.meta.url).pathname, 'scripts/fixtures/window-targets/browser-execs.json'), 'utf8'));
    const adhoc = (exec, args = []) => mk('da-r2', { label: String(exec).split('/').pop(), exec, args, pids: { app: 4242, x: null, server: null, wm: null } });
    const execs = [...new Set([...FX.present.map((r) => r.exec), ...FX.named])];
    const missed = execs.filter((e) => !engine.isHumanBrowser(adhoc(e)));
    ok(execs.length >= 20 && missed.length === 0, `r2: every measured browser executable launched ad hoc is the human's (${execs.length}; allowed: ${missed.join(', ') || 'none'})`);
    const missedL = FX.launchers.filter((l) => !engine.isHumanBrowser(adhoc(l.exec, l.args)));
    ok(FX.launchers.length >= 5 && missedL.length === 0, `r2: …through a launcher too — flatpak run / snap run / env (allowed: ${missedL.map((l) => [l.exec, ...l.args].join(' ')).join('; ') || 'none'})`);
    const exes = [...new Set(FX.present.map((r) => r.exe).filter(Boolean))];
    ok(exes.length >= 3 && verdictOf(exes.every((x) => require('../src/desktop-apps.js').browserLaunchVerdict({ exec: '/home/u/bin/web', exe: x }).by === 'process')), `r2: the RUNNING binaries a wrapper execs into are browsers by process (${exes.map((x) => x.split('/').pop()).join(', ')})`);
    const wrong = FX.controls.filter((c) => engine.isHumanBrowser(adhoc(c.exec, c.args)));
    ok(FX.controls.length >= 10 && wrong.length === 0, `r2 CONTROL: real non-browsers stay attachable — gedit, xterm, chromium-thumbnailer, infobrowser (GNU info), flatpak Thunderbird… (refused: ${wrong.map((c) => c.exec).join(', ') || 'none'})`);
    // r3 (browser finding 4): the verifier's ~80-shape sweep found niche bare-exec browsers and `env` with a
    // VALUE-taking option (`env -u FOO google-chrome` read `FOO` as the program) treated as attachable
    {
      const DA = require('../src/desktop-apps.js');
      const niche = ['surf', 'luakit', 'nyxt', 'dillo', 'netsurf', 'netsurf-gtk3', 'min', 'otter-browser', 'basilisk', 'icecat', 'cromite', 'zen', 'zen-bin', '/opt/zen/zen-bin', 'start-tor-browser', '/usr/lib/firefox/firefox.real'];
      const missedN = niche.filter((e) => !engine.isHumanBrowser(adhoc(e)));
      ok(missedN.length === 0, `r3: the niche browsers the verifier's sweep let through are the human's (${niche.length}; allowed: ${missedN.join(', ') || 'none'})`);
      const envs = [['-u', 'FOO', 'google-chrome'], ['--unset', 'FOO', 'google-chrome'], ['--unset=FOO', 'brave-browser'], ['-C', '/tmp', 'chromium'], ['--chdir', '/tmp', 'firefox'], ['-a', 'web', 'microsoft-edge'], ['-S', 'A=1 google-chrome --incognito'], ['--split-string=chromium --x'], ['-i', 'PATH=/x', '--', 'chromium']];
      const missedE = envs.filter((a) => !engine.isHumanBrowser(adhoc('env', a)));
      ok(missedE.length === 0, `r3: \`env\` with a value-taking option (-u / --unset / -C / --chdir / -a / -S / --split-string) still names the browser it runs (allowed: ${missedE.map((a) => a.join(' ')).join('; ') || 'none'})`);
      const ctl = [['env', ['-u', 'google-chrome', 'gedit']], ['env', ['-C', '/opt/google/chrome', 'xterm']], ['arc', []], ['minidlna', []], ['surfraw', []], ['netsurfer', []], ['chromium-thumbnailer', []], ['infobrowser', []]];
      const wrongC = ctl.filter(([e, a]) => engine.isHumanBrowser(adhoc(e, a)));
      ok(wrongC.length === 0 && DA.launchedProgram('env', ['-u', 'google-chrome', 'gedit']) === 'gedit', `r3 CONTROL: a browser NAME as an option's value is not the program (\`env -u google-chrome gedit\` runs gedit); \`arc\` (on Linux an archiver — the Arc browser has no Linux build), surfraw, chromium-thumbnailer stay attachable (refused: ${wrongC.map(([e, a]) => [e, ...a].join(' ')).join('; ') || 'none'})`);
      // NEGATIVE CONTROL: the r2 env parse (every `-x` skipped alone) in a patched copy reads `FOO` as the program
      const dsrc = fs.readFileSync(require.resolve('../src/desktop-apps.js'), 'utf8');
      const r2d = dsrc.replace("if (b === 'env') return envProgram(a);", "if (b === 'env') { for (let i = 0; i < a.length; i++) { if (a[i].startsWith('-')) continue; if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(a[i])) continue; return a[i]; } return null; }");
      const dm = { exports: {} }; new Function('module', 'exports', 'require', r2d)(dm, dm.exports, require('module').createRequire(require.resolve('../src/desktop-apps.js')));
      ok(r2d !== dsrc && dm.exports.launchedProgram('env', ['-u', 'FOO', 'google-chrome']) === 'FOO' && !dm.exports.browserLaunchVerdict({ exec: 'env', args: ['-u', 'FOO', 'google-chrome'] }).browser, 'r3 NEGATIVE CONTROL: the r2 `env` parse (patched copy) takes the -u value FOO for the program — the verifier\'s shape passed');
    }
    // the machine's own present browsers, live (SKIP with evidence where the box has none of them)
    const here = FX.present.filter((r) => r.exec.startsWith('/usr/') || r.exec.startsWith('/opt/') || r.exec.startsWith('/snap/')).filter((r) => fs.existsSync(r.exec));
    if (!here.length) skip(`r2: none of the fixture's browsers is installed here (${FX.present.map((r) => r.exec).join(', ')})`);
    else ok(verdictOf(here.every((r) => engine.isHumanBrowser(adhoc(r.exec)))), `r2: this machine's installed browsers (${here.map((r) => r.exec).join(', ')}) are refused by the exec the human would type`);
    // the verifier's first repro, end to end — lane E: unshared it is refused and unlisted; shared it is a MARKED target
    records.set('da-r2-chrome', mk('da-r2-chrome', { label: 'google-chrome', exec: '/usr/bin/google-chrome', pids: { app: 4242, x: null, server: null, wm: null } }));
    const ec = await err(() => engine.attach('da-r2-chrome', f1));
    const lc = await engine.list(f1);
    ok(gateOf(ec) && ec.code === 'not_exposed' && !engine.leaseOf('da-r2-chrome') && !lc.targets.some((r) => r.handle === 'da-r2-chrome'), 'r2: `vibespace-window attach` on an unshared dialog-launched google-chrome ⇒ not_exposed, no lease, not listed', ec && ec.message);
    engine.grantReach('da-r2-chrome', { kind: 'session', id: 's1' });
    const lc2 = await engine.list(f1);
    ok(gateOf(lc2.targets.some((r) => r.handle === 'da-r2-chrome' && r.browser === true)) && engine.attach('da-r2-chrome', f1).browser === true, 'r2 → D4: shared, the same google-chrome is listed and attached, marked as the user\'s browser (the classification decides the MARK now)');
    engine.detach('da-r2-chrome', f1);
    // the RUNNING process decides a wrapper nobody can name: a copy of the system shell named `chrome` (what
    // /opt/google/chrome/google-chrome execs into) behind an exec called `my-web` — and `gedit` the control.
    // A SHELL copy blocked in its `read` builtin: one process, no child to orphan (a multicall coreutils
    // `sleep` refuses to run under another name — measured on this box)
    const PD = path.join(dir, 'r2-proc'); fs.mkdirSync(PD, { recursive: true });
    const shBin = fs.realpathSync('/bin/sh');
    const kids = [];
    const runAs = (name) => { const b = path.join(PD, name); fs.copyFileSync(shBin, b); fs.chmodSync(b, 0o755); const c = require('child_process').spawn(b, ['-c', 'read x'], { stdio: ['pipe', 'ignore', 'ignore'] }); kids.push(c); ownedPids.add(c.pid); return c.pid; };
    try {
      const chromePid = runAs('chrome'), geditPid = runAs('gedit');
      for (let i = 0; i < 40 && !((procExeOwned(chromePid) || '').endsWith('/chrome') && (procExeOwned(geditPid) || '').endsWith('/gedit')); i++) await new Promise((r) => setTimeout(r, 25));
      ok(verdictOf((procExeOwned(chromePid) || '').endsWith('/r2-proc/chrome')), 'r2: (the fixture process runs, /proc/<pid>/exe names it `chrome`)', procExeOwned(chromePid));
      records.set('da-r2-wrap', mk('da-r2-wrap', { label: 'my-web', exec: path.join(PD, 'my-web'), args: ['--profile', 'mine'], pids: { app: chromePid, x: null, server: null, wm: null } }));
      records.set('da-r2-sh', mk('da-r2-sh', { label: 'sh', exec: 'sh', args: ['-c', `exec ${path.join(PD, 'chrome')} 600`], pids: { app: chromePid, x: null, server: null, wm: null } }));
      records.set('da-r2-ctl', mk('da-r2-ctl', { label: 'my-editor', exec: path.join(PD, 'my-editor'), pids: { app: geditPid, x: null, server: null, wm: null } }));
      ok(gateOf(engine.isHumanBrowser(records.get('da-r2-wrap'))) && verdictOf(engine.isHumanBrowser(records.get('da-r2-sh'))), 'r2: a wrapper the human typed (`my-web`, `sh -c "exec …/chrome"`) is classified by the binary its RUNNING app process is (/proc/<pid>/exe)');
      engine.grantReach('da-r2-ctl', { kind: 'session', id: 's1' });
      ok(!engine.isHumanBrowser(records.get('da-r2-ctl')) && engine.attach('da-r2-ctl', f1).handle === 'da-r2-ctl', 'r2 CONTROL: the same wrapper shape running a non-browser (`gedit`) is not classified a browser (and, shared, attaches)');
      engine.detach('da-r2-ctl', f1);
    } finally { for (const c of kids) { try { c.kill('SIGKILL'); } catch { /* gone */ } } }
    // NEGATIVE CONTROL: the r1 engine (patched copy: no name / process verdict) lets the human's Chrome through
    {
      const ep = require.resolve('../src/server/window-targets-engine.js');
      const src = fs.readFileSync(ep, 'utf8');
      const r1src = src.replace('return M.browserLaunchVerdict({ exec: rec.exec, args: rec.args, exe: appExe(rec) }).browser;', 'return false;');
      const m = { exports: {} };
      new Function('module', 'exports', 'require', '__dirname', '__filename', r1src)(m, m.exports, require('module').createRequire(ep), path.dirname(ep), ep);
      const e1 = m.exports.create({ keeper, dataDir: path.join(dir, 'r1-engine'), env: () => base, activeSessions: sessions, wt, bins: { xdotool: null, gdbus: null }, log: { warn() { } }, procExe: () => null });
      ok(r1src !== src && !e1.isHumanBrowser(adhoc('/usr/bin/google-chrome')) && !e1.isHumanBrowser(adhoc('flatpak', ['run', 'org.chromium.Chromium'])) && verdictOf(e1.isHumanBrowser(adhoc('/usr/bin/chromium'))), 'r2 NEGATIVE CONTROL: the r1 rule (patched copy) allows google-chrome and a flatpak Chromium — only a registry row\'s own exec was caught');
    }
    for (const id of ['da-r2-chrome', 'da-r2-wrap', 'da-r2-sh', 'da-r2-ctl']) records.delete(id);
    keeper.registry = saved;
  }

  // ── §4r THE ACTIONS RUNNER'S SHAPE, CONSTRUCTED ON EVERY BOX (mirror red on 2.369.181) ──
  // The mirror (ubuntu-latest: no gi binding, no a11y bus, no xdotool, no DISPLAY) answered two legs with codes this box
  // never produced: the refusal's CODE depended on WHICH capability was missing. Here the runner's environment is built
  // deliberately — PATH = an empty dir, DISPLAY / WAYLAND_DISPLAY / the session bus / XDG_RUNTIME_DIR unset — and the tree
  // made unreachable four ways (the reason varies per shape; the evidence line proves each shape is what it says). The two
  // mirror legs must answer ONE code in all four, with no probe for the precondition. A patched copy restoring the pre-fix
  // order (the ref check after the probe, the helper's code passed through) is the NEGATIVE CONTROL: it answers the machine.
  console.log('§4r the Actions runner\'s shape, constructed here (PATH empty, DISPLAY and the buses unset, the tree unreachable four ways)');
  {
    const emptyBin = path.join(dir, 'runner-shape-bin'); fs.mkdirSync(emptyBin, { recursive: true });
    const runnerEnv = { HOME: dir, LANG: 'C.UTF-8', PATH: emptyBin }; // no DISPLAY, no WAYLAND_DISPLAY, no DBUS_SESSION_BUS_ADDRESS, no XDG_RUNTIME_DIR
    const fakeR = (name, body) => { const p = path.join(dir, name); fs.writeFileSync(p, body); return p; };
    const SHAPES = [
      { name: 'no python3 on PATH', python: 'python3', helper: undefined, code: 'python3_missing' },
      { name: 'python3 without the gi binding (the helper\'s own import refusal, as on ubuntu-latest)', python: process.execPath, helper: fakeR('rs-nogi.js', `process.stdout.write(JSON.stringify({ ok: false, code: 'a11y_unavailable', why: "python3 gi Atspi not importable: No module named 'gi' (constructed)" }) + '\\n'); process.exit(3);`), code: 'a11y_unavailable' },
      { name: 'libatspi dying with no accessibility bus (dbind abort, exit 134)', python: process.execPath, helper: fakeR('rs-abort.js', `process.stderr.write("dbind-ERROR **: AT-SPI: Couldn't connect to accessibility bus. Is at-spi-bus-launcher running? (constructed)\\n"); process.exit(134);`), code: 'helper_error' },
      { name: 'the helper file missing', python: process.execPath, helper: path.join(dir, 'rs-no-such-helper.py'), code: 'helper_missing' },
    ];
    records.set('da-rs', mk('da-rs', { label: 'Runner shape', pids: { app: 2 ** 22 + 44, x: null, server: null, wm: null }, startedAt: 1 }));
    records.set('da-rs2', mk('da-rs2', { label: 'Runner shape 2', pids: { app: 2 ** 22 + 45, x: null, server: null, wm: null }, startedAt: 1 }));
    /** One shape through an engine (`M` = the engine module: the real one, or the control's copy). */
    const runShape = async (M, sh, tag) => {
      let spawns = 0;
      const count = (fn) => (...a) => { spawns++; return fn(...a); };
      const wtR = { ...WT, probeA11y: count(WT.probeA11y), snapshotTarget: count(WT.snapshotTarget), runHelper: count(WT.runHelper), actOnNode: count(WT.actOnNode), focusedNode: count(WT.focusedNode) };
      const mkR = () => M.create({ keeper, dataDir: path.join(dir, `runner-shape-${tag}`), env: () => runnerEnv, activeSessions: sessions, wt: wtR, bins: { xdotool: null, gdbus: null }, python: sh.python, ...(sh.helper !== undefined ? { helper: sh.helper } : {}), log: { warn() { }, log() { } }, modeProbeMs: 0 });
      const eR = mkR();
      eR.grantReach('da-rs', { kind: 'session', id: 's1' }); eR.grantReach('da-rs2', { kind: 'session', id: 's2' });
      eR.attach('da-rs', f1);
      const s0 = spawns;
      const click = await err(() => eR.act('da-rs', f1, { verb: 'click', ref: '@e1' }));
      const type = await err(() => eR.act('da-rs', f1, { verb: 'type', ref: '@e3', text: 'x' }));
      const preSpawns = spawns - s0;
      const snap = await err(() => eR.snapshot('da-rs', f1));
      const am = await eR.attachWithMode('da-rs2', f2);
      const mi = eR.modeInfo('da-rs');
      // B-a38d: `type` with no ref on the window attach resolved to pixels (keys), then a RESTART — a second engine over
      // the same data dir keeps the share and the lease, never the resolution — and the same type again
      const typeBefore = await err(() => eR.act('da-rs2', f2, { verb: 'type', text: 'x' }));
      eR.storesLanded();   // a restart in one process: the last life's owed window writes land first (the store writer's own door — r5361)
      eR.shutdown();
      const eR2 = mkR();
      const typeAfter = await err(() => eR2.act('da-rs2', f2, { verb: 'type', text: 'x' }));
      const miAfter = eR2.modeInfo('da-rs2');
      eR2.shutdown();
      return { click, type, preSpawns, snap, am, mi, typeBefore, typeAfter, miAfter };
    };
    const outs = [];
    for (const sh of SHAPES) {
      const pr = await WT.probeA11y({ env: runnerEnv, python: sh.python, ...(sh.helper !== undefined ? { helper: sh.helper } : {}) });
      ok(!pr.ok && pr.code === sh.code, `shape "${sh.name}": evidence — the probe, asked in this environment, answers ${pr.ok ? 'YES' : pr.code} (${String(pr.why || '').slice(0, 110)})`);
      const o = await runShape(ENGINE, sh, sh.code);
      outs.push(o);
      ok(gateOf(o.click) && o.click.code === 'ref_unknown' && gateOf(o.type) && o.type.code === 'ref_unknown' && o.preSpawns === 0, `  ${sh.code}: click @e1 / type @e3 before any snapshot ⇒ ref_unknown with NO probe spawned (${o.click && o.click.code} / ${o.type && o.type.code}, spawns ${o.preSpawns})`);
      ok(gateOf(o.snap) && o.snap.code === 'mode_pixels' && o.snap.resolvedMode === 'pixels' && gateOf(o.snap.reason) && o.snap.reason.code === sh.code && gateOf(String(o.snap.message).includes(`unreachable here (${sh.code}:`)) && o.mi.resolved === 'pixels' && verdictOf(o.mi.why.includes(sh.code)), `  ${sh.code}: the auto snapshot ⇒ mode_pixels naming the reason it saw, the resolution recorded (${o.snap && o.snap.code}: ${o.snap && String(o.snap.message).slice(0, 120)})`);
      ok(o.am.mode.resolved === 'pixels' && gateOf(o.am.mode.why.includes(`(${sh.code}:`)) && verdictOf(/^vibespace-window screenshot /.test(o.am.next)), `  ${sh.code}: attach resolves auto to pixels naming the reason, and points at screenshot (${o.am.mode.why.slice(0, 110)})`);
      ok(gateOf(o.typeBefore) && o.typeBefore.code === 'no_injection_backend' && gateOf(o.typeAfter) && o.typeAfter.code === 'no_injection_backend' && o.miAfter.resolved === 'pixels' && verdictOf(o.miAfter.why.includes(`(${sh.code}:`)), `  ${sh.code}: B-a38d — \`type\` with no ref after a RESTART acts as the resolved mode (pixels ⇒ keys; no xdotool here), exactly as before it (${o.typeBefore && o.typeBefore.code} → ${o.typeAfter && o.typeAfter.code}; re-resolved: ${o.miAfter.resolved})`);
    }
    const restartCodes = new Set(outs.map((o) => o.typeAfter && o.typeAfter.code));
    ok(restartCodes.size === 1 && verdictOf(restartCodes.has('no_injection_backend')), `B-a38d THE LAW after a restart: ${SHAPES.length} missing capabilities, ONE code for \`type\` with no ref (${[...restartCodes].join(', ')})`);
    const codes = new Set(outs.flatMap((o) => [o.click && o.click.code, o.type && o.type.code, o.snap && o.snap.code]));
    const reasons = new Set(outs.map((o) => o.snap && o.snap.reason && o.snap.reason.code));
    ok(codes.size === 2 && gateOf(codes.has('ref_unknown')) && gateOf(codes.has('mode_pixels')) && reasons.size === SHAPES.length, `THE LAW: ${SHAPES.length} different missing capabilities, ONE code per call (${[...codes].join(', ')}); the reasons differ (${[...reasons].join(', ')})`);
    // a caller's error is never folded: a helper answering bad-request under auto passes its own code through
    {
      const badReq = fakeR('rs-badreq.js', `process.stdout.write(JSON.stringify({ ok: false, code: 'bad-request', why: 'constructed caller error' }) + '\\n');`);
      const eB = ENGINE.create({ keeper, dataDir: path.join(dir, 'runner-shape-badreq'), env: () => runnerEnv, activeSessions: sessions, wt: WT, bins: { xdotool: null, gdbus: null }, python: process.execPath, helper: badReq, log: { warn() { }, log() { } }, modeProbeMs: 0 });
      eB.grantReach('da-rs', { kind: 'session', id: 's1' }); eB.attach('da-rs', f1);
      const bq = await err(() => eB.snapshot('da-rs', f1));
      ok(gateOf(bq) && bq.code === 'bad-request', `the fold is bounded to TREE_UNREACHABLE: a helper's bad-request under auto stays bad-request (${bq && bq.code})`);
      eB.shutdown();
    }
    // NEGATIVE CONTROL: the pre-fix order in a patched copy (outside the tree) answers the MACHINE in the same shapes
    {
      const srcE = fs.readFileSync(require.resolve('../src/server/window-targets-engine.js'), 'utf8');
      const pre = srcE.replace(/\n[^\n]*refEntry\(\); \/\/ PRECONDITION-BEFORE-PROBE\n/, '\n').replace("reachRecord(rec.id).mode === 'auto' && WT.treeUnreachable(r)) {", "reachRecord(rec.id).mode === 'auto' && false) {");
      ok(pre !== srcE && !/PRECONDITION-BEFORE-PROBE/.test(pre) && verdictOf(/mode === 'auto' && false\) \{/.test(pre)), 'control: the patch applies (the ref check back after the probe, the helper\'s code passed through)');
      const Mpre = require(MUTW.write('src/server/window-targets-engine.js', pre, 'prefix-order'));
      const ctl = [];
      for (const sh of SHAPES) ctl.push({ sh, o: await runShape(Mpre, sh, `ctl-${sh.code}`) });
      const said = ctl.map(({ sh, o }) => `${sh.code}: click ${o.click && o.click.code} (spawns ${o.preSpawns}), snapshot ${o.snap && o.snap.code}`).join('; ');
      ok(gateOf(ctl.every(({ o }) => o.click && o.click.code === 'mode_pixels' && o.preSpawns > 0)) && verdictOf(ctl.every(({ sh, o }) => o.snap && o.snap.code === sh.code)), `NEGATIVE CONTROL: the pre-fix order answers the machine — the mirror's red reproduced (${said})`);
    }
    // B-a38d NEGATIVE CONTROL: without the pre-road probe, `type` with no ref after the restart asks the tree and answers the MACHINE
    {
      const srcE = fs.readFileSync(require.resolve('../src/server/window-targets-engine.js'), 'utf8');
      const noProbe = srcE.replace(/\n[^\n]*if \(!body\.ref && rr && rr\.mode === 'auto' && !resolutions\.get\(rec\.id\)\) \{ await ensureResolved\(rec\); held\(\); rr = reachRecord\(rec\.id\); \}\n/, '\n');
      ok(noProbe !== srcE, 'B-a38d control: the patch applies (the pre-road probe removed)');
      const Mnp = require(MUTW.write('src/server/window-targets-engine.js', noProbe, 'a38d-noprobe'));
      const ctl = [];
      for (const sh of SHAPES) ctl.push({ sh, o: await runShape(Mnp, sh, `a38d-${sh.code}`) });
      ok(verdictOf(ctl.every(({ sh, o }) => o.typeAfter && o.typeAfter.code === sh.code)), `B-a38d NEGATIVE CONTROL: without the probe the restarted type answers the machine (${ctl.map(({ sh, o }) => `${sh.code} → ${o.typeAfter && o.typeAfter.code}`).join('; ')})`);
    }
    for (const id of ['da-rs', 'da-rs2']) records.delete(id);
  }

  const express = require('express');
  // ── §5 LANE E: reach, the mode, the pixel road, the request, the human routes ──
  console.log('§5 LANE E — reach + the share mode + the pixel road + the request + the human routes');
  {
    const groupsOfMap = { s1: [], s2: [] };
    const sess5 = new Map([['s1', { agentToken: 'vsst_aaaa', _browserKey: 'bk-11111111', name: 'alpha', backend: 'claude', backendSessionId: 'conv-a' }], ['s2', { agentToken: 'vsst_bbbb', _browserKey: 'bk-22222222', name: 'beta', backend: 'codex', backendSessionId: 'conv-b' }], ['s3', { agentToken: 'vsst_cccc', name: 'fresh' }], ['sh', { name: 'a shell', backend: 'shell' }]]);
    const bc5 = [];
    const e5 = ENGINE.create({ keeper, dataDir: path.join(dir, 'lane-e'), env: () => base, activeSessions: sess5, wt, bins: real ? real.bins : { xdotool: null, gdbus: null }, log: { warn() { }, log() { } }, procExe: procExeOwned, groupsOf: (s, id) => groupsOfMap[id] || [], broadcast: (m) => bc5.push(m), modeProbeMs: 400 });
    const a = e5.factsForToken('vsst_aaaa'), b = e5.factsForToken('vsst_bbbb');
    records.set('da-e1', mk('da-e1', { label: 'Notes E', startedAt: 1 }));
    // mirror red on 2.369.181: a pid NO box can hand out (Linux pid_max ≤ 2^22) — the old 4243 may be any process here,
    // an app on this desktop's bus included, so the mode legs below could only run where §3 had no fixture (`!real`)
    const NO_SUCH_PID = 2 ** 22 + 43;
    records.set('da-e2', mk('da-e2', { label: 'Other E', pids: { app: NO_SUCH_PID, x: null, server: null, wm: null }, startedAt: 1 }));
    // a Task Group joined LATER reaches the window (membership is asked at every verb — D2)
    e5.grantReach('da-e1', { kind: 'group', id: 'task-ops', name: 'Ops' });
    ok((await err(() => e5.attach('da-e1', b))).code === 'not_exposed', 'a group row: a session NOT in the group is refused not_exposed');
    groupsOfMap.s2 = ['task-ops'];
    const lb = await e5.list(b);
    ok(gateOf(lb.targets.some((r) => r.handle === 'da-e1' && r.via === 'group')) && e5.attach('da-e1', b).handle === 'da-e1', 'the moment the session joins the group it lists (via group) and attaches — "every session of the group, live now or later"');
    ok(verdictOf(bc5.some((m) => m.type === 'window-reach-updated' && m.reach.some((v) => v.handle === 'da-e1' && v.rows[0].principal.kind === 'group'))), 'every share change is broadcast (window-reach-updated) — the multi-client law');
    // revoke mid-lease: the holder loses its lease NOW, its next verb is not_exposed, the audit names it
    groupsOfMap.s2 = [];
    ok((await err(() => e5.snapshot('da-e1', b))).code === 'not_exposed' && !e5.leaseOf('da-e1'), 'leaving the group mid-lease: the next verb answers not_exposed and the lease is dropped there');
    e5.grantReach('da-e1', { kind: 'session', id: 's2' });
    e5.attach('da-e1', b);
    const rv = e5.revokeReach('da-e1', { kind: 'session', id: 'codex:conv-b' });
    ok(gateOf(rv.revoked.changed) && rv.revoked.leaseDropped === true && !e5.leaseOf('da-e1') && rv.rows.length === 1 && rv.rows[0].principal.kind === 'group', 'REVOKE while it holds the lease: its row goes, its lease goes AT ONCE (the group row stays — only its own row)');
    const afterRevoke = await err(() => e5.act('da-e1', b, { verb: 'key', chord: 'Return' }));
    ok(gateOf(afterRevoke) && afterRevoke.code === 'not_exposed', 'the holder\'s next verb: not_exposed');
    const aud5 = async () => { await e5.auditWritten(); return fs.readFileSync(e5.auditFile, 'utf8').trim().split('\n').map((l) => JSON.parse(l)); };
    ok(gateOf((await aud5()).some((l) => l.verb === 'lease-dropped' && l.by === 'user' && /revoked/.test(l.why))) && verdictOf((await aud5()).some((l) => l.verb === 'reach-revoke' && l.by === 'user')), 'the audit names the revoke and the dropped lease (by:user)');
    // lane grants-unify — «除了»: the window shared with the group, one member LEFT OUT while it holds the lease
    {
      groupsOfMap.s2 = ['task-ops'];
      e5.attach('da-e1', b);
      const ex = e5.setReachExcept('da-e1', [{ kind: 'session', id: 's2' }]);
      ok(gateOf(ex.excepted.changed) && ex.excepted.leaseDropped === true && !e5.leaseOf('da-e1') && ex.except.length === 1 && ex.except[0].id === 'conv-b', '«除了»: leaving a group member OUT while it holds the lease drops the lease AT ONCE (a narrowing is a revoke); the exception is stored under its conversation key');
      const xe = await err(() => e5.attach('da-e1', b));
      ok(gateOf(xe) && xe.code === 'excepted' && verdictOf(xe.message.includes(RE.EXCEPTED_SENTENCE)), 'the member left out is refused `excepted` BY NAME — the exception and where the user lifts it');
      ok(!(await e5.list(b)).targets.some((r) => r.handle === 'da-e1'), '…and the window is not listed to it');
      const own = e5.grantReach('da-e1', { kind: 'session', id: 's2' });
      ok(own.except.length === 0 && e5.attach('da-e1', b).handle === 'da-e1', 'sharing with the member BY NAME lifts its exception (its own row counts; it cannot be both)');
      e5.detach('da-e1', b);
      const conflict = await err(() => e5.setReachExcept('da-e1', [{ kind: 'session', id: 's2' }]));
      ok(gateOf(conflict) && conflict.code === 'except_conflicts', 'a member shared with by name cannot also be left out (except_conflicts)');
      e5.revokeReach('da-e1', { kind: 'session', id: 's2' });
      const row = e5.reachOf('da-e1').rows.find((r) => r.principal.kind === 'group');
      ok(gateOf(row) && verdictOf(row.live.some((x) => x.sessionId === 's2')), '(the group row reaches s2 again once nothing leaves it out)');
      groupsOfMap.s2 = [];
    }
    // the opener exception in the engine, D6 in the engine: two sessions, two windows, both acting, a cross act refused
    e5.grantReach('da-e1', { kind: 'session', id: 's1' });
    e5.grantReach('da-e2', { kind: 'session', id: 's2' });
    e5.grantReach('da-e1', { kind: 'session', id: 's2' }); e5.grantReach('da-e2', { kind: 'session', id: 's1' }); // both agents reach both windows — the LEASE is what separates them
    e5.attach('da-e1', a); e5.attach('da-e2', b);
    const cross = await err(() => e5.act('da-e1', b, { verb: 'click', at: '1,1' }));
    ok(gateOf(cross) && cross.code === 'not_attached' && e5.leaseOf('da-e1').sessionId === 's1' && e5.leaseOf('da-e2').sessionId === 's2', 'D6: two agents hold two windows at once; one acting on the OTHER\'s window is not_attached (one holder per window)');
    // THE MODE TABLE at the engine (D7)
    e5.setShareMode('da-e1', 'pixels');
    const snapPx = await err(() => e5.snapshot('da-e1', a));
    const refPx = await err(() => e5.act('da-e1', a, { verb: 'click', ref: '@e1' }));
    const typePx = await err(() => e5.act('da-e1', a, { verb: 'type', ref: '@e1', text: 'x' }));
    ok(snapPx.code === 'mode_pixels' && snapPx.message === RE.PIXELS_SENTENCE && refPx.code === 'mode_pixels' && typePx.code === 'mode_pixels', 'a PIXEL share refuses snapshot / click @ref / type @ref by the owner\'s sentence — before any helper call');
    const keyPx = await err(() => e5.act('da-e1', a, { verb: 'key', chord: 'Return' }));
    ok(keyPx === null || keyPx.code !== 'mode_pixels', `…while the pixel verbs pass the mode gate (key: ${keyPx ? keyPx.code : 'ok'})`);
    ok(verdictOf((await aud5()).some((l) => l.verb === 'mode-changed' && l.from === 'auto' && l.to === 'pixels' && l.by === 'user' && l.sessionId === 's1')), 'the switch took effect at the holder\'s NEXT verb, audited mode-changed auto → pixels (by:user)');
    e5.setShareMode('da-e1', 'auto');
    const am = await e5.attachWithMode('da-e2', b);
    const e2resolved = am.mode.resolved;
    ok(am.mode.mode === 'auto' && e2resolved === 'pixels' && verdictOf(/no accessibility tree|unreachable here/.test(am.mode.why)), `attach resolves AUTO by a probe of the app's tree and says why (${e2resolved}: ${am.mode.why})`);
    // mirror red on 2.369.181: this leg ran only without §3's fixture, and there the helper's own code leaked through
    // (a11y_unavailable on the runner). It runs on EVERY box now: the reason differs (no app on this bus / the tree
    // unreachable there), the code does not
    const sn2 = await err(() => e5.snapshot('da-e2', b));
    ok(gateOf(sn2) && sn2.code === 'mode_pixels' && sn2.resolvedMode === 'pixels' && gateOf(String(sn2.message).startsWith(e5.modeInfo('da-e2').why)) && verdictOf(/no accessibility tree|unreachable here/.test(sn2.message)), `an auto window with no tree: the snapshot (the probe) is refused mode_pixels naming why (${sn2 && sn2.code}: ${sn2 && String(sn2.message).slice(0, 160)})`);
    // the scroll verb's refusals (no backend here, or a bad direction)
    const sc = await err(() => e5.act('da-e2', b, { verb: 'scroll', direction: 'sideways' }));
    ok(gateOf(sc) && verdictOf(['bad-request', 'no_injection_backend'].includes(sc.code)), `scroll: a bad direction / no backend is refused by name (${sc && sc.code})`);
    ok(verdictOf(await WT.injectClick({ bins: { xdotool: '/bin/true' }, xenv: {}, x: 1, y: 1, button: 4 }).then((r) => r.code === 'bad-request' && /the wheel is/.test(r.why))), 'click --button 4 is refused by name (M8: a coerced wheel button became a LEFT click)');
    ok((await WT.injectClick({ bins: { xdotool: '/bin/true' }, xenv: {}, x: 1, y: 1, button: 4 })).code === 'bad-request' && (await WT.injectScroll({ bins: { xdotool: '/bin/true' }, xenv: {}, direction: 'down', by: 99 })).code === 'bad-request' && (await WT.injectType({ bins: { xdotool: '/bin/true' }, xenv: {}, text: '' })).code === 'bad-request', 'the pixel road refuses a wheel button on click, > 20 notches, an empty type — by name');
    const stubArgs = [];
    const fakeBin = path.join(dir, 'fake-xdotool.sh'); fs.writeFileSync(fakeBin, `#!/bin/sh\nprintf '%s\\n' "$@" >> ${JSON.stringify(path.join(dir, 'xdotool.args'))}\n`); fs.chmodSync(fakeBin, 0o755);
    await WT.injectClick({ bins: { xdotool: fakeBin }, xenv: {}, x: 5, y: 6 }); await WT.injectKey({ bins: { xdotool: fakeBin }, xenv: {}, chord: WT.parseChord('Return'), focus: { x: 1, y: 2 } }); await WT.injectType({ bins: { xdotool: fakeBin }, xenv: {}, text: '--help me', replace: true }); await WT.injectScroll({ bins: { xdotool: fakeBin }, xenv: {}, x: 3, y: 4, direction: 'down', by: 2 });
    const argv = fs.readFileSync(path.join(dir, 'xdotool.args'), 'utf8').split('\n');
    stubArgs.push(...argv);
    ok(!argv.includes('--sync') && gateOf(argv.join(' ').includes('mousemove 5 6 click 1')) && verdictOf(argv.join(' ').includes('mousemove 1 2 key --clearmodifiers Return')), 'M9: no `--sync` on any pointer move (a move to the CURRENT point waited 7 s, and the second key in a row failed)');
    ok(gateOf(argv.join(' ').includes('key --clearmodifiers ctrl+a type --clearmodifiers --delay 12 -- --help me')) && verdictOf(argv.join(' ').includes('mousemove 3 4 click --repeat 2 --delay 20 5')), 'type is ONE argv item after `--` (never read as an option), --replace selects first; scroll = button 5 × N at the point');
    // the pixel road on the REAL fixture window: a keeper that names its windows ⇒ screenshot in WINDOW coordinates, --at mapped
    if (!real) skip(`the pixel-road legs on a real window need §3's fixture display, and here: ${realMissing}`);
    else {
      const DD = require('../src/desktop-display.js');
      const kWin = { ...keeper, windows: async (id) => { const x = keeper.x11EnvFor(id); const r = await DD.enumerateWindows({ display: x.DISPLAY, authFile: x.XAUTHORITY, env: x }); return { ok: r.ok, windows: (r.windows || []).filter((w) => w.mapped !== false && w.w > 1 && w.h > 1).map((w) => ({ id: w.id, title: w.name, cls: w.cls, instance: w.instance, x: w.x, y: w.y, w: w.w, h: w.h, mapped: w.mapped, depth: w.depth })) }; } };
      const ePx = ENGINE.create({ keeper: kWin, dataDir: path.join(dir, 'lane-e-px'), env: () => base, activeSessions: sess5, wt, bins: real.bins, log: { warn() { }, log() { } }, procExe: procExeOwned });
      ePx.grantReach('da-one', { kind: 'session', id: 's1' });
      ePx.setShareMode('da-one', 'pixels');
      ePx.attach('da-one', a);
      const shot = await ePx.screenshot('da-one', a);
      const plan = RE.pixelPlan((await kWin.windows('da-one')).windows);
      ok(shot.coords === 'window' && shot.w === plan.w && shot.h === plan.h && shot.originX === plan.origin.x && shot.blank === false && fs.readFileSync(shot.file).slice(0, 8).toString('hex') === '89504e470d0a1a0a', `screenshot = the fixture window's OWN pixels, ${shot.w}x${shot.h} at origin ${shot.originX},${shot.originY}, window coordinates, not blank`);
      try { fs.unlinkSync(shot.file); } catch { }
      if (!real.hasInjection) skip('xdotool absent — the mapped point click cannot run here');
      else {
        const tree = await WT.snapshotTarget({ pids: [real.pid], env: base });
        const canvas = tree.ok && tree.snapshot.nodes.find((n) => n.role === 'drawing area');
        const labelOf = (sn) => (sn.snapshot.nodes.find((n) => n.role === 'label' && /^canvas/.test(n.name || '')) || {}).name;
        const before = labelOf(tree);
        if (!canvas || !canvas.bounds) skip('the fixture canvas has no bounds in this GTK\'s tree');
        else {
          const at = `${Math.round(canvas.bounds.x + canvas.bounds.w / 2 - plan.origin.x)},${Math.round(canvas.bounds.y + canvas.bounds.h / 2 - plan.origin.y)}`;
          const pc = await ePx.act('da-one', a, { verb: 'click', at });
          let after = before;
          for (let i = 0; i < 20 && after === before; i++) { await sleep(150); const s2 = await WT.snapshotTarget({ pids: [real.pid], env: base }); after = s2.ok ? labelOf(s2) : after; }
          ok(pc.did.coords === 'window' && after !== before && verdictOf(/^canvas click \d+ at/.test(after || '')), `a PIXEL-mode click --at ${at} (a pixel of the screenshot) is mapped through the origin and lands on the canvas (${before} → ${after})`);
        }
        const out = await err(() => ePx.act('da-one', a, { verb: 'click', at: `${plan.w + 5},1` }));
        ok(gateOf(out) && out.code === 'outside_window', 'a point outside the window\'s image ⇒ outside_window (never clamped)');
      }
      ePx.shutdown();
    }
    // a Scale ▸ relaunch mints a NEW id (`replacedBy` on the old record): the share FOLLOWS the successor, then the old one is pruned
    records.set('da-rel1', mk('da-rel1', { label: 'Relaunched', startedAt: 1 }));
    e5.grantReach('da-rel1', { kind: 'session', id: 's1' });
    e5.setShareMode('da-rel1', 'pixels');
    records.set('da-rel1', { ...records.get('da-rel1'), state: 'exited', replacedBy: 'da-rel2' });
    records.set('da-rel2', mk('da-rel2', { label: 'Relaunched', startedAt: 2 }));
    const carried = e5.reachOf('da-rel2');
    ok(gateOf(carried) && carried.mode === 'pixels' && carried.rows.length === 1 && carried.rows[0].principal.id === 'conv-a' && verdictOf((await aud5()).some((l) => l.verb === 'reach-carried' && l.from === 'da-rel1' && l.handle === 'da-rel2')), 'a relaunched window KEEPS its share: the record follows `replacedBy` to the successor (mode and rows), audited reach-carried');
    records.set('da-rel3', mk('da-rel3', { label: 'Gone' })); e5.grantReach('da-rel3', { kind: 'session', id: 's1' }); records.set('da-rel3', { ...records.get('da-rel3'), state: 'exited' });
    const rc = e5.reconcile({ graceMs: 60000 });
    e5.storesLanded();   // B-574d browser-stores: the pruned share on disk before the file is read
    ok(rc.pruned >= 1 && !JSON.parse(fs.readFileSync(e5.reachFile, 'utf8')).windows['da-rel3'] && verdictOf(JSON.parse(fs.readFileSync(e5.reachFile, 'utf8')).windows['da-rel2']), 'a share lives as long as its window: reconcile prunes the ended one (the carried one stays)');
    for (const id of ['da-rel1', 'da-rel2', 'da-rel3']) records.delete(id);
    // LANE E VERIFY (2026-09-25, the verifier's minor — a reach leak across an await) + VERIFY R2 (2026-09-25, M1 / L4 /
    // L5): a revoke / a group left / a takeover / the tier-3 switch going off that lands WHILE a verb awaits (a probe, the
    // helper, the backend probe, the grab) stops it — nothing is injected, no tree or image is handed over, no "attached"
    // answered with the lease gone; an injection ALREADY RUNNING is cancelled by the takeover / the dropped lease (L5).
    // DETERMINISTIC: the fake wt fires the user's act at the START of a named await (`at`), never on a timer race.
    // M1 (r2): the re-check is pinned PER SITE — every `held()` / `heldOrUnlink(` / `stillHeld(` call in the engine is
    // grep-derived (printed), and a patched copy with only THAT call removed must turn at least one leg red (a site
    // annotated `// no-await-before` is redundant by construction and listed as such, its claim checked in the source).
    {
      const STEP_MS = 2;
      const acts = [], killed = [];
      let trigger = null, injectMs = 2, a11yUp = true, deskOn = true, injectMode = null, injUp = true, focusNone = false, unseen = false;
      const arm = (name) => { if (trigger && !trigger.fired && trigger.at === name) { trigger.fired = true; if (trigger.delayMs) setTimeout(trigger.fire, trigger.delayMs); else trigger.fire(); } };
      const step = async (name) => { arm(name); await sleep(STEP_MS); };
      const snapD = { apps: [], nodes: [{ ref: '@e1', pid: 4242, path: [0], role: 'push button', name: 'Go', actions: ['click'], editable: false, states: [] }, { ref: '@e2', pid: 4242, path: [1], role: 'entry', name: 'Field', actions: [], editable: true, states: ['editable'] }, { ref: '@e3', pid: 4242, path: [2], role: 'entry', name: 'Web field', actions: [], editable: false, states: ['editable'] }], census: { nodes: 3 }, unreadable: [], truncated: false, budget: 400, callTimeoutMs: 1, ms: 1, nodesPerSec: 1 };
      /** an injection that runs `injectMs` unless the lease cancels it (L5) — it records that it STARTED and that it was killed */
      // r3 F2: `injectMode = 'timeout'` hands a type to the REAL primitive with a fake xdotool that sleeps past a forced
      // 150 ms limit — the timeout kill + the release pass are the shipped ones, the answer is afterKill's own shape
      const sleepXdo = path.join(dir, 'xdo-sleep-timeout.sh');
      fs.writeFileSync(sleepXdo, '#!/bin/sh\ncase " $* " in *" keyup "*) exit 0;; esac\nexec sleep 5\n'); fs.chmodSync(sleepXdo, 0o755);
      const injection = (tag) => (o) => { acts.push(tag); arm(tag);
        if (injectMode === 'timeout' && tag === 'type-keys') return WT.injectType({ bins: { xdotool: sleepXdo, locale: null }, xenv: { PATH: process.env.PATH }, text: o.text, timeout: 150, signal: o.signal });
        return new Promise((res) => { const tm = setTimeout(() => res({ ok: true, did: { verb: tag, backend: 'xtest' } }), injectMs); if (o && o.signal) o.signal.addEventListener('abort', () => { clearTimeout(tm); killed.push(tag); res({ ok: false, code: 'inject_failed', why: 'cancelled (test)', cancelled: true, partial: true, released: { ok: true, via: 'test' } }); }, { once: true }); }); };
      const sleeper = spawn('sleep', ['120'], { stdio: 'ignore' }); children.add(sleeper); // a live pid for the tier-3 row
      const wtD = { ...WT,
        probeA11y: async () => { await step('probeA11y'); return a11yUp ? { ok: true, apps: 1 } : { ok: false, apps: 0, why: 'the bus is down (test)' }; },
        runHelper: async () => ({ ok: true, apps: [{ pid: sleeper.pid, name: 'Race desk app', children: 1 }] }),
        snapshotTarget: async () => { await step('snapshotTarget'); return { ok: true, snapshot: snapD, refs: WT.refTableOf(snapD) }; },
        focusedNode: async () => { await step('focusedNode'); return { ok: true, node: focusNone ? null : snapD.nodes[1] }; },
        probeInputBackends: async () => { await step('probeInputBackends'); return injUp ? { rows: [], injection: { backend: 'xtest' }, ours: true } : { rows: [{ backend: 'xtest', available: false, why: 'xdotool not on PATH (test)' }], injection: null, ours: true }; },
        displayGeometry: async () => ({ ok: false }),
        screenshotDisplay: async ({ out }) => { await step('screenshotDisplay'); fs.writeFileSync(out, 'png'); return { ok: true, w: 10, h: 10, x: 0, y: 0, bytes: 3 }; },
        showWindows: async ({ frames }) => { acts.push('show-window'); unseen = false; return { ok: true, mapped: frames }; }, // lane window-frames: the corral of a window nobody looked at
        windowShot: async ({ out }) => { await step('windowShot'); fs.writeFileSync(out, 'png'); return { ok: true, w: 10, h: 10, lit: 7, bytes: 3 }; },
        probeScreenCastPortal: async () => { await step('probeScreenCastPortal'); return { ok: false, screenCast: false }; },
        injectClick: injection('click-at'), injectKey: injection('key'), injectScroll: injection('scroll'),
        // a text takes its TURN first (a named await), then the engine's last look and its focus (`aim`), then the keys (r16355 (2))
        injectType: async (o) => { acts.push('turn'); await step('turn'); if (o.aim) await o.aim(); return injection('type-keys')(o); },
        focusNode: async () => { acts.push('focus'); await step('focusNode'); return { ok: true, did: {} }; },
        actOnNode: async (o) => { acts.push(o.verb); if (o.verb === 'text') { await step('textRead'); return { ok: true, did: { verb: 'text', bytes: 5, cut: false, text: 'hello' }, ms: 1 }; } return { ok: true, did: { action: 'click' }, ms: 1 }; }, // r1852: the text verb's helper read is a named await (a race leg fires there)
      };
      const recD = { id: 'da-race', label: 'Race', exec: 'x', state: 'ready', display: ':98', pids: { app: 4242 }, backend: 'vnc-display', startedAt: Date.now(), readyAt: Date.now() };
      // r3390 (line 665, the window reconcile over a held desktop-apps.json): the keeper answers as desktop-serve does while its record
      // file is HELD (held() true, its records gone from memory) — `raceHeld`, set only by the 'store-held' act below
      let raceHeld = false;
      const keeperD = { listApps: () => (raceHeld ? [] : [recD]), get: (id) => (!raceHeld && id === recD.id ? recD : null), sessionPids: () => [4242], x11EnvFor: () => ({ DISPLAY: ':98' }), held: () => raceHeld };
      // the app's own windows (the plan the screenshot composes — the xpra rung's road; the grab is the delayed windowShot)
      // lane window-frames: `unseen` = nobody has looked at it (its corral unmapped) — on the xpra rung, the one that keeps a corral
      const keeperW = { ...keeperD, get: (id) => { const r = keeperD.get(id); return r && unseen ? { ...r, backend: 'xpra' } : r; }, windows: async () => { const w = { id: 7, title: 'Race', cls: 'race', x: 0, y: 0, w: 10, h: 10, mapped: !unseen, frame: 8 }; await step('windows'); return { ok: true, windows: [w] }; } };
      const sessD = new Map([['s1', { agentToken: 'vsst_race', name: 'alpha', backend: 'claude', backendSessionId: 'conv-race' }]]);
      const groupsD = { s1: [] };
      let groupsThrow = false;
      let shiftD = 0;   // B-a64a (主开发 r9146): the engines' clock seam — the real clock moved on by shiftD ms (0 everywhere but its two legs)
      const fakeXdoD = path.join(dir, 'fake-xdotool-desk.sh'); fs.writeFileSync(fakeXdoD, '#!/bin/sh\ncase "$1" in search) echo 4242;; getwindowgeometry) printf "WIDTH=10\\nHEIGHT=10\\n";; esac\n'); fs.chmodSync(fakeXdoD, 0o755);
      const fakeFf = path.join(dir, 'fake-ffmpeg.sh'); fs.writeFileSync(fakeFf, '#!/bin/sh\nfor a; do last="$a"; done\nprintf png > "$last"\n'); fs.chmodSync(fakeFf, 0o755);
      const DESKM = require('../src/window-desktop.js');
      let subSeq = 0;
      // lane window-frames: a stream's process stood in for — its first picture is a named await, as a grab is (its own suite: test-window-stream)
      const streamD = { folder: async () => ({ ok: true, dir: path.join(dir, 'stream-mem') }), sweep: async () => ({}), start: () => { let gone = null; return { gone: new Promise((r) => { gone = r; }), plan() { }, end() { acts.push('stream-over'); gone({ pictures: 3, why: 'asked' }); }, ready: step('firstPicture').then(() => ({ ok: true, w: 10, h: 10 })) }; } };
      const mkD = (M, sub, extra = {}) => M.create({ keeper: keeperD, dataDir: path.join(dir, sub), env: () => ({}), activeSessions: sessD, wt: wtD, bins: { xdotool: '/bin/true' }, log: { warn() { }, log() { } }, now: () => Date.now() + shiftD, groupsOf: (s0, id) => { if (groupsThrow) throw new Error('EIO task-groups.json (test)'); return groupsD[id] || []; }, modeProbeMs: 400, ...extra });
      /** the three engines a module is judged with: this machine's windows, one whose keeper names its windows, the tier-3 class */
      const enginesOf = (M, tag) => {
        const sub = `race-${tag}-${++subSeq}`;
        return { sub, plain: mkD(M, sub), win: mkD(M, sub + '-w', { keeper: keeperW, streamParts: streamD }), desk: mkD(M, sub + '-d', { serverSetting: (k) => (k === DESKM.SETTING_KEY ? deskOn : undefined), userEnv: () => ({ PATH: process.env.PATH, DISPLAY: ':1', XDG_SESSION_TYPE: 'x11' }), bins: { xdotool: fakeXdoD, ffmpeg: fakeFf, gdbus: null } }) };
      };
      const fD = { sessionId: 's1', session: sessD.get('s1'), browserKey: null, name: 'alpha' };
      const P = { kind: 'session', id: 's1' }, PG = { kind: 'group', id: 'task-race' };
      const shotsIn = (E) => { const d = path.join(path.dirname(E.auditFile), 'window-shots'); return fs.existsSync(d) ? fs.readdirSync(d).length : 0; };
      /** bring an engine to a known state: the share (session or group row), the mode, the lease, refs from a tree snapshot */
      async function prep(E, { mode = 'auto', via = 'session', refs = false } = {}) {
        trigger = null; a11yUp = true; injectMs = 2; groupsThrow = false; injectMode = null; injUp = true; focusNone = false; unseen = false;
        E.handback({ handle: 'da-race', viewerId: 'v-race', cause: 'explicit' });
        groupsD.s1 = via === 'group' ? ['task-race'] : [];
        E.grantReach('da-race', via === 'group' ? PG : P);
        E.revokeReach('da-race', via === 'group' ? P : PG);
        if (refs) { E.setShareMode('da-race', 'tree'); E.attach('da-race', fD); await E.snapshot('da-race', fD); }
        E.setShareMode('da-race', mode);
        E.attach('da-race', fD);
        acts.length = 0; killed.length = 0;
      }
      const USER = {
        revoke: (E) => () => E.revokeReach('da-race', P),
        'group-left': () => () => { groupsD.s1 = []; },
        takeover: (E) => () => E.takeover({ handle: 'da-race', viewerId: 'v-race', holderAlive: true }),
        'switch-off': () => () => { deskOn = false; },
        // r3 F1: the SAME session gives the window up and takes it back while the verb awaits (a NEW lease object), then
        // the user takes over 100 ms into the injection that follows
        'reattach+takeover': (E) => () => { E.detach('da-race', fD); E.attach('da-race', fD); trigger = { at: 'type-keys', fire: USER.takeover(E), delayMs: 100, fired: false }; },
        // r3 F1: the USER changes their mind (revoke, share again) and the agent re-attaches while the verb awaits, then takes over
        'reshare+takeover': (E) => () => { E.revokeReach('da-race', P); E.grantReach('da-race', P); E.attach('da-race', fD); trigger = { at: 'type-keys', fire: USER.takeover(E), delayMs: 100, fired: false }; },
        // r3390: desktop-apps.json HELD lands while the verb awaits — the engine's reconcile tick runs over it (the boot's, or the
        // 30 s one), then the file reads again before the verb resumes: a held store names no window gone
        'store-held': (E) => () => { raceHeld = true; try { E.reconcile({ graceMs: 0 }); } finally { raceHeld = false; } },
        none: () => () => { },
      };
      /** THE LEGS — each names the await its user act lands in and what must hold after */
      const LEGS = [
        { name: 'click --at: a revoke while the input probe awaits ⇒ not_exposed, nothing injected', prep: { mode: 'pixels' }, at: 'probeInputBackends', user: 'revoke', run: (E) => E.act('da-race', fD, { verb: 'click', at: '1,1' }), want: (o, E) => o.code === 'not_exposed' && o.acts.length === 0 && !E.leaseOf('da-race') },
        { name: 'click @ref behind an auto probe that resolves TREE: a revoke during the probe ⇒ not_exposed, no do_action', prep: { mode: 'auto', refs: true }, at: 'probeA11y', user: 'revoke', run: (E) => E.act('da-race', fD, { verb: 'click', ref: '@e1' }), want: (o) => o.code === 'not_exposed' && !o.acts.includes('do_action') },
        { name: 'click @ref behind an auto probe that resolves PIXELS: a revoke during the probe ⇒ not_exposed (never the mode, nor why, to a revoked session)', prep: { mode: 'auto', refs: true }, a11yDown: true, at: 'probeA11y', user: 'revoke', run: (E) => E.act('da-race', fD, { verb: 'click', ref: '@e1' }), want: (o) => o.code === 'not_exposed' },
        { name: 'snapshot: a revoke during the traversal ⇒ not_exposed, the tree never handed over', prep: { mode: 'tree' }, at: 'snapshotTarget', user: 'revoke', run: (E) => E.snapshot('da-race', fD), want: (o) => o.code === 'not_exposed' && !o.answered },
        { name: 'r1852 (B-4be3\'s text verb): a revoke during the helper\'s READ of a node\'s text ⇒ not_exposed, the text DROPPED (never handed over to the revoked session)', prep: { mode: 'tree', refs: true }, at: 'textRead', user: 'revoke', run: (E) => E.act('da-race', fD, { verb: 'text', ref: '@e1' }), want: (o) => o.code === 'not_exposed' && !o.answered && o.acts.includes('text') },
        { name: 'attachWithMode: a revoke during its mode probe ⇒ not_exposed, never "attached" with the lease gone', prep: { mode: 'auto' }, at: 'probeA11y', user: 'revoke', run: async (E) => { E.detach('da-race', fD); return E.attachWithMode('da-race', fD); }, want: (o, E) => o.code === 'not_exposed' && !E.leaseOf('da-race') },
        { name: 'key: the Task Group LEFT while the input probe awaits ⇒ not_exposed, no key', prep: { mode: 'pixels', via: 'group' }, at: 'probeInputBackends', user: 'group-left', run: (E) => E.act('da-race', fD, { verb: 'key', chord: 'Return' }), want: (o) => o.code === 'not_exposed' && o.acts.length === 0 },
        { name: 'type (tree, the focused node): a takeover while the focused node is read ⇒ window_paused, nothing typed', prep: { mode: 'tree' }, at: 'focusedNode', user: 'takeover', run: (E) => E.act('da-race', fD, { verb: 'type', text: 'hello' }), want: (o) => o.code === 'window_paused' && o.acts.length === 0 },
        { name: 'B-a38d: type with no ref under an auto share NO probe resolved yet (a restart), the probe resolving PIXELS on a display with no injection backend: a revoke during the probe ⇒ not_exposed — never the backend verdict to a revoked session', prep: { mode: 'auto' }, a11yDown: true, noInject: true, at: 'probeA11y', user: 'revoke', run: (E) => E.act('da-race', fD, { verb: 'type', text: 'hello' }), want: (o) => o.code === 'not_exposed' && o.acts.length === 0 },
        { name: 'B-a38d: type with no ref (tree), nothing focused: a revoke while the focused node is read ⇒ not_exposed — never no_focused_node to a revoked session', prep: { mode: 'tree' }, noFocus: true, at: 'focusedNode', user: 'revoke', run: (E) => E.act('da-race', fD, { verb: 'type', text: 'hello' }), want: (o) => o.code === 'not_exposed' && o.acts.length === 0 },
        { name: 'scroll (pixels): a revoke while the input probe awaits ⇒ not_exposed, no wheel (r2 M1)', prep: { mode: 'pixels' }, at: 'probeInputBackends', user: 'revoke', run: (E) => E.act('da-race', fD, { verb: 'scroll', direction: 'down' }), want: (o) => o.code === 'not_exposed' && o.acts.length === 0 },
        { name: 'type with no ref under a PIXEL share (keys): a revoke while the input probe awaits ⇒ not_exposed, no keys (r2 M1)', prep: { mode: 'pixels' }, at: 'probeInputBackends', user: 'revoke', run: (E) => E.act('da-race', fD, { verb: 'type', text: 'hello' }), want: (o) => o.code === 'not_exposed' && o.acts.length === 0 },
        { name: 'type @ref into a field editable by STATE (focus through the tree, then keys): a revoke during the input probe ⇒ not_exposed, the field never focused (r2 M1)', prep: { mode: 'tree', refs: true }, at: 'probeInputBackends', user: 'revoke', run: (E) => E.act('da-race', fD, { verb: 'type', ref: '@e3', text: 'hello' }), want: (o) => o.code === 'not_exposed' && o.acts.length === 0 },
        { name: 'r16355 (2): type @ref that WAITS FOR ITS TURN: a revoke while it waits ⇒ not_exposed, the field never focused, no keys', prep: { mode: 'tree', refs: true }, at: 'turn', user: 'revoke', run: (E) => E.act('da-race', fD, { verb: 'type', ref: '@e3', text: 'hello' }), want: (o) => o.code === 'not_exposed' && o.acts.join() === 'turn' },
        { name: '…a revoke DURING the focus ⇒ not_exposed, no keys after it (r2 M1)', prep: { mode: 'tree', refs: true }, at: 'focusNode', user: 'revoke', run: (E) => E.act('da-race', fD, { verb: 'type', ref: '@e3', text: 'hello' }), want: (o) => o.code === 'not_exposed' && !o.acts.includes('type-keys') },
        { name: 'screenshot (the display grab): a revoke during the grab ⇒ not_exposed, the image DELETED', prep: { mode: 'pixels' }, at: 'screenshotDisplay', user: 'revoke', run: (E) => E.screenshot('da-race', fD), want: (o) => o.code === 'not_exposed' && o.shotsAfter === o.shotsBefore },
        { name: 'screenshot (the app\'s own windows, a keeper that names them): a revoke during the window grab ⇒ not_exposed, the image DELETED (r2 M1)', engine: 'win', prep: { mode: 'pixels' }, at: 'windowShot', user: 'revoke', run: (E) => E.screenshot('da-race', fD), want: (o) => o.code === 'not_exposed' && o.shotsAfter === o.shotsBefore },
        { name: 'lane window-frames: a STREAM, a revoke while its first picture is taken ⇒ not_exposed, its process ended, nothing handed over', engine: 'win', prep: { mode: 'pixels' }, at: 'firstPicture', user: 'revoke', run: (E) => E.stream('da-race', fD, {}), want: (o) => o.code === 'not_exposed' && !o.answered && o.acts.includes('stream-over') },
        { name: '…a TAKEOVER while it runs ⇒ its pictures stop in that same turn, and the end says window_paused', engine: 'win', prep: { mode: 'pixels' }, at: 'firstPicture', delayMs: 30, user: 'takeover', run: async (E) => { const r = await E.stream('da-race', fD, {}); const end = await Promise.race([r.done, sleep(400).then(() => ({ code: 'still running' }))]); r.stop(); throw Object.assign(new Error('the end'), { code: end.code }); }, want: (o) => o.code === 'window_paused' && o.acts.includes('stream-over') },
        { name: 'lane window-frames: a program nobody has looked at — a REVOKE while its window list is read ⇒ not_exposed, NOTHING mapped on its display', engine: 'win', unseen: true, prep: { mode: 'pixels' }, at: 'windows', user: 'revoke', run: (E) => E.screenshot('da-race', fD), want: (o) => o.code === 'not_exposed' && o.acts.length === 0 && o.shotsAfter === o.shotsBefore },
        { name: 'lane window-frames: …a TAKEOVER while the list is read for a key ⇒ window_paused, nothing mapped, no key', engine: 'win', unseen: true, prep: { mode: 'pixels' }, at: 'windows', user: 'takeover', run: (E) => E.act('da-race', fD, { verb: 'key', chord: 'Return' }), want: (o) => o.code === 'window_paused' && o.acts.length === 0 },
        { name: 'lane window-frames: …the same on the window\'s OWN handle ⇒ window_paused by that name (never a word about the window list), nothing mapped', engine: 'win', unseen: true, prep: { mode: 'pixels' }, at: 'windows', user: 'takeover', run: (E) => E.screenshot('da-race.w7', fD), want: (o) => o.code === 'window_paused' && o.acts.length === 0 },
        { name: 'screenshot on the user\'s OWN desktop (tier 3): the switch going off during the capture ⇒ desktop_consent_off, the image DELETED (r2 M1)', engine: 'desk', at: 'probeScreenCastPortal', user: 'switch-off', run: (E) => E.screenshot(`dw-${sleeper.pid}`, fD), want: (o) => o.code === 'desktop_consent_off' && o.shotsAfter === o.shotsBefore },
        { name: 'L5: a TAKEOVER 100 ms into a running type CANCELS it — window_paused, did.partial, the child killed, the lease kept', prep: { mode: 'pixels' }, injectMs: 400, at: 'type-keys', delayMs: 100, user: 'takeover', run: (E) => E.act('da-race', fD, { verb: 'type', text: 'a long text the agent is typing' }), want: (o, E) => o.code === 'window_paused' && o.did && o.did.partial === true && o.killed.join() === 'type-keys' && o.acts.join() === 'turn,type-keys' && o.ms < 350 && !!E.leaseOf('da-race') },
        { name: 'L5: a REVOKE 100 ms into a running scroll cancels it — not_exposed, did.partial, the child killed, the lease gone', prep: { mode: 'pixels' }, injectMs: 400, at: 'scroll', delayMs: 100, user: 'revoke', run: (E) => E.act('da-race', fD, { verb: 'scroll', direction: 'down', by: 20 }), want: (o, E) => o.code === 'not_exposed' && o.did && o.did.partial === true && o.killed.join() === 'scroll' && o.ms < 350 && !E.leaseOf('da-race') },
        { name: 'r3 F1: the same session DETACHES + RE-ATTACHES while the input probe awaits, then a TAKEOVER 100 ms into the running type ⇒ window_paused, did.partial, the child killed, the lease kept (the act is the WINDOW\'s, not the old lease object\'s)', prep: { mode: 'pixels' }, injectMs: 400, at: 'probeInputBackends', user: 'reattach+takeover', run: (E) => E.act('da-race', fD, { verb: 'type', text: 'a long text the agent is typing' }), want: (o, E) => o.code === 'window_paused' && o.did && o.did.partial === true && o.killed.join() === 'type-keys' && o.acts.join() === 'turn,type-keys' && o.ms < 350 && !!E.leaseOf('da-race') },
        { name: 'r3 F1: the user REVOKES + SHARES AGAIN and the agent RE-ATTACHES while the input probe awaits, then a TAKEOVER 100 ms into the running type ⇒ window_paused, did.partial, the child killed, the lease kept', prep: { mode: 'pixels' }, injectMs: 400, at: 'probeInputBackends', user: 'reshare+takeover', run: (E) => E.act('da-race', fD, { verb: 'type', text: 'a long text the agent is typing' }), want: (o, E) => o.code === 'window_paused' && o.did && o.did.partial === true && o.killed.join() === 'type-keys' && o.acts.join() === 'turn,type-keys' && o.ms < 350 && !!E.leaseOf('da-race') },
        { name: 'r3390 (line 665): desktop-apps.json HELD while a snapshot awaits its traversal — the reconcile tick that meets the hold keeps the lease and the share (an unread store names no window gone), the tree handed over', prep: { mode: 'tree' }, at: 'snapshotTarget', user: 'store-held', run: (E) => E.snapshot('da-race', fD), want: (o, E) => o.code === null && !!o.answered && !!E.leaseOf('da-race') },
        { name: 'r3 F4: `list` — a revoke while its input-backend probe awaits ⇒ the window is NOT in the answer (the row is never handed over one await late)', prep: { mode: 'pixels' }, at: 'probeInputBackends', user: 'revoke', run: (E) => E.list(fD), want: (o) => o.code === null && !!o.answered && Array.isArray(o.answered.targets) && !o.answered.targets.some((r) => r.handle === 'da-race') },
      ];
      async function runLeg(Es, leg) {
        const E = Es[leg.engine || 'plain'];
        if (leg.engine === 'desk') { trigger = null; deskOn = true; await E.list(fD); try { E.attach(`dw-${sleeper.pid}`, fD); } catch { } acts.length = 0; killed.length = 0; }
        else await prep(E, leg.prep || {});
        if (leg.a11yDown) a11yUp = false;
        if (leg.noInject) injUp = false;
        if (leg.noFocus) focusNone = true;
        if (leg.unseen) unseen = true;
        if (leg.injectMs) injectMs = leg.injectMs;
        if (leg.injectMode) injectMode = leg.injectMode;
        const shotsBefore = shotsIn(E);
        trigger = { at: leg.at, fire: USER[leg.user](E), delayMs: leg.delayMs || 0, fired: false };
        const t0 = Date.now();
        let code = null, answered = null, did = null, threw = null;
        try { answered = await leg.run(E); } catch (e) { code = e.code || null; did = e.did || null; threw = e; }
        const out = { code, answered, did, acts: [...acts], killed: [...killed], ms: Date.now() - t0, fired: !!(trigger && trigger.fired), shotsBefore, shotsAfter: shotsIn(E), threw: threw && !threw.code ? String(threw.message || threw) : null };
        trigger = null;
        await E.auditWritten();   // B-574d U1: the leg's audit lines landed before its want reads them (lastAudit)
        return { ...out, pass: out.fired && !!leg.want(out, E) };
      }
      // the REAL engine: every leg green
      const Er = enginesOf(ENGINE, 'real');
      for (const leg of LEGS) { const o = await runLeg(Er, leg); ok(verdictOf(o.pass), leg.name, { code: o.code, acts: o.acts, killed: o.killed, did: o.did, ms: o.ms, fired: o.fired, shots: [o.shotsBefore, o.shotsAfter], threw: o.threw }); }
      await Er.plain.auditWritten();
      const aud = fs.readFileSync(Er.plain.auditFile, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
      ok(aud.filter((l) => l.code === 'not_exposed' && l.by === 'reach').length >= 8, 'every stopped verb is audited by:reach not_exposed');
      ok(gateOf(aud.some((l) => l.cancelled === true && l.partial === true && l.by === 'inject' && l.code === 'window_paused')) && verdictOf(aud.some((l) => l.cancelled === true && l.partial === true && l.code === 'not_exposed')), 'L5: a cancelled injection is audited by:inject {cancelled, partial} with the refusal that stopped it');
      // the linearization's other side: a tree act whose synchronous part ran before the revoke finishes (it ran before the revoke);
      // r1623: the app's own handle's door answers synchronously, so no await stands in front of that part
      await prep(Er.plain, { mode: 'tree', refs: true });
      const pre = Er.plain.act('da-race', fD, { verb: 'click', ref: '@e1' }); Er.plain.revokeReach('da-race', P);
      const preR = await pre.then((r) => r, (e) => ({ code: e.code }));
      ok(preR.ok === true && gateOf(acts.includes('do_action')) && !Er.plain.leaseOf('da-race'), 'an act that RAN before the revoke stands — a tree act\'s synchronous part (its re-check and its call) runs wholly before a revoke made in the same tick (r1623: linearized, never across) — and the lease is gone for the next verb');
      // L4 (r2): the Task Group store THROWS while a group row holds the window — the verb is refused BY NAME, the lease is KEPT
      const l4 = async (E) => {
        await prep(E, { mode: 'tree', via: 'group' });
        await E.auditWritten();
        const from = fs.readFileSync(E.auditFile, 'utf8').trim().split('\n').length; // judge only this leg's audit lines
        groupsThrow = true;
        let code = null; try { await E.snapshot('da-race', fD); } catch (e) { code = e.code; }
        const kept = !!E.leaseOf('da-race');
        // B-a64a (r9146): the same holder, the store still unreadable 61 s on (the engines' clock seam) — refused by the bound's own
        // code, the lease KEPT; back to the real clock at once
        shiftD = 61 * 1000; let boundCode = null; try { await E.snapshot('da-race', fD); } catch (e) { boundCode = e.code; } const boundKept = !!E.leaseOf('da-race'); shiftD = 0;
        E.grantReach('da-race', { kind: 'session', id: 'codex:someone-else' });
        const rv = E.revokeReach('da-race', { kind: 'session', id: 'codex:someone-else' });
        await E.auditWritten();
        const a = fs.readFileSync(E.auditFile, 'utf8').trim().split('\n').slice(from).map((l) => JSON.parse(l));
        groupsThrow = false;
        return { code, kept, boundCode, boundKept, keptAfterRevoke: !!E.leaseOf('da-race') && rv.revoked.leaseDropped === false, byStore: a.some((l) => l.code === 'reach_unreadable' && l.by === 'store'), byUser: a.some((l) => l.verb === 'lease-dropped' && l.by === 'user' && /revoked/.test(l.why)) };
      };
      const u = await l4(Er.plain);
      ok(u.code === 'reach_unreadable' && gateOf(u.kept) && gateOf(u.byStore) && !u.byUser, `L4: a THROWING group store ⇒ the verb refused reach_unreadable (by name), the lease KEPT, audited by:store — never "exposure revoked by the user" (${JSON.stringify(u)})`);
      ok(verdictOf(u.keptAfterRevoke), 'L4: a revoke of an UNRELATED principal during the fault leaves the group-held lease alone');
      ok(u.boundCode === 'reach_unread_bound' && verdictOf(u.boundKept), `L4 (B-a64a, 主开发 r9146): the store still unreadable 61 s on — the holder's verb refused reach_unread_bound (its own words, never a revoke's), the lease KEPT (${u.boundCode}, kept ${u.boundKept})`);
      await prep(Er.plain, { mode: 'tree', via: 'group' });
      groupsThrow = true;
      const lst = await Er.plain.list(fD);
      groupsThrow = false;
      ok(lst.reachUnreadable === 1 && gateOf(/could not be read/.test(lst.note)) && !lst.targets.some((r) => r.handle === 'da-race'), `L4: \`list\` during the fault counts the undecidable window and says so, never lists it (${lst.reachUnreadable}; ${lst.note.slice(0, 90)}…)`);
      let det = null; groupsThrow = true; try { det = Er.plain.detach('da-race', fD); } catch (e) { det = { code: e.code }; } groupsThrow = false;
      ok(gateOf(det) && det.detached === true, 'L4: giving a window up (detach) never waits on the store');
      // r3 F2: an injection its own TIMEOUT killed carries its progress like a cancelled one — `did` {partial, released}
      // on the thrown refusal AND on the audit line (the route / CLI read `did`); forced through the REAL primitive
      const lastAudit = (E) => { const ls = fs.readFileSync(E.auditFile, 'utf8').trim().split('\n'); return JSON.parse(ls[ls.length - 1]); };
      const F2LEG = { name: 'r3 F2: an injection killed by its TIMEOUT (the real primitive, a forced 150 ms limit) answers inject_failed WITH did {partial, released} and the audit line says partial — never a bare error', prep: { mode: 'pixels' }, injectMode: 'timeout', at: 'type-keys', user: 'none', run: (E) => E.act('da-race', fD, { verb: 'type', text: 'a text its limit cuts short' }),
        want: (o, E) => { const l = lastAudit(E); return o.code === 'inject_failed' && !!o.did && o.did.partial === true && !o.did.cancelled && o.did.verb === 'type' && !!o.did.released && o.did.released.ok === true && l.by === 'inject' && l.code === 'inject_failed' && l.partial === true && !!l.released && l.released.ok === true; } };
      { const o = await runLeg(Er, F2LEG); ok(verdictOf(o.pass), F2LEG.name, { code: o.code, did: o.did, ms: o.ms, last: lastAudit(Er.plain) }); }
      // r3 F5: the launch audit during a store fault — a Task Group row nobody was FOUND in while a membership read threw is
      // UNDECIDED, never "unmatched" (the r2 fold counted the very group the store could not read as nobody's)
      const f5 = async (E) => {
        await prep(E, { mode: 'tree' });
        const launchOf = async () => (await E.auditWritten(), fs.readFileSync(E.auditFile, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((l) => l.verb === 'reach-launch').pop());
        const share = { principals: [PG, { kind: 'session', id: 'claude:conv-ended', name: 'gone' }], mode: 'auto' };
        groupsThrow = true;
        let view = null; try { view = E.shareAtLaunch('da-race', share); } finally { groupsThrow = false; }
        const during = await launchOf();
        E.shareAtLaunch('da-race', share);
        const clear = await launchOf();
        const gRow = view && view.rows.find((r) => r.principal.kind === 'group');
        return { during: { unmatched: during.unmatched, undecided: during.undecided }, clear: { unmatched: clear.unmatched, undecided: clear.undecided }, groupRowUndecided: !!(gRow && gRow.undecided) };
      };
      const f5r = await f5(Er.plain);
      ok(f5r.during.unmatched === 1 && f5r.during.undecided === 1 && gateOf(f5r.groupRowUndecided) && f5r.clear.unmatched === 2 && f5r.clear.undecided === 0, `r3 F5: during a store fault the launch audit counts the group row UNDECIDED (1) and only the ended session unmatched (1); the share view marks the row undecided; with the store back the same (empty) group is unmatched (${JSON.stringify(f5r)})`);
      // THROUGH THE ROUTE AND THE CLI (r2): a cancelled act answers its refusal WITH `did.partial` and the CLI says it
      // stopped part-way; reach_unreadable is a 503 and the CLI's wording table has its line
      {
        const appR = express(); appR.use(express.json()); ROUTES.setup({ engine: Er.plain }); appR.use(ROUTES.router);
        const srvR = await new Promise((res) => { const s0 = appR.listen(0, '127.0.0.1', () => res(s0)); });
        const base0 = `http://127.0.0.1:${srvR.address().port}`;
        const CLIW = path.join(repo, 'data/bin/vibespace-window');
        const cliR = (...a) => new Promise((resolve) => execFile(process.execPath, [CLIW, ...a], { env: { PATH: process.env.PATH, HOME: dir, VIBESPACE_API: base0, VIBESPACE_SESSION_TOKEN: 'vsst_race' }, encoding: 'utf8', timeout: 20000 }, (e, stdout, stderr) => resolve({ status: e ? e.code : 0, stdout: String(stdout || ''), stderr: String(stderr || '') })));
        await prep(Er.plain, { mode: 'pixels' }); injectMs = 400;
        trigger = { at: 'type-keys', fire: USER.takeover(Er.plain), delayMs: 100, fired: false };
        const raw = await fetch(`${base0}/api/agent/window/act`, { method: 'POST', headers: { Authorization: 'Bearer vsst_race', 'Content-Type': 'application/json' }, body: JSON.stringify({ handle: 'da-race', verb: 'type', text: 'a long text' }) });
        const rj = await raw.json();
        ok(raw.status === 409 && rj.code === 'window_paused' && gateOf(rj.did) && rj.did.partial === true && rj.did.verb === 'type', `the route answers a cancelled type 409 window_paused WITH did.partial (${raw.status} ${JSON.stringify(rj.did)})`);
        await prep(Er.plain, { mode: 'pixels' }); injectMs = 400;
        trigger = { at: 'type-keys', fire: USER.takeover(Er.plain), delayMs: 100, fired: false };
        const c1 = await cliR('type', 'da-race', 'a long text');
        ok(c1.status === 1 && gateOf(/\[window_paused\]/.test(c1.stderr)) && gateOf(/STOPPED PART-WAY/.test(c1.stderr)) && verdictOf(/after the handback/.test(c1.stderr)), '`vibespace-window type` cut short by a takeover prints [window_paused] and that it STOPPED PART-WAY (look again after the handback)', c1.stderr);
        trigger = null; injectMs = 2;
        // r3 F2 through the route and the CLI: a type its TIMEOUT killed answers 502 inject_failed WITH did.partial
        await prep(Er.plain, { mode: 'pixels' }); injectMode = 'timeout';
        const rawT = await fetch(`${base0}/api/agent/window/act`, { method: 'POST', headers: { Authorization: 'Bearer vsst_race', 'Content-Type': 'application/json' }, body: JSON.stringify({ handle: 'da-race', verb: 'type', text: 'a text its limit cuts short' }) });
        const rjT = await rawT.json();
        ok(rawT.status === 502 && rjT.code === 'inject_failed' && gateOf(rjT.did) && rjT.did.partial === true && !rjT.did.cancelled && gateOf(rjT.did.released) && rjT.did.released.ok === true, `r3 F2: the route answers a TIMEOUT-killed type 502 inject_failed WITH did {partial, released} (${rawT.status} ${JSON.stringify(rjT.did)})`);
        await prep(Er.plain, { mode: 'pixels' }); injectMode = 'timeout';
        const c3 = await cliR('type', 'da-race', 'a text its limit cuts short');
        ok(c3.status === 1 && gateOf(/\[inject_failed\]/.test(c3.stderr)) && gateOf(/STOPPED PART-WAY/.test(c3.stderr)) && verdictOf(/keys it held were released/.test(c3.stderr)), '`vibespace-window type` killed by its time limit prints [inject_failed] and that it STOPPED PART-WAY (the keys it held released)', c3.stderr);
        injectMode = null;
        await prep(Er.plain, { mode: 'tree', via: 'group' });
        groupsThrow = true;
        const u503 = await fetch(`${base0}/api/agent/window/snapshot`, { method: 'POST', headers: { Authorization: 'Bearer vsst_race', 'Content-Type': 'application/json' }, body: JSON.stringify({ handle: 'da-race' }) });
        const uj = await u503.json();
        const c2 = await cliR('snapshot', 'da-race');
        // B-a64a (r9146): 61 s on (the engines' clock seam), still unreadable — the route answers the bound, the CLI prints its line
        shiftD = 61 * 1000;
        const b503 = await fetch(`${base0}/api/agent/window/snapshot`, { method: 'POST', headers: { Authorization: 'Bearer vsst_race', 'Content-Type': 'application/json' }, body: JSON.stringify({ handle: 'da-race' }) });
        const bj = await b503.json();
        const cb = await cliR('snapshot', 'da-race');
        shiftD = 0;
        groupsThrow = false;
        ok(u503.status === 503 && uj.code === 'reach_unreadable' && gateOf(uj.error.includes(RE.REACH_UNREADABLE_SENTENCE)) && !!Er.plain.leaseOf('da-race'), `reach_unreadable through the route: 503, the sentence, the lease kept (${u503.status} ${uj.code})`);
        ok(b503.status === 503 && bj.code === 'reach_unread_bound' && gateOf(String(bj.error || '').includes(RE.REACH_UNREAD_BOUND_SENTENCE)) && !!Er.plain.leaseOf('da-race'), `reach_unread_bound through the route (B-a64a): 503, its sentence, the lease kept (${b503.status} ${bj.code})`);
        ok(cb.status === 1 && gateOf(/\[reach_unread_bound\]/.test(cb.stderr)) && verdictOf(cb.stderr.includes(RE.REACH_UNREAD_BOUND_SENTENCE)), '`vibespace-window snapshot` past the bound prints [reach_unread_bound] and the one sentence (B-a64a)', cb.stderr.slice(-400));
        ok(c2.status === 1 && gateOf(/\[reach_unreadable\]/.test(c2.stderr)) && verdictOf(/could not be read — try again in a moment; nothing was done and your lease \(if you hold one\) is kept/.test(c2.stderr)), '`vibespace-window snapshot` prints [reach_unreadable] and its remedy line', c2.stderr);
        srvR.close();
      }
      for (const E of [Er.plain, Er.win, Er.desk]) E.shutdown();
      // THE PER-SITE CENSUS (r2 M1): every re-check site in the engine, grep-derived
      const srcE = fs.readFileSync(require.resolve('../src/server/window-targets-engine.js'), 'utf8');
      // r3 F4: `list`'s re-check after its last await is a site too — neutered, its answer is the rows decided BEFORE the await (`first`)
      const SITE_KINDS = [
        { re: /\bheld\(\)|\bheldOrUnlink\(rec, facts, [^()]*\)|\bstillHeld\(rec, facts, [^()]*\)/g, neuter: 'leases.get(rec.id)' },
        { re: /\bstillListed\(facts, [^()]*\)/g, neuter: 'first' },
      ];
      const lineAt = (i) => srcE.slice(0, i).split('\n').length;
      const lineText = (i) => srcE.slice(srcE.lastIndexOf('\n', i) + 1, srcE.indexOf('\n', i));
      // r5385 (lane nl-migrations): a `held()` called ON a store-read hold — an engine const bound to HOLD.create, lane lg-recovery's
      // held-store law over window-leases.json / window-reach.json — is that hold's OWN check, not a lease re-check: its law and its reds
      // are test-window-stores-held's (the save, the broadcast, the reconcile and the kill path blind to the hold). Listed and counted
      // apart, never mutated here (its neuter would ask the hold object for a lease map it does not have); the count is pinned below, so
      // a new one is said, never folded in unseen. Every other `held()` (the verbs' own re-check, the keeper's store hold) stays a site
      const HOLD_NAMES = new Set([...srcE.matchAll(/\bconst (\w+) = HOLD\.create\(/g)].map((x) => x[1]));
      const sites = [], defs = [], holdChecks = [];
      for (const kind of SITE_KINDS) for (let m; (m = kind.re.exec(srcE));) {
        const before = srcE.slice(Math.max(0, m.index - 12), m.index);
        const lt = lineText(m.index);
        if (/function $/.test(before) || /return $/.test(before) || /const held = \(\) => /.test(lt)) { defs.push(`L${lineAt(m.index)}`); continue; }
        const recv = /(\w+)\.$/.exec(srcE.slice(Math.max(0, m.index - 40), m.index));
        if (m[0] === 'held()' && recv && HOLD_NAMES.has(recv[1])) { holdChecks.push(`L${lineAt(m.index)} ${recv[1]}.held()`); continue; }
        sites.push({ index: m.index, text: m[0], line: lineAt(m.index), neuter: kind.neuter, annotated: /\/\/ no-await-before\b/.test(lt) });
      }
      sites.sort((x, y) => x.index - y.index);
      console.log(`    re-check sites in the engine (grep-derived): ${sites.map((s0) => `L${s0.line} ${s0.text.replace(/rec, facts, /, '…')}${s0.annotated ? ' [no-await-before]' : ''}`).join(' · ')}; definitions skipped: ${defs.join(', ')}`);
      console.log(`    the store-read holds' own checks (on ${[...HOLD_NAMES].join(', ') || 'none'}; counted apart, never mutated here — test-window-stores-held owns their law): ${holdChecks.join(' · ') || 'none'}`);
      ok(HOLD_NAMES.size === 2 && holdChecks.length === 5, `the store-read holds' own checks are counted APART from the lease re-check sites: ${holdChecks.length} on ${[...HOLD_NAMES].join(', ')} (pinned: a new one is said here, never mutated as a lease re-check)`, holdChecks);
      ok(sites.length >= 15 && verdictOf(sites.some((x) => x.neuter === 'first')), `the census found the re-check sites (${sites.length}, list's own among them — r3 F4) — a census that finds none judges nothing`);
      for (const s0 of sites.filter((x) => x.annotated)) {
        // the claim: no `await` between the nearest preceding re-check and this one (definitions do not count)
        const prev = sites.filter((x) => x.index < s0.index).pop();
        const between = prev ? srcE.slice(prev.index + prev.text.length, s0.index).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '') : ''; // code only — a comment saying "no await" is not an await
        ok(!!prev && !/\bawait\b/.test(between), `L${s0.line} ${s0.text} is REDUNDANT BY CONSTRUCTION (no await since the re-check at L${prev ? prev.line : '?'}) — listed, not mutated`);
      }
      for (const s0 of sites.filter((x) => !x.annotated)) {
        const patched = srcE.slice(0, s0.index) + s0.neuter + srcE.slice(s0.index + s0.text.length);
        const Mx = require(MUTW.write('src/server/window-targets-engine.js', patched, `site-L${s0.line}`));
        const Ex = enginesOf(Mx, `L${s0.line}`);
        let red = null;
        for (const leg of LEGS) { const o = await runLeg(Ex, leg); if (!o.pass) { red = leg.name; break; } }
        for (const E of [Ex.plain, Ex.win, Ex.desk]) E.shutdown();
        ok(!!red, `control L${s0.line} (${s0.text} removed ⇒ ${s0.neuter === 'first' ? 'the rows decided before the await' : 'the unchecked lease'}): a race leg goes RED${red ? ` — "${red.slice(0, 90)}"` : ' — NO leg noticed: this site is unpinned'}`);
      }
      // L4 control: the pre-r2 fold (a throwing store read as "no groups")
      const fold = srcE.replace("...(c.groupsUnreadable ? { unreadable: true } : {}), ", "");   // row B-f7b2: the builder says that the groups could not be read; the engine that forgets it
      ok(fold !== srcE, 'control (L4): the patch applies (a store fault folded into "no groups")');
      const Mf = require(MUTW.write('src/server/window-targets-engine.js', fold, 'foldgroups'));
      const Ef = enginesOf(Mf, 'fold');
      const uf = await l4(Ef.plain);
      ok(!(uf.code === 'reach_unreadable' && uf.kept && uf.byStore && !uf.byUser), `control (L4) FAILS the leg: the fault read as the user's revoke (${uf.code}, lease ${uf.kept ? 'kept' : 'DROPPED'}, by:user ${uf.byUser})`);
      for (const E of [Ef.plain, Ef.win, Ef.desk]) E.shutdown();
      // L5 control: the takeover / the dropped lease no longer cancel what runs
      const noCancel = srcE.replace('  function cancelActs(handle, why) {\n    let n = 0;', '  function cancelActs(handle, why) {\n    let n = 0; return n; // CONTROL: nothing cancelled');
      ok(noCancel !== srcE, 'control (L5): the patch applies (cancelActs does nothing)');
      const Mc = require(MUTW.write('src/server/window-targets-engine.js', noCancel, 'nocancel'));
      const Ec = enginesOf(Mc, 'nocancel');
      const cl = await runLeg(Ec, LEGS.find((l) => /TAKEOVER 100 ms into a running type/.test(l.name)));
      ok(!cl.pass && cl.code === null && cl.killed.length === 0 && cl.ms >= 380, `control (L5) FAILS: without the cancel the type runs to its end through the takeover (answered ${cl.code || 'ok'} after ${cl.ms} ms, killed ${cl.killed.length})`);
      for (const E of [Ec.plain, Ec.win, Ec.desk]) E.shutdown();
      // r3 F1 control = THE SHIPPED (9375991f) SEMANTICS, rebuilt as two edits of this source: the running act registered
      // on the lease object `requireLease` returned at the top of act(), the cancel looking at the CURRENT lease object's set
      const objKeyed = srcE.replace('const running = actsOn(rec.id);', 'const running = lease.acting || (lease.acting = new Set());')
        .replace("const running = acting.get(String(handle || ''));", "const l0 = leases.get(String(handle || '')); const running = l0 && l0.acting;");
      ok(objKeyed !== srcE && !objKeyed.includes('actsOn(rec.id)') && !objKeyed.includes("acting.get(String(handle || ''))"), 'control (F1): both edits apply (the lease-OBJECT-keyed act, as shipped in r2)');
      const Mo = require(MUTW.write('src/server/window-targets-engine.js', objKeyed, 'objkeyed'));
      const Eo = enginesOf(Mo, 'objkeyed');
      for (const leg of LEGS.filter((l) => /^r3 F1/.test(l.name))) {
        const co = await runLeg(Eo, leg);
        ok(!co.pass && co.code === null && co.killed.length === 0 && co.ms >= 380, `control (F1) FAILS "${leg.name.slice(0, 70)}…": the object-keyed act runs to its end through the takeover (answered ${co.code || 'ok'} after ${co.ms} ms, killed ${co.killed.length})`);
      }
      const co0 = await runLeg(Eo, LEGS.find((l) => /TAKEOVER 100 ms into a running type/.test(l.name)));
      ok(verdictOf(co0.pass), 'control (F1): …while the r2 leg without a re-attach still passes on it (the control differs ONLY in which object holds the act)');
      for (const E of [Eo.plain, Eo.win, Eo.desk]) E.shutdown();
      // r3 F2 control: the pre-r3 fromHelper (a helper refusal thrown WITHOUT `did`)
      const noDid = srcE.replace('const cut = cutOf(r);', 'const cut = null;');
      ok(noDid !== srcE, 'control (F2): the patch applies (fromHelper drops what the injection said about its progress)');
      const Md = require(MUTW.write('src/server/window-targets-engine.js', noDid, 'nodid'));
      const Ed = enginesOf(Md, 'nodid');
      const cd = await runLeg(Ed, F2LEG);
      ok(!cd.pass && cd.code === 'inject_failed' && !cd.did, `control (F2) FAILS the timeout leg: inject_failed with did ${JSON.stringify(cd.did)} — the partial never reaches the caller`);
      for (const E of [Ed.plain, Ed.win, Ed.desk]) E.shutdown();
      // r3 F5 control: the r2 fold — a membership read that threw counted as "not in the group"
      const foldU = srcE.replace("if (!v.ok && v.code === 'groups_unreadable') { unreadable++; continue; }", "if (!v.ok && v.code === 'groups_unreadable') { continue; }");   // lane grants-unify: the count rides the model's groups_unreadable
      ok(foldU !== srcE, 'control (F5): the patch applies (an unreadable membership read folded into "no groups")');
      const Mu = require(MUTW.write('src/server/window-targets-engine.js', foldU, 'foldundecided'));
      const Eu = enginesOf(Mu, 'foldundecided');
      const cu = await f5(Eu.plain);
      ok(!(cu.during.unmatched === 1 && cu.during.undecided === 1 && cu.groupRowUndecided), `control (F5) FAILS: the fault is counted as nobody (${JSON.stringify(cu.during)})`);
      for (const E of [Eu.plain, Eu.win, Eu.desk]) E.shutdown();
      endOwn(sleeper, 'the live number of the tier-3 row');
      for (const r of copiesCensus(MUTW.files, MUTW.dir, repo, { minCopies: 1 + sites.filter((x) => !x.annotated).length + 5 })) ok(verdictOf(r.pass), '§5 tree: ' + r.name, r.pass ? undefined : r.detail);
    }
    // THE REQUEST (D3) over a stub ladder
    const REQ = require('../src/server/window-request.js');
    const stash = [], delivered = [];
    let ladder = async (cid, text, opts) => { delivered.push({ cid, text, opts }); return { ok: true, lane: 'cli-inbox' }; };
    const deliver = { stashFor: (cid, env) => stash.push({ cid, ...env }), deliverToConversation: (...x) => ladder(...x) };
    let clock = 1_000_000;
    const rq = REQ.create({ engine: e5, deliver, activeSessions: sess5, now: () => clock, log: { log() { } } });
    records.set('da-e3', mk('da-e3', { label: 'Calculator E', startedAt: 1 }));
    const free = await rq.request({ handle: 'da-e3', sessionId: 's1', note: 'add 7 and 8' });
    ok(free.delivered === 'next-turn' && gateOf(free.granted) && stash.length === 1 && stash[0].cid === 'conv-a' && stash[0].source === 'window-request' && stash[0].fromName === REQ.FROM_NAME && gateOf(/handle da-e3/.test(stash[0].text)) && gateOf(/"add 7 and 8"/.test(stash[0].text)) && delivered.length === 0, 'FREE (default): the request GRANTS the window to that agent (by:request) and rides its NEXT turn — the stash, nothing delivered, nothing billed');
    ok(verdictOf(e5.reachOf('da-e3').rows.some((r) => r.by === 'request' && r.principal.id === 'conv-a')), '…the grant is written with its origin (the dialog says "you asked it to take control")');
    const woke = await rq.request({ handle: 'da-e3', sessionId: 's1', wake: true, pressed: PRESS });
    ok(woke.delivered === 'woken' && delivered.length === 1 && delivered[0].opts.spendReason === 'window-share-request' && delivered[0].opts.kind === 'peer' && delivered[0].opts.fromName === REQ.FROM_NAME, 'WAKE: through the gated ladder under the declared reason window-share-request, kind peer (the user\'s words)');
    const paced = await rq.request({ handle: 'da-e3', sessionId: 's1', wake: true, pressed: PRESS });
    ok(paced.delivered === 'next-turn' && paced.whyCode === 'wake_paced' && delivered.length === 1 && stash.length === 2, 'a second wake inside the 30 s floor rides the next turn instead, said by name (wake_paced)');
    clock += 31000;
    clock += 31000;
    const np = await rq.request({ handle: 'da-e3', sessionId: 's1', wake: true });
    ok(np.delivered === 'next-turn' && np.whyCode === 'not_pressed' && delivered.length === 1 && stash.length === 3, 'r2: a wake-now with NO press (a request with no page) never wakes — it rides the next turn, said by name (not_pressed)', JSON.stringify(np));
    ladder = async () => ({ ok: false, refused: 'spend', why: 'hour-cap', reason: 'spend budget: hour-cap' });
    const spent = await rq.request({ handle: 'da-e3', sessionId: 's1', wake: true, pressed: PRESS });
    ok(spent.delivered === 'next-turn' && spent.whyCode === 'spend' && gateOf(/budget/.test(spent.why)) && stash.length === 4, 'the spend ceiling refused the wake (fail closed): the words ride the next turn and the answer says why');
    ok((await err(() => rq.request({ handle: 'da-e3', sessionId: 'nobody' }))).code === 'not_live' && (await err(() => rq.request({ handle: 'da-e3', sessionId: 's3' }))).code === 'no_conversation' && (await err(() => rq.request({ handle: 'da-e3', sessionId: 'sh' }))).code === 'not_live' && (await err(() => rq.request({ handle: 'da-gone', sessionId: 's1' }))).code === 'not-found', 'refused by name: a session that is gone (not_live), one with no conversation yet (no_conversation), a shell terminal (no agent), a window that is not live');
    ladder = async (cid, text, opts) => { delivered.push({ cid, text, opts }); return { ok: true }; };
    e5.grantReach('da-e3', { kind: 'session', id: 's2' });
    e5.attach('da-e3', b);
    const ended = await rq.request({ handle: 'da-e3', sessionId: 's1', endHold: true });
    ok(ended.endedHold === true && !e5.leaseOf('da-e3') && verdictOf((await aud5()).some((l) => l.verb === 'lease-dropped' && l.handle === 'da-e3' && /asked alpha to take control/.test(l.why))), 'endHold: the other agent\'s hold ENDS (by:user, audited "the user asked alpha to take control") so the asked agent can attach');
    // THE HUMAN ROUTES (src/routes/desktop-apps.js)
    const DROUTES = require('../src/routes/desktop-apps.js');
    records.set('da-remote', mk('da-remote', { label: 'On the box', hostId: 'box', hostLabel: 'Box' }));
    const hubKeeper = { get: (id) => records.get(id) || null, launch: async (body, opts) => { hubLaunches.push({ body, opts }); const rec = mk('da-launched', { label: 'Launched' }); records.set(rec.id, rec); return rec; } };
    const hubLaunches = [];
    const eR = { ...e5, addressable: (id) => id !== 'da-remote' && e5.addressable(id) };
    DROUTES.setup({ keeper: hubKeeper, windowEngine: eR, windowRequest: rq });
    const app2 = express();
    app2.use(express.json());
    app2.use(DROUTES.router);
    const srv2 = await new Promise((res) => { const s = app2.listen(0, '127.0.0.1', () => res(s)); });
    const hapi = async (method, p, body, token = null) => { const r = await fetch(`http://127.0.0.1:${srv2.address().port}${p}`, { method, headers: { ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }); let j = null; try { j = await r.json(); } catch { } return { status: r.status, j }; };
    const g0 = await hapi('GET', '/api/desktop/apps/da-e3/reach');
    ok(g0.status === 200 && g0.j.handle === 'da-e3' && gateOf(Array.isArray(g0.j.rows)) && gateOf(g0.j.rows.every((r) => Array.isArray(r.live))) && gateOf(g0.j.modeInfo) && 'lease' in g0.j, 'GET …/reach answers the rows (with who each reaches NOW), the mode, the lease');
    const post = await hapi('POST', '/api/desktop/apps/da-e3/reach', { principal: { kind: 'group', id: 'task-ops', name: 'Ops' } });
    ok(post.status === 200 && verdictOf(post.j.rows.some((r) => r.principal.kind === 'group' && r.by === 'user')), 'POST …/reach grants (a Task Group by its id)');
    const del = await hapi('DELETE', '/api/desktop/apps/da-e3/reach', { principal: { kind: 'group', id: 'task-ops' } });
    ok(del.status === 200 && !del.j.rows.some((r) => r.principal.kind === 'group'), 'DELETE …/reach revokes that principal\'s row');
    const put = await hapi('PUT', '/api/desktop/apps/da-e3/reach/mode', { mode: 'pixels' });
    ok(put.status === 200 && put.j.mode === 'pixels' && (await hapi('PUT', '/api/desktop/apps/da-e3/reach/mode', { mode: 'fast' })).j.code === 'bad_mode' && (await hapi('POST', '/api/desktop/apps/da-e3/reach', { principal: { kind: 'robot', id: 'x' } })).status === 400, 'PUT …/reach/mode sets the mode; a bad mode / a bad principal ⇒ 400 by name');
    const req2 = await hapi('POST', '/api/desktop/apps/da-e3/reach/request', { sessionId: 's1', note: 'please' });
    ok(req2.status === 200 && req2.j.delivered === 'next-turn', 'POST …/reach/request asks the agent (free: its next turn)');
    ok((await hapi('POST', '/api/desktop/apps/da-e3/reach/request', { sessionId: 'nobody' })).status === 404 && (await hapi('POST', '/api/desktop/apps/da-e3/reach/request', { sessionId: 's3' })).j.code === 'no_conversation' && (await hapi('POST', '/api/desktop/apps/da-e3/reach/request', {})).status === 400, 'the request\'s refusals by status: not_live 404, no_conversation 409, no sessionId 400');
    const agentCodes = await Promise.all([['GET', '/api/desktop/apps/da-e3/reach'], ['POST', '/api/desktop/apps/da-e3/reach', { principal: { kind: 'session', id: 's1' } }], ['DELETE', '/api/desktop/apps/da-e3/reach', { principal: { kind: 'session', id: 's1' } }], ['PUT', '/api/desktop/apps/da-e3/reach/mode', { mode: 'tree' }], ['POST', '/api/desktop/apps/da-e3/reach/request', { sessionId: 's1' }], ['POST', '/api/desktop/apps', { appId: 'gedit', share: { principals: [{ kind: 'session', id: 'claude:conv-a' }] } }]].map(([m, p, bd]) => hapi(m, p, bd, 'vsst_aaaa')));
    ok(verdictOf(agentCodes.every((r) => r.status === 403 && r.j.code === 'agent_forbidden')), `HUMAN-ONLY: every share route (and a launch carrying a share) refuses an agent's session token 403 agent_forbidden (${agentCodes.map((r) => r.status).join(',')})`);
    ok((await hapi('GET', '/api/desktop/apps/da-e3/reach', null, 'jbt_x')).j.code === 'agent_forbidden', '…a job token too');
    const rem = await hapi('GET', '/api/desktop/apps/da-remote/reach');
    ok(rem.status === 400 && rem.j.code === 'share_local_only' && verdictOf(/Box/.test(rem.j.error)), 'a window on a PAIRED machine ⇒ 400 share_local_only (agents address this machine\'s windows only)');
    ok((await hapi('GET', '/api/desktop/apps/da-nope/reach')).status === 404, 'an unknown window ⇒ 404');
    const lnch = await hapi('POST', '/api/desktop/apps', { appId: 'gedit', share: { principals: [{ kind: 'session', id: 'codex:conv-b', name: 'beta' }], mode: 'tree' } });
    if (lnch.status !== 200 || !lnch.j.reach) console.log('    launch answered', lnch.status, JSON.stringify(lnch.j).slice(0, 400));
    ok(lnch.status === 200 && lnch.j.id === 'da-launched' && !('share' in hubLaunches[0].body) && gateOf(lnch.j.reach) && lnch.j.reach.mode === 'tree' && verdictOf(lnch.j.reach.rows.some((r) => r.principal.id === 'conv-b')), 'D2 before launch: the launch\'s share is stripped from the keeper\'s body and applied to the NEW window (mode tree, beta by its key)');
    const launchAud = async () => (await aud5()).filter((l) => l.verb === 'reach-launch').pop();
    ok((gateOf(await launchAud())) && (await launchAud()).unmatched === 0, 'r2 (M2): the launch\'s audit counts the rows nobody answers to now — 0 for a live agent');
    const lnchGone = await hapi('POST', '/api/desktop/apps', { appId: 'gedit', share: { principals: [{ kind: 'session', id: 'claude:conv-ended', name: 'gone' }, { kind: 'group', id: 'task-deleted', name: 'Old group' }], mode: 'pixels' } });
    ok(lnchGone.status === 200 && (await launchAud()).unmatched === 2 && (await launchAud()).principals === 2, `…and ${(await launchAud()) && (await launchAud()).unmatched} for a remembered session that ended + a Task Group nobody is in (the rows are still written — the launcher said so in words)`);
    const lr = await hapi('POST', '/api/desktop/apps', { appId: 'gedit', host: 'box', share: { principals: [{ kind: 'session', id: 's2' }] } });
    ok(lr.status === 400 && lr.j.code === 'share_local_only' && hubLaunches.length === 2, 'a share on a launch to a PAIRED machine ⇒ 400 share_local_only BEFORE anything starts');
    ok((await hapi('POST', '/api/desktop/apps', { appId: 'gedit', share: { principals: [{ kind: 'nope' }] } })).j.code === 'bad_principal' && hubLaunches.length === 2, 'a bad share ⇒ 400 bad_principal before the launch');
    srv2.close();
    e5.shutdown();
    for (const id of ['da-e1', 'da-e2', 'da-e3', 'da-remote', 'da-launched']) records.delete(id);
  }

  // the routes
  const app = express();
  app.use(express.json());
  ROUTES.setup({ engine });
  app.use(ROUTES.router);
  const srv = await new Promise((res) => { const s = app.listen(0, '127.0.0.1', () => res(s)); });
  const port = srv.address().port;
  const api = async (method, p, body, token = 'vsst_aaaa') => { const r = await fetch(`http://127.0.0.1:${port}${p}`, { method, headers: { ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }); let j = null; try { j = await r.json(); } catch { } return { status: r.status, j }; };
  ok((await api('GET', '/api/agent/window/targets', null, null)).status === 401 && (await api('GET', '/api/agent/window/targets', null, 'vsst_nope')).status === 401, 'no / unknown token ⇒ 401');
  const t = await api('GET', '/api/agent/window/targets');
  ok(t.status === 200 && t.j.targets.length === 2 && gateOf(t.j.targets.some((r) => r.handle === 'da-one')) && verdictOf(t.j.targets.some((r) => r.handle === 'da-web' && r.browser === true)), 'GET targets answers the rows SHARED with me (da-one, the shared browser da-web — marked)', JSON.stringify((t.j.targets || []).map((r) => r.handle)));
  ok((await api('GET', '/api/agent/window/targets?host=other')).status === 400 && (await api('POST', '/api/agent/window/attach', { handle: 'da-one', host: 'box' })).j.code === 'unsupported-host', 'a non-local host is refused by name');
  ok((await api('POST', '/api/agent/window/attach', { handle: 'nope' })).status === 404 && (await api('POST', '/api/agent/window/attach', {})).status === 400, 'attach: unknown ⇒ 404, no handle ⇒ 400');
  ok((await api('POST', '/api/agent/window/act', { handle: 'da-one', verb: 'key', chord: 'x;y' })).status === 400, 'a bad chord ⇒ 400');
  const at2 = await api('POST', '/api/agent/window/attach', { handle: 'da-one' }, 'vsst_bbbb');
  ok(at2.status === 409 && at2.j.code === 'window_leased' && at2.j.holder === 's1', 'window_leased ⇒ 409 with the holder');
  ok((await api('POST', '/api/agent/window/detach', { handle: 'da-one' }, 'vsst_bbbb')).status === 404, 'not_attached ⇒ 404');
  const ww = await api('POST', '/api/agent/window/watch', { handle: 'da-one' });
  ok(ww.status === 200 && ww.j.openSpec.id === 'da-one', 'watch answers');
  const hr = await api('POST', '/api/agent/window/attach', { handle: 'da-web2' });
  ok(hr.status === 403 && hr.j.code === 'not_exposed' && hr.j.handle === 'da-web2', 'the route maps not_exposed to 403 (an unshared window)');
  ok((await api('POST', '/api/agent/window/snapshot', { handle: 'da-web2' })).j.code === 'not_exposed', '…snapshot through the route too');
  const hs = await api('POST', '/api/agent/window/attach', { handle: 'da-web' });
  ok(hs.status === 200 && hs.j.browser === true && gateOf(hs.j.mode) && hs.j.mode.mode === 'auto' && typeof hs.j.mode.why === 'string', 'the route\'s attach answers the share\'s MODE (auto resolved at attach, why) — a shared browser attaches (D4)');
  await api('POST', '/api/agent/window/detach', { handle: 'da-web' });
  ok(ROUTES.STATUS.browser_is_human === 403 && (await api('POST', '/api/agent/window/open', { appId: 'chromium-app' })).j.code === 'browser_is_human', '`open` of a browser row stays browser_is_human (403) — the user starts their own browser');
  { // the shipped CLI prints the refusal and its remedy line
    const { execFile } = await import('node:child_process');
    const CLI = path.join(new URL('..', import.meta.url).pathname, 'data/bin/vibespace-window');
    const cli = (...a) => new Promise((resolve) => execFile(process.execPath, [CLI, ...a], { env: { PATH: process.env.PATH, HOME: dir, VIBESPACE_API: `http://127.0.0.1:${port}`, VIBESPACE_SESSION_TOKEN: 'vsst_aaaa' }, encoding: 'utf8', timeout: 20000 }, (e, stdout, stderr) => resolve({ status: e ? e.code : 0, stdout: String(stdout || ''), stderr: String(stderr || '') })));
    const r = await cli('attach', 'da-web2');
    ok(r.status === 1 && gateOf(/\[not_exposed\]/.test(r.stderr)) && verdictOf(r.stderr.includes('the user has not shared this window with you — ask them (they can share it from the window\'s ⋯ menu)')), '`vibespace-window attach <unshared window>` prints [not_exposed] and the remedy line', r.stderr);
    const ro = await cli('open', 'chromium-app');
    ok(ro.status === 1 && gateOf(/\[browser_is_human\]/.test(ro.stderr)) && verdictOf(/the user starts their own browser and can share it with you/.test(ro.stderr)), '`vibespace-window open <browser row>` prints [browser_is_human] — "the user starts their own browser and can share it with you"', ro.stderr);
    const rl = await cli('list');
    ok(rl.status === 0 && gateOf(/mode: auto/.test(rl.stdout)) && gateOf(/\[the user's browser\]/.test(rl.stdout)) && verdictOf(/only windows the user shared with you/.test(rl.stdout)), '`list` prints each row\'s mode and marks the user\'s shared browser', rl.stdout.slice(0, 600));
  }
  const uncovered = [...WT.REFUSALS, ...RE.REFUSALS].filter((c) => !(c in ROUTES.STATUS));
  ok(uncovered.length === 0, `every typed refusal has a status (${uncovered.join(', ') || 'none uncovered'}) — a 500 for a typed refusal would be a silent failure`);
  ok(!Object.values(ROUTES.STATUS).includes(500), 'no typed code maps to 500');
  srv.close();
}

// ─────────────────────────────────────────────────────────────────────────────
// §6 WHERE A SCREENSHOT LANDS (2026-09-26, the owner's pixel-mode test): `vibespace-window screenshot <h>` with no
// --out wrote `window-<h>-<ts>.png` into the SHELL's cwd — the session stood in the production checkout, so the PNG
// landed in the repo. The shipped CLI against a stub screenshot route, run from a cwd that must stay EMPTY: no --out ⇒
// <os.tmpdir()>/vibespace-window-<uid>/ (0700); a relative --out ⇒ under VIBESPACE_SESSION_CWD when set, else that temp dir;
// `~/.ssh/x.png`, a home dot-entry, a symlinked `..` into one, a final-component link and VibeSpace's own data dir are
// refused BY NAME before any request (the stub counts them). CONTROL: a patched copy (scripts/mutant-copy.mjs) with the
// old default writes into the cwd.
{
  console.log('\n§6 where a screenshot lands (never the shell\'s cwd, never a credential store)');
  const http = await import('node:http');
  const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000020000000208060000007b1a43ad0000000d4944415478da63f8ffff3f0005fe02fea72b8a4a0000000049454e44ae426082', 'hex');
  let shots = 0, answer6 = null; const asked6 = [];
  const stub = http.createServer((req, res) => {
    if (req.method === 'GET' && req.url.startsWith('/api/agent/window/screenshot?')) {
      shots++; asked6.push(req.url);
      res.writeHead(200, { 'Content-Type': answer6 ? answer6.type : 'image/png', 'X-Window-Shot': JSON.stringify({ handle: 'da-shot', w: 2, h: 2, originX: 0, originY: 0, coords: 'window', scale: 1, blank: false, ...(answer6 ? answer6.meta : {}) }) });
      res.end(answer6 ? answer6.body : PNG); return;
    }
    res.writeHead(404, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: 'not here', code: 'not-found' }));
  });
  await new Promise((r) => stub.listen(0, '127.0.0.1', r));
  const API6 = `http://127.0.0.1:${stub.address().port}`;
  const root6 = path.join(dir, 'shot');
  const cwd6 = path.join(root6, 'cwd'), tmp6 = path.join(root6, 'tmp'), home6 = path.join(root6, 'home'), proj6 = path.join(root6, 'proj');
  for (const d of [cwd6, tmp6, path.join(home6, '.ssh'), path.join(home6, '.config', 'app'), path.join(proj6, 'shots')]) fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(home6, '.ssh', 'authorized_keys'), 'ssh-ed25519 AAAA keep-me\n');
  fs.symlinkSync(path.join(home6, '.config', 'app'), path.join(proj6, 'cfg'));                    // cfg/.. = ~/.config physically, proj6 lexically
  fs.symlinkSync(path.join(home6, '.ssh', 'authorized_keys'), path.join(proj6, 'link.png'));      // a final-component link
  const CLI6 = path.join(repo, 'data/bin/vibespace-window');
  const cli6 = (file, a, extra = {}, cwd = cwd6) => new Promise((resolve) => execFile(process.execPath, [file, ...a], {
    cwd, encoding: 'utf8', timeout: 20000,
    env: { PATH: process.env.PATH, HOME: home6, TMPDIR: tmp6, VIBESPACE_API: API6, VIBESPACE_SESSION_TOKEN: 'vsst_shot', ...extra },
  }, (e, stdout, stderr) => resolve({ status: e ? e.code : 0, stdout: String(stdout || ''), stderr: String(stderr || '') })));
  const ls = (d) => { try { return fs.readdirSync(d); } catch { return null; } };
  const isPng = (f) => { try { return fs.readFileSync(f).subarray(0, 8).toString('hex') === '89504e470d0a1a0a'; } catch { return false; } };
  const shotDir6 = path.join(tmp6, `vibespace-window-${process.getuid()}`);   // B-3767: this user's own folder

  const a = await cli6(CLI6, ['screenshot', 'da-shot']);
  const aPath = a.stdout.split(' (')[0].trim();
  const aMode = (() => { try { return fs.statSync(shotDir6).mode & 0o777; } catch { return null; } })();
  ok(a.status === 0 && path.dirname(aPath) === shotDir6 && gateOf(/^da-shot-\d+\.png$/.test(path.basename(aPath))) && gateOf(isPng(aPath)) && verdictOf(/the window's own pixels/.test(a.stdout)), `no --out ⇒ the PNG lands under <tmpdir>/vibespace-window-<uid>/ and its path is printed (${a.stdout.trim().slice(0, 140)})`, a.stderr);
  ok(aMode === 0o700, `…the directory is made private (0700; got ${aMode == null ? 'none' : aMode.toString(8)})`);
  ok(JSON.stringify(ls(cwd6)) === '[]', `…and the shell's cwd gains NO file (${JSON.stringify(ls(cwd6))})`);

  const b = await cli6(CLI6, ['screenshot', 'da-shot', '--out', 'shots/b.png'], { VIBESPACE_SESSION_CWD: proj6 });
  ok(b.status === 0 && gateOf(isPng(path.join(proj6, 'shots', 'b.png'))) && gateOf(b.stdout.startsWith(path.join(proj6, 'shots', 'b.png') + ' (')) && JSON.stringify(ls(cwd6)) === '[]', 'a relative --out with VIBESPACE_SESSION_CWD set lands under the SESSION\'s directory (never the shell\'s cwd)', b.stdout + b.stderr);
  const c = await cli6(CLI6, ['screenshot', 'da-shot', '--out', 'c.png']);
  ok(c.status === 0 && gateOf(isPng(path.join(shotDir6, 'c.png'))) && !fs.existsSync(path.join(cwd6, 'c.png')), 'a relative --out with NO session directory lands in the temp screenshot directory, not the shell\'s cwd', c.stdout + c.stderr);
  const abs = path.join(root6, 'abs.png');
  const d0 = await cli6(CLI6, ['screenshot', 'da-shot', '--out', abs]);
  ok(d0.status === 0 && verdictOf(isPng(abs)), 'an absolute --out outside every store is written as named', d0.stdout + d0.stderr);

  const before = shots;
  const r1 = await cli6(CLI6, ['screenshot', 'da-shot', '--out', '~/.ssh/x.png']);
  ok(r1.status === 1 && gateOf(/\[write_path_refused\]/.test(r1.stderr)) && gateOf(r1.stderr.includes('is under ~/.ssh')) && !fs.existsSync(path.join(home6, '.ssh', 'x.png')), '`--out ~/.ssh/x.png` is refused BY NAME (write_path_refused, "under ~/.ssh") and nothing lands there', r1.stderr);
  const r2 = await cli6(CLI6, ['screenshot', 'da-shot', '--out', path.join(home6, '.bashrc')]);
  ok(r2.status === 1 && gateOf(r2.stderr.includes('is under ~/.bashrc')) && !fs.existsSync(path.join(home6, '.bashrc')), 'an absolute --out on a home dot-entry (~/.bashrc) is refused by name', r2.stderr);
  const r3 = await cli6(CLI6, ['screenshot', 'da-shot', '--out', 'cfg/../x.png'], { VIBESPACE_SESSION_CWD: proj6 });
  ok(r3.status === 1 && gateOf(r3.stderr.includes('is under ~/.config')) && !fs.existsSync(path.join(home6, '.config', 'x.png')) && !fs.existsSync(path.join(proj6, 'x.png')), '`cfg/../x.png` (cfg → ~/.config/app) is judged PHYSICALLY: ~/.config, refused — the lexical <project>/x.png would have passed', r3.stderr);
  const r4 = await cli6(CLI6, ['screenshot', 'da-shot', '--out', 'link.png'], { VIBESPACE_SESSION_CWD: proj6 });
  ok(r4.status === 1 && gateOf(/\[out_unusable\]/.test(r4.stderr)) && gateOf(/symbolic link/.test(r4.stderr)) && fs.readFileSync(path.join(home6, '.ssh', 'authorized_keys'), 'utf8') === 'ssh-ed25519 AAAA keep-me\n', 'a final-component symlink (link.png → ~/.ssh/authorized_keys) is refused and its target is untouched', r4.stderr);
  const dataProbe = path.join(repo, 'data', `vs-shot-probe-${process.pid}.png`);
  try {
    const r5 = await cli6(CLI6, ['screenshot', 'da-shot', '--out', dataProbe]);
    ok(r5.status === 1 && gateOf(r5.stderr.includes('is under <VibeSpace data>')) && !fs.existsSync(dataProbe), 'an --out inside VibeSpace\'s own data directory (its tools run in every session) is refused by name', r5.stderr);
  } finally { try { fs.rmSync(dataProbe, { force: true }); } catch { } }
  ok(shots === before, `every refused --out was decided BEFORE the request — nothing was captured (${shots - before} request(s))`);
  ok(JSON.stringify(ls(cwd6)) === '[]', 'after every leg the shell\'s cwd is still empty');

  // lane window-frames: a file the command names itself may be a JPEG (a picture too large as a PNG): asked for, named .jpg, said;
  // one the caller named is asked for as a PNG, and one over the bound is said
  const askedBefore = asked6.length;
  answer6 = { type: 'image/jpeg', body: Buffer.from('ffd8ffe000104a464946', 'hex'), meta: { format: 'jpeg', pngBytes: 5311000 } };
  const j1 = await cli6(CLI6, ['screenshot', 'da-shot']), jPath = j1.stdout.split(' (')[0].trim();
  answer6 = { type: 'image/png', body: Buffer.concat([PNG, Buffer.alloc(3800000)]), meta: {} };
  const j2 = await cli6(CLI6, ['screenshot', 'da-shot', '--out', 'big.png'], { VIBESPACE_SESSION_CWD: proj6 });
  answer6 = null;
  ok(j1.status === 0 && gateOf(/^da-shot-\d+\.jpg$/.test(path.basename(jPath))) && path.dirname(jPath) === shotDir6 && fs.readFileSync(jPath).subarray(0, 2).toString('hex') === 'ffd8' && verdictOf(/a JPEG: as a PNG it is 5\.3 MB/.test(j1.stdout)), 'a JPEG answer lands as <handle>-<time>.jpg, and the command says why and how large the PNG is', j1.stdout + j1.stderr);
  ok(j2.status === 0 && gateOf(isPng(path.join(proj6, 'big.png'))) && gateOf(/a PNG of 3\.8 MB: many readers of pictures refuse one of this size/.test(j2.stdout)) && JSON.stringify(asked6.slice(askedBefore).map((u) => /[?&]jpeg=1\b/.test(u))) === '[true,false]', 'a file the caller named is asked for as a PNG and written as one; over the bound that is said, with the way out', { out: j2.stdout + j2.stderr, asked: asked6.slice(askedBefore) });

  // CONTROL: the pre-fix default (the shell's cwd) in a patched copy outside the tree — the pins above must be able to fail
  const src6 = fs.readFileSync(CLI6, 'utf8');
  const NEW_DEFAULT = "if (want === undefined) { const sd = ensureShotDir(); return sd.code ? sd : { path: path.join(sd.dir, stamp), fresh: true }; }";
  const OLD_DEFAULT = "if (want === undefined) return { path: path.join(process.cwd(), `window-${h}-${Date.now()}.png`), fresh: false };";
  const patched6 = src6.replace(NEW_DEFAULT, OLD_DEFAULT);
  ok(gateOf(src6.includes(NEW_DEFAULT)) && patched6 !== src6, 'control: the default line is found and patched back to the old one');
  const cwdC = path.join(root6, 'cwd-control'); fs.mkdirSync(cwdC, { recursive: true });
  const mutC = MUTW.write('data/bin/vibespace-window', patched6, 'oldshotdefault');
  const k = await cli6(mutC, ['screenshot', 'da-shot'], {}, cwdC);
  const leaked = (ls(cwdC) || []).filter((f) => /^window-da-shot-\d+\.png$/.test(f));
  ok(k.status === 0 && leaked.length === 1 && verdictOf(isPng(path.join(cwdC, leaked[0]))), `control: the old default writes window-<h>-<ts>.png INTO the shell's cwd (${JSON.stringify(ls(cwdC))}) — the §6 "cwd gains no file" pin is not vacuous`, k.stdout + k.stderr);
  for (const r of copiesCensus(MUTW.files, MUTW.dir, repo, { minCopies: 1 })) ok(verdictOf(r.pass), '§6 tree: ' + r.name, r.pass ? undefined : r.detail);
  stub.close();
}

// ── lane window-dialog-member (owner 2026-10-11: JASP's Open dialog was in the tree, not in the screenshot) ──────────
// MEASURED on a scratch xpra 6.5.4 (scripts/fixtures/window-dialog/*.tree.txt, captured): xwininfo prints a parent's
// children TOPMOST FIRST; a dialog mapped while no viewer is attached sits in an UNMAPPED corral (`frame`).
console.log('§DLG an app\'s dialog is part of its window — the plan, the snapshot, type / key');
{
  const R = require('../src/window-reach.js');
  const DD = require('../src/desktop-display.js');
  const FXD = path.join(path.dirname(new URL(import.meta.url).pathname), 'fixtures', 'window-dialog');
  const parse = (f) => DD.seamlessWindows(DD.parseWininfoTree(fs.readFileSync(path.join(FXD, f), 'utf8'))).map((w) => ({ id: w.id, title: w.name, cls: w.cls, instance: w.instance, x: w.x, y: w.y, w: w.w, h: w.h, depth: w.depth, ...(w.frame ? { frame: w.frame } : {}) }));
  // the measured viewable sets: shown = dialog + main mapped; unshown = only the main (the dialog's corral never mapped)
  const shown = parse('xpra-gtk-open-shown.tree.txt').map((w) => ({ ...w, mapped: w.id === 0x400384 || w.id === 0x400004 }));
  const unshown = parse('xpra-gtk-open-unshown.tree.txt').map((w) => ({ ...w, mapped: w.id === 0x400004 }));
  const dlgRow = shown.find((w) => w.title === 'Open'), mainRow = shown.find((w) => w.title === 'vs dialog fixture');
  ok(gateOf(dlgRow) && gateOf(mainRow) && shown.indexOf(dlgRow) < shown.indexOf(mainRow) && dlgRow.frame === 0x20000c, 'fixture: the captured tree lists the dialog (on top) BEFORE its main window, the dialog inside corral 0x20000c', shown);
  const pS = R.pixelPlan(shown);
  ok(pS.members.length === 2 && pS.members[pS.members.length - 1].id === 0x400384 && pS.members[0].id === 0x400004, 'pixelPlan composes bottom→top: the main window first, its dialog LAST (drawn over it)', pS.members);
  const pU = R.pixelPlan(unshown);
  ok(pU.members.length === 1 && pU.visible === true, 'unshown: the plan holds the main only (the owner\'s audit: windows 1)', pU);
  ok(JSON.stringify(R.unshownFrames(unshown)) === JSON.stringify([0x20000c]) && R.unshownFrames(shown).length === 0, 'unshownFrames names the dialog\'s corral while the main is mapped — none once it is shown', R.unshownFrames(unshown));
  // lane window-frames (2026-12-29): the MAIN unmapped too — nobody ever looked at the app — is no reason to leave it so any more
  const never = unshown.map((w) => ({ ...w, mapped: false })), mainFrame = (never.find((w) => w.id === 0x400004) || {}).frame;
  ok(R.pixelPlan(never).visible === false && Number.isInteger(mainFrame) && JSON.stringify(R.unshownFrames(never)) === JSON.stringify([...new Set([(never.find((w) => w.id === R.pixelPlan(never).main.id) || {}).frame, mainFrame, 0x20000c])]), 'unshownFrames, the captured tree with NOBODY ever having looked: the main window\'s corral and the dialog\'s, the plan\'s main first', { got: R.unshownFrames(never), main: R.pixelPlan(never).main });
  ok(R.unshownFrames(unshown.map((w) => ({ ...w, mapped: null }))).length === 0, 'unshownFrames maps nothing where the display did not say what is mapped');
  ok(shown.filter((w) => w.frame).every((w) => w.frameAt === undefined) && DD.parseWininfoTree(fs.readFileSync(path.join(FXD, 'xpra-gtk-open-unshown.tree.txt'), 'utf8')).filter((w) => w.frame).every((w) => ['x', 'y', 'w', 'h'].every((k) => Number.isFinite(w.frameAt[k]))) && JSON.stringify(DD.appWindowRow({ id: 1, name: 'M', x: 0, y: 0, w: 9, h: 9, depth: 2, mapped: false, frame: 2, frameAt: { x: 0, y: 0, w: 5, h: 5 } }).frameAt) === '{"x":0,"y":0,"w":5,"h":5}', 'the display\'s own row names where the corral stands (`frameAt`), and the keeper\'s row carries it');
  // a dialog LEFT of / ABOVE its main: the union's top-left is the origin; --at maps back through it
  const lu = [{ id: 2, title: 'Dlg', cls: 'a', x: 40, y: 10, w: 200, h: 100, mapped: true }, { id: 1, title: 'Main', cls: 'a', x: 100, y: 50, w: 400, h: 300, mapped: true }];
  const pL = R.pixelPlan(lu);
  ok(pL.origin.x === 40 && pL.origin.y === 10 && pL.w === 460 && pL.h === 340 && pL.members.map((m) => m.id).join() === '1,2', 'a dialog left of / above the main: origin = the union\'s top-left (40,10), 460x340, the dialog drawn last', pL);
  const mp = R.mapPoint(pL, { x: 5, y: 5 });
  ok(gateOf(mp.ok) && mp.x === 45 && mp.y === 15, '--at 5,5 of that image is display 45,15 (a pixel over the dialog lands on the dialog)', mp);
  const pPin = R.pixelPlan(lu, { pin: { w: 400, h: 300 } });
  ok(pPin.origin.x === 100 && pPin.w === 400 && pPin.h === 300, 'a PINNED window keeps the pin\'s box at the main\'s origin (lane e2b, unchanged)', pPin);
  ok(R.pixelPlan([{ id: 1, title: 'M', cls: 'a', x: 0, y: 0, w: 300, h: 200, mapped: true }, { id: 3, title: 'off', cls: 'a', x: -100, y: -100, w: 50, h: 50, mapped: true }]).origin.x === 0, 'a member left of the DISPLAY never moves the origin below 0');
  // windowOfNode: the tree's dialog node → its X window (GTK 3: the bounds ARE the X geometry — measured)
  ok(R.windowOfNode({ bounds: { x: 0, y: 0, w: 1096, h: 822 } }, pS.members)?.id === 0x400384 && R.windowOfNode({ bounds: { x: 62, y: 0, w: 640, h: 480 } }, [{ id: 1, x: 0, y: 0, w: 785, h: 486 }, { id: 9, x: 62, y: 0, w: 640, h: 480 }])?.id === 9, 'windowOfNode: equal size ⇒ that window (the owner\'s JASP shape 640x480 at 62,0 over 785x486)');
  ok(R.windowOfNode({ bounds: { x: 100, y: 100, w: 30, h: 30 } }, [{ id: 1, x: 0, y: 0, w: 785, h: 486 }, { id: 9, x: 62, y: 0, w: 640, h: 480 }])?.id === 9 && R.windowOfNode({ bounds: { x: -2147483648, y: -2147483648, w: 1, h: 1 } }, pS.members) === null, 'windowOfNode: else the smallest window holding its centre; an off-screen sentinel node ⇒ null');
  // the snapshot: the measured GTK shape (the dialog a SIBLING of the frame, refs breadth-first) and the JASP shape (under the frame)
  const N = (ref, parent, depth, role, name, extra = {}) => ({ ref, parent, depth, role, name, path: extra.path || [], states: extra.states || ['showing', 'visible'], bounds: extra.bounds || { x: 0, y: 0, w: 100, h: 50 }, ...(extra.editable ? { editable: true } : {}) });
  const jasp = [N('@e1', null, 0, 'application', 'JASP'), N('@e10', '@e1', 1, 'frame', 'JASP', { path: [0] }), N('@e11', '@e10', 2, 'dialog', 'Open', { path: [0, 3], states: ['showing', 'visible'], bounds: { x: 62, y: 0, w: 640, h: 480 } }), N('@e154', '@e10', 2, 'document web', '', { path: [0, 4], states: ['focused', 'showing'] }), N('@e12', '@e11', 3, 'label', 'Recent Folders', { path: [0, 3, 0] }), N('@e15', '@e11', 3, 'text', '', { path: [0, 3, 2], editable: true, states: ['editable', 'focusable', 'showing'], bounds: { x: 77, y: 28, w: 300, h: 20 } })];
  const df = WT.dialogFirst(jasp);
  ok(gateOf(df.dialog) && df.dialog.ref === '@e11' && gateOf(df.dialog.field) && df.dialog.field.ref === '@e15' && df.nodes.map((n) => n.ref).join() === '@e11,@e12,@e15,@e1,@e10,@e154', 'dialogFirst: the showing dialog\'s subtree comes FIRST (refs unchanged), its text field named', df.nodes.map((n) => n.ref));
  ok(WT.dialogHead(df.dialog) === 'a dialog is up: "Open" (@e11) — act on it first; its text field: @e15 (its subtree is listed first; to dismiss it, click its button by ref or key Escape)', 'the head line names the dialog and its field', WT.dialogHead(df.dialog));
  ok(WT.dialogFirst(jasp.filter((n) => n.ref !== '@e11' && n.parent !== '@e11')).dialog === null && WT.dialogFirst(jasp.map((n) => (n.ref === '@e11' ? { ...n, states: ['visible'] } : n))).dialog === null, 'no dialog (or one not showing) ⇒ no head, order unchanged');
  const gtk = [N('@e1', null, 0, 'application', 'dialog-app.py'), N('@e2', '@e1', 1, 'frame', 'vs dialog fixture'), N('@e3', '@e1', 1, 'file chooser', 'Save as', { states: ['active', 'modal', 'showing', 'visible'] }), N('@e15', '@e3', 2, 'file chooser', 'File Chooser Widget'), N('@e27', '@e15', 3, 'text', '', { editable: true, states: ['editable'], bounds: { x: -2147483648, y: -2147483648, w: 1, h: 1 } }), N('@e60', '@e15', 3, 'text', '', { editable: true, states: ['editable', 'focused', 'showing'], bounds: { x: 63, y: 10, w: 1023, h: 34 } })];
  const dg = WT.dialogFirst(gtk);
  ok(dg.dialog.ref === '@e3' && dg.dialog.field.ref === '@e60', 'GTK\'s Save as (measured): the shallowest showing chooser, its FOCUSED editable — never the hidden sentinel-bounds entry', dg.dialog);
  // type without a ref: JASP's focus was `document web` ⇒ the dialog's field; a focused editable wins
  const t1 = WT.typeTarget({ focused: { ref: '@e154', role: 'document web', editable: false, states: ['focused'] }, dialog: df.dialog });
  const t2 = WT.typeTarget({ focused: { ref: '@e15', editable: true }, dialog: df.dialog });
  const t3 = WT.typeTarget({ focused: { ref: '@e154', editable: false }, dialog: null });
  ok(t1.use === 'dialog-field' && t1.ref === '@e15' && t2.use === 'focused' && t2.ref === '@e15' && t3.use === 'focused', 'typeTarget: a non-editable focus under a dialog ⇒ the dialog\'s field (never the frame\'s document); a focused editable wins; no dialog ⇒ unchanged', { t1, t2, t3 });

  // THE ENGINE over a fake xpra keeper: the plan is read FRESH at every verb, an unshown corral is mapped, keys go to the dialog
  const recX = { id: 'da-dlg', label: 'Dlg', exec: 'x', state: 'ready', display: ':97', pids: { app: 4343 }, backend: 'xpra', startedAt: Date.now(), readyAt: Date.now() };
  let rows = [{ id: 1, title: 'Main', cls: 'a', x: 0, y: 0, w: 785, h: 486, mapped: true, frame: 11 }];
  const keeperX = { listApps: () => [recX], get: (id) => (id === recX.id ? recX : null), sessionPids: () => [4343], x11EnvFor: () => ({ DISPLAY: ':97' }), windows: async () => ({ ok: true, windows: rows.map((w) => ({ ...w })) }) };
  const shots = [], keys = [], shown2 = [], typed = [];
  const wtX = { ...WT,
    probeInputBackends: async () => ({ rows: [{ backend: 'xtest', ok: true }], injection: { backend: 'xtest' }, ours: true }),
    probeA11y: async () => ({ ok: true, apps: 1 }),
    snapshotTarget: async () => ({ ok: true, snapshot: { nodes: jasp.map((n) => ({ ...n, pid: 4343 })), census: { nodes: jasp.length, action: 0, editableText: 1, text: 1, buttons: 0, buttonsWithAction: 0 }, unreadable: [], truncated: false, budget: 500, ms: 1, nodesPerSec: 1, apps: [] }, refs: WT.refTableOf({ nodes: jasp.map((n) => ({ ...n, pid: 4343 })) }) }),
    focusedNode: async () => ({ ok: true, node: { ref: '@e154', pid: 4343, path: [0, 4], role: 'document web', name: '', editable: false, states: ['focused'] } }),
    actOnNode: async (o) => { typed.push(o.entry.ref); return { ok: true, did: {}, ms: 1 }; },
    windowShot: async ({ out, plan }) => { shots.push(plan.members.map((m) => m.id)); fs.writeFileSync(out, 'png'); return { ok: true, w: plan.w, h: plan.h, lit: 9, bytes: 3 }; },
    injectKey: async (o) => { keys.push({ window: o.window, focus: o.focus }); return { ok: true, did: { verb: 'key' } }; },
    showWindows: async ({ frames }) => { shown2.push(...frames); rows = rows.map((w) => (frames.includes(w.frame) ? { ...w, mapped: true } : w)); return { ok: true, mapped: frames }; },
  };
  const sessX = new Map([['s1', { agentToken: 'vsst_dlg', name: 'alpha', backend: 'claude', backendSessionId: 'conv-dlg' }]]);
  const EX = ENGINE.create({ keeper: keeperX, dataDir: path.join(dir, 'dialog-engine'), env: () => ({}), activeSessions: sessX, wt: wtX, bins: { xdotool: '/bin/true' }, log: { warn() { }, log() { } }, groupsOf: () => [], modeProbeMs: 0 });
  const fX = { sessionId: 's1', session: sessX.get('s1'), browserKey: null, name: 'alpha' };
  EX.grantReach('da-dlg', { kind: 'session', id: 's1' }); EX.setShareMode('da-dlg', 'tree'); EX.attach('da-dlg', fX);
  try {
    const s1 = await EX.screenshot('da-dlg', fX);
    rows = [{ id: 9, title: 'Open', cls: 'a', x: 62, y: 0, w: 640, h: 480, mapped: true, frame: 12 }, ...rows]; // the dialog maps BETWEEN two verbs (topmost first)
    const s2 = await EX.screenshot('da-dlg', fX);
    ok(s1.windows === 1 && s2.windows === 2 && JSON.stringify(shots[1]) === '[1,9]', 'CONTROL: a window mapped between two verbs is in the second\'s plan (read fresh), composed main first, dialog over it', shots);
    rows = [{ ...rows[0], id: 19, frame: 13, mapped: false }, rows[1]]; // the owner's shape: the dialog opened with no viewer — its corral unmapped
    const s3 = await EX.screenshot('da-dlg', fX);
    ok(JSON.stringify(shown2) === '[13]' && s3.windows === 2 && JSON.stringify(shots[2]) === '[1,19]', 'an UNSHOWN dialog (corral unmapped, the main mapped) ⇒ the engine maps its corral and composes it (the owner\'s windows:1 case)', { shown2, shots });
    const snap = await EX.snapshot('da-dlg', fX);
    ok(gateOf(snap.head) && gateOf(snap.head.startsWith('a dialog is up: "Open" (@e11)')) && snap.nodes[0].ref === '@e11' && snap.dialog.field.ref === '@e15', 'snapshot: the head line names the dialog, its subtree first', { head: snap.head, first: snap.nodes[0] });
    await EX.act('da-dlg', fX, { verb: 'type', text: '/tmp/data.csv' });
    ok(typed.join() === '@e15', 'type WITHOUT a ref under the dialog lands in the dialog\'s field (@e15) — never JASP\'s focused `document web` (node_not_editable before)', typed);
    await EX.act('da-dlg', fX, { verb: 'key', chord: 'Escape' });
    ok(keys.length === 1 && keys[0].window === 19 && keys[0].focus.x === 62 + 320 && keys[0].focus.y === 240, 'key: X focus to the DIALOG\'s window (windowOfNode) and the pointer inside it — not the main window under it', keys);
    await EX.auditWritten();
    const audit = fs.readFileSync(EX.auditFile, 'utf8');
    ok(gateOf(/"verb":"show-window"[^\n]*"ok":true/.test(audit)) && verdictOf(/"verb":"key"[^\n]*"focusedBy":"window"/.test(audit)), 'audited: show-window (by window) and the key focusedBy:window', audit.split('\n').filter((l) => /show-window|"key"/.test(l)));
  } catch (e) { fail++; console.error('  ✗ §DLG engine threw:', e.stack || e.message); }
}

// ── lane window-frames (2026-12-29; an agent's report the owner asked about: right after a program was started, before anybody
// had looked at it once, `screenshot` answered window_not_visible) ──────────────────────────────────────────────────────────────
console.log('§NEV a program nobody has looked at yet is seen by the agent that holds it');
{
  const SRCN = fs.readFileSync(require.resolve('../src/server/window-targets-engine.js'), 'utf8');
  const MUTN = mutantCopies('win-never', repo, { registerExit: true });
  let nth = 0;
  /** ONE engine over a fake xpra keeper: a program whose main window (and a dialog of it) stands in an unmapped corral */
  async function world(M, { rung = 'xpra', mapOk = true, frame = true, share = true, attach = true, big = false } = {}) {
    const rec = { id: 'da-nev', label: 'Never', exec: 'x', state: 'ready', display: ':95', pids: { app: 4646 }, backend: rung, startedAt: Date.now(), readyAt: Date.now() };
    let rows = [{ id: 9, title: 'Open', cls: 'a', x: 40, y: 30, w: 300, h: 200, mapped: false, ...(frame ? { frame: 12, frameAt: { x: 40, y: 30, w: 300, h: 200 } } : {}) }, { id: 7, title: 'Main', cls: 'a', x: 0, y: 0, w: 1100, h: 650, mapped: false, ...(frame ? { frame: 11, frameAt: { x: 0, y: 0, w: 500, h: 300 } } : {}) }];
    const did = [], shots = [];
    const wtN = { ...WT, probeA11y: async () => ({ ok: false, why: 'no bus (test)' }), displayGeometry: async () => ({ ok: true, w: 4096, h: 2304 }),
      probeInputBackends: async () => ({ rows: [{ backend: 'xtest', ok: true }], injection: { backend: 'xtest' }, ours: true }), keyboardWindow: async () => ({ ok: false }),
      showWindows: async ({ frames, fits }) => { did.push({ map: frames, fits }); if (!mapOk) return { ok: false, code: 'inject_failed', why: 'xdotool windowmap failed: Command failed (test)' }; rows = rows.map((w) => (frames.includes(w.frame) ? { ...w, mapped: true } : w)); return { ok: true, mapped: frames }; },
      windowShot: async ({ out, plan, pngOnly }) => { shots.push({ members: plan.members.map((m) => m.id), pngOnly }); fs.writeFileSync(out, 'png'); return { ok: true, w: plan.w, h: plan.h, lit: 9, bytes: 3, ...(big && !pngOnly ? { format: 'jpeg', pngBytes: 5311000 } : { format: 'png' }) }; },
      injectKey: async (o) => { did.push({ key: o.chord.xdotool }); return { ok: true, did: { verb: 'key', backend: 'xtest' } }; }, injectClick: async (o) => { did.push({ click: [o.x, o.y] }); return { ok: true, did: { verb: 'click', backend: 'xtest' } }; },
      injectScroll: async (o) => { did.push({ scroll: o.direction }); return { ok: true, did: { verb: 'scroll', direction: o.direction, by: o.by, backend: 'xtest' } }; }, injectType: async (o) => { if (o.aim) await o.aim(); did.push({ type: o.text }); return { ok: true, did: { verb: 'type', backend: 'xtest' } }; } };
    const keeper = { listApps: () => [rec], get: (id) => (id === rec.id ? rec : null), sessionPids: () => [4646], x11EnvFor: () => ({ DISPLAY: ':95' }), windows: async () => ({ ok: true, windows: rows.map((w) => ({ ...w })) }) };
    const sess = new Map([['s1', { agentToken: 'vsst_nev', name: 'alpha', backend: 'claude', backendSessionId: 'conv-nev' }]]), f = { sessionId: 's1', session: sess.get('s1'), browserKey: null, name: 'alpha' };
    const E = M.create({ keeper, dataDir: path.join(dir, `never-${++nth}`), env: () => ({}), activeSessions: sess, wt: wtN, bins: { xdotool: '/bin/true' }, log: { warn() { }, log() { } }, groupsOf: () => [], modeProbeMs: 0 });
    if (share) { E.grantReach(rec.id, { kind: 'session', id: 's1' }); E.setShareMode(rec.id, 'pixels'); if (attach) E.attach(rec.id, f); }
    const ask = async (fn) => { did.length = 0; try { return { r: await fn(E, f), did: [...did] }; } catch (e) { return { code: e.code, why: e.message, did: [...did] }; } };
    return { E, f, did, shots, ask };
  }
  const J = JSON.stringify, MAPS = { map: [11, 12], fits: [{ frame: 11, id: 7, w: 1100, h: 650, inset: false }] };
  const VERBS = { screenshot: (E, f) => E.screenshot('da-nev', f), 'click --at': (E, f) => E.act('da-nev', f, { verb: 'click', at: '1000,600' }), key: (E, f) => E.act('da-nev', f, { verb: 'key', chord: 'Return' }), scroll: (E, f) => E.act('da-nev', f, { verb: 'scroll', direction: 'down' }), 'type (keys)': (E, f) => E.act('da-nev', f, { verb: 'type', text: 'hello' }), 'screenshot of its dialog\'s own handle': (E, f) => E.screenshot('da-nev.w9', f) };
  const seenBy = async (M) => { const out = {}; for (const [name, run] of Object.entries(VERBS)) { const w = await world(M); const a = await w.ask(run); out[name] = { code: a.code || null, first: J(a.did[0]), then: a.did.length, windows: a.r && a.r.windows, shot: w.shots[0] || null, second: (await w.ask(run)).did.filter((x) => x.map).length }; w.E.shutdown(); } return out; };
  const good = (o) => Object.entries(o).filter(([name, x]) => x.code !== null || x.first !== J(MAPS) || x.second !== 0 || (/screenshot/.test(name) ? x.then !== 1 : x.then !== 2)).map(([name]) => name);
  try {
    const seen = await seenBy(ENGINE);
    ok(good(seen).length === 0 && seen.screenshot.windows === 2 && J(seen.screenshot.shot.members) === '[7,9]' && J(seen['screenshot of its dialog\'s own handle'].shot.members) === '[9]', `every pixel verb of the holder (${Object.keys(VERBS).join(', ')}) puts a program nobody has looked at on its display FIRST — the main's corral, sized to its window, and the dialog's — then does its own; the next verb maps nothing again`, seen);
    // RED: the law before (nothing mapped while the main window is not) — every verb is refused
    const RO = MUTN.write('src/window-reach.js', anchored(fs.readFileSync(require.resolve('../src/window-reach.js'), 'utf8'), 'if (!plan.ok || plan.visible === null) return [];', 'if (!plan.ok || plan.visible !== true) return [];', 'the law before'), 'old-law');
    const Mold = require(MUTN.write('src/server/window-targets-engine.js', anchored(SRCN, "const R = require('../window-reach'); // lane E", `const R = require(${J(RO)}); // lane E`, 'the engine over the law before'), 'old-law'));
    const old = await seenBy(Mold);
    ok(good(old).length === Object.keys(VERBS).length && Object.values(old).every((x) => x.code === 'window_not_visible' && x.then === 0), 'RED CONTROL: the engine over the law before it refuses each of them window_not_visible, nothing mapped', old);
    // who may not: nobody's lease, no share — judged before, as today
    const w1 = await world(ENGINE, { attach: false }), w2 = await world(ENGINE, { share: false });
    const n1 = await w1.ask(VERBS.screenshot), n2 = await w2.ask(VERBS.screenshot);
    ok(n1.code === 'not_attached' && n2.code === 'not_exposed' && n1.did.length === 0 && n2.did.length === 0, 'a caller that does not hold it (not_attached), or that it is not shared with (not_exposed), maps nothing', { n1, n2 });
    // a display the app does not own, and a rung that keeps no corral, are never touched
    const w3 = await world(ENGINE, { rung: 'desktop-singleton' }), n3 = await w3.ask(VERBS.screenshot);
    const Mshared = require(MUTN.write('src/server/window-targets-engine.js', anchored(SRCN, 'capsOf(rec).perWindow && ownsItsDisplay(rec) ? R.unshownFrames(r.windows) : []', 'ownsItsDisplay(rec) || true ? R.unshownFrames(r.windows) : []', 'the guard of the display'), 'any-display'));
    const w4 = await world(Mshared, { rung: 'desktop-singleton' }), n4 = await w4.ask(VERBS.screenshot);
    ok(n3.did.length === 0 && n4.did.length === 1, 'on the person\'s shared Desktop nothing is ever mapped; RED CONTROL: without that guard it would be', { n3, n4 });
    // what stays refused, each in words that say which and what to do
    const w5 = await world(ENGINE, { mapOk: false }), n5 = await w5.ask(VERBS.key), w6 = await world(ENGINE, { frame: false }), n6 = await w6.ask(VERBS.key);
    ok(n5.code === 'window_not_visible' && gateOf(/could not put it there \(xdotool windowmap failed/.test(n5.why)) && n5.did.length === 1 && n6.code === 'window_not_visible' && gateOf(/not on its display just now \(the app has put it away itself/.test(n6.why)) && n6.did.length === 0 && gateOf(/`vibespace-window watch da-nev`/.test(n5.why)) && verdictOf(/`vibespace-window watch da-nev`/.test(n6.why)), 'still refused window_not_visible, no key sent: the mapping FAILED (said with its reason), and a window the app itself took away (no corral)', { n5, n6 });
    await w5.E.auditWritten();
    ok(verdictOf(/"verb":"show-window"[^\n]*"ok":false[^\n]*"code":"inject_failed"/.test(fs.readFileSync(w5.E.auditFile, 'utf8'))), 'a mapping that failed is an audit line, by its code');
    for (const w of [w1, w2, w3, w4, w5, w6]) w.E.shutdown();
    // THROUGH THE REAL ROUTE: a picture too large as a PNG comes as a JPEG only to a caller that asked for one, and says so
    {
      const w7 = await world(ENGINE, { big: true }), appN = require('express')(); ROUTES.setup({ engine: w7.E }); appN.use(ROUTES.router);
      const srvN = await new Promise((res) => { const s0 = appN.listen(0, '127.0.0.1', () => res(s0)); });
      const got = []; for (const q of ['', '&jpeg=1']) { const r = await fetch(`http://127.0.0.1:${srvN.address().port}/api/agent/window/screenshot?handle=da-nev${q}`, { headers: { Authorization: 'Bearer vsst_nev' } }); const m = JSON.parse(r.headers.get('x-window-shot') || '{}'); got.push([r.status, r.headers.get('content-type'), m.format || null, m.pngBytes || null, m.w, m.windows]); await r.arrayBuffer(); }
      await new Promise((r) => srvN.close(r)); w7.E.shutdown();
      ok(J(got) === J([[200, 'image/png', null, null, 1100, 2], [200, 'image/jpeg', 'jpeg', 5311000, 1100, 2]]) && J(w7.shots.map((x) => x.pngOnly)) === '[true,false]', 'the route: image/png for whoever does not ask (an older command too), with jpeg=1 image/jpeg and the PNG\'s size in the header', { got, shots: w7.shots });
    }
    // the real primitive's one command line: the corral around its window, then the map
    const rec7 = path.join(dir, 'xdo-args.txt'), xdo = path.join(dir, 'xdo-args.sh'); fs.writeFileSync(xdo, `#!/bin/sh\necho "$@" >> '${rec7}'\n`); fs.chmodSync(xdo, 0o755);
    const m1 = await WT.showWindows({ bins: { xdotool: xdo }, xenv: { PATH: process.env.PATH }, frames: [11, 12, 13], fits: [{ frame: 11, id: 7, w: 1100, h: 650, inset: false }, { frame: 12, id: 9, w: 300, h: 200, inset: true }, { frame: 99, id: 1, w: 5, h: 5 }, { frame: 13, id: 'x; rm', w: 5, h: 5 }] });
    ok(gateOf(m1.ok) && fs.readFileSync(rec7, 'utf8') === 'windowsize 11 1100 650 windowmap 11 windowmove 9 0 0 windowsize 12 300 200 windowmap 12 windowmap 13\n', 'showWindows: ONE xdotool — each corral put around its window, then mapped; a fit of another corral, or one that is no number, is no argument', fs.readFileSync(rec7, 'utf8'));
  } catch (e) { fail++; console.error('  ✗ §NEV threw:', e.stack || e.message); }
  for (const r of copiesCensus(MUTN.files, MUTN.dir, repo, { minCopies: 3 })) ok(verdictOf(r.pass), '§NEV tree: ' + r.name, r.pass ? undefined : r.detail);
}

// ── lane window-frames: ONE PICTURE IS QUICK — the helper's one saver (src/window-targets-helper.py `picture_of`), over a stand-in
// for the picture library that writes down what it was asked (a machine without the library judges the same rules; the real one:
// test-window-dialog ④). Times are measured, never asserted: the level asked of the library is the fact.
console.log('§PIC one picture is quick, and small enough for a reader');
{
  const zlib = await import('node:zlib');
  const HELPER = path.join(repo, 'src', 'window-targets-helper.py');
  const DRIVER = `
import sys, json, types, base64
asked = []
class PB:
    def __init__(s, px, w, h, n, stride=None): s.px, s.w, s.h, s.n, s.stride = px, w, h, n, stride or w * n
    get_width = lambda s: s.w
    get_height = lambda s: s.h
    get_rowstride = lambda s: s.stride
    get_n_channels = lambda s: s.n
    get_pixels = lambda s: s.px
    def save_to_bufferv(s, kind, keys, vals):
        asked.append([kind, list(keys), list(vals), s.n])
        if kind == 'jpeg' and SIZES.get('jpeg') is None: raise RuntimeError('no jpeg here')
        size = SIZES['jpeg'][vals[0]] if kind == 'jpeg' else SIZES['png'][vals[0]]
        return True, (kind[0] * size).encode()
gi = types.ModuleType('gi'); gi.require_version = lambda *a: None
repo = types.ModuleType('gi.repository'); repo.Atspi = object()
repo.GLib = types.SimpleNamespace(Bytes=types.SimpleNamespace(new=lambda b: b))
repo.GdkPixbuf = types.SimpleNamespace(Colorspace=types.SimpleNamespace(RGB=0), Pixbuf=types.SimpleNamespace(new_from_bytes=lambda b, c, a, bits, w, h, st: PB(b, w, h, 4 if a else 3, st)))
gi.repository = repo; sys.modules['gi'] = gi; sys.modules['gi.repository'] = repo
m = {'__name__': 'helper'}; exec(compile(open(sys.argv[1]).read(), 'helper', 'exec'), m)
flat = b''.join(bytes([x // 8 * 8 % 256, y % 4 * 60, 90, 255]) for y in range(64) for x in range(60)); pad = b''.join(flat[y * 240:y * 240 + 240] + b'pads' for y in range(64))
import random; random.seed(3); noise = bytes(random.randrange(256) for _ in range(60 * 64 * 4))
out = {}
for name, px, stride, sizes, most, only in (
    ('small', flat, 240, {'png': {'1': 900, '6': 90}}, 1000, False),
    ('flat, too large', pad, 244, {'png': {'1': 5000, '6': 90}}, 4000, False),
    ('flat, too large, a named png', pad, 244, {'png': {'1': 5000, '6': 90}}, 4000, True),
    ('noisy, too large', noise, 240, {'png': {'1': 50000, '6': 40000}, 'jpeg': {'90': 800, '75': 500, '50': 300}}, 1000, False),
    ('noisy, a second quality', noise, 240, {'png': {'1': 50000, '6': 40000}, 'jpeg': {'90': 1800, '75': 900, '50': 300}}, 1000, False),
    ('noisy, a named png', noise, 240, {'png': {'1': 50000, '6': 40000}, 'jpeg': {'90': 800}}, 1000, True),
    ('noisy, no jpeg on the machine', noise, 240, {'png': {'1': 50000, '6': 40000}, 'jpeg': None}, 1000, False)):
    SIZES = sizes; asked.clear()
    f, d, was = m['picture_of'](PB(px, 60, 64, 4, stride), only, most)
    out[name] = {'format': f, 'bytes': len(d), 'was': was, 'asked': [[a[0], a[2][0], a[3]] for a in asked], **({'data': base64.b64encode(d).decode()} if d[:4] == b'\\x89PNG' else {})}
print(json.dumps({'most': m['PICTURE_MAX'], 'out': out, 'flat': base64.b64encode(b''.join(flat[i:i + 3] for i in range(0, len(flat), 4))).decode()}))
`;
  const drive = async (file) => { const r = await run('python3', ['-c', DRIVER, file], { PATH: process.env.PATH }, 20000); try { return JSON.parse(r.stdout); } catch { return { err: (r.stderr || (r.err && r.err.message) || '').slice(-400) }; } };
  /** a PNG's own pixels: eight bits, RGB, no interlace, every row with filter 0 */
  const rgbOf = (buf) => { const cs = {}; for (let i = 8; i < buf.length;) { const n = buf.readUInt32BE(i), k = buf.toString('latin1', i + 4, i + 8); (cs[k] ||= []).push(buf.subarray(i + 8, i + 8 + n)); if (zlib.crc32 && zlib.crc32(buf.subarray(i + 4, i + 8 + n)) !== buf.readUInt32BE(i + 8 + n)) return null; i += 12 + n; } const w = cs.IHDR[0].readUInt32BE(0), h = cs.IHDR[0].readUInt32BE(4), raw = zlib.inflateSync(Buffer.concat(cs.IDAT)), rows = []; for (let y = 0; y < h; y++) { if (raw[y * (w * 3 + 1)] !== 0) return null; rows.push(raw.subarray(y * (w * 3 + 1) + 1, (y + 1) * (w * 3 + 1))); } return { w, h, kind: [...cs.IHDR[0].subarray(8)].join(), px: Buffer.concat(rows) }; };
  if ((await run('python3', ['-c', 'pass'])).err) skip('§PIC python3 is not on this machine');
  else {
    const p = await drive(HELPER), o = p.out || {};
    const roads = (x) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, `${v.format} ${v.asked.map((a) => `${a[0]}${a[1]}/${a[2]}`).join(' ')}`]));
    const WANT = { small: 'png png1/4', 'flat, too large': 'png png1/4', 'flat, too large, a named png': 'png png1/4', 'noisy, too large': 'jpeg png1/4 jpeg90/3', 'noisy, a second quality': 'jpeg png1/4 jpeg90/3 jpeg75/3', 'noisy, a named png': 'png png1/4', 'noisy, no jpeg on the machine': 'png png1/4 jpeg90/3' };
    ok(!p.err && JSON.stringify(roads(o)) === JSON.stringify(WANT), 'the roads: every picture is asked of the library at LEVEL 1 and never at a slower one; over the bound a flat one is written without filters (no call), a noisy one as a JPEG of its RGB, at the first quality that fits; a named .png and a machine with no JPEG keep the PNG', p.err || roads(o));
    ok(!p.err && o.small.bytes === 900 && o['noisy, too large'].bytes === 800 && o['noisy, too large'].was > 4000 && o['noisy, a second quality'].bytes === 900 && o['noisy, a named png'].bytes > 1000 && o['noisy, no jpeg on the machine'].bytes > 1000 && o.small.was === null, 'the sizes: under the bound where there is a road, the size as a PNG said beside a JPEG, nothing lost where there is none', o);
    const back = !p.err && [o['flat, too large'], o['flat, too large, a named png']].map((x) => (x.data ? rgbOf(Buffer.from(x.data, 'base64')) : null));
    ok(!!back && back.every((b) => !!b && b.w === 60 && b.h === 64 && b.kind === '8,2,0,0,0' && b.px.equals(Buffer.from(p.flat, 'base64'))) && o['flat, too large'].bytes <= 4000, `the flat road is a whole PNG with the very same pixels (${o['flat, too large'] && o['flat, too large'].bytes} bytes, its rows' padding and alpha left out)`, back);
    const slow = path.join(dir, 'helper-slow.py'); fs.writeFileSync(slow, anchored(fs.readFileSync(HELPER, 'utf8'), 'pb.save_to_bufferv("png", ["compression"], ["1"])', 'pb.save_to_bufferv("png", ["compression"], ["6"])', 'the slow level'));
    const ps = await drive(slow);
    ok(!ps.err && JSON.stringify(roads(ps.out)) !== JSON.stringify(WANT) && roads(ps.out).small === 'png png6/4', 'RED CONTROL: a saver at the library\'s usual level is red here by the level it asked', ps.err || roads(ps.out));
    const HSRC = fs.readFileSync(HELPER, 'utf8'), cliMax = Number((/const PICTURE_MAX = (\d+);/.exec(fs.readFileSync(path.join(repo, 'data/bin/vibespace-window'), 'utf8')) || [])[1]);
    ok(p.most === 3750000 && cliMax === p.most && !/\.savev\(/.test(HSRC) && (HSRC.match(/write_picture\((?:pb|canvas), out, bool\(req\.get\("pngOnly"\)\)\)/g) || []).length === 2, 'ONE bound (5 MB as base64 text), the command\'s mirror the same; both pictures of the helper go through the one saver and nothing else writes one', { helper: p.most, cli: cliMax });
  }
}

for (const c of children) endOwn(c, nameOf(c), 'SIGTERM');
for (const t = Date.now() + 3000; Date.now() < t && [...children].some(running);) await sleep(25);
{ const rest = await endRest([...children].map((c) => [c, nameOf(c)])); ok(rest.ok, `B-a2fc: nothing this suite started runs on (${rest.held} of its own, ${rest.stood.length} ended hard)`, rest); }
console.log(`\n${pass} passed, ${fail} failed, ${skipped} skipped`);
cleanup();
process.exit(fail ? 1 : 0);
