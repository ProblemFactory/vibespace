/**
 * UsageHistory — a PERMANENT, append-only ledger of per-request token usage,
 * mined from Claude Code's own JSONL transcripts (the same file for terminal
 * AND chat sessions, so coverage is mode-independent).
 *
 * WHY a separate ledger: the CLI's transcripts get rotated/deleted; this ledger
 * keeps the atomic facts forever so ANY future analysis is just a read. Each
 * line is one API REQUEST (deduped by requestId — a single request appears on
 * 2-3 JSONL records with identical usage; summing raw records double-counts).
 *
 * Incremental: per-file {offset,lastRid} cursor → only new bytes are parsed, so
 * scanning stays O(new data) even across hundreds of MB of history.
 *
 * Attribution: the JSONL basename is the immutable session id; session-meta maps
 * it to account/mode/host. cwd comes from the record itself.
 */
const fs = require('fs');
const path = require('path');
const { renameSynced, renameSyncedAsync } = require('./fd-close.js');   // B-574d «usage-ledger-repairs» (lane nl-migrations): the one synced replace
const os = require('os');
const crypto = require('crypto');
const { ledgerKeyOf } = require('./backend-caps.js'); // PURE: whose row of the ledger an event is (an account, or a program's own sign-in on one machine)
const { maskDefaultKeyName } = require('./key-names.js'); // PURE (B-ba7d): a stored name in the old default «API key …<tail>» shape → «API key»
const { runUsageWalk } = require('./usage-walker.js');
const { timedSync } = require('./timed-sync.js'); // PURE: the store-write clock (design 011 lane 1, store-timing)
const CB = require('./cache-bounds.js'); // PURE: the ledger's hot window + byte ceiling + the cold columns (B-9428)
const { coldRows, readLineAt, readLineAtSync, readPlacesAsync, verified: verifiedRow } = require('./usage-cold-walk.js'); // the ledger rows read where they live, verified (B-9428 r2/r3)
const { Worker, isMainThread } = require('worker_threads');
const v8 = require('v8');
const { trackWorker } = require('./worker-memory.js');
const SR = require('./store-read.js');
const HOLD = require('./store-read-hold.js');   // B-f276's family (主开发 r3145 unit 2 + r3181, lane bl-ci): pricing.json under the store-read law
// THE PERSON'S EDITED PRICES HOLD (code 503 prices_unread): the release read ANY failure of pricing.json as «none» and the START
// wrote the defaults back over the file — the person's edited tier prices, discounts and tier overrides gone. Held, nothing is
// written over it, a save is refused by name, the export's table and a price row a person is SHOWN are null (never the defaults
// passed off as theirs), and the roads no person reads as theirs (the live estimate, the pool, the anchors' sums) keep pricing at
// VibeSpace's defaults (r3181 (a)) while the anchors record no NEW anchor (their stored cost would be a default dollar figure).
// Read again off the loop on the helper's ladder; the lift prices at the person's table at once. Torn bytes: kept aside once, then
// the defaults are written as on a first start (r3181: never held until the person sets prices) and the page says where they are.
const PRICES_UNREAD = 'prices_unread';
const PRICES_SETTLE_MS = 10000;   // r4125: the bound of a wait for the prices' first settle, off the loop (the helper's own reads keep their bounds inside it)
const PRICING_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const pricesWords = (h) => `VibeSpace cannot read your edited prices right now (${(h && h.code) || 'unreadable'}) — nothing is written over them, and costs are not shown as yours until they read. VibeSpace reads them again by itself every few minutes.`;
const { isThirdPartyAccount } = require('./provider-ids.js'); // PURE (B-d578 P1-b): a `pv-` id that names a third-party provider's record
// ONE SPELLING of a row's (or a cell's) billing bucket and its machine login's name — aggregate's keyOf and the cells' fold
// (B-360d unit 1: the cells must give the row fold's labels; test-architecture §78 counts the harness branches)
const billingKeyOf = (x) => (isThirdPartyAccount(x.acct) ? 'provider' /* B-d578 P1-b: a provider's record — its own billing row, whatever the row stored */ : x.atype === 'api' ? 'api-key' : x.atype === 'subscription' ? 'subscription' : x.atype === 'codex-subscription' ? 'chatgpt' : x.atype === 'host' ? 'remote-host' : (x.acct ? 'unknown-account' : (x.be === 'codex' ? 'codex-cli-login' : 'cli-global-login')));
const loginNameOf = (x) => (x.be === 'codex' ? 'Codex CLI login' : 'Claude CLI login');
/** WHOSE FOLDER a row (or a cell) was done in (the person's question of 2027-01-01 at «By project»: what is this?): a path alone names a folder of this machine; of another one it goes with that one's id, for one path on two machines is two folders */
const elsewhere = (x) => !!x.host && x.host !== 'local';
const projectKeyOf = (x) => (x.cwd ? (elsewhere(x) ? `${x.host}:${x.cwd}` : x.cwd) : 'unknown');
/** …and what another machine is called NOW (`nameOf(id)`: the hub's own list of them; one that is not in it any more keeps what its rows say), laid on an answer: on its own row, and before each folder that is on it. The answer may be kept by somebody: a new one */
function machinesSaid(answer, nameOf) {
  const g = answer && answer.groups; if (!g || !(g.host || []).some((r) => r.key !== 'local')) return answer;
  const was = new Map(g.host.map((r) => [r.key, r.name])), called = (id) => { let n = null; try { n = nameOf(id); } catch { /* the list cannot be read now */ } return n || was.get(id) || id; };
  return { ...answer, groups: { ...g, host: g.host.map((r) => (r.key === 'local' ? r : { ...r, name: called(r.key) })), project: (g.project || []).map((r) => (r.host ? { ...r, name: `${called(r.host)} · ${r.path}` } : r)) } };
}
// (two programs' own sign-ins on one paired machine are two rows of the ledger, row B-6631: the second one's name says the program)
const ownThere = (x, name) => (ledgerKeyOf(x) === x.acct ? name : `${name} (${x.be[0].toUpperCase()}${x.be.slice(1)})`);
const CELLS_MAX_BYTES = 160 * 1048576, REMOTE_ID_BYTES = 72, REMOTE_IDS_MAX_BYTES = 360 * 1048576;   // B-360d unit 1 (law 11): the census ceilings of the cells and the remote id sets
const CELL_UNPRICED = Object.freeze({ unpriced: true });
const ATTRIB_AGAIN_MS = 5000;    // the attribution log after a read that failed: asked again at the first ask this much later
const TEAM_SLOTS_MAX = 256, TEAM_SLOT_ROWS_MAX = 20000;   // the old quarter-hours that a team's coming in or going out cuts, kept once they were read
const SLOT_ROWS_BATCH = 20000;   // B-cdad: the cold rows of straddling slots read in one pass (one open a shard), at most   // B-d578 P1-b in the cells: a cell whose model has NO price (priceUnknown) — counted apart, never $0
const { UsageCells, SLOT_MS: CELL_SLOT_MS, KEYS: CELL_KEYS, VALS: CELL_VALS } = require('./usage-cells.js'); // PURE (B-360d unit 1): the Usage window's facts as packed counts, built where a row is taken
const { timesOf, isFast } = require('./fast-mode.js'); // PURE: fast mode is part of the model's name in a row, and has its own price
const TEAMS = require('./usage-teams.js'); // PURE: a team is one row where the usage is shown by conversation
const { daysOf } = require('./zone-days.js'); // PURE (row B-6631 unit 4): the days, hours and weekdays of ONE zone
const CP = require('./catalog-pricing.js'); // PURE: the price table's three sources — shipped, the installed Claude Code's catalog, the person (lane cli-update-needs-nothing)
const EH = require('./server/exit-hook.js'); // THE exit hook: a fold worker asleep in a read is never joined (lane usage-fold-worker-exit-hook)

// API-equivalent prices, USD per MILLION tokens. Subscription sessions don't
// actually cost this — it's shown as a reference ("what this would cost on the
// API"). Official Anthropic pricing per platform.claude.com/docs/.../pricing,
// as of 2026-07-09 (researched + cross-verified). Tier matched by substring of
// the model id, LONGEST key first — so every retired generation that a newer
// family key would also match carries its own exact key (Opus 4/4.1/3, Haiku
// 3/3.5, Mythos Preview below): without one it silently borrowed the newer
// generation's price. Editable at data/usage-history/pricing.json.
// round 4 (true words 6): a re-walk over a COLD ledger reads the tails of the shards it appends to — at least 256 KB, twice
// what it appends, at most 4 MB a shard (the rows a killed walk appended are the last ones)
const TAIL_DEDUP_MIN = 256 * 1024, TAIL_DEDUP_MAX = 4 * 1024 * 1024;
// r10634 (9) (lane hub-loop-stalls): THE COMMIT IN SLICES — a walk's rows go to their shards at most COMMIT_SLICE_BYTES a turn,
// and COMMIT_MARK keeps, before the first slice, each shard's size and inode since the cursors last landed (_walkAndAppend)
const COMMIT_SLICE_BYTES = 1024 * 1024, COMMIT_MARK = 'commit-unlanded.json', COMMIT_MARK_V = 1;
const WALK_WAIT_MS = 60e3;   // a walk still waiting for the disk past this says so once (`_walkWait`, 主开发 r15237 (4))
const WALK_ASK_MS = 5e3;     // a message's cost waits for the walk in flight this long, then answers from the ledger as it stands (B-54e3, 主开发 r15941 (3))
const WALK_FIGURES_MS = 20e3;   // the Usage window's whole figures wait for it this long, then they are told as of the last walk that ended (B-54e3, 主开发 r16052)
const WALK_FRESH_MS = 180e3;   // the ledger holds «the newest usage» when the last walk that ended well BEGAN no longer ago than this (`walkTold`)
const WALK_STANDS_MS = 10e3;    // one call of the walk out this long: a page is told that the disk does not answer (`walkState`)
const { readExact } = require('./read-exact.js');
const DEFAULT_PRICING = {
  // Fable 5 — $10/$50 (2× Opus; Mythos-class). NOTE: Fable uses a newer tokenizer
  // (~30% more tokens per unit of English text), so effective $/word is higher.
  fable:  { input: 10, output: 50, cacheWrite5m: 12.5, cacheWrite1h: 20, cacheRead: 1.0 },
  // Fable 5.1 / Mythos 5.1 (2026-09): cache HITS are 0.025× base input = $0.25/MTok
  // (every other model is 0.1×). The matcher prefers the LONGEST key, so
  // 'claude-fable-5-1' lands here and 'claude-fable-5' stays on `fable`. On this
  // instance the stale $1 cache-read rate overstated seven days of Fable by 38 %
  // (the main session is cache-heavy) — the owner asked "is Opus really cheaper".
  'fable-5-1': { input: 10, output: 50, cacheWrite5m: 12.5, cacheWrite1h: 20, cacheRead: 0.25 },
  // Fable 5.2 / Mythos 5.2 (2026-11-09, lane fable-52-cli-321): $8/$40, cache write 5m $10 / 1h $16, cache hit $0.20
  // (0.025× base) — claude.com/pricing and platform.claude.com/docs/en/about-claude/pricing read 2026-11-09, the
  // same as CLI 2.1.321's catalog tier `tier_8_40_cache_read_0_20`. Without these keys 'claude-fable-5-2' matched
  // only `fable` (Fable 5: +25 % on input / output / cache writes, 5× on cache hits) and 'claude-mythos-5-2' only
  // `mythos`. Longest key wins: '…-5-2' and '…-5-2[1m]' land here, 5-1 and 5 keep theirs. Fast mode (2×, $16/$80)
  // needs no row: a fast request's model is booked with «-fast» behind it and costs the row twice (src/fast-mode.js).
  'fable-5-2': { input: 8, output: 40, cacheWrite5m: 10, cacheWrite1h: 16, cacheRead: 0.2 },
  // Mythos 5 / Mythos 5.1 (2026-09-22): the installed CLI 2.1.280's catalog prices
  // `claude-mythos-5` at `tier_10_50` and `claude-mythos-5-1` at
  // `tier_10_50_cache_read_0_25` — the SAME two tiers as Fable 5 / Fable 5.1 ($10/$50,
  // cache write 5m $12.5 / 1h $20, cache hit $1 vs $0.25). No key matched either id,
  // so both fell to `_default` ($3/$15 — a Mythos turn priced at under a third of its
  // list cost). Longest key wins: 'claude-mythos-5-1' lands on `mythos-5-1`,
  // 'claude-mythos-5' on `mythos`; the fable ids never contain either key.
  mythos: { input: 10, output: 50, cacheWrite5m: 12.5, cacheWrite1h: 20, cacheRead: 1.0 },
  // Mythos Preview (Glasswing, deprecated 2026-06-09): $25/$125 per
  // anthropic.com/glasswing (2026-10-02); no cache row is published — the cache
  // rates are the general 1.25× / 2× / 0.1× multipliers. 'mythos' alone priced it at $10/$50.
  'mythos-preview': { input: 25, output: 125, cacheWrite5m: 31.25, cacheWrite1h: 50, cacheRead: 2.5 },
  'mythos-5-1': { input: 10, output: 50, cacheWrite5m: 12.5, cacheWrite1h: 20, cacheRead: 0.25 },
  'mythos-5-2': { input: 8, output: 40, cacheWrite5m: 10, cacheWrite1h: 16, cacheRead: 0.2 },   // Fable 5.2's tier (above)
  // Opus 5.5 (2026-09-22): the installed CLI 2.1.280's model catalog prices
  // `claude-opus-5-5` at its tier `tier_4_20_cache_read_0_20` = $4/$20, cache
  // write 5m $5 / 1h $8, cache hit $0.20 — and 2.1.280 resolves the `opus` /
  // `opus[1m]` aliases to it. Without this key every Opus 5.5 turn fell to the
  // `opus` row below (+25 % on input/output, 2.5× on cache reads); on the one
  // measured result this row reproduces the CLI's own list cost exactly. Longest
  // key wins, so 'claude-opus-5-5[1m]' lands here while 'claude-opus-5' and
  // 'claude-opus-4-8' stay on `opus`.
  'opus-5-5': { input: 4, output: 20, cacheWrite5m: 5, cacheWrite1h: 8, cacheRead: 0.2 },
  opus:   { input: 5,  output: 25, cacheWrite5m: 6.25, cacheWrite1h: 10, cacheRead: 0.5 },  // Opus 4.5–4.8 and Opus 5 (the catalog's tier_5_25)
  // Opus 4 / 4.1 / 3 (retired except on Bedrock / Google Cloud): $15/$75, the
  // CLI catalog's tier_15_75 for claude-opus-4-0 / -4-1; platform.claude.com
  // pricing 2026-10-02 (Opus 3's 1h write = the 2× rule). 'opus-4-2025' is the
  // dated Opus 4 id (claude-opus-4-20250514 — not claude-opus-4-5-2025…),
  // 'opus-4@' its Vertex spelling. Without them `opus` charged a third.
  'opus-4-1':    { input: 15, output: 75, cacheWrite5m: 18.75, cacheWrite1h: 30, cacheRead: 1.5 },
  'opus-4-0':    { input: 15, output: 75, cacheWrite5m: 18.75, cacheWrite1h: 30, cacheRead: 1.5 },
  'opus-4-2025': { input: 15, output: 75, cacheWrite5m: 18.75, cacheWrite1h: 30, cacheRead: 1.5 },
  'opus-4@':     { input: 15, output: 75, cacheWrite5m: 18.75, cacheWrite1h: 30, cacheRead: 1.5 },
  '3-opus':      { input: 15, output: 75, cacheWrite5m: 18.75, cacheWrite1h: 30, cacheRead: 1.5 },
  sonnet: { input: 3,  output: 15, cacheWrite5m: 3.75, cacheWrite1h: 6,  cacheRead: 0.3 },  // Sonnet 4.x
  'sonnet-5': { input: 2, output: 10, cacheWrite5m: 2.5, cacheWrite1h: 4, cacheRead: 0.2 },  // Sonnet 5: the $2/$10 launch price became the standard price (the 2026-09-01 increase was cancelled)
  haiku:  { input: 1,  output: 5,  cacheWrite5m: 1.25, cacheWrite1h: 2,  cacheRead: 0.1 },
  // Haiku 3.5 = the catalog's haiku_35; Haiku 3 per anthropic.com/news/claude-3-family
  // + the prompt-caching post (its 1h write = the 2× rule). 'haiku' is Haiku 4.5.
  '3-5-haiku': { input: 0.8,  output: 4,    cacheWrite5m: 1,   cacheWrite1h: 1.6, cacheRead: 0.08 },
  '3-haiku':   { input: 0.25, output: 1.25, cacheWrite5m: 0.3, cacheWrite1h: 0.5, cacheRead: 0.03 },
  // OpenAI (codex). Every gpt-* row is judged against the DATED official table
  // in scripts/fixtures/openai-pricing.json (developers.openai.com/api/docs/pricing
  // + each model page, raw HTML fetched 2026-10-03T04:38Z; test-pricing-openai) —
  // the rows below were stale for weeks with nothing red (gpt-6-astra had no row
  // and fell to `_default` = Sonnet's price: ≈$13K under on this instance).
  // cacheRead = the cached-input rate. cacheWrite5m = the "cache writes" column
  // (GPT-5.6 and later bill writes at 1.25× input; 5.5 and older list none);
  // the walker still stores cw 0 for codex — no rollout here has reported one.
  // `long`: a request whose WHOLE prompt (uncached + cached + cache-write input)
  // exceeds `above` tokens is priced at these rates for ALL its tokens (OpenAI:
  // ">272K input tokens … 2x input and 1.5x output for the full request"); the
  // doubled cached rate is printed only for 6-astra / 5.6-sol, elsewhere it is
  // the "2x input" reading. `earlier`: the rates in force BEFORE a dated price
  // change, oldest first — an event older than an entry's `until` takes it.
  // Both are resolved in ONE place (priceAt) and the shape is closed
  // (PRICE_ROW_FIELDS, enforced by test-pricing-openai).
  // GPT-6.3 Astra and GPT-6.2 Sol (主开发 r15180): the price page's own markdown, read 2026-12-22. Until then no key matched
  // either id and both were counted at `_default`. The page also prices a 12-hour cache write ($20 and $5, twice that over
  // 272K); cacheWrite1h stays 0 as on every gpt-* row — no rollout reports a cache write of either kind.
  'gpt-6.3-astra': { input: 8,    output: 40,   cacheWrite5m: 10,    cacheWrite1h: 0, cacheRead: 0.4,   long: { above: 272000, input: 16, output: 60, cacheWrite5m: 20, cacheRead: 0.8 } },
  'gpt-6.2-sol':   { input: 2,    output: 10,   cacheWrite5m: 2.5,   cacheWrite1h: 0, cacheRead: 0.1,   long: { above: 272000, input: 4, output: 15, cacheWrite5m: 5, cacheRead: 0.2 } },
  // the page's other three GPT-6 models with no row, read the same day: they were counted at `_default` too
  'gpt-6.2-astra': { input: 8,    output: 40,   cacheWrite5m: 10,    cacheWrite1h: 0, cacheRead: 0.4,   long: { above: 272000, input: 16, output: 60, cacheWrite5m: 20, cacheRead: 0.8 } },
  'gpt-6.1-terra': { input: 1,    output: 5,    cacheWrite5m: 1.25,  cacheWrite1h: 0, cacheRead: 0.05,  long: { above: 272000, input: 2, output: 7.5, cacheWrite5m: 2.5, cacheRead: 0.1 } },
  'gpt-6-sol':     { input: 2,    output: 10,   cacheWrite5m: 2.5,   cacheWrite1h: 0, cacheRead: 0.2,   long: { above: 272000, input: 4, output: 15, cacheWrite5m: 5, cacheRead: 0.4 } },
  'gpt-6-astra':   { input: 10,   output: 50,   cacheWrite5m: 12.5,  cacheWrite1h: 0, cacheRead: 1,     long: { above: 272000, input: 20, output: 75, cacheWrite5m: 25, cacheRead: 2 } },
  'gpt-6.1-sol':   { input: 2,    output: 10,   cacheWrite5m: 2.5,   cacheWrite1h: 0, cacheRead: 0.1,   long: { above: 272000, input: 4, output: 15, cacheWrite5m: 5, cacheRead: 0.2 } },
  'gpt-6-luna':    { input: 0.1,  output: 0.5,  cacheWrite5m: 0.125, cacheWrite1h: 0, cacheRead: 0.01,  long: { above: 272000, input: 0.2, output: 0.75, cacheWrite5m: 0.25, cacheRead: 0.02 } },
  // gpt-5.6-sol: $5/$30 again, as its model page and the price page say (read 2026-12-22, 主开发 r15194). `earlier`, oldest first:
  //  · before the 2026-08-21 cut ($5/$30 → $4/$20, long requests too; community.openai.com/t/…/1391726, posted
  //    2026-08-21T19:41Z "starting today");
  //  · the reduced price, promised "at least through November 21, 2026". No notice names the day it ended: 2026-11-22 is
  //    ASSUMED from the promise's last day.
  'gpt-5.6-sol':   { input: 5,    output: 30,   cacheWrite5m: 6.25,  cacheWrite1h: 0, cacheRead: 0.5,   long: { above: 272000, input: 10, output: 45, cacheWrite5m: 12.5, cacheRead: 1 },
    earlier: [{ until: '2026-08-21', input: 5, output: 30, cacheWrite5m: 6.25, cacheWrite1h: 0, cacheRead: 0.5, long: { above: 272000, input: 10, output: 45, cacheWrite5m: 12.5, cacheRead: 1 } },
      { until: '2026-11-22', input: 4, output: 20, cacheWrite5m: 5, cacheWrite1h: 0, cacheRead: 0.4, long: { above: 272000, input: 8, output: 30, cacheWrite5m: 10, cacheRead: 0.8 } }] },
  'gpt-5.6-terra': { input: 2,    output: 12,   cacheWrite5m: 2.5,   cacheWrite1h: 0, cacheRead: 0.2,   long: { above: 272000, input: 4, output: 18, cacheWrite5m: 5, cacheRead: 0.4 } },
  'gpt-5.6-luna':  { input: 0.2,  output: 1.2,  cacheWrite5m: 0.25,  cacheWrite1h: 0, cacheRead: 0.02,  long: { above: 272000, input: 0.4, output: 1.8, cacheWrite5m: 0.5, cacheRead: 0.04 } },
  'gpt-5.5':       { input: 5,    output: 30,   cacheWrite5m: 0,     cacheWrite1h: 0, cacheRead: 0.5,   long: { above: 272000, input: 10, output: 45, cacheRead: 1 } },
  'gpt-5.4-mini':  { input: 0.75, output: 4.5,  cacheWrite5m: 0,     cacheWrite1h: 0, cacheRead: 0.075 },
  'gpt-5.4':       { input: 2.5,  output: 15,   cacheWrite5m: 0,     cacheWrite1h: 0, cacheRead: 0.25,  long: { above: 272000, input: 5, output: 22.5, cacheRead: 0.5 } },
  'gpt-5.3':       { input: 1.75, output: 14,   cacheWrite5m: 0,     cacheWrite1h: 0, cacheRead: 0.175 },
  // the 2025-10 … 2026-02 codex models (they fell to `_default` = Sonnet's
  // $3/$15). 'gpt-5.1-codex' also covers gpt-5.1-codex-max (same price);
  // 'gpt-5-codex' is not inside 'gpt-5.1-codex' / 'gpt-5.2-codex'.
  'gpt-5.2-codex': { input: 1.75, output: 14,   cacheWrite5m: 0,     cacheWrite1h: 0, cacheRead: 0.175 },
  'gpt-5.1-codex': { input: 1.25, output: 10,   cacheWrite5m: 0,     cacheWrite1h: 0, cacheRead: 0.125 },
  'gpt-5-codex':   { input: 1.25, output: 10,   cacheWrite5m: 0,     cacheWrite1h: 0, cacheRead: 0.125 },
  _default: { input: 3, output: 15, cacheWrite5m: 3.75, cacheWrite1h: 6, cacheRead: 0.3 },
};

// THE INSTALLED CLAUDE CODE'S OWN PRICES (lane cli-update-needs-nothing, ruling R3): src/server/cli-model-catalog.js reads
// the binary's catalog and hands its rows here (setCatalogPricing); every live instance's effective table = the table on
// disk ⊕ that layer (src/catalog-pricing.js: the person first; an own shipped row vs the catalog by the newer of the CLI's
// BUILD_TIME and SHIPPED_PRICES_CHECKED, a tie to the shipped row; a family / default fallback yields to the catalog).
// SHIPPED_PRICES_CHECKED = the day DEFAULT_PRICING was last checked against the public price page.
const SHIPPED_PRICES_CHECKED = '2026-11-09';
let CATALOG_PRICES = null;
// B2 (acceptance r2): a disagreement is said when it comes to EXIST — at the read, at boot, at the person's save: every
// recomputation hands its list to the hub's catalog module (said once each there; nothing here keeps a memory)
let ON_DISAGREE = null, PRICE_IDS = 0;
function onPriceDisagreements(fn) { ON_DISAGREE = typeof fn === 'function' ? fn : null; }
const PRICED = new Set(); // WeakRefs of the live instances (a migration builds its own beside the server's)
function setCatalogPricing(layer) {
  CATALOG_PRICES = layer && layer.rows ? layer : null;
  let said = null;
  for (const ref of [...PRICED]) {
    const h = ref.deref();
    if (!h) { PRICED.delete(ref); continue; }
    h._pricing = h._withCatalog(h._pricingFile || h._heldDefaults || h._pricing);   // r3145 unit 2: while held, the defaults (never the person's file)
    if (said === null) said = h._priceDisagreements || [];
  }
  return said || [];
}

// codex ids already named by _warnUnpriced in this process
const UNPRICED_WARNED = new Set();

// THE CLOSED SHAPE of a price row: the five rates, plus the optional `long`
// block (`above` + any of the rates) and the dated `earlier` list (`until` +
// the rates + its own `long`). Nothing else is read; test-pricing-openai holds
// every shipped row to it.
const RATE_FIELDS = ['input', 'output', 'cacheWrite5m', 'cacheWrite1h', 'cacheRead'];
const PRICE_ROW_FIELDS = { row: [...RATE_FIELDS, 'long', 'earlier'], long: ['above', ...RATE_FIELDS], earlier: ['until', ...RATE_FIELDS, 'long'] };

// The ONE resolver of that shape: the `earlier` entry the instant falls in
// (else the row itself), then its `long` rates when the request's WHOLE prompt
// is over `long.above` — a long block names what changes, the rest carry over.
// `ts` missing (live stdout paths) = now.
function priceAt(row, ts, prompt) {
  let r = row;
  if (Array.isArray(row.earlier) && row.earlier.length) {
    const t = Number.isFinite(ts) ? ts : Date.now();
    for (const e of row.earlier) if (t < Date.parse(e.until)) { r = e; break; }
  }
  const L = r.long;
  if (!L || !(prompt > L.above)) return r;
  return { input: L.input ?? r.input, output: L.output ?? r.output, cacheWrite5m: L.cacheWrite5m ?? r.cacheWrite5m, cacheWrite1h: L.cacheWrite1h ?? r.cacheWrite1h, cacheRead: L.cacheRead ?? r.cacheRead };
}

// Shipped rows a later release corrected. setPricing writes EVERY merged row
// to pricing.json, so on an instance whose owner ever saved the editor these
// rows sit on disk and the fill-missing-keys rule never replaces them. A stored
// row still EQUAL to an old shipped value was never edited — it takes the new
// default; an edited row is left alone.
const SUPERSEDED_DEFAULTS = {
  'gpt-5.6-sol':   [[5, 30, 0, 0, 0.5], [4, 20, 5, 0, 0.4]],
  'gpt-5.6-terra': [[2.5, 15, 0, 0, 0.25]],
  'gpt-5.6-luna':  [[1, 6, 0, 0, 0.1]],
  'gpt-5.5':       [[5, 30, 0, 0, 0.5]],
  'gpt-5.4':       [[2.5, 15, 0, 0, 0.25]],
};
/** …and a row stored WHOLE, its long rates and dated ones with it: what the shipped row was before its newest dated change (a first start
 *  writes the whole table to disk, so such a row would keep a price that ended). null: the row has no dated change. */
function rowBefore(row) {
  const e = row.earlier;
  if (!Array.isArray(e) || !e.length) return null;
  const { until, ...was } = e[e.length - 1];
  return e.length > 1 ? { ...was, earlier: e.slice(0, -1) } : was;
}

// THE PER-TICK BYTE BUDGET of the in-process ledger walk (2.369.167, perf
// lane ⑥): the loop is handed back after every MiB of consumed transcript —
// one MiB parses in single-digit ms, so no ws frame / heartbeat / attach waits
// behind a ledger scan again (a 200 MB catch-up used to hold the loop for the
// whole walk).
const SCAN_BUDGET_BYTES = 1024 * 1024;
const WARM_SLICE_BYTES = SCAN_BUDGET_BYTES; // the boot warm's slice (B-1319): the same MiB a walk tick takes
const HOT_HEADROOM = 8; // usage-cpu U1: past the byte ceiling the hot window is cut to (1 − 1/8) of it
const LATE_ROWS_PLACED = 64; // usage-cpu U1: up to this many late rows are placed in the sorted view by binary search (more: the linear merge)
const META_SLICE = 16; // usage-cpu U2: session-meta files parsed per loop turn on the scan's road
const TRIM_BATCH_ROWS = 16384; // …and its window slide, row visits per step (the test machine, 300 000 hot rows: a pass step 3 to 9 ms)
// a row STAGED cold costs this many visits of the step (measured there: 3.7 µs staged vs 0.3 µs passed — one step of 16 288 staged
// rows held 60.7 ms; weighed, a stage step is 1 024 rows, about 4 ms)
const TRIM_STAGE_COST = 16;
const PROBE_BYTES = 64; // the append-only proof: the last bytes before a shard's old end (B-9428 r3)
// lane ledger-dedup-law (B-7f9e) — the latent twin of the 23.8 GiB shard: the SYNC load read a shard's whole unread tail in
// ONE Buffer.alloc(to - from) (a first load of a 24 GiB tail = 24 GB), and a reader that took the stepped warm over parsed
// the rest in its own tick. The sync path now reads the same MiB slices the warm does (it still never yields); no ledger row
// is near a MiB, so bytes with no newline within LINE_MAX_BYTES are no row (skipped, said once per shard); a reader finishes
// a pending warm itself only while ≤ TAKEOVER_MAX_BYTES are left (≈ 8 steps: inside the boot law's 250 ms) — past it the
// async readers wait for the warm and the sync ones answer from the rows loaded so far, naming it (`ledgerLoading()`).
const TAIL_STEP_BYTES = WARM_SLICE_BYTES;
// B-360d cut 3 (主开发 r2764 / r2798): THE PASS TRIMS AS IT READS. The trim ran ONCE, at the pass's end: every row inside the
// window waited for it as an object (the fold worker's first load: ~2 M row objects and their side arrays at the stand-in, the
// largest holder in the worker after the cells, while the end trim kept a sixth). On the road where the trim runs in the pass's own
// call, IN A WORKER THREAD (`!isMainThread && !stepped && !this.firstLoadInWorker`: the fold worker's rebuild — never the hub's loop,
// nor a migration's own instance on it; `passTrim` is a suite's switch) the
// SAME trim runs when the hot set passes PASS_TRIM_FACTOR × its ceiling, checked after each slice, and the pass's end trims
// whenever it trimmed. THE RESULT IS THE END TRIM'S, WHEREVER THE SLICES FALL: a trim cuts by time to its own target (7/8 of the
// ceiling, never below the cutoff before it); rows only ARRIVE during a pass, so the bytes above any time only grow, and a cut
// taken over the rows read so far is never above the cut the end takes over all of them — an early trim moves only rows the end
// trim moves; a row that arrives later below an early cut goes cold at its read, where the end trim would have put it; the end's
// trim lands on the same cut. Rows of one time keep their arrival order on both roads, and the slab's settle orders by time,
// then by that order: the same columns. A request id met again after its first row went cold is still caught by the pass's own
// `seen` (every id the pass read, as before). Past its factor the trim re-sorts the hot set (O(the ceiling) a trim, about one
// trim an eighth of the window past the ceiling): the factor keeps that to a handful a load. test-usage-trim §6: the release's
// pass and this one at three slice sizes, equal byte for byte; RED: a trim that drops or doubles one row.
const PASS_TRIM_FACTOR = 1.5;
const LINE_MAX_BYTES = TAIL_STEP_BYTES;
const TAKEOVER_MAX_BYTES = 8 * WARM_SLICE_BYTES;
// B-9a2a: the hub's look at its ledger's files, off the loop — at most one in LOOK_EVERY_MS; sizes an append of its own ran into are read again
// after LOOK_PAUSE_MS, LOOK_TRIES times; rows it appended and could not read back for ROWS_LATE_MS are said («loading»), never left out in silence
const LOOK_EVERY_MS = 1000, LOOK_TRIES = 10, LOOK_PAUSE_MS = 10, ROWS_LATE_MS = 5000;
const codeOf = (e) => (e && e.code) || (e && e.name) || 'error';   // what a file that refused is said by, never its message (it quotes a path)
// r3: EVERY state a paused shard's remedy can be in — the notice (src/server/ledger-shape-notice.js D_NOW) and the Usage
// window (src/lib/usage-ledger-note.js) each have a row for every one (test-ledger-whole-law ⑨ walks this list)
const REMEDY_STATES = Object.freeze(['running', 'judging', 'failed', 'not-rewritten', 'insufficient', 'proven-over', 'ids', 'none']);
/** THE ACK (r5) — ONE verdict for every road that commits a device's cursor: the live push's ack (server.js
 *  `hosts.onUsageEvents`) and the harvest's hub-kept cursor (`ingestRemoteEvents`). A batch is acked when EVERY row of it is
 *  durable — appended, one the ledger or its hold already had, or HELD beside its month's file: a pause alone never
 *  withholds it (r4's answer said `paused` whenever ANY month was out of shape, and the push road acked only without it —
 *  the incident's re-send loop on the main road). Never acked: a batch deferred (an index or a hold still loading — the
 *  device keeps it, bounded by the deferral) or one with a month whose hold could not be written (`holdFailed` names the
 *  months; the device sends the batch again, the rest of it costs zero bytes). PURE. */
function ackOf(r) { return !!(r && typeof r === 'object' && !r.deferred && !r.error && !(Array.isArray(r.holdFailed) && r.holdFailed.length)); }
function probeHolds(fp, at, probe) {
  if (!probe || !probe.length) return true;
  let fd; try { fd = fs.openSync(fp, 'r'); } catch { return false; }
  try { const b = Buffer.alloc(probe.length); return fs.readSync(fd, b, 0, b.length, at - probe.length) === b.length && b.equals(probe); } catch { return false; } finally { fs.closeSync(fd); }
}
function readBytesSync(fp, a, b) { const out = Buffer.alloc(Math.max(0, b - a)); let fd; try { fd = fs.openSync(fp, 'r'); fs.readSync(fd, out, 0, out.length, a); } catch { } finally { if (fd !== undefined) fs.closeSync(fd); } return out; }
const COLD_WORKER_HEAP_MB = 1536;
// Fold workers terminated but not exited (blocked in a sync read — the storage is not answering): r4, verify #2.
// Process-wide: while one is stuck no fold worker starts (they would STACK, +40 MB each, nobody told).
const STUCK = new Set(); // the cold fold's worker heap cap: one month of cold lines + the accumulator (B-9428 r2)
// Every fold worker not yet exited → its thread's id (/proc/self/task; null where /proc named none). process.exit()
// JOINS worker threads, and one asleep in a read is never joined: the restart waited for an external SIGKILL. At the
// join — after every 'exit' listener, so the stores' flushes keep their order — the in-flight ones are terminated (the
// join's own first step; a fold that is merely busy leaves in ms) and all get EH.EXIT_BOUND_MS to leave; past it the
// process ends without them (lane usage-fold-worker-exit-hook, src/server/exit-hook.js).
const LIVE = new Map();
function foldJoinJudge() {
  if (!LIVE.size) return null;
  for (const w of LIVE.keys()) if (!STUCK.has(w)) { try { w.terminate().catch(() => { }); } catch { } }
  const live = [...LIVE].map(([w, tid]) => ({ tid, stuck: STUCK.has(w) }));
  const n = EH.unjoinable(live, EH.threadsLeft(live.map((x) => x.tid).filter(Boolean))).length;
  return n ? `[usage] ${n} stuck fold worker(s) cannot be joined — exiting without them` : null;
}
// THE LEDGER REBUILD OFF THE LOOP (B-748f, the never-block law): a rebuild parses the whole ledger in the fold worker;
// its hot rows and ids come back as v8-serialized chunks of this many rows, ONE chunk deserialized per loop turn
// (~2 ms a chunk of 485 B rows measured here) while the previous cache keeps serving.
const HOT_CHUNK_ROWS = 2048;
// A failed rebuild keeps the previous cache and tries again no sooner than this, doubling to the cap — an
// out-of-memory or stuck worker would otherwise respawn on every reader's pass.
const REBUILD_RETRY_MS = 60e3, REBUILD_RETRY_MAX_MS = 15 * 60e3;
// L0 (design 011): how often the walk's writer looks for cursor keys whose
// transcript is gone — one stat per key (~45 ms for production's 37 024 keys,
// measured 2026-10-03), so at most hourly, and on the first walk after boot.
const CURSOR_PRUNE_MS = 3600 * 1000;
const CURSOR_SLICE_MS = 20;   // lane ci-351-reds: the walk's prune pass hands the loop back after this much of the real clock

