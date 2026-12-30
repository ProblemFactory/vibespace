#!/usr/bin/env node
// test-engine-distribution — lane fleet-plugin-catalog (the owner, 2026-11-05: 「为什么后面升浏览器内核每次都要重新 upgrade pod？
// 内核不是插件吗？把内核那套放到 admin 里，VibeSpace 去读它作为插件来更新和安装」). FAST, in-process: the REAL plugin loader over a
// RECORDING git (scripts/fixtures/git-repo.mjs — a local bare repository of the engine plugin at its commits), the REAL presets
// reader WATCHING a directory (cluster-presets `start()` — fs.watch, a 30 ms debounce), the REAL engine distribution, a fake
// kernel host on loopback (tiny tar.zst archives built here — never a real kernel, never a real host). Legs:
//   ① boot install at the cluster's pin, trusted by the cluster, the kernel preinstalled — the row's words
//   ② the admin edits fleet.json (a new sha) ⇒ the WATCH runs the job: ONE update to the new sha, trusted at it; the OLD package
//      untrusted the moment the pin moved (the update held at the git step); «Updated by the cluster · <old> → <new> · <when>»
//   ③ changes during a run ⇒ ONE queued re-run (never two runs at once)
//   ④ a failed update ⇒ journaled + ONE For-you notice, NOT retried until the next change (no loop); the next change retries it
//   ⑤ a tag ⇒ installed, never trusted, said by name; a change that leaves the engine alone ⇒ no git call
//   ⑥ default / preinstall flips: the default policy reads the new fact; preinstall false ⇒ the new kernel is DUE (nothing
//      fetched), true ⇒ downloaded now
//   ⑦ a browser runs the kernel ⇒ the new one WAITS beside it (.next-<tag>), the place untouched; it lands at the next start
//      with no browser on the old one — the card's and the panel's words
// ROUND 2 (主开发's acceptance of 88bda7ad6):
//   ⑤ (N1) a TAG with preinstall on ⇒ the untrusted package's kernel.json is not read, nothing fetched, nothing run (no measure),
//      the trusted kernel stays in its place; «waiting for your consent — its kernel is not fetched»
//   ⑧ (N2) a kernel waiting beside a running browser, then the cluster pins BACK ⇒ a start while the new pin installs lands nothing;
//      the run discards the waiting kernel (its folder gone, one line), the place keeps the planned one, nothing downloaded again
//   ⑨ (N3) LIGHT SCENES (a light distribution over a COPY of the pod's data/ — the loader as the snapshot saw it, no git, no watch):
//      a start meeting a landing in flight WAITS and runs the landed kernel, a measure in that window puts nothing back (no false
//      notice); a landing never starts while a start holds the place — and gives up after its bound, said
//   ⑩ (N4) the REAL /proc check: a program run from the kernel's place through a SYMLINKED data/ is seen (real paths); this user's
//      process whose exe cannot be read (EACCES) is judged by its argv[0] ⇒ in use, a place that cannot be resolved ⇒ in use
//   ⑪ (N5) a waiting kernel whose folder is not the recorded one ⇒ discarded WITH its folder; a `.next-` / `.unpack-` / `.part` the
//      record does not name (a stop between stageNext's rename and its save) ⇒ swept at boot, one line
// ROUND 3 (主开发's acceptance of 8934d6ddf):
//   ⑨ (r3) a landing never WAITS for a start: a held place ⇒ «not now» at once, no line
//   ⑫ (N1) THE INSTALL ROAD IS JUDGED AT ITS LANDING like the waiting road: a download in flight whose package lost the cluster's trust
//      or whose plan moved ⇒ discarded, never landed / staged / measured, one line — light scenes (the acceptance's probe) and the
//      REAL fleet road (a pin, then a rollback while the kernel host holds the archive)
//   ⑬ (N2) A START NEVER WAITS FOR A LANDING THAT CANNOT HAPPEN: starts beside a waiting kernel and a running browser return at once
//      with no line; a start during a landing in progress waits for it, said (journal + card); ONE bound for the whole ask
//   ⑭ (N3) a waiting kernel whose receipt cannot be read now (EACCES) is KEPT, said once, and lands once it reads again
//   ⑮ (N4) the cluster's repository holding ANOTHER plugin id: its own words on the panel, the rows and the boot line
//   ⑯ (N5) a tag pin the owner enabled: the line follows trust NOW
// ROUND 4 (主开发's acceptance of f4a3a002e):
//   ⑫ (N1) THE JUDGE IS ASKED LAST, inside the section — the acceptance's probe: the trust withdrawn / the plan moved INSIDE the
//      in-use scan (both roads) and at the first rename (the previous kernel aside) ⇒ not landed, not run, one line (the install
//      road's download discarded; the waiting road's kernel kept on a lapsed trust — r2's rule — and discarded on a moved plan);
//      the MEASURE runs no kernel whose package is not trusted now; the cluster's install of the package holds the ONE lock (a
//      landing asked meanwhile ⇒ «not now» at once)
//   ⑬ (N2) the engine card's «waiting for the new kernel to land» read THROUGH THE KEEPER (its engines view — GET
//      /api/browser/engines, Change build…, New profile…), never the distribution's export; every kernelFact field reaches it
//   ⑰ (N3) a plan that cannot be read at the landing (EIO) KEEPS the verified download beside the place, said once; the fleet's
//      ONE queued re-run lands it once it reads again
//   ⑱ (N4) a discard leaves a trace: the record, the card (through the keeper), ONE For-you notice when nobody watched
//   ⑲ (N5) the boot line says «kernel ready» only for a kernel in its place
//   ⑳ (主开发's ruling on the r3 acceptance's (b)) nothing proceeds beside a HALF-LANDED place: a start past its bound with the landing
//      still in progress is refused by name («the kernel is being replaced — try again in a moment»); the aside kernel is put back
//      by the next run (⑬ «one bound» now asserts the refusal too)
//   ㉑ (the ruling's (4)) judgeNow's 'moved' branch: a plan whose inputs keep moving is never landed on either road
// ROUND 5 (主开发's acceptance of cf33c614c):
//   ㉒ (m1) a REFUSED STAGING KEEPS WHAT WAITS: the trust withdrawn inside the in-use scan / at the waiting kernel's move aside ⇒ the
//      kernel already waiting stays byte for byte with its record, only the new download is discarded; the card (through the
//      keeper) says both
//   ㉓ (m2) a start is refused ONLY while the place is not whole: one during the clean-up of the previous kernel goes on (on the new
//      kernel); one whose bound passes before anything moved goes on (on the previous kernel) and the landing moves nothing it holds
//   ㉔ (m3) a start never waits behind a git clone: a plan write that begins during its in-use scan ⇒ «not now» at once, no words
//   ㉕ (m4) every step-aside has a leg: the measure answers the refusal (nothing run), the boot skips the id and goes on to the
//      next, a download asked meanwhile records no failure (no For-you notice)
// ROUND 6 (主开发's acceptance of 7f96d8357):
//   ㉖ (n1) a landing asks onPlace's WHOLE question in the turn it moves: a start past its bound that SPAWNED and dropped its hold
//      before the landing's last await ended (the acceptance's probe) — and one that did so DURING the landing's own in-use scan —
//      ⇒ the landing answers held, K2 stays in its place under the running browser, K3 keeps waiting; (n5) the staging's line says
//      WHICH: «a browser start holds the current kernel» / «a browser runs the current kernel»
//   ㉗ (n2) an EMPTY place with its kernel aside is not whole: the landing's own put-back (.removing → place) hangs ⇒ a start past
//      its bound is refused by name, the measure answers, the boot skips the id and goes on, a download records no failure
//   ㉘ (n3) the sweep never removes the ONLY copy of the kernel the record names: VibeSpace stops at each of the staging's three
//      points (after the move aside · at the put-back after a refusal · at the new rename) ⇒ the next boot puts K3 back at
//      .next-<tag> byte for byte; a put-back that fails ⇒ the record says it is gone (the card, kernelDue due again)
//   ㉙ (n5) the refusal's words in the person's language: humanRefusalText + buildRefusalWords under the en / zh / ja dictionaries
//   ㉒ (n4) the card names one version once: a second download of the waiting kernel is said as such
// ROUND 7 (主开发's acceptance of 33d0d0f21):
//   ㉚ (p1) «UNREADABLE» IS A THIRD ANSWER: VibeSpace stops with K3 only as .next-<tag>.prev, then its receipt answers EIO on every
//      read ⇒ on each road (the boot's sweep · a start's landNext · the cluster's download staged beside the place — r8: a
//      person's is ㉞'s) NOTHING moves and NOTHING is recorded — the .prev byte for byte, rec.next untouched, kernelDue staged, ONE
//      line; the next boot that reads it puts K3 back
//   ㉛ (p2) THE NOT-WHOLE WINDOW OPENS WHEN THE PUT-BACK IS ASKED: ㉗ with each of the put-back's two stats held instead of its
//      rename (.removing-<tag>, then the place) ⇒ the start refused by name, the measure answered, the boot skips the id and puts
//      the second engine back, the download records no failure
//   M28 (p4) asserts the mechanism (the start WAITED: its journal lines + the card's waitS), its bound ÷ 2 — never ±1 ms of it
// ROUND 8 (主开发's acceptance of f0adfe02b):
//   ㉜ (s1) THE PUT-BACK GIVES THREE ANSWERS TOO: K2 aside, the place EMPTY, K3 waiting — a start's landing whose put-back stat of
//      the place answers EIO (twice · with the trust withdrawn in it · with the plan moved to K2 in it) ⇒ nothing lands, nothing
//      moves, nothing is deleted: .removing-<tag> byte for byte, rec.aside K2, rec.next K3, ONE line; the next readable run (a
//      measure) puts K2 back
//   ㉝ (s2) THE SWEEP KEEPS A NAME ONLY WHILE IT CANNOT TELL: a copy of K2 left as .next-<tag>.prev beside K3 whole at .next-<tag>
//      ⇒ swept as a duplicate (one line); the same with .next-<tag>'s receipt answering EIO ⇒ both kept, one line
//   ㉞ (s3) AN UNKNOWN IS SAID WHERE THE PERSON LOOKS: ㉚'s scenes through the keeper's engines view ⇒ the card says «the waiting
//      kernel <v> could not be read (EIO) — it is kept beside its place …», never the plain waiting words (the
//      Plugins line's words too); a PERSON's download under that unknown is set in the free slot (the .prev untouched), the card
//      says it waits again, and the next sweep removes the .prev as a duplicate while it still cannot be read
// RED controls (patched copies, scripts/mutant-copy.mjs): the trust kept at the old sha · no listener (the base's shape: a new
// pin waits for a restart) · two runs in parallel · a kernel swapped under a running browser · round 2: M5 the tip's untrusted
// kernel step · M6 the tip's landNext (no plan check) · M7 no critical section · M8a the place not realpath'd · M8b EACCES read as
// «not in use» · M9 no sweep and a discard that keeps the folder · round 3: M10 the r2 install landing (no judge) · M11 the r2
// onPlace order (holds waited for before the in-use check) · M12 a read error taken for «gone» · M13 the r2 other-id (the consent
// words) · M14 the r2 tag line (blind to trust) · round 4: M15 the r3 order (the judge before the scan only) · M16 a measure blind
// to trust · M17 the cluster's install outside the lock · M18 the r3 keeper (a hand-copied kernel fact) · M19 'unread' discarded
// on the install road · M20 a discard with no trace · M21 the r3 boot line · M22 the judge without its sha comparison · M23 a start
// that goes on past its bound beside a landing in progress · M24 judgeNow without its 'moved' branch · round 5: M25 the r4
// staging order (the waiting kernel deleted before the judge) · M26 the refusal keyed on the whole landing · M27 a landing that
// moves a held place · M28 a start's ask that waits behind a plan write · M29 the measure without its step-aside · M30 the boot
// without its step-aside · M31 a download refused beside a landing recorded as a failure · round 6: M32 the r5 check before the
// first rename (holds only) · M33 a hold taken during the scan not counted · M34 the landing's put-back outside the torn window ·
// M35 the r5 sweep (no aside kernel put back) · round 7: M36 the r6 tip's unread aside taken as gone (the sweep, landNext,
// stageNext act on it) · M37 the r6 tip's not-whole count taken only after the put-back's stats · round 8: M38 the r7 tip's
// landing (the aside copy deleted after an unknown put-back) · M39 the r7 sweep (the .prev kept whatever healAside answered) ·
// M40 the r7 person's download (nothing set beside an unread copy) · M41 the r7 card (kernelFact with no unread state).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import './scratch.mjs';   // FIRST (B-ba47 B2): it loads scratch.mjs at run time too (a dynamic import) — the re-home comes before any of its code
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e === undefined ? '' : ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 700))); } };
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
const until = async (fn, ms = 6000) => { const t0 = Date.now(); for (;;) { let v = null; try { v = await fn(); } catch { v = null; } if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(25); } };
const { gitRepoFixture, URL_HTTPS } = await import('./fixtures/git-repo.mjs');
const { mutantCopies } = await import('./mutant-copy.mjs');
const BM = await import('../src/lib/browser-build-model.js');
// r3 (N6): the words model's export feature-detected — a tree without it (the base) reds by name at ① and runs every other leg
const fpwOf = (M) => (p, f, t, w) => (typeof M.fleetPluginWords === 'function' ? M.fleetPluginWords(p, f, t, w) : { fact: '(no fleetPluginWords on this tree)', line: '(no fleetPluginWords on this tree)' });
const fpw = fpwOf(BM);
const BE = require('../src/browser-engines.js');
const KM0 = require('../src/server/browser-keeper.js'); // r4 (N2): the keeper — its engines view is the surface the card reads
const EID = 'vibespace.custom-browser';
if (process.platform !== 'linux' || process.arch !== 'x64') { console.log(`  … SKIP — the fixture kernel is a linux-x64 artifact (this is ${process.platform}-${process.arch})`); console.log('\nALL PASS (0)'); process.exit(0); }
const tW = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && k in p ? String(p[k]) : m));
const short = (s) => String(s).slice(0, 12);
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-engdist-'));
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });

// ── the kernels: ustar built here, zstd by node — three different archives (K1 → K2 → K3) ──
function tarRawOf(entries) {
  const parts = [];
  for (const e of entries) {
    const h = Buffer.alloc(512), body = e.body == null ? Buffer.alloc(0) : Buffer.from(e.body);
    h.write(e.name, 0, 100, 'utf8'); h.write(((e.mode || 0o644).toString(8)).padStart(7, '0') + '\0', 100); h.write('0000000\0', 108); h.write('0000000\0', 116);
    h.write((e.type === '5' ? 0 : body.length).toString(8).padStart(11, '0') + '\0', 124); h.write('00000000000\0', 136); h.write(e.type || '0', 156);
    h.write('ustar\0', 257); h.write('00', 263); h.fill(32, 148, 156);
    let sum = 0; for (const b of h) sum += b;
    h.write(sum.toString(8).padStart(6, '0') + '\0 ', 148);
    parts.push(h);
    if (e.type !== '5') parts.push(body, Buffer.alloc((512 - (body.length % 512)) % 512));
  }
  parts.push(Buffer.alloc(1024));
  return Buffer.concat(parts);
}
const LAYOUT = { archiveFormat: 'tar.zst', stripComponents: 1, binaryRelPath: 'chrome', requiredFiles: ['chrome', 'resources.pak'] };
const kernelOf = (v) => { const top = `fixture-kernel-${v}`; return zlib.zstdCompressSync(tarRawOf([{ name: top + '/', type: '5', mode: 0o755 }, { name: `${top}/chrome`, body: `#!/bin/sh\necho "Chromium ${v}"\n`, mode: 0o755 }, { name: `${top}/resources.pak`, body: crypto.randomBytes(400) }])); };
const VER = { k1: '150.0.1.1-fx', k2: '150.0.2.2-fx', k3: '150.0.3.3-fx' };
const ARCH = Object.fromEntries(Object.entries(VER).map(([k, v]) => [`/${k}.tar.zst`, kernelOf(v)]));
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const KSHA = Object.fromEntries(Object.keys(VER).map((k) => [k, sha(ARCH[`/${k}.tar.zst`])]));
const hits = [];
const hold = { url: null, gate: null, served: 0 }; // r3: the archive `url` is held after its first 100 bytes until released
const host = http.createServer((q, r) => { hits.push(q.url); const b = ARCH[q.url]; if (!b) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-length': b.length }); if (hold.url === q.url && hold.gate) { const g = hold.gate; r.write(b.subarray(0, 100)); hold.served++; g.then(() => r.end(b.subarray(100))); return; } r.end(b); });
const holdArchive = (url) => { let release; hold.gate = new Promise((res) => { release = res; }); hold.url = url; hold.served = 0; return () => { hold.url = null; hold.gate = null; release(); }; };
await new Promise((res) => host.listen(0, '127.0.0.1', res));
const resolveUrl = (u) => u.replace(/^https:\/\/kernels\.test/, `http://127.0.0.1:${host.address().port}`);
// each commit of the plugin names ITS kernel (kernel.json) — a kernel bump is a new pinned sha of the plugin
const kernelJson = (k) => ({ schemaVersion: 1, id: EID, version: VER[k], protocol: 1, layout: LAYOUT, platforms: { 'linux-x64': { url: `https://kernels.test/${k}.tar.zst`, sha256: KSHA[k], bytes: ARCH[`/${k}.tar.zst`].length, version: VER[k], binaryRelPath: 'chrome' } } });

// ── the plugin's repository: the engine plugin at three commits, each with its kernel (+ a tag on the second) ──
const man = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/engine-plugin/vibespace-plugin.json'), 'utf8'));
const srvJs = fs.readFileSync(path.join(REPO, 'scripts/fixtures/engine-plugin/server.js'), 'utf8');
const FX = gitRepoFixture(path.join(ROOT, 'repo'), [{ files: { 'vibespace-plugin.json': { ...man, version: '0.1.1' }, 'server.js': srvJs, 'kernel.json': kernelJson('k1') } }, { files: { 'vibespace-plugin.json': { ...man, version: '0.1.2' }, 'kernel.json': kernelJson('k2') }, tag: 'v0.1.2' }, { files: { 'vibespace-plugin.json': { ...man, version: '0.1.3' }, 'kernel.json': kernelJson('k3') } }]);
const [shaA, shaB, shaC] = FX.shas;
const fetches = () => FX.calls().filter((c) => c.argv.includes('fetch'));

/** ONE pod: a presets dir the reader WATCHES, the real loader + engine registry, the engine distribution following the reader. */
async function pod(tag, { EDM = require('../src/server/engine-distribution.js'), LM = require('../src/server/plugin-loader.js'), boot = null } = {}) {
  const R0 = path.join(ROOT, tag), dir = path.join(R0, 'presets');
  fs.mkdirSync(path.join(R0, 'data', 'plugins'), { recursive: true }); fs.mkdirSync(dir, { recursive: true });
  // the admin's edit: a new fleet.json renamed into place (a kubelet `..data` swap is one rename too)
  let n = 0;
  const writeFleet = (o) => { const t = path.join(dir, `.fleet-${n++}.tmp`); fs.writeFileSync(t, JSON.stringify(o)); fs.renameSync(t, path.join(dir, 'fleet.json')); };
  if (boot) writeFleet(boot); // the cluster Secret as the pod starts (the boot read)
  const journal = [];
  const quiet = { log: (...a) => journal.push(a.join(' ')), warn: (...a) => journal.push(a.join(' ')), error: (...a) => journal.push(a.join(' ')) };
  const CP = require('../src/server/cluster-presets.js');
  const express = require(path.join(REPO, 'node_modules/express'));
  const app = express();
  let ED = null;
  const presets = CP.create({ dir, log: quiet, debounceMs: 30, pollMs: 60 * 60 * 1000 });
  await presets.start();
  const real = LM.create({ rootDir: R0, app, hostVersion: '2.369.380', log: quiet, agentEnv: () => ({ PATH: process.env.PATH }), gitBin: FX.WRAP, integrations: () => null, fleetEngine: () => { const f = presets.fleet(); return f && f.browserEngine ? f.browserEngine : null; }, fleetStatus: () => (ED ? ED.fleetView() : null) });
  const srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  // the loader as the distribution sees it, with a HOLD on the git step and a count of installs in flight
  const gate = { hold: null, inflight: 0, max: 0, refs: [] };
  const loader = { install: async (o) => { gate.refs.push(o.ref); gate.inflight++; gate.max = Math.max(gate.max, gate.inflight); try { if (gate.hold) await gate.hold.p; return await real.install(o); } finally { gate.inflight--; } }, installRecord: (id) => real.installRecord(id), list: () => real.list(), isTrusted: (id) => real.isTrusted(id) };
  const holdGit = () => { let release; const p = new Promise((r) => { release = r; }); gate.hold = { p, release }; return () => { gate.hold = null; release(); }; };
  const reg = require('../src/server/browser-engines.js').create({ loader: real, dataDir: path.join(R0, 'data') });
  const todos = [];
  const use = { now: false };
  ED = EDM.create({ dataDir: path.join(R0, 'data'), engines: reg, loader, fleetFacts: () => presets.fleet(), resolveUrl, freeOf: async (d) => ({ free: 1e12, path: d }), userTodos: { add: (k, item) => { todos.push(item); return 'u' + todos.length; } }, log: quiet, kernelInUse: () => use.now });
  ED.follow?.(presets);
  const row = () => real.list().find((p) => p.id === EID);
  const regFile = () => JSON.parse(fs.readFileSync(path.join(R0, 'data', 'plugin-registry.json'), 'utf8'));
  const plan = () => require('../src/engine-kernel.js').kernelPlan({ kernelPath: reg.kernelPath(EID) });
  const receiptSha = () => { try { return JSON.parse(fs.readFileSync(plan().receipt, 'utf8')).sha256; } catch { return null; } };
  const close = () => { try { presets.stop(); } catch { /* gone */ } try { real.shutdown(); } catch { /* gone */ } try { srv.close(); } catch { /* gone */ } };
  return { R0, dir, writeFleet, journal, presets, real, loader, gate, holdGit, reg, ED, todos, use, row, regFile, plan, receiptSha, close };
}
const engineAt = (ref, over = {}) => ({ plugin: EID, default: false, preinstall: false, source: { git: URL_HTTPS, ref }, kernel: { url: '', sha256: '' }, ...over });
// round 2: a SNAPSHOT of a pod's data/ + the loader's facts at that moment, and a LIGHT distribution over a fresh copy of it
function snapshot(Q, name) { const dir = path.join(ROOT, `snap-${name}`); fs.cpSync(path.join(Q.R0, 'data'), dir, { recursive: true }); return { dir, row: JSON.parse(JSON.stringify(Q.row())), inst: Q.real.installRecord(EID), fleet: JSON.parse(JSON.stringify(Q.presets.fleet())) }; }
let lightN = 0;
function light(S, { EDM = require('../src/server/engine-distribution.js'), row = {}, inst = {}, fleet = null, inUse = () => false, io = null, link = false, prep = null, opts = {}, install = null, record = null, dir = null } = {}) {
  const R = dir || path.join(ROOT, `light-${lightN++}`); // r6: `dir` — a fresh distribution over the data a stopped one left (the next boot)
  if (dir) { /* reused as it is */ } else if (link) { fs.cpSync(S.dir, R + '-real', { recursive: true }); fs.symlinkSync(R + '-real', R); } else fs.cpSync(S.dir, R, { recursive: true }); // link: data/ reached through a SYMLINK
  const r = { ...S.row, ...row }, ins = { ...S.inst, ...inst }, fl = fleet || S.fleet, journal = [], todos = [];
  const quiet = { log: (...a) => journal.push(a.join(' ')), warn: (...a) => journal.push(a.join(' ')), error: (...a) => journal.push(a.join(' ')) };
  const loader = { isTrusted: () => r.trusted === true, list: () => [r], installRecord: record || (() => ins), install: install || (async () => { throw Object.assign(new Error('a light scene installs nothing'), { code: 'light' }); }) };
  const engines = { kernelPath: (id) => path.join(R, 'plugins-state', id, 'kernel', 'linux-x64', 'chrome') };
  const plan = require('../src/engine-kernel.js').kernelPlan({ kernelPath: engines.kernelPath(EID) });
  if (prep) prep({ R, plan });
  const ED = EDM.create({ dataDir: R, engines, loader, fleetFacts: () => fl, resolveUrl, freeOf: async (d) => ({ free: 1e12, path: d }), userTodos: { add: (k, item) => { todos.push(item); return 'u' + todos.length; } }, log: quiet, kernelInUse: inUse, ...(io ? { io } : {}), ...opts });
  const receipt = (dir = plan.targetDir) => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'install-receipt.json'), 'utf8')).sha256; } catch { return null; } };
  return { R, ED, journal, todos, plan, receipt, rec: () => ED._record().engines[EID] || {}, row: r, fleet: fl };
}
/** A browser START as the keeper asks it: r3's ONE ask (`beforeStart`), else (an older tree) its landNext, then its hold. */
const startOf = async (ED) => { if (typeof ED.beforeStart === 'function') return ED.beforeStart(EID); const landed = await ED.landNext(EID); const release = typeof ED.holdPlace === 'function' ? await ED.holdPlace(EID) : () => {}; return { landed, release }; };
/** A scene with no waiting kernel (the record's `next` and its folder gone) — the kernel in its place only. */
const noNext = ({ R, plan }) => { const f = path.join(R, 'browser-engines.json'); const j = JSON.parse(fs.readFileSync(f, 'utf8')); delete j.engines[EID].next; fs.writeFileSync(f, JSON.stringify(j)); fs.rmSync(plan.nextDir, { recursive: true, force: true }); };
const later = []; // work a leg leaves running (a slowed landing) — awaited before the suite ends
const LAND_WAIT_MS = 30000; // the product's bound for a start's whole ask (its default), handed to it — the legs' controls read it
// r6337: A LANDING'S ANSWER IS A FACT. It is waited for under the product's own landing bound (LAND_WAIT_MS), never under the scenes'
// 1 s askers' bound (LAND_WAIT_MS / 30). A landing's tail after its place is whole (the previous kernel's delete, its record) has no
// bound in the product and needs none. On the kit's box zone at load 17.6 (2.369.426's fourth candidate) that tail ran past 1 s while
// K3 already stood in its place. An answer still owed at the ceiling is { hung, ceilingMs }: a red in the leg's own words.
const landingAnswer = (p) => Promise.race([p, sleep(LAND_WAIT_MS).then(() => ({ hung: true, ceilingMs: LAND_WAIT_MS }))]);
const trustedAt = (ref) => ({ row: { trusted: true, trustedBy: 'fleet' }, inst: { sha: ref, ref }, fleet: { relayUrl: '', browserEngine: engineAt(ref, { preinstall: true }) } });
// a program run FROM the kernel's place (the in-use check reads its /proc/<pid>/exe) — a copy of `sleep` named `sleep` (a multicall
// coreutils dispatches on argv[0]'s basename)
const SLEEP = (() => { for (const d of String(process.env.PATH || '').split(':')) { try { const p = path.join(d, 'sleep'); fs.accessSync(p, fs.constants.X_OK); return fs.realpathSync(p); } catch { /* next */ } } return null; })();
const kids = [];
process.on('exit', () => { for (const k of kids) { try { k.kill('SIGKILL'); } catch { /* gone */ } } });
async function runFrom(dir) { const exe = path.join(dir, 'sleep'); fs.copyFileSync(SLEEP, exe); fs.chmodSync(exe, 0o755); const k = spawn(exe, ['30'], { stdio: 'ignore' }); kids.push(k); await until(() => { try { return fs.readlinkSync(`/proc/${k.pid}/exe`).endsWith('/sleep'); } catch { return false; } }, 3000); return k; }
const ended = (k) => new Promise((r) => { if (k.exitCode !== null || k.signalCode) return r(); k.once('exit', () => r()); k.kill('SIGKILL'); });
// B-7e49 (lane artifacts-by-intent, 主开发 r4756 / r4340 law 1): WAITS ON FACTS, never a fixed span. A wait's expiry FAILS by a named
// HARNESS line. readerHolds: the presets reader's merged fleet equals the cluster file on disk merged the same way (src/preset-layers.js).
// cluster-presets' reloadOnce sets its merged view and calls its listeners in ONE turn, so once the reader holds a change the run it
// starts (engine-distribution's follow → fleetChanged → syncFleet sets fleetRun at once) is in flight: fleetSettled then sees it.
const PL = require('../src/preset-layers.js');
const readerHolds = (Q) => { let disk = null; try { disk = PL.mergeFleet({ cluster: PL.parseFleet(JSON.parse(fs.readFileSync(path.join(Q.dir, 'fleet.json'), 'utf8'))) }); } catch { return false; } return JSON.stringify(disk ? disk.facts : null) === JSON.stringify(Q.presets.fleet()); };
class HarnessStop extends Error {}   // r5406: a wait that ran out STOPS its leg — its named line is the one red (leg() says no second one)
const factBy = async (fn, what, ms = 10000) => { const v = await until(fn, ms); if (!v) { ok(false, `HARNESS: ${what} — not within ${ms} ms (a wait on its fact ran out)`); throw new HarnessStop(what); } return v; };
const answered = async (p, what, ms = 10000) => { let t; const done = await Promise.race([Promise.resolve(p).then(() => true, () => true), new Promise((r) => { t = setTimeout(() => r(false), ms); })]); clearTimeout(t); if (!done) { ok(false, `HARNESS: ${what} — not within ${ms} ms (a wait on its fact ran out)`); throw new HarnessStop(what); } return done; };
const settled = async (Q) => { await factBy(() => readerHolds(Q), 'the presets reader holds the fleet file on disk'); if (typeof Q.ED.fleetSettled === 'function') await answered(Q.ED.fleetSettled(), 'the fleet runs settle (fleetSettled)', 30000); else await factBy(async () => { await sleep(80); return !Q.ED.fleetView().at || Q.gate.inflight ? null : true; }, 'the fleet run ends (no fleetSettled on this copy)', 8000); }; // the run a change started (and its queued re-run) has ended
/** ONE leg that may THROW on another tree (a RED control run against the base / the round-1 tip) — said by name, the next leg runs. */
async function leg(name, fn) { try { await fn(); } catch (e) { if (e instanceof HarnessStop) return; ok(false, `${name} — threw on this tree`, String((e && e.message) || e).slice(0, 200)); } }

