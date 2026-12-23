#!/usr/bin/env node
// A RECORD IS READ ONCE, WHAT STANDS ABOVE THE LIST (E8, row B-54e3, unit B commit (b); lane lg-vault-file, 主开发 r16307 / r16542) — in-process, over made-up claude transcripts
// written to files: the product's own load, its route (src/routes/sessions.js) and the real transcript service over its pool's workers. The loaded list shows each record once
// (scripts/test-read-once.mjs), and which lines of a file are a second place is told by the folds (scripts/test-read-once-file.mjs). HERE both meet: the pages above the list, a
// jump's pages, the map and the search. THE JUDGE knows by its own making (scripts/lib/twice-written.mjs) which lines are one record; THE TWIN is the file with each record written
// at its one place alone, converted whole: the pages and the list together must be the twin, card by card, in its order. With the range's cards on (they draw a call at its first line
// and at no other) the pages go by the records' first lines whatever the list holds: there the pages alone must be the twin's part above the list.
//   §1 THE PAGES ABOVE A LIST: every file, begun inside a stretch, between its places and behind them; whole and seven lines at a time; the range's cards and the old slab; a View
//   §2 A LIST HAS AN END TOO: a stretch written again after the load; the first page before the fact is known; nothing but second places above
//   §3 NEVER A WORD LESS: a call whose answer was not written again, words that were written over, pages of any length; a call answered in the list alone; one card of two records, one
//      of them shown elsewhere (words behind words, pictures behind pictures and around a stretch, the same words sent again, close by and far above)
//      What the list has from the output ring alone (the ring kept from before, the conversation since grown elsewhere) stands once
//   §4 A REWIND strikes on a page what it strikes in the list of the whole file
//   §5 THE ANCHOR that stands on two lines
//   §6 A JUMP: its pages hold each record at its first line, and it lands there whatever line it was sent to
//   §7 THE MAP AND THE SEARCH
//   §8 THE FACT'S LIFE on the hub: asked behind an answer, asked again, another file, one written anew under its own number, a look that fails; who has none
//   §9 A PAGE READ ON where every card of it went
//   §10 RED COPIES
import { anchored } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { sess, uid, mint, when, again, typed, said, call, result, stretch, near, file, line, laterOf, FILES, SHORTER } from './lib/twice-written.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mod = (rel) => require(path.join(REPO, rel)), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const { ok, report } = checker();
const J = (x) => JSON.stringify(x), pause = (ms) => new Promise((r) => { setTimeout(r, ms); });
const HOME = os.homedir(), CWD = path.join(HOME, 'work', 'harbour'), BUF = path.join(HOME, 'buffers');
const ONCE = mod('src/read-once.js'), FILE = mod('src/server/read-once-file.js'), CX = mod('src/adapters/codex.js'), SS = mod('src/session-store.js'), N = mod('src/normalizers.js'), SEAM = mod('src/history-seam.js'), LINES = mod('src/server/card-lines.js'), TSV = mod('src/transcript-service.js');
const ALL = { ...FILES, ...SHORTER };

// ── THE ROUTE as the hub mounts it, over the live set `LIVE`; `rangeOn` = history.rangeCards ──
const LIVE = new Map();
let rangeOn = false;
const setting = (k) => (k === 'history.rangeCards' ? rangeOn : undefined);
LINES.wire({ serverSetting: setting });
const MUT = mutantCopies('read-once-pages', REPO);
const changed = (rel, edits, tag) => edits.reduce((s, [from, to]) => anchored(s, from, to, `${tag}: ${rel}`), read(rel));
const handleOf = (R) => {
  R.setup({ activeSessions: LIVE, webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (x) => new SS.SessionMessages(x, undefined, {}), BUFFERS_DIR: BUF, PERMISSION_MODES: [], hosts: null, serverSetting: setting });
  return R.router.stack.filter((x) => x.route && x.route.path === '/api/session-history-gap' && x.route.methods.get).pop().route.stack[0].handle;
};
/** the product's own door, but for the bound of the look for rewinds, two seconds, which one of hundreds may pass on a loaded machine. `route` / `keep` / `rule`: the edits of a red
 *  copy, in the route, in src/server/read-once-file.js and in src/read-once.js as those two load it; `service`: in the transcript service; `lines`: in src/server/card-lines.js → { handle, kept: the facts that door holds } */
const doorWith = (tag, { route = [], keep = [], rule = [], service = [], lines = [] } = {}) => {
  const patient = MUT.write('src/server/card-lines.js', changed('src/server/card-lines.js', [['const CUTS_WAIT_MS = 2000,', 'const CUTS_WAIT_MS = 60000,'], ...lines], tag), `${tag}-lines`, { esm: false });
  require(patient).wire({ serverSetting: setting });
  const edits = [["const HELD = require('../server/card-lines.js');", `const HELD = require(${J(patient)});`], ...route]; let kept = FILE;
  if (keep.length || rule.length) {
    const at = rule.length ? MUT.write('src/read-once.js', changed('src/read-once.js', rule, tag), `${tag}-rule`, { esm: false }) : null;
    const f = MUT.write('src/server/read-once-file.js', changed('src/server/read-once-file.js', [...(at ? [["const ONCE = require('../read-once.js');", `const ONCE = require(${J(at)});`]] : []), ...keep], tag), `${tag}-file`, { esm: false });
    kept = require(f); edits.push(["FILE = require('../server/read-once-file.js')", `FILE = require(${J(f)})`]); if (at) edits.push(["const ONCE = require('../read-once.js'), FILE", `const ONCE = require(${J(at)}), FILE`]);
  }
  if (service.length) edits.push(["require('../transcript-service')", `require(${J(MUT.write('src/transcript-service.js', changed('src/transcript-service.js', service, tag), `${tag}-service`, { esm: false }))})`]);
  return { handle: handleOf(MUT.load('src/routes/sessions.js', changed('src/routes/sessions.js', edits, tag), tag)), kept: kept._keptForTest };
};
const DOOR = doorWith('patient'), TOLD = new Set();   // TOLD: every name an answer of the route had, its own and its gap's
const ask = async (w, query, { on = false, door = DOOR, seeded = on } = {}) => {
  const was = rangeOn; rangeOn = on; if (w.stamp) w.stamp.seeded = seeded;   // with the range's cards on a list is seeded at its begin, and its pages are those cards; else it is not, as a rule
  let status = 200, body = null;
  const res = { status(n) { status = n; return res; }, json(x) { body = JSON.parse(J(x)); return res; }, set() { return res; }, setHeader() { }, on() { }, end() { } };
  try { await door.handle({ query: { backend: 'claude', backendSessionId: w.conv, cwd: CWD, sid: w.sid, ...(w.rs ? { rs: w.rs } : {}), ...query }, headers: {}, on() { } }, res); } finally { rangeOn = was; }
  for (const x of [body, body && body.gap]) for (const k of Object.keys(x || {})) TOLD.add(k);
  return { status, ...(body || {}) };
};
/** the look for this file has come home: asked as the page asks when its window opens (the map's own first ask), then waited for */
const known = async (w, door = DOOR) => {
  await ask(w, { info: '1', at: '1' }, { door, on: true });
  for (let i = 0; i < 6000; i++) { const row = door.kept.get(w.fp); if (row && !row.out) return row; await pause(5); }
  throw new Error('the look for the second places never came home');
};

// ── A WINDOW: the lines [from, upTo) of the file read by the product's own reader, the file's rest written after that ──
const startsOf = (recs) => { let b = 0; return recs.map((r) => { const s = b; b += Buffer.byteLength(line(r)); return s; }); };
const answers = (r) => !!r && !!r.message && Array.isArray(r.message.content) && r.message.content.some((b) => b.type === 'tool_result');
const windowOn = async (recs, { from, upTo = recs.length, view = false, ring = [] } = {}) => {
  const conv = sess(), w = { conv, sid: view ? `view-${conv}` : sess(), recs, fp: SS.transcriptPathOf(conv, CWD) };
  fs.mkdirSync(path.dirname(w.fp), { recursive: true }); fs.writeFileSync(w.fp, recs.slice(0, upTo).map(line).join(''));
  const st = fs.statSync(w.fp), starts = startsOf(recs), session = { backend: 'claude', mode: 'chat', claudeSessionId: conv, backendSessionId: conv, cwd: CWD, clients: new Map(), buffer: ring.map(line).join('') };
  const sm = new SS.SessionMessages({ ...session, clients: new Map() }, w.sid, { buffersDir: BUF, permissionModes: ['default'] });
  sm._takenEntry = { messages: recs.slice(from, upTo).map((r) => JSON.parse(J(r))), starts: starts.slice(from, upTo), spanStart: starts[from], spanEnd: st.size, ino: st.ino, dev: st.dev };
  try { sm._ensureParsed(); } finally { sm._takenEntry = null; }
  w.session = { ...session, _normalizer: N.createMessageManager('claude', w.sid, { threadId: conv }) };
  await N.rebuildHistory(w.session, w.sid, sm.raw(), { fromStart: from === 0 });
  w.stamp = w.session._residentStart = { ...w.session._residentStart };
  w.begin = from + w.stamp.skipped; w.end = upTo;
  if (view) SS.noteViewStamp(w.sid, conv, w.stamp); else LIVE.set(w.sid, w.session);
  if (upTo < recs.length) fs.appendFileSync(w.fp, recs.slice(upTo).map(line).join(''));
  w.list = () => w.session._normalizer.messages; w.raw = sm.raw();
  return w;
};
/** the same, begun no earlier than `from` (the message it begins in, with what a person said before it, goes to the page above: src/history-seam.js leadCut) and not at an answer: a list that begins at one reads its call's next answer (scripts/test-read-once.mjs), and this judge goes by the lines alone */
const windowNear = async (recs, x) => { for (let from = x.from; from < recs.length; from++) { const w = await windowOn(recs, { ...x, from }); if (!answers(recs[w.begin])) return w; } throw new Error('no line to begin at'); };

