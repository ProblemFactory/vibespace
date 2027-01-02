#!/usr/bin/env node
// THE PATH FIELD IN A REAL PAGE (lane path-field — L1 of the New Session train, POC v2.2). Real Chrome over CDP, real
// keys / presses / IME composition, the REAL component (src/lib/path-field.js bundled from this tree, public/style.css)
// against the REAL routes (src/routes/files.js in this process over a temp HOME shaped like the POC's machine) and a
// FAKE Mac behind the host rung (the real HostManager, its ssh rung run here under the Mac's HOME, uname Darwin, mdls).
// The page speaks zh (the owner's language). Legs:
//   ① the list never pops by itself (a programmatic focus on open); a press, typing, ↓ and a Tab INTO the field open it
//   ② fuzzy over the whole path: `ir q3` → Q3-董事会材料 first with its rule chip; ↓ Enter picks it → the ~/ form, the
//      commit (how 'pick', the absolute path)
//   ③ Tab completes INTO a folder (~/work/pa → ~/work/payments/ and what is inside it)
//   ④ Esc with the list open closes it and is defaultPrevented (a dialog's own Esc stays); closed, Esc is not touched
//   ⑤ BLUR COMMITS a relative path (resolved against the selected Task Group's folder, the line says which base)
//   ⑥ 「未生效：…」 — a few letters with no path, left: the text stays, the reason is said; 「用第一名」 commits the best
//   ⑦ the commit waits past pointer-up: a press on another button — ITS click lands first, then the commit
//   ⑧ «不存在 — 创建？»: a missing folder says so and is NOT taken until ticked; ticked ⇒ committed, ensure() makes it on
//      disk; its parent missing ⇒ said AND its tick offered, the create makes both levels (read back from the disk)
//   ⑧c THE TICK BELONGS TO THE PATH IT WAS GIVEN FOR (B-f3a1; the law and its RED CONTROLS: test-path-field-model ④): a tick given to
//      one missing folder is GONE when the text moves — a set from outside (a commit then takes nothing), typing more and back, a
//      refresh after a Task Group change (a relative text, other bases), a chip that is not «new» (committed, no create)
//   ⑨ two Task Groups + a name ⇒ ② = one <group folder>/<name> per group in selection order + ~/<name>; the chips row too
//   ⑨b setDerived with a STALL PLACED in the listing's reply (B-ckpt61 LAW 1): while held, «正在问这台机器…» — no 不存在, no
//      raw path, no tick; released, the folder with its facts · ⑨c the home's first read fails once (LAW 2): never «missing»,
//      and a later ask reads the home again
//   ⑩ a remote machine (my-mac) gets the same recommendations computed for it: the IR folder probed there, the one
//      declared for it, compute-deal greyed «在 my-mac 上不存在 · 新建？», its recents with counts
//   ⑪ THE PICKER: the folder button opens a dialog over the dialog — the groups' folders pinned with badges, home's tree
//      (never ~/vibespace), a preview with files / sizes, «新建文件夹» inline (made on disk), «选这个文件夹» fills the ~/
//      form and commits (how 'picker'); reopened it remembers its node; opened on a search it uses it
//   ⑪b WHAT A PERSON MADE IS WHAT THEIR NEXT PRESS COMMITS, UNLESS THEIR OWN LATER ACT CHOSE SOMETHING ELSE (r5671 + r5715): a press
//      during a make waits and commits the made folder; another folder chosen meanwhile is committed at once and kept; a failed make
//      is said (its box, else a toast); a second name is said; a click on the folder already selected is no act (r5728) — each
//      with its red in a page of its own
//   ⑪c BROWSE… OPENS WHERE THE BOX STANDS, OUTSIDE THE HOME FOLDER TOO: a folder outside home (in the box, then remembered by the next opening),
//      the root itself, one on my-mac, one behind a dot-folder, and the one above home: on show and marked in the tree, and the press takes
//      it (RED: a tree with no place for it marks nothing; the climb that never ended is test-path-field-model ⑦'s, under a bound)
//   ⑫ IME: a composing Enter (keyCode 229) never picks; the composed word (合同) finds ~/work/contracts by its link alias
//   ⑬ never offered unasked: ~/ lists no ~/vibespace (the checkout) and no dot-folder; typed, it resolves
//   ⑭ the phone: the list sits in the flow (not floating)
//   ⑯ (B-5736's follow) the REAL mounts dialog's Save while a field is edited: B's text held (only it), A edited meanwhile — the Save
//      asks A again once and saves what A's box shows (RED: the tip before the follow, 3ee1ed432, saved A's earlier folder)
//   ⑰ (B-f3a1, ruled r1279) THE PAGE'S ONE GATE drawn: twelve fields set at once, every check held — the doors never hold more than
//      three; the person's Enter reaches the machine at once (the kept slot); never more than four (RED: the release had no gate)
//   ⑱ (r1633 / r1636) THE LATE FACTS DRAWN, on this hub AND on a paired machine (a REAL agent of this tree collecting there): a kid's
//      own fact lands 300 ms after the page's ONE quiet re-ask arrives — marked late, it waits for it and the badge is drawn (RED: the
//      same re-ask unmarked answers at once, no badge); past the bound, no third ask, and the fact kept there comes with the next ask.
//      r8987: the hub's open count placed (an ask the page gives up while held ends at its close; RED: counted after the hold, it never
//      ends); every wait of the section bounded, a road that does not settle NOT FORMED by its own name
//   ⑮ 0 page errors
// Run: node scripts/test-path-field-chrome.mjs   (SKIPs without chrome)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn, execFile, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { freePort, ONBOARDED_SOURCE, CHROME_QUIET, anchored, stillPresser, scratchDir, endDaemonsAndWait } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';   // r4927: ⑪'s red — the files router without the folder-made drop
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279, lane bl-windows's slice (主开发 r11578 / r11612): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279, lane bl-windows's slice (主开发 r11578 / r11612): the start's own temp folder
import { zhSays, zhLike } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279, lane bl-windows's slice (主开发 r11578 / r11612): THE START'S OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so the browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-path-field-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome'); process.exit(0); }
let bad = 0, n = 0;
// 主开发 r6159 (主开发's own r5874 (2), for this suite): A SCENE THAT DOES NOT FORM IS A RED OF THE SUITE BY ITS OWN NAME — one line a scene
// («✗ SCENE NOT FORMED: which, why»), counted APART from the product's legs (the leg judges nothing of the picker, neither red nor
// green), the suite ending red so that somebody is told: a skip that passes is how scenes of another suite went unread for releases
let notFormed = 0;
const sceneNotFormed = (which, why) => { notFormed++; console.log(`✗ SCENE NOT FORMED: ${which} — ${why}`); };
// a failing leg carries the gate's own mark (主开发 r5665: the release's hosted run read this suite red «with no ✗ line» — its four
// failing lines said «BAD», which the gate's red reader (ci.mjs: «its ✗ lines … before the tail») never counts, and the job log's
// last 40 lines had cut them off): «✗ BAD <name>», so every failing leg is printed by name before the tail
const ok = (name, cond, got) => { if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); n++; if (!cond) bad++; console.log(`${cond ? 'ok ' : '✗ BAD'} ${name}${cond ? '' : '  got ' + String(JSON.stringify(got)).slice(0, 700)}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// B-a2fc slice A2 (主开发 r15040, slice A1's form): both roots are minted by scratchDir under /tmp and STAMPED with this run's record; the
// end is armed BEFORE the first start — on exit and on SIGTERM, SIGINT and SIGHUP — the browser by its handle, then every agent under
// ⑱'s own root by its own birth record (endDaemonsAndWait), then both folders
const TMP = scratchDir('path-field'), AGENT_ROOT = scratchDir('pf-agentd');
const PROFILE = path.join(TMP, 'chrome-profile');
let chrome = null;
const cleanup = () => { try { chrome?.kill('SIGKILL'); } catch { } try { endDaemonsAndWait(AGENT_ROOT); } catch { } for (const d of [TMP, AGENT_ROOT]) try { fs.rmSync(d, { recursive: true, force: true }); } catch { } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });

/* ── the machine (here): the POC's shape on a real disk ── */
const HOME = path.join(TMP, 'home', 'me');
const mk = (root, rel, files = 0) => { const d = path.join(root, rel); fs.mkdirSync(d, { recursive: true }); for (let i = 0; i < files; i++) fs.writeFileSync(path.join(d, `file-${i}.md`), 'x'.repeat(100 * (i + 1))); return d; };
for (const [d, f] of [['work/investor-relations/Q3-董事会材料', 5], ['work/investor-relations/会议纪要', 3], ['work/investor-relations/草稿', 2], ['work/investor-relations/共享资料', 4], ['work/compute-deal/条款版本', 2], ['work/contracts', 6], ['work/payments/发票', 2], ['work/payments/2026-10', 1], ['work/weekly-admin', 3], ['work/草稿', 2], ['Downloads', 3], ['.config/x', 1]]) mk(HOME, d, f);
fs.writeFileSync(path.join(HOME, 'work/payments/付款审批-10月.xlsx'), 'x'.repeat(27000));
fs.symlinkSync(path.join(HOME, 'work/contracts'), path.join(HOME, '合同'));
mk(HOME, 'vibespace/src', 40); fs.writeFileSync(path.join(HOME, 'vibespace/package.json'), JSON.stringify({ name: 'vibespace' }));
/* the Mac */
const MAC = path.join(TMP, 'mac', 'Users', 'me');
for (const d of ['Projects/website/content', 'work/investor-relations/共享资料', 'Documents/算力合同', 'Downloads', 'Desktop']) mk(MAC, d, 1);
const BIN = path.join(TMP, 'fakebin'); fs.mkdirSync(BIN);
fs.writeFileSync(path.join(BIN, 'uname'), '#!/bin/sh\necho Darwin\n', { mode: 0o755 });
fs.writeFileSync(path.join(BIN, 'mdls'), '#!/bin/sh\nfor a; do p="$a"; done\ncase "${p##*/}" in Documents) echo 文稿;; Downloads) echo 下载;; *) echo "${p##*/}";; esac\n', { mode: 0o755 });
process.env.HOME = HOME;

/* ── the hub: the real files router + the host rung's two routes (exit-routes' shape) over the fake Mac ── */
const PC = require('../src/path-candidates.js');
const express = require('express');
const { HostManager } = require('../src/hosts.js');
const hm = new HostManager({ dataDir: path.join(TMP, 'hub-data') });
hm._state.hosts.push({ id: 'h-mac', name: 'my-mac', host: 'mac.example.test', user: 'me', port: 22, transport: 'ssh' });
hm._ssh = (h, cmd, o = {}) => new Promise((resolve, reject) => { const c = execFile('sh', ['-c', cmd], { env: { HOME: MAC, PATH: `${BIN}:/usr/bin:/bin` }, timeout: 8000, maxBuffer: 8 << 20 }, (e, out) => (e ? reject(e) : resolve(out))); if (o.input != null && c.stdin) { c.stdin.on('error', () => { }); c.stdin.end(o.input); } });   // 主开发 r14049 (B-3972 S1): the folder field's fixed text on the built `sh -s`'s input, fed as the hub feeds it
const jsonList = (v) => { try { const a = JSON.parse(v || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const app = express();
app.use(express.json());
// B-ckpt61 (lane bl-tests-a): the suite's OWN server can HOLD a reply on a path until the leg releases it (a stall PLACED in the
// listing's reply — never load), and can FAIL the home's next read (a 500 with no home)
// ⑱ (r4197 / 主开发 r8987) THE ASKS THE HUB HAS OPEN — counted at their ARRIVAL, before any hold of the suite's. Counted after the HOLD
// below (this count's place until r8987), an ask the page GAVE UP while held — ⑯'s typed ask, aborted by the Save's own press once the
// debounce had sent it, on a slow runner — closed before the count listened: it never ended, the hub never read settled again, and
// every road of ⑱ spent its whole placement (40 tries of 5 s) until the suite's 900 s (2.369.432's and .435's hosted proofs)
const OPEN = { n: 0 };
app.use((req, res, next) => { if (/dir-complete$/.test(req.path)) { const mine = OLD_PLACE.text != null && String(req.query.path || '') === OLD_PLACE.text; OPEN.n++; if (mine) OLD_PLACE.atArrival++; let done = false; const end = () => { if (!done) { done = true; OPEN.n--; if (mine) OLD_PLACE.atArrival--; } }; res.on('finish', end); res.on('close', end); } next(); });   // (⑱ placed: its one text counted here apart too)
const HOLD = new Map();
let homeFailsLeft = 0;
// ⑰ (B-f3a1): the page's folder checks AS THE MACHINE SEES THEM — how many are in flight at once (the most), and the order they arrive
const DIRQ = { on: false, now: 0, max: 0, order: [] };
app.use((req, res, next) => { if (DIRQ.on && req.path === '/api/dir-complete') { DIRQ.now++; DIRQ.max = Math.max(DIRQ.max, DIRQ.now); DIRQ.order.push(String(req.query.path || '')); res.on('close', () => { DIRQ.now--; }); } next(); });
const partialFor = { path: '', left: 0, failLeft: 0 };   // ⑨d: this path's next dir-complete replies are PARTIAL (the machine's budget ran out, nothing listed), then FAILED (a 500, no listing)
app.use((req, res, next) => {
  if (req.path === '/api/dir-complete' && partialFor.left > 0 && String(req.query.path || '') === partialFor.path) { partialFor.left--; res.json({ listing: { home: HOME, machine: null, dirs: {}, links: {}, localized: {}, mounts: [], nondirs: {} }, partial: true, took: 0 }); return; }
  if (req.path === '/api/dir-complete' && partialFor.failLeft > 0 && String(req.query.path || '') === partialFor.path) { partialFor.failLeft--; res.status(500).json({ error: 'the listing failed (the leg\'s plant)' }); return; }
  if (req.path === '/api/home' && homeFailsLeft > 0) { homeFailsLeft--; res.status(500).json({ error: 'the home read failed (the leg\'s plant)' }); return; }
  const h = HOLD.get(req.path);
  if (h && (h.text == null || String(req.query.path || '') === h.text)) { let through = false; h.n++; res.on('close', () => { if (!through) h.gaveUp++; }); h.p.then(() => { through = true; next(); }); return; }   // ⑯: a hold may name ONE text; r8987: its asks counted, and those the page gave up while held
  next();
});
// ⑱ (r4197): a leg's OWN ordinary ask held at the hub's door until its road is settled (the leg's placement: nothing else out at its
// kid's facts call; the asks OPEN are counted at their arrival, above) — BEFORE the late hook, which strips a red's late mark on the way.
// r8987's RED (⑱ placed): OLD_PLACE counts the asks of ONE text HERE, after the hold, as the open count stood until r8987 (inert otherwise)
const ASK_DOOR = new Map(), OLD_PLACE = { text: null, n: 0, atArrival: 0, answered: false };
app.use((req, res, next) => {
  if (!/dir-complete$/.test(req.path)) return next();
  if (OLD_PLACE.text != null && String(req.query.path || '') === OLD_PLACE.text) { OLD_PLACE.n++; let done = false; const end = () => { if (!done) { done = true; OLD_PLACE.n--; } }; res.on('finish', end); res.on('close', end); const json = res.json.bind(res); res.json = (b) => { OLD_PLACE.answered = true; return json(b); }; }
  const w = req.query.late !== '1' && ASK_DOOR.get(String(req.query.path || ''));
  if (w) { w(req).then(() => next(), () => next()); return; }
  next();
});
// ⑱ (r1633): the page's QUIET re-ask as the machine sees it — a leg hangs a hook on its arrival (its fact lands a set time after), or
// STRIPS its late mark on the way (the RED: the same re-ask unmarked, as the release sent it)
const LATE_HOOK = { on: new Map(), strip: false };
app.use((req, res, next) => { if (/dir-complete$/.test(req.path) && req.query.late === '1') { const k = String(req.query.path || ''), cb = LATE_HOOK.on.get(k); if (cb) { LATE_HOOK.on.delete(k); cb(req, res); } if (LATE_HOOK.strip) delete req.query.late; } next(); });
const holdPath = (p, text = null) => { let open = null; const h = { p: new Promise((r) => { open = r; }), text, n: 0, gaveUp: 0 }; h.open = () => { HOLD.delete(p); open(); }; HOLD.set(p, h); return h; };
app.get('/api/hosts/:id/dir-complete', async (req, res) => { const ac = new AbortController(); res.on('close', () => { if (!res.writableEnded) ac.abort(); }); try { res.json(await hm.dirSlice(req.params.id, { text: String(req.query.path || ''), bases: jsonList(req.query.bases), probe: jsonList(req.query.probe), q: String(req.query.q || ''), kind: String(req.query.kind || 'folder'), press: req.query.press === '1', late: req.query.late === '1' }, { signal: ac.signal })); } catch (e) { res.json({ suggestions: [], error: e.message }); } });
const NOW = Date.now();
app.get('/api/hosts/:id/recent-cwds', (req, res) => res.json({ cwds: [], recent: PC.recentCounts([{ cwd: MAC + '/Projects/website', mtime: NOW / 1000 - 3 * 86400 }, { cwd: MAC + '/Projects/website', mtime: NOW / 1000 - 4 * 86400 }, { cwd: MAC + '/Projects/website', mtime: NOW / 1000 - 5 * 86400 }, { cwd: MAC + '/Downloads', mtime: NOW / 1000 - 7 * 86400 }]) }));
app.locals.getRemoteFs = () => ({ dirSlice: (id, o) => hm.dirSlice(id, o), mkdir: async (id, p) => { fs.mkdirSync(String(p).replace(/^~/, MAC), { recursive: true }); return { success: true }; } });
// B-3b03 (lane hub-loop-stalls): the files router never runs an op in-main — a REAL one-worker pool, as server.js wires one
process.env.VIBESPACE_DIROPS_TEST = '1';   // r4143: ⑱ this hub's PLACED reads — the dir-ops dead-path stand-in (a vs-dead folder's read HELD in the worker until the suite's .go); set before the pool's worker starts
app.locals.safeFs = new (require('../src/safe-fs.js').SafeFs)({ poolSize: 1, name: 'test-path-field-chrome' });
// r4927 (⑪): THIS hub's folder-field collector is made HERE (the route takes the one it finds, src/routes/files.js dirSliceOf) with a
// PLACEABLE clock — null = the real one; leg ⑪ freezes it from the parent's listing to the press, so the parent's re-list after a
// make-folder sits inside LIST_FRESH_MS whatever the runner's speed (the hosted red: that gap fell either side of the 2 s)
let DIR_CLOCK = null;
app.locals._dirSlice = require('../src/server/dir-slice.js').create({ call: (op, payload, opts) => app.locals.safeFs.call(op, payload, opts), now: () => (DIR_CLOCK != null ? DIR_CLOCK : Date.now()) });
// …and the files router behind a switch: ⑪'s red runs a patched copy (the route without the drop), every other leg the real one
const FILES_REAL = require('../src/routes/files.js');
let FILES = FILES_REAL;
// r5671 (⑪b): a PLACED HOLD on the make-folder's own answer — the hub's door counts each make that arrives and holds it until the leg
// lets it go (never a sleep)
const MK_DOOR = { arrived: 0, answered: 0, gate: null, open: () => { } };   // answered: the hub's answers of the held makes, sent (r5715)
MK_DOOR.arm = () => { MK_DOOR.arrived = 0; MK_DOOR.answered = 0; MK_DOOR.gate = new Promise((r) => { MK_DOOR.open = () => { MK_DOOR.gate = null; r(); }; }); };
app.use((req, res, next) => { if (req.method === 'POST' && req.path === '/api/mkdir' && MK_DOOR.gate) { MK_DOOR.arrived++; MK_DOOR.gate.then(() => { res.on('finish', () => { MK_DOOR.answered++; }); next(); }); return; } next(); });
app.use((req, res, next) => FILES(req, res, next));
const D = path.join(TMP, 'www'); fs.mkdirSync(D);
app.use('/static', express.static(D));
app.get('/style.css', (req, res) => res.sendFile(path.join(REPO, 'public/style.css')));
const server = http.createServer(app);
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

/* ── the page: the component + a New-Session-shaped harness ── */
const G = {
  ir: { id: 'g-ir', title: '投资者关系', color: '#2dd4bf', folders: [HOME + '/work/investor-relations'], contextDir: HOME + '/work/investor-relations/共享资料' },
  cd: { id: 'g-cd', title: '算力合同谈判', color: '#f59e0b', folders: [HOME + '/work/compute-deal', 'h-mac::' + MAC + '/Documents/算力合同'], contextDir: null },
  wk: { id: 'g-wk', title: '周报与行政', color: '#3b82f6', folders: [HOME + '/work/weekly-admin'], contextDir: null },
};
const SESS = [];
for (let i = 0; i < 6; i++) SESS.push({ cwd: HOME + '/work/investor-relations', startedAt: NOW - 2 * 3600e3 - i });
for (let i = 0; i < 3; i++) SESS.push({ cwd: HOME + '/work/weekly-admin', startedAt: NOW - 5 * 3600e3 - i });
SESS.push({ cwd: HOME + '/work/payments', startedAt: NOW - 7 * 86400e3 });
fs.writeFileSync(path.join(TMP, 'entry.js'), `
import { pathField, appGroups } from ${JSON.stringify(path.join(REPO, 'src/lib/path-field.js'))};
import { mountsDialog } from ${JSON.stringify(path.join(REPO, 'src/lib/mounts-dialog.js'))};
const G = ${JSON.stringify(G)};
window.__log = [];
window.app = { isMobile: !!window.__phone, sidebar: { _allSessions: ${JSON.stringify(SESS)}, _taskBoardOrder: () => Object.values(G), _taskById: (id) => Object.values(G).find((g) => g.id === id) || null, getTaskColor: (g) => g.color, _folderPaths: (g) => g.folders } };
document.body.innerHTML = '<div class="dialog" id="dlg" style="position:relative;width:640px;margin:20px;padding:16px;display:flex;flex-direction:column;gap:10px">'
  + '<button id="other" type="button">other</button>'
  + '<label><span>主机</span><select id="host"><option value="">本机</option><option value="h-mac">my-mac</option></select></label>'
  + '<label><span>会话名称</span><input id="name" type="text"></label>'
  + '<label><span>工作目录</span><div class="autocomplete-wrapper"><input id="cwd" type="text"></div><div id="cwd-recent" class="cwd-recent"></div></label>'
  + '</div>';
window.sel = [];
const host = document.getElementById('host'), name = document.getElementById('name');
window.pf = pathField(document.getElementById('cwd'), {
  groupsOf: () => appGroups(window.sel), host: () => host.value || null, name: () => name.value, kind: 'folder', chips: true, id: 'harness-cwd',
  createWhen: ${JSON.stringify(zhSays('Create this folder when the session starts'))},
  onCommit: (i) => { window.__log.push({ ev: 'commit', path: i.path, display: i.display, how: i.how, create: i.create, exists: i.exists, base: i.via.base }); window.__tl.push({ t: Math.round(performance.now()), ev: 'commit', how: i.how, display: i.display }); },
});
host.onchange = () => window.pf.refresh();
name.addEventListener('input', () => window.pf.refresh());
document.getElementById('other').addEventListener('click', () => window.__log.push({ ev: 'click-other' }));
// (B-d833, the lane's heavy run at aa84c835c) a TIMELINE the ⑨b chip leg prints, green or red: where focus went, the pointer, the commits
window.__tl = []; const tlOf = (n) => (n && n.nodeType === 1 ? (n.id ? '#' + n.id : String(n.className || n.tagName).split(' ')[0]) : String(n));
for (const t of ['focusin', 'focusout', 'pointerdown', 'pointerup', 'click']) document.addEventListener(t, (e) => window.__tl.push({ t: Math.round(performance.now()), ev: t, at: tlOf(e.target), to: t === 'focusout' || t === 'focusin' ? tlOf(e.relatedTarget) : undefined }), true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.__log.push({ ev: 'esc', prevented: e.defaultPrevented }); });
// ⑨e (A1): a field BUILT over a saved text before it is attached (a form queued behind a dirty one), attached later
window.mkQueued = (v) => { const box = document.createElement('div'); box.id = 'qbox'; const i = document.createElement('input'); i.id = 'queued'; i.type = 'text'; i.value = v; box.appendChild(i); window.qf = pathField(i, { kind: 'folder', id: 'harness-queued' }); window.qbox = box; return true; };
window.attachQueued = () => { document.getElementById('dlg').appendChild(window.qbox); return true; };
// ⑯ (B-5736's follow, 主开发 r1218 5): the REAL mounts dialog with two folder fields on this machine; its Save hands what it took here
window.mkMounts = () => { window.__saved = null; mountsDialog('B-5736', [{ key: 'a', label: 'A', autocomplete: 'local' }, { key: 'b', label: 'B', autocomplete: 'local' }], 'Save', async (vals) => { window.__saved = vals; }, { id: 'b5736-dlg', key: 'b5736' }); return true; };
// ⑰ (B-f3a1): a page that builds many folder fields at once
window.mkMany = (n) => { const box = document.createElement('div'); box.id = 'many'; document.getElementById('dlg').appendChild(box); window.many = []; for (let k = 0; k < n; k++) { const i = document.createElement('input'); i.id = 'many-' + k; i.type = 'text'; box.appendChild(i); window.many.push(pathField(i, { kind: 'folder', id: 'many-' + k })); } return true; };
window.__ready = true;
`);
try { execFileSync(path.join(REPO, 'node_modules/.bin/esbuild'), [path.join(TMP, 'entry.js'), '--bundle', `--outfile=${path.join(D, 'b.js')}`, '--format=iife', '--platform=browser', '--target=es2020', '--log-level=error'], { cwd: REPO, stdio: ['ignore', 'pipe', 'pipe'] }); }
catch (e) { ok('the harness bundle builds (a fresh worktree: `npm run build` once — src/lib/build-version.js is generated)', false, String(e.stderr || e.message).slice(0, 600)); process.exit(1); }
fs.writeFileSync(path.join(D, 't.html'), '<!doctype html><html data-theme="dark" lang="zh"><head><meta charset="utf-8"><link rel="stylesheet" href="/style.css"></head><body><script src="/static/b.js"></script></body></html>');
// ⑱'s PAGE RED (主开发 r4184): the same harness over the component with its rows memo keyed as at the train's tip — on the folders' COUNT
// and the recents' count — the plant made through THE one door for a control's edit (a moved line throws by name)
const PF_FILE = path.join(REPO, 'src/lib/path-field.js'), PF_SRC = fs.readFileSync(PF_FILE, 'utf8');
const PF_TIP = anchored(PF_SRC, 'W.rev || 0, inp.listing.home, inp.recent.map((r) => [r.path, r.count, r.when])', 'Object.keys(inp.listing.dirs).length, inp.recent.length', 'the rows memo keyed on the folders\' count');   // stale-pins: kept — the plant restores the tip's own memo key (the page's red)
ok('CONTROL setup: the plant is where it claims — the rows memo of the copy keys on the folders\' count, its revision gone', PF_TIP !== PF_SRC && gateOf(PF_TIP.includes('inp.bases.map((b) => b.path), Object.keys(inp.listing.dirs).length, inp.recent.length, !!inp.self, dead]')) && !PF_TIP.includes('W.rev || 0, inp.listing.home'));   // stale-pins: kept — the copy holds the tip's key
await require(path.join(REPO, 'node_modules/esbuild')).build({ entryPoints: [path.join(TMP, 'entry.js')], bundle: true, outfile: path.join(D, 'b-tip.js'), format: 'iife', platform: 'browser', target: 'es2020', logLevel: 'error',
  plugins: [{ name: 'memo-at-tip', setup(b) { b.onLoad({ filter: /src[\\/]lib[\\/]path-field\.js$/ }, () => ({ contents: PF_TIP, loader: 'js', resolveDir: path.dirname(PF_FILE) })); } }] });
fs.writeFileSync(path.join(D, 't-tip.html'), '<!doctype html><html data-theme="dark" lang="zh"><head><meta charset="utf-8"><link rel="stylesheet" href="/style.css"></head><body><script src="/static/b-tip.js"></script></body></html>');
// r5671 (⑪b): THE RELEASE's PICKER in a page of its own — its press commits the selection as it stands, and its make selects the made
// folder only after the PARENT's re-listing returned (two anchored edits back to 6b620ab1f's behaviour; every anchor is code alone)
const PF_REL5671 = anchored(anchored(PF_SRC,
  'if (making && K.acts === makingAt) {', 'if (false) {',
  'test-path-field-chrome ⑪b the release: a press commits the selection as it stands'),
  '        const W = world(hk()), Lw = W.L;\n',
  '        K.open.add(dir); await listNode(dir); select(np); return { ok: true, path: np };\n',
  'test-path-field-chrome ⑪b the release: the made folder selected after the parent\'s re-listing');
const pageOf = async (name, src, plugin) => {
  await require(path.join(REPO, 'node_modules/esbuild')).build({ entryPoints: [path.join(TMP, 'entry.js')], bundle: true, outfile: path.join(D, `b-${name}.js`), format: 'iife', platform: 'browser', target: 'es2020', logLevel: 'error',
    plugins: [{ name: plugin, setup(b) { b.onLoad({ filter: /src[\\/]lib[\\/]path-field\.js$/ }, () => ({ contents: src, loader: 'js', resolveDir: path.dirname(PF_FILE) })); } }] });
  fs.writeFileSync(path.join(D, `t-${name}.html`), `<!doctype html><html data-theme="dark" lang="zh"><head><meta charset="utf-8"><link rel="stylesheet" href="/style.css"></head><body><script src="/static/b-${name}.js"></script></body></html>`);
};
await pageOf('rel5671', PF_REL5671, 'picker-at-release');
const PF_NOLIVE5671 = anchored(PF_SRC, "if (typeof shell.live === 'function' && !shell.live()) return;", '',
  'test-path-field-chrome ⑪b (d): the waiting press commits after a Cancel');
await pageOf('nolive5671', PF_NOLIVE5671, 'picker-no-live-guard');
// r5715 (⑪b e–j): 6e38d5a67's PICKER (this unit's first commit) — the make's answer and a waiting press take the made folder whatever the
// person chose meanwhile, a failed make is said only in its own box, a second name is dropped unsaid, the waiting press shows nothing,
// the mark leaves the world's revision as it was (anchored edits back to its lines, each anchor code alone)
const PF_TIP5671 = [
  ['if (making && K.acts === makingAt) {', 'if (making) {', 'every press waits on a make out'],
  ['        if (K.acts !== at) return;\n', '', 'a waiting press takes the made folder whatever was chosen meanwhile'],
  ['if (K.acts === at) {', 'if (true) {', 'the make\'s answer selects the made folder whatever was chosen meanwhile'],
  ["if (!m2) { showToast(words, { type: 'error' }); return; }", 'if (!m2) return;', 'a make\'s words only in its own box'],
  ['nm && nm !== makingName', 'false', 'a second name dropped unsaid'],
  ['\n        moved(W);\n', '\n', 'the mark without the world\'s revision'],
  ['K.wait = at; ', '', 'the waiting press shows nothing'],
].reduce((src, [from, to, what]) => anchored(src, from, to, `test-path-field-chrome ⑪b 6e38d5a67: ${what}`), PF_SRC);
await pageOf('tip5671', PF_TIP5671, 'picker-at-6e38d5a67');
// r5728 (⑪b k): the person's selection count WITHOUT its guard (7b8ca341a's) — a click on the folder already selected counts as an act
const PF_NOGUARD5728 = anchored(PF_SRC, 'const choose = (p) => { if (p !== K.sel) K.acts++; return select(p); };', 'const choose = (p) => { K.acts++; return select(p); };',   // stale-pins: kept — the plant restores 7b8ca341a's count, every click an act (the page's red)
  'test-path-field-chrome ⑪b (k): every click an act, the selected folder\'s too');
await pageOf('noguard5728', PF_NOGUARD5728, 'picker-acts-unguarded');
// B-0a7f (主开发 r6136): THE RELEASE's DRAWS — the whole picker re-made by every late draw (the typed name dropped), the search box focused at
// the opening's end whatever the person did (three anchored edits back to 2.369.425's lines; each anchor code alone)
const PF_REL0A7F = [
  ["const draw = () => { const sc = treeEl.scrollTop; treeEl.innerHTML = treeHTML(); treeEl.scrollTop = sc; const typed = rightEl.querySelector('.pf-mk-name')?.value || ''; rightEl.innerHTML = rightHTML(); if (typed) { const j = rightEl.querySelector('.pf-mk-name'); if (j) j.value = typed; } footEl.innerHTML = footHTML(); };",
    "const draw = () => { const sc = treeEl.scrollTop; treeEl.innerHTML = treeHTML(); treeEl.scrollTop = sc; rightEl.innerHTML = rightHTML(); footEl.innerHTML = footHTML(); };", 'a draw drops the typed name'],
  ["const drawLate = () => { if (typingIn()) { drawTree(); footEl.innerHTML = footHTML(); } else draw(); };", 'const drawLate = () => draw();', 'a late draw re-makes the whole picker'],
  ['if (!acted && !typingIn()) qIn.focus();', 'qIn.focus();', 'the opening\'s end takes the focus'],
].reduce((src, [from, to, what]) => anchored(src, from, to, `test-path-field-chrome B-0a7f the release: ${what}`), PF_SRC);
await pageOf('rel0a7f', PF_REL0A7F, 'picker-late-draws-at-release');
// ⑪c: the tree WITHOUT its place for a folder outside home, and without the way's own step (a dot-folder the box holds is then not drawn)
const PF_NOPLACE = [
  ['if (top) s += ', 'if (false) s += ', 'no place for a folder outside home'],
  ['const steps = [at, K.sel].map((f) => stepTo(f, p))', 'const steps = [].map((f) => stepTo(f, p))', 'the steps of the way not drawn'],
  ['.map((k) => toTilde(L().home, joinPath(p, k)));', '.map((k) => joinPath(p, k));', 'the home folder by another name in the one above it'],
].reduce((src, [from, to, what]) => anchored(src, from, to, `test-path-field-chrome ⑪c: ${what}`), PF_SRC);
await pageOf('noplace', PF_NOPLACE, 'picker-tree-without-the-place');
// …and the tree as it is now but for two: what lies in a dot-folder on show, and the step to the folder chosen since the opening
const PF_NOSTEP = [
  [' || inDot(k, p)', '', 'nothing in a dot-folder drawn'],
  ['const steps = [at, K.sel].map(', 'const steps = [at].map(', 'no step to the chosen folder'],
].reduce((src, [from, to, what]) => anchored(src, from, to, `test-path-field-chrome ⑪c: ${what}`), PF_SRC);
await pageOf('nostep', PF_NOSTEP, 'picker-tree-without-the-chosen-step');
// B-08d5: the field's laws and their RED CONTROLS are the PURE model's (src/path-field-model.js, scripts/test-path-field-model.mjs — its
// table and its seeded law); this suite's legs prove the field is WIRED to it (the events it sends, the effects it performs)

/* ── chrome ── */
const CDP_PORT = await freePort();
chrome = spawn(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1100,900', '--password-store=basic', `--user-data-dir=${PROFILE}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), DBUS_SESSION_BUS_ADDRESS: '' } });
const WebSocket = require('ws');
let target = null;
for (let i = 0; i < 80 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((t) => t.type === 'page'); } catch { } if (!target) await sleep(250); }
if (!target) { ok('chrome answered on its debugging port', false); process.exit(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 << 20 });
await new Promise((r, j) => { ws.on('open', r); setTimeout(() => j(new Error(`CDP: the page's socket did not open within ${60e3 / 1000} s`)), 60e3).unref(); });   // r8987: bounded too
let seq = 0; const pend = new Map(); const errors = [];
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text); });
// r8987: EVERY CDP call bounded — a reply that never comes ends that call by its own name (CDP_MS), never the suite's 900 s
const CDP_MS = 60e3;
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; const tm = setTimeout(() => { pend.delete(id); rej(new Error(`CDP ${method}: no reply within ${CDP_MS / 1000} s`)); }, CDP_MS); pend.set(id, (m) => { clearTimeout(tm); if (m.error) rej(new Error(m.error.message)); else res(m.result); }); try { ws.send(JSON.stringify({ id, method, params })); } catch (e) { clearTimeout(tm); pend.delete(id); rej(e); } });
const ev = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const until = async (expr, ms = 5000) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = typeof expr === 'function' ? await expr() : await ev(expr); if (v) return v; } catch { } await sleep(60); } return v; };
await cdp('Page.enable'); await cdp('Runtime.enable');
// the §47 idiom (no app boots here — the page is a bare bundle — but one rule for every chrome suite) + the owner's language
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('vibespace.lang', 'zh'); } catch {}" });
const load = async (phone = false, page = 't.html') => {
  await cdp('Emulation.setDeviceMetricsOverride', phone ? { width: 390, height: 844, deviceScaleFactor: 1, mobile: true } : { width: 1100, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.navigate', { url: BASE + '/static/' + page + (phone ? '#phone' : '') });
  await until('window.__ready === true', 8000);
  if (phone) await ev('window.app.isMobile = true');
};
const center = async (sel) => ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.left + Math.min(r.width / 2, 40), y: r.top + r.height / 2 }; })()`);
const press = async (sel) => { const { x, y } = await center(sel); await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await sleep(30); await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); };
const KEYS = { Enter: 13, Tab: 9, Escape: 27, ArrowDown: 40, ArrowUp: 38 };
const key = async (k, extra = {}) => { const vk = KEYS[k]; await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, ...extra }); if (k === 'Enter') await cdp('Input.dispatchKeyEvent', { type: 'char', key: k, text: '\r', windowsVirtualKeyCode: 13, ...extra }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, ...extra }); };
const type = async (text) => { await cdp('Input.insertText', { text }); };
const listOpen = () => ev(`(() => { const l = document.querySelector('.pf-list'); return !!l && !l.hidden && l.getBoundingClientRect().height > 0; })()`);
const rows = () => ev(`[...document.querySelectorAll('.pf-list .pf-item')].map((r) => ({ path: r.querySelector('.pf-path').textContent.replace(/^\\u200e/, ''), chips: [...r.querySelectorAll('.pf-chip')].map((c) => c.textContent), absent: r.classList.contains('absent'), active: r.classList.contains('active') }))`);
const secs = () => ev(`[...document.querySelectorAll('.pf-list .pf-sec')].map((s) => s.textContent)`);
const under = () => ev(`document.querySelector('.pf-under').innerText`);
const cwd = () => ev(`document.getElementById('cwd').value`);
const log = () => ev('window.__log');
const reset = async () => { await ev(`window.__log.length = 0; window.sel = []; document.getElementById('host').value = ''; document.getElementById('name').value = ''; window.pf.set('', { commit: false }); window.pf.close(); document.getElementById('other').focus(); true`); await sleep(80); };
const clear = async () => { await ev(`(() => { const i = document.getElementById('cwd'); i.focus(); i.select(); return true; })()`); await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 }); };
const SHOTS = process.env.PF_SHOT_DIR || null;
const shot = async (name) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); const s = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(s.data, 'base64')); };

await load();

console.log('── ① the list never pops by itself ──');
{
  await ev(`document.getElementById('cwd').focus(); true`);
  await sleep(400);
  ok('a programmatic focus (a dialog opening) does NOT open the list', !(await listOpen()), null);
  await press('#cwd');
  ok('a press on the field opens it', verdictOf(await until(listOpen, 3000)), null);
  await key('Escape'); await reset();
  await ev(`document.getElementById('name').focus(); true`);
  await key('Tab');
  ok('a Tab INTO the field opens it', (gateOf(await until(`document.activeElement.id === 'cwd'`, 2000))) && (verdictOf(await until(listOpen, 3000))), await ev('document.activeElement.id'));
  await key('Escape'); await reset();
  await ev(`document.getElementById('cwd').focus(); true`); await sleep(150);
  await key('ArrowDown');
  ok('↓ opens it', verdictOf(await until(listOpen, 3000)), null);
  const s = await until(async () => { const x = await secs(); return x.length ? x : null; }, 4000);
  ok('…empty: ① the groups\' folders, ③ recent (with counts), in zh', gateOf(Array.isArray(s)) && s[0] === '① 任务组文件夹' && verdictOf(s.some((t) => t.startsWith('③ 最近'))), s);
  const r = await rows();
  ok('…the recent ~/work/investor-relations says «6 个会话 · 2 小时前»… ① first as a Task Group folder', verdictOf(r.some((x) => x.path === '~/work/investor-relations' && x.chips.some((c) => /任务组 · 投资者关系/.test(c)))), r.slice(0, 6));
  await shot('01-empty-open');
  await key('Escape'); await reset();
  await ev(`document.getElementById('cwd').focus(); true`);
  await type('w');
  ok('typing opens it', verdictOf(await until(listOpen, 3000)), null);
  await key('Escape'); await reset();
}

console.log('\n── ② fuzzy over the whole path + ↓ Enter picks ──');
{
  await ev(`document.getElementById('cwd').focus(); true`);
  await type('ir q3');
  const top = await until(async () => { const r = await rows(); return r.length && r[0].path === '~/work/investor-relations/Q3-董事会材料' ? r : null; }, 5000);
  ok('`ir q3` → ~/work/investor-relations/Q3-董事会材料 first, with its rule chip 片段前缀', !!top && verdictOf(top[0].chips.includes('片段前缀')), top || (await rows()));
  await shot('02-fuzzy');
  await key('ArrowDown'); await key('Enter');
  const c = await until(async () => (await log()).find((x) => x.ev === 'commit'), 4000);
  ok('↓ Enter picks it: the field shows the ~/ form, the commit carries the absolute path (how pick)', (await cwd()) === '~/work/investor-relations/Q3-董事会材料' && gateOf(c) && c.path === HOME + '/work/investor-relations/Q3-董事会材料' && c.how === 'pick', [await cwd(), c]);
  ok('…and the list closed', !(await listOpen()), null);
  await reset();
}

console.log('\n── ③ Tab completes INTO a folder ──');
{
  await ev(`document.getElementById('cwd').focus(); true`);
  await type('~/work/pa');
  await until(async () => (await rows()).some((r) => r.path === '~/work/payments'), 4000);
  await key('Tab');
  ok('Tab: ~/work/pa → ~/work/payments/ (the focus stays)', (gateOf(await until(async () => (await cwd()) === '~/work/payments/', 3000))) && (await ev(`document.activeElement.id`)) === 'cwd', await cwd());
  const inside = await until(async () => { const r = await rows(); return r.some((x) => x.path === '~/work/payments/发票') ? r : null; }, 4000);
  ok('…and the list shows what is inside it', !!inside, inside || (await rows()));
  await key('Escape'); await reset();
}

console.log('\n── ④ Esc ──');
{
  await press('#cwd'); await until(listOpen, 3000);
  await key('Escape');
  const l = await log();
  ok('Esc with the list open closes it and is defaultPrevented (the dialog\'s own Esc stays)', !(await listOpen()) && verdictOf(l.some((x) => x.ev === 'esc' && x.prevented === true)), l);
  await ev('window.__log.length = 0');
  await key('Escape');
  ok('the list closed, Esc is not touched', verdictOf((await log()).some((x) => x.ev === 'esc' && x.prevented === false)), await log());
  await reset();
}

console.log('\n── ⑤ BLUR COMMITS (a relative path, the selected group\'s folder first) ──');
{
  await ev(`window.sel = ['g-ir']; window.pf.refresh(); true`);
  await press('#cwd');
  await type('Q3-董事会材料');
  await until(async () => /投资者关系/.test(await under()), 4000);
  const line = await under();
  ok('the line: = ~/work/investor-relations/Q3-董事会材料 · 相对任务组「投资者关系」', gateOf(/= ~\/work\/investor-relations\/Q3-董事会材料/.test(line)) && verdictOf(new RegExp(String.raw`相对${zhLike('Task Group «{group}»', { as: { group: '投资者关系' } }).source}`).test(line)), line);
  await press('#other');
  const c = await until(async () => (await log()).find((x) => x.ev === 'commit'), 4000);
  ok('leaving the field commits it (how blur), the text kept as typed', gateOf(c) && c.how === 'blur' && c.path === HOME + '/work/investor-relations/Q3-董事会材料' && (await cwd()) === 'Q3-董事会材料', [c, await cwd()]);
  await reset();
}

console.log('\n── ⑥ 「未生效：…」 ──');
{
  await press('#cwd');
  await type('zzq qqz');
  await sleep(400);
  await press('#other');
  const u = await until(async () => { const t = await under(); return /未生效/.test(t) ? t : null; }, 4000);
  ok('a few letters with no path, left: 「未生效：…」 said, the text stays, nothing committed', !!u && gateOf(/不是一个路径/.test(u)) && (await cwd()) === 'zzq qqz' && !(await log()).some((x) => x.ev === 'commit') && (await ev('window.pf.verdict().status')) === 'unresolved', [u, await cwd(), await log()]);
  await shot('06-unresolved');
  await clear(); await type('ir q3'); await sleep(500);
  await press('#other');
  await until(async () => /未生效/.test(await under()), 4000);
  ok('`ir q3` left: 未生效 + 「用第一名 …」', verdictOf(await ev(`!!document.querySelector('.pf-under .pf-best')`)), await under());
  await press('.pf-under .pf-best');
  const c = await until(async () => (await log()).find((x) => x.ev === 'commit'), 4000);
  ok('「用第一名」 commits the best one', gateOf(c) && c.path === HOME + '/work/investor-relations/Q3-董事会材料', c);
  await reset();
}

console.log('\n── ⑦ the commit waits past pointer-up ──');
{
  await press('#cwd');
  await type('~/work/contracts');
  await sleep(350);
  await press('#other');
  await until(async () => (await log()).some((x) => x.ev === 'commit'), 4000);
  const order = (await log()).map((x) => x.ev);
  ok('a press on another button: ITS click lands first, then the commit', order.indexOf('click-other') >= 0 && order.indexOf('click-other') < order.indexOf('commit'), order);
  await reset();
}

console.log('\n── ⑧ «不存在 — 创建？» ──');
{
  await press('#cwd');
  await type('~/work/新项目');
  await until(async () => /不存在 — 创建？/.test(await under()), 4000);
  await press('#other');
  const u = await until(async () => { const t = await under(); return /未生效/.test(t) ? t : null; }, 4000);
  ok('a missing folder, left without the tick: not taken, 未生效 says tick 「创建会话时新建这个文件夹」', !!u && gateOf(zhLike('{path} does not exist — tick «{create}» and leave the field, or pick another.', { as: { create: zhSays('Create this folder when the session starts') } }).test(u)) && !(await log()).some((x) => x.ev === 'commit'), u);
  await press('.pf-under input[data-act="tick"]');
  const c = await until(async () => (await log()).find((x) => x.ev === 'commit'), 4000);
  ok('ticked ⇒ committed with create (exists false)', gateOf(c) && c.create === true && c.exists === false && c.path === HOME + '/work/新项目', c);
  ok('ensure() makes it on disk', (await ev('window.pf.ensure()')) === true && verdictOf(fs.existsSync(path.join(HOME, 'work/新项目'))), fs.existsSync(path.join(HOME, 'work/新项目')));
  await reset();
  // B-ckpt61 (leg 8 as ruled — the ui-needs-a-button chain gave a missing PARENT its create tick, b2f2399c7): the missing parent is
  // SAID and the tick is OFFERED, and the create then makes BOTH levels (read back from the disk); the line waited for, never a sleep.
  // Typed as a person types: a letter that is no path first, then the path (before B-f3a1 the field kept the first half's tick across
  // set(''): this letter ended it — ⑧c below now proves the tick never carries)
  await press('#cwd'); await type('x'); await clear(); await type('~/nope/x');
  const u2 = await until(async () => { const t = await under(); return /上一级 ~\/nope 也不存在/.test(t) ? t : null; }, 4000);
  ok('its parent missing ⇒ said, AND the create tick offered (not ticked)', !!u2 && (verdictOf(await ev(`!!document.querySelector('.pf-under input[data-act="tick"]') && !document.querySelector('.pf-under input[data-act="tick"]').checked`))), u2 || (await under()));
  ok('before the tick neither level is on the disk (the read-back below is the create\'s own)', !fs.existsSync(path.join(HOME, 'nope')), fs.existsSync(path.join(HOME, 'nope')));
  await press('#other');
  const un = await until(async () => { const t = await under(); return /未生效/.test(t) ? t : null; }, 4000);
  ok('left without the tick: not taken (未生效), nothing committed', !!un && !(await log()).some((x) => x.ev === 'commit'), un || (await under()));
  await press('.pf-under input[data-act="tick"]');
  const cn = await until(async () => (await log()).find((x) => x.ev === 'commit'), 4000);
  const madeBoth = !!cn && cn.create === true && cn.path === HOME + '/nope/x' && (await ev('window.pf.ensure()')) === true && fs.existsSync(path.join(HOME, 'nope', 'x')) && fs.statSync(path.join(HOME, 'nope')).isDirectory();
  ok('ticked ⇒ committed with create, and ensure() makes BOTH levels on the disk (read back)', verdictOf(madeBoth), { cn, nope: fs.existsSync(path.join(HOME, 'nope')), x: fs.existsSync(path.join(HOME, 'nope', 'x')) });
  await reset();
}

console.log('\n── ⑧c THE TICK BELONGS TO THE PATH IT WAS GIVEN FOR (B-f3a1): a road that moves the path drops it — the person is asked again ──');
{
  const BOX = `(() => { const b = document.querySelector('.pf-under input[data-act="tick"]'); return b ? (b.checked ? 'checked' : 'unchecked') : 'none'; })()`;
  // the scene's own start, as ⑧ proves it: a missing folder typed, left (未生效), its «create» TICKED — committed with create (the
  // tick TAKEN); the log cleared after, so a road's own commit is the only one read
  const tickOn = async (text, sel = []) => {
    await reset(); await ev(`window.sel = ${JSON.stringify(sel)}; window.pf.refresh(); true`);
    await press('#cwd'); await type(text);
    const said = await until(async () => /不存在 — 创建？/.test(await under()), 4000);
    await press('#other');
    await until(async () => /未生效/.test(await under()), 4000);
    await press('.pf-under input[data-act="tick"]');
    const taken = await until(async () => (await log()).find((x) => x.ev === 'commit' && x.create === true), 4000);
    await ev('window.__log.length = 0; true');
    return !!said && !!taken;
  };
  const boxOnce = async (re) => { await until(async () => re.test(await under()) && (await ev(BOX)) !== 'none', 4000); return { box: await ev(BOX), line: await under() }; };
  const takes = () => ev(`window.pf.commit().then((i) => (i ? { create: !!i.create, display: i.display } : null))`);
  // road 1 — a set from outside to another missing path: the box unchecked, and a commit takes nothing (the tick did not carry)
  const g1 = await tickOn('~/work/勾选甲');
  await ev(`window.pf.set('~/work/另一个乙', { commit: false }); true`);
  const r1 = await boxOnce(/另一个乙/), c1 = await takes();
  ok('⑧c a set from outside to another missing path: the tick given for «勾选甲» is GONE — the box unchecked, a commit takes nothing', gateOf(g1) && r1.box === 'unchecked' && c1 === null, { g1, r1, c1 });
  // road 2 — typing more, then back to the SAME text: gone for good (asked again), never brought back
  const g2 = await tickOn('~/work/勾选丙');
  await ev(`(() => { const i = document.getElementById('cwd'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); return true; })()`);
  await type('丁');
  const r2a = await boxOnce(/勾选丙丁/);
  await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 });
  await until(async () => (await ev(`document.getElementById('cwd').value`)) === '~/work/勾选丙', 3000);
  const r2b = await boxOnce(/勾选丙(?!丁)/);
  ok('⑧c typing another text drops the tick, and typing back to the ticked text does NOT bring it back — the person is asked again', gateOf(g2) && r2a.box === 'unchecked' && r2b.box === 'unchecked', { g2, r2a, r2b });
  // road 3 — a RELATIVE text, then a Task Group change and the door's refresh: the same words, another folder — the tick is gone
  const g3 = await tickOn('./勾选新文件夹', ['g-ir']);
  await ev(`window.sel = ['g-wk']; window.pf.refresh(); true`);
  const r3 = await boxOnce(/weekly-admin|周报与行政/);
  ok('⑧c a relative text ticked under «投资者关系», then the Task Group changed (a refresh): another folder under the same words — the tick is GONE', gateOf(g3) && r3.box === 'unchecked', { g3, r3 });
  // road 3b — an ABSOLUTE text ticked, then a Task Group picked: the SAME folder — the tick STAYS (New Session J5's shape)
  const g3b = await tickOn('~/work/勾选己');
  await ev(`window.sel = ['g-ir']; window.pf.refresh(); true`);
  const r3b = await boxOnce(/勾选己/), c3b = await takes();
  ok('⑧c an absolute («~») text ticked, then a Task Group picked: the same folder — the tick STAYS and a commit takes it with create', gateOf(g3b) && r3b.box === 'checked' && !!c3b && c3b.create === true, { g3b, r3b, c3b });
  // road 4 — a chip that is not «new» (an existing folder): committed as itself, never with the create the other path was given
  const g4 = await tickOn('~/work/勾选戊', ['g-ir']);
  const chip = await ev(`(() => { const c = [...document.querySelectorAll('#cwd-recent button.cwd-recent-chip')].find((b) => !b.dataset.new && !b.classList.contains('cwd-name-chip')); if (!c) return null; c.id = 'f3a1-chip'; return c.dataset.path || c.textContent; })()`);
  if (chip) await press('#f3a1-chip');
  const c4 = chip ? await until(async () => (await log()).find((x) => x.ev === 'commit'), 4000) : null;
  ok('⑧c a chip that is not «new» picked after the tick: committed as that folder with NO create (the tick was another path\'s)', gateOf(g4) && !!chip && !!c4 && c4.create !== true && (await ev(BOX)) !== 'checked', { g4, chip, c4 });
  await reset();
}

console.log('\n── ⑧b the door refreshes a closed field (the name typed, the machine changed): its answer stands (B-ckpt61 MUST) ──');
{
  // the coordinator's scene: a folder that does not exist, ticked, then the session's NAME typed — the door calls refresh() on every
  // keystroke with the field closed. THE LAW: the pending words only while an ask is really out — the missing line and its tick
  // stand; a machine change asks again and the answer lands (the model's refresh rows; their controls are the model's)
  const scene = async (page) => {
    await load(false, page);
    await press('#cwd'); await type('~/work/新项目3');
    // (2.369.413's hosted red, placed: the tick was pressed while the list was OPEN and a reply could still repaint the line — it never
    // TOOK. THE LAW: press only on a SETTLED line, the list closed — as ⑧ does — and start from a tick PROVEN taken)
    const said = await until(async () => /不存在 — 创建？/.test(await under()) && !(await ev(`!!document.querySelector('.path-field')?.dataset.pending`)), 6000);
    await press('#other');   // left: the list closes (the commit refused without the tick: «未生效»), the line settles
    await until(async () => /未生效/.test(await under()), 6000);
    const tickOn = () => ev(`!!document.querySelector('.pf-under input[data-act="tick"]')?.checked`);
    await press('.pf-under input[data-act="tick"]');
    const taken = await until(async () => (await tickOn()) && (await log()).some((x) => x.ev === 'commit' && x.create === true), 6000);
    await press('#name');
    for (const ch of ['周', '报', '3']) { await type(ch); await sleep(60); }
    const stands = await until(async () => /不存在 — 创建？/.test(await under()) && (await tickOn()), 5000);
    const after = { line: await under(), tick: await tickOn(), status: await ev('window.pf.verdict().status') };
    const remote0 = await ev(`performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/hosts/h-mac/dir-complete')).length`);
    await ev(`(() => { const h = document.getElementById('host'); h.value = 'h-mac'; h.dispatchEvent(new Event('change')); return true; })()`);
    const machine = await until(async () => (await ev(`performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/hosts/h-mac/dir-complete')).length`)) > remote0 && !zhLike('Asking the machine…').test(await under()), 8000);
    const onMac = await under();
    await ev(`(() => { const h = document.getElementById('host'); h.value = ''; h.dispatchEvent(new Event('change')); return true; })()`);
    return { said: !!said, taken: !!taken, stands: !!stands, after, machine: !!machine, onMac };
  };
  const now = await scene('t.html');
  ok('⑧b the scene\'s own start: the tick TAKEN — the box reads checked and the commit with create is in the log — before the name is typed (else the legs below prove nothing)', gateOf(now.said) && verdictOf(now.taken), now);
  ok('⑧b a missing folder ticked, then the name typed (refresh() per keystroke, the field closed): the line still says «不存在 — 创建？» with its tick checked, never «正在问这台机器…» (the coordinator\'s MUST)', gateOf(now.said) && gateOf(now.stands) && now.after.status === 'missing' && !zhLike('Asking the machine…').test(now.after.line), now);
  ok('⑧b …the machine changed (refresh() with the field closed): the field ASKS that machine and its answer lands — the pending words never stay with no ask out', gateOf(now.machine) && !zhLike('Asking the machine…').test(now.onMac), now);
  // THE WIRING (主开发's MUST 1 on 9daebd507 — the page never sent the model «closed», so after one touch it held the list open for good
  // and every refresh asked at once): typed, then LEFT (the blur closes the list: the model hears «closed»), then the door's refresh
  // with the list closed asks NOTHING — the answer stands. Its control is the model suite's event census (the wiring without «closed»)
  {
    await load();
    const T8 = '~/work/新项目5';
    const asks8 = () => ev(`performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/dir-complete?path=' + encodeURIComponent(${JSON.stringify(T8)}) + '&')).length`);
    await press('#cwd'); await type(T8);
    const answered = await until(async () => /不存在/.test(await under()), 6000);
    await press('#other');   // left: the list closes, the commit is judged (no tick: «未生效»)
    await until(async () => /未生效/.test(await under()), 6000);
    const n0 = await asks8();
    for (let i = 0; i < 3; i++) { await ev('window.pf.refresh(); true'); await sleep(200); }
    await sleep(800);
    const n1 = await asks8();
    ok('⑧b WIRED: typed, left (the list closed), then three refreshes with the list closed — NOTHING asked (the answer stands)', !!answered && n0 >= 1 && n1 === n0, { answered, n0, n1, line: await under() });
  }
  // (2.369.413's hosted red, placed: the fresh page this scene leaves had NO HOME read yet — every group row showed a raw absolute path and
  // the legs after it, which find rows by their ~ form, found nothing. THE LAW: a scene that reloads the page restores what the later legs
  // stand on — the home read by one answered ask, then the field reset)
  await load();
  await ev(`window.pf.set(${JSON.stringify(HOME + '/work')}, { commit: false }); true`);
  const homed = await until(async () => /= ~\/work/.test(await under()), 6000);
  await reset();
  ok('⑧b …the page it reloads is left as the legs after it stand on: the home read (the line says «= ~/work»), the field reset', !!homed, await under());
}

