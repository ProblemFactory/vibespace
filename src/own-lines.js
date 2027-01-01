'use strict';
/**
 * own-lines.js — THE LINES VIBESPACE ITSELF KEEPS OF A CONVERSATION (row B-333c; 主开发 r19476, r19478; lane lg-vault-file) ⇒ kb-file-structure «OUR OWN LINES».
 *
 * An ACP agent keeps no file that VibeSpace could read, and its wrapper's files went with the window: a conversation that had ended stood in the list and opened empty. Now what its wrapper said is kept when the window goes,
 * by the CONVERSATION: `data/own-lines/<program>-<digest of its id>/<run>.jsonl`, one file for each run of the wrapper (its eight letters: src/said-journal.js createNumbers), so nothing is ever written behind what stands there.
 *   · THE LAST LINE IS THE FOOT (`kind: 'own_run'`): whose lines these are, of which run, from which number to which, whether the run's beginning is there. A file without one was never finished, and is none.
 *   · A RESUME BEGINS A RUN, and the program says the whole conversation again (`replay: true` on each of those lines) or nothing of it. Read back, every run is laid, each without what it only repeated (`chain`): so what the program does
 *     not repeat stands too, an answer to a question of its, «Interrupted», a card's first name.
 *   · THE PIECES OF ONE TEXT ARE ONE LINE (`joiner`): `n` its first one's number, `thru` its last one's.
 *   · A RUN IN WHICH NOBODY SPOKE IS NONE (`spoken`).
 *   · OF A PROGRAM WITH A FILE OF ITS OWN nothing is kept here while that stands. Once it is gone, what VibeSpace has of the conversation is: a file of cards (`kind: 'own_card'`, src/record-copy.js), one line each.
 * This file is PURE: names, the foot, the order in which runs are read as one. Its reads and writes: src/server/own-lines-store.js.
 */
const crypto = require('crypto');
const { numberOf } = require('./said-journal.js');

const FOLDER = 'own-lines', FOOT = 'own_run';
/** the folder of a conversation → 'opencode-1a2b…' (a digest: an id may be a path or as long as its program likes) */
const folderOf = (program, conv) => `${String(program || 'agent').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}-${crypto.createHash('sha256').update(String(conv)).digest('hex').slice(0, 24)}`;
/** …and the file of a run: the wrapper's own name for it, or, for a wrapper that numbers nothing, its window's */
const fileOf = (run) => `${/^[a-z0-9]{8}$/.test(String(run)) ? run : `w-${String(run).replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 80)}`}.jsonl`;
const footOf = (facts) => ({ ts: new Date(facts.at).toISOString(), type: 'acp', kind: FOOT, ...facts });
/** OF A CONVERSATION WHOSE PROGRAM'S OWN FILE IS GONE: a card of it, as a line; and the name of the run they make, by the sign of that file's first bytes (src/record-copy.js) */
const CARD = 'own_card', isCard = (r) => !!r && r.kind === CARD && typeof r.name === 'string' && !!r.card && typeof r.card === 'object', copyRun = (head) => `copy-${head}`, isCopy = (run) => /^copy-/.test(String(run));
const isFoot = (r) => !!r && r.kind === FOOT && typeof r.run === 'string' && typeof r.conv === 'string';

/** a message's words, as two tellings of it are compared: blanks made one, line ends kept; what VibeSpace itself put around it taken off, for a program keeps that as part of the message and the wrapper notes it without: the notes in front, the head of another
 *  conversation's message, the reminder at a turn's end (which alone is no message of anybody's); a picture or a file has a word of its own */
const FRONT = /^[\s\S]*<\/vibespace-context>/, REMINDER = /<vibespace-reminder>[\s\S]*?<\/vibespace-reminder>/g, SENT_BY = /^\s*(?:Message from [^\n]{1,300}:[ \t]*\n\s*){1,2}/;
const flat = (s) => String(s || '').replace(FRONT, '').replace(REMINDER, '').replace(SENT_BY, '').split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
const pieceOf = (c) => (!c || typeof c !== 'object' ? '' : c.type === 'text' ? String(c.text || '') : `\n‹${c.type || 'part'}›\n`);
/** the messages of the person's in a stretch of records → [{ words, said, from }]. As the wrapper noted it when it was sent (`user`), or as a program says it again, in one piece or several; `said`: how what the agent said to it begins, its blanks left out */
const SAID_MOST = 2000, SAID_ENOUGH = 40;
function personsOf(records, { replay, each = null }) {
  const out = [], list = [], queue = [], tells = records.some((r) => r.kind === 'prompt_start' || r.kind === 'prompt_end' || r.kind === 'queue_changed');
  let open = null, live = false, now = null, taken = null;   // now: whose turn it is. A message that comes while one runs waits for the next, and what is said till then answers the one before it
  records.forEach((r, i) => {
    const u = r.kind === 'update' && r.update ? r.update : null;
    if (!!r.replay !== replay) { open = null; return; }
    if (r.kind === 'lines_missing') { open = now = taken = null; live = tells ? null : false; return; }   // (whether a turn runs, and whose, is not known)
    if (r.kind === 'prompt_start') { live = true; if (taken || queue.length) now = taken || queue.shift(); taken = null; } else if (r.kind === 'prompt_end') { live = false; taken = null; } else if (r.kind === 'queue_changed' && Array.isArray(r.items) && r.items.length) { let its = queue.filter((m) => !m.id || r.items.some((x) => x && x.msgId === m.id)); while (its.length > r.items.length && its.some((m) => !m.id)) its = its.filter((m, x) => x !== its.findIndex((y) => !y.id)); if (live === false) taken = queue.find((m) => !its.includes(m)) || taken; queue.splice(0, queue.length, ...its); }   // (what waits by its own word; none: it was taken for the next turn, or taken back. Of two that wait the wrapper says first that one is left, and then that the turn of the other begins: `taken`)
    if (u && u.sessionUpdate === 'user_message_chunk') {
      const mid = u.messageId || '';
      if (open && open.mid === mid) open.text += pieceOf(u.content);
      else out.push(open = now = { mid, text: pieceOf(u.content), said: '', from: i });
      return;
    }
    open = null;
    if (r.kind === 'user') { const m = { text: (Array.isArray(r.content) ? r.content : [r.content]).map(pieceOf).join(''), said: '', from: i, typed: live !== false, id: r.msgId }, next = records[i + 1], begins = !!next && next.kind === 'prompt_start'; out.push(m); if (begins || live === false) { m.typed = false; queue.length = 0; now = m; } else queue.push(m); }
    else if (u && u.sessionUpdate === 'agent_message_chunk' && u.content && typeof u.content.text === 'string' && now && now.said.length < SAID_MOST) now.said += u.content.text.slice(0, 2 * SAID_MOST).replace(/\s+/g, '');
    if (each && now && u && u.sessionUpdate !== 'user_message_chunk') each(r, records[now.from]);
  });
  for (const { text, said, from, typed = false } of out) { const words = flat(text), last = list[list.length - 1]; if (words) list.push({ words, said, from, typed }); else if (last) last.said += said; }   // (what was said to a reminder goes on behind what stood before it, as it does in the wrapper's own lines)
  for (const m of list) m.said = m.said.slice(0, SAID_MOST);
  return list;
}
/** did the agent say the same to both? Letter by letter; where one of them ends sooner (it was stopped), as far as that goes */
const sameSaid = (a, b) => !!a && !!b && (a === b || (b.length >= SAID_ENOUGH && a.includes(b)) || (Math.min(a.length, b.length) >= SAID_ENOUGH && (a.startsWith(b) || b.startsWith(a))));
/** WHAT A RUN's REPLAY HAS THAT STOOD NOWHERE BEFORE: the conversation went on elsewhere, in a terminal, on another machine. The person's messages that are laid already (`laid`, their words in order) and those the replay says are gone
 *  through together FROM THE BEGINNING, each of the replay's taken for the next laid one of its words; what stands behind the last one that was met is new. So words that came twice, a short one («ok»), and one the program never got or does
 *  not say again (it was taken back, it was a command) lead nowhere wrong. A MESSAGE THE PROGRAM TELLS IN OTHER WORDS than it was noted in (a command it wrote out, a picture it was not given, a key that was taken out here) is known by what the agent
 *  said to it: asked behind the last one that was met alone, where a miss would lay the whole exchange a second time. NONE MET: a program that kept a summary alone says nothing new here. PURE */