// ── THE JUDGE ──
/** the one place of each line's record for a list that holds the lines [begin, end): the least of them, else its first */
const placesOf = (recs, begin = 0, end = 0) => {
  const later = laterOf(recs), first = (l) => later.get(l) ?? l, places = new Map(); recs.forEach((_, l) => places.set(first(l), [...(places.get(first(l)) || []), l]));
  return (l) => { const at = places.get(first(l)); return at.find((x) => x >= begin && x < end) ?? at[0]; };
};
const partOf = (m) => String(m.id).slice(String(m.id).indexOf(':') + 1).replace(/@L\d+/, '').replace(/\.\d+$/, ''), wordsOf = (m) => (Array.isArray(m.content) ? m.content : []).map((b) => b.text || b.name || b.data || '').join(' ');
/** what a person reads of a card: a call by its name and how it stands, the rest by whose words. (A card's own name is not asked: words written into an answer that is left out stand under that one's; nor how
 *  many cards the pictures of a call make: each picture is one) */
const sigOf = (m) => `${m.role}${m.role === 'tool' ? ` ${partOf(m)} ${m.status}` : ''} ${wordsOf(m)}`, sigs = (cards) => cards.flatMap((m) => (m.imageAttachment ? m.content.map((b) => `picture ${b.data}`) : [sigOf(m)]));
/** the twin's cards, those begun above the line `upTo`. An answer is closed where lines are left out, for something stood there */
const twinOf = (recs, place, upTo = Infinity) => {
  const mm = N.createMessageManager('claude', 'twin'); let last = -1; mm._live = false;
  recs.forEach((r, l) => { if (place(l) !== l) return; const c = Object.defineProperty(JSON.parse(J(r)), '__line', { value: l }); if (last !== l - 1) mm._finalizeStreaming(false); last = l; mm._feedRecord(c, false); });
  mm._finishHistory(); return sigs(mm.tail(mm.total).filter((m) => m.srcLine < upTo));
};
/** what the pages above a line show where they go by the records' first lines */
const firstsAbove = (recs, upTo) => twinOf(recs, placesOf(recs), upTo);
/** the older pages, read upward as a person scrolls; the first one ends where the list begins */
const upward = async (w, count, { on = false, door = DOOR, seeded = on, at = on } = {}) => {
  const pages = []; let end = w.begin;
  for (let i = 0; end > 0 && i < 400; i++) {
    const r = await ask(w, { ...(at ? { at: '1' } : {}), endLine: String(end), count: String(count) }, { on, door, seeded });
    if (!Array.isArray(r.messages)) throw new Error(`no page: ${J(r).slice(0, 300)}`);
    pages.unshift(r); if (r.toLine !== end || !(r.fromLine < end)) { pages.gap = [end, r.fromLine, r.toLine]; break; } end = r.fromLine;
  }
  return pages;
};
/** the names that stand on two cards of which the page draws one: it drops a card whose name it holds, but for one whose line is known to be another (src/lib/history-causes.js isElsewhere; other
 *  words under one id are two records, on two pages under one name) */
const dropped = (cards) => { const at = new Map(), out = []; for (const m of cards) { const had = at.get(m.id); if (had && !(Number.isFinite(m.srcLine) && had.every((l) => Number.isFinite(l) && l !== m.srcLine))) out.push(m.id); at.set(m.id, [...(had || []), m.srcLine]); } return out; };
/** a window's pages and its list against the twin (`list` = [], the pages alone): null, or how they differ */
const differs = (w, pages, due = twinOf(w.recs, placesOf(w.recs, w.begin, w.end)), list = w.list()) => {
  const cards = [...pages.flatMap((p) => p.messages), ...list], have = sigs(cards), twice = dropped(cards);
  if (!pages.gap && J(have) === J(due) && !twice.length) return null;
  const left = due.slice(), more = have.filter((s) => { const i = left.indexOf(s); if (i < 0) return true; left.splice(i, 1); return false; });
  return { begin: w.begin, twiceN: more.length, lostN: left.length, more: more.slice(0, 3), missing: left.slice(0, 3), twice: twice.slice(0, 2), gap: pages.gap || null };
};
const section = async (name, fn) => { console.log(name); try { await fn(); } catch (e) { ok(false, `the section threw, its later legs did not run: ${e && e.stack}`); } };

/** the lists each file is opened with: begun inside the first stretch written again, right before it, and near the file's end */
const beginsOf = (recs) => { const second = [...laterOf(recs).keys()].sort((a, b) => a - b); return [...new Set([second[3] ?? second[0], second[0] - 1, recs.length - 2])]; };

fs.mkdirSync(BUF, { recursive: true });
await section('§1 the pages above a list', async () => {
  const bad = [], at = { windows: 0, walks: 0, pages: 0, range: 0, passed: 0 }, premises = [];
  for (const [name, recs] of Object.entries(ALL)) for (const [k, from] of beginsOf(recs).entries()) {
    const w = await windowNear(recs, { from, view: k === 1 }), place = placesOf(recs, w.begin, w.end), due = twinOf(recs, place), row = await known(w); at.windows++; at.passed += recs.filter((_, l) => l < w.begin && place(l) !== l).length;
    if (row.mark.line !== recs.length || row.mark.byte !== fs.statSync(w.fp).size || !row.runs.length || J(w.stamp.load) !== J({ from: startsOf(recs)[w.begin], to: fs.statSync(w.fp).size })) premises.push([name, from, row.mark, w.stamp]);
    for (const [on, count] of k === 2 ? [[false, 7], [true, 2000]] : [[false, 2000], [true, 7]]) {
      const pages = await upward(w, count, { on }), d = on ? differs(w, pages, firstsAbove(recs, w.begin), []) : differs(w, pages, due); at.walks++; at.pages += pages.length; at.range += pages.filter((p) => p.cards === 'range').length;
      if (d) bad.push([name, on ? 'range' : 'slab', count, d]);
    }
  }
  ok(premises.length === 0, `a premise: ${at.windows} windows, the fact of each file home, and each stamp says which bytes its list was read from`, premises.slice(0, 2));
  ok(bad.length === 0 && at.passed > 100 && at.range > 20 && at.pages > at.walks, `${Object.keys(ALL).length} files, ${at.windows} lists, ${at.walks} walks up in ${at.pages} pages (${at.range} of the range's cards): the pages and the list are the twin, card by card, or the pages alone its part above the list; ${at.passed} lines above the lists have their place in them`, bad.slice(0, 3));
  // a list seeded past the file's first byte, the range's cards turned off since: what its seed knows it does not draw, so its pages go by the first lines as well
  const one = await windowNear(FILES['three places'], { from: 25 }); await known(one); const pages = await upward(one, 2000, { seeded: true });
  ok(pages.every((p) => p.cards !== 'range') && differs(one, pages, firstsAbove(one.recs, one.begin), []) === null, 'a list that was seeded at its begin, with the old slab: each record at its first line', differs(one, pages, firstsAbove(one.recs, one.begin), []));
  // THE SETTING ON, A LIST THAT WAS NOT SEEDED, and its page asked by line: the old slab draws it, by the list's own places
  const plain = await windowNear(FILES['three places'], { from: 25 }), bySetting = doorWith('by-setting', { route: [['!!createTranscriptService.rangeRoad({ rangeOn: createTranscriptService.rangeCardsOn(serverSetting), stamp: seam.stamp }).opts.ranges', 'createTranscriptService.rangeCardsOn(serverSetting)']] }); await known(plain); await known(plain, bySetting);
  const line1 = async (door) => { const p = await upward(plain, 2000, { on: true, seeded: false, at: false, door }); return [p.map((x) => x.cards || null), differs(plain, p)]; }, [mine1, set1] = [await line1(DOOR), await line1(bySetting)];
  ok(mine1[0].length > 0 && mine1[0].every((c) => c === 'unseeded') && mine1[1] === null, 'the range\'s cards on, a list that was not seeded: the old slab, and what the list holds is on no page', mine1);
  ok(!!set1[1] && set1[1].twiceN > 0 && set1[1].lostN === 0, 'RED (the setting alone asked): the pages repeat the list', set1);
  // a conversation born here says no load: its list drew each record as it was said, at its first line, so the pages leave none out for it
  delete one.stamp.load; const born = await upward(one, 2000), all = differs(one, born, firstsAbove(one.recs, one.begin), []);
  ok(all === null && placesOf(one.recs, one.begin, one.end)(7) !== 7, 'a list that does not say which bytes it was read from: each record at its first line', all);
});

