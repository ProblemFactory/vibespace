#!/usr/bin/env node
// test-record-check.mjs — FAST (in-process, the two real threads over scratch files; no hub, no real CLI): THE STANDING CHECK OF A CONVERSATION's RECORD (src/record-check.js, src/server/conversation-record.js `odd`; row B-333c).
//   ① a conversation as the hub shows it, line by line as they come in, beside its record: behind each turn the newest one that is over is the same, card by card; the hub's own cards are passed over
//   ② a card that stands otherwise, one that is missing, one too many: each is counted and named by its kind and field, with no word of the conversation, and nothing is made anew
//   ③ the turn that still runs is no part of it, nor a list that was never drawn
//   ④ a program that keeps a transcript of its own: its record is made of that, and laid beside the list in the same way; no window is drawn from it
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { talk } from './lib/acp-talk.mjs';
import { claudeTalk, CONV } from './lib/claude-talk.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), at = (rel) => path.join(REPO, rel), { ok, report } = checker(), J = JSON.stringify, DIR = scratchDir('record-check'); process.env.HOME = path.join(DIR, 'home'); fs.mkdirSync(process.env.HOME, { recursive: true });
const C = require(at('src/record-check.js')), REC = require(at('src/server/conversation-record.js')), N = require(at('src/normalizers.js')), MC = mutantCopies('record-check', REPO), copy = (from, to, tag) => MC.load('src/record-check.js', anchored(fs.readFileSync(at('src/record-check.js'), 'utf8'), from, to, tag), tag);
const DATA = path.join(DIR, 'data'), BUF = path.join(DATA, 'session-buffers'); fs.mkdirSync(BUF, { recursive: true }); const lines = [], gone = [];
const own = REC.create({ dataDir: DATA, buffersDir: BUF, place: () => ({ dir: path.join(DIR, 'db') }), isGone: () => false, log: (l) => lines.push(l), settleMs: 1, nextMs: 1 }), until = async (is, ms = 20000) => { const t = Date.now(); while (!is()) { if (Date.now() - t > ms) throw new Error('it did not come'); await new Promise((r) => setTimeout(r, 5)); } };
/** a window that runs: its wrapper writes each line, and the hub draws it; a typed message is drawn a moment before the wrapper has it */
const window = (id, conv) => { const f = path.join(BUF, `${id}.buf`), mm = N.createMessageManager('opencode', id, { threadId: conv }); fs.writeFileSync(f, ''); mm._historyLoaded = true; return { mm, take(recs) { for (const r of recs) { if (r.kind === 'user') { const { n, ...e } = r; mm.processLive({ ...e, ts: new Date(Date.parse(r.ts) - 40).toISOString(), _fromWebui: true, peer: null }); } fs.appendFileSync(f, J(r) + '\n'); mm.processLive(JSON.parse(J(r))); } }, who: { program: 'opencode', conv, window: () => id, list: () => mm } }; };
const turnsOf = (T) => { const out = [[]]; for (const r of T) { out[out.length - 1].push(r); if (r.kind === 'prompt_end') out.push([]); } return out.filter((x) => x.length); };
const behind = async (w) => { const n = own.odd().checked; own.spoke(w.who); await until(() => own.odd().checked > n); return own.odd(); };

console.log('① THE LIST THAT IS SHOWN, BESIDE THE RECORD');
const T = talk(11, 60), w = window('sess-1-1', 'ses'), parts = turnsOf(T);
{
  let i = 0; for (const p of parts.slice(0, 40)) { w.take(p); i++; if (i === 10) N.placeBrowserCard(w.mm, { session: 'bs-00000001', phase: 'start', at: Date.parse(p[0].ts) }, { emit: false }); if (i % 2 === 0) await behind(w); }
  const o = own.odd(), cards = C.closedTurn(w.mm); ok(o.checked === 20 && J(o.odd) === '{}' && w.mm.messages.length > 120 && w.mm.messages.some((m) => m.noticeKind === 'browser-session') && !!(w.mm.messages[0].content[0] || {}).initData && cards.length > 0, `behind each second of 40 turns, ${w.mm.messages.length} cards: nothing stands otherwise, and the hub's own are passed over`, { o, lines });
  const first = own.odd().checked; w.take(parts[40]); await behind(w); ok(own.odd().checked === first + 1 && !lines.length, 'and nobody is told of anything', lines);
}

