#!/usr/bin/env node
// CHANNELS END TO END (docs/design-communication-panel.zh.md §19's P0 EXIT
// CONDITIONS; gate row `test-channels-e2e`, heavy tier — a real worktree
// server and headless chrome).
//
// The exit conditions this drives, in the order the design states them:
//   ① a fake-adapter conversation APPEARS IN THE PANEL (with its freshness chip)
//   ② it OPENS AS A WINDOW
//   ③ it SURVIVES ONE RESTART (SIGKILL the server, reboot, reload — the window
//      comes back from its openSpec and the refresh override / unread state from disk)
//   ④ it SYNCS BETWEEN TWO CLIENTS (one sets a refresh override, the other repaints)
//   (2026-09-26: a linked account is an AGGREGATED IM — there is no track step;
//    every discovered conversation is fetched on its own cadence)
//   ⑤ two simultaneous passes each advance their own cursor (asserted through
//      the REAL routes against the REAL store, not a unit fixture)
//   ⑥ A READ-ONLY CONVERSATION RENDERS NO SEND CONTROL AT ALL
//   ⑩ P3 (design §9): a user-drafted PROPOSAL (the /propose route) → the inline approval card (identity
//      row + the identityMarking warning) and the OTHER client's Outbox window
//      show the same record → ONE For-you pointer with its id on the row →
//      Approve sends (fake adapter), client 2 repaints off the broadcast, the
//      pointer is retracted, the audit holds propose→approve→attempt→outcome
//      with draftedBy/approvedBy/sentAs/identityMarking; Reject with a reason;
//      the outbox survives the restart in ③
//   ⑩c lane channel-enter-ime (inc-mv7mdv6b-emxq): the reject box under CDP's input-method path — the IME's committing
//      Enter posts nothing (the words stay), a plain Enter after rejects once with the whole reason
//   ⑩b g3 (design §22.2 ①): the composer SENDS the owner's own words at once,
//      as the user — no approval card, no approve line in the audit; a user
//      proposal the owner wants reviewed goes through the /propose route
//   ⑰ lane R5 (the owner, 2026-09-26: "gmail一直被限速 你可能要控制下gmail默认的读取速度"):
//      on a server whose poll fake is PACED (2 requests/s), declares its vendor
//      ("Google"), refuses its first read with the per-user minute quota
//      (Retry-After 20 s) and has 40 new rooms to read (its last listing aged two days — since lane
//      discovery-cursor-persist a restart alone never re-lists), the zh account card says
//      "Google 限速中 · N 秒后继续" (never "paused", never a failure count), then
//      "首次读取中 · 已 N/M 个会话" rising, then nothing once every room was read (the
//      poll fake is a SOURCE section — it says what an account card says)
//   ⑪ P4 (design §9.4/§9.5): a send whose answer was LOST lands as `unknown`
//      (never failed, never re-sent) with ONE For-you item and a Check
//      outcome button; Check outcome from the card settles it to sent, the
//      item is retracted, reconcile-attempt → reconcile-outcome are audited
//      beside exactly ONE attempt line; the panel's sender-line switch reads
//      OFF (instance default), turning a channel's on is audited, and a
//      user's own draft carries no sender-line note; the reconciled proposal
//      survives the restart in ③
//   ⑰ R3 (2026-09-26, design §23): the first screen's ATTENTION TAG at the 188 px rail — every tag word
//      (TAG_ORDER × variants × the longest ages) fits 75 % of line 2 with room for a name, in en / zh / ja,
//      under this box's face and DejaVu Sans; a name too long for any row yields while the words stay
//      whole; control: words that may shrink are cut
//
// Everything is per-pid (scripts/scratch.mjs) — no machine-global port and no
// fixed /tmp path — and the server gets a NAMED scratch HOME, because a server
// can only discover what lives under the home it runs with and the machine's
// production instance walks the real one.
// Run: node scripts/test-channels-e2e.mjs   (SKIPs without chrome)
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
import { frontState, becameFront, frontShot, bringTab } from './cdp-front-shot.mjs';   // a picture is of the page in front (r1354)
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice A1 (主开发 r11409, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the starts' own temp folder
import { zhLike } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 hub slice A1 (主开发 r11409, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-channels-e2e'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const ixFamily = (chDir) => require(path.join(path.resolve(new URL('..', import.meta.url).pathname), 'src/channel-store.js')).readIndexFamily(chDir);   // B-360d unit 1 (law 8): the channels index ON DISK = index.json + its journal, read by the store's one reader

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

const PORT = await freePort(), CDP_PORT = await freePort();
const wt = scratch('chan-e2e');
const fakeHome = scratchHome('chan-e2e-home', fs);
const chromeDir = scratch('chan-e2e-chrome');

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// item 8 (store-writer follow-up): A READ OF THE SPAWNED SERVER'S DISK IS A BOUNDED POLL ON THE FACT ITSELF. Since the
// .396 store writer, index.json reaches the disk on the writer's thread at its pace (500 ms after its first unwritten
// change, at this size), and layouts.json 500 ms after its last sync — so a file read in the statement after an act holds
// the version BEFORE it, and this process cannot flush another process's writer. `onDisk(read, holds, boundMs)` re-reads
// until `holds(value)` and answers `{ok, v, ms}`; the caller fails BY NAME past the bound (late()). A sleep sized to the
// pace is never the wait: it passes by timing, and a SIGKILL after one races the pace instead of testing the restart.
// The bounds: INDEX_BOUND_MS is 20× the index's 500 ms pace at this size (past it, the write did not land); KILL_GATE_MS
// covers what a SIGKILL waits for — the client's 2 s layout autosave, then the server's 500 ms write — with room.
const DISK_POLL_MS = 100;
const INDEX_BOUND_MS = 10000;
const KILL_GATE_MS = 20000;
const onDisk = async (read, holds, boundMs) => {
  const t0 = Date.now();
  for (;;) {
    let v; try { v = read(); } catch (e) { v = { unreadable: String((e && e.message) || e).slice(0, 160) }; }
    let held = false; try { held = !!holds(v); } catch { held = false; }
    if (held) return { ok: true, v, ms: Date.now() - t0 };
    if (Date.now() - t0 >= boundMs) return { ok: false, v, ms: Date.now() - t0 };
    await sleep(DISK_POLL_MS);
  }
};
/** item 8 (store-writer follow-up): the words a miss adds to its assert — the fact and the bound it ran out ('' once it landed) */
const late = (w, what) => (w.ok ? '' : ` — ${what} not on disk within ${Math.round(w.ms / 1000)} s`);
const readIndex = () => ixFamily(path.join(wt, 'data/channels'));
/** item 8 (store-writer follow-up): ONE row of index.json as it is on disk now (null: no row, or no readable file yet) */
const indexRow = (key) => { try { return readIndex().conversations[key] || null; } catch { return null; } };
/** item 8 (store-writer follow-up): the conversation windows the next boot RESTORES from layouts.json, by convId — the first
 *  desktop's autoSave (the legacy autoSave while there are no desktops), as DesktopManager.loadFromServer reads it; never
 *  a regex over the whole file (the Outbox's `openChannelOutbox` matches /openChannel/). null: no readable file. */
const bootChannelConvs = () => {
  let lay = null; try { lay = JSON.parse(fs.readFileSync(path.join(wt, 'data/layouts.json'), 'utf-8')); } catch { return null; }
  const meta = Array.isArray(lay && lay.desktopMeta) ? lay.desktopMeta : [];
  const st = meta.length ? (lay.desktops && meta[0] && lay.desktops[meta[0].id] && lay.desktops[meta[0].id].autoSave) : lay && lay.autoSave;
  return (st && Array.isArray(st.windows) ? st.windows : []).filter((w) => w && w.openSpec && w.openSpec.action === 'openChannel').map((w) => w.openSpec.convId);
};

// ── throwaway worktree + WORKING-TREE overlay (a pre-commit run must test what
//    is about to ship) ──
try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) {
  execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
}
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
// The bundle's baked version must MATCH the server's, or `_checkBundleFreshness`
// reloads the tab once per server version — mid-evaluate, which CDP reports as
// "Inspected target navigated or closed" and which would make every assertion
// below a coin flip rather than a measurement.
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${JSON.stringify(require(path.join(repo, 'package.json')).version)};\n`);
execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css',
  { cwd: wt, stdio: 'ignore' });

let srv = null;
// B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the hub starts through THE ONE SCRUB (the train's hub form), TMPDIR this suite's own folder
const bootServer = (extra = {}) => spawn(process.execPath, ['server.js'], {
  cwd: wt, stdio: 'ignore',
  env: { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_CHANNELS_FAKE: '1', ...extra },
});
srv = bootServer();

// B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1400,1000', '--disable-background-timer-throttling',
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

const waitServer = async () => { for (let i = 0; i < 120; i++) { try { await fetch(`http://127.0.0.1:${PORT}/api/home`); return true; } catch { await sleep(250); } } return false; };
ok(verdictOf(await waitServer()), 'the worktree server booted');

// ── CDP plumbing (one connection per PAGE — the multi-client leg needs two) ──
const WebSocket = require('ws');
// A PICTURE IS OF THE PAGE IN FRONT (主开发 r1354; test-ci-gate §2o's page factory): newPage() opens each page with /json/new, which Chrome puts in FRONT
// (p2 opened after p1, then the reject box's picture was of p1 behind it).
// ONE front state; every picture goes through frontShot (its page brought to the front only when it is not there, bounded,
// one retry said by name, the front handed back to the page that had it, so each other leg runs with the page in front it had)
const FS = frontState();
async function newPage() {
  const r = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' });
  const t = await r.json();
  const ws = new WebSocket(t.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((res) => ws.on('open', res));
  let seq = 0; const pend = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable');
  const evaljs = async (expr) => {
    const r2 = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r2.result?.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r2.result.exceptionDetails).slice(0, 900));
    if (r2.error) throw new Error('cdp error: ' + JSON.stringify(r2.error).slice(0, 400));
    if (!r2.result || !r2.result.result || !('value' in r2.result.result)) throw new Error('no value from page: ' + JSON.stringify(r2).slice(0, 600));
    return r2.result.result.value;
  };
  const load = async () => {
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    for (let i = 0; i < 160; i++) { try { if (await evaljs('!!(window.app && window.app.wm && window.app.sidebar)')) return true; } catch {} await sleep(250); }
    return false;
  };
  const bring = bringTab(CDP_PORT, t.id);   // the browser's own door: close() below drops only the socket, the tab stays
  becameFront(FS, t.id, bring);   // /json/new put this tab in front
  return { key: t.id, bring, cdp, evaljs, load, close: () => { try { ws.close(); } catch {} } };
}

for (let i = 0; i < 120; i++) { try { await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json(); break; } catch { await sleep(250); } }
const p1 = await newPage();
ok(verdictOf(await p1.load()), 'page 1 loaded the app');

// ── ① the panel lists the fake adapter's conversations, with chips ──
// R4 verify r4 (the r3 note): the panel is read only once EVERY expected row is there — the three fake
// adapters' two rooms each (fake.js worldFor: <kind>-ops + <kind>-announce) — never "any row": under load
// the first snapshot held the poll adapter's two rows before the push/scan discovery landed, and ④(a)
// compared the second client to that snapshot. A miss names the rows still missing.
const EXPECTED_ROWS = ['fake-poll', 'fake-push', 'fake-scan'].flatMap((k) => [`${k}/${k}-ops`, `${k}/${k}-announce`]);
const OPEN_PANEL = `(async () => {
  const sb = window.app.sidebar;
  if (!sb._railEl) return { ok: false, why: 'no rail' };
  sb._railGo('channels');
  const expected = ${JSON.stringify(EXPECTED_ROWS)};
  for (let i = 0; i < 160; i++) {
    const rows = [...document.querySelectorAll('.rail-panel-channels .chan-row')];
    const have = new Set(rows.map((r) => r.dataset.conv));
    if (rows.length && expected.every((k) => have.has(k))) return {
      ok: true,
      rows: rows.map((r) => ({
        conv: r.dataset.conv,
        title: r.querySelector('.chan-row-title').textContent,
        chip: r.querySelector('.chan-chip') ? r.querySelector('.chan-chip').textContent : null,
        paused: /paused/.test(r.querySelector('.chan-chip') ? r.querySelector('.chan-chip').textContent : ''),
        unread: r.querySelector('.chan-unread') ? r.querySelector('.chan-unread').textContent : null,
      })),
      sections: [...document.querySelectorAll('.rail-panel-channels .chan-sec-head b')].map((b) => b.textContent),
    };
    await new Promise((r) => setTimeout(r, 250));
  }
  const have = [...document.querySelectorAll('.rail-panel-channels .chan-row')].map((r) => r.dataset.conv);
  return { ok: false, why: 'rows missing after 40 s', missing: expected.filter((k) => !have.includes(k)), have, html: document.querySelector('.rail-panel-channels')?.textContent?.slice(0, 200) };
})()`;
const panel = await p1.evaljs(OPEN_PANEL);
ok(verdictOf(panel.ok), 'the Channels rail panel renders', JSON.stringify(panel));
ok(panel.sections.length === 5 && verdictOf(['fake-poll', 'fake-push', 'fake-scan', 'Webhook', 'Agents'].every((s) => panel.sections.includes(s))), 'the three fake adapters, the built-in Webhook adapter (seeded where the server mounts its door) AND the built-in Agents adapter (P3, seeded whenever the wiring names live sessions) are sections', JSON.stringify(panel.sections));
ok(panel.rows.length >= 6, `EXIT ①: fake-adapter conversations APPEAR IN THE PANEL (${panel.rows.length} rows)`, JSON.stringify(panel.rows.slice(0, 2)));
// EVERY ROW IS FETCHED (2026-09-26, the aggregated IM) — so every row claims
// its cadence with ONE freshness pill, and no row says "not tracked".
ok(verdictOf(panel.rows.every((r) => r.chip && r.chip.length > 0)), 'every discovered row carries its freshness pill — every conversation is fetched on its own cadence', JSON.stringify(panel.rows.map((r) => [r.conv, r.chip])));
{
  const wire = await (await fetch(`http://127.0.0.1:${PORT}/api/channels`)).json();
  const states = (wire.conversations || []).filter((c) => c.adapterId !== 'agents').map((c) => c.freshness && c.freshness.state);
  ok(states.length >= 6 && gateOf(states.every((x) => x && x !== 'off')) && verdictOf((wire.conversations || []).every((c) => !('tracked' in c))), 'the WIRE carries every row\'s cadence claim (none `off`) and no tracked flag', JSON.stringify(states));
}

// ── ② the conversation opens as a WINDOW ──
const OPEN_WIN = (adapter, conv) => `(async () => {
  const w = window.app.openChannel('${adapter}', '${conv}');
  for (let i = 0; i < 80; i++) {
    const el = w.content.querySelector('.chanwin-bar b');
    if (el && el.textContent) return {
      id: w.id, type: w.type, title: el.textContent,
      wmTitle: w.title, titleSpan: w.titleSpan ? w.titleSpan.textContent : null,
      spec: w._openSpec,
      composer: w.content.querySelectorAll('[data-channel-send]').length,
      readonly: w.content.querySelector('.chanwin-readonly') ? w.content.querySelector('.chanwin-readonly').textContent : null,
      msgs: w.content.querySelectorAll('.chanmsg').length,
      empty: w.content.querySelector('.chanwin-empty') ? w.content.querySelector('.chanwin-empty').textContent : null,
    };
    await new Promise((r) => setTimeout(r, 250));
  }
  return { fail: 'window never rendered' };
})()`;
const win1 = await p1.evaljs(OPEN_WIN('fake-poll', 'fake-poll-ops'));
ok(win1.type === 'channel' && gateOf(win1.spec) && win1.spec.action === 'openChannel', 'EXIT ②: it opens as a registered `channel` window carrying its openSpec', JSON.stringify(win1));
// THE TITLE BAR NAMES THE CONVERSATION (r3): `winInfo.setTitle?.(…)` was a
// permanent no-op (the literal has no such member), so every channel window
// read "Channel" and two open conversations were indistinguishable.
ok(win1.wmTitle === win1.title && win1.titleSpan === win1.title && win1.title !== 'Channel',
  `the window's title bar and taskbar entry carry the conversation's title ("${win1.title}"), not the generic "Channel"`, JSON.stringify({ wm: win1.wmTitle, span: win1.titleSpan, bar: win1.title }));
const again = await p1.evaljs(`(() => { const a = window.app.openChannel('fake-poll','fake-poll-ops'); const b = window.app.openChannel('fake-poll','fake-poll-ops'); return { same: a.id === b.id, n: [...window.app.wm.windows.values()].filter((w) => w.type === 'channel').length }; })()`);
ok(gateOf(again.same) && again.n === 1, 'opening the SAME conversation twice focuses the one window (singleton per CONVERSATION, not per kind)', JSON.stringify(again));

// ── ⑥ the read-only conversation renders NO send control AT ALL ──
const ro = await p1.evaljs(OPEN_WIN('fake-poll', 'fake-poll-announce'));
ok(ro.composer === 0, 'EXIT ⑥: a READ-ONLY conversation renders NO send control at all', JSON.stringify(ro));
ok(gateOf(ro.readonly) && verdictOf(/read-only/i.test(ro.readonly)), '…and it SAYS why, with the adapter\'s own reason (an absent control with no explanation is the silent failure this forbids)', ro.readonly);