// B1's ring: ARR_CAP entries of typed columns (8 × 6 + 4 × 4 = 64 bytes an entry ≈ 6.4 MB at 100 000), allocated at the
// first arrival after the first whole pass; a name (account key, account, backend, model) is interned once per cache.
// THE NAMES' CEILING (B r2): a table that reaches ARR_NAMES_MAX names RESTARTS the log — its names are dropped and `start`
// moves to the next sequence number, so every mark before it is no longer held (that slot walks, master's road); the
// sequence numbers go on rising (a mark is never re-used for another entry).
const BOOT_RETRY_MS = 5000, BOOT_RETRY_MAX_MS = 120000; // ledger-boot-load: a failed first load in the fold worker is tried again at the next ask after 5 s, 10 s … ≤ 2 min
// the follow-up (主开发 09:36Z): «bounded by the try» is something a person can sit through — a reader (a route, the scan, the
// gate's wait) waits for the try under way at most this, then is answered LOADING while the try goes on (a hung worker is
// otherwise bounded only by the fold deadline: ten minutes a try)
const BOOT_READER_WAIT_MS = 10000;
const ARR_CAP = 100000, ARR_NAMES_MAX = 4096;
const HOST_INDEX_KEEP_MS = 8 * 86400e3, HOST_INDEX_MAX_ROWS = 200000; // B2 r2: the dark-host index keeps 8 days (the question asks 7); past 200 000 rows (≈ 2.4 MB) it keeps the 8 days behind its newest row
function _logArrival(c, ev) {
  let L = c.arr;
  if (L && (L.names.key.length >= ARR_NAMES_MAX || L.names.acct.length >= ARR_NAMES_MAX || L.names.be.length >= ARR_NAMES_MAX || L.names.model.length >= ARR_NAMES_MAX)) {
    const full = Object.keys(L.names).filter((k) => L.names[k].length >= ARR_NAMES_MAX).join(', ');
    L.names = { key: [], acct: [], be: [], model: [] }; L.ids = { key: new Map(), acct: new Map(), be: new Map(), model: new Map() }; L.start = L.seq; L.restarts = (L.restarts || 0) + 1;
    if (L.restarts === 1) { // B r3: A STAND-DOWN IS SAID — once per ledger cache (the census counts the later ones)
      try { console.warn(`[usage] the arrival log restarted at its ${ARR_NAMES_MAX}-name ceiling (${full}) — an interval last asked before sequence ${L.seq} is walked again as before`); } catch { }
      try { global.__vsEvent?.('usage-arrival-log-restarted', full); } catch { }
    }
  }
  if (!L) {
    L = c.arr = { cap: ARR_CAP, seq: 0, start: 0, restarts: 0, ts: new Float64Array(ARR_CAP), tok: [0, 1, 2, 3, 4].map(() => new Float64Array(ARR_CAP)), key: new Int32Array(ARR_CAP), acct: new Int32Array(ARR_CAP), be: new Int32Array(ARR_CAP), model: new Int32Array(ARR_CAP),
      names: { key: [], acct: [], be: [], model: [] }, ids: { key: new Map(), acct: new Map(), be: new Map(), model: new Map() } };
  }
  const id = (k, v) => { const m = L.ids[k]; let x = m.get(v); if (x === undefined) { x = L.names[k].length; L.names[k].push(v); m.set(v, x); } return x; };
  const j = L.seq % L.cap;
  L.ts[j] = ev.ts || 0;
  const t = [ev.i, ev.o, ev.cw5, ev.cw1, ev.cr];
  for (let k = 0; k < 5; k++) L.tok[k][j] = t[k] === undefined ? NaN : t[k] === null ? 0 : t[k]; // an absent count prices as NaN, a null as 0 — as the walk's row does
  L.key[j] = id('key', ledgerKeyOf(ev)); L.acct[j] = id('acct', ev.acct === undefined ? undefined : ev.acct); L.be[j] = id('be', ev.be); L.model[j] = id('model', ev.model);
  L.seq++;
}

class UsageHistory {
  // resolveAccount(acctId) → { type:'subscription'|'api'|'codex-subscription', name, tail } | null
  // Lets the ledger BAKE which account (and its billing TYPE) each request used,
  // so subscription usage (plan quota) and API-key usage (real $) never mix, and
  // the label survives even if the account is later deleted.
  // scanBudgetBytes / scanYield (2.369.167, perf ⑥): the in-process walk
  // yields to `scanYield()` every `scanBudgetBytes` of consumed transcript
  // bytes (default 1 MiB / two setImmediate hops — lane ci-351-reds: ONE immediate queued from a poll-phase callback
  // runs in that same loop iteration, no timer between; the second lands past the next timers phase). Injected only by the parity suite,
  // which holds the yield shut to prove no reader sees a half-walked ledger.
  constructor({ dataDir, homeDir = os.homedir(), resolveAccount = () => null,
    scanBudgetBytes = SCAN_BUDGET_BYTES, scanYield = () => new Promise((r) => setImmediate(() => setImmediate(r))), paused = () => false,
    commitSliceBytes = COMMIT_SLICE_BYTES, onCommitSlice = null,
    firstLoadInWorker = false, onOwedRead = null }) {
    this.firstLoadInWorker = !!firstLoadInWorker; // ledger-boot-load: the hub's ledger takes its first load in the fold worker
    holdRoadInstall(); // r11: the hold road (src/usage-hold-road.js) joins the prototype with the first instance — below the class
    this._scanBudgetBytes = scanBudgetBytes;
    this._scanYield = scanYield;
    this._commitSliceBytes = commitSliceBytes;   // r10634 (9): the commit's slice (a suite passes a small one)
    this._onCommitSlice = typeof onCommitSlice === 'function' ? onCommitSlice : null;   // a suite's seam: called after each slice landed (a throw = a stop there)
    this._owes = new Map(); this._ownAt = new Map(); this._commitFrom = null;   // B-9a2a: this hub's own rows not read back yet (_owe) · which appends each month had begun before the commit under way (_liftCaps)
    this._onOwedRead = typeof onOwedRead === 'function' ? onOwedRead : null; this._passCall = null;   // B-9a2a: (since) => …, told when a pass read what was owed since then (the estimator's kept figures go; server.js hands it, where both exist) · the call to the disk a pass waits for now (_diskAsk)
    this._commitCaps = null;   // r10634 (9): while a commit's slices run, shard name → its size before them: a reader reads no further
    this._lanes = new (require('./usage-ledger-dedup.js').ShardLanes)();   // B-574d: every append to a shard, off the loop, one lane a shard
    // lane fuse-canary-notice (B-b327): `paused(roots)` = the mount-health gate (src/server/mount-health-watch.js) —
    // true while the mount under any of the walk's roots is wedged: a timed scan does not start, a walk in flight stops at
    // its next yield (cursors untouched, nothing appended: the next scan redoes it). A forced scan is never paused.
    this._paused = paused;
    this._scanPromise = null;
    this.dir = path.join(dataDir, 'usage-history');
    this.metaDir = path.join(dataDir, 'session-meta');
    this.projectsDir = path.join(homeDir, '.claude', 'projects');
    this.codexSessionsDir = path.join(process.env.CODEX_HOME || path.join(homeDir, '.codex'), 'sessions');
    this.cursorsFile = path.join(this.dir, '_cursors.json');
    this.pricingFile = path.join(this.dir, 'pricing.json');
    this.attribFile = path.join(this.dir, 'attribution.ndjson');
    this._resolveAccount = resolveAccount;
    try { fs.mkdirSync(this.dir, { recursive: true }); } catch {}
    this._cursors = timedSync('usage-cursors.read', () => this._loadCursors());
    // Re-read the cursor map from disk (2.369.85): a one-shot migration that
    // PURGES fixture rows also drops their cursors, but this object was built
    // (and loaded _cursors.json) BEFORE runLocalMigrations() ran, so the first
    // scan() wrote the stale in-memory map straight back over the purged file
    // — the migration is ledger-gated and never ran again (test-litter r3
    // verifier). Same shape as usage-routes' reloadRateLimitCache(): the
    // boot-time consumer re-reads after the repair instead of the repair
    // reaching into a live object.
    this.reloadCursors = () => { this.settleCursors(); this._cursors = timedSync('usage-cursors.read', () => this._loadCursors()); };
    // …and the same for the EVENTS (2026-09-10). `_loadEvents` keeps a byte
    // watermark per shard and only reads the appended tail, so a migration
    // that REWRITES a shard in place (the origin backfill) is invisible to an
    // already-warm cache — and `_evCache.rids` would keep serving the
    // pre-migration objects for the life of the process. Boot re-reads after
    // runLocalMigrations, exactly like reloadCursors.
    this.reloadEvents = () => { this._rebuildInWorker('a reload after a repair'); }; // …and the index re-checks its shard marks (B-748f: rebuilt in the worker, the old cache serving until the swap)
    this._pricing = this._loadPricing();
    this._pricingFile = this._heldDefaults ? null : this._pricing; this._pricing = this._withCatalog(this._pricingFile || this._heldDefaults); PRICED.add(new WeakRef(this)); // the effective table (lane cli-update-needs-nothing) — r3145 unit 2: held, no file table (the defaults price the deciding roads)
    this._scanning = false;
    this._lastScan = 0;
    this._walkFrom = 0; this._walkGood = 0; this._walkPausedAt = 0; this._walkLeft = null;   // B-54e3 (`walkTold`): when the last walk began · when the last one that ended WELL began · since when the mount door stops the walks (0: it does not)
    // …and the same by COUNT and by a clock that never steps (主开发 r16419): the walks begun in this life of the hub, the last that ended well, its start on performance.now's
    // clock · since when every walk that ended has ended badly (0: the last one ended well)
    this._walkNo = 0; this._walkGoodNo = 0; this._walkGoodT = 0; this._walkBadAt = 0; this._walkBads = 0; this._walkLife = require('crypto').randomUUID().slice(0, 8);
    // lane ledger-dedup-law: F1's per-shard rid index, F4's sampled shapes + paused shards (r4: host × month), the dedup jobs
    // in flight, the holds of the paused months (r4), F2's hub-kept device cursors (one file per machine beside the ledger),
    // the duplicates journal's per-host counts
    this._ingestIx = new Map(); this._shapes = new Map(); this._pausedShards = new Map(); this._proven = new Map(); this._dedupJobs = new Map(); this._remedies = new Map(); this._judging = new Map(); this._judgeKick = new Map();
    this._holds = new Map(); this._heldList = null; this._holdGens = new Map(); this._dropFiles = new Map(); // r6: the newest hold generation of each (month, host); the set files listed
    this._diskFiles = new Set(); this._listFail = null; this._listing = null; this._inflight = new Set(); // r8: the segment files on disk; the listing's failure state; the hold road's promises in flight
    this._readFail = new Map(); this._lines = new Map(); // r9: each hold's failed read-back (its state, `_readFailed`); a line many batches meet, said once a minute
    this._retries = new Map(); // r11: an act tried again at most once a window, on its own clock (`_retryPaced`)
    this._hostCursors = new Map(); this._dupLog = new Map();
    this.hostCursorsDir = path.join(this.dir, '_host-cursors');
    this.heldDir = path.join(this.dir, '_held');
    this.onShape = null; // (event) — {kind: 'paused' | 'resumed' | 'dedup', …}: server.js files / resolves the named notice
  }

  // ── Account attribution log (append-only, PERMANENT) ────────────────────────
  // VibeSpace appends {sid, acct, ts} whenever it spawns/resumes a session under
  // a known account + known claudeSessionId. A session RESUMED under a different
  // account is then attributed per-request by TIME (the account active when each
  // request happened), not just the latest — so switching accounts mid-session
  // never mixes the billing. session-meta's current accountId is the fallback.
  // `pool` (optional) tags the POOLED pseudo-account a request was billed
  // THROUGH — acct still holds the pool's REAL target at that time (so per-
  // account and the global sum stay correct with no double-count), pool is an
  // extra dimension so the Usage window can also show the total that flowed
  // through each pool.
  // THE LINE IS QUEUED (B-574d, lane bl-accounts, 主开发 r15071 / r15081): each was an append on the hub's loop, and the next asker read
  // the WHOLE log again there. Now the entry is in the kept map at once, in its place by time, and its line goes to THE ONE APPENDER
  // (src/device-audit.js journal; the store writer's thread, synced): an ACT (the writer's next write, no pace), a KEPT line, rank 0 at
  // the stop, a line whose write failed written again (the release dropped it without a word), never twice (at a stop where the end
  // cannot be read it is: the same entry twice bills nothing twice). WHAT A HARD KILL CAN LOSE: the lines queued since the last landing
  // (milliseconds, or as long as the storage does not answer) — AND THIS ONE COSTS: the requests between that move and the next
  // recorded one are billed to the member before, for good. A conversation whose FIRST entry is lost has no member before (_acctAt
  // below): its requests go to the machine's own login, but those within ten minutes before the next entry take that entry's account.
  // It is why the FIRST hand-off of these lines waits for no pace (after a write that failed, the writer's own backoff holds).
  _attribQueue() {
    if (this._attribQ) return this._attribQ;
    const file = this.attribFile, W = () => require('./store-writer.js').storeWriter();
    /** the hand-off to the store writer, under its timed-sync row's literal name (test-architecture §72) */
    function askAttribution(o) { return W().dirty(file, { name: 'usage-attribution.write', rank: 0, ...o }); }
    return (this._attribQ = require('./device-audit.js').journal({ file, bound: Infinity, ask: askAttribution, durable: () => W().durable(file), flush: () => { W().flushSync([file]); }, log: (m) => console.warn(m), unread: 'wait', atStop: 'again' }));
  }
  recordAttribution({ sid, acct, pool, ts }) {
    if (!sid) return;
    const e = { sid, acct: acct || null, pool: pool || null, ts: ts || Date.now() };
    this._attribQueue().append(JSON.stringify(e) + '\n', { keep: true, act: true });
    this._attribTold = (this._attribTold || 0) + 1;
    const list = this._attrib && (this._attrib[sid] = this._attrib[sid] || []);
    if (!list) return;   // no map kept: the next asker reads the log and what is queued
    list.push({ ts: e.ts, acct: e.acct, pool: e.pool });
    if (list.length > 1 && list[list.length - 2].ts > e.ts) list.sort((a, b) => a.ts - b.ts);
  }
  /** The log by conversation, each one's entries in time order: read ONCE, then kept by recordAttribution. Read again after a rewrite of
   *  the file (a repair's, a migration's: the queue counts them) and, after a read that failed, at the first ask 5 s later: what stands
   *  there could not be told (the release kept that empty map until the next entry). */
  _attribMap() {
    const q = this._attribQueue();
    if (this._attrib && this._attribAt === q.rewrites() && !(this._attribUnread && Date.now() - this._attribUnread >= ATTRIB_AGAIN_MS)) return this._attrib;
    let data = '', unread = 0;
    try { data = fs.readFileSync(this.attribFile, 'utf-8'); } catch (e) { if (!e || e.code !== 'ENOENT') unread = Date.now(); }
    return this._attribTake(data, unread);
  }
  /** B-f8f8 (主开发 r18220): THE WALK READS IT OFF THE LOOP — the first walk of a hub's life (and the first after a rewrite) asked the whole log
   *  of every conversation's accounts on the loop. What the queue owes is asked BEFORE the read (an entry that lands while it is out stands in the bytes or it does
   *  not: told by its line); entries recorded while the read is out: read again. */
  async _attribReady() {
    const q = this._attribQueue();
    for (let n = 0; n < 3 && !(this._attrib && this._attribAt === q.rewrites()); n++) {
      const told = this._attribTold || 0, at = q.rewrites(), owed = q.pending();
      let data = ''; try { data = await fs.promises.readFile(this.attribFile, 'utf-8'); } catch (e) { if (!e || e.code !== 'ENOENT') return; }   // not read: the ask behind this says so, by its own road
      if (told === (this._attribTold || 0) && at === q.rewrites() && !(this._attrib && this._attribAt === at)) this._attribTake(data, 0, owed);
    }
  }
  _attribTake(data, unread, before = []) {
    const q = this._attribQueue(), map = {}, queued = new Set([...before, ...q.pending()].map((t) => t.replace(/\n$/, '')));   // a queued line may stand on disk already: read once, from the queue
    this._attribUnread = unread;
    for (const line of [...data.split('\n').filter((l) => l && !queued.has(l)), ...queued]) {
      let e; try { e = JSON.parse(line); } catch { continue; }
      if (!e.sid) continue;
      (map[e.sid] = map[e.sid] || []).push({ ts: e.ts || 0, acct: e.acct || null, pool: e.pool || null });
    }
    for (const sid of Object.keys(map)) map[sid].sort((a, b) => a.ts - b.ts);
    this._attrib = map; this._attribAt = q.rewrites();
    return map;
  }
  // The account active for session `sid` at time `ts` — latest attribution entry
  // whose ts <= the request, else the meta fallback.
  _acctAt(sid, ts, attrib, metaAcct) {
    const list = attrib[sid];
    if (list && list.length) {
      // A global-login entry legitimately stores acct=null, so track WHETHER an
      // entry matched (found) separately from its value — otherwise a null match
      // followed by a later account switch would fall through to metaAcct and
      // mis-bill a global-login request to the later account.
      let found = false, chosen = null;
      for (const e of list) { if (e.ts <= ts) { found = true; chosen = e.acct; } else break; }
      if (found) return chosen;                 // exact account active at that time (may be null = global)
      // Request predates the first attribution entry. A small grace window
      // covers spawn-ordering skew (first request can land seconds before the
      // meta write). Anything older genuinely happened before this session was
      // ever bound to an account → global. Returning list[0].acct here billed
      // a week of pre-registration usage to a newly added subscription (the
      // initial ledger backfill ran AFTER the account was attached).
      return ts >= list[0].ts - 10 * 60 * 1000 ? list[0].acct : null;
    }
    return this._nonPoolAcct(metaAcct);
  }
  /** A POOLED pseudo-account is NEVER a spender in the account dimension —
   *  server.js states the invariant at the other site that reaches this
   *  decision ("an unresolvable pool target falls to GLOBAL, never to the pool
   *  id itself"), and this fallback is the second one (2026-09-07 r3,
   *  reproduced). session-meta's `accountId` is the SPAWN identity, which for
   *  a pooled session is the pool (ws-create `_accountId = spawnAccount.id`,
   *  and `resolveForSpawn` returns the pool's own id) — so falling back to it
   *  baked `acct:'pool-…', atype:'pooled'` onto ledger events, double-counting
   *  the pool against its own members and putting a thing that cannot hold
   *  credentials in the per-account totals.
   *
   *  Which MEMBER it was is deliberately not guessed here: this fallback only
   *  runs when the conversation has no attribution entry at all, which is
   *  exactly the case the repair could not resolve from the transition ledger
   *  either. Global (acct null) is the honest answer; the `pool` tag the event
   *  already carries keeps the per-pool total correct.
   *
   *  TWO LEGS ON PURPOSE: the injected `resolveAccount` (server.js) reports a
   *  CODEX pool as 'codex-subscription' — it maps `backend === 'codex'` to a
   *  single type before `a.type` is ever read — so the type test alone misses
   *  every codex pool. The id shape is minted in exactly one place
   *  (accounts.createPool, `'pool-' + randomBytes(6).hex`). */
  _nonPoolAcct(acct) { return this._poolIdOf(acct) ? null : (acct || null); }
  /** `acct` when it IS a pooled pseudo-account, else null. */
  _poolIdOf(acct) {
    if (!acct) return null;
    if (/^pool-[0-9a-f]{6,}$/i.test(String(acct))) return acct;
    try { if (this._resolveAccount && this._resolveAccount(acct)?.type === 'pooled') return acct; } catch { }
    return null;
  }
  // The POOLED pseudo-account (if any) active for session `sid` at time `ts` —
  // same by-time walk as _acctAt but returns the pool tag. Baked onto events so
  // the Usage window can show per-pool totals without a second attribution pass.
  _poolAt(sid, ts, attrib) {
    const list = attrib[sid];
    if (!list || !list.length) return null;
    let found = false, chosen = null;
    for (const e of list) { if (e.ts <= ts) { found = true; chosen = e.pool || null; } else break; }
    if (found) return chosen;
    return ts >= list[0].ts - 10 * 60 * 1000 ? (list[0].pool || null) : null;
  }

  // Public attribution view for one instant (OTel truth ingest compares the
  // observed org against this before writing a corrective record).
  attribAt(sid, ts) {
    const attrib = this._attribMap();
    const list = attrib[sid];
    return {
      acct: this._acctAt(sid, ts, attrib, null),
      pool: this._poolAt(sid, ts, attrib),
      // newest entry ts for the sid — corrective truth records bump past it
      // so a late-flushed observation still dominates the walk going forward
      lastTs: list && list.length ? list[list.length - 1].ts : 0,
    };
  }
  // Per-request identity override for the bake (2.361.0, B-345b): fn(rid) →
  // accountId|null (null = machine global login) | undefined (no answer →
  // fall back to the attribution walk).
  // NOTHING IS WIRED HERE since 2026-09-07 (server.js says why at the former
  // call site): the only source we ever had — OTel `organization.id` — names
  // the identity the CLI cached at SPAWN, not the token that authorized the
  // request, so the override booked a hot-switched session's spend to the
  // account it started on forever. The seam survives because a real
  // per-request identity channel would be strictly better than the walk; it
  // must arrive with evidence that it names the AUTHORIZING identity.
  setTruthLookup(fn) { this._truthLookup = typeof fn === 'function' ? fn : null; }

  _loadJson(f, fallback) { try { return JSON.parse(fs.readFileSync(f, 'utf-8')); } catch { return fallback; } }
  // Pricing schema v2: { version, tiers:{opus,sonnet,haiku,fable,_default}, accounts:{ <id>: {discount} | {tiers:{...}} } }.
  // Subscriptions use the default tiers (the "API-equivalent" reference). API-key
  // accounts can carry a per-account DISCOUNT (negotiated rate) or a full tier
  // override — because different keys really do bill at different rates.
  _loadPricing() {
    // r3145 unit 2: the ONE sync read at the start (as before), through the store-read law — «not there» is a first start (the
    // defaults written), a failed read HOLDS (nothing written), torn bytes are kept aside first
    if (!this._pricingHold) this._pricingHold = HOLD.create({ file: this.pricingFile, valid: PRICING_SHAPE, code: PRICES_UNREAD, aside: (mark) => `${this.pricingFile}.corrupt-${mark}`, words: pricesWords, log: (s) => console.warn('[usage] ' + s), onLift: (v, facts) => this._pricesLifted(v, facts) });
    let read; try { read = { text: fs.readFileSync(this.pricingFile, 'utf-8') }; } catch (error) { read = { error }; }
    const a0 = SR.storeAnswer(read, { valid: PRICING_SHAPE });
    const st = this._pricingHold.start(a0);
    this._pricesStartTorn = a0.state === 'corrupt';   // r4125: this start's read was torn — the helper's verdict is still to come
    if (st === 'held') { this._heldDefaults = { version: 2, tiers: { ...DEFAULT_PRICING }, accounts: {} }; return this._heldDefaults; }
    this._heldDefaults = null;
    return this._shapePricing(st === 'data' ? a0.value : null);
  }
  /** the prices the read gave (null: none — a first start writes the defaults), shaped to v2 with the newly shipped tiers filled in.
   *  `write: false` (the lift's): shaped in memory only — nothing is written on the loop (r3748 must 5) */
  _shapePricing(p, { write = true } = {}) {
    if (!p) {
      p = { version: 2, tiers: DEFAULT_PRICING, accounts: {} };
      // atomic like every other pricing write — a crash mid-write tears the
      // file and the next boot's _loadJson fallback silently recreates
      // defaults over user-edited rates
      if (write) try { this._writeAtomic(this.pricingFile, JSON.stringify(p, null, 2)); } catch {}
    } else if (!p.tiers) {
      // migrate the old FLAT {opus:{...},...} file to v2 in place
      p = { version: 2, tiers: p, accounts: {} };
      if (write) try { this._writeAtomic(this.pricingFile, JSON.stringify(p, null, 2)); } catch {}
    }
    if (!p.accounts) p.accounts = {};
    if (!p.tiers) p.tiers = DEFAULT_PRICING;
    // Newly-shipped default tiers (e.g. the gpt-* family) fill into an existing
    // on-disk pricing.json without clobbering the user's edited values.
    for (const [k, v] of Object.entries(DEFAULT_PRICING)) if (!p.tiers[k]) p.tiers[k] = v;
    for (const [k, olds] of Object.entries(SUPERSEDED_DEFAULTS)) {
      const row = p.tiers[k];
      if (row && !row.long && !row.earlier && olds.some((o) => RATE_FIELDS.every((f, j) => row[f] === o[j]))) p.tiers[k] = DEFAULT_PRICING[k];
    }
    for (const [k, v] of Object.entries(DEFAULT_PRICING)) { const was = rowBefore(v); if (was && require('util').isDeepStrictEqual(p.tiers[k], was)) p.tiers[k] = v; }
    return p;
  }
  /** r3145 unit 2: THE LIFT — the read again answered: the person's table (null: gone or torn, kept aside — the defaults) prices
   *  everything computed from now on. It WRITES NOTHING (r3748 must 5: no sync write on the hub's loop, from a timer, against the storage
   *  that just failed): the table lives in memory; the person's next save writes the file (their press, the release's road), and a file
   *  still gone or torn at the next start is that start's own (the constructor's first-start write, or a torn file's copy found again) */
  _pricesLifted(v, facts) {
    this._heldDefaults = null;
    const p = this._shapePricing(v || null, { write: false });
    this._pricingFile = p; this._pricing = this._withCatalog(p);
    this._pricesLift = { since: facts && facts.was ? facts.was.since : null, at: Date.now(), torn: facts && facts.setAside ? String(facts.setAside) : null };
  }
  /** the prices' hold: {file, code, since} while pricing.json could not be read — null when it reads (or in a fold worker's copy) */
  pricesHeld() { return this._pricingHold ? this._pricingHold.held() : null; }
  /** r4125 (the helper's law, r3986 — line 828's follow): a road that needs the TRUE prices and meets a hold asks after the hold has
   *  SETTLED ONCE in this life. `pricesSettling()`: this start's read was torn (the store-read answer, never a word of the helper's), so
   *  the helper's own verdict is still to come; `pricesSettled()` waits for it, bounded and off the loop, by the helper's own read
   *  again: a torn FILE lifts (the defaults — its confirmed lift, pricesTorn), a torn READ of a whole file lifts at the person's own
   *  prices, a file that cannot be read stays held → the hold's facts (null: the prices are known) */
  pricesSettling() { return !!(this._pricesStartTorn && this.pricesHeld()); }
  async pricesSettled({ boundMs = PRICES_SETTLE_MS, gapMs = 100 } = {}) {
    const end = Date.now() + boundMs;
    while (this.pricesSettling() && Date.now() < end) {
      try { await this._pricingHold.again(); } catch { }   // the helper's own try: one in flight, its own bounds (a try in flight answers false)
      if (this.pricesSettling()) await new Promise((r) => setTimeout(r, gapMs));   // NOT unref'd: an awaited wait, bounded — an unref'd one let a process with nothing else alive end mid-wait
    }
    return this.pricesHeld();
  }
  /** the words a person reads while held (null: not held) */
  pricesWords() { return this._pricingHold ? this._pricingHold.words() : null; }
  /** a lift from TORN bytes in this run: {copy, since} (the copy's base name) — null when none */
  pricesTorn() { const t = this._pricingHold && this._pricingHold.torn(); return t ? { copy: t.copy, since: t.since } : null; }
  /** what the usage answer carries about the prices: { held, torn, lifted } — the page says them in place */
  pricesFacts() { const held = this.pricesHeld(), torn = this.pricesTorn(); return held || torn || this._pricesLift ? { held: held || null, torn: torn || null, lifted: !held && this._pricesLift ? { since: this._pricesLift.since, at: this._pricesLift.at } : null } : null; }
  /** B-574d «usage-ledger-repairs» (lane nl-migrations): the prices file and the rebake's shards take their name only after ONE sync of
   *  the temp (src/fd-close.js renameSynced) — synchronous as before; a failed write, sync or close THROWS (the temp removed, the old file
   *  standing). The defaults at a first start and an old flat file's migration still swallow it (named, not cured: written again at the
   *  next start); the rebake's throw skips its marker (it runs again); setPricing's is the person's refusal. */
  _writeAtomic(f, data) { renameSynced(f + '.tmp', f, data, { where: `[usage-history] ${path.basename(f)}`, say: (l) => console.warn(l) }); }
  _shardFor(ts) { const d = new Date(ts); return path.join(this.dir, `events-${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}.ndjson`); }

  // Build claudeSessionId → {acct, mode, host, backend, name} from session-meta.
  // TTL-cached: data/ can live on network storage (real deployment: a FUSE NFS
  // mount where every readFileSync is a ~40ms round trip — 66 meta files took
  // 2.7s PER SCAN). Meta only affects labels/attribution of NEW events, so up
  // to 60s staleness is invisible.
  _metaMap() {
    if (this._metaMapCache && Date.now() - this._metaMapCache.at < 60000) return this._metaMapCache.map;
    const map = {};
    let files = [];
    try { files = fs.readdirSync(this.metaDir); } catch {}
    for (const fn of files) {
      if (!fn.endsWith('.json')) continue;
      let m; try { m = JSON.parse(fs.readFileSync(path.join(this.metaDir, fn), 'utf-8')); } catch { continue; }
      this._metaRow(map, m);
    }
    this._metaMapCache = { at: Date.now(), map };
    return map;
  }
  _metaRow(map, m) {
    const sid = m && (m.claudeSessionId || m.backendSessionId);
    if (sid) map[sid] = { acct: m.accountId || m._accountId || null, mode: m.mode || null, host: m.host || null, backend: m.backend || 'claude', name: m.name || null };
  }
  /** …the scan's road (usage-cpu U2 — the sync map read + parsed every meta file in one turn: 2.0 s held at a cold memo): the
   *  same map from the same files in the same order, the reads off the loop (fs.promises), META_SLICE files parsed a loop
   *  turn (the scan's own yield between slices), the same 60 s memo. */
  async _metaMapAsync() {
    if (this._metaMapCache && Date.now() - this._metaMapCache.at < 60000) return this._metaMapCache.map;
    const map = {};
    let files = [];
    try { files = (await fs.promises.readdir(this.metaDir)).filter((fn) => fn.endsWith('.json')); } catch {}
    for (let i = 0; i < files.length; i += META_SLICE) {
      const texts = await Promise.all(files.slice(i, i + META_SLICE).map((fn) => fs.promises.readFile(path.join(this.metaDir, fn), 'utf-8').catch(() => null)));
      for (const t of texts) { if (t === null) continue; let m; try { m = JSON.parse(t); } catch { continue; } this._metaRow(map, m); }
      if (typeof this._scanYield === 'function' && i + META_SLICE < files.length) await this._scanYield();
    }
    this._metaMapCache = { at: Date.now(), map };
    return map;
  }

  // Incrementally scan every transcript (Claude JSONLs + Codex rollouts),
  // appending new per-request events.
  // One-time repair of events baked with the old _acctAt fallback (which
  // attributed pre-binding history to the account's first attribution entry).
  // Only events whose sid HAS attribution entries are recomputed — for sids
  // without any, the baked value is the only record we have, leave it.
  // …UNLESS the readings repair EMPTIED that sid (2026-09-07 r2): when the
  // migration archives every attribution entry of a conversation, the baked
  // value is no longer "the only record we have", it is the record the
  // refuted rule wrote — and the sid is now missing from the map, so the
  // guard above would preserve it forever. reading-repair names those sids in
  // .attrib-emptied.json; for them `_acctAt` falls through to the session-meta
  // account, which is the un-refuted fallback the archive was meant to expose.
  // (B-f276, lane lg-providers s1126) read through the store-read law: missing ⇒ an empty list (nothing emptied yet); a read that FAILS
  // or bytes that do not parse ⇒ null, HELD — the re-bake does not run on it (an empty set would bake those conversations onto the
  // refuted account for good, its marker then written)
  _emptiedAttribSids() {
    let read; try { read = { text: fs.readFileSync(path.join(this.dir, '.attrib-emptied.json'), 'utf-8') }; } catch (e) { read = { error: e }; }
    const a = SR.storeAnswer(read, { valid: Array.isArray });
    if (a.state === 'data') return new Set(a.value);
    if (a.state === 'missing') return new Set();
    return null;
  }
  /** THE ACCOUNTS LIST UNREAD (主开发 r3060 Q1): the resolver server.js hands this history answers `{ held: true }` while the list
   *  could not be read — its one channel to the list's fact. Nothing is BAKED while it does: a baked row's kind is for good. */
  _accountsListHeld() { try { const r = this._resolveAccount ? this._resolveAccount(null) : null; return !!(r && r.held); } catch { return true; } }   // a resolver that throws is held (fail closed, r3197)
  _maybeRebakeAttribution() {
    const marker = path.join(this.dir, '.attrib-rebake-v1');
    if (this._rebaked) return;   // B-f8f8: done once, for good — its mark is looked for once a life of the hub, never at every walk
    try { if (fs.existsSync(marker)) { this._rebaked = true; return; } } catch {}
    if (this._rebakeRefused) return;   // B-574d (the slice's own read, F7): a rebake whose write failed waits for the next start — said once
    if (this._accountsListHeld()) return;   // r3060 Q1: never re-baked against an unread list (its marker NOT written: it runs at a later start)
    if (this._emptiedHeldUntil && Date.now() < this._emptiedHeldUntil) return;   // HELD: asked again only on the ladder (no read a scan)
    const emptied = this._emptiedAttribSids();
    if (!emptied) {   // HELD (B-f276, s1126): nothing re-baked and the marker NOT written — it runs once the list reads
      this._emptiedHeldUntil = Date.now() + SR.retryDelay(++this._emptiedTries || (this._emptiedTries = 1));
      if (!this._emptiedHeldSaid) { this._emptiedHeldSaid = true; console.warn('[usage-history] re-bake not run: the list of emptied conversations (usage-history/.attrib-emptied.json) could not be read or does not parse — nothing re-baked; it is read again by itself and the re-bake runs once it reads. Restore the file from a copy if its bytes are torn: moved away, it would read as «nothing emptied» and those conversations\' spend would stay on the refuted account'); }
      return;
    }
    this._emptiedHeldUntil = 0; this._emptiedTries = 0; this._emptiedHeldSaid = false;   // a later hold in the same run is said again
    const attrib = this._attribMap();
    const meta = this._metaMap();
    let shards = [];
    try { shards = fs.readdirSync(this.dir).filter((f) => /^events-\d{4}-\d{2}\.ndjson$/.test(f)); } catch {}
    let changed = 0, wrote = 0;
    for (const fn of shards) {
      const fp = path.join(this.dir, fn);
      let data = ''; try { data = fs.readFileSync(fp, 'utf-8'); } catch { continue; }
      const out = [];
      let dirty = false;
      for (const line of data.split('\n')) {
        if (!line) continue;
        let e; try { e = JSON.parse(line); } catch { out.push(line); continue; }
        // A row the ledger-by-slot backfill re-keyed (B-f69c) is PROVEN by the
        // slot record that names it — possibly the transition ledger, which this
        // walk cannot read — so no re-bake generation may re-derive it.
        if (e.sid && !e.slotRekeyedBy && (attrib[e.sid] || emptied.has(e.sid))) {
          const acct = this._acctAt(e.sid, e.ts, attrib, meta[e.sid]?.acct);
          // remote-host events (atype 'host') are attributed at ingest — the
          // LOCAL attribution log knows nothing about remote sids and would
          // silently re-bucket them to global here (2.127.0)
          if (e.atype !== 'host' && (acct || null) !== (e.acct || null)) {
            const ainfo = acct ? (this._resolveAccount(acct) || null) : null;
            e.acct = acct || null;
            e.atype = ainfo ? ainfo.type : (acct ? 'unknown' : 'global');
            e.aname = ainfo ? (ainfo.name || null) : null;
            dirty = true; changed++;
            out.push(JSON.stringify(e));
            continue;
          }
        }
        out.push(line);
      }
      if (dirty) {
        try { this._writeAtomic(fp, out.join('\n') + '\n'); wrote++; }
        catch (e) { this._rebakeRefused = true; if (wrote) this._rebuildInWorker('a re-attribution rewrote shards before a write failed'); throw e; }   // (F7) memory follows the shards that DID land; the marker stays unwritten
      }
    }
    if (changed) { this._rebuildInWorker('a re-attribution rewrote shards'); } // sizes may match — force a clean reload (the index re-checks its marks)
    try { fs.writeFileSync(marker, JSON.stringify({ at: Date.now(), changed })); this._rebaked = true; } catch {}
    if (changed) console.log(`[usage-history] re-attributed ${changed} events (pre-binding history → global)`);
  }

  /** ONE LOGICAL WALK, YIELDING (2.369.167, perf ⑥). Throttled (15 s) or
   *  already in flight ⇒ the SYNC `{skipped: true}` answer, exactly as before.
   *  Otherwise the walk runs as the walker's budgeted yielding form (the loop
   *  is handed back every `scanBudgetBytes`) and scan() returns its PROMISE of
   *  `{added, filesTouched}` — which is also what `scanSettled()` answers until
   *  the next scan starts. NO HALF LEDGER: nothing of a walk is visible before
   *  it settles — events are buffered and appended to the shards at the end,
   *  in slices (r10634 (9)), each reader capped at the sizes before them until
   *  the cursor write — and a reader that must see the freshest
   *  ledger (the /api/usage-stats route, the pool odometer, the popup's rid
   *  lookups) calls scan() then AWAITS scanSettled(). The promise never
   *  rejects: a failed walk logs and answers `{added: 0, filesTouched: 0, error}`. */
  scan(force = false, soonest = 15000) {
    if (this._scanning) return { skipped: true };
    try { this._maybeRebakeAttribution(); } catch (e) { console.error('[usage-history] rebake failed:', e.message); }
    // The Usage window fires a request per filter/range change — each used to
    // redo the full transcript stat-sweep (+ meta/attrib reload). Throttle:
    // new events land at most ~15s late; the 3-min background rescan and the
    // in-memory event cache (below) make requests read-only in the common case.
    // …and over at once where the clock on the wall was set back (B-54e3, 主开发 r16491): the difference is below nought then, for as long as the step was
    const pause = Date.now() - this._lastScanAt;
    if (!force && this._lastScanAt && pause >= 0 && pause < soonest) return { skipped: true };
    if (!force && this._pausedNow()) { this._walkPausedAt = this._walkPausedAt || Date.now(); return { skipped: true, paused: true }; }
    this._walkPausedAt = 0;
    this._scanForced = !!force;
    this._lastScanAt = Date.now();
    this._scanning = true; this._lastReWalked = 0; this._walkWaitSaid = false;
    this._scanPromise = this._walkAndAppend();
    return this._scanPromise;
  }

  /** 主开发 r15237 (4): A WALK THAT WAITS FOR THE DISK SAYS SO — `work` (the commit's mark, or one append with its turn in the shard's lane)
   *  still out after WALK_WAIT_MS ⇒ ONE journal line a walk, by its code word `walk-waits` — and (B-54e3, r15941 (3)) each call the walk itself
   *  makes on the conversations' own folders (`where`), which holds the walk, not the hub. The walk waits on, its rows in hand and its cursors
   *  unmoved; `_scanning` stands while it does, so scan() starts no second walk beside it. → what `work` answers */
  async _walkWait(what, work, where = 'the data folder') {
    const ms = this.walkWaitMs || WALK_WAIT_MS;
    const t = this._walkWaitSaid ? null : setTimeout(() => { if (this._walkWaitSaid) return; this._walkWaitSaid = true; console.warn(`[usage-history] walk-waits: the usage walk has waited ${Math.round(ms / 1000)} s for the disk of ${where} (${what}) — it waits on with its rows in hand, and no other walk starts beside it (said once a walk)`); }, ms);
    t?.unref?.();
    this._walkCall = { at: Date.now(), t0: performance.now(), place: where === 'the data folder' ? 'data' : 'conversations' };
    try { return await work(); } finally { clearTimeout(t); this._walkCall = null; }
  }