console.log('\n── ⑨ two Task Groups + a name ⇒ one 新建 per group ──');
{
  await ev(`window.sel = ['g-ir', 'g-cd']; document.getElementById('name').value = 'payments'; window.pf.refresh(); true`);
  await ev(`document.getElementById('cwd').focus(); true`); await key('ArrowDown');
  const r2 = await until(async () => { const r = await rows(); const i = r.findIndex((x) => x.path === '~/payments'); return i > 0 ? r : null; }, 5000);
  const seq2 = (r2 || []).map((x) => x.path);
  const a = seq2.indexOf('~/work/payments'), b = seq2.indexOf('~/work/investor-relations/payments'), c = seq2.indexOf('~/work/compute-deal/payments'), d = seq2.indexOf('~/payments');
  ok('② = the same-name folder, <IR>/payments, <算力>/payments, ~/payments — selection order', a >= 0 && a < b && b < c && c < d, seq2);
  ok('…the 新建 rows say 新建 + 任务组「X」', gateOf((r2 || []).find((x) => x.path === '~/work/compute-deal/payments')?.chips.join('|').includes('新建')) && verdictOf((r2 || []).find((x) => x.path === '~/work/compute-deal/payments')?.chips.some((t) => t.includes(zhSays('Task Group «{group}»', { group: '算力合同谈判' })))), r2);
  const chips = await ev(`[...document.querySelectorAll('#cwd-recent .cwd-name-chip')].map((c) => c.textContent)`);
  ok('the chips row under the field: one name chip per selected group + home', chips.length === 3 && gateOf(/investor-relations\/payments/.test(chips[0])) && gateOf(/compute-deal\/payments/.test(chips[1])) && verdictOf(/~\/payments/.test(chips[2])), chips);
  await shot('09-two-groups');
  await key('Escape'); await reset();
}

