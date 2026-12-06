#!/usr/bin/env node
// B-882d's wider gap, THE END's ROADS (heavy — slow for the fast tier: their real teardowns and a hub start cost ~7.7 s of the fast row's
// 12.6 s; 主开发 r9208 (3) / (6), lane bl-chat-c): scripts/test-exited-by-itself.mjs with EXITED_BY_ITSELF_ROADS=1 — its ⑪ (the copy that
// did not land: every open page told on that branch too; a later hub start reads nothing of the live record kept — no row, nothing runs,
// the wake road refuses), ⑭ (a host, a dial and a pipe conversation through the real teardown: no `ended`, no record) and ⑮ (a person's
// Terminate racing the child's own exit at the teardown: no by-itself record), each with its RED — beside every section the fast row runs.
import './scratch.mjs';
process.env.EXITED_BY_ITSELF_ROADS = '1';
await import('./test-exited-by-itself.mjs');