// POSITIVE CONTROL: the sendable one DOES draw a composer — an assertion that
// nothing is drawn proves nothing unless something is drawn elsewhere.
const send = await p1.evaljs(`(async () => {
  const w = [...window.app.wm.windows.values()].find((x) => x._openSpec && x._openSpec.convId === 'fake-poll-ops');
  // Wait for BOTH halves: the composer appears as soon as convCaps resolves,
  // while the page arrives after the window's own re-read of the broadcast.
  for (let i = 0; i < 60; i++) {
    if (w.content.querySelectorAll('[data-channel-send]').length && w.content.querySelectorAll('.chanmsg').length) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  return { composer: w.content.querySelectorAll('[data-channel-send]').length, msgs: w.content.querySelectorAll('.chanmsg').length, note: w.content.querySelector('.chanwin-note')?.textContent || null, noteWhy: w.content.querySelector('.chanwin-note-info')?.title || null };
})()`);
ok(send.composer === 1, 'POSITIVE CONTROL: the SENDABLE conversation does draw one (the read-only zero is a decision, not an empty window)', JSON.stringify(send));
ok(send.msgs > 0, 'the conversation renders its ingested messages (no track step)', JSON.stringify(send));
// §25 (2026-09-27, the owner: the footer was "a long sentence"): ONE short line, the policy sentence behind its ⓘ
ok(send.note === 'Sent at once, as you' && verdictOf(/outbox/i.test(send.noteWhy || '')), 'the composer SAYS what a Send does here in ONE short line — "Sent at once, as you" — and its ⓘ says the rest: the outbox holds only agent drafts (g3, §22.2 ①) — never a control that silently does nothing', JSON.stringify([send.note, send.noteWhy]));
// a poll-lane row says how long its evidence may be — its OWN cadence
const tracked1 = await p1.evaljs(OPEN_PANEL);
const opsRow = tracked1.ok && tracked1.rows.find((r) => r.conv === 'fake-poll/fake-poll-ops');
ok(gateOf(opsRow) && verdictOf(/^within /.test(opsRow.chip)), 'a poll-lane row says how long its evidence may be ("within …", never a bare "Updated N min ago")', JSON.stringify(opsRow));

