#!/usr/bin/env node
// THE CHANNELS ENGINE's START LEAVES EACH ACCOUNT's BOOT RE-JUDGE TO A TURN OF ITS OWN (B-f37d A2, lane hub-loop-stalls, 主开发 r6924).
// Measure 5 (the kit's machine 1, cf3635e23): start() was ONE turn of 377 ms at 198 043 rows and 529 ms at 1.5x, and the accounts'
// re-judge was 222 / 324 ms of it — each account's re-judge opens with a size probe that walks the WHOLE index (a for…in over every
// row), once an account. Now each account's re-judge is a boot step of its own («caps-rejudge <account>», the boot trace's name), in a
// loop turn of its own after start()'s (src/server/loop-turns.js); nothing else of the start moves.
//   ① start() walks the index for NO account's re-judge in its own turn; each account's re-judge is its own step, each in a loop turn of
//     its own (the suite's own turn counter), never inside start(); the verdicts persisted are the release's, row for row (parity)
//   ② RED: the release's start — no step of its own, every account's re-judge begun inside start()'s own turn (its head, the index's
//     count since r12087 / r12088, read there once an account; the walk that head was is gone with the count)
//   ③ RED: the re-judge moved whole into ONE turn apart — the four steps share one turn
//   ④ a stop before the turns: no account's re-judge runs after it
// The time each account takes is read at the channels scale by test-boot-loop-hold (heavy): a fast suite bounds no clock.
// Run: node scripts/test-channels-start-turns.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const LT = require(path.join(REPO, 'src/server/loop-turns.js'));   // the ONE queue (a copy of the engine requires the same file)
const M = mutantCopies('channels-start-turns', REPO);
const { ok, report } = checker();
const ROOT = scratch('channels-start-turns');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const quiet = { log() { }, info() { }, warn() { }, error() { } };
const T = Date.UTC(2026, 11, 1, 8, 0, 0), H = 3600e3;
const ACCTS = ['mail', 'chat-a', 'chat-b', 'chat-c'], ROWS = 120;
async function until(what, cond, ms = 8000) {
  const a = Date.now();
  while (!cond()) { if (Date.now() - a > ms) throw new Error(`waited ${ms} ms for ${what} — it never happened`); await new Promise((r) => setTimeout(r, 2)); }
}
/** every job the boot asked of the loop-turns queue before now has run: a job of the suite's own, asked last, runs after them */
const queueDrained = () => new Promise((r) => LT.turn(r));
const mkEng = (EM, dataDir, bootStep = null) => EM.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, now: () => T, log: quiet, liveSessions: () => [], censusTimer: () => ({ cancel() {} }), walk: { syncRows: 1e9 }, ...(bootStep ? { bootStep } : {}) });

// THE STAND-IN: four accounts whose credential changed at T (lastAuthAt), every row's verdict judged an hour before — each account is
// re-judged at the boot (through the store's own doors)
const TPL = path.join(ROOT, 'tpl');
{
  fs.mkdirSync(path.join(TPL, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(TPL, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: ACCTS.map((id) => ({ id, kind: 'fake-poll', label: id, enabled: false, options: {}, state: {}, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, lastAuthAt: T })) }));
  const e0 = mkEng(ENG, TPL);
  const ix = e0.store.index;
  await ix.update(() => { for (const a of ACCTS) for (let i = 0; i < ROWS; i++) Object.assign(ix.entry(a, `m-${i}`), { title: `Thread ${i}`, kind: 'dm', lastAt: T - i * H, unread: 0, convCaps: { at: T - H, read: 'yes', sendAs: ['user'], why: null } }); });
  ix.flush();
  try { await e0.store.close?.(); } catch { }
  try { e0.stop(); } catch { }
}
const copyOf = (name) => { const d = path.join(ROOT, name); fs.cpSync(TPL, d, { recursive: true }); return d; };
const capsOf = (e) => JSON.stringify(Object.entries(e.store.index.live()).map(([k, en]) => [k, en.convCaps]));
const rejudgedRows = (e) => Object.values(e.store.index.live()).filter((en) => en && en.convCaps && en.convCaps.rejudged).length;

/** ONE BOOT of an engine (the tree's or a copy): the re-judge steps it names (each with the loop turn it ran in and whether start()
 *  was still running), the index walks made inside start()'s own turn, and the verdicts once every account's re-judge landed */
