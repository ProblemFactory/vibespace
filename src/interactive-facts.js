'use strict';
// WHAT IS KNOWN OF AN INTERACTIVE CONVERSATION WITHOUT READING ITS SCREEN (row B-1c52: the third mode, Chat (interactive)), PURE and SHARED.
// The wrapper's kept lines (src/interactive-words.js TOLD) go in one by one, each once and in their order; out come the facts the hub, the
// list and the window say: does the program run, or does a page of its own stand before its start · did it start in the form keys may be
// pressed in · do our calls reach us, and if not why, as far as known · what it waits for, in its own words · which asks are open.
// No letter of a screen comes in here. What the program calls things is the table `V` of its own module (src/interactive-claude.js).
// NOTHING IS CONCLUDED FROM SILENCE BEFORE ITS TIME: `due` says when to look again. A call that comes late is believed all the same.
const SENT_MS = 1500, PAGE_MS = 2000, FORM_MS = 2000, CALLS_MS = 10000, TURN_MS = 60000, OPEN_MAX = 100, TEXT_MAX = 2000, ASK_MAX = 8000, PARTS_MAX = 40, DEPTH_MAX = 5;   // (a command of its own, a compaction, works for long and calls nobody)
const plain = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

/** `form` = the letters of the start line came · `said` = the program's last word of itself, since `saidAt` · `ranAt` = since when it surely runs ·
 *  `page` = which of the known ones stands before the start: 'trust' | 'mode' | '' (none, or another one) · `movedAt` = a page was answered then, and what comes behind it is not known yet · `pageAt` = since when a page of its own stands whose first row is known. A page nobody knows is told by silence alone: it may be a slow start, and says that it waits for nobody ·
 *  `first`, `http` = the call that proves nothing, one that does · `listed` = the program named the person's own list of addresses as what stops our calls ·
 *  `turnAt` = since when it works or waits without a call that went by http · `stood` = the ask whose dialog stands on its screen ·
 *  `turn` = is a turn open, by the marks round it (null: none came yet) · `held` = the asks that wait for our reply · `endOf` = the last call that ended, and by whom · `helperAt` = since when one of a helper waits, which stands on no screen ·
 *  `sentAt` = the reply to the one that stood went out then, and the word has not left it yet · `again` = its own row while it tries a request once more · `mode` = the mode its own row names now, null: no such row stands (over a dialog there is none) */
const fresh = (now) => ({ since: now, formAt: null, said: null, saidAt: null, words: '', kind: '', ranAt: null, page: '', pageAt: null, movedAt: null, first: false, http: false, listed: false, turnAt: null, waitAt: null, open: [], stood: null, turn: null, ends: 0, held: [], endOf: null, helperAt: null, sentAt: null, again: '', mode: null, ended: false });
const runs = (f, now) => { if (f.ranAt === null) f.ranAt = now; };
const drop = (f, which) => { f.open = f.open.filter((o) => !which(o)); };
/** the input of an ask as a card shows it: no text longer than TEXT_MAX letters, all of them ASK_MAX, lists and fields up to PARTS_MAX. It goes to every page and into the session's record; the whole
 *  stands in the wrapper's journal, which its person alone may read. `room.cut` = something was left out */
function asShown(v, room, deep = 0) {
  if (typeof v === 'string') { const n = Math.min(TEXT_MAX, room.left); if (v.length <= n) { room.left -= v.length; return v; } room.left -= n; room.cut = true; return v.slice(0, n).replace(/[\uD800-\uDBFF]$/, '') + '…'; }
  if (!v || typeof v !== 'object') return v;
  const all = Array.isArray(v) ? v : Object.entries(v).filter(([k]) => k.length <= 200), of = Array.isArray(v) ? v.length : Object.keys(v).length, some = deep < DEPTH_MAX ? all.slice(0, PARTS_MAX) : []; if (some.length < of) room.cut = true;
  return Array.isArray(v) ? some.map((x) => asShown(x, room, deep + 1)) : Object.fromEntries(some.map(([k, x]) => [k, asShown(x, room, deep + 1)]));
}
/** they are asked one behind the other, the oldest first. A helper's stands on no screen for as long as our reply is waited for */
const unseen = (o) => !!o.agentId && o.held === true, stands = (f) => { const o = f.open.find((x) => !unseen(x)); f.stood = o ? o.id : null; };
const helpers = (f, now) => { if (!f.open.some(unseen)) f.helperAt = null; else if (f.helperAt === null) f.helperAt = now; };

