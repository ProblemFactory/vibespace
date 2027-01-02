'use strict';
/**
 * agy-record-source.js — WHAT NONE OF OUR LINES OF AN ANTIGRAVITY CONVERSATION HAVE, TAKEN FROM ITS OWN TRANSCRIPT, for its record (row B-333c) ⇒ kb-file-structure «THE RECORD OF AN ANTIGRAVITY CONVERSATION».
 *
 * Our lines are the frame: they alone have a skipped tool, a question, a notice, a Stop, and whose message it was. agy's transcript is asked only where no line of ours is:
 *   · in front of our first line (a conversation that was begun in agy's own terminal, or before we kept any) · between two windows (what was typed in the terminal meanwhile) · behind the last one, once no window runs it · where lines of ours are missing (`lines_missing`).
 * HOW A PLACE IS FILLED is the one rule that a chat's own list has (src/agy-backfill.js `fillHoles`, `landDropped`, `filledWords`): which bubble is which step, where a message that waited lands, whose turn began in what is missing. What is known here beside it:
 *   · WHERE ANYTHING IS MISSING: the numbers of our lines say it, so a step that no line names inside a whole stretch is one that our wrapper does not write (a checkpoint, what VibeSpace asked for by itself), and it is left out. Of a window whose wrapper numbered nothing that is not known: there an answer that no line names is a hole, as in its chat.
 *   · WHICH STEP A MESSAGE BECAME, where its wrapper said so (`seen`), before any word is compared.
 *   · A TEXT THAT SUCH A PLACE CUTS is taken whole from the transcript, and a tool whose end was lost there ends with the transcript's result.
 *   · A STEP THAT IS TOLD TWICE (first as it began, then as it ended) is one step, and the later telling counts.
 *   · A HELPER THAT NO LINE OF OURS HAS A CARD OF (begun in such a place, or under a wrapper that wrote none) has the one that its own files in the store give, behind its row. An older wrapper told such a start with a line alone, and told it twice:
 *     its card stands behind the first one, the second is not drawn, as in its chat (src/agy-store.js noticeSpawnsOf).
 * What has the form of a secret is taken out of what comes from there; the vault's own values are not known to this thread.
 * LIMITS: what lay in such a place and no transcript has (a skipped tool, a question, a notice, a Stop) is not told · a command that ran on behind its step stands as running, as agy's transcript has it · what VibeSpace asked agy for in such a place («the user allowed …») stands as a message where no line of it is left.
 * Reads alone, through the store's one gate (src/agy-store-fs.js), and never agy's database: it is rewritten in place. NOTHING OF IT STARTS AGY. In the maker's thread.
 */
const AS = require('./agy-store.js');
const BF = require('./agy-backfill.js');
const OWN = require('./own-lines.js');
const { storeReader, snapshotsOf } = require('./agy-store-fs.js');
const { redactKept, REDACTED } = require('./secret-shapes.js');
const { numberOf } = require('./said-journal.js');
const SP = require('./sent-provenance.js');
const { turn } = require('./ring-read.js');
const { agySlashCommand } = require('./harnesses/antigravity-slash.js');
const { TOOL: ASK_TOOL } = require('./harnesses/antigravity-hook.js');

const PAGE = 8 * 1024 * 1024, MOST = 256 * 1024 * 1024, MARK = 'steps', OPEN = `${MARK}:open`, KEPT = `${MARK}:kept`, NONE = `${MARK}:none`;
const byShape = (t) => redactKept(t).text;

/** WHAT OUR LINES SAY OF AGY's STEPS → { named: the steps whose beginning they have, texts: step → the places of its pieces, edges: the texts that a place without lines may have cut, late: a tool whose end we have not → the first such place behind it,
 *  asks: a question whose end we have not → { i: the first such place behind it, top: the newest step in front of it, nth: how many questions of ours stand behind that step and in front of it, at: when it was asked }, stepOf: a message of ours → its step, hidden: the steps of what VibeSpace asked for by itself, users: whose bubble stands there, lists: a place without lines → the messages that waited there, whose listing stood in it, half: of `edges`, those that stay cut (`mended`), waits: a window runs and has named no step yet }. `over`: no window runs the conversation. PURE */
