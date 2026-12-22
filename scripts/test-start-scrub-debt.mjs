#!/usr/bin/env node
// B-1279 (主开发 r9295 / r9296, lane bl-ci): THE DEBT OF STARTS OUTSIDE THE ONE SCRUB, ONE TABLE FOR EVERY LANE.
// Every scripts/test-*.mjs and scripts/measure-*.mjs is read as TEXT (never run). A HUB START is a spawn / fork / execFile / execFileSync / spawnSync whose
// first arguments name the script 'server.js' — a git command that only names the file (git -C, ls-files, grep, archive) is never
// one; a CHROME START is a spawn / execFile / execFileSync / spawnSync of a Chrome binary name, or the shared starts launchChrome /
// startChrome / doorLaunchChrome where the file defines none of its own. A start is OUTSIDE when its environment is not built
// through driverEnv (scripts/lib/keeper-record-ends.mjs, THE ONE SCRUB: the session's names never, with runnerNames: false the
// runner's own VIBESPACE_* / AGENT_BROWSER_* dropped, a home under the run's own folder) — directly, or by a name EVERY
// declaration of which is one or spreads one: test-pid-identity's judge for the box rows it holds at zero (r8722 / r8939), as it
// stands. The table scripts/fixtures/start-scrub-debt.json holds ONE ROW A FILE {hub, chrome}, in ONE BLOCK A LANE (r9477 (2b)): lane
// bl-ci's block (its kit-only suites, and test-ci-gate.mjs), lane bl-tests-a's (its box-run ones), lane lg-vault-file's (suites
// moved in from bl-ci's block, 主开发 r10850 / r10904), lane bl-jobs's (eleven moved in, 主开发 r10965), lane card-door-in-chat's (ten moved in,
// 主开发 r11111), lane bl-vault's (twelve moved in, 主开发 r11270), lane bl-windows's (ten moved in, 主开发 r11577) — a lane's slice touches only its
// own block and its own ratchet line, so two lanes' slices pick in either order with nothing computed at the pick.
// RED: a file above its row, or a file with a start outside and no row (a NEW start outside the scrub); a file below its row, a row
// whose file has none or is gone (lower or remove the row in the commit that cures it); a block of another lane than the two, or
// a file in two blocks; a lane's ratchet [rows, hub, chrome] that rises other than by a MOVE (r10904: below), or whose last entry is
// not that lane's totals, or a lane
// with a block and no ratchet (or the reverse). THE TWO WAYS OUT of a start outside (主开发 r9481): a START goes through the one
// scrub; a PLANT (a text a leg reads) is built at run time from pieces, so the file's text holds no start — the judge never skips a
// literal (a child program written as a template and run is a real start).
// THE SECOND LAW (主开发 r9620 / r9623, lane bl-ci): EVERY START THROUGH THE ONE SCRUB NAMES A TEMP FOLDER OF ITS RUN'S OWN. The scrub
// keeps a TMPDIR only under a root the start names, so a start that names none hands its children the shared /tmp (S1's find: a hub's
// «cc-socks» left there under a fixed name of ours, where the run's private folder held it before). A start THROUGH the scrub (a hub,
// a browser, the driver's binary or runtime, its env built through driverEnv — directly, by a name every declaration of which is one,
// or by a local wrapper whose body is driverEnv) NAMES ONE when driverEnv is handed `tmp:`, a TMPDIR is set beside the scrub (a named
// base followed to EVERY declaration, a local wrapper's body), or a runtime is handed `tmpDir:`. The table's second part, noTemp, holds
// ONE ROW A FILE {n} in ONE BLOCK A LANE, and SCRUB_TEMP_RATCHET [rows, starts] a lane only falls — the first law's reds, word for word.
// A RATCHET RESTATED IN PLACE (an entry rewritten, not one appended) needs a judge change NAMED in the same commit: the census cannot
// see such a rise by itself (主开发 r9747 (4)). THE PLACE, NOT THE WORD (r9680 / r9747): a folder handed INTO the scrub counts only under
// a root that call is handed — a constant followed to its ONE declaration and never past a reassignment, a named base only when EVERY
// declaration of it does, never a path that climbs out of its root ('..') — and no folder counts that is the runner's own (os.tmpdir(),
// the process's TMPDIR) or that a spread of the process's environment after it takes back. Each of those has a planted red below.
// WHERE THE JUDGE CANNOT FOLLOW A NAME IT FAILS TOWARD RED, ON EVERY LEG (主开发 r9823 (1)): a bare name it cannot follow to ONE
// declaration it is not reassigned after (a parameter, an import, a default, a name declared twice, null) is no folder of the run's own.
// KNOWN LIMITS of a judge that reads text, each with the way it fails (r9823 (2)):
//   · a name has no scope — a parameter is resolved against the same-named declarations in the file (a value: exactly ONE, two read
//     red; a named base: EVERY one): toward GREEN when they name a rooted folder (a parameter beside a rooted constant of its name;
//     test-browser-live holds such a pair, red only because its constant is not rooted), toward red otherwise; a name that is a
//     parameter anywhere is never read as a copy of the process's environment: toward GREEN;
//   · a call's or a member's value (tmp: mk(), tmp: opts.dir) is taken as the run's own, and one mkdtemp in a value's chain
//     whitelists it (x || mkdtemp(…)): toward GREEN — no follow is built (主开发 r10355): every MEMBER at a start through the scrub is
//     PRINTED, file, line and the member, as U4's input (the door at the act judges the value the child is handed);
//   · a start of the DRIVER OUTSIDE the scrub is counted by NO law: the first law counts hub and Chrome starts, the second judges a
//     start only through the scrub — toward GREEN, BY RULING (主开发 r10390): the probe's print read 294 such starts in 78 files, and
//     the pattern's bare names take other programs for the driver, so the text judge is not widened; the list is U4's migration list
//     (the door at the act), and the real driver on a person's machine is cured by the lanes that own the files, none with a row;
//   · a declaration inside a comment is read as one: either way (the second law reads the file with its comments out; a regex literal
//     in the text can still be taken for a comment or a string: either way);
//   · TMPDIR written AFTER an env is built — a member write (env.TMPDIR = …), Object.assign, env[k] in a loop: as a setter it reads red
//     (the live suites that do it hold rows), as an overwrite of an own folder it is not seen: toward GREEN; so is a quoted key
//     ('TMPDIR': …) after the scrub, a member's spread (...w.env) after it, and a name shadowed in a for (const T of …) or a catch (T);
//   · path.resolve(R, X) with X a name holding an absolute folder: X is not judged: toward GREEN;
//   · a declarator read across lines with no semicolon (ASI): two declarations: toward RED;
//   · the harness's display helper vncEnv() (scripts/scratch.mjs) is read as naming no TMPDIR, by name — its return is the display's
//     two names; a spread of any other call the judge cannot read fails toward RED (r9876 (2));
//   · a reassignment after a comma or a colon is not seen, so the name is followed to its declaration: toward GREEN;
//   · Object.assign(…, process.env) after the scrub is not read as a spread: toward GREEN;
//   · a path piece that climbs out, read from another file (path.join(R, SUB)): toward GREEN;
//   · a template literal nesting a backtick inside ${} ends the value early: either way;
//   · a default on its own line in a multi-line parameter list reads as a reassignment, so the name is not followed: toward RED;
//   · a '/…' piece is read as out of the root for path.join too (only path.resolve restarts there): toward RED.
// Every rule has a PLANTED red below (the plants are built at run time, so this file's own text holds no start).
import './scratch.mjs';   // FIRST (B-ba47): a NEW suite takes the re-home before any of its code (§113)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { checker } from './lib/check.mjs';
import { scratchDir, CSP_REPORTS_ENV, anchored } from './scratch.mjs';
import { HARNESS_OWN, SOCKET_BASE_ENV } from './lib/keeper-record-ends.mjs';
import { ownSocketBase, baseRefusedLine } from './lib/hub-socket-base.mjs';   // the third law's helper (主开发 r15610)
import { SOCKET_BASE_PREFIX } from './scratch-run.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const VNC = ['vnc', 'Env'].join('');   // the harness's display helper (scripts/scratch.mjs), named from pieces: its whole word in this file's code would read it as a server-booting suite (ci.mjs THE TIER RULE)

