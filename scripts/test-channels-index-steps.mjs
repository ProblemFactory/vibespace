// THE CHANNELS INDEX READ IN STEPS AFTER THE PORT OPENS (row B-f37d L1 — 主开发 r12337 / r12339, lane hub-loop-stalls). The real channels
// store and engine over scratch folders (no server): the index family starts READING, readIndex() reads it a piece a loop turn and LANDS it.
//   ① the creation reads NOTHING of index.json (no open of it before readIndex)
//   ② the read's STRUCTURE: one 1 MiB piece a step, a loop turn between two steps, the landing in turns (its figures SAID — the clock's bound
//     is a witness of its own, run alone: test-channels-index-clock)
//   ③ NOT READ IS NEVER EMPTY (the store): while READING every reader of the index refuses by name — none answers false / null / {} / [] / 0
//   ④ THE LANDING EQUALS A ONE-CALL READ of the same files: the snapshot, the count, the journal's seq, the stamps' heal, an account's keys;
//     an update after it reaches the landed index (touchView made over it)
//   ⑤ THE ENGINE's DOORS while it reads: every 'refused' / 'paused' row refuses by name, the digest says the reading and lists no row, the two
//     'waits' doors wait for the landing and then run; a read that FAILS answers them with the held words at once, and files its For-you item
//   ⑥ THE MIGRATIONS (r12339 (3)): every registry entry that reaches the channels engine carries after: 'channels-index'; each marked entry's
//     state and its readers — every reader a door that is paused while the index reads
//   ⑦ THE GRANTS STORE IN THE WINDOW (r12339 (2)): a store whose boot step is owed refuses every read by name and every write `store_owed`
// Each leg has its red: a patched copy that answers the empty map, reads the file in one step, makes touchView before the landing, refuses a
// 'waits' door, drops an «after» mark, or reads the owed grants store as empty.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const CS = require(path.join(REPO, 'src/channel-store.js'));
const CE = require(path.join(REPO, 'src/server/channels-engine.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const GS = require(path.join(REPO, 'src/server/grants-store.js'));
const GM = require(path.join(REPO, 'src/grant-model.js'));
const M = mutantCopies('channels-index-steps', REPO);
const { ok, report } = checker();
const quiet = { log() {}, info() {}, warn() {}, error() {} };
const said = [];
const sayLog = { log() {}, info() {}, warn: (...a) => said.push(a.join(' ')), error() {} };
const ROOT = scratch('channels-index-steps');
const MIB = 1024 * 1024;
const built = (fn, what) => { try { return fn(); } catch (e) { console.log(`  · the red copy ${what} is not built — ${String((e && e.message) || e).split('\n')[0].slice(0, 160)}`); return null; } };
const SRC = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const red = (rel, from, to, what, tag) => built(() => M.load(rel, anchored(SRC(rel), from, to, what), tag), what);

/** a stand-in index: `rows` conversations of about `rowBytes` each (some carrying old poll times in their lane — the heal's), and a journal
 *  of `acts` lines past it (one changes a row, one adds a top table) */
function standIn(dir, { rows, rowBytes = 1500, acts = 40 }) {
  fs.mkdirSync(path.join(dir, 'msgs'), { recursive: true });
  const conversations = {};
  const pad = 'x'.repeat(Math.max(0, rowBytes - 220));
  for (let i = 0; i < rows; i++) {
    const key = `acct/c${i}`;
    conversations[key] = { key, adapterId: 'acct', convId: `c${i}`, kind: i % 3 ? 'group' : 'dm', title: `t${i} ${pad}`, lastAt: 1_700_000_000_000 + i, ...(i % 97 === 0 ? { lane: { lastPollAt: 1_700_000_000_000 + i } } : {}) };
  }
  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ v: 1, conversations, updatedAt: 1_700_000_000_000, actsSeq: 10 }, null, 1));
  const lines = [];
  for (let s = 11; s < 11 + acts; s++) lines.push(JSON.stringify({ seq: s, rows: { [`acct/c${s}`]: { key: `acct/c${s}`, adapterId: 'acct', convId: `c${s}`, kind: 'dm', title: `j${s}`, lastAt: 1_800_000_000_000 + s } }, ...(s === 11 + acts - 1 ? { top: { readMarks: { a: 1 } } } : {}) }));
  fs.writeFileSync(path.join(dir, 'index-acts.ndjson'), lines.join('\n') + '\n');
}
const copyDir = (from, to) => { fs.mkdirSync(to, { recursive: true }); fs.cpSync(from, to, { recursive: true }); };
const codeOf = (fn) => { try { const v = fn(); return { v }; } catch (e) { return { code: e && e.code, reading: e && e.reading, msg: String((e && e.message) || e) }; } };
const codeOfAsync = async (p) => { try { return { v: await p }; } catch (e) { return { code: e && e.code, reading: e && e.reading, msg: String((e && e.message) || e) }; } };
const READERS = (st) => ({ entry: () => st.index.entry('acct', 'c1', { create: false }), has: () => st.index.has('acct/c1'), peek: () => st.index.peek('acct/c1'), live: () => st.index.live(), rows: () => st.index.rows(), table: () => st.index.table('readMarks'), snapshot: () => st.index.snapshot(), count: () => st.index.count(), keysOf: () => st.index.keysOf('acct'), rowsOf: () => st.index.rowsOf('acct'), keysKept: () => st.index.keysKept('acct') });