function newOf(replay, laid, out) {
  const { said, on, last } = meet(replay, laid); if (last < 0) return [];
  const [k] = [...on].find(([, i]) => i === last) || [laid.length - 1], here = out.slice(out.lastIndexOf(laid[k].rec)), gaps = here.some(isGap), endOf = (i) => (said[i + 1] ? said[i + 1].from : replay.length), answer = (i) => replay.slice(said[i].from, endOf(i)).filter((r) => !ofPerson(r));
  let from = endOf(last), first = []; const its = answer(last), mine = oursOf(here), spoke = (rs) => rs.some((r) => says(r) || callOf(r));
  // A TELLING WITH A HOLE OF ITS OWN mends nothing here (`mend`), so what it says to our last message is held against what stands here: it is here already, or it goes on where ours ends, or behind that hole it answers a message that lay in it, and is new.
  // An answer of which nothing is known is new where ours has none; else it is told otherwise, and only what stands behind the hole may be another's
  if (replay.some(isGap)) { first = unheard(its, mine, gaps); if (first === its && laid[k].said) { const hole = its.findIndex(isGap); first = hole >= 0 && k === laid.length - 1 ? its.slice(hole) : []; } if (!spoke(first)) first = []; }
  // …AND A MESSAGE BEHIND THE LAST ONE MET IS NEW, but where ours can hide it: it lies in a hole of ours, or it was noted in other words, and its answer stands here behind the last one's. A HOLE HIDES NO MORE THAN IT HAS LINES: a message, each tool and each text of
  // it that is not here. The same answer given again is no such thing, nor is one that only ends alike
  const lost = here.reduce((n, r) => n + (isGap(r) ? Number(r.lines) || 0 : 0), 0);
  if (lost || k < laid.length - 1) {
    const rest = behind(mine, its); let owed = 0;
    for (let i = last + 1; i < Math.min(said.length, last + MENDS); i++) {
      const all = answer(i), left = unheard(all, rest, gaps, SAID_ENOUGH / 2), strange = new Set(all.map(callOf).filter((c) => c && !mine.calls.has(c)));
      owed += lost ? 1 + strange.size + partsOf(all).filter((w) => w && !rest.all.includes(w)).length : 0; if (owed > lost) break;
      if (left !== all) { first = left; from = endOf(i); }
    }
  }
  return first.length ? [...first, ...replay.slice(from)] : replay.slice(from);
}
/** what stands here (`oursOf`) without the answer to the last message met, as it is told: its pieces, one behind the other. (In front of it may stand the rest of the answer before, where that message was typed meanwhile) */
function behind(mine, told) {
  const A = lettersOf(told); let at = 0, x = -1, rest = ''; if (!A) return mine;
  mine.parts.forEach((p, i) => { if (!p) return; const whole = p.indexOf(A), run = i === x + 1 || !at ? meets(p, A) : 0, k = at ? A.indexOf(p, at) : whole >= 0 ? -1 : A.indexOf(p); if (!at && whole >= 0) { at = A.length; x = i; rest = p.slice(whole + A.length); } else if (k >= 0) { at = k + p.length; x = i; rest = ''; } else if (!at && run) { at = run; x = i; rest = ''; } });
  if (x < 0) return mine; const parts = [rest, ...mine.parts.slice(x + 1)]; return { ...mine, parts, all: parts.join(''), tail: parts[parts.length - 1], last: parts[parts.length - 1].slice(-SAID_ENOUGH) };
}
/** WHERE DOES WHAT STANDS HERE END IN AN ANSWER AS IT IS TOLD? → what comes behind that: `told` itself where none of it is here, [] where all of it is. By its letters, piece by piece between its holes: a piece stands here whole; or our last words stand in it, or it begins with them; or it holds,
 *  or runs into, a piece of ours beside a hole of ours, which says what is missing (`gaps`). Less than `least` letters say nothing. A tool that we never had in front of words that we have: then these are other words. A tool of ours that is told again is the same card: it says nothing, and does no harm.
 *  `mine`: ours, once for many of them (`oursOf`) */
