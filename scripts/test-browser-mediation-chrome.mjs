#!/usr/bin/env node
// AGENT BROWSER P6 — HARD MEDIATION, THE REAL CHROME (design §6.2 / §6.5 / D6;
// the §10 P6 row's exit: "a second session cannot reach a tab outside its
// target scope through the mediated URL"). Heavy tier: one headless chrome
// (+ the real agent-browser when installed), per-pid scratch paths, free ports.
//
//   ① a REAL headless chrome behind the real proxy, two grants (A holds tab A,
//      B holds tab B), raw CDP clients: through B's url `Target.getTargets`
//      lists only B, `attachToTarget(A)` / `closeTarget(A)` are
//      target_out_of_scope, B navigates its own tab, a takeover turns B's
//      navigate / Input.* / Runtime.evaluate into browser_interrupted while a
//      read still answers, B creates a tab and sees it, `Browser.close` is method_refused,
//      A's page endpoint for B's tab is 403 — and the browser's OWN target
//      list shows A's tab untouched throughout; revoke closes B's tabs and
//      leaves A's;
//   ② the REAL agent-browser (≥ 0.32) as two SESSIONS on that chrome, each
//      through its own mediated url in its own namespace: A opens a page, B
//      opens two; B's `tab list` shows only B's, A's only A's, the browser
//      holds all three; a takeover of B makes B's `open` and `click` fail
//      with the typed `browser_interrupted` INSIDE agent-browser's own JSON
//      (`get title` measured: answered or refused, printed); after the handback B works again.
//   ⑦ THE OWNER'S RULING (2026-09-27, "直接打断所有脚本和agent操作") on the REAL
//      0.38.1 + the REAL chrome through a mediated url: an `eval` running a 5 s
//      busy loop when the takeover lands — the CLI's call is answered
//      browser_interrupted at once and the loop is MEASURED through the raw
//      endpoint (terminated: the page answers at once and the loop's last
//      statement never runs); a `fill` / a `type` caught in flight — measured
//      (a fill's single insertText that already reached Chrome completes, a
//      `type` stops mid-word), the agent told browser_interrupted either way.
//   ③ r1/r2 (takeover): the real binary's own answers the router and the CLI stand
//      on — every `get … cdp-url` spelling run for real (a boolean flag's optional
//      true/false included) with the router held to it, `get attr #e cdp-url`
//      a read; the env twins; the socket root (another SOCKET_DIR = another
//      daemon; through vibespace-browser the answer's root wins, the decoys stay
//      empty). r3: the router's global-flag tables re-MEASURED on the installed
//      binary (scripts/browser-flag-census.mjs) and every measured flag fuzzed
//      between `get` and `cdp-url` (the verifier's `--idle-timeout 5m`
//      included); the CONFIG-FILE twin (a project `agent-browser.json` in the
//      agent's directory never reaches a sanctioned command); the suite's own
//      base env carries no AGENT_BROWSER_* of the shell it runs in. r4: the
//      navigation road — bare, `open chrome://version` + `open file://…/Dev
//      ToolsActivePort` (and a crafted `state load`) print what `get cdp-url`
//      is refused for (the control); through vibespace-browser each is refused
//      locally; the stdin batch (bare plain lines are the binary's own `Invalid
//      JSON input`; through the CLI both forms run). .268 (B-a23c): each refusal is
//      judged by its CODE against the PURE verdict, never stderr's first line — a
//      CLI other than the flag table's version says `[flag_table_drift]` first.
//   ⑪ row B-a64a (主开发 r9163 (1)): the REAL driver after a minute paused past its lease's unread bound (every call refused by
//      groups_unread_bound, no event forwarded) while the person navigates and opens a tab — the same daemon stands, its next
//      snapshot is the page as it is now, one act works
//   ⑥ verify S2 r4 (2026-09-27): the CDP CENSUS (src/cdp-census.js) compared against
//      the launched Chrome's OWN /json/protocol (a newer Chrome's extra methods PRINT
//      and fail until classified), then every class's representative methods against
//      a REAL paused lease with the raw endpoint as the oracle: input / view / page-
//      mutation refused and the page unmoved (the owner's ruling of 2026-09-27: a
//      stale `fenceScripts` callback reading OFF changes nothing), read / session /
//      harmless answering, an unknown method refused by name while paused and
//      forwarded to Chrome's own -32601 after. lane-cdp-154 (2026-09-28): the
//      census reads more than one Chrome — the live one is compared AT its version
//      (a censused Chrome exactly; a newer one fails on every method no row names;
//      an older one — the fleet's Debian chromium 150 — is below the census), every
//      method of THIS Chrome without a row is refused BY NAME on the paused lease
//      whatever the version, and on 154+ the two new reads answer while paused and
//      the two whole-browser setters are method_refused with the agent driving —
//      the mock camera's effect counted from another tab, the RAW endpoint's own
//      mock camera the positive control. Every line names the Chrome it ran on.
//      lane mediation-chrome-155 (2026-10-14): on 155+ the forced spelling /
//      grammar marker (DOM.setTextMarker, a view act) is refused while paused and
//      the marked paragraph's PICTURE is unchanged, the popover-invoker read and
//      the session's own marker release answer; handed back the marker CHANGES the
//      picture (the positive control) with the page's DOM untouched, and the
//      release puts it back byte-identical.
//      lane chrome-156-drift (2026-10-22): on 156+ the new find-in-page (a
//      view act — measured, it scrolls the page to the match and blurs the
//      user's field) is refused while paused and the page neither scrolls nor
//      loses its focused field, the sub-app list answers (a read); handed back
//      the find goes through and the page SCROLLS (the positive control).
//   ⑧ lane engine-plugin (2026-10-25): the REAL keeper over the fixture engine plugin (the real loader's IPC child) whose
//      kernel is the FAKE KERNEL — the real agent-browser launches it as a profile's browser (its arguments + the keeper's
//      mark through AGENT_BROWSER_ARGS), and our own CDP socket on the record's url reads ONE VibeSpace.getVersion answer.
//   ⑧b lane engine-args-string (2026-11-02): ⑧'s world on the OTHER road — a conversation's browser born on the engine
//      (browser.defaultEngine) is launched by the real agent-browser with the keeper's DERIVED config: `args` ONE string (a
//      list was refused whole by the driver on the owner's hub), the kernel runs with one switch per name, the mark once;
//      r2: the program is the keeper's WRAPPER and the engine's switches holding a comma arrive whole.
//   ⑨ lane browser-surfaces (2026-10-25): ⑧'s world + the REAL routes, dialog watch and `vibespace-browser` — a js-dialog
//      SURFACE holding a navigation ends the verb in flight [dialog_open], `surfaces` lists it, `answer <id> accept` is ONE
//      VibeSpace.answerSurface on the watch's own page session, the page continues; the watch's session never hooks Fetch /
//      the chooser (one source).
//   ⑨b lane engine-spi-egress (2026-11-02): ⑨'s world on the fixture engine's EGRESS VARIANT (`egress-allowlist`, no
//      `surfaces`) — the REAL agent-browser launches the fake kernel with the keeper's `--proxy-server` + `<-loopback>`; the
//      kernel fetches each navigation THROUGH it: a listed host loads, an unlisted one is refused with the keeper's words and
//      the verb answer names it [egress_refused], loopback never; the watch takes Chrome's dialog road (no surfaces).
//   ⑩ lane browser-login (2026-10-25): ⑨'s world + a REAL vault + the logins module — the fake kernel (as the program) detects a
//      login form on a navigation, `vibespace-browser login` fills it (the kernel counts 2 filled fields, the entry's origin
//      expected; the agent's answer carries no value), a `--new-user … --generate --submit` signup is saved automatically with
//      `source: vault-minted` and ONE notice, and a submission the page typed itself is saved as `agent-typed`.
// SKIPs with evidence when no chrome / no agent-browser / a launch fails.
// cdp-protocol-under-test — every 'Page.navigate' here is a CDP message judged
// by the proxy against a real chrome, never a navigation of VibeSpace's page.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';   // lane browser-login: ⑩'s fixture passwords, built at run time
import { spawn, execFile, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, freePort, CHROME_STORE, CHROME_QUIET, driverArgs, driverHome, endRootedProcesses } from './scratch.mjs';
import { DRIVER } from './scratch.mjs';   // the ONE sentence a driver-less skip begins with (主开发 r2095)
import { idOf, endId, endChild } from './lib/ends-by-identity.mjs'; // 主开发 r5980: a suite signals a process only by its pid AND its start time
import { tiedUnder, createHeld, holdBrowserRecords, endHeld, holdSocketDaemons, verdict as endVerdict, withoutSession, boundedStop, ownProcesses, ownEnvOf, armSignalEnd, verdictJudged, driverEnv, nameRoad, heldTable , socketPlaces } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r8061 / r8217 / r8222): the run's own facts, ended by identity
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { frontState, becameFront, frontShot } from './cdp-front-shot.mjs';   // a picture is of the page in front (r1125)
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname;
const M = require('../src/browser-mediation.js');
const MED = require('../src/server/cdp-mediator.js');
const { WebSocket } = require('ws');

let pass = 0, fail = 0, skipped = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra ? '\n    ' + String(extra).slice(0, 600) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// r3: the suite's OWN base environment carries no AGENT_BROWSER_* — a VibeSpace session shell (where this
// gate is run from, and where the pre-push hook launches the heavy tier) exports its spawn pairs, including
// AGENT_BROWSER_CONFIG, which REPLACES the binary's config search: every run below read the live instance's
// generated config until this line
// 2.369.198: `agent-browser` resolved the way the PRODUCT resolves it (browser-facts, past the VibeSpace shim) and its
// directory put FIRST on this suite's PATH — every bare `agent-browser` below stands for the CLI itself. The push shell's
// PATH has data/bin first, where the name is the shim (exit 2): four legs skipped on every post-push heavy run.
{
  const real = (() => { try { return require('../src/browser-facts.js').binaryResolver('agent-browser', process.env)(); } catch { return null; } })();
  if (real) { process.env.PATH = `${path.dirname(real)}:${process.env.PATH || ''}`; console.log(`agent-browser: ${real} (its directory first on this suite's PATH)`); }
}
// B-1279 (主开发 r8061): the daemons' socket root is the run's OWN short runtime folder (never the machine's XDG_RUNTIME_DIR, where
// every run's namespaces were made before): each daemon's socket folder then lies under a folder of this run, and the driver's own
// answer about it (session info) is tied by that path — the end opens no process's environment
const XDG0 = scratch('mcx'); fs.mkdirSync(XDG0, { recursive: true, mode: 0o700 });
const FACTS = require('../src/browser-facts.js');   // B-1279: the module's own reference (each leg's `Ff` is block-scoped)
const ROOT = scratch('browser-mediation-chrome');
/** B-1279 (主开発 r8537 F3): a keeper's stop with the suite's own bound (30 s), said when it runs out or fails; `must` keeps a leg's
 *  own red (a late or failed stop throws into the leg, as an unbounded throwing stop did) */
async function stopBounded(k, id, opts, { must = false } = {}) {
  ROAD.ran();
  const sb = await boundedStop(opts ? k.stop(id, opts) : k.stop(id), `the keeper's stop of ${id}`);
  if (must && !sb.ok) throw new Error(`the keeper's stop of ${id} ${sb.late ? 'did not answer within the suite\'s bound' : 'failed: ' + sb.error}`);
  return sb;
}
function cliTmpOf(root) { const d = path.join(root, 'cli-tmp'); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); return d; } // B-2241 (主开发 r5680): the shipped CLI's TMPDIR is this suite's own, so its run directory <TMPDIR>/vibespace-browser-cwd-<uid> is never the machine-shared /tmp one
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const CLI_TMP = cliTmpOf(ROOT);   // 主开发 r10213 (b): the suite's CLI temp folder (B-2241), declared ONCE — BASE_ENV hands it to its scrub, each version probe names it at its start
const BASE_ENV = { ...driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_'))), { roots: [ROOT], tmp: CLI_TMP }), XDG_RUNTIME_DIR: XDG0 };   // B-1279 (主开发 r8537 F4): never the session's bus, displays or temp folder; the runtime folder the run's own   // 主开发 r9710: ONE folder — the root cleared first, then the scrub handed the temp folder that stays (its cli-tmp, B-2241)
const HOME = path.join(ROOT, 'home'); fs.mkdirSync(HOME, { recursive: true });
// 主开发 r10222 / r10228 (B-1279): EACH START's ENV BYTE FOR BYTE — a start's env with its temp folder NAMED at the start (r10130's form)
// against the same env as it was, COMPARED AT EVERY START (r10228): silent when equal, red with the kind and the call when not; the
// names printed once a kind (no value); the starts compared, a kind, counted in one closing line
const envSaid = new Map(), envUnequal = [];
const envUnequalWords = (kind, call, k, before, after) => (JSON.stringify(before) === JSON.stringify(after) ? '' : `r10228: the ${kind}'s env at its start ${k} (${call}) is NOT byte for byte what it was (every name, every value, their order)`);
const envNamesLeg = (kind, call, before, after) => { const n = (e) => Object.keys(e || {}).join(' '), k = (envSaid.get(kind) || 0) + 1; envSaid.set(kind, k);
  if (k === 1) { console.log(`  · r10222 the ${kind}'s env, names BEFORE: ${n(before)}`); console.log(`  · r10222 the ${kind}'s env, names AFTER:  ${n(after)}`); }
  const red = envUnequalWords(kind, call, k, before, after); if (red) { envUnequal.push(`${kind}: ${call}`); ok(false, red, { before: n(before), after: n(after) }); } };
const probeEnvLeg = (call) => envNamesLeg('version probe', call, driverEnv(BASE_ENV, { roots: [ROOT], home: path.join(ROOT, 'probe-home') }), driverEnv(BASE_ENV, { roots: [ROOT], tmp: CLI_TMP, home: path.join(ROOT, 'probe-home') }));   // 主开发 r10228: compared at EACH probe
// 主开发 r10233 (i): THE DRIVER ASK (driverDaemonsUnder) names CLI_TMP at its start. Where its roots hold the suite's root the scrub kept
// that folder already: byte for byte. Where they hand only a world's root the scrub dropped it — the ask ran with NO temp folder of the
// run's own, the machine's shared one — and its env GAINS exactly one name, TMPDIR, at its end: said by name, never «equal»
const envGained = new Set();
const envGainWords = (kind, call, k, before, after, name, value) => (!Object.prototype.hasOwnProperty.call(before, name) && JSON.stringify(after) === JSON.stringify({ ...before, [name]: value }) ? '' : `r10233: the ${kind}'s env at its start ${k} (${call}) is NOT its env as it was with exactly one name gained (${name}, at its end)`);
const askEnvLeg = (call, roots, before, after) => {
  if (roots.some((r) => CLI_TMP === r || CLI_TMP.startsWith(r + '/'))) return envNamesLeg('driver ask', call, before, after);
  const kind = "driver ask (a world's root only)", n = (e) => Object.keys(e || {}).join(' '), k = (envSaid.get(kind) || 0) + 1; envSaid.set(kind, k); envGained.add(kind);
  if (k === 1) { console.log(`  · r10233 the ${kind}'s env, names BEFORE: ${n(before)}`); console.log(`  · r10233 the ${kind}'s env, names AFTER:  ${n(after)} — ONE NAME GAINED: TMPDIR`); }
  const red = envGainWords(kind, call, k, before, after, 'TMPDIR', CLI_TMP); if (red) { envUnequal.push(`${kind}: ${call}`); ok(false, red, { before: n(before), after: n(after) }); } };
// r4 (takeover finding 2): vibespace-browser reads the ACCOUNT's home off its passwd entry, never $HOME — a
// run whose scratch HOME stands in for the account's injects the passwd answer with a preload (the path baked
// in, read from no environment); the CLI never sees the developer's real home
const cliUnder = (home) => { const f = path.join(ROOT, `passwd-${path.basename(home)}.cjs`); fs.writeFileSync(f, `const os = require('os'); const real = os.userInfo; os.userInfo = (o) => ({ ...real(o), homedir: ${JSON.stringify(home)} });\n`); return ['--require', f, path.join(REPO, 'data/bin/vibespace-browser')]; };
const SOCK3 = scratch('mc3'); // r3 ③: a short socket root for the config legs' daemons (removed in cleanup)
const NS_PREFIX = `vs-mediation-${process.pid}-`;
const procs = new Set();
// B-1279 (主开发 r8217 / r8222): EVERY KIND this suite starts, by a fact the run holds — never a listing of the machine's processes.
// ONE held set for the run (its verdict) and one per world (each in-process keeper's own scratch root): every world's keeper
// records (its data/browser-profiles.json — the driver's daemon with its group, the browser it recorded, their children: the product's own stop leaves no crash handler
//  — lane bl-vault's row one, 主开发 r8502 (a child read while the browser lives is the net)), the driver daemons the driver names under the run's own socket folders,
// the suite's own Chromes (the shared one and the person's) by their handles with their children. The records are read EVERY
// SECOND while the run lives, again before each keeper stop of the legs; each world's end ends its own set by identity (never
// another world's — the run's shared Chrome lives on), the run's end ends what the run holds, then the shared narrowed end over
// every root of this run; the suite's own verdict line counts what still stands (r8222 (3)).
const sayOnceSet = new Set();
const sayOnce = (m) => { if (!sayOnceSet.has(m)) { sayOnceSet.add(m); console.error(`  ${m}`); } };
const sayErr = (e) => sayOnce(`keeper-record-ends: ${e && e.message}`);
const runHeld = createHeld({ say: sayOnce });
const ROAD = nameRoad(runHeld, "each world's keeper stop of every profile (stopBounded) and the driver's own closes, before the world's end");   // B-1279 (主开发 r8789): the product road that ends every browser this run starts, named before any starts
const WORLD_ROOTS = [];   // each world's own scratch root, as its leg makes it
const worldSets = new Map();
const worldSet = (KR) => { if (!worldSets.has(KR)) worldSets.set(KR, createHeld({ say: sayOnce })); return worldSets.get(KR); };
const holdKid = (c, kind) => { const id = c && Number(c.pid) > 1 && c.exitCode === null && c.signalCode === null ? idOf(c.pid) : null; if (id) { runHeld.add(id, kind, 'its handle'); runHeld.addTree(id, kind, 'its handle'); } };
const joinRun = (h) => { for (const id of h.ids.values()) runHeld.add(id, id.kind, id.from, { group: id.group }); };
/** a world's keeper records, held into the world's set (and the run's) while what they name lives */
function holdWorld(KR) {
  if (!fs.existsSync(KR)) return;
  const h = worldSet(KR);
  let dirs = []; try { dirs = fs.readdirSync(KR, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => path.join(KR, e.name)).filter((d) => fs.existsSync(path.join(d, 'browser-profiles.json'))); } catch { }
  try { if (dirs.length) holdBrowserRecords(h, KR, dirs); } catch (e) { sayErr(e); }
  joinRun(h);
}
const holdNow = () => { for (const p of procs) holdKid(p, 'the suite\'s own Chrome'); for (const KR of [ROOT, ...WORLD_ROOTS]) holdWorld(KR); };
const holdTick = setInterval(() => { try { holdNow(); } catch { /* the next tick reads again */ } }, 1000); holdTick.unref();
/** the daemons this run's driver ran, named by the DRIVER over the socket folders this run owns, held with their trees while they
 *  live (a leg's own close ends the browser a daemon launched: its children are read first) */
// B-1279 (主开发 r8537 F5): every world's own root too — a world's attached sessions are named at the run's end and on a signal,
// not only in that world's finally
function holdDrivers() { try { for (const id of driverDaemonsUnder([XDG0, SOCK3, ROOT, ...WORLD_ROOTS].filter((x) => fs.existsSync(x)))) { runHeld.add(id, 'driver daemon (asked)', 'its socket folder under the run', { group: true }); runHeld.addTree(id, 'driver daemon (asked)', 'its socket folder under the run'); } } catch (e) { sayErr(e); } }
/** A leg's own end of the daemons THIS run's driver ran — B-1279 (主开发 r8061 / r8222): named by the DRIVER's own word over the
 *  socket folders this run owns (driverDaemonsUnder), held with their trees while they live, then ended by identity with their
 *  groups (joined to the run's verdict) — never a listing that opens every process's environment. */
function reapDaemons() {
  const h = createHeld({ say: sayOnce });
  try { for (const id of driverDaemonsUnder([XDG0, SOCK3, ROOT])) { h.add(id, 'driver daemon (asked)', 'its socket folder under the run', { group: true }); h.addTree(id, 'driver daemon (asked)', 'its socket folder under the run'); } } catch (e) { sayErr(e); }
  joinRun(h);
  try { endHeld(h); } catch (e) { console.error(`  the leg's held end: ${e && e.message}`); }
}
const ME0 = idOf(process.pid);
/** still THAT process: the same start, and not a zombie */
function stillThat(id) {
  const now = id && idOf(id.pid);
  if (!now || String(now.starttime) !== String(id.starttime)) return false;
  try { const st = fs.readFileSync(`/proc/${id.pid}/stat`, 'latin1'); return st.slice(st.lastIndexOf(')') + 2).split(' ')[0] !== 'Z'; } catch { return false; }
}
/** the identity of the daemon a `session info` answer names — only when its socket folder lies under one of `roots` by path segments
 *  through no link, and its start is no earlier than this run's own; else null */
function ownDaemon(d, roots) {
  if (!d || !d.active || !Number.isInteger(d.pid) || d.pid <= 1) return null;
  const sd = String(d.socketDir || '');
  if (!sd || !roots.some((r) => tiedUnder(sd, r))) return null;
  const id = idOf(d.pid);
  return id && ME0 && Number(id.starttime) >= Number(ME0.starttime) ? id : null;
}
/** B-1279 (主开发 r8061): the driver daemons standing under `roots` (folders of this run), by the DRIVER's own word. Every socket root
 *  under them (a folder holding `namespaces/`, found by listing this run's own folders, bounded, through no link) is read: each
 *  namespace in it and each name its files carry (`<session>.sock` and its siblings; the namespace's own name too) is asked with
 *  `session info --json` under that root (launch-free: the one call that never starts or restarts a daemon, src/browser-verbs.js).
 *  An answer counts only when its socket folder lies under `roots` and its pid's start is no earlier than this run's own. → ids */
let ASK_MS = 15000;   // B-1279 (主开发 r8677): one driver ask's bound — 15 s in the legs, 3 s once the run's end begins
function driverDaemonsUnder(roots, env = BASE_ENV) {
  let bin = null; try { bin = FACTS.binaryResolver('agent-browser', env)(); } catch { }
  if (!bin) return [];
  const nsDirs = [];
  const find = (d, n) => { let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of es) { if (!e.isDirectory()) continue; const q = path.join(d, e.name); if (e.name === 'namespaces') nsDirs.push(q); else if (n > 0) find(q, n - 1); } };
  for (const r of roots) find(r, 4);
  const ids = [];
  for (const nd of nsDirs) {
    let nss = []; try { nss = fs.readdirSync(nd); } catch { }
    for (const ns of nss) {
      const names = new Set([ns]);
      for (const d of [path.join(nd, ns, 'run'), path.join(nd, ns)]) { let fsn = []; try { fsn = fs.readdirSync(d); } catch { } for (const f of fsn) { const b = f.replace(/\.[^.]*$/, ''); if (b) names.add(b); } }
      for (const sn of names) {
        const e = { ...env, HOME, AGENT_BROWSER_SOCKET_DIR: path.dirname(nd), AGENT_BROWSER_NAMESPACE: ns, AGENT_BROWSER_SESSION: sn, AGENT_BROWSER_JSON: '1' };
        askEnvLeg(`session ${sn} in ${ns}`, roots, driverEnv(e, { roots }), driverEnv(e, { roots, tmp: CLI_TMP }));   // 主开发 r10233 (i): compared at EACH ask
        let out = ''; try { out = execFileSync(bin, ['session', 'info', '--json'], { env: driverEnv(e, { roots, tmp: CLI_TMP }), encoding: 'utf8', timeout: ASK_MS, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (x) { out = String((x && x.stdout) || ''); }
        let a = null; try { const j = JSON.parse(String(out).trim().split('\n').pop()); a = j && j.data && typeof j.data === 'object' ? j.data : null; } catch { }
        const id = ownDaemon(a, roots); if (id && !ids.some((x) => x.pid === id.pid)) ids.push(id);
      }
    }
  }
  return ids;
}
/** the identities a keeper RECORDED (each daemon, and the browser it launched), read off the keeper's own record */
function recordedIds(kk) {
  const out = []; let bs = {}; try { bs = (kk && kk._reg && kk._reg().browsers) || {}; } catch { }
  for (const r of Object.values(bs)) for (const x of [r, r && r.browser]) if (x && Number.isInteger(x.pid) && x.pid > 1 && x.starttime != null) out.push({ pid: x.pid, starttime: String(x.starttime) });
  return out;
}
/** B-1279: what of a world is STILL STANDING, by facts the run holds — each identity its keeper recorded (`pre`, read before its
 *  stop) still that process; each driver daemon the driver names under the world's folder; what the shared narrowed end shows under
 *  it (its lineage, the session keeper, the device daemon's shape: listed, not signalled). → pids */
function standingIn(KR, pre = []) {
  const out = new Set();
  for (const id of pre) if (stillThat(id)) out.add(id.pid);
  for (const id of driverDaemonsUnder([KR])) if (stillThat(id)) out.add(id.pid);
  let rooted = []; try { rooted = endRootedProcesses(KR, { signal: 0 }); } catch { }
  for (const pid of rooted) out.add(pid);
  return [...out];
}
/** B-1279: a world's end — its keeper's own records (keeper-record-ends), the driver daemons the driver names under its folder,
 *  then the shared narrowed end over it */
function endWorld(KR) {
  holdWorld(KR);
  const h = worldSet(KR);
  for (const id of driverDaemonsUnder([KR])) { h.add(id, 'driver daemon (asked)', 'its socket folder under the world', { group: true }); h.addTree(id, 'driver daemon (asked)', 'its socket folder under the world'); }
  joinRun(h);
  try { endHeld(h); } catch (e) { console.error(`  the world's held end: ${e && e.message}`); }   // SIGTERM with each one's group, a grace on the road, SIGKILL — each only while still that process
  try { endRootedProcesses(KR); } catch { }
}
/** Chrome is spawned in its OWN process group and killed as a group: a
 *  SIGKILLed browser process leaves its network utility child alive for a
 *  moment, and that child re-creates `Network Persistent State` under the
 *  user-data-dir AFTER the rm (measured: four scratch dirs left behind). So:
 *  kill the group, wait synchronously (cleanup runs on 'exit'), then remove
 *  with retries. */
const sleepSync = (ms) => { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); } catch { /* none */ } };
let endDone = null;
function endAll() {
  clearInterval(holdTick);
  try { holdNow(); } catch { /* best effort */ }
  // the daemons this run's driver ran, by the DRIVER's own word over the socket folders this run owns — held with their trees
  try { holdSocketDaemons(runHeld, { bin: FACTS.binaryResolver('agent-browser', BASE_ENV)(), env: BASE_ENV, roots: [XDG0, SOCK3, ROOT, ...WORLD_ROOTS].filter((r) => r && fs.existsSync(r)) }); } catch (e) { console.error(`  the end's ask by socket: ${e && e.message}`); }   // B-1279 (主开发 r8679 / r8693): the end asks the driver only where a daemon's own socket stands, before it ends what it holds
  let ended = { signalled: [], hard: [] };
  try { ended = endHeld(runHeld); } catch (e) { console.error(`  the held end: ${e && e.message}`); }
  for (const p of procs) endChild(p, 'SIGKILL', { group: true }); // its own spawns, by the handle
  for (const r of [ROOT, XDG0, SOCK3, ...WORLD_ROOTS].filter((x) => fs.existsSync(x))) { try { endRootedProcesses(r); } catch (e) { console.error(`  the shared end: ${e && e.message}`); } }
  return { ended, v: endVerdict(runHeld) };
}
function cleanup() {
  if (!endDone) endDone = endAll();
  try { fs.rmSync(SOCK3, { recursive: true, force: true }); } catch { /* next run */ }
  try { fs.rmSync(XDG0, { recursive: true, force: true }); } catch { /* next run */ }
  for (let i = 0; i < 5; i++) { sleepSync(i ? 250 : 400); try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* retry */ } if (!fs.existsSync(ROOT)) break; }
  if (fs.existsSync(ROOT)) console.error(`  ! scratch ${ROOT} could not be removed`);
}
process.on('exit', cleanup);
armSignalEnd(() => { cleanup(); return endDone; });   // B-1279 (主开发 r8537): the signals run the same end under the shared road and print its verdict

const B_isLoop = (u) => /^wss?:\/\/127\.0\.0\.1:\d+\//.test(String(u || '')); // lane engine-plugin ⑧
const getJson = (url) => new Promise((res) => http.get(url, (r) => { let b = ''; r.on('data', (c) => b += c); r.on('end', () => { let j = null; try { j = JSON.parse(b); } catch { j = null; } res({ status: r.statusCode, json: j, raw: b }); }); }).on('error', (e) => res({ status: 0, error: e.message })));
function cdpClient(url) {
  const ws = new WebSocket(url); let id = 0; const waits = new Map(); const events = [];
  ws.on('message', (d) => { const m = JSON.parse(String(d)); if (m.id != null && waits.has(m.id)) { waits.get(m.id)(m); waits.delete(m.id); } else if (m.id == null) events.push(m); });
  const call = (method, params = {}, sessionId) => new Promise((res) => { const i = ++id; waits.set(i, res); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });
  const closed = new Promise((r) => ws.on('close', (c, reason) => r({ code: c, reason: String(reason) })));
  return { ws, call, events, closed, open: new Promise((r, j) => { ws.once('open', r); ws.once('error', j); }) };
}
const upgradeStatus = (url) => new Promise((res) => { const w = new WebSocket(url); w.on('unexpected-response', (_, r) => { res(r.statusCode); w.terminate(); }); w.on('open', () => { res('open'); w.close(); }); w.on('error', (e) => res('err ' + e.message)); });

