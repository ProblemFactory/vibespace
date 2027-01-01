'use strict';
// WHAT THE BULK RESUME WILL COST — SAID BEFORE THE CLICK LANDS (lane auto-resume-bulk, ADDENDUM 1, the owner 2026-10-23).
// A stopped conversation re-reads its whole context COLD when it is resumed (no prompt-cache hit survives a stop of
// minutes-to-hours), so resuming N of them at once is N cold reads. The confirm dialog of «恢复所有因用量/过载停止的会话»
// and the Settings row's passive line say, in the person's units, BEFORE anything runs:
//   (a) DOLLARS  Σ over the N sessions of (its current context tokens — the usage ledger's last main-thread request for
//                that conversation, never a vendor call) × the model's UNCACHED input price, + a nominal first-output
//                allowance per session (OUTPUT_ALLOWANCE, said under the number). The price ROW is the live table of
//                src/usage-history.js (its own model → row match) — handed in, never a second table.
//   (b) THE 5 h WINDOW per pool member the batch bills (the slot each continue lands on — the engine's fireIdentityFor):
//                the expected share from the member's MEASURED tokens-per-percent in its CURRENT window — Δ% (the usage
//                cache's 5 h utilization, the window starting at 0) ÷ Δtokens (this window's ledger records of that
//                member). THE TOKENS COUNTED are the classes a cold resume spends — cache writes + uncached input.
//                Cache READS are left out on purpose: the 5 h bucket weighs them far below a write (src/usage-anchors.js'
//                own real-data fit: full bucket ≈ $443 of writes vs ≈ $2556 of reads), so counting them would make
//                "1 % ≈ N tokens" several times too large and the batch's share several times too SMALL. Attributing the
//                window's whole Δ% to the counted tokens errs the other way — toward a LARGER share — which is the
//                direction a warning may err in. No basis (a fresh window, < MIN_PCT used, no counted tokens) ⇒ the
//                percent says «无法估算» — never a made-up number; the dollars still show.
//   (no K cut: the owner's ruling 2026-11-18 — the bulk press is the person's own act and starts all N; the cost is said
//                before it, and Stop stays at hand while it runs)
// PURE: imports nothing; the ORCH (src/server/bulk-resume-routes.js) reads the ledger, the caches and the price table.

const OUTPUT_ALLOWANCE = 2000;   // tokens of first output assumed per resumed session (nominal — said under the number)
const MIN_PCT = 1;               // below 1 % used the window's ratio is noise, not a measurement
const FIVE_HOUR_MS = 5 * 60 * 60 * 1000;

const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);

/** The member's measured ratio in its current window: tokens (cache writes + uncached input) per 1 % used.
 *  rows = this window's ledger records ALREADY filtered to the member; pctNow = % used now. null = no basis. */
function windowRatio({ rows = [], pctNow = null } = {}) {
  const pct = Number(pctNow);
  if (!Number.isFinite(pct) || pct < MIN_PCT) return null;
  let tokens = 0;
  for (const r of rows || []) if (r) tokens += num(r.cw5) + num(r.cw1) + num(r.i);
  if (!(tokens > 0)) return null;
  return { tokensPerPct: tokens / pct, tokens, pct };
}

/** A conversation's current context size from its newest main-thread ledger request (the status bar's own formula:
 *  input + cache read + cache writes). rows = that conversation's records, any order. null = the ledger has none. */
function contextOf(rows = []) {
  let best = null;
  for (const r of rows || []) {
    if (!r || (r.origin && r.origin !== 'main')) continue;
    if (!best || num(r.ts) > num(best.ts)) best = r;
  }
  if (!best) return null;
  const tokens = num(best.i) + num(best.cr) + num(best.cw5) + num(best.cw1);
  return tokens > 0 ? { tokens, model: best.model || null, ts: num(best.ts) } : null;
}

/** THE ESTIMATE.
 *  items   [{id, name, at (stopped at), model, contextTokens (null = unknown), member: {key, name}}]
 *  priceOf (model, item) => {input, output, cacheWrite5m, label} USD per million — the live price table's row for that item
 *          (its account, its context size), or null
 *  members {[key]: {name, pctNow (0..100 | null), ratio: windowRatio(...) | null}}
 *  (no «only the first K» cut: the owner's ruling 2026-11-18 — one press starts all N, the cost said before it) */