const THOUGHT = 'agent_thought_chunk', partsOf = (rs) => rs.reduce((all, r) => { if (isGap(r)) all.push(''); else all[all.length - 1] += bare(wordsIn(r, 'agent_message_chunk')); return all; }, ['']);
const oursOf = (records) => { const parts = partsOf(records), tail = parts[parts.length - 1]; return { parts, all: parts.join(''), tail, last: tail.slice(-SAID_ENOUGH), thoughts: lettersOf(records, THOUGHT), calls: new Set(records.map(callOf)), over: new Set(records.filter((r) => callOf(r) && ended(r)).map(callOf)) }; };
/** with how many letters does `a` run into `b`: its end is the other's beginning (fewer than OVERLAP: none) */
function meets(a, b) {
  const head = b.slice(0, SAID_ENOUGH); if (head.length === SAID_ENOUGH) for (let i = a.indexOf(head); i >= 0; i = a.indexOf(head, i + 1)) if (b.startsWith(a.slice(i))) return a.length - i;
  for (let n = Math.min(a.length, b.length, SAID_ENOUGH - 1); n >= OVERLAP; n--) if (a.endsWith(b.slice(0, n))) return n;
  return 0;
}
function unheard(told, mine, gaps, least = 1) {
  const { parts, all, tail, last, thoughts, calls, over } = mine, strange = (r) => !!callOf(r) && !calls.has(callOf(r)), beside = (w) => parts.some((p, x) => (p.length >= PIECE && w.includes(p)) || (x > 0 && p && (w === p || meets(w, p) >= SAID_ENOUGH / 2)) || (x < parts.length - 1 && p && (w === p || meets(p, w) >= SAID_ENOUGH / 2)));
  let end = 0, at = 0, n = 0; for (const w of partsOf(told)) {
    if (all && at >= all.length && !gaps) break;   // (it has come to the end of ours: what stands behind that is new, whatever it begins with)
    const i = w ? all.indexOf(w, at) : -1, on = last.length >= PIECE ? w.lastIndexOf(last) : -1, is = i >= 0 ? w.length : on >= 0 ? on + last.length : gaps && w && beside(w) ? w.length : meets(tail, w);
    if (i >= 0) at = i + w.length; if (is) end = n + is; n += w.length;
  }
  let k = 0, left = end < least ? 0 : end; for (; left > 0; k++) { const w = bare(wordsIn(told[k], 'agent_message_chunk')).length; if (!gaps && strange(told[k])) return told; if (w > left) break; left -= w; }
  for (let i = k; i < told.length; i++) { const t = bare(wordsIn(told[i], THOUGHT)); if (!gaps && strange(told[i])) break; if (t.length >= PIECE && thoughts.includes(t)) { k = i + 1; left = 0; } }
  if (!k && !left) return told;
  const rest = told.slice(k); if (left > 0) rest[0] = lessOf(rest[0], left);
  const thinks = (r) => { const t = bare(wordsIn(r, THOUGHT)); return !!t && !thoughts.includes(t); }, isNew = (r) => says(r) || strange(r) || (!!callOf(r) && ended(r) && !over.has(callOf(r))); if (!rest.some(isNew)) return [];
  const hole = rest.findIndex(isGap), j = rest.findIndex((r) => isNew(r) || thinks(r)); return rest.slice(hole >= 0 ? Math.min(hole, j) : j);
}
const says = (r) => /\S/.test(wordsIn(r, 'agent_message_chunk'));
/** a text of the agent's without its first `n` letters */
function lessOf(r, n) { const t = r.update.content.text; let i = 0; for (; n > 0; i++) if (/\S/.test(t[i])) n--; return { ...r, update: { ...r.update, content: { ...r.update.content, text: t.slice(i) } } }; }
const PIECE = 12, OVERLAP = 5, isGap = (r) => r.kind === 'lines_missing';
/** …the two told one against the other → { said: the replay's messages, on: the k-th laid one → which of those it is, last: the last that was met, or -1 } */
function meet(replay, laid) {
  const on = new Map(), said = personsOf(replay, { replay: true }), next = (is, at) => { for (let k = at; k < laid.length; k++) if (is(laid[k])) return k; return -1; };
  let at = 0, met = -1;
  const alike = (l, m) => { const n = Math.min(12, l.said.length, m.said.length); return l.said.slice(0, n) === m.said.slice(0, n); }, again = (k, i) => said.findIndex((m, j) => j > i && m.words === laid[k].words && !!m.said && alike(laid[k], m));
  said.forEach((m, i) => { const k = next((l) => l.words === m.words, at); if (k < 0 || (!alike(laid[k], m) && again(k, i) >= 0)) return; on.set(k, i); at = k + 1; met = i; });   // (the same words three times, and what stood between was lost: the one that was answered so)
  for (let i = met + 1; i < said.length; i++) { const k = next((l) => sameSaid(l.said, said[i].said), at); if (k >= 0) { on.set(k, i); at = k + 1; met = i; } }
  // …and those between two that were met: told in other words there too. By the very same answer first, wherever it stands; by one that begins alike only where one is left on each side, for many an answer begins like its neighbour
  const pairs = [...on]; pairs.forEach(([k, i], x) => {
    let l = x ? pairs[x - 1][0] + 1 : 0, j = x ? pairs[x - 1][1] + 1 : 0; const one = (a, b) => { if (a - l === 1 && b - j === 1 && laid[l].said && said[j].said && alike(laid[l], said[j])) on.set(l, j); };
    for (let a = l; a < k; a++) { let b = laid[a].said ? j : i; while (b < i && !sameSaid(laid[a].said, said[b].said)) b++; if (b < i) { on.set(a, b); one(a, b); l = a + 1; j = b + 1; } }
    one(k, i);
  });
  return { said, on: new Map([...on].sort((a, b) => a[0] - b[0])), last: met };
}
/** what the agent said in these records, its blanks left out */
const bare = (s) => s.replace(/\s+/g, ''), wordsIn = (r, kind) => { const u = r.kind === 'update' ? r.update : null; return u && u.sessionUpdate === kind && u.content && typeof u.content.text === 'string' ? u.content.text : ''; };
const lettersOf = (records, kind = 'agent_message_chunk') => records.map((r) => bare(wordsIn(r, kind))).join('');
const callOf = (r) => (r.kind === 'update' && r.update && /^tool_call/.test(r.update.sessionUpdate) ? String(r.update.toolCallId || '') : '');
const updateOf = (r) => (r.kind === 'update' && r.update ? r.update.sessionUpdate : ''), ended = (r) => /^(?:completed|failed)$/.test((r.update || {}).status || '');
/** …and is a word of the person's: as it was noted, or as a program says it again */
const ofPerson = (r) => r.kind === 'user' || updateOf(r) === 'user_message_chunk';
/** DOES WHAT IS LAID OF A STRETCH STAND IN THE PROGRAM's TELLING OF IT? Its words before the first hole at the beginning, those behind the last one at the end (`open`: it may have lost its end), the others in between and in their order; and each tool in the
 *  order in which it was begun. Letter by letter, the blanks left out: a program that tells it in other words tells another stretch */