function looked(records, conv, { over = true } = {}) {
  const pre = `${conv}:`, of = (id) => (String(id || '').startsWith(pre) ? Number(String(id).slice(pre.length)) : NaN), named = new Set(), texts = new Map(), edges = new Set(), late = new Map(), stepOf = new Map(), hidden = new Set(), msgOf = new Map(), began = new Set(), users = new Set(), lists = new Map(); let open = new Set(), asking = new Map(), top = -1, live = null, ended = null, busy = false, listed = [], typed = [], newest = null, run = null, last = null, after = false, its = 0, put = 0; const asks = new Map();
  const place = (i) => { for (const n of open) if (!late.has(n)) late.set(n, i); for (const [id, its] of asking) if (!asks.has(id)) asks.set(id, { i, ...its }); if (last !== null) edges.add(last); last = null; };
  /** …a window that went right behind a message: it was listed in no line any more, or its turn began in none */
  const goes = (i) => { const its = typed.length ? typed : newest ? [newest] : []; if (its.length) lists.set(i, { items: [...listed, ...its], turn: live }); newest = null; };
  records.forEach((r, i) => {
    const it = numberOf(r), u = r.kind === 'update' ? r.update || {} : null, n = u ? of(u.messageId || u.toolCallId) : NaN;
    if (r.kind === 'lines_missing') { newest = null; busy = false; place(i); after = true; if (typed.length) lists.set(i, { items: [...listed, ...typed], turn: live }); listed = []; typed = []; return; } if (it && it.run !== run) { goes(i); place(i); run = it.run; open = new Set(); asking = new Map(); after = false; its = 0; live = null; busy = false; listed = []; typed = []; }
    // (a message that comes while a turn runs is listed in the very next line: only one that stands right in front of the place had its listing in there)
    if (r.kind === 'user') { const id = String(r.msgId || ''); users.add(id); if ((live || busy) && id && (r.peer || !agySlashCommand(textOf(r)))) typed.push({ msgId: id, ...(r.peer ? {} : { text: textOf(r) }) }); newest = id && (r.peer || !agySlashCommand(textOf(r))) ? { msgId: id, ...(r.peer ? {} : { text: textOf(r) }) } : null; } else { typed = []; newest = null; if (r.kind === 'queue_changed') listed = Array.isArray(r.items) ? r.items : []; }
    if (r.kind === 'prompt_start') live = r.promptId || null; else if (r.kind === 'prompt_end') { live = null; busy = false; ended = r.promptId || null; } else if (r.kind === 'written' && r.promptId && r.promptId !== ended) live = r.promptId;   // (its beginning may be missing)
    if (r.kind === 'permission_request' && r.askId) asking.set(String(r.requestId), { top, nth: put++, at: Date.parse(r.ts || '') || 0 }); else if (r.kind === 'permission_resolved') { asking.delete(String(r.requestId)); asks.delete(String(r.requestId)); } else if (r.kind === 'prompt_end') asking = new Map();
    if (r.kind === 'prompt_start' || r.kind === 'written') { if (r.kind === 'prompt_start') began.add(String(r.promptId)); if (r.msgId) msgOf.set(String(r.promptId), String(r.msgId)); } else if (r.kind === 'seen' && Number.isInteger(r.step)) { const m = msgOf.get(String(r.promptId)); if (m) stepOf.set(m, r.step); else if (began.has(String(r.promptId))) hidden.add(r.step); }
    else if (r.kind === 'prompt_end') { open = new Set(); last = null; } else if (r.kind === 'message_end' && of(r.messageId) === last) last = null;   // (its turn is over: what it left open was stopped, or runs on behind it)
    if (!(n >= 0)) return; busy = true; its++; if (n > top) { top = n; put = 0; } const done = ['completed', 'failed'].includes(u.status);
    if (u.sessionUpdate === 'agent_message_chunk') { named.add(n); texts.set(n, [...(texts.get(n) || []), i]); if (after) edges.add(n); last = n; } else { last = null; if (u.sessionUpdate === 'tool_call') { named.add(n); if (!done) open.add(n); } if (done) { open.delete(n); late.delete(n); } } after = false;
  });
  for (const m of [...stepOf.keys()]) if (!users.has(m)) stepOf.delete(m); if (over) { goes(records.length); place(records.length); } else for (const id of asking.keys()) asks.delete(id);   // (a window that runs may be asked still)
  return { named, texts, edges, late, asks, stepOf, hidden, users, lists, half: new Set(), waits: !over && its === 0 };
}
const textOf = (r) => (Array.isArray(r.content) ? r.content : []).filter((b) => b && b.type === 'text').map((b) => b.text).join('\n');
const pieceOf = (r) => (r.update.content && typeof r.update.content.text === 'string' ? r.update.content.text : '');
/** …a text that was cut, whole, under the name of its first piece; a tool's end that was lost, where it was lost, and a question's, answered where the transcript has its result, or asked for nobody any more; and the word that a message waited, which stood there → the lines. `by`: step → the transcript's · `answered`: the questions of agy's transcript */
async function mended(records, { named, texts, edges, late, asks, lists, half }, by, { conv, mask, answered }) {
  const swap = new Map(), gone = new Set(), put = new Map();
  for (const n of edges) {
    const s = by.get(n), [first, ...rest] = texts.get(n) || []; if (first === undefined || !s || s.type !== 'PLANNER_RESPONSE') continue; const all = [first, ...rest], had = all.reduce((l, i) => l + pieceOf(records[i]).length, 0);
    // (one of which a secret was taken out already stays as it is, for whose it was nobody can say here; so does one that the transcript has cut itself. Then the place beside it goes on saying that something is missing: `half`)
    if (s.truncated.includes('content') || all.some((i) => pieceOf(records[i]).includes(REDACTED))) { if (s.truncated.includes('content') || (await OWN.maskLong(s.content, mask, { turn })).length > had) half.add(n); continue; }
    if (s.content.length <= had) continue; const r = records[first]; swap.set(first, { ...r, update: { ...r.update, content: { type: 'text', text: await OWN.maskLong(s.content, mask, { turn }) } } }); for (const i of rest) gone.add(i);
  }
  const newest = Math.max(-1, ...[...by.keys()].slice(-50)), never = (n) => ({ ts: null, type: 'acp', kind: 'tools_over', ids: [`${conv}:${n}`] });   // (a call that has no result there, with steps behind it: its turn was stopped, and the word of that is lost)
  for (const [n, i] of late) { const s = by.get(n), its = s && s.type === 'GENERIC' ? (s.status === 'RUNNING' ? [] : AS.conversationRecords([s], { convId: conv }).filter((r) => r.update.sessionUpdate === 'tool_call_update')) : newest > n ? [never(n)] : []; if (its.length) put.set(i, [...(put.get(i) || []), ...its]); }
  for (const [requestId, { i, top, nth, at }] of asks) { const next = [...named].reduce((m, n) => (n > top && n < m ? n : m), Infinity), t = at ? Math.floor(at / 1000) * 1000 : 0, its = answered.filter((a) => a.idx >= top && a.idx < next && (!t || !a.at || a.at <= t)).slice(nth), is = !!its.length && (t && its[0].at ? its[its.length - 1] : its[0]).result; put.set(i, [...(put.get(i) || []), { ts: null, type: 'acp', kind: 'permission_resolved', requestId, outcome: is ? 'answered' : 'cancelled', optionId: null, optionKind: null, ...(is ? {} : { reason: 'ended' }) }]); }
  const out = []; for (let i = 0; i <= records.length; i++) { if (lists.has(i)) out.push({ ts: (records[i - 1] || records[i]).ts, type: 'acp', kind: 'queue_changed', items: lists.get(i).items, turn_id: lists.get(i).turn }); if (put.has(i)) out.push(...await masked(put.get(i), mask)); if (i < records.length && !gone.has(i)) out.push(swap.get(i) || records[i]); } return out;
}
const masked = async (rows, mask) => (rows.length ? (await OWN.maskRows(rows.map((rec) => ({ rec })), mask, { turn })).map((l) => JSON.parse(l)) : []);

