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
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mod = (rel) => require(path.join(REPO, rel));
const { ok, report } = checker();
const J = (x) => JSON.stringify(x);
const HOME = os.homedir(), CWD = path.join(HOME, 'work', 'harbour');
const CX = mod('src/adapters/codex.js'), SS = mod('src/session-store.js'), N = mod('src/normalizers.js'), GC = mod('src/group-card.js'), NR = mod('src/notice-ring.js'), AF = mod('src/artifacts.js'), RT = mod('src/routes/sessions.js');
const { slabCardsToDraw, holdNames } = await import(pathToFileURL(path.join(REPO, 'src/lib/history-causes.js')).href);
const pool = CX.transcriptPool();

// ── THE ROUTE as the hub mounts it, over the live set `LIVE`; `rangeOn` = history.rangeCards ──
const LIVE = new Map();
let rangeOn = true;
const setting = (k) => (k === 'history.rangeCards' ? rangeOn : undefined);
mod('src/server/card-lines.js').wire({ serverSetting: setting });
const doorOf = (R) => {
  R.setup({ activeSessions: LIVE, webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (x) => new SS.SessionMessages(x, undefined, {}), BUFFERS_DIR: path.join(HOME, 'buffers'), PERMISSION_MODES: [], hosts: null, serverSetting: setting });
  return R.router.stack.filter((x) => x.route && x.route.path === '/api/session-history-gap' && x.route.methods.get).pop().route.stack[0].handle;
};
const handle = doorOf(RT);
const ask = async (w, query, { on = true, door = handle } = {}) => {
  const was = rangeOn; rangeOn = on;
  let status = 200, body = null;
  const res = { status(n) { status = n; return res; }, json(x) { body = JSON.parse(J(x)); return res; }, set() { return res; }, setHeader() { }, on() { }, end() { } };
  try { await door({ query: { backend: 'claude', backendSessionId: w.conv, cwd: CWD, sid: w.sid, ...query }, headers: {}, on() { } }, res); } finally { rangeOn = was; }
  return { status, ...(body || {}) };
};
const at1 = (on) => (on ? { at: '1' } : {});
const ROADS = {
  older: (w, from, to, on, o) => ask(w, { ...at1(on), endLine: String(to), count: String(to - from) }, { on, ...o }),
  jump: (w, from, to, on, o) => ask(w, { ...at1(on), startLine: String(from), count: String(to - from), whole: '1' }, { on, ...o }),
};
const SETTINGS = [true, false];   // the range's cards, the old slab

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
let nT = 0;
const hex = () => (++nT).toString(16).padStart(8, '0');
const proposal = (state, at) => ({ type: 'browser_proposal', id: `bl-${hex()}`, at, browserKey: 'bk-0000000a', host: 'example.com', url: 'https://example.com/', why: 'sign-in-refused', evidence: 'the page said no', tier: 2, site: '', plan: { kind: 'none', why: null, profileLabel: null }, state, decided: null, progress: null, outcome: null, told: false, digest: '' });
const KINDS = {
  'a group\'s message': (s, at, word) => { const group = { id: `g-${hex()}`, name: 'the harbour', at, from: 'Ada' }; GC.ringAdd(s._groupCards || (s._groupCards = []), { k: GC.cardKey(group), at, card: { fromName: 'Ada', text: word, group, shownAt: at } }); },
  'a notice of VibeSpace\'s own': (s, at, word) => { s._noticeCards = NR.addNotice(s._noticeCards, { card: { fromName: 'VibeSpace', text: word, kind: 'notification' }, at, msg: null }).ring; },
  'the counted line': (s, at) => { const r = s._noticeCards || (s._noticeCards = { list: [], dropped: 0, bytes: 0, droppedAt: 0, droppedSeq: 0, seq: 0 }); r.dropped = 3; r.droppedAt = at; r.droppedSeq = 0; },
  'a browser session\'s start': (s, at, word) => put(BROWSER, s, { id: `bs:${word}:start`, phase: 'start', at, session: `bs-${hex()}`, browserKey: 'bk-0000000a', profileId: null, label: word }),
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
const world = async (recs, { from = 0, stores = () => { }, session = {}, presses = null, stamped = true, live = true, records = (r) => r } = {}) => {
  const w = { sid: sess(), conv: sess(), recs, from };
  w.fp = SS.transcriptPathOf(w.conv, CWD);
  fs.mkdirSync(path.dirname(w.fp), { recursive: true }); fs.writeFileSync(w.fp, recs.map((r) => J(r)).join('\n') + '\n');
  const st = fs.statSync(w.fp);
  w.session = { backend: 'claude', claudeSessionId: w.conv, backendSessionId: w.conv, cwd: CWD, clients: new Map(), _normalizer: N.createMessageManager('claude', w.sid, { threadId: w.conv }), ...session };
  if (presses) w.session._normalizer._rewindPresses = presses;
  stores(w.session);
  const all = records(recs.slice(from).map((r) => JSON.parse(J(r))));
  const taken = stamped ? SS.SessionMessages.prototype.raw.call({ _whole() { }, _residentStart: { ino: st.ino, dev: st.dev, byte: bytesTo(recs, from), skipped: 0, runCut: null, held: false }, _all: all }) : all;
  await N.rebuildHistory(w.session, w.sid, taken, { fromStart: from === 0 });
  if (w.session._residentStart) w.session._residentStart = { ...w.session._residentStart, seeded: true };   // as a loaded conversation's is: its pages take the range's cards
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
/** the older pages of a load, read upward as a person scrolls: `count` lines each */
const upward = async (w, count, on) => { const pages = []; for (let end = w.from, i = 0; end > 0 && i < 60; i++) { const r = await ROADS.older(w, Math.max(0, end - (Array.isArray(count) ? count[i] ?? end : count)), end, on); pages.unshift(r); if (!Number.isFinite(r.fromLine) || r.fromLine >= end) break; end = r.fromLine; } return pages; };

try {
  console.log('§1 THE TABLE: every kind a store gives back, in its place');
  {
    const N_LINES = 40, FROM = 24, recs = chat(minutes(N_LINES));
    // each kind at five moments: before the first record, inside an older page, where two pages meet (line 16), right above the loaded part, inside it
    const MOMENTS = [-5, 10, 15, 23, 30], names = Object.keys(KINDS), many = names.filter((k) => k !== 'the counted line');
    const fill = (s) => { for (const m of MOMENTS) many.forEach((k, i) => KINDS[k](s, when(m) + 10000 + i * 5000, `${k} of minute ${m}`)); };
    const w = await world(recs, { from: FROM, stores: fill }), W = await world(recs, { stores: fill, live: false });
    ok(many.every((k) => W.list().filter((m) => kindOf(m) === k).length === MOMENTS.length) && W.list().filter((m) => !kindOf(m)).length === N_LINES, 'a premise: the whole file\'s load draws each kind at its five moments, and every record', many.map((k) => [k, W.list().filter((m) => kindOf(m) === k).length]));
    const cell = async (name, kinds, x, X) => {
      const got = {};
      const see = async (road, on, cards, a, b) => { for (const k of kinds) { const g = sigs(x, cards, k), want = sigs(X, segment(X, a, b), k); (got[k] = got[k] || []).push(J(g) === J(want) ? null : { road, on, missing: want.filter((s) => !g.includes(s)).slice(0, 2), more: g.filter((s) => !want.includes(s)).slice(0, 2), n: [g.length, want.length] }); } };
      if (name === 'the loaded part') await see('list', null, x.list(), FROM, N_LINES);
      else for (const on of SETTINGS) {
        if (name === 'an older page') { const p = await upward(x, FROM, on); await see('older', on, p.flatMap((r) => r.messages || []), 0, FROM); }
        if (name === 'where two pages meet') { const p = await upward(x, 8, on); for (const r of p) await see(`older ${r.fromLine}..${r.toLine}`, on, r.messages, r.fromLine, r.toLine); if (p.length !== 3) got.pages = [p.length]; }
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
    ok(own.length === 4 * 4 && own.every((m) => String(m.id).startsWith(`${w.sid}:`)) && own.every((m) => W.list().some((x) => part(x) === part(m))) && new Set(pages.map((m) => m.id)).size === pages.length, 'a store\'s card wears the id its maker gives it, under this conversation\'s own prefix, and no two cards of the pages share one', { own: own.length, all: pages.length, ids: new Set(pages.map((m) => m.id)).size });
  }

  console.log('§2 EACH ONCE, WHEREVER TWO PAGES MEET');
  {
    const FROM = 12, N_LINES = 16, group = 'a group\'s message';
    /** groups at these moments; a page's cut at every line of the older part: how often each card stands over the two pages and the list */
    const over = async (times, moments) => {
      const recs = chat(times), st = (s) => moments.forEach((t, i) => { KINDS[group](s, t - GC.PLACE_SLACK_MS, `word ${i}`); KINDS['a browser session\'s start'](s, t, `look ${i}`); KINDS['a deliverable'](s, t, `file ${i}`); });
      const w = await world(recs, { from: FROM, stores: st }), W = await world(recs, { stores: st, live: false }), off = [], order = [];
      for (let c = 1; c < FROM; c++) {
        const on = c % 2 === 0, pages = await upward(w, [FROM - c], on), cards = [...pages.flatMap((r) => r.messages || []), ...w.list()], n = {};
        for (const m of cards) if (kindOf(m)) { const k = J([kindOf(m), m.content]); n[k] = (n[k] || 0) + 1; }
        const twice = Object.entries(n).filter(([, v]) => v !== 1).length;
        if (twice || Object.keys(n).length !== 3 * moments.length) off.push({ c, on, seen: Object.keys(n).length, of: 3 * moments.length, twice });
        if (J(sigs(w, cards)) !== J(sigs(W, W.list()))) order.push(c);
      }
      return { off, order };
    };
    const mid = Array.from({ length: N_LINES }, (_, i) => when(i) + 30000);
    const plain = await over(minutes(N_LINES), mid);
    ok(plain.off.length === 0 && plain.order.length === 0, 'a card between any two records: once, on one of the two pages or in the list, in the whole load\'s order', plain);
    const same = await over(minutes(N_LINES), minutes(N_LINES));
    ok(same.off.length === 0 && same.order.length === 0, 'a card of the very moment of a record: once, on the side of it the whole load gives it', same);
    const bare = minutes(N_LINES).map((t, i) => ([3, 4, 5, 9, 11].includes(i) ? null : t)), none = await over(bare, mid);
    ok(none.off.length === 0 && none.order.length === 0, 'records that say no time, at a page\'s edge too: once, before the next record that says one', none);
    // a resume after a clock was set back: the times fall by an hour in the middle and climb again
    const back = minutes(N_LINES).map((t, i) => (i >= 6 ? t - 60 * MIN : t)), fell = await over(back, [...mid, ...mid.map((t) => t - 60 * MIN)]);
    ok(fell.off.length === 0, 'a file whose times go back: each card stands once, on one page or in the list', fell.off);
    const head = await over([null, null, ...minutes(N_LINES).slice(2)], [when(-3), when(0), when(1) + 1000]);
    ok(head.off.length === 0, 'a card older than the file\'s first time stands once, on the page of the file\'s head', head.off);
  }

  console.log('§3 THE PILE GOES ONLY WHERE THE OLDER PAGES CAN BRING THE CARDS');
  {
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
    for (const [backend, rec] of [['codex', (i) => ({ timestamp: new Date(when(i)).toISOString(), type: 'event_msg', payload: { type: 'user_message', message: `ask ${i}` } })], ['gemini', (i) => ({ type: 'acp', ts: new Date(when(i)).toISOString(), method: 'session/update', params: {} })]]) {
      const s = { backend, backendSessionId: sess(), cwd: CWD, clients: new Map(), _normalizer: null }, sid = sess();
      s._normalizer = N.createMessageManager(backend, sid, {}); fill(s);
      await N.rebuildHistory(s, sid, [rec(8), rec(9)], {});
      const got = s._normalizer.messages.filter((m) => kindOf(m)).map(kindOf).sort();
      ok(['a group\'s message', 'a browser session\'s start', 'a settled proposal'].every((k) => got.includes(k)), `${backend}: its load keeps them above its first record`, got);
    }
  }

  console.log('§4 WHAT STILL WAITS STAYS IN THE LIST');
  {
    const recs = chat(minutes(16)), offer = { accountKey: 'acc-1', accountLabel: 'harbour', scope: 'week', resetAt: when(9999), available: 1, mode: 'ask' };
    const waits = (s) => { for (const st of ['open', 'approved']) put(PROPOSALS, s, proposal(st, when(2))); put(PROPOSALS, s, proposal('rejected', when(4))); };
    const w = await world(recs, { from: 8, stores: waits }), states = (cards) => cards.filter((m) => m.noticeKind === 'browser-proposal').map((m) => m.content[0].state).sort();
    ok(J(states(w.list())) === J(['approved', 'open']), 'a proposal nobody answered and one that runs stay in the list; the settled one is an older page\'s', states(w.list()));
    for (const on of SETTINGS) { const p = (await upward(w, 8, on)).flatMap((r) => r.messages || []); ok(J(states(p)) === J(['rejected']), `…and the older page draws the settled one alone (${on ? 'the range\'s cards' : 'the old slab'})`, states(p)); }
    // an offer with its button is the ring's own word for «waits»: read there, never guessed here
    const ring = NR.addNotice(null, { card: { fromName: 'VibeSpace', text: 'a reset is on offer', kind: 'notification', resetCredit: offer }, at: when(3), msg: null }).ring, open = NR.isWaiting(ring.list[0]);
    const o = await world(recs, { from: 8, stores: (s) => { s._noticeCards = ring; } }), inList = o.list().some((m) => m.ownNotice), inPage = (await upward(o, 8, true)).flatMap((r) => r.messages || []).some((m) => m.ownNotice);
    ok(inList === open && inPage === !open, `an offer stands in the list while its button waits, else on its page (it waits: ${open})`, { inList, inPage, open });
    // a message of the person's that was never delivered is drawn from the handed records at the head of the load: it stays, and the load's own
    // first moment is still its first record's, so what lies between the two is the older pages'
    const handed = { type: 'user', webui_copy: true, _fromWebui: true, msgId: 'w-9', undelivered: true, timestamp: new Date(when(1)).toISOString(), message: { role: 'user', content: 'bring the ladder' } };
    const h = await world(recs, { from: 8, stores: (s) => KINDS['a group\'s message'](s, when(4) + 10000, 'between the two'), records: (r) => [handed, ...r] });
    const hp = (await upward(h, 8, true)).flatMap((r) => r.messages || []);
    ok(h.list().filter((m) => m.queueState === 'undelivered').length === 1 && !h.list().some((m) => m.peerGroup) && hp.filter((m) => m.peerGroup).length === 1 && !hp.some((m) => m.queueState), 'a message that was not delivered stays in the list; a card of the time between it and the first record is an older page\'s', { list: h.list().slice(0, 3).map((m) => m.queueState || kindOf(m) || m.role), page: hp.filter((m) => kindOf(m)).map(kindOf) });
  }

  console.log('§5 TWO DEVICES WITH DIFFERENT LOADED PARTS');
  {
    const recs = chat(minutes(40)), names = Object.keys(KINDS).filter((k) => k !== 'the counted line');
    const fill = (s) => [-2, 5, 11, 19, 27, 36].forEach((m) => names.forEach((k, i) => KINDS[k](s, when(m) + 10000 + i * 5000, `${k} of minute ${m}`)));
    const w = await world(recs, { from: 24, stores: fill }), W = await world(recs, { stores: fill, live: false }), want = J(sigs(W, W.list()));
    /** a page's screen: what it holds, by the page's own rule of one id a card */
    const screen = (cards) => { const held = new Map(); for (const m of cards) holdNames(held, m); return { cards: cards.slice(), above(more) { this.cards.unshift(...slabCardsToDraw(more, held)); }, below(more) { this.cards.push(...slabCardsToDraw(more, held)); } }; };
    // one holds the newest ten cards, pages up through the list, then by line; the other jumped to the middle and read both ways to the ends
    for (const on of SETTINGS) {
      const a = screen(w.list().slice(-10)); a.above(w.list().slice(0, -10));
      for (const r of (await upward(w, 7, on)).reverse()) a.above(r.messages || []);
      const b = screen([]), j = await ROADS.jump(w, 9, 20, on); b.below(j.messages || []);
      for (let l = j.toLine, i = 0; l < 40 && i < 9; i++) { const r = await ROADS.jump(w, l, Math.min(40, l + 6), on); b.below(r.messages || []); if (!(r.toLine > l)) break; l = r.toLine; }
      for (let l = j.fromLine, i = 0; l > 0 && i < 9; i++) { const r = await ROADS.older(w, Math.max(0, l - 5), l, on); b.above(r.messages || []); if (!(r.fromLine < l)) break; l = r.fromLine; }
      ok(J(sigs(w, a.cards)) === want && J(sigs(w, b.cards)) === want, `each shows every card once, in the whole load's order (${on ? 'the range\'s cards' : 'the old slab'})`, { a: a.cards.length, b: b.cards.length, want: W.list().length });
    }
  }

  console.log('§6 THE LIST\'S OWN CARDS OF NO RECORD, ON A PAGE THAT REACHES INTO THE LIST');
  {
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
    N.feedGroupCard(w.session, { fromName: 'Ada', text: 'a word on the way', group: { id: `g-${hex()}`, name: 'the harbour', at: when(26), from: 'Ada' }, shownAt: when(26) });
    live(typed(when(27), 'and lower it')); live(said(when(28), 'Lowered.'));
    N.feedPeerCard(w.session, { fromName: 'VibeSpace', text: 'the job is done', kind: 'notification' });
    w.recs = [...recs, ...more]; fs.appendFileSync(w.fp, more.map((r) => J(r)).join('\n') + '\n');
    const list = w.list(), hubOnly = list.filter((m) => m.ownNotice || m.peerGroup || m.status === 'error').length;
    ok(hubOnly === 4, 'a premise: the list holds two notices, a group\'s message and a turn\'s error between its records', list.slice(-10).map((m) => [m.id, m.role, m.noticeKind, m.status]));
    for (const on of SETTINGS) for (const [name, a, b] of [['a jump\'s page', 4, 28], ['a newer page', 12, 28], ['a page of the last lines', 25, 28]]) {
      const r = await ROADS.jump(w, a, b, on), cards = (r.messages || []).filter((m) => { const l = lineOf(w, m); return l < 0 || l >= 8; }), ids = (l) => l.map((m) => m.id);
      const start = list.findIndex((m) => lineOf(w, m) === Math.max(8, a));
      ok(J(ids(cards)) === J(ids(list.slice(start))), `${name} (${on ? 'the range\'s cards' : 'the old slab'}): the list's cards of its lines in the list's order, those of no record between them`, { got: ids(cards).slice(-9), want: ids(list.slice(start)).slice(-9), road: r.cards });
    }
    const two = [await ROADS.jump(w, 12, 25, true), await ROADS.jump(w, 25, 28, true)].flatMap((r) => r.messages || []), n = (id) => two.filter((m) => m.id === id).length;
    ok(list.filter((m) => m.ownNotice || m.peerGroup || m.status === 'error').every((m) => n(m.id) === 1), 'where two such pages meet, each of them stands on one page', list.filter((m) => m.ownNotice || m.peerGroup || m.status === 'error').map((m) => [m.id, n(m.id)]));
  }

  console.log('§7 A REWIND');
  {
    // lines 0-3 a talk, 4-7 what was taken back, 8 the CLI's row (it says no time), 9-19 what came after; the load begins at line 14
    const base = chat(minutes(8)), row = { type: 'last-prompt', explicit: true, rewound: true, sessionId: 's', leafUuid: base[3].uuid, cutUuid: base[4].uuid }, recs = [...base, row, ...chat(minutes(20)).slice(9)];
    const fill = (s) => { for (const [m, k] of [[2, 'stands'], [5, 'inside'], [7, 'before the press'], [8, 'after the press']]) { KINDS['a group\'s message'](s, when(m) + 10000, `${k}, a word`); KINDS['a browser session\'s start'](s, when(m) + 20000, k); KINDS['a deliverable'](s, when(m) + 30000, k); } };
    for (const [said2, presses] of [['its press known', [{ id: 'vsr-1', at: when(8), target: base[4].uuid }]], ['its press not known', null]]) {
      const w = await world(recs, { from: 14, stores: fill, presses }), W = await world(recs, { stores: fill, presses, live: false });
      for (const on of SETTINGS) {
        // with no press known the whole load leaves the mark off a deliverable (r15689 reads it from the press); the page has its neighbours: below
        const told = (l) => (presses ? l : l.filter((m) => m.noticeKind !== 'artifact'));
        const p = (await upward(w, 14, on)).flatMap((r) => r.messages || []), g = sigs(w, told(p)), want = sigs(W, told(segment(W, 0, 14)));
        ok(J(g) === J(want) && want.some((x) => x.includes('rollback')), `a rewind on an older page, ${said2}: each card on its side of the press, with the mark or without, as the whole load has it (${on ? 'the range\'s cards' : 'the old slab'})`, { more: g.filter((x) => !want.includes(x)).slice(0, 4), missing: want.filter((x) => !g.includes(x)).slice(0, 4) });
      }
      // the row lies below the page: its cards were taken back all the same
      const low = await ROADS.older(w, 5, 7, false), mark = (l) => l.filter((m) => kindOf(m)).map((m) => m.rewound || null);
      ok(J(mark(low.messages || [])) === J(['rollback', 'rollback', 'rollback']), `a page inside what was taken back, ${said2}: a card between two such messages wears the mark`, mark(low.messages || []));
    }
  }

  console.log('§8 THE SEARCH');
  {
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
    for (const on of SETTINGS) for (const h of old) { const start = Math.max(0, h.line - 3), r = await ROADS.jump(w, start, start + 6, on); if (!(r.messages || []).some((m) => m.id === h.id)) lost.push([on, h.line, h.id]); }
    ok(old.length > 0 && lost.length === 0, 'the jump to the hit\'s line reads a page that holds the very card', lost.slice(0, 4));
  }
} catch (e) { ok(false, `the suite threw: ${e && e.stack}`); } finally { try { pool.close(); } catch { } }
report();
