#!/usr/bin/env node
// test-usage-side-files — B-f276 slice s1126 (lane lg-providers, 主开发 r4723): two small usage records UNDER THE STORE-READ LAW, each
// through its REAL module over a scratch data folder of this suite's own. (1) usage-cache/__models__.json, the learned models list:
// its hub writer (src/server/cli-env.js noteModelSeen) and its statusline hook (data/bin/vibespace-usage learnModel, run as a CHILD
// on a scratch cache folder). (2) usage-history/.attrib-emptied.json, the conversations a readings repair emptied: its writer
// (src/reading-repair.js repairAttribution, inside a migration as production runs it) and its reader (src/usage-history.js, the
// re-bake). The unreadable file is a PLACED refusal of the read call (fs.readFileSync answers EIO for that one path: in-process, or
// by a preload in the child), never a mode change; torn bytes are bytes written whole that do not parse. Each RED is the tip's read
// loaded as a copy and run. No vendor call, no real CLI. (3) usage-history/attribution.ndjson, which account a request bills (B-574d,
// lane bl-accounts, 主开发 r15071 / r15081): its lines are queued for the store writer (a stand-in here), the kept map answers at once, and
// the readings repair that replaces the file settles the queue first — each with its RED run.
// NO DISPLAY IN ITS SUBJECT (主开发 r7293, lane bl-ci): each env this suite builds runs cli-env's create(), whose display probe
// (detectXDisplay) asks `xset q` of every display under /tmp/.X11-unix, synchronously, 1500 ms each; on the first test machine a
// display that accepts and never answers made every build wait 1.5 s (23 s for the suite, 1 s on the second machine). The
// models list and its holds have no display in them, so envOf hands create() a resolver that names a MISSING program for the two
// display tools: the probe is refused at once. The product's own probe is lane hub-loop-stalls' unit (the loop-child census's debt).
import { scratch, anchored, placedWriter } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const M = mutantCopies('usage-side-files', REPO);
const EIO = () => Object.assign(new Error('EIO: i/o error, read (placed)'), { code: 'EIO' });
const placeReads = (file) => {
  const f = path.resolve(file), realS = fs.readFileSync; const seen = { sync: 0 };
  fs.readFileSync = function (p, ...a) { if (typeof p === 'string' && path.resolve(p) === f) { seen.sync++; throw EIO(); } return realS.call(this, p, ...a); };
  return { seen, restore: () => { fs.readFileSync = realS; } };
};
const said = (fn) => { const out = [], w = console.warn, l = console.log; console.warn = (...a) => out.push(a.join(' ')); console.log = () => { }; try { return { r: fn(), out }; } finally { console.warn = w; console.log = l; } };
let dirN = 0;
const mk = (tag) => { const d = path.join(scratch('usage-side-files'), tag + '-' + (++dirN)); fs.mkdirSync(d, { recursive: true }); return d; };
// the learned models list is THE STORE WRITER's (r5060 (b)): a read of it, or a write of the suite's own over it, first lets what the
// writer owes for it land (its flushSync — as the suites over accounts.json wait for their saves)
const SWR = require(path.join(path.resolve(new URL('..', import.meta.url).pathname), 'src/store-writer.js'));
const landed = (f) => { try { SWR.storeWriter().flushSync([f], { waitedBy: 'test-usage-side-files: the models list read right after a sighting' }); } catch { /* nothing owed */ } };
const bytes = (f) => { landed(f); return fs.readFileSync(f); };
const put = (f, data) => { landed(f); fs.writeFileSync(f, data); };
const asides = (f) => fs.readdirSync(path.dirname(f)).filter((n) => n.startsWith(path.basename(f) + '.corrupt-'));
const TORN = Buffer.from('[{"id":"claude-a-1","label":"A 1"},{"id":"claude-a');
/** a wait on a FACT, bounded; its expiry is a named harness line */
const until = async (fact, what, ms = 5000) => { const end = Date.now() + ms; while (!fact() && Date.now() < end) await new Promise((r) => setTimeout(r, 10)); if (!fact()) ok(false, `THE HARNESS's BOUND (never the product's answer): ${what} within ${ms / 1000} s`); return fact(); };

