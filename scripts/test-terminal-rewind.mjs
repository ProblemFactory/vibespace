#!/usr/bin/env node
// A REWIND MADE IN CLAUDE CODE's OWN TERMINAL, READ FROM THE FILE (row B-1c52, 主开发 r18337, r18339, r18344) — in-process, over what the program itself wrote. No row of the file says that it was
// rewound: the rows say it by what they hang on, and a row of zeros behind them proves it (src/rewind-cut.js Chain). THE SCENES (scripts/fixtures/claude-cli/2.1.358-terminal-rewinds.json) were played
// on the real program offline: ten, each three messages and their answers and then its own end; the words and the ids in them are made up.
//   §1 WHAT EACH SCENE SAYS: the message taken back, the row it hung on, the first row written after the press. An unanswered message, a resume and the two summaries say nothing
//   §2 THE LIST: struck and said as a rewind of VibeSpace's own is, card for card, read at once and in steps; without the row of zeros nothing is a rewind, so two programs that write one conversation are none
//   §3 THE OLDER PAGES, at every two edges about the rewind: the range's cards, and the page the hub drew by itself with the file's marks laid on it, are the list's
//   §4 A LIST THAT BEGINS IN THE MIDDLE, and a page of older lines: what it was never fed was taken back too, and it says so; a view that is read here is told where it begins
//   §5 TWO READERS OF ONE RULE, over made files: the one that is told every row, and the one that reads a file by lines, answer the same, and what was made
//   §6 A WINDOW's OWN LIST that was answered between the first row and the zeros: what it counted keeps its place
// REDS: each cure taken out of a copy by a string-exact edit.
import { anchored, scratchDir } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), J = (x) => JSON.stringify(x);
const DIR = scratchDir('terminal-rewind'), M = mutantCopies('terminal-rewind', REPO);
const { Chain, chainRow } = require(path.join(REPO, 'src/rewind-cut.js'));
const { MessageManager } = require(path.join(REPO, 'src/message-manager.js'));
const N = require(path.join(REPO, 'src/normalizers.js'));
const PASS = require(path.join(REPO, 'src/history-pass.js'));
const FOLDS = require(path.join(REPO, 'src/transcript-folds.js'));
const CL = require(path.join(REPO, 'src/server/card-lines.js'));
const VL = require(path.join(REPO, 'src/view-list.js'));
const pool = require(path.join(REPO, 'src/adapters/codex.js')).transcriptPool();

const F = JSON.parse(read('scripts/fixtures/claude-cli/2.1.358-terminal-rewinds.json')), SCENES = Object.keys(F.scenes);
/** a scene's records as a reader hands them on: each with its line */
const lined = (recs, at = 0) => recs.map((r, i) => PASS.withLine(JSON.parse(J(r)), at + i));
const scene = (name) => [...F.head, ...F.scenes[name]];
const NO_LEAF = '00000000-0000-0000-0000-000000000000', isZeros = (r) => r.type === 'last-prompt' && r.explicit === true && r.leafUuid === NO_LEAF;
/** WHAT WAS DONE, by line: [the message taken back, the row before it (null: none), the first row written after the press] */
const DONE = {
  terminal: [[30, 28, 40]], twice: [[35, 33, 40], [40, 33, 51]], esc: [[40, 38, 42]], command: [[30, 28, 39]], shell: [[30, 28, 40]], resume: [[30, 28, 41]], first: [[4, null, 40]],
  control: [], sumfrom: [], sumto: [],
};
const REWOUND = SCENES.filter((n) => DONE[n].length);

