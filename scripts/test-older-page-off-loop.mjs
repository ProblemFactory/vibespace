#!/usr/bin/env node
// test-older-page-off-loop.mjs — FAST (in-process + the real transcript pool's workers): ROW B-54e3, UNIT 3 (主开发 r15241; the judge's
// page, must 15). AN OLDER PAGE MAKES NO FILE CALL ON THE HUB's LOOP. A conversation's file on a network disk that stopped answering: one
// reader scrolled up, the hub asked the disk itself (existsSync of the place, on a miss a listing of every project folder), and every
// window of every person stood still. THE LAW: the place comes from memory (the store's `placesOf`), the file's facts and its first line
// from the transcript worker, a miss is searched by the worker — never by a folder listing here.
// HOW: every function of `fs` and `fs.promises` is wrapped BEFORE the product loads; while a page is asked (armed) each call this thread
// makes to anything but the code itself is counted AND THROWS. The route is the product's own (src/routes/sessions.js), the pool too.
//   §1 a page by id, a page by line, a range and the gap facts are answered, no file call here (RED: the release's gap road)
//   §2 the file moved to another folder: found by the worker, remembered — the next page searches nothing (RED: the listing here)
//   §3 no file on this machine: «no gap», said by the worker's search; two asks at once are one search
//   §4 a search REFUSED is a cause by name, never «no gap» (RED: the route that says «no gap»); one that ran out its bound is the
//      storage's and no other is sent for a minute; a place that is there and cannot be read is «unreadable»
//   §5 codex: the kept rollout, its .zst twin's order, the search — the same law; a conversation taken back in Codex's own terminal (B-437e)
//      is several files: the later one from memory, the ones before it by the worker (RED: their heads read here; the first file for ever)
//   §6 a device agent (no worker) keeps its own locator
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const J = (x) => JSON.stringify(x);

// THE TRAP, laid before any product module loads (a module that takes a function out of `fs` at its load takes the wrapped one)
const CODE = [path.join(REPO, 'src') + path.sep, path.join(REPO, 'package.json'), path.join(REPO, 'node_modules'), fs.existsSync(path.join(REPO, 'node_modules')) ? fs.realpathSync(path.join(REPO, 'node_modules')) : path.join(REPO, 'node_modules')];
const trap = { on: false, quiet: false, hits: [] };
const caught = (name, p) => {
  if (!trap.on || p === 1 || p === 2) return;   // the suite's own lines on stdout / stderr
  const s = typeof p === 'number' ? `fd ${p}` : String(p);
  if (CODE.some((c) => s.startsWith(c))) return;   // a module required late: the code itself, never a conversation's file
  trap.hits.push(`${name} ${s}`);
  if (!trap.quiet) throw Object.assign(new Error(`a file call on the main thread: ${name} ${s}`), { code: 'ETRAPPED' });
};
const wrapped = [];
for (const [host, at] of [[fs, ''], [fs.promises, 'promises.']]) for (const name of Object.keys(host)) {
  if (typeof host[name] !== 'function' || !/^[a-z]/.test(name)) continue;
  const real = host[name];
  host[name] = Object.assign(function (...a) { caught(at + name, a[0]); return real.apply(this, a); }, real);
  wrapped.push(at + name);
  if (typeof real.native !== 'function') continue;   // realpath's own second door (主开发 r15294 (1) (d))
  host[name].native = function (...a) { caught(`${at}${name}.native`, a[0]); return real.native.apply(this, a); };
  wrapped.push(`${at}${name}.native`);
}
/** one ask with the trap armed → { out, hits } — `hits`: the file calls this thread made (each threw; `quiet` counts alone, for a RED that
 *  must go on to its later calls) */
const armed = async (fn, { quiet = false } = {}) => {
  trap.hits = []; trap.quiet = quiet; trap.on = true;
  let out; try { out = await fn(); } catch (e) { out = { threw: (e && e.code) || String(e) }; } finally { trap.on = false; trap.quiet = false; }
  return { out, hits: trap.hits.slice() };
};

const HOME = require('node:os').homedir();
const CX = require(path.join(REPO, 'src/adapters/codex.js'));
const SS = require(path.join(REPO, 'src/session-store.js'));
const TSM = require(path.join(REPO, 'src/transcript-service.js'));
const RT = require(path.join(REPO, 'src/routes/sessions.js'));
const HX = require(path.join(REPO, 'src/harnesses')).get('codex');
const MC = mutantCopies('older-page-off-loop', REPO);
const pool = CX.transcriptPool(), realCall = pool.call.bind(pool);
let asked = [];   // the ops sent to the pool, by name
let standIn = null;   // (op, payload) → an answer in the worker's place, or undefined
pool.call = (op, payload, opts) => { asked.push(op); const s = standIn && standIn(op, payload); return s !== undefined && s !== null ? s : realCall(op, payload, opts); };
const searches = () => asked.filter((x) => x === 'locate').length;