console.log('§1 the learned models list — the hub writer (src/server/cli-env.js noteModelSeen)');
const CE_SRC = fs.readFileSync(path.join(REPO, 'src/server/cli-env.js'), 'utf8');
const CE = require(path.join(REPO, 'src/server/cli-env.js'));
const DISPLAY_TOOLS = ['xset', 'xauth'];   // the display probe's two programs: named missing (the head says why)
const envOf = (Mod, root) => { fs.mkdirSync(path.join(root, 'data', 'usage-cache'), { recursive: true }); return Mod.create({ rootDir: root, CLAUDE_CMD_RAW: path.join(root, 'no-claude'), CODEX_CMD_RAW: path.join(root, 'no-codex'), resolveCmd: (c) => (DISPLAY_TOOLS.includes(c) ? path.join(root, 'no-' + c) : c), getOAuthToken: () => { }, usagePollingEnabled: () => false, refreshHarnessModels: () => { }, broadcast: () => { }, getTelemetry: () => null, getPlugins: () => null }); };
const modelsOf = (root) => path.join(root, 'data', 'usage-cache', '__models__.json');
const idsOf = (f) => { landed(f); return JSON.parse(fs.readFileSync(f, 'utf8')).map((m) => m.id); };
{
  const R = mk('hub'), F = modelsOf(R), env = envOf(CE, R);
  env.noteModelSeen('claude-a-1'); env.noteModelSeen('claude-a-2');
  ok(JSON.stringify(idsOf(F)) === '["claude-a-1","claude-a-2"]', 'CONTROL: no file starts the list, a list that parses merges', idsOf(F));
  const b0 = bytes(F);
  const pr = placeReads(F); let s;
  try { s = said(() => { for (const id of ['claude-a-3', 'claude-a-4', 'claude-a-5', 'claude-a-6']) env.noteModelSeen(id); }); } finally { pr.restore(); }
  ok(pr.seen.sync === 1 && !!env.modelsHeld() && bytes(F).equals(b0) && s.out.length === 1 && /could not be read \(EIO\) — held: nothing is written over it/.test(s.out[0]),
    'UNREADABLE (a placed EIO on its read): HELD — nothing written over the list (its bytes byte for byte), said ONCE, and the next three sightings read NOTHING (no read on the loop a record while held)', { reads: pr.seen.sync, out: s.out });
  const lifted = await env.modelsReadAgain();
  ok(lifted === true && !env.modelsHeld() && JSON.stringify(idsOf(F)) === '["claude-a-1","claude-a-2","claude-a-3","claude-a-4","claude-a-5","claude-a-6"]',
    'THE HEAL at the next good read (the hold\'s read again, off the loop): the ids seen while held are merged with the whole list', idsOf(F));
  put(F, TORN);
  const t = said(() => env.noteModelSeen('claude-a-7'));
  ok(bytes(F).equals(TORN) && /did not parse/.test(t.out.join('|')), 'TORN bytes: held, nothing written over them at the read (their bytes byte for byte), said', t.out);
  await until(() => { try { return JSON.stringify(idsOf(F)) === '["claude-a-7"]'; } catch { return false; } }, 'the hold\'s lift from torn bytes (their copy made off the loop, then a fresh list)');
  ok(asides(F).length === 1 && bytes(path.join(path.dirname(F), asides(F)[0])).equals(TORN), 'TORN: kept aside FIRST (the family\'s copy, off the loop), then a fresh list with the waiting id', { ids: idsOf(F), asides: asides(F) });
  env.noteModelSeen('claude-a-1');
  ok(idsOf(F).includes('claude-a-1'), 'after a fresh list the process learns its models again at their next sighting (what it had learned is not taken as written)', idsOf(F));
  put(F, TORN);
  const env2 = envOf(CE, R);
  said(() => env2.noteModelSeen('claude-a-8'));
  await until(() => { try { return idsOf(F).includes('claude-a-8'); } catch { return false; } }, 'a second start\'s lift over the same torn bytes');
  ok(asides(F).length === 1, 'the same torn bytes met again are kept ONCE (their copy found beside the file, none made twice)', asides(F));
  put(F, '');
  const env3 = envOf(CE, R), z = said(() => env3.noteModelSeen('claude-a-9'));
  ok(fs.statSync(F).size === 0 && !!env3.modelsHeld(), 'ZERO BYTES at the read: held, nothing written over them at the read (the hold\'s own two looks decide later)', { size: fs.statSync(F).size, out: z.out });
  // (r5060 (b)) THE HUB's WRITE WHOLE OR NOT AT ALL, OFF THE LOOP: the list is the store writer's (its temp, write and rename on its
  // thread — the writer's own suites hold that law); right after a sighting the newest list is what the writer OWES, the next sighting
  // reads it (never the older file), and it lands whole. Its RED: the release's write in place, a placed half-way write — torn
  const halfWrites = (file) => { const realW = fs.writeFileSync, f = path.resolve(file), seen = { n: 0 };
    fs.writeFileSync = function (q, data, ...x) { if (path.resolve(String(q)) === f && typeof data === 'string') { seen.n++; realW.call(this, q, data.slice(0, data.length >> 1)); throw Object.assign(new Error('EIO (placed, half-way)'), { code: 'EIO' }); } return realW.call(this, q, data, ...x); };
    return { seen, restore: () => { fs.writeFileSync = realW; } }; };
  {
    const R4 = mk('hub-whole'), F4 = modelsOf(R4), env4 = envOf(CE, R4);
    env4.noteModelSeen('claude-w-1'); env4.noteModelSeen('claude-w-2');
    const owedNow = SWR.storeWriter().owed(F4);
    ok(JSON.stringify(idsOf(F4)) === '["claude-w-1","claude-w-2"]' && !fs.readdirSync(path.dirname(F4)).some((n) => n.endsWith('.tmp')), 'THE HUB\'s WRITE IS THE STORE WRITER\'s (r5060 (b)): two sightings in a row — the second read what the first still OWED — land as one whole list, no temp beside it', { owed: owedNow != null, ids: idsOf(F4) });
    const INPLACE = M.load('src/server/cli-env.js', anchored(CE_SRC, "  try { w.dirty(file, { name: 'models.write', exclusive: excl, onWritten: answered, produce: () => JSON.stringify(_modelsList) }); return true; } catch { return false; }\n", "  try { fs.writeFileSync(file, JSON.stringify(list)); return true; } catch { return false; }\n", 'the release write in place'), 'models-inplace-write');
    const R5 = mk('hub-inplace'), F5 = modelsOf(R5), env5 = envOf(INPLACE, R5);
    env5.noteModelSeen('claude-w-1');
    const hw5 = halfWrites(F5); try { env5.noteModelSeen('claude-w-2'); } finally { hw5.restore(); }
    let torn5 = false; try { JSON.parse(fs.readFileSync(F5, 'utf8')); } catch { torn5 = true; }
    ok(hw5.seen.n === 1 && torn5, 'CONTROL (the release\'s write in place, run): a write that dies half-way leaves the list TORN — a reader would meet half a list', fs.readFileSync(F5, 'utf8').slice(0, 60));
  }
  // (r5110) A LIST READ MISSING IS WRITTEN EXCLUSIVELY (the store writer's door): the hook's list appears between the hub's read
  // («missing») and its write's landing — kept as it is, and the refused id is learned again at its next sighting, merged into it.
  // Its RED: the follow's write, not exclusive, lands over the hook's list
  {
    const HOOKS = JSON.stringify([{ id: 'claude-hook-1', label: 'Hook 1' }]);
    const R6 = mk('hub-excl'), F6 = modelsOf(R6), env6 = envOf(CE, R6);
    said(() => env6.noteModelSeen('claude-e-1'));   // the read answered missing: the write owed, exclusive
    fs.writeFileSync(F6, HOOKS);   // the hook's list appears before the hub's write lands (written here directly: no flush first)
    const hb = fs.readFileSync(F6);
    said(() => landed(F6));
    ok(fs.readFileSync(F6).equals(hb), 'A LIST READ MISSING IS WRITTEN EXCLUSIVELY (r5110): the hook\'s list that appeared meanwhile is kept as it is (byte for byte), never written over', fs.readFileSync(F6, 'utf8').slice(0, 80));
    await until(() => { said(() => env6.noteModelSeen('claude-e-1')); try { return idsOf(F6).includes('claude-e-1'); } catch { return false; } }, 'the refused id learned again at a later sighting');
    ok(JSON.stringify(idsOf(F6)) === '["claude-hook-1","claude-e-1"]', '…and the refused id is learned again at its next sighting, merged into the list that appeared', idsOf(F6));
    const NOEX = M.load('src/server/cli-env.js', anchored(CE_SRC, "name: 'models.write', exclusive: excl, onWritten: answered,", "name: 'models.write', onWritten: answered,", 'the follow write, not exclusive'), 'models-not-exclusive');
    const R7 = mk('hub-noexcl'), F7 = modelsOf(R7), env7 = envOf(NOEX, R7);
    said(() => env7.noteModelSeen('claude-e-1'));
    fs.writeFileSync(F7, HOOKS);
    said(() => landed(F7));
    ok(JSON.stringify(JSON.parse(fs.readFileSync(F7, 'utf8')).map((m) => m.id)) === '["claude-e-1"]', 'CONTROL (the follow\'s write, not exclusive, run): it lands over the hook\'s list — the hook\'s id gone', fs.readFileSync(F7, 'utf8').slice(0, 80));
  }
  // (r5157) THE EXCLUSIVE MARK IS STICKY from a «missing» read until the first landing: TWO sightings before the first write lands (the
  // second reads the hub's own owed list as «data»), the hook's list appears meanwhile — kept; both ids learned again and merged. Its RED:
  // the small's mark judged per read (the second sighting turns it off: the write lands over the hook's list)
  {
    const HOOKS2 = JSON.stringify([{ id: 'claude-hook-1', label: 'Hook 1' }]);
    const sticky = async (Mod, tag) => {
      const R = mk(tag), F = modelsOf(R), env = envOf(Mod, R);
      said(() => { env.noteModelSeen('claude-s-1'); env.noteModelSeen('claude-s-2'); });   // both inside the wait: the second reads what the first owes
      fs.writeFileSync(F, HOOKS2);   // the hook's list appears before the hub's first write lands
      const hb = fs.readFileSync(F); said(() => landed(F));
      return { F, env, kept: fs.readFileSync(F).equals(hb) };
    };
    const s = await sticky(CE, 'hub-sticky');
    ok(s.kept, 'THE MARK IS STICKY (r5157): two sightings before the first write lands — the second read the hub\'s own owed list — and the hook\'s list that appeared is kept, byte for byte', fs.readFileSync(s.F, 'utf8').slice(0, 80));
    await until(() => { said(() => { s.env.noteModelSeen('claude-s-1'); s.env.noteModelSeen('claude-s-2'); }); try { const ids = idsOf(s.F); return ids.includes('claude-s-1') && ids.includes('claude-s-2'); } catch { return false; } }, 'both refused ids learned again at later sightings');
    ok(JSON.stringify(idsOf(s.F)) === '["claude-hook-1","claude-s-1","claude-s-2"]', '…and both ids are learned again, merged into the list that appeared', idsOf(s.F));
    const PERREAD = M.load('src/server/cli-env.js', anchored(CE_SRC, '  const excl = _modelsExclusive;\n', '  const excl = exclusive;\n', 'the small mark per read'), 'models-mark-per-read');
    const sr = await sticky(PERREAD, 'hub-sticky-red');
    ok(!sr.kept && JSON.stringify(JSON.parse(fs.readFileSync(sr.F, 'utf8')).map((m) => m.id)) === '["claude-s-1","claude-s-2"]', 'CONTROL (the small\'s mark judged per read, run): the second sighting turns the door off and the first write lands over the hook\'s list — the hook\'s id gone', fs.readFileSync(sr.F, 'utf8').slice(0, 80));
    // (the read's should, r5300: placed AT THE CALL) THE MARK OUTLIVES A FAILURE THAT IS NOT «appeared»: the first exclusive write FAILS on
    // the writer's own thread — a stand-in thread running the REAL writeJob (scripts/fixtures/store-stand-writer.cjs) refuses the models
    // file's write with EIO (the writer names it: the witness) — the hook's list appears, a second sighting reads the hub's own owed list
    // as data: the retry is STILL exclusive and the hook's list kept. Its RED: the mark dropped at any failure. cli-env asks for the
    // process's writer at each write, so this scene hands it the stand-in's (restored after it)
    const STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(mk('stand'));
    const failedFirst = async (Mod, tag) => {
      const R = mk(tag), F = modelsOf(R), env = envOf(Mod, R), base = path.basename(F);
      const SW0 = SWR.storeWriter, W = SWR.create({ log: { log() { }, info() { }, warn() { }, error() { } }, workerPath: STAND.path, durableMs: 1500 });
      SWR.storeWriter = () => W;
      try {
        said(() => env.noteModelSeen('claude-f-1'));   // read missing: the write owed, exclusive
        STAND.failOn(base, true); said(() => landed(F)); const why = W.whyNotDurable(F); STAND.failOn(base, false);
        fs.writeFileSync(F, HOOKS2); const hb = fs.readFileSync(F);   // the hook's list appears before the retry lands
        said(() => env.noteModelSeen('claude-f-2')); said(() => landed(F));   // the second sighting reads the owed list: the retry
        return { why, kept: fs.readFileSync(F).equals(hb) };
      } finally { SWR.storeWriter = SW0; STAND.failOn(base, false); try { W.stop(); } catch { } }
    };
    const ff = await failedFirst(CE, 'hub-failed-first');
    ok(!!ff.why && ff.why.code === 'EIO' && ff.kept, 'THE MARK OUTLIVES A FAILURE THAT IS NOT «appeared» (the read\'s should, placed at the call): the first exclusive write failed EIO on the writer\'s thread (named by the writer), the hook\'s list appeared, the second sighting read the owed list — the retry stayed exclusive and the hook\'s list is kept', ff);
    const ANYFAIL = M.load('src/server/cli-env.js', anchored(CE_SRC, '    if (ok) { _modelsExclusive = false; return; }', '    _modelsExclusive = false; if (ok) return;', 'the mark dropped at any failure'), 'models-mark-any-failure');
    const fr = await failedFirst(ANYFAIL, 'hub-failed-first-red');
    ok(!!fr.why && fr.why.code === 'EIO' && !fr.kept, 'CONTROL (the mark dropped at any failure, run): the first write failed EIO on the writer\'s thread (named by the writer), and the retry — no longer exclusive — lands over the hook\'s list', fr);
    // A REFUSAL WHOSE FILE IS LATER REMOVED: the next «missing» read clears the writer's «appeared» and writes again — EXCLUSIVELY (a hook's
    // list that appears before THAT write lands is kept too). Its RED: «appeared» left standing — every later write dropped, the writer
    // naming why. Each plant has its witness (law 1): the first write met the hook's file (kept byte for byte); a FRESH id each round,
    // so every sighting after the removal asks a write of its own
    const removed = async (Mod, tag) => {
      const R = mk(tag), F = modelsOf(R), env = envOf(Mod, R);
      said(() => env.noteModelSeen('claude-r-1')); fs.writeFileSync(F, HOOKS2); const hb = fs.readFileSync(F); said(() => landed(F));   // refused: the hook's file appeared
      const metHook = fs.readFileSync(F).equals(hb);
      fs.unlinkSync(F);   // then that file is removed (a person clears the cache)
      for (const id of ['claude-r-2', 'claude-r-3', 'claude-r-4']) { said(() => env.noteModelSeen(id)); said(() => landed(F)); }
      const why = SWR.storeWriter().whyNotDurable(F), there = fs.existsSync(F), ids = there ? idsOf(F) : null;
      let keptAgain = null;   // removed once more: a «missing» read, and the hook's list appears before that write lands — kept (exclusive)
      if (there) { fs.unlinkSync(F); said(() => env.noteModelSeen('claude-r-5')); fs.writeFileSync(F, HOOKS2); const hb2 = fs.readFileSync(F); said(() => landed(F)); keptAgain = fs.readFileSync(F).equals(hb2); }
      return { metHook, there, ids, why, keptAgain };
    };
    const rm = await removed(CE, 'hub-appeared-removed');
    ok(rm.metHook && rm.there && ['claude-r-2', 'claude-r-3', 'claude-r-4'].every((id) => rm.ids.includes(id)) && !rm.ids.includes('claude-hook-1') && rm.keptAgain === true,
      'A REFUSAL WHOSE FILE IS LATER REMOVED (the round\'s should): the first write met the hook\'s file and kept it; after its removal the next «missing» read clears the writer\'s «appeared» and three fresh ids are written; removed again, the hook\'s list that appears before the next write lands is kept — that write is exclusive', rm);
    const NOCLEAR = M.load('src/server/cli-env.js', anchored(CE_SRC, "  if (exclusive && _modelsAppeared) { try { w.dirty(file, { exclusive: false }); _modelsAppeared = false; } catch { /* «appeared» stands: the writer drops this write */ } }", '', 'appeared left standing'), 'models-appeared-standing');
    const rr = await removed(NOCLEAR, 'hub-appeared-removed-red');
    ok(rr.metHook && !rr.there && !!rr.why && rr.why.code === 'EEXIST', 'CONTROL (the writer\'s «appeared» left standing, run): the first write met the hook\'s file (kept); after its removal three fresh ids each ask a write and every one is dropped — the writer names why (its file appeared: EEXIST), no list written', rr);
  }
  // THE TIP's read (the RED): a failed or torn read read as an empty list
  const TIP = M.load('src/server/cli-env.js', anchored(CE_SRC, '    const a = SR.storeAnswer(read, { valid: Array.isArray });\n', "    const a = (() => { try { const v = JSON.parse(read.text); return { state: 'data', value: Array.isArray(v) ? v : [] }; } catch { return { state: 'data', value: [] }; } })();\n", 'the tip read'), 'models-tip-read');
  const R2 = mk('hub-tip'), F2 = modelsOf(R2), tip = envOf(TIP, R2);
  tip.noteModelSeen('claude-b-1'); tip.noteModelSeen('claude-b-2');
  landed(F2);   // what the writer owed has landed: the next sighting reads the file
  const p2 = placeReads(F2); try { said(() => tip.noteModelSeen('claude-b-3')); } finally { p2.restore(); }
  ok(JSON.stringify(idsOf(F2)) === '["claude-b-3"]', 'CONTROL (the tip\'s read, run): an unreadable list is written over with ONE id — the two it held gone', idsOf(F2));
}

