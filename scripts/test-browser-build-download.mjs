#!/usr/bin/env node
// LANE CHROME-BUILDS-DOWNLOAD (design 004, B-80c1 — the owner: 「能不能自动从网上下载对应的版本？…下载前让用户检查是否互相兼容」).
// "Download another build…", the download half. Fast, no browser: the REAL keeper on a scratch HOME against a loopback fake
// "Chrome for Testing" — an http server serving the two measured list documents (scripts/fixtures/chrome-for-testing/) and zips
// built HERE (a stored-zip writer, so hostile entry names can be planted) whose `chrome` is a script printing
// `Google Chrome for Testing <version>` — the keeper's `chromeBuildsResolve` seam pointing the two names at it (the egress verdict
// is always taken on the NAME, before the request). A spy `unzip` first on the keeper's PATH logs every call.
//
//   ① the lists: nothing is fetched at boot or for the facts (the poll); the channel list is read fresh per picker, every row
//      with its verdict in structure (census relation, this profile's ladder); the known-good list is kept
//      24 h, then asked with If-Modified-Since (a 304 keeps it);
//   ② the whole path: the slot taken (the marker names `chrome-build`), md5 vs the object's own, `unzip -Z1`/`-Zs` before `-q`,
//      `chrome --version`, THE witness inside, ONE rename — then the build is simply one more row (listed, choosable);
//   ③ integrity: a wrong etag, a truncated body, a flipped byte — each refused by name, nothing kept, nothing listed;
//   ④ the zip: `..`, an absolute name, a link entry, a second top folder — refused BEFORE `unzip -q` runs (the spy's proof);
//      a chrome that says another version — removed and said;
//   ⑤ the egress: a list naming another host (the row refused, the download refused by name); a 302 elsewhere (refused,
//      nothing fetched there); a 302 on the file host followed;
//   ⑥ the slot: a second download / the CLI install while one runs ⇒ install_running; unzip absent ⇒ refused before any
//      fetch; the disk row with its numbers before any byte;
//   ⑦ a restart mid-download: in the fetch ⇒ failed cleanly (partials gone, the slot free); in the unpack ⇒ re-attached to the
//      running unzip and finished (verified, witnessed, listed);
//   ⑧ removal: a pinned build, a running one, a hand-installed folder refused by name; a downloaded one removed via `.removing-`;
//   ⑨ controls (patched keeper copies the gates above must turn red): a fetch without the egress verdict, a keeper that skips
//      the zip's shape, a keeper that skips the md5 check.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies, keeperWithInstalls } from './mutant-copy.mjs';
import { scratch, anchored } from './scratch.mjs';
import { chromeZip } from './fixtures/chrome-for-testing/fake-zip.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1600) : ''}`); } return !!c; };
const thr = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms = 15000, every = 20) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await pred(); if (v) return v; await sleep(every); } return pred(); };

const BB = require('../src/browser-builds.js');
const CC = require('../src/cdp-census.js'); // lane mediation-chrome-155: the census chip is read off THE census, never a literal version
const V = require('../src/browser-verbs.js');
const K = require('../src/server/browser-keeper.js');
const CBR = V.CHROME_BUILDS_RECORD;
const UNZIP = ['/usr/bin/unzip', '/bin/unzip'].find((p) => fs.existsSync(p));
if (!UNZIP) { console.log('  ⊘ SKIP the whole suite: no unzip on this machine (the feature refuses `unzip_unavailable` there)'); console.log('ALL PASS (0)'); process.exit(0); }
const ROOT = scratch('cbdl');
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });
const HOME = path.join(ROOT, 'home');
const BROWSERS = path.join(HOME, '.agent-browser', 'browsers');
fs.mkdirSync(HOME, { recursive: true });
const servers = new Set();
process.on('exit', () => { for (const s of servers) { try { s.close(); } catch { } } try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(130));

const md5 = (b) => crypto.createHash('md5').update(b).digest();

// ── the loopback "Chrome for Testing" ──
const FIX = path.join(REPO, 'scripts/fixtures/chrome-for-testing');
const LKG0 = JSON.parse(fs.readFileSync(path.join(FIX, 'last-known-good-versions-with-downloads.json'), 'utf8'));
const KG = JSON.parse(fs.readFileSync(path.join(FIX, 'known-good-versions-with-downloads.trimmed.json'), 'utf8'));
const KG_LM = 'Sat, 03 Oct 2026 04:26:48 GMT';
let LKG = LKG0;
const hits = [];
const MODES = new Map(); // version → {mode, zip}
const plant = (v, mode, zip = chromeZip(v)) => MODES.set(v, { mode, zip });
const zipUrl = (v) => `/chrome-for-testing-public/${v}/linux64/chrome-linux64.zip`;
const srv = http.createServer((req, res) => {
  const [, host, ...rest] = String(req.url).split('/'); const p = '/' + rest.join('/');
  hits.push({ method: req.method, host, path: p, ims: req.headers['if-modified-since'] || null });
  const json = (o, h = {}) => { const b = Buffer.from(JSON.stringify(o)); res.writeHead(200, { 'content-type': 'application/json', 'content-length': b.length, ...h }); res.end(req.method === 'HEAD' ? undefined : b); };
  if (host === CBR.listHost && p === CBR.lists.lastKnownGood) return json(LKG);
  if (host === CBR.listHost && p === CBR.lists.knownGood) { if (req.headers['if-modified-since'] === KG_LM) { res.writeHead(304); return res.end(); } return json(KG, { 'last-modified': KG_LM }); }
  const m = host === CBR.fileHost && (/^\/chrome-for-testing-public\/([\d.]+)\/linux64\/chrome-linux64\.zip$/.exec(p) || /^\/alt\/([\d.]+)\.zip$/.exec(p));
  const z = m && MODES.get(m[1]);
  if (!z) { res.writeHead(404); return res.end(); }
  const { mode, zip } = z;
  if (mode === 'redirect-away') { res.writeHead(302, { location: 'https://evil.example.com/x.zip' }); return res.end(); }
  if (mode === 'redirect-ok' && !p.startsWith('/alt/')) { res.writeHead(302, { location: `/alt/${m[1]}.zip` }); return res.end(); }
  const sum = mode === 'badetag' ? md5(Buffer.concat([zip, Buffer.from('x')])) : md5(zip);
  const len = mode === 'huge' ? 1e15 : zip.length;
  res.writeHead(200, { 'content-length': String(len), etag: `"${sum.toString('hex')}"`, 'x-goog-hash': `crc32c=AAAAAA==, md5=${sum.toString('base64')}` });
  if (req.method === 'HEAD') return res.end();
  if (mode === 'truncate') { res.write(zip.subarray(0, zip.length >> 1)); return setTimeout(() => res.socket.destroy(), 30); }
  if (mode === 'flip') { const b = Buffer.from(zip); b[b.length >> 1] ^= 0xff; return res.end(b); }
  if (mode === 'slow') { let i = 0; const step = () => { if (res.destroyed) return; if (i >= zip.length) return res.end(); res.write(zip.subarray(i, i + 16384)); i += 16384; setTimeout(step, 40); }; return step(); }
  res.end(zip);
});
servers.add(srv);
const PORT = await new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv.address().port)));
const RESOLVE = (u) => { const x = new URL(u); return `http://127.0.0.1:${PORT}/${x.hostname}${x.pathname}${x.search}`; };
const fileHits = (v, method = 'GET') => hits.filter((h) => h.host === CBR.fileHost && h.method === method && h.path.includes(`/${v}`)).length;