/** …and in front of each window but the first one: whoever ran the one before is gone */
const parted = (records) => { const out = []; let run = null; for (const r of records) { const it = numberOf(r); if (it) { if (run && it.run !== run) out.push({ ts: (out[out.length - 1] || {}).ts, type: 'acp', kind: 'turn_over' }); run = it.run; } out.push(r); } return out; };
/** …of a conversation that nobody runs: whoever ran its last turn is gone */
const ended = (records) => [...records, { ts: (records[records.length - 1] || {}).ts, type: 'acp', kind: 'turn_over' }];

/** WHOSE WORDS A MESSAGE IS THAT ONLY agy's TRANSCRIPT HAS, by what VibeSpace sent here (`sent`: src/sent-provenance.js saidBy), asked before a secret is taken out of it. What stands between two windows of ours, in front of the first or behind the last was said where VibeSpace sends nothing: there it is what agy says, the person's. Each of `fresh` is this join's own */
function signed(out, fresh, sent) {
  const near = out.map(() => [null, null]); let run = null; out.forEach((r, i) => { const it = numberOf(r); if (it) run = it.run; near[i][0] = run; }); if (run === null) near.length = 0; run = null; for (let i = near.length - 1; i >= 0; i--) { const it = numberOf(out[i]); if (it) run = it.run; near[i][1] = run; }
  const own = new Set(fresh); out.forEach((r, i) => {
    if (r.kind !== 'user' || !r.conv || r.peer || !own.has(r)) return; const its = SP.saidBy(sent, { at: Date.parse(r.ts || ''), text: textOf(r) }), [a, b] = near[i] || ['', ''];
    if (its.peer) { r.peer = { name: its.peer.name, kind: its.peer.kind }; if (its.peer.body) r.content = [{ type: 'text', text: its.peer.body }]; } else if (!(its.whose && a !== b)) Object.assign(r, its); delete r.conv;   // (answered: whoever draws it asks no more)
  });
}
/** THE JOIN. `steps(give)` hands each line of the transcript, in order; `bare`: the names of the runs whose wrapper numbered nothing; `sent`: what VibeSpace sent into the conversation → the lines with what was missing in its place. PURE but for that */
async function join(records, { conv, over = true, steps, bare = new Set(), mask = byShape, sent = null }) {
  await turn(); const its = looked(records, conv, { over }), all = [], by = new Map(); let sorted = true; await turn();
  await steps((s) => {
    s.thinking = ''; if (its.named.has(s.idx) && !its.edges.has(s.idx) && !its.late.has(s.idx)) s.content = '';   // (one that we have is counted, and its calls are paired; its words are ours)
    const was = by.get(s.idx); if (was) { if (was.type === s.type) Object.assign(was, s, { toolCalls: s.toolCalls.length ? s.toolCalls : was.toolCalls }); return; } if (all.length && s.idx < all[all.length - 1].idx) sorted = false; by.set(s.idx, s); all.push(s);
  });
  if (!all.length) return { records: over ? ended(records) : records, filled: 0, waits: its.waits }; if (!sorted) all.sort((a, b) => a.idx - b.idx);
  await turn(); const calls = [], answered = [], spawns = []; for (const s of all) { const c = AS.callFor(calls, s); if (c && c.name === 'invoke_subagent' && s.type === 'GENERIC') { const a = c.args || {}; spawns.push({ toolCallId: `${conv}:${s.idx}`, parentId: conv, step: s.idx, ts: s.at ? new Date(s.at).toISOString() : null, typeName: String(a.TypeName || ''), role: String(a.Role || ''), ...(typeof a.Prompt === 'string' ? { prompt: a.Prompt } : {}) }); } for (const x of s.type === 'PLANNER_RESPONSE' ? s.toolCalls : []) if (x.name === ASK_TOOL) answered.push({ call: x, idx: s.idx, at: s.at, result: false }); if (c) for (const a of answered) if (a.call === c) a.result = true; }   // (each question that agy put, and whether anything came of it)
  await turn(); let out = await mended(records, its, by, { conv, mask, answered }); await turn(); out = parted(out); if (over) out = ended(out); const ours = new Set(out);
  const why = [], begins = new Set(); let run = null, some = bare.size > 0; out.forEach((r, i) => { const it = numberOf(r); why[i] = r.kind === 'lines_missing' || (it && it.run !== run) || ((r.kind === 'written' || r.kind === 'prompt_start') && r.msgId && !its.users.has(String(r.msgId))) ? 'any' : null; if (r.kind === 'lines_missing') some = true; if (it) { if (it.run !== run) begins.add(r); run = it.run; } }); const runAt = (i) => { for (let j = Math.min(i, out.length - 1); j >= 0; j--) { const it = numberOf(out[j]); if (it) return it.run; } return null; }, at = out;
  const how = { kept: { steps: all, capped: false }, over, stepOf: its.stepOf, hidden: its.hidden, left: new Set(), half: its.half, landed: new Set(its.stepOf.keys()), begins, mask, lost: (from, to) => { if (to >= at.length) return 'any'; for (let i = from; i <= to; i++) if (why[i]) return why[i]; return bare.size && bare.has(runAt(to)) ? 'answers' : null; } }, who = { backendSessionId: conv, _accountId: null };
  await turn(); out = BF.fillHoles(who, out, how); await turn(); if (some) { out = BF.landDropped(who, out, -1, how); await turn(); out = BF.filledWords(who, out, how); }
  const fresh = out.filter((r) => !ours.has(r)); await turn(); signed(out, fresh, sent); const clean = new Map((await masked(fresh, mask)).map((r, i) => [fresh[i], r])); return { records: out.map((r) => clean.get(r) || r), filled: fresh.length, waits: its.waits, spawns };
}