  /** the name a page is handed for a walk, and hands back (`again`): its count in this life of the hub — never a time (a clock set back would make every later walk an earlier
   *  one) · back → the count; a name of another life: 1, every walk of this one began after it; none: 0 */
  _walkName(no) { return `${this._walkLife}-${no}`; }
  walkNoOf(said) { const m = /^(\w{1,16})-(\d{1,12})$/.exec(String(said || '')); return !m ? 0 : m[1] === this._walkLife ? Number(m[2]) : 1; }
  /** since when every walk that ended has failed, or left something unread */
  _walkEndedBad(left = null) { this._walkBadAt = this._walkBadAt || Date.now(); this._walkBads++; this._walkLeft = left; }
  /** what the last walk that ended so could not read, for the owner's page alone (B-41bc unit 2, 主开发 r16491; never in the journal): its first place, and how many more */
  _leftWhere() { const l = this._walkLeft, p = (l && l.places) || []; return p.length ? { place: p[0], ...(p.length > 1 ? { more: p.length - 1, ...(l.more ? { over: true } : {}) } : {}) } : {}; }
  /** WHAT A PAGE IS TOLD OF THE WALK IN FLIGHT (B-54e3, 主开发 r16052) → null: none is; else { since (its start), stands: null | { since, place } } — `stands`:
   *  one call of it is out for WALK_STANDS_MS (or the mount door stops the walks), so the disk of `place` ('conversations' | 'data') does not answer. The figures and the look-ups told
   *  beside it are as of the last walk that ENDED. */
  walkState() {
    if (this._scanning) {
      const c = this._walkCall || this._passCall;
      return { since: this._walkFrom, stands: c && performance.now() - c.t0 >= (this.walkStandsMs || WALK_STANDS_MS) ? { since: c.at, place: c.place } : null };
    }
    if (!this._walkPausedAt) return null;
    let data = false; try { data = !!this._paused([this.dir]); } catch { }
    return { since: Date.now(), stands: { since: this._walkPausedAt, place: data ? 'data' : 'conversations' } };
  }

  /** The promise of the scan in flight, or of the last one (a reader awaits it
   *  before answering from the ledger — never a half-walked answer). `within` ms (B-54e3, 主开发 r15941): a decision on a clock, or a person who
   *  asked one message's cost, waits no longer than that — `{ walking: true }`, and it reads the ledger as of the last walk that ENDED (a
   *  walk's rows appear at its end, whole). With no bound: until the walk ends, however long its disk takes. */
  scanSettled(within = 0) {
    const settled = this._scanPromise || Promise.resolve({ added: 0, filesTouched: 0 });
    if (!(within > 0)) return settled;
    let t = null;
    return Promise.race([settled, new Promise((r) => { t = setTimeout(() => r({ walking: true }), within); t.unref?.(); })]).finally(() => clearTimeout(t));
  }
  /** a person's look-up waits for the walk until `until` (performance.now's clock) at the latest; that moment gone, it reads the ledger as it is */
  async _walkUntil(until) { const left = until - performance.now(); if (left > 0) await this.scanSettled(left); }
  /** the whole figures of the Usage window wait no longer than WALK_FIGURES_MS (B-54e3, 主开发 r16052): a walk that stands is told beside them (`walkState`) */
  figuresSettled() { return this.scanSettled(this.figuresWalkMs || WALK_FIGURES_MS); }
  /** are the rows of walk `no` in the ledger? That walk or a later one ended WELL (it left nothing unread for its storage's sake), and began no longer than WALK_FRESH_MS ago:
   *  a walk's rows are as old as its reads, however late it ended (one that stood for an hour brings hour-old figures) */
  walkIn(no) { return this._walkGoodNo >= Math.max(1, no) && this._walkAge() < WALK_FRESH_MS; }
  /** how long ago the last walk that ended well began: the larger of the two ages (主开发 r16491) — the clock that never steps does not count the time this machine slept, the one
   *  on the wall may have been set back */
  _walkAge() { return Math.max(performance.now() - this._walkGoodT, Date.now() - this._walkGood); }
  /** WHAT AN ANSWER SAYS OF ITS FIGURES' AGE (B-54e3) → {}: nothing, they are whole · { walk: { id, since, stands, failed? } }: they lack the newest usage (`walkState`; `id` =
   *  the walk that would bring it — the one out, else the next) · `failed` = { since, place?, more?, over? }: every walk that ended since then ended badly, so the reading fails (主开发 r16419); after ONE
   *  that did, the next one out now is «still being read» (r16491).
   *  `walking`: the ask's wait ended before the walk it waited for · `again`: that `id`, handed back by the page (`walkNoOf`). A first ask lacks it too when the last walk ended
   *  badly (it failed, it left something unread, the mount door stopped it, the accounts list is unread); no walk ever begun: nothing is said. · { asOf }: the walk the page
   *  lacked ended well but long ago, and the one begun after it is still OUT (walks that take minutes): whole, as of its start — else «so far» would never end there */
  walkTold(walking, again = 0) {
    const good = this._walkGoodNo, st = this.walkState(), next = this._scanning ? this._walkNo : this._walkNo + 1;
    const lacks = (no) => ({ walk: { stands: null, since: Date.now(), ...st, id: this._walkName(no), ...(this._walkBadAt && !(this._scanning && this._walkBads < 2) ? { failed: { since: this._walkBadAt, ...this._leftWhere() } } : {}) } });
    if (again > 0) {
      if (this.walkIn(again)) return {};
      if (good >= again && this._scanning && !st.stands) return { asOf: Math.round(Date.now() - this._walkAge()) };   // told in the wall clock's words of now, never a moment still to come
      return lacks(good >= again ? again : next);
    }
    const bad = !!this._walkPausedAt || (!this._scanning && this._walkNo !== good);
    return !walking && !bad && (!good || this.walkIn(0)) ? {} : lacks(next);
  }
  _askUntil() { return performance.now() + (this.askWalkMs || WALK_ASK_MS); }
  _pausedNow() { try { return !!this._paused([this.projectsDir, this.codexSessionsDir, this.dir]); } catch { return false; } }

  async _walkAndAppend() {
    let added = 0, filesTouched = 0; const from = this._walkFrom = Date.now(), no = ++this._walkNo, began = performance.now();
    let left = null;   // what the walk left unread (runUsageWalk's `unread`): said on the answer, below the block
    // r3060 Q1: THE WALK WAITS while the accounts list is unread — its cursors do not move, so its first pass after the lift (its own
    // next tick) bakes those events ONCE, by the read list; nothing baked before the hold is touched
    try {   // B-54e3: the wait below ENDS this walk like every other road (`finally`) — outside it `_scanning` stood until a restart and no walk ever ran again
      if (this._accountsListHeld()) { if (!this._accountsHeldSaid) { this._accountsHeldSaid = true; console.log('[usage-history] the ledger walk waits — the accounts list could not be read; nothing baked until it reads'); } this._walkEndedBad(); return { added: 0, filesTouched: 0, held: true }; }
      this._accountsHeldSaid = false;
      const meta = await this._metaMapAsync();
      this._lastMetaMap = meta; // reused by aggregate() for session-name labels
      const shardBuffers = {}, shardRids = {}; // shardPath → [lines] · their request ids, kept as each row is built (r10634 (9): the commit never parses a row again)
      const push = (ev) => {
        const shard = this._shardFor(ev.ts);
        (shardBuffers[shard] = shardBuffers[shard] || []).push(JSON.stringify(ev));
        (shardRids[shard] = shardRids[shard] || []).push(ev.rid ? String(ev.rid) : null);
        added++;
      };
      // ── ONE WALK (2.297.0, the twin-killer): the local ledger walk IS
      // src/usage-walker.js — the SAME module the device daemon runs for
      // remote machines (`usage-scan` op) and the shipped scanner mirrors for
      // checkout-less ssh hosts. Local invokes it IN-PROCESS with its own
      // cursor store injected (CS principle 2: shared implementation, not
      // mandatory socket transit). Enrichment (attribution / meta / pool /
      // account type) happens HERE because only the orchestrator holds those
      // maps — the walker stays a pure per-machine fact collector. Rotation
      // reset, byte cursors, subagent/workflow coverage, codex rollouts and
      // the rid/mid join fields are all the walker's single implementation
      // now; scripts/test-usage-walk-parity.mjs pins it against the shipped
      // scanner (the one remaining, documented copy).
      const cursorsAtStart = this._cursors;
      await this._walkWait('which account each conversation spent on', () => this._attribReady());   // B-f8f8: that log off the loop, before the walk's first row asks it
      const walk = await runUsageWalk({
        projectsDir: this.projectsDir,
        codexSessionsDir: this.codexSessionsDir,
        cursors: cursorsAtStart,
        // the per-tick byte budget: the walk hands the loop back every MiB
        budgetBytes: this._scanBudgetBytes,
        onBudget: async () => { await this._scanYield(); if (!this._scanForced && this._pausedNow()) throw Object.assign(new Error('paused'), { paused: true }); },
        aroundCall: (verb, call) => this._walkWait(verb, call, 'the conversations\' folders'),
        onEvent: (ev) => {
          // THE ATTRIBUTION IS ASKED AT THE EVENT (B-54e3, 主开发 r15941), never once before the walk: the hub lives on while a call of the walk
          // stands, so a pool may move a conversation, and it may spend on the new account, before the walk reads those lines. Booked by the
          // map of the walk's start they stay on the old account for good (the re-bake runs once a ledger). Kept in memory: read again only
          // when it was dropped
          const attrib = this._attribMap();
          const minfo = meta[ev.sid] || {};
          // A per-request identity override, when one is wired (see
          // setTruthLookup — nothing is, since 2026-09-07). The WALK is the
          // attribution: it resolves the credential link at record time and
          // every re-point of that link is recorded in
          // data/slot-transitions.jsonl. undefined = no override → walk.
          const tr = this._truthLookup ? this._truthLookup(ev.rid) : undefined;
          const acct = tr !== undefined ? tr : this._acctAt(ev.sid, ev.ts, attrib, minfo.acct);
          // `_nonPoolAcct` drops a pool id out of the ACCOUNT dimension; the
          // spend still flowed THROUGH that pool, so keep the tag rather than
          // losing it from the per-pool total (the walk has no attribution
          // entry to get it from — that is the same case).
          const pool = this._poolAt(ev.sid, ev.ts, attrib) || this._poolIdOf(minfo.acct);
          const ainfo = acct ? (this._resolveAccount(acct) || null) : null;
          push({
            rid: ev.rid,
            mid: ev.mid, // message.id join field (2.267.3, the est-2× incident)
            ts: ev.ts, sid: ev.sid,
            be: ev.be === 'codex' ? 'codex' : (minfo.backend || 'claude'),
            model: ev.model,
            effort: ev.effort, // codex reasoning effort (turn_context) — claude events carry none (undefined = not serialized)
            acct: acct || null,
            pool: pool || undefined, // billed THROUGH this pool (acct = its real target)
            atype: ainfo ? ainfo.type : (acct ? 'unknown' : 'global'),
            aname: ainfo ? (ainfo.name || null) : null,
            mode: minfo.mode || null,
            host: minfo.host || null,
            cwd: ev.cwd,
            // ORIGIN (2026-09-10): which KIND of transcript this request came
            // from, straight from the walk — the only place that knows, since
            // it is a fact about the FILE. cwd is already the parent project's
            // for an agent event; wcwd names the agent's own dir when it
            // differs (a git worktree), so "By project" stops listing every
            // throwaway worktree as a project of its own.
            wcwd: ev.wcwd,
            origin: ev.origin || 'main',
            wf: ev.wf, agent: ev.agent,
            i: ev.i, cw5: ev.cw5, cw1: ev.cw1, cr: ev.cr, o: ev.o,
            tier: ev.tier,
          });
        },
      });
      filesTouched = walk.filesTouched;
      // B-5278 (L3): the walk's dropped records (an id over its bound) are said once — this machine's own walk too
      if (walk.oversize) console.warn(require('./agentd/answer-caps.js').droppedSaid('this machine', walk.oversize, 'usage walk'));
      if (walk.notRead) console.warn(require('./agentd/answer-caps.js').notReadSaid('this machine', walk.notRead, 'usage walk'));   // row B-54e3: records past the line bound
      // round 3 (smaller 5): THE RE-WALK AFTER A KILL RE-APPENDS NOTHING IT ALREADY APPENDED — a kill between the shard append
      // and the cursor write re-walks those rows (20 kills: 1 128 rows for 152 request ids, compounding). The ledger knows
      // every request id it holds once warm: the walk waits for the warm (its rows are in memory; the checks below re-run
      // after the wait) and the commit skips every row whose id the ledger already has
      // ledger-boot-load round 2 — NOTHING WAITS ON A LOAD THAT IS FAILING (a first load whose tries failed kept this walk pending
      // for good: every later scan() answered skipped, GET /api/usage-stats and the rid / mid lookups awaited scanSettled() and
      // never reached their LOADING answer, the hub's own turns were not added): on the hub's first load the walk waits for the
      // TRY under way only — between tries it goes on at once and its commit dedups by the shards' tails (the cold road below)
      if (typeof this.whenWarm === 'function' && this._evCache) { try { if (this._booting()) { const b = this._boot; if (b && b.job) await this._withinTry(b.job, () => null, b); } else await this.whenWarm(); } catch { } } // follow-up: a hung try is waited for until its deadline only (the try's start + BOOT_READER_WAIT_MS)
      // ROUND 4 (true words 6): ON A COLD LEDGER — the boot's own order: the walk runs BEFORE the warm — the rows a killed walk
      // appended (its cursor write lost) are the TAIL of their shards: each shard this walk appends to has its last bytes read
      // (fs.promises, ≤ TAIL_DEDUP_MAX) and a row whose request id is there is not appended again (20 kills: bounded)
      // r7308 (the short-read law, lane card-door-in-chat): a tail read short of what it asked at its start, or any error but «no
      // shard yet», is «not read»: this walk is dropped before anything is appended (as a reloaded cursor store drops it below) —
      // never rows appended again because their request ids were in bytes not read. The next scan walks again from the same cursors
      let tailRids = null, tailUnread = null, tailCause = null;
      if (!this._evCache || (typeof this.ledgerLoading === 'function' && this.ledgerLoading())) {
        tailRids = new Set();
        for (const [shard, lines] of Object.entries(shardBuffers)) {
          if (!lines.length) continue;
          let fh = null;
          try {
            fh = await fs.promises.open(shard, 'r');
            const st = await fh.stat(), want = Math.min(TAIL_DEDUP_MAX, Math.max(TAIL_DEDUP_MIN, 2 * lines.reduce((a, l) => a + l.length + 1, 0))), n = Math.min(st.size, want);
            const b = Buffer.alloc(n); let got = 0;
            while (got < n) { const { bytesRead } = await fh.read(b, got, n - got, st.size - n + got); if (!(bytesRead > 0)) break; got += bytesRead; }
            if (got < n) { tailUnread = `${path.basename(shard)}: ${got} of ${n} bytes`; tailCause = `${path.basename(shard)}|short`; break; }
            for (const l of b.toString('utf8').split('\n')) { if (!l) continue; let rid = null; try { rid = JSON.parse(l).rid; } catch { rid = null; } if (rid) tailRids.add(rid); }
          } catch (e) { if (!(e && e.code === 'ENOENT')) { tailUnread = `${path.basename(shard)}: ${(e && e.code) || (e && e.message) || e}`; tailCause = `${path.basename(shard)}|${(e && e.code) || 'error'}`; break; } } finally { try { if (fh) await fh.close(); } catch { } }
        }
        if (!tailUnread && this._tailSaid) this._tailSaid.clear();   // r7436 (2): read whole again — a later fault is said anew
      }
      if (tailUnread) {   // r7436 (2): a lasting fault is said ONCE a cause (each scan still drops its walk while it stands)
        if (!(this._tailSaid ||= new Set()).has(tailCause)) { this._tailSaid.add(tailCause); console.warn(`[usage] a shard's tail was not read (${tailUnread}) — this walk appends nothing; the next scan walks again from the same cursors (said once while this cause stands)`); }
        this._walkEndedBad();   // (B-54e3) a page is told that the reading fails, and since when
        return { added: 0, filesTouched, dropped: 'tail-unread' };
      }
      // r10634 (9): A COMMIT THAT STOPPED BETWEEN TWO SLICES (a kill, a stop) left COMMIT_MARK — each shard's size and inode before
      // the first slice of every commit since the cursors last landed. Its rows are EXACTLY the bytes after that size: read here off
      // the loop, a slice a turn, and their request ids refused at the commit (the cold tail road above reads at most TAIL_DEDUP_MAX —
      // a stopped commit past it would come back twice). A shard rewritten since (another inode, or shorter) is left to the roads
      // above; a read that fails or comes short drops this walk, as the short-read law above does
      const unlanded = await this._unlandedRids(Object.keys(shardBuffers).map((sh) => path.basename(sh)));
      // r10917 S4: the mark's own «said once» keys, in a set of their own (the cold tail road clears its set at every whole read): said once
      // a cause, and again when a fault comes back after the mark read well
      if (!(unlanded && unlanded.unread) && this._markSaidKeys) this._markSaidKeys.clear();
      if (unlanded && unlanded.unread) {
        if (!(this._markSaidKeys ||= new Set()).has(unlanded.cause)) { this._markSaidKeys.add(unlanded.cause); console.warn(`[usage] the rows a stopped commit left were not read (${unlanded.unread}) — this walk appends nothing; the next scan walks again from the same cursors`); }
        this._walkEndedBad();
        return { added: 0, filesTouched, dropped: 'unlanded-unread' };
      }
      // A repair re-read the cursor store WHILE this walk was parked at a
      // budget point (reloadCursors after a migration): the walk advanced the
      // map the repair replaced, so writing it back would resurrect what the
      // repair dropped (the 2.369.85 class). Drop this walk whole — the next
      // scan re-walks from the repaired cursors; nothing was appended yet.
      if (this._cursors !== cursorsAtStart) return { added: 0, filesTouched, dropped: 'cursors-reloaded' };
      // lane ci-351-reds (2026-10-24): the hourly prune's stat pass — one stat per cursor, 8 587 on the measured boot = a
      // 105 ms tick, 243–268 ms on the hosted runners — runs HERE in CURSOR_SLICE_MS slices through the walk's own yield,
      // before the commit point (the reload check below covers its turns too); its drops land AT the commit, as before
      const deadFacts = Date.now() - (this._cursorsPrunedAt || 0) >= CURSOR_PRUNE_MS ? await this._deadCursorsSliced(walk.cursors) : undefined;
      if (this._cursors !== cursorsAtStart) return { added: 0, filesTouched, dropped: 'cursors-reloaded' };

      // THE COMMIT (r10634 (9): in slices, below — no reader sees a slice before the cursor write: the readers' cap). B-6ded: the walk advanced its OWN copies of the cursors (src/usage-walker.js);
      // they become this ledger's map only below, once every row is in its shard — a walk the mount gate stopped, one that
      // threw, or an append that failed leaves `_cursors` as the walk found it, and the next walk re-reads those bytes
      let appendedNow = false, reAppended = 0;
      const knows = this._evCache && !(typeof this.ledgerLoading === 'function' && this.ledgerLoading()) ? (id) => this.ledgerKnowsId(id) : tailRids ? (id) => tailRids.has(id) : null;
      // B-6ded list 4: the rows a commit that did not complete DID append (one shard written, the next refused). The walk
      // after it re-reads their bytes, and a warm cache has not loaded them (our append only marks it for a re-check), so
      // this set is how the filter knows them until a commit completes — on the cold road the shards' tails know them too
      const partial = this._partialRids || null, stopped = unlanded && unlanded.ids && unlanded.ids.size ? unlanded.ids : null;
      const refuses = partial || stopped ? (id) => (partial && partial.has(id)) || (stopped && stopped.has(id)) || !!(knows && knows(id)) : knows;
      // r10634 (9) (lane hub-loop-stalls — at 80 live conversations the boot's longest named hold was this commit's ONE turn, its
      // filter JSON-parsing every row again for its id): THE COMMIT IN SLICES. The filter reads the ids kept as each row was built;
      // the rows go to their shards at most COMMIT_SLICE_BYTES an append, each slice ONE append off the loop in its shard's lane
      // (B-574d: written and synced before the next; a dedup's last step waits for the lane, so it meets a slice whole or not at
      // all). Before the first slice COMMIT_MARK keeps each
      // shard's size since the cursors last landed (a stop between two slices: the next walk reads exactly what landed, above);
      // while the slices run a reader of the ledger reads each shard only up to its size before them (_commitCaps — NO HALF LEDGER:
      // the rows appear at the cursor write, as before); the mark goes when cursors that hold this commit have LANDED (r10737 R4)
      const sliceBytes = Math.max(1, Number(this._commitSliceBytes) || COMMIT_SLICE_BYTES);
      const order = Object.keys(shardBuffers).filter((sh) => shardBuffers[sh].length);
      const landed = [];
      let markGen = null;
      if (order.length) {
        markGen = await this._walkWait(COMMIT_MARK, () => this._markUnlanded(order, unlanded && unlanded.mark));   // written and synced OFF the loop, landed before the first slice
        if (this._cursors !== cursorsAtStart) { this._liftCaps(); return { added: 0, filesTouched, dropped: 'cursors-reloaded' }; }
      }
      try {
        let slice = 0;
        for (let si = 0; si < order.length; si++) {
          const shard = order[si], lines = shardBuffers[shard], rids = shardRids[shard] || [];
          for (let i = 0; i < lines.length;) {
            const keep = [], keptIds = []; let seen = 0;
            for (; i < lines.length && (seen === 0 || seen + lines[i].length + 1 <= sliceBytes); i++) {
              seen += lines[i].length + 1;
              const rid = rids[i];
              if (rid && refuses && refuses(rid)) { reAppended++; continue; }
              keep.push(lines[i]); keptIds.push(rid);
            }
            // r10917 S2 (R2's edge): the shard's LAST slice writes its line end even with no row in it — a torn tail that is a whole row lacking only
            // its line end is counted once at once, never left waiting for a later append (the same append, the same site)
            const endNl = !keep.length && i >= lines.length && !!(this._commitNeedNl && this._commitNeedNl.has(shard));
            if (keep.length || endNl) { appendedNow = true; const torn = this._commitNeedNl && this._commitNeedNl.delete(shard); const text = (torn ? '\n' : '') + (keep.length ? keep.join('\n') + '\n' : '');   // r10737 R2: a torn last line (a kill inside an append) never eats this row
              await this._walkWait(path.basename(shard), () => this._lanes.run(shard, () => this._lanes.append(shard, { name: 'usage-shards.write', text }))); if (keep.length) landed.push(keptIds); if (this._evCache) this._evCache.checkedAt = 0; } // our own append ⇒ next _loadEvents re-checks
            slice++;
            const more = i < lines.length || si < order.length - 1;
            if (this._onCommitSlice) this._onCommitSlice({ slice, shard: path.basename(shard), last: !more });
            if (more) {
              await this._scanYield();
              if (this._cursors !== cursorsAtStart) { this._liftCaps(); return { added: 0, filesTouched, dropped: 'cursors-reloaded' }; }   // a repair reloaded the cursor store mid-commit: the mark stays, the next walk refuses what landed
            }
          }
        }
        // round 429: rows a FAILED append left in a shard were refused above as there already, and no append of this commit synced them: synced before the cursors pass them
        for (const shard of order) if (this._lanes.owes(shard)) await this._walkWait(path.basename(shard), () => this._lanes.run(shard, () => this._lanes.settle(shard)));
      } catch (e) {   // B-6ded list 4: an append failed after others landed — what landed is known to the next walk's filter
        if (landed.length) { const p = this._partialRids || (this._partialRids = new Set()); for (const ids of landed) for (const rid of ids) if (rid) p.add(rid); }
        this._liftCaps();
        throw e;
      }
      if (this._cursors !== cursorsAtStart) { this._liftCaps(); return { added: 0, filesTouched, dropped: 'cursors-reloaded' }; }   // B-574d: the last slice waits for its landing too — the same answer as between two slices
      added -= reAppended;
      if (reAppended) console.log(`[usage-history] the walk met ${reAppended} request${reAppended === 1 ? '' : 's'} the ledger already holds (a re-walk after a lost cursor write${tailRids ? ' — the ledger cold: its shards\' tails read' : ''}${stopped ? ' — a stopped commit\'s rows read' : ''}) — not appended again`);
      this._lastReWalked = reAppended;
      // r5919 (1) (the pace unit): THE CURSORS AT THEIR PACE — a kill before they land costs a RE-WALK, never a second count:
      // the next walk's commit drops every row whose request id the ledger holds (warm: its ids; cold: each shard's tail, read
      // above), and behind any gap the readers' id dedup keeps the first copy (_take). Round 2's «the cursors are the writer's
      // next write» bought only a shorter re-walk (test-store-writer ⑦ reads both)
      this._cursors = walk.cursors;
      this._partialRids = null; // a commit completed: what an earlier one left half-done is in the shards and behind the cursors
      if (markGen != null) this._markCommittedGen = markGen;   // r10737 R4: the cursor write that holds this commit removes its mark when it LANDS
      this._writeCursors(deadFacts);
      this._liftCaps();   // the readers read on: every row of the pass is in its shard, the cursors handed to the writer
      if (markGen != null && this._cursorsJson === JSON.stringify(this._cursors)) await this._clearUnlandedIf(markGen);   // already on disk (nothing owed)
      if (appendedNow) await this._absorbStepped(); // usage-cpu U5: the rows it appended are in the cache, taken a slice a turn, before the scan settles (B-9a2a: a long landing is no disk that does not answer; a call of the pass that stands is: _passCall)
      this._lastScan = Date.now(); left = walk.unread || null;
      // B-54e3 (主开发 r16419): A WALK THAT LEFT SOMETHING UNREAD for its storage's sake did not end well: what it read is in, the newest usage is not known to be
      if (!left) { this._walkGood = from; this._walkGoodNo = no; this._walkGoodT = began; this._walkBadAt = 0; this._walkBads = 0; this._walkLeft = null; this._walkLeftSaid = false; }
      else { this._walkEndedBad(left); if (!this._walkLeftSaid) { this._walkLeftSaid = true; console.warn(`[usage-history] the usage walk left part of the conversations' folders unread (${left.code}): what it read is in, the rest is read by a later walk (said once until one reads them all)`); } }
    } catch (e) {
      if (e && e.paused) { this._walkPausedAt = Date.now(); return { added: 0, filesTouched: 0, paused: true }; } // the mount-health gate stopped it mid-walk (the cursors as it found them)
      this._walkEndedBad(); console.error('[usage-history] scan failed:', e && e.message);
      return { added: 0, filesTouched, error: String((e && e.message) || e) };
    } finally { this._scanning = false; if (this._commitCaps) this._liftCaps(); }   // r10737 R3: never left capped, whatever road the walk took
    return { added, filesTouched, reWalked: this._lastReWalked || 0, ...(left ? { unread: { n: left.n, code: left.code } } : {}) };
  }