const { ok, report } = checker({ whole: true });
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TABLE_REL = 'scripts/fixtures/start-scrub-debt.json';
const LANES = Object.freeze(['bl-ci', 'bl-tests-a', 'lg-vault-file', 'bl-jobs', 'card-door-in-chat', 'bl-vault', 'bl-windows']);
// THE RATCHET of the table's totals [rows, hub starts, Chrome starts], one entry appended at each lowering, NEVER rising but by a MOVE
// (主开发 r10904: rows leave one lane's block for another's, every count as it stood, both entries naming the move — ratchetMoves) (the over
// ratchet's form, scripts/test-ci-gate.mjs)
// ONE RATCHET A LANE (主开发 r9477 (2b)), an entry a line; each lane appends ONE lower entry in the commit that lowers its rows
const SCRUB_DEBT_RATCHET = Object.freeze({
  'bl-ci': Object.freeze([
    [257, 147, 244],   // 2026-12-06, lane bl-ci, 主开发 r9477: the lane's first entry (record 3318's table read at the release; test-ci-gate.mjs's row moved in)
    [252, 127, 241],   // 2026-12-06, lane bl-ci, 主开发 r9481: the five plant-text suites' starts built at run time from pieces — their rows gone
    [212, 82, 218],   // 2026-12-06, lane bl-ci, 主开发 r9477 (4) / r9519: S1 — forty suites' hub and browser starts through the one scrub (driverEnv over the base each start took; the names set after it as they were) — their rows gone
    [204, 78, 205],   // 2026-12-09, lane bl-ci, 主开发 r10850: eight rows move to lane lg-vault-file's block, every count as it stood (8 rows, 4 hub, 13 Chrome) — nothing cured, nothing counted anew
    [191, 75, 192, { move: 'r10904', to: 'lg-vault-file' }],   // 2026-12-09, lane bl-ci, 主开发 r10904: thirteen rows move to lane lg-vault-file's block, every count as it stood (13 rows, 3 hub, 13 Chrome) — a MOVE, named on both lanes' entries
    [180, 73, 181, { move: 'r10965', to: 'bl-jobs' }],   // 2026-12-10, lane bl-ci, 主开发 r10965: eleven rows move to lane bl-jobs's block, every count as it stood (11 rows, 2 hub, 11 Chrome) — a MOVE, named on both lanes' entries
    [164, 73, 165],   // 2026-12-10, lane bl-ci, 主开发 r10985: slice 1 — the sixteen suites whose one Chrome start is scripts/cdp-page-target.mjs's startChrome / launchChrome, each start handed driverEnv (the one scrub, runnerNames off) with its suite's own temp folder; their rows gone (16 rows, 0 hub, 16 Chrome)
    [152, 69, 152, { move: 'r11031', to: 'lg-vault-file' }],   // 2026-12-10, lane bl-ci, 主开发 r11031: twelve rows move to lane lg-vault-file's block, every count as it stood (12 rows, 4 hub, 13 Chrome) — a MOVE, named on both lanes' entries
    [137, 60, 137, { move: 'r11065', to: 'lg-vault-file' }],   // 2026-12-10, lane bl-ci, 主开发 r11065: fifteen rows move to lane lg-vault-file's block, every count as it stood (15 rows, 9 hub, 15 Chrome) — a MOVE, named on both lanes' entries
    [129, 60, 129],   // 2026-12-10, lane bl-ci, 主开发 r11064: slice 2 — the eight suites whose one Chrome start is a direct spawn handed { ...process.env, HOME: chromeHome }, each now handed driverEnv (the one scrub, runnerNames off) with its suite's own temp folder; their rows gone (8 rows, 0 hub, 8 Chrome)
    [119, 56, 119, { move: 'r11111', to: 'card-door-in-chat' }],   // 2026-12-10, lane bl-ci, 主开发 r11111: ten rows move to lane card-door-in-chat's new block, every count as it stood (10 rows, 4 hub, 10 Chrome) — a MOVE, named on both lanes' entries
    [97, 56, 97],   // 2026-12-10, lane bl-ci, 主开发 r11149: slice 3 — the twenty-two suites whose one Chrome start is a direct spawn handed { ...process.env, HOME: chromeHome }, each now handed driverEnv (the one scrub, runnerNames off) with its suite's own temp folder; their rows gone (22 rows, 0 hub, 22 Chrome)
    [85, 53, 85, { move: 'r11270', to: 'bl-vault' }],   // 2026-12-11, lane bl-ci, 主开发 r11270: twelve rows move to lane bl-vault's new block, every count as it stood (12 rows, 3 hub, 12 Chrome) — a MOVE, named on both lanes' entries
    [67, 53, 67],   // 2026-12-11, lane bl-ci, 主开发 r11298: slice 4 — the eighteen suites whose one Chrome start is a direct spawn handed no env (the whole process env inherited), each now handed driverEnv (the one scrub, runnerNames off) with its suite's own temp folder; their rows gone (18 rows, 0 hub, 18 Chrome)
    [61, 53, 61],   // 2026-12-12, lane bl-ci, 主开发 r11406: slice 5 — the six suites whose one Chrome start is handed a NAMED env by shorthand, built from the whole process env, now built on driverEnv (the one scrub, runnerNames off) with its suite's own temp folder; HOME, XDG_RUNTIME_DIR and one face's FONTCONFIG_FILE still set after it; their rows gone (6 rows, 0 hub, 6 Chrome)
    [51, 53, 51, { move: 'r11577', to: 'bl-windows' }],   // 2026-12-13, lane bl-ci, 主开发 r11577: ten rows move to lane bl-windows's new block, every count as it stood (10 rows, 0 hub, 10 Chrome) — a MOVE, named on both lanes' entries
    [45, 35, 45],   // 2026-12-12, lane bl-ci, 主开发 r11409: hub slice A1 — 16 suites whose hub start(s) handed the whole process env (18 hub starts) now start through driverEnv in the train's hub form (TMPDIR the suite's own folder), and whose one Chrome start goes through the one scrub with the same folder; their rows gone (16 rows, 18 hub, 16 Chrome)
    [32, 22, 32],   // 2026-12-12, lane bl-ci, 主开发 r11409: hub slice A2 — 13 suites whose hub start(s) handed the whole process env (13 hub starts) now start through driverEnv in the train's hub form (TMPDIR the suite's own folder), and whose one Chrome start goes through the one scrub with the same folder; their rows gone (13 rows, 13 hub, 13 Chrome)
    [25, 15, 25],   // 2026-12-12, lane bl-ci, 主开发 r11409: hub slice B — 7 suites whose hub start(s) handed the whole process env (7 hub starts) now start through driverEnv in the train's hub form (TMPDIR the suite's own folder), and whose one Chrome start goes through the one scrub with the same folder; their rows gone (7 rows, 7 hub, 7 Chrome)
    [20, 10, 20],   // 2026-12-12, lane bl-ci, 主开发 r11409 / r11426: hub slice C — the five suites whose hub base was cut by hand (and test-stage-preview's browser base) now built by one local function on the one scrub, the names it keeps dropped after it with their reasons, a leg reading a planted copy; each Chrome start through the scrub with the suite's own folder; their rows gone (5 rows, 5 hub, 5 Chrome)
    [13, 2, 13],   // 2026-12-12, lane bl-ci, 主开发 r11409 / r11420 / r11428: hub slice D — seven suites' hub start(s) (eight) through driverEnv in the train's hub form and their Chrome starts through the one scrub, each with the suite's own folder; the four hubs that had no home of their own now have one under the suite's folder (0700, scratchDir); three suites' text named beside the form; their rows gone (7 rows, 8 hub, 7 Chrome)
    [11, 0, 11],   // 2026-12-12, lane bl-ci, 主开发 r11409: hub slice E — the last two hub rows of the block: test-roster-reset-eta's wrapper on the train's hub form, its env built at the spawn with the scrubbed spread first and the reassigned name a shape, never an env; test-run-collapse-fold's two starts in its own spelling; their rows gone (2 rows, 2 hub, 2 Chrome); no hub start is left in lane bl-ci's block
    [1, 0, 1],   // 2026-12-14, the integrator for lane bl-ci, 主开发 r12021: count only — the block s totals at the train s tip after pick 2b on 2.369.443 (the fixture set by the pick s scrub class to the coordinator s end state: 1 row, 0 hub, 1 Chrome, scripts/test-foryou-honest-chrome.mjs); the entry before it read 11/0/11 against that block — nothing cured, nothing moved
    [0, 0, 0],   // 2026-12-15, lane bl-tests-a for lane bl-ci's block (主开发 r12768: «yours by my word»): slice D1 — test-foryou-honest-chrome's one Chrome start through driverEnv with a temp folder of its own; the block empty
  ]),
  'bl-tests-a': Object.freeze([
    [35, 72, 55],   // 2026-12-06, set by lane bl-ci for lane bl-tests-a, 主开发 r9477: the lane's first entry
    [33, 27, 32],   // 2026-12-06, lane bl-tests-a, 主开发 r9478 / r9490: the plant slice (test-architecture, test-pid-identity: the planted starts built at run time from pieces)
    [28, 20, 27],   // 2026-12-06, lane bl-tests-a, 主开发 r9478 / r9490: box slice desktop-app (a) (notify, rung-chrome, window, fixed, snap)
    [24, 16, 24],   // 2026-12-06, lane bl-tests-a, 主开发 r9478 / r9490: box slice desktop-app (b) (small-chrome, vnc-fit, xpra, office-desktop)
    [18, 13, 17],   // 2026-12-06, lane bl-tests-a, 主开发 r9478 / r9490: box slice app and display (a11y-bus-tree, secrets-chrome, register-ui, witness-ui, remoteapp-card, docx-viewer)
    [14, 10, 13],   // 2026-12-06, lane bl-tests-a, 主开发 r9478 / r9490: box slice browser (live-ui, profiles-ui, propose-chrome, passkey-ui; tier3-chrome stands)
    [10, 6, 8],   // 2026-12-06, lane bl-tests-a, 主开发 r9478 / r9490: box slice chat and harness (a) (queue-steer, claude-steer-chrome, claude-wrapper-queue, harness-honesty)
    [6, 2, 5],   // 2026-12-06, lane bl-tests-a, 主开发 r9478 / r9490: box slice chat and harness (b) (permission-rules, opencode-s9, graduate-dial, init-frame)
    [1, 0, 1],   // 2026-12-06, lane bl-tests-a, 主开发 r9478 / r9490: box slice window and the rest (window-drag-ui, window-dialog, window-target, sync-fs-guard-server, vault-focus-pin-kernel)
    [0, 0, 0],   // 2026-12-09, lane bl-tests-a, 主开发 r10213 (d) / r10532: test-browser-tier3-chrome's Chrome starts through the one scrub (measured first: box row 2905) — its row leaves; the lane's first-law block is empty
  ]),
  'lg-vault-file': Object.freeze([
    [8, 4, 13],   // 2026-12-09, set by lane bl-ci for lane lg-vault-file, 主开发 r10850: the lane's first entry — eight rows moved in from lane bl-ci's block, every count as it stood
    [0, 0, 0],   // 2026-12-09, lane lg-vault-file, 主开发 r10864: the slice — the eight suites' four hub and thirteen Chrome starts through the one scrub, each naming its suite's own temp folder (scratchDir, 0700): the lane's block is empty
    [13, 3, 13, { move: 'r10904', from: 'bl-ci' }],   // 2026-12-09, set by lane bl-ci for lane lg-vault-file, 主开发 r10904: thirteen rows moved in from lane bl-ci's block, every count as it stood — a RISE BY A MOVE (the two blocks' sums equal before and after)
    [0, 0, 0],   // 2026-12-09, lane lg-vault-file, 主开发 r10926: the second slice — the thirteen suites' three hub and thirteen Chrome starts through the one scrub, each naming its suite's own temp folder (scratchDir, 0700): the lane's block is empty again
    [12, 4, 13, { move: 'r11031', from: 'bl-ci' }],   // 2026-12-10, set by lane bl-ci for lane lg-vault-file, 主开发 r11031: twelve rows moved in from lane bl-ci's block, every count as it stood — a RISE BY A MOVE (the two blocks' sums equal before and after)
    [0, 0, 0],   // 2026-12-10, lane lg-vault-file, 主开发 r11039: the third slice — the twelve suites' four hub and thirteen Chrome starts through the one scrub, each naming its suite's own temp folder (scratchDir, 0700): the lane's block is empty again
    [15, 9, 15, { move: 'r11065', from: 'bl-ci' }],   // 2026-12-10, set by lane bl-ci for lane lg-vault-file, 主开发 r11065: fifteen rows moved in from lane bl-ci's block, every count as it stood — a RISE BY A MOVE (the two blocks' sums equal before and after)
    [0, 0, 0],   // 2026-12-10, lane lg-vault-file, 主开发 r11076: the fourth slice — the fifteen suites' nine hub and fifteen Chrome starts through the one scrub, each naming its suite's own temp folder (scratchDir, 0700): the lane's block is empty again
  ]),
  'bl-jobs': Object.freeze([
    [0, 0, 0],   // 2026-12-10, set by lane bl-ci for lane bl-jobs, 主开发 r10965: the lane's first entry — its block empty (a move is never a lane's first entry: ratchetMoves reads a move only where both lanes have an entry before it)
    [11, 2, 11, { move: 'r10965', from: 'bl-ci' }],   // 2026-12-10, set by lane bl-ci for lane bl-jobs, 主开发 r10965: eleven rows moved in from lane bl-ci's block, every count as it stood — a RISE BY A MOVE (the two blocks' sums equal before and after)
    [0, 0, 0],   // 2026-12-10, lane bl-jobs, 主开发 r10965 / r10986: the slice — the eleven suites' two hub and eleven Chrome starts through the one scrub, each naming its suite's own temp folder (scratchDir, 0700, removed at its exit): the lane's block is empty
  ]),
  'card-door-in-chat': Object.freeze([
    [0, 0, 0],   // 2026-12-10, set by lane bl-ci for lane card-door-in-chat, 主开发 r11111: the lane's first entry — its block empty (a move is never a lane's first entry: ratchetMoves reads a move only where both lanes have an entry before it)
    [10, 4, 10, { move: 'r11111', from: 'bl-ci' }],   // 2026-12-10, set by lane bl-ci for lane card-door-in-chat, 主开发 r11111: ten rows moved in from lane bl-ci's block, every count as it stood — a RISE BY A MOVE (the two blocks' sums equal before and after)
    [0, 0, 0],   // 2026-12-10, lane card-door-in-chat, 主开发 r11101 / r11103 / r11112: the slice — the ten suites' four hub and ten Chrome starts through the one scrub, each naming its suite's own temp folder (scratchDir, 0700, removed with it): the lane's block is empty
  ]),
  'bl-vault': Object.freeze([
    [0, 0, 0],   // 2026-12-11, set by lane bl-ci for lane bl-vault, 主开发 r11270: the lane's first entry — its block empty (a move is never a lane's first entry: ratchetMoves reads a move only where both lanes have an entry before it)
    [12, 3, 12, { move: 'r11270', from: 'bl-ci' }],   // 2026-12-11, set by lane bl-ci for lane bl-vault, 主开发 r11270: twelve rows moved in from lane bl-ci's block, every count as it stood — a RISE BY A MOVE (the two blocks' sums equal before and after)
    [0, 0, 0],   // 2026-12-11, lane bl-vault, 主开发 r11295: the slice — the twelve suites' three hub and twelve Chrome starts through the one scrub, each naming its suite's own temp folder (scratchDir, 0700): the lane's block is empty
  ]),
  'bl-windows': Object.freeze([
    [0, 0, 0],   // 2026-12-13, set by lane bl-ci for lane bl-windows, 主开发 r11577: the lane's first entry — its block empty (a move is never a lane's first entry: ratchetMoves reads a move only where both lanes have an entry before it)
    [10, 0, 10, { move: 'r11577', from: 'bl-ci' }],   // 2026-12-13, set by lane bl-ci for lane bl-windows, 主开发 r11577: ten rows moved in from lane bl-ci's block, every count as it stood — a RISE BY A MOVE (the two blocks' sums equal before and after)
    [0, 0, 0],   // 2026-12-13, lane bl-windows, 主开发 r11578 / r11612: the slice — the ten suites' ten Chrome starts through the one scrub, each naming its suite's own temp folder (scratchDir, 0700): the lane's block is empty
  ]),
});
// THE SECOND LAW's RATCHET [rows, starts with no temp folder of their own], ONE A LANE, an entry a line, NEVER rising but by a MOVE (the same form)
const SCRUB_TEMP_RATCHET = Object.freeze({
  'bl-ci': Object.freeze([
    [0, 0],   // 2026-12-07, lane bl-ci, 主开发 r9623: the lane's first entry — every start of its suites names its own folder (S1's follow; test-boot-keeps-version and test-update-road cured with the census)
  ]),
  'bl-tests-a': Object.freeze([
    [14, 68],   // 2026-12-07, set by lane bl-ci for lane bl-tests-a, 主开发 r9623: the lane's first entry, RESTATED IN PLACE by two NAMED judge changes (the census cannot see a rise made in place; the judge change is named in the commit that makes it): r9680 (a place, never a word) [12, 64] → [14, 64] — +2 Chrome starts the word-judge passed (test-browser-bind-stall, test-browser-paired-scope: «TMPDIR» stood only in an exclusion list), −2 driver starts of test-browser-live; r9747 (1) (a named base followed into the scrub counts only when EVERY declaration of it does) [14, 64] → [14, 66] — those two test-browser-live driver starts (its local run() helpers) count again: they hand driverEnv a PARAMETER, `e`, which the r9680 judge looked up file-wide and took through ANY declaration of the name ; r9876 (2) (a spread after the scrub the judge cannot follow — a parameter — sets the runner's TMPDIR back) [14, 66] → [14, 68]: test-browser-live's abRun (`...pairsEnv`) and test-browser-ephemeral-wired's driver start (`...extra`), each a parameter spread after the run's own folder
    [4, 19],   // 2026-12-08, lane bl-tests-a, 主开发 r10130: the rows the judge printed above their counts lowered at the lane's next slice (r9627 (4)) — ten files at 0 removed, test-browser-live 13 → 10, test-browser-mediation-chrome 22 → 4
    [2, 14],   // 2026-12-08, lane bl-tests-a, 主开发 r10213 / r10222: slice (a) — test-browser-ephemeral-life (2) and test-browser-ephemeral-wired (3) name their temp folders at their starts
    [2, 11],   // 2026-12-08, lane bl-tests-a, 主开发 r10213 (b) / r10222 / r10228: slice (b) — test-browser-mediation-chrome's three version probes name the suite's CLI temp folder at their starts (4 → 1: its driver ask stays, the coordinator's ruling first)
    [1, 10],   // 2026-12-08, lane bl-tests-a, 主开发 r10233 (i): test-browser-mediation-chrome's driver ask names the suite's CLI temp folder at its start (its two world-root callers gain that one name) — its row leaves (1 → 0)
    [0, 0],   // 2026-12-08, lane bl-tests-a, 主开发 r10213 (c): slice (c) — test-browser-live's ten starts name RUN_TMP at their starts (leg ⑭'s holder ask gains that one name, r10233 (i)'s form) — its row leaves (10 → 0): the lane's second-law block is empty
  ]),
});
const TEMP_OUT = 'the way out: the start names a temp folder of its run\'s own — driverEnv\'s tmp:, a TMPDIR set after the scrub, or a runtime\'s tmpDir: (a folder under the scratch root — the suite\'s own minted folder — 0700, removed with the suite)';
const WAYS_OUT = 'two ways out: a START goes through the one scrub (driverEnv), a PLANT is built at run time from pieces so the file\'s text holds no start';

// ── THE JUDGE (test-pid-identity's, ported as it stands) ──
const SHARED = Object.freeze(['launchChrome', 'startChrome', 'doorLaunchChrome']);
const SPAWNERS = Object.freeze(['spawn', 'execFile', 'execFileSync', 'spawnSync']);
/** THE ONE HELPER FOR A NAME's END (主开发 r10342 (A) / r10355, lane bl-ci): a name ends where no identifier character follows it. A `\b`
 *  after a name ending in «$» never holds (the name is missed, or cut to its stem), and after a closing quote it never holds at all — the
 *  driver's quoted name went unseen by that, so its starts were judged by no law. Every name a pattern of this judge reads ends by this
 *  helper; a quoted literal ends at its closing quote, the next character a comma or the call's close. */