// ── the spy unzip (first on the keeper's PATH): logs each call; sleeps before `-q` while the slow flag exists ──
const SPY = path.join(ROOT, 'spy-bin'), SPY_LOG = path.join(ROOT, 'unzip.log'), SLOW = path.join(ROOT, 'unzip-slow');
fs.mkdirSync(SPY, { recursive: true });
fs.writeFileSync(path.join(SPY, 'unzip'), `#!/bin/sh\necho "$*" >> '${SPY_LOG}'\nif [ "$1" = "-q" ] && [ -f '${SLOW}' ]; then sleep 2; fi\nexec '${UNZIP}' "$@"\n`, { mode: 0o755 });
const spyCalls = (v) => { try { return fs.readFileSync(SPY_LOG, 'utf8').split('\n').filter((l) => l.includes(`chrome-${v}.part`)).map((l) => l.split(' ')[0]); } catch { return []; } };
const PATH_ENV = `${SPY}:${path.dirname(process.execPath)}:/usr/bin:/bin`;
let clock = Date.now();
const quiet = { log() { }, warn() { }, error() { } };
function mkKeeper(dataDir, extra = {}, KK = K) {
  fs.mkdirSync(dataDir, { recursive: true });
  return KK.create({ dataDir, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME }), serverSetting: () => undefined, liveKeys: () => new Set(), install: false, tickMs: 3600e3, log: quiet, hostKnown: () => false, chromeBuildsResolve: RESOLVE, now: () => clock, ...extra });
}
const DATA = path.join(ROOT, 'data');
const plan = (v) => BB.downloadPlan({ version: v, buildsRoot: BROWSERS });
const leftovers = (v) => { const p = plan(v); return [p.part, p.unpackDir, p.removingDir].filter((f) => fs.existsSync(f)); };
const listed = (v) => BB.listBuilds({ homeDir: HOME }).builds.some((b) => b.version === v && b.usable);
// B-574d browser-stores 8/8: the keeper's records (the running marker, known-good) are the store writer's — a read after an act waits for
// the file's landing (the writer's bounded flush of that one file)
const landedFile = (f) => { try { const W = require('../src/store-writer.js').storeWriter(); if (W.pending(f)) W.flushSync([f]); } catch { /* read as it is */ } return f; };
const marker = () => { try { return JSON.parse(fs.readFileSync(landedFile(path.join(DATA, 'browser-tools', 'install-running.json')), 'utf8')); } catch { return null; } };
// a leg's «no marker» waits for the marker to be GONE (a bounded wait on that one fact): free() forgets the marker while its last
// write may still be in flight; that write lands and the writer then unlinks it (src/store-writer.js forget), so a read between the
// two meets the file for a moment. A marker that truly stays still reads red at the bound (placed at will, B-574d browser-stores
// follow 1: with the forget none of 30 in-flight markers stayed once the writer settled; without it all 30 did).
const markerGone = () => until(() => !marker());
let kk = mkKeeper(DATA);
const done = async (k = kk) => { await until(() => !k.chromeBuildFacts().install.running); return k.chromeBuildFacts().install; };

// ═══ ① the lists ═════════════════════════════════════════════════════════════
console.log('— ① the lists: no fetch at boot / for the facts; the channel list fresh; the known-good list kept 24 h');
{
  const f = await kk.chromeBuildsAvailable({});
  ok(hits.length === 0 && f.platform.offered === (process.platform === 'linux' && process.arch === 'x64') && f.root === BROWSERS && f.unzip === true && gateOf(Array.isArray(f.installed)) && f.install.running === false,
    'a keeper booted and its facts read (the progress poll): ZERO requests to either host; the facts say the platform, the builds folder, unzip, the slot', { hits, f: { ...f, installed: undefined } });
  const pr = kk.createProfile({ label: 'Old logins' });
  kk._reg().profiles.find((p) => p.id === pr.id).lastChromiumMajor = 156;
  const c = await kk.chromeBuildsAvailable({ lists: 'channels', profileId: pr.id });
  const st = (c.channels || []).find((r) => r.channel === 'Stable');
  const chip = (row, kind) => (row && row.verdict.chips || []).find((x) => x.kind === kind);
  ok(hits.filter((h) => h.path === CBR.lists.lastKnownGood).length === 1 && (c.channels || []).map((r) => r.channel).join() === 'Stable,Beta,Dev,Canary' && st.version === LKG0.channels.Stable.version && verdictOf(st.url.startsWith(`https://${CBR.fileHost}/`)),
    'the picker opens: ONE read of the 10 KB channel list — four rows, each url on the file host', c.channels);
  // lane mediation-chrome-155: Chrome 155 joined the census and the fixture's Stable 154.0.8037.92 went from newer to
  // between it (the chip says older) — the expectation is THE census's own relation and newest Chrome; the fixture's
  // Canary is the row still newer than the census — lane chrome-157: Chrome 157.0.8103.50 joined the census and the fixture's Canary
  // 157.0.8083.0 went from newer to between (the chip says older): its expectation is the census's own relation too
  const censusWant = (v) => { const r = CC.chromeRelation(v); return { relation: r === 'between' ? 'older' : r, census: CC.CENSUS_CHROME }; };
  const ca = (c.channels || []).find((r) => r.channel === 'Canary'), want = censusWant(st.version);
  ok(chip(st, 'census').relation === want.relation && chip(st, 'census').census === want.census && gateOf(ca) && chip(ca, 'census').relation === censusWant(ca.version).relation && chip(ca, 'census').census === CC.CENSUS_CHROME && !chip(st, 'cloak') && chip(st, 'profile').wrote === 156 && gateOf(chip(st, 'cli')) && st.verdict.offer === true,
    `Stable ${st.version}: ${want.relation} than the census (${want.census}; Canary ${ca && ca.version} ${ca ? censusWant(ca.version).relation : '?'} than it), can't switch to CloakBrowser later, older than the Chrome that last opened "Old logins" (156) — chips, not refusals (offered)`, { stable: st.verdict, canary: ca && ca.verdict });
  await kk.chromeBuildsAvailable({ lists: 'channels' });
  ok(hits.filter((h) => h.path === CBR.lists.lastKnownGood).length === 2, 'opened again: read again (fresh every time a person opens it)');
  const o = await kk.chromeBuildsAvailable({ lists: 'older' });
  const kgReads = () => hits.filter((h) => h.path === CBR.lists.knownGood);
  ok((o.majors || []).map((m) => m.major).join() === '157,154,153,151,146,113' && o.majors.find((m) => m.major === 146).newest === '146.0.7680.165' && gateOf(fs.existsSync(landedFile(path.join(DATA, 'browser-tools', 'chrome-builds', 'known-good.json')))) && kgReads().length === 1 && !kgReads()[0].ims,
    '"Older versions…": the known-good list read once, kept under data/browser-tools/chrome-builds/, one row per major (newest first, its newest version)', o.majors);
  const v146 = await kk.chromeBuildsAvailable({ major: 146 });
  const v151 = await kk.chromeBuildsAvailable({ major: 151 });
  const v153 = await kk.chromeBuildsAvailable({ major: 153 });
  ok(v146.versions.length === 4 && gateOf([...v146.versions, ...v151.versions].every((v) => !chip(v, 'cloak'))) && chip(v153.versions.find((v) => v.version === '153.0.8010.47'), 'census').relation === 'censused' && kgReads().length === 1,
    'a major expands to its versions from the KEPT list (no read): 146 can still switch to CloakBrowser Free or Pro, 151 to Pro only; 153.0.8010.47 is censused');
  clock += 25 * 3600e3;
  const o2 = await kk.chromeBuildsAvailable({ lists: 'older' });
  ok(kgReads().length === 2 && kgReads()[1].ims === KG_LM && o2.majors.length === 6, 'after 24 h: asked again WITH If-Modified-Since; the 304 keeps the list', kgReads());
}