  /** Remote-host events (2.127.0): ingest the NDJSON a host-side
   *  vibespace-usage-scan run returned. Attribution is baked per host
   *  (acct 'host-<id>', atype 'host') so remote usage NEVER mixes with local
   *  accounts; rid is namespaced per host. Appends to the SAME monthly shards,
   *  so aggregation/window filters just work.
   *  THE LEDGER LAW (lane ledger-dedup-law F1, B-7f9e): a re-emission costs ZERO bytes — an event whose rid the target
   *  shard already holds (the ingest's own rid index, `_ingestIndex`) or that the batch already carried is counted as a
   *  duplicate and never appended (the read-time dedup absorbed it, while a never-committed device cursor re-sent the same
   *  window at every harvest and the shard grew 23.8 GiB). → `{added, appended, duplicates, held?, paused?, pausedMonths?,
   *  holdFailed?, ack}` (`added` = `appended`, the callers' old field; r4: `held` = this batch's rows of a month out of
   *  shape, HELD beside the ledger — that month paused (`paused` = the first such month's record, `pausedMonths` every one,
   *  r5), every other month appended; r5: `holdFailed` = [{month, shard, error}] — a month whose hold could not be written;
   *  `ack` = `ackOf` of this answer) | `{…, deferred, ack: false}` (a big shard's index or a big hold still loading in steps
   *  — nothing appended; the device keeps the events). `cursors` (F2): the device cursor this batch was read from —
   *  committed beside the ledger AFTER the appends and the holds (the hub's durable ingest IS the commit) when the batch is
   *  ACKED (r5: the push road's verdict, the same function). Write order: hold → ledger → cursor — crash-safe (a crash
   *  between two re-sends rows that cost zero bytes). B-574d: THE APPENDS ARE OFF THE LOOP — an answer that waits for rows to
   *  land is a PROMISE (rejected where the synchronous append threw), and the ack and the cursor follow rows written AND synced.
   *  ANOTHER MACHINE'S CLOCK (row B-4276, 主开发 r19388): `lead` = how far that machine's clock is off this one's, ms (ahead over 0, behind below 0; 0: within the slack, or not
   *  said). Who paid is asked of records the hub wrote by ITS clock, and once for good: the row is moved by it first. THE MACHINE'S OWN TIME STAYS THE ROW's IDENTITY: it stands beside
   *  the hub's as `mts`, and it alone chooses the month's file, whose index of ids says «this one is here already». The lead is never the same twice; chosen by the moved time a row
   *  that comes again near a month's end would go to another file, and stand twice. Such a row carries `mts` whatever the lead was: `ts` is then the hub's time.
   *  A ROW FROM MORE THAN A DAY BEFORE THAT MACHINE'S OWN NOW IS LEFT AS IT IS: what its clock is off by now proves nothing of it (a machine that slept is paired: months of right rows come). */
  ingestRemoteEvents(hostId, hostName, text, { cursors = null, since = null, lead = 0 } = {}) {
    // r3060 Q1: a paired machine's rows are not baked while the accounts list is unread: DEFERRED, so unacked (ackOf) — the device
    // walks them again and they land once the list reads
    if (this._accountsListHeld()) return { added: 0, appended: 0, duplicates: 0, deferred: true, held: true };
    let added = 0;
    const shardBuffers = {};
    for (const line of String(text || '').split('\n')) {
      if (!line.trim()) continue;
      let e; try { e = JSON.parse(line); } catch { continue; }
      if (!e || !e.rid || !e.ts) continue;
      const own = Number(e.ts) || Date.now() + lead, by = own < Date.now() + lead - 86400e3 ? 0 : lead, ts = own - by;
      // ── PER-ACCOUNT attribution for remote events (2.294.0, R4 deliverable;
      // the owner's live complaint: a remote message's billing row could only
      // say "<host>'s machine login"). VibeSpace ALREADY knows which account
      // it spawned a remote session with — writeSessionMeta records it into
      // attribution.ndjson exactly like a local one — and the walker carries
      // the session id, so the by-time walk resolves the real account.
      // FALLBACK STAYS HONEST: a session VibeSpace did not spawn (an external
      // terminal on that machine, or one predating attribution) has no entry,
      // and those keep the host bucket rather than being invented into some
      // account. atype 'host' therefore now means "billed by that machine's
      // own login", which is what it always claimed. ──
      const attrib = this._attribMap();
      const resolved = e.sid ? this._acctAt(e.sid, ts, attrib, null) : null;
      const rinfo = resolved ? (this._resolveAccount(resolved) || null) : null;
      const rpool = e.sid ? this._poolAt(e.sid, ts, attrib) : null;
      const ev = {
        rid: `h:${hostId}:${e.rid}`,
        // JOIN-FIELD completeness (adversarial review): when the host
        // transcript record had no requestId the walker's rid FELL BACK to
        // msg.id and omitted mid — the namespaced 'h:<host>:msg_X' then
        // matched neither of _liveDelta's id sets, so that request counted
        // TWICE in the live odometer forever (the ring has no age-out).
        mid: e.mid || (/^msg_/.test(String(e.rid || '')) ? e.rid : undefined),
        ts, mts: by ? own : undefined,
        sid: e.sid || null,
        be: e.be === 'codex' ? 'codex' : 'claude', // v2 walkers emit codex rollout events too
        model: e.model || null,
        effort: e.effort || undefined, // codex per-turn effort (walker v3) — absent for claude
        acct: resolved || hostId, // host ids are already 'host-…' — distinct from acct-/sub-/cxs- account ids
        pool: rpool || undefined,
        atype: resolved ? (rinfo ? rinfo.type : 'unknown') : 'host',
        aname: resolved ? (rinfo ? (rinfo.name || null) : null) : (hostName || hostId),
        mode: null,
        host: hostId,
        cwd: e.cwd || null,
        // Origin fields ride in from the host-side walker (the shipped scanner
        // stamps them from 2026-09-10). A scanner too old to know them leaves
        // the event WITHOUT an origin rather than claiming 'main': a remote
        // machine that runs workflows is exactly where the agent split matters,
        // so inventing the answer here would be a lie about the busiest case.
        wcwd: e.wcwd || undefined,
        origin: e.origin || undefined,
        wf: e.wf || undefined, agent: e.agent || undefined,
        i: e.i || 0, cw5: e.cw5 || 0, cw1: e.cw1 || 0, cr: e.cr || 0, o: e.o || 0,
        tier: e.tier || null,
      };
      const shard = this._shardFor(own);
      (shardBuffers[shard] = shardBuffers[shard] || []).push({ rid: ev.rid, ts: ev.ts, line: JSON.stringify(ev) });
      added++;
    }
    return this._ingestBatch(hostId, hostName, shardBuffers, added, { cursors, since });
  }
  /** THE HOST ROWS' ONE APPEND (the ingest's months and a drained hold's slices) — B-574d (r15199 (3)): off the loop, each month in its
   *  shard's lane, one month after another → Promise of {appended, duplicates, lastTs, lastRid}, answered once every month's rows LANDED
   *  (written and synced); the first append that fails rejects it (the months after it are not appended, as the synchronous form threw).
   *  `batch`: the ids this batch already gave (one set for all its months). */
  async _appendRemote(shardBuffers, shards, batch = new Set()) {
    const sum = { appended: 0, duplicates: 0, lastTs: 0, lastRid: null };
    try {
      for (const shard of shards) await this._lanes.run(shard, () => this._appendMonth(shard, shardBuffers[shard], batch, sum));
    } finally { if (sum.appended || (this._owes && this._owes.size)) this._absorbStepped(); }   // usage-cpu U5: the host's rows taken a slice a turn (a reader before the end takes over within the bound)
    return sum;
  }
  /** One month's rows, in its shard's lane: judged against the index AS THE SHARD STANDS NOW (every append before this one has landed: a
   *  row a second batch carries too is a duplicate, never twice in the file), appended, then told to the index. */
  async _appendMonth(shard, rows, batch, sum) {
    for (let waits = 0, replaced = 0; ;) {
      if (!this._ingestIndex(shard)) {   // the shard moved since the batch was judged (a rewrite): its index is read again first, off the loop
        if (++waits > 3) { const f = this._ixFails && this._ixFails.get(shard); throw Object.assign(new Error(`the month's index could not be read${f ? ` (${f.code})` : ''}`), { code: 'ledger-index-loading' }); }
        const again = this._ingestIx.get(shard); await (again && again.loading); continue;
      }
      const ix = this._ingestIx.get(shard), keep = [];
      let duplicates = 0;
      for (const e of rows) { if (ix.rids.has(e.rid) || batch.has(e.rid)) { duplicates++; continue; } batch.add(e.rid); keep.push(e); }
      if (keep.length) {
        // r10917 S1 (R2's law on this writer — the remote ingest and the hold drain both append here): a shard whose index stopped short of
        // its end at its last read (a torn last line, a kill inside an append) gets a line end before these rows — never glued to the fragment
        const torn = Number.isFinite(ix.fileSize) && ix.fileSize > ix.size;
        const text = (torn ? '\n' : '') + keep.map((e) => e.line).join('\n') + '\n';
        let r = null; const was = this._lanes.standing();
        ix.appending = true;   // the index is not read while its own rows are on their way: they are told to it below, once
        try { r = await this._lanes.append(shard, { name: 'usage-shards.write', text }); } catch (e) {
          if (!e || e.code !== 'ledger-file-replaced' || ++replaced > 2) throw e;
          for (const x of keep) batch.delete(x.rid);   // a repair renamed its rewrite in under these rows: judged again against the new file
          continue;
        } finally { ix.appending = false; if (this._evCache) this._evCache.checkedAt = 0; this._owe(this._lanes.begunSince(was).filter((fn) => fn === path.basename(shard))); } // our own append ⇒ next _loadEvents re-checks (2.369.36 throttle) · B-9a2a: owed until read back, one that failed too (its bytes may be there) — not one refused at its open: it wrote nothing
        for (const e of keep) ix.rids.add(e.rid); ix.rows = (ix.rows || 0) + keep.length; // the index knows what it appended (and where the shard ends now)
        // r12634 h4 (lane lg-providers, 主开发 r12671): a stat that FAILED after the append cannot say where the shard ends now — the month's
        // index is DROPPED (read again whole at the next ingest, off the loop where large: each row counted once), never its old size kept
        // beside the rows it has counted (its tail read again counted them twice: a month paused «ratio» when it is not)
        if (r.size === null) this._appendStatFailed(shard, ix, r.error);
        else { if (!ix.ino) ix.ino = r.ino; if (r.ino === ix.ino) { ix.size = r.size; ix.fileSize = r.size; } if (this._appendStatSaid) this._appendStatSaid.delete(shard); }
        for (const e of keep) if (e.ts >= sum.lastTs) { sum.lastTs = e.ts; sum.lastRid = e.rid; }
        sum.appended += keep.length;
      }
      if (duplicates && !keep.length) await this._lanes.settle(shard);   // round 429: rows a FAILED append left there are duplicates now, and nothing synced them — synced before they are answered (an append's own sync takes them along)
      sum.duplicates += duplicates;
      return;
    }
  }
  /** r12634 h4: the month's ingest index dropped after an append whose stat FAILED — said once a stretch, by the month, with its code */
  _appendStatFailed(shard, ix, e) {
    if (this._ingestIx.get(shard) === ix) this._ingestIx.delete(shard);
    const said = this._appendStatSaid || (this._appendStatSaid = new Set());
    if (said.has(shard)) return;
    said.add(shard);
    try { console.warn(`[usage] the usage ledger file of ${path.basename(shard).slice(7, 14)}: its size after an append could not be read (${(e && e.code) || 'ESTAT'}) — its ingest index is read again whole at the next ingest (each row counted once)`); } catch { }
  }
  /** usage-cpu U5 — THE BYTES THE HUB APPENDED ARE TAKEN STEPPED: a scan's (or a host batch's) new shard bytes were taken by the
   *  NEXT sync reader's pass, every slice in its one turn (1.5 s held). The hub's ledger (`firstLoadInWorker`) takes them in a pass of
   *  WARM_SLICE_BYTES a loop turn. Elsewhere the next reader takes them, as before. → a promise that resolves when they are in the
   *  cache. `c.absorbed` = the rows each step took (test-usage-trim §7).
   *  B-9a2a — NOR IS THE DISK ASKED ON THE LOOP: the folder's listing, a stat a shard, the append-only proof and the new bytes were read
   *  in the turn of whichever reader came first in a second: a disk that did not answer held the whole hub, a second look after
   *  the first. Now ONE pass at a time (`c.absorbing`) looks ASIDE (_lookAside), then lands what it found; every reader answers from what is
   *  loaded, as at the start. Up to TAKEOVER_MAX_BYTES the new bytes are read whole BEFORE the first row lands, so a sync reader that
   *  comes between two steps lands the rest itself, from memory (_loadEvents): it never counts half a pass. More than that is read
   *  a slice at a time and is «loading» until its end (ledgerLoading; the async readers wait for this pass). */
  _absorbStepped() {
    const c = this._evCache;
    return !this.firstLoadInWorker || !c || c.booting ? Promise.resolve() : this._absorb(c);
  }
  /** ROWS OF THE HUB'S OWN NOT READ BACK YET (rowsUnderWay), by their month's file: `_owes` = Map(file name → { at, wall, since, part }). `at`: owed since
   *  (performance.now's clock), `wall`: the same instant as a page is told it; `since`: that of the first append after the pass under way BEGAN, which it may not have
   *  seen (null: none). A pass that landed ends the debt of every file it read TO ITS END, or moves it up to `since` (_owedRead): rows that keep coming are not late
   *  while each pass brings its own in. `_ownAt`: each file's newest append — a cache built in the worker was read before some of them (_swapCache). Owed is only
   *  what may be in the file: an append that BEGAN (ShardLanes' own mark), however it ended. */
  _owe(shards) {
    if (!this.firstLoadInWorker) return;
    const t = { at: performance.now(), wall: Date.now() };
    for (const sh of shards) {
      const month = path.basename(sh), d = this._owes.get(month);
      this._ownAt.set(month, t.at);
      if (!d) this._owes.set(month, { ...t, since: t, part: false }); else if (d.since === null) d.since = t;
    }
  }
  /** What the pass that landed read (`shards`: its look's) is owed no more → is there a file with rows that came while it ran? A file it could NOT read stays owed where the
   *  rows are this hub's own; another month's never holds them (a link to a disk that is gone: said once, _sayUnread). One that is no longer there owes nothing. One it did not
   *  read TO ITS END stays owed too: it stopped at a commit's cap (`short`: looked at again at the lift), or found the file rewritten (`why`: the worker's cache, swapped in, looks).
   *  What the pass brought in, a figure kept meanwhile lacks: whoever keeps one is told since when (onOwedRead). */
  _owedRead(shards) {
    let more = false, from = null;
    for (const [fn, d] of [...this._owes]) {
      const at = shards.get(fn);
      if (at === null ? this._ownAt.has(fn) : at && (at.why || at.short)) { if (at && at.short && d.since !== null) more = true; continue; }   // the caps were lifted while it ran (_liftCaps): the next pass, at once
      from = from === null ? d.at : Math.min(from, d.at);
      if (d.since === null) this._owes.delete(fn); else { Object.assign(d, d.since, { since: null, part: false }); more = true; }
    }
    if (from !== null && this._onOwedRead) { try { this._onOwedRead(from); } catch (e) { console.warn(`[usage] the figures kept before the ledger's new rows were not let go (${(e && e.code) || (e && e.name) || 'error'})`); } }
    return more;
  }
  /** A pass's own call to the data folder's disk, held while it is out: «the disk has not answered» is said of a call, never of a long landing (walkState, _noteOwed). */
  async _diskAsk(work) {
    const c = this._passCall = { at: Date.now(), t0: performance.now(), place: 'data' };
    try { return await work; } finally { if (this._passCall === c) this._passCall = null; }
  }
  /** The one pass under way, or a new one → a promise that never rejects. */
  _absorb(c) {
    if (c.absorbing) return c.absorbing;
    c.absorbed = [];
    const p = this._absorbPasses(c).finally(() => { if (c.absorbing === p) c.absorbing = null; });
    return (c.absorbing = p);
  }
  async _absorbPasses(c) {
    for (;;) { // rows that came while a pass ran are taken by the next one, which the same promise waits for
      for (const d of this._owes.values()) d.since = null;
      let read = null;
      try { read = await this._absorbPass(c); } catch (e) {
        if (!this._lookSaid) { this._lookSaid = true; console.warn(`[usage] the usage ledger's files could not be read (${(e && e.code) || (e && e.name) || 'error'}) — the usage figures stay as they were last read; they are looked at again at the next ask (said once until they are read)`); }
      }
      if (!read || this._evCache !== c) return;
      this._lookSaid = false;
      if (!this._owedRead(read)) return;
    }
  }
  /** ONE PASS: the look aside, then its rows a slice a turn → the look's shards when all it saw has landed, else null. */
  async _absorbPass(c) {
    c.checkedAt = Date.now();
    const look = await this._diskAsk(this._lookAside(c));
    if (!look || this._evCache !== c) return null;
    if (!c.whole) { // no whole cache to keep serving, and a shard is no longer the one it read: dropped; the next ask starts the first load again, off the loop
      const gone = [...c.consumed.keys()].find((fn) => !look.shards.has(fn)), why = gone ? `a shard vanished (${gone})` : [...look.shards.values()].map((at) => at && at.why).find(Boolean);
      if (why) { this._rebuildInWorker(why, c); return null; }
    }
    const gen = this._loadSteps(WARM_SLICE_BYTES, TRIM_BATCH_ROWS, look);
    c.look = look;
    let took = 0;
    try {
      for (;;) {
        if (c.pending === gen) c.pending = null;
        const n0 = c.events.length + c.cold.n, r = gen.next();
        c.absorbed.push(c.events.length + c.cold.n - n0); took += c.events.length + c.cold.n - n0;
        if (r.done) return look.landed ? look.shards : null;
        c.pending = gen;
        if (r.value) { const { fn, from, to } = r.value, at = look.shards.get(fn); at.buf = null; at.buf = await this._diskAsk(this._readAside(fn, at.st, from, to)); at.from = from; if (!at.buf) return null; }
        else await new Promise((res) => setImmediate(res));
        if (this._evCache !== c) return null;
      }
    } finally {
      if (c.pending === gen) c.pending = null;
      c.look = null;
      if (!look.landed) {
        try { gen.return(); } catch { }
        // PART OF A LONG PASS STANDS IN THE CACHE: what is left of its files is owed, and said at once («loading», _rowsLate) — a count now is of half a pass
        if (look.big && took && this._evCache === c) for (const [fn, at] of look.shards) if (at && !at.why && at.lim > (c.consumed.get(fn) || 0)) { const d = this._owes.get(fn); if (d) d.part = true; else this._owes.set(fn, { at: performance.now(), wall: Date.now(), since: null, part: true }); }
      }
    }
  }
  /** THE SHARDS AS THEY ARE NOW, asked off the loop, one after the other (never four of the thread pool's four threads on a disk that
   *  does not answer) → Map(file name → its stat, or null: not read, its code in `unread`). «No folder yet» is no shard; any other error is thrown. */
  async _shardStats(unread = null) {
    let names = [];
    try { names = await fs.promises.readdir(this.dir); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; }
    const out = new Map();
    for (const f of names.filter((x) => /^events-\d{4}-\d{2}\.ndjson$/.test(x)).sort()) out.set(f, await fs.promises.stat(path.join(this.dir, f)).catch((e) => { if (unread) unread.set(f, codeOf(e)); return null; }));
    return out;
  }
  /** A month's file that could not be read is said once, by its month and the code, until it reads again: what is not read of it is in no figure. */
  _sayUnread(unread) {
    const said = this._unreadSaid || (this._unreadSaid = new Set());
    for (const fn of [...said]) if (!unread.has(fn)) said.delete(fn);
    for (const [fn, code] of unread) if (!said.has(fn)) { said.add(fn); console.warn(`[usage] the usage ledger's file of ${fn.slice(7, 14)} could not be read (${code}) — what was not read of it is in no figure; it is asked again at each look (said once until it reads)`); }
  }
  /** THE LOOK: what the shards hold past the cache's places, as ONE instant would show it → { shards: Map(name → { st, why | lim, from, buf, short: a commit's cap
   *  stops it before the file's end }, or null: a file that could not be read, passed by as it always was, and said), left, big }, or null (looked at again at the next ask).
   *  NO HALF BATCH (what a synchronous look had for nothing): a shard with an append in flight, or in a commit under way, is read up to its size
   *  before it; an append that BEGAN while the sizes were being read makes them no one instant, so they are read again — only a commit's own
   *  shards may grow meanwhile, since nothing past its caps is read. */
  async _lookAside(c) {
    let stats, was, caps, begun, unread;
    for (let tries = 0; ; tries++) {
      was = this._lanes.standing(); caps = this._commitCaps; unread = new Map();
      stats = await this._shardStats(unread);
      if (this._evCache !== c) return null;
      begun = this._lanes.begunSince(was);
      if (!begun.some((fn) => !(caps && caps.has(fn)))) break;
      if (tries >= LOOK_TRIES) return null;
      await new Promise((res) => { setTimeout(res, LOOK_PAUSE_MS).unref?.(); });
    }
    const shards = new Map(), look = { shards, left: 0, big: false, landed: false };
    const readOf = (fn, st, from, to) => this._readAside(fn, st, from, to).catch((e) => { unread.set(fn, codeOf(e)); return undefined; });   // a file that refuses its read is passed by like one that refuses its size
    for (const [fn, st] of stats) {
      shards.set(fn, null);
      if (!st) continue;
      const consumed = c.consumed.get(fn) || 0, mark = c.marks.get(fn);
      let holds = true;
      if (consumed && mark && mark.ino === st.ino && st.size > consumed && mark.probe && mark.probe.length) {
        const b = await readOf(fn, st, consumed - mark.probe.length, consumed);
        if (b === null || this._evCache !== c) return null; // another file by now: the next look sees it whole
        if (!b) continue;
        holds = b.equals(mark.probe);
      }
      // an append of a commit that began after `standing()` is in flight like one before it: its new time says nothing of a rewrite until its size is there
      const cap = caps ? caps.get(fn) : undefined, flying = was.before.has(fn) || !begun.includes(fn) ? was.before.get(fn) : cap;
      const says = this._shardSays(c, fn, st, flying, cap, () => holds);
      shards.set(fn, { st, ...says, from: consumed, buf: null, short: cap !== undefined && says.lim < (was.before.get(fn) ?? st.size) });
      if (!says.why) look.left += says.lim - consumed;
    }
    look.big = look.left > this._takeoverMax();
    if (!look.big) for (const [fn, at] of shards) if (at && !at.why && at.lim > at.from) {
      at.buf = await readOf(fn, at.st, at.from, at.lim);
      if (at.buf === null || this._evCache !== c) return null;
      if (!at.buf) { shards.set(fn, null); look.left -= at.lim - at.from; }
    }
    this._sayUnread(unread);
    return look;
  }
  /** [from, to) of a shard off the loop, out of the very file the look saw → a Buffer, or null (another file by now, or shorter). */
  async _readAside(fn, st, from, to) {
    const fh = await fs.promises.open(path.join(this.dir, fn), 'r');
    try {
      if ((await fh.stat()).ino !== st.ino) return null;
      const b = Buffer.alloc(to - from);
      return (await readExact(fh, b, 0, b.length, from)) === b.length ? b : null;
    } finally { try { await fh.close(); } catch (e) { console.warn(`[usage] ${fn}: its read handle did not close (${(e && e.code) || e})`); } }
  }
  /** Rows this hub appended that its cache does not hold yet → { underWay, bytesLeft (null: not known yet), since (performance.now's clock), wall (that instant, for a page), part }, else null. They land in
   *  ms; past ROWS_LATE_MS (a disk that does not answer), or where half of a long pass stands, the whole ledger says «loading» (ledgerLoading). Who DECIDES or WRITES from the
   *  ledger waits for them at once, for as long as it takes (wholeLedgerGate); who shows a figure waits ROWS_LATE_MS at the most. */
  rowsUnderWay() {
    const c = this._evCache; if (!c || c.booting || !this._owes.size) return null;
    const owes = [...this._owes.values()], first = owes.reduce((a, d) => (d.at < a.at ? d : a));
    return { underWay: true, bytesLeft: c.look ? c.look.left : null, since: first.at, wall: first.wall, part: owes.some((d) => d.part) };
  }
  _lateMs() { return this.rowsLateMs || ROWS_LATE_MS; }
  _rowsLate() { const r = this.rowsUnderWay(); return r && (r.part || performance.now() - r.since >= this._lateMs()) ? { ...r, late: true, at: Date.now() } : null; }
  /** THREE WAITS, each with its askers: `_rowsIn` — the end of the pass that takes them, or, when the last one failed, of a new one after a pause (a waiter that
   *  asks again never spins): whoever decides, through `whenWarm` · `_readerWait` — the same, with an end: who shows a figure · `whenWarm` (usage-hold-road.js) — the
   *  whole ledger, the first load and the first learn too: the gate. */
  _rowsIn() {
    if (!this.rowsUnderWay()) return null;
    const c = this._evCache;
    return c.absorbing || new Promise((res) => { setTimeout(() => { if (this._evCache === c) this._absorb(c).then(res); else res(); }, this.lookEveryMs || LOOK_EVERY_MS).unref?.(); });
  }
  /** An ASYNC reader's wait: a pass past the takeover bound; else this hub's own rows under way, at most ROWS_LATE_MS after they were appended — and, for one that asks again
   *  after a wait (`w`: its own, kept between them), after its first: rows that keep coming hold no answer. */
  _readerWait(w = {}) {
    const big = this._waitBigWarm(), r = big ? null : this.rowsUnderWay();
    if (!r) return big;
    const now = performance.now(), left = Math.min(r.since + this._lateMs(), (w.until ??= now + this._lateMs())) - now;
    if (!(left > 0)) return null;
    let t = null;
    return Promise.race([this._rowsIn(), new Promise((res) => { t = setTimeout(res, left); t.unref?.(); })]).finally(() => clearTimeout(t));
  }

  /** The gate's word for one who needs a decision in its own call: a reader's wait, a moment at the most. */
  rowsRead() { return this._readerWait(); }
  /** What an answer says when it goes without rows of the hub's own, in `walkTold`'s words (`note.walk`; the page says it and asks again by itself): the data folder's disk
   *  has not answered since then (one call of a pass is out for half of what a reader waits, or longer), its read fails — or they are only behind. Each `since` is one
   *  instant KEPT: the page draws itself anew where it moved. */
  _noteOwed(note) {
    const r = this.rowsUnderWay(); if (!r) return;
    const since = r.wall, call = this._passCall, stands = call && performance.now() - r.since >= this._lateMs() && performance.now() - call.t0 >= this._lateMs() / 2, bad = this._lookSaid || [...this._owes.keys()].some((fn) => this._unreadSaid && this._unreadSaid.has(fn));
    const was = note.walk || { id: this._walkName(this._scanning ? this._walkNo : this._walkNo + 1), since, stands: null };
    note.walk = was.stands || was.failed ? was : { ...was, ...(bad ? { failed: { since } } : stands ? { stands: { since: call.at, place: call.place } } : {}) };
  }

  // ── L0: the cursor store (design 011) ──────────────────────────────────────
  // `_cursors.json` was rewritten whole (6.7 MB) at EVERY walk. It is now
  // written only when its bytes would change — `_cursorsJson` is the text on
  // disk (JSON.stringify of a parsed file gives the file back: checked on
  // production's) — and keys whose transcript is gone are dropped by this
  // writer: 25 817 of production's 37 024 keys (70 %) named a file that no
  // longer exists (2026-10-03). A key is dropped only on PROOF: it lies under
  // one of the walk's two roots, that root is a readable directory, stat of
  // the key answers ENOENT while the key's OWN directory is there, and that
  // root still holds a live key — an unreadable root (ENOTCONN) drops nothing,
  // and neither does an unmounted FUSE root, whose EMPTY mount point answers
  // ENOENT for every key (verify r1: a dropped LIVE cursor re-walks its
  // transcript and appends every request again — one 1.1 GB transcript = 21 MB
  // of duplicate rows; read-time rid dedup hides them, the ledger still grows).
  // On production 25 000 of the 25 825 dead keys keep their directory.
  _loadCursors() {
    let text = null, obj = {};
    try { text = fs.readFileSync(this.cursorsFile, 'utf-8'); obj = JSON.parse(text) || {}; } catch { text = null; obj = {}; }
    this._cursorsJson = text;
    return obj;
  }
  /** r10634 (9): THE MARK of a commit in flight — each shard's size and inode before its first slice (a shard the mark already
   *  names keeps its older entry: the rows since the cursors last landed), written whole and synced OFF the loop (renameSyncedAsync)
   *  before any slice — a failed write throws: nothing of the pass is appended; the readers' caps set. */
  async _markUnlanded(order, prev) {
    const shards = { ...((prev && prev.shards) || {}) }, caps = new Map(), needNl = new Set(), from = this._lanes.standing();
    for (const sh of order) {
      const fn = path.basename(sh); let st = null, size = 0, whole = true;
      await this._lanes.run(sh, async () => {   // B-574d: in the shard's lane — a paired machine's append in flight lands first, never measured half written
        try { st = await fs.promises.stat(sh); } catch (e) { if (!(e && e.code === 'ENOENT')) throw e; st = null; }   // (no answer is not «no such shard»: nothing of the pass is appended, as where the mark's own write fails)
        size = st && st.isFile() ? st.size : 0;
        if (size > 0) whole = await this._endsInLine(sh, size);
      });
      const ino = st && st.isFile() ? st.ino : null;
      caps.set(fn, size);
      if (!whole) needNl.add(sh);   // r10737 R2: its first slice begins with a line end
      const was = shards[fn];
      // a shard the mark already names keeps its older entry: the same file grown since, or one that did not exist then (size 0, no
      // inode: every byte in it came after the cursors last landed — read from 0, whatever inode it has now). A shard of ANOTHER
      // file since (another inode, or shorter: a dedup's rename, a migration at a start) takes the new size (r10737 R6: its rows
      // may stand twice in the FILE, never in a figure — the readers keep the first row of an id, the dedup's next pass the copy)
      const keepOld = was && Number.isInteger(was.size) && ((was.ino == null && was.size === 0) || (was.ino === ino && was.size <= size));
      if (!keepOld) shards[fn] = { size, ino };
    }
    // r10917 M1: the commit's generation has its OWN name — the hold road (its methods on this same prototype) keeps `_markGen` as its table
    const mark = path.join(this.dir, COMMIT_MARK), gen = this._commitMarkGen = (this._commitMarkGen || 0) + 1;
    await this._markOp(() => renameSyncedAsync(mark + '.tmp', mark, JSON.stringify({ v: COMMIT_MARK_V, at: Date.now(), shards }), { where: `[usage-history] ${COMMIT_MARK}`, say: (l) => console.warn(l) }));
    this._commitCaps = caps; this._commitNeedNl = needNl; this._commitFrom = from;
    return gen;
  }
  /** r10737 R2: does the shard's last byte (at `size` − 1) end a line? Read off the loop through the counted reader; a byte not read is
   *  «no» (an empty line is the cheaper error: every reader skips one) */
  async _endsInLine(file, size) {
    let fh = null;
    try { fh = await fs.promises.open(file, 'r'); const b = Buffer.alloc(1); return (await readExact(fh, b, 0, 1, size - 1)) === 1 && b[0] === 10; }
    catch { return false; }
    finally { if (fh) { const h = fh; fh = null; try { await h.close(); } catch (e) { console.warn(`[usage] ${path.basename(file)}: its read handle did not close (${(e && e.code) || e})`); } } }
  }
  /** the mark's writes and its removals, one at a time (a removal never lands over a newer commit's write) */
  _markOp(fn) { const run = (this._markChain || Promise.resolve()).then(fn); this._markChain = run.then(() => { }, () => { }); return run; }
  /** THE COMMIT IS OVER, however it ended (whole, half way, or let go for another cursor store): the readers read on. B-9a2a: every month it capped in which an append BEGAN since —
   *  its own, or a paired machine's behind the cap — is owed from here and read back now; one it could not even open owes nothing. */
  _liftCaps() {
    const caps = this._commitCaps, from = this._commitFrom, wrote = caps && from ? this._lanes.begunSince(from).filter((fn) => caps.has(fn)) : [];
    this._commitCaps = this._commitNeedNl = this._commitFrom = null;
    if (this._evCache) this._evCache.checkedAt = 0;
    if (wrote.length) { this._owe(wrote); this._absorbStepped(); }
  }
  /** r10737 R4: THE MARK GOES WHEN THE CURSORS HAVE LANDED — removed for commit `gen` only while no later commit has written the mark
   *  since (its own landing removes it then): a stop between the last slice and the cursor write is covered as every other stop.
   *  OFF the loop, through the mark's own queue; a removal that fails is said once (the next walk reads the mark: what it names is
   *  behind the landed cursors, so it refuses nothing the walk carries). */
  _clearUnlandedIf(gen) {
    return this._markOp(async () => {
      if (gen == null || this._commitMarkGen !== gen) return;
      try { await fs.promises.unlink(path.join(this.dir, COMMIT_MARK)); } catch (e) { if (!(e && e.code === 'ENOENT') && !this._markSaid) { this._markSaid = true; console.warn(`[usage] the commit's mark could not be removed (${(e && e.code) || e}) — the next walk reads it again (said once)`); } }
    });
  }
  async _unlandedRids(passShards = []) {
    let raw = null, mark = null;
    try { raw = await fs.promises.readFile(path.join(this.dir, COMMIT_MARK), 'utf8'); }
    catch (e) { if (e && e.code === 'ENOENT') return null; return { unread: `${COMMIT_MARK}: ${(e && e.code) || (e && e.message) || e}`, cause: `mark|${(e && e.code) || 'error'}` }; }   // r10737 R1: NOT READ IS NEVER «NO MARK» — the walk is dropped, said, tried again
    try { mark = JSON.parse(raw); } catch { mark = null; }
    if (!mark || typeof mark !== 'object' || mark.v !== COMMIT_MARK_V || !mark.shards || typeof mark.shards !== 'object') {
      // r10737 R1: a mark READ that is no mark (torn, another shape or version) cannot heal by reading again — said ONCE by name, and
      // THE WIDEST REFUSAL: every id this pass's shards hold, read from their first byte (and the next mark keeps them so, until landed)
      if (!this._markShapeSaid) { this._markShapeSaid = true; console.warn(`[usage] ${COMMIT_MARK} was read but is no commit mark of this release (${!mark || typeof mark !== 'object' ? 'its bytes do not parse' : `version ${JSON.stringify(mark.v)}`}) — this walk refuses every request id its shards already hold (said once)`); }
      mark = { v: COMMIT_MARK_V, shards: Object.fromEntries(passShards.map((fn) => [fn, { size: 0, ino: null }])) };
    }
    const ids = new Set(), step = Math.max(4096, Number(this._commitSliceBytes) || COMMIT_SLICE_BYTES);
    const { StringDecoder } = require('string_decoder');
    for (const [fn, at] of Object.entries(mark.shards)) {
      if (!/^events-\d{4}-\d{2}\.ndjson$/.test(fn) || !at || !Number.isInteger(at.size) || at.size < 0) continue;
      let fh = null;
      try {
        fh = await fs.promises.open(path.join(this.dir, fn), 'r');
        const st = await fh.stat();
        if (!st.isFile() || (at.ino != null && st.ino !== at.ino) || st.size < at.size) continue;
        const buf = Buffer.alloc(Math.min(step, Math.max(1, st.size - at.size))), dec = new StringDecoder('utf8');
        let pos = at.size, carry = '';
        while (pos < st.size) {
          const want = Math.min(buf.length, st.size - pos);
          const { bytesRead } = await fh.read(buf, 0, want, pos);
          if (!(bytesRead > 0)) return { unread: `${fn}: ${pos - at.size} of ${st.size - at.size} bytes`, cause: `${fn}|short` };
          pos += bytesRead;
          const parts = (carry + dec.write(buf.subarray(0, bytesRead))).split('\n'); carry = parts.pop();
          for (const l of parts) { if (!l) continue; try { const r = JSON.parse(l).rid; if (r) ids.add(String(r)); } catch { } }
          if (pos < st.size && typeof this._scanYield === 'function') await this._scanYield();
        }
        carry += dec.end(); if (carry) { try { const r = JSON.parse(carry).rid; if (r) ids.add(String(r)); } catch { } }
      } catch (e) { if (!(e && e.code === 'ENOENT')) return { unread: `${fn}: ${(e && e.code) || (e && e.message) || e}`, cause: `${fn}|${(e && e.code) || 'error'}` }; }
      finally { if (fh) { const h = fh; fh = null; try { await h.close(); } catch (e) { console.warn(`[usage] ${fn}: the stopped commit's read handle did not close (${(e && e.code) || e})`); } } }
    }
    return { ids, mark };
  }
  _writeCursors(deadFacts) {   // deadFacts: the walk's sliced prune pass (undefined = not run ⇒ the hourly sync prune when due)
    const now = Date.now();
    if (deadFacts !== undefined) { this._cursorsPrunedAt = now; this._dropDeadCursors(deadFacts); }
    else if (now - (this._cursorsPrunedAt || 0) >= CURSOR_PRUNE_MS) { this._cursorsPrunedAt = now; this._pruneDeadCursors(); }
    const json = JSON.stringify(this._cursors);
    if (json === this._cursorsJson || json === this._cursorsOwed) return false;
    // lane hub-loop-stalls commit 2: the cursors reach the disk through THE STORE WRITER (its own thread; the owner's hub
    // held its loop on this rename twice ≥ 1 s in six hours) — the text the writer takes is the latest at its turn; a lost
    // last write costs a re-walk of the files past the written cursors (the ledger's dedup makes a re-walk idempotent)
    this._cursorsOwed = json;
    require('./store-writer.js').storeWriter().dirty(this.cursorsFile, { name: 'usage-cursors.write', memory: true,   // store-timing's row (the writer records under it); r6051 (1): its producer keeps memory (_cursorsWriting) — the owed() door never runs it
      produce: () => { const t = this._cursorsOwed; this._cursorsWriting = t; this._cursorsWritingGen = this._markCommittedGen; if (t != null && t === this._cursorsJson) this._clearUnlandedIf(this._cursorsWritingGen); return t == null || t === this._cursorsJson ? null : t; },   // r10737 R4: the commits this text holds
      onWritten: (ok) => { if (ok) { this._cursorsJson = this._cursorsWriting; if (this._cursorsOwed === this._cursorsWriting) this._cursorsOwed = null; this._clearUnlandedIf(this._cursorsWritingGen); } } });   // r10737 R4: LANDED — the mark of the commits it holds goes
    return true;
  }
  /** the cursors written NOW, on this thread (a caller that reads the file next — a suite) */
  flushCursors() { try { require('./store-writer.js').storeWriter().flushSync([this.cursorsFile]); } catch { } }
  /** lane hub-loop-stalls commit 2: before anything OUTSIDE this object reads or rewrites _cursors.json (the boot's one-shot
   *  migrations, then reloadCursors): an owed write is dropped and a write in flight waited on — no older state lands after
   *  theirs; the walk re-derives what it held (the ledger's dedup makes the re-walk idempotent) */
  settleCursors() { try { require('./store-writer.js').storeWriter().forget(this.cursorsFile); } catch { } this._cursorsOwed = null; }
  _pruneDeadCursors() {   // the prune in one go (the hourly fallback, and a suite's seam): the same steps, driven straight through
    const steps = this._deadCursorSteps(this._cursors);
    let r; do { r = steps.next(); } while (!r.done);
    return this._dropDeadCursors(r.value);
  }
  /** THE PRUNE'S FACTS, one cursor key per step (a generator, like the walk: driven straight through by the sync form, in
   *  slices by the walk) → { dead: [[key, root]], live: Set<root> }, or null when no root is a readable directory. */
  *_deadCursorSteps(cursors) {
    const roots = [this.projectsDir, this.codexSessionsDir].filter((r) => { try { return fs.statSync(r).isDirectory(); } catch { return false; } });
    if (!roots.length) return null;
    const dirOk = new Map(), dead = [], live = new Set();
    for (const k of Object.keys(cursors)) {
      const r = roots.find((x) => k.startsWith(x + path.sep));
      if (!r) continue;
      try { fs.statSync(k); live.add(r); } catch (e) {
        if (!e || e.code !== 'ENOENT') continue;
        const d = path.dirname(k);
        if (!dirOk.has(d)) { let ok = false; try { ok = fs.statSync(d).isDirectory(); } catch { } dirOk.set(d, ok); }
        if (dirOk.get(d)) dead.push([k, r]);
      }
      yield;
    }
    return { dead, live };
  }
  async _deadCursorsSliced(cursors) {   // the steps in CURSOR_SLICE_MS slices (the real clock) across the walk's own yield
    const steps = this._deadCursorSteps(cursors);
    let at = performance.now();
    for (;;) {
      const r = steps.next();
      if (r.done) return r.value;
      if (performance.now() - at >= CURSOR_SLICE_MS) { if (typeof this._scanYield === 'function') await this._scanYield(); at = performance.now(); }
    }
  }
  _dropDeadCursors(facts) {   // a dead key goes only while its root still holds a live one (an emptied mount point drops nothing)
    if (!facts) return 0;
    let dropped = 0;
    for (const [k, r] of facts.dead) if (facts.live.has(r)) { delete this._cursors[k]; dropped++; }
    return dropped;
  }

  // Feed a file's UNSCANNED bytes to onLine, in bounded chunks — a rollout can
  // exceed Node's max string length (real case: 1.9GB), so the file must never
  // be materialized whole. Only complete lines are consumed; a partial tail
  // waits for the next scan. CRITICAL (do not regress): cur.offset is a BYTE
  // position — advance by Buffer.byteLength of the consumed text, never by the
  // UTF-16 string length (CJK under-advances → records re-counted, totals
  // inflate). A chunk may end mid-UTF-8-sequence; everything up to the last
  // newline still decodes cleanly (continuation bytes can't be '\n'), and the
  // partial char is re-read from the byte-accurate offset next iteration.

  _tier(model) {
    // Data-driven: longest tier key that substring-matches the model id wins
    // ('gpt-5.6-sol' beats 'gpt-5.6…' prefixes; adding a tier in pricing.json
    // makes it match with no code change).
    const m = String(model || '').toLowerCase();
    if (!this._tierKeys || this._tierKeysFor !== this._pricing.tiers) {
      this._tierKeys = Object.keys(this._pricing.tiers).filter(k => k !== '_default').sort((a, b) => b.length - a.length);
      this._tierKeysFor = this._pricing.tiers;
      this._tierMemo = new Map(); // per-model result — substring matching per event was the aggregate hot spot
    }
    const hit = this._tierMemo.get(m);
    if (hit !== undefined) return hit;
    let out = '_default';
    for (const k of this._tierKeys) if (m.includes(k)) { out = k; break; }
    this._tierMemo.set(m, out);
    return out;
  }
  // The rate for a given account + tier, at instant `ts`, for a request whose
  // whole prompt is `prompt` tokens (priceAt): an account may override specific
  // tiers and/or carry a flat discount (0..1) — the discount scales whichever
  // dated / long rate applies; an override row without `long` is flat.
  // Subscriptions/global have no override → default tiers (the API-equivalent reference).
  _rateFor(acct, tier, ts, prompt, model) {
    const ov = acct ? this._pricing.accounts?.[acct] : null;
    // an account's override of the row the model falls on WITHOUT the catalog shields THAT account's model (law B, lane cli-update-needs-nothing)
    let ovRow = ov?.tiers ? (ov.tiers[tier] || (model != null && this._pricing.sources?.[tier]?.from === 'catalog' ? ov.tiers[this._fileTier(model)] : undefined)) : undefined;
    // a third-party provider's OWN row for this model (B-d578 P1-b follow, r1131 item 2): priced for that provider only
    if (ov?.tiers && tier === '_default' && model != null && isThirdPartyAccount(acct)) { const k = this._acctTier(acct, model); if (k) ovRow = ov.tiers[k]; }
    const base = priceAt(ovRow || this._pricing.tiers[tier] || this._pricing.tiers._default, ts, prompt);
    const disc = ov && typeof ov.discount === 'number' ? Math.max(0, Math.min(0.99, ov.discount)) : 0;
    const f = (1 - disc) * timesOf(model, tier);   // fast mode: the row twice (src/fast-mode.js)
    if (f === 1) return base;
    return { input: base.input * f, output: base.output * f, cacheWrite5m: base.cacheWrite5m * f, cacheWrite1h: base.cacheWrite1h * f, cacheRead: base.cacheRead * f };
  }
  /** The PUBLIC price row for one request of `model` (lane auto-resume-bulk: the bulk resume's cost estimate prices N
   *  cold reads with THIS table and THIS match — never a second one). `{label, input, output, cacheWrite5m,
   *  cacheWrite1h, cacheRead}` USD per million; `label` = the tier key the model matched ('_default' when none did). */
  priceRowFor(model, { acct = null, ts = Date.now(), prompt = 0 } = {}) {
    if (this.pricesHeld()) return null;   // r3145 unit 2: a price a person is SHOWN is never a default as theirs while held («not priced»)
    const tier = this._tier(model);
    if (this.priceUnknown(model, acct, tier)) return null;   // B-d578 P1-b: a provider's model with no row HAS no price row (the bulk resume says «not priced»)
    return { label: tier, ...this._rateFor(acct, tier, ts, prompt, model) };
  }
  /** THE UNKNOWN PRICE (lane lg-providers, B-d578 P1-b — the law agreed 2026-11-21): a third-party provider's model
   *  (an account id `pv-…` that is not a built-in record) that NO row of the table matches, where the person's table
   *  holds no row of that account's own for it (`accounts[<id>].tiers._default`), has NO price — never `_default`'s
   *  (Anthropic Sonnet's) rates, never 0. Its tokens are counted apart (`_add`: unpricedRequests / unpricedTokens) and
   *  every sum says it leaves them out. A row the person adds — a tier key the model matches, or that account's own
   *  row — makes it a cost. Decided from the ids alone: the fold worker resolves no account. */
  priceUnknown(model, acct, tier = this._tier(model)) {
    if (tier !== '_default' || !isThirdPartyAccount(acct)) return false;
    const ov = this._pricing.accounts && this._pricing.accounts[acct];
    return !(ov && ov.tiers && (ov.tiers._default || this._acctTier(acct, model)));
  }
  /** A THIRD-PARTY PROVIDER'S OWN ROW for a model (B-d578 P1-b follow, the coordinator's r1131 item 2): the longest key of
   *  `accounts[<pv id>].tiers` (never `_default`) that the lower-cased model id contains — the matcher's own rule, on that
   *  provider's rows only. «Add a price» writes there, so a person's row prices THAT provider's model and never re-prices
   *  the same id on a first-party sign-in. Asked only where no table row matched (tier `_default`). → key | null */
  _acctTier(acct, model) {
    const ov = this._pricing.accounts && this._pricing.accounts[acct];
    if (!ov || !ov.tiers) return null;
    if (this._acctTierFor !== this._pricing) { this._acctTierFor = this._pricing; this._acctTierMemo = new Map(); }
    const m = String(model || '').toLowerCase(), mk = acct + '\n' + m;
    if (this._acctTierMemo.has(mk)) return this._acctTierMemo.get(mk);
    let best = null;
    for (const k of Object.keys(ov.tiers)) if (k !== '_default' && k && m.includes(k) && (!best || k.length > best.length)) best = k;
    this._acctTierMemo.set(mk, best);
    return best;
  }
  /** One request's price for a sum: its cost in USD, or null when its price is unknown (priceUnknown). The journal line
   *  is said on the MAIN thread only (a cold fold's worker is a fresh one each time: it would say it again every fold),
   *  once per model id per instance before the module's once-per-id set (no string built per row). */
  _priced(ev) {
    if (!this.priceUnknown(ev.model, ev.acct)) return this._cost(ev);
    this._sayUnpriced(ev.model, ev.acct);
    return null;
  }
  _sayUnpriced(model, acct) { if (isMainThread) { const seen = this._pvWarned || (this._pvWarned = new Set()); if (!seen.has(model)) { seen.add(model); this._warnUnpriced(model, acct); } } }   // once per model id, the main thread only (the cells' fold says it as the rows' does)
  // `prompt`: the WHOLE request's input (i + cr + cw5 + cw1) when a caller
  // prices ONE request in parts (the token-class splits) — the long-context
  // rule is decided on the request, never on the part, or the parts stop
  // adding up to the whole. Default: this event's own sum.
  // An UNKNOWN price (priceUnknown) costs 0 HERE — a sum's priced part; every bucket counts its tokens apart (_add) and the
  // page says the sum leaves them out. The other callers (the live ring, the pool engine, the anchors) read the quota
  // identity groups and the pools, which a provider's conversation never is (D2).
  _cost(ev, prompt) {
    const tier = this._tier(ev.model);
    if (tier === '_default' && this.priceUnknown(ev.model, ev.acct, tier)) return 0;
    if (tier === '_default' && ev.be === 'codex') this._warnUnpriced(ev.model);
    const p = this._rateFor(ev.acct, tier, ev.ts, prompt != null ? prompt : UsageCells.wholePrompt(ev) /* a NUMBER (B-360d unit 1: string counts concatenated here and priced the row long) */, ev.model);
    return ((Number(ev.i) || 0) * p.input + (Number(ev.o) || 0) * p.output + (Number(ev.cw5) || 0) * p.cacheWrite5m + (Number(ev.cw1) || 0) * p.cacheWrite1h + (Number(ev.cr) || 0) * p.cacheRead) / 1e6;   // a count is a number, an absent one 0 (B-360d law 2)
  }
  // A codex model id with no key is priced at `_default` — Anthropic Sonnet's
  // rates. That is how gpt-6-astra went unpriced for a month: say it ONCE per
  // id per process (journal + a Diagnostics event), never silently. The set is
  // the MODULE's, not the instance's: a migration builds its own UsageHistory
  // (ledger-slot-backfill) beside the server's (verify r1).
  // A third-party provider's model with no row (`provider` = its account id, B-d578 P1-b): said once per id the same way —
  // its price is UNKNOWN, never _default's, until the person adds a row (Usage → Pricing…).
  _warnUnpriced(model, provider = null) {
    const id = String(model || '(no model id)').toLowerCase().slice(0, 80); // the matcher's own spelling
    const key = provider ? 'provider:' + id : id;
    if (UNPRICED_WARNED.has(key)) return;
    UNPRICED_WARNED.add(key);
    try { global.__vsEvent?.('usage-unpriced-model', (provider ? 'provider:' : 'codex:') + id); } catch { }
    if (provider) console.warn(`[usage] provider model "${id}" (${String(provider).slice(0, 70)}) has no price row — its price is UNKNOWN: its tokens are counted, every cost sum leaves them out and says so, until a price is added in Usage → Pricing…`);
    else console.warn(`[usage] codex model "${id}" has no price row — priced at the _default (Anthropic Sonnet) rates until a key is added to DEFAULT_PRICING or pricing.json (see Diagnostics)`);
  }
  /** Stable token for the EFFECTIVE price table (tiers + per-account overrides
   *  and discounts) — the VERSION half of any memo key over computed costs.
   *  A pricing edit changes every historical cost while the ledger is
   *  untouched, so a cost memo keyed only by ids+interval+event-count served
   *  pre-edit dollars forever (2.369.43; the anchors' interval memo is the one
   *  consumer). Recomputed only when `_pricing` is REPLACED — setPricing builds
   *  a NEW object, the same identity check `_tier` uses for its tier keys. */
  pricingToken() {
    if (this._priceTok && this._priceTokFor === this._pricing) return this._priceTok;
    let tok;
    try {
      tok = crypto.createHash('sha1').update(JSON.stringify([this._pricing?.tiers || null, this._pricing?.accounts || null])).digest('hex').slice(0, 12);
    } catch {
      tok = 'nohash-' + Date.now(); // unhashable table ⇒ a fresh token: never reuse another table's costs
    }
    this._priceTokFor = this._pricing;
    this._priceTok = tok;
    return tok;
  }