/** the cards of helpers that none of these lines has, out of the store under `home` → the lines with each behind its row, as today's history lays them (src/agy-backfill.js `withCards`) */
const ASKS = 32;
async function helpers(records, { home, conv, mask = byShape, spawns = [] }) {
  const rows = new Set(), callOf = (r) => (r.kind === 'subagent' ? r.toolCallId : r.kind === 'update' && r.update && r.update.sessionUpdate === 'tool_call' ? r.update.toolCallId : null);   // rows: those that are laid here, for a start that only its line names
  if (records.some(AS.startedNoticeOf)) {
    const known = new Set(records.map(callOf).filter(Boolean)), { anchors, folded } = AS.noticeSpawnsOf(records, spawns.filter((s) => !known.has(s.toolCallId))), all = [];
    for (let i = 0; i < records.length; i++) { if (folded.has(i)) continue; all.push(records[i]); const s = anchors.get(i); if (s) for (const row of await masked([BF.rowOfStart(s, records[i].ts)], mask)) { rows.add(row); all.push(row); } }
    records = all;
  }
  const starts = AS.unlinkedSpawns(records).filter((s) => s.parentId === conv), got = new Map(); if (!starts.length) return records;
  for (let i = 0; i < starts.length; i += ASKS) { for (const x of snapshotsOf({ home, asks: starts.slice(i, i + ASKS) })) if (x.snap) got.set(x.toolCallId, x.snap.card); await turn(); }
  const out = []; for (const r of records) { const id = r.kind === 'subagent' ? null : callOf(r), card = id && got.get(id); if (!(card && rows.has(r))) out.push(r); if (card) { got.delete(id); out.push(...await masked([{ type: 'acp', kind: 'subagent', ...card, ts: r.ts }], mask)); } } return out;
}