console.log('§1b whose model it is (r16017 (a)): a name only a third-party provider serves is never learned for the plain sign-in');
{
  const CSJ_REL = 'src/server/stdout/claude-stream-json.js', CSJ_SRC = fs.readFileSync(path.join(REPO, CSJ_REL), 'utf8');
  const PV = 'pv-0123456789ab', RULE = 'if (!servedByThirdParty(session)) noteModelSeen(session._servedModel);';
  // THE ROAD WHOLE: an assistant record on the conversation's stream → the real claude parse → the real writer → the list's file. The
  // engine is a stand-in but for the one call the parse reads back (the served model's latch)
  const learnedBy = (Mod, tag) => {
    const R = mk(tag), F = modelsOf(R), env = envOf(CE, R);
    const consumer = Mod.create({ activeSessions: new Map(), CLAUDE_STREAM_TYPES: new Set(['assistant']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: '', checkClaudeGoalStatus() { },
      engine: new Proxy({}, { get: (_, k) => (k === 'noteServedModel' ? (s, m) => { s._servedModel = m; } : () => undefined) }),
      noteModelSeen: (id) => env.noteModelSeen(id), sbSeenFirst: () => false, hosts: null, usageHistory: null, pagesRef: {}, brainRef: null });
    const served = (id, model, facts) => {
      const session = { mode: 'chat', backend: 'claude', buffer: '', clients: new Map(), name: 'a made-up conversation', sockName: 'cw-' + tag + '-' + id, ...facts };
      const pty = { onData(fn) { this.fn = fn; }, onExit() { }, write() { } };
      consumer.attach(session, tag + '-' + id, pty, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { }, applyTaskToolUpdate() { }, emitTaskListTodos() { } });
      pty.fn(JSON.stringify({ type: 'assistant', uuid: 'u-' + id, message: { id: 'msg_' + id, role: 'assistant', model, content: [{ type: 'text', text: 'made up' }] } }) + '\n');
      return session._servedModel === model;
    };
    const latched = [
      served('own', 'my-gateway-large', {}),                                              // the plain sign-in (a person's own gateway answers it)
      served('acct', 'claude-made-up-1', { _accountId: 'sub-0a1b2c' }),                   // an account of the roster
      served('pool', 'claude-made-up-2', { _accountId: 'pool-0a1b2c', _heldPoolMember: 'sub-0a1b2c' }),   // a pool on a member of its own
      served('pv', 'provider-only-large', { _accountId: PV }),                            // a provider's own conversation
      served('fallback', 'provider-only-small', { _accountId: 'pool-0a1b2c', _heldPoolMember: PV }),      // a pool standing on its fallback provider
    ];
    return { latched, ids: idsOf(F) };
  };
  const a = learnedBy(require(path.join(REPO, CSJ_REL)), 'served-by');
  ok(a.latched.every(Boolean) && JSON.stringify(a.ids) === '["my-gateway-large","claude-made-up-1","claude-made-up-2"]',
    'WHO SERVED IT DECIDES: the plain sign-in, a roster account and a pool on its own member teach the list; a provider\'s conversation and a pool standing on its fallback provider teach nothing (each conversation keeps its own served model)', a);
  const red = (tag, to) => learnedBy(M.load(CSJ_REL, anchored(CSJ_SRC, RULE, to, tag), 'served-by-' + tag), 'served-by-' + tag).ids;
  const all = red('no-rule', 'noteModelSeen(session._servedModel);');
  ok(JSON.stringify(all) === '["my-gateway-large","claude-made-up-1","claude-made-up-2","provider-only-large","provider-only-small"]', 'CONTROL (the release\'s line, run): both of the provider\'s names are on the plain sign-in\'s list', all);
  const acctOnly = red('account-only', "if (!/^pv-/.test(String(session._accountId || ''))) noteModelSeen(session._servedModel);");
  ok(JSON.stringify(acctOnly) === '["my-gateway-large","claude-made-up-1","claude-made-up-2","provider-only-small"]', 'CONTROL (judged by the conversation\'s account alone, run): the pool standing on its fallback provider still teaches the provider\'s name', acctOnly);
}

