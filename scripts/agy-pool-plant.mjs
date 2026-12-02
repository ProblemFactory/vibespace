// THE ANTIGRAVITY POOL's PLANT (B-4373 unit C, lane bl-accounts — 主开发 r7362 (b): «stand-in accounts and readings planted by the
// recipe's own named plant»; r7403 (2): a real-run suite has a FAST TWIN of its setup). ONE recipe, walked twice:
//   · scripts/test-agy-pool-pages-chrome.mjs (heavy) plants it into a scratch hub's data folder before the hub starts, then hands each
//     scene's readings to the hub through the product's own door (the fake agy answers `envelope(...)`, a person's ⋯ Re-check road reads it);
//   · scripts/test-manage-agents.mjs ⑦ (fast) plants it into a scratch data folder in-process and reads the SAME fields: the pool's row
//     (member-bound, both members offered), each scene's envelope through the descriptor's own judge, and the pick each scene must give.
// Two Google accounts signed in (a stand-in sign-in file — no real login) and a pool «Team» listing both, made by the product's own
// AccountManager (createHomeSubscription / finalizeHomeSubscription / createPool) — nothing written by hand. NOT a test-*.mjs on purpose
// (the tier census would demand a tier), like scratch.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

export const POOL_NAME = 'Team';
export const MEMBERS = Object.freeze([Object.freeze({ key: 'P', name: 'Personal Ultra' }), Object.freeze({ key: 'W', name: 'Work' })]);
export const GEMINI = 'Gemini Models';
export const CLAUDE_GPT = 'Claude and GPT models';
export const GEMINI_MODEL = 'gemini-4-argon-high';

/** THE PLANT: the two accounts signed in and the pool, in `dataDir` (the caller has set HOME to the home the hub will run with). Its
 *  writes are on disk when the promise answers (the store writer's own `persisted`). → { am, ids: { P, W, pool } } */
export async function plantAccounts(dataDir) {
  const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
  const AGY = require(path.join(REPO, 'src/harnesses/antigravity.js'));
  fs.mkdirSync(dataDir, { recursive: true });
  const am = new AccountManager({ dataDir });
  const ids = {};
  for (const m of MEMBERS) {
    const g = am.createHomeSubscription('antigravity', { name: m.name });
    fs.mkdirSync(path.dirname(path.join(g.dir, AGY.TOKEN_REL)), { recursive: true });
    fs.writeFileSync(path.join(g.dir, AGY.TOKEN_REL), 'LOGIN', { mode: 0o600 });   // a stand-in sign-in file: the fake agy asks nothing of it
    am.finalizeHomeSubscription(g.id);
    ids[m.key] = g.id;
  }
  ids.pool = am.createPool({ name: POOL_NAME, backend: 'antigravity' }).id;
  await am.persisted();
  return { am, ids };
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
 *  readings per member (null: none read), the model the create names (null: none — judged by the tightest limit) and the pick it must
 *  give. */
export const SCENES = Object.freeze([
  Object.freeze({ key: 'unread', model: GEMINI_MODEL, readings: null, want: { basis: 'unread', member: 'P' } }),
  Object.freeze({ key: 'read', model: GEMINI_MODEL, readings: { P: { gem: { left: 0.7 } }, W: { gem: { left: 0.4 } } }, want: { basis: 'read', member: 'P', pct: 70 } }),
  Object.freeze({ key: 'tightest', model: null, readings: { P: { gem: { left: 0.7 } }, W: { gem: { left: 0.4 } } }, want: { basis: 'tightest', member: 'P', pct: 70 } }),
  Object.freeze({ key: 'lifted', model: GEMINI_MODEL, readings: { P: { gem: { left: 0, resetIn: -120 } }, W: { gem: { left: 0, resetIn: 7200 } } }, want: { basis: 'lifted-unread', member: 'P' } }),
  Object.freeze({ key: 'all-at-limit', model: GEMINI_MODEL, readings: { P: { gem: { left: 0, resetIn: 7200 } }, W: { gem: { left: 0, resetIn: 1800 } } }, want: { basis: 'all-at-limit', member: 'W' } }),
]);
