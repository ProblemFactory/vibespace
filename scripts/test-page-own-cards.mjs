#!/usr/bin/env node
// WHAT NO FILE GIVES BACK STANDS IN ITS PLACE (E8 cut (ii), the other half of unit 10; lane lg-vault-file, 主开发 r16001) — in-process, over made-up
// claude transcripts, the product's own load (src/normalizers.js rebuildHistory), its own route (src/routes/sessions.js) and the REAL
// transcript service over its pool's workers. THE ORACLE is the product itself: the same conversation with the same stores, its file loaded
// WHOLE, draws every card at its own moment; a load of the file's newest part and its pages by line must give the same cards in that order.
//   §1 THE TABLE: every kind a store gives back × the loaded part, an older page, where two pages meet, a jump, a newer page
//   §2 EACH ONCE: two pages that meet at any line; times equal to a record's, records with no time, a file whose times go back
//   §3 THE PILE goes only where the older pages can bring the cards: no line of the load's start known, another agent, a paired machine, a view keep it
//   §4 WHAT STILL WAITS stays in the list, whatever its age, and no page draws it a second time
//   §5 TWO DEVICES with different loaded parts each show every card once
//   §6 THE LIST's OWN CARDS OF NO RECORD between the records of a jump's page
//   §7 A REWIND: a card that came before the press is taken back with what it stood among, one that came after stands
//   §8 THE SEARCH finds such a card, and the jump to its hit shows it
//   §9 WHAT CHANGES AFTER THE LOAD: a message cleared, a proposal told, a file written again, a browser record that came late
//   §10 WHO MAY SEE THEM, WHAT A PAGE READS, and a look that failed is said
//   §11 RED COPIES of the parts whose wrong form was met or is near; the others are held by the exact comparison of their own sections
import { anchored } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { laneOut } from './lib/lane-out.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mod = (rel) => require(path.join(REPO, rel));
const { ok, report } = checker();
const J = (x) => JSON.stringify(x), clock2 = () => performance.now();
const HOME = os.homedir(), CWD = path.join(HOME, 'work', 'harbour');
const CX = mod('src/adapters/codex.js'), SS = mod('src/session-store.js'), N = mod('src/normalizers.js'), GC = mod('src/group-card.js'), NR = mod('src/notice-ring.js'), AF = mod('src/artifacts.js'), RT = mod('src/routes/sessions.js');
const { slabCardsToDraw, holdNames, notPlacedWords } = await import(pathToFileURL(path.join(REPO, 'src/lib/history-causes.js')).href);
const pool = CX.transcriptPool();