/** a stretch, then a word, then the stretch again and a word more: the file most legs below are of */
const PLAIN = (w) => { const S = stretch(w); return { S, recs: file(near(`${w}1`), S, near(`${w}2`), () => again(S), near(`${w}3`)) }; };
/** a stretch of three hundred lines, a word, the stretch again, a word */
const LONG = () => { const S = Array.from({ length: 30 }, (_, i) => stretch(`long${i}`)).flat(); return file(S, near('h1'), () => again(S), near('h2')); };
await section('§2 a list has an end too', async () => {
  // WRITTEN AGAIN AFTER THE LOAD: a live list draws nothing of it, so the record's place is the page above
  const { recs } = PLAIN('late'), w = await windowNear(recs, { from: 12, upTo: 14 }); await known(w);
  const got = [differs(w, await upward(w, 2000)), differs(w, await upward(w, 7, { on: true }))], place = placesOf(recs, w.begin, w.end), due = recs.map((_, l) => l).filter((l) => l < w.end && place(l) === l).length;
  // the twin ends where the load ended: what the program wrote later is the stream's to draw
  const cut = twinOf(recs.slice(0, w.end), placesOf(recs.slice(0, w.end), w.begin, w.end)), mine = [differs(w, await upward(w, 2000), cut), differs(w, await upward(w, 7, { on: true }), cut)];
  ok(due === w.end && mine.every((x) => x === null) && got.every((x) => x !== null && x.twiceN === 0), 'a stretch written again after the list was loaded: the pages above show each of its records, for the list does not', mine);
  // BEFORE THE FACT IS KNOWN nobody waits: the page shows what stands on its lines, both places of it; the next one, asked when it is known, each once
  const x = await windowNear(PLAIN('early').recs, { from: 14 }), row = () => DOOR.kept.get(x.fp), real = CX.transcriptFoldsAsync; let go = null, looks = 0;
  CX.transcriptFoldsAsync = (fp, b, q, ...a) => (q.kind === 'repeats' ? (looks++, new Promise((r) => { go = r; }).then(() => real(fp, b, q, ...a))) : real(fp, b, q, ...a));
  let early, twice; try { early = differs(x, await upward(x, 2000)); row().at = -Infinity; twice = differs(x, await upward(x, 2000)); go(); await known(x); } finally { CX.transcriptFoldsAsync = real; }
  ok(!!early && early.lostN === 0 && early.twiceN > 0 && J(early) === J(twice) && looks === 1 && row().runs.length > 0 && differs(x, await upward(x, 2000)) === null, 'the look for them is still out: the page waits for nothing and shows both places, a word less nowhere; one look, however many pages ask; once it is home the page shows each record once', { early, looks });
  // ONE LOOK AT A TIME, however long it is out
  const z = await windowNear(PLAIN('two').recs, { from: 14 }), eager = doorWith('two-looks', { keep: [['if (!row.out && !(same', 'if (!(same']] }); let sentOut = 0;
  CX.transcriptFoldsAsync = (fp, b, q, ...a) => (q.kind === 'repeats' ? (sentOut++, Promise.resolve(null)) : real(fp, b, q, ...a));
  try { await upward(z, 2000, { door: eager }); sentOut = 0; const k = eager.kept.get(z.fp); Object.assign(k, { out: true, at: -Infinity }); await ask(z, { endLine: String(z.begin), count: '5' }, { door: eager }); } finally { CX.transcriptFoldsAsync = real; }
  ok(sentOut === 1, 'RED (asked by the minute alone): a second look while the first is out', sentOut);
  // A VIEW'S OWN LIST GOES ON as its file grows (unit 11): it says itself how far, and what was written again behind its load is its too
  const V = PLAIN('goes').recs, v = await windowNear(V, { from: 12, upTo: 14, view: true }), own = await TSV.ownListOf({ id: v.sid, conv: v.conv, cwd: CWD, stamp: v.stamp }); v.rs = SS.noteViewStamp(v.sid, v.conv, v.stamp, own); own.end = { at: fs.statSync(v.fp).size };
  const unsaid = doorWith('view-end', { route: [['(viewOf() || {}).list', 'null']] }); await known(v); await known(v, unsaid);
  const part = twinOf(V, placesOf(V, v.begin, V.length), v.begin), went = differs(v, await upward(v, 2000), part, []), stood = differs(v, await upward(v, 2000, { door: unsaid }), part, []);
  ok(typeof v.rs === 'string' && went === null && placesOf(V, v.begin, V.length)(3) !== 3, 'a View whose list went on behind its load: the pages above leave out what that list holds by now', went);
  ok(!!stood && stood.twiceN > 0 && stood.lostN === 0, 'RED (its load\'s end alone asked): they stand on the page and in the list', stood);
  // NOTHING BUT WHAT THE LIST HOLDS above: three hundred lines, of which the sixty-four nearest are read; then the page says that it is the last one
  const L = LONG(), y = await windowNear(L, { from: 301 }); await known(y); const p = await upward(y, 8);
  ok(y.begin === 302 && p.length > 2 && p.length < 8 && p[0].fromLine === 0 && p[0].toLine > 200 && p.flatMap((r) => r.messages).length === 2 && differs(y, p) === null, 'three hundred lines above a page, each with its place in the list: pages of eight lines read the nearest of them, then one says that nothing is left', p.map((r) => [r.fromLine, r.toLine, r.messages.length]));
});

/** two cards of several records, one of them written again without what goes on with it: S up to its last call, and words up to those that were written over them */
const PARTED = () => {
  const S = stretch('part'), T = [typed('part: say it'), said('msg_pp', 'part: ra'), said('msg_pp', 'part: raising it')], recs = file(near('p1'), S, T, near('p2'), () => again(S.slice(0, 8)), near('p3'), () => again(T.slice(0, 2)), near('p4'));
  return { recs, from: 16, call: S[7].message.content[0].id };
};
/** a call written again before anything answered it, then answered */
const OPEN = () => { const Q = [typed('open: fetch the rope'), said('msg_oo', 'open: fetching.'), call('msg_oo', 'toolu_oo')]; return file(near('o1'), Q, near('o2'), () => again(Q), [result('toolu_oo'), said('msg_op', 'open: fetched.')], near('o3')); };
/** words written again, and right behind them words that were not: the converter writes the second into the card of the first */
const GOES_ON = () => { const T = [typed('on: say it'), said('msg_gg', 'on: ra')], recs = file(near('g1'), T, near('g2'), () => again(T), [said('msg_gh', 'on: and more')], near('g3'), near('g4')); GOES_ON.end = recs.length - 2; return recs; };
/** A RECORD THAT GOES INTO A CARD ANOTHER ONE BEGAN, the one of them written again. Words right behind a copy's, and a copy's right behind words: each writes over the other. A message sent in the middle
 *  of a turn, the same words as the copy of an older one a few cards above, or as few cards but ninety lines. Pictures of a call right behind copied ones, copied ones behind pictures, and a
 *  copied stretch between two of them */
