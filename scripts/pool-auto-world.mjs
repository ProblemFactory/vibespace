// pool-auto-world.mjs — THE ONE WORLD of test-pool-auto's three suites (B-7e49, 主开发 r11308; lane bl-tests-a, 2026-12-11):
// test-pool-auto (the pure model, the projection, manual priority, the spare lane, the pin on the real engine and route) and
// test-pool-auto-members (a lapsed subscription, the provider, pool-silent-members r2, B-4373 unit B, the armed card); since 2026-12-24
// test-pool-auto-bound (B-4373 unit A, the member-bound pool, and its move at a limit), out of -members.
// Every line below is test-pool-auto's own, moved word for word: the requires of its head, ck and its counts (live bindings:
// each suite's last line reads them), the two anchor judges, the clock (NOW, H, D) and the three helpers both halves read
// (acct, members, run). Each suite keeps its own scratch import FIRST (B-ba47) and imports this after it.
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { waitEverySave } = require('./lib/accounts-landed.cjs');   // B-574d unit 1 (a): accounts.json is the store writer's — each save waited for (the suite's thread)
const { bucketRemaining, accountRemaining, weeklyDeadline, decidePoolSwitch, poolBlockedNotice, classifyAuthFailure, conversationDisplayName } = require(path.resolve('src/account-pool-auto.js'));

let pass = 0, fail = 0;
const ck = (n, c, d) => { if (typeof c !== 'boolean') throw new TypeError(`ck: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n); if (d !== undefined) console.log('    ' + String(d).slice(0, 800)); } };   // r8941 (3): a red says its detail (the third argument)
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ck(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
// B-0d3e: a red control's anchor judged BY NAME — `n` = its count in the file; any count but one is a red row naming the anchor
// and the file (the helper then answers { hit: false }: the caller's «… hits once» row reds too, nothing crashes)
const okAnchor = (n, tag, file, from) => { if (n !== 1) ck(`ANCHOR (${tag}, ${file}): ${JSON.stringify(from).slice(0, 100)} — found ${n} times, one meant: the mutant builds nothing`, false); return n === 1; };

const NOW = 1800000000; // unix seconds
const H = 3600, D = 86400;
const acct = (u7, resetIn, { u5 = 0, r5 = NOW + 1800, uf = null } = {}) => ({
  fiveHour: { utilization: u5, resetsAt: r5 },
  sevenDay: { utilization: u7, resetsAt: NOW + resetIn },
  scopedWeekly: uf == null ? [] : [{ name: 'Fable', utilization: uf, resetsAt: NOW + resetIn }], // same reset (user fact, cache-verified)
});
const members = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }];
const run = (caches, opts = {}) => decidePoolSwitch({ currentId: 'a', members, readCache: (id) => caches[id] ?? null, nowSec: NOW, ...opts });

export { require, waitEverySave, bucketRemaining, accountRemaining, weeklyDeadline, decidePoolSwitch, poolBlockedNotice, classifyAuthFailure, conversationDisplayName, pass, fail, ck, editAnchor, okAnchor, NOW, H, D, acct, members, run };