/** the cuts of the rule itself over some records, by line */
const cutsBy = (C, recs) => {
  const c = new C(), at = new Map(), out = [], line = (u) => (u === null ? null : at.get(u));
  recs.forEach((r, i) => { if (r.uuid) at.set(r.uuid, i); const cut = c.read(r); if (cut) out.push([line(cut.target), line(cut.kept), line(cut.row)]); });
  return out;
};
const listOf = (recs, { MM = MessageManager, at = 0, tail = false, below = false } = {}) => { const mm = new MM('rw'); if (tail) mm.recordsFromStart = false; if (below) mm.belowStart = true; mm.convertHistory(lined(recs, at)); return mm.messages; };
/** the list's own code over a copy of the rule with one string of it edited */
const withRule = (from, to, name, tag) => { const rule = M.write('src/rewind-cut.js', anchored(read('src/rewind-cut.js'), from, to, name), tag, { esm: false }); return M.load('src/message-manager.js', anchored(read('src/message-manager.js'), "REWIND_FILES_PREFIX } = require('./rewind-cut.js');", `REWIND_FILES_PREFIX } = require(${J(rule)});`, `${name}: the list`), `${tag}-list`).MessageManager; };
const textOf = (m) => (m.content || []).map((b) => b.text || '').join('');
const isNotice = (m) => m.noticeKind === 'rewound';
/** the conversation's own cards: the note about fields this release does not know is each reader's own */
const own = (cards) => cards.filter((m) => m.noticeKind !== 'unknown-fields');
/** a card as a person sees it, its own name with it but for a rewind's line (named by its row) */
const seen = (m) => J([isNotice(m) ? 'the line' : m.id, m.role, m.status, m.turnIndex, m.rewound || null, textOf(m)]);
const whole = (m) => J([m.id, m.srcLine ?? null, m.role, m.status, m.turnIndex, m.rewound || null, textOf(m)]);
const marks = (m) => J([m.id, m.srcLine ?? null, m.rewound || null]);
const firstOdd = (a, b) => { const i = a.findIndex((x, k) => x !== b[k]); return i < 0 && a.length === b.length ? null : [a[i < 0 ? b.length : i] ?? null, b[i < 0 ? a.length : i] ?? null, a.length, b.length]; };