// ── THE ROUTE as the hub mounts it, over the live set `LIVE` ──
const LIVE = new Map();
const LINES = mod('src/server/card-lines.js');
const HOMES = mod('src/card-homes.js');
const doorOf = (R) => {
  R.setup({ activeSessions: LIVE, webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (x) => new SS.SessionMessages(x, undefined, {}), BUFFERS_DIR: path.join(HOME, 'buffers'), PERMISSION_MODES: [], hosts: null, serverSetting: () => undefined });
  return R.router.stack.filter((x) => x.route && x.route.path === '/api/session-history-gap' && x.route.methods.get).pop().route.stack[0].handle;
};
// The door the legs ask: the product's own but for the bound of a look, two seconds, which one of a few hundred looks can pass on a loaded
// machine; §10 asks the door AS IT SHIPS. `route` / `lines`: the edits of a red copy
const MUT = mutantCopies('page-own-cards', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const changed = (rel, edits, tag) => edits.reduce((s, [from, to]) => anchored(s, from, to, `${tag}: ${rel}`), read(rel));
const doorWith = (tag, { route = [], lines = [] } = {}) => {
  const at = MUT.write('src/server/card-lines.js', changed('src/server/card-lines.js', [['const CUTS_WAIT_MS = 2000,', 'const CUTS_WAIT_MS = 60000,'], ...lines], tag), tag, { esm: false });
  return doorOf(MUT.load('src/routes/sessions.js', changed('src/routes/sessions.js', [["const HELD = require('../server/card-lines.js');", `const HELD = require(${J(at)});`], ...route], tag), tag));
};
const shipped = doorOf(RT), handle = doorWith('patient');
/** `on` = false: THE HUB's OWN PAGE (E1's slab), as where the walk's lane has none for it (scripts/lib/lane-out.mjs) */
/** `file` = the mark an earlier answer gave of the file the lines are of, as the page sends it: with it a page by line is answered whether the conversation's session is there or not */
const ask = async (w, query, { on = true, door = handle, file = null } = {}) => {
  let status = 200, body = null;
  const res = { status(n) { status = n; return res; }, json(x) { body = JSON.parse(J(x)); return res; }, set() { return res; }, setHeader() { }, on() { }, end() { } };
  const go = () => door({ query: { backend: 'claude', backendSessionId: w.conv, cwd: CWD, mark: '1', sid: w.sid, ...(file ? { file } : {}), ...query }, headers: {}, on() { } }, res);
  await (on ? go() : laneOut(CX, go));
  return { status, ...(body || {}) };
};
const ROADS = {
  older: (w, from, to, on, o) => ask(w, { endLine: String(to), count: String(to - from) }, { on, ...o }),
  jump: (w, from, to, on, o) => ask(w, { startLine: String(from), count: String(to - from), whole: '1' }, { on, ...o }),
};
const ROAD2 = [true, false];   // the range's cards, the old slab

// ── made-up records: line i is said at minute i ──
let uN = 0, nS = 0;
const MIN = 60000, T0 = Date.UTC(2026, 11, 22, 6), when = (i) => T0 + i * MIN;
const uid = () => `7b7e0000-0000-4000-8000-${String(++uN).padStart(12, '0')}`;
const sess = () => `7b7e0000-0000-4000-9000-${String(++nS).padStart(12, '0')}`;
const stampOf = (t) => (t === null ? {} : { timestamp: new Date(t).toISOString() });
const typed = (t, text) => ({ type: 'user', uuid: uid(), ...stampOf(t), message: { role: 'user', content: text } });
const said = (t, text) => ({ type: 'assistant', uuid: uid(), ...stampOf(t), message: { id: `msg_${uN}`, role: 'assistant', model: 'claude-x', content: [{ type: 'text', text }] } });
/** a conversation of these moments, asked and answered in turn; null = a record that says no time */
const chat = (times) => times.map((t, i) => (i % 2 ? said(t, `answer ${i}`) : typed(t, `question ${i}`)));
const minutes = (n) => Array.from({ length: n }, (_, i) => when(i));

// ── THE STORES, each put as its own module keeps it ──
const BROWSER = new Map(), PROPOSALS = new Map(), LOST = new Map();
const listOf = (map) => ({ session }) => map.get(session) || [];
N.setBrowserCardSource(listOf(BROWSER)); N.setProposalCardSource(listOf(PROPOSALS)); N.setWritesLostSource(listOf(LOST));
const put = (map, s, c) => map.set(s, [...(map.get(s) || []), c]);
/** a store's own id for a card: of its moment and words, so two conversations filled alike hold the same cards */
const hex = (...of) => { let h = 5381; for (const ch of J(of)) h = (Math.imul(h, 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(16).padStart(8, '0'); };
const proposal = (state, at) => ({ type: 'browser_proposal', id: `bl-${hex(state, at)}`, at, browserKey: 'bk-0000000a', host: 'example.com', url: 'https://example.com/', why: 'sign-in-refused', evidence: 'the page said no', tier: 2, site: '', plan: { kind: 'none', why: null, profileLabel: null }, state, decided: null, progress: null, outcome: null, told: false, digest: '' });
const KINDS = {
  'a group\'s message': (s, at, word) => { const group = { id: `g-${hex(at, word)}`, name: 'the harbour', at, from: 'Ada' }; GC.ringAdd(s._groupCards || (s._groupCards = []), { k: GC.cardKey(group), at, card: { fromName: 'Ada', text: word, group, shownAt: at } }); },
  'a notice of VibeSpace\'s own': (s, at, word) => { s._noticeCards = NR.addNotice(s._noticeCards, { card: { fromName: 'VibeSpace', text: word, kind: 'notification' }, at, msg: null }).ring; },
  'the counted line': (s, at) => { const r = s._noticeCards || (s._noticeCards = { list: [], dropped: 0, bytes: 0, droppedAt: 0, droppedSeq: 0, seq: 0 }); r.dropped = 3; r.droppedAt = at; r.droppedSeq = 0; },
  'a browser session\'s start': (s, at, word) => put(BROWSER, s, { id: `bs:${word}:start`, phase: 'start', at, session: `bs-${hex(at, word)}`, browserKey: 'bk-0000000a', profileId: null, label: word }),
  'a settled proposal': (s, at) => put(PROPOSALS, s, proposal('rejected', at)),
  'a warning of lost writes': (s, at) => put(LOST, s, { type: 'writes_lost', at, record: { type: 'system', subtype: 'session_writes_lost', uuid: uid(), error_code: 'ENOSPC', lost: ['transcript'] } }),
  'a deliverable': (s, at, word) => { s._artifacts = AF.apply(s._artifacts || {}, { op: 'write', path: `/tmp/harbour/${word.replace(/\W+/g, '-')}.html`, host: '', at }).rows; },
};
/** which of them a card is, or null: a card of a record */
const kindOf = (m) => (m.peerGroup ? 'a group\'s message' : m.ownNotice ? 'a notice of VibeSpace\'s own' : m.noticeKind === 'notices-dropped' ? 'the counted line' : m.noticeKind === 'browser-session' ? 'a browser session\'s start' : m.noticeKind === 'browser-proposal' ? 'a settled proposal'
  : m.noticeKind === 'artifact' ? 'a deliverable' : m.noticeKind === 'harness-informational' && m.content[0].say === 'writes-lost' ? 'a warning of lost writes' : null);

// ── one conversation: its file, its stores, its load ──
const bytesTo = (recs, k) => recs.slice(0, k).reduce((n, r) => n + Buffer.byteLength(J(r)) + 1, 0);
/** `from`: the line the load begins at (its stamp as the reader's own `raw` hands it on; 0 = the whole file); `stores(session)` fills the stores */
const world = async (recs, { from = 0, stores = () => { }, session = {}, presses = null, stamped = true, live = true, records = (r) => r, by = N } = {}) => {
  const w = { sid: sess(), conv: sess(), recs, from };
  w.fp = SS.transcriptPathOf(w.conv, CWD);
  fs.mkdirSync(path.dirname(w.fp), { recursive: true }); fs.writeFileSync(w.fp, recs.map((r) => J(r)).join('\n') + '\n');
  const st = fs.statSync(w.fp);
  w.session = { backend: 'claude', claudeSessionId: w.conv, backendSessionId: w.conv, cwd: CWD, clients: new Map(), _normalizer: by.createMessageManager('claude', w.sid, { threadId: w.conv }), ...session };
  if (presses) w.session._normalizer._rewindPresses = presses;
  stores(w.session);
  const all = records(recs.slice(from).map((r) => JSON.parse(J(r))));
  const taken = stamped ? SS.SessionMessages.prototype.raw.call({ _whole() { }, _residentStart: { ino: st.ino, dev: st.dev, byte: bytesTo(recs, from), skipped: 0, runCut: null, held: false }, _all: all }) : all;
  await by.rebuildHistory(w.session, w.sid, taken, { fromStart: from === 0 });
  if (live) LIVE.set(w.sid, w.session);
  w.list = () => w.session._normalizer.messages;
  return w;
};
/** the line of a card's record: by its uuid, else (a live answer wears the stream's placeholder) by its message's id */
const lineOf = (w, m) => { const by = w.recs.findIndex((r) => r.uuid === m.uuid), mid = by < 0 && /:m:(msg_\d+)$/.exec(String(m.id)); return mid ? w.recs.findIndex((r) => r.message && r.message.id === mid[1]) : by; };
/** what a card is, compared across two conversations: a record's by its line, a store's by its words (its own id only where the store names it) */
const sig = (w, m) => { const k = kindOf(m), l = k ? -1 : lineOf(w, m); return J(k ? [k, m.ts, m.content, m.rewound || null] : [l < 0 ? m.noticeKind || m.role : l, m.rewound || null]); };
const sigs = (w, cards, only = null) => (cards || []).filter((m) => !only || !kindOf(m) || kindOf(m) === only).map((m) => sig(w, m));
/** the whole load's cards of the lines [a, b): from line a's own card (the head: from the first card) up to line b's (the end: to the last) */
const segment = (W, a, b) => {
  const L = W.list(), first = (n) => { const i = L.findIndex((m) => !kindOf(m) && lineOf(W, m) >= n); return i < 0 ? L.length : i; };
  return L.slice(a === 0 ? 0 : first(a), b >= W.recs.length ? L.length : first(b));
};
/** what a page read DOWNWARD adds to the cards drawn (src/lib/chat-view-seek.js _loadLaterGap): all it brings, but a card the hub laid itself that stands there */
const underneath = (cards, more) => { const ids = new Set(cards.map((m) => m.id)); return (more || []).filter((m) => !(m.aside && ids.has(m.id))); };
/** the older pages of a load, read upward as a person scrolls: `count` lines each */
const upward = async (w, count, on) => { const pages = []; for (let end = w.from, i = 0; end > 0 && i < 60; i++) { const r = await ROADS.older(w, Math.max(0, end - (Array.isArray(count) ? count[i] ?? end : count)), end, on); pages.unshift(r); if (!Number.isFinite(r.fromLine) || r.fromLine >= end) break; end = r.fromLine; } return pages; };

/** a group's message cleared while its conversation is loaded again: at the reading of the notices, which comes after the load took its copies of the ring */
const clearedMeanwhile = async (by) => {
  const recs = chat(minutes(16)), v = await world(recs, { from: 8, by, stores: (s) => { KINDS['a group\'s message'](s, when(3), 'a word to clear'); } }), key = v.session._groupCards[0].k;
  const again = SS.SessionMessages.prototype.raw.call({ _whole() { }, _residentStart: v.session._residentStart, _all: recs.slice(8).map((r) => JSON.parse(J(r))) }); let cleared = 0;
  Object.defineProperty(v.session, '_noticeCards', { configurable: true, get() { if (v.session._rebuildQueue && !cleared++) by.redactGroupCards(v.session, [key], 'cleared'); return null; } });
  await by.rebuildHistory(v.session, v.sid, again, { fromStart: false });
  if (cleared !== 1) return `cleared ${cleared} times`;
  return (await ROADS.older(v, 0, 8, true)).messages.filter((m) => m.peerGroup).map((m) => [m.content[0].text, m.peerCleared || false]);
};

// a section that throws is a red of its own, and the sections after it still run
const section = async (fn) => { try { await fn(); } catch (e) { ok(false, `the section threw, its later legs did not run: ${e && e.stack}`); } };

try {
  console.log('§1 THE TABLE: every kind a store gives back, in its place');
  await section(async () => {
    const N_LINES = 40, FROM = 24, recs = chat(minutes(N_LINES));
    // each kind at five moments: before the first record, inside an older page, where two pages meet (line 16), right above the loaded part, inside it; a
    // deliverable at the last four: of a time before a file's first record the whole load draws none (src/artifacts.js cardPlacement: the chip is its home; a gap of its own, older than the pages),
    // the older pages lay it at the head (§2, the last leg)
    const MOMENTS = [-5, 10, 15, 23, 30], names = Object.keys(KINDS), many = names.filter((k) => k !== 'the counted line'), momentsOf = (k) => (k === 'a deliverable' ? MOMENTS.slice(1) : MOMENTS);
    const fill = (s) => { for (const m of MOMENTS) many.forEach((k, i) => { if (momentsOf(k).includes(m)) KINDS[k](s, when(m) + 10000 + i * 5000, `${k} of minute ${m}`); }); };
    const w = await world(recs, { from: FROM, stores: fill }), W = await world(recs, { stores: fill, live: false });
    ok(many.every((k) => W.list().filter((m) => kindOf(m) === k).length === momentsOf(k).length) && W.list().filter((m) => !kindOf(m)).length === N_LINES, 'a premise: the whole file\'s load draws each kind at its moments, and every record', many.map((k) => [k, W.list().filter((m) => kindOf(m) === k).length]));
    const cell = async (name, kinds, x, X) => {
      const got = {};
      const see = async (road, on, cards, a, b) => { for (const k of kinds) { const g = sigs(x, cards, k), want = sigs(X, segment(X, a, b), k); (got[k] = got[k] || []).push(J(g) === J(want) ? null : { road, on, missing: want.filter((s) => !g.includes(s)).slice(0, 2), more: g.filter((s) => !want.includes(s)).slice(0, 2), n: [g.length, want.length] }); } };
      if (name === 'the loaded part') await see('list', null, x.list(), FROM, N_LINES);
      else for (const on of ROAD2) {
        if (name === 'an older page') { const p = await upward(x, FROM, on); await see('older', on, p.flatMap((r) => r.messages || []), 0, FROM); }
        if (name === 'where two pages meet') { const p = await upward(x, on ? 8 : 10, on);   /* a slab leaves the question and the answer it would begin at to the page above: two lines more, the same three pages */ for (const r of p) await see(`older ${r.fromLine}..${r.toLine}`, on, r.messages, r.fromLine, r.toLine); if (p.length !== 3) got.pages = [p.length]; }
        if (name === 'a jump') { const r = await ROADS.jump(x, 9, 20, on); await see('jump', on, r.messages, r.fromLine, r.toLine); }
        if (name === 'a newer page') { const r = await ROADS.jump(x, 13, 33, on); await see('newer', on, r.messages, r.fromLine, r.toLine); }
      }
      return got;
    };
    const one = {};
    for (const m of [10, 15, 23, 30]) { const st = (s) => KINDS['the counted line'](s, when(m) + 10000); one[m] = [await world(recs, { from: FROM, stores: st }), await world(recs, { stores: st, live: false })]; }
    for (const name of ['the loaded part', 'an older page', 'where two pages meet', 'a jump', 'a newer page']) {
      const got = await cell(name, many, w, W), line = {};
      for (const [m, [x, X]] of Object.entries(one)) for (const [k, v] of Object.entries(await cell(name, ['the counted line'], x, X))) line[`${k} of minute ${m}`] = v;
      for (const k of many) ok(got[k].every((v) => v === null) && !got.pages, `${name}: ${k} — each one the whole load draws there, in its place, and no other`, got[k].filter(Boolean).slice(0, 2));
      ok(Object.values(line).every((l) => l.every((v) => v === null)), `${name}: the counted line — in its place, and nowhere else`, Object.entries(line).filter(([, l]) => l.some(Boolean)).slice(0, 2));
    }
    // the ids: a store's card goes by the id its maker gives it, on the page as in the list, and no page mints one id twice
    const pages = (await upward(w, 24, true)).flatMap((r) => r.messages || []), part = (m) => String(m.id).slice(String(m.id).indexOf(':') + 1), own = pages.filter((m) => /^(gm|bs|bp|af):/.test(part(m)));
    ok(own.length === 4 * 4 - 1 && own.every((m) => String(m.id).startsWith(`${w.sid}:`)) && own.every((m) => W.list().some((x) => part(x) === part(m))) && new Set(pages.map((m) => m.id)).size === pages.length, 'a store\'s card wears the id its maker gives it, under this conversation\'s own prefix, and no two cards of the pages share one', { own: own.length, all: pages.length, ids: new Set(pages.map((m) => m.id)).size });
  });

  console.log('§2 EACH ONCE, WHEREVER TWO PAGES MEET');
  await section(async () => {
    const FROM = 12, N_LINES = 16, group = 'a group\'s message';
    /** groups at these moments; a page's cut at every line of the older part: how often each card stands over the two pages and the list, and
     *  whether they stand in the whole load's order (`of`: the cards that order is asked of) */
    const over = async (times, moments, of = () => true) => {
      const recs = chat(times), st = (s) => moments.forEach((t, i) => { KINDS[group](s, t - GC.PLACE_SLACK_MS, `word ${i}`); KINDS['a browser session\'s start'](s, t, `look ${i}`); KINDS['a deliverable'](s, t, `file ${i}`); });
      const w = await world(recs, { from: FROM, stores: st }), W = await world(recs, { stores: st, live: false }), off = [], order = [], astray = []; let laid = 0;
      for (let c = 1; c < FROM; c++) {
        const on = c % 2 === 0, pages = await upward(w, [FROM - c], on), cards = [...pages.flatMap((r) => r.messages || []), ...w.list()], n = {};
        for (const m of cards) if (kindOf(m)) { const k = J([kindOf(m), m.content]); n[k] = (n[k] || 0) + 1; }
        const twice = Object.entries(n).filter(([, v]) => v !== 1).length;
        if (twice || Object.keys(n).length !== 3 * moments.length) off.push({ c, on, seen: Object.keys(n).length, of: 3 * moments.length, twice });
        if (J(sigs(w, cards.filter(of))) !== J(sigs(W, W.list().filter(of)))) order.push(c);
        // THE PLACE BY THE TIMES AROUND IT, for the files where the whole load is no measure: on the pages the record above a card is older than it, the one below is not
        const file = pages.flatMap((r) => r.messages || []), timeOf = (m) => (kindOf(m) ? null : times[lineOf(w, m)]), placeOf = (m) => m.ts + (kindOf(m) === group ? GC.PLACE_SLACK_MS : m.noticeKind === 'artifact' ? 1 : 0);
        file.forEach((m, i) => { if (!kindOf(m)) return; laid++; const up = file.slice(0, i).findLast((x) => Number.isFinite(timeOf(x))), down = file.slice(i + 1).find((x) => Number.isFinite(timeOf(x))); if ((up && timeOf(up) >= placeOf(m)) || (down && timeOf(down) < placeOf(m))) astray.push([c, kindOf(m), up ? lineOf(w, up) : null, down ? lineOf(w, down) : null]); });
      }
      return { off, order, astray, laid };
    };
    const mid = Array.from({ length: N_LINES }, (_, i) => when(i) + 30000);
    const plain = await over(minutes(N_LINES), mid);
    ok(plain.off.length === 0 && plain.order.length === 0 && plain.astray.length === 0 && plain.laid > 300, 'a card between any two records: once, on one of the two pages or in the list, in the whole load\'s order', plain);
    const same = await over(minutes(N_LINES), minutes(N_LINES));
    ok(same.off.length === 0 && same.order.length === 0 && same.astray.length === 0, 'a card of the very moment of a record: once, on the side of it the whole load gives it', same);
    const bare = minutes(N_LINES).map((t, i) => ([3, 4, 5, 9, 11].includes(i) ? null : t)), none = await over(bare, mid, (m) => m.noticeKind !== 'artifact');   // the whole load itself lays a deliverable above a record of no time, whose card wears the time of the reading (AF.timeSlot)
    ok(none.off.length === 0 && none.order.length === 0 && none.astray.length === 0, 'records that say no time, at a page\'s edge too: once, before the next record that says one', none);
    // a resume after a clock was set back: the times fall by an hour in the middle and climb again
    const back = minutes(N_LINES).map((t, i) => (i >= 6 ? t - 60 * MIN : t)), fell = await over(back, [...mid, ...mid.map((t) => t - 60 * MIN)]);
    ok(fell.off.length === 0 && fell.astray.length === 0 && fell.laid > 100, 'a file whose times go back: each card stands once, on one page or in the list, and on the pages between a record older than it and one that is not', { off: fell.off, astray: fell.astray.slice(0, 4), laid: fell.laid });
    // …its order is not the whole load's, and need not be: that one lays a card at the FIRST record of its time or later, and after a fall the first is the file's top, an hour of lines above its neighbours in time
    ok(fell.order.length > 0, 'a premise: there the whole load itself lays them elsewhere, so the times around each card are the measure');
    const head = await over([null, null, ...minutes(N_LINES).slice(2)], [when(-3), when(0), when(1) + 1000], (m) => m.noticeKind !== 'artifact');   // the whole load draws no card for a deliverable older than the file (the leg after the next)
    ok(head.off.length === 0 && head.order.length === 0 && head.astray.length === 0, 'a card older than the file\'s first time stands once, on the page of the file\'s head, in the whole load\'s order', head);
    // the load's own edge: its first record says a later time than its second, and a card's moment lies between the two
    const edge = await over(minutes(N_LINES).map((t, i) => (i === FROM ? when(FROM + 1) + 30000 : t)), [when(FROM - 1) + 30000, when(FROM + 1) + 15000, when(FROM + 1) + 45000]);
    ok(edge.off.length === 0 && edge.order.length === 0 && edge.astray.length === 0, 'a load whose first record is later than its second, a card between the two times: once, right above the loaded part, in the whole load\'s order', edge);
    // A DELIVERABLE OF A TIME BEFORE THE FILE's FIRST RECORD: a whole load draws no card for it (src/artifacts.js cardPlacement, older than these pages: the chip
    // is its home). The first page draws it, and the card is the right one of the two (主开发 r16263)
    const early = chat(minutes(N_LINES)), made = (s) => KINDS['a deliverable'](s, when(-5), 'an old chart'), files = (cards) => (cards || []).filter((m) => kindOf(m) === 'a deliverable').length;
    const drawn = async (by) => {
      const x = await world(early, { from: FROM, stores: made, by }), out = [files(x.list())];
      for (const on of ROAD2) { const p = await upward(x, 5, on); out.push([files(p[0].messages.slice(0, 1)), files(p.flatMap((r) => r.messages || []))]); }
      return out;
    };
    const NOPAGE = MUT.load('src/normalizers.js', changed('src/normalizers.js', [['{ if (Number(block.firstAt) > 0) leftToPages(mm, block); return null; }', 'return null;']], 'an-old-file-on-no-page'), 'an-old-file-on-no-page');
    const whole = await world(early, { stores: made, live: false }), now = await drawn(N), none1 = await drawn(NOPAGE);
    ok(files(whole.list()) === 0 && J(now) === J([0, [1, 1], [1, 1]]) && J(none1) === J([0, [0, 0], [0, 0]]), 'a file the agent made before the conversation\'s first record: a whole load has no card for it, the older pages lay it once, first on the first page; RED (not kept for the pages): on none', { whole: files(whole.list()), now, none1 });
  });

  console.log('§3 THE PILE GOES ONLY WHERE THE OLDER PAGES CAN BRING THE CARDS');
  await section(async () => {
    const recs = chat(minutes(16)), names = Object.keys(KINDS).filter((k) => k !== 'a deliverable'), fill = (s) => names.forEach((k, i) => KINDS[k](s, when(3) + 10000 + i * 5000, `${k} long ago`));
    const pile = (w) => w.list().filter((m) => kindOf(m)).map(kindOf).sort();
    const served = await world(recs, { from: 8, stores: fill });
    ok(pile(served).length === 0 && lineOf(served, served.list()[0]) === 8, 'a load of a file\'s newest part begins with its own first record: nothing older is heaped above it', pile(served));
    const noStamp = await world(recs, { from: 8, stores: fill, stamped: false });
    ok(pile(noStamp).length === names.length, 'a load that does not know which line it begins at keeps them all above its first record', pile(noStamp));
    const whole = await world(recs, { from: 0, stores: fill });
    ok(pile(whole).length === names.length && lineOf(whole, whole.list()[0]) === 0, 'a file loaded whole has them at their own moments', pile(whole));
    const far = await world(recs, { from: 8, stores: fill, session: { host: 'm1' } });
    ok(pile(far).length === names.length, 'a paired machine\'s conversation keeps them: its pages are the machine\'s', pile(far));
    const cards = [], x = { session: served.session };
    N.setBrowserCardSource((q) => (q.conversationId === 'c-view' ? BROWSER.get(x.session) : [])); N.setWritesLostSource((q) => (q.conversationId === 'c-view' ? LOST.get(x.session) : []));
    const V = N.createMessageManager('claude', 'gap', { threadId: 'c-view' });
    cards.push(...await N.convertWithCards(V, recs.slice(8).map((r) => ({ ...r })), N.browserCardsFor({ conversationId: 'c-view' }), {}));
    N.setBrowserCardSource(listOf(BROWSER)); N.setWritesLostSource(listOf(LOST));
    ok(cards.filter(kindOf).length === 2, 'a stopped conversation\'s own window keeps them', cards.map(kindOf));
    // another agent, whose load says no line of its start: Codex's rollout, and one whose wrapper writes its own
    for (const [backend, rec] of [['codex', (i) => ({ timestamp: new Date(when(i)).toISOString(), type: 'event_msg', payload: { type: 'user_message', message: `ask ${i}` } })], ['opencode', (i) => ({ type: 'acp', ts: new Date(when(i)).toISOString(), method: 'session/update', params: {} })]]) {
      const s = { backend, backendSessionId: sess(), cwd: CWD, clients: new Map(), _normalizer: null }, sid = sess();
      s._normalizer = N.createMessageManager(backend, sid, {}); fill(s);
      await N.rebuildHistory(s, sid, [rec(8), rec(9)], {});
      const got = s._normalizer.messages.filter((m) => kindOf(m)).map(kindOf).sort();
      ok(['a group\'s message', 'a browser session\'s start', 'a settled proposal'].every((k) => got.includes(k)), `${backend}: its load keeps them above its first record`, got);
    }
  });

  console.log('§4 WHAT STILL WAITS STAYS IN THE LIST');
  await section(async () => {
    const recs = chat(minutes(16)), offer = { accountKey: 'acc-1', accountLabel: 'harbour', scope: 'week', resetAt: when(9999), available: 1, mode: 'ask' };
    const waits = (s) => { for (const st of ['open', 'approved', 'failed']) put(PROPOSALS, s, proposal(st, when(2))); put(PROPOSALS, s, proposal('rejected', when(4))); };
    const w = await world(recs, { from: 8, stores: waits }), states = (cards) => cards.filter((m) => m.noticeKind === 'browser-proposal').map((m) => m.content[0].state).sort();
    ok(J(states(w.list())) === J(['approved', 'failed', 'open']), 'a proposal nobody answered, one that runs and one that failed (its buttons are live) stay in the list; the settled one is an older page\'s', states(w.list()));
    for (const on of ROAD2) { const p = (await upward(w, 8, on)).flatMap((r) => r.messages || []); ok(J(states(p)) === J(['rejected']), `…and the older page draws the settled one alone (${on ? 'the range\'s cards' : 'the old slab'})`, states(p)); }
    // an offer with its button is the ring's own word for «waits»: read there, never guessed here
    const ring = NR.addNotice(null, { card: { fromName: 'VibeSpace', text: 'a reset is on offer', kind: 'notification', resetCredit: offer }, at: when(3), msg: null }).ring, open = NR.isWaiting(ring.list[0]);
    const o = await world(recs, { from: 8, stores: (s) => { s._noticeCards = ring; } }), inList = o.list().some((m) => m.ownNotice), inPage = (await upward(o, 8, true)).flatMap((r) => r.messages || []).some((m) => m.ownNotice);
    ok(open === true && inList && !inPage, 'an offer whose button waits (the ring\'s own word) stands in the list, and on no page', { inList, inPage, open });
    const ASLEEP = MUT.load('src/normalizers.js', changed('src/normalizers.js', [["c.type === 'vs-notice' && NR.isWaiting(c.entry)", 'false']], 'no-offer-waits'), 'no-offer-waits');
    const z = await world(recs, { from: 8, by: ASLEEP, stores: (s) => { s._noticeCards = NR.addNotice(null, { card: { fromName: 'VibeSpace', text: 'a reset is on offer', kind: 'notification', resetCredit: offer }, at: when(3), msg: null }).ring; } });
    ok(!z.list().some((m) => m.ownNotice), 'RED (a waiting notice not asked): the offer and its button leave the list', z.list().filter((m) => m.ownNotice).length);
    // a message of the person's that was never delivered is drawn from the handed records at the head of the load: it stays, and the load's own
    // first moment is still its first record's, so what lies between the two is the older pages'
    const handed = { type: 'user', webui_copy: true, _fromWebui: true, msgId: 'w-9', undelivered: true, timestamp: new Date(when(1)).toISOString(), message: { role: 'user', content: 'bring the ladder' } };
    const h = await world(recs, { from: 8, stores: (s) => KINDS['a group\'s message'](s, when(4) + 10000, 'between the two'), records: (r) => [handed, ...r] });
    const hp = (await upward(h, 8, true)).flatMap((r) => r.messages || []);
    ok(h.list().filter((m) => m.queueState === 'undelivered').length === 1 && !h.list().some((m) => m.peerGroup) && hp.filter((m) => m.peerGroup).length === 1 && !hp.some((m) => m.queueState), 'a message that was not delivered stays in the list; a card of the time between it and the first record is an older page\'s', { list: h.list().slice(0, 3).map((m) => m.queueState || kindOf(m) || m.role), page: hp.filter((m) => kindOf(m)).map(kindOf) });
  });

  console.log('§5 TWO DEVICES WITH DIFFERENT LOADED PARTS');
  await section(async () => {
    const recs = chat(minutes(40)), names = Object.keys(KINDS).filter((k) => k !== 'the counted line');
    const fill = (s) => [-2, 5, 11, 19, 27, 36].forEach((m) => names.forEach((k, i) => { if (m >= 0 || k !== 'a deliverable') KINDS[k](s, when(m) + 10000 + i * 5000, `${k} of minute ${m}`); }));   // a deliverable older than the whole file is in no whole load (§1)
    const w = await world(recs, { from: 24, stores: fill }), W = await world(recs, { stores: fill, live: false }), want = J(sigs(W, W.list()));
    /** a page's screen: what it holds, by the page's own rule of one id a card */
    const screen = (cards) => { const held = new Map(); for (const m of cards) holdNames(held, m); return { cards: cards.slice(), above(more) { this.cards.unshift(...slabCardsToDraw(more, held)); }, below(more) { const add = underneath(this.cards, more); add.forEach((m) => holdNames(held, m)); this.cards.push(...add); } }; };
    // one holds the newest ten cards, pages up through the list, then by line; the other jumped to the middle and read both ways to the ends
    for (const on of ROAD2) {
      const a = screen(w.list().slice(-10)); a.above(w.list().slice(0, -10));
      for (const r of (await upward(w, 7, on)).reverse()) a.above(r.messages || []);
      const b = screen([]), j = await ROADS.jump(w, 9, 20, on); b.below(j.messages || []);
      for (let l = j.toLine, i = 0; l < 40 && i < 9; i++) { const r = await ROADS.jump(w, l, Math.min(40, l + 6), on); b.below(r.messages || []); if (!(r.toLine > l)) break; l = r.toLine; }
      for (let l = j.fromLine, i = 0; l > 0 && i < 9; i++) { const r = await ROADS.older(w, Math.max(0, l - 5), l, on); b.above(r.messages || []); if (!(r.fromLine < l)) break; l = r.fromLine; }
      ok(J(sigs(w, a.cards)) === want && J(sigs(w, b.cards)) === want, `each shows every card once, in the whole load's order (${on ? 'the range\'s cards' : 'the old slab'})`, { a: a.cards.length, b: b.cards.length, want: W.list().length });
    }
  });

  console.log('§6 THE LIST\'S OWN CARDS OF NO RECORD, ON A PAGE THAT REACHES INTO THE LIST');
  await section(async () => {
    const recs = chat(minutes(24)), w = await world(recs, { from: 8 }), mm = w.session._normalizer, more = [];
    /** a record as the live stream brings it: a typed message through the page's send and the wrapper's stamp, an answer as the CLI prints it */
    const live = (r) => {
      more.push(r);
      if (r.type !== 'user') { mm.processLive({ ...JSON.parse(J(r)), uuid: '00000000-0000-4000-8000-000000000001' }); return; }
      const msgId = `w-${more.length}`;
      mm.processLive({ type: 'user', message: { role: 'user', content: r.message.content }, msgId, timestamp: r.timestamp, _fromWebui: true });
      mm.processLive({ type: 'frame_stamp', msg_id: msgId, cli_uuid: r.uuid });
    };
    N.feedPeerCard(w.session, { fromName: 'VibeSpace', text: 'the account was changed', kind: 'notification' });
    live(typed(when(24), 'raise the flag')); live(said(when(25), 'Raised.'));
    mm.processLive({ type: 'result', subtype: 'error_during_execution', is_error: true, duration_ms: 1, num_turns: 1, result: 'the line broke' });
    N.feedGroupCard(w.session, { fromName: 'Ada', text: 'a word on the way', group: { id: `g-${hex(26)}`, name: 'the harbour', at: when(26), from: 'Ada' }, shownAt: when(26) });
    live(typed(when(27), 'and lower it')); live(said(when(28), 'Lowered.'));
    N.feedPeerCard(w.session, { fromName: 'VibeSpace', text: 'the job is done', kind: 'notification' });
    w.recs = [...recs, ...more]; fs.appendFileSync(w.fp, more.map((r) => J(r)).join('\n') + '\n');
    const own = (m) => !!(m.ownNotice || m.peerGroup || (m.role === 'system' && (m.status === 'error' || m.status === 'interrupted'))), ids = (l) => l.map((m) => m.id), idOf = (n) => w.list().findIndex((m) => lineOf(w, m) === n);
    const list = w.list(), hubOnly = list.filter(own).length;
    ok(hubOnly === 4, 'a premise: the list holds two notices, a group\'s message and a turn\'s error between its records', list.slice(-10).map((m) => [m.id, m.role, m.noticeKind, m.status]));
    for (const on of ROAD2) for (const [name, a, b] of [['a jump\'s page', 4, 28], ['a newer page', 12, 28], ['a page of the last lines', 25, 28]]) {
      const r = await ROADS.jump(w, a, b, on), cards = (r.messages || []).filter((m) => { const l = lineOf(w, m); return l < 0 || l >= 8; });
      let start = idOf(Math.max(8, a)); while (start > 0 && own(list[start - 1])) start--;
      ok(J(ids(cards)) === J(ids(list.slice(start))), `${name} (${on ? 'the range\'s cards' : 'the old slab'}): the list's cards of its lines in the list's order, those of no record between them`, { got: ids(cards).slice(-9), want: ids(list.slice(start)).slice(-9), road: r.cards });
    }
    // two such pages that meet beside one of them both bring it, under one id: the page draws it once, in either order of reading
    const off = [], both = [];
    for (const on of ROAD2) for (let c = 9; c < 28; c++) {
      const one = await ROADS.jump(w, 8, c, on), up = one.messages, down = (await ROADS.jump(w, one.toLine, 28, on)).messages, held = new Map(); for (const m of down) holdNames(held, m);   // the next page is asked from the line this one says
      if (up.some((m) => own(m) && down.some((x) => x.id === m.id))) both.push(one.toLine);
      for (const l of [[...up, ...underneath(up, down)], [...slabCardsToDraw(up, held), ...down]]) if (J(ids(l)) !== J(ids(list))) off.push([on, c, ids(l).length, list.length]);
    }
    ok(off.length === 0 && both.length > 0, 'where two such pages meet, at every line: the two together are the list, each card once and in its order', { off: off.slice(0, 4), both });
    // read to what was the file's end; a card is born there, and a record comes after it
    N.feedPeerCard(w.session, { fromName: 'VibeSpace', text: 'born at the end', kind: 'notification' });
    live(typed(when(28), 'and what now')); w.recs = [...recs, ...more]; fs.appendFileSync(w.fp, J(more.at(-1)) + '\n');
    for (const on of ROAD2) {
      const r = await ROADS.jump(w, 28, 32, on), want = w.list().slice(idOf(27) + 1);
      ok(want.length === 3 && J(ids(r.messages)) === J(ids(want)) && r.messages.slice(0, 2).every((m) => m.aside === 'list'), `a card born at the file's end after a page was read to it comes with the next page (${on ? 'the range\'s cards' : 'the old slab'})`, { got: ids(r.messages), want: ids(want) });
    }
    // SOME RECORDS GO BY ANOTHER ID ON A PAGE: a rewind's notice and a message from another conversation, drawn live, hold no record's id in the list
    const [a0, b0] = list.filter(own).map((m) => ({ ...m, ts: when(9) + 1000 })), rec = (n) => list[idOf(n)], laid = (cards, l, o) => HOMES.layHeld(cards, l, o).map(([i, c]) => [i, c.id]);
    const back = (id, ts) => ({ id, role: 'system', noticeKind: 'rewound', ts, content: [{ type: 'system_info', text: '', rewindData: {} }] }), peer = (id, ts) => ({ id, role: 'user', originKind: 'peer-message', ts, content: [{ type: 'text', text: 'a word' }] });
    for (const [name, x, page] of [['a rewind\'s notice', back('s:1', when(9)), back('p:1', when(9))], ['another conversation\'s message', peer('s:1', when(9)), peer('p:1', when(9))]]) {
      const L0 = [rec(9), a0, x, b0, rec(10)], A = [[1, a0.id]], got = { whole: laid([rec(9), page, rec(10)], L0), above: laid([rec(9)], L0), below: laid([page, rec(10)], L0), through: laid([rec(9), page], L0), last: laid([rec(10)], L0), end: laid([rec(9)], [rec(9), x, b0]), gone: laid([rec(9), rec(10)], L0) };
      ok(J(got) === J({ whole: [...A, [2, b0.id]], above: A, below: [[0, a0.id], [1, b0.id]], through: [...A, [2, b0.id]], last: [[0, a0.id], [0, b0.id]], end: [[1, b0.id]], gone: [...A, [1, b0.id]] }), `${name} goes by another id on the page: the list's cards stand on their side of it wherever the page is cut, and none is on no page`, got);
      // the file's own record of a hook, which the list does not know either, may stand between; and a live code change wears the uuid of the stream's record, not the file's
      const H = { id: 'p:h', role: 'system', ts: when(9), content: [{ type: 'system_info', text: '', hookData: { event: 'Stop', outcome: 'unheard', exitCode: 0 } }] };
      const later = (c, id) => ({ ...c, id, ts: when(9) + 2000 }), x2 = later(x, 's:2'), page2 = later(page, 'p:2'), plain = { id: 'p:m', role: 'user', ts: when(9), content: [{ type: 'text', text: 'a word' }] };
      const through = { behind: laid([rec(9), H, page, page2, rec(10)], [rec(9), x, b0, x2, rec(10)]), before: laid([page, H, rec(10)], [rec(8), b0, x, rec(10)]), worn: laid([rec(9), page], [rec(9), { ...x, uuid: 'of-the-stream' }, b0]) };
      ok(J(through) === J({ behind: [[3, b0.id]], before: [[0, b0.id]], worn: [[2, b0.id]] }), `…with a record of a hook between them, and where the list's card wears another record's id (${name})`, through);
      const fewer = laid([rec(9), plain, page2, rec(10)], [rec(9), x, b0, x2, rec(10)]);
      ok(J(fewer) === J([[2, b0.id]]), `…and where the page draws the first of two as another kind, the second is not taken for it (${name})`, fewer);
    }
    // a peer's message the LOAD drew goes by its record's id on the page too: one that is not there is another page's, and so is what stands beyond it
    const P = { ...peer(`S:u:${rec(9).uuid}`, when(9)), uuid: rec(9).uuid }, loaded = { above: laid([rec(10)], [rec(8), a0, P, b0, rec(10)]), below: laid([rec(8)], [rec(8), P, b0]), whole: laid([rec(8), P], [rec(8), a0, P, b0]) };
    ok(typeof P.uuid === 'string' && J(loaded) === J({ above: [[0, b0.id]], below: [], whole: [[1, a0.id], [2, b0.id]] }), 'another conversation\'s message that came with the load: a card beyond it is on the page that holds it, never on the one beside', loaded);
    // the CLI's stand-in uuid on a person's message names no record: the card between two such is on the page all the same
    const said3 = (id, ts, uuid) => ({ id, role: 'user', ts, ...(uuid ? { uuid } : {}), content: [{ type: 'text', text: 'a word' }] }), none0 = '00000000-0000-0000-0000-000000000001';
    const stand = laid([rec(9), said3('p:1', when(9)), said3('p:2', when(9) + 2000), rec(10)], [rec(9), said3('S:h:1', when(9), none0), b0, said3('S:h:2', when(9) + 2000, none0), rec(10)]);
    ok(J(stand) === J([[2, b0.id]]), 'a card between two messages that wear the CLI\'s stand-in uuid stands between them', stand);
    ok(J(laid([rec(9)], [a0, b0], { head: true })) === J([[1, a0.id], [1, b0.id]]) && laid([rec(9)], [a0, b0]).length === 0, 'a list of no record\'s card is laid at the end of the page its lines begin on, and on no other', laid([rec(9)], [a0, b0], { head: true }));
    // WHAT A PAGE COSTS THERE (主开发 r16333): the table's rules are asked of the list's stretch round the page alone, and the answer is the whole walk's. A list of nine
    // thousand cards, a third of them of no record or under another id than the page's; `read` = the cards of it whose words were looked at
    const read = new Set(), long = Array.from({ length: 9000 }, (_, i) => { const c = i % 9 === 4 ? { ...a0, id: `o:${i}` } : i % 9 === 7 ? back(`s:${i}`, when(9)) : i % 9 === 8 ? { ...b0, id: `o:${i}` } : { ...rec(9), id: `r:${i}`, uuid: `uuid-${i}` }, words = c.content; Object.defineProperty(c, 'content', { get() { read.add(i); return words; }, enumerable: true }); return c; });
    const WALK = require(MUT.write('src/card-homes.js', changed('src/card-homes.js', [['  let from = first, to = end;\n  if (first < 0) {', '  let from = 0, to = list.length - 1;\n  if (first < 0) {'], ['    while (from > 0 && !named(from - 1)) from--;\n    while (to < list.length - 1 && !named(++to));\n', ''], ['const last = first >= 0 && to > end && named(to) ? to : end;', 'const last = list.findLastIndex((m, n) => named(n));']], 'whole-walk'), 'whole-walk', { esm: false }));
    const pageOf = (a, b, cut = () => true) => long.slice(a, b).flatMap((m, j) => { const i = a + j; return /^r:/.test(m.id) ? (cut(i) ? [{ ...m }] : []) : /^s:/.test(m.id) ? [back(`p:${i}`, when(9))] : []; }), pages = [[0, 40], [4000, 4060], [4003, 4004], [4004, 4005], [4007, 4031], [8960, 9000], [4000, 4060, (i) => i % 5 > 0], [2, 9]].map((x) => pageOf(...x));
    const cost = [], differ = [];
    for (const [k, cards] of pages.entries()) for (const head of [false, true]) { read.clear(); const t0 = clock2(), here = HOMES.layHeld(cards, long, { head }).map(([i, c]) => [i, c.id]); cost.push([read.size, clock2() - t0]); if (J(here) !== J(WALK.layHeld(cards, long, { head }).map(([i, c]) => [i, c.id]))) differ.push([k, head, here.length]); }
    read.clear(); WALK.layHeld(pages[1], long, {});
    ok(differ.length === 0 && Math.max(...cost.map((c) => c[0])) < 80 && read.size === 9000, `a page that reaches into a list of ${long.length} cards looks at ${Math.max(...cost.map((c) => c[0]))} of them at most, and lays what the walk over all of them lays (that walk, the first form: ${read.size}); measured, not judged: ${Math.max(...cost.map((c) => c[1])).toFixed(2)} ms at most`, { differ, cost: cost.map((c) => c[0]) });
    // …and one drawn from a turn's result, the only word the stream says of it: the result's uuid is no line's, so the card wears none
    mm.processLive({ type: 'result', subtype: 'success', is_error: false, uuid: hex(77), timestamp: when(29), origin: { kind: 'peer', from: 'uds:/tmp/cc/7.sock', name: 'bob', msg_id: 'pm-77', body: 'a word from another window' } });
    const fromResult = w.list().find((m) => m.originKind === 'peer-message' && m.content[0].text === 'a word from another window'), behindIt = fromResult ? laid([rec(9)], [rec(9), fromResult, b0]) : null;
    ok(!!fromResult && fromResult.uuid === null && J(behindIt) === J([[1, b0.id]]), 'a peer\'s message drawn from a turn\'s result names no record: a card behind it at the list\'s end is laid', { card: fromResult && [fromResult.id, fromResult.uuid], behindIt });
  });

  console.log('§7 A REWIND');
  await section(async () => {
    // lines 0-3 a talk, 4-7 what was taken back, 8 the CLI's row (it says no time), 9-19 what came after; the load begins at line 14
    const base = chat(minutes(8)), row = { type: 'last-prompt', explicit: true, rewound: true, sessionId: 's', leafUuid: base[3].uuid, cutUuid: base[4].uuid }, recs = [...base, row, ...chat(minutes(20)).slice(9)];
    const fill = (s) => { for (const [m, k] of [[2, 'stands'], [5, 'inside'], [7, 'before the press'], [8, 'after the press']]) { KINDS['a group\'s message'](s, when(m) + 10000, `${k}, a word`); KINDS['a browser session\'s start'](s, when(m) + 20000, k); KINDS['a deliverable'](s, when(m) + 30000, k); } };
    for (const [said2, presses] of [['its press known', [{ id: 'vsr-1', at: when(8), target: base[4].uuid }]], ['its press not known', null]]) {
      const w = await world(recs, { from: 14, stores: fill, presses }), W = await world(recs, { stores: fill, presses, live: false });
      for (const on of ROAD2) {
        // with no press known the whole load leaves the mark off a deliverable (r15689 reads it from the press); the page has its neighbours: below
        const told = (l) => (presses ? l : l.filter((m) => m.noticeKind !== 'artifact'));
        const p = (await upward(w, 14, on)).flatMap((r) => r.messages || []), g = sigs(w, told(p)), want = sigs(W, told(segment(W, 0, 14)));
        ok(J(g) === J(want) && want.some((x) => x.includes('rollback')), `a rewind on an older page, ${said2}: each card on its side of the press, with the mark or without, as the whole load has it (${on ? 'the range\'s cards' : 'the old slab'})`, { more: g.filter((x) => !want.includes(x)).slice(0, 4), missing: want.filter((x) => !g.includes(x)).slice(0, 4) });
      }
      // the row lies below the page: its cards were taken back all the same (from line 4 on: a page that begins at an answer leaves it to the page above)
      const low = await ROADS.older(w, 4, 7, false), mark = (l) => l.filter((m) => kindOf(m)).map((m) => m.rewound || null);
      ok(J(mark(low.messages || [])) === J(['rollback', 'rollback', 'rollback']), `a page inside what was taken back, ${said2}: a card between two such messages wears the mark`, mark(low.messages || []));
    }
    // A COMPACTION's SUMMARY STANDS UNMARKED IN WHAT WAS TAKEN BACK (src/rewind-cut.js isSummary): it says nothing of the card laid right behind it
    const SUM = [{ type: 'system', subtype: 'compact_boundary', uuid: uid(), ...stampOf(when(5)), content: 'Conversation compacted', isMeta: false, level: 'info', compactMetadata: { trigger: 'auto', preTokens: 1000 } },
      { ...typed(when(6), 'This session is being continued from a previous conversation that ran out of context.'), isCompactSummary: true, isVisibleInTranscriptOnly: true }];
    const summed = [...base.slice(0, 5), ...SUM, base[7], row, ...recs.slice(9)], beside = (s) => { for (const m of [3, 4, 6]) KINDS['a group\'s message'](s, when(m) + 10000, `said behind minute ${m}`); };
    const v = await world(summed, { from: 14, stores: beside }), V = await world(summed, { stores: beside, live: false }), worn = (l) => (l || []).filter((m) => m.peerGroup).map((m) => m.rewound || null), GONE = [null, 'rollback', 'rollback'];
    ok(J(worn(V.list())) === J(GONE) && V.list().some((m) => m.summary === true && !m.rewound), 'a premise: the whole load takes back the two messages beside a compaction\'s summary and leaves the summary standing', worn(V.list()));
    for (const on of ROAD2) {
      const p = (await upward(v, 14, on)).flatMap((r) => r.messages || []), g = sigs(v, p), want = sigs(V, segment(V, 0, 14)), under = await ROADS.older(v, 5, 8, on);
      ok(J(g) === J(want) && J(worn(p)) === J(GONE), `a card beside a compaction's summary inside a cut wears the mark on an older page, as the whole load has it (${on ? 'the range\'s cards' : 'the old slab'})`, { got: worn(p), more: g.filter((x) => !want.includes(x)).slice(0, 3), missing: want.filter((x) => !g.includes(x)).slice(0, 3) });
      ok(J(worn(under.messages)) === J(['rollback']), `…and right behind the summary a page begins with (${on ? 'the range\'s cards' : 'the old slab'})`, worn(under.messages));
    }
    const speaking = doorWith('summary-speaks', { lines: [[', summary: isSummary }', ' }']] }), told = worn((await ROADS.older(v, 0, 14, true, { door: speaking })).messages);   // stale-pins: kept — the red copy's own text
    ok(J(told) === J([null, 'rollback', null]), 'RED (a summary taken for a neighbour that stands): the one right behind it wears no mark (the one above it has the boundary\'s own card between them)', told);
    // THE FIRST CARD OF A PAGE, above a message that was taken back: no card stands above it there. Did the cut begin at that message, or farther up? The presses say it, with no floor and no rows
    // line 43 draws nothing, so a page from there on begins with the card of that minute, above message 44; the old slab leaves the answer it was asked from (42) to the page above
    const talk = chat(minutes(70)); talk[41] = typed(when(41), 'question 41'); talk[42] = said(when(42), 'answer 42'); talk[43] = { type: 'mode', mode: 'default', sessionId: 's' };
    const topmost = async (cuts, presses, { on = true, door } = {}) => {   // cuts: [the row's line, the message gone back to]
      const recs = talk.slice(); for (const [at, to] of cuts) recs[at] = { type: 'last-prompt', explicit: true, rewound: true, sessionId: 's', leafUuid: (talk[to - 1].uuid || talk[to - 2].uuid), cutUuid: talk[to].uuid };
      const w = await world(recs, { from: 60, stores: (s) => KINDS['a group\'s message'](s, when(43) + 10000, 'from the harbour'), presses: presses && presses.map(([at, to]) => ({ id: `vsr-${at}`, at: when(at), target: talk[to].uuid })) });
      const [first, next] = (await ROADS.older(w, on ? 43 : 42, 60, on, door ? { door } : {})).messages || [];
      return [first && kindOf(first), first && (first.rewound || null), next && lineOf(w, next), next && (next.rewound || null)];
    };
    const HEADS = {
      'gone back to that very message, its press known': [[[50, 44]], [[50, 44]], null], 'gone back to one farther up, its press known': [[[50, 34]], [[50, 34]], 'rollback'],
      'no press known: with the message below it, as ever': [[[50, 44]], null, 'rollback'], 'to that very message, then farther up': [[[50, 44], [56, 34]], [[50, 44], [56, 34]], 'rollback'],
      'to that very message, then to one farther down the page': [[[50, 44], [56, 52]], [[50, 44], [56, 52]], null], '…and to one that stands in the list': [[[50, 44], [66, 62]], [[50, 44], [66, 62]], null],
    };
    for (const on of ROAD2) {
      const got = {}; for (const [what, [cuts, presses]] of Object.entries(HEADS)) got[what] = await topmost(cuts, presses, { on });
      ok(Object.entries(HEADS).every(([what, [, , mark]]) => J(got[what]) === J(['a group\'s message', mark, 44, 'rollback'])), `a card that a page begins with, above a message that was taken back: it stands where a cut is known to have begun at that message, else it went with it (${on ? 'the range\'s cards' : 'the old slab'})`, got);
    }
    const asked = async (tag, to, what, edits = [["begins: cutBegins(mm, page), summary: isSummary }", to]]) => (await topmost(...HEADS[what].slice(0, 2), { door: doorWith(tag, { lines: edits }) }))[1];   // stale-pins: kept — the red copies' own text
    const heads = [await asked('whoever-wrote-it', 'begins: ({ rewound, ...m }) => isPersonPrompt(m), summary: isSummary }', 'gone back to one farther up, its press known'), await asked('never-begun', 'begins: isPersonPrompt, summary: isSummary }', 'gone back to that very message, its press known'),
      await asked('first-press', null, 'to that very message, then farther up', [['    if (!here) return false;\n', '    return !!here;\n']])];
    ok(J(heads) === J([null, 'rollback', null]), 'RED (a person\'s message taken for the place a cut began at; the presses not asked; a later press not asked): the mark is lost, then said of a card that stands, then lost again', heads);
    // WHICH PRESS IS A NOTICE's where none of what it took back stands on the page: by its place among the presses of the time around it
    const notice = (n) => ({ id: `n${n}`, role: 'system', noticeKind: 'rewound', srcLine: n, content: [{ type: 'system_info', text: '' }] }), at = (n) => ({ id: `r${n}`, role: 'user', srcLine: n, ts: when(n) });
    const lay = (cards, came, presses) => HOMES.layIn(cards, [{ card: { id: 'x' }, pos: 9, at: when(came), came: when(came) }], { presses: presses.map((n) => ({ at: when(n), target: `t${n}` })) }).map(([i, c]) => [i, c.rewound || null]);
    const first = [notice(8), at(9)], two = [at(3), notice(4), notice(8), at(9)], open = [at(3), notice(4)];
    ok(J(lay(first, 5, [3, 8])) === J([[0, 'rollback']]) && J(lay(first, 8.5, [3, 8])) === J([[1, null]]), 'a page that begins with a rewind\'s notice: its press is the last one before what stands below it, never the conversation\'s oldest', [lay(first, 5, [3, 8]), lay(first, 8.5, [3, 8])]);
    ok(J(lay(two, 5, [4, 8])) === J([[2, 'rollback']]) && J(lay(two, 3.5, [4, 8])) === J([[1, 'rollback']]) && J(lay(two, 8.5, [4, 8])) === J([[3, null]]), 'two rewinds with nothing between them: a card between the two presses stands between their notices', [lay(two, 5, [4, 8]), lay(two, 3.5, [4, 8]), lay(two, 8.5, [4, 8])]);
    const again = HOMES.layIn(first, [{ card: { id: 'x' }, pos: 9, at: when(5), came: when(5) }], { presses: [{ at: when(4), target: 't4' }, { at: when(8), target: 't4' }] }).map(([i, c]) => [i, c.rewound || null]);
    ok(J(again) === J([[1, null]]), 'a message taken back a second time draws no second notice: its first press counts', again);
    ok(J(lay(open, 5, [4, 8])) === J([[2, null]]), 'a page that ends with a notice: its press is the first one after what stands above it', lay(open, 5, [4, 8]));
  });

  console.log('§8 THE SEARCH');
  await section(async () => {
    const recs = chat(minutes(40)), WORD = 'lanternfish', KK = ['a group\'s message', 'a notice of VibeSpace\'s own', 'a browser session\'s start', 'a deliverable'];
    const fill = (s) => [-2, 6, 15, 23, 30].forEach((m) => KK.forEach((k, i) => KINDS[k](s, when(m) + 10000 + i * 5000, `${WORD} ${i} of minute ${m}`)));
    const w = await world(recs, { from: 24, stores: fill }), mm = w.session._normalizer, hits = [];
    let before = null;
    for (let i = 0; i < 9; i++) { const r = await ask(w, { search: WORD, page: '1', ...(before === null ? {} : { before: String(before) }) }); hits.push(...(r.hits || [])); if (!r.more) break; before = r.before; }
    const texts = (m) => String(mm._extractText(m) || '').toLowerCase(), findable = KK.filter((k) => { const c = w.list().find((m) => kindOf(m) === k); return !!c && texts(c).includes(WORD); });
    ok(findable.length >= 2, 'a premise: the list\'s own search reads the words of these kinds', findable);
    const old = hits.filter((h) => !w.list().some((m) => m.id === h.id)), n = findable.length;
    ok(old.length === 4 * n && old.every((h) => h.hubOnly === true && h.index === undefined && Number.isInteger(h.line) && h.line < 24 && !!h.preview), 'a store\'s card above the loaded part is a hit, under the line it is laid at', { n: old.length, want: 4 * n, first: old[0] });
    ok(new Set(hits.map((h) => h.id)).size === hits.length && hits.every((h, i) => i === 0 || hits[i - 1].line >= h.line), 'each hit once, newest first', hits.map((h) => [h.line, String(h.id).slice(-14)]).slice(0, 12));
    const lost = [];
    for (const on of ROAD2) for (const h of old) { const start = Math.max(0, h.line - 3), r = await ROADS.jump(w, start, start + 6, on); if (!(r.messages || []).some((m) => m.id === h.id)) lost.push([on, h.line, h.id]); }
    ok(old.length > 0 && lost.length === 0, 'the jump to the hit\'s line reads a page that holds the very card', lost.slice(0, 4));
  });

  console.log('§9 WHAT CHANGES AFTER THE LOAD');
  await section(async () => {
    const recs = chat(minutes(16)), ops = [], group = 'a group\'s message', file = 'a deliverable';
    const w = await world(recs, { from: 8, stores: (s) => { KINDS[group](s, when(3), 'a word to clear'); KINDS['a settled proposal'](s, when(4) + 10000); KINDS[file](s, when(5) + 10000, 'plan'); } }), mm = w.session._normalizer, n0 = w.list().length;
    const page = async () => (await ROADS.older(w, 0, 8, true)).messages.filter((m) => kindOf(m)), before = await page(), idOf = (k) => before.find((m) => kindOf(m) === k).id;
    mm.onOp((op) => ops.push(op));
    ok(before.length === 3, 'a premise: the page holds a group\'s message, a settled proposal and a file', before.map(kindOf));
    N.redactGroupCards(w.session, [w.session._groupCards[0].k], 'cleared');
    const cleared = (await page()).find((m) => m.peerGroup);
    ok(ops.some((o) => o.op === 'edit' && o.id === idOf(group) && o.fields.peerCleared === true) && cleared.peerCleared === true && !J(cleared).includes('a word to clear') && w.list().length === n0, 'a group\'s message cleared: the page that drew it is told by its id, the next page draws it cleared, the list is as it was', { ops, cleared });
    ops.length = 0;
    const told = { ...PROPOSALS.get(w.session)[0], told: true };
    N.feedProposalCard(w.session, told); N.feedProposalCard(w.session, { ...told });   // told twice, changed once
    ok(J(ops.map((o) => [o.op, o.id])) === J([['edit', idOf('a settled proposal')]]) && (await page()).find((m) => m.noticeKind === 'browser-proposal').content[0].told === true && w.list().length === n0, 'a settled proposal that changes: an edit by its id, never a second card at the end of the list', ops);
    ops.length = 0;
    w.session._artifacts = AF.apply(w.session._artifacts, { op: 'write', path: '/tmp/harbour/plan.html', host: '', at: when(15) + 20000 }).rows;
    N.feedArtifactCard(w.session, AF.cardBlock(Object.values(w.session._artifacts)[0]));
    ok(J(ops.map((o) => [o.op, o.id || o.message.id, (o.fields || {}).movedOn || false])) === J([['edit', idOf(file), true], ['create', idOf(file), false]]) && w.list().length === n0 + 1 && !(await page()).some((m) => m.noticeKind === 'artifact'), 'a file written again: the pages that drew its card are told that it moved on, it is born at the end of the list, and no older page draws a second one', { ops: ops.map((o) => o.op), list: w.list().length - n0 });
    // the browser's record read after the load: a session of the older part is the pages', one of the loaded part the list's
    const n1 = w.list().length, late = (at, word) => ({ id: `bs:${word}:start`, phase: 'start', at, session: `bs-${hex(at, word)}`, browserKey: 'bk-0000000a', profileId: null, label: word });
    for (const c of [late(when(2) + 5000, 'old'), late(when(12) + 5000, 'new')]) N.feedBrowserCard(w.session, c, { late: true });
    const list = w.list(), i = list.findIndex((m) => m.noticeKind === 'browser-session');
    ok(list.length === n1 + 1 && lineOf(w, list[i - 1]) === 12 && (await page()).filter((m) => m.noticeKind === 'browser-session').length === 1, 'a browser session read late: the older one is on its page, the newer one in the list at its moment', { list: list.length - n1, i });
    // born now, on a machine whose clock was set back behind the load's first record: nobody would look for them on an older page
    const n2 = w.list().length, back = when(1) + 5000;
    N.feedBrowserCard(w.session, late(back, 'born now')); N.feedProposalCard(w.session, { ...told, id: 'bl-0000000b', at: back });
    ok(J(w.list().slice(n2).map((m) => m.noticeKind)) === J(['browser-session', 'browser-proposal']) && (await page()).filter((m) => m.ts === back).length === 0, 'a card born after the load by a clock that was set back stands at the end of the list, on no older page', { n: w.list().length - n2 });
  });

  await section(async () => {
    // the ring keeps the newest messages alone, and a clear may come while a load runs: the words go from every card that shows them
    const recs = chat(minutes(16)), group = 'a group\'s message', texts = async (w) => (await ROADS.older(w, 0, 8, true)).messages.filter((m) => m.peerGroup).map((m) => [m.content[0].text, m.peerCleared || false]);
    const w = await world(recs, { from: 8, stores: (s) => { KINDS[group](s, when(3), 'a word to clear'); KINDS[group](s, when(5), 'a word to keep'); } }), key = w.session._groupCards[0].k;
    w.session._groupCards.shift(); N.redactGroupCards(w.session, [key], 'cleared');
    ok(J(await texts(w)) === J([['cleared', true], ['a word to keep', false]]), 'a message cleared after it left the ring of the newest: its older page draws it cleared', await texts(w));
    ok(J(await clearedMeanwhile(N)) === J([['cleared', true]]), '…and one cleared while the conversation is loaded again, after the load took its copy of the ring', await clearedMeanwhile(N));
    // a service whose address changes writes nothing: its card is told on its page. One with no moment has no page, as it had no place before
    const svc = (forwards) => ({ type: 'artifact', key: 'svc:harbour', kind: 'service', title: 'the harbour map', firstAt: when(4) + 1000, forwards });
    const x = await world(recs, { from: 8, stores: () => {} }), mm = x.session._normalizer, ops = [];
    N.placeArtifactCard(mm, svc(['old address']), { rebuilt: true }); N.placeArtifactCard(mm, { ...svc([]), key: 'svc:no-moment', firstAt: 0 }, { rebuilt: true });
    mm.onOp((op) => ops.push(op)); N.patchArtifactCard(mm, svc(['new address']), { pages: true }); N.patchArtifactCard(mm, svc(['new address']), { pages: true });
    const svcs = (await ROADS.older(x, 0, 8, true)).messages.filter((m) => m.noticeKind === 'artifact');
    ok(svcs.length === 1 && J(svcs[0].content[0].forwards) === J(['new address']) && ops.length === 1 && ops[0].op === 'edit' && ops[0].id === svcs[0].id, 'a service whose address changed says the new one on its page, and the page that drew it is told once; a card with no moment is on no page', { cards: svcs.map((m) => m.content[0]), ops });
  });

  console.log('§10 WHO MAY SEE THEM, WHAT A PAGE READS, AND A LOOK THAT FAILED IS SAID');
  await section(async () => {
    const recs = chat(minutes(24)), names = Object.keys(KINDS).filter((k) => k !== 'the counted line'), fill = (s) => names.forEach((k, i) => KINDS[k](s, when(3) + 10000 + i * 5000, `${k} long ago`));
    const w = await world(recs, { from: 12, stores: fill }), other = await world(chat(minutes(4)), {}), own = (r) => (r.messages || []).filter(kindOf);
    const { file } = await ROADS.older(w, 0, 12, true);
    const strangers = [await ask(w, { endLine: '12', count: '12', sid: other.sid }, { door: shipped, file }), await ask(w, { endLine: '12', count: '12', sid: '' }, { door: shipped, file })];
    ok(strangers.every((r) => (r.messages || []).length === 12 && own(r).length === 0), 'a page asked under another conversation\'s name, or none, holds the file\'s cards alone', strangers.map((r) => [(r.messages || []).length, own(r).length, r.refused || null]));
    // a page reads memory: with every store's reader broken it is the same page
    const ring0 = J(w.session._noticeCards), boom = () => { throw new Error('a store was read for a page'); };
    N.setBrowserCardSource(boom); N.setProposalCardSource(boom); N.setWritesLostSource(boom);
    const mute = await ROADS.older(w, 0, 12, true);   // the patient door: this page must hold every card, however loaded the machine
    N.setBrowserCardSource(listOf(BROWSER)); N.setProposalCardSource(listOf(PROPOSALS)); N.setWritesLostSource(listOf(LOST));
    ok(own(mute).length === names.length && !mute.ownCards, 'a page asks no store: the cards were kept at the load', own(mute).map(kindOf));
    ok(J(w.session._noticeCards) === ring0 && w.list().length === 12, 'what goes out is a copy: the ring of the notices and the list are as they were', w.list().length);
    // the look for the lines fails, or is late: the page says so, and the next one has them
    const real = CX.transcriptFoldsAsync, w0 = console.warn, x = await world(recs, { from: 12, stores: fill }), said = [];
    CX.transcriptFoldsAsync = (fp, b, q, ...r) => (q.kind === 'momentsAt' ? Promise.reject(Object.assign(new Error('no'), { code: 'EIO' })) : real(fp, b, q, ...r)); console.warn = (...a) => { if (String(a[0]).includes('own cards were not placed')) said.push(String(a[0])); };
    // the journal says it once a minute a cause, however many pages a person asks, and the next line counts them (主开发 r16333)
    const clock = performance.now.bind(performance); let bad, found, inMinute;
    try { bad = await ROADS.older(x, 0, 12, true); found = await ask(x, { search: 'long ago', page: '1' }); for (let i = 0; i < 3; i++) await ROADS.older(x, 0, 12, true); inMinute = said.length; Object.defineProperty(performance, 'now', { value: () => clock() + 61000, configurable: true, writable: true }); await ROADS.older(x, 0, 12, true); } finally { delete performance.now; CX.transcriptFoldsAsync = real; console.warn = w0; }
    ok(inMinute === 1 && said.length === 2 && said[1].includes('so were 4 after the last such line'), 'four pages and a search within a minute that could not learn the lines are one line in the journal; the next minute\'s line counts the ones between', said);
    const good = await ROADS.older(x, 0, 12, true);
    ok(bad.status === 200 && bad.messages.length === 12 && bad.ownCards === 'unread' && said.some((l) => l.includes('own cards were not placed (EIO)')) && !!notPlacedWords(bad.ownCards) && notPlacedWords(undefined) === null, 'the lines could not be read: the page comes with the file\'s cards and says that the hub\'s own are missing', { said, own: bad.ownCards, n: (bad.messages || []).length });
    ok((found.notSearched || []).some((s) => s.why === 'hub-cards'), '…and a search says that it did not read them', found.notSearched);
    ok(own(good).length === names.length && !good.ownCards, '…and the next page has them', own(good).length);
    // the conversation is being loaded, or could not be: which cards are the pages' is not known yet. Said for an agent the layer serves alone
    const busy = [];
    for (const [k, v] of [['_rebuildQueue', []], ['_historyNotLoaded', 'transcript-unreadable'], ['_normalizer', null]]) { const was = x.session[k]; x.session[k] = v; try { const r = await ROADS.older(x, 0, 12, true); busy.push([k, r.ownCards || null, own(r).length, (r.messages || []).length]); } finally { x.session[k] = was; } }
    ok(busy.every(([, o, n, m]) => o === 'unread' && n === 0 && m === 12) && !LINES.ownCards(null, [], { session: { _rebuildQueue: [] }, backend: 'codex' }).ownCards, 'a page asked while the conversation is loaded again, or when its history could not be, says that these cards may be missing', busy);
    // two pages asked at one moment: one look, and both have what it found
    let looks = 0; const y = await world(recs, { from: 12, stores: fill });
    CX.transcriptFoldsAsync = (fp, b, q, ...r) => { if (q.kind === 'momentsAt') looks++; return real(fp, b, q, ...r); };
    let pair; try { pair = await Promise.all([ROADS.older(y, 0, 12, false), ROADS.older(y, 0, 12, false)]); } finally { CX.transcriptFoldsAsync = real; }
    ok(looks === 1 && pair.every((r) => own(r).length === names.length && !r.ownCards), 'two pages asked at one moment: one look for the lines, and both hold the cards', { looks, own: pair.map((r) => own(r).length) });
    // the session ends, its window stays open: what the load kept went with it, and the page says so. One that kept nothing has nothing to say
    const bare = await world(recs, { from: 12 }), bareFile = (await ROADS.older(bare, 0, 12, true)).file; LIVE.delete(x.sid); LIVE.delete(bare.sid);
    const after = [await ROADS.older(x, 0, 12, true, { file: good.file }), await ROADS.older(bare, 0, 12, true, { file: bareFile })];
    ok(after.every((r) => (r.messages || []).length === 12) && after[0].ownCards === 'unread' && !after[1].ownCards, 'an older page asked after the session ended says that these cards are missing, where there were any', after.map((r) => [(r.messages || []).length, r.ownCards || null, r.refused || null]));
    // THE SESSION TOOK ANOTHER CONVERSATION while a window still asks for the one it had (主开发 r16333): what that load kept is gone from there, and the page and the
    // search say so, also once that session ended. A session that kept no card aside says nothing
    const moved = await world(recs, { from: 12, stores: fill }), theirs = await world(chat(minutes(24)), { from: 12 }), movedFile = (await ROADS.older(moved, 0, 12, true)).file; moved.session.claudeSessionId = moved.session.backendSessionId = sess();
    const seen = async (door) => { const r = await ROADS.older(moved, 0, 12, true, { door, file: movedFile }); return [(r.messages || []).length, own(r).length, r.ownCards || null]; };
    const foreign = await ask(w, { endLine: '12', count: '12', sid: theirs.sid }, { file }), sought = [await ask(moved, { search: 'long ago', page: '1' }), await ask(x, { search: 'long ago', page: '1' }), await ask(w, { search: 'long ago', page: '1', sid: theirs.sid })].map((r) => (r.notSearched || []).filter((s) => s.why === 'hub-cards').length);
    ok(J(await seen(handle)) === J([12, 0, 'unread']) && (foreign.messages || []).length === 12 && own(foreign).length === 0 && !foreign.ownCards && J(sought) === J([1, 1, 0]), 'a page asked under a session that has taken another conversation since says that these cards are missing, and so does its search; one asked under a session that kept none says nothing', { moved: await seen(handle), foreign: [own(foreign).length, foreign.ownCards || null], sought });
    LIVE.delete(moved.sid); ok(J(await seen(handle)) === J([12, 0, 'unread']), '…also once that session ended: its conversation\'s id had changed under one list, as a fork\'s does', await seen(handle)); LIVE.set(moved.sid, moved.session);
    // a search whose own read of the list could not be had says it already: once is enough
    const one = { hits: [], notSearched: [{ from: null, to: null, why: 'hub-cards' }] }; LINES.findOwn(null, one, 'long', { first: true, gone: x.sid }); const cx = { hits: [], notSearched: [] }; LINES.findOwn({ olderDues: null }, cx, 'long', { first: true, backend: 'codex', session: { _rebuildQueue: [] } });
    ok(one.notSearched.length === 1 && cx.notSearched.length === 0, 'the word stands once in an answer; an agent whose cards carry no record\'s id has nothing kept aside, and its search does not say so', [one.notSearched, cx.notSearched]);
    const ENDED = doorWith('ended-alone', { route: [['session: null, gone: req.query.sid });', "session: null, gone: activeSessions.has(req.query.sid) ? '' : req.query.sid });"]] });
    ok(J(await seen(ENDED)) === J([12, 0, null]), 'RED (an ended session alone says it): that page is short of its cards and says nothing', await seen(ENDED));
    // the hub remembers the last loads that kept cards aside, and no more of them than its bound
    const FEW = MUT.load('src/normalizers.js', changed('src/normalizers.js', [['ASIDE_MAX = 512', 'ASIDE_MAX = 2']], 'few-aside'), 'few-aside'), three = [];
    for (let i = 0; i < 3; i++) three.push(await world(recs, { from: 12, by: FEW, stores: fill, live: false }));
    ok(J(three.map((t) => FEW.keptAside(t.sid))) === J([false, true, true]) && !FEW.keptAside(''), 'the set of such loads is bounded: the oldest is forgotten, the newest two are known', three.map((t) => FEW.keptAside(t.sid)));
    // an agent whose cards carry no record's id: its list's cards could not be told from the page's, so the page is the file's
    const other2 = N.createMessageManager('codex', sess(), {}); KINDS['a group\'s message'](x.session, when(20), 'a word'); N.placeGroupCard(other2, x.session._groupCards.at(-1).card);
    const got = LINES.ownCards(other2, [{ id: 'c1', role: 'user', srcLine: 11 }], { from: 11, to: 14, end: 12, backend: 'codex' });
    ok(other2.messages.length === 1 && J(got) === J({ messages: [{ id: 'c1', role: 'user', srcLine: 11 }] }), 'a page of an agent whose cards name no record is given nothing', got);
  });

  console.log('§11 RED COPIES');
  await section(async () => {
    const loader = (tag, edits) => { const M = MUT.load('src/normalizers.js', changed('src/normalizers.js', edits, tag), tag); M.setProposalCardSource(listOf(PROPOSALS)); return M; };
    const recs = chat(minutes(24)), group = 'a group\'s message', fill = (s) => [3, 8].forEach((m) => KINDS[group](s, when(m) + 10000, `word of ${m}`));
    /** how often each of the two messages stands over two pages that meet at line `cut` and the list */
    const count = async ({ door = handle, by = N, cut = 6, on = false } = {}) => {
      const w = await world(recs, { from: 12, stores: fill, by }), o = { door };
      const cards = [...(await ROADS.older(w, 0, cut, on, o)).messages, ...(await ROADS.older(w, cut, 12, on, o)).messages, ...w.list()];
      return [3, 8].map((m) => cards.filter((c) => c.peerGroup && c.content[0].text === `word of ${m}`).length);
    };
    ok(J(await count()) === J([1, 1]) && J(await count({ cut: 4 })) === J([1, 1]) && J(await count({ cut: 9 })) === J([1, 1]), 'a premise: each message once, wherever the two pages meet');
    const none = doorWith('no-layer', { route: [['...withOwn(asHeld(back.cards), slab)', 'messages: asHeld(back.cards)']] });   // stale-pins: kept — the red copy's own text
    ok(J(await count({ door: none })) === J([0, 0]), 'RED (the page lays nothing): the message is nowhere', await count({ door: none }));
    const heap = loader('heap', [['  noteAside(mm.sessionId);\n  return true;', '  return false;'], ['if (mm.olderDues && mm.olderDues.delete(id) && tell)', 'if (false)']]);
    ok(J(await count({ by: heap })) === J([2, 2]), 'RED (the heap kept beside the pages): the message stands twice', await count({ by: heap }));
    const both = doorWith('both-edges', { lines: [['pos > from || (pos === 0 && from === 0)', 'pos >= from']] }), neither = doorWith('no-edge', { lines: [['const lays = (pos) => pos <= to &&', 'const lays = (pos) => pos < to &&']] });
    ok(J(await count({ cut: 4, on: true })) === J([1, 1]) && J(await count({ door: both, cut: 4, on: true })) === J([2, 1]), 'RED (a page takes the cards above its first line too): the message where two pages meet stands on both (the range\'s cards: a page of the old slab never begins at the line it is asked from)', await count({ door: both, cut: 4, on: true }));
    ok(J(await count({ door: neither, cut: 4 })) === J([0, 1]), 'RED (a page leaves out what stands right below its last line): that message is on neither', await count({ door: neither, cut: 4 }));
    const impatient = loader('no-waits', [["(isProposalBlock(c) ? ['open', 'approved', 'failed'].includes(c.state)", '(isProposalBlock(c) ? false']]), w = await world(recs, { from: 12, by: impatient, stores: (s) => put(PROPOSALS, s, proposal('open', when(2))) });
    ok(!w.list().some((m) => m.noticeKind === 'browser-proposal'), 'RED (what waits is not asked): an open proposal leaves the list', w.list().map(kindOf).filter(Boolean));
    const handed = { type: 'user', webui_copy: true, _fromWebui: true, msgId: 'w-9', undelivered: true, timestamp: new Date(when(1)).toISOString(), message: { role: 'user', content: 'bring the ladder' } };
    const byClock = loader('by-the-clock', [['  if (live) return false;\n', '']]), e = await world(recs, { from: 12, by: byClock, stores: () => {} });
    byClock.feedProposalCard(e.session, { ...proposal('rejected', when(2)), at: when(2) });
    ok(e.list().length === 12, 'RED (a card born now judged by its time alone): on a clock that was set back it is nowhere in the list', e.list().length);
    const unheard = await clearedMeanwhile(loader('unheard-clear', [["  if (session._rebuildQueue) session._rebuildQueue.push({ kind: 'gclear', keys, text });", '']]));
    ok(J(unheard) === J([['a word to clear', false]]), 'RED (a clear that comes while a load runs not laid after it): the older page draws the cleared words', unheard);
    const deaf = loader('handed-counts', [['slabOf(inFile,', 'slabOf(records,']]), h = await world(recs, { from: 12, by: deaf, stores: fill, records: (r) => [handed, ...r] });
    ok(h.list().filter((m) => m.peerGroup).length === 2, 'RED (an undelivered message taken for the load\'s first record): what lies below it is heaped again', h.list().filter((m) => m.peerGroup).length);
    const bare = doorWith('no-held', { lines: [['...(to > end ? HOMES.layHeld(page, mm.messages, { head: from <= end }) : [])', '']] }), z = await world(recs, { from: 12, stores: (s) => KINDS[group](s, when(15) + 10000, 'in the list') }), reach = async (door) => (await ROADS.jump(z, 10, 20, true, { door })).messages.filter((m) => m.peerGroup).length;
    ok(await reach(handle) === 1 && await reach(bare) === 0, 'RED (the list\'s own cards left out of a page that reaches into it): the message is missing there', [await reach(handle), await reach(bare)]);
    const homesOf = (tag, from, to) => MUT.write('src/card-homes.js', changed('src/card-homes.js', [[from, to]], tag), tag, { esm: false });
    const behind = doorWith('behind-only', { lines: [["const HOMES = require('../card-homes.js');", `const HOMES = require(${J(homesOf('behind-only', 'else if (i === null) wait.push({ m });', 'else if (i === null) return;'))});`]] }), below = async (door) => (await ROADS.jump(z, 16, 20, true, { door })).messages.filter((m) => m.peerGroup).length;
    ok(await below(handle) === 1 && await below(behind) === 0, 'RED (such a card laid behind a record alone, never above one): the page that begins right below it has it not', [await below(handle), await below(behind)]);
  });
} catch (e) { ok(false, `the suite threw: ${e && e.stack}`); } finally { try { pool.close(); } catch { } }
report();
