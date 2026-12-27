#!/usr/bin/env node
// test-wrapper-stop-asks — row B-fd49 (主开发 r18282): A STOP BEHIND A MESSAGE WHOSE WRITE FAILED, the program on another machine.
// The wrapper's child is the link to that machine (an attach). A write of several lines into it fails whole, the ones that went on the link with it,
// and only the attach's last word says how much went (`took N bytes of its input`, `input lost after byte N`). A Stop pressed before that word gave the
// message back into the box at once, and it could run there as well: the person pressed Enter, and it ran twice. data/bin/chat-wrapper.js now lets such a
// message wait for that word (askLast, lastWord), 2.5 s at most; the Stop itself goes at once. What went stays; what did not go comes back, once.
// Each scene is the real wrapper (or a copy with one thing taken out) over a stand-in link: a SHELL whose own reader reads two lines and which then closes
// its input for real (a node stand-in keeps its own open), so that the write of the lines behind the first one fails whole. Everything it does afterwards
// waits for a FILE the leg writes, never for a time: the Stop comes first, then the word. A scene that does not form is one red line by that name.
// The copies marked «long» have twenty seconds in place of the 2.5: what is judged there is the word, on a slow machine too. The bound itself is judged on
// the real one. The older halves of the same Stop: scripts/test-wrapper-input-gone.mjs (8), scripts/test-remote-lasterror.mjs.
// Run: node scripts/test-wrapper-stop-asks.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { anchored } from './scratch.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { mutantCopies } = await import('./mutant-copy.mjs');
const MM = mutantCopies('wrapper-stop-asks', REPO);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.error(`  ✗ ${n}${e === undefined ? '' : ' — ' + JSON.stringify(e)}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// the agent env stripped: the wrapper never calls the real prompt-context / stop-check API
const CLEAN_ENV = { ...process.env, VIBESPACE_SKIP_AGENT_HOOKS: '1' };
for (const k of Object.keys(CLEAN_ENV)) if (/^CLAUDE_CODE_|^VIBESPACE_(?!SKIP_AGENT_HOOKS)/.test(k)) delete CLEAN_ENV[k];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-stop-asks-'));

// ── the wrapper, and its copies ──
const CW = path.join(REPO, 'data/bin/chat-wrapper.js'), FILE = 'data/bin/chat-wrapper.js', src = fs.readFileSync(CW, 'utf8');
const LONG = anchored(src, 'const ASK_MS = DEAD_READ_MS + 500,', 'const ASK_MS = 20000,', 'its bound twenty seconds');
const SOON = anchored(LONG, 'const SETTLE_BOUND_MS = 2000;', 'const SETTLE_BOUND_MS = 200;', 'a Stop that owes nothing is over soon');
const BOUND = '  if (!f.askedBound) f.askedBound = setTimeout(() => lastWord(f, null), ASK_MS);\n', NOBOUND = anchored(src, BOUND, '', 'no bound');
const ASKS = '    if (failed && known === null && !feed.heard) { askLast(feed, { ...failed, id: o.webui_msg_id }); continue; }';
const copy = (text, tag) => MM.write(FILE, text, tag);
const CW_LONG = copy(LONG, 'long'), CW_SOON = copy(SOON, 'soon'), CW_NOBOUND = copy(NOBOUND, 'no-bound');
const RED_AT_ONCE = copy(anchored(LONG, ASKS, '', 'given back at once'), 'at-once');
const RED_BOTH = copy(anchored(LONG, 'id: o.webui_msg_id }); continue; }', 'id: o.webui_msg_id }); stays.push(line); continue; }', 'left in the line for the next attach as well'), 'both');
const RED_STUCK = copy(anchored(SOON, '  if (opened) endUnsent();\n  goOn();\n', '  if (opened) endUnsent();\n', 'what waited behind it left waiting'), 'stuck');
const RED_OPEN = copy(anchored(SOON, '  if (opened) endUnsent();\n  goOn();\n', '  goOn();\n', "the turn's end not said"), 'open');
const RED_CLOSE = copy(anchored(NOBOUND, 'fed.heard = true; lastWord(fed, null); }', 'fed.heard = true; }', 'the end of that attach not taken for its last word'), 'close');
const RED_LATE = copy(anchored(src, '    if (words[0]) lastWord(fed,', '    if (me !== child) { } else if (words[0]) lastWord(fed,', 'a word behind the next attach not heard'), 'late');
const JUDGE = '  if (went === null || r.end - went > 1 || (r.end > went && closed)) return false;', FIRST = 'if (r.end > went && (f === feed || !feed.at)) {';
const RED_BARE = copy(anchored(LONG, JUDGE, '  if (went === null || r.end > went) return false;', 'a line that lacks its end alone'), 'bare');
const RED_CLOSED = copy(anchored(LONG, JUDGE, '  if (went === null || r.end - went > 1) return false;', 'one whose program takes nothing more'), 'closed');
const RED_OTHER = copy(anchored(LONG, JUDGE, '  if (went === null || r.end - went > 1 || (r.end > went && (closed || f !== feed))) return false;', 'one whose next attach was given something'), 'other');
const RED_FIRST = copy(anchored(LONG, FIRST, 'if (r.end > went && f === feed) {', 'its end first into one that was given nothing yet'), 'first');
const RED_FULL = copy(anchored(LONG, "Number(words[0][1]), words[0][2] !== 'input-full');", 'Number(words[0][1]), true);', 'a machine with too much waiting taken for a program that takes no more'), 'full');
const RED_KNOWN = copy(anchored(LONG, "    if (failed && staysThere(feed, failed, known, feed.lostAfter !== null && feed.code !== 'input-full')) continue;", '    if (failed && known !== null && failed.end <= known) continue;', 'a count known before the Stop judged by itself'), 'known');
const RED_NAMED = copy(anchored(LONG, 'keptIds = handedIds.filter((id) => !askedRows.some((r) => r.id === id));', 'keptIds = handedIds;', 'one still asked for named as kept'), 'named');
const RED_UNNAMED = copy(anchored(LONG, '.some((ids) => ids && ids.includes(r.id))) keptIds.push(r.id);', '.some((ids) => ids && ids.includes(r.id))) { }', 'one that went never named as kept'), 'unnamed');
const ENDS = '  inputQueue.unshift(...askedRows.splice(0).map((r) => r.line));', RED_END = copy(anchored(LONG, ENDS, '', "nothing said at the wrapper's end"), 'end');
const RED_ORDER = copy(anchored(LONG, ENDS, '  for (const r of askedRows.splice(0)) inputQueue.unshift(r.line);', 'each in front of the one before it'), 'order');

// ── the stand-in link ──
let WMEM = 212992; try { WMEM = Math.max(WMEM, Number(fs.readFileSync('/proc/sys/net/core/wmem_default', 'utf8')) || 0); } catch { }   // what a child's input holds unread on this machine: «wider than every pipe» is told from it
const READS = "const g = setInterval(() => { if (!require('fs').existsSync(process.env.SA_DIR + '/go')) return; clearInterval(g); let b = Buffer.alloc(0), did = false; process.stdin.on('data', (d) => { if (did) return; b = Buffer.concat([b, d]); const end = b.indexOf(10, b.indexOf(10) + 1); if (end < 0 || b.indexOf(10) < 0) return; did = true; process.stdin.pause(); process.stdout.write(String(process.env.SA_SAYS === 'bare' ? end : b.length), () => process.exit(0)); }); }, 20);";
const NEXT = "const fs = require('fs'), d = process.env.SA_DIR; fs.writeFileSync(d + '/in.1', ''); fs.writeFileSync(d + '/up.1', ''); process.stdin.on('data', (x) => { fs.appendFileSync(d + '/in.1', x); fs.writeFileSync(d + '/given', ''); }); process.stdin.on('end', () => process.exit(0)); const s = setInterval(() => { if (process.env.SA_STANDS && !fs.existsSync(d + '/' + process.env.SA_STANDS)) return; clearInterval(s); process.stderr.write('[agentd-attach] attached sid=x pid=1 existing=true offset=0\\n'); }, 10);";
const ROAD = 'if [ -e "$SA_DIR/runs" ]; then eval "$SA_AGAIN"; exec "$SA_NODE" -e "$SA_NEXT"; fi; : > "$SA_DIR/runs"; echo "[agentd-attach] attached sid=x pid=1 existing=false offset=0" >&2; echo "$SA_IDLE"; '
  + 'n=$("$SA_NODE" -e "$SA_READS"); exec 0<&-; eval "$SA_THEN"', DEFS = 'sees() { i=0; until [ -e "$SA_DIR/$1" ] || [ -e "$SA_DIR/over" ] || [ $i -ge 1500 ]; do i=$((i+1)); sleep 0.02; done; }; reads() { i=0; until grep -q "$1" "$SA_DIR/chat-wrapper.log" || [ -e "$SA_DIR/over" ] || [ $i -ge 1500 ]; do i=$((i+1)); sleep 0.02; done; }; out() { : > "$SA_DIR/out"; }; ';
const TOOK = 'echo "[agentd-attach] took $n bytes of its input" >&2; ';
const WORD = `sees word; ${TOOK}out; exit 3`;                                            // it says how much went, and ends
const LIVES = 'sees over; out; exit 3';                                                  // it lives on and never says it
const SILENT = 'sees word; out; exit 3';                                                 // it ends without a word
const BEHIND = `sees word; ( sees up.1; ${TOOK}out ) & exit 3`;                          // it ends, another process holds its output and says it once the next one has begun
const GIVEN = `sees word; ( sees given; ${TOOK}out ) & exit 3`;                          // …once the next one was given something
const HOLDS = `sees word; ( sees up.1; ${TOOK}reads "[t]ook [0-9]"; : > "$SA_DIR/stand"; out ) & exit 3`;   // …once the next one has begun, and that one says that it stands only behind it: it was given nothing yet
const LOST = 'sees word; echo "[agentd-attach] input lost after byte $n (ENXIO)" >&2; out; exit 6';   // that program takes nothing more
const FULL = 'sees word; echo "[agentd-attach] input lost after byte $n (input-full)" >&2; out; exit 6';   // too much waits on that machine: the rest was turned away, what it has will run
const KNOWN = 'echo "[agentd-attach] input lost after byte $n (input-full)" >&2; sees word; out; exit 6';   // …said before the Stop
const OVER = `sees word; echo '{"type":"_remote_exit","code":0}'; reads "remote session exited on host"; ( sees over; out ) & exit 3`;       // the conversation there has ended, and the word never comes
const MAYRUN = `sees word; echo '{"type":"_remote_mayrun","pid":4321,"why":"unread"}'; reads "remote session may still run"; ( sees over; out ) & exit 3`;   // …it may still run there, and its keeper cannot tell
const HUSH = 'sees word; ( sees over; out ) & exit 3';                                   // it ends, another process holds its output and says nothing

// ── what is given: one line wider than every pipe leaves alone, the ones behind it in ONE write. Two lines are read there ──
const pad = (id, n) => JSON.stringify({ type: 'control_request', request_id: id, request: { subtype: 'mcp_status', pad: 'x'.repeat(n) } });
const said = (id, text) => JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text }] }, webui_msg_id: id });
const M1 = said('sa-m1', 'M1 the first'), STOP = JSON.stringify({ type: 'control_request', request_id: 'sa-stop', request: { subtype: 'interrupt' } });
const IDLE = JSON.stringify({ type: 'system', subtype: 'session_state_changed', state: 'idle' }), isIdle = (r) => r.type === 'system' && r.subtype === 'session_state_changed' && r.state === 'idle';   // the program there says its state words, and that it is idle
const GOES = { lines: [pad('sa-w0', 3 * WMEM), M1, pad('sa-w2', 15 * WMEM)], lastId: 'sa-w2' };                         // the message is the second line: it is read there
const STAYS = { lines: [pad('sa-w0', 3 * WMEM), pad('sa-w1', 1), pad('sa-w2', 15 * WMEM), M1], lastId: 'sa-m1' };   // …it is behind the line that is cut: it went nowhere
const PARTED = { lines: [pad('sa-w0', 3 * WMEM), said('sa-m0', 'M0 opens a turn'), pad('sa-w2', 15 * WMEM), JSON.stringify({ ...JSON.parse(M1), webui_steer: true })], lastId: 'sa-m1' };   // two of them, the second handed into the turn of the first: one went, one did not
const HANDED = { lines: [said('sa-m0', 'M0 ' + 'x'.repeat(3 * WMEM)), JSON.stringify({ ...JSON.parse(M1), webui_steer: true }), pad('sa-w2', 15 * WMEM)], lastId: 'sa-w2' };   // …and here the handed one went
const OVER2 = `echo "[agentd-attach] attached sid=x pid=1 existing=true offset=0" >&2; echo '{"type":"result","subtype":"error_during_execution","is_error":true}'; echo "$SA_IDLE"; sees two; exec 0<&-; sees three; echo '{"type":"_remote_exit","code":0}'; reads "remote session exited on host"; ( sees over; out ) & exit 3`;   // a next attach that reads nothing: the turn there is over, its own input closes, then the conversation ends

/** the lines given, their write failed, a Stop, what the person does then (`person`), the word: → what came back into the box and what the next attach was given */
const scene = async (wrapper, { given = GOES, says = 'all', then = WORD, again = '', stands = '', counted = false, person = null, more = null, done, ms = 12000, rest = 200 }) => {
  const d = fs.mkdtempSync(path.join(tmp, 's-')), mark = (n) => fs.writeFileSync(path.join(d, n), '');
  const read = (n) => { try { return fs.readFileSync(path.join(d, n), 'utf8'); } catch { return ''; } };
  const w = spawn(process.execPath, [wrapper, path.join(d, 's.buf'), path.join(d, 's.json'), 'sh', '-c', DEFS + ROAD], { env: { ...CLEAN_ENV, VIBESPACE_REMOTE_SID: 'sa-1', SA_DIR: d, SA_NODE: process.execPath, SA_READS: READS, SA_NEXT: NEXT, SA_THEN: then, SA_AGAIN: again, SA_STANDS: stands, SA_SAYS: says, SA_IDLE: IDLE }, stdio: ['pipe', 'pipe', 'pipe'] });
  const recs = [], f = {}; let part = '';
  w.stdout.on('data', (x) => { part += x; let i; while ((i = part.indexOf('\n')) >= 0) { const l = part.slice(0, i); part = part.slice(i + 1); try { recs.push(JSON.parse(l)); } catch { } } });
  w.stderr.on('data', () => { }); w.stdin.on('error', () => { });
  const ended = new Promise((r) => w.on('close', r));
  const until = async (fn, n) => { for (const t0 = Date.now(); Date.now() - t0 < n && w.exitCode === null; await sleep(30)) if (fn()) return true; return !!fn(); };
  const type = (l) => { try { w.stdin.write(l + '\n'); } catch { } }, box = () => recs.filter((r) => r.type === 'queue_dropped').flatMap((r) => (r.items || []).map((it) => it.text));
  const s = { recs, journal: () => read('chat-wrapper.log'), got: () => read('in.1'), gave: () => recs.filter((r) => r.type === 'queue_dropped' && (r.items || []).length).map((r) => `${r.by} ${r.items.map((it) => it.msgId).join('+')}`).join(), ended: () => w.exitCode !== null, lives: () => !fs.existsSync(path.join(d, 'out')) };
  f.idle = await until(() => recs.some(isIdle), 15000); type(given.lines.join('\n'));
  f.given = await until(() => recs.some((r) => r.type === '_stdin_ack' && r.msg_id === given.lastId), 15000); mark('go');
  f.failed = await until(() => /the line is queued for the reconnect/.test(s.journal()) && (!counted || /input lost after byte \d/.test(s.journal())), 15000); type(STOP + '\n' + JSON.stringify({ type: 'queue-op', op: 'remove', id: 'none' }));
  f.stopped = await until(() => /interrupt: dropped/.test(s.journal()) && recs.some((r) => r.type === 'queue_op_result' && r.id === 'none'), 15000);   // the wrapper's own answer to what stands behind the Stop: all that the Stop says was said before it
  const named = () => recs.filter((x) => x.type === 'queue_dropped').flatMap((x) => x.keptIds || []).join(), atStop = named();
  if (person) person(type, box);
  mark('word');
  if (more) f.more = await more({ type, mark, until, recs, journal: s.journal });
  f.came = await until(() => done(s), ms); await sleep(rest);
  const r = { f, gave: s.gave(), got: s.got(), lives: s.lives(), over: [recs.filter((x) => x.type === 'result').length, recs.filter((x) => isIdle(x) && x.webui_unsent).length].join(), atStop, kept: named(), code: w.exitCode, tail: s.journal().slice(-300) };
  if (w.exitCode === null) { try { w.kill('SIGKILL'); } catch { } }   // this suite's own wrapper, by its handle
  await ended; mark('over'); for (let i = 0; i < 200 && s.lives(); i++) await sleep(20);   // …and its stand-in is over before its folder goes
  return r;
};
const stopped = (s) => s.got().includes('sa-stop'), went = (s) => stopped(s) && /stays with the Stop/.test(s.journal()), back = (s) => s.gave() !== '', owed = (s) => s.got().startsWith('\n');
const enter = (type, box) => { for (const text of box()) type(said('sa-again', text)); };   // the person presses Enter: what the box holds is sent
const M2 = said('sa-m2', 'M2 the second'), types = (type) => type(M2), given2 = (s) => stopped(s) && s.got().includes('M2 the second');
/** the next attach has begun, the turn there is over by its own word: a second message, its write fails there too, and a second Stop */
const second = async ({ type, mark, until, recs, journal }) => {
  const fails = () => journal().split('the line is queued for the reconnect').length - 1;
  if (!await until(() => recs.filter(isIdle).length > 1, 15000)) return false;
  const before = fails(); type(M2);
  if (!await until(() => recs.some((r) => r.type === '_stdin_ack' && r.msg_id === 'sa-m2'), 15000)) return false;
  mark('two'); if (!await until(() => fails() >= before + 3, 15000)) return false;   // the wide line, the first Stop, this message
  type(STOP + '\n' + JSON.stringify({ type: 'queue-op', op: 'remove', id: 'none2' }));
  const formed = await until(() => recs.some((r) => r.type === 'queue_op_result' && r.id === 'none2') && journal().split('waits for that attach').length === 3, 15000); mark('three');
  return formed;
};
const brief = (r) => ({ f: r.f, gave: r.gave, got: r.got.slice(0, 60) + ' … ' + r.got.slice(-160), lives: r.lives, over: r.over, atStop: r.atStop, kept: r.kept, code: r.code, tail: r.tail });

const [w1, w0, wB, p1, p0, k1, k0, kU, n1, nS, nO, b1, b0, e1, e0, l1, l0, h1, h0, c1, c0, f1, f0, j1, j0, o1, o0, g1, g0, x1, x0, u1, u0, t1, t0] = await Promise.all([
  scene(CW_LONG, { person: enter, done: went }), scene(RED_AT_ONCE, { person: enter, done: (s) => s.got().includes('sa-again') }), scene(RED_BOTH, { done: (s) => s.got().includes('M1 the first') }),
  scene(CW_LONG, { given: PARTED, done: (s) => went(s) && back(s) }), scene(RED_AT_ONCE, { given: PARTED, done: (s) => stopped(s) && back(s) }),
  scene(CW_LONG, { given: HANDED, done: went }), scene(RED_NAMED, { given: HANDED, done: went }), scene(RED_UNNAMED, { given: HANDED, done: went }),
  scene(CW_SOON, { given: STAYS, person: types, done: given2 }), scene(RED_STUCK, { given: STAYS, person: types, done: (s) => stopped(s) && back(s), rest: 1500 }), scene(RED_OPEN, { given: STAYS, person: types, done: given2 }),
  scene(CW, { then: LIVES, person: (type) => type(STOP), done: back }), scene(CW_NOBOUND, { then: LIVES, done: (s) => !s.lives(), ms: 3500 }),
  scene(CW_NOBOUND, { then: SILENT, done: (s) => stopped(s) && back(s) }), scene(RED_CLOSE, { then: SILENT, done: stopped, rest: 800 }),
  scene(CW_LONG, { then: BEHIND, done: went }), scene(RED_LATE, { then: BEHIND, done: (s) => /took \d+ bytes of its input/.test(s.journal()) && back(s) }),
  scene(CW_LONG, { says: 'bare', done: stopped }), scene(RED_BARE, { says: 'bare', done: (s) => stopped(s) && back(s) }),
  scene(CW_LONG, { says: 'bare', then: LOST, done: (s) => stopped(s) && back(s) }), scene(RED_CLOSED, { says: 'bare', then: LOST, done: stopped, rest: 800 }),
  scene(CW_LONG, { says: 'bare', then: FULL, done: owed }), scene(RED_FULL, { says: 'bare', then: FULL, done: back }),
  scene(CW_LONG, { says: 'bare', then: KNOWN, counted: true, done: owed }), scene(RED_KNOWN, { says: 'bare', then: KNOWN, counted: true, done: back }),
  scene(CW_LONG, { says: 'bare', then: GIVEN, done: went }), scene(RED_OTHER, { says: 'bare', then: GIVEN, done: (s) => stopped(s) && back(s) }),
  scene(CW_LONG, { says: 'bare', then: HOLDS, stands: 'stand', done: went }), scene(RED_FIRST, { says: 'bare', then: HOLDS, stands: 'stand', done: went }),
  scene(CW_LONG, { then: OVER, done: (s) => s.ended() }), scene(RED_END, { then: OVER, done: (s) => s.ended() }),
  scene(CW_LONG, { then: MAYRUN, done: (s) => s.ended() }), scene(RED_END, { then: MAYRUN, done: (s) => s.ended() }),
  scene(CW_LONG, { then: HUSH, again: OVER2, more: second, done: (s) => s.ended() }), scene(RED_ORDER, { then: HUSH, again: OVER2, more: second, done: (s) => s.ended() }),
]);
const formed = (label, ...rs) => { if (rs.every((r) => Object.values(r.f).every(Boolean))) return true; ok(`NOT FORMED (${label}): the lines were not taken in, their write never failed, the Stop was not done, or what the scene waits for never came`, false, rs.map(brief)); return false; };
const has = (r) => r.got.includes('M1 the first');

console.log('— a Stop behind a message whose write failed (row B-fd49) —');
if (formed('it went on the link', w1, w0, wB)) {
  ok('the message went on the link with a write that failed: a Stop does not put it back, Enter pressed then sends nothing, and the next attach is given the Stop and not the message', w1.gave === '' && !has(w1), brief(w1));
  ok('RED (given back at once, in a copy): it is in the box, Enter sends it again, and it runs twice', w0.gave === 'stop sa-m1' && has(w0), brief(w0));
  ok('RED (left in the line as well, in a copy): the next attach is given it again', has(wB), brief(wB));
}
if (formed('one went and one did not', p1, p0)) {
  ok('two messages in one write that failed, the first went and the second did not: the first stays and its turn is said to be over by nobody here; the second, which the Stop had counted as the program\'s, is back in the box, and was never named as kept', p1.gave === 'stop sa-m1' && p1.kept === '' && p1.over === '0,0' && !/M0 opens|M1 the first/.test(p1.got), brief(p1));
  ok('RED (given back at once, in a copy): both are in the box, and the first runs there', p0.gave === 'stop sa-m0+sa-m1', brief(p0));
}
if (formed('a handed one went', k1, k0, kU)) {
  ok('a message handed into a running turn went: the Stop does not name it as kept while it is asked for; once the word says that it went it is named so, once, and nothing is put back', k1.atStop === '' && k1.kept === 'sa-m1' && k1.gave === '' && !has(k1), brief(k1));
  ok('RED (named at once, in a copy): the Stop says that it was kept before anybody knows', k0.atStop === 'sa-m1' && k0.gave === '', brief(k0));
  ok('RED (not named after it, in a copy): nobody says what became of it', kU.atStop === '' && kU.kept === '' && kU.gave === '', brief(kU));
}
if (formed('it did not go', n1, nO)) {
  ok('it did not go: once the attach has said so it is back in the box, once, by the Stop; no attach is given it; its turn is said to be over by both words, and what the person typed meanwhile goes on', n1.gave === 'stop sa-m1' && !has(n1) && n1.over === '1,1', brief(n1));
  ok("RED (the turn's end not said, in a copy): nobody says that its turn is over", nO.gave === 'stop sa-m1' && nO.over === '0,0', brief(nO));
}
if (formed('it did not go, what waits behind it', nS)) ok('RED (nothing let go behind it, in a copy): what the person typed meanwhile waits for a turn that never runs', nS.gave === 'stop sa-m1' && !nS.got.includes('M2 the second'), brief(nS));
if (formed('the word never comes', b1)) ok('the attach lives on and never says it: after its time the message is back in the box, once, also where Stop was pressed twice', b1.gave === 'stop sa-m1' && b1.lives, brief(b1));
ok('RED (no bound, in a copy): it is nowhere, neither in the box nor sent', b0.f.stopped && b0.gave === '' && b0.lives && !has(b0), brief(b0));
if (formed('the attach ends without a word', e1, e0)) {
  ok('the attach ends without a word: the message is back in the box at that end, no time asked', e1.gave === 'stop sa-m1' && !has(e1), brief(e1));
  ok('RED (that end not taken for its last word, in a copy): it is nowhere', e0.gave === '' && !has(e0), brief(e0));
}
if (formed('the word comes behind the next attach', l1, l0)) {
  ok('the attach is over, the next one has begun, and only then it is said that the message went: it is not put back', l1.gave === '' && !has(l1), brief(l1));
  ok('RED (that word not heard, in a copy): it is put back all the same', l0.gave === 'stop sa-m1', brief(l0));
}
if (formed('all but its line end', h1, h0)) {
  ok('all of it went but its line end: it is not put back, and that end is the first thing the next attach is given, before the Stop', h1.gave === '' && h1.got.startsWith('\n') && !has(h1), brief(h1));
  ok('RED (not told apart, in a copy): it is put back', h0.gave === 'stop sa-m1' && !h0.got.startsWith('\n'), brief(h0));
}
if (formed('all but its line end, that program takes no more', c1, c0)) {
  ok('…that program takes nothing more: the end cannot follow, so the message never ran, and it is put back', c1.gave === 'stop sa-m1' && !has(c1), brief(c1));
  ok('RED (not asked, in a copy): it is nowhere', c0.gave === '' && !has(c0), brief(c0));
}
if (formed('all but its line end, too much waits on that machine', f1, f0)) {
  ok('…that machine turned the end away because too much waits there: the message waits there too and will run, so it is not put back, and its end is the first thing the next attach is given', f1.gave === '' && f1.got.startsWith('\n') && !has(f1), brief(f1));
  ok('RED (taken for a program that takes nothing more, in a copy): it is put back', f0.gave === 'stop sa-m1', brief(f0));
}
if (formed('all but its line end, known before the Stop', j1, j0)) {
  ok('…that was said before the Stop: judged by the same three ways, it is not put back, and its end is the first thing the next attach is given', j1.gave === '' && j1.got.startsWith('\n') && !has(j1), brief(j1));
  ok('RED (judged by its count alone, in a copy): it is put back', j0.gave === 'stop sa-m1', brief(j0));
}
if (formed('all but its line end, the next attach was given something', o1, o0)) {
  ok('…the next attach was given something before the word came: the agent there has ended the line itself, so the message went, and it is not put back', o1.gave === '' && !o1.got.startsWith('\n') && !has(o1), brief(o1));
  ok('RED (put back where another attach has begun, in a copy): it is in the box and runs there', o0.gave === 'stop sa-m1', brief(o0));
}
if (formed('all but its line end, the next attach was given nothing yet', g1, g0)) {
  ok('…the next attach has begun and was given nothing yet: that end is the first thing it is given', g1.gave === '' && g1.got.startsWith('\n') && !has(g1), brief(g1));
  ok('RED (its end not given to that one, in a copy): the first thing there is another line', g0.gave === '' && !g0.got.startsWith('\n'), brief(g0));
}
if (formed("the wrapper's own end", x1, x0)) {
  ok('the conversation there has ended and the word never comes: the message is put back with that end', x1.gave === 'exit sa-m1' && x1.code === 0, brief(x1));
  ok('RED (not asked at that end, in a copy): it is gone without a word', x0.gave === '' && x0.code === 0, brief(x0));
}
if (formed("the wrapper's own end, the program may still run", u1, u0)) {
  ok('…that conversation may still run there: the message is put back by the cause that says so', u1.gave === 'unread sa-m1' && u1.code === 0, brief(u1));
  ok('RED (not asked at that end, in a copy): it is gone without a word', u0.gave === '' && u0.code === 0, brief(u0));
}
if (formed("the wrapper's own end, two attaches asked", t1, t0)) {
  ok('two messages on two attaches, neither of which has said its word at that end: they come back in the order they were typed', t1.gave === 'exit sa-m1+sa-m2', brief(t1));
  ok('RED (each in front of the one before it, in a copy): the later one stands first', t0.gave === 'exit sa-m2+sa-m1', brief(t0));
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