try {
  console.log('§1 WHAT EACH SCENE SAYS');
  for (const n of SCENES) { const got = cutsBy(Chain, scene(n)); ok(J(got) === J(DONE[n]), `${n}: ${DONE[n].length ? DONE[n].map(([t, k, r]) => `line ${t} is taken back, line ${r} hangs on ${k === null ? 'the last row, and is the first message again' : `line ${k}`}`).join('; ') : 'nothing is taken back'}`, got); }
  {
    const zeros = SCENES.map((n) => scene(n).filter(isZeros).length), forks = SCENES.filter((n) => { let tip = null, f = 0; for (const r of scene(n)) { const c = chainRow(r); if (!c) continue; if (c.parent && tip && c.parent !== tip) f++; tip = c.uuid; } return f > 0; });
    ok(J(zeros) === J([1, 2, 1, 1, 1, 1, 1, 0, 0, 0]) && J(forks) === J(['terminal', 'twice', 'esc', 'command', 'shell', 'resume']), 'a premise: each rewind has its row of zeros and nothing else has one; a row hangs on another than the last one in six scenes, and in none of the four others', { zeros, forks });
  }

  console.log('§2 THE LIST');
  /** the same conversation with a rewind of VibeSpace's own, told by its row, at the same place: no row says what it hangs on */
  const ours = (n) => {
    const recs = scene(n).map((r) => { const { parentUuid, ...rest } = r; return rest; }), uuid = (l) => (l === null ? null : recs[l].uuid), rows = new Map(DONE[n].map(([t, k, r]) => [r, { type: 'last-prompt', explicit: true, rewound: true, cutUuid: uuid(t), leafUuid: uuid(k) }]));
    return recs.flatMap((r, i) => (isZeros(r) ? [] : rows.has(i) ? [rows.get(i), r] : [r]));
  };
  const LISTS = new Map(SCENES.map((n) => [n, listOf(scene(n))]));
  for (const n of SCENES) {
    const list = LISTS.get(n), want = listOf(ours(n)), odd = firstOdd(list.map(seen), want.map(seen)), notes = list.filter(isNotice), struck = list.filter((m) => m.rewound).length;
    ok(odd === null && notes.length === DONE[n].length && (struck > 0) === (DONE[n].length > 0), DONE[n].length ? `${n}: ${struck} cards are struck and ${notes.length} line${notes.length > 1 ? 's say' : ' says'} so, card for card as a rewind of VibeSpace's own` : `${n}: nothing is struck, no line`, { odd, notes: notes.map(textOf) });
    ok(DONE[n].every(([t, , r], i) => { const at = list.indexOf(notes[i]); return notes[i].srcLine === r && at > 0 && at < list.length - 1 && list.slice(0, at).every((m) => !(m.srcLine >= r)) && list.slice(at + 1).every((m) => !(m.srcLine < r)) && list.filter((m) => m.srcLine >= t && m.srcLine < r && !isNotice(m)).every((m) => m.rewound === 'rollback'); }), `${n}: the line stands right before the first row written after the press`, notes.map((m) => [list.indexOf(m), m.srcLine]));
  }
  {
    const slow = []; for (const n of SCENES) { const mm = new MessageManager('rw'); await mm.convertHistoryAsync(lined(scene(n)), {}); const odd = firstOdd(LISTS.get(n).map(whole), mm.messages.map(whole)); if (odd) slow.push([n, odd]); }
    ok(!slow.length, 'read in steps, every scene draws the same list', slow);
    const bare = Object.fromEntries(REWOUND.map((n) => [n, listOf(scene(n).filter((r) => !isZeros(r))).filter(isNotice).length]));
    ok(Object.values(bare).every((x) => x === 0), 'without the row of zeros nothing is a rewind, whatever its rows hang on', bare);
    // a terminal opened on a conversation that its window still runs: each of the two programs goes on from the row it knew last
    let n = 0; const row = (parent, o) => ({ parentUuid: parent, isSidechain: false, uuid: `2222${String(++n).padStart(4, '0')}-0000-4000-8000-0000000000${10 + n}`, timestamp: new Date(Date.UTC(2026, 11, 27, 7, 0, n)).toISOString(), ...o });
    const ask = (p, t) => row(p.uuid, { type: 'user', message: { role: 'user', content: t }, origin: { kind: 'human' } }), says = (p, t) => row(p.uuid, { type: 'assistant', message: { id: `msg_two_${n}`, role: 'assistant', content: [{ type: 'text', text: t }] } });
    const a1 = ask({ uuid: null }, 'begin'), a2 = says(a1, 'begun'), b1 = ask(a2, 'said in the window'), b2 = says(b1, 'answered there'), c1 = ask(a2, 'said in the terminal'), c2 = says(c1, 'answered in it'), d1 = ask(b2, 'the window again'), d2 = says(d1, 'and its answer'), two = [a1, a2, b1, b2, c1, c2, d1, d2];
    const kept = listOf(two), quick = listOf(two, { MM: withRule('if (r.answer) this.wait = null;', 'if (r.answer && this.wait) return this._proven();', 'the parent alone taken for a rewind', 'parent-alone') });
    ok(kept.length === two.length && !kept.some((m) => m.rewound || isNotice(m)), 'two programs that write one conversation: no message of either is struck', kept.map(marks));
    ok(quick.some((m) => m.rewound && textOf(m) === 'said in the window'), 'RED (the parent alone taken for a rewind): a message nobody took back is struck', quick.map(marks));
    const both = (n) => { const recs = scene(n), [t, k, r] = DONE[n][0]; return listOf([...recs.slice(0, r), { type: 'last-prompt', explicit: true, rewound: true, cutUuid: recs[t].uuid, leafUuid: k === null ? null : recs[k].uuid }, ...recs.slice(r)]); };
    const told = Object.fromEntries(REWOUND.filter((n) => n !== 'twice').map((n) => { const l = both(n); return [n, [l.filter(isNotice).length, l.filter((m) => m.rewound).length === LISTS.get(n).filter((m) => m.rewound).length]]; }));
    ok(Object.values(told).every(([lines, same]) => lines === 1 && same), 'a rewind of our own, whose next row hangs on the older row too, is struck once and said once', told);
    const NOCHAIN = M.load('src/message-manager.js', anchored(read('src/message-manager.js'), '    this._readChain(raw, emit);\n', '', 'the chain not read'), 'no-chain').MessageManager;
    const was = REWOUND.map((n) => listOf(scene(n), { MM: NOCHAIN }).filter((m) => m.rewound || isNotice(m)).length);
    ok(was.every((x) => x === 0), 'RED (the chain not read, as it was): both parts of every rewound conversation stand, and no line says so', was);
  }

  console.log('§3 THE OLDER PAGES');
  const entries = (recs) => { let at = 0; return recs.map((r, i) => { const start = at; at += Buffer.byteLength(J(r)) + 1; return { line: i, start, rec: JSON.parse(J(r)) }; }); };
  const EDGES = (n) => [0, 30, 36, ...Array.from({ length: scene(n).length - 38 }, (_, i) => 39 + i)];
  const pagesOf = (P, n, every) => {
    const E = entries(scene(n)), pass = P.createPass({ backend: 'claude', prefix: 'rw', every }).feed(E).finish(), list = LISTS.get(n), edges = EDGES(n), odd = [];
    let pages = 0;
    for (const a of edges) for (const b of edges) if (a < b) {
      pages++;
      const o = firstOdd(own(list).filter((m) => m.srcLine >= a && m.srcLine < b).map(whole), own(P.rangeAt(pass, (l) => E[l] || null, a, b).messages).map(whole)); if (o) odd.push([a, b, o]);
    }
    return { pages, odd };
  };
  for (const n of REWOUND) { const near = pagesOf(PASS, n, 1), far = pagesOf(PASS, n, 1e9); ok(near.pages > 30 && !near.odd.length && !far.odd.length, `${n}: ${near.pages} pages between the edges about the rewind, begun at the nearest checkpoint and at the file's first line, hold the list's own cards`, { near: near.odd.slice(0, 2), far: far.odd.slice(0, 2) }); }
  {
    const HP = read('src/history-pass.js'), LATE = M.load('src/history-pass.js', anchored(HP, 'if (w && w.by !== null && w.by >= b) {', 'if (false) {', 'the proof below the page not looked at'), 'no-late-line'), TWO = M.load('src/history-pass.js', anchored(HP, "!before.has(id) && !(mm.messageIndex.get(id).noticeKind === 'rewound' && mm.messageIndex.get(id).srcLine < a)", '!before.has(id)', 'the line on the page of its proof'), 'line-twice');
    ok(pagesOf(LATE, 'resume', 1).odd.length > 0, 'RED (the proof below a page not looked at): a page that ends between the first row and the zeros has no line of the rewind');
    ok(pagesOf(TWO, 'resume', 1).odd.length > 0, 'RED (the line on the page that holds the proof as well): it stands on two pages');
  }
  const fileOf = (name, recs) => { const fp = path.join(DIR, `${name}.jsonl`); fs.writeFileSync(fp, recs.map(J).join('\n') + '\n'); return fp; };
  /** a page the hub drew by itself, its lines alone, and what the file says of it laid on */
  const ownPages = async (L, n) => {
    const recs = scene(n), fp = fileOf(n, recs), list = LISTS.get(n), odd = []; let pages = 0;
    for (const [a, b] of EDGES(n).flatMap((x, i, all) => [[x, all[i + 1]], [x, recs.length], [0, x], [30, x]]).filter(([a, b]) => a < b)) {
      const drawn = own(listOf(recs.slice(a, b), { at: a, below: a > 0 })); if (!drawn.length) continue;   // a page of lines that draw nothing is asked of nobody
      const back = await L.takenBack({ fp, backend: 'claude', from: a, to: b, cards: drawn }, { waitMs: 60000 });
      pages++;
      const o = back.said || firstOdd(own(list).filter((m) => m.srcLine >= a && m.srcLine < b).map(marks), back.cards.map(marks)); if (o) { odd.push([a, b, o]); continue; }
      // each line in its own words: how many of the page's cards went, and whether the message taken back is one of them
      const notes = back.cards.filter(isNotice), took = notes.map((m) => m.content[0].rewindData.taken), says = notes.map((m) => { const at = DONE[n].find(([, , r]) => r === m.srcLine)[0], none = !m.content[0].rewindData.taken; return none ? /is not in this view$/.test(textOf(m)) : (at >= a ? /^Rewound to before your message/ : /^Rewound to a message before this view/).test(textOf(m)); });
      if (says.includes(false) || took.reduce((x, y) => x + y, 0) !== (notes.length ? back.cards.filter((m) => m.rewound && !isNotice(m) && m.srcLine < notes[notes.length - 1].srcLine).length : 0)) odd.push([a, b, ['the words', notes.map(textOf)]]);
    }
    return { pages, odd };
  };
  for (const n of SCENES) { const { pages, odd } = await ownPages(CL, n); ok(pages > 20 && !odd.length, `${n}: ${pages} pages the hub drew by itself wear the list's marks, and its line stands where the list has it`, odd.slice(0, 3)); }
  {
    const BEHIND = M.load('src/server/card-lines.js', anchored(read('src/server/card-lines.js'), '(r.behind ? m.srcLine >= r.line : m.srcLine > r.line)', 'm.srcLine > r.line', 'the first row above its line'), 'first-row-above');
    ok((await ownPages(BEHIND, 'terminal')).odd.some(([, , o]) => Array.isArray(o) && o[0] !== 'the words'), 'RED (the line laid behind the cards of its row, as where the row is one of our own): the first message after the press stands above it');
  }

  console.log('§4 A LIST THAT BEGINS IN THE MIDDLE');
  {
    // from right behind the message that was taken back, up to right before the first row: the list was fed neither that message nor the row before it
    const cut = (n) => { const [t, , r] = DONE[n][0]; const recs = scene(n), out = []; for (let from = t + 1; from < r; from++) for (const by of [{ tail: true }, { below: true }]) out.push([from, own(listOf(recs.slice(from), { at: from, ...by }))]); return out; };
    for (const n of ['terminal', 'command', 'shell', 'resume', 'first']) {
      const r = DONE[n][0][2], bad = cut(n).filter(([, l]) => { const above = l.filter((m) => m.srcLine < r), notes = l.filter(isNotice); return !(above.length ? above.every((m) => m.rewound === 'rollback') && notes.length === 1 && /before this view/.test(textOf(notes[0])) && l.indexOf(notes[0]) === above.length : !notes.length) || l.some((m) => m.srcLine >= r && m.rewound); });
      ok(!bad.length, `${n}: begun at any line of the part that was taken back, the list strikes all of it and says that more went above; so does a page of older lines by itself`, bad.slice(0, 2).map(([f, l]) => [f, l.map(marks)]));
    }
    const l2 = own(listOf(scene('twice').slice(36), { at: 36, tail: true })), w2 = l2.filter(isNotice);
    ok(w2.length === 2 && /before this view/.test(textOf(w2[0])) && /^Rewound to before your message/.test(textOf(w2[1])) && l2.filter((m) => m.srcLine < 51 && !isNotice(m)).every((m) => m.rewound) && l2.filter((m) => m.srcLine >= 51).every((m) => !m.rewound || isNotice(m)), 'rewound twice to a row above the list: the second takes back what came since the first, and says that', { notes: w2.map(textOf), marks: l2.map(marks) });
    const bare = REWOUND.filter((n) => listOf(scene(n).slice(36).filter((r) => !isZeros(r)), { at: 36, tail: true }).some((m) => m.srcLine < DONE[n][0][2] && m.rewound));
    ok(!bare.length, 'without the row of zeros a parent above the list says nothing', bare);
    const MM2 = withRule('const from = tail && !this.gone.some(([g]) => g === 0) ? null : -1;', 'const from = -1;', 'the part above not thought of', 'part-above');
    const half = own(listOf(scene('first').slice(31), { at: 31, tail: true, MM: MM2 })).filter((m) => m.srcLine < 40);
    ok(half.some((m) => m.rewound) && half.some((m) => !m.rewound), 'RED (a list taken for the whole conversation): back to the very first message, what stands above the first one in view is not struck', half.map(marks));
    // a rewind of our own to a message above the list: its row says it, and the zeros of the program behind it say the same once more
    const recs = scene('terminal'), [t, k, r] = DONE.terminal[0], both = [...recs.slice(36, r), { type: 'last-prompt', explicit: true, rewound: true, cutUuid: recs[t].uuid, leafUuid: recs[k].uuid }, ...recs.slice(r)];
    const once = listOf(both, { at: 36, tail: true }).filter(isNotice), DEAF = M.load('src/message-manager.js', anchored(read('src/message-manager.js'), 'this._chain.cut({ targetUuid, leafUuid, tail: this._isTail() });', 'this._chain.cut({ targetUuid, leafUuid });', 'the chain not told of a cut above'), 'cut-above-untold').MessageManager;
    ok(once.length === 1 && /before this view/.test(textOf(once[0])), 'a rewind of our own to a message above the list is said once', once.map(textOf));
    ok(listOf(both, { at: 36, tail: true, MM: DEAF }).filter(isNotice).length === 2, 'RED (the chain not told of a cut that began above): it is said twice');
    // …and who reads a history too long to be read whole says so to its converter
    const { createTranscriptService } = require(path.join(REPO, 'src/transcript-service.js'));
    const shown = async (fromStart) => (await createTranscriptService({ activeSessions: new Map(), hosts: null, createSessionMessages: () => ({ fromStart, raw: () => lined(recs.slice(36), 36) }) }).page({ backend: 'claude', sessionId: `5eed0000-0000-4000-8000-${fromStart ? '1' : '2'}00000000001`, cwd: DIR })).messages;
    const part = await shown(false), all = await shown(true), above = (l) => own(l).filter((m) => m.srcLine < r && !isNotice(m));
    ok(above(part).length > 0 && above(part).every((m) => m.rewound) && !above(all).some((m) => m.rewound), 'a page of a history whose reader does not reach its start strikes what stands above the press', { part: part.map(marks) });
    ok(/if \(sm\.fromStart === false\) mm\.recordsFromStart = false;[^\n]*\n\s*const viewStamp/.test(read('src/ws-handler.js')) && (read('src/transcript-service.js').match(/if \(sm\.fromStart === false\) mm\.recordsFromStart = false;/g) || []).length === 2, 'and so do the two other readers of a View History window');
  }

  console.log('§5 TWO READERS OF ONE RULE');
  {
    /** A MADE CONVERSATION as the program writes one → { recs, done: the rewinds, by line }: turns with calls made side by side, commands, compactions, rewinds of ours and of the terminal */
    const make = (seed) => {
      let s = seed >>> 0, n = 0, count = 0, tip = null, stands = [], floor = 0;   // stands: the messages that stand; floor: from here on every line does
      const rnd = (k) => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s >>> 8) % k; }, recs = [], done = [];
      const id = () => `5eed${String(seed).padStart(4, '0')}-0000-4000-8000-${String(1000 + ++n).padStart(12, '0')}`, ts = () => new Date(Date.UTC(2026, 11, 27, 6) + recs.length * 1000).toISOString();
      const put = (o, parent = tip) => { const r = { parentUuid: parent, isSidechain: false, ...o, uuid: id(), timestamp: ts() }; recs.push(r); tip = r.uuid; return recs.length - 1; };
      const said = (t) => [t, t, t, [{ type: 'text', text: t }], [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'AA' } }, { type: 'text', text: t }], [{ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: 'AA' } }, { type: 'text', text: t }], [{ text: t, type: 'text' }]][rnd(7)];
      const msg = (t, x = {}) => put({ type: 'user', message: { role: 'user', content: said(t) }, origin: { kind: 'human' }, turnPosition: { promptIndex: ++count, turnIndex: count }, ...x });
      const say = (o) => { const parent = tip, i = msg(o); stands.push({ i, parent, count }); return i; };
      const answer = () => {
        const mid = `msg_${n}`; put({ type: 'assistant', message: { id: mid, role: 'assistant', content: [{ type: 'text', text: `words ${n}` }] } });
        const calls = rnd(4); const asked = Array.from({ length: calls }, (_, k) => [`toolu_${n}_${k}`, put({ type: 'assistant', message: { id: mid, role: 'assistant', content: [{ type: 'tool_use', id: `toolu_${n}_${k}`, name: 'Bash', input: { command: 'ls' } }] } })]).map(([t, i]) => [t, recs[i].uuid]);
        for (const [t, parent] of asked) put({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: t, content: 'a' }] } }, parent);   // calls made side by side: each result hangs on its own call
        if (calls) put({ type: 'assistant', message: { id: `${mid}b`, role: 'assistant', content: [{ type: 'text', text: 'done' }] } });
        if (rnd(2)) put({ type: 'system', subtype: 'turn_duration', durationMs: 1 });
      };
      const between = () => { for (let i = rnd(3); i > 0; i--) put({ type: 'attachment', attachment: { type: 'made', content: 'x' } }); };   // rows of the program's between the first one and the zeros
      const zeros = () => recs.push({ type: 'last-prompt', leafUuid: NO_LEAF, explicit: true, sessionId: 's' });
      const helper = () => recs.push({ parentUuid: null, isSidechain: true, type: 'user', message: { role: 'user', content: 'a helper is asked' }, uuid: id(), timestamp: ts() });
      say('begin'); answer();
      for (let k = 0; k < 14; k++) {
        const what = rnd(10), to = stands[rnd(stands.length)];
        if (what < 4 || !to) { say(`ask ${k}`); if (rnd(8)) answer(); if (!rnd(4)) helper(); continue; }
        if (what === 4) { put({ type: 'system', subtype: 'local_command', content: '<command-name>/context</command-name>' }); put({ type: 'system', subtype: 'local_command', content: '<local-command-stdout>words</local-command-stdout>' }); continue; }
        if (what === 5) {   // a compaction; now and then it writes a stretch a second time
          const end = recs.length, from = Math.max(floor, end - rnd(9)); put({ type: 'system', subtype: 'compact_boundary', compactMetadata: { trigger: 'manual' } }, null); put({ type: 'user', isCompactSummary: true, message: { role: 'user', content: 'what was said' } });
          if (rnd(2)) for (const r of recs.slice(from, end).filter((x) => x.uuid && !x.isSidechain)) { recs.push({ ...r }); tip = r.uuid; }
          floor = recs.length; continue;
        }
        const first = to === stands[0], kept = to.parent;
        const drop = (row) => { done.push([to.i, kept, row]); stands = stands.filter((x) => x.i < to.i); floor = row; };
        if (what === 6) {   // a rewind of ours: its row says it, now and then twice, the next row hangs on the older one, and the zeros may stand behind that; now and then the program takes the rewind back at once
          const row = { type: 'last-prompt', rewound: true, explicit: true, cutUuid: recs[to.i].uuid, leafUuid: kept, sessionId: 's' }, how = rnd(5); recs.push(row);
          if (!how) { recs.push({ type: 'last-prompt', explicit: true, leafUuid: recs[to.i].uuid, sessionId: 's' }); continue; }
          if (how === 1) recs.push({ ...row });
          stands = stands.filter((x) => x.i < to.i); floor = recs.length; if (kept !== null) tip = kept; count = to.count - 1; say(`ours ${k}`); if (rnd(2)) zeros(); answer(); continue;
        }
        if (first) { count = 0; const i = msg(`first again ${k}`), parent = recs[i].parentUuid; drop(i); done[done.length - 1][1] = null; stands.push({ i, parent, count }); between(); zeros(); answer(); continue; }   // back to the very first message: the new one hangs on the last row
        tip = kept; count = to.count - 1;
        if (what === 7 && rnd(2)) { const parent = tip, i = put({ type: 'user', message: { role: 'user', content: '<bash-input>ls</bash-input>' } }); drop(i); stands.push({ i, parent, count: count + 1 }); put({ type: 'user', message: { role: 'user', content: '<bash-stdout>words</bash-stdout><bash-stderr></bash-stderr>' } }); zeros(); say(`after a shell line ${k}`); answer(); continue; }
        if (what === 7) { const i = put({ type: 'system', subtype: 'local_command', content: '<command-name>/context</command-name>' }); drop(i); put({ type: 'user', isMeta: true, message: { role: 'user', content: 'words of the command' } }); zeros(); say(`after a command ${k}`); answer(); continue; }
        const parent = tip, i = msg(`again ${k}`); drop(i); stands.push({ i, parent, count }); between(); zeros(); if (rnd(6)) answer();
      }
      return { recs, done: done.map(([t, kept, r]) => [recs[t].uuid, kept, recs[r].uuid]) };
    };
    /** what the list of a conversation cut off its chain, by ids */
    const byList = (recs, MM = MessageManager) => { const mm = new MM('rw'), out = [], take = mm._takeBack; mm._takeBack = function (cut, ...x) { out.push([cut.target, cut.kept, cut.row]); return take.call(this, cut, ...x); }; mm.convertHistory(lined(recs)); return out; };
    const byLines = (FO, name, recs) => FO.create().cuts(fileOf(name, recs)).filter((r) => r.behind).map((r) => [r.cutUuid, r.leafUuid, r.behind, r.line]);
    const run = (FO) => {
      const bad = []; let cuts = 0;
      for (let seed = 1; seed <= 60; seed++) {
        const { recs, done } = make(seed), list = byList(recs), lines = byLines(FO, `made-${seed}`, recs); cuts += done.length;
        const place = lines.every(([, , row, l]) => recs[l].uuid === row);
        if (J(list) !== J(done) || J(lines.map((x) => x.slice(0, 3))) !== J(done) || !place) bad.push({ seed, done: done.length, list: firstOdd(done.map(J), list.map(J)), lines: firstOdd(done.map(J), lines.map((x) => J(x.slice(0, 3)))), place });
      }
      return { bad, cuts };
    };
    const good = run(FOLDS);
    ok(good.cuts > 120 && !good.bad.length, `sixty made conversations with ${good.cuts} rewinds in the terminal: the reader that is told every row and the one that reads by lines both find each, and nothing else`, good.bad.slice(0, 3));
    const scenes = SCENES.filter((n) => { const recs = scene(n), uuid = (l) => (l === null ? null : recs[l].uuid); return J(byLines(FOLDS, `s-${n}`, recs)) !== J(DONE[n].map(([t, k, r]) => [uuid(t), uuid(k), uuid(r), r])); });
    ok(!scenes.length, 'and in the ten scenes: the message taken back, the row it hung on, the first row behind the press', scenes);
    const FT = read('src/transcript-folds.js'), TWICE = M.load('src/transcript-folds.js', anchored(FT, 'if (g) { k = g[1] - 1; continue; }', '', 'what an earlier rewind took read again'), 'gone-read'), UNREAD = M.load('src/transcript-folds.js', anchored(FT, 'if (r && r.answer) break; }', 'if (r) break; }', 'one row above the proof'), 'one-row');
    const reds = [run(TWICE).bad.length, run(UNREAD).bad.length];
    ok(reds[0] > 3 && reds[1] > 10, 'RED (what an earlier rewind took back read once more; of the rows above a proof the last one alone): the reader by lines names another message, or misses the rewind', reds);
    const grown = [];
    for (let seed = 1; seed <= 20; seed++) {   // asked, the file grown by the rest of its lines, asked again
      const { recs, done } = make(seed), fo = FOLDS.create(), at = 1 + (seed * 37) % (recs.length - 2), fp = fileOf(`grown-${seed}`, recs.slice(0, at)); fo.cuts(fp); fs.appendFileSync(fp, recs.slice(at).map(J).join('\n') + '\n');
      const got = fo.cuts(fp).filter((r) => r.behind).map((r) => [r.cutUuid, r.leafUuid, r.behind]); if (J(got) !== J(done)) grown.push([seed, at, firstOdd(done.map(J), got.map(J))]);
    }
    ok(!grown.length, 'a file asked, grown and asked again answers as one asked once', grown.slice(0, 3));
    /** …the bytes an id costs after the cuts were asked: a whole look at the file where the column of its ids is not there yet */
    const after = (n) => { const fo = FOLDS.create(), recs = scene(n), fp = fileOf(`cost-${n}`, recs); fo.cuts(fp); const was = fo.stats.bytesRead; fo.idLines(fp, recs.find((r) => r.uuid).uuid); return fo.stats.bytesRead - was >= fs.statSync(fp).size; };
    ok(after('control') === true && after('terminal') === false, 'a conversation with no row of zeros is read no further than for its cuts', { control: after('control'), terminal: after('terminal') });
  }

  console.log('§6 A WINDOW\'s OWN LIST');
  {
    const grow = async (NZ, n, stops) => {
      const recs = scene(n), L = VL.viewList({ id: 'w', conv: 'c', start: { dev: 1, ino: 1, byte: 0 }, head: { head: 'h', len: 1 } }), said = [];
      for (const to of stops) { const d = VL.draft(L), mm = NZ.createMessageManager('claude', 'rw'); await NZ.convertWithCards(mm, lined(recs.slice(0, to)), [], { view: d }); VL.commit(L, { out: d.out }); said.push(mm.messages.map((m) => m.id)); }
      return said;
    };
    const judge = async (NZ) => {
      const out = {};
      for (const n of REWOUND.filter((x) => x !== 'twice')) {
        const recs = scene(n), r = DONE[n][0][2], proof = recs.findIndex(isZeros), all = LISTS.get(n), note = all.find(isNotice).id, bad = [];
        for (let to = r + 1; to <= proof; to++) { const [a, b, c] = await grow(NZ, n, [to, recs.length, recs.length]); if (J(b.slice(0, a.length)) !== J(a) || b.indexOf(note) < a.length || J([...b].sort()) !== J(all.map((m) => m.id).sort()) || J(b) !== J(c)) bad.push([to, a.length, b.indexOf(note)]); }
        const [, late] = await grow(NZ, n, [r, recs.length]); if (J(late) !== J(all.map((m) => m.id))) bad.push(['before the first row', late.indexOf(note)]);
        out[n] = bad;
      }
      return out;
    };
    const good = await judge(N);
    ok(Object.values(good).every((x) => !x.length), 'answered at any line between the first row and the zeros: every card it counted keeps its place, the line of the rewind comes behind them; answered before that row, the line stands before it', good);
    const MOVES = M.load('src/normalizers.js', anchored(read('src/normalizers.js'), '    if (view.flushAt.has(i) && mm._backAt) mm._backAt.stays = true;', '', 'what was counted not kept'), 'counted-moves');
    ok(Object.values(await judge(MOVES)).some((x) => x.length > 0), 'RED (what was counted not kept): a card the window counted moves down by one');
  }
} catch (e) { ok(false, 'the suite ran to its end', (e && e.stack) || String(e)); }
finally { try { pool.close(); } catch { } }
report();