console.log('\n── ⑨b setDerived + the live 由名字 chips (lane new-session-group-folder-link) ──');
{
  await load();
  const homeFolders = () => ev(`performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/home-folders')).length`);
  ok('a field built while the page boots asks nothing for its chips row (it paints on refresh())', (await homeFolders()) === 0, await homeFolders());
  await ev('window.pf.refresh(); true');
  ok('CONTROL: refresh() paints it (the home\'s folders asked once)', verdictOf(await until(async () => (await homeFolders()) >= 1, 3000)), await homeFolders());
  const IR = HOME + '/work/investor-relations';
  // B-ckpt61 (the block's hosted red, both tries): THE STALL PLACED in the listing's reply (the suite's own server holds
  // /api/dir-complete) — while the machine has not answered for the text, the line says the pending words (LAW 1): no «不存在», no
  // raw absolute path, no create tick. Then THE LEG'S LAW: it waits for the machine's FULL reply (a dir-complete reply landed after
  // the set, the field no longer pending) before it judges, and prints the field's state when it fails
  const dirReplies = () => ev(`performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/dir-complete')).length`);
  const pfState = () => ev(`(() => { const w = document.querySelector('.path-field'); return { line: document.querySelector('.pf-under').innerText, pending: !!(w && w.dataset.pending), state: w && w.dataset.state, verdict: window.pf.verdict(), dirReplies: performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/dir-complete')).length }; })()`);
  const held = holdPath('/api/dir-complete'), before = await dirReplies();
  await ev(`window.sel = ['g-ir']; window.pf.refresh(); window.pf.setDerived(${JSON.stringify(IR)}, { note: ${JSON.stringify(zhSays('(from Task Group «{name}»)', { name: '投资者关系' }))} }); true`);
  const askedOut = await until(() => ev(`!!document.querySelector('.path-field')?.dataset.pending`), 8000);   // the field's ask is out — held
  const during = await pfState(), tickDuring = await ev(`!!document.querySelector('.pf-under input[data-act="tick"]')`);
  ok('⑨b HELD (the stall placed in the listing\'s reply): the line says «正在问这台机器…» — no «不存在», no raw absolute path, no create tick (LAW 1)', !!askedOut && gateOf(zhLike('Asking the machine…').test(during.line)) && !/不存在/.test(during.line) && !during.line.includes(HOME) && !tickDuring, { askedOut, during, tickDuring });
  held.open();
  const landed = await until(async () => (await dirReplies()) > before && !(await ev(`!!document.querySelector('.path-field')?.dataset.pending`)), 30000);
  const u1 = await under();
  ok('setDerived fills the field and its line says «= ~/work/investor-relations（来自任务组「投资者关系」）» with its facts — judged once the machine answered', (await cwd()) === IR && !!landed && gateOf(u1.includes(`= ~/work/investor-relations${zhSays('(from Task Group «{name}»)', { name: '投资者关系' })}`)) && verdictOf(u1.includes('个文件')), { line: u1, landed: !!landed, state: await pfState() });   // (B-d833: the field's state printed whole, green or red)
  ok('…the list did not pop, nothing was committed', !(await listOpen()) && !(await log()).some((x) => x.ev === 'commit'), await log());
  const c1 = await ev('window.pf.commit().then((i) => i && { path: i.path, derived: i.derived, how: i.how })');
  ok('a commit of that untouched text says derived: true', !!c1 && c1.derived === true && c1.path === IR, c1);
  await press('#cwd'); await ev(`(() => { const i = document.getElementById('cwd'); i.setSelectionRange(i.value.length, i.value.length); return true; })()`);
  await type('/草稿'); await sleep(450);
  const u2 = await under();
  const c2 = await ev('window.pf.commit().then((i) => i && { path: i.path, derived: i.derived })');
  ok('the person types on ⇒ the note is gone and the commit is theirs (derived: false)', !u2.includes('来自任务组') && !!c2 && c2.derived === false && c2.path === IR + '/草稿', { u2, c2 });
  await key('Escape');
  await ev(`window.pf.setDerived(${JSON.stringify(IR)}, { note: 'n' }); window.pf.set(${JSON.stringify(IR)}, { commit: false }); true`);
  const c3 = await ev('window.pf.commit().then((i) => i && i.derived)');
  ok('set() from outside (a chip, a restore) ends it too — the same text, now the person\'s', c3 === false, c3);
  // the 由名字 chips under the field follow the name as it is typed
  const nameChips = () => ev(`[...document.querySelectorAll('#cwd-recent .cwd-name-chip')].map((c) => ({ path: c.dataset.path, isNew: c.dataset.new === '1', text: c.textContent }))`);
  ok('the name empty ⇒ no 由名字 chip', (await nameChips()).length === 0, await nameChips());
  await ev(`window.__tl.length = 0; window.__tl.push({ t: Math.round(performance.now()), ev: 'mark', what: 'the name field takes focus', box: document.getElementById('cwd').value, active: document.activeElement && (document.activeElement.id || document.activeElement.className) }); document.getElementById('name').focus(); true`);
  await type('测');
  const k1 = await until(async () => { const c = await nameChips(); return c.length === 2 && c[0].path === IR + '/测' ? c : null; }, 3000);
  ok('one keystroke of the name ⇒ the chips under the field: <IR>/测, ~/测 (no list opened)', !!k1 && k1[1].path === HOME + '/测' && !(await listOpen()), k1 || (await nameChips()));
  await type('试');
  const k2 = await until(async () => { const c = await nameChips(); return c.length === 2 && c[0].path === IR + '/测试' && c.every((x) => x.isNew) ? c : null; }, 4000);
  ok('the next keystroke ⇒ they follow (<IR>/测试) and, once the machine said so, read 新建', !!k2 && verdictOf(/^新建/.test(k2[0].text)), k2 || (await nameChips()));
  ok('…the field\'s own line never moved while the name was typed (no «asking the machine»)', !(await under()).includes(zhSays('Asking the machine…')), await under());   // (B-ckpt61: the zh words — «询问» never matched them)
  await ev(`(() => { const n = document.getElementById('name'); n.value = '草稿'; n.dispatchEvent(new Event('input')); return true; })()`);
  const k3 = await until(async () => { const c = await nameChips(); return c.length === 2 && c[0].path === IR + '/草稿' && c[1].isNew && !c[0].isNew ? c : null; }, 4000);
  ok('a folder that is there (<IR>/草稿) is no 新建; ~/草稿 is', !!k3, k3 || (await nameChips()));
  await ev(`(() => { const n = document.getElementById('name'); n.value = '测试'; n.dispatchEvent(new Event('input')); return true; })()`);
  await until(async () => { const c = await nameChips(); return c.length === 2 && c[0].path === IR + '/测试' && c[0].isNew; }, 4000);
  {
    await ev(`window.__log.length = 0; window.pf.setDerived(${JSON.stringify(IR)}, { note: 'n' }); true`);
    // r5713 (placed, lane mask-value-shape): THE FIELD LEFT for the name field commits its own text by a timer of its own (150 ms after its
    // focusout — path-field.js «LEAVING the field commits it»). This leg reached `before` within a few ms of that commit in every run read,
    // and a commit landing between that read and the press was counted as the press's (red once in three; formed at will by holding that
    // timer past the read). The press is made on what a person has: the leaving commit LANDED — its fact in the page's timeline, kept
    // since the focus move — before the field's answer, the chip's place and `before` are read
    const left = await until(`window.__tl.some((x) => x.ev === 'commit' && x.how === 'blur')`, 4000);
    // (B-d833, the box pre-run r156: the press is on what a PERSON sees — the field's ask landed and the chips row still for two reads; what
    // lies under the click point is printed and must be the chip: a press read from a row still being redrawn landed on another chip)
    await until(async () => !(await ev(`!!document.querySelector('.path-field')?.dataset.pending`)), 8000);
    const chipAt = () => ev(`(() => { const e = document.querySelector('#cwd-recent .cwd-name-chip'); if (!e) return null; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y); return { x: Math.round(x), y: Math.round(y), path: e.dataset.path, under: hit ? (String(hit.className || hit.tagName) + ' ' + ((hit.closest && hit.closest('[data-path]') || {}).dataset || {}).path) : null, same: !!hit && (hit === e || e.contains(hit)) }; })()`);
    const steady = await until(async () => { const a = await chipAt(); await sleep(80); const b = await chipAt(); return a && b && a.x === b.x && a.y === b.y && a.same && b.same ? b : null; }, 5000);
    console.log(`  · ⑨b the 新建 chip at the press: ${JSON.stringify(steady || (await chipAt()))}`);
    const before = (await log()).filter((x) => x.ev === 'commit');   // commits logged since setDerived, BEFORE the press (not the press's)
    await ev(`window.__tl.push({ t: Math.round(performance.now()), ev: 'mark', what: 'the press', active: document.activeElement && (document.activeElement.id || document.activeElement.className) }); true`);
    await press('#cwd-recent .cwd-name-chip');
    const got = await until(async () => { const l = (await log()).filter((x) => x.ev === 'commit'); return l.length > before.length ? l[before.length] : null; }, 4000);
    await sleep(300);   // (a blur's commit waits 150 ms after its focusout: time for one to show)
    console.log(`  · ⑨b the timeline from the name field's focus (ms; focus, pointer, commits): ${JSON.stringify(await ev('window.__tl'))}`);
    console.log(`  · ⑨b commits before the press: ${JSON.stringify(before)}`);
    const commits = (await log()).filter((x) => x.ev === 'commit').slice(before.length), tickOn = await ev(`!!document.querySelector('.pf-under input[data-act="tick"]')?.checked`);
    ok('a press on the 新建 chip fills the field and commits it as a pick with the tick (made at use — create: true)', !!got && got.how === 'pick' && got.create === true && got.path === IR + '/测试' && (await cwd()) === '~/work/investor-relations/测试', { got, cwd: await cwd(), log: await log(), verdict: await ev('window.pf.verdict()'), line: await under() });
    ok('…the PRESS makes ONE commit, the chip\'s own pick (no blur-commit of the box\'s old text at the press), and the line\'s create tick CHECKED (made at use)', !!left && commits.length === 1 && commits[0].how === 'pick' && verdictOf(tickOn), { left: !!left, commits, tickOn, line: await under() });
    ok('…it made nothing yet', !fs.existsSync(IR + '/测试'));
  }
  await shot('09b-derived-and-name-chips');
  await reset();
}

