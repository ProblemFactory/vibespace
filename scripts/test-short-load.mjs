#!/usr/bin/env node
// A LONG CONVERSATION IS LOADED FROM ITS NEWEST PART ALONE (lane lg-vault-file; 主开发 r18345, r18380, row B-54e3) — in-process, over made-up claude transcripts: the product's own attach (src/ws-handler.js), session store, conversion and
// routes, and a transcript worker of the product's own code with small bounds (short past 96 KiB, its last 72; today's tail 200 KiB), so that a file of some hundred records is a long one:
//   §1 THE SHORT TAIL (src/adapters/codex.js readJsonlTail `short`): of which file, from which record, what is asked of the lines between, and how it grows
//   §2 ITS READ (src/session-store.js warmTurn): once where a status can be read from it, the whole tail in the same turn where not; who asked for a whole one is never served with it
//   §3 WHO MAY (src/server/short-load.js wants): one leg a word
//   §4 THE ATTACH: one read, the very cards the whole load ends with, the older ones by their lines; the status it says is the whole load's
//   §5 WHAT STANDS ABOVE THE LIST THAT HAS TO BE IN IT: the turn that goes on, a hundred cards, a question, work that runs → the conversation is loaded whole, and nothing that is handed over once was spent
//   §6 THE SWITCH OFF: not one byte read otherwise
//   §7 AS FAR BACK AS WITH THE SWITCH OFF («Rewind to here»; 主开发 r19331): at each border, talk alone and tool calls, where the rows of all that stands above the list find no room in the walk's memory
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { J, mod, CWD, CX, SS, N, HAT, LIVE, pool, MUT, read, changed, chat, typed, agent, said, call, result, when, uid, stampOf, MIN, file, sessionOf, bytesTo, upward, sigs } from './lib/floor-hub.mjs';
import { BUF, until, hubOf } from './lib/attach-hub.mjs';
import { HistoryRows, WALK, plain } from './lib/rows-above.mjs';

const require = createRequire(import.meta.url);
const { ok, report } = checker(), SHORT = 'src/server/short-load.js', STORE = 'src/session-store.js', CODEX = 'src/adapters/codex.js', SOCKET = 'src/ws-handler.js';
const LOAD = mod(SHORT), TRIM = mod('src/server/history-trim.js'), ENF = mod('src/server/memory-enforce.js'), SEAMS = mod('src/history-seam.js'), WORD = [HAT.HISTORY_AT, HAT.HISTORY_FLOOR, HAT.FLOOR_REWIND, HAT.LIST_NAME];
const section = async (title, f) => { console.log(title); try { await f(); } catch (e) { ok(false, `${title}: threw`, String((e && e.stack) || e).slice(0, 600)); } };

// ── THE SMALL BOUNDS: a worker of the product's own code over an adapter with these numbers reads the tails; whatever else is asked goes to the hub's own ──
const KB = 1024, OVER = 96 * KB, KEEP = 72 * KB, TAIL = 200 * KB;
const BOUNDS = [['const JSONL_HEAD_BYTES = 2 * 1024 * 1024;\nconst JSONL_TAIL_BYTES = 32 * 1024 * 1024;\n', 'const JSONL_HEAD_BYTES = 2 * 1024;\nconst JSONL_TAIL_BYTES = 200 * 1024;\n'], ['Object.freeze({ over: 12 * 1048576, keep: 8 * 1048576 })', 'Object.freeze({ over: 96 * 1024, keep: 72 * 1024 })'], ['SHORT_LOOK = 1 << 20;', 'SHORT_LOOK = 17;']];
const LOW = { cx: MUT.pathFor('low-codex'), worker: MUT.pathFor('low-worker') };
MUT.write('src/transcript-worker.js', changed('src/transcript-worker.js', [["function _codex() { return require('./adapters/codex'); }", `function _codex() { return require(${J(LOW.cx)}); }`]], 'its worker'), 'low', { esm: false, name: 'low-worker' });
MUT.write(CODEX, changed(CODEX, [...BOUNDS, ["workerPath: path.join(__dirname, '..', 'transcript-worker.js'), name: 'transcript',", `workerPath: ${J(LOW.worker)}, name: 'transcript-low',`]], 'its numbers'), 'low', { esm: false, name: 'low-codex' });
const TAILS = require(LOW.cx), low = TAILS.transcriptPool(), realCall = pool.call.bind(pool), seen = [];
const world = { on: true, hold: null, walk: false, walks: null };   // the switch · what a read waits for: (the ask) → a promise, or nothing · the walk is the small bounds' worker's too · …or this one's
pool.call = async (op, payload, opts) => {
  if (op === 'convert' && world.walks) return world.walks(payload, opts);
  if (op === 'convert' && world.walk) return low.call(op, payload, opts);
  if (op !== 'boundedParsedPage' && op !== 'jsonlTail') return realCall(op, payload, opts);
  if (op === 'jsonlTail' || (payload.entry && !payload.token)) { seen.push(payload); if (world.hold) await world.hold(payload); }
  return low.call(op, payload, opts);
};
/** the reader refuses every whole read while this runs, and those asked for behind it (the store asks again by itself) */
const refusing = async (f) => { world.hold = async (q) => { if (!q.short) throw Object.assign(new Error('the reader is away (a stand-in)'), { status: 503, code: 'stand-in' }); }; try { const x = await f(); await new Promise((r) => setTimeout(r, 60)); return x; } finally { world.hold = null; } };
/** the tails that were read while this ran, in their order: 'short whole' */
const reads = () => seen.map((q) => (q.short ? 'short' : 'whole')).join(' ');
ok(!pool.inPlace && !low.inPlace, 'premise: both workers answer, off this loop');

// ── made-up conversations: every answer says what it used ──
const spent = (r) => (r.type === 'assistant' ? { ...r, message: { ...r.message, usage: { input_tokens: 900, output_tokens: 20 } } } : r);
const talk = (n, odd = {}) => chat(n, odd).map(spent), sizeOf = (recs) => bytesTo(recs, recs.length);
const lineAt = (recs, byte) => { let at = 0; for (let k = 0; k <= recs.length; k++) { if (at === byte) return k; if (k < recs.length) at += Buffer.byteLength(J(recs[k])) + 1; } return -1; };
/** the record a short tail of these begins at: the first line behind its cut */
const cutOf = (recs) => { const from = sizeOf(recs) - KEEP; let at = 0, k = 0; while (at <= from) at += Buffer.byteLength(J(recs[k++])) + 1; return k; };
/** …and the one its list begins at: a tail's first message may have begun above it, and goes to the older pages with what stands before its last part (src/history-seam.js) */
const startOf = (recs) => { const k = cutOf(recs); return k + SEAMS.leadingRun(recs.slice(k)).n; };
const RED = (rel, tag, edits) => MUT.load(rel, changed(rel, edits, tag), tag);

await section('§1 THE SHORT TAIL', async () => {
  const tail = (w, opts = {}, of = TAILS) => of.readJsonlTail(w.fp, null, { dropSubagent: true, warnLarge: false, ...opts }).entry, S = { short: true };
  const a = file(talk(560)), e = tail(a, S), k = cutOf(a.recs), size = a.st.size;
  ok(size > OVER && size < TAIL && k > 200, 'premise: past the short tail\'s bound, within today\'s', { size, k });
  ok(J(e.short) === '{"asked":false}' && e.messages.length === 560 - k && e.messages[0].uuid === a.recs[k].uuid && e.starts[0] === bytesTo(a.recs, k) && e.spanStart === e.starts[0] && e.size === size, 'its last 72 KiB, from the first whole line in them, each record with the byte it begins at', { short: e.short, n: e.messages.length, of: 560 - k });
  const plain = tail(a), small = file(talk(380)), least = tail(small, S);
  ok(plain.short === undefined && plain.messages.length === 560 && small.st.size < OVER && small.st.size > KEEP && least.short === undefined && least.messages.length === 380, 'not asked for, or of a file that is no longer than the bound: today\'s tail', { plain: plain.messages.length, small: small.st.size });
  // its last line longer than all of it
  const heavy = file([...talk(300), typed(when(300), 'the whole log, '.repeat(6000))]), all = tail(heavy, S), LINE = RED(CODEX, 'no-line', [...BOUNDS, ['if (short && raw.subarray(0, -1).indexOf(10) === -1) {', 'if (short && raw.indexOf(10) === -1) {']]);
  ok(heavy.st.size > OVER && all.short === undefined && all.messages.length === 301, 'no line begins in it, for the last one is longer than that: today\'s tail', { n: all.messages.length, short: all.short });
  ok(tail(heavy, S, LINE).messages.length === 0, 'RED (that line\'s own end taken for a beginning): a conversation of no record');
  // the lines between today's begin and its own
  const model = (t) => agent(t, 'msg_other', [{ type: 'fallback', from: { model: 'claude-y' } }, { type: 'text', text: 'another one served it' }]), quoting = (t) => typed(t, J({ type: 'fallback', from: { model: 'claude-y' } }));
  const at = (line, make = model, n = 560) => file(talk(n, line < 0 ? {} : { [line]: make })), asked = (w, more = {}, of = TAILS) => tail(w, { ...S, ...more }, of).short.asked;
  const long = at(20, model, 1000), top = Math.round((long.st.size - TAIL) / (long.st.size / 1000));
  ok(long.st.size > TAIL + 4 * KB && top > 60, 'premise: one longer than today\'s tail; what stands on its twentieth line is above that', { size: long.st.size, top });
  const says = [asked(at(100)), asked(at(110)), asked(at(121)), asked(at(400, model, 1000)), asked(long), asked(at(100, quoting)), asked(at(520)), asked(at(100), { reach: 100 })];
  ok(J(says) === '[true,true,true,true,false,false,false,false]', 'a turn there asked for another model than the one that served it: said; not of one above today\'s tail, not of a text that quotes such a record, not where its own records say it, not where they are as many as a status looks through', says);
  const QUOTED = RED(CODEX, 'quoted', [...BOUNDS, ['Buffer.from(\'"type":"fallback"\')', "Buffer.from('fallback')"]]), FAR = RED(CODEX, 'far', [...BOUNDS, ['&& askedBetween(fd, Math.max(lower, 0), start)', '&& askedBetween(fd, 0, start)']]), SEAM = RED(CODEX, 'at-the-seam', [...BOUNDS, ['Math.min(to, at + SHORT_LOOK + FALLBACK_WORD.length - 1)', 'Math.min(to, at + SHORT_LOOK)']]);
  const seams = [100, 110, 121, 130].map((l) => asked(at(l), {}, SEAM)), odd = [asked(at(100, quoting), {}, QUOTED), asked(long, {}, FAR)];
  ok(J(odd) === '[true,true]' && seams.includes(false), 'RED: the bare word, and a quotation is one; looked for from the first byte, and one above today\'s tail counts; no byte asked twice, and one that lies over the seam of two looks is missed', { odd, seams });
  // the walk's last portion says the line a whole load would begin at
  const TS = mod('src/transcript-service.js'), says2 = async (w, from) => { const parts = []; world.walk = true; try { const word = await TS.rowsAbove(w.fp, 'claude', { prefix: w.sid, threadId: w.conv, byte: bytesTo(w.recs, from), cwd: CWD }, (p) => { parts.push(p); }); return [word, parts.length > 0 && parts.every((p) => p.n > 0), parts.at(-1).tail]; } finally { world.walk = false; } };
  const tails = [await says2(long, 900), await says2(a, 400)], first = [long, a].map((w) => lineAt(w.recs, tail(w).starts[0]));
  ok(J(tails) === J(first.map((l) => [null, true, l])) && first[0] > 60 && first[1] === 0, 'where the rows of what stands above a list come from: their last portion says the line a whole load would begin at', { tails, first });
  // it grows
  const more = (w, n) => { const recs = talk(n).map((r, i) => ({ ...r, uuid: uid(), timestamp: new Date(when(600 + i)).toISOString() })); fs.appendFileSync(w.fp, recs.map((r) => `${J(r)}\n`).join('')); w.recs = [...w.recs, ...recs]; };
  const grow = (of) => { const w = file(talk(560)), first = tail(w, S, of); more(w, 20); const next = of.readJsonlTail(w.fp, first, { dropSubagent: true }); more(w, 600); const last = of.readJsonlTail(w.fp, next.entry, { dropSubagent: true }); return [next.mode, J(next.entry.short), next.entry.messages.length - first.messages.length, last.mode, J(last.entry.short), last.entry.messages.length === tail(w, {}, of).messages.length]; };
  const grown = grow(TAILS), kept = grow(RED(CODEX, 'short-for-ever', [...BOUNDS, ['...(prev.short && lower < prev.spanStart ? { short: prev.short } : {})', '...(prev.short ? { short: prev.short } : {})']]));
  ok(J(grown) === J(['append', '{"asked":false}', 20, 'append', undefined, true]), 'the file grows: it follows, and is a short one until it is as long as any', grown);
  ok(kept[4] === '{"asked":false}', 'RED (short for ever): whoever asks for a whole one is refused it, though it is one', kept);
});

