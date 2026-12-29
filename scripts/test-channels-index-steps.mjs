// THE CHANNELS INDEX READ IN STEPS AFTER THE PORT OPENS (row B-f37d L1 — 主开发 r12337 / r12339, lane hub-loop-stalls). The real channels
// store and engine over scratch folders (no server): the index family starts READING, readIndex() reads it a piece a loop turn and LANDS it.
//   ① the creation reads NOTHING of index.json (no open of it before readIndex)
//   ② the read's STRUCTURE: one 1 MiB piece a step, a loop turn between two steps, the landing in turns (its figures SAID — the clock's bound
//     is a witness of its own, run alone: test-channels-index-clock)
//   ③ NOT READ IS NEVER EMPTY (the store): while READING every reader of the index refuses by name — none answers false / null / {} / [] / 0
//   ④ THE LANDING EQUALS A ONE-CALL READ of the same files: the snapshot, the count, the journal's seq, the stamps' heal, an account's keys;
//     an update after it reaches the landed index (touchView made over it)
//   ④b N5 OVER THE FILE SHAPES (r12632 R5): a torn last journal line, a journal with no index, an index with no journal, neither, a journal
//     past its bound, an index the splitter refuses, a journal unreadable at the landing — each read both ways leaves the same snapshot, count,
//     journal stats, heal, hold and words (red: the stepped road returning at an unreadable journal before the count and the heal)
//   ⑤ THE ENGINE's DOORS while it reads: every 'refused' / 'paused' row refuses by name, the digest says the reading and lists no row, the two
//     'waits' doors wait for the landing and then run; a read that FAILS answers them with the held words at once, and files its For-you item
//   ⑥ THE MIGRATIONS (r12339 (3)): every registry entry that reaches the channels engine carries after: 'channels-index'; each marked entry's
//     state and its readers — every reader a door that is paused while the index reads
//   ⑥b THE REGISTRY's PHASE BY BEHAVIOUR (r12632 R4): the real registry over a real engine whose index reads — the listen's pass runs none of
//     the entries that reach the engine; the grants store is owed only where data/grants.json is not on disk; the landing's pass settles the
//     mark first and runs them, through their open doors, before the engine's start; a stopped read runs nothing (red: the settle removed)
//   ⑥c THE TWO TURNS (r12632 R2, r12642): the landing pass runs in the swap's own turn, the store open to it alone; in the yield before the
//     loaded word every reader and an update still refuse by the reading's words, reading() answers, heldOf names index.json (red: no hold)
//   ⑦ THE GRANTS STORE IN THE WINDOW (r12339 (2)): a store whose boot step is owed refuses every read by name and every write `store_owed`
// Each leg has its red: a patched copy that answers the empty map, reads the file in one step, makes touchView before the landing, refuses a
// 'waits' door, drops an «after» mark, reads the owed grants store as empty, lands with no settle, or lands with no hold.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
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
  // r12632 R1: what the two roads leave ON DISK — the stamps journal (poll-stamps.log) carries the heal's poll times on both
  const stampLines = (d) => { try { return fs.readFileSync(path.join(d, 'poll-stamps.log'), 'utf8').split('\n').filter(Boolean).sort(); } catch { return []; } };
  await stA.stamps.written(); await stB.stamps.written();   // the heal's lines are the writer's (row B-e5ba)
  const jA = stampLines(A), jB = stampLines(B);
  ok(jB.length > 0 && JSON.stringify(jA) === JSON.stringify(jB), `④ the same stamps journal ON DISK (poll-stamps.log: ${jA.length} lines read in steps, ${jB.length} read at the creation) — the heal's poll times journaled at the landing as at the creation`, { jA: jA.length, jB: jB.length });
  await stA.index.update((x) => { x.stepsLeg = { at: 1 }; });
  ok(stA.index.table('stepsLeg') && stA.index.snapshot().stepsLeg && stA.index.snapshot().stepsLeg.at === 1, '④ an update after the landing reaches the LANDED index (its view made over it)');
  try { stA.close(); } catch { } try { stB.close(); } catch { } try { wA.stop(); } catch { } try { wB.stop(); } catch { }

  // the reds of ②, ③ and ④
  const rOne = red('src/channel-store.js', 'const INDEX_STEP_BYTES = 1024 * 1024;', 'const INDEX_STEP_BYTES = 1024 * 1024 * 1024;', 'the whole file in one step', 'one-step');
  const rHas = red('src/channel-store.js', "has: notReadingOr('a conversation\\'s row', has),", 'has,', 'has() answering the empty map while it reads', 'has-empty');
  const rView = red('src/channel-store.js', '          touchView = viewOf(ix);\n', '', 'touchView left over the empty stand-in', 'view-early');
  // r12632 R1's red: the heal's end BEFORE the swap (the order lined at 5fd42c793) — its append refused while the family is blocked
  const HEAL_AFTER = "          // r12632 R1: the heal's end AFTER the swap — its one append of the poll times it took out of index.json reaches the stamps journal\n          // (which refuses while the family is blocked), as the read at the store's creation leaves it; before, they never reached it\n          healEnd();\n";
  const rHeal = built(() => M.load('src/channel-store.js', anchored(anchored(SRC('src/channel-store.js'), HEAL_AFTER, '', 'the heal\'s end before the swap'), '          touchView = viewOf(ix);\n', '          healEnd();\n          touchView = viewOf(ix);\n', 'the heal\'s end before the swap'), 'heal-early'), 'the heal\'s end before the swap');
  if (!rHeal) ok(false, 'RED (the heal\'s end before the swap): the copy is built');
  else {
    const D = path.join(ROOT, 'red-heal'), E = path.join(ROOT, 'red-heal-b'); standIn(D, { rows: 400 }); standIn(E, { rows: 400 });
    const w1 = SW.create({ log: quiet }), s1 = rHeal.createChannelStore({ dir: D, log: quiet, writer: w1, indexSteps: true });
    await s1.index.read();
    const w2 = SW.create({ log: quiet }), s2 = CS.createChannelStore({ dir: E, log: quiet, writer: w2 });
    for (const st of [s1, s2]) await st.stamps.written();   // (the lines go by the writer: row B-e5ba)
    const a1 = stampLines(D), a2 = stampLines(E);
    ok(a2.length > 0 && a1.length === 0, `RED (the heal's end before the swap — 5fd42c793's order): the stepped road's stamps journal holds ${a1.length} lines where the read at the creation holds ${a2.length} — ④'s disk compare above is red on it`, { a1: a1.length, a2: a2.length });
    try { s1.close(); } catch { } try { s2.close(); } catch { } try { w1.stop(); } catch { } try { w2.stop(); } catch { }
  }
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

  // ═══ ④b r12632 R5: N5 OVER THE FILE SHAPES — one table, each shape read at the creation and in steps ═══
  console.log('④b r12632 R5: every file shape read both ways leaves the same store — the snapshot, the count, the journal\'s stats, the heal, the hold and its words');
  const SHAPES = [
    ['a torn last journal line', (d) => { standIn(d, { rows: 30 }); fs.appendFileSync(path.join(d, 'index-acts.ndjson'), '{"seq":99,"rows":{"acct/c9'); }],
    ['a journal with no index', (d) => { standIn(d, { rows: 30 }); fs.rmSync(path.join(d, 'index.json')); }],
    ['an index with no journal', (d) => { standIn(d, { rows: 30 }); fs.rmSync(path.join(d, 'index-acts.ndjson')); }],
    ['a first start with neither', (d) => { fs.mkdirSync(path.join(d, 'msgs'), { recursive: true }); }],
    ['a journal past its bound', (d) => { standIn(d, { rows: 30, acts: 200 }); }, { actsMaxBytes: 4096 }],
    ['an index the splitter refuses', (d) => { standIn(d, { rows: 30 }); fs.writeFileSync(path.join(d, 'index.json'), '{"v":1,"conversations":[]}'); }],
    ['a journal unreadable at the landing', (d) => { standIn(d, { rows: 30 }); fs.rmSync(path.join(d, 'index-acts.ndjson')); fs.mkdirSync(path.join(d, 'index-acts.ndjson')); }],
  ];
  const NAMED = {};   // shape → { field: why } — what still differs, named (none)
  let n5 = 0;
  const viewOfStore = (st) => ({ blocked: st.index.blocked() || null, held: st.heldOf(['index.json']), snapshot: codeOf(() => JSON.stringify(st.index.snapshot())), count: codeOf(() => st.index.count()), journal: st.index.journalStats(), heal: (({ healed, keys }) => ({ healed, keys }))(st.stamps.stats()) });
  async function bothRoads(cs, build, opts = {}) {
    const dS = path.join(ROOT, `n5-${++n5}-steps`), dC = path.join(ROOT, `n5-${n5}-creation`); build(dS); build(dC);
    const wS = SW.create({ log: quiet }), wC = SW.create({ log: quiet });
    const at = () => 1_750_000_000_000;   // one clock for both roads: a first write's updatedAt is the moment, not a difference
    const sS = cs.createChannelStore({ dir: dS, log: quiet, writer: wS, indexSteps: true, now: at, ...opts });
    const f = await sS.index.read();
    const sC = CS.createChannelStore({ dir: dC, log: quiet, writer: wC, now: at, ...opts });
    // both roads' writes asked so far land before the compare (a write in flight is a moment, not a difference)
    for (const st of [sS, sC]) { try { st.stamps.flush(); } catch { } }   // r12738 t7: a debounced stamps write is a moment too — asked on both roads alike
    const settle = (w, d) => Promise.race([Promise.all(['index.json', 'index-acts.ndjson', 'poll-stamps.json', 'poll-stamps.log'].map((n) => Promise.resolve(w.durable(path.join(d, n))).catch(() => false))), new Promise((res) => setTimeout(res, 5000))]);
    await Promise.all([settle(wS, dS), settle(wC, dC)]);
    const vS = viewOfStore(sS), vC = viewOfStore(sC);
    // r12738 t7: the FILES both roads leave on disk (every file under the folder, by its bytes), not memory alone
    const filesOf = (d) => { const out = {}; const walk = (rel) => { for (const e of fs.readdirSync(path.join(d, rel), { withFileTypes: true })) { const r = rel ? `${rel}/${e.name}` : e.name; if (e.isDirectory()) walk(r); else if (!/\.tmp-/.test(e.name)) out[r] = crypto.createHash('sha1').update(fs.readFileSync(path.join(d, r))).digest('hex'); } }; walk(''); return out; };
    vS.files = filesOf(dS); vC.files = filesOf(dC);
    for (const s of [sS, sC]) { try { s.close(); } catch { } } for (const w of [wS, wC]) { try { w.stop(); } catch { } }
    const differ = Object.keys(vC).filter((k) => JSON.stringify(vS[k]) !== JSON.stringify(vC[k]));
    return { f, vS, vC, differ };
  }
  for (const [name, build, opts] of SHAPES) {
    const r = await bothRoads(CS, build, opts);
    const named = NAMED[name] || {};
    const unnamed = r.differ.filter((k) => !named[k]);
    ok(!unnamed.length && r.f.outcome === (r.vC.blocked ? 'held' : 'landed'), `④b ${name}: the same store both ways (${r.vC.blocked ? `held — «${String(r.vC.blocked).slice(0, 70)}»` : `${r.vC.count.v} rows`}; the read says ${r.f.outcome}${r.differ.length ? `; differs: ${r.differ.join(', ')}` : ''})`, unnamed.map((k) => ({ field: k, steps: r.vS[k], creation: r.vC[k] })));
  }
  // its red: the stepped road that RETURNS at an unreadable journal (5fd42c793's) — no count, no heal, no views
  const rEarly = red('src/channel-store.js', '        const heldAtJournal = !!fam.blocked;\n', "        const heldAtJournal = !!fam.blocked;\n        if (heldAtJournal) { ixLoad = fam; indexReadFacts.outcome = 'held'; heldSay({ file: 'index.json', state: 'held', q: fam.q }); return { ...indexReadFacts }; }\n", 'the held journal returning before the count', 'held-early');
  if (!rEarly) ok(false, 'RED (the held journal returning early): the copy is built');
  else {
    const r = await bothRoads(rEarly, SHAPES[6][1]);
    ok(r.differ.includes('count'), `RED (the stepped road returns at an unreadable journal — before the count and the heal): ${r.differ.join(', ') || 'nothing'} differ (count ${JSON.stringify(r.vS.count.v)} against ${JSON.stringify(r.vC.count.v)})`, r.differ);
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

  // ═══ ⑥b r12632 R4: THE REGISTRY's PHASE, BY BEHAVIOUR — the real registry over a real engine whose index reads ═══
  console.log('⑥b r12632 R4: the registry over an engine whose index reads — the listen leaves the marked entries, the grants store owed only with no grants.json, the landing settles it first and runs them before the engine starts, a stopped read runs nothing');
  const MIG = require(path.join(REPO, 'src/server/migrations.js'));
  const ENG_DOORS = ['stampCredentialKeys', 'inlineLegacyClients', 'migrateAggregated', 'migrateGrants', 'migrateThreads'];
  let r4n = 0;
  async function registryOver(mig, { grantsOnDisk, stop = false, bindingsBad = false, retryInYield = false }) {
    const RD = path.join(ROOT, `r4-${++r4n}`), DATA = path.join(RD, 'data'), HOME = path.join(RD, 'home');
    standIn(path.join(DATA, 'channels'), { rows: 30 }); fs.mkdirSync(HOME, { recursive: true });
    if (grantsOnDisk) fs.writeFileSync(path.join(DATA, 'grants.json'), JSON.stringify({ v: 1, rows: [], syncVersion: 0 }));
    if (bindingsBad) { fs.mkdirSync(path.join(DATA, 'browser-env'), { recursive: true }); fs.writeFileSync(path.join(DATA, 'browser-env', 'bindings.json'), '{'); }   // r12738 t3: a bindings file that cannot be read
    const eng = CE.create({ dataDir: DATA, env: {}, broadcast() {}, userTodos: { add: () => ({ id: 't1' }), get: () => null, setStatus() {}, openItems: () => [], redrawItem() {} }, deliver: null, serverSetting: () => undefined, log: quiet, indexSteps: true });
    eng.start();   // the wiring's own start: it waits for the landing
    const gst = GS.forDir(DATA);   // the instance the registry's grantsStoreOf() reaches (no store installed)
    const ran = [], phase = { now: 'listen' };
    let threadsFails = retryInYield ? 1 : 0, snaps = 0, yieldRan = false;
    for (const n of ENG_DOORS) { const f0 = eng[n]; if (typeof f0 !== 'function') continue; eng[n] = (...a) => { const rec = { n, phase: phase.now, owed: gst.owedNow(), started: eng.startedCount(), sees: codeOf(() => eng.store.index.has('acct/c1')).v === true, ok: false }; ran.push(rec); if (n === 'migrateThreads' && threadsFails > 0) { threadsFails--; throw new Error('a stand-in refusal at the landing'); } const r = f0(...a); rec.ok = true; return r; }; }
    { const sn0 = eng.store.index.snapshot; eng.store.index.snapshot = (...a) => { snaps++; return sn0(...a); }; }   // r12738 t3: the whole-index snapshots taken
    const s0 = gst.settle; gst.settle = () => { ran.push({ n: 'settle', phase: phase.now }); return s0(); };
    const logs = [console.log, console.warn]; console.log = () => {}; console.warn = () => {};   // the registry's own lines
    try {
      const reg = mig.create({ rootDir: RD, homeDir: HOME, serverNotice() {}, channels: eng });
      reg.runLocalMigrations();   // the listen's pass: the index reads
      // r12738 t6: a For-you retry of the entry that failed, firing in the YIELD between the landing's two turns (its own runLocalMigrations)
      if (retryInYield) eng.store.index.onLandingPass(() => setImmediate(() => { yieldRan = true; try { reg.runLocalMigrations({ only: ['2026-09-channel-threads-derive'] }); } catch { } }));
      const atListen = { ran: ran.length, owed: gst.owedNow() };
      phase.now = 'landing';
      const p = eng.store.index.read();
      if (stop) eng.store.close();   // the hub stops while it reads
      const f = await p;
      // r12668 (b): every entry marked after the index is RECORDED once its write landed — none refused by the hold after its call returned
      const AFTER = reg.MIGRATIONS.filter((m) => m.after === 'channels-index').map((m) => m.id);
      const applied = () => { try { return JSON.parse(fs.readFileSync(path.join(DATA, 'migrations.json'), 'utf8')).applied || {}; } catch { return {}; } };
      if (f.outcome === 'landed' && !bindingsBad) for (let i = 0; i < (retryInYield ? 100 : 300) && !AFTER.every((id) => applied()[id]); i++) await new Promise((r) => setTimeout(r, 10));
      return { f, atListen, landing: ran.filter((r) => r.phase === 'landing'), owedAfter: gst.owedNow(), started: eng.startedCount(), after: AFTER.length, recorded: AFTER.filter((id) => applied()[id]).length, snaps, yieldRan, threads: !!applied()['2026-09-channel-threads-derive'], unify: !!applied()['2026-10-grants-unify'] };
    } finally {
      [console.log, console.warn] = logs; gst.settle = s0;
      try { eng.stop(); } catch { } try { eng.store.close(); } catch { }
    }
  }
  const owedRx = /not ready yet at this start/;
  const rA = await registryOver(MIG, { grantsOnDisk: false });
  ok(rA.atListen.ran === 0 && owedRx.test(rA.atListen.owed || ''), `⑥b no grants.json: the listen's pass runs none of the entries that reach the engine (${rA.atListen.ran}) and the grants store is OWED by name («${String(rA.atListen.owed || '').slice(0, 60)}»)`, rA.atListen);
  const engRan = rA.landing.filter((r) => r.n !== 'settle');
  ok(rA.f.outcome === 'landed' && rA.landing[0] && rA.landing[0].n === 'settle' && engRan.length >= 1 && engRan.every((r) => r.ok && r.owed === null && r.sees && r.started === 0) && rA.owedAfter === null && rA.started === 1,
    `⑥b no grants.json: the landing's pass SETTLES the mark first, then runs the entries (${engRan.map((r) => r.n).join(', ')}) — each through its open door, the mark settled, the landed index read, BEFORE the engine's start (started then ${rA.started})`, rA.landing);
  ok(rA.after >= 7 && rA.recorded === rA.after, `⑥b (r12668 b) every entry marked after the index is RECORDED after the landing (${rA.recorded} of ${rA.after}): none goes on past an await into the hold and fails`, rA);
  const rB = await registryOver(MIG, { grantsOnDisk: true });
  ok(rB.atListen.ran === 0 && rB.atListen.owed === null && rB.f.outcome === 'landed' && !rB.landing.some((r) => r.n === 'settle') && rB.landing.filter((r) => r.n !== 'settle').every((r) => r.ok && r.started === 0) && rB.landing.length >= 1,
    `⑥b grants.json on disk: never owed; the listen leaves the marked entries (${rB.atListen.ran}), the landing runs them (${rB.landing.length}) with nothing to settle`, rB);
  const rC = await registryOver(MIG, { grantsOnDisk: false, stop: true });
  ok(rC.f.outcome === 'stopped' && rC.landing.length === 0 && owedRx.test(rC.owedAfter || ''), `⑥b a read the hub STOPPED runs nothing at its end (${rC.landing.length}; the store stays owed by name)`, rC);
  ok(rA.snaps >= 1, `⑥b (r12738 t3) with the step able to run, grants-unify takes its whole-index snapshot (${rA.snaps})`, rA.snaps);
  const rD = await registryOver(MIG, { grantsOnDisk: false, bindingsBad: true });
  ok(rD.f.outcome === 'landed' && rD.snaps === 0 && !rD.unify, `⑥b (r12738 t3) a bindings file that cannot be read: grants-unify WAITS (not recorded: ${!rD.unify}) and takes NO whole-index snapshot first (${rD.snaps}) — a failing entry would make the long pass at every start`, rD);
  const MIG_EARLY = red('src/server/migrations.js', "    let bindings = null;\n    try { bindings = require('./browser-bindings.js').create({ dataDir }); } catch { bindings = null; }", "    try { if (eng && eng.store && eng.store.index) eng.store.index.snapshot(); } catch { }\n    let bindings = null;\n    try { bindings = require('./browser-bindings.js').create({ dataDir }); } catch { bindings = null; }", 'the snapshot before the cheap read', 'early-snapshot');
  if (!MIG_EARLY) ok(false, 'RED (the snapshot before the cheap read): the copy is built');
  else { const rDr = await registryOver(MIG_EARLY, { grantsOnDisk: false, bindingsBad: true }); ok(rDr.snaps >= 1 && !rDr.unify, `RED (the snapshot taken before the bindings read — 236900afd's order): every start with that file unreadable pays it (${rDr.snaps}) and the step still waits`, rDr); }
  const rE = await registryOver(MIG, { grantsOnDisk: true, retryInYield: true });
  ok(rE.yieldRan && rE.threads, `⑥b (r12738 t6) an after-index entry that failed at the landing, retried in the YIELD between its two turns (a For-you retry): the pass is armed again and the entry RUNS after the loaded word (recorded: ${rE.threads})`, rE);
  const MIG_ONCE = red('src/server/migrations.js', '    if (reading && (!landingArmed || landingRan)) {\n      landingArmed = true; landingRan = false;', '    if (reading && !landingArmed) {\n      landingArmed = true;', 'the landing pass armed once only', 'armed-once');
  if (!MIG_ONCE) ok(false, 'RED (the landing pass armed once only): the copy is built');
  else { const rEr = await registryOver(MIG_ONCE, { grantsOnDisk: true, retryInYield: true }); ok(rEr.yieldRan && !rEr.threads, `RED (armed once only — 236900afd's): the entry retried in the yield is left out until the next start (recorded: ${rEr.threads})`, rEr); }
  const MIG_NOSETTLE = red('src/server/migrations.js', "if (landing && grantsBootOwed) { try { grantsStoreOf().settle?.(); } catch { } grantsBootOwed = false; }", 'if (landing && grantsBootOwed) { grantsBootOwed = false; }', 'the landing pass with no settle', 'no-settle');
  if (MIG_NOSETTLE) {
    const rR = await registryOver(MIG_NOSETTLE, { grantsOnDisk: false });
    ok(!!rR.owedAfter && rR.landing.some((r) => r.n !== 'settle' && r.owed), `RED (the settle removed): the entries run with the grants store still owed and it stays owed after the landing («${String(rR.owedAfter || '').slice(0, 40)}»)`, rR.landing);
  }

  // ═══ ⑥c r12632 R2 / r12642: THE TWO TURNS — the pass in the swap's turn, the store held to the loaded word ═══
  console.log('⑥c r12632 R2: the landing pass runs in the swap\'s own turn with the store open to it; in the yield before the loaded word every reader still answers the reading');
  async function holdOver(cs) {
    const D = path.join(ROOT, `hold-${++r4n}`); standIn(D, { rows: 30 });
    const wH = SW.create({ log: quiet }), st = cs.createChannelStore({ dir: D, log: quiet, writer: wH, indexSteps: true });
    const seen = {};
    st.whenRead(['index.json'], () => { seen.preWaiterAt = seen.yield ? 'turn B' : 'turn A'; });   // r12738 t4: a reader waiting since before the landing
    st.onHeldRead((ev) => { if (ev && ev.state === 'loaded') seen.loadedAfterYield = !!seen.yield; });
    st.index.onLandingPass((f) => {
      seen.pass = { outcome: f.outcome, has: codeOf(() => st.index.has('acct/c1')), reading: st.index.reading(), held: st.heldOf(['index.json']) };
      // r12668 (b): an update the pass makes — its body runs after the pass's call returned, inside the hold: an accepted act reads there
      seen.passUpdate = st.index.update((x) => { seen.inUpdate = codeOf(() => st.index.has('acct/c1')); x.passMark = { at: 1 }; }).then(() => st.index.durable()).then((v) => ({ v }), (e) => ({ code: e && e.code }));
      // r12738 t4: an update of the pass whose body AWAITS — past the await it meets the hold (its synchronous part is the pass's own)
      seen.asyncUpdate = st.index.update(async () => { seen.syncPart = codeOf(() => st.index.has('acct/c1')); await null; seen.afterAwait = codeOf(() => st.index.has('acct/c1')); }).then((v) => ({ v }), (e) => ({ code: e && e.code }));
      // r12738 t4: a reader asked to wait for the index INSIDE the pass runs at the loaded word (turn B), never inside turn A
      st.whenRead(['index.json'], () => { seen.passWaiterAt = seen.yield ? 'turn B' : 'turn A'; });
      // r12774 F2: an update made INSIDE the body of an update the pass made (called after passOpen is cleared) keeps the pass's mark
      seen.nestOuter = st.index.update(() => { seen.nestCall = codeOfAsync(st.index.update(() => { seen.nested = codeOf(() => st.index.has('acct/c1')); })); }).then(() => true, (e) => e && e.code);
      setImmediate(() => { seen.yield = { has: codeOf(() => st.index.has('acct/c1')), live: codeOf(() => st.index.live()), update: null, reading: st.index.reading(), held: st.heldOf(['index.json']) }; seen.yieldUpdate = codeOfAsync(st.index.update(() => {})); });   // its refusal handled at once (never an unhandled rejection)
    });
    const f = await st.index.read();
    if (seen.yieldUpdate) seen.yield.update = await seen.yieldUpdate;
    if (seen.passUpdate) seen.passUpdate = await seen.passUpdate;
    if (seen.asyncUpdate) seen.asyncUpdate = await seen.asyncUpdate;
    if (seen.nestOuter) { seen.nestOuter = await seen.nestOuter; if (seen.nestCall) seen.nestCall = await seen.nestCall; }
    seen.passMark = codeOf(() => st.index.snapshot().passMark);
    const after = { has: codeOf(() => st.index.has('acct/c1')), reading: st.index.reading(), held: st.heldOf(['index.json']) };
    try { st.close(); } catch { } try { wH.stop(); } catch { }
    return { f, seen, after };
  }
  const h0 = await holdOver(CS);
  const yv = h0.seen.yield || {};
  ok(h0.seen.pass && h0.seen.pass.outcome === 'landed' && h0.seen.pass.has.v === true && h0.seen.pass.reading === null && h0.seen.pass.held.length === 0, `⑥c the landing pass runs IN the swap's turn, the store open to it alone: it reads the landed index (has → ${h0.seen.pass && JSON.stringify(h0.seen.pass.has.v)}), reading() null, index.json not held`, h0.seen.pass);
  ok(yv.has && yv.has.code === 'store-blocked' && yv.live.code === 'store-blocked' && yv.update && yv.update.code === 'store-blocked' && yv.reading && yv.reading.landing === true && yv.held.includes('index.json') && h0.seen.loadedAfterYield === true,
    `⑥c in the YIELD between the pass and the loaded word: a reader and an update refuse by the reading's words (${yv.has && yv.has.code}), reading() answers (landing), heldOf names index.json — and loaded is said after it`, yv);
  ok(h0.f.outcome === 'landed' && h0.after.has.v === true && h0.after.reading === null && h0.after.held.length === 0 && h0.f.landTurns >= 2 && h0.f.startMs >= 0, `⑥c after the loaded word the store is open (has → ${JSON.stringify(h0.after.has.v)}); the facts count turn B (${h0.f.landTurns} turns, the pass ${h0.f.passMs} ms, the start ${h0.f.startMs} ms)`, h0.f);
  ok(h0.seen.inUpdate && h0.seen.inUpdate.v === true && h0.seen.passUpdate && h0.seen.passUpdate.v === true && h0.seen.passMark.v && h0.seen.passMark.v.at === 1, `⑥c (r12668 b) an update the pass made runs its body after the pass returned, inside the hold — it reads (has → ${h0.seen.inUpdate && JSON.stringify(h0.seen.inUpdate.v)}), lands, and its durable answer is not refused`, { inUpdate: h0.seen.inUpdate, passUpdate: h0.seen.passUpdate });
  ok(h0.seen.syncPart && h0.seen.syncPart.v === true && h0.seen.afterAwait && h0.seen.afterAwait.code === 'store-blocked', `⑥c (r12738 t4) the hold opens to the pass's own update for its SYNCHRONOUS run alone — past an await in its body a read meets the reading's answer (${h0.seen.afterAwait && h0.seen.afterAwait.code})`, { syncPart: h0.seen.syncPart, afterAwait: h0.seen.afterAwait });
  ok(h0.seen.passWaiterAt === 'turn B' && h0.seen.preWaiterAt === 'turn B', `⑥c (r12738 t4) a reader waiting for the index — asked inside the pass, or before the landing — runs at the loaded word (${h0.seen.passWaiterAt}, ${h0.seen.preWaiterAt}), never inside turn A`, { pass: h0.seen.passWaiterAt, pre: h0.seen.preWaiterAt });
  ok(h0.seen.nestOuter === true && h0.seen.nested && h0.seen.nested.v === true && h0.seen.nestCall && !h0.seen.nestCall.code, `⑥c (r12774 F2) an update made inside the body of the pass's own update keeps its mark — its body reads inside the hold (has → ${h0.seen.nested && JSON.stringify(h0.seen.nested.v)}) and lands`, { nested: h0.seen.nested, call: h0.seen.nestCall });
  const CS_NESTCLOSED = red('src/channel-store.js', '    const fromPass = passOpen || passBody;', '    const fromPass = passOpen;', 'a nested update loses the pass mark', 'nest-closed');
  if (!CS_NESTCLOSED) ok(false, 'RED (a nested update loses the pass mark): the copy is built');
  else { const hX = await holdOver(CS_NESTCLOSED); ok(hX.seen.nested && hX.seen.nested.code === 'store-blocked', `RED (the mark read from passOpen alone — bcd5ebace's): the nested update's body is refused by the hold (${hX.seen.nested && hX.seen.nested.code})`, hX.seen.nested); }
  const CS_AWAITOPEN = red('src/channel-store.js', '    if (holding() && !passBody) { const e = blockedError(`${what} was refused: ${landingHold.words}`);', '    if (holding() && !curTouch) { const e = blockedError(`${what} was refused: ${landingHold.words}`);', 'the hold open to an update body through its awaits', 'await-open');
  if (!CS_AWAITOPEN) ok(false, 'RED (the hold open through an awaiting body): the copy is built');
  else { const hW = await holdOver(CS_AWAITOPEN); ok(hW.seen.afterAwait && hW.seen.afterAwait.v === true, `RED (the hold open to an update body through its awaits — 236900afd's): a read past the await is served inside the hold (${JSON.stringify(hW.seen.afterAwait && hW.seen.afterAwait.v)})`, hW.seen.afterAwait); }
  const CS_WAITERNOW = red('src/channel-store.js', '    if (!heldOf(names).length && !waitsLanding(names)) { fn(); return; }', '    if (!heldOf(names).length) { fn(); return; }', 'a reader asked in the pass runs at once', 'waiter-now');
  if (!CS_WAITERNOW) ok(false, 'RED (a reader asked inside the pass runs at once): the copy is built');
  else { const hN = await holdOver(CS_WAITERNOW); ok(hN.seen.passWaiterAt === 'turn A', `RED (a reader asked inside the pass runs at once — 236900afd's): it runs inside turn A (${hN.seen.passWaiterAt})`, hN.seen.passWaiterAt); }
  // a HELD WORD said inside the pass (planted: the copy says one at the pass's end) — the read waiters stay to the loaded word; red: the hook's guard removed
  const PASS_END = '    try { for (const fn of landPasses.splice(0)) { try { fn({ ...facts }); } catch (e) { warn(`[channels] a landing pass threw: ${(e && e.message) || e}`); } } } finally { passOpen = false; }';
  const PLANT = PASS_END.replace('} } } finally {', '} } heldSay({ file: \'adapters.json\', state: \'loaded\', q: null }); } finally {');
  const CS_SAY = built(() => M.load('src/channel-store.js', anchored(SRC('src/channel-store.js'), PASS_END, PLANT, 'a held word said inside the pass'), 'held-in-pass'), 'a held word said inside the pass');
  const CS_SAYRED = built(() => M.load('src/channel-store.js', anchored(anchored(SRC('src/channel-store.js'), PASS_END, PLANT, 'a held word said inside the pass'), '      if (heldOf(w.names).length || waitsLanding(w.names)) { i++; continue; }', '      if (heldOf(w.names).length) { i++; continue; }', 'the hook runs the waiters inside the hold'), 'held-in-pass-red'), 'the hook runs the waiters inside the hold');
  if (!CS_SAY || !CS_SAYRED) ok(false, 'the held-word-in-pass copies are built');
  else {
    const hS = await holdOver(CS_SAY), hSr = await holdOver(CS_SAYRED);
    ok(hS.seen.preWaiterAt === 'turn B', `⑥c (r12738 t4) a held word said INSIDE the pass (planted) leaves the read waiters to the loaded word (${hS.seen.preWaiterAt})`, hS.seen.preWaiterAt);
    ok(hSr.seen.preWaiterAt === 'turn A', `RED (the hook runs the read waiters inside the hold): the waiter runs inside turn A (${hSr.seen.preWaiterAt})`, hSr.seen.preWaiterAt);
  }
  const CS_NOACT = red('src/channel-store.js', '    if (holding() && !passBody) { const e = blockedError(`${what} was refused: ${landingHold.words}`);', '    if (holding()) { const e = blockedError(`${what} was refused: ${landingHold.words}`);', 'the hold closed to an accepted act\'s own reads', 'no-act-open');
  if (CS_NOACT) {
    const hA = await holdOver(CS_NOACT);
    ok(hA.seen.inUpdate && hA.seen.inUpdate.code === 'store-blocked', `RED (the hold closed to the body of an update the pass made): its read is refused (${hA.seen.inUpdate && hA.seen.inUpdate.code}) — an entry's act would fail at every start`, hA.seen.inUpdate);
  }
  const CS_NOHOLD = red('src/channel-store.js', '          landingHold = { words: reading.blocked, r: reading.reading };', '          landingHold = null;', 'a landing with no hold to the loaded word', 'no-hold');
  if (CS_NOHOLD) {
    const hR = await holdOver(CS_NOHOLD);
    ok(hR.seen.yield && hR.seen.yield.has.v === true && hR.seen.yield.reading === null, `RED (no hold): in the yield before the loaded word a reader is served (has → ${hR.seen.yield && JSON.stringify(hR.seen.yield.has.v)}) while the engine has not started`, hR.seen.yield);
  }

  // ═══ ⑦ the grants store in the window ═══
  console.log('⑦ the grants store whose boot step is owed refuses by name — it never admits, never refuses from a store not made');
  const G = path.join(ROOT, 'g'); fs.mkdirSync(G, { recursive: true });
  const gs = GS.create({ dataDir: G });
  gs.owe('the list of who may use what is not ready yet at this start: VibeSpace sets it up once it has read its list of conversations (a step of every start)');
  const rowsG = gs.rowsFor('channel', 'acct/c1');
  const v = GM.admits(rowsG, { conversationKey: 'k1' });
  ok(rowsG.length === 1 && v.ok === false && v.code === 'unknown_shape' && /not ready yet at this start/.test(v.why || ''), `⑦ a verdict while owed is a refusal BY NAME with the store's own words (${v.code}: «${(v.why || '').slice(0, 60)}»)`, v);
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
  // r12632 s4: `\bindex.` — a reader reached through a parameter named index (the keep pager's) is a site too, not only `.index.`
  const SITE_RX = /\bindex\.(has|peek|live|rows|table|snapshot|count|keysOf|rowsOf|keysKept|entry)\(|store\.(search|searchSlice)\(/g;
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
  const allFiles = ['src/server/channels-history-pager.js', 'src/server/channels-engine.js', 'src/server/channels-access.js', 'src/server/channels-cold-doors.js', 'src/server/channels-stretch.js', 'src/server/channels-outbound.js', 'src/server/channels-auth.js', 'src/server/migrations.js', 'src/routes/webhook.js', 'src/server/channels-wiring.js', 'src/server/groups-engine.js', 'src/routes/channels.js', 'server.js', 'src/server/agent-routes.js'];
  const outside = allFiles.filter((f) => !PIN.files[f] && fs.existsSync(path.join(REPO, f)) && sitesOf(SRC(f)).length);
  ok(!outside.length, `⑧ no file outside the census holds a site (${outside.join(', ') || 'none'})`, outside);
  const planted = SRC('src/server/channels-outbound.js') + '\nfunction plantedReader(store) { return store.index.live(); }\n';
  const pc = countsOf(sitesOf(planted));
  ok(pc.plantedReader === 1 && !PIN.files['src/server/channels-outbound.js'].plantedReader, 'RED CONTROL (a site planted in a new function): the census finds it with no kind');

  // ═══ ⑨ r12348 M1 (b) engine-level + M2: a read that does NOT MOVE; every door asked meanwhile; every reached site has a kind other than the paused road ═══
  console.log('⑨ r12348: a read whose open never answers — the words say it has not moved (once in the journal); every door asked meanwhile; every reader reached has its kind');
  const H = path.join(ROOT, 'h'); standIn(path.join(H, 'channels'), { rows: 30 });
  // r12632 s4: a stand-in account (fake-poll, the rows' own 'acct'): a door that bails on a missing argument is asked WITH one too
  const ACCT = { id: 'acct', kind: 'fake-poll', label: 'acct', enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: { enabled: true, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null, samples: [] }, scan: null };
  fs.writeFileSync(path.join(H, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [ACCT] }));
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
  // r12632 s1 (beside ⑨'s own wait, no wait of its own): THE WATCH STANDS FROM THE CREATION — a start whose read is never asked is said by
  // time with what is known (never «failed»); a start step that FAILED before the read (notRead) is said by its own words, with its act
  const mkEng = (dir, log = quiet) => { standIn(path.join(dir, 'channels'), { rows: 5 }); return CE.create({ dataDir: dir, env: {}, broadcast() {}, userTodos: { add: () => ({ id: 't1' }), get: () => null, setStatus() {}, openItems: () => [], redrawItem() {} }, deliver: null, serverSetting: () => undefined, log, indexSteps: true, indexStallMs: 300 }); };
  const saidS1F = [];
  const engS1N = mkEng(path.join(ROOT, 'never-asked')), engS1F = mkEng(path.join(ROOT, 'step-failed'), { log() {}, info() {}, warn: (...a) => saidS1F.push(a.join(' ')), error() {} });
  const failedSaid = engS1F.store.index.notRead(Object.assign(new Error('a start step threw at /some/private/path'), { code: 'ESTEP' }));
  const CS_LATEWATCH = red('src/channel-store.js', '  if (ixLoad.reading) readingWatch = armReadingWatch(ixLoad);   // r12632 s1: from the creation', '  void 0;', 'a watch not armed at the creation', 'late-watch');
  const wN = SW.create({ log: quiet }), dN = path.join(ROOT, 'never-asked-red'); standIn(dN, { rows: 5 });
  const stLate = CS_LATEWATCH ? CS_LATEWATCH.createChannelStore({ dir: dN, log: quiet, writer: wN, indexSteps: true, indexStallMs: 300 }) : null;
  const pH = engH.store.index.read();
  await new Promise((r) => setTimeout(r, 1200));
  {
    const rN = engS1N.store.index.reading() || {}, eN = codeOf(() => engS1N.store.index.has('acct/c1'));
    ok(rN.notAsked === true && /^the channels are starting: this start has not reached the read of the list of conversations since \d\d:\d\d:\d\d UTC — nothing is fetched or sent until it is read\. Try again once it is read\.$/.test((engS1N.pausedState() || {}).error || '') && /this start has not reached the read of the list of conversations since/.test(eN.msg || '') && !/fail/.test((engS1N.pausedState() || {}).error || ''),
      `s1 a read NEVER ASKED, past its bound from the store's creation: said by time with what is known — «${((engS1N.pausedState() || {}).error || '').slice(0, 110)}»`, { rN, e: eN });
    const rF = engS1F.store.index.reading() || {}, eF = codeOf(() => engS1F.store.index.has('acct/c1'));
    ok(failedSaid === true && rF.failed === true && (engS1F.pausedState() || {}).error === 'the channels did not start: a step of this start failed before the list of conversations was read — restart VibeSpace' && /a step of this start failed before the list of conversations was read — restart VibeSpace/.test(eF.msg || '') && !rF.notAsked,
      `s1 a start step that FAILED before the read (notRead): its own words, with the act, past the bound too — «${((engS1F.pausedState() || {}).error || '').slice(0, 110)}»`, { rF, e: eF });
    // r12668 (a): the failure by its CODE, never its message — the engine and the pages get a plain yes, no word of the error's message
    ok(!/private\/path|a start step threw/.test(JSON.stringify(rF) + ((engS1F.pausedState() || {}).error || '') + (eF.msg || '') + JSON.stringify(engS1F.pausedState() || {})), `s1 (r12668 a) the failed step's MESSAGE reaches no answer: reading() says failed ${JSON.stringify(rF.failed)}, the words carry no path`, { rF, p: engS1F.pausedState() });
    const jl = saidS1F.filter((l) => /the read of index\.json did not start/.test(l));
    ok(jl.length === 1 && /\(ESTEP\)/.test(jl[0]) && !/private\/path|a start step threw/.test(jl.join('\n')), `s1 (r12668 a) the journal says the step's CODE once, never its message: «${(jl[0] || '').slice(0, 120)}»`, saidS1F);
    if (stLate) { const rL = stLate.index.reading() || {}; ok(!rL.notAsked, `RED (a watch armed only by the read): a read never asked is never said (notAsked ${!!rL.notAsked})`, rL); }
    for (const e of [engS1N, engS1F]) { try { e.stop(); } catch { } try { e.store.close(); } catch { } }
    try { stLate && stLate.close(); } catch { } try { wN.stop(); } catch { }
  }
  const rd = engH.store.index.reading();
  ok(rd && rd.stalledSince && /has not moved since \d\d:\d\d:\d\d UTC/.test(engH.pausedState().error), `⑨ M2: past its bound with no piece read, the words say since when: «${engH.pausedState().error.slice(0, 120)}»`, rd);
  ok(saidH.filter((l) => /the index read has not moved since/.test(l)).length === 1, `⑨ M2: the journal says it ONCE (${saidH.filter((l) => /has not moved/.test(l)).length})`, saidH.filter((l) => /index/.test(l)));
  const SKIP = new Set(['start', 'stop', 'idle', 'startDamagedEmpty', 'pauseDoors']);   // the engine's own life (start waits, stop ends the leg, idle waits for the engine to settle) and the damaged door (a person's, it writes)
  const answers = [];
  for (const name of Object.keys(engH)) {
    if (SKIP.has(name) || typeof engH[name] !== 'function') continue;
    for (const args of [[], ['acct', 'c1']]) {   // r12632 s4: with no argument, and with (account, conversation)
      let r;
      try { const v = engH[name](...args); r = v && typeof v.then === 'function' ? await Promise.race([codeOfAsync(v), new Promise((res) => setTimeout(() => res({ waits: true }), 50))]) : { v }; } catch (e) { r = { code: e && e.code, msg: String((e && e.message) || e) }; }
      answers.push([name, r, args.length]);
    }
  }
  for (const [name, fns] of Object.entries(engH.coldDoors || {})) if (typeof fns === 'function') { try { const v = fns(); if (v && typeof v.then === 'function') await Promise.race([v.catch(() => {}), new Promise((r) => setTimeout(r, 50))]); } catch { } }
  await new Promise((r) => setTimeout(r, 50));
  const kindOfStack = (st) => { for (const line of String(st).split('\n').slice(2)) { const m = line.match(/\((\/[^)]+):(\d+):\d+\)|at (\/[^ ]+):(\d+):\d+/); if (!m) continue; const file = path.relative(REPO, m[1] || m[3]); if (!PIN.files[file]) continue; const ln = Number(m[2] || m[4]); const s = sitesOf(SRC(file)).find((x) => x.line === ln); return s ? { file, fn: s.fn, kind: (PIN.files[file][s.fn] || {}).kind || 'none' } : { file, fn: `line ${ln}`, kind: 'none' }; } return null; };
  const byKind = reached.map((x) => ({ n: x.n, at: kindOfStack(x.stack) })).filter((x) => x.at);
  const onRoad = byKind.filter((x) => x.at.kind === 'paused-road' || x.at.kind === 'none');
  ok(!onRoad.length, `⑨ every reader reached while the index reads is at a site of a kind other than the paused road (${byKind.length} reached: ${[...new Set(byKind.map((x) => `${x.at.fn}:${x.at.kind}`))].join(', ') || 'none'}; on the paused road: ${onRoad.map((x) => `${x.at.file} ${x.at.fn}`).join(', ') || 'none'})`, onRoad);
  ok(unhandled === 0, `⑨ no rejection went unhandled while every door was asked (${unhandled})`);
  {   // r12632 s4: ⑨'s OWN RED — a planted reader with no guard in a door the engine allows while it reads: the census names its site
    const ENG_REAL = path.join(REPO, 'src/server/channels-engine.js');
    const plant = built(() => M.write('src/server/channels-engine.js', anchored(SRC('src/server/channels-engine.js'), '    startedCount: () => starts,', "    startedCount: () => { try { store.index.has('acct/c1'); } catch { } return starts; },", 'a planted reader in an allow door'), 'planted-reader'), 'a planted reader in an allow door');
    if (plant) {
      const CEp = require(plant);
      const HP = path.join(ROOT, 'hp'); standIn(path.join(HP, 'channels'), { rows: 30 });
      const engP = CEp.create({ dataDir: HP, env: {}, broadcast() {}, userTodos: { add: () => ({ id: 't1' }), get: () => null, setStatus() {}, openItems: () => [], redrawItem() {} }, deliver: null, serverSetting: () => undefined, log: quiet, indexSteps: true });
      const reachedP = []; const has0 = engP.store.index.has; engP.store.index.has = (...a) => { reachedP.push(new Error().stack); return has0(...a); };
      engP.startedCount();   // the store reads from its creation (indexSteps): the planted reader meets the reading
      const kinds = reachedP.map((st) => kindOfStack(String(st).split(plant).join(ENG_REAL))).filter(Boolean);
      ok(kinds.length >= 1 && kinds.some((k) => k.kind === 'none' || k.kind === 'paused-road'), `RED (a planted reader in an allow door): the census names its site with no kind of its own (${kinds.map((k) => `${k.file} ${k.fn}: ${k.kind}`).join(', ') || 'none reached'})`, kinds);
      try { engP.stop(); } catch { } try { engP.store.close(); } catch { }
    }
  }
  {   // r12632 s4's FIND: the digest (an allow door, and the broadcast's notify) built each account's card through its census (clockIndexed →
    // rowsOf), which refuses while the index reads — with any account, the digest threw. The card's scheduler is unknown (null) then
    const digestOf = (ce) => {
      const HD = path.join(ROOT, `hd-${++r4n}`); standIn(path.join(HD, 'channels'), { rows: 5 });
      fs.writeFileSync(path.join(HD, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [ACCT] }));
      const e = ce.create({ dataDir: HD, env: {}, broadcast() {}, userTodos: { add: () => ({ id: 't1' }), get: () => null, setStatus() {}, openItems: () => [], redrawItem() {} }, deliver: null, serverSetting: () => undefined, log: quiet, indexSteps: true });
      const r = codeOf(() => e.digest());
      try { e.stop(); } catch { } try { e.store.close(); } catch { }
      return r;
    };
    const dg = digestOf(CE), card = dg.v && Array.isArray(dg.v.adapters) ? dg.v.adapters[0] : null;
    ok(!dg.code && !!card && card.scheduler === null && card.accountGrain === null && card.assignment === null && card.patterns === null && card.indexReading === true && !!(dg.v.paused && dg.v.paused.reading), `⑨ (s4's find) the digest with an account while the index reads ANSWERS — the card's census, grains and rules null (unknown), the reading said (${dg.code || 'answered'})`, dg.code ? dg : { scheduler: card && card.scheduler, accountGrain: card && card.accountGrain, patterns: card && card.patterns, paused: dg.v.paused });
    const CE_UNG = built(() => M.load('src/server/channels-engine.js', anchored(SRC('src/server/channels-engine.js'), '    const reading = indexReading();\n    const c = registry.capsOf(rec.kind);', '    const reading = false;\n    const c = registry.capsOf(rec.kind);', 'the card\'s census read while the index reads'), 'digest-unguarded'), 'the card\'s census read while the index reads');
    // r12774 F1's promise: at the loaded word the engine broadcasts an ACCOUNT-level channels-updated (no changed key, not partial) — the
    // shape an open New conversation form re-reads its accounts on (test-new-session-form's live block)
    { const HB = path.join(ROOT, `hb-${++r4n}`); standIn(path.join(HB, 'channels'), { rows: 5 }); fs.writeFileSync(path.join(HB, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [ACCT] }));
      const sent = []; let eB = null;
      eB = CE.create({ dataDir: HB, env: {}, broadcast(m) { sent.push({ m, reading: !!(eB && eB.store.index.reading()) }); }, userTodos: { add: () => ({ id: 't1' }), get: () => null, setStatus() {}, openItems: () => [], redrawItem() {} }, deliver: null, serverSetting: () => undefined, log: quiet, indexSteps: true });
      eB.start();
      await eB.store.index.read();
      const accountLevel = () => sent.filter((x) => !x.reading && x.m && x.m.type === 'channels-updated' && x.m.partial === false && Array.isArray(x.m.changedKeys) && x.m.changedKeys.length === 0);
      for (let i = 0; i < 200 && !accountLevel().length; i++) await new Promise((r) => setTimeout(r, 10));   // a first digest's warm-up may hold it a moment
      const after = accountLevel();
      const card = after.length && after[0].m.digest && Array.isArray(after[0].m.digest.adapters) ? after[0].m.digest.adapters[0] : null;
      ok(after.length >= 1 && !!card && card.indexReading === undefined, `⑨ (r12774 F1's promise) at the loaded word the engine broadcasts an account-level channels-updated with the account's card read (${after.length}) — the shape an open form re-reads its accounts on`, sent.map((x) => ({ type: x.m && x.m.type, partial: x.m && x.m.partial, keys: x.m && x.m.changedKeys && x.m.changedKeys.length, reading: x.reading })));
      try { eB.stop(); } catch { } try { eB.store.close(); } catch { } }
    if (!CE_UNG) ok(false, 'RED (the card\'s census read while the index reads): the copy is built');
    else { const dr = digestOf(CE_UNG); ok(dr.code === 'store-blocked', `RED (the card's census read while the index reads — item 14 as taken): the digest THROWS (${dr.code})`, dr); }
  }
  console.log(`  · ${answers.length} asks of the doors (each with no argument and with an account and a conversation) while the read hangs: ${answers.filter(([, r]) => r.code === 'store-blocked' || (r.v && r.v.code === 'store-blocked')).length} refused by name, ${answers.filter(([, r]) => r.waits).length} waiting, ${answers.filter(([, r]) => !r.waits && r.code !== 'store-blocked' && !(r.v && r.v.code === 'store-blocked')).length} answered (allow doors)`);
  // r12738 t1: EVERY ANSWER IS A VALUE, A WAIT OR A REFUSAL BY NAME (a code) — a door that throws anything else (a crash: no code) is red
  const isAnswer = ([, r]) => !!r && (r.waits === true || Object.prototype.hasOwnProperty.call(r, 'v') || (typeof r.code === 'string' && r.code.length > 0));
  const crashed = answers.filter((x) => !isAnswer(x));
  const ownRefusals = answers.filter(([, r]) => r && typeof r.code === 'string' && r.code !== 'store-blocked');
  console.log(`  · refusals by a name of their own (not the reading's): ${ownRefusals.map(([n, r, k]) => `${n}${k ? '(acct, c1)' : '()'} ${r.code}`).join(', ') || 'none'}`);
  ok(crashed.length === 0, `⑨ (r12738 t1) every door asked while the index reads answers a value, a wait or a refusal BY NAME — none throws a nameless error (${crashed.length}: ${crashed.map(([n, r, k]) => `${n}${k ? '(acct, c1)' : '()'} «${String(r && r.msg || '').slice(0, 60)}»`).join(', ') || 'none'})`, crashed.map(([n, r, k]) => ({ n, args: k, msg: r && r.msg })));
  release();
  const fH = await pH;
  process.off('unhandledRejection', onUnh);
  fs.promises.open = realOpen;
  ok(fH.outcome === 'held' && /could not be read/.test(engH.pausedState().error), `⑨ M2: the data folder that answers at last with an error: held, today's words (${fH.outcome})`, fH);
  try { engH.stop(); } catch { } try { engH.store.close(); } catch { }

  // ═══ ⑩ r13248 (the r13225 follow): A REFUSAL WHILE THE INDEX READS SAYS WHAT IT IS ═══
  // A person's act refused while the index is read after the start was TOLD in a held file's sentence («could not be read … see For you»):
  // untrue then (nothing is held, no For-you item exists, it lifts by itself). The refusal now carries `reading` {done, of}: the engine's
  // three pause doors and the store's guard set it, the channels route answers it (its fail() and its pause door), the page words it as a
  // start (channel-words routeErrorText; utils.js's refusal pass) in three languages; the agent's words say to try again once it is read.
  // A start step that FAILED (restart VibeSpace) carries none. RED COPIES: the route without the fact; the page's two worders without it.
  console.log('⑩ r13248: a refusal while the index reads carries that fact — answered by the route, worded by the page as a start (en/zh/ja), none for a failed start');
  {
    const EN = 'Not done — the channels are starting: the list of conversations is still being read. Do it again once it is read.';
    const HELD_EN = 'Paused: a channels file could not be read — this change is refused, and nothing is fetched or sent, until it reads again (see For you)';
    const e10 = mkEng(path.join(ROOT, 'reading-words'));
    let gErr = null; try { e10.store.index.has('acct/c1'); } catch (x) { gErr = x; }
    const pz = e10.pausedState();
    ok(!!gErr && gErr.code === 'store-blocked' && !!gErr.reading && Number.isFinite(gErr.reading.done) && !!pz && !!pz.reading && Number.isFinite(pz.reading.done),
      `⑩ the store's guard and the engine's pause carry the reading fact (guard ${JSON.stringify(gErr && gErr.reading)}, pause ${JSON.stringify(pz && pz.reading)})`, { gErr: gErr && gErr.message, pz });
    ok(/every change to it is refused until it is read\. Try again once it is read\.$/.test(String(gErr && gErr.message)) && !/waits until/.test(String(gErr && gErr.message)) && /Try again once it is read\.$/.test(String(pz && pz.error)),
      `⑩ the words are true: the guard's «waits» is «is refused until it is read», and both say to try again once it is read — «${String(gErr && gErr.message).slice(-90)}» / «${String(pz && pz.error).slice(-60)}»`);
    let gF = null; try { engS1F.store.index.has('acct/c1'); } catch (x) { gF = x; }
    const pzF = engS1F.pausedState();
    ok(!!gF && gF.code === 'store-blocked' && gF.reading === undefined && !!pzF && pzF.reading === undefined,
      `⑩ a start step that FAILED carries no reading fact (its words: restart VibeSpace — no read to wait for): guard ${JSON.stringify(gF && gF.reading)}, pause ${JSON.stringify(pzF && pzF.reading)}`);
    // the ROUTE (src/routes/channels.js, mounted in-process as test-channel-store does): the mark's refusal through fail() — the stand-in engine's
    // markRead throws the store guard's OWN error (the world has no account, so the real markRead answers «no such conversation» first) — and
    // the account list through the pause door, the real reading engine behind it
    const express = require(path.join(REPO, 'node_modules/express'));
    const askRoute = async (mod) => {
      mod.setup({ getEngine: () => ({ markRead: async () => { throw gErr; }, pausedState: () => e10.pausedState(), adapterRecords: () => e10.adapterRecords() }), getGroups: () => null, authEnabled: () => true });
      const app = express(); app.use(express.json()); app.use(mod.router);
      const srv = await new Promise((resolve) => { const s2 = app.listen(0, '127.0.0.1', () => resolve(s2)); });
      const u = (p) => `http://127.0.0.1:${srv.address().port}${p}`;
      try {
        const mk = await fetch(u('/api/channels/acct/c1/read'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then(async (x) => ({ status: x.status, body: await x.json() }));
        const ls = await fetch(u('/api/channels/adapters')).then(async (x) => ({ status: x.status, body: await x.json() }));
        return { mk, ls };
      } finally { await new Promise((resolve) => srv.close(resolve)); }
    };
    const CR10 = require(path.join(REPO, 'src/routes/channels.js'));
    const rt = await askRoute(CR10);
    ok(rt.mk.status === 503 && rt.mk.body.code === 'store-blocked' && !!rt.mk.body.reading && rt.ls.status === 503 && rt.ls.body.code === 'store-blocked' && !!rt.ls.body.reading,
      `⑩ the route answers the fact: the mark's refusal ${rt.mk.status} ${JSON.stringify(rt.mk.body.reading)}, the account list's ${rt.ls.status} ${JSON.stringify(rt.ls.body.reading)}`, rt);
    const ROUTE = 'src/routes/channels.js';
    const CRred = built(() => M.load(ROUTE, anchored(anchored(SRC(ROUTE), "code, ...readingOf(e), detail:", 'code, detail:', "the route's fail() with the fact"), "error: pz.error, ...readingOf(pz) });", 'error: pz.error });', "the pause door with the fact"), 'route-no-reading'), "the route without the reading fact");
    if (CRred) { const rr = await askRoute(CRred); ok(rr.mk.body.reading === undefined && rr.ls.body.reading === undefined && rr.mk.body.code === 'store-blocked', `RED (the release's route: fail() and the pause door without the fact): neither answer carries it (${JSON.stringify(rr.mk.body.reading)} / ${JSON.stringify(rr.ls.body.reading)}) — the page could only say a held file`, rr); } else ok(false, "RED (the release's route) could not be built — its anchors moved: the control is not there");
    // the PAGE: routeErrorText (src/lib/channel-words.js, imported as the page has it) and utils.js's refusal pass (compiled from its own source,
    // as scripts/test-held-words.mjs drives it, `t` stood in) — the start's sentence with the fact, the held file's without it
    const libUrl = pathToFileURL(path.join(REPO, 'src/lib') + '/').href, srcUrl = pathToFileURL(path.join(REPO, 'src') + '/').href;
    const importCopy = async (rel, text, tag) => { const f = path.join(ROOT, `${tag}.mjs`); fs.writeFileSync(f, text.replace(/from '\.\.\//g, `from '${srcUrl}`).replace(/from '\.\//g, `from '${libUrl}`)); return import(pathToFileURL(f).href); };
    const CW = await import(pathToFileURL(path.join(REPO, 'src/lib/channel-words.js')).href);
    const wR = CW.routeErrorText({ code: 'store-blocked', error: 'x', reading: rt.mk.body.reading }), wH = CW.routeErrorText({ code: 'store-blocked', error: 'x' });
    ok(wR === EN && wH === HELD_EN, `⑩ the page says what it is: with the fact «${wR}»; a held file (no fact) keeps its own sentence`);
    const zh = SRC('src/lib/i18n-zh.js'), ja = SRC('src/lib/i18n-ja.js');
    const tr = (src) => { const m = new RegExp(`\n  ${JSON.stringify(EN).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}: ("(?:[^"\\\\]|\\\\.)*"),`).exec(src); return m ? JSON.parse(m[1]) : null; };
    const zhW = tr(zh), jaW = tr(ja);
    ok(!!zhW && !!jaW && zhW !== EN && jaW !== EN, `⑩ in three languages — en «${EN}» · zh «${zhW}» · ja «${jaW}»`);
    const CWW = 'src/lib/channel-words.js';
    let CWred = null; try { CWred = await importCopy(CWW, anchored(SRC(CWW), `case 'store-blocked': return r.reading ? t('${EN}') : t(`, "case 'store-blocked': return t(", "the worder's reading branch"), 'channel-words-no-reading'); } catch (x) { console.log(`  · the red copy of channel-words is not built — ${String((x && x.message) || x).split('\n')[0]}`); }
    if (CWred) { const wRed = CWred.routeErrorText({ code: 'store-blocked', error: 'x', reading: rt.mk.body.reading }); ok(wRed === HELD_EN, `RED (the release's worder): the same refusal WITH the fact reads the held file's sentence «${wRed.slice(0, 60)}…» — the leg reads it red`); } else ok(false, "RED (the release's worder) could not be built — its anchor moved: the control is not there");
    const UT = SRC('src/lib/utils.js');
    const passOf = (src) => { const i = src.indexOf('export function hostsHeldWords() {'), j = src.indexOf('\n}\n', src.indexOf('function refusalWords(body) {')); return new Function('t', `${src.slice(i, j + 2).replaceAll('export function', 'function')}\nreturn { refusalWords };`)((k) => k); };
    const P = passOf(UT), pR = P.refusalWords({ ok: false, code: 'store-blocked', error: 'SERVER WORDS', reading: { done: 1, of: 2 } }), pH = P.refusalWords({ ok: false, code: 'store-blocked', error: 'SERVER WORDS' });
    ok(pR.error === EN && pR.said === 'SERVER WORDS' && pH.error === HELD_EN, `⑩ utils.js's refusal pass (the toast's words for every fetch): with the fact «${pR.error}», the server's kept as said; without it the held sentence`);
    const UTred = built(() => anchored(UT, `  if (body && typeof body === 'object' && body.code === 'store-blocked' && body.reading && typeof body.reading === 'object') return { ...body, said: body.error, error: t('${EN}') };`, '', "the pass's reading branch"), "the refusal pass without the fact");
    if (UTred) { const rP = passOf(UTred).refusalWords({ ok: false, code: 'store-blocked', error: 'SERVER WORDS', reading: { done: 1, of: 2 } }); ok(rP.error === HELD_EN, `RED (the release's pass): the same answer WITH the fact is worded as a held file — «${rP.error.slice(0, 60)}…»`); } else ok(false, "RED (the release's refusal pass) could not be built — its anchor moved: the control is not there");
    try { e10.stop(); } catch { } try { e10.store.close(); } catch { }
  }
} catch (e) {
  ok(false, 'the suite threw: ' + ((e && e.stack) || e));
}
report();
