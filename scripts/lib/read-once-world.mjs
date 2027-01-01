// THE WINDOWS A FILE THAT HOLDS RECORDS TWICE IS READ IN (E8, row B-54e3, unit B; lane lg-vault-file, 主开发 r16307 / r17127): the world of scripts/test-read-once-pages.mjs (the pages above the loaded
// list) and scripts/test-read-once-asks.mjs (a rewind, a jump, the map, the search, the fact's life, the red copies). In-process, over made-up claude transcripts written to files: the product's own load, its
// route (src/routes/sessions.js) and the real transcript service over its pool's workers. THE JUDGE knows by its own making (scripts/lib/twice-written.mjs) which lines are one record; THE TWIN is the
// file with each record written at its one place alone, converted whole: the pages and the list together must be the twin, card by card, in its order, whoever draws the
// pages: the walk of the whole file (the range's cards), or the hub by itself. A jump's pages go by the records' first lines, whatever the list holds. A red is a door over copies (`doorWith`).
import { anchored, sceneHome } from '../scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './check.mjs';
import { mutantCopies } from '../mutant-copy.mjs';
import { laneOut } from './lane-out.mjs';
import { slabCardsToDraw, holdNames } from '../../src/lib/history-causes.js';
import { sess, uid, mint, again, typed, agent, said, call, result, stretch, near, file, line, laterOf, FILES, SHORTER } from './twice-written.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const mod = (rel) => require(path.join(REPO, rel)), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const { ok, report } = checker();
const J = (x) => JSON.stringify(x), pause = (ms) => new Promise((r) => { setTimeout(r, ms); });
const HOME = sceneHome(), CWD = path.join(HOME, 'work', 'harbour'), BUF = path.join(HOME, 'buffers');   // before anything of the tree is loaded: a home that is not a scratch one is refused
const ONCE = mod('src/read-once.js'), FILE = mod('src/server/read-once-file.js'), CX = mod('src/adapters/codex.js'), SS = mod('src/session-store.js'), N = mod('src/normalizers.js'), SEAM = mod('src/history-seam.js'), LINES = mod('src/server/card-lines.js'), TSV = mod('src/transcript-service.js'), VL = mod('src/view-list.js');
const ALL = { ...FILES, ...SHORTER };

// ── THE ROUTE as the hub mounts it, over the live set `LIVE` ──
const LIVE = new Map();
const MUT = mutantCopies('read-once', REPO);
const changed = (rel, edits, tag) => edits.reduce((s, [from, to]) => anchored(s, from, to, `${tag}: ${rel}`), read(rel));
const handleOf = (R) => {
  R.setup({ activeSessions: LIVE, webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (x) => new SS.SessionMessages(x, undefined, {}), BUFFERS_DIR: BUF, PERMISSION_MODES: [], hosts: null, serverSetting: () => undefined });
  return R.router.stack.filter((x) => x.route && x.route.path === '/api/session-history-gap' && x.route.methods.get).pop().route.stack[0].handle;
};
/** the product's own door, but for the bound of the look for rewinds, two seconds, which one of hundreds may pass on a loaded machine. `route` / `keep` / `rule`: the edits of a red
 *  copy, in the route, in src/server/read-once-file.js and in src/read-once.js as those two load it; `service`: in the transcript service; `lines`: in src/server/card-lines.js → { handle, kept: the facts that door holds } */