function stands(mine, told, open) {
  const A = lettersOf(told), parts = [[]]; for (const r of mine) if (r.kind === 'lines_missing') parts.push([]); else parts[parts.length - 1].push(r);
  let at = 0; const words = parts.map((x) => lettersOf(x));
  for (let i = 0; i < words.length; i++) { const k = i ? A.indexOf(words[i], at) : A.startsWith(words[i]) ? 0 : -1; if (k < 0) return false; at = k + words[i].length; }
  if (!open && !(A.endsWith(words[words.length - 1]) && at <= A.length && (words.length > 1 || A.length === words[0].length))) return false;
  const calls = (rs) => [...new Set(rs.map(callOf).filter(Boolean))], theirs = calls(told); let k = 0; for (const c of calls(mine)) { k = theirs.indexOf(c, k); if (k < 0) return false; k++; }
  return true;
}
/** …and does the telling have more: words, a tool, how it began, its end? (No thought: a program may tell its thoughts in other words, and what a hole took would be called found) */
const hasMore = (mine, told) => { const has = new Set(mine.filter((r) => updateOf(r) === 'tool_call').map(callOf)), over = new Set(mine.filter((r) => callOf(r) && ended(r)).map(callOf)); return lettersOf(told).length > lettersOf(mine).length || told.some((r) => callOf(r) && (!has.has(callOf(r)) || (ended(r) && !over.has(callOf(r))))); };
/** …and is its end here: its last words, its last tool? */
const endsAs = (mine, told) => { const tool = told.filter(callOf).pop(); return lettersOf(mine).endsWith(lettersOf(told).slice(-SAID_ENOUGH)) && (!tool || mine.some((r) => callOf(r) === callOf(tool))); };
/** A STRETCH AS THE PROGRAM TELLS IT, whole, woven into what no program says again. OURS ARE THE FRAME, in their own order: the person's messages as they were noted, a turn's beginning and its end, a question, a stop, a notice, the queue; between them stands what the program tells, each word
 *  and each tool behind the same thing of ours as it did. A tool that ended here is as it was heard here, its question with it; a thought of ours stays where the telling has none of its words. What is told now was said then: it has the time of the line it stands for, or of the one before it.
 *  `told`: from the place `base` of the replay on; `mineOf(i)`: the laid message that is its i-th one → { records, laid } | null; `goesOn`: behind the stretch another turn begins → { records, laid: the person's messages in it } */
