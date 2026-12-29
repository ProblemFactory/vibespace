#!/usr/bin/env node
// THREADS + REACTIONS IN THE CHANNEL WINDOW, IN A REAL BROWSER (lane channel-threads, spec §7.3; gate row
// `test-channel-threads-ui`, heavy tier — a worktree server + headless chrome, zero vendor calls: the FAKE adapter
// (`VIBESPACE_CHANNELS_FAKE=1`, its seeded threads + reactions, the 120-message big room of
// `VIBESPACE_CHANNELS_FAKE_BIG`) and ONE disabled Lark account seeded through the REAL `toRecord` (a reply whose
// parent was never stored). One leg per brief item:
//
//   (f) THE TRICKLE: the 120-row room scrolled end to end by trusted wheels in 3 s — the account's reaction-list
//       calls in that minute ≤ `channels.reactionsPerMin` (20), read off the server's own counters; the rows it
//       asked are drawn with their chips
//   (a) THE QUOTE LINE: a reply shows `↩ author: text`; a click flashes the parent (the class on the right
//       `data-vid`); a parent that was never stored (the Lark room) is said in words and a click says so ONCE
//   (q) A QUOTE IS A QUOTE (owner ruling 2026-09-28, "都是"): in the Lark room a reply made WITHOUT reply_in_thread
//       (parent_id + root_id, no thread id) draws the quoted-original strip (data-place-kind "quote": the parent's
//       author + text) and NO "在话题中" tag; the message it quotes grows NO chip; a click on the strip flashes the
//       parent and opens NO pane; the topic reply keeps its tag, the topic root its chip, the pane says 话题; the
//       fake-poll big room's quotes carry no tag either; no 线程 anywhere in a zh channel window
//   (b) THE PANE at 1280 px: the thread chip opens a SIDE pane (two lists in the window), the main list's scrollTop
//       unchanged; at 360 px a STACKED view covers the list and Back returns with the list's scrollTop unchanged
//   (c) REPLY IN THREAD: typed + sent in the pane ⇒ the fake receives `inThread` (the reply lands in the thread's
//       listing), shown in the pane AND in the main list with the `in thread` tag; the main composer's draft untouched
//   (d) REACT / UNREACT (lane reaction-hover): no `+` chip anywhere and no empty strip; a REAL hover on a message shows
//       its action bar, a REAL press on its Add reaction opens THE picker anchored under the button (the bar stays
//       while it is open), arrows + Enter pick, the chip appears `.rx-mine` with count 1; a click removes it; the
//       strip's other chips are the very same DOM nodes (probe stamps)
//   (r) THE BAR IS AN OVERLAY (lane reaction-hover — the owner: "不改变上下布局关系"): a message with no reaction and
//       one with reactions, each in five states (pointer away / on it / the keyboard in the bar by a REAL Tab / the
//       bar removed from the DOM / for the bare one a reaction added and taken back) — the row's offsetHeight, the
//       next row's offsetTop and the list's scrollHeight identical; hidden it takes no press; at the right edge, its
//       middle on the head line; THE PIXELS: rest vs keyboard and hovered vs hovered-without-bar differ ONLY inside
//       the bar's box, rest vs hovered only by the row's own hover wash outside it (screenshots r-row-*.png); the
//       keyboard inside the bar (→ one tab stop moves, Enter opens the picker, Esc gives the keyboard back)
//   (t) REPLY IN THREAD + QUOTE FROM THE BAR: every row's bar follows the PURE table (no Quote inside a topic); Quote
//       puts the quote above the composer and the send carries it (the new message shows what it quotes, the stored
//       record answers it); Reply in thread on a topic reply opens its topic answering THAT reply; the pane's rows
//       are react · thread (the old ↩ gone), the root's answers the thread itself; on a plain message a NEW thread
//       (the message its root, "no replies", never "not loaded"), whose first reply makes the message a topic root
//       (its chip, its bar re-synced without Quote)
//   (e) ANOTHER CLIENT'S REACTION: two pages on one conversation; page B reacts; page A's chip changes IN PLACE
//       within 2 s — no row rebuilt (probe stamps), no `/messages` fetch (the broadcast carried the result)
//   (g) THE PHONE (360 × 740, touch): a long press on a chip opens the who-list; a tap toggles; no `+`, no empty strip,
//       and the hover bar is not drawn (hover: none)
//   (p) THE PHONE AT 390 px (lane channel-touch-menu, 2.369.203): a LONG PRESS on a message's words is the platform's
//       SELECTION (Chrome's own gesture path) and opens no menu; the message's … button (≥ 44 px wide, over no word, the
//       element under its centre) opens its SAME actions as a menu (添加表情回应 · 在话题中回复 · 引用 · 复制文本), the
//       row's geometry identical with the menu open; the desktop draws no …; Add reaction from the menu → the picker → a tap reacts
//       (the row grows by its strip) → a tap takes it back (the row closes up exactly)
//   (k) A LATE STRIP NEVER MOVES THE READER'S ROW (B-59ff): a reaction landing on a row above the view after a real scroll —
//       the first row wholly in view holds ±1 px at 1280 and 390 px; the browser's own anchoring measured as the control
//   (l) A PAGE BEFORE ITS PLACES (B-54e3): a page whose replies and threads are not known yet (the server's late answer, made in the
//       page over its real one) draws every message and says so in one line; at the word «landed» each row gains its quote, tag or chip IN
//       PLACE — the same nodes, the reader's row ±1 px, a recalled message inside its fold, a count told meanwhile not taken back
//   (n) WHAT IS NOT HERE YET, AT ITS SPOT (B-7169 / B-24f6): one line right before its message, desk and phone, zh; «Show them» pressable; the finished
//       one seen by the browser's own observer goes with the next Mark read; the same line in a thread, and behind its last reply (n-*.png)
//   (m) THE ROW AT A PAGE'S SEAM (B-54e3): an older page takes the day line above it away; when it grows later the reader's row ±1 px; a row
//       that folds while the list stands at its newest message leaves it there; and a thread's older page lands under a reader who scrolled on
//   (u) A FILE BY ITSELF + A FILE ON A PROPOSAL (lane composer-file-only-send, B-dce6; the fake's files seam
//       `VIBESPACE_CHANNELS_FAKE_FILES`): a real file input, no words ⇒ one ready chip, the Send live, sent (text '' + the
//       file in the outbox); the bot-only room PROPOSES with the clip, the card shows the file row and no empty text
//       line, Approve sends it as the bot; desk + phone PNGs u-*.png
//   (h) zh + ja at 360 px, DejaVu Sans: the thread chip, the `in thread` tag, the pane bar's words and the pane composer's
//       line (naive-user ⑥ — it was cut to "…あなたとしてす…"; control: the pre-fix nowrap rule injected cuts it) drawn WHOLE
//       (the pill rule)
//
// Scratch names `vs-chanthreads-*`, free ports, never :7/5901 (vncEnv). Screenshots only into $VS_THREADS_SHOTS, or a folder of this suite's under $VS_UI_SHOTS_DIR (the kit's --shots). Run: node scripts/test-channel-threads-ui.mjs (SKIPs without chrome)
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, scratchHome, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET, endRootedProcesses } from './scratch.mjs';
// B-1279 / B-442c (主开发 r12768, slice K1): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's cleanup ends the roots first too (a crash's or a signal's road); every end it had stays.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
import { frontState, becameFront, frontShot, pageClosed, bringTab } from './cdp-front-shot.mjs';   // a picture is of the page in front (r1354)
import { markTimedOut } from './lib/timed-out.mjs';   // a wait that runs out says so: THE ONE MARK (test-ci-gate §2p)
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice A1 (主开发 r11409, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the starts' own temp folder
// B-1279 hub slice A1 (主开发 r11409, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-channel-threads-ui'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const T0 = Date.now();
const SHOTS = process.env.VS_THREADS_SHOTS || (process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-channel-threads-ui') : null);   // screenshots only when asked (a dir the caller owns)

const PORT = await freePort(), CDP_PORT = await freePort();
const wt = scratch('chanthreads');
const fakeHome = scratchHome('chanthreads-home', fs);
const chromeDir = scratch('chanthreads-chrome');

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = (x) => JSON.stringify(x);

try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${JSON.stringify(require(path.join(repo, 'package.json')).version)};\n`);
execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css', { cwd: wt, stdio: 'ignore' });

// ── THE SEED: the three fake accounts (as the engine seeds them) + ONE disabled Lark account whose room holds a
//    topic root, its reply, and a reply to a message never stored — the REAL Lark toRecord over invented items ──
const W = (rel) => require(path.join(wt, rel));
const NOW = Date.now(), MIN = 60e3;
{
  const { createChannelStore } = W('src/channel-store.js');
  const fake = W('src/channels/fake.js');
  const lark = W('src/channels/lark.js');
  const store = createChannelStore({ dir: path.join(wt, 'data/channels'), log: { log() {}, warn() {}, error() {} } });
  const capsOf = { 'fake-poll': fake.fakePoll.caps, 'fake-push': fake.fakePush.caps, 'fake-scan': fake.fakeScan.caps };
  await store.adapters.update((ad) => {
    for (const kind of fake.FAKE_KINDS) {
      const c = capsOf[kind];
      ad.adapters.push({ id: kind, kind, label: kind, enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, reactionPolicy: 'propose',
        push: { enabled: c.receive === 'push' && !c.pushOptIn, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null, samples: [] },
        scan: c.receive === 'scan' ? { hostId: null, chosenSource: null, grantAskedAt: null, hostFacts: null } : null });
    }
    ad.adapters.push({ id: 'lark', kind: 'lark', label: 'Lark / 飞书', enabled: false, reactionPolicy: 'propose', auth: { tokenEnc: null, expiresAt: null, scopes: ['im:message', 'im:message.send_as_user', 'im:chat:readonly'], user: null }, lastPass: null, consecutiveFailures: 0, push: { enabled: false, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null, samples: [] }, scan: null });
  });
  await store.index.update(() => { const en = store.index.entry('lark', 'oc_thr'); en.title = 'Topic room'; en.kind = 'group'; en.convCaps = { read: 'yes', sendAs: [], why: 'disabled', at: NOW }; en.lastAt = NOW; en.listedAt = NOW; });
  const item = (id, at, text, sender, extra = {}) => ({ message_id: id, msg_type: 'text', create_time: String(at), chat_id: 'oc_thr', sender: { id: sender, sender_type: 'user' }, body: { content: JSON.stringify({ text }) }, ...extra });
  const names = new Map([['ou_ada', 'Ada'], ['ou_brook', 'Brook'], ['ou_cass', 'Cass']]);
  await store.appendRecords('lark', 'oc_thr', [
    lark.toRecord('lark', 'oc_thr', item('om_t0', NOW - 30 * MIN, 'when is the weekly now?', 'ou_ada', { thread_id: 'omt_a' }), { names }),
    lark.toRecord('lark', 'oc_thr', item('om_t1', NOW - 25 * MIN, 'at three', 'ou_brook', { root_id: 'om_t0', parent_id: 'om_t0', thread_id: 'omt_a' }), { names }),
    lark.toRecord('lark', 'oc_thr', item('om_t2', NOW - 20 * MIN, 'agreed with the old plan', 'ou_cass', { root_id: 'om_gone', parent_id: 'om_gone' }), { names }),
    // (q) a plain message and a QUOTE of it (a Lark reply without reply_in_thread: parent_id + root_id, no thread id)
    lark.toRecord('lark', 'oc_thr', item('om_p', NOW - 15 * MIN, 'ship on friday', 'ou_ada'), { names }),
    lark.toRecord('lark', 'oc_thr', item('om_q', NOW - 14 * MIN, 'fine by me', 'ou_brook', { root_id: 'om_p', parent_id: 'om_p' }), { names }),
  ]);
  store.index.flush && store.index.flush();
  store.close && store.close();
}

// r6869: the hub's stdout and stderr are piped — its own words are read (its listening line, its last lines at an exit); the
// note sits here, outside the options object, which the §57 / §113 census walks as code (a quote in a comment opens a string)
// B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the hub starts through THE ONE SCRUB (the train's hub form), TMPDIR this suite's own folder
const boot = () => spawn(process.execPath, ['server.js'], {
  cwd: wt, stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_CHANNELS_FAKE: '1', VIBESPACE_CHANNELS_FAKE_BIG: '120', VIBESPACE_CHANNELS_FAKE_FILES: '1' },
});
let srv = boot();   // r7331: a hub that ended naming «address in use» is started again (bootOwn, below), so the handle moves
// B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,900', '--disable-background-timer-throttling',
  `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
const cleanup = () => {
  endsOf([wt, fakeHome]);   // B-1279 (r12768, slice K1): the roots first — what the hub started, by identity
  try { chrome.kill('SIGKILL'); } catch {}
  try { srv && srv.kill('SIGKILL'); } catch {}
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
  for (const d of [chromeDir, fakeHome]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
};
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
// r6869 (lane bl-tests-a; the hosted proof 46569652758, heavy 3/7 node 24: the first try CRASHED at 2.9 s — «the worktree server
// booted», then the next ask of the hub's port refused (ECONNREFUSED, an unhandled fetch)). «Booted» was SOMETHING ANSWERING on the
// port — never tied to THIS hub: an answer from another program that held the freed port, or from the hub just before it ended,
// read the same. Now: the hub's OWN listening line on its OWN stdout, naming its port («running at http://localhost:<port>»), is the
// fact; its exit first is a red by name with its last words (the exit code, its output's tail); a bound only ends a wait that will
// never come. The hub's output is kept (a tail) and an exit at any later time is said with it.
const outOf = (child) => { const o = { text: '', exited: null }; const keep = (d) => { o.text = (o.text + d).slice(-20000); }; child.stdout.on('data', keep); child.stderr.on('data', keep); child.on('exit', (code, signal) => { o.exited = { code, signal }; }); return o; };
const listeningOf = (child, o, port, ms) => new Promise((res) => {
  const re = new RegExp(`running at http://localhost:${port}(?!\\d)`);
  let tm = null;
  const done = (v) => { clearTimeout(tm); child.stdout.off('data', look); child.stderr.off('data', look); child.off('exit', gone); res(v); };
  const look = () => { if (re.test(o.text)) done({ ok: true }); };
  const gone = (code, signal) => done({ ok: false, why: `the hub (pid ${child.pid}) EXITED (code ${code}, signal ${signal}) before its listening line on ${port}; its last words: ${o.text.slice(-800)}` });
  child.stdout.on('data', look); child.stderr.on('data', look); child.on('exit', gone);
  tm = setTimeout(() => done({ ok: false, why: `HARNESS: no listening line on ${port} within ${ms / 1000} s (the suite's bound, not a verdict); its words so far: ${o.text.slice(-800)}` }), ms);
  look(); if (o.exited) gone(o.exited.code, o.exited.signal);
});
let quitting = false; process.on('exit', () => { quitting = true; });
let srvOut = outOf(srv), booted = false;   // read at once, in this tick: an output never read is dropped at the child's exit (r6493)
const midRun = (c, o) => c.on('exit', (code, signal) => { if (!quitting && booted) console.error(`  [harness] the scratch hub (pid ${c.pid}) exited mid-run (code ${code}, signal ${signal}); its last words: ${o.text.slice(-800)}`); });
midRun(srv, srvOut);
// r7331 (lane bl-tests-a; the class of record line 2859 — the shared booter's same cure in scripts/hub-boot.mjs): PORT was taken by
// binding 0 and closing it, and the hub binds it only seconds later (the worktree, the copies, the build). A hub that EXITED naming
// «address in use» — the port taken in that gap — is booted again on the SAME port once the taker lets go (asked every 100 ms on
// 0.0.0.0, which every address the hub may bind meets): at most TAKEN_TRIES times, each said with the seconds waited; then a red BY NAME, never a hang, never a silent pass
const TAKEN = /EADDRINUSE|address already in use/, TAKEN_TRIES = 3, TAKEN_WAIT_MS = 10000;
// the port asked on 0.0.0.0: free there = free on every address the hub may bind
const portLetGo = async (port, ms) => {
  const net = require('net'), t0 = Date.now();
  for (;;) {
    const free = await new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen({ port, host: '0.0.0.0', exclusive: true }, () => s.close(() => res(true))); });
    if (free) return (Date.now() - t0) / 1000;
    if (Date.now() - t0 >= ms) return null;
    await sleep(100);
  }
};
/** `first` = { child, out } already started; `restart()` → a fresh child (its output read at once here); → { ok, why, child, out, reboots } */
const bootOwn = async (first, restart, port, ms, { tries = TAKEN_TRIES, waitMs = TAKEN_WAIT_MS } = {}) => {
  let { child, out } = first, r = await listeningOf(child, out, port, ms), reboots = 0;
  while (!r.ok && TAKEN.test(r.why) && reboots < tries) {
    const waited = await portLetGo(port, waitMs);
    if (waited == null) return { ok: false, why: `${r.why} — the taker held port ${port} past ${(waitMs / 1000).toFixed(1)} s`, child, out, reboots };
    reboots++;
    console.log(`  [harness] the hub ended naming «address in use» on port ${port} (taken between its choosing and its bind); the taker let go after ${waited.toFixed(1)} s — booting it again on the same port (re-boot ${reboots} of ${tries})`);
    child = restart(); out = outOf(child);
    r = await listeningOf(child, out, port, ms);
  }
  if (!r.ok && TAKEN.test(r.why)) return { ok: false, why: `${r.why} — ${tries} re-boot(s) spent`, child, out, reboots };
  return { ...r, child, out, reboots };
};
// r6869 RED CONTROL, PLACED (a port another program answers, the hub itself gone — never waited for): the release's wait (any
// answer on the port) reads «booted»; the hub's own listening line never came — not booted, its exit said by name
{
  const http = require('http');
  const port2 = await freePort();
  const decoy = http.createServer((q, r) => { r.end('{}'); });
  await new Promise((r) => decoy.listen(port2, '127.0.0.1', r));
  const dead = spawn(process.execPath, ['-e', 'console.log("a stand-in hub that never listens"); process.exit(3)'], { stdio: ['ignore', 'pipe', 'pipe'] });
  const deadOut = outOf(dead);
  const releaseSaid = await (async () => { try { await fetch(`http://127.0.0.1:${port2}/api/home`); return true; } catch { return false; } })();
  const own = await listeningOf(dead, deadOut, port2, 10000);
  decoy.close();
  ok(releaseSaid === true && own.ok === false && verdictOf(/EXITED \(code 3/.test(own.why)), 'RED CONTROL (placed: another program answers on the port, the hub itself exited): the release\'s wait reads «booted»; the hub\'s own listening line never came — not booted, its exit said by name', own.why);
}
// r7331 PLACED (a port taken in the gap; the taker lets go at the hub's own end — a fact, never a clock): a stand-in hub that says
// the real hub's listening line and then ends itself, started while a holder of this suite holds its port — it EXITS naming
// «address in use»; bootOwn starts it again on the SAME port: booted, one re-boot, said. RED (no re-boot): not booted, named
{
  const net = require('net');
  const hold = (p) => new Promise((res, rej) => { const s = net.createServer((c) => c.destroy()); s.once('error', rej); s.listen({ port: p, host: '0.0.0.0', exclusive: true }, () => res(s)); });
  const standInOn = (p) => () => spawn(process.execPath, ['-e', `require('http').createServer((q, s) => s.end('{}')).listen(${p}, '0.0.0.0', () => { console.log('  VibeSpace vstand-in running at http://localhost:${p}'); setTimeout(() => process.exit(0), 1000); });`], { stdio: ['ignore', 'pipe', 'pipe'] });
  const p3 = await freePort(), h3 = await hold(p3), start3 = standInOn(p3), c3 = start3(), o3 = outOf(c3);
  c3.once('exit', () => h3.close());
  const B = await bootOwn({ child: c3, out: o3 }, start3, p3, 10000);
  ok(B.ok && B.reboots === 1 && TAKEN.test(o3.text), `r7331 PLACED — a port taken in the gap (a holder of this suite, letting go at the stand-in's own end): the stand-in ended naming «address in use» and was booted again on the SAME port (${p3}): its own line came, one re-boot`, B.why);
  const p4 = await freePort(), h4 = await hold(p4), start4 = standInOn(p4), c4 = start4(), o4 = outOf(c4);
  c4.once('exit', () => h4.close());
  const R = await bootOwn({ child: c4, out: o4 }, start4, p4, 10000, { tries: 0 });
  ok(!R.ok && TAKEN.test(R.why) && /re-boot\(s\) spent/.test(R.why), 'r7331 RED CONTROL (no re-boot): the stand-in that met a taken port stays ended — not booted, named', R.why);
}
const B0 = await bootOwn({ child: srv, out: srvOut }, () => { srv = boot(); midRun(srv, outOf(srv)); return srv; }, PORT, 90000);
srv = B0.child; srvOut = B0.out;
const L0 = B0;
booted = L0.ok;
ok(L0.ok, `the worktree server booted — its OWN listening line on port ${PORT} (the fake accounts + a disabled Lark account)`, L0.why);
if (!L0.ok) { console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`); process.exit(1); }
const api = async (method, p, body) => { const r = await fetch(`http://127.0.0.1:${PORT}${p}`, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); let j = {}; try { j = await r.json(); } catch {} return { status: r.status, json: j }; };
// the fake accounts ingest their rooms (a pass each; the big room holds 120)
for (let i = 0; i < 80; i++) { const r = await api('GET', '/api/channels/fake-poll/fake-poll-big/messages?limit=5'); if (r.status === 200 && (r.json.records || []).length) break; await sleep(250); }

const WebSocket = require('ws');
/** test-mobile-select's phone (the chat's proven Android shape) */
const ANDROID_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Mobile Safari/537.36';
// A PICTURE IS OF THE PAGE IN FRONT (主开发 r1354; test-ci-gate §2o's page factory): newPage() opens each page with /json/new, which Chrome puts in FRONT
// (p2…p6, pa, p5 and pk opened after p1 and stayed open: legs(p1)'s pictures were of a page behind them). A page whose legs are done is
// CLOSED FOR GOOD (主开发 r19121): every page here shows the one desktop, a page left open goes on as another device of the same person, and
// the window it opened by a script (no press: it had told nobody) came to p1 at p1's next save, in front of the one that p1's leg had open. A page's front key is
// frontKey (its `key` presses a key).
// ONE front state; every picture goes through frontShot (its page brought to the front only when it is not there, bounded,
// one retry said by name, the front handed back to the page that had it, so each other leg runs with the page in front it had)
const FS = frontState();
async function newPage({ lang = 'zh', phone = false, font = false, width = 360, android = false } = {}) {
  const r = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' });
  const t = await r.json();
  const ws = new WebSocket(t.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((res) => ws.on('open', res));
  let seq = 0; const pend = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  const errors = [];
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.method === 'Runtime.exceptionThrown') errors.push(String((m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description) || m.params.exceptionDetails.text).slice(0, 300)); });
  await cdp('Runtime.enable'); await cdp('Page.enable');
  const evaljs = async (expr) => {
    const r2 = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r2.result?.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r2.result.exceptionDetails).slice(0, 900));
    if (!r2.result || !r2.result.result || !('value' in r2.result.result)) throw new Error('no value from page: ' + JSON.stringify(r2).slice(0, 600));
    return r2.result.result.value;
  };
  if (phone) {
    // `android` (channel-touch-menu verify r1): THE CHAT'S PHONE, scripts/test-mobile-select.mjs — 390 × 844, DPR 3, an
    // Android UA, hover:none / pointer:coarse — the shape its Android-shaped long press was proven in
    await cdp('Emulation.setDeviceMetricsOverride', android ? { width: 390, height: 844, deviceScaleFactor: 3, mobile: true } : { width, height: 740, deviceScaleFactor: 2, mobile: true });
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    if (android) {
      await cdp('Emulation.setUserAgentOverride', { userAgent: ANDROID_UA, platform: 'Linux armv8l' });
      await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
    }
  } else await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {}` });
  // the pill rule is judged under the CI runner's font (DejaVu Sans — the .185 mirror lesson)
  if (font) await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '* { font-family: \"DejaVu Sans\" !important; }'; document.head.appendChild(s); });" });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  let ready = false;
  for (let i = 0; i < 160; i++) { try { if (await evaljs("!!(window.app && window.app.wm && window.app.openChannel) && !document.getElementById('loading-screen')")) { ready = true; break; } } catch {} await sleep(250); }
  const bring = bringTab(CDP_PORT, t.id);   // the browser's own door
  becameFront(FS, t.id, bring);   // /json/new put this tab in front
  const shot = async (file) => { if (!SHOTS) return; try { fs.mkdirSync(SHOTS, { recursive: true }); const r3 = await frontShot(FS, t.id, bring, () => cdp('Page.captureScreenshot', { format: 'png' }), { name: `the picture ${file}` }); if (r3.result && r3.result.data) fs.writeFileSync(path.join(SHOTS, file), Buffer.from(r3.result.data, 'base64')); } catch {} };
  // `text` (lane reaction-hover): a key that ACTIVATES a focused button (Enter / Space) needs its char — CDP sends no
  // keypress without it, and the browser's own activation never happens
  const key = async (k, code, vk, text) => { await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, ...(text ? { text, unmodifiedText: text } : {}) }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk }); };
  const wheel = (x, y, dy) => cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: dy });
  const touch = async (x, y, holdMs) => { await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(holdMs); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  // lane reaction-hover: a REAL pointer (the bar is a :hover overlay — a script's .click() never proves it is reachable)
  const move = (x, y) => cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none' });
  const click = async (x, y) => { await move(x, y); for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); };
  // a clip of the page as base64 PNG (deviceScaleFactor 1 on the desktop page: one pixel = one CSS px)
  const capture = async ({ name = null, x, y, width: w, height: h }) => { const r3 = await frontShot(FS, t.id, bring, () => cdp('Page.captureScreenshot', { format: 'png', clip: { x, y, width: w, height: h, scale: 1 } }), { name: `the picture ${name || 'a crop'}` }); const d = r3.result && r3.result.data; if (d && SHOTS && name) { try { fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(d, 'base64')); } catch {} } return d || null; };
  return { frontKey: t.id, bring, cdp, evaljs, ready, shot, key, wheel, touch, move, click, capture, errors, close: async () => { try { ws.close(); } catch {} pageClosed(FS, t.id); try { await fetch(`http://127.0.0.1:${CDP_PORT}/json/close/${t.id}`); } catch {} } };
}
for (let i = 0; i < 120; i++) { try { await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json(); break; } catch { await sleep(250); } }