console.log('\n── ⑨d a PARTIAL reply is asked again, BOUNDED (B-ckpt61, the coordinator 21:24Z) ──');
{
  // the suite's server answers this path PARTIAL (its budget ran out, nothing listed) as often as the leg says — a hung mount's shape
  const T = HOME + '/work/payments';
  const asksFor = () => ev(`performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/dir-complete?path=' + encodeURIComponent(${JSON.stringify(T)}) + '&')).length`);
  await load();
  partialFor.path = T; partialFor.left = 1000;
  await ev(`window.pf.set(${JSON.stringify(T)}, { commit: false }); true`);
  const seen = [];
  const said = await until(async () => { const u = await under(); seen.push(u); return zhLike('the machine did not answer').test(u) ? u : null; }, 10000);
  await sleep(1500);   // a fourth ask would be out 450 ms after the third reply
  const n1 = await asksFor();
  ok('⑨d every reply partial: the field asks THREE times, then its line says «这台机器没有回答» and asks no fourth time — never «不存在» on the way', !!said && n1 === 3 && !seen.some((l) => /不存在/.test(l)), { n1, said, seen: [...new Set(seen)].slice(0, 4) });
  const c0 = await ev('window.pf.commit().then((i) => (i ? i.path : null))');
  const ended = await until(async () => { const u = await under(); return /未生效/.test(u) && zhLike('the machine did not answer').test(u) ? u : null; }, 10000);
  await sleep(1500);
  const n2 = await asksFor();
  ok('⑨d …a commit asks again (a new run of three) and, the replies still partial, ENDS with those words — never «正在问这台机器…» for good', c0 === null && !!ended && n2 === 6 && !zhLike('Asking the machine…').test(ended), { c0, ended, n2 });
  await ev('window.__log.length = 0; true');
  partialFor.left = 1;   // one partial reply, then a complete one
  const c1 = await ev('window.pf.commit().then((i) => (i ? i.path : null))');
  const served = await until(async () => (await log()).find((x) => x.ev === 'commit') || null, 6000);
  await sleep(600);   // a second commit would be out by now
  const u1 = await under(), commits = (await log()).filter((x) => x.ev === 'commit').length;
  ok('⑨d a commit whose reply was partial waits as owed (its door heard «nothing yet») and is judged AGAIN when the complete answer lands INSIDE its run: committed ONCE, the line says the folder', c1 === null && !!served && served.path === T && commits === 1 && gateOf(/= ~\/work\/payments/.test(u1)) && !/未生效/.test(u1), { c1, served, commits, u1 });
  // THE RULING (主开发 21:45Z): an owed commit ENDS WITH ITS RUN — a partial reply, then a PLAIN failure: dropped, the line says it was
  // not applied, and a complete reply that lands later repaints the line only: nothing is committed
  await load();   // a fresh page: the listing does not show the folder yet (a commit on a text it shows commits at once)
  await ev('window.__log.length = 0; true');
  partialFor.left = 1; partialFor.failLeft = 1;
  const c2 = await ev(`window.pf.set(${JSON.stringify(T)}, { commit: true }).then((i) => (i ? i.path : null))`);
  const dropped = await until(async () => { const u = await under(); return /未生效/.test(u) && zhLike('the machine did not answer').test(u) ? u : null; }, 6000);
  ok('⑨d a partial reply then a plain FAILURE: the owed commit is dropped — «未生效：这台机器没有回答…», never «正在问这台机器…» for good, nothing committed', c2 === null && !!dropped && !zhLike('Asking the machine…').test(dropped) && !(await log()).some((x) => x.ev === 'commit'), { c2, dropped, log: await log() });
  await ev('window.pf.open(); true');   // a person reopens it: asked again, the complete answer lands
  const later = await until(async () => { const u = await under(); return /= ~\/work\/payments/.test(u) ? u : null; }, 6000);
  await sleep(600);
  ok('⑨d …a complete reply that lands later repaints the line (the folder, the run\'s «did not answer» words gone) and commits NOTHING (the run ended)', !!later && !/未生效/.test(later) && !(await log()).some((x) => x.ev === 'commit'), { later, log: await log() });
  await key('Escape');
  // a field destroyed while its re-ask waits asks nothing more
  await load();
  partialFor.left = 1000;
  await ev(`window.pf.set(${JSON.stringify(T)}, { commit: false }); true`);
  const first = await until(async () => ((await asksFor()) >= 1 ? true : null), 6000);
  await ev('window.pf.destroy(); true');
  await sleep(1500);
  const n3 = await asksFor();
  ok('⑨d a field destroyed while its re-ask waits asks nothing more (its timer is cleared)', !!first && n3 === 1, { first, n3 });
  // AN OWED COMMIT ENDS WHEN ITS RUN MOVES ON (the ruling): (1) the door rewrites the box without set() (the Files bar's Up): the run's
  // re-ask declines and drops what was owed — its «正在问这台机器…» never stands; (2) the machine changes while a commit is owed: the
  // old run ends — the commit is never served on the other machine (the model's rows; their controls are the model's)
  const owedScene = async (page, move) => {
    await load(false, page);
    await ev('window.__log.length = 0; true');
    partialFor.path = T; partialFor.left = 1;   // ONE partial reply (the commit judges pending: owed) …
    await ev(`window.pf.set(${JSON.stringify(T)}, { commit: true }); true`);
    const owed = await until(async () => { const u = await under(); return /未生效/.test(u) && zhLike('Asking the machine…').test(u) ? u : null; }, 6000);
    const held = holdPath('/api/dir-complete');   // … then THIS machine's listing held (a placed stall): its run neither answers nor stops
    await ev(move);
    await sleep(3000);
    const line = await under();
    await ev(`(() => { const h = document.getElementById('host'); if (h.value) { h.value = ''; h.dispatchEvent(new Event('change')); } return true; })()`);
    held.open(); partialFor.left = 0;
    return { owed: !!owed, line, commits: (await log()).filter((x) => x.ev === 'commit') };
  };
  const REWRITE = `document.getElementById('cwd').value = ${JSON.stringify(HOME + '/work')}; true`;   // the door's own write: no input event
  const MOVE = `(() => { const h = document.getElementById('host'); h.value = 'h-mac'; h.dispatchEvent(new Event('change')); return true; })()`;
  const rw = await owedScene('t.html', REWRITE);
  ok('⑨d the door rewrote the box mid-run (no input event): the re-ask declines and ENDS what was owed — no «正在问这台机器…» left standing, nothing committed', gateOf(rw.owed) && !zhLike('Asking the machine…').test(rw.line) && rw.commits.length === 0, rw);
  const mv = await owedScene('t.html', MOVE);
  ok('⑨d the machine changed while a commit was owed: the old run ENDS — the commit is never judged on my-mac (nothing committed, no «未生效» there), no «正在问这台机器…» left once my-mac answered', gateOf(mv.owed) && mv.commits.length === 0 && !/未生效/.test(mv.line) && !zhLike('Asking the machine…').test(mv.line), mv);
  partialFor.left = 0; partialFor.failLeft = 0;
  await load();
}

console.log('\n── ⑨e A1: a field BUILT over a saved text before it is shown (a queued form) asks nothing until touched (B-ckpt61, 主开发 21:51Z) ──');
{
  const Q = HOME + '/work/weekly-admin';
  const asksQ = () => ev(`performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/dir-complete?path=' + encodeURIComponent(${JSON.stringify(Q)}) + '&')).length`);
  const qLine = () => ev(`document.querySelector('#qbox .pf-under').innerText`);
  const scene = async (page) => {
    await load(false, page);
    await ev(`window.mkQueued(${JSON.stringify(Q)})`);
    await sleep(400);   // past the field's debounce: an ask at its build would be out by now
    await ev('window.attachQueued()');
    await sleep(600);
    const line = await qLine(), status = await ev('window.qf.verdict().status'), asked = await asksQ();
    await press('#queued');   // a person touches it
    const touched = await until(async () => { const t = await qLine(); return /= ~\/work\/weekly-admin/.test(t) ? t : null; }, 8000);
    return { line, status, asked, touched, after: await asksQ() };
  };
  const now = await scene('t.html');
  ok('⑨e a field built over a saved text before it is shown asks NOTHING, and shown its line is QUIET — no «正在问这台机器…» with nothing asked, no «不存在», no tick; its status still pending (a form refuses)', now.asked === 0 && !zhLike('Asking the machine…').test(now.line) && !/不存在/.test(now.line) && now.status === 'pending', now);
  ok('⑨e …a person touches it: it asks, and the line names the folder with its facts', !!now.touched && now.after >= 1, now);
  await load();
}

console.log('\n── ⑨c the home\'s first read FAILS once (B-ckpt61 LAW 2) ──');
{
  // a fresh page (the field's own home unknown, no app answer for it); the suite's server answers the home's NEXT read with a 500.
  // The line never says «missing» on the way, the machine's reply still names the folder (its listing carries the home), and the
  // next ask (a new text — the same text within 2 s is not asked again) reads the home AGAIN: a failed read is never kept. The
  // control is the old code by construction (its kept promise answered '' for the page — the re-read never left the page)
  const IR = HOME + '/work/investor-relations';
  const dirReplies = () => ev(`performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/dir-complete')).length`);
  const homeReads = () => ev(`performance.getEntriesByType('resource').filter((e) => /\\/api\\/home(\\?|$)/.test(e.name)).length`);
  const pending = () => ev(`!!document.querySelector('.path-field')?.dataset.pending`);
  await load();
  homeFailsLeft = 1;
  const b2 = await dirReplies();
  await ev(`window.sel = ['g-ir']; window.pf.setDerived(${JSON.stringify(IR)}, { note: ${JSON.stringify(zhSays('(from Task Group «{name}»)', { name: '投资者关系' }))} }); true`);
  const sawLines = [];
  const landed = await until(async () => { sawLines.push(await under()); return (await dirReplies()) > b2 && !(await pending()); }, 30000);
  const u3 = await under();
  ok('⑨c the home\'s first read answered 500: the field still asked the machine, and its line names the folder with its facts — never «不存在» on the way', homeFailsLeft === 0 && !!landed && gateOf(u3.includes('= ~/work/investor-relations')) && gateOf(u3.includes('个文件')) && !sawLines.some((l) => /不存在/.test(l)), { homeFailsLeft, u3, sawLines: [...new Set(sawLines)].slice(0, 4), reads: await homeReads() });
  const reads1 = await homeReads();
  await ev(`window.pf.set(${JSON.stringify(HOME + '/work')}, { commit: false }); true`);
  const reread = await until(async () => ((await homeReads()) >= 2 ? true : null), 8000);   // (a partial re-ask may have read it already)
  ok('…and a later ask reads the home AGAIN (LAW 2: a failed read is never kept — the old kept promise read it once for the page)', !!reread, { reads1, now: await homeReads() });
  homeFailsLeft = 0;
  await reset();   // the same page: the home it read again is ⑩'s too (⑩ asks only the remote machine)
}

console.log('\n── ⑩ a remote machine (my-mac): the same recommendations, computed for it ──');
{
  // (B-d833, r156: my-mac's own replies are RECORDED — status, its listing's home, how many folders, an error, partial — so the rows are
  // read again once a listing with its home has landed, and both moments are printed)
  await ev(`(() => { if (!window.__macTap) { window.__macTap = []; const f0 = window.fetch; window.fetch = function (...a) { const p = f0.apply(this, a); try { const u = String((a[0] && a[0].url) || a[0] || ''); if (u.includes('/api/hosts/h-mac/dir-complete')) p.then((r) => r.clone().json().then((j) => window.__macTap.push({ status: r.status, home: (j && j.listing && j.listing.home) || null, dirs: j && j.listing ? Object.keys(j.listing.dirs || {}).length : null, error: (j && j.error) || null, partial: !!(j && j.partial), unreachable: !!(j && j.unreachable) }))).catch((e) => window.__macTap.push({ failed: String(e && e.message || e) })); } catch { } return p; }; } window.__macTap.length = 0; return true; })()`);
  await ev(`window.sel = ['g-ir', 'g-cd']; document.getElementById('host').value = 'h-mac'; window.pf.refresh(); true`);
  const macAsks = () => ev(`performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/hosts/h-mac/dir-complete')).length`), mac0 = await macAsks();
  await ev(`document.getElementById('cwd').focus(); true`); await key('ArrowDown');
  const r = await until(async () => { const x = await rows(); return x.some((y) => y.path === '~/work/compute-deal' && y.absent) && x.some((y) => y.path === '~/Documents/算力合同') ? x : null; }, 8000);
  // (B-d833, the coordinator's r146: how many asks the field made to my-mac until its first full rows — printed, green or red)
  console.log(`  · ⑩ my-mac's first open: ${(await macAsks()) - mac0} ask(s) after the list opened (the field's and its chips'; the chips' first is before it) until its rows${r ? '' : ' — NEVER'}; the line «${(await under()).slice(0, 80)}»`);
  console.log(`  · ⑩ my-mac's replies: ${JSON.stringify(await ev('window.__macTap'))}`);
  console.log(`  · ⑩ the field's own trace of its replies (number / current, how taken, the world after): ${JSON.stringify(await ev('window.pf.trace()'))}`);
  const homed = await until(async () => ((await ev('window.__macTap')) || []).some((x) => x.home) ? true : null, 5000);
  console.log(`  · ⑩ the rows ${homed ? 'once a listing WITH its home had landed' : '— no listing with its home ever landed'}: ${JSON.stringify((await rows()).map((x) => [x.path, x.chips.join(' | '), x.absent]))}`);
  const g1 = (r || []).filter((x) => /任务组 · /.test(x.chips.join(' ')) || x.absent);
  ok('① on my-mac: the IR folder (my-mac 上有), 算力 declared (为 my-mac 声明), compute-deal greyed «在 my-mac 上不存在 · 新建？»', !!r && gateOf(r.find((x) => x.path === '~/work/investor-relations')?.chips.some((c) => c.includes('my-mac 上') || c.includes('在 my-mac'))) && gateOf(r.find((x) => x.path === '~/Documents/算力合同')?.chips.some((c) => c.includes('为 my-mac 声明'))) && verdictOf(r.find((x) => x.path === '~/work/compute-deal')?.chips.some((c) => c.includes('在 my-mac 上不存在 · 新建？'))), r ? g1 : { rows: await rows(), verdict: await ev('window.pf.verdict()') });   // (when it never came: what the list showed, and the field's own verdict)
  ok('③ that machine\'s recents with counts (3 个会话)', verdictOf((r || []).some((x) => x.path === '~/Projects/website' && x.chips.some((c) => new RegExp(String.raw`^${zhLike('{n} sessions', { as: { n: '3' } }).source}`).test(c)))), r || { rows: await rows(), verdict: await ev('window.pf.verdict()') });
  // (B-d833, r169: the PLACE of the rows' state — a SECOND open of the same list, printed: if that open's reply settles the rows, the first
  // reply was received but never merged into the world the rows read; if not, the rows stay so after any reply)
  await key('Escape'); await ev(`window.pf.refresh(); true`); await ev(`document.getElementById('cwd').focus(); true`); await key('ArrowDown');
  const tap1 = ((await ev('window.__macTap')) || []).length;
  await until(async () => (((await ev('window.__macTap')) || []).length > tap1 ? true : null), 5000); await sleep(300);
  console.log(`  · ⑩ a SECOND open: my-mac's replies ${JSON.stringify(await ev('window.__macTap'))}; the field's trace ${JSON.stringify(await ev('window.pf.trace()'))}; the rows ${JSON.stringify((await rows()).map((x) => [x.path, x.chips.join(' | '), x.absent]))}`);
  await shot('10-remote');
  await key('Escape'); await reset();
}

console.log('\n── ⑪ THE PICKER ──');
{
  await ev(`window.sel = ['g-ir']; window.pf.refresh(); true`);
  await press('.path-field .pf-pick');
  ok('the folder button opens a dialog over the dialog', verdictOf(await until(`!!document.querySelector('.dialog.pf-picker')`, 4000)), null);
  await until(`document.querySelectorAll('.pf-pk-tree .pf-tn').length > 5`, 5000);
  const tree = await ev(`({ pins: [...document.querySelectorAll('.pf-pk-tree .pf-tn.pin')].map((n) => n.textContent), names: [...document.querySelectorAll('.pf-pk-tree .pf-tn:not(.pin) .pf-tnm')].map((n) => n.textContent) })`);
  ok('the groups\' folders pinned with their badge; the home\'s tree without ~/vibespace or a dot-folder', gateOf(tree.pins.some((t) => t.includes('~/work/investor-relations') && t.includes('投资者关系'))) && gateOf(tree.names.includes('work')) && !tree.names.includes('vibespace') && !tree.names.some((t) => t.startsWith('.')), tree);
  await ev(`(() => { const n = [...document.querySelectorAll('.pf-pk-tree [data-sel]')].find((x) => x.dataset.sel === '~/work'); n.click(); return true; })()`);
  await until(`[...document.querySelectorAll('.pf-pk-tree [data-sel]')].some((x) => x.dataset.sel === '~/work/payments')`, 4000);
  // r4927 (主开发): THE PRESS BEFORE THE MADE FOLDER's OWN LISTING LANDS — that listing is HELD at the hub's door (ASK_DOOR) until the
  // press is done, and the hub's collector clock is FROZEN from the parent's listing to the press (both inside LIST_FRESH_MS): the
  // remembered folder must be the one made (the make-folder route drops the parent's kept listing — src/dir-collect.js folderMade)
  const gateFor = (p) => { const g = { arrived: 0 }; g.p = new Promise((r) => { g.open = () => { ASK_DOOR.delete(p); r(); }; }); ASK_DOOR.set(p, () => { g.arrived++; return g.p; }); return g; };
  DIR_CLOCK = Date.now();
  const g11 = gateFor('~/work/payments/季度对账/');
  await ev(`[...document.querySelectorAll('.pf-pk-tree [data-sel]')].find((x) => x.dataset.sel === '~/work/payments').click(); true`);
  const pv = await until(async () => { const t = await ev(`document.querySelector('.pf-pk-right').innerText`); return /付款审批-10月\.xlsx/.test(t) ? t : null; }, 4000);
  ok('the preview: its folders + files with sizes and dates', !!pv && gateOf(/发票/.test(pv)) && verdictOf(/26\.4 KB|27 KB|26 KB/.test(pv)), pv);
  await shot('11-picker');
  const gP11 = gateFor('~/work/payments/');   // r5671 (law 9): the parent's re-listing gated AFTER the preview, so its landing is a fact
  await ev(`document.querySelector('.pf-pk-right [data-act="mk"]').click(); true`);
  await until(`!!document.querySelector('.pf-mk-name')`, 2000);
  await ev(`document.querySelector('.pf-mk-name').focus(); true`);
  await type('季度对账');
  await key('Enter');
  ok('「新建文件夹」 inline makes it on disk and selects it', (gateOf(await until(() => fs.existsSync(path.join(HOME, 'work/payments/季度对账')), 4000))) && (verdictOf(await until(`document.querySelector('.pf-pk-foot b')?.textContent === '~/work/payments/季度对账'`, 4000))), await ev(`document.querySelector('.pf-pk-foot').innerText`));
  const held11 = await until(() => (g11.arrived ? true : null), 4000);   // the made folder's own listing asked, and HELD at the door
  ok('r4927 ⑪ placed: the made folder\'s own listing is asked and HELD at the hub\'s door before the press (the collector\'s clock frozen since the parent\'s listing)', !!held11, { arrived: g11.arrived });
  const parent11 = !!(await until(() => (gP11.arrived ? true : null), 4000)); gP11.open();
  const landed11 = !!(await until(() => (OPEN.n <= 1 ? true : null), 4000));   // the parent's re-listing answered (only the made folder's own still held)
  const row11 = await ev(`[...document.querySelectorAll('.pf-pk-tree [data-sel]')].some((x) => x.dataset.sel === '~/work/payments/季度对账')`);
  ok('r4927 / r5671 ⑪: after the parent\'s re-listing landed (fresh: the make-folder route dropped its kept listing), the made folder STAYS in its parent\'s rows', gateOf(parent11) && gateOf(landed11) && row11 === true, { parent11, landed11, row11 });
  await ev(`document.querySelector('.pf-pk-foot [data-act="go"]').click(); true`);
  g11.open(); DIR_CLOCK = null;
  const c = await until(async () => (await log()).find((x) => x.ev === 'commit'), 4000);
  ok('「选这个文件夹」 fills the ~/ form and commits (how picker)', (await cwd()) === '~/work/payments/季度对账' && gateOf(c) && c.how === 'picker' && c.path === HOME + '/work/payments/季度对账' && !(await ev(`!!document.querySelector('.dialog.pf-picker')`)), [await cwd(), c]);
  await reset();
  await press('.path-field .pf-pick');
  ok('reopened, it remembers its node', verdictOf(await until(`document.querySelector('.pf-pk-foot b')?.textContent === '~/work/payments/季度对账'`, 4000)), await ev(`document.querySelector('.pf-pk-foot b')?.textContent`));
  await ev(`document.querySelector('.pf-pk-foot [data-act="cancel"]').click(); true`);
  await reset();
  // r4927 ⑪ RED CONTROL: the same press, placed the same way, through the files route WITHOUT the drop (the release's, a patched
  // copy): the parent's re-list is the kept one, the made folder is unknown to the page at the press — the PARENT is remembered
  {
    const MUT11 = mutantCopies('path-field-11', REPO);
    const SRC_FILES = fs.readFileSync(path.join(REPO, 'src/routes/files.js'), 'utf8');
    FILES = require(MUT11.write('src/routes/files.js', anchored(SRC_FILES, "    if (ds && typeof ds.folderMade === 'function') { try { ds.folderMade(made); } catch { /* the listing ages out in its 2 s */ } }\n", '    // (the release: no drop)\n', 'test-path-field-chrome ⑪ the route without the drop'), 'no-drop'));
    try {
      await press('.path-field .pf-pick');
      await until(`!!document.querySelector('.dialog.pf-picker')`, 4000);
      await until(`[...document.querySelectorAll('.pf-pk-tree [data-sel]')].some((x) => x.dataset.sel === '~/work/payments')`, 4000);
      DIR_CLOCK = Date.now();
      const g2 = gateFor('~/work/payments/季度对账-二/');
      await ev(`[...document.querySelectorAll('.pf-pk-tree [data-sel]')].find((x) => x.dataset.sel === '~/work/payments').click(); true`);
      await until(async () => (/付款审批-10月\.xlsx/.test(await ev(`document.querySelector('.pf-pk-right').innerText`)) ? true : null), 4000);
      const gP2 = gateFor('~/work/payments/');   // r5671: the parent's re-listing gated after the preview
      await ev(`document.querySelector('.pf-pk-right [data-act="mk"]').click(); true`);
      await until(`!!document.querySelector('.pf-mk-name')`, 2000);
      await ev(`document.querySelector('.pf-mk-name').focus(); true`);
      await type('季度对账-二');
      await key('Enter');
      const made2 = !!(await until(() => fs.existsSync(path.join(HOME, 'work/payments/季度对账-二')), 4000)) && !!(await until(`document.querySelector('.pf-pk-foot b')?.textContent === '~/work/payments/季度对账-二'`, 4000)) && !!(await until(() => (g2.arrived ? true : null), 4000));
      const parent2 = !!(await until(() => (gP2.arrived ? true : null), 4000)); gP2.open();
      const landed2 = !!(await until(() => (OPEN.n <= 1 ? true : null), 4000));
      const row2 = await ev(`[...document.querySelectorAll('.pf-pk-tree [data-sel]')].some((x) => x.dataset.sel === '~/work/payments/季度对账-二')`);
      await ev(`document.querySelector('.pf-pk-foot [data-act="go"]').click(); true`);
      g2.open(); DIR_CLOCK = null;
      await until(async () => (await log()).find((x) => x.ev === 'commit'), 4000);
      await reset();
      await press('.path-field .pf-pick');
      const remembered2 = await until(`document.querySelector('.pf-pk-foot b')?.textContent || null`, 4000);
      // RESTATED by r5671 (law 9): the page now marks the folder it made on the make's own answer, so what it REMEMBERS no longer rests on
      // the parent's re-listing (remembered2 is the made folder either way); the drop's person-visible fact in the picker is the TREE
      ok('r4927 ⑪ RED CONTROL (the route without the drop, the release\'s): the parent\'s KEPT re-listing wipes the made folder from its parent\'s rows', gateOf(made2) && gateOf(parent2) && gateOf(landed2) && row2 === false, { made2, parent2, landed2, row2, remembered2 });
      await ev(`document.querySelector('.pf-pk-foot [data-act="cancel"]').click(); true`);
      await reset();
    } finally { FILES = FILES_REAL; DIR_CLOCK = null; ASK_DOOR.delete('~/work/payments/季度对账-二/'); }
  }
  await press('#cwd'); await type('ir q3'); await sleep(450); await key('Escape');
  await press('.path-field .pf-pick');
  const q = await until(async () => { const v = await ev(`({ q: document.querySelector('.pf-pk-q')?.value, sel: document.querySelector('.pf-pk-foot b')?.textContent })`); return v.q === 'ir q3' && v.sel ? v : null; }, 4000);
  ok('opened on a search: the search box holds it and its best hit is chosen', gateOf(q) && q.sel === '~/work/investor-relations/Q3-董事会材料', q);
  await ev(`document.querySelector('.pf-pk-foot [data-act="cancel"]').click(); true`);
  await reset();
}

