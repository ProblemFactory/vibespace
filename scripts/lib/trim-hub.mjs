// THE HUB ROUND THE TRIM (src/server/history-trim.js; lane lg-vault-file, 主开发 r17699, r18227), for its two suites: test-history-trim (who is cut, how far, in what portions) and
// test-history-rehearsal (the switch off: the rehearsal, the hour's line, the stop by itself). The conversations are ./floor-hub.mjs's; here stand the live set, the switch, the search index and the
// kept reading, and the marks by which a made-up list of some hundred cards is a long one. A suite imports ../scratch.mjs before this file (§113).
import { mod, SS, MUT, changed } from './floor-hub.mjs';

export const TRIM = 'src/server/history-trim.js', T = mod(TRIM);
const HW = mod('src/history-weight.js'), SEARCH = mod('src/server/search-index.js');

// ── the hub round it: the live set, the switch, the search index that has been sent everything, the kept reading ──
export const hub = { on: true, live: new Map(), sent: () => Infinity, owes: [], facts: [], lines: [] };
export const deps = { activeSessions: hub.live, serverSetting: (k) => (k === 'history.trimWindow' ? hub.on : undefined) };
SEARCH.use({ sentTo: (s) => hub.sent(s), noteLive: (s) => { hub.owes.push(s); } });
export const trimFacts = SS.trimFacts;   // the real one: §6
SS.trimFacts = async (id) => { hub.facts.push(id); };
T.wire(deps);
export const weightOf = (cards) => cards.reduce((n, m) => n + HW.recordWeight(m), 0);
/** marks by which the newest `stay` cards of this list are kept, and it holds more than it may */
export const marksFor = (w, stay) => ({ keep: weightOf(w.list().slice(-stay)), trimAt: Math.round(weightOf(w.list()) * 0.8) });
/** …and marks that stand close: it holds more than it may as soon as some forty cards stand above those, and as many are worth a cut */
export const closeTo = (w, stay) => { const keep = weightOf(w.list().slice(-stay)); return { keep, trimAt: keep + weightOf(w.list().slice(-stay - 40, -stay)) }; };
/** the floors this list's pages were told of; and is it whole */
export const floorsOf = (w) => w.ops.filter((o) => o.op === 'historyFloor').map((o) => o.historyFloor);
export const uncut = (w, n) => w.list().length === n && !w.session._historyFloor && floorsOf(w).length === 0;
/** a copy of the trim with these edits, wired as the hub's own */
export const MUTE = (tag, edits) => { const C = MUT.load(TRIM, changed(TRIM, edits, tag), tag); C.wire(deps); return C; };