/** Open a conversation window (maximized when asked), wait for `min` rows; `window.__w[tag]` = it. */
const OPEN = (a, c, tag, { min = 1, maximize = false } = {}) => `(async () => {
  const w = window.app.openChannel(${J(a)}, ${J(c)});
  ${maximize ? 'window.app.wm.toggleMaximize(w.id);' : ''}
  for (let i = 0; i < 200; i++) { if (w.content.querySelectorAll('.chanmsg[data-vid]').length >= ${min}) break; await new Promise((r) => setTimeout(r, 100)); }
  window.__w = window.__w || {}; window.__w[${J(tag)}] = w;
  return { rows: w.content.querySelectorAll('.chanmsg[data-vid]').length };
})()`;
/** A ROW TO PRESS, ONCE THE LIST STANDS STILL (channel-touch-menu verify r1, measured): the reaction trickle asks the
 *  rows in the viewport 800 ms after a scroll and draws their strips — rows above a row read 400 ms after its
 *  scrollIntoView grew and pushed it 34 px down within the next second. Scroll, wait until the row's top and the
 *  list's height have held for 1.2 s (≤ 10 s), then take the VISIBLE row with no reaction nearest the list's centre
 *  (every visible row has been asked by then). → { vid, settled, waited } */
const PICK_ROW = (tag, geo) => `(async () => {
  const l = window.__w[${J(tag)}].content.querySelector('.chanwin-main .chanwin-list');
  const plain = (r) => r.querySelector(':scope > .chanmsg-bar')?.dataset.acts === 'react thread quote' && !r.querySelector('.chanmsg-rx') && !r.querySelector('a[href], img') && r.nextElementSibling;
  const rows = [...l.querySelectorAll('.chanmsg[data-vid]')].filter(plain);
  const first = rows[Math.max(0, rows.length - 3)];
  if (!first) return null;
  first.scrollIntoView({ block: 'center' });
  const at = () => Math.round(first.getBoundingClientRect().top) + '/' + l.scrollHeight + '/' + Math.round(l.scrollTop);
  let last = at(), still = 0, waited = 0;
  while (still < 1200 && waited < 10000) { await new Promise((r) => setTimeout(r, 150)); waited += 150; const now = at(); if (now === last) still += 150; else { still = 0; last = now; } }
  const lr = l.getBoundingClientRect(), mid = (lr.top + lr.bottom) / 2;
  const off = (r) => { const q = r.getBoundingClientRect(); return Math.abs((q.top + q.bottom) / 2 - mid); };
  const row = [...l.querySelectorAll('.chanmsg[data-vid]')].filter((r) => { const q = r.getBoundingClientRect(); return plain(r) && q.top >= lr.top && q.bottom <= lr.bottom; }).sort((a, b) => off(a) - off(b))[0];
  if (!row) return null;
  row.dataset.geo = ${J(geo)};
  return { vid: row.dataset.vid, settled: still >= 1200, waited };
})()`;
const LIST = (tag) => `window.__w[${J(tag)}].content.querySelector('.chanwin-main .chanwin-list')`;
const adapterRx = async (id) => { const r = await api('GET', '/api/channels'); const a = (r.json.adapters || []).find((x) => x.id === id); return (a && a.reactions) || null; };

const p1 = await newPage({ lang: 'zh' });
ok(verdictOf(p1.ready), 'the page loaded the app (zh, 1280 × 900)');

// ── (a) THE QUOTE LINE: a click flashes the parent; a parent never stored is said once ──
console.log('(a) the quote line');
{
  const o = await p1.evaljs(OPEN('fake-poll', 'fake-poll-big', 'big', { min: 30, maximize: true }));
  ok(o.rows >= 30, `the big room is drawn (${o.rows} rows, maximized)`);
  await sleep(1500);   // the first trickle (the rows in view, debounced 800 ms)
  const q = await p1.evaljs(`(async () => {
    const w = window.__w.big;
    const qs = [...w.content.querySelectorAll('.chanwin-list .chanmsg-replyq[data-reply-of]')].filter((b) => w.content.querySelector('.chanwin-list .chanmsg[data-vid="' + CSS.escape(b.dataset.replyOf) + '"]'));
    if (!qs.length) return { found: false };
    const b = qs[qs.length - 1];
    const words = b.textContent;
    b.click();
    const target = w.content.querySelector('.chanwin-list .chanmsg[data-vid="' + CSS.escape(b.dataset.replyOf) + '"]');
    let flashed = false;
    for (let i = 0; i < 20 && !flashed; i++) { flashed = target.classList.contains('chanmsg-flash'); if (!flashed) await new Promise((r) => setTimeout(r, 25)); }
    const others = w.content.querySelectorAll('.chanwin-list .chanmsg-flash').length;
    return { found: true, words, flashed, others, of: b.dataset.replyOf };
  })()`);
  ok(gateOf(q.found) && gateOf(/\S/.test(q.words)) && gateOf(q.flashed) && q.others === 1, `a reply's quote line reads "${(q.words || '').slice(0, 40)}…"; a click flashes the parent — the class on the right data-vid (${q.of}), no other row`, J(q));
  await p1.evaljs(OPEN('lark', 'oc_thr', 'lark', { min: 3 }));
  const nl = await p1.evaljs(`(async () => {
    const w = window.__w.lark;
    const b = w.content.querySelector('.chanmsg[data-vid="om_t2"] .chanmsg-replyq');
    const tag = w.content.querySelector('.chanmsg[data-vid="om_t1"] .chanmsg-in-thread');
    const chip = w.content.querySelector('.chanmsg[data-vid="om_t0"] .chanmsg-thread-chip');
    const words = b ? b.textContent : null;
    const before = [...document.querySelectorAll('.global-toast-body')].length;
    if (b) b.click();
    for (let i = 0; i < 60 && [...document.querySelectorAll('.global-toast-body')].length <= before; i++) await new Promise((r) => setTimeout(r, 100));
    await new Promise((r) => setTimeout(r, 1200));   // …and nothing more after the first
    const toasts = [...document.querySelectorAll('.global-toast-body')].map((x) => x.textContent).slice(before);
    return { words, dim: !!(b && b.classList.contains('chanmsg-replyq-dim')), toasts, tag: tag ? tag.textContent : null, chip: chip ? chip.textContent : null };
  })()`);
  ok(nl.words === '引用了一条尚未加载的消息' && verdictOf(nl.dim), 'a QUOTE of a message never stored (a Lark parent_id with no record, no thread id) is said in words — "引用了一条尚未加载的消息", dim — never a blank', J(nl));
  ok(nl.toasts.filter((x) => x === '那条消息比已加载的内容更早').length === 1, `a click on it says so ONCE (${nl.toasts.length} toast(s): ${nl.toasts.join(' | ')})`, J({ toasts: nl.toasts, errors: p1.errors }));
  ok(nl.tag === '在话题中' && verdictOf(/条回复|打开以加载/.test(nl.chip || '')), `the REAL Lark shape draws: the topic reply's "在话题中" tag and the topic root's chip ("${nl.chip}")`, J(nl));
  // (q) A QUOTE IS A QUOTE — the strip, no tag, no chip on what it quotes, a click jumps (never a pane); 话题, never 线程
  console.log('(q) a quote is a quote, a topic is a topic');
  await p1.evaljs("(() => { for (const x of document.querySelectorAll('.global-toast')) x.remove(); return 1; })()");
  const qv = await p1.evaljs(`(async () => {
    const w = window.__w.lark;
    const row = (v) => w.content.querySelector('.chanwin-main .chanmsg[data-vid="' + v + '"]');
    for (let i = 0; i < 60 && !row('om_q'); i++) await new Promise((r) => setTimeout(r, 100));
    const qr = row('om_q'), pr = row('om_p'), t2 = row('om_t2'), t1 = row('om_t1'), t0 = row('om_t0');
    const strip = qr && qr.querySelector('.chanmsg-replyq');
    const out = {
      strip: strip ? { kind: strip.dataset.placeKind, text: strip.textContent, of: strip.dataset.replyOf } : null,
      quoteTag: !!(qr && qr.querySelector('.chanmsg-in-thread')), t2Tag: !!(t2 && t2.querySelector('.chanmsg-in-thread')), t2Kind: t2 && t2.querySelector('.chanmsg-replyq') ? t2.querySelector('.chanmsg-replyq').dataset.placeKind : null,
      parentChip: !!(pr && pr.querySelector('.chanmsg-thread-chip')),
      topicTag: t1 && t1.querySelector('.chanmsg-in-thread') ? t1.querySelector('.chanmsg-in-thread').textContent : null,
      topicChip: !!(t0 && t0.querySelector('.chanmsg-thread-chip')),
      noThreadWord: !w.content.textContent.includes('线程'),
    };
    if (strip) strip.click();
    let flashed = false;
    for (let i = 0; i < 20 && !flashed; i++) { flashed = !!(pr && pr.classList.contains('chanmsg-flash')); if (!flashed) await new Promise((r) => setTimeout(r, 25)); }
    await new Promise((r) => setTimeout(r, 400));
    const pane0 = w.content.querySelector('.chanthread');
    out.flashed = flashed; out.paneOpen = !!(pane0 && !pane0.hidden);
    return out;
  })()`);
  await p1.shot('q-quote-list.png');
  Object.assign(qv, await p1.evaljs(`(async () => {
    const w = window.__w.lark;
    const out = {};
    const t0 = w.content.querySelector('.chanwin-main .chanmsg[data-vid="om_t0"]');
    // the topic's chip still opens the pane, titled 话题 (never 线程) — the pane is built on its first open
    const chip = t0 && t0.querySelector('.chanmsg-thread-chip');
    if (chip) chip.click();
    let pane = null;
    for (let i = 0; i < 60 && !(pane && !pane.hidden); i++) { pane = w.content.querySelector('.chanthread'); if (!(pane && !pane.hidden)) await new Promise((r) => setTimeout(r, 50)); }
    await new Promise((r) => setTimeout(r, 300));
    out.topicPane = !!(pane && !pane.hidden); out.paneTitle = pane ? (pane.querySelector('.chanthread-head b') || {}).textContent : null;
    out.noThreadWordPane = !w.content.textContent.includes('线程');
    return out;
  })()`));
  await p1.shot('q-topic-pane.png');
  await p1.evaljs("(() => { const pane = window.__w.lark.content.querySelector('.chanthread'); const x = pane && (pane.querySelector('.chanthread-close') || pane.querySelector('.chanthread-back')); if (x) x.click(); return 1; })()");
  ok(gateOf(qv.strip) && qv.strip.kind === 'quote' && qv.strip.of === 'om_p' && gateOf(/Ada/.test(qv.strip.text)) && gateOf(/ship on friday/.test(qv.strip.text)) && !qv.quoteTag, `a Lark reply WITHOUT reply_in_thread draws the quoted original above it ("${qv.strip && qv.strip.text}", data-place-kind "quote") and NO "在话题中" tag`, J(qv));
  ok(!qv.parentChip && !qv.t2Tag && qv.t2Kind === 'quote', 'the message it quotes grows NO topic chip, and the quote of a message never stored carries no tag either', J(qv));
  ok(gateOf(qv.flashed) && !qv.paneOpen, 'a click on the quote strip flashes the quoted message and opens NO pane', J({ flashed: qv.flashed, paneOpen: qv.paneOpen }));
  ok(qv.topicTag === '在话题中' && gateOf(qv.topicChip) && gateOf(qv.topicPane) && qv.paneTitle === '话题', `a real topic keeps its tag ("${qv.topicTag}") and its chip, and the chip opens the pane titled "${qv.paneTitle}"`, J(qv));
  ok(gateOf(qv.noThreadWord) && verdictOf(qv.noThreadWordPane), 'no 线程 anywhere in the zh window (the list, the tags, the pane) — 话题 only');
  const bq = await p1.evaljs(`(() => {
    const w = window.__w.big;
    const quotes = [...w.content.querySelectorAll('.chanwin-main .chanmsg .chanmsg-replyq[data-place-kind="quote"]')].map((s) => s.closest('.chanmsg'));
    const topics = [...w.content.querySelectorAll('.chanwin-main .chanmsg .chanmsg-in-thread')].length;
    return { quotes: quotes.length, tagged: quotes.filter((r) => r.querySelector('.chanmsg-in-thread')).length, topics };
  })()`);
  ok(bq.quotes >= 3 && bq.tagged === 0 && bq.topics >= 1, `the fake-poll big room (both shapes): ${bq.quotes} quotes drawn, ${bq.tagged} of them tagged "in thread"; ${bq.topics} topic replies tagged`, J(bq));
  await p1.evaljs("(() => { for (const x of document.querySelectorAll('.global-toast')) x.remove(); window.app.wm.closeWindow && window.app.wm.closeWindow(window.__w.lark.id); return 1; })()");
}

// ── (b) + (c) THE PANE at 1280 px and a reply in it ──
console.log('(b)(c) the side pane and a reply in the thread');
let paneKey = null;
{
  // back to the bottom of the big room, the main composer holding a draft
  await p1.evaljs(`(() => { const l = ${LIST('big')}; l.scrollTop = l.scrollHeight; const ta = window.__w.big.content.querySelector('.chanwin-main .chanwin-foot textarea'); if (ta) { ta.value = 'main draft 42'; ta.dispatchEvent(new Event('input', { bubbles: true })); } return !!ta; })()`);
  await sleep(400);
  const b = await p1.evaljs(`(async () => {
    const w = window.__w.big;
    const l = w.content.querySelector('.chanwin-main .chanwin-list');
    const chips = [...l.querySelectorAll('.chanmsg-thread-chip')];
    if (!chips.length) return { chips: 0 };
    const chip = chips[chips.length - 1];
    const st0 = l.scrollTop;
    chip.click();
    const pane = w.content.querySelector('.chanthread');
    for (let i = 0; i < 100 && !(pane && !pane.hidden && pane.querySelectorAll('.chanthread-list .chanmsg').length >= 2); i++) await new Promise((r) => setTimeout(r, 50));
    const pr = pane.getBoundingClientRect(), lr = l.getBoundingClientRect();
    return { chips: chips.length, key: chip.dataset.threadKey, side: pane.classList.contains('chanthread-side'), rows: pane.querySelectorAll('.chanthread-list .chanmsg').length, st0, st1: l.scrollTop, paneLeft: Math.round(pr.left), listRight: Math.round(lr.right), paneW: Math.round(pr.width), listW: Math.round(lr.width) };
  })()`);
  paneKey = b.key;
  ok(b.chips >= 1 && gateOf(b.side) && b.rows >= 2 && b.paneLeft >= b.listRight - 2 && b.paneW >= 280 && b.listW >= 280, `the thread chip opens a SIDE pane: two lists in the window (list ${b.listW} px | pane ${b.paneW} px), the root + ${b.rows - 1} repl(y/ies)`, J(b));
  ok(Math.abs(b.st1 - b.st0) <= 2, `the main list's scrollTop is unchanged by the open (${b.st0} → ${b.st1})`);
  await p1.shot('b-side-pane.png');
  // (c) type + send in the pane
  const TEXT = `thread reply ${process.pid}`;
  const c = await p1.evaljs(`(async () => {
    const w = window.__w.big;
    const pane = w.content.querySelector('.chanthread');
    const ta = pane.querySelector('.chanthread-foot textarea');
    if (!ta) return { ta: false, foot: pane.querySelector('.chanthread-foot').textContent };
    ta.value = ${J(TEXT)}; ta.dispatchEvent(new Event('input', { bubbles: true }));
    pane.querySelector('[data-thread-send]').click();
    let inPane = null, inList = null;
    for (let i = 0; i < 200 && !(inPane && inList); i++) {
      inPane = [...pane.querySelectorAll('.chanthread-list .chanmsg')].find((r) => r.textContent.includes(${J(TEXT)})) || null;
      inList = [...w.content.querySelectorAll('.chanwin-main .chanwin-list .chanmsg')].find((r) => r.textContent.includes(${J(TEXT)})) || null;
      if (!(inPane && inList)) await new Promise((r) => setTimeout(r, 100));
    }
    const main = w.content.querySelector('.chanwin-main .chanwin-foot textarea');
    await new Promise((r) => setTimeout(r, 600));   // past the send's own redraw and the broadcasts it caused
    const now = pane.querySelector('.chanthread-foot textarea');
    return { ta: true, inPane: !!inPane, inList: !!inList, tagged: !!(inList && inList.querySelector('.chanmsg-in-thread')), vid: inList ? inList.dataset.vid : null, mainDraft: main ? main.value : null, cleared: !!now && now.value === '' };
  })()`);
  ok(gateOf(c.inPane) && gateOf(c.inList) && gateOf(c.tagged) && verdictOf(c.cleared), 'Reply in thread: the reply appears in the pane AND in the main list with the "in thread" tag; the pane\'s box (the one on screen, after the broadcasts) is empty', J(c));
  ok(c.mainDraft === 'main draft 42', 'the main composer\'s draft is untouched by a send in the pane', J(c.mainDraft));
  const th = await api('GET', `/api/channels/fake-poll/fake-poll-big/thread/${encodeURIComponent(paneKey)}`);
  ok(th.status === 200 && verdictOf((th.json.records || []).some((r) => r.vendorId === c.vid && r.threadKey === th.json.thread.key)), 'the fake received inThread: the vendor put the reply INTO the thread (its threadKey is the thread\'s)', J({ key: th.json.thread && th.json.thread.key, vid: c.vid }));
  await p1.shot('c-thread-reply.png');
  await p1.evaljs("(() => { const x = window.__w.big.content.querySelector('.chanthread-close'); if (x) x.click(); return 1; })()");
}