const seen = (data) => mint({ type: 'user', uuid: uid(), isMeta: true, message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data } }] } });
const sent = (text) => mint({ type: 'attachment', uuid: uid(), attachment: { type: 'queued_command', prompt: [{ type: 'text', text }] } }), quiet = (n) => Array.from({ length: n }, () => mint({ type: 'attachment', uuid: uid(), attachment: { type: 'hook_success', hookName: 'quiet', content: '' } }));   // a hook that said nothing draws no card
const FAR_OFF = () => { const S = [sent('far: go on'), said('msg_f1', 'far: going.')]; return file(near('f1'), S, stretch('far1'), stretch('far2'), () => again(S), near('f2'), quiet(90), [sent('far: go on'), said('msg_f2', 'far: farther.')], near('f3'), near('f4')); };
/** words, ninety lines that draw nothing, then a copy that begins with words: they are written into the card far above */
const FAR_OVER = () => { const S = [said('msg_q1', 'quiet: one'), typed('quiet: the second'), said('msg_q2', 'quiet: two')]; return file(near('q1'), [typed('quiet: the first')], S, near('q2'), quiet(90), () => again(S), near('q3'), near('q4')); };
const AROUND = () => { const S = stretch('round'), reads = [call('msg_r1', 'toolu_r1', 'Read', { file_path: '/tmp/r1.pdf' }), result('toolu_r1')]; return file(near('r1'), S, near('r2'), reads, [seen('DDDD')], () => again(S), [seen('EEEE'), said('msg_r2', 'round: both seen.')], near('r3'), near('r4')); };
const JOINED = {
  'words behind words': () => { const S = [said('msg_j1', 'joined: one'), typed('joined: the second'), said('msg_j2', 'joined: two')]; return file([typed('joined: the first')], S, () => again(S), near('j1'), [typed('joined: the third'), said('msg_j3', 'joined: three')], () => again(S.slice(2)), near('j2'), near('j3')); },
  'the same words sent again': () => { const S = [sent('joined: go on'), said('msg_j4', 'joined: going.')]; return file(near('j4'), S, stretch('joined1'), stretch('joined2'), () => again(S), [sent('joined: go on'), said('msg_j5', 'joined: farther.')], near('j5'), near('j6')); },
  'the same words sent again, far above': FAR_OFF,
  'words far above a copy that begins with words': FAR_OVER,
  'pictures around a stretch': AROUND,
  'pictures behind pictures': () => { const S = [seen('AAAA'), said('msg_j6', 'joined: seen.')], reads = (id) => [call(`msg_${id}`, `toolu_${id}`, 'Read', { file_path: `/tmp/${id}.pdf` }), result(`toolu_${id}`)]; return file(near('j7'), reads('j7'), S, near('j8'), () => again(S.slice(0, 1)), [seen('BBBB')], near('j9'), reads('j9'), [seen('CCCC')], () => again(S), near('k1'), near('k2')); },
};
/** a jump's pages, read downward from the file's first line */
const downward = async (w, count, { on = false, end = w.recs.length, door = DOOR } = {}) => { const cards = []; let from = 0; for (let i = 0; from < end && i < 400; i++) { const r = await ask(w, { ...(on ? { at: '1' } : {}), startLine: String(from), count: String(count), whole: '1', ...(i ? { follows: '1' } : {}) }, { on, door }); cards.push(...r.messages); if (!(r.toLine > from)) break; from = r.toLine; } return cards.filter((m) => m.srcLine < end); };
await section('§3 never a word less', async () => {
  const { recs, from, call } = PARTED(), w = await windowNear(recs, { from }); await known(w);
  const see = async (count, on) => { const pages = await upward(w, count, { on }), cards = pages.flatMap((p) => p.messages); return [cards.filter((m) => partOf(m) === `t:${call}`).map((m) => m.status), cards.filter((m) => partOf(m) === 'm:msg_pp').map(wordsOf), on ? differs(w, pages, firstsAbove(recs, w.begin), []) : cards.filter((m) => /part: (raise|raising\.|and)/.test(wordsOf(m))).length]; };
  const got = {}; for (const n of [2000, 7, 3, 1]) for (const on of [false, true]) got[`${n}${on ? ' range' : ''}`] = await see(n, on);
  ok(w.begin === 17 && Object.entries(got).every(([k, x]) => J(x) === J([['complete'], ['part: raising it'], k.endsWith('range') ? null : 0])), 'pages of any length: a call that was written again without its answer stands on the page with it, and words with those written over them; what was written again whole is the list\'s alone', got);
  // A CALL ANSWERED BEHIND ITS SECOND PLACE ALONE: the list has both, so the page above has neither, though it finds the answer to draw the call with
  const o = await windowNear(OPEN(), { from: 6 }); await known(o); const up = [await upward(o, 2000), await upward(o, 1)];
  ok(o.list().some((m) => m.role === 'tool' && m.status === 'complete') && up.every((p) => differs(o, p) === null), 'a call answered behind its second place alone: it stands in the list with its answer, and on no page', up.map((p) => differs(o, p)));
  // AN ANSWER RIGHT BEHIND A SECOND PLACE writes its words into that one's card, on whatever page that is: they are shown, each once
  const g = await windowNear(GOES_ON(), { from: GOES_ON.end }), first = firstsAbove(g.recs, g.begin), bad = []; await known(g);
  for (const on of [false, true]) for (const n of [2000, 7, 2, 1]) { const d = differs(g, await upward(g, n, { on }), first, []); if (d) bad.push([on, n, d]); const j = await downward(g, n, { on, end: g.begin }); if (J(sigs(j)) !== J(first)) bad.push([on, n, 'down', sigs(j)]); }
  ok(first.filter((s) => /and more|ra$/.test(s)).length === 2 && bad.length === 0, 'an answer right behind a second place: its words stand once, on pages of any length, up and down', bad.slice(0, 3));
  // EACH RECORD'S OWN PART OF A CARD OF TWO, one of them shown elsewhere. The premise of the far one: the whole file's conversion draws the message sent last into the copy of the first
  const lost = [], far = FAR_OFF(), drawn = (() => { const mm = N.createMessageManager('claude', 'far'); mm.convertHistory(far.map((x) => JSON.parse(J(x)))); return mm.messages.filter((m) => wordsOf(m) === 'far: go on').length; })(); let walks = 0;
  for (const [name, make] of Object.entries(JOINED)) { const recs1 = make(), x = await windowNear(recs1, { from: recs1.length - 2 }), due = firstsAbove(recs1, x.begin); await known(x);
    for (const on of [false, true]) for (const n of make === FAR_OFF || make === FAR_OVER ? [2000, 7] : [2000, 7, 3, 1]) { walks++; const d = differs(x, await upward(x, n, { on }), due, []), j = await downward(x, n, { on, end: x.begin }); if (d || J(sigs(j)) !== J(due)) lost.push([name, on ? 'range' : 'slab', n, d, sigs(j).filter((s) => !due.includes(s)), due.filter((s) => !sigs(j).includes(s))]); } }
  ok(lost.length === 0 && walks === 40 && drawn === 2, `a card that two records make, one of them written again: words over words, close by and far above, a message sent again in the same words, pictures behind pictures, and with a stretch between them; each stands at its record's place with what is its own, ${walks} walks up and as many down`, lost.slice(0, 3));
});

await section('§3 what the list has from the output ring alone', async () => {
  // THE RING WAS KEPT FROM BEFORE, the conversation went on elsewhere since: all it holds lies above the file's tail (主开发 r16674). The list has it, at its end, so no page beside that list draws
  // it once more. Where the ring begins inside a message, the words it has not are drawn. A jump's pages, with no list beside them, hold it at its place
  const Q = stretch('kept'), H = stretch('held'), one = file(near('v1'), Q, near('v2'), near('v3')), two = file(near('v4'), H, near('v5'), () => again(H), near('v6')), asSaid = (recs) => recs.map(({ timestamp, ...r }) => r);   // (the program's output says no time)
  const RINGS = { 'a stretch': [one, Q], 'one the file holds twice': [two, H], 'a ring that begins inside a message': [one, Q.slice(4)] }, openAt = async ([recs, ring]) => windowNear(recs, { from: recs.length - 2, ring: asSaid(ring) });
  const walk = async (door) => {
    const bad = [];
    for (const [name, x] of Object.entries(RINGS)) {
      const w = await openAt(x), had = new Set(w.list().map((m) => m.id)); await known(w, door);
      for (const on of [false, true]) for (const n of [2000, 3]) {
        const left = twinOf(w.recs, placesOf(w.recs)), shown = sigs([...(await upward(w, n, { on, door })).flatMap((p) => p.messages).filter((m) => !had.has(m.id)), ...w.list()]), more = shown.filter((s) => { const i = left.indexOf(s); if (i < 0) return true; left.splice(i, 1); return false; });
        if (more.length || left.length) bad.push({ name, by: `${on ? 'range' : 'slab'} ${n}`, more: more.length, left });
      }
    }
    return bad;
  };
  const w = await openAt(RINGS['a stretch']), level = await openAt([one, one.slice(-2)]), good = await walk(DOOR), jump = sigs(await downward(w, 7, { end: w.begin }));
  ok(w.stamp.ring && w.stamp.ring.size > 6 && w.list().filter((m) => /^kept: /.test(wordsOf(m))).length === 6 && level.stamp.ring === undefined, 'the premise: the list has the stretch from the ring, and its stamp says those names; a ring that holds the tail\'s own messages says none', [w.stamp, level.stamp]);
  ok(good.length === 0 && J(jump) === J(firstsAbove(one, w.begin)), 'what the list has from the ring alone stands once beside the pages, of either kind and any length, no word of it missing; a jump\'s pages have it at its place', [good.slice(0, 3), jump]);
  // THE RING'S FIRST ANSWER IS NO PART OF THE TAIL'S LAST ONE, which nothing closed yet: laid right behind it, it would be written into that card, and the file's newest words be nowhere
  const cut = await openAt(RINGS['a ring that begins inside a message']), ends = (MM) => { const mm = new MM('ends'); mm.convertHistory(cut.raw); return mm.messages.map(wordsOf).filter((x) => /v3: this|it hangs/.test(x)); };
  const over = MUT.load('src/message-manager.js', changed('src/message-manager.js', [['if (this._listFacts && this._listFacts.apart && this._listFacts.apart.has(raw)) this._finalizeStreaming(emit);', '']], 'ring-writes-over'), 'ring-writes-over').MessageManager, last = [ends(mod('src/message-manager.js').MessageManager), ends(over)];
  ok(J(last) === J([['v3: this next.', 'kept: it hangs.'], ['kept: it hangs.']]), 'the file\'s newest answer stands before the ring\'s first; RED (its card left open): the ring\'s words are written over it', last);
  // WHICH CARD OF THE LIST A PAGE'S IS: one that says the same. One taken back up there, a call the ring left further behind, a block the ring began behind: the page's own stays
  const text = (id, words, x = {}) => ({ id, role: 'assistant', status: 'complete', content: [{ type: 'text', text: words }], ...x }), tool = (status, type) => ({ id: 's:t:c', role: 'tool', status, content: [{ type }] }), handed = (L, held, page) => L.asHeld({ sessionId: 's', messages: held, messageIndex: new Map(held.map((m) => [m.id, m])) }, page.map((m, i) => ({ ...m, srcLine: 3 + i })), { from: 90, ring: new Set(['m:a', 't:c']) }).map((m) => m.id).join(' ');
  const table = (L) => [[[text('s:m:a', 'x')], [text('s:m:a', 'x')]], [[text('s:m:a', 'x')], [text('s:m:a', 'x', { rewound: 'rollback' })]], [[tool('pending', 'tool_call')], [tool('complete', 'tool_result')]], [[tool('error', 'tool_call')], [tool('error', 'tool_result')]], [[tool('error', 'tool_result')], [tool('error', 'tool_result')]],
    [[text('s:m:a', 'x')], [text('s:m:a', 'x'), text('s:m:a.1', 'x')]], [[text('s:m:a', 'x'), text('s:m:a.1', 'x')], [text('s:m:a', 'x'), text('s:m:a.1', 'x')]], [[text('s:m:a', 'y')], [text('s:m:a@L3', 'x'), text('s:m:a@L3.1', 'y')]], [[text('s:m:a', 'x', { rewound: 'rollback' })], [text('s:m:a', 'x')]]].map(([held, page]) => handed(L, held, page));
  const loose = table(MUT.load('src/server/card-lines.js', changed('src/server/card-lines.js', [["!sent.has(h.id) && h.role === c.role && !c.rewound === !h.rewound && (c.role === 'tool' ? h.status === c.status && as(h) === as(c)", "h.role === c.role && (c.role === 'tool' ? h.status === c.status"]], 'ring-loose'), 'ring-loose')), strict = table(LINES);
  ok(J(strict) === J(['s:m:a', 's:m:a@L3', 's:t:c@L3', 's:t:c@L3', 's:t:c', 's:m:a s:m:a.1', 's:m:a s:m:a.1', 's:m:a@L3 s:m:a', 's:m:a@L3']) && loose[1] === 's:m:a' && loose[3] === 's:t:c' && loose[5] === 's:m:a' && loose[8] === 's:m:a', 'a page hands out the list\'s card only where the two say the same, each once; RED (by its words and its state alone): a mark, an answer and a block are nowhere, and what stands is shown as taken back', { strict, loose });
  const twice = await walk(doorWith('ring-unsaid', { route: [['{ from: listFrom(), ring: ringOf() }', '{ from: listFrom() }']] })), short = await walk(doorWith('ring-by-name', { lines: [['isDeepStrictEqual(h.content, c.content)', 'true']] }));
  ok(twice.length === 12 && twice.every((b) => b.more > 0 && b.left.length === 0) && short.length === 4 && short.every((b) => b.name === 'a ring that begins inside a message' && b.left.join() === 'assistant kept: raising.'), 'RED (the stamp\'s word not asked): it stands in the list and on a page; RED (by the name alone): the words before the ring\'s first are nowhere', [twice.length, twice[0], short]);
});