const NAME_END = '(?![\\w$])';
const START = new RegExp(`\\b(${['execFileSync', 'execFile', 'spawnSync', 'spawn', 'fork', ...SHARED, 'createBrowserRuntime', 'createBrowserFacts'].join('|')})\\(`, 'g');
const DRIVER_ARG = new RegExp(`^\\s*(?:(?:REAL_AB|realBin|ab|REAL9|REALg|REAL10|rb|abBin|AB_BIN|bin)${NAME_END}|'agent-browser'(?=\\s*[,)]))`);   // the driver's binary (test-pid-identity's names), each alternative ending at its own boundary (r10342 (A))
const CHROME_ARG = /^\s*(CHROME|INNER_CHROME|HUMAN|chromeBin|CHROME_BIN|CHROME_PATH|chromePath|chromeExe|CHROME_EXE|chrome)\b\s*,/;
const callText = (s, i) => {
  let k = s.indexOf('(', i), depth = 0; const st = [];
  while (k < s.length) {
    const c = s[k], top = st[st.length - 1];
    if (top === "'" || top === '"') { if (c === '\\') { k += 2; continue; } if (c === top) st.pop(); k++; continue; }
    if (top === '`') { if (c === '\\') { k += 2; continue; } if (c === '`') { st.pop(); k++; continue; } if (s.startsWith('${', k)) { st.push('{'); k += 2; continue; } k++; continue; }
    if (c === "'" || c === '"' || c === '`') { st.push(c); k++; continue; }
    if (c === '/' && s.startsWith('//', k)) { const nl = s.indexOf('\n', k); k = nl < 0 ? s.length : nl; continue; }
    if (c === '{' && top === '{') st.push('{'); else if (c === '}' && top === '{') st.pop();
    if (c === '(') depth++; else if (c === ')') { depth--; if (depth === 0) return s.slice(i, k + 1); }
    k++;
  }
  return s.slice(i);
};
const envOf = (t) => {
  const m = /\benv\s*:\s*/.exec(t);
  if (!m) return /[{,]\s*env\s*[,}]/.test(t) ? 'env' : null;
  let k = m.index + m[0].length, depth = 0, out = '';
  for (; k < t.length; k++) { const c = t[k]; if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) { if (!depth) break; depth--; } else if (c === ',' && !depth) break; out += c; }
  return out.trim();
};
const declsOf = (s, nm) => [...s.matchAll(new RegExp(`\\b(?:const|let|var)\\s+${nm}\\s*=\\s*`, 'g')), ...s.matchAll(new RegExp(`,\\s*${nm}\\s*=\\s*(?![=>])`, 'g'))];
const scrubbedName = (s, nm, seen = new Set()) => {
  if (seen.has(nm)) return false; seen.add(nm);
  const ds = declsOf(s, nm); if (!ds.length) return false;
  return ds.every((m) => { const init = s.slice(m.index + m[0].length, m.index + m[0].length + 600).split('\n')[0]; if (init.includes('driverEnv(')) return true; const sp = /^\{\s*\.\.\.(\w+)/.exec(init); return !!sp && scrubbedName(s, sp[1], new Set(seen)); });
};
const okEnv = (s, e) => { if (!e) return false; if (e.includes('driverEnv(')) return true; const ar = /^\(\)\s*=>\s*(\w+)$/.exec(e); if (ar) e = ar[1]; if (/^\w+$/.test(e)) return scrubbedName(s, e); const sp = /^\{\s*\.\.\.(\w+)/.exec(e); return !!sp && scrubbedName(s, sp[1]); };
/** a file's text → its starts OUTSIDE the one scrub: { hub, chrome, at: ['hub:L', 'chrome:L', …] } (`also`: an environment taken as handed besides, the third law's) */
const startsOutside = (s, also = () => false) => {
  const out = { hub: 0, chrome: 0, at: [] };
  for (const m of s.matchAll(START)) {
    const fn = m[1], ls = s.lastIndexOf('\n', m.index - 1) + 1;
    if (s.slice(ls, m.index).trimStart().startsWith('//')) continue;
    if (new RegExp(`(async\\s+)?function\\s+${fn}${NAME_END}`).test(s.slice(Math.max(0, m.index - 20), m.index + fn.length))) continue;   // its own definition
    const t = callText(s, m.index), args = t.slice(t.indexOf('(') + 1);
    const hub = (fn === 'fork' || SPAWNERS.includes(fn)) && args.slice(0, 300).includes("'server.js'") && !/^\s*'git'/.test(args);
    const ownHelper = SHARED.includes(fn) && new RegExp(`(?:async\\s+)?function\\s+${fn}${NAME_END}|const\\s+${fn}\\s*=`).test(s);
    const chrome = (SHARED.includes(fn) && !ownHelper) || (SPAWNERS.includes(fn) && CHROME_ARG.test(args));
    if (!hub && !chrome) continue;
    const e = envOf(t);
    const wrap = /^\s*(\w+)\(/.exec(e || '');   // a call of a local wrapper whose body is driverEnv( — `const f = (…) => driverEnv(`
    if (wrap && new RegExp(`\\b(?:const|let)\\s+${wrap[1]}\\s*=\\s*(?:\\([^()]*\\)|\\w+)\\s*=>\\s*driverEnv\\(`).test(s)) continue;
    if (okEnv(s, e) || also(e)) continue;
    const line = s.slice(0, m.index).split('\n').length;
    if (hub) { out.hub++; out.at.push(`hub:${line}`); } else { out.chrome++; out.at.push(`chrome:${line}`); }
  }
  return out;
};
// ── THE SECOND LAW's JUDGE: the starts THROUGH the scrub, each with whether it names a temp folder of its own ──
/** a name's declarations, each to the end of its statement (strings skipped, brackets balanced) */
const stmtsOf = (s, nm) => [...s.matchAll(new RegExp(`\\b(?:const|let|var)\\s+${nm.replace(/\$/g, '\\$')}\\s*=\\s*`, 'g'))].map((m) => {
  let k = m.index + m[0].length, d = 0, q = null; const a = k;
  for (; k < s.length; k++) { const c = s[k]; if (q) { if (c === '\\') k++; else if (c === q) q = null; continue; } if (c === "'" || c === '"' || c === '`') q = c; else if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (d <= 0 && (c === ';' || c === '\n')) break; }
  return s.slice(a, k);
});
/** top-level comma split of an argument list (strings and brackets kept whole) */
const splitTop = (x) => { const out = []; let d = 0, q = null, cur = ''; for (let i = 0; i < x.length; i++) { const c = x[i]; if (q) { cur += c; if (c === '\\') { cur += x[++i] || ''; continue; } if (c === q) q = null; continue; } if (c === "'" || c === '"' || c === '`') { q = c; cur += c; continue; } if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; if (c === ',' && d === 0) { out.push(cur); cur = ''; continue; } cur += c; } if (cur.trim()) out.push(cur); return out; };
/** the expression written at `k` in a text, to its top-level end (strings and brackets kept whole) — a value is never cut at a comma */
const exprAt = (x, k) => { let d = 0, q = null, out = ''; for (; k < x.length; k++) { const c = x[k]; if (q) { out += c; if (c === '\\') { out += x[++k] || ''; continue; } if (c === q) q = null; continue; } if (c === "'" || c === '"' || c === '`') { q = c; out += c; continue; } if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d) break; d--; } else if (!d && (c === ',' || c === ';' || c === '\n')) break; out += c; } return out.trim(); };
/** a text with its comments taken out (strings and templates kept whole) — an option commented out is no option (主开发 r9823 (3)) */
const uncomment = (x) => { let out = '', q = null; for (let k = 0; k < x.length; k++) { const c = x[k]; if (q) { out += c; if (c === '\\') { out += x[++k] || ''; continue; } if (c === q) q = null; continue; } if (c === "'" || c === '"' || c === '`') { q = c; out += c; continue; } if (c === '/' && x[k + 1] === '/') { while (k < x.length && x[k] !== '\n') k++; out += '\n'; continue; } if (c === '/' && x[k + 1] === '*') { const z = x.indexOf('*/', k + 2); k = z < 0 ? x.length : z + 1; out += ' '; continue; } out += c; } return out; };
const valuesOf = (text, key) => [...text.matchAll(new RegExp(`\\b${key}\\s*:\\s*`, 'g'))].map((m) => exprAt(text, m.index + m[0].length));
const esc = (nm) => nm.replace(/\$/g, '\\$');
/** a local wrapper's declaration: `const name = (…) => ` — its body is the rest of that line */
const wrapperRe = (nm) => new RegExp(`\\b(?:const|let)\\s+${esc(nm)}\\s*=\\s*(?:async\\s*)?(?:\\([^()]*\\)|[A-Za-z_$][\\w$]*)\\s*=>\\s*`, 'g');
/** a name given a plain `name = …` as a STATEMENT (at a line's start, after `;`, `)` or `else`) — its declaration is not its value
 *  (主开发 r9747 (3c)), also inside a block opened on the same line (`if (c) { T = … }`); a default in a parameter list or a destructuring
 *  (`({ env = {} })`) is no reassignment */
const reassigned = (s, nm) => [...s.matchAll(new RegExp(`(?:^|[;)}]|\\belse|(\\{))[ \\t]*(?:${esc(nm)}\\s*(?:(?:\\|\\||&&|\\?\\?|\\*\\*|<<|>>>?|[-+*/%&|^])?=(?![=>])|\\+\\+|--)|(?:\\+\\+|--)${esc(nm)}${NAME_END})`, 'gm'))]
  .some((m) => !m[1] || !/(?:[(,=:[]|\b(?:const|let|var))\s*$/.test(s.slice(Math.max(0, m.index - 40), m.index)));   // after a `{` only when that brace opens a block, never a pattern
/** a name that is a PARAMETER somewhere in the file — a name the judge, having no scope, cannot hold to one value */
const isParam = (s, nm) => [...s.matchAll(/\(([^()]*)\)\s*=>|\bfunction\b[^(]*\(([^()]*)\)/g)].some((m) => new RegExp(`(?:^|[,{\\s])${esc(nm)}\\s*(?:[,=}]|$)`).test(m[1] ?? m[2] ?? '')) || new RegExp(`(?<![\\w$.])${esc(nm)}\\s*=>`).test(s);
/** r10083 — THE ONE FORM LEARNED: a PARAMETER spread after the scrub brings no TMPDIR when EVERY function of the file that takes that
 *  name is a named one (`const|let|var NAME = (…) =>` or `function NAME(…)`), EVERY use of that NAME is a call, at least one, and every
 *  call hands at that place an object literal naming no TMPDIR and spreading nothing — or hands nothing, its default of that kind.
 *  Anything else — an anonymous function taking the name, the function handed on as a value, a name or a TMPDIR at a call, a function
 *  never called — still fails toward red. */
const codeOnly = (x) => {   // the same text with every string's and template's own characters blanked (its ${…} code kept): a name inside a string is no use of it
  let out = ''; const st = [];
  for (let k = 0; k < x.length; k++) {
    const c = x[k], top = st[st.length - 1];
    if (top === "'" || top === '"' || top === '`') {
      if (c === '\\') { out += '  '; k++; continue; }
      if (c === top) { st.pop(); out += c; continue; }
      if (top === '`' && c === '$' && x[k + 1] === '{') { st.push('{'); out += '${'; k++; continue; }
      out += c === '\n' ? '\n' : ' '; continue;
    }
    if (c === "'" || c === '"' || c === '`') { st.push(c); out += c; continue; }
    if (c === '{' && top === '{') st.push('{'); else if (c === '}' && top === '{') st.pop();
    out += c;
  }
  return out;
};
const paramBringsNone = (s0, nm) => {
  const s = uncomment(s0), code = codeOnly(s), fns = [];
  for (const m of code.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(([^()]*)\)\s*=>|\bfunction\s+([A-Za-z_$][\w$]*)\s*\(([^()]*)\)/g)) {
    const o = /\(([^()]*)\)/.exec(s.slice(m.index, m.index + m[0].length)), ps = splitTop(o ? o[1] : ''), at = ps.findIndex((q) => new RegExp(`^\\s*${esc(nm)}\\s*(?:=|$)`).test(q));
    if (at >= 0) fns.push({ name: m[1] || m[3], at, dflt: ps[at].includes('=') ? ps[at].slice(ps[at].indexOf('=') + 1).trim() : '' });
  }
  const takes = [...code.matchAll(/\(([^()]*)\)\s*=>|\bfunction\b[^(]*\(([^()]*)\)/g)].filter((m) => new RegExp(`(?:^|[,{\\s])${esc(nm)}\\s*(?:[,=}]|$)`).test(m[1] ?? m[2] ?? '')).length;
  if (!fns.length || takes !== fns.length) return false;
  const quiet = (x) => { const t = String(x).trim(); return t === '' || (t.startsWith('{') && t.endsWith('}') && !t.includes('...') && !valuesOf(t, 'TMPDIR').length); };
  return fns.every((f) => {
    const uses = [...code.matchAll(new RegExp(`(?<![\\w$.])${esc(f.name)}${NAME_END}`, 'g'))], decl = uses.filter((u) => /(?:const|let|var|function)\s+$/.test(code.slice(Math.max(0, u.index - 12), u.index)));
    const calls = uses.filter((u) => !decl.includes(u) && code[u.index + f.name.length] === '(');
    if (!quiet(f.dflt) || !calls.length || calls.length + decl.length !== uses.length) return false;
    return calls.every((c) => { const ct = callText(s, c.index) || '()', a = splitTop(ct.slice(ct.indexOf('(') + 1, -1))[f.at]; return a === undefined || quiet(a); });
  });
};
/** a name's declared VALUES — `const name = …` and a later declarator `, name = …` alike (`const A = …, T = …`), each read to its
 *  top-level end */
const inDeclaration = (s, k) => {   // the comma at k separates DECLARATORS: back to the statement's start at depth 0, never through an open bracket
  for (let d = 0, j = k - 1, n = 0; j >= 0 && n < 4000; j--, n++) {
    const c = s[j];
    if (')]}'.includes(c)) d++;
    else if ('([{'.includes(c)) { if (!d) return false; d--; }
    else if (!d && c === ';') return false;
    if (!d && /\b(?:const|let|var)\s$/.test(s.slice(Math.max(0, j - 6), j + 1))) return true;
  }
  return false;
};
const valueDecls = (s, nm) => declsOf(s, esc(nm)).filter((m) => /^(?:const|let|var)\b/.test(m[0]) || inDeclaration(s, m.index)).map((m) => exprAt(s, m.index + m[0].length));
/** a value and, for a constant, the value of its ONE declaration (≤ 3 hops; a reassigned name is not followed) */
const vals = (s, v, n = 0) => { const ds = n < 3 && /^[A-Za-z_$][\w$]*$/.test(v) && !reassigned(s, v) ? valueDecls(s, v) : []; return ds.length === 1 ? [v, ...vals(s, ds[0].trim(), n + 1)] : [v]; };
/** THE RUNNER's OWN temp folder (主开发 r9747 (3a)) — never the run's own, nor a value composed on it (a join, a template, a || or a
 *  ternary) unless a folder is MINTED there (mkdtemp) */
const RUNNER_TMP = /\bos\.tmpdir\(\)|\bprocess\.env(?:\.TMPDIR\b|\[\s*['"`]TMPDIR['"`]\s*\])/;
/** a value names a folder of the run's OWN only when the judge can say what it is (主开发 r9823 (1)): a name it cannot follow to ONE
 *  declaration it is not reassigned after (a parameter, an import, a default, a name declared twice, null / undefined) is NOT the
 *  run's own — what the judge cannot resolve fails toward RED, on every leg; nor a fixed literal path; nor the runner's own folder */
const ownFolder = (s, v, n = 0) => {
  const ch = vals(s, v).map((x) => x.trim()), last = ch[ch.length - 1];
  if (/^[A-Za-z_$][\w$]*$/.test(last)) return false;
  if (/^['"`]/.test(last) && !last.includes('${')) return false;
  if (ch.some((x) => RUNNER_TMP.test(x)) && !ch.some((x) => /\bmkdtemp(?:Sync)?\(/.test(x))) return false;
  if (/^`\//.test(last)) return false;   // a template led by a fixed absolute path
  if (n >= 3) return false;   // r9876 (3): a chain the judge does not finish names no folder it can say is the run's own
  if (/^path\.(?:join|resolve)\(/.test(last) && CLIMBS.test(last)) return false;   // r9876: a piece that climbs out of the base (or restarts at the top) — on every leg
  // r9876 (3): an expression with a top-level ||, ??, ?: or + is the run's own only when EVERY name in it is (strings and brackets out)
  const flat = (() => { let x = last.replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, "''"); for (let k = 0; k < 6 && /[([{][^()[\]{}]*[)\]}]/.test(x); k++) x = x.replace(/[([{][^()[\]{}]*[)\]}]/g, '()'); return x; })();
  if (/\|\||\?\?|\?|(?<!\+)\+(?!\+)/.test(flat)) {
    const ids = [...flat.matchAll(/(?<![.\w$])([A-Za-z_$][\w$]*)\b(?!\s*[.(\w$])/g)].map((m) => m[1]).filter((x) => !/^(?:path|os|fs|process|new|typeof|await)$/.test(x));
    return ids.length > 0 && ids.every((x) => ownFolder(s, x, n + 1));
  }
  // a folder JOINED under a base, or a template led by one: that base judged the same way (r9823's round: S1's scene behind a name —
  // path.join(BASE, 'fixed') with BASE the runner's folder). The pieces after the base are not names of the place (CLIMBS reads them).
  const base = /^path\.(?:join|resolve)\(/.test(last) ? splitTop(last.slice(last.indexOf('(') + 1, -1))[0] : (/^`\$\{([^}]*)\}/.exec(last) || [])[1];
  return base == null || ownFolder(s, base.trim(), n + 1);
};
/** a piece that climbs out of the root it is joined to ('..') — out of the root (主开发 r9747 (3d)); a piece that starts at the top
 *  ('/…') restarts only path.resolve, yet is read as out for path.join too (a false red, toward red) */
const CLIMBS = /['"`](?:\.\.(?=[\/'"`])|\/)|\/\.\.(?=[\/'"`])/;
const underRoots = (v, roots) => !CLIMBS.test(v) && roots.some((r) => v === r || [`path.join(${r}`, `path.resolve(${r}`].some((h) => v.startsWith(`${h},`)));
/** a text handed INTO the scrub carries a TMPDIR under one of its roots: its own TMPDIR / tmp: value (a constant followed to its one
 *  declaration), else a named base EVERY declaration of which does (主开发 r9747 (1): never looser than the judge it replaced) */
const carriesRooted = (s, text, roots, seen = new Set()) => {
  if ([...valuesOf(text, 'TMPDIR'), ...valuesOf(text, 'tmp')].flatMap((v) => vals(s, v)).some((v) => underRoots(v, roots))) return true;
  for (const nm of new Set([...text.matchAll(/(?:\.\.\.\s*|^\s*)([A-Za-z_$][\w$]*)\b(?!\s*[.(:])/g)].map((m) => m[1]))) {
    if (nm === 'process' || seen.has(nm) || reassigned(s, nm)) continue;
    const ds = stmtsOf(s, nm);
    if (ds.length && ds.every((d) => carriesRooted(s, d, roots, new Set([...seen, nm])))) return true;
  }
  return false;
};
/** does an env text hand its start a temp folder of its own THAT SURVIVES THE SCRUB (主开发 r9680: a place, never a word) — the scrub's
 *  own tmp option; a TMPDIR inside the scrubbed argument only when it lies under a root the scrub is handed; a TMPDIR set AFTER the
 *  scrub; a local wrapper's body (called or spread) by the same rule; a named base left after the scrub — EVERY declaration. Never the
 *  runner's own temp folder, never undone by a spread of the process's environment after it (主开发 r9747 (3a) / (3b)). */
const survives = (s, e0, seen = new Set()) => {
  const e = uncomment(e0);   // r9823's round: a TMPDIR commented out after the scrub is no TMPDIR
  let rest = e; const spans = [];
  for (let i = e.indexOf('driverEnv('); i >= 0; i = e.indexOf('driverEnv(', i + 1)) {
    if (spans.some(([a0, a1]) => a0 <= i && i < a1)) continue;   // a scrub nested in another's argument: the outer one drops its tmp: — read only as a value under the outer roots
    const c = callText(e, i), cc = uncomment(c), [input = '', opts = ''] = splitTop(cc.slice(cc.indexOf('(') + 1, -1));
    const roots = [...opts.matchAll(/\broots\s*:\s*\[([^\]]*)\]/g)].flatMap((m) => splitTop(m[1]).map((x) => x.trim())).filter(Boolean).filter((r) => ownFolder(s, r));   // r9876 (1): a root is judged too — a parameter, the runner's folder, is no root of the run's own
    const names1 = valuesOf(opts, 'tmp').some((v) => ownFolder(s, v)) || (roots.length > 0 && carriesRooted(s, input, roots));
    spans.push([i, i + c.length, names1]);
    rest = rest.replace(c, ' ');   // the scrubbed argument is never read as «after the scrub»
  }
  const outside = (k) => !spans.some(([a0, a1]) => a0 <= k && k < a1);
  // the process's environment, or a name for it (r9823 (3)) — its ONE declaration is it, or a copy of it with no TMPDIR set after the copy
  const isProcEnv = (x) => { if (x === 'process.env') return true; if (!/^[A-Za-z_$][\w$]*$/.test(x) || reassigned(s, x) || isParam(s, x)) return false; const ds = valueDecls(s, x); if (ds.length !== 1) return false; const d = uncomment(ds[0]).trim(), p = d.search(/\.\.\.\s*process\.env\b(?!\s*[.[])/); return d === 'process.env' || (p >= 0 && !/\bTMPDIR\s*:/.test(d.slice(p))); };
  // THE LAST SETTER OF TMPDIR STANDS (r9823's round): a scrub naming a folder, a TMPDIR set (its value judged), a spread of the
  // process's environment (or a name for it, or a copy) — the runner's TMPDIR back —, a spread that brings a folder (a name EVERY
  // declaration of which does, a local wrapper whose body does); a spread with no TMPDIR in it changes nothing
  const brings = (m) => {
    if (seen.has(m[1])) return false;
    if (/^\s*\(/.test(e.slice(m.index + m[0].length))) return [...s.matchAll(wrapperRe(m[1]))].some((w) => survives(s, s.slice(w.index + w[0].length).split('\n')[0], new Set([...seen, m[1]])));
    const ds = stmtsOf(s, m[1]);
    return ds.length > 0 && !reassigned(s, m[1]) && ds.every((d) => survives(s, d, new Set([...seen, m[1]])));
  };
  const events = spans.filter((x) => x[2]).map(([a0]) => [a0, true]);
  for (const m of e.matchAll(/\bTMPDIR\s*:\s*/g)) if (outside(m.index)) events.push([m.index, ownFolder(s, exprAt(e, m.index + m[0].length))]);
  for (const m of e.matchAll(/\.\.\.\s*(?:(process\.env|[A-Za-z_$][\w$]*)\b(?!\s*[.[])|\()/g)) {
    if (!outside(m.index) || m[1] === 'process' || m[1] === 'driverEnv') continue;
    if (m[1] === undefined) {   // r9876 (2): a parenthesised spread, read by its branches — an object literal by its TMPDIR, the harness's display helper as none; anything else fails toward red
      const inner = (callText(e, m.index + m[0].length - 1) || '').slice(1, -1), parts = splitTop(inner.replace(/\?/g, ',').replace(/:(?![^{]*\})/g, ','));
      const branches = (/\?/.test(inner) ? parts.slice(1) : parts).map((x) => x.trim()).filter(Boolean);
      for (const b of branches) {
        if (new RegExp(`^(?:await\\s+)?${VNC}\\(\\)$`).test(b)) continue;
        if (b.startsWith('{')) { for (const v of valuesOf(b, 'TMPDIR')) events.push([m.index, ownFolder(s, v)]); continue; }
        events.push([m.index, false]);
      }
      continue;
    }
    if (isProcEnv(m[1])) { events.push([m.index, false]); continue; }
    if (brings(m)) { events.push([m.index, true]); continue; }
    const call = /^\s*\(/.test(e.slice(m.index + m[0].length));
    if (call ? m[1] !== VNC && ![...s.matchAll(wrapperRe(m[1]))].length : (isParam(s, m[1]) ? !paramBringsNone(s, m[1]) : !stmtsOf(s, m[1]).length)) events.push([m.index, false]);   // vncEnv: the harness's own display helper (scripts/scratch.mjs), its return names no TMPDIR   // r9876 (2): a parameter, a name with no declaration, a call it cannot read
  }
  if (events.length) return events.sort((x, y) => x[0] - y[0])[events.length - 1][1];
  for (const w of rest.matchAll(/(?:^\s*|\.\.\.\s*)([A-Za-z_$][\w$]*)\(/g)) {
    if (seen.has(w[1])) continue;   // a wrapper that calls itself is read once
    for (const m of s.matchAll(wrapperRe(w[1]))) if (survives(s, s.slice(m.index + m[0].length).split('\n')[0], new Set([...seen, w[1]]))) return true;
  }
  const names = new Set([...rest.matchAll(/\.\.\.\s*([A-Za-z_$][\w$]*)\b(?!\s*[.(])/g)].map((m) => m[1]));
  if (/^\s*[A-Za-z_$][\w$]*\s*$/.test(e)) names.add(e.trim());
  for (const nm of names) {
    if (nm === 'process' || seen.has(nm) || reassigned(s, nm)) continue;
    const ds = stmtsOf(s, nm);
    if (ds.length && ds.every((d) => survives(s, d, new Set([...seen, nm])))) return true;
  }
  return false;
};
/** A MEMBER's value (X.y, X.y.z) — taken by ownFolder as the run's own WITHOUT following it (the header's limit toward GREEN); at a start
 *  it is PRINTED, file, line and the member, never followed (主开发 r10355: the door at the act, U4, judges the value the child is handed) */
const MEMBER_VALUE = /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+$/;
/** a file's text → its starts THROUGH the one scrub that name NO temp folder of their own: { n, at: ['hub:L', 'chrome:L', 'driver:L'],
 *  members: ['L key: X.y', …] (every member value at a start through the scrub, its folder or not) } */
const startsNoTemp = (s) => {
  const out = { n: 0, at: [], members: [] }; let su0 = null; const su = () => (su0 ??= uncomment(s));   // the second law reads declarations and values with the file's comments out (r9876: an apostrophe in a comment opened a fake string) — made once, only for a file with a start to judge
  for (const m of s.matchAll(START)) {
    const fn = m[1], ls = s.lastIndexOf('\n', m.index - 1) + 1;
    if (s.slice(ls, m.index).trimStart().startsWith('//')) continue;
    if (new RegExp(`(async\\s+)?function\\s+${fn}${NAME_END}`).test(s.slice(Math.max(0, m.index - 20), m.index + fn.length))) continue;
    const t = callText(s, m.index), args = t.slice(t.indexOf('(') + 1);
    const hub = (fn === 'fork' || SPAWNERS.includes(fn)) && args.slice(0, 300).includes("'server.js'") && !/^\s*'git'/.test(args);
    const ownHelper = SHARED.includes(fn) && new RegExp(`(?:async\\s+)?function\\s+${fn}${NAME_END}|const\\s+${fn}\\s*=`).test(s);
    const chrome = (SHARED.includes(fn) && !ownHelper) || (SPAWNERS.includes(fn) && CHROME_ARG.test(args));
    const driver = fn === 'createBrowserRuntime' || fn === 'createBrowserFacts' || (SPAWNERS.includes(fn) && (DRIVER_ARG.test(args) || args.slice(0, 400).includes('vibespace-browser')));
    if (!hub && !chrome && !driver) continue;
    const e = envOf(t) || '';
    const wrap = /^\s*(\w+)\(/.exec(e) || /^\{\s*\.\.\.\s*(\w+)\(/.exec(e);
    const viaWrapper = !!wrap && new RegExp(`\\b(?:const|let)\\s+${wrap[1]}\\s*=\\s*(?:\\([^()]*\\)|\\w+)\\s*=>\\s*driverEnv\\(`).test(s);   // the first law's own wrapper form, word for word: a start is never counted by both laws
    if (!viaWrapper && !okEnv(s, e)) continue;   // not through the scrub: the first law's to count
    for (const k of ['tmp', 'TMPDIR', 'tmpDir']) for (const v of valuesOf(uncomment(t) + ' ' + e, k)) if (MEMBER_VALUE.test(v.trim()) && !/^process\.env\b/.test(v.trim())) out.members.push(`${s.slice(0, m.index).split('\n').length} ${k}: ${v.trim()}`);   // r10355: taken on its word, printed (U4's input)
    if (valuesOf(uncomment(t), 'tmpDir').some((v) => ownFolder(su(), v)) || survives(su(), e)) continue;   // the runtime's door by its VALUE, never the word (r9823 (3))
    const line = s.slice(0, m.index).split('\n').length;
    out.n++; out.at.push(`${hub ? 'hub' : chrome ? 'chrome' : 'driver'}:${line}`);
  }
  return out;
};
// A RISE ONLY BY A MOVE (主开发 r10904, lane bl-ci): one lane's rows may LEAVE its block for another lane's in one commit, every count as
// it stood, so the giving lane's entry falls by exactly what the taking lane's entry rises: the two blocks' sums are equal before and
// after. Both entries NAME the move as their last element, the giver's { move: '<id>', to: '<lane>' } and the taker's { move: '<id>',
// from: '<lane>' }. That one form may rise. Any other rise stays red, and so does a move named once or more than twice, crossed (from
// and to not each other), first in its lane (nothing before it to move from), or not exact (a count changed on the way). Both laws'
// ratchets are read by it.
const nums = (e) => e.filter((v) => typeof v === 'number');
const moveOf = (e) => { const t = e[e.length - 1]; return t && typeof t === 'object' && typeof t.move === 'string' ? t : null; };
const entryWord = (e) => nums(e).join('/') + (moveOf(e) ? ` (move ${moveOf(e).move} ${moveOf(e).from ? 'from ' + moveOf(e).from : 'to ' + moveOf(e).to})` : '');
/** PURE: a ratchet { lane → [[…counts, move?], …] } → its findings: each rise that is not a move, each move that is not exact */
const ratchetMoves = (ratchet) => {
  const bad = [], byId = new Map();
  for (const [lane, R] of Object.entries(ratchet)) (R || []).forEach((e, i) => {
    const t = moveOf(e), d = i ? nums(e).map((v, j) => v - nums(R[i - 1])[j]) : null;
    if (t) { if (!byId.has(t.move)) byId.set(t.move, []); byId.get(t.move).push({ lane, i, t, d }); }
    else if (d && d.some((x) => x > 0)) bad.push(`lane ${lane}: entry ${i} rises: ${nums(R[i - 1]).join('/')} → ${nums(e).join('/')} — a rise that is not a move`);
  });
  for (const [id, at] of byId) {
    const taker = at.filter((x) => x.t.from), giver = at.filter((x) => x.t.to);
    if (at.length !== 2 || taker.length !== 1 || giver.length !== 1) { bad.push(`move ${id}: named by ${at.map((x) => `lane ${x.lane} entry ${x.i}`).join(', ')} — a move is named once by the lane it leaves (to:) and once by the lane it enters (from:)`); continue; }
    const [a] = taker, [g] = giver;
    if (a.t.from !== g.lane || g.t.to !== a.lane) bad.push(`move ${id}: lane ${a.lane} says from ${a.t.from}, lane ${g.lane} says to ${g.t.to} — not each other`);
    else if (!a.d || !g.d) bad.push(`move ${id}: lane ${!a.d ? a.lane : g.lane}'s first entry — a move needs an entry before it in both lanes`);
    else if (a.d.length !== g.d.length || a.d.some((x, j) => x < 0 || x !== -g.d[j])) bad.push(`move ${id}: lane ${a.lane} rises ${a.d.join('/')}, lane ${g.lane} falls ${g.d.map((x) => -x).join('/')} — a move carries every count as it stood (the two blocks' sums equal before and after)`);
  }
  return bad;
};
/** the second law's verdict, pure: counted { file → {n, at} }, blocks { lane → { file → {n} } }, exists(file), ratchet { lane → [[rows, n], …] } */
const findingsTemp = (counted, blocks, exists, ratchet) => {
  const above = [], below = [], standing = [], lanes = [], ratchetBad = [], rows = {}, totals = {};
  for (const [lane, block] of Object.entries(blocks)) {
    if (!LANES.includes(lane)) lanes.push(`a block of lane ${JSON.stringify(lane)} — no lane of the census (${LANES.join(', ')})`);
    for (const [f, r] of Object.entries(block)) { if (rows[f]) lanes.push(`${f}: in two blocks (${rows[f].lane}, ${lane})`); rows[f] = { ...r, lane }; }
    totals[lane] = [Object.keys(block).length, Object.values(block).reduce((a, r) => a + r.n, 0)];
  }
  for (const [f, c] of Object.entries(counted)) {
    const r = rows[f];
    if (!r) above.push(`${f}: ${c.n} start(s) through the scrub naming NO temp folder of their own, NO ROW (${c.at.join(' ')}) — ${TEMP_OUT}`);
    else if (c.n > r.n) above.push(`${f}: ${c.n} now, its row (lane ${r.lane}) ${r.n} (${c.at.join(' ')}) — ${TEMP_OUT}`);
  }
  for (const [f, r] of Object.entries(rows)) {
    const c = counted[f] || { n: 0 };
    if (!exists(f)) below.push(`${f}: GONE — remove its row from lane ${r.lane}'s block`);
    else if (c.n < r.n) standing.push(`${f}: ${c.n} now, its row (lane ${r.lane}) ${r.n} — lane ${r.lane} lowers it at its next slice, with its lower SCRUB_TEMP_RATCHET entry`);
  }
  for (const lane of new Set([...Object.keys(blocks), ...Object.keys(ratchet)])) {
    const R = ratchet[lane], T = totals[lane];
    if (!R || !R.length) { ratchetBad.push(`lane ${lane}: a block and no ratchet`); continue; }
    if (!T) { ratchetBad.push(`lane ${lane}: a ratchet and no block`); continue; }
    const last = R[R.length - 1];
    if (nums(last).join('/') !== T.join('/')) ratchetBad.push(`lane ${lane}: its last entry ${nums(last).join('/')} is not its block's totals ${T.join('/')} (rows / starts)`);
  }
  ratchetBad.push(...ratchetMoves(ratchet));
  return { above, below, standing, lanes, ratchetBad, totals };
};
/** the census's verdict, pure: counted { file → {hub, chrome, at} }, blocks { lane → { file → {hub, chrome} } }, exists(file), ratchet
 *  { lane → [[rows, hub, chrome], …] } → lists */
const findingsOf = (counted, blocks, exists, ratchet) => {
  const above = [], below = [], lanes = [], ratchetBad = [], rows = {}, totals = {};
  for (const [lane, block] of Object.entries(blocks)) {
    if (!LANES.includes(lane)) lanes.push(`a block of lane ${JSON.stringify(lane)} — no lane of the census (${LANES.join(', ')})`);
    for (const [f, r] of Object.entries(block)) { if (rows[f]) lanes.push(`${f}: in two blocks (${rows[f].lane}, ${lane})`); rows[f] = { ...r, lane }; }
    totals[lane] = [Object.keys(block).length, Object.values(block).reduce((a, r) => a + r.hub, 0), Object.values(block).reduce((a, r) => a + r.chrome, 0)];
  }
  for (const [f, c] of Object.entries(counted)) {
    const r = rows[f];
    if (!r) above.push(`${f}: ${c.hub} hub + ${c.chrome} Chrome start(s) outside the scrub, NO ROW (${c.at.join(' ')}) — ${WAYS_OUT}`);
    else if (c.hub > r.hub || c.chrome > r.chrome) above.push(`${f}: ${c.hub} hub + ${c.chrome} Chrome now, its row (lane ${r.lane}) ${r.hub} + ${r.chrome} (${c.at.join(' ')}) — ${WAYS_OUT}`);
  }
  for (const [f, r] of Object.entries(rows)) {
    const c = counted[f] || { hub: 0, chrome: 0 };
    if (!exists(f)) below.push(`${f}: GONE — remove its row from lane ${r.lane}'s block`);
    else if (c.hub < r.hub || c.chrome < r.chrome) below.push(`${f}: ${c.hub} hub + ${c.chrome} Chrome now, its row (lane ${r.lane}) ${r.hub} + ${r.chrome} — lower the row in the same commit, and append lane ${r.lane}'s lower ratchet entry`);
  }
  for (const lane of new Set([...Object.keys(blocks), ...Object.keys(ratchet)])) {
    const R = ratchet[lane], T = totals[lane];
    if (!R || !R.length) { ratchetBad.push(`lane ${lane}: a block and no ratchet`); continue; }
    if (!T) { ratchetBad.push(`lane ${lane}: a ratchet and no block`); continue; }
    const last = R[R.length - 1];
    if (nums(last).join('/') !== T.join('/')) ratchetBad.push(`lane ${lane}: its last entry ${nums(last).join('/')} is not its block's totals ${T.join('/')} (rows / hub / Chrome)`);
  }
  ratchetBad.push(...ratchetMoves(ratchet));
  return { above, below, lanes, ratchetBad, totals, rows };
};

// ── THE TREE ──
// THE WALK (主开发 r10342 (A)): every scripts/test-*.mjs AND every scripts/measure-*.mjs — a hand run with the real driver and no folder of
// the run's own is the same hazard as a suite; a measure script gets no row: its start is cured
const FILES = fs.readdirSync(path.join(REPO, 'scripts')).filter((f) => /^(?:test|measure)-.*\.mjs$/.test(f)).sort();
const counted = {};
for (const f of FILES) { const c = startsOutside(fs.readFileSync(path.join(REPO, 'scripts', f), 'utf8')); if (c.hub || c.chrome) counted[`scripts/${f}`] = c; }
const TABLE = JSON.parse(fs.readFileSync(path.join(REPO, TABLE_REL), 'utf8'));
const BLOCKS = TABLE.rows || {};
const F = findingsOf(counted, BLOCKS, (f) => fs.existsSync(path.join(REPO, f)), SCRUB_DEBT_RATCHET);
const byLane = (l) => (F.totals[l] || [0, 0, 0]).join(' / ');
console.log(`B-1279 THE DEBT OF STARTS OUTSIDE THE ONE SCRUB: ${FILES.length} suite and measure files read (${FILES.filter((f) => f.startsWith('measure-')).length} measure scripts); ${Object.keys(counted).length} with a start outside (${Object.values(counted).reduce((a, c) => a + c.hub, 0)} hub, ${Object.values(counted).reduce((a, c) => a + c.chrome, 0)} Chrome); the table by lane (rows / hub / Chrome): lane bl-ci ${byLane('bl-ci')}, lane bl-tests-a ${byLane('bl-tests-a')}`);
ok(F.above.length === 0, `no NEW start outside the one scrub: every file at or under its row of ${TABLE_REL}, none without a row`, F.above);
ok(F.below.length === 0, 'every row is its file\'s count: a cured file\'s row is lowered (or removed) in the commit that cures it', F.below);
ok(F.lanes.length === 0, `every row stands in its lane's ONE block (${LANES.join(', ')}), no file in two: each lane lowers only its own lines`, F.lanes);
ok(F.ratchetBad.length === 0, `each lane's totals only FALL: SCRUB_DEBT_RATCHET ${Object.entries(SCRUB_DEBT_RATCHET).map(([l, R]) => `${l} ${R.map(entryWord).join(' → ')}`).join('; ')} — each ends at its block's totals`, F.ratchetBad);

// ── THE SECOND LAW AT THIS TREE ──
const noTemp = {};
const MEMBERS_AT = [];
for (const f of FILES) { const c = startsNoTemp(fs.readFileSync(path.join(REPO, 'scripts', f), 'utf8')); if (c.n) noTemp[`scripts/${f}`] = c; for (const x of new Set(c.members)) MEMBERS_AT.push(`scripts/${f}:${x}`); }
const TBLOCKS = TABLE.noTemp || {};
const FT = findingsTemp(noTemp, TBLOCKS, (f) => fs.existsSync(path.join(REPO, f)), SCRUB_TEMP_RATCHET);
console.log(`B-1279 THE SECOND LAW — every start through the one scrub names a temp folder of its run's own: ${Object.keys(noTemp).length} files hold ${Object.values(noTemp).reduce((a, c) => a + c.n, 0)} start(s) through the scrub naming none (${LANES.map((l) => `lane ${l} ${(FT.totals[l] || [0, 0]).join(' / ')}`).join(', ')} — rows / starts)`);
for (const x of FT.standing) console.log(`  · a row above its count (not red, r9627 (4)): ${x}`);
console.log(`  · members taken on their word at a start through the scrub (U4's input, 主开发 r10355 — printed, never followed): ${MEMBERS_AT.length}`);
for (const x of MEMBERS_AT) console.log(`      ${x}`);
ok(FT.above.length === 0, `no NEW start through the scrub without a temp folder of its own: every file at or under its row of ${TABLE_REL}'s noTemp part, none without a row`, FT.above);
ok(FT.below.length === 0 && FT.lanes.length === 0, `every noTemp row's file stands, in its lane's ONE block (${LANES.join(', ')})`, [...FT.below, ...FT.lanes]);
ok(FT.ratchetBad.length === 0, `each lane's noTemp totals only FALL: SCRUB_TEMP_RATCHET ${Object.entries(SCRUB_TEMP_RATCHET).map(([l, R]) => `${l} ${R.map(entryWord).join(' → ')}`).join('; ')} — each ends at its block's totals`, FT.ratchetBad);
{ // THE SECOND LAW's PLANTS (built here from pieces, like the first law's)
  const SP2 = ['sp', 'awn'].join(''), SV2 = ['server', 'js'].join('.'), CR2 = ['CHR', 'OME'].join(''), RT2 = ['createBrowser', 'Runtime'].join('');
  const OSTMP = ['os', 'tmpdir()'].join('.'), ENVTMP = ['process', 'env', 'TMPDIR'].join('.');   // the runner's own folder, built from pieces
  const nt = (text) => startsNoTemp(text).n;
  const DT = "const R = scratchDir('t');\nconst T = path.join(R, 't');\n";   // T DECLARED where a plant hands it as the folder: what the judge cannot resolve is red (r9823 (1)), so each plant proves its own rule
  const red = {
    hubNone: nt(`${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env), PORT: '1' } });\n`),
    chromeNone: nt(`${SP2}(${CR2}, ['about:blank'], { env: driverEnv(process.env, { runnerNames: false }) });\n`),
    halfDeclared: nt(`${DT}{ const E3 = { ...driverEnv(process.env), TMPDIR: T }; }\n{ const E3 = driverEnv(process.env);\n  ${SP2}(process.execPath, ['${SV2}'], { env: E3 }); }\n`),
    param: nt(`const go = (e) => ${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(e, { roots: [R] }) });\n`),
    runtimeNone: nt(`const rt = F.${RT2}({ env: driverEnv(process.env, { roots: [R] }) });\n`),
    wordInside: nt(`${SP2}(process.execPath, ['${SV2}'], { env: driverEnv({ ...process.env, TMPDIR: T }) });\n`),   // r9680: the word inside the scrubbed argument, no root — dropped
    baseInside: nt(`const B5 = { ...process.env, TMPDIR: T };\n${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(B5) });\n`),
    wrapperNone: nt(`const oneScrub = (h = null) => driverEnv(process.env, { roots: [R] });\nconst E6 = { ...oneScrub(), PORT: '1' };\n${SP2}(process.execPath, ['${SV2}'], { env: E6 });\n`),
    everyDecl: nt(`{ const B7 = { ...process.env, TMPDIR: path.join(R, 't') }; }\n{ const B7 = { ...process.env };\n  ${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(B7, { roots: [R] }) }); }\n`),   // r9747 (1): one declaration without the folder — EVERY one must name it
    runnerTmpOpt: nt(`${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: ${OSTMP} }) });\n`),   // r9747 (3a): the runner's own temp folder is no folder of the run's
    runnerTmpAfter: nt(`${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env), TMPDIR: ${ENVTMP} } });\n`),   // r9747 (3a), set after the scrub
    spreadAfter: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env, { tmp: T }), ...process.env } });\n`),   // r9747 (3b): the process's environment spread after it takes the runner's TMPDIR back
    reassignedName: nt(`let T8 = path.join(R, 't');\nT8 = ${OSTMP};\n${SP2}(process.execPath, ['${SV2}'], { env: driverEnv({ ...process.env, TMPDIR: T8 }, { roots: [R] }) });\n`),   // r9747 (3c): a name reassigned after its declaration is not followed
    blockReassigned: nt(`let T9 = path.join(R, 't'); if (Q) { T9 = ${OSTMP}; }\n${SP2}(process.execPath, ['${SV2}'], { env: driverEnv({ ...process.env, TMPDIR: T9 }, { roots: [R] }) });\n`),   // the reassignment inside a block on the same line
    spreadAfterName: nt(`${DT}const X3 = { A: '1' };\n${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env, { tmp: T }), ...process.env, ...X3 } });\n`),   // a later spread of a name with no folder does not undo the process's
    climbsOut: nt(`${SP2}(process.execPath, ['${SV2}'], { env: driverEnv({ ...process.env, TMPDIR: path.join(R, '..', 'x') }, { roots: [R] }) });\n`),   // r9747 (3d): a path that climbs out of its root
    nestedNone: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(driverEnv(process.env, { tmp: T })) });\n`),   // the inner scrub's own folder, dropped by the outer one (no root)
    tmpReassigned: nt(`const R = scratchDir('t');\nlet T8b = path.join(R, 't');\nT8b = ${OSTMP};\n${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: T8b }) });\n`),   // r9823 (1): a name the judge cannot follow, handed as tmp:
    afterReassigned: nt(`const R = scratchDir('t');\nlet T8c = path.join(R, 't');\nT8c = ${OSTMP};\n${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env), TMPDIR: T8c } });\n`),   // r9823 (1): … and set after the scrub
    tmpParam: nt(`const go = (t) => ${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: t }) });\n`),   // a parameter is no folder the judge can name
    tmpComposed: nt(`${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: ${ENVTMP} || ${OSTMP} }) });\n`),   // r9823 (3): a value composed on the runner's temp
    tmpFixedUnder: nt(`${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: path.join(${OSTMP}, 'fixed') }) });\n`),   // a FIXED name under the runner's temp (S1's own scene), nothing minted
    tmpLiteral: nt(`${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: '/var/tmp/x' }) });\n`),   // a fixed literal path
    commentedOut: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { roots: [R], // tmp: T,\n }) });\n`),   // r9823 (3): an option commented out is no option
    runtimeRunnerTmp: nt(`const rt = F.${RT2}({ env: driverEnv(process.env, { roots: [R] }), tmpDir: ${OSTMP} });\n`),   // r9823 (3): the runtime's door by its value, never the word
    aliasSpread: nt(`${DT}const pe = process.env;\n${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env, { tmp: T }), ...pe } });\n`),   // r9823 (3): a spread of a name for the process's environment
    laterScrubNone: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env, { tmp: T }), ...process.env, ...driverEnv(process.env) } });\n`),   // a later scrub naming no folder brings none back
    commentedAfter: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env), // TMPDIR: T,\n PORT: '1' } });\n`),   // a TMPDIR commented out after the scrub is no TMPDIR
    defaultParam: nt(`const go = (a, T = path.join(R, 't')) => ${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: T }) });\n`),   // a parameter's default is no declaration (the caller may hand another)
    destructDefault: nt(`const { a1, T = path.join(R, 't') } = opts;\n${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: T }) });\n`),   // … nor a destructuring's
    runnerBehindName: nt(`const BASE2 = ${OSTMP};\n${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: path.join(BASE2, 'fixed') }) });\n`),   // S1's scene behind a name: a fixed name joined under the runner's folder
    templateFixed: nt(`${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: \`/var/tmp/\${n}\` }) });\n`),   // a template led by a fixed absolute path
    copySpread: nt(`${DT}const base3 = { ...process.env, A: '1' };\n${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env, { tmp: T }), ...base3 } });\n`),   // a COPY of the process's environment spread after the scrub
    runnerAfterNamed: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env, { tmp: T }), TMPDIR: ${OSTMP} } });\n`),   // the LAST setter stands: the runner's folder set after a scrub that named one
    compoundReassigned: nt(`const R = scratchDir('t');\nlet T6 = path.join(R, 't');\nT6 ??= ${OSTMP};\n${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: T6 }) });\n`),   // ||= ??= += ++ are reassignments too
    rootParam: nt(`const boot = (dir) => ${SP2}(process.execPath, ['${SV2}'], { env: driverEnv({ ...process.env, TMPDIR: dir }, { roots: [dir] }) });\n`),   // r9876 (1): a root is judged too — a parameter is none
    rootRunner: nt(`${SP2}(process.execPath, ['${SV2}'], { env: driverEnv({ ...process.env, TMPDIR: ${OSTMP} }, { roots: [${OSTMP}] }) });\n`),   // … nor the runner's own folder
    paramCallTmp: nt(`${DT}const go = (x = {}) => ${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env, { tmp: T }), ...x } });\ngo();\ngo({ TMPDIR: ${OSTMP} });\n`),   // r10083: one call hands the runner's folder through the parameter
    paramCallName: nt(`${DT}const go = (x = {}) => ${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env, { tmp: T }), ...x } });\ngo(E9);\n`),   // … a call hands a name the judge does not open
    paramCallSpread: nt(`${DT}const go = (x = {}) => ${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env, { tmp: T }), ...x } });\ngo({ ...process.env });\n`),   // … a call hands a literal that spreads
    paramHandedOn: nt(`${DT}const go = (x = {}) => ${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env, { tmp: T }), ...x } });\ngo();\n[{ TMPDIR: ${OSTMP} }].forEach(go);\n`),   // … the function handed on as a value: its calls are not all read
    paramAnon: nt(`${DT}((x) => ${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env, { tmp: T }), ...x } }))({ PATH: '1' });\n`),   // … an anonymous function takes it
    paramSpreadAfter: nt(`${DT}const go = (x) => ${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env, { tmp: T }), ...x } });\n`),   // r9876 (2): a parameter spread after a naming scrub
    callSpreadAfter: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env, { tmp: T }), ...withoutVendorKeys(process.env) } });\n`),   // … a call it cannot read
    parenSpreadAfter: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env, { tmp: T }), ...(KEEP ? process.env : {}) } });\n`),   // … a parenthesised spread with the process's environment in a branch
    plusOnRunner: nt(`const BASE3 = ${OSTMP};\n${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: BASE3 + '/fixed' }) });\n`),   // r9876 (3): a + on a name for the runner's folder
    orRunner: nt(`${DT}const BASE4 = ${OSTMP};\n${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: T || BASE4 }) });\n`),   // … an || with one operand the runner's
    climbsMinted: nt(`const T7b = fs.mkdtempSync(path.join(${OSTMP}, 'x-'));\n${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: path.join(T7b, '..') }) });\n`),   // r9876's should: '..' out of a minted folder is the runner's
    resolveAbsAfter: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env), TMPDIR: path.resolve(T, '/tmp') } });\n`),   // … a piece that restarts at the top, set after the scrub
    selfWrapper: nt(`const selfWrap = (h = null) => ({ ...selfWrap(h), PORT: '1' });\n${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env), ...selfWrap() } });\n`),   // read once, never followed for ever
  };
  const green = {
    paramCallsQuiet: nt(`${DT}const go = (x = {}) => ${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env, { tmp: T }), ...x } });\ngo();\ngo({ PATH: '1' });\n`),   // r10083: every call hands a literal naming no TMPDIR, or nothing
    tmpOption: nt(`${DT}${SP2}(${CR2}, ['about:blank'], { env: driverEnv(process.env, { runnerNames: false, tmp: T }) });\n`),
    afterScrub: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env), TMPDIR: T, PORT: '1' } });\n`),
    declared: nt(`${DT}const E4 = { ...driverEnv({ ...process.env, HOME: H }), TMPDIR: T };\n${SP2}(process.execPath, ['${SV2}'], { env: E4 });\n`),
    wrapper: nt(`${DT}const oneScrub = (h = null) => driverEnv(process.env, { roots: [R], tmp: T });\nconst E5 = { ...oneScrub(), PORT: '1' };\n${SP2}(process.execPath, ['${SV2}'], { env: E5 });\n`),
    runtimeTmp: nt(`${DT}const rt = F.${RT2}({ env: driverEnv(process.env, { roots: [R] }), tmpDir: T });\n`),
    rootedInside: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: driverEnv({ ...process.env, TMPDIR: T }, { roots: [T] }) });\n`),   // the TMPDIR IS a root it is handed: it survives
    mintedUnder: nt(`const T7 = fs.mkdtempSync(path.join(${OSTMP}, 'x-'));\n${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: T7 }) });\n`),   // a folder MINTED under the runner's temp is the run's own
    spreadBefore: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: { ...process.env, ...driverEnv(process.env, { tmp: T }) } });\n`),   // the process's environment spread BEFORE the scrub: the scrub's folder stands
    everyDeclBoth: nt(`const R = scratchDir('t');\n{ const B9 = { ...process.env, TMPDIR: path.join(R, 't') }; }\n{ const B9 = { ...process.env, TMPDIR: path.join(R, 'u') };\n  ${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(B9, { roots: [R] }) }); }\n`),   // every declaration under the root
    nestedRooted: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(driverEnv(process.env, { tmp: T }), { roots: [T] }) });\n`),   // the inner folder IS a root the outer scrub is handed
    laterDeclarator: nt(`const R = scratchDir('t');\nconst A1 = path.join(R, 'a'), T5 = path.join(R, 't');\n${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: T5 }) });\n`),   // a later declarator (`const A = …, T = …`) is read to its value
    lastSetterOwn: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env), ...process.env, TMPDIR: T } });\n`),   // a folder set AFTER the process's spread stands
    joinedUnderOwn: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: path.join(T, 'k') }) });\n`),   // a folder joined under an own one: its pieces are no names of the place
    plusOwn: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: driverEnv(process.env, { tmp: T + '/x' }) });\n`),   // a + whose every name is the run's own
    parenLiteralAfter: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env, { tmp: T }), ...(DEBUG ? { X_DEBUG: '1' } : {}) } });\n`),   // a parenthesised spread of object literals with no TMPDIR changes nothing
    vncAfter: nt(`${DT}${SP2}(process.execPath, ['${SV2}'], { env: { ...driverEnv(process.env), TMPDIR: T, ...(await ${VNC}()) } });\n`),   // the harness's display helper names no TMPDIR
    outside: nt(`${SP2}(process.execPath, ['${SV2}'], { env: { ...process.env } });\n`),   // outside the scrub: the FIRST law's to count, never the second's
  };
  ok(Object.values(red).every((n) => n === 1), 'RED (planted, the second law): a hub through driverEnv naming no temp folder, a browser with runnerNames only, a name declared twice — once with a TMPDIR after the scrub, once without (EVERY declaration must name one), a parameter handed to driverEnv (it names none), a runtime handed a scrubbed env and no tmpDir; r9680 — A PLACE, NEVER A WORD: a TMPDIR inside the scrubbed argument with no root (the scrub drops it), a base carrying a TMPDIR handed INTO the scrub, a local wrapper whose body names none; a scrub nested in the argument of another (the outer one drops its tmp:), and a wrapper calling itself (read once, never for ever); r9747 — a named base one declaration of which names no folder, the runner\'s own temp folder (as tmp:, and set after the scrub), a spread of the process\'s environment after the scrub (a later spread of a name with no folder does not undo it), a name reassigned after its declaration (also inside a block on the same line), a path that climbs out of its root; r9823 — a name the judge cannot follow handed as tmp: or set after the scrub (reassigned, a parameter), a value composed on the runner\'s temp, a fixed name under it, a fixed literal path, an option commented out, the runtime\'s tmpDir: the runner\'s own, a spread of a name for the process\'s environment, a later scrub that names no folder; its round — a TMPDIR commented out after the scrub, a parameter\'s or a destructuring\'s default, the runner\'s folder behind a name, a template led by a fixed path, a copy of the process\'s environment spread after the scrub, the runner\'s folder set after a scrub that named one (the last setter stands), a compound reassignment; r9876 — a parameter or the runner\'s folder handed as both TMPDIR and root, a parameter, a call and a parenthesised spread after a naming scrub, a + or an || on the runner\'s folder, a piece that climbs out of a minted folder or restarts at the top', red);
  ok(Object.values(green).every((n) => n === 0), 'GREEN (planted, the second law): driverEnv\'s tmp:, a TMPDIR set after the scrub, a declaration that names one, a local wrapper whose body names one (spread), a runtime handed tmpDir:, a TMPDIR inside the scrubbed argument that IS a root it is handed, a nested scrub whose tmp: IS a root the outer one is handed, the process\'s environment spread BEFORE the scrub, a named base EVERY declaration of which is under the root, a folder MINTED under the runner\'s temp, a later declarator read to its value, a folder set after the process\'s spread (the last setter stands), a folder joined under an own one, a + whose names are all own, a parenthesised spread of literals, the harness\'s display helper after the scrub; and a start OUTSIDE the scrub is left to the first law', green);
  const B = { 'bl-ci': {}, 'bl-tests-a': { 'scripts/test-b.mjs': { n: 2 } } }, C = { 'scripts/test-b.mjs': { n: 2, at: ['driver:4', 'chrome:9'] } }, R1 = { 'bl-ci': [[0, 0]], 'bl-tests-a': [[1, 2]] };
  const t0 = findingsTemp(C, B, () => true, R1), tNew = findingsTemp({ ...C, 'scripts/test-c.mjs': { n: 1, at: ['hub:3'] } }, B, () => true, R1);
  const tUp = findingsTemp({ 'scripts/test-b.mjs': { n: 3, at: ['driver:4', 'chrome:9', 'hub:12'] } }, B, () => true, R1);
  const tLow = findingsTemp({ 'scripts/test-b.mjs': { n: 1, at: ['driver:4'] } }, B, () => true, R1), tGone = findingsTemp(C, B, () => false, R1);
  const tRise = findingsTemp(C, B, () => true, { 'bl-ci': [[0, 0]], 'bl-tests-a': [[1, 1], [1, 2]] }), tStale = findingsTemp(C, B, () => true, { 'bl-ci': [[0, 0]], 'bl-tests-a': [[1, 3]] });
  ok(!t0.above.length && !t0.below.length && !t0.ratchetBad.length && !tLow.above.length && !tLow.below.length && tLow.standing.length === 1,
    'GREEN (planted): a noTemp table at its files\' counts, and a row ABOVE its count after a lane\'s slice — printed, not red (another lane lowers its own rows at its next slice, r9627 (4))', { t0, tLow });
  ok(tNew.above.length === 1 && tNew.above[0].includes('the way out') && tUp.above.length === 1 && tGone.below.length === 1 && tRise.ratchetBad.length === 1 && tStale.ratchetBad.length === 1,
    'RED (planted): a new file with a start through the scrub naming no temp folder and no row, a file above its row (each red naming the way out), a row whose file is gone, a lane\'s noTemp ratchet that rises, one whose last entry is not its block\'s totals', { tNew, tUp, tGone, tRise, tStale });
}