/** the page that stood there is answered (it says so by `clear`, recorded): another one may follow without a word, or the start. For a moment nothing is claimed */
const behindPage = (f, now) => { f.page = ''; f.pageAt = null; f.movedAt = now; };
/** …said by whoever saw its rows go: the page of the mode that asks nothing says no word at its end. Another one that has come meanwhile stands */
const passed = (f, page, now) => { if (f.ranAt === null && f.page === page) { behindPage(f, now); if (page === 'trust' && f.said === 'blocked') { f.said = null; f.words = f.kind = ''; f.waitAt = null; } } };
/** one word the program says of itself. One with an id speaks of a helper or a command in the background, never of the conversation */
function word(f, w, V, now) {
  if (!w || w.id) return; const before = f.said, next = f.stood !== null && f.sentAt !== null && now - f.sentAt >= SENT_MS && !f.open.some((o) => o.id === f.stood) ? f.open.find((o) => !unseen(o)) : null, stood = next ? next.id : f.stood;   // `next`: ours was answered a while ago, and another ask for the very same took its place without a word: that one is what stands
  if (V.LISTED(w.words)) { f.listed = true; f.http = false; }   // (it takes up a change of its settings while it runs)
  if (w.state !== 'blocked' || w.words !== f.words) f.sentAt = null;   // the reply was taken
  if (w.state === 'clear') { if (before === 'blocked') drop(f, (o) => o.id === stood); f.stood = null; f.said = null; f.saidAt = now; f.words = f.kind = ''; f.waitAt = null; if (f.ranAt === null) behindPage(f, now); return; }
  if (before === 'blocked' && (w.state !== 'blocked' || w.words !== f.words)) { drop(f, (o) => o.id === stood); f.stood = null; }   // what stood is answered
  if (w.state !== before || w.words !== f.words) f.saidAt = now;
  const other = w.words !== f.words; f.said = w.state; f.words = w.words; f.kind = w.kind;
  if (w.state === 'blocked') { if (f.ranAt === null) f.page = V.pageSaid(w.words); if (f.stood === null) stands(f); if (f.waitAt === null || other) f.waitAt = now; } else { f.waitAt = null; if (w.state) runs(f, now); }
  if (w.state === 'working' || (w.state === 'blocked' && f.ranAt !== null)) { if (f.turnAt === null) f.turnAt = now; } else f.turnAt = null;
  if (w.state === 'idle' || w.state === 'done' || w.state === 'error') drop(f, (o) => !o.agentId);
}
/** one call of the program. Its first one is a command and proves nothing about the others (the person's list of addresses may stop those) */
function call(f, o, V, now) {
  const b = plain(o.body) ? o.body : {}; if (o.name === V.LAST) return; runs(f, now);   // (the call of its end comes at a No to a page before the start too: that is no start)
  if (o.name === V.FIRST) { f.first = true; if (V.ANEW.includes(b.source)) { f.open = []; f.stood = null; } return; }
  f.http = true; f.listed = false; f.turnAt = null;
  if (o.name === V.ASKS) {
    const room = { left: ASK_MAX, cut: false }, input = plain(b[V.INPUT]) ? asShown(b[V.INPUT], room) : {}, room2 = { left: ASK_MAX, cut: false }, offers = Array.isArray(b[V.OFFERS]) ? asShown(b[V.OFFERS], room2) : null, held = Number.isInteger(o.until);
    f.open = [...f.open, { id: o.id, tool: String(b[V.TOOL] || ''), input, agentId: b[V.AGENT] ? String(b[V.AGENT]) : null, at: o.at, ...(held ? { held } : {}), ...(b[V.AGENT_KIND] ? { agent: String(b[V.AGENT_KIND]).slice(0, 80) } : {}), ...(offers && offers.length ? { offers } : {}), ...(room.cut || room2.cut ? { cut: true } : {}) }].slice(-OPEN_MAX); if (held) f.held = [...f.held, o.id];
    if (f.said === 'blocked' && f.stood === null) stands(f);
  } else if (o.name === V.HELPER_ENDS && b[V.AGENT]) drop(f, (x) => x.agentId === String(b[V.AGENT]));
}
/** a held call ended. Let go, or its time was over: the program asks on its own screen, and the ask is open. Answered by us: the ask is answered, and what it says next tells whether the program took that. Ended by the program: it was answered there */
function callEnd(f, o, now) {
  f.endOf = { id: o.id, by: o.by, at: now }; f.held = f.held.filter((id) => id !== o.id); if (o.by === 'let-go' || o.by === 'time') { const x = f.open.find((y) => y.id === o.id); if (x) { delete x.held; if (f.said === 'blocked' && f.stood === null) stands(f); } return; }
  if (o.by === 'answer' && f.said === 'blocked' && (o.id === f.stood || (!f.open.some((x) => x.id === f.stood) && f.open.some((x) => x.id === o.id && !x.agentId)))) f.sentAt = now;   // (the one that stood is answered already: this is the next one, which asks for the very same)
  drop(f, (x) => x.id === o.id);
}
/** WHAT ITS PERSON IS ASKED NOW: the one whose dialog stands, then those of helpers that wait for our reply. What the program asks behind its dialog is not asked yet; but once the one that stood is answered the next one is, also where it asks for
 *  the very same, for then the program's word says nothing new (`word`, `view`) */