// ── ⑤ two simultaneous passes each advance their own cursor (real routes) ──
{
  const before = ixFamily(path.join(wt, 'data/channels'));
  // two simultaneous REFRESHES (2026-09-26: the owner's "Refresh now"; there is no track step)
  await Promise.all([
    fetch(`http://127.0.0.1:${PORT}/api/channels/fake-push/fake-push-ops/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }),
    fetch(`http://127.0.0.1:${PORT}/api/channels/fake-scan/fake-scan-ops/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }),
  ]);
  // item 8 (store-writer follow-up): the cursors are read once index.json HOLDS them — a bounded poll on the fact this
  // leg asserts. The route answers when the pass is done in memory; its plain index.update reaches the disk at the
  // writer's pace, which the 2.5 s sleep only outran by timing.
  const w5 = await onDisk(() => readIndex().conversations, (c) => c['fake-push/fake-push-ops'].anchor && c['fake-scan/fake-scan-ops'].anchor, INDEX_BOUND_MS);
  const ix = w5.v && !w5.v.unreadable ? w5.v : {};
  ok(verdictOf(w5.ok),
    'EXIT ⑤: two simultaneous passes each advanced their OWN cursor, through the REAL store',
    JSON.stringify({ push: ix['fake-push/fake-push-ops']?.anchor, scan: ix['fake-scan/fake-scan-ops']?.anchor, before: Object.keys(before.conversations).length, ms: w5.ms, ...(w5.v && w5.v.unreadable ? { unreadable: w5.v.unreadable } : {}) }) + late(w5, 'both cursors'));
  ok(gateOf(ix['fake-poll/fake-poll-ops']?.anchor) && verdictOf(ix['fake-poll/fake-poll-announce']?.anchor), '…and the earlier pass\'s cursors are still there (nothing clobbered anything)');
  const logs = fs.readdirSync(path.join(wt, 'data/channels/msgs'));
  ok(logs.length === 3, 'each adapter owns its own message-log directory', logs.join(','));
  // THE SCAN LANE'S CHIP AND ITS LOG AGREE (r3): the pass PRODUCED
  // `scan.hostFacts`, the resolver chose a source from them, records were
  // ingested THROUGH that source, and the chip says "scanned … ago". Before:
  // 11 records ingested under `host-facts-stale` and a chip reading "not
  // scanning" — the honesty contract publishing the opposite of what happened.
  const scanRow = await p1.evaljs(`fetch('/api/channels').then(r=>r.json()).then(d=>JSON.stringify(d.conversations.find(c=>c.id==='fake-scan-ops')))`).then(JSON.parse);
  const adapters = JSON.parse(fs.readFileSync(path.join(wt, 'data/channels/adapters.json'), 'utf-8')).adapters;
  const scanRec = adapters.find((a) => a.id === 'fake-scan');
  ok(gateOf(scanRec.scan) && gateOf(scanRec.scan.hostFacts) && verdictOf(scanRec.scan.hostFacts.platform), 'the scan pass PRODUCED `scan.hostFacts` on the adapter row (the field had no producer before)', JSON.stringify(scanRec.scan));
  ok(scanRow.lane.via === 'scan' && scanRow.lane.source !== null && scanRow.freshness.state === 'aged',
    `the scan row's lane has a SOURCE (${scanRow.lane.source}) and its chip says "scanned … ago" — the same answer the ingest was gated on`, JSON.stringify({ lane: scanRow.lane, freshness: scanRow.freshness }));
}

// ── ④ two clients, one list ──
const p2 = await newPage();
ok(verdictOf(await p2.load()), 'page 2 loaded the app');
const p2rows = await p2.evaljs(OPEN_PANEL);
const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
ok(gateOf(p2rows.ok) && gateOf(sameSet(p2rows.rows.map((r) => r.conv), panel.rows.map((r) => r.conv))) && verdictOf(p2rows.rows.every((r) => r.chip)), 'EXIT ④(a): the second client sees the SAME rows (the same conversation set, waited for by name) with their chips', JSON.stringify({ p2: p2rows.rows.map((r) => [r.conv, r.chip]), p1: panel.rows.map((r) => r.conv), why: p2rows.why, missing: p2rows.missing }));
// Now PAUSE a conversation from page 1 and watch page 2 repaint off the broadcast — never a poll.
await p1.evaljs(`fetch('/api/channels/fake-poll/fake-poll-ops/refresh', { method:'PUT', headers:{'Content-Type':'application/json'}, body:'{"every":"paused"}' }).then(r=>r.json())`);
const synced = await p2.evaljs(`(async () => {
  for (let i = 0; i < 40; i++) {
    const row = [...document.querySelectorAll('.rail-panel-channels .chan-row')].find((r) => r.dataset.conv === 'fake-poll/fake-poll-ops');
    if (row && /paused/.test(row.querySelector('.chan-chip') ? row.querySelector('.chan-chip').textContent : '')) return { ok: true, after: i * 250 };
    await new Promise((r) => setTimeout(r, 250));
  }
  return { ok: false };
})()`);
ok(verdictOf(synced.ok), `EXIT ④(b): a change on ONE client repaints the OTHER from the broadcast (${synced.after}ms), with no refresh`, JSON.stringify(synced));

// ── ⑩ P3: PROPOSE → INLINE CARD → APPROVE → SENT → POINTER RETRACTED (design §9) ──
// The user drafts from the composer. fake-poll has no conversation policy
// and no adapter default, so the policy reads `review` (decision 9) and the
// proposal lands in awaiting-approval. The card renders INLINE in the
// conversation window on client 1 AND in the Outbox window on client 2 from
// ONE store; the identity row WARNS (fake-poll declares
// identityMarking:'unknown' — as loud as `marked`, §9.5); ONE "For you"
// pointer is filed with its id persisted on the index row; Approve on the
// inline card sends through the fake adapter; client 2 repaints off
// `channel-outbox-updated`; the engine retracts the pointer; the audit log
// holds propose → approve → ATTEMPT → OUTCOME with draftedBy / approvedBy /
// sentAs / identityMarking on every line. Then the other decision: reject
// with a reason, and the pointer goes with it.
const readTodos = async () => (await (await fetch(`http://127.0.0.1:${PORT}/api/user-todos`)).json()).todos || { open: [], resolved: [] };
const readRow = () => ixFamily(path.join(wt, 'data/channels')).conversations['fake-poll/fake-poll-ops'];
// item 8 (store-writer follow-up): the index reaches the disk at the store writer's pace (500 ms after its first unwritten
// change, at this size); wait for the write, bounded — `{ok, row, ms}`, and a miss names its bound (late())
const waitRow = async (pred) => { const w = await onDisk(readRow, (r) => !!r && !r.unreadable && pred(r), INDEX_BOUND_MS); return { ...w, row: w.v && !w.v.unreadable ? w.v : null }; };
// A USER-DRAFTED PROPOSAL through the /propose route (g3, design §22.2 ①: the
// composer on a conversation that offers send-as-user now SENDS the owner's
// own words directly — ⑩b below — so a proposal the owner wants reviewed is
// the route's; the card still arrives through `channel-outbox-updated`).
const PROPOSE = (text) => `(async () => {
  const w = [...window.app.wm.windows.values()].find((x) => x._openSpec && x._openSpec.convId === 'fake-poll-ops');
  const r = await fetch('/api/channels/fake-poll/fake-poll-ops/propose', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: ${JSON.stringify(text)} }) }).then((x) => x.json());
  if (!r || r.error) return { fail: 'propose refused', r };
  for (let i = 0; i < 80; i++) {
    const card = w.content.querySelector('.chanwin-outbox .chan-prop-awaiting-approval');
    if (card) return {
      id: card.dataset.proposal, cls: card.className,
      identity: card.querySelector('.chan-prop-identity')?.textContent || null,
      warn: card.querySelector('.chan-prop-idwarn')?.textContent || null,
      policy: card.querySelector('.chan-prop-policy')?.textContent || null,
      text: card.querySelector('.chan-prop-text')?.textContent || null,
      approve: !!card.querySelector('button[data-approve]'),
      buttons: card.querySelectorAll('.chan-prop-actions > button').length,
    };
    await new Promise((r) => setTimeout(r, 250));
  }
  return { fail: 'no awaiting card', html: w.content.querySelector('.chanwin-outbox')?.textContent?.slice(0, 200) || null };
})()`;
{
  const propose = await p1.evaljs(PROPOSE('Hello from the e2e user'));
  ok(!propose.fail, 'EXIT P3 ①: a user-drafted PROPOSAL lands in awaiting-approval (fake-poll reads `review`) and its card appears INLINE in the open window', JSON.stringify(propose));
  ok(propose.text === 'Hello from the e2e user', 'the inline card carries the drafted text (textContent, never innerHTML)', JSON.stringify(propose));
  ok(!!propose.identity && verdictOf(/Will send as/.test(propose.identity)), 'the card carries the IDENTITY ROW ("Will send as …")', String(propose.identity));
  ok(!!propose.warn, "fake-poll declares identityMarking:'unknown' ⇒ the card WARNS (unverified is as loud as marked — §9.5)", String(propose.identity));
  ok(!!propose.policy && verdictOf(/approval/i.test(propose.policy)), "the card says WHY it waits (the policy's reasons in words)", String(propose.policy));
  ok(gateOf(propose.approve) && propose.buttons === 3, 'an awaiting card offers Approve / Edit… / Reject…', JSON.stringify(propose));
  const pid = propose.id;

  // the pointer: ONE For-you item per conversation, its id on the index row
  const todos = await readTodos();
  const ptr = (todos.open || []).filter((t) => t.sessionKey === 'channels' && /awaiting approval/.test(t.text));
  ok(ptr.length === 1, 'EXIT P3 ②: exactly ONE open "For you" pointer is filed for the conversation (count-free text)', JSON.stringify((todos.open || []).map((t) => [t.sessionKey, t.text])));
  const w1 = await waitRow((r) => !!r.pendingTodoId);
  const ix1 = w1.row || {};
  ok(gateOf(w1.ok) && ptr.length === 1 && ix1.pendingTodoId === ptr[0].id, "the pointer's id is PERSISTED on the conversation row (`pendingTodoId`) — the retraction link", JSON.stringify({ row: ix1.pendingTodoId, item: ptr[0] && ptr[0].id }) + late(w1, "the pointer's id"));

  // the second client: panel button + row badge + the Outbox window, same proposal, same store
  const p2ob = await p2.evaljs(`(async () => {
    const w = window.app.openChannelOutbox();
    // B-f467: the Outbox lists one ROW per proposal; these legs act on its full card — open each row as it appears
    window.__obRows = window.__obRows || setInterval(() => { for (const r of document.querySelectorAll('.chan-outbox-list .chan-orow[aria-expanded="false"]')) r.click(); }, 100);
    for (let i = 0; i < 80; i++) {
      const card = w.content.querySelector('.chan-outbox-list .chan-prop');
      const btn = document.querySelector('.rail-panel-channels [data-outbox-button]');
      const row = document.querySelector('.rail-panel-channels .chan-row[data-conv="fake-poll/fake-poll-ops"] .chan-awaiting');
      if (card && btn && row) return { id: card.dataset.proposal, cls: card.className, type: w.type, btn: btn.textContent, rowBadge: row.textContent, where: card.querySelector('.chan-prop-where')?.textContent || null };
      await new Promise((r) => setTimeout(r, 250));
    }
    return { fail: 'no outbox card / button / row badge on client 2', btn: document.querySelector('.rail-panel-channels [data-outbox-button]')?.textContent || null };
  })()`);
  ok(!p2ob.fail && p2ob.id === pid && p2ob.type === 'channel-outbox', "EXIT P3 ③: the OTHER client's Outbox window shows the SAME proposal (one store, two places)", JSON.stringify(p2ob));
  ok(!p2ob.fail && gateOf(/1/.test(p2ob.btn)) && verdictOf(/1/.test(p2ob.rowBadge)), "its panel button and the row badge carry the awaiting count (the pointer's degrade surface)", JSON.stringify({ btn: p2ob.btn, row: p2ob.rowBadge }));
  ok(!!p2ob.where && verdictOf(/Ops room/.test(p2ob.where)), 'the Outbox card names its conversation (the inline one does not need to)', String(p2ob.where));

  // approve on the INLINE card (client 1) → sent; client 2 repaints off the broadcast
  const approved = await p1.evaljs(`(async () => {
    const w = [...window.app.wm.windows.values()].find((x) => x._openSpec && x._openSpec.convId === 'fake-poll-ops');
    const b = w.content.querySelector('.chanwin-outbox .chan-prop[data-proposal="${pid}"] button[data-approve]');
    if (!b) return { fail: 'no approve button' };
    b.click();
    for (let i = 0; i < 80; i++) {
      const card = w.content.querySelector('.chanwin-outbox .chan-prop[data-proposal="${pid}"]');
      if (card && /chan-prop-sent/.test(card.className)) return { cls: card.className, approve: !!card.querySelector('button[data-approve]') };
      await new Promise((r) => setTimeout(r, 250));
    }
    return { fail: 'never sent', cls: w.content.querySelector('.chanwin-outbox .chan-prop[data-proposal="${pid}"]')?.className || null };
  })()`);
  ok(!approved.fail && !approved.approve, 'EXIT P3 ④: Approve on the inline card SENDS (the fake adapter) and the card repaints as sent with no decision buttons', JSON.stringify(approved));
  const p2sent = await p2.evaljs(`(async () => {
    for (let i = 0; i < 80; i++) {
      const card = document.querySelector('.chan-outbox-list .chan-prop[data-proposal="${pid}"]');
      if (card && /chan-prop-sent/.test(card.className)) return { ok: true, after: i * 250 };
      await new Promise((r) => setTimeout(r, 250));
    }
    return { ok: false };
  })()`);
  ok(verdictOf(p2sent.ok), `the other client's Outbox window repainted to sent off \`channel-outbox-updated\` (${p2sent.after}ms), no refresh`, JSON.stringify(p2sent));

  // the pointer is RETRACTED by the engine; the row's link is cleared
  const todos2 = await readTodos();
  const ptrGone = !(todos2.open || []).some((t) => ptr[0] && t.id === ptr[0].id);
  const ptrDone = (todos2.resolved || []).find((t) => ptr[0] && t.id === ptr[0].id);
  const w2 = await waitRow((r) => !r.pendingTodoId);
  const ix2 = w2.row || {};
  ok(gateOf(w2.ok) && gateOf(ptrGone) && !!ptrDone && ptrDone.resolvedBy === 'system' && !ix2.pendingTodoId, 'EXIT P3 ⑤: the pointer is RETRACTED (by the engine, as `system`) when the last proposal leaves awaiting-approval, and the row forgets its id', JSON.stringify({ gone: ptrGone, done: ptrDone && [ptrDone.status, ptrDone.resolvedBy], row: ix2.pendingTodoId }) + late(w2, "the row's cleared link"));

  // the audit log: attempt BEFORE outcome, the identity fields on every line
  const audit = fs.readFileSync(path.join(wt, 'data/channels/audit.ndjson'), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((a) => a.kind === 'outbox' && a.proposalId === pid);
  const ops = audit.map((a) => a.op);
  ok(ops.indexOf('propose') >= 0 && ops.indexOf('approve') > ops.indexOf('propose') && ops.indexOf('attempt') > ops.indexOf('approve') && ops.indexOf('outcome') > ops.indexOf('attempt'), 'EXIT P3 ⑥: the audit log holds propose → approve → ATTEMPT → OUTCOME in that order', ops.join(' → '));
  const outcome = audit.find((a) => a.op === 'outcome');
  ok(!!outcome && gateOf(outcome.draftedBy) && outcome.draftedBy.kind === 'user' && outcome.approvedBy === 'user' && outcome.sentAs === 'user' && outcome.identityMarking === 'unknown', 'every line carries draftedBy / approvedBy / sentAs / identityMarking', JSON.stringify(outcome));

  // REJECT with a reason — the other decision — and the pointer goes with it
  const second = await p1.evaljs(PROPOSE('Second draft, to be rejected'));
  ok(!second.fail && second.id !== pid, 'a second proposal lands in awaiting-approval (a new id)', JSON.stringify(second));
  const ptrB = (await readTodos()).open.filter((t) => t.sessionKey === 'channels' && /awaiting approval/.test(t.text));
  ok(ptrB.length === 1 && gateOf(ptr[0]) && ptrB[0].id === ptr[0].id, 'the pointer is RE-FILED as the SAME item (dedupe by text = the idempotence we want), not a second one', JSON.stringify({ before: ptr[0] && ptr[0].id, now: ptrB.map((t) => t.id) }));
  // item 8 (store-writer follow-up): THE RE-FILE'S LINK IS ON DISK BEFORE THE REJECT. The first retraction (EXIT P3 ⑤) left
  // the row with no id on disk, and the retraction below is read as «no id» — which that older version already holds: the
  // poll could pass seeing neither the re-file nor its clear. With the re-file's id read on disk first, «no id» below can
  // only be the retraction's own version (or a later one).
  const wB = await waitRow((r) => !!ptrB[0] && r.pendingTodoId === ptrB[0].id);
  ok(verdictOf(wB.ok), "the RE-FILED pointer's id is persisted on the row again — on disk before the reject (the version its retraction must replace)", JSON.stringify({ row: wB.row && wB.row.pendingTodoId, item: ptrB[0] && ptrB[0].id }) + late(wB, 'the re-filed id'));
  const rejected = await p1.evaljs(`(async () => {
    const w = [...window.app.wm.windows.values()].find((x) => x._openSpec && x._openSpec.convId === 'fake-poll-ops');
    const card = w.content.querySelector('.chanwin-outbox .chan-prop[data-proposal="${second.id}"]');
    card.querySelector('button[data-reject]').click();   // Reject… (a4: reject · edit · approve, by data attribute never by position)
    const box = card.querySelector('.chan-prop-rejectbox');
    if (!box) return { fail: 'no reject box' };
    box.querySelector('textarea').value = 'wrong tone for that room';   // (B-c507: the reason box is a text area)
    box.querySelector('button').click();
    for (let i = 0; i < 80; i++) {
      const c2 = w.content.querySelector('.chanwin-outbox .chan-prop[data-proposal="${second.id}"]');
      if (c2 && /chan-prop-rejected/.test(c2.className)) return { cls: c2.className, reason: c2.querySelector('.chan-prop-reason')?.textContent || null, approve: !!c2.querySelector('button[data-approve]') };
      await new Promise((r) => setTimeout(r, 250));
    }
    return { fail: 'never rejected' };
  })()`);
  ok(!rejected.fail && gateOf(/wrong tone/.test(rejected.reason || '')) && !rejected.approve, 'Reject with a reason repaints the card as rejected, carrying the reason verbatim', JSON.stringify(rejected));
  const todos3 = await readTodos();
  const wC = await waitRow((r) => !r.pendingTodoId);   // item 8 (store-writer follow-up): after wB, only the retraction's own version holds this
  const rowC = wC.row || {};
  ok(gateOf(wB.ok) && gateOf(wC.ok) && !(todos3.open || []).some((t) => ptrB[0] && t.id === ptrB[0].id) && !rowC.pendingTodoId, 'the pointer is retracted again after the rejection (no awaiting proposal remains)', JSON.stringify({ open: (todos3.open || []).map((t) => t.text), row: rowC.pendingTodoId, refiledOnDisk: wB.ok }) + late(wC, "the rejection's cleared link"));
  const auditB = fs.readFileSync(path.join(wt, 'data/channels/audit.ndjson'), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((a) => a.kind === 'outbox' && a.proposalId === second.id).map((a) => a.op);
  ok(gateOf(auditB.includes('reject')) && !auditB.includes('attempt'), 'a rejected proposal has a reject line and NO attempt line (nothing was sent)', auditB.join(' → '));
  // ⑩c lane channel-enter-ime (inc-mv7mdv6b-emxq, 2026-10-14 — the owner's rejection left mid-word: the ring's
  // `KEY Enter [composing]` in input.chan-opt-input, the server's receipt a second later): THE INPUT METHOD'S ENTER NEVER
  // SENDS THE REASON. CDP's own IME path on the real reject box (test-chat-enter-ime-chrome's order): words typed, a
  // composition, the IME's Enter keydown (keyCode 229), the commit (insertText) ⇒ nothing posted — the card still awaits,
  // no reject line in the audit, the committed word stays in the box; then a plain Enter ⇒ rejected ONCE, the whole reason
  // verbatim. VS_PNG_DIR=<dir> keeps reject-box-ime.png (the box holding the committed word, nothing sent).
  const imeProp = await p1.evaljs(PROPOSE('Third draft, rejected through an input method'));
  ok(!imeProp.fail && imeProp.id !== second.id, '⑩c a third proposal awaits approval (the reject box\'s input-method leg)', JSON.stringify(imeProp));
  const CARD = `[...window.app.wm.windows.values()].find((x) => x._openSpec && x._openSpec.convId === 'fake-poll-ops').content.querySelector('.chanwin-outbox .chan-prop[data-proposal="${imeProp.id}"]')`;
  const boxOpen = await p1.evaljs(`(() => {
    const card = ${CARD};
    card.querySelector('button[data-reject]').click();
    const inp = card.querySelector('.chan-prop-rejectbox textarea.chan-opt-input');
    if (!inp) return { fail: 'no reject box' };
    window.__rjKeys = [];
    inp.addEventListener('keydown', (e) => window.__rjKeys.push({ key: e.key, composing: e.isComposing, code: e.keyCode }), true);
    inp.focus();
    return { focused: document.activeElement === inp };
  })()`);
  ok(boxOpen.focused === true, '⑩c Reject… opens the reason box with the caret in it', JSON.stringify(boxOpen));
  const rejectLines = () => fs.readFileSync(path.join(wt, 'data/channels/audit.ndjson'), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((a) => a.kind === 'outbox' && a.proposalId === imeProp.id && a.op === 'reject').length;
  await p1.cdp('Input.insertText', { text: 'wrong ' });
  await p1.cdp('Input.imeSetComposition', { text: '时间', selectionStart: 2, selectionEnd: 2 });
  await p1.cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 229 });
  await p1.cdp('Input.insertText', { text: '时间' });   // the commit (compositionend)
  await p1.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 229 });
  await sleep(1500);   // the incident's receipt came a second after its Enter
  const held = await p1.evaljs(`(() => { const card = ${CARD}; const inp = card && card.querySelector('.chan-prop-rejectbox textarea.chan-opt-input'); return { cls: card && card.className, value: inp ? inp.value : null, keys: window.__rjKeys }; })()`);
  const imeKey = (held.keys || []).find((k) => k.key === 'Enter');
  ok(!!imeKey && (imeKey.composing === true || imeKey.code === 229), '⑩c the IME\'s Enter reached the reject box AS the input method\'s (isComposing / keyCode 229 — the ring\'s [composing])', JSON.stringify(held.keys));
  ok(gateOf(/chan-prop-awaiting-approval/.test(held.cls || '')) && rejectLines() === 0, '⑩c … and posted NOTHING: the card still awaits approval, no reject line in the audit (inc-mv7mdv6b-emxq rejected here)', JSON.stringify({ cls: held.cls, rejects: rejectLines() }));
  ok(held.value === 'wrong 时间', '⑩c … the committed word stays in the box after the words before it', JSON.stringify(held.value));
  if (process.env.VS_PNG_DIR) {   // the Ops window raised, the card in view, the caret back in the box (the plain Enter below types there)
    const r = await p1.evaljs(`(() => { const w = [...window.app.wm.windows.values()].find((x) => x._openSpec && x._openSpec.convId === 'fake-poll-ops'); window.app.wm.focusWindow(w.id); const card = ${CARD}; card.scrollIntoView({ block: 'center' }); card.querySelector('.chan-prop-rejectbox textarea.chan-opt-input')?.focus(); const b = card.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; })()`);
    await sleep(300);
    const shot = await frontShot(FS, p1.key, p1.bring, () => p1.cdp('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, r.x - 8), y: Math.max(0, r.y - 8), width: r.w + 16, height: r.h + 16, scale: 1 } }), { name: 'the picture reject-box-ime.png' });
    if (shot.result && shot.result.data) { fs.mkdirSync(process.env.VS_PNG_DIR, { recursive: true }); fs.writeFileSync(path.join(process.env.VS_PNG_DIR, 'reject-box-ime.png'), Buffer.from(shot.result.data, 'base64')); }
  }
  await p1.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await p1.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  const imeSent = await p1.evaljs(`(async () => { for (let i = 0; i < 80; i++) { const c = ${CARD}; if (c && /chan-prop-rejected/.test(c.className)) return { cls: c.className, reason: c.querySelector('.chan-prop-reason')?.textContent || null }; await new Promise((r) => setTimeout(r, 250)); } return { fail: 'never rejected' }; })()`);
  await sleep(500);
  ok(!imeSent.fail && rejectLines() === 1 && verdictOf((imeSent.reason || '').includes('wrong 时间')), '⑩c a plain Enter after it rejects ONCE, the whole reason verbatim', JSON.stringify({ ...imeSent, rejects: rejectLines() }));
  // client 2's Outbox window is closed again so the restart leg below restores only the channel windows it measures
  await p2.evaljs(`(() => { for (const w of [...window.app.wm.windows.values()].filter((x) => x.type === 'channel-outbox')) window.app.wm.closeWindow(w.id); return true; })()`);
}

// ── ⑩b g3 (design §22.2 ①): THE OWNER'S OWN MESSAGE GOES OUT DIRECTLY — the
//    composer's Send on a conversation offering send-as-user: sent at once, as
//    the user, NO approval card, the audit holding propose → attempt → outcome
//    with no approve line (the policy never saw it); the review channel's own
//    guard (a link) does not hold it ──
{
  const direct = await p1.evaljs(`(async () => {
    const w = [...window.app.wm.windows.values()].find((x) => x._openSpec && x._openSpec.convId === 'fake-poll-ops');
    const ta = w.content.querySelector('.chanwin-composer textarea');
    const b = w.content.querySelector('[data-channel-direct]');
    if (!ta || !b) return { fail: 'no direct composer', propose: !!w.content.querySelector('[data-channel-propose]') };
    const cardsBefore = w.content.querySelectorAll('.chanwin-outbox .chan-prop-awaiting-approval').length;
    ta.value = 'My own words, see https://example.com/doc';
    b.click();
    for (let i = 0; i < 40; i++) { if (!ta.value) break; await new Promise((r) => setTimeout(r, 150)); }
    await new Promise((r) => setTimeout(r, 600));
    return { cleared: ta.value === '', label: b.textContent, cardsBefore, cardsAfter: w.content.querySelectorAll('.chanwin-outbox .chan-prop-awaiting-approval').length, toast: [...document.querySelectorAll('.global-toast')].map((t) => t.textContent).pop() || null };
  })()`);
  ok(!direct.fail && gateOf(direct.cleared) && gateOf(/Send/.test(direct.label)) && direct.cardsAfter === direct.cardsBefore && verdictOf(/^Sent/.test(direct.toast || '')), 'g3: the composer SENDS the owner\'s own words at once — no approval card appears, the toast says Sent (a link does not hold it)', JSON.stringify(direct));
  const ob = await (await fetch(`http://127.0.0.1:${PORT}/api/channels/outbox?conv=fake-poll/fake-poll-ops`)).json();
  const mine = (ob.proposals || []).find((p) => p.text === 'My own words, see https://example.com/doc');
  ok(gateOf(mine) && mine.state === 'sent' && mine.sendAs === 'user' && gateOf(mine.draftedBy) && mine.draftedBy.kind === 'user' && mine.approvedBy === 'policy', 'the record is SENT as the user, drafted by the user', JSON.stringify(mine && { state: mine.state, sendAs: mine.sendAs, draftedBy: mine.draftedBy, approvedBy: mine.approvedBy }));
  const opsD = fs.readFileSync(path.join(wt, 'data/channels/audit.ndjson'), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((a) => a.kind === 'outbox' && mine && a.proposalId === mine.id).map((a) => a.op);
  ok(JSON.stringify(opsD) === '["propose","attempt","outcome"]', 'its audit is propose → attempt → outcome — no approve line (the policy and its guards never judged the owner\'s own words)', opsD.join(' → '));
}

// ── ⑪ P4: A LOST ANSWER IS UNKNOWN, AND A PERSON SETTLES IT (design §9.4 / §9.5) ──
// The fake adapter is steered by markers in the text: `[[fake:lost]]` = the
// request left and the answer never came, `[[fake:landed]]` = the platform
// holds the message when asked. Approve ⇒ the card repaints as `unknown`
// (never failed, never re-sent) with the "never retried" sentence, ONE
// For-you item asks the user to look, the audit OUTCOME line says lost; the
// card's Check outcome button (drawn only because fake-poll declares an
// idempotency mechanism) asks the adapter with the SAME key ⇒ sent, the item
// is retracted by the engine, reconcile-attempt → reconcile-outcome are
// audited, and the audit holds exactly ONE attempt line. Then the sender
// honesty switch (decision 17 as overruled): the panel row reads OFF
// (instance default); turning the channel's switch on is audited and
// repaints; a USER's own draft still carries no sender-line note.
const WIN = `[...window.app.wm.windows.values()].find((x) => x._openSpec && x._openSpec.convId === 'fake-poll-ops')`;
const readAudit = (id) => fs.readFileSync(path.join(wt, 'data/channels/audit.ndjson'), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((a) => a.proposalId === id);
const readView = async (id) => ((await (await fetch(`http://127.0.0.1:${PORT}/api/channels/outbox?conv=fake-poll/fake-poll-ops`)).json()).proposals || []).find((p) => p.id === id) || null;
{
  const LOST_TEXT = 'Lost on the wire [[fake:lost]] [[fake:landed]]';
  const third = await p1.evaljs(PROPOSE(LOST_TEXT));
  ok(!third.fail, 'a third proposal (whose answer the fake adapter will LOSE) lands in awaiting-approval', JSON.stringify(third));
  const pid3 = third.id;
  const unknown = await p1.evaljs(`(async () => {
    const w = ${WIN};
    const b = w.content.querySelector('.chanwin-outbox .chan-prop[data-proposal="${pid3}"] button[data-approve]');
    if (!b) return { fail: 'no approve button' };
    b.click();
    for (let i = 0; i < 80; i++) {
      const card = w.content.querySelector('.chanwin-outbox .chan-prop[data-proposal="${pid3}"]');
      if (card && /chan-prop-unknown/.test(card.className)) return { cls: card.className, reasons: [...card.querySelectorAll('.chan-prop-reason')].map((x) => x.textContent), reconcile: !!card.querySelector('button[data-reconcile]'), approve: !!card.querySelector('button[data-approve]'), honesty: !!card.querySelector('.chan-prop-honesty') };
      await new Promise((r) => setTimeout(r, 250));
    }
    return { fail: 'never unknown', cls: w.content.querySelector('.chanwin-outbox .chan-prop[data-proposal="${pid3}"]')?.className || null };
  })()`);
  ok(!unknown.fail && !unknown.approve, 'EXIT P4 ①: a send whose answer was LOST repaints the card as UNKNOWN — not failed, no decision buttons', JSON.stringify(unknown));
  ok(!unknown.fail && gateOf(unknown.reasons.some((r) => /answer was lost/.test(r))) && verdictOf(unknown.reasons.some((r) => /never retried automatically/i.test(r))), "the card carries the adapter's reason verbatim and the sentence that it is never retried", JSON.stringify(unknown.reasons));
  ok(!unknown.fail && gateOf(unknown.reconcile) && !unknown.honesty, 'the card offers Check outcome (fake-poll declares an idempotency mechanism) and no sender-line note (the switch is off)', JSON.stringify(unknown));
  const todosU = await readTodos();
  const unk = (todosU.open || []).filter((t) => /UNKNOWN outcome/.test(t.text));
  ok(unk.length === 1, 'EXIT P4 ②: exactly ONE For-you item asks the user to look at the platform', JSON.stringify((todosU.open || []).map((t) => t.text)));
  const oc = readAudit(pid3).find((a) => a.op === 'outcome');
  ok(!!oc && oc.lost === true && oc.state === 'unknown', 'the audit OUTCOME line says LOST (state unknown)', JSON.stringify(oc));
  const v1 = await readView(pid3);
  ok(!!v1 && v1.state === 'unknown' && v1.canReconcile === true && gateOf(Number.isFinite(v1.attemptAt)) && gateOf(v1.wire) && v1.wire.text === LOST_TEXT && v1.wire.honestyLine === false, 'the API view: unknown, canReconcile, the attempt instant and the WIRE text stamped (what the check compares against)', JSON.stringify(v1 && { state: v1.state, canReconcile: v1.canReconcile, attemptAt: v1.attemptAt, wire: v1.wire }));

  // Check outcome from the card ⇒ sent
  const settled = await p1.evaljs(`(async () => {
    const w = ${WIN};
    const b = w.content.querySelector('.chanwin-outbox .chan-prop[data-proposal="${pid3}"] button[data-reconcile]');
    if (!b) return { fail: 'no reconcile button' };
    b.click();
    for (let i = 0; i < 80; i++) {
      const card = w.content.querySelector('.chanwin-outbox .chan-prop[data-proposal="${pid3}"]');
      if (card && /chan-prop-sent/.test(card.className)) return { cls: card.className, line: card.querySelector('.chan-prop-reconcile')?.textContent || null, reconcile: !!card.querySelector('button[data-reconcile]') };
      await new Promise((r) => setTimeout(r, 250));
    }
    return { fail: 'never sent', cls: w.content.querySelector('.chanwin-outbox .chan-prop[data-proposal="${pid3}"]')?.className || null };
  })()`);
  ok(!settled.fail && !settled.reconcile, 'EXIT P4 ③: Check outcome from the card settles it to SENT and the button is gone', JSON.stringify(settled));
  ok(!settled.fail && gateOf(/Checked 1/.test(settled.line || '')) && verdictOf(/landed/.test(settled.line || '')), 'the card says "Checked 1× — last answer: it landed"', String(settled.line));
  const todosV = await readTodos();
  const unkDone = (todosV.resolved || []).find((t) => unk[0] && t.id === unk[0].id);
  ok(!(todosV.open || []).some((t) => unk[0] && t.id === unk[0].id) && !!unkDone && unkDone.resolvedBy === 'system', 'the unknown-outcome item is RETRACTED by the engine (as `system`)', JSON.stringify({ done: unkDone && [unkDone.status, unkDone.resolvedBy] }));
  const ops3 = readAudit(pid3).filter((a) => a.kind === 'outbox').map((a) => a.op);
  ok(JSON.stringify(ops3) === JSON.stringify(['propose', 'approve', 'attempt', 'outcome', 'reconcile-attempt', 'reconcile-outcome']), 'the audit holds propose → approve → attempt → outcome(lost) → reconcile-attempt → reconcile-outcome, and exactly ONE attempt line (nothing was re-sent)', ops3.join(' → '));
  const rco = readAudit(pid3).find((a) => a.op === 'reconcile-outcome');
  ok(!!rco && rco.answer === 'landed' && rco.sentAs === 'user' && rco.state === 'sent', 'the reconcile-outcome line says LANDED with the identity fields', JSON.stringify(rco));
  const v2 = await readView(pid3);
  ok(!!v2 && v2.state === 'sent' && gateOf(v2.result) && v2.result.reconciled === true && !!v2.result.vendorMessageId && gateOf(v2.receipt) && v2.receipt.reconciled === true && gateOf(v2.reconcile) && v2.reconcile.n === 1 && v2.reconcile.lastAnswer === 'landed', 'the proposal records the vendor id, the receipt says it was established by reconcile, one check counted', JSON.stringify(v2 && { result: v2.result, receipt: v2.receipt, reconcile: v2.reconcile }));

  // THE SENDER HONESTY SWITCH (§9.5): OFF by default, per channel, never on a user's own draft.
  // a4 (docs/design-communication-panel-ui.md §4.2): the switch is a CHECKABLE ROW of the
  // section's ⋯ menu (the `channel-adapter` contribution menu), read and clicked THROUGH the
  // menu — the section spreads no verbs above its rows any more.
  const SW_MENU = `(() => {
    for (const m of document.querySelectorAll('.context-menu')) m.remove();
    const row = document.querySelector('.rail-panel-channels .chan-row[data-conv="fake-poll/fake-poll-ops"]');
    let sec = row && row.parentElement;
    while (sec && !sec.classList.contains('chan-sec')) sec = sec.parentElement;
    const more = sec && sec.querySelector(':scope > .chan-sec-head .chan-sec-more');
    if (!more) return null;
    more.click();
    const chk = document.querySelector('.context-menu .chan-menu-check[data-honesty-line]');
    return chk ? { chk, item: chk.closest('.context-menu-item'), menu: chk.closest('.context-menu') } : null;
  })()`;
  const SW_READ = `(() => { const m = ${SW_MENU}; if (!m) return null; const out = { state: m.chk.dataset.honestyLine, label: m.item.textContent.trim() }; m.menu.remove(); return out; })()`;
  const SW_CLICK = (which) => `(() => { const m = ${SW_MENU}; if (!m) return false; const target = ${which === 'switch' ? 'm.item' : "[...m.menu.querySelectorAll('.context-menu-item')].find((x) => x !== m.item && /instance default/i.test(x.textContent))"}; if (!target) { m.menu.remove(); return false; } target.click(); for (const x of document.querySelectorAll('.context-menu')) x.remove(); return true; })()`;
  const sw0 = (await p1.evaljs(SW_READ)) || { fail: 'no switch' };
  ok(!sw0.fail && sw0.state === 'off' && verdictOf(/instance default/.test(sw0.label)), "EXIT P4 ④: the section menu's Sender line row reads OFF (instance default) — decision 17 as overruled", JSON.stringify(sw0));
  const sw1 = await p1.evaljs(`(async () => {
    if (!${SW_CLICK('switch')}) return { fail: 'no switch' };
    for (let i = 0; i < 80; i++) {
      const c = ${SW_READ};
      if (c && c.state === 'on') return { state: c.state, label: c.label, after: i * 250 };
      await new Promise((r) => setTimeout(r, 250));
    }
    const c = ${SW_READ}; return { fail: 'never on', state: c && c.state };
  })()`);
  ok(!sw1.fail && sw1.state === 'on' && !/instance default/.test(sw1.label), "turning the channel's switch ON repaints the row off `channels-updated` (a per-channel choice, no longer the instance default)", JSON.stringify(sw1));
  const auditSw = fs.readFileSync(path.join(wt, 'data/channels/audit.ndjson'), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((a) => a.kind === 'policy' && a.op === 'sender-honesty-line');
  ok(verdictOf(auditSw.some((a) => a.adapterId === 'fake-poll' && a.value === true)), 'the switch change is audited', JSON.stringify(auditSw));
  const fourth = await p1.evaljs(PROPOSE('My own words, no line'));
  const fourthCard = fourth.fail ? null : await p1.evaljs(`(() => { const w = ${WIN}; const card = w.content.querySelector('.chanwin-outbox .chan-prop[data-proposal="${fourth.id}"]'); return card ? { honesty: !!card.querySelector('.chan-prop-honesty'), text: card.querySelector('.chan-prop-text')?.textContent || null } : { fail: 'no card' }; })()`);
  ok(!fourth.fail && gateOf(fourthCard) && !fourthCard.fail && fourthCard.honesty === false && fourthCard.text === 'My own words, no line', "a USER's own draft carries NO sender-line note even with the channel's switch on (nothing to disclose)", JSON.stringify(fourthCard));
  const v4 = fourth.fail ? null : await readView(fourth.id);
  ok(!!v4 && v4.honestyLine === null, 'the API view agrees: honestyLine null for a user draft', JSON.stringify(v4 && v4.honestyLine));
  // back to the instance default, and the pending draft rejected so the restart leg measures what ⑩ left
  const sw2 = await p1.evaljs(`(async () => {
    if (!${SW_CLICK('default')}) return { fail: 'no Use instance default row' };
    for (let i = 0; i < 80; i++) {
      const c = ${SW_READ};
      if (c && c.state === 'off' && /instance default/.test(c.label)) return { state: c.state, label: c.label };
      await new Promise((r) => setTimeout(r, 250));
    }
    const c = ${SW_READ}; return { fail: 'never back', state: c && c.state, label: c && c.label };
  })()`);
  ok(!sw2.fail && sw2.state === 'off', '"Use instance default" puts the channel back to following the (OFF) instance setting', JSON.stringify(sw2));
  if (!fourth.fail) {
    const rj = await (await fetch(`http://127.0.0.1:${PORT}/api/channels/outbox/${encodeURIComponent(fourth.id)}/reject`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ reason: 'e2e cleanup' }) })).json();
    ok(rj.ok === true, 'cleanup: the pending user draft is rejected through the route', JSON.stringify(rj));
  }
}

// ── ③ survive a restart ──
{
  // The layout autosave is ANTI-ECHO gated: it only broadcasts state the USER
  // caused (`_userDirty`, expiring after 60s of no input). Everything above
  // opened windows programmatically, so a real pointerdown is what makes this
  // leg measure the restore rather than an autosave that never ran.
  await p1.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: 700, y: 20, button: 'left', clickCount: 1 });
  await p1.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 700, y: 20, button: 'left', clickCount: 1 });
  await p1.evaljs('window.app.layoutManager.scheduleAutoSave(), 1');
  // item 8 (store-writer follow-up): THE KILL WAITS FOR WHAT THE REBOOT READS, ON DISK. A SIGKILL has no exit flush: what
  // survives is what reached the disk — the layout the boot restores holding this window (the client's 2 s autosave, then
  // the server's 500 ms write) and index.json holding the ④ refresh override (the store writer's paced write). Each by a
  // bounded poll, never the 3.5 s that let the pace beat the kill: the leg measures the RESTART, not the pace.
  const g3 = await onDisk(() => ({ convs: bootChannelConvs(), every: ((indexRow('fake-poll/fake-poll-ops') || {}).refresh || {}).every }), (v) => Array.isArray(v.convs) && v.convs.includes('fake-poll-ops') && v.every === 'paused', KILL_GATE_MS);
  ok(gateOf(Array.isArray(g3.v.convs)) && verdictOf(g3.v.convs.includes('fake-poll-ops')), 'the channel window is in the saved layout (its openSpec, not its contents)', JSON.stringify(g3.v.convs) + late(g3, 'the layout the boot restores'));
  ok(g3.v.every === 'paused', '…and the ④ refresh override is in index.json — on disk BEFORE the kill (a SIGKILL writes nothing more)', JSON.stringify(g3.v.every === undefined ? null : g3.v.every) + late(g3, 'the override'));
  srv.kill('SIGKILL');
  await sleep(1200);
  srv = bootServer();
  ok(verdictOf(await waitServer()), 'the server rebooted');
  ok(verdictOf(await p1.load()), 'page 1 reloaded');
  const back = await p1.evaljs(`(async () => {
    // Wait for the TRACKED conversation's window to have finished its own
    // fetch — a window that has drawn its context bar has not necessarily
    // drawn its page yet, and asserting on the earlier instant measures the
    // race rather than the restore.
    for (let i = 0; i < 120; i++) {
      const ws = [...window.app.wm.windows.values()].filter((w) => w.type === 'channel');
      const ops = ws.find((w) => w._openSpec && w._openSpec.convId === 'fake-poll-ops');
      if (ops && ops.content.querySelectorAll('.chanmsg').length) {
        return { n: ws.length, convs: ws.map((w) => w._openSpec && w._openSpec.convId), msgs: ws.map((w) => w.content.querySelectorAll('.chanmsg').length), opsMsgs: ops.content.querySelectorAll('.chanmsg').length };
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    const ws = [...window.app.wm.windows.values()].filter((w) => w.type === 'channel');
    return { n: ws.length, convs: ws.map((w) => w._openSpec && w._openSpec.convId), msgs: ws.map((w) => w.content.querySelectorAll('.chanmsg').length), opsMsgs: 0 };
  })()`);
  ok(back.n >= 1 && verdictOf(back.convs.includes('fake-poll-ops')), 'EXIT ③: the conversation window came back from its openSpec after a SIGKILL + reboot', JSON.stringify(back));
  ok(back.opsMsgs > 0, '…and it re-read its messages from the store that survived with it', JSON.stringify(back));
  const state = await p1.evaljs(`fetch('/api/channels').then(r=>r.json()).then(d=>({paused:d.conversations.filter(c=>c.refresh && c.refresh.every==='paused').map(c=>c.id).sort(), unreadTotal:d.unreadTotal}))`);
  ok(JSON.stringify(state.paused) === JSON.stringify(['fake-poll-ops']),
    '…and the refresh override survived too (the index is atomic + flushed on exit)', JSON.stringify(state));
  const ob = await (await fetch(`http://127.0.0.1:${PORT}/api/channels/outbox`)).json();
  ok(gateOf(Array.isArray(ob.proposals)) && gateOf(ob.proposals.some((p) => p.state === 'sent')) && verdictOf(ob.proposals.some((p) => p.state === 'rejected')),
    'EXIT P3 ⑦: the outbox (a sent and a rejected proposal) survived the SIGKILL + reboot — outbox.json is written atomically', JSON.stringify((ob.proposals || []).map((p) => [p.id, p.state])));
  ok(verdictOf((ob.proposals || []).some((p) => p.state === 'sent' && p.reconcile && p.reconcile.n === 1 && p.reconcile.lastAnswer === 'landed' && p.result && p.result.reconciled === true && Number.isFinite(p.attemptAt) && p.wire && p.wire.text)),
    'EXIT P4 ⑤: the reconciled proposal survived the reboot with its attempt instant, wire text and reconcile record on disk', JSON.stringify((ob.proposals || []).map((p) => [p.id, p.state, p.reconcile && p.reconcile.n])));
}