  // In-memory event cache — the "database" behind aggregate(). Shards are
  // append-only NDJSON, so after the first full load each call reads ONLY the
  // appended bytes of each shard (byte-offset per file, last-newline aligned —
  // BYTES not chars, same CJK lesson as the scan cursors). Dedup by rid happens
  // once at load time (the ledger can contain a duplicate rid if a crash hit
  // between a shard append and the cursor write). Without this, every Usage
  // window request re-read + re-parsed every shard (~seconds at 100k+ events).
  // B-9428 (the owner's heap snapshot: this cache was 406 MB of a 1.17 GB heap
  // — every row ever, parsed): `events` holds the HOT rows only (ts ≥ cutoff,
  // the window + byte ceiling of cache-bounds.js — a row the columns cannot hold, or one that came while a trim's stage
  // was open (usage-cpu U1), may sit below it until the next trim); an older row lives in
  // `cold` as the priced columns, and its other fields are streamed from the
  // shards by (shard, offset) (usage-cold-walk.js). rids/mids = the hot rows' ids; the cold rows' ids live
  // in the slab's sorted hash indexes (r2: dedup and ledgerKnowsId regardless of ts).
  _loadEvents() {
    // ONE SNAPSHOT (usage-ledger-walk B r2, MUST 2): inside a pinned ask (_pinLoad) nothing loads again — its version, its
    // arrival mark and its sums are of the ledger as the pin's own load left it
    if (this._pinDepth > 0 && this._evCache) return this._evCache.events;
    // NO READER LOADS THE LEDGER IN ITS OWN TICK (lane ledger-boot-load — the owner's boot: the pool engine's first anchor sweep at
    // +20 s → the whole-ledger gate's prime() → the estimator's first count parsed and hashed all 717 MB in ONE tick, 12.2 s):
    // the hub's ledger (`firstLoadInWorker`) takes its FIRST load in the fold worker — the road a reload takes — and every reader
    // meanwhile answers from an empty cache that says «loading» (ledgerLoading ⇒ {booting}); no line is read on the loop.
    if (this._booting()) return this._bootLoad();
    if (this.firstLoadInWorker) { // B-9a2a: the hub's readers never touch the disk — what a pass has in memory is landed here to its end, else what is loaded answers, a look started at most once in LOOK_EVERY_MS
      const c = this._evCache, held = c.pending;
      if (held && c.look && !c.look.big) { c.pending = null; for (let r = held.next(); !r.done; r = held.next()); }
      else if (!c.absorbing && Date.now() - (c.checkedAt || 0) >= LOOK_EVERY_MS) this._absorb(c);
      return this._evCache.events;
    }
    // a reader during the stepped boot warm (B-1319, warmStepped): it takes the warm's pass over and finishes it HERE,
    // in its own tick — a money reader never answers from half a ledger. Lane ledger-dedup-law (the latent twin): only
    // while ≤ TAKEOVER_MAX_BYTES are left (≈ 8 steps, inside the boot law) — past it the warm keeps its pass, the async
    // readers wait for it (warmSettled) and a sync one answers from the rows loaded so far, named (`ledgerLoading()`)
    const p = this._evCache && this._evCache.pending;
    if (p) {
      if (this._pendingLeft() > this._takeoverMax()) return this._evCache.events;
      this._evCache.pending = null; for (let r = p.next(); !r.done; r = p.next());
    }
    const steps = this._loadSteps(); for (let r = steps.next(); !r.done; r = steps.next()); // chunkBytes Infinity: never yields
    return this._evCache.events;
  }
  /** An empty cache (the load pass fills it; the boot load's placeholder stays empty until the worker's cache is swapped in). */
  _newCache() { return { consumed: new Map(), marks: new Map(), events: [], sizes: [], locs: [], hrh: [], hotBytes: 0, rids: new Set(), mids: new Set(), srcWm: new Map(), hostAcct: new Map(), checkedAt: 0, cold: new CB.ColdSlab(), cells: new UsageCells(), cutoff: -Infinity, walking: 0, shards: [], shardIx: new Map() }; }
  /** THE FIRST LOAD IN THE FOLD WORKER (lane ledger-boot-load): an empty placeholder cache marked `booting` (its generation new),
   *  and ONE rebuild job in the worker (usage-cold-worker.js parses and hashes every line off the loop; _stageBuilt hands the
   *  cache over a chunk a turn; _swapCache replaces the placeholder — its checkedAt 0, so the rows appended meanwhile are read
   *  from the worker's own marks, once). A worker that fails is said once by name and tried again at the next ask after a
   *  backoff — never a load on the loop. → the placeholder's (empty) rows */
  _bootLoad() {
    if (!this._evCache) {
      this.ledgerGen = (this.ledgerGen || 0) + 1;
      this._evCache = this._newCache(); this._evCache.booting = true; this._evCache.checkedAt = Infinity;
      const L = this._evCache.loading = { booting: true, at: Date.now(), bytesLeft: null }; // the ledger's bytes, once counted (off the loop)
      this._shardStats().then((m) => { L.bytesLeft = [...m.values()].reduce((n, st) => n + (st ? st.size : 0), 0); }, () => { });
    }
    const b = this._boot || (this._boot = { at: Date.now(), tries: 0, fails: 0, retryAt: 0, job: null, tryP: null, err: null, done: null, landed: null, awaited: false, timer: null });
    if (!b.done) b.done = new Promise((r) => { b.landed = r; });
    if (!b.job && Date.now() >= b.retryAt) {
      b.tries++;
      this._rbFail = null; // the first load keeps its OWN backoff (5 s doubling ≤ 2 min; a reload's is 60 s ≤ 15 min)
      const t = this._requestRebuild('the first load');
      b.job = t.then(() => { this._boot = null; clearTimeout(b.timer); b.landed(); }, (e) => {
        b.job = null; b.fails++; b.err = String((e && (e.why || e.message)) || e).slice(0, 200); // the cause itself (the reload's sentence names a previous cache the boot has not)
        const wait = Math.min(BOOT_RETRY_MAX_MS, BOOT_RETRY_MS * 2 ** (b.fails - 1)); b.retryAt = Date.now() + wait;
        { const L = this._evCache && this._evCache.loading; if (L) { L.failed = b.err; L.fails = b.fails; L.nextTryAt = b.retryAt; } } // follow-up: ledgerLoading() carries the failure — the gate says it, with its cause
        if (b.fails === 1) { // SAID ONCE, by name — the tries after it are counted in the line that says it landed
          try { console.warn(`[usage] the ledger's first load in the fold worker failed (${b.err}) — the usage figures say «loading»; it is tried again after ${Math.round(wait / 1000)} s, then doubling to ≤ ${BOOT_RETRY_MAX_MS / 60e3} min — never parsed on the main loop`); } catch { }
          try { global.__vsEvent?.('usage-first-load-failed', require('./account-pool-auto.js').journalTextOf(String(b.err))); } catch { }
        }
        if (b.awaited) this._bootRearm(b);
      });
      b.tryP = t.then(() => { }, () => { throw this._bootErr(b); }); b.tryP.catch(() => { }); // an async reader's wait: THIS try (after b.job's handler: b.err is set)
      if (b.nextR) { const r = b.nextR; b.next = null; b.nextR = null; this._withinTry(b.job, () => null).then(r); } // the waits for «the next try» end with this one (bounded)
      b.tryAt = Date.now();
    }
    return this._evCache.events;
  }
  /** The ledger's first load has not landed (the hub's ledger only — `firstLoadInWorker`). */
  _booting() { return !!this.firstLoadInWorker && (!this._evCache || !!this._evCache.booting); }
  /** A waiter (the anchor sweep's gate, the boot warm) is an ask still open: it asks again when the backoff ends. */
  _bootRearm(b) {
    if (b.job || b.timer || !b.fails || this._boot !== b) return;
    b.timer = setTimeout(() => { b.timer = null; if (this._boot !== b) return; b.retryAt = Math.min(b.retryAt, Date.now()); try { this._loadEvents(); } catch { } }, Math.max(0, b.retryAt - Date.now()));
    b.timer.unref?.();
  }
  _bootErr(b) {
    return Object.assign(new Error(`the usage ledger is still loading — its first load in the fold worker failed (${b.err}); it is tried again ${b.awaited ? 'in' : 'at the next ask after'} ${Math.max(0, Math.ceil((b.retryAt - Date.now()) / 1000))} s`), { code: 'LOADING', nextTryAt: b.retryAt });
  }
  /** A try still under way past BOOT_READER_WAIT_MS (follow-up): LOADING while it goes on — the time to ask again said. */
  _bootRunErr(b) {
    const next = Date.now() + (this.bootReaderWaitMs || BOOT_READER_WAIT_MS); // the window asks again then (answered at once while the try still runs past its deadline)
    return Object.assign(new Error(`the usage ledger is still loading — its first load in the fold worker has run ${Math.round((Date.now() - (b.tryAt || b.at)) / 1000)} s and goes on; ask again at ${new Date(next).toISOString().slice(11, 19)}Z`), { code: 'LOADING', nextTryAt: next, running: true });
  }
  /** A wait on a try, bounded (follow-up): `p` — or, once the bound passed, `onLate()` (the try goes on). With `b` (a READER: the
   *  scan, a route, a lookup) the bound is the TRY'S DEADLINE — its start + BOOT_READER_WAIT_MS — so the scan's wait and the
   *  reader's after it share ONE budget (round 2 of the follow-up: in series they held a request 20 s); without (the gate's
   *  wait, the next try's) it is BOOT_READER_WAIT_MS from now — a waiter that looks again is never answered at once (no spin). */
  _withinTry(p, onLate, b = null) {
    const wait = this.bootReaderWaitMs || BOOT_READER_WAIT_MS, left = b ? Math.max(0, (b.tryAt || b.at || Date.now()) + wait - Date.now()) : wait;
    let t = null; const late = new Promise((r) => { t = setTimeout(r, left); t.unref?.(); });
    return Promise.race([p.finally(() => clearTimeout(t)), late.then(onLate)]);
  }
  /** A PERSON'S RETRY (follow-up — the Usage window's Retry is attended): the first load is tried NOW, never after the
   *  unattended backoff (5 s doubling ≤ 2 min). → true when a try is under way. */
  retryBootLoad() {
    if (!this._booting()) return false;
    const b = this._boot; if (b && !b.job) { b.retryAt = Date.now(); if (b.timer) { clearTimeout(b.timer); b.timer = null; } } // the press REPLACES the re-arm timer (its failure arms the next at the doubled backoff)
    this._loadEvents();
    return !!(this._boot && this._boot.job);
  }
  /** A WAIT ON THE BOOT LOAD IS BOUNDED BY THE TRY (round 2 — this resolved only when a try LANDED, so a failing load kept every
   *  waiter for good): resolves when the try under way ends, landed or failed; inside a failed try's backoff, when the NEXT try
   *  ends (this wait is an open ask: that try starts when the backoff ends). Never rejects. A waiter that needs the ledger whole
   *  looks again (the whole-ledger gate re-reads ledgerLoading() and waits for the next try — one wait at a time). */
  bootLoadSettled() {
    const b = this._boot; if (!b || !b.done) return Promise.resolve();
    b.awaited = true;
    if (b.job) return this._withinTry(b.job, () => null); // never rejects: its two handlers return (follow-up: a hung try is waited for BOOT_READER_WAIT_MS at most)
    this._bootRearm(b);
    return b.next || (b.next = new Promise((r) => { b.nextR = r; }));
  }
  /** The boot warm's span (server.js's bootTrace): resolves when the first load LANDS — the boot's own one wait, not a reader's. */
  bootLoadLanded() { const b = this._boot; return b && b.done ? b.done : Promise.resolve(); }
  /** An ASYNC reader's wait (aggregateAsync, eventForRid/Mid): the try under way — or, inside a failed try's backoff, its
   *  failure at once (code LOADING: the route says the ledger is still loading; never an answer from the empty cache). */
  _bootWait() {
    this._loadEvents();
    const b = this._boot;
    return !b ? null : b.job ? this._withinTry(b.tryP, () => { throw this._bootRunErr(b); }, b) : Promise.reject(this._bootErr(b)); // follow-up: a hung try ⇒ LOADING at its deadline
  }
  /** What a shard's stat says of the bytes the cache took from it (both roads: the pass's own turn, the hub's look aside) → { why } — it was
   *  rewritten — or { lim }: how far it may be read now. `flying`: its size before an append of our own in flight; `commitCap`: before a
   *  commit's slices; `holds()`: are the bytes before the cache's place the ones it read. */
  _shardSays(c, fn, st, flying, commitCap, holds) {
    const consumed = c.consumed.get(fn) || 0, mark = c.marks.get(fn);
    // r3 (verify #10/#11): every (shard, offset) the cache holds is only good while the shard is the SAME
    // file grown by appends — another inode, a same-size rewrite (mtime moved, size not), or bytes before
    // the old end that changed (the append-only proof: the old last line's tail still at its old offset)
    // ⇒ rebuild from scratch. A shrink is a rewrite too (the 2026-09 rule). (B-574d: an append in flight moves the mtime before the size:
    // the same size with a new mtime says nothing until it ended.)
    if (consumed && (st.size < consumed || (mark && (mark.ino !== st.ino || (flying === undefined && st.size === consumed && mark.mtimeMs !== st.mtimeMs) || (st.size > consumed && !holds())))))
      return { why: `${fn} was rewritten (${st.size < consumed ? 'it shrank' : mark.ino !== st.ino ? 'another file' : st.size === consumed ? 'same size, a new mtime' : 'bytes before its old end changed'})` };
    // r10634 (9): a commit's slices in flight — its rows appear at its cursor write (NO HALF LEDGER); B-574d: nor half of an append in flight
    const capAt = commitCap === undefined ? flying : flying === undefined ? commitCap : Math.min(commitCap, flying);
    const lim = capAt !== undefined && capAt < st.size ? Math.max(capAt, consumed) : st.size;
    return { lim };
  }
  /** [from, to) of a shard for a pass with a look: what it holds in memory — else YIELDED FOR (the driver reads it aside and steps again). */
  *_heldBytes(look, fn, from, to) {
    const at = look.shards.get(fn), has = () => (at.buf && from >= at.from && to <= at.from + at.buf.length ? at.buf.subarray(from - at.from, to - at.from) : null);
    let b = has(); if (!b) { yield { fn, from, to }; b = has(); }
    return b;
  }
  /** THE LOAD PASS (one implementation, two drivers): `_loadEvents` runs it to the end in one call; `warmStepped` hands
   *  the loop back at every `yield` — after each `chunkBytes` slice of a shard (each slice lands whole: its lines taken,
   *  the shard's place + append-proof moved past them) and between the heavy settle / sort steps.
   *  With a `look` (the hub's third driver, _absorbPass) it asks the disk nothing: the look says what each shard holds, and bytes it does
   *  not hold yet are YIELDED FOR, { fn, from, to } (_heldBytes). */
  *_loadSteps(chunkBytes = Infinity, trimBatch = TRIM_BATCH_ROWS, look = null) {
    const stepped = chunkBytes !== Infinity;
    if (!this._evCache) this.ledgerGen = (this.ledgerGen || 0) + 1; // a rebuilt cache = a new generation (cost memos keyed on it, r4)
    if (!this._evCache) this._evCache = this._newCache();
    const c = this._evCache;
    // inc-mtox23xw (2.369.36): this ran a readdir + a stat per shard on EVERY
    // call — and the estimator calls it once per anchor PAIR (thousands per
    // learn) → ~90 openat/s on the main thread. The ledger only grows through
    // scan() (which drops the cache), so a 1s re-check throttle loses nothing.
    if (!look && Date.now() - (c.checkedAt || 0) < 1000) return c.events;
    if (!look) c.checkedAt = Date.now();
    let files = look ? [...look.shards.keys()] : [];
    if (!look) try { files = fs.readdirSync(this.dir).filter(f => /^events-\d{4}-\d{2}\.ndjson$/.test(f)).sort(); } catch {}
    const pass = { seen: null, grew: false, cooled: false, added: 0 };
    // r3 (verify #13): a shard the cache read that is GONE ⇒ rebuild (every place in it is stale)
    // B-748f: with a whole cache the WORKER rebuilds (this pass goes on over the other shards); none yet ⇒ the first load starts over
    if (c.consumed.size) { const have = new Set(files); for (const fn of c.consumed.keys()) if (!have.has(fn)) { if (this._rebuildInWorker(`a shard vanished (${fn})`, c)) break; yield* this._loadSteps(chunkBytes, trimBatch); return; } }
    for (const fn of files) {
      const fp = path.join(this.dir, fn);
      let at = look ? look.shards.get(fn) : null;
      if (!look) {
        let st; try { st = fs.statSync(fp); } catch { continue; }
        const from = c.consumed.get(fn) || 0, mark = c.marks.get(fn), flying = this._lanes ? this._lanes.before(fn) : undefined;   // B-574d: an append of our own in flight — the shard's size before it
        at = { st, ...this._shardSays(c, fn, st, flying, this._commitCaps ? this._commitCaps.get(fn) : undefined, () => probeHolds(fp, from, mark.probe)) };
      }
      if (!at) continue; // listed, its stat not read
      if (at.why) {
        const why = at.why;
        if (this._rebuildInWorker(why, c)) continue; yield* this._loadSteps(chunkBytes, trimBatch); return; // B-748f: the worker rebuilds, this pass keeps the old rows of it; no whole cache yet ⇒ the first load starts over
      }
      const { st, lim } = at, consumed = c.consumed.get(fn) || 0;
      if (lim === consumed) continue;
      if (!pass.seen) { // the first new bytes of this pass: slide the window (hourly, never under a walk), order the id indexes
        pass.seen = new Set();
        if (!c.walking && (c.cutoff === -Infinity || Date.now() - this._ledgerWindowMs() > c.cutoff + 3600e3)) this._trimOwed(c);
        for (const k of Object.keys(c.cold.idx)) c.cold.idx[k].settle();
      }
      // the shard's new bytes, a slice at a time on BOTH paths (lane ledger-dedup-law: the sync path read the whole tail in
      // one allocation — a 24 GiB first load = 24 GB): `chunkBytes` on the stepped warm, TAIL_STEP_BYTES on the sync one
      // (which still never yields). A slice with no whole line in it is a row longer than a slice (read once, its own
      // bytes, ≤ LINE_MAX_BYTES), an unfinished last row (it waits for its newline), or bytes that are no row at all
      // (no newline within LINE_MAX_BYTES: skipped, said once per shard)
      for (let from = consumed, step = stepped ? chunkBytes : (this.tailStepBytes || TAIL_STEP_BYTES); from < lim;) {   // tailStepBytes: a suite's slice size (test-usage-trim §6)
        const to = Math.min(lim, from + step);
        let end = this._consumeRange(c, fn, fp, st, from, to, consumed, pass, look && (yield* this._heldBytes(look, fn, from, to)));
        if (end === from) {
          const far = Math.min(lim, from + LINE_MAX_BYTES), wide = look && (yield* this._heldBytes(look, fn, from, far));
          const nl = !look ? this._nextNewline(fp, to, far) : wide.indexOf(10) < 0 ? -1 : from + wide.indexOf(10);
          if (nl >= 0) end = this._consumeRange(c, fn, fp, st, from, nl + 1, consumed, pass, wide && wide.subarray(0, nl + 1 - from));
          else if (lim - from > LINE_MAX_BYTES) end = this._skipRange(c, fn, fp, st, from, from + LINE_MAX_BYTES, consumed, wide);
          if (end === from) break; // an unfinished last row (or bytes that moved under the read): the next pass reads on from here
        }
        if (look) look.left -= end - from;
        from = end;
        if ((this.passTrim ?? !isMainThread) && !stepped && !this.firstLoadInWorker && !pass.trimOff && !c.walking && c.hotBytes > this._ledgerHotMaxBytes() * PASS_TRIM_FACTOR) { pass.trimmed = (pass.trimmed || 0) + 1; this._trimHot(); if (!c.lastTrim || c.lastTrim.end !== 'moved') pass.trimOff = true; }   // B-360d cut 3: the pass trims as it reads (a trim that moved nothing — rows below the cut not coldable — is not asked again this pass)
        if (stepped) yield;
      }
    }
    if (pass.grew && (c.hotBytes > this._ledgerHotMaxBytes() || pass.trimmed)) { if (stepped && !this.firstLoadInWorker) { yield; yield* this._trimSteps(trimBatch); } else this._trimOwed(c); } // the hub: its own steps (U5 — a reader's takeover never drives a trim) · B-360d cut 3: a pass that trimmed as it read trims at its end too (the end's cut, whatever the slices) // the hub: its own steps (U5 — a reader's takeover never drives a trim)
    // a pass that loaded many cold rows (a boot, a rebuild after a rewrite) orders them NOW, inside the same
    // long load, not in the next query's walk planning (r3: a 13 M-row settle measured 5 s in a 30-day query)
    if (pass.cooled && c.cold.n - c.cold.sortedN > Math.max(65536, c.cold.n >> 2)) { if (stepped) yield; c.cold.settle(); for (const k of Object.keys(c.cold.idx)) { if (stepped) yield; c.cold.idx[k].settle(); } }
    if (pass.added > 65536 && (!c.sorted || c.sortedLen !== c.events.length)) { if (stepped) yield; this._sortHot(c); } // …and the hot rows' ts order (a 110 k-row sort measured 130 ms in the next query)
    if ((pass.cooled || pass.grew) && !c.overWarned && c.cold.bytes() > this._coldMaxBytes()) { // the declared ceiling, said once (verify #2)
      c.overWarned = true;
      try { global.__vsEvent?.('usage-cold-over-ceiling', String(Math.round(c.cold.bytes() / CB.MB))); } catch { }
      console.warn(`[usage] the ledger's cold columns passed their ${Math.round(this._coldMaxBytes() / CB.MB)} MB ceiling (${Math.round(c.cold.bytes() / CB.MB)} MB, ${c.cold.n} rows) — kept: the money readers' numbers never drop a row`);
    }
    c.whole = true; // a pass ran to its end: from now on a rebuild keeps serving this cache (B-748f)
    if (look) look.landed = true;
    if (c.cells) c.cells.fixed = true; // (B-360d cells small) from now on the cells never grow on this thread: full ⇒ they stand down (_cellsStandDown)
  }
  /** One slice [from, to) of a shard's new bytes: its complete lines taken, the shard's place + append-proof moved past
   *  them (the proof = the last PROBE_BYTES before the place, never reaching back before this pass's start — what one
   *  whole-tail read would have kept). Returns the new place; `from` when the slice holds no complete line. `given`: the slice's
   *  bytes, read aside already (then nothing here asks the disk). */
  _consumeRange(c, fn, fp, st, from, to, passFrom, pass, given = null) {
    let buf = given;
    if (!given) {
      const fd = fs.openSync(fp, 'r');
      try {
        buf = Buffer.alloc(to - from);
        fs.readSync(fd, buf, 0, buf.length, from);
      } finally { fs.closeSync(fd); }
    }
    const lastNl = buf.lastIndexOf(10); // complete lines only — a concurrent append may be mid-write
    if (lastNl < 0) return from;
    let sh = c.shardIx.get(fn);
    if (sh === undefined) { sh = c.shards.length; c.shards.push(fn); c.shardIx.set(fn, sh); }
    for (let at = 0; at <= lastNl;) {
      const nl = buf.indexOf(10, at);
      while (at < nl && buf[at] === 0) at++; // a zero-filled gap (a sparse / crash-truncated tail) glued to a row's start
      if (nl > at) {
        const line = buf.toString('utf8', at, nl);
        let ev = null; try { ev = JSON.parse(line); } catch { }
        if (ev) { const r = this._take(c, ev, sh, from + at, nl - at + 1, pass.seen, CB.idHash(line)); if (r === 1) { pass.grew = true; pass.added++; } else if (r === 2) pass.cooled = true; }
      }
      at = nl + 1;
    }
    const end = from + lastNl + 1, p0 = Math.max(passFrom, end - PROBE_BYTES);
    const tail = () => { const was = c.marks.get(fn).probe; return Buffer.concat([was.subarray(was.length - (from - p0)), buf.subarray(0, lastNl + 1)]); }; // a slice shorter than the proof: its start is the end of the proof the slice before it left
    c.consumed.set(fn, end);
    c.marks.set(fn, { ino: st.ino, mtimeMs: st.mtimeMs, probe: p0 >= from ? Buffer.from(buf.subarray(p0 - from, lastNl + 1)) : given ? tail() : readBytesSync(fp, p0, end) });
    return end;
  }
  /** Bytes with no newline within LINE_MAX_BYTES (a sparse or zero-filled region — no ledger row is near a MiB): the shard's
   *  place + append-proof move past them unread, said once per shard. → the new place. */
  _skipRange(c, fn, fp, st, from, end, passFrom, given = null) {
    const p0 = Math.max(passFrom, end - PROBE_BYTES);
    c.consumed.set(fn, end);
    c.marks.set(fn, { ino: st.ino, mtimeMs: st.mtimeMs, probe: given ? Buffer.from(given.subarray(p0 - from, end - from)) : readBytesSync(fp, p0, end) });
    c.skipped = (c.skipped || 0) + (end - from);
    if (!c.skipSaid) c.skipSaid = new Set();
    if (!c.skipSaid.has(fn)) { c.skipSaid.add(fn); console.warn(`[usage] ${fn}: ${end - from} bytes at offset ${from} hold no ledger row (no line end within ${LINE_MAX_BYTES} bytes) — skipped; the rows around them are read`); }
    return end;
  }
  /** The first newline in [from, to) of a file, read a step at a time into ONE buffer (never the span at once); -1 = none. */
  _nextNewline(fp, from, to) {
    if (to <= from) return -1;
    const buf = Buffer.alloc(Math.min(TAIL_STEP_BYTES, to - from));
    let fd; try { fd = fs.openSync(fp, 'r'); } catch { return -1; }
    try {
      for (let pos = from; pos < to;) {
        const n = fs.readSync(fd, buf, 0, Math.min(buf.length, to - pos), pos);
        if (n <= 0) return -1;
        const i = buf.subarray(0, n).indexOf(10);
        if (i >= 0) return pos + i;
        pos += n;
      }
      return -1;
    } finally { fs.closeSync(fd); }
  }
  /** The ledger's bytes not loaded yet (every shard's size past its place) — the takeover's bound. Never throws. */
  _unreadBytes() {
    const c = this._evCache;
    let left = 0;
    try { for (const f of fs.readdirSync(this.dir)) { if (!/^events-\d{4}-\d{2}\.ndjson$/.test(f)) continue; try { left += Math.max(0, fs.statSync(path.join(this.dir, f)).size - ((c && c.consumed.get(f)) || 0)); } catch { } } } catch { }
    return left;
  }
  _takeoverMax() { return this.takeoverMaxBytes || TAKEOVER_MAX_BYTES; }
  /** The bytes a pending warm has left (re-read at most once a second — the estimator calls a sync reader per anchor pair). */
  _pendingLeft() {
    const c = this._evCache;
    if (!c || !c.pending) return 0;
    if (!c.loading || Date.now() - c.loading.at >= 1000) c.loading = { bytesLeft: this._unreadBytes(), at: Date.now() };
    return c.loading.bytesLeft;
  }
  /** The hot rows in ts order (a STABLE sort: equal ts keep their load order). INCREMENTAL (hotfix usage-ledger-walk ④ — a
   *  fresh hub spent whole seconds re-sorting every hot row because one row arrived): rows only ever APPEND to `events`
   *  between sorts (a rebuild replaces the array with its own order; a trim FILTERS the view — usage-cpu U1), so the new tail
   *  is sorted alone and appended — or merged, old first on equal ts — which is the same order the full stable sort gives.
   *  `sortedSz[k]` = the bytes of `sorted[k]`'s line (the trim's cut walks them from the old end). */
  _sortHot(c) {
    const ts = (e) => e.ts || 0, evs = c.events, n = evs.length;
    const old = c.sorted, n0 = c.sortedLen;
    if (old && c.sortedOf === evs && c.sortedSz && n0 >= 0 && n0 <= n) {
      const ix = []; for (let i = n0; i < n; i++) ix.push(i);
      ix.sort((a, b) => (ts(evs[a]) - ts(evs[b])) || (a - b));
      const add = ix.map((i) => evs[i]), asz = ix.map((i) => c.sizes[i]), osz = c.sortedSz;
      if (!add.length) { /* the view holds every row */ }
      else if (!old.length || ts(add[0]) >= ts(old[old.length - 1])) { c.sorted = old.concat(add); c.sortedSz = osz.concat(asz); }
      else if (add.length <= LATE_ROWS_PLACED && add.length * 16 < old.length) { // a few late rows (usage-cpu U1): each placed by a binary search, the runs between them copied whole
        const parts = [], pz = [];
        let from = 0;
        for (let j = 0; j < add.length; j++) {
          const t = ts(add[j]);
          let lo = from, hi = old.length;
          while (lo < hi) { const q = (lo + hi) >> 1; if (ts(old[q]) <= t) lo = q + 1; else hi = q; }
          if (lo > from) { parts.push(old.slice(from, lo)); pz.push(osz.slice(from, lo)); }
          parts.push([add[j]]); pz.push([asz[j]]); from = lo;
        }
        if (from < old.length) { parts.push(old.slice(from)); pz.push(osz.slice(from)); }
        c.sorted = [].concat(...parts); c.sortedSz = [].concat(...pz);
      } else {
        const out = new Array(old.length + add.length), sz = new Array(old.length + add.length);
        let i = 0, j = 0, k = 0;
        while (i < old.length && j < add.length) { if (ts(add[j]) < ts(old[i])) { sz[k] = asz[j]; out[k++] = add[j++]; } else { sz[k] = osz[i]; out[k++] = old[i++]; } }
        while (i < old.length) { sz[k] = osz[i]; out[k++] = old[i++]; }
        while (j < add.length) { sz[k] = asz[j]; out[k++] = add[j++]; }
        c.sorted = out; c.sortedSz = sz;
      }
    } else {
      const ix = new Array(n); for (let i = 0; i < n; i++) ix[i] = i;
      ix.sort((a, b) => (ts(evs[a]) - ts(evs[b])) || (a - b));
      c.sorted = ix.map((i) => evs[i]); c.sortedSz = ix.map((i) => c.sizes[i]);
      c.fullSorts = (c.fullSorts || 0) + 1; // usage-cpu U1's count: a new cache's first view only
    }
    c.sortedLen = n; c.sortedOf = evs;
  }
  /** One parsed line → hot (1), cold (2) or dropped (0, a duplicate rid — the FIRST copy wins, whatever its
   *  ts; r3 verify #4/#15: a cold hash hit is a candidate, the rid STRING at its place decides). */
  _take(c, ev, sh, off, size, seen, lineHash = NaN) {
    if (ev.rid) {
      if (c.rids.has(ev.rid) || seen.has(ev.rid)) return 0;
      for (const loc of c.cold.idx.rid.findSorted(CB.idHash(ev.rid))) if (this._rowAt(c, loc)?.rid === ev.rid) return 0;
      seen.add(ev.rid);
    }
    // per-SOURCE watermark (offline-bias defense, 2.297.0): the newest
    // event timestamp we hold from each machine — 'local' for this one.
    // Free here (rides the incremental append walk); consumers ask
    // sourceWatermarks() to detect an ACTIVE source that has gone dark.
    const src = ev.host || 'local';
    if ((ev.ts || 0) > (c.srcWm.get(src) || 0)) c.srcWm.set(src, ev.ts);
    // THE ARRIVAL LOG (hotfix usage-ledger-walk B1): after the first whole pass every row that counts (not a remote host's own
    // unresolved bucket) is logged in the order it ARRIVES — what an addition to a cost needs, never the row (a backfill of
    // old rows stays in the cold columns, not resident as objects) — so a cached interval learns which of ITS account's
    // rows arrived since it was last asked, whatever their ts (usage-anchors costBetweenMulti).
    if (c.whole && !(ev.host && ev.atype === 'host')) _logArrival(c, ev);
    if (c.hours && typeof c.hours.add === 'function') { try { c.hours.add(ev); } catch { c.hours = null; } } // B3: the hour sums keep up (usage-anchors installs them)
    if (c.cells) { try { c.cells.add(ev); } catch (e) { c.cells = null; if (e && e.code === 'CELLS_FULL') this._cellsStandDown(c, e); } } // B-360d unit 1: the cells keep up — every row that counts, where it is counted (a failed add stands the cells down: the window folds rows, as before)
    else if (c.cellsFull) this._cellsStandUp(c); // (B-360d cells small) stood down for room: the worker's rebuild is asked again (after a failed one's wait)
    // THE (HOST, ACCOUNT) INDEX (hotfix usage-ledger-walk B2): a remote host's RESOLVED rows (an account, not the host's own
    // bucket) by their ts — the dark-taint question («which accounts did a dark host spend in the last 7 days») answered by
    // binary search (hostAccountsIn), never a 7-day walk. Rows only arrive within a generation; a rewrite is a new cache.
    // KEPT 8 DAYS (B r2): a row older than the index's floor is not held (an ask reaching before the floor walks); every
    // resolved remote row moves the version, held or not. THE ROW CEILING (no host need ever go dark): past
    // HOST_INDEX_MAX_ROWS held rows the index keeps the 8 days behind its newest row (never past the clock); if those alone pass
    // it, the index stands down for this cache (its floor +∞: every ask walks, master's loop).
    if (ev.host && ev.acct && ev.atype !== 'host') {
      const t = ev.ts || 0;
      c.hostAcctVer = (c.hostAcctVer || 0) + 1;
      if (!(t < (c.hostAcctFloor ?? -Infinity))) {
        if (!c.hostAcct) c.hostAcct = new Map();
        let byA = c.hostAcct.get(ev.host); if (!byA) c.hostAcct.set(ev.host, byA = new Map());
        let l = byA.get(ev.acct); if (!l) byA.set(ev.acct, l = { ts: [], sorted: true });
        if (l.ts.length && t < l.ts[l.ts.length - 1]) l.sorted = false;
        l.ts.push(t);
        if (t > (c.hostAcctNewest ?? -Infinity)) c.hostAcctNewest = t;
        if (c.hostAcctRows === undefined) { c.hostAcctRows = 0; for (const m of c.hostAcct.values()) for (const x of m.values()) c.hostAcctRows += x.ts.length; } else c.hostAcctRows++;
        const max = this.hostIndexMaxRows || HOST_INDEX_MAX_ROWS;
        if (c.hostAcctRows > max) {
          this._hostIndexPrune(c, Math.min(c.hostAcctNewest, Date.now()) - 7 * 86400e3, true);
          let n = 0; for (const m of c.hostAcct.values()) for (const x of m.values()) n += x.ts.length;
          if (n > max) { // 8 days alone pass the ceiling: the index stands down (every ask walks) — said once (B r3)
            c.hostAcctDown = { at: Date.now(), rows: n }; c.hostAcct = new Map(); c.hostAcctFloor = Infinity;
            try { console.warn(`[usage] the dark-host index stood down at its ${max}-row ceiling (${n} resolved remote rows in 8 days) — a dark host's accounts are found by walking 7 days of the ledger, as before`); } catch { }
            try { global.__vsEvent?.('usage-dark-index-stood-down', String(n)); } catch { }
            n = 0;
          }
          c.hostAcctRows = n;
        }
      }
    }
    if (ev.ts < c.cutoff && CB.coldable(ev, sh, off) && !c.cold.sn) { c.cold.push(ev, sh, off, lineHash); return 2; } // usage-cpu U1: while a trim's stage is open it waits hot and the trim asks again after its commit (an equal-ms tie with a moved row may then sit after it in the columns: a sum's last ulp, said)
    if (ev.rid) c.rids.add(ev.rid);
    if (ev.mid) c.mids.add(ev.mid); // stream-side id space (live-odometer exclusion join)
    c.events.push(ev); c.sizes.push(size); c.locs.push(CB.locOf(sh, off)); c.hrh.push(lineHash); c.hotBytes += size; // hrh = the WHOLE line's hash (r4, verify #0)
    return 1;
  }
  /** The row at a place (sync, one ≤ 64 KB read) — only on a hash hit. */
  _rowAt(c, loc) {
    const line = readLineAtSync(path.join(this.dir, c.shards[Math.floor(loc / 4294967296)] || ''), loc % 4294967296);
    try { return line == null ? null : JSON.parse(line); } catch { return null; }
  }
  _ledgerWindowMs() { return this.ledgerWindowMs || CB.LEDGER_WINDOW_DAYS * CB.DAY_MS; }
  _ledgerHotMaxBytes() { return this.ledgerHotMaxBytes || CB.LEDGER_HOT_MAX_BYTES; }
  _coldMaxBytes() { return this.coldMaxBytes || CB.COLD_COLUMNS_MAX_BYTES; }
  /** Slide the hot cutoff (the window, the byte ceiling) and move the rows it passed into the cold columns
   *  in ts order (the load order on equal ts). Never while a walk holds the cutoff it started on. */
  _trimHot() { const steps = this._trimSteps(); for (let r = steps.next(); !r.done; r = steps.next()); }
  /** The sync road's trim: the hub's ledger (`firstLoadInWorker`) runs it a step per loop turn, every other instance (the
   *  fold worker's, a CLI's, a test's) to the end at once — the release's order. */
  _trimOwed(c) { if (this.firstLoadInWorker) this._trimLater(c); else this._trimHot(); }
  /** A step per loop turn, one in flight per cache; `c.trimP` settles when it ended. */
  _trimLater(c = this._evCache) {
    if (!c) return null;
    if (c.trimP) return c.trimP;
    const g = this._trimSteps(TRIM_BATCH_ROWS);
    return (c.trimP = new Promise((resolve) => {
      const step = () => {
        let r;
        try { r = g.next(); } catch (e) { r = { done: true }; try { console.warn(`[usage] the ledger's window slide failed: ${(e && e.message) || e} — the hot rows stay as they were; the next pass tries again`); } catch { } }
        if (!r.done) return setImmediate(step);
        c.trimP = null; resolve();
        if (c.trimAgain && this._evCache === c) { c.trimAgain = false; this._trimLater(c); } // rows came below the cut while it ran, or the window is still over its ceiling
      };
      setImmediate(step);
    }));
  }
  /** THE TRIM, `batch` rows a step (usage-cpu U1 — on the hub every trim mapped and sorted every hot row, rebuilt four
   *  arrays of every row in ONE turn and dropped the sorted view, so the next sync reader sorted the whole window again:
   *  36.2 s of full sorts + 11.5 s of trims held). WHOLE FOR A READER AT EVERY STEP:
   *   1. the cut from the sorted view (CB.ledgerCutoffSorted: the rows it passes, never a sort);
   *   2. a read-only pass over the rows as they are — the kept rows' columns built aside, the moved rows found;
   *   3. the moved rows STAGED in the cold slab in ts order (past what a reader counts);
   *   4. ONE commit turn: the rows appended meanwhile carried, the new columns swapped in, the cold rows counted, the sorted
   *      view FILTERED (the moved rows are its prefix: no sort), the cutoff moved; rows that came below the cut meanwhile (or a
   *      window still over its ceiling) ⇒ it asks again (`c.trimAgain`). A walk's plan out ⇒ the stage is dropped and the
   *      walk's end asks again (the release's rule: no slide under a walk);
   *   5. the moved rows' hot ids forgotten — until then a hot id names a row the ledger holds (dedup and the id join agree).
   *  `c.lastTrim` = its counts (test-usage-trim §2). */
  *_trimSteps(batch = Infinity) {
    const c = this._evCache;
    if (!c || c.trim) return;
    // a trim asked while a walk's plan is out never starts under it: it is OWED to the walk's end (_aggregateWalk runs it) —
    // the r4 gate's real-walk leg: dropped here, it waited for the next ingest
    if (c.walking) { c.trimOwed = true; c.lastTrim = { end: 'a walk is out — owed to its end', moved: 0 }; return; }
    c.trim = true; c.trimAgain = false;
    let committed = false;
    try {
      if (!(c.sorted && c.sortedOf === c.events && c.sortedLen === c.events.length && c.sortedSz)) this._sortHot(c);
      const evs = c.events, n = evs.length, S = c.sorted, SZ = c.sortedSz, gone = () => this._evCache !== c || c.events !== evs;
      // HEADROOM (usage-cpu U1): past the ceiling the window is cut to 7/8 of it, so a window that sits at its ceiling is trimmed
      // once per eighth of it that arrives — not at every scan's append (the read-only pass below is O(the hot rows), stepped)
      const max = this._ledgerHotMaxBytes();
      const { cut, visited } = CB.ledgerCutoffSorted({ nowMs: Date.now(), sorted: S, sizes: SZ, total: c.hotBytes, windowMs: this._ledgerWindowMs(), maxBytes: max - Math.floor(max / HOT_HEADROOM), prev: c.cutoff });
      const stat = c.lastTrim = { rows: n, cut, cutVisits: visited, moved: 0, passVisits: 0, stageVisits: 0, commitVisits: 0, steps: 0, maxStep: 0, end: null };
      let lo = 0, hi = S.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if ((S[m].ts || 0) < cut) lo = m + 1; else hi = m; }
      const p = lo;
      if (!p) { c.cutoff = cut; stat.end = 'nothing below the cut'; return; }
      if (c.stuck && c.stuck.cut === cut && c.stuck.p === p) { stat.end = 'the same rows below the cut, none coldable'; return; } // (a row the columns cannot hold stays hot: no pass for nothing)
      let since = 0;
      const tick = (k) => { since += k; if (since >= batch) { stat.maxStep = Math.max(stat.maxStep, since); since = 0; stat.steps++; return true; } return false; };
      const cand = new Set();
      for (let k = 0; k < p; k++) { cand.add(S[k]); if (tick(1)) { yield; if (gone()) { stat.end = 'gone'; return; } } }
      const moved = new Map(), ne = [], ns = [], nl = [], nh = [];
      let hb = 0;
      for (let i = 0; i < n; i++) {
        const ev = evs[i], loc = c.locs[i];
        if (cand.has(ev) && !Number.isNaN(loc) && CB.coldable(ev, Math.floor(loc / 4294967296), loc % 4294967296)) moved.set(ev, i);
        else { ne.push(ev); ns.push(c.sizes[i]); nl.push(loc); nh.push(c.hrh[i]); hb += c.sizes[i]; }
        stat.passVisits++;
        if (tick(1)) { yield; if (gone()) { stat.end = 'gone'; return; } }
      }
      if (!moved.size) { c.cutoff = cut; c.stuck = { cut, p }; stat.end = 'nothing coldable below the cut'; return; }
      for (let k = 0; k < p; k++) {
        const ev = S[k], i = moved.get(ev), w = i !== undefined ? TRIM_STAGE_COST : 1;
        if (since + w > batch && since > 0) { stat.maxStep = Math.max(stat.maxStep, since); since = 0; stat.steps++; yield; if (gone()) { stat.end = 'gone'; return; } } // a staged row WEIGHS its cost: the step ends before it would pass the batch
        since += w; stat.stageVisits++;
        if (i !== undefined) { const loc = c.locs[i]; c.cold.stage(ev, Math.floor(loc / 4294967296), loc % 4294967296, c.hrh[i]); }
      }
      stat.maxStep = Math.max(stat.maxStep, since); since = 0;
      if (c.walking) { c.cold.unstage(); c.trimOwed = true; stat.end = 'a walk is out — the stage dropped'; return; } // the walk's end asks again (_aggregateWalk)
      // THE COMMIT — the one turn: what arrived meanwhile, the filtered view, the swap
      const m = evs.length;
      let below = 0;
      for (let i = n; i < m; i++) { ne.push(evs[i]); ns.push(c.sizes[i]); nl.push(c.locs[i]); nh.push(c.hrh[i]); hb += c.sizes[i]; stat.commitVisits++; if ((evs[i].ts || 0) < cut) below++; }
      const V = c.sorted, VZ = c.sortedSz; // a reader may have merged the appended rows in: the view covers [0, c.sortedLen)
      lo = 0; hi = V.length;
      while (lo < hi) { const q = (lo + hi) >> 1; if ((V[q].ts || 0) < cut) lo = q + 1; else hi = q; }
      const head = [], headSz = [];
      for (let k = 0; k < lo; k++) { stat.commitVisits++; if (!moved.has(V[k])) { head.push(V[k]); headSz.push(VZ[k]); } }
      // the kept rows of the view are copied whole by the engine (a pointer copy — no row is visited here)
      c.sorted = head.concat(V.slice(lo)); c.sortedSz = headSz.concat(VZ.slice(lo)); c.sortedLen -= moved.size; c.sortedOf = ne;
      c.events = ne; c.sizes = ns; c.locs = nl; c.hrh = nh; c.hotBytes = hb;
      c.cold.commit(); committed = true; c.cutoff = cut; c.stuck = null; stat.moved = moved.size; stat.cameBelow = below;
      if (below || c.hotBytes > max) c.trimAgain = true; // the hub's driver asks again (no cold push under the stage; a burst past the ceiling)
      let q = 0;
      for (const ev of moved.keys()) { if (ev.rid) c.rids.delete(ev.rid); if (ev.mid) c.mids.delete(ev.mid); if (++q % batch === 0) { stat.steps++; yield; } }
      stat.end = 'moved';
    } finally { c.trim = false; if (!committed && c.cold.sn) c.cold.unstage(); } // a trim that ended early (a throw, a dropped cache) leaves no stage behind
  }
  /** Does the ledger hold this request / message id? (the live odometer's exclusion join): the hot ids,
   *  then the cold rows' sorted hashes — whatever the caller's ts (r2, verify #14). */
  ledgerKnowsId(id) {
    const c = this._evCache;
    if (!c || !id) return false;
    if (c.rids.has(id) || c.mids.has(id)) return true;
    if (!c.cold.n) return false;
    for (const loc of c.cold.locs('rid', id)) if (this._rowAt(c, loc)?.rid === id) return true; // a hash hit is a candidate (verify #15)
    for (const loc of c.cold.locs('mid', id)) if (this._rowAt(c, loc)?.mid === id) return true;
    return false;
  }
  /** The bounded caches' census rows, each in its ceiling's unit (verify #4): the window in RAW line bytes
   *  (its heap cost is more — the parsed objects + the id sets), the cold columns as ArrayBuffers. */
  cacheCensus() {
    const c = this._evCache;
    return [
      CB.cacheRow('usage ledger window', { bytes: c ? c.hotBytes : 0, count: c ? c.events.length : 0, unit: 'rows', ceiling: this._ledgerHotMaxBytes(), kind: 'heap', basis: 'raw line bytes', enforced: { by: ['src/usage-history.js#_trimHot'], when: 'at every load and scan: the hot cutoff (ledgerCutoff) moves the rows past the ceiling to the cold columns' } }),
      CB.cacheRow('usage ledger cold columns', { bytes: c ? c.cold.bytes() : 0, count: c ? c.cold.n : 0, unit: 'rows', ceiling: this._coldMaxBytes(), kind: 'arraybuffers', basis: 'typed arrays', enforced: { not: 'not enforced: past it the rows still load and the census says OVER — lane lg-providers\' unit 3 (the memory bound, B-360d)' } }),
      // B-360d unit 1 (law 11): the cells (measured 804 k cells ≈ 101 MB packed at 3 M owner-shaped rows — the ceiling 160 MB) and
      // the remote per-month id sets of the ingest (_ingestIx: every `h:` rid of a month a push touched, kept for the process's life)
      CB.cacheRow('usage cells', { bytes: c && c.cells ? c.cells.bytes() : 0, count: c && c.cells ? c.cells.n : 0, unit: 'cells (15-min slot × conversation × model × account …)', ceiling: CELLS_MAX_BYTES, kind: 'arraybuffers', enforced: { not: 'not enforced: past it the cells still grow and the census says OVER — lane lg-providers\' unit 3 (the memory bound, B-360d)' }, basis: 'typed columns, 132 bytes a cell + the open-addressing table + interned names' }),
      (() => { let n = 0; for (const ix of (this._ingestIx ? this._ingestIx.values() : [])) n += ix && ix.rids ? ix.rids.size : 0; return CB.cacheRow('usage remote id sets', { bytes: n * REMOTE_ID_BYTES, count: n, unit: 'remote request ids (per month a push touched)', ceiling: REMOTE_IDS_MAX_BYTES, enforced: { not: 'not enforced: an ingest adds its ids and the census says OVER — the ruling gives them a ceiling in lane lg-providers\' unit 3 (B-360d)' }, kind: 'heap', basis: `≈ ${REMOTE_ID_BYTES} bytes an id (a short string in a Set — estimated; unit 3 bounds it)` }); })(),
      ...(STUCK.size ? [CB.cacheRow('usage fold workers stuck', { count: STUCK.size, unit: 'workers (storage not answering)' })] : []), // r4, verify #2
      // hotfix usage-ledger-walk B (主开发's condition 3): every index the commit keeps, bounded and counted
      ...this._ledgerWalkCensus(c),
    ];
  }
  _ledgerWalkCensus(c) {
    const rows = [];
    const L = c && c.arr, arrBytes = L ? [L.ts, ...L.tok, L.key, L.acct, L.be, L.model].reduce((n, a) => n + a.byteLength, 0) : 0;
    let names = 0, nameBytes = 0; if (L) for (const k of Object.keys(L.names)) for (const v of L.names[k]) { names++; nameBytes += 136 + String(v).length; } // r3: measured ≈ 150 / 166 B for a 20- / 40-character name (the string, its Map entry, its slot)
    rows.push(CB.cacheRow('usage arrival log', { bytes: arrBytes + nameBytes, count: L ? Math.min(L.seq - (L.start || 0), L.cap) : 0, unit: 'rows', ceiling: ARR_CAP * 64 + 4 * ARR_NAMES_MAX * 128, kind: 'arraybuffers', enforced: { by: ['src/usage-history.js#_logArrival'], when: 'by construction: a ring of ARR_CAP rows allocated whole, the names capped at ARR_NAMES_MAX a table' }, basis: `typed columns, 64 bytes a row (allocated whole at the first arrival) + ${names} interned names at ≈ 136 bytes + 1 a character (measured) — each table's ceiling ${ARR_NAMES_MAX} names: at it the log restarts (an older mark walks)${L && L.restarts ? ` — RESTARTED ${L.restarts} time${L.restarts > 1 ? 's' : ''} (last at sequence ${L.start})` : ''}` }));
    const H = c && c.hours && c.hours.cells;
    const UAx = require('./usage-anchors.js'), down = c && c.hoursOver && typeof c.hoursOver === 'object' ? c.hoursOver : null;
    rows.push(CB.cacheRow('usage hour sums', { bytes: H ? H.bytes : 0, count: H ? H.blocks : 0, unit: '(account, UTC day) blocks of 24 hours', ceiling: UAx.HOURS_MAX_BYTES, kind: 'heap', enforced: { by: ['src/usage-anchors.js#_hoursStandDown'], when: 'at every build: past the ceiling the sums stand down (they stop building; readers walk the rows)' }, basis: down ? `STOOD DOWN at ${(down.bytes / 1048576).toFixed(1)} MB (${down.blocks} day blocks) past the ${Math.round(UAx.HOURS_MAX_BYTES / 1048576)} MB ceiling — a long interval walks (master's road) until the ledger is rebuilt` : `${UAx.HOUR_BLOCK_BYTES} bytes a block (24 hours × 10 numbers + the array and its Map entry, measured) — at the ceiling the sums stand down for this ledger (a long interval walks, master's road)` }));
    let hostTs = 0; if (c && c.hostAcct) for (const byA of c.hostAcct.values()) for (const l of byA.values()) hostTs += l.ts.length;
    const hdown = c && c.hostAcctDown;
    rows.push(CB.cacheRow('usage dark-host index', { bytes: hostTs * 12, count: hostTs, unit: 'resolved remote rows', ceiling: HOST_INDEX_MAX_ROWS * 12, kind: 'heap', enforced: { by: ['src/usage-history.js#_take'], when: 'at every add: past the ceiling the index stands down (a dark host\'s accounts are found by a walk)' }, basis: hdown ? `STOOD DOWN at ${hdown.rows} rows (8 days alone past the ${HOST_INDEX_MAX_ROWS}-row ceiling) — a dark host's accounts are found by walking 7 days (master's loop)` : `≤ 12 bytes a row (counted at a growing array's 12; a pruned one measures 8.5) — kept ${HOST_INDEX_KEEP_MS / 86400e3} days behind its last ask (the dark-taint question asks 7), and past ${HOST_INDEX_MAX_ROWS} rows the ${HOST_INDEX_KEEP_MS / 86400e3} days behind its newest row (if those alone pass it, the index stands down): older rows dropped, an ask before the floor walks` }));
    try { const m = require('./usage-anchors.js').costMemoCensus(this); if (m) rows.push(CB.cacheRow('usage cost memo', m)); } catch { }
    return rows;
  }

  // THE COLD ROWS' FULL FIELDS (B-9428 r2): the slab's ordered positions in [from, to], cut into one group per
  // UTC month of ts; usage-cold-walk.js reads each row at its (shard, offset) — what the cache loaded, where it
  // lives, in its ts order.
  _coldWalk(from, to) {
    const c = this._evCache, s = c.cold;
    s.settle();
    const q0 = from ? s.lowerBound(from) : 0, q1 = to ? s.upperBound(to) : s.n;
    const groups = [];
    for (let a = q0; a < q1;) {
      const d = new Date(s.ts[a]);
      const b = Math.max(a + 1, Math.min(q1, s.lowerBound(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))));
      groups.push({ sh: s.sh.slice(a, b), off: s.off.slice(a, b), ts: s.ts.slice(a, b), rh: s.rh.slice(a, b) }); // what each place must hold (verified)
      a = b;
    }
    return { dir: this.dir, shards: c.shards.slice(), groups };
  }
  /** SYNC, every row in [from, to] with all its fields in ts order — the declared on-loop reader (a
   *  migration, a test; aggregate()). The server's route folds the cold part in a worker (aggregateAsync). */
  * _allRows(from, to) {
    this._loadEvents();
    if (this._evCache.stale) this._rebuildOnLoop(); // B-748f: a stale cache's places only STALE, and a sync reader cannot wait for the worker
    const c = this._evCache;
    if (!c.cold.n || (from && from >= c.cutoff)) { yield* this._hotEvents(from, to); return; }
    yield* this._merged(coldRows(this._coldWalk(from, to)), from, to, this._sortedEvents());
  }
  /** The cold rows a lookup's hashes name, ONE line each read at its (shard, offset) (verify #6); the LAST
   *  match in load order — the old backwards search's answer. */
  async _coldFind(id, pred) {
    const c = this._evCache;
    if (!c || !c.cold.n) return null;
    let best = null, bestAt = -1;
    for (const loc of c.cold.candidates(id)) { // O(log n) on the hash index (verify #18), one line each
      let ev; try { ev = JSON.parse(await readLineAt(path.join(this.dir, c.shards[Math.floor(loc / 4294967296)]), loc % 4294967296)); } catch { continue; }
      if (ev && pred(ev) && loc > bestAt) { best = ev; bestAt = loc; }
    }
    return best;
  }
  /** The cold fold in a worker (usage-cold-worker.js): one per walk, terminated after; the main thread never
   *  parses a cold line for the route. */
  _foldInWorker(msg) {
    return this._inWorker({ op: 'fold', rowBudget: this.coldRowBudget || CB.COLD_ROW_BUDGET, ...msg }, [...msg.walk.groups.flatMap((g) => [g.sh.buffer, g.off.buffer, g.ts.buffer, g.rh.buffer]), msg.hot.tss.buffer, msg.hot.locs.buffer, msg.hot.rh.buffer]);
  }
  /** ONE fold-worker job at a time, whichever it is — a fold or the ledger rebuild (B-748f): the next spawns when the
   *  previous settled (its terminate() awaited). */
  _inWorker(msg, transfer) {
    const p = (this._workerTail || Promise.resolve()).then(() => this._spawnJob(msg, transfer));
    this._workerTail = p.then(() => { }, () => { });
    return p;
  }
  _spawnJob(msg, transfer) {
    if (STUCK.size) return Promise.reject(Object.assign(new Error(`the usage ledger is not answering (storage) — ${STUCK.size} fold worker(s) stuck in a read; usage summaries resume when it returns`), { code: 'STUCK' }));
    return new Promise((resolve, reject) => {
      let w, settled = false, timer = null, exited = false;
      const rb = msg.op === 'rebuild'; // the rebuild has its own seams: a fold stub (coldWorkerFile) knows no 'rebuild'
      const file = (rb ? this.rebuildWorkerFile : this.coldWorkerFile) || path.join(__dirname, 'usage-cold-worker.js');
      const capMb = (rb ? this.rebuildWorkerHeapMb : this.coldWorkerHeapMb) || COLD_WORKER_HEAP_MB; // the hard limit never under 64 MB: below ~16 MB V8 dies PROCESS-WIDE deserializing the isolate (measured)
      // …and a rebuild gets at least the MAIN thread's own heap limit: it builds what the on-loop rebuild built there (the pass's id set
      // holds every rid of the ledger) — a smaller cap would fail it forever on a big ledger
      // INCIDENT H1: the main thread's bound may now be a share of the machine (up to 8 GB) — the rebuild keeps the RUNTIME's own limit
      // (the floor the boot carried in VIBESPACE_HEAP_FLOOR_MB when it raised the bound; else the main limit, which then IS the runtime's or the operator's)
      const mainMb = Number(process.env.VIBESPACE_HEAP_FLOOR_MB) > 0 ? Number(process.env.VIBESPACE_HEAP_FLOOR_MB) : Math.round(v8.getHeapStatistics().heap_size_limit / 1048576);
      const heapMb = rb && !this.rebuildWorkerHeapMb ? Math.max(capMb, mainMb) : capMb;
      // execArgv [] (r3, verify #1/#12) does NOT keep a parent's --max-old-space-size off: that flag is process-wide in V8 and replaces
      // resourceLimits whatever execArgv says (test-cache-bounds-walks §14) — the hub's boot clears its own flag before any Worker (INCIDENT H1)
      const threads = EH.threadsNow(); // the diff around the constructor names the worker's thread (the exit hook's judge)
      try { w = new Worker(file, { execArgv: [], resourceLimits: { maxOldGenerationSizeMb: Math.max(64, heapMb), maxYoungGenerationSizeMb: 32 } }); } catch (e) { reject(e); return; }
      LIVE.set(w, EH.threadAdded(threads)); EH.atJoin('usage-fold', foldJoinJudge);
      trackWorker(rb ? 'usage-ledger-rebuild' : 'usage-cold-fold', w); // the memory census (src/worker-memory.js)
      if (rb) this._rebuildWorkers = (this._rebuildWorkers || 0) + 1; else this._coldWalks = (this._coldWalks || 0) + 1;
      w.on('exit', () => { exited = true; LIVE.delete(w); if (STUCK.delete(w)) console.log(`[usage] a stuck fold worker exited — ${STUCK.size} still stuck${STUCK.size ? '' : '; usage summaries resume'}`); });
      // ONE worker at a time (r4): the request settles only after terminate() — awaited for its own deadline;
      // a worker still alive then is STUCK (counted, said once, no new worker until it exits)
      const end = async (fn, v) => {
        if (settled) return; settled = true; clearTimeout(timer);
        const tdl = this.coldTerminateDeadlineMs || CB.COLD_TERMINATE_DEADLINE_MS;
        await Promise.race([w.terminate().catch(() => { }), new Promise((r) => setTimeout(r, tdl).unref?.())]);
        if (!exited) { STUCK.add(w); console.warn(`[usage] a fold worker did not exit ${Math.round(tdl / 1000)} s after terminate (blocked in a read — the storage is not answering): ${STUCK.size} stuck; new usage summaries are refused until it exits`); }
        fn(v);
      };
      const deadline = this.coldFoldDeadlineMs || CB.COLD_FOLD_DEADLINE_MS;
      timer = setTimeout(() => end(reject, Object.assign(new Error(`the fold passed its ${Math.round(deadline / 1000)} s deadline and was stopped`), { code: 'DEADLINE' })), deadline);
      w.on('message', (m) => {
        if (m && m.ev === 'memory') return;
        if (m && m.ev === 'done') end(resolve, m);
        else if (m && m.ev === 'error') end(reject, Object.assign(new Error(m.error), { code: m.code || 'FOLD' }));
      });
      w.on('error', (e) => end(reject, Object.assign(new Error(e && e.code === 'ERR_WORKER_OUT_OF_MEMORY' ? 'the fold worker ran out of memory' : 'the fold worker failed: ' + (e && e.message)), { code: (e && e.code) || 'WORKER' })));
      w.on('exit', (code) => end(reject, Object.assign(new Error('the fold worker exited (' + code + ')'), { code: 'WORKER' })));
      w.postMessage({ id: 1, capMb, ...msg }, transfer);
    });
  }
  /** The worker folded with no account / session tables: name what it could not on the answer's rows,
   *  exactly as _aggRow would have (live?.name || the row's own, live?.tail, !live; the session's meta name). */
  _fixLabels(ans) {
    if (ans.top) { for (const r of ans.top) r.name = r.name || (this._lastMetaMap && this._lastMetaMap[r.key] && this._lastMetaMap[r.key].name) || null; return; }   // (an answer of one folder has no other rows)
    for (const r of ans.groups.account || []) if (r.deleted) { const live = this._resolveAccount(r.key); if (live) { if (live.name) r.name = live.name; r.tail = null; r.deleted = false; } }
    for (const r of ans.groups.pool || []) if (r.deleted) { const p = this._resolveAccount(r.key); if (p) { r.name = p.name || r.key; r.deleted = false; } }
    for (const r of ans.groups.session || []) if (r.team) { for (const m of r.members || []) if (!m.name) m.name = (this._lastMetaMap && this._lastMetaMap[m.key] && this._lastMetaMap[m.key].name) || null; } else { const sm = this._lastMetaMap ? this._lastMetaMap[r.key] : null; r.name = sm?.name || null; }
  }

  // Pre-load the event cache (called once at boot so the first Usage window
  // open doesn't pay the full-ledger parse).
  warm() { try { this._loadEvents(); const c = this._evCache; c.cold.settle(); for (const k of Object.keys(c.cold.idx)) c.cold.idx[k].settle(); } catch {} } // B-9428: the cold columns ordered + right-sized now, not at the first query
  /** THE BOOT WARM OFF THE LOOP (B-1319, measured 2026-10-13: warm() parsed the whole ledger in ONE tick — 3.5 s on a
   *  production-shaped 400 MB ledger in a lane, the 7.45 s "main loop held" canary 8 s after a production boot). The same
   *  load pass (`_loadSteps`), `chunkBytes` per tick, the cold columns settled after it a step at a time; `next` hands the
   *  loop back between steps. A reader that comes during it (`_loadEvents`) finishes the pass itself while what is left is
   *  ≤ TAKEOVER_MAX_BYTES; a reload under it (a shard deduped or rewritten before the first whole load) RESTARTS it from the
   *  files as they are now, stepped (lane ledger-dedup-law r2); a cache another door replaced whole ends it. Resolves
   *  {slices, rows, restarts}; never rejects. */
  warmStepped({ chunkBytes = WARM_SLICE_BYTES, trimBatch = TRIM_BATCH_ROWS, next = (fn) => setImmediate(fn) } = {}) {
    if (this.firstLoadInWorker) { // ledger-boot-load: the boot's warm JOINS the first load in the fold worker (no slice parsed on the loop)
      this._loadEvents();
      return (this._warmP = this.bootLoadLanded().then(() => { const c = this._evCache; return { slices: 0, rows: c ? c.events.length + c.cold.n : 0, worker: true }; }));
    }
    return (this._warmP = new Promise((resolve) => {
      let gen = null, cur = null, slices = 0, phase = 'load', keys = null, restarts = 0;
      const done = () => { if (this._warmRestart === restart) this._warmRestart = null; if (cur && cur.pending === gen) cur.pending = null; const c = this._evCache; resolve({ slices, rows: c ? c.events.length + c.cold.n : 0, restarts }); };
      // lane ledger-dedup-law r2 (a dedup that ended mid-warm KILLED it — `_rebuildInWorker` nulled the half-built cache, this
      // warm saw it gone and ended, and the next reader parsed the whole ledger in its own tick): the door hands a reload under
      // this warm HERE — the half-built cache dropped, the pass started again from the files as they are now (its first slice
      // in this call, the rest a step per turn); the promise (whenWarm, every waiting reader) stays pending until it ends
      const restart = (why) => {
        try { if (gen) gen.return(); } catch { }
        restarts++; phase = 'load'; // the door dropped the half-built cache: the new pass makes its own
        gen = this._loadSteps(chunkBytes, trimBatch);
        const r = gen.next(); slices++;
        cur = this._evCache;
        if (cur && !r.done) cur.pending = gen;
        else if (cur) { phase = 'settle'; keys = ['', ...Object.keys(cur.cold.idx)]; }
        console.log(`[usage] the ledger's boot warm restarts (${why}) — stepped, from the files as they are now`);
      };
      this._warmRestart = restart;
      const step = () => {
        try {
          if (gen && this._evCache !== cur) { try { gen.return(); } catch { } return done(); }
          if (phase === 'load') {
            if (!gen) gen = this._loadSteps(chunkBytes, trimBatch);
            if (cur) cur.pending = null;
            const r = gen.next(); slices++;
            cur = this._evCache;
            if (!r.done) { cur.pending = gen; return next(step); }
            if (cur.pending === gen) cur.pending = null;
            phase = 'settle'; keys = ['', ...Object.keys(cur.cold.idx)]; return next(step); // warm()'s own settle, one column set per tick
          }
          const k = keys.shift(); slices++;
          if (k === '') cur.cold.settle(); else cur.cold.idx[k].settle();
          return keys.length ? next(step) : done();
        } catch { return done(); }
      };
      step();
    }));
  }

  // THE LEDGER REBUILD OFF THE LOOP (B-748f, the never-block law; memory-residency verify r3 #4): a rebuild parsed the whole
  // ledger in ONE loop turn — 5 s at 497 MB, 69 s at 4.9 GB measured — every time a shard was rewritten, shrank or
  // vanished, a walk read a stale place, or a repair asked for a reload. Now the parse runs in the fold worker (the same
  // file, one job at a time with the folds); the loop keeps serving the previous cache — stale but whole, never a
  // blank — stages the result a chunk per turn and swaps it in with ONE assignment. Asks during a rebuild join it; a
  // failed rebuild keeps the previous cache, says why in one line, and tries again after REBUILD_RETRY_MS (doubling).
  /** THE ONE DOOR every ledger re-parse goes through. true = the worker took it (the cache keeps serving); false = there
   *  is no whole cache to keep serving (the first load is still under way): dropped, the caller's pass starts over. */
  _rebuildInWorker(why, c = this._evCache) {
    if (!c) return false; // nothing loaded: the first load reads the ledger as it is
    if (c !== this._evCache) return true; // a rebuilt cache already replaced the one that was asked about
    if (!c.whole) { this._evCache = null; if (c.pending && this._warmRestart) this._warmRestart(why); return false; } // lane ledger-dedup-law r2: under the boot warm ⇒ the warm restarts (stepped), never a reader's full load
    if (!c.stale) c.stale = why;
    this._requestRebuild(why).catch(() => { }); // a failure is said once, by the job
    return true;
  }
  /** THE DECLARED ON-LOOP REBUILD — the sync full-row readers only (aggregate(), rows(): a migration, a test; no server
   *  caller — test-ledger-rebuild's census): they cannot wait for the worker, and a stale cache's places only STALE. */
  _rebuildOnLoop() { this._evCache = null; this._loadEvents(); }
  /** The rebuild in flight (an ask joins it), a new one, or — inside a failed one's retry wait — that failure again. */
  _requestRebuild(why) {
    if (this._rb) { this._rb.asks++; return this._rb.p; }
    if (this._rbFail && Date.now() < this._rbFail.retryAt) return Promise.reject(this._rbFail.err);
    const job = { why, asks: 1, p: null };
    this._rb = job;
    job.p = this._rebuildJob(job).finally(() => { if (this._rb === job) this._rb = null; });
    return job.p;
  }
  /** Resolves when no rebuild is in flight (a test; a reader that wants the rebuilt figures). Never rejects. */
  rebuildSettled() { return this._rb ? this._rb.p.then(() => { }, () => { }) : Promise.resolve(); }
  async _rebuildJob(job) {
    const t0 = Date.now(), began = performance.now();
    try {
      const res = await this._inWorker({ op: 'rebuild', dir: this.dir, windowMs: this._ledgerWindowMs(), hotMaxBytes: this._ledgerHotMaxBytes(), coldMaxBytes: this._coldMaxBytes() }, []);
      const t1 = Date.now(), next = await this._stageBuilt(res.built);
      this._owe([...this._ownAt].filter(([, at]) => at >= began).map(([fn]) => fn));   // B-9a2a: appended after the worker began to read, so perhaps not in what it built — whatever the cache before it had read
      this._swapCache(next);
      this._rbFail = null;
      const rows = next.events.length + next.cold.n, b = this._boot;
      if (b) { // the first load (lane ledger-boot-load): its cost said — the worker's wall time, the hand-over's
        this.firstLoadStats = { tries: b.tries, workerMs: t1 - t0, stageMs: Date.now() - t1, chunks: res.built.chunks.length, rows };
        console.log(`[usage] the ledger's first load ran in the fold worker${b.fails ? ` (try ${b.tries}; the failure said above)` : ''}: ${rows} rows read and hashed in ${((t1 - t0) / 1000).toFixed(1)} s off the loop, handed over in ${((Date.now() - t1) / 1000).toFixed(1)} s (${res.built.chunks.length} chunks, one a turn) — the usage figures said «loading» meanwhile`);
      } else console.log(`[usage] the ledger cache was rebuilt in the fold worker (${job.why}${job.asks > 1 ? `; ${job.asks - 1} more ask(s) joined it` : ''}): ${next.events.length + next.cold.n} rows in ${((Date.now() - t0) / 1000).toFixed(1)} s — the previous cache served meanwhile`);
    } catch (e) {
      const n = (this._rbFail ? this._rbFail.n : 0) + 1, wait = Math.min(REBUILD_RETRY_MAX_MS, REBUILD_RETRY_MS * 2 ** (n - 1)), why = (e && e.message) || String(e);
      this._rbFail = { n, retryAt: Date.now() + wait, err: Object.assign(new Error(`the usage ledger could not be rebuilt after ${job.why} (${why}) — the previous figures keep serving; it tries again in ${Math.round(wait / 1000)} s`), { code: 'REBUILD', why }) };
      if (!this._boot) console.warn(`[usage] the ledger cache rebuild failed (${job.why}): ${why} — the previous cache keeps serving; next try in ${Math.round(wait / 1000)} s`);
      throw this._rbFail.err;
    }
  }
  /** THE CELLS STAND DOWN FOR ROOM (B-360d cells small, 主开发 r2935 / r2941): the hub's thread never copies or rehashes the cells —
   *  full, they stand down: every ask folds rows (the row road, as when there are no cells; every row is in the ledger, none is
   *  dropped) and the fold worker REBUILDS the cache off the loop, its cells sized to the cells in use plus a headroom
   *  (UsageCells.headroomOf), handed over as transferred buffers; the swap stands them up (the rows appended meanwhile are read
   *  once from the worker's own marks). The cache is NOT marked stale: its rows still serve every ask meanwhile. */
  _cellsStandDown(c, e) {
    c.cellsFull = { at: Date.now(), n: (e && e.message) || '' };
    console.log(`[usage] ${(e && e.message) || 'the usage cells are full'} — they stand down: the Usage window folds rows until the fold worker sizes new ones (a rebuild off the loop)`);
    this._cellsStandUp(c);
  }
  _cellsStandUp(c) {
    if (c !== this._evCache || this._rb) return;
    if (this._rbFail && Date.now() < this._rbFail.retryAt) return;   // a failed rebuild's wait: asked again by the next row after it
    this._requestRebuild('the usage cells are full').catch(() => { });
  }
  /** The worker's half (usage-cold-worker.js runs it on its own instance): the ONE load pass to its end + warm()'s settle
   *  + the hot rows' ts order (= _sortHot's stable sort), packed — the cold columns' ArrayBuffers moved whole, the hot rows
   *  and their ids v8-serialized in chunks of HOT_CHUNK_ROWS inside ONE transferred buffer. */
  _packWhole() {
    this._evCache = null; // the worker's own instance: its first load
    this._loadEvents();
    const c = this._evCache;
    c.cold.settle(); for (const k of Object.keys(c.cold.idx)) c.cold.idx[k].settle();
    const n = c.events.length, perm = new Uint32Array(n);
    for (let i = 0; i < n; i++) perm[i] = i;
    perm.sort((a, b) => ((c.events[a].ts || 0) - (c.events[b].ts || 0)) || (a - b));
    const parts = [], put = (k, arr) => { for (let a = 0; a < arr.length; a += HOT_CHUNK_ROWS) parts.push([k, v8.serialize(arr.slice(a, a + HOT_CHUNK_ROWS))]); };
    put('ev', c.events); put('rid', [...c.rids]); put('mid', [...c.mids]);
    const buf = new Uint8Array(parts.reduce((t, [, b]) => t + b.length, 0)), chunks = [];
    let at = 0;
    for (const [k, b] of parts) { buf.set(b, at); chunks.push({ k, at, len: b.length }); at += b.length; }
    const sizes = Float64Array.from(c.sizes), locs = Float64Array.from(c.locs), hrh = Float64Array.from(c.hrh), cold = c.cold.parts(), cells = c.cells ? c.cells.sizedTo(UsageCells.headroomOf(c.cells.n)).parts() : null; // (B-360d cells small) sized HERE, on the worker's thread: the cells in use plus a headroom
    const marks = [...c.marks].map(([f, m]) => [f, { ino: m.ino, mtimeMs: m.mtimeMs, probe: new Uint8Array(m.probe) }]);
    return {
      built: { buf, chunks, sizes, locs, hrh, perm, hotBytes: c.hotBytes, cold: cold.parts, cells, consumed: [...c.consumed], marks, srcWm: [...c.srcWm], hostAcct: [...(c.hostAcct || new Map())].map(([h, m]) => [h, [...m].map(([a, l]) => [a, l.ts.slice()])]), hostAcctFloor: c.hostAcctFloor ?? null, hostAcctNewest: c.hostAcctNewest ?? null, cutoff: c.cutoff, shards: c.shards, overWarned: !!c.overWarned },
      transfer: [buf.buffer, sizes.buffer, locs.buffer, hrh.buffer, perm.buffer, ...cold.transfer, ...(cells ? c.cells.transfer() : [])],
    };
  }
  /** The loop's half: the built cache staged where no reader looks — a chunk of hot rows (or ids) per loop turn, the cold
   *  columns taken whole (moved, not copied). */
  async _stageBuilt(b) {
    const events = [], sizes = [], locs = [], hrh = [], rids = new Set(), mids = new Set();
    for (const ch of b.chunks) {
      const rows = v8.deserialize(Buffer.from(b.buf.buffer, b.buf.byteOffset + ch.at, ch.len));
      if (ch.k === 'ev') for (const ev of rows) { const i = events.length; events.push(ev); sizes.push(b.sizes[i]); locs.push(b.locs[i]); hrh.push(b.hrh[i]); }
      else { const ids = ch.k === 'rid' ? rids : mids; for (const id of rows) ids.add(id); }
      await new Promise((r) => setImmediate(r));
    }
    const sorted = new Array(events.length), sortedSz = new Array(events.length);
    for (let k = 0; k < sorted.length; k++) { sorted[k] = events[b.perm[k]]; sortedSz[k] = sizes[b.perm[k]]; }
    const marks = new Map(b.marks.map(([f, m]) => [f, { ino: m.ino, mtimeMs: m.mtimeMs, probe: Buffer.from(m.probe.buffer, m.probe.byteOffset, m.probe.length) }]));
    return { consumed: new Map(b.consumed), marks, events, sizes, locs, hrh, hotBytes: b.hotBytes, rids, mids, cells: b.cells ? UsageCells.fromParts(b.cells) : null, srcWm: new Map(b.srcWm), hostAcct: new Map((b.hostAcct || []).map(([h, m]) => [h, new Map(m.map(([a, ts]) => [a, { ts, sorted: false }]))])), hostAcctFloor: b.hostAcctFloor ?? undefined, hostAcctNewest: b.hostAcctNewest ?? undefined, checkedAt: 0, cold: CB.ColdSlab.fromParts(b.cold), cutoff: b.cutoff, walking: 0, shards: b.shards, shardIx: new Map(b.shards.map((f, i) => [f, i])), sorted, sortedSz, sortedLen: events.length, sortedOf: events, overWarned: b.overWarned, whole: true };
  }
  /** THE SWAP: ONE assignment — a reader sees the previous cache or the rebuilt one, each whole — and a new generation for
   *  the cost memos (usage-anchors keys on ledgerGen). The appends since the worker read come in the next pass (checkedAt 0). */
  _swapCache(next) { next.checkedAt = 0; this._evCache = next; this.ledgerGen = (this.ledgerGen || 0) + 1; this._absorbStepped(); } // usage-cpu U5: the bytes appended while the worker built it are taken a slice a turn (the hub's ledger; elsewhere a no-op)

  /** B2 (hotfix usage-ledger-walk): the accounts a remote host in `hosts` spent on (a resolved row: an account, not the
   *  host's own bucket) with a ts in [since, to] — by binary search over the (host, account) index kept in _take; the same
   *  set as walking the rows (usage-pool-engine darkTaintedAccounts' old loop). `ver` = the index's version. KEPT 8 DAYS
   *  (B r2): an ask reaching before the index's floor walks the rows (the old loop, verbatim); after an ask the index drops
   *  what lies a day before its `since` (once a day — the 7-day question never reaches back there). */
  hostAccountsIn(hosts, since, to) {
    try { this._loadEvents(); } catch { }
    const c = this._evCache, accts = new Set();
    if (!c) return { accts, ver: 0 };
    if (since < (c.hostAcctFloor ?? -Infinity)) {
      const hs = new Set(hosts || []);
      for (const ev of this._events(since, to)) if (ev.host && hs.has(ev.host) && ev.acct && ev.atype !== 'host') accts.add(ev.acct);
      return { accts, ver: c.hostAcctVer || 0, walked: true };
    }
    if (!c.hostAcct) { this._hostIndexPrune(c, since); return { accts, ver: c.hostAcctVer || 0 }; }
    for (const h of hosts || []) {
      const byA = c.hostAcct.get(h); if (!byA) continue;
      for (const [acct, l] of byA) {
        if (accts.has(acct)) continue;
        if (!l.sorted) { l.ts.sort((x, y) => x - y); l.sorted = true; }
        let lo = 0, hi = l.ts.length;
        while (lo < hi) { const m = (lo + hi) >> 1; if (l.ts[m] < since) lo = m + 1; else hi = m; }
        if (lo < l.ts.length && l.ts[lo] <= to) accts.add(acct);
      }
    }
    this._hostIndexPrune(c, since);
    return { accts, ver: c.hostAcctVer || 0 };
  }
  _hostIndexPrune(c, since, full = false) {
    const cut = since - (HOST_INDEX_KEEP_MS - 7 * 86400e3);
    if (!(cut > (c.hostAcctFloor ?? -Infinity) + (full ? 0 : 86400e3))) return; // once a day of floor (the ceiling: whenever it moves)
    if (c.hostAcct) for (const [h, byA] of c.hostAcct) {
      for (const [a, l] of byA) {
        if (!l.sorted) { l.ts.sort((x, y) => x - y); l.sorted = true; }
        let lo = 0, hi = l.ts.length;
        while (lo < hi) { const m = (lo + hi) >> 1; if (l.ts[m] < cut) lo = m + 1; else hi = m; }
        if (lo === l.ts.length) byA.delete(a); else if (lo) l.ts = l.ts.slice(lo);
      }
      if (!byA.size) c.hostAcct.delete(h);
    }
    c.hostAcctFloor = cut; c.hostAcctRows = undefined; // recounted at the next held row
  }
  /** B1: the arrivals since sequence number `seq` (exclusive) as light rows { ts, key, i, o, cw5, cw1, cr, acct, be, model } —
   *  the fields _cost / _addRow read — in arrival order; null when the log no longer holds `seq` (it moved past it: the
   *  caller walks, master's road). `arrivalSeq()` = the number of rows logged in this generation so far. */
  arrivalSeq() { try { this._loadEvents(); } catch { } const L = this._evCache && this._evCache.arr; return L ? L.seq : 0; }
  /** ONE SNAPSHOT (B r2, MUST 2): one load now and none until the returned release is called — every read in between (the
   *  version, the arrival mark, the walk) is of the same ledger. Re-entrant; the release is idempotent. */
  _pinLoad() {
    this._loadEvents();
    this._pinDepth = (this._pinDepth || 0) + 1;
    let done = false;
    return () => { if (done) return; done = true; this._pinDepth--; };
  }
  /** B1 r2: the arrivals since `seq` (exclusive) of the account keys in `keys` with a ts in [from, to] — read from the
   *  columns, a light row built only for one that matches (the walk's fields); null when the log no longer holds `seq`. */
  arrivalsFor(seq, keys, from, to) {
    const L = this._evCache && this._evCache.arr;
    if (!L) return seq === 0 ? [] : null;
    if (seq < Math.max(L.start || 0, L.seq - L.cap) || seq > L.seq) return null;
    const want = []; for (const k of keys) { const x = L.ids.key.get(k); if (x !== undefined) want.push(x); }
    const out = [];
    if (!want.length) return out;
    const w0 = want[0], one = want.length === 1, lo = from == null ? -Infinity : from, hi = to == null ? Infinity : to;
    for (let q = seq; q < L.seq; q++) {
      const j = q % L.cap, t = L.ts[j];
      if (t < lo || t > hi) continue;
      const kx = L.key[j];
      if (one ? kx !== w0 : !want.includes(kx)) continue;
      out.push({ ts: t, key: L.names.key[kx], i: L.tok[0][j], o: L.tok[1][j], cw5: L.tok[2][j], cw1: L.tok[3][j], cr: L.tok[4][j], acct: L.names.acct[L.acct[j]], be: L.names.be[L.be[j]], model: L.names.model[L.model[j]] });
    }
    return out;
  }
  arrivalsSince(seq) {
    const L = this._evCache && this._evCache.arr;
    if (!L) return seq === 0 ? [] : (seq > 0 ? null : null);
    if (seq < Math.max(L.start || 0, L.seq - L.cap) || seq > L.seq) return null;
    const out = [];
    for (let q = seq; q < L.seq; q++) {
      const j = q % L.cap;
      out.push({ ts: L.ts[j], key: L.names.key[L.key[j]], i: L.tok[0][j], o: L.tok[1][j], cw5: L.tok[2][j], cw1: L.tok[3][j], cr: L.tok[4][j], acct: L.names.acct[L.acct[j]], be: L.names.be[L.be[j]], model: L.names.model[L.model[j]] });
    }
    return out;
  }
  /** The (host, account) index's version and this ledger's generation — a memo of hostAccountsIn holds while both stand. */
  hostAccountsVersion() { try { this._loadEvents(); } catch { } return `${this.ledgerGen || 0}:${(this._evCache && this._evCache.hostAcctVer) || 0}`; }
  /** Per-source (per-machine) newest-event-timestamp map: {local: ts, <hostId>: ts}.
   *  The offline-bias defense reads this to tell "idle" from "dark": a source
   *  with RECENT events whose link is down is actively-consuming-but-invisible
   *  — the dangerous underestimate direction. */
  sourceWatermarks() {
    try { this._loadEvents(); } catch {}
    const out = {};
    for (const [k, v] of (this._evCache?.srcWm || new Map())) out[k] = v;
    return out;
  }

  // Which ledger event carries this requestId — the per-message meta popup's
  // "which account handled this?" (2.266.1, user request). Backwards search:
  // the asked-about message is almost always recent.
  async eventForRid(rid, until = this._askUntil()) {
    if (!rid) return null;
    try { this.scan(); } catch { } // throttled incremental — freshens just-streamed messages
    await this._walkUntil(until); // the walk yields (perf ⑥): answer from the SETTLED ledger — past the bound from the last one (the popup's «not in the ledger yet»)
    await this._readerWait(); // lane ledger-dedup-law: a big warm in flight is waited for, never taken over (B-9a2a: and this hub's own rows on their way in)
    const evs = this._loadEvents();
    for (let i = evs.length - 1; i >= 0; i--) if (evs[i].rid === rid) return evs[i];
    const old = await this._coldFind(rid, (ev) => ev.rid === rid); // B-9428: a row older than the window
    if (old) return old;
    // REMOTE sessions (real report: every reply on a remote conversation
    // showed "not in the ledger yet"): the host harvest namespaces its rids
    // `h:<hostId>:<rid>`, so an exact match on the plain request id can never
    // find them. Suffix-match the namespaced form before giving up.
    const suf = ':' + rid;
    for (let i = evs.length - 1; i >= 0; i--) {
      const r = evs[i].rid;
      if (typeof r === 'string' && r.startsWith('h:') && r.endsWith(suf)) return evs[i];
    }
    return this._coldFind(rid, (ev) => typeof ev.rid === 'string' && ev.rid.startsWith('h:') && ev.rid.endsWith(suf));
  }

  /** Join by message.id — the id BOTH transports carry (the 2.267.3 rule).
   *  Live stdout records have NO requestId, so the popup's per-message
   *  billing lookup joins here: ev.mid (baked since 2.267.3), or ev.rid
   *  when the walker fell back to msg.id (records without requestId), or a
   *  host-namespaced rid ending in the mid. */
  async eventForMid(mid, until = this._askUntil()) {
    if (!mid) return null;
    try { this.scan(); } catch { }
    await this._walkUntil(until);
    await this._readerWait();
    const evs = this._loadEvents();
    const suf = ':' + mid;
    for (let i = evs.length - 1; i >= 0; i--) {
      const ev = evs[i];
      if (ev.mid === mid || ev.rid === mid) return ev;
      if (typeof ev.rid === 'string' && ev.rid.startsWith('h:') && ev.rid.endsWith(suf)) return ev;
    }
    return this._coldFind(mid, (ev) => ev.mid === mid || ev.rid === mid || (typeof ev.rid === 'string' && ev.rid.startsWith('h:') && ev.rid.endsWith(suf)));
  }

  /** One message's row by either of its ids: `rid`, else `mid` — ONE press, so ONE bound on the walk for the two look-ups (主开发 r16052 (a)) */
  async eventForMessage({ rid = null, mid = null } = {}) {
    const until = this._askUntil();
    return (await this.eventForRid(rid, until)) || this.eventForMid(mid, until);
  }

  /** Time-sorted view of the cache (rebuilt lazily when the event count
   *  changes — shards append in scan order, remote harvests interleave). */
  _sortedEvents() {
    const evs = this._loadEvents();
    const c = this._evCache;
    if (!c.sorted || c.sortedLen !== evs.length) this._sortHot(c);
    return c.sorted;
  }
  /** Number of cached events with ts <= t (binary search) — the memo VERSION
   *  for an interval ending at t: unchanged ⇒ no event can have entered it. */
  _evCountUpTo(t) {
    const arr = this._sortedEvents();
    let lo = 0, hi = arr.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if ((arr[mid].ts || 0) <= t) lo = mid + 1; else hi = mid; }
    return lo + this._evCache.cold.countUpTo(t);
  }
  // Yield UNIQUE events in [from,to] (epoch ms) from the in-memory cache.
  // O(log n + k) since 2.369.36 (inc-mtox23xw): the estimator walks this once
  // per anchor pair; a full-ledger scan per pair blocked the loop for 10-59s
  // (captured by Debugger.pause inside _events ← costBetweenMulti ← learnRates).
  /** Every row in [from, to] with ALL its fields, ts-ordered — the cold ones read at their (shard, offset)
   *  (SYNC: a migration, a test; the server reads through aggregateAsync). */
  rows(from, to) { return this._allRows(from, to); }
  // B-9428: a range that starts before the hot cutoff first yields the COLD rows as light rows carrying only
  // the priced columns (ts, i/o/cw5/cw1/cr, acct/be/host/atype/model) — every caller of _events reads only
  // those (test-cache-bounds' census); a reader needing other fields reads the rows (_allRows / the worker).
  * _events(from, to) {
    const arr = this._sortedEvents();
    const c = this._evCache;
    if (!c.cold.n || (from && from >= c.cutoff)) { yield* this._hotEvents(from, to, arr); return; }
    yield* this._merged(c.cold.rows(from, to), from, to, arr);
  }
  /** The cold sequence + the hot rows by ts, merged (a hot row on an equal ts first). A hot row below the cutoff is a row the
   *  columns cannot hold (coldable() false: a scanner never writes one) or one that arrived while a trim ran (usage-cpu U1 —
   *  the next trim moves it); both interleave here. */
  * _merged(cold, from, to, arr) {
    const it = this._hotEvents(from, to, arr);
    let h = it.next();
    for (const ev of cold) {
      while (!h.done && (h.value.ts || 0) <= ev.ts) { yield h.value; h = it.next(); }
      yield ev;
    }
    while (!h.done) { yield h.value; h = it.next(); }
  }
  * _hotEvents(from, to, arr = this._sortedEvents()) {
    let lo = 0;
    if (from) { let hi = arr.length; while (lo < hi) { const mid = (lo + hi) >> 1; if ((arr[mid].ts || 0) < from) lo = mid + 1; else hi = mid; } }
    for (let i = lo; i < arr.length; i++) {
      const ev = arr[i];
      if (to && ev.ts > to) break;
      yield ev;
    }
  }

  /** EVERY ROW IN [from, to] WITH ALL ITS FIELDS, IN THE ORDER OF TIME, OFF THE LOOP (the turn log's sums, src/server/turn-log.js): a UTC day at a time, its cold rows read
   *  at their places (_slotsColdRows, the cells' own reader), its hot ones out of memory, both as of one instant (a slide of the window between two days moves no
   *  row of a day already taken, nor one of the next twice). `begin()` is called before the first row, and again where a rewritten shard makes it start anew */
  async eachRow(from, to, { begin = () => { }, row }) {
    const big = this._readerWait(); if (big) await big;
    for (let tries = 0; ; tries++) {
      try {
        begin(); let n = 0;
        for (let a = from; a <= to;) {
          const b = Math.min(to, (Math.floor(a / 86400e3) + 1) * 86400e3 - 1);
          this._loadEvents();
          if (this._evCache.stale) { await this._requestRebuild(this._evCache.stale); this._loadEvents(); }
          const c = this._evCache, hot = [...this._hotEvents(a, b)], batch = c.cold.n && a < c.cutoff ? this._slotBatch([[a, b]], 0) : null;
          const cold = batch ? (await this._slotsColdRows(batch))[0] : [];
          let h = 0;
          for (let k = 0; k < cold.length || h < hot.length;) {
            row(h < hot.length && (k >= cold.length || (hot[h].ts || 0) <= (cold[k].ts || 0)) ? hot[h++] : cold[k++]);
            if (++n % 5000 === 0) await new Promise((r) => setImmediate(r));
          }
          a = b + 1;
        }
        return;
      } catch (e) { if (!(e && e.code === 'STALE') || tries >= 1) throw e; await this._requestRebuild('a read of its rows met a stale place (' + e.message + ')'); }
    }
  }
  /** up to when this hub's own requests are in the ledger: the start of the last walk that ended well (null: none has ended yet) */
  bookedUpTo() { return this._walkGoodNo ? Math.round(Date.now() - this._walkAge()) : null; }

  _emptyBucket() { return { requests: 0, sessions: new Set(), input: 0, cacheWrite5m: 0, cacheWrite1h: 0, cacheRead: 0, output: 0, cost: 0, unpricedRequests: 0, unpricedTokens: 0 }; }
  // `priced` = the row's _priced (its cost, or null when its price is unknown) — _aggRow prices a row ONCE for every bucket it adds to
  _add(b, ev, priced = this._priced(ev)) {
    b.requests++; b.sessions.add(ev.sid);
    b.input += Number(ev.i) || 0; b.cacheWrite5m += Number(ev.cw5) || 0; b.cacheWrite1h += Number(ev.cw1) || 0; b.cacheRead += Number(ev.cr) || 0; b.output += Number(ev.o) || 0;   // a count is a NUMBER, an absent one 0 (B-360d law 2 — an absent count made the bucket NaN, a string one concatenated)
    if (priced === null) { b.unpricedRequests++; b.unpricedTokens += (Number(ev.i) || 0) + (Number(ev.cw5) || 0) + (Number(ev.cw1) || 0) + (Number(ev.cr) || 0) + (Number(ev.o) || 0); }   // B-d578 P1-b: counted apart, never as $0
    else b.cost += priced;
  }
  _finalize(b) {
    const totalIn = b.input + b.cacheWrite5m + b.cacheWrite1h + b.cacheRead;
    return {
      requests: b.requests, sessions: b.sessions.size,
      input: b.input, cacheWrite5m: b.cacheWrite5m, cacheWrite1h: b.cacheWrite1h,
      cacheWrite: b.cacheWrite5m + b.cacheWrite1h, cacheRead: b.cacheRead, output: b.output,
      totalInput: totalIn, totalTokens: totalIn + b.output,
      cacheHitRatio: totalIn ? b.cacheRead / totalIn : 0,
      cost: b.cost,
      // B-d578 P1-b: the part whose price is unknown (a provider's model with no row) — `cost` is the priced part only;
      // present only when there is one (the answer of a hub with no provider is unchanged), the index's twin likewise
      ...(b.unpricedRequests ? { unpricedRequests: b.unpricedRequests, unpricedTokens: b.unpricedTokens } : {}),
    };
  }

  // The one flexible query the UI uses. groupBy is an array of dimension keys;
  // returns { totals, series(byDay), groups: { <dim>: [{key,...}] }, accounts }.
  // B-9428: the full rows of a range older than the hot cutoff are read at their (shard, offset) —
  // synchronously here (a migration, a test), folded in a worker through aggregateAsync (the route). One
  // accumulator, so the two answer the same buckets in the same order.
  aggregate(opts = {}) {
    for (let tries = 0; ; tries++) {
      try {
        const st = this._aggBegin(opts);
        for (const ev of this._allRows(opts.from, opts.to)) this._aggRow(st, ev);
        return this._aggEnd(st);
      } catch (e) { if (!(e && e.code === 'STALE') || tries >= 2) throw e; this._rebuildOnLoop(); } // a rewritten shard: rebuild, read again
    }
  }
  /** The route's aggregate (r2/r3). A hot-only range folds the in-memory hot rows on the loop in yielding
   *  slices (no worker, no disk — verify #6). A range reaching the cold rows is SINGLE-FLIGHT per query and
   *  folds ONE at a time in usage-cold-worker.js: every row read at its place and verified, the answer AS-OF
   *  the walk's start (what the sync call answered at its instant). Never a fold of the ledger on the loop
   *  (verify #0/#9): a stale place ⇒ rebuild + re-run IN THE WORKER (≤ 3), then an error; a worker death /
   *  out-of-memory / the deadline ⇒ an error every waiter gets (verify #1/#2). The queue holds ≤ 4 distinct
   *  folds (a 5th is refused) and a request that went away leaves it (verify #14). */
  aggregateAsync(opts = {}, { signal = null, note = null, wait = {} } = {}) {   // `note`: what it had to go without is written on it (_noteOwed)
    const big = this._readerWait(wait); // lane ledger-dedup-law: never a half ledger, never a takeover past the bound — wait for the warm (B-9a2a: and for this hub's own rows on their way in)
    if (big) return big.then(() => this.aggregateAsync(opts, { signal, note, wait }));
    this._loadEvents();
    if (note) this._noteOwed(note);
    const c = this._evCache;
    // B-360d unit 1 (law 4): THE CELLS ANSWER — every range, filter and pivot, folded in slices, reading only an edge's or a
    // straddling slot's rows. The row fold below is the road only while there are no cells (the boot's placeholder, a stood-down
    // cells add) or a rewritten shard is being rebuilt.
    if (c && c.cells && !c.booting && !c.pending && !c.stale && !opts.rows) return this._cellsAsk(opts, signal, c);
    const hotOnly = !c.cold.n || (opts.from && opts.from >= c.cutoff);
    // B-cdad (主开发 r8851): THE EARLY ANSWER — the Usage window's FIRST ask only (`early`; every other caller is answered as before).
    // On the row road a range reaching past the hot window answers the hot window's days NOW (memory, on the loop in slices) and says
    // the older days are still being read (early.olderBefore = the cutoff); the whole fold is the window's next ask.
    if (opts.early && !hotOnly) { const cut = c.cutoff; return this._hotFold({ ...opts, from: cut }).then((a) => Object.assign(a, { early: { olderBefore: cut } })); }
    const key = JSON.stringify([opts.zone || null, opts.from || null, opts.to || null, opts.backend || null, opts.accounts ? [...opts.accounts].sort() : null, opts.hostFilter || null, opts.pivots || null, opts.teams || null, opts.folder || null]);
    if (!this._aggFlights) { this._aggFlights = new Map(); this._queued = 0; }
    const hit = this._aggFlights.get(key);
    if (hit) { hit.job.waiters++; this._onAbort(signal, hit.job); return hit.p; }
    const job = { waiters: 1, started: false, cancelled: false };
    let p;
    if (hotOnly) { job.started = true; p = this._hotFold(opts); }
    else {
      if (this._queued >= (this.coldQueueMax || CB.COLD_QUEUE_MAX)) return Promise.reject(Object.assign(new Error(`${this._queued} usage summaries are already waiting — retry in a moment`), { code: 'BUSY' }));
      this._queued++;
      p = (this._walkChain || Promise.resolve()).then(() => {
        this._queued--; job.started = true;
        if (job.cancelled) throw Object.assign(new Error('the request went away before its turn'), { code: 'ABORTED' });
        return this._aggregateWalk(opts, 0);
      });
      this._walkChain = p.then(() => { }, () => { }); // the queue's tail — never the answer (p.catch would hold it)
    }
    this._aggFlights.set(key, { p, job });
    this._onAbort(signal, job);
    const drop = () => { if (this._aggFlights.get(key)?.p === p) this._aggFlights.delete(key); };
    p.then(drop, drop);
    return p;
  }
  _onAbort(signal, job) {
    if (!signal) return;
    const go = () => { job.waiters--; if (job.waiters <= 0 && !job.started) job.cancelled = true; };
    if (signal.aborted) go(); else signal.addEventListener('abort', go, { once: true });
  }
  /** A hot-only range: the in-memory hot rows (a snapshot, as-of now) in slices that yield the loop. */
  async _hotFold(opts) {
    const st = this._aggBegin(opts);
    let k = 0;
    for (const ev of this._hotEvents(opts.from, opts.to, this._sortedEvents().slice())) {
      this._aggRow(st, ev);
      if (++k % 5000 === 0) await new Promise((r) => setImmediate(r));
    }
    return this._aggEnd(st);
  }
  async _aggregateWalk(opts, tries) {
    this._loadEvents();
    if (this._evCache.stale) { await this._requestRebuild(this._evCache.stale); this._loadEvents(); } // B-748f: a stale cache's places only STALE — fold the rebuilt one
    const c = this._evCache;
    if (!c.cold.n || (opts.from && opts.from >= c.cutoff)) return this._hotFold(opts);
    let res;
    c.walking++; // no slide while this walk's plan is out (its places stay its own)
    try {
      const h0 = c.events.length, tss = new Float64Array(h0), locs = new Float64Array(h0), rh = new Float64Array(h0), objs = {};
      for (let i = 0; i < h0; i++) { tss[i] = c.events[i].ts || 0; locs[i] = c.locs[i]; rh[i] = c.hrh[i]; if (Number.isNaN(locs[i])) objs[i] = c.events[i]; }
      const walk = this._coldWalk(opts.from, opts.to);
      var asOf = Date.now(); // the answer's instant: the plan (r4, verify #6 — the window says "as of" when it lags)
      const hook = this.walkHook; // test seam: an append / a slide / a rewrite lands mid-walk (every try)
      if (hook) await hook(tries);
      res = await this._foldInWorker({ pricing: this._pricing, query: { ...opts }, walk, hot: { tss, locs, rh, objs } });
    } catch (e) {
      if (e && e.code === 'STALE') { // a shard was rewritten under the plan: the worker rebuilds (B-748f), the re-run folds the rebuilt cache
        this._rebuildInWorker('a walk read a stale place (' + e.message + ')', c);
        if (tries < 1) return this._aggregateWalk(opts, tries + 1); // r4 (verify #4): ONE rebuild per request, never a second loop reload
        throw Object.assign(new Error('the usage ledger was rewritten during the read twice (' + e.message + ') — retry'), { code: 'STALE' });
      }
      throw e;
    } finally { if (c.walking > 0) c.walking--; if (!c.walking && c.trimOwed && this._evCache === c) { c.trimOwed = false; try { this._trimOwed(c); } catch (e) { console.warn(`[usage] the ledger's window slide after a walk failed: ${(e && e.message) || e}`); } } } // usage-cpu U1: a trim dropped for this walk runs now (never the walk's answer's error)
    const answer = res.answer;
    this._fixLabels(answer);
    answer.asOf = asOf;
    if (res.missing > 0) { // verify #13: a vanished shard — this answer says so, the cache rebuilds from the directory
      answer.partial = { missingRows: res.missing, shards: res.missingShards, why: 'a usage ledger shard vanished during the read' };
      console.warn(`[usage] ${res.missing} ledger rows were missing (${res.missingShards.join(', ')}) — answered without them; the cache rebuilds`);
      this._rebuildInWorker(`a shard vanished during a walk (${res.missingShards.join(', ')})`, c);
    }
    return answer;
  }
  /** `zone` (row B-6631 unit 4): whose midnight cuts the days, and whose clock says the hour and the weekday — the instance's own, handed by the route; none: UTC (a migration, a test) */
  /** `teams` (src/usage-teams.js): where it is given, what a conversation did in a team is the team's row of `session` (`team:<id>`), with its members on that row; none: a row a conversation, as every other reader of the ledger has it */
  /** `folder` { key, by }: WHO USED MOST IN ONE FOLDER, and nothing else (_folderEnd) */
  _aggBegin({ from = null, to = null, backend = null, accounts = null, hostFilter = null, pivots = null, zone = null, teams = null, folder = null } = {}) {
    if (folder) return { backend, accounts, hostFilter, folder, most: new Map(), totals: this._emptyBucket(), firstTs: null, lastTs: null, teams: teams && teams.length ? TEAMS.compile(teams) : null };
    // `origin` (2026-09-10) = which KIND of transcript the request came from:
    // 'main' (the conversation itself), 'subagent', 'workflow', or 'unknown'
    // for a row nobody can name any more (the backfill migration's honest
    // answer for a transcript that is gone, and a remote scanner too old to
    // stamp it). It is a FIRST-CLASS dimension, so `session:origin` is an
    // ordinary pivot and the Usage window's session table is a pivot read.
    // `backend` (row B-6631) = the program that made the request: `backend:account` tells what each of two programs used of ONE key.
    const dims = { day: {}, model: {}, backend: {}, account: {}, billing: {}, project: {}, mode: {}, host: {}, hour: {}, weekday: {}, session: {}, pool: {}, origin: {} };
    const dimMeta = {}; // dim → key → {name,type,...} extra labels
    // pivots = [[dimA, dimB], …] — 2-D crosses for the dashboard's split-series
    // panels (e.g. day×account = per-account daily token stacks). Cells carry
    // the same finalized bucket shape as group rows, so the client's metric
    // extraction works unchanged.
    const pivotPairs = (pivots || []).filter((p) => Array.isArray(p) && p.length === 2 && p[0] !== p[1] && p[0] in dims && p[1] in dims);
    const pivotAcc = pivotPairs.map(() => ({}));
    const totals = this._emptyBucket();
    return { backend, accounts, hostFilter, dims, dimMeta, pivotPairs, pivotAcc, totals, firstTs: null, lastTs: null, days: daysOf(zone), teams: teams && teams.length ? TEAMS.compile(teams) : null, kin: new Map() };
  }
  _aggRow(st, ev) {
    const { backend, accounts, hostFilter, dims, dimMeta, pivotPairs, pivotAcc, totals } = st;
    {
      if (backend && ev.be !== backend) return;
      // The two CLIs' machine logins are DIFFERENT identities — separate buckets
      // ('__global__' = claude, '__global_codex__' = codex), else the account
      // dimension/filter conflates them.
      const acctKey = ledgerKeyOf(ev);
      // accounts = Set of bucket keys (account ids / globals); the UI can pass
      // several at once (e.g. a named sub + its global when the machine login
      // IS that account) — the whole dashboard then shows one account.
      if (accounts && !accounts.has(acctKey)) return;
      // Device dimension (2.128.0): 'local' = this machine, else a host id —
      // a TOP-LEVEL filter over the whole view (hosts are devices, not accounts)
      if (hostFilter && (ev.host || 'local') !== hostFilter) return;
      if (st.folder && projectKeyOf(ev) !== st.folder.key) return;
      const priced = this._priced(ev);   // ONCE per row: every bucket below adds the same price (or the same unknown part)
      if (st.folder) { this._folderAdd(st, ev, ev.ts, (b) => this._add(b, ev, priced)); return; }
      const thirdParty = isThirdPartyAccount(ev.acct);   // B-d578 P1-b: a provider's record — its own billing row, whatever the row stored
      this._add(totals, ev, priced);
      if (st.firstTs == null || ev.ts < st.firstTs) st.firstTs = ev.ts;
      if (st.lastTs == null || ev.ts > st.lastTs) st.lastTs = ev.ts;
      const d = st.days.at(ev.ts), own = st.teams ? st.teams.at(ev.sid, ev.ts) : null, kin = own ? this._kinOf(st, own) : null;   // (`own`: it was done in a team, by that member of it)
      const keyOf = {
        day: d.day,
        model: ev.model || 'unknown',
        backend: ev.be || 'claude',
        account: acctKey,
        // billing = the coarse category, so subscription $ and API $ never merge
        billing: billingKeyOf(ev),
        project: projectKeyOf(ev),
        mode: ev.mode || 'unknown',
        host: ev.host || 'local',
        hour: d.hour,
        weekday: d.weekday,
        session: own ? own.row : ev.sid,
        pool: ev.pool || null, // only events billed THROUGH a pool have this
        origin: ev.origin || 'unknown', // absent = a row written before 2026-09-10 that the backfill could not name
      };
      for (const dim of Object.keys(dims)) {
        const k = keyOf[dim];
        // pool is sparse — a null key would collect every non-pooled event into
        // one bucket = the whole account, defeating the point. Skip those.
        if (dim === 'pool' && !k) continue;
        (dims[dim][k] = dims[dim][k] || this._emptyBucket());
        this._add(dims[dim][k], ev, priced);
      }
      if (kin) this._add(kin.b, ev, priced);
      for (let i = 0; i < pivotPairs.length; i++) {
        const ka = keyOf[pivotPairs[i][0]], kb = keyOf[pivotPairs[i][1]];
        // Same sparse-pool guard as the 1-D dim loop: a null pool key on EITHER
        // axis would collect every non-pooled event into a phantom "null"
        // series aggregating all non-pool spend (dashboard split-series/pivot
        // panels put pool on an axis) — review-caught, do not drop.
        if ((pivotPairs[i][0] === 'pool' && !ka) || (pivotPairs[i][1] === 'pool' && !kb)) continue;
        const row = (pivotAcc[i][ka] = pivotAcc[i][ka] || {});
        this._add(row[kb] = row[kb] || this._emptyBucket(), ev, priced);
        if (kin && pivotPairs[i][0] === 'session') { const c = kin.cells[i] || (kin.cells[i] = {}); this._add(c[kb] = c[kb] || this._emptyBucket(), ev, priced); }
      }
      // Freeze human labels for the account dimension (name + billing type +
      // backend, so the UI can badge accounts/models with the vendor logo).
      if (!dimMeta.account) dimMeta.account = {};
      if (!dimMeta.account[acctKey]) {
        const live = ev.acct ? this._resolveAccount(ev.acct) : null;
        dimMeta.account[acctKey] = {
          name: ev.acct ? ownThere(ev, maskDefaultKeyName(live?.name || ev.aname || ev.acct)) : loginNameOf(ev),   // B-ba7d: an event stored under the old default name «API key …<tail>» never answers it
          type: thirdParty ? 'provider' : ev.atype || (ev.acct ? 'unknown' : 'global'),
          be: ev.be || 'claude',
          tail: null,   // B-ba7d: no key tail in a usage row (the page lays the person's read on)
          deleted: ev.acct ? !live : false,
        };
      }
      // Device labels (2.128.0): the host dim's rows carry the host's display
      // name so the window's Device chips need no extra lookup
      if (!dimMeta.host) dimMeta.host = { local: { name: 'local' } };
      const hostKey = ev.host || 'local';
      // (a row that an ACCOUNT paid for is called by the account, `aname`: only what that machine's own sign-in paid for says the machine's name)
      if (!dimMeta.host[hostKey] || (ev.atype === 'host' && dimMeta.host[hostKey].name === hostKey)) dimMeta.host[hostKey] = { name: (ev.atype === 'host' && ev.aname) || hostKey };
      if (elsewhere(ev) && ev.cwd) { if (!dimMeta.project) dimMeta.project = {}; dimMeta.project[keyOf.project] = dimMeta.project[keyOf.project] || { host: ev.host, path: ev.cwd }; }
      if (!dimMeta.model) dimMeta.model = {};
      if (!dimMeta.model[keyOf.model]) dimMeta.model[keyOf.model] = { be: ev.be || 'claude' };
      // B-d578 P1-b follow (r1131 item 2): WHICH provider accounts ran this model at an unknown price — the «Add a price»
      // row is that account's own; present only when there is such a part (an answer with none is unchanged)
      if (priced === null) { const mm = dimMeta.model[keyOf.model]; const by = mm.unpricedBy || (mm.unpricedBy = []); if (!by.includes(ev.acct)) by.push(ev.acct); }
      // Pool labels: the pseudo-account's display name (resolves even after the
      // pool re-points, since the pool id is stable).
      if (ev.pool) {
        if (!dimMeta.pool) dimMeta.pool = {};
        if (!dimMeta.pool[ev.pool]) {
          const pinfo = this._resolveAccount(ev.pool);
          dimMeta.pool[ev.pool] = { name: pinfo?.name || ev.pool, be: ev.be || 'claude', deleted: !pinfo };
        }
      }
      // Session names from session-meta (VibeSpace-created sessions carry one;
      // foreign sessions fall back to the id in the UI).
      if (!dimMeta.session) dimMeta.session = {};
      if (kin) this._kinSaid(kin, ev, ev.ts);
      else if (!dimMeta.session[ev.sid]) {
        const sm = this._lastMetaMap ? this._lastMetaMap[ev.sid] : null;
        // `project` = the conversation's own cwd, so the session table can say
        // WHERE a session worked without a second lookup. Agent events already
        // carry the PARENT project's cwd, so any of a session's events answers
        // it — but a null one must not win, hence the fill-in below.
        dimMeta.session[ev.sid] = { name: sm?.name || null, be: ev.be || 'claude', project: ev.cwd || null };
      } else if (!dimMeta.session[ev.sid].project && ev.cwd) dimMeta.session[ev.sid].project = ev.cwd;
    }
  }
  /** ONE FOLDER'S CONVERSATIONS: what each did in it, and how much of that its helpers did. A team's members stand by themselves, and one that was also by itself before it came in is one, with both added. `x`: a row or a cell, `at` its first instant */
  _folderAdd(st, x, at, add) {
    add(st.totals);
    const own = st.teams ? st.teams.at(x.sid, at) : null, key = own ? own.key : x.sid;
    let m = st.most.get(key); if (!m) st.most.set(key, m = { key, b: this._emptyBucket(), helped: null, row: null, at: Infinity, be: null, project: null, sids: new Set() });
    add(m.b); if (x.origin === 'subagent' || x.origin === 'workflow') add(m.helped = m.helped || this._emptyBucket());
    if (own) m.row = own.row; this._kinSaid(m, x, at);
  }
  /** …and the three that used most there, by one measure → { top: [{ key, be, name, share, helpers }] }, the most first. PICKED HERE: the crosses that say it are a row a conversation, megabytes for «All time», and a page needs three names.
   *  `share`: its part of all that was done in the folder; `helpers`: the part of that which its helpers did — null where it has none, or (by cost) where a part of it has no price */
  _folderEnd({ folder, most, totals, teams }) {
    const by = folder.by, val = (b) => this._finalize(b)[by] || 0, whole = val(totals), first = [], before = (a, b) => a.used > b.used || (a.used === b.used && a.m.key < b.m.key);
    for (const m of most.values()) { const x = { m, used: val(m.b) }; let i = first.length; while (i && before(x, first[i - 1])) i--; if (i < 3) { first.splice(i, 0, x); if (first.length > 3) first.pop(); } }
    return { top: first.map(({ m, used }) => {
      const unknown = by === 'cost' && m.b.unpricedRequests > 0, helped = m.helped ? val(m.helped) : 0, said = m.row ? this._memberSaid(teams.of(m.row), m) : { be: m.be || 'claude', name: ((this._lastMetaMap || {})[m.key] || {}).name || null };
      return { key: m.key, be: said.be, name: said.name, share: unknown || !(whole > 0) ? null : used / whole, helpers: unknown || !(used > 0) || !(helped > 0) ? null : helped / used };
    }) };
  }
  _aggEnd(st) {
    if (st.folder) return this._folderEnd(st);
    const { dims, dimMeta, pivotPairs, pivotAcc, totals, firstTs, lastTs, teams, kin } = st;
    const groupOut = {};
    // Sequential dims keep AXIS order (day = lexicographic/chronological,
    // hour/weekday = numeric) — cost-sorting them scrambled the hour axis in
    // the dashboard (real report: bars ordered 18,21,2,16,… instead of 0→23).
    // Categorical dims stay cost-sorted (the client top-Ns them).
    const SEQ_SORT = {
      day: (a, b) => (a.key < b.key ? -1 : 1),
      hour: (a, b) => Number(a.key) - Number(b.key),
      weekday: (a, b) => Number(a.key) - Number(b.key),
    };
    const dearest = (a, b) => (Math.abs(b.cost - a.cost) <= 1e-9 * Math.max(1, Math.abs(a.cost), Math.abs(b.cost)) ? 0 : b.cost - a.cost) || b.totalTokens - a.totalTokens || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);   // costs equal to 1e-9 tie (B-360d unit 1: the cells and the rows sum in another order), then tokens, then the key — one order for both folds
    for (const dim of Object.keys(dims)) {
      groupOut[dim] = Object.entries(dims[dim])
        .map(([key, b]) => ({ key, ...(dimMeta[dim]?.[key] || {}), ...this._finalize(b) }))
        .sort(SEQ_SORT[dim] || dearest);
    }
    if (kin.size) for (const r of groupOut.session) { const its = kin.get(r.key); if (its) { Object.assign(r, this._teamSaid(teams.of(r.key))); r.members = [...its.values()].map((m) => ({ ...this._memberSaid(teams.of(r.key), m), ...this._finalize(m.b) })).sort(dearest); } }
    const series = groupOut.day.slice().sort((a, b) => a.key < b.key ? -1 : 1);
    const pivotOut = this._pivotsOut({ pivotPairs, pivotAcc, kin });
    return {
      totals: this._finalize(totals),
      range: { from: firstTs, to: lastTs },
      pricing: this._pricing,
      series,
      groups: groupOut,
      ...(pivotPairs.length ? { pivots: pivotOut } : {}),
    };
  }
  _pivotsOut({ pivotPairs, pivotAcc, kin = new Map() }) {
    const pivotOut = {}, cellsOut = (cells) => Object.fromEntries(Object.entries(cells).sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0)).map(([k2, b]) => [k2, this._finalize(b)]));   // keys in ONE order (B-360d unit 1: the cells and the rows meet a cell's keys in another order)
    pivotPairs.forEach((pair, i) => {
      pivotOut[pair.join(':')] = Object.entries(pivotAcc[i])
        .map(([key, cells]) => ({
          key,
          cells: cellsOut(cells),
          ...(pair[0] === 'session' && kin.has(key) ? { members: [...kin.get(key).values()].map((m) => ({ key: m.key, cells: cellsOut(m.cells[i] || {}) })).sort((a, b) => (a.key < b.key ? -1 : 1)) } : {}),   // (a team's row has each of its members' beside it)
        }))
        .sort((a, b) => (a.key < b.key ? -1 : 1)); // lexicographic; client re-orders seq dims
    });
    return pivotOut;
  }
  /** what one member did in its team: a bucket of its own beside the team's row, and one for each cell of a cross that has the conversations down its side */
  _kinOf(st, own) {
    let its = st.kin.get(own.row); if (!its) st.kin.set(own.row, its = new Map());
    let m = its.get(own.key); if (!m) its.set(own.key, m = { key: own.key, b: this._emptyBucket(), cells: [], at: Infinity, be: null, project: null, sids: new Set() });
    return m;
  }
  /** …and what is said of it: its program and its folder by the earliest thing it did */
  _kinSaid(m, x, at) { m.sids.add(x.sid); if (at < m.at) { m.at = at; m.be = x.be || 'claude'; m.project = x.cwd || m.project; } else if (!m.project && x.cwd) m.project = x.cwd; }
  _teamSaid(team) { return { name: team.title || null, project: null, team: { id: team.id, ...(team.archived ? { archived: true } : {}), ...(team.deleted ? { deleted: true } : {}) } }; }
  _memberSaid(team, m) {
    const row = (team.members || []).find((x) => x.key === m.key) || {}, meta = this._lastMetaMap || {}, said = [m.key, ...m.sids].map((id) => meta[id] && meta[id].name).find(Boolean);
    return { key: m.key, name: row.name || said || null, be: m.be || 'claude', project: m.project, ...(team.lead === m.key ? { lead: true } : {}), ...(row.by ? { by: row.by } : {}), ...(row.left ? { left: row.left } : {}) };
  }

  // ── THE CELLS' FOLD (row B-360d unit 1; the design read w0r2kz4cb, laws 2–4): aggregate()'s answer from the cells — every
  // range, filter and pivot, the same buckets, labels and range. Two kinds of slot are folded from their ROWS instead (as
  // aggregate() reads them): a range EDGE off a 15-minute boundary, and a slot holding a cell whose rows straddle a price
  // boundary (a dated cut between its first and last instant, a long-prompt threshold between its smallest and largest whole
  // prompt) — never priced on the wrong side. → the answer, or null when this cache keeps no cells (the caller folds rows).
  /** THE CELLS ROAD KEEPS THE RELEASE's BOUNDS (round wk8hot1jc (3)): identical asks in flight are ONE fold (the row road's flight
   *  key; every asker gets the same answer, as there), and a fold whose every asker went away (the route hands each its request's
   *  signal) stops at its next slice — ABORTED. A place gone stale hands each asker to the ROW road once: its walk rebuilds the
   *  cache and re-runs (never the cells road again on the same stale place). */
  _cellsAsk(opts, signal, c, { retried = false } = {}) {
    const key = JSON.stringify(['cells', opts.early ? 'early' : null, opts.zone || null, opts.from || null, opts.to || null, opts.backend || null, opts.accounts ? [...opts.accounts].sort() : null, opts.hostFilter || null, opts.pivots || null, opts.teams || null, opts.folder || null]);
    if (!this._cellFlights) this._cellFlights = new Map();
    let f = this._cellFlights.get(key);
    if (f && f.c === c && f.pricing === this._pricing) { f.job.waiters++; this._onAbort(signal, f.job); }   // the same cache AND the same price table (an ask after a price change never takes the old table's fold)
    else {
      f = { c, pricing: this._pricing, job: { waiters: 1, started: true, cancelled: false }, p: null };
      this._onAbort(signal, f.job);   // the asker who starts it counts too (an already-gone one leaves 0: the fold stops at once)
      f.p = this.aggregateCells(opts, { job: f.job, ...(opts.folder ? { sliceMs: 12 } : {}) });   // (a look at a folder is asked while a hand is on the page: short slices, as the spans')
      this._cellFlights.set(key, f);
      const fl = f, drop = () => { if (this._cellFlights.get(key) === fl) this._cellFlights.delete(key); };
      f.p.then(drop, drop);
    }
    // A STALE FOLD (the cache swapped mid-fold, or a place gone stale): a GONE asker starts nothing; each LIVE asker retries ONCE
    // on the NEW cells with its own signal, and goes to the row road (which rebuilds and re-runs) only when there are none or the
    // retry meets STALE again (round whit8sjai: a gone first asker's row ask must never cancel a live asker's)
    return f.p.catch((e) => {
      if (!(e && e.code === 'STALE')) throw e;   // any other error reaches every asker as it is
      if (signal && signal.aborted) throw Object.assign(new Error('the request went away'), { code: 'ABORTED' });
      if (!retried) {
        this._loadEvents();
        const c2 = this._evCache;
        if (c2 && c2 !== c && c2.cells && !c2.booting && !c2.pending && !c2.stale) return this._cellsAsk(opts, signal, c2, { retried: true });
      }
      return this.aggregateAsync({ ...opts, rows: true }, { signal });
    });
  }
  /** the cells of one folder, by the store's own numbers: each pair of a machine and a path is compared once, and no cell of another folder is taken apart */
  async _folderCells(U, key, breathe) {
    const NKEY = CELL_KEYS.length, CWD = CELL_KEYS.indexOf('cwd'), HOST = CELL_KEYS.indexOf('host'), is = new Map(), out = [];
    for (let i = 0; i < U.n; i++) {
      const c = U.k[i * NKEY + CWD], h = U.k[i * NKEY + HOST], pair = h * 4294967296 + c; let y = is.get(pair);
      if (y === undefined) is.set(pair, y = projectKeyOf({ cwd: U.name(c), host: U.name(h) }) === key);
      if (y) out.push(i);
      if ((i & 65535) === 65535) await breathe();
    }
    return out;
  }
  async aggregateCells(opts = {}, { sliceMs = 40, job = null } = {}) {
    this._cellFolds = (this._cellFolds || 0) + 1;   // a diagnostic count of the folds run (the row road's twin is _coldWalks)
    const c = this._evCache;
    if (!c || !c.cells) return null;
    const U = c.cells, Q = CELL_SLOT_MS, NKEY = CELL_KEYS.length;
    const from = opts.from || null, to = opts.to || null;
    const rowSlots = new Set();
    if (from && from % Q) rowSlots.add(Math.floor(from / Q));
    if (to && (to + 1) % Q) rowSlots.add(Math.floor(to / Q));
    const loSlot = from ? Math.floor(from / Q) : -Infinity, hiSlot = to ? Math.floor(to / Q) : Infinity;
    const spec = this._cellSpec();
    const rates = new Array(U.n);
    const st = this._aggBegin(opts), SID = CELL_KEYS.indexOf('sid'), cut = new Set(), ends = new Map(); st.labelTs = new Map();   // `ends`: the conversations that are of a team at some time, by the cells' own number; `cut`: the quarter-hours in which one of them came in or went out
    if (st.teams) for (const sid of st.teams.sids()) { const id = U.idOf(sid); if (id !== undefined) ends.set(id, sid); }
    let t0 = Date.now();
    const breathe = async () => {
      if (this.cellsHook) await this.cellsHook();   // a test's door into the fold's slices (the row walk's is walkHook)
      if (job && job.waiters <= 0) throw Object.assign(new Error('every asker of this summary went away'), { code: 'ABORTED' });
      if (Date.now() - t0 >= sliceMs) { await new Promise((r) => setImmediate(r)); t0 = Date.now(); if (this._evCache !== c) throw Object.assign(new Error('the usage ledger was rebuilt during the read'), { code: 'STALE' }); } };
    const mine = st.folder ? await this._folderCells(U, st.folder.key, breathe) : null;   // (of one folder: its cells alone, so that no other one's quarter-hours are read by their rows)
    for (let x = 0; x < (mine ? mine.length : U.n); x++) {
      const i = mine ? mine[x] : x, slot = U.k[i * NKEY];
      if (slot < loSlot || slot > hiSlot || rowSlots.has(slot)) continue;
      const r = this._cellRate(U, i, spec);
      if (r === null) rowSlots.add(slot); else rates[i] = r;
      if (ends.size) { const sid = ends.get(U.k[i * NKEY + SID]), v = i * CELL_VALS.length; if (sid !== undefined && st.teams.splits(sid, U.v[v + 6], U.v[v + 7])) { rowSlots.add(slot); cut.add(slot); } }   // (one cell of two rows: its quarter-hour is folded from its requests, as where a price changed in it)
      if ((x & 4095) === 0) await breathe();
    }
    const n = mine ? mine.length : U.n;   // the cells as they were when the read began (a row taken meanwhile is in the next answer)
    for (let x = 0; x < n; x++) {
      const i = mine ? mine[x] : x, slot = U.k[i * NKEY];
      if (slot < loSlot || slot > hiSlot || rowSlots.has(slot) || rates[i] === undefined) continue;
      this._aggCell(st, U.cell(i), rates[i]);
      if ((x & 4095) === 0) await breathe();
    }
    // the slots read from their ROWS — hot rows from memory; cold rows at their places BY SHARD AND RANGE, one open a shard for a batch
    // of slots (B-cdad, 主开发 r8851 (1): on a slow folder one open costs from a tenth of a second to seconds — never one a row; async:
    // never a read on the loop). An EARLY ask (the Usage window's first) reads NO cold row: those slots' older rows are counted and said
    // (early.slotsUnread / rowsUnread) — the hot rows of every slot are folded as before
    const early = opts.early ? { slotsUnread: 0, rowsUnread: 0 } : null;
    const spans = [];
    for (const sl of [...rowSlots].sort((x, y) => x - y)) { const a = Math.max(sl * Q, from || -Infinity), b = Math.min((sl + 1) * Q - 1, to || Infinity); if (a <= b) spans.push([a, b]); }
    for (let i0 = 0; i0 < spans.length;) {
      const batch = this._slotBatch(spans, i0), held = batch.spans.map(([a, b], j) => this._heldSlot(c, a, b, batch.cold[j], cut));
      const cold = early ? null : await this._slotsColdRows(batch, held);
      for (let j = 0; j < batch.spans.length; j++) {
        const [a, b] = batch.spans[j], rows = this._slotHotRows(a, b);
        if (held[j].rows) for (const ev of held[j].rows) rows.push(ev);
        else if (early) { if (batch.cold[j]) { early.slotsUnread++; early.rowsUnread += batch.cold[j]; } } else { for (const ev of cold[j]) rows.push(ev); this._holdSlot(c, held[j], cold[j]); }
        for (const ev of rows) { const cv = this._cellOfRow(ev); this._aggCell(st, cv, this.priceUnknown(ev.model, ev.acct) ? (this._sayUnpriced(ev.model, ev.acct), CELL_UNPRICED) : this._rateFor(ev.acct, this._tier(ev.model), cv.first, cv.pmin, ev.model)); }
        await breathe();
      }
      i0 += batch.spans.length;
    }
    // a model's provider accounts with an unknown part, in the order the row fold meets them (each account's earliest row)
    if (st.unpricedAt) for (const [m, by] of st.unpricedAt) if (st.dimMeta.model && st.dimMeta.model[m]) st.dimMeta.model[m].unpricedBy = [...by].sort((x, y) => x[1] - y[1]).map(([a]) => a);
    const ans = this._aggEnd(st);
    if (early && early.rowsUnread) ans.early = early;   // B-cdad: what this early answer leaves out, said on the answer (the route hands it on)
    Object.defineProperty(ans, 'fromCells', { value: { cells: n, rowSlots: rowSlots.size, slots: [...rowSlots] }, enumerable: false });   // a diagnostic: never in the route's JSON
    return ans;
  }
  // ── SEVERAL SPANS IN ONE FOLD (row B-6631, 主开发 r19538: Manage agents shows today and seven days, each beside a span of the same length): the cells are walked ONCE, each priced once, into a
  // bucket for every span that holds it. Of the groups the page reads two, the accounts and the pools, so no other is made and none is sent. The same buckets, labels and prices as aggregate()'s:
  // _aggCell and _finalize as they are. Its slices are short: it is asked while a person looks at the page.
  /** `host`: only what ran on that machine ('local' | a paired one's id) · `split`: each span says too what each program used of each account (`pivots['backend:account']`, as aggregate() gives it).
   *  → { spans: [{ from, to, totals, range, groups: { account, pool }, pivots? }] in the order they were asked, since: when the whole ledger, or that machine's part of it, begins (to its quarter-hour; none where the cells are not there), early?, partial?, asOf? }; `fold` (never in the JSON): { cells, rows, rowSlots }, what it had to go
   *  through. Without cells (a boot, a rebuild) each span is asked of the row road, one after the other */
  async spansAsync(spans, { early = false, host = null, split = false, signal = null, note = null, sliceMs = 12 } = {}) {
    const w = {}; for (let owed = this._readerWait(w); owed; owed = this._readerWait(w)) await owed;   // (as aggregateAsync waits: for a big warm, and for this hub's own rows on their way in)
    this._loadEvents(); if (note) this._noteOwed(note);
    const of = { hostFilter: host, pivots: split ? [['backend', 'account']] : null }, slim = (a, s) => ({ from: s.from, to: s.to, totals: a.totals, range: a.range, groups: { account: a.groups.account || [], pool: a.groups.pool || [] }, ...(split ? { pivots: a.pivots } : {}) }), rows = () => { const c = this._evCache; return c ? c.events.length + ((c.cold && c.cold.n) || 0) : 0; };
    for (let tries = 0; tries < 2; tries++) {
      const c = this._evCache; if (!(c && c.cells && !c.booting && !c.pending && !c.stale)) break;
      try { const got = await this._cellsSpans(c, spans, { early, of, signal, sliceMs }); return Object.defineProperty({ spans: got.sts.map((st, i) => slim(this._spanEnd(st), spans[i])), since: got.since, ...(got.early ? { early: got.early } : {}) }, 'fold', { value: { cells: got.cells, rows: rows(), rowSlots: got.rowSlots }, enumerable: false }); }
      catch (e) { if (!(e && e.code === 'STALE')) throw e; this._loadEvents(); }   // the cache was swapped under it: once more on the new one, then the row road
    }
    const out = { spans: [] };
    for (const s of spans) {
      const a = await this.aggregateAsync({ from: s.from, to: s.to, ...of, ...(early ? { early: true } : {}) }, { signal }); out.spans.push(slim(a, s));
      if (a.early) out.early = { ...(out.early || {}), ...a.early }; if (a.partial) out.partial = a.partial; if (Number.isFinite(a.asOf)) out.asOf = Math.min(out.asOf || Infinity, a.asOf);
    }
    return Object.defineProperty(out, 'fold', { value: { cells: 0, rows: rows(), rowSlots: 0 }, enumerable: false });
  }
  _spanEnd(st) {
    const group = (dim) => Object.entries(st.dims[dim]).map(([key, b]) => ({ key, ...((st.dimMeta[dim] || {})[key] || {}), ...this._finalize(b) })).sort((a, b) => b.cost - a.cost || b.totalTokens - a.totalTokens || (a.key < b.key ? -1 : 1));
    return { totals: this._finalize(st.totals), range: { from: st.firstTs, to: st.lastTs }, groups: { account: group('account'), pool: group('pool') }, pivots: this._pivotsOut(st) };
  }
  async _cellsSpans(c, spans, { early, of, signal, sliceMs }) {
    const U = c.cells, Q = CELL_SLOT_MS, NKEY = CELL_KEYS.length, n = U.n, spec = this._cellSpec(), rates = new Array(n), byRows = new Set(), HOST = CELL_KEYS.indexOf('host');
    const at = spans.map((s) => { if (s.from % Q) byRows.add(Math.floor(s.from / Q)); if ((s.to + 1) % Q) byRows.add(Math.floor(s.to / Q)); return { ...s, lo: Math.floor(s.from / Q), hi: Math.floor(s.to / Q) }; }), lo = Math.min(...at.map((s) => s.lo)), hi = Math.max(...at.map((s) => s.hi));
    let t0 = Date.now(), first = Infinity;   // (`first`: the quarter-hour of the oldest row that has a time)
    const breathe = async () => {
      if (signal && signal.aborted) throw Object.assign(new Error('the asker of these figures went away'), { code: 'ABORTED' });
      if (Date.now() - t0 >= sliceMs) { await new Promise((r) => setImmediate(r)); t0 = Date.now(); if (this._evCache !== c) throw Object.assign(new Error('the usage ledger was rebuilt during the read'), { code: 'STALE' }); }
    };
    for (let i = 0; i < n; i++) {
      if ((i & 1023) === 0) await breathe();
      const slot = U.k[i * NKEY]; if (slot > 0 && slot < first && (!of.hostFilter || (U.name(U.k[i * NKEY + HOST]) || 'local') === of.hostFilter)) first = slot; if (slot < lo || slot > hi || byRows.has(slot) || !at.some((s) => slot >= s.lo && slot <= s.hi)) continue;
      const r = this._cellRate(U, i, spec); if (r === null) byRows.add(slot); else rates[i] = r;   // (a slot that straddles a price boundary is folded from its rows, as aggregateCells does)
    }
    const sts = spans.map(() => { const st = this._aggBegin(of); st.dims = { account: {}, pool: {} }; st.labelTs = new Map(); return st; });
    for (let i = 0; i < n; i++) {
      if ((i & 1023) === 0) await breathe();
      const slot = U.k[i * NKEY]; if (rates[i] === undefined || byRows.has(slot)) continue;
      const cell = U.cell(i); for (let j = 0; j < at.length; j++) if (slot >= at[j].lo && slot <= at[j].hi) this._aggCell(sts[j], cell, rates[i]);
    }
    const left = { slotsUnread: 0, rowsUnread: 0 }, need = [];
    for (const sl of [...byRows].sort((x, y) => x - y)) { const js = at.map((s, j) => j).filter((j) => sl >= at[j].lo && sl <= at[j].hi); if (js.length) need.push({ span: [sl * Q, (sl + 1) * Q - 1], js }); }
    for (let i0 = 0; i0 < need.length;) {
      const batch = this._slotBatch(need.map((x) => x.span), i0), cold = early ? null : await this._slotsColdRows(batch);
      for (let k = 0; k < batch.spans.length; k++) {
        const [a, b] = batch.spans[k], got = this._slotHotRows(a, b); if (!early) for (const ev of cold[k]) got.push(ev); else if (batch.cold[k]) { left.slotsUnread++; left.rowsUnread += batch.cold[k]; }
        for (const ev of got) {
          const cv = this._cellOfRow(ev), rate = this.priceUnknown(ev.model, ev.acct) ? (this._sayUnpriced(ev.model, ev.acct), CELL_UNPRICED) : this._rateFor(ev.acct, this._tier(ev.model), cv.first, cv.pmin, ev.model);
          for (const j of need[i0 + k].js) if ((ev.ts || 0) >= at[j].from && (ev.ts || 0) <= at[j].to) this._aggCell(sts[j], cv, rate);
        }
        await breathe();
      }
      i0 += batch.spans.length;
    }
    return { sts, cells: n, rowSlots: need.length, since: Number.isFinite(first) ? first * Q : null, early: left.rowsUnread ? left : null };
  }
  /** the hot rows of [a, b] (one slot), from memory */
  _slotHotRows(a, b) { const out = []; for (const ev of this._hotEvents(a, b)) if ((ev.ts || 0) >= a) out.push(ev); return out; }
  /** B-cdad: slots from i0 in order while their cold rows stay ≤ SLOT_ROWS_BATCH (one slot always) — the plan only, nothing read →
   *  {spans, plans, cold: [the cold rows each slot holds]} */
  _slotBatch(spans, i0) {
    const c = this._evCache, out = { spans: [], plans: [], cold: [] };
    let n = 0;
    for (let i = i0; i < spans.length; i++) {
      const [a, b] = spans[i], plan = c.cold.n && a < c.cutoff ? this._coldWalk(a, b) : null;
      let k = 0;
      if (plan) for (const g of plan.groups) k += g.off.length;
      if (out.spans.length && n + k > SLOT_ROWS_BATCH) break;
      out.spans.push(spans[i]); out.plans.push(plan); out.cold.push(k); n += k;
    }
    return out;
  }
  /** B-cdad (主开发 r8851 (1)): the cold rows of a batch of slots — every place of every slot read BY SHARD AND RANGE, one open a shard
   *  (readPlacesAsync), each line verified at its place (its whole line's hash + its instant, else STALE, as the one-line road was) →
   *  [[ev] per slot], each slot's rows in its plan's order */
  async _slotsColdRows(batch, held = null) {   // `held`: what of them was read before (_heldSlot)
    const per = batch.spans.map(() => []);
    let n = 0;
    batch.cold.forEach((k, j) => { if (!(held && held[j].rows)) n += k; });
    if (!n) return per;
    const sh = new Uint32Array(n), off = new Float64Array(n), ts = new Float64Array(n), rh = new Float64Array(n), slot = new Uint32Array(n);
    let dir = null, shards = null, i = 0;
    batch.plans.forEach((plan, j) => {
      if (!plan || (held && held[j].rows)) return;
      dir = plan.dir; shards = plan.shards;
      for (const g of plan.groups) for (let q = 0; q < g.off.length; q++) { sh[i] = g.sh[q]; off[i] = g.off[q]; ts[i] = g.ts[q]; rh[i] = g.rh[q]; slot[i] = j; i++; }
    });
    const lines = await readPlacesAsync(dir, shards, sh, off, n);
    for (let k = 0; k < n; k++) {
      if (lines[k] === null) throw Object.assign(new Error('a kept row could not be read at its place'), { code: 'STALE' });
      const ev = verifiedRow(lines[k], ts[k], rh[k], `${shards[sh[k]]}@${off[k]}`);
      const [a, b] = batch.spans[slot[k]];
      if ((ev.ts || 0) >= a && (ev.ts || 0) <= b) per[slot[k]].push(ev);
    }
    return per;
  }
  /** AN OLD QUARTER-HOUR IN WHICH SOMEBODY CAME INTO A TEAM OR LEFT IT IS READ FROM THE DISK ONCE: its rows are kept beside the cells, while all of it lies behind the hot window and as many rows are in it as there were (one that comes
   *  late makes it read again). → { slot: none to keep, n, rows: what was kept | null } */
  _heldSlot(c, a, b, n, cut) {
    const slot = Math.floor(a / CELL_SLOT_MS); if (!n || !cut.has(slot) || a !== slot * CELL_SLOT_MS || b !== a + CELL_SLOT_MS - 1 || !(b < c.cutoff)) return { slot: null, n, rows: null };
    const had = c.teamSlots && c.teamSlots.get(slot); return { slot, n, rows: had && had.length === n ? had : null };
  }
  _holdSlot(c, { slot, n }, rows) {
    if (slot === null || rows.length !== n) return; const all = c.teamSlots || (c.teamSlots = new Map()); all.delete(slot);
    let sum = n; for (const l of all.values()) sum += l.length; if (all.size < TEAM_SLOTS_MAX && sum <= TEAM_SLOT_ROWS_MAX) all.set(slot, rows);
  }
  /** ONE ROW as a one-row cell (an edge slot's or a straddling slot's row): its own instant and whole prompt price it, exactly
   *  as _cost prices the row */
  _cellOfRow(ev) {
    const prompt = UsageCells.wholePrompt(ev), ts = ev.ts || 0;
    return { slot: Math.floor(ts / CELL_SLOT_MS), sid: ev.sid, model: ev.model, acct: ev.acct || null, be: ev.be || 'claude', atype: ev.atype, cwd: ev.cwd, mode: ev.mode, host: ev.host, pool: ev.pool, origin: ev.origin, aname: ev.aname, n: 1, i: Number(ev.i) || 0, o: Number(ev.o) || 0, cw5: Number(ev.cw5) || 0, cw1: Number(ev.cw1) || 0, cr: Number(ev.cr) || 0, first: ts, last: ts, pmin: prompt, pmax: prompt };
  }
  /** the price boundaries of the table in force: every dated cut and every long-prompt threshold (the index model's own
   *  priceSpec) — memoized on the table's identity, with the rate of each (account, tier, period, long class) */
  _cellSpec() {
    if (this._cellSpecFor === this._pricing && this._cellSpecMemo) return this._cellSpecMemo;
    const IM = require('./usage-index-model.js');
    const ps = IM.priceSpec(this._pricing);
    this._cellSpecFor = this._pricing;
    return (this._cellSpecMemo = { cuts: ps.priceCuts, longs: ps.priceLongs, rate: new Map() });
  }
  /** cell i's rate, or null when its rows straddle a boundary of the table (its slot is then folded from rows) */
  _cellRate(U, i, spec) {
    const v = i * CELL_VALS.length, first = U.v[v + 6], last = U.v[v + 7], pmin = U.v[v + 8], pmax = U.v[v + 9];
    const o = i * CELL_KEYS.length, model = U.name(U.k[o + 2]), acct = U.name(U.k[o + 3]), tier = this._tier(model);
    if (tier === '_default' && this.priceUnknown(model, acct, tier)) { this._sayUnpriced(model, acct); return CELL_UNPRICED; }   // B-d578 P1-b: no price, whatever its period or class
    const per = (ts) => { let k = 0; for (const t of spec.cuts) if (ts >= t) k++; return k; };
    const cls = (p) => { let k = 0; for (const t of spec.longs) if (p > t) k++; return k; };
    const pa = per(first), la = cls(pmin);
    if (pa !== per(last) || la !== cls(pmax)) return null;
    const own = tier === '_default' && isThirdPartyAccount(acct) ? (this._acctTier(acct, model) || '') : '';   // a provider's OWN row is chosen by the model id (P1-b follow): the memo keys it
    const key = `${acct}\x1f${tier}\x1f${own}\x1f${pa}\x1f${la}${isFast(model) ? '\x1ffast' : ''}`;   // (one row prices a model and its fast mode, at two rates)
    let r = spec.rate.get(key);
    if (!r) { r = this._rateFor(acct, tier, first, pmin, model); spec.rate.set(key, r); }
    return r;
  }
  /** _aggRow for ONE CELL: its count, its tokens, its conversation, its cost (counts × the cell's rate); the labels from the
   *  EARLIEST row any cell of a key holds (aggregate()'s ts order); the range from the cells' first and last instants */
  _aggCell(st, cv, rate) {
    const { backend, accounts, hostFilter, dims, dimMeta, pivotPairs, pivotAcc, totals } = st;
    if (backend && cv.be !== backend) return;
    const acctKey = ledgerKeyOf(cv);
    if (accounts && !accounts.has(acctKey)) return;
    if (hostFilter && (cv.host || 'local') !== hostFilter) return;
    if (st.folder && projectKeyOf(cv) !== st.folder.key) return;
    const unpriced = rate === CELL_UNPRICED;   // B-d578 P1-b: counted apart, as _add counts the row — never $0
    const cost = unpriced ? 0 : (cv.i * rate.input + cv.o * rate.output + cv.cw5 * rate.cacheWrite5m + cv.cw1 * rate.cacheWrite1h + cv.cr * rate.cacheRead) / 1e6;
    const tok = unpriced ? cv.i + cv.cw5 + cv.cw1 + cv.cr + cv.o : 0;
    const addTo = (b) => { b.requests += cv.n; b.sessions.add(cv.sid); b.input += cv.i; b.cacheWrite5m += cv.cw5; b.cacheWrite1h += cv.cw1; b.cacheRead += cv.cr; b.output += cv.o; if (unpriced) { b.unpricedRequests += cv.n; b.unpricedTokens += tok; } else b.cost += cost; };
    if (st.folder) { this._folderAdd(st, cv, cv.first, addTo); return; }
    addTo(totals);
    if (st.firstTs == null || cv.first < st.firstTs) st.firstTs = cv.first;
    if (st.lastTs == null || cv.last > st.lastTs) st.lastTs = cv.last;
    const own = st.teams ? st.teams.at(cv.sid, cv.first) : null, kin = own ? this._kinOf(st, own) : null;   // (as _aggRow: a cell that two rows share was cut into its requests before)
    const d = st.days.at(cv.slot * CELL_SLOT_MS);   // (each zone's distance from UTC is a multiple of the slot: its rows stand on one side of each midnight)
    const keyOf = {
      day: d.day, model: cv.model || 'unknown', backend: cv.be || 'claude', account: acctKey,
      billing: billingKeyOf(cv),
      project: projectKeyOf(cv), mode: cv.mode || 'unknown', host: cv.host || 'local', hour: d.hour, weekday: d.weekday,
      session: own ? own.row : cv.sid, pool: cv.pool || null, origin: cv.origin || 'unknown',
    };
    for (const dim of Object.keys(dims)) {
      const k = keyOf[dim];
      if (dim === 'pool' && !k) continue;
      addTo(dims[dim][k] = dims[dim][k] || this._emptyBucket());
    }
    if (kin) addTo(kin.b);
    for (let i = 0; i < pivotPairs.length; i++) {
      const ka = keyOf[pivotPairs[i][0]], kb = keyOf[pivotPairs[i][1]];
      if ((pivotPairs[i][0] === 'pool' && !ka) || (pivotPairs[i][1] === 'pool' && !kb)) continue;
      const row = (pivotAcc[i][ka] = pivotAcc[i][ka] || {});
      addTo(row[kb] = row[kb] || this._emptyBucket());
      if (kin && pivotPairs[i][0] === 'session') { const c = kin.cells[i] || (kin.cells[i] = {}); addTo(c[kb] = c[kb] || this._emptyBucket()); }
    }
    // the labels: the earliest row's (a later cell of the same key with an earlier first instant replaces it)
    const earliest = (k) => { const t = st.labelTs.get(k); if (t === undefined || cv.first < t) { st.labelTs.set(k, cv.first); return true; } return false; };
    if (!dimMeta.account) dimMeta.account = {};
    if (earliest('a\x1f' + acctKey)) {
      const live = cv.acct ? this._resolveAccount(cv.acct) : null;
      dimMeta.account[acctKey] = { name: cv.acct ? ownThere(cv, maskDefaultKeyName(live?.name || cv.aname || cv.acct)) : loginNameOf(cv), type: isThirdPartyAccount(cv.acct) ? 'provider' : cv.atype || (cv.acct ? 'unknown' : 'global'), be: cv.be || 'claude', tail: null, deleted: cv.acct ? !live : false };
    }
    if (!dimMeta.host) dimMeta.host = { local: { name: 'local' } };
    const hostKey = cv.host || 'local';
    if (hostKey !== 'local') { if (cv.atype === 'host' && cv.aname && earliest('h\x1f' + hostKey)) dimMeta.host[hostKey] = { name: cv.aname }; else if (!dimMeta.host[hostKey]) dimMeta.host[hostKey] = { name: hostKey }; }   // (as _aggRow: an account's name is no machine's)
    if (elsewhere(cv) && cv.cwd) { if (!dimMeta.project) dimMeta.project = {}; dimMeta.project[keyOf.project] = dimMeta.project[keyOf.project] || { host: cv.host, path: cv.cwd }; }
    if (!dimMeta.model) dimMeta.model = {};
    if (earliest('m\x1f' + keyOf.model)) dimMeta.model[keyOf.model] = { be: cv.be || 'claude' };
    if (unpriced) { const at = st.unpricedAt || (st.unpricedAt = new Map()), by = at.get(keyOf.model) || at.set(keyOf.model, new Map()).get(keyOf.model); if (!(by.get(cv.acct) <= cv.first)) by.set(cv.acct, cv.first); }
    if (cv.pool) { if (!dimMeta.pool) dimMeta.pool = {}; if (earliest('p\x1f' + cv.pool)) { const pinfo = this._resolveAccount(cv.pool); dimMeta.pool[cv.pool] = { name: pinfo?.name || cv.pool, be: cv.be || 'claude', deleted: !pinfo }; } }   // the earliest row's backend, as the row fold's ts order gives
    if (!dimMeta.session) dimMeta.session = {};
    if (kin) this._kinSaid(kin, cv, cv.first);
    else if (earliest('s\x1f' + cv.sid)) { const prev = dimMeta.session[cv.sid]; const sm = this._lastMetaMap ? this._lastMetaMap[cv.sid] : null; dimMeta.session[cv.sid] = { name: sm?.name || null, be: cv.be || 'claude', project: cv.cwd || (prev && prev.project) || null }; }
    else if (!dimMeta.session[cv.sid].project && cv.cwd) dimMeta.session[cv.sid].project = cv.cwd;
  }

  // Attach human names to account/session groups (server enriches with account
  // names + session names it knows).
  // THE TABLE AS A PERSON KEEPS IT (B3, acceptance r2): the disk rows only — shipped + what a person entered — as before the
  // catalog lane; the config export and its summary read this. The editor reads pricingView() (with the catalog + sources).
  pricingTable() { if (this.pricesHeld()) return null; return this._pricingFile || this._pricing; }   // r3145 unit 2: held — no table (the export refuses by name)
  pricingView() { return this._pricing; }
  lastCatalogSkips() { return (this._lastCatalogSkips || []).slice(); }
  // the table on disk ⊕ the installed Claude Code's catalog layer (`sources` per key: shipped / catalog / you)
  _withCatalog(file) {
    const r = CP.mergePricing(file, CATALOG_PRICES, { shipped: DEFAULT_PRICING, checked: SHIPPED_PRICES_CHECKED });
    this._priceDisagreements = r.disagreements;
    // every recomputation reports, an EMPTY list too (a disagreement that ended leaves the hub's «said» set), by instance
    if (ON_DISAGREE) { try { ON_DISAGREE(r.disagreements, this._priceId || (this._priceId = ++PRICE_IDS)); } catch { } }
    return r.pricing;
  }
  priceDisagreements() { return (this._priceDisagreements || []).slice(); }
  _fileTier(model) {
    if (this._fileTierFor !== this._pricing) { this._fileTierFor = this._pricing; this._fileTierMemo = new Map(); }
    const m = String(model || '').toLowerCase();
    if (!this._fileTierMemo.has(m)) this._fileTierMemo.set(m, CP.fileTierOf(this._pricing, m));
    return this._fileTierMemo.get(m);
  }
  // Accept a full v2 object OR a partial patch ({tiers?, accounts?}). Merges so a
  // UI editor can PATCH just one account's discount without resending everything.
  setPricing(patch) {
    if (this._pricingHold) this._pricingHold.refuse('saving the prices');   // r3145 unit 2: held — refused BY NAME (503 prices_unread) before anything is written
    if (!patch || typeof patch !== 'object') return this._pricing;
    // B-d578 P1-b follow (r1131 item 1): a rate that is not a plain number at or above 0 and under the ceiling is REFUSED BY NAME — nothing written
    const bad = CP.rateErrors(patch);
    if (bad.length) throw Object.assign(new Error(`prices not saved — ${bad.slice(0, 3).join('; ')}${bad.length > 3 ? `; and ${bad.length - 3} more` : ''}`), { code: 'rate-invalid', fields: bad });
    const cur = this._pricingFile || this._pricing; // the table on disk — a catalog row is never written to pricing.json
    const next = { version: 2, tiers: { ...cur.tiers, ...CP.personTiers(patch.tiers, this._pricing, cur, patch.sources) }, accounts: { ...cur.accounts } };
    const skips = CP.catalogSkips(patch.tiers, patch.sources); // said to the importer (persistence's summary)
    if (patch.accounts) {
      for (const [id, cfg] of Object.entries(patch.accounts)) {
        if (cfg == null) delete next.accounts[id];       // null clears an override
        else next.accounts[id] = cfg;
      }
    }
    // B-574d (主开发 r4881 (3)): A PERSON'S SAVE THAT FAILED LEAVES MEMORY AS THE DISK IS — the table is computed, WRITTEN FIRST (synced;
    // a failed write, sync or close throws: the route's refusal) and taken into memory only once it landed (the release took it first:
    // a failed write answered the person an error while the hub priced with the new table until a restart brought the old one back)
    // (the slice's own read, F4) _withCatalog REPORTS (the disagreements, said to the catalog) — so the PURE merge is asked first (a table
    // that cannot be merged throws here, nothing written) and the report only for a table that landed
    CP.mergePricing(next, CATALOG_PRICES, { shipped: DEFAULT_PRICING, checked: SHIPPED_PRICES_CHECKED });
    this._writeAtomic(this.pricingFile, JSON.stringify(next, null, 2));
    this._pricingFile = next;
    this._pricing = this._withCatalog(next);
    this._lastCatalogSkips = skips;
    return this._pricing;
  }
}