const rewindRow = (o) => ({ type: 'last-prompt', lastPrompt: 'and the bell', explicit: true, sessionId: 'x', rewound: true, ...o });
/** the program took back all from a message on that was written again: the list has it, and what was said behind it stands on the page above */
const TAKEN = () => { const S = stretch('back'), recs = file(near('r1'), S, near('r2'), () => again(S), near('r3')); recs.push(rewindRow({ leafUuid: S[4].uuid, cutUuid: S[5].uuid }), ...file(near('r4')).map((r, i) => ({ ...r, timestamp: when(60 + i) }))); return recs; };
await section('§4 a rewind', async () => {
  const recs = TAKEN(), W = await windowOn(recs, { from: 0 }), w = await windowNear(recs, { from: 13 }); await known(w);
  const marks = (cards) => cards.filter((m) => m.noticeKind !== 'rewound').map((m) => `${partOf(m)}${m.rewound ? ' gone' : ''}`), whole = new Set(marks(W.list())), got = [];
  for (const on of [false, true]) { const p = await upward(w, 2000, { on }); got.push({ marks: marks(p.flatMap((x) => x.messages)), said: p.map((x) => x.takenBack || null).filter(Boolean) }); }
  ok(w.begin === 14 && got.every((g, i) => g.said.length === 0 && g.marks.length === [4, 12][i] && g.marks.every((m) => whole.has(m)) && g.marks.filter((m) => m.endsWith(' gone')).length === [2, 6][i]), 'the message it names is the list\'s, its first line above it left out: what was said behind that line is struck on the page, as it is in the list of the whole file; and with the range\'s cards, where the page has the stretch too', { got, whole: [...whole] });
});

await section('§5 the anchor that stands on two lines', async () => {
  const { recs } = PLAIN('anchor'), w = await windowNear(recs, { from: 14 }); await known(w);
  const uuid = recs[w.begin].uuid, first = await ask(w, { at: '1', before: uuid, count: '6' }, { on: true }), next = { ...w, begin: first.fromLine };
  const pages = [...(first.fromLine > 0 ? await upward(next, 6, { on: true }) : []), first], d = first.messages ? differs(w, pages, firstsAbove(recs, w.begin + 1), []) : 'no page';
  ok(recs.filter((r) => r.uuid === uuid).length === 2 && first.anchorLine === w.begin && first.toLine === w.begin + 1 && d === null, 'the page above the list\'s first card, asked by that card\'s id, which the file holds twice: it is read from the line the list has, and what stands above it is shown whole', { a: first.anchor, cause: first.cause, line: first.anchorLine, d });
  // A LIST THAT DOES NOT SAY WHICH BYTES IT WAS READ FROM: its card's id stands on two lines, and which of them the list has nobody knows. It is refused by its name, and the window asks by the line
  const mute = await windowNear(PLAIN('mute').recs, { from: 14 }); delete mute.stamp.load; const guess = doorWith('guessed', { route: [['places.known ? places.list : null', 'places.list']] }); await known(mute); await known(mute, guess);
  const both = []; for (const door of [DOOR, guess]) { const r = await ask(mute, { at: '1', before: mute.recs[mute.begin].uuid, count: '6' }, { on: true, door }); both.push([r.anchor || null, r.cause || null, r.anchorLine ?? null]); }
  ok(J(both[0]) === J(['unplaced', 'twice', null]), 'the same card of a list that does not say which bytes it was read from: refused by its name, so the window goes by the line it holds', both);
  ok(both[1][0] === null && both[1][2] === placesOf(mute.recs)(mute.begin) && both[1][2] < mute.begin - 5, 'RED (its first line taken for the list\'s): the page ends there, and what lies between is asked by nobody', both);
  // A CARD THE LIST HOLDS, jumped to with the range's cards on: the page that ends past its line has it at its first one, and says so
  const held = await ask(w, { at: '1', endLine: String(w.begin + 1), count: '6', want: String(w.begin) }, { on: true }), one = placesOf(recs)(w.begin);
  ok(held.landed === one && held.toLine === one + 1 && held.messages.some((m) => m.srcLine === one), 'the held card\'s own jump: its record\'s first line is answered, the page ending past it', { landed: held.landed, one, to: held.toLine });
});

await section('§6 a jump', async () => {
  const bad = [], landed = []; let asks = 0;
  for (const name of ['a stretch copied whole', 'three places', 'a copy that ends inside a message; compacted', 'rows with no id']) for (const on of [false, true]) {
    const recs = ALL[name], w = await windowNear(recs, { from: recs.length - 6 }), place = placesOf(recs), due = twinOf(recs, place), at = on ? { at: '1' } : {}; await known(w);
    // the pages of a jump, read downward from the file's first line to its end
    const cards = await downward(w, 7, { on });
    if (J(sigs(cards)) !== J(due)) bad.push([name, on, sigs(cards).filter((s) => !due.includes(s)).slice(0, 2), due.filter((s) => !sigs(cards).includes(s)).slice(0, 2), [cards.length, due.length]]);
    // …and upward again, as the page above a jump's page is asked
    const up = []; for (let end = recs.length, i = 0; end > 0 && i < 60; i++) { const r = await ask(w, { ...at, endLine: String(end), count: '9', whole: '1' }, { on }); up.unshift(...r.messages); if (!(r.fromLine < end)) break; end = r.fromLine; }
    if (J(sigs(up)) !== J(due)) bad.push([name, on, 'up', [up.length, due.length]]);
    // EACH LINE JUMPED TO, as the map or a hit names it: the page is that of its record's first line, and says so
    for (let l = 0; l < recs.length; l++) {
      if (!(recs[l].type === 'user' || recs[l].type === 'assistant') || answers(recs[l])) continue; asks++;
      const start = Math.max(0, l - 3), one = place(l), go = (x) => ask(w, { ...at, startLine: String(start), count: '7', whole: '1', want: String(l), ...x }, { on }); let r = await go({});
      if (r.fromLine > one) r = await go({ follows: '1' });   // as the page asks again for a message begun above its first line
      if ((one === l ? r.landed !== undefined : r.landed !== one) || !(r.fromLine <= one && one < r.toLine)) landed.push([name, on, l, one, r.landed, r.fromLine, r.toLine]);
    }
  }
  ok(bad.length === 0, 'the pages of a jump, down the whole file and up again: each record once, at its first line', bad.slice(0, 3));
  ok(landed.length === 0 && asks > 100, `${asks} jumps, one to each message of a person's or the agent's: the page holds its record's first line, and names it where another was asked for`, landed.slice(0, 4));
});