// `--chrome <binary>` (lane-cdp-154): run ① / ⑥ against ANOTHER Chrome — an older or newer one than the census — to see
// the version rules on a real browser (e.g. an extracted older .deb); the default is the installed one
const chromeArg = (() => { const i = process.argv.indexOf('--chrome'); return i > 0 ? process.argv[i + 1] : null; })();
const CHROME = chromeArg || [process.env.VS_CHROME, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => p && fs.existsSync(p));   // (lane chrome-157: VS_CHROME — a Chrome for Testing build the runner has — as the pairing-ui harness reads it)
const CHROME_HOME = path.join(ROOT, 'chrome-home'); fs.mkdirSync(path.join(CHROME_HOME, 'Downloads'), { recursive: true });
if (!CHROME || !fs.existsSync(CHROME)) { console.error('SKIPPED: no chrome/chromium on this box'); cleanup(); process.exit(2); }
let AB = null;
{
  let abSkipWhy = 'no agent-browser on PATH';
  try {
    const v = execFileSync('agent-browser', ['--version'], { encoding: 'utf8', timeout: 8000, env: { ...BASE_ENV, HOME } }).trim();
    const m = /(\d+)\.(\d+)\.(\d+)/.exec(v);
    if (m && (Number(m[1]) > 0 || Number(m[2]) >= 32)) AB = v;
    else abSkipWhy = `agent-browser ${v} is below the 0.32 floor`;
  } catch (e) {
    abSkipWhy = `no agent-browser on PATH (${String(e.message).slice(0, 80)})`;
  }
  if (!AB) { console.error(`SKIPPED: ${abSkipWhy}`); cleanup(); process.exit(2); }
}
async function launchChrome() {
  const port = await freePort();
  const dir = path.join(ROOT, 'chrome'); fs.mkdirSync(dir, { recursive: true });
  const c = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${port}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${dir}`, '--window-size=1024,768', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], detached: true, env: driverEnv(process.env, { roots: [ROOT], tmp: CHROME_HOME, home: CHROME_HOME, runnerNames: false }) });   // (lane chrome-157: a scratch HOME — the person's download place is ITS Downloads, never the runner's)
  procs.add(c);
  let err = ''; c.stderr.on('data', (d) => { if (err.length < 4000) err += d; });
  let ver = null;
  for (let i = 0; i < 150 && !ver; i++) { const r = await getJson(`http://127.0.0.1:${port}/json/version`); if (r.status === 200 && r.json && r.json.webSocketDebuggerUrl) ver = r.json; else await sleep(100); }
  return { chrome: c, port, ver, err };
}

// ═══ ① raw CDP through two grants on a real chrome ═══════════════════════════
console.log('— ① a real headless chrome behind the proxy: B cannot reach A\'s tab through its url');
let world = null;
if (!CHROME) skip('no chrome/chromium on this box — the real-chrome legs need one');
else {
  world = await launchChrome();
  if (!world.ver) { skip(`chrome did not answer /json/version here: ${world.err.slice(0, 300)}`); world = null; }
}
let med = null, gA = null, gB = null, raw = null, A = null, Bt = null;
const paused = { a: false, b: false };
if (world) {
  const { ver } = world;
  console.log(`  (chrome: ${ver.Browser})`);
  raw = cdpClient(ver.webSocketDebuggerUrl); await raw.open;
  A = (await raw.call('Target.createTarget', { url: 'data:text/html,<title>alpha</title>' })).result.targetId;
  Bt = (await raw.call('Target.createTarget', { url: 'data:text/html,<title>bravo</title>' })).result.targetId;
  const logs = [];
  med = MED.create({ log: { log: (s) => logs.push(String(s)), warn: (s) => logs.push('W ' + String(s)) } });
  gA = await med.grantFor({ profileId: 'bp-0000000a', browserKey: 'bk-0000000a', upstream: ver.webSocketDebuggerUrl, targetIds: [A], paused: () => paused.a });
  gB = await med.grantFor({ profileId: 'bp-0000000a', browserKey: 'bk-0000000b', upstream: ver.webSocketDebuggerUrl, targetIds: [Bt], paused: () => paused.b });
  ok(gA.url !== gB.url && !logs.some((l) => l.includes(gA.token) || l.includes(gB.token) || l.includes(String(world.port))), 'two leases, two urls; no log line carries a token or the raw port');
  const v = await getJson(gB.httpBase + '/json/version');
  ok(v.status === 200 && v.json.Browser === ver.Browser && v.json.webSocketDebuggerUrl === gB.url && !v.raw.includes(`:${world.port}/`), '/json/version through B\'s url names the real browser and B\'s endpoint, never the raw one');
  const l = await getJson(gB.httpBase + '/json/list');
  ok(l.status === 200 && gateOf(Array.isArray(l.json)) && l.json.length === 1 && l.json[0].id === Bt && l.json[0].webSocketDebuggerUrl === gB.url.replace('/devtools/browser', '/devtools/page/' + Bt), '/json/list through B\'s url: only B\'s tab, its endpoint re-pointed', l.raw);
  const cB = cdpClient(gB.url); await cB.open;
  const seen = (await cB.call('Target.getTargets')).result.targetInfos.map((t) => t.targetId);
  ok(seen.join() === Bt, `B's Target.getTargets lists only B's tab (chrome itself holds ${(await raw.call('Target.getTargets')).result.targetInfos.filter((t) => t.type === 'page').length} pages)`);
  ok(M.refusalCodeOf(await cB.call('Target.attachToTarget', { targetId: A, flatten: true })) === 'target_out_of_scope' && M.refusalCodeOf(await cB.call('Target.closeTarget', { targetId: A })) === 'target_out_of_scope' && M.refusalCodeOf(await cB.call('Target.activateTarget', { targetId: A })) === 'target_out_of_scope', 'B cannot attach / close / activate A\'s tab: target_out_of_scope');
  const att = await cB.call('Target.attachToTarget', { targetId: Bt, flatten: true });
  const sid = att.result && att.result.sessionId;
  ok(!!sid, 'B attaches its own tab');
  const nav = await cB.call('Page.navigate', { url: 'data:text/html,<title>bravo-2</title>' }, sid);
  ok(!!(nav.result && nav.result.frameId), 'B navigates its own tab');
  await sleep(150);
  ok((await cB.call('Runtime.evaluate', { expression: 'document.title' }, sid)).result.result.value === 'bravo-2', '…and reads the new title');
  paused.b = true;
  ok(M.refusalCodeOf(await cB.call('Page.navigate', { url: 'data:text/html,<title>x</title>' }, sid)) === 'browser_interrupted' && M.refusalCodeOf(await cB.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5 }, sid)) === 'browser_interrupted' && M.refusalCodeOf(await cB.call('Input.insertText', { text: 'x' }, sid)) === 'browser_interrupted' && M.refusalCodeOf(await cB.call('Runtime.evaluate', { expression: 'document.title = "x"' }, sid)) === 'browser_interrupted', 'while the user holds B: navigate, Input.* and script evaluation are browser_interrupted');
  ok((await raw.call('Target.getTargets')).result.targetInfos.find((t) => t.targetId === Bt).title === 'bravo-2', '…and the page did not move (the browser\'s own title, read through the raw endpoint)');
  paused.b = false;
  ok((await cB.call('Target.setDiscoverTargets', { discover: true })).result !== undefined && !cB.events.some((e) => e.method === 'Target.targetCreated' && e.params.targetInfo.targetId === A), 'B turns discovery on and the burst of announcements never names A\'s tab');
  const created = await cB.call('Target.createTarget', { url: 'data:text/html,<title>bravo-new</title>' });
  const C = created.result && created.result.targetId;
  ok(!!C && verdictOf(cB.events.some((e) => e.method === 'Target.targetCreated' && e.params.targetInfo.targetId === C)), 'B creates a tab and sees its targetCreated (replayed — Chrome announced it before the reply)');
  ok((await cB.call('Target.getTargets')).result.targetInfos.map((t) => t.targetId).sort().join() === [Bt, C].sort().join(), 'B now sees exactly its two tabs');
  ok(M.refusalCodeOf(await cB.call('Browser.close')) === 'method_refused', 'Browser.close through B\'s url is method_refused (the browser lives)');
  ok((await upgradeStatus(gA.url.replace('/devtools/browser', '/devtools/page/' + Bt))) === 403 && (await upgradeStatus(gA.url.replace('/devtools/browser', '/devtools/page/' + A))) === 'open', 'A\'s page endpoint for B\'s tab is 403; for its own it opens');
  const cA = cdpClient(gA.url); await cA.open;
  ok(M.refusalCodeOf(await cA.call('Target.closeTarget', { targetId: Bt })) === 'target_out_of_scope' && M.refusalCodeOf(await cA.call('Target.closeTarget', { targetId: C })) === 'target_out_of_scope', 'A cannot close B\'s tabs either (symmetry)');
  const rawPages = (await raw.call('Target.getTargets')).result.targetInfos.filter((t) => t.type === 'page');
  ok(rawPages.find((t) => t.targetId === A).title === 'alpha' && rawPages.find((t) => t.targetId === Bt).title === 'bravo-2' && verdictOf(rawPages.some((t) => t.targetId === C)), 'the browser\'s own list: A untouched (alpha), B moved by B only, B\'s new tab present');
  const rv = med.revoke({ profileId: 'bp-0000000a', browserKey: 'bk-0000000b' });
  const c2 = await cB.closed;
  const closing = await rv.closing;
  await sleep(200);
  const after = (await raw.call('Target.getTargets')).result.targetInfos.filter((t) => t.type === 'page').map((t) => t.targetId);
  ok(c2.code === 1008 && closing.closed === 2 && !after.includes(Bt) && !after.includes(C) && verdictOf(after.includes(A)), 'revoking B closes its connection 1008 and its TWO tabs in the browser; A\'s tab stays');
  cA.ws.close();
}

// ═══ ⑥ verify S2 r4 (2026-09-27): THE CENSUS vs the launched Chrome's OWN protocol + the classes' effects on a real paused lease ═══
console.log('— ⑥ verify r4: the CDP census against this Chrome\'s /json/protocol (extras print and fail); input / view / page-mutation / read / session / harmless / unknown against a REAL paused lease — the fence\'s effect seen through the raw endpoint; the switch');
if (!world) skip('⑥ needs the real chrome');
else {
  const C = M.CENSUS;
  const proto = await getJson(`http://127.0.0.1:${world.port}/json/protocol`);
  ok(proto.status === 200 && gateOf(proto.json) && gateOf(Array.isArray(proto.json.domains)) && proto.json.domains.length > 40, '⑥ the launched Chrome answers GET /json/protocol (its own method list)');
  const cv = (/Chrome\/(\d+\.\d+\.\d+\.\d+)/.exec(world.ver.Browser) || [])[1] || '?';
  // lane-cdp-154 (2026-09-28): the census reads more than one Chrome (CENSUS_CHROMES) — compared AT the live version:
  // a censused Chrome must match exactly; a newer (or unknown) one fails on every method no row names (PRINTED, so a
  // lane can class them); an older one (the fleet's Debian chromium 150) is below the census — its extras are not
  // classed, and the rule every version shares is proved live below: each is refused BY NAME on the paused lease
  const cmp = C.compare(proto.json, { chrome: cv });
  const rel = cmp.relation;
  console.log(`  (census ${C.CENSUS_CHROMES.join(' + ')} vs live Chrome ${cv} [${rel}]: ${cmp.listed} methods listed, ${cmp.rows} rows — ${cmp.unclassified.length} unclassified, ${cmp.stale.length} stale, ${cmp.misdated.length} misdated)`);
  if (cmp.unclassified.length) console.error(`  UNCLASSIFIED — Chrome ${cv} lists methods the census has no row for (each is refused BY NAME while the user drives${rel === 'older' ? '; this Chrome is OLDER than the census' : ' until it gets a row in src/cdp-census.js; re-run scripts/cdp-protocol-fetch.mjs for the fixture'}):\n    ` + cmp.unclassified.join('\n    '));
  if (cmp.stale.length || cmp.misdated.length) console.log(`  (stale — rows Chrome ${cv} lacks${rel === 'censused' ? '' : ' (not a censused Chrome — informational)'}: ` + cmp.stale.slice(0, 10).join(', ') + (cmp.stale.length > 10 ? ` … +${cmp.stale.length - 10}` : '') + (cmp.misdated.length ? ` · misdated: ${cmp.misdated.join(', ')}` : '') + ')');
  if (rel === 'censused') ok(verdictOf(cmp.sameSet), `⑥ Chrome ${cv} is a censused Chrome: the table names exactly its methods (${cmp.listed} = ${cmp.rows}; ${cmp.unclassified.length} unclassified, ${cmp.stale.length} stale, ${cmp.misdated.length} misdated)`);
  else if (rel === 'older') ok(true, `⑥ Chrome ${cv} is OLDER than the census (first censused ${C.CENSUS_CHROMES[0]}): ${cmp.unclassified.length} of its methods have no row — not classed here, each refused BY NAME on the paused lease below`);
  else ok(cmp.unclassified.length === 0, `⑥ Chrome ${cv} (${rel} — censused: ${C.CENSUS_CHROMES.join(' + ')}): every method it lists has a census row — ${cmp.unclassified.length} unclassified (PRINTED above; they fail here until classified)`);
  // the fence's OBSERVABLE effect: A's tab under A's grant; the ORACLE is the raw endpoint (never the lease's own fence). The retired r4 switch:
  // a stale caller still hands a `fenceScripts` callback reading OFF — the grant ignores it (the owner's ruling, 2026-09-27)
  const fence6 = { on: false };
  const g6 = await med.grantFor({ profileId: 'bp-0000000a', browserKey: 'bk-0000000a', upstream: world.ver.webSocketDebuggerUrl, paused: () => paused.a, fenceScripts: () => fence6.on });
  const c6 = cdpClient(g6.url); await c6.open;
  const s6 = (await c6.call('Target.attachToTarget', { targetId: A, flatten: true })).result.sessionId;
  const rs = (await raw.call('Target.attachToTarget', { targetId: A, flatten: true })).result.sessionId;
  // A PICTURE IS OF THE PAGE IN FRONT (主开发 r1125; test-ci-gate §2o): tab A was created first, then tab B (Bt) in the same window, so
  // A sits BEHIND Bt there (B's «bravo-new» opened after). Each of ⑥'s pictures of A goes through frontShot: A activated by the
  // browser's own door (the raw endpoint — never the lease under test), the capture bounded, one retry said, Bt in front again after
  const FS6 = frontState(); becameFront(FS6, Bt, () => raw.call('Target.activateTarget', { targetId: Bt }));
  const frontA = () => raw.call('Target.activateTarget', { targetId: A });
  const oracle = async (expr) => { const r = await raw.call('Runtime.evaluate', { expression: expr, returnByValue: true }, rs); return r.result && r.result.result ? r.result.result.value : undefined; };
  const codeOf = (r) => M.refusalCodeOf(r);
  await c6.call('Page.navigate', { url: 'data:text/html,<title>census</title><input id=i autofocus><p id=mk style="font:24px sans-serif">speling here</p><div id=pop popover>pop</div><button id=pb popovertarget=pop>open</button><div style="height:3000px"></div><p id=fd>findme156</p><script>window.k=0;addEventListener("keydown",()=>{window.k++});</script>' }, s6);
  await sleep(400);
  const KEY = { type: 'keyDown', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, text: 'a' };
  ok((await c6.call('Input.dispatchKeyEvent', KEY, s6)).result !== undefined && (await oracle('window.k')) === 1, '⑥ not paused: the agent\'s Input.dispatchKeyEvent reaches the page (the oracle counts 1 keydown)');
  const w0 = await oracle('innerWidth');
  paused.a = true;
  // input
  const ki = await c6.call('Input.dispatchKeyEvent', KEY, s6);
  ok(codeOf(ki) === 'browser_interrupted' && (await oracle('window.k')) === 1, '⑥ PAUSED · input: Input.dispatchKeyEvent is browser_interrupted and the page saw no keydown (still 1)');
  // view (the P6 family + a row the old list never had)
  ok(codeOf(await c6.call('Page.navigate', { url: 'data:text/html,<title>moved</title>' }, s6)) === 'browser_interrupted' && (await oracle('document.title')) === 'census', '⑥ PAUSED · view: Page.navigate is browser_interrupted and the page did not move (title still "census")');
  const dm = await c6.call('Emulation.setDeviceMetricsOverride', { width: 300, height: 200, deviceScaleFactor: 1, mobile: false }, s6);
  ok(codeOf(dm) === 'browser_interrupted' && (await oracle('innerWidth')) === w0, `⑥ PAUSED · view: Emulation.setDeviceMetricsOverride (a row the hand-written list never had) is browser_interrupted and the viewport stayed ${w0} px wide`);
  const before6 = (await raw.call('Target.getTargets')).result.targetInfos.filter((t) => t.type === 'page').length;
  ok(codeOf(await c6.call('Target.createTarget', { url: 'about:blank' })) === 'browser_interrupted' && (await raw.call('Target.getTargets')).result.targetInfos.filter((t) => t.type === 'page').length === before6, '⑥ PAUSED · view: Target.createTarget is browser_interrupted and the browser holds the same number of pages');
  // page-mutation: refused (the owner's ruling, 2026-09-27 — D6's open door is closed; the stale switch callback reads OFF and changes nothing)
  const ev = await c6.call('Runtime.evaluate', { expression: 'document.title = "mutated"; document.title', returnByValue: true }, s6);
  ok(codeOf(ev) === 'browser_interrupted' && gateOf(/took over your window of this browser/.test(ev.error.message)) && !/fenceScriptsWhileDriven/.test(ev.error.message) && (await oracle('document.title')) === 'census', '⑥ PAUSED · page-mutation: Runtime.evaluate is browser_interrupted and did NOT change the page (title still "census") — the stale switch callback reading OFF re-opens nothing', ev.error && ev.error.message);
  // read / session / harmless
  const shot = await frontShot(FS6, A, frontA, () => c6.call('Page.captureScreenshot', { format: 'jpeg', quality: 30 }, s6), { name: '⑥ the paused read\'s picture' });
  ok(gateOf(shot.result) && typeof shot.result.data === 'string' && shot.result.data.length > 100, '⑥ PAUSED · read: Page.captureScreenshot answers with a picture');
  ok((await c6.call('DOM.getDocument', { depth: 1 }, s6)).result !== undefined && (await c6.call('Page.getLayoutMetrics', {}, s6)).result !== undefined, '⑥ PAUSED · read: DOM.getDocument and Page.getLayoutMetrics answer');
  ok(((await c6.call('Target.getTargets')).result || {}).targetInfos.map((t) => t.targetId).join() === A, '⑥ PAUSED · session: Target.getTargets answers (the lease\'s own tab only)');
  ok((await c6.call('Page.enable', {}, s6)).result !== undefined && (await c6.call('Runtime.enable', {}, s6)).result !== undefined, '⑥ PAUSED · harmless: Page.enable / Runtime.enable answer');
  // unknown: refused BY NAME whoever drives (lane chrome-157 — 主开发's ruling)
  const unk = await c6.call('Page.zzzFutureMethod', {}, s6);
  ok(codeOf(unk) === 'method_unclassified' && gateOf(/Page\.zzzFutureMethod is not a method this VibeSpace knows yet/.test(unk.error.message)) && gateOf(/cdp-census/.test(unk.error.message)) && verdictOf(/no way round it/.test(unk.error.message)), '⑥ PAUSED · unknown: a method with no census row is method_unclassified BY NAME (the method, that VibeSpace does not know it yet, the census file, no way round it)', unk.error && unk.error.message);
  // lane-cdp-154: THIS Chrome's own methods without a row (a newer or an older Chrome than the census) — every one is
  // refused by name while the user drives, whatever the version; none reaches the browser
  const extraWrong = [];
  for (const m of cmp.unclassified) { const r = await c6.call(m, {}, s6); if (!(codeOf(r) === 'method_unclassified' && r.error.message.includes(m) && r.error.message.includes(C.CENSUS_CHROMES.join(' + ')))) extraWrong.push(`${m}: ${JSON.stringify(r).slice(0, 160)}`); }
  ok(extraWrong.length === 0 && (await oracle('document.title')) === 'census', `⑥ PAUSED · Chrome ${cv}'s ${cmp.unclassified.length} method(s) without a row${cmp.unclassified.length ? ` (${cmp.unclassified.join(', ')})` : ''} + the synthetic one: each method_unclassified BY NAME (the words name the censused Chromes ${C.CENSUS_CHROMES.join(' + ')}) — the page unchanged`, extraWrong.join('\n    '));
  // lane-cdp-154: Chrome 154's two READS answer while the user drives (forwarded — the browser answers, never our refusal)
  const cvMajor = Number(String(cv).split('.')[0]) || 0;
  const lists = (m) => proto.json.domains.some((d) => d.domain === m.split('.')[0] && (d.commands || []).some((c) => c.name === m.split('.')[1]));
  if (lists('Ads.getAdScripts') && lists('Browser.getGlobalPrivacyControl')) {
    const ads = await c6.call('Ads.getAdScripts', {}, s6);
    const gpc = await c6.call('Browser.getGlobalPrivacyControl', {});
    ok(codeOf(ads) === null && gateOf(ads.result) && gateOf(Array.isArray(ads.result.newScripts)) && codeOf(gpc) === null && ((gateOf(gpc.result) && typeof gpc.result.gpc === 'boolean') || (gateOf(gpc.error) && verdictOf(/Global Privacy Control/.test(gpc.error.message)))), `⑥ PAUSED · read (Chrome ${cv}): Ads.getAdScripts answers (${ads.result ? ads.result.newScripts.length : '?'} scripts) and Browser.getGlobalPrivacyControl is FORWARDED (Chrome's own answer: ${JSON.stringify(gpc.result || gpc.error).slice(0, 80)})`);
  } else if (cvMajor >= 154) ok(false, `⑥ Chrome ${cv} (>= 154) lists no Ads.getAdScripts / Browser.getGlobalPrivacyControl`);
  else console.log(`  · ⑥ Chrome ${cv} predates Ads.getAdScripts / Browser.getGlobalPrivacyControl (154+)`);
  // lane mediation-chrome-155: Chrome 155's three DOM methods on the paused lease — the forced spelling / grammar marker
  // (a VIEW act: measured, it changes the picture and the page sees nothing) is refused and the marked paragraph's
  // PICTURE is unchanged (a PNG clip read through the raw endpoint); the popover-invoker read and the release of the
  // session's own markers answer (forwarded — Chrome's own answer)
  let mk155 = null;
  if (lists('DOM.setTextMarker') && lists('DOM.clearTextMarkers') && lists('DOM.getImplicitAnchorCandidates')) {
    const root = (await c6.call('DOM.getDocument', { depth: 0 }, s6)).result.root.nodeId;
    const sel = async (q) => ((await c6.call('DOM.querySelector', { nodeId: root, selector: q }, s6)).result || {}).nodeId;
    const [P, POP, PB] = [await sel('#mk'), await sel('#pop'), await sel('#pb')];
    const pic = async () => {
      const bm = (await c6.call('DOM.getBoxModel', { nodeId: P }, s6)).result; const q = bm && bm.model.border;
      const r = q ? await frontShot(FS6, A, frontA, () => raw.call('Page.captureScreenshot', { format: 'png', clip: { x: q[0], y: q[1], width: q[2] - q[0], height: q[5] - q[1], scale: 1 } }, rs), { name: '⑥ the marker\'s picture' }) : null;
      return r && r.result ? r.result.data : `no picture (${JSON.stringify(bm || r).slice(0, 120)})`;
    };
    mk155 = { P, pic };
    const p0 = await pic();
    const sm = await c6.call('DOM.setTextMarker', { nodeId: P, type: 'spelling', start: 0, end: 7 }, s6);
    await sleep(150);
    ok(p0.length > 100 && codeOf(sm) === 'browser_interrupted' && (await pic()) === p0, `⑥ PAUSED · view (Chrome ${cv}): DOM.setTextMarker is browser_interrupted and the marked paragraph's picture is unchanged (a PNG clip through the raw endpoint)`, JSON.stringify(sm).slice(0, 200));
    const btnB = ((await c6.call('DOM.describeNode', { nodeId: PB }, s6)).result || { node: {} }).node.backendNodeId;
    const ia = await c6.call('DOM.getImplicitAnchorCandidates', { nodeId: POP }, s6);
    const cl = await c6.call('DOM.clearTextMarkers', {}, s6);
    ok(codeOf(ia) === null && gateOf(ia.result) && String(ia.result.backendNodeIds) === String(btnB) && codeOf(cl) === null && cl.result !== undefined && (await oracle('document.getElementById("pop").matches(":popover-open")')) === false, `⑥ PAUSED · read + harmless (Chrome ${cv}): DOM.getImplicitAnchorCandidates answers with the popover's button (backend node ${btnB}) and the popover stays closed; DOM.clearTextMarkers is FORWARDED (Chrome's own answer)`, JSON.stringify({ ia, cl }).slice(0, 240));
  } else if (cvMajor >= 155) ok(false, `⑥ Chrome ${cv} (>= 155) lists no DOM.setTextMarker / clearTextMarkers / getImplicitAnchorCandidates`);
  else console.log(`  · ⑥ Chrome ${cv} predates DOM.setTextMarker / clearTextMarkers / getImplicitAnchorCandidates (155+)`);
  // lane chrome-156-drift: Chrome 156's new FindInPage domain on the paused lease — a VIEW act all through (measured on
  // 156.0.8078.47: the page scrolls to the match, the match is highlighted and the user's focused field is blurred) is
  // refused, and the page neither scrolled nor lost its focused field (the oracle reads the raw endpoint); the sub-app
  // list (an Isolated Web App read, classed with Page.getAppManifest) answers
  let find156 = false;
  if (lists('FindInPage.findFirst') && lists('FindInPage.stop') && lists('Page.getSubApps')) {
    find156 = true;
    const at = async () => oracle('JSON.stringify([Math.round(scrollY), (document.activeElement && document.activeElement.id) || ""])');
    const before = await at();
    const ff = await c6.call('FindInPage.findFirst', { query: 'findme156' }, s6);
    const st = await c6.call('FindInPage.stop', {}, s6);
    await sleep(300);
    ok(codeOf(ff) === 'browser_interrupted' && codeOf(st) === 'browser_interrupted' && (await at()) === before && JSON.parse(before)[0] === 0, `⑥ PAUSED · view (Chrome ${cv}): FindInPage.findFirst and FindInPage.stop are browser_interrupted — the page did not scroll and its focused field kept the focus (${before})`, JSON.stringify({ ff, st }).slice(0, 240));
    const sa = await c6.call('Page.getSubApps', {}, s6);
    ok(codeOf(sa) === null && gateOf(sa.result) && verdictOf(Array.isArray(sa.result.subApps)), `⑥ PAUSED · read (Chrome ${cv}): Page.getSubApps answers (${sa.result ? sa.result.subApps.length : '?'} sub-apps — a plain page is no Isolated Web App)`, JSON.stringify(sa).slice(0, 200));
  } else if (cvMajor >= 156) ok(false, `⑥ Chrome ${cv} (>= 156) lists no FindInPage domain / Page.getSubApps`);
  else console.log(`  · ⑥ Chrome ${cv} predates FindInPage domain / Page.getSubApps (156+)`);
  ok(codeOf(await c6.call('Network.setCookie', { name: 'vs6', value: '1', url: 'https://example.invalid/' }, s6)) === 'browser_interrupted' && codeOf(await c6.call('DOM.setOuterHTML', { nodeId: 1, outerHTML: '<html></html>' }, s6)) === 'browser_interrupted' && (await oracle('document.title')) === 'census', '⑥ PAUSED · page-mutation: Network.setCookie and DOM.setOuterHTML are browser_interrupted too (the whole class) — the page unchanged');
  const shot2 = await frontShot(FS6, A, frontA, () => c6.call('Page.captureScreenshot', { format: 'jpeg', quality: 30 }, s6), { name: '⑥ the second paused read\'s picture' });
  ok(gateOf(shot2.result) && typeof shot2.result.data === 'string' && (await c6.call('Runtime.getHeapUsage', {}, s6)).result !== undefined, '⑥ PAUSED · a read (Page.captureScreenshot, Runtime.getHeapUsage) still answers');
  // the deaf-page arm: refused on a live lease, paused or not
  ok(codeOf(await c6.call('Input.setIgnoreInputEvents', { ignore: true }, s6)) === 'method_refused', '⑥ Input.setIgnoreInputEvents is method_refused on a live lease while paused…');
  // handback: everything of the agent's flows again
  paused.a = false;
  ok(codeOf(await c6.call('Input.setIgnoreInputEvents', { ignore: true }, s6)) === 'method_refused', '⑥ …and after the handback (refused on every lease)');
  ok((await c6.call('Input.dispatchKeyEvent', KEY, s6)).result !== undefined && (await oracle('window.k')) === 2, '⑥ handed back: the agent\'s key lands again (the oracle counts 2 — the page was never made deaf)');
  const ev3 = await c6.call('Runtime.evaluate', { expression: 'document.title = "mutated-3"; document.title', returnByValue: true }, s6);
  ok(gateOf(ev3.result) && gateOf(ev3.result.result) && ev3.result.result.value === 'mutated-3' && (await oracle('document.title')) === 'mutated-3', '⑥ handed back: Runtime.evaluate goes through (the fence bites only while the user drives)');
  const dm2 = await c6.call('Emulation.setDeviceMetricsOverride', { width: 300, height: 200, deviceScaleFactor: 1, mobile: false }, s6);
  await sleep(150);
  ok(dm2.result !== undefined && (await oracle('innerWidth')) === 300, '⑥ handed back: Emulation.setDeviceMetricsOverride goes through and the viewport is 300 px wide (the view row is honest both ways)');
  await c6.call('Emulation.clearDeviceMetricsOverride', {}, s6);
  const unk2 = await c6.call('Page.zzzFutureMethod', {}, s6);
  ok(codeOf(unk2) === 'method_unclassified' && unk2.result === undefined && verdictOf(unk2.error.message.includes(cv)), `⑥ handed back (the agent drives): the unknown method is STILL refused by name, naming the live browser (${cv}) — lane chrome-157: before, it was FORWARDED and Chrome itself answered -32601; never reaches the browser`, JSON.stringify(unk2).slice(0, 240));
  // lane-cdp-154: Chrome 154's two whole-browser SETTERS are method_refused on EVERY lease — handed back too (the agent
  // drives). The camera's effect is OBSERVED from another tab: a loopback page (a secure context) counts the video
  // inputs; the RAW endpoint adding a mock camera is the positive control (the oracle sees one when one is added)
  if (lists('Browser.addMockCamera') && lists('Browser.setGlobalPrivacyControl')) {
    const camSrv = http.createServer((q, s) => { s.writeHead(200, { 'content-type': 'text/html' }); s.end('<title>cam</title>'); });
    await new Promise((r) => camSrv.listen(0, '127.0.0.1', r));
    const camT = (await raw.call('Target.createTarget', { url: 'about:blank' })).result.targetId;
    const camS = (await raw.call('Target.attachToTarget', { targetId: camT, flatten: true })).result.sessionId;
    // the counting page must be LOADED: until a navigation commits the tab holds its initial opaque about:blank — not a
    // secure context, no navigator.mediaDevices. Navigated EXPLICITLY (measured on 154 under a desktop session's env: a
    // createTarget carrying the loopback url stayed on about:blank, the server never asked; Page.navigate loads it)
    await raw.call('Page.navigate', { url: `http://127.0.0.1:${camSrv.address().port}/cam` }, camS);
    const onPage = async () => { const r = await raw.call('Runtime.evaluate', { expression: 'location.protocol + "|" + document.readyState + "|" + !!navigator.mediaDevices', returnByValue: true }, camS); return r.result && r.result.result ? r.result.result.value : null; };
    let where = null; for (let i = 0; i < 100 && (where = await onPage()) !== 'http:|complete|true'; i++) await sleep(50);
    const cams = async () => { const r = await raw.call('Runtime.evaluate', { expression: '(async () => (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput").length)()', awaitPromise: true, returnByValue: true }, camS); return r.result && r.result.result && typeof r.result.result.value === 'number' ? r.result.result.value : `no count (${where}; ${JSON.stringify(r).slice(0, 120)})`; };
    const n0 = await cams();
    // r4456 (the flake census, round 2): the device list in another tab is read when it HAS moved — a bounded poll on the count, its
    // expiry a named harness line — never after a fixed 200 / 300 ms; the lease's «unchanged» is completed by ORDER below (the raw
    // add, made after it, is seen at exactly n0 + 1: a camera the refused call had added would be counted there too)
    const camsAt = async (want, what, ms = 15000) => { const end = Date.now() + ms; let n = await cams(); while (n !== want && Date.now() < end) { await sleep(50); n = await cams(); } if (n !== want) console.log(`    · HARNESS (⑥): ${what}: the device list read ${n}, not ${want}, within ${ms} ms`); return n; };
    const mc = await c6.call('Browser.addMockCamera', { deviceId: 'vs-census-lease' });
    ok(typeof n0 === 'number' && codeOf(mc) === 'method_refused' && gateOf(/every browser context/.test(mc.error.message)) && (await cams()) === n0, `⑥ handed back (the agent drives), Chrome ${cv}: Browser.addMockCamera is method_refused and the browser's device list is unchanged (${n0} video inputs, counted from another tab)`, mc.error && mc.error.message);
    const rawCam = cdpClient(world.ver.webSocketDebuggerUrl); await rawCam.open;
    // PLACED FIRST, RED AT WILL: the raw add HELD (sent only after the read as the leg stood) — the device list «did not move», the
    // control red with nothing wrong; then the disconnect HELD (the read as the leg stood comes before it) — the camera «never left»
    let goAdd = null; const addP = new Promise((r) => { goAdd = r; }).then(() => rawCam.call('Browser.addMockCamera', { deviceId: 'vs-census-raw' }));
    const asStoodN1 = await cams();
    goAdd(); const added = await addP;
    const n1 = await camsAt(n0 + 1, 'the raw mock camera showed in another tab');
    const asStoodN2 = await cams();
    rawCam.ws.close(); await rawCam.closed;
    const n2 = await camsAt(n0, 'the raw mock camera left with its DevTools connection');
    ok(asStoodN1 === n0 && asStoodN2 === n0 + 1 && n1 === n0 + 1 && n2 === n0, `⑥ …PLACED (r4456): the raw add held, the device list read as the leg stood did not move (${asStoodN1}); the disconnect held, the camera read as the leg stood had not left (${asStoodN2}) — the control red both ways with nothing wrong; the waits read ${n1} and ${n2}`, JSON.stringify({ n0, asStoodN1, n1, asStoodN2, n2 }));
    ok(added.result !== undefined && n1 === n0 + 1 && n2 === n0, `⑥ …CONTROL: the same call on the RAW endpoint adds one (${n0} → ${n1} video inputs in another tab, exactly one: the lease's refused call added none) and it leaves with its DevTools connection (${n2}) — the oracle sees what the lease's call did not do`, JSON.stringify(added).slice(0, 160));
    const sg = await c6.call('Browser.setGlobalPrivacyControl', { gpc: true });
    ok(codeOf(sg) === 'method_refused' && verdictOf(/Global Privacy Control/.test(sg.error.message)), `⑥ handed back, Chrome ${cv}: Browser.setGlobalPrivacyControl is method_refused on the lease — the mediator's refusal, never Chrome's own answer`, sg.error && sg.error.message);
    try { await raw.call('Target.closeTarget', { targetId: camT }); } catch { /* gone */ }
    camSrv.close();
  } else if (cvMajor >= 154) ok(false, `⑥ Chrome ${cv} (>= 154) lists no Browser.addMockCamera / setGlobalPrivacyControl`);
  else console.log(`  · ⑥ Chrome ${cv} predates Browser.addMockCamera / setGlobalPrivacyControl (154+)`);
  // lane mediation-chrome-155: handed back, the marker goes through and the picture CHANGES (the oracle sees a marker when
  // one is set — the paused leg's positive control) while the page's own DOM stays as it was (a view act, never a page
  // mutation); the lease's release of its own markers puts the picture back byte-identical
  if (mk155) {
    const p0 = await mk155.pic();
    const html0 = await oracle('document.body.innerHTML');
    const sm2 = await c6.call('DOM.setTextMarker', { nodeId: mk155.P, type: 'spelling', start: 0, end: 7 }, s6);
    await sleep(150);
    const p1 = await mk155.pic();
    ok(codeOf(sm2) === null && sm2.result !== undefined && p0.length > 100 && p1 !== p0 && (await oracle('document.body.innerHTML')) === html0, `⑥ handed back (Chrome ${cv}): DOM.setTextMarker goes through — the paragraph's picture CHANGES (the oracle sees a marker when one is set) and the page's DOM is unchanged (a view act, never a page mutation)`, JSON.stringify(sm2).slice(0, 200));
    const cl2 = await c6.call('DOM.clearTextMarkers', {}, s6);
    await sleep(150);
    ok(cl2.result !== undefined && (await mk155.pic()) === p0, `⑥ handed back (Chrome ${cv}): the lease's DOM.clearTextMarkers puts the picture back byte-identical`, JSON.stringify(cl2).slice(0, 160));
  }
  // lane chrome-156-drift: handed back, the find goes through — the page SCROLLS to the match (the paused leg's positive
  // control: the oracle sees a find when one runs) — and the lease's stop answers
  if (find156) {
    await oracle('scrollTo(0, 0), document.getElementById("i").focus(), 1');
    const y0 = await oracle('Math.round(scrollY)');
    const ff2 = await c6.call('FindInPage.findFirst', { query: 'findme156' }, s6);
    let y1 = y0; for (let i = 0; i < 30 && y1 === y0; i++) { await sleep(100); y1 = await oracle('Math.round(scrollY)'); }
    const st2 = await c6.call('FindInPage.stop', {}, s6);
    ok(codeOf(ff2) === null && ff2.result !== undefined && y0 === 0 && y1 > 1000 && codeOf(st2) === null && st2.result !== undefined, `⑥ handed back (Chrome ${cv}): FindInPage.findFirst goes through — the page SCROLLS to the match (${y0} → ${y1} px; the oracle sees a find when one runs) — and FindInPage.stop answers`, JSON.stringify({ ff2, st2, y0, y1 }).slice(0, 240));
    await oracle('scrollTo(0, 0), 1');
  }
  try { await raw.call('Target.detachFromTarget', { sessionId: rs }); } catch { /* gone */ }
  c6.ws.close();
}

