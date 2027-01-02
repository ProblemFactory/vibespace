'use strict';
// WHAT IS SAID BETWEEN THE PERSON AND ONE CONVERSATION (the owner, 2026-12-31: «focus在需求对话本身而不用看具体的执行过程»). PURE (CJS). A chat's cards → its turns, each with what the person typed in it, the last words that answer them, how much was done for it, and who began it.
// It is a view of the chat's own cards and keeps nothing of its own. Read by the hub for a page (src/server/private-rooms.js) and by the page itself for what comes after it (src/lib/chat-said.js), so both say the same: `take` one card, `mend` one that changed.
//
// WHAT COUNTS. What the person typed, by the tree's one verdict (./private-room.js typedOn). Several messages of theirs into one running turn are answered once, by that turn's last words, which stand below them all. A turn that somebody else began becomes the person's from the first word they write into it.
// A WORD THAT WAITS (typed while a turn runs, and held behind it) is no part of that turn: it stands by itself with what became of it (`apart`, its line's `state`, by the one table of src/queue-chips.js) until it is read. One that was read with the turn rode into it;
// one that the turn ended before is run as a turn of its own, and there the list has no card for its beginning: the first card of the program's says so (`turnStart`), and the words that nothing answered yet begin it.
// WHY A TURN ENDED, where it failed or ran into a limit (`failed`), stands under its last words in the program's own: what it had said on the way is no answer by itself.
// WORDS THAT THE AGENT MARKED FOR THE PERSON (./to-user.js; `said.to`), and what it told them by `vibespace-team report user`, are messages to them, whoever began the turn: each stands as an answer does, by its hour.
// Everything else that a turn says last, where nobody asked for it, is told, not answered (`mine` false): the page folds it, and the fold names their number alone. A command, a tool, a thought, a message between agents, a notice is no part of it in any form: of what was done only the number of steps stays, and the card at which the whole of it begins.
const { typedOn, endOf, stopRow, rowHow, saysOn, textOf, wordsOn } = require('./private-room.js');
const { mayBe } = require('./to-user.js');
const { QUEUE_CHIPS } = require('./queue-chips.js');
const { byLead } = require('./lead-answer.js');   // PURE: whose an answer to a question is
const { callKindOf } = require('./channel-touch.js');   // PURE: what a step is, by the one table of the programs' names for it

/** what became of a held word that no turn has taken: these stand by themselves; one that was sent again or taken off the page stands nowhere */
const GONE = new Set(['resent', 'dismissed']), APART = new Set(Object.keys(QUEUE_CHIPS).filter((s) => !GONE.has(s) && s !== 'steered' && s !== 'stopped'));
const TURNS_KEPT = 400;   // so many turns a running fold keeps, the newest: a talk of days stays small, for it has no card of what was done. What stands above them is folded when somebody reads it (src/server/private-rooms.js turnsLoaded)
/** a card whose words say nothing to anybody (a program that is told something and has nothing to answer writes this line itself) */
const EMPTY_RE = /^\s*(?:No response requested\.?|\(no content\))\s*$/i;

/** `fresh`: nothing was done yet since the person's last words, and no hold cut their turn, so what comes in that moment came into it (src/private-room.js turnsOf) · `n`: how many cards of the chat's list stand before the first that is taken (its cards are counted, for a turn says where in that list it begins) · `from`: from which card on every turn of the list is in it · `keep`: how many turns it keeps */
const empty = (n = 0, keep = TURNS_KEPT) => ({ turns: [], open: false, shut: false, n, from: n, keep });
/** the newest turn that runs or ran: a word that waits is none */
const last = (s) => { for (let i = s.turns.length - 1; i >= 0; i--) if (!s.turns[i].apart) return s.turns[i]; return null; };
/** what a step is: 'command' | 'helper' | 'other'. A command's follow-up (its output asked for, its end) carries no line of its own; a program whose helpers have no mark says «other» */
const kindOf = (c) => { if (c.helper === true) return 'helper'; const its = Array.isArray(c.content) && c.content[0] && c.content[0].input; return c.collapseKind === 'bash' || /^(BashOutput|KillShell|Terminal)$/.test(c.toolName || '') ? 'command' : callKindOf({ name: c.toolName || '', collapseKind: c.collapseKind || null, command: c.toolName === 'Bash' ? (its && its.command) || 'sh' : '' }); };
const turnOf = (c, at, mine, idx) => ({ id: c.id || `t${at}`, at, idx, mine, typed: [], said: null, was: null, until: null, steps: 0, tool: null, seen: at });
/** what began it, for whoever looks at the whole of it: a message of another conversation (its name), a job, a timer … */
const beganBy = (c) => (c.originKind === 'peer-message' ? { by: 'agent', name: c.peerFrom || '' } : c.originKind ? { by: c.originKind } : null);
const isResult = (c) => Array.isArray(c.content) && c.content.some((b) => b && b.type === 'tool_result');

