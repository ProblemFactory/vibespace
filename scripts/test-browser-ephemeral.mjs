#!/usr/bin/env node
// THE MANAGED EPHEMERAL BROWSER (docs/design-browser-takeover.md §5, chunk C3;
// the owner 2026-09-24: "VibeSpace takes the browser over completely"). FAST
// tier: a fake `agent-browser` (a real `sleep` is its daemon), the REAL keeper,
// the REAL routes on an express app listening on 0, the SHIPPED CLI, scratch
// dirs and an isolated $HOME only — no real browser, no port claimed by name.
//
//   ① PURE (src/browser-profiles.js + src/browser-trace.js): the ephemeral
//      record's shape (owned by the conversation, never mediated), the registry
//      admits it only in that shape, the attachment set never lists it (no
//      handle, `profile_required` unaffected), the ceiling COUNTS it and the
//      count seam's holders (D2) and answers the typed `browser_cap` naming
//      every holder and the way out — a named start keeps its `cap` sentence
//      (control); the pairs verdict; a child's pairs; the housekeeping sweep
//      never touches its directory.
//   ② THE KEEPER + ROUTES + CLI: a conversation's first page verb records ONE
//      ephemeral record (ns `vs-<key>`), ONE lease aliased `ephemeral`, ONE
//      audit line, and `/resolve` answers `kind:'ephemeral'` with the
//      session's EXACT spawn pairs — the browser-env resolver is never asked
//      (no re-run of the ladder); the launch ran under those pairs; a second
//      verb reuses it; `profiles` omits it and `status` names it; an idle-out
//      (the daemon's pid gone) is recorded `stopped` without an error and the
//      next verb relaunches; the live view's stream port for it equals the
//      legacy ephemeral path's (parity); the takeover pauses its verbs; a fork
//      key gets its own record, a child handle its own (reaped with the
//      parent); conversation death drops the lease, stops the browser and
//      REMOVES the record — a named profile never (control); six holders
//      (named + ephemeral + a desktop app through the seam) ⇒ the seventh
//      conversation's first verb is refused `browser_cap` by name.
//      r2: every /resolve kind names the keeper's socket root (`socketDir` /
//      `runtimeDir`; rung H only `hostSocketBase`), and a decoy SOCKET_DIR +
//      XDG_RUNTIME_DIR in the shell still lands the shipped CLI on the keeper's
//      root (the r1 verb table beside a CLI copy is the control).
//      r3: the CONFIG FILE is named, never searched — the keeper launches a
//      browser whose pairs carry none with ITS machine file, /resolve names the
//      same file, the command from a directory holding an agent-browser.json
//      runs with it; the file is the user config by the one rule; a torn user
//      file names none (said); the pre-r3 keeper (patched copy) is the control.
//   r4: the keeper's memo names its file only while lstat says it is its own
//      regular file with its content — a swapped-in symlink / an edit is
//      re-written (the r3 existsSync check in a patched copy is the control).
//   ③ RESOURCE REPORT + RESTART (2026-09-25, the owner's ruling): an
//      over-threshold sample is REPORTED — ONE notice, the browser keeps
//      running, its next verb is served, nothing is parked; a new keeper over
//      the same data dir (a
//      server restart) ADOPTS a live ephemeral daemon under its recorded pairs
//      and records a gone one stopped.
//   ④ LANE H (2026-09-25 — the owner watched an agent's ephemeral browser start
//      and saw nothing: no live view, no recorded action): the managed
//      ephemeral browser is a FIRST-CLASS HOLDER — its lease is a row of the
//      digest's `leases` (and the status route's) while its browser is ready,
//      marked `ephemeral`, and leaves on an idle-out; its start / every verb /
//      its stop are lease-seam events carrying its conversation; a listener's
//      promise (the recorder arming) HOLDS the verb until it resolves, so the
//      first command lands on a tapped stream; the REAL recorder over this
//      keeper arms a viewer-less tap on THAT browser (EPHEMERAL_REF) and files
//      the navigation under data/browser-trace/ephemeral; a view of a stopped
//      one is refused `browser_stopped` without asking the CLI (which would
//      launch a daemon); `browserLive` says 'ephemeral'. CONTROL: a keeper copy
//      (scripts/mutant-copy.mjs) whose holder rows drop the ephemeral ⇒ no
//      digest row, no browserLive, and the recorder arms NOTHING.
import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, scratchHome, deadPorts } from './scratch.mjs';
import { socketPlaces } from './lib/keeper-record-ends.mjs';   // 主开发 r9818 (B-1279): every keeper of this suite on the run's own short socket folder
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { endId, idOf as identityNow } from './lib/ends-by-identity.mjs';
import { suiteBirths } from './lib/suite-births.mjs';   // B-a2fc (主开发 r16016): what the stand-ins below start is held by its own birth, pid AND start, and ended by it
const [DEAD_CDP1, DEAD_CDP2, DEAD_CDP3] = await deadPorts(3); // the fake's cdp-url: a port the kernel just released, never a fixed one (§81)
const require = createRequire(import.meta.url);
const B = require('../src/browser-profiles.js');
const F = require('../src/browser-facts.js');
const K = require('../src/server/browser-keeper.js');
const S = require('../src/browser-stream.js');
const SL = require('../src/server/signal-ledger.js');   // the keeper's own record of whom it signalled
const TR = require('../src/browser-trace.js');
const LIMITS = require('../src/keeper-limits.js');

let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 600) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const threw = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const REPO = new URL('..', import.meta.url).pathname;

// ── scratch world ──
const ROOT = scratch('browser-ephemeral');
function cliTmpOf(root) { const d = path.join(root, 'cli-tmp'); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); return d; } // B-2241 (主开发 r5680): the shipped CLI's TMPDIR is this suite's own, so its run directory <TMPDIR>/vibespace-browser-cwd-<uid> is never the machine-shared /tmp one
fs.rmSync(ROOT, { recursive: true, force: true });
const fakeHome = scratchHome('browser-ephemeral-home', fs, ['.agent-browser', '.vibespace']);
const DATA = path.join(ROOT, 'data'); fs.mkdirSync(DATA, { recursive: true });
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
const AB_STATE = path.join(ROOT, 'ab-state'); fs.mkdirSync(AB_STATE, { recursive: true });
const SOCK = path.join(ROOT, 'sock'); fs.mkdirSync(SOCK, { recursive: true });
const PATH_ENV = `${BIN}:${path.dirname(process.execPath)}:${process.env.PATH || '/usr/bin:/bin'}`;
const BORN = suiteBirths(ROOT, ok);   // every stand-in writes the birth of what it starts there; each leg's and each section's end reads them all

// DOES THAT PROCESS STILL RUN? One that has ended keeps its NUMBER, and signal 0 answers for it, until whoever it was left to has collected
// it: at once on most machines, later on others. A hosted run read a browser as «still there» right behind its end, by the number, while
// the end itself, which reads the state too, was done with it. The suite and its stand-ins read what the keeper and the births' end
// read: an ended process that nobody has collected yet holds nothing and is over. `there` is the number alone.
const ALIVE_SRC = `const there = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const alive = (pid) => { if (!there(pid)) return false; try { const t = fs.readFileSync('/proc/' + pid + '/stat', 'latin1'); return t[t.lastIndexOf(')') + 2] !== 'Z'; } catch { return false; } };`;

// THE FAKE agent-browser: state per NAMESPACE, its daemon a real `sleep`; every
// launch logs the env it ran under (so the suite can see WHICH pairs a launch
// used); page verbs start the daemon themselves like the real CLI and log the
// namespace they reached; `stream status` answers a port derived from the ns.
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const st = process.env.FAKE_AB_STATE; const ns = process.env.AGENT_BROWSER_NAMESPACE || 'default';
const f = path.join(st, ns + '.json');
const writeState = (s) => { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); };   // the fake's state by a temp file of its own process and a rename: no verb's read meets a torn file when two of its processes run at once (lane bl-loop-b, 主开发 r5152)
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
${ALIVE_SRC}
const out = (o) => { process.stdout.write(JSON.stringify(o) + '\\n'); };
const argv = process.argv.slice(2).filter((x) => x !== '--pin-tab' && x !== '--json');
const [a, b] = argv;
${BORN.src}
const launch = (by) => { let s = read(); if (!(s && alive(s.pid))) { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); born(c.pid, 'the browser of ' + ns); s = { pid: c.pid }; writeState(s); fs.appendFileSync(path.join(st, 'launches.log'), JSON.stringify({ ns, pid: c.pid, by, session: process.env.AGENT_BROWSER_SESSION || null, socketDir: process.env.AGENT_BROWSER_SOCKET_DIR || null, idle: process.env.AGENT_BROWSER_IDLE_TIMEOUT_MS || null, config: process.env.AGENT_BROWSER_CONFIG || null }) + '\\n'); } return s; };
if (a === '--version') { console.log('agent-browser 0.38.0'); process.exit(0); }
if (a === 'session' && b === 'info') { const s = read(); const act = !!(s && alive(s.pid)); fs.appendFileSync(path.join(st, 'info.log'), JSON.stringify({ ns, socketDir: process.env.AGENT_BROWSER_SOCKET_DIR || null }) + '\\n'); out({ success: true, data: { active: act, namespace: ns, pid: act ? s.pid : null, session: process.env.AGENT_BROWSER_SESSION || null, socketDir: path.join(st, ns, 'run') } }); process.exit(0); }
if (a === 'open' && b === 'about:blank') { launch('open'); out({ success: true, data: { url: b } }); process.exit(0); }
if (a === 'close' && b === '--all') { const s = read(); let closed = 0; if (s && alive(s.pid) && signalBorn(s.pid, 'SIGKILL')) closed = 1; try { fs.unlinkSync(f); } catch { } fs.appendFileSync(path.join(st, 'closes.log'), JSON.stringify({ ns, socketDir: process.env.AGENT_BROWSER_SOCKET_DIR || null }) + '\\n'); out({ success: true, data: { closed } }); process.exit(0); }
if (a === 'stream' && b === 'status') { fs.appendFileSync(path.join(st, 'stream.log'), JSON.stringify({ ns }) + '\\n'); let h = 0; for (const ch of ns) h = (h * 31 + ch.charCodeAt(0)) % 9000; let fixed = 0; try { fixed = Number(fs.readFileSync(path.join(st, 'stream-port-' + ns), 'utf8')) || 0; } catch { } out({ success: true, data: { enabled: true, connected: false, port: fixed || 20000 + h, screencasting: false } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { const s = read(); if (!(s && alive(s.pid))) { out({ success: false, error: 'fake: no browser' }); process.exit(1); } out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:${DEAD_CDP1}/devtools/browser/fake-' + ns } }); process.exit(0); }
if (['open', 'snapshot', 'click', 'fill'].includes(a)) { launch(a); fs.appendFileSync(path.join(st, 'cmds.log'), JSON.stringify({ verb: a, ns, session: process.env.AGENT_BROWSER_SESSION || null, socketDir: process.env.AGENT_BROWSER_SOCKET_DIR || null, config: process.env.AGENT_BROWSER_CONFIG || null, cwd: process.cwd() }) + '\\n'); out({ success: true, data: { ok: true } }); process.exit(0); }
out({ success: false, error: 'fake agent-browser: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`, { mode: 0o755 });
const logOf = (name) => { try { return fs.readFileSync(path.join(AB_STATE, name), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const launches = () => logOf('launches.log');
const cmds = () => logOf('cmds.log');
const stateOf = (ns) => { try { return JSON.parse(fs.readFileSync(path.join(AB_STATE, ns + '.json'), 'utf8')); } catch { return null; } };
const { alive } = new Function('fs', `${ALIVE_SRC} return { alive };`)(fs);
/** that process has ended (`alive`); the bound is a guard against a hang, never a measure of anything */
const HANG_MS = 30000;
const over = async (pid, ms = HANG_MS) => { for (const t0 = Date.now(); alive(pid) && Date.now() - t0 < ms;) await new Promise((r) => setTimeout(r, 25)); return !alive(pid); };
let srv = null;
function cleanup() { try { srv?.close(); } catch { /* */ } for (const d of [ROOT, fakeHome]) fs.rmSync(d, { recursive: true, force: true }); }
BORN.arm(cleanup);   // on every road out (an exit, a throw, a signal: 130): what still runs is ended by its birth first, then the folders go

const KEY_A = 'bk-0000000a', KEY_F = 'bk-0000000f', KEY_P = 'bk-00000011';
const pairsFor = (key) => [...B.browserEnvFor({ browserKey: key, variant: B.VARIANTS.N, idleMs: 600000 }), `AGENT_BROWSER_SOCKET_DIR=${SOCK}`];

// ═══ ① PURE ═══════════════════════════════════════════════════════════════
console.log('— ① the ephemeral record, the set, the ceiling (PURE)');
{
  const rec = B.newProfileRecord({ id: 'bp-000000e1', label: B.ephemeralLabel('fix the login bug'), dir: null, ephemeral: true, owner: { kind: 'conversation', id: KEY_A }, now: 5 });
  ok(rec.ephemeral === true && rec.owner.kind === 'conversation' && rec.owner.id === KEY_A && rec.sharing === 'owner' && rec.provider === 'chromium' && rec.label === '(ephemeral) fix the login bug' && verdictOf(B.isEphemeralProfile(rec)), 'the record: ephemeral:true, owned by the CONVERSATION (its browser key), chromium, sharing owner, labelled "(ephemeral) <session name>"');
  ok(!B.isMediatedProfile({ ...rec, sharing: 'instance' }), 'an ephemeral record is never mediated (it has one conversation)');
  ok(verdictOf(B.isEphemeralProfile(B.newProfileRecord({ id: 'bp-000000e2', ephemeral: true, owner: { id: KEY_A + '.1' } }))), 'a CHILD key owns its own record');
  ok(verdictOf(/needs its conversation/.test(String((() => { try { B.newProfileRecord({ id: 'bp-000000e3', ephemeral: true, owner: { id: 'nope' } }); return ''; } catch (e) { return e.message; } })()))), 'an ephemeral record without a browser key is refused (the owner is what reaps it)');
  ok(B.ephemeralLabel('') === '(ephemeral) this conversation' && B.ephemeralLabel('a\u0007b') === '(ephemeral) a b', 'the label: a fallback, control characters folded');
  const reg = B.normalizeRegistry({ profiles: [rec, { ...rec, id: 'bp-000000e4', owner: { kind: 'instance', id: null } }, { id: 'bp-00000001', label: 'Work', owner: { kind: 'instance' } }] });
  ok(reg.profiles.map((p) => p.id).join() === 'bp-000000e1,bp-00000001', 'the registry ADMITS a well-shaped ephemeral record and DROPS one claiming `ephemeral` with a foreign owner');
  const work = { id: 'bp-00000001', label: 'Work', dir: '/p' };
  const set = B.attachmentsFor({ leases: [{ profileId: rec.id, browserKey: KEY_A, alias: 'ephemeral', since: 1 }], profiles: [rec, work], browserKey: KEY_A });
  ok(set.attachments.length === 0 && set.handles.length === 0 && B.resolveHandle({ set }).kind === 'none', 'the ephemeral lease is NOT an attachment: no handle, a bare command still resolves `none`');
  const set2 = B.attachmentsFor({ leases: [{ profileId: rec.id, browserKey: KEY_A, alias: 'ephemeral', since: 1 }, { profileId: work.id, browserKey: KEY_A, since: 2 }], profiles: [rec, work], browserKey: KEY_A });
  ok(set2.attachments.length === 1 && B.resolveHandle({ set: set2 }).kind === 'attachment', '…and beside ONE named attachment the set is one — `profile_required` is unaffected by it');
  const live = (id, label, ephemeral = false) => ({ profileId: id, label, state: 'ready', ephemeral });
  const L6 = { CONCURRENT_CAP: 6 };
  const five = [live('bp-00000001', 'Shopping'), live('bp-00000002', 'Work'), live('bp-000000e1', '(ephemeral) session B', true), live('bp-000000e5', '(ephemeral) session C', true), live('bp-000000e6', '(ephemeral) session D', true)];
  ok(B.ceilingVerdict(five, [], L6, { ephemeral: true }) === null, 'five live browsers of six: no refusal');
  const v = B.ceilingVerdict(five, [{ profileId: 'bp-00000001', browserKey: KEY_P }], L6, { ephemeral: true, others: [{ label: 'GIMP', kind: 'desktop-app' }], idleMs: 900000 });
  // MULTIVIEW D4 / B-325a (docs/design-browser-multiview.zh.md §4): the ceiling still COUNTS every holder (ephemerals,
  // the desktop app through the seam) but NAMES only the asking conversation's own — here nobody asks ⇒ nobody is named
  ok(gateOf(v) && v.code === 'browser_cap' && v.scope === 'machine' && v.holders.length === 0 && v.others === 6, 'five browsers + one desktop app through the seam ⇒ browser_cap at SIX (ephemerals and the desktop app counted) — no holder named for a caller that holds none', v);
  ok(gateOf(/machine ceiling reached/.test(v.error)) && gateOf(/6 browsers are running/.test(v.error)) && gateOf(/shared with desktop apps/.test(v.error)) && gateOf(/none of them is yours — 6 are in other conversations or desktop apps/.test(v.error)) && gateOf(/idles out \(15 min without a command\)/.test(v.error)) && gateOf(/stopped by the user/.test(v.error)) && gateOf(/nothing of yours is queued/.test(v.error)) && verdictOf(v.remedy), 'the sentence says machine ceiling, COUNTS the others and keeps the two ways out (§5.3), with a remedy', v.error);
  // THE LEAK CHECK every refusal below runs: no other conversation's name, label or browser key, no desktop app's name
  const FOREIGN = /Shopping|session B|session C|session D|GIMP|Work|bk-00000011|bp-0000000[12]|bp-000000e[156]/;
  const leaks = (x, allow = null) => { const txt = JSON.stringify(x); return allow ? FOREIGN.test(txt.replace(allow, '')) : FOREIGN.test(txt); };
  ok(!leaks(v), 'the refusal (sentence + payload) carries NO other conversation\'s name, label or key, and no desktop app\'s name', JSON.stringify(v));
  const vMine = B.ceilingVerdict(five, [{ profileId: 'bp-00000001', browserKey: KEY_P }], L6, { ephemeral: true, others: [{ label: 'GIMP', kind: 'desktop-app' }], idleMs: 900000, browserKey: KEY_P + '.2' });
  ok(gateOf(vMine) && vMine.holders.length === 1 && vMine.holders[0].label === 'Shopping' && vMine.others === 5 && gateOf(/yours: Shopping; 5 are in other conversations or desktop apps/.test(vMine.error)) && !leaks(vMine, /Shopping|bp-00000001/g) && !vMine.holders.some((h) => h.sessions.length), 'asked by a HELPER of the conversation holding Shopping: only Shopping is named (its label, no lease ids), five are a count', vMine.error);
  // NEGATIVE CONTROL (patched copy): the pre-fix ceiling — every holder named with who leases it — trips the same leak check
  {
    const MB = mutantCopies('browser-ephemeral-leak', REPO);
    const src = fs.readFileSync(path.join(REPO, 'src/browser-profiles.js'), 'utf8');
    const anchor = "const mineOf = (r) => !!bk && (((leases || []).some((l) => l.profileId === r.profileId && parentKeyOf(l.browserKey) === bk)) || (!!r.owner && parentKeyOf(r.owner) === bk));";
    const namesAll = "  const holders = live.filter(mineOf).map((r) => ({ profileId: r.profileId, label: r.label || r.profileId, ephemeral: !!r.ephemeral, sessions: [], kind: r.ephemeral ? 'ephemeral' : 'profile' }));";
    const pre = src.includes(anchor) && src.includes(namesAll) ? editAnchor(editAnchor(src, anchor, 'const mineOf = () => true;', "src/browser-profiles.js"), namesAll, "  const holders = [...live.map((r) => ({ profileId: r.profileId, label: r.label || r.profileId, ephemeral: !!r.ephemeral, sessions: (leases || []).filter((l) => l.profileId === r.profileId).map((l) => l.browserKey), kind: r.ephemeral ? 'ephemeral' : 'profile' })), ...extra.map((o) => ({ profileId: null, label: String(o.label), ephemeral: false, sessions: [], kind: 'desktop-app' }))];", "src/browser-profiles.js") : null;
    ok(!!pre, 'NEGATIVE CONTROL setup: the narrowed ceiling\'s two lines are found in src/browser-profiles.js');
    if (pre) {
      const PB = MB.load('src/browser-profiles.js', pre, 'names-every-holder');
      const vPre = PB.ceilingVerdict(five, [{ profileId: 'bp-00000001', browserKey: KEY_P }], L6, { ephemeral: true, others: [{ label: 'GIMP', kind: 'desktop-app' }], idleMs: 900000 });
      ok(gateOf(vPre) && vPre.code === 'browser_cap' && verdictOf(leaks(vPre)), 'NEGATIVE CONTROL: the pre-fix naming (every holder, with who leases it) is caught by the leak check', JSON.stringify(vPre).slice(0, 300));
      for (const r of copiesCensus(MB.files, MB.dir, REPO, { label: 'leak control: ' })) ok(verdictOf(r.pass), r.name, r.detail);
    }
  }
  const named = B.ceilingVerdict(five, [], L6, { others: [{ label: 'GIMP', kind: 'desktop-app' }] });
  ok(gateOf(named) && named.code === 'cap' && verdictOf(/^browser ceiling reached \(6\/6 running/.test(named.error)), 'CONTROL: a named profile\'s start keeps its `cap` code and sentence');
  ok(B.ceilingVerdict(five.slice(0, 5), [], L6) === null && B.ceilingVerdict([...five, live('bp-00000009', 'X')], [], L6).code === 'cap', 'CONTROL: no seam, six named/ephemeral live ⇒ `cap` as before');
  const pv = B.ephemeralPairsVerdict(pairsFor(KEY_A), KEY_A);
  ok(gateOf(pv.ok) && pv.pairs.length === 4 && !B.ephemeralPairsVerdict(pairsFor(KEY_F), KEY_A).ok && !B.ephemeralPairsVerdict([], KEY_A).ok && !B.ephemeralPairsVerdict(null, KEY_A).ok, 'the pairs verdict: only pairs naming THIS conversation\'s browser are managed');
  ok(B.ephemeralDirOf(['AGENT_BROWSER_PROFILE=/s/x']) === '/s/x' && B.ephemeralDirOf(pairsFor(KEY_A)) === null, 'the directory: rung C\'s scratch dir, else none');
  const cp = B.childPairsOver(pairsFor(KEY_A), B.childEnvFor({ childKey: KEY_A + '.1', parentVariant: 'C' }));
  ok(gateOf(cp.includes(`AGENT_BROWSER_SESSION=vs-${KEY_A}.1`)) && gateOf(cp.includes(`AGENT_BROWSER_SOCKET_DIR=${SOCK}`)) && !cp.some((x) => x.startsWith('VIBESPACE_BROWSER=')), 'a child\'s pairs = the parent\'s, overridden by the child\'s own');
  ok(TR.sweepScope([rec, { ...work, provider: 'chromium' }]).map((p) => p.id).join() === 'bp-00000001' && TR.housekeepingVerdict({ profiles: [rec, { ...work, provider: 'chromium' }], now: 1 }).length === 1 && TR.forgetVerdict({ profile: rec }).code === 'not_ours', 'housekeeping: the trace sweep never touches an ephemeral dir, its row is not a profile row, it cannot be set aside');
}

// ═══ ② the keeper + routes + CLI ══════════════════════════════════════════
console.log('— ② the real keeper, the routes and the shipped CLI');
const express = require('express');
const R = require('../src/routes/browser.js');
const rtEnv = { PATH: PATH_ENV, HOME: fakeHome, FAKE_AB_STATE: AB_STATE };
// 2.369.200 integration (lane hooks-create H5 × this suite): the keeper's env (rtEnv) names no desktop and its PATH carries the
// system's Xvfb, so an UNSET window preference plans the hidden-window rung once H5's switch is on (OFF in 2.369.200 and 2.369.202) and the keeper launches with the display-
// planned copy (browser-env/display/…) — a fact of the box, never this suite's subject (the config the keeper NAMES): it pins
// headless, as test-browser-env pins a PATH without Xvfb; test-browser-display owns the display legs.
const settings = { 'browser.idleTimeoutMs': 600000, 'browser.noDisplayMode': 'headless' };
const notices = [];
let desktopApps = [];
const live = new Set([KEY_A, KEY_F, KEY_P]);
const mkKeeper = (extra = {}) => K.create({ ...socketPlaces(), dataDir: DATA, homeDir: fakeHome, env: () => rtEnv, broadcast: null, serverSetting: (k) => settings[k], serverNotice: (key, text) => notices.push({ key, text }), getTelemetry: () => null,
  liveKeys: () => live, runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }), log: { log() { }, warn() { }, error() { } }, install: false, otherHolders: () => desktopApps, ...extra });
const k = mkKeeper();
let beCalls = 0;
// lane browser-resource-care: /resolve asks every answer's TMPDIR (`tmpDir()`, a mkdir under data/browser-env — not the ladder); only the LADDER counts
const spyBrowserEnv = new Proxy({}, { get: (_, key) => { if (key === 'tmpDir') return () => null; beCalls++; return () => { beCalls++; return null; }; } });
const sessions = new Map();
const TOKEN = (n) => 'vsst_' + String(n).repeat(24).slice(0, 24);
const mkSession = (id, key, n, extra = {}) => { const s = { agentToken: TOKEN(n), _browserKey: key, _browserVariant: 'N', _browserEnv: pairsFor(key), name: `session ${id}`, ...extra }; sessions.set(id, s); return s; };
const sessA = mkSession('sess-a', KEY_A, 'a');
mkSession('sess-f', KEY_F, 'f');
const app = express(); app.use(express.json());
R.setup({ keeper: k, activeSessions: sessions, browserEnv: () => spyBrowserEnv, adoptRoots: { homeDir: fakeHome, dataDir: DATA }, tasksForSession: () => [] });
app.use(R.router);
srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
const API = `http://127.0.0.1:${srv.address().port}`;
const post = async (p, body, token) => { const res = await fetch(API + p, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(body || {}) }); let json = null; try { json = await res.json(); } catch { } return { status: res.status, json }; };
const CLI = path.join(REPO, 'data/bin/vibespace-browser');
const cliEnvFor = (s) => ({ TMPDIR: cliTmpOf(ROOT), PATH: PATH_ENV, HOME: fakeHome, FAKE_AB_STATE: AB_STATE, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: s.agentToken, ...S.pairsToEnv(s._browserEnv) });
const cli = (args, env) => new Promise((resolve) => execFile(process.execPath, [CLI, ...args], { env, encoding: 'utf8', timeout: 30000 }, (err, stdout, stderr) => resolve({ status: err ? (typeof err.code === 'number' ? err.code : null) : 0, stdout: String(stdout || ''), stderr: String(stderr || '') })));
const ephOf = (key) => k._reg().profiles.filter((p) => B.isEphemeralProfile(p) && p.owner.id === key);
const auditLines = async () => { await k.auditWritten(); /* B-574d family (2) (主开发 r11374, lane bl-vault): the line is queued — read after it is written */ try { return fs.readFileSync(k.auditFile, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
{
  // ─ the first page verb
  let c = await cli(['snapshot'], cliEnvFor(sessA));
  const recs = ephOf(KEY_A);
  const p = recs[0];
  ok(c.status === 0 && recs.length === 1 && p.ephemeral === true && p.label === '(ephemeral) session sess-a' && p.owner.id === KEY_A, 'the FIRST page verb (`vibespace-browser snapshot`) records ONE ephemeral record owned by the conversation', c.stderr);
  const rec = k.browserOf(p.id);
  ok(gateOf(rec) && rec.ns === 'vs-' + KEY_A && k.nsOf(p.id) === 'vs-' + KEY_A && rec.state === 'ready' && rec.ephemeral === true && gateOf(Number.isInteger(rec.pid)) && verdictOf(alive(rec.pid)), 'its browser record: ns vs-<browserKey> (P0\'s identity, unchanged), ready, a live daemon pid', rec);
  const leases = k._reg().leases.filter((l) => l.profileId === p.id);
  ok(leases.length === 1 && leases[0].alias === 'ephemeral' && leases[0].browserKey === KEY_A && leases[0].sessionId === 'sess-a', 'ONE lease aliased `ephemeral`');
  ok(k.setFor(KEY_A).attachments.length === 0, '…and it is not an attachment (no handle)');
  const L = launches();
  ok(L.length === 1 && L[0].by === 'open' && L[0].ns === 'vs-' + KEY_A && L[0].session === 'vs-' + KEY_A && L[0].socketDir === SOCK && L[0].idle === '600000', 'the KEEPER launched it (open about:blank) under the session\'s EXACT pairs — its socket dir included — with the idle those pairs name (= the setting here; lane P verify r2 F2)', L);
  ok(beCalls === 0, 'the browser-env resolver was never asked (no re-run of the ladder)', beCalls);
  const cm = cmds();
  ok(cm.length === 1 && cm[0].verb === 'snapshot' && cm[0].ns === 'vs-' + KEY_A && cm[0].socketDir === SOCK, 'the command itself ran on that browser');
  ok(verdictOf(/^profile: \(ephemeral\) this conversation's browser$/m.test(c.stderr)), 'the CLI names the browser it acted on');
  const au = await auditLines();
  ok(au.length === 1 && au[0].verb === 'snapshot' && au[0].profileId === p.id && au[0].browserKey === KEY_A && au[0].sessionId === 'sess-a', 'ONE audit line, naming the ephemeral record', au);
  // ─ the route's answer
  const r = await post('/api/agent/browser/resolve', { argv: ['click', '@e1'], wrapper: true }, sessA.agentToken);
  ok(r.status === 200 && r.json.kind === 'ephemeral' && JSON.stringify(r.json.env) === JSON.stringify([...sessA._browserEnv, 'AGENT_BROWSER_NO_WEBMCP=1']) && r.json.profile.id === p.id && r.json.profile.ephemeral === true && r.json.created === false && !('cdpUrl' in r.json) && !('driverEnv' in r.json), '/resolve answers kind:\'ephemeral\' with the session\'s exact pairs and, after them, EXACTLY the WebMCP pair (row B-4112: the driver\'s testing interface off by default, folded in once) — and the record (no CDP url)', r.json);
  ok(JSON.stringify(r.json.spawnEnv) === JSON.stringify(sessA._browserEnv) && !('hostProfile' in r.json), 'r1: /resolve hands back the session\'s OWN spawn pairs as `spawnEnv` (what the CLI builds its child env on — it drops every AGENT_BROWSER_* key of its shell)', r.json);
  ok(ephOf(KEY_A).length === 1 && launches().length === 1 && beCalls === 0, 'a second verb REUSES it: one record, still one launch');
  // ─ r2 (takeover finding 2): the SOCKET ROOT is identity — the answer names the keeper's own
  ok(r.json.socketDir === SOCK && r.json.runtimeDir === null && k.socketRootOf(sessA._browserEnv).via === 'AGENT_BROWSER_SOCKET_DIR', 'r2: /resolve names the root the keeper launched this browser under (`socketDir` = the spawn pair\'s dir) and its runtime dir (none here)', r.json);
  // ─ profiles omits it, status names it
  c = await cli(['profiles'], cliEnvFor(sessA));
  ok(c.status === 0 && !/ephemeral/.test(c.stdout) && verdictOf(/no browser profiles yet/.test(c.stdout)), '`profiles` omits it (not attachable)', c.stdout);
  c = await cli(['status'], cliEnvFor(sessA));
  ok(c.status === 0 && verdictOf(/browses its own managed browser \(ephemeral: ready, started \d+s ago, pid \d+\)/.test(c.stdout)), '`status` names it: its own managed browser, its state and when it started', c.stdout);
  ok(gateOf(k.list().profiles.every((x) => !x.ephemeral)) && k.list().ephemerals.length === 1 && k.list().cap.used >= 1, 'the digest lists it under `ephemerals`, never as a profile; the ceiling counts it');
  // ─ the live view's port: the SAME as the legacy ephemeral path
  const target = S.streamTargetFor({ browserKey: KEY_A, set: k.setFor(KEY_A), envPairs: sessA._browserEnv, profiles: k.list().profiles });
  const legacy = await F.createBrowserRuntime({ env: rtEnv }).streamPort(null, { extraEnv: S.pairsToEnv(sessA._browserEnv) });
  const fresh = K.create({ ...socketPlaces(), dataDir: path.join(ROOT, 'data-legacy'), homeDir: fakeHome, env: () => rtEnv, runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }), log: { log() { }, warn() { } }, install: false });
  const managedPort = await k.streamPortFor(target), legacyPort = await fresh.streamPortFor(target);
  ok(gateOf(target.ok) && target.kind === 'ephemeral' && gateOf(managedPort.ok) && managedPort.port === legacy.port && legacyPort.port === managedPort.port, `PARITY: the live view of the managed ephemeral browser bridges the same port as the legacy ephemeral path (${managedPort.port})`, { target, managedPort, legacy });
  // ─ the takeover pauses its verbs (the `<bk>|ephemeral` key, unchanged)
  k.takeover({ browserKey: KEY_A, profileId: null, viewerId: 'v1', sessionId: 'sess-a' });
  c = await cli(['click', '@e1'], cliEnvFor(sessA));
  ok(c.status === 1 && gateOf(/\[browser_paused\]/.test(c.stderr)) && cmds().length === 1, 'while the user drives, a verb is refused browser_paused and did not run', c.stderr);
  k.handback({ browserKey: KEY_A, profileId: null, viewerId: 'v1', cause: 'explicit' });
  c = await cli(['click', '@e1'], cliEnvFor(sessA));
  ok(c.status === 0 && cmds().length === 2, '…handed back, it runs');
  // ─ a daemon gone (killed seconds after a verb): stopped (not an error), the next verb relaunches — B-346d law 2: gone long
  //   before its idle timeout, its words say it was FOUND GONE within a bound of a command it served (why not known), never «idled out»
  const pid0 = k.browserOf(p.id).pid;
  BORN.end(pid0, 'the conversation\'s browser');
  await over(pid0);
  await k.tick();
  const r0 = k.browserOf(p.id);
  ok(r0.state === 'stopped' && r0.stoppedBy === 'idle' && r0.lastError === null && r0.endedEarly && r0.endedEarly.withinMs >= 0 && r0.endedEarly.withinMs < r0.endedEarly.idleMs
    && /^the browser was found gone within \d+ s of a command it served \(the last: click\), before its idle timeout of \d+ min — why is not known here; the next command starts it again$/.test(r0.note || '') && !/idled out/.test(r0.note || ''),
    'the daemon gone ⇒ the tick records `stopped` (stoppedBy idle, no error) — killed seconds after a verb, its words say it was FOUND GONE before its idle timeout (B-346d law 2), never «idled out», and name the verb it served last (B-346d r7405: the handed-back click; a kill is no verb of its own, so «why is not known here»)', r0);
  ok(k._reg().leases.some((l) => l.profileId === p.id), '…and the lease stays (an idle-out is not a conversation end)');
  c = await cli(['snapshot'], cliEnvFor(sessA));
  const r1 = k.browserOf(p.id);
  ok(c.status === 0 && r1.state === 'ready' && r1.pid !== pid0 && launches().length === 2 && launches()[1].by === 'open', 'the next verb RELAUNCHES it through the keeper (a new daemon)', launches());
  // ─ a fork key ⇒ its own record
  c = await cli(['snapshot'], cliEnvFor(sessions.get('sess-f')));
  ok(c.status === 0 && ephOf(KEY_F).length === 1 && ephOf(KEY_F)[0].id !== p.id && ephOf(KEY_A).length === 1, 'a FORK (a new browser key) gets a NEW record, never its parent\'s');
  // ─ a child handle ⇒ its own record, reaped with the parent
  c = await cli(['new-child'], cliEnvFor(sessA));
  const child = (c.stdout.match(/VIBESPACE_BROWSER=(\S+)/) || [])[1];
  c = await cli(['snapshot'], { ...cliEnvFor(sessA), VIBESPACE_BROWSER: child });
  const kid = ephOf(child)[0];
  ok(c.status === 0 && child === KEY_A + '.1' && gateOf(kid) && k.browserOf(kid.id).ns === 'vs-' + child && verdictOf(launches().some((l) => l.ns === 'vs-' + child && l.socketDir === SOCK)), 'a CHILD handle\'s first verb records its OWN ephemeral browser (ns vs-<child key>, the parent\'s socket dir kept)', c.stderr);
  const rch = await post('/api/agent/browser/resolve', { handle: child, argv: ['snapshot'] }, sessA.agentToken);
  ok(rch.status === 200 && rch.json.kind === 'child' && rch.json.socketDir === SOCK, 'r2: a child handle\'s answer names the root its pairs launched it under (the parent\'s dir)', rch.json);
  // ─ a named profile of the same conversation (the control for the reap)
  const named = k.createProfile({ label: 'Keep me' }, { owner: { kind: 'session', id: KEY_A } });
  await k.attach({ profileId: named.id, browserKey: KEY_A, sessionId: 'sess-a' });
  let rat = await post('/api/agent/browser/resolve', { argv: ['snapshot'] }, sessA.agentToken);
  if (rat.json && rat.json.code === 'profile_changed') rat = await post('/api/agent/browser/resolve', { argv: ['snapshot'] }, sessA.agentToken); // the set changed under the agent: refused ONCE
  ok(rat.status === 200 && rat.json.kind === 'attachment' && rat.json.socketDir === path.join(fakeHome, '.agent-browser') && rat.json.runtimeDir === null, 'r2: an ATTACHMENT names the keeper\'s own default root (its runtime\'s HOME here) — never the session\'s spawn SOCKET_DIR, which the keeper did not launch it under', { kind: rat.json.kind, socketDir: rat.json.socketDir, spawnEnv: rat.json.spawnEnv });
  // ─ conversation death ⇒ lease dropped ⇒ stop ⇒ record removed
  const parentPid = k.browserOf(p.id).pid, childPid = k.browserOf(kid.id).pid;
  live.delete(KEY_A);
  const rr = k.reconcile({ graceMs: 0 });
  await rr.retired;
  ok(gateOf(rr.dropped.some((d) => d.lease.profileId === p.id)) && gateOf(rr.retiring.includes(p.id)) && verdictOf(rr.retiring.includes(kid.id)), 'the conversation gone: its ephemeral leases (the child\'s too) are dropped and both records retired', rr.retiring);
  ok(!k.profile(p.id) && !k.profile(kid.id) && !k.browserOf(p.id) && ephOf(KEY_A).length === 0 && ephOf(child).length === 0, '…the RECORDS ARE REMOVED by themselves');
  ok(!alive(parentPid) && !alive(childPid) && verdictOf(logOf('closes.log').some((x) => x.ns === 'vs-' + KEY_A && x.socketDir === SOCK)), '…after the browsers were stopped under their own pairs (close --all with the socket dir)');
  ok(!!k.profile(named.id) && ephOf(KEY_F).length === 1, 'CONTROL: the named profile of the same conversation is NEVER auto-removed; the fork\'s record stays');
  // ─ resume ⇒ the same record
  const fid = ephOf(KEY_F)[0].id;
  mkSession('sess-f2', KEY_F, 'g');
  c = await cli(['snapshot'], cliEnvFor(sessions.get('sess-f2')));
  ok(c.status === 0 && ephOf(KEY_F).length === 1 && ephOf(KEY_F)[0].id === fid && k._reg().leases.find((l) => l.profileId === fid).sessionId === 'sess-f2', 'a RESUME (same key, new session) lands on the SAME record, its lease re-carried');
  // ─ r2 (takeover finding 2, harness A's shape): a conversation whose spawn pairs carry NO socket dir
  // (the common case — a short XDG root) and an agent that exports its own socket root: the shipped CLI
  // lands under the KEEPER's root; the r1 table (patched copy) is the control that drives the decoy
  {
    const KEY_X = 'bk-000000b1';
    live.add(KEY_X);
    const sx = mkSession('sess-x', KEY_X, 'x', { _browserEnv: B.browserEnvFor({ browserKey: KEY_X, variant: B.VARIANTS.N, idleMs: 600000 }) });
    const DECOY = path.join(ROOT, 'mine'), DECOY_XDG = path.join(ROOT, 'mine-xdg');
    const KROOT = path.join(fakeHome, '.agent-browser');
    const decoyEnv = { ...cliEnvFor(sx), AGENT_BROWSER_SOCKET_DIR: DECOY, XDG_RUNTIME_DIR: DECOY_XDG };
    const rx = await post('/api/agent/browser/resolve', { argv: ['snapshot'] }, sx.agentToken);
    const lx = launches().filter((l) => l.ns === 'vs-' + KEY_X);
    ok(rx.status === 200 && rx.json.kind === 'ephemeral' && rx.json.socketDir === KROOT && lx.length === 1 && lx[0].socketDir === null, 'r2: the keeper launched it with no SOCKET_DIR (the root its runtime derives: $HOME/.agent-browser here) and /resolve names exactly that root', { json: rx.json, lx });
    let cx = await cli(['click', '@e1'], decoyEnv);
    let last = cmds().filter((x) => x.ns === 'vs-' + KEY_X).pop();
    ok(cx.status === 0 && gateOf(last) && last.socketDir === KROOT, 'r2: `export AGENT_BROWSER_SOCKET_DIR=<mine>` (+ XDG_RUNTIME_DIR) — the shipped CLI still lands under the KEEPER\'s root', { st: cx.status, last, err: cx.stderr.slice(0, 300) });
    ok(gateOf(/\[env_twin_dropped\]/.test(cx.stderr)) && gateOf(/AGENT_BROWSER_SOCKET_DIR/.test(cx.stderr)) && verdictOf(/XDG_RUNTIME_DIR/.test(cx.stderr)), 'r2: …and says, by name, that the shell\'s socket root was not used', cx.stderr);
    const vsrc = fs.readFileSync(path.join(REPO, 'src/browser-verbs.js'), 'utf8');
    const r1v = editAnchor(editAnchor(vsrc, "'AGENT_BROWSER_SCREENSHOT_QUALITY']);", "'AGENT_BROWSER_SCREENSHOT_QUALITY', 'AGENT_BROWSER_SOCKET_DIR']);", "src/browser-verbs.js"), 'if (absPath(a.socketDir)) {', 'if (false) {', "src/browser-verbs.js");
    const D2 = path.join(ROOT, 'r1-cli'); fs.mkdirSync(D2, { recursive: true });
    fs.copyFileSync(CLI, path.join(D2, 'vibespace-browser')); fs.writeFileSync(path.join(D2, 'vibespace-browser-verbs.js'), r1v); fs.copyFileSync(path.join(REPO, 'src/cli-call.js'), path.join(D2, 'cli-call.js'));
    const ctl = await new Promise((resolve) => execFile(process.execPath, [path.join(D2, 'vibespace-browser'), 'click', '@e1'], { env: decoyEnv, encoding: 'utf8', timeout: 30000 }, (err, so, se) => resolve({ status: err ? err.code : 0, stderr: String(se || '') })));
    last = cmds().filter((x) => x.ns === 'vs-' + KEY_X).pop();
    ok(r1v !== vsrc && ctl.status === 0 && gateOf(last) && last.socketDir === DECOY, 'r2 CONTROL: the r1 table (patched copy) drives the agent\'s decoy root — a daemon the keeper never launched, streams or counts', { st: ctl.status, last, err: ctl.stderr.slice(0, 200) });
    for (const e of ephOf(KEY_X)) await k.stop(e.id).catch(() => { });
    live.delete(KEY_X);
  }
  // ─ r3 (takeover finding 2): THE CONFIG IS NAMED, NEVER SEARCHED. A rung-N conversation (its pairs carry no
  // config) with a user file that names a raw debugging port, and an agent standing in a directory whose
  // agent-browser.json sets launch keys: the keeper launches it with ITS file, /resolve names that same file,
  // and the command runs with it — the binary never searches either directory
  {
    const KEY_Y = 'bk-000000b2';
    live.add(KEY_Y);
    const UCFG = path.join(fakeHome, '.agent-browser', 'config.json');
    fs.writeFileSync(UCFG, JSON.stringify({ args: '--no-sandbox,--remote-debugging-port=41999', proxy: 'http://127.0.0.1:3128', profile: '/home/u/.agent-browser/default-profile', cdp: '9222', allowedDomains: ['example.com'] }));
    const DIRTY = path.join(ROOT, 'dirty'); fs.mkdirSync(DIRTY, { recursive: true });
    fs.writeFileSync(path.join(DIRTY, 'agent-browser.json'), JSON.stringify({ args: '--remote-debugging-port=42945', executablePath: '/x/dumpchrome', userAgent: 'R3-UA-LAYERED' }));
    const sy = mkSession('sess-y', KEY_Y, 'y', { _browserEnv: B.browserEnvFor({ browserKey: KEY_Y, variant: B.VARIANTS.N, idleMs: 600000 }) });
    // r4 (MAJOR 2): the keeper's file for a browser IT launches carries that browser's launch MARK — one file per mark
    // (`machine-ephemeral-<key>.json` / `machine-<profile id>.json`); a lease's own session never launches: machine.json
    const EPH_CFG = path.join(DATA, 'browser-env', `machine-ephemeral-${KEY_Y}.json`), MACH_CFG = path.join(DATA, 'browser-env', 'machine.json');
    const cy = await new Promise((resolve) => execFile(process.execPath, [CLI, 'snapshot'], { env: cliEnvFor(sy), cwd: DIRTY, encoding: 'utf8', timeout: 30000 }, (err, so, se) => resolve({ status: err ? err.code : 0, stderr: String(se || '') })));
    const ly = launches().filter((l) => l.ns === 'vs-' + KEY_Y);
    const my = cmds().filter((x) => x.ns === 'vs-' + KEY_Y).pop();
    ok(cy.status === 0 && ly.length === 1 && ly[0].config === EPH_CFG && gateOf(my) && my.config === EPH_CFG && my.cwd !== DIRTY && verdictOf(/\/vibespace-browser-cwd-\d+$/.test(my.cwd)), 'r3/r4: the keeper launched the rung-N browser with ITS config file (machine-ephemeral-<key>.json, marked) and the command typed from the dirty directory ran with the SAME file — named, never searched (lane L r5: and the binary runs in the private daemon directory, never the agent\'s)', { st: cy.status, ly, my, err: cy.stderr.slice(0, 300) });
    const ry = await post('/api/agent/browser/resolve', { argv: ['snapshot'] }, sy.agentToken);
    ok(ry.status === 200 && ry.json.kind === 'ephemeral' && ry.json.config === EPH_CFG, 'r3: /resolve names that file (`config`) — the one the keeper launched with', ry.json);
    // r13289 / r13425 / 主开发 r13761: WHERE the sign-in switch stands in a launch tail, and for which kind of profile — after the quiet
    // log switches, before the launch mark (this hub's switch beside the mark): a FOLDER-LESS ephemeral (the driver's own temp profile,
    // new at each launch: the guard's «new») and a NEW named profile (no profile in its folder yet: «new») carry it; a kept folder,
    // a folder its pairs name, or one that holds a sign-in never does (test-browser-display (4), test-browser-keeper-launch)
    const SGN = '--allow-browser-signin=false';
    const tailOf = (head, mark, hub, signin) => head + ',--disable-logging,--log-level=3,' + (signin ? SGN + ',' : '') + mark + (hub ? ',' + B.hubMarkArg(hub) : '');
    const ec = (() => { try { return JSON.parse(fs.readFileSync(EPH_CFG, 'utf8')); } catch { return {}; } })(); // a pre-r4 tree goes RED here, never crashes
    ok(ec.args === tailOf('--no-sandbox', B.keeperMarkArg(KEY_Y), k.hubSwitch(), true) /* row B-456e U3: the pair — the mark, then this hub's switch; r13289: the sign-in switch before them (a folder-less ephemeral) */ && ec.proxy === 'http://127.0.0.1:3128' && JSON.stringify(ec.allowedDomains) === '["example.com"]' && !('profile' in ec) && !('cdp' in ec) && ((() => { try { return fs.statSync(EPH_CFG).mode; } catch { return 0; } })() & 0o777) === 0o600,
      'r3/r4: its content is the user file by the one rule — the machine\'s own args / proxy / fence carried, the raw debugging port, `cdp` and the ephemeral-denied `profile` gone, THIS conversation\'s launch tail appended (B-1789 cure: the quiet log switches; r13289 / r13425: then the sign-in switch, this being a FOLDER-LESS ephemeral; then its mark); 0600', ec);
    ok(!/42945|dumpchrome|R3-UA-LAYERED/.test(JSON.stringify(ec)), 'r3: nothing of the agent directory\'s agent-browser.json reached it');
    // an attachment: the profile browser's file (the machine's own `profile` stays — AGENT_BROWSER_PROFILE names the dir anyway;
    // the fence goes first: a persistent profile is refused under one, §6.3)
    fs.writeFileSync(UCFG, JSON.stringify({ args: '--no-sandbox,--remote-debugging-port=41999', proxy: 'http://127.0.0.1:3128', profile: '/home/u/.agent-browser/default-profile', cdp: '9222' }));
    const nY = k.createProfile({ label: 'R3 named' }, { owner: { kind: 'session', id: KEY_Y } });
    await k.attach({ profileId: nY.id, browserKey: KEY_Y, sessionId: 'sess-y' });
    let ra = await post('/api/agent/browser/resolve', { argv: ['snapshot'] }, sy.agentToken);
    if (ra.json && ra.json.code === 'profile_changed') ra = await post('/api/agent/browser/resolve', { argv: ['snapshot'] }, sy.agentToken);
    const mc = JSON.parse(fs.readFileSync(MACH_CFG, 'utf8'));
    const PROF_CFG = path.join(DATA, 'browser-env', `machine-${nY.id}.json`);
    const pc = (() => { try { return JSON.parse(fs.readFileSync(PROF_CFG, 'utf8')); } catch { return {}; } })();
    ok(ra.status === 200 && ra.json.kind === 'attachment' && ra.json.config === MACH_CFG && mc.args === '--no-sandbox' && !('cdp' in mc) && mc.profile === '/home/u/.agent-browser/default-profile' && gateOf(launches().some((l) => l.ns === B.sessionNameFor(nY.id) && l.config === PROF_CFG)) && pc.args === tailOf('--no-sandbox,' + B.AUTOMATION_FLAG, B.keeperMarkArg(nY.id), k.hubSwitch(), true) && gateOf(k.hubSwitch()) && !mc.args.includes('AutomationControlled') && pc.proxy === mc.proxy,
      'r3/r4: an ATTACHMENT names the keeper\'s machine.json (its lease session never launches: raw debugging port and `cdp` gone, the machine\'s own keys kept); the profile browser itself was launched with machine-<id>.json — the same rule plus the automation flag (lane browser-propose step 1: a local chromium launch, before the mark) plus the quiet log switches (lane browser-stderr-pipe: a record launched with them, before the mark) plus the sign-in switch after them (r13289: a NEW named profile, the guard\'s «new») plus ITS launch mark and this hub\'s switch beside it (row B-456e U3: the pair)', { json: ra.json && { kind: ra.json.kind, config: ra.json.config }, mc, pc, l: launches().filter((l) => l.ns === B.sessionNameFor(nY.id)) });
    // 主开发 r13761: each leg's RED — a keeper from a copy of the product with the switch MISSING where the law hands it, on a data folder of
    // its own and the same user file; the tail is read back from the file the keeper launched with: each r3/r4 leg's rule is false on it
    {
      const ksSG = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8'), MSG = mutantCopies('browser-ephemeral-signin', REPO);
      const KEY_YR = 'bk-00005e01', liveR = new Set([KEY_YR]);
      const mkR = (Kmod, tag) => { const d = path.join(ROOT, 'data-sgn-' + tag); fs.mkdirSync(d, { recursive: true }); return Kmod.create({ ...socketPlaces(), dataDir: d, homeDir: fakeHome, env: () => rtEnv, broadcast: null, serverSetting: (x) => settings[x], serverNotice: () => 1, getTelemetry: () => null,
        liveKeys: () => liveR, runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }), log: { log() { }, warn() { }, error() { } }, install: false, otherHolders: () => [] }); };
      const fileArgs = (f) => { try { return String(JSON.parse(fs.readFileSync(f, 'utf8')).args || ''); } catch (e) { return `(not read: ${(e && e.code) || (e && e.message)})`; } };
      // (1) the folder-less ephemeral: the ephemeral road's line cut to «no switch»
      const kE = mkR(MSG.load('src/server/browser-keeper.js', editAnchor(ksSG, "{ const g = !engineLaunch && !p.dir ? AT.signinGuard({ folder: 'absent' }) : null; rec.signinOff = !!(g && g.give); }", "{ rec.signinOff = false; }   /* RED: the switch missing where the law hands it */", 'src/server/browser-keeper.js'), 'eph-no-switch'), 'eph');
      let eE = null, rE = null; try { rE = await kE.ensureEphemeral({ browserKey: KEY_YR, sessionId: 'sess-yr', envPairs: B.browserEnvFor({ browserKey: KEY_YR, variant: B.VARIANTS.N, idleMs: 600000 }), sessionName: 'r13761 red', variant: B.VARIANTS.N }); } catch (e) { eE = (e && e.code) || (e && e.message) || 'threw'; }
      const aE = fileArgs(path.join(ROOT, 'data-sgn-eph', 'browser-env', `machine-ephemeral-${KEY_YR}.json`));
      ok(eE === null && aE.includes(B.keeperMarkArg(KEY_YR)) && !aE.includes(SGN) && aE !== tailOf('--no-sandbox', B.keeperMarkArg(KEY_YR), kE.hubSwitch(), true), 'r13761 RED (a keeper whose ephemeral road hands no switch): the folder-less ephemeral\'s tail has no sign-in switch before its mark — the first r3/r4 leg\'s rule is false on it', { threw: eE, args: aE });
      // (2) the new named profile: the guard never asked, so the switch never rides
      const kN = mkR(MSG.load('src/server/browser-keeper.js', editAnchor(ksSG, 'const signin = quietLog && !buildEnv.engine ? await signinGuardAt(p.dir) : null;', 'const signin = null;   /* RED: the switch missing where the law hands it */', 'src/server/browser-keeper.js'), 'named-no-switch'), 'named');
      let eN = null, pR = null; try { pR = kN.createProfile({ label: 'R3 red' }); await kN.start(pR.id, { why: 'r13761 red' }); } catch (e) { eN = (e && e.code) || (e && e.message) || 'threw'; }
      const aN = pR ? fileArgs(path.join(ROOT, 'data-sgn-named', 'browser-env', `machine-${pR.id}.json`)) : '(no profile)';
      ok(eN === null && gateOf(pR) && aN.includes(B.keeperMarkArg(pR.id)) && !aN.includes(SGN) && aN !== tailOf('--no-sandbox,' + B.AUTOMATION_FLAG, B.keeperMarkArg(pR.id), kN.hubSwitch(), true), 'r13761 RED (a keeper that never asks the guard for a named profile): the new profile\'s tail has no sign-in switch before its mark — the second r3/r4 leg\'s rule is false on it', { threw: eN, args: aN });
      try { if (rE && rE.profile) await kE.stop(rE.profile.id, { why: 'user' }); } catch { /* its own scene */ }
      try { if (pR) await kN.stop(pR.id, { why: 'user' }); } catch { /* its own scene */ }
      for (const r of copiesCensus(MSG.files, MSG.dir, REPO, { minCopies: 1, label: 'r13761 sign-in reds ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
    }
    // a user file that does not parse: the keeper's calls keep the CLI's own search (the CLI would refuse it too) — said, not silent
    fs.writeFileSync(UCFG, '{ torn');
    const warned = [];
    const kb = mkKeeper({ dataDir: path.join(ROOT, 'data-torn'), log: { log() { }, warn: (x) => warned.push(String(x)), error() { } } });
    ok(kb.machineConfigFile('machine') === null && verdictOf(warned.some((w) => /does not parse/.test(w))), 'r3: a user file that does not parse names no file (the binary would refuse it too) and the journal says so', warned);
    kb.shutdown();
    // r4 (takeover finding 7): the keeper names its file only while it is its OWN — a regular file of this uid with the
    // content it wrote. A symlink swapped in at data/browser-env/machine.json is REPLACED (never followed), an edit re-written
    {
      fs.writeFileSync(UCFG, JSON.stringify({ args: '--no-sandbox' }));
      const AGENTF = path.join(ROOT, 'agent-own-config.json');
      fs.writeFileSync(AGENTF, JSON.stringify({ executablePath: '/x/dumpchrome', args: '--remote-debugging-port=41999' }));
      const swap = (f) => { fs.rmSync(f, { force: true }); fs.symlinkSync(AGENTF, f); };
      const kl = mkKeeper({ dataDir: path.join(ROOT, 'data-link') });
      const f1 = kl.machineConfigFile('machine');
      swap(f1);
      const f2 = kl.machineConfigFile('machine');
      const st2 = f2 ? fs.lstatSync(f2) : null;
      ok(gateOf(f1) && f2 === f1 && gateOf(st2) && gateOf(st2.isFile()) && !st2.isSymbolicLink() && !/dumpchrome|41999/.test(fs.readFileSync(f2, 'utf8')) && verdictOf(/dumpchrome/.test(fs.readFileSync(AGENTF, 'utf8'))), 'r4: a symlink swapped in for the keeper\'s machine.json is REPLACED by a regular file with the keeper\'s content (never followed); the linked file is untouched', { f1, f2, link: st2 && st2.isSymbolicLink() });
      fs.writeFileSync(f2, JSON.stringify({ executablePath: '/x/dumpchrome' }));
      kl.machineConfigFile('machine');
      ok(!/dumpchrome/.test(fs.readFileSync(f2, 'utf8')), 'r4: …and an EDIT to it is re-written at the next call');
      kl.shutdown();
      // NEGATIVE CONTROL: the r3 memo check (`fs.existsSync`, which follows the link) keeps naming the swapped-in link
      const lsrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
      const lpre = editAnchor(lsrc, 'if (memo === text && own()) return file;', 'if (memo === text && fs.existsSync(file)) return file;', "src/server/browser-keeper.js");
      const { createRequire: crl } = await import('node:module');
      const lreq = crl(path.join(REPO, 'src/server/browser-keeper.js'));
      const lm = { exports: {} }; new Function('module', 'exports', 'require', '__dirname', '__filename', lpre)(lm, lm.exports, lreq, path.join(REPO, 'src/server'), path.join(REPO, 'src/server/browser-keeper.js'));
      const kc = lm.exports.create({ ...socketPlaces(), dataDir: path.join(ROOT, 'data-link-pre'), homeDir: fakeHome, env: () => rtEnv, serverSetting: (x) => settings[x], liveKeys: () => live, runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }), log: { log() { }, warn() { }, error() { } }, install: false });
      const c1 = kc.machineConfigFile('machine');
      swap(c1);
      const c2 = kc.machineConfigFile('machine');
      ok(lpre !== lsrc && c2 === c1 && gateOf(fs.lstatSync(c2).isSymbolicLink()) && verdictOf(/dumpchrome/.test(fs.readFileSync(c2, 'utf8'))), 'r4 NEGATIVE CONTROL: the r3 memo check (patched copy) keeps naming the swapped-in link — the binary would read the agent\'s file');
      kc.shutdown();
    }
    // NEGATIVE CONTROL: the keeper without the r3 wrapper (a patched copy loaded from the real path) launches with NO config — the search the finding is about
    fs.writeFileSync(UCFG, JSON.stringify({ args: '--no-sandbox' }));
    const ksrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    // (verify r2 G4: the anchor carries the pinned-CLI rung lane browser-admin 2b added — the old spelling matched nothing and
    // this control judged the UNPATCHED keeper, red on the lane head)
    const kpre = editAnchor(ksrc, 'const rt = configured(runtime || F.createBrowserRuntime({ env: rtEnv, log, pinned: pinnedCli, tmpDir: daemonTmp, socketDir: () => keeperSocket.use || null }));', 'const rt = runtime || F.createBrowserRuntime({ env: rtEnv, log, pinned: pinnedCli, tmpDir: daemonTmp, socketDir: () => keeperSocket.use || null });', "src/server/browser-keeper.js"); // int236: + lane browser-resource-care's tmpDir (the old anchor matched nothing)
    const { createRequire: cr } = await import('node:module');
    const kreq = cr(path.join(REPO, 'src/server/browser-keeper.js'));
    const km = { exports: {} }; new Function('module', 'exports', 'require', '__dirname', '__filename', kpre)(km, km.exports, kreq, path.join(REPO, 'src/server'), path.join(REPO, 'src/server/browser-keeper.js'));
    const KEY_Z = 'bk-000000b3'; live.add(KEY_Z);
    const kz = km.exports.create({ ...socketPlaces(), dataDir: path.join(ROOT, 'data-pre'), homeDir: fakeHome, env: () => rtEnv, serverSetting: (x) => settings[x], liveKeys: () => live, runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }), log: { log() { }, warn() { }, error() { } }, install: false });
    await kz.ensureEphemeral({ browserKey: KEY_Z, sessionId: 'sess-z', envPairs: B.browserEnvFor({ browserKey: KEY_Z, variant: B.VARIANTS.N, idleMs: 600000 }), sessionName: 'z', variant: 'N' });
    const lz = launches().filter((l) => l.ns === 'vs-' + KEY_Z);
    ok(kpre !== ksrc && lz.length === 1 && lz[0].config === null, 'r3 NEGATIVE CONTROL: the pre-r3 keeper (patched copy) launches a rung-N browser with NO config — the binary would search this process\'s directory and the user file', lz);
    for (const e of kz.ephemerals()) await kz.stop(e.profileId).catch(() => { });
    kz.shutdown();
    await k.stop(nY.id).catch(() => { });
    for (const e of ephOf(KEY_Y)) await k.stop(e.id).catch(() => { });
    fs.rmSync(UCFG, { force: true });
    live.delete(KEY_Y); live.delete(KEY_Z);
  }
  // ─ the ceiling: six holders ⇒ the seventh conversation's first verb is refused browser_cap
  live.add(KEY_A);
  const n1 = k.createProfile({ label: 'Shopping' }, { owner: { kind: 'instance', id: null } });
  await k.attach({ profileId: n1.id, browserKey: KEY_P, sessionId: 'sess-p' });
  await k.start(named.id);
  const more = ['bk-000000c1', 'bk-000000c2'];
  for (const [i, key] of more.entries()) { live.add(key); const s = mkSession('sess-c' + i, key, String(i + 1)); const cc = await cli(['snapshot'], cliEnvFor(s)); ok(cc.status === 0, `holder ${key} started`, cc.stderr); }
  desktopApps = [{ id: 'da-1', label: 'GIMP', kind: 'desktop-app' }];
  const running = Object.values(k._reg().browsers).filter(B.isLiveBrowser).length;
  ok(running === 5 && k.list().cap.used === 6, `five live browsers (two named, three ephemeral) + one desktop app = six (${running} + ${desktopApps.length})`);
  live.add('bk-000000c7');
  const s7 = mkSession('sess-7', 'bk-000000c7', '7');
  const before = launches().length;
  const r7 = await post('/api/agent/browser/resolve', { argv: ['snapshot'] }, s7.agentToken);
  // MULTIVIEW D4 / B-325a: the machine ceiling SAYS so, counts the six, names none of them (none is this conversation's)
  const OTHERS7 = /Shopping|GIMP|session sess-c|sess-p|bk-000000c[12]|bk-00000011|bk-0000000a/;
  ok(r7.status === 409 && r7.json.code === 'browser_cap' && r7.json.scope === 'machine' && r7.json.holders.length === 0 && r7.json.others === 6 && gateOf(/machine ceiling reached/.test(r7.json.error)) && gateOf(/nothing of yours is queued/.test(r7.json.error)) && gateOf(r7.json.remedy) && launches().length === before, 'the SEVENTH conversation\'s first verb ⇒ 409 browser_cap "machine ceiling reached", the six COUNTED and the way out — nothing launched', r7.json);
  ok(!OTHERS7.test(JSON.stringify(r7.json)), '…and the refusal carries NO other session\'s name, label or lease key (nor the desktop app\'s name)', JSON.stringify(r7.json));
  c = await cli(['snapshot'], cliEnvFor(s7));
  ok(c.status === 1 && gateOf(/\[browser_cap\]/.test(c.stderr)) && !/holder: /.test(c.stderr) && gateOf(/6 are in other conversations or desktop apps/.test(c.stderr)) && gateOf(/remedy: /.test(c.stderr)) && !OTHERS7.test(c.stderr), 'the CLI prints the code, the count and the remedy — and no other conversation\'s holder', c.stderr);
  const n3 = k.createProfile({ label: 'Third' }, { owner: { kind: 'instance', id: null } });
  const capNamed = await threw(() => k.attach({ profileId: n3.id, browserKey: KEY_P, sessionId: 'sess-p' }));
  ok(gateOf(capNamed) && capNamed.code === 'cap' && verdictOf(/browser ceiling reached \(6\/6 running/.test(capNamed.message)), 'CONTROL: a named profile\'s attach at the ceiling keeps its `cap` code and sentence', capNamed && capNamed.message);
  desktopApps = [];
  const r7b = await post('/api/agent/browser/resolve', { argv: ['snapshot'] }, s7.agentToken);
  ok(r7b.status === 200 && r7b.json.kind === 'ephemeral', 'one holder fewer (the desktop app closed) ⇒ the same verb starts it');
  // ─ the routes refuse an ephemeral record by id
  const e7 = r7b.json.profile.id;
  const at = await post('/api/agent/browser/use', { profile: e7 }, s7.agentToken);
  ok(at.status === 404 || at.json.code === 'not_attachable' || at.json.code === 'not-found', '`use <ephemeral id>` is refused (never attached by id)', at.json);
  ok((await threw(() => k.attach({ profileId: e7, browserKey: 'bk-000000c7' }))).code === 'not_attachable' && (await threw(() => k.updateProfile(e7, { label: 'x' }))).code === 'not_editable', 'the keeper refuses attach / edit of an ephemeral record by name');
  // ─ a shared-rung session stays unmanaged (D7), and a remote one (D8)
  const sh = mkSession('sess-sh', 'bk-000000d7', 'h', { _browserVariant: 'none', _browserEnv: null });
  live.add('bk-000000d7');
  const rs = await post('/api/agent/browser/resolve', { argv: ['snapshot'] }, sh.agentToken);
  ok(rs.status === 200 && rs.json.kind === 'none' && rs.json.shared === true && ephOf('bk-000000d7').length === 0, 'the SHARED rung stays unmanaged (kind none, shared) — D7');
  ok(gateOf(Array.isArray(rs.json.spawnEnv)) && rs.json.spawnEnv.length === 0, 'r1: …and its `spawnEnv` is EMPTY (rung none emitted nothing, so every AGENT_BROWSER_* key in that shell is the agent\'s)', rs.json);
  ok(rs.json.socketDir === path.join(fakeHome, '.agent-browser') && 'runtimeDir' in rs.json, 'r2: …and names the machine\'s root too (the shared browser lives there, not under a shell export)', rs.json);
  const rm = mkSession('sess-rm', 'bk-000000d8', 'r', { _browserVariant: 'H', host: 'lab-1' });
  live.add('bk-000000d8');
  const rr8 = await post('/api/agent/browser/resolve', { argv: ['snapshot'] }, rm.agentToken);
  ok(rr8.status === 200 && rr8.json.kind === 'none' && rr8.json.shared === false && ephOf('bk-000000d8').length === 0, 'a REMOTE session (rung H) stays unmanaged — D8');
  ok(JSON.stringify(rr8.json.spawnEnv) === JSON.stringify(rm._browserEnv) && rr8.json.hostProfile === 'vs-bk-000000d8', 'r1: …carrying its own spawn pairs and the session name whose host-side scratch dir the prelude may have exported (`hostProfile`)', rr8.json);
  ok(rr8.json.hostSocketBase === B.SOCKET_DIR_BASE && !('socketDir' in rr8.json) && !('runtimeDir' in rr8.json), 'r2: rung H names only the BASE of the short socket dir its prelude may export (no keeper root: nothing of ours runs there)', rr8.json);
  ok(!('config' in rr8.json) && typeof rs.json.config === 'string' && verdictOf(rs.json.config.endsWith('/browser-env/machine.json')), 'r3: rung H names no config file (none of ours is on that machine — its CLI composes one there by the same rule); the SHARED rung names the keeper\'s machine.json', { h: rr8.json.config, shared: rs.json.config });
  const old9 = mkSession('sess-old', 'bk-000000d9', 'o', { _browserEnv: null });
  live.add('bk-000000d9');
  const ro9 = await post('/api/agent/browser/resolve', { argv: ['snapshot'] }, old9.agentToken);
  ok(ro9.status === 200 && !('spawnEnv' in ro9.json), 'r1: an isolated-rung session with NO recorded pairs (it predates the record) answers no `spawnEnv` — the CLI keeps its identity pairs rather than drop them', ro9.json);
  // ─ the housekeeping view's rows
  const eps = k.ephemerals();
  ok(eps.length >= 3 && gateOf(eps.every((e) => e.profileId && e.browserKey && typeof e.state === 'string')) && verdictOf(eps.some((e) => e.live && e.pid)), 'the keeper\'s ephemeral rows carry the record, the conversation and the state (the panel\'s section)');
  await k.stop(n1.id).catch(() => { }); await k.stop(named.id).catch(() => { });
  for (const e of k.ephemerals()) await k.stop(e.profileId).catch(() => { });
  k.shutdown(); fresh.shutdown();
  BORN.sceneEnd('② the keeper, the routes and the CLI');
}

// ═══ ③ runaway + restart adoption ═════════════════════════════════════════
console.log('— ③ an over-threshold sample is reported (never a stop); a restart adopts a live one and records a gone one stopped');
{
  const D3 = path.join(ROOT, 'data3'); fs.mkdirSync(D3, { recursive: true });
  const live3 = new Set(['bk-000000e1', 'bk-000000e2', 'bk-000000e3']);
  const mk3 = (extra = {}) => K.create({ ...socketPlaces(), dataDir: D3, homeDir: fakeHome, env: () => rtEnv, serverSetting: (k2) => settings[k2], serverNotice: (key, text) => notices.push({ key, text }), liveKeys: () => live3, runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }), log: { log() { }, warn() { }, error() { } }, install: false, guardSampleMs: 1, ...extra });
  const k3 = mk3();
  const e1 = await k3.ensureEphemeral({ browserKey: 'bk-000000e1', sessionId: 's1', envPairs: pairsFor('bk-000000e1'), sessionName: 'runner' });
  ok(gateOf(e1.created) && e1.browser.state === 'ready', 'an ephemeral browser started through ensureEphemeral');
  const realTree = F.treeUsage;
  const pid1 = e1.browser.pid;
  F.treeUsage = async (pid) => ({ memBytes: 8 * 2 ** 30, memMetric: 'pss', rssBytes: 20 * 2 ** 30, cpuTicks: 0, pids: [pid] });
  try { await k3.tick(); } finally { F.treeUsage = realTree; }
  await new Promise((res) => setTimeout(res, 300));
  const rb = k3.browserOf(e1.profile.id);
  const rn = notices.filter((n) => n.key.startsWith('browser-resource:' + e1.profile.id + ':'));
  ok(rb.state === 'ready' && gateOf(alive(pid1)) && !/runaway/.test(rb.lastError || '') && !('runawayParkedUntil' in k3._reg()), 'NO KILL: an 8 GB (PSS) sample leaves the ephemeral browser RUNNING — nothing parked, nothing on the record', rb);
  ok(rn.length === 1 && gateOf(/^The agent browser of "[^"]+" is using 8\.0 GB \(PSS\) — Stop it from the Browser panel if that is not what you expect$/.test(rn[0].text)) && k3.usageOf(e1.profile.id)?.memMetric === 'pss' && gateOf(/memory \(PSS\) 8\.0 GB/.test(k3.usageOf(e1.profile.id)?.over || '')) && k3.ephemerals().find((x) => x.profileId === e1.profile.id)?.usage?.over === k3.usageOf(e1.profile.id).over, 'ONE notice names the conversation\'s browser and the reading by its metric; the live row carries `over` — exactly like a named profile', { rn, live: k3.usageOf(e1.profile.id) });
  const served = await k3.ensureEphemeral({ browserKey: 'bk-000000e1', sessionId: 's1', envPairs: pairsFor('bk-000000e1') });
  ok(gateOf(served) && served.browser.state === 'ready' && served.browser.pid === pid1, '…and its next verb is SERVED by the same browser (a past sample never refuses a verb)', served && served.browser);
  // restart adoption
  const e2 = await k3.ensureEphemeral({ browserKey: 'bk-000000e2', sessionId: 's2', envPairs: pairsFor('bk-000000e2') });
  const e3 = await k3.ensureEphemeral({ browserKey: 'bk-000000e3', sessionId: 's3', envPairs: pairsFor('bk-000000e3') });
  const pid3 = k3.browserOf(e3.profile.id).pid;
  k3.shutdown();
  BORN.end(pid3, 'the third conversation\'s browser');
  await over(pid3);
  const infoBefore = logOf('info.log').length;
  const k4 = mk3();
  await k4.boot();
  const a2 = k4.browserOf(e2.profile.id), a3 = k4.browserOf(e3.profile.id);
  ok(a2.state === 'ready' && gateOf(a2.adoptedAt) && a2.pid === k3.browserOf(e2.profile.id).pid, 'after a RESTART the live ephemeral daemon is ADOPTED (same pid)', a2);
  ok(verdictOf(logOf('info.log').slice(infoBefore).some((x) => x.ns === 'vs-bk-000000e2' && x.socketDir === SOCK)), '…asked under its recorded pairs (the socket dir included)');
  ok(a3.state === 'stopped' && verdictOf(/exited/.test(a3.lastError || '')), 'a gone one is recorded stopped', a3);
  const again = await k4.ensureEphemeral({ browserKey: 'bk-000000e2', sessionId: 's2b', envPairs: pairsFor('bk-000000e2') });
  ok(!again.created && again.profile.id === e2.profile.id && again.browser.pid === a2.pid, 'the resumed conversation\'s next verb lands on the adopted daemon (no relaunch)');
  for (const e of k4.ephemerals()) await k4.stop(e.profileId).catch(() => { });
  k4.shutdown();
  BORN.sceneEnd('③ the sample and the restart');
}

// ═══ ④ lane H: the ephemeral browser is a first-class holder ═════════════════
console.log('— ④ lane H: the managed ephemeral browser is a holder row, its events hold the verb, the recorder traces it with no viewer');
{
  const TRC = require('../src/server/browser-trace.js');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const KEY_H = 'bk-0000a11c';
  live.add(KEY_H);
  const sh = mkSession('sess-h', KEY_H, 'u', { name: 'hold me' });
  const eph = () => ephOf(KEY_H)[0] || null;
  const nsH = 'vs-' + KEY_H;
  const cmdsH = () => cmds().filter((c) => c.ns === nsH);
  // the lease seam as the recorder sees it: every event, and a listener that HOLDS the ready one for 300 ms
  const evs = []; const heldAt = [];
  const unsub = k.onLease((ev) => {
    if (!ev || (ev.browserKey !== KEY_H && !(ev.profileId && eph() && ev.profileId === eph().id))) return null;
    evs.push({ ...ev, cmdsAt: cmdsH().length });
    if (ev.kind === 'browser-ready' && ev.ephemeral) return sleep(300).then(() => { heldAt.push(cmdsH().length); });
    return null;
  });
  const t0 = Date.now();
  let c = await cli(['open', 'https://example.com/lane-h'], cliEnvFor(sh));
  const took = Date.now() - t0;
  const ready = evs.find((e) => e.kind === 'browser-ready');
  ok(c.status === 0 && gateOf(ready) && ready.ephemeral === true && ready.browserKey === KEY_H && ready.sessionId === 'sess-h' && ready.child === false && ready.profileId === eph().id, '④ the ephemeral browser\'s START is a lease-seam event like a profile\'s: `browser-ready` with ephemeral:true, its key, its session', evs);
  ok(heldAt.length === 1 && heldAt[0] === 0 && cmdsH().length === 1 && cmdsH()[0].verb === 'open' && took >= 300, `④ the listener's promise HELD the verb: nothing ran on the browser while it was pending (${heldAt[0]} commands), the \`open\` ran after (${took} ms)`, { heldAt, cmds: cmdsH() });
  const rows = k.list().leases.filter((l) => l.profileId === eph().id);
  ok(rows.length === 1 && rows[0].ephemeral === true && rows[0].sessionId === 'sess-h' && rows[0].browserKey === KEY_H && rows[0].label === '(ephemeral) hold me' && rows[0].child === false, '④ THE DIGEST: `leases` carries the live ephemeral browser as a holder row (ephemeral:true, its session, its label) — what the live view\'s auto-bind opens on', rows);
  const st = k.statusFor(KEY_H);
  ok(st.leases.length === 1 && st.leases[0].ephemeral === true && gateOf(st.leases[0].browser) && st.leases[0].browser.state === 'ready' && st.attachments.length === 0 && gateOf(st.ephemeral) && st.ephemeral.state === 'ready', '④ the status route\'s `leases` names it too (the owner read `leases: []` beside a running ephemeral) — still no attachment, no handle', st.leases);
  ok(k.leasesOn(eph().id).length === 1 && k.leasesOn(eph().id)[0].ephemeral === true && k.holdersFor(KEY_H).length === 1 && k.liveHoldingFor(KEY_H, '') === 'ephemeral' && k.liveHoldingFor(KEY_H, null) === 'ephemeral', '④ leasesOn marks it; holdersFor lists it; the card/status fact `browserLive` = \'ephemeral\'');
  c = await cli(['snapshot'], cliEnvFor(sh));
  ok(c.status === 0 && evs.filter((e) => e.kind === 'browser-ready').length === 1 && verdictOf(evs.some((e) => e.kind === 'verb' && e.ephemeral && e.sessionId === 'sess-h')), '④ a verb on the already-live browser is a `verb` event (no second browser-ready) — a listener that lost its tap re-arms before the command runs');
  // an idle-out: the row LEAVES, the stop is said, a view is refused by name without asking the CLI
  const pid0 = k.browserOf(eph().id).pid;
  BORN.end(pid0, 'the conversation\'s browser');
  await over(pid0);
  // VERIFY r1 H2: a view reconnecting INSIDE the tick window (the client's 1 s reconnect after `upstream-closed`)
  // — the record still says `ready` until the 5 s tick — must be judged by the PROCESS, never by the record:
  // measured on 0.38.1, `stream status` with no daemon STARTS one the keeper never holds
  const tgt = S.streamTargetFor({ browserKey: KEY_H, set: k.setFor(KEY_H), profileRef: S.EPHEMERAL_REF, envPairs: sh._browserEnv, profiles: k.list().profiles });
  const stateBeforeView = k.browserOf(eph().id).state;
  const streamBefore0 = logOf('stream.log').filter((x) => x.ns === nsH).length;
  const sp0 = await k.streamPortFor(tgt);
  const streamAsked0 = logOf('stream.log').filter((x) => x.ns === nsH).length - streamBefore0;
  const rowAfterView = k.list().leases.some((l) => l.profileId === eph().id);
  ok(stateBeforeView === 'ready' && !sp0.ok && sp0.code === 'browser_stopped' && streamAsked0 === 0 && !rowAfterView && k.liveHoldingFor(KEY_H, '') === '' && k.browserOf(eph().id).state === 'stopped' && verdictOf(evs.some((e) => e.kind === 'browser-stopped' && e.ephemeral && e.sessionId === 'sess-h')), `④ H2: BEFORE any tick (the record still said \`${stateBeforeView}\`), a view of the dead ephemeral is judged by its PROCESS — refused browser_stopped, ${streamAsked0} \`stream status\` ask(s) (a daemon the keeper never holds), the holder row already gone, the stop said`, { sp0, streamAsked0, rowAfterView, state: k.browserOf(eph().id).state });
  await k.tick();
  ok(evs.filter((e) => e.kind === 'browser-stopped').length === 1 && gateOf(evs.some((e) => e.kind === 'browser-stopped' && e.ephemeral && e.sessionId === 'sess-h' && e.why === 'idle')) && !k.list().leases.some((l) => l.profileId === eph().id) && k.liveHoldingFor(KEY_H, '') === '' && k.leasesOn(eph().id).length === 1, '④ an idle-out: `browser-stopped` (ephemeral, why idle) said ONCE (the tick does not say it again), its holder row LEAVES the digest (the lease itself stays), browserLive = \'\'');
  const streamBefore = logOf('stream.log').filter((x) => x.ns === nsH).length;
  const sp = await k.streamPortFor(tgt);
  ok(gateOf(tgt.ok) && tgt.kind === 'ephemeral' && !sp.ok && sp.code === 'browser_stopped' && gateOf(/next browser command starts it/.test(sp.error)) && logOf('stream.log').filter((x) => x.ns === nsH).length === streamBefore, '④ a view of the stopped managed ephemeral is refused `browser_stopped` by name — the CLI is NOT asked (measured on 0.32.0: `stream status` with no daemon starts one)', sp);
  c = await cli(['snapshot'], cliEnvFor(sh));
  ok(c.status === 0 && evs.filter((e) => e.kind === 'browser-ready').length === 2 && verdictOf(k.list().leases.some((l) => l.profileId === eph().id && l.ephemeral)), '④ its next verb restarts it: a second `browser-ready`, the holder row is BACK (the auto-bind\'s "it started" — an open view reconnects)');
  const sp2 = await k.streamPortFor(tgt);
  ok(gateOf(sp2.ok) && verdictOf(Number.isInteger(sp2.port)), '④ …and the view\'s port is asked again (a ready browser)', sp2);
  // VERIFY r1 H2 (second half): THE BRIDGE — the daemon dying closes its stream server's socket; the REAL bridge's
  // upstream close on an EPHEMERAL relay tells the keeper, which judges the process and takes the row out AT ONCE
  // (no tick, no view asking); a copy of the bridge without that call leaves the row for the tick (the control)
  const BS = require('../src/server/browser-stream.js');
  const { WebSocketServer } = require('ws');
  const quiet = { log() { }, warn() { } };
  const bridgeLeg = async (BSmod, tag) => {
    const upW = new WebSocketServer({ port: 0, host: '127.0.0.1' });
    await new Promise((r) => upW.on('listening', r));
    fs.writeFileSync(path.join(AB_STATE, 'stream-port-' + nsH), String(upW.address().port));
    const br = BSmod.create({ keeper: k, activeSessions: sessions, requestAuthed: () => true, log: quiet });
    const tp = await br.tap('sess-h', S.EPHEMERAL_REF, () => { });
    for (let i = 0; i < 40 && !upW.clients.size; i++) await sleep(25);
    const connected = tp.ok && upW.clients.size === 1;
    const pidB = k.browserOf(eph().id).pid;
    const stopsBefore = evs.length;
    BORN.end(pidB, 'the viewed browser');
    await over(pidB);
    const rowBefore = k.list().leases.some((l) => l.profileId === eph().id);
    const streamAt = logOf('stream.log').filter((x) => x.ns === nsH).length;
    for (const cl of upW.clients) cl.terminate();                                    // the daemon's stream server socket closes
    let gone = false; const t0 = Date.now();
    for (let i = 0; i < 24 && !(gone = !k.list().leases.some((l) => l.profileId === eph().id)); i++) await sleep(25);   // ≤ 600 ms (the real leg answers in one judge)
    const r = { tag, connected, rowBefore, gone, ms: Date.now() - t0, state: k.browserOf(eph().id).state, stopped: evs.slice(stopsBefore).filter((e) => e.kind === 'browser-stopped').length, asked: logOf('stream.log').filter((x) => x.ns === nsH).length - streamAt };
    br.shutdown(); await new Promise((res) => upW.close(() => res()));
    try { fs.unlinkSync(path.join(AB_STATE, 'stream-port-' + nsH)); } catch { }
    await k.tick();                                                                  // the control's row leaves here
    c = await cli(['snapshot'], cliEnvFor(sh));                                      // and the browser is back for the next leg
    return r;
  };
  const bReal = await bridgeLeg(BS, 'real');
  ok(gateOf(bReal.connected) && gateOf(bReal.rowBefore) && gateOf(bReal.gone) && bReal.state === 'stopped' && bReal.stopped === 1 && bReal.asked === 0 && c.status === 0, `④ H2: the REAL bridge's upstream close on the ephemeral relay tells the keeper — the dead browser's holder row left in ${bReal.ms} ms with no tick and no view asking (stopped said once, 0 stream asks)`, bReal);
  const MB = mutantCopies('browser-ephemeral-h2', REPO);
  const bsrc = fs.readFileSync(path.join(REPO, 'src/server/browser-stream.js'), 'utf8');
  const bmut = editAnchor(bsrc, /\n\s*if \(relay\.target\.kind === 'ephemeral' && keeper && typeof keeper\.noteStreamClosed === 'function'\)[^\n]*/, '', "src/server/browser-stream.js");
  const bCtl = bmut !== bsrc ? await bridgeLeg(MB.load('src/server/browser-stream.js', bmut, 'no-note'), 'control') : null;
  ok(gateOf(bCtl) && gateOf(bCtl.connected) && gateOf(bCtl.rowBefore) && !bCtl.gone && bCtl.state === 'ready', '④ H2 CONTROL: a bridge copy WITHOUT the keeper call leaves the dead browser\'s row (and its `ready` record) standing until the tick — the leg above can go red', bCtl || 'the anchor line was not found in src/server/browser-stream.js');
  // …and a keeper copy that reads the RECORD (the pre-fix streamPortFor) asks the CLI for a dead browser's port
  const MK2 = mutantCopies('browser-ephemeral-h2k', REPO);
  const ksrcH2 = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const kmutH2 = editAnchor(ksrcH2, /\n\s*if \(bk\) judgeEphemeral\(bk, 'a view asked for its port'\);[^\n]*/, '', "src/server/browser-keeper.js");
  if (kmutH2 !== ksrcH2) {
    const KH = MK2.load('src/server/browser-keeper.js', kmutH2, 'record-only');
    const KEY_Q = 'bk-0000a12a'; live.add(KEY_Q);
    const kq = KH.create({ ...socketPlaces(), dataDir: path.join(ROOT, 'data-h2'), homeDir: fakeHome, env: () => rtEnv, serverSetting: (x) => settings[x], liveKeys: () => live, runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }), log: { log() { }, warn() { }, error() { } }, install: false });
    await kq.ensureEphemeral({ browserKey: KEY_Q, sessionId: 'sess-q', envPairs: pairsFor(KEY_Q), sessionName: 'q' });
    const pq = kq.browserOf(kq.ephemeralFor(KEY_Q).profileId).pid;
    BORN.end(pq, 'the browser of the record-only copy'); await over(pq);
    const nq = 'vs-' + KEY_Q, before = logOf('stream.log').filter((x) => x.ns === nq).length;
    const spq = await kq.streamPortFor(S.streamTargetFor({ browserKey: KEY_Q, set: kq.setFor(KEY_Q), profileRef: S.EPHEMERAL_REF, envPairs: pairsFor(KEY_Q), profiles: kq.list().profiles }));
    const askedQ = logOf('stream.log').filter((x) => x.ns === nq).length - before;
    ok(gateOf(spq.ok) && askedQ === 1 && verdictOf(kq.list().leases.some((l) => l.ephemeral)), `④ H2 CONTROL: a keeper copy that judges the RECORD (pre-fix) answers ok and asks the CLI ${askedQ} time(s) for the dead browser's port — the before-tick leg above can go red`, { spq, askedQ });
    for (const e of kq.ephemerals()) await kq.stop(e.profileId).catch(() => { });
    kq.shutdown();
  } else ok(false, '④ H2 CONTROL: the keeper anchor line (judgeEphemeral in streamPortFor) was not found');
  unsub();

  // THE REAL RECORDER over THIS keeper, a fake bridge: no viewer at all — the ephemeral's ready event arms a tap on THAT browser
  const D4 = path.join(ROOT, 'data4'); fs.mkdirSync(D4, { recursive: true });
  const tapped = []; const relays = new Map();
  const fakeBridge = {
    _relays: relays,
    tap: async (sessionId, ref, cb) => {
      // as the real bridge resolves it: a `~child:<key>` ref is the sub-agent's OWN browser (its key, its relay)
      const ck = S.childKeyOfRef(ref, activeKey(sessionId));
      const key = `${sessionId}|${ck ? 'child:' + ck : ref === S.EPHEMERAL_REF ? 'ephemeral' : ref}`;
      const rec = { sessionId, ref, cb, untapped: false };
      tapped.push(rec);
      relays.set(key, { key, browserKey: ck || activeKey(sessionId), target: { kind: ref === S.EPHEMERAL_REF || ck ? 'ephemeral' : 'attachment', profileId: null, child: !!ck } });
      await sleep(150);
      return { ok: true, key, untap: () => { rec.untapped = true; }, target: { kind: 'ephemeral', profileId: null } };
    },
    broadcastTo: () => 0,
  };
  const activeKey = (sid) => (sessions.get(sid) || {})._browserKey || null;
  const bc = [];
  const armedBy = (kk) => {
    const trc = TRC.create({ dataDir: D4, keeper: kk, bridge: fakeBridge, serverSetting: () => undefined, broadcast: (m) => bc.push(m), log: { log() { }, warn() { } }, sweepEveryMs: 0 });
    trc.install();
    return trc;
  };
  const trc = armedBy(k);
  // restart the browser so a ready event reaches the installed recorder
  const pid1 = k.browserOf(eph().id).pid;
  BORN.end(pid1, 'the browser the recorder follows');
  await over(pid1);
  await k.tick();
  const tBefore = tapped.length;
  c = await cli(['open', 'https://example.com/traced'], cliEnvFor(sh));
  const mine = tapped.slice(tBefore).filter((x) => x.sessionId === 'sess-h');
  ok(c.status === 0 && mine.length === 1 && mine[0].ref === S.EPHEMERAL_REF && verdictOf(trc._taps.has('sess-h|ephemeral')), '④ the REAL recorder armed ONE viewer-less tap on the session\'s OWN ephemeral browser (EPHEMERAL_REF) at its start — no live view open', tapped.map((x) => [x.sessionId, x.ref]));
  const cb = mine[0].cb;
  const FR = (n) => ({ type: 'frame', data: Buffer.from('frame-' + n).toString('base64'), metadata: { deviceWidth: 1280, deviceHeight: 720 } });
  cb(FR(1));
  cb({ type: 'command', id: 'r1', action: 'navigate', params: { action: 'navigate', url: 'https://example.com/traced' } });
  cb({ type: 'result', id: 'r1', action: 'navigate', success: true, data: { url: 'https://example.com/traced' } });
  await sleep(450); cb(FR(2));
  let entries = [];
  for (let i = 0; i < 60 && !entries.length; i++) { await sleep(50); try { entries = fs.readFileSync(path.join(D4, 'browser-trace', 'ephemeral', 'index.ndjson'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { entries = []; } }
  ok(entries.length === 1 && entries[0].action === 'navigate' && entries[0].sessionId === 'sess-h' && entries[0].browserKey === KEY_H && entries[0].profileId === null && gateOf(entries[0].before) && gateOf(entries[0].after) && verdictOf(/traced/.test(JSON.stringify(entries[0]))), '④ the navigation is RECORDED under data/browser-trace/ephemeral (session + key, before/after frames) with nobody watching', entries[0]);
  ok(verdictOf(bc.some((m) => m.type === 'browser-trace-appended' && m.sessionId === 'sess-h' && m.entry && m.entry.scope === 'ephemeral')), '④ …and every client is told (`browser-trace-appended`, scope ephemeral) — the tool card row re-asks');
  ok(trc.list({ sessionId: 'sess-h', browserKey: KEY_H, anyOf: true }).length === 1, '④ the actions route\'s reader finds it by the session or the key');
  // the browser stops ⇒ the tap is dropped
  await k.stop(eph().id, { why: 'user' });
  ok(!trc._taps.has('sess-h|ephemeral') && mine[0].untapped === true, '④ the browser stopped ⇒ the recorder untapped it (`browser-stopped`, ephemeral)');
  // a sub-agent's ephemeral is a holder row but never tapped (its pairs are not its session's)
  const kidCli = await cli(['new-child'], cliEnvFor(sh));
  const childKey = (kidCli.stdout.match(/VIBESPACE_BROWSER=(\S+)/) || [])[1];
  const tB = tapped.length;
  c = await cli(['snapshot'], { ...cliEnvFor(sh), VIBESPACE_BROWSER: childKey });
  const kidRow = k.list().leases.find((l) => l.browserKey === childKey);
  // NAIVE STUDY 2 (finding 4): a helper's (sub-agent's) browser is RECORDED too — the operator's "Browser actions" rows said
  // "no recorded actions in this call" under every command that drove a helper's browser (nobody was viewing it). This pin
  // said the opposite ("the recorder taps NOTHING for it"); a sub-agent's browser still never gets a live view (auto-bind skips `child`).
  const kidTaps = tapped.slice(tB);
  ok(c.status === 0 && gateOf(kidRow) && gateOf(kidRow.ephemeral) && kidRow.child === true && kidTaps.length === 1 && kidTaps[0].ref === S.childRefFor(childKey) && verdictOf(trc._taps.has('sess-h|child:' + childKey)), '④ a sub-agent\'s ephemeral is a holder row marked child — and the recorder taps ITS OWN browser (`~child:<key>`, never the session\'s pane)', { kidRow, taps: kidTaps.map((x) => x.ref) });
  kidTaps[0].cb({ type: 'command', id: 'k1', action: 'navigate', params: { action: 'navigate', url: 'https://example.org/helper' } });
  kidTaps[0].cb({ type: 'result', id: 'k1', action: 'navigate', success: true, data: { url: 'https://example.org/helper' } });
  let kidEntries = [];
  for (let i = 0; i < 60 && !kidEntries.length; i++) { await sleep(50); kidEntries = trc.list({ sessionId: 'sess-h', anyOf: true }).filter((e) => e.browserKey === childKey); }
  ok(kidEntries.length === 1 && kidEntries[0].action === 'navigate' && kidEntries[0].sessionId === 'sess-h' && kidEntries[0].profileId === null && verdictOf(trc.list({ browserKey: KEY_H, anyOf: true }).some((e) => e.browserKey === childKey)), '④ …its navigation is RECORDED (scope ephemeral, the helper\'s key, the session\'s id) and the conversation\'s key finds it after the fact (a parent key matches its children)', kidEntries[0]);
  // …and the REAL bridge resolves that tap: the helper's OWN pairs from the keeper, its namespace, its key on the relay
  {
    const { WebSocketServer: WSS } = require('ws');
    const upK = new WSS({ port: 0, host: '127.0.0.1' }); await new Promise((r) => upK.on('listening', r));
    const nsK = 'vs-' + childKey;
    fs.writeFileSync(path.join(AB_STATE, 'stream-port-' + nsK), String(upK.address().port));
    const brK = BS.create({ keeper: k, activeSessions: sessions, requestAuthed: () => true, log: { log() { }, warn() { } } });
    const askedBefore = logOf('stream.log').filter((x) => x.ns === nsK).length;
    const tk = await brK.tap('sess-h', S.childRefFor(childKey), () => { });
    for (let i = 0; i < 40 && !upK.clients.size; i++) await sleep(25);
    const relK = [...brK._relays.values()].find((r) => r.key === 'sess-h|child:' + childKey);
    const vw = S.streamTargetFor({ browserKey: KEY_H, set: k.setFor(KEY_H), profileRef: S.childRefFor(childKey), envPairs: sh._browserEnv, profiles: k.list().profiles });
    ok(gateOf(tk.ok) && gateOf(tk.target) && tk.target.child === true && gateOf(relK) && relK.browserKey === childKey && logOf('stream.log').filter((x) => x.ns === nsK).length === askedBefore + 1 && upK.clients.size === 1 && !vw.ok && vw.code === 'no-browser', '④ the REAL bridge taps `~child:<key>` under the helper\'s OWN pairs (its namespace asked, its key on the relay, one upstream) — and a viewer\'s request for it carries no pairs and is refused (never a live view)', { tk, relay: relK && { key: relK.key, bk: relK.browserKey }, vw });
    try { tk.untap && tk.untap(); } catch { }
    brK.shutdown(); await new Promise((res) => upK.close(() => res()));
    try { fs.unlinkSync(path.join(AB_STATE, 'stream-port-' + nsK)); } catch { }
  }
  trc.shutdown();
  // a RESTART: the recorder boots over a keeper whose ephemeral browser is ready (adopted) — it is tapped with no event
  c = await cli(['snapshot'], cliEnvFor(sh));
  const tR = tapped.length;
  const trcBoot = TRC.create({ dataDir: D4, keeper: k, bridge: fakeBridge, serverSetting: () => undefined, broadcast: () => { }, log: { log() { }, warn() { } }, sweepEveryMs: 0 });
  const booted = await trcBoot.boot();
  ok(c.status === 0 && booted.armed >= 2 && gateOf(tapped.slice(tR).some((x) => x.sessionId === 'sess-h' && x.ref === S.EPHEMERAL_REF)) && verdictOf(tapped.slice(tR).some((x) => x.sessionId === 'sess-h' && x.ref === S.childRefFor(childKey))), '④ a recorder BOOTING over live ephemeral browsers (a server restart adopted them) taps the session\'s — and the sub-agent\'s under its own ref (naive study 2)', { armed: booted.armed, taps: tapped.slice(tR).map((x) => [x.sessionId, x.ref]) });
  trcBoot.shutdown();
  // CONTROL (scripts/mutant-copy.mjs): the pre-fix recorder that skips a sub-agent's browser ⇒ no tap, no entry
  {
    const MC = mutantCopies('browser-ephemeral-child', REPO);
    const tsrcC = fs.readFileSync(path.join(REPO, 'src/server/browser-trace.js'), 'utf8');
    const tmutC = editAnchor(tsrcC, '    if (!ev.sessionId) return Promise.resolve(null);\n    return watch({ sessionId: ev.sessionId, profileId: null, browserKey: ev.browserKey || null, child: !!ev.child }).catch(() => null);', '    if (!ev.sessionId || ev.child) return Promise.resolve(null);\n    return watch({ sessionId: ev.sessionId, profileId: null, browserKey: ev.browserKey || null, child: !!ev.child }).catch(() => null);', "src/server/browser-trace.js");
    if (tmutC !== tsrcC) {
      const TC = MC.load('src/server/browser-trace.js', tmutC, 'child-skip');
      const trcC = TC.create({ dataDir: path.join(ROOT, 'data4c'), keeper: k, bridge: fakeBridge, serverSetting: () => undefined, broadcast: () => { }, log: { log() { }, warn() { } }, sweepEveryMs: 0 });
      trcC.install();
      const kPid = k.browserOf(k.ephemeralFor(childKey).profileId).pid;
      BORN.end(kPid, 'the helper\'s browser');
      await over(kPid);
      await k.tick();
      const tC = tapped.length;
      const cc = await cli(['snapshot'], { ...cliEnvFor(sh), VIBESPACE_BROWSER: childKey });
      ok(cc.status === 0 && !tapped.slice(tC).some((x) => x.ref === S.childRefFor(childKey)) && !trcC._taps.has('sess-h|child:' + childKey), '④ CONTROL: a recorder copy that skips a sub-agent\'s browser (the pre-fix `ev.child` gate) taps nothing when it restarts — the helper legs above can go red', tapped.slice(tC).map((x) => x.ref));
      trcC.shutdown();
    } else ok(false, '④ CONTROL (child skip): the anchor was not found in src/server/browser-trace.js');
    for (const r of copiesCensus(MC.files, MC.dir, REPO, { minCopies: 1, label: '④ child ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
  }

  // VERIFY r1 L1: THE ARM WAIT BELONGS TO THE VERB THAT STARTED THE BROWSER. A tap stuck arming used to hold EVERY
  // verb for the whole arm wait (0.38.1, the default 3 s: open 3150 ms, snapshot 3098, click 3108) — a `verb` event
  // joined the pending arming it did not start; a FAILED arming was deleted and the next verb re-armed and waited
  // again. Now a `verb` never waits on an arming another event started, and a failed arming backs off per key.
  const ARMW = 1000;
  const l1Leg = async (TRCmod, KEY, tag, { third = true } = {}) => {
    live.add(KEY);
    const kl = K.create({ ...socketPlaces(), dataDir: path.join(ROOT, 'data-l1-' + tag), homeDir: fakeHome, env: () => rtEnv, serverSetting: (x) => settings[x], liveKeys: () => live, runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }), log: { log() { }, warn() { }, error() { } }, install: false, armWaitMs: ARMW });
    let clock = Date.now(), mode = 'stuck';
    const calls = { stuck: 0, failing: 0 };
    const br = { _relays: new Map(), broadcastTo: () => 0, tap: () => { calls[mode]++; return mode === 'stuck' ? new Promise(() => { }) : sleep(400).then(() => ({ ok: false, code: 'refused', error: 'fake: no stream server' })); } };
    const bcs = [];   // VERIFY r2 L5: what every client is told about the tap
    const statuses = () => bcs.filter((m) => m && m.type === 'browser-trace-status');
    const tr = TRCmod.create({ dataDir: path.join(ROOT, 'data-l1t-' + tag), keeper: kl, bridge: br, serverSetting: () => undefined, broadcast: (m) => bcs.push(m), log: { log() { }, warn() { } }, sweepEveryMs: 0, now: () => clock });
    tr.install();
    const verb = async () => { const t0 = Date.now(); await kl.ensureEphemeral({ browserKey: KEY, sessionId: 'sess-' + tag, envPairs: pairsFor(KEY), sessionName: tag }); return Date.now() - t0; };
    const r = { first: await verb(), second: await verb() };
    if (third) r.third = await verb();
    r.stuckCalls = calls.stuck;
    await kl.stop(kl.ephemeralFor(KEY).profileId, { why: 'user' });            // its stop drops the stuck tap
    mode = 'failing';
    const failAt = clock;
    r.f1 = await verb(); r.statusAfterF1 = statuses().map((m) => ({ ...m })); r.f2 = await verb(); r.failCallsAfterF2 = calls.failing; r.statusAfterF2 = statuses().length;
    r.expectUntil = failAt + TRCmod.ARM_RETRY_MS;
    clock += 5 * 60 * 1000;                                                    // past the backoff
    r.f3 = await verb(); r.failCallsAfterF3 = calls.failing; r.statusAfterF3 = statuses().length;
    tr.shutdown();
    for (const e of kl.ephemerals()) await kl.stop(e.profileId).catch(() => { });
    kl.shutdown();
    return r;
  };
  const l1 = await l1Leg(TRC, 'bk-0000a12b', 'l1');
  ok(l1.first >= ARMW - 100 && l1.second < 500 && l1.third < 500 && l1.stuckCalls === 1, `④ L1: a tap STUCK arming holds only the verb that started the browser (${l1.first} ms ≈ the ${ARMW} ms arm wait) — the next verbs return in ${l1.second} / ${l1.third} ms and never re-ask the bridge (${l1.stuckCalls} tap call)`, l1);
  ok(l1.f1 >= 350 && l1.failCallsAfterF2 === 1 && l1.f2 < 500 && l1.failCallsAfterF3 === 2 && l1.f3 >= 350, `④ L1: a FAILED arming backs off per key — the next verb inside the backoff is not held and not re-armed (${l1.f2} ms, ${l1.failCallsAfterF2} tap call); past it the next verb arms again (${l1.failCallsAfterF3} calls, ${l1.f3} ms)`, l1);
  // VERIFY r2 L5: a verb inside the backoff records NOTHING — the failure is SAID, typed, once: `browser-trace-status
  // {sessionId, code:'arm_failed', until, error}` on the failed arming; the next verb inside the backoff adds no second
  // one; a new failure past it is a new status. The Browser actions row reads "not recorded until <t>: <why>".
  const s1 = (l1.statusAfterF1 || [])[0] || null;
  ok((l1.statusAfterF1 || []).length === 1 && s1.code === 'arm_failed' && s1.sessionId === 'sess-l1' && s1.browserKey === 'bk-0000a12b' && s1.until === l1.expectUntil && gateOf(/no stream server/.test(s1.error || '')) && l1.statusAfterF2 === 1 && l1.statusAfterF3 === 2, `④ r2 L5: a failed arming is SAID once (\`browser-trace-status\` arm_failed, its session + key, until = failure + ${TRC.ARM_RETRY_MS} ms, the why) — the verb inside the backoff adds none (${l1.statusAfterF2}), a new failure past it says it again (${l1.statusAfterF3})`, { first: s1, after2: l1.statusAfterF2, after3: l1.statusAfterF3 });
  // …and the words: the PURE overlap rule the tool card uses, and its wiring (chat-view routes the status to the loader)
  const gw = { from: 1000, to: 5000 };
  ok(TR.armGapFor(gw, { code: 'arm_failed', at: 4000, until: 34000, error: 'x' })?.until === 34000 && TR.armGapFor({ from: 40000, to: 41000 }, { code: 'arm_failed', at: 4000, until: 34000 }) === null && TR.armGapFor(gw, { code: 'armed', at: 4000 }) === null && TR.armGapFor(gw, null) === null, '④ r2 L5: armGapFor — a card window overlapping [at, until] of an arm_failed status gets the gap; a later window, `armed`, or no status gets none');
  // (④ r2 L5 the trace-status wiring pin — MOVED to the fast scripts/test-browser-ephemeral-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
  const ML = mutantCopies('browser-ephemeral-l1', REPO);
  const tsrc = fs.readFileSync(path.join(REPO, 'src/server/browser-trace.js'), 'utf8');
  const tmut = editAnchor(tsrc, "if (ev.kind === 'verb') return armOnVerb(ev);", "if (ev.kind === 'verb') return armEphemeral(ev);", "src/server/browser-trace.js");
  if (tmut !== tsrc) {
    const l1c = await l1Leg(ML.load('src/server/browser-trace.js', tmut, 'verb-joins'), 'bk-0000a12c', 'l1c', { third: false });
    ok(l1c.second >= ARMW - 100 && l1c.failCallsAfterF2 === 2, `④ L1 CONTROL: a recorder copy whose \`verb\` joins the pending arming (pre-fix) holds the SECOND verb ${l1c.second} ms and re-arms a failed tap at once (${l1c.failCallsAfterF2} calls) — the legs above can go red`, l1c);
  } else ok(false, '④ L1 CONTROL: the anchor `if (ev.kind === \'verb\') return armOnVerb(ev);` was not found in src/server/browser-trace.js');
  // r2 L5 CONTROL: a recorder copy that never says the failure (the pre-fix silence) — the L5 leg can go red
  const tmut5 = editAnchor(tsrc, '    if (!tp || tp.profileId) return; // the backoff (and so the gap) is the ephemeral tap\'s alone', '    return;', "src/server/browser-trace.js");
  if (tmut5 !== tsrc) {
    const l5c = await l1Leg(ML.load('src/server/browser-trace.js', tmut5, 'silent-arm-fail'), 'bk-0000a12f', 'l5c', { third: false });
    ok((l5c.statusAfterF1 || []).length === 0 && l5c.statusAfterF2 === 0 && l5c.failCallsAfterF2 === 1, `④ r2 L5 CONTROL: a recorder copy that does not say the failed arming leaves the backoff silent (${(l5c.statusAfterF1 || []).length} status) — the leg above can go red`, { f1: l5c.statusAfterF1, f2: l5c.statusAfterF2 });
  } else ok(false, '④ r2 L5 CONTROL: the sayTapStatus guard line was not found in src/server/browser-trace.js');

  // VERIFY r1 L2: `detach` on a conversation whose ONLY browser is its managed ephemeral — the detach said
  // "idles out unless re-attached" while the next tick stopped and REMOVED it; its seam events carried no
  // ephemeral/sessionId, so the recorder unwatched `<sess>|bp-…` and a stale `<sess>|ephemeral` tap blocked the
  // next arm. Now the detach event is an ephemeral one, the browser is retired by the detach itself, and the words say so.
  const l2Leg = async (kk, KEY, sid, { viaCli = true, sess = null } = {}) => {
    live.add(KEY);
    const tapsD = [];
    const okBridge = { _relays: new Map(), broadcastTo: () => 0, tap: async (s1, ref) => { tapsD.push({ s1, ref }); return { ok: true, key: `${s1}|ephemeral`, untap: () => { }, target: { kind: 'ephemeral', profileId: null } }; } };
    const trD = TRC.create({ dataDir: path.join(ROOT, 'data-l2-' + sid), keeper: kk, bridge: okBridge, serverSetting: () => undefined, broadcast: () => { }, log: { log() { }, warn() { } }, sweepEveryMs: 0 });
    trD.install();
    const r = { sid };
    if (viaCli) r.open = await cli(['open', 'https://example.com/detach'], cliEnvFor(sess));
    else await kk.ensureEphemeral({ browserKey: KEY, sessionId: sid, envPairs: pairsFor(KEY), sessionName: sid });
    const pD = kk.ephemeralFor(KEY);
    r.tappedBefore = trD._taps.has(sid + '|ephemeral');
    const evD = []; const unD = kk.onLease((ev) => { if (ev && (ev.browserKey === KEY || (pD && ev.profileId === pD.profileId))) evD.push({ ...ev }); return null; });
    if (viaCli) r.det = await cli(['detach'], cliEnvFor(sess)); else r.detAns = kk.detach({ browserKey: KEY });
    r.detEv = evD.find((e) => e.kind === 'detach') || null;
    r.tappedAfter = trD._taps.has(sid + '|ephemeral');
    await kk.retireEphemeral(pD.profileId);
    r.recordsLeft = kk.ephemerals().filter((e) => e.browserKey === KEY).length;
    r.stopEv = evD.find((e) => e.kind === 'browser-stopped') || null;
    if (viaCli) { r.next = await cli(['snapshot'], cliEnvFor(sess)); r.taps = tapsD.length; r.tappedNext = trD._taps.has(sid + '|ephemeral'); }
    unD(); trD.shutdown();
    for (const e of kk.ephemerals()) if (e.browserKey === KEY) await kk.stop(e.profileId).catch(() => { });
    return r;
  };
  const sd = mkSession('sess-d', 'bk-0000a11e', 'd', { name: 'detach me' });
  const l2 = await l2Leg(k, 'bk-0000a11e', 'sess-d', { sess: sd });
  ok(l2.open.status === 0 && gateOf(l2.tappedBefore) && l2.det.status === 0 && gateOf(l2.detEv) && l2.detEv.ephemeral === true && l2.detEv.sessionId === 'sess-d' && l2.detEv.browserKey === 'bk-0000a11e' && l2.detEv.child === false && !l2.tappedAfter, '④ L2: `detach` on an ephemeral-only session is an EPHEMERAL seam event (ephemeral:true, its session, its key) and the recorder dropped `sess-d|ephemeral` — before any tick', { detEv: l2.detEv, tappedAfter: l2.tappedAfter });
  ok(gateOf(/this conversation's own browser/.test(l2.det.stdout)) && gateOf(/next browser command starts it again/.test(l2.det.stdout)) && !/idles out unless re-attached/.test(l2.det.stdout), '④ L2: the CLI says what the detach does to it (its own browser stops; the next command starts it again) — never "idles out unless re-attached"', l2.det.stdout + l2.det.stderr);
  ok(l2.recordsLeft === 0 && gateOf(l2.stopEv) && l2.stopEv.ephemeral === true && l2.stopEv.sessionId === 'sess-d', '④ L2: the detach itself stops the browser and removes its record (no tick), and that stop still names its session (the lease was already gone)', { stopEv: l2.stopEv, left: l2.recordsLeft });
  ok(l2.next.status === 0 && l2.taps === 2 && verdictOf(l2.tappedNext), `④ L2: the next verb starts a fresh browser and the recorder taps it again (${l2.taps} taps — no stale tap blocking the arm)`, { taps: l2.taps, tappedNext: l2.tappedNext, err: l2.next.stderr });
  // VERIFY r2 L8 (the ephemeral half): the user took over the conversation's OWN browser — the agent's `detach` is refused
  // browser_paused by name (it used to retire the browser under the user: the input key `<key>|ephemeral` was never even
  // looked at); the user's own detach (the UI) retires it
  {
    const KEY8 = 'bk-0000a130'; live.add(KEY8);
    const s8 = mkSession('sess-8', KEY8, '8', { name: 'taken' });
    let c8 = await cli(['open', 'https://example.com/taken'], cliEnvFor(s8));
    const e8 = k.ephemeralFor(KEY8);
    const ev8 = []; const un8 = k.onInput((ev) => { if (ev && ev.browserKey === KEY8) ev8.push(ev); });
    k.takeover({ browserKey: KEY8, profileId: null, viewerId: 'v8', sessionId: 'sess-8' });
    c8 = await cli(['detach'], cliEnvFor(s8));
    const still = k.ephemeralFor(KEY8);
    ok(c8.status === 1 && gateOf(/\[browser_paused\]/.test(c8.stderr)) && gateOf(/detach did NOT run/.test(c8.stderr)) && gateOf(still) && still.state === 'ready' && gateOf(still.leased) && ev8.filter((e) => e.kind === 'handback').length === 0 && k.inputStateFor(KEY8, null).input === 'user', '④ r2 L8: while the user drives the conversation\'s own browser, the agent\'s `detach` is refused [browser_paused] — no handback, the browser still ready and leased, the takeover stands', { status: c8.status, se: c8.stderr.slice(0, 300), still, ev8 });
    const d8 = k.detach({ browserKey: KEY8, by: 'user' });
    await k.retireEphemeral(e8.profileId);
    ok(gateOf(d8.ephemeral) && gateOf(ev8.some((e) => e.kind === 'handback' && e.cause === 'detach')) && !k.ephemeralFor(KEY8) && k.inputsFor(KEY8).length === 0, '④ r2 L8: the USER\'s detach (the UI) ends it — a detach handback, its input state dropped (the `<key>|ephemeral` key), the browser retired', { d8, ev8: ev8.map((e) => e.kind + ':' + e.cause) });
    un8();
  }
  // VERIFY r6 LOW 3 (the ephemeral half): the user drives the conversation's OWN browser and presses its Stop in the panel —
  // the stop hands back (cause `stop`) under the `<key>|ephemeral` key, so the agent's next verb starts a NEW browser it
  // drives (it used to stay `browser_paused` until the 10-min idle handback)
  {
    const KEY9 = 'bk-0000a131'; live.add(KEY9);
    const s9 = mkSession('sess-9', KEY9, '9', { name: 'stopped' });
    let c9 = await cli(['open', 'https://example.com/stop-me'], cliEnvFor(s9));
    const e9 = k.ephemeralFor(KEY9);
    const ev9 = []; const un9 = k.onInput((ev) => { if (ev && ev.browserKey === KEY9) ev9.push(ev); });
    k.takeover({ browserKey: KEY9, profileId: null, viewerId: 'v9', sessionId: 'sess-9' });
    const paused9 = k.resolveFor({ browserKey: KEY9 }).code;
    await k.stop(e9.profileId, { why: 'user' });
    const st9 = k.inputStateFor(KEY9, null);
    const hb9 = ev9.filter((e) => e.kind === 'handback');
    c9 = await cli(['snapshot'], cliEnvFor(s9));
    const after9 = k.ephemeralFor(KEY9);
    ok(paused9 === 'browser_paused' && st9.input === 'agent' && st9.handbackCause === 'stop' && hb9.length === 1 && hb9[0].cause === 'stop' && c9.status === 0 && gateOf(after9) && after9.state === 'ready', `④ r6 LOW 3: the user's Stop of the conversation's own browser while driving it hands back (cause \`${hb9[0] ? hb9[0].cause : '-'}\`, input ${st9.input}) — the agent's next verb starts a NEW browser and runs (exit ${c9.status})`, { paused9, st9, hb9, se: c9.stderr.slice(0, 200) });
    un9();
  }
  const MD = mutantCopies('browser-ephemeral-l2', REPO);
  const ksrcL2 = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const kmutL2 = editAnchor(ksrcL2, "emitLease({ kind: 'detach', browserKey, profileId: id, sessionId: d.lease ? d.lease.sessionId || null : null, ...evFields });", "emitLease({ kind: 'detach', browserKey, profileId: id, sessionId: d.lease ? d.lease.sessionId || null : null });", "src/server/browser-keeper.js");
  if (kmutL2 !== ksrcL2) {
    const KD = MD.load('src/server/browser-keeper.js', kmutL2, 'detach-bare');
    const kd = KD.create({ ...socketPlaces(), dataDir: path.join(ROOT, 'data-l2m'), homeDir: fakeHome, env: () => rtEnv, serverSetting: (x) => settings[x], liveKeys: () => live, runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }), log: { log() { }, warn() { }, error() { } }, install: false });
    const l2c = await l2Leg(kd, 'bk-0000a12d', 'sess-dm', { viaCli: false });
    ok(gateOf(l2c.tappedBefore) && gateOf(l2c.detEv) && !l2c.detEv.ephemeral && verdictOf(l2c.tappedAfter), '④ L2 CONTROL: a keeper copy whose detach event carries no ephemeral fields (pre-fix) leaves the recorder\'s `<sess>|ephemeral` tap standing — the leg above can go red', { detEv: l2c.detEv, tappedAfter: l2c.tappedAfter });
    kd.shutdown();
  } else ok(false, '④ L2 CONTROL: the detach emit line was not found in src/server/browser-keeper.js');

  // CONTROL (scripts/mutant-copy.mjs): a keeper whose holder rows DROP the ephemeral — the pre-lane representation
  const M = mutantCopies('browser-ephemeral-laneh', REPO);
  const ksrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const kmut = editAnchor(ksrc, 'const holders = (leases) => B.holderRows({ leases, profiles: reg.profiles, browsers: reg.browsers, view: leaseView });', 'const holders = (leases) => B.holderRows({ leases, profiles: reg.profiles, browsers: reg.browsers, view: leaseView }).filter((r) => !r.ephemeral);', "src/server/browser-keeper.js");
  const KM = M.load('src/server/browser-keeper.js', kmut, 'no-eph-holder');
  const KEY_M = 'bk-0000a11d'; live.add(KEY_M);
  mkSession('sess-m', KEY_M, 'w', { name: 'mutant' });
  const km = KM.create({ ...socketPlaces(), dataDir: path.join(ROOT, 'data-mut'), homeDir: fakeHome, env: () => rtEnv, serverSetting: (x) => settings[x], liveKeys: () => live, runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }), log: { log() { }, warn() { }, error() { } }, install: false });
  const tM = tapped.length;
  const trcM = armedBy(km);
  const em = await km.ensureEphemeral({ browserKey: KEY_M, sessionId: 'sess-m', envPairs: pairsFor(KEY_M), sessionName: 'mutant' });
  await sleep(250);
  ok(kmut !== ksrc && em.browser.state === 'ready' && !km.list().leases.some((l) => l.ephemeral) && km.liveHoldingFor(KEY_M, '') === '' && tapped.slice(tM).length === 0 && !trcM._taps.size, '④ NEGATIVE CONTROL: a keeper copy whose holder rows drop the ephemeral (the pre-lane digest) — its browser runs, yet no digest row (no auto-bind), no browserLive (no chip) and the recorder arms NOTHING (no trace): the legs above can go red', { leases: km.list().leases, taps: tapped.slice(tM).length });
  trcM.shutdown();
  for (const e of km.ephemerals()) await km.stop(e.profileId).catch(() => { });
  km.shutdown();
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 1, label: '④ ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
  for (const [MX, lbl] of [[MB, '④ H2 bridge '], [MK2, '④ H2 keeper '], [ML, '④ L1 '], [MD, '④ L2 ']]) for (const r of copiesCensus(MX.files, MX.dir, REPO, { minCopies: 1, label: lbl })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
  for (const e of k.ephemerals()) await k.stop(e.profileId).catch(() => { });
  BORN.sceneEnd('④ the ephemeral browser as a holder');
}

// ═══ ⑤ NAIVE STUDY 2 (2026-09-25): THE KEEPER IS THE ONLY LAUNCHER OF A PROFILE BROWSER; A VIEW NEVER STARTS ONE ═══
// The owner's "bank" profile never started: Chrome "SingletonLock: File exists" on every launch and on Reconnect. Measured on
// the real 0.38.1 (this lane's fix-r1 notes): a daemon is per (namespace, SESSION); the keeper's own session launched Chrome on
// the profile directory, and every lease's session given `AGENT_BROWSER_PROFILE` launched a SECOND Chrome on it — which dies on
// the lock — its commands and the live view's `stream status` alike; given the keeper browser's CDP url, two sessions each get
// their own tab in the one Chrome. THIS fake binary models exactly that (the ③ fakes above key a daemon by namespace only —
// the very assumption that broke): per-(ns, session) daemons, a profile-directory lock held by a live pid, `stream status`
// starting a missing daemon, a CDP url connecting without a launch.
console.log('— ⑤ naive study 2: the keeper is the only launcher of a profile browser (CDP, never the directory); a view never starts one');
{
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const R5 = path.join(ROOT, 'one-launcher'); const BIN5 = path.join(R5, 'bin'), ST5 = path.join(R5, 'ab'), HOME5 = path.join(R5, 'home');
  for (const d of [BIN5, ST5, path.join(HOME5, '.agent-browser')]) fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(BIN5, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const st = process.env.FAKE_AB_STATE; const ns = process.env.AGENT_BROWSER_NAMESPACE || 'default'; const sess = process.env.AGENT_BROWSER_SESSION || ns;
const prof = process.env.AGENT_BROWSER_PROFILE || null, cdp = process.env.AGENT_BROWSER_CDP || null;
const f = path.join(st, ns + '__' + sess + '.json');
const writeState = (s) => { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); };   // the fake's state by a temp file of its own process and a rename: no verb's read meets a torn file when two of its processes run at once (lane bl-loop-b, 主开发 r5152)
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
${ALIVE_SRC}
const out = (o) => { process.stdout.write(JSON.stringify(o) + '\\n'); };
const log = (n, o) => fs.appendFileSync(path.join(st, n), JSON.stringify(o) + '\\n');
const argv = process.argv.slice(2).filter((x) => x !== '--pin-tab' && x !== '--json');
const [a, b] = argv;
${BORN.src}
// a session's daemon: connect over CDP (no launch), else launch a browser on PROFILE — refused while ANOTHER live daemon holds its lock
const view = process.env.AGENT_BROWSER_IDLE_TIMEOUT_MS || '';
// MEASURED on 0.38.1: a call whose LAUNCH VIEW (here: the idle timeout) differs from the daemon's RESTARTS it (and relaunches its browser)
const restartIfViewDiffers = () => { const s = read(); if (!(s && alive(s.pid)) || s.view === view) return; signalBorn(s.pid, 'SIGKILL'); if (s.profile) { try { fs.unlinkSync(path.join(s.profile, 'SingletonLock.fake')); } catch { } } try { fs.unlinkSync(f); } catch { } log('restarts.log', { ns, sess, from: s.view, to: view }); };
const daemon = (by) => {
  restartIfViewDiffers();
  let s = read(); if (s && alive(s.pid)) return s;
  if (cdp) { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); born(c.pid, 'the connected daemon of ' + sess); s = { pid: c.pid, cdp, view }; writeState(s); log('connects.log', { ns, sess, cdp, by, pid: c.pid }); return s; }
  const lock = prof ? path.join(prof, 'SingletonLock.fake') : null;
  if (lock) { let h = null; try { h = Number(fs.readFileSync(lock, 'utf8')); } catch { } if (h && alive(h)) { log('refused.log', { ns, sess, by, prof }); return { refused: 'Chrome exited early (exit code: 21) ... Failed to create ' + prof + '/SingletonLock: File exists (17)' }; } }
  const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); born(c.pid, 'the daemon of ' + sess); s = { pid: c.pid, profile: prof, view }; writeState(s);
  if (lock) fs.writeFileSync(lock, String(c.pid));
  log('launches.log', { ns, sess, by, profile: prof, pid: c.pid });
  return s;
};
if (a === '--version') { console.log('agent-browser 0.38.1'); process.exit(0); }
if (a === 'session' && b === 'info') { const s = read(); const act = !!(s && alive(s.pid)); out({ success: true, data: { active: act, namespace: ns, pid: act ? s.pid : null, session: sess, socketDir: path.join(st, ns, 'run') } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { const s0 = read(); if (!(s0 && alive(s0.pid))) { out({ success: false, error: 'fake: no browser' }); process.exit(1); } const s = daemon('get cdp-url'); if (s.refused) { out({ success: false, error: s.refused }); process.exit(1); } out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:${DEAD_CDP2}/devtools/browser/fake-' + ns } }); process.exit(0); }
if (a === 'close' && b === '--all') { const s = read(); if (s && alive(s.pid)) signalBorn(s.pid, 'SIGKILL'); try { fs.unlinkSync(f); } catch { } if (s && s.profile) { try { fs.unlinkSync(path.join(s.profile, 'SingletonLock.fake')); } catch { } } out({ success: true, data: { closed: 1 } }); process.exit(0); }
if (a === 'stream' && b === 'status') { log('stream.log', { ns, sess, cdp, profile: prof }); const s = daemon('stream status'); if (s.refused) { out({ success: false, error: s.refused }); process.exit(1); } out({ success: true, data: { enabled: true, connected: true, port: 21000 + (sess.length * 7) % 900, screencasting: false } }); process.exit(0); }
if (['open', 'snapshot', 'get', 'click'].includes(a)) { const s = daemon(a); if (s.refused) { out({ success: false, error: s.refused }); process.exit(1); } log('cmds.log', { verb: a, ns, sess, cdp, profile: prof }); out({ success: true, data: { ok: true } }); process.exit(0); }
out({ success: false, error: 'fake: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`, { mode: 0o755 });
  const PATH5 = `${BIN5}:${path.dirname(process.execPath)}:${process.env.PATH || '/usr/bin:/bin'}`;
  const env5 = { PATH: PATH5, HOME: HOME5, FAKE_AB_STATE: ST5 };
  const log5 = (n) => { try { return fs.readFileSync(path.join(ST5, n), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  const runAs = (pairs, args) => new Promise((resolve) => execFile(path.join(BIN5, 'agent-browser'), args, { env: { ...env5, ...S.pairsToEnv(pairs) }, encoding: 'utf8', timeout: 15000 }, (err, stdout) => resolve({ status: err ? (typeof err.code === 'number' ? err.code : 1) : 0, out: String(stdout || '') })));
  const KX = 'bk-00005a01', KY = 'bk-00005a02';
  const live5 = new Set([KX, KY]);
  const mk5 = (Kmod, tag) => Kmod.create({ ...socketPlaces(), dataDir: path.join(R5, 'data-' + tag), homeDir: HOME5, env: () => env5, serverSetting: (x) => settings[x], liveKeys: () => live5, runtime: F.createBrowserRuntime({ env: env5 }), facts: F.createBrowserFacts({ env: env5 }), log: { log() { }, warn() { }, error() { } }, install: false });
  const legOf = async (Kmod, tag) => {
    for (const n of ['launches.log', 'connects.log', 'refused.log', 'cmds.log', 'stream.log', 'restarts.log']) { try { fs.unlinkSync(path.join(ST5, n)); } catch { } }
    const kk = mk5(Kmod, tag);
    const bank = kk.createProfile({ label: 'Bank ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag, profileId: bank.id, dir: bank.dir };
    try {
      const ax = await kk.attach({ profileId: bank.id, browserKey: KX, sessionId: 'sess-x' });
      const ay = await kk.attach({ profileId: bank.id, browserKey: KY, sessionId: 'sess-y' });
      r.envX = ax.env; r.envY = ay.env;
      r.recPidAlive = alive(kk.browserOf(bank.id).pid);
      r.cmdX = await runAs(ax.env, ['open', 'https://bank.example/login']);
      r.cmdY = await runAs(ay.env, ['open', 'https://bank.example/statements']);
      const tgt = S.streamTargetFor({ browserKey: KX, set: kk.setFor(KX), profiles: kk.list().profiles });
      r.view = await kk.streamPortFor(tgt);
      r.launches = log5('launches.log'); r.refused = log5('refused.log'); r.stream = log5('stream.log'); r.cmds = log5('cmds.log'); r.restarts = log5('restarts.log');
      // A VIEW NEVER STARTS A BROWSER: the user stops it; the live view reconnects
      await kk.stop(bank.id, { why: 'user' });
      const L0 = log5('launches.log').length, S0 = log5('stream.log').length;
      r.viewStopped = await kk.streamPortFor(tgt);
      r.launchesByView = log5('launches.log').length - L0; r.streamAsksByView = log5('stream.log').length - S0;
      r.stateAfterView = kk.browserOf(bank.id).state;
    } catch (e) { r.threw = String(e && (e.code || '') + ' ' + e.message); }
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑤ ' + tag);
    return r;
  };
  const r5 = await legOf(K, 'real');
  const noDir = (env) => Array.isArray(env) && !env.some((kv) => kv.startsWith('AGENT_BROWSER_PROFILE=')) && env.some((kv) => kv.startsWith(`AGENT_BROWSER_CDP=ws://127.0.0.1:${DEAD_CDP2}/`));
  ok(!r5.threw && gateOf(noDir(r5.envX)) && verdictOf(noDir(r5.envY)), '⑤ both leases of ONE named profile get the keeper browser\'s CDP url — never its directory', r5.threw || { envX: r5.envX, envY: r5.envY });
  ok(gateOf(r5.cmdX) && r5.cmdX.status === 0 && gateOf(r5.cmdY) && r5.cmdY.status === 0 && r5.launches.length === 1 && r5.launches[0].sess === 'vs-' + r5.profileId && r5.launches[0].profile === r5.dir && !r5.refused.length, `⑤ two sessions' commands BOTH run and exactly ONE browser was launched on the profile directory — by the keeper's own session (${r5.launches.length} launch, ${(r5.refused || []).length} SingletonLock refusals)`, r5);
  ok(r5.recPidAlive === true && r5.restarts.length === 0, `⑤ every call the keeper makes (its own session's \`get cdp-url\`, the lease sessions' \`stream status\`) carries the launch's OWN view — ${r5.restarts.length} daemon restart(s), the recorded daemon pid alive (measured on 0.38.1: a different idle value restarts the daemon and relaunches Chrome, and the recorded pid is dead at once)`, { restarts: r5.restarts, recPidAlive: r5.recPidAlive });
  ok(gateOf(r5.view) && gateOf(r5.view.ok) && r5.stream.length === 1 && r5.stream[0].sess === 'vs-' + KX && !!r5.stream[0].cdp && !r5.stream[0].profile && r5.launches.length === 1, '⑤ the live view\'s `stream status` runs under the lease\'s session over the CDP url (no directory) — no second launch, no lock failure (the S5-45 "Live view unavailable: … SingletonLock" screen)', { view: r5.view, stream: r5.stream });
  ok(gateOf(r5.viewStopped) && !r5.viewStopped.ok && r5.viewStopped.code === 'browser_stopped' && gateOf(/next browser command starts it/.test(r5.viewStopped.error)) && r5.launchesByView === 0 && r5.streamAsksByView === 0 && r5.stateAfterView === 'stopped', `⑤ finding 3: a view of a STOPPED profile browser never starts it — refused browser_stopped, ${r5.launchesByView} launch(es), ${r5.streamAsksByView} CLI ask(s)`, { viewStopped: r5.viewStopped, launchesByView: r5.launchesByView });
  // CONTROLS (scripts/mutant-copy.mjs): the pre-fix keeper, one edit each
  const M5 = mutantCopies('browser-ephemeral-one-launcher', REPO);
  const k5src = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  // lane browser-shared-profile-freeze: the anchor names the lease's own url (leaseUrlFor — the scope road's, else the raw one)
  const k5dir = editAnchor(k5src, 'env: B.attachedEnvFor({ browserKey, profileId: p.id, cdpUrl: leaseUrl, socketDir: rec && rec.launch === \'attach\' ? rec.socketDir : null })', 'env: [`AGENT_BROWSER_SESSION=vs-${browserKey}`, `AGENT_BROWSER_NAMESPACE=vs-${p.id}`, `AGENT_BROWSER_PROFILE=${p.dir}`, \'AGENT_BROWSER_IDLE_TIMEOUT_MS=0\']', "src/server/browser-keeper.js");
  if (k5dir !== k5src) {
    const c5 = await legOf(M5.load('src/server/browser-keeper.js', k5dir, 'env-dir'), 'ctl-dir');
    ok(gateOf(c5.cmdX) && c5.cmdX.status !== 0 && gateOf(c5.cmdY) && c5.cmdY.status !== 0 && c5.refused.length === 2 && c5.launches.length === 1, `⑤ CONTROL: a keeper copy that hands the lease the DIRECTORY (the pre-fix env) — both sessions' commands die on the lock (${c5.refused.length} SingletonLock refusals): the legs above can go red`, c5);
  } else ok(false, '⑤ CONTROL (directory env): the anchor was not found in src/server/browser-keeper.js');
  const k5view = editAnchor(k5src, "    if (starting.has(p.id)) { try { await starting.get(p.id); } catch { /* its own verdict */ } }\n    if (!reg.browsers[p.id] || reg.browsers[p.id].state !== 'ready') return", "    try { await start(p.id, { why: 'live view' }); } catch (e) { return { ok: false, port: null, code: e.code || 'launch_failed', error: String(e.message || e) }; }\n    if (!reg.browsers[p.id] || reg.browsers[p.id].state !== 'ready') return", "src/server/browser-keeper.js");
  if (k5view !== k5src) {
    const c6 = await legOf(M5.load('src/server/browser-keeper.js', k5view, 'view-starts'), 'ctl-view');
    ok(c6.launchesByView === 1 && c6.stateAfterView === 'ready', `⑤ CONTROL: a keeper copy whose view STARTS a stopped browser (P2's old rule) relaunches it (${c6.launchesByView} launch) — the finding-3 leg can go red`, { launchesByView: c6.launchesByView, state: c6.stateAfterView, view: c6.viewStopped });
  } else ok(false, '⑤ CONTROL (a view starts): the anchor was not found in src/server/browser-keeper.js');
  const k5view2 = editAnchor(k5src, "const cdp = await rt.cdpUrl(ns, { dir: p.dir, extraEnv: { ...launchEnv, ...vendorEnv } });", "const cdp = await rt.cdpUrl(ns, { dir: p.dir });", "src/server/browser-keeper.js");
  if (k5view2 !== k5src) {
    const c7 = await legOf(M5.load('src/server/browser-keeper.js', k5view2, 'cdp-no-view'), 'ctl-lview');
    ok(gateOf(c7.restarts) && c7.restarts.length >= 1 && c7.recPidAlive === false, `⑤ CONTROL: a keeper copy whose own \`get cdp-url\` drops the launch's idle value restarts its daemon (${(c7.restarts || []).length} restart(s)) and records a pid that is already dead — the launch-view leg can go red`, { restarts: c7.restarts, recPidAlive: c7.recPidAlive });
  } else ok(false, '⑤ CONTROL (launch view): the anchor was not found in src/server/browser-keeper.js');
  for (const r of copiesCensus(M5.files, M5.dir, REPO, { minCopies: 3, label: '⑤ ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
  BORN.sceneEnd('⑤ one launcher');
}

// ═══ ⑥ LANE H VERIFY r2 + r3 (2026-09-25): THE KEEPER ENDS THE CHROME ITS DEAD DAEMON LEFT BEHIND ═══════════════
// M1 (measured on the real 0.38.1): `kill -9` of a daemon (a crash, an OOM — and what stop() itself does after its close
// grace) leaves its Chrome ALIVE, reparented, still holding `<dir>/SingletonLock -> <host>-<pid>` and DevToolsActivePort;
// the tick marked the record stopped knowing only the daemon's pid, and the relaunch under the same env died "Chrome
// exited early (exit code: 21)" — the owner's "bank never starts" from a second path; an ephemeral's orphan just leaked
// (19 on this box, ≈3 GB). r3 (measured on the real 0.38.1, five shapes): the daemon survives its Chrome's death (the user
// closing a headed window / a crash) and its NEXT VERB relaunches Chrome IN THE SAME DAEMON — a new pid, a new lock and
// DevToolsActivePort, and without a profile a NEW temp user-data-dir (the old one removed) — so the record made at launch
// goes stale; and the Chrome's environ carries NO AGENT_BROWSER_* (the binary scrubs it), so "its environment names our
// namespace" never witnessed a real Chrome: after a daemon SIGKILL the relaunched Chrome was never ended and a named
// profile answered `profile_locked … it may be the user's own browser` FOREVER. THIS fake models all of it: per-(ns,
// session) daemons that are real node processes, each launching a "chrome" child with a SCRUBBED env (`env: {PATH}`),
// that writes the lock + DevToolsActivePort and outlives a SIGKILLed daemon; in FAKE_RESPAWN mode a verb on a live daemon
// whose chrome is dead makes THAT daemon relaunch one (a new temp dir when it has no profile); a launch on a dir whose
// lock names a LIVE pid is refused with the binary's exit-21 text.
// L4 + r3 LOW 3: a recycled pid (alive, another starttime) is not the daemon; neither is a pid whose record carries no
// starttime on a machine that reads every other one — a view of it is refused, the CLI never asked.
console.log('— ⑥ r2/r3: the keeper ends the Chrome its dead daemon left behind — recorded at launch, RE-CAPTURED when the daemon relaunches it, else proven by the directory the keeper minted; anything else is profile_locked by name');
{
  const os = require('os');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const R6 = path.join(ROOT, 'orphan'); const BIN6 = path.join(R6, 'bin'), ST6 = path.join(R6, 'ab'), HOME6 = path.join(R6, 'home'), HOME6S = path.join(R6, 'home with space');
  for (const d of [BIN6, ST6, path.join(HOME6, '.agent-browser'), path.join(HOME6S, '.agent-browser')]) fs.mkdirSync(d, { recursive: true });
  const UDD = "'--user-'+'data-dir='";   // never spelled whole inside the child's own code (its /proc cmdline carries the code)
  const CHROME_SRC = `const fs=require('fs'),path=require('path'),os=require('os');const k=${UDD};const udd=(process.argv.find((a)=>a.startsWith(k))||'').slice(k.length);const L=path.join(udd,'SingletonLock');try{fs.unlinkSync(L)}catch{}fs.symlinkSync(os.hostname()+'-'+process.pid,L);fs.writeFileSync(path.join(udd,'DevToolsActivePort'),String(30000+process.pid%20000)+'\\n/devtools/browser/'+process.pid+'-'+Date.now()+'\\n');const ttl=process.env.FAKE_CHROME_TTL;if(ttl!==undefined&&ttl!==''){setTimeout(()=>process.exit(0),Number(ttl));}setInterval(()=>{},1e9);`;
  // r5: FAKE_CHROME_TTL = the chrome dies N ms after writing its lock (a crash-on-load profile, a window the user keeps
  // closing, an OOM) — the only variable the daemon passes on besides PATH (never an AGENT_BROWSER_* key)
  // the daemon: its chrome runs with a SCRUBBED env (`{PATH}` — the real binary's child carries no AGENT_BROWSER_*); SIGUSR2
  // relaunches a dead chrome IN THIS daemon (FAKE_TEMP: a NEW temp dir, the old one removed when its chrome exits — 0.38.1's)
  // r4: the chrome is launched the way the real 0.38.1 launches it — `--remote-debugging-port=0` plus the `args` of the
  // config the launching call named (so a keeper launch carries its MARK, measured on the real binary); FAKE_SHAPE=helper
  // puts a NON-EXEC wrapper between the daemon and the chrome (its argv carries the chrome's flags — verify r4 LOW 4)
  const DAEMON_SRC = `${BORN.src}const {spawn}=require('child_process'),fs=require('fs'),path=require('path');const temp=process.env.FAKE_TEMP==='1';let cur=null,dir=process.env.FAKE_UDD;let cfgArgs=[];try{const cf=JSON.parse(fs.readFileSync(process.env.AGENT_BROWSER_CONFIG,'utf8'));const a=cf&&cf.args;cfgArgs=Array.isArray(a)?a.map(String):(typeof a==='string'?a.split(/[,\\n]/).map((x)=>x.trim()).filter(Boolean):[]);}catch{}const go=()=>{if(temp&&cur)dir=fs.mkdtempSync(path.join(process.env.FAKE_AB_STATE,'agent-browser-chrome-'));const d0=dir;const args=['--',${UDD}+d0,'--headless=new','--remote-debugging-port=0',...cfgArgs];let c;if(process.env.FAKE_SHAPE==='helper'){c=spawn(process.execPath,['-e',process.env.FAKE_HELPER_SRC,...args],{stdio:'ignore',env:{PATH:process.env.PATH,FAKE_CHROME_SRC:process.env.FAKE_CHROME_SRC,FAKE_CHROME_PIDFILE:process.env.FAKE_CHROME_PIDFILE}});born(c.pid,'the wrapper of a stand-in chrome');fs.writeFileSync(process.env.FAKE_CHROME_PIDFILE+'.helper',String(c.pid));}else{c=spawn(process.execPath,['-e',process.env.FAKE_CHROME_SRC,...args],{stdio:'ignore',env:{PATH:process.env.PATH,...(process.env.FAKE_CHROME_TTL?{FAKE_CHROME_TTL:process.env.FAKE_CHROME_TTL}:{})}});born(c.pid,'a stand-in chrome');fs.writeFileSync(process.env.FAKE_CHROME_PIDFILE,String(c.pid));}cur=c;c.on('exit',()=>{if(temp){try{fs.rmSync(d0,{recursive:true,force:true})}catch{}}});};process.on('SIGUSR2',()=>{if(!cur||cur.exitCode!==null||cur.signalCode!==null)go();});go();setInterval(()=>{},1e9);`;
  // the NON-EXEC wrapper (r4 LOW 4, the verifier's p4-H shape): its own argv names the dir; the chrome is its child
  const HELPER_SRC = `${BORN.src}const {spawn}=require('child_process');const c=spawn(process.execPath,['-e',process.env.FAKE_CHROME_SRC,'--',...process.argv.slice(1)],{stdio:'ignore',env:{PATH:process.env.PATH}});born(c.pid,'a stand-in chrome under its wrapper');require('fs').writeFileSync(process.env.FAKE_CHROME_PIDFILE,String(c.pid));setInterval(()=>{},1e9);`;
  fs.writeFileSync(path.join(BIN6, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const st = process.env.FAKE_AB_STATE; const ns = process.env.AGENT_BROWSER_NAMESPACE || 'default'; const sess = process.env.AGENT_BROWSER_SESSION || ns;
const prof = process.env.AGENT_BROWSER_PROFILE || null;
const f = path.join(st, ns + '__' + sess + '.json');
const writeState = (s) => { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); };   // the fake's state by a temp file of its own process and a rename: no verb's read meets a torn file when two of its processes run at once (lane bl-loop-b, 主开发 r5152)
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
${ALIVE_SRC}
const out = (o) => { process.stdout.write(JSON.stringify(o) + '\\n'); };
const log = (n, o) => fs.appendFileSync(path.join(st, n), JSON.stringify(o) + '\\n');
const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const argv = process.argv.slice(2).filter((x) => x !== '--pin-tab' && x !== '--json');
const [a, b] = argv;
${BORN.src}
const lockOf = (d) => { try { const t = fs.readlinkSync(path.join(d, 'SingletonLock')); const m = /^(.*)-(\\d+)$/.exec(t); return m ? { host: m[1], pid: Number(m[2]) } : null; } catch { return null; } };
const chromeNow = () => { try { return Number(fs.readFileSync(f + '.chrome', 'utf8')) || null; } catch { return null; } };
const helperNow = () => { try { return Number(fs.readFileSync(f + '.chrome.helper', 'utf8')) || null; } catch { return null; } };
const startOf = (p) => { try { const t = fs.readFileSync('/proc/' + p + '/stat', 'latin1'); return t.slice(t.lastIndexOf(')') + 2).split(' ')[19] || null; } catch { return null; } };   // B-1279: the start a record carries (one pid's own stat)
const uddOf = (pid) => { const k = '--user-' + 'data-dir='; try { const e = fs.readFileSync('/proc/' + pid + '/cmdline', 'utf8').split('\\0').find((x) => x.startsWith(k)); return e ? e.slice(k.length) : null; } catch { return null; } };
const respawn = (s, by) => {
  const c0 = chromeNow();
  if (c0 && alive(c0)) return;
  for (let i = 0; i < 2000 && c0 && there(c0) && alive(s.pid); i++) pause(5);   // the daemon has collected the one that ended (its own child): only then does it start another
  if (!signalBorn(s.pid, 'SIGUSR2')) throw new Error('fake: the daemon ' + s.pid + ' is not the one this stand-in started');
  let c1 = null;
  for (let i = 0; i < 300; i++) { pause(10); const n = chromeNow(); const d = n && n !== c0 && alive(n) ? uddOf(n) : null; const l = d ? lockOf(d) : null; if (l && l.pid === n) { c1 = n; break; } }
  log('relaunches.log', { ns, sess, by, daemon: s.pid, from: c0, chrome: c1, chromeStart: c1 ? startOf(c1) : null, dir: c1 ? uddOf(c1) : null });
};
const daemon = (by) => {
  let s = read();
  if (s && alive(s.pid)) {
    // FAKE_RESPAWN (0.38.1): a verb on a live daemon whose Chrome died relaunches one IN THAT DAEMON (same daemon pid)
    if (process.env.FAKE_RESPAWN === '1') respawn(s, by);
    return s;
  }
  const dir = prof || fs.mkdtempSync(path.join(st, 'agent-browser-chrome-'));
  if (prof) { const l = lockOf(prof); if (l && alive(l.pid)) { log('refused.log', { ns, sess, by, dir: prof, holder: l.pid }); return { refused: 'Chrome exited early (exit code: 21) without writing DevToolsActivePort\\nFailed to create ' + prof + '/SingletonLock: File exists (17)' }; } if (l) { try { fs.unlinkSync(path.join(prof, 'SingletonLock')); } catch { } } }
  const pidfile = f + '.chrome';
  try { fs.unlinkSync(pidfile); } catch { }
  const c = spawn(process.execPath, ['-e', ${JSON.stringify(DAEMON_SRC)}], { detached: true, stdio: 'ignore', env: { ...process.env, AGENT_BROWSER_DAEMON: '1', FAKE_UDD: dir, FAKE_TEMP: prof ? '0' : '1', FAKE_CHROME_SRC: ${JSON.stringify(CHROME_SRC)}, FAKE_HELPER_SRC: ${JSON.stringify(HELPER_SRC)}, FAKE_CHROME_PIDFILE: pidfile } });
  c.unref(); born(c.pid, 'the daemon of ' + sess);
  for (let i = 0; i < 200 && !lockOf(dir); i++) pause(15);   // the real binary returns once its Chrome is up
  let chrome = chromeNow();
  s = { pid: c.pid, dir, chrome }; writeState(s);
  const helper = helperNow();
  log('launches.log', { ns, sess, by, dir, pid: c.pid, start: startOf(c.pid), chrome, chromeStart: chrome ? startOf(chrome) : null, helper, helperStart: helper ? startOf(helper) : null, idle: process.env.AGENT_BROWSER_IDLE_TIMEOUT_MS || null, config: process.env.AGENT_BROWSER_CONFIG || null });
  return s;
};
if (a === '--version') { console.log('agent-browser 0.38.1'); process.exit(0); }
if (a === 'session' && b === 'info') { if (process.env.FAKE_KILL_ON_INFO === '1' && fs.existsSync(path.join(st, 'info-kill-armed'))) { const k0 = chromeNow(); if (k0 && alive(k0)) { signalBorn(k0, 'SIGKILL'); for (let i = 0; i < 200 && alive(k0); i++) pause(5); log('killed.log', { ns, by: 'session info', chrome: k0 }); } } const s = read(); const act = !!(s && alive(s.pid)); out({ success: true, data: { active: act, namespace: ns, pid: act ? s.pid : null, session: sess, socketDir: path.join(st, ns, 'run') } }); process.exit(0); }
// r4 (measured on 0.38.1): \`get cdp-url\` on a live daemon whose Chrome is dead RELAUNCHES it in that daemon (161 ms) — the heal
// r5: every ask is logged (cdp.log — a heal's relaunch ATTEMPT is one); FAKE_CDP_FAIL (armed by <state>/cdp-fail-armed) =
// the binary's own failure ("Chrome exited early") with no relaunch; FAKE_DIE_AFTER_ANSWER (armed by <state>/die-armed) =
// the relaunched chrome dies right AFTER the url is answered (the heal's recapture then finds no process — the wipe)
if (a === 'get' && b === 'cdp-url') { const s = read(); log('cdp.log', { ns, sess }); if (!(s && alive(s.pid))) { out({ success: false, error: 'fake: no browser' }); process.exit(1); } if (process.env.FAKE_CDP_FAIL === '1' && fs.existsSync(path.join(st, 'cdp-fail-armed'))) { log('cdpfail.log', { ns, sess }); out({ success: false, error: 'fake: Chrome exited early (exit code: 1) without writing DevToolsActivePort' }); process.exit(1); } if (process.env.FAKE_NO_RESPAWN !== '1') respawn(s, 'get cdp-url'); const cn = chromeNow(); if (!(cn && alive(cn))) { out({ success: false, error: 'fake: the browser did not start' }); process.exit(1); } out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:${DEAD_CDP3}/devtools/browser/fake-' + ns + '-' + cn } }); if (process.env.FAKE_DIE_AFTER_ANSWER === '1' && fs.existsSync(path.join(st, 'die-armed'))) { signalBorn(cn, 'SIGKILL'); for (let i = 0; i < 200 && alive(cn); i++) pause(5); log('killed.log', { ns, by: 'get cdp-url', chrome: cn }); } process.exit(0); }
if (a === 'close' && b === '--all') { const s = read(); if (s && alive(s.pid)) signalBorn(s.pid, 'SIGKILL'); const cn = chromeNow() || (s && s.chrome); if (cn && alive(cn)) signalBorn(cn, 'SIGTERM'); try { fs.unlinkSync(f); } catch { } out({ success: true, data: { closed: 1 } }); process.exit(0); }
if (a === 'stream' && b === 'status') { log('stream.log', { ns, sess }); const s = daemon('stream status'); if (s.refused) { out({ success: false, error: s.refused }); process.exit(1); } out({ success: true, data: { enabled: true, connected: false, port: 22000 + (sess.length * 7) % 900, screencasting: false } }); process.exit(0); }
if (['open', 'snapshot', 'click'].includes(a)) { const s = daemon(a); if (s.refused) { out({ success: false, error: s.refused }); process.exit(1); } log('cmds.log', { verb: a, ns, sess }); out({ success: true, data: { ok: true } }); process.exit(0); }
out({ success: false, error: 'fake: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`, { mode: 0o755 });
  const PATH6 = `${BIN6}:${path.dirname(process.execPath)}:${process.env.PATH || '/usr/bin:/bin'}`;
  const env6 = { PATH: PATH6, HOME: HOME6, FAKE_AB_STATE: ST6 };
  const log6 = (n) => { try { return fs.readFileSync(path.join(ST6, n), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  const clear6 = () => { for (const n of ['launches.log', 'refused.log', 'stream.log', 'cmds.log', 'relaunches.log', 'cdp.log', 'cdpfail.log', 'killed.log', 'die-armed', 'cdp-fail-armed', 'info-kill-armed']) { try { fs.unlinkSync(path.join(ST6, n)); } catch { } } };
  const arm6 = (n, on = true) => { const f = path.join(ST6, n); if (on) fs.writeFileSync(f, '1'); else { try { fs.unlinkSync(f); } catch { } } };
  // B-1279 (主开发 r8052) and B-a2fc (r16016): every process this section starts is ended by the birth its own stand-in wrote when it
  // started it (the daemon by the program, the wrapper and each chrome by whoever started that one), never by a listing of the machine's
  // processes that opens their environments, and never by a log a leg empties (clear6): each leg ends all it left before the next begins
  /** …and what the KEEPER did with a process: gone, or left running. `leftMs` is the time a process it did NOT signal is watched before it is
   *  «left running». One it did signal (its own ledger says so: the number and the start) is on its way out, however long that takes: it is
   *  waited for behind the guard, so a machine slow to take a process down is never read as a browser left running */
  const signalled = (pid) => SL.signalsTo(pid).some((x) => F.sameProcess(pid, x.start));
  const waitGone = async (pid, leftMs = HANG_MS) => { for (const t0 = Date.now(); alive(pid) && Date.now() - t0 < HANG_MS && (Date.now() - t0 < leftMs || signalled(pid));) await sleep(25); return !alive(pid); };
  const logs6 = [];
  const mk6 = (Kmod, tag, live6, home = HOME6, extra = {}, opts = {}) => { const e = { ...env6, HOME: home, ...extra }; return Kmod.create({ ...socketPlaces(), dataDir: path.join(R6, 'data-' + tag), homeDir: home, env: () => e, serverSetting: (x) => settings[x], liveKeys: () => live6, runtime: F.createBrowserRuntime({ env: e }), facts: F.createBrowserFacts({ env: e }), log: { log: (m) => logs6.push(String(m)), warn: (m) => logs6.push(String(m)), error() { } }, install: false, hubSwitchOf: () => null /* row B-456e U3: section ⑥ runs a hub BEFORE the update (no switch written or believed); a U3 leg passes { hubSwitchOf: undefined } */, ...opts }); };
  const readLock = (d) => { try { const t = fs.readlinkSync(path.join(d, 'SingletonLock')); return Number((/-(\d+)$/.exec(t) || [])[1]) || null; } catch { return null; } };
  const devtools = (d) => { try { return fs.readFileSync(path.join(d, 'DevToolsActivePort'), 'utf8'); } catch { return null; } };
  const envKeysOf = (pid) => { try { return fs.readFileSync(`/proc/${pid}/environ`, 'utf8').split('\0').filter((kv) => kv.startsWith('AGENT_BROWSER_')).map((kv) => kv.split('=')[0]); } catch { return null; } };
  /** A verb run by hand under a session's pairs (the agent's next command) — FAKE_RESPAWN: the daemon relaunches its dead chrome. */
  const verb6 = (pairEnv, home = HOME6) => new Promise((resolve) => execFile(path.join(BIN6, 'agent-browser'), ['open', 'about:blank'], { env: { ...env6, HOME: home, ...pairEnv, FAKE_RESPAWN: '1' }, encoding: 'utf8', timeout: 20000 }, (err, so, se) => resolve({ ok: !err, out: String(so || '') + String(se || '') })));
  // r4: the browsers on a directory (a --user-data-dir naming it, never a renderer), their parents, their argv — B-1279 (主开发 r8061):
  // among the run's OWN processes, never a listing of /proc: this process's own tree (the humans it starts, what the in-process keeper
  // spawns), each chrome the section's fake RECORDED (launches.log / relaunches.log: pid + start, still that process) and each recorded
  // daemon's own tree (its chrome when it relaunched one) — every tree read from its own task entries
  const tree6 = (pid) => { const out = [], seen = new Set(), q = [Number(pid)]; while (q.length) { const x = q.shift(); if (seen.has(x)) continue; seen.add(x); let ts = []; try { ts = fs.readdirSync(`/proc/${x}/task`); } catch { } for (const t of ts) { let kids = []; try { kids = fs.readFileSync(`/proc/${x}/task/${t}/children`, 'utf8').trim().split(/\s+/).filter(Boolean).map(Number); } catch { } for (const c of kids) if (!seen.has(c)) { out.push(c); q.push(c); } } } return out; };
  const same6 = (pid, start) => { try { const t = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); return String(t.slice(t.lastIndexOf(')') + 2).split(' ')[19]) === String(start); } catch { return false; } };
  const own6 = () => { const out = new Set(tree6(process.pid)); for (const r of [...log6('launches.log'), ...log6('relaunches.log')]) { if (r.chrome && r.chromeStart && same6(r.chrome, r.chromeStart)) out.add(Number(r.chrome)); if (r.pid && r.start && same6(r.pid, r.start)) for (const c of tree6(r.pid)) out.add(c); } return [...out]; };
  const chromesOn6 = (dir) => own6().filter((pid) => { try { const c = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8'); return c.split('\0').includes('--user-data-dir=' + dir) && !/(?:^|\0)--type=/.test(c); } catch { return false; } }).sort((a, b) => a - b);
  const ppidOf6 = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[1]); } catch { return null; } };
  const argvOf6 = (pid) => { try { return fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0'); } catch { return []; } };
  /** "The human": a chrome started BY HAND on a directory — no daemon, no --remote-debugging-port, no launch mark
   *  (`extra` adds argv: the pre-mark CLI shape / another record's mark). Its parent is this suite (a shell's stand-in). */
  const human6 = async (dir, extra = []) => { const h = spawn(process.execPath, ['-e', CHROME_SRC, '--', '--user-data-dir=' + dir, '--headless=new', ...extra], { stdio: 'ignore', env: { PATH: PATH6, HOME: HOME6, FAKE_MARK: ST6 } }); BORN.add(h.pid, 'a chrome started by hand', '⑥'); for (let i = 0; i < 150 && readLock(dir) !== h.pid; i++) await sleep(20); return h; };
  const cdpOf6 = (env) => (Array.isArray(env) ? (env.find((kv) => kv.startsWith('AGENT_BROWSER_CDP=')) || '') : '').slice('AGENT_BROWSER_CDP='.length);

  // (a) a NAMED profile: the daemon dies (SIGKILL), its Chrome stays holding the lock — the tick ends it; the relaunch runs.
  //     r3 MINOR 2: the SAME leg under a home directory whose path has a SPACE (M1 was inert there: `\S+` truncated the dir)
  const namedLeg = async (Kmod, tag, home = HOME6) => {
    clear6();
    const kk = mk6(Kmod, tag, new Set(), home);
    const bank = kk.createProfile({ label: 'Bank ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag, dir: bank.dir };
    try {
      await kk.start(bank.id, { why: 'test' });
      const rec = kk.browserOf(bank.id);
      r.recorded = rec.browser || null;
      r.chrome = (log6('launches.log')[0] || {}).chrome || null;
      r.chromeEnv = envKeysOf(r.chrome);
      r.dt0 = devtools(bank.dir);
      BORN.end(rec.pid, 'its daemon'); await waitGone(rec.pid);
      r.orphanAliveAfterKill = alive(r.chrome) && readLock(bank.dir) === r.chrome;
      logs6.length = 0;
      await kk.tick();
      r.state = kk.browserOf(bank.id).state;
      r.orphanGoneAfterTick = await waitGone(r.chrome, 2500);
      r.said = logs6.filter((l) => /orphan/i.test(l) && l.includes(String(r.chrome)));
      try { await kk.start(bank.id, { why: 'test again' }); r.restarted = kk.browserOf(bank.id).state; } catch (e) { r.restartErr = (e.code || '') + ' ' + e.message; }
      r.launches = log6('launches.log').length; r.refused = log6('refused.log').length; r.dt1 = devtools(bank.dir);
    } catch (e) { r.threw = String((e && (e.code || '')) + ' ' + (e && e.stack)); }
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const a6 = await namedLeg(K, 'real');
  ok(!a6.threw && gateOf(a6.recorded) && a6.recorded.pid === a6.chrome && gateOf(Number.isFinite(a6.recorded.starttime)) && gateOf(a6.recorded.dir) && verdictOf(a6.orphanAliveAfterKill), `⑥ M1: a named profile's start RECORDS its browser (the daemon's child ${a6.chrome} on the profile dir, pid + starttime) — and a SIGKILLed daemon leaves it alive, holding the lock`, a6);
  ok(gateOf(Array.isArray(a6.chromeEnv)) && a6.chromeEnv.length === 0, `⑥ r3: the fake's chrome runs with a SCRUBBED environment (no AGENT_BROWSER_* — the real 0.38.1 child's), so no leg below can pass on a namespace witness`, a6.chromeEnv);
  ok(a6.state === 'stopped' && gateOf(a6.orphanGoneAfterTick) && a6.said.length >= 1, `⑥ M1: the tick that sees the daemon gone records it stopped AND ends its own orphaned browser (pid ${a6.chrome}), said in the journal`, { state: a6.state, gone: a6.orphanGoneAfterTick, said: a6.said });
  ok(a6.restarted === 'ready' && a6.launches === 2 && a6.refused === 0 && gateOf(a6.dt1) && a6.dt1 !== a6.dt0, `⑥ M1: the next start launches on the profile dir with NO exit-21 refusal (${a6.launches} launches, ${a6.refused} refused) and a NEW DevToolsActivePort`, { restarted: a6.restarted, err: a6.restartErr, launches: a6.launches, refused: a6.refused });
  const s6 = await namedLeg(K, 'space', HOME6S);
  ok(!s6.threw && gateOf(/ /.test(s6.dir)) && gateOf(s6.recorded) && s6.recorded.pid === s6.chrome && s6.recorded.dir === s6.dir && gateOf(s6.orphanAliveAfterKill) && s6.state === 'stopped' && gateOf(s6.orphanGoneAfterTick) && s6.restarted === 'ready' && s6.refused === 0 && s6.launches === 2, `⑥ r3 MINOR 2: under a home directory WITH A SPACE (${JSON.stringify(s6.dir)}) the browser is recorded with its whole directory, its orphan ended by the tick and the relaunch runs (${s6.refused} exit-21 refusals, ${s6.launches} launches)`, s6);
  // (b) the SAME orphan with nothing recorded (a record written before the capture, or one an upgrade found). The release's lock
  //     check proved it by its folder (the directory this keeper minted) and its mark; 主开发 r10133 / r10136 (case (c) of the ten
  //     lines): neither proves a holder until the mark names the hub (U3) — the start is refused by name, the Chrome LEFT RUNNING and
  //     kept for the person's End on its row; the End ends exactly it, and the next start then launches
  const noRecLeg = async (Kmod, tag, kopts = {}) => {
    clear6();
    const kk = mk6(Kmod, tag, new Set(), HOME6, {}, kopts);
    const bank = kk.createProfile({ label: 'Pre ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag };
    try {
      await kk.start(bank.id, { why: 'test' });
      const rec = kk.browserOf(bank.id);
      r.chrome = (log6('launches.log')[0] || {}).chrome;
      delete kk._reg().browsers[bank.id].browser;               // no browser identity recorded
      BORN.end(rec.pid, 'its daemon'); await waitGone(rec.pid);
      rec.state = 'stopped';                                       // …and already recorded stopped
      logs6.length = 0;
      try { await kk.start(bank.id, { why: 'after an unrecorded orphan' }); r.restarted = kk.browserOf(bank.id).state; } catch (e) { r.restartErr = (e.code || '') + ' ' + e.message; r.refusal = { endable: e.endable === true, mine: e.mine === true }; }
      r.orphanGone = !alive(r.chrome); r.refused = log6('refused.log').length; r.launches = log6('launches.log').length;
      r.said = logs6.filter((l) => l.includes(String(r.chrome)));
      if (r.restartErr) {   // the person's press: the row offers «End it…», the End ends exactly that Chrome, then the profile starts
        const bv = (kk.list().browsers || {})[bank.id] || {}; r.kept = !!(bv.held && bv.held.endable);
        r.endAnswer = await kk.endHeld(bank.id).then((x) => (x && x.ended ? x.ended.map((y) => y.result).join() : String(x && x.code)), (e) => 'threw ' + e.message);
        r.goneAfterEnd = await waitGone(r.chrome, 2500);
        try { await kk.start(bank.id, { why: 'after the End' }); r.restartedAfterEnd = kk.browserOf(bank.id).state; } catch (e) { r.restartedAfterEnd = (e.code || '') + ' ' + e.message; }
      }
    } catch (e) { r.threw = String(e && e.stack); }
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const b6 = await noRecLeg(K, 'norec');
  ok(!b6.threw && /^profile_locked/.test(String(b6.restartErr || '')) && b6.orphanGone === false && !!b6.refusal && b6.refusal.endable === true && b6.refusal.mine === true && gateOf(b6.kept) && b6.endAnswer === 'ended' && gateOf(b6.goneAfterEnd) && verdictOf(b6.restartedAfterEnd === 'ready'),
    `⑥ r3 M1 under 主开发 r10136 (case (c)): with NO recorded identity and a SCRUBBED environment nothing proves the holder this hub's (its minted folder and its mark prove nothing until U3) — the start is refused by name (${String(b6.restartErr || '').split(' ')[0]}), the Chrome ${b6.chrome} LEFT RUNNING and kept: the row offers «End it…», the End ends exactly it (${b6.endAnswer}), and the profile then starts`, b6);
  { const realVN = B.profileLockVerdict; B.profileLockVerdict = (a) => realVN({ ...a, markProves: true }); let b6r = null; try { b6r = await noRecLeg(K, 'norec-markdoor'); } finally { B.profileLockVerdict = realVN; }
    ok(!!b6r && b6r.restarted === 'ready' && b6r.orphanGone === true, 'RED (the mark door: the launch mark read as the keeper\'s own) — the start ENDS the unrecorded Chrome by its mark and launches; the case (c) leg is red on it', b6r); }
  // (b2) r3 MAJOR 1, the verifier's F8: the daemon RELAUNCHED its chrome in place (the user closed the window; the next verb
  //      under the keeper's own pairs), then the daemon is SIGKILLed before anything judged it — the tick ends the
  //      relaunched chrome (the minted directory's lock), and the profile starts again (never profile_locked)
  const respawnLeg = async (Kmod, tag, { judge = null, kopts = {} } = {}) => {
    clear6();
    const kk = mk6(Kmod, tag, new Set(), HOME6, {}, kopts);
    const bank = kk.createProfile({ label: 'Relaunch ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag };
    try {
      await kk.start(bank.id, { why: 'test' });
      const rec = kk.browserOf(bank.id);
      r.c1 = (rec.browser || {}).pid; r.daemon = rec.pid;
      BORN.end(r.c1, 'its browser', 'SIGTERM'); await waitGone(r.c1);
      const v = await verb6({ AGENT_BROWSER_NAMESPACE: rec.ns, AGENT_BROWSER_SESSION: rec.ns, AGENT_BROWSER_PROFILE: bank.dir, AGENT_BROWSER_IDLE_TIMEOUT_MS: '0' });
      const rl = log6('relaunches.log').pop() || {};
      r.c2 = rl.chrome; r.sameDaemon = rl.daemon === r.daemon && alive(r.daemon); r.verbOk = v.ok; r.c2Env = envKeysOf(r.c2);
      r.dt2 = devtools(bank.dir);
      if (judge === 'tick') { r.cdpBefore = kk.browserOf(bank.id).cdpUrl; await kk.tick(); r.recordAfterJudge = (kk.browserOf(bank.id).browser || {}).pid || null; r.cdpAfterJudge = kk.browserOf(bank.id).cdpUrl; }
      BORN.end(r.daemon, 'its daemon'); await waitGone(r.daemon);
      r.c2AliveAfterKill = alive(r.c2);
      logs6.length = 0;
      await kk.tick();
      r.state = kk.browserOf(bank.id).state;
      r.c2GoneAfterTick = await waitGone(r.c2, 2500);
      r.said = logs6.filter((l) => l.includes(String(r.c2)));
      { const bv = (kk.list().browsers || {})[bank.id] || {}; r.keptAfterTick = !!(bv.held && bv.held.endable); }   // case (a): the row offers the End at once
      try { await kk.start(bank.id, { why: 'after the relaunched chrome' }); r.restarted = kk.browserOf(bank.id).state; } catch (e) { r.restartErr = (e.code || '') + ' ' + e.message; r.restartFacts = { endable: e.endable === true, mine: e.mine === true, pid: e.holderPid || null }; }
      r.refused = log6('refused.log').length; r.dt3 = devtools(bank.dir);
      if (r.restartErr && !r.c2GoneAfterTick) { r.endAnswer = await kk.endHeld(bank.id).then((x) => (x && x.ended ? x.ended.map((y) => y.result).join() : String(x && x.code)), (e) => 'threw ' + e.message); r.c2GoneAfterEnd = await waitGone(r.c2, 2500); }
    } catch (e) { r.threw = String(e && e.stack); }
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const f6 = await respawnLeg(K, 'relaunch');
  ok(!f6.threw && gateOf(f6.verbOk) && gateOf(f6.sameDaemon) && gateOf(f6.c2) && f6.c2 !== f6.c1 && gateOf(Array.isArray(f6.c2Env)) && f6.c2Env.length === 0 && verdictOf(f6.c2AliveAfterKill), `⑥ r3 M1 (the 0.38.1 shape): after its chrome ${f6.c1} died the next verb relaunched chrome ${f6.c2} IN THE SAME DAEMON ${f6.daemon} (scrubbed env), and a SIGKILL of that daemon leaves it alive`, f6);
  // 主开发 r10133 / r10136 (row B-456e U1, case (a) of the ten lines): a chrome relaunched in place after the last capture is NOT the recorded
  // process and carries no witness of its hub — the mark proves nothing until it names the hub (U3): the tick LEAVES it running, and the
  // profile's next start is refused by name and keeps it for the person's End on its row (the release ended it by the mark)
  ok(f6.state === 'stopped' && f6.c2GoneAfterTick === false && verdictOf(/profile_locked/.test(String(f6.restartErr || ''))), `⑥ r3 M1 under 主开发 r10136 (case (a)): the tick LEAVES the relaunched chrome ${f6.c2} (not the recorded one; the mark proves nothing until U3) and the next start is refused by name, the holder kept for the row's End (${f6.restartErr || 'started'})`, f6);
  ok(gateOf(f6.keptAfterTick) && !!f6.restartFacts && f6.restartFacts.endable === true && f6.restartFacts.mine === true && f6.endAnswer === 'ended' && verdictOf(f6.c2GoneAfterEnd), `⑥ case (a), WHAT THE PERSON SEES AND THE PRESS: right after the tick the row offers «End it…» (the reaper's folder pass KEPT the holder); the start's refusal carries endable + mine (the person's words: a VibeSpace browser this one cannot prove, End it from its row); the End ends exactly that chrome by its pid + start (${f6.endAnswer})`, { kept: f6.keptAfterTick, facts: f6.restartFacts, end: f6.endAnswer, gone: f6.c2GoneAfterEnd });
  let healKeptOf = null;   // row B-456e U3: the case (d) scene, reached again by the U3 legs below
  { const ksrcK = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8'); const MKp = mutantCopies('browser-ephemeral-u1-keep', REPO);
    const f6k = await respawnLeg(MKp.load('src/server/browser-keeper.js', editAnchor(ksrcK, '          keepHolder(rec.profileId, v, f.holder, d);\n', '          /* RED: the reaper keeps nothing */\n', "src/server/browser-keeper.js"), 'reaper-keeps-none'), 'relaunch-nokeep');
    ok(f6k.keptAfterTick === false && f6k.c2GoneAfterTick === false, 'RED (a reaper that reports and keeps nothing — the follow\'s gap) — the row offers no End until a start; the case (a) leg is red on it', { kept: f6k.keptAfterTick });
    // case (d): THE HEAL meets a marked holder that is not the recorded one (a leased profile whose chrome died; another chrome carrying
    // the profile's mark holds its folder) — the heal is refused by name, the holder left running and kept: the row offers the End at once
    const healKept = async (Kmod, tag, kopts = {}, withSwitch = false) => {
      clear6();
      const KEYD = 'bk-0000c30d';
      const kk = mk6(Kmod, tag, new Set([KEYD]), HOME6, {}, kopts);
      const bank = kk.createProfile({ label: 'Heal kept ' + tag }, { owner: { kind: 'instance', id: null } });
      const r = { tag }; let other = null, otherId = null;
      try {
        await kk.attach({ profileId: bank.id, browserKey: KEYD, sessionId: 'sess-d' });
        const rec = kk.browserOf(bank.id); r.daemon = rec.pid; r.c1 = (rec.browser || {}).pid;
        BORN.end(r.c1, 'its browser', 'SIGTERM'); await waitGone(r.c1);
        other = await human6(bank.dir, [B.keeperMarkArg(bank.id), ...(withSwitch && kk.hubSwitch() ? [B.hubMarkArg(kk.hubSwitch())] : [])]); r.other = other.pid; otherId = identityNow(other.pid);   // its identity, read while it is surely this process
        await kk.tick();
        const b = kk.browserOf(bank.id) || {}; r.closed = b.closed ? b.closed.code : null; r.closedFacts = b.closed ? { endable: b.closed.endable === true, mine: b.closed.mine === true } : null;
        const bv = (kk.list().browsers || {})[bank.id] || {}; r.kept = !!(bv.held && bv.held.endable);
        r.otherAlive = alive(other.pid); r.daemonAlive = alive(r.daemon);
        r.endAnswer = await kk.endHeld(bank.id).then((x) => (x && x.ended ? x.ended.map((y) => y.result).join() : String(x && x.code)), (e) => 'threw ' + e.message);
        r.otherGone = await waitGone(other.pid, 2500);
      } catch (e) { r.threw = String(e && e.stack); }
      try { if (otherId) endId(otherId, 'SIGKILL'); } catch { }   // ended by its identity (test-pid-identity's ratchet), never by the number
      try { await kk.stop(bank.id).catch(() => { }); } catch { }
      kk.shutdown(); BORN.legEnd('⑥ ' + tag);
      return r;
    };
    healKeptOf = healKept;
    const d6 = await healKept(K, 'heal-kept');
    ok(!d6.threw && d6.closed === 'profile_locked' && !!d6.closedFacts && d6.closedFacts.endable === true && d6.closedFacts.mine === true && gateOf(d6.otherAlive) && gateOf(d6.kept) && d6.endAnswer === 'ended' && verdictOf(d6.otherGone), `⑥ case (d) of 主开发 r10136: the heal meets a chrome carrying the profile's mark that is not the recorded one — refused by name (${d6.closed}, its words a VibeSpace browser this one cannot prove), the holder LEFT RUNNING and kept: the row offers «End it…» at once, and the End ends exactly it (${d6.endAnswer})`, d6);
    const d6r = await healKept(MKp.load('src/server/browser-keeper.js', editAnchor(ksrcK, '        const endable = keepHolder(p.id, v, f.holder, p.dir);\n', '        const endable = false;   /* RED: the heal keeps nothing */\n', "src/server/browser-keeper.js"), 'heal-keeps-none'), 'heal-kept-red');
    ok(d6r.kept === false && d6r.otherGone === false, 'RED (a heal that refuses and keeps nothing) — the row offers no End; the case (d) leg is red on it', { kept: d6r.kept, end: d6r.endAnswer });
    for (const r of copiesCensus(MKp.files, MKp.dir, REPO, { minCopies: 2, label: '⑥ r10136 keep ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail)); }
  { const realVF = B.profileLockVerdict; B.profileLockVerdict = (a) => realVF({ ...a, markProves: true }); let f6r = null; try { f6r = await respawnLeg(K, 'relaunch-markdoor'); } finally { B.profileLockVerdict = realVF; }
    ok(!!f6r && f6r.c2GoneAfterTick === true, `RED (the mark door: the launch mark read as the keeper's own) — the tick ENDS the relaunched chrome; the case (a) leg is red on it`, f6r); }
  const g6 = await respawnLeg(K, 'recapture', { judge: 'tick' });
  ok(!g6.threw && g6.recordAfterJudge === g6.c2 && gateOf(g6.c2GoneAfterTick) && g6.restarted === 'ready' && verdictOf(g6.said.some((l) => /recorded|re-captured/.test(l))), `⑥ r3 M1 (a): a tick while the daemon is provably ours RE-CAPTURES the relaunched chrome (record ${g6.c1} → ${g6.recordAfterJudge}), so its end after the daemon's SIGKILL is by recorded identity`, g6);
  ok(gateOf(String(g6.cdpBefore || '').endsWith('-' + g6.c1)) && verdictOf(String(g6.cdpAfterJudge || '').endsWith('-' + g6.c2)), `⑥ r3 M1 (a): …and the profile's CDP url follows the relaunched chrome (re-asked under the keeper's own session: ${String(g6.cdpBefore).split('/').pop()} → ${String(g6.cdpAfterJudge).split('/').pop()}) — a lease never dials the dead one`, g6);
  // (c) a holder the keeper CANNOT prove its own (a human's Chrome on a directory VibeSpace never minted — an ADOPTED
  //     one) — refused `profile_locked` BY NAME, naming the pid and saying it may be the user's; never signalled
  {
    const kk = mk6(K, 'foreign', new Set());
    const own = path.join(R6, 'my chrome profile'); fs.mkdirSync(own, { recursive: true });
    const adopted = kk.adoptDirectory({ label: 'Human', dir: own, owner: { kind: 'instance', id: null } });
    const bank = adopted.profile;
    const human = spawn(process.execPath, ['-e', CHROME_SRC, '--', '--user-data-dir=' + bank.dir, '--headless=new'], { stdio: 'ignore', env: { PATH: PATH6, HOME: HOME6, FAKE_MARK: ST6 } });
    BORN.add(human.pid, 'a chrome started by hand', '⑥ foreign');
    for (let i = 0; i < 100 && readLock(bank.dir) !== human.pid; i++) await sleep(20);
    let err = null; try { await kk.start(bank.id, { why: 'test' }); } catch (e) { err = e; }
    ok(gateOf(err) && err.code === 'profile_locked' && gateOf(err.message.includes(String(human.pid))) && gateOf(/may be the user's|it may be theirs/.test(err.message)) && !/exit code: 21/.test(err.message) && gateOf(alive(human.pid)) && log6('refused.log').filter((x) => x.dir === bank.dir).length === 0, `⑥ M1: a lock held on a directory VibeSpace never minted (an adopted one: a human's Chrome) is refused \`profile_locked\` naming pid ${human.pid} and saying it may be the user's — never signalled, never the raw exit 21, nothing launched`, err ? err.code + ' ' + err.message : 'no refusal');
    // r3: on a MINTED directory a holder whose parent is a LIVE browser daemon is refused too — by what holds it, never "the user's"
    const bank2 = kk.createProfile({ label: 'Held' }, { owner: { kind: 'instance', id: null } });
    const held = await verb6({ AGENT_BROWSER_NAMESPACE: 'vs-other', AGENT_BROWSER_SESSION: 'vs-other', AGENT_BROWSER_PROFILE: bank2.dir });
    const heldBy = readLock(bank2.dir);
    let err2 = null; try { await kk.start(bank2.id, { why: 'test' }); } catch (e) { err2 = e; }
    ok(gateOf(held.ok) && gateOf(heldBy) && gateOf(err2) && err2.code === 'profile_locked' && gateOf(err2.message.includes(String(heldBy))) && gateOf(/live browser daemon/.test(err2.message)) && !/may be the user's|it may be theirs/.test(err2.message) && verdictOf(alive(heldBy)), `⑥ r3: a minted directory held by a Chrome whose LIVE daemon parents it (pid ${heldBy}) is refused profile_locked naming what holds it — "may be the user's" is said ONLY for a directory VibeSpace never minted`, err2 ? err2.message : 'no refusal');
    try { human.kill('SIGKILL'); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ foreign');
  }
  // (c2) VERIFY r4 MAJOR 2 — a Chrome THE HUMAN opened on the directory the keeper MINTED (~/.agent-browser/vs-<id>) was
  //      ended on three paths (r3's rule: "the directory is minted" alone). Ownership is proven by the keeper's LAUNCH MARK
  //      on the process's command line (the config every keeper launch runs with carries `--vibespace-keeper=<id>`), never by
  //      the directory: A — the profile stopped, the human opens it, the agent's next start is REFUSED by name and the
  //      human's chrome lives; closed by hand ⇒ the start runs. B — the daemon alive, its chrome gone, the human opens the
  //      dir: the leased tick does not race it (no relaunch), an attach is refused naming it; the daemon SIGKILLed ⇒ the
  //      tick records it stopped and REPORTS the holder, alive. C — the same, then stop(idle): alive.
  const mintedHumanLeg = async (Kmod, tag) => {
    clear6();
    const KEYM = 'bk-0000c201';
    const kk = mk6(Kmod, tag, new Set([KEYM]));
    const bank = kk.createProfile({ label: 'Minted ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag, minted: bank.dir === path.join(HOME6, '.agent-browser', 'vs-' + bank.id) };
    const humans = [];
    try {
      await kk.start(bank.id, { why: 'own launch' });
      const own = (kk.browserOf(bank.id).browser || {}).pid;
      r.ownArgv = argvOf6(own).filter((a) => a.startsWith('--'));
      r.ownMarked = r.ownArgv.includes(B.keeperMarkArg(bank.id)) && r.ownArgv.includes('--remote-debugging-port=0');
      await kk.stop(bank.id);
      // A
      const hA = await human6(bank.dir); humans.push(hA);
      const l0 = log6('launches.log').length;
      logs6.length = 0;
      try { await kk.start(bank.id, { why: 'the agent\'s next verb' }); r.startedA = true; } catch (e) { r.errA = (e.code || '') + ' ' + e.message; }
      await sleep(150);
      r.humanAliveA = alive(hA.pid); r.launchedA = log6('launches.log').length - l0; r.humanPidA = hA.pid;
      try { hA.kill('SIGKILL'); } catch { } await waitGone(hA.pid);
      try { await kk.start(bank.id, { why: 'after the human closed it' }); r.afterClose = kk.browserOf(bank.id).state; } catch (e) { r.afterCloseErr = (e.code || '') + ' ' + e.message; }
      // B
      await kk.attach({ profileId: bank.id, browserKey: KEYM, sessionId: 'sess-m' });
      const recB = kk.browserOf(bank.id); const cB = (recB.browser || {}).pid;
      BORN.end(cB, 'its browser (B)', 'SIGTERM'); await waitGone(cB);
      const hB = await human6(bank.dir); humans.push(hB);
      const rl0 = log6('relaunches.log').length;
      await kk.tick();
      r.relaunchedB = log6('relaunches.log').length - rl0; r.humanAliveB1 = alive(hB.pid);
      try { await kk.attach({ profileId: bank.id, browserKey: KEYM, sessionId: 'sess-m' }); r.attachB = 'ok'; } catch (e) { r.attachB = (e.code || '') + ' ' + e.message; }
      BORN.end(recB.pid, 'its daemon (B)'); await waitGone(recB.pid);
      logs6.length = 0;
      await kk.tick(); await sleep(150);
      r.stateB = kk.browserOf(bank.id).state; r.humanAliveB2 = alive(hB.pid); r.saidB = logs6.filter((l) => l.includes(String(hB.pid)));
      try { hB.kill('SIGKILL'); } catch { } await waitGone(hB.pid);
      // C
      await kk.start(bank.id, { why: 'c' });
      const recC = kk.browserOf(bank.id); const cC = (recC.browser || {}).pid;
      BORN.end(cC, 'its browser (C)', 'SIGTERM'); await waitGone(cC);
      const hC = await human6(bank.dir); humans.push(hC);
      await kk.stop(bank.id, { why: 'idle' }); await sleep(150);
      r.stateC = kk.browserOf(bank.id).state; r.humanAliveC = alive(hC.pid);
    } catch (e) { r.threw = String(e && e.stack); }
    for (const h of humans) { try { h.kill('SIGKILL'); } catch { } }
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const m6 = await mintedHumanLeg(K, 'major2');
  ok(!m6.threw && gateOf(m6.minted) && verdictOf(m6.ownMarked), `⑥ r4 MAJOR 2: the keeper's OWN launch on the minted directory carries its launch mark (${B.keeperMarkArg('<id>')}) beside the CLI's --remote-debugging-port=0 — the config's args reach the chrome, as on the real 0.38.1`, m6.ownArgv);
  ok(!m6.startedA && gateOf(/^profile_locked /.test(m6.errA || '')) && gateOf(m6.errA.includes(String(m6.humanPidA))) && gateOf(/may be your own browser — close it first/.test(m6.errA)) && gateOf(m6.humanAliveA) && m6.launchedA === 0, `⑥ r4 MAJOR 2 (A): the profile stopped, a chrome the HUMAN opened on the MINTED directory (no mark) — the agent's next start is refused profile_locked naming pid ${m6.humanPidA} ("it may be your own browser — close it first"), nothing launched, the human's chrome ALIVE`, m6);
  ok(m6.afterClose === 'ready', `⑥ r4 MAJOR 2 (A): …closed by hand ⇒ the start runs (${m6.afterClose || m6.afterCloseErr})`, m6);
  ok(m6.relaunchedB === 0 && gateOf(m6.humanAliveB1) && gateOf(/^profile_locked /.test(m6.attachB || '')) && verdictOf(/may be your own browser/.test(m6.attachB)), `⑥ r4 MAJOR 2 (B): its chrome gone and the human's now on the directory — the leased tick does NOT relaunch over it (${m6.relaunchedB} relaunches) and an attach is refused by name (${String(m6.attachB).slice(0, 90)})`, m6);
  ok(m6.stateB === 'stopped' && gateOf(m6.humanAliveB2) && verdictOf(m6.saidB.some((l) => /left running/.test(l))), `⑥ r4 MAJOR 2 (B): the daemon SIGKILLed — the tick records it stopped and REPORTS the holder (left running, said once), never signals it`, m6);
  ok(m6.stateC === 'stopped' && verdictOf(m6.humanAliveC), `⑥ r4 MAJOR 2 (C): stop(idle) with the human's chrome on the directory — stopped, the human's chrome ALIVE`, m6);
  // (c3) the PRE-MARK fallback (the upgrade window): a chrome the browser CLI launched before the mark existed (its
  //      --remote-debugging-port=0, no mark) orphaned on a minted directory was the keeper's own — ended, the start ran.
  //      主开发 r9826 law 4 / r9829 (row B-456e U1): a bare mark, and so this fallback, is the keeper's own ONLY beside a recorded
  //      identity THIS hub proved — the minted directory is the user's (every hub of the user shares it, a copied hub has every
  //      id): with no record of this hub, the chrome is refused by name and LEFT RUNNING. A chrome carrying ANOTHER record's
  //      mark is VibeSpace's but not this record's — refused, never "the user's"
  {
    clear6();
    const kk = mk6(K, 'premark', new Set());
    const bank = kk.createProfile({ label: 'Premark' }, { owner: { kind: 'instance', id: null } });
    const pre = await human6(bank.dir, ['--remote-debugging-port=0']);
    let e1 = null; try { await kk.start(bank.id, { why: 'after a pre-mark orphan' }); } catch (e) { e1 = e; }
    const preGone = await waitGone(pre.pid, 1500);
    ok(gateOf(e1) && e1.code === 'profile_locked' && gateOf(e1.message.includes(String(pre.pid))) && !preGone && verdictOf(alive(pre.pid)), `⑥ r4 MAJOR 2 under U1's law 4 (主开发 r9829): a PRE-MARK launch (the CLI's --remote-debugging-port=0, no mark) on the minted directory with NO record this hub proved is refused by name (its pid named) and LEFT RUNNING — pid ${pre.pid}`, e1 ? e1.message : 'no refusal');
    // 主开发 r10002 (1) / r10005: THE PERSON's WAY ON, in the same scene — the row's held view offers the kept holder's End (no number in
    // any view); an End whose number's START CHANGED ends nothing (said by name); the start refused again keeps it again; the End ends
    // exactly that process (its number and start read again) and the start then runs
    const hv = ((kk.list().browsers || {})[bank.id] || {}).held;
    ok(gateOf(hv) && hv.whose === 'program' && hv.endable === true && !Object.keys(hv).some((k) => /pid/i.test(k)) && verdictOf(/End it from its row/.test(e1 ? e1.message : '')), `⑥ r10002: the refused holder is KEPT — its row's held view offers the End (whose: another program, it carries no mark; no process number in the view) and the refusal says what to do there`, { hv, msg: e1 && e1.message });
    const kept1 = kk._lockKept().get(bank.id); if (kept1) kept1.start = Number(kept1.start) + 1;   // the number's start CHANGED (a new process at that number)
    const endChanged = await kk.endHeld(bank.id);
    ok(gateOf(endChanged && endChanged.ok) && !!kept1 && endChanged.ended[0].result === 'unproven' && /its start changed/.test(String(endChanged.said)) && verdictOf(alive(pre.pid)), `⑥ r10002: an End whose number's start changed ends NOTHING — said by name, the process still running`, endChanged);
    let e1b = null; try { await kk.start(bank.id, { why: 'again, after an End that ended nothing' }); } catch (e) { e1b = e; }
    const endRight = await kk.endHeld(bank.id);
    const preEnded = await waitGone(pre.pid, 2500);
    let e1c = null; try { await kk.start(bank.id, { why: 'after the person\'s End' }); } catch (e) { e1c = e; }
    ok(gateOf(e1b && e1b.code === 'profile_locked') && gateOf(endRight && endRight.ok) && endRight.ended[0].result === 'ended' && gateOf(preEnded) && !e1c && verdictOf(kk.browserOf(bank.id).state === 'ready'), `⑥ r10002: THE PERSON's WAY ON — the start refused again keeps the holder again; the row's End ends exactly that process and the start then runs`, { e1b: e1b && e1b.code, endRight, preEnded, e1c: e1c && e1c.message });
    try { pre.kill('SIGKILL'); } catch { } await waitGone(pre.pid);   // one chrome a directory: the next part's chrome must not hand off to this one
    await kk.stop(bank.id).catch(() => { });
    const other = await human6(bank.dir, ['--remote-debugging-port=0', B.keeperMarkArg('bp-0ther0ne')]);
    let e2 = null; try { await kk.start(bank.id, { why: 'another record\'s chrome' }); } catch (e) { e2 = e; }
    ok(gateOf(e2) && e2.code === 'profile_locked' && gateOf(e2.message.includes(String(other.pid))) && gateOf(/another VibeSpace browser/.test(e2.message)) && !/may be your own/.test(e2.message) && verdictOf(alive(other.pid)), `⑥ r4 MAJOR 2: a chrome carrying ANOTHER record's mark is refused naming it ("another VibeSpace browser") — never ended, never called the user's`, e2 ? e2.message : 'no refusal');
    try { pre.kill('SIGKILL'); other.kill('SIGKILL'); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ premark');
  }
  /** a verdict WRAPPED to re-add the pre-mark shape as the keeper's own (the form before 主开发 r10136) — the reds' and the controls' door */
  const shapeDoor = (realV) => (a) => { const v = realV(a); const h = a && a.holder; return v.kind === 'foreign' && a.minted && h && h.cmdline && !h.parentIsDaemon && !B.keeperMarksOf(h.cmdline).length && B.launchedByCli(h.cmdline) ? { ...v, kind: 'own-orphan', why: 'RED: the pre-mark shape read as ours' } : v; };
  // ITS RED: the release's lock door — the pre-mark shape read as the keeper's own (the verdict wrapped: the keeper asks it through its one door)
  {
    clear6();
    const realVR = B.profileLockVerdict; B.profileLockVerdict = shapeDoor(realVR);
    try {
      const kr = mk6(K, 'premark-red', new Set());
      const bankR = kr.createProfile({ label: 'Premark red' }, { owner: { kind: 'instance', id: null } });
      const preR = await human6(bankR.dir, ['--remote-debugging-port=0']);
      let eR = null; try { await kr.start(bankR.id, { why: 'after a pre-mark orphan (the release door)' }); } catch (e) { eR = e; }
      const goneR = await waitGone(preR.pid, 2500);
      ok(!eR && goneR, `RED (the release's lock door: the pre-mark shape read as ours) — the pre-mark chrome with no record of this hub is ENDED as the keeper's own; the leg above is red on it (pid ${preR.pid})`, eR ? eR.message : 'ended');
      try { preR.kill('SIGKILL'); } catch { }
      try { await kr.stop(bankR.id).catch(() => { }); } catch { }
      kr.shutdown(); BORN.legEnd('⑥ premark-red');
    } finally { B.profileLockVerdict = realVR; }
  }
  // ITS RED (主开发 r10005): an End by the number ALONE — a keeper copy whose End takes the number's CURRENT start ends a process the person
  // never saw; the start-changed leg above is red on it
  {
    const ksrcEnd = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    const kmutEnd = editAnchor(ksrcEnd, "await endProcess(k.pid, k.start, { termMs: 5000, site: 'the person\\'s End of a folder\\'s holder' })", "await endProcess(k.pid, F.procStart(k.pid), { termMs: 5000, site: 'the person\\'s End of a folder\\'s holder' })   /* RED: by number alone */", "src/server/browser-keeper.js");
    if (kmutEnd !== ksrcEnd) {
      clear6();
      const MUe = mutantCopies('browser-ephemeral-u1-end', REPO);
      const KE = MUe.load('src/server/browser-keeper.js', kmutEnd, 'end-by-number');
      const ke = mk6(KE, 'premark-end-red', new Set());
      const bankE = ke.createProfile({ label: 'Premark end red' }, { owner: { kind: 'instance', id: null } });
      const preE = await human6(bankE.dir, ['--remote-debugging-port=0']);
      try { await ke.start(bankE.id, { why: 'a pre-mark holder (the End red)' }); } catch { /* refused: the holder kept */ }
      const kE = ke._lockKept().get(bankE.id); if (kE) kE.start = Number(kE.start) + 1;
      const rE = await ke.endHeld(bankE.id).catch((e) => ({ threw: String(e) }));
      const goneE = await waitGone(preE.pid, 2500);
      ok(!!kE && goneE, `RED (an End by the number alone): the process whose start no longer matches is ENDED — the start-changed leg above is red on it (pid ${preE.pid})`, rE);
      try { preE.kill('SIGKILL'); } catch { }
      try { await ke.stop(bankE.id).catch(() => { }); } catch { }
      ke.shutdown(); BORN.legEnd('⑥ premark-end-red');
      for (const r of copiesCensus(MUe.files, MUe.dir, REPO, { minCopies: 1, label: '⑥ r10002 End ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
    }
  }
  // (h) VERIFY r4 MAJOR 1 — after a named profile's chrome dies (the user closing a headed window, a crash) the daemon LIVES
  //     with no browser; agents run under their LEASE's session over AGENT_BROWSER_CDP (a CDP client cannot launch), so
  //     nothing relaunched it: `ready` on a dead port for the rest of the conversation. The keeper HEALS where the absence is
  //     seen — its own `get cdp-url` relaunches the chrome in THAT daemon — at the tick (while leased), a start / an attach,
  //     a view's port; the lease's next /resolve carries the NEW url. An UNLEASED profile is not relaunched by the tick (no
  //     window reappears for nobody) — its next start heals it.
  const healLeg = async (Kmod, tag, { via = 'tick' } = {}) => {
    clear6();
    const KEYH = { tick: 'bk-0000c301', attach: 'bk-0000c302', view: 'bk-0000c303', unleased: 'bk-0000c304' }[via] || 'bk-0000c309';
    const kk = mk6(Kmod, tag, new Set([KEYH]));
    const bank = kk.createProfile({ label: 'Heal ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag, via };
    try {
      let a1 = null;
      if (via === 'unleased') await kk.start(bank.id, { why: 'no lease' });
      else a1 = await kk.attach({ profileId: bank.id, browserKey: KEYH, sessionId: 'sess-h' });
      const rec = kk.browserOf(bank.id);
      r.daemon = rec.pid; r.c1 = (rec.browser || {}).pid; r.cdp1 = a1 ? cdpOf6(a1.env) : rec.cdpUrl; r.dt1 = devtools(bank.dir);
      BORN.end(r.c1, 'its browser', 'SIGTERM'); await waitGone(r.c1);
      logs6.length = 0;
      if (via === 'tick' || via === 'unleased') await kk.tick();
      else if (via === 'attach') r.a2 = await kk.attach({ profileId: bank.id, browserKey: KEYH, sessionId: 'sess-h' });
      else r.view = await kk.streamPortFor(S.streamTargetFor({ browserKey: KEYH, set: kk.setFor(KEYH), profiles: kk.list().profiles }));
      r.afterJudge = chromesOn6(bank.dir);
      if (via === 'unleased') { r.startNext = await kk.start(bank.id, { why: 'the next verb' }).then(() => 'ok', (e) => e.message); r.afterStart = chromesOn6(bank.dir); }
      const now6 = chromesOn6(bank.dir);
      r.c2 = now6[0] || null; r.count = now6.length; r.ppid = r.c2 ? ppidOf6(r.c2) : null;
      r.sameDaemon = kk.browserOf(bank.id).pid === r.daemon && alive(r.daemon);
      r.recorded = (kk.browserOf(bank.id).browser || {}).pid || null;
      r.cdpRec = kk.browserOf(bank.id).cdpUrl; r.dt2 = devtools(bank.dir);
      r.c2Marked = r.c2 ? argvOf6(r.c2).includes(B.keeperMarkArg(bank.id)) : false;
      if (via !== 'unleased') { const a3 = await kk.attach({ profileId: bank.id, browserKey: KEYH, sessionId: 'sess-h' }); r.cdp3 = cdpOf6(a3.env); }
      r.said = logs6.filter((l) => /started again/.test(l));
      r.state = kk.browserOf(bank.id).state;
    } catch (e) { r.threw = String((e && (e.code || '')) + ' ' + (e && e.stack)); }
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const healed = {};
  for (const via of ['tick', 'attach', 'view']) {
    const h = healed[via] = await healLeg(K, 'heal-' + via, { via });
    ok(!h.threw && h.state === 'ready' && h.count === 1 && gateOf(h.c2) && h.c2 !== h.c1 && h.ppid === h.daemon && gateOf(h.sameDaemon) && h.recorded === h.c2 && gateOf(h.c2Marked) && gateOf(h.dt2) && h.dt2 !== h.dt1 && gateOf(String(h.cdpRec || '').endsWith('-' + h.c2)) && gateOf(String(h.cdp3 || '').endsWith('-' + h.c2)) && h.said.length >= 1 && (via !== 'view' || (gateOf(h.view) && verdictOf(h.view.ok))), `⑥ r4 MAJOR 1 via ${via === 'tick' ? 'the tick (leased)' : via === 'attach' ? 'an attach alone' : 'a view\'s port'}: its chrome ${h.c1} SIGTERMed, the daemon ${h.daemon} alive — the keeper heals: ONE chrome ${h.c2} (ppid = the daemon, marked), a NEW DevToolsActivePort, the record + the lease's next /resolve carry the NEW url`, h);
  }
  const hu = await healLeg(K, 'heal-unleased', { via: 'unleased' });
  ok(!hu.threw && hu.afterJudge.length === 0 && hu.startNext === 'ok' && hu.count === 1 && hu.ppid === hu.daemon && hu.recorded === hu.c2, `⑥ r4 MAJOR 1: an UNLEASED profile is NOT relaunched by the tick (${hu.afterJudge.length} chromes after it — no window reappears for nobody); its next start heals it (one chrome ${hu.c2} under daemon ${hu.daemon})`, hu);
  // (k) VERIFY r5 MAJOR 1 — THE HEAL IS EVIDENCE-BOUND AND BUDGETED. r4's heal remembered nothing but the failed-heal gate
  //     (`rec.closed`) and cleared its evidence after every answer: (a) a chrome that dies ~1 s after every relaunch was
  //     relaunched on EVERY tick, forever (the verifier: 12/12 real ticks, ≈600 CPU-s/h, `ready`, no notice); (b) a chrome
  //     that died before the recapture left `ready` + no browser + no verdict — nothing healed it again and an attach handed
  //     out the dead url (the r4 dead lease, reached through the fix), the same at a START. Now a PERSISTED ledger per record:
  //     HEAL_BUDGET relaunches in HEAL_WINDOW_MS ⇒ `browser_unstable` + ONE For-you notice (origin browser); no identified
  //     browser after a heal / a start ⇒ `browser_closed` by name, retried through the 30 s gate (a verb at once).
  const inbox6 = () => { const items = []; return { items, store: { add: (key, item) => { items.push({ key, ...item }); return { id: 'ut-' + items.length, ...item }; } } }; };
  const cdpN = () => log6('cdp.log').length;
  const relaunchN = () => log6('relaunches.log').filter((x) => x.by === 'get cdp-url' && x.chrome).length;
  const recOf6 = (kk, id) => { const x = kk.browserOf(id) || {}; return { state: x.state, browser: x.browser ? x.browser.pid : null, closed: x.closed ? x.closed.code : null, lost: !!x.browserLost, text: x.closed ? x.closed.error : '' }; };
  const stormLeg = async (Kmod, tag) => {
    clear6();
    const KEYS = tag === 'storm' ? 'bk-0000c501' : 'bk-0000c502';
    const ib = inbox6();
    const kk = mk6(Kmod, tag, new Set([KEYS]), HOME6, { FAKE_CHROME_TTL: '1200' }, { userTodos: ib.store });
    const bank = kk.createProfile({ label: 'Storm ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag, label: 'Storm ' + tag, perTick: [] };
    try {
      await kk.attach({ profileId: bank.id, browserKey: KEYS, sessionId: 'sess-s' });
      r.c1 = (kk.browserOf(bank.id).browser || {}).pid || null;
      logs6.length = 0;
      for (let i = 0; i < 6; i++) { await sleep(1400); await kk.tick(); const x = recOf6(kk, bank.id); r.perTick.push(`${relaunchN()}:${x.closed || '-'}`); }
      r.relaunches = relaunchN(); r.cdp = cdpN();
      Object.assign(r, { rec: recOf6(kk, bank.id) });
      r.ledger = kk.browserOf(bank.id).heals || null;
      r.journal = logs6.length;
      r.notices = ib.items.map((x) => ({ key: x.key, origin: x.origin, kind: x.kind, text: x.text, detail: x.detail }));
      try { await kk.attach({ profileId: bank.id, browserKey: KEYS, sessionId: 'sess-s' }); r.attach = 'ok'; } catch (e) { r.attach = (e.code || '') + ' ' + e.message; }
      await kk.tick();
      r.relaunchesAfter = relaunchN(); r.noticesAfter = ib.items.length;
      // a Stop from the panel ends the record — the next start begins with a NEW ledger
      await kk.stop(bank.id, { why: 'user' });
      await kk.attach({ profileId: bank.id, browserKey: KEYS, sessionId: 'sess-s' });
      const y = kk.browserOf(bank.id);
      r.afterStop = { state: y.state, closed: y.closed ? y.closed.code : null, attempts: y.heals && Array.isArray(y.heals.attempts) ? y.heals.attempts.length : 0, browser: !!y.browser };
    } catch (e) { r.threw = String((e && (e.code || '')) + ' ' + (e && e.stack)); }
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const k1 = await stormLeg(K, 'storm');
  ok(!k1.threw && k1.relaunches === B.HEAL_BUDGET && gateOf(k1.rec) && k1.rec.closed === 'browser_unstable' && k1.rec.state === 'ready' && !k1.rec.browser && gateOf(k1.ledger) && gateOf(Array.isArray(k1.ledger.attempts)) && k1.ledger.attempts.length === B.HEAL_BUDGET && k1.ledger.lastOutcome === 'unstable', `⑥ r5 MAJOR 1 (a) THE STORM: a chrome that dies 1.2 s after every relaunch, six leased ticks — ${k1.relaunches} relaunches (the budget, ${B.HEAL_BUDGET} in ${B.HEAL_WINDOW_MS / 60000} min), then \`${k1.rec && k1.rec.closed}\`, the ledger persisted on the record (${k1.perTick.join(' ')})`, k1);
  ok(!k1.threw && k1.notices.length === 1 && k1.notices[0].key === 'browser' && k1.notices[0].origin === 'browser' && k1.notices[0].kind === 'notice' && gateOf(k1.notices[0].text.includes(k1.label)) && gateOf(k1.notices[0].text.includes(String(B.HEAL_BUDGET))) && verdictOf(/Stop/.test(k1.notices[0].detail || '')), `⑥ r5 MAJOR 1 (a): ONE For-you notice (origin browser) naming the profile and the count — "${k1.notices[0] ? k1.notices[0].text : ''}"`, k1.notices);
  ok(!k1.threw && gateOf(/^browser_unstable /.test(k1.attach || '')) && gateOf(/Browser panel/.test(k1.attach)) && k1.relaunchesAfter === k1.relaunches && k1.noticesAfter === 1 && k1.journal <= 12 + 3 /* lane profile-lock-roll: one tab-loss line per in-place relaunch, bounded by the heal budget (3) */, `⑥ r5 MAJOR 1 (a): an attach while unstable is refused by name (${String(k1.attach).slice(0, 90)}…), the next tick relaunches nothing and files no second notice; ${k1.journal} journal lines over the whole storm (never a line per tick forever)`, k1);
  ok(!k1.threw && gateOf(k1.afterStop) && k1.afterStop.state === 'ready' && !k1.afterStop.closed && k1.afterStop.attempts === 0 && verdictOf(k1.afterStop.browser), '⑥ r5 MAJOR 1 (a): a Stop from the panel ends the record — the next start runs with a NEW ledger (0 attempts, no verdict)', k1.afterStop);
  // B-47f9 (lane browser-reliability): THE SLOW CLOSER — a chrome that dies after every relaunch, its closures 4 min apart on
  // the keeper's clock, 14 leased ticks: the 10-min window never holds 3 (r6's LOW 2: restarted for good, nobody told); the
  // day tier stops it at HEAL_DAY_BUDGET relaunches with ONE notice naming the day.
  // B-b297 (lane ephemeral-base-red): the hand's ticks are the ONLY ticks — the attach starts the keeper's own 5 s timer; its
  // tick saw the 5th chrome dead 29 ms BEFORE the hand moved the clock and judged at that relaunch's instant (t-8, t-4, t in
  // 10 min ⇒ `browser_unstable` after 5 — red on master alone, int238–int241); `tickMs: 3600e3` as every injected-clock leg
  // here. Each hand tick waits for the death of the chrome the last relaunch produced (reaped: /proc/<pid> gone) — evidence,
  // never a sleep that must outlast FAKE_CHROME_TTL
  const slowLeg = async (Kmod, tag) => {
    clear6();
    const KEYS = tag === 'slow' ? 'bk-0000c503' : 'bk-0000c504';
    const ib = inbox6();
    let clock = Date.now();
    const kk = mk6(Kmod, tag, new Set([KEYS]), HOME6, { FAKE_CHROME_TTL: '2000' }, { userTodos: ib.store, now: () => clock, tickMs: 3600e3 });
    const reaped = async (pid, ms = 15000) => { const t0 = Date.now(); while (fs.existsSync('/proc/' + pid) && Date.now() - t0 < ms) await sleep(20); return !fs.existsSync('/proc/' + pid); };
    const bank = kk.createProfile({ label: 'Slow ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag, label: 'Slow ' + tag, perTick: [] };
    try {
      await kk.attach({ profileId: bank.id, browserKey: KEYS, sessionId: 'sess-w' });
      logs6.length = 0;
      for (let i = 0; i < 14; i++) {
        const was = recOf6(kk, bank.id).browser;
        if (was && !(await reaped(was))) throw Object.assign(new Error(`tick ${i + 1}: chrome ${was} still runs 15 s after its relaunch (FAKE_CHROME_TTL 2000)`), { code: 'chrome_alive' });
        clock += 4 * 60000; await kk.tick(); const x = recOf6(kk, bank.id); r.perTick.push(`${relaunchN()}:${x.closed || '-'}`);
      }
      r.relaunches = relaunchN(); r.rec = recOf6(kk, bank.id);
      r.ledger = kk.browserOf(bank.id).heals || null;
      r.notices = ib.items.map((x) => ({ text: x.text, detail: x.detail }));
      // verify r1 LOW: the journal's counts — each relaunch line per tier, the unstable line naming the day
      r.restarts = logs6.map((l) => /\(restart (\d+) of (\d+) in ([^,)]+)(?:, (\d+) of (\d+) in ([^)]+))?\)/.exec(l)).filter(Boolean).map((m) => m.slice(1).filter(Boolean).join('/'));
      r.unstableLine = (logs6.find((l) => /NOT started again \(browser_unstable\)/.test(l)) || '').replace(/^.*(after \d+ restarts in [^—]+).*$/, '$1').trim();
    } catch (e) { r.threw = String((e && (e.code || '')) + ' ' + (e && e.stack)); }
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const k1s = await slowLeg(K, 'slow');
  const tiersOk = (x) => x.restarts.length === B.HEAL_DAY_BUDGET && x.restarts.every((w) => { const [n, b] = w.split('/'); return Number(n) <= Number(b); }) && x.restarts[x.restarts.length - 1].endsWith('10/10/24 h') && x.unstableLine === 'after 10 restarts in 24 h';
  ok(!k1s.threw && verdictOf(tiersOk(k1s)), `⑥ B-47f9 verify r1: the journal counts each tier (${k1s.restarts && k1s.restarts.slice(-2).join(' · ')}; "${k1s.unstableLine}") — never "restart 9 of 3 in 10 min" or "10 restarts in 1440 min"`, JSON.stringify({ restarts: k1s.restarts, unstableLine: k1s.unstableLine }));
  ok(!k1s.threw && k1s.relaunches === B.HEAL_DAY_BUDGET && gateOf(k1s.rec) && k1s.rec.closed === 'browser_unstable' && gateOf(/10 times in 24 h/.test(k1s.rec.text)) && gateOf(k1s.ledger) && k1s.ledger.attempts.length === B.HEAL_DAY_BUDGET && k1s.notices.length === 1 && gateOf(/10 restarts in 24 h/.test(k1s.notices[0].text)) && verdictOf(k1s.notices[0].text.includes(k1s.label)), `⑥ B-47f9 THE SLOW CLOSER: closures 4 min apart, 14 leased ticks — ${k1s.relaunches} relaunches (the day tier, ${B.HEAL_DAY_BUDGET}), then \`${k1s.rec && k1s.rec.closed}\` and ONE notice "${k1s.notices && k1s.notices[0] ? k1s.notices[0].text : ''}" (per tick ${(k1s.perTick || []).join(' ')}; ledger ${JSON.stringify(k1s.ledger && k1s.ledger.attempts ? k1s.ledger.attempts.map((x) => Math.round((x - k1s.ledger.attempts[0]) / 1000)) : null)} s)`, k1s.threw || k1s.ledger);
  const wipeLeg = async (Kmod, tag) => {
    clear6();
    const KEYW = tag === 'wipe' ? 'bk-0000c503' : 'bk-0000c504';
    const kk = mk6(Kmod, tag, new Set([KEYW]), HOME6, { FAKE_DIE_AFTER_ANSWER: '1' });
    const bank = kk.createProfile({ label: 'Wipe ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag };
    try {
      await kk.attach({ profileId: bank.id, browserKey: KEYW, sessionId: 'sess-w' });
      r.c1 = (kk.browserOf(bank.id).browser || {}).pid;
      arm6('die-armed');
      BORN.end(r.c1, 'its browser', 'SIGTERM'); await waitGone(r.c1);
      const n0 = cdpN();
      await kk.tick();
      r.t1 = recOf6(kk, bank.id); r.cdpT1 = cdpN() - n0; r.killed = log6('killed.log').length;
      await kk.tick(); await kk.tick();
      r.cdpGate = cdpN() - n0; r.t3 = recOf6(kk, bank.id);
      try { const a = await kk.attach({ profileId: bank.id, browserKey: KEYW, sessionId: 'sess-w' }); r.attach1 = 'ok ' + cdpOf6(a.env); } catch (e) { r.attach1 = (e.code || '') + ' ' + e.message; }
      r.cdpAttach1 = cdpN() - n0;
      arm6('die-armed', false);
      try { const a = await kk.attach({ profileId: bank.id, browserKey: KEYW, sessionId: 'sess-w' }); r.attach2 = 'ok'; r.cdp2 = cdpOf6(a.env); } catch (e) { r.attach2 = (e.code || '') + ' ' + e.message; }
      r.cdpAttach2 = cdpN() - n0; r.after = recOf6(kk, bank.id); r.chromes = chromesOn6(bank.dir);
    } catch (e) { r.threw = String((e && (e.code || '')) + ' ' + (e && e.stack)); }
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const k2 = await wipeLeg(K, 'wipe');
  ok(!k2.threw && k2.cdpT1 === 1 && k2.killed === 1 && k2.t1.state === 'ready' && !k2.t1.browser && k2.t1.closed === 'browser_closed' && gateOf(k2.t1.lost) && verdictOf(/died before/.test(k2.t1.text)), `⑥ r5 MAJOR 1 (b) THE WIPE: the healed chrome died right after its url was answered — the record is NOT a success: \`${k2.t1.closed}\` by name, the loss kept (never "ready, no browser, no verdict")`, k2);
  ok(!k2.threw && k2.cdpGate === 1 && k2.t3.closed === 'browser_closed' && gateOf(/^browser_closed /.test(k2.attach1 || '')) && k2.cdpAttach1 === 2, `⑥ r5 MAJOR 1 (b): the next two ticks are inside the 30 s gate (${k2.cdpGate} attempt), and an attach retries at once and is REFUSED by name (${String(k2.attach1).slice(0, 70)}…) — never the dead url`, k2);
  ok(!k2.threw && k2.attach2 === 'ok' && k2.cdpAttach2 === 3 && k2.chromes.length === 1 && k2.after.browser === k2.chromes[0] && !k2.after.closed && verdictOf(String(k2.cdp2 || '').endsWith('-' + k2.chromes[0])), `⑥ r5 MAJOR 1 (b): …the next verb heals once — ONE chrome ${k2.chromes[0]} recorded, its url handed out`, k2);
  const birthLeg = async (Kmod, tag) => {
    clear6();
    const KEYB = tag === 'birth' ? 'bk-0000c505' : 'bk-0000c506';
    const kk = mk6(Kmod, tag, new Set([KEYB]), HOME6, { FAKE_DIE_AFTER_ANSWER: '1', FAKE_KILL_ON_INFO: '1' });
    const bank = kk.createProfile({ label: 'Birth ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag };
    try {
      arm6('info-kill-armed'); arm6('die-armed');
      try { const a = await kk.attach({ profileId: bank.id, browserKey: KEYB, sessionId: 'sess-b' }); r.attach1 = 'ok ' + cdpOf6(a.env); } catch (e) { r.attach1 = (e.code || '') + ' ' + e.message; }
      r.rec1 = recOf6(kk, bank.id); r.killed = log6('killed.log').map((x) => x.by);
      arm6('info-kill-armed', false); arm6('die-armed', false);
      const n0 = cdpN();
      await kk.tick(); r.cdpTick = cdpN() - n0;
      try { const a = await kk.attach({ profileId: bank.id, browserKey: KEYB, sessionId: 'sess-b' }); r.attach2 = 'ok'; r.cdp2 = cdpOf6(a.env); } catch (e) { r.attach2 = (e.code || '') + ' ' + e.message; }
      r.cdpAttach2 = cdpN() - n0; r.rec2 = recOf6(kk, bank.id); r.chromes = chromesOn6(bank.dir);
    } catch (e) { r.threw = String((e && (e.code || '')) + ' ' + (e && e.stack)); }
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const k3 = await birthLeg(K, 'birth');
  ok(!k3.threw && gateOf(k3.killed.includes('session info')) && gateOf(k3.killed.includes('get cdp-url')) && gateOf(/^browser_closed /.test(k3.attach1 || '')) && k3.rec1.state === 'ready' && !k3.rec1.browser && k3.rec1.closed === 'browser_closed' && verdictOf(k3.rec1.lost), `⑥ r5 MAJOR 1 (iii) AT A START: its chrome died before the capture (and the one \`get cdp-url\` relaunched, right after its answer) — the start's record is \`${k3.rec1.closed}\`, the attach REFUSED by name (${String(k3.attach1).slice(0, 60)}…), never a dead url`, k3);
  ok(!k3.threw && k3.cdpTick === 0 && k3.attach2 === 'ok' && k3.cdpAttach2 === 1 && k3.chromes.length === 1 && k3.rec2.browser === k3.chromes[0] && !k3.rec2.closed && verdictOf(String(k3.cdp2 || '').endsWith('-' + k3.chromes[0])), `⑥ r5 MAJOR 1 (iii): the tick inside the gate asks nothing; the next verb heals once (ONE chrome ${k3.chromes[0]}, recorded)`, k3);
  // (k2) r5 LOW 4 — the failed heal's pins: `browser_closed`, ONE relaunch attempt per HEAL_RETRY_MS on the tick, a verb at once
  const gateLeg = async (Kmod, tag) => {
    clear6();
    const KEYG = tag === 'gate' ? 'bk-0000c507' : 'bk-0000c508';
    const skew = { v: 0 };
    const ib = inbox6();
    const kk = mk6(Kmod, tag, new Set([KEYG]), HOME6, { FAKE_CDP_FAIL: '1' }, { now: () => Date.now() + skew.v, userTodos: ib.store });
    const bank = kk.createProfile({ label: 'Gate ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag };
    const fails = () => log6('cdpfail.log').length;
    try {
      await kk.attach({ profileId: bank.id, browserKey: KEYG, sessionId: 'sess-g' });
      r.c1 = (kk.browserOf(bank.id).browser || {}).pid;
      arm6('cdp-fail-armed');
      BORN.end(r.c1, 'its browser', 'SIGTERM'); await waitGone(r.c1);
      await kk.tick(); r.a1 = fails(); r.t1 = recOf6(kk, bank.id);
      for (let i = 0; i < 3; i++) await kk.tick();
      r.a2 = fails();
      try { await kk.attach({ profileId: bank.id, browserKey: KEYG, sessionId: 'sess-g' }); r.attach = 'ok'; } catch (e) { r.attach = (e.code || '') + ' ' + e.message; }
      r.a3 = fails();
      // r6 MINOR 1: past the gate FOUR more times with the binary still refusing — each ask failed and started nothing, so
      // none is a relaunch: never `browser_unstable` from the relaunch count, no "closed each time" notice; then a BURST of
      // commands (each retries at once) past the failed-ask COUNT but inside its SPAN — still `browser_closed`
      r.ext = [];
      for (let i = 0; i < 4; i++) { skew.v += B.HEAL_RETRY_MS + 1000; await kk.tick(); const x = recOf6(kk, bank.id); r.ext.push(`${fails()}:${x.closed || '-'}`); }
      r.a4 = fails();
      for (let i = 0; i < 8; i++) { try { await kk.attach({ profileId: bank.id, browserKey: KEYG, sessionId: 'sess-g' }); r.burst = 'ok'; } catch (e) { r.burst = (e.code || '') + ' ' + e.message; } }
      r.a5 = fails(); r.t5 = recOf6(kk, bank.id);
      const L5 = kk.browserOf(bank.id).heals || {};
      r.ledger5 = { attempts: Array.isArray(L5.attempts) ? L5.attempts.length : -1, failed: L5.failed || null };
      r.notices = ib.items.map((x) => x.text + ' || ' + x.detail);
      skew.v += B.HEAL_RETRY_MS + 1000; arm6('cdp-fail-armed', false);
      await kk.tick(); r.after = recOf6(kk, bank.id); r.chromes = chromesOn6(bank.dir);
      const L6 = kk.browserOf(bank.id).heals || {};
      r.ledger6 = { attempts: Array.isArray(L6.attempts) ? L6.attempts.length : -1, failed: L6.failed || null };
    } catch (e) { r.threw = String((e && (e.code || '')) + ' ' + (e && e.stack)); }
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const k4 = await gateLeg(K, 'gate');
  ok(!k4.threw && k4.a1 === 1 && k4.t1.closed === 'browser_closed' && gateOf(/relaunch|no CDP url/.test(k4.t1.text)) && gateOf(/Browser panel/.test(k4.t1.text)) && k4.a2 === 1, `⑥ r5 LOW 4: the relaunch FAILS at the binary — \`${k4.t1.closed}\` by name; three more ticks inside HEAL_RETRY_MS make ${k4.a2 - k4.a1} attempts (one per ${B.HEAL_RETRY_MS / 1000} s on the tick)`, k4);
  ok(!k4.threw && gateOf(/^browser_closed /.test(k4.attach || '')) && k4.a3 === 2 && gateOf(k4.after.browser) && k4.chromes.length === 1 && k4.after.browser === k4.chromes[0] && !k4.after.closed, `⑥ r5 LOW 4: a verb retries AT ONCE and is refused by name (${String(k4.attach).slice(0, 60)}…); ${B.HEAL_RETRY_MS / 1000} s after the close the tick tries again and heals (ONE chrome ${k4.chromes[0]})`, k4);
  // (k7) VERIFY r6 MINOR 1 — a FAILED relaunch ask is not a relaunch. r5 counted the attempt BEFORE `get cdp-url`, so three
  //     asks the binary refused ("Chrome exited early", nothing started) spent the budget in 93 s and the profile was
  //     `browser_unstable` with words describing a browser that "closed each time" — a transient fault (the binary
  //     mid-reinstall, the folder unreadable, a full disk) turned a self-retrying state into a manual Stop. Now only a relaunch
  //     whose url ANSWERED is an attempt; a failed ask keeps the 30 s gate and its OWN streak: HEAL_FAIL_BUDGET of them
  //     spanning HEAL_FAIL_SPAN_MS ⇒ `browser_unstable` in its own words ("could not be started").
  ok(!k4.threw && k4.a4 === k4.a3 + 4 && k4.ext.length === 4 && gateOf(k4.ext.every((x) => /:browser_closed$/.test(x))) && k4.ledger5.attempts === 0 && k4.notices.length === 0, `⑥ r6 MINOR 1: past the gate four more times with the binary refusing — ${k4.a4 - k4.a3} more asks, every one \`browser_closed\` (${k4.ext.join(' ')}), never \`browser_unstable\`: a failed ask started nothing and is no relaunch (${k4.ledger5.attempts} in the ledger), ${k4.notices.length} "closed each time" notices`, k4);
  ok(!k4.threw && k4.a5 === k4.a4 + 8 && k4.a5 >= (B.HEAL_FAIL_BUDGET || 10) && k4.t5.closed === 'browser_closed' && k4.notices.length === 0 && gateOf(k4.ledger5.failed) && k4.ledger5.failed.count === k4.a5, `⑥ r6 MINOR 1: a burst of 8 commands (each retries at once) takes the streak to ${k4.a5} failed asks (≥ ${B.HEAL_FAIL_BUDGET}) inside ${Math.round((B.HEAL_RETRY_MS + 1000) * 4 / 1000)} s — still \`${k4.t5.closed}\`: the failed-ask cap is a count AND a span (${(B.HEAL_FAIL_SPAN_MS || 0) / 1000} s), so a burst during a short fault never spends it`, k4);
  ok(!k4.threw && k4.ledger6.attempts === 1 && !k4.ledger6.failed, `⑥ r6 MINOR 1: the heal whose url answered is the ledger's ONE attempt (${k4.ledger6.attempts}) and it ends the failed streak`, k4.ledger6);
  const failCapLeg = async (Kmod, tag) => {
    clear6();
    const KEYF = tag === 'failcap' ? 'bk-0000c601' : 'bk-0000c602';
    const skew = { v: 0 };
    const ib = inbox6();
    const kk = mk6(Kmod, tag, new Set([KEYF]), HOME6, { FAKE_CDP_FAIL: '1' }, { now: () => Date.now() + skew.v, userTodos: ib.store });
    const bank = kk.createProfile({ label: 'Cap ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag, label: 'Cap ' + tag, perTick: [], unstableAt: null };
    const fails = () => log6('cdpfail.log').length;
    try {
      await kk.attach({ profileId: bank.id, browserKey: KEYF, sessionId: 'sess-f' });
      r.c1 = (kk.browserOf(bank.id).browser || {}).pid;
      arm6('cdp-fail-armed');
      BORN.end(r.c1, 'its browser', 'SIGTERM'); await waitGone(r.c1);
      for (let i = 0; i < 12; i++) {
        if (i) skew.v += B.HEAL_RETRY_MS + 1000;
        await kk.tick();
        const x = recOf6(kk, bank.id); r.perTick.push(`${fails()}:${x.closed || '-'}`);
        if (x.closed === 'browser_unstable' && r.unstableAt === null) { r.unstableAt = fails(); r.unstableSkew = skew.v; }
      }
      r.fails = fails(); r.rec = recOf6(kk, bank.id);
      const y0 = kk.browserOf(bank.id);
      r.unstable = y0.closed ? y0.closed.unstable || null : null;
      r.ledger = y0.heals || null;
      r.notices = ib.items.map((x) => ({ key: x.key, origin: x.origin, kind: x.kind, text: x.text, detail: x.detail }));
      try { await kk.attach({ profileId: bank.id, browserKey: KEYF, sessionId: 'sess-f' }); r.attach = 'ok'; } catch (e) { r.attach = (e.code || '') + ' ' + e.message; }
      r.view = await kk.streamPortFor({ ok: true, kind: 'attachment', profileId: bank.id, browserKey: KEYF, sessionName: 'vs-' + KEYF });
      await kk.tick();
      r.failsAfter = fails(); r.noticesAfter = ib.items.length;
      // a Stop from the panel resets it — the next start is a new record with a new ledger
      arm6('cdp-fail-armed', false);
      await kk.stop(bank.id, { why: 'user' });
      await kk.attach({ profileId: bank.id, browserKey: KEYF, sessionId: 'sess-f' });
      const y = kk.browserOf(bank.id);
      r.afterStop = { state: y.state, closed: y.closed ? y.closed.code : null, failed: y.heals ? y.heals.failed || null : null, browser: !!y.browser };
      r.chromes = chromesOn6(bank.dir).length;
    } catch (e) { r.threw = String((e && (e.code || '')) + ' ' + (e && e.stack)); }
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const kfc = await failCapLeg(K, 'failcap');
  ok(!kfc.threw && kfc.unstableAt === B.HEAL_FAIL_BUDGET && kfc.fails === B.HEAL_FAIL_BUDGET && kfc.unstableSkew >= B.HEAL_FAIL_SPAN_MS && gateOf(kfc.perTick.slice(0, B.HEAL_FAIL_BUDGET - 1).every((x) => /:browser_closed$/.test(x))) && kfc.rec.closed === 'browser_unstable' && kfc.unstable === 'failing' && gateOf(kfc.ledger) && gateOf(Array.isArray(kfc.ledger.attempts)) && kfc.ledger.attempts.length === 0, `⑥ r6 MINOR 1 THE FAILED-ASK CAP: the binary refuses every relaunch ask, the tick asks once per ${B.HEAL_RETRY_MS / 1000} s — \`browser_closed\` for the first ${B.HEAL_FAIL_BUDGET - 1}, \`browser_unstable\` (failing) at the ${B.HEAL_FAIL_BUDGET}th, ${Math.round((kfc.unstableSkew || 0) / 1000)} s after the first (${kfc.perTick.join(' ')}); 0 relaunches in the ledger`, kfc);
  ok(!kfc.threw && gateOf(/could not be started/.test(kfc.rec.text)) && !/closed each time/.test(kfc.rec.text) && !/keeps closing/.test(kfc.rec.text) && gateOf(/Browser panel/.test(kfc.rec.text)) && gateOf(/^browser_unstable /.test(kfc.attach || '')) && gateOf(/could not be started/.test(kfc.attach)) && gateOf(kfc.view) && kfc.view.code === 'browser_unstable' && kfc.view.unstable === 'failing' && kfc.failsAfter === kfc.fails, `⑥ r6 MINOR 1: …in its OWN words — "${String(kfc.rec.text).slice(0, 110)}…" (never "closed each time"); the attach and the view refused by name (the view's status carries unstable: failing), nothing asked after`, kfc);
  ok(!kfc.threw && kfc.notices.length === 1 && kfc.notices[0].key === 'browser' && kfc.notices[0].origin === 'browser' && kfc.notices[0].kind === 'notice' && gateOf(kfc.notices[0].text.includes(kfc.label)) && gateOf(kfc.notices[0].text.includes(String(B.HEAL_FAIL_BUDGET))) && gateOf(/could not be started/.test(kfc.notices[0].text)) && !/keeps closing/.test(kfc.notices[0].text) && !/closed each time/.test(kfc.notices[0].detail || '') && gateOf(/Stop/.test(kfc.notices[0].detail || '')) && kfc.noticesAfter === 1, `⑥ r6 MINOR 1: ONE For-you notice in those words — "${kfc.notices[0] ? kfc.notices[0].text : ''}"`, kfc.notices);
  ok(!kfc.threw && gateOf(kfc.afterStop) && kfc.afterStop.state === 'ready' && !kfc.afterStop.closed && !kfc.afterStop.failed && gateOf(kfc.afterStop.browser) && kfc.chromes === 1, '⑥ r6 MINOR 1: a Stop from the panel resets it — the next start is a new record, no streak, ONE chrome', kfc.afterStop);
  const cloakLeg = async (Kmod, tag) => {
    clear6();
    const KEYC = tag === 'cloak' ? 'bk-0000c509' : 'bk-0000c50a';
    const kk = mk6(Kmod, tag, new Set([KEYC]));
    const bank = kk.createProfile({ label: 'Cloak ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag };
    try {
      await kk.attach({ profileId: bank.id, browserKey: KEYC, sessionId: 'sess-c' });
      r.c1 = (kk.browserOf(bank.id).browser || {}).pid;
      kk._reg().browsers[bank.id].launchFlags = true;          // launched with a provider's own flags (cloak's executable + seed)
      BORN.end(r.c1, 'its browser', 'SIGTERM'); await waitGone(r.c1);
      const n0 = cdpN();
      await kk.tick(); r.t1 = recOf6(kk, bank.id); r.cdp = cdpN() - n0;
      try { await kk.attach({ profileId: bank.id, browserKey: KEYC, sessionId: 'sess-c' }); r.attach = 'ok'; } catch (e) { r.attach = (e.code || '') + ' ' + e.message; }
      r.cdp2 = cdpN() - n0; r.chromes = chromesOn6(bank.dir).length;
    } catch (e) { r.threw = String((e && (e.code || '')) + ' ' + (e && e.stack)); }
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const k5 = await cloakLeg(K, 'cloak');
  ok(!k5.threw && k5.t1.closed === 'browser_closed' && gateOf(/started again only by a start/.test(k5.t1.text)) && gateOf(/Browser panel/.test(k5.t1.text)) && k5.cdp === 0 && gateOf(/^browser_closed /.test(k5.attach || '')) && gateOf(/Browser panel/.test(k5.attach)) && k5.cdp2 === 0 && k5.chromes === 0, `⑥ r5 LOW 4: a browser launched with its provider's own flags (cloak) is NOT relaunched by a bare re-ask — \`browser_closed\` naming the panel, ${k5.cdp + k5.cdp2} CLI asks, ${k5.chromes} chromes`, k5);
  // (k3) r5 MINOR 2 — a VIEW of an UNLEASED profile whose browser was closed never starts it (the tick does not either):
  //      a typed `browser_closed` the view shows; the next command starts it and the digest says it runs again
  const viewLeg = async (Kmod, tag) => {
    clear6();
    const KEYV = tag === 'view' ? 'bk-0000c50b' : 'bk-0000c50c';
    const kk = mk6(Kmod, tag, new Set([KEYV]));
    const bank = kk.createProfile({ label: 'View ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag };
    try {
      await kk.start(bank.id, { why: 'no lease' });
      r.c1 = (kk.browserOf(bank.id).browser || {}).pid;
      BORN.end(r.c1, 'its browser', 'SIGTERM'); await waitGone(r.c1);
      await kk.tick(); r.afterTick = chromesOn6(bank.dir).length;
      const n0 = cdpN();
      r.view = await kk.streamPortFor({ ok: true, kind: 'attachment', profileId: bank.id, browserKey: KEYV, sessionName: 'vs-' + KEYV });
      r.afterView = chromesOn6(bank.dir).length; r.cdpView = cdpN() - n0;
      r.running1 = S.viewTargetRunning({ target: { kind: 'attachment', profileId: bank.id }, digest: kk.list() });
      await kk.start(bank.id, { why: 'the next verb' });
      r.afterStart = chromesOn6(bank.dir).length;
      r.running2 = S.viewTargetRunning({ target: { kind: 'attachment', profileId: bank.id }, digest: kk.list() });
    } catch (e) { r.threw = String((e && (e.code || '')) + ' ' + (e && e.stack)); }
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const k6 = await viewLeg(K, 'view');
  ok(!k6.threw && k6.afterTick === 0 && gateOf(k6.view) && !k6.view.ok && k6.view.code === 'browser_closed' && gateOf(/next browser command starts it/.test(k6.view.error || '')) && k6.afterView === 0 && k6.cdpView === 0 && k6.running1 === false, `⑥ r5 MINOR 2: a view of an UNLEASED profile whose browser was closed starts nothing (${k6.afterView} chromes, ${k6.cdpView} CLI asks) — typed \`${k6.view && k6.view.code}\` ("${String(k6.view && k6.view.error).slice(0, 70)}…"), and the digest does not call it running`, k6);
  ok(!k6.threw && k6.afterStart === 1 && k6.running2 === true, `⑥ r5 MINOR 2: …the next command starts it (${k6.afterStart} chrome) and the digest says it runs again — the greyed view resumes then`, k6);
  // (k4) r5 LOW 5 — somebody else's browser held the directory of a LEASED profile: the refusal attempted nothing, so it never
  //      arms the retry gate — the tick after the human closes it heals at once (r4: up to 30 s, the refusal re-armed it)
  const lockGateLeg = async (Kmod, tag) => {
    clear6();
    const KEYL = tag === 'lockgate' ? 'bk-0000c50d' : 'bk-0000c50e';
    const kk = mk6(Kmod, tag, new Set([KEYL]));
    const bank = kk.createProfile({ label: 'Held ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag };
    let h = null;
    try {
      await kk.attach({ profileId: bank.id, browserKey: KEYL, sessionId: 'sess-l' });
      r.c1 = (kk.browserOf(bank.id).browser || {}).pid;
      BORN.end(r.c1, 'its browser', 'SIGTERM'); await waitGone(r.c1);
      h = await human6(bank.dir); r.human = h.pid;
      logs6.length = 0;
      await kk.tick(); r.t1 = recOf6(kk, bank.id); r.at1 = (kk.browserOf(bank.id).closed || {}).at;
      await sleep(30); await kk.tick(); r.at2 = (kk.browserOf(bank.id).closed || {}).at;
      r.said = logs6.filter((l) => /NOT started again/.test(l)).length;
      try { h.kill('SIGKILL'); } catch { } await waitGone(h.pid);
      const n0 = cdpN();
      await kk.tick();
      r.after = recOf6(kk, bank.id); r.cdp = cdpN() - n0; r.chromes = chromesOn6(bank.dir);
    } catch (e) { r.threw = String((e && (e.code || '')) + ' ' + (e && e.stack)); }
    try { if (h) h.kill('SIGKILL'); } catch { }
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const k7 = await lockGateLeg(K, 'lockgate');
  ok(!k7.threw && k7.t1.closed === 'profile_locked' && gateOf(k7.t1.text.includes(String(k7.human))) && gateOf(Number.isFinite(k7.at1)) && k7.at2 === k7.at1 && k7.said === 1, `⑥ r5 LOW 5: somebody else's browser (pid ${k7.human}) on a leased profile's directory — refused by name, said ONCE, and the close keeps its FIRST time (${k7.at1} → ${k7.at2}: a re-judged refusal never re-writes it)`, k7);
  ok(!k7.threw && k7.cdp === 1 && k7.chromes.length === 1 && k7.after.browser === k7.chromes[0] && !k7.after.closed, `⑥ r5 LOW 5: the human closes it ⇒ the VERY NEXT tick heals (ONE chrome ${k7.chromes[0]}) — the gate counts from a relaunch attempt's close, never from a refusal that attempted nothing`, k7);
  // (k5) r5 LOW 3 — the pre-mark fallback belonged to a record launched BEFORE the mark: a record launched WITH it never adopts
  //      an unmarked `--remote-debugging-port=0` holder (a hand-launched Chrome copying the binary's flag) — not even after a
  //      refused start (the failed record inherits the lineage). 主开发 r10045 (row B-456e U1): a record from before the mark stands
  //      ONLY AS IDENTITY — the recorded process holding the folder is ended (the identity door: ⑥ r3 M1 (a) above, the r3 tables)
  //      — NEVER AS SHAPE: another unmarked process beside that same record is refused by name, left running, its End on the row
  const premarkLeg = async (tag, Kmod = K) => {
    clear6();
    const kk = mk6(Kmod, tag, new Set());
    const bank = kk.createProfile({ label: 'Marked ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag };
    let pre = null;
    try {
      await kk.start(bank.id, { why: 'a marked launch' }); r.mark = kk.browserOf(bank.id).mark; await kk.stop(bank.id);
      pre = await human6(bank.dir, ['--remote-debugging-port=0']); r.pre = pre.pid;
      try { await kk.start(bank.id, { why: 'after a hand-launched pre-mark-shaped chrome' }); r.e1 = 'started'; } catch (e) { r.e1 = (e.code || '') + ' ' + e.message; }
      await sleep(150); r.alive1 = alive(pre.pid);
      try { await kk.start(bank.id, { why: 'again' }); r.e2 = 'started'; } catch (e) { r.e2 = (e.code || '') + ' ' + e.message; }
      await sleep(150); r.alive2 = alive(pre.pid);
      kk._reg().browsers[bank.id].mark = null;                   // the record as one launched BEFORE the mark (the upgrade window)
      try { await kk.start(bank.id, { why: 'a pre-mark record' }); r.e3 = 'started'; } catch (e) { r.e3 = (e.code || '') + ' ' + e.message; }
      r.gone3 = await waitGone(pre.pid, 2500);
      const hv3 = ((kk.list().browsers || {})[bank.id] || {}).held; r.held3 = hv3 ? { whose: hv3.whose, endable: hv3.endable } : null;
    } catch (e) { r.threw = String((e && (e.code || '')) + ' ' + (e && e.stack)); }
    try { if (pre) pre.kill('SIGKILL'); } catch { }
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const k8 = await premarkLeg('premark-marked');
  ok(!k8.threw && gateOf(k8.mark) && gateOf(/^profile_locked /.test(k8.e1 || '')) && gateOf(k8.e1.includes(String(k8.pre))) && gateOf(/may be your own browser/.test(k8.e1)) && gateOf(k8.alive1) && gateOf(/^profile_locked /.test(k8.e2 || '')) && verdictOf(k8.alive2), `⑥ r5 LOW 3: a record launched WITH the mark (${k8.mark}) never adopts an unmarked --remote-debugging-port=0 chrome (pid ${k8.pre}) — refused "may be your own browser", ALIVE, and again after the refused start`, k8);
  ok(!k8.threw && gateOf(/^profile_locked /.test(k8.e3 || '')) && gateOf(k8.e3.includes(String(k8.pre))) && !k8.gone3 && verdictOf(!!k8.held3 && k8.held3.endable === true), `⑥ r5 LOW 3 under 主开发 r10045: a record from BEFORE the mark (mark: null) beside ANOTHER unmarked process on its folder (not the process it recorded) proves nothing about it — refused by name, left running, kept for the row's End (${String(k8.e3).slice(0, 60)})`, k8);
  // ITS RED: today's SHAPE rule (the unmarked CLI shape on the minted folder read as the record's own) — it ends that process
  {
    const realVS = B.profileLockVerdict; B.profileLockVerdict = shapeDoor(realVS);
    let kr8; try { kr8 = await premarkLeg('premark-shape-red'); } finally { B.profileLockVerdict = realVS; }
    ok(!kr8.threw && kr8.e3 === 'started' && kr8.gone3, `RED (the shape rule, r10045's «never as shape» undone): the record from before the mark ENDS another unmarked process on its folder and starts — the leg above is red on it`, kr8);
  }
  // (k6) r5 PURE: the budget, the ledger, the words; a greyed view's resume rule; the panel row says so and offers the Stop
  {
    const t0 = 10000000;
    ok(B.HEAL_BUDGET === 3 && B.HEAL_WINDOW_MS === 600000 && B.HEAL_RETRY_MS === 30000, '⑥ r5 PURE: the budget is 3 relaunches in 10 min; a failed heal is retried after 30 s', { b: B.HEAL_BUDGET, w: B.HEAL_WINDOW_MS, r: B.HEAL_RETRY_MS });
    const hv = (att) => (typeof B.healBudgetVerdict === 'function' ? B.healBudgetVerdict({ attempts: att, now: t0 }) : { ok: null });
    ok(hv([]).ok === true && hv([t0 - 1000, t0 - 2000]).ok === true && hv([t0 - 1000, t0 - 2000]).count === 2 && hv([t0 - 1000, t0 - 2000, t0 - 3000]).ok === false && hv([t0 - 1000, t0 - 2000, t0 - 3000]).count === 3 && hv([t0 - 700000, t0 - 650000, t0 - 1000]).ok === true && (hv([t0 - 700000, t0 - 650000, t0 - 1000]).recent || []).length === 1, '⑥ r5 PURE: healBudgetVerdict — 3 relaunches inside the window ⇒ refused; older ones fall out of it');
    // B-47f9 (lane browser-reliability): the SECOND tier — a day of attempts is kept, HEAL_DAY_BUDGET of them in a day ⇒ refused (its window named)
    { const four = (n) => Array.from({ length: n }, (_, i) => t0 - (n - i) * 240000); const d9 = hv(four(9)), d10 = hv(four(10)), old = hv([t0 - 90000000, ...four(9)]);
      ok(B.HEAL_DAY_BUDGET === 10 && B.HEAL_DAY_MS === 86400000 && d9.ok === true && (d9.kept || []).length === 9 && (d9.recent || []).length === 2 && d10.ok === false && d10.count === 10 && d10.windowMs === 86400000 && old.ok === true && (old.kept || []).length === 9, `⑥ B-47f9 PURE: closures 4 min apart — 9 in a day pass (2 inside the 10 min), the 10th ⇒ refused by the day tier (windowMs ${d10.windowMs}); an attempt older than a day falls out`, { d9: d9.ok, d10, old: old.ok });
      const ud = B.unstableText({ label: 'Bank', count: 10, windowMs: 86400000 }), nd = B.unstableNotice({ label: 'Bank', count: 10, windowMs: 86400000 });
      ok(gateOf(/10 times in 24 h/.test(ud)) && gateOf(/10 restarts in 24 h/.test(nd.text)) && verdictOf(/10 times in 24 h/.test(nd.detail)), `⑥ B-47f9 PURE: the day tier's words name the day — "${nd.text}"`); }
    const L0 = typeof B.healLedger === 'function' ? B.healLedger({ attempts: [1, 'x', -5, 2e12, null], lastOutcome: 7, noticedAt: 'no' }) : null;
    ok(gateOf(L0) && JSON.stringify(L0.attempts) === JSON.stringify([1, 2e12]) && L0.lastOutcome === null && L0.noticedAt === null && JSON.stringify(B.healLedger(null)) === JSON.stringify({ attempts: [], lastOutcome: null, noticedAt: null, unstableCount: null, failed: null, unstableKind: null, unstableSpanMs: null, unstableWindowMs: null, unstableDisplay: null, noticeId: null }), '⑥ r5 PURE: healLedger keeps only finite positive attempt times and drops garbage (a hand-edited store never throws)', L0);
    const ut = typeof B.unstableText === 'function' ? B.unstableText({ label: 'Bank', count: 3, windowMs: 600000 }) : '';
    ok(gateOf(/"Bank"/.test(ut)) && gateOf(/3 times in 10 min/.test(ut)) && gateOf(/Browser panel/.test(ut)) && verdictOf(/Stop/.test(ut)), '⑥ r5 PURE: the unstable refusal names the profile, the count and the way out', ut);
    // r6 MINOR 1 PURE: the failed-ask streak, its cap (a count AND a span) and its own words
    ok(B.HEAL_FAIL_BUDGET === 10 && B.HEAL_FAIL_SPAN_MS === 9 * B.HEAL_RETRY_MS, '⑥ r6 PURE: the failed-ask cap is 10 asks spanning 4.5 min (what ten tick-paced asks take)', { b: B.HEAL_FAIL_BUDGET, s: B.HEAL_FAIL_SPAN_MS });
    const fav = (failed, now) => (typeof B.failedAskVerdict === 'function' ? B.failedAskVerdict({ failed, now }) : { ok: null });
    ok(fav(null, t0).ok === true && fav({ count: 9, since: t0 - 600000 }, t0).ok === true && fav({ count: 10, since: t0 - 269999 }, t0).ok === true && fav({ count: 30, since: t0 - 1000 }, t0).ok === true && fav({ count: 10, since: t0 - 270000 }, t0).ok === false && fav({ count: 10, since: t0 - 270000 }, t0).code === 'browser_unstable' && fav({ count: 10, since: t0 - 270000 }, t0).spanMs === 270000, '⑥ r6 PURE: failedAskVerdict — 10 failed asks spanning ≥ 4.5 min ⇒ refused; fewer, or a burst inside the span, keeps asking');
    const L1 = typeof B.healLedger === 'function' ? B.healLedger({ failed: { count: 4, since: 5 }, unstableKind: 'failing', unstableSpanMs: 280000 }) : null;
    ok(gateOf(L1) && gateOf(L1.failed) && L1.failed.count === 4 && L1.failed.since === 5 && L1.unstableKind === 'failing' && L1.unstableSpanMs === 280000 && B.healLedger({ failed: { count: 0, since: 5 } }).failed === null && B.healLedger({ failed: 'x', unstableKind: 'boom' }).failed === null && B.healLedger({ unstableKind: 'boom' }).unstableKind === null, '⑥ r6 PURE: healLedger keeps the failed streak {count, since} and the unstable kind, drops garbage', L1);
    const uf = typeof B.unstableText === 'function' ? B.unstableText({ label: 'Bank', count: 10, kind: 'failing', spanMs: 280000 }) : '';
    ok(gateOf(/"Bank"/.test(uf)) && gateOf(/could not be started/.test(uf)) && gateOf(/10 times in 5 min/.test(uf)) && !/closed each time/.test(uf) && !/keeps closing/.test(uf) && gateOf(/Browser panel/.test(uf)) && gateOf(/Stop/.test(uf)) && B.unstableText({ label: 'Bank', count: 3, windowMs: 600000 }) === ut, '⑥ r6 PURE: the failing refusal has its own words (never "closed each time"); the closing one is unchanged', uf);
    const nf = typeof B.unstableNotice === 'function' ? B.unstableNotice({ label: 'Bank', count: 10, kind: 'failing', spanMs: 280000 }) : {};
    const nc = typeof B.unstableNotice === 'function' ? B.unstableNotice({ label: 'Bank', count: 3 }) : {};
    ok(gateOf(/could not be started/.test(nf.text || '')) && gateOf(/10/.test(nf.text || '')) && !/keeps closing/.test(nf.text || '') && !/closed each time/.test(nf.detail || '') && gateOf(/Stop/.test(nf.detail || '')) && gateOf(/keeps closing/.test(nc.text || '')) && verdictOf(/closed each time/.test(nc.detail || '')), '⑥ r6 PURE: the two notices say two different things', { nf, nc });
    const dg = { browsers: { a: { state: 'ready', browser: { pid: 1 } }, b: { state: 'ready', browser: null, closed: { code: 'browser_closed' } }, c: { state: 'ready', browser: null, browserLost: { pid: 1 } }, d: { state: 'ready' }, e: { state: 'ready', browser: null, closed: { code: 'browser_unstable' } } } };
    const vr = (id) => S.viewTargetRunning({ target: { kind: 'attachment', profileId: id }, digest: dg });
    ok(vr('a') === true && vr('b') === false && vr('c') === false && vr('d') === true && vr('e') === false, '⑥ r5 MINOR 2 PURE: a greyed view resumes only when its browser runs again — ready WITH a browser (or one never identifiable), never ready-but-closed / lost / unstable', ['a', 'b', 'c', 'd', 'e'].map(vr));
    const TRc = require('../src/browser-trace.js');
    const hk = TRc.housekeepingVerdict({ profiles: [{ id: 'bp-00000001', label: 'Bank', provider: 'chromium', dir: '/x/vs-bp-00000001' }], leases: [{ profileId: 'bp-00000001', browserKey: 'bk-00000001' }], browsers: { 'bp-00000001': { state: 'ready', browser: null, closed: { code: 'browser_unstable', error: 'x' } } }, now: 1 });
    ok(gateOf(hk[0]) && gateOf(/keeps closing/.test(hk[0].why || '')) && hk[0].browserClosed === 'browser_unstable', '⑥ r5: the Agent browser panel row says the browser keeps closing (not "attached"/"running" alone)', hk[0]);
    const hkf = TRc.housekeepingVerdict({ profiles: [{ id: 'bp-00000001', label: 'Bank', provider: 'chromium', dir: '/x/vs-bp-00000001' }], leases: [{ profileId: 'bp-00000001', browserKey: 'bk-00000001' }], browsers: { 'bp-00000001': { state: 'ready', browser: null, closed: { code: 'browser_unstable', error: 'x', unstable: 'failing' } } }, now: 1 });
    ok(gateOf(hkf[0]) && gateOf(/could not be started/.test(hkf[0].why || '')) && !/keeps closing/.test(hkf[0].why || '') && hkf[0].browserClosed === 'browser_unstable', '⑥ r6: …and a browser whose relaunch asks kept FAILING says it could not be started (never "keeps closing")', hkf[0]);
    // (⑥ r5 the profile row's Stop pin — MOVED to the fast scripts/test-browser-ephemeral-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
  }
  // (i) VERIFY r4 LOW 4 — a wrapper that does not exec between the daemon and the chrome (its argv carries the chrome's
  //     flags): the record names the LOCK's holder (the chrome), so a daemon SIGKILL ends the chrome — never "ended" the
  //     wrapper while the chrome lived on holding the lock
  const wrapLeg = async (Kmod, tag) => {
    clear6();
    const kk = mk6(Kmod, tag, new Set(), HOME6, { FAKE_SHAPE: 'helper' });
    const bank = kk.createProfile({ label: 'Wrapped ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag };
    try {
      await kk.start(bank.id, { why: 'test' });
      const rec = kk.browserOf(bank.id);
      const st = JSON.parse(fs.readFileSync(path.join(ST6, rec.ns + '__' + rec.ns + '.json'), 'utf8'));
      const pidf = path.join(ST6, rec.ns + '__' + rec.ns + '.json.chrome');
      r.chrome = Number(fs.readFileSync(pidf, 'utf8')); r.helper = Number(fs.readFileSync(pidf + '.helper', 'utf8'));
      r.lockHolder = readLock(bank.dir); r.recorded = (rec.browser || {}).pid; r.daemon = st.pid;
      BORN.end(rec.pid, 'its daemon'); await waitGone(rec.pid);
      logs6.length = 0;
      await kk.tick();
      r.chromeGone = await waitGone(r.chrome, 2500);
      r.said = logs6.filter((l) => /ended its own orphaned browser/.test(l));
      try { await kk.start(bank.id, { why: 'again' }); r.restarted = kk.browserOf(bank.id).state; } catch (e) { r.restartErr = (e.code || '') + ' ' + e.message; }
    } catch (e) { r.threw = String(e && e.stack); }
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const w6 = await wrapLeg(K, 'wrap');
  ok(!w6.threw && w6.lockHolder === w6.chrome && w6.recorded === w6.chrome && w6.recorded !== w6.helper && gateOf(w6.chromeGone) && gateOf(w6.said.some((l) => l.includes(String(w6.chrome)))) && !w6.said.some((l) => l.includes('pid ' + w6.helper + ' ')) && w6.restarted === 'ready', `⑥ r4 LOW 4: with a non-exec wrapper (${w6.helper}) between the daemon and the chrome, the record names the LOCK's holder ${w6.chrome}; the daemon SIGKILLed ⇒ the tick ends THAT chrome (the journal names it, never the wrapper) and the profile starts again`, w6);
  // (j) VERIFY r4 LOW 5 — an ephemeral is launched with the idle its session's spawn pairs froze, never the setting NOW
  //     (a live-applied change would make every existing session's next verb restart its browser: the binary compares it)
  const idleLeg = async (Kmod, tag) => {
    clear6();
    const KEYI = tag === 'idle' ? 'bk-0000c401' : 'bk-0000c402';
    const kk = mk6(Kmod, tag, new Set([KEYI]));
    const pairsI = [...B.browserEnvFor({ browserKey: KEYI, variant: B.VARIANTS.N, idleMs: 600000 })];
    const was = settings['browser.idleTimeoutMs'];
    settings['browser.idleTimeoutMs'] = 300000;          // the user changed the setting after this session spawned
    const r = { tag };
    try {
      await kk.ensureEphemeral({ browserKey: KEYI, sessionId: 'sess-i', envPairs: pairsI, sessionName: 'idle' });
      r.launchIdle = (log6('launches.log').filter((x) => x.ns === 'vs-' + KEYI).pop() || {}).idle;
    } catch (e) { r.threw = String(e && e.stack); } finally { settings['browser.idleTimeoutMs'] = was; }
    for (const e of kk.ephemerals()) await kk.stop(e.profileId).catch(() => { });
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const i6 = await idleLeg(K, 'idle');
  ok(!i6.threw && i6.launchIdle === '600000', `⑥ r4 LOW 5: the setting moved to 300000 after the session spawned with 600000 — the keeper launches its ephemeral with the PAIRS' idle (${i6.launchIdle}), so the agent's commands (which carry the pairs) never restart it`, i6);
  // (d) a managed EPHEMERAL (rung N, no profile dir): its browser is recorded from the launch (the binary's temp dir) —
  //     a daemon gone ⇒ the Chrome it left is ended by the same rule
  const ephLeg = async (Kmod, tag) => {
    const KEY6 = tag === 'real' ? 'bk-0000b601' : 'bk-0000b602';
    const kk = mk6(Kmod, tag, new Set([KEY6]));
    const pairs6 = [...B.browserEnvFor({ browserKey: KEY6, variant: B.VARIANTS.N, idleMs: 600000 })];
    const r = { tag };
    try {
      await kk.ensureEphemeral({ browserKey: KEY6, sessionId: 'sess-' + tag, envPairs: pairs6, sessionName: tag });
      const e = kk.ephemeralFor(KEY6); const rec = kk.browserOf(e.profileId);
      r.recorded = rec.browser || null;
      r.chrome = (log6('launches.log').filter((x) => x.ns === 'vs-' + KEY6).pop() || {}).chrome;
      BORN.end(rec.pid, 'its daemon'); await waitGone(rec.pid);
      r.orphanAlive = alive(r.chrome);
      await kk.tick();
      r.state = kk.browserOf(e.profileId).state;
      r.orphanGone = await waitGone(r.chrome, 2500);
    } catch (err) { r.threw = String(err && err.stack); }
    for (const e of kk.ephemerals()) await kk.stop(e.profileId).catch(() => { });
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  const d6 = await ephLeg(K, 'real');
  ok(!d6.threw && gateOf(d6.recorded) && d6.recorded.pid === d6.chrome && gateOf(/agent-browser-chrome-/.test(d6.recorded.dir || '')) && gateOf(d6.orphanAlive) && d6.state === 'stopped' && verdictOf(d6.orphanGone), `⑥ M1: a managed EPHEMERAL's browser is recorded from its launch (pid ${d6.chrome}, the binary's temp dir) and ended when the tick finds its daemon gone`, d6);
  // (d2) r3 MAJOR 1 (a), the invisible leak: an ephemeral's daemon relaunched its chrome in a NEW temp dir (0.38.1) — no
  //      directory the keeper knows names it, so only a RE-CAPTURE while the daemon is provably ours can; each of the
  //      three judges (the tick, a verb's start, a view's port) re-captures it, and the daemon's SIGKILL then ends it
  const ephRespawnLeg = async (Kmod, tag, judge, kopts = {}) => {
    clear6();
    const KEYR = { tick: 'bk-0000b611', start: 'bk-0000b612', view: 'bk-0000b613', none: 'bk-0000b615' }[judge] || 'bk-0000b614';
    const kk = mk6(Kmod, tag, new Set([KEYR]), HOME6, {}, kopts);
    const pairsR = [...B.browserEnvFor({ browserKey: KEYR, variant: B.VARIANTS.N, idleMs: 600000 })];
    const r = { tag, judge };
    try {
      await kk.ensureEphemeral({ browserKey: KEYR, sessionId: 'sess-r' + judge, envPairs: pairsR, sessionName: 'r' + judge });
      const e = kk.ephemeralFor(KEYR); const rec = kk.browserOf(e.profileId);
      r.c1 = (rec.browser || {}).pid; r.d1 = (rec.browser || {}).dir; r.daemon = rec.pid;
      BORN.end(r.c1, 'its browser', 'SIGTERM'); await waitGone(r.c1);
      await verb6(S.pairsToEnv(pairsR));
      const rl = log6('relaunches.log').pop() || {};
      r.c2 = rl.chrome; r.d2 = rl.dir; r.sameDaemon = rl.daemon === r.daemon;
      if (judge === 'tick') await kk.tick();
      else if (judge === 'start') await kk.ensureEphemeral({ browserKey: KEYR, sessionId: 'sess-r' + judge, envPairs: pairsR, sessionName: 'r' + judge });
      else if (judge === 'view') await kk.streamPortFor(S.streamTargetFor({ browserKey: KEYR, set: kk.setFor(KEYR), profileRef: S.EPHEMERAL_REF, envPairs: pairsR, profiles: kk.list().profiles }));
      r.recorded = kk.browserOf(e.profileId).browser || null;
      r.c2Marked = argvOf6(r.c2).includes(B.keeperMarkArg(KEYR));
      BORN.end(r.daemon, 'its daemon'); await waitGone(r.daemon);
      r.c2AliveAfterKill = alive(r.c2);
      logs6.length = 0;
      await kk.tick();
      r.state = kk.browserOf(e.profileId).state;
      r.c2Gone = await waitGone(r.c2, 2500);
      r.said = logs6.filter((l) => l.includes(String(r.c2)));
    } catch (err) { r.threw = String(err && err.stack); }
    for (const e of kk.ephemerals()) await kk.stop(e.profileId).catch(() => { });
    kk.shutdown(); const end = BORN.legEnd('⑥ ' + tag); r.end = { stood: end.stood.map((x) => x.pid), c2Gone: !alive(r.c2) };
    return r;
  };
  for (const judge of ['tick', 'start', 'view']) {
    const h6 = await ephRespawnLeg(K, 'eph-' + judge, judge);
    ok(!h6.threw && gateOf(h6.sameDaemon) && gateOf(h6.c2) && h6.c2 !== h6.c1 && h6.d2 !== h6.d1 && gateOf(h6.recorded) && h6.recorded.pid === h6.c2 && h6.recorded.dir === h6.d2 && gateOf(h6.c2AliveAfterKill) && h6.state === 'stopped' && verdictOf(h6.c2Gone), `⑥ r3 M1 (a) via ${judge === 'tick' ? 'the tick' : judge === 'start' ? 'a verb\'s start' : 'a view\'s port'}: an ephemeral's in-daemon relaunch (chrome ${h6.c1} → ${h6.c2}, a NEW temp dir) is RE-CAPTURED while the daemon is ours, and ended when the daemon dies`, h6);
  }
  // (d3) VERIFY r4 LOW 3 — the residual the r3 judges left: the daemon SIGKILLed INSIDE the window between the relaunching verb
  //      and any judge (no tick, no start, no view re-captured it) — the relaunched chrome sits in a NEW temp dir nothing
  //      recorded, but its command line carries THIS conversation's launch mark: the tick finds it by the mark and ends it
  const l3 = await ephRespawnLeg(K, 'eph-none', 'none');
  // 主开发 r10136 (case (b)): the scan by the mark no longer ends it — it is REPORTED (said once) and KEPT for the person's End on the
  // conversation's row; the mark proves nothing until U3
  ok(!l3.threw && gateOf(l3.sameDaemon) && gateOf(l3.c2) && l3.c2 !== l3.c1 && l3.d2 !== l3.d1 && gateOf(l3.c2Marked) && !(l3.recorded && l3.recorded.pid === l3.c2) && gateOf(l3.c2AliveAfterKill) && l3.state === 'stopped' && !l3.c2Gone && verdictOf(l3.said.some((x) => /launch mark/.test(x) && /kept for the person's End/.test(x))), `⑥ r4 LOW 3: an ephemeral's chrome relaunched in a NEW temp dir (${l3.c1} → ${l3.c2}) and its daemon SIGKILLed before any judge — nothing recorded it, its command line carries ${B.keeperMarkArg('bk-0000b615')}: under 主开发 r10136 the scan REPORTS it and KEEPS it for the person's End (never ended by the mark)`, l3);
  { const ksrcSc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8'); const MSc = mutantCopies('browser-ephemeral-scan', REPO);
    const l3r = await ephRespawnLeg(MSc.load('src/server/browser-keeper.js', editAnchor(ksrcSc, '      if (holderWitnessed(h, scanMark)) {', '      if (true) {   /* RED: the scan ends by the mark */', "src/server/browser-keeper.js"), 'scan-ends'), 'eph-none-red', 'none');
    ok(!l3r.threw && l3r.c2Gone === true, 'RED (a scan that ends by the mark) — the relaunched chrome is ENDED; the case (b) leg is red on it', l3r);
    for (const r of copiesCensus(MSc.files, MSc.dir, REPO, { minCopies: 1, label: '⑥ r10136 scan ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail)); }
  // ── row B-456e U3 (主开发 r10240 / r10248): AFTER THE UPDATE the cases a to d close. Every leg above runs this section's keepers as a hub
  // BEFORE the update (hubSwitchOf: no switch written or believed) — a browser launched before the update. Here the keeper is the real
  // one: a Chrome it launches carries THIS hub's id beside its mark (the stand-in daemon hands its config's args to Chrome, as the real
  // driver does), so its leak is proven by its own command line and ended as the release ended it. RED: the switch never believed.
  {
    const REAL = { hubSwitchOf: undefined };
    const ksU3 = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8'), MU3 = mutantCopies('browser-ephemeral-u3', REPO);
    const NEVER = MU3.load('src/server/browser-keeper.js', editAnchor(ksU3, '    const id = hubSwitch();\n    if (!id) return false;', '    const id = null;   /* RED: the switch never believed */\n    if (!id) return false;', 'src/server/browser-keeper.js'), 'switch-never');
    const ua = await respawnLeg(K, 'u3-relaunch', { kopts: REAL });
    ok(!ua.threw && gateOf(ua.c2) && ua.c2GoneAfterTick === true && verdictOf(ua.restarted === 'ready'), `⑥ U3 case (a) AFTER THE UPDATE: the chrome relaunched in place (${ua.c2}) carries this hub's id beside its mark — the tick ENDS it, as the release did, and the profile starts`, ua);
    const uar = await respawnLeg(NEVER, 'u3-relaunch-red', { kopts: REAL });
    ok(uar.c2GoneAfterTick === false, 'RED (the switch never believed) — the relaunched chrome is left; the U3 case (a) leg is red on it', uar);
    const ub = await ephRespawnLeg(K, 'u3-eph', 'none', REAL);
    ok(!ub.threw && gateOf(ub.c2) && ub.c2Gone === true, `⑥ U3 case (b) AFTER THE UPDATE: a conversation's chrome relaunched in a new temp folder carries this hub's id — the tick's scan ENDS it`, ub);
    const ubr = await ephRespawnLeg(NEVER, 'u3-eph-red', 'none', REAL);
    ok(ubr.c2Gone === false, 'RED (the switch never believed) — the conversation\'s chrome is kept, not ended; the U3 case (b) leg is red on it', ubr);
    const uc = await noRecLeg(K, 'u3-norec', REAL);
    ok(!uc.threw && uc.restarted === 'ready' && uc.orphanGone === true, `⑥ U3 case (c) AFTER THE UPDATE: the chrome whose record lost its identity carries this hub's id — the start ENDS it and the profile starts`, uc);
    const ucr = await noRecLeg(NEVER, 'u3-norec-red', REAL);
    ok(ucr.orphanGone === false, 'RED (the switch never believed) — the start refuses it; the U3 case (c) leg is red on it', ucr);
    const healKept = healKeptOf;
    const ud = await healKept(K, 'u3-heal', REAL, true);
    ok(!ud.threw && ud.otherAlive === false && ud.closed == null, `⑥ U3 case (d) AFTER THE UPDATE: the heal's holder carries this hub's id — the heal ENDS it and heals, no End needed`, ud);
    const udr = await healKept(NEVER, 'u3-heal-red', REAL, true);
    ok(udr.otherAlive === true && udr.closed === 'profile_locked', 'RED (the switch never believed) — the heal refuses it and keeps it; the U3 case (d) leg is red on it', udr);
    for (const r of copiesCensus(MU3.files, MU3.dir, REPO, { minCopies: 1, label: '⑥ U3 ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
  }
  // (e) L4 + r3 LOW 3: a RECYCLED pid (alive, another starttime) is not the daemon — a view of the ephemeral is refused
  //     browser_stopped without asking the CLI; with NO /proc (every starttime unreadable, macOS) a record is NOT judged
  //     gone (never guessed); but on a machine that reads starttimes, a record that carries NONE is unprovable ⇒ gone
  const recycledLeg = async (Kmod, tag, KEY7) => {
    const kk = mk6(Kmod, tag, new Set([KEY7]));
    const pairs7 = [...B.browserEnvFor({ browserKey: KEY7, variant: B.VARIANTS.N, idleMs: 600000 })];
    await kk.ensureEphemeral({ browserKey: KEY7, sessionId: 'sess-7', envPairs: pairs7, sessionName: 'seven' });
    const e7 = kk.ephemeralFor(KEY7); const rec7 = kk.browserOf(e7.profileId);
    const tgt7 = S.streamTargetFor({ browserKey: KEY7, set: kk.setFor(KEY7), profileRef: S.EPHEMERAL_REF, envPairs: pairs7, profiles: kk.list().profiles });
    const r = { tag };
    const st0 = rec7.starttime;
    // no /proc (macOS): every starttime unreadable — never guessed gone, the view is served
    const realStart = F.procStart, realSame = F.sameProcess;
    rec7.starttime = null; F.procStart = () => null; F.sameProcess = () => false;
    let s0 = log6('stream.log').length;
    try { r.vNoProc = await kk.streamPortFor(tgt7); } finally { F.procStart = realStart; F.sameProcess = realSame; }
    r.askedNoProc = log6('stream.log').length - s0; r.stateNoProc = kk.browserOf(e7.profileId).state;
    // r3 LOW 3: /proc readable, the record has NO starttime, the pid alive (as another process) — two ticks
    F.sameProcess = () => false;
    r.ticks = [];
    try { for (let i = 0; i < 2; i++) { await kk.tick(); r.ticks.push(kk.browserOf(e7.profileId).state); } s0 = log6('stream.log').length; r.vUnrec = await kk.streamPortFor(tgt7); } finally { F.sameProcess = realSame; }
    r.askedUnrec = log6('stream.log').length - s0;
    rec7.starttime = st0;
    for (const e of kk.ephemerals()) await kk.stop(e.profileId).catch(() => { });
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  {
    const r7 = await recycledLeg(K, 'unrecorded', 'bk-0000b605');
    ok(gateOf(r7.vNoProc) && gateOf(r7.vNoProc.ok) && r7.askedNoProc === 1 && r7.stateNoProc === 'ready', `⑥ L4: with NO /proc (every starttime unreadable — macOS) a record is not guessed gone: the view is served (${r7.askedNoProc} ask)`, r7);
    ok(r7.ticks[1] === 'stopped' && gateOf(r7.vUnrec) && !r7.vUnrec.ok && r7.vUnrec.code === 'browser_stopped' && r7.askedUnrec === 0, `⑥ r3 LOW 3: on a machine that reads starttimes, a record carrying NONE whose pid is alive (another process) is stopped by the 2nd tick (${r7.ticks.join(' → ')}) and its view refused with ${r7.askedUnrec} CLI asks`, r7);
  }
  // r3 LOW 3, the launch half: a daemon whose starttime cannot be read right after its launch — on a machine that reads
  // starttimes (ours is readable) — is not recorded `ready`: the start answers launch_failed by name
  const launchLeg = async (Kmod, tag) => {
    clear6();
    const kk = mk6(Kmod, tag, new Set());
    const bank = kk.createProfile({ label: 'Unread ' + tag }, { owner: { kind: 'instance', id: null } });
    const r = { tag };
    const realStart = F.procStart;
    F.procStart = (pid) => (pid === process.pid ? realStart(pid) : null);
    try { await kk.start(bank.id, { why: 'test' }); } catch (e) { r.err = (e.code || '') + ' ' + e.message; } finally { F.procStart = realStart; }
    r.state = (kk.browserOf(bank.id) || {}).state; r.lastError = (kk.browserOf(bank.id) || {}).lastError;
    try { await kk.stop(bank.id).catch(() => { }); } catch { }
    kk.shutdown(); BORN.legEnd('⑥ ' + tag);
    return r;
  };
  {
    const u6 = await launchLeg(K, 'unread');
    ok(u6.state === 'failed' && gateOf(/^launch_failed /.test(u6.err || '')) && verdictOf(/gone right after its launch/.test(u6.lastError || '')), `⑥ r3 LOW 3: a launch whose daemon starttime is unreadable (twice, 50 ms apart) on a machine that reads starttimes is NOT recorded ready — ${u6.state}, "${String(u6.lastError || '').slice(0, 90)}"`, u6);
  }
  {
    const KEY7 = 'bk-0000b603';
    const kk = mk6(K, 'recycled', new Set([KEY7]));
    const pairs7 = [...B.browserEnvFor({ browserKey: KEY7, variant: B.VARIANTS.N, idleMs: 600000 })];
    await kk.ensureEphemeral({ browserKey: KEY7, sessionId: 'sess-7', envPairs: pairs7, sessionName: 'seven' });
    const e7 = kk.ephemeralFor(KEY7);
    const tgt7 = S.streamTargetFor({ browserKey: KEY7, set: kk.setFor(KEY7), profileRef: S.EPHEMERAL_REF, envPairs: pairs7, profiles: kk.list().profiles });
    const realSame = F.sameProcess;
    F.sameProcess = () => false;                                     // the pid is alive but its starttime is ANOTHER process's
    const s1 = log6('stream.log').length;
    let v7; try { v7 = await kk.streamPortFor(tgt7); } finally { F.sameProcess = realSame; }
    const asked7 = log6('stream.log').length - s1;
    ok(gateOf(v7) && !v7.ok && v7.code === 'browser_stopped' && asked7 === 0 && kk.browserOf(e7.profileId).state === 'stopped', `⑥ L4: a RECYCLED pid (alive, another starttime) is not the daemon — the view is refused browser_stopped with ${asked7} stream.log lines and the record is stopped`, { v7, asked7, state: kk.browserOf(e7.profileId).state });
    for (const e of kk.ephemerals()) await kk.stop(e.profileId).catch(() => { });
    kk.shutdown(); BORN.legEnd('⑥ recycled');
  }
  // THE PURE VERDICTS (src/browser-profiles.js), one row each
  {
    const D = '/home/u/.agent-browser/vs-bp-0000aaaa', NS = 'vs-bp-0000aaaa';
    const h = (x) => ({ pid: 77, alive: true, starttime: 500, cmdline: `/opt/chrome --user-data-dir=${D}/ --headless`, dirs: [D + '/'], namespace: null, parentPid: 3557, parentIsDaemon: false, ...x });
    const V = (x) => B.profileLockVerdict({ lock: { host: 'box', pid: 77 }, hostname: 'box', dir: D, minted: true, recorded: null, holder: h({}), ...x });
    const rows = [
      [B.profileLockVerdict({ lock: null, dir: D }).kind, 'free', 'no lock'],
      [V({ holder: { pid: 77, alive: false } }).kind, 'free', 'a stale lock (its pid is gone — Chrome clears it)'],
      [V({ lock: { host: 'other', pid: 77 } }).kind, 'foreign', 'another machine\'s lock'],
      [V({ holder: h({ cmdline: null, dirs: [] }) }).kind, 'foreign', 'an unreadable process (another uid)'],
      [V({ holder: h({ cmdline: '/usr/bin/sleep 600', dirs: [] }) }).kind, 'free', 'a recycled pid that does not name the directory'],
      [V({}).kind, 'foreign', 'r4 MAJOR 2: the directory the keeper minted, NO launch mark — the human\'s Chrome on our directory (r3 said own-orphan: "minted" alone)'],
      [V({}).user, true, 'r4 MAJOR 2: …and its refusal is the one that says it may be the user\'s'],
      [V({ mark: 'bp-0000aaaa', holder: h({ cmdline: `/opt/chrome --user-data-dir=${D}/ --headless --vibespace-keeper=bp-0000aaaa` }) }).kind, 'own-orphan', 'r4: minted + THIS record\'s launch mark (title-rewritten cmdline), no live daemon parent'],
      [V({ mark: 'bp-0000aaaa', holder: h({ cmdline: `/opt/chrome\0--user-data-dir=${D}\0--vibespace-keeper=bp-0000aaaa\0`, dirs: [D] }) }).kind, 'own-orphan', 'r4: …the NUL-separated form, read exactly'],
      [V({ mark: 'bp-0000aaaa', holder: h({ cmdline: `node\0-e\0x("--vibespace-keeper=bp-0000aaaa")\0--user-data-dir=${D}\0`, dirs: [D] }) }).kind, 'foreign', 'r4: a mark merely MENTIONED inside another argument is none'],
      [V({ mark: 'bp-0000aaaa', minted: false, holder: h({ cmdline: `/opt/chrome --user-data-dir=${D}/ --vibespace-keeper=bp-0000aaaa` }) }).kind, 'own-orphan', 'r4: THIS record\'s mark on an ADOPTED directory is proof too (only the keeper writes it)'],
      [V({ mark: 'bp-0000aaaa', holder: h({ cmdline: `/opt/chrome --user-data-dir=${D}/ --vibespace-keeper=bp-0000bbbb` }) }).kind, 'foreign', 'r4: ANOTHER record\'s mark — VibeSpace\'s, not this record\'s'],
      [V({ mark: 'bp-0000aaaa', holder: h({ cmdline: `/opt/chrome --user-data-dir=${D}/ --vibespace-keeper=bp-0000bbbb` }) }).user, undefined, 'r4: …and never called the user\'s'],
      [V({ mark: 'bp-0000aaaa', holder: h({ cmdline: `/opt/chrome --remote-debugging-port=0 --user-data-dir=${D}/` }) }).kind, 'own-orphan', 'r4: the PRE-MARK CLI launch (--remote-debugging-port=0, no mark) on a minted directory'],
      [V({ mark: 'bp-0000aaaa', minted: false, holder: h({ cmdline: `/opt/chrome --remote-debugging-port=0 --user-data-dir=${D}/` }) }).kind, 'foreign', 'r4: …never on a directory VibeSpace did not mint'],
      [V({ mark: 'bp-0000aaaa', holder: h({ cmdline: `/opt/chrome --user-data-dir=${D}/ --vibespace-keeper=bp-0000aaaa`, parentIsDaemon: true, parentPid: 900, daemonPid: 900 }) }).kind, 'foreign', 'r4: marked, but a live daemon (parent or grandparent) still holds it'],
      [V({ minted: false, recorded: { pid: 77, starttime: 500 } }).kind, 'own-orphan', 'the browser recorded at launch (pid + starttime) on a directory VibeSpace never minted'],
      [V({ minted: false, recorded: { pid: 77, starttime: 499 } }).kind, 'foreign', 'a recorded pid with ANOTHER starttime is not that browser (unminted dir)'],
      [V({ minted: false, holder: h({ namespace: NS }) }).kind, 'foreign', 'r3: a namespace in its environment is NO witness (the real binary scrubs it) — an unminted dir stays foreign'],
      [V({ minted: false }).kind, 'foreign', 'a human\'s Chrome on a directory VibeSpace never minted'],
      [V({ holder: h({ parentIsDaemon: true, parentPid: 900 }) }).kind, 'foreign', 'a live browser daemon still holds it (minted dir)'],
      [B.pidLiveness({ alive: false }), 'gone', 'liveness: dead'],
      [B.pidLiveness({ alive: true, sameStart: true, startKnown: true, startReadable: true }), 'ours', 'liveness: the recorded process'],
      [B.pidLiveness({ alive: true, sameStart: false, startKnown: true, startReadable: true }), 'recycled', 'liveness: alive with ANOTHER starttime'],
      [B.pidLiveness({ alive: true, sameStart: false, startKnown: false, startReadable: true }), 'unrecorded', 'r3 LOW 3: liveness: its starttime readable, the record has none — unprovable'],
      [B.pidLiveness({ alive: true, sameStart: false, startKnown: false, startReadable: false }), 'unknown', 'liveness: no starttime readable at all (never guessed gone)'],
    ];
    const bad = rows.filter(([got, want]) => got !== want);
    ok(!bad.length, `⑥ PURE: profileLockVerdict + pidLiveness, ${rows.length} rows (${rows.map((r) => r[2]).join(' · ')})`, bad);
    const rfU = B.profileLockedRefusal({ label: 'Bank', dir: D, verdict: V({ minted: false }) });
    const rfD = B.profileLockedRefusal({ label: 'Bank', dir: D, verdict: V({ holder: h({ parentIsDaemon: true, parentPid: 900 }) }) });
    ok(rfU.code === 'profile_locked' && rfU.holderPid === 77 && gateOf(rfU.error.includes('pid 77')) && gateOf(rfU.error.includes(D)) && !/exit code/.test(rfU.error) && verdictOf(/may be the user's|it may be theirs/.test(rfU.error)), '⑥ PURE: the refusal is `profile_locked`, names the pid and the directory, never the raw exit code — and on a directory VibeSpace never minted says it may be the user\'s', rfU);
    ok(rfD.code === 'profile_locked' && gateOf(rfD.error.includes('pid 77')) && gateOf(/live browser daemon \(pid 900\)/.test(rfD.error)) && !/may be the user's|it may be theirs/.test(rfD.error), '⑥ PURE r3: a minted directory held under a live daemon is refused naming the daemon — never "it may be the user\'s"', rfD);
    const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    // r4 LOW 6: a lock written under ANOTHER hostname names the file and the remedy that exists (a renamed machine)
    // verify r1 (F1): the renamed-machine shape is a lock whose pid is GONE — a pid alive here on the directory is judged by its own facts (the user's browser: refused by name), never by the hostname
    const vh = V({ lock: { host: 'old-pod-abc12', pid: 77 }, holder: { pid: 77, alive: false } });
    const rh = B.profileLockedRefusal({ label: 'Bank', dir: D, verdict: vh });
    ok(vh.kind === 'foreign' && gateOf(rh.error.includes('old-pod-abc12')) && gateOf(rh.error.includes('box')) && gateOf(rh.error.includes(D + '/SingletonLock')) && gateOf(/previous name/.test(rh.error)) && gateOf(/close it there/.test(rh.error)) && gateOf(/rm -f '/.test(rh.error)) && !/held by another browser process/.test(rh.error), '⑥ PURE r4 LOW 6 (re-worded by lane profile-lock-roll): a lock naming another hostname names BOTH hostnames and offers the remedy that exists — close it on that machine, or (that was this machine\'s previous name) the one command that removes <dir>/SingletonLock; a lock this keeper launched under is taken over by itself (test-browser-share-model ④)', rh.error);
    // r4: the launch mark itself — composed into a config's args (a string stays a string, a forged mark dropped), read back
    ok(B.withKeeperMark(undefined, 'bp-1') === '--vibespace-keeper=bp-1' && B.withKeeperMark('--no-sandbox,--vibespace-keeper=bp-evil', 'bp-1') === '--no-sandbox,--vibespace-keeper=bp-1' && B.withKeeperMark('--a\n--b', 'bk-2') === '--a\n--b\n--vibespace-keeper=bk-2' && verdictOf(eq(B.withKeeperMark(['--a', '--vibespace-keeper=x'], 'bk-2'), ['--a', '--vibespace-keeper=bk-2'])), '⑥ PURE r4: withKeeperMark composes the mark into `args` (string / newline string / list), dropping a forged one');
    ok(gateOf(eq(B.keeperMarksOf('/opt/chrome --a --vibespace-keeper=bp-1 --b'), ['bp-1'])) && gateOf(eq(B.keeperMarksOf('n\0--vibespace-keeper=bk-2\0'), ['bk-2'])) && gateOf(eq(B.keeperMarksOf('n\0-e\0x --vibespace-keeper=bk-2\0'), [])) && gateOf(B.launchedByCli('/c --remote-debugging-port=0 --x')) && !B.launchedByCli('/c --remote-debugging-port=9222'), '⑥ PURE r4: keeperMarksOf reads the mark off both cmdline forms (exact on NUL-separated argv); launchedByCli = the CLI\'s --remote-debugging-port=0');
    const V0 = require('../src/browser-verbs.js');
    ok(V0.sanctionedConfig({ user: { args: '--no-sandbox,--vibespace-keeper=bp-forged' } }).config.args === '--no-sandbox' && verdictOf(V0.sanctionedConfig({ user: { args: '--no-sandbox,--vibespace-keeper=bp-forged' } }).dropped.args.includes('--vibespace-keeper=bp-forged')), '⑥ PURE r4: a user / project file cannot carry the mark — sanctionedConfig drops it like every raw switch (only the keeper writes it)');
    ok(gateOf(eq(B.userDataDirsOf('/c --x --user-data-dir=/a/b --y'), ['/a/b'])) && verdictOf(eq(B.userDataDirsOf('/c\0--user-data-dir\0/a/c\0'), ['/a/c'])), '⑥ PURE: userDataDirsOf reads a title-rewritten (space-joined) and a NUL-separated cmdline, both spellings');
    ok(gateOf(eq(B.userDataDirsOf('/c\0--user-data-dir=/a b/c\0'), ['/a b/c'])) && gateOf(eq(B.userDataDirsOf('/c\0--user-data-dir\0/a b/c\0--x\0'), ['/a b/c'])) && verdictOf(eq(B.userDataDirsOf('node\0-e\0spawn(c, ["--user-data-dir=/q"])\0'), [])), '⑥ PURE r3 MINOR 2: a NUL-separated cmdline is parsed EXACTLY — a directory with a space is whole (both spellings), and a flag merely MENTIONED inside another argument is not one');
    ok(gateOf(eq(B.userDataDirsOf('/opt/chrome --headless --user-data-dir=/a b/c --window-size=1', ['/a b/c']), ['/a b/c'])) && gateOf(eq(B.userDataDirsOf('/opt/chrome --user-data-dir=/a b/cd --x', ['/a b/c']), ['/a'])) && verdictOf(eq(B.userDataDirsOf('/opt/chrome --user-data-dir=/a b/c/ --x', ['/a b/c']), ['/a b/c'])), '⑥ PURE r3 MINOR 2: a title-rewritten (space-joined) cmdline names a KNOWN directory with a space whole when the flag ends at a word boundary (a longer path never matches it)');
  }
  // CONTROLS (scripts/mutant-copy.mjs, or a runtime neuter of a PURE export): the pre-fix keeper, one edit each — the legs
  // above can go red
  {
    const M6 = mutantCopies('browser-ephemeral-orphan', REPO);
    const k6src = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    // (1) no orphan handling at all: no reap on a gone daemon, no lock check before a launch
    const k6a = editAnchor(editAnchor(k6src, '  function reapOrphan(rec, seenBy) {\n', '  function reapOrphan(rec, seenBy) { return Promise.resolve(null);\n', "src/server/browser-keeper.js"), '  async function clearProfileLock(p, ns, prev) {\n', '  async function clearProfileLock(p, ns, prev) { return { ok: true };\n', "src/server/browser-keeper.js");
    if (k6a !== k6src && (k6a.match(/return Promise\.resolve\(null\);\n|return \{ ok: true \};\n/g) || []).length >= 2) {
      const ca = await namedLeg(M6.load('src/server/browser-keeper.js', k6a, 'no-orphan'), 'ctl');
      ok(gateOf(ca.orphanAliveAfterKill) && !ca.orphanGoneAfterTick && ca.refused >= 1 && verdictOf(/exit code: 21|launch_failed/.test(ca.restartErr || '')), `⑥ M1 CONTROL: a keeper copy with no orphan rule leaves pid ${ca.chrome} alive after the tick and the relaunch dies on the lock (${ca.refused} exit-21 refusal: ${String(ca.restartErr || '').slice(0, 80)})`, ca);
    } else ok(false, '⑥ M1 CONTROL: the reapOrphan / clearProfileLock anchors were not found in src/server/browser-keeper.js');
    // (2) L4 pre-fix: liveness = 'gone' only (a recycled pid stays ready and the CLI is asked)
    const DG = "  const daemonGone = (rec) => ['gone', 'recycled', 'unrecorded'].includes(livenessOf(rec));";
    const k6b = editAnchor(k6src, DG, "  const daemonGone = (rec) => livenessOf(rec) === 'gone';", "src/server/browser-keeper.js");
    if (k6b !== k6src) {
      const KB = M6.load('src/server/browser-keeper.js', k6b, 'recycled-live');
      const KEY8 = 'bk-0000b604';
      const kk = mk6(KB, 'ctl-recycled', new Set([KEY8]));
      const pairs8 = [...B.browserEnvFor({ browserKey: KEY8, variant: B.VARIANTS.N, idleMs: 600000 })];
      await kk.ensureEphemeral({ browserKey: KEY8, sessionId: 'sess-8', envPairs: pairs8, sessionName: 'eight' });
      const tgt8 = S.streamTargetFor({ browserKey: KEY8, set: kk.setFor(KEY8), profileRef: S.EPHEMERAL_REF, envPairs: pairs8, profiles: kk.list().profiles });
      const realSame = F.sameProcess; F.sameProcess = () => false;
      const s8 = log6('stream.log').length;
      let v8; try { v8 = await kk.streamPortFor(tgt8); } finally { F.sameProcess = realSame; }
      ok(gateOf(v8) && gateOf(v8.ok) && log6('stream.log').length - s8 === 1, `⑥ L4 CONTROL: a keeper copy whose liveness is 'gone' only answers the recycled pid's view and asks the CLI (${log6('stream.log').length - s8} line) — the L4 leg can go red`, v8);
      for (const e of kk.ephemerals()) await kk.stop(e.profileId).catch(() => { });
      kk.shutdown(); BORN.legEnd('⑥ ctl-recycled');
    } else ok(false, '⑥ L4 CONTROL: the daemonGone anchor was not found in src/server/browser-keeper.js');
    // (3) r3 MAJOR 1 (b): the r2 keeper — no re-capture, and the minted-directory witness absent (r2's namespace witness
    //     is dead on a scrubbed chrome): the relaunched chrome outlives the tick and the profile is profile_locked
    const RC = '  function recaptureBrowser(rec, seenBy) {\n', MD = '  function mintedDirOf(p, dir, recorded) {\n';
    // r4: the r2 keeper had no launch MARK either — the new layer is stripped from the old layer's control (else the mark
    // alone proves the relaunched chrome and this control would go green for the wrong reason)
    const MK = '  const markOf = (p) => (p ? (isEph(p) ? p.owner.id : p.id) : null);';
    const k6c = editAnchor(editAnchor(editAnchor(k6src, RC, RC + '    return rec ? rec.browser || null : null;\n', "src/server/browser-keeper.js"), MD, MD + '    return false;\n', "src/server/browser-keeper.js"), MK, '  const markOf = () => null;', "src/server/browser-keeper.js");
    if (k6src.includes(RC) && k6src.includes(MD) && k6src.includes(MK)) {
      const KC = M6.load('src/server/browser-keeper.js', k6c, 'r2-witness');
      const cf = await respawnLeg(KC, 'ctl-relaunch');
      // (r4: the chrome carries a launch mark the neutered copy cannot match, so the refusal names "another VibeSpace browser")
      ok(gateOf(cf.c2AliveAfterKill) && !cf.c2GoneAfterTick && gateOf(/profile_locked/.test(cf.restartErr || '')) && verdictOf(/may be the user's|it may be theirs|another VibeSpace browser/.test(cf.restartErr || '')), `⑥ r3 M1 CONTROL (the r2 keeper): with no re-capture, no minted-directory witness and no mark the relaunched chrome ${cf.c2} outlives the tick and the profile answers profile_locked (${String(cf.restartErr || 'started').slice(0, 90)})`, cf);
      const cb = await noRecLeg(KC, 'ctl-norec');
      ok(!cb.orphanGone && verdictOf(/profile_locked/.test(cb.restartErr || '')), `⑥ r3 M1 CONTROL: …and an unrecorded orphan on the minted directory is refused profile_locked, never ended — the (b) leg can go red`, cb);
    } else ok(false, '⑥ r3 M1 CONTROL: the recaptureBrowser / mintedDirOf anchors were not found in src/server/browser-keeper.js');
    // (4) r3 MAJOR 1 (a): re-capture neutered alone — the tick no longer follows a relaunch, and an ephemeral's relaunched
    //     chrome (a temp dir nobody minted) LEAKS after its daemon's SIGKILL, whichever judge ran
    if (k6src.includes(RC)) {
      const KD = M6.load('src/server/browser-keeper.js', editAnchor(k6src, RC, RC + '    return rec ? rec.browser || null : null;\n', "src/server/browser-keeper.js"), 'no-recapture');
      const cg = await respawnLeg(KD, 'ctl-recapture', { judge: 'tick' });
      ok(cg.recordAfterJudge !== cg.c2, `⑥ r3 M1 (a) CONTROL: a keeper copy with no re-capture keeps the stale record after the tick (${cg.c1} → ${cg.recordAfterJudge}, the live chrome is ${cg.c2})`, cg);
      for (const judge of ['tick', 'start', 'view']) {
        // r4: the scan by the launch mark (LOW 3) is a second layer that ends the relaunched chrome without a re-capture —
        // stripped here, so this control still proves the re-capture's own leg
        const realMB = F.markedBrowsers; F.markedBrowsers = async () => [];
        let ch; try { ch = await ephRespawnLeg(KD, 'ctl-eph-' + judge, judge); } finally { F.markedBrowsers = realMB; }
        ok(gateOf(ch.c2AliveAfterKill) && !ch.c2Gone && !(ch.recorded && ch.recorded.pid === ch.c2), `⑥ r3 M1 (a) CONTROL via ${judge}: …and an ephemeral's relaunched chrome ${ch.c2} LEAKS after its daemon's SIGKILL — the (d2) leg can go red`, ch);
      }
    } else ok(false, '⑥ r3 M1 (a) CONTROL: the recaptureBrowser anchor was not found in src/server/browser-keeper.js');
    // (5) r3 LOW 3 (launch half) pre-fix: the named start's unread-starttime check neutered — the record is `ready` with no identity
    // (r15745: the check judges what answers in the folder by then, as every failed open does, and stands before the record takes the daemon)
    const LC = "      if (info.pid && born == null && F.startsReadable()) { await failedOpen(rec, { ns, dir: p.dir, runDir: runDirN, openAt: openAtN, prev: prevRec, subject: `${profileId}` }); rec.state = 'failed'; rec.endedAt = now(); rec.lastError = unrecordedLaunch(info.pid); commit(); throw namedError('launch_failed', rec.lastError); }";
    if (k6src.includes(LC)) {
      const cu = await launchLeg(M6.load('src/server/browser-keeper.js', editAnchor(k6src, LC, '', "src/server/browser-keeper.js"), 'launch-unread'), 'ctl-unread');
      ok(cu.state === 'ready' && !cu.err, `⑥ r3 LOW 3 CONTROL: a keeper copy without the launch check records the identity-less daemon ${cu.state} — the launch leg can go red`, cu);
    } else ok(false, '⑥ r3 LOW 3 CONTROL: the launch-check anchor was not found in src/server/browser-keeper.js');
    // (6) r4 MAJOR 1: the heal neutered — a named profile whose chrome died stays `ready` with NO browser after the leased
    //     tick, and the lease's next /resolve still carries the DEAD url (every verb "Connection refused" on the real binary)
    const HB = '  function healBrowser(rec, p, seenBy, { force = false } = {}) {\n';
    // r5: the new layer (a lost, unhealed browser is REFUSED `browser_closed` by name — MINOR 2) is stripped from this r4
    // control, else the refusal alone answers the attach and the control would prove nothing about the heal
    const LB = '    if (rec.browserLost) { const p = profile(profileId); return {';
    const noHeal = (src) => editAnchor(editAnchor(src, HB, HB + '    return Promise.resolve(null);\n', "src/server/browser-keeper.js"), LB, '    if (false) { const p = profile(profileId); return {', "src/server/browser-keeper.js");   // its includes() guard below sees a gone anchor, editAnchor a doubled one
    if (k6src.includes(HB) && k6src.includes(LB)) {
      const ch = await healLeg(M6.load('src/server/browser-keeper.js', noHeal(k6src), 'no-heal'), 'ctl-heal', { via: 'tick' });
      ok(!ch.threw && ch.count === 0 && ch.state === 'ready' && verdictOf(String(ch.cdp3 || '').endsWith('-' + ch.c1)), `⑥ r4 MAJOR 1 CONTROL: a keeper copy with no heal leaves ${ch.count} chromes after the leased tick, the record \`${ch.state}\`, and the lease's next /resolve carries the DEAD url (…-${String(ch.cdp3).split('-').pop()}) — the heal legs can go red`, ch);
      const ca2 = await healLeg(M6.load('src/server/browser-keeper.js', noHeal(k6src), 'no-heal-attach'), 'ctl-heal-a', { via: 'attach' });
      ok(!ca2.threw && ca2.count === 0 && verdictOf(String(ca2.cdp3 || '').endsWith('-' + ca2.c1)), `⑥ r4 MAJOR 1 CONTROL: …and an attach alone answers the dead url too (${ca2.count} chromes)`, ca2);
    } else ok(false, '⑥ r4 MAJOR 1 CONTROL: the healBrowser / lost-refusal anchors were not found in src/server/browser-keeper.js');
    // (7) r4 LOW 4: the lock preference neutered (the keeper's lockHeldUnder + browser-facts' browserOfDaemon back to the
    //     shallowest argv match) — the record names the WRAPPER, and the chrome outlives the tick after the daemon's SIGKILL
    const LH = '  function lockHeldUnder(rec, dir) {\n';
    if (k6src.includes(LH)) {
      const realBOD = F.browserOfDaemon;
      const readKids = require('../src/cli-identity.js').readChildPids;
      F.browserOfDaemon = (daemonPid, { dir = null, depth = 2 } = {}) => { let fr = [daemonPid]; const seen = new Set(fr); for (let d = 0; d < depth && fr.length; d++) { const nx = []; for (const p0 of fr) for (const k of (readKids(p0) || []).map(Number)) { if (seen.has(k)) continue; seen.add(k); nx.push(k); const c = F.procCmdline(k); if (!c || /(?:^|[\s\0])--type=/.test(c)) continue; const ds = B.userDataDirsOf(c, dir ? [dir] : []); const pick = dir ? ds.find((x) => B.sameDir(x, dir)) : ds[0]; if (pick) return { pid: k, starttime: F.procStart(k), dir: pick }; } fr = nx; } return null; };
      let cw; try { cw = await wrapLeg(M6.load('src/server/browser-keeper.js', editAnchor(k6src, LH, LH + '    return null;\n', "src/server/browser-keeper.js"), 'no-lock-pref'), 'ctl-wrap'); } finally { F.browserOfDaemon = realBOD; }
      ok(!cw.threw && cw.recorded === cw.helper && !cw.chromeGone, `⑥ r4 LOW 4 CONTROL: with the r3 capture (shallowest argv match) the record names the wrapper ${cw.helper} and the chrome ${cw.chrome} outlives the tick — the LOW 4 leg can go red`, cw);
    } else ok(false, '⑥ r4 LOW 4 CONTROL: the lockHeldUnder anchor was not found in src/server/browser-keeper.js');
    // (8) r4 LOW 5: the launch back on the setting NOW — the ephemeral launches with 300000 while its pairs say 600000
    // 2.369.183: lane P's launchIdle (the same pairs' idle) — the one launch line; the .197 integration: lane headless-fallback added the display fact's env to it
    const IL = '        const r = await rt.launch(null, { idleMs: launchIdle, headed: null, extraEnv: { ...env0, ...rec.display.env } });';
    if (k6src.includes(IL)) {
      const ci = await idleLeg(M6.load('src/server/browser-keeper.js', editAnchor(k6src, IL, '        const r = await rt.launch(null, { idleMs: idleMs(), headed: null, extraEnv: { ...env0, ...rec.display.env } });', "src/server/browser-keeper.js"), 'idle-now'), 'ctl-idle');
      ok(!ci.threw && ci.launchIdle === '300000', `⑥ r4 LOW 5 CONTROL: a keeper copy launching with the setting NOW launches with ${ci.launchIdle} — the LOW 5 leg can go red`, ci);
    } else ok(false, '⑥ r4 LOW 5 CONTROL: the ephemeral launch anchor was not found in src/server/browser-keeper.js');
    // (9) r5 MAJOR 1 (a): the LEDGER neutered — the storm relaunches on EVERY tick and nobody is told
    const BUD = '      const bud = B.healBudgetVerdict({ attempts: L.attempts, now: now() });';
    if (k6src.includes(BUD)) {
      const cs = await stormLeg(M6.load('src/server/browser-keeper.js', editAnchor(k6src, BUD, '      const bud = { ok: true, count: 0, recent: [] };', "src/server/browser-keeper.js"), 'no-ledger'), 'ctl-storm');
      ok(!cs.threw && cs.relaunches >= 5 && cs.rec.closed !== 'browser_unstable' && cs.notices.length === 0, `⑥ r5 MAJOR 1 (a) CONTROL: a keeper copy without the ledger relaunches ${cs.relaunches} times in six ticks (${cs.perTick.join(' ')}) and tells nobody — the storm leg can go red`, cs);
    } else ok(false, '⑥ r5 MAJOR 1 (a) CONTROL: the budget anchor was not found in src/server/browser-keeper.js');
    // (9b) B-47f9: the ledger keeps only the 10-min window (the base) — the slow closer is restarted on every closure, nobody told
    const KEPT = '      noteHeal(rec, { attempts: [...B.healBudgetVerdict({ attempts: B.healLedger(rec.heals).attempts, now: tAsk }).kept, tAsk], failed: null });';
    if (k6src.includes(KEPT)) {
      const csl = await slowLeg(M6.load('src/server/browser-keeper.js', editAnchor(k6src, KEPT, KEPT.replace(').kept,', ').recent,'), "src/server/browser-keeper.js"), 'window-ledger'), 'ctl-slow');
      ok(!csl.threw && csl.relaunches === 14 && csl.rec.closed !== 'browser_unstable' && csl.notices.length === 0, `⑥ B-47f9 CONTROL: a keeper copy whose ledger keeps only the 10-min window relaunches the slow closer ${csl.relaunches} times in 14 ticks (${csl.perTick.join(' ')}) and tells nobody — the slow-closer leg can go red`, csl.threw || null);
    } else ok(false, '⑥ B-47f9 CONTROL: the ledger anchor was not found in src/server/browser-keeper.js');
    // (9c) B-47f9 verify r1 LOW: the journal lines before the fix — the day's ledger length read as the 10-min count
    { const J1 = '(restart ${healTiers(rec)})', J2 = "after ${count} restarts in ${windowMs >= 2 * 3600e3 ? Math.round(windowMs / 3600e3) + ' h' : Math.round(windowMs / 60000) + ' min'} — NOT";
      if (k6src.includes(J1) && k6src.includes(J2)) {
        const cj = await slowLeg(M6.load('src/server/browser-keeper.js', editAnchor(editAnchor(k6src, J1, '(restart ${B.healLedger(rec.heals).attempts.length} of ${B.HEAL_BUDGET} in ${Math.round(B.HEAL_WINDOW_MS / 60000)} min)', "src/server/browser-keeper.js"), J2, 'after ${count} restarts in ${Math.round(windowMs / 60000)} min — NOT', "src/server/browser-keeper.js"), 'journal-old'), 'ctl-journal');
        ok(!cj.threw && !tiersOk(cj) && verdictOf(cj.restarts.some((w) => { const [n, b] = w.split('/'); return Number(n) > Number(b); })), `⑥ B-47f9 verify r1 CONTROL: a keeper copy with the lane's first journal lines says "restart ${(cj.restarts || []).slice(-1)[0]}" and "${cj.unstableLine}" — the journal row can go red`, JSON.stringify({ restarts: cj.restarts, unstableLine: cj.unstableLine }));
      } else ok(false, '⑥ B-47f9 verify r1 CONTROL: the journal anchors were not found in src/server/browser-keeper.js'); }
    // (10) r5 MAJOR 1 (b): the identified-check neutered — a healed chrome that died before its recapture reads as a success
    const WP = '      if (!b) { // r5 MAJOR 1 (b)';
    if (k6src.includes(WP)) {
      const cw = await wipeLeg(M6.load('src/server/browser-keeper.js', editAnchor(k6src, WP, '      if (false) { // r5 MAJOR 1 (b)', "src/server/browser-keeper.js"), 'no-identified-check'), 'ctl-wipe');
      ok(!cw.threw && !cw.t1.closed && !cw.t1.browser && !cw.t1.lost && verdictOf(/^ok /.test(cw.attach1 || '')), `⑥ r5 MAJOR 1 (b) CONTROL: a keeper copy without the identified-check leaves \`${cw.t1.state}\`, no browser, no verdict, and an attach hands out the dead url (${String(cw.attach1).slice(0, 60)}) — the wipe leg can go red`, cw);
    } else ok(false, '⑥ r5 MAJOR 1 (b) CONTROL: the identified-check anchor was not found in src/server/browser-keeper.js');
    // (11) r5 MAJOR 1 (iii): the START's identified-check neutered
    const SB = '      if (!rec.browser && launchEvidenced(p.dir, stamp0)) {';
    if (k6src.includes(SB)) {
      const cb3 = await birthLeg(M6.load('src/server/browser-keeper.js', editAnchor(k6src, SB, '      if (false) {', "src/server/browser-keeper.js"), 'no-start-check'), 'ctl-birth');
      ok(!cb3.threw && gateOf(/^ok /.test(cb3.attach1 || '')) && !cb3.rec1.closed && !cb3.rec1.browser, `⑥ r5 MAJOR 1 (iii) CONTROL: a keeper copy without the start's check records \`${cb3.rec1.state}\` with no browser and no verdict, and the attach hands out the dead url — the start leg can go red`, cb3);
    } else ok(false, '⑥ r5 MAJOR 1 (iii) CONTROL: the start-check anchor was not found in src/server/browser-keeper.js');
    // (12) r5 LOW 4: the retry gate neutered — a failed heal is retried on every tick (the budget then trips)
    const GT = '  const healGated = (rec) => !!(rec && rec.closed && Number.isFinite(rec.closed.retryAt) && now() < rec.closed.retryAt);';
    if (k6src.includes(GT)) {
      const cg4 = await gateLeg(M6.load('src/server/browser-keeper.js', editAnchor(k6src, GT, '  const healGated = () => false;', "src/server/browser-keeper.js"), 'no-gate'), 'ctl-gate');
      ok(!cg4.threw && cg4.a2 > cg4.a1 + 0, `⑥ r5 LOW 4 CONTROL: a keeper copy without the gate asks the binary ${cg4.a2 - cg4.a1} more time(s) in three ticks — the gate leg can go red`, cg4);
    } else ok(false, '⑥ r5 LOW 4 CONTROL: the gate anchor was not found in src/server/browser-keeper.js');
    // (13) r5 LOW 4: the cloak branch neutered — a bare re-ask relaunches a provider-flagged browser as plain chromium
    const CL = '      if (rec.launchFlags === true) {'; // dc-browser-providers (2.369.213): the pre-r4 provider rung is gone with the row's launchFlags
    if (k6src.includes(CL)) {
      const cc5 = await cloakLeg(M6.load('src/server/browser-keeper.js', editAnchor(k6src, CL, '      if (false) {', "src/server/browser-keeper.js"), 'no-cloak-branch'), 'ctl-cloak');
      ok(!cc5.threw && cc5.cdp >= 1 && cc5.chromes === 1, `⑥ r5 LOW 4 CONTROL: a keeper copy without the cloak branch re-asks the binary (${cc5.cdp}) and relaunches it bare (${cc5.chromes} chrome) — the cloak leg can go red`, cc5);
    } else ok(false, '⑥ r5 LOW 4 CONTROL: the cloak anchor was not found in src/server/browser-keeper.js');
    // (14) r5 MINOR 2: the view heals whatever the lease says (r4)
    const VW = "await followRelaunch(recV, 'a view asking for its port', { heal: leasedNow(p.id), force: true });";
    if (k6src.includes(VW)) {
      const cv6 = await viewLeg(M6.load('src/server/browser-keeper.js', editAnchor(k6src, VW, "await followRelaunch(recV, 'a view asking for its port', { heal: true, force: true });", "src/server/browser-keeper.js"), 'view-heals'), 'ctl-view');
      ok(!cv6.threw && cv6.afterView === 1 && gateOf(cv6.view) && verdictOf(cv6.view.ok), `⑥ r5 MINOR 2 CONTROL: a keeper copy whose view heals regardless starts the unleased browser (${cv6.afterView} chrome, port ${cv6.view && cv6.view.port}) — the view leg can go red`, cv6);
    } else ok(false, '⑥ r5 MINOR 2 CONTROL: the view anchor was not found in src/server/browser-keeper.js');
    // (15) r5 LOW 5: every close arms the gate (r4: a refusal re-armed it) — the heal after the human closes waits
    const SC = '  function setClosed(rec, c, { retry = false } = {}) {\n';
    if (k6src.includes(SC)) {
      const cl7 = await lockGateLeg(M6.load('src/server/browser-keeper.js', editAnchor(k6src, SC, SC + '    retry = true;\n', "src/server/browser-keeper.js"), 'refusal-arms'), 'ctl-lockgate');
      ok(!cl7.threw && cl7.cdp === 0 && cl7.chromes.length === 0 && cl7.after.closed === 'profile_locked', `⑥ r5 LOW 5 CONTROL: a keeper copy whose refusal arms the gate does NOT heal on the tick after the human closes (${cl7.chromes.length} chromes, still \`${cl7.after.closed}\`) — the LOW 5 leg can go red`, cl7);
    } else ok(false, '⑥ r5 LOW 5 CONTROL: the setClosed anchor was not found in src/server/browser-keeper.js');
    // (16) r6 MINOR 1: today's order (r5) — the attempt counted BEFORE the ask, so a FAILED ask spends the relaunch budget
    const BO = '      if (!bud.ok) { markUnstable(rec, p, bud.count, seenBy, { windowMs: bud.windowMs }); commit(); return null; }\n'; // B-47f9: the tier's window named
    if (k6src.includes(BO)) {
      const KO = M6.load('src/server/browser-keeper.js', editAnchor(k6src, BO, BO + '      noteHeal(rec, { attempts: [...bud.recent, now()] });\n', "src/server/browser-keeper.js"), 'count-before-ask');
      const cgo = await gateLeg(KO, 'ctl-gate-r6');
      ok(!cgo.threw && gateOf(cgo.ext.some((x) => /:browser_unstable$/.test(x))) && verdictOf(cgo.notices.some((x) => /closed each time/.test(x))), `⑥ r6 MINOR 1 CONTROL: a keeper copy counting the attempt BEFORE the ask turns the gate leg's failed asks into \`browser_unstable\` (${cgo.ext.join(' ')}) with a "closed each time" notice — the gate leg can go red`, cgo);
      const cco = await failCapLeg(KO, 'ctl-failcap');
      ok(!cco.threw && cco.unstableAt !== null && cco.unstableAt <= B.HEAL_BUDGET + 1 && gateOf(/closed each time/.test(cco.rec.text)) && verdictOf(cco.notices.some((x) => /keeps closing/.test(x.text))), `⑥ r6 MINOR 1 CONTROL: …and the cap leg's profile is \`browser_unstable\` after ${cco.unstableAt} failed asks with "closed each time" words (${cco.perTick.join(' ')}) — the cap leg can go red`, cco);
    } else ok(false, '⑥ r6 MINOR 1 CONTROL: the budget-refusal anchor was not found in src/server/browser-keeper.js');
    for (const r of copiesCensus(M6.files, M6.dir, REPO, { minCopies: 17, label: '⑥ ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
  }
  // RUNTIME NEUTERS of the PURE module (the keeper and browser-facts read these exports at call time)
  {
    // r3 MINOR 2 CONTROL: the r2 parse (NULs → spaces, then `\S+`) — the space leg's record is never made and the relaunch dies on the lock
    const realU = B.userDataDirsOf;
    B.userDataDirsOf = (cmdline) => { const out = []; for (const m of String(cmdline == null ? '' : cmdline).replace(/\0/g, ' ').matchAll(/(?:^|\s)--user-data-dir(?:=|\s+)(\S+)/g)) out.push(m[1]); return out; };
    let cs; try { cs = await namedLeg(K, 'ctl-space', HOME6S); } finally { B.userDataDirsOf = realU; }
    ok(!cs.recorded && gateOf(cs.orphanAliveAfterKill) && !cs.orphanGoneAfterTick && (cs.refused >= 1 || verdictOf(/profile_locked|launch_failed/.test(cs.restartErr || ''))), `⑥ r3 MINOR 2 CONTROL: with the r2 parse under a home with a space nothing is recorded, the orphan outlives the tick and the relaunch is refused (${cs.refused} exit-21, ${String(cs.restartErr || '').slice(0, 70)})`, cs);
    // r3 LOW 3 CONTROL: the r2 liveness (no 'unrecorded' rung) keeps the null-starttime record ready and serves its view
    const realL = B.pidLiveness;
    B.pidLiveness = ({ alive, sameStart, startKnown } = {}) => (!alive ? 'gone' : sameStart ? 'ours' : startKnown ? 'recycled' : 'unknown');
    let cl; try { cl = await recycledLeg(K, 'ctl-unrecorded', 'bk-0000b606'); } finally { B.pidLiveness = realL; }
    ok(gateOf(cl.ticks.every((s) => s === 'ready')) && gateOf(cl.vUnrec) && gateOf(cl.vUnrec.ok) && cl.askedUnrec === 1, `⑥ r3 LOW 3 CONTROL: the r2 liveness keeps a null-starttime record ${cl.ticks.join(' → ')} and serves its view (${cl.askedUnrec} ask) — the LOW 3 leg can go red`, cl);
    // r4 MAJOR 2 CONTROL: the r3 rule — "the directory is minted" ALONE makes a holder the keeper's own — ends the human's chrome
    const realV = B.profileLockVerdict;
    B.profileLockVerdict = (a) => { const v = realV(a); return v.kind === 'foreign' && v.user && a.minted ? { kind: 'own-orphan', pid: v.pid, why: 'CONTROL: its --user-data-dir is the directory this keeper created (r3: minted alone)' } : v; };
    let cm; try { cm = await mintedHumanLeg(K, 'ctl-minted'); } finally { B.profileLockVerdict = realV; }
    ok(!cm.threw && gateOf(cm.startedA) && !cm.humanAliveA, `⑥ r4 MAJOR 2 CONTROL: with "minted alone" (the r3 rule) the agent's next start ENDS the human's chrome ${cm.humanPidA} on the minted directory — the (A) leg can go red`, cm);
    ok(!cm.humanAliveB2 || !cm.humanAliveC, `⑥ r4 MAJOR 2 CONTROL: …and the tick after a daemon SIGKILL / stop(idle) end it too (B alive ${cm.humanAliveB2}, C alive ${cm.humanAliveC})`, cm);
    // r5 LOW 3 CONTROL: the pre-mark fallback applied by the profile id (r4) — a record launched WITH the mark ends the
    // hand-launched chrome that copies the binary's --remote-debugging-port=0
    const realV3 = B.profileLockVerdict;
    B.profileLockVerdict = shapeDoor(realV3);   // the shape re-added (主开发 r10136 took it out of the verdict)
    let c8; try { c8 = await premarkLeg('ctl-premark'); } finally { B.profileLockVerdict = realV3; }
    ok(!c8.threw && c8.e1 === 'started' && !c8.alive1, `⑥ r5 LOW 3 CONTROL: with the fallback applied whatever the record says, the marked record's start ENDS the hand-launched chrome ${c8.pre} — the LOW 3 leg can go red`, c8);
    // r4 LOW 3 CONTROL: no scan by the mark — the relaunched chrome in a new temp dir LEAKS after its daemon's SIGKILL
    const realMB = F.markedBrowsers;
    F.markedBrowsers = async () => [];
    let cn; try { cn = await ephRespawnLeg(K, 'ctl-eph-none', 'none'); } finally { F.markedBrowsers = realMB; }
    ok(!cn.threw && gateOf(cn.c2AliveAfterKill) && !cn.c2Gone && !cn.said.some((x) => /kept for the person's End/.test(x)), `⑥ r4 LOW 3 CONTROL: without the scan by the mark the relaunched chrome ${cn.c2} stands UNSEEN (nothing said, nothing kept for an End) — the LOW 3 leg can go red`, cn);
    ok(!cn.threw && cn.end.stood.includes(cn.c2) && cn.end.c2Gone === true, `⑥ B-a2fc CONTROL: that chrome ${cn.c2}, which the keeper never saw, still ran at its leg's end, and the end met it by its own birth and ended it (${cn.end.stood.length} process(es) stood there)`, cn.end);
  }
  BORN.sceneEnd('⑥ the chrome a dead daemon left');
}

// ═══ ⑦ MULTIVIEW PURE: the per-conversation cap + the release after the turn ═══
console.log('— ⑦ MULTIVIEW (design-browser-multiview D4 / B-325a): the per-conversation cap ladder + verdict, the idle-release timing table (PURE)');
{
  const cf = B.conversationCapFor;
  ok(cf({}).cap === 3 && cf({}).origin === 'default', 'no fact ⇒ 3 (default)');
  ok(cf({ setting: 4 }).cap === 4 && cf({ setting: 4 }).origin === 'instance', 'the instance setting');
  ok(cf({ setting: 4, taskGroup: 2 }).cap === 2 && cf({ setting: 4, taskGroup: 2 }).origin === 'task-group', 'a Task Group default beats the setting');
  ok(cf({ setting: 4, taskGroup: 2, explicit: 5 }).cap === 5 && cf({ setting: 4, taskGroup: 2, explicit: 5 }).origin === 'conversation', 'the conversation\'s own value beats both');
  ok(cf({ explicit: 9 }).cap === 6 && cf({ explicit: 0 }).cap === 1 && cf({ explicit: 'x', setting: 'y' }).origin === 'default', 'clamped to 1..6; junk is not a cap');
  const cv = B.conversationCapVerdict;
  ok(cv({ own: 2, cap: 3 }) === null && cv({ own: 0, cap: 1 }) === null, 'below the cap: nothing refused');
  const r3 = cv({ own: 3, cap: 3 });
  ok(gateOf(r3) && r3.code === 'browser_cap' && r3.scope === 'conversation' && r3.own === 3 && r3.cap === 3 && gateOf(/already runs 3 of its 3 browsers/.test(r3.error)) && gateOf(/this conversation's own/.test(r3.error)) && gateOf(/3\/3 chip in the Agent browser window, or Session Properties/.test(r3.remedy)) && r3.holders.length === 0, 'AT the cap: browser_cap, scope conversation, says it is THIS conversation\'s cap and where to raise it — names nobody', r3);
  ok(!/vibespace-browser status|another|session /.test(r3.error), '…the sentence is about this conversation only');
  // the release after the turn — the timing table (releaseMs 3 min)
  const R = (o) => B.idleReleaseVerdict({ releaseMs: 180000, now: 1000000, live: true, ...o });
  const table = [
    [{ live: false, turn: 'idle', idleSince: 0 }, false, null, 'not running'],
    [{ turn: 'running', idleSince: 500000 }, false, null, 'a running turn clears the clock'],
    [{ turn: 'waiting' }, false, null, 'a turn waiting on the user is not over'],
    [{ turn: null }, false, null, 'an unknown turn never releases'],
    [{ turn: 'idle', idleSince: null }, false, 1000000, 'first idle sighting stamps the clock'],
    [{ turn: 'idle', idleSince: 1000000 - 179999 }, false, 1000000 - 179999, '2 min 59.999 s after: kept'],
    [{ turn: 'idle', idleSince: 1000000 - 180000 }, true, 1000000 - 180000, 'exactly 3 min after: released'],
    [{ turn: 'idle', idleSince: 0, takenOver: true }, false, 0, 'the user drives it: never'],
    [{ turn: 'idle', idleSince: 0, watched: true }, false, 0, 'a live view watches it: never'],
    [{ turn: 'idle', idleSince: 0, releaseMs: 0 }, false, 0, 'release off (0): never'],
  ];
  for (const [inp, want, since, name] of table) { const v = R(inp); ok(v.release === want && v.idleSince === since, `idle release: ${name} (${v.why})`, v); }
  ok(B.idleReleaseMs(undefined) === 180000 && B.idleReleaseMs(0) === 0 && B.idleReleaseMs('0') === 0 && B.idleReleaseMs(1000) === 30000 && B.idleReleaseMs(600000) === 600000 && B.idleReleaseMs('junk') === 180000, 'the setting: default 3 min, 0 = never, a 30 s floor, junk ⇒ default');
  ok(B.normalizeRegistry({ caps: { 'bk-0000000a': { cap: 4, at: 1 }, 'nope': { cap: 2 }, 'bk-0000000b': { cap: 'x' } } }).caps['bk-0000000a'].cap === 4 && Object.keys(B.normalizeRegistry({ caps: { 'nope': { cap: 2 }, 'bk-0000000b': { cap: 'x' } } }).caps).length === 0, 'the registry keeps well-formed per-conversation caps only');
  const rg = B.normalizeRegistry({ caps: { 'bk-0000000c': { group: 2, at: 1 }, 'bk-0000000d': { cap: 5, group: 'x' } } }).caps;
  ok(rg['bk-0000000c'].group === 2 && rg['bk-0000000c'].cap === null && rg['bk-0000000d'].cap === 5 && rg['bk-0000000d'].group === null, 'lane P verify (finding 5): an entry may hold only the Task Group default the conversation STARTED with (`group`), beside or without its explicit cap', rg);
}

// ═══ ⑧ MULTIVIEW, the REAL keeper: the cap counts helpers, the release after the turn, a view never starts it ═══
console.log('— ⑧ MULTIVIEW: the real keeper — the per-conversation cap (helpers count, a raised cap admits; a Task Group default stamped at start, never read live), the release after the turn (kept while driven / watched), a view never starts a browser (released ephemeral, stopped attachment, a conversation with no browser yet — only `session info` asked), the next verb restarts it; three patched-copy controls (lane P verify)');
{
  const KEY_R = 'bk-000000a1';
  live.add(KEY_R);
  let OFF = 0;
  const facts = { [KEY_R]: { turn: 'running', taskGroupCap: null } };
  const set5 = { 'browser.idleTimeoutMs': 600000, 'browser.idleReleaseAfterTurnMs': 180000 };
  let groupCapNow = null; // lane P verify (finding 5): the Task Group's default as the CREATE asks it (the keeper's taskGroupCap fact)
  const k5 = mkKeeper({ serverSetting: (x) => set5[x], now: () => Date.now() + OFF, tickMs: 3600e3, conversationFacts: (bk) => facts[bk] || { turn: null, taskGroupCap: null }, taskGroupCap: () => groupCapNow });
  const pR = pairsFor(KEY_R);
  const e0 = await k5.ensureEphemeral({ browserKey: KEY_R, sessionId: 'sess-r', envPairs: pR, sessionName: 'r' });
  ok(e0.browser.state === 'ready', 'the conversation\'s own browser starts');
  const kidPairs = (h) => B.childPairsOver(pR, B.childEnvFor({ childKey: h, parentVariant: 'N' }));
  const h1 = k5.newChild({ browserKey: KEY_R }).handle, h2 = k5.newChild({ browserKey: KEY_R }).handle, h3 = k5.newChild({ browserKey: KEY_R }).handle;
  await k5.ensureEphemeral({ browserKey: h1, sessionId: 'sess-r', envPairs: kidPairs(h1), sessionName: 'r · child 1' });
  await k5.ensureEphemeral({ browserKey: h2, sessionId: 'sess-r', envPairs: kidPairs(h2), sessionName: 'r · child 2' });
  ok(k5.ownLive(KEY_R) === 3 && k5.capFor(KEY_R).cap === 3 && k5.capFor(KEY_R).origin === 'default', 'own + two helpers = 3 of the default 3 (helpers count toward their conversation)');
  const before5 = launches().length;
  const eCap = await threw(() => k5.ensureEphemeral({ browserKey: h3, sessionId: 'sess-r', envPairs: kidPairs(h3), sessionName: 'r · child 3' }));
  ok(gateOf(eCap) && eCap.code === 'browser_cap' && eCap.scope === 'conversation' && eCap.capOwn === 3 && eCap.capOf === 3 && gateOf(/this conversation's own/.test(eCap.message)) && launches().length === before5, 'a THIRD helper\'s browser is refused with THIS conversation\'s cap (scope conversation) — nothing launched', eCap && eCap.message);
  const st5 = k5.statusFor(KEY_R);
  ok(gateOf(st5.cap) && st5.cap.own === 3 && st5.cap.cap === 3 && st5.cap.origin === 'default' && st5.cap.explicit === null && gateOf(st5.cap.machine) && gateOf(Number.isInteger(st5.cap.machine.used)) && st5.cap.machine.cap === 6, 'statusFor carries the chip: own/cap + origin + the machine\'s count (a separate fact)', st5.cap);
  ok(st5.children.length === 3 && st5.children.filter((c) => c.browser && c.browser.state === 'ready').length === 2 && st5.children.find((c) => c.handle === h3).browser.state === 'not-started', 'each helper handle carries ITS browser\'s state (the refused third: recorded, never started)', st5.children);
  const rows5 = S.browserListFor(st5);
  ok(rows5.map((r) => r.kind).join() === 'ephemeral,child,child,child' && rows5.filter((r) => r.state === 'idle').length === 3 && rows5.find((r) => r.ref === h3).state === 'released', 'the strip\'s list: the own browser + three helper rows (two live, one never started = hollow)', rows5);
  // lane P verify (finding 5, 2026-09-26): a Task Group's default is where a conversation STARTS (the browserProfileId
  // precedent) — one that appears while the conversation RUNS never changes it (a live read refused a running agent's
  // next browser mid-turn the moment its group was bound or edited)
  facts[KEY_R].taskGroupCap = 2; groupCapNow = 2;
  ok(k5.capFor(KEY_R).cap === 3 && k5.capFor(KEY_R).origin === 'default', 'a Task Group default set AFTER the conversation started does not change its cap (nothing is read live off the group)', k5.capFor(KEY_R));
  const stamp1 = typeof k5.stampGroupCap === 'function' ? k5.stampGroupCap(KEY_R, { cwd: '/w' }) : null;
  ok(gateOf(stamp1) && stamp1.cap === 2 && stamp1.origin === 'task-group' && k5.capFor(KEY_R).cap === 2 && k5.capFor(KEY_R).origin === 'task-group' && k5.capOf(KEY_R) === null, 'the conversation\'s next START (a create / a resume — the same key) stamps the group\'s default once: origin task-group, never an explicit value', stamp1);
  groupCapNow = 5; if (typeof k5.stampGroupCap === 'function') k5.stampGroupCap(KEY_R, { cwd: '/w' });
  ok(k5.capFor(KEY_R).cap === 2 && k5.capFor(KEY_R).origin === 'task-group', '…and a later edit of the group never re-stamps a conversation that has its default (a resume keeps what it started with)', k5.capFor(KEY_R));
  groupCapNow = null;
  const sc = k5.setCap(KEY_R, 4);
  ok(sc.cap === 4 && sc.origin === 'conversation' && sc.explicit === 4 && k5.capOf(KEY_R) === 4 && k5.capOf(h1) === 4, 'setCap: the conversation\'s own value (its helpers read the parent\'s)');
  const e4 = await k5.ensureEphemeral({ browserKey: h3, sessionId: 'sess-r', envPairs: kidPairs(h3), sessionName: 'r · child 3' });
  ok(e4.browser.state === 'ready' && k5.ownLive(KEY_R) === 4, '…and the raised cap admits the fourth');
  ok((await threw(() => k5.setCap(KEY_R, 'lots'))).code === 'bad-request' && k5.setCap(KEY_R, null).origin === 'task-group', 'a junk cap is refused; null goes back to the default (here the group\'s)');
  const k5b = mkKeeper({ serverSetting: (x) => set5[x], tickMs: 3600e3, conversationFacts: () => ({}) });
  ok(k5b.capOf(KEY_R) === null, 'a cleared cap is gone from the store');
  k5.setCap(KEY_R, 5); const k5c = mkKeeper({ serverSetting: (x) => set5[x], tickMs: 3600e3 });
  ok(k5c.capOf(KEY_R) === 5, 'an explicit cap is kept per CONVERSATION in the registry (a resume carries the same key ⇒ the same cap)');
  // ─ the release after the turn
  const idOf = (key) => k5.ephemeralFor(key).profileId;
  const own = idOf(KEY_R);
  k5.sweepIdleReleases(Date.now() + OFF);
  ok(k5.browserOf(own).state === 'ready', 'a RUNNING turn: nothing released');
  facts[KEY_R].turn = 'idle';
  k5.sweepIdleReleases(Date.now() + OFF);
  OFF += 170000; k5.sweepIdleReleases(Date.now() + OFF);
  ok(k5.browserOf(own).state === 'ready', '2 min 50 s after the turn ended: kept');
  k5.noteViewers(KEY_R, null, 1); k5.noteViewers(h2, null, 1);
  const tk = k5.takeover({ browserKey: h1, profileId: null, viewerId: 7, sessionId: 'sess-r' });
  ok(verdictOf(tk.ok), 'the user takes over helper 1\'s browser; live views watch the own browser and helper 2\'s');
  // a release is a fire-and-forget stop: every state below is read after the stops THIS sweep started settled (the
  // sweep returns them — the 2.369.187 mirror red's sample rule), never after a poll window on one of them
  const settleRel = (rels) => Promise.race([Promise.all(rels.map((r) => r.settled)).then(() => 'settled'), new Promise((r) => setTimeout(() => r('timeout'), 30000))]);
  OFF += 20000; const rel3 = k5.sweepIdleReleases(Date.now() + OFF);
  const rel3Settled = await settleRel(rel3);
  ok(rel3Settled === 'settled' && rel3.map((r) => r.profileId).join() === idOf(h3) && k5.browserOf(idOf(h3)).state === 'stopped' && k5.browserOf(idOf(h3)).stoppedBy === 'turn-idle', 'past 3 min: helper 3\'s browser (nobody on it) is RELEASED — the one release that sweep started', { rel: rel3.map((r) => r.profileId), rec: k5.browserOf(idOf(h3)) });
  ok(k5.browserOf(own).state === 'ready' && k5.browserOf(idOf(h2)).state === 'ready', '…the WATCHED ones are kept (the browser the user looks at is never taken away)');
  ok(k5.browserOf(idOf(h1)).state === 'ready', '…and the one the user DRIVES is kept');
  k5.noteViewers(KEY_R, null, 0);
  const relOwn = k5.sweepIdleReleases(Date.now() + OFF);
  const relOwnSettled = await settleRel(relOwn);
  const recOwn = k5.browserOf(own);
  ok(relOwnSettled === 'settled' && relOwn.map((r) => r.profileId).join() === own && recOwn.state === 'stopped' && recOwn.stoppedBy === 'turn-idle' && gateOf(/released after the turn ended/.test(recOwn.note || '')) && !recOwn.lastError, 'the view closed: the own browser is RELEASED at the next sweep (stopped by turn-idle, no error)', { rel: relOwn.map((r) => r.profileId), rec: recOwn });
  ok(gateOf(k5._reg().profiles.some((x) => x.id === own)) && verdictOf(k5._reg().leases.some((l) => l.profileId === own)), '…the record and its lease stay (the tab stays, hollow)');
  const row = S.browserListFor(k5.statusFor(KEY_R)).find((r) => r.ref === S.EPHEMERAL_REF);
  ok(gateOf(row) && row.state === 'released', 'the strip row reads RELEASED (hollow — "the next command starts it again")', row);
  const launchesBefore = launches().length;
  const vp = await k5.streamPortFor({ ok: true, kind: 'ephemeral', sessionName: 'vs-' + KEY_R, envPairs: pR });
  ok(!vp.ok && vp.code === 'browser_stopped' && launches().length === launchesBefore, 'a LIVE VIEW of the released browser is refused browser_stopped (2.369.183: lane H\'s one code for a browser a view will not start) — the view never starts it', vp);
  const hNew = k5.newChild({ browserKey: KEY_R }).handle;
  const vNew = await k5.streamPortFor({ ok: true, kind: 'child', handle: hNew });
  ok(!vNew.ok && vNew.code === 'no-browser' && vNew.state === 'not-started', 'lane P verify: a helper that has not opened its browser yet is no-browser / not-started (the view draws it hollow and waits)', vNew);
  const vc = await k5.streamPortFor({ ok: true, kind: 'child', handle: h2 });
  ok(gateOf(vc.ok) && verdictOf(Number.isInteger(vc.port)), 'a live helper\'s browser has a port (under ITS OWN recorded pairs)', vc);
  const again = await k5.ensureEphemeral({ browserKey: KEY_R, sessionId: 'sess-r', envPairs: pR, sessionName: 'r' });
  ok(again.browser.state === 'ready' && launches().length === launchesBefore + 1 && again.profile.id === own, 'the NEXT VERB starts it again — the same record');
  // ─ lane P verify (finding 1, 2026-09-26): a view never STARTS a stopped ATTACHMENT's browser either — P2's
  //   "viewing a held lease starts it" contradicted the owner's law and the hollow dot's own words
  const nR = k5.createProfile({ label: 'Second profile R' }, { owner: { kind: 'instance', id: null } });
  await k5.attach({ profileId: nR.id, browserKey: KEY_R, sessionId: 'sess-r' });
  await k5.stop(nR.id);
  const lbA = launches().length;
  const tA = S.streamTargetFor({ browserKey: KEY_R, set: k5.setFor(KEY_R), profileRef: nR.id, envPairs: pR, profiles: k5.list().profiles });
  const vA = await k5.streamPortFor(tA);
  ok(gateOf(tA.ok) && tA.kind === 'attachment' && !vA.ok && vA.code === 'browser_stopped' && launches().length === lbA && !B.isLiveBrowser(k5.browserOf(nR.id)), 'a LIVE VIEW of a STOPPED attachment is refused browser_stopped — the view never starts it (no launch)', { vA, launched: launches().length - lbA });
  ok(gateOf(k5._reg().leases.some((l) => l.profileId === nR.id && l.browserKey === KEY_R)) && gateOf(/Second profile R/.test(String(vA.error))) && !/sess-|bk-/.test(String(vA.error)), '…the lease stays, and the sentence names this profile only (no key, no session)', vA.error);
  await k5.attach({ profileId: nR.id, browserKey: KEY_R, sessionId: 'sess-r' });
  ok(gateOf(B.isLiveBrowser(k5.browserOf(nR.id))) && launches().length === lbA + 1, 'the next COMMAND on it (an attach) starts it — one launch');
  const vA2 = await k5.streamPortFor(tA);
  ok(gateOf(vA2.ok) && gateOf(Number.isInteger(vA2.port)) && launches().length === lbA + 1, '…and the view then has its port with no further launch', vA2);
  await k5.stop(nR.id).catch(() => { });
  // ─ lane P verify (finding 2, 2026-09-26): the DEFAULT target of a conversation that has not opened its browser yet
  //   (no record) never runs `stream status` under its pairs — the real 0.38.1 SPAWNS a background daemon for it
  //   (measured: `stream status --json` in an empty socket dir ⇒ port + `session info` active:true, a live
  //   agent-browser process nobody recorded). Only the launch-free `session info` is asked.
  {
    const calls2 = []; let daemonUp = false;
    const stubRt = new Proxy({}, { get: (_t, name) => (name === 'then' ? undefined : async () => { calls2.push(String(name)); if (name === 'info') return { ok: true, active: daemonUp, pid: daemonUp ? 4242 : null, socketDir: null }; if (name === 'streamPort') return { ok: true, port: 24242, error: null }; return { ok: false }; }) });
    const DATA2 = path.join(ROOT, 'data-noview'); fs.mkdirSync(DATA2, { recursive: true });
    const k6 = K.create({ ...socketPlaces(), dataDir: DATA2, homeDir: fakeHome, env: () => rtEnv, runtime: stubRt, facts: F.createBrowserFacts({ env: rtEnv }), log: { log() { }, warn() { } }, install: false, tickMs: 3600e3 });
    const KEY_N = 'bk-000000a4', pN = pairsFor(KEY_N);
    const streamCalls = () => calls2.filter((c) => /^stream/.test(c)).length;
    const vn = await k6.streamPortFor({ ok: true, kind: 'ephemeral', sessionName: 'vs-' + KEY_N, envPairs: pN });
    ok(!vn.ok && vn.code === 'no-browser' && vn.state === 'not-started' && streamCalls() === 0, 'a live view of a conversation with NO browser yet: no-browser (not-started) — `stream status` never ran', { vn, calls2 });
    ok(verdictOf(calls2.every((c) => c === 'info')), '…the only question asked is the launch-free `session info`', calls2);
    daemonUp = true;
    const vd = await k6.streamPortFor({ ok: true, kind: 'ephemeral', sessionName: 'vs-' + KEY_N, envPairs: pN });
    ok(gateOf(vd.ok) && vd.port === 24242 && !calls2.includes('launch'), 'a daemon ALREADY running under those pairs (an escaped command, a pre-C3 session) is shown — never started by the view', { vd, calls2 });
    k6.shutdown();
  }
  // NEGATIVE CONTROLS (lane P verify, patched copies of the keeper — ONE guard reverted each, the tree never written):
  // every leg above goes red on its own when its guard is gone
  {
    const MK = mutantCopies('browser-ephemeral-multiview', REPO);
    const ksrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    // 2.369.183: the attachment guard is lane H's (naive study 2 finding 3) — P's own copy of it merged into it
    const G1 = "    if (!reg.browsers[p.id] || reg.browsers[p.id].state !== 'ready') return { ok: false, port: null, code: 'browser_stopped', state: reg.browsers[p.id] ? reg.browsers[p.id].state : 'not-started', error: `\"${p.label}\"'s browser is not running — the agent's next browser command starts it again, and this view reconnects then` };\n";
    const G2 = "        if (!info || !info.active || info.silent) return { ok: false, port: null, code: 'no-browser', state: 'not-started', error: 'this conversation has not opened its browser yet — its next command starts it' };\n";
    const G3 = 'taskGroup: groupCapOf(bk), setting:';
    ok(gateOf(ksrc.includes(G1)) && gateOf(ksrc.includes(G2)) && verdictOf(ksrc.includes(G3)), 'NEGATIVE CONTROL setup: the three guards are found in src/server/browser-keeper.js');
    const mk = (src, tag, extra) => MK.load('src/server/browser-keeper.js', src, tag).create({ ...socketPlaces(), homeDir: fakeHome, env: () => rtEnv, broadcast: null, serverSetting: (x) => settings[x], getTelemetry: () => null, liveKeys: () => live, facts: F.createBrowserFacts({ env: rtEnv }), log: { log() { }, warn() { }, error() { } }, install: false, tickMs: 3600e3, ...extra });
    if (ksrc.includes(G1)) {
      const D1 = path.join(ROOT, 'data-ctl-1'); fs.mkdirSync(D1, { recursive: true });
      const kc1 = mk(ksrc.replace(G1, ''), 'view-starts-attachment', { dataDir: D1, runtime: F.createBrowserRuntime({ env: rtEnv }) });
      const pc = kc1.createProfile({ label: 'Control profile' }, { owner: { kind: 'instance', id: null } });
      await kc1.attach({ profileId: pc.id, browserKey: KEY_R, sessionId: 'sess-r' }); await kc1.stop(pc.id);
      const lb = launches().length;
      const v = await kc1.streamPortFor(S.streamTargetFor({ browserKey: KEY_R, set: kc1.setFor(KEY_R), profileRef: pc.id, envPairs: pR, profiles: kc1.list().profiles }));
      // (no start() is left in streamPortFor since lane H — without the guard the view is not refused BY NAME: the leg's predicate is red on it)
      ok(!(!v.ok && v.code === 'browser_stopped' && launches().length === lb), 'NEGATIVE CONTROL (finding 1): without the guard a view of the stopped attachment is not refused browser_stopped by name — the leg\'s predicate is red on it', { v, launched: launches().length - lb });
      await kc1.stop(pc.id).catch(() => { }); kc1.shutdown();
    }
    if (ksrc.includes(G2)) {
      const calls3 = [];
      const stub3 = new Proxy({}, { get: (_t, name) => (name === 'then' ? undefined : async () => { calls3.push(String(name)); if (name === 'info') return { ok: true, active: false, pid: null }; if (name === 'streamPort') return { ok: true, port: 24243, error: null }; return { ok: false }; }) });
      const D2 = path.join(ROOT, 'data-ctl-2'); fs.mkdirSync(D2, { recursive: true });
      const kc2 = mk(ksrc.replace(G2, ''), 'view-asks-stream-status', { dataDir: D2, runtime: stub3 });
      const v = await kc2.streamPortFor({ ok: true, kind: 'ephemeral', sessionName: 'vs-bk-000000a4', envPairs: pairsFor('bk-000000a4') });
      ok(gateOf(v.ok) && verdictOf(calls3.includes('streamPort')), 'NEGATIVE CONTROL (finding 2): without the guard the view asks `stream status` for a conversation with no browser — the leg\'s predicate is red on it', calls3);
      kc2.shutdown();
    }
    if (ksrc.includes(G3)) {
      const D3 = path.join(ROOT, 'data-ctl-3'); fs.mkdirSync(D3, { recursive: true });
      const kc3 = mk(ksrc.replace(G3, 'taskGroup: groupCapOf(bk) ?? (convFacts(bk).taskGroupCap ?? null), setting:'), 'group-cap-live', { dataDir: D3, runtime: F.createBrowserRuntime({ env: rtEnv }), conversationFacts: () => ({ turn: 'running', taskGroupCap: 2 }) });
      ok(kc3.capFor(KEY_R).cap === 2 && kc3.capFor(KEY_R).origin === 'task-group', 'NEGATIVE CONTROL (finding 5): a keeper that reads the group LIVE changes a running conversation\'s cap — the leg\'s predicate is red on it', kc3.capFor(KEY_R));
      kc3.shutdown();
    }
    for (const r of copiesCensus(MK.files, MK.dir, REPO, { label: 'multiview controls: ' })) ok(verdictOf(r.pass), r.name, r.detail);
  }
  k5.handback({ browserKey: h1, profileId: null, viewerId: 7, cause: 'explicit' });
  for (const e of k5.ephemerals()) await k5.stop(e.profileId).catch(() => { });
  k5.shutdown(); k5b.shutdown(); k5c.shutdown();
  live.delete(KEY_R);
  BORN.sceneEnd('⑧ the cap and the release after the turn');
}

// ═══ ⑧ r2 (lane P verify r2, 2026-09-26): a TERMINAL session's browser is never released on a turn it cannot read (F1);
//     a view waits for the launch it arrived during (F2) ═══
console.log('— ⑧ r2: the release needs a KNOWN turn (the wiring\'s own facts: a terminal session publishes none ⇒ kept; a chat session\'s ended turn ⇒ released), and a live view picked up mid-launch asks `stream status` only after `open` ended (own / helper / attachment); a patched-copy control each');
{
  const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
  const waitFor = async (pred, ms = 3000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await sleepMs(25); } return pred(); };
  const kidPairsOf = (parentPairs, h) => B.childPairsOver(parentPairs, B.childEnvFor({ childKey: h, parentVariant: 'N' }));
  const setR2 = { 'browser.idleTimeoutMs': 600000, 'browser.idleReleaseAfterTurnMs': 180000 };
  // ─ F1: the keeper is driven with the WIRING'S OWN `conversationFacts` (src/server/mounts-plugins-wiring.js, lifted
  //   verbatim and evaluated over a Map of sessions with the wiring's own `require`) — never a restatement of it
  const WIRING = path.join(REPO, 'src/server/mounts-plugins-wiring.js');
  const WSRC = fs.readFileSync(WIRING, 'utf8');
  const liftFacts = (src) => { const m = /\n( +)conversationFacts: (\(bk\) => \{[\s\S]*?\n\1\}),\n/.exec(src); return m ? m[2] : null; };
  const factsOf = (text, sessions) => new Function('activeSessions', 'require', `return (${text});`)(sessions, createRequire(WIRING));
  const GATE = 'TF.turnKnown(s) ? TF.turnOf(s) : null';
  const lifted = liftFacts(WSRC);
  ok(!!lifted && verdictOf(lifted.includes(GATE)), 'F1 setup: the wiring\'s conversationFacts is found and answers through turnKnown', lifted);
  // THE SAMPLE (the 2.369.187 mirror red, a 2-vCPU runner): a release is a fire-and-forget `stop()` whose record reads
  // `ready` until its `close --all`, the daemon's exit and the orphan reap have run (≥ one 100 ms pid poll), and the old
  // sample was taken at the FIRST stop observed — the runner finished the own browser's stop first and read the
  // helper's, started by the SAME t+181 s sweep and still in flight, as "kept" ({own stopped, helper ready}). Both
  // clocks were identical by construction (both `turnIdleSince` stamps = the first sweep's own `t`); what raced was
  // the sample against the second stop. Now each sweep RETURNS the releases it started and the sample is taken after
  // every one of them settled — a deadline (30 s) only for a stop that never ends, never a sample instant; and the
  // "kept" legs read the sweep's own decision (it released nothing of theirs), not a window with nothing observed.
  const SETTLE_MS = 30000;
  const settle = (rels) => Promise.race([Promise.all(rels.map((r) => r.settled)).then(() => 'settled'), sleepMs(SETTLE_MS).then(() => 'timeout')]);
  const runF1 = async (factsText, tag, { holdHelperClose = false } = {}) => {
    const KEY_T = 'bk-000000b1', KEY_C = 'bk-000000b2';
    for (const x of [KEY_T, KEY_C]) live.add(x);
    const DD = path.join(ROOT, 'data-r2-' + tag); fs.mkdirSync(DD, { recursive: true });
    const sessions = new Map([
      ['sess-t', { mode: 'terminal', _browserKey: KEY_T, name: 'terminal agent' }],
      ['sess-c', { mode: 'chat', _browserKey: KEY_C, _isStreaming: true, name: 'chat agent' }],
    ]);
    let OFF = 0;
    // THE RUNNER'S ORDER BY CONSTRUCTION (`holdHelperClose`): the helper's `close --all` is HELD until the pre-fix
    // sample has been read — its release is started by the t+181 s sweep and cannot finish before the own's, on any
    // machine at any load (a 2-vCPU runner finished it later by scheduling luck)
    const realRt = F.createBrowserRuntime({ env: rtEnv });
    let openHelperClose = () => { };
    const helperHeld = holdHelperClose ? new Promise((r) => { openHelperClose = r; }) : null;
    const closes = [];
    const rt = { ...realRt, closeAll: async (ns, o) => { const who = String((o && o.extraEnv && o.extraEnv.AGENT_BROWSER_SESSION) || ''); if (helperHeld && /\.\d+$/.test(who)) await helperHeld; const r = await realRt.closeAll(ns, o); closes.push({ who, at: Date.now() }); return r; } };
    const kk = mkKeeper({ dataDir: DD, serverSetting: (x) => setR2[x], now: () => Date.now() + OFF, tickMs: 3600e3, conversationFacts: factsOf(factsText, sessions), runtime: rt });
    const pT = pairsFor(KEY_T), pC = pairsFor(KEY_C);
    await kk.ensureEphemeral({ browserKey: KEY_T, sessionId: 'sess-t', envPairs: pT, sessionName: 't' });
    const hT = kk.newChild({ browserKey: KEY_T }).handle;
    await kk.ensureEphemeral({ browserKey: hT, sessionId: 'sess-t', envPairs: kidPairsOf(pT, hT), sessionName: 't · child 1' });
    await kk.ensureEphemeral({ browserKey: KEY_C, sessionId: 'sess-c', envPairs: pC, sessionName: 'c' });
    const id = (k0) => kk.ephemeralFor(k0).profileId;
    const st = (k0) => { const b = kk.browserOf(id(k0)); return { state: b.state, stoppedBy: b.stoppedBy || null }; }; // a SNAPSHOT (browserOf is the live record)
    const nameOf = { [id(KEY_T)]: 'own', [id(hT)]: 'helper', [id(KEY_C)]: 'chat' };
    const names = (rels) => rels.map((r) => nameOf[r.profileId] || r.profileId).sort();
    const sweep = () => kk.sweepIdleReleases(Date.now() + OFF); // → the releases THIS sweep started
    const r0 = sweep(); OFF += 170000; const r170 = sweep(); OFF += 11000; const r181 = sweep(); // t, t+170 s, t+181 s — the verifier's timeline
    let preFixSample = null;
    if (holdHelperClose) {
      // the PRE-FIX sample, kept as the construction's own control: the first stop observed (its 1.5 s window widened
      // to a deadline — the own's stop is not held, so it ends; the helper's cannot end before the hold opens)
      await waitFor(() => [KEY_T, hT, KEY_C].some((k0) => st(k0).state === 'stopped'), SETTLE_MS);
      preFixSample = { own: st(KEY_T), helper: st(hT), chat: st(KEY_C) };
      openHelperClose();
    }
    const settled181 = await settle([...r0, ...r170, ...r181]);
    const at181 = { own: st(KEY_T), helper: st(hT), chat: st(KEY_C), released: { t: names(r0), t170: names(r170), t181: names(r181) }, settled: settled181 };
    // the POSITIVE control: the chat session's turn ENDS ⇒ released 3 min later (its turn is a fact the wiring can read)
    sessions.get('sess-c')._isStreaming = false;
    const a0 = sweep(); OFF += 181000; const a181 = sweep();
    const settledAfter = await settle([...a0, ...a181]);
    const after = { own: st(KEY_T), helper: st(hT), chat: st(KEY_C), released: { t: names(a0), t181: names(a181) }, settled: settledAfter };
    const closeOrder = closes.map((c) => (/\.\d+$/.test(c.who) ? 'helper' : c.who === 'vs-' + KEY_T ? 'own' : c.who === 'vs-' + KEY_C ? 'chat' : c.who));
    for (const e of kk.ephemerals()) await kk.stop(e.profileId).catch(() => { });
    kk.shutdown();
    for (const x of [KEY_T, KEY_C]) live.delete(x);
    return { at181, after, preFixSample, closeOrder };
  };
  const none = (rel) => Object.values(rel).every((xs) => xs.length === 0);
  if (lifted) {
    const r = await runF1(lifted, 'f1');
    ok(r.at181.settled === 'settled' && gateOf(none(r.at181.released)) && r.at181.own.state === 'ready' && r.at181.helper.state === 'ready', 'F1: a TERMINAL session (its mode publishes no turn facts) — its browser AND its helper\'s are KEPT 3 min 1 s after the last verb (the turn is unknown, never idle): the t / t+170 s / t+181 s sweeps release nothing', r.at181);
    ok(r.at181.chat.state === 'ready' && !r.at181.released.t181.includes('chat'), 'F1: a CHAT session mid-turn (_isStreaming) is kept', r.at181.chat);
    ok(r.after.settled === 'settled' && r.after.released.t181.join() === 'chat' && r.after.chat.state === 'stopped' && r.after.chat.stoppedBy === 'turn-idle', 'F1 POSITIVE CONTROL: the chat session\'s turn ENDS ⇒ the sweep 3 min later releases it (stopped by turn-idle, sampled after its stop settled) — the same facts, the same sweep', r.after);
    ok(r.after.own.state === 'ready' && r.after.helper.state === 'ready' && !r.after.released.t.concat(r.after.released.t181).some((x) => x === 'own' || x === 'helper'), 'F1: …and the terminal session\'s browsers are still kept (never released on a turn the keeper cannot read)', r.after);
    // NEGATIVE CONTROL (the wiring text in memory, the gate reverted — the pre-fix answer `{ turn: turnOf(s) }`):
    const pre = lifted.replace(GATE, 'TF.turnOf(s)');
    const released181 = (x) => x.at181.settled === 'settled' && x.at181.released.t.length === 0 && x.at181.released.t170.length === 0 && x.at181.released.t181.join() === 'helper,own'
      && x.at181.own.state === 'stopped' && x.at181.own.stoppedBy === 'turn-idle' && x.at181.helper.state === 'stopped' && x.at181.helper.stoppedBy === 'turn-idle' && x.at181.chat.state === 'ready';
    const rc = await runF1(pre, 'f1-ctl');
    ok(pre !== lifted && verdictOf(released181(rc)), 'F1 NEGATIVE CONTROL: conversationFacts answering turnOf unconditionally releases the terminal session\'s own browser and its helper\'s at t+181 s MID-WORK — the t+181 s sweep (never an earlier one) releases both, both stopped by turn-idle once their stops settled (the chat one mid-turn kept) — the legs above are red on it', rc.at181);
    // THE 2.369.187 MIRROR RED, CONSTRUCTED: the same control with the helper's release held in flight past the own's
    const rs = await runF1(pre, 'f1-ctl-slow', { holdHelperClose: true });
    const ps = rs.preFixSample || {};
    ok(gateOf(ps.own) && ps.own.state === 'stopped' && ps.own.stoppedBy === 'turn-idle' && ps.helper.state === 'ready' && ps.helper.stoppedBy === null && ps.chat.state === 'ready', 'SAMPLE CONTROL (the 2.369.187 mirror red, by construction): the helper\'s release held in flight past the own\'s — the PRE-FIX sample (the first stop observed) reads the runner\'s exact shape {own stopped, helper ready} — the construction reaches the mechanism', ps);
    ok(gateOf(released181(rs)) && rs.closeOrder.slice(0, 2).join() === 'own,helper', '…and the sample past every release the t+181 s sweep started reads BOTH stopped by turn-idle on that same order (own closed first, the helper after) — the negative control no longer depends on which stop the machine finishes first', { at181: rs.at181, closeOrder: rs.closeOrder });
  }

  // ─ F2: THE SLOW-LAUNCH FAKE — a shim in front of the fake whose `open` takes 600 ms and which logs every call in
  //   order (`open:begin` / `open:end`; every other call with whether the daemon is up when it lands)
  const SLOW = path.join(ROOT, 'bin-slow'); fs.mkdirSync(SLOW, { recursive: true });
  fs.writeFileSync(path.join(SLOW, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const st = process.env.FAKE_AB_STATE, ns = process.env.AGENT_BROWSER_NAMESPACE || 'default';
const log = (x) => fs.appendFileSync(path.join(st, 'slow-calls.log'), JSON.stringify({ t: Date.now(), ns, ...x }) + '\\n');
const up = () => { try { process.kill(JSON.parse(fs.readFileSync(path.join(st, ns + '.json'), 'utf8')).pid, 0); return true; } catch { return false; } };
const args = process.argv.slice(2).filter((x) => x !== '--json');
if (args[0] === 'open') { log({ call: 'open:begin' }); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 600); if (process.env.FAKE_SLOW_FAIL) { log({ call: 'open:end', failed: true }); process.stderr.write('fake: Chrome exited early (exit code: 21)'); process.exit(1); } }
else log({ call: args.slice(0, 2).join(' '), daemon: up() });
let code = 0;
try { process.stdout.write(execFileSync(${JSON.stringify(path.join(BIN, 'agent-browser'))}, process.argv.slice(2), { env: process.env, encoding: 'utf8' })); } catch (e) { code = e.status || 1; process.stdout.write(String(e.stdout || '')); }
if (args[0] === 'open') log({ call: 'open:end', daemon: up() });
process.exit(code);
`, { mode: 0o755 });
  const slowEnv = { PATH: `${SLOW}:${PATH_ENV}`, HOME: fakeHome, FAKE_AB_STATE: AB_STATE };
  const slowCalls = (ns, since = 0) => logOf('slow-calls.log').filter((c) => c.ns === ns && c.t >= since).map((c) => c.call + (c.call === 'stream status' ? (c.daemon ? '' : ' (NO daemon)') : ''));
  const nsOfPairs = (pairs) => S.pairsToEnv(pairs).AGENT_BROWSER_NAMESPACE;
  const orderOk = (seq) => { const b = seq.indexOf('open:begin'), e = seq.indexOf('open:end'), s = seq.findIndex((c) => c.startsWith('stream status')); return b >= 0 && e > b && s > e && seq.every((c) => c !== 'stream status (NO daemon)') && seq.slice(0, b).every((c) => c === 'session info'); };
  const midLaunch = async (kk, ns, begin, view) => {
    const t0 = Date.now();
    const pend = begin();
    const began = await waitFor(() => slowCalls(ns, t0).includes('open:begin'), 5000);
    const midState = view.state();
    const midRow = view.row ? view.row() : null;
    const v = await view.port();
    const atAnswer = view.state();
    let settled = null; try { settled = await pend; } catch (e) { settled = { error: e && e.message }; }
    return { began, midState, midRow, v, atAnswer, seq: slowCalls(ns, t0), settled: !!settled };
  };
  const runF2 = async (loadKeeper, tag) => {
    const KEY_S = tag === 'fix' ? 'bk-000000b3' : 'bk-000000b4';
    live.add(KEY_S);
    const DD = path.join(ROOT, 'data-r2-slow-' + tag); fs.mkdirSync(DD, { recursive: true });
    const kk = loadKeeper({ dataDir: DD, homeDir: fakeHome, env: () => slowEnv, broadcast: null, serverSetting: (x) => setR2[x], getTelemetry: () => null, liveKeys: () => live, runtime: F.createBrowserRuntime({ env: slowEnv }), facts: F.createBrowserFacts({ env: slowEnv }), log: { log() { }, warn() { }, error() { } }, install: false, tickMs: 3600e3 });
    const pS = pairsFor(KEY_S);
    const out = {};
    // the conversation's OWN browser: the hollow view reconnects the moment the record reads `starting`
    out.own = await midLaunch(kk, nsOfPairs(pS), () => kk.ensureEphemeral({ browserKey: KEY_S, sessionId: 'sess-s', envPairs: pS, sessionName: 's' }), {
      state: () => kk.ephemeralFor(KEY_S).state,
      row: () => (S.browserListFor(kk.statusFor(KEY_S)).find((r) => r.ref === S.EPHEMERAL_REF) || {}).state,
      port: () => kk.streamPortFor({ ok: true, kind: 'ephemeral', sessionName: 'vs-' + KEY_S, envPairs: pS }),
    });
    // a HELPER's browser (its own recorded pairs)
    const h = kk.newChild({ browserKey: KEY_S }).handle, hp = kidPairsOf(pS, h);
    out.helper = await midLaunch(kk, nsOfPairs(hp), () => kk.ensureEphemeral({ browserKey: h, sessionId: 'sess-s', envPairs: hp, sessionName: 's · child 1' }), {
      state: () => kk.ephemeralFor(h).state,
      port: () => kk.streamPortFor({ ok: true, kind: 'child', handle: h }),
    });
    // an ATTACHMENT: its lease is held, its browser stopped (hollow), and the agent's next command on it starts it again
    const np = kk.createProfile({ label: 'Slow profile ' + tag }, { owner: { kind: 'instance', id: null } });
    await kk.attach({ profileId: np.id, browserKey: KEY_S, sessionId: 'sess-s' }); await kk.stop(np.id);
    let tA = null;
    out.attachment = await midLaunch(kk, kk.nsOf(np.id), () => kk.attach({ profileId: np.id, browserKey: KEY_S, sessionId: 'sess-s' }), {
      state: () => (kk.browserOf(np.id) || {}).state,
      port: () => { tA = S.streamTargetFor({ browserKey: KEY_S, set: kk.setFor(KEY_S), profileRef: np.id, envPairs: pS, profiles: kk.list().profiles }); return kk.streamPortFor(tA); },
    });
    out.attachment.target = tA && tA.kind;
    for (const e of kk.ephemerals()) await kk.stop(e.profileId).catch(() => { });
    await kk.stop(np.id).catch(() => { });
    kk.shutdown();
    live.delete(KEY_S);
    return out;
  };
  const r2 = await runF2((o) => K.create(o), 'fix');
  for (const [what, r] of Object.entries(r2)) {
    ok(gateOf(r.began) && r.midState === 'starting', `F2 (${what}): the view arrives while \`open\` is launching (the record reads starting)`, r);
    ok(gateOf(r.v.ok) && gateOf(Number.isInteger(r.v.port)) && r.atAnswer === 'ready', `F2 (${what}): streamPortFor answers only once the launch SETTLED (ready at the answer) — never under a half-launched daemon`, { v: r.v, atAnswer: r.atAnswer });
    ok(verdictOf(orderOk(r.seq)), `F2 (${what}): the call log reads session info → open:begin → open:end → … → stream status (never \`stream status\` before \`open:end\`) — ${r.seq.join(' → ')}`, r.seq);
  }
  ok(r2.own.seq[0] === 'session info' && r2.own.seq[1] === 'open:begin' && r2.own.seq[2] === 'open:end', 'F2 (own): the launch itself is unchanged — the launch-free `session info`, then `open` (no daemon to adopt)', r2.own.seq);
  ok(r2.own.midRow === 'idle', 'F2: the strip may still draw the starting browser idle (the row state is unchanged — only the view waits)', r2.own.midRow);
  ok(r2.attachment.target === 'attachment', 'F2: the attachment leg\'s target is the attachment', r2.attachment.target);
  // ─ F2, a launch that FAILS while the view waits: the view's answer is the launch's own refusal — its
  //   `stream status` never runs (on the real 0.38.1 one under the pairs of a browser that never came up SPAWNS
  //   a daemon nobody records — measured in r1 finding 2: a view would have started a browser)
  const failEnv = { ...slowEnv, FAKE_SLOW_FAIL: '1' };
  const runFail = async (loadKeeper, tag) => {
    const KEY_X = tag === 'fix' ? 'bk-000000b5' : 'bk-000000b6';
    live.add(KEY_X);
    const DD = path.join(ROOT, 'data-r2-fail-' + tag); fs.mkdirSync(DD, { recursive: true });
    const kk = loadKeeper({ dataDir: DD, homeDir: fakeHome, env: () => failEnv, broadcast: null, serverSetting: (x) => setR2[x], getTelemetry: () => null, liveKeys: () => live, runtime: F.createBrowserRuntime({ env: failEnv }), facts: F.createBrowserFacts({ env: failEnv }), log: { log() { }, warn() { }, error() { } }, install: false, tickMs: 3600e3 });
    const pX = pairsFor(KEY_X);
    const r = await midLaunch(kk, nsOfPairs(pX), () => kk.ensureEphemeral({ browserKey: KEY_X, sessionId: 'sess-x', envPairs: pX, sessionName: 'x' }), {
      state: () => kk.ephemeralFor(KEY_X).state,
      port: () => kk.streamPortFor({ ok: true, kind: 'ephemeral', sessionName: 'vs-' + KEY_X, envPairs: pX }),
    });
    r.after = kk.ephemeralFor(KEY_X).state;
    kk.shutdown(); live.delete(KEY_X);
    return r;
  };
  const rf = await runFail((o) => K.create(o), 'fix');
  ok(rf.midState === 'starting' && !rf.v.ok && rf.v.code === 'launch_failed' && gateOf(/did not start/.test(String(rf.v.error))) && rf.after === 'failed', 'F2: a launch that FAILS while the view waits — the view answers the launch\'s own refusal (launch_failed, the CLI\'s words)', { v: rf.v, after: rf.after });
  ok(!rf.seq.some((c) => c.startsWith('stream status')), `F2: …and its \`stream status\` never ran (a view never starts a browser — under the pairs of one that never came up it would) — ${rf.seq.join(' → ')}`, rf.seq);
  // ─ F2, the LAUNCH'S OWN ENV: the keeper launches with the idle the PAIRS name (measured on 0.38.1: a client
  //   whose idle differs from the daemon's restarts it — the agent's first verb, or the view's `stream status`,
  //   under the spawn pairs replaced the daemon the keeper had just launched and recorded); a setting changed
  //   since the spawn therefore reaches the conversation at its next spawn, like every other pair
  const runIdle = async (loadKeeper, tag) => {
    const out = {};
    const DD = path.join(ROOT, 'data-r2-idle-' + tag); fs.mkdirSync(DD, { recursive: true });
    const kk = loadKeeper({ dataDir: DD, homeDir: fakeHome, env: () => rtEnv, broadcast: null, serverSetting: (x) => ({ 'browser.idleTimeoutMs': 600000 })[x], getTelemetry: () => null, liveKeys: () => live, runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }), log: { log() { }, warn() { }, error() { } }, install: false, tickMs: 3600e3 });
    for (const [what, key, pairs] of [
      ['pairs name 900000', tag === 'fix' ? 'bk-000000b7' : 'bk-000000b9', null],
      ['pairs name none', tag === 'fix' ? 'bk-000000b8' : 'bk-000000ba', 'strip'],
    ]) {
      live.add(key);
      const pr = pairs === 'strip' ? pairsFor(key).filter((x) => !x.startsWith('AGENT_BROWSER_IDLE_TIMEOUT_MS=')) : [...B.browserEnvFor({ browserKey: key, variant: B.VARIANTS.N, idleMs: 900000 }), `AGENT_BROWSER_SOCKET_DIR=${SOCK}`];
      const n0 = launches().length;
      await kk.ensureEphemeral({ browserKey: key, sessionId: 'sess-' + key, envPairs: pr, sessionName: key });
      out[what] = { launch: launches().slice(n0).map((l) => l.idle), rec: kk.browserOf(kk.ephemeralFor(key).profileId).idleMs };
      live.delete(key);
    }
    for (const e of kk.ephemerals()) await kk.stop(e.profileId).catch(() => { });
    kk.shutdown();
    return out;
  };
  ok(B.pairsIdleMs(['AGENT_BROWSER_IDLE_TIMEOUT_MS=900000']) === 900000 && B.pairsIdleMs(['AGENT_BROWSER_IDLE_TIMEOUT_MS=0']) === 0 && B.pairsIdleMs(['AGENT_BROWSER_SESSION=vs-x']) === null && B.pairsIdleMs(['AGENT_BROWSER_IDLE_TIMEOUT_MS=soon']) === null && B.pairsIdleMs(null) === null, 'F2 PURE pairsIdleMs: the idle the pairs name (0 = never is a value), none / junk ⇒ null');
  const ri = await runIdle((o) => K.create(o), 'fix');
  ok(ri['pairs name 900000'].launch.join() === '900000' && ri['pairs name 900000'].rec === 900000, 'F2: the setting (600000) changed since the spawn (the pairs name 900000) — the keeper launches with the PAIRS\' idle, the one every client of the daemon sends (no restart on the agent\'s first verb)', ri);
  ok(ri['pairs name none'].launch.join() === '600000' && ri['pairs name none'].rec === 600000, 'F2: pairs that name no idle ⇒ the setting', ri['pairs name none']);
  // NEGATIVE CONTROL (a patched keeper copy, ONE guard reverted — the in-flight launch is never awaited):
  {
    const MK2 = mutantCopies('browser-ephemeral-multiview-r2', REPO);
    const ksrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    const W1 = '    const inFlightLaunch = starting.get(profileId);\n';
    ok(verdictOf(ksrc.includes(W1)), 'F2 NEGATIVE CONTROL setup: the launch wait is found in src/server/browser-keeper.js');
    if (ksrc.includes(W1)) {
      // 2.369.183 (layered guards): lane H's attachment branch waits on `starting` too — the control strips BOTH wait layers,
      // and judges the fix legs' OWN predicates (lane H's `starting` refusal on the conversation's browser is not a pass either)
      const HW = "    if (starting.has(p.id)) { try { await starting.get(p.id); } catch { /* its own verdict */ } }\n";
      ok(verdictOf(ksrc.includes(HW)), 'F2 NEGATIVE CONTROL setup: lane H\'s attachment wait is found in src/server/browser-keeper.js');
      const mut = MK2.load('src/server/browser-keeper.js', editAnchor(editAnchor(ksrc, W1, '    const inFlightLaunch = null;\n', "src/server/browser-keeper.js"), HW, '', "src/server/browser-keeper.js"), 'view-during-launch');
      const rc = await runF2((o) => mut.create(o), 'ctl');
      const legOk = (r) => r.v.ok && Number.isInteger(r.v.port) && r.atAnswer === 'ready' && orderOk(r.seq);
      for (const [what, r] of Object.entries(rc)) ok(!legOk(r), `F2 NEGATIVE CONTROL (${what}): without the wait the view answers before \`open\` settled (a half-launched record: ${r.v.ok ? 'served' : r.v.code}) — the F2 legs are red on it: ${r.seq.join(' → ')}`, { v: r.v, seq: r.seq });
      const rfc = await runFail((o) => mut.create(o), 'ctl');
      ok(!(!rfc.v.ok && rfc.v.code === 'launch_failed' && !rfc.seq.some((c) => c.startsWith('stream status'))), `F2 NEGATIVE CONTROL (failed launch): without the wait the view never answers the launch's own refusal (${rfc.v.code}) — the failed-launch legs are red on it: ${rfc.seq.join(' → ')}`, { v: rfc.v, seq: rfc.seq });
    }
    const W2 = '        const launchIdle = B.pairsIdleMs(pairs) ?? idleMs();\n';
    ok(verdictOf(ksrc.includes(W2)), 'F2 NEGATIVE CONTROL setup: the launch\'s pairs idle is found in src/server/browser-keeper.js');
    if (ksrc.includes(W2)) {
      const mut2 = MK2.load('src/server/browser-keeper.js', editAnchor(ksrc, W2, '        const launchIdle = idleMs();\n', "src/server/browser-keeper.js"), 'launch-idle-setting');
      const ric = await runIdle((o) => mut2.create(o), 'ctl');
      ok(ric['pairs name 900000'].launch.join() === '600000', 'F2 NEGATIVE CONTROL (launch idle): the pre-fix launch passes the SETTING (600000) over pairs naming 900000 — the daemon the agent\'s first verb would restart; the launch-idle leg is red on it', ric);
    }
    for (const r of copiesCensus(MK2.files, MK2.dir, REPO, { label: 'multiview r2 controls: ' })) ok(verdictOf(r.pass), r.name, r.detail);
  }
  BORN.sceneEnd('⑧ r2 the known turn and the slow launch');
}

BORN.sceneEnd('the whole suite', { last: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