console.log('\n── ⑪b WHAT A PERSON MADE IS WHAT THEIR NEXT PRESS COMMITS (主开发 r5671) ──');
{
  const made = (nm) => path.join(HOME, 'work/payments', nm);
  const commitOf = async () => (await log()).find((x) => x.ev === 'commit') || null;
  // r6018 (主开发 — the hosted proof of 2.369.425, heavy 4 of 7, its first try under a busy file pool: «61 ended late»): every scene of ⑪b
  // rests on its make being OUT — held at the hub's door (MK_DOOR) — when its press comes. Three red controls did not form there:
  //   · the make never reached the door within its 4 s (release (b), 6e38d5a67's (e): placed false) — its POST is sent at once by the page,
  //     but the page's connections to this hub were all taken by the field's own slow asks, so the browser queued it behind them;
  //   · (d) read the commit ONCE, at the arrival of the made folder's own listing — the field's commit is its MODEL's, judged when the
  //     field's own ask of that path answers, and under the busy pool that answer came after the read.
  // PLACED: the make's Enter waits for THE HUB QUIET (no listing ask open at its door, its pool and counters idle — the page's
  // connections free, a fact), its arrival is a fact with a counted ceiling (ARRIVE_MS), and (d) reads its commit after the hub is quiet
  // again — the control and its shipped leg the same way. A scene whose make still never reached the door is the SUITE's red by its own name (主开发 r6159: «✗ SCENE NOT
  // FORMED: which, why», counted apart from the legs — the leg judges nothing of the picker), never a BAD of the product.
  const ARRIVE_MS = 20000, QUIET_MS = 20000;
  const hubQuiet = () => (OPEN.n === 0 && app.locals.safeFs.stats().inflight === 0 && Object.values(app.locals._dirSlice._counters).every((c) => c.busy === 0 && c.q.length === 0) ? true : null);
  const quiet = async () => !!(await until(hubQuiet, QUIET_MS));
  const okPlaced = (scenes, name, cond, got) => {
    const miss = scenes.filter((x) => x && x.placed === false).length;
    if (!miss) { ok(name, verdictOf(cond), got); return; }
    scenes.forEach((x, i) => { if (x && x.placed === false) sceneNotFormed(`${name.slice(0, 110)}… (scene ${i + 1} of ${scenes.length})`, `its make never reached the hub's door within ${ARRIVE_MS / 1000} s after the hub was quiet: its press never stood inside the hold, so the leg judged nothing of the picker`); });
  };
  const dialogOpen = () => ev(`!!document.querySelector('.dialog.pf-picker')`);
  const closeIfOpen = async () => { if (await dialogOpen()) await ev(`document.querySelector('.pf-pk-foot [data-act="cancel"]').click(); true`); };
  const openAtPayments = async () => {
    await ev(`window.sel = ['g-ir']; window.pf.refresh(); true`);
    await press('.path-field .pf-pick');
    await until(`!!document.querySelector('.dialog.pf-picker')`, 4000);
    // r6018: THE PICKER's OPENING ENDED — openPicker draws, awaits the listings of every folder it opens, draws AGAIN and focuses its search
    // box last: a scene that acts before that second draw has its make box re-made empty and its focus moved to the search box (the probe
    // read it: the typed name gone at the Enter — a PRODUCT race, said to 主开发 by its own scene). The scenes act after it (a page fact)
    const opened = !!(await until(`!!document.activeElement && document.activeElement.classList.contains('pf-pk-q')`, ARRIVE_MS));
    await until(`[...document.querySelectorAll('.pf-pk-tree [data-sel]')].some((x) => x.dataset.sel === '~/work/payments')`, 4000);
    await ev(`[...document.querySelectorAll('.pf-pk-tree [data-sel]')].find((x) => x.dataset.sel === '~/work/payments').click(); true`);
    return opened && !!(await until(async () => (/付款审批-10月\.xlsx/.test(await ev(`document.querySelector('.pf-pk-right').innerText`)) ? true : null), 4000));
  };
  const typeMake = async (nm) => {
    await ev(`document.querySelector('.pf-pk-right [data-act="mk"]').click(); true`);
    await until(`!!document.querySelector('.pf-mk-name')`, 2000);
    await ev(`document.querySelector('.pf-mk-name').focus(); true`);
    await type(nm); await quiet(); await key('Enter');   // r6018: the make's POST leaves a page whose connections are free
  };
  // r6018: a button that is gone (the picker closed — a scene that did not form) is said by its answer, never a crash of the whole suite
  const pressGo = () => ev(`(() => { const b = document.querySelector('.pf-pk-foot [data-act="go"]'); if (b) b.click(); return !!b; })()`);
  const goButton = () => ev(`(() => { const b = document.querySelector('.pf-pk-foot [data-act="go"]'); return b ? { busy: b.getAttribute('aria-busy'), words: b.textContent.trim(), disabled: b.disabled } : null; })()`);
  // (a) THE PARENT's RE-LISTING HELD at the hub's door (the suite's ASK_DOOR), the press inside the hold
  const sceneA = async (nm) => {
    await reset(); const atP = await openAtPayments();
    const g = { arrived: 0 }; g.p = new Promise((r) => { g.open = () => { ASK_DOOR.delete('~/work/payments/'); r(); }; }); ASK_DOOR.set('~/work/payments/', () => { g.arrived++; return g.p; });
    try {
      await typeMake(nm);
      const placed = atP && !!(await until(() => (fs.existsSync(made(nm)) && g.arrived ? true : null), ARRIVE_MS));   // the folder made, the parent's re-listing asked and HELD
      await pressGo();
      const c = await until(commitOf, 4000);
      await reset(); await press('.path-field .pf-pick');
      const remembered = await until(`document.querySelector('.pf-pk-foot b')?.textContent || null`, 4000);
      return { placed, committed: c ? c.display : null, remembered };
    } finally { g.open(); await closeIfOpen(); await reset(); }
  };
  // (b) THE MKDIR's OWN ANSWER HELD (MK_DOOR), the press inside it: the commit waits, then takes the made folder
  const sceneB = async (nm) => {
    await reset(); const atP = await openAtPayments();
    MK_DOOR.arm();
    try {
      await typeMake(nm);
      const placed = atP && !!(await until(() => (MK_DOOR.arrived ? true : null), ARRIVE_MS));
      await pressGo();
      const early = await commitOf(), openAtPress = await dialogOpen();   // the press waits: nothing committed, the picker open
      const button = await goButton();   // r5715: the pressed button itself says the work while it waits (no disabled button)
      MK_DOOR.open();
      const c = await until(commitOf, 4000);
      return { placed, early: early ? early.display : null, openAtPress, button, committed: c ? c.display : null };
    } finally { MK_DOOR.open(); await closeIfOpen(); await reset(); }
  };
  // (c) A MAKE THAT FAILS with a press waiting (a file stands where the folder would be made): nothing committed, the error said where the
  // make says it, the picker stays open
  const sceneC = async (nm) => {
    fs.writeFileSync(made(nm), 'a file where the folder would be');
    await reset(); const atP = await openAtPayments();
    MK_DOOR.arm();
    try {
      await typeMake(nm);
      const placed = atP && !!(await until(() => (MK_DOOR.arrived ? true : null), ARRIVE_MS));
      await pressGo();
      MK_DOOR.open();
      const err = await until(async () => (await ev(`(document.querySelector('.pf-pv-mk .pf-bad') || {}).textContent || ''`)) || null, 4000);
      const c = await commitOf(), stillOpen = await dialogOpen();
      return { placed, err, committed: c ? c.display : null, stillOpen };
    } finally { MK_DOOR.open(); await closeIfOpen(); await reset(); }
  };
  // (d) A PRESS DURING A MAKE, THEN CANCEL (the later act): when the make answers, nothing is committed — the folder is made, the field
  // is left as it was
  const sceneD = async (nm, { readOnce = false } = {}) => {   // readOnce: the OLD read (⑪b-P2's red)
    const seenOwn = { n: 0 }; ASK_DOOR.set(`~/work/payments/${nm}/`, () => { seenOwn.n++; return Promise.resolve(); });   // counted, never held
    await reset(); const atP = await openAtPayments();
    MK_DOOR.arm();
    try {
      await typeMake(nm);
      const placed = atP && !!(await until(() => (MK_DOOR.arrived ? true : null), ARRIVE_MS));
      await pressGo();
      await ev(`(() => { const b = document.querySelector('.pf-pk-foot [data-act="cancel"]'); if (b) b.click(); return !!b; })()`);
      const closed = !(await dialogOpen());
      MK_DOOR.open();
      const onDisk = !!(await until(() => (fs.existsSync(made(nm)) ? true : null), 4000));
      // the page took the make's answer: it asks the made folder's own listing (a fact at the hub's door) — the waiting press's turn ran
      // before that ask could leave the page
      const answered = !!(await until(() => (seenOwn.n ? true : null), ARRIVE_MS));
      if (readOnce) { const c0 = await commitOf(); return { placed, closed, onDisk, answered, committed: c0 ? c0.display : null }; }
      // r6018: the commit is the field's MODEL's, judged when the field's own ask of the made folder's path answers — read once the hub is
      // quiet again (that ask answered), and then for 3 s more: the red control and the shipped leg read it the same way
      await quiet();
      const c = await until(commitOf, 3000);
      return { placed, closed, onDisk, answered, committed: c ? c.display : null };
    } finally { MK_DOOR.open(); ASK_DOOR.delete(`~/work/payments/${nm}/`); await closeIfOpen(); await reset(); }
  };
  // r5715 (主开发 — THE LATER ACT WINS): the make HELD at the hub's door (MK_DOOR), the person chooses ANOTHER folder X in the tree by a
  // real press on its name through THE still door (a new press goes through it — test-still-press's census). The door has no double
  // click: a double click here is the door's two real presses on the row, then the dblclick Chrome sends after such a pair, dispatched
  // on that row in the page
  const X = '~/work/contracts', nodeOf = (p) => `.pf-pk-tree [data-sel="${p}"] .pf-tnm`, nodeX = nodeOf(X);
  const footSays = () => ev(`document.querySelector('.pf-pk-foot b')?.textContent || null`);
  const toastsWith = (nm) => ev(`[...document.querySelectorAll('.global-toast-body')].map((e) => e.textContent).filter((x) => x.includes(${JSON.stringify(nm)}))`);
  const commitsNow = async () => (await log()).filter((x) => x.ev === 'commit').map((x) => x.display);
  const doorPress = stillPresser({ evalJs: ev, cdp });
  const onX = async (dbl, sel = nodeX) => {
    if (!(await until(`!!document.querySelector(${JSON.stringify(sel)})`, 4000))) return false;
    await ev(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({ block: 'center' }); true`);
    if (!(await doorPress(sel))) return false;
    if (!dbl) return true;
    if (!(await doorPress(sel))) return false;
    return !!(await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, detail: 2, view: window })); return true; })()`));
  };
  // the page took the make's answer: it asks the PARENT's re-listing (a fact at the hub's door: counted, never held)
  const parentAsks = { n: 0 };
  const countParent = () => { parentAsks.n = 0; ASK_DOOR.set('~/work/payments/', () => { parentAsks.n++; return Promise.resolve(); }); };
  // (e) X chosen while the make is out, then «Choose this folder» — or (f) a double click on X: X is committed AT ONCE (the make still
  // out), remembered, and the make's answer afterwards commits nothing more
  const sceneE = async (nm, dbl) => {
    await reset(); const atP = await openAtPayments();
    MK_DOOR.arm();
    try {
      await typeMake(nm);
      const placed = atP && !!(await until(() => (MK_DOOR.arrived ? true : null), ARRIVE_MS));
      const shown = await onX(dbl);
      if (!dbl) { await until(async () => ((await footSays()) === X ? true : null), 2000); }
      const footAtPress = dbl ? null : await footSays();
      if (!dbl) await pressGo();
      const openAfter = await dialogOpen();   // read at once: a press that commits at once has closed the picker
      const first = openAfter ? null : await until(commitOf, 4000);
      const heldAtCommit = !!MK_DOOR.gate;   // the make still out when that commit landed
      countParent(); MK_DOOR.open();
      const answered = !!(await until(() => (parentAsks.n ? true : null), 4000));
      await until(commitOf, 4000);
      const commits = await commitsNow();
      await reset(); await press('.path-field .pf-pick');
      const remembered = await until(footSays, 4000);
      return { placed, shown, footAtPress, openAfter, first: first ? first.display : null, heldAtCommit, answered, commits, remembered };
    } finally { MK_DOOR.open(); ASK_DOOR.delete('~/work/payments/'); await closeIfOpen(); await reset(); }
  };
  // (g) X chosen while the make is out, no press: the make's answer leaves the selection on X (the tree shows the made folder)
  const sceneG = async (nm) => {
    await reset(); const atP = await openAtPayments();
    MK_DOOR.arm();
    try {
      await typeMake(nm);
      const placed = atP && !!(await until(() => (MK_DOOR.arrived ? true : null), ARRIVE_MS));
      const shown = await onX(false);
      const footBefore = await until(async () => ((await footSays()) === X ? X : null), 2000);
      countParent(); MK_DOOR.open();
      const answered = !!(await until(() => (parentAsks.n ? true : null), 4000));
      const onDisk = fs.existsSync(made(nm));
      const madeRow = !!(await until(`[...document.querySelectorAll('.pf-pk-tree [data-sel]')].some((x) => x.dataset.sel === ${JSON.stringify('~/work/payments/' + nm)})`, 2000));
      const foot = await footSays(), selRow = await ev(`document.querySelector('.pf-pk-tree .pf-tn.sel:not(.pin)')?.dataset.sel || null`), c = await commitOf();
      return { placed, shown, footBefore, answered, onDisk, madeRow, foot, selRow, committed: c ? c.display : null };
    } finally { MK_DOOR.open(); ASK_DOOR.delete('~/work/payments/'); await closeIfOpen(); await reset(); }
  };
  // (h) the make FAILS (a file stands where the folder would be) after X was chosen (the make's box went with that click): its error is
  // said where the person now is. The hub's answer sent and in the page (its resource entry), then the press on X commits X — at
  // 6e38d5a67 that press commits at once only once the page took the failed answer: the witness that the silence was read after it
  const sceneH = async (nm) => {
    fs.writeFileSync(made(nm), 'a file where the folder would be');
    await reset(); const atP = await openAtPayments();
    MK_DOOR.arm();
    try {
      await typeMake(nm);
      const placed = atP && !!(await until(() => (MK_DOOR.arrived ? true : null), ARRIVE_MS));
      const shown = await onX(false);
      const footX = await until(async () => ((await footSays()) === X ? X : null), 2000);
      const boxGone = !(await ev(`!!document.querySelector('.pf-pv-mk')`));
      const k0 = await ev(`performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/mkdir')).length`);
      MK_DOOR.open();
      const hubAnswered = !!(await until(() => (MK_DOOR.answered ? true : null), 4000));
      const inPage = !!(await until(async () => ((await ev(`performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/mkdir')).length`)) > k0 ? true : null), 4000));
      await pressGo();
      const c = await until(commitOf, 4000);
      const said = await until(async () => { const w = await toastsWith('~/work/payments/' + nm); return w.length ? w : null; }, 4000);
      return { placed, shown, footX, boxGone, hubAnswered, inPage, committed: c ? c.display : null, said: said || [] };
    } finally { MK_DOOR.open(); await closeIfOpen(); await reset(); try { fs.rmSync(made(nm), { force: true }); } catch { } }
  };
  // (j) a SECOND name typed in the make's box and Enter while the first make is out: the box says it was not made, read at that Enter
  // (one make a picker: still ONE make at the hub); the first answers, the second is not on the disk
  const sceneJ = async (nm, nm2) => {
    await reset(); const atP = await openAtPayments();
    MK_DOOR.arm();
    try {
      await typeMake(nm);
      const placed = atP && !!(await until(() => (MK_DOOR.arrived ? true : null), ARRIVE_MS));
      await ev(`(() => { const i = document.querySelector('.pf-mk-name'); i.focus(); i.select(); return true; })()`);
      await type(nm2); await key('Enter');
      const note = await ev(`(document.querySelector('.pf-pv-mk .pf-bad') || {}).textContent || null`), held = !!MK_DOOR.gate, makes = MK_DOOR.arrived;
      MK_DOOR.open();
      const onDisk = !!(await until(() => (fs.existsSync(made(nm)) ? true : null), 4000));
      const foot = await until(async () => ((await footSays()) === '~/work/payments/' + nm ? true : null), 4000);
      return { placed, note, held, makes, onDisk, foot: !!foot, second: fs.existsSync(made(nm2)) };
    } finally { MK_DOOR.open(); await closeIfOpen(); await reset(); }
  };
  // (k) r5728: a click on the row the make was sent from (the folder ALREADY selected — to unfold it, to watch the new folder come) while
  // the make is out, then the press: the selection did not move, so it is no act — the press waits and the MADE folder is committed.
  // The click's witness: it ran (the make's box closed with it, as any click on a row closes it)
  const sceneK = async (nm) => {
    await reset(); const atP = await openAtPayments();
    MK_DOOR.arm();
    try {
      await typeMake(nm);
      const placed = atP && !!(await until(() => (MK_DOOR.arrived ? true : null), ARRIVE_MS));
      const shown = await onX(false, nodeOf('~/work/payments'));
      const boxGone = !!(await until(`!document.querySelector('.pf-pv-mk')`, 2000));
      const footAtPress = await footSays();
      await pressGo();
      const openAfter = await dialogOpen();   // read at once: a press that waits leaves the picker open
      const heldAtPress = !!MK_DOOR.gate;
      MK_DOOR.open();
      const c = await until(commitOf, 4000);
      return { placed, shown, boxGone, footAtPress, openAfter, heldAtPress, committed: c ? c.display : null, commits: await commitsNow() };
    } finally { MK_DOOR.open(); await closeIfOpen(); await reset(); }
  };
  const a = await sceneA('r5671-父等'), b = await sceneB('r5671-建等'), c = await sceneC('r5671-败');
  const d = await sceneD('r5671-取消');
  okPlaced([a], 'r5671 ⑪b (a): the PARENT\'s re-listing held, the press inside the hold — the MADE folder is committed and remembered', a.placed && a.committed === '~/work/payments/r5671-父等' && a.remembered === '~/work/payments/r5671-父等', a);
  okPlaced([b], 'r5671 ⑪b (b): the make\'s own answer held, the press inside it — nothing committed while the make is out, the picker open; then the MADE folder', b.placed && b.early === null && b.openAtPress === true && b.committed === '~/work/payments/r5671-建等', b);
  okPlaced([c], 'r5671 ⑪b (c): a make that fails with a press waiting — nothing committed, the error said where the make says it, the picker stays open', c.placed && !!c.err && c.committed === null && c.stillOpen === true, c);
  okPlaced([d], 'r5671 ⑪b (d): a press during a make, then Cancel — when the make answers (the folder made) nothing is committed: the later act wins', d.placed && d.closed && d.onDisk && d.answered && d.committed === null, d);
  okPlaced([b], 'r5715 ⑪b (b): the pressed button says the work while it waits — «正在新建文件夹…», aria-busy, never disabled', !!b.button && b.button.busy === 'true' && b.button.words === '正在新建文件夹…' && b.button.disabled === false, b.button);
  const e = await sceneE('r5715-另选', false), f2 = await sceneE('r5715-双击', true), g = await sceneG('r5715-不拉回'), h = await sceneH('r5715-败-另选'), j = await sceneJ('r5715-第一', 'r5715-第二');
  okPlaced([e], 'r5715 ⑪b (e): another folder chosen while the make is out, then «Choose this folder» — THAT folder is committed at once (the make still out), remembered; the make\'s answer commits nothing more',
    e.placed && e.shown && e.footAtPress === X && e.openAfter === false && e.first === X && e.heldAtCommit && e.answered && e.commits.length === 1 && e.remembered === X, e);
  okPlaced([f2], 'r5715 ⑪b (f): a double click on another folder while the make is out — THAT folder is committed at once, remembered; nothing more at the answer',
    f2.placed && f2.shown && f2.openAfter === false && f2.first === X && f2.heldAtCommit && f2.answered && f2.commits.length === 1 && f2.remembered === X, f2);
  okPlaced([g], 'r5715 ⑪b (g): another folder chosen while the make is out — the make\'s answer leaves the selection there (the foot, the tree\'s row); the made folder shows in the tree',
    g.placed && g.shown && g.footBefore === X && g.answered && g.onDisk && g.madeRow && g.foot === X && g.selRow === X && g.committed === null, g);
  okPlaced([h], 'r5715 ⑪b (h): the make FAILS after another folder was chosen (its box gone) — its error is said where the person is (a toast naming the path); the press commits the chosen folder',
    h.placed && h.shown && h.footX === X && h.boxGone && h.hubAnswered && h.inPage && h.committed === X && h.said.length === 1 && /没能创建/.test(h.said[0]), h);
  okPlaced([j], 'r5715 ⑪b (j): a second name and Enter while the first make is out — the box says it was not made (still ONE make at the hub); the first is made and chosen, the second is not on the disk',
    j.placed && j.held && j.makes === 1 && !!j.note && j.note.includes('r5715-第二') && j.note.includes('没有新建') && j.onDisk && j.foot && j.second === false, j);
  // r6018 THE PLACED STALLS, KEPT AS LEGS (主开发 r6085's rule: a cure of a wait on a time keeps its stall as a leg, the old form's red beside it)
  {
    // ⑪b-P1 — THE PAGE's CONNECTIONS HELD: six of the page's own asks held at the hub's door (~/stall/) for 6 s, each run its own stall
    const stall = () => { const s0 = { n: 0, done: false }; s0.p = new Promise((r) => { s0.open = () => { s0.done = true; ASK_DOOR.delete('~/stall/'); r(); }; }); ASK_DOOR.set('~/stall/', () => { s0.n++; return s0.p; }); return s0; };
    const fill = async (s0) => { await ev(`for (let i = 0; i < 6; i++) fetch('/api/dir-complete?path=' + encodeURIComponent('~/stall/') + '&bases=%5B%5D&kind=file&n=' + i).catch(() => {}); true`); return !!(await until(() => (s0.n >= 6 ? true : null), 4000)); };
    const p1 = {};
    // the OLD reading (the hosted red's): the Enter at once, the make's arrival read within 4 s — RED, the make queued behind the held asks
    await reset(); p1.oldAt = await openAtPayments(); MK_DOOR.arm();
    const s1 = stall(); p1.oldFull = await fill(s1); setTimeout(() => s1.open(), 6000);
    try {
      await ev(`document.querySelector('.pf-pk-right [data-act="mk"]').click(); true`); await until(`!!document.querySelector('.pf-mk-name')`, 2000);
      await ev(`document.querySelector('.pf-mk-name').focus(); true`); await type('r6018-旧'); await key('Enter');
      p1.oldPlaced = !!(await until(() => (MK_DOOR.arrived ? true : null), 4000)); p1.heldThrough = !s1.done;   // the stall still held when the old reading gave up
    } finally { s1.open(); MK_DOOR.open(); await quiet(); await closeIfOpen(); await reset(); try { fs.rmSync(made('r6018-旧'), { recursive: true, force: true }); } catch { } }
    // the CURED reading: the same stall, the scenes' own typeMake (its Enter after the hub is quiet), the arrival within ARRIVE_MS
    await reset(); p1.newAt = await openAtPayments(); MK_DOOR.arm();
    const s2 = stall(); p1.newFull = await fill(s2); setTimeout(() => s2.open(), 6000);
    try {
      await typeMake('r6018-新'); p1.releasedFirst = s2.done;   // its Enter came only once the hub was quiet: the stall released first (a fact, no clock)
      p1.newPlaced = !!(await until(() => (MK_DOOR.arrived ? true : null), ARRIVE_MS));
    } finally { s2.open(); MK_DOOR.open(); await quiet(); await closeIfOpen(); await reset(); try { fs.rmSync(made('r6018-新'), { recursive: true, force: true }); } catch { } }
    if (!p1.oldAt || !p1.newAt || !p1.oldFull || !p1.newFull) sceneNotFormed('r6018 ⑪b-P1 the page\'s connections held', `its scene did not form: ${!p1.oldAt || !p1.newAt ? 'the picker\'s opening never ended (its search box never focused)' : 'the six asks were not all held at the door'} — ${JSON.stringify(p1)}`);
    else ok('r6018 ⑪b-P1 THE PAGE\'s CONNECTIONS HELD (six of its asks at the hub\'s door, 6 s): the OLD reading\'s make never stands in the hold within 4 s (RED, the hosted proof\'s shape) — the cured reading\'s Enter waits for the hub quiet and its make is held',
      gateOf(p1.oldAt) && gateOf(p1.newAt) && gateOf(p1.oldFull) && gateOf(p1.newFull) && p1.oldPlaced === false && gateOf(p1.heldThrough) && p1.newPlaced === true && verdictOf(p1.releasedFirst), p1);
    // ⑪b-P2 — THE FIELD's OWN ASK OF THE MADE PATH HELD 3 s (the model's commit waits on its answer), on the picker without its live check
    // (the (d) control's page, where a commit after the Cancel is the red): the OLD read, once at the made listing's arrival, finds nothing
    await load(false, 't-nolive5671.html');
    const p2 = { keys: [] }, realGet = ASK_DOOR.get.bind(ASK_DOOR);
    ASK_DOOR.get = (key0) => realGet(key0) || (String(key0).startsWith('~/work/payments/r6018-d') && !String(key0).endsWith('/') ? () => { p2.keys.push(String(key0)); return new Promise((r) => setTimeout(r, 3000)); } : undefined);
    try {
      p2.old = await sceneD('r6018-d-旧', { readOnce: true }); p2.neu = await sceneD('r6018-d-新');
    } finally { ASK_DOOR.get = realGet; await load(false, 't.html'); }
    if (!p2.old || !p2.neu || !p2.old.placed || !p2.neu.placed) sceneNotFormed('r6018 ⑪b-P2 the field\'s own ask of the made path held', `its scene did not form: a make never reached the hub's door — ${JSON.stringify({ old: p2.old && p2.old.placed, neu: p2.neu && p2.neu.placed })}`);
    else ok('r6018 ⑪b-P2 THE FIELD\'s OWN ASK OF THE MADE PATH HELD (3 s): the OLD read, once at the made listing\'s arrival, finds no commit (RED, the hosted proof\'s (d)) — the cured read, after the hub is quiet, finds it',
      p2.keys.length >= 2 && gateOf(p2.old.placed) && gateOf(p2.old.answered) && p2.old.committed === null && gateOf(p2.neu.placed) && gateOf(p2.neu.answered) && p2.neu.committed === '~/work/payments/r6018-d-新', p2);
  }
  // B-0a7f (主开发 r6136) — A LATE DRAW NEVER TAKES WHAT A PERSON IS TYPING, NOR THE FOCUS THE PERSON HOLDS. Each late draw of the picker
  // PLACED: its listing HELD at the hub's door while a name is typed in «新建文件夹», then let go (the draw witnessed by the tree's own
  // mutation). The cured picker keeps the name, its focus and its make; the RELEASE's draws (t-rel0a7f.html: the whole picker re-made,
  // the search box focused) wipe them — the red. A person who has not acted still gets the search box's focus at the opening's end
  {
    const FT = '~/work/payments/b0a7f-树', FP = '~/work/payments/b0a7f-选';
    fs.mkdirSync(path.join(HOME, 'work/payments/b0a7f-树/内'), { recursive: true }); fs.mkdirSync(path.join(HOME, 'work/payments/b0a7f-选'), { recursive: true }); fs.writeFileSync(path.join(HOME, 'work/payments/b0a7f-选/说明.txt'), 'b0a7f');
    const hold = (p) => { const g = { n: 0 }; g.p = new Promise((r) => { g.open = () => { ASK_DOOR.delete(p); r(); }; }); ASK_DOOR.set(p, () => { g.n++; return g.p; }); return g; };
    const boxNow = () => ev(`(() => { const i = document.querySelector('.pf-mk-name'), a = document.activeElement; return { box: !!i, value: i ? i.value : null, focused: !!i && a === i, active: a ? (a.className || a.id || a.tagName) : null }; })()`);
    const watchTree = () => ev(`window.__treeDrawn = false; (window.__treeObs && window.__treeObs.disconnect()); window.__treeObs = new MutationObserver(() => { window.__treeDrawn = true; }); window.__treeObs.observe(document.querySelector('.pf-pk-tree'), { childList: true }); true`);
    const typeInBox = async (nm) => {
      if (!(await until(`!!document.querySelector('.pf-pk-right [data-act="mk"]')`, 4000))) return false;
      await ev(`document.querySelector('.pf-pk-right [data-act="mk"]').click(); true`);
      if (!(await until(`!!document.querySelector('.pf-mk-name')`, 2000))) return false;
      await ev(`document.querySelector('.pf-mk-name').focus(); true`); await type(nm); return true;
    };
    const rowOf = (p) => `[...document.querySelectorAll('.pf-pk-tree [data-sel]')].find((x) => x.dataset.sel === ${JSON.stringify(p)})`;
    const madeNow = (nm) => !!fs.existsSync(made(nm));
    const enterMakes = async (nm) => { await key('Enter'); return !!(await until(() => (madeNow(nm) ? true : null), 4000)); };
    const clean = async (nm) => { await closeIfOpen(); await reset(); try { fs.rmSync(made(nm), { recursive: true, force: true }); } catch { } };
    // the fresh folders known to the picker by their parent's listing (an opening lists the folders it opens), their own listings never asked
    await reset(); await openAtPayments(); const known = !!(await until(`!!(${rowOf(FT)}) && !!(${rowOf(FP)})`, 4000)); await closeIfOpen(); await reset();
    // (1) THE OPENING's late draw: the home's listing held, the person in the payments folder types a name
    const opening = async (nm) => {
      await reset(); const g = hold('~/');
      try {
        await ev(`window.sel = ['g-ir']; window.pf.refresh(); true`); await press('.path-field .pf-pick');
        await until(`!!document.querySelector('.dialog.pf-picker')`, 4000);
        const asked = !!(await until(() => (g.n ? true : null), 4000));
        if (!(await until(`!!(${rowOf('~/work/payments')})`, 4000))) return { asked, notFormed: 'the payments row was never drawn while the home listing was held' };
        await ev(`${rowOf('~/work/payments')}.click(); true`);
        const typed = await typeInBox(nm), before = await boxNow();
        await watchTree(); g.open();
        const drawn = !!(await until(`window.__treeDrawn === true`, 6000)), after = await boxNow();
        return { asked, typed, before, drawn, after, madeIt: await enterMakes(nm) };
      } finally { g.open(); await clean(nm); }
    };
    // (2) A PERSON WHO HAS NOT ACTED: the opening's end gives the search box the focus, as before
    const idle = async () => {
      await reset(); const g = hold('~/');
      try {
        await ev(`window.sel = ['g-ir']; window.pf.refresh(); true`); await press('.path-field .pf-pick');
        await until(`!!document.querySelector('.dialog.pf-picker')`, 4000);
        const asked = !!(await until(() => (g.n ? true : null), 4000));
        await watchTree(); g.open();
        const drawn = !!(await until(`window.__treeDrawn === true`, 6000));
        const searchHas = !!(await until(`!!document.activeElement && document.activeElement.classList.contains('pf-pk-q')`, 4000));
        return { asked, drawn, searchHas };
      } finally { g.open(); await closeIfOpen(); await reset(); }
    };
    // (3) TOGGLE's late draw: a fresh folder unfolded while the person types (its listing held)
    const toggled = async (nm) => {
      await reset(); const atP = await openAtPayments(); const g = hold(FT + '/');
      try {
        const typed = await typeInBox(nm);
        await ev(`document.querySelector('.pf-pk-tree [data-tog=${JSON.stringify(FT)}]').click(); true`);
        const asked = !!(await until(() => (g.n ? true : null), 4000)), before = await boxNow();
        await watchTree(); g.open();
        const drawn = !!(await until(`window.__treeDrawn === true`, 6000)), after = await boxNow();
        return { atP, typed, asked, before, drawn, after, madeIt: await enterMakes(nm) };
      } finally { g.open(); await clean(nm); }
    };
    // (4) SELECT's late draw: a fresh folder chosen, the person types in its box before its own listing lands (held)
    const selected = async (nm) => {
      await reset(); const atP = await openAtPayments(); const g = hold(FP + '/');
      try {
        await ev(`${rowOf(FP)}.click(); true`);
        const asked = !!(await until(() => (g.n ? true : null), 4000));
        const typed = await typeInBox(nm), before = await boxNow();
        await watchTree(); g.open();
        const drawn = !!(await until(`window.__treeDrawn === true`, 6000)), after = await boxNow();
        const madeIt = await (async () => { await key('Enter'); return !!(await until(() => (fs.existsSync(path.join(HOME, 'work/payments/b0a7f-选', nm)) ? true : null), 4000)); })();
        return { atP, asked, typed, before, drawn, after, madeIt };
      } finally { g.open(); await closeIfOpen(); await reset(); try { fs.rmSync(path.join(HOME, 'work/payments/b0a7f-选', nm), { recursive: true, force: true }); } catch { } }
    };
    const formed = (which, x) => {
      const why = !x ? 'no scene came back' : x.notFormed ? x.notFormed : x.atP === false ? 'the picker\'s opening never ended (its search box never focused)' : x.asked === false ? 'its listing was never asked at the hub\'s door (nothing to hold)' : x.typed === false ? 'the make box never opened' : null;
      if (why) { sceneNotFormed(which, why); return false; } return true;
    };
    const kept = (x, nm) => !!x && x.typed !== false && !!x.before && x.before.value === nm && x.before.focused && x.drawn && !!x.after && x.after.value === nm && x.after.focused && x.madeIt;
    const wiped = (x, nm) => !!x && x.typed !== false && !!x.before && x.before.value === nm && x.drawn && !!x.after && (x.after.value !== nm || !x.after.focused) && !x.madeIt;
    const o1 = await opening('b0a7f-开'), i1 = await idle(), t1 = await toggled('b0a7f-展'), s1 = await selected('b0a7f-选中');
    if (formed('B-0a7f (1) the opening\'s late draw', o1)) ok('B-0a7f (1) THE OPENING\'s late draw (its home listing held, then let go): the name typed in «新建文件夹», its focus and its make stay — Enter makes the folder', gateOf(known) && gateOf(o1.asked) && verdictOf(kept(o1, 'b0a7f-开')), o1);
    if (formed('B-0a7f (2) a person who has not acted', i1)) ok('B-0a7f (2) a person who has NOT acted since the open still gets the search box\'s focus at the opening\'s end', gateOf(i1.asked) && gateOf(i1.drawn) && verdictOf(i1.searchHas), i1);
    if (formed('B-0a7f (3) toggle\'s late draw', t1)) ok('B-0a7f (3) TOGGLE\'s late draw (a fresh folder unfolded, its listing held): the typed name, its focus and its make stay', gateOf(known) && gateOf(t1.atP) && gateOf(t1.asked) && verdictOf(kept(t1, 'b0a7f-展')), t1);
    if (formed('B-0a7f (4) select\'s late draw', s1)) ok('B-0a7f (4) SELECT\'s late draw (a fresh folder chosen, its own listing held): the typed name, its focus and its make stay', gateOf(known) && gateOf(s1.atP) && gateOf(s1.asked) && verdictOf(kept(s1, 'b0a7f-选中')), s1);
    // THE RELEASE's DRAWS (t-rel0a7f.html), the same scenes: each RED — the name wiped or the focus taken, nothing made
    await load(false, 't-rel0a7f.html');
    try {
      await reset(); await openAtPayments(); await closeIfOpen(); await reset();   // a fresh page: the picker's world read once, as the cured page's had been
      const ro = await opening('b0a7f-开-红'), ri = await idle(), rt = await toggled('b0a7f-展-红'), rs = await selected('b0a7f-选中-红');
      if ([['(1)', ro], ['(2)', ri], ['(3)', rt], ['(4)', rs]].map(([k, x]) => formed(`B-0a7f RED CONTROL ${k} on the release\'s draws`, x)).every(Boolean)) ok('B-0a7f RED CONTROLS on the release\'s draws: (1) the opening\'s late draw wipes the typed name and the search box takes the focus; (3) toggle\'s and (4) select\'s late draws wipe it — Enter makes nothing; (2) a person who has not acted gets the search box\'s focus there too',
        gateOf(known) && gateOf(ro.asked) && gateOf(wiped(ro, 'b0a7f-开-红')) && gateOf(/pf-pk-q/.test(String(ro.after && ro.after.active))) && gateOf(rt.asked) && gateOf(wiped(rt, 'b0a7f-展-红')) && gateOf(rs.asked) && gateOf(wiped(rs, 'b0a7f-选中-红')) && gateOf(ri.drawn) && verdictOf(ri.searchHas), { ro, ri, rt, rs });
    } finally { await load(false, 't.html'); }
  }
  const k = await sceneK('r5728-点自己');
  okPlaced([k], 'r5728 ⑪b (k): a click on the folder the make was sent from (already selected) while the make is out, then the press — no act: the press waits and the MADE folder is committed',
    k.placed && k.shown && k.boxGone && k.footAtPress === '~/work/payments' && k.openAfter === true && k.heldAtPress && k.committed === '~/work/payments/r5728-点自己' && k.commits.length === 1, k);
  // THE RELEASE's PICKER (t-rel5671.html), the same three scenes: each RED
  await load(false, 't-rel5671.html');
  try {
    const ra = await sceneA('r5671-父等-红'), rb = await sceneB('r5671-建等-红'), rc = await sceneC('r5671-败-红');
    okPlaced([ra, rb, rc], 'r5671 ⑪b RED CONTROLS on the release\'s picker: (a) the press inside the parent\'s hold commits the PARENT; (b) the press inside the make\'s hold closes the picker at once and commits the PARENT; (c) the press before a failing make commits the PARENT',
      ra.placed && ra.committed === '~/work/payments' && rb.placed && rb.openAtPress === false && rb.committed === '~/work/payments' && rc.placed && rc.committed === '~/work/payments', { ra, rb, rc });
  } finally { await load(false, 't.html'); }
  await load(false, 't-nolive5671.html');
  try {
    const rd = await sceneD('r5671-取消-红');
    okPlaced([rd], 'r5671 ⑪b (d) RED CONTROL (the waiting press without its live check): the made folder is committed after the Cancel', rd.placed && rd.closed && rd.onDisk && rd.answered && rd.committed === '~/work/payments/r5671-取消-红', rd);
  } finally { await load(false, 't.html'); }
  // the count WITHOUT its guard (t-noguard5728.html, 7b8ca341a's): the same click is an act — the press commits the PARENT at once
  await load(false, 't-noguard5728.html');
  try {
    const rk = await sceneK('r5728-点自己-红');
    okPlaced([rk], 'r5728 ⑪b (k) RED CONTROL (every click an act, the selected folder\'s too): the press after the click on the sent-from row commits the PARENT at once, the make still out',
      rk.placed && rk.shown && rk.boxGone && rk.openAfter === false && rk.committed === '~/work/payments' && rk.commits.length === 1, rk);
  } finally { await load(false, 't.html'); }
  // 6e38d5a67's PICKER (t-tip5671.html), the same scenes: each RED as that commit behaves
  await load(false, 't-tip5671.html');
  try {
    const rb2 = await sceneB('r5715-建等-红'), re = await sceneE('r5715-另选-红', false), rf = await sceneE('r5715-双击-红', true), rg = await sceneG('r5715-不拉回-红'), rh = await sceneH('r5715-败-另选-红'), rj = await sceneJ('r5715-第一-红', 'r5715-第二-红');
    okPlaced([rb2, re, rf, rg, rh, rj], 'r5715 ⑪b RED CONTROLS on 6e38d5a67\'s picker: (b) the waiting button shows nothing; (e) the press after another folder\'s click waits and commits the MADE folder; (f) so does the double click; (g) the answer pulls the selection back to the made folder; (h) the failed make says nothing anywhere (the press committed at once: the answer was in the page); (j) the second name is dropped unsaid',
      rb2.placed && !!rb2.button && rb2.button.busy === null && rb2.committed === '~/work/payments/r5715-建等-红'
      && re.placed && re.shown && re.openAfter === true && re.first === null && re.commits.length === 1 && re.commits[0] === '~/work/payments/r5715-另选-红'
      && rf.placed && rf.shown && rf.openAfter === true && rf.first === null && rf.commits.length === 1 && rf.commits[0] === '~/work/payments/r5715-双击-红'
      && rg.placed && rg.shown && rg.footBefore === X && rg.answered && rg.foot === '~/work/payments/r5715-不拉回-红'
      && rh.placed && rh.shown && rh.boxGone && rh.hubAnswered && rh.inPage && rh.committed === X && rh.said.length === 0
      && rj.placed && rj.held && rj.makes === 1 && rj.note === null && rj.onDisk && rj.second === false,
      { rb2, re, rf, rg, rh, rj });
  } finally { await load(false, 't.html'); }
}