console.log('§2 the learned models list — the statusline hook (data/bin/vibespace-usage learnModel), run as a child');
const HOOK = path.join(REPO, 'data/bin/vibespace-usage');
const PRELOAD = path.join(mk('preload'), 'eio.cjs');
fs.writeFileSync(PRELOAD, "const fs = require('fs'), path = require('path'); const f = path.resolve(process.env.PLACED_EIO_FILE || '/none'), real = fs.readFileSync;\nfs.readFileSync = function (p, ...a) { if (typeof p === 'string' && path.resolve(p) === f) throw Object.assign(new Error('EIO (placed)'), { code: 'EIO' }); return real.call(this, p, ...a); };\n");
const PRELOAD_HALF = path.join(path.dirname(PRELOAD), 'half.cjs');
fs.writeFileSync(PRELOAD_HALF, "const fs = require('fs'), path = require('path'); const f = path.resolve(process.env.PLACED_HALF_FILE || '/none'), real = fs.readFileSync; let n = 0;\nfs.readFileSync = function (p, ...a) { const b = real.call(this, p, ...a); if (typeof p === 'string' && path.resolve(p) === f && n++ === 0 && Buffer.isBuffer(b)) return b.subarray(0, Math.max(1, b.length >> 1)); return b; };\n");
const runHook = (script, dir, id, mode = null, more = {}) => {   // mode: 'eio' (a placed EIO on the list's reads) | 'half' (its FIRST read answers half the bytes: a writer mid-write)
  const f = path.join(dir, '__models__.json'), pre = mode === 'eio' ? ['-r', PRELOAD] : mode === 'half' ? ['-r', PRELOAD_HALF] : [];
  const env = { PATH: process.env.PATH, HOME: dir, VS_NO_REAL_CLI: '1', VIBESPACE_USAGE_CACHE: dir, ...(mode === 'eio' ? { PLACED_EIO_FILE: f } : mode === 'half' ? { PLACED_HALF_FILE: f } : {}), ...more };
  return spawnSync(process.execPath, [...pre, script], { input: JSON.stringify({ model: { id, display_name: id } }), env, encoding: 'utf8', timeout: 20000 });
};
{
  const D = mk('hook'), F = path.join(D, '__models__.json');
  runHook(HOOK, D, 'claude-h-1'); runHook(HOOK, D, 'claude-h-2');
  ok(JSON.stringify(idsOf(F)) === '["claude-h-1","claude-h-2"]', 'CONTROL: the hook starts the list and merges into it', idsOf(F));
  const b0 = bytes(F), r = runHook(HOOK, D, 'claude-h-3', 'eio');
  ok(r.status === 0 && bytes(F).equals(b0), 'UNREADABLE (a placed EIO through a preload): the hook writes nothing over the list (its bytes byte for byte)', { status: r.status, err: (r.stderr || '').slice(0, 200) });
  runHook(HOOK, D, 'claude-h-3');
  ok(JSON.stringify(idsOf(F)) === '["claude-h-1","claude-h-2","claude-h-3"]', 'THE HEAL: the next status line that reads merges the id', idsOf(F));
  fs.writeFileSync(F, TORN); runHook(HOOK, D, 'claude-h-4');
  ok(JSON.stringify(idsOf(F)) === '["claude-h-4"]' && asides(F).length === 1 && bytes(path.join(D, asides(F)[0])).equals(TORN) && !fs.readdirSync(D).some((n) => n.endsWith('.part') || n.endsWith('.tmp')), 'TORN (two looks agree): the hook keeps the bytes aside first, written whole under a part name (no part, no temp left), then starts the list', { ids: idsOf(F), asides: asides(F) });
  { const DH = mk('hook-half'), FH = path.join(DH, '__models__.json'); runHook(HOOK, DH, 'claude-k-1'); runHook(HOOK, DH, 'claude-k-2'); const bh = bytes(FH), rh = runHook(HOOK, DH, 'claude-k-3', 'half');
    ok(rh.status === 0 && bytes(FH).equals(bh) && asides(FH).length === 0, 'A HALF READ (r5060 (b): its first read answers half the bytes — a writer mid-write): the second look disagrees, so no answer — nothing set aside, nothing written', { asides: asides(FH) }); }
  fs.writeFileSync(F, ''); const zr = runHook(HOOK, D, 'claude-h-5');
  ok(zr.status === 0 && fs.statSync(F).size === 0, 'ZERO BYTES (a writer mid-write): the hook writes nothing over them (no answer; the next status line reads again)', { size: fs.statSync(F).size });
  const HOOK_SRC = fs.readFileSync(HOOK, 'utf8');
  { const oneLook = path.join(mk('hook-onelook'), 'vibespace-usage');
    fs.writeFileSync(oneLook, anchored(HOOK_SRC, "      if (!again || !again.equals(buf)) return;\n", '', 'the hook judged torn after one read'));
    const DO = mk('hook-onelook-data'), FO = path.join(DO, '__models__.json'); runHook(oneLook, DO, 'claude-l-1'); runHook(oneLook, DO, 'claude-l-2'); runHook(oneLook, DO, 'claude-l-3', 'half');
    ok(JSON.stringify(idsOf(FO)) === '["claude-l-3"]' && asides(FO).length === 1, 'CONTROL (torn after ONE read, run): the same half read is set aside and the list starts again with one id — the hub\'s ids gone', { ids: idsOf(FO), asides: asides(FO) }); }
  { // r16017 (a), the hook's half: a terminal conversation on a provider names its account to the hook (VIBESPACE_ACCOUNT_KEY)
    const D3 = mk('hook-provider'), F3 = path.join(D3, '__models__.json'), RULE = "  if (isThirdPartyAccount(String(process.env.VIBESPACE_ACCOUNT_KEY || ''))) return;\n";
    const pv = runHook(HOOK, D3, 'claude-provider-1', null, { VIBESPACE_ACCOUNT_KEY: 'pv-0123456789ab' }), none = !fs.existsSync(F3);
    runHook(HOOK, D3, 'claude-own-1', null, { VIBESPACE_ACCOUNT_KEY: 'sub-0a1b2c' }); runHook(HOOK, D3, 'claude-own-2', null, { VIBESPACE_ACCOUNT_KEY: 'pv-anthropic-subscription' });
    ok(pv.status === 0 && none && JSON.stringify(idsOf(F3)) === '["claude-own-1","claude-own-2"]', 'A PROVIDER\'s terminal conversation teaches the hook\'s list nothing (no file made); a roster account\'s does, and one under a built-in record\'s id', { status: pv.status, none, ids: idsOf(F3) });
    // (r16038) THE HOOK's SPELLING IS THE HUB's RULE: the same answer for every built-in record's id, a third party's, the ids of a roster and what is no id
    const { PRESETS } = require(path.join(REPO, 'src/model-providers.js')), HUBS = require(path.join(REPO, 'src/provider-ids.js')).isThirdPartyAccount;
    const spelled = (src) => new Function(src.split('\n').filter((l) => /^const (BUILT_IN_PROVIDERS|isThirdPartyAccount) = /.test(l)).join('\n') + '\nreturn isThirdPartyAccount;')();   // eslint-disable-line no-new-func — the hook's own two lines
    const KEYS = [...PRESETS.map((p) => p.id), 'pv-0123456789ab', 'pv-anthropic', 'pv-anthropic-subscription-2', 'pv-', 'pv-Upper', 'pv-' + 'a'.repeat(64), 'pv-' + 'a'.repeat(65), 'sub-0a1b2c', 'pool-0a1b2c', '__global__', ''];
    const apart = (src) => { const f = spelled(src); return KEYS.filter((k) => f(k) !== HUBS(k)); };
    ok(PRESETS.length > 0 && PRESETS.every((p) => !HUBS(p.id)) && HUBS('pv-0123456789ab') && apart(HOOK_SRC).length === 0, 'the hook and the hub answer alike for every built-in record\'s id, a third party\'s, a roster account\'s and what is no id', apart(HOOK_SRC));
    const wider = apart(anchored(HOOK_SRC, " && !BUILT_IN_PROVIDERS.includes(id);", ';', 'the hook judged by the prefix')), shorter = apart(anchored(HOOK_SRC, ", 'pv-anthropic-api'", '', 'a built-in record the hook does not know'));
    ok(JSON.stringify(wider) === JSON.stringify(PRESETS.map((p) => p.id)) && JSON.stringify(shorter) === '["pv-anthropic-api"]', 'CONTROL (the hook\'s first form, every id with the prefix; its list one short): they part on the built-in records\' ids, by name', { wider, shorter });
    const noRule = path.join(mk('hook-no-provider-rule'), 'vibespace-usage'); fs.writeFileSync(noRule, anchored(HOOK_SRC, RULE, '', 'the hook without the provider rule'));
    const D4 = mk('hook-provider-red'); runHook(noRule, D4, 'claude-provider-1', null, { VIBESPACE_ACCOUNT_KEY: 'pv-0123456789ab' });
    ok(JSON.stringify(idsOf(path.join(D4, '__models__.json'))) === '["claude-provider-1"]', 'CONTROL (the release\'s hook, run): the provider\'s name is learned', fs.readdirSync(D4)); }
  const tipHook = path.join(mk('hook-tip'), 'vibespace-usage');
  fs.writeFileSync(tipHook, anchored(HOOK_SRC, "  try { buf = fs.readFileSync(f); } catch (e) { if (!e || e.code !== 'ENOENT') return; }\n", "  try { buf = fs.readFileSync(f); } catch (e) { buf = Buffer.from('[]'); }   // THE TIP: a failed read is an empty list\n", 'the hook tip read'));
  const D2 = mk('hook-tip-data'), F2 = path.join(D2, '__models__.json');
  runHook(tipHook, D2, 'claude-i-1'); runHook(tipHook, D2, 'claude-i-2'); runHook(tipHook, D2, 'claude-i-3', 'eio');
  ok(JSON.stringify(idsOf(F2)) === '["claude-i-3"]', 'CONTROL (the hook\'s tip read, run): an unreadable list is written over with ONE id', idsOf(F2));
}