function retold(mine, told, base, said, mineOf, { open = false, goesOn = false } = {}) {
  const T = told.map((r) => ({ r, k: updateOf(r), c: callOf(r) })), first = new Map(), final = new Map(), kinds = new Set(T.map((x) => x.k)), group = new Map(), ask = new Map(), personOf = new Map();
  { let by = null; T.forEach((x, j) => { if (x.c) { if (!first.has(x.c)) first.set(x.c, j); final.set(x.c, j); } if (x.k === 'user_message_chunk') { const i = said.findIndex((m) => m.from === base + j), mid = x.r.update.messageId || ''; if (i >= 0) by = { i, j, mid, its: mineOf(i) }; else if (!by || by.mid !== mid) by = null; x.person = by; x.begins = i >= 0; } else by = null; }); }   // (a message of blanks, a reminder alone: nobody's; ours stands)
  const begun = new Set(mine.filter((r) => updateOf(r) === 'tool_call').map(callOf)), ends = new Set(told.filter((r) => callOf(r) && ended(r)).map(callOf)), whole = new Set(mine.filter((r) => callOf(r) && ended(r) && (begun.has(callOf(r)) || !ends.has(callOf(r)))).map(callOf)); for (const x of T) if (x.begins && x.person.its) for (const r of x.person.its.records) personOf.set(r, x.person);
  const whose = new Map(); personsOf(mine, { replay: false, each: (r, m) => whose.set(r, m) });   // (whose turn each thing of ours was said in, where that is known)
  // WHERE EACH WORD AND EACH THOUGHT OF OURS STANDS IN THE TELLING, by its letters: the pieces between the holes, one behind the other. `texts`: those of one kind that have letters, each with the first and the last of them
  const holding = (list, n) => { let lo = 0, hi = list.length; while (lo < hi) { const m = (lo + hi) >> 1; if (list[m].b > n) hi = m; else lo = m + 1; } return list[lo] || null; };
  const speech = (kind, alone) => {   // `alone`: each thought by itself, for one of ours may be told by nobody (`stays`)
    let n = 0, from = 0, piece = []; const S = { texts: [], of: new Map(), all: lettersOf(told, kind), at: new Map(), when: [], stays: new Set() }; for (const [j, x] of T.entries()) { const t = bare(wordsIn(x.r, kind)); if (t) { const y = { j, a: n, b: n += t.length }; S.texts.push(y); S.of.set(j, y); } }
    const put = (last) => { const w = lettersOf(piece, kind), end = S.all.length - w.length; let lo = from, n0 = 0; for (const r of piece) { const p = personOf.get(whose.get(r)); if (p) { const y = S.texts.find((t) => t.j > p.j); lo = Math.max(from, (y ? y.a : S.all.length) - n0); break; } n0 += bare(wordsIn(r, kind)).length; }   // (no higher than the message that it answers: many an answer ends in the same words)
      let k = w ? (last && !open && !alone && end >= lo && S.all.endsWith(w) ? end : S.all.indexOf(w, lo)) : -1; if (k < 0 && w && lo > from) k = S.all.indexOf(w, from); if (k >= 0) { for (const r of piece) { const t = bare(wordsIn(r, kind)); if (t) { S.at.set(r, k); S.when.push({ a: k, b: k += t.length, ts: r.ts }); } } from = k; } else if (alone && w) { if (piece.length > 1) { const each = piece; for (const r of each) { piece = [r]; put(false); } } else if (!S.all.includes(w)) S.stays.add(piece[0]); } piece = []; };
    for (const r of mine) if (r.kind === 'lines_missing' || (alone && updateOf(r) !== kind)) put(false); else piece.push(r); put(true); return S;
  };
  const SAY = { agent_message_chunk: speech('agent_message_chunk', false), agent_thought_chunk: speech('agent_thought_chunk', true) };
  // …so each of them, and each tool, says of what stands beside it where that goes: in front of which record of the telling, right behind it (`over`) or right before it (`front`)
  const placeOf = (r) => { const c = callOf(r), S = SAY[updateOf(r)]; if (c) { if (!first.has(c)) return null; let j = ended(r) ? final.get(c) : first.get(c); while (T[j + 1] && T[j + 1].c === c) j++; return { c, front: first.get(c), over: j + 1 }; }
    if (!S || !S.at.has(r)) return null; const n = S.at.get(r), x = holding(S.texts, n), y = holding(S.texts, n + bare(wordsIn(r, updateOf(r))).length - 1); return { front: x.a === n ? x.j : x.j + 1, over: y.j + 1 }; };
  // THE FRAME: each part of it, and the place in the telling in front of which it stands. Behind a hole it waits for the next thing that has a place: as late as may be, for what was lost was said before it. A message of the person's holds what follows it, and none stands behind its own place in the telling
  const frame = [], persons = [], news = T.flatMap((x, j) => (x.begins && !x.person.its ? [j] : [])); let prev = 0, waits = null, hole = false, owed = 0, runs = false, lone = null; const add = (x) => { const y = { ...x, at: prev }; frame.push(y); if (hole) (waits = waits || []).push(y); const { kind } = x.records[0]; if (x.person) persons.push(x.person); if (x.person || kind === 'user') owed++; else if (kind === 'prompt_end') { if (!runs && owed) owed--; runs = false; } else if (kind === 'prompt_start') { runs = true; if (owed) owed--; else if (!hole) lone = frame.length - 1; } };
  const found = (at) => { for (const y of waits || []) y.at = at; if (lone !== null) { const j = news.find((m) => m >= frame[lone].at && m < at); if (j !== undefined) for (let i = lone; i < frame.length; i++) if (frame[i].at >= 0) frame[i].at = Math.max(frame[i].at, j + 1); } waits = lone = null; hole = false; };   // (`lone`: a turn begins whose message is not ours: it lay in a hole, and the telling has it)
  for (const r of mine) {
    if (r.kind === 'lines_missing') { hole = true; continue; }
    const here = placeOf(r), k = updateOf(r), c = r.kind === 'permission_request' ? String((r.toolCall || {}).toolCallId || '') : r.kind === 'permission_resolved' ? ask.get(r.requestId) || '' : '';
    if (here) { found(here.front); prev = here.over; owed = 0; for (let i = persons.length - 1; i >= 0 && persons[i].j >= here.front; i--) owed++;   // (whose turn has begun is seen by what stands behind it in the telling, also where a hole took the words that say so)
      if (here.c) group.set(here.c, [...(group.get(here.c) || []), r]); continue; }
    if (r.kind === 'permission_request') ask.set(r.requestId, c); if (c && first.has(c)) { group.set(c, [...(group.get(c) || []), r]); continue; }
    const p = personOf.get(r); if (p) { if (p.its.records[0] === r) { add({ records: p.its.records, person: p }); hole = false; prev = -1; } continue; }
    if (SPOKEN.has(k) && k !== 'user_message_chunk' && kinds.has(k) && !SAY.agent_thought_chunk.stays.has(r)) continue; add({ records: [r] });
  }
  found(told.length); { let most = told.length, least = 0, from = 0; const its = frame.flatMap((x, i) => (x.person ? [i] : [])); for (const i of [...its].reverse()) most = frame[i].most = Math.min(most, frame[i].person.j, frame[i].at < 0 ? most : frame[i].at);
    for (const i of [...its, frame.length]) { const p = frame[i], top = !p ? told.length : p.at < 0 ? least : p.most; for (let x = from; x < i; x++) least = frame[x].at = Math.min(top, Math.max(least, frame[x].at)); if (p) p.at = top; least = top; from = i + 1; } }   // (-1: right behind the message before it)
  const out = [], laid = []; let j = 0, ts = (mine[0] || told[0]).ts, live = false; const give = (r) => { if (r.kind === 'prompt_start') live = true; else if (r.kind === 'prompt_end') live = false; out.push(r); if (r.ts) ts = r.ts; }, over = () => { if (live) give({ ts, type: 'acp', kind: 'prompt_end', stopReason: 'end_turn' }); };   // (a turn whose end lay in the hole: else the next answer would go on in this one's bubble)
  const tell = (to) => { for (; j < to; j++) {
    const x = T[j]; if (x.k === 'user_message_chunk') { if (!x.person || x.person.its) continue; if (x.begins) { over(); laid.push({ ...said[x.person.i], rec: null }); } const r = { ...x.r, ts }; if (x.begins) laid[laid.length - 1].rec = r; out.push(r); continue; }
    if (!SPOKEN.has(x.k)) continue; if (x.c && first.get(x.c) === j) for (const r of group.get(x.c) || []) if (whole.has(x.c) || !callOf(r)) give(r); if (x.c && whole.has(x.c)) continue;
    const S = SAY[x.k], y = S && S.of.get(j), w = y && holding(S.when, y.a), mineTs = y ? (w && w.a < y.b ? w.ts : null) : x.c ? ((group.get(x.c) || []).find((r) => callOf(r)) || {}).ts : null; if (mineTs) ts = mineTs; out.push({ ...x.r, ts });
  } };
  for (const x of frame) { tell(x.at); for (const r of x.records) give(r); if (x.person) laid.push({ ...x.person.its.laid, said: said[x.person.i].said }); }
  tell(told.length); if (goesOn) over();
  return { records: out, laid };
}
/** as `splice`, for a stretch of any length */
const lay = (list, at, gone, more) => { const rest = list.slice(at + gone); list.length = at; for (const x of more) list.push(x); for (const x of rest) list.push(x); };
/** WHAT IS IN NO FILE OF ONE RUN MAY STAND IN THE NEXT ONE's, for the program says the whole conversation again: a hole, or the end that a run lost (the machine went off, and the last lines were never written). The stretch, from one message of the person's to
 *  the next (or from the run's lost beginning to the first), is laid anew then as the program tells it (`retold`), where all that is laid of it stands in that telling and the telling has more, and what comes behind it goes on as laid; a message that was noted while the agent still
 *  spoke lies behind its answer in the telling, so the stretch is looked at up to the message behind that one too, and an end from up to that many messages before it. Told otherwise, or with a hole of its own: the place says what is missing, as before; an end that was told otherwise
 *  stays as it was kept, and nothing says so. In place (`out`, `laid`) → was anything laid? */
