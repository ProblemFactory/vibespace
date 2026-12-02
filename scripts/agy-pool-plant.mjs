// THE ANTIGRAVITY POOL's PLANT (B-4373 unit C, lane bl-accounts — 主开发 r7362 (b): «stand-in accounts and readings planted by the
// recipe's own named plant»; r7403 (2): a real-run suite has a FAST TWIN of its setup). ONE recipe, walked twice:
//   · scripts/test-agy-pool-pages-chrome.mjs (heavy) plants it into a scratch hub's data folder before the hub starts, then hands each
//     scene's readings to the hub through the product's own door (the fake agy answers `envelope(...)`, a person's ⋯ Re-check road reads it);
//   · scripts/test-manage-agents.mjs ⑦ (fast) plants it into a scratch data folder in-process and reads the SAME fields: the pool's row
//     (member-bound, both members offered), each scene's envelope through the descriptor's own judge, and the pick each scene must give.
// Google accounts signed in (a stand-in sign-in file — no real login) in PAIRS, each pair a pool listing its two, made by the product's
// own AccountManager (createHomeSubscription / finalizeHomeSubscription / createPool) — nothing written by hand. NOT a test-*.mjs on
// purpose (the tier census would demand a tier), like scratch.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

export const POOL_NAME = 'Team';
export const MEMBERS = Object.freeze([Object.freeze({ key: 'P', name: 'Personal Ultra' }), Object.freeze({ key: 'W', name: 'Work' })]);
/** THE DOOR READS AN ACCOUNT ONCE A MINUTE (src/server/cli-usage-door.js PACE_MS, for every caller — a person's press too: the release's
 *  rule, 主开发 r7871): a scene whose readings differ from those already read reads them on a PAIR of accounts the door has not read yet.
 *  The scenes are separated by WHICH accounts the door has read, never by a wait (r7868 — on a fast machine the scenes are less than a
 *  minute apart). Pair 0 is «Team» (Personal Ultra, Work); each later pair is its own pool, its pool and accounts named with its mark. */
export const PAIRS = Object.freeze([
  Object.freeze({ pool: POOL_NAME, mark: '' }),
  Object.freeze({ pool: POOL_NAME + ' B', mark: ' B' }),
  Object.freeze({ pool: POOL_NAME + ' C', mark: ' C' }),
]);
/** member `key`'s account name in pair `pair` */
export const memberName = (key, pair = 0) => MEMBERS.find((m) => m.key === key).name + PAIRS[pair].mark;
export const GEMINI = 'Gemini Models';
export const CLAUDE_GPT = 'Claude and GPT models';
export const GEMINI_MODEL = 'gemini-4-argon-high';

/** THE PLANT: every pair's two accounts signed in and its pool listing them (PAIRS), in `dataDir` (the caller has set HOME to the home
 *  the hub will run with). Its writes are on disk when the promise answers (the store writer's own `persisted`).
 *  → { am, ids: { P, W, pool (pair 0's), pairs: [{ P, W, pool }, …] } } */
export async function plantAccounts(dataDir) {
  const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
  const AGY = require(path.join(REPO, 'src/harnesses/antigravity.js'));
  fs.mkdirSync(dataDir, { recursive: true });
  const am = new AccountManager({ dataDir });
  const pairs = [];
  for (let i = 0; i < PAIRS.length; i++) {
    const pr = {};
    for (const m of MEMBERS) {
      const g = am.createHomeSubscription('antigravity', { name: memberName(m.key, i) });
      fs.mkdirSync(path.dirname(path.join(g.dir, AGY.TOKEN_REL)), { recursive: true });
      fs.writeFileSync(path.join(g.dir, AGY.TOKEN_REL), 'LOGIN', { mode: 0o600 });   // a stand-in sign-in file: the fake agy asks nothing of it
      am.finalizeHomeSubscription(g.id);
      pr[m.key] = g.id;
    }
    pr.pool = am.createPool({ name: PAIRS[i].pool, backend: 'antigravity', members: MEMBERS.map((m) => pr[m.key]) }).id;
    pairs.push(pr);
  }
  await am.persisted();
  return { am, ids: { ...pairs[0], pairs } };
}