console.log('\n── ⑪c BROWSE… OPENS WHERE THE BOX STANDS, OUTSIDE THE HOME FOLDER TOO ──');
{
  const FAR = mk(TMP, 'data/项目/方案', 2), HIDDEN = '~/.内部/草稿', MAC_FAR = mk(TMP, 'mac/Volumes/归档/2026', 1);
  mk(TMP, 'data/项目/预算', 1); mk(HOME, '.内部/草稿', 1);
  // the picker as a person sees it: the row marked in the tree (never a pinned one), whether it lies inside the tree's own box, the sections' names
  const seen = () => ev(`(() => { const tree = document.querySelector('.pf-pk-tree'); if (!tree) return null; const s = tree.querySelector('.pf-tn.sel:not(.pin)'), a = tree.getBoundingClientRect(), b = s && s.getBoundingClientRect(); return { marked: s ? s.dataset.sel : null, name: s ? s.querySelector('.pf-tnm').textContent : null, inView: !!b && b.top >= a.top - 1 && b.bottom <= a.bottom + 1, outside: [...tree.querySelectorAll('.pf-pk-root')].some((x) => x.textContent.trim() === '主目录之外'), foot: document.querySelector('.pf-pk-foot b')?.textContent, files: document.querySelectorAll('.pf-pk-right .pf-pv-row').length, home: tree.querySelectorAll('[data-sel^="~/"]').length }; })()`);
  const pick = (p) => ev(`(() => { const n = [...document.querySelectorAll('.pf-pk-right [data-sel]')].find((x) => x.dataset.sel === ${JSON.stringify(p)}); if (n) n.click(); return !!n; })()`);   // a folder in the right pane
  const tn = (p) => ev(`[...document.querySelectorAll('.pf-pk-tree .pf-tn:not(.pin)')].some((x) => x.dataset.sel === ${JSON.stringify(p)})`);
  const hold = async (text, host = '') => {   // the box holds the folder and the field has found it: Browse… reads what the person sees
    await ev(`document.getElementById('host').value = ${JSON.stringify(host)}; window.pf.refresh(); window.pf.set(${JSON.stringify(text)}, { commit: false }); true`);
    return !!(await until(`(() => { const v = window.pf.verdict(); return v.status === 'ok' && v.text === ${JSON.stringify('= ' + text)}; })()`, 8000));
  };
  const browse = async () => { await press('.path-field .pf-pick'); return !!(await until(`!!document.querySelector('.dialog.pf-picker .pf-pk-foot b')`, 8000)); };
  const marks = (p, view = true) => until(async () => { const s = await seen(); return s && s.marked === p && (s.inView || !view) && s.files > 0 ? s : null; }, 8000);   // (`view`: the opening brings the marked row into view; a choice beside the tree moves nothing)
  const take = async () => { await ev(`document.querySelector('.pf-pk-foot [data-act="go"]').click(); true`); return until(async () => (await log()).find((x) => x.ev === 'commit') || null, 4000); };
  // (a box left commits what it holds 150 ms later: the next scene's text would be taken by that, before its own press)
  const clean = async () => { await reset(); await sleep(250); await ev('window.__log.length = 0; true'); };
  const cancel = async () => { await ev(`document.querySelector('.pf-pk-foot [data-act="cancel"]')?.click(); true`); await clean(); };

  const held1 = await hold(FAR), open1 = await browse(), s1 = await marks(FAR);
  ok('⑪c Browse… with a folder outside the home folder: the picker opens, that folder is marked in the tree under «主目录之外», in view, with what is in it beside', gateOf(held1) && gateOf(open1) && !!s1 && s1.outside && s1.name === '方案' && s1.foot === FAR, s1 || { held1, open1, seen: await seen() });
  ok('⑪c …the folder beside it is there to choose too', verdictOf(await until(() => tn(TMP + '/data/项目/预算'), 4000)), null);
  await shot('11c-outside-home');
  const c1 = await take();
  ok('⑪c …and «选这个文件夹» takes it', gateOf(c1) && c1.how === 'picker' && c1.path === FAR && (await cwd()) === FAR, [await cwd(), c1]);
  await clean();
  const open2 = await browse(), s2 = await marks(FAR);
  ok('⑪c the next Browse… over an empty box opens at the folder it remembers, outside home too', gateOf(open2) && !!s2 && s2.outside, s2 || { open2, seen: await seen() });
  await cancel();
  const kept3 = await ev(`(() => { const ks = Object.keys(localStorage).filter((k) => k.startsWith('vs-path-field-node:') && localStorage.getItem(k) === ${JSON.stringify(FAR)}); for (const k of ks) localStorage.setItem(k, '/'); return ks.length; })()`);
  const open3 = await browse(), s3 = await until(async () => { const s = await seen(); return s && s.marked === '/' && s.inView && s.home > 0 ? s : null; }, 8000);
  ok('⑪c the root itself, the one remembered: marked, in view, named «/»', kept3 === 1 && gateOf(open3) && !!s3 && s3.outside && s3.name === '/', s3 ? { name: s3.name, outside: s3.outside } : { kept3, open3 });
  await cancel();
  const held13 = await hold('/', 'h-mac'); await ev(`document.getElementById('cwd').focus(); true`); await key('Enter'); const c13 = await until(async () => (await log()).find((x) => x.ev === 'commit') || null, 4000);
  ok('⑪c the stroke alone in the box of a field on my-mac, and Enter: the root there is taken (it was the home folder there; its red: test-path-field-model ⑧)', gateOf(held13) && gateOf(c13) && c13.how === 'enter' && c13.path === '/', { held13, c13 });
  await clean();
  const held4 = await hold(HIDDEN), open4 = await browse(), s4 = await marks(HIDDEN);
  ok('⑪c a folder behind a dot-folder, the box holding it: marked in the home folder\'s own tree (still never offered unasked: no other dot-folder)', gateOf(held4) && gateOf(open4) && !!s4 && !s4.outside && !(await tn('~/.config')), s4 || { held4, open4, seen: await seen() });
  await cancel();
  const held8 = await hold('~/.内部'), open8 = await browse(), s8 = await marks('~/.内部'), in8 = await tn(HIDDEN), to8 = await pick(HIDDEN), m8 = await marks(HIDDEN, false);
  ok('⑪c the dot-folder itself, then a folder in it chosen beside the tree: it stands in the tree, and is the one marked', gateOf(held8) && gateOf(open8) && !!s8 && in8 === true && gateOf(to8) && !!m8 && m8.foot === HIDDEN, { held8, open8, s8, in8, to8, m8 });
  await cancel();
  const held12 = await hold('~'), open12 = await browse(), s12 = await marks('~'), un12 = await tn('~/.内部'), to12 = await pick('~/.内部'), m12 = await marks('~/.内部', false);
  ok('⑪c opened at home, a dot-folder chosen beside the tree: not offered before, and marked in the tree once it is the chosen one', gateOf(held12) && gateOf(open12) && !!s12 && un12 === false && gateOf(to12) && !!m12 && m12.foot === '~/.内部', { held12, open12, s12, un12, to12, m12 });
  await cancel();
  const held9 = await hold(TMP + '/home'), open9 = await browse(), s9 = await marks(TMP + '/home'), twin9 = await tn(HOME), to9 = await pick('~'), m9 = await marks('~', false);
  ok('⑪c the folder above the home folder: the home folder in it is the tree\'s own «主目录», chosen and filled, never a second row of another name', gateOf(held9) && gateOf(open9) && !!s9 && twin9 === false && gateOf(to9) && !!m9 && m9.foot === '~', { held9, open9, s9, twin9, to9, m9 });
  await cancel();
  const held5 = await hold(MAC_FAR, 'h-mac'), open5 = await browse(), s5 = await marks(MAC_FAR);
  const c5 = s5 ? await take() : null;
  ok('⑪c the same on another machine (my-mac): opened, marked, in view, taken', gateOf(held5) && gateOf(open5) && !!s5 && s5.outside && gateOf(c5) && c5.how === 'picker' && c5.path === MAC_FAR, s5 ? [s5, c5] : { held5, open5, seen: await seen() });
  await clean();
  // RED CONTROL: the climb ends, but the tree has no place for the folder (it holds home and the mounts alone, dot-folders left out)
  try {
    await load(false, 't-noplace.html');
    const settled = async (p) => (await until(async () => { const s = await seen(); return s && s.foot === p && s.files > 0 && s.home > 0 ? s : null; }, 8000));
    const h6 = await hold(FAR), o6 = await browse(), r6 = await settled(FAR); await cancel();
    const h7 = await hold(HIDDEN), o7 = await browse(), r7 = await settled(HIDDEN); await cancel();
    ok('⑪c RED CONTROL (a tree of the home folder and the mounts alone): the folder is named below as the chosen one and its files are shown, but nothing is marked in the tree — outside home, and behind a dot-folder', gateOf(h6) && gateOf(o6) && gateOf(r6) && r6.marked === null && gateOf(h7) && gateOf(o7) && gateOf(r7) && r7.marked === null, { h6, o6, r6, h7, o7, r7 });
    const h11 = await hold(TMP + '/home'), o11 = await browse(), r11 = await settled(TMP + '/home'), to11 = await pick(HOME); await sleep(1500); const s11 = await seen(); await cancel();
    ok('⑪c RED CONTROL: the home folder by another name in the one above it: chosen, and nothing of it is ever shown', gateOf(h11) && gateOf(o11) && gateOf(r11) && gateOf(to11) && s11.foot === HOME && s11.files === 0, { h11, o11, r11, to11, s11 });
    await load(false, 't-nostep.html');
    const h10 = await hold('~/.内部'), o10 = await browse(), r10 = await settled('~/.内部'), in10 = await tn(HIDDEN); await cancel();
    ok('⑪c RED CONTROL: opened at a dot-folder, it is marked, and what lies in it is not drawn', gateOf(h10) && gateOf(o10) && gateOf(r10) && r10.marked === '~/.内部' && in10 === false, { h10, o10, r10, in10 });
    const h12 = await hold('~'), o12 = await browse(), r12 = await settled('~'), to12r = await pick('~/.内部'), m12r = await settled('~/.内部'); await cancel();
    ok('⑪c RED CONTROL: without the step to the chosen folder, a dot-folder chosen beside the tree is marked nowhere', gateOf(h12) && gateOf(o12) && gateOf(r12) && r12.marked === '~' && gateOf(to12r) && gateOf(m12r) && m12r.marked === null, { h12, o12, r12, to12r, m12r });
  } finally { await load(false, 't.html'); }
  await ev(`(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('vs-path-field-node:')) localStorage.removeItem(k); return true; })()`);
}