// ── ⑦ AN OPEN WINDOW IS NOT A TRAFFIC GENERATOR (r2) ──────────────────────
// The broadcast-driven render() used to POST /read, markRead() broadcast
// unconditionally, the broadcast re-rendered, and the cycle ran at ~490
// requests a second for ever with ONE window open and the user touching
// nothing — rewriting `readAt` ~500 times a second, i.e. destroying the very
// mark it was setting. Each cycle cost a full digest() (a deep clone of the
// whole index), a serialized index.update() and a broadcast to EVERY client,
// so N clients with the window open was quadratic.
//
// Counted with OUR OWN counters: the browser's resource-timing buffer
// saturates, and a saturated buffer reads as "0 requests".
{
  await p1.evaljs(`(() => {
    window.__cnt = { bc: 0, read: 0, byUrl: {} };
    const of = window.fetch;
    window.fetch = function (u) {
      const s = String(typeof u === 'string' ? u : (u && u.url) || '').split('?')[0];
      if (s.includes('/api/channels')) window.__cnt.byUrl[s] = (window.__cnt.byUrl[s] || 0) + 1;
      if (s.endsWith('/read')) window.__cnt.read++;
      return of.apply(this, arguments);
    };
    window.app.ws.onGlobal((m) => { if (m && m.type === 'channels-updated') window.__cnt.bc++; });
    return true;
  })()`);
  // The window for fake-poll-ops is already open from ②/⑥ above.
  const open = await p1.evaljs(`[...window.app.wm.windows.values()].filter(w => w.type === 'channel').length`);
  ok(open >= 1, 'at least one channel window is open for this measurement (a zero here would make the count below vacuous)', String(open));
  await p1.evaljs('window.__cnt = { bc: 0, read: 0, byUrl: {} }');
  await sleep(6000);
  const idle = await p1.evaljs('JSON.stringify(window.__cnt)');
  const c = JSON.parse(idle);
  ok(c.read < 5, `an OPEN window idle for six seconds issues almost no /read POSTs (${c.read}) — marking read is a USER action, not a repaint side effect`, idle);
  ok(c.bc < 20, `…and the engine is not broadcasting on its own account either (${c.bc})`, idle);
  const unread = await p1.evaljs(`fetch('/api/channels').then(r=>r.json()).then(d=>(d.conversations.find(x=>x.id==='fake-poll-ops')||{}).unread)`);
  ok(unread === 0, 'and the mark the window DID set on open is still standing — the loop used to rewrite it hundreds of times a second', String(unread));
}

// ── ⑧ A CLOSED WINDOW IS CLOSED (r2) ──────────────────────────────────────
// `ws.onGlobal()` returned undefined, so `off?.()` in both teardowns was a
// silent no-op: a CLOSED channel window kept re-rendering, kept fetching and
// kept POSTing /read over the user's mark, holding its whole detached DOM
// subtree alive with it.
//
// TWO LAYERS, and the measurement says which is which: reverting `onGlobal`
// ALONE reddens the contract pin below (the teardowns name `offGlobal`, so
// the count still holds); reverting the two teardowns ALONE is ALL PASS. The
// load-bearing fix is the RETURN VALUE; the named-const teardown is a belt
// that does not depend on it. Reverting BOTH is the pre-fix state and
// reproduces the leak (26 → 30 handlers, and a closed window still fetching).
{
  ok(await p1.evaljs(`typeof window.app.ws.offGlobal`) === 'function', 'the ws manager offers offGlobal');
  ok(await p1.evaljs(`typeof window.app.ws.onGlobal(function probe(){})`) === 'function',
    'onGlobal RETURNS its own unsubscribe — `off?.()` on undefined is how this class comes back');
  await p1.evaljs(`(() => { const h = window.app.ws.globalHandlers; const i = h.findIndex(f => f.name === 'probe'); if (i >= 0) h.splice(i, 1); return true; })()`);

  await p1.evaljs(`(() => { for (const w of [...window.app.wm.windows.values()].filter(x => x.type === 'channel')) window.app.wm.closeWindow(w.id); return true; })()`);
  await sleep(600);
  const pre = await p1.evaljs('window.app.ws.globalHandlers.length');
  await p1.evaljs(`(() => {
    window.app.openChannel('fake-poll','fake-poll-ops');
    window.app.openChannel('fake-poll','fake-poll-announce');
    window.app.openChannel('fake-push','fake-push-ops');
    return true;
  })()`);
  await sleep(2500);
  await p1.evaljs(`(() => { for (const w of [...window.app.wm.windows.values()].filter(x => x.type === 'channel')) window.app.wm.closeWindow(w.id); return true; })()`);
  await sleep(600);
  const post = await p1.evaljs('window.app.ws.globalHandlers.length');
  const still = await p1.evaljs(`[...window.app.wm.windows.values()].filter(w => w.type === 'channel').length`);
  ok(still === 0, 'the three windows really are closed', String(still));
  ok(post === pre, `opening AND closing three channel windows leaves the handler list where it started (${pre} → ${post})`);

  // …and the closed windows issue NOTHING when the engine broadcasts.
  await p1.evaljs('window.__cnt = { bc: 0, read: 0, byUrl: {} }');
  await fetch(`http://127.0.0.1:${PORT}/api/channels/fake-poll/fake-poll-ops/read`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"at":0}' });
  // item 8 (store-writer follow-up): these 3 s are the WINDOW the counters below watch — a closed window's traffic is an
  // absence, and an absence needs a span — no longer the wait for the disk: the mark is read below by a bounded poll
  await sleep(3000);
  const after = JSON.parse(await p1.evaljs('JSON.stringify(window.__cnt)'));
  const conv = after.byUrl['/api/channels/fake-poll/fake-poll-ops'] || 0;
  ok(conv === 0 && after.read === 0,
    'a CLOSED window fetches NOTHING and POSTs NOTHING when the engine broadcasts', JSON.stringify(after));
  // item 8 (store-writer follow-up): the mark on disk, by a bounded poll on its own value — 0 is this act's (the window's
  // mark on open was its newest message's instant), and a ghost's /read would write a later instant over it, never 0
  const wR = await onDisk(() => (indexRow('fake-poll/fake-poll-ops') || {}).readAt, (v) => v === 0, INDEX_BOUND_MS);
  ok(verdictOf(wR.ok), 'and the read mark we set to 0 is still 0 — no ghost window overwrote it', String(wR.v) + late(wR, 'the mark 0'));
}