/** One group's two buckets as agy 1.4.3 names them (scripts/fixtures/antigravity-usage-1.4.3.json): the weekly window carries the
 *  scene's numbers — `left` (0..1) and `resetIn` (s from now; below 0 = a reset that has PASSED) — the 5-hour one stands unused. */
function group(name, pre, x, nowMs) {
  const iso = (s) => new Date(nowMs + s * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const left = x && Number.isFinite(x.left) ? x.left : 1, resetIn = x && Number.isFinite(x.resetIn) ? x.resetIn : 3 * 86400;
  return { name, description: `Models within this group: ${name}`, buckets: [
    { id: pre + '-weekly', name: 'Weekly Limit Remaining', window: 'weekly', remaining_fraction: left, reset_time: iso(resetIn) },
    { id: pre + '-5h', name: 'Five Hour Limit Remaining', window: '5h', remaining_fraction: 1, reset_time: iso(4 * 3600) },
  ] };
}

/** THE ENVELOPE agy answers `-p /usage --output-format json` with, in the 1.4.3 capture's shape (no turn: no conversation id, no
 *  turns, no tokens) — `spec` = { gem: {left, resetIn}, cg: {left, resetIn} } (an absent group: unused, its reset in 3 days). */
export function envelope(spec = {}, nowMs = Date.now()) {
  const groups = [group(GEMINI, 'gemini', spec.gem, nowMs), group(CLAUDE_GPT, '3p', spec.cg, nowMs)];
  const response = groups.map((g) => g.buckets.map((b) => `${g.name}\t${b.name}\t${Math.round(b.remaining_fraction * 100)}%\t${b.reset_time}`).join('\n')).join('\n') + '\n';
  return { conversation_id: '', status: 'SUCCESS', response, duration_seconds: 0, num_turns: 0,
    usage: { input_tokens: 0, output_tokens: 0, thinking_tokens: 0, cache_read_tokens: 0, total_tokens: 0 },
    command: { name: 'usage', data: { description: 'Within each group, models share a weekly limit and a 5-hour limit.', groups } } };
}

/** THE FIVE SCENES of the line after a create (r7362 §4), in the order a hub can walk them (the first needs nothing read yet): each its
 *  PAIR (PAIRS — the pool it creates on), its readings per member (null: none read), `readBy` (the scene whose press already read these
 *  same readings on this pair: none pressed again), the model the create names (null: none — judged by the tightest limit) and the pick
 *  it must give. A scene that presses reads a pair no scene before it read (test-manage-agents ⑦ pins it). */
const R_READ = Object.freeze({ P: { gem: { left: 0.7 } }, W: { gem: { left: 0.4 } } });
export const SCENES = Object.freeze([
  Object.freeze({ key: 'unread', pair: 0, model: GEMINI_MODEL, readings: null, want: { basis: 'unread', member: 'P' } }),
  Object.freeze({ key: 'read', pair: 0, model: GEMINI_MODEL, readings: R_READ, want: { basis: 'read', member: 'P', pct: 70 } }),
  Object.freeze({ key: 'tightest', pair: 0, model: null, readings: R_READ, readBy: 'read', want: { basis: 'tightest', member: 'P', pct: 70 } }),
  Object.freeze({ key: 'lifted', pair: 1, model: GEMINI_MODEL, readings: { P: { gem: { left: 0, resetIn: -120 } }, W: { gem: { left: 0, resetIn: 7200 } } }, want: { basis: 'lifted-unread', member: 'P' } }),
  Object.freeze({ key: 'all-at-limit', pair: 2, model: GEMINI_MODEL, readings: { P: { gem: { left: 0, resetIn: 7200 } }, W: { gem: { left: 0, resetIn: 1800 } } }, want: { basis: 'all-at-limit', member: 'W' } }),
]);
