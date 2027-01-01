#!/usr/bin/env node
// test-agy-record-chance.mjs — FAST (in-process; no hub, no real CLI): THE JOIN OF OUR LINES WITH AGY's TRANSCRIPT IN CONVERSATIONS THAT NOBODY THOUGHT OF (src/agy-record-source.js, src/agy-backfill.js `fillHoles`; row B-333c).
// Drawn by a seed: one to three windows, now and then a talk in agy's own terminal between two of them or behind the last; two tools at once, messages that wait, several of them, another agent's, the same words again; a step of words alone, of calls alone, of both; then lines are lost: any stretch, and the end of a window that died. What is right is known: every line, and the terminal's talk at its time.
//   ① every message, answer, tool and question that the transcript has stands there once, in its order, and as it ended; a message that was delivered is not called anything else
//   ② whatever else stands there (a skipped tool, a Stop, a notice) stands at its place and once; what was lost of it is in no transcript, and is not asked for
//   RED: each of four faults in the rule is met by some of these seeds
// `node scripts/test-agy-record-chance.mjs 1-2000`: other seeds than its own, and each that is wrong in a line of its own.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { agyTalk, CONV } from './lib/agy-talk.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), at = (rel) => path.join(REPO, rel), { ok, report } = checker(), J = JSON.stringify, REL = 'src/agy-record-source.js', BACK = 'src/agy-backfill.js';
const F = require(at(REL)), AS = require(at('src/agy-store.js')), OWN = require(at('src/own-lines.js')), { AcpRecordReader } = require(at('src/acp-message-manager.js')), MC = mutantCopies('agy-record-chance', REPO), dice = (seed) => { let x = seed >>> 0; return (n) => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return Math.floor((x / 4294967296) * n); }; };
const over = (from, to, tag) => MC.load(REL, anchored(fs.readFileSync(at(REL), 'utf8'), "require('./agy-backfill.js')", `require(${J(MC.write(BACK, anchored(fs.readFileSync(at(BACK), 'utf8'), from, to, tag), tag))})`, tag), tag);
const drawn = (recs) => { const mm = new AcpRecordReader('r'); mm.convertHistory(structuredClone(recs)); return mm.messages; }, END = { type: 'acp', kind: 'turn_over' };

/** a card in words → [what the transcript has too, the word] · null: what agy told its model alone */
function word(c) {
  const b = c.content[0] || {}, title = (c.backendMeta || {}).title, text = c.content.map((x) => x.text || '').join('');
  if (c.role === 'user') { if (c.originKind === 'peer-message' && String(c.webuiMsgId || '').startsWith(`${CONV}:`)) return null; const said = text.replace(/^Ada writes:\n/, ''); return said.startsWith('/') || c.queueState === 'undelivered' ? [false, `${c.queueState ? 'not delivered: ' : 'said '}${said}`] : [true, `said ${said}${c.queueState ? ` (${c.queueState})` : ''}`]; }
  if (c.role === 'assistant') return [true, `answer ${text}`];
  if (c.role !== 'tool') return [false, `${c.noticeKind || 'notice'} ${(b.says || b.row || {}).code || String(b.text).split(' — the turn')[0]}`];
  if (c.permission && !c.permission.askId) return [false, `left out ${c.permission.requestId}`];
  if (c.permission || title === 'ask_question') return c.permission && c.permission.resolved !== 'allowed' ? [false, 'a question that nobody answered'] : [true, 'question'];
  if (c.taskInfo || title === 'invoke_subagent') return [true, `helper ${c.toolCallId}`];
  return c.status === 'complete' || b.type === 'tool_result' ? [true, `tool ${c.toolCallId} ${J((b.input || {}).command || b.input)} ${c.status} ${b.output || ''}`.slice(0, 200)] : [false, `tool ${c.toolCallId}`];
}
const words = (recs) => drawn(recs).map(word).filter(Boolean), missing = ([, w]) => /^(?:own-lines|not delivered:|agy-step-error) /.test(w);   // (a message that waited as its window went stands where that window ended, and who can say whether the same words typed later were it? An error that agy marks is joined with the one before it, where nothing stands between them)

/** …a talk in which some of agy's steps hold words and the calls behind them, both in one */
const together = (T, d) => { const out = []; for (const s of T.steps) { const b = out[out.length - 1]; if (b && b.type === 'PLANNER_RESPONSE' && b.content && !b.tool_calls && s.type === 'PLANNER_RESPONSE' && !s.content && d(2)) out[out.length - 1] = { ...b, tool_calls: s.tool_calls }; else out.push(s); } return Object.assign(T, { steps: out }); };