async function bootOf(EM, tag, { stopAfterStart = false } = {}) {
  let turn = 0, spinning = true;
  const spin = () => { turn++; if (spinning) setImmediate(spin); };   // one count a loop turn (the check phase runs once a turn)
  spin();
  let inStart = false, walks = 0, heads = 0;
  const steps = [];
  const e = mkEng(EM, copyOf(tag), (name, fn) => { steps.push({ name, turn, inStart }); return fn(); });
  const ids = e.adapterRecords().adapters.map((r) => r.id);   // the stand-in's four and the engine's own built-in records (each re-judged at the boot)
  const ix = e.store.index, rows0 = ix.rows;
  ix.rows = function (...a) { if (inStart) walks++; return rows0.apply(this, a); };   // a walk of the whole index, counted in start()'s turn
  const count0 = ix.count;   // a re-judge's head (r12087 / r12088: the index's own count, read first) — counted in start()'s turn
  if (typeof count0 === 'function') ix.count = function (...a) { if (inStart) heads++; return count0.apply(this, a); };
  inStart = true;
  try { e.start(); } finally { inStart = false; }
  const turnAtStart = turn;
  if (stopAfterStart) e.stop();
  await queueDrained();
  const re = steps.filter((s) => s.name.startsWith('caps-rejudge'));
  let landed = !stopAfterStart;
  if (!stopAfterStart) { try { await until('every account\'s boot re-judge to land', () => rejudgedRows(e) === ACCTS.length * ROWS); } catch { landed = false; } }
  const caps = capsOf(e), rejudged = rejudgedRows(e);
  spinning = false;
  try { if (!stopAfterStart) e.stop(); } catch { }
  return { re, walks, heads, turnAtStart, landed, caps, rejudged, ids, names: steps.map((s) => s.name) };
}

const NEW = "    for (const rec of adapterRecords().adapters.slice()) loopTurn(() => { if (stopped) return; bootStep(`caps-rejudge ${rec.id}`, () => { rejudgeConvCaps(rec, 'boot').catch(() => {}); }); });";
const SRC = engineSource(REPO);

console.log('① each account\'s boot re-judge: a step of its own, a loop turn of its own, after start()');
const cure = await bootOf(ENG, 'cure');
const turns = new Set(cure.re.map((s) => s.turn));
ok(ACCTS.every((a) => cure.ids.includes(a)) && cure.re.length === cure.ids.length && cure.re.map((s) => s.name).join(',') === cure.ids.map((a) => `caps-rejudge ${a}`).join(','),
  `EACH ACCOUNT's RE-JUDGE IS A BOOT STEP OF ITS OWN: ${cure.re.length} steps (the stand-in's four and the engine's own ${cure.ids.filter((a) => !ACCTS.includes(a)).join(', ') || 'none'}), «caps-rejudge <account>», in the records' order`, cure.names);
ok(cure.re.every((s) => !s.inStart && s.turn > cure.turnAtStart) && turns.size === cure.ids.length,
  `…NONE INSIDE start(), EACH IN A LOOP TURN OF ITS OWN (turns ${[...turns].join(', ')}; start() ended in turn ${cure.turnAtStart})`, cure.re);
ok(cure.landed && cure.rejudged === ACCTS.length * ROWS, `…and every verdict re-judged once its turn came (${cure.rejudged} of ${ACCTS.length * ROWS} rows)`, cure.rejudged);

console.log('② RED: the release\'s start (every account re-judged inside start()\'s own turn)');
const relEM = M.load('src/server/channels-engine.js', anchored(SRC, NEW, "    for (const rec of adapterRecords().adapters) rejudgeConvCaps(rec, 'boot').catch(() => {});", 'the release start'), 'release-start');   // stale-pins: kept — the release's start, planted back as the RED
const rel = await bootOf(relEM, 'release');
ok(rel.re.length === 0 && rel.heads - cure.heads === cure.ids.length,
  `RED (the release's start, 43d894031): no step of its own, and ${rel.heads - cure.heads} more re-judges begun inside start()'s own turn — one per account, each its head read there (${rel.heads} there, ${cure.heads} after the cure; since the caps re-judge unit, r12087 / r12088, that head is the index's count, no walk) — the legs of ① go red`, { judged: 'the re-judges\' heads read inside start()\'s own turn (the index\'s count), one per account', heads: { release: rel.heads, cure: cure.heads, accounts: cure.ids.length }, steps: rel.re });   // 主开发 r12123: the detail prints what the leg judges
ok(rel.landed && rel.caps === cure.caps, 'PARITY: the verdicts persisted after the turns are the release\'s, row for row');

console.log('③ RED: the re-judge moved whole into ONE turn apart');
const oneEM = M.load('src/server/channels-engine.js', anchored(SRC, NEW, "    loopTurn(() => { if (stopped) return; for (const rec of adapterRecords().adapters.slice()) bootStep(`caps-rejudge ${rec.id}`, () => { rejudgeConvCaps(rec, 'boot').catch(() => {}); }); });", 'one turn for every account'), 'one-turn');
const one = await bootOf(oneEM, 'one-turn');
ok(one.re.length === cure.ids.length && new Set(one.re.map((s) => s.turn)).size === 1,
  `RED (every account's re-judge in ONE turn after start()): ${one.re.length} steps share ${new Set(one.re.map((s) => s.turn)).size} turn — at 1.5x of the measured rows that turn held 324 ms (measure 5); the leg of ① goes red`, one.re);

console.log('④ a stop before the turns');
const stopped = await bootOf(ENG, 'stopped', { stopAfterStart: true });
ok(stopped.re.length === 0 && stopped.rejudged === 0, `A STOP BEFORE THE TURNS: no account's re-judge runs after it (${stopped.re.length} steps, ${stopped.rejudged} rows re-judged)`, stopped);

report();