const asksNow = (f) => { const next = f.open.some((o) => o.id === f.stood) ? null : f.open.find((o) => !unseen(o)), stood = next ? next.id : f.stood; return f.ended ? [] : f.open.filter((o) => Number.isInteger(o.id) && (unseen(o) || (f.said === 'blocked' && o.id === stood))); };   // (a call that could not be taken has no number: nothing can be said of that one)
/** THE HELD CALLS NOBODY WAITS FOR ANY MORE: answered with Yes in the terminal the program goes on and leaves our call open. Whoever has the wrapper lets them go */
const loose = (f) => f.held.filter((id) => !f.open.some((o) => o.id === id));
/** one line of the wrapper → the same facts, moved on */
function tell(f, o, V, now) {
  if (!plain(o)) return f;
  if (o.type === 'mark' && o.name === V.FORM.name) { if (f.formAt === null) f.formAt = now; }
  else if (o.type === 'mark' && V.pageOf(o.name) !== null) { if (f.ranAt === null) { if (f.pageAt === null) f.pageAt = now; f.page = V.pageOf(o.name); if (f.said === 'blocked') { f.said = null; f.words = f.kind = ''; f.waitAt = null; } } }   // (later it is a row of the conversation. One that comes behind the question of trust: that one is answered, whether it said so or not)
  else if (o.type === 'word' && o.osc === V.WORD) word(f, V.readWord(o.text), V, now);
  else if (o.type === 'word' && o.osc === V.TURN) { const t = V.turnOf(o.text); if (t) f.turn = t === 'begins'; if (t === 'ends') f.ends++; if (t) f.again = ''; }
  else if (o.type === 'line' && o.name === V.MODE.name) f.mode = V.modeOf(o.text);
  else if (o.type === 'line' && o.name === V.AGAIN.name) f.again = String(o.text || '').slice(0, 400);
  else if (o.type === 'call' || (o.type === 'call-lost' && o.name)) call(f, o, V, now);   // one that could not be taken reached us all the same
  else if (o.type === 'call-end') callEnd(f, o, now);
  else if (o.type === 'now' && Array.isArray(o.held)) { f.held = o.held.map((h) => h.id); for (const x of f.open) if (x.held && !f.held.includes(x.id)) delete x.held; }   // (what a hub that starts again finds held)
  else if (o.type === 'exit') { f.ended = true; f.open = []; f.held = []; f.waitAt = null; f.turn = null; f.again = ''; f.mode = null; }
  helpers(f, now); return f;
}

/** what they say now → { stage: 'starting' | 'page' | 'runs' | 'ended', page: which known one stands ('trust' | 'mode' | 'server'), or null, form: 'on' | 'missing' | null, calls: 'alive' | 'first' | 'none' | null, why?, says, waits, open }
 *  `why` = 'addresses' (the person's list does not name ours) | 'off' (none comes at all) | 'not-known' ·
 *  `turn` = is one open | null: not known · `sent` = our reply is on its way: for that long nothing waits. Where the word does not leave the ask behind it, the program wants its own dialog answered (`own`) */
