// scripts/lib/paced-wake-world.mjs — THE ONE WORLD of test-paced-wake-retry's two suites (主开发 r11063 / r11130, lane bl-tests-a: the
// split of a row past nine seconds): test-paced-wake-retry (§1 to §6: the pure rules, the four laws, their controls) and
// test-paced-wake-retry-acceptance (§7 to §11: rounds 2 to 6). Every line below is the old suite's own, moved word for word: its check
// (ok and its counts — live bindings, the closing line of each suite reads them — the anchor's judge, the leg that names a throw), the
// modules more than one half reads, the scratch root and its cleanup, the clock's start, the conversations and their names, THE ONE
// PACED RIG (scripts/lib/paced-wake-rig.mjs: its settle takes the park's landing through scripts/lib/park-landing.mjs), the measured
// shapes both halves read (§6's controls and the rounds), and §4's refusing pacer (§8 reads it too). One line changed: REPO climbs one
// more folder (this file stands in scripts/lib). Each suite builds its own scratch root at its load.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir } from '../scratch.mjs';
import { pacedRig } from './paced-wake-rig.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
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
const G = require(path.join(REPO, 'src/channel-groups.js'));
const DELIVER0 = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const AR = require(path.join(REPO, 'src/agent-routes.js'));
const ROOT = scratchDir('pwr');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const T0 = 1_790_000_000_000;
const cidOf = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [A, B, C, D, E, F, H, I, J, K] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(cidOf);
const NAMES = { [A]: 'alpha', [B]: 'beta', [C]: 'gamma', [D]: 'delta', [E]: 'eps', [F]: 'zeta', [H]: 'eta', [I]: 'theta', [J]: 'iota', [K]: 'kappa' };
for (let n = 11; n <= 34; n++) NAMES[cidOf(n)] = 'm' + n;   // the wide legs' members
let seq = 0;

/** the rig: the REAL engine, store, ladder and park; a stub inbox; ONE manual clock for the park, the pace and the records */
const rig = pacedRig({ ROOT, T0, NAMES });   // 主开发 r10825: the ONE rig of the three paced suites (scripts/lib/paced-wake-rig.mjs) — its settle takes the park's landing by construction

/** a leg that throws is a red line by name, never the end of the run (on the base's archive copy the doors do not exist) */
const leg = async (n, fn) => { try { await fn(); } catch (e) { fail++; console.error(`  ✗ leg ${n} threw — ${(e && e.message) || e}`); } };

/** about 1000 characters, its point at the very end (acceptance r1's measured shape) */
const longInstruction = (tag) => `@beta ${'step of the chain: read this whole line before you go on. '.repeat(16)}FINAL-INSTRUCTION-${tag}`;
/** D1's measured shape: a wake in group one, then two long messages in two more groups inside the window */
async function twoLongReports(R) {
  const g1 = await R.group('one', A, [B]);
  const g2 = await R.group('two', A, [B, C]);
  const g3 = await R.group('three', A, [B, D]);
  await R.at(100); await R.say(g1, A, '@beta one');
  await R.at(1100); await R.say(g2, A, longInstruction('TWO'));
  await R.at(2100); await R.say(g3, A, longInstruction('THREE'));
  await R.at(100000);
  const frame = R.posts[1] ? R.posts[1].text : '';
  const rep = await R.turn(B);
  return { frames: R.posts.length, frame, size: Buffer.byteLength(frame), finals: /FINAL-INSTRUCTION-TWO/.test(frame) && /FINAL-INSTRUCTION-THREE/.test(frame), owed: R.owed(B).length, report: rep.text };
}
/** D2's measured shape: the CLI takes the frame and the turn's hook drains while the post sits in its grace */
async function receiptMidPost(name, DELIVER = DELIVER0) {
  let R = null, drained = 0;
  const frames = [];
  R = rig(name, { DELIVER, post: async (peer, text) => { frames.push(text); if (/receipt words/.test(AR.drainStashUnderCap(R.deliver, B, 0, () => { }))) drained++; return { ok: true, phase: 'written' }; } });
  await R.at(100);
  R.deliver.stashFor(B, { source: 'channel-receipt', kind: 'notification', fromName: 'Channels · Outbox', text: 'receipt words', ref: 'p-1', held: { kind: 'notice', why: 'paced' } });
  R.deliver.parkOwedWake(B, { producer: 'stash-wake', key: 'p-1', retryInMs: 25000, spendReason: 'channel-receipt', kind: 'notification', fromName: 'Channels · Outbox', sender: G.OWNER, reason: 'paced', meta: { ref: 'p-1' } });
  await R.at(25100);
  const out = { frames: frames.length, frame: frames[0] || '', drained, words: frames.filter((f) => /receipt words/.test(f)).length + drained, cards: R.cards.filter((c) => /receipt words/.test(String(c.text))).length, left: R.deliver.stashEntries(B).length };
  R.close();
  return out;
}