const BARE = { route: [["places = FILE.placesOf({ fp, gap, backend: ref.backend, host: ref.host || null }),", 'places = null,']] };
await section('§7 the map and the search', async () => {
  const none = doorWith('as-released', BARE), bad = []; let passed = 0;
  for (const name of ['a stretch copied whole', 'three places', 'a compaction that keeps its last turns']) for (const from of beginsOf(ALL[name])) {
    const recs = ALL[name], w = await windowNear(recs, { from }), place = placesOf(recs, w.begin, w.end); await known(w);
    const rows = async (door) => ({ map: (await ask(w, { fullturnmap: '1' }, { door })).fullTurns.map((x) => x.line), four: (await ask(w, { search: 'four', page: '1' }, { door })).hits.map((h) => h.line).sort((a, b) => a - b), hits: (await ask(w, { search: 'lamp', page: '1' }, { door })).hits.map((h) => h.line).sort((a, b) => a - b), more: (await ask(w, { search: 'rang', page: '1' }, { door })).hits.map((h) => h.line).sort((a, b) => a - b) });
    const all = await rows(none), got = await rows(DOOR), due = Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v.filter((l) => place(l) === l)]));
    passed += Object.keys(all).reduce((n, k) => n + all[k].length - due[k].length, 0);
    if (J(got) !== J(due) || !got.map.length || !got.hits.length) bad.push([name, w.begin, got, due]);
    const m = await ask(w, { fullturnmap: '1' }), at = m.fullTurns.map((x) => x.ts); if (m.firstTs !== Math.min(...at) || m.lastTs !== Math.max(...at) || !(m.lastTs > 0)) bad.push([name, 'the times', m.firstTs, m.lastTs, at]);
  }
  ok(bad.length === 0 && passed > 15, `the map's rows and a search's hits: each record at its one place for the window (${passed} rows and hits of a second place are not told); the map begins and ends with the oldest and the newest of its rows`, bad.slice(0, 2));
  // …BUT WHAT THE LIST's CARD LACKS: an answer that was not written again is found on the page above, whose card has it
  const P = PARTED(), p = await windowNear(P.recs, { from: P.from }), lines = async (q) => (await ask(p, { search: q, page: '1' })).hits.map((h) => h.line).sort((a, b) => a - b); await known(p);
  const four = await lines('four'), it = await lines('raising it');
  ok(J(four) === J([9, 19]) && it.length === 1, 'the answer of a call that the list holds with none: found, at the call above the list; the one the list has: once, there', { four, it });
  // A COPY THAT BEGINS INSIDE A MESSAGE numbers that one's cards from there: the hit of each place is of one message all the same
  const I = (() => { const S = stretch('inside'); return file(near('i1'), S, near('i2'), () => again(S.slice(4)), near('i3'), near('i4')); })(), inn = await windowNear(I, { from: I.length - 2 }), whole2 = doorWith('whole-name', { service: [["partOf = (id) => cardKeyOf(id).replace(/@L\\d+/, '').replace(/\\.\\d+$/, '')", "partOf = (id) => cardKeyOf(id).replace(/@L\\d+/, '')"]] }); await known(inn); await known(inn, whole2);
  const hangs = async (door) => (await ask(inn, { search: 'hangs', page: '1' }, { door })).hits.map((h) => h.line), hung = [await hangs(DOOR), await hangs(whole2)];
  ok(J(hung[0]) === J([6]) && hung[1].length === 2, 'a copy that begins inside a message: one hit, at the first line; RED (the whole name compared): two', hung);
  // THE NEWEST HITS FIRST, fifty a page: a second place whose first one a later page will find is told at that one already, and the bar keeps the two as one by their name
  const L = LONG(), q = await windowNear(L, { from: L.length - 2 }), sets = []; await known(q); let before = null;
  for (let i = 0; i < 9; i++) { const r = await ask(q, { search: 'raise the lamp', page: '1', ...(before === null ? {} : { before: String(before) }) }); sets.push(r); if (!r.more) break; before = r.before; }
  const found = new Map(sets.flatMap((r) => r.hits).map((h) => [partOf(h), h.line])), due1 = L.map((_, l) => l).filter((l) => l < 300 && l % 10 === 0), early = sets[0].hits.filter((h) => h.line < sets[0].covered[0]).length;
  ok(sets.length > 1 && !sets[sets.length - 1].more && early > 5 && sets.flatMap((r) => r.hits).every((h) => h.line < 300) && J([...found.values()].sort((a, b) => a - b)) === J(due1), 'thirty messages, each written twice, found by pages: a hit is told at its record\'s first line on the first page too, thirty in all', { pages: sets.map((r) => [r.hits.length, r.covered, r.more]), early });
});

await section('§8 the fact\'s life on the hub', async () => {
  const { S, recs } = PLAIN('life'), w = await windowNear(recs, { from: recs.length - 2 }), row = await known(w), more = file(near('l4')).concat(again(S)), was = row.mark.line;
  // THE FILE GREW: asked again behind the next answer once a minute has passed, and what was told stays told meanwhile
  fs.appendFileSync(w.fp, more.map(line).join('')); let looks = 0; const real = CX.transcriptFoldsAsync; CX.transcriptFoldsAsync = (fp, b, q, ...a) => { if (q.kind === 'repeats') looks++; return real(fp, b, q, ...a); };
  let soon, then; try { soon = await known(w); const n = looks; soon = [n, soon.mark.line]; row.at = -Infinity; then = await known(w); then = [looks, then.mark.line]; await known(w); then.push(looks); } finally { CX.transcriptFoldsAsync = real; }
  ok(J(soon) === J([0, was]) && J(then) === J([1, recs.length + more.length, 1]), 'a file that grew is looked at again, at most once a minute; one that did not is never', { soon, then });
  // ANOTHER FILE under its name, as long, each line begun where the old one's was, and nothing in it written again: nothing the old one told is said of it, for its number is another
  const all = recs.concat(more), copied = laterOf(all), other = all.map((r, l) => (copied.has(l) ? mint({ ...JSON.parse(J(r)), uuid: uid() }) : r)), named = doorWith('any-number', { keep: [[' && String(m.dev) === String(at.fid.dev) && String(m.ino) === String(at.fid.ino)', '']] }); await known(w, named);
  fs.writeFileSync(`${w.fp}.new`, other.map(line).join('')); fs.renameSync(`${w.fp}.new`, w.fp);
  const jump = await ask(w, { at: '1', startLine: '0', count: '100', whole: '1' }, { on: true }), place = placesOf(other), guess = await ask(w, { at: '1', startLine: '0', count: '100', whole: '1' }, { on: true, door: named });   // asked by the road of ids: a file held whole that is not the stamp's has no gap otherwise
  ok(copied.size > 15 && jump.toLine === other.length && J(sigs(jump.messages)) === J(twinOf(other, place)) && place(all.length - 1) === all.length - 1, 'another file under the same name, its lines begun at the same bytes: each of them is shown, whatever the old one\'s were', [jump.messages && jump.messages.length, jump.toLine]);
  ok(guess.toLine === other.length && guess.messages.length > 5 && guess.messages.length < jump.messages.length, 'RED (its number not asked): what the old file told is said of the new one, and messages are missing', [guess.messages && guess.messages.length, jump.messages && jump.messages.length]);
  // THE SAME FILE WRITTEN ANEW under its own number, one line less at its head: every line that was told is another's now
  const n = await windowNear(PLAIN('anew').recs, { from: 14 }), less = n.recs.slice(1), whole = async (door = DOOR) => { const r = await ask(n, { startLine: '0', count: '100', whole: '1' }, { door }); return [r.toLine, J(sigs(r.messages))]; }, blind = doorWith('blind', { keep: [['same = !!m && at.told === m &&', 'same = !!m &&']] });
  const old = await known(n), was1 = [old.mark.line, old.mark.byte]; await known(n, blind); fs.writeFileSync(n.fp, less.map(line).join(''));
  const wrong = await whole(blind), now = await whole(), every = J(twinOf(less, (l) => l)); old.at = -Infinity; const told1 = await known(n), then1 = await whole();
  ok(now[0] === less.length && now[1] === every && told1.mark.line === less.length && told1.mark.byte !== was1[1] && then1[1] === J(twinOf(less, placesOf(less))), 'a file written anew under its own number: each of its lines is shown until it is looked at again, then each record once', { was1, mark: told1.mark, now: now[1] === every });
  ok(wrong[1] !== every && wrong[1] !== then1[1] && JSON.parse(wrong[1]).length > 3, 'RED (the number alone asked): the old lines are said of the new ones, and messages are missing', wrong[0]);
  // A LOOK THAT FAILS: both places are shown, and the journal says it once a file
  const f = await windowNear(PLAIN('fails').recs, { from: 14 }), warn = console.warn, told = []; console.warn = (...x) => { told.push(String(x[0])); };
  CX.transcriptFoldsAsync = (fp, b, q, ...a) => (q.kind === 'repeats' ? Promise.reject(Object.assign(new Error(`cannot read ${fp}`), { code: 'EIO' })) : real(fp, b, q, ...a)); let shown;
  try { const r = await known(f); r.at = -Infinity; await known(f); shown = differs(f, await upward(f, 2000)); } finally { CX.transcriptFoldsAsync = real; console.warn = warn; }
  const lines = told.filter((x) => /written twice/.test(x));
  ok(!!shown && shown.lostN === 0 && shown.twiceN > 0 && lines.length === 1 && lines[0].includes('EIO') && !lines[0].includes(f.conv) && !lines[0].includes(CWD), 'a look that fails twice: the page shows both places, one line in the journal with the cause and no name of the file', { shown, lines });
  // WHO HAS NONE, and no more files than the bound are kept
  const gap = { read: { fid: { dev: 1, ino: 2 }, held: null }, totalLines: 9 }, ask1 = (x) => { let n = 0; CX.transcriptFoldsAsync = () => { n++; return Promise.resolve(null); }; try { return [FILE.placesOf({ fp: '/nowhere/one', gap, backend: 'claude', ...x }), n]; } finally { CX.transcriptFoldsAsync = real; } };
  const noOne = [ask1({ host: 'a-machine' }), ask1({ backend: 'codex' }), ask1({ gap: { ...gap, parts: [] } }), ask1({ gap: { totalLines: 9 } }), ask1({ gap: null }), ask1({ fp: null })];
  CX.transcriptFoldsAsync = () => Promise.resolve(null); try { for (let i = 0; i < 300; i++) FILE.placesOf({ fp: `/nowhere/${i}`, gap, backend: 'claude' }); await pause(1); } finally { CX.transcriptFoldsAsync = real; }
  ok(noOne.every(([x]) => x === null) && !FILE._keptForTest.has('/nowhere/one') && FILE._keptForTest.size === 256, 'a paired machine\'s file, an agent whose cards name no record, a conversation in several files, a gap that says no file: nothing is looked for; of three hundred files two hundred and fifty-six are kept', [noOne.length, FILE._keptForTest.size]);
  const inner = ['read', 'held', 'still', 'apart', 'load', 'runs', 'fid'].filter((k) => TOLD.has(k));
  ok(inner.length === 0 && ['messages', 'fromLine', 'landed', 'gap', 'tailStartLine', 'hits'].every((k) => TOLD.has(k)), 'what the hub knows of the file\'s lines stays on it: no answer names it', [inner, [...TOLD]]);
  // WHICH BYTES A LIST WAS READ FROM: its load's word; a View's list goes on, and says itself how far; none said, none taken
  ok(J([SEAM.loadOf({ byte: 9, load: { from: 5, to: 7 } }), SEAM.loadOf({ byte: 9, load: { from: 5, to: 7 } }, { end: { at: 12 } }), SEAM.loadOf({ byte: 9 }, { end: { at: 12 } }), SEAM.loadOf({ byte: 9 }), SEAM.loadOf(null, { end: { at: 3 } })]) === J([{ from: 5, to: 7 }, { from: 5, to: 12 }, { from: 9, to: 12 }, null, null]), 'the bytes a list was read from: its stamp\'s word, a View\'s own end, or none');
});