const REACH = 4, MENDS = 200, PASSES = 3;
function mend(out, laid, replay, cut = false) {
  let met = meet(replay, laid), did = false; if (!met.on.size && laid.length) return did;
  const holes = out.some((r) => r.kind === 'lines_missing'), index = new Map(holes ? out.map((r, i) => [r, i]) : []), upMost = met.on.size ? [...met.on].pop()[0] : -1; let n = 0, end = false;   // (no hole: the end alone is looked at, and found from there) · end: it was found, whole or mended
  const placed = (r) => { if (!index.has(r)) index.set(r, out.lastIndexOf(r)); return index.get(r); }, at = (k) => (k < 0 ? 0 : k < laid.length ? placed(laid[k].rec) : out.length), toldAt = (k) => (k < 0 ? 0 : k < laid.length ? (met.on.has(k) ? met.said[met.on.get(k)].from : -1) : met.said[met.last + 1] ? met.said[met.last + 1].from : replay.length);
  for (let k = upMost; k >= (holes ? -1 : Math.max(0, upMost - REACH + 1)); k--) {
    if (k >= 0 && !met.on.has(k)) continue; const from = at(k), lost = (x) => (x < laid.length) && out.slice(at(x), at(x + 1)).some((r) => r.kind === 'lines_missing'), first = [0, 1, 2, 3].find((x) => (k + x < laid.length && lost(k + x)) || (k < 0 && !laid.length)), torn = first === undefined ? null : k + first + 1, last = !end && k > upMost - REACH && k >= 0; if (!last && torn === null) { if (!holes && end) return did; continue; } 
    for (const e of [...(last ? [laid.length] : []), ...(torn !== null ? [0, 1, 2, 3].map((x) => torn + x).filter((x) => x < laid.length || (x === laid.length && !last)) : [])]) {
      if (e > k + 2 * REACH || toldAt(e) < 0) continue; if (++n > MENDS) return did; const mine = out.slice(from, at(e)), open = e === laid.length, ends = [toldAt(e)]; if (open && mine.some((r) => r.kind === 'lines_missing')) for (let i = met.last + 2; i <= Math.min(met.last + 1 + REACH, met.said.length); i++) ends.push(i < met.said.length ? met.said[i].from : replay.length); if (open && !laid.length) ends.push(replay.length);   // (what stands behind a hole may be the answer to a message that lay in it)
      const all = ends.map((x) => replay.slice(toldAt(k), x)), think = (rs) => lettersOf(rs, 'agent_thought_chunk'), most = think(all[all.length - 1]), told = all.find((x, i) => i === all.length - 1 || (stands(mine, x, open) && !mine.some((r) => { const t = bare(wordsIn(r, 'agent_thought_chunk')); return !!t && most.includes(t) && !think(x).includes(t); }))); if ((open && cut) || told.some((r) => r.kind === 'lines_missing')) break;   // (cut: the telling's own end is in no file)
     
      const till = toldAt(k) + told.length, theirs = new Set(met.on.values()), fresh = met.said.some((m, i) => m.from >= toldAt(k) && m.from < till && !theirs.has(i)); if (fresh && laid.slice(Math.max(0, k), e).some((_, j) => !met.on.has(Math.max(0, k) + j))) continue;   // (one of ours and one of theirs that nobody knows for the same, or for two)
      if (!stands(mine, told, open)) continue; if (k >= 0 && (k ? met.on.has(k - 1) : toldAt(0) > 0 && lost(-1))) { const was = out.slice(at(k - 1), from), its = replay.slice(toldAt(k - 1), toldAt(k)); if (lost(k - 1) ? laid[k].typed && !endsAs(was, its) : (laid[k].typed && laid[k - 1].said !== met.said[met.on.get(k - 1)].said) || hasMore(was, its)) break; }   // (what lies here may be the rest of the answer before it: looked at from there)
      if (open && (mine.some((r) => callOf(r) || bare(wordsIn(r, 'agent_message_chunk'))) || fresh || hasMore(mine, told))) end = true;
      if (!open) { let f = e + 1; while (f < laid.length && toldAt(f) < 0) f++; const beyond = out.slice(at(e), at(f)); const its = replay.slice(toldAt(e), toldAt(f)), here = think(told), there = think(its); if (!stands(beyond, its, f === laid.length) || beyond.some((r) => { const t = bare(wordsIn(r, 'agent_thought_chunk')); return !!t && here.includes(t) && !there.includes(t); })) continue; }   // (the stretch behind it agrees as well: else a part of this one lies there)
      if (!fresh && !hasMore(mine, told)) break;   // (what is missing no program tells: the word stays)
      // the laid messages of the stretch, with the records each of them is
      const its = new Map(); for (let j = Math.max(0, k); j < e; j++) if (met.on.has(j)) { const a = at(j), records = [out[a]]; for (let x = a + 1; x < at(j + 1) && updateOf(out[a]) === 'user_message_chunk' && updateOf(out[x]) === 'user_message_chunk' && (out[x].update.messageId || '') === (out[a].update.messageId || ''); x++) records.push(out[x]); its.set(met.on.get(j), { records, laid: laid[j] }); }
      const next = open ? null : out.slice(at(e)).find((r) => r.kind === 'prompt_start' || r.kind === 'prompt_end' || r.kind === 'session'), k0 = Math.max(0, k), rest = laid.slice(k0, e).filter((_, j) => !met.on.has(k0 + j)), r = retold(mine, told, toldAt(k), met.said, (i) => its.get(i) || null, { open, goesOn: !!next && next.kind !== 'prompt_end' }); if (k < 0) { const h = mine.findIndex((x) => x.kind === 'lines_missing'); if (h >= 0 && !mine.slice(0, h).some(spoken)) r.records.unshift({ ts: mine[h].ts, type: 'acp', kind: 'lines_told' }); }   // (its very beginning: a program may tell the last part alone, or a summary of the first, so the chat says whose words these are, and calls nothing found)
      lay(out, from, mine.length, r.records);
      const more = r.records.length - mine.length, here = new Map(r.records.map((x, i) => [x, from + i])); for (let j = e; j < laid.length; j++) if (index.has(laid[j].rec)) index.set(laid[j].rec, index.get(laid[j].rec) + more); for (const x of [...r.laid, ...rest]) index.set(x.rec, here.get(x.rec));
      lay(laid, k0, e - k0, [...r.laid, ...rest].sort((a, b) => here.get(a.rec) - here.get(b.rec))); met = meet(replay, laid); did = true; break;
    }
  }
  return did;
}
/** WHERE LINES OF A RUN ARE IN NO FILE the chat says so at their place, with how many, as a live one's does (`lines_missing`: src/acp-message-manager.js `_processMissing`). By the numbers of what is kept; `inside`: the first of these runs was read from its
 *  middle, and nothing before its first line is missing; `after`: all up to that number was read before. A hole in what a program only repeated is part of that, and goes where it goes (`chain`). PURE */
function holed(records, { inside = false, after = 0 } = {}) {
  const out = []; let last = inside ? null : after, ts;
  for (const r of records) {
    const it = numberOf(r);
    if (it) {
      if (last !== null && it.n > last + 1) out.push({ ts: ts || r.ts, type: 'acp', kind: 'lines_missing', lines: it.n - last - 1, ...(r.replay === true ? { replay: true } : {}) });
      last = (numberOf({ n: r.thru }) || it).n; ts = r.ts;
    }
    out.push(r);
    if (isFoot(r)) { last = 0; ts = undefined; }
  }
  return out;
}
/** THE RUNS OF A CONVERSATION, READ AS ONE. `records` = the lines of its files one behind the other, the run that began first in front, each with its foot → the records to draw. A run that a program BEGAN ANEW under an id that others have already is another
 *  conversation (there are programs that count from one at each start): both can be read, and the chat says where one ends. PURE */
