#!/usr/bin/env node
// THE APP LOGINS' ROWS KEPT (主开发 r11547 / r11608 — family six, lane hub-loop-stalls). The Vault window's listing of the app
// logins decrypted every app's whole sealed store on the loop at each open, and the run door's one-row lookup did it again at each
// of its ten sites. Now:
//   ① THE FIRST READ: the listing answers «reading» at once and reads ONE STORE A TURN, each file off the loop — RED the release's
//      road (every store decrypted in one call)
//   ② A SECOND OPEN decrypts nothing — RED a copy with no kept rows
//   ③ A STORE RE-SEALED (its file's identity moved) is read again — RED a copy that keeps by name only
//   ④ THE LOCK DROPS every kept row in its OWN act, a quiet lock too — RED a drop on the lock hooks (a quiet lock skips them)
//   ⑤ A LOCK MID-READ: the read ends, nothing kept, the listing answers locked
//   ⑥ A LISTING NOTES NO USE; a reveal does — RED the door without its one condition
//   ⑦ THE ONE-ROW LOOKUP reads the kept rows (no decrypt); before the first read lands it takes the release's road (Ask A) — RED
//      a lookup answered «not read yet»
//   ⑧ THE CENSUSES: the read without a note has ONE caller; ONE registrant of a drop; nothing reads the kept rows but the listing
//      and the lookup — each with a planted control
//   ⑨ THE COST of one store opened and parsed whole on the loop (Ask B: no size bound — a named limit): PRINTED, never judged
//   ⑩ THE READING STATE: the contents list and its inventory say «reading» while the first read runs (V8)
//   ⑪ A STORE THE DOOR REFUSES for another cause than a lock, and ⑫ A DAMAGED STORE: the listing answers that store's error by
//      its code as the release did, never «reading», no read at every ask; a lock and an unlock (⑪) or the store re-sealed (⑫)
//      reads again (r11615 A) — RED each: a copy whose read ends with nothing kept
//   ⑬ A STORE THAT APPEARS AFTER THE READ (an app's first login): the next lookup and the next listing hold it (r11615 B) — RED a
//      copy that watches only the stores it read
// Run: node scripts/test-app-logins-kept.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof n !== 'string') throw new TypeError('ok(cond, name): the name is not a string'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 400) : '')); } };
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const editAnchor = (text, from, to, file) => { const n = text.split(from).length - 1; if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(from).slice(0, 100)} — found ${n} times, one meant`); return text.replace(from, to); };
const quiet = { log() {}, warn() {}, error() {} };
const until = async (cond, ms) => { const t0 = Date.now(); while (!cond()) { if (Date.now() - t0 > ms) return null; await new Promise((r) => setTimeout(r, 5)); } return true; };   // a FACT; its bound a safety net (null past it)
const M = mutantCopies('app-logins-kept', REPO);
const SB = require(path.join(REPO, 'src/secret-box.js'));
const DA = require(path.join(REPO, 'src/desktop-apps.js'));
const VE = require(path.join(REPO, 'src/server/vault-engine.js'));
const VC = require(path.join(REPO, 'src/server/vault-contents.js'));
const PW = 'correct horse battery staple ' + crypto.randomBytes(4).toString('hex');
const T = { now: 1765000000000 };   // the vault's clock: advanced between acts, so a use noted later reads a later time

// a world: a real vault (set up, unlocked) over a scratch data dir and N apps' sealed stores, sealed as the app's service seals them
async function world(tag, { apps = 4, items = 3, AS = require(path.join(REPO, 'src/app-secrets.js')), Engine = VE } = {}) {
  const d = scratch('app-logins-kept-' + tag);
  fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
  const eng = Engine.create({ dataDir: d, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, now: () => T.now });
  await eng.setup(PW);
  const ids = Array.from({ length: apps }, (_, i) => `app${i}`);
  const seal = (id, list) => {
    const m = AS.appSecretsMaster({ dataDir: d }).master;
    const key = crypto.hkdfSync('sha256', m, Buffer.from(id, 'utf8'), Buffer.from('vibespace app-secrets v1', 'utf8'), 32);
    fs.mkdirSync(path.join(d, 'desktop-apps', id, 'portal'), { recursive: true });
    fs.writeFileSync(path.join(d, 'desktop-apps', id, 'portal', DA.SECRETS_STORE_FILE), JSON.stringify({ v: 1, n: list.length, sealed: SB.encWith(Buffer.from(key), JSON.stringify(list)) }));
    m.fill(0);
  };
  const itemsOf = (id, n) => Array.from({ length: n }, (_, j) => ({ label: `${id} login ${j}`, attributes: { user: 'u' + j }, secret: Buffer.from(`s-${id}-${j}`).toString('base64'), content_type: 'text/plain', created: 1760000000 + j, modified: 1760000000 + j }));
  for (const id of ids) seal(id, itemsOf(id, items));
  const door = { vaultRows: () => AS.appSecretRows({ dataDir: d }), vaultList: () => AS.appSecretListing({ dataDir: d }), vaultReveal: (e, f) => AS.appSecretReveal({ dataDir: d }, e, f) };
  const vc = VC.create({ vault: eng, sources: { 'app-secrets': () => door }, now: () => T.now, mono: () => 1e6 });
  return { d, eng, ids, seal, itemsOf, door, vc, AS };
}
// the instrument: decWith calls (the store's decrypt), counted per turn (a lazy setImmediate mark) while COUNT.on
const COUNT = { on: false, n: 0, turn: 0, per: new Map(), armed: false };
const dec0 = SB.decWith;
SB.decWith = function (...a) { if (COUNT.on) { COUNT.n++; if (!COUNT.armed) { COUNT.armed = true; setImmediate(() => { COUNT.armed = false; COUNT.turn++; }); } COUNT.per.set(COUNT.turn, (COUNT.per.get(COUNT.turn) || 0) + 1); } return dec0.apply(this, a); };
const count = (fn) => { COUNT.n = 0; COUNT.per = new Map(); COUNT.on = true; try { return fn(); } finally { COUNT.on = false; } };
// a sealed file read synchronously while SYNC.on (the release's road reads each store with readFileSync on the loop)
const SYNC = { on: false, n: 0 }, rfs0 = fs.readFileSync;
fs.readFileSync = function (p, ...a) { if (SYNC.on && typeof p === 'string' && p.endsWith(path.join('portal', DA.SECRETS_STORE_FILE))) SYNC.n++; return rfs0.call(this, p, ...a); };
const AS_SRC = read('src/app-secrets.js');
const freshAS = (tag, src = AS_SRC) => M.load('src/app-secrets.js', src, tag, src === AS_SRC ? { same: true } : {});   // a module of its own: its own kept rows (the product's copy unpatched: `same`)
const RELEASE_SRC = editAnchor(AS_SRC, "  const k = keptOf(dataDir);\n  if (k && k.rows) return k.rows;\n  return releaseRows({ dataDir });", "  return releaseRows({ dataDir });", 'src/app-secrets.js');   // the release's road: every lookup decrypts every store
const releaseCode = (dataDir, tag) => { try { freshAS(tag, RELEASE_SRC).appSecretRows({ dataDir }); return null; } catch (e) { return String((e && (e.code || e.reason)) || 'error'); } };   // what the release answered (vault-contents' codeOf)
const landed = (AS) => until(() => !!(AS._kept && AS._kept.stores), 30000);

try {
  console.log('① THE FIRST READ — «reading» at once, then ONE STORE A TURN, each file off the loop');
  {
    const AS = freshAS('first');
    const w = await world('first', { apps: 4, items: 3, AS });
    T.now += 1000; const use0 = JSON.stringify(w.eng.lastUse('app-secrets'));   // the sealing's own use (the world sealed through the noted road)
    COUNT.n = 0; COUNT.per = new Map(); COUNT.on = true; SYNC.n = 0; SYNC.on = true;
    const first = w.AS.appSecretListing({ dataDir: w.d }), inCall = COUNT.n;
    const got = await landed(w.AS);
    COUNT.on = false; SYNC.on = false;
    const perTurn = [...COUNT.per.values()], rows = w.AS.appSecretListing({ dataDir: w.d }).rows || [];
    ok(first.reading === true && (first.rows || []).length === 0 && inCall === 0 && got === true && Math.max(0, ...perTurn) === 1 && COUNT.n === w.ids.length && SYNC.n === 0 && rows.length === 12,
      `the listing answers «reading» at once (no decrypt in the call: ${inCall}); the read decrypts ${COUNT.n} stores, at most ${Math.max(0, ...perTurn)} a turn, each file read off the loop (${SYNC.n} synchronous reads); ${rows.length} rows kept`, { perTurn, sync: SYNC.n });
    ok(JSON.stringify(w.eng.lastUse('app-secrets')) === use0, `⑥ the listing's FIRST read notes NO use of the app logins' key (its last use stays the sealing's: ${use0})`);
    COUNT.n = 0; COUNT.per = new Map(); COUNT.on = true; SYNC.n = 0; SYNC.on = true;
    const relRows = freshAS('release-road', RELEASE_SRC).appSecretRows({ dataDir: w.d });
    COUNT.on = false; SYNC.on = false;
    ok(relRows.length === 12 && Math.max(0, ...COUNT.per.values()) === w.ids.length && SYNC.n === w.ids.length,
      `RED (the release's road): one call decrypts all ${Math.max(0, ...COUNT.per.values())} stores in ONE turn, reading ${SYNC.n} files on the loop`);
    console.log('② A SECOND OPEN decrypts nothing');
    T.now += 1000; const use1 = JSON.stringify(w.eng.lastUse('app-secrets'));
    const again = count(() => w.AS.appSecretListing({ dataDir: w.d }));
    ok(!again.reading && (again.rows || []).length === 12 && COUNT.n === 0, `a second open: the kept rows (${(again.rows || []).length}), no decrypt (${COUNT.n})`);
    ok(JSON.stringify(w.eng.lastUse('app-secrets')) === use1, '⑥ a second open (the kept rows) notes no use either');
    const ASnone = freshAS('no-kept', editAnchor(read('src/app-secrets.js'), "  if (!KEPT.apps || KEPT.dir !== path.resolve(String(dataDir || ''))) return null;", "  return null;", 'src/app-secrets.js'));
    ASnone.appSecretListing({ dataDir: w.d }); await until(() => !ASnone._kept.reading, 30000);
    const second = count(() => ASnone.appSecretListing({ dataDir: w.d }));
    ok(second.reading === true, `RED (no kept rows): the second open reads again («reading»)`);
    await until(() => !ASnone._kept.reading, 30000);
    console.log('③ A STORE RE-SEALED is read again');
    w.seal('app1', w.itemsOf('app1', 4));
    const moved = w.AS.appSecretListing({ dataDir: w.d });
    await landed(w.AS);
    const after = w.AS.appSecretListing({ dataDir: w.d }).rows || [];
    ok(moved.reading === true && after.length === 13 && after.some((r) => r.label === 'app1 login 3'), `a re-sealed store (its file's identity moved): the kept rows dropped, read again — ${after.length} rows, the new login listed`);
    const ASname = freshAS('by-name', editAnchor(read('src/app-secrets.js'), "if (identOf(st) !== a.ident) { keptDrop(); return null; }", "if (!st !== !a.ident) { keptDrop(); return null; }", 'src/app-secrets.js'));
    ASname.appSecretListing({ dataDir: w.d }); await landed(ASname);
    w.seal('app2', w.itemsOf('app2', 5));
    const stale = ASname.appSecretListing({ dataDir: w.d }).rows || [];
    ok(!stale.some((r) => r.label === 'app2 login 4'), `RED (kept by name only): the re-sealed store's new login is missing (${stale.filter((r) => r.entry === 'app2').length} rows of app2)`);
    console.log('⑥ A REVEAL is a use');
    T.now += 1000;
    const rv = w.AS.appSecretReveal({ dataDir: w.d }, 'app0', after.find((r) => r.entry === 'app0').field);
    ok(typeof rv === 'string' && (w.eng.lastUse('app-secrets') || {}).at === T.now, 'a REVEAL is a use: noted as before, at its own time');
    console.log('⑦ THE ONE-ROW LOOKUP reads the kept rows');
    w.AS.appSecretListing({ dataDir: w.d }); await landed(w.AS);   // ③'s red re-sealed app2 in this world: the kept rows dropped, read again first
    const look = count(() => w.AS.appSecretRows({ dataDir: w.d })), keptNow = w.AS.appSecretListing({ dataDir: w.d }).rows || [];
    ok(look.length > 0 && JSON.stringify(look) === JSON.stringify(keptNow) && COUNT.n === 0, `the one-row lookup reads the kept rows (${look.length}), no decrypt (${COUNT.n})`);
    console.log('④ THE LOCK DROPS every kept row in its own act — a quiet lock too');
    const r1 = w.eng.lock('door');
    const droppedAtOnce = w.AS._kept.stores === null;
    ok(r1.ok === true && droppedAtOnce, 'the lock act: the kept rows gone when it answers');
    await w.eng.unlock(PW);
    w.AS.appSecretListing({ dataDir: w.d }); await landed(w.AS);
    w.eng.lock('shutdown', { quiet: true });
    ok(w.AS._kept.stores === null, 'a QUIET lock (the shutdown\'s) drops them too, in its own act');
  }
  {
    // RED: a drop on the lock HOOKS (they run only for a lock that is not quiet)
    const veSrc = read('src/server/vault-engine.js');
    const hooked = editAnchor(editAnchor(veSrc, "    for (const fn of dropFns) { try { fn(); } catch { } }\n", '', 'src/server/vault-engine.js'),
      "    if (!quiet) { audit('vault-locked', { ip, why }); announce(); runHooks(lockHooks, 'a lock', why); }",
      "    if (!quiet) { audit('vault-locked', { ip, why }); announce(); runHooks(lockHooks, 'a lock', why); for (const fn of dropFns) { try { fn(); } catch { } } }", 'src/server/vault-engine.js');
    const VEh = M.load('src/server/vault-engine.js', hooked, 'drop-on-hooks');
    const AS = freshAS('quiet-red');
    const w = await world('quiet-red', { apps: 2, items: 2, AS, Engine: VEh });
    AS.appSecretListing({ dataDir: w.d }); await landed(AS);
    w.eng.lock('shutdown', { quiet: true });
    ok(AS._kept.stores !== null, 'RED (the drop on the lock hooks): a quiet lock leaves the kept rows standing');
  }
  console.log('⑤ A LOCK MID-READ — the read ends, nothing kept, the listing answers locked');
  {
    const AS = freshAS('mid');
    const w = await world('mid', { apps: 4, items: 2, AS });
    w.AS.appSecretListing({ dataDir: w.d });
    await new Promise((r) => setImmediate(r)); await new Promise((r) => setImmediate(r));
    w.eng.lock('door');
    const ended = await until(() => !w.AS._kept.reading, 30000);
    const inv = w.vc.list();
    ok(ended === true && w.AS._kept.stores === null && inv.state === 'locked' && (inv.rows || []).length === 0, `a lock between two turns: the read ends (${ended}), nothing kept, the window answers locked (${inv.state})`);
  }
  console.log('⑥ RED — the door without its one condition notes the listing as a use');
  {
    const VEn = M.load('src/server/vault-engine.js', editAnchor(read('src/server/vault-engine.js'), "    if (r && r.ok && opts.use !== false) noteUse(name,", "    if (r && r.ok) noteUse(name,", 'src/server/vault-engine.js'), 'note-always');
    const AS = freshAS('note-red');
    const w = await world('note-red', { apps: 2, items: 2, AS, Engine: VEn });
    T.now += 1000;
    AS.appSecretListing({ dataDir: w.d }); await landed(AS);
    ok((w.eng.lastUse('app-secrets') || {}).at === T.now, 'RED (no condition in the door): the listing\'s read is noted as a use');
  }
  console.log('⑦ BEFORE THE FIRST READ LANDS the lookup takes the release\'s road (Ask A, a named limit)');
  {
    const AS = freshAS('ask-a');
    const w = await world('ask-a', { apps: 2, items: 2, AS });
    const rows = AS.appSecretRows({ dataDir: w.d });
    ok(rows.length === 4 && rows.some((r) => r.label === 'app1 login 1'), `a lookup before any read answers the row (${rows.length} rows): nothing refused that is answered today`);
    const ASnr = freshAS('not-read', editAnchor(read('src/app-secrets.js'), "  return releaseRows({ dataDir });\n}", "  return [];   // «not read yet»\n}", 'src/app-secrets.js'));
    ok(ASnr.appSecretRows({ dataDir: w.d }).length === 0, 'RED (a lookup answered «not read yet»): the row is not found');
  }
  console.log('⑩ THE READING STATE in the list and its inventory');
  {
    const AS = freshAS('reading');
    const w = await world('reading', { apps: 3, items: 2, AS });
    const inv = w.vc.list(), st = (inv.stores || []).find((s) => s.store === 'app-secrets');
    ok(!!st && st.reading === true && (inv.rows || []).filter((r) => r.store === 'app-secrets').length === 0, 'while the first read runs the store says «reading» — never an empty list as if read');
    await landed(AS);
    const inv2 = w.vc.list(), st2 = (inv2.stores || []).find((s) => s.store === 'app-secrets');
    ok(!!st2 && !st2.reading && st2.count === 6, `once landed: ${st2 && st2.count} rows, no reading state`);
    const vw = read('src/lib/vault-window.js');
    ok(/filter\(\(s\) => s && s\.reading\)/.test(vw) && /Reading \{what\}… they appear here in a moment\./.test(vw) && /&& !readingNames\.length\) want\.push\(emptyEl\(t\('Nothing stored here'\)/.test(vw),
      'the window draws the reading line and never «Nothing stored here» while a store reads');
  }
  console.log('⑧ THE CENSUSES');
  {
    const files = [];
    const walk = (dir) => { for (const e of fs.readdirSync(path.join(REPO, dir), { withFileTypes: true })) { const rel = dir + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'node_modules') walk(rel); } else if (/\.(c|m)?js$/.test(e.name)) files.push(rel); } };
    walk('src'); files.push('server.js');
    const noNote = (src) => (String(src).match(/[,(]\s*\{ use: false \}\s*\)/g) || []).length;   // a CALL handed { use: false } (a passthrough's spread is not a caller)
    const hits = files.map((f) => [f, noNote(read(f))]).filter(([, n]) => n > 0);
    const asSrc = read('src/app-secrets.js');
    const listingRoad = /withMaster\(dataDir, \(master\) => itemsFrom\(raw, id, master\), \{ use: false \}\)/.test(asSrc);
    ok(hits.length === 1 && hits[0][0] === 'src/app-secrets.js' && listingRoad, `THE READ WITHOUT A NOTE HAS ONE CALLER — the app logins' listing (${hits.map(([f, n]) => f + ' ×' + n).join(', ')})`);
    const planted = noNote(read('src/server/vault-run-door.js') + "\nconst x = SB.lawfulKey(f, { use: false });\n");
    ok(planted === 1, `RED (a second caller planted): the census counts it (${planted})`);
    const drops = files.filter((f) => /\.onDrop\(/.test(read(f)));
    ok(drops.length === 1 && drops[0] === 'src/app-secrets.js', `who registers a drop: ${drops.join(', ')} (one)`);
    // outside the module: a file that requires src/app-secrets.js and names its `_kept` (other modules' own `_kept` fields are not it)
    const readsKept = (src) => /require\([^)]*app-secrets(?:\.js)?['"]\)/.test(src) && /\._kept\b/.test(src);
    const keptReaders = (asSrc.match(/(?<!function )keptOf\(dataDir\)/g) || []).length, keptExport = files.filter((f) => f !== 'src/app-secrets.js' && readsKept(read(f)));
    ok(keptReaders === 2 && keptExport.length === 0, `nothing reads the kept rows but the listing and the one-row lookup (${keptReaders} readers in the module, ${keptExport.length} outside)`);
    ok(readsKept(read('src/server/mounts-plugins-wiring.js') + "\nconst k = require('../app-secrets.js')._kept.stores;\n") && !readsKept(read('src/server/mounts-plugins-wiring.js')), 'RED (a reader of the kept rows planted outside the module): the census counts it');
  }
  console.log('⑪ ⑫ A STORE THAT CANNOT BE OPENED — its error by its code, as the release answered; never «reading», no read at every ask (r11615 A)');
  {
    const RED_SRC = editAnchor(AS_SRC, "    catch (e) { if ((e && e.code === LOCKED) || epochOf(v) !== ep0) return false; failed = { code: codeOf(e) }; continue; }", "    catch { return false; }", 'src/app-secrets.js');   // bca6400fd: the read ends, nothing kept
    const SEALED = (d, id) => path.join(d, 'desktop-apps', id, 'portal', DA.SECRETS_STORE_FILE);
    // a scene: the cause set, the read run to its end, then two more asks; what the listing and the window answered
    const scene = async (tag, src, cause) => {
      const AS = freshAS(tag, src);
      const w = await world(tag, { apps: 3, items: 2, AS });
      const lk0 = SB.lawfulKey;
      if (cause === 'refused') SB.lawfulKey = () => ({ ok: false, code: 'key-malformed' });   // the store's own key refused — not a lock
      else fs.writeFileSync(SEALED(w.d, 'app1'), JSON.stringify({ v: 1, n: 2, sealed: 'not.a.seal' }));   // a damaged store: its seal cannot be opened
      try {
        const rel = releaseCode(w.d, tag + '-release');
        AS.appSecretListing({ dataDir: w.d });
        const ended = await until(() => !AS._kept.reading, 30000);
        const asks = [];
        count(() => { for (let k = 0; k < 2; k++) { let r = null, code = null; try { r = AS.appSecretListing({ dataDir: w.d }); } catch (e) { code = e.code; } asks.push({ reading: !!(r && r.reading), code, again: !!AS._kept.reading }); } });
        const st = ((w.vc.list().stores) || []).find((s) => s.store === 'app-secrets') || {};
        const out = { rel, ended, asks, decrypts: COUNT.n, window: { error: st.error || null, reading: !!st.reading } };
        await until(() => !AS._kept.reading, 30000);
        // what makes it read again: the cause gone, then the epoch (a lock and an unlock) or the store's identity (re-sealed)
        SB.lawfulKey = lk0;
        if (cause === 'refused') { w.eng.lock('door'); await w.eng.unlock(PW); } else w.seal('app1', w.itemsOf('app1', 2));
        const again = AS.appSecretListing({ dataDir: w.d });
        await landed(AS);
        out.readAgain = again.reading === true && (AS.appSecretListing({ dataDir: w.d }).rows || []).length === 6;
        return out;
      } finally { SB.lawfulKey = lk0; }
    };
    for (const cause of ['refused', 'damaged']) {
      const s = await scene('a-' + cause, AS_SRC, cause);
      ok(s.ended === true && !!s.rel && s.asks.every((a) => a.code === s.rel && !a.reading && !a.again) && s.decrypts === 0 && s.window.error === s.rel && !s.window.reading && s.readAgain,
        `${cause === 'refused' ? '⑪ a store the door REFUSES (its own key, not a lock)' : '⑫ a DAMAGED store (its seal cannot be opened)'}: the listing answers ${s.asks.map((a) => a.code).join(', ')} at each ask — the release's answer (${s.rel}), the window shows it (${s.window.error}); never «reading», no read at an ask (${s.decrypts} decrypts); ${cause === 'refused' ? 'a lock and an unlock' : 'the store re-sealed'} reads again`, s);
      const r = await scene('a-' + cause + '-red', RED_SRC, cause);
      ok(r.asks.some((a) => a.reading || a.again) && !r.asks.some((a) => a.code === r.rel), `RED ${cause} (the read ends with nothing kept): the listing says «reading» and reads again at every ask (${r.asks.map((a) => (a.reading ? 'reading' : a.code) + (a.again ? '+read' : '')).join(', ')})`, r);
    }
  }
  console.log('⑬ A STORE THAT APPEARS AFTER THE READ — the next lookup and the next listing hold it (r11615 B)');
  {
    const RED_SRC = editAnchor(AS_SRC, "    apps.push({ id, ident });   // EVERY app folder, with or without a store (r11615 B)\n", "    if (ident) apps.push({ id, ident });   // bca6400fd: the stores read, only\n", 'src/app-secrets.js');
    const scene = async (tag, src) => {
      const AS = freshAS(tag, src);
      const w = await world(tag, { apps: 2, items: 2, AS });
      fs.mkdirSync(path.join(w.d, 'desktop-apps', 'app9', 'portal'), { recursive: true });   // an app with no store yet
      AS.appSecretListing({ dataDir: w.d }); const read0 = await landed(AS);
      const before = (AS.appSecretListing({ dataDir: w.d }).rows || []).length;
      w.seal('app9', w.itemsOf('app9', 1));   // its FIRST login, sealed after the read
      const has = (rows) => (rows || []).some((r) => r.label === 'app9 login 0');
      const look = has(AS.appSecretRows({ dataDir: w.d }));
      const l1 = AS.appSecretListing({ dataDir: w.d });
      await until(() => !AS._kept.reading, 30000);
      const list = has(l1.rows) || has(AS.appSecretListing({ dataDir: w.d }).rows);
      return { read0, before, look, list };
    };
    const s = await scene('appears', AS_SRC);
    ok(s.read0 === true && s.before === 4 && s.look && s.list, `an app with no store at the read seals its first login: the next one-row lookup holds it (${s.look}) and the next listing does (${s.list})`, s);
    const r = await scene('appears-red', RED_SRC);
    ok(r.read0 === true && !r.look && !r.list, `RED (only the stores read are watched): the new login is in neither the lookup (${r.look}) nor the listing (${r.list})`, r);
  }
  console.log('⑨ THE COST of one store opened and parsed whole on the loop (Ask B: no size bound — a named limit), PRINTED');
  {
    const AS = freshAS('cost');
    const w = await world('cost', { apps: 1, items: 1, AS });
    const big = w.itemsOf('app0', 5200);   // about one megabyte of sealed rows
    w.seal('app0', big);
    const bytes = fs.statSync(path.join(w.d, 'desktop-apps', 'app0', 'portal', DA.SECRETS_STORE_FILE)).size;
    const t0 = process.hrtime.bigint();
    const rows = AS.appSecretRows({ dataDir: w.d });
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    ok(rows.length === 5200, `one store of ${(bytes / 1048576).toFixed(2)} MB opened and parsed whole: ${rows.length} rows`);
    console.log(`  · THE COST (printed, never judged): ${(bytes / 1048576).toFixed(2)} MB of sealed rows opened and parsed on the loop in ${ms.toFixed(1)} ms (this machine, this run)`);
  }
} finally {
  SB.decWith = dec0; fs.readFileSync = rfs0;
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