function ends(s, at, how) { const t = s.open && last(s); if (t) { t.until = Math.max(t.seen, Math.min(at, Math.max(t.seen, at)) === at && at - t.seen < 1000 ? at : t.seen); if (how) t.stopped = true; if (!t.said && t.was) t.said = t.was; t.was = null; t.tool = null; delete t.mid; delete t.unsure; if (s.shut) t.shut = true; } s.open = s.shut = false; }
/** …by a card, and no end of it was heard. Was it in the middle of its work then, a step the last thing in it? A program ends a turn with words, or with none, never with a step: so what it said last there may be no answer yet (`half`; owedIn). Not where a reminder stands behind those words: what it does then is not the work that it was asked for */
function cutBy(s, at) { const t = s.open && last(s), half = !!t && !s.shut && !!t.said && !!t.tool && t.tool.at >= t.said.at; ends(s, at); if (half) t.half = true; }
/** …and of a turn that is read out of a file, by the last `cards` before its end */
function halfIn(cards) { for (let i = (cards || []).length - 1; i >= 0; i--) { const c = cards[i]; if (c && c.role === 'tool') return true; if (c && c.role === 'assistant' && !isThought(c)) return false; } return false; }
/** the turn goes on after all (a limit was over, a summary was made): as it stood */
function goesOn(s) { const t = s.open ? null : last(s); if (!t || t.stopped) return false; t.until = null; s.open = true; s.shut = !!t.shut; delete t.shut; delete t.half; return true; }
/** the first of the words in it that came while it ran, and of which nobody said that it took them, up to its newest → its place | -1. The word that began it is none of these, but where it was typed `into` a turn that somebody else began */
const lateIn = (t) => { const n = t && t.mine ? t.typed.length : 0, least = t && t.into ? 0 : 1; let i = n; while (i > least && t.typed[i - 1].rode) i--; return i < n ? i : -1; };
/** …which begin the turn that a card of the program's opens at `at` */
function parts(s, t, from, at) {
  const l = t.typed.splice(from); ends(s, at); if (!t.said && t.was) t.said = t.was;
  if (!t.typed.length) {   // (nobody of the person's began that turn: it went on as if nothing had been typed, and its last words are told, no answer)
    s.turns.splice(s.turns.indexOf(t), 1); const its = last(s); if (its && !its.mine) { if (t.said) its.said = t.said; its.until = t.until; its.seen = t.seen; its.steps += t.steps; if (t.hands) its.hands = [...(its.hands || []), ...t.hands]; } }
  const n = begins(s, { ...turnOf({ id: l[0].card }, l[0].at, true, l[0].idx), typed: l }); n.seen = at; return n;
}
function begins(s, t) { s.turns.push(t); if (s.turns.length > s.keep) { s.turns.shift(); s.from = s.turns[0].idx; } s.open = true; s.shut = false; return t; }

/** the person's stop, told by a row alone (src/private-room.js stopRow) → did it change anything? `told`: the program's own line told it already, and the row is that one's, also where the next words stand between the two. The hub may have heard first that the turn is over, a moment before (`overAt`, by its clock): then that one was stopped. Long behind it the row is of a turn that the program began by itself and of which no card had come, and the answer above it stands whole */
const ROW_MS = 10e3;
function stops(s, at) { if (s.told) { s.told = false; return false; } const t = last(s); if (!t || t.stopped) return false; if (s.open) ends(s, at, true); else if (Math.abs(at - s.overAt) < ROW_MS) t.stopped = true; else return false; return true; }
/** ONE MORE CARD of the chat, in its order → did anything of the talk change? */
function take(s, c) {
  s.n++; const at = Number(c && c.ts); if (!c || !Number.isFinite(at) || c.rewound) return false;
  if (c.role === 'user') {
    if (!c.content || isResult(c)) return false;
    const typed = typedOn(c), st = c.queueState, rides = st !== null && c.turnStart !== true && (c.midTurn === true || c.turnStart === false);   // (null: it was held, and the wrapper says that it ran as a turn of its own)
    if (typed && GONE.has(st)) return false;
    if (typed && APART.has(st)) { const t = turnOf(c, at, true, s.n - 1); t.apart = true; t.typed.push({ at, card: c.id || null, ...typed, ...quoteOf(typed), ...(st === 'read' ? {} : { state: st }) }); s.turns.push(t); return true; }
    if (typed) {
      const was = last(s), held = st === null && c.turnStart !== true; if (held && was && was.held) goesOn(s);   // (held ones that are handed over together are one turn)
      let t = s.open && was.mine && (rides || (held && was.held)) ? was : null; if (!t) { ends(s, at); t = begins(s, turnOf(c, at, true, s.n - 1)); if (held) t.held = true; if (rides) t.into = true; }   // (…what was done and told in it before that word is no part of the answer, and stands as what was told)
      if (t.said) { t.was = t.said; (t.mid = t.mid || []).push(t.said); t.said = null; }   // (words that came before it do not answer it: they stay in sight while the turn runs, and give way to its last words; where nothing follows they are the turn's last all the same)
      t.typed.push({ at, card: c.id || null, idx: s.n - 1, ...(rides && c.midTurn === true && st === undefined ? { rode: true } : {}), ...typed, ...quoteOf(typed) }); t.seen = at; s.shut = false; s.fresh = true; return true;
    }
    const how = endOf(c); if (how === 'rode') return false; if (how === 'no') return goesOn(s); if (how === 'words') { if (s.open && last(s).said) s.shut = true; return false; }
    if (how === 'stopped' || how === 'held') { const was = s.open; ends(s, at, how === 'stopped'); s.told = how === 'stopped'; return was; }
    if (s.open && (rides || s.fresh)) return false; cutBy(s, at); const t = begins(s, turnOf(c, at, false, s.n - 1)), by = beganBy(c); if (by) t.by = by; return true;
  }
  if (stopRow(c)) return stops(s, at);
  if (c.role === 'system') { const f = failedOn(c); if (f) return fails(s, f); const b = Array.isArray(c.content) ? c.content[0] : null, t = s.open ? last(s) : null; if (b && b.heldCut) s.fresh = false; if (!b || b.type !== 'artifact' || b.kind === 'code' || !t) return false; t.hands = [...(t.hands || []).filter((x) => x.key !== b.key), handOf(b)]; return true; }
  if (c.role !== 'assistant' && c.role !== 'tool') return false; s.fresh = false; s.told = false;
  if (c.turnStart === true) { const was = last(s), k = lateIn(was); if (was && was.held) goesOn(s); else if (k >= 0) parts(s, was, k, at); else cutBy(s, at); }   // (`held`: the word that waited stands in front of it, and this is its turn)
  const t = s.open ? last(s) : begins(s, { ...turnOf(c, at, false, s.n - 1), headless: true }); t.seen = Math.max(t.seen, at); delete t.held; delete t.failed;   // (…the program tried again, and goes on)
  if (c.role === 'assistant' && c.status === 'streaming' && isThought(c)) t.thinks = c.id || true; else delete t.thinks;
  if (c.role === 'tool') { t.steps++; t.tool = { name: c.toolName || '', kind: kindOf(c), card: c.id || null, at, done: isDone(c) }; answered(t, c); return true; }
  return words(s, t, c);
}
/** WHY A TURN ENDED, by the row that a program's reader writes for it (`row`, which src/lib/notice-words.js rowWords puts in the page's language) → { at, card, text, row } | null. A hook that failed, a note, a goal that was refused end no turn, and «interrupted» is the person's own stop */
const ENDED = new Set(['error', 'failed', 'refused', 'max-tokens', 'max-requests', 'stopped', 'max-turns', 'budget']), WHY_MAX = 4000;
function failedOn(c) { const b = Array.isArray(c.content) ? c.content[0] : null, row = b && b.type === 'system_info' ? b.row : null; return row && ENDED.has(row.code) ? { at: Number(c.ts), card: c.id || null, text: String(b.text || '').slice(0, WHY_MAX), row } : null; }
/** …laid on the turn above it, which is where the chat's own list has it. Claude says a limit as its last words too: once is enough */
const saysIt = (f, said) => !!said && !!said.text && f.text.endsWith(said.text);
function fails(s, f) { const t = last(s); if (!t || t.stopped || saysIt(f, t.said)) return false; t.failed = f; s.fresh = false; if (s.open) t.seen = Math.max(t.seen, f.at); return true; }
/** …AND OF A TURN THAT IS READ OUT OF A FILE: the last `cards` before its end, and the words it `said` last → the same | null. Such a row behind which nothing was done any more */
function whyIn(cards, said) { for (let i = (cards || []).length - 1; i >= 0; i--) { const c = cards[i], f = c && c.role === 'system' && !c.rewound ? failedOn(c) : null; if (f) return saysIt(f, said) ? null : { ...f, card: null }; if (c && (c.role === 'assistant' || c.role === 'tool' || c.status === 'interrupted')) return null; } return null; }
/** …or that the person stopped it, where its program writes no line of that: the same last cards */
function stoppedIn(cards) { for (let i = (cards || []).length - 1; i >= 0; i--) { const c = cards[i]; if (stopRow(c)) return true; if (c && c.role !== 'system') return false; } return false; }
/** …AND OF ONE THAT WAS LEFT OPEN: its program went in the middle of it, or the hub did and the program with it, and no card says so. `lefts`: [{ at: when it began, till: when that was known, next?: when its conversation's next turn began }], by the
 *  hub's log of turns (src/server/turn-log.js leftOpen), the oldest first → `turns`, each of those with such a row. None that went on behind it (it said or did more, or a continue took it up), that the person stopped, or that says why it ended */