const OTHER = 'What stands above is another conversation: its program gave both the same name.';
function* links(records) {
  const out = [], laid = [];
  let run = [];
  const put = (part, replay) => { for (const m of personsOf(part, { replay })) laid.push({ ...m, rec: part[m.from] }); for (const r of part) out.push(r); };
  const close = () => {
    const replay = run.filter((r) => r.replay === true), own = run.filter((r) => r.replay !== true);
    const first = run.find((r) => r.kind === 'session'); if (first && first.how === 'new' && !replay.length && laid.length) { laid.length = 0; out.push({ ts: first.ts, type: 'acp', kind: 'notice', level: 'info', noticeKind: 'own-lines', text: OTHER, says: { code: 'own-lines-other' } }); }
    if (replay.length && (laid.length || out.some(spoken))) for (let pass = 0; pass < PASSES && mend(out, laid, replay, !!own[0] && isGap(own[0])); pass++);   // (what one stretch got may show where the next one ends)
    put(laid.length ? newOf(replay, laid, out) : replay, true); put(own, false);   // (`laid`, never `out`: a run in which nobody spoke has lines too, and hides nothing)
    run = [];
  };
  for (const r of records) {
    if (!isFoot(r)) { run.push(r); continue; }
    close(); yield;
    if (r.full) out.push({ ts: r.ts, type: 'acp', kind: 'notice', level: 'info', noticeKind: 'own-lines', text: 'VibeSpace keeps 80 MB of one run. What was said after this is not kept.', says: { code: 'own-lines-end' } });
  }
  if (run.length) close();
  return out;
}

const chain = (records) => { const it = links(records); for (;;) { const x = it.next(); if (x.done) return x.value; } };
/** …the same with a turn of the loop between two runs */
async function chainSliced(records, turn) { const it = links(records); for (;;) { const x = it.next(); if (x.done) return x.value; await turn(); } }

/** THE PIECES OF ONE TEXT AS ONE LINE. A program writes its answer in pieces and the wrapper says one each tenth of a second, so a key that the agent writes out stood in three lines, and in none of them was it one. Joined as they come: the first piece's
 *  line with all the letters, its own number and time, and `thru` = the number of the last. `take(rec)` → the lines that are done, `rest()` → the one still open. Up to JOIN_MOST letters; anything else said in between ends it */
const JOIN_MOST = 256 * 1024, TEXTS = new Set(['agent_message_chunk', 'agent_thought_chunk', 'user_message_chunk']);
const textOf = (r) => { const u = r.kind === 'update' ? r.update : null; return u && TEXTS.has(u.sessionUpdate) && u.content && u.content.type === 'text' && typeof u.content.text === 'string' ? JSON.stringify([r.replay === true, r.sessionId || '', { ...u, content: { ...u.content, text: 0 } }]) : null; };
/** is this the line right behind that one? Where neither has a number, nobody can say otherwise: a piece that is in no file stands between two that are one text, and joined over it nobody could tell any more that it is missing */
const follows = (last, n) => { const a = numberOf({ n: last }), b = numberOf({ n }); return !a && !b ? true : !!a && !!b && a.run === b.run && b.n === a.n + 1; };
/** A PRIVATE KEY's BLOCK THAT NO LINE ENDS IN THIS TEXT → its first line, or null. `before`: one that was open as the text began. Its first line stands alone on its line, or is the text's last and is itself cut in two; one that is only spoken of opens none. A line that cannot be one of a key ends
 *  it (a key has no blank between two signs), for what the program says behind a key is no part of it */
const LABEL = '[A-Z0-9 ]*PRIVATE KEY[A-Z0-9 ]*', KEY_BEGIN = new RegExp(`^\\s*-----BEGIN ${LABEL}-----\\s*$`), KEY_CUT = /^\s*-----BEGIN [A-Z0-9 ]*-{0,4}$/, KEY_END = new RegExp(`-----END (${LABEL})-----`), KEY_HEAD = /^\s*(?:Proc-Type|DEK-Info|Version|Comment|Hash|Charset): /;
const keyLine = (l) => KEY_HEAD.test(l) || /^[A-Za-z0-9+/=«»]*$/.test(l.trim().replace(/^[>"'`]+|(?:\\n)?["'`,;+\\]*$/g, '').trim());
/** the part of a text, from its beginning, that belongs to a block that was open: to the line that ends it, or as far as there are lines of a key; the first one may be the rest of any line, where a key's stand under it */
function keyPart(text) {
  const lines = text.split('\n'), under = lines.slice(1).find((l) => l.trim() && !KEY_HEAD.test(l)) || ''; let n = 0;
  for (const [k, l] of lines.entries()) { if (/^\s*-----END /.test(l)) { n = k + 1; break; } if (!keyLine(l) && !(k === 0 && under.trim().length >= 40 && keyLine(under))) break; n = k + 1; }
  return lines.slice(0, n).join('\n').length + (n < lines.length && n ? 1 : 0);
}
function blockOpen(text, before = null) {
  const lines = text.split('\n'), i = lines.findLastIndex((l) => KEY_BEGIN.test(l)), last = lines[lines.length - 1]; if (KEY_CUT.test(last)) return '-----BEGIN PRIVATE KEY-----';   // (which key it was is not known)
  if (i < 0 && !before) return null; const rest = lines.slice(i + 1); return rest.some((l) => /^\s*-----END /.test(l)) || keyPart(rest.join('\n')) < rest.join('\n').length ? null : i < 0 ? before : lines[i].trim();
}
/** …and one that ends in a text and began nowhere in it: its first line was lost, and is made of the last one's words */
const lostHead = (text) => { const e = KEY_END.exec(text), i = text.indexOf('-----BEGIN '); return e && (i < 0 || i > e.index) ? `-----BEGIN ${e[1]}-----` : null; };
function joiner() {
  let open = null, key = null, parts = [], size = 0, last = null; const blocks = new Map();   // blocks: by the kind of text, the first line of a key's block that is open in it: where a piece is missing, or another line stands between, what follows is the rest of it (`maskRows`)
  const rest = () => {
    if (!open) return [];
    const { n, ...first } = open, more = parts.length > 1, rec = more ? { ...first, update: { ...open.update, content: { ...open.update.content, text: parts.join('') } }, ...(last ? { thru: last } : {}), ...(n === undefined ? {} : { n }) } : open;
    const text = parts.join(''), cut = key === null ? null : lostHead(text) || blocks.get(key), goes = key === null ? null : blockOpen(text, cut); if (goes) blocks.set(key, goes); else blocks.delete(key);
    const r = { rec, whole: !more, ...(cut ? { cut } : {}) }; open = null; key = null; parts = []; size = 0; last = null;
    return [r];
  };
  return {
    rest,
    take(rec) {
      const k = textOf(rec);
      if (k !== null && k === key && size < JOIN_MOST && follows(last, rec.n)) { const t = rec.update.content.text; parts.push(t); size += t.length; last = rec.thru || rec.n || null; return []; }
      const done = rest(); if (rec.kind === 'prompt_end' || updateOf(rec) === 'user_message_chunk') blocks.clear();
      if (k === null) return [...done, { rec, whole: true }];
      open = rec; key = k; parts = [rec.update.content.text]; size = parts[0].length; last = rec.thru || rec.n || null;
      return done;
    },
  };
}

/** LINES AS THEY GO TO DISK FOR GOOD: what is a secret by its shape, or is one of the vault's, is taken out first (src/agent-output-belt.js, `mask(text)`). Judged on the plain texts of many records at once, for as a rule nothing is found; where something is, each
 *  text of those records by itself, and the record is written anew with its number last. IN WHAT A TOOL WAS HANDED AND GAVE BACK a value is judged with its name in front of it («password: …»): by itself it has no shape; also where the name stands beside it
 *  (`{ name: 'DB_PASSWORD', value: … }`, as lists of variables and of headers are written). The bytes of a picture are no text.
 *  `turn`: asked between two pieces of a long text, so that a line of many megabytes does not hold the loop → a promise of the lines */
const PICTURE = /^(image|audio|video)\//, A_NAME = /^[\w.\- ]{1,80}$/;
const NAMED = new Set(['rawInput', 'rawOutput']);
/** every text of a record, by `on(text, name | null)` (→ the text that takes its place); the name where it stands under one in a tool's input or output */
function eachText(v, on, key = '', of = null, named = false) {
  if (typeof v === 'string') return key === 'data' && of && PICTURE.test(String(of.mimeType || of.mediaType || of.media_type || '')) ? v : on(v, named && A_NAME.test(key) ? key : null);
  if (Array.isArray(v)) return v.map((x) => eachText(x, on, key, null, named));
  if (v && typeof v === 'object') { const beside = [v.name, v.key].find((x) => typeof x === 'string' && A_NAME.test(x)); return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, eachText(x, on, k === 'value' && beside ? beside : k, v, named || NAMED.has(k))])); }
  return v;
}
const MOST = 48 * 1024;
/** WHERE A LONG TEXT MAY BE CUT: at a line's end, else at a blank, and never inside of what is one secret: each half of a private key would be judged by itself, and the second has no first line that says what it is. A key's block goes whole into the next piece; of
 *  anything else (a value of the vault with a blank or a line end in it, a value on the line behind its name) the two sides together have to be judged as each by itself, else the cut goes further back */
