// scripts/lib/door-budget.mjs — A HEALTHY DISK ON A LOADED TEST MACHINE, ONE TEXT (主开发 r11759, r15177; lane lg-store-writes).
//
// The deliverer's doors that answer at once wait AT_ONCE_MS (500 ms) for the landing of the messages waiting for conversations
// (msg-stash.json) and of the retry park (msg-retry.json), once a spell (src/server/conversation-deliver.js, B-574d SET TWO); a restore
// waits for the hand-over memory (stash-handover.json) under the same bound, and a hand-over's claim and a stamp wait three seconds OFF
// the loop before their post. On a loaded test machine a write of a few KB crosses such a bound (3 to 10 s were read on 2026-12-09): the door then
// answers «not on disk yet», the leg reads the file before the landing, and a leg about ANOTHER fact is red. That is the machine's load,
// never the leg's subject. So a suite that drives the deliverer and reads those files gives the doors ROOM here:
//
//   import './lib/door-budget.mjs';                                   // the process's ONE writer (storeWriter()) — the import is the act
//   const writer = roomyDoors(SWM.create({ workerPath: STAND.path, … }), STAND);   // a writer of the rig's own
//
// A bounded wait for these files ALONE gets RIG_DOOR_MS (at least what it asked). THE PRODUCT's OWN NUMBER STANDS wherever the leg placed
// something: a hold, a rate or a dying thread of the stand-in (scripts/fixtures/store-stand-writer.cjs — read from its switches at each
// call), or a wait shorter than a second that a leg asked itself. Nothing else of the writer changes. The bound itself is judged where it
// is the subject: test-delivery-short-waits (writers of its own, never handed to this file).
// THE CLASS's CENSUS stands in test-notify-retry-landing: a suite that makes a deliverer and names either file without this helper (its own
// import, or a lib module's) is NAMED, unless it says why it needs none («door-budget: none — <why>»).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export const RIG_DOOR_MS = 10_000;
/** a wait a LEG asked itself is shorter than this: its own, never raised (the product's are 500 ms on the loop, 3 s and more off it) */
const LEG_MS = 1000;
const FILES = new Set(['msg-stash.json', 'msg-retry.json', 'stash-handover.json']);
/** the calls given room, and those left with the product's number because the leg placed something */
export const doorStats = { roomy: 0, placed: 0 };

const mine = (names) => Array.isArray(names) && names.length > 0 && names.every((f) => FILES.has(path.basename(String(f))));
/** something placed on the stand-in's storage NOW: its switches are files beside its thread's script */
export const placedOn = (stand) => { try { return fs.readdirSync(path.dirname(stand.path)).some((f) => /^(?:hold|rate|die|dieafter)-/.test(f)); } catch { return false; } };

const done = new WeakSet();
/** a writer whose doors for the deliverer's files get room → the SAME writer */
export function roomyDoors(W, stand = null) {
  if (!W || done.has(W)) return W;
  done.add(W);
  const flushSync = W.flushSync, durable = W.durable;
  const roomy = (names) => { if (!mine(names)) return false; if (stand && placedOn(stand)) { doorStats.placed++; return false; } doorStats.roomy++; return true; };
  W.flushSync = (names, o) => (o && Number(o.budgetMs) > 0 && roomy(names) ? flushSync(names, { ...o, budgetMs: Math.max(Number(o.budgetMs), RIG_DOOR_MS) }) : flushSync(names, o));
  W.durable = (file, o) => (o && Number(o.timeoutMs) >= LEG_MS && roomy([file]) ? durable(file, { ...o, timeoutMs: Math.max(Number(o.timeoutMs), RIG_DOOR_MS) }) : durable(file, o));
  return W;
}

roomyDoors(require(path.join(REPO, 'src/store-writer.js')).storeWriter());