const doorWith = (tag, { route = [], keep = [], rule = [], service = [], lines = [] } = {}) => {
  const patient = MUT.write('src/server/card-lines.js', changed('src/server/card-lines.js', [['const CUTS_WAIT_MS = 2000,', 'const CUTS_WAIT_MS = 60000,'], ...lines], tag), `${tag}-lines`, { esm: false });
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
const ask = async (w, query, { on = false, door = DOOR } = {}) => {
  let status = 200, body = null;
  const res = { status(n) { status = n; return res; }, json(x) { body = JSON.parse(J(x)); return res; }, set() { return res; }, setHeader() { }, on() { }, end() { } };
  const go = () => door.handle({ query: { backend: 'claude', backendSessionId: w.conv, cwd: CWD, mark: '1', sid: w.sid, ...(w.rs ? { rs: w.rs, ...(w.held === undefined ? {} : { held: String(w.held) }) } : {}), ...query }, headers: {}, on() { } }, res);
  await (on ? go() : laneOut(CX, go));   // `on`: the pages are the range's cards; else the hub's own, as where the walk's lane has none for it
  for (const x of [body, body && body.gap]) for (const k of Object.keys(x || {})) TOLD.add(k);
  return { status, ...(body || {}) };
};
/** the look for this file has come home: asked as the page asks when its window opens (the map's own first ask), then waited for */
const known = async (w, door = DOOR) => {
  await ask(w, { info: '1', whole: '1' }, { door, on: true });
  for (let i = 0; i < 6000; i++) { const row = door.kept.get(w.fp); if (row && !row.out) return row; await pause(5); }
  throw new Error('the look for the second places never came home');
};

// ── A WINDOW: the lines [from, upTo) of the file read by the product's own reader, the file's rest written after that ──
const startsOf = (recs) => { let b = 0; return recs.map((r) => { const s = b; b += Buffer.byteLength(line(r)); return s; }); };
const answers = (r) => !!r && !!r.message && Array.isArray(r.message.content) && r.message.content.some((b) => b.type === 'tool_result');
const windowOn = async (recs, { from, upTo = recs.length, view = false, ring = [] } = {}) => {
  const conv = sess(), w = { conv, sid: view ? `view-${conv}` : sess(), recs, fp: SS.transcriptPathOf(conv, CWD) };
  for (const d of [path.dirname(w.fp), BUF]) fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(w.fp, recs.slice(0, upTo).map(line).join(''));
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
const partOf = (m) => String(m.id).slice(String(m.id).indexOf(':') + 1).replace(/@L\d+/, '').replace(/\.\d+$/, ''), wordsOf = (m) => (Array.isArray(m.content) ? m.content : []).map((b) => b.text || b.thinking || b.name || b.data || '').join(' ');
/** what a person reads of a card: a call by its name and how it stands, the rest by whose words. (A card's own name is not asked: words written into an answer that is left out stand under that one's; nor how
 *  many cards the pictures of a call make: each picture is one) */
const sigOf = (m) => `${m.role}${m.role === 'tool' ? ` ${partOf(m)} ${m.status}` : ''} ${wordsOf(m)}`, sigs = (cards) => cards.flatMap((m) => (m.imageAttachment ? m.content.map((b) => `picture ${b.data}`) : [sigOf(m)]));
/** the twin's cards, those begun above the line `upTo`. An answer is closed where lines are left out, for something stood there; a helper's line is none of the conversation's, and closes nothing */
const twinOf = (recs, place, upTo = Infinity) => {
  const mm = N.createMessageManager('claude', 'twin'); let last = -1; mm._live = false;
  recs.forEach((r, l) => { if (r.isSidechain) { if (last === l - 1) last = l; return; } if (place(l) !== l) return; const c = Object.defineProperty(JSON.parse(J(r)), '__line', { value: l }); if (last !== l - 1) mm._finalizeStreaming(false); last = l; mm._feedRecord(c, false); });
  mm._finishHistory(); return sigs(mm.tail(mm.total).filter((m) => m.srcLine < upTo));
};
/** what the pages above a line show where they go by the records' first lines */
const firstsAbove = (recs, upTo) => twinOf(recs, placesOf(recs), upTo);
/** the older pages, read upward as a person scrolls; the first one ends where the list begins. `more`: what each ask says beside that */
const upward = async (w, count, { on = false, door = DOOR, more = {} } = {}) => {
  const pages = []; let end = w.begin;
  for (let i = 0; end > 0 && i < 400; i++) {
    const r = await ask(w, { endLine: String(end), count: String(count), ...more }, { on, door });
    if (!Array.isArray(r.messages)) throw new Error(`no page: ${J(r).slice(0, 300)}`);
    pages.unshift(r); if (r.toLine !== end || !(r.fromLine < end)) { pages.gap = [end, r.fromLine, r.toLine]; break; } end = r.fromLine;
  }
  return pages;
};
/** WHAT THE PAGE DRAWS of the older pages it is handed, beside its list, by its own rule (src/lib/history-causes.js, as src/lib/chat-view-seek.js asks it), page by page as a person scrolls up →
 *  { cards, gone: the names of those it drops, for it holds a card of that name whose line it does not know to be another } */
const drawnBeside = (pages, list) => {
  const held = new Map(), lines = new Map(), gone = []; let cards = [];
  for (const m of list) holdNames(held, m);
  for (const p of pages.slice().reverse()) {
    const got = []; for (const m of p.messages) { const [one] = slabCardsToDraw([m], held, { lines }); if (one) got.push(one); else gone.push(m.id); }
    for (const m of got) if (Number.isFinite(m.srcLine)) lines.set(m.id, m.srcLine);
    cards = [...got, ...cards];
  }
  return { cards, gone };
};
/** a window's pages and its list against the twin (`list` = [], the pages alone): null, or how they differ */
const differs = (w, pages, due = twinOf(w.recs, placesOf(w.recs, w.begin, w.end)), list = w.list()) => {
  const have = sigs([...pages.flatMap((p) => p.messages), ...list]), twice = drawnBeside(pages, list).gone;
  if (!pages.gap && J(have) === J(due) && !twice.length) return null;
  const left = due.slice(), more = have.filter((s) => { const i = left.indexOf(s); if (i < 0) return true; left.splice(i, 1); return false; });
  return { begin: w.begin, twiceN: more.length, lostN: left.length, more: more.slice(0, 3), missing: left.slice(0, 3), twice: twice.slice(0, 2), gap: pages.gap || null };
};
const section = async (name, fn) => { console.log(name); try { await fn(); } catch (e) { ok(false, `the section threw, its later legs did not run: ${e && e.stack}`); } };

/** the lists each file is opened with: begun inside the first stretch written again, right before it, and near the file's end */
const beginsOf = (recs) => { const second = [...laterOf(recs).keys()].sort((a, b) => a - b); return [...new Set([second[3] ?? second[0], second[0] - 1, recs.length - 2])]; };

/** a stretch, then a word, then the stretch again and a word more: the file most legs below are of */
const PLAIN = (w) => { const S = stretch(w); return { S, recs: file(near(`${w}1`), S, near(`${w}2`), () => again(S), near(`${w}3`)) }; };
/** a stretch of three hundred lines, a word, the stretch again, a word */
const LONG = () => { const S = Array.from({ length: 30 }, (_, i) => stretch(`long${i}`)).flat(); return file(S, near('h1'), () => again(S), near('h2')); };
/** two cards of several records, one of them written again without what goes on with it: S up to its last call, and words up to those that were written over them */
const PARTED = () => {
  const S = stretch('part'), T = [typed('part: say it'), said('msg_pp', 'part: ra'), said('msg_pp', 'part: raising it')], recs = file(near('p1'), S, T, near('p2'), () => again(S.slice(0, 8)), near('p3'), () => again(T.slice(0, 2)), near('p4'));
  return { recs, from: 16, call: S[7].message.content[0].id };
};
/** a call written again before anything answered it, then answered */
const OPEN = () => { const Q = [typed('open: fetch the rope'), said('msg_oo', 'open: fetching.'), call('msg_oo', 'toolu_oo')]; return file(near('o1'), Q, near('o2'), () => again(Q), [result('toolu_oo'), said('msg_op', 'open: fetched.')], near('o3')); };
/** words written again, and right behind them words that were not: the converter writes the second into the card of the first */
const GOES_ON = () => { const T = [typed('on: say it'), said('msg_gg', 'on: ra')], recs = file(near('g1'), T, near('g2'), () => again(T), [said('msg_gh', 'on: and more')], near('g3'), near('g4')); GOES_ON.end = recs.length - 2; return recs; };
/** thinking beside words, and A HELPER's RECORD among them: the program writes those into the same file, and no list or page of the conversation shows them. The words behind it go on with the copy's
 *  answer, in the card of that one */
const HELPED = () => { const T = [typed('help: say it'), agent('msg_t1', [{ type: 'thinking', thinking: 'help: which rope', signature: '' }]), said('msg_t1', 'help: ra')], own = (r) => Object.assign(r, { isSidechain: true, agentId: 'a1' }); return file(near('t1'), T, near('t2'), () => again(T), [own(said('msg_t9', 'help: a helper says')), said('msg_t2', 'help: and more'), own(said('msg_t8', 'help: a helper goes on'))], near('t3'), () => again(T.slice(0, 2)), near('t4'), near('t5')); };
/** A RECORD THAT GOES INTO A CARD ANOTHER ONE BEGAN, the one of them written again. Words right behind a copy's, and a copy's right behind words: each writes over the other. A message sent in the middle
 *  of a turn, the same words as the copy of an older one a few cards above, or as few cards but ninety lines. Pictures of a call right behind copied ones, copied ones behind pictures, and a
 *  copied stretch between two of them */
const seen = (data) => mint({ type: 'user', uuid: uid(), isMeta: true, message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data } }] } });
const sent = (text) => mint({ type: 'attachment', uuid: uid(), attachment: { type: 'queued_command', prompt: [{ type: 'text', text }] } }), quiet = (n) => Array.from({ length: n }, () => mint({ type: 'attachment', uuid: uid(), attachment: { type: 'hook_success', hookName: 'quiet', content: '' } }));   // a hook that said nothing draws no card
const FAR_OFF = () => { const S = [sent('far: go on'), said('msg_f1', 'far: going.')]; return file(near('f1'), S, stretch('far1'), stretch('far2'), () => again(S), near('f2'), quiet(90), [sent('far: go on'), said('msg_f2', 'far: farther.')], near('f3'), near('f4')); };
/** words, ninety lines that draw nothing, then a copy that begins with words: they are written into the card far above */
const FAR_OVER = () => { const S = [said('msg_q1', 'quiet: one'), typed('quiet: the second'), said('msg_q2', 'quiet: two')]; return file(near('q1'), [typed('quiet: the first')], S, near('q2'), quiet(90), () => again(S), near('q3'), near('q4')); };
/** an answer in three records, the first of them written again, and behind ninety lines that draw nothing the third: the converter writes the second and the third into the copy's card */
const THIRD = () => { const T = [typed('third: say it'), said('msg_k1', 'third: ra')]; return file(near('k1'), T, near('k2'), () => again(T), [said('msg_k2', 'third: and on')], quiet(90), [said('msg_k3', 'third: and home')], near('k3'), near('k4')); };
/** a hook's two records, one card of the whole conversation, the second (at the line `at`) with the longer words; a stretch written again above them, and one below */
const EDGED = () => { const S = stretch('edge'), U = stretch('under'), hook = (content) => mint({ type: 'attachment', uuid: uid(), attachment: { type: 'hook_success', hookName: 'PostToolUse:Edge', hookEvent: 'PostToolUse', content } }), two = [hook('edge: the hook said'), hook('edge: the hook said, and longer')], recs = file(near('e1'), S, U, near('e2'), () => again(S), two, () => again(U), near('e3'), near('e4')); two[1].timestamp = new Date(Date.parse(two[0].timestamp) + 2000).toISOString(); return { recs, at: recs.indexOf(two[1]) }; };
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
const downward = async (w, count, { on = false, end = w.recs.length, door = DOOR } = {}) => { const cards = []; let from = 0; for (let i = 0; from < end && i < 400; i++) { const r = await ask(w, { startLine: String(from), count: String(count), whole: '1', ...(i ? { follows: '1' } : {}) }, { on, door }); cards.push(...r.messages); if (!(r.toLine > from)) break; from = r.toLine; } return cards.filter((m) => m.srcLine < end); };

export { ok, report, J, pause, mod, read, ONCE, FILE, CX, SS, N, SEAM, LINES, TSV, VL, CWD, ALL, MUT, changed, doorWith, DOOR, TOLD, ask, known, startsOf, answers, windowOn, windowNear, placesOf, partOf, wordsOf, sigOf, sigs, twinOf, firstsAbove, upward, downward, drawnBeside, differs, section, beginsOf, PLAIN, LONG, PARTED, OPEN, GOES_ON, HELPED, THIRD, EDGED, quiet, FAR_OFF, FAR_OVER, AROUND, JOINED };