/** → { lines: what is left of our lines, steps: agy's transcript, want: every card in its order } */
function chance(seed) {
  const d = dice(seed), all = [], want = []; let last = null, steps = [];
  for (let k = 1 + d(3), i = 0; i < k; i++) for (const own of d(3) ? [true] : [false, true]) {   // (a talk in the terminal, and then a window)
    const T = together(agyTalk(seed * 10 + i * 2 + (own ? 1 : 0), 2 + d(7), { run: `agyrun${i}${own ? 'x' : 't'}`, more: true, ...(last ? { from: last.next, at: last.till + 1000 * (1 + d(7200)) } : {}) }), d); last = { next: T.next, till: Date.parse(T.at(-1).ts) + 1000 }; steps = [...steps, ...T.steps];
    want.push(...words(own ? [...T, END] : AS.conversationRecords(T.steps.map(AS.transcriptStepOf), { convId: CONV }))); if (!own) continue;
    let its = [...T]; for (let n = d(3); n > 0; n--) { const a = 1 + d(its.length - 1); its.splice(a, 1 + d(d(2) ? 6 : 60)); } if (!d(3)) its = its.slice(0, 1 + d(its.length)); all.push(...its);
  }
  if (!d(3)) { const T = together(agyTalk(seed * 10 + 9, 1 + d(4), { run: 'agyrun9t', more: true, from: last.next, at: last.till + 1000 * (1 + d(7200)) }), d); steps = [...steps, ...T.steps]; want.push(...words(AS.conversationRecords(T.steps.map(AS.transcriptStepOf), { convId: CONV }))); }
  return { lines: OWN.holed(all), steps, want };
}
/** → what is wrong, or null */
async function runs(seed, C = F) {
  const { lines, steps, want } = chance(seed), { records } = await C.join(lines, { conv: CONV, steps: async (give) => { for (const s of steps) give(AS.transcriptStepOf(s)); } }), got = words(records).filter((x) => !missing(x)), its = (l) => l.filter(([both]) => both).map(([, w]) => w), a = its(got), b = its(want), i = b.findIndex((x, k) => x !== a[k]);
  if (i >= 0 || a.length !== b.length) { const k = i < 0 ? b.length : i; return { seed, what: 'a card that the transcript has too', at: k, of: [a.length, b.length], got: a.slice(Math.max(0, k - 2), k + 3).map((x) => x.slice(0, 90)), want: b.slice(Math.max(0, k - 2), k + 3).map((x) => x.slice(0, 90)) }; }
  let k = 0; for (let n = 0; n < got.length; n++) { const from = k; while (k < want.length && want[k][1] !== got[n][1]) k++; if (k >= want.length) return { seed, what: 'a card of ours alone, twice or at another place', card: got[n][1].slice(0, 120), behind: got.slice(Math.max(0, n - 3), n).map(([, w]) => w.slice(0, 80)), want: want.slice(from, from + 5).map(([, w]) => w.slice(0, 80)) }; k++; }
  return null;
}

const [from, to] = (process.argv[2] || '1-400').split('-').map(Number), bad = []; let n = 0, lost = 0;
for (let seed = from; seed <= to; seed++) { const X = chance(seed); n += X.want.length; lost += X.lines.filter((r) => r.kind === 'lines_missing').length; const x = await runs(seed).catch((e) => ({ seed, threw: String((e && e.stack) || e).split('\n').slice(0, 3).join(' | ') })); if (x) bad.push(x); }
if (process.argv[2]) for (const x of bad) console.log(`  · ${J(x)}`);
ok(!bad.length && lost > (to - from) / 3, `seeds ${from} to ${to}: ${n} cards, ${lost} places without lines: each is there once, at its place, as it ended`, { bad: bad.length, of: to - from + 1, seeds: bad.map((x) => x.seed).slice(0, 40), first: bad.slice(0, 2) });
// each of these rules, taken out: the first of the seeds from there on that meets it
if (!process.argv[2]) for (const [tag, first, a, b] of [
  ['no window ends', 1, "edges = how ? between.flatMap((r, i) => (how.begins.has(r) || r.kind === 'turn_over' ? [i] : [])) : [],", 'edges = [],'],
  ['what agy has stands behind what was said after it', 62, 'if (timed(r)) return Math.min(to, since(r, 1000));', ''],
  ['a place is passed by', 1304, '    if (how && n <= top && how.lost(from, i)) continue;', '    '],
  ['a message whose own line is missing stands anywhere in its turn', 320, "if (r.kind === 'seen' && Number.isInteger(r.step) && !places.has(r.step) && !mine.has(r.step))", 'if (false)'],
  ['one that was handed over is listed again', 1832, 'if (idOf(r)) listed = listed.filter((x) => idOf(x) !== idOf(r)); }', '}'],
  ['a window went inside a turn, and its message was not sent', 4394, "else if (how && r.kind === 'turn_over') for (const [id, w] of open()) if (w.at) land(id, w.at);", '']]) {
  const C = over(a, b, tag.replace(/\W+/g, '-')); let seed = first; while (seed < first + 20 && !(await runs(seed, C).catch(() => ({ seed })))) seed++; const own = await runs(seed); ok(seed < first + 20 && !own, `RED (${tag}): seed ${seed} meets it`, { own });
}
report();