// THE HOLD ROAD JOINS THE PROTOTYPE WITH THE FIRST INSTANCE (lane ledger-dedup-law r11 — test-cache-bounds §30 flaked 13 of
// 34 at 3c8c0501: the usage fold worker requires this file, which had grown 1 666 → 3 006 lines with the hold road and
// required usage-ledger-dedup.js, and the worker's baseline heap grew 0.32 MB toward §30's 30 MB soft cap). The hold road's
// methods live in src/usage-hold-road.js (moved verbatim); the constructor puts them on UsageHistory.prototype the first
// time the process makes an instance. The fold worker never makes one (Object.create(UsageHistory.prototype): _aggRow,
// _packWhole — none of them reaches a road method), so it loads neither the road nor the dedup. A name the prototype
// already has is left as it is (one definition: scripts/test-ledger-dedup-law.mjs ⑧ pins that the two files share none, and
// that the worker loads neither file).
let holdRoadIn = false;
function holdRoadInstall() {
  if (holdRoadIn) return;
  holdRoadIn = true;
  const R = require('./usage-hold-road.js').UsageHoldRoad.prototype;
  for (const n of Object.getOwnPropertyNames(R)) if (n !== 'constructor' && !Object.prototype.hasOwnProperty.call(UsageHistory.prototype, n)) Object.defineProperty(UsageHistory.prototype, n, Object.getOwnPropertyDescriptor(R, n));
}


