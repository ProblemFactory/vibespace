#!/usr/bin/env node
// A CLEARED MESSAGE IS NOT FOUND, AND WHO WROTE A HIT (fast — the part twin of scripts/test-global-search.mjs, 主开发 r18795, lane bl-ci): the
// same file with GLOBAL_SEARCH_PART=cleared runs §3's world and then its §10 (B-b291: judged at every write, swept at the clear, handed to
// every worker) and §11 (B-19bd: a user row the person never typed carries the person-row verdict) alone. The main file stops before them;
// §10's red controls stay in the heavy twin test-global-search-reds, which runs the file whole. Every line stands in the one file.
import './scratch.mjs';
process.env.GLOBAL_SEARCH_PART = 'cleared';
await import('./test-global-search.mjs');