function estimateBatch({ items = [], priceOf = () => null, members = {}, outputAllowance = OUTPUT_ALLOWANCE } = {}) {
  const list = (Array.isArray(items) ? items : []).filter((x) => x && x.id).slice().sort((a, b) => num(a.at) - num(b.at) || (String(a.id) < String(b.id) ? -1 : 1));
  const perModel = new Map(), perMember = new Map();
  let usd = 0, coldTokens = 0, unknown = 0, unpriced = 0;
  const priced = list.map((it) => {
    let row = null;
    try { row = priceOf(it.model, it) || null; } catch { row = null; }
    const ctx = it.contextTokens === null || it.contextTokens === undefined ? null : Math.max(0, num(it.contextTokens));
    if (ctx === null) unknown++;
    if (!row) unpriced++;
    const tokens = ctx || 0;
    // a cold resume re-reads its context as cache WRITES (the ledger prices them at cacheWrite5m); a row with none (no
    // cache premium on that vendor) is priced at its input rate
    const unit = row ? (num(row.cacheWrite5m) > 0 ? num(row.cacheWrite5m) : num(row.input)) : 0, unitKind = row && num(row.cacheWrite5m) > 0 ? 'cache-write' : 'input';
    const cost = row ? (tokens * unit + outputAllowance * num(row.output)) / 1e6 : 0;
    usd += cost; coldTokens += tokens;
    const mk = row ? (row.label || String(it.model || '?')) : String(it.model || '?');
    const pm = perModel.get(mk) || { model: mk, unitPerM: row ? unit : null, unitKind: row ? unitKind : null, tokens: 0, usd: 0, n: 0 };
    pm.tokens += tokens; pm.usd += cost; pm.n++; perModel.set(mk, pm);
    const key = it.member && it.member.key ? String(it.member.key) : '__unknown__';
    const m = perMember.get(key) || { key, name: (it.member && it.member.name) || (members[key] && members[key].name) || key, n: 0, coldTokens: 0, usd: 0, unread: 0, unpriced: 0 };
    m.n++; if (ctx === null) m.unread++; if (!row) m.unpriced++; m.coldTokens += tokens; m.usd += cost; perMember.set(key, m);
    return { ...it, key, tokens, cost };
  });
  const memberRows = [...perMember.values()].map((m) => {
    const facts = members[m.key] || {};
    const pctNow = facts.pctNow === null || facts.pctNow === undefined ? null : num(facts.pctNow);
    const ratio = facts.ratio && facts.ratio.tokensPerPct > 0 ? facts.ratio : null;
    const addPct = ratio ? m.coldTokens / ratio.tokensPerPct : null;
    return { ...m, byUse: facts.byUse === true, pctNow, basis: ratio ? { tokensPerPct: ratio.tokensPerPct } : null, addPct, afterPct: addPct !== null && pctNow !== null ? pctNow + addPct : null };
  });
  const measured = memberRows.filter((m) => m.basis);
  return {
    n: priced.length, usd, coldTokens, outputAllowance, unknownContext: unknown, unpriced,
    perModel: [...perModel.values()], perMember: memberRows,
    order: priced.map((p) => p.id),
    // the Settings row's one number: the largest member share (several members ⇒ the dialog has one line each)
    topAddPct: measured.length ? Math.max(...measured.map((m) => m.addPct)) : null,
    unconstrained: memberRows.filter((m) => !m.basis).map((m) => m.key),
  };
}

// ── THE WORDS (through the caller's t; zh/ja live in the client dictionaries — test-bulk-resume-cost pins them) ─────
const plain = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? String(p[k]) : m));
const tOf = (tIn) => (typeof tIn === 'function' ? (s, p) => tIn(s, p) : plain);
const money = (x) => (x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2));
const pctText = (x) => (x >= 10 ? Math.round(x) : Math.round(x * 10) / 10);

/** WHAT IT COSTS, one line an account, in the one measure that the account has (the person's word of 2026-12-31): a subscription has percents, and no dollar stands for it, for nobody pays one; of an account that is paid by use the dollars. Nine who were
 *  asked what a price of cache writes, cold tokens, a nominal output and a measured ratio were had to guess all four, and whether the sum was really paid: the reckoning stays here, its steps are told nobody. What is not known is said, never a figure for it.
 *  → {members: [line], passive: the Settings row's one line | null, allButton, unknown|null} */
function costWords(est, tIn) {
  const t = tOf(tIn);
  if (!est || !est.n) return null;
  // the machine's own login has a NAME in the person's words, never its ledger key (`__global__`, `__global_codex__`)
  const who = (m) => (/^__global/.test(String(m.key)) ? t('This machine’s own login') : m.key === '__unknown__' ? t('this account') : m.name);
  const whole = (m) => !m.unread && !m.unpriced, pct = (x) => pctText(Math.min(100, x));
  const members = est.perMember.map((m) => {
    const member = who(m);
    if (m.byUse) return whole(m) ? t('{member}: about ${usd}', { member, usd: money(m.usd) }) : t('{member}: paid by use; how much is not known yet', { member });
    if (m.basis && m.pctNow !== null) return t('{member}: {now}% of its 5-hour usage is used, about {after}% as soon as these are back', { member, now: pct(m.pctNow), after: pct(m.afterPct) });
    return m.pctNow !== null ? t('{member}: {now}% of its 5-hour usage is used; how much this adds is not known yet', { member, now: pct(m.pctNow) }) : t('{member}: how much of its usage this takes is not known yet', { member });
  });
  const keys = est.perMember.filter((m) => m.byUse), usd = keys.length && keys.every(whole) ? money(keys.reduce((n, m) => n + m.usd, 0)) : null, share = est.topAddPct !== null ? pct(est.topAddPct) : null;
  const passive = share !== null && usd !== null ? t('If you resumed them all now: about {pct}% of the 5-hour usage and ${usd}', { pct: share, usd }) : share !== null ? t('If you resumed them all now: about {pct}% of the 5-hour usage', { pct: share }) : usd !== null ? t('If you resumed them all now: about ${usd}', { usd }) : null;
  return { members, passive, allButton: t('Resume these ({n})', { n: est.n }), unknown: est.unknownContext ? t('How much {n} of them need is not known, so they are not in this', { n: est.unknownContext }) : null };
}

const WORD_KEYS = Object.freeze([
  '{member}: about ${usd}', '{member}: paid by use; how much is not known yet', '{member}: {now}% of its 5-hour usage is used, about {after}% as soon as these are back', '{member}: {now}% of its 5-hour usage is used; how much this adds is not known yet',
  '{member}: how much of its usage this takes is not known yet', 'If you resumed them all now: about {pct}% of the 5-hour usage and ${usd}', 'If you resumed them all now: about {pct}% of the 5-hour usage', 'If you resumed them all now: about ${usd}',
  'How much {n} of them need is not known, so they are not in this', 'Resume these ({n})', 'This machine’s own login', 'this account',
]);

module.exports = { OUTPUT_ALLOWANCE, MIN_PCT, FIVE_HOUR_MS, WORD_KEYS, windowRatio, contextOf, estimateBatch, costWords };