const SEAM = 8 * 1024, BACK = [0, 1, 2, 4, 8, 16];   // (in parts of `most`, a ninety-sixth each)
function cutOf(text, at, most, mask) {
  const far = at + most, W = Math.min(SEAM, most >> 1); let end = far, first = 0;
  for (const back of BACK) {
    end -= Math.ceil(back * most / 96); if (end <= at + most / 4) break;
    const line = text.lastIndexOf('\n', end - 1), blank = text.lastIndexOf(' ', end - 1); let cut = (line > at + most / 2 ? line : blank > at + most / 4 ? blank : end - 1) + 1;
    const key = text.lastIndexOf('-----BEGIN ', cut - 1); if (key > at && key > text.lastIndexOf('-----END ', cut - 1)) { const own = text.lastIndexOf('\n', key) + 1; cut = own > at ? own : key; }
    first = first || cut; const l = text.slice(Math.max(at, cut - W), cut), r = text.slice(cut, cut + W); if (mask(l) + mask(r) === mask(l + r)) return cut;
    end = Math.min(end, cut);
  }
  return first || far;
}
/** a text of any length through a mask that judges `most` characters and drops the rest: in pieces (`cutOf`) */
async function maskLong(text, mask, { most = MOST, turn = null } = {}) {
  if (text.length <= most) return mask(text);
  const out = [];
  for (let at = 0; at < text.length;) {
    const end = at + most >= text.length ? text.length : cutOf(text, at, most, mask);
    out.push(mask(text.slice(at, end))); at = end;
    if (turn) await turn();
  }
  return out.join('');
}
/** `rows` = [{ rec, line? }] (`line`: as it was read, if nothing was changed in it) → their lines, masked */
async function maskRows(rows, mask, { most = MOST, turn = null } = {}) {
  const texts = [], o = { most, turn }, asked = (s, name) => (name ? `${name}: ${s}` : s);
  // (`cut`: a key's block was open as this text began: its part of the text is judged with that block's first line in front, and nothing else of the record is)
  rows = await Promise.all(rows.map(async (r) => { if (!r.cut) return r; const { text } = r.rec.update.content, n = keyPart(text), was = `${r.cut}\n${text.slice(0, n)}`, m = n ? await maskLong(was, mask, o) : was; return m === was ? r : { rec: { ...r.rec, update: { ...r.rec.update, content: { ...r.rec.update.content, text: `${m.startsWith(`${r.cut}\n`) ? m.slice(r.cut.length + 1) : m}${/\n$/.test(m) || n === text.length ? '' : '\n'}${text.slice(n)}` } } } }; }));
  // (a card of a conversation whose own file is gone: what a tool was handed stands in it under the program's own names, so each name in it is asked, as in `rawInput`)
  for (const { rec } of rows) eachText(rec, (s, name) => { if (s.length > 5) texts.push(asked(s, name)); return s; }, '', null, isCard(rec));
  const all = texts.join('\n'), as = (r) => r.line || JSON.stringify(r.rec);
  if (!all || await maskLong(all, mask, o) === all) return rows.map(as);
  const out = [];
  for (const r of rows) {
    const found = new Map(); const wanted = [];
    eachText(r.rec, (s, name) => { if (s.length > 5) wanted.push([s, name]); return s; }, '', null, isCard(r.rec));
    for (const [s, name] of wanted) { const was = asked(s, name), m = await maskLong(was, mask, o); if (m !== was) found.set(`${name || ''}\n${s}`, name && m.startsWith(`${name}: `) ? m.slice(name.length + 2) : m); }
    if (turn) await turn();
    if (!found.size) { out.push(as(r)); continue; }
    const { n, ...rest } = eachText(r.rec, (s, name) => { const m = found.get(`${name || ''}\n${s}`); return m === undefined ? s : m; }, '', null, isCard(r.rec));
    out.push(JSON.stringify(n === undefined ? rest : { ...rest, n: r.rec.n }));
  }
  return out;
}

/** is this a line in which somebody said or did something? What a program tells of itself as it starts (its commands, its usage) is none: a window that was opened and closed again leaves nothing */
const SPOKEN = new Set(['user_message_chunk', 'agent_message_chunk', 'agent_thought_chunk', 'tool_call', 'tool_call_update', 'plan']);
const spoken = (r) => r.kind === 'user' || (isCard(r) && r.card.role !== 'system') || (r.kind === 'update' && !!r.update && SPOKEN.has(r.update.sessionUpdate));

module.exports = { FOLDER, FOOT, CARD, isCard, copyRun, isCopy, folderOf, fileOf, footOf, isFoot, spoken, personsOf, newOf, holed, chain, chainSliced, joiner, maskRows, maskLong, numberOf };