/** a reader of this conversation as the hub makes it, its records read → the tails it read, and where its list begins */
const reader = (w, S = SS) => new S.SessionMessages({ ...sessionOf(w, N), mode: 'chat', buffer: '' }, w.sid, { buffersDir: BUF, permissionModes: ['default'] });
const begins = (w, sm, S = SS) => { const at = S.residentStartOf(sm.raw()); return `${at && at.short ? 'short' : 'whole'} from ${at ? lineAt(w.recs, at.byte) : 'nowhere'}`; };
const took = async (w, opts, S = SS) => { seen.length = 0; const sm = reader(w, S); await sm.rawAsync(opts); return [reads(), begins(w, sm, S)]; };

await section('§2 ITS READ', async () => {
  const S = { short: true }, w = file(talk(560)), k = startOf(w.recs);
  const first = await took(w, S), again = await took(w, S), whole = await took(w, {}), then = await took(w, S);
  ok(J([first, again]) === J([['short', `short from ${k}`], ['', `short from ${k}`]]), 'who asks for a short tail: one read, and none for the next who asks for it', { first, again });
  ok(J([whole, then]) === J([['whole', 'whole from 0'], ['', 'whole from 0']]), 'who asks for a whole one has it read; it serves everybody from then on', { whole, then });
  const ANY = RED(STORE, 'serves-any', [['const serves = (entry, short) => !!entry && (short || !entry.short);', 'const serves = (entry) => !!entry;']]), b = file(talk(560)); await took(b, S, ANY);
  const any = await took(b, {}, ANY);
  ok(J(any) === J(['', `short from ${startOf(b.recs)}`]), 'RED (the short one serves anybody): a window that reads the conversation whole gets its newest part', any);
  // a whole one that was asked for before a line was folded onto the short one is taken all the same
  const wins = (of) => [of({ lookAt: 200, short: {} }, { lookAt: 100 }), of({ lookAt: 200 }, { lookAt: 100 }), of({ lookAt: 200, short: {} }, { lookAt: 100, short: {} }), of({ lookAt: 200, short: {} }, { lookAt: 100, mtimeMs: -1 })];
  const law = wins(SS.cachedCopyWins), LATE = wins(RED(STORE, 'by-the-look', [['(!(c.short && !entry.short) && c.lookAt', '(c.lookAt']]).cachedCopyWins);
  ok(J(law) === '[false,true,true,true]' && LATE[0] === true, 'a short one keeps no whole one out, though it was looked at later; a whole one, or a short one over a short one, does, and any over a read cut short; RED (by the look alone): the whole one is thrown away', { law, LATE });
  // the two asked for at once
  const both = async (of) => { const c = file(talk(560)), one = reader(c, of), two = reader(c, of); seen.length = 0; await Promise.all([one.rawAsync(S), two.rawAsync({})]); return [reads(), begins(c, two, of)]; };
  const once = await both(SS), JOINS = [['joins-the-file\'s', [['    if (w && w.short && !short) w = null;', '   ']]], ['joins-the-conversation\'s', [["own = opts && opts.short === true ? k + '\\u0000short' : k;", 'own = k;']]]], joined = [], BELT = ['this._askedWhole = anew || !(short || today || statusOnly);', 'this._askedWhole = anew;'];   // (whoever asks for the whole one is handed no short one as if it were it: taken out beside each cure here, or it reads the whole all the same)
  for (const [tag, edits] of JOINS) joined.push(await both(RED(STORE, tag, [...edits, BELT])));
  ok(J(once) === J(['short whole', 'whole from 0']), 'both asked for at one time: two reads, and the whole one is whole', once);
  ok(joined.every((x) => x[0] === 'short' && x[1].startsWith('short')), 'RED (one waits for the other\'s read): it gets the newest part, by either of the two places a read is joined', joined);
  // what a status asks is not said in it
  const mute = (recs, from) => recs.map((r, i) => (i >= from && r.type === 'assistant' ? { ...r, message: { ...r.message, usage: undefined } } : r));
  const other = (t) => spent(agent(t, 'msg_other', [{ type: 'fallback', from: { model: 'claude-y' } }, { type: 'text', text: 'another one served it' }]));
  const quiet = file(mute(talk(560), 100)), asks = file(talk(560, { 100: other })), two = [await took(quiet, S), await took(asks, S)];
  ok(J(two) === J([['short whole', 'whole from 0'], ['short whole', 'whole from 0']]), 'no word of what was used in it, or a turn above it that asked for another model: the whole tail, in the same turn of the line', two);
  const SAYS = RED(STORE, 'says-nothing', [['  if (r && r.entry && r.entry.short && !saysStatus(r.entry.messages, () => r.entry.short.asked)) r = await read({});\n', '']]);
  const status = async (c, of, opts) => { of.jsonlCacheClear(); const sm = reader(c, of); await sm.rawAsync(opts); const s = sm.chatStatus(); return J([s.model, s.lastUsage && s.lastUsage.input_tokens, s.lastAsked || null]); };
  const blind = [await took(quiet, S, SAYS), await took(asks, S, SAYS)];
  ok(blind.every((x) => x[0] === 'short'), 'RED (not asked): the newest part is the conversation, whatever its status', blind);
  const states = async (c) => [await status(c, SS, {}), await status(c, SS, S), await status(c, SAYS, S)], q = await states(quiet), a = await states(asks);
  ok(q[0] === q[1] && q[0] !== q[2] && a[0] === a[1] && a[0] !== a[2] && a[0].includes('claude-y'), 'its status is the whole one\'s; RED: it says no use where the conversation knows one, and not which model was asked for', { q, a });
  // read once, and once more whole
  const c = file(talk(560)), sm = reader(c); seen.length = 0; await sm.rawAsync(S); const was = begins(c, sm); await sm.rawAsync({}); const still = begins(c, sm); await sm.rawAsync({ anew: true });
  ok(J([was, still, begins(c, sm), reads()]) === J([`short from ${startOf(c.recs)}`, `short from ${startOf(c.recs)}`, 'whole from 0', 'short whole']), 'a reader keeps what it read, until it is told to read anew', [was, still, begins(c, sm), reads()]);
  const away = async (of) => { const d = file(talk(560)), one = reader(d, of); await one.rawAsync(S); const n = one.raw().length; return refusing(async () => { await one.rawAsync({ anew: true }); return [one.raw().length >= n, !!one.notLoaded]; }); };   // (what a tail's first message left above it is in it again: such a copy says no place in the file)
  const kept = await away(SS), enough = await away(RED(STORE, 'the-kept-one', [["session.host || '', this._askedWhole)) : [];", "session.host || '')) : [];"]]));   // stale-pins: kept — the red copy's own text
  ok(J([kept, enough]) === '[[true,true],[true,false]]', '…and where that read is refused, the newest part it kept is a history that is not loaded; RED (that part taken as ever): it is the history', { kept, enough });
});

const session = (more = {}) => { const w = { sid: `s-${uid()}`, conv: uid() }; return sessionOf(w, N, { mode: 'chat', ...more }); };
TRIM.wire({ activeSessions: LIVE, serverSetting: (k) => (k === 'history.openNewest' ? world.on : undefined) });