console.log('§3 the emptied conversations list — its writer (the readings repair, in its migration) and its reader (the re-bake)');
const MR = require(path.join(REPO, 'src/migration-reads.js'));
const { SlotTransitions } = require(path.join(REPO, 'src/slot-transitions.js'));
const RR_SRC = fs.readFileSync(path.join(REPO, 'src/reading-repair.js'), 'utf8'), UH_SRC = fs.readFileSync(path.join(REPO, 'src/usage-history.js'), 'utf8');
const RR = require(path.join(REPO, 'src/reading-repair.js')), UH = require(path.join(REPO, 'src/usage-history.js')).UsageHistory;
const DEAD = 'sub-dead0000', LIVE = 'sub-live0000', WIPE = Date.parse('2026-09-03T05:55:00Z'), AFTER = Date.parse('2026-09-07T06:30:00Z');
const fixture = () => {   // conv-X: its ONLY attribution entry on the dead account (test-readings-attribution §11c's shape)
  const dataDir = path.join(mk('emptied'), 'data');
  for (const p of ['subs/' + DEAD, 'usage-cache', 'usage-history', 'session-meta']) fs.mkdirSync(path.join(dataDir, p), { recursive: true });
  const cp = path.join(dataDir, 'subs', DEAD, '.credentials.json');
  fs.writeFileSync(cp, JSON.stringify({ claudeAiOauth: { accessToken: '', refreshToken: '', expiresAt: 0 } })); fs.utimesSync(cp, WIPE / 1000, WIPE / 1000);
  const hist = path.join(dataDir, 'usage-history');
  fs.writeFileSync(path.join(hist, 'attribution.ndjson'), JSON.stringify({ sid: 'conv-X', acct: DEAD, pool: 'pool-1', ts: AFTER }) + '\n');
  fs.writeFileSync(path.join(hist, 'events-2026-09.ndjson'), JSON.stringify({ ts: AFTER, sid: 'conv-X', acct: DEAD, atype: 'subscription', aname: 'Personal', model: 'm', cost: 1 }) + '\n');
  fs.writeFileSync(path.join(hist, '.attrib-rebake-v1'), '{}');
  fs.writeFileSync(path.join(dataDir, 'session-meta', 'sess-x.json'), JSON.stringify({ claudeSessionId: 'conv-X', accountId: LIVE, backend: 'claude' }));
  return { dataDir, hist, list: path.join(hist, '.attrib-emptied.json'), map: path.join(hist, 'attribution.ndjson'), marker: path.join(hist, '.attrib-rebake-v1'), events: path.join(hist, 'events-2026-09.ndjson') };
};
const repairIn = (Mod, fx) => { try { return { r: said(() => MR.during(() => Mod.repairReadings({ dataDir: fx.dataDir, members: [{ id: DEAD, credsPath: path.join(fx.dataDir, 'subs', DEAD, '.credentials.json') }], transitions: new SlotTransitions({ dataDir: fx.dataDir }), id: 'T-s1126' }), fx.dataDir)).r }; } catch (e) { return { e }; } };
const rebake = (Cls, fx) => said(() => new Cls({ dataDir: fx.dataDir, homeDir: mk('home'), resolveAccount: (id) => (id === LIVE ? { type: 'subscription', name: 'Live' } : null) })._maybeRebakeAttribution());
const xOf = (fx) => fs.readFileSync(fx.events, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).find((e) => e.sid === 'conv-X');
{
  const fx = fixture(); fs.writeFileSync(fx.list, JSON.stringify(['conv-OLD']));
  const was = { list: bytes(fx.list), map: bytes(fx.map) };
  const pr = placeReads(fx.list); let held; try { held = repairIn(RR, fx); } finally { pr.restore(); }
  ok(!!held.e && held.e.code === MR.CODE && bytes(fx.list).equals(was.list) && bytes(fx.map).equals(was.map) && fs.existsSync(fx.marker),
    'WRITER, UNREADABLE (a placed EIO, inside its migration): the repair is «not run» and its attribution part writes NOTHING — the list and the attribution map byte for byte, the re-bake marker kept (the list read FIRST)', { code: held.e && held.e.code, msg: held.e && String(held.e.message).slice(0, 120) });
  const healed = repairIn(RR, fx);
  ok(!healed.e && JSON.stringify(JSON.parse(fs.readFileSync(fx.list, 'utf8'))) === '["conv-OLD","conv-X"]' && !fs.existsSync(fx.marker), 'THE HEAL: the next start\'s run (the read answers) runs the repair WHOLE — the list keeps what it held and names conv-X, the marker cleared for the re-bake', fs.readFileSync(fx.list, 'utf8'));
  const fx2 = fixture(); fs.writeFileSync(fx2.list, TORN); const w2 = bytes(fx2.map);
  const torn = repairIn(RR, fx2);
  ok(!!torn.e && torn.e.code === MR.CODE && /restore it from a copy/.test(String(torn.e.message)) && !/move it aside/i.test(String(torn.e.message)) && bytes(fx2.list).equals(TORN) && bytes(fx2.map).equals(w2) && fs.existsSync(fx2.marker), 'WRITER, TORN bytes: «not run», nothing written — its refusal (r5060 (c)) says the way out that keeps the spend right, «restore it from a copy», never «move it aside» (moved away, it reads as no conversation emptied)', String(torn.e && torn.e.message).slice(0, 200));
  const fxm = fixture(); const wm = bytes(fxm.map);
  const realU = fs.unlinkSync; fs.unlinkSync = function (p, ...x) { if (path.resolve(String(p)) === path.resolve(fxm.marker)) throw Object.assign(new Error('EIO (placed)'), { code: 'EIO' }); return realU.call(this, p, ...x); };
  let um; try { um = repairIn(RR, fxm); } finally { fs.unlinkSync = realU; }
  ok(!!um.e && um.e.code === MR.CODE && bytes(fxm.map).equals(wm) && fs.existsSync(fxm.marker), 'THE HAND-OFF: a marker that cannot be removed (a placed EIO) refuses the repair BEFORE the map is rewritten — «not run», never a done repair whose re-bake never comes', String(um.e && um.e.message).slice(0, 120));
  // the re-bake's reader
  const fx3 = fixture(); repairIn(RR, fx3);
  const p3 = placeReads(fx3.list); let rb; try { rb = rebake(UH, fx3); } finally { p3.restore(); }
  ok(xOf(fx3).acct === DEAD && !fs.existsSync(fx3.marker) && rb.out.some((l) => /re-bake not run/.test(l)), 'READER, UNREADABLE: nothing re-baked, the marker NOT written (no bake onto the refuted account for good), said', { x: xOf(fx3), out: rb.out });
  ok(rb.out.some((l) => /Restore the file from a copy/.test(l)) && !rb.out.some((l) => /move (the file|it) aside/i.test(l)), 'the held words tell the way out that keeps the spend right (restore it) — never «move it aside» (moved away it reads as nothing emptied)', rb.out);
  { const u = new UH({ dataDir: fx3.dataDir, homeDir: mk('home'), resolveAccount: () => null }); const p7 = placeReads(fx3.list); try { said(() => { u._maybeRebakeAttribution(); u._maybeRebakeAttribution(); u._maybeRebakeAttribution(); }); } finally { p7.restore(); }
    ok(p7.seen.sync === 1, 'HELD, the reader is asked again only on its ladder: three scans read the list ONCE (no read a scan while held)', p7.seen.sync); }
  rebake(UH, fx3);
  ok(xOf(fx3).acct === LIVE && fs.existsSync(fx3.marker), 'THE HEAL: the next start re-bakes once the list reads — conv-X onto the account its session was made under', xOf(fx3));
  const fx4 = fixture(); repairIn(RR, fx4); fs.writeFileSync(fx4.list, TORN); rebake(UH, fx4);
  ok(xOf(fx4).acct === DEAD && !fs.existsSync(fx4.marker) && bytes(fx4.list).equals(TORN), 'READER, TORN bytes: nothing re-baked, no marker, the bytes kept as they are', xOf(fx4));
  // THE TIP (the REDS): the list read after the map's rewrite; the reader's failed read an empty list
  const HOIST = RR_SRC.slice(RR_SRC.indexOf('    // (B-f276, lane lg-providers s1126) THE EMPTIED LIST FIRST'), RR_SRC.indexOf("    _appendArchive(archiveDir, 'readings-foreign-attribution.ndjson', archived);"));
  const RR_TIP_TEXT = anchored(anchored(RR_SRC, HOIST, '', 'the list read first, taken out'), '    // (the list itself is read and written FIRST, above — before the archive and the map: B-f276, lane lg-providers s1126; the marker too)\n',
    "    const emptied = [...sidsBefore].filter((sid) => !sidsKept.has(sid));\n    res.emptied = emptied.length;\n    if (emptied.length) {\n      const f = path.join(historyDir, '.attrib-emptied.json');\n      const prev = _readJson(f);\n      const merged = [...new Set([...(Array.isArray(prev) ? prev : []), ...emptied])].slice(-20000);\n      try { _writeAtomic(f, JSON.stringify(merged)); } catch { }\n    }\n    try { fs.unlinkSync(path.join(historyDir, '.attrib-rebake-v1')); } catch { }\n", 'the tip order');
  const RR_TIP = M.load('src/reading-repair.js', RR_TIP_TEXT, 'emptied-tip-order');
  const fx5 = fixture(); fs.writeFileSync(fx5.list, JSON.stringify(['conv-OLD']));
  const p5 = placeReads(fx5.list); try { repairIn(RR_TIP, fx5); } finally { p5.restore(); }
  repairIn(RR_TIP, fx5);
  ok(!JSON.parse(fs.readFileSync(fx5.list, 'utf8')).includes('conv-X') && fs.existsSync(fx5.marker), 'CONTROL (the tip\'s order, run): the map rewritten before the held read, the re-run never names conv-X and never clears the marker — its spend stays on the refuted account', fs.readFileSync(fx5.list, 'utf8'));
  const UH_TIP = M.load('src/usage-history.js', anchored(UH_SRC, "    if (a.state === 'data') return new Set(a.value);\n    if (a.state === 'missing') return new Set();\n    return null;\n", "    return new Set(a.state === 'data' ? a.value : []);\n", 'the tip reader'), 'emptied-tip-reader').UsageHistory;
  const fx6 = fixture(); repairIn(RR, fx6);
  const p6 = placeReads(fx6.list); try { rebake(UH_TIP, fx6); } finally { p6.restore(); }
  ok(xOf(fx6).acct === DEAD && fs.existsSync(fx6.marker), 'CONTROL (the tip\'s reader, run): an unreadable list is an empty one — conv-X baked on the refuted account and the marker written: for good', xOf(fx6));
  // (r5060 (a)) A PLAIN STOP between two steps of the repair (a placed throw: the hub dying there), then the next start's run and its
  // re-bake: every conversation named, nothing counted twice. Its RED: the release's order, stopped after the map's rewrite
  const ARCH = "    _appendArchive(archiveDir, 'readings-foreign-attribution.ndjson', archived);\n", LISTW = '      _writeAtomic(f, JSON.stringify(merged));\n';
  const stopAt = (src, anchor, tag) => M.load('src/reading-repair.js', anchored(src, anchor, anchor + "    throw new Error('A PLACED STOP');\n", tag), tag);
  const evOf = (fx) => fs.readFileSync(fx.events, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((e) => e.sid === 'conv-X');
  for (const [anchor, where] of [[LISTW, 'the list\'s write'], [ARCH, 'the archive\'s append']]) {
    const fx = fixture(); fs.writeFileSync(fx.list, JSON.stringify(['conv-OLD']));
    const stopped = repairIn(stopAt(RR_SRC, anchor, 'stop-after-' + (anchor === ARCH ? 'archive' : 'list')), fx), again = repairIn(RR, fx); rebake(UH, fx);
    const list = JSON.parse(fs.readFileSync(fx.list, 'utf8'));
    ok(!!stopped.e && /A PLACED STOP/.test(stopped.e.message) && !again.e && list.filter((s) => s === 'conv-X').length === 1 && list.includes('conv-OLD') && evOf(fx).length === 1 && evOf(fx)[0].acct === LIVE && fs.existsSync(fx.marker),
      `A PLAIN STOP after ${where} (r5060 (a)), then the next start and its re-bake: conv-X named ONCE, the earlier list kept, its one event on the account its session was made under — nothing counted twice`, { list, ev: evOf(fx) });
  }
  { const fx = fixture(); repairIn(stopAt(RR_SRC, ARCH, 'stop-after-archive-early'), fx); rebake(UH, fx); const early = evOf(fx).map((e) => e.acct); repairIn(RR, fx); rebake(UH, fx);
    ok(evOf(fx).length === 1 && evOf(fx)[0].acct === LIVE && fs.existsSync(fx.marker), 'THE RE-BAKE BEFORE THE NEXT RUN (stopped after the archive: the marker gone, the map not yet emptied): the next run clears the marker again, the re-bake after it puts conv-X right — one event', { early, ev: evOf(fx) }); }
  { const fx = fixture(); fs.writeFileSync(fx.list, JSON.stringify(['conv-OLD']));
    repairIn(stopAt(RR_TIP_TEXT, "    _writeAtomic(fp, out.join('\\n') + (out.length ? '\\n' : ''));\n", 'release-stop-after-map'), fx); repairIn(RR_TIP, fx); rebake(UH, fx);
    ok(!JSON.parse(fs.readFileSync(fx.list, 'utf8')).includes('conv-X') && evOf(fx)[0].acct === DEAD, 'CONTROL (the release\'s order, a plain stop after the map\'s rewrite, run): the next run never names conv-X — its spend stays on the refuted account for good', { list: fs.readFileSync(fx.list, 'utf8'), ev: evOf(fx) }); }
}

console.log('§3b the attribution record (B-574d, 主开发 r15071 / r15081): its line queued, the entry in the kept map at once — which account a request bills');
{
  const DAQ = require(path.join(REPO, 'src/device-audit.js')), T = Date.parse('2026-12-01T00:00:00Z');
  const CALLS = ['readFileSync', 'writeFileSync', 'appendFileSync', 'openSync', 'statSync', 'existsSync', 'mkdirSync', 'renameSync'];
  /** the synchronous file calls `fn` makes under `dir` */
  const callsUnder = (dir, fn) => { const was = {}; let n = 0; for (const k of CALLS) { was[k] = fs[k]; fs[k] = function (p, ...a) { if (typeof p === 'string' && path.resolve(p).startsWith(dir + path.sep)) n++; return was[k].call(this, p, ...a); }; } try { fn(); } finally { for (const k of CALLS) fs[k] = was[k]; } return n; };
  const lineOf = (acct, t) => JSON.stringify({ sid: 'conv-A', acct, pool: 'pool-1', ts: T + t }) + '\n';
  const world = (Cls, tag, log = null) => {
    const dataDir = path.join(mk('attrib-' + tag), 'data'), dir = path.join(dataDir, 'usage-history'); fs.mkdirSync(dir, { recursive: true });
    if (log) fs.writeFileSync(path.join(dir, 'attribution.ndjson'), log);
    const reader = () => new Cls({ dataDir, homeDir: mk('home'), resolveAccount: () => null }), u = reader();
    return { dataDir, u, reader, f: u.attribFile, put: (acct, t) => u.recordAttribution({ sid: 'conv-A', acct, pool: 'pool-1', ts: T + t }) };
  };
  const who = (u, t) => u.attribAt('conv-A', T + t).acct;
  const copy = (from, to, tag) => M.load('src/usage-history.js', anchored(UH_SRC, from, to, tag), tag).UsageHistory;

  // three moves, the last one recorded late (its time between the two before it), asked at once — with the storage not written yet
  const moves = (Cls, tag) => placedWriter(async (P) => {
    const w = world(Cls, tag), r = { first: who(w.u, 0) };   // the first ask reads the log: there is none
    r.calls = callsUnder(w.dataDir, () => { w.put('m-a', 0); w.put('m-b', 100); w.put('m-c', 50); r.now = [10, 60, 150].map((t) => who(w.u, t)).join(); });
    r.other = who(w.reader(), 150);                          // a second reader of the file, the lines still queued
    const out = P.write(w.f); r.once = (w.reader()._attribMap()['conv-A'] || []).length; if (out) out.answer(true);   // on disk, its answer not back
    w.put('m-d', 200); const n = P.asks; P.step(w.f, { land: false, answer: false }); r.kept = who(w.u, 250);
    if (Cls === UH) { await until(() => P.asks > n, 'the refused line asked again'); P.step(w.f); }
    r.file = fs.readFileSync(w.f, 'utf8');
    return r;
  });
  const now = await moves(UH, 'now');
  ok(now.first === null && now.calls === 0 && now.now === 'm-a,m-c,m-b', `three moves recorded and asked: no synchronous file call (${now.calls}), each request on the member of its own time — the move recorded late in its place (${now.now})`, now);
  ok(now.other === 'm-b' && now.once === 3 && now.kept === 'm-d' && now.file === lineOf('m-a', 0) + lineOf('m-b', 100) + lineOf('m-c', 50) + lineOf('m-d', 200), 'a second reader sees the queued lines, each once when they stand on disk too; a line the storage refused is written again — the log in the order recorded, no line twice', now);
  const rel = await moves(copy("    this._attribQueue().append(JSON.stringify(e) + '\\n', { keep: true, act: true });\n", "    try { fs.appendFileSync(this.attribFile, JSON.stringify(e) + '\\n'); } catch {}\n    this._attrib = null;\n", 'attrib-release'), 'release');
  ok(rel.calls >= 4, `CONTROL (the release's writer, run): the same three moves and asks make ${rel.calls} synchronous calls on the data folder`, rel);
  const late = await moves(copy('    if (list.length > 1 && list[list.length - 2].ts > e.ts) list.sort((a, b) => a.ts - b.ts);\n', '', 'attrib-unsorted'), 'unsorted');
  ok(late.now !== now.now, `CONTROL (kept in the order recorded, not by time): requests billed to the wrong member (${late.now})`, late);
  const lost = await moves(copy('filter((l) => l && !queued.has(l)), ...queued]', 'filter((l) => l && !queued.has(l))]', 'attrib-no-queue'), 'no-queue');
  ok(lost.other === null, 'CONTROL (a read that leaves the queued lines out): the second reader knows no member', lost);

  // A READ THAT FAILED is no empty log for long: asked again 5 s later, never at each ask
  const unread = (Cls, tag) => {
    const w = world(Cls, tag, lineOf('m-a', 0)), pr = placeReads(w.f); let r; try { r = { refused: [who(w.u, 10), who(w.u, 10)] }; } finally { pr.restore(); }
    const now0 = Date.now; r.reads = pr.seen.sync; r.within = who(w.u, 10); Date.now = () => now0() + 6000; try { r.later = who(w.u, 10); } finally { Date.now = now0; }
    return r;
  };
  const un = unread(UH, 'unread'), unRed = unread(copy("e.code !== 'ENOENT') unread = Date.now(); }", "e.code !== 'ENOENT') void 0; }", 'attrib-unread-kept'), 'unread-red');
  ok(un.reads === 1 && un.refused.join() === [null, null].join() && un.within === null && un.later === 'm-a', 'UNREADABLE (a placed EIO): read once, not at each ask, and again after 5 s — the member is known again', un);
  ok(unRed.later === null, 'CONTROL (the release: the empty map kept until the next move): the readable log is never read again', unRed);

  // REPLACED BY A REPAIR: the kept map reads it again
  const replaced = (Cls, tag) => { const w = world(Cls, tag, lineOf('m-a', 0)), before = who(w.u, 10); fs.writeFileSync(w.f, lineOf('m-b', 0)); DAQ.rewrote(w.f); return [before, who(w.u, 10)].join(); };
  const rw = replaced(UH, 'replaced'), rwRed = replaced(copy('this._attribAt === q.rewrites() && ', '', 'attrib-rewrite-unseen'), 'replaced-red');
  ok(rw === 'm-a,m-b' && rwRed === 'm-a,m-a', `a log its repair replaced is read again (${rw}); CONTROL (the rewrite not counted): the old member for the hub's life (${rwRed})`);

  // THE REPAIR SETTLES THE QUEUE FIRST: a move on its way is judged with the rest; one the storage refuses = not run, nothing written
  const settle = (Mod, refuse) => placedWriter(async (P) => {
    const fx = fixture(), u = new UH({ dataDir: fx.dataDir, homeDir: mk('home'), resolveAccount: () => null }), was = fs.readFileSync(fx.map, 'utf8'), step = P.step;
    u.recordAttribution({ sid: 'conv-X', acct: LIVE, pool: 'pool-1', ts: AFTER + 1000 });
    const r = {};
    if (refuse) { P.step = (f, o) => step(f, { ...o, land: false, answer: false }); const no = repairIn(Mod, fx); r.code = no.e && no.e.code; r.untouched = fs.readFileSync(fx.map, 'utf8') === was && !fs.existsSync(fx.list) && fs.existsSync(fx.marker); P.step = step; }
    const run = repairIn(Mod, fx);
    return { ...r, ran: !run.e, emptied: fs.existsSync(fx.list) ? JSON.parse(fs.readFileSync(fx.list, 'utf8')).join() : 'none', accts: fs.readFileSync(fx.map, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).acct).join(), bills: u.attribAt('conv-X', AFTER + 2000).acct };
  });
  const st = await settle(RR, false), ow = await settle(RR, true);
  ok(st.ran && st.emptied === 'none' && st.accts === LIVE && st.bills === LIVE, 'a move still queued when the repair starts is on disk before it reads: the conversation keeps it, and is not named emptied', st);
  ok(ow.code === MR.CODE && ow.untouched && ow.ran && ow.accts === LIVE && ow.emptied === 'none', 'the storage refuses that line: «not run», the log, the list and the marker untouched — the next run, the line landed, runs whole', ow);
  const RRblind = M.load('src/reading-repair.js', anchored(RR_SRC, "function _queuedFirst(...where) { for (const w of where) if (!DAQ.settleNow(w)) throw MR.unread(w, { code: 'EQUEUED' }); }", 'function _queuedFirst() { }', 'a repair that does not settle first'), 'repair-no-settle');
  const bl = await settle(RRblind, false);
  ok(bl.emptied === 'conv-X', 'CONTROL (a repair that does not settle first): the conversation is named emptied while its own move is on its way', bl);
}

console.log('§4 production reads through these doors');
{
  const sr = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  ok(sr('server.js').includes('noteModelSeen: (...a) => noteModelSeen(...a),') && sr('src/server/migrations.js').includes("const rep = repairReadings({ dataDir, members, transitions, id: '2026-09-reattribute-readings-by-slot', journalText });") && sr('src/usage-history.js').includes('    try { this._maybeRebakeAttribution(); } catch (e) {'),
    'PRODUCTION: the hub hands its sessions noteModelSeen, the migration runs the repair, the history runs its re-bake — the roads these legs drive');
}

report();
