#!/usr/bin/env node
// test-browser-registry-held — data/browser-profiles.json under the store-read law (lane bl-jobs, the remainder of B-f276, 主开发 00:38Z).
// The release's load read the registry in one try: ANY failure but an absent file started from an EMPTY registry, and the boot's
// first commit wrote that empty registry over every profile, run record, pin, lease, lineage row and login fence — and every reader
// that acts on an ABSENCE (the kept sweep, Housekeeping's orphans, a build's removal, the orphan census, the pin heal) acted on it.
// Now a failed read — and bytes that are not a registry — HOLD the store: nothing is written over the file, the acts refuse by name
// (`store_unread`), the absence-readers wait or fail closed, the file is read again off the loop, and the read runs the boot's path
// once. FAST, in-process: a real keeper over a scratch data folder (no browser is started), each leg against a copy that cuts it.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // r12690 (3): a planted number no process holds
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const D = scratch('browser-registry-held'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
process.on('exit', () => { try { fs.rmSync(D, { recursive: true, force: true }); } catch { } });
const MJ = mutantCopies('browser-registry-held', ROOT);
const asRoot = typeof process.getuid === 'function' && process.getuid() === 0;
const plant = (F, body) => { if (asRoot) fs.mkdirSync(F); else { fs.writeFileSync(F, body); fs.chmodSync(F, 0o000); } };
// round wm6qxcqcw (4): a leg root cannot make red (root reads a 000 file — the stand-in is a folder, which no save's rename replaces)
// is SKIPPED BY NAME under root, never green by an early true
const rootSkip = (name) => console.log(`  ○ SKIPPED under root (by name, never a green): ${name} — root reads a 000 file, so the stand-in is a folder no save can replace`);
const unplant = (F, body) => { if (asRoot) { fs.rmdirSync(F); fs.writeFileSync(F, body); } else fs.chmodSync(F, 0o644); };
const bodyOf = (F) => { try { return fs.statSync(F).isDirectory() ? '(a folder)' : (fs.chmodSync(F, 0o644), fs.readFileSync(F, 'utf8')); } catch (e) { return '(' + e.code + ')'; } };
const quiet = { log() { }, warn() { }, error() { } };
const BODY = JSON.stringify({ version: 1, profiles: [{ id: 'bp-0000b001', label: 'work', provider: 'chromium', dir: '/var/empty/vs-work-profile', createdAt: 1, agentUsedAt: Date.now() /* its use stamp stands (主开发 r15012): the load itself has nothing to write, so a rewritten file is the BOOT's */ }], pins: { 'vs-bk-aaaaaaaaaaaa': { profileId: 'bp-0000b001', origin: 'chosen', at: 1 } }, leases: [], browsers: {} });
const KSRC = fs.readFileSync(path.join(ROOT, 'src/server/browser-keeper.js'), 'utf8');
const codeOf = async (fn) => { try { await fn(); return 'answered'; } catch (e) { return (e && e.code) || 'threw'; } };
const flush = async (n = 8) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };

console.log('§1 an UNREADABLE registry is HELD — nothing written over it, the acts refused by name, the boot judges nothing, the read lifts it');
{
  const scene = async (Mod, name, { lift = true } = {}) => {
    const d = path.join(D, name), H = path.join(d, 'home'); fs.mkdirSync(H, { recursive: true });
    const F = path.join(d, 'browser-profiles.json'); plant(F, BODY);
    const k = Mod.create({ dataDir: d, homeDir: H, env: () => ({ HOME: H }), serverSetting: () => undefined, install: false, log: quiet, unreadRetry: { firstMs: 15, maxMs: 30 } });
    const out = { held: k.held ? k.held() : false, words: k.heldWords ? String(k.heldWords() || '') : '' };
    out.create = await codeOf(() => k.createProfile({ label: 'new one', provider: 'chromium' }));
    out.registered = await codeOf(() => k.profileDirRegistered('/var/empty/vs-work-profile'));
    out.attach = await codeOf(() => k.attach({ profileId: 'bp-0000b001', browserKey: 'vs-bk-aaaaaaaaaaaa' }));   // checkpoint 60's cure: by name, never «no profile»
    out.pin = (() => { try { return k.pinForCreate({ priorKey: 'vs-bk-aaaaaaaaaaaa', resume: true }); } catch (e) { return { threw: e && e.code }; } })();
    // piece 6 (browsers.stop) meets this law: the running browsers and the manager's stop refuse by name (never «none runs»)
    out.stopRows = (() => { try { const rows = k.stopRows(); return Array.isArray(rows) ? `listed ${rows.length}` : 'answered'; } catch (e) { return (e && e.code) || 'threw'; } })();
    out.managerStop = await codeOf(() => k.managerStop('bp-0000b001'));   // a refusal's code — or, in a copy without it, the code the stop itself answers
    const b = await k.boot().catch((e) => ({ threw: e && e.message }));
    out.boot = b && b.held ? 'held' : 'ran';
    out.keptWhileHeld = bodyOf(F) === (asRoot ? '(a folder)' : BODY);
    if (!asRoot) fs.chmodSync(F, 0o000);
    let lifts = 0; if (k.onReadAgain) k.onReadAgain(() => { lifts++; });
    if (lift) {
      unplant(F, BODY);
      const keep = setInterval(() => { }, 1000);
      try {
        for (let i = 0; i < 80 && k.held && k.held(); i++) await new Promise((r) => setTimeout(r, 10));
        for (let i = 0; i < 200 && !lifts; i++) await new Promise((r) => setTimeout(r, 10));   // the owed boot, then the waiters
      } finally { clearInterval(keep); }
      await flush();
      out.lifted = !(k.held && k.held()); out.profile = !!(k.profile && k.profile('bp-0000b001')); out.lifts = lifts;
    }
    try { k.shutdown(); } catch { }
    try { require(path.join(ROOT, 'src/store-writer.js')).storeWriter().flushSync(); } catch { }   // lane lg-store-writes (the store writer since U5b met this leg): the owed boot's commit LANDS before the file is read
    out.file = (() => { try { fs.chmodSync(F, 0o644); return JSON.parse(fs.readFileSync(F, 'utf8')).profiles.filter((p) => p && p.id === 'bp-0000b001').length; } catch (e) { return '(' + (e.code || 'unparsed') + ')'; } })();   // the ORIGINAL profile on disk
    out.rewritten = (() => { try { return typeof JSON.parse(fs.readFileSync(F, 'utf8')).host === 'string'; } catch { return false; } })();   // the owed boot's commit stamps the writer
    return out;
  };
  const r = await scene(require(path.join(ROOT, 'src/server/browser-keeper.js')), 'held');
  ok(r.held && /could not be read/.test(r.words), 'browser-profiles.json unreadable at load: HELD, and its words say so', r);
  ok(r.create === 'store_unread' && r.registered === 'store_unread' && r.attach === 'store_unread' && r.pin && r.pin.held === true, 'while held a create is refused by name, «is this folder a profile\'s» answers by name (the kept sweep\'s catch then keeps the folder), the create\'s pin ladder answers «held» — never «no longer exists»', r);
  ok(r.boot === 'held', 'the boot judges NOTHING on the held registry (no reconcile, no orphan census, no first commit)', r);
  // checkpoint 60's red cure, ALSO CURED: an ATTACH while held is refused by name — CONTROL: the refusal cut answers «no profile» (a false
  // answer: the registry is EMPTY because it is unread)
  const ATT = "    refuseIfHeld('attaching a browser');";
  ok(KSRC.split(ATT).length === 2, 'control setup: the attach\'s held refusal is found once');
  const ra = await scene(MJ.load('src/server/browser-keeper.js', anchored(KSRC, ATT, '    /* MUTANT: no held refusal */', 'attach-held-cut'), 'attach-held-cut'), 'held-attach-cut', { lift: false });
  ok(r.attach === 'store_unread' && ra.attach === 'not-found', 'while held an attach is refused by name (store_unread); CONTROL (the refusal cut, in a copy): «no profile» for a profile that may exist — RED', { attach: r.attach, cut: ra.attach });

  // piece 6 (browsers.stop, re-landed for the next block — 主开发 r957/r968): the stop's two keeper doors under this law. While held the
  // registry is EMPTY because it is unread, so its running browsers are UNKNOWN and the manager's stop has no record to judge: each is
  // refused BY NAME. CONTROL (each refusal cut, in a copy): the list answers «none runs» and the stop runs on the empty registry — RED.
  const SR = "    refuseIfHeld('the running browsers');", MS = "    refuseIfHeld('the stop');";
  ok(KSRC.split(SR).length === 2 && KSRC.split(MS).length === 2, 'control setup: the stop\'s two held refusals are found once each');
  const rs = await scene(MJ.load('src/server/browser-keeper.js', anchored(anchored(KSRC, SR, '    ensureLoaded(); /* MUTANT: no held refusal */', 'rows-held-cut'), MS, '    /* MUTANT: no held refusal */', 'stop-held-cut'), 'stop-held-cut'), 'held-stop-cut', { lift: false });
  ok(r.stopRows === 'store_unread' && r.managerStop === 'store_unread', 'while held the running browsers (browsers.stop\'s rows, the list\'s browsers) and the manager\'s stop are refused by name (store_unread)', { rows: r.stopRows, stop: r.managerStop });
  ok(rs.stopRows === 'listed 0' && rs.managerStop === 'not-found', 'CONTROL (both refusals cut, in a copy): «none runs» from the EMPTY unread registry, and the stop RUNS on it — the keeper\'s own stop answers «no browser record» (not-found) for a profile that may be running — RED (round wztkervx5, lens 2: the cut copy\'s outcome asserted, not only «not store_unread»)', { rows: rs.stopRows, stop: rs.managerStop });
  if (asRoot) rootSkip('the held file is kept byte for byte (the boot wrote nothing over it)'); else ok(r.keptWhileHeld, 'nothing is written over the held file', r);
  ok(r.lifted && r.profile && r.lifts === 1 && r.file === 1 && r.rewritten, 'read again OFF the loop: the hold lifts, the profile is back, the OWED boot runs (its commit re-saves the file — the writer stamped), the steps after the boot run once (onReadAgain), the file still holds its profile', r);
  // its read r1 (N3a): a copy whose read skips the owed boot — the file is never re-saved by the boot (nothing judged after the read)
  const OWED = '    if (bootOwed) { bootOwed = false; try { await boot(); }';
  ok(KSRC.split(OWED).length === 2, 'control setup: the anchor of the control «the owed boot at the read» is in browser-keeper.js');
  const ro = await scene(MJ.load('src/server/browser-keeper.js', anchored(KSRC, OWED, '    if (false) { bootOwed = false; try { await boot(); }', 'no-owed-boot'), 'registry-no-owed-boot'), 'held-no-owed-boot');
  ok(ro.lifted && !ro.rewritten, 'CONTROL (the owed boot cut, in a copy): the read lifts the hold but the boot\'s path never runs over what it read', { lifted: ro.lifted, rewritten: ro.rewritten });
  // CONTROL: the release's load (any failure ⇒ an empty registry) — the boot's commit writes the EMPTY registry over the file
  const LOADH = "    else { reg = B.normalizeRegistry(null); if (a.state !== 'missing') holdRegistry(a); }";
  ok(KSRC.split(LOADH).length === 2, 'control setup: the anchor of the control «the release\'s load» is in browser-keeper.js');
  const rx = await scene(MJ.load('src/server/browser-keeper.js', anchored(KSRC, LOADH, "    else { reg = B.normalizeRegistry(null); }   /* MUTANT: the release — any failure is an empty registry */", 'release-load'), 'registry-release'), 'held-release', { lift: false });
  if (asRoot) rootSkip('CONTROL the release\'s load: the boot writes the empty registry over the file');
  ok(!rx.held && rx.boot === 'ran' && (asRoot ? true /* its file half: SKIPPED by name above */ : rx.file === 0), 'CONTROL (the release\'s load, in a copy): no hold — the boot runs on the EMPTY registry and writes over the file (the original profile gone from it)', rx);
  // CONTROL: the save's guard alone cut — a held registry's save writes (the boot is held here, so an act's commit is the road)
  const SAVEG = "    if (heldReg) { if (!heldSaveSaid) { heldSaveSaid = true; log.warn?.(`[browser] a ${STORE_FILE} write was refused: the file could not be read, and nothing is written over it until it reads`); } return false; }";
  ok(KSRC.split(SAVEG).length === 2, 'control setup: the anchor of the control «the save\'s guard» is in browser-keeper.js');
  // the save's guard on its own: a copy whose create no longer refuses — its commit still writes NOTHING while held; a second copy
  // that also cuts the guard writes the one new profile over the held file (every profile in it gone)
  const CREF = "    refuseIfHeld('creating a profile');";
  const cref = KSRC.split('\n').find((l) => l.startsWith(CREF));
  ok(!!cref, 'control setup: the create\'s refusal line is in browser-keeper.js');
  const saveScene = async (src, name) => {
    const d = path.join(D, name), H = path.join(d, 'home'); fs.mkdirSync(H, { recursive: true });
    const F = path.join(d, 'browser-profiles.json'); plant(F, BODY);
    const k = MJ.load('src/server/browser-keeper.js', src, name).create({ dataDir: d, homeDir: H, env: () => ({ HOME: H }), serverSetting: () => undefined, install: false, log: quiet, unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } });
    k.held(); await codeOf(() => k.createProfile({ label: 'new one', provider: 'chromium' }));
    try { k.shutdown(); } catch { }
    try { require(path.join(ROOT, 'src/store-writer.js')).storeWriter().flushSync(); } catch { }   // lane lg-store-writes: what the keeper handed the writer lands before the file is read (else a save over the held file could hide in the queue)
    return bodyOf(F) === (asRoot ? '(a folder)' : BODY);
  };
  const g1 = await saveScene(anchored(KSRC, cref + '\n', '', 'create-refusal-cut'), 'save-guard-only');
  // (the moved line's must 1: the registry's producer refuses while held too — the control cuts it with the save's guard)
  const g0 = await saveScene(anchored(anchored(anchored(KSRC, cref + '\n', '', 'create-refusal-cut'), SAVEG, '    /* MUTANT: no save guard */', 'save-guard-cut'), 'produce: () => { if (heldReg) throw Object.assign(', 'produce: () => { if (false) throw Object.assign(', 'save-producer-cut'), 'save-guard-cut');
  ok(g1, 'the save\'s held check is its FIRST line: with the create\'s refusal cut, nothing is written over the held file', { g1 });
  if (asRoot) rootSkip('CONTROL the save\'s guard cut too: the new registry is written over the held file'); else ok(!g0, 'CONTROL (the guard cut too, in a copy): the new registry is written over the held file — RED', { g0 });
}

console.log('§2 TORN bytes HOLD too — never set aside into an empty, writable registry (here an empty registry deletes folders)');
{
  const d = path.join(D, 'torn'), H = path.join(d, 'home'); fs.mkdirSync(H, { recursive: true });
  const F = path.join(d, 'browser-profiles.json'); fs.writeFileSync(F, '{"version": 1, "profiles": [');
  const k = require(path.join(ROOT, 'src/server/browser-keeper.js')).create({ dataDir: d, homeDir: H, env: () => ({ HOME: H }), serverSetting: () => undefined, install: false, log: quiet, unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } });
  const held = k.held ? k.held() : false, b = await k.boot();   // (on the base there is no held(): a red line, never a TypeError)
  const after = fs.readFileSync(F, 'utf8');
  try { k.shutdown(); } catch { }
  ok(held && b && b.held && after === '{"version": 1, "profiles": [', 'torn bytes: HELD — the boot judges nothing and the bytes stay as they are (no empty registry written over them)', { held, after });
  // a parse that is not a registry (an array, an object without profiles) is CORRUPT — it was a silent EMPTY registry
  const d2 = path.join(D, 'shape'), H2 = path.join(d2, 'home'); fs.mkdirSync(H2, { recursive: true });
  fs.writeFileSync(path.join(d2, 'browser-profiles.json'), JSON.stringify({ version: 1 }));
  const k2 = require(path.join(ROOT, 'src/server/browser-keeper.js')).create({ dataDir: d2, homeDir: H2, env: () => ({ HOME: H2 }), serverSetting: () => undefined, install: false, log: quiet, unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } });
  const h2 = k2.held ? k2.held() : false; try { k2.shutdown(); } catch { }
  ok(h2, 'a registry without its profiles list is held (not a silent empty registry)');
}