// ── ⑨ THE FRESHNESS CHIP IS IN THE DEVICE'S LANGUAGE (r2) ─────────────────
// The claim leaves the server as STRUCTURE and the sentence is composed in
// the browser, because the digest is broadcast to every client at once while
// the language is per DEVICE. Before that split these nine strings shipped
// English-only to a zh/ja UI — and the build's i18n scan could not see them,
// because they left the server as data rather than as a `t()` literal.
{
  // 2026-09-26: the identity warning rides the conversation's FULL view (the digest row is slim)
  const wire = await p1.evaljs(`fetch('/api/channels').then(r=>r.json()).then(async (d) => { const c = d.conversations[0]; const full = c ? await fetch('/api/channels/' + encodeURIComponent(c.adapterId) + '/' + encodeURIComponent(c.id)).then((r) => r.json()) : null; return JSON.stringify({fresh:c&&c.freshness, warn:full&&(full.identityWarning || (full.conversation && full.conversation.identityWarning))}); })`);
  const w = JSON.parse(wire);
  ok(gateOf(w.fresh) && gateOf(w.fresh.state) && !('text' in w.fresh), 'the WIRE carries {kind,state,seconds} and no sentence', wire);
  ok(gateOf(w.warn) && !('text' in w.warn), '…and the identity warning carries {level,marking,verbatim} only', wire);
  const zh = await p1.evaljs(`(async () => {
    localStorage.setItem('vibespace.lang', 'zh');
    return true;
  })()`);
  ok(zh === true, 'the device language is switched for the next load');
  ok(verdictOf(await p1.load()), 'page 1 reloaded in zh');
  const chips = await p1.evaljs(`(async () => {
    const sb = window.app.sidebar;
    sb._railGo('channels');
    for (let i = 0; i < 80; i++) {
      const rows = [...document.querySelectorAll('.rail-panel-channels .chan-row')];
      if (rows.length) return rows.map((r) => r.querySelector('.chan-chip') ? r.querySelector('.chan-chip').textContent : null);
      await new Promise((r) => setTimeout(r, 250));
    }
    return null;
  })()`);
  ok(gateOf(Array.isArray(chips)) && gateOf(chips.length) && verdictOf(chips.every(Boolean)), 'every row still carries a chip in zh', JSON.stringify(chips));
  ok(verdictOf(chips.some((x) => /[一-鿿]/.test(x))),
    'THE CHIP IS TRANSLATED — the honesty contract of this whole feature now speaks the reader\'s language', JSON.stringify(chips));
  await p1.evaljs(`localStorage.removeItem('vibespace.lang'), 1`);
}

// ── ⑫ THE a4 DESIGN INVARIANTS (docs/design-communication-panel-ui.md §4; owner
//    "界面很乱，没有层次") — measured on the rendered chrome, not on class names ──
// (a) rows sit on ONE grid: every freshness pill's right edge and every line-2
//     badge's right edge align within 1px across the panel; (b) nothing scrolls
//     sideways at 375px — the panel, a conversation window and the Outbox; (c)
//     every glyph on these surfaces is an SVG (no text symbol, no emoji);
//     (d) one chip colour per meaning — the five card states resolve to distinct
//     colours, `unknown` is not `failed`'s red, and a freshness AGE is the
//     neutral pill while `live` alone is green.
{
  await p1.evaljs(`(() => { const sb = window.app.sidebar; if (!sb.isOpen) sb.toggle(true); if (sb._activeTab !== 'channels') sb._railGo('channels'); return 1; })()`);
  await sleep(500);
  const grid = await p1.evaljs(`(async () => {
    for (let i = 0; i < 80; i++) { if (document.querySelectorAll('.rail-panel-channels .chan-row').length >= 4) break; await new Promise((r) => setTimeout(r, 250)); }
    // lane channels-fold-default: a section with nothing that needs the person starts folded — open them to measure their rows
    for (const h of document.querySelectorAll('.rail-panel-channels .chan-sec.chan-collapsed > .chan-sec-head')) h.click();
    const rows = [...document.querySelectorAll('.rail-panel-channels .chan-row')];
    const trackedRows = rows.length;   // 2026-09-26: every row is fetched, every row claims its cadence
    const R = (el) => el.getBoundingClientRect();
    const visible = (el) => el && R(el).width > 0;
    // int214 (call B): the pill is on line 2 — it ends where its row's needs-you badges begin, or at line 2's right edge
    const pills = rows.map((r) => { const c = r.querySelector('.chan-row-sub .chan-chip'), s = r.querySelector('.chan-row-sub'); if (!visible(c)) return null; const b = [...s.querySelectorAll('.chan-unread, .chan-awaiting, .chan-row-needs')].filter(visible)[0]; const gap = parseFloat(getComputedStyle(s).columnGap) || 0; return Math.round((b ? R(b).left - gap : R(s).right) - R(c).right); }).filter((x) => x !== null);
    // the VISIBLE needs-you badge of each row (the narrow-rail container query swaps the pair for one pill)
    const badges = rows.map((r) => [...r.querySelectorAll('.chan-row-sub .chan-unread, .chan-row-sub .chan-awaiting, .chan-row-sub .chan-row-needs')].filter(visible).pop()).filter(Boolean).map((e) => Math.round(R(e).right));
    const titles = rows.map((r) => Math.round(R(r.querySelector('.chan-row-title')).left));
    const lineOne = rows.map((r) => { const l = r.querySelector('.chan-row-line'); return [true, [...l.querySelectorAll('.chan-chip, .chan-unread, .chan-awaiting')].length, r.querySelectorAll('.chan-row-sub .chan-chip').length]; });
    const spread = (xs) => xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
    const panel = document.querySelector('.rail-panel-channels');
    const geo = { panel: panel && [Math.round(R(panel).left), Math.round(R(panel).width), panel.scrollWidth, panel.clientWidth], list: (() => { const l = window.app.sidebar.listEl; return l && [Math.round(R(l).left), Math.round(R(l).width), l.scrollLeft, l.scrollWidth, l.clientWidth]; })(), wide: [...panel.querySelectorAll('*')].filter((e) => R(e).right > R(panel).right + 1).slice(0, 6).map((e) => e.className + ':' + Math.round(R(e).width)) };
    return { rows: rows.length, trackedRows, pills, badges, titles, lineOne, pillSpread: spread(pills), badgeSpread: spread(badges), titleSpread: spread(titles), geo };
  })()`);
  ok(grid.rows >= 4 && grid.pills.length === grid.rows && verdictOf(grid.pills.every((x) => Math.abs(x) <= 1)), `(a) every row's freshness pill ends where its line-2 badges begin, or at the line's right edge (±1px over ${grid.rows} rows)`, JSON.stringify(grid));
  ok(grid.badgeSpread <= 1 && grid.titleSpread <= 1, `(a) the line-2 badges share a right edge and the titles a left edge (spreads ${grid.badgeSpread} / ${grid.titleSpread})`, JSON.stringify(grid));
  ok(verdictOf(grid.lineOne.every(([, n, n2]) => n === 0 && n2 === 1)), '(a) line 1 = the name and the time (no pill, no badge); line 2 carries exactly ONE pill on every row — the freshness claim — beside the unread / awaiting badges (int214, call B)', JSON.stringify(grid.lineOne));
  // the badge PAIR is the default; the ONE-pill collapse belongs to the narrow rail only. The rows
  // are inline-size containers themselves, so an unnamed @container query used to resolve against
  // the 166px row and collapse the pair at the 260px default (round 3) — pinned at both widths.
  const KINDS = `(() => { const R = (el) => el.getBoundingClientRect(); const vis = (el) => !!el && R(el).width > 0; const rows = [...document.querySelectorAll('.rail-panel-channels .chan-row')]; return { width: R(document.querySelector('.rail-panel-channels')).width, unread: rows.filter((r) => vis(r.querySelector('.chan-unread'))).length, needs: rows.filter((r) => vis(r.querySelector('.chan-row-needs'))).length, chips: rows.filter((r) => vis(r.querySelector('.chan-row-sub .chan-chip'))).length, label: vis(document.querySelector('.rail-panel-channels .chan-outbox-label')), count: vis(document.querySelector('.rail-panel-channels .chan-sec-count')), name: vis(document.querySelector('.rail-panel-channels .chan-sec:not(.chan-connect) .chan-sec-name')), headTitle: (document.querySelector('.rail-panel-channels .chan-sec:not(.chan-connect) .chan-sec-head') || {}).title || '' }; })()`;
  const k260 = await p1.evaljs(KINDS);
  ok(k260.unread > 0 && k260.needs === 0 && gateOf(k260.count) && gateOf(k260.name) && k260.chips > 0, `(a) at the default rail (${Math.round(k260.width)}px of panel) the unread count and the awaiting pill are SEPARATE badges, the section name, count and the freshness pills show`, JSON.stringify(k260));
  await p1.evaljs(`(() => { const sb = window.app.sidebar; sb._resizer._setSize(200); sb._applySidebarLayoutWidth(200); return 1; })()`);
  await sleep(400);
  const k200 = await p1.evaljs(KINDS);
  ok(k200.width < k260.width && k200.needs > 0 && k200.unread === 0 && !k200.label, `(a) at the 200px rail (${Math.round(k200.width)}px of panel) the pair collapses to ONE needs-you pill and the Outbox label hides`, JSON.stringify(k200));
  // verifier r4: a "5…" freshness claim is worse than none, and a three-letter name stub says nothing —
  // under the narrow container the pill hides (its sentence rides the title's tooltip), the head keeps
  // the kind glyph + dot + COUNT and drops the name (the label rides the head's tooltip)
  ok(k200.chips === 0 && !k200.name && gateOf(k200.count) && k200.headTitle.length > 0, `(a) at the 200px rail the freshness pills and the section names hide, the section count stays and the head carries its label as a tooltip ("${k200.headTitle}")`, JSON.stringify(k200));
  await p1.evaljs(`(() => { const sb = window.app.sidebar; sb._resizer._setSize(260); sb._applySidebarLayoutWidth(260); return 1; })()`);
  await sleep(400);

  // (c) SVG-only glyphs, measured as text: no leaf text node on these surfaces is a bare symbol
  await p1.evaljs(`(() => { window.app.openChannel('fake-poll', 'fake-poll-ops'); window.app.openChannelOutbox(); return 1; })()`);
  await sleep(1500);
  const glyphs = await p1.evaljs(`(() => {
    const roots = [document.querySelector('.rail-panel-channels'), ...[...window.app.wm.windows.values()].filter((w) => w.type === 'channel' || w.type === 'channel-outbox').map((w) => w.content)].filter(Boolean);
    const SYM = /^[\\u2190-\\u21FF\\u2500-\\u27BF\\u2B00-\\u2BFF\\u3000-\\u303F\\uFE0F\\u{1F000}-\\u{1FAFF}·•▸▾⋯✕✎⚠✓✗]+$/u;
    // the .197 integration (lane channel-threads): a REACTION's face is the vendor's emoji as CONTENT (reaction-picker.js
    // faceOf — like a message's own text), never product chrome; only the chip's face is excused, by its exact place
    // (.rx-chip:not(.rx-add) > .rx-glyph), and the excused faces are counted so the excuse is seen to be narrow
    const bad = []; let ic = 0, icSvg = 0, rxFaces = 0;
    for (const root of roots) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let n; while ((n = walker.nextNode())) { const s = n.nodeValue.trim(); if (!s || !SYM.test(s)) continue; if (n.parentElement.matches('.rx-chip:not(.rx-add) > .rx-glyph')) { rxFaces++; continue; } bad.push(s + ' @ ' + (n.parentElement.className || n.parentElement.tagName)); }
      for (const el of root.querySelectorAll('.chan-ic')) { ic++; if (el.querySelector('svg')) icSvg++; }
    }
    // lane reaction-hover: the reaction strip has no "+" any more — adding is the message's hover action bar, whose every
    // button is an SVG with no text (its name in title + aria-label)
    const rxAddAll = roots.reduce((k, r) => k + r.querySelectorAll('.rx-chip.rx-add').length, 0);
    const barAll = roots.reduce((k, r) => k + r.querySelectorAll('.chanmsg-bar .chanmsg-bar-btn').length, 0);
    const barSvg = roots.reduce((k, r) => k + [...r.querySelectorAll('.chanmsg-bar .chanmsg-bar-btn')].filter((b) => b.querySelector('svg') && !b.textContent.trim() && b.getAttribute('aria-label') && b.title).length, 0);
    return { roots: roots.length, bad, ic, icSvg, rxFaces, rxAddAll, barAll, barSvg };
  })()`);
  ok(glyphs.roots >= 3 && glyphs.bad.length === 0, '(c) no text-symbol glyph on the panel, a conversation window or the Outbox — every glyph is an SVG (§17); a reaction chip\'s emoji is the reaction itself (content), never chrome', JSON.stringify(glyphs));
  ok(glyphs.rxAddAll === 0 && glyphs.barAll > 0 && glyphs.barSvg === glyphs.barAll, `(c) …no "+" chip in any strip, and every button of the messages' hover action bars is an SVG with no text, named (${glyphs.barSvg}/${glyphs.barAll}; ${glyphs.rxFaces} reaction face(s) read as content)`, JSON.stringify(glyphs));
  ok(glyphs.ic > 0 && glyphs.ic === glyphs.icSvg, `(c) every icon slot holds an <svg> (${glyphs.icSvg}/${glyphs.ic})`, JSON.stringify(glyphs));

  // (d) one colour per meaning, read off the REAL stylesheet: the five state pills are
  //     rendered as probes inside the Outbox list (the e2e store holds only some states),
  //     the rendered cards are checked against the same answers, then the probes go
  const colours = await p1.evaljs(`(() => {
    const ob = [...window.app.wm.windows.values()].find((w) => w.type === 'channel-outbox');
    const all = ob.content.querySelector('.chan-seg [data-view="all"]'); if (all) all.click();
    const c = (el) => el && getComputedStyle(el).color;
    const list = ob.content.querySelector('.chan-outbox-list');
    const st = {};
    for (const k of ['awaiting-approval', 'sent', 'failed', 'unknown', 'rejected']) { const p = document.createElement('span'); p.className = 'chan-prop-state chan-prop-state-' + k; p.textContent = k; list.appendChild(p); st[k] = c(p); p.remove(); }
    const rendered = {}; for (const el of ob.content.querySelectorAll('.chan-prop-state')) { const k = [...el.classList].find((x) => x.startsWith('chan-prop-state-')).slice('chan-prop-state-'.length); rendered[k] = c(el); }
    st.renderedAgree = Object.entries(rendered).every(([k, v]) => !(k in st) || st[k] === v);
    const panel = document.querySelector('.rail-panel-channels');
    const chips = [...panel.querySelectorAll('.chan-row-sub .chan-chip')].map((el) => ({ live: el.classList.contains('chan-chip-live'), off: el.classList.contains('chan-chip-off'), color: c(el) }));
    return { states: st, chips };
  })()`);
  const stc = colours.states;
  const distinct = new Set(['awaiting-approval', 'sent', 'failed', 'unknown', 'rejected'].map((k) => stc[k]).filter(Boolean)).size;
  ok(gateOf(stc['awaiting-approval']) && gateOf(stc.sent) && gateOf(stc.failed) && gateOf(stc.unknown) && gateOf(stc.rejected) && distinct === 5 && stc.renderedAgree === true, '(d) the five card states render in FIVE distinct colours (one colour per meaning), and the rendered cards agree', JSON.stringify(stc));
  ok(stc.unknown !== stc.failed && stc.rejected !== stc.failed, "(d) `unknown` (not a failure, §9.4) and `rejected` never wear `failed`'s red", JSON.stringify(stc));
  const ages = colours.chips.filter((x) => !x.live && !x.off).map((x) => x.color), lives = colours.chips.filter((x) => x.live).map((x) => x.color);
  ok(new Set(ages).size <= 1 && (!lives.length || (new Set(lives).size === 1 && !ages.includes(lives[0]))), '(d) every freshness AGE is the one neutral pill; `live` alone is a different (green) colour', JSON.stringify(colours.chips));

  // (b) 375px: nothing scrolls sideways on the three surfaces
  await p1.cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 1, mobile: false });
  await sleep(600);
  const narrow = await p1.evaljs(`(() => {
    const out = {};
    const probe = (name, el) => { if (!el) { out[name] = null; return; } out[name] = { sw: el.scrollWidth, cw: el.clientWidth, over: el.scrollWidth > el.clientWidth + 1 }; };
    probe('panel', document.querySelector('.rail-panel-channels'));
    for (const w of window.app.wm.windows.values()) if (w.type === 'channel') probe('window', w.content.querySelector('.chanwin')); else if (w.type === 'channel-outbox') probe('outbox', w.content.querySelector('.chanwin'));
    const wide = [];
    for (const w of window.app.wm.windows.values()) if (w.type === 'channel' || w.type === 'channel-outbox') for (const el of w.content.querySelectorAll('.chan-prop, .chanwin-bar, .chanwin-foot, .chan-prop-actions')) { const r = el.getBoundingClientRect(); if (r.right > innerWidth + 1) wide.push(el.className + ' right=' + Math.round(r.right)); }
    return { ...out, wide, vw: innerWidth };
  })()`);
  ok(narrow.vw === 375 && gateOf(narrow.panel) && !narrow.panel.over && gateOf(narrow.window) && !narrow.window.over && gateOf(narrow.outbox) && !narrow.outbox.over, '(b) at 375px the panel, a conversation window and the Outbox have NO sideways overflow', JSON.stringify(narrow));
  ok(narrow.wide.length === 0, '(b) no card, bar, foot or action row reaches past the 375px viewport', JSON.stringify(narrow.wide));
  await p1.cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(400);
  await p1.evaljs(`(() => { for (const w of [...window.app.wm.windows.values()].filter((x) => x.type === 'channel' || x.type === 'channel-outbox')) window.app.wm.closeWindow(w.id); return 1; })()`);
}