/** the transcript of a conversation under one of these homes, the whole one before the one whose long texts are cut, and none of more than MOST → { reader, rel, size } | { none: true } | { no: 'storage' }: it could not be read, and that is no «there is none» */
async function find({ homes, conv, log = () => { } }) {
  const p = AS.storePaths(conv); if (!p) return { none: true }; let failed = false, large = false;
  for (const home of homes) { const reader = storeReader(home, { log, onError: () => { failed = true; } }); for (const rel of [p.transcriptFull, p.transcript]) { const got = await reader.linesFrom(rel, 0, 1); if (got && got.size && got.size <= MOST) return { home, reader, rel, size: got.size }; large = large || !!(got && got.size); } }
  return large ? { no: 'too-large' } : failed ? { no: 'storage' } : { none: true };
}
/** …its steps, page by page, as they stand there: one that is told twice comes twice. A line that is longer than a page (a whole file that was read stands in one) is asked for with a larger one */
async function stepsOf({ reader, rel, size }, give) {
  for (let off = 0, page = PAGE; off < size;) {
    const got = await reader.linesFrom(rel, off, page); if (!got) throw Object.assign(new Error('the transcript could not be read to its end'), { code: 'ESTEPS' });
    if (got.next <= off) { if (!got.capped) break; page *= 4; continue; } page = PAGE;   // (half a line at its end: it is being written)
    for (const l of got.lines) { const s = AS.transcriptStepOf(l); if (s) give(s); } off = got.next; await turn();
  }
}