try {
  // ═══ ① + ② the creation reads nothing; the read's structure ═══
  console.log('① + ② the creation reads nothing of index.json; the read — a 1 MiB piece a step, a loop turn between two, the landing in turns');
  const A = path.join(ROOT, 'a');
  standIn(A, { rows: 16000 });
  const bytes = fs.statSync(path.join(A, 'index.json')).size;
  const opened = [];
  const o1 = fs.openSync, o2 = fs.promises.open, o3 = fs.readFileSync;
  fs.openSync = (p, ...a) => { opened.push(String(p)); return o1(p, ...a); };
  fs.promises.open = (p, ...a) => { opened.push(String(p)); return o2.call(fs.promises, p, ...a); };
  fs.readFileSync = (p, ...a) => { opened.push(String(p)); return o3(p, ...a); };
  const wA = SW.create({ log: quiet });
  let stA;
  try { stA = CS.createChannelStore({ dir: A, log: sayLog, writer: wA, indexSteps: true }); } finally { fs.openSync = o1; fs.promises.open = o2; fs.readFileSync = o3; }
  ok(!opened.some((p) => /index\.json$|index-acts\.ndjson$/.test(p)) && !!stA.index.reading(), `a store made with indexSteps opens neither index.json nor its journal at its creation (opened: ${opened.filter((p) => /channels|index/.test(p)).map((p) => path.basename(p)).join(', ') || 'none'}) and is READING`, opened);

  // ③ while READING, before the read starts
  const before = Object.entries(READERS(stA)).map(([n, f]) => [n, codeOf(f)]);
  ok(before.every(([, r]) => r.code === 'store-blocked' && r.reading && /being read after the start/.test(r.msg)), `③ every reader of the index refuses BY NAME while it reads (store-blocked, the reading's words and facts): ${before.map(([n, r]) => `${n}=${r.code || JSON.stringify(r.v).slice(0, 12)}`).join(' ')}`, before);
  const srch = await codeOfAsync(stA.search('acct', 'x'));
  ok(srch.code === 'store-blocked', `③ the store's search (it reads the index's rows) is refused by name while it reads: ${srch.code}`, srch);

  let turns = 0, ticking = true, midHas = null, midSeen = false;
  const tick = () => { if (!ticking) return; turns++; if (!midSeen && stA.index.reading() && stA.index.reading().done > 0) { midSeen = true; midHas = codeOf(() => stA.index.has('acct/c1')); } setImmediate(tick); };
  setImmediate(tick);
  const fA = await stA.index.read();
  ticking = false;
  const wantSteps = Math.ceil(bytes / MIB);
  console.log(`  · the read: ${(bytes / MIB).toFixed(1)} MiB in ${fA.steps} steps over ${fA.readMs} ms (the longest step ${fA.maxStepMs} ms); landed in ${fA.landTurns} turns over ${fA.landMs} ms (the longest ${fA.landMaxTurnMs} ms); ${turns} loop turns counted meanwhile`);
  ok(fA.outcome === 'landed' && fA.steps === wantSteps && fA.bytes === bytes, `② one piece of 1 MiB a step: ${fA.steps} steps for ${bytes} bytes (${wantSteps} wanted), landed`, fA);
  ok(turns >= fA.steps + fA.landTurns, `② a loop turn between every two steps and every two landing turns: ${turns} turns ran beside ${fA.steps} steps + ${fA.landTurns} landing turns`, { turns, fA });
  ok(fA.landTurns >= 3, `② the landing is turns, not one: ${fA.landTurns} (the journal's slices, the count, the heal's slices, the last turn)`, fA);
  ok(midSeen && midHas && midHas.code === 'store-blocked', `③ a reader asked IN THE MIDDLE of the read is refused by name too (${midHas && midHas.code})`, midHas);
  ok(said.some((l) => /the index landed: \d+ conversations from [\d.]+ MB in \d+ steps/.test(l)), 'the journal says the landing (rows, MB, steps, ms — ids and counts only)', said.filter((l) => /index/.test(l)));

  // ═══ ④ the landing equals a one-call read of the same files ═══
  console.log('④ the landing equals a one-call read of the same files');
  const B = path.join(ROOT, 'b');
  standIn(B, { rows: 16000 });
  const wB = SW.create({ log: quiet });
  const stB = CS.createChannelStore({ dir: B, log: quiet, writer: wB });
  const snapA = stA.index.snapshot(), snapB = stB.index.snapshot();
  ok(JSON.stringify(snapA) === JSON.stringify(snapB), `④ the same snapshot (${Object.keys(snapA.conversations).length} rows, the journal's rows and its top table in both)`);
  ok(stA.index.count() === stB.index.count() && stA.index.journalStats().actSeq === stB.index.journalStats().actSeq, `④ the same count (${stA.index.count()}) and the same journal seq (${stA.index.journalStats().actSeq})`);
  const hA = stA.stamps.stats(), hB = stB.stamps.stats();
  ok(hA.healed === hB.healed && hA.healed > 0 && hA.keys === hB.keys, `④ the same heal of the rows' old poll times (${hA.healed} healed, ${hA.keys} keys)`, { hA, hB });
  await stA.index.update((x) => { x.stepsLeg = { at: 1 }; });
  ok(stA.index.table('stepsLeg') && stA.index.snapshot().stepsLeg && stA.index.snapshot().stepsLeg.at === 1, '④ an update after the landing reaches the LANDED index (its view made over it)');
  try { stA.close(); } catch { } try { stB.close(); } catch { } try { wA.stop(); } catch { } try { wB.stop(); } catch { }

  // the reds of ②, ③ and ④
  const rOne = red('src/channel-store.js', 'const INDEX_STEP_BYTES = 1024 * 1024;', 'const INDEX_STEP_BYTES = 1024 * 1024 * 1024;', 'the whole file in one step', 'one-step');
  const rHas = red('src/channel-store.js', "has: notReadingOr('a conversation\\'s row', has),", 'has,', 'has() answering the empty map while it reads', 'has-empty');
  const rView = red('src/channel-store.js', '          touchView = viewOf(ix);\n', '', 'touchView left over the empty stand-in', 'view-early');
  for (const [mod, what, leg] of [[rOne, 'one step', 'steps'], [rHas, 'has() empty', 'has'], [rView, 'touchView early', 'view']]) {
    if (!mod) { ok(false, `RED (${what}): the copy is built`); continue; }
    const D = path.join(ROOT, `red-${leg}`); standIn(D, { rows: leg === 'steps' ? 4000 : 300 });
    const w = SW.create({ log: quiet }); const st = mod.createChannelStore({ dir: D, log: quiet, writer: w, indexSteps: true });
    if (leg === 'has') { const r = codeOf(() => st.index.has('acct/c1')); ok(r.code !== 'store-blocked', `RED (a copy whose has() answers the empty map): it answers ${JSON.stringify(r.v)} while the index reads`, r); }
    const f = await st.index.read();
    if (leg === 'steps') ok(f.steps === 1 && f.bytes > MIB, `RED (a copy that reads the whole file in one step): ${f.steps} step for ${f.bytes} bytes`, f);
    if (leg === 'view') { await st.index.update((x) => { x.stepsLeg = { at: 2 }; }); ok(!st.index.snapshot().stepsLeg, 'RED (a copy whose view stays over the empty stand-in): the update is lost', st.index.snapshot().stepsLeg); }
    try { st.close(); } catch { } try { w.stop(); } catch { }
  }

  // ═══ ⑤ the engine's doors while it reads ═══
  console.log('⑤ the engine\'s doors while the index reads: refused / paused by name, the digest says it, the two «waits» doors wait');
  const ENG_SRC = SRC('src/server/channels-engine.js');
  const rowsOf = (src) => { const out = {}; for (const m of src.matchAll(/^\s{4}([A-Za-z]+): \['(refused|paused|allow|waits)', '(sync|async|const)'/gm)) out[m[1]] = { cls: m[2], kind: m[3] }; return out; };
  const HELD = rowsOf(ENG_SRC);
  const filed = [];
  const engOf = (dataDir, mod = CE) => mod.create({ dataDir, env: {}, broadcast() {}, userTodos: { add: (key, it) => { filed.push({ key, ...it }); return { id: 't' + filed.length }; }, get: () => null, setStatus() {}, openItems: () => [], redrawItem() {} }, deliver: null, serverSetting: () => undefined, log: quiet, indexSteps: true });
  const E = path.join(ROOT, 'e'); standIn(path.join(E, 'channels'), { rows: 50 });
  const eng = engOf(E);
  const st0 = eng.pausedState();
  ok(!!st0 && /the channels are starting: the list of conversations \(index\.json\) is being read/.test(st0.error), `⑤ the pause while it reads says a START, not a hold: «${st0 && st0.error}»`, st0);
  const dg = eng.digest();
  ok(dg && dg.paused && dg.paused.reading && Array.isArray(dg.paused.files) && dg.paused.files[0] === 'index.json' && !(dg.conversations && dg.conversations.length), '⑤ the digest (an allowed door) carries paused.reading and lists no row — never an empty list as the truth', dg && dg.paused);
  ok(eng.conversationName('acct', 'c1') === null, '⑤ a card\'s name is null while it reads (its row: «null while held»)');
  const results = [];
  for (const [name, row] of Object.entries(HELD)) {
    if (row.cls !== 'refused' && row.cls !== 'paused') continue;
    if (typeof eng[name] !== 'function') continue;
    let r;
    try { const v = eng[name](); r = v && typeof v.then === 'function' ? await codeOfAsync(v) : { v }; } catch (e) { r = { code: e && e.code, msg: String((e && e.message) || e) }; }
    const named = r.code === 'store-blocked' || (r.v && r.v.code === 'store-blocked');
    results.push([name, row.cls, named]);
  }
  const bad = results.filter(([, , n]) => !n);
  ok(results.length > 50 && !bad.length, `⑤ every 'refused' / 'paused' door refuses by name while the index reads: ${results.length} doors, ${bad.length} not (${bad.map(([n]) => n).join(', ')})`, bad);
  const waits = Object.entries(HELD).filter(([, r]) => r.cls === 'waits').map(([n]) => n);
  ok(waits.length === 2 && waits.includes('oauthLanding') && waits.includes('finishAuth'), `⑤ the two doors that WAIT: ${waits.join(', ')}`);
  let settled = 0;
  const pend = waits.map((n) => Promise.resolve().then(() => eng[n]()).then((v) => ({ v }), (e) => ({ code: e && e.code })).finally(() => { settled++; }));
  await new Promise((r) => setTimeout(r, 30));
  ok(settled === 0, `⑤ while the index reads they wait (${settled} of ${waits.length} answered)`);
  await eng.store.index.read();
  const after = await Promise.race([Promise.all(pend), new Promise((r) => setTimeout(() => r(waits.map(() => ({ code: 'no answer in 10 s' }))), 10000))]);
  ok(after.every((x) => x.code !== 'store-blocked'), `⑤ after the landing they RUN as at any time (no refusal by name: ${after.map((x) => x.code || 'ran').join(', ')})`, after);
  ok(!eng.pausedState() && !!eng.store.index.has, '⑤ after the landing the engine is no longer paused');
  try { eng.stop(); } catch { } try { eng.store.close(); } catch { }
  // a read that FAILS: held words at once, its For-you item filed
  const F = path.join(ROOT, 'f'); fs.mkdirSync(path.join(F, 'channels', 'msgs'), { recursive: true }); fs.writeFileSync(path.join(F, 'channels', 'index.json'), '{ "v": 1, "conversations": { "a": ');
  const filedBefore = filed.length;
  const engF = engOf(F);
  const pW = Promise.resolve().then(() => engF.oauthLanding()).then((v) => ({ v }), (e) => ({ code: e && e.code, msg: String((e && e.message) || e) }));
  const fF = await engF.store.index.read();
  const wF = await pW;
  ok(fF.outcome === 'held' && wF.code === 'store-blocked' && !/being read/.test(wF.msg), `⑤ a read that FAILS: held (${fF.outcome}); the waiting door is answered with the HELD words at once («${(wF.msg || '').slice(0, 90)}»)`, wF);
  let wF2 = null; Promise.resolve().then(() => engF.finishAuth()).then((v) => { wF2 = { v }; }, (e) => { wF2 = { code: e && e.code }; });
  await new Promise((r) => setImmediate(r));
  ok(!!wF2 && wF2.code === 'store-blocked', '⑤ once held, a «waits» door refuses at once — answered within one loop turn (no wait)', wF2);
  ok(filed.length > filedBefore && filed.slice(filedBefore).some((x) => /index\.json/.test(x.text || '') || /index\.json/.test(x.detail || '')), '⑤ the failed read files its For-you item (the held notice), as a start\'s hold does');
  try { engF.stop(); } catch { } try { engF.store.close(); } catch { }
  // the «waits» row itself (the ONE wrapper, src/channel-store.js pauseDoorsOf): the real one waits and runs; its red refuses at once
  const doorOpts = (landed) => ({ held: () => !landed.v, error: () => Object.assign(new Error('the channels are starting'), { code: 'store-blocked' }), answer: () => ({ code: 'store-blocked' }), reading: () => true, wait: () => new Promise((r) => setTimeout(() => { landed.v = true; r(); }, 20)) });
  const L1 = { v: false }, real = CS.pauseDoorsOf({ door: async () => 'ran' }, { door: ['waits', 'async', 'suite'] }, doorOpts(L1));
  const r1 = await codeOfAsync(real.door());
  ok(r1.v === 'ran', `⑤ the «waits» wrapper waits for the landing, then runs the door (${r1.v || r1.code})`, r1);
  const rWait = red('src/channel-store.js', "    else if (cls === 'waits') api[name] = async (...a) => { if (!held()) return v(...a); if (!reading()) throw error(); await wait(); if (held()) throw error(); return v(...a); };", "    else if (cls === 'waits') api[name] = async (...a) => { if (!held()) return v(...a); throw error(); };", 'a «waits» door refused at once', 'waits-refused');
  if (rWait) { const L2 = { v: false }, rd = rWait.pauseDoorsOf({ door: async () => 'ran' }, { door: ['waits', 'async', 'suite'] }, doorOpts(L2)); const r2 = await codeOfAsync(rd.door()); ok(r2.code === 'store-blocked', 'RED (a copy whose «waits» door is refused at once): the sign-in\'s landing is refused while the index reads', r2); }

  // ═══ ⑥ the migrations marked «after» ═══
  console.log('⑥ every registry entry that reaches the channels engine runs at the landing — and what reads its state stands behind a paused door');
  const MIG_SRC = SRC('src/server/migrations.js');
  const entries = [...MIG_SRC.matchAll(/^\s{6}id: '([^']+)',\n((?:\s{6}after: '[^']+',[^\n]*\n)?)/gm)].map((m) => ({ id: m[1], after: /after: 'channels-index'/.test(m[2] || ''), at: m.index }));
  const bodyOf = (i) => MIG_SRC.slice(entries[i].at, i + 1 < entries.length ? entries[i + 1].at : MIG_SRC.indexOf('function grantsStoreOf'));
  const reaching = entries.map((e, i) => ({ ...e, reaches: /typeof channels === 'function' \? channels\(\) : channels|grantsUnify\(/.test(bodyOf(i)) })).filter((e) => e.reaches);
  const unmarked = reaching.filter((e) => !e.after);
  ok(reaching.length === 7 && !unmarked.length, `⑥ the ${reaching.length} entries that reach the channels engine each carry after: 'channels-index' (unmarked: ${unmarked.map((e) => e.id).join(', ') || 'none'})`, reaching);
  // each marked entry: the engine door it calls, the state it changes, and that state's readers — each a door paused while the index reads
  const ACCOUNT_READERS = ['connect', 'reauthorize', 'finishAuth', 'oauthLanding', 'setEnabled', 'setOptions'];
  const INDEX_READERS = Object.keys(HELD).filter((n) => HELD[n].cls !== 'allow');
  const TABLE = {
    '2026-09-channel-credential-key': { calls: ['stampCredentialKeys'], changes: 'adapters.json: each account\'s credentialKey', readers: ACCOUNT_READERS },
    '2026-09-channel-custom-client-inline': { calls: ['inlineLegacyClients'], changes: 'adapters.json: an account\'s own OAuth client, inlined', readers: ACCOUNT_READERS },
    '2026-09-channels-aggregated-im': { calls: ['migrateAggregated'], changes: 'index.json rows (the aggregated IM)', readers: INDEX_READERS },
    '2026-09-channels-access-watchers': { calls: ['migrateGrants'], changes: 'index.json rows\' watchers → grants', readers: INDEX_READERS },
    '2026-09-channel-threads-derive': { calls: ['migrateThreads'], changes: 'index.json rows\' threads, adapters\' stamp', readers: INDEX_READERS },
    '2026-10-grants-unify': { calls: [], changes: 'data/grants.json (the grants store, owed until the landing: ⑦)', readers: [] },
    '2026-10-closed-access-pointers-hidden': { calls: ['openAccessPointers', 'resurfacePointers'], changes: 'index.json rows\' access pointers, For-you items', readers: INDEX_READERS },
  };
  for (const e of reaching) {
    const row = TABLE[e.id];
    if (!row) { ok(false, `⑥ ${e.id}: no row in this census`); continue; }
    const callsPaused = row.calls.every((c) => HELD[c] && HELD[c].cls !== 'allow');
    const readersPaused = row.readers.every((r) => HELD[r] && HELD[r].cls !== 'allow');
    ok(callsPaused && readersPaused, `⑥ ${e.id} — changes ${row.changes}; its door${row.calls.length === 1 ? '' : 's'} ${row.calls.join(', ') || '(the grants store)'} and its ${row.readers.length} readers are each paused while the index reads`, { e, row });
  }
  const rMark = MIG_SRC.replace(/(      id: '2026-09-channel-threads-derive',\n)      after: 'channels-index',[^\n]*\n/, '$1');   // the whole «after» line (its comment with it)
  if (rMark === MIG_SRC) ok(false, 'RED (a registry with one «after» mark dropped): the planted copy is made');
  if (rMark) {
    const ents = [...rMark.matchAll(/^\s{6}id: '([^']+)',\n((?:\s{6}after: '[^']+',[^\n]*\n)?)/gm)].map((m) => ({ id: m[1], after: /after: 'channels-index'/.test(m[2] || '') }));
    ok(ents.some((x) => x.id === '2026-09-channel-threads-derive' && !x.after), 'RED (a registry with one «after» mark dropped): the census finds the entry unmarked');
  }

  // ═══ ⑦ the grants store in the window ═══
  console.log('⑦ the grants store whose boot step is owed refuses by name — it never admits, never refuses from a store not made');
  const G = path.join(ROOT, 'g'); fs.mkdirSync(G, { recursive: true });
  const gs = GS.create({ dataDir: G });
  gs.owe('data/grants.json waits for its boot step: its lists are carried again from the channels once their index is read');
  const rowsG = gs.rowsFor('channel', 'acct/c1');
  const v = GM.admits(rowsG, { conversationKey: 'k1' });
  ok(rowsG.length === 1 && v.ok === false && v.code === 'unknown_shape' && /waits for its boot step/.test(v.why || ''), `⑦ a verdict while owed is a refusal BY NAME with the store's own words (${v.code}: «${(v.why || '').slice(0, 60)}»)`, v);
  const wr = gs.set('channel', 'acct/c1', { to: [], except: [] }, 'suite');
  ok(wr && wr.ok === false && wr.code === 'store_owed', `⑦ a write while owed is refused store_owed (${wr && wr.code})`, wr);
  ok(gs.rowsForPrincipal({}).length === 1 && gs.rowsForPrincipal({})[0].owed, '⑦ «what may X reach» while owed is one refusal by name, never an empty list');
  gs.settle();
  ok(gs.rowsFor('channel', 'acct/c1').length === 0 && !gs.owedNow(), '⑦ settled: the store reads as itself again');
  const rG = red('src/server/grants-store.js', '    if (owed) return [OWED_ROW(door, String(resource))];\n', '', 'the owed store read as empty', 'grants-owed');
  if (rG) { fs.mkdirSync(path.join(ROOT, 'g2'), { recursive: true }); const g2 = rG.create({ dataDir: path.join(ROOT, 'g2') }); g2.owe('owed'); const v2 = GM.admits(g2.rowsFor('channel', 'acct/c1'), { conversationKey: 'k1' }); ok(v2.code === 'not_granted', `RED (a copy that reads the owed store as empty): it refuses «${v2.code}» from a store not made`, v2); }

  // ═══ ⑧ r12348 M1 (a): THE CENSUS OF THE READERS' CALL SITES — by file, enclosing function, count and kind; closed, pinned ═══
  console.log('⑧ r12348 M1: every call site of a reader that refuses while the index reads — by file and kind, pinned (scripts/fixtures/channels-index-reader-sites.json)');
  const PIN = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/channels-index-reader-sites.json'), 'utf8'));
  const SITE_RX = /\.index\.(has|peek|live|rows|table|snapshot|count|keysOf|rowsOf|keysKept|entry)\(|store\.(search|searchSlice)\(/g;
  const DEF_RX = /^(\s*)(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(|^(\s*)(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>|^(\s*)([A-Za-z_$][\w$]*)\s*:\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>|^(\s*)(?:async\s+)?([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/;
  const NOT_FN = new Set(['if', 'for', 'while', 'switch', 'catch', 'return', 'function']);
  /** a source's sites: { line, fn } (fn = the nearest enclosing definition by indentation — scan.py's rule) */
  function sitesOf(src) {
    const lines = src.split('\n'), defs = [], out = [];
    lines.forEach((l, i) => { const m = l.match(DEF_RX); if (!m) return; for (let k = 1; k < 9; k += 2) if (m[k + 1]) { if (!NOT_FN.has(m[k + 1])) defs.push([i, (m[k] || '').length, m[k + 1]]); break; } });
    lines.forEach((l, i) => {
      const s = l.trimStart(); if (s.startsWith('//') || s.startsWith('*')) return;
      const ind = l.length - s.length;
      for (const _ of l.matchAll(SITE_RX)) { let fn = '(top)'; for (let d = defs.length - 1; d >= 0; d--) { const [dl, di, dn] = defs[d]; if (dl > i) continue; if (dl === i || di < ind) { fn = dn; break; } } out.push({ line: i + 1, fn }); }
    });
    return out;
  }
  const countsOf = (sites) => { const c = {}; for (const x of sites) c[x.fn] = (c[x.fn] || 0) + 1; return c; };
  const KINDS = new Set(['paused-road', 'reading-guarded', 'route-503', 'catches-says']);
  const drift = [];
  for (const [file, fns] of Object.entries(PIN.files)) {
    const c = countsOf(sitesOf(SRC(file)));
    for (const [fn, n] of Object.entries(c)) if (!fns[fn]) drift.push(`${file}: a site in ${fn} (${n}) has no kind`); else if (fns[fn].n !== n) drift.push(`${file}: ${fn} has ${n} sites, ${fns[fn].n} pinned`);
    for (const fn of Object.keys(fns)) if (!c[fn]) drift.push(`${file}: ${fn} pinned, no site now`);
    for (const [fn, r] of Object.entries(fns)) if (!KINDS.has(r.kind)) drift.push(`${file}: ${fn}'s kind ${r.kind} is none of the four`);
  }
  const total = Object.values(PIN.files).reduce((a, fns) => a + Object.values(fns).reduce((b, r) => b + r.n, 0), 0);
  ok(!drift.length && total > 150, `⑧ the census is closed: ${total} sites in ${Object.keys(PIN.files).length} files, each in a function with its count and one of the four kinds (drift: ${drift.slice(0, 4).join(' · ') || 'none'})`, drift);
  // the files the census reads are every file with a site (a site in an eighth file is red too)
  const allFiles = ['src/server/channels-engine.js', 'src/server/channels-access.js', 'src/server/channels-cold-doors.js', 'src/server/channels-outbound.js', 'src/server/channels-auth.js', 'src/server/migrations.js', 'src/routes/webhook.js', 'src/server/channels-wiring.js', 'src/server/groups-engine.js', 'src/routes/channels.js', 'server.js', 'src/server/agent-routes.js'];
  const outside = allFiles.filter((f) => !PIN.files[f] && fs.existsSync(path.join(REPO, f)) && sitesOf(SRC(f)).length);
  ok(!outside.length, `⑧ no file outside the census holds a site (${outside.join(', ') || 'none'})`, outside);
  const planted = SRC('src/server/channels-outbound.js') + '\nfunction plantedReader(store) { return store.index.live(); }\n';
  const pc = countsOf(sitesOf(planted));
  ok(pc.plantedReader === 1 && !PIN.files['src/server/channels-outbound.js'].plantedReader, 'RED CONTROL (a site planted in a new function): the census finds it with no kind');

  // ═══ ⑨ r12348 M1 (b) engine-level + M2: a read that does NOT MOVE; every door asked meanwhile; every reached site has a kind other than the paused road ═══
  console.log('⑨ r12348: a read whose open never answers — the words say it has not moved (once in the journal); every door asked meanwhile; every reader reached has its kind');
  const H = path.join(ROOT, 'h'); standIn(path.join(H, 'channels'), { rows: 30 });
  const hangFile = path.join(H, 'channels', 'index.json');
  let release = null;
  const realOpen = fs.promises.open;
  fs.promises.open = (p, ...a) => (String(p) === hangFile ? new Promise((res, rej) => { release = () => rej(Object.assign(new Error('the data folder answered at last with an error'), { code: 'EIO' })); }) : realOpen.call(fs.promises, p, ...a));
  const saidH = [];
  const engH = CE.create({ dataDir: H, env: {}, broadcast() {}, userTodos: { add: (key, it) => { filed.push({ key, ...it }); return { id: 't' + filed.length }; }, get: () => null, setStatus() {}, openItems: () => [], redrawItem() {} }, deliver: null, serverSetting: () => undefined, log: { log() {}, info() {}, warn: (...a) => saidH.push(a.join(' ')), error() {} }, indexSteps: true, indexStallMs: 300 });
  const reached = [];
  const recordOn = (obj, names) => { for (const n of names) { const f = obj[n]; if (typeof f !== 'function') continue; obj[n] = (...a) => { reached.push({ n, stack: new Error().stack }); return f(...a); }; } };
  recordOn(engH.store.index, ['has', 'peek', 'live', 'rows', 'table', 'snapshot', 'count', 'keysOf', 'rowsOf', 'keysKept', 'entry']);
  recordOn(engH.store, ['search', 'searchSlice']);
  let unhandled = 0; const onUnh = () => { unhandled++; }; process.on('unhandledRejection', onUnh);
  const pH = engH.store.index.read();
  await new Promise((r) => setTimeout(r, 1200));
  const rd = engH.store.index.reading();
  ok(rd && rd.stalledSince && /has not moved since \d\d:\d\d:\d\d UTC/.test(engH.pausedState().error), `⑨ M2: past its bound with no piece read, the words say since when: «${engH.pausedState().error.slice(0, 120)}»`, rd);
  ok(saidH.filter((l) => /the index read has not moved since/.test(l)).length === 1, `⑨ M2: the journal says it ONCE (${saidH.filter((l) => /has not moved/.test(l)).length})`, saidH.filter((l) => /index/.test(l)));
  const SKIP = new Set(['start', 'stop', 'idle', 'startDamagedEmpty', 'pauseDoors']);   // the engine's own life (start waits, stop ends the leg, idle waits for the engine to settle) and the damaged door (a person's, it writes)
  const answers = [];
  for (const name of Object.keys(engH)) {
    if (SKIP.has(name) || typeof engH[name] !== 'function') continue;
    let r;
    try { const v = engH[name](); r = v && typeof v.then === 'function' ? await Promise.race([codeOfAsync(v), new Promise((res) => setTimeout(() => res({ waits: true }), 50))]) : { v }; } catch (e) { r = { code: e && e.code, msg: String((e && e.message) || e) }; }
    answers.push([name, r]);
  }
  for (const [name, fns] of Object.entries(engH.coldDoors || {})) if (typeof fns === 'function') { try { const v = fns(); if (v && typeof v.then === 'function') await Promise.race([v.catch(() => {}), new Promise((r) => setTimeout(r, 50))]); } catch { } }
  await new Promise((r) => setTimeout(r, 50));
  const kindOfStack = (st) => { for (const line of String(st).split('\n').slice(2)) { const m = line.match(/\((\/[^)]+):(\d+):\d+\)|at (\/[^ ]+):(\d+):\d+/); if (!m) continue; const file = path.relative(REPO, m[1] || m[3]); if (!PIN.files[file]) continue; const ln = Number(m[2] || m[4]); const s = sitesOf(SRC(file)).find((x) => x.line === ln); return s ? { file, fn: s.fn, kind: (PIN.files[file][s.fn] || {}).kind || 'none' } : { file, fn: `line ${ln}`, kind: 'none' }; } return null; };
  const byKind = reached.map((x) => ({ n: x.n, at: kindOfStack(x.stack) })).filter((x) => x.at);
  const onRoad = byKind.filter((x) => x.at.kind === 'paused-road' || x.at.kind === 'none');
  ok(!onRoad.length, `⑨ every reader reached while the index reads is at a site of a kind other than the paused road (${byKind.length} reached: ${[...new Set(byKind.map((x) => `${x.at.fn}:${x.at.kind}`))].join(', ') || 'none'}; on the paused road: ${onRoad.map((x) => `${x.at.file} ${x.at.fn}`).join(', ') || 'none'})`, onRoad);
  ok(unhandled === 0, `⑨ no rejection went unhandled while every door was asked (${unhandled})`);
  console.log(`  · ${answers.length} doors asked while the read hangs: ${answers.filter(([, r]) => r.code === 'store-blocked' || (r.v && r.v.code === 'store-blocked')).length} refused by name, ${answers.filter(([, r]) => r.waits).length} waiting, ${answers.filter(([, r]) => !r.waits && r.code !== 'store-blocked' && !(r.v && r.v.code === 'store-blocked')).length} answered (allow doors)`);
  release();
  const fH = await pH;
  process.off('unhandledRejection', onUnh);
  fs.promises.open = realOpen;
  ok(fH.outcome === 'held' && /could not be read/.test(engH.pausedState().error), `⑨ M2: the data folder that answers at last with an error: held, today's words (${fH.outcome})`, fH);
  try { engH.stop(); } catch { } try { engH.store.close(); } catch { }
} catch (e) {
  ok(false, 'the suite threw: ' + ((e && e.stack) || e));
}
report();