// ═══ ② the whole path ════════════════════════════════════════════════════════
console.log('— ② the whole path: slot → fetch → check → unpack → verify → witness → rename');
const STABLE = LKG0.channels.Stable.version;
{
  plant(STABLE, 'ok');
  const r = await kk.installChromeBuild({ version: STABLE });
  const f0 = kk.chromeBuildFacts();
  const m0 = marker();
  ok(gateOf(r.started) && r.host === CBR.fileHost && gateOf(f0.install.running) && f0.install.version === STABLE && gateOf(m0) && m0.kind === 'chrome-build' && m0.version === STABLE && m0.bytes === MODES.get(STABLE).zip.length,
    'the POST: the slot taken (the facts say it), THE marker names a `chrome-build` of that version and its length', { r, f0: f0.install, m0 });
  const i = await done();
  await markerGone();
  const w = JSON.parse(fs.readFileSync(path.join(BROWSERS, `chrome-${STABLE}`, BB.WITNESS_FILE), 'utf8'));
  ok(i.done === STABLE && !i.failed && gateOf(listed(STABLE)) && w.version === STABLE && w.url === `https://${CBR.fileHost}${zipUrl(STABLE)}` && w.bytes === MODES.get(STABLE).zip.length && gateOf(w.etag) && leftovers(STABLE).length === 0 && !marker(),
    'done: the build is listed (chrome-<v>/chrome runnable), its witness inside names the version, url, length and etag; no .part, no .unpack, no marker', { i, w, left: leftovers(STABLE) });
  ok(spyCalls(STABLE).join() === '-Z1,-Zs,-q' && fileHits(STABLE, 'HEAD') === 1 && fileHits(STABLE, 'GET') === 1, 'one HEAD, one GET; unzip listed the zip twice BEFORE it extracted', spyCalls(STABLE));
  const pf = kk.createProfile({ label: 'Fresh', browser: { kind: 'build', version: STABLE } });
  ok(gateOf(pf) && gateOf(pf.browser) && pf.browser.version === STABLE, 'it is simply one more build: a profile picks it (the choice verdict, unchanged)');
  const again = await thr(() => kk.installChromeBuild({ version: STABLE }));
  ok(gateOf(again) && again.code === 'build_present', 'downloading it again: refused `build_present`');
  const c = await kk.chromeBuildsAvailable({ lists: 'channels' });
  const row = c.channels.find((x) => x.version === STABLE);
  ok(gateOf(row.verdict.chips.some((x) => x.kind === 'present')) && row.verdict.offer === false && c.installed.find((b) => b.version === STABLE).downloaded === true && c.installed.find((b) => b.version === STABLE).bytes > 5000,
    'the picker now says "Already on this computer" on its row (it offers nothing) and lists it with its size, downloaded by VibeSpace');
}

// ═══ ③ integrity ═══════════════════════════════════════════════════════════════
console.log('— ③ integrity: a wrong etag, a truncated body, a flipped byte');
for (const [v, mode, code] of [[LKG0.channels.Beta.version, 'badetag', 'build_check_failed'], [LKG0.channels.Dev.version, 'truncate', null], [LKG0.channels.Canary.version, 'flip', 'build_check_failed']]) {
  plant(v, mode);
  await kk.installChromeBuild({ version: v });
  const i = await done();
  await markerGone();
  ok(gateOf(i.failed) && i.version === v && (code ? i.code === code : !!i.code) && gateOf(/^(fetch|check): /.test(i.error)) && !listed(v) && leftovers(v).length === 0 && spyCalls(v).length === 0 && !marker(),
    `${mode}: refused by name (${i.code}: ${String(i.error).slice(0, 90)}) — nothing kept, nothing listed, unzip never ran`, i);
}

// ═══ ④ the zip ═══════════════════════════════════════════════════════════════
console.log('— ④ the zip: refused before `unzip -q`; a chrome that says another version');
{
  const bad = [
    ['113.0.5672.35', 'a ".." entry', [{ name: 'chrome-linux64/../../escaped', data: 'x' }]],
    ['113.0.5672.63', 'an absolute entry', [{ name: '/tmp/vs-cbdl-absolute', data: 'x' }]],
    ['146.0.7633.0', 'a link entry', [{ name: 'chrome-linux64/lnk', data: '/etc/passwd', mode: 0o120777 }]],
    ['146.0.7635.0', 'a second top folder', [{ name: 'other/x', data: 'x' }]],
  ];
  for (const [v, what, extra] of bad) {
    plant(v, 'ok', chromeZip(v, { extra }));
    await kk.installChromeBuild({ version: v });
    const i = await done();
    ok(gateOf(i.failed) && i.code === 'build_zip_shape' && spyCalls(v).join() === '-Z1,-Zs' && !fs.existsSync(plan(v).unpackDir) && !listed(v) && leftovers(v).length === 0 && !fs.existsSync(path.join(HOME, '.agent-browser', 'escaped')) && !fs.existsSync('/tmp/vs-cbdl-absolute'),
      `${what}: refused \`build_zip_shape\` from unzip's own listing — \`unzip -q\` never ran, nothing written`, { i, spy: spyCalls(v) });
  }
  const v = '113.0.5672.0';
  plant(v, 'ok', chromeZip(v, { says: '113.0.5672.1' }));
  await kk.installChromeBuild({ version: v });
  const i = await done();
  ok(gateOf(i.failed) && i.code === 'build_verify_failed' && gateOf(/says 113\.0\.5672\.1, not 113\.0\.5672\.0/.test(i.error)) && !listed(v) && !fs.existsSync(plan(v).targetDir) && leftovers(v).length === 0,
    'a chrome that says another version: refused at verify, removed — never listed, not even for a moment (the rename comes after the witness)', i);
}