// ── ⑬ THE PANEL REPAINTS IN PLACE (a1 D12, verifier r4): a `channels-updated`
//    broadcast neither tears the panel down nor refetches — the scroller's
//    scrollTop and a fold the user made survive N broadcasts ──
{
  // a short viewport so the rail's list actually scrolls
  await p1.cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 420, deviceScaleFactor: 1, mobile: false });
  await sleep(400);
  const armed = await p1.evaljs(`(async () => {
    const sb = window.app.sidebar; if (!sb.isOpen) sb.toggle(true); if (sb._activeTab !== 'channels') sb._railGo('channels');
    for (let i = 0; i < 80; i++) { if (document.querySelectorAll('.rail-panel-channels .chan-row').length >= 4) break; await new Promise((r) => setTimeout(r, 250)); }
    const m = { panelRemoved: 0, panelAdded: 0, fetches: 0, broadcasts: 0, samples: [] };
    window.__d12 = m;
    const mo = new MutationObserver((muts) => { for (const x of muts) { for (const n of x.removedNodes) if (n.nodeType === 1 && n.classList.contains('rail-panel-channels')) m.panelRemoved++; for (const n of x.addedNodes) if (n.nodeType === 1 && n.classList.contains('rail-panel-channels')) m.panelAdded++; } });
    mo.observe(sb.listEl, { childList: true, subtree: true });
    const of = window.fetch; window.fetch = function (u, ...r) { if (/^\\/api\\/channels(\\?|$)/.test(String(u))) m.fetches++; return of.call(this, u, ...r); };
    m.unpatch = () => { mo.disconnect(); window.fetch = of; };
    window.app.ws.onGlobal((msg) => { if (msg.type === 'channels-updated') { m.broadcasts++; setTimeout(() => m.samples.push(sb.listEl.scrollTop), 300); } });
    // lane channels-fold-default: sections with nothing that needs the person start folded — the user folds an OPEN one
    const folded0 = document.querySelectorAll('.rail-panel-channels .chan-sec.chan-collapsed').length;
    const head = document.querySelector('.rail-panel-channels .chan-sec:not(.chan-connect):not(.chan-collapsed) .chan-sec-head'); window.__d12sec = head && head.parentElement; if (head) head.click();   // a fold the user made
    const sc = sb.listEl; sc.scrollTop = 60; m.scrollSet = sc.scrollTop; m.scrollable = sc.scrollHeight - sc.clientHeight;
    return { scrollSet: m.scrollSet, scrollable: m.scrollable, folded0, folded: document.querySelectorAll('.rail-panel-channels .chan-sec.chan-collapsed').length };
  })()`);
  ok(armed.scrollSet >= 30 && armed.folded === armed.folded0 + 1, `FIXTURE: the list scrolls (${armed.scrollSet}px of ${armed.scrollable}) and the user folded one more section`, JSON.stringify(armed));
  const act = async (method, p, body) => (await fetch(`http://127.0.0.1:${PORT}${p}`, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })).status;
  await act('PUT', '/api/channels/fake-poll/fake-poll-announce/refresh', { every: 60 }); await sleep(900);
  await act('POST', '/api/channels/fake-poll/fake-poll-ops/read', {}); await sleep(900);
  await act('PUT', '/api/channels/adapters/fake-scan', { enabled: false }); await sleep(900);
  await act('PUT', '/api/channels/adapters/fake-scan', { enabled: true }); await sleep(900);
  await act('PUT', '/api/channels/fake-poll/fake-poll-announce/refresh', { every: null }); await sleep(1500);
  const m = await p1.evaljs(`(() => { const m = window.__d12; m.unpatch(); const sb = window.app.sidebar; return { panelRemoved: m.panelRemoved, panelAdded: m.panelAdded, fetches: m.fetches, broadcasts: m.broadcasts, samples: m.samples, scrollNow: sb.listEl.scrollTop, scrollSet: m.scrollSet, foldedAfter: document.querySelectorAll('.rail-panel-channels .chan-sec.chan-collapsed').length, rows: document.querySelectorAll('.rail-panel-channels .chan-row').length }; })()`);
  ok(m.broadcasts >= 4, `FIXTURE: the five route actions reached the page as broadcasts (${m.broadcasts})`, JSON.stringify(m));
  ok(m.panelRemoved === 0 && m.panelAdded === 0, `D12: across ${m.broadcasts} broadcasts the panel is NEVER torn down and rebuilt (removed ${m.panelRemoved}, added ${m.panelAdded} — it was 7/7 for 7)`, JSON.stringify(m));
  ok(m.fetches === 0, `D12: ZERO /api/channels fetches across ${m.broadcasts} broadcasts — the digest on the broadcast is the computation (it was one per broadcast)`, JSON.stringify(m));
  ok(Math.abs(m.scrollNow - m.scrollSet) <= 1 && m.samples.length >= 4 && verdictOf(m.samples.every((x) => Math.abs(x - m.scrollSet) <= 1)), `D12: the scroller stays at ${m.scrollSet}px through every repaint (samples ${JSON.stringify(m.samples)}; it used to clamp to 0)`, JSON.stringify(m));
  ok(m.foldedAfter === armed.folded && m.rows >= 4, 'D12: a section the user folded stays folded and the rows are still there', JSON.stringify(m));
  // …and every section open again, as the legs after this one measure their rows (the defaults folded some)
  await p1.evaljs(`(() => { for (const h of document.querySelectorAll('.rail-panel-channels .chan-sec.chan-collapsed > .chan-sec-head')) h.click(); return 1; })()`);
  await p1.cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(400);
}

// ── ⑭ THE WARNING LINE'S GLYPH SITS BESIDE ITS SENTENCE (verifier r4): the
//    `> span` flex rule once matched the icon's span too, so the alert glyph
//    became a 124px box and the sentence started ~110px to its right, or the
//    glyph sat alone on its own line. Measured on the fake sections' own
//    needs-credentials line (this boot provides no cluster credential) at three
//    rail widths ──
{
  const NOTES = `(() => { const R = (el) => el.getBoundingClientRect(); return [...document.querySelectorAll('.rail-panel-channels .chan-sec-note.chan-warn')].map((n) => { const ic = n.querySelector('.chan-ic'); const s = n.querySelector('span:not(.chan-ic)'); if (!ic || !s) return { missing: true }; const a = R(ic), b = R(s); return { gap: Math.round(b.left - a.right), icW: Math.round(a.width), sameLine: Math.abs(a.top - b.top) < 12, text: s.textContent.slice(0, 40) }; }); })()`;
  for (const w of [260, 340, 500]) {
    await p1.evaljs(`(() => { const sb = window.app.sidebar; sb._resizer._setSize(${w}); sb._applySidebarLayoutWidth(${w}); return 1; })()`);
    await sleep(400);
    const notes = await p1.evaljs(NOTES);
    ok(notes.length >= 1 && verdictOf(notes.every((n) => !n.missing && n.gap >= 0 && n.gap <= 8 && n.icW <= 16 && n.sameLine)), `at a ${w}px rail every warning line's glyph is a ≤16px slot whose right edge is within 8px of its sentence, on the same line (${notes.length} lines)`, JSON.stringify(notes));
  }
  await p1.evaljs(`(() => { const sb = window.app.sidebar; sb._resizer._setSize(260); sb._applySidebarLayoutWidth(260); return 1; })()`);
  await sleep(300);
}

// ── ⑮ A TASK GROUP IS NAMED BY ITS TITLE, NEVER ITS ID (a1 A5; verifier r4:
//    the fix was unpinned) — the Grant access… "who" select and the Reach
//    dialog's roster + a granted row ──
{
  const J = { 'Content-Type': 'application/json' };
  // ⑨ left the page in zh (the language switch takes effect on load) — this leg matches the ⋯ menu's English words
  await p1.evaljs(`localStorage.removeItem('vibespace.lang'), 1`);
  ok(verdictOf(await p1.load()), 'page 1 reloaded in en for the menu words');
  // the product's own settled signal: the boot fetch of the task mirror has landed (verify r1 —
  // the group used to be created while two boot GETs were still in flight; a stale one parsing
  // after the broadcast emptied every roster on 1 of 3 runs; the mirror now refuses that, and
  // this leg no longer races it either)
  ok(verdictOf(await p1.evaljs(`(async () => { for (let i = 0; i < 80; i++) { if (window.app.sidebar._tasksLoaded === true) return true; await new Promise((r) => setTimeout(r, 125)); } return false; })()`)), 'the task mirror is loaded before the group is created');
  const mk = await (await fetch(`http://127.0.0.1:${PORT}/api/tasks`, { method: 'POST', headers: J, body: JSON.stringify({ title: 'Ops triage' }) })).json();
  const gid = mk.task && mk.task.id;
  ok(!!gid && gateOf(/^T-/.test(gid)) && gid !== 'Ops triage', 'FIXTURE: a Task Group whose generated `T-…` id differs from its title', JSON.stringify(mk));
  const nameOnly = await (await fetch(`http://127.0.0.1:${PORT}/api/tasks`, { method: 'POST', headers: J, body: JSON.stringify({ name: 'Only a name' }) })).json();
  ok(!!nameOnly.error && verdictOf(/title/.test(nameOnly.error)), 'NEGATIVE CONTROL: the store has no `name` — a name-only group is REFUSED by name, so `name` can never be what a row is named by', JSON.stringify(nameOnly));
  const seen = await p1.evaljs(`(async () => { for (let i = 0; i < 40; i++) { const g = (window.app.sidebar._tasks || []).find((x) => x.id === ${JSON.stringify(gid)}); if (g) return { title: g.title, hasName: 'name' in g, old: g.name || g.id }; await new Promise((r) => setTimeout(r, 250)); } return null; })()`);
  ok(!!seen && seen.title === 'Ops triage' && !seen.hasName && seen.old === gid, 'CONTROL: the client\'s task row carries `title` and no `name`, so the pre-a3 formula (`name || id`) names it by its id — the defect this leg pins', JSON.stringify(seen));
  const assign = await p1.evaljs(`(async () => {
    const w = window.app.openChannel('fake-poll', 'fake-poll-ops');
    for (let i = 0; i < 40; i++) { if (w.content.querySelector('[data-channel-assign]')) break; await new Promise((r) => setTimeout(r, 250)); }
    w.content.querySelector('[data-channel-assign]').click();
    // R4: nobody has access yet ⇒ the chip opens GRANT ACCESS… (the first operation)
    // channel-polish (2026-09-27): "who" is the ONE principal picker — its rows are the roster
    for (let i = 0; i < 40; i++) { if (document.querySelector('#chan-access-dialog .pp-row')) break; await new Promise((r) => setTimeout(r, 250)); }
    const opts = [...document.querySelectorAll('#chan-access-dialog .pp-row')].map((o) => o.textContent);
    for (const o of document.querySelectorAll('.dialog-overlay')) o.remove();
    return opts;
  })()`);
  ok(gateOf(assign.some((o) => /Ops triage/.test(o))) && !assign.some((o) => o.includes(gid)), 'PIN: the Grant access… picker names the group by its TITLE and never shows its id', JSON.stringify(assign));
  // a grant that carries only {kind, id} (an assignment's shape) must be named from the roster
  const granted = await (await fetch(`http://127.0.0.1:${PORT}/api/channels/fake-poll/fake-poll-ops/reach`, { method: 'PUT', headers: J, body: JSON.stringify({ principal: { kind: 'group', id: gid }, level: 'visible' }) })).json();
  ok(!!granted && !granted.error, 'FIXTURE: the group is granted reach with a name-less principal', JSON.stringify(granted));
  await sleep(600);
  const reach = await p1.evaljs(`(async () => {
    const w = [...window.app.wm.windows.values()].find((x) => x._openSpec && x._openSpec.convId === 'fake-poll-ops');
    const b = w.content.querySelector('.chanwin-title-row .icon-btn'); if (!b) return { fail: 'no ⋯' }; b.click();
    await new Promise((r) => setTimeout(r, 200));
    const it = [...document.querySelectorAll('.context-menu .context-menu-item')].find((x) => /^Reach & policy/.test(x.textContent.trim())); if (!it) return { fail: 'no Reach item: ' + [...document.querySelectorAll('.context-menu .context-menu-item')].map((x) => x.textContent.trim()).join('|') };
    it.click();
    for (let i = 0; i < 40; i++) { if (document.querySelector('#chan-reach-dialog .chan-reach-row')) break; await new Promise((r) => setTimeout(r, 250)); }
    const rows = [...document.querySelectorAll('#chan-reach-dialog .chan-reach-row .chan-reach-who')].map((x) => x.textContent);
    // "Grant reach to…" is the compact picker: its trigger opens the list in a popover
    const trig = document.querySelector('#chan-reach-dialog .chan-reach-add .pp-trigger'); if (trig) trig.click();
    for (let i = 0; i < 20 && !document.querySelector('.pp-pop .pp-row'); i++) await new Promise((r) => setTimeout(r, 100));
    const roster = [...document.querySelectorAll('.pp-pop .pp-row')].map((o) => o.textContent);
    for (const o of document.querySelectorAll('.dialog-overlay, .pp-pop')) o.remove();
    return { rows, roster };
  })()`);
  ok(!reach.fail && gateOf(reach.rows.some((x) => /Ops triage/.test(x))) && !reach.rows.some((x) => x.includes(gid)), 'PIN: the Reach dialog names the granted group by its TITLE (resolved from the roster — the grant carried no name) and never its id', JSON.stringify(reach));
  ok(!reach.fail && gateOf(reach.roster.some((x) => /Ops triage/.test(x))) && !reach.roster.some((x) => x.includes(gid)), 'PIN: the Reach roster (the picker) names the group by its TITLE and never its id', JSON.stringify(reach));
  await fetch(`http://127.0.0.1:${PORT}/api/channels/fake-poll/fake-poll-ops/reach`, { method: 'PUT', headers: J, body: JSON.stringify({ principal: { kind: 'group', id: gid }, level: null }) });
  await p1.evaljs(`(() => { for (const w of [...window.app.wm.windows.values()].filter((x) => x.type === 'channel')) window.app.wm.closeWindow(w.id); return 1; })()`);
}