// ── (d) REACT / UNREACT in the main list — the HOVER BAR's Add reaction by a REAL pointer, the picker by keyboard, the
//    strip patched in place (lane reaction-hover: the `+` chip under every message is gone; adding is the bar) ──
console.log('(d) react / unreact (the hover action bar)');
const RXROW = {};
{
  const prep = await p1.evaljs(`(async () => {
    const w = window.__w.big;
    const l = w.content.querySelector('.chanwin-main .chanwin-list');
    const lr = l.getBoundingClientRect();
    // a row in the UPPER half of the list: the picker opens BELOW the bar's button (createPopover) and must fit there
    const rows = [...l.querySelectorAll('.chanmsg[data-vid]')].filter((r) => { const b = r.getBoundingClientRect(); return b.top >= lr.top + 16 && b.bottom <= lr.top + lr.height * 0.5 && r.querySelector(':scope > .chanmsg-bar [data-act="react"]'); });
    if (!rows.length) return { rows: 0 };
    const row = rows[rows.length - 1];
    const set = await (await fetch('/api/channels/fake-poll/emoji-set')).json();
    // the strip must hold a chip of somebody's before the pick (its node identity is the point): one added through
    // the route (the broadcast patches it in), unless the row has one already
    if (!row.querySelector('.rx-chip')) {
      await fetch('/api/channels/fake-poll/fake-poll-big/messages/' + encodeURIComponent(row.dataset.vid) + '/reactions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: 'bulb' }) });
      for (let i = 0; i < 40 && !row.querySelector('.rx-chip'); i++) await new Promise((r) => setTimeout(r, 100));
    }
    const have = new Set([...row.querySelectorAll('.rx-chip')].map((c) => c.dataset.key));
    const idx = set.quick.findIndex((k) => !have.has(k));
    [...row.querySelectorAll('.rx-chip')].forEach((c, i) => { c.dataset.probe = 'p' + i; });
    // THE GLYPH IS CONTENT: no chip of the window still says :key: for a key the vocabulary draws
    const glyphs = new Map(set.keys.filter((k) => k.glyph).map((k) => [k.key, k.glyph]));
    const named = [...w.content.querySelectorAll('.rx-chip > .rx-name')].map((x) => x.parentElement.dataset.key).filter((k) => glyphs.has(k));
    const drawnGlyphs = w.content.querySelectorAll('.rx-chip > .rx-glyph').length;
    const strips = [...w.content.querySelectorAll('.chanmsg-rx')];
    const body = row.querySelector(':scope > .chanmsg-body') || row;
    const br = body.getBoundingClientRect();
    return { rows: rows.length, vid: row.dataset.vid, key: set.quick[idx], idx, probes: row.querySelectorAll('[data-probe]').length, named, drawnGlyphs,
      plusLeft: w.content.querySelectorAll('.rx-add').length, emptyStrips: strips.filter((x) => !x.querySelector('.rx-chip')).length, strips: strips.length,
      at: { x: Math.round(br.left + Math.min(40, br.width / 2)), y: Math.round(br.top + Math.min(8, br.height / 2)) } };
  })()`);
  Object.assign(RXROW, prep);
  ok(gateOf(prep.named) && prep.named.length === 0 && prep.drawnGlyphs >= 3, `every chip draws the vocabulary's glyph (${prep.drawnGlyphs} glyph chips; none left as :key: for a key that has one — a strip drawn before the set loaded is re-faced in place)`, J(prep.named));
  ok(prep.plusLeft === 0 && prep.strips >= 3 && prep.emptyStrips === 0, `NO "+" chip anywhere in the window and no empty strip — a strip exists only under a message WITH reactions (${prep.strips} strips, ${prep.plusLeft} "+")`, J(prep));
  if (!(prep.rows >= 1 && prep.idx >= 0)) { ok(false, '(d) found no row to react on', J(prep)); process.exit(1); }
  // the pointer rests on the message's text ⇒ its bar shows; a REAL press on the bar's Add reaction opens the picker
  await p1.move(prep.at.x, prep.at.y);
  await sleep(350);   // past the bar's fade (var(--transition))
  const btn = await p1.evaljs(`(() => {
    const row = window.__w.big.content.querySelector('.chanwin-main .chanmsg[data-vid="' + CSS.escape(${J(prep.vid)}) + '"]');
    const b = row.querySelector(':scope > .chanmsg-bar [data-act="react"]');
    const bar = b.closest('.chanmsg-bar');
    const r = b.getBoundingClientRect();
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), bottom: r.bottom, left: r.left, op: getComputedStyle(bar).opacity, pe: getComputedStyle(bar).pointerEvents,
      label: b.getAttribute('aria-label'), title: b.title, svg: !!b.querySelector('svg'), text: b.textContent.trim(), acts: bar.dataset.acts, hit: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b || b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) };
  })()`);
  ok(btn.op === '1' && btn.pe === 'auto' && gateOf(btn.hit) && gateOf(btn.svg) && btn.text === '' && btn.label === '添加表情回应' && verdictOf(/^添加表情回应/.test(btn.title)), `a REAL hover on the message shows its bar (opacity ${btn.op}, actions "${btn.acts}"); Add reaction is an SVG glyph with no text, named "${btn.label}" (title + aria-label), and the point under it IS the button`, J(btn));
  await p1.click(btn.x, btn.y);
  const pick = await p1.evaljs(`(async () => {
    for (let i = 0; i < 40 && !document.querySelector('.rx-picker'); i++) await new Promise((r) => setTimeout(r, 50));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const p = document.querySelector('.rx-picker');
    const row = window.__w.big.content.querySelector('.chanwin-main .chanmsg[data-vid="' + CSS.escape(${J(prep.vid)}) + '"]');
    const pr = p ? p.getBoundingClientRect() : null;
    return { picker: !!p, top: pr ? pr.top : null, left: pr ? pr.left : null, right: pr ? pr.right : null, vw: innerWidth, focused: document.activeElement && document.activeElement.dataset.key, probes: row.querySelectorAll('[data-probe]').length, barOpen: row.querySelector(':scope > .chanmsg-bar').classList.contains('open') };
  })()`);
  // the pointer leaves the message while the picker is open: the bar stays (its picker hangs from it)
  await p1.move(4, 4);
  await sleep(350);
  const held = await p1.evaljs(`(() => { const bar = window.__w.big.content.querySelector('.chanwin-main .chanmsg[data-vid="' + CSS.escape(${J(prep.vid)}) + '"] > .chanmsg-bar'); return { op: getComputedStyle(bar).opacity, picker: !!document.querySelector('.rx-picker') }; })()`);
  // createPopover anchors at the button's bottom-left and pulls a picker that would leave the viewport back inside it —
  // the bar sits at the message's RIGHT edge, so the picker either starts at the button or ends at the viewport's edge
  // with the button above it
  const under = pick.picker && Math.abs(pick.top - (btn.bottom + 2)) <= 3 && (Math.abs(pick.left - btn.left) <= 3 || (pick.left < btn.left && pick.right >= btn.left + 1 && pick.right <= pick.vw));
  ok(gateOf(under) && gateOf(pick.focused) && pick.probes >= 1, `the press opens THE picker anchored under the bar's button (its top ${pick.top && Math.round(pick.top)} = the button's bottom ${Math.round(btn.bottom)} + 2; it spans ${pick.left && Math.round(pick.left)}–${pick.right && Math.round(pick.right)} px over the button at ${Math.round(btn.left)} px) with the first quick emoji focused (${pick.focused}); the pick will be the ${prep.idx + 1}th quick key "${prep.key}"`, J({ pick, btn }));
  ok(gateOf(pick.barOpen) && held.op === '1' && verdictOf(held.picker), 'the bar stays shown while its picker is open, even with the pointer gone (.open)', J(held));
  for (let i = 0; i < prep.idx; i++) await p1.key('ArrowRight', 'ArrowRight', 39);
  const foc = await p1.evaljs('document.activeElement && document.activeElement.dataset.key || null');
  await p1.key('Enter', 'Enter', 13);
  const d1 = await p1.evaljs(`(async () => {
    const row = window.__w.big.content.querySelector('.chanwin-main .chanmsg[data-vid="' + CSS.escape(${J(prep.vid)}) + '"]');
    let chip = null;
    for (let i = 0; i < 60 && !chip; i++) { chip = row.querySelector('.rx-chip.rx-mine[data-key="' + CSS.escape(${J(prep.key)}) + '"]'); if (!chip) await new Promise((r) => setTimeout(r, 100)); }
    const probes = [...row.querySelectorAll('[data-probe]')].filter((c) => c.isConnected).length;
    return { chip: !!chip, n: chip ? chip.querySelector('.rx-n').textContent : null, pressed: chip ? chip.getAttribute('aria-pressed') : null, probes, picker: !!document.querySelector('.rx-picker') };
  })()`);
  ok(foc === prep.key && gateOf(d1.chip) && d1.n === '1' && d1.pressed === 'true' && !d1.picker, `arrows + Enter picked "${foc}": the chip appears .rx-mine with count 1 (aria-pressed) and the picker closed`, J(d1));
  ok(d1.probes === prep.probes, `the strip's other chips are the very same DOM nodes (${d1.probes}/${prep.probes} probes kept)`);
  const d2 = await p1.evaljs(`(async () => {
    const row = window.__w.big.content.querySelector('.chanwin-main .chanmsg[data-vid="' + CSS.escape(${J(prep.vid)}) + '"]');
    row.querySelector('.rx-chip.rx-mine[data-key="' + CSS.escape(${J(prep.key)}) + '"]').click();
    let gone = false;
    for (let i = 0; i < 60 && !gone; i++) { gone = !row.querySelector('.rx-chip[data-key="' + CSS.escape(${J(prep.key)}) + '"]'); if (!gone) await new Promise((r) => setTimeout(r, 100)); }
    return { gone, probes: [...row.querySelectorAll('[data-probe]')].filter((c) => c.isConnected).length };
  })()`);
  ok(gateOf(d2.gone) && d2.probes === prep.probes, `a click on our chip removes the reaction — the chip is gone, the other ${d2.probes} chips kept`, J(d2));
}

// ── (r) THE BAR NEVER MOVES THE LAYOUT (lane reaction-hover — the owner: "不改变上下布局关系") + THE KEYBOARD ──
//    Two messages of the big room — one with no reaction, one with reactions — measured in five states: the pointer
//    away, the pointer on the message (a REAL hover), the keyboard inside the bar (a REAL Tab: focus-visible, the
//    pointer away), the bar REMOVED from the DOM (the reference), and (the bare one) with a reaction added and taken
//    back through the route. The row's offsetHeight, the next row's offsetTop and the list's scrollHeight are the same
//    in every state; the bar sits at the right edge with its middle on the head line; hidden it takes no press.
//    Then the PIXELS: the rest shot vs the keyboard shot, and the hovered shot vs the same with the bar hidden — every
//    differing pixel lies inside the bar's box; and the rest vs hovered — outside the bar's box only the row's own
//    4 % hover wash differs (no glyph moved: a moved text line differs by far more than a wash).
console.log('(r) the bar is an overlay: geometry in five states, the pixels, the keyboard');
{
  await p1.move(4, 4);
  await p1.evaljs("(() => { for (const p of document.querySelectorAll('.rx-picker, .rx-who, .context-menu')) p.remove(); const l = " + LIST('big') + "; l.scrollTop = l.scrollHeight; return 1; })()");
  await sleep(500);
  // the two rows: a HEAD row (a run's first message — its bar centres on the name line) with no reaction, plain (all
  // three actions), with no focusable of its own (its bar is the next tab stop after the row above); and one WITH chips
  // candidates from the whole list; each is scrolled to the middle and given the reaction trickle's time (its debounce +
  // the call) — a row the trickle grows a strip on is not "bare" any more, the next candidate is taken
  const pickRows = await p1.evaljs(`(async () => {
    const l = ${LIST('big')};
    const rows = [...l.querySelectorAll('.chanmsg[data-vid]')];
    const bareOk = (r) => !r.classList.contains('chanmsg-cont') && r.querySelector(':scope > .chanmsg-head') && !r.querySelector('.chanmsg-rx') && r.querySelector(':scope > .chanmsg-bar')?.dataset.acts === 'react thread quote' && !r.querySelector('a[href], img') && r.nextElementSibling;
    const richOk = (r) => r.querySelector('.chanmsg-rx .rx-chip') && r.querySelector(':scope > .chanmsg-bar') && r.nextElementSibling;
    const settle = async (r) => { r.scrollIntoView({ block: 'center' }); await new Promise((x) => setTimeout(x, 2600)); };
    let a = null, tried = 0;
    for (const r of rows.filter(bareOk).reverse().slice(0, 6)) { tried++; await settle(r); if (bareOk(r)) { a = r; break; } }
    const b = rows.filter(richOk).reverse()[0] || null;
    if (a) a.dataset.geo = 'bare';
    if (b) b.dataset.geo = 'rich';
    return { bare: a ? a.dataset.vid : null, rich: b ? b.dataset.vid : null, nBare: rows.filter(bareOk).length, nRich: rows.filter(richOk).length, tried, heads: rows.filter((r) => !r.classList.contains('chanmsg-cont')).length, acts: [...new Set(rows.map((r) => r.querySelector(':scope > .chanmsg-bar')?.dataset.acts || '(none)'))] };
  })()`);
  ok(!!pickRows.bare && !!pickRows.rich, `two rows to measure: "${pickRows.bare}" (no reaction, head row, react · thread · quote) and "${pickRows.rich}" (with reactions)`, J(pickRows));
  const GEO = (tag) => `(() => {
    const row = document.querySelector('[data-geo="${tag}"]');
    const next = row.nextElementSibling;
    const l = row.closest('.chanwin-list');
    const bar = row.querySelector(':scope > .chanmsg-bar');
    const head = row.querySelector(':scope > .chanmsg-head');
    const br = bar ? bar.getBoundingClientRect() : null, rr = row.getBoundingClientRect(), hr = head ? head.getBoundingClientRect() : null;
    const cs = bar ? getComputedStyle(bar) : null;
    const hitAt = br ? document.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2) : null;
    return { h: row.offsetHeight, next: next.offsetTop, sh: l.scrollHeight, top: Math.round(rr.top * 10) / 10,
      bar: br ? { left: br.left, right: br.right, top: br.top, bottom: br.bottom, mid: (br.top + br.bottom) / 2 } : null,
      rowRight: rr.right, rowLeft: rr.left, rowTop: rr.top, rowBottom: rr.bottom, headMid: hr ? (hr.top + hr.bottom) / 2 : null,
      op: cs ? cs.opacity : null, pe: cs ? cs.pointerEvents : null, vis: cs ? cs.visibility : null, disp: cs ? cs.display : null,
      hitBar: !!(bar && hitAt && bar.contains(hitAt)), strip: !!row.querySelector(':scope > .chanmsg-rx'), active: document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.act || null : null, activeInBar: !!(bar && bar.contains(document.activeElement)) };
  })()`;
  const same = (a, b) => a.h === b.h && a.next === b.next && a.sh === b.sh && a.top === b.top;
  const pointAt = async (tag) => p1.evaljs(`(() => { const b = document.querySelector('[data-geo="${tag}"] > .chanmsg-body').getBoundingClientRect(); return { x: Math.round(b.left + Math.min(30, b.width / 2)), y: Math.round(b.top + Math.min(8, b.height / 2)) }; })()`);
  // the keyboard: focus the tab stop just BEFORE the row's bar (in document order), then a REAL Tab
  const tabInto = async (tag) => {
    await p1.evaljs(`(() => {
      const row = document.querySelector('[data-geo="${tag}"]');
      const target = row.querySelector(':scope > .chanmsg-bar .chanmsg-bar-btn');
      const all = [...document.querySelectorAll('button, a[href], input, textarea, select, [tabindex]')].filter((e) => e.tabIndex >= 0 && !e.disabled && e.getClientRects().length);
      const i = all.indexOf(target);
      if (i > 0) all[i - 1].focus({ preventScroll: true });
      return i;
    })()`);
    await p1.key('Tab', 'Tab', 9);
    await sleep(350);
  };
  const MEASURE = async (tag) => {
    const out = {};
    await p1.evaljs(`(() => { document.querySelector('[data-geo="${tag}"]').scrollIntoView({ block: 'center' }); return 1; })()`);
    await p1.move(4, 4); await sleep(600);
    out.rest = await p1.evaljs(GEO(tag));
    const at = await pointAt(tag);
    await p1.move(at.x, at.y); await sleep(350);
    out.hover = await p1.evaljs(GEO(tag));
    await p1.move(4, 4); await sleep(350);
    await tabInto(tag);
    out.key = await p1.evaljs(GEO(tag));
    await p1.evaljs("(() => { document.activeElement && document.activeElement.blur(); return 1; })()");
    await sleep(350);
    out.gone = await p1.evaljs(`(() => { const row = document.querySelector('[data-geo="${tag}"]'); const bar = row.querySelector(':scope > .chanmsg-bar'); window.__barHeld = bar; bar.remove(); return 1; })()`).then(() => p1.evaljs(GEO(tag)));
    await p1.evaljs(`(() => { document.querySelector('[data-geo="${tag}"]').appendChild(window.__barHeld); window.__barHeld = null; return 1; })()`);
    return out;
  };
  const g1 = await MEASURE('bare');
  const g2 = await MEASURE('rich');
  for (const [tag, g] of [['no reaction', g1], ['with reactions', g2]]) {
    ok(gateOf(same(g.rest, g.hover)) && gateOf(same(g.rest, g.key)) && verdictOf(same(g.rest, g.gone)), `GEOMETRY (${tag}): the row's offsetHeight ${g.rest.h} px, the next row's offsetTop ${g.rest.next} px and the list's scrollHeight ${g.rest.sh} px are identical with the pointer away / on the message / the keyboard in the bar / the bar removed from the DOM`, J({ rest: [g.rest.h, g.rest.next, g.rest.sh, g.rest.top], hover: [g.hover.h, g.hover.next, g.hover.sh, g.hover.top], key: [g.key.h, g.key.next, g.key.sh, g.key.top], gone: [g.gone.h, g.gone.next, g.gone.sh, g.gone.top] }));
    ok(g.rest.op === '0' && g.rest.pe === 'none' && !g.rest.hitBar && g.hover.op === '1' && g.hover.pe === 'auto' && verdictOf(g.hover.hitBar), `VISIBILITY (${tag}): hidden at rest (opacity ${g.rest.op}, the press at its middle reaches the message, not the bar); shown under the pointer (opacity ${g.hover.op}, the bar takes the press)`, J({ rest: [g.rest.op, g.rest.pe, g.rest.hitBar], hover: [g.hover.op, g.hover.pe, g.hover.hitBar] }));
    ok(g.key.op === '1' && gateOf(g.key.activeInBar) && g.key.active === 'react', `KEYBOARD (${tag}): a REAL Tab from the stop before it lands on the bar's first button (${g.key.active}) and the bar shows with the pointer away`, J({ op: g.key.op, active: g.key.active }));
  }
  const b1 = g1.hover.bar;
  ok(gateOf(b1) && b1.right <= g1.hover.rowRight - 1 && b1.right >= g1.hover.rowRight - 12 && b1.left > g1.hover.rowLeft + (g1.hover.rowRight - g1.hover.rowLeft) / 2, `POSITION: the bar sits at the message's RIGHT edge (its right ${b1 && Math.round(b1.right)} px, the row's ${Math.round(g1.hover.rowRight)} px)`, J(b1));
  ok(gateOf(b1) && g1.hover.headMid !== null && Math.abs(b1.mid - g1.hover.headMid) <= 1.5, `POSITION: its middle is on the head line (bar ${b1 && b1.mid.toFixed(1)} px, head line ${g1.hover.headMid && g1.hover.headMid.toFixed(1)} px)`, J({ bar: b1, head: g1.hover.headMid }));
  // WITH AND WITHOUT REACTIONS: the bare row grows a strip for a reaction (that is content) and closes up EXACTLY when
  // it is taken back — no line was ever reserved; under the pointer the grown row keeps its height too
  const bareVid = pickRows.bare;
  const rxUrl = `/api/channels/fake-poll/fake-poll-big/messages/${encodeURIComponent(bareVid)}/reactions`;
  const addR = await api('POST', rxUrl, { key: 'tea' });
  const grown = await p1.evaljs(`(async () => { const row = document.querySelector('[data-geo="bare"]'); for (let i = 0; i < 60 && !row.querySelector('.chanmsg-rx'); i++) await new Promise((r) => setTimeout(r, 100)); return 1; })()`).then(() => p1.evaljs(GEO('bare')));
  const gAt = await pointAt('bare');
  await p1.move(gAt.x, gAt.y); await sleep(350);
  const grownHover = await p1.evaljs(GEO('bare'));
  await p1.move(4, 4); await sleep(200);
  const delR = await api('DELETE', `${rxUrl}/tea`);
  const back = await p1.evaljs(`(async () => { const row = document.querySelector('[data-geo="bare"]'); for (let i = 0; i < 60 && row.querySelector('.chanmsg-rx'); i++) await new Promise((r) => setTimeout(r, 100)); return 1; })()`).then(() => p1.evaljs(GEO('bare')));
  ok(addR.status === 200 && gateOf(grown.strip) && grown.h > g1.rest.h && verdictOf(same(grown, grownHover)), `WITH a reaction the row grows by its strip (${g1.rest.h} → ${grown.h} px) and keeps that height under the pointer (${grownHover.h} px, next row ${grown.next} = ${grownHover.next})`, J({ add: addR.status, grown: [grown.h, grown.next], hover: [grownHover.h, grownHover.next] }));
  ok(delR.status === 200 && !back.strip && back.h === g1.rest.h && back.next === g1.rest.next, `taken back, the row closes up EXACTLY (${grown.h} → ${back.h} px = ${g1.rest.h} px before; next row ${back.next} = ${g1.rest.next}) — no line is reserved for adding one`, J({ del: delR.status, back: [back.h, back.next], before: [g1.rest.h, g1.rest.next] }));

  // ── THE PIXELS: shots of the bare row at rest / keyboard / hovered / hovered with the bar hidden ──
  await p1.evaljs(`(() => { document.querySelector('[data-geo="bare"]').scrollIntoView({ block: 'center' }); return 1; })()`);
  await sleep(600);
  const clipOf = await p1.evaljs(`(() => { const row = document.querySelector('[data-geo="bare"]'); const r = row.getBoundingClientRect(); const lr = row.closest('.chanwin-list').getBoundingClientRect(); const y0 = Math.max(lr.top, r.top - 10), y1 = Math.min(lr.bottom, r.bottom + 10); return { x: Math.round(r.left), y: Math.round(y0), width: Math.round(r.width), height: Math.round(y1 - y0) }; })()`);
  await p1.move(4, 4); await sleep(350);
  const shotRest = await p1.capture({ ...clipOf, name: 'r-row-rest.png' });
  await tabInto('bare');
  const keyGeo = await p1.evaljs(GEO('bare'));
  const shotKey = await p1.capture({ ...clipOf, name: 'r-row-keyboard.png' });
  await p1.evaljs("(() => { document.activeElement && document.activeElement.blur(); return 1; })()");
  const hAt = await pointAt('bare');
  await p1.move(hAt.x, hAt.y); await sleep(350);
  const hoverGeo = await p1.evaljs(GEO('bare'));
  const shotHover = await p1.capture({ ...clipOf, name: 'r-row-hover.png' });
  await p1.evaljs("(() => { const s = document.createElement('style'); s.id = '__nobar'; s.textContent = '.chanmsg-bar { visibility: hidden !important; transition: none !important; }'; document.head.appendChild(s); return 1; })()");
  await sleep(100);
  const shotHoverNoBar = await p1.capture({ ...clipOf, name: 'r-row-hover-nobar.png' });
  await p1.evaljs("(() => { document.getElementById('__nobar')?.remove(); return 1; })()");
  await p1.move(4, 4); await sleep(200);
  // the comparison in the page (canvas): the bounding box of every differing pixel, the largest channel delta outside a box
  // RASTER NOISE (measured, run 5 of this lane: ONE pixel 4/255 off at a glyph edge when the bar's compositing layer
  // came up): a pixel outside the bar's box that differs by ≤ NOISE/255 is antialiasing, at most NOISE_PX of them;
  // anything the bar could MOVE (a glyph, an edge, a background) differs by far more, over many pixels
  const NOISE = 8, NOISE_PX = 4;
  const DIFF = (a, b, box) => `(async () => {
    const NOISE = ${NOISE};
    const load = async (d) => { const img = new Image(); img.src = 'data:image/png;base64,' + d; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, c.width, c.height); };
    const A = await load(${J(a)}), B = await load(${J(b)});
    if (A.width !== B.width || A.height !== B.height) return { sizeMismatch: true };
    const box = ${J(box)};
    let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, outside = 0, outsideMax = 0, outsideStrong = 0;
    for (let y = 0; y < A.height; y++) for (let x = 0; x < A.width; x++) {
      const i = (y * A.width + x) * 4;
      const d = Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2]));
      if (!d) continue;
      n++; if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y;
      if (box && !(x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1)) { outside++; if (d > outsideMax) outsideMax = d; if (d > NOISE) outsideStrong++; }
    }
    return { n, box: n ? { x0, y0, x1, y1 } : null, outside, outsideMax, outsideStrong, w: A.width, h: A.height };
  })()`;
  // the bar's box in the clip's pixels (+1 px: its shadow's antialiased edge stays inside the bar's own paint box + the shadow)
  const barBox = (geo, pad) => ({ x0: Math.floor(geo.bar.left - clipOf.x) - pad, y0: Math.floor(geo.bar.top - clipOf.y) - pad, x1: Math.ceil(geo.bar.right - clipOf.x) + pad, y1: Math.ceil(geo.bar.bottom - clipOf.y) + pad });
  // the shadow (var(--shadow-window): 0 4px 16px in light, 0 8px 32px in dark) paints past the border box — the bar's
  // OWN paint box is its border box grown by the shadow's offset + blur; measured from the computed shadow
  const shadowPad = await p1.evaljs(`(() => { const s = getComputedStyle(document.querySelector('[data-geo="bare"] > .chanmsg-bar')).boxShadow; const n = (s.match(/-?\\d+(\\.\\d+)?px/g) || []).map((x) => Math.abs(parseFloat(x))); return Math.ceil((n[1] || 0) + (n[2] || 0)) + 1; })()`);
  const kBox = barBox(keyGeo, shadowPad), hBox = barBox(hoverGeo, shadowPad);
  const dKey = await p1.evaljs(DIFF(shotRest, shotKey, kBox));
  const dBar = await p1.evaljs(DIFF(shotHover, shotHoverNoBar, hBox));
  const dHover = await p1.evaljs(DIFF(shotRest, shotHover, hBox));
  ok(gateOf(shotRest) && dKey.n > 50 && dKey.outsideStrong === 0 && dKey.outside <= NOISE_PX, `PIXELS — at rest vs the keyboard in the bar: ${dKey.n} pixels differ, every one but ${dKey.outside} raster-noise pixel(s) (≤ ${dKey.outsideMax}/255) inside the bar's box (bar ${J(kBox)}, shadow pad ${shadowPad} px) — the message itself is pixel-identical`, J(dKey));
  ok(dBar.n > 50 && dBar.outsideStrong === 0 && dBar.outside <= NOISE_PX, `PIXELS — hovered vs hovered with the bar hidden: ${dBar.n} pixels differ, every one but ${dBar.outside} raster-noise pixel(s) (≤ ${dBar.outsideMax}/255) inside the bar's box (${J(hBox)})`, J(dBar));
  ok(dHover.n > 0 && dHover.outsideMax <= 16, `PIXELS — at rest vs hovered: outside the bar's box only the row's own hover wash differs (${dHover.outside} pixels, the largest channel delta ${dHover.outsideMax} ≤ 16 — a moved glyph differs by far more)`, J(dHover));

  // ── THE KEYBOARD INSIDE THE BAR: ← → move (one tab stop), Enter = the action, Esc closes the picker and gives the
  //    keyboard back to the bar's button (the data-popover protocol) ──
  await tabInto('bare');
  await p1.key('ArrowRight', 'ArrowRight', 39);
  const k1 = await p1.evaljs(`(() => { const bar = document.querySelector('[data-geo="bare"] > .chanmsg-bar'); return { act: document.activeElement.dataset.act, tabs: [...bar.querySelectorAll('.chanmsg-bar-btn')].map((b) => b.tabIndex).join(','), op: getComputedStyle(bar).opacity }; })()`);
  await p1.key('ArrowLeft', 'ArrowLeft', 37);
  await p1.key('Enter', 'Enter', 13, '\r');
  const k2 = await p1.evaljs(`(async () => { for (let i = 0; i < 40 && !document.querySelector('.rx-picker'); i++) await new Promise((r) => setTimeout(r, 50)); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return { picker: !!document.querySelector('.rx-picker'), inPicker: !!(document.activeElement && document.activeElement.closest('.rx-picker')) }; })()`);
  await p1.key('Escape', 'Escape', 27);
  await sleep(300);
  const k3 = await p1.evaljs(`(() => { const bar = document.querySelector('[data-geo="bare"] > .chanmsg-bar'); return { picker: !!document.querySelector('.rx-picker'), act: document.activeElement && document.activeElement.dataset.act, inBar: bar.contains(document.activeElement), op: getComputedStyle(bar).opacity, open: bar.classList.contains('open') }; })()`);
  ok(k1.act === 'thread' && k1.tabs === '-1,0,-1' && k1.op === '1', `→ moves inside the bar (to "${k1.act}"; ONE tab stop follows it: ${k1.tabs})`, J(k1));
  ok(gateOf(k2.picker) && gateOf(k2.inPicker) && !k3.picker && gateOf(k3.inBar) && k3.act === 'react' && k3.op === '1' && !k3.open, 'Enter on Add reaction opens the picker with the keyboard in it; Esc closes it and the keyboard is back on the bar\'s Add reaction, the bar still shown', J({ k2, k3 }));
  await p1.evaljs("(() => { document.activeElement && document.activeElement.blur(); for (const e of document.querySelectorAll('[data-geo]')) delete e.dataset.geo; return 1; })()");
}