/** HOW IT STANDS, for the record's key: of a conversation that nobody runs its transcript's size (it may have grown in agy's own terminal), and where it was seen shorter since, that size too → { mark, its } | { no } */
const markOf = (made, seen = made) => (made ? `${MARK}:${made}${seen === made ? '' : `:${seen}`}` : NONE), sizesOf = (mark) => { const m = /^steps:(\d+)(?::(\d+))?$/.exec(mark || ''); return m ? [Number(m[1]), Number(m[2] === undefined ? m[1] : m[2])] : null; };
async function look(where) { const its = await find(where); return its.no ? its : { mark: markOf(its.none ? 0 : its.size), its }; }
/** our first window went on with a conversation that stood already: where nobody has its transcript, what was said before that is in no file. PURE */
const goneFront = (records) => (records.find((r) => r.kind === 'session') || {}).how === 'load';
/** our lines with what its transcript alone has. `live`: a window runs it · `was`: the mark of the record that stands → { records, mark, lost: something is gone that nobody has any more } | { no: why there can be no record now } */
/** a start that an older wrapper told with a line alone, and told twice: once, also where no home has a transcript that would say whose it is */
const toldOnce = (records) => { const { folded } = records.some(AS.startedNoticeOf) ? AS.noticeSpawnsOf(records, []) : { folded: new Set() }; return folded.size ? records.filter((_, i) => !folded.has(i)) : records; };
async function fill(records, { conv, homes, live = false, bare, log, was = null, sent = null }) {
  const { no, mark, its } = await look({ conv, homes, log }); if (no) return { no }; if (its.none) return { records: toldOnce(live ? records : ended(records)), mark, filled: 0, ...(goneFront(records) ? { lost: 1 } : {}) }; const [had] = sizesOf(was) || [0];
  try { const r = await join(records, { conv, over: !live, bare, sent, steps: (give) => stepsOf(its, give) }); return { records: await helpers(r.records, { home: its.home, conv, spawns: r.spawns }), filled: r.filled, mark: live ? (r.waits ? OPEN : KEPT) : mark, ...(had > its.size ? { lost: 1 } : {}) }; } catch (e) { if (e && e.code === 'ESTEPS') return { no: 'storage' }; throw e; }
}
/** MAY THE RECORD THAT WAS MADE WITH THIS MARK GO ON AS IT IS, its lines being the same? → true | false · `where` as above. While a window runs the conversation what stood in front of that window does not move; only where it had named no step yet, or there was no transcript, it is looked at once more.
 *  Of one that nobody runs: where nothing came to it. A store that was cleaned, or an account that went with its home, takes nothing out of a record that had it: the record stands, under a mark that says how small it was seen (→ that mark), and is made anew once something comes to it again */
async function goesOn(mark, where) {
  if (where.live && mark !== NONE) return mark === KEPT; const now = await look(where); if (now.no) return now; if (now.mark === mark) return true;
  const was = sizesOf(mark), size = now.its.none ? 0 : now.its.size; if (where.live || !was) return false; const [made, seen] = was; return size === seen || (size < seen && markOf(made, size)) || (size === made && markOf(made));
}
module.exports = { looked, join, helpers, stepsOf, find, look, fill, goesOn, MOST };