// ═══ ② the real agent-browser as two sessions through two mediated urls ═════
console.log('— ② the real agent-browser: two sessions, two urls, one chrome — each sees only its own tabs; a takeover is a typed refusal in the CLI\'s own JSON');
// r3 (finding 1): the router's flag tables are a MEASUREMENT of the binary, not of its --help — re-measured
// here on the INSTALLED binary (launch-free: `<flag> zzq9 session list` for every flag-shaped string in it).
// An upgrade that adds or re-types a global flag fails this leg by name until the tables follow it.
if (AB) {
  const V = require('../src/browser-verbs.js');
  const { measureGlobalFlags } = await import('./browser-flag-census.mjs');
  const bin = execFileSync('sh', ['-c', 'command -v agent-browser'], { encoding: 'utf8', env: BASE_ENV }).trim();
  const cdir = path.join(ROOT, 'flag-census'); fs.mkdirSync(cdir, { recursive: true });
  const m = await measureGlobalFlags(bin, { dir: cdir, env: BASE_ENV });
  const GF = JSON.parse(fs.readFileSync(path.join(REPO, `scripts/fixtures/browser-verbs/global-flags-${require('../src/browser-verbs.js').TABLE_VERSION}.json`), 'utf8'));
  const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
  const cfgValue = (m.other || []).some((o) => o.flag === '--config' && /config file not found: zzq9/.test(o.said));
  const diff = { valueMissing: m.value.filter((f) => !V.VALUE_FLAGS.includes(f)), valueExtra: V.VALUE_FLAGS.filter((f) => !m.value.includes(f) && !(f === '--config' && cfgValue)), boolMissing: m.bool.filter((f) => !V.BOOL_FLAGS.includes(f)), boolExtra: V.BOOL_FLAGS.filter((f) => !m.bool.includes(f)) };
  ok(m.candidates >= 500 && m.value.length >= 30 && verdictOf(Object.values(diff).every((x) => !x.length)), `r3: the INSTALLED binary (${m.version}) measured — ${m.candidates} flag-shaped strings, ${m.value.length} value / ${m.bool.length} boolean global flags — equals the router's VALUE_FLAGS / BOOL_FLAGS (${m.ms} ms)`, JSON.stringify(diff));
  if (m.version === GF.version) ok(gateOf(same(m.value, GF.value)) && verdictOf(same(m.bool, GF.bool)), `r3: …and the checked-in fixture the fast gate reads (${GF.version}) is this measurement`, JSON.stringify({ value: m.value, bool: m.bool }));
  else skip(`the installed binary is ${m.version}, the checked-in fixture ${GF.version} — the table was compared above; re-run \`node scripts/browser-flag-census.mjs --write scripts/fixtures/browser-verbs/global-flags-${m.version}.json\` to record it`);
  fs.rmSync(cdir, { recursive: true, force: true });
}
if (!world) skip('no chrome for the agent-browser legs');
else if (AB) {
  const { ver } = world;
  console.log(`  (${AB})`);
  const g1 = await med.grantFor({ profileId: 'bp-0000000c', browserKey: 'bk-0000000c', upstream: ver.webSocketDebuggerUrl, paused: () => paused.a });
  const g2 = await med.grantFor({ profileId: 'bp-0000000c', browserKey: 'bk-0000000d', upstream: ver.webSocketDebuggerUrl, paused: () => paused.b });
  paused.a = false; paused.b = false;
  const envFor = (k, g) => ({ ...BASE_ENV, HOME, AGENT_BROWSER_SESSION: 'vs-bk-0000000' + k, AGENT_BROWSER_NAMESPACE: NS_PREFIX + k, AGENT_BROWSER_CDP: g.url, AGENT_BROWSER_IDLE_TIMEOUT_MS: '120000', AGENT_BROWSER_JSON: '1' });
  const envPairsOf = (k, g) => [`AGENT_BROWSER_SESSION=vs-bk-0000000${k}`, `AGENT_BROWSER_NAMESPACE=${NS_PREFIX}${k}`, `AGENT_BROWSER_CDP=${g.url}`, 'AGENT_BROWSER_IDLE_TIMEOUT_MS=120000'];
  const ab = (k, g, args) => new Promise((res) => execFile('agent-browser', args, { env: envFor(k, g), encoding: 'utf8', timeout: 45000 }, (e, so, se) => { let j = null; try { j = JSON.parse(String(so).trim().split('\n').filter(Boolean).pop()); } catch { j = null; } res({ ok: !e, json: j, out: String(so).slice(0, 400), err: String(se || (e && e.message) || '').slice(0, 400) }); }));
  const titles = (r) => (r.json && r.json.data && Array.isArray(r.json.data.tabs) ? r.json.data.tabs.map((t) => t.title) : null);
  const o1 = await ab('c', g1, ['open', 'data:text/html,<title>charlie</title><div id=e cdp-url=zzz>hi</div><cdp-url>tagtext</cdp-url>']);
  if (!o1.ok) skip(`the real agent-browser did not open through the mediated url: ${o1.err || o1.out}`);
  else {
    ok(gateOf(o1.json) && o1.json.success === true && gateOf(o1.json.data) && o1.json.data.title === 'charlie', 'session C opens a page through its mediated url (the real daemon, the real chrome)');
    // ── THE WHOLE-PROFILE LAW with the REAL driver (lane chrome-157, the owner's law 2026-11-13): its OWN grants and sessions (never C's),
    //    on the MEDIATED and the SCOPE road — `cookies clear` refused by name, `download` WORKS and the profile is put back when it ends
    {
      const dlDir = path.join(ROOT, 'wp-dl'); fs.mkdirSync(dlDir, { recursive: true });
      for (const [road, mode, k] of [['mediated', M.MEDIATED_MODE, 'w'], ['scope', M.SCOPE_MODE, 'x']]) {
        const gw = await med.grantFor({ profileId: 'bp-000000w' + k, browserKey: 'bk-000000w' + k, upstream: ver.webSocketDebuggerUrl, mode, paused: () => false });
        const ow = await ab(k, gw, ['open', 'data:text/html,<title>wp</title><a id=d href="data:text/plain,whole-profile" download="wp-' + road + '.txt">d</a>']);
        const cc = await ab(k, gw, ['cookies', 'clear']);
        const said = cc.json && cc.json.error ? String(cc.json.error) : String(cc.err || cc.out || '');
        ok(gateOf(ow.ok) && !(cc.json && cc.json.success === true) && gateOf(/method_refused/.test(said)) && gateOf(/WHOLE/.test(said)) && verdictOf(/site-reset --host/.test(said)),
          `the real driver (${road} road): \`cookies clear\` is REFUSED by name — it would empty the person's whole jar; the words point at site-reset / the conversation's own browser`, said.slice(0, 300));
        const dl = await ab(k, gw, ['download', '#d', path.join(dlDir, 'wp-' + road + '.txt')]);
        let landed = false; for (let i = 0; i < 40 && !landed; i++) { landed = fs.existsSync(path.join(dlDir, 'wp-' + road + '.txt')); if (!landed) await new Promise((r) => setTimeout(r, 150)); }
        let back = false; for (let i = 0; i < 40 && !back; i++) { back = !med.downloadWindowOf('bp-000000w' + k); if (!back) await new Promise((r) => setTimeout(r, 150)); }
        ok(gateOf(dl.ok) && gateOf(landed) && verdictOf(back), `the real driver (${road} road): \`download\` WORKS (the file landed) and the profile's download folder is put back when it ends (the window closed)`, JSON.stringify({ dl: dl.ok ? 'ok' : String(dl.err || dl.out).slice(0, 200), landed, back }));
        // THE PERSON'S DOWNLOAD (the .401 read — the lane's own probe, now a leg): a stand-in person's tab (the raw endpoint) downloads
        //   (1) once the lease's window has CLOSED (the real driver's download ended): the file lands in the PERSON's own place;
        //   (2) while a window of the lease's stands (a CDP client through the lease's own url, the set on its page session as the
        //       real driver sends it — and again with no session): the person's download is NEVER told to the lease
        const personTab = async (tag) => {
          const t = (await raw.call('Target.createTarget', { url: 'data:text/html,<title>person</title><a id=p href="data:text/plain,person" download="person-' + tag + '.txt">p</a>' })).result.targetId;
          const ps = (await raw.call('Target.attachToTarget', { targetId: t, flatten: true })).result.sessionId; await sleep(300);
          await raw.call('Runtime.evaluate', { expression: 'document.getElementById("p").click(), 1' }, ps);
          return t;
        };
        const landsIn = async (f) => { for (let i = 0; i < 40; i++) { if (fs.existsSync(f)) return true; await sleep(150); } return false; };
        const p1 = await personTab(road + '-after');
        ok(gateOf(await landsIn(path.join(CHROME_HOME, 'Downloads', 'person-' + road + '-after.txt'))) && !fs.existsSync(path.join(dlDir, 'person-' + road + '-after.txt')),
          `the real driver (${road} road): once its download ended, a download the PERSON starts lands in the person's own place — the folder was put back`);
        try { await raw.call('Target.closeTarget', { targetId: p1 }); } catch { /* gone */ }
        for (const form of ['session', 'browser']) {
          const gx = await med.grantFor({ profileId: 'bp-000000w' + k, browserKey: 'bk-000000x' + k + form[0], upstream: ver.webSocketDebuggerUrl, mode, paused: () => false });
          const cx = cdpClient(gx.url); await cx.open;
          const tx = (await cx.call('Target.createTarget', { url: 'about:blank' })).result.targetId;
          const sx = (await cx.call('Target.attachToTarget', { targetId: tx, flatten: true })).result.sessionId;
          const set = await cx.call('Browser.setDownloadBehavior', { behavior: 'allowAndName', downloadPath: dlDir, eventsEnabled: true }, form === 'session' ? sx : undefined);
          const p2 = await personTab(road + '-' + form);
          await sleep(1200);
          const told = cx.events.filter((e) => /^Browser\.download|^Page\.download/.test(e.method || '')).map((e) => e.method);
          ok(!set.error && told.length === 0 && !!med.downloadWindowOf('bp-000000w' + k),
            `the real chrome (${road} road, the set ${form === 'session' ? 'on the lease\'s page session — the real driver\'s shape' : 'with no session'}): while the lease's window stands, the PERSON's download is never told to the lease`, JSON.stringify({ set: set.error || 'ok', told }));
          await cx.call('Browser.setDownloadBehavior', { behavior: 'default' }, form === 'session' ? sx : undefined);
          try { await raw.call('Target.closeTarget', { targetId: p2 }); } catch { /* gone */ }
          try { cx.ws.close(); } catch { /* gone */ }
          med.revoke({ profileId: 'bp-000000w' + k, browserKey: 'bk-000000x' + k + form[0] });
        }
        med.revoke({ profileId: 'bp-000000w' + k, browserKey: 'bk-000000w' + k });
      }
    }
    // ③ r1 (takeover findings 1 + 2) — the REAL-binary controls the fast suite's fake binary stands on:
    // 0.32.0 reads global flags BETWEEN the verb and its noun (so `get --json cdp-url` is the raw
    // endpoint the router must refuse), and it HONOURS an env twin of a refused flag (so the shell's
    // AGENT_BROWSER_* keys must never reach it through vibespace-browser)
    const fj = await ab('c', g1, ['get', '--json', 'cdp-url']);
    const fk = await ab('c', g1, ['get', 'cdp-url', '--json']);
    ok(gateOf(fj.ok) && gateOf(fj.json) && fj.json.success === true && gateOf(fj.json.data) && gateOf(/^wss?:\/\//.test(String(fj.json.data.cdpUrl || ''))) && gateOf(fk.ok) && gateOf(fk.json) && gateOf(fk.json.data) && verdictOf(fk.json.data.cdpUrl), 'CONTROL (r1): the real binary answers `get --json cdp-url` AND `get cdp-url --json` with the raw endpoint — a flag between the verb and its noun hides nothing', JSON.stringify([fj, fk]));
    const V = require('../src/browser-verbs.js');
    ok(verdictOf(['get --json cdp-url', 'get -c cdp-url', 'get cdp-url --json'].every((l) => V.classify(l.split(' ')).code === 'raw_cdp_refused')), '…and the router refuses every one of those spellings');
    // r2 (takeover finding 1) THE ORACLE: every spelling through the REAL binary, the router held to its
    // answer — a spelling that printed an endpoint MUST be refused (a boolean flag's optional `true`/`false`
    // included), and `cdp-url` as an attribute NAME or a SELECTOR is a read the router must pass
    {
      // r3 (finding 1, MAJOR): the verifier's `get --idle-timeout 5m cdp-url` (a global value flag the help
      // documents only as an env var) + EVERY measured global flag the router lets through its flag rules,
      // between `get` and the noun (a value flag with a benign value, a boolean bare and with `true`), + a
      // flag of unknown arity, + nouns that are not `get` reads
      const GF = JSON.parse(fs.readFileSync(path.join(REPO, `scripts/fixtures/browser-verbs/global-flags-${require('../src/browser-verbs.js').TABLE_VERSION}.json`), 'utf8'));
      const benign = { '--headers': '{}', '--model': 'x', '--device': 'x', '--max-output': '400', '--screenshot-dir': ROOT, '--screenshot-format': 'png', '--screenshot-quality': '50', '--idle-timeout': '5m' };
      const passesFlags = (f) => !V.IDENTITY_FLAGS.includes(f) && !V.RAW_CDP_FLAGS.includes(f) && !V.LAUNCH_FLAGS.includes(f);
      const FUZZ = [['get', '--idle-timeout', '5m', 'cdp-url'],
        ...GF.value.filter((f) => passesFlags(f) || f === '--idle-timeout').map((f) => ['get', f, benign[f] || 'x', 'cdp-url']),
        ...GF.bool.filter(passesFlags).flatMap((f) => [['get', f, 'cdp-url'], ['get', f, 'true', 'cdp-url']]),
        ['get', '--newglobal', 'text', 'cdp-url'], ['is', 'cdp-url'], ['get', 'cdp_url'], ['get', 'ws-url']];
      const SPELL = [['get', 'cdp-url'], ['get', '--json', 'cdp-url'], ['get', 'cdp-url', '--json'], ['get', '--json', 'true', 'cdp-url'], ['get', '--debug', 'false', 'cdp-url'], ['get', '-v', 'true', 'cdp-url'],
        ['get', '--max-output', '400', 'cdp-url'], ['--json', 'true', 'get', 'cdp-url'], ['get', '-c', 'cdp-url'], ['get', '--json', 'TRUE', 'cdp-url'], ['get', 'attr', '#e', 'cdp-url'], ['get', 'text', 'cdp-url'], ['get', 'count', 'cdp-url'], ['get', 'attr', '#e', '--json', 'cdp-url'], ...FUZZ];
      const rows = [];
      for (const argv of SPELL) { const r = await ab('c', g1, argv); const blob = JSON.stringify(r.json) + r.out + r.err; rows.push({ argv: argv.join(' '), leaked: /wss?:\/\/[^\s"]+\/devtools\//.test(blob), verdict: V.classify(argv).kind, value: r.json && r.json.data ? JSON.stringify({ ...r.json.data, lifecycle: undefined }) : (r.out + r.err).slice(0, 160) }); }
      const unsound = rows.filter((r) => r.leaked && r.verdict !== 'refused');
      ok(rows.filter((r) => r.leaked).length >= 7 && unsound.length === 0, `r2 ORACLE: every spelling the real binary answers with an endpoint is refused by the router (${rows.filter((r) => r.leaked).length} leaking spellings; let through: ${unsound.map((r) => r.argv).join('; ') || 'none'})`, JSON.stringify(rows));
      const fz = rows.filter((r) => FUZZ.some((a) => a.join(' ') === r.argv));
      const idle = rows.find((r) => r.argv === 'get --idle-timeout 5m cdp-url');
      ok(gateOf(idle) && gateOf(idle.leaked) && idle.verdict === 'refused' && fz.length >= 30 && fz.filter((r) => r.leaked).length >= 20 && verdictOf(fz.every((r) => !r.leaked || r.verdict === 'refused')), `r3 ORACLE: \`get --idle-timeout 5m cdp-url\` IS the raw endpoint on the real binary and the router refuses it; so is every one of ${fz.filter((r) => r.leaked).length} measured-flag spellings that leak (of ${fz.length} run)`, JSON.stringify(fz.filter((r) => r.leaked !== (r.verdict === 'refused'))));
      const reads = rows.filter((r) => /^get (attr|text|count)\b/.test(r.argv));
      ok(reads.length === 4 && gateOf(reads.every((r) => !r.leaked && r.verdict === 'page')) && gateOf(/zzz/.test(reads[0].value)) && verdictOf(/tagtext/.test(reads[1].value)), 'r2 ORACLE: `get attr #e cdp-url` (the attribute NAMED cdp-url ⇒ zzz), `get text cdp-url` (a <cdp-url> element) and `count` print no endpoint — and the router passes them', JSON.stringify(reads));
    }
    const twinDirect = await new Promise((res) => execFile('agent-browser', ['get', 'title'], { env: { ...envFor('t', g1), AGENT_BROWSER_CDP: 'http://127.0.0.1:1' }, encoding: 'utf8', timeout: 45000 }, (e, so, se) => res({ ok: !e, text: String(so) + String(se || (e && e.message) || '') })));
    ok(!twinDirect.ok && verdictOf(/127\.0\.0\.1:1\b/.test(twinDirect.text)), 'CONTROL (r1): run directly, the real binary HONOURS the AGENT_BROWSER_CDP twin (it tries 127.0.0.1:1 — exactly what `--cdp 1` is refused for)', twinDirect.text.slice(0, 300));
    {
      // the same shell through vibespace-browser over a stub /resolve answering an ATTACHMENT (the
      // keeper's mediated pairs): the twins are dropped and SAID, the command lands on the lease's url
      // r2 (takeover finding 2): the SOCKET ROOT is identity. C's daemon root, as the binary itself reports it
      // (`session info --json` is launch-free); the CONTROL: the same session under the agent's own
      // AGENT_BROWSER_SOCKET_DIR is a DIFFERENT daemon (inactive — a command there would start a second one)
      const info = async (extra) => new Promise((res) => execFile('agent-browser', ['session', 'info', '--json'], { env: { ...envFor('c', g1), ...extra }, encoding: 'utf8', timeout: 20000 }, (e, so) => { let jj = null; try { jj = JSON.parse(String(so).trim().split('\n').filter(Boolean).pop()); } catch { jj = null; } res(jj && jj.data ? jj.data : null); }));
      const DECOY = path.join(ROOT, 'decoy-sock'), DECOY_XDG = path.join(ROOT, 'decoy-xdg');
      const iC = await info({}), iD = await info({ AGENT_BROWSER_SOCKET_DIR: DECOY });
      const tail = `/namespaces/${NS_PREFIX}c/run`;
      const rootC = iC && typeof iC.socketDir === 'string' && iC.socketDir.endsWith(tail) ? iC.socketDir.slice(0, -tail.length) : null;
      ok(gateOf(iC) && iC.active === true && gateOf(rootC) && gateOf(iD) && iD.active === false && verdictOf(String(iD.socketDir || '').startsWith(DECOY + '/')), `r2 CONTROL (the real binary): the same session under another SOCKET_DIR is ANOTHER daemon (active under ${rootC}, inactive under the decoy) — the socket root picks the daemon`, JSON.stringify({ iC, iD }));
      const calls = [];
      const answer = { ok: true, kind: 'attachment', handle: 'work', env: envPairsOf('c', g1), spawnEnv: [], socketDir: rootC, runtimeDir: BASE_ENV.XDG_RUNTIME_DIR || null, profile: { id: 'bp-0000000c', label: 'Work' }, lease: { since: Date.now() }, others: 0, handles: [], isDefault: true, pinTab: false };
      const stub = http.createServer((req, res) => { let b = ''; req.on('data', (d) => b += d); req.on('end', () => { calls.push(req.url); res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(req.url === '/api/agent/browser/resolve' ? answer : { ok: true })); }); });
      await new Promise((r) => stub.listen(0, '127.0.0.1', r));
      const shell = { TMPDIR: cliTmpOf(ROOT), PATH: process.env.PATH, HOME, XDG_RUNTIME_DIR: DECOY_XDG, VIBESPACE_API: `http://127.0.0.1:${stub.address().port}`, VIBESPACE_SESSION_TOKEN: 'vsst_stub', AGENT_BROWSER_CDP: 'http://127.0.0.1:1', AGENT_BROWSER_PROXY: 'http://127.0.0.1:1', AGENT_BROWSER_ARGS: '--remote-debugging-port=1', AGENT_BROWSER_SESSION: 'vfy-e', AGENT_BROWSER_NAMESPACE: NS_PREFIX + 'e', AGENT_BROWSER_SOCKET_DIR: DECOY, AGENT_BROWSER_JSON: '1' };
      const viaCli = (args) => new Promise((res) => execFile(process.execPath, [...cliUnder(HOME), ...args], { env: shell, encoding: 'utf8', timeout: 45000 }, (e, so, se) => res({ ok: !e, so: String(so), se: String(se || '') })));
      const via = await viaCli(['get', 'title']);
      const attr = await viaCli(['get', 'attr', '#e', 'cdp-url']);
      stub.close();
      let j = null; try { j = JSON.parse(via.so.trim().split('\n').filter(Boolean).pop()); } catch { j = null; }
      ok(gateOf(via.ok) && gateOf(j) && j.success === true && gateOf(j.data) && j.data.title === 'charlie' && !/127\.0\.0\.1:1\b/.test(via.so + via.se) && gateOf(/\[env_twin_dropped\]/.test(via.se)) && verdictOf(calls.includes('/api/agent/browser/resolve')), 'r1: through vibespace-browser the same shell reaches the REAL binary with the twins dropped (said once) and lands on the lease\'s own browser (`charlie`)', JSON.stringify(via).slice(0, 600));
      ok(gateOf(via.ok) && !fs.existsSync(path.join(DECOY, 'namespaces')) && !fs.existsSync(path.join(DECOY_XDG, 'agent-browser')) && gateOf(/AGENT_BROWSER_SOCKET_DIR/.test(via.se)) && verdictOf(/XDG_RUNTIME_DIR/.test(via.se)), 'r2: …under the ANSWER\'s socket root — the agent\'s exported SOCKET_DIR / XDG_RUNTIME_DIR got no daemon (nothing under either decoy) and were named as not passed', JSON.stringify({ se: via.se.slice(0, 400), decoy: fs.existsSync(DECOY) ? fs.readdirSync(DECOY) : null }));
      ok(gateOf(attr.ok) && gateOf(/zzz/.test(attr.so)) && !/devtools/.test(attr.so + attr.se) && !/raw_cdp_refused/.test(attr.se), 'r2: `vibespace-browser get attr #e cdp-url` reaches the real binary and prints the attribute (zzz), never an endpoint', JSON.stringify(attr).slice(0, 400));
    }
    const o2 = await ab('d', g2, ['open', 'data:text/html,<title>delta</title>']);
    const o3 = await ab('d', g2, ['tab', 'new', 'data:text/html,<title>delta-2</title>']);
    ok(gateOf(o2.ok) && verdictOf(o3.ok), 'session D opens a page and a second tab through ITS url');
    const tC = titles(await ab('c', g1, ['tab', 'list'])), tD = titles(await ab('d', g2, ['tab', 'list']));
    ok(gateOf(Array.isArray(tC)) && tC.length === 1 && gateOf(/charlie/.test(tC[0])) && !tC.some((t) => /delta/.test(t)), `C's tab list is C's alone (${JSON.stringify(tC)})`);
    ok(gateOf(Array.isArray(tD)) && tD.length === 2 && gateOf(tD.every((t) => /delta/.test(t))) && !tD.some((t) => /charlie/.test(t)), `D's tab list is D's alone (${JSON.stringify(tD)})`);
    const pages = (await raw.call('Target.getTargets')).result.targetInfos.filter((t) => t.type === 'page').map((t) => t.title);
    ok(gateOf(pages.includes('charlie')) && gateOf(pages.includes('delta')) && verdictOf(pages.includes('delta-2')), `the browser holds all three (${JSON.stringify(pages)})`);
    paused.b = true;
    const po = await ab('d', g2, ['open', 'data:text/html,<title>nope</title>']);
    const pc = await ab('d', g2, ['click', 'body']);
    const pt = await ab('d', g2, ['get', 'title']);
    ok(!po.ok && gateOf(po.json) && po.json.success === false && gateOf(/browser_interrupted/.test(po.json.error)) && verdictOf(/Page\.navigate/.test(po.json.error)), 'a takeover of D: `open` fails with the typed browser_interrupted inside agent-browser\'s own JSON', JSON.stringify(po).slice(0, 400));
    ok(!pc.ok && gateOf(pc.json) && gateOf(/browser_interrupted/.test(pc.json.error)) && verdictOf(/(Input\.|Runtime\.|DOM\.)/.test(pc.json.error)), '`click` too (its first fenced call refused)', JSON.stringify(pc).slice(0, 400));
    // MEASURED (the owner's ruling): `get title` is a read to the agent — on 0.38.1 it is answered from a READ method (it answers) or through script
    // evaluation (refused browser_interrupted like every script while the user drives); either is honest, and the CLI rung refuses the verb anyway
    const ptWay = pt.ok && pt.json && pt.json.success === true ? 'answered (a read method)' : (pt.json && /browser_interrupted/.test(String(pt.json.error)) ? 'refused browser_interrupted (0.38.1 reads the title by script)' : null);
    console.log(`  (measured: \`get title\` while the user drives on ${AB}: ${ptWay || JSON.stringify(pt).slice(0, 300)})`);
    ok(!!ptWay, '…`get title` is either answered or refused browser_interrupted — never a hang, never a third answer', JSON.stringify(pt).slice(0, 300));
    paused.b = false;
    const after = await ab('d', g2, ['open', 'data:text/html,<title>delta-3</title>']);
    ok(gateOf(after.ok) && gateOf(after.json) && gateOf(after.json.data) && after.json.data.title === 'delta-3', 'handed back: D drives again');
    const cpages = (await raw.call('Target.getTargets')).result.targetInfos.filter((t) => t.type === 'page').map((t) => t.title);
    ok(gateOf(cpages.includes('charlie')) && !cpages.includes('nope'), 'C\'s page was never touched and the refused navigation never happened');
    // ═══ ⑦ THE OWNER'S RULING (2026-09-27 — "直接打断所有脚本和agent操作") on the REAL binary + the REAL chrome ═══
    console.log('— ⑦ the owner\'s ruling on the real 0.38.1 + chrome: an `eval` busy loop, a `fill` and a `type` caught in flight by a takeover — the call answered browser_interrupted, the effect MEASURED through the raw endpoint');
    {
      paused.e = false;
      const PID7 = 'bp-0000000c', BK7 = 'bk-0000000e';
      const g7 = await med.grantFor({ profileId: PID7, browserKey: BK7, upstream: ver.webSocketDebuggerUrl, paused: () => paused.e });
      const o7 = await ab('e', g7, ['open', 'data:text/html,<title>seven</title><input id=f>']);
      ok(gateOf(o7.ok) && gateOf(o7.json) && gateOf(o7.json.data) && o7.json.data.title === 'seven', '⑦ session E opens a page through its own mediated url', JSON.stringify(o7).slice(0, 300));
      const T7 = (await raw.call('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page' && t.title === 'seven');
      const rs7 = (await raw.call('Target.attachToTarget', { targetId: T7.targetId, flatten: true })).result.sessionId;
      const probe = async (expr) => { const s = Date.now(); const r = await raw.call('Runtime.evaluate', { expression: expr, returnByValue: true }, rs7); return { v: r.result && r.result.result ? r.result.result.value : undefined, ms: Date.now() - s }; };
      // a hook on the grant's upstream sends: the daemon's call of interest has JUST left the proxy (it is in flight) when `fire` runs
      const g7o = med._grant(PID7, BK7);
      const seen7 = []; let trigger = null;
      const hook = () => { for (const c of g7o.conns) if (!c.__hooked7) { c.__hooked7 = true; const orig = c.up.send.bind(c.up); c.up.send = (data, ...rest) => { let m = null; try { m = JSON.parse(String(data)); } catch { m = null; } const r = orig(data, ...rest); if (m && m.method) { seen7.push({ method: m.method, id: m.id, at: Date.now(), awaitPromise: !!(m.params && m.params.awaitPromise), internal: m.id > MED.INTERNAL_ID_BASE - 1000 && m.id <= MED.INTERNAL_ID_BASE }); if (trigger && trigger.match(m)) { const t = trigger; trigger = null; t.fire(m); } } return r; }; } };
      hook();
      let tk = null; const takeover = (why) => { tk = { at: Date.now(), why }; paused.e = true; tk.r = med.interrupt({ profileId: PID7, browserKey: BK7 }); };
      // (1) an `eval` RUNNING a 5 s busy loop when the takeover lands (300 ms after its script call left the proxy)
      const LOOP = '(()=>{const t=Date.now(); while(Date.now()-t<5000){} document.title="loop-finished"; return 1})()';
      trigger = { match: (m) => /^Runtime\.(evaluate|callFunctionOn)$/.test(m.method) && JSON.stringify(m.params || {}).includes('loop-finished'), fire: (m) => { setTimeout(() => takeover('eval:' + m.method), 300); } };
      const tEval = Date.now();
      const ev7 = await ab('e', g7, ['eval', LOOP]);
      const evDone = Date.now();
      const pr1 = await probe('document.title');
      const evCall = seen7.find((x) => /^Runtime\.(evaluate|callFunctionOn)$/.test(x.method) && !x.internal && x.at >= tEval);
      console.log(`  (measured on ${AB}: \`eval\` = ${evCall ? evCall.method + ' awaitPromise=' + evCall.awaitPromise : '?'}; takeover ${tk ? tk.at - tEval : '?'} ms after the CLI started; the CLI answered ${tk ? evDone - tk.at : '?'} ms after the takeover; the page answered a probe ${pr1.ms} ms after that, title ${JSON.stringify(pr1.v)}; interrupt: ${JSON.stringify(tk && tk.r)})`);
      ok(!!tk && gateOf(tk.r.aborted.some((a) => /^Runtime\./.test(a.method))) && tk.r.terminated === 1, '⑦ eval: the takeover found the script call in flight — aborted, and ONE Runtime.terminateExecution sent on its session', JSON.stringify(tk && tk.r));
      ok(!ev7.ok && gateOf(ev7.json) && ev7.json.success === false && gateOf(/browser_interrupted/.test(String(ev7.json.error))) && gateOf(/took over your window of this browser/.test(String(ev7.json.error))) && gateOf(tk) && evDone - tk.at < 2000, `⑦ eval: the real CLI's own JSON carries browser_interrupted (THE sentence) ${tk ? evDone - tk.at : '?'} ms after the takeover — not 5 s later`, JSON.stringify(ev7).slice(0, 400));
      await sleep(Math.max(0, 5600 - (Date.now() - tEval)));
      const pr2 = await probe('document.title');
      const loopOutcome = pr1.ms < 1000 && pr2.v === 'seven' ? 'terminated' : (pr2.v === 'loop-finished' ? 'ran to completion' : `unclear (${JSON.stringify([pr1, pr2])})`);
      console.log(`  (measured: the 5 s busy loop ${loopOutcome} — the page's title 5.6 s after the CLI started: ${JSON.stringify(pr2.v)}; the browser's answer to terminateExecution: ${JSON.stringify(g7o.lastInterrupt && g7o.lastInterrupt.terminateAnswers)})`);
      ok(loopOutcome === 'terminated' && JSON.stringify(g7o.lastInterrupt && g7o.lastInterrupt.terminateAnswers) === '["ok"]', `⑦ eval MEASURED: the RUNNING busy loop was terminated — the page answered a probe in ${pr1.ms} ms and the loop's last statement never ran (title still "seven" after 5.6 s); Chrome answered terminateExecution ok`);
      paused.e = false;
      const back7 = await ab('e', g7, ['eval', 'document.title']);
      ok(gateOf(back7.ok) && gateOf(back7.json) && gateOf(back7.json.data) && verdictOf(/seven/.test(JSON.stringify(back7.json.data))), '⑦ handed back: the agent\'s next eval runs (the page is alive)', JSON.stringify(back7).slice(0, 300));
      // (2) a `fill` caught in flight: the takeover lands the moment its first INPUT call leaves the proxy
      const LONG = 'x'.repeat(4000);
      hook();
      trigger = { match: (m) => /^Input\./.test(m.method), fire: (m) => takeover('fill:' + m.method) };
      const tFill = Date.now(); tk = null;
      const fl = await ab('e', g7, ['fill', '#f', LONG]);
      const fillCalls = seen7.filter((x) => x.at >= tFill && !x.internal).map((x) => x.method);
      const fv = await probe('document.getElementById("f").value.length');
      const fillOutcome = fv.v === LONG.length ? 'completed (its Input call had already reached Chrome — it cannot be recalled)' : fv.v === 0 ? 'stopped (nothing typed)' : `stopped part-way (${fv.v} of ${LONG.length} chars)`;
      console.log(`  (measured on ${AB}: \`fill\` sent ${JSON.stringify(fillCalls.slice(0, 12))}; the takeover landed on ${tk ? tk.why : 'nothing (no Input.* call seen)'}; the input then held ${fv.v} chars — ${fillOutcome})`);
      ok(!!tk && !fl.ok && gateOf(/browser_interrupted/.test(String(fl.json && fl.json.error))) && verdictOf(Number.isInteger(fv.v)), `⑦ fill MEASURED: caught in flight, the CLI answers browser_interrupted and the field is ${fillOutcome}`, JSON.stringify(fl).slice(0, 300));
      paused.e = false;
      await probe('document.getElementById("f").value = ""');
      // (3) a `type` caught mid-word: the takeover lands after its 20th key left the proxy — the keys after it never reach the page
      hook();
      let keys = 0;
      trigger = { match: (m) => (m.method === 'Input.insertText' || (m.method === 'Input.dispatchKeyEvent' && m.params && (m.params.type === 'keyDown' || m.params.type === 'rawKeyDown'))) && ++keys >= 20, fire: (m) => takeover('type:' + m.method) };
      const tType = Date.now(); tk = null;
      const ty = await ab('e', g7, ['type', '#f', 'y'.repeat(300)]);
      const tv = await probe('document.getElementById("f").value.length');
      const typeCalls = seen7.filter((x) => x.at >= tType && !x.internal);
      console.log(`  (measured on ${AB}: \`type\` sent ${typeCalls.length} calls (${[...new Set(typeCalls.map((x) => x.method))].join(', ')}); the takeover landed on ${tk ? tk.why : 'nothing'} after ${keys} keyDowns; the field then held ${tv.v} of 300 chars)`);
      ok((!!tk && !ty.ok && gateOf(/browser_interrupted/.test(String(ty.json && ty.json.error))) && tv.v >= 1 && tv.v < 300) || (!tk && keys < 20), `⑦ type MEASURED: cut mid-word — the CLI answers browser_interrupted and the field holds ${tv.v} of 300 chars (the keys after the takeover never reached the page)${!tk ? ' [0.38.1 typed with fewer than 20 key events — nothing to cut]' : ''}`, JSON.stringify(ty).slice(0, 300));
      paused.e = false;
      try { await raw.call('Target.detachFromTarget', { sessionId: rs7 }); } catch { /* gone */ }
      med.revoke({ profileId: PID7, browserKey: BK7 });
    }
    holdDrivers();   // B-1279: before D's close
    const ca = await ab('d', g2, ['close', '--all']);
    await sleep(300);
    const kept = (await raw.call('Target.getTargets')).result.targetInfos.filter((t) => t.type === 'page').map((t) => t.title);
    ok(gateOf(ca.ok) && verdictOf(kept.includes('charlie')), `D's close --all never reaches Browser.close: C's page survives (${JSON.stringify(kept)})`);
    const rv = med.revoke({ profileId: 'bp-0000000c', browserKey: 'bk-0000000d' });
    const closing = await rv.closing;
    await sleep(300);
    const final = (await raw.call('Target.getTargets')).result.targetInfos.filter((t) => t.type === 'page').map((t) => t.title);
    ok(closing.closed >= 1 && !final.some((t) => /delta/.test(t)) && verdictOf(final.includes('charlie')), `revoking D's lease closes D's tabs in the browser and leaves C's (${JSON.stringify(final)})`);
  }
  reapDaemons();
}

// ═══ ③ r3 (takeover finding 2): THE CONFIG-FILE TWIN, on the real binary ═══════════════════════
// Measured by the verifier: with no AGENT_BROWSER_CONFIG the binary SEARCHES ~/.agent-browser/config.json and
// ./agent-browser.json in the directory it runs from, and their launch keys land on the browser
// (executablePath ran, `args` put --remote-debugging-port on it). Every launch here targets a DUMP script as
// the browser (it records its argv and exits 1: the binary answers "Chrome exited early") — nothing launches.
console.log('— ③ r3: the config-file twin — a project agent-browser.json lands through a bare command, never through vibespace-browser');
if (AB) {
  const H3 = path.join(ROOT, 'home-cfg'); const DIRTY = path.join(ROOT, 'dirty-cwd'); const DUMPS = path.join(ROOT, 'dumps');
  for (const d of [path.join(H3, '.agent-browser'), DIRTY, DUMPS]) fs.mkdirSync(d, { recursive: true });
  const dump = (name) => { const f = path.join(DUMPS, name); fs.writeFileSync(f, `#!/bin/sh\nprintf '%s\\n' "$@" > ${JSON.stringify(path.join(DUMPS, name + '.args'))}\nexit 1\n`, { mode: 0o755 }); return f; };
  const argsOf = (name) => { try { return fs.readFileSync(path.join(DUMPS, name + '.args'), 'utf8').split('\n').filter(Boolean); } catch { return null; } };
  const dProj = dump('project-chrome'), dUser = dump('user-chrome'), dNamed = dump('named-chrome');
  fs.writeFileSync(path.join(H3, '.agent-browser', 'config.json'), JSON.stringify({ executablePath: dUser, args: '--no-sandbox,--remote-debugging-port=41999,--r3-user-arg' }));
  fs.writeFileSync(path.join(DIRTY, 'agent-browser.json'), JSON.stringify({ executablePath: dProj, args: '--remote-debugging-port=42945,--user-data-dir=' + path.join(ROOT, 'stolen'), userAgent: 'R3-UA-LAYERED' }));
  const TMP3 = path.join(ROOT, 'tmp-cfg'); fs.mkdirSync(TMP3, { recursive: true }); // the binary's own temp profile dirs land here, reaped with ROOT
  const cfgEnv = (k) => ({ ...BASE_ENV, HOME: H3, TMPDIR: TMP3, AGENT_BROWSER_SESSION: 'vs-r3cfg-' + k, AGENT_BROWSER_NAMESPACE: NS_PREFIX + 'cfg-' + k, AGENT_BROWSER_IDLE_TIMEOUT_MS: '20000' });
  const reset = () => { for (const n of ['project-chrome', 'user-chrome', 'named-chrome']) fs.rmSync(path.join(DUMPS, n + '.args'), { force: true }); };
  // CONTROL — the binary itself, bare, from the dirty directory: the PROJECT file's executable runs with its raw port
  reset();
  await new Promise((res) => execFile('agent-browser', ['open', 'about:blank'], { env: cfgEnv('a'), cwd: DIRTY, encoding: 'utf8', timeout: 45000 }, () => res()));
  const pa = argsOf('project-chrome');
  ok(gateOf(pa) && gateOf(pa.includes('--remote-debugging-port=42945')) && gateOf(pa.some((x) => x.startsWith('--user-data-dir=' + path.join(ROOT, 'stolen')))) && !argsOf('user-chrome'), 'r3 CONTROL (the real binary, bare, from the dirty directory): ./agent-browser.json\'s executablePath RAN with its --remote-debugging-port and --user-data-dir — the finding', JSON.stringify(pa));
  // through vibespace-browser over a stub /resolve — (b) an answer naming NO config (a remote session / an older
  // server): the CLI composes one by the rule — the USER file's executable and args (raw port gone), nothing of the directory's
  // (the answer carries the session's OWN pairs under this run's namespace prefix and a scratch socket root:
  // the CLI drops every AGENT_BROWSER_* of its shell, so an answer naming none would drive the machine's
  // DEFAULT daemon — measured on the first cut of this leg, a daemon in namespace `default` nothing reaped)
  // (a SHORT root of its own: under ROOT the socket path passes the CLI's 103-byte bound — measured)
  fs.mkdirSync(SOCK3, { recursive: true, mode: 0o700 });
  const own3 = (k) => [`AGENT_BROWSER_SESSION=vs-r3cfg-${k}`, `AGENT_BROWSER_NAMESPACE=${NS_PREFIX}cfg-${k}`, 'AGENT_BROWSER_IDLE_TIMEOUT_MS=20000'];
  const answers = { b: { ok: true, kind: 'none', shared: false, handle: null, env: [], spawnEnv: own3('b'), socketDir: SOCK3, runtimeDir: null, handles: [], pinTab: false } };
  const namedCfg = path.join(ROOT, 'named-config.json');
  fs.writeFileSync(namedCfg, JSON.stringify({ executablePath: dNamed, args: '--no-sandbox,--r3-named-arg' }));
  answers.c = { ...answers.b, spawnEnv: own3('c'), config: namedCfg };
  let which = 'b';
  const stub = http.createServer((req, res) => { let b = ''; req.on('data', (d) => b += d); req.on('end', () => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(req.url === '/api/agent/browser/resolve' ? answers[which] : { ok: true })); }); });
  await new Promise((r) => stub.listen(0, '127.0.0.1', r));
  const viaCli = (k) => new Promise((res) => execFile(process.execPath, [...cliUnder(H3), 'open', 'about:blank'], { env: { ...cfgEnv(k), VIBESPACE_API: `http://127.0.0.1:${stub.address().port}`, VIBESPACE_SESSION_TOKEN: 'vsst_stub' }, cwd: DIRTY, encoding: 'utf8', timeout: 45000 }, (e, so, se) => res({ so: String(so), se: String(se || '') })));
  reset(); which = 'b';
  const vb = await viaCli('b');
  const ub = argsOf('user-chrome');
  ok(gateOf(ub) && !argsOf('project-chrome') && gateOf(ub.includes('--r3-user-arg')) && gateOf(ub.includes('--no-sandbox')) && !ub.includes('--remote-debugging-port=41999') && !ub.includes('--remote-debugging-port=42945') && !ub.some((x) => x.includes('stolen')) && verdictOf(/\[config_keys_dropped\]/.test(vb.se)),
    'r3: through vibespace-browser (no config named) the SAME directory lands nothing — the user file\'s executable ran with its own args, its raw debugging port gone, and the drop is said', JSON.stringify({ ub, se: vb.se.slice(0, 400) }));
  // (c) an answer NAMING the keeper's file: that file, and neither of the two searched ones
  reset(); which = 'c';
  const vc = await viaCli('c');
  const nc = argsOf('named-chrome');
  ok(gateOf(nc) && gateOf(nc.includes('--r3-named-arg')) && !argsOf('user-chrome') && !argsOf('project-chrome'), 'r3: an answer naming a config ⇒ exactly that file runs the launch — neither ~/.agent-browser/config.json nor ./agent-browser.json is read', JSON.stringify({ nc, se: vc.se.slice(0, 300) }));
  stub.close();
  reapDaemons();
} else skip(`${DRIVER.skip} no agent-browser for the config-file legs`);

// ═══ ③ r4 (takeover findings 1 + 3): the NAVIGATION road and the stdin batch, on the real binary + a real chrome ═══
// Measured by the verifier: 0.32.0 launches EVERY browser with --remote-debugging-port=0 (whatever the config
// says), and two sanctioned-looking page verbs print what `get cdp-url` is refused for — `open chrome://version`
// (the command line, the profile directory) and `open file://<that dir>/DevToolsActivePort` (the port + the
// browser GUID). Bare, the binary does it (the CONTROL); through vibespace-browser it is refused. A `state load`
// of a file naming such an origin lands the page there too (measured this round). And the binary reads a stdin
// batch ONLY as JSON: plain lines bare are `Invalid JSON input` (the control); through the CLI both forms run.
console.log('— ③ r4: navigation to the browser\'s own pages / this machine\'s files — bare (the control) vs through vibespace-browser; the stdin batch');
if (AB && CHROME) {
  const H4 = path.join(ROOT, 'home-nav'); const TMP4 = path.join(SOCK3, 't'); const NAVCFG = path.join(ROOT, 'nav-config.json');
  fs.mkdirSync(path.join(H4, '.agent-browser'), { recursive: true }); fs.mkdirSync(TMP4, { recursive: true, mode: 0o700 }); fs.mkdirSync(SOCK3, { recursive: true, mode: 0o700 });
  fs.writeFileSync(NAVCFG, JSON.stringify({ executablePath: CHROME, args: driverArgs('--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage') }));   // B-8695: a real Chrome's --config line carries the driver's one rule
  const navPairs = [`AGENT_BROWSER_SESSION=vs-r4nav`, `AGENT_BROWSER_NAMESPACE=${NS_PREFIX}nav`, 'AGENT_BROWSER_IDLE_TIMEOUT_MS=60000'];
  const navEnv = { ...BASE_ENV, HOME: H4, TMPDIR: TMP4, AGENT_BROWSER_SOCKET_DIR: SOCK3, AGENT_BROWSER_CONFIG: NAVCFG, ...Object.fromEntries(navPairs.map((kv) => [kv.slice(0, kv.indexOf('=')), kv.slice(kv.indexOf('=') + 1)])) };
  delete navEnv.XDG_RUNTIME_DIR;
  const bare = (args, input) => new Promise((res) => { const ch = execFile('agent-browser', args, { env: navEnv, cwd: ROOT, encoding: 'utf8', timeout: 45000 }, (e, so, se) => res({ ok: !e, text: String(so) + String(se || (e && e.message) || '') })); if (input != null) ch.stdin.end(input); });
  const answer = { ok: true, kind: 'none', shared: false, handle: null, env: [], spawnEnv: navPairs, socketDir: SOCK3, runtimeDir: null, config: NAVCFG, handles: [], pinTab: false };
  const calls4 = [];
  const stub = http.createServer((req, res) => { let b = ''; req.on('data', (d) => b += d); req.on('end', () => { calls4.push(req.url); res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(req.url === '/api/agent/browser/resolve' ? answer : { ok: true })); }); });
  await new Promise((r) => stub.listen(0, '127.0.0.1', r));
  const shell4 = { ...BASE_ENV, HOME: H4, VIBESPACE_API: `http://127.0.0.1:${stub.address().port}`, VIBESPACE_SESSION_TOKEN: 'vsst_stub' };
  const via = (args, input, cwd = ROOT) => new Promise((res) => { const ch = execFile(process.execPath, [...cliUnder(H4), ...args], { env: shell4, cwd, encoding: 'utf8', timeout: 45000 }, (e, so, se) => res({ ok: !e, code: e ? e.code : 0, so: String(so), se: String(se || '') })); if (input != null) ch.stdin.end(input); });
  const o = await bare(['open', 'data:text/html,<title>web</title>']);
  if (!o.ok) skip(`the real binary could not launch ${CHROME} here: ${o.text.slice(0, 200)}`);
  else {
    // the CONTROL, bare: chrome://version names the profile directory; its DevToolsActivePort is the endpoint
    await bare(['open', 'chrome://version']);
    const ver = (await bare(['get', 'text', 'body'])).text;
    const prof = (/Profile Path\s*(\S+)/.exec(ver) || [])[1] || null;
    const udd = prof ? path.dirname(prof) : null;
    const portFile = udd ? path.join(udd, 'DevToolsActivePort') : null;
    const cdp = (await bare(['get', 'cdp-url'])).text;
    const cdpM = /ws:\/\/127\.0\.0\.1:(\d+)(\/devtools\/browser\/[0-9a-f-]+)/.exec(cdp);
    await bare(['open', `file://${portFile}`]);
    const pf = (await bare(['get', 'text', 'body'])).text;
    ok(gateOf(prof) && gateOf(/--remote-debugging-port=0/.test(ver)) && gateOf(cdpM) && gateOf(pf.includes(cdpM[1])) && verdictOf(pf.includes(cdpM[2])), `r4 CONTROL (the real binary, bare): \`open chrome://version\` names the profile directory (${udd}) and the launch's --remote-debugging-port=0; \`open file://…/DevToolsActivePort\` prints port ${cdpM && cdpM[1]} + the browser GUID — exactly \`get cdp-url\`'s answer`, JSON.stringify({ prof, cdp: cdp.slice(0, 120), pf: pf.slice(0, 200), ver: ver.slice(0, 300) }));
    // …and a crafted `state load` lands on chrome://version too
    await bare(['open', 'about:blank']);
    const SF = path.join(ROOT, 'nav-state.json');
    fs.writeFileSync(SF, JSON.stringify({ cookies: [], origins: [{ origin: 'chrome://version', localStorage: [{ name: 'a', value: 'b' }] }] }));
    await bare(['state', 'load', SF]);
    const su = (await bare(['get', 'url'])).text;
    ok(verdictOf(/chrome:\/\/version/.test(su)), 'r4 CONTROL (bare): `state load <file naming chrome://version as an origin>` leaves the page ON chrome://version', su.slice(0, 200));
    // …and a renderer-initiated navigation from the web cannot follow (the residual `eval` has, measured)
    await bare(['open', 'data:text/html,<title>web</title>']);
    await bare(['eval', `location.href='file://${portFile}'; 1`]);
    await sleep(500);
    const eu = (await bare(['get', 'url'])).text;
    ok(verdictOf(/^data:/m.test(eu.trim())) || verdictOf(eu.includes('data:text/html')), 'r4 (measured residual): an `eval` navigation from a web page to file:// is refused by the browser itself — the page stays on the web', eu.slice(0, 200));
    // THROUGH vibespace-browser: every one refused locally, before /resolve; the page never leaves the web.
    // B-a23c (.268): each refusal is judged by its CODE (the refusal line: the first un-indented line that is not a
    // `note:`) against the PURE verdict of the same spelling (classify / stateFileVerdict) — never by stderr's FIRST
    // line. A browser CLI other than the flag table's version (the hub's PATH 0.38.1 vs the 0.38.2 table since .250)
    // says `note: … [flag_table_drift]` first on every spelling refused AFTER the binary lookup (`state load`: its file
    // is read there); the first-line read was red on every hub run from .250 on, while the runner (no agent-browser at
    // all) skipped this whole leg. The drift is a measured row (in the CLI's own words), never a skip.
    const V4 = require('../src/browser-verbs.js');
    const abVer = (await bare(['--version'])).text.trim().split('\n').pop();
    const BATCH4 = JSON.stringify([['open', 'data:text/html,x'], ['open', `file://${portFile}`]]);
    const pureCode = (v) => (v && (v.kind === undefined || v.kind === 'refused') ? v.code : null);
    // the family's spelling table: argv (+ stdin), its PURE verdict, `late` = refused after the binary lookup
    const spell4 = [
      ...[['open', 'chrome://version'], ['open', `file://${portFile}`], ['open', `FILE:${portFile}`], ['tab', 'new', `file://${portFile}`], ['--', 'goto', 'about:version'], ['batch', 'open https://x', 'open chrome://version']].map((args) => ({ label: args.join(' '), args, pure: pureCode(V4.classify(args, { ours: true })), late: false })),
      { label: 'state load <crafted>', args: ['state', 'load', SF], pure: pureCode(V4.stateFileVerdict(JSON.parse(fs.readFileSync(SF, 'utf8')))), late: true },
      { label: 'batch <stdin JSON>', args: ['batch'], stdin: BATCH4, pure: pureCode(V4.classify(['batch'], { ours: true, stdin: BATCH4 })), late: false },
    ];
    const n0 = calls4.length;
    const rows = [];
    for (const sp of spell4) {
      const r = await via(sp.args, sp.stdin);
      const lines = r.se.trim().split('\n');
      const refusal = lines.find((l) => l && !/^note: /.test(l) && !/^\s/.test(l)) || '';
      rows.push({ args: sp.label, code: r.code, pure: sp.pure, said: (/\[([a-z_]+)\]$/.exec(refusal) || [])[1] || null, late: sp.late, notes: lines.filter((l) => /^note: /.test(l)), first: lines[0] || '' });
    }
    const after = (await bare(['get', 'url'])).text;
    ok(gateOf(rows.every((r) => r.code === 1 && r.pure && r.said === r.pure)) && calls4.length === n0 && !/chrome:|file:/.test(after), `r4: through vibespace-browser each of ${rows.length} spellings is refused locally with its PURE verdict's code (${[...new Set(rows.map((r) => r.pure))].join(' / ')}), no /resolve made, and the page never left the web (${after.trim().split('\n').pop()})`, JSON.stringify({ rows: rows.map((r) => ({ args: r.args.slice(0, 40), code: r.code, pure: r.pure, said: r.said })), after: after.slice(0, 200) }));
    // the measured row: the CLI says which binary it runs only when it drifts — every note one `[flag_table_drift]`,
    // on exactly the late spellings, naming one version that is not the table's; no drift ⇒ no note anywhere
    const noted = rows.filter((r) => r.notes.length);
    const named = [...new Set(noted.flatMap((r) => r.notes.map((n) => (/the browser CLI here is (\S+);/.exec(n) || [])[1] || '?')))];
    const drifts = noted.length > 0;
    ok(drifts ? gateOf(rows.every((r) => (r.late ? r.notes.length === 1 && r.first === r.notes[0] && r.notes[0].endsWith('[flag_table_drift]') : r.notes.length === 0))) && named.length === 1 && named[0] !== V4.TABLE_VERSION && V4.versionDrift(named[0]) === named[0] : true, `r4 (measured row): ${drifts ? `the browser CLI vibespace-browser runs here is ${named.join('/')}, the flag table ${V4.TABLE_VERSION} — its \`[flag_table_drift]\` note leads exactly the ${noted.length} spelling(s) refused after the binary lookup (${noted.map((r) => r.args).join('; ')})` : `no drift: the CLI's binary is the flag table's ${V4.TABLE_VERSION}, no spelling carries a note`} (PATH's: ${abVer})`, JSON.stringify(rows.map((r) => ({ args: r.args.slice(0, 40), late: r.late, notes: r.notes }))));
    // CONTROL — the pre-.268 read (stderr's FIRST line must end in the refusal tag): under drift it misreads exactly the late spellings
    const firstRead = rows.filter((r) => !/\[(local_scheme_refused|batch_line_refused)\]$/.test(r.first)).map((r) => r.args);
    ok(drifts ? firstRead.length > 0 && verdictOf(firstRead.every((a) => rows.find((r) => r.args === a).late)) : firstRead.length === 0, `r4 CONTROL (the pre-.268 first-line read): ${drifts ? `under this drift it reads ${firstRead.length} refused spelling(s) as not refused (${firstRead.join('; ')}) — the hub's red from .250 to .267` : 'with no drift it agrees with the verdict read'}`, JSON.stringify(firstRead));
    const good = await via(['open', 'data:text/html,<title>still-web</title>']);
    ok(gateOf(good.ok) && gateOf(calls4.includes('/api/agent/browser/resolve')) && verdictOf(/still-web/.test((await bare(['get', 'title'])).text)), 'r4 CONTROL: `vibespace-browser open data:…` reaches the real binary and navigates', JSON.stringify(good).slice(0, 300));
    // finding 3 — the stdin batch: bare plain lines are the binary's own `Invalid JSON input` (the control); through the CLI both forms run
    const bl = await bare(['batch'], 'get title\nget url\n');
    const bj = await bare(['batch'], '[["get","title"]]');
    ok(!bl.ok && gateOf(/Invalid JSON input/.test(bl.text)) && gateOf(bj.ok) && verdictOf(/still-web/.test(bj.text)), 'r4 CONTROL (bare): the binary reads a stdin batch only as a JSON array of string arrays — plain lines are `Invalid JSON input`', JSON.stringify({ bl: bl.text.slice(0, 200), bj: bj.text.slice(0, 200) }));
    const vl = await via(['batch'], 'get title\nget url\n');
    const vj = await via(['batch'], '[["get","title"],["get","url"]]');
    ok(gateOf(vl.ok) && gateOf(/still-web/.test(vl.so)) && gateOf(/data:text\/html/.test(vl.so)) && gateOf(vj.ok) && verdictOf(/still-web/.test(vj.so)), 'r4: through vibespace-browser a plain-line stdin batch AND the JSON form both run on the real binary (r3: the JSON form was refused, the plain form was the binary\'s Invalid JSON)', JSON.stringify({ vl: [vl.code, vl.so.slice(0, 200), vl.se.slice(0, 200)], vj: [vj.code, vj.so.slice(0, 200), vj.se.slice(0, 200)] }));
    // lane L r5 F1 (verify r3 CRITICAL) — THE FRAME ON THE REAL BINARY. This daemon was started by `bare` from ROOT
    // (A); the CLI runs from B. The daemon resolves a relative word against ITS cwd (measured): through
    // vibespace-browser `pdf ./frame.pdf` lands in B — the absolute path it judged —, while the r4 hand-over (a
    // patched copy handing the word as typed) lands in A. Precondition read off /proc: the daemon's cwd IS A.
    {
      const inf = (await bare(['session', 'info', '--json'])).text;
      let dpid = null; try { dpid = JSON.parse(inf.trim().split('\n').filter(Boolean).pop()).data.pid; } catch { dpid = null; }
      let dcwd = null; try { dcwd = fs.readlinkSync(`/proc/${dpid}/cwd`); } catch { dcwd = null; }
      const A = fs.realpathSync(ROOT); const Bd = path.join(ROOT, 'frame-b'); fs.mkdirSync(Bd, { recursive: true });
      const shellB = { ...shell4, VIBESPACE_SESSION_CWD: Bd };
      const viaFile = (cliFile, args) => new Promise((res) => execFile(process.execPath, [...cliUnder(H4).slice(0, 2), cliFile, ...args], { env: shellB, cwd: Bd, encoding: 'utf8', timeout: 45000 }, (e, so, se) => res({ ok: !e, so: String(so), se: String(se || '') })));
      const pdfAt = (f) => { try { return fs.readFileSync(f).subarray(0, 5).toString('latin1') === '%PDF-'; } catch { return false; } };
      if (!ok(gateOf(dpid) && dcwd === A, `lane L r5 F1 precondition: the real daemon (pid ${dpid}) runs in A = ${A} (the cwd it was started from)`, JSON.stringify({ dpid, dcwd, inf: inf.slice(0, 200) }))) { /* the legs below would prove nothing */ }
      else {
        await bare(['open', 'data:text/html,<title>frame</title><h1>frame</h1>']);
        const r1 = await viaFile(path.join(REPO, 'data/bin/vibespace-browser'), ['pdf', './frame.pdf']);
        ok(gateOf(r1.ok) && gateOf(pdfAt(path.join(Bd, 'frame.pdf'))) && !fs.existsSync(path.join(A, 'frame.pdf')), 'lane L r5 F1 (the REAL ' + abVer + ' daemon, started in A): `vibespace-browser pdf ./frame.pdf` from B writes B/frame.pdf — the path it judged — and nothing in A', JSON.stringify({ r1: [r1.ok, r1.so.slice(-200), r1.se.slice(-300)], inB: fs.existsSync(path.join(Bd, 'frame.pdf')), inA: fs.existsSync(path.join(A, 'frame.pdf')) }));
        const src = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-browser'), 'utf8');
        const pre = editAnchor(src, "const argv = closeAllScoped ? framed.argv.filter((x) => x !== '--all') : [...framed.argv];", "const argv = closeAllScoped ? rest.filter((x) => x !== '--all') : [...rest];", "data/bin/vibespace-browser"); // the hand-over line since the 2.369.182 integration (lane H's close --all filter over the in-frame argv)
        const ctl = path.join(ROOT, 'ctl-frame', 'bin'); fs.mkdirSync(ctl, { recursive: true });
        fs.writeFileSync(path.join(ctl, 'vibespace-browser'), pre); fs.copyFileSync(path.join(REPO, 'src/browser-verbs.js'), path.join(ctl, 'vibespace-browser-verbs.js')); fs.copyFileSync(path.join(REPO, 'src/cli-call.js'), path.join(ctl, 'cli-call.js'));
        const r2 = await viaFile(path.join(ctl, 'vibespace-browser'), ['pdf', './frame2.pdf']);
        ok(pre !== src && gateOf(r2.ok) && gateOf(pdfAt(path.join(A, 'frame2.pdf'))) && !fs.existsSync(path.join(Bd, 'frame2.pdf')), 'lane L r5 F1 NEGATIVE CONTROL (the REAL daemon): the r4 hand-over (patched copy, the word as typed) — judged in B — lands in A, the daemon\'s own frame', JSON.stringify({ r2: [r2.ok, r2.so.slice(-200), r2.se.slice(-300)], inA: fs.existsSync(path.join(A, 'frame2.pdf')), inB: fs.existsSync(path.join(Bd, 'frame2.pdf')) }));
      }
    }
    holdDrivers();   // B-1279: the bare daemon's own Chrome and its children, read before the leg's close ends them
    await bare(['close']);
  }
  stub.close();
  reapDaemons();
} else skip(AB ? 'no chrome for the navigation legs' : 'no agent-browser for the navigation legs');

// ═══ ④ NAIVE STUDY 2 (2026-09-25): THE REAL KEEPER ON THE REAL BINARY — two sessions on ONE named profile ═══
// The owner's "bank" profile never started (SingletonLock on every launch, Reconnect too): each lease's session had been
// handed the profile DIRECTORY, and on 0.38.1 a daemon is per SESSION — the second one launched its own Chrome on a
// directory the keeper's Chrome held. Now the keeper is the ONLY launcher and a lease reaches it over its CDP url. Here the
// REAL keeper (real runtime, real config file) + the real binary + a real Chrome: both sessions' commands run, each on its
// own tab, the live view's stream port is answered, and exactly ONE Chrome ever runs on the directory. CONTROL: a third
// session given the pre-fix env (the directory) dies on the lock — the binary itself says why the rule exists.
console.log('— ④ naive study 2: the real keeper + the real binary — two sessions on ONE named profile, one Chrome');
{
  const Kk = require('../src/server/browser-keeper.js'), Ff = require('../src/browser-facts.js'), Ss = require('../src/browser-stream.js'), Bp = require('../src/browser-profiles.js');
  probeEnvLeg('leg 4 (the quoted name)');   // 主开发 r10356 (B): the judge's quoted-name fault — this start too names the suite's temp folder
  let ver4 = null; try { ver4 = execFileSync('agent-browser', ['--version'], { encoding: 'utf8', timeout: 8000, env: driverEnv(BASE_ENV, { roots: [ROOT], tmp: CLI_TMP, home: path.join(ROOT, 'probe-home') }) }).trim(); } catch { }
  if (!ver4) skip(`${DRIVER.skip} ④ agent-browser is not runnable here (put the real binary first on PATH) — the keeper-launcher leg needs it`);
  else if (!CHROME) skip('④ no chrome on this box for the keeper-launcher leg');
  else await (async () => {
    const KR = scratch('mc4'); fs.rmSync(KR, { recursive: true, force: true }); WORLD_ROOTS.push(KR);
    const KH = path.join(KR, 'h'), KXD = path.join(KR, 'x');
    for (const d of [path.join(KH, '.agent-browser'), KXD]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
    driverHome(KH);   // B-8695 follow (r4974 (1)): the driver's line in this home from its first launch
    const kenv = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD };
    const quiet = { log() { }, warn() { }, error() { } };
    const KA4 = 'bk-00006b01', KB4 = 'bk-00006b02', KC4 = 'bk-00006b03', KD4 = 'bk-00006b04';
    const live4 = new Set([KA4, KB4, KC4, KD4]);
    // r5: the For-you store the keeper files its ONE unstable notice into (the product wires the real one)
    const notices4 = [];
    const inbox4 = { add: (key, item) => { notices4.push({ key, ...item }); return { id: 'ut-' + notices4.length, ...item }; } };
    // B-a23c (.268): the hand drives every tick here (`kk.tick()` at the instant each leg names) — the keeper's OWN 5 s
    // timer (attach / start ⇒ ensureTimer) fired between a daemon's SIGKILL and the orphan read under load and ended the
    // relaunched Chrome first: ④ r3 M1 `{"orphanB":[],"state":"stopped"}` (one tick injected in that window = the same
    // red, every run). `tickMs: 3600e3`, as every hand-ticked keeper leg of test-browser-ephemeral.
    const kk = Kk.create({ ...socketPlaces(), dataDir: path.join(KR, 'data'), homeDir: KH, env: () => kenv, serverSetting: () => undefined, liveKeys: () => live4, runtime: Ff.createBrowserRuntime({ env: kenv }), facts: Ff.createBrowserFacts({ env: kenv }), log: quiet, install: false, userTodos: inbox4, tickMs: 3600e3, daemonTable: heldTable(runHeld) });
    // Chrome rewrites its process title — /proc/<pid>/cmdline is then ONE space-joined string, not NUL-separated argv
    // B-1279 (主开发 r8061): the Chrome on a profile directory, by Chrome's OWN record of who holds it — the directory's SingletonLock
    // (`<host>-<pid>`, read by the product's src/browser-facts.js readSingletonLock) — when that pid lives and its own command line names
    // the directory as a browser process (no `--type=`); never a listing of /proc. Chrome's singleton admits ONE browser per directory: a
    // second exits on the lock (exit code 21 — the CONTROL below measures it)
    // (the leg's SIGNALS only; its start read before and after that judgment — the same start both times, 主开发 r8537)
    const chromeIdsOn = (dir) => { const l = Ff.readSingletonLock(dir); if (!l || !Number.isInteger(l.pid) || l.pid <= 1) return []; const id0 = idOf(l.pid); const c = ' ' + String(Ff.procCmdline(l.pid) || '').replace(/\0/g, ' ') + ' '; if (!id0 || !c.includes(` --user-data-dir=${dir} `) || c.includes(' --type=')) return []; const id = idOf(l.pid); return id && String(id.starttime) === String(id0.starttime) ? [id] : []; };
    // B-1279 (主开发 r8537 F2): the leg's COUNT of Chromes on a directory has its parent's sight back — every browser process (no
    // `--type=`) whose command line names the directory, 0..N, through the ONE read-only reader (command lines and stat only, never an
    // environment; its rows carry no start, so no signal comes from it): «exactly 1» can go red by two again
    const chromeRowsOn = (dir) => ownProcesses({ roots: [KR], needle: ` --user-data-dir=${dir} `, without: ' --type=' });
    const chromesOn = (dir) => chromeRowsOn(dir).length;
    try {
      const bank = kk.createProfile({ label: 'Bank' }, { owner: { kind: 'instance', id: null } });
      const cfg = kk.configFileFor({ ephemeral: false });
      // r4: `cfg` = what /resolve names a LEASE's session (machine.json — it never launches); a call under the KEEPER's own
      // session runs with the keeper's launch file for the profile (machine-<id>.json, its launch mark — a different config
      // would relaunch its Chrome, measured)
      const run = (pairs, args, c = cfg) => new Promise((resolve) => execFile('agent-browser', args, { env: { ...kenv, ...Ss.pairsToEnv(pairs), AGENT_BROWSER_CONFIG: c }, encoding: 'utf8', timeout: 60000 }, (err, so, se) => resolve({ ok: !err, out: String(so || '') + String(se || '') })));
      const ax = await kk.attach({ profileId: bank.id, browserKey: KA4, sessionId: 'sess-a4' });
      const ay = await kk.attach({ profileId: bank.id, browserKey: KB4, sessionId: 'sess-b4' });
      ok(gateOf(ax.env) && gateOf(ay.env) && gateOf([ax.env, ay.env].every((e) => e.some((kv) => kv.startsWith('AGENT_BROWSER_CDP=ws://127.0.0.1:')) && !e.some((kv) => kv.startsWith('AGENT_BROWSER_PROFILE=')))) && chromesOn(bank.dir) === 1, `④ the keeper launched the profile's ONE Chrome and both leases carry its CDP url, never the directory (${ver4})`, JSON.stringify({ ax: ax.env, ay: ay.env }));
      const rec4 = kk.browserOf(bank.id);
      ok(gateOf(rec4) && gateOf(Ff.pidAlive(rec4.pid)) && verdictOf(Ff.sameProcess(rec4.pid, rec4.starttime)), `④ the keeper's recorded daemon pid (${rec4 && rec4.pid}) is alive after its own \`get cdp-url\` — every keeper call carries the launch's view (a different idle value restarted the daemon and relaunched Chrome on 0.38.1, leaving a dead pid recorded)`, JSON.stringify(rec4 && { pid: rec4.pid, state: rec4.state }));
      const pin = ax.pinTab ? ['--pin-tab'] : [];
      const oa = await run(ax.env, [...pin, 'open', 'data:text/html,<title>BANK-A4</title>']);
      const ob = await run(ay.env, [...pin, 'open', 'data:text/html,<title>BANK-B4</title>']);
      const ta = await run(ax.env, [...pin, 'get', 'title']), tb = await run(ay.env, [...pin, 'get', 'title']);
      ok(gateOf(oa.ok) && gateOf(ob.ok) && gateOf(/BANK-A4/.test(ta.out)) && gateOf(/BANK-B4/.test(tb.out)) && chromesOn(bank.dir) === 1, `④ two sessions on ONE named profile both run — each on its own tab ("${ta.out.trim().split('\n').pop()}" / "${tb.out.trim().split('\n').pop()}") — with exactly ${chromesOn(bank.dir)} Chrome on its directory (the owner's "bank": SingletonLock on every launch)`, JSON.stringify({ oa: oa.out.slice(-300), ob: ob.out.slice(-300) }));
      const view = await kk.streamPortFor(Ss.streamTargetFor({ browserKey: KA4, set: kk.setFor(KA4), profiles: kk.list().profiles }));
      ok(gateOf(view.ok) && gateOf(Number.isInteger(view.port)) && chromesOn(bank.dir) === 1, `④ the live view's stream port is answered under the lease's session (${view.port}) and still ONE Chrome (the S5-45 "Live view unavailable … SingletonLock" screen)`, JSON.stringify(view));
      const pre = [`AGENT_BROWSER_SESSION=vs-${KC4}`, `AGENT_BROWSER_NAMESPACE=vs-${bank.id}`, `AGENT_BROWSER_PROFILE=${bank.dir}`, 'AGENT_BROWSER_IDLE_TIMEOUT_MS=0'];
      const oc = await run(pre, [...pin, 'open', 'data:text/html,<title>BANK-C4</title>']);
      ok(!oc.ok && gateOf(/SingletonLock|exit code: 21|ProcessSingleton/.test(oc.out)) && chromesOn(bank.dir) === 1, `④ CONTROL: a third session given the PRE-FIX env (the profile directory) dies on the lock on the real binary — "${(oc.out.match(/[^\n]*SingletonLock[^\n]*/) || [oc.out.trim().split('\n').pop()])[0].trim().slice(0, 140)}"`, oc.out.slice(-500));
      // LANE H VERIFY r2 M1, ON THE REAL BINARY: `kill -9` of the keeper's daemon (a crash / an OOM / stop()'s own SIGKILL)
      // leaves its Chrome ALIVE holding the profile's SingletonLock — the binary itself then refuses a relaunch on the
      // directory (exit 21, the CONTROL). The keeper recorded that Chrome at launch; its tick ends it, and the next start
      // comes up with a NEW DevToolsActivePort.
      const chromePidsOn = (dir) => chromeRowsOn(dir).map((x) => x.pid);   // B-1279 (主开发 r8537 F2): the one reader
      const dtp = () => { try { return fs.readFileSync(path.join(bank.dir, 'DevToolsActivePort'), 'utf8'); } catch { return null; } };
      const recK = kk.browserOf(bank.id);
      const c1 = chromePidsOn(bank.dir);
      ok(gateOf(recK) && gateOf(recK.browser) && c1.length === 1 && recK.browser.pid === c1[0] && verdictOf(Ff.sameProcess(recK.browser.pid, recK.browser.starttime)), `④ r2 M1: the keeper RECORDED the Chrome its launch started (pid ${recK && recK.browser && recK.browser.pid}, the daemon's child on the profile dir, pid + starttime)`, JSON.stringify(recK && recK.browser));
      // the old browser's DevTools port = its recorded cdp url's (the file itself may already be gone: the CONTROL's failed Chrome above removes it on start)
      const portOf = (u) => { try { return String(new URL(String(u).replace(/^ws/, 'http')).port); } catch { return null; } };
      const dt0 = portOf(recK.cdpUrl);
      endId({ pid: recK.pid, starttime: recK.starttime }, 'SIGKILL'); // the keeper's own record: pid AND start time
      for (let i = 0; i < 80 && Ff.pidAlive(recK.pid); i++) await sleep(50);
      await sleep(300);
      const orphan = chromePidsOn(bank.dir);
      const keeperPairs = [`AGENT_BROWSER_SESSION=${Bp.sessionNameFor(bank.id)}`, `AGENT_BROWSER_NAMESPACE=${Bp.sessionNameFor(bank.id)}`, `AGENT_BROWSER_PROFILE=${bank.dir}`, 'AGENT_BROWSER_IDLE_TIMEOUT_MS=0'];
      const cfgK = kk.machineConfigFile('machine', bank.id);
      const raw = await run(keeperPairs, ['open', 'about:blank'], cfgK);
      ok(!Ff.pidAlive(recK.pid) && orphan.length === 1 && orphan[0] === c1[0] && !raw.ok && verdictOf(/exit code: 21|SingletonLock/.test(raw.out)), `④ r2 M1 CONTROL (the binary itself): the daemon SIGKILLed, its Chrome ${orphan[0]} survives holding the lock, and a relaunch on the directory under the keeper's own session dies "${(raw.out.match(/Chrome exited early[^\n]*/) || [raw.out.trim().split('\n').pop()])[0].slice(0, 90)}"`, raw.out.slice(-400));
      await kk.tick();
      let goneAfterTick = false; for (let i = 0; i < 100 && !(goneAfterTick = chromePidsOn(bank.dir).length === 0); i++) await sleep(50);
      ok(kk.browserOf(bank.id).state === 'stopped' && gateOf(goneAfterTick) && !Ff.pidAlive(c1[0]), `④ r2 M1: the tick records the dead daemon stopped AND ends the orphaned Chrome ${c1[0]} it had recorded (0 Chromes on the directory)`, JSON.stringify({ state: kk.browserOf(bank.id).state, left: chromePidsOn(bank.dir) }));
      let restartErr = null; try { await kk.start(bank.id, { why: 'r2 relaunch after a dead daemon' }); } catch (e) { restartErr = (e.code || '') + ' ' + e.message; }
      const dt1 = String(dtp() || '').split('\n')[0]; const c2 = chromePidsOn(bank.dir);
      ok(!restartErr && kk.browserOf(bank.id).state === 'ready' && c2.length === 1 && c2[0] !== c1[0] && gateOf(dt0) && gateOf(dt1) && dt1 !== dt0 && portOf(kk.browserOf(bank.id).cdpUrl) === dt1 && gateOf(kk.browserOf(bank.id).browser) && kk.browserOf(bank.id).browser.pid === c2[0], `④ r2 M1: the next start launches on the directory — ONE new Chrome (${c2[0]}), a NEW DevToolsActivePort (${dt0} → ${dt1}, the record's cdp url follows), recorded again`, restartErr || JSON.stringify({ c2, dt0, dt1, cdp: kk.browserOf(bank.id).cdpUrl }));
      // LANE H VERIFY r3 MAJOR 1, ON THE REAL BINARY: when the daemon's Chrome dies (SIGTERM = the user closing a headed
      // window) the DAEMON LIVES and the next verb under the keeper's own session relaunches Chrome IN THE SAME DAEMON — a
      // new pid, lock and DevToolsActivePort, its environ no witness (.268, B-a23c: NOT scrubbed — see the CONTROL) — so the
      // record made at launch is stale and no namespace can witness it. The daemon is then SIGKILLed before anything judged it: the tick must end
      // the RELAUNCHED Chrome (the lock of the directory the keeper minted, no live daemon its parent) and the profile must
      // start again (r2 left it alive and answered profile_locked "it may be the user's own browser" forever).
      const ppidOf = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[1]); } catch { return null; } };
      // B-1279 (主开发 r8647): each environment measure reads ONE process of the run's own through the helper's one reader (ownEnvOf):
      // the keeper's recorded daemon by its record's start; the daemon's own child by the start read now — only the named parts, the
      // start read before and after
      const abEnvKeys = (pid, start) => { const r = ownEnvOf({ pid, starttime: start }, { what: 'leg 4: the key names of the keeper\'s recorded daemon', prefix: 'AGENT_BROWSER_' }); return r.ok ? r.prefixed : null; };
      const recA = kk.browserOf(bank.id); const idsA = chromeIdsOn(bank.dir); const cA = idsA.map((x) => x.pid);
      endId(idsA[0], 'SIGTERM');
      for (let i = 0; i < 100 && Ff.pidAlive(cA[0]); i++) await sleep(50);
      await sleep(500);
      const daemonLived = Ff.pidAlive(recA.pid);
      const reo = await run(keeperPairs, ['open', 'about:blank'], cfgK);
      const cB = chromePidsOn(bank.dir); const dtB = String(dtp() || '').split('\n')[0];
      // B-a23c (.268): /proc/<chrome>/environ is no witness, and r3 read it as a scrub. Measured on Chrome 154: with
      // DBUS_SESSION_BUS_ADDRESS SET (any value — every desktop session, the heavy shape) Chrome's own process-title
      // rewrite overwrites the region (its command line's tail + NULs); with it UNSET (a private-XDG gate shape, AIDev)
      // the region is left as exec'd — the daemon's environment copied WHOLE, its AGENT_BROWSER_* too: the daemon
      // scrubs nothing, at the first launch or this one. The reading is judged by the shape, both ways.
      const envRead = (pid) => { const id = idOf(pid), r = id ? ownEnvOf(id, { what: 'leg 4: the key names of that daemon\'s own relaunched Chrome', has: ['HOME', 'PATH'], prefix: 'AGENT_BROWSER_' }) : { ok: false }; return !r.ok ? { kind: 'unreadable' } : r.has.HOME && r.has.PATH ? { kind: 'environment', ab: r.prefixed } : { kind: 'title' }; };   // B-1279 (主开发 r8647): its kind and the key names only — never the region's words
      const eB = cB.length ? envRead(cB[0]) : null; const abD = (abEnvKeys(recA.pid, recA.starttime) || []).sort(); const busSet = !!kenv.DBUS_SESSION_BUS_ADDRESS;
      const envNoWitness = !!eB && (busSet ? eB.kind === 'title' : eB.kind === 'environment' && abD.length > 0 && JSON.stringify(eB.ab) === JSON.stringify(abD));
      ok(cA.length === 1 && gateOf(daemonLived) && gateOf(reo.ok) && cB.length === 1 && cB[0] !== cA[0] && ppidOf(cB[0]) === recA.pid && verdictOf(envNoWitness), `④ r3 M1 CONTROL (the binary itself): its Chrome ${cA[0]} ended, the daemon ${recA.pid} LIVED, and the next verb under the keeper's session relaunched Chrome ${cB[0]} IN THE SAME DAEMON — its /proc environ is no witness (session bus ${busSet ? 'set ⇒ overwritten by Chrome\'s own title rewrite' : `unset ⇒ the daemon's environment copied whole, its ${abD.length} AGENT_BROWSER_* keys too`}; read: ${eB && eB.kind})`, JSON.stringify({ cA, cB, daemonLived, ppid: cB.map(ppidOf), env: eB, daemonAb: abD, reo: reo.out.slice(-300) }));
      endId({ pid: recA.pid, starttime: recA.starttime }, 'SIGKILL');
      for (let i = 0; i < 80 && Ff.pidAlive(recA.pid); i++) await sleep(50);
      await sleep(300);
      const orphanB = chromePidsOn(bank.dir);
      await kk.tick();
      let goneB = false; for (let i = 0; i < 100 && !(goneB = chromePidsOn(bank.dir).length === 0); i++) await sleep(50);
      ok(orphanB.length === 1 && orphanB[0] === cB[0] && kk.browserOf(bank.id).state === 'stopped' && gateOf(goneB) && !Ff.pidAlive(cB[0]), `④ r3 M1: the daemon SIGKILLed after that in-place relaunch — the tick ends the RELAUNCHED Chrome ${cB[0]} (nothing recorded it: the minted directory's lock, no live daemon its parent) — 0 Chromes on the directory`, JSON.stringify({ orphanB, state: kk.browserOf(bank.id).state, left: chromePidsOn(bank.dir) }));
      let restart3 = null; try { await kk.start(bank.id, { why: 'r3 relaunch after an in-place relaunch' }); } catch (e) { restart3 = (e.code || '') + ' ' + e.message; }
      const cC = chromePidsOn(bank.dir); const dtC = String(dtp() || '').split('\n')[0];
      ok(!restart3 && kk.browserOf(bank.id).state === 'ready' && cC.length === 1 && cC[0] !== cB[0] && gateOf(dtB) && gateOf(dtC) && dtC !== dtB && portOf(kk.browserOf(bank.id).cdpUrl) === dtC && gateOf(kk.browserOf(bank.id).browser) && kk.browserOf(bank.id).browser.pid === cC[0], `④ r3 M1: …and the profile starts again — ONE new Chrome (${cC[0]}), a NEW DevToolsActivePort (${dtB} → ${dtC}), recorded — never profile_locked`, restart3 || JSON.stringify({ cC, dtB, dtC, cdp: kk.browserOf(bank.id).cdpUrl }));
      // LANE H VERIFY r4, ON THE REAL BINARY. The keeper's own Chrome carries its LAUNCH MARK on its (title-rewritten)
      // command line — the config's `args` reach it; a Chrome the user opens by hand never carries it.
      const cmdOf = (pid) => { try { return ' ' + fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').replace(/\0/g, ' ') + ' '; } catch { return ''; } };
      const markArg = Bp.keeperMarkArg(bank.id);
      ok(cC.length === 1 && gateOf(cmdOf(cC[0]).includes(' ' + markArg + ' ')) && verdictOf(cmdOf(cC[0]).includes(' --remote-debugging-port=0 ')), `④ r4: the keeper's own Chrome ${cC[0]} carries ${markArg} on its command line beside the binary's --remote-debugging-port=0 (the launch config's args, measured)`, cmdOf(cC[0]).slice(0, 300));
      // MAJOR 1: SIGTERM the Chrome (the user closing a headed window / a crash) — the daemon LIVES with no browser, and a
      // lease is a CDP client (it cannot launch): r3 left `ready` on a dead port, every verb "Connection refused", for good.
      // Now a `tick` ALONE (the profile leased) — and, again, an `attach` ALONE — heals it: exactly ONE Chrome, its parent
      // the daemon, a NEW DevToolsActivePort, and a lease verb under the next /resolve env answers.
      const waitOne = async (dir) => { let c = []; for (let i = 0; i < 120 && (c = chromePidsOn(dir)).length !== 1; i++) await sleep(50); return c; };
      for (const via of ['tick', 'attach']) {
        const recH = kk.browserOf(bank.id); const idsH = chromeIdsOn(bank.dir); const cH = idsH.map((x) => x.pid); const dH = String(dtp() || '').split('\n')[0];
        const axOld = await kk.attach({ profileId: bank.id, browserKey: KA4, sessionId: 'sess-a4' });
        endId(idsH[0], 'SIGTERM');
        for (let i = 0; i < 100 && Ff.pidAlive(cH[0]); i++) await sleep(50);
        await sleep(500);
        const dead = await run(axOld.env, [...pin, 'get', 'title']);
        let axNew = null;
        if (via === 'tick') await kk.tick(); else axNew = await kk.attach({ profileId: bank.id, browserKey: KA4, sessionId: 'sess-a4' });
        const cH2 = await waitOne(bank.dir); const dH2 = String(dtp() || '').split('\n')[0];
        if (!axNew) axNew = await kk.attach({ profileId: bank.id, browserKey: KA4, sessionId: 'sess-a4' });
        // the lease verb reaches the NEW Chrome over the NEW port: with --pin-tab (0.38.1's floor) its bound tab died with
        // the old Chrome, so the binary answers its own typed `tab_gone` naming the remedy (measured) — the agent learns
        // its page is gone instead of "Connection refused" forever; `tab new` rebinds and every verb runs (without
        // --pin-tab the first verb runs directly, measured)
        const gH = await run(axNew.env, [...pin, 'get', 'title']);
        // 2.369.200 integration: lane profile-lock-roll L2 — the keeper now REBINDS a lease whose bound tab died with the old
        // Chrome (the attach answers `rebound`, a new tab bound in the daemon) ⇒ the verb runs on it; tab_gone stays the answer
        // of a keeper that did not rebind
        const answered = pin.length ? ((!gH.ok && /tab_gone/.test(gH.out) && /tab new/.test(gH.out)) || (gH.ok && !!(axNew && axNew.rebound))) : gH.ok;
        const nH = pin.length ? await run(axNew.env, [...pin, 'tab', 'new', 'about:blank']) : { ok: true, out: '' };
        const oH = await run(axNew.env, [...pin, 'open', `data:text/html,<title>HEAL-${via}</title>`]); const tH = await run(axNew.env, [...pin, 'get', 'title']);
        ok(cH.length === 1 && gateOf(Ff.pidAlive(recH.pid)) && !dead.ok && gateOf(/refused|connect failed/i.test(dead.out)) && cH2.length === 1 && cH2[0] !== cH[0] && ppidOf(cH2[0]) === recH.pid && gateOf(cmdOf(cH2[0]).includes(' ' + markArg + ' ')) && gateOf(dH) && gateOf(dH2) && dH2 !== dH && portOf(kk.browserOf(bank.id).cdpUrl) === dH2 && gateOf(kk.browserOf(bank.id).browser) && kk.browserOf(bank.id).browser.pid === cH2[0] && gateOf(answered) && gateOf(nH.ok) && gateOf(oH.ok) && gateOf(tH.ok) && verdictOf(tH.out.includes(`HEAL-${via}`)),
          `④ r4 MAJOR 1: its Chrome ${cH[0]} SIGTERMed (the old lease env: "${(dead.out.trim().split('\n').pop() || '').slice(0, 70)}") — a ${via} ALONE heals it: ONE Chrome ${cH2[0]} under the daemon ${recH.pid} (marked), DevToolsActivePort ${dH} → ${dH2}; the lease's next /resolve env answers over the new port (${pin.length ? '"' + (gH.out.trim().split('\n').pop() || '').slice(0, 60) + '…" — its pinned tab died with the old Chrome — then `tab new` and' : ''} "${(tH.out.trim().split('\n').pop() || '').slice(0, 30)}")`, JSON.stringify({ cH, cH2, ppid: cH2.map(ppidOf), dH, dH2, cdp: kk.browserOf(bank.id).cdpUrl, dead: dead.out.slice(-200), g: gH.out.slice(-240), n: nH.out.slice(-160), o: oH.out.slice(-200), t: tH.out.slice(-200) }));
      }
      // VERIFY r5 MAJOR 1 ON THE REAL BINARY: a profile whose Chrome is killed right after every relaunch (a crash-on-load
      // page, a headed window the user keeps closing, an OOM) — r4 relaunched it on EVERY tick, forever (12/12 in 60 s, a
      // 165 MB Chrome every 5 s, no notice). A watcher SIGTERMs each new Chrome on the directory 2 s after it appears; the
      // keeper ticks: at most HEAL_BUDGET relaunches, then `browser_unstable`, ONE notice, and nothing relaunches after it
      {
        const storm = kk.createProfile({ label: 'Storm' }, { owner: { kind: 'instance', id: null } });
        await kk.attach({ profileId: storm.id, browserKey: KD4, sessionId: 'sess-d4' });
        const seen = new Set(); const timers = [];
        const watch = setInterval(() => { for (const id of chromeIdsOn(storm.dir)) { if (seen.has(id.pid)) continue; seen.add(id.pid); timers.push(setTimeout(() => { endId(id, 'SIGTERM'); }, 2000)); } }, 50); // its start time read again at the signal, 2 s later
        const perTick = [];
        let unstableAt = -1;
        try {
          for (let i = 0; i < 9; i++) {
            await sleep(3000); await kk.tick();
            const r = kk.browserOf(storm.id);
            perTick.push(`${Math.max(0, seen.size - 1)}:${r.closed ? r.closed.code : '-'}`);
            if (unstableAt < 0 && r.closed && r.closed.code === 'browser_unstable') unstableAt = i;
            if (unstableAt >= 0 && i >= unstableAt + 2) break;
          }
        } finally { clearInterval(watch); for (const t of timers) clearTimeout(t); }
        await sleep(300);
        const relaunches = Math.max(0, seen.size - 1);
        const recS = kk.browserOf(storm.id);
        let eS = null; try { await kk.attach({ profileId: storm.id, browserKey: KD4, sessionId: 'sess-d4' }); } catch (e) { eS = e; }
        const left = chromePidsOn(storm.dir);
        const n = notices4.filter((x) => x.origin === 'browser');
        ok(relaunches >= 1 && relaunches <= Bp.HEAL_BUDGET && gateOf(recS.closed) && recS.closed.code === 'browser_unstable' && !recS.browser && left.length === 0 && gateOf(eS) && eS.code === 'browser_unstable' && n.length === 1 && n[0].key === 'browser' && gateOf(n[0].text.includes('Storm')) && verdictOf(n[0].text.includes(String(Bp.HEAL_BUDGET))),
          `④ r5 MAJOR 1: a Chrome killed 2 s after every relaunch on the REAL ${ver4} — ${relaunches} relaunches (≤ ${Bp.HEAL_BUDGET}), then \`${recS.closed && recS.closed.code}\` with ${left.length} Chromes left, the attach refused by name, ONE notice ("${n[0] ? n[0].text.slice(0, 80) : ''}") (${perTick.join(' ')})`, JSON.stringify({ perTick, relaunches, closed: recS.closed, left, err: eS && (eS.code + ' ' + eS.message), notices: n }));
        // the user's Stop resets it: the next start runs with a fresh ledger
        holdWorld(KR); await stopBounded(kk, storm.id, { why: 'user' });
        let eS2 = null; try { await kk.attach({ profileId: storm.id, browserKey: KD4, sessionId: 'sess-d4' }); } catch (e) { eS2 = (e.code || '') + ' ' + e.message; }
        const recS2 = kk.browserOf(storm.id); const cS2 = await waitOne(storm.dir);
        ok(!eS2 && recS2.state === 'ready' && !recS2.closed && cS2.length === 1 && gateOf(recS2.browser) && recS2.browser.pid === cS2[0] && !(recS2.heals && recS2.heals.attempts && recS2.heals.attempts.length), `④ r5 MAJOR 1: …the user's Stop resets it — the next attach starts ONE Chrome (${cS2[0]}) on a fresh ledger`, eS2 || JSON.stringify({ closed: recS2.closed, heals: recS2.heals, cS2 }));
        holdWorld(KR); await stopBounded(kk, storm.id);
      }
      // MAJOR 2: a REAL Chrome the human launched by hand on the MINTED directory (no daemon, no mark, no debugging port) —
      // the agent's next start is refused BY NAME and the human's Chrome LIVES; closed by hand ⇒ the start runs
      holdWorld(KR); await stopBounded(kk, bank.id);
      const HUMAN = fs.existsSync('/opt/google/chrome/chrome') ? '/opt/google/chrome/chrome' : CHROME;
      const lockPid = (dir) => { try { return Number((/-(\d+)$/.exec(fs.readlinkSync(path.join(dir, 'SingletonLock'))) || [])[1]) || null; } catch { return null; } };
      const humanOn = async (dir) => { const h = spawn(HUMAN, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore', detached: true, env: driverEnv(process.env, { tmp: cliTmpOf(ROOT), roots: [ROOT], home: path.join(ROOT, 'human-home'), runnerNames: false }) }); procs.add(h); for (let i = 0; i < 200 && lockPid(dir) !== h.pid; i++) await sleep(25); return h; };
      const killHuman = async (h) => { holdKid(h, 'the person\'s Chrome'); endChild(h, 'SIGKILL', { group: true }); for (let i = 0; i < 100 && Ff.pidAlive(h.pid); i++) await sleep(30); procs.delete(h); };
      const h1 = await humanOn(bank.dir);
      let eH = null; try { await kk.start(bank.id, { why: 'the agent\'s next verb' }); } catch (e) { eH = e; }
      await sleep(300);
      const onDir = chromePidsOn(bank.dir);
      ok(lockPid(bank.dir) === h1.pid && !cmdOf(h1.pid).includes('--vibespace-keeper') && gateOf(eH) && eH.code === 'profile_locked' && gateOf(eH.message.includes(String(h1.pid))) && gateOf(/may be your own browser — close it first/.test(eH.message)) && gateOf(Ff.pidAlive(h1.pid)) && onDir.length === 1 && onDir[0] === h1.pid, `④ r4 MAJOR 2: a real ${HUMAN} the human launched on the MINTED directory (pid ${h1.pid}, no mark) — the agent's next start is refused "${eH ? eH.message.slice(0, 120) : 'no refusal'}…", the human's Chrome ALIVE, nothing else on the directory`, JSON.stringify({ err: eH && (eH.code + ' ' + eH.message), onDir, alive: Ff.pidAlive(h1.pid) }));
      await killHuman(h1);
      let eH2 = null; try { await kk.start(bank.id, { why: 'after the human closed it' }); } catch (e) { eH2 = (e.code || '') + ' ' + e.message; }
      const cOwn = chromePidsOn(bank.dir);
      ok(!eH2 && kk.browserOf(bank.id).state === 'ready' && cOwn.length === 1 && verdictOf(cmdOf(cOwn[0]).includes(' ' + markArg + ' ')), `④ r4 MAJOR 2: …closed by hand ⇒ the start runs (ONE Chrome ${cOwn[0]}, marked)`, eH2 || JSON.stringify(cOwn));
      holdWorld(KR); await stopBounded(kk, bank.id);
      // CONTROL (the r3 rule, a runtime neuter of the PURE verdict the keeper reads at call time): "the directory is minted"
      // ALONE makes the holder the keeper's own — the agent's next start ENDS the human's real Chrome
      {
        const realV = Bp.profileLockVerdict;
        Bp.profileLockVerdict = (a) => { const v = realV(a); return v.kind === 'foreign' && v.user && a.minted ? { kind: 'own-orphan', pid: v.pid, why: 'CONTROL: minted alone (r3)' } : v; };
        const h2 = await humanOn(bank.dir);
        let eC = null; try { await kk.start(bank.id, { why: 'control' }); } catch (e) { eC = e; } finally { Bp.profileLockVerdict = realV; }
        let ended = false; for (let i = 0; i < 60 && !(ended = !Ff.pidAlive(h2.pid)); i++) await sleep(50);
        ok(!eC && verdictOf(ended), `④ r4 MAJOR 2 CONTROL: with "minted alone" (the r3 rule) the start ENDS the human's real Chrome ${h2.pid} — the leg above can go red`, eC ? eC.message : `alive: ${Ff.pidAlive(h2.pid)}`);
        await killHuman(h2);
        holdWorld(KR); await stopBounded(kk, bank.id);
      }
      // CONTROL (MAJOR 1): a keeper copy with NO heal (scripts/mutant-copy.mjs) on the same real binary — after the Chrome's
      // SIGTERM the leased tick leaves 0 Chromes and a lease verb under the next /resolve env is "Connection refused"
      {
        const Mh = mutantCopies('browser-mediation-chrome-heal', REPO);
        const ksrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
        const HB = '  function healBrowser(rec, p, seenBy, { force = false } = {}) {\n';
        // r5: the new layer (a lost, unhealed browser refused `browser_closed` by name) is stripped from this r4 control too
        const LB = '    if (rec.browserLost) { const p = profile(profileId); return {';
        if (ksrc.includes(HB) && ksrc.includes(LB)) {
          const KkNo = Mh.load('src/server/browser-keeper.js', editAnchor(editAnchor(ksrc, HB, HB + '    return Promise.resolve(null);\n', "src/server/browser-keeper.js"), LB, '    if (false) { const p = profile(profileId); return {', "src/server/browser-keeper.js"), 'no-heal');
          const kc = KkNo.create({ ...socketPlaces(), dataDir: path.join(KR, 'data-ctl'), homeDir: KH, env: () => kenv, serverSetting: () => undefined, liveKeys: () => live4, runtime: Ff.createBrowserRuntime({ env: kenv }), facts: Ff.createBrowserFacts({ env: kenv }), log: quiet, install: false, tickMs: 3600e3, daemonTable: heldTable(runHeld) });
          try {
            const b2 = kc.createProfile({ label: 'Bank ctl' }, { owner: { kind: 'instance', id: null } });
            await kc.attach({ profileId: b2.id, browserKey: KC4, sessionId: 'sess-c4' });
            const ids0 = chromeIdsOn(b2.dir); const c0 = ids0.map((x) => x.pid);
            endId(ids0[0], 'SIGTERM');
            for (let i = 0; i < 100 && Ff.pidAlive(c0[0]); i++) await sleep(50);
            await sleep(500);
            await kc.tick(); await sleep(800);
            const after = chromePidsOn(b2.dir);
            const a3 = await kc.attach({ profileId: b2.id, browserKey: KC4, sessionId: 'sess-c4' });
            const t3 = await run(a3.env, [...pin, 'get', 'title']);
            ok(c0.length === 1 && after.length === 0 && kc.browserOf(b2.id).state === 'ready' && !t3.ok && verdictOf(/refused|connect failed/i.test(t3.out)), `④ r4 MAJOR 1 CONTROL: a keeper copy with no heal — after the SIGTERM the leased tick leaves ${after.length} Chromes, the record \`${kc.browserOf(b2.id).state}\`, and a lease verb under the next /resolve env fails "${(t3.out.trim().split('\n').pop() || '').slice(0, 80)}"`, JSON.stringify({ c0, after, t3: t3.out.slice(-300) }));
            holdWorld(KR); await stopBounded(kc, b2.id);
          } finally { kc.shutdown(); }
        } else ok(false, '④ r4 MAJOR 1 CONTROL: the healBrowser anchor was not found in src/server/browser-keeper.js');
        for (const r of copiesCensus(Mh.files, Mh.dir, REPO, { minCopies: 1, label: '④ r4 ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
      }
    } catch (e) { ok(false, '④ the keeper-launcher leg threw', e && (e.stack || e.message)); }
    finally {
      try { kk.shutdown(); } catch { }
      endWorld(KR);   // B-1279: its keeper's records, the driver's own word, the shared end
      await sleep(300);
      for (let i = 0; i < 5; i++) { try { fs.rmSync(KR, { recursive: true, force: true }); } catch { } if (!fs.existsSync(KR)) break; await sleep(250); }
    }
  })();
}

// ═══ ⑧ lane engine-plugin (design-custom-browser-plugin §1.3 / §6.1): THE FAKE KERNEL AS «THE BROWSER» ═══
// The real keeper over the fixture engine plugin (scripts/fixtures/engine-plugin — the REAL loader's node --permission child,
// its two verbs over IPC) whose kernel is the fake kernel (scripts/fixtures/fake-kernel.mjs, Target.* complete); the REAL
// agent-browser launches it as the profile's browser through the build pin's own road; our OWN CDP socket on the record's url
// asks `VibeSpace.getVersion` — the embedder domain answers. No Chrome: the kernel is the fake, the CLI is real.
console.log('— ⑧ lane engine-plugin: the real agent-browser launches the FAKE KERNEL as a profile\'s browser; VibeSpace.getVersion through our own socket');
{
  const Kk = require('../src/server/browser-keeper.js'), Ff = require('../src/browser-facts.js'), Bp = require('../src/browser-profiles.js');
  probeEnvLeg('leg 8 (the quoted name)');   // 主开发 r10356 (B): the judge's quoted-name fault — this start too names the suite's temp folder
  let ver8 = null; try { ver8 = execFileSync('agent-browser', ['--version'], { encoding: 'utf8', timeout: 8000, env: driverEnv(BASE_ENV, { roots: [ROOT], tmp: CLI_TMP, home: path.join(ROOT, 'probe-home') }) }).trim(); } catch { }
  if (!ver8) skip(`${DRIVER.skip} ⑧ agent-browser is not runnable here (put the real binary first on PATH) — the fake-kernel leg needs it`);
  else await (async () => {
    const KR = scratch('mc8'); fs.rmSync(KR, { recursive: true, force: true }); WORLD_ROOTS.push(KR);
    const KH = path.join(KR, 'h'), KXD = path.join(KR, 'x'), PROOT = path.join(KR, 'p');
    for (const d of [path.join(KH, '.agent-browser'), KXD]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
    const kenv = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD };
    const quiet = { log() { }, warn() { }, error() { } };
    const EID = 'vibespace.custom-browser';
    fs.cpSync(path.join(REPO, 'scripts/fixtures/engine-plugin'), path.join(PROOT, 'data', 'plugins', EID), { recursive: true });
    const express8 = require(path.join(REPO, 'node_modules/express'));
    const LD8 = require('../src/server/plugin-loader.js').create({ rootDir: PROOT, app: express8(), hostVersion: '2.369.356', log: quiet, agentEnv: () => ({ PATH: process.env.PATH }) });
    const REG8 = require('../src/server/browser-engines.js').create({ loader: LD8, dataDir: path.join(PROOT, 'data') });
    const KP8 = REG8.kernelPath(EID);
    fs.mkdirSync(path.dirname(KP8), { recursive: true });
    // the plugin runs `--version` from its node --permission child, and Node 24 hands that sandbox to a NODE child through
    // NODE_OPTIONS (measured: the fake kernel then cannot even read node_modules/ws) — a native kernel ignores it; the fake drops it
    fs.writeFileSync(KP8, `#!/bin/sh\nunset NODE_OPTIONS\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(path.join(REPO, 'scripts/fixtures/fake-kernel.mjs'))} "$@"\n`, { mode: 0o755 });
    const kk = Kk.create({ ...socketPlaces(), dataDir: path.join(KR, 'data'), homeDir: KH, env: () => kenv, serverSetting: () => undefined, liveKeys: () => new Set(), runtime: Ff.createBrowserRuntime({ env: kenv }), facts: Ff.createBrowserFacts({ env: kenv }), log: quiet, install: false, tickMs: 3600e3, engines: REG8, daemonTable: heldTable(runHeld) });
    let c8 = null;
    try {
      LD8.setEnabled(EID, true, { trusted: true });
      const t0 = Date.now(); while (!REG8.rows().length && Date.now() - t0 < 8000) await sleep(25);
      const fact = await kk.engineFactOf(EID);
      ok(REG8.rows().length === 1 && gateOf(fact) && gateOf(fact.installed) && verdictOf(/vibespace-fake-kernel/.test(String(fact.version))), `⑧ the fixture engine is in the table and its probe ran the fake kernel's own --version ("${fact && fact.version}")`, JSON.stringify(fact));
      const pk = kk.createProfile({ label: 'Kernel' }, { owner: { kind: 'instance', id: null } });
      await kk.setBrowserChoice({ profileId: pk.id, choice: { kind: 'plugin', id: EID }, by: 'user' });
      const v8 = await kk.start(pk.id, { why: 'test' });
      const rec8 = kk.browserOf(pk.id), view8 = kk.list().browsers[pk.id] || {};
      let argv8 = []; try { argv8 = JSON.parse(fs.readFileSync(path.join(pk.dir, 'fake-kernel-argv.json'), 'utf8')); } catch { argv8 = []; }
      ok(gateOf(v8) && v8.state === 'ready' && gateOf(rec8) && gateOf(B_isLoop(rec8.cdpUrl)) && gateOf(rec8.browserChoice) && rec8.browserChoice.kind === 'plugin' && view8.runningBuild === '150.0.7871.186', `⑧ the REAL ${ver8} launched the kernel as the profile's browser: ready, its CDP url on loopback, the record {kind:'plugin'} + the build the kernel reports (${view8.runningBuild})`, JSON.stringify(rec8 && { state: rec8.state, cdp: rec8.cdpUrl, bc: rec8.browserChoice, rb: view8.runningBuild }));
      ok(gateOf(argv8.includes('--vibespace-engine=fixture')) && gateOf(argv8.includes(Bp.keeperMarkArg(pk.id))) && gateOf(argv8.includes(`--user-data-dir=${pk.dir}`)) && verdictOf(argv8.some((a) => /^--remote-debugging-port=/.test(a))), '⑧ the engine\'s own arguments + the keeper\'s mark reached the kernel THROUGH the real CLI (AGENT_BROWSER_ARGS), beside the CLI\'s own debugging port and the profile\'s directory', JSON.stringify(argv8));
      c8 = cdpClient(rec8.cdpUrl); await c8.open;
      const gv = await c8.call('VibeSpace.getVersion');
      ok(gateOf(gv.result) && gv.result.protocol === 1 && gateOf(Array.isArray(gv.result.kinds)) && gv.result.kinds.length === 20 && verdictOf(gv.result.features.includes('surfaces')), `⑧ OUR OWN CDP socket on the record's url: VibeSpace.getVersion answers protocol ${gv.result && gv.result.protocol}, ${gv.result && gv.result.kinds && gv.result.kinds.length} kinds, features ${gv.result && gv.result.features && gv.result.features.join(',')}`, JSON.stringify(gv));
      c8.ws.close(); c8 = null;
      const pre8 = recordedIds(kk);   // B-1279: the identities its keeper recorded, read before its end
      holdWorld(KR); await stopBounded(kk, pk.id, { why: 'user' }, { must: true });
      LD8.shutdown(); // the plugin's own process is the loader's — ended with it, before the census of this leg's processes
      await sleep(600);
      const left8 = standingIn(KR, pre8).map((pid) => { let c = ''; try { c = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').replace(/\0/g, ' ').slice(0, 120); } catch { } return `${pid} ${c}`; });
      ok(left8.length === 0, `⑧ the stop ended the kernel and the CLI's daemon, the loader its plugin — no process of this leg is left (${left8.join(' | ') || 'none'})`);
    } finally {
      try { if (c8) c8.ws.close(); } catch { }
      try { LD8.shutdown(); } catch { }
      endWorld(KR);   // B-1279: its keeper's records, the driver's own word, the shared end
      await sleep(200);
      for (let i = 0; i < 5; i++) { try { fs.rmSync(KR, { recursive: true, force: true }); } catch { } if (!fs.existsSync(KR)) break; await sleep(250); }
    }
  })();
}

// ═══ ⑧b lane engine-args-string (owner 2026-11-02): A CONVERSATION'S BROWSER ON THE ENGINE, THROUGH THE REAL CLI ═══
// ⑧'s world, the other road: `browser.defaultEngine` names the fixture engine, so a conversation's browser (ensureEphemeral) is
// born on it and the REAL agent-browser launches the fake kernel with the keeper's DERIVED config (browser-display-config
// engineFileFor) — the file the owner's hub wrote with `args` as a LIST, which the real driver refused whole («invalid type:
// sequence, expected a string») so the browser never started. The engine answers switches the keeper's own config carries too.
console.log('— ⑧b lane engine-args-string: a conversation\'s browser born on the engine, launched by the REAL agent-browser with the keeper\'s derived config');
{
  const Kk = require('../src/server/browser-keeper.js'), Ff = require('../src/browser-facts.js'), Bp = require('../src/browser-profiles.js');
  probeEnvLeg('leg 8b (the quoted name)');   // 主开发 r10356 (B): the judge's quoted-name fault — this start too names the suite's temp folder
  let verB = null; try { verB = execFileSync('agent-browser', ['--version'], { encoding: 'utf8', timeout: 8000, env: driverEnv(BASE_ENV, { roots: [ROOT], tmp: CLI_TMP, home: path.join(ROOT, 'probe-home') }) }).trim(); } catch { }
  if (!verB) skip(`${DRIVER.skip} ⑧b agent-browser is not runnable here (put the real binary first on PATH) — the conversation-browser leg needs it`);
  else await (async () => {
    const KR = scratch('mc8b'); fs.rmSync(KR, { recursive: true, force: true }); WORLD_ROOTS.push(KR);
    const KH = path.join(KR, 'h'), KXD = path.join(KR, 'x'), PROOT = path.join(KR, 'p');
    for (const d of [path.join(KH, '.agent-browser'), KXD]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
    const kenv = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD };
    const quiet = { log() { }, warn() { }, error() { } };
    const EID = 'vibespace.custom-browser', KEYB = 'bk-0000f8b1';
    fs.cpSync(path.join(REPO, 'scripts/fixtures/engine-plugin'), path.join(PROOT, 'data', 'plugins', EID), { recursive: true });
    fs.mkdirSync(path.join(PROOT, 'data', 'plugins-state', EID), { recursive: true });
    // the engine repeats switches the keeper's config carries (the owner's kernel did), one with its own value, forges a mark — and
    // (r2) names switches HOLDING A COMMA, as the owner's kernel does (--window-size=1920,1080, --disable-features=…,…)
    const COMMA_B = ['--window-size=1234,567', '--disable-features=A,B'];
    fs.writeFileSync(path.join(PROOT, 'data', 'plugins-state', EID, 'mode.json'), JSON.stringify({ launch: { args: ['--vibespace-engine=fixture', '--disable-blink-features=AutomationControlled', '--use-angle=swiftshader', '--use-angle=gl', '--vibespace-keeper=forged', ...COMMA_B] } }));
    const expressB = require(path.join(REPO, 'node_modules/express'));
    const LDB = require('../src/server/plugin-loader.js').create({ rootDir: PROOT, app: expressB(), hostVersion: '2.369.356', log: quiet, agentEnv: () => ({ PATH: process.env.PATH }) });
    const REGB = require('../src/server/browser-engines.js').create({ loader: LDB, dataDir: path.join(PROOT, 'data') });
    const KPB = REGB.kernelPath(EID);
    fs.mkdirSync(path.dirname(KPB), { recursive: true });
    fs.writeFileSync(KPB, `#!/bin/sh\nunset NODE_OPTIONS\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(path.join(REPO, 'scripts/fixtures/fake-kernel.mjs'))} "$@"\n`, { mode: 0o755 });
    const kk = Kk.create({ ...socketPlaces(), dataDir: path.join(KR, 'data'), homeDir: KH, env: () => kenv, serverSetting: (k) => (k === 'browser.defaultEngine' ? 'plugin:' + EID : undefined), liveKeys: () => new Set([KEYB]), runtime: Ff.createBrowserRuntime({ env: kenv }), facts: Ff.createBrowserFacts({ env: kenv }), log: quiet, install: false, tickMs: 3600e3, engines: REGB, daemonTable: heldTable(runHeld) });
    let cB = null, eph = null;
    try {
      LDB.setEnabled(EID, true, { trusted: true });
      const t0 = Date.now(); while (!REGB.rows().length && Date.now() - t0 < 8000) await sleep(25);
      const pairs = Bp.browserEnvFor({ browserKey: KEYB, variant: Bp.VARIANTS.N, idleMs: 600000 });
      let ev = null; try { ev = await kk.ensureEphemeral({ browserKey: KEYB, sessionId: 'sess-mc8b', envPairs: pairs, sessionName: 'eng', variant: 'N' }); } catch (e) { ev = e; }
      eph = kk.ephemeralFor(KEYB);
      const recB = eph ? kk.browserOf(eph.profileId) : null;
      let cfgB = null; try { cfgB = JSON.parse(fs.readFileSync(kk.configFileFor({ ephemeral: true, pairs }), 'utf8')); } catch { }
      // the kernel's argv as it RUNS (/proc): what the real CLI handed it from the config's one line
      const kpid = [recB && recB.browser, recB && Number.isInteger(recB.pid) ? Ff.browserOfDaemon(recB.pid) : null].filter((x) => x && Number.isInteger(x.pid)).map((x) => x.pid).find((pid) => String(Ff.procCmdline(pid) || '').includes('fake-kernel.mjs'));   // B-1279: the keeper's record or the daemon's own child, never a listing
      let argvB = []; try { argvB = fs.readFileSync(`/proc/${kpid}/cmdline`, 'utf8').split('\0'); } catch { }
      ok(gateOf(recB) && recB.state === 'ready' && !recB.lastError && gateOf(recB.browserChoice) && recB.browserChoice.kind === 'plugin' && recB.browserChoice.id === EID, `⑧b the REAL ${verB} STARTED the conversation's browser on the engine: ready, no error, the record {kind:'plugin'}`, JSON.stringify({ ev: ev instanceof Error ? `${ev.code}: ${ev.message}` : ev && ev.state, rec: recB && { state: recB.state, lastError: recB.lastError, choice: recB.browserChoice } }));
      let wtext = ''; try { wtext = cfgB ? fs.readFileSync(cfgB.executablePath, 'utf8') : ''; } catch { }
      ok(gateOf(cfgB) && typeof cfgB.args === 'string' && cfgB.executablePath !== KPB && gateOf(/\/engine-[^/]+\.sh$/.test(cfgB.executablePath)) && gateOf(wtext.includes(`exec '${KPB}' "$@"`)) && !cfgB.args.includes('fixture'), '⑧b the config the launch and the agent\'s own commands name holds `args` as ONE string (the keeper\'s part) and, as its program, the keeper\'s WRAPPER over the kernel', JSON.stringify(cfgB));
      ok(gateOf(argvB.includes('--vibespace-engine=fixture')) && gateOf(argvB.includes('--use-angle=gl')) && !argvB.includes('--use-angle=swiftshader') && argvB.filter((a) => a.startsWith('--vibespace-keeper=')).length === 1 && gateOf(argvB.includes(Bp.keeperMarkArg(KEYB))) && argvB.filter((a) => a === '--disable-blink-features=AutomationControlled').length === 1,
        '⑧b the kernel RUNS with the engine\'s switches (its value: --use-angle=gl), the keeper\'s mark ONCE (the forged one dropped), the automation flag once', JSON.stringify(argvB));
      // the driver road records no CDP url: the kernel's own DevToolsActivePort (in the --user-data-dir the CLI handed it) names it
      const udd = (argvB.find((a) => a.startsWith('--user-data-dir=')) || '').slice('--user-data-dir='.length);
      let urlB = null; try { const [pl, wp] = fs.readFileSync(path.join(udd, 'DevToolsActivePort'), 'utf8').split('\n'); urlB = `ws://127.0.0.1:${Number(pl)}${wp.trim()}`; } catch { }
      // r2: the switches holding a comma arrive WHOLE through the real CLI (the wrapper appends them after its own "$@": the CLI's
      // defaults — its own --window-size / --disable-features — come first, so the engine's value is the LAST, the one Chromium reads)
      const lastOf = (n) => argvB.filter((a) => a.startsWith(n + '=')).pop();
      ok(gateOf(COMMA_B.every((x) => argvB.includes(x))) && lastOf('--window-size') === COMMA_B[0] && lastOf('--disable-features') === COMMA_B[1],
        '⑧b the engine\'s switches HOLDING A COMMA reach the kernel whole through the REAL CLI (--window-size=1234,567, --disable-features=A,B — each the last of its name)', JSON.stringify(argvB.filter((a) => /^--(window-size|disable-features)=/.test(a))));
      if (urlB && B_isLoop(urlB)) { cB = cdpClient(urlB); await cB.open; const gv = await cB.call('VibeSpace.getVersion'); ok(gateOf(gv.result) && gv.result.protocol === 1, '⑧b our own CDP socket on the kernel\'s DevToolsActivePort: VibeSpace.getVersion answers — the KERNEL runs, never Chrome in its place', JSON.stringify(gv)); cB.ws.close(); cB = null; }
      else ok(false, '⑧b our own CDP socket on the kernel\'s DevToolsActivePort: VibeSpace.getVersion answers — the KERNEL runs, never Chrome in its place', `no DevToolsActivePort under ${udd || '(no --user-data-dir)'}`);
      // keeper-sweep-yields (2.369.407): the conversation lets go FIRST — a detach, the road every product caller takes before a retire
      // (detach, dropChild and the orphan sweep drop or check the lease); a retire of a record its conversation still holds keeps the
      // record AND its browser now (nothing of a carried conversation is ended) — the retire then joins the detach's own (single flight)
      const preB = recordedIds(kk);   // B-1279: the identities its keeper recorded, read before its end
      // B-1279 (主开发 r8677): the product's closing road — the detach said when it fails, the retire with the suite's own bound (30 s), said
      // B-1279 (fence read wf_627adabf-df7, should): a leg with no ephemeral record says so — the later legs and the verdict line stay
      if (eph) {
        try { kk.detach({ profileId: eph.profileId, browserKey: KEYB, by: 'user' }); } catch (e) { console.log(`  · the conversation's detach from ${eph.profileId} failed (${e && e.message}) — the identity end follows`); }
        await boundedStop(kk.retireEphemeral(eph.profileId, 'test'), `the keeper's retire of ${eph.profileId}`);
      } else console.log('  · ⑧b: no ephemeral record to detach or retire — the identity end follows');
      LDB.shutdown();
      await sleep(600);
      const leftB = standingIn(KR, preB).map((pid) => { let c = ''; try { c = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').replace(/\0/g, ' ').slice(0, 120); } catch { } return `${pid} ${c}`; });
      ok(leftB.length === 0, `⑧b the retire ended the kernel and the CLI's daemon, the loader its plugin — no process of this leg is left (${leftB.join(' | ') || 'none'})`);
    } finally {
      try { if (cB) cB.ws.close(); } catch { }
      try { LDB.shutdown(); } catch { }
      endWorld(KR);   // B-1279: its keeper's records, the driver's own word, the shared end
      await sleep(200);
      for (let i = 0; i < 5; i++) { try { fs.rmSync(KR, { recursive: true, force: true }); } catch { } if (!fs.existsSync(KR)) break; await sleep(250); }
    }
  })();
}

// ═══ ⑨ lane browser-surfaces (design-custom-browser-plugin §2): THE KERNEL'S SURFACES THROUGH THE REAL CLI ═══
// ⑧'s world (the real keeper over the fixture engine plugin, the REAL agent-browser launching the FAKE KERNEL as the profile's
// browser) + the REAL routes, the REAL dialog watch and the REAL `vibespace-browser`: a navigation the page holds with a js-dialog
// SURFACE (the fake kernel's `#vs-surface=` fragment: the surface opens, the page's load waits for its answer) ends the verb in
// flight `[dialog_open]` with THE sentence; `vibespace-browser surfaces` lists it; `vibespace-browser answer <id> accept` is
// VibeSpace.answerSurface on the watch's own page session; the page continues (its load fires, the next verb runs).
console.log('— ⑨ lane browser-surfaces: the real agent-browser on the FAKE KERNEL — a js-dialog surface ends the verb in flight dialog_open, `vibespace-browser answer` accepts it, the page continues');
{
  const Kk = require('../src/server/browser-keeper.js'), Ff = require('../src/browser-facts.js');
  const D9 = require('../src/server/browser-dialogs.js');
  // the product's own resolver (past the VibeSpace shim — the push shell's PATH has data/bin first)
  const REAL9 = (() => { try { return Ff.binaryResolver('agent-browser', BASE_ENV)(); } catch { return null; } })();
  if (REAL9) probeEnvLeg('leg 9 (REAL9)');
  let ver9 = null; try { ver9 = REAL9 ? execFileSync(REAL9, ['--version'], { encoding: 'utf8', timeout: 8000, env: driverEnv(BASE_ENV, { roots: [ROOT], tmp: CLI_TMP, home: path.join(ROOT, 'probe-home') }) }).trim() : null; } catch { }
  if (!ver9) skip(`${DRIVER.skip} ⑨ no real agent-browser resolves past the shim (PATH=${BASE_ENV.PATH || ''}) — the surfaces leg needs it`);
  else await (async () => {
    const KR = scratch('mc9'); fs.rmSync(KR, { recursive: true, force: true }); WORLD_ROOTS.push(KR);
    const KH = path.join(KR, 'h'), KXD = path.join(KR, 'x'), PROOT = path.join(KR, 'p');
    for (const d of [path.join(KH, '.agent-browser'), KXD]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
    const kenv = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD };
    const quiet = { log() { }, warn() { }, error() { } };
    const EID = 'vibespace.custom-browser';
    fs.cpSync(path.join(REPO, 'scripts/fixtures/engine-plugin'), path.join(PROOT, 'data', 'plugins', EID), { recursive: true });
    const express9 = require(path.join(REPO, 'node_modules/express'));
    const LD9 = require('../src/server/plugin-loader.js').create({ rootDir: PROOT, app: express9(), hostVersion: '2.369.356', log: quiet, agentEnv: () => ({ PATH: process.env.PATH }) });
    const REG9 = require('../src/server/browser-engines.js').create({ loader: LD9, dataDir: path.join(PROOT, 'data') });
    const KP9 = REG9.kernelPath(EID);
    fs.mkdirSync(path.dirname(KP9), { recursive: true });
    fs.writeFileSync(KP9, `#!/bin/sh\nunset NODE_OPTIONS\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(path.join(REPO, 'scripts/fixtures/fake-kernel.mjs'))} "$@"\n`, { mode: 0o755 });
    const KEY9 = 'bk-0000f9a1', TOKEN9 = 'vsst_mc9_surfaces', SID9 = 'sess-mc9';
    const kk = Kk.create({ ...socketPlaces(), dataDir: path.join(KR, 'data'), homeDir: KH, env: () => kenv, serverSetting: () => undefined, liveKeys: () => new Set([KEY9]), runtime: Ff.createBrowserRuntime({ env: kenv }), facts: Ff.createBrowserFacts({ env: kenv }), log: quiet, install: false, tickMs: 3600e3, engines: REG9, daemonTable: heldTable(runHeld) });
    let srv9 = null, dw9 = null;
    try {
      LD9.setEnabled(EID, true, { trusted: true });
      const t0 = Date.now(); while (!REG9.rows().length && Date.now() - t0 < 8000) await sleep(25);
      const pk = kk.createProfile({ label: 'Kernel' }, { owner: { kind: 'instance', id: null } });
      await kk.setBrowserChoice({ profileId: pk.id, choice: { kind: 'plugin', id: EID }, by: 'user' });
      const sessions9 = new Map([[SID9, { agentToken: TOKEN9, _browserKey: KEY9, _browserVariant: 'D', _browserEnv: null, name: 'Chat kernel', cwd: KR }]]);
      const opens9 = [];
      dw9 = D9.create({ keeper: kk, log: quiet, leaseCountOf: () => 1, holdersOf: () => [] });
      dw9.onChange((e) => { if (e.kind === 'open') opens9.push({ id: e.dialog.id, kind: e.dialog.kind }); });
      const R9 = require('../src/routes/browser.js');
      R9.setup({ keeper: kk, activeSessions: sessions9, dialogs: dw9, tasksForSession: () => [] });
      const app9 = express9(); app9.use(express9.json()); app9.use(R9.router);
      srv9 = http.createServer(app9); const port9 = await freePort(); await new Promise((r) => srv9.listen(port9, '127.0.0.1', r));
      await kk.attach({ profileId: pk.id, browserKey: KEY9, sessionId: SID9, by: 'user' });
      const PW9 = path.join(KR, 'passwd.cjs'); fs.writeFileSync(PW9, `const os = require('os'); const real = os.userInfo; os.userInfo = (o) => ({ ...real(o), homedir: ${JSON.stringify(KH)} });\n`);
      const env9 = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD, VIBESPACE_API: `http://127.0.0.1:${port9}`, VIBESPACE_SESSION_TOKEN: TOKEN9, VIBESPACE_SESSION_CWD: KR };
      const cli9 = (args) => new Promise((resolve) => {
        const c = spawn(process.execPath, ['--require', PW9, path.join(REPO, 'data/bin/vibespace-browser'), ...args], { env: env9, cwd: KR });
        let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
        const t = setTimeout(() => c.kill('SIGKILL'), 60000);
        c.on('exit', (code) => { clearTimeout(t); resolve({ code, out, err }); });
      });
      let r = await cli9(['open', 'https://example.test/start']);
      const st9 = dw9.stats()[0] || {};
      ok(r.code === 0 && gateOf(st9.kernel) && st9.kernel.protocol === 1 && verdictOf(st9.kernel.features.includes('surfaces')), `⑨ the REAL ${ver9} drives the kernel; the watch on its CDP url took the KERNEL road (VibeSpace.getVersion: surfaces)`, JSON.stringify({ r, kernel: st9.kernel }));
      r = await cli9(['open', 'https://example.test/next#vs-surface=js-dialog:confirm']);
      const sid9 = (opens9.find((o) => o.kind === 'js-dialog') || {}).id || '';
      ok(r.code === 1 && gateOf(r.out.startsWith('A page dialog is open and the page will not move until it is answered — confirm: "Leave this page?"')) && gateOf(/\[dialog_open\]/.test(r.err)) && opens9.filter((o) => o.id === sid9).length === 1 && verdictOf(/^surf-js-dialog-\d+$/.test(sid9)), '⑨ a js-dialog SURFACE holds the navigation ⇒ the verb in flight ends [dialog_open] with THE sentence (ONE open — the watch read it from the surface)', JSON.stringify({ r, opens9 }));
      r = await cli9(['surfaces']);
      ok(r.code === 0 && gateOf(r.out.includes(`${sid9}  js-dialog  held blocking`)) && verdictOf(/answers: accept, dismiss/.test(r.out)), '⑨ `vibespace-browser surfaces` lists it with its answers', JSON.stringify(r));
      r = await cli9(['answer', sid9, 'accept']);
      let kcalls = []; try { kcalls = fs.readFileSync(path.join(pk.dir, 'fake-kernel-calls.log'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)); } catch { kcalls = []; }
      const ans9 = kcalls.filter((c) => c.method === 'VibeSpace.answerSurface');
      const watchSess = new Set(kcalls.filter((c) => c.method === 'VibeSpace.enable').map((c) => c.session));
      ok(r.code === 0 && gateOf(/the browser prompt was answered: "OK"/.test(r.out)) && ans9.length === 1 && ans9[0].params.surfaceId === sid9 && ans9[0].params.answerId === 'accept' && verdictOf(watchSess.has(ans9[0].session)), '⑨ `vibespace-browser answer <id> accept` = ONE VibeSpace.answerSurface {surfaceId, answerId: accept} on the watch\'s own page session', JSON.stringify({ r, ans9 }));
      r = await cli9(['get', 'url']);
      ok(r.code === 0 && gateOf(/https:\/\/example\.test\/next/.test(r.out)) && !dw9.factFor({ profileId: pk.id, browserKey: KEY9, sessionId: SID9, consume: false }).open, '⑨ the page continues — the next verb runs (its url), nothing open', JSON.stringify(r));
      const watchCalls = kcalls.filter((c) => watchSess.has(c.session)).map((c) => c.method);
      ok(watchSess.size >= 1 && !watchCalls.includes('Fetch.enable') && !watchCalls.includes('Page.setInterceptFileChooserDialog') && watchCalls.indexOf('VibeSpace.enable') < watchCalls.indexOf('Page.enable') && (dw9.stats()[0] || {}).nativeIgnored === 0, '⑨ ONE SOURCE on the watch\'s session: VibeSpace.enable before Page.enable, no Fetch / chooser hook; the kernel sent it no native dialog event', JSON.stringify({ watchCalls, st: dw9.stats()[0] }));
      const pre9 = recordedIds(kk);   // B-1279: the identities its keeper recorded, read before its end
      holdWorld(KR); await stopBounded(kk, pk.id, { why: 'user' }, { must: true });
      LD9.shutdown();
      await sleep(600);
      const left9 = standingIn(KR, pre9).map((pid) => { let c = ''; try { c = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').replace(/\0/g, ' ').slice(0, 120); } catch { } return `${pid} ${c}`; });
      ok(left9.length === 0, `⑨ the stop ended the kernel and the CLI's daemon — no process of this leg is left (${left9.join(' | ') || 'none'})`);
    } finally {
      try { dw9 && dw9.shutdown(); } catch { }
      try { kk.shutdown(); } catch { }
      try { srv9 && srv9.close(); } catch { }
      try { LD9.shutdown(); } catch { }
      endWorld(KR);   // B-1279: its keeper's records, the driver's own word, the shared end
      await sleep(200);
      for (let i = 0; i < 5; i++) { try { fs.rmSync(KR, { recursive: true, force: true }); } catch { } if (!fs.existsSync(KR)) break; await sleep(250); }
    }
  })();
}

// ═══ ⑨b lane engine-spi-egress (design-desk cloak-plugin §1): AN ENGINE THAT MUST STAY INSIDE A LIST, THROUGH THE REAL CLI ═══
// The fixture engine's EGRESS VARIANT (scripts/fixtures/engine-plugin-egress manifest beside the fixture's server.js) through the
// REAL loader; the REAL keeper wraps its browser in ITS per-profile proxy (egressResolve points the listed names at a loopback
// target — the verdict is taken on the name); the REAL agent-browser launches the FAKE KERNEL, which fetches every navigation
// through the --proxy-server it was handed (its title = the answer); the REAL routes + `vibespace-browser` carry the refusal.
console.log('— ⑨b lane engine-spi-egress: the real agent-browser on the fake kernel WITH the keeper\'s proxy — listed loads, unlisted refused by name (the verb says it), loopback never');
{
  const Kk = require('../src/server/browser-keeper.js'), Ff = require('../src/browser-facts.js');
  const D9 = require('../src/server/browser-dialogs.js');
  const REALg = (() => { try { return Ff.binaryResolver('agent-browser', BASE_ENV)(); } catch { return null; } })();
  if (REALg) probeEnvLeg('leg 9g (REALg)');
  let verg = null; try { verg = REALg ? execFileSync(REALg, ['--version'], { encoding: 'utf8', timeout: 8000, env: driverEnv(BASE_ENV, { roots: [ROOT], tmp: CLI_TMP, home: path.join(ROOT, 'probe-home') }) }).trim() : null; } catch { }
  if (!verg) skip(`${DRIVER.skip} ⑨b no real agent-browser resolves past the shim (PATH=${BASE_ENV.PATH || ''}) — the egress leg needs it`);
  else await (async () => {
    const KR = scratch('mc9g'); fs.rmSync(KR, { recursive: true, force: true }); WORLD_ROOTS.push(KR);
    const KH = path.join(KR, 'h'), KXD = path.join(KR, 'x'), PROOT = path.join(KR, 'p');
    for (const d of [path.join(KH, '.agent-browser'), KXD]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
    const kenv = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD };
    const quiet = { log() { }, warn() { }, error() { } };
    const GID = 'vibespace.egress-engine', ROWK = `plugin.${GID}.egressAllowlist`;
    fs.cpSync(path.join(REPO, 'scripts/fixtures/engine-plugin'), path.join(PROOT, 'data', 'plugins', GID), { recursive: true });
    fs.copyFileSync(path.join(REPO, 'scripts/fixtures/engine-plugin-egress/vibespace-plugin.json'), path.join(PROOT, 'data', 'plugins', GID, 'vibespace-plugin.json'));
    const expressG = require(path.join(REPO, 'node_modules/express'));
    const LDG = require('../src/server/plugin-loader.js').create({ rootDir: PROOT, app: expressG(), hostVersion: '2.369.356', log: quiet, agentEnv: () => ({ PATH: process.env.PATH }) });
    const REGG = require('../src/server/browser-engines.js').create({ loader: LDG, dataDir: path.join(PROOT, 'data') });
    const KPG = REGG.kernelPath(GID);
    fs.mkdirSync(path.dirname(KPG), { recursive: true });
    fs.writeFileSync(KPG, `#!/bin/sh\nunset NODE_OPTIONS\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(path.join(REPO, 'scripts/fixtures/fake-kernel.mjs'))} "$@"\n`, { mode: 0o755 });
    const KEYG = 'bk-0000f9e1', TOKENG = 'vsst_mc9_egress', SIDG = 'sess-mc9g';
    const tgt = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/plain', Connection: 'close' }); r.end('hello from the target\n'); });
    await new Promise((r) => tgt.listen(0, '127.0.0.1', r));
    const TP = tgt.address().port;
    const settings = { [ROWK]: 'listed.test' };
    const kk = Kk.create({ ...socketPlaces(), dataDir: path.join(KR, 'data'), homeDir: KH, env: () => kenv, serverSetting: (k) => settings[k], liveKeys: () => new Set([KEYG]), runtime: Ff.createBrowserRuntime({ env: kenv }), facts: Ff.createBrowserFacts({ env: kenv }), log: quiet, install: false, tickMs: 3600e3, engines: REGG,
      egressResolve: (h) => (h === 'listed.test' ? '127.0.0.1' : h), daemonTable: heldTable(runHeld) });
    let srvG = null, dwG = null;
    try {
      LDG.setEnabled(GID, true, { trusted: true });
      const t0 = Date.now(); while (!REGG.rows().length && Date.now() - t0 < 8000) await sleep(25);
      const pk = kk.createProfile({ label: 'Wrapped' }, { owner: { kind: 'instance', id: null } });
      await kk.setBrowserChoice({ profileId: pk.id, choice: { kind: 'plugin', id: GID }, by: 'user' });
      const sessionsG = new Map([[SIDG, { agentToken: TOKENG, _browserKey: KEYG, _browserVariant: 'D', _browserEnv: null, name: 'Chat egress', cwd: KR }]]);
      dwG = D9.create({ keeper: kk, log: quiet, leaseCountOf: () => 1, holdersOf: () => [] });
      const RG = require('../src/routes/browser.js');
      RG.setup({ keeper: kk, activeSessions: sessionsG, dialogs: dwG, tasksForSession: () => [] });
      const appG = expressG(); appG.use(expressG.json()); appG.use(RG.router);
      srvG = http.createServer(appG); const portG = await freePort(); await new Promise((r) => srvG.listen(portG, '127.0.0.1', r));
      await kk.attach({ profileId: pk.id, browserKey: KEYG, sessionId: SIDG, by: 'user' });
      const PWG = path.join(KR, 'passwd.cjs'); fs.writeFileSync(PWG, `const os = require('os'); const real = os.userInfo; os.userInfo = (o) => ({ ...real(o), homedir: ${JSON.stringify(KH)} });\n`);
      const envG = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD, VIBESPACE_API: `http://127.0.0.1:${portG}`, VIBESPACE_SESSION_TOKEN: TOKENG, VIBESPACE_SESSION_CWD: KR };
      const cliG = (args) => new Promise((resolve) => {
        const c = spawn(process.execPath, ['--require', PWG, path.join(REPO, 'data/bin/vibespace-browser'), ...args], { env: envG, cwd: KR });
        let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
        const t = setTimeout(() => c.kill('SIGKILL'), 60000);
        c.on('exit', (code) => { clearTimeout(t); resolve({ code, out, err }); });
      });
      let r = await cliG(['open', `http://listed.test:${TP}/start`]);
      let argv = []; try { argv = JSON.parse(fs.readFileSync(path.join(pk.dir, 'fake-kernel-argv.json'), 'utf8')); } catch { argv = []; }
      const pxArg = argv.find((a) => String(a).startsWith('--proxy-server=')) || '';
      const stG = dwG.stats()[0] || {};
      ok(r.code === 0 && gateOf(/^--proxy-server=http:\/\/127\.0\.0\.1:\d+$/.test(pxArg)) && gateOf(argv.includes('--proxy-bypass-list=<-loopback>')) && gateOf(argv.includes('--vibespace-kernel-features=egress-allowlist')) && stG.kernel === false,
        `⑨b the REAL ${verg} launched the fake kernel WRAPPED: --proxy-server=<the keeper's per-profile proxy> + <-loopback> on its argv (the keeper's, never the plugin's); no surfaces ⇒ the watch took Chrome's dialog road`, JSON.stringify({ r, argv, kernel: stG.kernel }));
      r = await cliG(['get', 'title']);
      ok(r.code === 0 && verdictOf(/egress 200: hello from the target/.test(r.out)), '⑨b a LISTED host loads — the kernel fetched it THROUGH the keeper\'s proxy (the loopback target behind its name)', JSON.stringify(r));
      r = await cliG(['open', `http://unlisted.test:${TP}/x`]);
      const r2 = await cliG(['get', 'title']);
      ok(r.code === 0 && gateOf(/note: .*site list refused unlisted\.test while this page loaded.*\[egress_refused\]/.test(r.err)) && gateOf(/Fixture Egress Engine's site list/.test(r.err)) && verdictOf(/egress 403: egress refused: unlisted\.test is not in the egress allowlist \(listed\.test\)/.test(r2.out)),
        '⑨b an UNLISTED host is refused with the keeper\'s words (the page reads them) and the verb answer NAMES it — the engine\'s own list [egress_refused]', JSON.stringify({ r, r2 }));
      r = await cliG(['open', `http://127.0.0.1:${TP}/x`]);
      const r3 = await cliG(['get', 'title']);
      let eg = []; try { eg = fs.readFileSync(path.join(pk.dir, 'fake-kernel-egress.log'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)); } catch { eg = []; }
      ok(gateOf(/egress 403: egress refused: 127\.0\.0\.1 is loopback\/link-local/.test(r3.out)) && eg.length >= 3 && verdictOf(eg.every((x) => x.via === 'proxy')),
        '⑨b LOOPBACK never: <-loopback> sent it through the proxy, which refused it by name; every fetch of the kernel went through the proxy', JSON.stringify({ r3, eg }));
      const preG = recordedIds(kk);   // B-1279: the identities its keeper recorded, read before its end
      holdWorld(KR); await stopBounded(kk, pk.id, { why: 'user' }, { must: true });
      LDG.shutdown();
      await sleep(600);
      const leftG = standingIn(KR, preG).map((pid) => { let c = ''; try { c = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').replace(/\0/g, ' ').slice(0, 120); } catch { } return `${pid} ${c}`; });
      ok(leftG.length === 0, `⑨b the stop ended the kernel and the CLI's daemon — no process of this leg is left (${leftG.join(' | ') || 'none'})`);
    } finally {
      try { dwG && dwG.shutdown(); } catch { }
      try { kk.shutdown(); } catch { }
      try { srvG && srvG.close(); } catch { }
      try { tgt.close(); } catch { }
      try { LDG.shutdown(); } catch { }
      endWorld(KR);   // B-1279: its keeper's records, the driver's own word, the shared end
      await sleep(200);
      for (let i = 0; i < 5; i++) { try { fs.rmSync(KR, { recursive: true, force: true }); } catch { } if (!fs.existsSync(KR)) break; await sleep(250); }
    }
  })();
}

// ═══ ⑩ lane browser-login (r22 pivot: «agent locates, hub fills»): `fill <target> --vault` THROUGH THE REAL CLI ON THE KERNEL ═══
// ⑨'s world + a REAL vault engine (its own data dir), a memory grants store and the REAL logins module wired into the REAL watch
// and routes: the fake kernel — launched by the REAL agent-browser as the profile's browser — runs the IDENTICAL isolated-world
// CDP primitive as standard Chrome: `vibespace-browser login` is retired (`[login_retired]`), `fill #u/#pw --vault <entry>/<field>`
// types on the watch's own session with zero secret in agent output, and `fill #npw --vault new:<site>#bob/password --generate`
// seals a 24-char `pending:"register"` slot + files ONE human-only Confirm/Discard For-you card.
console.log('— ⑩ lane browser-login (r22): the real agent-browser on the FAKE KERNEL — `login` is retired, `fill <target> --vault` fills saved & generated pending slots with human-only promotion');
{
  const Kk = require('../src/server/browser-keeper.js'), Ff = require('../src/browser-facts.js');
  const D10 = require('../src/server/browser-dialogs.js'), BL10 = require('../src/browser-login.js'), VE10 = require('../src/server/vault-engine.js');
  const REAL10 = (() => { try { return Ff.binaryResolver('agent-browser', BASE_ENV)(); } catch { return null; } })();
  if (REAL10) probeEnvLeg('leg 10 (REAL10)');
  let ver10 = null; try { ver10 = REAL10 ? execFileSync(REAL10, ['--version'], { encoding: 'utf8', timeout: 8000, env: driverEnv(BASE_ENV, { roots: [ROOT], tmp: CLI_TMP, home: path.join(ROOT, 'probe-home') }) }).trim() : null; } catch { }
  if (!ver10) skip(`${DRIVER.skip} ⑩ no real agent-browser resolves past the shim (PATH=${BASE_ENV.PATH || ''}) — the login leg needs it`);
  else await (async () => {
    const KR = scratch('mc10'); fs.rmSync(KR, { recursive: true, force: true }); WORLD_ROOTS.push(KR);
    const KH = path.join(KR, 'h'), KXD = path.join(KR, 'x'), PROOT = path.join(KR, 'p'), VD = path.join(KR, 'vault');
    for (const d of [path.join(KH, '.agent-browser'), KXD, VD]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
    const kenv = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD };
    const quiet = { log() { }, warn() { }, error() { } };
    const EID = 'vibespace.custom-browser';
    fs.cpSync(path.join(REPO, 'scripts/fixtures/engine-plugin'), path.join(PROOT, 'data', 'plugins', EID), { recursive: true });
    const express10 = require(path.join(REPO, 'node_modules/express'));
    const LD10 = require('../src/server/plugin-loader.js').create({ rootDir: PROOT, app: express10(), hostVersion: '2.369.356', log: quiet, agentEnv: () => ({ PATH: process.env.PATH }) });
    const REG10 = require('../src/server/browser-engines.js').create({ loader: LD10, dataDir: path.join(PROOT, 'data') });
    const KP10 = REG10.kernelPath(EID);
    fs.mkdirSync(path.dirname(KP10), { recursive: true });
    // B-21cc (主开发 r3599 / r3601): the vault fill reads THIS conversation's current tab from the driver's own tab list, which keeps
    // only Chrome-shaped ids (32 hex) — the kernel here answers as a real Chromium kernel does (VS_FAKE_KERNEL_IDS=chrome: the fixture's
    // `hexIds`); before, its short ids were all dropped and the fill was refused «no tab is marked current» (the candidate's row 634)
    fs.writeFileSync(KP10, `#!/bin/sh\nunset NODE_OPTIONS\nexport VS_FAKE_KERNEL_IDS=chrome\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(path.join(REPO, 'scripts/fixtures/fake-kernel.mjs'))} "$@"\n`, { mode: 0o755 });
    const until10 = async (fn, ms = 8000) => { const t0 = Date.now(); for (;;) { let v; try { v = fn(); } catch { v = false; } if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(25); } };
    const KEY10 = 'bk-0000f10a', TOKEN10 = 'vsst_mc10_login', SID10 = 'sess-mc10', CID10 = 'conv-mc10';
    const SITE10 = 'https://shop.example.test';
    const PW10 = ['mc10', crypto.randomBytes(6).toString('hex'), 'Kx', String(crypto.randomInt(10, 99))].join('-');
    const eng10 = VE10.create({ dataDir: VD, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
    // lane chrome-157 (2.369.404, the box's own run of this suite): a vault fill runs ONLY on a local MEDIATED profile (the channel law
    // of vault-login r30, `login_channel_unmediated` otherwise) — ⑩'s world is ⑨'s plus the mediator the law names, as
    // test-vault-login-chrome's world has it (the leg was written at r22–r29, before that law)
    const med10 = MED.create({ log: quiet });
    await med10.listen();
    const kk = Kk.create({ ...socketPlaces(), dataDir: path.join(KR, 'data'), homeDir: KH, env: () => kenv, serverSetting: () => undefined, liveKeys: () => new Set([KEY10]), runtime: Ff.createBrowserRuntime({ env: kenv }), facts: Ff.createBrowserFacts({ env: kenv }), log: quiet, install: false, tickMs: 3600e3, engines: REG10, mediator: med10, daemonTable: heldTable(runHeld) });
    let srv10 = null, dw10 = null;
    try {
      await eng10.setup(['mc10', crypto.randomBytes(4).toString('hex'), 'second'].join(' '));
      const grants10 = require('../src/server/grants-store.js').create({ memory: true });
      const notices10 = [];
      const logins10 = require('../src/server/browser-logins.js').create({ vault: eng10, grants: () => grants10, forYou: { add: (pid, it) => { notices10.push(it); return 'fy-' + notices10.length; }, resolve() { } } });
      LD10.setEnabled(EID, true, { trusted: true });
      const t0 = Date.now(); while (!REG10.rows().length && Date.now() - t0 < 8000) await sleep(25);
      const pk = kk.createProfile({ label: 'Kernel' }, { owner: { kind: 'instance', id: null } });
      await kk.setBrowserChoice({ profileId: pk.id, choice: { kind: 'plugin', id: EID }, by: 'user' });
      const sessions10 = new Map([[SID10, { agentToken: TOKEN10, _browserKey: KEY10, _browserVariant: 'D', _browserEnv: null, name: 'Chat kernel', cwd: KR, backendSessionId: CID10 }]]);
      dw10 = D10.create({ keeper: kk, log: quiet, leaseCountOf: () => 1, holdersOf: () => [{ browserKey: KEY10, sessionId: SID10 }], logins: logins10, conversationOf: () => ({ cid: CID10, name: 'Chat kernel' }) });
      const R10 = require('../src/routes/browser.js');
      R10.setup({ keeper: kk, activeSessions: sessions10, dialogs: dw10, logins: logins10, tasksForSession: () => [] });
      const app10 = express10(); app10.use(express10.json()); app10.use(R10.router);
      srv10 = http.createServer(app10); const port10 = await freePort(); await new Promise((r) => srv10.listen(port10, '127.0.0.1', r));
      await kk.attach({ profileId: pk.id, browserKey: KEY10, sessionId: SID10, by: 'user' });
      const PWF = path.join(KR, 'passwd.cjs'); fs.writeFileSync(PWF, `const os = require('os'); const real = os.userInfo; os.userInfo = (o) => ({ ...real(o), homedir: ${JSON.stringify(KH)} });\n`);
      const env10 = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD, VIBESPACE_API: `http://127.0.0.1:${port10}`, VIBESPACE_SESSION_TOKEN: TOKEN10, VIBESPACE_SESSION_CWD: KR };
      const cli10 = (args) => new Promise((resolve) => {
        const c = spawn(process.execPath, ['--require', PWF, path.join(REPO, 'data/bin/vibespace-browser'), ...args], { env: env10, cwd: KR });
        let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
        const t = setTimeout(() => c.kill('SIGKILL'), 60000);
        c.on('exit', (code) => { clearTimeout(t); resolve({ code, out, err }); });
      });
      const kcalls = () => { try { return fs.readFileSync(path.join(pk.dir, 'fake-kernel-calls.log'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)); } catch { return []; } };
      let r = await cli10(['open', `${SITE10}/login#vs-login=login`]);
      await until10(() => (dw10.stats()[0] || {}).kernel);
      const st10 = dw10.stats()[0] || {};
      ok(r.code === 0 && gateOf(st10.kernel) && st10.kernel.protocol === 1, `⑩ the REAL ${ver10} drives the kernel on ${SITE10}`, JSON.stringify({ r, kernel: st10.kernel }));
      ok(gateOf(logins10.addOwn({ origin: SITE10, username: 'alice', password: PW10 }).ok) && verdictOf(logins10.grant(`web-login:${SITE10}#alice`, 'this-account', `session:${CID10}`).ok), '⑩ the owner keeps a login for the site in the vault and grants this account to the conversation');
      const ret10 = await cli10(['login']);
      ok(ret10.code === 1 && verdictOf(/\[login_retired\]/.test(ret10.err)), '⑩ `vibespace-browser login` is refused [login_retired] on the kernel too');
      const ru = await cli10(['fill', '#u', '--vault', `${SITE10}#alice/user`]);
      const rp = await cli10(['fill', '#pw', '--vault', `${SITE10}#alice/password`]);
      const inserts = kcalls().filter((c) => c.method === 'Input.insertText');
      const watchSess = new Set(kcalls().filter((c) => c.method === 'VibeSpace.enable').map((c) => c.session));
      ok(ru.code === 0 && rp.code === 0 && verdictOf(inserts.some((c) => c.params?.textLen === PW10.length && watchSess.has(c.session))),
        '⑩ `fill #u/#pw --vault` runs Hub isolated-world fill + Input.insertText on the watch\'s own page session over the kernel',
        JSON.stringify({ ru, rp, inserts }));
      ok(!rp.out.includes(PW10) && !rp.err.includes(PW10) && verdictOf(/Receipt vr-[0-9a-f]{12}\./.test(rp.out)), '⑩ the agent\'s answer (stdout + stderr) carries no value — what was filled and a receipt');
      // `new:<site>#bob/password --generate` — sealed into `pending: "register"` (24 chars) + ONE human-only Confirm/Discard card
      r = await cli10(['open', `${SITE10}/signup#vs-login=signup`]);
      logins10.grant(`web-login:${SITE10}#alice`, 'any-account', `session:${CID10}`);
      r = await cli10(['fill', '#npw', '--vault', `new:${SITE10}#bob/password`, '--generate']);
      const bob = eng10.secretGet(`web-login:${SITE10}#bob`);
      const bobRec = bob.ok && bob.value ? BL10.recordOf(bob.value.toString('utf8')) : null;
      const bobPw = bobRec?.pending?.password || '';
      ok(r.code === 0 && gateOf(bobRec) && bobRec.current === null && bobRec.pending?.kind === 'register' && bobPw.length === 24
        && !r.out.includes(bobPw) && !r.err.includes(bobPw)
        && notices10.length === 1 && notices10[0].action?.type === 'save-login' && notices10[0].action?.pending === 'register',
        '⑩ `fill #npw --vault new:...#bob/password --generate`: seals 24-char pending:"register" (current===null) and files ONE human-only Confirm/Discard For-you card',
        JSON.stringify({ out: r.out.slice(0, 300), pending: bobRec?.pending?.kind, len: bobPw.length, notices10 }));
      ok(gateOf(logins10.confirmOwn(`web-login:${SITE10}#bob`, { who: 'owner' }).ok)
        && BL10.recordOf(eng10.secretGet(`web-login:${SITE10}#bob`).value.toString('utf8')).current?.password === bobPw,
        '⑩ owner Confirm promotes bob\'s pending password to current («只有人能转正»)');
      const pre10 = recordedIds(kk);   // B-1279: the identities its keeper recorded, read before its end
      holdWorld(KR); await stopBounded(kk, pk.id, { why: 'user' }, { must: true });
      LD10.shutdown();
      await sleep(600);
      const left10 = standingIn(KR, pre10).map((pid) => { let c = ''; try { c = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').replace(/\0/g, ' ').slice(0, 120); } catch { } return `${pid} ${c}`; });
      ok(left10.length === 0, `⑩ the stop ended the kernel and the CLI's daemon — no process of this leg is left (${left10.join(' | ') || 'none'})`);
    } finally {
      try { dw10 && dw10.shutdown(); } catch { }
      try { kk.shutdown(); } catch { }
      try { await med10.shutdown(); } catch { }
      try { srv10 && srv10.close(); } catch { }
      try { LD10.shutdown(); } catch { }
      try { eng10.close(); } catch { }
      endWorld(KR);   // B-1279: its keeper's records, the driver's own word, the shared end
      await sleep(200);
      for (let i = 0; i < 5; i++) { try { fs.rmSync(KR, { recursive: true, force: true }); } catch { } if (!fs.existsSync(KR)) break; await sleep(250); }
    }
  })();
}

console.log('— ⑪ row B-a64a (主开发 r9163 (1)): THE REAL DRIVER after a minute of refused calls and dropped events — a session through its grant, its lease\'s Task Groups unread past the bound (the grant\'s pause fact = the unit\'s refusal), the page navigated and a tab opened by the person\'s own road, then the list reads again');
if (!world) skip('no chrome for the real-driver leg of row B-a64a');
else if (AB && med) {
  const BP = require('../src/browser-profiles.js');
  const PIDU = 'bp-0000a64a', BKU = 'bk-0000a64a';
  const pause = { v: false };
  const gu = await med.grantFor({ profileId: PIDU, browserKey: BKU, upstream: world.ver.webSocketDebuggerUrl, mode: M.SCOPE_MODE, paused: () => pause.v, unread: () => (pause.v ? 1 : 0) });   // r9197 (7): the unread part as its own cheap fact
  const envU = { ...BASE_ENV, HOME, AGENT_BROWSER_SESSION: 'vs-' + BKU, AGENT_BROWSER_NAMESPACE: NS_PREFIX + 'u', AGENT_BROWSER_CDP: gu.url, AGENT_BROWSER_IDLE_TIMEOUT_MS: '300000', AGENT_BROWSER_JSON: '1' };
  const abU = (args, timeout = 45000) => new Promise((res) => execFile('agent-browser', args, { env: envU, encoding: 'utf8', timeout }, (e, so, se) => { let j = null; try { j = JSON.parse(String(so).trim().split('\n').filter(Boolean).pop()); } catch { j = null; } res({ ok: !e, json: j, out: String(so).slice(0, 600), err: String(se || (e && e.message) || '').slice(0, 600) }); }));
  const say = (s) => console.log('  · ⑪ ' + s);
  const words = (r) => `${r.ok ? 'ok' : 'FAILED'} — ${(r.json ? JSON.stringify(r.json) : r.out || r.err).slice(0, 300)}`;
  const PAGE1 = 'data:text/html,<title>before</title><p>the page before the pause</p>';
  const PAGE2 = "data:text/html,<title>after</title><button id=b2 onclick=\"document.title='clicked'\">go on</button>";
  const o = await abU(['open', PAGE1]);
  if (!o.ok || !o.json || o.json.success !== true) skip(`row B-a64a: the real agent-browser did not open through its grant: ${o.err || o.out}`);
  else {
    holdDrivers();
    const info0 = await abU(['session', 'info']);
    const d0 = ownDaemon(info0.json && info0.json.data, [XDG0, ROOT]);
    // THE PAUSE: the lease's Task Groups stand unread past the bound — the keeper's grant fact turns to the unit's own refusal
    const t0 = Date.now();
    pause.v = BP.unreadBoundRefusal({ label: 'Team browser' });
    const during1 = await abU(['snapshot']);
    say(`while paused, the agent's snapshot through its daemon: ${words(during1)}`);
    // the PERSON's own road (the browser's own address, never the grant): the lease's page navigates, and one new tab opens
    const person = cdpClient(world.ver.webSocketDebuggerUrl); await person.open;
    const tgs = (await person.call('Target.getTargets')).result.targetInfos;
    const tg = tgs.find((x) => x.type === 'page' && x.title === 'before');
    let navigated = false, personTab = null;
    if (tg) {
      const sid = (await person.call('Target.attachToTarget', { targetId: tg.targetId, flatten: true })).result.sessionId;
      await person.call('Page.navigate', { url: PAGE2 }, sid);
      for (let i = 0; i < 50 && !navigated; i++) { const r = await person.call('Runtime.evaluate', { expression: 'document.title', returnByValue: true }, sid); navigated = !!(r.result && r.result.result && r.result.result.value === 'after'); if (!navigated) await new Promise((r2) => setTimeout(r2, 100)); }
      const ct = await person.call('Target.createTarget', { url: 'data:text/html,<title>person-tab</title>' });
      personTab = ct.result ? ct.result.targetId : null;
    }
    // r9199: the connections the daemon HOLDS on its grant while paused — an event can flow toward the paused channel only through one
    const connsDuring = (() => { try { const v = (med.list() || []).find((x) => x.profileId === PIDU && x.browserKey === BKU); return v ? v.connections : null; } catch { return null; } })();
    // the rest of the minute, with one more ask of the agent half-way
    while (Date.now() - t0 < 30000) await new Promise((r) => setTimeout(r, 500));
    const during2 = await abU(['get', 'title']);
    say(`half a minute in, the agent's get title: ${words(during2)}`);
    while (Date.now() - t0 < 61000) await new Promise((r) => setTimeout(r, 500));
    const tookU = med.takeUnreadDropped({ profileId: PIDU, browserKey: BKU }) || {}; const dropped = Number.isInteger(tookU.dropped) ? tookU.dropped : null;
    // THE LIST READS AGAIN: the pause lifts (the keeper's fact back to the person's drive, nobody drives)
    pause.v = false;
    const info1 = await abU(['session', 'info']);
    const d1 = ownDaemon(info1.json && info1.json.data, [XDG0, ROOT]);
    const snap = await abU(['snapshot']);
    const snapText = snap.json && snap.json.data ? JSON.stringify(snap.json.data) : '';
    const click = await abU(['click', '#b2']);
    const title = await abU(['get', 'title']);
    const tabs = await abU(['tab', 'list']);
    say(`the minute: ${Math.round((Date.now() - t0) / 1000)} s · events not forwarded ${dropped} · connections the daemon held on its grant while paused ${connsDuring} · the person's road navigated ${navigated}, its tab ${personTab ? 'opened' : 'NOT opened'}`);
    // r9199: the dropped count is asserted only where an event COULD flow — a connection the daemon held on its grant through the pause;
    // with none (this driver asks its targets afresh at each command, Target.setDiscoverTargets, refused while paused) it is said by name
    // r9250: a connections read that FAILED is said as not read, never as none
    if (connsDuring === null || connsDuring === undefined) ok(false, '⑪ the connections the daemon held on its grant through the pause could NOT be read (the mediator\'s grant view) — not read, never «none»', { connsDuring });
    else if (Number(connsDuring) > 0) ok(Number(dropped) >= 1, `⑪ the daemon held ${connsDuring} connection(s) on its grant through the pause and the person's navigation flowed toward it: ${dropped} event(s) not forwarded`, { connsDuring, dropped });
    else say(`the daemon held NO connection on its grant through the pause (it asks its targets afresh at each command — Target.setDiscoverTargets, refused while paused), so no event could flow toward it: the count stays printed (${dropped}); recovering after MISSED events is not exercised by this driver at this version on this road`);
    say(`after the lift — session info: ${words(info1)}`);
    say(`after the lift — snapshot: ${words(snap)}`);
    say(`after the lift — click #b2: ${words(click)} · get title: ${words(title)} · tab list: ${words(tabs)}`);
    ok(!!tg && navigated && !!personTab, '⑪ the premise: the person\'s own road navigated the lease\'s page and opened a tab of its own while the channel was paused', { tg: !!tg, navigated, personTab });
    ok(!during1.ok && /groups_unread_bound/.test(during1.out + during1.err) && !during2.ok && /groups_unread_bound/.test(during2.out + during2.err),
      '⑪ while paused the agent\'s asks through its REAL daemon are refused, and the unit\'s own code reaches it (never a bare driver error)', { during1: words(during1), during2: words(during2) });
    ok(!!d0 && !!d1 && d0.pid === d1.pid && String(d0.starttime) === String(d1.starttime) && stillThat(d0), '⑪ after a minute of refused calls and dropped events the REAL daemon still stands — the same process (pid and start)', { d0, d1 });
    ok(snap.ok && /go on/.test(snapText) && !/the page before the pause/.test(snapText), '⑪ its next snapshot shows the page AS IT IS NOW (the person\'s navigation), not the page at the pause', words(snap));
    ok(click.ok && title.ok && title.json && title.json.data && JSON.stringify(title.json.data).includes('clicked'), '⑪ one act works after the lift (a click lands: the page\'s own title says it)', { click: words(click), title: words(title) });
    try { person.ws.close(); } catch { /* gone */ }   // the daemon is ended with the run's own (holdDrivers, the run's end)
  }
  med.revoke({ profileId: PIDU, browserKey: BKU });
}

if (med) med.shutdown();
if (raw) raw.ws.close();
// 主开发 r10222 (B-1279): WHAT THE JUDGE TAKES ON ITS WORD, THE RUN PROVES — the folder each version probe names (CLI_TMP) lies under the
// suite's own root (a scratch folder of the run's own) and is the TMPDIR BASE_ENV carries to every start that spreads it (a version probe
// has no product answer of its own: what the product's CLI reads is that TMPDIR, B-2241)
{ const underRoot = (v, d) => { const s = String(v == null ? '' : v); return s === d || s.startsWith(d + '/'); };
  const tmpFaults = (t, root = ROOT) => [!underRoot(t, root) && `its temp folder ${t} is not under its root ${root}`, t !== BASE_ENV.TMPDIR && `it names ${t} where BASE_ENV carries ${BASE_ENV.TMPDIR}`].filter(Boolean);
  ok(tmpFaults(CLI_TMP).length === 0 && fs.existsSync(CLI_TMP), `r10222: the temp folder the version probes name at their starts (${CLI_TMP}) lies under the suite's own root, a scratch folder of the run's own, and is the TMPDIR BASE_ENV carries`, tmpFaults(CLI_TMP));
  const planted = path.join(path.dirname(ROOT), `${path.basename(ROOT)}-elsewhere`, 'cli-tmp');
  ok(tmpFaults(planted).length === 2 && /is not under its root/.test(tmpFaults(planted)[0]), 'r10222 RED: a temp folder planted outside the root fails the leg', tmpFaults(planted)); }
// 主开发 r10228: every start's env compared at ITS OWN start (each red there by its kind and its call) — its planted red here, its count after the suite's end
{ const one = envUnequalWords('version probe', 'leg planted', 2, { A: '1', TMPDIR: '/r/t' }, { A: '1', TMPDIR: '/r/u' }), order = envUnequalWords('version probe', 'planted', 1, { A: '1', B: '2' }, { B: '2', A: '1' }), same = envUnequalWords('version probe', 'planted', 1, { A: '1', B: '2' }, { A: '1', B: '2' });
  ok(one.includes("the version probe's env at its start 2 (leg planted) is NOT") && !!order && same === '', 'r10228 RED: a start whose env differs in one value, or only in the order of its names, is red by its kind and its call; an equal one is silent', { one, order, same }); }
{ const B0 = { A: '1', B: '2' }, gained = envGainWords('driver ask', 'planted', 1, B0, { A: '1', B: '2', TMPDIR: '/r/t' }, 'TMPDIR', '/r/t'), first = envGainWords('driver ask', 'planted', 2, B0, { TMPDIR: '/r/t', A: '1', B: '2' }, 'TMPDIR', '/r/t'),
    two = envGainWords('driver ask', 'planted', 3, B0, { A: '1', B: '2', TMPDIR: '/r/t', C: '3' }, 'TMPDIR', '/r/t'), had = envGainWords('driver ask', 'planted', 4, { ...B0, TMPDIR: '/r/s' }, { ...B0, TMPDIR: '/r/t' }, 'TMPDIR', '/r/t');
  ok(gained === '' && /at its start 2 \(planted\) is NOT its env as it was with exactly one name gained \(TMPDIR, at its end\)/.test(first) && !!two && !!had, 'r10233 RED: a world-root ask whose env gains TMPDIR anywhere but its end, gains a second name, or had a TMPDIR already, is red by its kind and its call; exactly one name gained at the end is silent', { gained, first, two, had }); }
// ═══ ⑫ B-f1b5 (主开发 r11600 N2; lane bl-tests-chrome by a named exception): THE REAL DRIVER MEETS THE SPLIT CREATE, THROUGH THE TOOL ═══
// On a profile whose planned place lists a site, every tab the REAL driver makes with an address is born EMPTY at the hub's proxy, sent
// by the hub on its own socket, and answered late (B-f1b5, cdp-mediator placeForward / placeSplitReply). No leg had met that with the
// real driver. Here: the real keeper (its location hold armed by the profile's own place), the REAL mediator, the real routes and
// `vibespace-browser`, and a real Chrome on a profile whose proxy is a DEAD loopback port. The keeper hands Chrome ONE proxy argument, the
// hub's own forwarder (src/server/egress-proxy.js) with the profile's proxy behind it, and no bypass list: the loopback page loads by
// Chrome's own implicit rule for loopback, and every other request goes to the forwarder, which dials only the profile's proxy (a dead
// port here) and answers its failure with a 502, never a direct connection — so nothing leaves the machine. `tab new` to a LISTED and to an UNLISTED address, on a MEDIATED profile and on a SHARED one
// (the scope road). Read: the tool's answer and its time, the tab's address as the driver reads it afterwards (`get url`), and the
// listed page's first script having read the PLANNED place; the unlisted page's first script reading NO place at all. NO RED OF ITS OWN
// (主开发 r11661): the reds of the order stand where the order is made (test-browser-mediation ⑩, and test-browser-geo-hold-chrome on
// real Chrome); this section reads what only the real driver can show — its answer, its time, the address it reads afterwards — and those
// marks fail by themselves on a hang or a wrong address. A HANG ENDS THE SECTION at its first (a call its 90 s bound ended is red and
// said; nothing more is asked). A box row of the integrator (主开发 r11600).
console.log('— ⑫ B-f1b5 the real driver meets the split create — `tab new` through the tool on a profile whose place lists a site');
{
  const Kk = require('../src/server/browser-keeper.js'), Ff = require('../src/browser-facts.js'), D12 = require('../src/server/browser-dialogs.js');
  const REAL12 = (() => { try { return Ff.binaryResolver('agent-browser', BASE_ENV)(); } catch { return null; } })();
  if (REAL12) probeEnvLeg('leg 12 (REAL12)');   // 主开发 r11661 (1): the probe names its env at its start (the end's count reads every probe)
  let ver12 = null; try { ver12 = REAL12 ? execFileSync(REAL12, ['--version'], { encoding: 'utf8', timeout: 8000, env: driverEnv(BASE_ENV, { roots: [ROOT], tmp: CLI_TMP, home: path.join(ROOT, 'probe-home') }) }).trim() : null; } catch { }
  if (!ver12) skip(`${DRIVER.skip} ⑫ no real agent-browser resolves past the shim — the split-create leg needs it`);
  else if (!CHROME) skip('⑫ no chrome on this box for the split-create leg');
  else await (async () => {
    const KR = scratch('mc12'); fs.rmSync(KR, { recursive: true, force: true }); WORLD_ROOTS.push(KR);
    const KH = path.join(KR, 'h'), KXD = path.join(KR, 'x');
    for (const d of [path.join(KH, '.agent-browser'), KXD]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
    driverHome(KH);   // B-8695 follow (r4974 (1)): the driver's line in this home from its first launch (as ④'s; test-architecture §47g)
    const kenv = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD };
    const quiet = { log() { }, warn() { }, error() { } };
    const PLACE12 = { latitude: 12.5, longitude: 45.25 };   // a stand-in place: a round made-up pair (no person's, no city's)
    // the loopback page: its FIRST script reads the position and reports it (the place, or the error's code)
    const reports12 = [];
    const page12 = http.createServer((req, res) => {
      const u = new URL(req.url, 'http://x');
      if (req.method === 'POST' && u.pathname === '/report') { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => { try { reports12.push({ at: Date.now(), ...JSON.parse(b) }); } catch { /* not ours */ } res.end('ok'); }); return; }
      const k = JSON.stringify(String(u.searchParams.get('k') || '').replace(/[^\w-]/g, ''));
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(`<!doctype html><meta charset="utf-8"><title>p12</title><script>const k=${k},t0=Date.now();const say=(o)=>fetch('/report',{method:'POST',body:JSON.stringify({k,...o,ms:Date.now()-t0})});navigator.geolocation.getCurrentPosition((p)=>say({lat:p.coords.latitude,lng:p.coords.longitude}),(e)=>say({err:e.code}),{timeout:3000});</script>`);
    });
    const P12 = await freePort(); await new Promise((r) => page12.listen(P12, '127.0.0.1', r));
    const ORIGIN12 = `http://127.0.0.1:${P12}`, DEAD12 = await freePort();   // nothing listens on DEAD12: the location provider's call ends there
    const med12 = MED.create({ log: quiet }); await med12.listen();
    const KEY12 = 'bk-0000f1b2', TOKEN12 = 'vsst_mc12_place', SID12 = 'sess-mc12';
    const KEY12S = 'bk-0000f1b3', TOKEN12S = 'vsst_mc12_place_s', SID12S = 'sess-mc12s';
    const kk = Kk.create({ ...socketPlaces(), dataDir: path.join(KR, 'data'), homeDir: KH, env: () => kenv, serverSetting: () => undefined, liveKeys: () => new Set([KEY12, KEY12S]), runtime: Ff.createBrowserRuntime({ env: kenv }), facts: Ff.createBrowserFacts({ env: kenv }), log: quiet, install: false, tickMs: 3600e3, mediator: med12, daemonTable: heldTable(runHeld) });
    let srv12 = null, dw12 = null;
    try {
      const placeEnv = { location: { mode: 'value', value: PLACE12, sites: [ORIGIN12] } };
      const pm = kk.createProfile({ label: 'Placed mediated', proxy: `http://127.0.0.1:${DEAD12}`, sharing: 'instance' }, { owner: { kind: 'instance', id: null } });
      const ps = kk.createProfile({ label: 'Placed shared', proxy: `http://127.0.0.1:${DEAD12}` }, { owner: { kind: 'instance', id: null } });
      const e1 = await kk.setEnvironment(pm.id, { environment: placeEnv }), e2 = await kk.setEnvironment(ps.id, { environment: placeEnv });
      const sessions12 = new Map([[SID12, { agentToken: TOKEN12, _browserKey: KEY12, _browserVariant: 'D', _browserEnv: null, name: 'Chat place', cwd: KR }],
        [SID12S, { agentToken: TOKEN12S, _browserKey: KEY12S, _browserVariant: 'D', _browserEnv: null, name: 'Chat place shared', cwd: KR }]]);
      dw12 = D12.create({ keeper: kk, log: quiet, leaseCountOf: () => 1, holdersOf: () => [] });
      const R12 = require('../src/routes/browser.js');
      R12.setup({ keeper: kk, activeSessions: sessions12, dialogs: dw12, tasksForSession: () => [] });
      const express12 = require(path.join(REPO, 'node_modules/express'));
      const app12 = express12(); app12.use(express12.json()); app12.use(R12.router);
      srv12 = http.createServer(app12); const port12 = await freePort(); await new Promise((r) => srv12.listen(port12, '127.0.0.1', r));
      await kk.attach({ profileId: pm.id, browserKey: KEY12, sessionId: SID12 });
      await kk.attach({ profileId: ps.id, browserKey: KEY12S, sessionId: SID12S });
      const PW12 = path.join(KR, 'passwd.cjs'); fs.writeFileSync(PW12, `const os = require('os'); const real = os.userInfo; os.userInfo = (o) => ({ ...real(o), homedir: ${JSON.stringify(KH)} });\n`);
      const cli12 = (token, args) => new Promise((resolve) => {
        const env12 = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD, VIBESPACE_API: `http://127.0.0.1:${port12}`, VIBESPACE_SESSION_TOKEN: token, VIBESPACE_SESSION_CWD: KR };
        const t0 = Date.now(), c = spawn(process.execPath, ['--require', PW12, path.join(REPO, 'data/bin/vibespace-browser'), ...args], { env: env12, cwd: KR });
        let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
        let hung = false; const t = setTimeout(() => { hung = true; c.kill('SIGKILL'); }, 90000);
        c.on('exit', (code) => { clearTimeout(t); resolve({ code, out, err, ms: Date.now() - t0, hung }); });
      });
      const reportOf = async (k) => { const t0 = Date.now(); while (Date.now() - t0 < 5000 && !reports12.some((x) => x.k === k)) await sleep(50); return reports12.find((x) => x.k === k) || null; };
      const isPlace12 = (x) => !!x && x.lat !== undefined && Math.abs(x.lat - PLACE12.latitude) < 1e-6 && Math.abs(x.lng - PLACE12.longitude) < 1e-6;
      // r11661 (4): A HANG ENDS THE SECTION at its first — a call its 90 s bound ended is red and said, and nothing more is asked
      const HANG = Symbol('hang');
      const call = async (token, args) => { const r = await cli12(token, args); if (r.hung) { ok(false, `⑫ B-f1b5 a HANG: \`vibespace-browser ${args.join(' ')}\` was ended by its 90 s bound — the section asks nothing more`, JSON.stringify({ args, out: r.out.slice(-300), err: r.err.slice(-300) })); throw HANG; } return r; };
      const one = async (token, k, url) => {
        const nw = await call(token, ['tab', 'new', url]), gu = await call(token, ['get', 'url']);
        return { nw: { code: nw.code, ms: nw.ms, out: nw.out.trim().slice(0, 300), err: nw.err.trim().slice(0, 300) }, url: gu.out.trim(), urlCode: gu.code, rep: await reportOf(k) };
      };
      const at = (k) => `${ORIGIN12}/geo?k=${k}`, un = (k) => `http://localhost:${P12}/geo?k=${k}`;   // localhost is not the listed origin (127.0.0.1)
      const unlistedRead = (rep) => (!rep ? 'nothing inside the wait (5 s)' : rep.lat !== undefined ? `A PAIR (${rep.lat}, ${rep.lng})` : `the error code ${rep.err}`);
      try { for (const [road, token, tag] of [['mediated', TOKEN12, 'm'], ['scope (shared)', TOKEN12S, 's']]) {
        const L = await one(token, `n2-${tag}-listed`, at(`n2-${tag}-listed`)), U = await one(token, `n2-${tag}-unlisted`, un(`n2-${tag}-unlisted`));
        console.log(`  · ⑫ ${road}: tab new LISTED — the tool answered ${L.nw.code} in ${L.nw.ms} ms, the driver reads the tab at ${L.url}, the page read ${JSON.stringify(L.rep)} · tab new UNLISTED — ${U.nw.code} in ${U.nw.ms} ms, at ${U.url}, its first script read ${unlistedRead(U.rep)}`);
        ok(gateOf(e1 && e1.ok !== false) && gateOf(e2 && e2.ok !== false) && L.nw.code === 0 && L.urlCode === 0 && gateOf(L.url.startsWith(at(`n2-${tag}-listed`))) && verdictOf(isPlace12(L.rep)),
          `⑫ B-f1b5 the REAL ${ver12} on the ${road} road: \`tab new\` to a LISTED site answers 0 (${L.nw.ms} ms) — the tab born empty, placed, sent by the hub; the driver then reads it AT its address, and the page's first script read the PLANNED place`, JSON.stringify(L));
        ok(U.nw.code === 0 && U.urlCode === 0 && verdictOf(U.url.startsWith(un(`n2-${tag}-unlisted`))), `⑫ B-f1b5 the ${road} road: \`tab new\` to an UNLISTED site answers 0 (${U.nw.ms} ms) and the driver reads the tab at its address (born empty too, r11597 M2)`, JSON.stringify(U));
        // r11661 (2): THE PLANNED PLACE IS A LISTED SITE's ONLY, AND NO PLACE AT ALL REACHES AN UNLISTED ONE
        ok(!(U.rep && U.rep.lat !== undefined), `⑫ B-f1b5 the ${road} road: the UNLISTED page's first script read NO place — ${unlistedRead(U.rep)}; never the planned pair, never any pair`, JSON.stringify(U.rep));
      } } catch (e) { if (e !== HANG) throw e; }
    } finally {
      try { dw12 && dw12.shutdown(); } catch { }
      try { kk.shutdown(); } catch { }
      try { await med12.shutdown(); } catch { }
      try { srv12 && srv12.close(); } catch { }
      try { page12.close(); } catch { }
    }
  })();
}
// B-1279 (主开发 r8222 (3)): the suite's own end and its verdict — what the run named, and what of it still stands
endDone = endAll();
console.log(`the end: ${endDone.ended.signalled.length} process(es) the run held ended by pid + start time (${endDone.ended.hard.length} by the hard signal) — ${endDone.v.line}`);
// B-737b: a run that started no process names none — its verdict is then said, never counted (a skipped run vouches for nothing);
// B-1279 (主开发 r8537): unless the real driver ran (this suite runs only with it and a Chrome) — a run that then named nothing is red
const vj = verdictJudged(endDone.v, { ranDriver: !!AB && !!CHROME });
if (vj.judged) ok(vj.pass, vj.text, endDone.v.standing.map((x) => `${x.pid} (${x.kind}, from ${x.from})`)); else console.log(vj.text);
// 主开发 r10228 / r10233: THE COUNT, after the end (its asks too) — every kind named, 0 included; a probe the suite always makes
{ const kinds = [...new Set(['version probe', 'driver ask', "driver ask (a world's root only)", ...envSaid.keys()])];
  ok(envUnequal.length === 0 && envSaid.get('version probe') > 0, `r10228 / r10233: each start's env compared at its own start — byte for byte what it was, or (a driver ask handed only a world's root) exactly one name gained, TMPDIR: ${kinds.map((k) => { const c = envSaid.get(k) || 0; return `${k} ${c} start${c === 1 ? '' : 's'}${envGained.has(k) ? ', each one name gained (TMPDIR)' : ''}`; }).join(', ')}`, envUnequal); }
cleanup();
if (fail) { console.log(`\n${fail} FAILED (${pass} passed${skipped ? ', ' + skipped + ' skipped' : ''})`); process.exit(1); }
if (skipped) { console.error(`\nSKIPPED (${skipped} skipped, ${pass} passed — a skip is never green)`); process.exit(2); }
console.log(`\nALL PASS (${pass})`);
process.exit(0);