console.log('\n── ⑫ IME ──');
{
  await press('#cwd');
  await cdp('Input.imeSetComposition', { text: 'he', selectionStart: 2, selectionEnd: 2 });
  await sleep(200);
  await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 229, nativeVirtualKeyCode: 229 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 229 });
  ok('a composing Enter (keyCode 229) never picks / commits', !(await log()).some((x) => x.ev === 'commit'), await log());
  await cdp('Input.insertText', { text: '合同' });
  const r = await until(async () => { const x = await rows(); return x.length && x[0].path === '~/work/contracts' ? x : null; }, 5000);
  ok('the composed word (合同) finds ~/work/contracts by its link alias ~/合同', !!r && verdictOf(r[0].chips.some((c) => /别名.合同./.test(c))), r || (await rows()));
  await key('Escape'); await reset();
}

console.log('\n── ⑬ never offered unasked ──');
{
  await press('#cwd'); await type('~/');
  const r = await until(async () => { const x = await rows(); return x.some((y) => y.path === '~/work') ? x : null; }, 5000);
  ok('~/ lists the home without ~/vibespace (the checkout) or ~/.config', !!r && !r.some((x) => x.path === '~/vibespace' || x.path === '~/.config'), r);
  await clear(); await type('~/vibespace');
  const vv = await until(async () => { const v = await ev('window.pf.verdict()'); return v && v.status === 'ok' ? v : null; }, 5000) || await ev('window.pf.verdict()');   // (B-ckpt61: the machine's answer waited for, never a 450 ms sleep)
  ok('typed explicitly, it resolves', vv.status === 'ok' && vv.path === HOME + '/vibespace', vv);
  await key('Escape'); await reset();
}

console.log('\n── ⑭ the phone ──');
{
  await load(true);
  await press('#cwd'); await type('pay');
  await until(listOpen, 4000);
  const inFlow = await ev(`(() => { const l = document.querySelector('.pf-list'); return !!l && !l.classList.contains('pf-float') && !!l.closest('.path-field'); })()`);
  ok('on the phone the list sits in the flow under the field (not floating)', verdictOf(inFlow), null);
  await shot('14-phone');
}

console.log('\n── ⑯ the mounts dialog\'s Save while a field is edited (B-5736\'s follow) ──');
{
  // THE SCENE (r1218 5): Save commits the fields one after another; field B's answer is HELD (a stall placed in the listing's reply),
  // ONLY B's text (A's asks answered), and while it is held the person edits field A to another folder. A's box no longer shows the path its press took: its value is
  // nothing (B-5736), so the Save asks A again, once, and saves what A's box shows. (RED: the tip before the follow, 3ee1ed432 — no
  // re-check: A saved its OLD folder under the new text)
  await load();
  await ev('window.mkMounts()');
  const inA = `document.querySelectorAll('#b5736-dlg .path-field input')[0]`, inB = `document.querySelectorAll('#b5736-dlg .path-field input')[1]`;
  const fieldsSeen = await until(`document.querySelectorAll('#b5736-dlg .path-field input').length === 2`, 5000);
  ok('⑯ the real mounts dialog draws its two folder fields (the field at the door)', !!fieldsSeen, await ev(`document.querySelectorAll('#b5736-dlg .path-field input').length`));
  const focusType = async (which, text) => { await ev(`(() => { const i = ${which}; i.focus(); i.select(); return true; })()`); await type(text); };
  await focusType(inA, '~/work/payments');
  await ev(`(() => { ${inB}.focus(); return true; })()`);   // A left: its blur commits ~/work/payments (answered)
  const aTook = await until(`(() => { const v = ${inA}._pathField.value(); return v && v.path === ${JSON.stringify(path.join(HOME, 'work/payments'))} ? v.path : null; })()`, 8000);
  ok('⑯ A took ~/work/payments on its blur (its value is that folder)', !!aTook, aTook);
  const held = holdPath('/api/dir-complete', '~/work/contracts');   // ONLY B's text is held: A's own asks are answered
  await focusType(inB, '~/work/contracts');
  await ev(`(() => { document.querySelector('#b5736-dlg .btn-create').click(); return true; })()`);   // Save: A judged, then B's press waits on its held answer
  const aJudged = await until(`(() => { const v = ${inA}._pathField.value(); return v && v.path === ${JSON.stringify(path.join(HOME, 'work/payments'))} && document.querySelector('#b5736-dlg .btn-create').disabled ? true : null; })()`, 8000);
  ok('⑯ the Save took A and now waits on B (B\'s text held, the Save still running)', !!aJudged, await ev(`({ a: ${inA}._pathField.verdict(), busy: document.querySelector('#b5736-dlg .btn-create').disabled })`));
  await focusType(inA, '~/work/compute-deal');   // the person edits A while B's answer is held (A's own ask is answered)
  const aShows = await until(`(() => { const v = ${inA}._pathField.verdict(); return v.status === 'ok' && v.path === ${JSON.stringify(path.join(HOME, 'work/compute-deal'))} ? v.path : null; })()`, 8000);
  ok('⑯ A\'s line shows the folder its box now holds (~/work/compute-deal), while B is still held', !!aShows, await ev(`${inA}._pathField.verdict()`));
  held.open();
  const saved = await until('window.__saved', 10000);
  // r8987: …and how many of B's asks the page GAVE UP while held — its typed ask, aborted by the Save's own press once the debounce had
  // sent it (a slow runner): the ask that, counted after the hold, never ended
  console.log('  · ⑯ the Save (the facts judged): ' + JSON.stringify({ saved, boxA: await ev(`${inA}.value`), err: await ev(`document.querySelector('#b5736-dlg .cfg-err')?.textContent || ''`), heldAsks: held.n, gaveUpHeld: held.gaveUp }));
  ok('⑯ the Save saves what A\'s box SHOWS when it took (~/work/compute-deal, asked again once), never the folder of A\'s earlier press', !!saved && saved.a === path.join(HOME, 'work/compute-deal') && saved.b === path.join(HOME, 'work/contracts'), saved);
  await ev(`document.getElementById('b5736-dlg')?.remove(); true`);
}

console.log('\n── ⑰ the page\'s one gate: twelve folder fields set at once (B-f3a1, ruled r1279) ──');
{
  // A page builds twelve folder fields and a DOOR sets all twelve at once; every check the machine gets is HELD (a stall placed in the
  // listing's reply — a machine that does not reply). The page's ONE gate (four in flight, one kept for a person's asks): the machine
  // never has more than THREE of the doors' checks; the PERSON then types in the twelfth field (its door ask still queued) and that
  // check reaches the machine AT ONCE, while the three are still held; released, the doors' follow, never more than four at once.
  // (RED: the release before this unit — no gate: the browser's own six at once, the person's behind them)
  await load();
  await ev('window.mkMany(12)');
  DIRQ.on = true; DIRQ.now = 0; DIRQ.max = 0; DIRQ.order.length = 0;
  const held = holdPath('/api/dir-complete');
  await ev(`(() => { window.many.forEach((pf, k) => pf.set('~/work/door-' + k, { commit: false })); return true; })()`);   // a door sets all twelve
  const three = await until(() => (DIRQ.order.length >= 3 ? DIRQ.order.slice() : null), 8000);
  await ev(`(() => { const i = document.getElementById('many-11'); i.focus(); i.select(); return true; })()`);
  await type('~/work/payments');   // the PERSON types: the debounced ask is the person's — it takes the kept slot (no press: nothing aborted and sent again)
  const personArrived = await until(() => (DIRQ.order.includes('~/work/payments') ? DIRQ.order.slice() : null), 8000);
  const whileHeld = { arrived: DIRQ.order.length, now: DIRQ.now, max: DIRQ.max };
  held.open();
  const all = await until(() => (DIRQ.order.length >= 12 && DIRQ.now === 0 ? DIRQ.order.slice() : null), 15000);
  DIRQ.on = false;
  console.log('  · ⑰ the machine\'s view (the facts judged): ' + JSON.stringify({ firstThree: three, whileHeld, max: DIRQ.max, order: all || DIRQ.order.slice() }));
  ok(`⑰ the doors never have more than THREE checks in flight — the fourth slot is kept for a person (held: ${three ? three.length : 0} arrived, none more)`, !!three && !!personArrived && personArrived.indexOf('~/work/payments') === 3 && verdictOf(personArrived.slice(0, 3).every((t) => t.startsWith('~/work/door-'))), { three, personArrived });
  ok(`⑰ the PERSON's check reaches the machine AT ONCE, while the doors' three are still held (4th arrival; in flight then: ${whileHeld.now})`, !!personArrived && whileHeld.arrived === 4 && whileHeld.now === 4, whileHeld);
  ok(`⑰ the page never has more than four checks in flight (most at once: ${DIRQ.max}); field 11's door ask, superseded by the person's, never reaches the machine`, DIRQ.max === 4 && !!all && all.filter((t) => t === '~/work/door-11').length === 0, { max: DIRQ.max, all });
  await ev(`document.getElementById('many')?.remove(); true`);
}