// ═══ ⑤ the egress ═══════════════════════════════════════════════════════════
console.log('— ⑤ the egress: an off-host url in a list, a 302 elsewhere, a 302 on the file host');
{
  LKG = JSON.parse(JSON.stringify(LKG0));
  const beta = LKG.channels.Beta.downloads.chrome.find((d) => d.platform === 'linux64');
  beta.url = 'https://evil.example.com/chrome-linux64.zip';
  const c = await kk.chromeBuildsAvailable({ lists: 'channels' });
  const e = await thr(() => kk.installChromeBuild({ version: LKG.channels.Beta.version }));
  ok(!c.channels.some((r) => r.channel === 'Beta') && gateOf(c.refusedRows.some((r) => r.channel === 'Beta' && r.code === 'build_url_offhost')) && gateOf(e) && e.code === 'build_url_offhost' && gateOf(/evil\.example\.com/.test(e.message)) && !hits.some((h) => h.host === 'evil.example.com') && !kk.chromeBuildFacts().install.running,
    'a channel list naming another host: that row refused BY NAME (never offered), its download refused `build_url_offhost`, nothing fetched there, the slot free', { refused: c.refusedRows, e: e && e.message });
  LKG = LKG0; await kk.chromeBuildsAvailable({ lists: 'channels' });
  const v = '146.0.7680.153';
  plant(v, 'redirect-away');
  const e2 = await thr(() => kk.installChromeBuild({ version: v }));
  ok(gateOf(e2) && e2.code === 'build_url_offhost' && gateOf(/evil\.example\.com/.test(e2.message)) && !hits.some((h) => h.host === 'evil.example.com') && !listed(v) && leftovers(v).length === 0 && !kk.chromeBuildFacts().install.running,
    'a 302 from the file host to another host: refused by name before the hop is fetched; nothing written', e2 && e2.message);
  const v2 = '146.0.7680.165';
  plant(v2, 'redirect-ok');
  await kk.installChromeBuild({ version: v2 });
  const i = await done();
  ok(i.done === v2 && gateOf(listed(v2)) && verdictOf(hits.some((h) => h.path === `/alt/${v2}.zip`)), 'a 302 on the file host itself is followed (re-judged) and lands', i);
}