function view(f, now) {
  const card = f.open.some((o) => o.held === true && !o.agentId);   // …another ask is held: a card stands for it. Where it asks for the very same as the one before, the program's word says nothing new, and nobody can tell whether it took our reply
  const over = (since, ms) => since !== null && now - since >= ms;
  const stage = f.ended ? 'ended' : f.ranAt !== null ? 'runs' : f.said === 'blocked' || f.pageAt !== null || over(f.movedAt ?? f.formAt, PAGE_MS) ? 'page' : 'starting';
  const form = f.formAt !== null ? 'on' : stage === 'runs' && over(f.ranAt, FORM_MS) ? 'missing' : null;
  const none = stage !== 'runs' || f.http ? null : f.listed ? 'addresses' : !f.first && over(f.ranAt, CALLS_MS) ? 'off' : f.first && (over(f.waitAt, CALLS_MS) || over(f.turnAt, TURN_MS)) ? 'not-known' : null;
  return { stage, page: stage === 'page' && f.page ? f.page : null, form, calls: f.http ? 'alive' : none ? 'none' : f.first ? 'first' : null, ...(none ? { why: none } : {}), says: f.ended ? null : f.said, turn: f.ended ? null : f.turn, ends: f.ends, again: f.ended ? '' : f.again, mode: f.mode, sent: f.sentAt !== null && !over(f.sentAt, SENT_MS), waits: f.ended ? null : f.waitAt !== null ? (f.sentAt !== null && !card && !over(f.sentAt, SENT_MS) ? null : { kind: f.kind, words: f.words, since: f.waitAt, ...(f.sentAt !== null && !card ? { own: true } : {}) }) : f.helperAt !== null ? { kind: 'helper', words: '', since: f.helperAt } : stage === 'page' && f.pageAt !== null ? { kind: 'page', words: '', since: f.pageAt } : null, open: f.open };
}
/** in how many ms the same facts may say something else, where nothing comes; null = never */
function due(f, now) {
  if (f.ended) return null;
  const ends = [f.sentAt !== null ? f.sentAt + SENT_MS : null, f.ranAt === null && f.formAt !== null ? (f.movedAt ?? f.formAt) + PAGE_MS : null, f.ranAt !== null && f.formAt === null ? f.ranAt + FORM_MS : null, f.ranAt !== null && !f.first && !f.http ? f.ranAt + CALLS_MS : null, f.turnAt !== null && !f.http ? f.turnAt + TURN_MS : null, f.waitAt !== null && f.ranAt !== null && !f.http ? f.waitAt + CALLS_MS : null].filter((t) => t !== null && t > now);
  return ends.length ? Math.min(...ends) - now : null;
}

// ── what the hub keeps of them over a restart: the facts, never a time (its clock begins anew) ──
const KEPT = ['said', 'words', 'kind', 'first', 'http', 'listed'];
const keep = (f) => ({ ...Object.fromEntries(KEPT.map((k) => [k, f[k]])), form: f.formAt !== null, ran: f.ranAt !== null, page: f.pageAt !== null, which: f.page, turn: f.turnAt !== null, waits: f.waitAt !== null, open: f.open, stood: f.stood, inTurn: f.turn, held: f.held });
/** the kept ones back; a hub that finds none begins with nothing known */
function back(kept, now) {
  const f = fresh(now); if (!plain(kept)) return f;
  for (const k of KEPT) if (typeof kept[k] === typeof f[k] || (k === 'said' && typeof kept[k] === 'string')) f[k] = kept[k];
  if (['trust', 'mode', 'server'].includes(kept.which)) f.page = kept.which; if (kept.form === true) f.formAt = now; if (kept.ran === true) f.ranAt = now; if (kept.page === true) f.pageAt = now; if (kept.turn === true) f.turnAt = now; if (kept.waits === true) f.waitAt = now;
  if (Array.isArray(kept.open)) f.open = kept.open.filter((o) => plain(o) && Number.isInteger(o.id)).slice(-OPEN_MAX); if (Number.isInteger(kept.stood)) f.stood = kept.stood;
  if (typeof kept.inTurn === 'boolean') f.turn = kept.inTurn; if (Array.isArray(kept.held)) f.held = kept.held.filter(Number.isInteger).slice(-OPEN_MAX); helpers(f, now);
  return f;
}
/** is no turn open: by the marks round one; where none ever came, by its last word */
const atRest = (f) => (f.turn === null ? ['idle', 'done', 'error'].includes(f.said) : !f.turn);
/** may a key of OURS be pressed: only where the program said that it started in that form */
const mayPress = (f) => f.formAt !== null && !f.ended;

module.exports = { fresh, tell, view, due, keep, back, asksNow, loose, atRest, mayPress, passed, SENT_MS, PAGE_MS, FORM_MS, CALLS_MS, TURN_MS };