console.log('② WHAT STANDS OTHERWISE');
{
  const rows = async (n = 400) => { const f = await own.find(w.who); return (await own.tell(w.who, f.made, 'tail', { n })).rows; }, its = C.closedTurn(w.mm), side = await C.sideOf(its, { all: true }), there = await rows(), turnOf = (k) => { const s = w.mm.messages.filter((m) => m.turnIndex === k); return s; };
  // a turn with tools in it, whichever is the newest such
  const T1 = [...new Set(w.mm.messages.filter((m) => m.role === 'tool').map((m) => m.turnIndex))].pop(), tools = await C.sideOf(turnOf(T1), { all: true }), k = turnOf(T1).findIndex((m) => m.role === 'tool'), kind = tools[k].kind, odd = (list, D = C) => D.differ(list, there).map((d) => `${d.what}:${d.how}`);
  const other = tools.map((x, i) => (i === k ? { ...x, parts: { ...x.parts, content: 'else' } } : x)), less = tools.filter((_, i) => i !== k), more = [...tools.slice(0, k), { kind: 'text', parts: { role: 'x' } }, ...tools.slice(k)], lost = [{ kind: 'message', parts: { role: 'nobody' } }, ...tools.slice(1)];
  ok(J(odd(side)) === '[]' && J(odd(tools)) === '[]' && J(odd(other)) === J([`${kind}:content`]) && J(odd(less)) === J([`${kind}:more`]) && J(odd(more)) === '["text:missing"]' && J(odd(lost)) === '["message:missing"]', 'a card with other words in it, one that only the record has, one that only the list has, a turn that is not found: each by its kind and its field', { kind, other: odd(other), less: odd(less), more: odd(more), lost: odd(lost) });
  const BLIND = copy('same = (a, b) => a.kind === b.kind && !fieldsApart(a.parts, b.parts).length', 'same = (a, b) => a.kind === b.kind', 'the kind alone'); ok(J(odd(other, BLIND)) === '[]', 'RED (the kind alone is compared): an answer with other words goes by', null);
  // …and over the whole road: the list has lost what a tool gave back
  const found = await own.find(w.who); w.take(parts[41]); const card = C.closedTurn(w.mm).find((m) => m.role !== 'user') || C.closedTurn(w.mm)[0], word = 'SECRET-WORD'; card.content = [{ ...card.content[0], text: word }]; const o = await behind(w); await behind(w); const names = Object.keys(own.odd().odd), now = await own.find(w.who);
  ok(names.length === 1 && /^opencode, [a-z/-]+: [a-z+]+$/i.test(names[0]) && own.odd().odd[names[0]] === 2 && lines.length === 1 && !lines[0].includes(word) && now.made === found.made, 'it is counted each time and told once, with no word of the conversation; and the record is not made anew for it', { o, lines, made: [found.made, now.made] }); lines.length = 0;
}

console.log('③ WHAT IS NO PART OF IT');
{
  const before = J(own.odd().odd), run = parts[42].slice(0, -1).filter((r) => r.kind !== 'prompt_end'), was = C.closedTurn(w.mm); w.take(run); w.mm.messages.at(-1).content = [{ type: 'text', text: 'half a word' }]; const its = C.closedTurn(w.mm); ok(w.mm._turnLive === true && its.length > 0 && its.every((m) => m.turnIndex < w.mm.messages.at(-1).turnIndex) && was.length > 0, 'the turn that still runs is not looked at; the one before it is', { its: its.map((m) => m.turnIndex) });
  const RUNS = copy('if (mm._turnLive) {', 'if (false) {', 'a turn that runs is one that is over'); ok(RUNS.closedTurn(w.mm).some((m) => m === w.mm.messages.at(-1)), 'RED (a turn that runs is one that is over): half an answer would be called a difference', before);
  const s = { backend: 'opencode', mode: 'chat', backendSessionId: 'ses', _normalizer: w.mm }, who = REC.whoseOf(s, new Map([['sess-1-1', s]])); ok(who.list() === null && REC.whoseOf({ ...s, _historyLoaded: true }, new Map()).list() === w.mm, 'a window whose history was never drawn has no list to lay beside', null);
  const big = { id: 'x:1', role: 'tool', content: [{ type: 'tool', output: 'y'.repeat(6e6) }] }; let turns = 0, go = true; const tick = () => { if (go) { turns++; setImmediate(tick); } }; setImmediate(tick); await C.sideOf([big, big, big, big], { all: true }); go = false; ok(turns >= 3, 'cards that hold megabytes are gone through with a turn of the loop between them', turns);
}