/** a reader of made-up pages of ten lines, a card a line; `once` as the rule says it */
const pageRead = async (P, once, { from = 100, down = false, end = 100, refuse = 0, said = {} } = {}) => {
  let asks = 0; const read1 = async (at) => {
    if (++asks === refuse) return { refused: 'range-not-ready' };
    const a = at === null ? from : at, lo = down ? a : Math.max(0, a - 10), hi = down ? Math.min(end, a + 10) : a, page = { messages: Array.from({ length: hi - lo }, (_, i) => ({ id: `x:${lo + i}`, srcLine: lo + i })), fromLine: lo, toLine: hi, n: asks };
    return Object.defineProperty(page, 'apart', { value: { calls: new Set() } });
  };
  const r = await P.pageOf(once, read1, async (p) => ({ cards: p.messages, said: said[p.n] || null }), down ? { down, end } : {});
  return [asks, r.page && r.page.fromLine, r.page && r.page.toLine, r.cards && r.cards.length, r.said];
};
await section('§9 a page read on', async () => {
  const some = (...l) => ({ own: (x) => l.includes(x) }), got = { plain: await pageRead(FILE, null), once: await pageRead(FILE, some(95, 3)), on: await pageRead(FILE, some(75, 3), { said: { 1: 'unread' } }), four: await pageRead(FILE, some(3)), last: await pageRead(FILE, some()), down: await pageRead(FILE, some(35, 90), { down: true, from: 0 }), refused: await pageRead(FILE, some(3), { refuse: 1 }), later: await pageRead(FILE, some(3), { refuse: 2 }) };
  ok(J(got) === J({ plain: [1, 90, 100, 10, null], once: [1, 90, 100, 1, null], on: [3, 70, 100, 1, 'unread'], four: [4, 60, 100, 0, null], last: [1, 0, 100, 0, null], down: [4, 0, 40, 1, null], refused: [1, undefined, undefined, null, null], later: [2, 90, 100, 0, null] }), 'a page whose cards all went is read on, four pages at most, and says the lines covered in all; nothing left behind it: it says so; a refusal keeps its name, one that comes later ends the page where it was', got);
  const L = (once, at, n, o) => { const x = ONCE.pageLines(once, at, n, o); return [x.from, x.to]; }, few = some(3, 4, 9), far = some(10, 200), down = (end) => ({ down: true, end });
  const read1 = [L(few, 20, 5), L(few, 9, 2), L(few, 3, 2), L(few, 0, 2), L(few, 10, 3, down(20)), L(few, 5, 9, down(12)), L(far, 130, 5), L(far, 150, 5), L(far, 50, 5, down(300)), L(far, 150, 5, down(300)), L(some(), 90, 5), L(some(30000), 29000, 5), L(some(30000), 100, 5, down(40000))];
  ok(ONCE.EDGE === 64 && J(read1) === J([[5, 10], [7, 9], [1, 3], [0, 0], [20, 20], [5, 12], [6, 11], [145, 150], [136, 141], [150, 155], [0, 0], [8995, 9000], [20036, 20041]]), 'the lines a page reads: a stretch that has its place elsewhere is passed over, up and down, but for the sixty-four lines of it before one that has its own, and twenty thousand of them at most; nothing is read where nothing is left', read1);
});

