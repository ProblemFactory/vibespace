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
//   THE FULL ROUND's FOLLOW (主开发 r11719): ⑭ M1 the window while a store reads (no «nothing stored», no count a number) · ⑮ M2
//   an apps folder that cannot be listed (its code, never «no apps», no read at every ask) · ⑯ M3 a lock and an unlock while the
//   first read waits (the newer ask's read runs, the rows land) · ⑰ M4 the kept row holds the length CLASS · ⑱ M5 a kept error
//   read again after its floor, the same error telling nobody, the lookup straight to the release's road · ⑲ T1 the check at the
//   write · ⑳ T4 the identity before the bytes, the real writer's rename, this hub's own forget; ⑤ reads its scene and gets its
//   red (T1); ⑧ counts every spelling of the option (T2) and plants a second drop registrant (T3) — each with its red
//   THE SECOND FOLLOW (主开发 r11907): ⑭ M1b the window's head sentence carries no number while a store reads · ㉑ E1 a store in
//   error drawn as its error (the view, the contents list's answer, the window's draw, the three languages) · ㉒ M3b the
//   same-error silence decided at the write (an identity moved and an ask answered «reading» during the retry: told) — each with
//   its red; ⑯ and ⑱'s reds decided by the read's own end (T1); ⑧ sees a quoted key and names its limit (T2). THE PAGE'S LAW
//   IS PINNED AS TEXT (vault-window.js runs in a browser): its executed draw is read by the heavy row that opens the Vault
//   window, test-vault-window-chrome (T3)
// Run: node scripts/test-app-logins-kept.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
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
  console.log('⑤ A LOCK MID-READ — the read ends, nothing kept, the listing answers locked (its scene: its own read held at its second store\'s read, none landed)');
  {
    // the read held at its SECOND store's file (a gate), so the lock (and the unlock) fall between two of its turns, every time.
    // 主开发 r14370 (the hosted first-try red of 2.369.451): the scene before (an unlock) ended on the window's list, and an unlocked
    // list asks the listing — a read of ITS folder that nobody waited for; on a slow runner it was still out, the gate counted its
    // stores, held it in this one's place, and this scene's own read landed unheld (formed false, nothing after the unlock). Formed BY
    // CONSTRUCTION: the gate counts this scene's own folder alone, every scene waits out its own world's read before it answers (no read
    // left for the next one's counts), its own second store's read held and nothing kept is awaited as one fact (that its first was decrypted follows from the product's order, never measured); a
    // control not formed is a RED said by name (NOT FORMED; 主开发 r14411: never a skip — a skip is not a green and nobody reads it)
    const scene = async (tag, src, unlock) => {
      const AS = freshAS(tag, src);
      const w = await world(tag, { apps: 4, items: 2, AS });
      const rf0 = fs.promises.readFile; let n = 0, release = () => {}, waited = false; const gate = new Promise((r) => { release = r; });
      const own = w.d + path.sep;
      fs.promises.readFile = async function (p, ...a) { if (typeof p === 'string' && p.startsWith(own) && p.endsWith(path.join('portal', DA.SECRETS_STORE_FILE)) && ++n === 2) { waited = true; await gate; } return rf0.call(this, p, ...a); };
      COUNT.n = 0; COUNT.per = new Map(); COUNT.on = true;
      try {
        w.AS.appSecretListing({ dataDir: w.d });
        // 主开发 r14615: FORMED BY ITS OWN READ ALONE — its own second store held (the read is one store a turn: a store's file is read only
        // after the one before it was decrypted, so its first is decrypted) and nothing landed; no decrypt of another read is asked
        const formed = await until(() => waited, 30000) === true && w.AS._kept.stores === null;
        const before = COUNT.n, nAt = n;   // the decrypts and THIS folder's store reads at the lock
        w.eng.lock('door');
        if (unlock) await w.eng.unlock(PW);
        release();
        const ended = await until(() => !w.AS._kept.reading, 30000);
        // reads: THIS folder's store reads after the release — the read's own positive fact that it read on (a store's file read after the
        // held one means the held one was decrypted: one store a turn); after: the decrypts since the lock
        const out = { formed, ended: ended === true, reads: n - nAt, after: COUNT.n - before, kept: w.AS._kept.stores !== null, state: w.vc.list().state };
        await until(() => !w.AS._kept.reading, 30000);   // the window's list (unlocked) asked a read of its own: waited out here, never the next scene's
        return out;
      } finally { COUNT.on = false; release(); fs.promises.readFile = rf0; }
    };
    const s = await scene('mid', AS_SRC, false);
    ok(s.formed && s.ended && !s.kept && s.state === 'locked', `a lock between two turns (its scene formed): the read ends, nothing kept, the window answers locked (${s.state})`, s);
    const u = await scene('mid-unlock', AS_SRC, true);
    ok(u.formed && u.ended && !u.kept && u.after === 0 && u.reads === 0, `a lock AND an unlock between two turns: the read ends at its next turn — no store of its own read on (${u.reads}) nor decrypted under the new unlock (${u.after}), nothing kept`, u);
    const r = await scene('mid-red', editAnchor(AS_SRC, "    if (epochOf(v) !== ep0) return 'moved';   // a lock (or an unlock) between two turns: the read ends, nothing kept\n", '', 'src/app-secrets.js'), true);
    if (!r.formed) ok(false, 'RED (no check at the turn): NOT FORMED — not held at its own second store\'s read with nothing kept', r);
    else ok(r.reads >= 1 && r.after >= 1, `RED (no check at the turn), BY ITS OWN READ (主开发 r14615): the read begun before the lock reads on in its own folder (${r.reads} stores read after the release) and decrypts under the new unlock (${r.after}) — no foreign decrypt makes it red`, r);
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
    ok(/filter\(\(s\) => s && s\.reading\)/.test(vw) && /Reading \{what\}… they appear here in a moment\./.test(vw) && /&& !readingNames\.length && !failedStores\.length\) want\.push\(emptyEl\(t\('Nothing stored here'\)/.test(vw),
      'the window draws the reading line and never «Nothing stored here» while a store reads (nor while one errs: r11907 E1)');
  }
  console.log('⑧ THE CENSUSES');
  {
    const files = [];
    const walk = (dir) => { for (const e of fs.readdirSync(path.join(REPO, dir), { withFileTypes: true })) { const rel = dir + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'node_modules') walk(rel); } else if (/\.(c|m)?js$/.test(e.name)) files.push(rel); } };
    walk('src'); files.push('server.js');
    // r11719 T2: EVERY SPELLING of the option across the product — the key «use: false» in any object, spaced or not, on a code line:
    // each such line is the ONE caller (the listing's read), a named pass-through, or a named field of another object that never
    // reaches the vault's door; any other line is a second caller, by name
    // r11907 T2: a QUOTED key ('use': false, "use": false) is seen too. ITS LIMIT, named: a shorthand from a variable (const use =
    // false; f({ use })) is not — the census reads spellings of the key, never the value a variable holds
    const COMMENT = /^\s*(\/\/|\*|\/\*)/, USE = /(?:\buse|['"]use['"])\s*:\s*false\b/;
    const useLines = (src) => String(src).split('\n').map((l) => l.replace(/\s\/\/.*$/, '')).filter((l) => !COMMENT.test(l) && USE.test(l));
    const NAMED = [
      ['src/app-secrets.js', /withMaster\(dataDir, \(master\) => itemsFrom\(raw, id, master\), \{ use: false \}\)/, "THE caller: the listing's read (readKept)"],
      ['src/app-secrets.js', /SB\.lawfulKey\(keyFile, \{ hasCiphertext: .*\.\.\.\(use === false \? \{ use: false \} : \{\}\) \}\)/, 'a pass-through: appSecretsMaster to lawfulKey'],
      ['src/app-secrets.js', /appSecretsMaster\(\{ dataDir, \.\.\.\(use === false \? \{ use: false \} : \{\}\) \}\)/, 'a pass-through: withMaster to appSecretsMaster'],
      ['src/secret-box.js', /v\.keyFor\(path\.basename\(keyFile\), \{ keyFile, raw, hasCiphertext, legacy, \.\.\.\(use === false \? \{ use: false \} : \{\}\), \.\.\.\(open \? \{ open: true \} : \{\}\) \}\)/, "a pass-through: lawfulKey to the vault's door"],
      ['src/engine-kernel.js', /const no = \(why, extra = \{\}\) => \(\{ use: false, /, "not the option: a kernel verdict's own field"],
      ['src/exit-reach.js', /const changed = \{ use: false, run: false \};/, "not the option: exit-reach's own change marks"],
      ['src/server/engine-distribution.js', /off = \{ \.\.\.road, use: false, host: null \}/, "not the option: a distribution road's own field"],
    ];
    const census = (pairs) => {
      const unnamed = [], hits = new Map(NAMED.map((n) => [n[2], 0]));
      for (const [f, src] of pairs) for (const l of useLines(src)) { const n = NAMED.find(([nf, re]) => nf === f && re.test(l)); if (n) hits.set(n[2], hits.get(n[2]) + 1); else unnamed.push(`${f}: ${l.trim().slice(0, 90)}`); }
      return { unnamed, hits };
    };
    const asSrc = read('src/app-secrets.js');
    const c = census(files.map((f) => [f, read(f)]));
    ok(c.unnamed.length === 0 && [...c.hits.values()].every((n) => n === 1), `THE READ WITHOUT A NOTE HAS ONE CALLER — every spelling of the option read: ${[...c.hits].map(([w, n]) => `${w} ×${n}`).join('; ')}${c.unnamed.length ? ' — UNNAMED: ' + c.unnamed.join(' | ') : ''}`);
    const planted = census([...files.map((f) => [f, read(f)]), ['src/server/vault-run-door.js', read('src/server/vault-run-door.js') + "\nconst x = SB.lawfulKey(f, {use:false});\n"]]);
    ok(planted.unnamed.length === 1 && /vault-run-door/.test(planted.unnamed[0]), `RED (a second caller planted in another spelling, «{use:false}»): the census names it (${planted.unnamed.join(' | ')})`);
    const quoted = census([...files.map((f) => [f, read(f)]), ['src/server/vault-run-door.js', read('src/server/vault-run-door.js') + "\nconst y = SB.lawfulKey(f, { 'use': false });\n"]]);
    ok(quoted.unnamed.length === 1 && /'use': false/.test(quoted.unnamed[0]), `RED (r11907 T2: a second caller planted with a QUOTED key): the census names it (${quoted.unnamed.join(' | ')}); its limit, named: a shorthand from a variable is not seen`);
    const drops = files.filter((f) => /\.onDrop\(/.test(read(f)));
    ok(drops.length === 1 && drops[0] === 'src/app-secrets.js', `who registers a drop: ${drops.join(', ')} (one)`);
    const plantedDrops = [...files.map((f) => [f, read(f)]), ['src/zz-planted.js', 'vault.onDrop(() => {});\n']].filter(([, s]) => /\.onDrop\(/.test(s)).length;
    ok(plantedDrops === 2, `RED (r11719 T3: a second registrant planted): the drop census counts it (${plantedDrops})`);
    // outside the module: a file that requires src/app-secrets.js and names its `_kept` (other modules' own `_kept` fields are not it)
    const readsKept = (src) => /require\([^)]*app-secrets(?:\.js)?['"]\)/.test(src) && /\._kept\b/.test(src);
    const keptReaders = (asSrc.match(/(?<!function )keptOf\(dataDir\)/g) || []).length, keptExport = files.filter((f) => f !== 'src/app-secrets.js' && readsKept(read(f)));
    ok(keptReaders === 2 && keptExport.length === 0, `nothing reads the kept rows but the listing and the one-row lookup (${keptReaders} readers in the module, ${keptExport.length} outside)`);
    ok(readsKept(read('src/server/mounts-plugins-wiring.js') + "\nconst k = require('../app-secrets.js')._kept.stores;\n") && !readsKept(read('src/server/mounts-plugins-wiring.js')), 'RED (a reader of the kept rows planted outside the module): the census counts it');
  }
  console.log('⑪ ⑫ A STORE THAT CANNOT BE OPENED — its error by its code, as the release answered; never «reading», no read at every ask (r11615 A)');
  {
    const RED_SRC = editAnchor(AS_SRC, "    catch (e) { if ((e && e.code === LOCKED) || epochOf(v) !== ep0) return 'moved'; failed = { code: codeOf(e) }; continue; }", "    catch { return 'moved'; }", 'src/app-secrets.js');   // bca6400fd: the read ends, nothing kept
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
  console.log('⑭ r11719 M1 — WHILE A STORE IS BEING READ no place of the window says nothing is stored, no count of it is a number');
  {
    const VI = require(path.join(REPO, 'src/vault-inventory.js'));
    const rows = [];
    const vr = VI.viewOf(rows, { purpose: 'app-logins', reading: ['app-secrets'] }), g = vr.groups.find((x) => x.id === 'app-logins');
    ok(!!g && g.reading === true && g.rows.length === 0 && vr.counts['app-logins'] === null && vr.counts.all === null,
      `the purpose view «App logins» while its store reads: the group says reading (${g && g.reading}), its count and All's are no number (${vr.counts['app-logins']}, ${vr.counts.all})`, vr.counts);
    const quiet = VI.viewOf(rows, { purpose: 'app-logins' });
    ok(quiet.counts['app-logins'] === 0 && !quiet.groups.find((x) => x.id === 'app-logins').reading, 'no store reading: the counts are numbers, no group says reading (the view as before)');
    const VIR = M.load('src/vault-inventory.js', editAnchor(read('src/vault-inventory.js'), '  const readingP = new Set((reading || []).flatMap((s) => purposesOfStore(s)));', '  const readingP = new Set();', 'src/vault-inventory.js'), 'reading-blind');
    const red = VIR.viewOf(rows, { purpose: 'app-logins', reading: ['app-secrets'] });
    ok(red.counts['app-logins'] === 0 && !red.groups.find((x) => x.id === 'app-logins').reading, `RED (e69cf0d56's draw): the group counts 0 and says nothing of its read (${red.counts['app-logins']})`);
    const vw = read('src/lib/vault-window.js');
    ok(/h\.n\.textContent = g\.error \? '!' : g\.reading \? '…' : String\(g\.rows\.length\);/.test(vw) && /if \(!heldAuto && !g\.reading\) want\.push\(emptyEl\(t\('Nothing stored here'\)/.test(vw) && /errors && errors\[id\] \? '!' : counts\[id\] === null \? '…' : String\(counts\[id\] \|\| 0\)/.test(vw) && /reading: \(d\.stores \|\| \[\]\)\.filter\(\(s\) => s && s\.reading\)\.map\(\(s\) => s\.store\)/.test(vw),
      'the window draws it: the head\'s count and the rail\'s say «…», no «Nothing stored here» under a group that reads, the stores that read handed to the view');
    // r11907 M1b: THE HEAD'S SENTENCE — while any store reads (or errs) it carries no number (its count would leave that store out)
    const HEAD = /else if \(d && !locked && \(d\.stores \|\| \[\]\)\.some\(\(s\) => s && \(s\.reading \|\| s\.error\)\)\) noteText\.textContent = t\('Stored values, sealed in the vault — their number follows once every store is read\. /;
    const M1B = "    else if (d && !locked && (d.stores || []).some((s) => s && (s.reading || s.error))) noteText.textContent = t('Stored values, sealed in the vault — their number follows once every store is read. Showing one asks for the second password again; they stay visible for 5 minutes. Every reveal is recorded.');\n";
    ok(HEAD.test(vw) && !/'\{n\} stored values/.test(M1B), 'M1b: while a store reads (or errs) the head\'s sentence is drawn WITHOUT a number (its own sentence, before the counted one)');
    ok(!HEAD.test(editAnchor(vw, M1B, '', 'src/lib/vault-window.js')), 'RED (ae05b2157\'s head): the counted sentence alone — «{n} stored values» from the rows landed, the store that reads left out');
  }
  console.log('⑮ r11719 M2 — AN APPS FOLDER THAT STANDS AND CANNOT BE LISTED is its error by its code, never «no apps», and is not read again at every ask');
  {
    const scene = async (tag, src) => {
      const AS = freshAS(tag, src);
      const w = await world(tag, { apps: 2, items: 2, AS });
      const base = path.join(w.d, 'desktop-apps'), rd0 = fs.promises.readdir; let lists = 0;
      fs.promises.readdir = async function (p, ...a) { if (p === base) { lists++; throw Object.assign(new Error('EACCES: a stand-in'), { code: 'EACCES' }); } return rd0.call(this, p, ...a); };
      try {
        const asks = [];
        for (let k = 0; k < 5; k++) { let r = null, code = null; try { r = AS.appSecretListing({ dataDir: w.d }); } catch (e) { code = e.code; } asks.push(code || (r && r.reading ? 'reading' : 'rows')); await until(() => !AS._kept.reading, 30000); }
        return { lists, asks };
      } finally { fs.promises.readdir = rd0; }
    };
    const s = await scene('unlisted', AS_SRC);
    ok(s.lists === 1 && s.asks[0] === 'reading' && s.asks.slice(1).every((a) => a === 'EACCES'), `five asks: one listing tried (${s.lists}); the asks after it answered by its code (${s.asks.join(', ')}), never «no apps», never read again`, s);
    const RED = editAnchor(AS_SRC, "  try { dirSt = await fsp.stat(base); } catch (e) { dirSt = null; if (!(e && e.code === 'ENOENT')) failed = { code: codeOf(e) }; }\n  if (dirSt) { try { ids = (await fsp.readdir(base, { withFileTypes: true })).filter((d) => d.isDirectory() && /^[\\w.-]{1,120}$/.test(d.name)).map((d) => d.name); } catch (e) { ids = []; if (!(e && e.code === 'ENOENT')) failed = { code: codeOf(e) }; } }\n",
      "  try { dirSt = await fsp.stat(base); ids = (await fsp.readdir(base, { withFileTypes: true })).filter((d) => d.isDirectory() && /^[\\w.-]{1,120}$/.test(d.name)).map((d) => d.name); } catch { dirSt = null; ids = []; }\n", 'src/app-secrets.js');
    const r = await scene('unlisted-red', RED);
    ok(r.lists >= 5 && r.asks.every((a) => a === 'reading'), `RED (e69cf0d56's read): «no apps» kept under no identity, the next ask drops it — read again at every ask (${r.lists} listings, ${r.asks.join(', ')})`, r);
  }
  console.log('⑯ r11719 M3 — A LOCK AND AN UNLOCK WHILE THE FIRST READ WAITS ON ITS FILE: the ask after the unlock gets its read, the rows land');
  {
    const scene = async (tag, src) => {
      const AS = freshAS(tag, src);
      const w = await world(tag, { apps: 2, items: 2, AS });
      const f0 = path.join(w.d, 'desktop-apps', 'app0', 'portal', DA.SECRETS_STORE_FILE), rf0 = fs.promises.readFile;
      let release = () => {}, waited = false; const gate = new Promise((r) => { release = r; });
      fs.promises.readFile = async function (p, ...a) { if (p === f0 && !waited) { waited = true; await gate; } return rf0.call(this, p, ...a); };
      try {
        AS.appSecretListing({ dataDir: w.d });
        const formed = await until(() => waited, 30000);   // its scene: the first read waits on app0's file
        w.eng.lock('door'); await w.eng.unlock(PW);
        const asked = AS.appSecretListing({ dataDir: w.d });
        release();
        const settled = await until(() => !!AS._kept.stores || !AS._kept.reading, 30000);   // r11907 T1: the read's own end — rows landed, or no read running
        return { formed: formed === true, askedReading: asked.reading === true, settled: settled === true, landed: !!AS._kept.stores, running: !!AS._kept.reading, rows: (AS._kept.stores || []).flatMap((x) => x.rows).length };
      } finally { release(); fs.promises.readFile = rf0; }
    };
    const s = await scene('owed', AS_SRC);
    ok(s.formed && s.askedReading && s.landed && s.rows === 4, `the read that waited ended under a moved epoch; the ask after the unlock (answered «reading») got its own read: ${s.rows} rows landed`, s);
    const RED = editAnchor(AS_SRC, "    if (r === 'moved' && KEPT.owed !== null && KEPT.owed !== ep && KEPT.owed === epochOf(providerOf(dataDir))) startRead(dataDir);\n", '', 'src/app-secrets.js');
    const r = await scene('owed-red', RED);
    ok(r.formed && r.askedReading && r.settled && !r.landed && !r.running, 'RED (no read owed to the newer ask): its scene formed, and when the read ended nothing was kept and no read ran — the window left on «reading»', r);
  }
  console.log('⑰ r11719 M4 — THE KEPT ROW HOLDS THE LENGTH CLASS, never the length');
  {
    const AS = freshAS('class');
    const w = await world('class', { apps: 1, items: 3, AS });
    AS.appSecretListing({ dataDir: w.d }); await landed(AS);
    const kept = AS._kept.stores.flatMap((x) => x.rows), VI = require(path.join(REPO, 'src/vault-inventory.js'));
    const want = w.itemsOf('app0', 3).map((it) => VI.sizeClassOf(Buffer.from(it.secret, 'base64').length));
    ok(kept.length === 3 && kept.every((r, i) => r.size === want[i] && !('bytes' in r)), `the kept rows: a class each (${kept.map((r) => r.size).join(', ')}), no length kept`, kept.map((r) => ({ size: r.size, bytes: r.bytes })));
    const inv = (w.vc.list().rows || []).filter((r) => r.store === 'app-secrets');
    ok(inv.length === 3 && inv.every((r) => r.size === 'short'), `the window's rows keep their class (${inv.map((r) => r.size).join(', ')})`);
    const ASR = freshAS('class-red', editAnchor(AS_SRC, "size: typeof (it && it.secret) === 'string' ? require('./vault-size.js').sizeClassOf(encodedLength(it.secret)) : 'unknown',", "bytes: typeof (it && it.secret) === 'string' ? Buffer.from(it.secret, 'base64').length : null,", 'src/app-secrets.js'));
    const w2 = await world('class-red', { apps: 1, items: 3, AS: ASR });
    ASR.appSecretListing({ dataDir: w2.d }); await landed(ASR);
    ok(ASR._kept.stores.flatMap((x) => x.rows).every((r) => typeof r.bytes === 'number'), 'RED (e69cf0d56\'s row): the exact length of each secret kept until the lock');
  }
  console.log('⑱ r11719 M5 — A KEPT ERROR IS READ AGAIN ONCE ITS FLOOR HAS PASSED; THE SAME ERROR AGAIN TELLS NOBODY; THE LOOKUP GOES STRAIGHT TO THE RELEASE\'S ROAD');
  {
    const scene = async (tag, src) => {
      const AS = freshAS(tag, src);
      const w = await world(tag, { apps: 2, items: 2, AS });
      const pv = SB.vaultForDir(w.d), cc0 = pv.contentsChanged, base = path.join(w.d, 'desktop-apps'), st0 = fs.promises.stat, ss0 = fs.statSync, lk0 = SB.lawfulKey;
      let notices = 0, reads = 0, stats = 0;
      pv.contentsChanged = (...a) => { notices++; return cc0.apply(pv, a); };
      fs.promises.stat = async function (p, ...a) { if (p === base) reads++; return st0.call(this, p, ...a); };
      SB.lawfulKey = () => ({ ok: false, code: 'key-malformed' });   // a cause that moves no identity
      const ask = () => { try { AS.appSecretListing({ dataDir: w.d }); } catch { } };
      try {
        ask(); await until(() => !AS._kept.reading, 30000);
        const kept = (AS._kept.failed || {}).code, n0 = notices, r0 = reads;
        ask(); await until(() => !AS._kept.reading, 30000);
        const inFloor = reads - r0;   // inside the floor: no read
        fs.statSync = function (p, ...a) { if (typeof p === 'string' && p.startsWith(base)) stats++; return ss0.call(this, p, ...a); };
        try { AS.appSecretRows({ dataDir: w.d }); } catch { }
        fs.statSync = ss0;
        AS._kept.failed.at = 0;   // the floor passed (its time moved back by the leg)
        ask(); await until(() => !AS._kept.reading, 30000);
        const same = { reads: reads - r0 - inFloor, notices: notices - n0 };
        SB.lawfulKey = lk0; AS._kept.failed.at = 0;   // the cause cured, the floor passed
        ask(); await until(() => !!AS._kept.stores || !AS._kept.reading, 30000);   // r11907 T1: the read's own end (none started: at once)
        return { kept, inFloor, lookupStats: stats, same, landed: !!AS._kept.stores, running: !!AS._kept.reading };
      } finally { SB.lawfulKey = lk0; pv.contentsChanged = cc0; fs.promises.stat = st0; fs.statSync = ss0; }
    };
    const s = await scene('floor', AS_SRC);
    ok(s.kept === 'key-malformed' && s.inFloor === 0 && s.same.reads === 1 && s.same.notices === 0 && s.landed && s.lookupStats === 0,
      `the error kept (${s.kept}): no read inside its floor (${s.inFloor}); the floor passed, the same error: ONE read, NO notice (${s.same.reads}, ${s.same.notices}); the cause cured: the next ask's read landed the rows; the lookup meanwhile stats nothing kept (${s.lookupStats})`, s);
    const RA = editAnchor(AS_SRC, "    if (!KEPT.reading && Date.now() - (k.failed.at || 0) >= RETRY_FLOOR_MS) startRead(dataDir);", '', 'src/app-secrets.js');
    const ra = await scene('floor-red-a', RA);
    ok(!ra.landed && !ra.running, 'RED (an error kept for the vault\'s whole unlocked life): the cause cured, the floor passed — no read runs, the rows never land', ra);
    const RB = editAnchor(AS_SRC, "  if (!(failed && still === failed.code && !owed) && v && typeof v.contentsChanged === 'function') v.contentsChanged();", "  if (v && typeof v.contentsChanged === 'function') v.contentsChanged();", 'src/app-secrets.js');
    const rb = await scene('floor-red-b', RB);
    ok(rb.same.notices >= 1, `RED (a read that lands the same error tells the window): ${rb.same.notices} notice(s), a window open asks again — the loop`, rb.same);
    const RC = editAnchor(AS_SRC, "  if (KEPT.failed && KEPT.dir === path.resolve(String(dataDir || ''))) return releaseRows({ dataDir });", '', 'src/app-secrets.js');
    const rc = await scene('floor-red-c', RC);
    ok(rc.lookupStats > 0, `RED (the lookup through the kept identities while an error is kept): ${rc.lookupStats} stats before the release's road`, rc);
  }
  console.log('㉑ r11907 E1 — A STORE IN ERROR IS DRAWN AS ITS ERROR: never «nothing stored», never a number');
  {
    const VI = require(path.join(REPO, 'src/vault-inventory.js'));
    const vr = VI.viewOf([], { purpose: 'app-logins', failed: [{ store: 'app-secrets', code: 'EACCES' }] }), g = vr.groups.find((x) => x.id === 'app-logins');
    ok(!!g && !!g.error && g.error.store === 'app-secrets' && g.error.code === 'EACCES' && vr.counts['app-logins'] === null && vr.counts.all === null && !!vr.errors['app-logins'] && !!vr.errors.all,
      `the purpose view «App logins» with its store in error: the group carries the error (${g && g.error && g.error.code}), its count and All's are no number (${vr.counts['app-logins']}, ${vr.counts.all}), the rail is told (errors)`, vr);
    const VIR = M.load('src/vault-inventory.js', editAnchor(read('src/vault-inventory.js'), "  for (const f of failed || []) { if (!f || !f.store) continue; for (const p of purposesOfStore(f.store)) if (!failedP.has(p)) failedP.set(p, { store: String(f.store), code: String(f.code || 'error') }); }\n", '', 'src/vault-inventory.js'), 'failed-blind');
    const red = VIR.viewOf([], { purpose: 'app-logins', failed: [{ store: 'app-secrets', code: 'EACCES' }] });
    ok(red.counts['app-logins'] === 0 && !red.groups.find((x) => x.id === 'app-logins').error, `RED (the window as it always was): the store in error counts 0 and the group says nothing of its error (${red.counts['app-logins']})`);
    // the contents list's own answer (a real vault, the app logins' store failing at its key — a stand-in) drawn by the view
    const AS = freshAS('error-drawn');
    const w = await world('error-drawn', { apps: 1, items: 2, AS }), lk0 = SB.lawfulKey;
    SB.lawfulKey = () => ({ ok: false, code: 'key-malformed' });
    try {
      w.vc.list(); await until(() => !AS._kept.reading, 30000);
      const d = w.vc.list(), so = (d.stores || []).find((x) => x.store === 'app-secrets') || {};
      const v = VI.viewOf(d.rows || [], { purpose: 'app-logins', failed: (d.stores || []).filter((x) => x && x.error).map((x) => ({ store: x.store, code: x.error })) });
      const gv = v.groups.find((x) => x.id === 'app-logins');
      ok(so.error === 'key-malformed' && !so.reading && !!gv && !!gv.error && gv.error.code === 'key-malformed' && v.counts['app-logins'] === null,
        `the contents list answers the store's error (${so.error}); the view draws it as its error, its count no number`, { store: so, counts: v.counts });
    } finally { SB.lawfulKey = lk0; }
    const vw = read('src/lib/vault-window.js');
    ok(/if \(g\.error && st\.purpose !== 'all' && !filtered\) \{ want\.push\(emptyEl\(storeErrorWords\(g\.error\.store, g\.error\.code\), `error-\$\{g\.id\}`\)\); errorSaid\.add\(g\.error\.store\); if \(!g\.rows\.length\) continue; \}/.test(vw)
      && /const notSaid = failedStores\.filter\(\(s\) => !errorSaid\.has\(s\.store\)\);\n    if \(notSaid\.length\) want\.unshift\(emptyEl\(notSaid\.map\(\(s\) => storeErrorWords\(s\.store, s\.error\)\)\.join\(' '\), 'error-stores'\)\);/.test(vw)
      && /else if \(!v\.rows\.length && st\.purpose === 'all' && !readingNames\.length && !failedStores\.length\) want\.push\(emptyEl\(t\('Nothing stored here'\), 'empty-all'\)\);/.test(vw)
      && /railCounts\(v\.counts, v\.errors\);/.test(vw),
      'the window draws it: the group\'s line is the store\'s error (never «Nothing stored here»), the «all» view and a filter say it at the top, the head\'s count and the rail draw «!»');
    // r11910 W2: WHEREVER A COUNT IS DRAWN AS THE ERROR MARK, THE SENTENCE THAT SAYS WHY IS ON THAT VIEW, ONCE: the picked group's line says it
    // whether the group is empty or not (a purpose two stores feed — one's rows drawn, the other in error); the top line says what no
    // group's line said (the rail marks a store in error in every view). RED: the two lines as they were (the group's line only when
    // empty, the top line only in All or under a filter) — a purpose view drawing one store's rows shows the mark and no sentence
    const W2_GROUP = "      if (g.error && st.purpose !== 'all' && !filtered) { want.push(emptyEl(storeErrorWords(g.error.store, g.error.code), `error-${g.id}`)); errorSaid.add(g.error.store); if (!g.rows.length) continue; }\n";
    const w2Said = (text) => /if \(g\.error && st\.purpose !== 'all' && !filtered\) \{ want\.push\(/.test(text) && /if \(notSaid\.length\) want\.unshift/.test(text);
    ok(w2Said(vw), 'W2: a group in error that draws rows says its error too (a purpose view, no filter); the top line says what no group said — once on every view');
    ok(!w2Said(editAnchor(vw, W2_GROUP, "      if (!g.rows.length && g.error) { want.push(emptyEl(storeErrorWords(g.error.store, g.error.code), `error-${g.id}`)); continue; }\n", 'src/lib/vault-window.js')), 'RED (f975e86de\'s line): the error said only under an EMPTY group — a purpose view drawing the other store\'s rows shows «!» and no sentence');
    ok(/t\('\{what\} could not be read — \{why\}\. VibeSpace changed nothing; it is read again by itself\.', \{ what: t\(s\.label \|\| store\), why \}\)/.test(vw) && /EACCES: \(\) => t\('VibeSpace has no permission to read it'\)/.test(vw) && !/could not be read — \{why\}\. Nothing is lost/.test(vw),
      'ONE sentence: the store named, its cause in plain words by its code (the code beside) — r11910 W1: what the hub did («VibeSpace changed nothing»), never «nothing is lost» (it cannot know)');
    ok(/noMatchEl\(v, unread\)/.test(vw) && /t\('No stored value matches “\{q\}” among the values read so far — not searched: \{what\}'/.test(vw) && /t\('No stored value matches “\{q\}” in «\{purpose\}» among the values read so far — not searched: \{what\}', \{ q: st\.q, purpose: purposeWord\(st\.purpose\)/.test(vw) && /t\('No stored value matches these filters among the values read so far — not searched: \{what\}'/.test(vw),
      'a filter over stores still read or in error never answers as if they were empty: it names what it could not search, and in a purpose view the purpose it searched (r11910 W3)');
    ok(/t\('Reading \{what\}… they appear here in a moment\.', \{ what: readingNames\.map\(\(x\) => t\(x\)\)\.join\(', '\) \}\)/.test(vw), 'r11910 W4: the reading line names the stores in the person\'s language');
    const WORDS = ['Stored values, sealed in the vault — their number follows once every store is read. Showing one asks for the second password again; they stay visible for 5 minutes. Every reveal is recorded.', '{what} could not be read — {why}. VibeSpace changed nothing; it is read again by itself.', 'VibeSpace has no permission to read it', 'the disk answered with an error', 'too many files were open at once', 'a file stands where its folder should be', 'its network folder went away', 'its key could not be opened', 'it could not be read', 'No stored value matches these filters among the values read so far — not searched: {what}', 'No stored value matches “{q}” among the values read so far — not searched: {what}', 'No stored value matches “{q}” in «{purpose}» among the values read so far — not searched: {what}'];
    const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js'), has = (txt, k) => txt.includes('\n  ' + JSON.stringify(k) + ':');
    const missing = WORDS.filter((k) => !has(zh, k) || !has(ja, k));
    ok(missing.length === 0, `the three languages: every new sentence has its zh and ja entry (${WORDS.length - missing.length} of ${WORDS.length})`, missing);
  }
  console.log('㉒ r11907 M3b — THE SAME-ERROR SILENCE IS DECIDED AT THE WRITE: an identity moved and an ask answered «reading» during the retry are told');
  {
    const scene = async (tag, src) => {
      const AS = freshAS(tag, src);
      const w = await world(tag, { apps: 2, items: 2, AS });
      const pv = SB.vaultForDir(w.d), cc0 = pv.contentsChanged, lk0 = SB.lawfulKey, rf0 = fs.promises.readFile;
      const f0 = path.join(w.d, 'desktop-apps', 'app0', 'portal', DA.SECRETS_STORE_FILE), f1 = path.join(w.d, 'desktop-apps', 'app1', 'portal', DA.SECRETS_STORE_FILE);
      let notices = 0, hold = false, waited = false, release = () => {}; const gate = new Promise((r) => { release = r; });
      pv.contentsChanged = (...a) => { notices++; return cc0.apply(pv, a); };
      SB.lawfulKey = () => ({ ok: false, code: 'key-malformed' });   // a cause that moves no identity
      fs.promises.readFile = async function (p, ...a) { if (hold && p === f0 && !waited) { waited = true; await gate; } return rf0.call(this, p, ...a); };
      const ask = () => { try { return AS.appSecretListing({ dataDir: w.d }); } catch (e) { return { code: e.code }; } };
      try {
        ask(); await until(() => !AS._kept.reading, 30000);
        const kept = (AS._kept.failed || {}).code;
        AS._kept.failed.at = 0; hold = true;   // the floor passed (its time moved back); the retry will wait on app0's file
        const a = ask();   // ask A: the retry starts; A is answered by the kept error
        const formed = await until(() => waited, 30000) === true;
        const b0 = rf0.call(fs.promises, f1); const bytes = await b0; fs.writeFileSync(f1 + '.mv', bytes); fs.renameSync(f1 + '.mv', f1);   // an identity moves: app1's store re-sealed by a rename
        const n0 = notices;
        const b = ask();   // ask B: the kept error dropped (the identity moved), a read in flight — answered «reading», owed
        release();
        await until(() => !AS._kept.reading, 30000);   // the retry's own end
        return { kept, askA: a && a.code, formed, askB: b && b.reading === true ? 'reading' : (b && b.code) || 'rows', landed: (AS._kept.failed || {}).code || null, notices: notices - n0, running: !!AS._kept.reading };
      } finally { release(); fs.promises.readFile = rf0; SB.lawfulKey = lk0; pv.contentsChanged = cc0; }
    };
    const s = await scene('silence-at-write', AS_SRC);
    ok(s.kept === 'key-malformed' && s.askA === 'key-malformed' && s.formed && s.askB === 'reading' && s.landed === 'key-malformed' && s.notices === 1 && !s.running,
      `its scene: the retry waited on its file, an identity moved, ask B answered «reading»; the retry landed the SAME error — and TOLD the window once (${s.notices}): B asks again, never left on «reading»`, s);
    const RED = editAnchor(editAnchor(AS_SRC, '  const v = providerOf(dataDir), ep0 = epochOf(v);\n', "  const v = providerOf(dataDir), ep0 = epochOf(v), was = KEPT.failed && KEPT.dir === path.resolve(String(dataDir || '')) ? KEPT.failed.code : null;\n", 'src/app-secrets.js'),
      "  if (!(failed && still === failed.code && !owed) && v && typeof v.contentsChanged === 'function') v.contentsChanged();", "  if (!(failed && was === failed.code) && v && typeof v.contentsChanged === 'function') v.contentsChanged();", 'src/app-secrets.js');
    const r = await scene('silence-at-write-red', RED);
    ok(r.formed && r.askB === 'reading' && r.landed === 'key-malformed' && r.notices === 0 && !r.running, `RED (ae05b2157's silence, decided by the error the read began under): its scene formed — nobody told (${r.notices}), no read running: B's window left on «reading»`, r);
  }
  console.log('⑲ r11719 T1 — THE CHECK AT THE WRITE: a lock and an unlock after the last store\'s turn — nothing read before the lock is kept after it');
  {
    const scene = async (tag, src) => {
      const AS = freshAS(tag, src);
      const w = await world(tag, { apps: 1, items: 2, AS });
      fs.mkdirSync(path.join(w.d, 'desktop-apps', 'app9', 'portal'), { recursive: true });   // a second app with no store: its stat is the read's last await
      const base = path.join(w.d, 'desktop-apps'), rd0 = fs.promises.readdir;
      fs.promises.readdir = async function (p, ...a) { const l = await rd0.call(this, p, ...a); return p === base ? l.sort((x, y) => (x.name < y.name ? -1 : 1)) : l; };   // app0 first
      const f9 = path.join(w.d, 'desktop-apps', 'app9', 'portal', DA.SECRETS_STORE_FILE), st0 = fs.promises.stat; let hit = false, decrypted = 0;
      fs.promises.stat = async function (p, ...a) { if (p === f9 && !hit) { hit = true; decrypted = COUNT.n; w.eng.lock('door'); await w.eng.unlock(PW); } return st0.call(this, p, ...a); };
      COUNT.n = 0; COUNT.per = new Map(); COUNT.on = true;
      try {
        AS.appSecretListing({ dataDir: w.d });
        const ended = await until(() => hit && !AS._kept.reading, 30000);
        return { formed: hit && decrypted >= 1, ended: ended === true, kept: !!AS._kept.stores };
      } finally { COUNT.on = false; fs.promises.stat = st0; fs.promises.readdir = rd0; }
    };
    const s = await scene('write-check', AS_SRC);
    ok(s.formed && s.ended && !s.kept, 'its scene formed (app0 decrypted before the lock): the read ended, NOTHING kept after the unlock', s);
    const r = await scene('write-check-red', editAnchor(AS_SRC, "  if (epochOf(v) !== ep0) return 'moved';   // the check AT THE WRITE: nothing read before a lock is kept after it\n", '', 'src/app-secrets.js'));
    ok(r.formed && r.ended && r.kept, 'RED (no check at the write): the rows read before the lock are kept after the unlock', r);
  }
  console.log('⑳ r11719 T4 — THE IDENTITY BEFORE THE BYTES; THE REAL WRITER\'S RENAME; THIS HUB\'S OWN FORGET — each seen by the next listing');
  {
    // the identity order: a store re-sealed right after its bytes were read — kept under the OLDER identity, so the next ask reads again
    const order = async (tag, src) => {
      const AS = freshAS(tag, src);
      const w = await world(tag, { apps: 2, items: 2, AS });
      const f0 = path.join(w.d, 'desktop-apps', 'app0', 'portal', DA.SECRETS_STORE_FILE), rf0 = fs.promises.readFile; let done = false;
      fs.promises.readFile = async function (p, ...a) { const b = await rf0.call(this, p, ...a); if (p === f0 && !done) { done = true; w.seal('app0', w.itemsOf('app0', 3)); } return b; };
      try {
        AS.appSecretListing({ dataDir: w.d }); await landed(AS);
        const l2 = AS.appSecretListing({ dataDir: w.d }); await until(() => !AS._kept.reading, 30000);
        const rows = l2.reading ? (AS.appSecretListing({ dataDir: w.d }).rows || []) : (l2.rows || []);
        return { formed: done, seen: rows.some((r) => r.label === 'app0 login 2') };
      } finally { fs.promises.readFile = rf0; }
    };
    const s = await order('order', AS_SRC);
    ok(s.formed && s.seen, 'a store re-sealed between its read and its decrypt: the next listing reads it again — the new login listed', s);
    const r = await order('order-red', editAnchor(AS_SRC, "    try { raw = await fsp.readFile(sealedOf(dataDir, id), 'utf8'); }", "    try { raw = await fsp.readFile(sealedOf(dataDir, id), 'utf8'); apps[apps.length - 1].ident = identOf(await fsp.stat(sealedOf(dataDir, id))); }", 'src/app-secrets.js'));
    ok(r.formed && !r.seen, 'RED (the identity taken after the bytes): the older rows kept under the newer identity — the new login never listed', r);
    // the real writer (src/app-secrets-seal.js: a temp file renamed over the store), then a listing
    const AS = freshAS('writer');
    const w = await world('writer', { apps: 2, items: 2, AS });
    AS.appSecretListing({ dataDir: w.d }); await landed(AS);
    const m = AS.appSecretsMaster({ dataDir: w.d }).master, key = Buffer.from(crypto.hkdfSync('sha256', m, Buffer.from('app1', 'utf8'), Buffer.from('vibespace app-secrets v1', 'utf8'), 32)); m.fill(0);
    const kf = path.join(w.d, 'seal-key.hex'); fs.writeFileSync(kf, key.toString('hex'), { mode: 0o600 }); key.fill(0);
    const kfd = fs.openSync(kf, 'r'), store1 = path.join(w.d, 'desktop-apps', 'app1', 'portal', DA.SECRETS_STORE_FILE), ino0 = fs.statSync(store1).ino;
    const sealed = spawnSync(process.execPath, [path.join(REPO, 'src/app-secrets-seal.js'), 'seal', store1], { input: JSON.stringify(w.itemsOf('app1', 3)), stdio: ['pipe', 'pipe', 'pipe', kfd], env: { PATH: process.env.PATH || '', VS_APP_SECRETS_FD: '3' }, timeout: 20000 });
    fs.closeSync(kfd); fs.rmSync(kf, { force: true });
    const renamed = sealed.status === 0 && fs.statSync(store1).ino !== ino0;
    const l = AS.appSecretListing({ dataDir: w.d }); await landed(AS);
    const after = AS.appSecretListing({ dataDir: w.d }).rows || [];
    ok(renamed && l.reading === true && after.some((x) => x.label === 'app1 login 2'), `the real writer sealed a third login (a rename: ${renamed}): the next listing read again and holds it`, { status: sealed.status, stderr: String(sealed.stderr || '').slice(0, 160) });
    // this hub's own forget (no bus: the store removed), then a listing
    const f = await AS.forgetAppSecrets({ rec: null, dir: path.join(w.d, 'desktop-apps', 'app1') });
    const l3 = AS.appSecretListing({ dataDir: w.d }); await landed(AS);
    const gone = AS.appSecretListing({ dataDir: w.d }).rows || [];
    ok(f.ok === true && l3.reading === true && !gone.some((x) => x.entry === 'app1') && gone.some((x) => x.entry === 'app0'), `this hub's forget (${f.via}): the next listing read again — app1's logins gone, app0's kept`);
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