await section('§3 WHO MAY', async () => {
  const page = (caps) => new Map([[{ readyState: 1 }, { cols: 1, rows: 1, caps }]]), copy = (tag, from, to = '') => RED(SHORT, tag, [[from, to]]);
  const no = [
    ['a terminal', () => ({ mode: 'terminal' }), " || session.mode !== 'chat'"],
    ['one whose history is loaded', () => ({ _historyLoaded: true }), ' || session._historyLoaded === true'],
    ['a paired machine\'s', () => ({ host: 'h-1' }), ' || session.host || session._fileCheckpoints', ' || session._fileCheckpoints'],
    ['one whose rewind puts files back too, for it asks for the first record', () => ({ _fileCheckpoints: true }), ' || session._fileCheckpoints === true'],
    ['a page that has no word for it', () => ({ clients: page([]) }), ' && FLOOR.wordlessSince(session) === null'],
    ['one whose cards wear no record\'s name', () => ({ _normalizer: { constructor: { CARD_UUID: false } } }), ' && mm.constructor.CARD_UUID === true'],
  ];
  ok(LOAD.wants(session()) && LOAD.wants(session({ clients: page(WORD) })), 'a conversation of this machine, not loaded yet, with no page or one that knows the word');
  for (const [name, more, term, to] of no) { const M = copy(name.replace(/\W+/g, '-'), term, to); ok(LOAD.wants(session(more())) === false && M.wants(session(more())) === true, `${name}: whole, as ever; RED (not asked): short`); }
  const FREE = copy('no-switch', ' || whole.has(session) || !TRIM.opensNewest()', ' || whole.has(session)'), said1 = [LOAD.wants(session()), FREE.wants(session())]; world.on = false; const off = [LOAD.wants(session()), FREE.wants(session())]; world.on = true;
  TRIM.stop(); const ended = [LOAD.wants(session()), FREE.wants(session())]; TRIM.seams({}); const back = LOAD.wants(session());
  ok(J([said1, off, ended, back]) === '[[true,true],[false,true],[false,true],true]', 'the switch off, or the hub ends: whole; RED (not asked): short', { said1, off, ended, back });
  world.on = undefined; const shipped = [LOAD.wants(session()), TRIM.mayCut()]; world.on = true;
  ok(J(shipped) === '[true,false]', 'as shipped, with nothing said in the settings: short, and no card is let go for it', shipped);
  // one that was refused: its next load is a whole one, and ends that
  const few = (S) => { const s = session({ _residentStart: { short: true, byte: 9 } }), mm = s._normalizer, a = [S.may(s, mm), S.wants(s), S.owed(s)]; s._residentStart = { byte: 0 }; return [...a, S.may(s, mm), S.wants(s), S.owed(s)]; };
  const told = few(LOAD), deaf = few(copy('asks-again', ' || whole.has(session)'));
  ok(J(told) === '["turn",false,true,null,true,false]' && deaf[1] === true, 'refused: whole the next time, once; RED (not kept): short again, and refused again', { told, deaf });
});

// ── THE HUB's ATTACH over these conversations ──
const hub = (WSH = mod(SOCKET)) => {
  const open = hubOf(WSH, { setting: (k) => (k === 'history.openNewest' ? world.on : undefined) });
  return async (w, caps = WORD) => {
    const page = w.page = open(), said = () => page.frames.find((f) => (f.type === 'attached' || f.type === 'error') && f.sessionId === w.sid);
    await page.say({ type: 'attach', sessionId: w.sid, caps }); await until(said);
    return said() || {};
  };
};
const HUB = hub();
/** the hub over red copies: `edits` = of the short load's own file, `socket` = of the attach */
const RAN = (tag, edits, socket = []) => hub(RED(SOCKET, tag, [...(edits.length ? [["require('./server/short-load.js')", `require(${J(MUT.write(SHORT, changed(SHORT, edits, tag), tag, { esm: false }))})`]] : []), ...socket]));
/** a conversation opened: the answer, the tails read, its list, where that begins */
const opened = async (recs, { attach = HUB, session: more = {}, ring = [], caps = WORD, before = () => { }, on = true } = {}) => {
  const w = Array.isArray(recs) ? file(recs) : recs; world.on = on; SS.jsonlCacheClear();
  w.session = sessionOf(w, N, { mode: 'chat', buffer: ring.map((r) => `${J(r)}\n`).join(''), _normEpoch: 1000, ...more }); LIVE.set(w.sid, w.session); before(w);
  seen.length = 0; const f = await attach(w, caps), at = w.session._residentStart || {};
  world.on = true;
  return { w, f, reads: reads(), asks: seen.slice(), list: w.session._normalizer.messages, from: at.byte === undefined ? -1 : lineAt(w.recs, at.byte), short: at.short === true, loaded: w.session._historyLoaded === true && f.type === 'attached' && !f.historyNotLoaded && f.totalCount === w.session._normalizer.messages.length };
};
/** the list a conversion of all its records makes */
const wholeOf = async (w) => { const mm = N.createMessageManager('claude', w.sid, { threadId: w.conv }); await N.convertWithCards(mm, w.recs.map((r) => JSON.parse(J(r))), [], { artifacts: N.artifactDeriveOpts({ backend: 'claude', cwd: CWD }) }); return mm.messages; };