// ═══ ⑥ the slot ═══════════════════════════════════════════════════════════════
console.log('— ⑥ the slot: one at a time; unzip absent; the disk row');
{
  const v = '151.0.7922.138';
  plant(v, 'slow', chromeZip(v, { big: 300000 }));
  await kk.installChromeBuild({ version: v });
  const e = await thr(() => kk.installChromeBuild({ version: '151.0.7872.0' }));
  const e2 = await thr(() => kk.installCli({}));
  ok(gateOf(e) && e.code === 'install_running' && gateOf(/Chrome 151\.0\.7922\.138/.test(e.message)) && gateOf(e2) && e2.code === 'install_running', 'while a download runs: a second download and the browser CLI install are refused `install_running` (THE one slot), by name', { e: e && e.message, e2: e2 && e2.code });
  await until(() => fs.existsSync(plan(v).part) && kk.chromeBuildFacts().install.bytes > 0, 5000, 5);
  const mid = kk.chromeBuildFacts().install;
  ok(gateOf(fs.existsSync(plan(v).part)) && mid.step === 'fetch' && mid.bytes > 0 && mid.total === MODES.get(v).zip.length, 'mid-download: the bytes stream into chrome-<v>.part; the facts say N of M bytes (the progress line)', mid);
  ok((await done()).done === v, '…and it lands');
  // B-8f20: absence is FAKED by a PATH dir holding only a link to node — never dirname(process.execPath), which on a box whose
  // node lives in /usr/bin (a lane env without nvm) holds unzip too, and the leg could not fake it (red there, 527/528)
  const noZipBin = path.join(ROOT, 'bin-nozip'); fs.mkdirSync(noZipBin, { recursive: true });
  try { fs.symlinkSync(process.execPath, path.join(noZipBin, 'node')); } catch (err) { if (err.code !== 'EEXIST') throw err; }
  ok(!fs.existsSync(path.join(noZipBin, 'unzip')) && fs.realpathSync(path.join(noZipBin, 'node')) === fs.realpathSync(process.execPath), 'PREMISE: the PATH the leg hands holds node (a link to this very node) and no unzip, wherever node lives');
  const kn = mkKeeper(path.join(ROOT, 'data-nozip'), { env: () => ({ PATH: noZipBin, HOME }) });
  const n0 = hits.length;
  const e3 = await thr(() => kn.installChromeBuild({ version: '151.0.7872.0' }));
  ok(gateOf(e3) && e3.code === 'unzip_unavailable' && hits.length === n0 && !kn.chromeBuildFacts().install.running, 'unzip absent: refused `unzip_unavailable` before ANY request (not even the list)', e3 && e3.message);
  kn.shutdown();
  const vh = '151.0.7872.0';
  plant(vh, 'huge');
  const e4 = await thr(() => kk.installChromeBuild({ version: vh }));
  ok(gateOf(e4) && e4.code === 'disk' && gateOf(e4.build) && e4.build.need === 3e15 && e4.build.free > 0 && gateOf(/needs about 3000000000 MB free, \d+ MB left on \//.test(e4.message)) && fileHits(vh, 'GET') === 0 && !fs.existsSync(plan(vh).part) && !kk.chromeBuildFacts().install.running,
    'the disk row: refused `disk` with the numbers (need = length × 3, free, the path) after ONE HEAD — no byte fetched, the slot free', e4 && e4.message);
}

// ═══ ⑦ a restart mid-download ═════════════════════════════════════════════════
console.log('— ⑦ a restart mid-download: in the fetch ⇒ failed cleanly; in the unpack ⇒ re-attached and finished');
{
  const v = '151.0.7873.0';
  plant(v, 'slow', chromeZip(v, { big: 600000 }));
  await kk.installChromeBuild({ version: v });
  await until(() => kk.chromeBuildFacts().install.bytes > 0, 5000, 5);
  kk.shutdown();
  kk = mkKeeper(DATA);
  const i = await done();
  await sleep(300);
  await markerGone();
  ok(gateOf(i.failed) && gateOf(/restarted during the download \(step fetch\)/.test(i.error)) && leftovers(v).length === 0 && !listed(v) && !marker() && kk._reattached() === 'ended',
    'VibeSpace restarted while the bytes came in: the new keeper judges the marker at once — failed by name, the partial removed, the slot free', { i, left: leftovers(v) });
  const v2 = '151.0.7922.77';
  plant(v2, 'ok');
  fs.writeFileSync(SLOW, '1');
  await kk.installChromeBuild({ version: v2 });
  await until(() => kk.chromeBuildFacts().install.step === 'unpack' && marker() && marker().step === 'unpack', 8000, 5);
  const m = marker();
  kk.shutdown();
  kk = mkKeeper(DATA);
  const f1 = kk.chromeBuildFacts().install;
  fs.rmSync(SLOW, { force: true });
  const i2 = await done();
  await markerGone();
  ok(gateOf(m) && gateOf(Number.isInteger(m.pid)) && m.files === 2 && gateOf(f1.running) && f1.step === 'unpack' && f1.version === v2 && kk._reattached() === 'running' && i2.done === v2 && gateOf(listed(v2)) && gateOf(fs.existsSync(path.join(plan(v2).targetDir, BB.WITNESS_FILE))) && leftovers(v2).length === 0 && !marker(),
    'VibeSpace restarted while unzip ran: the marker named the unzip (pid + files); the new keeper RE-ATTACHED (the slot busy, said "unpacking"), then verified, witnessed and landed it', { m, f1, i2 });
}

// ═══ ⑧ removal ═══════════════════════════════════════════════════════════════
console.log('— ⑧ removal: pinned / running / hand-installed refused by name; a downloaded one removed');
{
  const v = '153.0.7979.0';
  plant(v, 'ok');
  await kk.installChromeBuild({ version: v });
  ok((await done()).done === v, 'a build to remove landed');
  const pp = kk.createProfile({ label: 'Pinned one', browser: { kind: 'build', version: v } });
  const e = await thr(() => kk.removeChromeBuild({ version: v }));
  ok(gateOf(e) && e.code === 'build_in_use' && gateOf(e.build.profiles.includes('Pinned one')) && gateOf(/"Pinned one"/.test(e.message)) && verdictOf(listed(v)), 'a profile chooses it: refused `build_in_use`, naming the profile', e && e.message);
  await kk.setBrowserChoice({ profileId: pp.id, choice: { kind: 'default' }, by: 'user' });
  const pr = kk.createProfile({ label: 'Running one' });
  kk._reg().browsers[pr.id] = { state: 'ready', cdpBrowser: `Chrome/${v}` };
  const e2 = await thr(() => kk.removeChromeBuild({ version: v }));
  delete kk._reg().browsers[pr.id];
  ok(gateOf(e2) && e2.code === 'build_in_use' && verdictOf(e2.build.running.includes('Running one')), 'a running browser reports it: refused `build_in_use`, naming it', e2 && e2.message);
  const hand = path.join(BROWSERS, 'chrome-150.0.1.2'); fs.mkdirSync(hand, { recursive: true }); fs.writeFileSync(path.join(hand, 'chrome'), '#!/bin/sh\n', { mode: 0o755 });
  const e3 = await thr(() => kk.removeChromeBuild({ version: '150.0.1.2' }));
  ok(gateOf(e3) && e3.code === 'build_not_downloaded' && verdictOf(fs.existsSync(hand)), 'a folder installed by hand (no witness): refused `build_not_downloaded`, untouched');
  const e4 = await thr(() => kk.removeChromeBuild({ version: '../../etc' }));
  ok(gateOf(e4) && e4.code === 'build_version_invalid', 'a version that is a path: refused before any file is named');
  const r = await kk.removeChromeBuild({ version: v });
  ok(r.removed === v && !fs.existsSync(plan(v).targetDir) && !fs.existsSync(plan(v).removingDir) && !listed(v), 'nobody uses it: removed (renamed to .removing-<v>, then deleted)');
}

// ═══ ⑧b the long removals (主开发 r15331 (3)) ═══════════════════════════════════
console.log('— ⑧b a build\'s folder goes off the loop, awaited; a second press is told it is going; a removal a stop cut short is finished at the next start');
{
  const src = fs.readFileSync(path.join(REPO, 'src/server/browser-builds-keeper.js'), 'utf8'), SUITE = 'test-browser-build-download ⑧b';
  const MUT = mutantCopies('cbdl-removal', REPO);
  const copyOf = (tag, ...edits) => keeperWithInstalls(MUT, REPO, { 'src/server/browser-builds-keeper.js': edits.reduce((s, [a, b]) => anchored(s, a, b, `${SUITE} ${tag}`), src) }, tag);
  const realRm = fs.promises.rm;
  /** the file system's own remove, held at ONE path until `go()` (or failing there with `fault`) — the keeper asks fs.promises.rm at each call */
  const holdRm = (at, fault = null) => {
    let go; const gate = new Promise((r) => { go = r; }), st = { asked: 0, go: () => go(), end: () => { go(); fs.promises.rm = realRm; } };
    fs.promises.rm = async (p, o) => { if (String(p) === at) { st.asked++; await gate; if (fault) throw Object.assign(new Error(`${fault}: planted at ${p}`), { code: fault }); } return realRm.call(fs.promises, p, o); };
    return st;
  };
  /** a version no kept list names is offered by the channel list first (the picker's own read), then downloaded */
  const offer = async (k, v) => { const was = LKG; LKG = { ...LKG0, channels: { ...LKG0.channels, Canary: { ...LKG0.channels.Canary, version: v, downloads: { chrome: [{ platform: 'linux64', url: `https://${CBR.fileHost}${zipUrl(v)}` }] } } } }; try { await k.chromeBuildsAvailable({ lists: 'channels' }); } finally { LKG = was; } };
  const land = async (k, v) => { plant(v, 'ok'); await offer(k, v); await k.installChromeBuild({ version: v }); const i = await done(k); if (i.done !== v) throw new Error(`${SUITE}: Chrome ${v} did not land — ${JSON.stringify(i)}`); };
  /** one press held in its folder, a second beside it: what each is told, and whether the hub answered anything else in between */
  const twoPresses = async (k, v) => {
    await land(k, v);
    const h = holdRm(plan(v).removingDir);
    try {
      const first = thr(() => k.removeChromeBuild({ version: v })).then((e) => ({ e }));
      await sleep(5); const asked = h.asked === 1;   // the press asks for the remove before it first waits
      const mid = { listed: listed(v), aside: fs.existsSync(plan(v).removingDir), second: await thr(() => k.removeChromeBuild({ version: v })), settled: await Promise.race([first.then(() => true), sleep(30).then(() => false)]) };
      h.go();
      return { asked, mid, e: (await first).e, left: leftovers(v).length };
    } finally { h.end(); }
  };
  const a = await twoPresses(kk, '153.0.7981.0');
  ok(a.asked && !a.mid.listed && a.mid.aside && !a.mid.settled && a.e === null && a.left === 0, 'Remove: the build is off the list at once, its folder goes through the asynchronous remove and the answer waits for it', a);
  ok(gateOf(a.mid.second) && a.mid.second.code === 'build_being_removed' && gateOf(/153\.0\.7981\.0 is being removed/.test(a.mid.second.message)), 'a second press meanwhile: refused `build_being_removed` (not «cut short — by hand», not «not on this computer»)', a.mid.second && a.mid.second.message);
  const ka = mkKeeper(path.join(ROOT, 'data-rm-sync'), {}, copyOf('on-the-loop', ['try { await fs.promises.rm(plan.removingDir, { recursive: true, force: true }); }', 'try { fs.rmSync(plan.removingDir, { recursive: true, force: true }); }']));
  const ra = await twoPresses(ka, '153.0.7982.0'); ka.shutdown();
  ok(!ra.asked && ra.mid.settled, 'control: the remove on the loop never asks the asynchronous one and is over before anything else turns — what the leg above refuses', ra);
  const kb = mkKeeper(path.join(ROOT, 'data-rm-word'), {}, copyOf('no-word', ["if (removing.has(v)) throw namedError('build_being_removed',", "if (false) throw namedError('build_being_removed',"]));
  const rb = await twoPresses(kb, '153.0.7983.0'); kb.shutdown();
  ok(gateOf(rb.mid.second) && rb.mid.second.code === 'browser_build_missing', 'control: without the check the second press hears that the build is not on this computer', rb.mid.second && rb.mid.second.message);
  { const v = '153.0.7984.0'; await land(kk, v);
    const h = holdRm(plan(v).removingDir, 'EBUSY'); h.go();
    const e = await thr(() => kk.removeChromeBuild({ version: v })); h.end();
    ok(gateOf(e) && e.code === 'build_removing' && gateOf(/could not be deleted \(EBUSY\)/.test(e.message)) && gateOf(e.message.includes(plan(v).removingDir)) && fs.existsSync(plan(v).removingDir) && !listed(v), 'a folder that cannot be deleted: said by name (`build_removing`, its folder and the code), off the list', e && e.message); }
  // the finish at the next start: 153.0.7984.0's folder is still there from the leg above
  const OUT = path.join(ROOT, 'outside'); fs.mkdirSync(path.join(OUT, 'keep'), { recursive: true }); fs.writeFileSync(path.join(OUT, 'keep', 'mine.txt'), 'mine');
  const at = (n) => path.join(BROWSERS, n), CUT = '.removing-153.0.7984.0', CUT2 = '.removing-153.0.7985.0';
  const LOOKS = ['.removing-notes', '.removing-153.0.7984.0-copy', '.removing-153', 'removing-153.0.7984.0', '.removing-153.0.7984.0.1.2'], LINK = '.removing-153.0.7986.0', FILE = '.removing-153.0.7987.0';
  const plantCuts = () => {
    for (const n of [CUT, CUT2, ...LOOKS]) { fs.mkdirSync(path.join(at(n), 'locales'), { recursive: true }); fs.writeFileSync(path.join(at(n), 'locales', 'en-US.pak'), 'x'); }
    try { fs.symlinkSync(path.join(OUT, 'keep'), path.join(at(CUT), 'inner')); } catch (e) { if (e.code !== 'EEXIST') throw e; }
    try { fs.symlinkSync(path.join(OUT, 'keep'), at(LINK)); } catch (e) { if (e.code !== 'EEXIST') throw e; }
    fs.writeFileSync(at(FILE), 'x');
  };
  const isThere = (p) => { try { fs.lstatSync(p); return true; } catch { return false; } };
  const mine = () => fs.existsSync(path.join(OUT, 'keep', 'mine.txt'));
  const said = [], hears = { log: (l) => said.push(String(l)), warn: (l) => said.push(String(l)), error() { } };
  const finish = async (KK, tag, extra = {}) => { said.length = 0; const k = mkKeeper(path.join(ROOT, 'data-fin-' + tag), { log: hears, ...extra }, KK); const gone = await k.finishCutRemovals(); k.shutdown(); return { gone, said: said.filter((l) => /removal/.test(l)) }; };
  plantCuts();
  const f = await finish(K, 'now');
  ok(f.gone.slice().sort().join() === '153.0.7984.0,153.0.7985.0' && !isThere(at(CUT)) && !isThere(at(CUT2)) && f.said.length === 2 && f.said.every((l) => /finished the removal of Chrome 153\.0\.798[45]\.0 that a stop of VibeSpace cut short/.test(l)), 'the next start finishes a removal a stop cut short: its folder is gone, one journal line a folder', f);
  ok(LOOKS.every((n) => fs.existsSync(path.join(at(n), 'locales', 'en-US.pak'))) && isThere(at(LINK)) && isThere(at(FILE)) && mine(), 'a folder that only looks like one, a link and a file of that name stay; what a link inside a removed folder points at stays', { left: fs.readdirSync(BROWSERS), mine: mine() });
  const f2 = await finish(K, 'again');
  ok(f2.gone.length === 0 && f2.said.length === 0, 'nothing left to finish: nothing removed, no line', f2);
  { const HOME2 = path.join(ROOT, 'home2'), REAL = path.join(ROOT, 'elsewhere'); fs.mkdirSync(path.join(REAL, CUT, 'locales'), { recursive: true }); fs.mkdirSync(path.join(HOME2, '.agent-browser'), { recursive: true }); fs.symlinkSync(REAL, path.join(HOME2, '.agent-browser', 'browsers'));
    const l = await finish(K, 'link', { homeDir: HOME2 });
    ok(l.gone.length === 0 && fs.existsSync(path.join(REAL, CUT, 'locales')) && l.said.length === 1 && gateOf(/reached through a link/.test(l.said[0])), 'the builds\' folder itself a link: its cut removal stays, said once', l);
    const lc = await finish(copyOf('through-a-link', ['if (!own) {', 'if (false) {']), 'link-red', { homeDir: HOME2 });
    ok(lc.gone.join() === '153.0.7984.0' && !fs.existsSync(path.join(REAL, CUT)), 'control: without the check of the way there, the folder behind the link is deleted', lc); }
  plantCuts();
  const r1 = await finish(copyOf('any-kind', ['if (!(await fs.promises.lstat(dir)).isDirectory()) continue;', '']), 'kind-red');
  ok(!isThere(at(LINK)) && !isThere(at(FILE)) && r1.gone.length === 4, 'control: without the look at its kind, the link and the file of that name go too', r1);
  plantCuts();
  const r2 = await finish(copyOf('any-name', ['.filter((n) => BB.removingVersionOf(n))', ".filter((n) => n.startsWith('.removing-'))"], ['const v = BB.removingVersionOf(name), dir', 'const v = name, dir']), 'name-red');
  ok(!isThere(at(LOOKS[0])) && !isThere(at(LOOKS[1])), 'control: a finish that asks only how a name begins deletes a folder that only looks like one', r2);
  for (const n of [...LOOKS, LINK, FILE, CUT, CUT2]) fs.rmSync(at(n), { recursive: true, force: true });
  const KS = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8'), bootAt = KS.indexOf('  async function boot() {'), bootText = KS.slice(bootAt, KS.indexOf('\n  }\n', bootAt));
  ok(bootText.includes('    if (install) installs.api.finishCutRemovals().catch(') && bootText.indexOf('finishCutRemovals()') > bootText.indexOf('await adoptAll();'), 'the keeper\'s boot asks for it once, not awaited, after its own judging — the hub\'s installed keeper only (never a home of a test machine)');
  // a failed download's partials: the slot stays busy until their folder is gone
  { const v = '153.0.7988.0', slotHeld = async (k) => {
      plant(v, 'badetag'); await offer(k, v); const h = holdRm(plan(v).unpackDir);
      try { await k.installChromeBuild({ version: v }); const asked = await until(() => h.asked === 1, 5000, 5); await sleep(20); const busy = k.chromeBuildFacts().install.running; const e = await thr(() => k.installChromeBuild({ version: v })); h.go(); const i = await done(k); return { asked: !!asked, busy, second: e && e.code, code: i.code }; } finally { h.end(); await done(k); } };
    const s = await slotHeld(kk);
    ok(s.asked && s.busy && s.second === 'install_running' && s.code === 'build_check_failed', 'a failed download: the slot stays busy while its partials go (a second download would unpack into a folder being removed), then says why', s);
    const kc = mkKeeper(path.join(ROOT, 'data-rm-slot'), {}, copyOf('slot-first', ['if (err && plan.ok) { await dropPartials(plan); if (run !== cbState.run) return; }', 'if (err && plan.ok) dropPartials(plan);']));
    const c = await slotHeld(kc); kc.shutdown();
    ok(c.asked && !c.busy && c.second !== 'install_running', 'control: partials not waited for free the slot while the folder is still going', c); }
}

// ═══ ⑨ controls ═══════════════════════════════════════════════════════════════
console.log('— ⑨ controls: patched keeper copies the gates above must turn red');
{
  const MUT = mutantCopies('cbdl-download', REPO);
  // rv-browser F7 (lane dc-browser-installs): the download is the builds ROW's file — patched there, run by the real keeper
  const src = fs.readFileSync(path.join(REPO, 'src/server/browser-builds-keeper.js'), 'utf8');
  const runCopy = async (label, from, to, v, mode, zip) => {
    ok(verdictOf(src.includes(from)), `control (${label}): the patch applies`);
    const Kc = keeperWithInstalls(MUT, REPO, { 'src/server/browser-builds-keeper.js': src.replace(from, to) }, label);
    const kc = mkKeeper(path.join(ROOT, 'data-' + label), {}, Kc);
    await kc.chromeBuildsAvailable({ lists: 'older' });
    plant(v, mode, zip);
    try { await kc.installChromeBuild({ version: v }); } catch (e) { kc.shutdown(); return { thrown: e }; }
    const i = await done(kc); kc.shutdown(); return { i };
  };
  const a = await runCopy('no-egress-verdict', "if (!ev.allow || x.protocol !== 'https:') throw namedError('build_url_offhost',", "if (false) throw namedError('build_url_offhost',", '154.0.8011.0', 'redirect-away');
  ok(verdictOf(hits.some((h) => h.host === 'evil.example.com')), 'control (a): a fetch without the egress verdict FOLLOWED the 302 to evil.example.com — exactly what ⑤ refuses', a);
  const b = await runCopy('no-zip-shape', 'if (!shape.ok) throw namedError(shape.code, shape.error);', '', '154.0.8012.0', 'ok', chromeZip('154.0.8012.0', { extra: [{ name: 'chrome-linux64/../../escaped2', data: 'x' }] }));
  ok(verdictOf(spyCalls('154.0.8012.0').includes('-q')), 'control (b): a keeper that skips the zip\'s shape RAN `unzip -q` on a ".." zip — exactly what ④ refuses', { b, spy: spyCalls('154.0.8012.0') });
  const c = await runCopy('no-md5', 'if (got !== sum.md5) throw namedError(', 'if (false) throw namedError(', '157.0.8079.0', 'flip');
  ok(gateOf(c.i) && c.i.code !== 'build_check_failed' && spyCalls('157.0.8079.0').length > 0, 'control (c): a keeper that skips the md5 check handed the flipped bytes to unzip — exactly what ③ refuses at the check', c);
}
try { kk.shutdown(); } catch { /* none */ }

// ═══ verify r1 (H1, L1) ══════════════════════════════════════════════════════
console.log('— verify r1: a download newer than every build is the CLI\'s next default (said; its removal guarded) · a zip bomb refused before unzip -q');
{
  const vNew = '158.0.9000.1', vBomb = '158.0.9000.2';
  const row = (v) => ({ ...LKG0.channels.Canary, version: v, downloads: { chrome: [{ platform: 'linux64', url: `https://${CBR.fileHost}${zipUrl(v)}` }] } });
  LKG = { ...LKG0, channels: { ...LKG0.channels, Canary: row(vNew), Beta: row(vBomb) } };
  plant(vNew, 'ok'); plant(vBomb, 'ok', chromeZip(vBomb, { extra: [{ name: 'chrome-linux64/blob', data: Buffer.alloc(64 << 20), deflate: true }] }));
  const dp = kk.createProfile({ label: 'Default one' });
  const c = await kk.chromeBuildsAvailable({ lists: 'channels' });
  const can = c.channels.find((r) => r.channel === 'Canary'), dch = can.verdict.chips.find((x) => x.kind === 'default');
  ok(gateOf(dch) && gateOf(dch.users.includes('Default one')) && dch.from === BB.listBuilds({ homeDir: HOME }).builds.find((b) => b.usable).version, 'a version newer than every build here: its row says it becomes the browser CLI\'s default (now the newest build), naming the default-choice profiles', can.verdict.chips);
  await kk.installChromeBuild({ version: vNew });
  ok((await done()).done === vNew, 'it landed (now the newest build — the default of every default-choice profile)');
  kk._reg().profiles.find((p) => p.id === dp.id).lastChromiumMajor = 158;
  const e = await thr(() => kk.removeChromeBuild({ version: vNew }));
  ok(gateOf(e) && e.code === 'build_in_use' && gateOf(e.build.profiles.includes('Default one')) && gateOf(/default build of .*"Default one"/.test(e.message)) && verdictOf(listed(vNew)), 'Remove while a default-choice profile was last opened by it and every build left is older: refused by name', e && e.message);
  // verify r2 (kept): a conversation's KEPT browser launches the default too — its directory's `Last Version` stamp guards the removal
  { kk._reg().profiles.find((p) => p.id === dp.id).lastChromiumMajor = null; kk.shutdown();
    const ks = require('../src/server/browser-kept.js').create({ dataDir: DATA, log: quiet }), kd = (bk, stamp) => { const d = ks.dirOf(bk); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'Last Version'), stamp); ks.noteStart(bk, { hasDir: true, label: bk === 'bk-0000a157' ? 'Research chat' : 'Old chat' }); ks.noteStop(bk, { why: 'idle', hasDir: true }); };
    kd('bk-0000a157', vNew); kd('bk-0000a154', '100.0.1.1'); kk = mkKeeper(DATA, { kept: ks });
    const e3 = await thr(() => kk.removeChromeBuild({ version: vNew }));
    ok(gateOf(e3) && e3.code === 'build_in_use' && gateOf(e3.build.profiles.includes('Research chat')) && !e3.build.profiles.includes('Old chat') && !e3.build.profiles.includes('Default one') && gateOf(/kept browser of "Research chat"/.test(e3.message)) && verdictOf(listed(vNew)), 'Remove while a conversation\'s kept browser was last opened by it (its `Last Version`) and every build left is older: refused by name (an older stamp is not counted)', e3 && e3.message);
    ks.shutdown(); }
  const real = fs.statfsSync;
  fs.statfsSync = (p, ...a) => { const r = real(p, ...a); return String(p).startsWith(ROOT) ? { ...r, bsize: 4096, bavail: Math.floor((24 << 20) / 4096) } : r; };
  try {
    const e2 = await thr(() => kk.installChromeBuild({ version: vBomb })); const i = e2 ? null : await done();
    ok(!e2 && gateOf(i.failed) && i.code === 'disk' && !spyCalls(vBomb).includes('-q') && !listed(vBomb) && !leftovers(vBomb).length, 'a zip that declares more than the free space (64 MB, 24 MB free): refused `disk` BEFORE unzip -q, nothing kept', { e2: e2 && e2.code, i, calls: spyCalls(vBomb) });
  } finally { fs.statfsSync = real; }
}