const LEFT_TEXT = 'This turn did not end normally', STAMP_MS = 2e3;   // (the log has the program's stamp of the turn's first record, a talk that of the person's line: a moment apart)
function leftIn(turns, lefts) {
  if (!lefts || !lefts.length) return turns; const its = new Map();
  for (const l of lefts) {
    let t = null; for (const x of turns) if (!x.apart && !x.report && x.at <= l.at + STAMP_MS && (!t || x.at >= t.at)) t = x; if (!t) continue; const open = t.until === null || t.until === undefined, bare2 = !t.said && !(t.steps > 0);
    if (!open && !t.noEnd && !bare2 && l.at > t.until + STAMP_MS) continue;   // (that one was over by then: the turn that was left is not among these)
    its.set(t, l); if (t.stopped || t.failed || (t.said && t.said.at > l.till) || t.seen > l.till || (l.next !== undefined && (open || l.next < t.until - STAMP_MS))) its.delete(t);
  }
  return its.size ? turns.map((t) => (its.has(t) ? { ...t, failed: { at: Math.max(t.at, its.get(t).at), card: null, text: LEFT_TEXT, row: { code: 'left-open' } } } : t)) : turns;
}
/** …a file, a picture, a page: what a press on it needs (src/artifacts.js) */
const HAND = ['type', 'key', 'host', 'path', 'name', 'title', 'kind', 'dk', 'url', 'pageId', 'designId'], handOf = (b) => Object.fromEntries(HAND.filter((k) => b[k] !== undefined).map((k) => [k, b[k]]));
const isThought = (c) => Array.isArray(c.content) && !!c.content[0] && c.content[0].type === 'thinking';
const isDone = (c) => !(c.status === 'pending' || c.toolStatus === 'pending' || c.toolStatus === 'running');
/** (`unsure`: the card whose first letters may yet become the mark, or that has none so far. It says nothing until that is known, and what was said before it stands meanwhile) */
function words(s, t, c) {
  const writes = c.status === 'streaming'; if (s.shut || !(saysOn(c) || (writes && saysOn({ ...c, status: 'complete' })))) return false; const w = wordsOn(c); if (writes && (!w.text || mayBe(textOf(c)))) { t.unsure = c.id; return false; } delete t.unsure; if (!w.text || EMPTY_RE.test(w.text)) return false;
  t.said = { at: Number(c.ts), card: c.id || null, ...w, ...(writes ? { writes: true } : {}) }; return true;
}
/** A QUESTION OF THE PROGRAM'S OWN (a tool of it that asks the person; an approval of a step is none) is said as whoever answered it said it: → [{ at, card, n, quote: the question, text: the answer }] | null. One that waits still, or ended without an answer, has no words yet: the page draws its card meanwhile (src/server/team-said.js asksOf).
 *  The answers stand on the card, or, read from a file, in the words that the program was told with them. One that whoever leads its team gave says so in itself (`lead`: its name): it is nobody's word of the person's */