// ── THE SHARED STARTER (主开发 r9627 / r9629, lane bl-ci): a hundred suites start their hubs through scripts/hub-boot.mjs startHub —
// its spawn's env is the hub's env, so the census reads the starter's own text: the spawn hands the scrubbed env (hubEnv), built
// through driverEnv with a temp and a runtime folder of the root's own; a fall back to the caller's env as it is reds by name ──
{
  const starterOf = (text) => { const i = text.indexOf('export function startHub('); if (i < 0) return null; const j = text.indexOf('\nexport ', i + 1); return text.slice(i, j < 0 ? text.length : j); };
  const scrubbedStarter = (body) => !!body && /const hubEnv = \{[^\n]*\bdriverEnv\(env, \{ roots: \[r\], tmp: hubTmp, xdg: hubXr \}\)/.test(body) && /\benv: \{ \.\.\.hubEnv, HOST: hubEnv\.HOST \|\| HUB_HOST,/.test(body) && !/\benv: \{ \.\.\.env, HOST:/.test(body);   // stale-pins: kept — a deliberate absence check: the release's spawn form must not stand
  const HB_TEXT = fs.readFileSync(path.join(REPO, 'scripts', 'hub-boot.mjs'), 'utf8'), body = starterOf(HB_TEXT);
  ok(scrubbedStarter(body), 'the shared starter (scripts/hub-boot.mjs startHub) hands its hub the scrubbed env — driverEnv over the caller\'s env with <root>/tmp and <root>/xr — never the caller\'s env as it is', body ? body.slice(0, 200) : 'startHub not found');
  const HUB_ENV = ['hub', 'Env'].join(''), OLD = ['env: { ...', 'env, HOST: ', 'env.HOST || HUB_HOST,'].join('');   // built here: this file's text names no start form
  const planted = body ? body.replace(`env: { ...${HUB_ENV}, HOST: ${HUB_ENV}.HOST || HUB_HOST,`, OLD) : '';
  ok(!!body && planted !== body && !scrubbedStarter(planted), 'RED (planted): the release\'s starter — its spawn handed the caller\'s env as it is — is read as a fall back');
  // r10000 (1) / r10343 (3): the node starts in scripts/hub-boot.mjs IN THE SHAPES THIS READS — a spawn / spawnSync / execFile /
  // execFileSync whose first word is process.execPath or the literal «node», an exec / execSync whose string begins with node, and
  // every fork — hand the scrubbed env, counted over the WHOLE file with its comments out. NOT READ (named limits): the binary held in a
  // name or process.argv[0], a helper imported from another file, a shell line built from pieces or not beginning with node, a call
  // written with a space before its paren; and a spread of process.env after hubEnv is not refused. The door at the act (U4) judges
  // the value the child is handed whatever its shape
  const NODE_START = /\b(?:spawn|spawnSync|execFile|execFileSync)\(\s*(?:process\.execPath|['"`]node['"`])|\bexec(?:Sync)?\(\s*['"`]node\b|\bfork\(/g;
  const nodeStarts = (text) => { const u = uncomment(text); return [...u.matchAll(NODE_START)].map((m) => ({ at: u.slice(0, m.index).split('\n').length, call: callText(u, m.index) || '' })); };
  const unscrubbed = (text) => nodeStarts(text).filter((x) => !/\benv: \{ \.\.\.hubEnv,/.test(x.call));
  const HB_STARTS = nodeStarts(HB_TEXT);
  console.log(`  · scripts/hub-boot.mjs starts node ${HB_STARTS.length} time(s) (line ${HB_STARTS.map((x) => x.at).join(', ')}), each read for the scrubbed env`);
  ok(HB_STARTS.length >= 1 && !unscrubbed(HB_TEXT).length, `every node start in scripts/hub-boot.mjs (${HB_STARTS.length}) hands the scrubbed env, hubEnv first`, unscrubbed(HB_TEXT));
  const SP3 = ['sp', 'awn', 'Sync'].join(''), FK3 = ['fo', 'rk'].join(''), EX3 = ['ex', 'ec', 'Sync'].join(''), SP4 = ['sp', 'awn'].join(''), ND = ['no', 'de'].join('');
  const second = HB_TEXT + `\nfunction zzOther() { return ${SP3}(process.execPath, ['x.js'], { env: { ...process.env } }); }\n`, forked = HB_TEXT + `\nfunction zzFork() { return ${FK3}('x.js'); }\n`;
  ok(unscrubbed(second).length === 1 && unscrubbed(forked).length === 1, 'RED (planted): a second node start written another way (its own env) and a fork with no env are each read as unscrubbed');
  const shellNode = HB_TEXT + `\nfunction zzShell() { return ${EX3}('${ND} x.js', { env: { ...process.env } }); }\n`, bareNode = HB_TEXT + `\nfunction zzBare() { return ${SP4}('${ND}', ['x.js'], { env: { ...process.env } }); }\n`;
  ok(unscrubbed(shellNode).length === 1 && unscrubbed(bareNode).length === 1, 'RED (planted, r10343 (3)): the two branches of the pattern each read — a shell line beginning with node, a start by the bare word «node» — each unscrubbed');
}

// ── THE THIRD LAW (B-a2fc, 主开发 r15610, lane bl-scratch, 2026-12-22): THE HUB STARTS OF EVERY SCRIPT THAT IS NO SUITE ──
// The walk above reads the suites and the measure scripts. A boot module, a shared harness and a tool run by hand start hubs too, and
// no census read them: scripts/xpra-window-boot.mjs (seven desktop suites) handed its hub no browser socket folder, so on a machine
// with the driver its attach road wrote in the shared short folder (/tmp/vs-ab-<uid>), beside a person's live browsers. Every other
// script under scripts/ is read here, as text: each hub start goes through the one scrub or the shared starter (both hand the run's
// own folder), or hands it with scripts/lib/hub-socket-base.mjs ownSocketBase as the LAST spread of its environment (no spread behind it
// can name another place). No row, no debt: such a start is cured. LIMITS: the judge's own (above); a start in a shell script is not read
// (none starts a hub today); an environment handed by a NAME reads as handing none: toward RED.
{
  const OWN = ['...own', 'SocketBase('].join('');
  const handsBase = (e) => { const at = (e || '').lastIndexOf(OWN); return at >= 0 && at === e.lastIndexOf('...'); };
  /** a text's hub starts outside the scrub and the shared starter, read once → [{ at: 'hub:L', hands }] */
  const hubsOf = (text) => { const hands = []; return startsOutside(text, (e) => { hands.push(handsBase(e)); return false; }).at.map((at, i) => ({ at, hands: hands[i] })).filter((x) => x.at.startsWith('hub:')); };
  const bareOf = (text) => hubsOf(text).filter((x) => !x.hands).map((x) => x.at);
  const walk = (rel) => fs.readdirSync(path.join(REPO, rel), { withFileTypes: true }).flatMap((d) => d.isDirectory() ? (d.name.startsWith('.') || d.name === 'node_modules' ? [] : walk(`${rel}/${d.name}`)) : /\.(?:mjs|js|cjs)$/.test(d.name) ? [`${rel}/${d.name}`] : []);
  const suites = new Set(FILES.map((f) => `scripts/${f}`)), others = walk('scripts').filter((f) => !suites.has(f)).sort();
  const textOf = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  // a hub start that is no start: a text another census reads, its count held exactly
  const QUOTED = Object.freeze({ 'scripts/chrome-store-census.mjs': 3, 'scripts/hub-home-census.mjs': 1 });   // three start lines quoted from suites, the plants of its own reader · the launcher form in the words above its bootSites
  const outside = [], bare = [];
  for (const f of others) for (const x of hubsOf(textOf(f))) { outside.push(`${f} ${x.at}`); if (!x.hands) bare.push(`${f} ${x.at}`); }
  const quoted = bare.filter((x) => QUOTED[x.split(' ')[0]]), named = bare.filter((x) => !quoted.includes(x)), handed = outside.filter((x) => !bare.includes(x));
  console.log(`THE HUB STARTS OF THE SCRIPTS THAT ARE NO SUITES: ${others.length} files read; ${outside.length - quoted.length} start(s) through neither the one scrub nor the shared starter, ${handed.length} of them hand the run's own socket folder: ${handed.join(', ')}`);
  ok(named.length === 0, "every hub start of a script that is no suite keeps its browser sockets in the run's own folder (the one scrub, the shared starter, or ownSocketBase as the last spread of its environment)", named);
  ok(Object.entries(QUOTED).every(([f, n]) => quoted.filter((x) => x.startsWith(`${f} `)).length === n), `the quoted start lines are the ones known (${Object.entries(QUOTED).map(([f, n]) => `${f} ${n}`).join(', ')}) — one more is a start until it is read`, quoted);
  const BOOTS = [['scripts/xpra-window-boot.mjs', /, \.\.\.ownSocketBase\(`[^`\n]*`\)/], ['scripts/pairing-ui-harness.mjs', /, \.\.\.ownSocketBase\('[^'\n]*'\)/]];
  ok(BOOTS.every(([f]) => handed.some((x) => x.startsWith(`${f} `))), 'the two shared boots are read, each with its start (the desktop window family\'s, the pairing pages\')', handed);
  const reds = BOOTS.map(([f, hand]) => bareOf(anchored(textOf(f), hand, '', `${f} with no folder handed`)));
  ok(reds.every((r) => r.length === 1), 'RED CONTROL: each shared boot with its hand taken out — the start as it stood — is named, by its line', reds);
  const S3 = ['sp', 'awn'].join(''), V3 = ['server', 'js'].join('.'), plant = (env) => bareOf(`${S3}(process.execPath, ['${V3}'], { cwd: T, env: ${env} });\n`).length;
  ok(plant(`{ ...process.env, ${OWN}'x') }`) === 0 && plant(`{ ${OWN}'x'), ...process.env }`) === 1 && plant('{ ...process.env }') === 1 && plant('ENV') === 1,
    'RED (planted): a folder handed BEFORE a spread that may name another, none handed, an environment by a name — each named; the hand as the last spread is not');
  // the helper itself: the run's one folder, and a refusal by name where none can be made (a driver handed or not)
  const a = ownSocketBase('this suite'), b = ownSocketBase('this suite again'), dir = a[SOCKET_BASE_ENV], st = fs.lstatSync(dir);
  ok(Object.keys(a).join() === SOCKET_BASE_ENV && dir === b[SOCKET_BASE_ENV] && dir.startsWith(SOCKET_BASE_PREFIX) && st.isDirectory() && (st.mode & 0o777) === 0o700, `ownSocketBase hands ONE folder a run, its own: made 0700 under ${SOCKET_BASE_PREFIX}…, the same at every ask`, a);
  let refusal = null; try { ownSocketBase('a planted start', { make: () => null }); } catch (e) { refusal = e; }
  ok(!!refusal && refusal.code === 'no-run-socket-folder' && refusal.message.includes('a planted start') && refusal.message.includes('no hub is started'), 'RED: where the folder cannot be made the start is REFUSED by name before anything runs, never handed the machine\'s place', refusal && refusal.message);
  const said = `[browser] ${SOCKET_BASE_ENV} is not used — "x" has mode 755, not 0700 — it is never re-moded: the browser sockets keep the machine's place (/tmp)`;
  ok(baseRefusedLine(`ready\n${said}\nmore`) === said && baseRefusedLine('ready\n[browser] the keeper is up\n') === null && textOf('scripts/hub-boot.mjs').includes('is not used — '), "a hub that would not use the folder is read from its own line (the shared starter's reader knows the same words); a log that refuses none reads null");
}

// ── THE PLANTS: each rule red by name (texts built here, never spelled in this file) ──
const SP = ['sp', 'awn'].join(''), FK = ['fo', 'rk'].join(''), EF = ['execFile', 'Sync'].join(''), LC = ['launch', 'Chrome'].join(''), SV = ['server', 'js'].join('.');
const one = (text) => startsOutside(text);
const p = {
  spread: one(`const R = '/tmp/x';\n${SP}(process.execPath, ['${SV}', '--port', '1'], { env: { ...process.env, VIBESPACE_DATA_DIR: R } });\n`),
  none: one(`${FK}(path.join(T, '${SV}'), [], { stdio: 'ignore' });\n${SP}(process.execPath, ['${SV}']);\n`),
  scrub: one(`${SP}(process.execPath, ['${SV}'], { env: { ...driverEnv(process.env, { roots: [R], home: H, runnerNames: false }), PORT: '1' } });\n`),
  named: one(`const BASE = driverEnv(process.env, { roots: [R] });\nconst ENV = { ...BASE, X: '1' };\n${SP}(process.execPath, ['${SV}'], { env: ENV });\n`),
  // EVERY declaration (主开发 r8722's rule): one name declared twice, one through driverEnv and one from process.env — counted (a judge
  // that took ANY declaration would pass it)
  halfNamed: one(`{ const E2 = driverEnv(process.env, { roots: [R] }); }\n{ const E2 = { ...process.env };\n  ${SP}(process.execPath, ['${SV}'], { env: E2 }); }\n`),
  git: one(`${EF}('git', ['-C', REPO, 'ls-files', '${SV}'], { encoding: 'utf8' });\n`),
  chromeBare: one(`${SP}(CHROME, ['about:blank'], { stdio: 'ignore' });\n`),   // a Chrome binary's name makes the start (no switch spelled: test-architecture §47b reads switches in any file's text)
  chromeShared: one(`import { ${LC} } from './cdp-page-target.mjs';\nconst c = await ${LC}(bin, args, { env: { ...process.env } });\n`),
  chromeOwnHelper: one(`async function ${LC}(bin, args) { return null; }\nawait ${LC}(bin, args, { env: process.env });\n`),
  commented: one(`// ${SP}(process.execPath, ['${SV}'], { env: process.env });\n`),
};
ok(p.spread.hub === 1 && p.none.hub === 2 && p.halfNamed.hub === 1 && p.chromeBare.chrome === 1 && p.chromeShared.chrome === 1,
  'RED (planted): a hub handed { ...process.env }, a hub forked or spawned with no env at all, a hub handed a name declared twice — once through driverEnv, once from process.env (EVERY declaration must be one), a Chrome spawned with no env, the shared start handed { ...process.env } — each counted', p);
ok(p.scrub.hub === 0 && p.named.hub === 0 && p.git.hub === 0 && p.chromeOwnHelper.chrome === 0 && p.commented.hub === 0,
  'GREEN (planted): a hub through driverEnv, through a name spread from driverEnv, a git command that only names the hub\'s file, a file\'s OWN launchChrome, a start in a comment — none counted', p);
const plantBlocks = { 'bl-ci': { 'scripts/test-a.mjs': { hub: 1, chrome: 0 } }, 'bl-tests-a': { 'scripts/test-b.mjs': { hub: 0, chrome: 2 } } };
const plantCount = { 'scripts/test-a.mjs': { hub: 1, chrome: 0, at: ['hub:3'] }, 'scripts/test-b.mjs': { hub: 0, chrome: 2, at: ['chrome:4', 'chrome:9'] } };
const there = () => true, R0 = { 'bl-ci': [[1, 1, 0]], 'bl-tests-a': [[1, 0, 2]] };
const g0 = findingsOf(plantCount, plantBlocks, there, R0);
const gNew = findingsOf({ ...plantCount, 'scripts/test-c.mjs': { hub: 1, chrome: 0, at: ['hub:7'] } }, plantBlocks, there, R0);
const gUp = findingsOf({ ...plantCount, 'scripts/test-a.mjs': { hub: 2, chrome: 0, at: ['hub:3', 'hub:8'] } }, plantBlocks, there, R0);
const gCured = findingsOf({ 'scripts/test-b.mjs': plantCount['scripts/test-b.mjs'] }, plantBlocks, there, R0);
const gGone = findingsOf(plantCount, plantBlocks, (f) => f !== 'scripts/test-b.mjs', R0);
const gLane = findingsOf(plantCount, { ...plantBlocks, someone: { 'scripts/test-d.mjs': { hub: 0, chrome: 0 } } }, there, { ...R0, someone: [[1, 0, 0]] });
const gTwice = findingsOf(plantCount, { 'bl-ci': { ...plantBlocks['bl-ci'], 'scripts/test-b.mjs': { hub: 0, chrome: 2 } }, 'bl-tests-a': plantBlocks['bl-tests-a'] }, there, { 'bl-ci': [[2, 1, 2]], 'bl-tests-a': [[1, 0, 2]] });
const gRise = findingsOf(plantCount, plantBlocks, there, { 'bl-ci': [[1, 1, 0]], 'bl-tests-a': [[1, 0, 1], [1, 0, 2]] });   // lane bl-tests-a rises (Chrome 1 → 2) and ends at its totals: the rise rule alone
const gStale = findingsOf(plantCount, plantBlocks, there, { 'bl-ci': [[2, 1, 0]], 'bl-tests-a': [[1, 0, 2]] });
const gNoRatchet = findingsOf(plantCount, plantBlocks, there, { 'bl-ci': [[1, 1, 0]] });
// one lane's cure: its row removed, ITS ratchet one entry lower — the other lane's lines untouched, green either order
const gLowered = findingsOf({ 'scripts/test-b.mjs': plantCount['scripts/test-b.mjs'] }, { 'bl-ci': {}, 'bl-tests-a': plantBlocks['bl-tests-a'] }, there, { 'bl-ci': [[1, 1, 0], [0, 0, 0]], 'bl-tests-a': [[1, 0, 2]] });
ok(!g0.above.length && !g0.below.length && !g0.lanes.length && !g0.ratchetBad.length && gLowered.ratchetBad.length === 0 && !gLowered.below.length && !gLowered.above.length,
  'GREEN (planted): a table at its files\' counts, block by block, and ONE lane\'s cure that removes its row and appends ITS lower ratchet entry (the other lane\'s lines untouched)', { g0, gLowered });
ok(gNew.above.length === 1 && gNew.above[0].includes('PLANT is built at run time from pieces') && gUp.above.length === 1 && gUp.above[0].includes('START goes through the one scrub') && gCured.below.length === 1 && gGone.below.length === 1
  && gLane.lanes.length === 1 && gTwice.lanes.length === 1 && gRise.ratchetBad.length === 1 && gStale.ratchetBad.length === 1 && gNoRatchet.ratchetBad.length === 1,
  'RED (planted): a new file with a start and no row, a file above its row (each red naming the two ways out), a cured file whose row stands, a row whose file is gone, a block of another lane, a file in two blocks, a lane\'s ratchet that rises, one whose last entry is not its block\'s totals, a lane with a block and no ratchet — each a finding', { gNew, gUp, gCured, gGone, gLane, gTwice, gRise, gStale, gNoRatchet });
// A RISE ONLY BY A MOVE (主开发 r10904, lane bl-ci), planted: lane bl-ci held both files ([2, 1, 2]) and lane bl-tests-a none ([0, 0, 0]);
// test-b leaves bl-ci's block for bl-tests-a's, its counts as they stood, so the blocks after are plantBlocks. Each red is ONE finding.
{ const TO = { move: 'm1', to: 'bl-tests-a' }, FROM = { move: 'm1', from: 'bl-ci' };
  const mv = (before, giver, taker) => findingsOf(plantCount, plantBlocks, there, { 'bl-ci': [before, giver], 'bl-tests-a': taker });
  const gMove = mv([2, 1, 2], [1, 1, 0, TO], [[0, 0, 0], [1, 0, 2, FROM]]);
  const reds = {
    bare: mv([2, 1, 2], [1, 1, 0], [[0, 0, 0], [1, 0, 2]]),                                        // the same numbers, the move named nowhere
    once: mv([2, 1, 2], [1, 1, 0], [[0, 0, 0], [1, 0, 2, FROM]]),                                  // named by the lane it enters alone
    crossed: mv([2, 1, 2], [1, 1, 0, TO], [[0, 0, 0], [1, 0, 2, { move: 'm1', from: 'someone' }]]),   // from and to not each other
    inexact: mv([2, 1, 3], [1, 1, 0, TO], [[0, 0, 0], [1, 0, 2, FROM]]),                           // the giver lost a Chrome start on the way
    first: mv([2, 1, 2], [1, 1, 0, TO], [[1, 0, 2, FROM]]),                                        // the taker's first entry: nothing to move from
  };
  const words = { bare: /a rise that is not a move/, once: /named once by the lane it leaves/, crossed: /not each other/, inexact: /every count as it stood/, first: /needs an entry before it/ };
  const tB = { 'bl-ci': {}, 'bl-tests-a': { 'scripts/test-b.mjs': { n: 2 } } }, tC = { 'scripts/test-b.mjs': { n: 2, at: ['driver:4', 'chrome:9'] } };
  const tMove = findingsTemp(tC, tB, there, { 'bl-ci': [[1, 2], [0, 0, { move: 'm2', to: 'bl-tests-a' }]], 'bl-tests-a': [[0, 0], [1, 2, { move: 'm2', from: 'bl-ci' }]] });
  const tBare = findingsTemp(tC, tB, there, { 'bl-ci': [[1, 2], [0, 0]], 'bl-tests-a': [[0, 0], [1, 2]] });
  ok(!gMove.ratchetBad.length && !gMove.below.length && !gMove.above.length && !tMove.ratchetBad.length,
    'GREEN (planted, r10904): a MOVE — rows leave one lane\'s block for another\'s, every count as it stood, both entries naming it: the taking lane\'s entry RISES, the two blocks\' sums equal before and after (both laws\' ratchets)', { gMove, tMove });
  const miss = Object.entries(reds).filter(([k, f]) => !(f.ratchetBad.length === 1 && words[k].test(f.ratchetBad[0])));
  ok(!miss.length && tBare.ratchetBad.length === 1 && /a rise that is not a move/.test(tBare.ratchetBad[0]),
    'RED (planted, r10904): the same rise with the move named nowhere, named by one lane alone, crossed, not exact (a count changed on the way), or the taker\'s first entry — each ONE finding by its own words; the second law\'s bare rise too', Object.fromEntries(miss.map(([k, f]) => [k, f.ratchetBad]))); }
// ── THE SUITE's OWN NAMES THROUGH THE SCRUB (主开发 r9676, lane bl-ci): a hub started through the one scrub posts its content-policy
// reports to its SUITE's file (scripts/scratch.mjs sets it at import), exactly as a hub started the old way did — whatever the start
// filtered first. A «suite» child sets the file as the harness does, starts a stand-in HUB through the scrub in the two forms the
// tree uses (runnerNames: false; a base filtered of the prefix before driverEnv), and the hub — the product's own report writer
// (src/server/csp-reports.js, handed the file by its env exactly as server.js does) — records ONE breach; the suite's file holds it.
// RED: the scrub as it stood at the release (driverEnv without the hand-back), on a copy — the file holds nothing. ──
{
  ok(HARNESS_OWN.includes(CSP_REPORTS_ENV), `driverEnv's harness names (${HARNESS_OWN.join(', ')}) hold the file scripts/scratch.mjs sets for its hubs (${CSP_REPORTS_ENV}) — the two cannot drift`);
  const D = scratchDir('scrub-csp'), DATA = path.join(D, 'data'); fs.mkdirSync(DATA, { recursive: true });
  const HUB = path.join(D, 'hub.cjs'), SUITE = path.join(D, 'suite.mjs');
  fs.writeFileSync(HUB, [
    "'use strict';",
    "const path = require('path'), R = process.env.LEG_REPO;",
    "const C = require(path.join(R, 'src', 'app-csp.js')), S = require(path.join(R, 'src', 'server', 'csp-reports.js'));",
    "const quiet = { log() {}, info() {}, warn() {}, error() {} };",
    `const sink = S.create({ dataDir: process.env.LEG_DATA, file: process.env.${CSP_REPORTS_ENV} || null, log: quiet });`,
    "const got = C.reportsOf(JSON.stringify({ 'csp-report': { 'document-uri': 'http://127.0.0.1:1/', 'violated-directive': 'script-src-elem', 'effective-directive': 'script-src-elem', 'blocked-uri': 'inline', 'source-file': 'http://127.0.0.1:1/app.js', 'line-number': 1, disposition: 'report' } }), { sample: true });",
    "sink.record(got);",
    "require(path.join(R, 'src', 'store-writer.js')).storeWriter().flushSync([sink.file]);   // B-574d: the line is queued — a hub's stop writes it",
    `process.stdout.write(JSON.stringify({ handed: process.env.${CSP_REPORTS_ENV} || null, reports: got.length }));`,
  ].join('\n') + '\n');
  const SP3 = ['spawn', 'Sync'].join('');   // the child program's own start, built from pieces like every text this file holds
  fs.writeFileSync(SUITE, [
    "const [KEEPER, FILE, HUBF, FORM] = process.argv.slice(2);",
    `process.env.${CSP_REPORTS_ENV} = FILE;   // as scripts/scratch.mjs does at import`,
    "const { driverEnv } = await import(KEEPER);",
    "const env = FORM === 'filtered' ? driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('VIBESPACE_'))), { roots: [] }) : driverEnv({ ...process.env }, { runnerNames: false });",
    `const { ${SP3} } = await import('node:child_process');`,
    `const r = ${SP3}(process.execPath, [HUBF], { env, encoding: 'utf8', timeout: 20000 });`,
    "process.stdout.write(r.stdout || JSON.stringify({ err: String(r.stderr || '').slice(-300) }));",
  ].join('\n') + '\n');
  const lines = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } };
  const trial = (keeper, form, tag) => {
    const file = path.join(D, `${tag}-${form}.jsonl`);
    const r = spawnSync(process.execPath, [SUITE, pathToFileURL(keeper).href, file, HUB, form], { encoding: 'utf8', timeout: 30000, env: { ...process.env, LEG_REPO: REPO, LEG_DATA: path.join(DATA, `${tag}-${form}`) } });
    let o = null; try { o = JSON.parse(r.stdout); } catch { o = null; }
    return { o, held: lines(file), err: String(r.stderr || '').slice(-300) };
  };
  const KEEPER_NOW = path.join(REPO, 'scripts', 'lib', 'keeper-record-ends.mjs');
  const now = { off: trial(KEEPER_NOW, 'off', 'now'), filtered: trial(KEEPER_NOW, 'filtered', 'now') };
  console.log(`  · the suite's report file through the scrub: runnerNames: false → the hub handed ${JSON.stringify(now.off.o && now.off.o.handed ? 'the file' : null)}, ${now.off.held} line(s) held; a base filtered of the prefix → ${JSON.stringify(now.filtered.o && now.filtered.o.handed ? 'the file' : null)}, ${now.filtered.held} line(s)`);
  const ranHanded = (x) => !!x && !!x.o && x.o.reports === 1 && !!x.o.handed;   // r9823 (4): the child RAN, its hub recorded the breach, handed the file — BOTH forms
  ok(now.off.held === 1 && now.filtered.held === 1 && ranHanded(now.off) && ranHanded(now.filtered),
    'a hub started through the scrub — after runnerNames: false, and after a base filtered of the prefix — records its ONE breach in the SUITE\'s file (the policy guard sees it)', now);
  const SRC = fs.readFileSync(KEEPER_NOW, 'utf8'), CURE = SRC.split('\n').find((l) => l.includes('for (const k of HARNESS_OWN)')) || '';
  const RELEASE = CURE ? mutantCopies('scrub-csp', REPO).write('scripts/lib/keeper-record-ends.mjs', SRC.replace(CURE + '\n', ''), 'release-scrub', { esm: true }) : null;
  const red = RELEASE ? { off: trial(RELEASE, 'off', 'red'), filtered: trial(RELEASE, 'filtered', 'red') } : null;
  const ranBlind = (x) => !!x && !!x.o && x.o.reports === 1 && x.o.handed === null;   // r9747 (2): the copy's child RAN, its hub recorded the breach, and was handed no file
  ok(!!red && red.off.held === 0 && red.filtered.held === 0 && ranBlind(red.off) && ranBlind(red.filtered), `RED CONTROL (the scrub as it stood at the release, on a copy): the suite's file holds ${red ? red.off.held + red.filtered.held : '—'} line(s) — the copy's child ran, its hub recorded the breach and was handed no file (a copy that failed to load is no red): the guard blind; the leg above goes red on it`, red);
}

{ // r10342 (A) / r10355 (lane bl-ci): THE PATTERN's BOUNDARIES, THE ONE HELPER FOR A NAME's END, THE WALK, THE MEMBERS' PRINT — planted
  // from pieces (this file's own text holds no start)
  const SPd = ['sp', 'awn'].join(''), SVd = ['server', 'js'].join('.'), QD = ["'agent", "-browser'"].join(''), QX = ["'agent", "-browser-x'"].join('');
  const OLD = new RegExp(['^\\s*(REAL_AB|realBin|ab|REAL9|REALg|REAL10|rb|abBin|AB_BIN|', QD, '|bin)\\b'].join(''));   // the release's pattern, word for word
  const DTd = "const R = scratchDir('t');\nconst T = path.join(R, 't');\n";
  ok(DRIVER_ARG.test(`${QD}, ['--version']`) && DRIVER_ARG.test(`${QD} )`) && DRIVER_ARG.test('ab, [') && DRIVER_ARG.test('bin)') && !DRIVER_ARG.test(`${QX}, []`) && !DRIVER_ARG.test('ab$, [') && !DRIVER_ARG.test('abc, [') && !DRIVER_ARG.test('binary, ['),
    'the driver\'s pattern: each alternative ends at its own boundary — the quoted name before a comma or the call\'s close, a bare name where no identifier character follows (ab$, abc, binary, a longer quoted name are not the driver)');
  const quoted = `${SPd}(${QD}, ['--version'], { env: driverEnv(process.env, { roots: [R] }) });\n`, quotedOwn = `${DTd}${SPd}(${QD}, ['--version'], { env: driverEnv(process.env, { roots: [R], tmp: T }) });\n`;
  ok(!OLD.test(`${QD}, ['--version']`) && startsNoTemp(quoted).n === 1 && startsNoTemp(quotedOwn).n === 0,
    'RED (planted): a start of the driver by its QUOTED name through the scrub with no temp folder of its own is read and counted (the one with tmp: is not); RED CONTROL: the release\'s pattern reads that start as no start at all');
  ok(reassigned('let a$ = 1;\n++a$;\n', 'a$') && !reassigned('let a$b = 1;\n++a$b;\n', 'a$') && new RegExp(`^x\\$${NAME_END}`).test('x$)') && !new RegExp(`^x\\$${NAME_END}`).test('x$y'),
    'THE ONE HELPER FOR A NAME\'s END: a name ending in «$» is read whole (a write to a$ is seen; a$b is another name) — the release\'s \\b never held after it');
  const nMeasure = FILES.filter((f) => f.startsWith('measure-')).length;
  ok(nMeasure > 0 && FILES.some((f) => f.startsWith('test-')) && FILES.every((f) => /^(?:test|measure)-.*\.mjs$/.test(f)), `THE WALK takes the measure scripts too: ${nMeasure} scripts/measure-*.mjs beside the suites, every one judged by both laws (no row for a hand run: its start is cured)`);
  const mem = startsNoTemp(`${DTd}${SPd}(process.execPath, ['${SVd}'], { env: driverEnv(process.env, { roots: [R], tmp: w.tmp }) });\n`), own = startsNoTemp(`${DTd}${SPd}(process.execPath, ['${SVd}'], { env: driverEnv(process.env, { roots: [R], tmp: T }) });\n`);
  ok(mem.n === 0 && [...new Set(mem.members)].join() === '3 tmp: w.tmp' && own.members.length === 0,
    'THE MEMBERS\' PRINT (r10355, no follow): a start handed a member value (tmp: w.tmp) is taken on its word — counted as its own folder, as the header says — and PRINTED with its line and the member; a start handed a declared folder prints nothing', JSON.stringify({ mem, own }));
}

report();
