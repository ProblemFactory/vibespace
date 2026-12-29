#!/usr/bin/env node
// THE AUTOMATIC USAGE READ's LAWS (fast — the part twin of scripts/test-usage-reads-off.mjs, 主开发 r18795, lane bl-ci): the same file with
// USAGE_READS_OFF_PART=laws runs its sections ⑥, ⑥b and ⑦ alone, each law's own leg with its red — one ladder an account, a hold with a time,
// one floor on disk, the ladder across a restart, no read before a continue onto an account that cannot bill. The main file keeps ①–⑤ (Off
// refuses every start) and stops before these; the counts over time and scale stay in the heavy twin test-usage-reads-off-ladder.
import './scratch.mjs';
process.env.USAGE_READS_OFF_PART = 'laws';
await import('./test-usage-reads-off.mjs');