module.exports = { UsageHistory, DEFAULT_PRICING, PRICE_ROW_FIELDS, SUPERSEDED_DEFAULTS, priceAt, REMEDY_STATES, ackOf };
module.exports.machinesSaid = machinesSaid; // the usage route: what another machine is called now
module.exports.setCatalogPricing = setCatalogPricing; // lane cli-update-needs-nothing: the installed Claude Code's price layer
module.exports.onPriceDisagreements = onPriceDisagreements;
/** B-574d (主开发 r5013 (b)): the prices save's answer — a save the DISK refused (an fs error: its syscall) is the SERVER's failure (500), its
 *  words carry no path of the server; a refused rate stays the client's (400, its code). PURE: the route answers with it */
module.exports.pricesSaveAnswer = (e) => (e && (e.syscall || e.code === 'ESHORT')   // r5068: the door's short write is the disk's too
  ? { status: 500, body: { error: `the disk refused the write (${e.code || 'error'}); nothing changed`, code: 'prices_not_saved' } }
  : { status: 400, body: { error: e && e.message, ...(e && e.code ? { code: e.code } : {}) } });
module.exports.SHIPPED_PRICES_CHECKED = SHIPPED_PRICES_CHECKED;
// the module-level names the hold road (src/usage-hold-road.js) reads — internal, for that file only
module.exports.holdRoadScope = { timedSync, WARM_SLICE_BYTES, REMEDY_STATES, ackOf, LIVE };