/** P1's measured shape (leg 72's): 5 groups, 4 owed reports of about 4 KiB; the woken turn's hook lands inside the post's grace */
async function restRidesTheTurn(name, DELIVER = DELIVER0) {
  let R = null, carried = '';
  R = rig(name, { DELIVER, post: async (peer, text) => { R.posts.push({ cid: peer.name, text }); const rep = R.eng.reportsForTurn(B, { budget: 4000 }); carried += rep.text; await R.eng.commitReports(B, rep.marks); return { ok: true, phase: 'written' }; } });
  const gs = [];
  for (const n of ['one', 'two', 'three', 'four', 'five']) gs.push(await R.group(n, A, [B]));
  await R.at(100); await R.say(gs[0], A, '@beta first');
  let at = 1000;
  for (let i = 1; i < 5; i++) for (let k = 0; k < 5; k++) { at += 100; await R.at(at); await R.say(gs[i], A, `@beta ${'a long line of the instruction. '.repeat(24)} GROUP-${i}-LINE-${k}`); }
  await R.at(40000);
  const frame = R.posts[1] ? R.posts[1].text : '';
  const inFrame = [1, 2, 3, 4].filter((i) => frame.includes(`GROUP-${i}-LINE-4`));
  const rest = [1, 2, 3, 4].filter((i) => !inFrame.includes(i));
  await R.at(200000);
  const out = { posts: R.posts.length, auths: R.auths.length, frameShown: inFrame.length, rest, carried: rest.length > 0 && rest.every((i) => carried.includes(`GROUP-${i}-LINE-4`)), owed: R.owed(B).length };
  R.close();
  return out;
}

/** P10's measured shape: a wake parked while its group's frame is on the wire, that post missing */
async function twinLeg(name, DELIVER = DELIVER0, more = {}) {   // more: of the rig's options (another engine)
  const R = rig(name, { DELIVER, ...more });
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta UNIQUE-TWO');
  R.answers.push(async () => { await R.say(g, A, '@beta UNIQUE-THREE'); return { ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 }; });
  await R.at(30100);
  const owed = R.owed(B);
  const before = R.posts.length;
  await R.at(200000);
  const frame = R.posts[before] ? R.posts[before].text : '';
  const count = (w) => frame.split(w).length - 1;
  const out = { owed: owed.length, senders: owed[0] ? owed[0].senders.length : 0, frames: R.posts.length - before, two: count('UNIQUE-TWO'), three: count('UNIQUE-THREE'), batch: /held for the wake pace:/.test(frame), left: R.owed(B).length, auths: R.auths.length, notes: R.notes.length };
  R.close();
  return out;
}
const refusing = (R, retryInMs, on = () => { }) => R.deliver.registerWakePacer((sender) => Object.assign(() => { on(); return { reason: 'r', rule: 'the rule', retryInMs }; }, { refund() { }, force: (m) => R.eng.pacerFor(sender).force(m) }));

export { require, REPO, pass, fail, ok, editAnchor, sleep, G, DELIVER0, AR, ROOT, T0, A, B, C, D, E, F, H, I, J, K, NAMES, rig, leg,
  longInstruction, twoLongReports, receiptMidPost, restRidesTheTurn, twinLeg, refusing };