// ── ⑯ THE FRESHNESS PILL IS DRAWN WHOLE (verifier r4; 2.369.186): at the
//    default rail's panel, in en, zh AND ja, no pill is truncated (the ellipsis
//    once ate ja's negation — ポーリングしていま… read as "polling" when the
//    truth was "not polling"); 2026-09-26: every row is fetched, so every row
//    carries one.
//    THE RUNNER'S FACE (the .185 mirror red): every census here runs TWICE —
//    under this box's own `system-ui` (Noto Sans here) and under 'DejaVu Sans'
//    forced on `html, body`, which is what the product's stack resolves to on
//    the Actions runner (~10 % wider). The .185 mirror drew "refresh paused" as
//    "refresh pau…" (82 of 89 px) while this box drew it whole (79 px); the
//    second pass is the LOCAL control for that machine-dependent geometry (the
//    roster / title-chip precedent) and SKIPs with a reason without the face.
//    Three censuses per face × language:
//      a · the fixture's own rows — every pill whole, never clipped by the row;
//      b · THE WORDS: every word `freshnessText` can put in a pill (the switch's
//          own `case` labels, census-derived) is ≤ PILL_BUDGET (82 px — what
//          leaves design §4's 60 px title in the 188 px panel's 148 px line) in
//          THIS face, and is whole and inside its row in a plain row AND an
//          account's ↳ child row (the Lark / Gmail rows: 17 px narrower);
//      c · THE STRUCTURE: a pill carrying the language's longest SENTENCE (wider
//          than the budget) is still whole — the title yields (the r4 cap
//          ellipsized every pill over 82 px).
//    CONTROL (en, both faces): the PRE-FIX product — style.css with the r4 cap
//    (a patched copy in this run's scratch dir, swapped into the page) and the
//    r3 words (channel-caps.js with the short forms removed, a mutant-copy
//    module) — is CUT under DejaVu Sans with the mirror's own numbers (82 of
//    89 px) while this box's Noto Sans draws it whole (79 px, printed as a note —
//    on the runner the default face IS DejaVu): the mirror-only red, reproduced
//    here. ──
{
  const PILL_BUDGET = 82, PILL_TITLE_MIN = 60;
  const capsSrc = fs.readFileSync(path.join(wt, 'src/channel-caps.js'), 'utf8');
  const capsNow = require(path.join(wt, 'src/channel-caps.js'));
  const dicts = { en: {} };
  for (const l of ['zh', 'ja']) dicts[l] = (await import(new URL(`file://${path.join(wt, `src/lib/i18n-${l}.js`)}`).href)).default;
  // src/lib/i18n.js `t` verbatim (dictionary, else the English key; {param} substitution)
  const tFor = (lang) => (str, params) => { let x = (dicts[lang] && dicts[lang][str]) || str; if (params) x = x.replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined ? String(params[k]) : m)); return x; };
  const CLAIMS = [
    { kind: 'scanned', state: 'off' }, { kind: 'within', state: 'off' }, { kind: 'scanned', state: 'never' },
    ...[59, 3540, 82800, 400 * 86400].map((seconds) => ({ kind: 'scanned', state: 'aged', seconds })),
    { kind: 'live', state: 'live' }, { kind: 'within', state: 'reconciling' }, { kind: 'within', state: 'paused' },
    { kind: 'within', state: 'unknown' }, ...[5, 45, 300, 900].map((seconds) => ({ kind: 'within', state: 'bound', seconds })),
    { kind: 'within', state: 'no-such-state' },
    // B-f37d C4a (record 3138, lane hub-loop-stalls; its pin restated by the train cure of 主开发 r8955): an OLDER row's own claim — the
    // cold row's freshness exactly as the engine makes it (channels-engine.js coldView: {state: 'older'}, no kind). Its pill word
    // «older mail» is measured by the word census (b) as every state's is. `sentence: false`: its SENTENCE («older mail — checked for
    // new mail once it is opened») is drawn ONLY in a row's tooltip (channels-panel.js, the row title's title) and the thread window's
    // meta line (channel-window.js) — never in a pill (chip() draws the short form) — and it is wider than a whole panel line in every
    // language and face (245 px en, 152 zh, 215 ja against the 148 px line; 276 / 153 / 216 under DejaVu Sans, read at 9f881dfe4): a
    // pill carrying it could be whole, never inside its line, so the structure census (c) stresses with the longest sentence a pill
    // line can hold, never this one
    { state: 'older', sentence: false },
  ];
  const fnAt = capsSrc.indexOf('function freshnessText(');
  const cases = [...capsSrc.slice(fnAt, capsSrc.indexOf('\n}\n', fnAt)).matchAll(/case '([\w-]+)':/g)].map((m) => m[1]);
  ok(cases.length >= 8 && verdictOf(cases.every((c) => CLAIMS.some((x) => x.state === c))), `CENSUS: every state \`freshnessText\` words (${cases.join(', ')}) is in the pill census's claims table — a new state cannot dodge the width census`, JSON.stringify(cases));
  // the pill's words exactly as chip() composes them (channels-panel.js)
  const pillWords = (mod, lang) => [...new Set(CLAIMS.map((c) => mod.freshnessText(c, { t: tFor(lang), short: true }) || tFor(lang)('unknown')))];
  const longest = (mod, lang) => CLAIMS.filter((c) => c.sentence !== false).map((c) => mod.freshnessText(c, { t: tFor(lang) }) || '').sort((x, y) => y.length - x.length)[0];   // r8955: a sentence no pill draws stays out (the claim's `sentence: false`)

  // THE CONTROL'S PRE-FIX PRODUCT, written only into this run's scratch dir (never the checkout):
  // ① channel-caps.js with every `short` pill form removed (r3's words), ② style.css with the r4 cap back
  const MUT = mutantCopies('chan-e2e-pill', repo);
  const SHORT_RE = /return short \? (t\([^;]*?\)) : (t\([^;]*?\));/g;
  const shortForms = [...capsSrc.matchAll(SHORT_RE)];
  ok(shortForms.length >= 2, `the pill's short forms are spelled \`return short ? t(…) : t(…);\` (${shortForms.length}) — the control's edit reverts each to its sentence`, String(shortForms.length));
  const capsPre = MUT.load('src/channel-caps.js', editAnchor(capsSrc, SHORT_RE, (m, a, b) => (/'\{age\} ago'/.test(a) ? m : `return ${b};`), "src/channel-caps.js"), 'r3-words');
  const cssNow = fs.readFileSync(path.join(wt, 'public/style.css'), 'utf8');
  const CSS_EDITS = [
    // int214 (call B): the pill lives on line 2 beside the last message — the r4 cap's two rules, spelled there
    ['.chan-row-who { flex: 1; min-width: 0;', '.chan-row-who { flex: 1; min-width: 60px;'],
    ['.chan-row-sub .chan-chip { flex: 0 0 auto; }', '.chan-row-sub .chan-chip { flex: 0 0 auto; max-width: calc(100% - 66px); overflow: hidden; text-overflow: ellipsis; }'],
  ];
  ok(verdictOf(CSS_EDITS.every(([a]) => cssNow.split(a).length === 2)), 'the two rules the control reverts are spelled once in style.css', JSON.stringify(CSS_EDITS.map(([a]) => cssNow.split(a).length - 1)));
  const cssPreFile = path.join(MUT.dir, 'style-r4-cap.css');
  fs.writeFileSync(cssPreFile, CSS_EDITS.reduce((x, [a, b]) => editAnchor(x, a, b, "the text a fold hands its step"), cssNow));
  MUT.files.push(cssPreFile);
  const cssPre = fs.readFileSync(cssPreFile, 'utf8');

  const OPEN = `(async () => {
    const sb = window.app.sidebar; if (!sb.isOpen) sb.toggle(true); if (sb._activeTab !== 'channels') sb._railGo('channels');
    for (let i = 0; i < 80; i++) { if (document.querySelectorAll('.rail-panel-channels .chan-row').length >= 4) break; await new Promise((r) => setTimeout(r, 250)); }
    return document.querySelectorAll('.rail-panel-channels .chan-row').length;
  })()`;
  const r1 = (x) => Math.round(x * 10) / 10;
  const MEASURE = `const r1 = ${r1.toString()};
    const m = (row) => { const c = row.querySelector('.chan-row-sub .chan-chip'), ln = row.querySelector('.chan-row-sub'), ti = row.querySelector('.chan-row-who');
      if (!c) return { chip: null };
      const cr = c.getBoundingClientRect(), lr = ln.getBoundingClientRect();
      return { chip: c.textContent, whole: c.scrollWidth <= c.clientWidth, inside: cr.right <= lr.right + 0.5, w: r1(cr.width), natural: c.scrollWidth, line: r1(lr.width), title: r1(ti.getBoundingClientRect().width), gap: parseFloat(getComputedStyle(ln).columnGap) || 0, child: row.classList.contains('chan-row-child') }; };`;
  // a · the fixture's own rows
  const ROWS = `(() => { ${MEASURE}
    const panel = document.querySelector('.rail-panel-channels');
    return { width: panel.getBoundingClientRect().width, font: getComputedStyle(document.body).fontFamily, rows: [...document.querySelectorAll('.rail-panel-channels .chan-row')].map(m) };
  })()`;
  // b/c · a clone of a real row (plain, then as an account's ↳ child) carrying each word in turn — one
  //       synchronous pass, so no repaint of the panel can land between the write and the read
  const PROBE = (words, kinds = [false, true]) => `(() => { ${MEASURE}
    const base = document.querySelector('.rail-panel-channels .chan-row:not(.chan-row-child)');
    if (!base) return { fail: 'no plain row to clone' };
    const out = [];
    for (const child of ${JSON.stringify(kinds)}) {
      const r = base.cloneNode(true); r.dataset.conv = 'vs-pill-probe'; r.classList.toggle('chan-row-child', child);
      // int214 (call B): line 2 — the last message yields beside the pill (the badges off the probe; the words' own form)
      const line = r.querySelector('.chan-row-sub'), title = r.querySelector('.chan-row-who'), chip = r.querySelector('.chan-row-sub .chan-chip');
      for (const x of line.querySelectorAll('.chan-unread, .chan-awaiting, .chan-row-needs')) x.remove();
      delete chip.dataset.mode;
      title.textContent = 'A last message long enough to be cut at every width';
      base.parentNode.appendChild(r);
      for (const w of ${JSON.stringify(words)}) { chip.textContent = w; out.push(m(r)); }
      r.remove();
    }
    return { rows: out };
  })()`;
  const brief = (rows) => rows.map((x) => `"${x.chip}" ${x.w}/${x.natural}px${x.whole ? '' : ' CUT'} message ${x.title}${x.child ? ' (child)' : ''}`).join(' | ');
  const setCss = async (pre) => p1.evaljs(`(() => {
    const link = [...document.querySelectorAll('link[rel="stylesheet"]')].find((l) => /^\\/?style\\.css/.test(l.getAttribute('href') || ''));
    if (!link) return 'no style.css link';
    const old = document.getElementById('vs-pill-control-css'); if (old) old.remove();
    if (!${pre ? 'true' : 'false'}) { link.disabled = false; return 'product'; }
    const st = document.createElement('style'); st.id = 'vs-pill-control-css'; st.textContent = ${pre ? JSON.stringify(cssPre) : "''"}; link.after(st); link.disabled = true;
    return 'r4-cap';
  })()`);

  const hasDejaVu = (() => { try { return /DejaVu Sans/.test(execSync('fc-list : family', { encoding: 'utf8' })); } catch { return false; } })();
  if (!hasDejaVu) console.log("  SKIP: the runner-face pass (every pill census under 'DejaVu Sans') needs DejaVu Sans on this machine (fc-list : family)");
  const control = {}, structural = {};
  for (const FACE of hasDejaVu ? [null, 'DejaVu Sans'] : [null]) {
    const tag = FACE ? `[${FACE}] ` : '';
    const reg = FACE ? await p1.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = "html, body { font-family: '${FACE}', sans-serif !important; }"; document.head.appendChild(st); });` }) : null;
    for (const lang of ['zh', 'ja', 'en']) {
      await p1.evaljs(`(() => { ${lang === 'en' ? "localStorage.removeItem('vibespace.lang')" : `localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)})`}; return 1; })()`);
      ok(verdictOf(await p1.load()), `${tag}page 1 reloaded in ${lang}`);
      ok((await p1.evaljs(OPEN)) >= 4, `${tag}${lang}: the channels panel lists the fixture's rows`);
      const r = await p1.evaljs(ROWS);
      if (FACE) ok(verdictOf(new RegExp(FACE).test(r.font)), `${tag}${lang}: the forced face is in force (body font-family: ${r.font})`);
      console.log(`    ${tag}${lang} rows @${Math.round(r.width)}px: ` + brief(r.rows));
      ok(r.rows.length >= 4 && verdictOf(r.rows.every((x) => x.chip && x.whole && x.inside)), `${tag}${lang}: a · at the ${Math.round(r.width)}px panel every row's pill is drawn whole (no ellipsis, never clipped by the row)`, JSON.stringify(r.rows));
      const words = pillWords(capsNow, lang);
      const pb = await p1.evaljs(PROBE(words));
      console.log(`    ${tag}${lang} words: ` + brief(pb.rows || []));
      const bad = (pb.rows || []).filter((x) => !x.whole || !x.inside || x.natural > PILL_BUDGET || (!x.child && x.title < PILL_TITLE_MIN));
      const widest = (pb.rows || []).reduce((a, x) => (x.natural > (a ? a.natural : -1) ? x : a), null);
      ok(!pb.fail && pb.rows.length === words.length * 2 && !bad.length, `${tag}${lang}: b · every pill word (${words.length}: ${words.join(' · ')}) is ≤ ${PILL_BUDGET} px (widest "${widest && widest.chip}" ${widest && widest.natural} px) — whole and inside line 2 of a plain row (the message ≥ ${PILL_TITLE_MIN} px) and of a child row`, JSON.stringify(pb.fail || bad));
      const long = longest(capsNow, lang);
      const lp = await p1.evaljs(PROBE([long], [false]));
      const lr = (lp.rows || [])[0];
      if (lr && lr.natural <= PILL_BUDGET) console.log(`    ${tag}${lang}: c · no ${lang} sentence outgrows the budget ("${long}" ${lr.natural} px) — the structure is proven in the other languages`);
      else { structural[FACE || 'default'] = (structural[FACE || 'default'] || 0) + 1; ok(!lp.fail && !!lr && gateOf(lr.whole) && gateOf(lr.inside) && Math.abs(lr.title + lr.w + lr.gap - lr.line) <= 1, `${tag}${lang}: c · a pill carrying the longest sentence ("${long}", ${lr && lr.natural} px > the budget) is still drawn whole — the message yields (${brief(lp.rows || [])})`, JSON.stringify(lp)); }
      if (lang === 'en') {
        // THE CONTROL: the pre-fix product through the SAME probes
        ok((await setCss(true)) === 'r4-cap', `${tag}CONTROL: the page now runs the pre-fix style.css (the scratch copy with the r4 cap)`);
        const pre = await p1.evaljs(PROBE(pillWords(capsPre, lang)));
        const preLong = await p1.evaljs(PROBE([long], [false]));
        ok((await setCss(false)) === 'product', `${tag}CONTROL: the product style.css is back`);
        const prePaused = (pre.rows || []).find((x) => !x.child && /refresh paused/.test(x.chip));
        console.log(`    ${tag}CONTROL pre-fix words: ` + brief(pre.rows || []));
        control[FACE || 'default'] = { plainPaused: prePaused, cutWords: (pre.rows || []).filter((x) => !x.whole).length, longCut: (preLong.rows || []).some((x) => !x.whole) };
        ok(!!prePaused, `${tag}CONTROL: the pre-fix words carry the mirror's pill "refresh paused"`, JSON.stringify(pre.rows));
        ok(verdictOf((preLong.rows || []).some((x) => !x.whole)), `${tag}CONTROL: under the r4 cap the longest sentence IS cut — c has teeth on any face`, JSON.stringify(preLong));
      }
    }
    if (reg && reg.result) await p1.cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: reg.result.identifier });
    ok((structural[FACE || 'default'] || 0) >= 1, `${tag}c ran with teeth in at least one language (${structural[FACE || 'default'] || 0})`);
  }
  // the mirror-only signature: green on this box's face, red on the runner's, with the mirror's own numbers
  const cd = control.default && control.default.plainPaused, cv = control['DejaVu Sans'] && control['DejaVu Sans'].plainPaused;
  // (a NOTE, not an assert: on the runner this box's face IS DejaVu Sans, so the default pass cuts it too)
  console.log(`    CONTROL, this box's own face: the pre-fix product draws "refresh paused" ${cd && cd.whole ? 'WHOLE' : 'CUT'} in a plain row (${cd && cd.w}/${cd && cd.natural} px)${cd && cd.whole ? ' — why the local gate stayed green on .185' : ''}`);
  if (hasDejaVu) ok(!!cv && cv.whole === false && cv.natural > cv.w, `CONTROL: under DejaVu Sans the pre-fix product cuts it (${cv && cv.w} of ${cv && cv.natural} px — the .185 mirror measured 82 px, fits:false) — the leg above reddens on the pre-fix product HERE`, JSON.stringify(cv));
  for (const x of copiesCensus(MUT.files, MUT.dir, repo, { minCopies: 2 })) ok(verdictOf(x.pass), 'tree: ' + x.name + (x.pass ? '' : ' — ' + x.detail));
}

