// THE ROWS OF WHAT STANDS ABOVE A LIST THAT BEGINS INSIDE ITS FILE, AND THEIR JUDGE (lane lg-vault-file; 主开发 r18345, r18380): the rows the walk writes (src/walk-rows.js), brought to the hub by its own road (src/server/short-load.js walkFor,
// src/transcript-service.js, the reader's own worker), against the rows a cut of the WHOLE list leaves of the same cards. scripts/test-rows-above.mjs asks it of whole conversations, scripts/test-card-homes.mjs of every kind of card.
import { J, mod, CWD, LIVE, HP, loaded, chat, bytesTo } from './floor-hub.mjs';
import { laterOf } from './twice-written.mjs';

const ONCE = mod('src/read-once.js'), HOMES = mod('src/card-homes.js'), TRIM = mod('src/server/history-trim.js'), TS = mod('src/transcript-service.js');
export const { HistoryRows } = mod('src/history-rows.js'), LOAD = mod('src/server/short-load.js'), WALK = mod('src/walk-rows.js');
/** the switches these rows stand behind: the short load's own, and the trim's */
export const world = { on: true, trim: false };
TRIM.wire({ activeSessions: LIVE, serverSetting: (k) => (k === 'history.openNewest' ? world.on : k === 'history.trimWindow' ? world.trim : undefined) });

// what can be read of a row: every word of its class (src/history-rows.js Row), never a list kept here
const one = new HistoryRows(); one.stage({ id: 'x', role: 'user' }); one.commit();
const WORDS = Object.getOwnPropertyNames(Object.getPrototypeOf(one.card('x'))).filter((k) => k !== 'constructor' && k !== '_f');
/** a table as everything that asks one reads it, each name without its conversation's own head */
export const plain = (rows) => Array.from({ length: rows.n }, (_, i) => { const r = rows.over([]).at(i); return { ...Object.fromEntries(WORDS.map((k) => [k, r[k] ?? null])), id: rows.idOf(i).replace(rows.lead, ''), line: rows.recordLine(i) }; });

/** records said `minutes` later, for a conversation laid behind another one */
export const later = (recs, minutes) => recs.map((r) => (r.timestamp ? { ...r, timestamp: new Date(Date.parse(r.timestamp) + minutes * 60000).toISOString() } : r));
/** a conversation whose list begins at its line `from`: these records, `more` others behind them, and twenty that are its list */
export const headed = (recs, more = 100) => ({ recs: [...recs, ...later(chat(more + 20), 600)], from: recs.length + more });

/** the records as a load of the whole file hands them on: each once, at its first place (src/read-once.js) */
export const once = (recs) => (all) => { const later = laterOf(recs); return later.size ? ONCE.listFacts(all, new Set([...later.keys()].map((line) => all[line])), { whole: true }) : all; };
/** THE WHOLE LIST, and the rows of its cards above the one that line `from` draws; `bare` = those that leave none */
export const wholeRows = async (recs, from) => {
  const W = await loaded(recs, { live: false, records: once(recs) }), at = W.list().findIndex((m) => m.uuid === recs[from].uuid), rows = new HistoryRows({ lead: `${W.sid}:` }), bare = [];
  for (const m of W.list().slice(0, at)) if (!rows.stage(m, Number.isInteger(m.srcLine) ? m.srcLine : null, { record: HOMES.fileLine(m) })) bare.push(m.id);
  rows.commit();
  return { W, rows, at, bare };
};
/** what the hub does behind the answer to a window a person sees; `S` = the short load, or a red copy of it; `then` = told as the walk's answer is here */
export const behind = (w, { S = LOAD, seen = true, then = () => { } } = {}) => S.walkFor(w.session, { prefix: w.sid, conv: w.conv }, async (rows) => { const x = await TS.attachWalk({ conv: w.conv, cwd: CWD, prefix: w.sid, seen, stamp: w.session._residentStart, fp: w.fp, rows }); then(); return x; });
/** …and the rows are asked for: a turn later, behind the look at the names the list has */
export const answered = async (w, opts) => { const x = await behind(w, opts); await new Promise((r) => setImmediate(r)); return x; };
/** …and the rows come → the word they came with; null: none were asked for */
export const home = async (w, opts = {}) => { const mm = w.session._normalizer; await behind(w, opts); return (opts.S || LOAD).onWay(mm); };
/** the same rows off the hub, for a red copy of the walk's half: the pass of the product in this process, over these records */
export const inPass = (recs, from, W = WALK) => {
  const rows = new W.WalkRows({ prefix: 'w', byte: bytesTo(recs, from) }), twice = laterOf(recs); let at = 0;
  const pass = HP.createPass({ backend: 'claude', prefix: 'w', threadId: 'c', rows }).feed(recs.map((r, line) => { const s = J(r), start = at; at += Buffer.byteLength(s) + 1; return { line, start, rec: JSON.parse(s) }; }));   // …and not finished: the reader's own is not either, for the file may grow
  rows.close(pass, (line) => (twice.has(line) ? false : null));
  return rows.table;
};

/** WHAT DIFFERS, row by row and word by word → { n, more, bad }. A line that the walk knows and the whole list does not is none (`more` counts them): no cut of the list goes past such a card, or it goes by the record's line */
export const against = (whole, walk) => {
  const a = plain(whole), b = plain(walk), bad = a.length === b.length ? [] : [['how many', a.length, b.length]];
  let more = 0;
  a.forEach((x, i) => {
    for (const k of b[i] ? Object.keys(x) : []) {
      if (J(x[k]) === J(b[i][k])) continue;
      if (x[k] === null && ((k === 'line') || (k === 'srcLine' && (x.line === null || x.line === b[i][k])))) more++; else bad.push([i, k, x[k], b[i][k], x.role]);
    }
  });
  return { n: a.length, more, bad };
};
/** ONE CONVERSATION JUDGED: its list from line `from` on, loaded as the hub loads it, and the rows it is brought */
export const judged = async (recs, from) => {
  const a = await wholeRows(recs, from), w = await loaded(recs, { from }), word = await home(w), rows = w.mm()._leftRows;
  return { a, w, word, rows, d: rows ? against(a.rows, rows) : { n: 0, more: 0, bad: [word] } };
};