// ── (t) REPLY IN THREAD and QUOTE from the bar (lane reaction-hover — the owner: "把 reply in thread，quote 也都放在鼠标
//    悬浮按钮里"): a plain message is QUOTED (the composer says so; the send carries the quote; the new message shows
//    what it quotes); a topic's message offers no Quote; Reply in thread on a reply inside a topic opens that topic
//    answering it; on a plain message it opens a NEW thread rooted at it, whose first reply makes it a topic ──
console.log('(t) reply in thread and quote from the bar');
{
  await p1.move(4, 4);
  await p1.evaljs("(() => { const l = " + LIST('big') + "; l.scrollTop = l.scrollHeight; return 1; })()");
  await sleep(400);
  const barBtn = (vid, act) => p1.evaljs(`(() => { const row = window.__w.big.content.querySelector('.chanwin-main .chanmsg[data-vid="' + CSS.escape(${J(vid)}) + '"]'); const b = row && row.querySelector(':scope > .chanmsg-bar [data-act="${act}"]'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), label: b.getAttribute('aria-label') }; })()`);
  // 2.369.200 integration (the heavy run's red, reproduced alone at load ~25): a row scrolled into view gets its reaction strip /
  // thread chip from a fetch that can land AFTER the measure — a row above grew 34 px between barBtn and the press, and the
  // press hit a paragraph. The row is measured only once it holds still (its top and height unchanged over two reads).
  const rowStill = async (vid) => { let last = null; for (let i = 0; i < 40; i++) { const r = await p1.evaljs(`(() => { const row = window.__w.big.content.querySelector('.chanwin-main .chanmsg[data-vid="' + CSS.escape(${J(vid)}) + '"]'); if (!row) return null; const q = row.getBoundingClientRect(); const l = row.closest('.chanwin-list'); return Math.round(q.top) + ':' + Math.round(q.height) + ':' + (l ? l.scrollHeight : 0); })()`); if (r !== null && r === last) return true; last = r; await sleep(200); } return false; };
  const hoverRow = async (vid) => { await p1.evaljs(`(() => { window.__w.big.content.querySelector('.chanwin-main .chanmsg[data-vid="' + CSS.escape(${J(vid)}) + '"]').scrollIntoView({ block: 'center' }); return 1; })()`); await sleep(200); await rowStill(vid); const at = await p1.evaljs(`(() => { const row = window.__w.big.content.querySelector('.chanwin-main .chanmsg[data-vid="' + CSS.escape(${J(vid)}) + '"]'); const b = (row.querySelector(':scope > .chanmsg-body') || row).getBoundingClientRect(); return { x: Math.round(b.left + Math.min(30, b.width / 2)), y: Math.round(b.top + Math.min(8, b.height / 2)) }; })()`); await p1.move(at.x, at.y); await sleep(350); await rowStill(vid); };
  const kinds = await p1.evaljs(`(() => {
    const rows = [...window.__w.big.content.querySelectorAll('.chanwin-main .chanmsg[data-vid]')];
    const kindOf = (r) => (r._place && r._place.kind) || 'plain';
    const pick = (f) => rows.filter(f).slice(-3)[0] || null;
    const plain = rows.filter((r) => kindOf(r) === 'plain' && r.querySelector(':scope > .chanmsg-bar') && r.querySelector(':scope > .chanmsg-body') && (r.querySelector(':scope > .chanmsg-body').textContent || '').trim());
    const topicReply = pick((r) => kindOf(r) === 'topic-reply' && r.querySelector(':scope > .chanmsg-bar'));
    const acts = (r) => r ? r.querySelector(':scope > .chanmsg-bar').dataset.acts : null;
    const census = {};
    for (const r of rows) { const k = kindOf(r); const a = r.querySelector(':scope > .chanmsg-bar') ? r.querySelector(':scope > .chanmsg-bar').dataset.acts : '(none)'; census[k + ' → ' + a] = (census[k + ' → ' + a] || 0) + 1; }
    const q = plain[plain.length - 2] || null, p = plain[plain.length - 4] || null;
    return { census, quoteVid: q ? q.dataset.vid : null, quoteWho: q ? q.querySelector('.chanmsg-head b, b')?.textContent || null : null, threadVid: p ? p.dataset.vid : null, topicReply: topicReply ? topicReply.dataset.vid : null, topicReplyActs: acts(topicReply) };
  })()`);
  const bad = Object.keys(kinds.census).filter((k) => (/^topic-/.test(k) && /quote/.test(k.split(' → ')[1])) || (/^(plain|quote) → /.test(k) && k.split(' → ')[1] !== 'react thread quote'));
  ok(bad.length === 0 && gateOf(kinds.quoteVid) && gateOf(kinds.threadVid) && verdictOf(kinds.topicReply), `every drawn row's bar follows the table — plain / quote: react · thread · quote; inside a topic: no Quote (${Object.entries(kinds.census).map(([k, n]) => k + ' ×' + n).join('; ')})`, J({ bad, kinds }));
  // QUOTE
  await hoverRow(kinds.quoteVid);
  const qb = await barBtn(kinds.quoteVid, 'quote');
  ok(!!qb && qb.label === '引用', `the plain message's bar names its Quote "${qb && qb.label}"`, J(qb));
  await p1.click(qb.x, qb.y);
  await sleep(300);
  const QTEXT = `quoted reply ${process.pid}`;
  const q1 = await p1.evaljs(`(() => { const foot = window.__w.big.content.querySelector('.chanwin-main .chanwin-foot'); const line = foot.querySelector('.chanwin-quote'); const ta = foot.querySelector('textarea'); return { line: line ? line.textContent : null, of: line ? line.dataset.quoteOf : null, focused: document.activeElement === ta, draft: ta ? ta.value : null }; })()`);
  ok(gateOf(q1.line) && q1.of === kinds.quoteVid && gateOf(/引用回复/.test(q1.line)) && gateOf(q1.focused) && q1.draft === 'main draft 42', `Quote puts the quote above the composer ("${q1.line}"), the keyboard in the box, the draft kept`, J(q1));
  const q2 = await p1.evaljs(`(async () => {
    const w = window.__w.big;
    const ta = w.content.querySelector('.chanwin-main .chanwin-foot textarea');
    ta.value = ${J(QTEXT)}; ta.dispatchEvent(new Event('input', { bubbles: true }));
    w.content.querySelector('.chanwin-main [data-channel-direct]').click();
    let row = null;
    for (let i = 0; i < 200 && !row; i++) { row = [...w.content.querySelectorAll('.chanwin-main .chanwin-list .chanmsg')].find((r) => r.textContent.includes(${J(QTEXT)})) || null; if (!row) await new Promise((r) => setTimeout(r, 100)); }
    await new Promise((r) => setTimeout(r, 400));
    const strip = row && row.querySelector('.chanmsg-replyq');
    return { row: !!row, of: strip ? strip.dataset.replyOf : null, kind: strip ? strip.dataset.placeKind : null, line: !!w.content.querySelector('.chanwin-main .chanwin-quote'), vid: row ? row.dataset.vid : null };
  })()`);
  const sent = await api('GET', '/api/channels/fake-poll/fake-poll-big/messages?limit=20');
  const rec = (sent.json.records || []).find((r) => r.vendorId === q2.vid);
  ok(gateOf(q2.row) && q2.of === kinds.quoteVid && q2.kind === 'quote' && !q2.line && gateOf(rec) && rec.replyTo === kinds.quoteVid, `the send carried the quote: the new message shows what it quotes (data-place-kind "${q2.kind}", of ${q2.of}), the stored record answers ${rec && rec.replyTo}, and the composer's quote line is gone`, J({ q2, replyTo: rec && rec.replyTo }));
  await p1.evaljs("(() => { const ta = window.__w.big.content.querySelector('.chanwin-main .chanwin-foot textarea'); if (ta) { ta.value = 'main draft 42'; ta.dispatchEvent(new Event('input', { bubbles: true })); } return 1; })()");
  // REPLY IN THREAD on a reply INSIDE a topic: no Quote; the pane opens on that topic, answering this reply
  ok(kinds.topicReplyActs === 'react thread', `a reply inside a topic offers no Quote (its bar: "${kinds.topicReplyActs}")`);
  await hoverRow(kinds.topicReply);
  const tb = await barBtn(kinds.topicReply, 'thread');
  await p1.click(tb.x, tb.y);
  const t1 = await p1.evaljs(`(async () => {
    const w = window.__w.big;
    const pane = w.content.querySelector('.chanthread');
    for (let i = 0; i < 100 && !(pane && !pane.hidden && pane.querySelector('.chanthread-foot textarea')); i++) await new Promise((r) => setTimeout(r, 50));
    await new Promise((r) => setTimeout(r, 300));
    const row = w.content.querySelector('.chanwin-main .chanmsg[data-vid="' + CSS.escape(${J(kinds.topicReply)}) + '"]');
    const who = row && row._place && row._place.thread ? null : null;
    const target = pane.querySelector('.chanthread-target');
    return { open: !pane.hidden, target: target ? target.textContent : null, focused: document.activeElement === pane.querySelector('.chanthread-foot textarea'), inPane: !!pane.querySelector('.chanthread-list .chanmsg[data-vid="' + CSS.escape(${J(kinds.topicReply)}) + '"]') };
  })()`);
  ok(tb.label === '在话题中回复' && gateOf(t1.open) && gateOf(t1.inPane) && gateOf(/^回复 /.test(t1.target || '')) && verdictOf(t1.focused), `"${tb.label}" on a topic reply opens its topic in the pane answering THAT reply ("${t1.target}"), the keyboard in the pane's box`, J(t1));
  // in the pane: a reply's bar picks it; the root's bar answers the thread itself
  const pr = await p1.evaljs(`(() => { const pane = window.__w.big.content.querySelector('.chanthread'); const rows = [...pane.querySelectorAll('.chanthread-list .chanmsg[data-vid]')]; const root = rows.find((r) => r.classList.contains('chanthread-rootrow')); const reply = rows.filter((r) => !r.classList.contains('chanthread-rootrow')).pop(); const acts = (r) => r && r.querySelector(':scope > .chanmsg-bar') ? r.querySelector(':scope > .chanmsg-bar').dataset.acts : null; return { root: root ? root.dataset.vid : null, reply: reply ? reply.dataset.vid : null, rootActs: acts(root), replyActs: acts(reply), replyLabel: reply ? reply.querySelector(':scope > .chanmsg-bar [data-act="thread"]').getAttribute('aria-label') : null, picks: pane.querySelectorAll('.chanthread-pick').length }; })()`);
  ok(pr.rootActs === 'react thread' && pr.replyActs === 'react thread' && pr.replyLabel === '在话题中回复这条消息' && pr.picks === 0, `in the pane every row's bar is react · thread (never Quote); a reply's is "${pr.replyLabel}"; the old ↩ button is gone (${pr.picks})`, J(pr));
  await p1.evaljs(`(() => { const pane = window.__w.big.content.querySelector('.chanthread'); const r = pane.querySelector('.chanthread-list .chanmsg[data-vid="' + CSS.escape(${J(pr.root)}) + '"]'); r.scrollIntoView({ block: 'center' }); return 1; })()`);
  const rootAt = await p1.evaljs(`(() => { const r = window.__w.big.content.querySelector('.chanthread .chanmsg[data-vid="' + CSS.escape(${J(pr.root)}) + '"] > .chanmsg-body').getBoundingClientRect(); return { x: Math.round(r.left + 20), y: Math.round(r.top + 6) }; })()`);
  await p1.move(rootAt.x, rootAt.y); await sleep(350);
  const rb = await p1.evaljs(`(() => { const b = window.__w.big.content.querySelector('.chanthread .chanmsg[data-vid="' + CSS.escape(${J(pr.root)}) + '"] > .chanmsg-bar [data-act="thread"]'); const r = b.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
  await p1.click(rb.x, rb.y);
  await sleep(250);
  const t2 = await p1.evaljs(`(() => { const pane = window.__w.big.content.querySelector('.chanthread'); return { target: !!pane.querySelector('.chanthread-target'), focused: document.activeElement === pane.querySelector('.chanthread-foot textarea') }; })()`);
  ok(!t2.target && verdictOf(t2.focused), 'the ROOT\'s Reply in thread answers the thread itself (the "Replying to" line is gone), the keyboard in the box', J(t2));
  await p1.evaljs("(() => { const x = window.__w.big.content.querySelector('.chanthread-close'); if (x) x.click(); return 1; })()");
  // REPLY IN THREAD on a PLAIN message: a NEW thread — the pane shows the message as its root and no replies; the first
  // reply mints the thread: it lands in the pane, the message becomes a topic root (its chip) and loses its Quote
  await p1.move(4, 4);
  await hoverRow(kinds.threadVid);
  const pb = await barBtn(kinds.threadVid, 'thread');
  await p1.click(pb.x, pb.y);
  const n1 = await p1.evaljs(`(async () => {
    const pane = window.__w.big.content.querySelector('.chanthread');
    for (let i = 0; i < 100 && !(pane && !pane.hidden && pane.querySelector('.chanthread-list .chanmsg')); i++) await new Promise((r) => setTimeout(r, 50));
    await new Promise((r) => setTimeout(r, 300));
    const root = pane.querySelector('.chanthread-list .chanthread-rootrow');
    return { open: !pane.hidden, root: root ? root.dataset.vid : null, empty: (pane.querySelector('.chanthread-list .chanwin-empty') || {}).textContent || null, notLoaded: /尚未加载/.test(pane.textContent), focused: document.activeElement === pane.querySelector('.chanthread-foot textarea') };
  })()`);
  ok(gateOf(n1.open) && n1.root === kinds.threadVid && n1.empty === '还没有回复。' && !n1.notLoaded && verdictOf(n1.focused), `Reply in thread on a plain message opens a NEW thread: the message is its root, "${n1.empty}", never "not loaded"; the keyboard in the box`, J(n1));
  const NTEXT = `first in a new thread ${process.pid}`;
  const n2 = await p1.evaljs(`(async () => {
    const w = window.__w.big;
    const pane = w.content.querySelector('.chanthread');
    const ta = pane.querySelector('.chanthread-foot textarea');
    ta.value = ${J(NTEXT)}; ta.dispatchEvent(new Event('input', { bubbles: true }));
    pane.querySelector('[data-thread-send]').click();
    let inPane = null, chip = null;
    for (let i = 0; i < 200 && !(inPane && chip); i++) {
      inPane = [...pane.querySelectorAll('.chanthread-list .chanmsg')].find((r) => r.textContent.includes(${J(NTEXT)})) || null;
      const row = w.content.querySelector('.chanwin-main .chanmsg[data-vid="' + CSS.escape(${J(kinds.threadVid)}) + '"]');
      chip = row && row.querySelector('.chanmsg-thread-chip');
      if (!(inPane && chip)) await new Promise((r) => setTimeout(r, 100));
    }
    await new Promise((r) => setTimeout(r, 300));
    const row = w.content.querySelector('.chanwin-main .chanmsg[data-vid="' + CSS.escape(${J(kinds.threadVid)}) + '"]');
    return { inPane: !!inPane, chip: !!chip, empty: !!pane.querySelector('.chanthread-list .chanwin-empty'), acts: row && row.querySelector(':scope > .chanmsg-bar') ? row.querySelector(':scope > .chanmsg-bar').dataset.acts : null };
  })()`);
  ok(gateOf(n2.inPane) && !n2.empty && gateOf(n2.chip) && n2.acts === 'react thread', `the first reply lands in the new thread (the "no replies" line gone); the message became a topic root — its chip grew and its bar re-synced to "${n2.acts}" (no Quote inside a topic)`, J(n2));
  await p1.shot('t-new-thread.png');
  await p1.evaljs("(() => { const x = window.__w.big.content.querySelector('.chanthread-close'); if (x) x.click(); return 1; })()");
  await p1.move(4, 4);
}

// ── (e) ANOTHER CLIENT'S REACTION arrives in place ──
console.log('(e) another client\'s reaction, live');
{
  const p2 = await newPage({ lang: 'zh' });
  ok(verdictOf(p2.ready), 'a second page (another client) loaded');
  await p2.evaljs(OPEN('fake-poll', 'fake-poll-big', 'big', { min: 20 }));
  const setup = await p1.evaljs(`(() => {
    const w = window.__w.big;
    const rows = [...w.content.querySelectorAll('.chanwin-main .chanwin-list .chanmsg[data-vid]')];
    rows.forEach((r, i) => { r.dataset.rowProbe = 'r' + i; });
    window.__msgFetches = 0;
    if (!window.__fSpy) { window.__fSpy = true; const f0 = window.fetch; window.fetch = function (u, ...a) { if (/\\/messages(\\?|$)/.test(String((u && u.url) || u))) window.__msgFetches++; return f0.call(this, u, ...a); }; }
    const row = rows[rows.length - 3];
    const have = [...row.querySelectorAll('.rx-chip:not(.rx-add)')].map((c) => c.dataset.key);
    return { stamped: rows.length, vid: row.dataset.vid, have };
  })()`);
  const K2 = ['rocket', 'bulb', 'coffee', 'tea', 'moon'].find((k) => !setup.have.includes(k));
  const t0 = Date.now();
  const b = await p2.evaljs(`(async () => { const r = await fetch('/api/channels/fake-poll/fake-poll-big/messages/' + encodeURIComponent(${J(setup.vid)}) + '/reactions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: ${J(K2)} }) }); return { status: r.status, body: await r.json() }; })()`);
  const e = await p1.evaljs(`(async () => {
    const w = window.__w.big;
    const row = w.content.querySelector('.chanwin-main .chanmsg[data-vid="' + CSS.escape(${J(setup.vid)}) + '"]');
    let chip = null;
    for (let i = 0; i < 40 && !chip; i++) { chip = row.querySelector('.rx-chip[data-key="' + CSS.escape(${J(K2)}) + '"]'); if (!chip) await new Promise((r) => setTimeout(r, 50)); }
    const kept = [...w.content.querySelectorAll('[data-row-probe]')].filter((r) => r.isConnected).length;
    return { chip: !!chip, n: chip ? chip.querySelector('.rx-n').textContent : null, mine: chip ? chip.classList.contains('rx-mine') : null, kept, fetches: window.__msgFetches };
  })()`);
  const ms = Date.now() - t0;
  ok(b.status === 200 && gateOf(e.chip) && Number(e.n) >= 1 && ms < 2000 + 1500, `page B reacted "${K2}"; page A's row grew the chip IN PLACE (${e.n}) within ${ms} ms`, J({ b: b.status, e }));
  ok(e.kept === setup.stamped && e.fetches === 0, `no row was rebuilt (${e.kept}/${setup.stamped} probe-stamped rows are the same nodes) and page A fetched no /messages for it (${e.fetches}) — the broadcast carried the RESULT`, J(e));
  // attack 16: a window that MISSED a patch (its chip for K2 is gone — a dropped socket) reconciles on the next
  // message broadcast: the re-read page carries the folded list, the strip is patched by key, no row replaced
  await p1.evaljs(`(() => { const c = window.__w.big.content.querySelector('.chanwin-main .chanmsg[data-vid="' + CSS.escape(${J(setup.vid)}) + '"] .rx-chip[data-key="' + CSS.escape(${J(K2)}) + '"]'); if (c) c.remove(); return !!c; })()`);
  await p2.evaljs(`fetch('/api/channels/fake-poll/fake-poll-big/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'a new message ${process.pid}', replyTo: ${J(setup.vid)}, inThread: true, expectWakes: 0 }) }).then((r) => r.status)`);   // a thread reply: the send kicks the room's pass at once
  const e16 = await p1.evaljs(`(async () => {
    const w = window.__w.big;
    let chip = null, fresh = false;
    for (let i = 0; i < 100 && !(chip && fresh); i++) {
      chip = w.content.querySelector('.chanwin-main .chanmsg[data-vid="' + CSS.escape(${J(setup.vid)}) + '"] .rx-chip[data-key="' + CSS.escape(${J(K2)}) + '"]');
      fresh = [...w.content.querySelectorAll('.chanwin-main .chanmsg')].some((r) => r.textContent.includes('a new message ${process.pid}'));
      if (!(chip && fresh)) await new Promise((r) => setTimeout(r, 100));
    }
    return { chip: !!chip, fresh, kept: [...w.content.querySelectorAll('[data-row-probe]')].filter((r) => r.isConnected).length };
  })()`);
  ok(gateOf(e16.chip) && gateOf(e16.fresh) && e16.kept === setup.stamped, `attack 16: a window that missed a patch (its chip removed) gets it back from the next message broadcast's re-read — reconciled by key, the new message appended, ${e16.kept}/${setup.stamped} rows the same nodes`, J(e16));
  await p2.evaljs(`fetch('/api/channels/fake-poll/fake-poll-big/messages/' + encodeURIComponent(${J(setup.vid)}) + '/reactions/' + encodeURIComponent(${J(K2)}), { method: 'DELETE' }).then((r) => r.status)`);
  await p2.close();
}

// ── (g) THE PHONE: the who-list on a long press, a tap toggles, the + never alone; (b) at 360 px: stacked + Back ──
console.log('(g) the phone (360 × 740, touch)');
{
  const p3 = await newPage({ lang: 'zh', phone: true, font: true });
  ok(verdictOf(p3.ready), 'the phone page loaded (360 × 740, touch emulation)');
  const o = await p3.evaljs(OPEN('fake-poll', 'fake-poll-big', 'big', { min: 10 }));
  await sleep(2000);
  const target = await p3.evaljs(`(async () => {
    const w = window.__w.big;
    const l = w.content.querySelector('.chanwin-main .chanwin-list');
    const lr = l.getBoundingClientRect();
    const all = [...l.querySelectorAll('.rx-chip:not(.rx-add):not(.rx-mine)')];
    if (!all.length) return null;
    const c = all[all.length - 1];
    c.scrollIntoView({ block: 'center' });
    c.dataset.phoneProbe = '1';
    await new Promise((r) => setTimeout(r, 400));
    const r = c.getBoundingClientRect();
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), key: c.dataset.key, n: c.querySelector('.rx-n').textContent, vid: c.closest('.chanmsg').dataset.vid, touch: window.app.isTouch };
  })()`);
  ok(o.rows >= 10 && gateOf(target) && verdictOf(target.touch), `the phone draws the room with chips (${o.rows} rows), the app judged the device touch-first`, J(target));
  if (target) {
    await p3.touch(target.x, target.y, 700);
    await sleep(300);
    const who = await p3.evaljs("(() => { const p = document.querySelector('.rx-who'); return p ? { rows: p.querySelectorAll('.rx-who-row').length, head: p.querySelector('.rx-who-head').textContent } : null; })()");
    ok(!!who && who.rows >= 1, `a LONG PRESS on a chip opens the who-list (${who && who.rows} name(s), "${who && who.head}")`, J(who));
    const n0 = await p3.evaljs(`(() => { const c = document.querySelector('[data-phone-probe]'); return c ? { n: c.querySelector('.rx-n').textContent, mine: c.classList.contains('rx-mine') } : null; })()`);
    ok(gateOf(n0) && n0.n === target.n && !n0.mine, 'the long press did NOT toggle the chip (the synthesized click is suppressed)', J(n0));
    await p3.key('Escape', 'Escape', 27);
    await p3.evaljs("(() => { for (const p of document.querySelectorAll('.rx-who')) p.remove(); return 1; })()");
    await p3.touch(target.x, target.y, 60);
    const t1 = await p3.evaljs(`(async () => { let c = null; for (let i = 0; i < 60; i++) { c = document.querySelector('.chanmsg[data-vid="' + CSS.escape(${J(target.vid)}) + '"] .rx-chip[data-key="' + CSS.escape(${J(target.key)}) + '"]'); if (c && c.classList.contains('rx-mine')) break; await new Promise((r) => setTimeout(r, 100)); } return c ? { mine: c.classList.contains('rx-mine'), n: c.querySelector('.rx-n').textContent, same: c.dataset.phoneProbe === '1' } : null; })()`);
    ok(gateOf(t1) && gateOf(t1.mine) && Number(t1.n) === Number(target.n) + 1 && verdictOf(t1.same), `a TAP toggles: the chip is now ours (${target.n} → ${t1 && t1.n}), the same node`, J(t1));
    await p3.touch(target.x, target.y, 60);
    const t2 = await p3.evaljs(`(async () => { let c = null; for (let i = 0; i < 60; i++) { c = document.querySelector('.chanmsg[data-vid="' + CSS.escape(${J(target.vid)}) + '"] .rx-chip[data-key="' + CSS.escape(${J(target.key)}) + '"]'); if (c && !c.classList.contains('rx-mine')) break; await new Promise((r) => setTimeout(r, 100)); } return c ? { mine: c.classList.contains('rx-mine'), n: c.querySelector('.rx-n').textContent } : null; })()`);
    ok(gateOf(t2) && !t2.mine && t2.n === target.n, 'a second tap takes it back', J(t2));
  }
  // lane reaction-hover: the `+` that sat at the end of every strip (and alone under every message) is gone — a strip
  // holds chips only, and the hover bar is not drawn on a touch device (its long press is the door — leg (p))
  const strips = await p3.evaljs(`(() => {
    const w = window.__w.big;
    const s = [...w.content.querySelectorAll('.chanmsg-rx')];
    const bars = [...w.content.querySelectorAll('.chanmsg-bar')];
    return { strips: s.length, plus: w.content.querySelectorAll('.rx-add').length, empty: s.filter((x) => !x.querySelector('.rx-chip')).length, bars: bars.length, shown: bars.filter((b) => getComputedStyle(b).display !== 'none').length, hoverNone: matchMedia('(hover: none) and (pointer: coarse)').matches };
  })()`);
  ok(strips.strips >= 3 && strips.plus === 0 && strips.empty === 0 && gateOf(strips.hoverNone) && strips.bars >= 3 && strips.shown === 0, `the phone: ${strips.strips} strips, no "+" and no empty strip; the ${strips.bars} hover bars are not drawn (hover: none)`, J(strips));
  // (b) at 360: the STACKED pane covers the list; Back returns with the list's scrollTop unchanged
  const s = await p3.evaljs(`(async () => {
    const w = window.__w.big;
    const l = w.content.querySelector('.chanwin-main .chanwin-list');
    const chips = [...l.querySelectorAll('.chanmsg-thread-chip')];
    if (!chips.length) return { chips: 0 };
    l.scrollTop = Math.max(0, l.scrollHeight - l.clientHeight - 40);
    await new Promise((r) => setTimeout(r, 300));
    const st0 = l.scrollTop;
    // THE READING POSITION = the first row in view and its offset from the list's top (content may change under a
    // covered list — a reaction chip patched in above; the browser's scroll anchoring keeps that row in place)
    const lr0 = l.getBoundingClientRect();
    const firstRow = [...l.querySelectorAll('.chanmsg[data-vid]')].find((r) => r.getBoundingClientRect().bottom > lr0.top + 2);
    const anchor0 = firstRow ? { vid: firstRow.dataset.vid, off: Math.round(firstRow.getBoundingClientRect().top - lr0.top) } : null;
    window.__anchor0 = anchor0;
    chips[chips.length - 1].click();
    const pane = w.content.querySelector('.chanthread');
    for (let i = 0; i < 100 && !(pane && !pane.hidden && pane.querySelectorAll('.chanthread-list .chanmsg').length >= 1); i++) await new Promise((r) => setTimeout(r, 50));
    const pr = pane.getBoundingClientRect(), mr = w.content.querySelector('.chanwin-main').getBoundingClientRect();
    const covers = pr.left <= mr.left + 1 && pr.right >= mr.right - 1 && pr.top <= mr.top + 1 && pr.bottom >= mr.bottom - 1;
    const back = pane.querySelector('.chanthread-back');
    const bb = back ? back.getBoundingClientRect() : null;
    return { chips: chips.length, stacked: pane.classList.contains('chanthread-stacked'), covers, st0, anchor0, back: !!back, backSize: bb ? [Math.round(bb.width), Math.round(bb.height)] : null };
  })()`);
  ok(s.chips >= 1 && gateOf(s.stacked) && gateOf(s.covers) && gateOf(s.back) && s.backSize[0] >= 36 && s.backSize[1] >= 36, `at 360 px the thread is a PUSHED view: stacked over the list, a Back button ${s.backSize && s.backSize.join('×')} px`, J(s));
  await p3.shot('g-phone-stacked.png');
  // attack 20: the pane open, the window minimized and restored — the pane's draft and scroll survive; the layout
  // record opens the LIST (a pane is never persisted)
  const a20 = await p3.evaljs(`(async () => {
    const w = window.__w.big;
    const pane = w.content.querySelector('.chanthread');
    const ta = pane.querySelector('.chanthread-foot textarea');
    ta.value = 'draft kept 20'; ta.dispatchEvent(new Event('input', { bubbles: true }));
    const pl = pane.querySelector('.chanthread-list'); pl.scrollTop = 0; const st0 = pl.scrollTop;
    window.app.wm.minimize(w.id); await new Promise((r) => setTimeout(r, 400));
    window.app.wm.restore(w.id); await new Promise((r) => setTimeout(r, 400));
    const ta2 = pane.querySelector('.chanthread-foot textarea');
    return { open: !pane.hidden, draft: ta2 ? ta2.value : null, st: pl.scrollTop, st0, spec: w._openSpec || null };
  })()`);
  ok(gateOf(a20.open) && a20.draft === 'draft kept 20' && Math.abs(a20.st - a20.st0) <= 2 && gateOf(a20.spec) && JSON.stringify(Object.keys(a20.spec).sort()) === JSON.stringify(['action', 'adapterId', 'convId']), 'attack 20: minimize + restore keeps the pane open with its draft and scroll; the layout record names only the conversation (a replay opens the list, never a pane)', J(a20));
  await p3.evaljs("(() => { const ta = window.__w.big.content.querySelector('.chanthread-foot textarea'); if (ta) { ta.value = ''; ta.dispatchEvent(new Event('input', { bubbles: true })); } return 1; })()");
  const back = await p3.evaljs(`(async () => { const w = window.__w.big; const pane = w.content.querySelector('.chanthread'); pane.querySelector('.chanthread-back').click(); await new Promise((r) => setTimeout(r, 300)); const l = w.content.querySelector('.chanwin-main .chanwin-list'); const a0 = window.__anchor0; const row = a0 && l.querySelector('.chanmsg[data-vid="' + CSS.escape(a0.vid) + '"]'); const off = row ? Math.round(row.getBoundingClientRect().top - l.getBoundingClientRect().top) : null; return { hidden: pane.hidden, st: l.scrollTop, anchor: a0, off, focus: document.activeElement && document.activeElement.className }; })()`);
  ok(gateOf(back.hidden) && gateOf(back.anchor) && back.off !== null && Math.abs(back.off - back.anchor.off) <= 4, `Back returns to the list at the same reading position (row ${back.anchor && back.anchor.vid} at ${back.anchor && back.anchor.off} → ${back.off} px; scrollTop ${s.st0} → ${back.st})`, J(back));

  // ── (h) zh + ja at 360 px, DejaVu Sans: the chip, the tag and the pane bar's words drawn WHOLE ──
  console.log('(h) zh + ja at 360 px');
  const MEASURE = `(async () => {
    const w = window.__w.big;
    const out = [];
    const whole = (el, what) => { if (!el) return; const r = el.getBoundingClientRect(); const row = el.closest('.chanmsg, .chanthread-bar'); const rr = row ? row.getBoundingClientRect() : r; out.push({ what, text: el.textContent, ok: el.scrollWidth <= el.clientWidth + 1 && r.right <= rr.right + 1 && r.width > 0 }); };
    for (const c of [...w.content.querySelectorAll('.chanwin-main .chanmsg-thread-chip')].slice(-6)) whole(c, 'chip');
    for (const c of [...w.content.querySelectorAll('.chanwin-main .chanmsg-in-thread')].slice(-6)) whole(c, 'tag');
    const chip = [...w.content.querySelectorAll('.chanwin-main .chanmsg-thread-chip')].pop();
    if (chip) { chip.click(); const pane = w.content.querySelector('.chanthread'); for (let i = 0; i < 100 && pane.hidden; i++) await new Promise((r) => setTimeout(r, 50)); await new Promise((r) => setTimeout(r, 400)); whole(pane.querySelector('.chanthread-head b'), 'pane title'); whole(pane.querySelector('.chanthread-count'), 'pane count'); whole(pane.querySelector('.chanthread-foot .chanwin-note-text'), 'pane composer line'); const ta = pane.querySelector('.chanthread-foot textarea'); out.push({ what: 'placeholder', text: ta ? ta.placeholder : null, ok: !!ta }); pane.querySelector('.chanthread-back') && pane.querySelector('.chanthread-back').click(); }
    return out;
  })()`;
  const zh = await p3.evaljs(MEASURE);
  // attack 21: a chip that would wrap in ja at 360 px — every pill measured whole
  ok(zh.length >= 4 && gateOf(zh.every((x) => x.ok)) && gateOf(zh.some((x) => x.what === 'chip' && /条回复/.test(x.text))) && gateOf(zh.some((x) => x.what === 'placeholder' && x.text === '在话题中回复…')) && verdictOf(zh.every((x) => !x.text.includes('线程'))), `zh: every chip / tag / pane word drawn whole (${zh.length}: ${[...new Set(zh.map((x) => x.text))].slice(0, 5).join(' | ')})`, J(zh.filter((x) => !x.ok)));
  await p3.shot('h-zh.png');
  await p3.close();
  const p4 = await newPage({ lang: 'ja', phone: true, font: true });
  await p4.evaljs(OPEN('fake-poll', 'fake-poll-big', 'big', { min: 10 }));
  await sleep(1200);
  const ja = await p4.evaljs(MEASURE);
  ok(ja.length >= 4 && gateOf(ja.every((x) => x.ok)) && gateOf(ja.some((x) => x.what === 'chip' && /件の返信/.test(x.text))) && verdictOf(ja.some((x) => x.what === 'placeholder' && x.text === 'スレッドで返信…')), `ja: every chip / tag / pane word drawn whole (${ja.length}: ${[...new Set(ja.map((x) => x.text))].slice(0, 5).join(' | ')})`, J(ja.filter((x) => !x.ok)));
  await p4.shot('h-ja.png');
  // naive-user pass ⑥ CONTROL: the pre-fix composer line (nowrap + ellipsis, the main composer's rule) in ja at 360 px CUTS
  // the "sent at once, as you" half — the leg above would read it red.
  // FONT-INDEPENDENT (lane-mirror-197, 2026-09-29): the premise "the one-line text is wider than its box at 360 px" is a fact
  // about the FONT — the Actions runner has no CJK family and DejaVu's fallback boxes are narrower than the glyphs a ja user
  // sees, so there the line FITS and the pre-fix rule has nothing to cut (`cutNow:false`, red twice on the mirror, green here).
  // The control measures the one-line width; when it fits, the box is narrowed BY CONSTRUCTION to 60 % of that width and the
  // RULE's effect is judged there: the pre-fix rule cuts, the product rule wraps it whole — under any font.
  const cut = await p4.evaljs(`(async () => {
    const w = window.__w.big; const chip = [...w.content.querySelectorAll('.chanwin-main .chanmsg-thread-chip')].pop(); chip.click();
    const pane = w.content.querySelector('.chanthread'); for (let i = 0; i < 100 && pane.hidden; i++) await new Promise((r) => setTimeout(r, 50)); await new Promise((r) => setTimeout(r, 400));
    const n = pane.querySelector('.chanthread-foot .chanwin-note-text'); if (!n) return null;
    const raf2 = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const whole = n.scrollWidth <= n.clientWidth + 1;                                  // the product rule at 360 px, this font
    const st = document.createElement('style'); st.textContent = '.chanthread-composer .chanwin-note-text { white-space: nowrap !important; overflow: hidden !important; }'; document.head.appendChild(st);
    await raf2();
    const lineW = n.scrollWidth, boxW = n.clientWidth;                                  // the line on ONE line vs its box
    const cutAt360 = lineW > boxW + 1;                                                  // the finding as reported (needs CJK glyph widths)
    let narrowed = null;
    if (!cutAt360) { narrowed = Math.floor(lineW * 0.6); n.style.maxWidth = narrowed + 'px'; await raf2(); }
    const cutNow = n.scrollWidth > n.clientWidth + 1;                                   // the pre-fix rule at a box the line cannot fit
    const oneLineH = n.getBoundingClientRect().height;
    st.remove(); await raf2();
    const wholeAtBox = n.scrollWidth <= n.clientWidth + 1;                              // the product rule at the SAME box: nothing cut…
    const wrapped = narrowed === null || n.getBoundingClientRect().height > oneLineH + 1;   // …because it wrapped
    n.style.maxWidth = '';
    return { whole, cutAt360, narrowed, lineW, boxW, cutNow, wholeAtBox, wrapped, font: getComputedStyle(n).fontFamily.slice(0, 60), text: n.textContent };
  })()`);
  ok(gateOf(cut) && gateOf(cut.whole) && gateOf(cut.cutNow) && gateOf(cut.wholeAtBox) && gateOf(cut.wrapped) && verdictOf(/すぐに送信/.test(cut.text)), `CONTROL (naive-user ⑥): the pane's composer line "${cut && cut.text}" is whole in ja at 360 px, and the pre-fix nowrap rule cuts it${cut && cut.narrowed !== null ? ` (this machine's font draws the line ${cut.lineW} px, narrower than its ${cut.boxW} px box — the rule judged at a ${cut.narrowed} px box: pre-fix cut, product wrapped whole)` : ' (at the natural 360 px box)'}`, J(cut));
  await p4.close();
}

// ── (p) THE PHONE AT 390 px (lane reaction-hover): no hover there, so the bar is not drawn — a LONG PRESS on a message
//    opens its SAME actions as a menu (the explorer's touch rows); the message's layout is identical before, with the
//    menu open and after; Add reaction from the menu opens the picker and a tap reacts; taken back, the row closes up ──
console.log('(p) the phone at 390 px: the long-press menu and the geometry');
{
  const p6 = await newPage({ lang: 'zh', phone: true, width: 390 });
  ok(verdictOf(p6.ready), 'the phone page loaded (390 × 740, touch emulation, zh)');
  await p6.evaljs(OPEN('fake-poll', 'fake-poll-big', 'big', { min: 10 }));
  await sleep(1500);
  const pick = await p6.evaljs(PICK_ROW('big', 'phone'));
  const vid = pick && pick.vid;
  ok(!!vid && verdictOf(pick.settled), `a message with no reaction to press (${vid}), the list still for 1.2 s (${pick && pick.waited} ms)`, J(pick));
  const PG = `(() => { const row = document.querySelector('[data-geo="phone"]'); const l = row.closest('.chanwin-list'); const b = row.querySelector(':scope > .chanmsg-body').getBoundingClientRect(); const bar = row.querySelector(':scope > .chanmsg-bar'); return { h: row.offsetHeight, next: row.nextElementSibling.offsetTop, sh: l.scrollHeight, top: Math.round(row.getBoundingClientRect().top), x: Math.round(b.left + Math.min(40, b.width / 2)), y: Math.round(b.top + Math.min(10, b.height / 2)), bar: bar ? getComputedStyle(bar).display : null, strip: !!row.querySelector(':scope > .chanmsg-rx') }; })()`;
  const same = (a, b) => a.h === b.h && a.next === b.next && a.sh === b.sh && a.top === b.top;
  const before = await p6.evaljs(PG);
  // ANDROID-SHAPED long press on the words — THE CHAT'S OWN METHOD (scripts/test-mobile-select.mjs ②, verify r1): its
  // phone (390 × 844, DPR 3, an Android UA, hover:none / pointer:coarse), Chrome's own touch emulator (a held mouse ⇒ a
  // touch + its native long press: selectstart → the word selected → a TRUSTED touch contextmenu, ~680 ms; dispatched
  // touch events never produce one in headless), the page in front (the gesture provider runs for the focused page
  // only), the page's event log at window CAPTURE (before the door can stop anything) + every menu build. The point is
  // read on a SETTLED row (PICK_ROW) and the leg reads where the touch LANDED. MEASURED (the old leg's red, lane and
  // control alike): the touchstart's clientX/Y on the word, its TARGET the author's name 11 px above (Chrome's touch
  // adjustment — a real finger's too), the platform's long press on the word; the door judged the target ⇒ its timer,
  // our menu at 500 ms, the selection held off. The door now judges the point (utils.js pressFacts).
  {
    const pa = await newPage({ lang: 'zh', phone: true, android: true });
    await pa.evaljs(OPEN('fake-poll', 'fake-poll-big', 'big', { min: 10 }));
    await sleep(1500);
    const pk = await pa.evaljs(PICK_ROW('big', 'android'));
    const wp = pk && await pa.evaljs(`(() => { const b = document.querySelector('[data-geo="android"] > .chanmsg-body'); const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const m = /[A-Za-z\\u4e00-\\u9fff]{3,}/.exec(n.data); if (m && !n.parentElement.closest('a, button, [role], .chanblk-at, .chan-at, .chanblk-code')) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const q = r.getBoundingClientRect(); const x = q.left + q.width / 2, y = q.top + q.height / 2; const at = document.elementFromPoint(x, y); return { x, y, word: m[0], at: at && at.tagName + '.' + at.className, ua: navigator.userAgent.includes('Android'), dpr: devicePixelRatio, touch: window.app.isTouch }; } } return null; })()`);
    await pa.evaljs(`(() => { window.__log = []; window.__menus = 0; window.__tt = null;
      const desc = (n) => { const el = n && (n.nodeType === 1 ? n : n.parentElement); return el ? el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\\s+/).join('.') : '') : null; };
      for (const type of ['touchstart', 'touchend', 'contextmenu', 'selectstart']) addEventListener(type, (e) => { if (type === 'touchstart' && !window.__tt) window.__tt = { x: e.touches[0].clientX, y: e.touches[0].clientY, target: desc(e.target) }; const row = { type, trusted: e.isTrusted, ptype: e.pointerType ?? null, target: desc(e.target) }; window.__log.push(row); setTimeout(() => { row.prevented = e.defaultPrevented; }, 0); }, true);
      new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && n.classList.contains('context-menu')) window.__menus++; }).observe(document.body, { childList: true, subtree: true });
      return 1; })()`);
    if (wp) {
      await pa.cdp('Page.bringToFront'); becameFront(FS, pa.frontKey, pa.bring);
      await pa.cdp('Emulation.setEmitTouchEventsForMouse', { enabled: true, configuration: 'mobile' });
      // (fired, never awaited: under the touch emulator the press's reply never comes — awaiting it hangs the leg)
      pa.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: wp.x, y: wp.y, button: 'left', clickCount: 1 });
      await sleep(900);
      pa.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: wp.x, y: wp.y, button: 'left', clickCount: 1 });
      await sleep(350);
      await pa.cdp('Emulation.setEmitTouchEventsForMouse', { enabled: false });
    }
    const a = await pa.evaljs(`(() => { const s = getSelection(); const inBody = (n) => !!n && !!(n.nodeType === 1 ? n : n.parentElement)?.closest('[data-geo="android"] > .chanmsg-body'); const body = document.querySelector('[data-geo="android"] > .chanmsg-body');
      return { sel: s.toString(), inBody: inBody(s.anchorNode), tt: window.__tt, landed: !!window.__tt && inBody(document.elementFromPoint(window.__tt.x, window.__tt.y)), menus: document.querySelectorAll('.context-menu').length, built: window.__menus, log: window.__log, us: body ? getComputedStyle(body).userSelect : null }; })()`);
    const trustedCm = a.log.filter((r) => r.type === 'contextmenu' && r.trusted);
    const synthCm = a.log.filter((r) => r.type === 'contextmenu' && !r.trusted);
    console.log('    measured order: ' + a.log.map((r) => `${r.type}${r.type === 'contextmenu' ? (r.trusted ? '(trusted ' + r.ptype + ')' : '(synthetic)') : ''}${r.prevented ? '[prevented]' : ''}@${r.target}`).join(' → '));
    const near = !!wp && !!a.tt && Math.abs(a.tt.x - wp.x) <= 1 && Math.abs(a.tt.y - wp.y) <= 1;
    ok(!!wp && gateOf(wp.ua) && wp.dpr === 3 && gateOf(wp.touch) && gateOf(pk.settled) && gateOf(near) && verdictOf(a.landed), `ANDROID (the chat's phone: Android UA, DPR ${wp && wp.dpr}): the finger is ON the word it measured ("${wp && wp.word}" in the message body, the list still for 1.2 s; the touchstart's target as Chrome adjusted it: ${a.tt && a.tt.target})`, J({ pk, wp, tt: a.tt }));
    ok(a.sel.trim().length > 0 && verdictOf(a.inBody), `a LONG PRESS on the words is the platform's SELECTION ("${a.sel.trim()}", user-select ${a.us})`, J({ sel: a.sel, inBody: a.inBody, us: a.us }));
    ok(gateOf(a.log.some((r) => r.type === 'selectstart')) && trustedCm.length === 1 && trustedCm[0].ptype === 'touch' && trustedCm[0].prevented === false, 'the native long press happened (selectstart, then a TRUSTED touch contextmenu) and the page did NOT cancel it', J(a.log));
    ok(synthCm.length === 0 && a.menus === 0 && a.built === 0, `no synthetic contextmenu (the door armed no timer on the words), no menu built or open (${a.built} / ${a.menus})`, J({ synth: synthCm, menus: a.menus, built: a.built }));
    await pa.close();
    await p6.cdp('Page.bringToFront'); becameFront(FS, p6.frontKey, p6.bring);   // p6's own touch legs need the page in front again (else they never return)
  }
  // iOS-SHAPED (raw touch events, no native gesture): our door arms no timer on text ⇒ no menu either
  await p6.touch(before.x, before.y, 700);
  await sleep(300);
  const ios = await p6.evaljs(`document.querySelectorAll('.context-menu').length`);
  ok(ios === 0, `an iOS-shaped long press on the words opens no menu (${ios})`);
  // THE … BUTTON: a finger's target in the row's corner, over no word, the element under its own centre
  const mb = await p6.evaljs(`(() => { const row = document.querySelector('[data-geo="phone"]'); const b = row.querySelector(':scope > .chanmsg-tmore'); if (!b) return null; const r = b.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const at = document.elementFromPoint(x, y);
    const rg = document.createRange(); rg.selectNodeContents(row.querySelector(':scope > .chanmsg-body')); const words = [...rg.getClientRects()].filter((q) => q.width > 0 && q.bottom > r.top && q.top < r.bottom);
    return { x: Math.round(x), y: Math.round(y), w: Math.round(r.width), h: Math.round(r.height), rowH: row.offsetHeight, self: !!at && b.contains(at), over: words.filter((q) => q.right > r.left + 0.5).length, label: b.getAttribute('aria-label'), svg: !!b.querySelector('svg') }; })()`);
  ok(!!mb && mb.w >= 44 && mb.h >= Math.min(44, mb.rowH) && gateOf(mb.self) && mb.over === 0 && gateOf(mb.svg) && mb.label === '消息操作', `the message's … button: ${mb && mb.w}×${mb && mb.h} px (row ${mb && mb.rowH} px), the element under its centre, over no word, an SVG named "${mb && mb.label}"`, J(mb));
  if (mb) await p6.touch(mb.x, mb.y, 60);
  await sleep(300);
  const menu = await p6.evaljs(`(() => { const m = document.querySelector('.context-menu'); return m ? [...m.querySelectorAll('.context-menu-item')].map((x) => { const r = x.getBoundingClientRect(); return { text: x.textContent, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), h: Math.round(r.height) }; }) : null; })()`);
  const during = await p6.evaljs(PG);
  ok(before.bar === 'none' && gateOf(menu) && JSON.stringify(menu.map((m) => m.text)) === JSON.stringify(['添加表情回应', '在话题中回复', '引用', '复制文本']), `no hover bar on the phone (display ${before.bar}); a tap on the … opens its actions as a menu: ${menu && menu.map((m) => m.text).join(' · ')}`, J({ bar: before.bar, menu }));
  ok(verdictOf(same(before, during)), `GEOMETRY at 390 px: the row's offsetHeight ${before.h} px, the next row's offsetTop ${before.next} px and the list's scrollHeight ${before.sh} px are the same with the menu open`, J({ before, during }));
  // Add reaction from the menu: the picker, a tap on its first quick emoji, the chip
  const add = menu && menu.find((m) => m.text === '添加表情回应');
  if (add) await p6.touch(add.x, add.y, 60);
  const pk = await p6.evaljs(`(async () => { for (let i = 0; i < 40 && !document.querySelector('.rx-picker'); i++) await new Promise((r) => setTimeout(r, 50)); await new Promise((r) => setTimeout(r, 300)); const b = document.querySelector('.rx-picker .rx-picker-quick .rx-pick'); if (!b) return null; const r = b.getBoundingClientRect(); return { key: b.dataset.key, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), menu: !!document.querySelector('.context-menu') }; })()`);
  ok(!!pk && !pk.menu, `"添加表情回应" in the menu opens THE picker (the menu closed; first quick key ${pk && pk.key})`, J(pk));
  if (pk) await p6.touch(pk.x, pk.y, 60);
  const grown = await p6.evaljs(`(async () => { const row = document.querySelector('[data-geo="phone"]'); for (let i = 0; i < 60 && !row.querySelector('.rx-chip.rx-mine'); i++) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 200)); return 1; })()`).then(() => p6.evaljs(PG));
  const mine = await p6.evaljs(`(() => { const c = document.querySelector('[data-geo="phone"] .rx-chip.rx-mine'); if (!c) return null; const r = c.getBoundingClientRect(); return { key: c.dataset.key, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
  ok(!!mine && mine.key === (pk && pk.key) && gateOf(grown.strip) && grown.h > before.h, `a tap on it reacts: the chip "${mine && mine.key}" is ours and the row grew by its strip (${before.h} → ${grown.h} px)`, J({ mine, grown }));
  if (mine) await p6.touch(mine.x, mine.y, 60);
  const after = await p6.evaljs(`(async () => { const row = document.querySelector('[data-geo="phone"]'); for (let i = 0; i < 60 && row.querySelector('.chanmsg-rx'); i++) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 200)); return 1; })()`).then(() => p6.evaljs(PG));
  ok(!after.strip && after.h === before.h && after.next === before.next, `taken back with a tap, the row closes up EXACTLY (${grown.h} → ${after.h} px = ${before.h} px; next row ${after.next} = ${before.next})`, J({ before, after }));
  await p6.shot('p-phone-390.png');
  await p6.close();
  // DESKTOP unchanged: no … anywhere (created only on a touch-first device); the hover bar is the door there
  const desk = await p1.evaljs(`({ more: document.querySelectorAll('.chanmsg-tmore').length, bars: document.querySelectorAll('.chanmsg > .chanmsg-bar').length })`);
  ok(desk.more === 0 && desk.bars > 0, `the desktop page draws no … (${desk.more}) beside its ${desk.bars} hover bars`, J(desk));
}

// ── (f) THE TRICKLE: a 120-row room scrolled end to end in 3 s spends ≤ 20 list calls in the minute ──
console.log('(f) the reaction trickle under a scroll storm');
{
  const p5 = await newPage({ lang: 'zh' });
  const o = await p5.evaljs(OPEN('fake-poll', 'fake-poll-big', 'big', { min: 30, maximize: true }));
  ok(o.rows >= 30, `the big room is drawn (${o.rows} rows)`);
  await sleep(1500);   // the first trickle (the rows in view, debounced 800 ms)
  const at = await p5.evaljs(`(() => { const l = ${LIST('big')}; const r = l.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
  const t0 = Date.now();
  while (Date.now() - t0 < 3000) { await p5.wheel(at.x, at.y, -500); await sleep(60); }
  await sleep(2500);   // the trickle's last debounce + its calls
  const rx = await adapterRx('fake-poll');
  const drawn = await p5.evaljs(`(() => { const w = window.__w.big; return { rows: w.content.querySelectorAll('.chanmsg[data-vid]').length, withChips: [...w.content.querySelectorAll('.chanmsg[data-vid]')].filter((r) => r.querySelector('.rx-chip:not(.rx-add)')).length }; })()`);
  ok(gateOf(rx) && rx.calls60s >= 1 && rx.calls60s <= 20 && rx.listedThisMinute <= 20, `attack 7: the storm spent ${rx && rx.calls60s} reaction-list calls (${rx && rx.listedThisMinute} counted this minute) — the per-account ceiling of ${rx && rx.perMinute}/min holds; every leg before it counted too — the ceiling holds under the storm`, J(rx));
  ok(drawn.rows > o.rows && drawn.withChips >= 3, `the wheels paged older rows in (${o.rows} → ${drawn.rows}) and the rows the trickle asked are drawn with their chips (${drawn.withChips})`, J(drawn));
  await p5.shot('f-trickle.png');
  await p5.close();
}


// ── (k) A LATE STRIP NEVER MOVES THE READER'S ROW (B-59ff, lane reaction-strip-anchor): a real scroll, then a reaction
// lands on a row ABOVE the reader's line (another client's add — the broadcast's patch, the trickle's path) ⇒ the first
// row wholly in view keeps its rect ±1 px, at 1280 px and at 390 px (touch); the browser's own anchoring measured on the
// r2: a late mail-frame height apply on a row above ⇒ 0 px; CONTROL: an unobserved node grown above ⇒ moves; PNGs before/after
console.log('(k) a late reaction strip above the view never moves the reader\'s row');
for (const geo of [{ tag: 'desk', opt: { lang: 'zh' } }, { tag: 'phone', opt: { lang: 'zh', phone: true, width: 390 } }]) {
  const pk = await newPage(geo.opt);
  const o = await pk.evaljs(OPEN('fake-poll', 'fake-poll-big', 'k' + geo.tag, { min: 30, maximize: true }));
  const at = await pk.evaljs(`(() => { const l = ${LIST('k' + geo.tag)}; const r = l.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
  for (let i = 0; i < 6; i++) { await pk.wheel(at.x, at.y, -300); await sleep(80); }
  // the trickle's own strips settle first (they are the bug's other half — the leg's reaction must be the one late patch)
  const SETTLE = `(async () => { const l = ${LIST('k' + geo.tag)}; let last = '', still = 0, waited = 0; while (still < 1500 && waited < 12000) { await new Promise((r) => setTimeout(r, 150)); waited += 150; const now = l.scrollHeight + '/' + l.scrollTop; if (now === last) still += 150; else { still = 0; last = now; } } return { still, waited }; })()`;
  await pk.evaljs(SETTLE);
  const PROBE = `(() => { const l = ${LIST('k' + geo.tag)}; const top = l.getBoundingClientRect().top; const rows = [...l.querySelectorAll(':scope > .chanmsg[data-vid]')];
    const mid = top + l.clientHeight / 2; const reader = rows.find((x) => x.getBoundingClientRect().bottom > mid); const plain = (x) => !x.querySelector('.chanmsg-rx');
    const above = rows.filter((x) => x.getBoundingClientRect().bottom <= top && plain(x)); const cut = rows.find((x) => { const q = x.getBoundingClientRect(); return q.top < top && q.bottom > top; });
    const inview = rows.filter((x) => { const q = x.getBoundingClientRect(); return q.top >= top && reader && q.bottom <= reader.getBoundingClientRect().top && plain(x); }); return { inview: inview.map((x) => x.dataset.vid), reader: reader && reader.dataset.vid, readerTop: reader && reader.getBoundingClientRect().top, above: above.slice(-3).map((x) => x.dataset.vid), cut: cut && plain(cut) ? cut.dataset.vid : null, st: l.scrollTop, anchor: getComputedStyle(l).overflowAnchor, reserve: getComputedStyle(l).getPropertyValue('--reaction-strip-h').trim() }; })()`;
  const b0 = await pk.evaljs(PROBE);
  ok(gateOf(b0.reader) && b0.above.length >= 2 && b0.inview.length >= 1 && b0.st > 100 && b0.anchor === 'none', `(k ${geo.tag}) a real scroll left the reader mid-room (scrollTop ${Math.round(b0.st)}), plain rows wholly above the view and in view above the reader's row, the list opted out of the browser's anchoring (${b0.anchor}, reserve ${b0.reserve})`, J(b0));
  await pk.shot(`k-${geo.tag}-before.png`);
  for (const [where, pick] of [['wholly above the view', (q) => q.above[q.above.length - 1]], ['IN VIEW above the reader (the trickle\'s case)', (q) => q.inview[q.inview.length - 1]]]) {
  const b = await pk.evaljs(PROBE); const vid = pick(b);
  const rt = await pk.evaljs(`(async () => { const r = await fetch('/api/channels/fake-poll/fake-poll-big/messages/' + encodeURIComponent(${J(vid)}) + '/reactions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: 'bulb' }) }); const l = ${LIST('k' + geo.tag)}; const row0 = l.querySelector('.chanmsg[data-vid="' + CSS.escape(${J(vid)}) + '"]'); const h0 = row0.offsetHeight; const row = l.querySelector('.chanmsg[data-vid="' + CSS.escape(${J(vid)}) + '"]');
    for (let i = 0; i < 40 && !row.querySelector('.chanmsg-rx'); i++) await new Promise((res) => setTimeout(res, 100)); await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
    const reader = l.querySelector('.chanmsg[data-vid="' + CSS.escape(${J(b.reader)}) + '"]'); const strip = row.querySelector('.chanmsg-rx');
    return { status: r.status, strip: !!strip, rowGrew: row.offsetHeight - h0, stripH: strip ? strip.offsetHeight + parseFloat(getComputedStyle(strip).marginTop) : 0, readerTop: reader.getBoundingClientRect().top, st: l.scrollTop }; })()`);
  ok(rt.status === 200 && gateOf(rt.strip) && Math.abs(rt.readerTop - b.readerTop) <= 1 && rt.rowGrew >= 30 && Math.abs(rt.st - b.st - rt.rowGrew) <= 1, `(k ${geo.tag}) THE FIX (${where}): the late strip grew the row by ${rt.rowGrew} px — the reader's row moved ${Math.round((rt.readerTop - b.readerTop) * 10) / 10} px (±1), scrollTop followed by exactly the growth`, J({ b, rt }));
  await pk.shot(`k-${geo.tag}-after-${where.startsWith('IN') ? 'inview' : 'above'}.png`);
  }
  // r2: A LATE MAIL-FRAME HEIGHT (the writer channel-mail-frame's applyHeight does: `frame.style.height = h + 'px'`) on a
  // row above the reader's line — caught by the row anchor like every other late writer; then THE CONTROL: a node the
  // census does not observe (not a list row) grown above the reader ⇒ the reader moves by it (unrouted ⇒ moves)
  const LATE = (mode) => `(async () => { const l = ${LIST('k' + geo.tag)}; const top = l.getBoundingClientRect().top, mid = top + l.clientHeight / 2; const rows = [...l.querySelectorAll(':scope > .chanmsg[data-vid]')];
    const reader = rows.find((x) => x.getBoundingClientRect().bottom > mid); const host = rows[rows.indexOf(reader) - 1]; const raf = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
    let f; if (${J(mode)} === 'frame') { const box = document.createElement('div'); box.className = 'chanmail-box'; f = document.createElement('iframe'); f.setAttribute('sandbox', ''); f.style.cssText = 'display:block;border:0;width:100%;height:140px'; box.appendChild(f); host.appendChild(box); }
    else { f = document.createElement('div'); f.style.cssText = 'height:140px;flex:none'; l.insertBefore(f, host); }
    await raf(); const y0 = reader.getBoundingClientRect().top, s0 = l.scrollTop; f.style.height = '400px'; await raf();
    const out = { moved: Math.round((reader.getBoundingClientRect().top - y0) * 10) / 10, scrollDelta: Math.round(l.scrollTop - s0), hostAbove: host.getBoundingClientRect().bottom <= reader.getBoundingClientRect().top };
    (f.parentElement.className === 'chanmail-box' ? f.parentElement : f).remove(); await raf(); return out; })()`;
  const mf = await pk.evaljs(LATE('frame'));
  ok(gateOf(mf.hostAbove) && Math.abs(mf.moved) <= 1 && Math.abs(mf.scrollDelta - 260) <= 1, `(k ${geo.tag}) r2 THE FIX: a late mail-frame height (140 → 400 px) in a row above the reader's line — the reader's row moved ${mf.moved} px (±1), scrollTop followed by 260`, J(mf));
  const ctl = await pk.evaljs(LATE('plant'));
  ok(Math.abs(ctl.moved - 260) <= 1, `(k ${geo.tag}) CONTROL: the same growth in a node the row anchor does not observe (a planted unrouted writer) moves the reader's row ${ctl.moved} px`, J(ctl));
  await pk.shot(`k-${geo.tag}-mailframe.png`);
  await pk.close();
}

// ── (l) A PAGE BEFORE ITS PLACES (B-54e3): drawn whole, said once, and mended in place at the word ──
console.log('(l) a page drawn before its replies and threads are known: they come in place');
{
  const pl = await newPage({ lang: 'zh' }), KEY = 'fake-poll/fake-poll-big';
  await pl.evaljs(`(() => {
    const f0 = window.fetch; window.__late = true;
    window.fetch = async function (u, ...a) {
      const r = await f0.call(this, u, ...a);
      if (!/\\/fake-poll-big\\/messages(\\?|$)/.test(String((u && u.url) || u))) return r;
      const j = await r.json(), of = (k) => (j.records || []).filter((x) => x.place && x.place.kind === k);
      if (!window.__told) {
        const q = of('quote').pop(), top = of('topic-root').pop();
        window.__told = { recalled: q && q.vendorId, root: top && top.vendorId, thread: top && top.place.thread, quotes: (j.records || []).filter((x) => x.place && x.place.quote).length, chips: of('topic-root').length };
      }
      for (const x of j.records || []) { if (x.vendorId === window.__told.recalled) x.recalledAt = x.at + 1000; if (window.__late) delete x.place; }
      if (window.__late) j.places = 'later';
      return new Response(JSON.stringify(j), { status: r.status, headers: { 'Content-Type': 'application/json' } });
    };
    return 1;
  })()`);
  // the layout may have brought the room's window with it, drawn before the page above listened: the scene opens it anew
  await pl.evaljs(`(() => { let n = 0; for (const [id, w] of [...window.app.wm.windows]) { const s = w && w._openSpec; if (s && s.action === 'openChannel' && s.convId === 'fake-poll-big') { window.app.wm.closeWindow(id); n++; } } return n; })()`);
  const o = await pl.evaljs(OPEN('fake-poll', 'fake-poll-big', 'late', { min: 30, maximize: true }));
  await sleep(1500);   // the first trickle
  const v = await pl.evaljs(`(async () => {
    const w = window.__w.late, l = ${LIST('late')}, line = w.content.querySelector('.chanwin-places'), told = window.__told;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)), raf = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const say = (more) => window.app.ws._dispatch({ type: 'channels-updated', partial: true, changed: ['fake-poll-big'], changedKeys: [${J(KEY)}], ...more });
    const marks = () => ({ quotes: l.querySelectorAll('.chanmsg-replyq').length, tags: l.querySelectorAll('.chanmsg-in-thread').length, chips: l.querySelectorAll('.chanmsg-thread-chip').length });
    const rows = [...l.querySelectorAll(':scope > .chanmsg[data-vid]')], row = (vid) => l.querySelector('.chanmsg[data-vid="' + CSS.escape(String(vid)) + '"]');
    for (const r of rows) r.dataset.lateProbe = '1';
    const out = { told, rows: rows.length, before: marks(), said: line && !line.hidden ? line.textContent : null };
    l.scrollTop = Math.round((l.scrollHeight - l.clientHeight) / 2); await raf(); await wait(1500); await raf();
    // a reply came meanwhile: the root's count is told
    say({ threads: { [${J(KEY)}]: { [told.thread.key]: { root: told.root, count: told.thread.count + 1, lastAt: told.thread.lastAt, walked: true } } } });
    await wait(600); out.waiting = marks(); out.stillSaid = !line.hidden;
    const mid = l.getBoundingClientRect().top + l.clientHeight / 2, reader = rows.find((r) => r.getBoundingClientRect().bottom > mid), y0 = reader.getBoundingClientRect().top;
    window.__late = false; say({ places: { [${J(KEY)}]: 'landed' } });
    for (let i = 0; i < 100 && !line.hidden; i++) await wait(50);
    await raf();
    const chip = row(told.root).querySelector('.chanmsg-thread-chip');
    Object.assign(out, { after: marks(), gone: line.hidden, same: rows.filter((r) => r.isConnected && r.dataset.lateProbe).length, moved: Math.round((reader.getBoundingClientRect().top - y0) * 10) / 10, scrolled: l.scrollTop > 0,
      kept: !!(row(told.recalled).classList.contains('chanmsg-recalled') && row(told.recalled).querySelector('.chanmsg-kept .chanmsg-replyq')), chip: chip ? chip.textContent : null });
    return out;
  })()`);
  await pl.shot('l-places-landed.png');
  ok(o.rows >= 30 && v.before.quotes === 0 && v.before.tags === 0 && v.before.chips === 0 && v.said === '回复和话题还在加载', `(l) the page is drawn whole (${v.rows} rows) without a quote, a tag or a chip, and says "${v.said}"`, J(v));
  ok(v.waiting.quotes === 0 && v.waiting.tags === 0 && v.waiting.chips <= 1 && verdictOf(v.stillSaid), '(l) CONTROL: without the word nothing more comes than the one count that was told', J(v.waiting));
  ok(v.after.quotes === v.told.quotes && v.after.quotes >= 3 && v.after.chips === v.told.chips && v.after.chips >= 1 && v.after.tags >= 1 && gateOf(v.gone), `(l) at the word each row gains what the server says of it: ${v.after.quotes} quotes, ${v.after.tags} tags, ${v.after.chips} chips; the line goes`, J(v));
  ok(v.same === v.rows && Math.abs(v.moved) <= 1 && verdictOf(v.scrolled), `(l) in place: ${v.same}/${v.rows} rows are the same nodes, the reader's row moved ${v.moved} px (±1)`, J(v));
  ok(verdictOf(v.kept), '(l) a recalled message gains its quote inside its fold', J(v));
  ok(verdictOf(String(v.chip || '').includes(String(v.told.thread.count + 1))), `(l) a count told while the page was asked again stands ("${v.chip}", the page said ${v.told.thread.count})`, J(v));
  ok(pl.errors.length === 0, '(l) no page threw', J(pl.errors));
  await pl.close();
}

// ── (n) WHAT IS NOT HERE YET, AT ITS SPOT (B-7169 / B-24f6): the server's word about a stretch, made in the page over its real answers; the line stands
// right before its message in the window and in a thread, desk and phone, in the zh words; «Show them» is a finger's target; and which finished line stood
// before the person's eyes goes with the next Mark read (the browser's own observer) ──
console.log('(n) what is missing is said at its spot, in the window and in a thread');
for (const geo of [{ tag: 'desk', opt: { lang: 'zh' } }, { tag: 'phone', opt: { lang: 'zh', phone: true } }]) {
  const pn = await newPage(geo.opt), KEY = 'fake-poll/fake-poll-big', W = `n${geo.tag}`;
  await pn.evaljs(`(() => {
    const f0 = window.fetch; window.__reads = []; window.__spot = { state: 'open' }; window.__thread = { state: 'open' };
    window.fetch = async function (u, ...a) {
      const url = String((u && u.url) || u);
      if (/\\/fake-poll-big\\/read$/.test(url)) window.__reads.push(String((a[0] && a[0].body) || ''));
      const r = await f0.call(this, u, ...a), th = /\\/fake-poll-big\\/thread\\/[^/?]+(\\?|$)/.test(url);
      if (!th && !/\\/fake-poll-big\\/messages(\\?|$)/.test(url)) return r;
      const j = await r.json(), recs = j.records || [], H = 3600e3;
      if (th) { const x = recs[recs.length - 1], p = window.__thread; if (x) j.gaps = [p.later ? { key: 'pic-end', later: true, n: 0, ...p } : { key: 'pic-thread', before: x.vendorId, at: x.at, from: x.at - 8 * H, to: x.at, n: 0, ...p }]; }
      else {
        if (!window.__at) { const x = recs[recs.length - 6]; window.__at = { before: x.vendorId, at: x.at }; }
        const x = window.__at, p = window.__spot, behind = p.behind ? { before: 'zz-brought-since', at: x.at - 1 } : x; j.gaps = [{ key: 'pic', ...behind, from: x.at - 8 * H, to: x.at, n: 0, ...p }];
      }
      return new Response(JSON.stringify(j), { status: r.status, headers: { 'Content-Type': 'application/json' } });
    };
    let n = 0; for (const [id, w] of [...window.app.wm.windows]) { const s = w && w._openSpec; if (s && s.action === 'openChannel' && s.convId === 'fake-poll-big') { window.app.wm.closeWindow(id); n++; } } return n;
  })()`);
  await pn.evaljs(OPEN('fake-poll', 'fake-poll-big', W, { min: 10, maximize: geo.tag === 'desk' }));
  const SAYS = (spot, want) => `(async () => {
    const w = window.__w[${J(W)}], l = ${LIST(W)}, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    window.__spot = ${J(spot)}; window.app.ws._dispatch({ type: 'channels-updated', partial: true, changed: ['fake-poll-big'], changedKeys: [${J(KEY)}] });
    let line = null; for (let i = 0; i < 100; i++) { line = l.querySelector(':scope > .chan-gap'); if (line && ${want}) break; await wait(50); }
    if (!line) return null;
    line.scrollIntoView({ block: 'center' }); await wait(900);
    let next = line.nextElementSibling; if (next && next.classList.contains('chanmsg-day')) next = next.nextElementSibling;
    const r = line.getBoundingClientRect(), lr = l.getBoundingClientRect(), b = line.querySelector('.chan-gap-show'), br = b && b.getBoundingClientRect();
    return { lines: l.querySelectorAll('.chan-gap').length, text: line.firstChild.textContent, atRow: !!next && next.dataset.vid === window.__at.before, inside: r.left >= lr.left - 1 && r.right <= lr.right + 1 && line.scrollWidth <= line.clientWidth + 1, h: Math.round(r.height), button: b ? { text: b.textContent, w: Math.round(br.width), h: Math.round(br.height) } : null };
  })()`;
  const open = await pn.evaljs(SAYS({ state: 'open' }, "line.dataset.gap === 'open'")); await pn.shot(`n-${geo.tag}-open.png`);
  const offers = await pn.evaljs(SAYS({ state: 'open', behind: true }, "line.querySelector('.chan-gap-show')")); await pn.shot(`n-${geo.tag}-show.png`);
  const done = await pn.evaljs(SAYS({ state: 'done', n: 800, you: 8 }, "line.dataset.gap === 'done'")); await pn.shot(`n-${geo.tag}-done.png`);
  // the chat was marked read when it was opened, and nothing is unread since: the next touch of the window names that line all the same, and those after it send nothing
  const marks = await pn.evaljs(`(async () => { const w = window.__w[${J(W)}]; window.__reads.length = 0; for (let i = 0; i < 60 && !window.__reads.length; i++) { w.element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await new Promise((r) => setTimeout(r, 100)); } const first = window.__reads[0] || null; await new Promise((r) => setTimeout(r, 700)); window.__reads.length = 0; for (let i = 0; i < 3; i++) { w.element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await new Promise((r) => setTimeout(r, 150)); } return first + ' ' + window.__reads.length; })()`);
  const ended = await pn.evaljs(SAYS({ state: 'ended', code: 'forbidden' }, "line.dataset.gap === 'ended'")), over = await pn.evaljs(SAYS({ state: 'ended', code: 'too-far' }, "line.textContent.includes('VibeSpace')")); await pn.shot(`n-${geo.tag}-ended.png`);
  const good = (x) => !!x && x.lines === 1 && x.inside === true && x.atRow === true;
  ok(good(open) && /^.+ 到 .+ 的消息还在补取…$/.test(open.text) && open.button === null, `(n ${geo.tag}) one line right before its message, whole, inside the list: "${open && open.text}"`, J(open));
  ok(good(offers) && !!offers.button && offers.button.text === '显示' && offers.button.h >= (geo.tag === 'phone' ? 36 : 18), `(n ${geo.tag}) what came since these rows were drawn is offered there: a button of ${offers && offers.button && `${offers.button.w}×${offers.button.h}`} px`, J(offers));
  ok(good(done) && /^.+ 到 .+ 的 800 条消息是后来补取的，其中 8 条提到你$/.test(done.text), `(n ${geo.tag}) whole: "${done && done.text}"`, J(done));
  ok(marks === '{"seen":["pic"]} 0', `(n ${geo.tag}) that line stood in the view: the next touch marks the chat read and names it, once, with nothing unread (${marks})`);
  ok(good(ended) && /服务方不提供$/.test(ended.text) && good(over) && /VibeSpace 已停止继续获取$/.test(over.text), `(n ${geo.tag}) what does not come says whose end it is: "${ended && ended.text}" / "${over && over.text}"`, J({ ended, over }));
  const THREAD = (say) => `(async () => {
    const w = window.__w[${J(W)}], l = ${LIST(W)}, wait = (ms) => new Promise((r) => setTimeout(r, ms)), pane = () => w.content.querySelector('.chanthread');
    window.__thread = ${J(say)}; const p0 = pane(); if (p0 && !p0.hidden) { const x = p0.querySelector('.chanthread-close') || p0.querySelector('.chanthread-back'); if (x) x.click(); await wait(300); }
    const chips = [...l.querySelectorAll('.chanmsg-thread-chip')]; if (!chips.length) return null; chips[chips.length - 1].click();
    let line = null; for (let i = 0; i < 100 && !line; i++) { const p = pane(); line = p && !p.hidden ? p.querySelector('.chanthread-list .chan-gap') : null; await wait(50); }
    if (!line) return null;
    line.scrollIntoView({ block: 'center' }); await wait(1000); line = pane().querySelector('.chanthread-list .chan-gap'); if (!line) return null;
    const list = pane().querySelector('.chanthread-list'), rows = [...list.querySelectorAll('.chanmsg[data-vid]')], r = line.getBoundingClientRect(), lr = list.getBoundingClientRect();
    return { text: line.firstChild.textContent, lines: list.querySelectorAll('.chan-gap').length, before: rows.filter((x) => line.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING).length, rows: rows.length, inside: r.left >= lr.left - 1 && r.right <= lr.right + 1 && line.scrollWidth <= line.clientWidth + 1 };
  })()`;
  const mid = await pn.evaljs(THREAD({ state: 'open' })); await pn.shot(`n-${geo.tag}-thread.png`);
  const end = await pn.evaljs(THREAD({ later: true, state: 'open' })); await pn.shot(`n-${geo.tag}-thread-end.png`);
  ok(!!mid && mid.lines === 1 && mid.before === 1 && mid.rows >= 2 && mid.inside === true && /的消息还在补取…$/.test(mid.text), `(n ${geo.tag}) in a thread, right before its last reply: "${mid && mid.text}"`, J(mid));
  ok(!!end && end.lines === 1 && end.before === 0 && end.inside === true && end.text === '这个话题后面的回复还在补取…', `(n ${geo.tag}) …and behind it, where the later replies are missing: "${end && end.text}"`, J(end));
  ok(pn.errors.length === 0, `(n ${geo.tag}) no page threw`, J(pn.errors));
  await pn.close();
}

// ── (m) THE ROW AT A PAGE'S SEAM (B-54e3): the first row of the page drawn first stands right under its day line; an older page of the
// same day takes that line away and the row stands 8 px off the one before it, its own size unchanged. When it grows later the reader's
// row moves by nothing: the gap was counted once, with the page. (The room's rows are minutes apart: of two seams at most one falls on midnight.)
console.log("(m) the row at a page's seam grows later: its new gap is counted once");
{
  const pm = await newPage({ lang: 'zh' });
  await pm.evaljs(OPEN('fake-poll', 'fake-poll-big', 'seam', { min: 30, maximize: true }));
  const STILL = `(async () => { const l = ${LIST('seam')}; let last = '', still = 0, waited = 0; while (still < 1500 && waited < 12000) { await new Promise((r) => setTimeout(r, 150)); waited += 150; const now = l.scrollHeight + '/' + l.scrollTop; if (now === last) still += 150; else { still = 0; last = now; } } return still; })()`;
  await pm.evaljs(STILL);   // the trickle's own strips first: they grow rows too
  const at = await pm.evaljs(`(() => { const r = ${LIST('seam')}.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
  const MARK = `(() => { const rows = [...${LIST('seam')}.querySelectorAll(':scope > .chanmsg[data-vid]')]; rows[0].dataset.seam = '1'; return { rows: rows.length, gap: parseFloat(getComputedStyle(rows[0]).marginTop) }; })()`;
  const SEAM = `(() => { const l = ${LIST('seam')}, r = [...l.querySelectorAll(':scope > .chanmsg[data-seam]')].find((x) => x.previousElementSibling && x.previousElementSibling.matches('.chanmsg')); return { rows: l.querySelectorAll(':scope > .chanmsg[data-vid]').length, vid: r ? r.dataset.vid : null, gap: r ? parseFloat(getComputedStyle(r).marginTop) : null }; })()`;
  let was = null, seam = { vid: null };
  for (let page = 0; page < 2 && !seam.vid; page++) {
    was = await pm.evaljs(MARK);
    for (let i = 0; i < 60; i++) { await pm.wheel(at.x, at.y, -600); await sleep(100); seam = await pm.evaljs(SEAM); if (seam.rows > was.rows) break; }
  }
  await pm.evaljs(STILL);
  const g = seam.vid && await pm.evaljs(`(async () => { const l = ${LIST('seam')}, raf = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), top = l.getBoundingClientRect().top;
    const row = l.querySelector('.chanmsg[data-vid="' + CSS.escape(${J(seam.vid)}) + '"]'); l.scrollTop += row.getBoundingClientRect().top - top - 40; await raf();
    const rows = [...l.querySelectorAll(':scope > .chanmsg[data-vid]')], mid = top + l.clientHeight / 2, reader = rows.find((x) => x.getBoundingClientRect().bottom > mid);
    const y0 = reader.getBoundingClientRect().top, s0 = l.scrollTop, h0 = row.offsetHeight, add = document.createElement('div'); add.style.cssText = 'height:30px;flex:none'; row.appendChild(add); await raf();
    const out = { above: rows.indexOf(row) < rows.indexOf(reader), grew: row.offsetHeight - h0, moved: Math.round((reader.getBoundingClientRect().top - y0) * 10) / 10, followed: Math.round((l.scrollTop - s0) * 10) / 10 };
    add.remove(); await raf(); out.back = Math.round((reader.getBoundingClientRect().top - y0) * 10) / 10; return out; })()`);
  ok(!!g && was.gap === 0 && seam.gap === 8 && gateOf(g.above) && g.grew >= 30 && Math.abs(g.moved) <= 1 && Math.abs(g.followed - g.grew) <= 1 && Math.abs(g.back) <= 1,
    `(m) the seam's row (${was && was.gap} → ${seam.gap} px off the row before it, ${seam.rows} rows) grew by ${g && g.grew} px later: the reader's row moved ${g && g.moved} px (±1), scrollTop followed by ${g && g.followed}, and back ${g && g.back}`, J({ was, seam, g }));
  // …and at the list's very end (B-59ff's follow): a row above the reader that shrinks takes room away, the browser goes back with it, and
  // the anchor counts that once: the newest message stays in view
  for (const early of [false, true]) {   // `early`: a height is read right after the change, so the browser goes back, and tells it, before the anchor is asked
  const end = await pm.evaljs(`(async () => { const l = ${LIST('seam')}, raf = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), top = l.getBoundingClientRect().top, gone = () => Math.round((l.scrollHeight - l.clientHeight - l.scrollTop) * 10) / 10;
    l.scrollTop = l.scrollHeight; await raf(); const rows = [...l.querySelectorAll(':scope > .chanmsg[data-vid]')], mid = top + l.clientHeight / 2, reader = rows.find((x) => x.getBoundingClientRect().bottom > mid), host = rows[rows.indexOf(reader) - 2];
    const y0 = reader.getBoundingClientRect().top, add = document.createElement('div'); add.style.cssText = 'height:200px;flex:none'; host.appendChild(add); await raf();
    const out = { grown: gone(), held: Math.round((reader.getBoundingClientRect().top - y0) * 10) / 10 }; l.scrollTop = l.scrollHeight; await raf(); const y1 = reader.getBoundingClientRect().top; add.remove(); ${early ? 'void l.scrollHeight; ' : ''}await raf();
    return { ...out, folded: gone(), moved: Math.round((reader.getBoundingClientRect().top - y1) * 10) / 10 }; })()`);
  ok(Math.abs(end.grown) <= 1 && Math.abs(end.held) <= 1 && Math.abs(end.folded) <= 1 && Math.abs(end.moved) <= 1, `(m) at the newest message a row above that grows by 200 px and folds again${early ? ', its height read at once,' : ''} leaves the list at its end (${end.folded} px from it) and the reader's row where it was (${end.moved} px, ±1)`, J(end));
  }
  // …and in a THREAD's pane, where the browser's own scroll anchoring is on (row B-9506, lane bl-tests-a): the pane of a real thread, its answers made fifty replies long; the older
  // page is asked by a wheel at the top and kept back, the reader scrolls 300 px on, and it lands. (Its red, the place written back from the top, is test-channel-threads-naive's ⑨.)
  const pl = await pm.evaljs(`(async () => {
    const frames = async () => { for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(() => r())); }, most = (p) => Promise.race([p, new Promise((r) => setTimeout(r, 10000))]), of = window.fetch;
    let go = null, heard = null, first = null; const asked = new Promise((r) => { heard = () => r(true); }), kept = new Promise((r) => { go = r; });
    const say = (o) => new Response(JSON.stringify(o), { status: 200, headers: { 'Content-Type': 'application/json' } });
    const replies = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => ({ ...first.reply, vendorId: 'pane-reply-' + String(a + i).padStart(3, '0'), at: first.root.at + (a + i) * 1000, text: 'words '.repeat(5 + ((a + i) * 7) % 60) }));
    window.fetch = async function (u, init, ...r) {
      const url = String((u && u.url) || u); if (!/\\/thread\\//.test(url)) return of.call(this, u, init, ...r);
      if (/\\/older$/.test(url)) { heard(); await kept; return say({ ...first.j, records: replies(1, 50) }); }
      const res = await of.call(this, u, init, ...r); if (/\\/refresh$/.test(url)) return res;
      const j = await res.json(), recs = j.records || []; if (!first && recs.length < 2) return say(j);
      if (!first) { const { reactions, ...reply } = recs[recs.length - 1]; first = { root: recs[0], reply, j: { ...j, gaps: [], thread: { ...j.thread, count: 100 } } }; }
      return say({ ...first.j, records: [first.root, ...replies(51, 100)] });
    };
    const w = window.__w.seam, chips = [...${LIST('seam')}.querySelectorAll('.chanmsg-thread-chip')]; if (!chips.length) return { chips: 0 };
    chips[chips.length - 1].click();
    const list = () => w.content.querySelector('.chanthread .chanthread-list'), rows = () => { const l = list(); return l ? [...l.querySelectorAll('.chanmsg[data-vid]')] : []; };
    for (let i = 0; i < 200 && rows().length < 51; i++) await new Promise((r) => setTimeout(r, 50));
    const l = list(), n0 = rows().length; await frames(); l.scrollTop = 0; await frames();
    l.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true })); const told = await most(asked);
    l.scrollTop = 300; await frames();
    const box = l.getBoundingClientRect(), row = rows().slice(1).find((x) => { const q = x.getBoundingClientRect(); return q.bottom > box.top && q.top < box.bottom; }), was = row ? row.getBoundingClientRect().top : 0, from = l.scrollTop;
    go(); for (let i = 0; i < 200 && rows().length === n0; i++) await new Promise((r) => setTimeout(r, 50));
    await frames(); window.fetch = of;
    return { chips: chips.length, told: told === true, anchoring: getComputedStyle(l).overflowAnchor, n0, came: rows().length - n0, from, vid: row ? row.dataset.vid : null, moved: row ? Math.round((row.getBoundingClientRect().top - was) * 10) / 10 : null, place: Math.round(l.scrollTop - from) };
  })()`);
  ok(pl.told === true && pl.anchoring === 'auto' && pl.n0 === 51 && pl.came === 50 && pl.from === 300 && !!pl.vid && Math.abs(pl.moved) <= 1 && pl.place > 300,
    `(m) a thread's older page (${pl.came} replies) lands under a reader who scrolled 300 px on while it was read: the reply they were at moved ${pl.moved} px (±1), the place went ${pl.place} px along`, J(pl));
  ok(pm.errors.length === 0, '(m) no page threw', J(pm.errors));
  await pm.close();
}

// ── (u) lane composer-file-only-send (B-dce6): A FILE BY ITSELF, AND A FILE ON A PROPOSAL — the fake's NAMED files seam
//    (`VIBESPACE_CHANNELS_FAKE_FILES=1`: fake-poll takes files, its row says `alone: true`, and sends as a bot in its one
//    bot-only room, where the reply box PROPOSES). A REAL file input (CDP DOM.setFileInputFiles), no words typed ⇒ ONE
//    ready chip, no "cannot send a file by itself" note, the Send live; a press sends it (the receipt; the server's outbox
//    holds text '' + the file, sent). The bot room: the clip is there in PROPOSE mode, the picture rides the proposal —
//    its card shows the file row and NO empty text line; Approve (desk) sends it. Desk 1280 + phone 360: u-*.png ──
console.log('(u) a file by itself from the reply box; a proposal carrying a file');
{
  const FX = scratch('chanthreads-files');
  fs.mkdirSync(FX, { recursive: true });
  const e0 = p1.errors.length;
  const PDF_P = path.join(FX, 'q3-notes.pdf'), PNG_P = path.join(FX, 'q3-chart.png');
  fs.writeFileSync(PDF_P, '%PDF-1.4\n%fixture\n');
  // a picture worth a thumbnail (a small bar chart, drawn by the page's own canvas)
  const chart = await p1.evaljs("(() => { const c = document.createElement('canvas'); c.width = 240; c.height = 150; const x = c.getContext('2d'); x.fillStyle = '#f4f6fb'; x.fillRect(0, 0, 240, 150); [40, 70, 55, 95, 80].forEach((h, i) => { x.fillStyle = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][i]; x.fillRect(22 + i * 42, 130 - h, 30, h); }); x.fillStyle = '#334155'; x.fillRect(14, 130, 212, 2); return c.toDataURL('image/png'); })()");
  fs.writeFileSync(PNG_P, Buffer.from(String(chart).split(',')[1] || '', 'base64'));
  const STATE = (tag) => `(() => {
    const foot = window.__w[${J(tag)}].content.querySelector('.chanwin-main .chanwin-foot');
    const ta = foot && foot.querySelector('textarea'), send = foot && foot.querySelector('[data-channel-direct], [data-channel-propose]');
    const r = send ? send.getBoundingClientRect() : null, rc = foot && foot.querySelector('[data-channel-receipt]');
    return { clip: !!(foot && foot.querySelector('[data-channel-attach]')), chips: [...(foot ? foot.querySelectorAll('[data-channel-file-chip]') : [])].map((c) => c.dataset.channelFileChip + ':' + ((c.querySelector('.chanwin-file-name') || {}).textContent || '')),
      alone: !!(foot && foot.querySelector('[data-files-alone]')), text: ta ? ta.value : null, mode: send ? (send.dataset.channelDirect ? 'direct' : 'propose') : null, disabled: send ? send.disabled : null,
      x: r ? Math.round(r.left + r.width / 2) : 0, y: r ? Math.round(r.top + r.height / 2) : 0, receipt: rc ? rc.dataset.channelReceipt : null, receiptText: rc ? rc.textContent : null };
  })()`;
  const seen = [];   // the cards an earlier page's leg drew (the same picture's name)
  const CARD = (tag) => `(() => {
    const c = [...window.__w[${J(tag)}].content.querySelectorAll('.chan-prop')].find((x) => !${J(seen)}.includes(x.dataset.proposal) && [...x.querySelectorAll('.chan-prop-file-name')].some((n) => n.textContent.includes('q3-chart.png')));
    if (!c) return null;
    const body = c.querySelector('.chan-prop-text'), ap = c.querySelector('[data-approve]'), r = ap ? ap.getBoundingClientRect() : null;
    return { id: c.dataset.proposal, state: [...c.classList].find((k) => /^chan-prop-(awaiting|sent|sending|failed)/.test(k)) || null, files: [...c.querySelectorAll('.chan-prop-file-name')].map((n) => n.textContent), thumb: !!c.querySelector('.chan-prop-file-thumb'),
      bodyHidden: body ? body.hidden : null, fileOnly: body ? body.dataset.fileOnly || null : null, ax: r ? Math.round(r.left + r.width / 2) : 0, ay: r ? Math.round(r.top + r.height / 2) : 0 };
  })()`;
  const pick = async (pg, tag, file) => {
    const r = await pg.cdp('Runtime.evaluate', { expression: `window.__w[${J(tag)}].content.querySelector('.chanwin-main .chanwin-foot input[data-channel-file-input]')` });
    const oid = r.result && r.result.result && r.result.result.objectId;
    if (!oid) return false;
    await pg.cdp('DOM.enable');
    const s = await pg.cdp('DOM.setFileInputFiles', { files: [file], objectId: oid });
    return !s.error;
  };
  const until = async (pg, expr, fn, n = 80) => { let v = null; for (let i = 0; i < n; i++) { v = await pg.evaljs(expr); if (fn(v)) break; await sleep(100); } return fn(v) ? v : markTimedOut(v, n * 100, 'until (its test)'); };   // a wait that runs out says so (r1372; test-ci-gate §2p)
  const legs = async (pg, label, press, { approve = false, maximize = false } = {}) => {
    // ① the ops room (send as you): a file by itself
    const tf = `files-${label}`;
    const o = await pg.evaljs(OPEN('fake-poll', 'fake-poll-ops', tf, { min: 3, maximize }));
    const s0 = await pg.evaljs(STATE(tf));
    const picked = await pick(pg, tf, PDF_P);
    const s1 = await until(pg, STATE(tf), (v) => v.chips.length > 0, 50);
    ok(o.rows >= 3 && gateOf(s0.clip) && s0.mode === 'direct' && gateOf(picked) && s1.chips.join() === 'ok:q3-notes.pdf' && !s1.alone && s1.text === '' && s1.disabled === false, `(u ${label}) a file in the REAL file input, no words: ONE ready chip, no "cannot send a file by itself" note, the Send live`, J({ o, s0, s1 }));
    await sleep(300);
    await pg.shot(`u-${label}-file-alone.png`);
    await press(s1.x, s1.y);
    const s2 = await until(pg, STATE(tf), (v) => !!v.receipt);
    const ob = await api('GET', '/api/channels/outbox?limit=200');
    const mine = (ob.json.proposals || []).filter((p) => p.convId === 'fake-poll-ops' && p.text === '' && (p.attachments || []).some((a) => a.name === 'q3-notes.pdf'));
    const last = mine[0] || null;
    ok(s2.receipt === 'sent' && s2.chips.length === 0 && gateOf(last) && last.state === 'sent' && gateOf(last.draftedBy) && last.draftedBy.kind === 'user' && last.attachments.length === 1, `(u ${label}) a press sends it: the receipt ("${s2.receiptText}"), the box empty; the server's outbox holds the owner's send — text '', the one file, sent`, J({ s2, last: last && { state: last.state, text: last.text, files: last.attachments.map((a) => a.name) } }));
    // ② the bot room (only the bot identity sends): the reply box PROPOSES and carries the picture
    const tb = `bot-${label}`;
    const ob0 = await pg.evaljs(OPEN('fake-poll', 'fake-poll-bot-room', tb, { min: 3, maximize }));
    const b0 = await pg.evaljs(STATE(tb));
    const picked2 = await pick(pg, tb, PNG_P);
    const b1 = await until(pg, STATE(tb), (v) => v.chips.length > 0, 50);
    ok(ob0.rows >= 3 && b0.mode === 'propose' && gateOf(b0.clip) && gateOf(picked2) && b1.chips.join() === 'ok:q3-chart.png' && !b1.alone && b1.disabled === false, `(u ${label}) PROPOSE mode (the bot room — sending as you is not offered): the clip is there, the picture's chip ready, the Propose live`, J({ ob0, b0, b1 }));
    await press(b1.x, b1.y);
    const card = await until(pg, CARD(tb), (v) => !!(v && v.files.length));
    if (card) seen.push(card.id);
    ok(gateOf(card) && card.files.join() === 'q3-chart.png' && gateOf(card.thumb) && card.bodyHidden === true && card.fileOnly === '1' && verdictOf(/awaiting/.test(card.state || '')), `(u ${label}) the proposal card carries the file: its file row with a thumbnail, NO empty text line (the body hidden, data-file-only), awaiting approval`, J(card));
    if (card) await pg.evaljs(`(() => { const c = window.__w[${J(tb)}].content.querySelector('.chan-prop[data-proposal=${J(card.id)}]'); if (c) c.scrollIntoView({ block: 'center' }); return 1; })()`);
    await sleep(600);
    await pg.shot(`u-${label}-proposal-file.png`);
    if (approve && card) {
      // the button where the pointer finds it: in view, still, armed (r6 F6 — a card is armed a moment after it is drawn
      // or moved), and the element under its centre IS the button
      // (the card was centred for the shot; the receipts' toasts sit over the box's corner — gone before the press)
      for (let i = 0; i < 100; i++) { if (!(await pg.evaljs("document.querySelectorAll('.global-toast').length"))) break; await sleep(100); }
      // the button inside the LIST's own view (a late row can push the card under the composer), held still ≥ 0.8 s
      const c2 = await pg.evaljs(`(async () => {
        const w = window.__w[${J(tb)}], b = w.content.querySelector('.chan-prop[data-proposal=${J(card.id)}] [data-approve]'), l = w.content.querySelector('.chanwin-main .chanwin-list');
        if (!b || !l) return null;
        const at = () => { const r = b.getBoundingClientRect(); return Math.round(r.top) + '/' + Math.round(l.scrollTop); };
        let last = '', still = 0;
        for (let i = 0; i < 60 && still < 800; i++) {
          const r = b.getBoundingClientRect(), lr = l.getBoundingClientRect();
          if (r.bottom > lr.bottom - 8) l.scrollTop += r.bottom - lr.bottom + 24; else if (r.top < lr.top + 8) l.scrollTop -= lr.top - r.top + 24;
          await new Promise((res) => setTimeout(res, 100));
          const now = at(); if (now === last) still += 100; else { still = 0; last = now; }
        }
        const r = b.getBoundingClientRect(), x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height / 2), e = document.elementFromPoint(x, y);
        return { ax: x, ay: y, still, hit: !!(e && e.closest('[data-approve]')) };
      })()`);
      await sleep(1200);   // r6 F6: a card that moved is armed again a moment later
      const hit = !!(c2 && c2.hit);
      if (c2) await press(c2.ax, c2.ay);
      let q = null;
      for (let i = 0; i < 80; i++) { const r = await api('GET', '/api/channels/outbox?limit=200'); q = (r.json.proposals || []).find((p) => p.id === card.id); if (q && q.state === 'sent') break; await sleep(100); }
      const toasts = await pg.evaljs("[...document.querySelectorAll('.global-toast')].map((x) => x.textContent).slice(-4)");
      ok(gateOf(hit) && gateOf(q) && q.state === 'sent' && q.text === '' && q.sendAs === 'bot' && (q.attachments || []).map((a) => a.name).join() === 'q3-chart.png', `(u ${label}) a real press on Approve sends the picture alone, as the bot`, J({ hit, c2, toasts, q: q && { state: q.state, sendAs: q.sendAs, text: q.text, files: (q.attachments || []).map((a) => a.name), reason: q.reason } }));
    }
  };
  await legs(p1, 'desk', (x, y) => p1.click(x, y), { approve: true, maximize: true });
  const pu = await newPage({ lang: 'zh', phone: true });
  ok(verdictOf(pu.ready), '(u) the phone page loaded (zh, 360 × 740, touch)');
  await legs(pu, 'phone', (x, y) => pu.touch(x, y, 60));
  ok(p1.errors.length === e0 && !pu.errors.length, '(u) no page threw', J([...p1.errors.slice(e0), ...pu.errors]));
  await pu.close();
  try { fs.rmSync(FX, { recursive: true, force: true }); } catch {}
}

p1.close();
console.log(`\n(${Math.round((Date.now() - T0) / 1000)} s${SHOTS ? `; screenshots in ${SHOTS}` : ''})`);
{ // B-1279 / B-442c (主开发 r12768, slice K1): what the hub started, ended by identity while the hub lives, judged
  const hubPid = srv ? srv.pid : null, first = endsOf([wt, fakeHome]), again = endsOf([wt, fakeHome]);
  ok(hubPid != null && first.includes(hubPid) && again.length === 0, `B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${hubPid} ${first.includes(hubPid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing`, JSON.stringify({ first, again }));
}
console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