// THE ROUTE, mounted as the hub mounts it (over the transcript service `T`), history.rangeCards on
const mount = (R, T = TSM) => {
  const real = TSM.createTranscriptService, made = T.createTranscriptService;   // taken before the stand-in: of the product's own module it IS the one replaced
  TSM.createTranscriptService = Object.assign((o) => made(o), real);
  try { R.setup({ activeSessions: new Map(), webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (x) => new SS.SessionMessages(x, undefined, {}), BUFFERS_DIR: path.join(HOME, 'buffers'), PERMISSION_MODES: [], hosts: null, serverSetting: (k) => (k === 'history.rangeCards' ? true : undefined) }); }
  finally { TSM.createTranscriptService = real; }
  const handle = R.router.stack.filter((x) => x.route && x.route.path === '/api/session-history-gap' && x.route.methods.get).pop().route.stack[0].handle;
  return async (query) => {
    let status = 200, body = null;
    const res = { status(n) { status = n; return res; }, json(x) { body = x; return res; }, set() { return res; }, setHeader() { }, on() { }, end() { } };
    await handle({ query: { backend: 'claude', at: '1', ...query }, headers: {}, on() { } }, res);
    return { status, body };
  };
};
const ask = mount(RT);

// ── made-up conversations: a typed question and its answer a turn ──
let uN = 0;
const uuid = (n) => `15241000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const convOf = (turns) => Array.from({ length: turns * 2 }, (_, k) => {
  const id = uuid(++uN), at = new Date(Date.UTC(2026, 11, 22, 0, 0, k)).toISOString();
  return k % 2 ? { type: 'assistant', uuid: id, timestamp: at, message: { id: `msg_${uN}`, role: 'assistant', model: 'claude-x', content: [{ type: 'text', text: `answer ${k}` }] } }
    : { type: 'user', uuid: id, timestamp: at, message: { role: 'user', content: `question ${k}` } };
});
const put = (fp, recs) => { fs.mkdirSync(path.dirname(fp), { recursive: true }); fs.writeFileSync(fp, recs.map((r) => J(r)).join('\n') + '\n'); return fp; };
const CWD = path.join(HOME, 'work', 'shed');
const sidOf = (n) => `15241000-0000-4000-9000-${String(n).padStart(12, '0')}`;
const q = (sid, x = {}) => ({ backendSessionId: sid, cwd: CWD, ...x });
const textOf = (m) => (m && Array.isArray(m.content) ? m.content.map((b) => (b && b.text) || '').join('') : '');

// the premise the refactor stands on: a copy of the service whose gap facts are read as the release read them (the locate and the
// existsSync here), and one whose search is the release's finder on this thread
const TSRC = read('src/transcript-service.js');
const RELEASE = MC.load('src/transcript-service.js', anchored(TSRC,
  '    const at = await atPlace(r, (p) => factsAt(r, p, ceil, always)), fp = at.fp;   // r15241',
  '    const fp0 = await localTranscriptPathAsync(r), at = fp0 && fs.existsSync(fp0) ? { fp: fp0, out: await jsonlGapInfoAsync(fp0, ceil, { always }) } : { fp: null }, fp = at.fp;   // the release', 'the release\'s gap road'), 'release-road');
const LISTS = MC.load('src/transcript-service.js', anchored(TSRC,
  "    if (typeof S.placesOf !== 'function' || CX.transcriptReadsInPlace()) return localTranscriptPathAsync(r);\n", '    return localTranscriptPathAsync(r);\n', 'the search on this thread'), 'search-here');

try {
  ok(['existsSync', 'statSync', 'readdirSync', 'openSync', 'readSync', 'stat', 'open', 'realpath.native', 'realpathSync.native', 'promises.stat', 'promises.open', 'promises.readdir', 'promises.readFile'].every((n) => wrapped.includes(n)),
    `the trap lies over ${wrapped.length} functions of fs and fs.promises, the finder's and the readers' among them`);
  { const t = await armed(async () => fs.existsSync(CWD)); ok(t.hits.length === 1 && t.out.threw === 'ETRAPPED', `…and a call to a conversation's folder is counted and throws (${t.hits.join()})`); }

  // every module the roads load late is loaded before the trap is armed (a warm conversation of its own)
  const warm = put(SS.transcriptPathOf(sidOf(1), CWD), convOf(6)), warmRecs = fs.readFileSync(warm, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  await ask(q(sidOf(1), { before: warmRecs[8].uuid })); await ask(q(sidOf(1), { endLine: '6' })); await ask(q(sidOf(1), { startLine: '0', count: '4', whole: '1' })); await ask(q(sidOf(1), { info: '1' }));

  console.log('§1 A PAGE BY ID, BY LINE, A RANGE, THE GAP FACTS — the place from memory, the facts from the worker');
  {
    const sid = sidOf(2), recs = convOf(40), fp = put(SS.transcriptPathOf(sid, CWD), recs);
    asked = [];
    const byId = await armed(() => ask(q(sid, { before: recs[60].uuid, count: '30' })));
    const byLine = await armed(() => ask(q(sid, { endLine: String(byId.out.body && byId.out.body.fromLine), count: '20' })));
    const range = await armed(() => ask(q(sid, { startLine: '10', count: '8', whole: '1' })));
    const info = await armed(() => ask(q(sid, { info: '1' })));
    const all = [byId, byLine, range, info], bodies = all.map((x) => x.out.body || {});
    ok(all.every((x) => x.hits.length === 0) && all.every((x) => x.out.status === 200) && searches() === 0,
      `four asks answered and this thread called no file (${all.map((x) => x.hits.length).join(' / ')} calls), the worker searched nothing (${searches()})`, { hits: all.flatMap((x) => x.hits).slice(0, 6), st: all.map((x) => x.out) });
    const at60 = (bodies[0].messages || []).map(textOf);
    ok(bodies[0].anchorLine === 60 && at60.length > 0 && at60[at60.length - 1] === 'question 60' && bodies[1].toLine === bodies[0].fromLine && (bodies[1].messages || []).length > 0
      && (bodies[2].messages || []).map(textOf).includes('question 10') && bodies[3].gap && bodies[3].gap.totalLines === recs.length,
      `…with their answers: the page by id ends at its anchor's card (line ${bodies[0].anchorLine}, ${at60.length} cards), the next one ends where it began (${bodies[1].toLine}), the range from line 10 holds its question, the facts say ${bodies[3].gap && bodies[3].gap.totalLines} lines`, bodies.map((b) => J(b).slice(0, 160)));
    // the other two asks of this door: a person's first turn toward older history (the conversation's pass), and the minimap's turn map
    const walk = await armed(() => ask(q(sid, { walk: '1' }))), map = await armed(() => ask(q(sid, { fullturnmap: '1' })));
    ok(walk.hits.length + map.hits.length === 0 && walk.out.status === 200 && (walk.out.body.walk === true || walk.out.body.joined === true) && map.out.status === 200 && (map.out.body.fullTurns || []).length > 0,
      `the first turn's walk and the turn map (${(map.out.body.fullTurns || []).length} turns): no file call here either (${walk.hits.length} / ${map.hits.length})`, { walk, map: { hits: map.hits, st: map.out.status, n: (map.out.body.fullTurns || []).length } });
    // RED: the release's gap road asks the disk here before every page
    const old = mount(RT, RELEASE), red = await armed(() => old(q(sid, { endLine: '30', count: '10' })));
    ok(red.hits[0] === `existsSync ${fp}`, `RED (the release's gap road): the same page asks the disk on this thread first (${String(red.hits[0]).replaceAll(HOME, '~')})`, red);
  }

  console.log('§2 THE FILE MOVED TO ANOTHER FOLDER — the worker searches, the place is remembered');
  {
    const sid = sidOf(3), recs = convOf(10), away = put(path.join(HOME, '.claude', 'projects', '-another-place', `${sid}.jsonl`), recs);
    asked = [];
    const first = await armed(() => ask(q(sid, { endLine: '12', count: '6' }))), n1 = searches();
    const second = await armed(() => ask(q(sid, { endLine: '6', count: '6' }))), n2 = searches();
    ok(first.hits.length === 0 && second.hits.length === 0 && first.out.status === 200 && (first.out.body.messages || []).length > 0 && (second.out.body.messages || []).length > 0 && n1 === 1 && n2 === 1 && SS.placesOf(sid, CWD).includes(away),
      `a conversation whose own folder holds no file: the worker's one search found it, the page was answered and the place remembered — the next page searched nothing (${n1}, then ${n2} searches; ${first.hits.length} / ${second.hits.length} file calls here)`, { first, second, n1, n2 });
    const sid2 = sidOf(4); put(path.join(HOME, '.claude', 'projects', '-another-place', `${sid2}.jsonl`), convOf(10));
    const lists = mount(RT, LISTS), root = path.join(HOME, '.claude', 'projects'), red = await armed(() => lists(q(sid2, { endLine: '12', count: '6' })), { quiet: true }), listed = red.hits.filter((h) => h === `readdirSync ${root}`);
    ok(listed.length > 0 && red.out.status === 200, `RED (the search on this thread): every project folder is listed here (${red.hits.length} file calls, «${String(listed[0]).replaceAll(HOME, '~')}» among them)`, red.hits.slice(0, 6));
  }

  console.log('§3 NO FILE ON THIS MACHINE');
  {
    const sid = sidOf(5);
    // the search is held until BOTH asks have read that their own place holds no file (its answer came back to each), so the second finds it out
    let answers = 0, both = null; const joined = new Promise((r) => { both = r; }), giveUp = setTimeout(both, 20000);
    standIn = (op, p) => (op === 'gapInfo' ? realCall(op, p).finally(() => { if (++answers === 2) setTimeout(both, 20); }) : op === 'locate' ? joined.then(() => realCall(op, p)) : undefined);
    asked = [];
    const two = await armed(() => Promise.all([ask(q(sid, { info: '1' })), ask(q(sid, { endLine: '9' }))])), n = searches();
    clearTimeout(giveUp); standIn = null;
    ok(two.hits.length === 0 && J(two.out.map((x) => x.body)) === J([{ gap: null }, { gap: null }]) && n === 1, `two asks at once of a conversation with no file here: «no gap» for both, one search by the worker (${n}), no file call here (${two.hits.length})`, two);
    // the file written a moment later is found at the next ask: «none» is never remembered
    put(SS.transcriptPathOf(sid, CWD), convOf(5));
    const then = await armed(() => ask(q(sid, { info: '1' })));
    ok(then.hits.length === 0 && !!then.out.body.gap && then.out.body.gap.totalLines === 10, `its file written after that is read at the next ask (${J(then.out.body.gap && then.out.body.gap.totalLines)} lines)`, then);
    // A NAME NO FOLDER CAN HOLD is no file, as the finder's own look had it. RED: read as a file that cannot be read
    const long = 'x'.repeat(300), strict = mount(RT, MC.load('src/transcript-service.js', anchored(TSRC, "new Set(['ENOENT', 'ENOTDIR', 'ENAMETOOLONG', 'ELOOP'])", "new Set(['ENOENT', 'ENOTDIR'])", 'the two codes alone'), 'two-codes'));
    const nm = await armed(() => ask(q(long, { info: '1' }))), nmr = await strict(q(long, { info: '1' }));
    ok(nm.hits.length === 0 && J(nm.out.body) === J({ gap: null }) && nmr.status === 503 && nmr.body.code === 'transcript-unreadable', `an id longer than a file's name may be: «no gap» (${J(nm.out.body)}); RED: ${nmr.status} «${nmr.body && nmr.body.code}»`, { nm, nmr });
  }

  console.log('§4 A SEARCH REFUSED, A FILE THAT CANNOT BE READ — by name, never «no gap»');
  {
    const noWorker = () => Promise.reject(Object.assign(new Error('no worker'), { status: 503, code: 'no-worker' })), late = (x = {}) => Promise.reject(Object.assign(new Error('late'), { status: 503, safeFsTimeout: true, deadline: true, ...x }));
    standIn = (op) => (op === 'locate' ? noWorker() : undefined);
    const refused = await armed(() => ask(q(sidOf(6), { endLine: '9' })));
    ok(refused.hits.length === 0 && refused.out.status === 503 && refused.out.body.code === 'transcript_reader_restarting' && refused.out.body.storageHung === false, `the reader could not search: 503 «${refused.out.body && refused.out.body.code}», not the storage's`, refused);
    const quiet = mount(MC.load('src/routes/sessions.js', anchored(read('src/routes/sessions.js'), 'if (!fp && !refused && !unreadable && !pageAsk) return', 'if (!fp && !pageAsk) return', 'no gap whatever the search said'), 'no-gap-route'));   // stale-pins: kept — the release's line, planted back as the RED
    const red = await quiet(q(sidOf(6), { endLine: '9' }));
    ok(red.status === 200 && J(red.body) === J({ gap: null }), `RED (the route that asks only for a place): the refused search is said as ${J(red.body)} — the page reads the conversation's start`, red);
    // the same to a hub that asks this machine's agent for a slab with its results. RED: the cause unread ⇒ «not on this machine»
    const slabOf = (T) => T.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null }).gapSlabHere({ backend: 'claude', sessionId: sidOf(6), cwd: CWD }, { results: true, snap: true, fromLine: 0, toLine: 5 });
    const sl = await slabOf(TSM), slr = await slabOf(MC.load('src/transcript-service.js', anchored(TSRC, '    if (named && (g.refused || g.unreadable)) return', '    if (false) return', 'the cause unread'), 'cause-unread'));
    ok(sl.refused === 'transcript_reader_restarting' && slr.refused === 'transcript-unreadable' && slr.why === 'not on this machine', `a slab asked of this machine says the reader's refusal («${sl.refused}»); RED: «${slr.refused}, ${slr.why}»`, { sl, slr });
    // a search that ran out its bound BEHIND another call never ran: the reader's refusal, nobody's storage, and the next ask is sent
    standIn = (op) => (op === 'locate' ? late({ neverStarted: true }) : undefined); asked = [];
    const waited = await ask(q(sidOf(7), { endLine: '9' })), next = await ask(q(sidOf(7), { endLine: '9' }));
    ok([waited, next].every((x) => x.status === 503 && x.body.storageHung === false) && searches() === 2, `a search that waited out its bound behind another call: 503, not the storage's, and the next ask is sent (${searches()})`, { waited, next });
    standIn = (op) => (op === 'locate' ? late() : undefined); asked = [];
    const ran = await ask(q(sidOf(7), { endLine: '9' })), n1 = searches(), held = await ask(q(sidOf(8), { endLine: '9' })), n2 = searches();
    ok(ran.status === 503 && ran.body.storageHung === true && !!ran.body.retryAt && held.status === 503 && held.body.storageHung === true && held.body.retryAt === ran.body.retryAt && n1 === 1 && n2 === 1,
      `a search that ran out its bound is the storage's (try again in ${Math.round((ran.body.retryIn || 0) / 1000)} s) and no other is sent meanwhile, another conversation's neither (${n1}, then ${n2} sent)`, { ran, held });
    // …of THAT harness: another one's folders are not those that did not answer. RED: one hold for all
    const cx = (sid) => q(sid, { backend: 'codex', info: '1' }), other = await ask(cx('15241000-0000-7000-8000-00000000d1ff')), n3 = searches();
    const one = mount(RT, MC.load('src/transcript-service.js', anchored(TSRC, 'const held = searchHeld.get(backend);', 'const held = [...searchHeld.values()][0];', 'one hold for all'), 'one-hold'));
    asked = []; await one(q(sidOf(7), { endLine: '9' })); await one(cx('15241000-0000-7000-8000-00000000d1ff')); const n4 = searches();
    ok(other.status === 503 && n3 === 2 && n4 === 1, `a Codex thread's search is sent all the same (${n3} in all); RED: held with the others (${n4})`, { other, n3, n4 });
    standIn = null;
    // the conversations whose place memory names are read all the same while the search is held
    const known = await armed(() => ask(q(sidOf(2), { endLine: '30', count: '10' })));
    ok(known.out.status === 200 && (known.out.body.messages || []).length > 0 && known.hits.length === 0, 'a conversation whose place memory names is read meanwhile as before', known);
    const sid = sidOf(9); put(path.join(SS.transcriptPathOf(sid, CWD), 'inside.txt'), convOf(1));   // a folder stands at the file's place, not empty (an empty one can say a size of nought): there, and not readable as a file
    asked = [];
    const bad = await armed(() => ask(q(sid, { endLine: '9' })));
    ok(bad.hits.length === 0 && bad.out.status === 503 && bad.out.body.code === 'transcript-unreadable' && searches() === 0, `what stands at the place and cannot be read: 503 «${bad.out.body && bad.out.body.code}», no search for another`, bad);
    // 主开发 r15294 (1) (c): the search FOUND a file and its reader then says it is not there (a rollout kept only compressed, the folder of its
    // unpacked copy cleaned): a cause by name. RED (read as none): «no gap», and the page takes it for the conversation's beginning
    const gone = path.join(HOME, '.claude', 'projects', '-cleaned', `${sidOf(11)}.jsonl`), fresh = mount(RT);
    const none = mount(RT, MC.load('src/transcript-service.js', anchored(TSRC, "(await at(found)) || { fp: null, error: Object.assign(new Error('the file the search found is not there for its reader'), { code: 'found-not-there' }) } : { fp: null };", '(await at(found)) || { fp: null } : { fp: null };', 'found, then read as none'), 'found-none'));
    standIn = (op) => (op === 'locate' ? Promise.resolve({ fp: gone }) : undefined); asked = [];
    const cleaned = await armed(() => fresh(q(sidOf(11), { endLine: '9' }))), looked = searches(), asNone = await none(q(sidOf(11), { endLine: '9' }));
    standIn = null;
    ok(cleaned.hits.length === 0 && looked === 1 && cleaned.out.status === 503 && cleaned.out.body.code === 'transcript-unreadable' && asNone.status === 200 && J(asNone.body) === J({ gap: null }),
      `a file the search found and its reader does not find: 503 «${cleaned.out.body && cleaned.out.body.code}»; RED (read as none): ${J(asNone.body)}`, { cleaned, asNone });
  }

  console.log('§5 CODEX — the same law');
  {
    const tid = '15241000-0000-7000-8000-00000000c0de', dir = path.join(HOME, '.codex', 'sessions', '2026', '12', '22'), fp = path.join(dir, `rollout-2026-12-22T00-00-00-${tid}.jsonl`);
    put(fp, [{ timestamp: '2026-12-22T00:00:00Z', type: 'session_meta', payload: { id: tid, cwd: CWD, originator: 'codex_cli_rs' } }, ...Array.from({ length: 12 }, (_, k) => ({ timestamp: '2026-12-22T00:00:01Z', type: 'response_item', payload: { type: 'message', role: k % 2 ? 'assistant' : 'user', content: [{ type: k % 2 ? 'output_text' : 'input_text', text: `line ${k}` }] } }))]);
    const svc = TSM.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null }), ref = { backend: 'codex', sessionId: tid, cwd: CWD };
    const far = { ...ref, sessionId: '15241000-0000-7000-8000-00000000beef' };
    // the search is held since §4: this scene's service is its own, so its hold is not
    asked = [];
    const one = await armed(() => svc.gapInfo(ref, { always: true })), n1 = searches(), two = await armed(async () => { const g = await svc.gapInfo(ref, { always: true }); return svc.gapSlabAt(ref, g.fp, 0, 13); }), n2 = searches(), none = await armed(() => svc.gapInfo(far, { always: true }));
    ok(one.hits.length + two.hits.length + none.hits.length === 0 && one.out.fp === fp && one.out.gap.totalLines === 13 && (two.out.messages || []).length > 0 && n1 === 1 && n2 === 1 && none.out.fp === null && !none.out.refused,
      `a rollout nobody asked for yet: found by the worker's search, then read from memory's place (${n1}, then ${n2} searches), a thread with none here is «none» — no file call on this thread`, { one, two, none });
    HX.store.notePlace(tid, `${fp}.zst`);
    const order = HX.store.placesOf(tid); asked = [];
    const twin = await armed(() => svc.gapInfo(ref, { always: true }));
    ok(J(order.slice(0, 2)) === J([fp, `${fp}.zst`]) && twin.out.fp === fp && twin.hits.length === 0 && searches() === 0, `kept as its compressed twin: the plain file is asked first, as the lookup's own rule has it, and answers (${order.slice(0, 2).map((x) => path.extname(x)).join(', ')})`, { order, twin });
    const cache = path.join(REPO, 'data', 'remote-jsonl', 'm1', 'codex', `${far.sessionId}.jsonl`);
    HX.store.notePlace(far.sessionId, cache);
    ok(HX.store.placesOf(far.sessionId)[0] === cache && CX.rolloutIndexStats().kept === 1, 'a copy fetched from a paired machine is noted as a fetch notes it, never kept as this machine\'s own rollout');

    // TAKEN BACK IN CODEX's OWN TERMINAL (B-437e): the conversation goes on in ANOTHER file, whose head names the file before it and where in
    // it; a line's number counts both. A page was read from the first file, then the hub's own list saw the later one
    const bid = '15241000-0000-7000-8000-00000000bac4', first = path.join(dir, `rollout-2026-12-22T01-00-00-${bid}.jsonl`), then = path.join(dir, `rollout-2026-12-22T01-00-01-${bid}_15241001-0000-7000-8000-00000000bac4.jsonl`);
    const rec = (ordinal, type, payload) => ({ timestamp: `2026-12-22T01:00:0${ordinal}Z`, ordinal, type, payload }), turn = (o, n) => [['user', 'input_text', 'turn'], ['assistant', 'output_text', 'reply']].map(([role, type, w], k) => rec(o + k, 'response_item', { type: 'message', role, content: [{ type, text: `${w} ${n}` }] }));
    const was = [rec(0, 'session_meta', { id: bid, cwd: CWD }), ...turn(1, 1), ...turn(3, 2), ...turn(5, 3)], back = { ...ref, sessionId: bid };
    put(first, was);
    const alone = await svc.gapInfo(back, { always: true });
    put(then, [rec(5, 'session_meta', { id: bid, cwd: CWD, history_base: { thread_id: bid, end_ordinal_exclusive: 5, end_byte_offset: Buffer.byteLength(was.slice(0, 5).map((r) => J(r) + '\n').join('')) } }), ...turn(6, 4)]);
    CX.noteCodexTakenBack([then]); asked = [];
    const said = (ms) => ms.map((m) => (/(?:turn|reply) \d/.exec(J(m.content)) || [])[0]).filter(Boolean).join(', ');
    const both = await armed(async () => {
      const g = await svc.gapInfo(back, { always: true }), n = g.gap.totalLines, sl = await svc.gapSlabAt(back, g.fp, 0, n, { totalLines: n });
      return { fp: g.fp, n, cards: said(sl.messages), map: (await svc.fullTurnmap(back, g.fp)).map((t) => t.line).join() };
    }), names = asked.filter((x) => x === 'earlierFiles').length;
    ok(alone.fp === first && alone.gap.totalLines === 7 && both.hits.length === 0 && both.out.fp === then && both.out.n === 8 && both.out.cards === 'turn 1, reply 1, turn 2, reply 2, turn 4, reply 4' && both.out.map === '1,3,6' && names === 3 && searches() === 0,
      `taken back before its third turn: the page, the range and the turn map are read over both files (${both.out.cards}; ${both.out.n} lines, the turns on ${both.out.map}), the later one from memory, the one before it said by the worker (${names} asks, ${searches()} searches) — no file call here (${both.hits.length})`, { alone, both, names });
    const over = (Svc) => Svc.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
    const heads = MC.load('src/transcript-service.js', anchored(TSRC, "    return require('./adapters/codex.js').transcriptWorkerCall('earlierFiles', { backend: r.backend || 'claude', id: r.sessionId, fp, known: st.knownFiles(r.sessionId) }, (e) => { throw e; });\n", '    return st.earlierFiles(r.sessionId, fp);\n', 'the heads read on this thread'), 'heads-here');
    const red = await armed(() => over(heads).gapInfo(back, { always: true }), { quiet: true });
    ok(red.hits[0] === `statSync ${then}` && red.out.gap.totalLines === 8, `RED (which files come before is asked on this thread): ${red.hits.length} file calls here, «${String(red.hits[0]).replaceAll(HOME, '~')}» first`, red);
    const Kept = MC.load('src/adapters/codex.js', anchored(read('src/adapters/codex.js'), '  const latest = (fps) => fps.filter(Boolean).sort((a, b) => (codexLaterFile(a, b) ? -1 : codexLaterFile(b, a) ? 1 : 0));\n', '  const latest = (fps) => fps.filter(Boolean);\n', 'the kept place first'), 'kept-first');
    Kept.noteCodexPlace(bid, first); Kept.noteCodexTakenBack([then]);
    ok(HX.store.placesOf(bid)[0] === then && Kept.codexRolloutPlaces(bid)[0] === first, `the later file goes before the place kept from an earlier page; RED (memory's order alone): ${path.basename(Kept.codexRolloutPlaces(bid)[0])}, the turns taken back shown for ever`, { places: HX.store.placesOf(bid), red: Kept.codexRolloutPlaces(bid) });
    // the later file stands and its reader does not find it (compressed, the folder of its unpacked copy cleaned): a cause by name. The first
    // file is the next place in the row, and read there it would be the conversation as it stood before the take-back
    standIn = (op, p) => (op === 'gapInfo' && p.fp === then ? Promise.reject(Object.assign(new Error('no such file'), { code: 'ENOENT' })) : undefined);
    const goesOn = over(MC.load('src/transcript-service.js', anchored(TSRC, '    catch (e) { throw NOT_THERE.has(e && e.code) && wentBack(r, fp) ? ', '    catch (e) { throw false ? ', 'on to the earlier file'), 'goes-on'));
    const stood = await armed(() => svc.gapInfo(back, { always: true })), past = await goesOn.gapInfo(back, { always: true }); standIn = null;
    ok(stood.hits.length === 0 && stood.out.gap === null && (stood.out.unreadable || {}).code === 'transcript-unreadable' && past.fp === first && past.gap.totalLines === 7,
      `the later file stood and its reader did not find it: «${(stood.out.unreadable || {}).code}»; RED (on to the next place): the first file's ${past.gap && past.gap.totalLines} lines, the third turn as it stood`, { stood, past });
    // …and the names the hub's memory has are used: a first file that lies where no walk goes, known from a fetch. RED (nothing handed): it is not found
    const cid = '15241000-0000-7000-8000-00000000cafe', away = path.join(HOME, 'elsewhere', path.basename(first).replace(bid, cid)), later = then.replaceAll(bid, cid).replace('_15241001', '_15241002'), named = { ...ref, sessionId: cid };
    const as = (fp) => fs.readFileSync(fp, 'utf8').trim().split('\n').map((l) => JSON.parse(l.replaceAll(bid, cid)));
    put(away, as(first)); put(later, as(then)); HX.store.noteFetched(`file:${cid}`, away); CX.noteCodexTakenBack([later]);
    const unhanded = over(MC.load('src/transcript-service.js', anchored(TSRC, 'known: st.knownFiles(r.sessionId) }', 'known: [] }', 'nothing handed'), 'nothing-handed'));
    const handed = await armed(() => svc.gapInfo(named, { always: true, mark: true })), bare = await unhanded.gapInfo(named, { always: true, mark: true });
    ok(handed.hits.length === 0 && handed.out.gap.totalLines === 8 && handed.out.gap.parts[0].fp === away && bare.gap.totalLines === 3 && bare.gap.parts.length === 1 && !!handed.out.gap.file && handed.out.gap.file !== bare.gap.file,
      `a file before it that no walk would find, named by the hub's memory: ${handed.out.gap.totalLines} lines over both, no file call here (${handed.hits.length}); RED (nothing handed): the later file's ${bare.gap.totalLines} lines alone, under another mark`, { handed, bare });
    // the worker that says which files come before it refuses: that is said, never the later file's lines alone as the whole conversation
    standIn = (op) => (op === 'earlierFiles' ? Promise.reject(Object.assign(new Error('no worker'), { status: 503, code: 'no-worker' })) : undefined);
    const unsaid = await armed(() => svc.gapInfo(back, { always: true })); standIn = null;
    ok(unsaid.hits.length === 0 && unsaid.out.gap === null && (unsaid.out.refused || {}).code === 'transcript_reader_restarting', `the files before it could not be asked for: «${(unsaid.out.refused || {}).code}», no page of the later file alone`, unsaid);
  }

  console.log('§6 A DEVICE AGENT (no worker ships with it) keeps its own locator');
  {
    const TW = require(path.join(REPO, 'src/transcript-worker.js')), ops = [];
    CX._setTranscriptPoolForTest({ inPlace: true, call: async (op, p) => { ops.push(op); return (await TW.runOp(op, p)).result; } });
    try {
      const svc = TSM.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
      const sid = sidOf(10), fp = put(path.join(HOME, '.claude', 'projects', '-another-place', `${sid}.jsonl`), convOf(4));
      const g = await svc.gapInfo({ backend: 'claude', sessionId: sid, cwd: CWD }, { always: true });
      ok(CX.transcriptReadsInPlace() === true && g.fp === fp && g.gap.totalLines === 8 && !ops.includes('locate'), `in place: the moved file is found by the locator as before (${g.gap && g.gap.totalLines} lines), no worker's op asked`, { g, ops });
    } finally { CX._setTranscriptPoolForTest(pool); }
    ok(CX.transcriptReadsInPlace() === false, 'the hub\'s own process has its worker');
    // 主开发 r15294 (1) (e): a harness that names no places. OpenCode keeps no file (its older pages go by index): «no gap» as before, nothing
    // searched and no file asked; a store with a locator and no `placesOf` still gives its older page. RED (its places taken for granted)
    asked = [];
    const oc = await armed(() => ask(q('ses_152410', { backend: 'opencode', at: '0', endLine: '9' }))), n0 = searches();   // at 0: past the at road's own gate (its cards carry no record uuid)
    const S = require(path.join(REPO, 'src/harnesses')).get('claude').store, had = S.placesOf, sid = sidOf(12), recs = convOf(10);
    put(SS.transcriptPathOf(sid, CWD), recs);
    const granted = mount(RT, MC.load('src/transcript-service.js', anchored(TSRC, "for (const fp of typeof S.placesOf === 'function' ? S.placesOf(r.sessionId, r.cwd) : [])", 'for (const fp of S.placesOf(r.sessionId, r.cwd))', 'its places taken for granted'), 'places-granted'));
    let page, red;
    try { S.placesOf = undefined; page = await ask(q(sid, { endLine: '12', count: '6' })); red = await granted(q(sid, { endLine: '12', count: '6' })).catch((e) => ({ threw: e && e.name })); } finally { S.placesOf = had; }
    ok(oc.hits.length === 0 && n0 === 0 && oc.out.status === 200 && J(oc.out.body) === J({ gap: null }) && page.status === 200 && (page.body.messages || []).map(textOf).includes('question 10') && (red.threw === 'TypeError' || red.status >= 500),
      `a harness that names no places: OpenCode is answered as before (${J(oc.out.body)}), a store with a locator alone gives its older page (${(page.body.messages || []).length} cards); RED (its places taken for granted): ${red.threw || red.status}`, { oc, page: { status: page.status, body: J(page.body).slice(0, 200) }, red });
  }
} catch (e) { ok(false, 'the suite ran to its end', (e && e.stack) || e); }
finally { trap.on = false; pool.close(); }
report();