console.log('§3 the kept sweep reads no absence while the registry is held');
{
  const KP = fs.readFileSync(path.join(ROOT, 'src/server/browser-kept.js'), 'utf8');
  const SW = "    { const k = kp(); if (k && typeof k.held === 'function' && k.held()) { log.warn?.('[browser-kept] the sweep waits — the profile registry is held'); return Promise.resolve({ held: true }); } }";
  const LV = "    if (typeof k.held === 'function' && k.held()) return true;   // the B-f276 remainder: a HELD registry knows no browser — treated live (nothing removed under it)";
  ok(KP.split(SW).length === 2 && KP.split(LV).length === 2, 'control setup: the anchors of the kept sweep\'s controls are in browser-kept.js');
  const KM = require(path.join(ROOT, 'src/server/browser-kept.js'));
  const heldKeeper = { held: () => true, heldWords: () => 'browser-profiles.json could not be read', ephemeralFor: () => null, profileDirRegistered: () => { throw Object.assign(new Error('held'), { code: 'store_unread' }); }, registeredDirs: () => { throw Object.assign(new Error('held'), { code: 'store_unread' }); } };   // r3786: the registered folders refused too (the reconcile then does not finish)
  const sweepOf = async (Mod, name, keeper = heldKeeper) => { const d = path.join(D, name); fs.mkdirSync(d, { recursive: true }); const ks = Mod.create({ dataDir: d, keeper, log: quiet, sweepEveryMs: 0 }); const r = await ks.sweep(); try { ks.stop && ks.stop(); } catch { } return r; };
  // the CONTROL's keeper answers its registered folders (r3786: so the reconcile finishes and ONLY the held check stands in the pass's way)
  const sw = await sweepOf(KM, 'kept-held'), swx = await sweepOf(MJ.load('src/server/browser-kept.js', anchored(KP, SW, '    /* MUTANT: the sweep runs on a held registry */', 'kept-no-held'), 'kept-no-held'), 'kept-held-mut', { ...heldKeeper, registeredDirs: () => [] });
  ok(sw && sw.held === true && !(swx && swx.held), 'the kept sweep makes NO pass while the registry is held (a named profile\'s folder, a running browser\'s caches); CONTROL (the check cut, in a copy): the pass runs', { sw, swx: swx && Object.keys(swx) });
  ok(/registeredDir\(dir\) \{\n    const k = kp\(\);\n    if \(!k \|\| typeof k\.profileDirRegistered !== 'function'\) return true;\n    try \{ return !!k\.profileDirRegistered\(dir\); \} catch \{ return true; \}/.test(KP),
    'WIRING: the kept sweep\'s «a registered folder» fails CLOSED on the keeper\'s refusal (the held registry throws store_unread there — §1)');
}

console.log('§4 WIRING: the route door, Housekeeping, a build\'s removal, the steps after the boot, the late key, the live fill');
{
  const RB = fs.readFileSync(path.join(ROOT, 'src/routes/browser.js'), 'utf8'), BT = fs.readFileSync(path.join(ROOT, 'src/server/browser-trace.js'), 'utf8');
  const BB = fs.readFileSync(path.join(ROOT, 'src/server/browser-builds-keeper.js'), 'utf8'), MP = fs.readFileSync(path.join(ROOT, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  const BK = fs.readFileSync(path.join(ROOT, 'src/server/browser-key.js'), 'utf8'), BD = fs.readFileSync(path.join(ROOT, 'src/server/browser-dialogs.js'), 'utf8'), WC = fs.readFileSync(path.join(ROOT, 'src/ws-create.js'), 'utf8');
  ok(RB.includes("else if (typeof k.held === 'function' && k.held()) { res.status(503).json({ error: k.heldWords(), code: 'store_unread', unread: k.heldWords() }); return null; }") && /store_unread: 503/.test(RB)
    && RB.includes("if (typeof k.held === 'function' && k.held()) return 0;   // the B-f276 remainder: a held registry names no profile"),
    'every browser route answers 503 store_unread while held (keeperOr503), and the pin heal clears nothing');
  ok((BT.match(/refuseIfKeeperHeld\(\);/g) || []).length === 4 && BT.includes("if (keeper && typeof keeper.held === 'function' && keeper.held()) throw Object.assign(new Error('the profile registry is held"),
    'Housekeeping\'s orphan list, Forget and Adopt refuse by name, the panel says the hold, and the trace boot leaves the sessions open');
  ok(BB.includes("ctx.refuseIfHeld('removing a Chrome build')"), 'a Chrome build\'s removal refuses while held (no profile choosing it, no browser running it is known)');
  ok(MP.includes("if (r && r.held) { heldBoot = true;") && MP.includes('browserKeeper.onReadAgain?.(() => afterBoot())') && MP.includes('.then(() => { if (!heldBoot) return afterBoot(); });'),
    'the steps after the keeper\'s boot (pins, the pin heal, the recorder, the kept sweep) run once the registry reads');
  ok(BK.includes("if (k && typeof k.held === 'function' && k.held()) return done(refused(session, f.id, { ok: false, code: 'store_unread'") && WC.includes('if (pin.held) {') && WC.includes("pin.origin !== 'conversation' && !pin.held"),
    'the late key mints nothing while held; a create keeps the conversation\'s pin as it was (never «no longer exists», never re-pinned)');
  ok(BD.includes("catch (e) { if (e && e.code === 'store_unread') return { ok: false, code: 'store_unread', error: e.message }; st = null; }"), 'the live-fill verdict fails CLOSED on a held registry (it read «no fence»)');
  // its read r1: M1 — a create while held judges its pin ONCE THE REGISTRY READS (over its own facts); S1 — browser-env's own registry
  // reader is unknown (null, fail closed) for a parse that is not a registry; N1 — the trace routes' doors answer the hold by name
  const BE = fs.readFileSync(path.join(ROOT, 'src/server/browser-env.js'), 'utf8'), RT = fs.readFileSync(path.join(ROOT, 'src/routes/browser-trace.js'), 'utf8');
  // its read r2 (M3 / S5 / N11): the wiring of the OWED pin — the keyed create owes it under its key and its record carries the facts;
  // a keyless create's witness carries them; a restored conversation owes it again; the live session's copy follows the verdict
  const BR = fs.readFileSync(path.join(ROOT, 'src/server/boot-restore.js'), 'utf8');
  ok(WC.includes("if (pinOwed) { session._browserPinOwed = pinOwed; try { const ko = require('./server/browser-keeper.js').keeper()?.owePin?.(bk.key, pinOwed); if (ko && ko.kept) session._browserPinOwed = ko.kept; }") && WC.includes('browserPinOwed: session._browserPinOwed || undefined,')
    && WC.includes('spawnPinWitness = { owed: pinOwed, at: Date.now() };') && WC.includes('integrationOn && !pin.held)') && WC.includes('kp.pinVerdictForCreate({ facts: pinFacts, hint, formGroups })'),
    'a create while held OWES its pin: under its key (the keeper judges it at the read, whatever became of the session) and in its record; a keyless one in its start witness; both roads judge through ONE verdict');
  ok(BR.includes("_browserPinOwed: meta.browserPinOwed && typeof meta.browserPinOwed === 'object'") && (BR.match(/activeSessions\.set\(id, session\); oweRestoredPin\(session\);/g) || []).length === 2 && MP.includes('browserKeeper.owePin?.(s._browserKey, { ...s._browserPinOwed, restored: true })') && MP.indexOf('browserKeeper.owePin?.(s._browserKey, { ...s._browserPinOwed, restored: true })') < MP.indexOf('Promise.resolve(gate).catch(() => null).then(() => browserKeeper.boot())') && MP.includes('browserKeeper.onOwedPin?.((key, res) => {')
    && BK.includes('if (witness && typeof witness === \'object\' && witness.owed && k) witness = owedWitness(k, witness);'),
    'a restart before the read: the restored conversation owes its pin again BEFORE the keeper\'s boot (r3 S7: judged first in it); the live session\'s copy and record follow the verdict; the late key judges an owed witness');
  ok(WC.includes('if (kq && typeof kq.owedPending === \'function\' && !kq.owedPending(session._browserKey) && !kq.held()) {') && WC.indexOf('!kq.owedPending(session._browserKey)') > WC.indexOf('activeSessions.set(id, session);')
    && WC.indexOf('!kq.owedPending(session._browserKey)') < WC.indexOf('browserPinOwed: session._browserPinOwed || undefined,'),
    'r3 M4: a create whose owed pin was judged while it was still spawning takes the keeper\'s answer at its registration — before its record is written (no stale facts to re-judge)');

  ok(BE.includes("if (!doc || typeof doc !== 'object' || Array.isArray(doc) || !Array.isArray(doc.profiles)) return null;"), 'browser-env\'s registry reader answers UNKNOWN (null — its sweep spares every folder) for a parse that is not a registry');
  ok((RT.match(/k\.held\(\)\) \{ res\.status\(503\)\.json\(\{ error: k\.heldWords\(\), code: 'store_unread'/g) || []).length === 1 && RT.includes("ctx.keeper.held()) { res.status(503).json({ error: ctx.keeper.heldWords(), code: 'store_unread'"),
    'the trace routes\' two doors (keeperOr503, traceOr503) answer the hold by name — never «no profile bp-…»');
}

console.log('§5 its reads r2 + r3: a create the held registry could not judge OWES its pin — keyed by its browser key, judged right after the read');
{
  const PARENT = 'bk-0000aaaa', KR = 'bk-0000eeee';   // both pinned to «work» in the file
  const K1 = 'bk-0000bbbb', KF = 'bk-0000cccc', KW = 'bk-0000dddd', KH = 'bk-0000ffff', KS = 'bk-00001111', KG = 'bk-00002222';
  const B0 = JSON.parse(BODY);
  const BODY5 = JSON.stringify({ ...B0, profiles: [...B0.profiles, { id: 'bp-0000b002', label: 'home', provider: 'chromium', dir: '/var/empty/vs-home-profile', createdAt: 2 }],
    pins: { [PARENT]: { profileId: 'bp-0000b001', origin: 'chosen', at: 1, by: 'user' }, [KR]: { profileId: 'bp-0000b001', origin: 'chosen', at: 1, by: 'user' } } });
  const owedScene = async (Mod, name) => {
    const d = path.join(D, name), H = path.join(d, 'home'); fs.mkdirSync(H, { recursive: true });
    const F = path.join(d, 'browser-profiles.json'); plant(F, BODY5);
    const order = [];
    const log = { log() { }, error() { }, warn(m) { if (/read again \(held since/.test(String(m))) order.push('read-again'); } };
    const k = Mod.create({ dataDir: d, homeDir: H, env: () => ({ HOME: H }), serverSetting: () => undefined, install: false, log, unreadRetry: { firstMs: 15, maxMs: 30 }, taskGroupCap: () => 2 });
    const out = { held: k.held() };
    out.owe = [
      k.owePin(K1, { facts: { explicit: 'bp-0000b001' }, groupFacts: { cwd: '/w' } }),   // a New Session pick (the conversation stopped since: no session to ask)
      k.owePin(K1, { facts: { priorKey: K1, resume: true } }),   // its resume while still held: weaker facts never replace the pick
      k.owePin(KF, { facts: { fork: true, forkParentKey: PARENT } }),   // a fork of the pinned conversation
      k.owePin(PARENT, { restored: true, facts: { explicit: 'bp-0000b002' } }),   // r3 M4: a RESTORED record's stale facts — its key has a pin: kept
      k.owePin(KR, { facts: { explicit: 'bp-0000b002', priorKey: KR, resume: true } }),   // a resume's own explicit pick over its pin (the ladder's rank)
      k.owePin(KH, { facts: { explicit: 'bp-0000b001', taskGroupDefault: 'bp-0000b001' }, hint: 'task-group' }),   // r3 S10: the dialog's hint downgrades
      k.owePin(KS, { facts: { instanceRef: 'work' }, groupFacts: {}, cap: 1 }),   // r3 S8: the instance default and the cap AT THE START
      k.owePin(KW, { facts: {} }),   // nothing to pick
      k.owePin(KG, { facts: { explicit: 'bp-0000b001' }, formGroups: ['T-form'] }),   // r4 S14: the New Session FORM's pick — judged by the groups it sent (none admits it here)
    ].map((x) => !!(x && x.owed));
    k.onOwedPin((key, res) => order.push(`${key.slice(-4)}:${res.pin ? res.pin.profileId + '/' + res.pin.origin : 'none'}`));
    k.onReadAgain(() => { order.push('lift'); });
    await k.boot().catch(() => null);
    unplant(F, BODY5);
    const keep = setInterval(() => { }, 1000);
    try { for (let i = 0; i < 300 && !order.includes('lift'); i++) await new Promise((r) => setTimeout(r, 10)); } finally { clearInterval(keep); }
    await flush();
    const pf = (x) => { const v = k.pinFor(x); return v ? `${v.profileId}/${v.origin}/${v.at === 1 ? 'at1' : 'now'}` : null; };
    Object.assign(out, { k1: pf(K1), kf: pf(KF), parent: pf(PARENT), kr: pf(KR), kh: pf(KH), ks: pf(KS), kw: pf(KW), kg: pf(KG), cap1: k.groupCapOf(K1), capS: k.groupCapOf(KS), order });
    try { k.shutdown(); } catch { }
    return out;
  };
  const o = await owedScene(require(path.join(ROOT, 'src/server/browser-keeper.js')), 'owed');
  ok(o.held && o.owe.every(Boolean), 'while held each create OWES its pin', o);
  ok(o.k1 === 'bp-0000b001/chosen/now' && o.cap1 === 2, 'at the read the New Session pick is pinned under the conversation\'s key — though no session was there to ask (r2 M3) — and its Task Group cap is stamped (r2 S4); the resume\'s weaker facts did not replace it', o);
  ok(o.kg === null, 'r4 S14: the owed road judges the New Session FORM\'s pick by the groups it sent — a pick they do not admit is never pinned (nor added to «Who can use it») at the read', o);
  ok(o.kf === 'bp-0000b001/conversation/at1' && o.kw === null, 'a fork made while held takes its parent\'s pin as the keeper\'s copy (the parent\'s row verbatim — r2 M1r); nothing to pick pins nothing', o);
  ok(o.parent === 'bp-0000b001/chosen/at1' && o.kr === 'bp-0000b002/chosen/now', 'r3 M4: a RESTORED record\'s facts never re-judge a key that has its pin (judged before, or pinned since by the person); a resume\'s own explicit pick still ranks over its pin', o);
  ok(o.kh === 'bp-0000b001/task-group/now' && o.ks === 'bp-0000b001/instance/now' && o.capS === 1, 'r3 S10 / S8: the owed road takes the dialog\'s hint (its value IS the group\'s default: task-group, not chosen); the instance default and the group cap are the START\'s (the setting is empty now, the group\'s cap is 2 now)', o);
  const ri = o.order.indexOf('read-again');
  ok(ri > 0 && o.order.slice(0, ri).length === 8 && o.order[o.order.length - 1] === 'lift', 'the owed pins are judged right after the read\'s load — BEFORE the owed boot (r2 S3) — and told to the sessions\' copies (r2 N11)', o.order);
  const JUDGE = "    if (!heldReg) { try { judgeOwedPins(); } catch (e) { log.warn?.(`[browser] the pins the creates owed after the read: ${e && e.message}`); } }\n";
  const BOOTL = "    if (bootOwed) { bootOwed = false; try { await boot(); } catch (e) { log.warn?.(`[browser] the boot's path after the read failed: ${e && e.message}`); } }\n";
  const BOOTJ = "    if (owedPins.size) { try { judgeOwedPins(); }";
  const FORK = "      if (pin.profileId && pin.origin === 'conversation' && f.fork && f.forkParentKey && f.forkParentKey !== browserKey) out = copyPin(";
  const KEEP = "    if (owed && owed.restored && pinFor(browserKey)", HINT = "pin = pinVerdictForCreate({ facts: f, hint: owed.hint || null,", CAPV = "owed.cap !== undefined ? { value: owed.cap } : {}";
  const FORMV = 'formGroups: Array.isArray(owed.formGroups) ? owed.formGroups : null })';
  ok([JUDGE, BOOTL, BOOTJ, FORK, KEEP, HINT, CAPV, FORMV].every((x) => KSRC.split(x).length === 2), 'control setup: the read\'s judge, the owed boot, the boot\'s judge, the fork\'s copy, the restored keep, the hint and the start\'s cap are found once');
  const mut = (pairs, tag) => MJ.load('src/server/browser-keeper.js', pairs.reduce((t, [a, b]) => anchored(t, a, b, tag), KSRC), tag);
  const ox = await owedScene(mut([[JUDGE, ''], [BOOTJ, '    if (false) { try { judgeOwedPins(); }']], 'owed-not-judged'), 'owed-not-judged');
  const of = await owedScene(mut([[FORK, '      if (false) out = copyPin(']], 'owed-no-fork-copy'), 'owed-no-fork-copy');
  const okp = await owedScene(mut([[KEEP, '    if (false']], 'owed-no-restored-keep'), 'owed-no-restored-keep');
  const oh = await owedScene(mut([[HINT, 'pin = pinVerdictForCreate({ facts: f, hint: null,'], [CAPV, '{}']], 'owed-no-hint-no-cap'), 'owed-no-hint-no-cap');
  const oa = await owedScene(mut([[JUDGE, ''], [BOOTL, BOOTL + JUDGE]], 'owed-after-boot'), 'owed-after-boot');
  const of2 = await owedScene(mut([[FORMV, 'formGroups: null })']], 'owed-no-form'), 'owed-no-form');
  ok(of2.kg === 'bp-0000b001/chosen/now', 'CONTROL (the owed road hands no form groups, in a copy): the form\'s pick is pinned as the person\'s own choice — RED (r4 S14)', of2);
  ok(ox.k1 === null && ox.kf === null && of.kf === null && of.k1 === 'bp-0000b001/chosen/now', 'CONTROLS: a read that judges no owed pin leaves the pick and the fork unpinned for good (r2 M3); a judge with no fork copy leaves the fork unpinned (r2 M1r) — each RED', { ox, of });
  ok(okp.parent === 'bp-0000b002/chosen/now' && oh.kh === 'bp-0000b001/chosen/now' && oh.capS === 2, 'CONTROLS: without the restored keep the stale facts REVERT the pin (r3 M4); without the hint the group\'s default reads as the person\'s own pick, and without the start\'s cap the group\'s cap of today is stamped (r3 S10 / S8) — each RED', { okp, oh });
  const ra = oa.order.indexOf('read-again');
  ok(ra === 0, 'CONTROL: the judge moved after the owed boot — the read-again line comes first, the pins after (r3 S10: the «before the owed boot» half) — RED', oa.order);
  // r4 S13: a restored record owes BEFORE the keeper loads (the wiring's microtask); the boot then finds the registry HELD — the facts
  // survive to the read and are judged then (a judge before the load met the hold and told «none»: the record cleared, the pick lost)
  const preScene = async (Mod, name) => {
    const d = path.join(D, name), H = path.join(d, 'home'); fs.mkdirSync(H, { recursive: true });
    const F = path.join(d, 'browser-profiles.json'); plant(F, BODY5);
    const told = [];
    const k = Mod.create({ dataDir: d, homeDir: H, env: () => ({ HOME: H }), serverSetting: () => undefined, install: false, log: quiet, unreadRetry: { firstMs: 15, maxMs: 30 } });
    k.onOwedPin((key, res) => told.push(`${key.slice(-4)}:${res.pin ? res.pin.profileId : 'none'}`));
    const owe = k.owePin(KS, { restored: true, facts: { explicit: 'bp-0000b002' } });   // before ANY load
    await k.boot().catch(() => null);
    let lifts = 0; k.onReadAgain(() => { lifts++; });
    unplant(F, BODY5);
    const keep = setInterval(() => { }, 1000);
    try { for (let i = 0; i < 300 && !lifts; i++) await new Promise((r) => setTimeout(r, 10)); } finally { clearInterval(keep); }
    await flush();
    const v = k.pinFor(KS); const out = { owed: !!(owe && owe.owed), pin: v ? `${v.profileId}/${v.origin}` : null, told: told.join(' ') };
    try { k.shutdown(); } catch { }
    return out;
  };
  const LOADED = '    if (loaded && !heldReg) return judgeOwedPin(browserKey, owed);';
  const HELDG = '    if (pin.held) { owedPins.set(browserKey, owed); return { owed: true, kept: owed }; }';
  ok(KSRC.split(LOADED).length === 2 && KSRC.split(HELDG).length === 2, 'control setup: the owe\'s deferral and the judge\'s held guard are found once');
  const pr = await preScene(require(path.join(ROOT, 'src/server/browser-keeper.js')), 'owed-pre-load');
  const prx = await preScene(mut([[LOADED, '    if (!heldReg) return judgeOwedPin(browserKey, owed);'], [HELDG, '']], 'owed-pre-load-cut'), 'owed-pre-load-cut');   // stale-pins: kept (the control plants r3's judge-at-once shape in a copy)
  ok(pr.owed && pr.pin === 'bp-0000b002/chosen' && pr.told === '1111:bp-0000b002', 'r4 S13: an owe made BEFORE the keeper loads survives a HELD boot and is judged at the read — told once, with its pin', pr);
  ok(prx.pin === null && prx.told === '1111:none', 'CONTROL (judged at once before the load, no held guard, in a copy): the verdict meets the hold and tells «none» — the record would be cleared, the pick lost — RED', prx);
  ok(KSRC.indexOf(BOOTJ) > KSRC.indexOf('  async function boot() {') && KSRC.indexOf(BOOTJ) < KSRC.indexOf('    const r = reconcile({ graceMs: 0 });'), 'r4 S13: the boot judges what restored conversations owe BEFORE its reconcile and adoption (the order, as written)');
  // a KEYLESS create's owed start record → the witness its late key restores (the create's own verdict; the start's cap and default)
  const BKm = require(path.join(ROOT, 'src/server/browser-key.js')), Bp = require(path.join(ROOT, 'src/browser-profiles.js'));
  const d5 = path.join(D, 'owed-witness'), H5 = path.join(d5, 'home'); fs.mkdirSync(H5, { recursive: true }); fs.writeFileSync(path.join(d5, 'browser-profiles.json'), BODY5);
  const k5 = require(path.join(ROOT, 'src/server/browser-keeper.js')).create({ dataDir: d5, homeDir: H5, env: () => ({ HOME: H5 }), serverSetting: () => undefined, install: false, log: quiet, taskGroupCap: () => 3 });
  const wPick = BKm.owedWitness(k5, { owed: { facts: { explicit: 'bp-0000b001' }, groupFacts: {}, cap: 1 }, at: 5 });
  const wInst = BKm.owedWitness(k5, { owed: { facts: { instanceRef: 'home' }, groupFacts: {}, cap: null }, at: 5 });
  const wFork = BKm.owedWitness(k5, { owed: { facts: { fork: true, forkParentKey: PARENT } }, at: 5 });
  const wNone = BKm.owedWitness(k5, { owed: { facts: { instanceRef: '' }, cap: null }, at: 5 });
  try { k5.shutdown(); } catch { }
  ok(Bp.isPinWitness(wPick) && wPick.profileId === 'bp-0000b001' && wPick.origin === 'chosen' && wPick.at === 5 && wPick.cap === 1 && Bp.isPinWitness(wInst) && wInst.profileId === 'bp-0000b002' && wInst.origin === 'instance' && wInst.cap === null
    && Bp.isPinWitness(wFork) && wFork.origin === 'conversation' && wFork.at === 1 && Bp.isEmptyPinWitness(wNone),
    'a keyless create\'s owed start record becomes the witness its late key restores: the start\'s pick, the START\'s instance default and cap (r3 S8 — the group\'s cap is 3 today), a fork\'s parent row verbatim, none = the empty witness', { wPick, wInst, wFork, wNone });
}

console.log('§6 its reads r2 (N17) + r3 (N19): a load that THROWS at the read holds the store again — never the owed boot over an empty registry');
{
  const HEAD = '  function loadFrom(read) {\n    let rawDoc = null;\n';
  const REHOLD = "holdRegistry({ code: 'load-threw', why: String((e && e.message) || e) }); return; }";
  ok(KSRC.split(HEAD).length === 2 && KSRC.split(REHOLD).length === 2, 'control setup: the load\'s head and the re-hold are found once');
  const FAULT = HEAD + "    if (read && typeof read.text === 'string') throw new Error('a planted load fault');   /* PLANTED: the read again's load throws */\n";
  const faultScene = async (src, name, until) => {
    const d = path.join(D, name), H = path.join(d, 'home'); fs.mkdirSync(H, { recursive: true });
    const F = path.join(d, 'browser-profiles.json'); plant(F, BODY);
    const k = MJ.load('src/server/browser-keeper.js', src, name).create({ dataDir: d, homeDir: H, env: () => ({ HOME: H }), serverSetting: () => undefined, install: false, log: quiet, unreadRetry: { firstMs: 15, maxMs: 30 } });
    const held0 = k.held(); await k.boot().catch(() => null);
    let lifts = 0; k.onReadAgain(() => { lifts++; });
    unplant(F, BODY);
    const keep = setInterval(() => { }, 1000);
    try { for (let i = 0; i < 300 && !until(k, lifts); i++) await new Promise((r) => setTimeout(r, 10)); } finally { clearInterval(keep); }
    await flush();
    const out = { held0, heldAfter: k.held(), words: String(k.heldWords() || ''), lifts };
    try { k.shutdown(); } catch { }
    try { require(path.join(ROOT, 'src/store-writer.js')).storeWriter().flushSync(); } catch { }   // lane lg-store-writes (as §1 and §2): the owed boot's commit rides the store writer — it LANDS before the file is read (8 setImmediates were a race: red in one zone, 47fd700ed)
    out.file = (() => { try { return JSON.parse(fs.readFileSync(F, 'utf8')).profiles.length; } catch (e) { return '(' + (e.code || 'unparsed') + ')'; } })();
    return out;
  };
  const f1 = await faultScene(anchored(KSRC, HEAD, FAULT, 'load-fault'), 'load-fault', (k) => /load-threw/.test(String(k.heldWords() || '')));
  ok(KSRC.split('heldReg = was; ').length === 2, 'control setup: the catch\'s hold kept (heldReg = was) is found once');
  const f0 = await faultScene(anchored(anchored(anchored(KSRC, HEAD, FAULT, 'load-fault'), REHOLD, '}', 'no-rehold'), 'heldReg = was; ', '', 'no-kept-hold'), 'load-fault-no-rehold', (k, lifts) => lifts > 0);   // the r2-era catch: it only says the throw
  ok(f1.held0 && f1.heldAfter && /load-threw/.test(f1.words) && f1.lifts === 0 && f1.file === 1, 'a load that throws at the read (the read again DID come: its words say load-threw): the store is HELD again, nothing judged, the file keeps its profile', f1);
  ok(f0.lifts === 1 && f0.file === 0, 'CONTROL (no re-hold, in a copy): the owed boot runs over the EMPTY registry and commits it — every profile gone from the file — RED', f0);
  // THE MOVED LINE'S MUST 1, ITS CLASS (主开发 2026-11-19 22:38Z): the registry's bytes are made AT the write — a load that QUEUES
  // a save and then throws restores the hold and empties the registry; the queued write is refused while held (EHELD), never the
  // EMPTY registry over the held file. RED (anchored, in a copy): the producer's guard cut — the empty registry lands.
  const PRODG = 'produce: () => { if (heldReg) throw Object.assign(';
  ok(KSRC.split(PRODG).length === 2, 'control setup: the registry producer\'s held guard is found once');
  const QFAULT = HEAD + "    if (read && typeof read.text === 'string') { save(); throw new Error('a planted load fault after a queued save'); }   /* PLANTED: the load queues a save, then throws */\n";
  const fq = await faultScene(anchored(KSRC, HEAD, QFAULT, 'load-fault-queued'), 'load-fault-queued', (k) => /load-threw/.test(String(k.heldWords() || '')));
  const fqx = await faultScene(anchored(anchored(KSRC, HEAD, QFAULT, 'load-fault-queued'), PRODG, 'produce: () => { if (false) throw Object.assign(', 'no-producer-guard'), 'load-fault-queued-mut', (k) => /load-threw/.test(String(k.heldWords() || '')));
  ok(fq.heldAfter && /load-threw/.test(fq.words) && fq.file === 1, 'must 1\'s class: a read again whose load QUEUED a save and then threw — held again, and the queued write refused while held: the file keeps its profile', fq);
  ok(fqx.heldAfter && fqx.file === 0, 'CONTROL (the producer\'s guard cut, in a copy): the queued save lands the EMPTY registry over the held file — RED', fqx);
}

console.log('§7 round wm6qxcqcw (主开发 03:35Z): the hold is TOLD once in For you; the owes after a restart; the guards whose removal harms most');
{
  const lift = async (k, F, body, until) => { unplant(F, body); const keep = setInterval(() => { }, 1000); try { for (let i = 0; i < 300 && !until(); i++) await new Promise((r) => setTimeout(r, 10)); } finally { clearInterval(keep); } await flush(); };
  const mk = (Mod, d, H, extra = {}) => Mod.create({ dataDir: d, homeDir: H, env: () => ({ HOME: H }), serverSetting: () => undefined, install: false, log: quiet, unreadRetry: { firstMs: 15, maxMs: 30 }, ...extra });
  const dirOf = (name) => { const d = path.join(D, name), H = path.join(d, 'home'); fs.mkdirSync(H, { recursive: true }); return { d, H, F: path.join(d, 'browser-profiles.json') }; };
  // (MUST) ONE For-you item when the hold begins — origin browser, under «Agent browser», its words keyed (zh / ja) — resolved at the read
  const NOTICE_KEY = "VibeSpace cannot read {file}, the file of your browser profiles, right now — so the agent browsers wait. Nothing is written over it, and VibeSpace reads it again by itself.";
  const TORN_KEY = "VibeSpace cannot use {file}, the file of your browser profiles: its bytes are not a whole profile list (torn or damaged) — so the agent browsers wait. Nothing is written over it, and reading it again will not mend it: put back a copy from a backup.";
  const DETAIL_KEY = "If this stays: the file is {path} — check that VibeSpace can read it (its storage answers, its permissions), or put back a copy from a backup; VibeSpace reads it again by itself.";
  const noticeScene = async (Mod, name) => {
    const { d, H, F } = dirOf(name); plant(F, BODY);
    const items = [], done = [];
    const userTodos = { add: (sk, o) => { items.push({ sk, o }); return { id: 'it-b' + items.length }; }, get: (id) => ({ id, status: 'open' }), setStatus: (id, st) => done.push(`${id}:${st}`) };
    const k = mk(Mod, d, H, { userTodos });
    const held = k.held(); await k.boot().catch(() => null); k.held();   // a second look while held files nothing more
    let lifts = 0; k.onReadAgain(() => { lifts++; });
    await lift(k, F, BODY, () => lifts > 0);
    const it = items[0] && items[0].o;
    const tx = (it && it.i18n && it.i18n.text) || {}, dt = (it && it.i18n && Array.isArray(it.i18n.detail) && it.i18n.detail[0]) || {};
    const out = { held, filed: items.length, group: items[0] && items[0].sk, origin: it && it.origin, head: it && it.sessionName, itemKey: it && it.itemKey, key: tx.key, file: tx.params && tx.params.file, code: tx.params && tx.params.code, kind: it && it.kind, urgency: it && it.urgency,
      detailKey: dt.key, detailPath: dt.params && dt.params.path, detailNamesFile: !!(it && typeof it.detail === 'string' && it.detail.includes(F)), done: done.join() };
    try { k.shutdown(); } catch { }
    return out;
  };
  const FILE_N = '    if (!heldSaid) { heldSaid = true; fileHeldNotice();', RES_N = '    resolveHeldNotice();   // round wm6qxcqcw: the notice the hold filed goes with it\n';
  ok(KSRC.split(FILE_N).length === 2 && KSRC.split(RES_N).length === 2, 'control setup: the notice\'s filing and its resolving are found once');
  const n1 = await noticeScene(require(path.join(ROOT, 'src/server/browser-keeper.js')), 'notice');
  const n1x = await noticeScene(MJ.load('src/server/browser-keeper.js', anchored(anchored(KSRC, FILE_N, '    if (!heldSaid) { heldSaid = true;', 'notice-file-cut'), RES_N, '', 'notice-resolve-cut'), 'notice-cut'), 'notice-cut');
  ok(n1.held && n1.filed === 1 && n1.group === 'browser' && n1.origin === 'browser' && n1.head === 'Agent browser' && n1.itemKey === 'browser-registry-held' && n1.key === NOTICE_KEY && n1.file === 'browser-profiles.json' && n1.code === undefined && n1.kind === 'notice' && n1.urgency === 'normal' && n1.done === 'it-b1:done',
    'the hold is told ONCE in For you (origin browser, under «Agent browser», ONE item key, its words keyed with the file named and no raw code — r2 S3; a failed read is a notice) — and that item is resolved at the read', n1);
  ok(n1x.filed === 0 && n1x.done === '', 'CONTROL (no filing, no resolving, in a copy): the hold tells the person nothing — every agent browser stops unsaid — RED', n1x);
  for (const [key, what] of [[NOTICE_KEY, 'notice'], [TORN_KEY, 'torn notice'], [DETAIL_KEY, 'detail']]) for (const lang of ['zh', 'ja']) ok(fs.readFileSync(path.join(ROOT, `src/lib/i18n-${lang}.js`), 'utf8').includes(JSON.stringify(key) + ':'), `the ${what} has its ${lang} row`);
  // its read r2 (N2): the way out (the detail) is a leg — its key, the path named, the English detail naming the file
  const DET_A = 'detail: DET_TEXT(), ', DET_B = ', detail: [{ key: HELD_DETAIL, params: { path: storeFile } }]';
  ok(KSRC.split(DET_A).length === 2 && KSRC.split(DET_B).length === 2, 'control setup: the notice\'s two detail fields are found once');
  const nd = await noticeScene(MJ.load('src/server/browser-keeper.js', anchored(anchored(KSRC, DET_A, '', 'detail-cut-a'), DET_B, '', 'detail-cut-b'), 'notice-detail-cut'), 'notice-detail-cut');
  ok(n1.detailKey === DETAIL_KEY && n1.detailPath === path.join(D, 'notice', 'browser-profiles.json') && n1.detailNamesFile, 'the notice carries its way out: the detail keyed (zh / ja), the file\'s path named in it and in its English words', n1);
  ok(nd.filed === 1 && !nd.detailKey && !nd.detailNamesFile, 'CONTROL (the detail dropped, in a copy): the person reads why but not where the file is nor what to do — RED', nd);
  // its read r1 (M3) + r2 (S1): a run that STOPPED while held left its item open — through the REAL For-you store: the next start that
  // reads the file closes it (found by the ONE item key); one held again re-files the SAME item (the store matches the key), closed at the read
  const UTM = require(path.join(ROOT, 'src/user-todos.js')).UserTodoManager;
  const KREAL = require(path.join(ROOT, 'src/server/browser-keeper.js'));
  const TORN = '{"version": 1, "profiles": [{"id": "bp-0000b0';
  const toTorn = (F) => { if (asRoot) fs.rmdirSync(F); else fs.chmodSync(F, 0o644); fs.writeFileSync(F, TORN); };
  const heldItems = (store) => store.forSession('browser').filter((i) => i.itemKey === 'browser-registry-held');
  const prevRun = async (Mod, name) => {   // run one: held at its boot, files its item, STOPS while held
    const { d, H, F } = dirOf(name); plant(F, BODY);
    const store = new UTM({ dataDir: d, expirySweepMs: 0 });
    const k = mk(Mod, d, H, { userTodos: store }); k.held(); await k.boot().catch(() => null);
    try { k.shutdown(); } catch { }
    // its read r3 (M2): by its words' key (the item-key cut leaves those), among ALL its items (a copy may have closed it already)
    const id = store.idsWhere((i) => i.sessionKey === 'browser' && !!i.i18n && !!i.i18n.text && i.i18n.text.key === NOTICE_KEY)[0];
    return { d, H, F, store, id };
  };
  const staleScene = async (Mod, name, { held }) => {
    const { d, H, F, store, id } = await prevRun(Mod, name);
    if (!held) unplant(F, BODY);
    const k = mk(Mod, d, H, { userTodos: store });
    const h = k.held(); let again = null;
    let whileHeld = null;
    if (held) { let lifts = 0; k.onReadAgain(() => { lifts++; }); await k.boot().catch(() => null); again = heldItems(store).map((i) => i.id).join(); whileHeld = id && store.get(id) ? store.get(id).status : null; await lift(k, F, BODY, () => lifts > 0); }
    const old = id ? store.get(id) : null;
    const out = { held: h, filedByRunOne: !!id, runOneId: id || null, oldStatus: old && old.status, again, whileHeld, openAfter: heldItems(store).length };
    try { k.shutdown(); } catch { } try { store.stop(); } catch { }
    return out;
  };
  const KEYED = 'itemKey: HELD_ITEM_KEY, i18n:';
  ok(KSRC.split(KEYED).length === 2, 'control setup: the filing\'s item key is found once');
  const st1 = await staleScene(KREAL, 'stale-read', { held: false });
  const st2 = await staleScene(KREAL, 'stale-held', { held: true });
  const st1x = await staleScene(MJ.load('src/server/browser-keeper.js', anchored(KSRC, KEYED, 'i18n:', 'item-key-cut'), 'item-key-cut'), 'stale-read-keycut', { held: false });
  ok(st1.filedByRunOne && !st1.held && st1.oldStatus === 'done' && st1.openAfter === 0 && st2.filedByRunOne && st2.held && !!st2.runOneId && st2.again === st2.runOneId && st2.whileHeld === 'open' && st2.oldStatus === 'done' && st2.openAfter === 0,
    'a For-you item a previous run left open (the real store): closed by a start that reads the file; a start held again keeps the SAME item OPEN while held (one open, run one\'s id) and closes it at the read', { st1, st2 });
  // its read r3 (N3): «never closed while held» — CONTROL: both close guards cut (the boot's and the close's own)
  const G_BOOT = '    if (!heldReg) closeStaleHeldNotices();   // its read r1 (M3) / r2 (S2): a boot that READ', G_OWN = '    if (heldReg || !userTodos || typeof userTodos.setStatus';
  ok(KSRC.split(G_BOOT).length === 2 && KSRC.split(G_OWN).length === 2, 'control setup: the two close guards are found once');
  const st2x = await staleScene(MJ.load('src/server/browser-keeper.js', anchored(anchored(KSRC, G_BOOT, '    closeStaleHeldNotices();   // its read r1 (M3) / r2 (S2): a boot that READ', 'close-guard-boot-cut'), G_OWN, '    if (!userTodos || typeof userTodos.setStatus', 'close-guard-own-cut'), 'close-guards-cut'), 'stale-held-guards-cut', { held: true });
  ok(st2x.held && st2x.whileHeld === 'done', 'CONTROL (both close guards cut, in a copy): a start held again closes the item while the store is still held — the person told the hold is over — RED', st2x);
  ok(st1x.filedByRunOne && st1x.oldStatus === 'open', 'CONTROL (the item key cut, in a copy): the start that reads the file cannot find the old item — it stays open over a registry that reads (the person told a hold that is over) — RED', st1x);
  // its read r2 (S2): a read again whose LOAD THROWS late (after the old in-load close) is held again — this hold's item stays OPEN
  const LATE = '    fileHost = reg.host || null;\n', OLDSPOT = "    else { reg = B.normalizeRegistry(null); if (a.state !== 'missing') holdRegistry(a); }\n";
  ok(KSRC.split(LATE).length === 2 && KSRC.split(OLDSPOT).length === 2, 'control setup: the load\'s late line and the old close\'s spot are found once');
  const LATE_FAULT = LATE + "    if (read && typeof read.text === 'string') throw new Error('a planted late load fault');   /* PLANTED: the read again's load throws late */\n";
  const lateScene = async (src, name) => {
    const { d, H, F } = dirOf(name); plant(F, BODY);
    const store = new UTM({ dataDir: d, expirySweepMs: 0 });
    const k = mk(MJ.load('src/server/browser-keeper.js', src, name), d, H, { userTodos: store });
    k.held(); await k.boot().catch(() => null);
    const id = (heldItems(store)[0] || {}).id;
    await lift(k, F, BODY, () => /load-threw/.test(String(k.heldWords() || '')));
    const it = id ? store.get(id) : null;
    const out = { filed: !!id, heldAfter: k.held(), words: /load-threw/.test(String(k.heldWords() || '')), status: it && it.status, open: heldItems(store).length };
    try { k.shutdown(); } catch { } try { store.stop(); } catch { }
    return out;
  };
  const lt = await lateScene(anchored(KSRC, LATE, LATE_FAULT, 'late-fault'), 'late-fault');
  const ltx = await lateScene(anchored(anchored(KSRC, LATE, LATE_FAULT, 'late-fault'), OLDSPOT, OLDSPOT + '    if (!heldReg) closeStaleHeldNotices();   /* MUTANT: the r1 close inside the load */\n', 'close-in-load'), 'late-fault-close-in-load');
  ok(lt.filed && lt.heldAfter && lt.words && lt.status === 'open' && lt.open === 1, 'a read again whose load throws late is held again (load-threw) — and the person\'s item stays OPEN (the close runs only after a load returned)', lt);
  ok(ltx.filed && ltx.heldAfter && ltx.status === 'done' && ltx.open === 0, 'CONTROL (the close back inside the load, in a copy): the store is held again but the item was closed — the person is told the hold is over — RED', ltx);
  // its read r2 (S4): TORN bytes never lift by themselves — the item ASKS the person (an action, high); a failed read is a notice; a hold
  // that turns torn at a read again re-files the same item raised
  const toUnread = (F) => { if (asRoot) { fs.rmSync(F, { force: true }); fs.mkdirSync(F); } else fs.chmodSync(F, 0o000); };   // a failed read again (EACCES; a folder as root)
  const wordsKey = (it) => (it && it.i18n && it.i18n.text && it.i18n.text.key) || null;
  // 主开发 r14965: the copy whose re-file is cut never raises the item, so its wait ends on the copy's own fact, its marked site read (`cutRead`),
  // not on the hundred looks; neither the raise nor the mark in the bound: NOT FORMED, a harness line, never the leg's verdict (r14846)
  let tornAgainRead = 0; globalThis.__brhTornAgainRead = () => { tornAgainRead++; };
  const tornScene = async (Mod, name, { bootTorn, cutRead = null }) => {   // its read r3 (M1): a MODULE — the plain scenes load the real keeper (an unchanged copy is refused)
    const { d, H, F } = dirOf(name); if (bootTorn) fs.writeFileSync(F, TORN); else plant(F, BODY);
    const store = new UTM({ dataDir: d, expirySweepMs: 0 });
    const k = mk(Mod, d, H, { userTodos: store });
    k.held(); await k.boot().catch(() => null);
    const first = heldItems(store)[0] || {};
    const out = { held: k.held(), kind0: first.kind, urgency0: first.urgency, words0: wordsKey(first) };
    if (!bootTorn) {
      toTorn(F);
      const keep = setInterval(() => { }, 1000);
      try {
        for (let i = 0; i < (cutRead ? 1000 : 100) && (heldItems(store)[0] || {}).kind !== 'action' && !(cutRead && cutRead()); i++) await new Promise((r) => setTimeout(r, 10));   // reads again 15–30 ms apart
        if (cutRead && !cutRead() && (heldItems(store)[0] || {}).kind !== 'action') ok(false, 'THE SCENE turns-torn-cut NOT FORMED: neither the raise nor the copy\'s cut site read in its bound — a harness line, never the control\'s verdict');
        await flush();
        const now = heldItems(store);
        Object.assign(out, { kind1: now[0] && now[0].kind, urgency1: now[0] && now[0].urgency, words1: wordsKey(now[0]), same: !!(now[0] && now[0].id === first.id), open1: now.length });
        // its read r3 (N2): a FAILED read after the torn bytes mends nothing — the ask stays raised (several reads again, 15–30 ms apart)
        toUnread(F); await new Promise((r) => setTimeout(r, 250)); await flush();
        const later = heldItems(store)[0] || {};
        Object.assign(out, { held2: k.held(), kind2: later.kind, urgency2: later.urgency, words2: wordsKey(later) });
      } finally { clearInterval(keep); }
    }
    try { k.shutdown(); } catch { } try { store.stop(); } catch { }
    if (!bootTorn && asRoot) { try { fs.rmSync(F, { recursive: true, force: true }); } catch { } }
    return out;
  };
  const RAISE = "kind: torn ? 'action' : 'notice', urgency: torn ? 'high' : 'normal'";
  ok(KSRC.split(RAISE).length === 2, 'control setup: the torn raise is found once');
  const AGAIN = "heldReg.state = a.state; heldMissingAt = 0; fileHeldNotice(); return; }";
  ok(KSRC.split(AGAIN).length === 2, 'control setup: the read again\'s re-file is found once');
  const tb = await tornScene(KREAL, 'torn-boot', { bootTorn: true });
  const tt = await tornScene(KREAL, 'turns-torn', { bootTorn: false });
  const tbx = await tornScene(MJ.load('src/server/browser-keeper.js', anchored(KSRC, RAISE, "kind: 'notice', urgency: 'normal'", 'torn-raise-cut'), 'torn-raise-cut'), 'torn-boot-cut', { bootTorn: true });
  const ttx = await tornScene(MJ.load('src/server/browser-keeper.js', anchored(KSRC, AGAIN, "heldReg.state = a.state; heldMissingAt = 0; if (a.state === 'corrupt') globalThis.__brhTornAgainRead?.(); return; }", 'torn-again-cut'), 'torn-again-cut'), 'turns-torn-cut', { bootTorn: false, cutRead: () => tornAgainRead > 0 });
  ok(tb.held && tb.kind0 === 'action' && tb.urgency0 === 'high' && tb.words0 === TORN_KEY, 'a boot over TORN bytes: held, and the item asks the person (an action, high) in words that say a read again will not mend it', tb);
  ok(tt.held && tt.kind0 === 'notice' && tt.urgency0 === 'normal' && tt.words0 === NOTICE_KEY && tt.kind1 === 'action' && tt.urgency1 === 'high' && tt.words1 === TORN_KEY && tt.same && tt.open1 === 1,
    'a failed read is a notice; the hold turning torn at a read again re-files the SAME item raised, in the torn words', tt);
  ok(tt.held2 && tt.kind2 === 'action' && tt.urgency2 === 'high' && tt.words2 === TORN_KEY, 'its read r3 (N2): a failed read after the torn bytes keeps the ask raised (nothing was mended)', tt);
  ok(tbx.held && tbx.kind0 === 'notice' && tbx.urgency0 === 'normal', 'CONTROL (no raise, in a copy): the torn file is a grey notice outside the badge — a state only the person can end, unasked — RED', tbx);
  ok(ttx.held && ttx.kind0 === 'notice' && ttx.kind1 === 'notice', 'CONTROL (the read again\'s re-file cut, in a copy): a hold that turns torn stays a grey notice — RED', ttx);
  // (1) a RESUME's explicit pick while held, then a restart still held: the restored owe is NEWER than the file's pin — judged, never the
  //     file's older pin kept over the person's newer pick; (2) a restored FORK is judged after its owed parent
  const PA = 'bk-00004444', FK = 'bk-00005555', KX = 'bk-00006666';
  const BODY7 = JSON.stringify({ ...JSON.parse(BODY), profiles: [...JSON.parse(BODY).profiles, { id: 'bp-0000b002', label: 'home', provider: 'chromium', dir: '/var/empty/vs-home-profile', createdAt: 2 }], pins: { [KX]: { profileId: 'bp-0000b001', origin: 'chosen', at: 1, by: 'user' } } });
  const restartScene = async (Mod, name) => {
    const { d, H, F } = dirOf(name); plant(F, BODY7);
    const k = mk(Mod, d, H);
    k.owePin(FK, { restored: true, facts: { fork: true, forkParentKey: PA } });   // restore order: the fork first
    k.owePin(PA, { restored: true, at: 5, facts: { explicit: 'bp-0000b002' } });
    k.owePin(KX, { restored: true, at: 5, facts: { explicit: 'bp-0000b002', priorKey: KX, resume: true } });   // newer than the file's pin (at 1)
    await k.boot().catch(() => null);
    let lifts = 0; k.onReadAgain(() => { lifts++; });
    await lift(k, F, BODY7, () => lifts > 0);
    const pf = (x) => { const v = k.pinFor(x); return v ? `${v.profileId}/${v.origin}` : null; };
    const out = { pa: pf(PA), fk: pf(FK), kx: pf(KX) };
    try { k.shutdown(); } catch { }
    return out;
  };
  const NEWER = '&& Number(pinFor(browserKey).at || 0) >= Number(owed.at || 0)) {', ORDER = '    for (const k of order) { const o = owedPins.get(k); if (o) judgeOwedPin(k, o); }';
  ok(KSRC.split(NEWER).length === 2 && KSRC.split(ORDER).length === 2, 'control setup: the owe-time compare and the parent-first order are found once');
  const r7 = await restartScene(require(path.join(ROOT, 'src/server/browser-keeper.js')), 'restart-held');
  const r7a = await restartScene(MJ.load('src/server/browser-keeper.js', anchored(KSRC, NEWER, ') {', 'restart-no-time'), 'restart-no-time'), 'restart-no-time');
  const r7b = await restartScene(MJ.load('src/server/browser-keeper.js', anchored(KSRC, ORDER, '    for (const [k, o] of all) if (owedPins.has(k)) judgeOwedPin(k, o);', 'restart-no-order'), 'restart-no-order'), 'restart-no-order');
  ok(r7.kx === 'bp-0000b002/chosen' && r7.pa === 'bp-0000b002/chosen' && r7.fk === 'bp-0000b002/conversation', 'after a restart still held: the resume\'s newer explicit pick wins over the file\'s older pin (1); the restored fork is judged after its owed parent and copies its pin (2)', r7);
  ok(r7a.kx === 'bp-0000b001/chosen' && r7b.fk === null, 'CONTROLS: without the time compare the file\'s older pin is kept over the person\'s newer pick (1); in restore order the fork is judged first and copies nothing (2) — each RED', { r7a, r7b });
  // (5a) the orphan census and the tick while held: a daemon of ours that no record keeps is NOT ended (the held registry names none)
  const AB = '/opt/x/agent-browser-linux-x64', NOW7 = Date.now();
  const censusScene = async (Mod, name) => {
    const { d, H, F } = dirOf(name); plant(F, BODY);
    const CFG = path.join(d, 'browser-env'); fs.mkdirSync(CFG, { recursive: true });
    let rows = [{ pid: 9904, ppid: 1, starttime: 444, startedAt: NOW7 - 3 * 3600e3, argv: [AB], env: { AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_CONFIG: path.join(CFG, 'machine-ephemeral-bk-0000000d.json') } }];
    const ended = [];
    const k = mk(Mod, d, H, { liveKeys: () => new Set(), now: () => NOW7, daemonTable: async () => rows, endIdentity: async (pid, st) => { ended.push(`${pid}:${st}`); rows = []; return 'ended'; } });
    await k.boot().catch(() => null);
    await k.tick().catch(() => null);
    await k.orphanCensus('the tick', NOW7 + 3600e3, { force: true });
    const out = { held: k.held(), ended: ended.join() };
    if (!asRoot) fs.chmodSync(F, 0o644);
    try { k.shutdown(); } catch { }
    return out;
  };
  const CG = '    if (heldReg) return Promise.resolve(null);   // the B-f276 remainder: a held registry names no record', TG = "    if (heldReg) return;   // the B-f276 remainder: nothing is judged on a held registry\n";
  ok(KSRC.split(CG).length === 2 && KSRC.split(TG).length === 2, 'control setup: the census\'s and the tick\'s held guards are found once');
  const c7 = await censusScene(require(path.join(ROOT, 'src/server/browser-keeper.js')), 'census-held');
  const c7x = await censusScene(MJ.load('src/server/browser-keeper.js', anchored(anchored(KSRC, CG, CG.replace('if (heldReg)', 'if (false)'), 'census-guard-cut'), TG, '', 'tick-guard-cut'), 'census-held-cut'), 'census-held-cut');
  ok(c7.held && c7.ended === '', 'while held the tick and the orphan census end NO daemon (the held registry names no record — every one would read «unkept»)', c7);
  ok(c7x.ended === '9904:444', 'CONTROL (both guards cut, in a copy): the census ENDS a live browser daemon on the held registry — RED', c7x);
  // (5b) ONE read in flight while the storage hangs; (5c) a «missing» answer right after an unreadable one is read once more
  const readScene = async (Mod, name, mode) => {
    const { d, H, F } = dirOf(name); plant(F, BODY);
    const realRead = fs.promises.readFile; let calls = 0, missingReads = 0;
    const k = mk(Mod, d, H);
    k.held();
    if (mode === 'missing') { fs.rmSync(F, { recursive: true, force: true }); }
    fs.promises.readFile = (f, ...a) => { if (String(f) !== F) return realRead.call(fs.promises, f, ...a); calls++; if (mode === 'hang') return new Promise(() => { }); if (mode === 'missing') { missingReads++; } return realRead.call(fs.promises, f, ...a); };
    let lifted = 0; k.onReadAgain(() => { lifted = missingReads; });
    const keep = setInterval(() => { }, 1000);
    try { for (let i = 0; i < 40 && !(mode === 'missing' && lifted); i++) await new Promise((r) => setTimeout(r, 10)); } finally { clearInterval(keep); fs.promises.readFile = realRead; }
    const out = { calls, liftedAfter: lifted, held: k.held() };
    try { k.shutdown(); } catch { }
    return out;
  };
  const SLOT = '    if (heldP) return;\n    const p = heldP = fs.promises.readFile(storeFile', MISS = "    if (a.state === 'missing' && !heldMissingAt) { heldMissingAt = now(); return; }\n";
  ok(KSRC.split(SLOT).length === 2 && KSRC.split(MISS).length === 2, 'control setup: the one slot and the read once more are found once');
  const h7 = await readScene(require(path.join(ROOT, 'src/server/browser-keeper.js')), 'read-hang', 'hang');
  const h7x = await readScene(MJ.load('src/server/browser-keeper.js', anchored(KSRC, SLOT, '    const p = heldP = fs.promises.readFile(storeFile', 'read-slot-cut'), 'read-hang-cut'), 'read-hang-cut', 'hang');
  ok(h7.calls === 1 && h7.held && h7x.calls > 2, 'ONE read in flight while the storage hangs (the next tries re-arm and wait); CONTROL (the slot cut, in a copy): a new read per try, each holding a pool thread — RED', { h7, h7x });
  // (3) the two other fence readers fail CLOSED on the hold, as liveFillVerdictFor does (a held registry is no «no fences»)
  const BDs = fs.readFileSync(path.join(ROOT, 'src/server/browser-dialogs.js'), 'utf8'), RBs = fs.readFileSync(path.join(ROOT, 'src/routes/browser.js'), 'utf8');
  ok(BDs.includes("catch (e) { if (e && e.code === 'store_unread') return Object.assign([], { held: true }); st = null; }") && BDs.includes("catch (e) { if (e && e.code === 'store_unread') return { targetId: targetId ? String(targetId) : null, origin: null, held: true, holdReason: 'store_unread' }; st = null; }")
    && RBs.includes('const checkActiveTabFence = !!(fencedTabs.held || (fencedTabs.length &&'), 'round wm6qxcqcw (3): fencedTargetsFor answers HELD (the route checks the active tab), liveFillOnTarget a held fence (its callers scrub / mask / refuse) — never «no fences»');
  const m7 = await readScene(require(path.join(ROOT, 'src/server/browser-keeper.js')), 'read-missing', 'missing');
  const m7x = await readScene(MJ.load('src/server/browser-keeper.js', anchored(KSRC, MISS, '', 'read-once-more-cut'), 'read-missing-cut'), 'read-missing-cut', 'missing');
  ok(m7.liftedAfter === 2 && m7x.liftedAfter === 1, 'a «missing» answer right after an unreadable one is read ONCE MORE before an empty start; CONTROL (cut, in a copy): the first «missing» starts empty — RED', { m7, m7x });
}

console.log('§8 主开发 r221 (2026-11-20 14:20Z): a removed profile\'s login values IN MEMORY go AT THE PRESS — never behind the registry\'s write');
{
  // THE STALL is placed in the landing: the process writer's afterLanding HOLDS every step riding browser-profiles.json (the storage
  // has not taken the write). The removal's memory-only credential drops (onProfileDropNow — browser-dialogs' login values) have run
  // when the call returns; what must match the disk (onProfileDrop: the grant row, the passkey store, the marked config) waits; the
  // storage answers — the held steps run, and the rest follows. RED: the tip's order (the memory drop behind the write), in a copy
  const W = require(path.join(ROOT, 'src/store-writer.js')).storeWriter();
  const mk8 = (Mod, name) => { const d = path.join(D, 'r221-' + name), H = path.join(d, 'home'); fs.mkdirSync(H, { recursive: true }); return Mod.create({ dataDir: d, homeDir: H, env: () => ({ HOME: H }), serverSetting: () => undefined, install: false, log: quiet }); };
  const dropScene = async (Mod, name) => {
    const k = mk8(Mod, name); await k.boot().catch(() => null);
    const p = k.createProfile({ label: 'to remove ' + name });
    try { W.flushSync(); } catch { }   // its creation on disk first (the stall is the REMOVAL's)
    const now = [], rides = [];
    if (typeof k.onProfileDropNow === 'function') k.onProfileDropNow((pid) => now.push(pid));
    k.onProfileDrop((pid) => rides.push(pid));
    const held = [], orig = W.afterLanding;
    W.afterLanding = (file, step) => { held.push(step); return new Promise(() => { }); };
    let threw = null; try { k.removeProfile(p.id); } catch (e) { threw = e && e.message; } finally { W.afterLanding = orig; }
    const during = { now: now.slice(), rides: rides.slice(), held: held.length, listed: k.list().profiles.some((x) => x.id === p.id) };
    for (const st of held) { try { st(); } catch { } }   // the storage answers
    const after = { now: now.slice(), rides: rides.slice() };
    try { W.flushSync(); } catch { } try { k.shutdown(); } catch { }
    return { id: p.id, threw, during, after };
  };
  const r = await dropScene(require(path.join(ROOT, 'src/server/browser-keeper.js')), 'real');
  ok(!r.threw && r.during.held >= 1 && !r.during.listed && JSON.stringify(r.during.now) === JSON.stringify([r.id]) && r.during.rides.length === 0 && JSON.stringify(r.after.rides) === JSON.stringify([r.id]) && r.after.now.length === 1,
    'r221: while the storage HOLDS the removal\'s write, the profile\'s memory-only credential drops have RUN at the press (the login values gone while the write is still out) — what must match the disk waits for the landing, then runs once', r);
  const NOW_A = "    for (const fn of [...profileDropNowListeners]) { try { fn(id); } catch { /* best effort */ } }   // r221: a credential's MEMORY goes at the press — never behind the write\n";
  const rx = await dropScene(MJ.load('src/server/browser-keeper.js', anchored(KSRC, NOW_A, '', 'drop-now-cut'), 'drop-now-cut'), 'red');
  ok(rx.during.now.length === 0 && JSON.stringify(rx.after.rides) === JSON.stringify([rx.id]), 'CONTROL (the tip\'s order — the memory drop behind the write, in a copy): the removed profile\'s login values are still in memory while the write is out (red) — and the copy still ran the scene (its landing\'s listeners fired once)', rx);
  const BDS = fs.readFileSync(path.join(ROOT, 'src/server/browser-dialogs.js'), 'utf8');
  ok(/const clearLoginMemory = \(profileId\) => \{ const pid = String\(profileId \|\| ''\); if \(pid\) clearProfileLoginFencesOnStop\(pid, watches\.get\(pid\)\); \};/.test(BDS) && /unsubDrops\.push\(keeper\.onProfileDropNow\(clearLoginMemory\)\)/.test(BDS),
    'r221: the login watch hands its MEMORY clear (clearProfileLoginFencesOnStop — the values, the one-time codes, the in-flight asks, the scrub names) to the keeper\'s at-the-press listeners (a pin: the watch needs a browser)');
  // r346 (主开发 17:15Z — THE LAW: every road that cleared the login memory at the release still clears it): the keeper's lease-tabs drop
  // (dropLeaseTabs) deletes a profile's persisted fence state on TWO roads with no removal — its browser READY AGAIN and not adopted (a
  // fresh Chrome after a crash), and a browser REPLACED — and fires onProfileDrop: the dialogs' clear hangs on BOTH doors, so each road
  // clears the profile's login values in memory. RED: the tip's single subscription (the at-the-press door only), in a copy
  const LFM = require(path.join(ROOT, 'src/server/browser-login-fill.js'));
  const dlgScene = (DMod, tag) => {
    const nowL = new Set(), rideL = new Set();
    const keeper = { onProfileDropNow: (fn) => { nowL.add(fn); return () => nowL.delete(fn); }, onProfileDrop: (fn) => { rideL.add(fn); return () => rideL.delete(fn); }, loginFenceStateOf: () => ({ fences: [] }) };
    const d = DMod.create({ keeper, log: quiet });
    const pid = 'bp-r346' + tag, out = {};
    for (const road of ['ready-not-adopted', 'replaced', 'removal']) {
      const tid = `T-r346-${tag}-${road}`;
      LFM.rememberFilledSecrets(tid, 0, [`a login value (${road})`], pid);
      const before = LFM.valuesForTarget(tid).length;
      for (const fn of [...(road === 'removal' ? nowL : rideL)]) fn(pid);   // the lease-tabs drop, as either road fires it — or the removal's press (the at-the-press door)
      out[road] = { before, after: LFM.valuesForTarget(tid).length };
    }
    const doors = { now: nowL.size, ride: rideL.size };
    try { d.shutdown(); } catch { } try { LFM.clearFilledSecretsForProfile(pid); } catch { }
    return { ...out, doors, unsubscribed: nowL.size + rideL.size };
  };
  const dg = dlgScene(require(path.join(ROOT, 'src/server/browser-dialogs.js')), 'real');
  ok(dg['ready-not-adopted'].before === 1 && dg['ready-not-adopted'].after === 0 && dg.replaced.before === 1 && dg.replaced.after === 0 && dg.removal.before === 1 && dg.removal.after === 0 && dg.doors.now === 1 && dg.doors.ride === 1 && dg.unsubscribed === 0,
    'r346: the dialogs\' clear hangs on BOTH doors — a profile\'s browser ready again and not adopted, and a browser replaced (the lease-tabs drop) clear its login values in memory; the removal clears them at the press; the watch\'s end lets both go', dg);
  const BOTH_A = "  if (keeper && typeof keeper.onProfileDrop === 'function') unsubDrops.push(keeper.onProfileDrop(clearLoginMemory));\n";
  const dgx = dlgScene(MJ.load('src/server/browser-dialogs.js', anchored(BDS, BOTH_A, '', 'drop-door-cut'), 'drop-door-cut'), 'red');
  ok(dgx['ready-not-adopted'].after === 1 && dgx.replaced.after === 1 && dgx.removal.after === 0, 'CONTROL (the tip\'s single subscription — the at-the-press door only, in a copy): a fresh browser not adopted and a replaced browser leave the profile\'s login values in memory after the keeper deleted its fence state (red)', dgx);
  const KS8 = fs.readFileSync(path.join(ROOT, 'src/server/browser-keeper.js'), 'utf8');
  ok(/\(ev\.kind === 'browser-ready' && !ev\.adopted\)\)\) \{ dropLeaseTabs\(ev\.profileId\);/.test(KS8) && /if \(replaced\) \{ const n = dropLeaseTabs\(rec\.profileId\);/.test(KS8) && /function dropLeaseTabs\(profileId\) \{[\s\S]{0,700}for \(const fn of \[\.\.\.profileDropListeners\]\) \{ try \{ fn\(pid\); \}/.test(KS8),
    'r346: the keeper\'s two roads into the lease-tabs drop (a browser ready and not adopted; a replaced browser) fire the drop door the dialogs hang on (pins: the roads need a browser)');
}

console.log('§B-456e THE HUB HALF FOR A PAIRED MACHINE (主开发 r12253 rulings 1 + 2, r12468): a record on a paired machine is judged by its stamp alone — a copy holds the other VibeSpace\'s, asks the machine NOTHING, offers no End, and deletes the record only');
{
  const HMK = require(path.join(ROOT, 'src/hub-mark.js'));
  const PI = require(path.join(ROOT, 'src/proc-identity.js'));
  const KR = require(path.join(ROOT, 'src/server/browser-keeper.js'));
  const PID = 'bp-0000e001', MACHINE = 'dev-mac', START = PI.starttimeOf(process.pid);
  const PM = await import(path.join(ROOT, 'src/lib/browser-panel-model.js'));
  const BPR = require(path.join(ROOT, 'src/browser-profiles.js'));
  // a folder whose id file names a PRIOR id is KNOWN a copy (hub-mark's own test); the record's stamp is the prior id, none, or this hub's
  const LKEY = 'bk-0000e001';   // a conversation of THIS VibeSpace leasing it (a copy inherits the original's leases with its store)
  const remoteKeeper = (Mod, name, { prior = true, stamp = 'prior', lease = false, idle = false, idPath = null, provider = 'chromium', deadPid = false, noRecord = false, todos = null, lines = null, noIdFile = false, roEnv = false, extraProfiles = [] } = {}) => {
    const d = path.join(D, name), H = path.join(d, 'home'); fs.mkdirSync(path.join(d, 'browser-env'), { recursive: true }); fs.mkdirSync(H, { recursive: true });
    const X = HMK.mintHubId(), P = HMK.mintHubId();
    if (!noIdFile) fs.writeFileSync(path.join(d, 'browser-env', HMK.ID_FILE), JSON.stringify({ id: X, path: idPath || fs.realpathSync(d), ...(prior ? { prior: P } : {}) }));   // r12565: `idPath` another place (a move, or the doubt); r12781: none at all (a mint)
    if (roEnv) fs.chmodSync(path.join(d, 'browser-env'), 0o555);   // r12781: the mark cannot be written (the mint's write fails)
    const hub = stamp === 'prior' ? P : stamp === 'own' ? X : null;
    fs.writeFileSync(path.join(d, 'browser-profiles.json'), JSON.stringify({ version: 1, profiles: [{ id: PID, label: 'On the Mac', provider, host: MACHINE, dir: '/var/empty/vs-mac-profile', createdAt: 1 }, ...extraProfiles],
      browsers: noRecord ? {} : { [PID]: { profileId: PID, hostId: MACHINE, ...(hub ? { hub } : {}), ...(idle ? { state: 'stopped', stoppedBy: 'idle', endedAt: 2 } : { state: 'ready' }), pid: deadPid ? noProcessPid(1) : process.pid, starttime: deadPid ? 1 : START, startedAt: 1 } }, ...(lease ? { leases: [{ profileId: PID, browserKey: LKEY, at: 1 }] } : {}) }));
    const calls = [];
    const access = { call: async (h, action) => { calls.push(`${h} ${action}`); return action === 'status' ? { running: false } : { ok: true, removed: true, dir: '~/.agent-browser/x' }; }, hostKnown: () => true,
      forwardCdp: async () => { calls.push('forwardCdp'); throw new Error('no forward in this scene'); }, forwards: () => [] };
    const lg = lines ? { log: (l) => lines.push(String(l)), warn: (l) => lines.push(String(l)), error: (l) => lines.push(String(l)) } : quiet;   // r12694: the journal, read
    const k = Mod.create({ dataDir: d, homeDir: H, env: () => ({ HOME: H }), serverSetting: () => undefined, install: false, log: lg, access, hostKnown: () => true, ...(todos ? { userTodos: todos } : {}) });
    return { k, d, H, X, P, calls, prior: P };
  };
  const remoteScene = async (Mod, name, opts = {}) => {
    const { k, X, P, calls } = remoteKeeper(Mod, name, opts);
    const out = { X, P, calls };
    const v0 = k.list(); const rec = k._reg().browsers[PID]; const bv = v0.browsers && v0.browsers[PID];
    out.whose = rec && rec.held ? rec.held.whose : null; out.stamp = rec ? rec.hub || null : null;
    out.endable = bv && bv.held ? bv.held.endable : null;
    out.remoteView = bv && bv.held ? bv.held.remote === true : null;
    out.panelLine = bv ? ((PM.stateLines({}, bv).find((l) => l.key === 'held') || {}).text || null) : null;   // the panel's held line, in English (no catalog)
    out.keepsFolder = ((v0.profiles || []).find((x) => x.id === PID) || {}).keepsFolder || null;
    out.keepsNoFolder = ((v0.profiles || []).find((x) => x.id === PID) || {}).keepsNoFolder === true;   // r12690 (1)
    out.byNumber = !!k.heldFor({ pid: process.pid, starttime: START });
    await k.boot().catch(() => { }); out.afterBoot = calls.length;
    await codeOf(() => k.stop(PID, { why: 'idle' }));   // the idle clock's own call
    await codeOf(() => k.stop(PID, { why: 'user' }));
    out.startSay = !out.whose ? null : await k.start(PID, { why: 'attach' }).then(() => 'started', (e) => `${(e && e.code) || 'threw'}: ${String((e && e.message) || e)}`);   // r12474 (2): the start's held refusal (an agent's ask reads it too); a record not held is never started in this scene
    out.afterStops = calls.length;
    out.end = await Promise.resolve(k.endHeld(PID)).then((r) => (r && r.code) || 'ok', (e) => (e && e.code) || 'threw');
    let m = null; try { const r = k.removeProfile(PID, { machine: k.profile(PID) }); const L = r && r.landing ? await r.landing : null; m = L && L.landed && L.value && L.value.onMachine ? await L.value.onMachine : (r && r.kept) || null; } catch (e) { m = { threw: (e && e.code) || String(e) }; }
    out.removed = m; out.afterRemove = calls.length;
    try { k.shutdown(); } catch { /* none */ }
    return out;
  };
  const a = await remoteScene(KR, 'remote-another');
  ok(a.whose === 'another' && a.stamp === a.P, `a copy (its prior id kept) HOLDS a paired machine's record stamped with the other VibeSpace's id, by the stamp alone (${a.whose})`, a);
  ok(a.afterBoot === 0 && a.afterStops === 0 && a.afterRemove === 0, `…and asks the machine NOTHING: the boot's adopt, the idle clock's stop, a person's Stop and Delete — ${a.calls.length} call(s) (r12468 (D))`, a.calls);
  ok(a.end === 'remote_held' && a.endable === false, 'no End on a paired machine\'s held row: endHeld answers remote_held and its view is not endable (r12468 (A))', { end: a.end, endable: a.endable });
  ok(a.keepsFolder === 'held' && !!a.removed && a.removed.code === 'remote_held' && /its folder .* and its browser on dev-mac were left as they are: this VibeSpace cannot prove they are its own/.test(String(a.removed.left || '')),
    'Delete removes the RECORD only — its row says so before the press (keepsFolder), and the answer names the folder and the browser left as they are', { keepsFolder: a.keepsFolder, removed: a.removed });
  // r12474 (2): EVERY SENTENCE ABOUT SUCH A ROW NAMES THE ACT IT HAS — no End offered in words where none is offered on the row
  const NAMES_ACT = (x) => /paired machine/.test(String(x)) && /only its record can be deleted/.test(String(x)) && !/\bEnd\b/.test(String(x));
  ok(/^browser_held: /.test(a.startSay) && NAMES_ACT(a.startSay) && /Stop it in the VibeSpace that started it, or the person takes its profile over with «Use it here»/.test(a.startSay) /* row B-456e U2: the press its row offers */ && NAMES_ACT(a.panelLine) && a.remoteView === true,
    'r12474 (2): the start\'s held refusal (an agent\'s ask reads the same) and the panel\'s held line say it runs on a paired machine, where it is stopped, and that from here only its record can be deleted — no End named; the view carries remote', { startSay: a.startSay, panelLine: a.panelLine, remoteView: a.remoteView });
  { const pend = BPR.heldRefusalText('On the Mac', 'started', { remote: true, pending: true }), local = BPR.heldRefusalText('On the Mac', 'started');
    ok(/answer in For you/.test(pend) && /Delete in the Browser panel/.test(pend) && !/\bEnd\b/.test(pend) && /End it there/.test(local),
      'r12474 (2): a paired machine\'s hold that waits for the move\'s answer names THAT act (answer in For you) and the record\'s Delete, no End; this machine\'s held words keep their End', { pend, local }); }
  ok(a.byNumber === false, 'a paired machine\'s held number is never matched here — even when it equals a live process of THIS machine', a.byNumber);
  const n = await remoteScene(KR, 'remote-nostamp', { stamp: null });
  ok(n.whose === 'another' && n.afterBoot === 0 && n.afterStops === 0, `r12468 (B): a record with NO stamp in a folder KNOWN a copy is held as another's, never own — the machine asked nothing (${n.whose}, ${n.calls.length} call(s))`, n);
  const o = await remoteScene(KR, 'remote-mine', { prior: false, stamp: null });
  ok(o.whose === null && o.stamp === o.X && o.keepsFolder === null, `a settled «mine» with no prior id keeps today's behaviour: an unstamped paired machine's record is its own, stamped now (${o.stamp === o.X ? 'stamped' : o.stamp})`, o);
  const own = await remoteScene(KR, 'remote-own', { stamp: 'own' });
  ok(own.whose === null && own.keepsFolder === null, 'in a copy, a record stamped with THIS hub\'s id is its own — not held, deleted with its folder as before', own);
  const CUT = "        if (rec.external || !rec.hostId) continue;\n        const rv = HMK.remoteRecordProof(";
  const KOLD = MJ.load('src/server/browser-keeper.js', anchored(KSRC, CUT, "        continue;   /* MUTANT: the release's skip of every remote record */\n        const rv = HMK.remoteRecordProof(", 'b456e-old-skip'), 'b456e-old-skip');
  const c = await remoteScene(KOLD, 'remote-control');
  ok(c.whose === null && c.calls.length > 0, `CONTROL: the release's skip leaves the other VibeSpace's remote record unheld, and this hub asks the machine (${c.calls.join(', ')}) — the call-log legs are RED on it`, c.calls);
  const NUM = "        const h = r && r.held; if (!h || !isLocalRec(r)) continue;";
  const KNUM = MJ.load('src/server/browser-keeper.js', anchored(KSRC, NUM, "        const h = r && r.held; if (!h) continue;   /* MUTANT: any machine's number */", 'b456e-any-number'), 'b456e-any-number');
  const cn = await remoteScene(KNUM, 'remote-number-control');
  ok(cn.byNumber === true, 'CONTROL: a search by a number that ignores the machine matches a paired machine\'s held record to a live process of THIS machine — the number leg is RED on it', cn.byNumber);
  // 主开发 r12474 (1): THE ROW'S ONE ACT, PRESSED ON ITS REAL ROAD — the panel's Delete… posts the forget route with the release and
  // unpin words; the route, its release, its pin doors and the recorder's forget are wired as the server wires them
  const express = require('express');
  const RB = require(path.join(ROOT, 'src/routes/browser.js')), RT = require(path.join(ROOT, 'src/routes/browser-trace.js')), TS = require(path.join(ROOT, 'src/server/browser-trace.js'));
  const forgetScene = async (Mod, name, Menu = PM) => {
    const { k, d, H, calls } = remoteKeeper(Mod, name, { lease: true });
    k.list(); await k.boot().catch(() => { });
    let agentWords = null; try { const l = ((k.statusFor(LKEY) || {}).leases || []).find((x) => x.profileId === PID); agentWords = l && l.browser && l.browser.held ? l.browser.held.words || null : null; } catch (e) { agentWords = `threw: ${e && e.message}`; }   // r12474 (2): what the leasing agent reads of the row
    const tr = TS.create({ dataDir: d, homeDir: H, keeper: k, log: quiet });
    RB.setup({ keeper: k, activeSessions: new Map(), browserEnv: () => null });
    RT.setup({ keeper: k, trace: tr, activeSessions: new Map(), releaseProfile: (id, o) => RB.releaseProfile(id, o), unpinProfile: (id) => RB.unpinProfile(id), pinFilesBack: (id) => RB.pinFilesBack(id), pinGuard: (id, unpin) => RB.pinGuardFor(id, unpin) });
    const app = express(); app.use(express.json()); app.use(RT.router);
    const srv = await new Promise((res) => { const s0 = app.listen(0, '127.0.0.1', () => res(s0)); });
    // 主开发 r12565 M4: THE PRESS STARTS WHERE A PERSON STARTS — the row built from the keeper's real view of that record, its menu read,
    // and the press made through the menu item's own act (the request the page's Delete… posts)
    const lv = k.list(), pr = (lv.profiles || []).find((x) => x.id === PID) || null, bvw = (lv.browsers || {})[PID] || null;
    const menu = Menu.rowMenu({ ...(pr || {}), state: 'kept' }, { held: bvw && bvw.held, passkeys: 0 });
    const del = menu.find((m0) => m0.id === 'delete') || null, endIt = menu.find((m0) => m0.id === 'end-held') || null;
    let status = 0, j = null;
    if (del && del.act) {
      try {
        const r0 = await fetch(`http://127.0.0.1:${srv.address().port}${del.act.url}`, { method: del.act.method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(del.act.body) });
        status = r0.status; try { j = await r0.json(); } catch { j = null; }
      } catch (e) { j = { threw: String(e && e.message) }; }
    }
    try { srv.closeAllConnections(); } catch { /* none */ } await new Promise((res) => srv.close(() => res()));
    try { tr.shutdown(); } catch { /* none */ }
    const m = (j && j.machine) || {};
    const out = { menuDelete: !!del, menuEnd: !!endIt, deleteWarn: del ? del.warn === true : null, keepsFolder: pr ? pr.keepsFolder || null : null, status, ok: !!(j && j.ok), code: m.code || (j && j.code) || null, left: String(m.left || ''), ledger: String((j && j.ledger && j.ledger.why) || ''), gone: !k.profile(PID) && !k._reg().browsers[PID], detached: j && Number.isInteger(j.detached) ? j.detached : null, leasesAfter: k._reg().leases.filter((l) => l.profileId === PID).length, agentWords, calls: calls.slice() };
    try { k.shutdown(); } catch { /* none */ }
    return out;
  };
  const fg = await forgetScene(KR, 'remote-forget');
  ok(fg.menuDelete && !fg.menuEnd && fg.deleteWarn === false && fg.keepsFolder === 'held',
    'r12565 M4: the row of a paired machine\'s held record, built from the keeper\'s real view, DRAWS Delete (the record only: not drawn as a dangerous act) and no End', fg);
  ok(fg.status === 200 && fg.ok && fg.gone && fg.code === 'remote_held' && /left as they are: this VibeSpace cannot prove they are its own/.test(fg.left) && /^deleted by the user — /.test(fg.ledger) && fg.detached === 1 && fg.leasesAfter === 0 && fg.calls.length === 0,
    `r12474 (1) / r12565 M4: the panel's Delete… on that row, PRESSED through the menu item's own act (the forget road, release + unpin): accepted, its lease here detached, the record gone, the answer's code remote_held with what was left, the ledger says so — the machine asked NOTHING (${fg.calls.length} call(s))`, fg);
  { // RED: the menu's old line (a held row offers no Delete…) — a copy of the PURE model; the same press has nothing to press
    const MSRC = fs.readFileSync(path.join(ROOT, 'src/lib/browser-panel-model.js'), 'utf8');
    const NEWL = "  if (!notOurs(r) && (!x.held || x.held.remote)) { out.push({ sep: true });";
    const oldF = path.join(D, 'panel-model-old-menu.mjs'); fs.writeFileSync(oldF, anchored(MSRC, NEWL, "  if (!notOurs(r) && !x.held) { out.push({ sep: true });   /* MUTANT: the menu's old line */", 'b456e-old-menu'));
    const PMOLD = await import(oldF);
    const fo = await forgetScene(KR, 'remote-forget-old-menu', PMOLD);
    ok(!fo.menuDelete && !fo.menuEnd && !fo.gone && fo.status === 0, 'CONTROL (the menu\'s old line, a copy): that row draws neither Delete nor End — no press removes the record (the M4 legs are RED on it)', fo);
  }
  ok(fg.agentWords === BPR.HELD_AGENT_WORDS_TAKE && /«Use it here»/.test(fg.agentWords) && /paired machine/.test(fg.agentWords) && /only its record can be deleted/.test(fg.agentWords),
    'r12474 (2): the conversation leasing it reads the row by its words only — a paired machine\'s, never «found running», and the one act the person has', fg.agentWords);
  const RELA = "    if (heldFor({ profileId }) && keepsFolderOf(profileId) !== 'held') throw namedError('browser_held', B.heldRefusalText(p.label, 'deleted'));";
  const KREL = MJ.load('src/server/browser-keeper.js', anchored(KSRC, RELA, "    if (heldFor({ profileId })) throw namedError('browser_held', B.heldRefusalText(p.label, 'deleted'));   /* MUTANT: the release's refusal put back */", 'b456e-release-refusal'), 'b456e-release-refusal');
  const fgc = await forgetScene(KREL, 'remote-forget-control');
  ok(fgc.status === 409 && fgc.code === 'browser_held' && !fgc.gone && fgc.leasesAfter === 1,
    `CONTROL (the release's refusal of every held record put back, in a copy): the same press is refused ${fgc.status} ${fgc.code} and the record stays — the row's one act could not be done (the leg above is RED on it)`, fgc);
  // ═══ r12565 M2: THE ONE ROAD — nothing is asked of a machine about a held record, whatever road asks (a door, a clock, a later road) ═══
  {
    const accLines = KSRC.split('\n').filter((l) => /acc\(\)\.(call|forwardCdp)\(/.test(l));
    const sites = (KSRC.match(/\bmachine(Call|Forward)\(/g) || []).length - 2;   // the two definitions are not call sites
    const persons = (KSRC.match(/\{ person: true, act \}/g) || []).length;   // row B-456e U2: the ONE ask about a held record — the person's press «Use it here» looks at the machine first
    ok(accLines.length === 2 && accLines.every((l) => /return (opts === undefined \? )?acc\(\)\.(call|forwardCdp)\(/.test(l)) && sites === 22 && persons === 1,   // row B-a756: +2, a start that ended as it began asks that machine whether a browser stands behind the driver, and has it end one that has none
      `r12565 M2 (the census): every ask of a paired machine goes through the one road — only its own two lines call the access layer; ${sites} call sites go through it, ONE of them a person's press on a held record`, { accLines: accLines.map((l) => l.trim().slice(0, 120)), sites });
    const roads = async (Mod, name) => {
      const { k, calls } = remoteKeeper(Mod, name, { idle: true });   // the usual state: stopped for idleness before the copy was made
      const o = { changed: [] };
      // 主开发 r12578 (1): the held record is read UNCHANGED after every road (its state, its hold, its stop) — no road goes on as a stop made
      const snap = () => { const r = k._reg().browsers[PID]; return r ? JSON.stringify({ state: r.state, whose: r.held ? r.held.whose : null, why: r.held ? r.held.why : null, stoppedBy: r.stoppedBy || null, endedAt: r.endedAt || null }) : 'gone'; };
      k.list(); await k.boot().catch(() => { }); o.boot = calls.length;   // the boot's adopt and its orphan census
      const s0 = snap(); o.first = s0; const same = (road) => { if (snap() !== s0) o.changed.push(`${road}: ${snap()}`); };
      await Promise.resolve(k.orphanCensus('the tick', Date.now(), { force: true })).catch(() => { }); o.tick = calls.length; same('the tick');   // the clock
      await codeOf(() => k.stop(PID, { why: 'idle' })); same('the idle stop'); await codeOf(() => k.stop(PID, { why: 'user' })); same('a person\'s stop'); o.stops = calls.length;
      await codeOf(() => k.start(PID, { why: 'attach' })); o.start = calls.length; same('a start');
      if (typeof k.restartProfile === 'function') await codeOf(() => k.restartProfile(PID, { by: 'user' })); o.restart = calls.length; same('a restart');
      await codeOf(() => k.endHeld(PID)); o.end = calls.length; same('End');
      o.forward = await Promise.resolve(k._machineForward(PID, MACHINE, 9222)).then(() => 'answered', (e) => (e && e.code) || 'threw'); o.fwd = calls.length; same('the forward');   // r12690 (3): the one road's forward, once
      o.direct = await Promise.resolve(k.removeOnMachine(PID, { profile: k.profile(PID) })).then((r) => (r && r.code) || 'answered', (e) => (e && e.code) || 'threw'); o.remove = calls.length; same('the removal\'s road');   // a road straight to the machine
      o.held = !!(k._reg().browsers[PID] || {}).held; o.calls = calls.slice();
      try { k.shutdown(); } catch { /* none */ }
      return o;
    };
    const rd = await roads(KR, 'seam-roads');
    ok(rd.held && rd.calls.length === 0 && rd.boot === 0 && rd.tick === 0 && rd.changed.length === 0 && /"whose":"another"/.test(rd.first) && rd.forward === 'remote_held',
      `r12565 M2 / r12578 (1): a held record STOPPED FOR IDLENESS — the boot, the clock's orphan census, the stops, a start, a restart, End and a road straight to the machine's removal: the machine asked NOTHING (${rd.calls.length} call(s); the direct road answered ${rd.direct}), and the record reads UNCHANGED after each (its state, its hold, its stop)`, rd);
    const SEAM = "    if (params && !person && heldOnMachine(params.profileId)) throw remoteHeldAsk(`«${String(action)}»`);\n";
    const KSEAM = MJ.load('src/server/browser-keeper.js', anchored(anchored(KSRC, SEAM, "    /* MUTANT: the one road's refusal removed */\n", 'b456e-seam-cut'), "    if (heldOnMachine(profileId)) throw remoteHeldAsk('a forward');\n", "    /* MUTANT: the forward's refusal removed */\n", 'b456e-seam-cut'), 'b456e-seam-cut');
    const rc = await roads(KSEAM, 'seam-roads-control');
    ok(rc.calls.some((c) => / status$/.test(c)) && rc.calls.includes('forwardCdp'), `CONTROL (the one road's refusals removed, a copy): the clock asks the machine about the held record, and the forward is opened (${rc.calls.join(', ')}) — the census leg is RED on it`, rc.calls);
  }
  // ═══ r12565 M1: THE PERSON'S ANSWER JUDGES A PAIRED MACHINE'S PENDING RECORD BY ITS STAMP ALONE ═══
  {
    const answerScene = async (answer, name, Mod = KR) => {
      const OLD = path.join(D, name + '-old'); fs.mkdirSync(path.join(OLD, 'browser-env'), { recursive: true });
      const sc = remoteKeeper(Mod, name, { prior: false, stamp: null, idPath: fs.realpathSync(OLD), deadPid: true });   // r12690 (3): its number NOT alive on this machine — the round's scene
      fs.writeFileSync(path.join(OLD, 'browser-env', HMK.ID_FILE), JSON.stringify({ id: sc.X, path: fs.realpathSync(OLD) }));   // the old place still holds this mark: THE DOUBT
      const { k, calls } = sc;
      k.list(); await k.boot().catch(() => { });
      const r0 = k._reg().browsers[PID]; const before = r0 && r0.held ? r0.held.whose : null; const c0 = calls.length;
      const ans = await Promise.resolve(k.answerHubDoubt(answer)).catch((e) => ({ threw: (e && e.code) || String(e) }));
      await new Promise((r) => setTimeout(r, 300));   // the staged answer lands, its tail runs
      const r1 = k._reg().browsers[PID] || {};
      const o = { before, answered: !!(ans && ans.ok), after: r1.held ? r1.held.whose : null, stamp: r1.hub || null, X: sc.X, askedBefore: c0, asked: calls.slice() };
      try { k.shutdown(); } catch { /* none */ }
      return o;
    };
    // r12690 (3): RED — the paired pending record put back through the LOCAL proof (a copy): its number, not alive here, reads «its own»
    const LOC = "    const pending = pendingAll.filter((r) => isLocalRec(r)).map((r) => [r, heldProbe(r)]);\n    const pendingRemote = pendingAll.filter((r) => !isLocalRec(r) && !r.external && r.hostId);\n";
    const KM1 = MJ.load('src/server/browser-keeper.js', anchored(KSRC, LOC, "    const pending = pendingAll.map((r) => [r, heldProbe(r)]);   /* MUTANT: every pending record through the local proof */\n    const pendingRemote = [];\n", 'b456e-m1-local-proof'), 'b456e-m1-local-proof');
    // 主开发 r14965: the three answers wait their 300 ms side by side, each its own keeper, folder and machine; judged below, in their order
    const [ac, am, acr] = await Promise.all([answerScene('copy', 'answer-copy'), answerScene('move', 'answer-move'), answerScene('copy', 'answer-copy-red', KM1)]);
    ok(ac.before === 'pending' && ac.answered && ac.after === 'another' && ac.asked.length === 0,
      `r12565 M1: the doubt holds a paired machine's unstamped record «pending»; the person answers «a copy» — it STAYS held, as another's, and the machine is asked nothing (${ac.asked.length} call(s)); no process fact of this machine is read for it`, ac);
    ok(am.before === 'pending' && am.answered && am.after === null && am.stamp === am.X,
      'r12565 M1: «it moved» — the same record is released and stamped with this hub\'s mark (its stamp proves it under the move)', am);
    ok(acr.before === 'pending' && acr.after !== 'another', `CONTROL (the local proof for every pending record, a copy): under «a copy» the original's record is NOT kept held as another's (${acr.after}) — the M1 leg is RED on it`, acr);
  }
  // ═══ r12565 M3: A LATER MOVE OF A KNOWN COPY RESTAMPS NOTHING OF THE ORIGINAL'S ═══
  {
    const moveScene = async (name, prior, Mod = KR) => {
      const sc = remoteKeeper(Mod, name, { prior, stamp: null, idPath: path.join(D, name + '-gone') });   // its id file names a place that is gone: a MOVE
      const { k, calls } = sc;
      k.list(); await k.boot().catch(() => { });
      const r1 = k._reg().browsers[PID] || {};
      const o = { held: r1.held ? r1.held.whose : null, stamp: r1.hub || null, X: sc.X, calls: calls.slice() };
      try { k.shutdown(); } catch { /* none */ }
      return o;
    };
    const mc = await moveScene('move-known-copy', true);
    ok(mc.held === 'another' && mc.stamp === null && mc.calls.length === 0, 'r12565 M3: a known copy (its prior id kept) MOVED — the original\'s unstamped record stays held as another\'s and unstamped; the machine is asked nothing', mc);
    const mm = await moveScene('move-mine', false);
    ok(mm.held === null && mm.stamp === mm.X, 'r12565 M3: a folder with no prior id moved — the record that move released is stamped as this hub\'s (today\'s move)', mm);
    // r12690 (3): RED — the old line that restamps every unstamped record of a paired machine (a copy)
    const NEWR = "    if (hub.id && !HMK.isHubId(hub.priorId)) for (const rec of releasedRemote) if (!HMK.isHubId(rec.hub)) rec.hub = hub.id;\n";
    const KM3 = MJ.load('src/server/browser-keeper.js', anchored(KSRC, NEWR, "    for (const rec of Object.values(reg.browsers)) if (rec && !isLocalRec(rec) && !rec.external && rec.hostId && hub.id && !HMK.isHubId(rec.hub)) rec.hub = hub.id;   /* MUTANT: the old restamp */\n", 'b456e-m3-old-restamp'), 'b456e-m3-old-restamp');
    const mcr = await moveScene('move-known-copy-red', true, KM3);
    ok(mcr.stamp === mcr.X && mcr.held === null, 'CONTROL (the old restamp, a copy): the known copy\'s move stamps the original\'s record as its own — the M3 leg is RED on it', mcr);
  }
  // ═══ r12565 A1 / A2: a provider that no longer starts; the question named only where it is filed ═══
  {
    const ns = await remoteScene(KR, 'remote-nostart', { provider: 'nonexistent-backend' });
    ok(ns.keepsFolder === 'held' && !!ns.removed && ns.removed.code === 'remote_held' && /^its browser on dev-mac was left as it is: this VibeSpace cannot prove it is its own$/.test(String(ns.removed.left || '')) && ns.afterRemove === 0,
      'r12565 A1: a held paired machine\'s record whose provider no longer starts — Delete removes it (the record only), its words name no folder it does not have', { keepsFolder: ns.keepsFolder, removed: ns.removed });
    // r12690 (1): THE PAGE names no folder either — the row carries keepsNoFolder (a chromium row does not); the confirm and the toast read it
    const VSRC = fs.readFileSync(path.join(ROOT, 'src/lib/browser-trace-view.js'), 'utf8');
    ok(ns.keepsNoFolder === true && a.keepsNoFolder === false && ns.removed.dir === null
      && /r\.keepsFolder === 'held' \? \(r\.keepsNoFolder \? t\('Only its record in this VibeSpace is deleted: its browser on \{machine\} is left as it is/.test(VSRC)
      && /res\.machine\.code === 'remote_held'\) showToast\(res\.machine\.dir \? t\('Deleted \{label\} here; its folder and its browser/.test(VSRC) && /: t\('Deleted \{label\} here; its browser on \{machine\} was left as it is/.test(VSRC),
      'r12690 (1): a held record whose provider keeps no folder there — the row says so (keepsNoFolder), and the page\'s confirm and toast name its browser only', { ns: ns.keepsNoFolder, a: a.keepsNoFolder });
    // r12690 (2): a row held for a paired machine draws no «Change build…» (its one act is Delete); a row not held keeps it
    const ids = (held) => PM.rowMenu({ id: PID, label: 'On the Mac', state: 'kept', buildChoice: true, host: MACHINE }, { held, passkeys: 0 }).filter((m0) => !m0.sep).map((m0) => m0.id);
    const heldIds = ids({ remote: true, endable: false, whose: 'another' }), freeIds = ids(undefined);
    ok(!heldIds.includes('build') && heldIds.includes('delete') && !heldIds.includes('end-held') && freeIds.includes('build'), 'r12690 (2): no «Change build…» on a paired machine\'s held row — it would ask the machine its builds for a start that can never come; Delete stays its one act', { heldIds, freeIds });
    const un = BPR.heldRefusalText('On the Mac', 'started', { remote: true, pending: 'unsettled' }), as = BPR.heldRefusalText('On the Mac', 'started', { remote: true, pending: 'asked' });
    ok(!/For you/.test(un) && /VibeSpace reads it again only when VibeSpace itself starts again \(restart VibeSpace to read it now\)/.test(un) && /Delete in the Browser panel/.test(un) && /answer in For you/.test(as),
      'r12565 A2: «answer in For you» only where the question is filed; an unsettled place says it is read again at the next start (and the record\'s Delete)', { un, as });
    const pl = (held) => (PM.stateLines({}, { held }).find((l) => l.key === 'held') || {}).text || '';
    ok(pl({ whose: 'pending', asked: false }) === 'Set aside until VibeSpace reads its own place again — restart VibeSpace to read it now' && pl({ whose: 'pending', asked: true }) === 'Set aside until you answer in For you' && pl({ whose: 'pending' }) === 'Set aside until you answer in For you',
      'r12565 A2: the panel\'s pending line names For you only where the question was filed');
  }
  // ═══ 主开发 r12694: WHILE A HUB's ID IS NOT ITS OWN ALONE, IT STARTS NOTHING, MAKES NO RECORD AND REMOVES NOTHING ON A PAIRED MACHINE ═══
  {
    const KSRC2 = KSRC;
    const tray = () => { const items = []; return { items, add: (sk, it) => { items.push({ ...it, status: 'open', sessionKey: sk }); }, forSession: () => items, redrawItem: () => ({ ok: true }) }; };
    // a scene: 'doubt' (the old place still holds this mark), 'away' (a gone place, its read not run yet), 'mine'
    const made = [];   // every scene's keeper, shut at the block's end
    const scene = async (Mod, kind, name, extra = {}) => {
      const lines = [];
      let idPath = null;
      if (kind === 'doubt') { const OLD = path.join(D, name + '-old'); fs.mkdirSync(path.join(OLD, 'browser-env'), { recursive: true }); idPath = fs.realpathSync(OLD); }
      if (kind === 'away') idPath = path.join(D, name + '-gone');
      const sc = remoteKeeper(Mod, name, { prior: false, stamp: null, noRecord: true, idPath, lines, ...extra });
      if (kind === 'doubt') fs.writeFileSync(path.join(idPath, 'browser-env', HMK.ID_FILE), JSON.stringify({ id: sc.X, path: idPath }));   // THE DOUBT
      made.push(sc.k);
      sc.k.list();
      if (kind !== 'away') await sc.k.boot().catch(() => { });   // away: its read of the old place NOT run yet (the boot's first seconds)
      return { ...sc, lines };
    };
    const startOf = async (sc, pid = PID) => { const reg0 = fs.readFileSync(path.join(sc.d, 'browser-profiles.json'), 'utf8'), c0 = sc.calls.length, l0 = sc.lines.length;
      const r = await Promise.resolve(sc.k.start(pid, { why: 'attach' })).then(() => ({ code: 'started', msg: '' }), (e) => ({ code: (e && e.code) || 'threw', msg: String((e && e.message) || e) }));
      return { ...r, asked: sc.calls.slice(c0), record: !!sc.k._reg().browsers[pid], written: fs.readFileSync(path.join(sc.d, 'browser-profiles.json'), 'utf8') !== reg0, newLines: sc.lines.slice(l0) }; };
    // (a) every unsettled kind refuses a paired provider that starts — ZERO calls, no record, nothing written, no journal line
    const sd = await scene(KR, 'doubt', 'law-doubt', { todos: tray() }); const ad = await startOf(sd);
    const sa = await scene(KR, 'away', 'law-away'); const aa = await startOf(sa);
    ok(ad.code === 'browser_held' && /nothing is started there until this VibeSpace knows whether it is a copy/.test(ad.msg) && ad.asked.length === 0 && !ad.record && !ad.written && ad.newLines.length === 0
      && aa.code === 'browser_held' && /it is still being read/.test(aa.msg) && aa.asked.length === 0 && !aa.record && !aa.written && aa.newLines.length === 0,
      'r12694 (a) R1: in the doubt and in away (its read still running) a START of a paired machine\'s profile that starts a browser is refused at the head — zero calls, no record, nothing written, no journal line', { ad, aa });
    const sm = await scene(KR, 'mine', 'law-mine'); const am = await startOf(sm);
    ok(am.code !== 'browser_held' && am.asked.length > 0 && am.record, 'r12694 (a): a hub whose id is its own alone starts there as before (the machine asked, a record made)', { code: am.code, asked: am.asked });
    const sp = await scene(KR, 'doubt', 'law-own-browser', { provider: 'cdp' }); const ap = await startOf(sp);
    ok(ap.code !== 'browser_held' && !/nothing is started there/.test(ap.msg), 'r12694 (a) R2: a person\'s own browser on a paired machine (a provider that starts nothing there) stays outside the law, in the doubt too', { code: ap.code, msg: ap.msg.slice(0, 160) });
    const HEAD = "    if (unsettledPaired(p)) throw namedError('browser_held', unsettledWords(p, 'started'));\n";
    const KNH = MJ.load('src/server/browser-keeper.js', anchored(KSRC2, HEAD, "    /* MUTANT: the start's refusal removed */\n", 'r12694-no-head'), 'r12694-no-head');
    const rn = await startOf(await scene(KNH, 'doubt', 'law-doubt-red'));
    ok(rn.record === true, `CONTROL (the start's refusal removed, a copy): the doubt's start MAKES A RECORD, stamped with the shared id (the one road's belt then refuses the machine's «start»: ${rn.msg.slice(0, 90)}) — the (a) leg is RED on it`, rn);
    // (b) R3's proof: what the refusal lets through is what the next load reads as its own
    const k2 = KR.create({ dataDir: sm.d, homeDir: sm.H, env: () => ({ HOME: sm.H }), serverSetting: () => undefined, install: false, log: quiet, access: { call: async () => ({ ok: true }), hostKnown: () => true, forwardCdp: async () => { throw new Error('none'); }, forwards: () => [] }, hostKnown: () => true });
    k2.list(); const r2 = k2._reg().browsers[PID] || null;
    ok(!!r2 && !r2.held && r2.hub === sm.X, 'r12694 (b) R3: a start the law lets through (an id of its own alone) — a second keeper loading that folder reads the record AS ITS OWN', r2 && { held: r2.held || null, hub: r2.hub, X: sm.X });
    try { k2.shutdown(); } catch { /* none */ } try { sm.k.shutdown(); } catch { /* none */ }
    // (c) THE SCENE: the doubt, a start, «a copy», a start again — no record of this life held as another's at the next load
    const lifeOf = async (Mod, name) => {
      const sc = await scene(Mod, 'doubt', name, { todos: tray() });
      const first = await startOf(sc);
      const ans = await Promise.resolve(sc.k.answerHubDoubt('copy')).catch(() => null);
      const kn = Mod.create({ dataDir: sc.d, homeDir: sc.H, env: () => ({ HOME: sc.H }), serverSetting: () => undefined, install: false, log: quiet, access: { call: async () => ({ ok: true }), hostKnown: () => true, forwardCdp: async () => { throw new Error('none'); }, forwards: () => [] }, hostKnown: () => true });
      kn.list(); const rr = kn._reg().browsers[PID] || null;
      const o = { first: first.code, answered: !!(ans && ans.ok), nextLoad: rr ? (rr.held ? rr.held.whose : 'own') : 'none' };   // the restart: a NEXT load of the same folder
      try { kn.shutdown(); } catch { /* none */ } try { sc.k.shutdown(); } catch { /* none */ }
      return o;
    };
    const lc = await lifeOf(KR, 'law-life');
    ok(lc.first === 'browser_held' && lc.answered && lc.nextLoad !== 'another', 'r12694 (c): the doubt refuses the start (no record made), the person answers «a copy», and at the restart the next load holds no record of this life as another\'s', lc);
    const BELT = "    if ((action === 'start' || action === 'remove') && !hubOwnAlone()) throw namedError('browser_held',";
    const KNB = MJ.load('src/server/browser-keeper.js', anchored(anchored(KSRC2, HEAD, "    /* MUTANT: the start's refusal removed */\n", 'r12694-no-law'), BELT, "    if (false) throw namedError('browser_held',", 'r12694-no-law'), 'r12694-no-law');
    const lr = await lifeOf(KNB, 'law-life-red');
    ok(lr.nextLoad === 'another', `CONTROL (the law removed — the head and the belt, a copy): the doubt's start makes a record with the shared stamp; after «a copy» the next load holds it as another's with no End (${lr.nextLoad}) — the (c) leg is RED on it`, lr);
    // (d) D1: Delete in the doubt and in away of a paired profile with no record — refused, zero calls, the profile stands
    const delOf = async (sc) => { const c0 = sc.calls.length; const v = sc.k.removeVerdict(PID); let thrown = null; try { const r = sc.k.removeProfile(PID, { machine: sc.k.profile(PID) }); const L = r && r.landing ? await r.landing : null; if (L && L.landed && L.value && L.value.onMachine) await Promise.resolve(L.value.onMachine).catch(() => null); } catch (e) { thrown = (e && e.code) || 'threw'; } return { verdict: v.code || 'ok', words: String(v.error || ''), thrown, asked: sc.calls.slice(c0), stands: !!sc.k.profile(PID) }; };
    const dd = await delOf(await scene(KR, 'doubt', 'law-del-doubt', { todos: tray() })), da = await delOf(await scene(KR, 'away', 'law-del-away'));
    ok(dd.verdict === 'browser_held' && /was not deleted: it is kept on a paired machine, and nothing is removed there/.test(dd.words) && dd.asked.length === 0 && dd.stands && da.verdict === 'browser_held' && da.asked.length === 0 && da.stands,
      'r12694 (d) D1: Delete of a paired machine\'s profile with no record, in the doubt and in away — refused by name, zero calls, the profile stands', { dd, da });
    const D1L = "    if (unsettledPaired(p) && !['held', 'copy', 'elsewhere'].includes(keepsFolderOf(id, p))) return { ok: false, code: 'browser_held', error: unsettledWords(p, 'deleted') };   // r12781 T6: a removal that asks nothing of the machine (a record only) passes; r12862 W4: a one-time profile is never paired (B.newProfileRecord's ephemeral branch: host null; updateProfileNow refuses it) — unsettledPaired is false for it by construction\n";   // r12862 W4: the Delete refusal's line as it reads now
    const KND = MJ.load('src/server/browser-keeper.js', anchored(anchored(KSRC2, D1L, "    /* MUTANT: the Delete's refusal removed */\n", 'r12694-no-d1'), BELT, "    if (false) throw namedError('browser_held',", 'r12694-no-d1'), 'r12694-no-d1');
    const dr = await delOf(await scene(KND, 'doubt', 'law-del-red'));
    ok(dr.asked.some((c) => / remove$/.test(c)), `CONTROL (the Delete's refusal and the belt removed, a copy): the machine is asked to remove the folder (${dr.asked.join(', ')}) — the (d) leg is RED on it`, dr);
    // (e) S1: the one road refuses a start and a remove while unsettled, called past the doors
    const se = await scene(KR, 'doubt', 'law-belt', { todos: tray() });
    const beltOf = async (k0, calls, action) => { const c0 = calls.length; const r = await Promise.resolve(k0._machineCall(MACHINE, action, { profileId: 'bp-0000e0ff' })).then(() => 'answered', (e) => (e && e.code) || 'threw'); return { r, asked: calls.slice(c0) }; };
    const bs = await beltOf(se.k, se.calls, 'start'), br = await beltOf(se.k, se.calls, 'remove');
    ok(bs.r === 'browser_held' && bs.asked.length === 0 && br.r === 'browser_held' && br.asked.length === 0, 'r12694 (e) S1: the one road carries no «start» and no «remove» while the hub is unsettled, whatever road calls it', { bs, br });
    const sr = await scene(KNB, 'doubt', 'law-belt-red'); const bsr = await beltOf(sr.k, sr.calls, 'start');
    ok(bsr.asked.length > 0, `CONTROL (the belt removed, a copy): the road asks the machine «start» (${bsr.asked.join(', ')}) — the (e) leg is RED on it`, bsr);
    // (f) the words: W1's forms, W2's detail, W3 with the item standing and with the filing refused
    const forms = ['asked', 'unfiled', 'reading', 'unwritten', 'unsettled'].flatMap((st) => ['started', 'deleted'].map((act) => BPR.unsettledPairedText('On the Mac', act, { state: st })));
    ok(forms.every((x) => !/it runs|\bDelete\b/.test(x)) && /Answer in For you/.test(forms[0]) && forms.slice(2, 4).every((x) => /could not be put in For you yet/.test(x) && !/Answer in For you/.test(x)) && !forms.slice(4).some((x) => /For you/.test(x)),
      'r12694 (f) W1: every form names the state — never «it runs», never a Delete clause; For you only where its item stands', forms);
    ok(/new ones start on this computer only\./.test(BPR.HUB_DOUBT_DETAIL) && !/new browsers work\./.test(BPR.HUB_DOUBT_DETAIL) && BPR.HUB_DOUBT_DETAIL.length <= 400, 'r12694 (f) W2: the For-you item\'s detail says what is true under the law, within the store\'s 400-character key bound', BPR.HUB_DOUBT_DETAIL);   // stale-pins: kept — a deliberate absence check: the old untrue «new browsers work.» must be gone
    const nf = await startOf(await scene(KR, 'doubt', 'law-unfiled'));   // no tray: the filing refused
    ok(/Answer in For you/.test(ad.msg) && !/For you yet/.test(ad.msg) && nf.code === 'browser_held' && /could not be put in For you yet/.test(nf.msg) && !/Answer in For you/.test(nf.msg),
      'r12694 (f) W3: «Answer in For you» where the item stands; where the filing is refused the words send nobody to an item that is not there', { stands: ad.msg, refused: nf.msg });
    // 主开发 r12697: A READ THAT THROWS STILL ENDS THE READING — the words are the read ones, never «still being read» for the whole life
    const thrownScene = async (Mod, name) => {
      const real = HMK.oldPlace; HMK.oldPlace = async () => { throw new Error('planted: the old place\'s read threw'); };
      try { const sc = await scene(Mod, 'away', name); await Promise.resolve(sc.k.boot()).catch(() => { }); return await startOf(sc); } finally { HMK.oldPlace = real; }
    };
    const tw = await thrownScene(KR, 'law-away-thrown');
    ok(tw.code === 'browser_held' && /its own place could not be read; VibeSpace reads it again only when VibeSpace itself starts again \(restart VibeSpace to read it now\)/.test(tw.msg) && !/still being read/.test(tw.msg) && tw.asked.length === 0,
      'r12697: in away, a read of the old place that THROWS still ends the reading — the refusal says the place could not be read (never «still being read» for good), zero calls', tw);
    const TRYL = "    try { r = await HMK.oldPlace(hub.oldPath, hub.id, { hereFile: HMK.idFileOf(CONFIG_DIR) }); }   // r10133 (a): this folder's own id file, by device and inode\n    finally { hub.placeRead = true; }   // 主开发 r12694 W4 / r12697: «could not be read» once this read has ENDED, whatever way it ends (a read that throws too)\n";
    const KNF = MJ.load('src/server/browser-keeper.js', anchored(KSRC2, TRYL, "    r = await HMK.oldPlace(hub.oldPath, hub.id, { hereFile: HMK.idFileOf(CONFIG_DIR) });\n    hub.placeRead = true;   /* MUTANT: the mark set only after a read that returns */\n", 'r12697-no-finally'), 'r12697-no-finally');
    const twr = await thrownScene(KNF, 'law-away-thrown-red');
    ok(/still being read/.test(twr.msg), 'CONTROL (the mark set only after a read that returns, a copy): a thrown read leaves «still being read; try again in a moment» standing — the leg above is RED on it', twr);
    // 主开发 r12781: THE MARK NOT WRITTEN (a failed write at the mint), driven — an unstamped paired record is NOT stamped with the id its
    // file does not hold (T2), a start is refused with the true words (T1), a Restart refuses BEFORE its stop (T5)
    const unw = async (Mod, name, { live = false } = {}) => {
      const sc = remoteKeeper(Mod, name, { prior: false, stamp: null, noIdFile: true, roEnv: true });
      try {
        sc.k.list(); await sc.k.boot().catch(() => { });
        const r0 = sc.k._reg().browsers[PID] || {};
        const st = await Promise.resolve(sc.k.start(PID, { why: 'attach' })).then(() => ({ code: 'started', msg: '' }), (e) => ({ code: (e && e.code) || 'threw', msg: String((e && e.message) || e) }));
        if (live && sc.k._reg().browsers[PID]) sc.k._reg().browsers[PID].state = 'ready';   // r12862 W5: as a boot's adoption leaves it (the machine reported it running) — the stand-in's status says «not running», so the boot ended it
        const c0 = sc.calls.length;
        const rs = await Promise.resolve(sc.k.restartProfile(PID, { by: 'user' })).then(() => 'restarted', (e) => (e && e.code) || 'threw');
        const restartCalls = sc.calls.slice(c0), c1 = sc.calls.length;   // r12862 W2: a switch pressed while unsettled
        const sw = await Promise.resolve(sc.k.switchBackend({ profileId: PID, target: 'lightpanda' })).then(() => ({ code: 'switched', msg: '' }), (e) => ({ code: (e && e.code) || 'threw', msg: String((e && e.message) || e) }));
        return { stamp: r0.hub || null, held: r0.held ? r0.held.whose : null, st, rs, restartCalls, sw: { ...sw, calls: sc.calls.slice(c1), provider: (sc.k.profile(PID) || {}).provider || null }, calls: sc.calls.slice() };
      } finally { try { sc.k.shutdown(); } catch { /* none */ } try { fs.chmodSync(path.join(sc.d, 'browser-env'), 0o755); } catch { /* none */ } }
    };
    // r12862 W5: as the system's administrator a read-only folder does not stop the mint's write — the scene is not formed: SKIPPED BY NAME
    if (asRoot) console.log('  ○ SKIPPED under root (by name, never a green): r12781 T1 T2 T5 and r12862 W2 — the mark NOT written: root writes into a read-only folder, so the mint\'s write would land and the scene is not formed');
    else {
      const uw = await unw(KR, 'law-unwritten');
      ok(uw.stamp === null && uw.st.code === 'browser_held' && /own mark is written in its data folder — it could not be written; VibeSpace tries again only when VibeSpace itself starts again \(restart VibeSpace to try now\)/.test(uw.st.msg) && uw.rs === 'browser_held' && uw.restartCalls.length === 0,
        'r12781 T1 T2 T5: the mark NOT written at the mint — an unstamped paired record is not stamped with the unwritten id; a start is refused naming VibeSpace\'s own restart; a Restart is refused BEFORE its stop (nothing asked of the machine)', uw);
      const T2L = "        if (rv.stamp && hubOwnAlone() && rec.hub !== hub.id) { rec.hub = hub.id; stamped = true; }";
      const KT2 = MJ.load('src/server/browser-keeper.js', anchored(KSRC2, T2L, "        if (rv.stamp && hub.id && rec.hub !== hub.id) { rec.hub = hub.id; stamped = true; }   /* MUTANT: the stamp of an id not written */", 'r12781-t2-old'), 'r12781-t2-old');
      const uwr = await unw(KT2, 'law-unwritten-red');
      ok(!!uwr.stamp, `CONTROL (the old stamp, a copy): the unwritten id is stamped on the paired record (${uwr.stamp}) — the next start mints another id and holds it as another's: the T2 leg is RED on it`, uwr);
      ok(uw.sw.code === 'browser_held' && /^"On the Mac" was not switched to another browser \(nothing was changed\): it is kept on a paired machine, and nothing is started there/.test(uw.sw.msg) && uw.sw.calls.length === 0 && uw.sw.provider === 'chromium',
        'r12862 W2: a SWITCH pressed while the hub is unsettled is refused before its stop with its own words — not switched, nothing changed (the profile keeps its browser), zero calls', uw.sw);
      // r12862 W5: T5's anchored red — the Restart's refusal before its stop removed
      const T5L = "    if (unsettledPaired(p)) throw namedError('browser_held', unsettledWords(p, 'restarted'));   // r12781 T5: refused BEFORE the stop (no browser left stopped by a half-done press)\n";
      const KT5 = MJ.load('src/server/browser-keeper.js', anchored(KSRC2, T5L, "    /* MUTANT: the Restart's refusal before its stop removed */\n", 'r12862-t5-old'), 'r12862-t5-old');
      const uwl = await unw(KR, 'law-unwritten-live', { live: true }), uw5 = await unw(KT5, 'law-unwritten-t5-red', { live: true });
      ok(uwl.rs === 'browser_held' && uwl.restartCalls.length === 0, 'r12862 W5 (T5, anchored): its paired browser LIVE (as a boot\'s adoption leaves it), a Restart while the mark is not written is refused BEFORE its stop — the machine asked nothing', { rs: uwl.rs, restartCalls: uwl.restartCalls });
      ok(uw5.restartCalls.some((c) => / stop$/.test(c)), `CONTROL (the Restart's refusal before its stop removed, a copy): the machine is asked to STOP the live browser before the start is refused (${uw5.restartCalls.join(', ')}) — the T5 leg is RED on it`, { rs: uw5.rs, restartCalls: uw5.restartCalls });
    }
    // NO ID FILE AT ALL: the mint, its write, and a paired start let through (the id is the hub's own alone)
    const nf0 = remoteKeeper(KR, 'law-no-id-file', { prior: false, stamp: null, noIdFile: true, noRecord: true });
    nf0.k.list(); await nf0.k.boot().catch(() => { });
    const nfs = await Promise.resolve(nf0.k.start(PID, { why: 'attach' })).then(() => 'started', (e) => (e && e.code) || 'threw');
    const nrec = nf0.k._reg().browsers[PID] || null, idDoc = (() => { try { return JSON.parse(fs.readFileSync(path.join(nf0.d, 'browser-env', HMK.ID_FILE), 'utf8')); } catch { return null; } })();
    ok(!!idDoc && !!nrec && nrec.hub === idDoc.id && nfs !== 'browser_held' && nf0.calls.length > 0, 'r12781: no id file at all — the hub mints and writes its mark, and a paired start is let through, stamped with the id its file holds', { idDoc: idDoc && idDoc.id, stamp: nrec && nrec.hub, start: nfs, calls: nf0.calls.length });
    try { nf0.k.shutdown(); } catch { /* none */ }
    // THE REDRAW COUNTED (once), and T3: a dismissed item is filed again before the words send the person to For you
    const tray2 = () => { const items = []; let redraws = 0; return { items, add: (sk, it) => { items.push({ ...it, status: 'open', sessionKey: sk }); }, forSession: () => items, redrawItem: (pred, { detail }) => { redraws++; const it = items.find((x) => x.status === 'open' && pred(x)); if (it) it.detail = detail; return { ok: true }; }, redraws: () => redraws }; };
    const ty = tray2(); const sr2 = await scene(KR, 'doubt', 'law-redraw', { todos: ty, noRecord: false });   // a paired record HELD pending: its held words (T3)
    const open1 = ty.items.find((i) => i.status === 'open') || null;
    if (open1) open1.detail = 'an older detail of the doubt';   // an item filed under the old words
    sr2.k.personLook(); sr2.k.personLook();   // r12862 W3: a person's own looks (a list read files nothing)
    const redrawsOnce = ty.redraws();
    for (const it of ty.items) it.status = 'dismissed';   // the person dismissed it
    const sh = await startOf(sr2);
    ok(!!open1 && redrawsOnce === 1 && /Answer in For you/.test(sh.msg) && ty.items.some((i) => i.status === 'open'),
      'r12781: an open item under older words is drawn again ONCE (a person\'s next looks find it current); T3 — after the person dismisses it, the refusal files it again before it says «Answer in For you»', { redrawsOnce, msg: sh.msg.slice(0, 120), open: ty.items.filter((i) => i.status === 'open').length });
    // r12862 W5: T3's anchored red — the held words that file nothing (as before r12781 T3)
    const T3L = "pending: !!(rec && rec.held && rec.held.whose === 'pending') ? unsettledState({ tryFiling: true }) : false });   // r12781 T3: the filing tried first";
    const KT3 = MJ.load('src/server/browser-keeper.js', anchored(KSRC2, T3L, "pending: !!(rec && rec.held && rec.held.whose === 'pending') ? unsettledState() : false });   /* MUTANT: the held words file nothing */", 'r12862-t3-old'), 'r12862-t3-old');
    const ty3r = tray2(); const s3r = await scene(KT3, 'doubt', 'law-t3-red', { todos: ty3r, noRecord: false });
    for (const it of ty3r.items) it.status = 'dismissed';   // the person dismissed it
    const sh3r = await startOf(s3r);
    ok(!/Answer in For you/.test(sh3r.msg) && !ty3r.items.some((i) => i.status === 'open'), `CONTROL (the held words file nothing, a copy): after the dismissal the refusal files nothing and so cannot send the person to For you — the T3 clause above is RED on it (${sh3r.msg.slice(0, 120)})`, { open: ty3r.items.filter((i) => i.status === 'open').length });
    // 主开发 r12862 W3: A READ OF A LIST IS NO PRESS — dismissed, then an agent's views (its digest, its status and its stream read the list;
    // so does every broadcast): no item, and the row sends nobody to For you; a refused press (anyone's) files it; a person's own look files it
    const w3Of = async (Mod, name) => {
      const tyw = tray2(); const sw = await scene(Mod, 'doubt', name, { todos: tyw, noRecord: false });
      const openN = () => tyw.items.filter((i) => i.status === 'open').length;
      for (const it of tyw.items) it.status = 'dismissed';
      sw.k.list(); sw.k.list(); const view = ((sw.k.list().browsers || {})[PID] || {}).held || null;
      const o = { afterViews: openN(), viewState: view ? view.state || null : null, viewAsked: view ? view.asked : null };
      const pr = await startOf(sw); o.afterPress = openN(); o.pressSays = /Answer in For you/.test(pr.msg);
      for (const it of tyw.items) it.status = 'dismissed';
      sw.k.personLook(); o.afterLook = openN();
      const v2 = ((sw.k.list().browsers || {})[PID] || {}).held || null; o.lookState = v2 ? v2.state || null : null;
      return o;
    };
    const w3 = await w3Of(KR, 'law-w3');
    ok(w3.afterViews === 0 && w3.viewState === 'unfiled' && w3.viewAsked === false && w3.afterPress === 1 && w3.pressSays && w3.afterLook === 1 && w3.lookState === 'asked',
      'r12862 W3: a read of a list is no press — after the dismissal an agent\'s views file nothing (and the row sends nobody to For you); a refused press files it again and says «Answer in For you»; a person\'s own look files it again', w3);
    const W3L = "    // r12862 W3: a list files nothing — it is read for an agent's request and for every broadcast too; a person's own look files (personLook)\n";
    const KW3 = MJ.load('src/server/browser-keeper.js', anchored(KSRC2, W3L, "    if (hub.kind === 'doubt') fileDoubt();   /* MUTANT: every list files (the base) */\n", 'r12862-w3-base'), 'r12862-w3-base');
    const w3r = await w3Of(KW3, 'law-w3-red');
    ok(w3r.afterViews >= 1, `CONTROL (every list files, as at the base, a copy): an agent's view puts the dismissed item back (${w3r.afterViews} open) — the W3 leg is RED on it`, w3r);
    // 主开发 r12862 W5: THE THREE REMOVALS THE DELETE DOOR LETS THROUGH while the hub is unsettled — each asks the machine NOTHING
    const rh = await delOf(await scene(KR, 'doubt', 'law-del-held', { todos: tray(), noRecord: false }));   // a paired record held here: the record only (its folder kept)
    const scp = await scene(KR, 'doubt', 'law-del-copy', { prior: true });   // a folder KNOWN a copy (its prior id kept): the record only
    const kfc = ((scp.k.list().profiles || []).find((x) => x.id === PID) || {}).keepsFolder || null; const rc = await delOf(scp);
    const EPID = 'bp-0000e0e1';   // a one-time profile (a conversation's own; no road makes one with a host: W4)
    const se1 = await scene(KR, 'doubt', 'law-del-eph', { extraProfiles: [{ id: EPID, label: '(ephemeral) a chat', provider: 'chromium', host: null, dir: path.join(D, 'law-del-eph-folder'), ephemeral: true, owner: { kind: 'conversation', id: 'bk-0000e0e1' }, sharing: 'owner', record: false, createdAt: 1 }] });
    const re1 = await Promise.resolve(se1.k.retireEphemeral(EPID, 'user')).catch((e) => ({ threw: (e && e.code) || 'threw' }));
    const reo = { retired: !!(re1 && re1.removed) || !se1.k.profile(EPID), threw: (re1 && re1.threw) || null, askedInScene: se1.calls.slice() };   // retired by this call (or by the boot's own sweep): zero calls in the whole scene
    ok(rh.verdict === 'ok' && rh.asked.length === 0 && !rh.stands && kfc === 'copy' && rc.verdict === 'ok' && rc.asked.length === 0 && !rc.stands && reo.retired && !reo.threw && reo.askedInScene.length === 0,
      'r12862 W5: in the doubt, the three removals the Delete door lets through ask the machine NOTHING — a held record (its folder kept), a known copy\'s record-only Delete, a one-time profile\'s retire', { rh, kfc, rc, reo });
    for (const k0 of made) { try { k0.shutdown(); } catch { /* none */ } }
  }
}

console.log('§B-ae8c A REFUSAL TELLS THE PANEL (主开发 r12523 (a)): the first at once, then at most once a window for the hub, ONE trailing send; no standing timer');
{
  const KRT = require(path.join(ROOT, 'src/server/browser-keeper.js'));
  const pace = async (Mod, name) => {
    const d = path.join(D, name); fs.mkdirSync(d, { recursive: true });
    const sent = [];
    const k = Mod.create({ dataDir: d, homeDir: d, env: () => ({ HOME: d }), serverSetting: () => undefined, install: false, log: quiet, refusedTellMs: 200, broadcast: (m) => { if (m && m.type === 'browser-housekeeping-updated' && m.refused) sent.push(Date.now()); } });
    const t0 = Date.now();
    k._tellRefused(); k._tellRefused(); k._tellRefused();   // three refusals at once
    const atOnce = sent.length;
    await new Promise((r) => setTimeout(r, 450));
    const afterWindow = sent.length;
    await new Promise((r) => setTimeout(r, 300));
    const quiet2 = sent.length;
    k._tellRefused();   // one more, past the window: at once again
    const later = sent.length;
    try { k.shutdown(); } catch { /* none */ }
    return { atOnce, afterWindow, quiet: quiet2, later, gap: sent.length >= 2 ? sent[1] - t0 : null };
  };
  const RT = "    if (!(wait > 0)) { send(); return; }\n";
  const KNP = MJ.load('src/server/browser-keeper.js', anchored(KSRC, RT, "    { send(); return; }   /* MUTANT: no pace — every refusal sends at once */\n", 'b-ae8c-no-pace'), 'b-ae8c-no-pace');
  const [pc, pn] = await Promise.all([pace(KRT, 'tell-pace'), pace(KNP, 'tell-pace-control')]);   // 主开发 r14965: the leg and its control wait side by side, each its own keeper and folder
  ok(pc.atOnce === 1 && pc.afterWindow === 2 && pc.quiet === 2 && pc.later === 3 && pc.gap >= 150,
    `r12523 (a): three refusals at once tell the panel ONCE at once and ONCE more when the window ends (${pc.gap} ms later), then nothing while none comes; the next one past the window tells at once`, pc);
  ok(pn.atOnce === 3, `CONTROL (no pace, a copy): three refusals send three updates at once (${pn.atOnce}) — the pace leg is RED on it`, pn);
  const KS2 = fs.readFileSync(path.join(ROOT, 'src/server/browser-keeper.js'), 'utf8');
  ok(/log, who: k0 \/\* row B-ae8c: its journal lines name the profile's id, never a site \*\/, onRefused: tellRefused/.test(KS2) && /if \(refusedOwed\) \{ clearTimeout\(refusedOwed\); refusedOwed = null; \}/.test(KS2),
    'r12523 (a): the keeper\'s per-profile proxy tells it at each refusal, and its shutdown ends an owed tell');
}

console.log('§B-ae8c r12722: the refused field carries what the row draws; the journal paced; a bearer reads no refused sites');
{
  const net = require('node:net');
  const KRF = require(path.join(ROOT, 'src/server/browser-keeper.js'));
  const TSF = require(path.join(ROOT, 'src/server/browser-trace.js'));
  const RTF = require(path.join(ROOT, 'src/routes/browser-trace.js'));
  const express = require('express');
  const PIDF = 'bp-0000ae8c', OF = { engine: 'kx', label: 'Kernel X', setting: 'plugin.kx.egressAllowlist', fallback: '' };
  const mk = (Mod, name) => {
    const d = path.join(D, name), H = path.join(d, 'home'); fs.mkdirSync(H, { recursive: true });
    fs.writeFileSync(path.join(d, 'browser-profiles.json'), JSON.stringify({ version: 1, profiles: [{ id: PIDF, label: 'Kernel row', provider: 'chromium', dir: path.join(H, 'vs-kx'), createdAt: 1 }], browsers: {} }));
    const lines = [], sent = [];
    const k = Mod.create({ dataDir: d, homeDir: H, env: () => ({ HOME: H }), serverSetting: () => undefined, install: false, refusedTellMs: 200,
      log: { log: (l) => lines.push(String(l)), warn: () => { }, error: () => { } }, broadcast: (m) => { if (m && m.type === 'browser-housekeeping-updated' && m.refused) sent.push(1); } });   // a count of tells, no clock in it
    return { k, d, H, lines, sent };
  };
  const connect = (url, host) => new Promise((resolve) => { const u = new URL(url); const s0 = net.connect({ host: '127.0.0.1', port: Number(u.port) }); let b = ''; s0.on('data', (x) => { b += x; }); s0.on('close', () => resolve(b)); s0.on('error', () => resolve(b)); s0.once('connect', () => s0.write(`CONNECT ${host}:443 HTTP/1.1\r\nHost: ${host}:443\r\n\r\n`)); setTimeout(() => { try { s0.destroy(); } catch { /* gone */ } }, 3000); });
  // M1: A VALUE THE ROW DOES NOT DRAW NEVER ENTERS ITS SIGNATURE — the same site refused again, later, answers the same field
  const m1 = async (Mod, name) => {
    const sc = mk(Mod, name); const url = await sc.k._egressUrlFor(PIDF, OF);
    await connect(url, 'cdn.example'); const a1 = JSON.stringify(sc.k.egressRefusedOf(PIDF));
    await new Promise((r) => setTimeout(r, 40)); await connect(url, 'cdn.example'); const a2 = JSON.stringify(sc.k.egressRefusedOf(PIDF));
    await connect(url, 'new.example'); const a3 = JSON.stringify(sc.k.egressRefusedOf(PIDF));
    return { sc, url, a1, a2, a3 };
  };
  const g = await m1(KRF, 'refused-m1');
  ok(g.a1 === g.a2 && g.a3 !== g.a1 && !/"at"/.test(g.a1) && !/"engine"/.test(g.a1) && /"site":"cdn\.example","code":"list_empty"/.test(g.a1),   // r12828 u4: no engine either
    'r12722 M1: the same site refused again later answers the SAME field (no time in it: the row\'s signature does not move, the row is not drawn again); a NEW site changes it (its words change)', { a1: g.a1, a2: g.a2, a3: g.a3 });
  const KSRF = fs.readFileSync(path.join(ROOT, 'src/server/browser-keeper.js'), 'utf8');
  const KAT = MJ.load('src/server/browser-keeper.js', anchored(KSRF, "sites.push({ site, code: String(r.code || 'not_allowed') });", "sites.push({ site, code: String(r.code || 'not_allowed'), at: Number(r.at) || 0 });   /* MUTANT: the time back in the field */", 'r12722-at-back'), 'r12722-at-back');
  const gr = await m1(KAT, 'refused-m1-red');
  ok(gr.a1 !== gr.a2, 'CONTROL (the time back in the field, a copy): the same site refused again moves the field — the row\'s signature with it (the M1 leg is RED on it)', { a1: gr.a1, a2: gr.a2 });
  try { gr.sc.k.shutdown(); } catch { /* none */ }
  // s1: THE JOURNAL'S PACE under a flood — more than 20 refusals through the real proxy: the kept list at 20, the count right, one line
  // for the code, one tell at once and ONE trailing send
  const f = mk(KRF, 'refused-flood'); const furl = await f.k._egressUrlFor(PIDF, OF);
  const before = (f.k.egressFor(PIDF).stats || {}).refused || 0, told0 = f.sent.length;
  await Promise.all(Array.from({ length: 25 }, (_, i) => connect(furl, `flood${i}.example`)));
  await new Promise((r) => setTimeout(r, 450));
  const ef = f.k.egressFor(PIDF), flines = f.lines.filter((l) => /refused a CONNECT \(list_empty\)/.test(l));
  ok(ef.recent.length === 20 && ef.stats.refused - before === 25 && flines.length === 1 && /\[bp-0000ae8c\] refused a CONNECT \(list_empty\) — 1 of this reason since /.test(flines[0] || '') && f.sent.length - told0 >= 1 && f.sent.length - told0 <= 3,
    'r12722 s1: a flood of 25 refused CONNECTs — the kept list at 20, the count 25, ONE journal line for the code (the count carried in it), the panel told at once and then trailing (not 25 times)', { recent: ef.recent.length, refused: ef.stats.refused - before, lines: flines, tells: f.sent.length - told0 });
  // s5: the housekeeping route, asked with an agent's bearer, answers no refused sites (as the kept browsers' tabs); the owner's page does
  const tr = TSF.create({ dataDir: g.sc.d, homeDir: g.sc.H, keeper: g.sc.k, log: quiet });
  RTF.setup({ keeper: g.sc.k, trace: tr, activeSessions: new Map() });
  const app = express(); app.use(express.json()); app.use(RTF.router);
  const srv = await new Promise((res) => { const s0 = app.listen(0, '127.0.0.1', () => res(s0)); });
  const hk = async (auth) => { const r0 = await fetch(`http://127.0.0.1:${srv.address().port}/api/browser/housekeeping`, { headers: auth ? { authorization: auth } : {} }); const j = await r0.json().catch(() => null); const row = ((j && j.profiles) || []).find((x) => x.id === PIDF) || null; return { status: r0.status, has: !!(row && row.refused), row: !!row }; };
  const owner = await hk(null), agent = await hk(['Bearer ', 'vsst_', 'x'.repeat(16)].join(''));
  try { srv.closeAllConnections(); } catch { /* none */ } await new Promise((res) => srv.close(() => res()));
  try { tr.shutdown(); } catch { /* none */ }
  ok(owner.status === 200 && owner.row && owner.has && agent.status === 200 && agent.row && !agent.has, 'r12722 s5: the housekeeping answer carries the refused sites to the owner\'s page and NOT to an agent\'s bearer (the kept tabs\' own rule)', { owner, agent });
  for (const k0 of [g.sc.k, f.k]) { try { k0.shutdown(); } catch { /* none */ } }
}

for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 1, label: 'browser-registry-held ' })) ok(r.pass, r.name + (r.pass ? '' : ' — ' + r.detail));
report();