function answersOn(c) {
  const p = c.permission || {}, b = (Array.isArray(c.content) && c.content[0]) || {}, qs = p.kind === 'user_input' ? p.questions : c.toolName === 'AskUserQuestion' && b.input ? b.input.questions : null; if (!Array.isArray(qs) || (p.kind && p.resolved !== 'allowed')) return null;
  const given = p.selectedAnswers || p.answers || null, out = typeof b.output === 'string' ? b.output : '', at = Number(b.resultAt) || Number(c.ts);
  const l = qs.map((q, n) => ({ at, card: c.id || null, n, quote: String((q && q.question) || ''), text: given ? wordsOf(given[q.question] !== undefined ? given[q.question] : given[q.id]) : toldOf(out, q && q.question) })).filter((x) => x.quote && x.text).map((x) => { const its = byLead(x.text); return its ? { ...x, text: its.text, lead: its.name } : x; }); return l.length ? l : null;
}
const wordsOf = (a) => (a && Array.isArray(a.answers) ? a.answers : [a]).flat().filter((x) => typeof x === 'string' && x.trim()).join(', ').trim();
const toldOf = (out, q) => { const k = `"${q}"="`, i = q ? out.indexOf(k) : -1, m = i < 0 ? null : /^([\s\S]*?)"(?=[,.\s]|$)/.exec(out.slice(i + k.length)); return m ? m[1].trim() : ''; };
/** …laid on the turn it was asked in → is it another word than before? */
function answered(t, c) { const l = answersOn(c), was = (t.asked || []).filter((x) => x.card === c.id); if (!l || JSON.stringify(l) === JSON.stringify(was)) return false; t.asked = [...(t.asked || []).filter((x) => x.card !== c.id), ...l]; return true; }

/** A CARD CHANGED (its words grew, its command ended): `c` as it is now → did anything of the talk change? */
function mend(s, c) {
  const t = last(s); if (!c || !t) return false; const now = c.role === 'tool' && answered(s.turns.filter((x) => !x.apart && x.at <= Number(c.ts)).pop() || t, c); if (t.tool && t.tool.card === c.id) { const is = isDone(c); if (is === t.tool.done) return now; t.tool.done = is; return true; }
  if (t.thinks && t.thinks === c.id && c.status !== 'streaming') { delete t.thinks; return true; }
  if (c.role !== 'assistant') return now; const it = s.turns.find((x) => x.said && x.said.card === c.id); if (it) { const was = it.said.text, w = !!it.said.writes; const has = wordsOn(c); if (has.text) it.said = { ...it.said, ...has }; if (c.status !== 'streaming') delete it.said.writes; return was !== it.said.text || w !== !!it.said.writes; }
  const way = (t.mid || []).find((x) => x.card === c.id); if (way) { const has = wordsOn(c), grew = !!has.text && has.text !== way.text; if (grew) Object.assign(way, has); if (c.status !== 'streaming') delete way.writes; return now || grew; }   // (what it said on the way, before the person's next words: a card that changes later does not make it the answer to them, and it would stand twice)
  return s.open && Number(c.ts) >= t.at && (!t.said || t.unsure === c.id) ? words(s, t, c) : false;
}
/** WHAT A LIST THAT BEGINS IN THE MIDDLE HAS OF THE TURN THAT RAN THEN → [] | that turn, without its beginning, and the one that the person typed into it: its file has both whole */
function headOf(s) { const i = s.turns.findIndex((t) => !t.apart), t = s.turns[i]; if (!t || t.by || (t.typed.length && !t.into)) return []; const n = t.typed.length ? null : s.turns.slice(i + 1).find((x) => !x.apart); return n && n.into ? [t, n] : [t]; }
/** ONE TURN HAS TWO NAMES: in a chat's list that of its card, in its file that of its line (`l…`). Which of `list` is `t`? The one that has a line of the person's in common with it, or, where nobody of the person's began it, the same last words, at the same time (the two clocks are not one); of several the nearest → it | null */
const TWIN_MS = 2 * 60e3, inFile = (t) => /^l\d/.test(t.id);
/** the same words, also where one of the two is as long as a page lets it be (src/room-owed.js clipped: cut, and a sign behind it) */
const sameWords = (a, b) => a.text === b.text || [[a, b], [b, a]].some(([x, y]) => !!x.cut && typeof y.text === 'string' && y.text.startsWith(x.text.slice(0, -1)));
function twinOf(list, t) {
  const words = (x) => (x.typed.length ? x.typed : x.said ? [x.said] : []), far = (x) => Math.min(Infinity, ...words(x).flatMap((a) => words(t).filter((b) => sameWords(a, b)).map((b) => Math.abs(a.at - b.at))));
  return list.filter((x) => x.mine === t.mine && !x.report === !t.report).map((x) => [x, far(x)]).filter(([, d]) => d < TWIN_MS).sort((a, b) => a[1] - b[1]).map(([x]) => x)[0] || null;
}
/** …and `t` as it stands in place of the file's own, `its`: a turn that was typed `into` one of the person's begins with what the file alone has, the lines before it. Everything else is the list's, which is the newer. (Where somebody else began the turn, the file's begins with that very line and has nothing more) */
function joined(its, t) {
  if (!its || !t.into || !t.typed.length || !inFile(its)) return t; const far = its.typed.map((x) => (sameWords(x, t.typed[0]) ? Math.abs(x.at - t.typed[0].at) : Infinity)), i = far.indexOf(Math.min(...far));
  return i > 0 ? { ...t, id: its.id, at: its.at, line: its.line, typed: [...its.typed.slice(0, i), ...t.typed] } : t;
}
/** EVERY LINE STANDS ONCE, WHICHEVER TURN IT IS SAID TO BE OF (the owner, 2027-01-02: a question and its whole answer stood there twice, until the page was loaded again). To which turn a line belongs is the newest word about it, and that word changes: one that was typed while a turn ran is a part of it, and a moment later the beginning of the next; a list that is made anew begins its turns elsewhere. So whoever holds turns
 *  and hears of some again goes by the lines, and not by the names of the turns. `held`, and `next`: some turns as they are now → { turns: both, the oldest first, moved: a line went from one turn to another, so how the one it was taken from stands now is to be asked }.
 *  `page`: `next` is all there is from its first turn on, up to `before`; `whole` false: as far as it could be read · `since`: …as of when it was asked for: of what was heard of later (`heard` of a turn) what was heard stands · `list`: the chat's own list is known, so each word that waits is among `next`. `from` of a turn: the list whose names it and its cards bear */
function laid(held, next, { page = false, before = null, whole = true, since = Infinity, list = true } = {}) {
  const ids = new Set(next.map((t) => t.id)), lo = Math.min(Infinity, ...next.map((t) => t.at)), low = Math.min(Infinity, ...next.filter((t) => !t.apart && Number.isInteger(t.idx)).map((t) => t.idx)), lists = new Set(next.map((t) => t.from)), late = page ? held.filter((t) => t.heard > since) : []; let moved = false;
  const stays = (t) => { if (late.includes(t) || ids.has(t.id)) return false; if (page) return !whole || (t.apart && !list) || t.at < lo || t.at >= (before || Infinity); if (t.apart && list) return false; const gone = !t.apart && !t.report && !inFile(t) && t.idx >= low && lists.has(t.from); if (gone) moved = true; return !gone; };   // (`gone`: the newest turns of its list were told, and it is none of them any more)
  /** some turns without the lines that `by` has → [they, `by` with those that only a file's turn has]. `all`: compared with every turn that was told, also with those that go for another reason: where the one that a new line is the same as is not there, that line took the same words of a little earlier («go on», and «go on» once more) */
  const without = (turns, by, all) => {
    const its = taken(by, all), now = new Map(by.map((t) => [t, t])), met = new Set(), out = []; if (!its.size) return [turns, by];
    for (const t of turns) {
      const typed = t.typed.filter((x) => !its.has(x)), lost = its.has(t.said), one = linesIn(t).map(([, x]) => its.get(x)).find(Boolean); if (!one) { out.push(t); continue; }
      const both = now.get(one) === one ? joined(t, one) : one; if (both !== one) { now.set(one, both); continue; }
      if (met.has(one) || names(t) === names(one)) moved = true; met.add(one); if (t.typed.length ? !typed.length : lost) continue; moved = true; out.push({ ...t, typed, ...(t.mid ? { mid: t.mid.filter((x) => !its.has(x)) } : {}), ...(lost ? { said: null, until: null } : {}) });
    }
    return [out, by.map((t) => now.get(t))];
  };
  const [stand, last] = without(next.filter((t) => !late.some((x) => x.id === t.id)), late, next), [rest, now] = without(held.filter(stays), [...last, ...stand], held); return { turns: [...rest, ...now].sort((a, b) => a.at - b.at), moved };
}
/** whose names a turn and its cards bear: its file's, or one list's · and its lines → [the turn, the line, is it the person's?, those names]: what they typed, what it said last, and on the way */
const names = (t) => (inFile(t) ? '' : t.from || '-'), SAID_MS = 10e3;
const linesIn = (t) => { const n = names(t); return t.report ? [] : [...t.typed.map((x) => [t, x, true, n]), ...[t.said, ...(t.mid || [])].filter(Boolean).map((x) => [t, x, false, n])]; };
/** WHICH LINES OF `turns` ARE `by`'S AS WELL → the line → whose it is. By its card (a program may name its cards by their number: in another list the same name is the same card only at the same time); or, where the two bear other names, by the same words at the same time, the nearest first and each of them once: the same words may be said again a little later */
function taken(by, turns) {
  const its = by.flatMap(linesIn), out = new Map(), used = new Set(), near = [];
  for (const [t, x, mine, whose] of turns.flatMap(linesIn)) for (const [u, y, typed, other] of its) { if (mine !== typed) continue; if (x.card && x.card === y.card && (whose === other || Math.abs(x.at - y.at) < TWIN_MS)) { out.set(x, u); if (sameWords(x, y)) used.add(y); continue; } const far = whose !== other && sameWords(x, y) ? Math.abs(x.at - y.at) : Infinity; if (far < (mine || !(t.mine || u.mine) ? TWIN_MS : SAID_MS)) near.push([far, x, y, u]); }
  for (const [, x, y, u] of near.sort((a, b) => a[0] - b[0])) if (!out.has(x) && !used.has(y)) { out.set(x, u); used.add(y); } return out;
}
/** THE TURN IS OVER, by the hub's word */
function over(s, at, heard = null) { if (!s.open) return false; ends(s, at); s.overAt = heard; return true; }
/** words that begin with a quote of what somebody said (a press on a message among the members puts it there) → { quote, text } | {}. ONE WAY TO READ A LINE: with «> ?» in front of «.*» the space belonged to either, and a paste of thirty quoted lines with no empty line behind them was tried a thousand million ways, on the hub */
function quoteOf({ text, quote }) { const m = !quote && /^((?:>.*\n)+)\n([\s\S]+)$/.exec(text || ''); return m ? { quote: m[1].replace(/^> ?/gm, '').trim(), text: m[2].trim() } : {}; }
/** DOES A TURN OF ITS OWN BEGIN WITH THIS CARD, whatever ran before it? There a list may be taken up, and every turn from it on is whole. In doubt it does not: one further back is as good */
function beginsOn(c) { return !!c && c.role === 'user' && !c.rewound && !!c.content && !isResult(c) && Number.isFinite(Number(c.ts)) && c.queueState === undefined && c.midTurn !== true && c.turnStart !== false && (!!typedOn(c) || !['no', 'rode', 'words', 'stopped', 'held'].includes(endOf(c))); }
/** …the place of the nearest such card at or before `i` (none: the list's beginning), and of the nearest at or behind it (none: its end) */
function startOf(cards, i) { for (; i > 0; i--) if (beginsOn(cards[i])) return i; return 0; }
function nextOf(cards, i) { while (i < cards.length && !beginsOn(cards[i])) i++; return i; }
/** a whole list at once */
function of(cards, from = 0, keep = TURNS_KEPT) { const s = empty(from, keep); for (const c of cards || []) take(s, c); return s; }

/** THE SAME OF A FILE, by its map of turns (src/transcript-service.js fullTurnmap with `talk`: a row for each card in a person's place) → its turns, the newest first, between `since` and `before`: [{ line, at, mine, typed: [the lines of what the person may have typed], until, ends: [the lines at which its words may end, in the order they are looked for], stopped? }].
 *  The rules are take's own. `total`: the file's lines */
function turnsIn(rows, { total, since = 0, before = Infinity } = {}) {
  const out = []; let open = null; const end = (r, how) => { if (open) { open.ends.push(r ? r.line : total); open.until = r ? Number(r.ts) || open.at : Infinity; if (how) open.stopped = true; } open = null; };
  const begin = (r, mine) => out.push(open = { line: r.line, at: Number(r.ts) || 0, mine, typed: mine ? [r.line] : [], until: Infinity, ends: [] });
  for (const r of rows || []) {
    const how = rowHow(r);
    if (how === 'typed') { if (open && open.mine && r.mid) { open.typed.push(r.line); open.ends = []; } else { end(r); begin(r, true); } }
    else if (how === 'words') { if (open) open.ends.push(r.line); } else if (how === 'stopped') end(r, true); else if (how !== 'no' && !(open && r.mid)) { end(r); begin(r, false); }
  }
  end(null); return out.filter((t) => t.at >= since && t.at < before).reverse();
}
/** ONE MESSAGE TO SEVERAL stands in the chat of each of them. `sends`: those this hub knows ([{ id, at, text, to, off }], the newest it sent), and what a page finds by itself: the same words at the same time in two chats of the team → the turns, each such line with its `talk` */
const SAME_MS = 20e3, SENT_MS = 30 * 60e3, SENT_FOR_MS = 10 * 60e3;   // …and how much later than it was sent such a line may stand: whoever is stopped is started first
/** …what of `sends` stands in no chat yet, of the last minutes: it was sent, and whoever it went to is started, or has not written it down */
const onItsWay = (turns, sends, now) => { const there = new Set(turns.flatMap((t) => t.typed.map((x) => x.talk && x.talk.id))); return sends.filter((s) => s.to.length && !there.has(s.id) && now - s.at < SENT_FOR_MS); };
const bare = (text) => quoteOf({ text }).text || text;
function withSends(turns, sends = []) {
  const lines = []; for (const t of turns) if (t.mine) for (const x of t.typed) { delete x.talk; lines.push([x, t.who]); }
  // (the newest first, and of each of them one line for one message: the same words may be sent again)
  for (const s of [...sends].sort((a, b) => b.at - a.at)) for (const who of s.to) { const its = { text: bare(s.text) }; const l = lines.filter(([x, w]) => w === who && !x.talk && sameWords(x, its) && x.at >= s.at - 2e3 && x.at < s.at + SENT_MS).sort((a, b) => a[0].at - b[0].at)[0]; if (l) l[0].talk = { id: s.id, to: s.to, off: s.off || [] }; }
  const by = new Map(); for (const [x, who] of lines) if (!x.talk && x.text) { const l = by.get(x.text); if (l) l.push([x, who]); else by.set(x.text, [[x, who]]); }
  for (const l of by.values()) { l.sort((a, b) => a[0].at - b[0].at); for (let i = 0; i < l.length;) { const same = []; for (const y of l.slice(i)) if (y[0].at - l[i][0].at < SAME_MS && !same.some((z) => z[1] === y[1])) same.push(y); else break; if (same.length > 1) { const talk = { id: `${l[i][0].at.toString(36)}`, to: same.map((y) => y[1]), off: [] }; for (const y of same) y[0].talk = talk; } i += same.length; } }
  return turns;
}

/** WHAT ONE OF THEM TOLD THE PERSON BY ITSELF (`vibespace-team report user`): a line of its own small group, in the form of a turn of nobody's asking */
const reportOf = (r) => ({ id: `r:${r.id}`, at: Number(r.at), mine: false, report: true, typed: [], said: { at: Number(r.at), card: null, text: r.text || '' }, until: Number(r.at), steps: 0, ...(r.clearedAt ? { cleared: true } : {}), ...(r.raw && Array.isArray(r.raw.filePaths) && r.raw.filePaths.length ? { hands: r.raw.filePaths.map((p) => ({ type: 'artifact', key: `${r.raw.host || ''}:${p}`, host: r.raw.host || '', path: p, name: String(p).split('/').pop() })) } : {}) });

/** did the agent say itself that the last words of this turn are for the person, though somebody else began it? */
const isFor = (t) => !t.mine && !!t.said && t.said.to === true, flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();

/** A QUESTION WITH NO ANSWER UNDER IT IS OWED ONE (主开发 r19944). A card in a person's place ended their turn before it had said anything, or in the middle of its work (`half`), and whether that card began a turn of its own or came into theirs is told by the program's list, which has been wrong in ways that nobody had thought of (row B-c171). So what the same conversation says last next
 *  is shown to them as well, whoever began that turn: at the worst one message more than they asked for, and never a question that stands there with nothing. Not of one that they stopped, that failed, or that is still at work, or in which they answered a question of its program's themselves (what whoever leads its team answered there is nothing said to them); only until a turn ended with words, and of several that were cut off one after the other the last one alone; and where the next thing said is for them already (a report, words with the mark) that is it. What is known to be no answer stays where it was: what a hook or a job made it say behind one.
 *  `turns`: of one conversation or of several (`who`) → the question → the turn whose last words are shown for it */
function owedIn(turns) {
  const out = new Map(), open = new Map();
  const saidAt = (t) => (t.mine ? t.at : (t.said || t.failed || t).at);
  for (const t of [...(turns || [])].sort((a, b) => saidAt(a) - saidAt(b))) {
    if (t.apart) continue; const q = open.get(t.who); if (t.mine) { if ((!t.said || t.half) && !(t.mid || []).length && !(t.asked || []).some((x) => !x.lead) && t.until !== null && !t.stopped && !t.failed) open.set(t.who, t); else open.delete(t.who); continue; } if (!q || !(t.said || t.failed)) continue; if (!t.half || isFor(t) || t.report) open.delete(t.who); if (t.said) out.set(q, t);
  }
  return out;
}
/** …and is that what the turn that ended last came to, in a chat's list by `until`? → the question with those words as its own, as src/private-room.js lastTurn has a turn | null. It is news in that talk as an answer is (src/server/room-answers.js).
 *  `ended`: when the turn before that one was heard to end, which no card says */
function lastOwed(cards, { until = Infinity, ended = 0, most = 4000 } = {}) {
  const list = Array.isArray(cards) ? cards : [], by = (c) => !(Number(c && c.ts) > until); let i = list.length - 1; for (let n = 0; i >= 0 && !(by(list[i]) && typedOn(list[i])); i--) if (++n >= most) return null; if (i < 0) return null;
  const turns = of(list.slice(i).filter(by)).turns.filter((t) => !t.apart), t = last({ turns }); for (const [n, x] of turns.entries()) if (x.half && ended >= x.seen && !(turns[n + 1] && turns[n + 1].at <= ended)) delete x.half; const q = [...owedIn(turns)].find(([, x]) => x === t); return q ? { at: q[0].at, card: q[0].typed[0].card || null, text: q[0].typed[0].text, said: { text: t.said.text, at: t.said.at, card: t.said.card }, until: Infinity } : null;
}

/** THE LINES OF THE TALK, the oldest first, from the turns of whoever is in it (`who`: whose; one conversation, or a whole team) and what they ask the person (`asks`: [{ id, at, open }]):
 *  { k: 'typed', id, at, turn, line, to? }, an answer of theirs to a question of the program's own too · { k: 'led', id, at, turn, line: { quote, text, lead } } that answer where whoever leads its team gave it · { k: 'answer', id, at, turn, said?: words on the way, of a turn that runs }, which is every message to the person: an answer, what an agent marked for them, what it reported to them · { k: 'answers', id, at, of, items: [turn, …] } who answers a message that went to several, in one, in the order it was written to them (`one`: the talk is of one of them alone, and shows its own answer) · `sent`: messages that stand in no chat yet (onItsWay) · `owes`: owedIn's, of all the turns there are, where `turns` are some of them · `posts`: what was said between them and the team in its room (src/server/team-said.js postsOf) · { k: 'ask', id, at, ask }, but for one whose answer stands here and carries it ·
 *  { k: 'told', id, at, items: [{ id, at, text, turn }] } what was told unasked between two of the others, in one */
function linesOf(turns, asks = [], { one = false, posts = [], sent = [], owes = owedIn(turns) } = {}) {
  const paid = new Set(owes.values()), inMany = new Set();   // the turns whose words are shown for a question · …in the line of answers to a message that went to several
  const all = [], several = new Map(), reports = (turns || []).filter((t) => t.report), its = new Map();   // the message to several → its line of answers · a report to the person → the turn it was made in
  for (const r of reports) { const t = turns.find((x) => !x.report && !x.apart && x.who === r.who && x.at <= r.at && (x.until === null || r.at <= x.until + 1e3)); if (t) { const l = its.get(t); if (l) l.push(r); else its.set(t, [r]); } }
  const twice = new Set([...its].flatMap(([t, l]) => (t.mine || isFor(t) ? l.filter((r) => t.said && flat(r.said.text) === flat(t.said.text)) : t.failed ? [] : [t])));   // (the same words are not said twice; and where the turn was for somebody else, and reported to the person, its own last words tell them nothing more)
  for (const t of turns || []) {
    if (twice.has(t) && !paid.has(t)) continue; for (const x of t.asked || []) all.push({ k: x.lead ? 'led' : 'typed', id: `d:${x.card}:${x.n}`, at: x.at, turn: t, line: x });   // (their answer, under the question; `led`: whoever leads its team gave it)
    const theirs = (t.asked || []).filter((x) => !x.lead).pop(); if (!t.mine && theirs && t.said && t.said.at >= theirs.at) { all.push({ k: 'answer', id: `a:${t.id}`, at: t.said.at, turn: t }); continue; }   // (…and what is said behind it is said to them, whoever began the turn)
    if (t.report || isFor(t) || paid.has(t)) { if (!inMany.has(t)) all.push({ k: 'answer', id: `a:${t.id}`, at: t.said.at, turn: t }); continue; }
    if (!t.mine) { const w = t.said || (t.until !== null && t.failed); if (w) all.push({ k: 'told', at: w.at, item: { id: w.card || t.id, at: w.at, text: t.said ? t.said.text : '', turn: t } }); continue; }   // (one that failed before a word is told as well: whoever reads here would take it for one that rests)
    let many = null;
    for (const [i, x] of t.typed.entries()) {
      const k = !one && x.talk && x.talk.to.length > 1 ? x.talk.id : null; many = k; if (k && several.has(k)) continue;
      all.push({ k: 'typed', id: k ? `m:${k}` : x.card || `${t.id}:${i}`, at: x.at, turn: t, line: x, ...(x.talk ? { to: x.talk.to } : {}) }); if (k) { const a = { k: 'answers', id: `n:${k}`, at: x.at, of: x.talk, items: [] }; several.set(k, a); all.push(a); }
    }
    for (const w of t.mid || []) all.push({ k: 'answer', id: `w:${w.card || w.at}`, at: w.at, turn: t, said: w });
    const for1 = owes.get(t); if (many) { several.get(many).items.push(for1 || t); if (for1) inMany.add(for1); continue; }   // (whatever they are asked last is what their last words answer)
    if (t.said || (t.until !== null && !for1)) all.push({ k: 'answer', id: `a:${t.id}`, at: t.said ? Math.max(t.said.at, t.typed[t.typed.length - 1].at) : t.until, turn: t });
  }
  for (const p of posts) all.push(p.who ? { k: 'answer', id: `g:${p.id}`, at: p.at, turn: { id: `g:${p.id}`, at: p.at, who: p.who, mine: true, typed: [], said: { at: p.at, card: null, text: p.text }, until: null, steps: 0 } } : { k: 'typed', id: `g:${p.id}`, at: p.at, turn: { who: null }, line: { at: p.at, text: p.text }, to: p.to });
  for (const s of sent) { const q = quoteOf({ text: s.text }), many = s.to.length > 1; all.push({ k: 'typed', id: `m:${s.id}`, at: s.at, turn: { who: many ? null : s.to[0] }, line: { at: s.at, text: s.text, ...q, sent: true }, to: s.to }); if (many) all.push({ k: 'answers', id: `n:${s.id}`, at: s.at, of: { id: s.id, to: s.to, off: s.off || [] }, items: [] }); }
  for (const a of several.values()) a.items.sort((x, y) => a.of.to.indexOf(x.who) - a.of.to.indexOf(y.who));
  const here = new Set(all.filter((x) => x.k === 'typed' && x.line.ask).map((x) => x.line.ask));
  for (const a of asks) if (a.open || !here.has(a.id)) all.push({ k: 'ask', id: `q:${a.id}`, at: a.at, ask: a });
  const sorted = all.map((x, i) => [x, i]).sort((a, b) => a[0].at - b[0].at || a[1] - b[1]).map(([x]) => x), out = [];
  for (const x of sorted) { if (x.k !== 'told') { out.push(x); continue; } const p = out[out.length - 1]; if (p && p.k === 'told') { p.items.push(x.item); p.at = x.item.at; } else out.push({ k: 'told', id: `p:${x.item.id}`, at: x.at, items: [x.item] }); }
  return out;
}
/** the first line of some words, bare, for a fold's one line */
const firstLine = (text, most = 120) => { const l = String(text || '').split('\n').map((x) => x.replace(/^[\s>#*+-]+|[*_`]{1,3}/g, '').trim()).find(Boolean) || ''; return l.length > most ? `${l.slice(0, most - 1)}…` : l; };

/** ALL THAT A STEP WOULD DO, as text, for whoever is asked to allow it: the command, the file with what goes and what comes, the plan, else each thing that the tool is handed by its name. Nothing is cut: a yes is a yes to all of it */
function requestOf(p) {
  const i = (p && p.input) || {}, s = (v) => (typeof v === 'string' ? v : JSON.stringify(v, null, 2)), rows = (o, not = []) => Object.entries(o).filter(([k, v]) => !not.includes(k) && v !== undefined && v !== null && v !== '').map(([k, v]) => `${k}: ${s(v)}`), signed = (sign, v) => s(v).split('\n').map((l) => `${sign} ${l}`).join('\n');
  const change = (e) => [e.old_string ? signed('-', e.old_string) : '', e.new_string ? signed('+', e.new_string) : '', ...rows(e, ['old_string', 'new_string'])].filter(Boolean).join('\n'), join = (...l) => l.flat().filter(Boolean).join('\n');
  if (i.command) return join(Array.isArray(i.command) ? i.command.join(' ') : s(i.command), rows(i, ['command'])); if (typeof i.plan === 'string') return join(i.plan, rows(i, ['plan'])); if (typeof i.patch === 'string' && i.patch) { const there = (l) => Array.isArray(l) && l.every((f) => typeof f === 'string' && i.patch.includes(f)), of = { files: i.files, file_path: [i.file_path], changes: Array.isArray(i.changes) && i.changes.map((c) => c && c.path) }; return join(i.patch, rows(i, ['patch', ...Object.keys(of).filter((k) => there(of[k]))])); }   // (which files is left out only where the patch itself names them)
  const at = i.file_path || i.notebook_path; if (at && (i.old_string !== undefined || i.new_string !== undefined)) { const { old_string, new_string, ...rest } = i; return join(at, change({ old_string, new_string }), rows(rest, ['file_path', 'notebook_path'])); }
  if (at && Array.isArray(i.edits)) return join(at, i.edits.map((e) => change(e || {})), rows(i, ['file_path', 'notebook_path', 'edits'])); if (at && typeof i.content === 'string') return join(at, signed('+', i.content), rows(i, ['file_path', 'notebook_path', 'content'])); return rows(i).join('\n');
}

/** WHAT GOES ON NOW, at the talk's foot → { does: 'writes' | 'runs' a command | 'works': any other step, as reading or changing a file | 'helpers' | 'thinks' | 'on': it works, and what at cannot be seen | 'you' | 'rests', since }. `works`: does a turn run, by the hub's word · `asks`: the open questions to the person · `waits`: since when that turn stands still for them (an approval, a question of the program's own) · THINKING IS SAID WHERE IT IS SEEN: a thought that is written now. An answer that comes whole looks the same while it is written, and then it works, no more (what the program's own list sees beside that: src/server/conv-now.js nowIn) */
function nowOf(s, { works, asks = [], waits = 0 } = {}) {
  const t = last(s), need = asks.filter((a) => a.open); if (works && waits) return { does: 'you', since: waits, at: waits }; if (!works) return need.length ? { does: 'you', since: need[need.length - 1].at } : { does: 'rests', since: t ? t.until || t.seen : null };
  const quiet = t && t.thinks ? 'thinks' : 'on'; if (!t) return { does: quiet, since: null }; const since = t.at; if (t.said && t.said.writes) return { does: 'writes', since, at: t.said.at };
  if (t.tool && !t.tool.done) return { does: { helper: 'helpers', command: 'runs' }[t.tool.kind] || 'works', since, at: t.tool.at }; return { does: quiet, since, at: t.seen };
}

module.exports = { isDone, kindOf, TURNS_KEPT, startOf, nextOf, empty, take, mend, over, of, quoteOf, headOf, twinOf, joined, laid, inFile, turnsIn, whyIn, stoppedIn, halfIn, leftIn, withSends, onItsWay, reportOf, isFor, owedIn, lastOwed, linesOf, firstLine, requestOf, nowOf };