// ═══ rv-browser F7 (lane dc-browser-installs): a NEW installable = its own row file + ONE line in INSTALLERS ═══════
console.log('— ⑩ a fake installable through ONE INSTALLERS line: THE slot, the other rows\' refusals and the re-attach know it by its row');
{
  const MUT = mutantCopies('cbdl-rows', REPO);
  const FAKE = `'use strict';
function create(ctx, slot) {
  const ROW = { id: 'acme', words: () => 'the Acme tool', logName: 'Acme tool', afterRestart: () => {} };
  function installAcme() {
    if (slot.installState.running) throw Object.assign(new Error('busy'), { code: 'install_running' });
    Object.assign(slot.installState, { running: true, kind: ROW.id, startedAt: Date.now(), finishedAt: null, exitCode: null, spec: 'acme@1', pid: process.pid, error: null, step: 'package', refused: [] });
    slot.markInstall({ kind: ROW.id, spec: 'acme@1', step: 'package', pid: process.pid, starttime: null, startedAt: Date.now(), stepAt: Date.now() });
    return { ok: true, started: true };
  }
  return { row: ROW, api: { installAcme } };
}
module.exports = { create };
`;
  const SLOT = 'src/server/browser-installs.js', CB = 'src/server/browser-builds-keeper.js';
  const slot0 = fs.readFileSync(path.join(REPO, SLOT), 'utf8'), cb0 = fs.readFileSync(path.join(REPO, CB), 'utf8');
  const LINE = "  require('./browser-builds-keeper.js'),\n";
  const fakeAt = MUT.write('src/server/browser-acme-install.js', FAKE, 'acme');
  const withFake = (slotSrc) => slotSrc.replace(LINE, LINE + `  require(${JSON.stringify(fakeAt)}),\n`);
  ok(gateOf(slot0.includes(LINE)) && withFake(slot0) !== slot0, 'the fake row is registered by ONE added INSTALLERS line (its file is the only other one)');
  const leg = async (label, patched) => {
    const KA = keeperWithInstalls(MUT, REPO, patched, label);
    const dir = path.join(ROOT, 'data-rows-' + label);
    const k1 = mkKeeper(dir, {}, KA);
    const started = k1.installAcme();
    const cf = k1.chromeBuildFacts().install;
    const e = await thr(() => k1.installChromeBuild({ version: '154.0.8099.0' }));
    k1.shutdown();
    const k2 = mkKeeper(dir, {}, KA); // a restart while the fake's step (this pid) still runs
    const re = k2._reattached(), cf2 = k2.chromeBuildFacts().install;
    k2.shutdown();
    return { started: !!(started && started.ok), cfOther: cf.other, refusal: e && e.code, words: e && e.message, re, cf2Other: cf2.other };
  };
  const a = await leg('fake', { [SLOT]: withFake(slot0) });
  ok(gateOf(a.started) && a.cfOther === 'acme', 'the fake holds THE slot: the Chrome-build row says other: acme', a);
  ok(a.refusal === 'install_running' && verdictOf(/an install is already running \(the Acme tool\)/.test(a.words || '')), 'a Chrome download is refused in the fake row\'s own words', a);
  ok(a.re === 'running' && a.cf2Other === 'acme', 'a restart RE-ATTACHES to the fake\'s marker (its row is registered) — the slot stays busy', a);
  // controls: the slot / the refusal with their old kind lists restored ⇒ the fake is not known
  const oldGuard = withFake(slot0).replace('    const row = m ? rows.get(m.kind) : null;', "    const row = m && ['cli', 'cloak', 'chrome-build'].includes(m.kind) ? rows.get(m.kind) : null;");
  const oldWords = cb0.replace('(${busyWords()})', "(${installState.kind === 'chrome-build' ? 'Chrome ' + cbState.version : installState.kind === 'cli' ? 'the browser CLI' : 'CloakBrowser'})");
  ok(oldGuard !== withFake(slot0) && oldWords !== cb0, 'control: the patches (the old kind list in the re-attach, the old words ladder) apply');
  const c = await leg('old', { [SLOT]: oldGuard, [CB]: oldWords });
  ok(c.re === null && c.cf2Other !== 'acme' && !/the Acme tool/.test(c.words || ''), 'control: …the old lists drop the fake\'s marker at a restart (the slot free again) and misname it — exactly what ⑩ catches', c);
}
console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