console.log('\n── ⑱ THE LATE FACTS DRAWN (主开发 r1633 / r1636, both roads): a kid\'s own fact lands after the answer — ONE quiet re-ask, marked late, brings it ──');
{
  // r8987 (主开发, the placement of both hosted proofs' 900 s): THE HUB's OPEN COUNT, placed — an ask the page GIVES UP while the suite
  // holds it. Counted at its arrival, it ends at its close (while still held); counted at the old place (after the hold — the RED, the
  // count as it stood until r8987) it is counted only at its release, after its close, and never ends: the route answered it (into a
  // closed connection) and the old count still holds it
  {
    const T0 = '~/pfc-gave-up/';
    const held = holdPath('/api/dir-complete', T0); OLD_PLACE.text = T0; OLD_PLACE.n = 0; OLD_PLACE.atArrival = 0; OLD_PLACE.answered = false;
    try {
      await ev(`(() => { window.__gaveUp = new AbortController(); fetch('/api/dir-complete?path=' + encodeURIComponent(${JSON.stringify(T0)}) + '&bases=%5B%5D&kind=folder', { signal: window.__gaveUp.signal }).catch(() => {}); return true; })()`);
      const arrived = !!(await until(() => (held.n >= 1 ? true : null), 4000)), heldOpen = OLD_PLACE.atArrival;   // in the hold, counted open (1)
      await ev('window.__gaveUp.abort(); true');
      const heard = !!(await until(() => (held.gaveUp >= 1 ? true : null), 4000));   // the page gave it up: its close, heard by the hold
      const ended = !!(await until(() => (OLD_PLACE.atArrival === 0 ? true : null), 2000));   // counted at its arrival: that close ends it while it is held
      held.open();
      const answered = !!(await until(() => (OLD_PLACE.answered ? true : null), 4000));   // released: the route answered it, into a closed connection
      const oldEnded = !!(await until(() => (OLD_PLACE.n === 0 ? true : null), 2000));
      const G = { arrived, heldOpen, heard, gaveUp: held.gaveUp, ended, answered, oldCount: OLD_PLACE.n, oldEnded, open: OPEN.n };
      if (!arrived || !heard || !answered) sceneNotFormed('⑱ the hub\'s open count (r8987)', `the page's ask never stood in the hold, or its giving up was never heard there, or the route never answered it once let go — ${JSON.stringify(G)}`);
      else ok(`⑱ THE HUB's OPEN COUNT (r8987): an ask the page gave up while held — counted open in the hold (${G.heldOpen}) — ends at its close (${G.ended}); RED, the old place (after the hold): counted at its release, after its close, it never ends (still ${G.oldCount} once the route answered it)`,
        G.heldOpen === 1 && ended && G.oldCount === 1 && !oldEnded, G);
    } finally { held.open(); OLD_PLACE.text = null; }
  }
  // the machine's road: the REAL agent of this tree (the built bundle) collects the facts THERE; this hub shapes them (hosts.dirSlice)
  const { DeviceManager } = require('../src/agentd/client.js');
  process.env.VIBESPACE_AGENTD_ROOT = AGENT_ROOT;   // its end stands armed from the suite's first lines (cleanup)
  const dmP = new DeviceManager({ dataDir: path.join(TMP, 'pair-data'), bundlePath: path.join(REPO, 'data/bin/vibespace-agentd.js'), version: '0.0.0-t', nodeModules: path.join(REPO, 'node_modules'), log: () => { } });
  let paired = null, connectTm = null; try { await Promise.race([dmP.connect(), new Promise((_, rej) => { connectTm = setTimeout(() => rej(new Error('no connection within 30 s (r8987: the section\'s waits are bounded)')), 30e3); })]); paired = dmP; } catch (e) { ok('⑱ the paired machine\'s agent starts (this tree\'s bundle)', false, String(e.message || e)); } finally { clearTimeout(connectTm); }
  hm._devices = new Map([...(hm._devices || []), ['h-pair', paired]]);
  const asksOf = (dir) => ev(`performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.includes('dir-complete') && decodeURIComponent(u).includes('path=~/${dir}/'))`);
  const start = async (hostVal, dir) => {
    await reset();
    await ev(`(() => { const s = document.getElementById('host'); if (![...s.options].some((o) => o.value === 'h-pair')) s.add(new Option('paired', 'h-pair')); s.value = ${JSON.stringify(hostVal)}; window.pf.refresh(); performance.clearResourceTimings(); document.getElementById('cwd').focus(); return true; })()`);
    await type(`~/${dir}/`);
  };
  // ⑱ (主开发 r4197) EVERY LEG STANDS ON ITS OWN FACTS, on both roads. Every folder of the section is made HERE, once, so the home's time
  // never moves inside the section (a new home folder makes every home folder's own «self» fact owed again, src/dir-collect.js selfOf,
  // and those calls take the suite's ONE worker at a leg's kid's facts call: refused, late at once, not kept — the cold case). Each leg
  // has its own folder and kid that no other leg lists or reads. The kid is the suite's dead-path stand-in (src/dir-ops.js deadStandIn;
  // VIBESPACE_DIROPS_TEST=1 above the hub's pool and in the device agent's kept environment): its facts read is HELD in the worker that
  // reads it — `.held` once it began, `.left` once it returned — and only its own leg's `.go` lets it go, so «not returned when the
  // re-ask arrived» and «returned before its reply went out» are facts of the placement. Before each leg's ask the road's facts are
  // placed by the suite's own direct asks of the home until the road's own reply says nothing is owed (its `factsLate` false), and the
  // leg's own ask waits at the door until the road is settled (the hub: its pool idle, its counters idle; both: no other ask open). On
  // this hub the collector's own count of refused calls is read across the road. Every red control first proves its road happened. No
  // bound raised, no retry, no sleep that guesses
  const deadKid = (dir, name = 'vs-dead-kid') => { const k = path.join(HOME, dir, name); fs.mkdirSync(path.join(k, '.git'), { recursive: true }); const old = (Date.now() - 3600e3) / 1000; fs.utimesSync(k, old, old); fs.utimesSync(path.join(HOME, dir), old, old); return k; };
  const KIDS = {}; for (const d of ['lateh', 'tiph', 'redh', 'neverh' /* 主开发 r11046: the never-let-go red */, 'pasth', 'latep', 'redp', 'pastp', 'rcpth', 'rcptp']) KIDS[d] = deadKid(d);
  const kB = deadKid('busyh', 'vs-dead-a'), kZ = deadKid('busyh', 'vs-dead-zz');
  const began = (k) => fs.existsSync(path.join(k, '.held')), hasLeft = (k) => fs.existsSync(path.join(k, '.left'));
  const isHeld = (k) => began(k) && !hasLeft(k), letGo = (k) => fs.writeFileSync(path.join(k, '.go'), '');
  const idleNow = () => (app.locals.safeFs.stats().inflight === 0 ? true : null);
  const hubSlice = () => app.locals._dirSlice;
  const refusedNow = () => hubSlice().stats().noIdle.refused;
  const countersIdle = () => Object.values(hubSlice()._counters).every((c) => c.busy === 0 && c.q.length === 0);
  // the road settled: no other ask open at the hub (`own` = the leg's own ask held at the door), and on this hub its pool and counters idle
  const settled = (hostVal, own = 0) => (OPEN.n <= own && (hostVal || (idleNow() && countersIdle())) ? true : null);
  const homeAsk = (hostVal) => `${BASE}${hostVal ? `/api/hosts/${hostVal}/dir-complete` : '/api/dir-complete'}?path=${encodeURIComponent('~/')}&bases=${encodeURIComponent('["~"]')}&probe=${encodeURIComponent('[]')}&q=&kind=folder`;
  // the road's facts PLACED (never a leg's judged ask): the home asked directly until the road's own reply owes nothing, the road settled
  // r8987: EVERY WAIT OF THE SECTION BOUNDED — each ask the suite makes itself (ASK_MS), each road's placement (WARM_MS: a road whose
  // hub was never quiet there is NOT FORMED by its own name, never judged, its page never asked; quiet and still owing facts, it runs
  // on and is judged), the section itself (SECTION_MS: a road not begun by then is NOT FORMED, never run). What held a road is printed
  // with it: the three parts of `settled` and its last own reply
  const ASK_MS = 8000, WARM_MS = 45e3, SECTION_MS = 420e3, sectionEnd = Date.now() + SECTION_MS;
  const askHub = (url) => fetch(url, { signal: AbortSignal.timeout(ASK_MS) }).then((r) => r.json()).catch(() => null);
  const roadState = (hostVal, d) => ({ open: OPEN.n, ...(hostVal ? {} : { inflight: app.locals.safeFs.stats().inflight, counters: Object.fromEntries(Object.entries(hubSlice()._counters).map(([c, v]) => [c, { busy: v.busy, q: v.q.length }])) }), last: d ? { listing: !!d.listing, factsLate: !!d.factsLate, partial: !!d.partial } : null });
  // (a placement that ends unsettled is NOT FORMED only when the hub was NEVER quiet at a try — `quietTries` 0; quiet, and its replies
  // still owing facts, the road runs on and its legs JUDGE it: a product's facts that never land are a red, never «not formed»)
  let warmWhy = null;
  const warmUp = async (hostVal) => {
    const end = Math.min(Date.now() + WARM_MS, sectionEnd); let d = null, quietTries = 0; warmWhy = null;
    for (let i = 0; i < 40 && Date.now() < end; i++) {
      if (await until(() => settled(hostVal), Math.min(5000, end - Date.now()))) quietTries++;
      d = await askHub(homeAsk(hostVal));
      if (d && d.listing && !d.factsLate && settled(hostVal)) return true;
    }
    warmWhy = { quietTries, ...roadState(hostVal, d) };
    return false;
  };
  // THE HELD ASK's OWN PROBES placed (r4234 — row 794: a leg's probe stats, kept 30 s from landing, had expired by its turn; stated
  // again on the one worker beside its listing, refused and re-asked past the reply's budget, they were still out at the kid's facts
  // call): the home asked directly with EXACTLY that ask's probe list until its reply says none late, none failed and nothing owed
  const probeAsk = (hostVal, probe) => `${BASE}${hostVal ? `/api/hosts/${hostVal}/dir-complete` : '/api/dir-complete'}?path=${encodeURIComponent('~/')}&bases=${encodeURIComponent('["~"]')}&probe=${encodeURIComponent(probe)}&q=&kind=folder`;
  const warmProbes = async (hostVal, probe, D) => {
    const end = Math.min(Date.now() + WARM_MS, sectionEnd); let quietTries = 0;
    for (let i = 0; i < 40 && Date.now() < end && !D.cut; i++) {
      if (await until(() => (D.cut || settled(hostVal, 1) ? true : null), Math.min(5000, end - Date.now()))) quietTries++;
      if (D.cut) return { ok: false, quietTries };
      const d = await askHub(probeAsk(hostVal, probe));
      if (d && d.listing && !d.partial && !d.factsLate && !d.rowsLate && !(d.probesLate || []).length && !(d.probesFailed || []).length && settled(hostVal, 1)) return { ok: true, quietTries };
    }
    return { ok: false, quietTries };
  };
  // the door of a leg's own ask: its probes placed, then the road settled (its listing is the one call it makes before the kid's)
  // (r8987: each road's door is its own — `passes` says whether its ask went through placed; `cut`, set when its leg ends, lets an ask
  // still waiting there go at once; a leg's end shuts its door and its late hook)
  const DOORS = new Map();
  const doorFor = (hostVal, D) => async (req) => { D.asks++; const w = await warmProbes(hostVal, String(req.query.probe || '[]'), D); const quiet = !!(await until(() => (D.cut || settled(hostVal, 1) ? true : null), 5000)) && !D.cut; D.passes.push({ placed: w.ok, quiet, quietTries: w.quietTries }); };
  const openDoor = (hostVal, dir) => { const D = { cut: false, asks: 0, passes: [] }; DOORS.set(dir, D); ASK_DOOR.set(`~/${dir}/`, doorFor(hostVal, D)); return D; };
  const shut = (dir, ...kids) => { const D = DOORS.get(dir); if (D) D.cut = true; ASK_DOOR.delete(`~/${dir}/`); LATE_HOOK.on.delete(`~/${dir}/`); for (const k of [KIDS[dir], ...kids]) if (k) letGo(k); };
  // a door's verdict on its n-th ask: 'none' (the page never sent it — the page's red, judged), 'placed', 'owed' (its hub quiet, its replies
  // still owing facts — let go and JUDGED: the product's facts that never land are a red), or 'unplaced' (its hub never quiet: NOT FORMED);
  // waited the door's own longest (its placement, its last ask, its quiet look)
  const doorPass = async (D, n) => { if (!(await until(() => (D.asks >= n ? true : null), 6000))) return 'none'; await until(() => (D.passes.length >= n ? true : null), WARM_MS + ASK_MS + 10e3); const p = D.passes[n - 1]; return p && p.placed ? 'placed' : p && p.quietTries ? 'owed' : 'unplaced'; };
  const drawnAs = (dir, name) => ev(`(() => { const r = [...document.querySelectorAll('.pf-list .pf-item')].find((x) => x.querySelector('.pf-path').textContent.replace(/^\\u200e/, '') === '~/${dir}/${name}'); return r ? (r.querySelector('.pf-chip[title="git"]') ? 'git' : 'row') : 'none'; })()`);
  // what a reply carried for the kid (its listing's own entry), read as the route sends it
  // …and, printed, what the page makes of it by the page model's own word (src/path-field-model.js replyKind): its kind, whether it
  // carried a listing at all, its error words (r4235: a late reply the page does not merge — what it carried, and whether any is dropped)
  const PFM18 = require('../src/path-field-model.js');
  // …and the MOMENT it is handed to the route's json, before it is sent (`sentAt`, with `atSend` read then): the page cannot take a reply
  // before that moment, so every receipt is read against it — never against the route's `finish`, which Node emits only once its loop
  // turns after the bytes are out (r4345: the mirror's paired control read «not received» on a reply the page had taken before it)
  const readOut = (res, dir, name, into, atSend = null) => { const send = res.json.bind(res); res.json = (b) => { const e = b && b.listing && b.listing.dirs && b.listing.dirs[`~/${dir}/${name}`]; into.carried = !!(e && e.git); into.reply = { kind: PFM18.replyKind(b), listing: !!(b && b.listing), kid: !!e, partial: !!(b && b.partial), error: String((b && b.error) || '').slice(0, 160) }; if (!into.sentAt) { if (atSend) atSend(); into.sentAt = Date.now(); } return send(b); }; };
  // the page's own word that it TOOK a reply handed over at or after `sentAt` (the same machine's clock) as the field's current one —
  // merged, the model told and the rows painted in that same step (src/lib/path-field.js sliceAsk: trace, then fire → paint)
  const taken = async (sentAt) => (await ev(`window.pf.trace().some((x) => x.at >= ${sentAt} && x.how === 'current' && x.listing)`));
  // …and its word that it RECEIVED a reply handed over at or after `sentAt`, whatever it made of it (past the bound: a late reply that is not a
  // complete listing is not merged — r1636 — and is still the reply the leg reads the badge after; row 794's paired leg)
  const received = async (sentAt) => (await ev(`window.pf.trace().some((x) => x.at >= ${sentAt})`));
  // r6018 (主开发, the receipt leg out of the kit's paired class — r5984): THE REPLY's OWN ENTRY — the field's FIRST trace entry at or after
  // `sentAt` (the trace is pushed in the order the page took its replies): the receipt of the reply handed over at `sentAt`, read once
  // the page has it. «Any entry at or after a moment» also counts a LATER reply of the field (a re-ask, a chips ask) — under a paired
  // run's load one landed after the route's finish and the receipt leg's red did not form
  const entryOf = async (sentAt) => (await ev(`(() => { const t = window.pf.trace().find((x) => x.at >= ${sentAt}); return t ? { at: t.at, my: t.my, how: t.how, listing: t.listing } : null; })()`));
  const letGoWhenHeld = (k) => { until(() => (isHeld(k) ? true : null), 3000).then(() => setImmediate(() => letGo(k))); };   // inside the re-ask's wait
  const letGoAtReply = (k, res) => res.on('finish', () => letGo(k));   // only once the re-ask's reply is out
  // 主开发 r11046 (the release 2.369.440's own hosted run, leg ⑱ «past the bound», try 1: «the read came back (false; refused: 1)», the next
  // ask bringing the badge all the same): «THE READ CAME BACK» IS A FACT WAITED FOR — never a fixed look of 3 s beside a re-ask it does not
  // count (one refused call is asked again by the placement's own worker, by design: r4237). It waits under the section's own bound
  // (BACK_MS = WARM_MS, a road's placement, never past the section's end) and says how long the return took and how many calls were refused
  // meanwhile; a read that is never let go stays NOT back (its red, below). The family's four looks (the hub's wait, past the bound, no idle
  // worker, the receipt's own clock) all stand on it
  const BACK_MS = WARM_MS;
  const backOf = async (k, hostVal, { bound = BACK_MS } = {}) => {
    const t0 = Date.now(), r0 = hostVal ? null : refusedNow();
    const back = !!(await until(() => (hasLeft(k) ? true : null), Math.max(0, Math.min(bound, sectionEnd - Date.now()))));
    return { back, ms: Date.now() - t0, refused: r0 === null ? null : refusedNow() - r0 };
  };
  const backWords = (b) => `${b.back} after ${b.ms} ms${b.refused === null ? '' : `, ${b.refused} call(s) refused meanwhile`}`;
  // ONE LEG's ROAD: its own kid, the road warmed, its own ask held at the door until the road is settled; the quiet re-ask's arrival
  // hooked, its reply read on its way out and taken by the page; the hub's refused calls counted across it
  // (`holdFinish`: the route's `finish` HELD until the page has received the reply — the receipt leg's placement, below)
  const road = async (hostVal, dir, onLate, { strip = false, holdFinish = false } = {}) => {
    const k = KIDS[dir], S = { lateAt: false, leftAtArrival: null, leftAtReply: null, sentAt: 0, outAt: 0, carried: null, refused: null, took: false, got: false };
    // r8987: a road not begun inside the section's bound, or whose hub was never quiet in its placement, is NOT FORMED — its page never asked
    if (Date.now() >= sectionEnd) return { k, S, warm: false, formed: false, why: `the section's own bound (${SECTION_MS / 1000} s) passed before this road began` };
    const warm = await warmUp(hostVal), r0 = hostVal ? 0 : refusedNow();
    if (!warm && !warmWhy.quietTries) return { k, S, warm, formed: false, why: `the hub was never quiet within the road's placement (${WARM_MS / 1000} s: nothing else open, its pool and counters idle) — ${JSON.stringify(warmWhy)}` };
    const D = openDoor(hostVal, dir);
    LATE_HOOK.strip = strip;
    LATE_HOOK.on.set(`~/${dir}/`, (req, res) => {
      S.lateAt = true; S.leftAtArrival = hasLeft(k); readOut(res, dir, 'vs-dead-kid', S, () => { S.leftAtReply = hasLeft(k); });
      if (holdFinish) { const emit = res.emit.bind(res); res.emit = (ev, ...a) => { if (ev !== 'finish') return emit(ev, ...a); until(async () => (S.sentAt && (await received(S.sentAt)) ? true : null), 6000).then(() => emit(ev, ...a)); return true; }; }
      res.on('finish', () => { S.outAt = Date.now(); }); onLate(k, res);
    });
    await start(hostVal, dir);
    const door = await doorPass(D, 1);   // r8987: the door's own verdict first (its placement may take up to WARM_MS), then the receipt's 6 s
    S.got = door !== 'unplaced' && !!(await until(async () => (S.sentAt && (await received(S.sentAt)) ? true : null), 6000));
    if (!S.got && door !== 'unplaced') console.log(`  ⑱ HARNESS: the page's receipt of ~/${dir}/'s re-ask reply did not come within 6 s (handed to the route: ${!!S.sentAt})`);
    S.took = !!(S.got && (await taken(S.sentAt)));
    S.entry = S.got ? await entryOf(S.sentAt) : null;   // r6018: this reply's own receipt (the receipt leg reads it against the route's two moments)
    LATE_HOOK.strip = false;
    S.refused = hostVal ? 0 : refusedNow() - r0;
    // (formed unless the door never PLACED the leg's own ask; an ask the page never sent is the page's red, judged by the legs)
    const formed = door !== 'unplaced';
    return { k, S, warm: warm || door === 'placed', warmUp: warm, formed, why: formed ? '' : `the leg's own ask was never let through its door placed (its probes never settled within ${WARM_MS / 1000} s) — ${JSON.stringify({ asks: D.asks, passes: D.passes, ...roadState(hostVal, null) })}` };
  };
  // (r4237, row 796: the count of refused calls on a road includes the placement's OWN asks, which the one worker refuses and re-asks
  // by design — it is PRINTED; the road is proved by the seam's own files: the kid's read began, and returned before or after the reply)
  const joined = (S) => !!(S.lateAt && S.leftAtArrival === false && S.leftAtReply === true && S.carried === true && S.took);
  const roadLegs = async (name, hostVal, tag) => {
    // (a) DRAWN FROM THE QUIET RE-ASK's ONE REPLY: the kid's facts call out when the re-ask arrives (it joins it), let go inside its wait
    const a = await road(hostVal, `late${tag}`, letGoWhenHeld);
    if (!a.formed) sceneNotFormed(`⑱ ${name}: the kid's git badge drawn from the quiet re-ask's one reply (~/late${tag}/)`, a.why);
    else {
    const drawnA = await until(async () => ((await drawnAs(`late${tag}`, 'vs-dead-kid')) === 'git' ? true : null), 6000);
    const asksA = await asksOf(`late${tag}`);
    ok(`⑱ ${name}: the kid's git badge is DRAWN from the quiet re-ask's one reply — the road warmed (nothing owed: ${a.warm}), the kid's facts read out there when the re-ask arrived (returned: ${a.S.leftAtArrival}) and let go inside its wait (the reply after it returned: ${a.S.leftAtReply}, carrying the git: ${a.S.carried}; refused calls on the road, the placement's own included, printed: ${a.S.refused}) — ${asksA.length} asks, the second marked late=1, no third`,
      !!(a.warm && joined(a.S) && drawnA && asksA.length === 2 && !asksA[0].includes('late=1') && asksA[1].includes('late=1')), { asks: asksA, S: a.S, drawn: await drawnAs(`late${tag}`, 'vs-dead-kid') });
    }
    await key('Escape'); shut(`late${tag}`);
    if (!hostVal) {
      // THE PAGE's RED (主开发 r4184): the SAME road on the component built with its rows memo keyed as at the train's tip (the folders'
      // count, the recents' count; a fresh page, a world of its own): its road first PROVED (the reply carried the git, the page took
      // it as current) — then the row drawn WITHOUT the badge. (On this hub the late reply only adds the git to a folder already listed)
      await load(false, 't-tip.html');
      const r = await road('', 'tiph', letGoWhenHeld);
      const tip = { warm: r.warm, ...r.S, drawn: await drawnAs('tiph', 'vs-dead-kid'), asks: (await asksOf('tiph')).length, trace: await ev('window.pf.trace().slice(-3)') };
      await key('Escape'); shut('tiph'); await load(false, 't.html');
      if (!r.formed) sceneNotFormed('⑱ this hub RED CONTROL (the page\'s law) (~/tiph/)', r.why);
      else ok(`⑱ this hub RED CONTROL (the page's law): the same road on the component with its rows memo keyed on the folders' COUNT — its road happened (the re-ask's reply carried the kid's git: ${tip.carried}, after the read returned: ${tip.leftAtReply}; refused: ${tip.refused}; the page took it as current: ${tip.took}) — and the row was drawn WITHOUT the badge (${tip.drawn}), ${tip.asks} asks`,
        !!(tip.warm && joined(tip) && tip.drawn === 'row' && tip.asks === 2), tip);
    }
    // THE HUB's WAIT, ITS RED: the SAME road with the re-ask's late mark stripped on the way (the release's road), the read let go only
    // once that reply is out — its road proved (the read out at the arrival AND at the reply, and back once let go): the reply goes
    // out without the git, no badge, and the page asks no third time
    const R = await road(hostVal, `red${tag}`, letGoAtReply, { strip: true });
    if (!R.formed) sceneNotFormed(`⑱ ${name} RED CONTROL (the hub's wait) (~/red${tag}/)`, R.why);
    else {
    const backR = await backOf(R.k, hostVal);
    const red = { warm: R.warm, ...R.S, back: backR.back, backAt: backWords(backR), drawn: await drawnAs(`red${tag}`, 'vs-dead-kid'), asks: (await asksOf(`red${tag}`)).length };
    ok(`⑱ ${name} RED CONTROL (the hub's wait): the same quiet re-ask UNMARKED goes out before the kid's read returned (${red.leftAtReply}) and without the git (${red.carried}) — the read out there all along (back once let go: ${red.backAt}; refused on the road: ${red.refused}) — no badge (${red.drawn}), ${red.asks} asks, none more`,
      !!(red.warm && red.lateAt && red.leftAtArrival === false && red.leftAtReply === false && red.carried === false && red.back && red.took && red.drawn === 'row' && red.asks === 2), red);
    }
    await key('Escape'); shut(`red${tag}`);
    if (!hostVal) {
      // 主开发 r11046, ITS RED: a read that is NEVER let go — the look waits and reads it NOT back (the bound shortened to 2 s for this control:
      // what is judged is that the look never calls a held read back); the read is let go after the judgement
      const N = await road(hostVal, 'neverh', () => { });
      if (!N.formed) sceneNotFormed('⑱ this hub RED CONTROL (a read never let go) (~/neverh/)', N.why);
      else {
        const nb = await backOf(N.k, hostVal, { bound: 2000 });
        ok(`⑱ this hub RED CONTROL «a read never let go» (主开发 r11046): the look waits on the fact and reads the held read NOT back (${backWords(nb)})`, nb.back === false, nb);
      }
      if (N && N.k) letGo(N.k);
      await key('Escape'); shut('neverh');
    }
    // PAST THE BOUND: the MARKED re-ask waits its own bound (LATE_WAIT_MS) and says the rest is late — the read let go only once that
    // reply is out: no git in it, no badge, NO third ask. The read comes back and its fact is kept there (a call that returns is kept,
    // whatever its asker's wait: src/dir-collect.js askFacts) — the next ask of the text (held at the door until the road is settled)
    // brings the badge
    const P = await road(hostVal, `past${tag}`, letGoAtReply);
    if (!P.formed) sceneNotFormed(`⑱ ${name}: past the bound the re-ask says the rest is late (~/past${tag}/)`, P.why);
    else {
    const backP = await backOf(P.k, hostVal);
    const mid = { warm: P.warm, ...P.S, back: backP.back, backAt: backWords(backP), asks: await asksOf(`past${tag}`), drawn: await drawnAs(`past${tag}`, 'vs-dead-kid'), trace: await ev('window.pf.trace().slice(-3)') };
    await ev(`window.pf.refresh(); true`);
    const nextDoor = await doorPass(DOORS.get(`past${tag}`), 2);   // r8987: the next ask, placed at its door before it is judged
    const later = nextDoor !== 'unplaced' && await until(async () => ((await drawnAs(`past${tag}`, 'vs-dead-kid')) === 'git' ? true : null), 6000);
    if (nextDoor === 'unplaced') {
      sceneNotFormed(`⑱ ${name}: past the bound, the next ask (~/past${tag}/)`, `its door never placed it within ${WARM_MS / 1000} s — ${JSON.stringify({ passes: DOORS.get(`past${tag}`).passes, ...roadState(hostVal, null) })}`);
      ok(`⑱ ${name}: past the bound the re-ask says the rest is late — its reply out before the read returned (${mid.leftAtReply}) and without the git (${mid.carried}), no badge (${mid.drawn}) once the page received it (${mid.got}), NO third ask (${mid.asks.length} asks); the read came back (${mid.backAt}; refused on the road: ${mid.refused}) — the next ask NOT FORMED (above)`,
        !!(mid.warm && mid.lateAt && mid.leftAtArrival === false && mid.leftAtReply === false && mid.carried === false && mid.back && mid.got && mid.drawn === 'row' && mid.asks.length === 2), { mid });
    } else
    ok(`⑱ ${name}: past the bound the re-ask says the rest is late — its reply out before the read returned (${mid.leftAtReply}) and without the git (${mid.carried}), no badge (${mid.drawn}) once the page received it (${mid.got}; the reply's kind «${mid.reply && mid.reply.kind}», a listing: ${!!(mid.reply && mid.reply.listing)}${mid.reply && mid.reply.error ? `, its words «${mid.reply.error}»` : ''}; the page filed it «${((mid.trace || []).find((x) => x.at >= mid.sentAt) || {}).how}», a listing: ${!!((mid.trace || []).find((x) => x.at >= mid.sentAt) || {}).listing}), NO third ask (${mid.asks.length} asks); the read came back (${mid.backAt}; refused on the road: ${mid.refused}) — the next ask brings the badge (${!!later})`,
      !!(mid.warm && mid.lateAt && mid.leftAtArrival === false && mid.leftAtReply === false && mid.carried === false && mid.back && mid.got && mid.drawn === 'row' && mid.asks.length === 2 && later), { mid, later: await drawnAs(`past${tag}`, 'vs-dead-kid') });
    }
    await key('Escape'); await reset(); shut(`past${tag}`);
  };
  const busyLegs = async () => {
    // (b) NO IDLE WORKER AT THE KID's FACTS CALL (the box's shape, a leg of its own — this hub's pool; the agent's handle queues its
    // reads, it refuses none): the folder's FIRST kid (by name) is a vs-dead folder whose facts read takes the one worker and is held;
    // the next kid's facts call finds no idle worker: REFUSED — late at once, not kept (its read never began; the collector's own
    // count moves) — and the quiet re-ask starts none: no git in its reply, no badge, NO third ask. THE NEXT ASK (the premise put right):
    // a FRESH ask STARTS the refused kid's call behind its answer and earns ONE more quiet re-ask (r1399 (4)), which joins that call —
    // that read let go once held, inside the second re-ask's wait — and that reply, which only adds the git to a folder listed, draws it
    const busyDir = 'busyh', B = { lateAt: false, aLeftAtReply: null, zzBegan: null, carried: null, sentAt: 0, outAt: 0 }, B2 = { lateAt: false, leftAtArrival: null, leftAtReply: null, carried: null, sentAt: 0, outAt: 0 };
    if (Date.now() >= sectionEnd) { sceneNotFormed('⑱ this hub, NO IDLE WORKER (~/busyh/)', `the section's own bound (${SECTION_MS / 1000} s) passed before this road began`); return; }
    const warmB = await warmUp(''), r0 = refusedNow();
    if (!warmB && !warmWhy.quietTries) { sceneNotFormed('⑱ this hub, NO IDLE WORKER (~/busyh/)', `the hub was never quiet within the road's placement (${WARM_MS / 1000} s: nothing else open, its pool and counters idle) — ${JSON.stringify(warmWhy)}`); return; }
    const DB = openDoor('', busyDir);
    LATE_HOOK.on.set(`~/${busyDir}/`, (req, res) => { B.lateAt = true; readOut(res, busyDir, 'vs-dead-zz', B, () => { B.aLeftAtReply = hasLeft(kB); B.zzBegan = began(kZ); }); res.on('finish', () => { B.outAt = Date.now(); letGo(kB); }); });
    await start('', busyDir);
    const doorB = await doorPass(DB, 1);
    const tookB = doorB !== 'unplaced' && await until(async () => (B.sentAt && (await taken(B.sentAt)) ? true : null), 6000);
    if (!tookB && doorB !== 'unplaced') console.log(`  ⑱ HARNESS: the page's taking of ~/${busyDir}/'s re-ask reply did not come within 6 s (handed to the route: ${!!B.sentAt})`);
    if (doorB === 'unplaced') { sceneNotFormed('⑱ this hub, NO IDLE WORKER (~/busyh/)', `the leg's own ask was never let through its door placed (its probes never settled within ${WARM_MS / 1000} s) — ${JSON.stringify({ asks: DB.asks, passes: DB.passes, ...roadState('', null) })}`); await key('Escape'); await reset(); shut(busyDir, kB, kZ); return; }
    const backB = await backOf(kB, '');
    const atAsk = { warm: warmB || doorB === 'placed', ...B, refused: refusedNow() - r0, took: !!tookB, back: backB.back, backAt: backWords(backB), asks: (await asksOf(busyDir)).length, drawn: await drawnAs(busyDir, 'vs-dead-zz') };
    ok(`⑱ this hub, NO IDLE WORKER (the box's shape, a leg of its own): the one worker held by the folder's first kid's read (not returned at the re-ask's reply: ${atAsk.aLeftAtReply === false}; back once let go: ${atAsk.backAt}) — the next kid's call REFUSED: its read never begun (${atAsk.zzBegan === false}), no git in the re-ask's reply (${atAsk.carried}), no badge (${atAsk.drawn}), NO third ask (${atAsk.asks} asks)`,
      !!(atAsk.warm && atAsk.lateAt && atAsk.aLeftAtReply === false && atAsk.back && atAsk.zzBegan === false && atAsk.carried === false && atAsk.took && atAsk.drawn === 'row' && atAsk.asks === 2), atAsk);
    const r1 = refusedNow();
    LATE_HOOK.on.set(`~/${busyDir}/`, (req, res) => { B2.lateAt = true; B2.leftAtArrival = hasLeft(kZ); readOut(res, busyDir, 'vs-dead-zz', B2, () => { B2.leftAtReply = hasLeft(kZ); }); res.on('finish', () => { B2.outAt = Date.now(); }); letGoWhenHeld(kZ); });
    await ev(`window.pf.refresh(); true`);
    const nextDoorB = await doorPass(DB, 2);   // r8987: the next ask, placed at its door before it is judged
    const nextDrawn = nextDoorB !== 'unplaced' && await until(async () => ((await drawnAs(busyDir, 'vs-dead-zz')) === 'git' ? true : null), 6000);
    if (nextDoorB === 'unplaced') sceneNotFormed('⑱ this hub, NO IDLE WORKER, THE NEXT ASK (~/busyh/)', `its door never placed it within ${WARM_MS / 1000} s — ${JSON.stringify({ passes: DB.passes, ...roadState('', null) })}`);
    else {
    const asksB = await asksOf(busyDir), next = { ...B2, refused: refusedNow() - r1, took: !!(B2.sentAt && (await taken(B2.sentAt))) };
    ok(`⑱ this hub, NO IDLE WORKER, THE NEXT ASK: a fresh ask (held at the door until the hub is settled) starts the refused kid's call and earns one more quiet re-ask, which arrives with that read out there (returned: ${next.leftAtArrival}) and lets it go inside its wait (the reply after it returned: ${next.leftAtReply}, carrying the git: ${next.carried}; refused: ${next.refused}) — the badge drawn (${!!nextDrawn}), ${asksB.length} asks, the fourth marked late=1`,
      !!(joined(next) && nextDrawn && asksB.length === 4 && !asksB[2].includes('late=1') && asksB[3].includes('late=1')), { next, asks: asksB, drawn: await drawnAs(busyDir, 'vs-dead-zz') });
    }
    await key('Escape'); await reset(); shut(busyDir, kB, kZ);
  };
  await roadLegs('this hub', '', 'h');   // r4143 / r4197: this hub's road, placed
  await busyLegs();
  if (paired) await roadLegs('the paired machine', 'h-pair', 'p');   // r4197: the paired machine's road, the same seam and the same legs
  // THE RECEIPT's OWN CLOCK (主开发 r4345 — the mirror's red-then-green row: the paired machine's hub's-wait control read «not received»
  // and «not taken» on a reply that WAS a complete listing): the legs read the page's receipt against the route's `finish`, which Node
  // emits only once its loop turns after the bytes are out — under load the page takes the reply BEFORE it. PLACED, RED AT WILL: the
  // same control's road (the re-ask unmarked, the read let go once its reply is out) with the route's `finish` HELD until the page has
  // received the reply: read against `finish` (the old reading) the page received nothing; read against the moment the reply was handed
  // to the route's json (the reading every leg now uses: the page cannot take it before) it received it
  {
    const [name, hostVal, dir] = paired ? ['the paired machine', 'h-pair', 'rcptp'] : ['this hub', '', 'rcpth'];
    const R = await road(hostVal, dir, letGoAtReply, { strip: true, holdFinish: true });
    if (!R.formed) sceneNotFormed(`⑱ ${name}, THE RECEIPT's OWN CLOCK (~/${dir}/)`, R.why);
    else {
    const out = await until(() => (R.S.outAt ? true : null), 8000);
    const backC = await backOf(R.k, hostVal), back = backC.back;
    // r6018: both readings are of THIS reply's own receipt (its trace entry, taken once the page had it) — the old reading, «received at or
    // after the route's finish», is false by the placement (the finish is HELD until the page has received it); the new one, «at or after the
    // moment the reply was handed to the route», is true by causality. Neither moment is a bound: a later reply of the field can move neither
    const E = R.S.entry, oldRule = !!E && E.at >= R.S.outAt, newRule = !!E && E.at >= R.S.sentAt;
    ok(`⑱ ${name}, THE RECEIPT's OWN CLOCK (the hub's-wait control's road, the route's finish HELD until the page received the reply): read against the route's finish the page received nothing (received: ${oldRule}) — RED AT WILL, the mirror's row — and read against the moment the reply was handed to the route it received it (${newRule}); the reply a ${R.S.reply && R.S.reply.kind} without the git (${R.S.carried}), the read back once let go (${backWords(backC)})`,
      !!(R.warm && R.S.lateAt && R.S.sentAt && out && R.S.outAt > R.S.sentAt && !!E && oldRule === false && newRule === true && R.S.got && R.S.carried === false && back), { S: R.S, entry: E, oldRule, newRule, back, backAt: backWords(backC) });
    }
    await key('Escape'); await reset(); shut(dir);
  }
  for (const D of DOORS.values()) D.cut = true;   // r8987: no ask left waiting at a door
  for (const k of [...Object.values(KIDS), kB, kZ]) letGo(k);   // nothing of these left held in a worker
  try { endDaemonsAndWait(AGENT_ROOT); } catch { }
}

ok(`⑮ 0 page errors`, errors.length === 0, errors);
ws.close(); server.close();
console.log(`\n${n - bad}/${n} ok${bad ? ` — ${bad} BAD` : ''}${notFormed ? ` — ${notFormed} SCENE(S) NOT FORMED (the suite's red by its own name, apart from the legs)` : ''}`);
process.exit(bad || notFormed ? 1 : 0);