console.log('④ A PROGRAM WITH A FILE OF ITS OWN');
{
  const HP = require(at('src/history-pass.js')), ONCE = require(at('src/read-once.js')), CWD = '/w/p', store = require(at('src/harnesses')).get('claude').store, recs = claudeTalk(4, 60), s = { backend: 'claude', mode: 'chat', claudeSessionId: CONV, cwd: CWD, _historyLoaded: true }, all = new Map([['sess-9-1', s]]), w4 = REC.whoseOf(s, all), file = store.placesOf(CONV, CWD)[0]; fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, '');
  // the list as the hub reads the file: each record once (src/session-store.js)
  const listOf = (n) => { const rs = recs.slice(0, n).map((r, k) => HP.withLine(structuredClone(r), k)), where = new Map(); rs.forEach((r, i) => { if (r.uuid) where.set(r.uuid, [...(where.get(r.uuid) || []), i]); }); const twice = [...where.values()].filter((x) => x.length > 1), mm = N.createMessageManager('claude', 'sess-9-1', { threadId: CONV }); mm.convertHistory(ONCE.listFacts(rs, twice.length ? ONCE.otherPlaces(rs, twice) : new Set(), { whole: true })); return mm; };
  const from = own.odd().checked, was = J(own.odd().odd), step = Math.ceil(recs.length / 12); let first = 0; for (let n = 0; n < recs.length; n += step) { fs.appendFileSync(file, recs.slice(n, n + step).map((r) => J(r) + '\n').join('')); s._normalizer = listOf(n + step); await behind({ who: w4 }); first = first || (await own.find(w4)).made; }
  const found = await own.find(w4), o = own.odd(); ok(o.checked === from + 12 && J(o.odd) === was && found && found.made === first && !lines.length, 'made of the transcript behind each of twelve turns, by the same thread: nothing stands otherwise, and it is one record that goes on', { o, was, found, lines });
  // what the output stream alone says of a typed message (its send's id, its turn's begin) is in no file: passed over, and the cards behind it are laid beside each other all the same
  const typed = s._normalizer.messages.filter((m) => m.role === 'user' && m.turnIndex === C.closedTurn(s._normalizer, { file: true })[0].turnIndex); for (const m of typed) { m.webuiMsgId = 'w-1'; m.turnStart = true; } const still = J(own.odd().odd); await behind({ who: w4 }); ok(typed.length > 0 && J(own.odd().odd) === still, 'a message that was typed here wears what no file says: that is no difference', own.odd());
  const card = C.closedTurn(s._normalizer, { file: true }).pop(); card.content = [{ type: 'text', text: 'other words' }]; await behind({ who: w4 }); ok(Object.keys(own.odd().odd).some((k) => /^claude, /.test(k)), '…and what does is counted', own.odd()); lines.length = 0;
  // the list as it is fed while the program runs: by its output stream, which spells and counts some things otherwise, and says no time; what was typed here comes from here (each call ended in its turn, as the program does it)
  const CONV2 = CONV.replace(/0001$/, '0002'), said2 = claudeTalk(31, 30, { more: false }).filter((r) => r.type !== 'attachment'), turnsIn = (recs) => { const out = []; for (const r of recs) { if (r.type === 'user' && r.promptSource) out.push([]); out[out.length - 1].push(r); } return out; }, callOf = (r) => (r.type === 'assistant' && r.message.content[0].type === 'tool_use' ? r.message.content[0].id : null), endOf = (r) => (r.type === 'user' && !r.promptSource ? r.message.content[0].tool_use_id : null), turns2 = turnsIn(said2).map((t) => { const c = new Set(t.map(callOf)), e = new Set(t.map(endOf)); return t.filter((r) => (!callOf(r) || e.has(callOf(r))) && (!endOf(r) || c.has(endOf(r)))); }), s2 = { backend: 'claude', mode: 'chat', claudeSessionId: CONV2, cwd: CWD, _historyLoaded: true, _normalizer: N.createMessageManager('claude', 'sess-9-2', { threadId: CONV2 }) }, all2 = new Map([['sess-9-2', s2]]), w5 = REC.whoseOf(s2, all2), file2 = store.placesOf(CONV2, CWD)[0], live = s2._normalizer; fs.writeFileSync(file2, '');
  const odd0 = J(own.odd().odd), n0 = own.odd().checked;
  for (const t of turns2) {
    for (const r of t) { r.requestId = `req_${r.uuid.slice(-4)}`; r.sessionId = CONV2; const said = { uuid: r.uuid, session_id: CONV2, parent_tool_use_id: null, message: structuredClone(r.message) }; if (r.type === 'assistant') { r.message.usage = { input_tokens: 3, output_tokens: 9 }; live.processLive({ type: 'assistant', request_id: r.requestId, ...said, message: { ...said.message, usage: { input_tokens: 3, output_tokens: 1 } } }); } else live.processLive(r.promptSource ? { type: 'user', _fromWebui: true, msgId: `w-${r.uuid.slice(-5)}`, timestamp: r.timestamp, ...said } : { type: 'user', ...said }); }
    live.processLive({ type: 'result', subtype: 'success', is_error: false, session_id: CONV2, result: '', uuid: `e${t[0].uuid.slice(1)}` }); fs.appendFileSync(file2, t.map((r) => J(r) + '\n').join('')); await behind({ who: w5 });
  }
  const LOUD = copy('FORM.plain(file ? quiet(k, v) : v)', 'FORM.plain(v)', 'as each says it'), rows5 = (await own.tell(w5, (await own.find(w5)).made, 'tail', { n: 400, cut: true })).rows, last5 = C.closedTurn(live, { file: true }); const loud = await LOUD.sideOf(last5, { all: false }), quietly = await C.sideOf(last5, { all: false });
  ok(own.odd().checked === n0 + turns2.length && turns2.length > 20 && J(own.odd().odd) === odd0 && live.messages.length > 100 && live.messages.some((m) => m.webuiMsgId) && live.messages.some((m) => m.meta && m.meta.usage), 'the list that the stream feeds, thirty turns of it: nothing stands otherwise, though the stream says no time, counts less and spells the request otherwise', { odd: own.odd().odd, was: odd0, n: live.messages.length, turns: turns2.length, checked: own.odd().checked - n0, typed: live.messages.filter((m) => m.webuiMsgId).length, usage: live.messages.filter((m) => m.meta && m.meta.usage).length, keys: Object.keys(live.messages.find((m) => m.role === 'user')) });
  ok(!C.differ(quietly, rows5).length && LOUD.differ(loud, rows5).some((d) => /meta/.test(d.how)), 'RED (as each says it): every answer would be a difference, and a real one drowns', LOUD.differ(loud, rows5).slice(0, 3));
  ok(REC.sourceOf('claude') === 'file' && REC.keepsOf('claude') === false && REC.mayHave('claude') === true && w4.conv === CONV && REC.whoseOf({ ...s, host: 'm1' }, all) === null && (await require(at('src/server/record-view.js')).view({ backend: 'claude', conv: CONV, sid: 'v' }, new Map())) === null, 'no window is drawn from it yet; it goes with its conversation; one on another machine has none', null);
}
await own.stop();
report();
