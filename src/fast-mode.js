'use strict';
// PURE, SHARED (the hub and the device agent's walk) — FAST MODE IS PART OF THE MODEL'S NAME IN THE LEDGER (design «what was spent»,
// section 1). A request answered in Claude's fast mode says so in its own usage (`usage.speed: 'fast'`) and is sold at TWICE the
// model's price: Opus 5.5 $8 / $40, Opus 5 $10 / $50, Fable 5.2 and Mythos 5.2 $16 / $80, cache prices with them (Anthropic's
// pricing as of 2026-12-10). The ledger kept no speed, so such a request stood at half its price in every sum.
// The one field that every reader of a price has is the model (the row, the cold columns, the cells, the arrival log, the live
// ring), so the speed stands there: `claude-opus-5-5` → `claude-opus-5-5-fast`, the spelling Microsoft Foundry's own fast models
// have. The name matches the model's price row as before, and `timesOf` doubles it; a price row that names the fast model itself
// (a person's own, or a catalog's) is that model's price and is never doubled. The table keeps no second set of prices.
// `data/bin/vibespace-usage-scan` carries a copy of `ledgerModelOf` (one shipped file): test-usage-walk-parity runs both.
const TAIL = '-fast', TIMES = 2;
/** is this ledger model Claude's fast mode? (another vendor's model that ends in the same word is not) */
const isFast = (model) => typeof model === 'string' && /^claude-.+-fast$/i.test(model);
/** the model a request is booked under: its own name, and the fast mode's tail where its usage says it was answered in it */
function ledgerModelOf(message) {
  const m = message && message.model;
  return typeof m === 'string' && message.usage && message.usage.speed === 'fast' && /^claude-/i.test(m) && !isFast(m) ? m + TAIL : m;
}
/** how many times the price row `key` this model costs */
const timesOf = (model, key) => (isFast(model) && !/fast/i.test(String(key || '')) ? TIMES : 1);
module.exports = { TAIL, TIMES, isFast, ledgerModelOf, timesOf };