await section('§4 THE ATTACH', async () => {
  const recs = talk(560), a = await opened(recs), all = sigs(a.w, await wholeOf(a.w)), mine = sigs(a.w, a.list), k = startOf(recs);
  ok(a.loaded && a.reads === 'short' && a.short && a.from === k, 'one read, of its last 72 KiB, and that is the conversation\'s list: it begins at that part\'s first message', { reads: a.reads, from: a.from, k, f: a.f.type });
  ok(mine.length > 200 && mine.length < all.length && J(mine) === J(all.slice(-mine.length)), 'the very cards the list of the whole file ends with', { cards: mine.length, of: all.length });
  const st = a.w.session._residentStart; ok(a.f.inList === `${st.ino}.${st.byte}.s`, 'its answer says the name of that list, which the page brings back with each ask by position (主开发 r19488)', { said: a.f.inList, byte: st.byte });
  const pages = await upward(a.w, a.from, 90), above = pages.flatMap((p) => sigs(a.w, p.messages));
  ok(J([...above, ...mine]) === J(all), 'the older pages bring the others, by their lines, down to the first of the list: none twice, none missing', { pages: pages.length, above: above.length, first: [...above, ...mine].findIndex((x, i) => x !== all[i]) });
  const b = await opened(recs, { on: false });
  ok(b.reads === 'whole' && J(a.f.chatStatus) === J(b.f.chatStatus) && !!a.f.chatStatus && !!a.f.chatStatus.lastUsage, 'its status is what the whole load says', { short: a.f.chatStatus, whole: b.f.chatStatus });
  // its kept facts begin where its list does (src/server/memory-enforce.js floorOf)
  const floor = ENF.floorOf(LIVE, a.w.conv), none = ENF.floorOf(LIVE, b.w.conv), RF = RED('src/server/memory-enforce.js', 'no-floor', [['s._historyFloor || (s._residentStart && s._residentStart.short === true) ? s._residentStart', 's._historyFloor ? s._residentStart']]);   // stale-pins: kept — the red copy's own text
  ok(!!floor && floor.byte === bytesTo(recs, k) && none === null && RF.floorOf(LIVE, a.w.conv) === null, 'what is kept of its reading for a status may begin there too; of the whole load, nowhere; RED (only a cut list asked): nowhere', { floor, none });
  // exactly at the bound, and one byte past it
  const to = (size) => { const r = talk(400), more = size - sizeOf(r); r.at(-1).message.content[0].text += 'x'.repeat(more); return r; }, edge = [await opened(to(OVER)), await opened(to(OVER + 1))].map((x) => [x.w.st.size - OVER, x.loaded, x.short, x.from > 0]);
  ok(J(edge) === '[[0,true,false,false],[1,true,true,true]]', 'a file of exactly the bound is read whole, one of a byte more is read short', edge);
  // A MESSAGE HANDED TO A PROGRAM THAT DIED, sent before the first record that was read: that part cannot say whether the transcript has it. It is not drawn there as one that never arrived (its «Send again» would begin a turn): the conversation is loaded whole, which says it
  const HR = mod('src/handed-records.js'), given = (r, id) => ({ msgId: id, state: 'undelivered', at: Date.parse(r.timestamp), copy: J({ type: 'user', msgId: id, _fromWebui: true, webui_copy: true, cliUuid: r.uuid, timestamp: r.timestamp, message: r.message }) });
  const handedTo = async (on) => { const r = talk(560), lost = typed(when(500) + 1000, 'and the far buoy?'), w = file(r); fs.writeFileSync(path.join(BUF, HR.DIRNAME, `${w.conv}.json`), J({ frames: [given(r[20], 'w-had'), given(lost, 'w-lost')] })); await HR.warm([w.conv], { dir: BUF }); const x = await opened(w, { on }); return x.list.filter((m) => /far buoy|question 20"/.test(J(m.content))).map((m) => (/far buoy/.test(J(m.content)) ? 'lost' : m.uuid === r[20].uuid ? 'had' : 'had, once more')); };
  const kept3 = await handedTo(true), whole3 = await handedTo(false), own = SS.SessionMessages.prototype._drawHanded; let twice3 = null;
  SS.SessionMessages.prototype._drawHanded = RED(STORE, 'of-before-it-too', [['if (lead && lead.entry.short) {', 'if (false) {']]).SessionMessages.prototype._drawHanded;
  try { twice3 = await handedTo(true); } finally { SS.SessionMessages.prototype._drawHanded = own; }
  ok(J(kept3) === '["had","lost"]' && J(whole3) === J(kept3) && J(twice3) === '["had, once more","lost"]', 'one the transcript has above what was read is not drawn as undelivered, with the switch on as with it off; one of the list\'s own time is; RED (not asked): what the agent had stands there as never delivered', { kept3, whole3, twice3 });
  // …and one that the transcript has nowhere stands in the list with its buttons; as long as it does each load is a whole one, and once the person ended it one may be short again
  const frames = async (w, list) => { fs.writeFileSync(path.join(BUF, HR.DIRNAME, `${w.conv}.json`), J({ frames: list })); await HR.warm([w.conv], { dir: BUF }); }, far = given(typed(when(20) + 1000, 'and the far buoy?'), 'w-before');
  const free = (s, S = LOAD) => { s._historyLoaded = false; const yes = S.wants(s); s._historyLoaded = true; return yes; }, drawnAs = (w, id) => (w.session._normalizer.undeliveredOf(id) || { state: null }).state;
  const w4 = file(talk(560)); await frames(w4, [far]); const x4 = await opened(w4), at4 = x4.list.findIndex((m) => /far buoy/.test(J(m.content))), one4 = x4.list.filter((m) => /far buoy/.test(J(m.content))).length, stands4 = free(w4.session);
  ok(x4.reads === 'short whole' && one4 === 1 && at4 > 0 && x4.list[at4 - 1].srcLine < 25 && drawnAs(w4, 'w-before') === 'undelivered' && stands4 === false, 'one that never arrived, sent before what was read: the conversation is loaded whole and it stands there, at its place, once, as not delivered; while it does no load is short', { reads: x4.reads, one4, at4, state: drawnAs(w4, 'w-before'), stands4 });
  // …and one that the whole load finds in the transcript has no card, so nobody could end it: it holds up no other load
  const w5 = file(talk(560)); await frames(w5, [given(w5.recs[20], 'w-had')]); const x5 = await opened(w5), had5 = [x5.reads, drawnAs(w5, 'w-had'), free(w5.session)]; w5.session._historyLoaded = false; SS.jsonlCacheClear(); seen.length = 0;
  const f5 = await HUB(w5), then5 = [f5.type, new Set(reads().split(' ')).has('whole'), w5.session._residentStart.short === true, drawnAs(w5, 'w-had')];
  ok(J([had5, then5]) === '[["short whole",null,true],["attached",false,true,null]]', 'one the whole load found in the transcript: the next load is short again, and it is not drawn as undelivered there either', { had5, then5 });
  /** the same judged without a hub, over the lists that were loaded: the word of the part that was read, the whole load's behind it, may the next one be short; and once the message is ended */
  const judge4 = async (S, w, id) => {
    await frames(w, [{ ...far, msgId: id }]); const s = sessionOf({ sid: `s-${uid()}`, conv: w.conv }, N, { mode: 'chat', _residentStart: { short: true, byte: 9, unsaid: { ids: [id], dir: BUF } } }), mm = w.session._normalizer, word = [S.may(s, mm)];
    s._residentStart = { byte: 0 }; word.push(S.may(s, mm), free(s, S)); s._residentStart = { short: true, byte: 9, unsaid: { ids: [id], dir: BUF } }; word.push(S.may(s, mm)); await frames(w, [{ ...far, msgId: id, state: 'dismissed' }]); s._residentStart = { byte: 0 }; S.may(s, mm); return [...word, free(s, S)];
  };
  const by4 = async (S) => [await judge4(S, w4, 'w-before'), await judge4(S, w5, 'w-had')], less = (tag, from, to = '') => RED(SHORT, tag, [[from, to]]);
  const mine4 = await by4(LOAD), deaf4 = await by4(less('lost-not-asked', "return unsaid && notFound(session, unsaid).length ? 'lost' : null;", 'return null;')), loose4 = await by4(less('lost-not-kept', ' && !stillLost(session)')), blind4 = await by4(less('found-not-kept', '  if (!stamp || stamp.short !== true) lookedFor(session, mm);\n'));
  ok(J(mine4) === '[["lost",null,false,"lost",true],["lost",null,true,null,true]]', 'by its words: refused, then whole; short again once the person ended it, or where the transcript had it', mine4);
  ok(deaf4[0][0] === null && loose4[0][2] === true && blind4[1][2] === false && blind4[1][3] === 'lost', 'RED, each alone: not asked of the part that was read (it stands nowhere, and nobody can send it again); not kept (that part is read each time, and refused); not remembered as found (each load is a whole one, for a message that nobody sees)', { deaf4, loose4, blind4 });
  const old = await opened(recs, { caps: [] }), small = await opened(talk(380));
  ok(old.loaded && old.reads === 'whole' && old.from === 0 && small.loaded && small.reads === 'short' && !small.short && small.from === 0, 'a page that has no word for such a list has it whole; a file no longer than the bound is read whole, once', { old: [old.reads, old.from], small: [small.reads, small.short, small.from] });
});

await section('§5 WHAT STANDS ABOVE THE LIST THAT HAS TO BE IN IT', async () => {
  const CALL = 'toolu_helper', HELPER = 'a1f00000000000001', at = (recs, i, more) => [...recs.slice(0, i), ...more, ...recs.slice(i)];
  const pairs = (n, from) => Array.from({ length: n }, (_, i) => [spent(call(when(from + 2 * i), `msg_p${i}`, `toolu_p${i}`)), result(when(from + 2 * i + 1), `toolu_p${i}`)]).flat();
  const helper = () => at(talk(560), 20, [spent(agent(when(19) + 20000, 'msg_helper', [{ type: 'tool_use', id: CALL, name: 'Agent', input: { description: 'count the boats', prompt: 'count them', run_in_background: true } }])), { ...result(when(19) + 30000, CALL) }]);
  const ask = { type: 'control_request', request_id: 'rq-1', request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: 'ls' }, tool_use_id: 'toolu_inner', agent_id: HELPER } };
  const start = (more) => ({ _taskRecords: { [CALL]: { started: { type: 'system', subtype: 'task_started', task_id: HELPER, tool_use_id: CALL, task_type: 'local_agent', description: 'count the boats', ...more }, at: when(20) } } });
  const lists = { type: 'system', subtype: 'background_tasks_changed', uuid: uid(), tasks: [{ task_id: HELPER, task_type: 'local_agent', description: 'count the boats' }] };
  const over = { _taskRecords: { [CALL]: { ...start({ is_backgrounded: true })._taskRecords[CALL], notification: { type: 'system', subtype: 'task_notification', task_id: HELPER, tool_use_id: CALL, status: 'completed' } } } };
  const scenes = {
    'the last turn begins above it': [() => [...talk(200), typed(when(200), 'count every boat'), ...pairs(170, 201)], {}, "  if (TRIM.lastTurn(list) === 0) return 'turn';\n"],
    'fewer than a hundred cards in it': [() => [...talk(400), typed(when(400), 'the log'), spent(call(when(401), 'msg_log', 'toolu_log')), { ...result(when(402), 'toolu_log'), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_log', content: 'a line of the log\n'.repeat(3300) }] } }, typed(when(403), 'and now'), spent(said(when(404), 'msg_end', 'here it is'))], {}, "  if (list.length < FLOOR.STAY_MIN) return 'few';\n"],
    'a question that waits, of a helper whose card is above it': [helper, { ring: [ask] }, "  if (mm.asksWithNoCard()) return 'ask';\n"],
    'a helper that runs, its card above it': [helper, { session: start({ is_backgrounded: true }) }, ['...running(session).filter(([call, task]) => !mm._taskMsgFor(call, task)).map(([, task]) => task), ', '']],
    'one that the program itself lists as running, and no record of the hub names': [helper, { ring: [lists] }, [', ...listed(session, mm).filter((task) => !mm._taskMsgFor(null, task))', '']],
  };
  for (const [name, [make, more, line]] of Object.entries(scenes)) {
    const x = await opened(make(), more), full = sigs(x.w, await wholeOf(x.w));
    ok(x.w.st.size > OVER && x.w.st.size < TAIL && x.loaded && x.reads === 'short whole' && !x.short && x.from === 0 && J(sigs(x.w, x.list)) === J(full), `${name}: read once more, whole, and that is the list`, { size: x.w.st.size, reads: x.reads, from: x.from, cards: x.list.length, of: full.length });
    const red = await opened(x.w.recs, { ...more, attach: RAN(name.replace(/\W+/g, '-'), [Array.isArray(line) ? line : [line, '']]) });
    ok(red.loaded && red.reads === 'short' && red.short, `RED (${name}, not asked): its newest part is the list`, { reads: red.reads, from: red.from, cards: red.list.length });
  }
  // what is no reason: a helper that has ended (also where the program's list, said before that, names it still), or one that never ran in the background
  const ended = await opened(helper(), { session: over }), spoken = await opened(helper(), { session: over, ring: [lists] }), here = await opened(helper(), { session: start({ is_backgrounded: false }) }), half = await opened(helper(), { session: { _taskRecords: { [CALL]: { progress: { type: 'system', subtype: 'task_progress', task_id: HELPER, tool_use_id: CALL }, at: when(21) } } } });
  ok([ended, spoken, here].every((x) => x.short && x.reads === 'short'), 'a helper that has ended, or that its turn waited for, holds nothing up there', [ended, spoken, here].map((x) => x.reads));
  ok(!half.short && half.reads === 'short whole', '…and one whose start the hub let go of, that said a word since, runs', half.reads);
  // a question of the conversation's own, whose call is above the list
  const own = LOAD.above(session(), Object.assign(N.createMessageManager('claude', 'own'), { messages: ended.list, _askStash: new Map([['toolu_x', {}]]) }));
  ok(own === 'ask', 'a question of its own whose call is not in it: the same word', own);
  // NOTHING THAT IS HANDED OVER ONCE WAS SPENT on the list that is nobody's: another agent's message, held for the first window; and what the program says while the whole tail is read
  const [turn] = scenes['the last turn begins above it'], [small] = scenes['fewer than a hundred cards in it'], words = (x) => x.list.filter((m) => J(m.content).includes('the tide is in')).length, news = (x) => x.list.filter((m) => J(m.content).includes('one boat more')).length;
  const held = { before: (w) => { N.feedPeerCard(w.session, { fromName: 'Ada', text: 'the tide is in', recorded: 'the tide is in' }); } };
  const kept = await opened(small(), held);
  const SPENDS = MUT.write('src/normalizers.js', changed('src/normalizers.js', [['      if (may && !notLoaded && may(session, mm)) { holdQueued(session); return; }', '     '], ['      if (!notLoaded) session._historyLoaded = true;', '      if (may && !notLoaded && may(session, mm)) return; if (!notLoaded) session._historyLoaded = true;']], 'spends'), 'spends', { esm: false });
  const lost = await opened(small(), { ...held, attach: RAN('spends', [], [["= require('./normalizers');", `= require(${J(SPENDS)});`]]) });
  ok(kept.reads === 'short whole' && words(kept) === 1 && lost.reads === 'short whole' && words(lost) === 0, 'a card held for the first window stands in the list that is answered, once; RED (asked behind all that is laid on a list): it went with the other one', { kept: words(kept), lost: words(lost), read: lost.reads });
  // …and one that comes WHILE that part is drawn: it stands in the queue of that draw alone (round 917)
  const during = async (attach) => { const may = LOAD.may; let told = false; LOAD.may = (s, mm) => { if (!told) { told = true; N.feedPeerCard(s, { fromName: 'Ada', text: 'the tide is in', recorded: 'the tide is in' }); } return may(s, mm); }; try { return await opened(small(), { attach }); } finally { LOAD.may = may; } };
  const NORM = (tag, edits) => RAN(tag, [], [["= require('./normalizers');", `= require(${J(MUT.write('src/normalizers.js', changed('src/normalizers.js', edits, tag), tag, { esm: false }))});`]]);
  const came = await during(HUB), gone = await during(NORM('gone-with-the-draw', [[' { holdQueued(session); return; }', ' return;']]));
  ok(came.loaded && came.reads === 'short whole' && words(came) === 1 && !came.w.session._heldPeerCards && gone.loaded && words(gone) === 0, 'another agent\'s message that comes while the refused part is drawn stands in the list that is answered, once; RED (left in that draw\'s queue): nowhere', { came: words(came), gone: words(gone) });
  const late = { ...spent(said(when(600), 'msg_late', 'one boat more')) };
  const between = async (attach) => { let w = null; world.hold = async (q) => { if (q.short || !w) return; const s = w.session; s.buffer += `${J(late)}\n`; N.feedLive(s, late); }; try { return await opened(turn(), { attach, before: (x) => { w = x; } }); } finally { world.hold = null; } };
  const live = await between(HUB);
  ok(live.loaded && live.reads === 'short whole' && news(live) === 1, 'what the program says while the whole tail is read stands in the list, once', { reads: live.reads, n: news(live) });
  // the second read is a new one, and it comes
  const same = await opened(turn(), { attach: RAN('the-same-records', [], [[', anew: true, wanted: () =>', ', wanted: () =>']]) }), alone = await opened(turn(), { attach: RAN('once', [], [['if (draws && !anew && !session._historyLoaded && SHORT.owed(session)) {', 'if (false) {']]) });
  ok(!same.loaded && same.reads === 'short' && !alone.loaded && alone.reads === 'short', 'RED: the same records drawn once more, or no second load at all: the window is answered with no list', { same: [same.reads, same.f.type], alone: [alone.reads, alone.f.type] });
  // another page's history is being drawn when that read is home: what was said until it stood is in the file's records, or in the program's output, once this one reads them again
  const other = async (attach) => { let w = null; world.hold = async (q) => { if (q.short || !w) return; const s = w.session; world.hold = null; s._rebuildPromise = { then(go) { s._rebuildPromise = null; s.buffer += `${J(late)}\n`; go(); } }; }; try { return await opened(turn(), { attach, before: (x) => { w = x; } }); } finally { world.hold = null; } };
  const joined = await other(HUB), once = await other(RAN('read-once', [], [['if (!session._rebuildPromise && !sm.readOfAnother?.()) break;', 'if (!session._rebuildPromise && !sm.readOfAnother?.()) break; j = 8;']]));
  ok(joined.loaded && joined.from === 0 && news(joined) === 1 && once.loaded && news(once) === 0, 'another page\'s history was being drawn: read again behind it, and what was said meanwhile stands in the list; RED (read once): it does not', { joined: [joined.reads, joined.from, news(joined)], once: [once.reads, news(once)] });
  // that read is refused: the window is told so, over what is kept, and the next one that opens has the conversation whole
  const refused = await refusing(() => opened(turn())), held2 = [refused.f.type, !!refused.f.historyNotLoaded, refused.w.session._historyLoaded === true, refused.list.length > 0], next = await HUB(refused.w), at2 = refused.w.session._residentStart || {};
  ok(refused.reads.startsWith('short whole') && J(held2) === '["attached",true,false,true]' && next.type === 'attached' && !next.historyNotLoaded && refused.w.session._historyLoaded === true && at2.byte === 0 && next.totalCount === refused.w.session._normalizer.messages.length, 'the whole tail cannot be read: the window says that its history is not loaded, over the newest part of it; the next one that opens has it whole', { reads: refused.reads, held2, next: [next.type, next.historyNotLoaded || null, next.totalCount], byte: at2.byte });
  const NAMES = /^\d+\.\d+k\.s$/, unnamed = await refusing(() => opened(turn(), { attach: RAN('kept-unnamed', [], [['session._historyLoaded ? session._residentStart : session._normalizer && session._normalizer.heldStart', 'session._historyLoaded ? session._residentStart : null']]) }));
  ok(NAMES.test(refused.f.inList) && next.inList === `${at2.ino}.0` && unnamed.f.type === 'attached' && !!unnamed.f.historyNotLoaded && unnamed.f.inList === undefined, 'that part is a list with a name of its own, so an ask by position in it is never one of the whole tail\'s once that is read; RED (no name): nobody could tell', { kept: refused.f.inList, next: next.inList, red: unnamed.f.inList });
  // …and while it cannot be read, that part, looked at and refused, is nobody's history: not for the page's own small question, and the next window does not draw it again
  const COUNTS = ['function may(session, mm) {\n', 'function may(session, mm) {\n  session.__drawn = (session.__drawn || 0) + 1;\n'], GOOD = RAN('counts', [COUNTS]);
  const away = (attach) => refusing(async () => { const x = await opened(turn(), { attach }), { page } = x.w; page.frames.length = 0; page.say({ type: 'history-ask', sessionId: x.w.sid }); const word = await until(() => page.frames.find((f) => /^history-/.test(f.type))), f = await attach(x.w); return [word.type, f.type, !!f.historyNotLoaded, x.w.session.__drawn]; });
  // (a reader hands nobody a short part as if it were the whole one, whatever its asker forgot: that belt is off for these reds, each of which is an asker that forgets)
  // — but one that was told to read anew still knows it: that word is what the reds take from an asker
  const beltless = async (f) => { const P = SS.SessionMessages.prototype, raw = P.rawAsync; P.rawAsync = function (o = {}) { this.__anew = o.anew === true; return raw.call(this, o); }; Object.defineProperty(P, '_askedWhole', { configurable: true, get() { return this.__anew === true; }, set() { } }); try { return await f(); } finally { P.rawAsync = raw; delete P._askedWhole; } };
  const kept2 = await away(GOOD), taken = await beltless(() => away(RAN('counts-asked', [COUNTS], [[', anew: !!live && SHORT.owed(live), short:', ', short:']]))), drawn = await beltless(() => away(RAN('counts-drawn', [COUNTS], [['short: asShort && !anew, anew, wanted', 'short: asShort, wanted']])));
  ok(J(kept2) === '["history-not-loaded","attached",true,1]' && taken[0] === 'history-ready' && drawn[3] === 2, 'while it cannot be read, the part that was refused is no history: the page\'s small question is told so, and the next window does not draw it again; RED, each alone: «ready»; drawn once more', { kept2, taken, drawn });
  // a page that may have no such list, over a short copy that is kept, while the reader takes nothing: that copy is no answer either
  const wordless = (attach) => refusing(async () => { const x = await opened(turn(), { caps: [], attach: async (w, caps) => { await SS.warmSessionJsonlAsync(w.conv, CWD, { short: true }); return attach(w, caps); } }); return [x.reads.split(' ')[0], x.f.type, !!x.f.historyNotLoaded, x.w.session._historyLoaded === true]; });
  const said3 = await wordless(HUB), mute = await beltless(() => wordless(RAN('its-own-word-alone', [], [['if (draws && !anew && !session._historyLoaded', 'if (draws && asShort && !session._historyLoaded']])));
  ok(J(said3) === '["short","attached",true,false]' && J(mute) === '["short","attached",false,false]', 'a short copy is kept, the whole one cannot be read, and the page asked for the whole one: «not loaded» is said; RED (only where this attach asked for the short one): the part that was refused, and no word', { said3, mute });
  // the load line lets one window of a conversation read, and the others wait for its list; with the line off (its rollback, VIBESPACE_LOAD_LINE) all three read at one time
  const LINE = mod('src/server/load-line.js'), three = async (attach, line) => { LINE.setLoadLineBound(line); try { const x = await opened(turn(), { attach: async (w, caps) => (await Promise.all([attach(w, caps), attach(w, caps), attach(w, caps)])).at(-1) }); return [x.loaded, x.from, x.w.session.__drawn]; } finally { LINE.setLoadLineBound(null); } };
  const lined = await three(GOOD, null), pages3 = await three(GOOD, Infinity);
  ok(J([lined, pages3]) === '[[true,0,2],[true,0,2]]', 'three windows at once, with the load line and without it: its newest part is drawn once, then the whole', { lined, pages3 });
  // …and a window that had read that part already when another one's drawing refused it (the line off; a drawing of many turns of the loop, stood in for here: joined once before this window reads, and refusing behind its read)
  const behind = async (attach) => { const may = LOAD.may; let n = 0, drawn = 0; LOAD.may = (s, mm) => { drawn++; return may(s, mm); };
    const before = ({ session: s }) => { s._rebuildPromise = { then(go) { if (n++) { s._rebuildPromise = null; s._residentStart = { short: true, byte: 9 }; may(s, s._normalizer); } go(); } }; };
    try { const x = await opened(turn(), { attach, before }); return [x.loaded, x.from, x.reads, drawn]; } finally { LOAD.may = may; } };
  const passed = await behind(HUB), again = await behind(RAN('draws-again', [], [[' && !(asShort && !anew && SHORT.owed(session))) await rebuildHistory(', ') await rebuildHistory(']]));
  ok(J([passed, again]) === '[[true,0,"short whole",1],[true,0,"short whole",2]]', 'a window that had read that part when another one\'s drawing refused it draws the whole alone; RED (not asked): that part first', { passed, again });
  // THE REFUSAL ENDS WITH THE WHOLE LIST: the page's small question reads what is kept again
  const NEVER = RAN('owed-for-good', [], [['if (SHORT.owed(session) && !session._historyLoaded && !settleSaid) await rebuildHistory(session, data.sessionId, sm.raw(), { ...read(), may: SHORT.may });', 'if (SHORT.owed(session) && !session._historyLoaded && !settleSaid) await rebuildHistory(session, data.sessionId, sm.raw(), read());']]), ends2 = [await opened(turn()), await opened(turn(), { attach: NEVER })].map((x) => [x.loaded, x.from, LOAD.owed(x.w.session)]);
  ok(J(ends2) === '[[true,0,false],[true,0,true]]', 'once the whole list stands no whole load is owed; RED (its drawing not asked): owed for good', ends2);
  // A HELPER THAT RUNS ON: the next load of that conversation (its list was let go of meanwhile) does not read the short part to throw it away; one that has ended is asked anew
  const again2 = async (attach) => { const x = await opened(helper(), { attach, session: start({ is_backgrounded: true }) }), s = x.w.session, load = async () => { s._historyLoaded = false; SS.jsonlCacheClear(); seen.length = 0; await attach(x.w); return [...new Set(reads().split(' '))].join(' '); };   // which tails, each once
    const runs = await load(); s._taskRecords = over._taskRecords; const ended2 = await load(); return [x.reads, runs, ended2]; };
  const days = await again2(HUB), pays = await again2(RAN('each-load-pays', [[' && !stillRuns(session, mm)', '']]));
  ok(J(days) === '["short whole","whole","short"]' && pays[1] === 'short whole', 'a helper that runs on above it: read whole at once the next time, and short again once it has ended; RED (not kept): the short part first, at every load', { days, pays });
  // A LIST THAT BEGINS INSIDE A STRETCH ITS FILE HOLDS TWICE, as a program of before wrote one behind a compaction: the part from above its begin stands among its own cards
  const B = (t) => ({ parentUuid: null, isSidechain: false, type: 'system', subtype: 'compact_boundary', uuid: uid(), ...stampOf(t), content: 'Conversation compacted', isMeta: false, level: 'info', userType: 'external', cwd: CWD, sessionId: 'f2000000-0000-4000-9000-00000000c0de', version: '2.1.354', compactMetadata: { trigger: 'auto', preTokens: 1000 } }), SUM = (t) => ({ ...typed(t, 'This session is being continued from a previous conversation that ran out of context.'), isCompactSummary: true, isVisibleInTranscriptOnly: true });
  const shift = (recs, minutes) => recs.map((r) => ({ ...r, ...stampOf(Date.parse(r.timestamp) + minutes * MIN) })), twice = () => { const a = talk(330); return [...a, B(when(400)), SUM(when(400)), ...a.slice(150), ...shift(talk(40), 500)]; };
  const two = twice(), at2nd = startOf(two), folded = await opened(two), PART = RAN('twice-unasked', [["  if (parted(list)) return 'twice';\n", '']]), mixed = await opened(two, { attach: PART });
  ok(at2nd > 150 && at2nd < 330 && folded.loaded && folded.reads === 'short whole' && folded.from === 0 && !folded.list.some((m) => m.saidAbove) && mixed.reads === 'short' && mixed.list.some((m) => m.saidAbove), 'its newest part begins inside a stretch the file holds twice: read whole; RED (not asked): cards of before its begin stand among its own', { begins: at2nd, reads: folded.reads, red: [mixed.reads, mixed.list.filter((m) => m.saidAbove).length] });
  // A COMPACTION in that part, or right above it, is no reason; and its summary opens no turn: one that began above it is still not in the list
  const cards = async (recs) => { const x = await opened(recs), all = sigs(x.w, await wholeOf(x.w)), mine = sigs(x.w, x.list); return [x.reads, x.short, J(mine) === J(all.slice(-mine.length))]; };
  const plain = talk(560), k = startOf(plain), put = (i) => at(plain, i, [B(when(i - 1) + 30000), SUM(when(i - 1) + 30000)]), inside = await cards(put(480)), above2 = put(k), edge = startOf(above2), outside = await cards(at(plain, edge - 2, above2.slice(k, k + 2)));
  const long2 = await opened([...talk(200), typed(when(200), 'count every boat'), ...pairs(120, 201), B(when(450)), SUM(when(450)), ...pairs(60, 451)]);
  ok(J([inside, outside]) === '[["short",true,true],["short",true,true]]' && long2.reads === 'short whole' && long2.from === 0, 'a compaction inside its newest part, or just above that: the very cards the whole list ends with; and the compaction\'s summary is no begin of a turn', { inside, outside, turn: long2.reads });
  const blind = await opened(turn(), { attach: RAN('unasked', [], [['if (!session._historyLoaded && !settleSaid && !(asShort && !anew && SHORT.owed(session))) await rebuildHistory(session, data.sessionId, sm.raw(), { ...read(), may: SHORT.may });', 'if (!session._historyLoaded && !settleSaid) await rebuildHistory(session, data.sessionId, sm.raw(), read());']]) });
  ok(blind.loaded && blind.short && blind.reads === 'short', 'RED (the drawn list not asked about at all): a turn that began above it has lost its beginning', { reads: blind.reads, from: blind.from });
});

await section('§6 THE SWITCH OFF', async () => {
  const recs = talk(560), off = await opened(recs, { on: false }), keys = [...new Set(off.asks.flatMap((q) => Object.keys(q)))].sort();
  ok(off.loaded && off.reads === 'whole' && off.from === 0 && !off.short && !keys.includes('short'), 'one read, of today\'s tail, and no word of another in what the worker is asked', { reads: off.reads, keys });
  const FREE = RAN('switch-unread', [['|| whole.has(session) || !TRIM.opensNewest()', '|| whole.has(session)']]), red = await opened(recs, { on: false, attach: FREE });
  ok(red.reads === 'short' && red.short, 'RED (the switch not asked): the newest part alone', { reads: red.reads });
});

await section('§7 AS FAR BACK AS WITH THE SWITCH OFF', async () => {
  const RQ = mod('src/server/rewind-requests.js'), TS = mod('src/transcript-service.js'), SERVICE = 'src/transcript-service.js', LOG = 'a line of the log\n'.repeat(40);
  const SHAPES = {
    'talk alone': (i) => (i % 2 ? spent(said(when(i), `msg_t${i}`, `answer ${i}`)) : typed(when(i), `question ${i}`)),
    'tool calls': (i) => [() => typed(when(i), `question ${i}`), () => spent(call(when(i), `msg_t${i}`, `toolu_t${i}`)), () => ({ ...result(when(i), `toolu_t${i - 1}`), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `toolu_t${i - 1}`, content: LOG }] } }), () => spent(said(when(i), `msg_t${i}`, `answer ${i}`))][i % 4](),
  };
  const typedOne = (r) => r.type === 'user' && typeof r.message.content === 'string';
  /** a conversation of this shape and exactly so many bytes: whole turns, its last answer the longer for the rest */
  const sized = (make, size) => { const recs = []; let at = 0, end = 0; for (let i = 0; ; i++) { const r = make(i); if (typedOne(r)) { if (at > size - 4 * KB) break; end = at; } recs.push(r); at += Buffer.byteLength(J(r)) + 1; } recs.at(-1).message.content[0].text += 'x'.repeat(size - at); return recs; };
  const people = (w) => w.recs.flatMap((r, line) => (typedOne(r) ? [line] : [])), idOf = (w, line) => `${w.sid}:u:${w.recs[line].uuid}`;
  /** the first message a person can go back to, and whether each of twenty behind it is one too */
  const reach = (w) => {
    const all = people(w); w.session.pty = { write() { } };
    const may = (line) => RQ.requestRewind({ session: w.session, msgId: idOf(w, line), lastSeenUuid: w.recs[all.at(-1)].uuid, by: { kind: 'human' }, dryRun: true }).ok === true, at = all.findIndex(may), rest = all.slice(at);
    return { from: at < 0 ? Infinity : all[at], each: at >= 0 && rest.filter((_, i) => i % Math.ceil(rest.length / 20) === 0).every(may) };
  };
  /** the window's answer is out: the walk goes behind it, and the rows come → their word. `no` = what the walk of the whole file says to who asks for all of them (null: it has them); `M` = a copy of the reader, in this process */
  const brought = async (w, no, S = LOAD, M = null) => {
    const mm = w.session._normalizer; world.walks = (payload, opts) => (no && payload.q.kind === 'rows' && payload.q.near !== true ? Promise.resolve(no) : M ? Promise.resolve().then(() => M.transcriptConvert(payload.fp, payload.backend, payload.q)) : low.call('convert', payload, opts));
    try { await S.walkFor(w.session, { prefix: w.sid, conv: w.conv }, (rows) => TS.attachWalk({ conv: w.conv, cwd: CWD, prefix: w.sid, seen: true, stamp: w.session._residentStart, fp: w.fp, rows })); return await S.onWay(mm); } finally { world.walks = null; }
  };
  const ALONE = [["return short && (word === 'over-budget' || word === 'crowded') ? inNearLine(() => portions({ near: true })) : word;", 'return word;']], GIVEN_UP = RED(SHORT, 'all-or-none', [["require('../transcript-service.js').rowsAbove", `require(${J(MUT.write(SERVICE, changed(SERVICE, ALONE, 'all-or-none'), 'all-or-none', { esm: false }))}).rowsAbove`]]);
  const NO = [{ overBudget: true }, { crowded: true }], WHOLE = TAIL + 2 * KB, got = [], keep = {};
  for (const [name, make] of Object.entries(SHAPES)) for (const [i, size] of [OVER + 1, WHOLE, WHOLE + 1, 2 * TAIL].entries()) {
    const recs = sized(make, size), was = reach((await opened(recs, { on: false })).w), x = await opened(recs), before = reach(x.w), word = await brought(x.w, NO[i % 2]), now = reach(x.w);
    got.push({ name, size: x.w.st.size - size, short: x.short, word, was: was.from, before: before.from, now: now.from, ok: x.w.st.size === size && x.short && word === 'home' && was.each && now.each && before.from > was.from && now.from <= was.from });
    if (i === 3) keep[name] = { recs, was, w: x.w };
  }
  ok(got.length === 8 && got.every((x) => x.ok) && got.filter((x) => x.was === 0).length === 4, 'a file just past the short load\'s bound, one that a whole load reads whole, one of a byte more, one twice as long; the rows of all that stands above the list find no room: whatever can be gone back to with the switch off can be with it', got);
  const { recs, was, w } = keep['talk alone'], lost = [];
  for (const no of NO) { const x = await opened(recs), word = await brought(x.w, no, GIVEN_UP); lost.push([word, reach(x.w).from > was.from]); }
  ok(J(lost) === '[["over-budget",true],["crowded",true]]', 'RED (all of them or none, as it was): nothing above the list can be gone back to', lost);
  // they are the last of the rows that all of them are, word for word; and all of them, where they find room
  const all = await opened(recs), told = []; all.w.session._normalizer.onOp((op) => told.push(op)); const word = await brought(all.w, null), rowsOf = (x) => plain(x.session._normalizer._leftRows), every = rowsOf(all.w), newest = rowsOf(w);
  ok(word === 'home' && reach(all.w).from === 0 && newest.length > 200 && newest.length < every.length && J(newest) === J(every.slice(-newest.length)) && !told.some((op) => op.op === 'meta'), 'they are the last of all the rows, word for word; where all find room all come, and nobody is told anything', { all: every.length, newest: newest.length, first: newest[0] && newest[0].line });
  // a page that was drawn meanwhile: the button of a message that has no row now goes
  const drawn = async (S) => { const x = await opened(recs), ops = [], mm = x.w.session._normalizer; mm.onOp((op) => ops.push(op)); const lines = people(x.w).filter((l) => l < x.from); for (const l of lines) S.due(mm, { id: idOf(x.w, l), uuid: x.w.recs[l].uuid }); await brought(x.w, NO[0], S); const from = reach(x.w).from, far = ops.filter((o) => o.op === 'meta' && o.subtype === 'compacted-away').flatMap((o) => [o.data.ids.length, ...(o.data.far || [])]); return { n: far.length, right: J(far) === J([0, ...lines.filter((l) => l < from).map((l) => idOf(x.w, l))]) }; };
  const says = await drawn(LOAD), mute = await drawn(RED(SHORT, 'not-told', [['if (i === undefined) far.push(id); else if (i < rows.base', 'if (i !== undefined && i < rows.base']]));
  ok(says.right && says.n > 100 && mute.n === 0, 'the pages are told by name which of the messages drawn meanwhile stand farther up than that, and none other; RED (not told): buttons the press refuses', { says, mute });

  // THE FILE GREW between the load and the walk (a window restored behind another one, looked at hours later): what stood in reach then does so now
  const grew = async (S, more) => { const x = await opened(recs); fs.appendFileSync(x.w.fp, sized((i) => SHAPES['talk alone'](5000 + i), more).map((r) => `${J(r)}\n`).join('')); const word4 = await brought(x.w, NO[0], S), now = reach(x.w); return [word4, now.from <= was.from && now.each]; };
  const TODAYS = RED(SHORT, 'by-the-size-of-today', [[' to: (SEAM.loadOf(session._residentStart) || {}).to,', '']]), later4 = [await grew(LOAD, 60 * KB), await grew(LOAD, 150 * KB)], shrunk = [await grew(TODAYS, 60 * KB), await grew(TODAYS, 150 * KB)];
  ok(J(later4) === '[["home",true],["home",true]]' && J(shrunk) === '[["home",false],["home",false]]', 'the file grows between the load and the walk, by a part of what a whole load reads, or by more: the same can be gone back to; RED (by the size it has now): a part of it, or nothing', { later4, shrunk });
  // EVERY ANSWER IS THE ONE THE WHOLE LOAD's LIST GIVES, its numbers too, where the newest part begins (1) between the two places of a stretch that a compaction wrote again, (2) between a message and the rewind to it, (3) that rewind the last thing done, (4) told twice, by the message kept alone
  const at = (i) => SHAPES['talk alone'](i), run = (from, to) => Array.from({ length: to - from }, (_, k) => at(from + k)), upTo = (n) => { const out = []; for (let i = 0; bytesTo(out, out.length) < n; i += 20) out.push(...run(i, i + 20)); return out; };
  const border = (t, ids) => ({ parentUuid: null, isSidechain: false, userType: 'external', cwd: CWD, sessionId: 'f2000000-0000-4000-9000-00000000c0de', version: '2.1.354', type: 'system', subtype: 'compact_boundary', uuid: uid(), ...stampOf(t), content: 'Conversation compacted', isMeta: false, level: 'info', compactMetadata: { trigger: 'auto', preTokens: 1000, preservedMessages: { anchorUuid: 'the-summary', uuids: ids, allUuids: ids } } });
  const head = upTo(60 * KB), n0 = head.length, mid = run(n0, n0 + 60), S0 = head.slice(-12), sum = { ...typed(when(n0 + 60) + 2000, 'This session is being continued from a previous conversation that ran out of context.'), isCompactSummary: true, isVisibleInTranscriptOnly: true };
  const row = { type: 'last-prompt', lastPrompt: 'x', explicit: true, sessionId: 's', rewound: true, cutUuid: head.at(-6).uuid, leafUuid: head.at(-7).uuid }, half0 = bytesTo(mid, 30);
  const { cutUuid, ...kept4 } = row, less4 = (tag, from, to = '    ') => () => RED(CODEX, tag, [...BOUNDS, [from, to]]), MM4 = Object.getPrototypeOf(N.createMessageManager('claude', 'its-class')), twin4 = MM4._farTwin, answers = {};
  const WALK4 = () => MUT.write('src/walk-rows.js', changed('src/walk-rows.js', [['if (struck && !struck.placed && anchor &&', 'if (false &&']], 'the-last-one-waits'), 'the-last-one-waits', { esm: false });
  const behind0 = {
    'a stretch written again': { more: [border(when(n0 + 60) + 1000, S0.map((r) => r.uuid)), sum, ...S0], red: less4('second-places-passed-over', ' its && f < e.from && its.own(k) ? f : false;', ' false;') },
    'a rewind to a message above it': { more: [row], red: less4('from-the-first-record', '    if (at > 0) e.pass.mm.recordsFromStart = false;') },
    'that rewind, the last thing done': { last: [row], red: () => less4('waits-for-the-next', "const WALK_ROWS = path.join(__dirname, '..', 'walk-rows.js');", `const WALK_ROWS = ${J(WALK4())};`)() },
    'told twice, by the message kept': { more: [kept4], again: [kept4], red: () => TAILS, during: (on) => { MM4._farTwin = on ? function (...a) { const l = this._ledger; this._ledger = null; try { return twin4.apply(this, a); } finally { this._ledger = l; } } : twin4; } },
  };
  for (const [name, { more = [], again = [], last = [], red, during = () => { } }] of Object.entries(behind0)) {
    const rest = sized((i) => at(n0 + 100 + i), TAIL - 1 - (sizeOf(mid) - half0) - sizeOf([...more, ...again, ...last])), all4 = [...head, ...mid, ...more, ...rest.slice(0, 200), ...again, ...rest.slice(200), ...last], asks4 = [...new Set([...S0, ...mid.slice(32), ...rest.slice(0, 60)].filter(typedOne).map((r) => r.uuid))], last4 = rest.filter(typedOne).at(-1).uuid;
    const says4 = (w4) => { w4.session.pty = { write() { } }; const mm = w4.session._normalizer, rows = mm._leftRows; return asks4.map((uuid) => { const card = mm.messages.find((m) => m.uuid === uuid), i = card || !rows ? -1 : rows.findUuid(uuid); const { newest, newestLeft, above, ...r } = RQ.requestRewind({ session: w4.session, msgId: card ? card.id : i >= 0 ? rows.idOf(i) : 'none', lastSeenUuid: last4, by: { kind: 'human' }, dryRun: true }); return J(r); }); };
    // the whole load's list leaves the message it begins with, and the answer to it, to the older pages (src/history-seam.js leadCut), and these have their rows: two cards and a turn more go with one that was said before them
    const first4 = new Set(S0.map((r) => r.uuid)), and4 = (s, i) => { const r = JSON.parse(s); return r.ok && first4.has(asks4[i]) ? J({ ...r, taken: r.taken + 2, turns: r.turns + 1 }) : s; };
    const whole4 = says4((await opened(all4, { on: false })).w).map(and4), by4 = async (M) => { const x = await opened(all4), word4 = await brought(x.w, NO[0], LOAD, M), got4 = says4(x.w); return [x.short, word4, got4.filter((s, i) => s !== whole4[i]).length, ...got4.flatMap((s, i) => (s === whole4[i] ? [] : [[i, whole4[i], s]])).slice(0, 1)]; };
    const wrong4 = async () => { const M = red(); during(true); try { return await by4(M); } finally { during(false); } }; answers[name] = { kinds: [...new Set(whole4.map((s) => J([JSON.parse(s).ok, JSON.parse(s).reason])))].length, of: whole4.length, good: await by4(null), red: await wrong4(), first: whole4[0] };
  }
  ok(Object.keys(answers).length === 4 && Object.values(answers).every((x) => x.kinds > 1 && x.of === 50 && J(x.good) === '[true,"home",0]' && x.red[1] === 'home' && x.red[2] > 0), 'each message of that part, and those above it that stand in it once more: the whole load\'s own answer, yes with its numbers or no with its word; RED, each alone (such a second place passed over as any other; the walk taken for one from the first record; that last cut left as it waits; the second word\'s marks kept from the rows): other answers', answers);

  // …and where nothing of that part stands above the list, for it was loaded as ever: no walk more, and every such message is told of
  const loadedWhole = async (S) => { const x = await opened(recs, { caps: [] }), ops = [], mm = x.w.session._normalizer, asks = []; mm.onOp((op) => ops.push(op)); const lines = people(x.w).filter((l) => l < x.from); for (const l of lines) S.due(mm, { id: idOf(x.w, l), uuid: x.w.recs[l].uuid }); world.walks = async (payload, opts) => { const r = payload.q.kind === 'rows' && !payload.q.near ? NO[0] : await low.call('convert', payload, opts); if (payload.q.kind === 'rows') asks.push(J(r)); return r; };
    let word3; try { await S.walkFor(x.w.session, { prefix: x.w.sid, conv: x.w.conv }, (rows) => TS.attachWalk({ conv: x.w.conv, cwd: CWD, prefix: x.w.sid, seen: true, stamp: x.w.session._residentStart, fp: x.w.fp, rows })); word3 = await S.onWay(mm); } finally { world.walks = null; } return [x.short, lines.length > 50, word3, asks, J(ops.filter((o) => o.op === 'meta').flatMap((o) => o.data.far || [])) === J(lines.map((l) => idOf(x.w, l)))]; };
  const ever = await loadedWhole(LOAD), left3 = await loadedWhole(RED(SHORT, 'none-told', [[" if (way.word === 'over-budget') tellGone(mm, table());", '']]));
  ok(J(ever) === J([false, true, 'over-budget', ['{"overBudget":true}'], true]) && left3[4] === false, 'a list that was loaded as ever has nothing of that part above it: that is the answer, and the pages are told that none come; RED (not told): the buttons stand until one is pressed', { ever, left3 });

  // THE WALK's HALF, in this process: a portion is a hundred rows, a checkpoint stands each four thousand bytes, and a row weighs what makes all of them too many
  const PARTS = ['const ROWS_PART = 10000;', 'const ROWS_PART = 100;'], M0 = RED(CODEX, 'in-parts', [...BOUNDS, PARTS]), THROWN = RED(CODEX, 'its-own-goes', [...BOUNDS, PARTS, ['if (keep && keep.near === k) { while (all > passBudget && thins(e)) all -= e.pass.thin(); if (all <= passBudget) break; }', '']]), KEPT = RED(CODEX, 'a-refused-one-stays', [...BOUNDS, PARTS, ['    if (near && e.noRows) PASSES.delete(key);', '    ']]), STAYS = RED(CODEX, 'the-walk-stays', [...BOUNDS, PARTS, [' if (near) PASSES.delete(key);', '']]);
  const begin = bytesTo(recs, all.from), weigh = WALK.WalkRows.prototype.bytes, half = (M) => {
    const ask = (kind, more = {}) => M.transcriptConvert(w.fp, 'claude', { prefix: w.sid, threadId: w.conv, cwd: CWD, kind, ...more }), P = M._passesForTest(null, 4096); P.clear(); M._overForTest().clear();
    try {
      ask('pass'); const e = [...P.values()][0], cps = e.pass.checkpoints.map((c) => c.blob.length), sum = (c) => c.reduce((n, x) => n + x, 0), full = ask('status').bytes; let c = cps; for (let gap = 1; c.length >= 16 || (c.length >= 2 && gap < 4); gap *= 2) c = c.filter((_, i) => i % 2 === 0);
      const each = Math.ceil(1.3 * (sum(cps) - sum(c)) / every.length); WALK.WalkRows.prototype.bytes = function () { return each * (this.table || this.left).written; };
      P.clear(); M._passesForTest(full, 4096); ask('pass', { rows: begin }); const none = ask('rows', { rows: begin, from: 0 }), had = ask('status').checkpoints, n = M._walksForTest(), t = new HistoryRows({ lead: `${w.sid}:` }), held = []; let asks = 0, last = null;
      for (let from = 0; asks < 50; asks++) { last = ask('rows', { rows: begin, near: true, from }); if (!(last.n > 0)) break; t.add(last); from += last.n; held.push([P.size, Math.max(...[...P.values()].filter((x) => x.near).map((x) => x.pass.checkpoints.length))]); if (from >= last.of) { asks++; break; } }
      const own = ask('status'), walks = M._walksForTest() - n, size3 = P.size; WALK.WalkRows.prototype.bytes = () => 2 * full; const refused = [J(ask('rows', { rows: begin, near: true, from: 0 })), P.size];
      return { none: J(none), same: J(plain(t)) === J(newest), asks: asks === Math.ceil(newest.length / 100), walks, made: !!last.made && last.tail === newest[0].line, one: held.slice(0, -1).every(([k, x]) => k === 2 && x === 1), after: size3, refused, own: [own.held, own.checkpoints >= 8, own.checkpoints < had], bound: own.bytes <= full };
    } finally { WALK.WalkRows.prototype.bytes = weigh; M._passesForTest(null, 0).clear(); M._overForTest().clear(); }
  };
  const good = half(M0), thrown = half(THROWN), stays = half(STAYS), kept = half(KEPT);
  ok(J(good) === J({ none: '{"overBudget":true}', same: true, asks: true, walks: 1, made: true, one: true, after: 1, refused: ['{"overBudget":true}', 1], own: [true, true, true], bound: true }), 'all of them are too many for the walk\'s memory: one more walk brings those of the newest part, a portion at a time, and keeps one checkpoint and nothing behind the last portion; the file\'s own walk, which draws the older pages, is thinned and stays', good);
  ok(J(thrown.own) === '[false,false,false]' && stays.after === 2 && kept.refused[1] === 2, 'RED, each alone: the older pages\' walk is thrown out for it; that small walk stays when nobody needs it, once its rows are handed over, or once it was refused', { thrown: thrown.own, stays: stays.after, kept: kept.refused });
  // that walk is thrown out between two portions, and the file has grown: the next one begins where it did, so the portions are of one table
  const torn = (load) => { const f = file(recs), P = M0._passesForTest(null, 0), t = new HistoryRows({ lead: `${f.sid}:` }); P.clear(); M0._overForTest().clear(); try { for (let from = 0, i = 0; i < 50; i++) { const p = M0.transcriptConvert(f.fp, 'claude', { prefix: f.sid, threadId: f.conv, cwd: CWD, kind: 'rows', rows: begin, near: true, ...load, from }); if (!(p.n > 0)) break; t.add(p); from += p.n; if (from >= p.of) break; P.clear(); fs.appendFileSync(f.fp, `${J(at(6000 + i))}\n`.repeat(8)); } return J(plain(t)) === J(newest); } finally { P.clear(); M0._overForTest().clear(); } };
  const whole5 = torn({ load: sizeOf(recs) }), torn5 = torn({});
  ok(whole5 === true && torn5 === false, 'the walk is begun again between two portions, and the file grew: the portions are one table\'s; RED (each by the size of its moment): rows between them are lost', { whole5, torn5 });
  // BESIDE ANOTHER CONVERSATION's WALK that is not at its end, which nobody throws out: the small one's rows go for nobody's sake, and it stays till its last portion. The bound has room for either of the two and not for both
  const beside5 = (M) => {
    const f = file(recs), g = file(recs), P = M._passesForTest(null, 0), ask = (x, q, page = null) => M.transcriptConvert(x.fp, 'claude', { prefix: x.sid, threadId: x.conv, cwd: CWD, ...q }, page), near5 = (from) => ask(f, { kind: 'rows', rows: begin, near: true, load: sizeOf(recs), from }), some5 = () => { try { ask(g, { kind: 'pass' }, { bytes: 1, ms: 1e9 }); return 'whole'; } catch (e) { return e.code === 'fold_more' ? 'a part' : String(e); } }, held = () => M.convertCounted().bytes;
    P.clear(); M._overForTest().clear();
    try { near5(0); const n = held(); P.clear(); while (!P.size) some5(); const a = held(); M._passesForTest(Math.max(a, n) + Math.floor(Math.min(a, n) / 2), 0); const r = near5(0), stands = [...P.values()].some((e) => e.near); some5(); return [r.n > 0, r.crowded === true, stands, [...P.values()].filter((e) => e.near).length, P.size]; } finally { M._passesForTest(null, 0).clear(); M._overForTest().clear(); }
  };
  const calm = beside5(M0), dropped = beside5(RED(CODEX, 'rows-for-anybody', [...BOUNDS, PARTS, [', (e) => e.pass.rows && !e.near), writes', ', (e) => e.pass.rows), writes']])), pushed5 = beside5(RED(CODEX, 'at-its-end-it-goes', [...BOUNDS, PARTS, ['((!e.atEnd || e.near) && Date.now()', '(!e.atEnd && Date.now()']]));
  ok(J(calm) === '[true,false,true,1,2]' && dropped[1] === true && pushed5[3] === 0, 'another walk under way beside it, and no room for both: its rows come, and it stands till its last portion; RED, each alone (its rows go like any others; it is thrown out between two portions)', { calm, dropped, pushed5 });
  // …and one at a time, however many conversations ask
  const part = (n, of, first = 0) => ({ n, of, first, cols: {}, text: new Uint8Array(0), side: [] });
  const many5 = async (S5) => { const order = []; world.walks = async ({ q }) => { if (q.near !== true) return NO[0]; order.push(q.threadId); await new Promise((r) => setImmediate(r)); return part(1, 3); }; try { const words5 = await Promise.all(['a', 'b', 'c'].map((c) => S5.rowsAbove(w.fp, 'claude', { prefix: `p-${c}`, threadId: c, byte: begin, to: 3 * TAIL, short: true }, () => { }))); return [words5.every((x) => x === null), order.join('')]; } finally { world.walks = null; } };
  const line5 = await many5(TS), heap5 = await many5(RED(SERVICE, 'all-at-once', [['const run = _nearLine.then(go);', 'const run = go();']]));
  ok(J(line5) === '[true,"aaabbbccc"]' && heap5[0] === true && heap5[1] !== line5[1], 'three conversations opened at once: one small walk after the other; RED (all at once): each beside the others', { line5, heap5 });
  // what the hub makes of each answer; and a portion of all of them came before they found no room any more
  const talks = async (short, ...answers) => { const asked = [], heard = []; world.walks = async ({ q }) => { asked.push([q.from, q.near === true, q.load / KB]); return answers.shift(); }; try { return [await TS.rowsAbove(w.fp, 'claude', { prefix: `p-${uid()}`, threadId: w.conv, byte: begin, to: 3 * TAIL, short }, (p, from) => { heard.push([p.n, from]); }), asked, heard]; } finally { world.walks = null; } };
  const words = [await talks(false, NO[0]), await talks(false, NO[1]), await talks(true, NO[0], NO[1]), await talks(true, part(2, 5), NO[1], part(2, 3), part(1, 3))];
  ok(J(words) === J([['over-budget', [[0, false, 600]], []], ['crowded', [[0, false, 600]], []], ['crowded', [[0, false, 600], [0, true, 600]], []], [null, [[0, false, 600], [2, false, 600], [0, true, 600], [2, true, 600]], [[2, 0], [2, 0], [1, 2]]]]), 'nothing of that part stands above the list, or it finds no room either: why not is said, and none come; where it does it is asked for from the first portion on, each time by the size the file had when the list was read', words);
  const halfway = async (S) => { const x = await opened(recs), mm = x.w.session._normalizer; let n = 0; world.walks = async (payload, opts) => { if (payload.q.kind === 'rows' && payload.q.near !== true && n++) return NO[1]; const r = await low.call('convert', payload, opts); return payload.q.kind === 'rows' && payload.q.near !== true ? { ...r, of: r.n + 1 } : r; }; try { await S.walkFor(x.w.session, { prefix: x.w.sid, conv: x.w.conv }, (rows) => TS.attachWalk({ conv: x.w.conv, cwd: CWD, prefix: x.w.sid, seen: true, stamp: x.w.session._residentStart, fp: x.w.fp, rows })); await S.onWay(mm); } finally { world.walks = null; } return mm._leftRows.n; };
  const once = await halfway(LOAD), doubled = await halfway(RED(SHORT, 'both-tables', [['    if (at === 0 && rows.n) rows = table();', '   ']]));
  ok(once === newest.length && doubled === newest.length + every.length, 'some of all of them had come: the newest part\'s stand alone; RED (laid behind them): a message has two rows', { once, doubled, newest: newest.length, all: every.length });
});

report();