await section('§10 red copies', async () => {
  const { recs } = PLAIN('reds'), w = await windowNear(recs, { from: 14 }), walk = async (door, x = w) => { await known(x, door); return differs(x, await upward(x, 2000, { door })); };
  const bare = differs(w, await upward(w, 2000, { door: doorWith('bare', BARE) }));
  ok(!!bare && bare.lostN === 0 && bare.twiceN === 7, 'RED (as released): the stretch stands on the page and in the list', bare);
  const late = await windowNear(PLAIN('reds2').recs, { from: 12, upTo: 14 }), cut = twinOf(late.recs.slice(0, 14), (l) => l), endless = doorWith('no-end', { keep: [['begin: at.held[0], end: at.held[1] }', 'begin: at.held[0], end: Infinity }']] }); await known(late, endless);
  const lost = differs(late, await upward(late, 2000, { door: endless }), cut);
  ok(!!lost && lost.lostN > 0, 'RED (a list\'s end not asked): what was written again after the load is on no page and in no list', lost);
  const P = PARTED(), p = await windowNear(P.recs, { from: P.from }), names = doorWith('no-calls', { rule: [["return c.role === 'tool' && calls.has(c.toolCallId) ? [c] : [];", 'return [];']] }), joined = doorWith('not-apart', { keep: [['ONCE.onePlace(back.cards, once, next.apart)', 'ONCE.onePlace(back.cards, once, { calls: next.apart.calls })']] }); await known(p, names); await known(p, joined);
  const [cards, whole1] = await Promise.all([names, joined].map(async (door) => (await upward(p, 2000, { door })).flatMap((x) => x.messages)));
  ok(cards.length > 4 && !cards.some((m) => partOf(m) === `t:${P.call}`) && cards.some((m) => wordsOf(m) === 'part: raising it'), 'RED (each card by its first record alone): the call\'s answer is nowhere', cards.map(sigOf).slice(-6));
  ok(whole1.length > 4 && whole1.some((m) => partOf(m) === `t:${P.call}`) && !whole1.some((m) => wordsOf(m) === 'part: raising it'), 'RED (its own records not read apart): the words written into a card that goes are nowhere', whole1.map(sigOf).slice(-6));
  const gone = {}; for (const [name, make] of Object.entries(JOINED)) for (const on of [false, true]) { const recs1 = make(), x = await windowNear(recs1, { from: recs1.length - 2 }); await known(x, joined); const d = differs(x, await upward(x, 2000, { on, door: joined }), firstsAbove(recs1, x.begin), []); gone[`${name}${on ? ' range' : ''}`] = d && d.lostN; }
  // (two pictures with a stretch between them stand on two cards of the page by themselves)
  const apart = Object.keys(gone).filter((k) => k.startsWith('pictures around')); ok(Object.values(gone).length === 12 && apart.every((k) => gone[k] === null) && Object.entries(gone).every(([k, n]) => apart.includes(k) || n > 0), 'RED (the same, on the other files, by both roads): a message, words or a picture stand nowhere', gone);
  // …THE MESSAGE WITH ITS WORDS NINETY LINES ABOVE, by the range's cards: looked for among the near lines alone, it is on no page
  const f = await windowNear(FAR_OFF(), { from: FAR_OFF().length - 2 }), short = doorWith('near-alone', { service: [['rc.fromLine - ONCE.FAR)', 'rc.fromLine - ONCE.EDGE)']] }); await known(f); await known(f, short);
  const miss = differs(f, await upward(f, 7, { on: true, door: short }), firstsAbove(f.recs, f.begin), []);
  ok(!!miss && miss.lostN === 2 && miss.twiceN === 0 && miss.missing.join() === 'user far: go on,assistant far: farther.', 'RED (looked for in the near lines alone): a message sent in the middle of a turn, and the answer behind it, are on no page', miss);
  // …THE ANSWER ALONE, where a page downward begins with it: its words went into the card of an answer ninety lines above
  const asks1 = doorWith('messages-alone', { service: [['ONCE.intoAbove(rc.messages, all, once, rc)', "ONCE.intoAbove(rc.messages, all.filter((c) => c.role === 'user'), once, rc)"]] }); await known(f, asks1);
  const down1 = sigs(await downward(f, 7, { on: true, end: f.begin, door: asks1 })), left1 = firstsAbove(f.recs, f.begin).filter((s) => !down1.includes(s));
  ok(left1.join() === 'assistant far: farther.', 'RED (a message alone asked after): the words of the answer behind it are on no page of a jump', left1);
  // …THE WORDS THAT STAND FAR BELOW, written into the page's last card: the lines close by do not tell it
  const flat = doorWith('near-below', { service: [['!ONCE.sameWords(rc.messages, all, once)', 'false']] }); await known(f, flat); const over = differs(f, await upward(f, 7, { on: true, door: flat }), firstsAbove(f.recs, f.begin), []);
  ok(!!over && over.lostN === 1 && over.twiceN === 1 && /f2: this next/.test(over.missing[0]) && /far: farther/.test(over.more[0]), 'RED (the page\'s last card not looked at farther down): it says the words of a message ninety lines below, and its own are nowhere', over);
  const c1 = (line, role = 'user') => ({ id: `s:u:${line}`, srcLine: line, role, content: [{ type: 'text', text: 'a' }] }), into = (page, near, own = () => true) => ONCE.intoAbove(page, near, { own }, { fromLine: 3, toLine: 6 });
  const asked = [into([], [c1(3)]), into([c1(3)], [c1(3)]), into([c1(3)], [c1(3), c1(3)]), into([c1(4)], [c1(4), c1(5, 'assistant')]), into([], [c1(2), c1(6)]), into([], [c1(3)], (l) => l !== 3), into([], [c1(3, 'system')]), into([], [c1(3, 'tool')])];
  ok(J(asked) === J([true, false, true, true, false, false, false, false]), 'whether the lines above are read on: where the lines read draw a message or words on a line of the page where the page has none; not for a line that is no place of its record, one beside the page, a notice or a call', asked);
  // …A CARD OF PICTURES IS CLOSED BY WHAT WAS PASSED OVER, as an answer is: by its own records alone too the second picture makes a card of its own
  const A = AROUND(), other = new Set([...laterOf(A).keys()].map((l) => A[l])), cardsOf = (MM) => { const mm = new MM('around'); mm.convertHistory(ONCE.listFacts(A, other, { whole: true })); return mm.messages.filter((m) => m.imageAttachment).map((m) => m.content.map((b) => b.data)); };
  const open = MUT.load('src/message-manager.js', changed('src/message-manager.js', [['    if (this._listFacts) this._listFacts.shut = this._lastPlaced() || null;\n', '']], 'open-pictures'), 'open-pictures').MessageManager, pics = [cardsOf(mod('src/message-manager.js').MessageManager), cardsOf(open)];
  ok(J(pics) === J([[['DDDD'], ['EEEE']], [['DDDD', 'EEEE']]]), 'RED (a card of pictures left open): both pictures on the first card, and the second once more on its own', pics);
  // …AND A TURN'S FIGURE, written on the last card there was: a copied answer's, which goes; the page's own answer has it by its own records
  const X = (id, srcLine, meta) => ({ id, srcLine, role: 'assistant', content: [{ type: 'text', text: id }], meta }), two = (M) => [...M.readApart([X('a', 1), X('b', 2, { turn: 7 })], [X('a', 1, { turn: 7 })], { own: (l) => l === 1 }).words.values()].map((c) => c.meta), wordsOnly = MUT.load('src/read-once.js', changed('src/read-once.js', [[' || !equal(one.meta, c.meta)', '']], 'words-only'), 'words-only');
  ok(J([two(ONCE), two(wordsOnly)]) === J([[{ turn: 7 }], []]), 'a turn\'s figure that a copied answer had taken stands on the page\'s own; RED (words alone compared): it is on no card', [two(ONCE), two(wordsOnly)]);
  const t = await windowNear(TAKEN(), { from: 13 }), early = doorWith('strike-behind', { keep: [['    back = await wear(next);\n', '    if (once && next.apart) next.messages = ONCE.onePlace(next.messages, once, next.apart);\n    back = await wear(next);\n']] }); await known(t, early);
  const drawn = (await upward(t, 2000, { door: early })).flatMap((x) => x.messages), struck = drawn.filter((m) => m.rewound).length;
  ok(drawn.length > 2 && struck === 0, 'RED (left out before the strike): the message a rewind names is no longer there to count from, and what was said behind it stands', struck);
  const stay = doorWith('where-asked', { route: [['landed = places && want >= 0 && !places.alone.own(want) ? places.alone.at(want) : null;', 'landed = null;']] }); await known(w, stay);
  const j = await ask(w, { startLine: '17', count: '4', whole: '1', want: '19' }, { door: stay });
  ok(j.landed === undefined && j.messages.length > 0 && !j.messages.some((m) => m.srcLine === 7 || m.srcLine === 19), 'RED (the page of the line asked for): the message jumped to is not on it', j.messages.map((m) => m.srcLine));
  const wall = MUT.load('src/server/read-once-file.js', changed('src/server/read-once-file.js', [['const PAGES = 4;', 'const PAGES = 1;']], 'one-page'), 'one-page');
  ok(J(await pageRead(wall, { own: (l) => l === 75 })) === J([1, 90, 100, 0, null]), 'RED (one page and no more): a person who scrolled up is given an empty one');
  const waits = doorWith('first-only', { rule: [['return held.get(f) ?? f; };', 'return f; };']] }), d = await walk(waits);
  ok(!!d && d.twiceN === 4 && d.lostN === 0, 'RED (a record\'s first line, whatever the list holds): the pages repeat the list', d);
  // THE LIST's RULE for what the whole file's conversion draws: it draws a call at its first line and at no other
  const oneRule = doorWith('one-rule', { route: [['req.query.whole || wholeDraws ? places.alone : places.list', 'places.list']] }); await known(w); await known(w, oneRule);
  const tools = async (door) => { const cards = []; for (let end = recs.length, i = 0; end > 0 && i < 9; i++) { const r = await ask(w, { at: '1', endLine: String(end), count: '9', whole: '1' }, { on: true, door }); cards.push(...r.messages.filter((m) => m.role === 'tool').map(partOf)); if (!(r.fromLine < end)) break; end = r.fromLine; } return new Set(cards).size; }, calls = [await tools(DOOR), await tools(oneRule)];
  ok(calls[0] === 2 && calls[1] === 1, 'RED (one rule for all): a call whose second place the list holds is on no page of the range\'s cards', calls);
  // …AND WHERE A CALL's CARD STAYS, by the records: one of the list whose answer stands above it, not one whose answer the list has, nor one read further up, nor one that stands here in its own place
  const at = (l, r) => Object.defineProperty(JSON.parse(J(r)), '__line', { value: l }), R = (id, words) => result(id, words), OWN = (own, above) => ({ own: (l) => own.includes(l), above: (l) => above.includes(l) });
  const CASES = [[[at(3, call('msg_s', 'toolu_s1')), at(4, R('toolu_s1'))], OWN([4], [4])], [[at(3, call('msg_s', 'toolu_s1')), at(40, R('toolu_s1'))], OWN([40], [])], [[at(3, call('msg_s', 'toolu_s1')), at(4, R('toolu_s1'))], OWN([4], [3, 4])], [[at(3, call('msg_s', 'toolu_s1')), at(4, R('toolu_s1'))], OWN([3, 4], [3, 4])]];
  const stays = (M) => CASES.map(([recs1, once]) => [...M.callsKept(recs1, once)]), any = MUT.load('src/read-once.js', changed('src/read-once.js', [['} else if (above(line)) for', '} else for']], 'any-answer'), 'any-answer');
  ok(J(stays(ONCE)) === J([['toolu_s1'], [], [], []]), 'which calls stay though their record has its place elsewhere: four cases', stays(ONCE));
  ok(J(stays(any)[1]) === '["toolu_s1"]', 'RED (any answer keeps its call on the page): a call the list holds with its answer stands twice', stays(any));
  // A CARD THAT STANDS ONLY BY ITS OWN RECORDS: where it comes in, what it wears, and its name: its line's above the list, its record's in the list's own part
  const C = (id, srcLine, x = {}) => ({ id: `g:${id}`, srcLine, role: 'assistant', content: [{ type: 'text', text: id }], turnIndex: 1, ...x }), own = { own: (l) => l !== 2 && l !== 5 };
  const lay = (held, mark) => ONCE.onePlace([C('m:a', 1, { turnIndex: 4, ...mark }), C('m:b', 2, { turnIndex: 5, ...mark }), C('m:c', 6)], own, { calls: new Set(), words: new Map(), extra: new Map([['x', C('m:d', 3)], ['y', C('m:c', 4)]]), held }).map((c) => [c.id.slice(2), c.turnIndex, c.rewound || '']);
  ok(J(lay(9, { rewound: 'rollback' })) === J([['m:a', 4, 'rollback'], ['m:d@L3', 5, 'rollback'], ['m:c@L4', 5, 'rollback'], ['m:c', 1, '']]) && J(lay(3, { rewound: 'superseded' })) === J([['m:a', 4, 'superseded'], ['m:d', 5, ''], ['m:c@L4', 5, ''], ['m:c', 1, '']]), 'a card that comes in at its line\'s place counts with the turn before it and is taken back with it; its name is its line\'s, and in the list\'s part its record\'s, but where that one is worn', [lay(9, { rewound: 'rollback' }), lay(3, { rewound: 'superseded' })]);
  // …AND THE EDGE of a stretch: a page of one line ends between the call and its answer
  const E = PARTED(), e = await windowNear(E.recs, { from: E.from }), bold = doorWith('no-edge', { rule: [['SKIP_MAX = 20000, EDGE = 64,', 'SKIP_MAX = 20000, EDGE = 0,']] }); await known(e, bold);
  const told = async (door) => (await upward(e, 1, { door })).flatMap((p1) => p1.messages).filter((m) => partOf(m) === `t:${E.call}`).map((m) => m.status), edge = [await told(DOOR), await told(bold)];
  ok(J(edge) === J([['complete'], []]), 'RED (a stretch passed over to its very end): the call and its answer are on no page', edge);
});
report();