// ── ⑰ R3 (2026-09-26, design §23): THE ATTENTION TAG — ITS WORDS ARE DRAWN WHOLE, ITS AGENT'S NAME YIELDS.
//    The first screen's tag sits on line 2 of a row at the default rail's panel (188 px): it may take
//    TAG_SHARE (75 %) of the line and the last line yields to it. Every word `statusTagParts` can draw
//    (a census over TAG_ORDER × its variants × the longest ages: 59m / 23h / just now), in en, zh AND ja,
//    under this box's face AND 'DejaVu Sans' (the runner's — the ⑯ lesson), is measured in a synthetic row
//    built with the product's classes inside the real panel: the words alone fit TAG_SHARE of the line
//    with ≥ NAME_MIN px left for a name; with a name too long for any row the words stay WHOLE, the name
//    shows ≥ NAME_MIN px and ellipsizes, and the tag stays inside its row.
//    CONTROL: a stylesheet where the words may shrink (and the name may not) cuts the words — the leg's
//    "words whole" reddens on it (checked under this box's face, en). ──
{
  const TAG_SHARE = 0.75, NAME_MIN = 18;
  const LONG = 'an agent session name far too long for any row';
  const Wd = await import(new URL(`file://${path.join(wt, 'src/lib/channel-words.js')}`).href);
  const Fo = await import(new URL(`file://${path.join(wt, 'src/lib/channel-focus.js')}`).href);
  const dictsT = { en: {} };
  for (const l of ['zh', 'ja']) dictsT[l] = (await import(new URL(`file://${path.join(wt, `src/lib/i18n-${l}.js`)}`).href)).default;
  const tForT = (lang) => (str, params) => { let x = (dictsT[lang] && dictsT[lang][str]) || str; if (params) x = x.replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined ? String(params[k]) : m)); return x; };
  const NOWT = Date.now();
  const CASES = [];
  for (const code of Fo.TAG_ORDER) {
    const ages = code === 'read' || code === 'new-since-read' || code === 'replied' ? [NOWT - 10e3, NOWT - 59 * 60e3, NOWT - 23 * 3600e3] : [NOWT];
    for (const at of ages) for (const held of code === 'assigned' ? [false, true] : [false]) CASES.push({ code, n: 99, at, held, name: 'X' });
  }
  ok(CASES.length >= 12 && verdictOf(Fo.TAG_ORDER.every((c) => CASES.some((x) => x.code === c))), `CENSUS: every tag code of TAG_ORDER is in the width census (${CASES.length} cases: ${Fo.TAG_ORDER.join(', ')})`);
  const partsFor = (lang) => CASES.map((c) => { const p = Wd.statusTagParts(c, { now: NOWT, t: tForT(lang) }); return { code: c.code, named: !!p.who, before: p.before, after: p.after, icon: !!p.icon, tone: p.tone }; });
  const PROBE_TAGS = (list, who) => `(() => {
    const host = document.querySelector('.rail-panel-channels .chan-groups');
    if (!host) return { fail: 'no first-screen list' };
    const out = [];
    for (const c of ${JSON.stringify(list)}) {
      const row = document.createElement('div'); row.className = 'chan-grow'; row.dataset.grow = 'vs-tag-probe';
      const line = document.createElement('div'); line.className = 'chan-grow-line';
      const ti = document.createElement('span'); ti.className = 'chan-grow-title'; ti.textContent = 'A conversation title'; line.appendChild(ti);
      const at = document.createElement('span'); at.className = 'chan-grow-at'; at.textContent = '12:00'; line.appendChild(at);
      const sub = document.createElement('div'); sub.className = 'chan-grow-sub';
      const tag = document.createElement('span'); tag.className = 'chan-grow-tag chan-tag-' + c.tone;
      if (c.icon) { const ic = document.createElement('span'); ic.className = 'chan-ic'; ic.style.fontSize = '9px'; ic.innerHTML = '<svg viewBox="0 0 16 16" width="1em" height="1em"><circle cx="8" cy="8" r="6"/></svg>'; tag.appendChild(ic); }
      const words = [];
      if (c.before) { const w = document.createElement('span'); w.className = 'chan-tag-words'; w.textContent = c.before; tag.appendChild(w); words.push(w); }
      let whoEl = null;
      if (c.named && ${JSON.stringify(who)}) { whoEl = document.createElement('span'); whoEl.className = 'chan-tag-who'; whoEl.textContent = ${JSON.stringify(who)}; tag.appendChild(whoEl); }
      if (c.after) { const w = document.createElement('span'); w.className = 'chan-tag-words'; w.textContent = c.after; tag.appendChild(w); words.push(w); }
      const last = document.createElement('span'); last.className = 'chan-grow-last'; last.textContent = 'the last line of the conversation';
      sub.append(tag, last); row.append(line, sub); host.appendChild(row);
      const tr = tag.getBoundingClientRect(), sr = sub.getBoundingClientRect(), rr = row.getBoundingClientRect();
      out.push({ code: c.code, text: tag.textContent, natural: tag.scrollWidth, w: Math.round(tr.width * 10) / 10, line: Math.round(sr.width * 10) / 10, wordsWhole: words.every((w) => w.scrollWidth <= w.clientWidth + 0.5), who: whoEl ? { shown: Math.round(whoEl.clientWidth), cut: whoEl.scrollWidth > whoEl.clientWidth + 0.5 } : null, inside: tr.right <= rr.right + 0.5 });
      row.remove();
    }
    return { rows: out };
  })()`;
  const OPEN_T = `(async () => {
    const sb = window.app.sidebar; if (!sb.isOpen) sb.toggle(true); if (sb._activeTab !== 'channels') sb._railGo('channels');
    for (let i = 0; i < 80; i++) { if (document.querySelector('.rail-panel-channels .chan-groups')) break; await new Promise((r) => setTimeout(r, 250)); }
    return !!document.querySelector('.rail-panel-channels .chan-groups');
  })()`;
  const hasDejaVuT = (() => { try { return /DejaVu Sans/.test(execSync('fc-list : family', { encoding: 'utf8' })); } catch { return false; } })();
  if (!hasDejaVuT) console.log("  SKIP: the runner-face pass of the tag census needs DejaVu Sans on this machine (fc-list : family)");
  for (const FACE of hasDejaVuT ? [null, 'DejaVu Sans'] : [null]) {
    const tag = FACE ? `[${FACE}] ` : '';
    const reg = FACE ? await p1.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = "html, body { font-family: '${FACE}', sans-serif !important; }"; document.head.appendChild(st); });` }) : null;
    for (const lang of ['zh', 'ja', 'en']) {
      await p1.evaljs(`(() => { ${lang === 'en' ? "localStorage.removeItem('vibespace.lang')" : `localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)})`}; return 1; })()`);
      ok(verdictOf(await p1.load()), `${tag}page 1 reloaded in ${lang} (⑰)`);
      ok(verdictOf(await p1.evaljs(OPEN_T)), `${tag}${lang}: the first screen's list is in the rail panel`);
      const parts = partsFor(lang);
      const bare = await p1.evaljs(PROBE_TAGS(parts, ''));
      const worst = (bare.rows || []).reduce((a, x) => (x.natural > (a ? a.natural : -1) ? x : a), null);
      const badBare = (bare.rows || []).filter((x) => !x.wordsWhole || x.natural > TAG_SHARE * x.line - (parts.find((p) => p.code === x.code).named ? NAME_MIN : 0));
      console.log(`    ${tag}${lang} tag words @ line ${bare.rows && bare.rows[0] && bare.rows[0].line}px: ` + (bare.rows || []).map((x) => `"${x.text}" ${x.natural}`).join(' | '));
      ok(!bare.fail && bare.rows.length === parts.length && !badBare.length, `${tag}${lang}: every tag's WORDS fit ${Math.round(TAG_SHARE * 100)} % of line 2, leaving ≥ ${NAME_MIN} px for a name (widest "${worst && worst.text}" ${worst && worst.natural} px)`, JSON.stringify(bare.fail || badBare));
      const named = parts.filter((p) => p.named);
      const lng = await p1.evaljs(PROBE_TAGS(named, LONG));
      const badLong = (lng.rows || []).filter((x) => !x.wordsWhole || !x.who || !x.who.cut || x.who.shown < NAME_MIN || !x.inside || x.w > TAG_SHARE * x.line + 1);
      ok(!lng.fail && lng.rows.length === named.length && !badLong.length, `${tag}${lang}: with a name too long for any row the words stay WHOLE, the name yields (≥ ${NAME_MIN} px shown, ellipsized) and the tag stays inside its row (${named.length} named tags)`, JSON.stringify(lng.fail || badLong));
      if (lang === 'en' && !FACE) {
        // THE CONTROL: words that may shrink, a name that may not
        await p1.evaljs(`(() => { const st = document.createElement('style'); st.id = 'vs-tag-control'; st.textContent = '.chan-tag-words { flex-shrink: 1 !important; overflow: hidden !important; text-overflow: ellipsis !important; min-width: 0 !important; white-space: nowrap !important; } .chan-tag-who { flex-shrink: 0 !important; }'; document.head.appendChild(st); return 1; })()`);
        const ctl = await p1.evaljs(PROBE_TAGS(named, LONG));
        await p1.evaljs(`(() => { document.getElementById('vs-tag-control').remove(); return 1; })()`);
        ok(verdictOf((ctl.rows || []).some((x) => !x.wordsWhole)), `CONTROL: a stylesheet whose words may shrink cuts them behind a long name — "words whole" reddens on it (${(ctl.rows || []).filter((x) => !x.wordsWhole).length} of ${(ctl.rows || []).length} cut)`, JSON.stringify(ctl));
      }
    }
    if (reg && reg.result) await p1.cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: reg.result.identifier });
  }
  await p1.evaljs(`(() => { localStorage.removeItem('vibespace.lang'); return 1; })()`);
}

// ── the routes' host parameter is a PARAMETER with a named refusal ──
{
  const r = await (await fetch(`http://127.0.0.1:${PORT}/api/channels?host=some-other-machine`)).json();
  ok(verdictOf(/only/.test(r.error || '')) , 'a question about ANOTHER machine gets a NAMED refusal, never this machine\'s answer (hostId is a parameter from day one — decision 15)', JSON.stringify(r));
  const ok404 = await (await fetch(`http://127.0.0.1:${PORT}/api/channels/fake-poll/not-a-conversation`)).json();
  ok(verdictOf(/No such conversation/.test(ok404.error || '')), 'an unknown conversation is a 404 with a reason');
}

// ── ⑰ LANE R5: a vendor RATE refusal and the FIRST READ, said on the account's section (zh) ──
{
  // int206: NO conversation window across the reboot — a window's open (and its minute heartbeat) is a HUMAN refresh
  // (`watch` → origin 'open') that goes AHEAD of discovery (Drain rule 12) in a request pass doing no timer work: the
  // ②/⑥ windows the reload restored took the seam's one refusal before the 40 rooms were listed (the rows route
  // answered 2 for the whole wait — red whenever the reload beat the engine's first 5 s tick). Closed on both pages,
  // the layout autosaved (a real pointerdown, as ③), then the kill.
  const CHAN_WINS = `[...window.app.wm.windows.values()].filter((x) => x.type === 'channel')`;
  const layBefore17 = (() => { try { return fs.readFileSync(path.join(wt, 'data/layouts.json'), 'utf-8'); } catch { return null; } })();
  for (const p of [p1, p2]) await p.evaljs(`(() => { for (const w of ${CHAN_WINS}) window.app.wm.closeWindow(w.id); return 1; })()`);
  await p1.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: 700, y: 20, button: 'left', clickCount: 1 });
  await p1.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 700, y: 20, button: 'left', clickCount: 1 });
  await p1.evaljs('window.app.layoutManager.scheduleAutoSave(), 1');
  // item 8 (store-writer follow-up): the kill waits for the closing's AUTOSAVE to be on disk — layouts.json no longer the
  // bytes it held before the windows closed — a bounded poll, never 3.5 s of pace; a SIGKILL writes nothing more. What the
  // boot restores from it is judged after the reboot (below), by the page itself — never by re-deriving the client's
  // choice of desktop here (the first round's reader picked a desktop the boot does not restore from: a false red)
  const g17 = await onDisk(() => { try { return fs.readFileSync(path.join(wt, 'data/layouts.json'), 'utf-8'); } catch { return null; } }, (t) => t !== null && t !== layBefore17, KILL_GATE_MS);
  ok(verdictOf(g17.ok), '⑰ the closing\'s layout autosave is on disk before the kill', (g17.ok ? 'landed' : 'unchanged') + late(g17, "the closed windows' layout"));
  try { srv.kill('SIGKILL'); } catch {}
  await sleep(400);
  // lane discovery-cursor-persist (int235): a restart RESUMES — an account listed whole is not re-listed until its periodic
  // net is due (a cold cycle after the kept `discovery.completeAt`; a day for a feed-only account). The 40 rooms that
  // appear across this reboot are the ones a server DOWN longer than that finds at boot: fake-poll's kept walk is aged
  // two days (the record must say it was listed whole — else this leg would not be judging the resume rule)
  {
    const af = path.join(wt, 'data/channels/adapters.json'), aj = JSON.parse(fs.readFileSync(af, 'utf-8'));
    const pr = (aj.adapters || []).find((a) => a.id === 'fake-poll');
    ok(!!(pr && pr.discovery && pr.discovery.complete === true && pr.discovery.completeAt > 0), '⑰ before the reboot fake-poll\'s record keeps its listing walk, listed whole (lane discovery-cursor-persist)', JSON.stringify(pr && pr.discovery));
    if (pr && pr.discovery) { pr.discovery.completeAt -= 2 * 86400e3; pr.discovery.at = pr.discovery.completeAt; fs.writeFileSync(af, JSON.stringify(aj, null, 2)); }
  }
  srv = bootServer({ VIBESPACE_CHANNELS_FAKE_PACE: '2', VIBESPACE_CHANNELS_FAKE_VENDOR: 'Google', VIBESPACE_CHANNELS_FAKE_RATE_LIMIT: '1:20', VIBESPACE_CHANNELS_FAKE_CONVS: '40' });
  ok(verdictOf(await waitServer()), '⑰ the server rebooted with the fixture seams: the poll fake paced at 2/s, named Google, refusing its first read (Retry-After 20 s), 40 new rooms');
  await p1.evaljs(`(() => { localStorage.setItem('vibespace.lang', 'zh'); return 1; })()`);
  ok(verdictOf(await p1.load()), '⑰ page 1 reloaded in zh');
  const wins = await p1.evaljs(`${CHAN_WINS}.map((w) => w._openSpec && w._openSpec.convId)`);
  ok(gateOf(Array.isArray(wins)) && wins.length === 0, '⑰ …with no conversation window restored (a window\'s open would be a human refresh ahead of the listing)', JSON.stringify(wins));
  const CARD = `(async () => {
    const sb = window.app.sidebar; if (!sb.isOpen) sb.toggle(true); if (sb._activeTab !== 'channels') sb._railGo('channels');
    const sec = document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"]');
    if (!sec) return { none: [...document.querySelectorAll('.rail-panel-channels .chan-sec[data-adapter]')].map((x) => x.dataset.adapter) };
    const notes = [...sec.querySelectorAll('.chan-sec-note')].map((n) => n.textContent.trim());
    return { health: [((sec.querySelector('.chan-sec-health-text') || {}).textContent) || '', ...notes].join(' | '), notes, pills: [...sec.querySelectorAll('.chan-row')].map((r) => ({ conv: r.dataset.conv, pill: ((r.querySelector('.chan-row-sub .chan-chip') || {}).textContent) || '' })) };
  })()`;
  // B-f9e8 (the rebuilt .393 prep mirror, both tries on one runner: rows 2): the pill judgement waits, DURING THE WAIT — while
  // the note counts the vendor's wait down («Google 限速中 · N 秒后继续»: the server's backoff is on) — for its own precondition,
  // the account's listing on the server (rows ≥ 40), and only then judges. The note's later form («限速中 · 下一轮继续», the
  // failed pass not yet replaced, the backoff over) is never a judgement point: a «paused» from the backoff would hide there.
  // A listing that never came during the countdown is its own red by name, never «a paused pill». `rowsSeen` = each poll's read
  const ROWS_WANT = 40, ROW_POLLS = 120;
  const seen = { rate: null, reads: [], gone: null, pausedJudged: null, failLine: false, first: undefined, rowsSeen: [] };
  const t0 = Date.now();
  while (Date.now() - t0 < 100e3) {
    const c = await p1.evaljs(CARD).catch((e) => ({ threw: String(e.message).slice(0, 200) }));
    if (seen.first === undefined) seen.first = c;
    if (c && !c.none && !c.threw) {
      const rn = c.notes.find((n) => /限速中/.test(n));
      if (rn && !seen.rate) seen.rate = rn;
      // a "暂停" pill during the wait must be the owner's OWN override (the ④ leg paused a room) — never the vendor's wait: judged against the server's digest
      const counting = c.notes.some((n) => /限速中 · \d+ 秒后继续/.test(n));   // B-f9e8: the backoff's own countdown
      if (counting && !seen.pausedJudged && seen.rowsSeen.length < ROW_POLLS) {
        // design 008: the account's EVERY row is the paged route's (the first read holds its newest 30)
        const d = await (await fetch(`http://127.0.0.1:${PORT}/api/channels/rows?adapter=fake-poll&limit=200`)).json();
        const byKey = new Map((d.rows || []).filter((x) => x.adapterId === 'fake-poll').map((x) => [`${x.adapterId}/${x.id}`, x]));
        seen.rowsSeen.push(byKey.size);
        if (byKey.size >= ROWS_WANT) {   // B-f9e8: judged once the listing is there, never on the first poll the note shows
          const pausedPills = c.pills.filter((x) => /暂停/.test(x.pill));
          const serverPaused = [...byKey.values()].filter((x) => x.freshness && x.freshness.state === 'paused');
          seen.pausedJudged = { pills: pausedPills.length, notOverride: pausedPills.filter((x) => !(byKey.get(x.conv) && byKey.get(x.conv).refresh && byKey.get(x.conv).refresh.every === 'paused')).map((x) => x.conv), serverPaused: serverPaused.length, serverNotOverride: serverPaused.filter((x) => !(x.refresh && x.refresh.every === 'paused')).map((x) => x.id), rows: byKey.size, poll: seen.rowsSeen.length };
        }
      }
      if (c.notes.some((n) => /次抓取失败/.test(n))) seen.failLine = true;
      const m = zhLike('reading for the first time · {n}/{m} conversations', { as: { n: '(\\d+)', m: '(\\d+)' } }).exec(c.health);
      if (m) seen.reads.push([Number(m[1]), Number(m[2])]);
      else if (seen.reads.length && !seen.gone) { seen.gone = c.health; break; }
    }
    await sleep(700);
  }
  console.log(`    ⑰ card: rate "${seen.rate}", first-read samples ${JSON.stringify(seen.reads.slice(0, 3))} … ${JSON.stringify(seen.reads.slice(-2))}, after: "${seen.gone}" (first read of the card: ${JSON.stringify(seen.first).slice(0, 300)})`);
  ok(!!seen.rate && verdictOf(/^Google 限速中 · \d+ 秒后继续$/.test(seen.rate)), `⑰ the account card says the vendor's rate refusal by its name with the wait: "${seen.rate}"`);
  const pj = seen.pausedJudged || {};
  const rowsTold = seen.rowsSeen.length ? `${seen.rowsSeen.length} poll(s) during the countdown read ${seen.rowsSeen[0]} → ${seen.rowsSeen[seen.rowsSeen.length - 1]} rows` : 'no poll during the countdown';
  ok(!!seen.pausedJudged && pj.notOverride.length === 0 && pj.serverNotOverride.length === 0 && pj.rows >= ROWS_WANT && !seen.failLine, seen.pausedJudged
    ? `⑰ …never as a paused pill — during the wait ${pj.serverPaused} of ${pj.rows} rooms read "paused" on the server and ${pj.pills} on the card, every one the owner's OWN override (④) — and never as a failed-passes line (a rate wait is not a failure)`
    : `⑰ …the listing never came: the pills cannot be judged during the rate wait — ${rowsTold}, the server never held ${ROWS_WANT} while the wait was counted down (B-f9e8: the precondition, not the pills)`, JSON.stringify({ pj, failLine: seen.failLine, rowsSeen: seen.rowsSeen }));
  const rising = seen.reads.every((x, i) => i === 0 || x[0] >= seen.reads[i - 1][0]);
  ok(seen.reads.length >= 2 && gateOf(rising) && seen.reads[0][1] >= 40 && seen.reads[seen.reads.length - 1][0] > seen.reads[0][0], `⑰ during the paced first read the card says "首次读取中 · 已 N/M 个会话", rising (${seen.reads.length} samples: ${seen.reads[0] && seen.reads[0].join('/')} → ${seen.reads.length && seen.reads[seen.reads.length - 1].join('/')})`, JSON.stringify(seen.reads));
  ok(!!seen.gone && !/首次读取中/.test(seen.gone), `⑰ …and says nothing of it once every room was read ("${seen.gone}")`);
}

p1.close(); p2.close();
{ // B-1279 / B-442c (主开发 r12768, slice K1): what the hub started, ended by identity while the hub lives, judged
  const hubPid = srv ? srv.pid : null, first = endsOf([wt, fakeHome]), again = endsOf([wt, fakeHome]);
  ok(hubPid != null && first.includes(hubPid) && again.length === 0, `B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${hubPid} ${first.includes(hubPid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing`, JSON.stringify({ first, again }));
}
console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