console.log('— ① boot: the cluster pins shaA ⇒ installed, trusted by the cluster, the kernel preinstalled');
const P = await pod('main', { boot: { relayUrl: '', browserEngine: engineAt(shaA, { preinstall: true }) } });
const b1 = await P.ED.bootFleet();
ok(typeof BM.fleetPluginWords === 'function', 'the words model has the cluster\'s plugin words (fleetPluginWords: the row\'s fact, the panel\'s line)');
const fact1 = fpw(P.row(), P.ED.fleetView(), tW).fact;
ok(gateOf(b1.ok) && b1.outcome === 'installed' && P.row().trustedBy === 'fleet' && gateOf(P.row().enabled) && P.row().install.sha === shaA && P.receiptSha() === KSHA.k1 && hits.filter((h) => h === '/k1.tar.zst').length === 1,
  'boot: the plugin at the cluster\'s full sha is installed and trusted by the cluster; preinstall ⇒ its kernel downloaded once (the receipt\'s sha256 = the fleet\'s)', { b1, row: P.row() && P.row().install, receipt: P.receiptSha() });
ok(fact1 === `Installed and trusted by the cluster · ${short(shaA)}`, `the row reads «${fact1}»`);
ok(gateOf(P.journal.some((l) => l.includes(`fleet plugin: cluster pins ${short(shaA)} — installing ${EID}`))) && verdictOf(P.journal.some((l) => /fleet plugin: vibespace\.custom-browser's kernel 150\.0\.1\.1-fx \(1 MB\) — downloading/.test(l))),
  'every step journaled by name: «fleet plugin: cluster pins <sha> — installing …», «… kernel <version> (<size>) — downloading»', P.journal.filter((l) => /fleet plugin/.test(l)));

console.log('— ② the admin pins shaB in fleet.json ⇒ the WATCH runs the job: ONE update, trusted at shaB, no restart');
const f0 = fetches().length, refs0 = P.gate.refs.length;
const release2 = P.holdGit();
P.writeFleet({ relayUrl: '', browserEngine: engineAt(shaB) });
const held = await until(() => P.gate.inflight === 1);
const oldUntrusted = !!held && P.row().install.sha === shaA && P.row().trusted === false && P.row().trustedBy === null;
ok(verdictOf(oldUntrusted), 'the moment the cluster\'s pin moved (the update held at its git step), the installed package at the OLD sha is no longer trusted by the cluster', { held, row: P.row() && { sha: P.row().install.sha, trusted: P.row().trusted } });
release2();
const up = await until(() => P.ED.fleetView().outcome === 'updated' && P.ED.fleetView().to === shaB && !P.gate.inflight);
await settled(P); // the outcome is set before the run's kernel step — the step's words are read once the run ended
const fact2 = fpw(P.row(), P.ED.fleetView(), tW, () => 'WHEN').fact;
ok(!!up && P.gate.refs.length === refs0 + 1 && fetches().length === f0 + 1 && fetches().at(-1).argv.at(-1) === shaB && P.row().version === '0.1.2' && P.row().trustedBy === 'fleet' && P.regFile().trust[EID].sha === shaB && P.row().install.prevSha === shaA,
  'the presets watch ran the job: ONE git fetch of the new sha, the package at shaB installed and trusted by the cluster at shaB (no bootFleet, no restart)', { view: P.ED.fleetView(), refs: P.gate.refs.slice(refs0) });
ok(fact2 === `Updated by the cluster · ${short(shaA)} → ${short(shaB)} · WHEN`, `the row reads «${fact2}»`);
ok(gateOf(P.ED.fleetView().kernel) && P.ED.fleetView().kernel?.state === 'due' && P.ED.fleetView().kernel?.version === VER.k2 && !hits.includes('/k2.tar.zst') && P.receiptSha() === KSHA.k1,
  'shaB\'s kernel.json names K2 and preinstall is off ⇒ the kernel is DUE (the next browser start downloads it) — nothing fetched, K1 stays in its place', P.ED.fleetView().kernel);
ok(gateOf(P.journal.some((l) => /\[presets\] changed .*browser engine changed/.test(l))) && gateOf(P.journal.some((l) => l.includes(`fleet plugin: cluster pins ${short(shaB)} — updating ${EID} from ${short(shaA)}`))) && verdictOf(P.journal.some((l) => l.includes(`trusted by the cluster at ${short(shaB)}`))),
  'journaled: «[presets] changed …: browser engine changed», «fleet plugin: cluster pins <new> — updating … from <old>», «… trusted by the cluster at <new>»');
await settled(P);
const f2 = fetches().length;
P.writeFleet({ relayUrl: 'https://relay.fleet.test/relay/', browserEngine: engineAt(shaB) });
await until(() => P.presets.fleet().relayUrl === 'https://relay.fleet.test/relay/');
await settled(P);
ok(fetches().length === f2 && P.gate.refs.length === refs0 + 1, 'a presets change that leaves the engine alone (the relay page) ⇒ no run, no git call (never a re-pull)');

console.log('— ③ changes during a run ⇒ ONE queued re-run, never two at once');
const refs3 = P.gate.refs.length;
const release3 = P.holdGit();
P.writeFleet({ relayUrl: '', browserEngine: engineAt(shaA) });
await until(() => P.gate.inflight === 1);
P.writeFleet({ relayUrl: '', browserEngine: engineAt('v0.1.2') }); await until(() => P.presets.fleet().browserEngine.source.ref === 'v0.1.2');   // the reader holds it: the product heard it in that turn (B-7e49: no 60 ms span)
P.writeFleet({ relayUrl: '', browserEngine: engineAt(shaB) }); await until(() => P.presets.fleet().browserEngine.source.ref === shaB);   // (a second run's install queues behind the landing's lock: the scene's end reads it — refs in order, gate.max)
const midRefs = P.gate.refs.slice(refs3);
release3();
await until(() => P.gate.refs.length >= refs3 + 2 && !P.gate.inflight); await settled(P);
ok(midRefs.length === 1 && P.gate.refs.slice(refs3).join(',') === [shaA, shaB].join(',') && P.gate.max === 1 && P.row().install.sha === shaB && P.row().trustedBy === 'fleet',
  'three pins while a run is held at git ⇒ that run finishes, then ONE re-run takes the LATEST pin (shaA, then shaB — the tag between them never ran); at most one install in flight', { refs: P.gate.refs.slice(refs3), max: P.gate.max });

console.log('— ④ a failed update ⇒ journaled + ONE notice, retried at the next change only');
FX.setMode({ fail: 'auth' });
const f4 = fetches().length, t4 = P.todos.length;
P.writeFleet({ relayUrl: '', browserEngine: engineAt(shaA) });
const failed = await until(() => P.ED.fleetView().outcome === 'failed');
await settled(P); await sleep(150); // a loop would ask git again within milliseconds — the settle (the failed run and any run it queued ended), THEN the 150 ms window to see NOTHING: a retry on a short timer or a backoff shows inside it (r5406: a wait to see nothing stays)
ok(!!failed && fetches().length === f4 + 1 && P.todos.length === t4 + 1 && gateOf(/the cluster's plugin could not be installed/.test(P.todos.at(-1).text)) && gateOf(/cluster's next change of the plugin \(or the next restart\)/.test(P.todos.at(-1).detail)) && P.row().install.sha === shaB
  && verdictOf(P.journal.some((l) => l.includes(`fleet plugin: ${EID} could not be updated [`) && l.includes("tried again at the cluster's next change or the next restart"))),
  'git refused ⇒ the run says it by name (journal + ONE For-you notice), the installed package stays; NO retry by itself (one fetch in 0.15 s)', { view: P.ED.fleetView(), fetches: fetches().length - f4 });
const failLine = fpw(null, P.ED.fleetView(), tW).line;
ok(verdictOf(/^The cluster's plugin vibespace\.custom-browser could not be installed: .*\[plugin_git_/.test(failLine || '')), `the panel line reads «${String(failLine).slice(0, 120)}…»`);
FX.setMode(null);
P.writeFleet({ relayUrl: 'https://relay2.fleet.test/relay/', browserEngine: engineAt(shaA) });
const retried = await until(() => P.ED.fleetView().outcome === 'updated' && P.row().install.sha === shaA);
ok(!!retried && fetches().length === f4 + 2 && P.row().trustedBy === 'fleet', 'the next presets change (here the credential\'s neighbour, the relay page) ⇒ the failed run is tried again ⇒ updated, trusted at the pin');
await settled(P);

console.log('— ⑤ a tag (preinstall on) ⇒ installed, never trusted, said by name — and NOTHING of it read, fetched, run or landed (r2 N1)');
const k2hits = () => hits.filter((h) => h === '/k2.tar.zst').length;
const h5 = k2hits(), m5 = JSON.stringify(P.ED._record().engines[EID].measured), j5 = P.journal.length;
ok(P.receiptSha() === KSHA.k1 && P.row().trustedBy === 'fleet', 'before: K1 in its place, the package at shaA trusted by the cluster');
P.writeFleet({ relayUrl: '', browserEngine: engineAt('v0.1.2', { preinstall: true }) });
await until(() => P.ED.fleetView().outcome === 'unpinned' && P.ED.fleetView().kernel); await settled(P);
const tagLine = fpw(null, P.ED.fleetView(), tW).line, tagFact = fpw(P.row(), P.ED.fleetView(), tW).fact;
ok(P.ED.fleetView().outcome === 'unpinned' && P.ED.fleetView().code === 'fleet_ref_not_sha' && !P.row().trusted && gateOf(P.row().consentRequired) && P.row().install.ref === 'v0.1.2'
  && verdictOf(P.journal.some((l) => l.includes('cluster pins «v0.1.2» — not a commit sha, so never trusted by the cluster'))),
  'a tag pinned by the cluster ⇒ the package is installed but never trusted (the owner is asked), journaled by name', P.ED.fleetView());
const j5s = P.journal.slice(j5);
ok(k2hits() === h5 && P.receiptSha() === KSHA.k1 && P.ED.kernelFact(EID).sha256 === KSHA.k1 && JSON.stringify(P.ED._record().engines[EID].measured) === m5 && !j5s.some((l) => /kernel says|— downloading|is installed \(sha256/.test(l))
  && gateOf(j5s.some((l) => l.includes(`fleet plugin: ${EID} is waiting for your consent — its kernel is not fetched`))) && P.ED.fleetView().kernel?.state === 'untrusted',
  'preinstall on + the untrusted package\'s kernel.json naming K2 ⇒ fetched nothing (/k2 not asked), K1 stays in its place and in the record, no binary run (the measure untouched) — journaled «… is waiting for your consent — its kernel is not fetched»', { fetched: k2hits() - h5, receipt: P.receiptSha() === KSHA.k1 ? 'K1' : P.receiptSha(), lines: j5s.filter((l) => /kernel|consent/.test(l)) });
ok(tagLine === 'The cluster names vibespace.custom-browser at «v0.1.2» — not a full commit sha, so the cluster does not trust it; review it, then turn vibespace.custom-browser on in this list · waiting for your consent — its kernel is not fetched', `the panel line reads «${tagLine}» (r3: the door by name)`);
ok(tagFact === 'waiting for your consent — its kernel is not fetched; turning it on fetches it', `the row reads «${tagFact}» (r3: the door — lane ui-needs-a-button pick 5: the row's own switch, no menu path)`);
const due5 = await P.ED.kernelDue?.(EID);
let refused5 = null; try { await P.ED.installKernel(EID, { by: 'user' }); } catch (e) { refused5 = e; }
ok(due5?.due === false && due5?.untrusted === true && gateOf(refused5) && refused5.code === 'engine_untrusted' && gateOf(/waiting for your consent/.test(refused5.message)) && k2hits() === h5 && P.receiptSha() === KSHA.k1,
  'every other door too: the kernel step\'s due check reads no plan for it, a «Download kernel» is refused by name (engine_untrusted) — nothing fetched', { due5, refused: refused5 && refused5.code });
const snapA = snapshot(P, 'tag'); // M5's fixture: the tag installed, K1 in its place
P.writeFleet({ relayUrl: '', browserEngine: engineAt(shaB) });
await until(() => P.ED.fleetView().outcome === 'updated' && P.row().trustedBy === 'fleet'); await settled(P);

console.log('— ⑥ default / preinstall flips');
P.writeFleet({ relayUrl: '', browserEngine: engineAt(shaB, { default: true }) });
await until(() => P.presets.fleet().browserEngine.default === true); await settled(P);
const pol = BE.defaultEngineOf({ own: undefined, fleet: P.presets.fleet().browserEngine }), polOwn = BE.defaultEngineOf({ own: 'default', fleet: P.presets.fleet().browserEngine });
ok(pol.value === `plugin:${EID}` && pol.source === 'fleet' && polOwn.value === 'default' && polOwn.source === 'user', '`default: true` read live by the policy NEW browsers take (the user\'s own value still wins)', { pol, polOwn });
const h6 = hits.length;
await until(() => P.ED.fleetView().kernel && P.ED.fleetView().kernel?.state === 'due');
const dueLine = fpw(null, P.ED.fleetView(), tW).line;
ok(P.ED.fleetView().kernel?.state === 'due' && P.ED.fleetView().kernel?.version === VER.k2 && hits.length === h6 && P.receiptSha() === KSHA.k1 && verdictOf(P.journal.some((l) => l.includes(`kernel ${VER.k2} (1 MB) is named — downloaded at the next browser start`))),
  'a new kernel with preinstall false ⇒ DUE: nothing fetched now, the place keeps K1 (the next browser start downloads it)', P.ED.fleetView().kernel);
ok(dueLine === `The cluster's plugin ${EID}: new kernel ${VER.k2} — downloaded at the next browser start, which still runs the current one`, `the panel line reads «${dueLine}»`);
P.writeFleet({ relayUrl: '', browserEngine: engineAt(shaB, { default: true, preinstall: true }) });
await until(() => P.receiptSha() === KSHA.k2); await settled(P);
ok(P.receiptSha() === KSHA.k2 && hits.filter((h) => h === '/k2.tar.zst').length === 1 && P.ED.kernelFact(EID).state === 'installed' && !P.ED.kernelFact(EID).next && P.ED.fleetView().kernel?.state === 'ready',
  'preinstall flipped on ⇒ the same pin\'s new kernel downloaded now (no browser runs the old one ⇒ it takes the place)', P.ED.kernelFact(EID));

console.log('— ⑦ a browser runs the kernel ⇒ the new one WAITS beside it until none does');
P.use.now = true;
P.writeFleet({ relayUrl: '', browserEngine: engineAt(shaC, { default: true, preinstall: true }) });
await until(() => P.ED.kernelFact(EID).next); await settled(P);
const kf7 = P.ED.kernelFact(EID), nextDir = P.plan().nextDir;
const stagedLine = fpw(null, P.ED.fleetView(), tW).line;
const card = BM.engineNote({ id: EID, label: 'Fixture Browser Engine', installed: true, executable: true, measuredVersion: VER.k2, kernel: kf7 }, tW);
ok(kf7.state === 'installed' && kf7.sha256 === KSHA.k2 && gateOf(kf7.next) && kf7.next.sha256 === KSHA.k3 && P.receiptSha() === KSHA.k2 && gateOf(fs.existsSync(path.join(nextDir, 'chrome'))) && P.ED.fleetView().kernel?.state === 'staged'
  && verdictOf(P.journal.some((l) => l.includes('a browser runs the current kernel, so the new one waits beside it; browsers start on the current one until no browser runs on it'))),
  'downloaded while a browser runs K2 ⇒ the place is untouched (its receipt still K2), K3 waits at .next-<tag> (the record\'s `next`)', { kf7, next: fs.existsSync(nextDir) });
ok(stagedLine === `The cluster's plugin ${EID}: new kernel ${VER.k3} downloaded — browsers start on the current one until no browser runs on it`, `the panel line reads «${stagedLine}»`);
ok(card === `Fixture Browser Engine · measured ${VER.k2} · new kernel ${VER.k3} downloaded — browsers start on the current one until no browser runs on it`, `the engine card reads «${card}»`);
ok((await P.ED.landNext?.(EID)) === false && P.receiptSha() === KSHA.k2, 'a start while a browser still runs K2 ⇒ the waiting kernel does not land');
const snapC = snapshot(P, 'staged'); // ⑨–⑪'s fixture: K2 in its place, K3 waiting (planned: shaC, trusted by the cluster)
const tail32b = landingTailScene();   // r6337 ㉜b: started as soon as its fixture exists, beside ⑨–㉜ (its own folder); judged after ㉜
tail32b.catch(() => { });   // its throw is the leg's (judged at ㉜b)
P.use.now = false;
const landed = await P.ED.landNext?.(EID);
ok(landed === true && P.receiptSha() === KSHA.k3 && !fs.existsSync(nextDir) && !P.ED.kernelFact(EID).next && P.ED.kernelFact(EID).sha256 === KSHA.k3 && P.ED.fleetView().kernel?.state === 'ready' && hits.filter((h) => h === '/k3.tar.zst').length === 1,
  'the next start with no browser on K2 ⇒ K3 takes the place (no second download), the record follows', P.ED.kernelFact(EID));

console.log('— ⑧ (r2 N2) a kernel waits, then the cluster pins BACK ⇒ it never lands; the run discards it');
P.use.now = true;
const h8 = k2hits();
P.writeFleet({ relayUrl: '', browserEngine: engineAt(shaB, { default: true, preinstall: true }) });
await until(() => P.ED.kernelFact(EID).next && P.ED.kernelFact(EID).next?.sha256 === KSHA.k2); await settled(P);
ok(P.receiptSha() === KSHA.k3 && P.ED.kernelFact(EID).next?.sha256 === KSHA.k2 && k2hits() === h8 + 1, 'pinned to shaB while a browser runs K3 ⇒ K2 downloaded and WAITING beside it');
const snapB = snapshot(P, 'pinned-back'); // M6's fixture: K3 in its place, K2 waiting
const rel8 = P.holdGit();
P.writeFleet({ relayUrl: '', browserEngine: engineAt(shaC, { default: true, preinstall: true }) });
await until(() => P.gate.inflight === 1);
P.use.now = false;
const early8 = await P.ED.landNext?.(EID); // a browser start while the cluster's pin back is being installed
ok(early8 === false && P.receiptSha() === KSHA.k3 && gateOf(P.ED.kernelFact(EID).next) && P.ED.kernelFact(EID).next?.sha256 === KSHA.k2,
  'a start while the cluster\'s pin moved back (the package at shaB no longer trusted, shaC not yet installed) ⇒ the withdrawn K2 does NOT land');
rel8();
await until(() => P.ED.fleetView().to === shaC && !P.ED.kernelFact(EID).next); await settled(P);
const later8 = await P.ED.landNext?.(EID);
ok(!P.ED.kernelFact(EID).next && !fs.existsSync(P.plan().nextDir) && later8 === false && P.receiptSha() === KSHA.k3 && P.ED.kernelFact(EID).sha256 === KSHA.k3 && k2hits() === h8 + 1 && hits.filter((h) => h === '/k3.tar.zst').length === 1
  && gateOf(P.journal.some((l) => l.includes(`waiting kernel ${VER.k2} is no longer the cluster's — discarded`))) && !fpw(null, P.ED.fleetView(), tW).line,
  'the run at shaC ⇒ the waiting K2 is discarded (the record cleared, .next-<tag> removed, «… is no longer the cluster\'s — discarded»); the next start lands nothing, K3 stays, nothing downloaded again, the panel says nothing', { kf: P.ED.kernelFact(EID), lines: P.journal.filter((l) => /waiting kernel/.test(l)) });

console.log('— ⑫ (r3 N1) the install road is judged AT ITS LANDING — the real fleet road: a pin, then a rollback while its kernel downloads');
const k3hits = () => hits.filter((h) => h === '/k3.tar.zst').length;
await leg('⑫ the real fleet road', async () => {
  P.use.now = false;
  const h2 = k2hits(), h3 = k3hits(), j0 = P.journal.length, m0 = JSON.stringify(P.ED._record().engines[EID].measured);
  const rel = holdArchive('/k2.tar.zst');
  P.writeFleet({ relayUrl: '', browserEngine: engineAt(shaB, { default: true, preinstall: true }) }); // the admin pins shaB (K2), preinstall on
  const mid = await until(() => hold.served === 1 && P.ED.kernelFact(EID).state === 'downloading' && P.row().install.sha === shaB && P.row().trustedBy === 'fleet', 8000);
  P.writeFleet({ relayUrl: '', browserEngine: engineAt(shaC, { default: true, preinstall: true }) }); // …and rolls back while K2 downloads
  const lapsed = await until(() => P.presets.fleet().browserEngine.source.ref === shaC && P.row().trusted === false);
  const dueMid = await P.ED.kernelDue?.(EID);
  rel();
  await until(() => P.ED.fleetView().to === shaC && P.row().trustedBy === 'fleet' && P.ED.kernelFact(EID).state !== 'downloading', 8000); await settled(P);
  const js = P.journal.slice(j0), pl = P.plan();
  ok(!!mid && !!lapsed && dueMid?.untrusted === true && P.receiptSha() === KSHA.k3 && P.ED.kernelFact(EID).sha256 === KSHA.k3 && JSON.stringify(P.ED._record().engines[EID].measured) === m0 && k2hits() === h2 + 1 && k3hits() === h3
    && !P.ED.kernelFact(EID).next && !fs.existsSync(pl.nextDir) && !fs.existsSync(pl.unpackDir) && !fs.existsSync(pl.part)
    && js.filter((l) => l.includes(`kernel ${VER.k2} was downloaded for a package no longer trusted — discarded, never landed`)).length === 1 && !js.some((l) => l.includes(`kernel says "Chromium ${VER.k2}"`) || l.includes(`kernel ${VER.k2} is installed`)),
    'the cluster rolls back while K2 downloads (the package at shaB untrusted the moment the pin moved) ⇒ the finished K2 is DISCARDED at its landing — never landed, never staged, never run (the measure untouched), one line; the re-run at shaC finds K3 in its place: nothing downloaded again', { mid: !!mid, lapsed: !!lapsed, dueMid, place: P.receiptSha() === KSHA.k3 ? 'K3' : P.receiptSha() === KSHA.k2 ? 'K2' : P.receiptSha(), k3again: k3hits() - h3, lines: js.filter((l) => /150\.0\.2\.2|discarded/.test(l)) });
});
P.close();

console.log('— ⑫ (r3 N1) the install road is judged at its landing — light scenes (the acceptance\'s probe: K3 in its place, pin B names K2, trusted)');
/** installKernel(by fleet) of K2 over snapB (K3 in its place, nothing waiting), its archive HELD after 100 bytes; `mid(L)` happens
 *  while it is held — then it is released. → what landed, what was said. */
async function inFlight(EDM, mid, { inUse = () => false, by = 'fleet' } = {}) {
  const L = light(snapB, { EDM, prep: noNext, inUse });
  await L.ED.ready; // the record is read (K3 measured in ⑦) before it is compared
  const m0 = JSON.stringify(L.rec().measured);
  const rel = holdArchive('/k2.tar.zst');
  const job = L.ED.installKernel(EID, { by, wait: true });
  const held = await until(() => hold.served === 1 && L.ED.kernelFact(EID).state === 'downloading', 4000);
  await mid(L);
  const dueMid = await L.ED.kernelDue?.(EID);
  rel();
  const r = await job.catch((e) => ({ threw: e && e.code }));
  const out = { held: !!held, dueMid, r: { discarded: r && r.discarded, staged: !!(r && r.staged), measuredVersion: r && r.measuredVersion, threw: r && r.threw }, place: L.receipt() === KSHA.k3 ? 'K3' : L.receipt() === KSHA.k2 ? 'K2' : L.receipt(), kernel: (L.rec().kernel || {}).version || null,
    measured: JSON.stringify(L.rec().measured) === m0 ? 'untouched' : (L.rec().measured || {}).version, next: !!L.rec().next, nextDir: fs.existsSync(L.plan.nextDir), partials: [L.plan.unpackDir, L.plan.part].filter((f) => fs.existsSync(f)).length,
    lines: L.journal.filter((l) => /discarded, never landed|kernel says|is installed \(sha256|waits beside/.test(l)),
    trace: { rec: L.rec().discarded ? { why: L.rec().discarded.why, version: L.rec().discarded.version, by: L.rec().discarded.by } : null, fact: L.ED.kernelFact(EID).discarded || null, todos: L.todos.map((t) => t.text) } }; // r4 (N4)
  Object.defineProperty(out, 'L', { value: L }); // r4: the scene, for a leg reading it through the keeper
  return out;
}
const untrust = (L) => { L.row.trusted = false; L.row.trustedBy = null; }; // the cluster pinned back: its trust in the package at shaB lapsed (D2, live)
const replan = (L) => fs.writeFileSync(path.join(L.R, 'plugins', EID, 'kernel.json'), JSON.stringify(kernelJson('k3'))); // the plan moved to K3, trust kept
await leg('⑫ trust withdrawn mid-download', async () => {
  const x = await inFlight(undefined, untrust);
  ok(gateOf(x.held) && x.dueMid?.untrusted === true && x.r.discarded === 'untrusted' && x.place === 'K3' && x.kernel === VER.k3 && x.measured === 'untouched' && !x.next && !x.nextDir && !x.partials
    && x.lines.length === 1 && verdictOf(x.lines[0].includes(`kernel ${VER.k2} was downloaded for a package no longer trusted — discarded, never landed`)),
    'the package\'s trust withdrawn while K2 downloads ⇒ K2 is discarded at its landing: K3 stays in its place and in the record, nothing measured (no binary run), nothing staged, the partials gone — «… downloaded for a package no longer trusted — discarded, never landed»', x);
});
await leg('⑫ the plan moved mid-download', async () => {
  const x = await inFlight(undefined, replan);
  ok(gateOf(x.held) && x.r.discarded === 'stale' && x.place === 'K3' && x.kernel === VER.k3 && x.measured === 'untouched' && !x.next && !x.nextDir && !x.partials
    && x.lines.length === 1 && verdictOf(x.lines[0].includes(`kernel ${VER.k2} was downloaded for a plan the cluster has moved away from (the kernel planned now is ${VER.k3}) — discarded, never landed`)),
    'the plan moved while K2 downloads (the package still trusted) ⇒ K2 is discarded at its landing — never landed, never measured: «… downloaded for a plan the cluster has moved away from (the kernel planned now is …) — discarded, never landed»', x);
  const y = await inFlight(undefined, replan, { inUse: () => true });
  ok(gateOf(y.held) && y.r.discarded === 'stale' && !y.r.staged && y.place === 'K3' && !y.next && !y.nextDir && !y.partials && y.lines.length === 1,
    'the same with a browser running K3 ⇒ the stale K2 is never STAGED either (no .next-<tag>, no record of it) — the one judge runs before the landing AND the staging', y);
});

console.log('— ⑫ (r4 N1) the judge is asked LAST — inside the section, after the in-use scan (the acceptance\'s probe); the measure asks trust; the plan write holds the lock');
/** THE ACCEPTANCE'S PROBE: `mid(L)` happens INSIDE the landing's section — `at` 'scan': during the in-use scan (the install road's
 *  only call; the waiting road's 2nd — the 1st is landNext's «possible?»), 'rename': at the first rename (the previous kernel moved
 *  aside). The install road: K2 downloaded (by the fleet) over snapB's K3; the waiting road: snapC (K2 in its place, K3 waiting), a
 *  start's ONE ask. → what landed, what ran, what was said. */
async function inSection(EDM, road, mid, { at = 'scan' } = {}) {
  const S = {}; let calls = 0, fired = false;
  const fire = async () => { if (!fired) { fired = true; await mid(S.L); } };
  const inUse = async () => { calls++; if (at === 'scan' && (road === 'install' || calls === 2)) await fire(); return false; };
  const io = at === 'rename' ? { rename: async (a, b) => { if (a.endsWith('/linux-x64') && b.endsWith('/.removing-linux-x64')) await fire(); return fs.promises.rename(a, b); } } : null;
  const L = light(road === 'install' ? snapB : snapC, { EDM, inUse, io, prep: road === 'install' ? noNext : null }); S.L = L;
  await L.ED.ready;
  const m0 = JSON.stringify(L.rec().measured);
  let r;
  if (road === 'install') r = await L.ED.installKernel(EID, { by: 'fleet', wait: true }).catch((e) => ({ threw: e && e.code }));
  else { const st = await startOf(L.ED); st.release(); r = { landed: st.landed }; }
  const at0 = L.receipt();
  return { fired, r: { landed: r && r.landed, discarded: r && r.discarded, measuredVersion: r && r.measuredVersion, threw: r && r.threw }, place: at0 === KSHA.k3 ? 'K3' : at0 === KSHA.k2 ? 'K2' : at0 === KSHA.k1 ? 'K1' : at0, kernel: (L.rec().kernel || {}).version || null,
    measured: JSON.stringify(L.rec().measured) === m0 ? 'untouched' : (L.rec().measured || {}).version, next: L.rec().next ? L.rec().next.version : null, nextDir: fs.existsSync(L.plan.nextDir), aside: fs.existsSync(L.plan.removingDir),
    partials: [L.plan.unpackDir, L.plan.part].filter((f) => fs.existsSync(f)).length, lines: L.journal.filter((l) => /discarded|never landed|did not take its place|kernel says|took its place|is installed \(sha256/.test(l)) };
}
const replanTo = (k) => (L) => fs.writeFileSync(path.join(L.R, 'plugins', EID, 'kernel.json'), JSON.stringify(kernelJson(k))); // the plan moved (trust kept)
const neverRan = (x) => x.measured === 'untouched' && !x.lines.some((l) => /kernel says|took its place|is installed \(sha256/.test(l));
await leg('⑫ r4 install road: inside the scan', async () => {
  const a = await inSection(undefined, 'install', untrust), b = await inSection(undefined, 'install', replanTo('k3'));
  ok(gateOf(a.fired) && a.r.discarded === 'untrusted' && a.place === 'K3' && a.kernel === VER.k3 && gateOf(neverRan(a)) && !a.next && !a.partials && !a.aside && a.lines.length === 1 && verdictOf(a.lines[0].includes(`kernel ${VER.k2} was downloaded for a package no longer trusted — discarded, never landed`)),
    'THE ACCEPTANCE\'S PROBE, the install road: the trust withdrawn INSIDE the in-use scan (after the judge before it) ⇒ K2 is NOT landed and NOT run (the judge asked again last, inside the section) — K3 stays, discarded, one line', a);
  ok(gateOf(b.fired) && b.r.discarded === 'stale' && b.place === 'K3' && gateOf(neverRan(b)) && !b.next && !b.partials && b.lines.length === 1 && verdictOf(b.lines[0].includes(`(the kernel planned now is ${VER.k3}) — discarded, never landed`)),
    'the plan moved INSIDE the scan (kernel.json now names K3) ⇒ the same: not landed, not run, discarded, one line', b);
});
await leg('⑫ r4 waiting road: inside the scan', async () => {
  const a = await inSection(undefined, 'wait', untrust), b = await inSection(undefined, 'wait', replanTo('k1'));
  ok(gateOf(a.fired) && a.r.landed === false && a.place === 'K2' && a.kernel === VER.k2 && gateOf(neverRan(a)) && a.next === VER.k3 && gateOf(a.nextDir) && a.lines.length === 1 && verdictOf(a.lines[0].includes(`waiting kernel ${VER.k3} did not take its place — its package is no longer trusted; nothing ran, it waits`)),
    'THE ACCEPTANCE\'S PROBE, the waiting road (a start\'s beforeStart, the trust withdrawn during the 2nd in-use call — onPlace\'s): K3 is NOT landed and NOT run, K2 stays; the verified K3 keeps waiting (r2: a lapsed trust deletes nothing — a trusted run judges it), one line', a);
  ok(gateOf(b.fired) && b.r.landed === false && b.place === 'K2' && gateOf(neverRan(b)) && !b.next && !b.nextDir && b.lines.length === 1 && verdictOf(b.lines[0].includes(`waiting kernel ${VER.k3} is no longer the cluster's — discarded (the kernel planned now is ${VER.k1}; never landed)`)),
    'the plan moved INSIDE the scan (kernel.json now names K1) ⇒ not landed, not run, the waiting K3 discarded with its folder, one line', b);
});
await leg('⑫ r4 at the first rename', async () => {
  const a = await inSection(undefined, 'install', untrust, { at: 'rename' }), b = await inSection(undefined, 'install', replanTo('k3'), { at: 'rename' });
  ok(gateOf(a.fired) && a.r.discarded === 'untrusted' && a.place === 'K3' && a.kernel === VER.k3 && !a.aside && gateOf(neverRan(a)) && !a.partials && a.lines.length === 1,
    'the trust withdrawn AT THE FIRST RENAME (K3 already moved aside) ⇒ the judge asked LAST — between the renames, its sync half in the rename\'s own turn — refuses: K3 goes back in its place, K2 never lands, nothing runs, one line', a);
  ok(gateOf(b.fired) && b.r.discarded === 'stale' && b.place === 'K3' && !b.aside && gateOf(neverRan(b)) && b.lines.length === 1, 'the plan moved at the first rename ⇒ the same (K3 back, K2 discarded, one line)', b);
});
async function measureUntrusted(EDM) {
  const L = light(snapC, { EDM });
  await L.ED.ready;
  const m0 = JSON.stringify(L.rec().measured);
  untrust(L);
  const r = await L.ED.measure(EID, { force: true });
  return { r: { ok: r && r.ok, code: r && r.code }, measured: JSON.stringify(L.rec().measured) === m0 ? 'untouched' : (L.rec().measured || {}).version, ran: L.journal.filter((l) => /kernel says/.test(l)).length, said: L.journal.filter((l) => l.includes('kernel is not run for its version — its package is not trusted now')).length };
}
await leg('⑫ r4 the measure asks trust', async () => {
  const x = await measureUntrusted(undefined);
  ok(x.r.ok === false && x.r.code === 'engine_untrusted' && x.measured === 'untouched' && x.ran === 0 && x.said === 1,
    'the MEASURE (`--version` — a re-exec of the kernel) refuses a package not trusted NOW, even forced: engine_untrusted, nothing run, the record untouched, one line', x);
});
/** r4 (N1): the cluster's install of the package (its kernel.json, its trust) is a PLAN WRITE — it holds the landing's ONE lock: a
 *  start's landing asked while it runs is «not now» at once (no wait, no line) and nothing lands under it. */
async function lockScene(EDM) {
  let used = true, enter = null, release = null;
  const entered = new Promise((r) => { enter = r; }), gate = new Promise((r) => { release = r; });
  const L = light(snapC, { EDM, inUse: () => used, fleet: { relayUrl: '', browserEngine: engineAt(shaB) }, install: async () => { enter(); await gate; return { plugin: { id: EID }, sha: shaB }; } });
  const run = L.ED.syncFleet('change');
  await entered; used = false; // the browser on K2 ended while the cluster's install of the package runs
  const t0 = Date.now(); const l = await L.ED.landNext(EID); const ms = Date.now() - t0;
  const during = L.receipt() === KSHA.k2 ? 'K2' : L.receipt() === KSHA.k3 ? 'K3' : L.receipt();
  release(); await run;
  return { l, ms, during, lines: L.journal.filter((l2) => /took its place|waits for the new kernel/.test(l2)) };
}
await leg('⑫ r4 the plan write holds the lock', async () => {
  const x = await lockScene(undefined);
  ok(x.l === false && x.during === 'K2' && x.ms < LAND_WAIT_MS / 60 && !x.lines.length,
    `the cluster's install of the package holds the landing's ONE lock: a landing asked meanwhile is «not now» at once (${x.ms} ms, no line) — nothing lands while the plan is written`, x);
});

console.log('— ⑨ (r2 N3) a landing is ONE critical section with every start, measure and put-back');
await leg('⑨ a start meeting a landing', async () => { // a start meeting a landing in flight (the place EMPTY between its two renames — the second one slowed) waits, then runs what landed
  const slow = { ms: 0, at: 0 };
  const io = { rename: async (a, b) => { if (slow.ms && a.endsWith('/.next-linux-x64')) { slow.at = Date.now(); await sleep(slow.ms); } return fs.promises.rename(a, b); } };
  const L = light(snapC, { io, opts: { landWaitMs: 3000 } });
  slow.ms = 120;
  const A = L.ED.landNext(EID);
  await until(() => !fs.existsSync(L.plan.targetDir), 1000); // A moved K2 aside: the place is empty until its second rename
  const t0 = Date.now();
  const B = (async () => { const st = await startOf(L.ED); const r = L.receipt(); st.release(); return { l: st.landed, r, ms: Date.now() - t0, since: Date.now() - slow.at }; })();
  const C = L.ED.measure(EID);
  const [a, b, c] = await Promise.all([A, B, C]);
  ok(a === true && b.l === false && b.r === KSHA.k3 && b.since >= slow.ms / 2 && L.receipt() === KSHA.k3 && gateOf(c.ok) && c.version === VER.k3 && !L.rec().aside && !L.todos.length && !L.journal.some((l) => /set aside|could not be put back/.test(l)),
    'a second start during the landing WAITS for it (no false at once) and its place holds K3; a measure in the same window puts nothing back (no false «set aside» notice) and measures K3', { b, c: c && c.version, aside: L.rec().aside, todos: L.todos.length });
});
await leg('⑨ a start holding the place', async () => { // a start between its in-use check and its spawn HOLDS the place: no landing meanwhile; it spawned ⇒ the new kernel keeps waiting
  let used = false;
  const L = light(snapC, { inUse: () => used });
  const rel = await L.ED.holdPlace(EID, { leaseMs: 0 });
  const land = L.ED.landNext(EID);
  await answered(land, 'the landing answers while a start holds the place'); // r3 (N2): a held place ⇒ «not now» at once — its answer is the fact (B-7e49: was an 80 ms span)
  const during = L.receipt();
  used = true; rel(); // the start spawned — a browser runs K2 now
  const l = await land;
  ok(during === KSHA.k2 && l === false && L.receipt() === KSHA.k2 && gateOf(L.rec().next) && L.rec().next.sha256 === KSHA.k3, 'a landing never starts while a start holds the place; once it spawned on K2 the landing sees it and K3 keeps waiting', { during, l });
  // r3 (N2): a landing never WAITS for a start — a held place (a browser starting ⇒ its kernel in use) ⇒ «not now» at once, no line
  const L2 = light(snapC, { opts: { holdWaitMs: LAND_WAIT_MS / 30 } }); // holdWaitMs: the r2 tree's own bound (it waited for holds), short so its RED run ends
  await L2.ED.holdPlace(EID, { leaseMs: 0 }); // a start that never reports its spawn
  const l2 = await Promise.race([L2.ED.landNext(EID), sleep(LAND_WAIT_MS / 60).then(() => 'still waiting for the start')]);
  ok(l2 === false && L2.receipt() === KSHA.k2 && gateOf(L2.rec().next) && !L2.journal.length,
    'a landing never WAITS for a start: a place a start holds ⇒ the waiting kernel does not land, answered at once, no journal line (it lands at a start with no browser on the old kernel)', { l2, lines: L2.journal });
});

console.log('— ⑩ (r2 N4) the real /proc check: real paths, fail closed');
const inUseOf = async (L) => (typeof L.ED._inUse === 'function' ? L.ED._inUse(EID) : 'no in-use check on this tree');
async function procScene(EDM, { link }) {
  const deny = { exe: null, real: false, read: null };
  // deny.read = { pid, code }: that pid's cmdline / comm read answers `code` (B-f8e5: ESRCH = it ended while its file was open)
  // B-f8e5: the REAL /proc, but only THIS suite's programs listed — every program of this user was read, and another lane's
  // (the same user: an ending one answering ESRCH, a sandboxed chrome answering EACCES with the kernel's own name) held the place
  const own = new Set([String(process.pid)]);
  const io = { readdir: (d) => (d === '/proc' ? fs.promises.readdir(d).then((ns) => ns.filter((n) => own.has(n))) : fs.promises.readdir(d)), readlink: (f) => (deny.exe && f === `/proc/${deny.exe}/exe` ? Promise.reject(Object.assign(new Error('EACCES'), { code: 'EACCES' })) : fs.promises.readlink(f)), realpath: (f) => (deny.real ? Promise.reject(Object.assign(new Error('EACCES'), { code: 'EACCES' })) : fs.promises.realpath(f)),
    readFile: (f, ...a) => (deny.read && (f === `/proc/${deny.read.pid}/cmdline` || f === `/proc/${deny.read.pid}/comm`) ? Promise.reject(Object.assign(new Error(deny.read.code), { code: deny.read.code })) : fs.promises.readFile(f, ...a)) };
  const L = light(snapC, { EDM, link, inUse: null, io });
  const k = await runFrom(L.plan.targetDir); // through the symlinked path when `link`
  own.add(String(k.pid));
  return { L, k, deny };
}
if (!SLEEP) ok(false, 'a sleep program to run from the kernel\'s place (none on PATH)');
else await leg('⑩ the real /proc check', async () => {
  const { L, k, deny } = await procScene(undefined, { link: true });
  const seen = fs.readlinkSync(`/proc/${k.pid}/exe`);
  const use1 = await inUseOf(L), land1 = await L.ED.landNext(EID);
  ok(!seen.startsWith(L.plan.targetDir + '/') && use1 === true && land1 === false && L.receipt() === KSHA.k2, `data/ reached through a SYMLINK: /proc/<pid>/exe is the real path (${seen.slice(ROOT.length)}) — the place is realpath'd too ⇒ in use, nothing landed`);
  deny.exe = k.pid;
  const use2 = await inUseOf(L);
  deny.exe = null; deny.real = true;
  const use3 = await inUseOf(L);
  deny.real = false;
  await ended(k);
  deny.exe = process.pid; // this user's OTHER program, its exe unreadable: its argv[0] / name rule it out (systemd --user, sshd-session…)
  const use4 = await inUseOf(L), land4 = await L.ED.landNext(EID);
  deny.exe = null;
  ok(use2 === true && use3 === true && use4 === false && land4 === true && L.receipt() === KSHA.k3,
    'FAILS CLOSED: this user\'s program in the place whose exe answers EACCES ⇒ in use (its argv[0] is in the place); a place that cannot be resolved ⇒ in use; this user\'s other program answering EACCES (argv[0] / name not the kernel\'s) does not hold it ⇒ with the program ended, K3 lands', { use2, use3, use4, land4 });
});

// B-f8e5 (the .386 re-cut's fast gate, load 8.4: «with the program ended, K3 lands» red — land4 false): the scan reads EVERY
// program of this user, and one that ENDS mid-scan answers its open cmdline / comm read with ESRCH (an fd opened before the
// end; measured on the box), which counted it as in use. The end is PLACED in the window (the io seam), never raced for: this
// user's other program, exe EACCES, its name read answering ESRCH ⇒ ended, not in use, K3 lands; an unknown error (EIO) still
// fails closed. The CONTROL is a copy of the module that knows only ENOENT.
if (SLEEP) await leg('⑩b an ended program never holds the place (B-f8e5)', async () => {
  const run = async (EDM) => {
    const { L, k, deny } = await procScene(EDM, { link: false });
    await ended(k);
    deny.exe = process.pid; deny.read = { pid: process.pid, code: 'ESRCH' };
    const gone = await inUseOf(L);
    deny.read = { pid: process.pid, code: 'EIO' };
    const unknown = await inUseOf(L);
    deny.read = { pid: process.pid, code: 'ESRCH' };
    const land = await L.ED.landNext(EID);
    deny.exe = null; deny.read = null;
    return { gone, unknown, land, receipt: L.receipt() };
  };
  const now = await run(undefined);
  ok(now.gone === false && now.unknown === true && now.land === true && now.receipt === KSHA.k3,
    'an ENDED program never holds the place: this user\'s program whose name read answers ESRCH (it ended while its file was open) is not in use and K3 lands; an unknown error (EIO) still counts as in use', now);
  const src = fs.readFileSync(path.join(REPO, 'src/server/engine-distribution.js'), 'utf8'), NEEDLE = "const endedCode = (e) => !!e && (e.code === 'ENOENT' || e.code === 'ESRCH');";
  const old = src.includes(NEEDLE) ? await run(mutantCopies('engine-dist-esrch', REPO).load('src/server/engine-distribution.js', editAnchor(src, NEEDLE, "const endedCode = (e) => !!e && e.code === 'ENOENT';", "src/server/engine-distribution.js"), 'enoent-only')) : null;
  ok(!!old && old.gone === true && old.land === false && old.receipt === KSHA.k2,
    'CONTROL: a copy that knows only ENOENT counts the ended program as in use and K3 does not land — the leg above is red without the change', old || 'the needle is gone');
});

console.log('— ⑪ (r2 N5) no orphaned kernel folders');
const corrupt = ({ plan }) => { const f = path.join(plan.nextDir, 'install-receipt.json'); const j = JSON.parse(fs.readFileSync(f, 'utf8')); fs.writeFileSync(f, JSON.stringify({ ...j, sha256: KSHA.k1 })); };
const lostNext = ({ R, plan }) => { const f = path.join(R, 'browser-engines.json'); const j = JSON.parse(fs.readFileSync(f, 'utf8')); delete j.engines[EID].next; fs.writeFileSync(f, JSON.stringify(j)); fs.mkdirSync(path.join(plan.root, '.unpack-linux-x64'), { recursive: true }); fs.writeFileSync(path.join(plan.root, '.unpack-linux-x64', 'chrome'), 'x'); fs.writeFileSync(plan.part, 'x'); };
async function orphanScenes(EDM) {
  const A = light(snapC, { EDM, prep: corrupt });
  const la = await A.ED.landNext(EID);
  const B = light(snapC, { EDM, prep: lostNext });
  await B.ED.bootRestore();
  return { la, aNext: !!A.rec().next, aDir: fs.existsSync(A.plan.nextDir), aLine: A.journal.some((l) => l.includes('waiting kernel is not beside its place any more — discarded')),
    bLeft: ['.next-linux-x64', '.unpack-linux-x64', 'linux-x64.part'].filter((n) => fs.existsSync(path.join(B.plan.root, n))), bLines: B.journal.filter((l) => l.includes('leftover kernel files the record does not name were removed')), bPlace: B.receipt() };
}
const o11 = await orphanScenes().catch((e) => ({ threw: String(e && e.message) }));
ok(o11.la === false && !o11.aNext && !o11.aDir && verdictOf(o11.aLine), 'a waiting kernel whose folder\'s receipt is not the recorded one ⇒ discarded: the record cleared AND .next-<tag> removed (whoever clears rec.next removes the dir)', o11);
ok(gateOf(o11.bLeft) && !o11.bLeft.length && o11.bLines.length === 1 && gateOf(o11.bLines[0].includes('.next-linux-x64')) && gateOf(o11.bLines[0].includes('.unpack-linux-x64')) && gateOf(o11.bLines[0].includes('linux-x64.part')) && o11.bPlace === KSHA.k2,
  'a .next-<tag> the record does not name (a stop between stageNext\'s rename and its save) + a cut install\'s .unpack-<tag> and .part ⇒ swept at boot, ONE journal line; the kernel in its place untouched', o11);

console.log('— ⑬ (r3 N2) a start never waits for a landing that cannot happen');
/** Starts A, B, C beside a waiting kernel while a browser runs the old one: A's hold stands throughout (its spawn not reported). */
async function startsBeside(EDM) {
  const L = light(snapC, { EDM, inUse: () => true, opts: { landWaitMs: LAND_WAIT_MS, holdWaitMs: LAND_WAIT_MS / 30 } }); // holdWaitMs: the r2 tree's own bound, short so its RED run ends
  const A = await startOf(L.ED);
  const t0 = Date.now();
  const [B, C] = await Promise.all([startOf(L.ED).then((x) => ({ ...x, ms: Date.now() - t0 })), startOf(L.ED).then((x) => ({ ...x, ms: Date.now() - t0 }))]);
  A.release(); B.release(); C.release();
  return { b: { landed: B.landed, ms: B.ms }, c: { landed: C.landed, ms: C.ms }, lines: L.journal.slice(), place: L.receipt() === KSHA.k2 ? 'K2' : L.receipt(), next: (L.rec().next || {}).sha256 === KSHA.k3 };
}
await leg('⑬ starts beside a running browser', async () => {
  const x = await startsBeside(undefined);
  ok(x.b.landed === false && x.c.landed === false && x.b.ms < LAND_WAIT_MS / 60 && x.c.ms < LAND_WAIT_MS / 60 && !x.lines.length && x.place === 'K2' && verdictOf(x.next),
    `starts B and C beside a waiting kernel while a browser runs the old one and start A holds the place ⇒ each answered at once (${x.b.ms} / ${x.c.ms} ms — the bound is ${LAND_WAIT_MS / 1000} s), no journal line, nothing lands (K2 in its place, K3 waiting)`, x);
});
const slowNext = () => { const slow = { ms: 0, at: 0 }; return { slow, io: { rename: async (a, b) => { if (slow.ms && a.endsWith('/.next-linux-x64')) { slow.at = Date.now(); await sleep(slow.ms); } return fs.promises.rename(a, b); } } }; };
/** r4 (N2): THE KEEPER over a light scene — its engines view (what GET /api/browser/engines, Change build… and New profile… read):
 *  the registry's probe fact (a stub — the plugin's word) + withKernelFact over the scene's REAL engine distribution. */
function keeperOver(L, KM = KM0, more = {}) {
  const d = `${L.R}-keeper`; fs.mkdirSync(d, { recursive: true });
  const engines = { rows: () => [{ id: EID, label: 'Fixture Browser Engine', family: 'chromium', version: '0.1.3' }], probe: async (id) => ({ ok: true, fact: { id, label: 'Fixture Browser Engine', installed: true, executable: true, version: null, protocol: 1, features: [] } }) };
  return KM.create({ dataDir: d, homeDir: d, env: () => ({ PATH: process.env.PATH, HOME: d }), serverSetting: () => undefined, liveKeys: () => new Set(), install: false, tickMs: 3600e3, log: { log() {}, warn() {}, error() {} }, hostKnown: () => false, userTodos: { add: () => 'u' }, engines, engineDistribution: L.ED, fleetFacts: () => null, ...more });
}
const viewRow = async (K) => ((await K.engineRowsView()) || []).find((e) => e.id === EID) || null;
async function landingScene(KM = KM0) {
  const { slow, io } = slowNext();
  const L = light(snapC, { io, opts: { landWaitMs: LAND_WAIT_MS } });
  const K = keeperOver(L, KM);
  slow.ms = 150;
  const A = L.ED.landNext(EID); // the fleet's run lands the waiting kernel (no bound of its own)
  await until(() => !fs.existsSync(L.plan.targetDir), 1000); // A moved K2 aside: the place is empty until its second rename
  const t0 = Date.now();
  const Bp = startOf(L.ED).then((x) => ({ ...x, ms: Date.now() - t0, since: Date.now() - slow.at }));
  const waiting = await until(() => L.ED.kernelFact(EID).landing, 1000); // the start waits now (the distribution knows it)…
  const row = await viewRow(K); // …and the SURFACE: the keeper's engines view, read in that window
  const card = row && typeof BM.engineNote === 'function' ? BM.engineNote(row, tW) : null;
  const [a, B] = await Promise.all([A, Bp]);
  B.release();
  const said = L.journal.filter((l) => l.includes(': a browser start waits for the new kernel to land (≤ 30 s)'));
  return { a, B: { landed: B.landed, ms: B.ms, since: B.since }, slowMs: slow.ms, waiting: !!waiting, during: row && row.kernel ? row.kernel.landing || null : null, card, said: said.length, place: L.receipt() === KSHA.k3 ? 'K3' : L.receipt(), after: !!L.ED.kernelFact(EID).landing };
}
await leg('⑬ a start during a landing', async () => {
  const x = await landingScene();
  ok(x.a === true && x.B.landed === false && x.B.since >= x.slowMs / 2 && x.B.ms < LAND_WAIT_MS && x.place === 'K3' && gateOf(x.waiting) && gateOf(x.during) && x.during.waitS === 30 && x.said === 1 && !x.after
    && x.card === `Fixture Browser Engine · measured ${VER.k2} · waiting for the new kernel to land (≤ 30 s)`,
    `a start during a landing in progress WAITS for it (${x.B.ms} ms) and runs what landed (K3), SAID: «… a browser start waits for the new kernel to land (≤ 30 s)» once — r4 (N2): the engine card read THROUGH THE KEEPER's engines view (GET /api/browser/engines, Change build…, New profile…) says «${x.card}» meanwhile`, x);
});
async function wholeFact(KM = KM0) {
  const L = light(snapC);
  await L.ED.ready;
  const row = await viewRow(keeperOver(L, KM));
  const fact = L.ED.kernelFact(EID), got = row && row.kernel ? row.kernel : {};
  return { missing: Object.keys(fact).filter((k) => !(k in got)), differ: Object.keys(fact).filter((k) => k in got && JSON.stringify(got[k]) !== JSON.stringify(fact[k])), keys: Object.keys(fact).length };
}
await leg('⑬ the fact carried whole', async () => {
  const x = await wholeFact();
  ok(x.keys >= 20 && !x.missing.length && !x.differ.length, `CENSUS: every field kernelFact returns (${x.keys} — r3's landing, r4's discarded among them) reaches the keeper's engines view unchanged — a field the keeper drops is RED here`, x);
});
await leg('⑬ one bound for the whole ask', async () => {
  const BOUND = 200;
  const { slow, io } = slowNext();
  const L = light(snapC, { io, opts: { landWaitMs: BOUND } });
  slow.ms = BOUND * 3;
  const A = L.ED.landNext(EID);
  await until(() => !fs.existsSync(L.plan.targetDir), 1000);
  const t0 = Date.now();
  // r4 (主开发's ruling): past its bound with the landing STILL in progress the start does not go on — it is refused by name
  const B = await startOf(L.ED).then((x) => { x.release(); return { ...x, ms: Date.now() - t0 }; }, (e) => ({ threw: e && e.code, msg: String(e && e.message), ms: Date.now() - t0, empty: !fs.existsSync(L.plan.targetDir) }));
  later.push(A); // the slowed landing ends in the background (awaited before the suite ends)
  const late = L.journal.filter((l) => l.includes('still taking its place after 0.2 s')), said = L.journal.filter((l) => l.includes('a browser start waits for the new kernel to land (≤ 0.2 s)'));
  ok(B.threw === 'engine_kernel_landing' && gateOf(B.msg.startsWith('the kernel is being replaced — try again in a moment')) && gateOf(B.empty) && B.ms >= BOUND / 2 && B.ms < 2 * BOUND && late.length === 1 && said.length === 1,
    `ONE bound for a start's whole ask (its landing's queue AND its hold — never per stage): a landing slowed past it ⇒ the start ends after ${B.ms} ms (the bound is ${BOUND} ms), said once («… still taking its place after 0.2 s») — r4: REFUSED BY NAME («${String(B.msg).slice(0, 60)}…»), never going on beside the half-landed place`, { B, lines: L.journal });
});

console.log('— ⑭ (r3 N3) only ENOENT is «gone»: a receipt that cannot be read now keeps the waiting kernel');
const ROOTUID = typeof process.getuid === 'function' && process.getuid() === 0;
async function unreadable(EDM) {
  const deny = { on: true };
  const io = ROOTUID ? { readFile: (f) => (deny.on && f.endsWith('/.next-linux-x64/install-receipt.json') ? Promise.reject(Object.assign(new Error('EIO'), { code: 'EACCES' })) : fs.promises.readFile(f)) } : null; // root reads a 000 file: the seam stands in
  const L = light(snapC, { EDM, io, prep: ({ plan }) => { if (!ROOTUID) fs.chmodSync(path.join(plan.nextDir, 'install-receipt.json'), 0o000); } });
  const l1 = await L.ED.landNext(EID), l1b = await L.ED.landNext(EID);
  const kept = { l1, l1b, next: !!L.rec().next, dir: fs.existsSync(L.plan.nextDir), said: L.journal.filter((l) => l.includes(`waiting kernel ${VER.k3} could not be read now (EACCES) — it is kept`)).length, gone: L.journal.some((l) => l.includes('not beside its place any more')) };
  deny.on = false; try { fs.chmodSync(path.join(L.plan.nextDir, 'install-receipt.json'), 0o644); } catch { /* removed */ }
  const l2 = await L.ED.landNext(EID);
  return { ...kept, l2, place: L.receipt() === KSHA.k3 ? 'K3' : L.receipt() === KSHA.k2 ? 'K2' : L.receipt() };
}
await leg('⑭ an unreadable receipt', async () => {
  const x = await unreadable(undefined);
  ok(x.l1 === false && x.l1b === false && gateOf(x.next) && gateOf(x.dir) && x.said === 1 && !x.gone && x.l2 === true && x.place === 'K3',
    'a waiting kernel whose receipt answers EACCES (standing for EIO / ESTALE / EMFILE on a PVC) is KEPT — its record and its folder — said ONCE over two starts; once it reads again it lands (no download again)', x);
});

console.log('— ⑮ (r3 N4) the cluster\'s repository holds ANOTHER plugin — its own words, never the consent ones');
const OTHER = 'vibespace.other-engine';
const OTHER_WORDS = `The cluster's repository holds another plugin («${OTHER}»), not ${EID} — ${EID} is not installed from it and there is nothing to consent to; the cluster's admin corrects fleet.json`;
async function otherScene(EDM, BMx = BM) {
  const h = hits.length;
  const L = light(snapC, { EDM, prep: noNext, row: { trusted: false, trustedBy: null }, fleet: { relayUrl: '', browserEngine: engineAt(shaB, { preinstall: true }) }, install: async () => ({ plugin: { id: OTHER }, sha: shaB }) });
  const r = await L.ED.syncFleet('change');
  const v = L.ED.fleetView(), W = fpwOf(BMx);
  return { outcome: v.outcome, got: v.got, kernel: v.kernel, fetched: hits.length - h, place: L.receipt() === KSHA.k2 ? 'K2' : L.receipt(), line: W(null, v, tW).line, fact: W(L.row, v, tW).fact, factOther: W({ ...L.row, id: OTHER }, v, tW).fact,
    boot: typeof L.ED.bootLine === 'function' ? L.ED.bootLine(r) : '(no bootLine on this tree)', said: L.journal.filter((l) => /fleet plugin/.test(l) && /another plugin|consent/.test(l)) };
}
await leg('⑮ another plugin id', async () => {
  const x = await otherScene(undefined);
  ok(x.outcome === 'other-id' && x.got === OTHER && !x.kernel && x.fetched === 0 && x.place === 'K2' && x.line === OTHER_WORDS && x.fact === OTHER_WORDS && x.factOther === OTHER_WORDS
    && x.boot === `[plugins] the fleet's engine plugin ${EID}: other-id · kernel none — the cluster's repository holds another plugin («${OTHER}»), not ${EID}; there is nothing to consent to`
    && x.said.length === 1 && gateOf(x.said[0].includes(`the cluster's repository holds another plugin («${OTHER}»), not ${EID}`)) && ![x.line, x.fact, x.boot, ...x.said].some((w) => /waiting for your consent|waits for your consent/.test(String(w))),
    `the cluster's repository holds «${OTHER}», not ${EID} ⇒ the panel, both rows, the boot line and the journal say THAT — «${OTHER_WORDS}» — never «waiting for your consent» (nothing of ${EID} to consent to); nothing fetched`, x);
});

console.log('— ⑯ (r3 N5) a tag pin the owner enabled: the line follows trust NOW');
async function tagScene(BMx = BM) {
  const L = light(snapA, { row: { trusted: false, trustedBy: null }, inst: { ref: shaC, sha: shaC }, install: async () => ({ plugin: { id: EID }, sha: shaB }) });
  await L.ED.syncFleet('change');
  const W = fpwOf(BMx), before = W(null, L.ED.fleetView(), tW).line, factBefore = W(L.row, L.ED.fleetView(), tW).fact;
  L.row.trusted = true; L.row.trustedBy = 'user'; // the owner enabled it (⚙ → Plugins → its switch → the consent dialog)
  return { outcome: L.ED.fleetView().outcome, before, factBefore, after: W(null, L.ED.fleetView(), tW).line, factAfter: W(L.row, L.ED.fleetView(), tW).fact };
}
await leg('⑯ the tag line follows trust', async () => {
  const x = await tagScene();
  ok(x.outcome === 'unpinned' && x.before === `The cluster names ${EID} at «v0.1.2» — not a full commit sha, so the cluster does not trust it; review it, then turn ${EID} on in this list · waiting for your consent — its kernel is not fetched`
    && x.factBefore === 'waiting for your consent — its kernel is not fetched; turning it on fetches it'
    && x.after === `The cluster names ${EID} at «v0.1.2» (not a full sha, so the cluster does not vouch for it); you enabled it yourself — its kernel follows your consent` && !x.factAfter,
    'a tag pin: before the owner\'s consent the line names the door («… turn <id> on in this list» — lane ui-needs-a-button pick 5: the list it is drawn in, no menu path); once the owner enabled it the line says so («you enabled it yourself — its kernel follows your consent»), the row\'s consent words gone', x);
});

console.log('— ⑰ (r4 N3) a plan that cannot be read at the landing is a TRANSIENT on the install road too');
/** The fleet's run downloads K2 (trusted by the cluster at shaB, preinstall on, K3 in its place); the landing's read of kernel.json
 *  answers EIO ONCE (a PVC's transient) ⇒ the verified K2 is KEPT beside the place, said once; the run's ONE queued re-run judges it
 *  again — it reads now ⇒ K2 lands. Nothing downloaded twice. */
async function unreadPlan(EDM) {
  const deny = { left: 1 };
  const io = { readFile: (f) => (deny.left > 0 && f.endsWith(`/plugins/${EID}/kernel.json`) ? (deny.left--, Promise.reject(Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }))) : fs.promises.readFile(f)) };
  const h = k2hits();
  const L = light(snapB, { EDM, io, prep: noNext, ...trustedAt(shaB) });
  await L.ED.syncFleet('change');
  const at = L.receipt();
  return { denied: deny.left === 0, place: at === KSHA.k2 ? 'K2' : at === KSHA.k3 ? 'K3' : at, kernel: (L.rec().kernel || {}).version || null, next: !!L.rec().next, nextDir: fs.existsSync(L.plan.nextDir), fetched: k2hits() - h,
    kept: L.journal.filter((l) => l.includes(`kernel ${VER.k2} is downloaded`) && l.includes('could not be read now (EIO)') && l.includes('KEPT beside its place, never landed')).length,
    landed: L.journal.filter((l) => l.includes(`kernel ${VER.k2} took its place`)).length, discarded: L.journal.filter((l) => /discarded/.test(l)).length };
}
await leg('⑰ an unreadable plan at the landing', async () => {
  const x = await unreadPlan(undefined);
  ok(gateOf(x.denied) && x.kept === 1 && x.discarded === 0 && x.landed === 1 && x.place === 'K2' && x.kernel === VER.k2 && !x.next && !x.nextDir && x.fetched === 1,
    'kernel.json answering EIO at the landing (a transient — only ENOENT is a fact) KEEPS the verified K2 beside the place, said ONCE («… KEPT beside its place, never landed»); the fleet\'s ONE queued re-run judges it again and lands it — downloaded once', x);
});

console.log('— ⑰ b (row B-e5ba, 主开发 r19569) the kernel\'s place gives no answer as the fleet\'s run looks at it');
/** K2 stands in its place as the cluster names it; at the next run the look at its program ends in EIO ⇒ that says nothing of the kernel, and nothing is fetched. */
async function placeSilent(EDM) {
  const L = light(snapB, { EDM, prep: noNext, ...trustedAt(shaB) }); await L.ED.syncFleet('change'); const first = L.receipt() === KSHA.k2, h = k2hits(), was = fs.promises.stat; let asked = 0, r = null;
  fs.promises.stat = async function (p, ...a) { if (String(p) === L.plan.exe) { asked++; throw Object.assign(new Error('EIO: i/o error, stat'), { code: 'EIO' }); } return was.call(this, p, ...a); };
  try { r = await L.ED.syncFleet('change'); } finally { fs.promises.stat = was; }
  return { first, asked: asked > 0, present: !!(r && r.kernel && r.kernel.present === true), fetched: k2hits() - h };
}
await leg('⑰ b the kernel\'s place gives no answer', async () => {
  const src = fs.readFileSync(path.join(REPO, 'src/server/engine-distribution.js'), 'utf8'), x = await placeSilent(undefined);
  const red = await placeSilent(mutantCopies('engine-dist-silent', REPO).load('src/server/engine-distribution.js', editAnchor(src, "present = !(e && (e.code === 'ENOENT' || e.code === 'ENOTDIR'));", 'present = false;', 'src/server/engine-distribution.js'), 'no-answer-is-none'));
  ok(gateOf(x.first) && gateOf(x.asked) && x.present && x.fetched === 0, 'the look at the kernel\'s place gives no answer: that is no reason to fetch it anew', x);
  ok(gateOf(red.first) && gateOf(red.asked) && !red.present && red.fetched === 1, 'RED CONTROL (no answer taken for «there is none»): the whole kernel is fetched once more', red);
});

console.log('— ⑱ (r4 N4) a discard leaves a trace: the record, the card, ONE For-you notice when nobody watched');
const traceOf = async (x) => { const row = await viewRow(keeperOver(x.L)); return { ...x.trace, card: row ? BM.engineNote(row, tW) : null }; };
async function discardTrace(EDM) {
  const a = await inFlight(EDM, untrust), b = await inFlight(EDM, replan, { by: 'user' });
  return { fleet: await traceOf(a), user: await traceOf(b) };
}
await leg('⑱ a discard leaves a trace', async () => {
  const x = await discardTrace(undefined), f = x.fleet, u = x.user;
  ok(gateOf(f.rec) && f.rec.why === 'untrusted' && f.rec.version === VER.k2 && gateOf(f.fact) && f.fact.why === 'untrusted' && f.todos.length === 1 && gateOf(f.todos[0].endsWith(': its new browser kernel was discarded'))
    && f.card === `Fixture Browser Engine · measured ${VER.k3} · its new kernel ${VER.k2} was discarded — its package was no longer trusted when it arrived`,
    `the cluster's download discarded (nobody watched) ⇒ the record keeps the outcome, the engine card (through the keeper) says «${f.card}», ONE For-you notice («${f.todos[0]}»)`, f);
  ok(gateOf(u.rec) && u.rec.why === 'stale' && u.rec.by === 'user' && !u.todos.length && u.card === `Fixture Browser Engine · measured ${VER.k3} · its new kernel ${VER.k2} was discarded — the cluster moved its pin while it downloaded`,
    `a person's own «Download kernel» discarded (the cluster moved its pin) ⇒ the card says why («${u.card}»); no For-you notice (they watched)`, u);
});

console.log('— ⑲ (r4 N5) the boot line says «kernel ready» only for a kernel in its place');
const SHAPES = [
  [{ ok: true, due: true, version: VER.k3 }, `kernel download due (${VER.k3})`],
  [{ ok: true, staged: true, version: VER.k3 }, `new kernel waiting beside the place (${VER.k3})`],
  [{ ok: true, id: EID, version: VER.k2, sha256: KSHA.k2, discarded: 'stale' }, 'kernel discarded (the cluster moved its pin while it downloaded)'],
  [{ ok: true, untrusted: false }, 'kernel follows your consent (you trust the package; the cluster does not)'],
  [{ ok: true, id: EID, version: VER.k2, sha256: KSHA.k2, measuredVersion: VER.k2 }, 'kernel ready'],
  [{ ok: true, present: true }, 'kernel ready'],
  [{ ok: true, untrusted: true }, 'kernel not fetched — it waits for your consent'],
];
const bootWords = (EDM) => SHAPES.map(([k]) => (typeof EDM.bootLine === 'function' ? EDM.bootLine({ plugin: EID, outcome: 'same', kernel: k }) : '(no bootLine on this tree)'));
await leg('⑲ the boot line\'s words', async () => {
  const got = bootWords(require('../src/server/engine-distribution.js'));
  const bad = SHAPES.map(([, w], i) => (got[i] === `[plugins] the fleet's engine plugin ${EID}: same · ${w}` ? null : got[i])).filter((g) => g !== null);
  ok(!bad.length && verdictOf(got.slice(0, 4).every((l) => !/kernel ready/.test(l))),
    'the boot line: due ⇒ «kernel download due», waiting ⇒ «new kernel waiting beside the place», discarded ⇒ «kernel discarded (why)», trusted by the owner only ⇒ «kernel follows your consent» — «kernel ready» ONLY for a kernel in its place', bad);
});

console.log('— ⑳ (r4, 主开发\'s ruling on r3 (b)) nothing proceeds beside a half-landed place; the aside kernel is put back by the next run');
/** The fleet's run lands K3 (snapC); its SECOND rename hangs (K2 aside, the place EMPTY), then fails, and the put-back fails too (K2
 *  stays aside). A start meanwhile (bound 0.2 s) ⇒ refused BY NAME, never beside the empty place; the next run (bootRestore, a fresh
 *  distribution over the same data with the product's own bound) puts K2 back, then lands K3. */
async function halfLanded(EDM) {
  const BOUND = 200, st = { held: false, failBack: true };
  let hang = null; const gate = new Promise((r) => { hang = r; });
  const eio = () => Object.assign(new Error('EIO: i/o error, rename'), { code: 'EIO' });
  const io = { rename: async (a, b) => {
    if (a.endsWith('/.next-linux-x64') && !st.held) { st.held = true; await gate; throw eio(); }
    if (a.endsWith('/.removing-linux-x64') && st.failBack) { st.failBack = false; throw eio(); }
    return fs.promises.rename(a, b);
  } };
  const L = light(snapC, { EDM, io, opts: { landWaitMs: BOUND } });
  const A = L.ED.landNext(EID);
  await until(() => !fs.existsSync(L.plan.targetDir), 1000); // K2 moved aside: the place is EMPTY while the second rename hangs
  const t0 = Date.now();
  const B = await startOf(L.ED).then((x) => { x.release(); return { proceeded: true, ms: Date.now() - t0, empty: !fs.existsSync(L.plan.targetDir) }; }, (e) => ({ threw: e && e.code, msg: String(e && e.message), ms: Date.now() - t0, empty: !fs.existsSync(L.plan.targetDir) }));
  hang(); const a = await A; // the hung rename fails; its put-back fails too ⇒ K2 aside, nothing in its place
  const asideLeft = fs.existsSync(L.plan.removingDir) && !fs.existsSync(L.plan.targetDir);
  // THE NEXT RUN, as a boot meets it: a fresh distribution over the data this one left, with the product's OWN bound. The 0.2 s is
  // the START's alone: handed to the next run too, its put-back stepped aside under load (主开发 r7799). It is judged by its facts.
  const N = light(snapC, { EDM, dir: L.R }); await N.ED.ready;
  const r = await N.ED.bootRestore(); // the aside kernel back first, then the waiting kernel lands
  const at = L.receipt();
  return { bound: BOUND, B, a, asideLeft, putBack: N.journal.filter((l) => l.includes('previous kernel was put back in its place')).length, place: at === KSHA.k3 ? 'K3' : at === KSHA.k2 ? 'K2' : at, aside: fs.existsSync(L.plan.removingDir), landed: r.some((x) => x.landed) };
}
await leg('⑳ a half-landed place', async () => {
  const x = await halfLanded(undefined);
  ok(x.B.threw === 'engine_kernel_landing' && gateOf(x.B.msg.startsWith('the kernel is being replaced — try again in a moment')) && gateOf(x.B.msg.includes('taking its place for more than 0.2 s')) && gateOf(x.B.empty)
    && x.a === false && gateOf(x.asideLeft) && x.putBack === 1 && gateOf(x.landed) && x.place === 'K3' && !x.aside,
    `a start whose bound passes while the landing hangs between its renames (the place EMPTY) is REFUSED BY NAME («${String(x.B.msg).slice(0, 70)}…», ${x.B.ms} ms) — never spawned beside it; the landing failed with K2 set aside; the NEXT RUN put K2 back (one line) and landed K3`, x);
});

console.log('— ㉑ (r4, the ruling\'s (4)) judgeNow\'s \'moved\' branch: a plan whose inputs keep moving never lands');
/** The package's install record is rewritten at EVERY read (its contentHash moves): the verdict reads the plan three times, the
 *  inputs moved each time ⇒ its sync half (judgeNow) answers 'moved' in the rename's own turn — on both roads nothing lands or runs. */
async function movingPlan(EDM, road) {
  let n = 0;
  const S = road === 'install' ? snapB : snapC;
  const L = light(S, { EDM, prep: road === 'install' ? noNext : null, record: () => ({ ...S.inst, contentHash: `moving-${n++}` }) });
  await L.ED.ready;
  const m0 = JSON.stringify(L.rec().measured);
  let r;
  if (road === 'install') r = await L.ED.installKernel(EID, { by: 'fleet', wait: true }).catch((e) => ({ threw: e && e.code }));
  else { const st = await startOf(L.ED).catch((e) => ({ threw: e && e.code })); if (st.release) st.release(); r = { landed: st.landed, threw: st.threw }; }
  const at = L.receipt();
  return { reads: n, r: { discarded: r && r.discarded, landed: r && r.landed, threw: r && r.threw, measuredVersion: r && r.measuredVersion }, place: at === KSHA.k3 ? 'K3' : at === KSHA.k2 ? 'K2' : at,
    measured: JSON.stringify(L.rec().measured) === m0 ? 'untouched' : (L.rec().measured || {}).version, next: L.rec().next ? L.rec().next.version : null, lines: L.journal.filter((l) => /changed as it landed|took its place|is installed \(sha256|kernel says/.test(l)) };
}
await leg('㉑ judgeNow: moved', async () => {
  const a = await movingPlan(undefined, 'install'), b = await movingPlan(undefined, 'wait');
  ok(a.r.discarded === 'moved' && a.place === 'K3' && a.measured === 'untouched' && a.lines.length === 1 && verdictOf(a.lines[0].includes(`kernel ${VER.k2} was downloaded for a plan that changed as it landed — discarded, never landed`)),
    'the install road: a plan whose inputs moved at every read ⇒ judgeNow answers \'moved\' in the rename\'s own turn — K2 never lands (judged afresh beside the place, moved again ⇒ discarded), nothing runs, one line', a);
  ok(b.r.landed === false && b.place === 'K2' && b.next === VER.k3 && b.measured === 'untouched' && b.lines.length === 1 && verdictOf(b.lines[0].includes(`waiting kernel ${VER.k3} did not take its place — its plan changed as it landed; nothing ran, it waits`)),
    'the waiting road: the same ⇒ K3 does not land, nothing runs, it keeps waiting, one line', b);
});

console.log('— ㉒ (r5 m1) a refused staging keeps what waits — the kernel already beside the place, its record, the card says both');
/** A file tree's identity (each file's path + sha256) — a waiting kernel kept «byte for byte». */
const treeOf = (dir) => { const out = []; const walk = (d, rel) => { for (const n of fs.readdirSync(d).sort()) { const f = path.join(d, n), r = rel ? `${rel}/${n}` : n; if (fs.lstatSync(f).isDirectory()) walk(f, r); else out.push(`${r}:${sha(fs.readFileSync(f))}`); } }; try { walk(dir, ''); } catch { return null; } return `${sha(Buffer.from(out.join('\n'))).slice(0, 16)}:${out.length}`; };
/** snapC (K2 in its place, a browser on it, K3 waiting): a person's «Download kernel» fetches K3 again; the trust is withdrawn
 *  `at` 'scan' (inside the landing's in-use scan — the new download can only wait beside the place) or 'aside' (as the kernel
 *  already waiting is moved aside — between the staging's two asks). → what waits now, what the card says. */
async function refusedStaging(EDM, at = 'scan') {
  const S = {}; let fired = false;
  const inUse = async () => { if (at === 'scan' && !fired) { fired = true; untrust(S.L); } return true; };
  const io = at === 'aside' ? { rename: async (a, b) => { if (!fired && a.endsWith('/.next-linux-x64') && b.endsWith('/.next-linux-x64.prev')) { fired = true; untrust(S.L); } return fs.promises.rename(a, b); } } : null;
  const L = light(snapC, { EDM, inUse, io }); S.L = L;
  await L.ED.ready;
  const t0 = treeOf(L.plan.nextDir), n0 = L.rec().next ? L.rec().next.version : null;
  const r = await L.ED.installKernel(EID, { by: 'user', wait: true }).catch((e) => ({ threw: e && e.code }));
  const row = await viewRow(keeperOver(L));
  const at0 = L.receipt();
  return { fired, r: { discarded: r && r.discarded, staged: !!(r && r.staged), threw: r && r.threw }, n0, next: L.rec().next ? L.rec().next.version : null, kept: !!t0 && treeOf(L.plan.nextDir) === t0,
    place: at0 === KSHA.k2 ? 'K2' : at0 === KSHA.k3 ? 'K3' : at0, prev: fs.existsSync(`${L.plan.nextDir}.prev`), partials: [L.plan.unpackDir, L.plan.part].filter((f) => fs.existsSync(f)).length,
    trace: L.rec().discarded ? { why: L.rec().discarded.why, by: L.rec().discarded.by, version: L.rec().discarded.version } : null, todos: L.todos.length, card: row ? BM.engineNote(row, tW) : null, row };
}
const KEPT_CARD = `Fixture Browser Engine · measured ${VER.k2} · new kernel ${VER.k3} downloaded — browsers start on the current one until no browser runs on it · a second download of it was discarded — its package was no longer trusted when it arrived`; // r6 (n4): one version, one sentence
await leg('㉒ a refused staging keeps what waits', async () => {
  const a = await refusedStaging(undefined, 'scan'), b = await refusedStaging(undefined, 'aside');
  ok(gateOf(a.fired) && a.r.discarded === 'untrusted' && a.n0 === VER.k3 && a.next === VER.k3 && gateOf(a.kept) && a.place === 'K2' && !a.prev && !a.partials && gateOf(a.trace) && a.trace.why === 'untrusted' && a.trace.by === 'user' && !a.todos && a.card === KEPT_CARD,
    `the trust withdrawn INSIDE the in-use scan (a browser on K2 — the download can only wait beside it) ⇒ the judge, asked FIRST, refuses before anything beside the place is touched: the K3 already waiting stays byte for byte with its record (r2: a lapsed trust deletes nothing), only the new download is discarded — the card says both, naming the version once (r6 n4): «${a.card}»`, a);
  ok(gateOf(b.fired) && b.r.discarded === 'untrusted' && b.next === VER.k3 && gateOf(b.kept) && b.place === 'K2' && !b.prev && !b.partials && gateOf(b.trace) && b.trace.why === 'untrusted' && b.card === KEPT_CARD,
    'the trust withdrawn AS the waiting K3 is moved aside (between the staging\'s two asks) ⇒ the last ask refuses in the rename\'s own turn and K3 comes BACK beside the place, byte for byte, its record kept; nothing left aside', b);
});

console.log('— ㉓ (r5 m2) a start is refused ONLY while the place is not whole');
/** snapC's waiting K3 lands (the fleet's run, no bound of its own); the clean-up of the previous kernel (`.removing-<tag>`, K3
 *  already whole in its place) is HELD; a start meanwhile (bound 0.1 s) ⇒ it goes on, on K3. */
async function cleanupScene(EDM) {
  const BOUND = 100, S = {}; let rmIn = false, rmGo = null; const rmGate = new Promise((r) => { rmGo = r; });
  const io = { rm: async (f, o) => { if (f.endsWith('/.removing-linux-x64') && S.L && S.L.receipt() === KSHA.k3) { rmIn = true; await rmGate; } return fs.promises.rm(f, o); } };
  const L = light(snapC, { EDM, io, opts: { landWaitMs: BOUND } }); S.L = L;
  const A = L.ED.landNext(EID);
  const inCleanup = !!(await until(() => rmIn, 2000));
  const t0 = Date.now();
  const B = await startOf(L.ED).then((x) => { const at = L.receipt(); x.release(); return { proceeded: true, at: at === KSHA.k3 ? 'K3' : at === KSHA.k2 ? 'K2' : at, ms: Date.now() - t0 }; }, (e) => ({ threw: e && e.code, msg: String(e && e.message).slice(0, 80), ms: Date.now() - t0 }));
  rmGo(); const a = await A;
  return { bound: BOUND, inCleanup, B, a, place: L.receipt() === KSHA.k3 ? 'K3' : L.receipt(), removing: fs.existsSync(L.plan.removingDir), refused: L.journal.filter((l) => l.includes('is being replaced')).length };
}
/** snapC's waiting K3 lands; its FIRST ask of the judge (inside the section, nothing moved yet — kernel.json's read) is HELD past a
 *  start's bound ⇒ the start goes on, holding K2 whole; the landing, asked in the turn that would move the place, moves nothing it
 *  holds — K3 keeps waiting. */
async function heldScene(EDM) {
  const BOUND = 100; let n = 0, inRead = false, go = null; const gate = new Promise((r) => { go = r; });
  const io = { readFile: async (f) => { if (f.endsWith(`/plugins/${EID}/kernel.json`) && ++n === 2) { inRead = true; await gate; } return fs.promises.readFile(f); } };
  const L = light(snapC, { EDM, io, opts: { landWaitMs: BOUND } });
  const A = L.ED.landNext(EID);
  const held = !!(await until(() => inRead && L.ED.kernelFact(EID), 2000));
  const B = await startOf(L.ED).then((x) => ({ proceeded: true, release: x.release, at: L.receipt() === KSHA.k2 ? 'K2' : L.receipt() }), (e) => ({ threw: e && e.code }));
  go(); const a = await A;
  const under = L.receipt() === KSHA.k2 ? 'K2' : L.receipt() === KSHA.k3 ? 'K3' : L.receipt(); // what the place holds while B still holds it
  if (B.release) B.release();
  return { held, B: { proceeded: B.proceeded, threw: B.threw, at: B.at }, a, under, next: L.rec().next ? L.rec().next.version : null, nextDir: fs.existsSync(L.plan.nextDir), aside: fs.existsSync(L.plan.removingDir) };
}
await leg('㉓ the place not whole', async () => {
  const x = await cleanupScene(undefined), y = await heldScene(undefined);
  ok(gateOf(x.inCleanup) && gateOf(x.B.proceeded) && x.B.at === 'K3' && x.B.ms >= x.bound / 2 && x.a === true && x.place === 'K3' && !x.removing && !x.refused,
    `a start whose bound (${x.bound} ms) passes while the landing DELETES the previous kernel (K3 already whole in its place) goes on — on K3 (${x.B.ms} ms), never «being replaced»; the clean-up ends after it`, x);
  ok(gateOf(y.held) && gateOf(y.B.proceeded) && y.B.at === 'K2' && y.a === false && y.under === 'K2' && y.next === VER.k3 && gateOf(y.nextDir) && !y.aside,
    'a start whose bound passes BEFORE the landing moved anything goes on, holding K2 whole; the landing — asked in the turn that would move the place — moves nothing a start holds: K2 stays under it, K3 keeps waiting (a landing never moves a held place)', y);
});

console.log('— ㉔ (r5 m3) a start never waits behind a git clone');
/** snapC, a start's ONE ask (bound LAND_WAIT_MS / 150 handed to the product — r6: 0.2 s, the control waits it whole): the cluster's install of the package (a git clone —
 *  a plan write) begins DURING the start's in-use scan and is held ⇒ the start is «not now» at once, no landing words. */
async function cloneScene(EDM) {
  const BOUND = LAND_WAIT_MS / 150, S = {}; let calls = 0, enter = null, release = null;
  const entered = new Promise((r) => { enter = r; }), gate = new Promise((r) => { release = r; });
  const inUse = async () => { calls++; if (calls === 1) { S.run = S.L.ED.syncFleet('change'); await entered; return false; } return true; };
  const L = light(snapC, { EDM, inUse, fleet: { relayUrl: '', browserEngine: engineAt(shaB) }, install: async () => { enter(); await gate; return { plugin: { id: EID }, sha: shaB }; }, opts: { landWaitMs: BOUND } }); S.L = L;
  await L.ED.ready;
  let done = false, card = null;
  const t0 = Date.now();
  const p = startOf(L.ED);
  const watch = (async () => { while (!done) { const f = L.ED.kernelFact(EID); if (f.landing) card = f.landing; await sleep(5); } })();
  const st = await p; const ms = Date.now() - t0; done = true; await watch;
  const during = L.receipt() === KSHA.k2 ? 'K2' : L.receipt();
  st.release(); release(); await S.run;
  return { bound: BOUND, scanned: calls >= 1, l: st.landed, ms, card, during, said: L.journal.filter((l) => /waits for the new kernel to land|waits no longer/.test(l)) };
}
await leg('㉔ never behind a git clone', async () => {
  const x = await cloneScene(undefined);
  ok(gateOf(x.scanned) && x.l === false && x.ms < x.bound && !x.card && x.during === 'K2' && !x.said.length,
    `the cluster's install of the package (a git clone) begins DURING a start's in-use scan ⇒ the start is «not now» at once (${x.ms} ms — its bound is ${x.bound} ms): no wait in the writer queue, no «waiting for the new kernel to land» on the card, no journal line; nothing lands under the plan write`, x);
});

console.log('— ㉕ (r5 m4) every step-aside has a leg: the measure, the boot, a download asked beside a half-landed place');
const SECOND = 'vibespace.second-engine';
// B-7e49 (主开发 r5662): THE SECOND ENGINE PUT BACK BY THE BOOT — one judge for every scene of this class. The boot takes each engine
// with its OWN ask; the second one's put-back is a real rename (and its record), waited for within that ask's bound — handed small
// here (100 ms; 30 s in the product). Past it the product SAYS «… the boot waits no longer (the put-back runs on)», steps aside for
// that engine and the put-back lands by itself. A judgment of «restored» read at once raced the machine's load (the hosted run
// 46112560133's first try, red; green on its retry). secondLanding reads the product's words and the old judgment's moment, lets a
// HELD put-back go (a placement), then waits for the landing — only while one is in flight — under a ceiling.
const SECOND_RUNS_ON = /— the boot waits no longer \(the put-back runs on\)/;
async function secondLanding(L, p2, { asked, out, release = null }) {
  const saidRunsOn = L.journal.some((l) => SECOND_RUNS_ON.test(l));
  const backNow = fs.existsSync(p2.exe) && !fs.existsSync(p2.removingDir);
  if (release) release();
  const inFlight = asked() || saidRunsOn || (Array.isArray(out) && out.some((o) => o && o.id === SECOND && o.restored));
  const second = backNow || (inFlight && !!(await until(() => fs.existsSync(p2.exe) && !fs.existsSync(p2.removingDir), 10000)));
  return { saidRunsOn, backNow, second };
}
const secondBack = (x) => Array.isArray(x.b.out) && x.secondAsked && (x.b.out.includes(`${SECOND}:restored`) || x.saidRunsOn) && x.second;
/** snapC + a SECOND engine whose previous kernel an earlier landing left aside (its place empty). The waiting K3 lands; its second
 *  rename HANGS (the place EMPTY — torn). Meanwhile (bound 0.1 s): a forced measure, the boot's restore, a download by the fleet
 *  (`only`: one of them — a control's). Each step is given LAND_WAIT_MS / 30 at most (ten bounds): a tree whose step does not
 *  step aside (an older one — its boot queues behind the landing this scene holds open) answers `{hung: true}` by name. */
async function stepsAside(EDM, only = null) {
  const asks = (k) => !only || only === k;
  const bounded = (p) => Promise.race([p, sleep(LAND_WAIT_MS / 30).then(() => ({ hung: true }))]);
  const BOUND = 100; let hang = null, held = false; const gate = new Promise((r) => { hang = r; });
  let secondAsked = false; // B-7e49 (r5662): the boot asked the second engine's put-back (its rename)
  const io = { rename: async (a, b) => { if (a.endsWith(`/${SECOND}/kernel/.removing-linux-x64`) && b.endsWith(`/${SECOND}/kernel/linux-x64`)) secondAsked = true; if (!held && a.endsWith('/.next-linux-x64') && b.endsWith('/linux-x64')) { held = true; await gate; } return fs.promises.rename(a, b); } };
  const L = light(snapC, { EDM, io, opts: { landWaitMs: BOUND }, prep: ({ R, plan }) => {
    const p2 = require('../src/engine-kernel.js').kernelPlan({ kernelPath: path.join(R, 'plugins-state', SECOND, 'kernel', 'linux-x64', 'chrome') });
    fs.mkdirSync(path.dirname(p2.removingDir), { recursive: true }); fs.cpSync(plan.targetDir, p2.removingDir, { recursive: true });
    const f = path.join(R, 'browser-engines.json'), j = JSON.parse(fs.readFileSync(f, 'utf8')); j.engines[SECOND] = { kernel: { ...j.engines[EID].kernel } }; fs.writeFileSync(f, JSON.stringify(j));
  } });
  await L.ED.ready;
  const m0 = JSON.stringify(L.rec().measured);
  const A = L.ED.landNext(EID);
  const torn = !!(await until(() => held && !fs.existsSync(L.plan.targetDir), 2000));
  const m = !asks('measure') ? null : await bounded(L.ED.measure(EID, { force: true }).then((r) => ({ ok: r && r.ok, code: r && r.code }), (e) => ({ threw: e && e.code })));
  const ran = L.journal.filter((l) => /kernel says/.test(l)).length, measured = JSON.stringify(L.rec().measured) === m0 ? 'untouched' : 'changed';
  const b = !asks('boot') ? {} : await bounded(L.ED.bootRestore().then((out) => ({ out }), (e) => ({ threw: e && e.code })));
  const p2 = require('../src/engine-kernel.js').kernelPlan({ kernelPath: path.join(L.R, 'plugins-state', SECOND, 'kernel', 'linux-x64', 'chrome') });
  const { saidRunsOn, second } = await secondLanding(L, p2, { asked: () => secondAsked, out: b.out });
  const i = !asks('install') ? null : await bounded(L.ED.installKernel(EID, { by: 'fleet' }).then(() => ({ started: true }), (e) => ({ threw: e && e.code })));
  const failure = L.rec().failure ? L.rec().failure.code : null, todos = L.todos.length, failedLine = L.journal.filter((l) => /kernel download failed/.test(l)).length;
  const stillTorn = !fs.existsSync(L.plan.targetDir);
  hang(); const a = await landingAnswer(A);   // r6337: the landing's answer, the fact
  return { torn, stillTorn, m, ran, measured, b: { threw: b.threw, hung: b.hung, out: b.out ? b.out.map((x) => x.id + (x.restored ? ':restored' : '')) : null }, second, secondAsked, saidRunsOn, i, failure, todos, failedLine, a, place: L.receipt() === KSHA.k3 ? 'K3' : L.receipt() };
}
await leg('㉕ every step-aside', async () => {
  const x = await stepsAside(undefined);
  ok(gateOf(x.torn) && gateOf(x.stillTorn) && x.m.ok === false && x.m.code === 'engine_kernel_landing' && !x.m.threw && x.ran === 0 && x.measured === 'untouched',
    'a forced MEASURE past its bound beside the half-landed place is ANSWERED (engine_kernel_landing, ok false) — never thrown, nothing run, the record untouched', x);
  ok(gateOf(x.torn) && !x.b.threw && !x.b.hung && gateOf(secondBack(x)) && !x.b.out.some((o) => o.startsWith(EID)),
    `the BOOT's restore past its bound beside it SKIPS that engine (asked again at the next run) and GOES ON — the next engine's aside kernel is put back (${JSON.stringify(x.b.out)})`, x.b);
  ok(gateOf(x.torn) && x.i.threw === 'engine_kernel_landing' && !x.failure && !x.todos && !x.failedLine && x.a === true && x.place === 'K3',
    'a DOWNLOAD asked beside it (the fleet\'s) is refused by name and records NO failure — no failure on the card, no For-you notice, no «download failed» line; the landing then ends with K3 in its place', { i: x.i, failure: x.failure, todos: x.todos, failedLine: x.failedLine, a: x.a, place: x.place });
});

console.log('— ㉖ (r6 n1) a landing asks onPlace\'s WHOLE question in the turn it moves — a hold, a running program, a hold taken meanwhile');
/** snapC's waiting K3 lands (the fleet's run). `after` (the acceptance's probe): its first ask of the judge (kernel.json's 2nd read
 *  — nothing moved yet) is HELD past a start's bound (0.1 s); the start goes on, SPAWNS from K2 and drops its hold (the keeper's
 *  dropPlaceHold when the start settles) while the browser keeps running; then the read is let go. `scan`: the start goes on, spawns
 *  and drops its hold DURING the landing's own in-use scan before its first rename — a scan that listed /proc before the spawn. */
async function droppedScene(EDM, mode = 'after') {
  const BOUND = 100, S = { used: false, scans: 0 }; let n = 0, inRead = false, go = null; const gate = new Promise((r) => { go = r; });
  const io = mode === 'after' ? { readFile: async (f) => { if (f.endsWith(`/plugins/${EID}/kernel.json`) && ++n === 2) { inRead = true; await gate; } return fs.promises.readFile(f); } } : null;
  const spawned = (x) => { S.at = S.L.receipt() === KSHA.k2 ? 'K2' : S.L.receipt(); S.used = true; x.release(); return { proceeded: true }; };
  const inUse = async () => {
    S.scans++;
    if (mode === 'scan' && S.scans === 2) { S.B = await startOf(S.L.ED).then(spawned, (e) => ({ threw: e && e.code })); return false; } // listed before the spawn
    return mode === 'after' && S.used;
  };
  const L = light(snapC, { EDM, io, inUse, opts: { landWaitMs: BOUND } }); S.L = L;
  const A = L.ED.landNext(EID);
  if (mode === 'after') { S.held = !!(await until(() => inRead, 2000)); S.B = await startOf(L.ED).then(spawned, (e) => ({ threw: e && e.code })); go(); }
  const a = await A;
  const at = L.receipt();
  return { mode, held: mode === 'after' ? S.held : S.scans >= 2, B: S.B, startAt: S.at, a, place: at === KSHA.k2 ? 'K2' : at === KSHA.k3 ? 'K3' : at, next: L.rec().next ? L.rec().next.version : null,
    nextDir: fs.existsSync(L.plan.nextDir), aside: fs.existsSync(L.plan.removingDir), landedLine: L.journal.some((l) => l.includes('took its place')) };
}
/** The install road beside a place that is busy — `start`: a browser start HOLDS K2 (nothing runs yet) · `running`: a browser runs
 *  K2 — K3 downloaded by the fleet waits beside it; its line says which. */
async function busyWords(EDM, how) {
  const L = light(snapC, { EDM, prep: noNext, inUse: () => how === 'running' });
  await L.ED.ready;
  const B = how === 'start' ? await startOf(L.ED) : null;
  const r = await L.ED.installKernel(EID, { by: 'fleet', wait: true }).catch((e) => ({ threw: e && e.code }));
  if (B) B.release();
  return { staged: !!(r && r.staged), place: L.receipt() === KSHA.k2 ? 'K2' : L.receipt(), line: L.journal.find((l) => l.includes('is downloaded (sha256')) || null };
}
await leg('㉖ the whole question before the first rename', async () => {
  const x = await droppedScene(undefined, 'after'), y = await droppedScene(undefined, 'scan');
  ok(gateOf(x.held) && gateOf(x.B) && gateOf(x.B.proceeded) && x.startAt === 'K2' && x.a === false && x.place === 'K2' && x.next === VER.k3 && gateOf(x.nextDir) && !x.aside && !x.landedLine,
    'a start past its bound before anything moved SPAWNS from K2 and drops its hold before the landing\'s last await ends (the acceptance\'s probe) ⇒ the landing, asking onPlace\'s whole question in the turn it would move, sees the running browser: held — K2 stays in its place under it, K3 keeps waiting, no «took its place» line', x);
  ok(gateOf(y.held) && gateOf(y.B) && gateOf(y.B.proceeded) && y.startAt === 'K2' && y.a === false && y.place === 'K2' && y.next === VER.k3 && gateOf(y.nextDir) && !y.aside && !y.landedLine,
    'a start that spawns and drops its hold DURING the landing\'s own in-use scan (a scan that listed /proc before the spawn) ⇒ the hold TAKEN meanwhile counts: held — K2 stays, K3 keeps waiting', y);
  const h = await busyWords(undefined, 'start'), r = await busyWords(undefined, 'running');
  ok(gateOf(h.staged) && h.place === 'K2' && gateOf(String(h.line).includes('— a browser start holds the current kernel, so the new one waits beside it')) && !String(h.line).includes('a browser runs')
    && gateOf(r.staged) && r.place === 'K2' && verdictOf(String(r.line).includes('— a browser runs the current kernel, so the new one waits beside it')),
    `(n5) the staging's line says WHICH: a start's hold «${String(h.line).replace(/^.*— /, '')}» — a running browser «${String(r.line).replace(/^.*— /, '')}»`, { h, r });
});

console.log('— ㉗ (r6 n2) an EMPTY place with its kernel aside is not whole — the landing\'s own put-back is a rename of the place');
/** snapC with K2 moved ASIDE by an earlier landing (`.removing-<tag>`, the place EMPTY, the record's `aside`) + ㉕'s SECOND engine
 *  (its kernel aside too): the waiting K3 lands — its landing puts K2 BACK first, and that rename (.removing → place) HANGS.
 *  Meanwhile (bound 0.1 s), all at once: a start, a forced measure, the boot, a download by the fleet (`only`: one of them — a
 *  control's); each step given LAND_WAIT_MS / 30 at most (`{hung: true}` by name). */
async function putBackScene(EDM, only = null, { hold = 'rename', holdSecond = false } = {}) {
  const asks = (k) => !only || only === k;
  const bounded = (p) => Promise.race([p, sleep(LAND_WAIT_MS / 30).then(() => ({ hung: true }))]);
  const BOUND = 100; let hang = null, held = false, armed = false; const gate = new Promise((r) => { hang = r; });
  let secondAsked = false, letSecond = null; const secondGate = holdSecond ? new Promise((r) => { letSecond = r; }) : null; // B-7e49 (r5662): the witness, and a placed hold of the second engine's put-back
  const statAt = hold === 'removing' ? `/${EID}/kernel/.removing-linux-x64` : `/${EID}/kernel/linux-x64`; // r7 (p2): the put-back's first stat · its second (the place)
  const io = { rename: async (a, b) => { if (a.endsWith(`/${SECOND}/kernel/.removing-linux-x64`) && b.endsWith(`/${SECOND}/kernel/linux-x64`)) { secondAsked = true; if (secondGate) await secondGate; }
      if (hold === 'rename' && !held && a.endsWith(`/${EID}/kernel/.removing-linux-x64`) && b.endsWith(`/${EID}/kernel/linux-x64`)) { held = true; await gate; } return fs.promises.rename(a, b); },
    stat: async (p) => { if (hold !== 'rename' && armed && !held && String(p).endsWith(statAt)) { held = true; await gate; } return fs.promises.stat(p); } };
  const L = light(snapC, { EDM, io, opts: { landWaitMs: BOUND }, prep: ({ R, plan }) => {
    const p2 = require('../src/engine-kernel.js').kernelPlan({ kernelPath: path.join(R, 'plugins-state', SECOND, 'kernel', 'linux-x64', 'chrome') });
    fs.mkdirSync(path.dirname(p2.removingDir), { recursive: true }); fs.cpSync(plan.targetDir, p2.removingDir, { recursive: true });
    fs.renameSync(plan.targetDir, plan.removingDir); // an earlier landing stopped between its renames: K2 aside, the place EMPTY
    const f = path.join(R, 'browser-engines.json'), j = JSON.parse(fs.readFileSync(f, 'utf8'));
    j.engines[SECOND] = { kernel: { ...j.engines[EID].kernel } }; j.engines[EID].aside = j.engines[EID].kernel; delete j.engines[EID].kernel; fs.writeFileSync(f, JSON.stringify(j));
  } });
  await L.ED.ready;
  const m0 = JSON.stringify(L.rec().measured);
  armed = true;
  const A = L.ED.landNext(EID);
  const inPutBack = !!(await until(() => held && !fs.existsSync(L.plan.targetDir), 2000));
  const t0 = Date.now(); // the four askers at once (each its own bound)
  const [s0, m, b, i] = await Promise.all([
    !asks('start') ? null : bounded(startOf(L.ED).then((x) => { const empty = !fs.existsSync(L.plan.targetDir); x.release(); return { proceeded: true, empty, ms: Date.now() - t0 }; }, (e) => ({ threw: e && e.code, msg: String(e && e.message).slice(0, 60), ms: Date.now() - t0 }))),
    !asks('measure') ? null : bounded(L.ED.measure(EID, { force: true }).then((r) => ({ ok: r && r.ok, code: r && r.code }), (e) => ({ threw: e && e.code }))),
    !asks('boot') ? {} : bounded(L.ED.bootRestore().then((out) => ({ out }), (e) => ({ threw: e && e.code }))),
    !asks('install') ? null : bounded(L.ED.installKernel(EID, { by: 'fleet' }).then(() => ({ started: true }), (e) => ({ threw: e && e.code }))),
  ]);
  const ran = L.journal.filter((l) => /kernel says/.test(l)).length, measured = JSON.stringify(L.rec().measured) === m0 ? 'untouched' : 'changed';
  const p2 = require('../src/engine-kernel.js').kernelPlan({ kernelPath: path.join(L.R, 'plugins-state', SECOND, 'kernel', 'linux-x64', 'chrome') });
  const { saidRunsOn, backNow, second } = await secondLanding(L, p2, { asked: () => secondAsked, out: b.out, release: letSecond }); // still before EID's hang ends
  const failure = L.rec().failure ? L.rec().failure.code : null, todos = L.todos.length, failedLine = L.journal.filter((l) => /kernel download failed/.test(l)).length;
  const stillEmpty = !fs.existsSync(L.plan.targetDir);
  hang(); const a = await landingAnswer(A);   // r6337: the landing's answer, the fact
  return { hold, inPutBack, stillEmpty, s: s0, m, ran, measured, b: { threw: b.threw, hung: b.hung, out: b.out ? b.out.map((x) => x.id + (x.restored ? ':restored' : '')) : null }, second, secondAsked, saidRunsOn, backNow, i, failure, todos, failedLine, a, place: L.receipt() === KSHA.k3 ? 'K3' : L.receipt() === KSHA.k2 ? 'K2' : L.receipt() };
}
await leg('㉗ the put-back is a rename of the place', async () => {
  const x = await putBackScene(undefined);
  ok(gateOf(x.inPutBack) && gateOf(x.stillEmpty) && gateOf(x.s) && x.s.threw === 'engine_kernel_landing' && gateOf(x.s.msg.startsWith('the kernel is being replaced')) && x.s.ms >= 50,
    `a START past its bound (0.1 s) while the landing puts K2 back into the EMPTY place is refused by name (${x.s && x.s.ms} ms) — never beside the empty place`, x.s);
  ok(gateOf(x.inPutBack) && gateOf(x.m) && x.m.ok === false && x.m.code === 'engine_kernel_landing' && !x.m.hung && x.ran === 0 && x.measured === 'untouched',
    'a forced MEASURE beside the put-back is ANSWERED (engine_kernel_landing) — never left waiting on the put-back, nothing run', x.m);
  ok(gateOf(x.inPutBack) && !x.b.threw && !x.b.hung && gateOf(secondBack(x)) && !x.b.out.some((o) => o.startsWith(EID)),
    `the BOOT skips that engine and GOES ON — the next engine's aside kernel is put back (${JSON.stringify(x.b.out)})`, x.b);
  ok(gateOf(x.inPutBack) && gateOf(x.i) && x.i.threw === 'engine_kernel_landing' && !x.failure && !x.todos && !x.failedLine && x.a === true && x.place === 'K3',
    'a DOWNLOAD by the fleet beside it is refused by name and records NO failure; once the put-back ends the landing lands K3', { i: x.i, failure: x.failure, todos: x.todos, a: x.a, place: x.place });
});

console.log('— ㉘ (r6 n3) the sweep never removes the ONLY copy of the kernel the record names');
/** snapC (K2 in its place, a browser on it, K3 waiting): a person's «Download kernel» fetches K3 again and VibeSpace STOPS (the io
 *  seam never answers) `at` 'aside' (right after the waiting K3 is moved aside) · 'back' (the trust withdrawn as it is moved aside —
 *  at the put-back after the refusal) · 'new' (at the rename of the new download). THE NEXT BOOT (a fresh distribution over the
 *  same data — the record as last saved): `failBack` ⇒ the put-back of the aside copy fails (EIO). → what waits, what is said. */
async function crashScene(EDM, at, { failBack = false } = {}) {
  const S = {}; let stopped = false;
  const stop = () => { stopped = true; return new Promise(() => {}); }; // the process ends here: nothing after it runs
  const io = { rename: async (a, b) => {
    if (a.endsWith('/.next-linux-x64') && b.endsWith('/.next-linux-x64.prev')) { await fs.promises.rename(a, b); if (at === 'aside') return stop(); if (at === 'back') untrust(S.L); return undefined; }
    if (at === 'back' && a.endsWith('/.next-linux-x64.prev') && b.endsWith('/.next-linux-x64')) return stop();
    if (at === 'new' && a.endsWith('/.unpack-linux-x64') && b.endsWith('/.next-linux-x64')) return stop();
    return fs.promises.rename(a, b);
  } };
  const L = light(snapC, { EDM, inUse: () => true, io }); S.L = L;
  await L.ED.ready;
  const t0 = treeOf(L.plan.nextDir), by = L.rec().next ? L.rec().next.by : null;
  L.ED.installKernel(EID, { by: 'user', wait: true }).catch(() => {}); // never settles — VibeSpace stopped
  const halted = !!(await until(() => stopped, 4000));
  const left = { next: fs.existsSync(L.plan.nextDir), prev: treeOf(`${L.plan.nextDir}.prev`) === t0 };
  const eio = () => Object.assign(new Error('EIO: i/o error, rename'), { code: 'EIO' });
  const N = light(snapC, { EDM, dir: L.R, inUse: () => true, io: failBack ? { rename: async (a, b) => { if (a.endsWith('/.next-linux-x64.prev')) throw eio(); return fs.promises.rename(a, b); } } : null });
  await N.ED.ready;
  const boot = await N.ED.bootRestore();
  const due = await N.ED.kernelDue(EID);
  const row = await viewRow(keeperOver(N));
  return { at, failBack, halted, left, by, boot: boot.map((x) => (x.swept ? `swept:${x.swept.join('+')}` : JSON.stringify(x))), next: N.rec().next ? N.rec().next.version : null, kept: !!t0 && treeOf(N.plan.nextDir) === t0,
    prev: fs.existsSync(`${N.plan.nextDir}.prev`), place: N.receipt() === KSHA.k2 ? 'K2' : N.receipt(), discarded: N.rec().discarded ? N.rec().discarded.why : null, todos: N.todos.length,
    due: { due: due.due, staged: !!due.staged, sha: due.sha256 === KSHA.k3 ? 'K3' : due.sha256 || null }, lines: N.journal.filter((l) => /waiting kernel .* (was put back|was lost)|leftover kernel files/.test(l)), card: row ? BM.engineNote(row, tW) : null };
}
await leg('㉘ the only copy is never swept', async () => {
  const waits = `new kernel ${VER.k3} downloaded — browsers start on the current one until no browser runs on it`;
  for (const at of ['aside', 'back', 'new']) {
    const x = await crashScene(undefined, at);
    ok(gateOf(x.halted) && !x.left.next && gateOf(x.left.prev) && x.next === VER.k3 && gateOf(x.kept) && !x.prev && x.place === 'K2' && gateOf(x.due.staged) && !x.discarded
      && gateOf(x.lines.some((l) => l.includes(`waiting kernel ${VER.k3} was put back beside its place`))) && verdictOf(String(x.card).endsWith(waits)),
      `VibeSpace stops at «${at}» (K3 only as .next-<tag>.prev, the record still naming it) ⇒ the next boot puts K3 BACK at .next-<tag> byte for byte — never swept as a leftover; the record, kernelDue (staged) and the card agree: it waits`, x);
  }
  const y = await crashScene(undefined, 'aside', { failBack: true });
  ok(gateOf(y.halted) && y.next === null && !y.kept && !y.prev && y.discarded === 'lost' && y.due.due === true && y.due.sha === 'K3' && y.place === 'K2' && y.todos === (y.by === 'user' ? 0 : 1)
    && gateOf(y.lines.some((l) => l.includes(`waiting kernel ${VER.k3} was lost`))) && !String(y.card).includes('browsers start on the current one') && verdictOf(String(y.card).endsWith(`its new kernel ${VER.k3} was discarded — VibeSpace stopped while setting it beside its place`)),
    `…and when that put-back FAILS the record stops naming it in the same run — rec.next cleared, the discard recorded (the card: «${String(y.card).replace(/^.* · its/, 'its')}»), kernelDue due again — never a record naming a folder that is gone`, y);
});

console.log('— ㉚ (r7 p1) «unreadable» is a third answer — nothing moves, nothing is recorded, on every road');
/** ㉘'s stop at 'aside' (K3 only as .next-<tag>.prev, the record naming it), then a fresh distribution over that data whose reads of
 *  the .prev's receipt answer EIO, every time — `road`: 'sweep' (the boot: its sweep — a browser on K2) · 'land' (a start's
 *  landNext, no browser — nothing else asked first) · 'stage' (a person's «Download kernel» of K3 again beside the running browser;
 *  the trust withdrawn as anything would be moved aside — the acceptance's variant: a refusal at the last ask). Then THE NEXT BOOT
 *  that reads it (no EIO). */
async function unreadAside(EDM, road) {
  let stopped = false;
  const stop = () => { stopped = true; return new Promise(() => {}); };
  const L = light(snapC, { EDM, inUse: () => true, io: { rename: async (a, b) => { if (a.endsWith('/.next-linux-x64') && b.endsWith('/.next-linux-x64.prev')) { await fs.promises.rename(a, b); return stop(); } return fs.promises.rename(a, b); } } });
  await L.ED.ready;
  const prev = `${L.plan.nextDir}.prev`, t0 = treeOf(L.plan.nextDir);
  L.ED.installKernel(EID, { by: 'user', wait: true }).catch(() => {}); // never settles — VibeSpace stopped
  const halted = !!(await until(() => stopped, 4000));
  let eios = 0, N = null;
  const eio = (what) => { eios++; return Object.assign(new Error(`EIO: i/o error, ${what}`), { code: 'EIO' }); };
  const io = { readFile: async (f, ...r) => { if (String(f).includes('/.next-linux-x64.prev/')) throw eio('read'); return fs.promises.readFile(f, ...r); },
    rename: async (a, b) => { if (road.startsWith('stage') && a.endsWith('/.next-linux-x64') && b.endsWith('/.next-linux-x64.prev')) untrust(N); return fs.promises.rename(a, b); } };
  N = light(snapC, { EDM, dir: L.R, inUse: () => road !== 'land', io });
  await N.ED.ready;
  const r = road === 'sweep' ? await N.ED.bootRestore() : road === 'land' ? await N.ED.landNext(EID) : await N.ED.installKernel(EID, { by: road === 'stage-fleet' ? 'fleet' : 'user', wait: true }).catch((e) => ({ threw: e && e.code }));
  const rec = N.rec(), due = await N.ED.kernelDue(EID);
  const out = { road, halted, eios, r: road === 'sweep' ? r.map((x) => (x.swept ? `swept:${x.swept.join('+')}` : JSON.stringify(x))) : r && typeof r === 'object' ? { staged: r.staged, kept: r.kept, threw: r.threw, discarded: r.discarded } : r,
    prev: treeOf(prev) === t0 ? 'byte for byte' : fs.existsSync(prev) ? 'changed' : 'gone', nextDir: fs.existsSync(N.plan.nextDir), unpack: fs.existsSync(N.plan.unpackDir),
    next: rec.next ? `${rec.next.version}${rec.next.sha256 === KSHA.k3 ? ':K3' : ''}` : null, discarded: rec.discarded ? rec.discarded.why : null, failure: rec.failure ? rec.failure.code : null, todos: N.todos.length,
    due: { due: due.due, staged: !!due.staged, untrusted: !!due.untrusted }, place: N.receipt() === KSHA.k2 ? 'K2' : N.receipt(),
    said: N.journal.filter((l) => l.includes(`waiting kernel ${VER.k3} could not be read beside its place now (EIO)`)).length,
    acted: N.journal.filter((l) => /was lost|not beside its place any more|leftover kernel files .*\.next-linux-x64\.prev|is downloaded \(sha256/.test(l)) };
  const row = await viewRow(keeperOver(N)); // r8 (s3): what the person reads meanwhile
  out.card = row ? BM.engineNote(row, tW) : null; out.unread = (N.ED.kernelFact(EID).next || {}).unread || null;
  if (road === 'sweep') { const fb = await N.ED.bootFleet().catch((e) => ({ threw: e && e.code })); out.fleet = { run: fb && (fb.threw || fb.outcome), view: N.ED.fleetView().kernel || null, line: BM.fleetPluginWords({ id: EID }, N.ED.fleetView(), tW).line, said: N.journal.filter((l) => l.includes('could not be read beside its place now')).length }; } // r8 (s3): the cluster's run, the Plugins line
  if (road === 'stage') { // r8 (s3): the person's download set in the free slot — then the next sweep, the .prev still unreadable
    out.nextSha = N.receipt(N.plan.nextDir) === KSHA.k3 ? 'K3' : N.receipt(N.plan.nextDir); out.by = rec.next ? rec.next.by : null;
    const sw = await N.ED.bootRestore();
    out.after = { swept: sw.filter((x) => x.swept).map((x) => x.swept.join('+')), prev: fs.existsSync(prev), nextSha: N.receipt(N.plan.nextDir) === KSHA.k3 ? 'K3' : null, next: N.rec().next ? N.rec().next.version : null,
      lines: N.journal.filter((l) => /leftover kernel files|stays beside its place until the next sweep/.test(l)) };
  }
  if (road.startsWith('stage')) return out; // (the cluster's: its trust withdrawn — the next boot's put-back is ㉘'s)
  const M = light(snapC, { EDM, dir: L.R, inUse: () => true });
  await M.ED.ready; await M.ED.bootRestore();
  out.healed = treeOf(M.plan.nextDir) === t0 && !fs.existsSync(prev) && M.rec().next && M.rec().next.sha256 === KSHA.k3;
  return out;
}
let U = null; // ㉚'s four scenes — ㉞ reads them too
await leg('㉚ unreadable is a third answer', async () => {
  U = await Promise.all(['sweep', 'land', 'stage-fleet', 'stage'].map((road) => unreadAside(undefined, road)));
  const [a, b, c] = U;
  const still = (x) => x.halted && x.eios >= 1 && x.prev === 'byte for byte' && x.next === `${VER.k3}:K3` && !x.discarded && !x.failure && !x.todos && x.place === 'K2' && x.said === 1 && !x.acted.length;
  ok(gateOf(still(a)) && gateOf(a.due.staged) && !a.r.some((o) => o.includes('.next-linux-x64.prev')) && verdictOf(a.healed),
    `the BOOT's sweep beside a .next-<tag>.prev whose receipt answers EIO keeps it byte for byte (swept only ${JSON.stringify(a.r)}) — rec.next untouched, kernelDue staged, ONE line; the next boot that reads it puts K3 back`, a);
  ok(gateOf(still(b)) && b.r === false && gateOf(b.due.staged) && verdictOf(b.healed),
    'a START\'s landNext (no browser runs) meeting it lands nothing and drops nothing — rec.next untouched (never «not beside its place any more»), kernelDue staged, ONE line; the start goes on with K2; the next boot puts K3 back', b);
  ok(gateOf(still(c)) && gateOf(c.due.staged) && gateOf(c.r) && c.r.staged === false && c.r.kept === 'EIO' && !c.r.discarded && gateOf(c.unpack) && !c.nextDir,
    'the CLUSTER\'s DOWNLOAD of K3 again beside the running browser stages nothing over it — the .prev never removed, the new download left where it is (.unpack-<tag>), nothing moved aside, nothing discarded or recorded, ONE line (r8: a person\'s download is ㉞\'s)', c);
});

console.log('— ㉛ (r7 p2) the not-whole window opens when the put-back is ASKED — a stat that hangs is a rename that hangs');
await leg('㉛ the put-back\'s stats are inside the window', async () => {
  const xs = await Promise.all(['removing', 'place'].map((hold) => putBackScene(undefined, null, { hold })));
  for (const x of xs) {
    ok(gateOf(x.inPutBack) && gateOf(x.stillEmpty) && gateOf(x.s) && x.s.threw === 'engine_kernel_landing' && gateOf(x.s.msg.startsWith('the kernel is being replaced'))
      && gateOf(x.m) && x.m.ok === false && x.m.code === 'engine_kernel_landing' && x.ran === 0 && x.measured === 'untouched'
      && !x.b.threw && !x.b.hung && gateOf(secondBack(x)) && !x.b.out.some((o) => o.startsWith(EID))
      && gateOf(x.i) && x.i.threw === 'engine_kernel_landing' && !x.failure && !x.todos && !x.failedLine && x.a === true && x.place === 'K3',
      `the landing's put-back HANGS at its ${x.hold === 'removing' ? 'first stat (.removing-<tag>)' : 'second stat (the EMPTY place)'} ⇒ a start past its bound is refused by name (${x.s && x.s.ms} ms), the measure answers engine_kernel_landing (nothing run), the boot skips the id and puts the second engine back (${JSON.stringify(x.b.out)}${x.saidRunsOn ? ' — past its own bound: said «the put-back runs on», and it landed' : ''}), the fleet's download is refused with no failure recorded; once it answers K3 lands`, x);
  }
});

await leg('㉛b the second engine\'s put-back held past the boot\'s bound', async () => { // B-7e49 (主开发 r5662): the hosted run 46112560133's first-try red, PLACED
  const x = await putBackScene(undefined, null, { hold: 'removing', holdSecond: true });
  const oldJudge = Array.isArray(x.b.out) && x.b.out.includes(`${SECOND}:restored`) && x.backNow; // the judgment before this commit, at its moment
  ok(gateOf(x.inPutBack) && gateOf(secondBack(x)) && !x.b.out.includes(`${SECOND}:restored`) && gateOf(x.saidRunsOn) && !x.b.out.some((o) => o.startsWith(EID)) && x.a === true && x.place === 'K3',
    'the second engine\'s put-back HELD past the boot\'s bound (a placed hold, let go once the boot answered — never load): the boot says by name «the put-back runs on», records nothing for it, and it lands by itself; K3 lands', x);
  ok(!oldJudge, 'RED AT WILL: on this placed scene the judgment before this commit (a «restored» entry, read at once) reads RED — the first-try red of the hosted run 46112560133, placed; the one judge above reads green', { oldJudge, out: x.b.out, backNow: x.backNow });
});

console.log('— ㉜ (r8 s1) the put-back gives three answers too — a landing that cannot read the place moves nothing and deletes nothing');
/** snapC with K2 moved ASIDE by an earlier landing (.removing-<tag>, the place EMPTY, the record's `aside`), K3 waiting, no browser:
 *  a start's landNext — its landing puts K2 back first and that put-back's stat of the EMPTY place answers EIO (`eios` starts, one
 *  EIO each); `how` 'eio' · 'untrust' (the trust withdrawn in that stat — the acceptance's scene) · 'stale' (the plan moved to K2 in
 *  that stat). Then THE NEXT READABLE RUN (a forced measure). */
async function unreadPlace(EDM, how, { eios = 1 } = {}) {
  let left = 0, N = null;
  const io = { stat: async (p) => { if (left > 0 && String(p).endsWith(`/${EID}/kernel/linux-x64`)) { left--; if (how === 'untrust') untrust(N); if (how === 'stale') replanTo('k2')(N); throw Object.assign(new Error('EIO: i/o error, stat'), { code: 'EIO' }); } return fs.promises.stat(p); } };
  N = light(snapC, { EDM, io, prep: ({ R, plan }) => {
    fs.renameSync(plan.targetDir, plan.removingDir); // an earlier landing stopped between its renames: K2 aside, the place EMPTY
    const f = path.join(R, 'browser-engines.json'), j = JSON.parse(fs.readFileSync(f, 'utf8'));
    j.engines[EID].aside = j.engines[EID].kernel; delete j.engines[EID].kernel; fs.writeFileSync(f, JSON.stringify(j));
  } });
  await N.ED.ready;
  const t0 = treeOf(N.plan.removingDir);
  left = eios;
  const r = [];
  for (let i = 0; i < eios; i++) r.push(await N.ED.landNext(EID).catch((e) => ({ threw: e && e.code })));
  const rec = N.rec(), at = (sha) => (sha === KSHA.k3 ? 'K3' : sha === KSHA.k2 ? 'K2' : sha || null);
  const out = { how, eios, r, stats: eios - left, aside: treeOf(N.plan.removingDir) === t0 ? 'byte for byte' : fs.existsSync(N.plan.removingDir) ? 'changed' : 'gone', place: at(N.receipt()),
    rec: { kernel: rec.kernel ? at(rec.kernel.sha256) : null, aside: rec.aside ? at(rec.aside.sha256) : null, next: rec.next ? rec.next.version : null },
    said: N.journal.filter((l) => l.includes('kernel place could not be read (EIO)')).length, acted: N.journal.filter((l) => /took its place|did not take its place|discarded|was put back/.test(l)) };
  const m = await N.ED.measure(EID, { force: true });
  const rec2 = N.rec();
  out.then = { m: m && (m.ok ? 'ok' : m.code), place: at(N.receipt()), kernel: rec2.kernel ? at(rec2.kernel.sha256) : null, aside: !!rec2.aside, removing: fs.existsSync(N.plan.removingDir), back: N.journal.some((l) => l.includes('previous kernel was put back in its place')) };
  return out;
}
// ── ㉜b (r6337) A LANDING'S TAIL IS PAST ITS PLACE BEING WHOLE: its answer is the fact. The kit's box-zone red at 2.369.426's fourth
//    candidate read "a":{"hung":true} while the place already held K3: the scenes judged the landing's answer within their 1 s askers'
//    bound. PLACED AT WILL: the landing's delete of the previous kernel (the tail, after the place is whole) is HELD in the scene's own
//    window. The old judgment (the answer within 1 s) reads hung while K3 stands; the cure's (landingAnswer, the product's own landing
//    bound) reads the landing's answer once the delete is let go. The scene STARTS as soon as its fixture exists (snapC, above ⑨) and
//    runs beside the legs ⑨–㉜, its own distribution folder, so its old judgment's 1 s overlaps them and the fast row does not grow by
//    it; it is judged after ㉜.
async function landingTailScene() {
  let tailAsked = false, letTail = null; const tailGate = new Promise((r) => { letTail = r; });
  const io = { rm: async (f, o) => { if (String(f).endsWith(`/${EID}/kernel/.removing-linux-x64`)) { tailAsked = true; await tailGate; } return fs.promises.rm(f, o); } };
  const L = light(snapC, { io });   // K2 in its place, K3 waiting: the landing moves K2 aside, puts K3 in, then deletes K2 (the tail)
  await L.ED.ready;
  const A = L.ED.landNext(EID);
  const asked = !!(await until(() => tailAsked, 6000));
  const at = () => (L.receipt() === KSHA.k3 ? 'K3' : L.receipt() === KSHA.k2 ? 'K2' : String(L.receipt()));
  const old = await Promise.race([A, sleep(LAND_WAIT_MS / 30).then(() => ({ hung: true }))]), placeAtOld = at();   // the old judgment: the answer within the askers' 1 s
  letTail();
  const a = await landingAnswer(A);
  return { asked, old, placeAtOld, a, place: at() };
}
await leg('㉜ the put-back\'s three answers on the landing road', async () => {
  const xs = await Promise.all([['eio', 2], ['untrust', 1], ['stale', 1]].map(([how, eios]) => unreadPlace(undefined, how, { eios })));
  for (const x of xs) {
    ok(x.stats === x.eios && gateOf(x.r.every((v) => v === false)) && x.aside === 'byte for byte' && x.place === null && x.rec.kernel === null && x.rec.aside === 'K2' && x.rec.next === VER.k3 && x.said === 1 && !x.acted.length
      && x.then.place === 'K2' && x.then.kernel === 'K2' && !x.then.aside && !x.then.removing && verdictOf(x.then.back),
      `the landing's put-back cannot read the EMPTY place (EIO${x.eios > 1 ? ` at ${x.eios} starts` : ''}${x.how === 'untrust' ? ', the trust withdrawn in that stat' : x.how === 'stale' ? ', the plan moved to K2 in that stat' : ''}) ⇒ NOTHING lands, moves or is deleted — .removing-<tag> byte for byte, rec.aside K2, rec.next ${VER.k3}, ONE line; the next readable run (a measure) puts K2 back`, x);
  }
});
console.log('— ㉜b (r6337) a landing\'s tail is past its place being whole — its answer is the fact');
await leg('㉜b the landing\'s answer is waited for as the fact', async () => {
  const x = await tail32b;
  ok(gateOf(x.asked) && !!x.old && x.old.hung === true && x.placeAtOld === 'K3', 'RED AT WILL (r6337): the landing\'s delete of the previous kernel HELD after its place is whole ⇒ the old judgment (its answer within the scenes\' 1 s) reads {hung:true} while K3 already stands in its place, the kit\'s box-zone signature', { asked: x.asked, old: x.old, placeAtOld: x.placeAtOld });
  ok(x.a === true && x.place === 'K3', 'the cure: the landing\'s ANSWER waited for as the fact under the product\'s own landing bound, true once the delete is let go, K3 in its place', { a: x.a, place: x.place });
});

console.log('— ㉝ (r8 s2) the sweep keeps a name only while it cannot tell');
/** snapC (K2 in its place, a browser on it, K3 named and WHOLE at .next-<tag>) + a copy of K2 left as .next-<tag>.prev (a staging
 *  whose last rm failed — «the next sweep removes it»); `eio`: .next-<tag>'s receipt answers EIO on every read. Then the boot. */
async function dupAside(EDM, { eio = false } = {}) {
  const io = eio ? { readFile: async (f, ...r) => { if (String(f).includes('/.next-linux-x64/')) throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); return fs.promises.readFile(f, ...r); } } : null;
  const N = light(snapC, { EDM, inUse: () => true, io, prep: ({ plan }) => fs.cpSync(plan.targetDir, `${plan.nextDir}.prev`, { recursive: true }) });
  await N.ED.ready;
  const prev = `${N.plan.nextDir}.prev`, t0 = treeOf(N.plan.nextDir), p0 = treeOf(prev);
  const r = await N.ED.bootRestore();
  return { eio, swept: r.filter((x) => x.swept).map((x) => x.swept.join('+')), prev: treeOf(prev) === p0 ? 'kept' : fs.existsSync(prev) ? 'changed' : 'gone', next: treeOf(N.plan.nextDir) === t0 ? 'whole' : 'changed',
    rec: N.rec().next ? N.rec().next.version : null, place: N.receipt() === KSHA.k2 ? 'K2' : N.receipt(), lines: N.journal.filter((l) => /leftover kernel files|could not be read beside its place now/.test(l)) };
}
await leg('㉝ the sweep\'s keep-list is healAside\'s answer', async () => {
  const [a, b] = await Promise.all([dupAside(undefined), dupAside(undefined, { eio: true })]);
  ok(a.swept.length === 1 && a.swept[0] === '.next-linux-x64.prev' && a.prev === 'gone' && a.next === 'whole' && a.rec === VER.k3 && a.place === 'K2' && a.lines.length === 1 && verdictOf(a.lines[0].includes('leftover kernel files the record does not name were removed (.next-linux-x64.prev)')),
    'a copy left as .next-<tag>.prev beside the named K3 WHOLE at .next-<tag> (its receipt read) is a duplicate ⇒ the boot\'s sweep removes it, ONE line — K3 and the record untouched', a);
  ok(!b.swept.length && b.prev === 'kept' && b.next === 'whole' && b.rec === VER.k3 && b.lines.length === 1 && verdictOf(b.lines[0].includes(`waiting kernel ${VER.k3} could not be read beside its place now (EIO)`)),
    '…the same with .next-<tag>\'s receipt answering EIO ⇒ healAside cannot tell — BOTH names kept, ONE line', b);
});

console.log('— ㉞ (r8 s3) an unknown is said where the person looks — the card, the Plugins line, the person\'s download');
await leg('㉞ the card says it; the person\'s download fetches it again', async () => {
  const [a, b, c, d] = U;
  const unreadWords = `the waiting kernel ${VER.k3} could not be read (EIO) — it is kept beside its place and asked again at the next start`;
  ok(verdictOf([a, b, c].every((x) => x.unread === 'EIO' && String(x.card).endsWith(` · ${unreadWords}`) && !String(x.card).includes('browsers start on the current one'))),
    `under ㉚'s unknown (the boot's sweep · a start · the cluster's download) the engine card read through the keeper says «${unreadWords}» — never the plain waiting words while nobody can tell the copy is whole`, [a, b, c].map((x) => ({ road: x.road, unread: x.unread, card: x.card })));
  const fl = a.fleet || {};
  ok(fl.run === 'same' && gateOf(fl.view) && fl.view.state === 'staged' && fl.view.unread === 'EIO' && fl.said === 1 && fl.line === `The cluster's plugin ${EID}: its waiting kernel ${VER.k3} could not be read (EIO) — it is kept beside its place and asked again at the next start`,
    'the cluster\'s run over the same unknown (its own sweep asks again — still ONE line): the Plugins panel\'s fleet line (fleetView → fleetPluginWords) says the same of the cluster\'s waiting kernel', fl);
  ok(gateOf(d.halted) && d.said === 1 && gateOf(d.r) && d.r.staged === true && !d.r.kept && d.prev === 'byte for byte' && gateOf(d.nextDir) && d.nextSha === 'K3' && !d.unpack && d.next === `${VER.k3}:K3` && d.by === 'user'
    && !d.discarded && !d.failure && gateOf(d.due.staged) && !d.unread && gateOf(String(d.card).endsWith(`new kernel ${VER.k3} downloaded — browsers start on the current one until no browser runs on it`))
    && d.after.swept.length === 1 && d.after.swept[0] === '.next-linux-x64.prev' && !d.after.prev && d.after.nextSha === 'K3' && d.after.next === VER.k3 && d.after.lines.length === 2,
    'a PERSON\'s «Download kernel» under that unknown is set in the free slot — the unread .prev untouched (byte for byte), rec.next the new K3, the card says it waits again; the next sweep, the .prev STILL unreadable, removes it as a duplicate of K3 whole at .next-<tag>', d);
});

console.log('— ㉟ (row B-4112) a waiting kernel\'s words name what runs on the current one, counted by what each browser was STARTED on');
/** snapC (K2 in its place, a browser on it, K3 waiting) through the keeper's engines view, over browser records planted in its registry:
 *  «Work» and «Bank» STARTED on the engine, «News» on Chrome, beside three that never count (a stopped one, a held one, a paired
 *  machine's). Then, while all of them run, Bank's profile chooses Chrome, then News's chooses the engine; then a conversation's own
 *  browser and a fourth join; then none runs and ONE start lands K3. `KM` / `M` = a control's keeper / words. */
async function holdersScene(KM = KM0, M = BM) {
  let running = true;
  const L = light(snapC, { inUse: () => running });
  await L.ED.ready;
  const K = keeperOver(L, KM, { env: () => ({ PATH: '/usr/bin:/bin', HOME: `${L.R}-keeper` }) });   // no browser CLI on its path: its registry's read asks none for its version
  K.profile('bp-00000000');   // the registry read (an empty one) before anything is planted in it
  const reg = K._reg(), ON = { kind: 'plugin', id: EID }, CHROME = { kind: 'default' };
  let at = 0;
  const plant = (id, label, started, { prof = {}, rec = {} } = {}) => { reg.profiles.push({ id, label, provider: 'chromium', owner: { kind: 'instance', id: null }, browser: started, ...prof }); reg.browsers[id] = { profileId: id, state: 'ready', startedAt: ++at, browserChoice: started, ...rec }; };
  const choose = (id, browser) => { reg.profiles.find((p) => p.id === id).browser = browser; };
  const read = async (opts = { named: true }) => { const row = ((await K.engineRowsView(opts)) || []).find((e) => e.id === EID) || {}; return { holders: 'kernelHolders' in row ? row.kernelHolders : 'no field', words: String(M.engineNote(row, tW)).replace(/^.* · (?=new kernel )/, '') }; };
  const out = { none: await read() };
  plant('bp-0000aa01', 'Work', ON); plant('bp-0000aa02', 'Bank', ON); plant('bp-0000aa03', 'News', CHROME);
  plant('bp-0000aa04', 'Stopped', ON, { rec: { state: 'stopped' } }); plant('bp-0000aa05', 'Held', ON, { rec: { held: { whose: 'another' } } }); plant('bp-0000aa06', 'Elsewhere', ON, { rec: { hostId: 'dev-1' } });
  out.two = await read(); out.unnamed = await read({});
  choose('bp-0000aa02', CHROME); out.left = await read();
  choose('bp-0000aa03', ON); out.joined = await read();
  plant('bp-0000aa07', '(ephemeral) Second chat', ON, { prof: { ephemeral: true, owner: { kind: 'conversation', id: 'bk-0000aa07' } } }); out.three = await read();
  plant('bp-0000aa08', 'Mail', ON); out.four = await read();
  for (const id of Object.keys(reg.browsers)) delete reg.browsers[id];
  running = false;
  const st = await startOf(L.ED); st.release();
  plant('bp-0000aa09', 'Later', ON); out.landed = { did: st.landed, place: L.receipt() === KSHA.k3 ? 'K3' : L.receipt(), ...(await read()) };
  reg.profiles.length = 0; delete reg.browsers['bp-0000aa09'];
  K.shutdown?.();
  return out;
}
const STILL = 'browsers start on the current one until no browser runs on it', UNREAD2 = { version: '9.9', unread: 'EIO' };
await leg('㉟ what holds the current kernel', async () => {
  const x = await holdersScene(), J = JSON.stringify, W = (mid) => `new kernel ${VER.k3} downloaded — ${mid}${STILL}`;
  ok(x.none.holders === null && x.none.words === W(''), `no browser of the keeper's on the engine while the place is still in use ⇒ no count at all, never «0 browsers»: «${x.none.words}»`, x.none);
  ok(J(x.two.holders) === J({ n: 2, names: ['Work', 'Bank'] }) && x.two.words === W('2 browser(s) still on the current one (Work, Bank); '),
    `two browsers started on the engine, one on Chrome (and a stopped, a held and a paired machine's one, none counted) ⇒ «${x.two.words}»`, x.two);
  ok(J(x.unnamed.holders) === J({ n: 2, names: [] }) && x.unnamed.words === W(''), 'a read that is not the person\'s (engineRowsView without `named`) gets the count and NO name', x.unnamed);
  ok(J(x.left.holders) === J(x.two.holders) && J(x.joined.holders) === J(x.two.holders),
    'Bank\'s profile chooses Chrome and News\'s the engine WHILE THEY RUN ⇒ the same two: the count follows what each browser was started on, not what its profile chooses now', { left: x.left.holders, joined: x.joined.holders });
  ok(J(x.three.holders) === J({ n: 3, names: ['Work', 'Bank', '(ephemeral) Second chat'] }) && x.three.words === W('3 browser(s) still on the current one (Work, Bank, Temporary browser · Second chat); ')
    && J(x.four.holders) === J({ n: 4, names: x.three.holders.names }) && x.four.words === W('4 browser(s) still on the current one (Work, Bank, Temporary browser · Second chat and 1 more); '),
    `a conversation's own browser is named in the page's words; of four, three names and the rest counted: «${x.four.words}»`, { three: x.three, four: x.four });
  ok(x.landed.did === true && x.landed.place === 'K3' && x.landed.holders === 'no field' && !x.landed.words.includes('new kernel'), 'none runs any more, then ONE start ⇒ K3 takes the place and the row speaks of no waiting kernel, a browser running on it or not', x.landed);
  const u = BM.nextKernelWords(UNREAD2, tW, { holders: { n: 2, names: ['Work', 'Bank'] } });
  ok(u === BM.nextKernelWords(UNREAD2, tW) && !u.includes(STILL) && u.includes('could not be read (EIO)'), `a waiting kernel that cannot be read keeps its own words, whoever holds the place: «${u}»`);
});
/** The three GETs that carry the engine rows, each asked by the person (no bearer), an agent (vsst_), a job (jbt_) and an automation
 *  key (vsak_) — over a keeper that records how it was asked. */
await leg('㉟ the names are the person\'s', async () => {
  const express = require('express'), RB = require('../src/routes/browser.js'), asked = [];
  const note = (door) => async (...a) => { asked.push(`${door}:${(a.at(-1) || {}).named === true}`); return door === 'engines' ? [] : {}; };
  RB.setup({ keeper: { engineRowsView: note('engines'), machineBuilds: note('builds'), buildsView: note('profile'), defaultEngineNow: () => ({ value: 'default' }) } });
  const app = express(); app.use(express.json()); app.use(RB.router);
  const srv = await new Promise((res) => { const sv = app.listen(0, '127.0.0.1', () => res(sv)); });
  const got = {};
  for (const [who, tok] of [['person', null], ['agent', ['vss', 't_x']], ['job', ['jb', 't_x']], ['key', ['vsa', 'k_x']]]) {
    asked.length = 0; const st = [];
    for (const p of ['engines', 'builds', 'profiles/bp-0000aa01/builds']) st.push((await fetch(`http://127.0.0.1:${srv.address().port}/api/browser/${p}`, tok ? { headers: { authorization: `Bearer ${tok.join('')}` } } : {})).status);
    got[who] = `${st.join()} ${asked.join()}`;
  }
  await new Promise((res) => srv.close(res));
  const other = '403,200,200 builds:false,profile:false';
  ok(got.person === '200,200,200 engines:true,builds:true,profile:true' && got.agent === other && got.job === other && got.key === other,
    'the engines table, New profile…\'s and Change build…\'s answers name the browsers to the PERSON alone; an agent\'s, a job\'s or a key\'s read of the two builds answers is asked without names (the engines table refuses all three)', got);
});

console.log('— ㉙ (r6 n5) the refusal in the person\'s language — Browse yourself and the build doors');
await leg('㉙ the refusal\'s words', async () => {
  const HB = require('../src/browser-human.js');
  const dict = { en: null, zh: (await import('../src/lib/i18n-zh.js')).default, ja: (await import('../src/lib/i18n-ja.js')).default };
  const tOf = (d) => (s, p) => tW(d && Object.prototype.hasOwnProperty.call(d, s) ? d[s] : s, p);
  const want = { en: 'The browser kernel is being replaced — try again in a moment.', zh: '浏览器内核正在替换——请稍后再试。', ja: 'ブラウザのカーネルを置き換え中です。しばらくしてからもう一度お試しください。' };
  const got = Object.fromEntries(Object.keys(want).map((l) => [l, { human: HB.humanRefusalText('engine_kernel_landing', {}, tOf(dict[l])), build: BM.buildRefusalWords({ code: 'engine_kernel_landing' }, tOf(dict[l])) }]));
  ok(verdictOf(Object.keys(want).every((l) => got[l].human === want[l] && got[l].build === want[l])),
    'engine_kernel_landing worded on the client by code — humanRefusalText (Browse yourself) and buildRefusalWords (Change build…, New profile…) — in en / zh / ja', got);
});

await leg('㊱ the kernel a new version brings', async () => { // row B-44c1: the Update dialog of a plugin — kernel.json of a package that is NOT installed, read as text
  const at = async (k, o = {}) => { const L = light(snapC, { EDM: require('../src/server/engine-distribution.js'), ...o }); await L.ED.ready; const was = treeOf(L.R), r = await L.ED.kernelOf(EID, typeof k === 'string' ? kernelJson(k) : k); return { r, still: treeOf(L.R) === was, lines: L.journal.length }; };
  const bytes = kernelJson('k3').platforms['linux-x64'].bytes, want = { same: false, version: VER.k3, bytes, free: 1e12, enough: true, first: false, inUse: false };
  const other = await at('k3', { prep: noNext }), used = await at('k3', { prep: noNext, inUse: () => true }), own = await at('k2'), waits = await at('k3'), bad = await at({ schemaVersion: 9 }), full = await at('k3', { prep: noNext, opts: { freeOf: async (d) => ({ free: bytes * 3 - 1, path: d }) } });
  const none = await at('k3', { prep: ({ R, plan }) => { noNext({ R, plan }); const f = path.join(R, 'browser-engines.json'), j = JSON.parse(fs.readFileSync(f, 'utf8')); delete j.engines[EID].kernel; fs.writeFileSync(f, JSON.stringify(j)); fs.rmSync(plan.targetDir, { recursive: true, force: true }); } });
  ok(JSON.stringify(other.r) === JSON.stringify(want) && used.r.inUse === true && bad.r === null, 'another kernel than the one in its place: its version, its size, the free space, whether a browser runs the old one; a kernel.json of another shape: nothing to say', { other, used: used.r, bad: bad.r });
  const named = await at('k3', { prep: noNext, row: { contributes: { settings: [{ key: 'executablePath', type: 'string' }] } } });
  ok(named.r === null && named.still, 'a plugin that runs the program its owner names in its settings: no kernel is announced, for none is ever downloaded', named);
  ok(JSON.stringify([own.r, waits.r]) === JSON.stringify([{ same: true, version: VER.k2 }, { same: true, version: VER.k3 }]), 'the same kernel, and one that is downloaded already and waits for its place: said as such, nothing large is fetched', { own: own.r, waits: waits.r });
  // CAN THIS COMPUTER HAVE IT AT ALL (B-5e72)
  const bar = async (k, o = {}) => { const L = light(snapC, { EDM: require('../src/server/engine-distribution.js'), ...o }); await L.ED.ready; return L.ED.kernelBar(EID, k); }, arm = kernelJson('k3'); arm.platforms = { 'linux-arm64': arm.platforms['linux-x64'] };
  const bars = [await bar(kernelJson('k3')), await bar(null), await bar(arm), await bar({ schemaVersion: 9 }), await bar(arm, { row: { contributes: { settings: [{ key: 'executablePath', type: 'string' }] } } })];
  ok(JSON.stringify(bars.map((b) => b && b.code)) === JSON.stringify([null, null, 'build_platform_unsupported', 'browser_engine_protocol', null]) && verdictOf(/offers no kernel for linux-x64 computers \(it has linux-arm64\)/.test(bars[2].why)), 'a kernel for this computer and no kernel at all: nothing against it; one for other computers, or in a form of its own: named; a plugin that runs its owner\'s program needs none', bars);
  // THE REAL PAIR (r18572; its two asset numbers made up): 0.2.4 to 0.2.5 brings a kernel, 0.2.5 to 0.2.6 keeps it
  const real = (v) => JSON.parse(fs.readFileSync(new URL(`./fixtures/plugin-news/kernel-${v}.json`, import.meta.url), 'utf8')), holds = (v) => ({ prep: ({ R, plan }) => { noNext({ R, plan }); const f = path.join(R, 'browser-engines.json'), j = JSON.parse(fs.readFileSync(f, 'utf8')); j.engines[EID].kernel.sha256 = real(v).platforms['linux-x64'].sha256; fs.writeFileSync(f, JSON.stringify(j)); }, opts: { freeOf: async (d) => ({ free: 1e12, path: d }) } });
  const up5 = await at(real('0.2.5'), holds('0.2.4')), up6 = await at(real('0.2.5'), holds('0.2.5'));
  ok(up5.r.same === false && up5.r.bytes === 159919858 && up5.r.version === '150.0.7871.186-vs3' && JSON.stringify(up6.r) === JSON.stringify({ same: true, version: '150.0.7871.186-vs3' }), 'the real pair: 0.2.5 brings another kernel, with its size; 0.2.6 keeps it', { up5: up5.r, up6: up6.r });
  ok(full.r.enough === false && none.r.first === true && none.r.inUse === false && other.still && other.lines === 0, 'a disk too small by the download\'s own rule says so; no kernel yet is told apart; and nothing is fetched, written or journaled', { full: full.r, none: none.r, still: other.still, lines: other.lines });
});

// ── §T THE HEAVY TWIN HOLDS THE RED CONTROLS (B-7e49, lane bl-tests-a, 主开发 r6517: a red cannot fall between the two files) ──
// The RED CONTROLS section (M1–M41, B-4d35 with its controls, B-574d 4/8 with its reds) moved VERBATIM to the heavy twin
// scripts/test-engine-distribution-reds.mjs, which holds this file but its green legs: 6.0 of this file's 13.0 s in the never-lined
// probe 1aca73b04. This file runs none of it (each line below is here once: in this list).
console.log('§T the heavy twin holds the RED CONTROLS');
{
  const twinRel = 'scripts/test-engine-distribution-reds.mjs';
  const twin = fs.existsSync(path.join(REPO, twinRel)) ? fs.readFileSync(path.join(REPO, twinRel), 'utf8') : '';
  const here = fs.readFileSync(new URL(import.meta.url), 'utf8');
  const MOVED = ["await leg('M1', async () => { // M1 — the trust kept at the old sha", "const MC = mutantCopies('engine-distribution', REPO);", "await leg('M28', async () => {", "const H4 = await holdScenes().catch((e) => ({ threw: String(e && e.stack || e) }));"];
  const holds = (t) => MOVED.every((h) => t.split(h).length === 2);
  ok(gateOf(holds(twin)) && verdictOf(MOVED.every((h) => here.split(h).length === 2)), '§T the heavy twin holds the RED CONTROLS — M1, the copies\' set, M28, B-574d 4/8 — and this file runs none of them',
    MOVED.map((h) => `${twin.split(h).length - 1} in the twin, ${here.split(h).length - 1} here: ${h.slice(0, 50)}`).join(' | '));
  ok(verdictOf(/\{ name: 'test-engine-distribution-reds', tier: 'heavy',/.test(fs.readFileSync(path.join(REPO, 'scripts/ci.mjs'), 'utf8'))), '§T the twin is a HEAVY row of the tier');
  const planted = twin.replace(MOVED[2], '');   // RED CONTROL, judged on its witness (r5135 law 1): the plant is in force only if it took the line out
  if (planted === twin) ok(false, '§T RED CONTROL: its plant took M28 out of the twin', 'the plant was not in force — the twin holds no such line; nothing judged');
  else ok(!holds(planted), 'RED CONTROL — a twin without M28 is no longer the moved section: §T goes red');
}
await Promise.all(later);   // this file's own later work (a slowed landing a green leg leaves running) — its await moved with the section

host.close();
console.log(fail ? `\n${fail} FAILED, ${pass} passed` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
