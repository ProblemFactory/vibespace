#!/usr/bin/env node
// test-wrapper-input-counted — WHAT WENT ON A LINK AND WHAT ARRIVED ARE TWO COUNTS (row B-4816, 主开发 r18297). The whole road, over the real agent: scripts/test-wrapper-input-arrived.mjs.
// Here (a) what an agent keeps of each attach's input, alone (src/agentd/attach-roads.js inputRows); (b) the real wrapper (data/bin/chat-wrapper.js, its pauses between two attaches made
// short) at a STAND-IN LINK that says both counts as the plan has it: its own last word first (`took N bytes of its input`), then, as the next link, what that machine knows of it
// (`earlier input NAME: A bytes arrived, T taken`). No wire brings these moments about at will:
//  ① the link says that a line lacks its end alone, and nothing of it came: it goes whole, with no loose end · ② it came without its end, and its program takes nothing more: the box, no loose end
//  ③ its write failed though it went, and it never came: it goes again · ④ …with a Stop behind it, which had asked for that word: the box · ⑤ the link's word came before the write was told
//  as failed: again · ⑥ its write failed, the link went without a word, and it did come: not again · a RED each
// Every step waits for what happened, never for a time. A scene that does not form is one red line by that name.
// Run: node scripts/test-wrapper-input-counted.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const { ok, report } = checker();
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const AR = createRequire(import.meta.url)(path.join(REPO, 'src/agentd/attach-roads.js'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LONG = 20000;   // how long an answer that must come is waited for (a full machine)
const until = async (fn, ms = LONG, step = 15) => { const end = Date.now() + ms; for (;;) { const v = fn(); if (v) return v; if (Date.now() > end) return v; await sleep(step); } };

const T = scratchDir('input-counted'), kids = [];
process.on('exit', () => { for (const c of kids) if (c.exitCode === null && c.signalCode === null) { try { c.kill('SIGKILL'); } catch { } } });
const HOMEN = path.join(T, 'home'); fs.mkdirSync(HOMEN, { recursive: true });   // never the person's HOME
const CLEAN = { ...process.env, HOME: HOMEN, VIBESPACE_SKIP_AGENT_HOOKS: '1' };   // the wrapper never calls the real prompt-context / stop-check API
for (const k of Object.keys(CLEAN)) if (/^CLAUDE_|^VIBESPACE_(?!SKIP_AGENT_HOOKS)/.test(k)) delete CLEAN[k];

// ── what an agent knows, alone (src/agentd/attach-roads.js inputRows) ──
{
  const R = AR.inputRows(), told = [], a = R.open('s', { name: 'a', asks: [] }).row;
  a.arrived = 9; a.taken = 4;
  const by = (who) => (r) => told.push(`${who}: ${JSON.stringify(r)}`), one = R.open('s', { name: 'b', asks: ['a', 'never', 'b', 7, 'a'] }, by('b')), two = R.open('s', { name: 'c', asks: ['a', 'b'] }, by('c')); R.lost(a, 'EPIPE');
  ok(JSON.stringify(one.said) === '[{"name":"a","arrived":9,"taken":4}]' && a.closed === true && JSON.stringify(two.said.map((r) => r.name)) === '["a","b"]' && told.sort().join() === ['b', 'c'].map((w) => `${w}: {"name":"a","arrived":9,"taken":4,"code":"EPIPE"}`).join(),
    'an open is told what is known of the attaches it asks for, one that nobody knows left out; asked closes; a later loss is said to the ones that asked', { one: one.said, two: two.said, told });
  const many = Array.from({ length: 6 }, (_, i) => 'm' + i); for (const name of many) R.open('t', { name });
  ok(R.open('t', { name: 'n', asks: many }).said.map((r) => r.name).join() === 'm0,m1,m2,m3', 'no more than four are asked for');
  R.drop('s');
  ok(!R.open('s', { name: 'f', asks: ['a', 'b', 'c'] }).said.length && [null, 'x', {}, { name: 7 }, { name: 'a b' }, { name: '' }].every((x) => R.open('u', x).row === null), 'a conversation that is over leaves none, and an attach without a name has none');
}

// ── the wrapper, and its copies ──
const FILE = 'data/bin/chat-wrapper.js', wrapperSrc = fs.readFileSync(path.join(REPO, FILE), 'utf8'), MUT = mutantCopies('input-counted', REPO);
const QUICK = anchored(anchored(wrapperSrc, 'const delay = [1000, 2000, 5000, 10000, 30000]', 'const delay = [30, 30, 30, 30, 30]', 'short pauses between two attaches'), 'const ASK_MS = DEAD_READ_MS + 500,', 'const ASK_MS = 20000,', 'the time a Stop gives a link for its last word');
// ── …and in an order nobody sent: the open of a link that died is heard BEHIND a newer one's. The newer one's row stays, and the word of a loss comes to the one that stands; many links that hold
// nothing push out none that is asked for ──
const ROADS = 'src/agentd/attach-roads.js', roadsSrc = fs.readFileSync(path.join(REPO, ROADS), 'utf8'), other = (tag, from, to, what) => MUT.load(ROADS, anchored(roadsSrc, from, to, what), tag);
const order = (A) => {
  const R = A.inputRows(), told = [], by = (who) => () => told.push(who), l1 = R.open('v', { name: 'l1' }).row, l3 = R.open('v', { name: 'l3', asks: ['l1'] }, by('l3')).row; l3.arrived = 5;
  R.open('v', { name: 'l2', asks: ['l1'] }, by('l2')); R.lost(l1, 'EPIPE');
  const said = R.open('v', { name: 'l4', asks: ['l1', 'l3'] }).said.map((r) => `${r.name} ${r.arrived}`).join();
  R.open('w', { name: 'held' }); for (let i = 0; i < 40; i++) R.open('w', { name: 'x' + i, asks: ['held'] });
  return { said, told: told.sort().join(), held: R.open('w', { name: 'y', asks: ['held', 'x0', 'x39'] }).said.map((r) => r.name).join() };
};
const O = order(AR), O1 = order(other('at-once', 'if (rows.size <= INPUT_ROWS) break;', 'if (asked.has(rows.get(name)) || name === row.name) break;', 'the rows nobody asks for kept a while')),
  O2 = order(other('one-tell', 'r.tell = [tell, ...r.tell].slice(0, 2);', 'r.tell = [tell];', 'the last two told')), O3 = order(other('by-age', 'asked.add(r); last(r); }', 'asked.add(r); }', 'an asked one put behind the others'));
ok(O.said === 'l1 0,l3 5' && O.told === 'l2,l3' && O.held === 'held,x39', "an open heard behind a newer one's takes nothing from it: its row is known, the loss is said to it; forty links that hold nothing push out none that is asked for, and go themselves", O);
ok(O1.said === 'l1 0', "RED (the rows nobody asks for go at once): the newer one's row is gone", O1);
ok(O2.told === 'l2', 'RED (told to the last one heard alone): the one that stands is not told', O2);
ok(O3.held === 'x39', 'RED (an asked one goes by its age): the one that holds a line is pushed out', O3);

const red = (tag, from, to, what) => MUT.write(FILE, anchored(QUICK, from, to, what), tag);
const CW = MUT.write(FILE, QUICK, 'quick');
const RED_LOOSE = red('loose', '    dropEnd(r.line);\n    if (isStop', '    if (isStop', 'its end taken out of the line');
const RED_LOOSE2 = red('loose2', 'f.code = code; for (const r of f.rows) dropEnd(r.line); }', 'f.code = code; }', '…where its program takes nothing more');
const RED_FAILED = red('failed', 'f.rows = went(f.rows.concat(failed), took);', 'f.rows = went(f.rows, took);', 'one whose write failed kept for the count');
const RED_ASKED = red('asked', '  if (f.lostAfter === null && f.said === null) f.rows.push(r);', '  ', 'one a Stop asked for kept for the count');
const RED_LATER = red('later', '{ if (end - f.took <= 1) f.rows.push({ line, end, size }); if (end > f.took) sayCut', '{ if (end > f.took) sayCut', 'one the word overtook kept for the count');
const RED_AGAIN = red('again', 'if (i >= 0) inputQueue.splice(i, 1); return i >= 0; })).sort(', 'return i >= 0; })).sort(', 'one that came taken out of the line');

// ── the stand-in link. Its first run reads so many whole lines (`reads`) and may close its input for real (`shuts`), so that the write of what stands behind them fails as a whole; `lacks`: that much
// less went, and came, than it read · `first`: it says its word before its input ends · `hush`: it says none. The next one: `came`, else nothing did · `code`: that program takes nothing more ──
const LINK = `const fs = require('fs'), d = process.env.IL_DIR, P = JSON.parse(process.env.IL_PLAN), file = (n) => d + '/' + n, once = (n, then) => { const t = setInterval(() => { if (fs.existsSync(file(n))) { clearInterval(t); then(); } }, 10); };
const word = (w) => fs.writeSync(2, '[agentd-attach] ' + w + '\\n'), stands = () => word('attached sid=x pid=1 existing=true offset=0'), took = (n) => word('took ' + n + ' bytes of its input'); setTimeout(() => process.exit(0), 60000);
if (!fs.existsSync(file('runs'))) {
  fs.writeFileSync(file('runs'), ''); stands(); process.stdout.write(JSON.stringify({ type: 'system', subtype: 'session_state_changed', state: 'idle' }) + '\\n');
  once('go', () => { let n = P.size || 0, at = 0; const x = Buffer.alloc(65536);
    for (let seen = 0; seen < P.reads;) { const k = fs.readSync(0, x, 0, x.length); if (!k) break; for (let i = 0; i < k && seen < P.reads; i++) if (x[i] === 10) { seen++; n = at + i + 1; } at += k; }
    fs.writeFileSync(file('went'), String(n)); if (P.shuts) fs.closeSync(0); if (P.first) took(n - P.lacks);
    once('word', () => { if (!P.first && !P.hush) took(n - P.lacks); process.exit(3); }); });
} else {
  const n = Number(fs.readFileSync(file('went'), 'utf8')) - P.lacks, name = String(process.env.VIBESPACE_INPUT_NAMES).split(' ')[1]; fs.writeFileSync(file('asked'), String(name));
  if (name) word('earlier input ' + name + ': ' + (P.came ? n : 0) + ' bytes arrived, ' + (P.came && !P.code ? n : 0) + ' taken' + (P.code ? ' (' + P.code + ')' : '')); stands();
  process.stdin.on('data', (b) => fs.appendFileSync(file('in'), b)); process.stdin.on('end', () => process.exit(0));
}`;
const LINK_FILE = path.join(T, 'link.cjs'); fs.writeFileSync(LINK_FILE, LINK);   // a file, never `-e`: the wrapper lays its own flags behind the command, and node would take them for its own words
let WMEM = 212992; try { WMEM = Math.max(WMEM, Number(fs.readFileSync('/proc/sys/net/core/wmem_default', 'utf8')) || 0); } catch { }   // what a child's input holds unread on this machine: «wider than every pipe» is told from it
const names = (text) => text.split('\n').slice(0, -1).map((l) => { try { const o = JSON.parse(l); return o.type === 'user' ? o.webui_msg_id || o.message.content[0].text.split(' ')[0] : o.request_id; } catch { return l === '' ? 'end' : 'half'; } });
const asks = (id, subtype = 'mcp_status', pad = undefined) => JSON.stringify({ type: 'control_request', request_id: id, request: { subtype, pad } });
const said = (id, words) => JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: `${id} ${words}` }] }, webui_msg_id: id });

/** the lines given, what the plan has the link say of them, a Stop before its word (`stop`): → what the next link was given, and what is back in the box */
let seq = 0;
const scene = async (plan, lines, { wrapper = CW, stop = false } = {}) => {
  const d = path.join(T, 's-' + ++seq), f = {}, mark = (n) => fs.writeFileSync(path.join(d, n), ''), text = (n) => { try { return fs.readFileSync(path.join(d, n), 'utf8'); } catch { return ''; } }; fs.mkdirSync(d);
  const w = spawn(process.execPath, [wrapper, path.join(d, 's.buf'), path.join(d, 's.json'), process.execPath, LINK_FILE], { env: { ...CLEAN, VIBESPACE_REMOTE_SID: 'ic', IL_DIR: d, IL_PLAN: JSON.stringify({ reads: 0, lacks: 0, ...plan }) }, stdio: ['pipe', 'pipe', 'pipe'] });
  kids.push(w); const recs = []; let part = ''; w.stdout.on('data', (x) => { part += x; for (let i; (i = part.indexOf('\n')) >= 0; part = part.slice(i + 1)) { try { recs.push(JSON.parse(part.slice(0, i))); } catch { } } }); w.stderr.on('data', () => { }); w.stdin.on('error', () => { });
  const journal = () => text('chat-wrapper.log'), type = (...l) => w.stdin.write(l.join('\n') + '\n'), last = JSON.parse(lines.at(-1));
  const came = async (fn) => !!(await until(fn, Object.values(f).every((v) => v === true) ? LONG : 300));   // a scene that has not formed waits for nothing more
  f.up = await came(() => recs.some((r) => r.type === 'system' && r.subtype === 'session_state_changed') && /attached sid=/.test(journal())); type(...lines);
  f.given = await came(() => recs.some((r) => r.type === '_stdin_ack' && r.msg_id === (last.webui_msg_id || last.request_id))); mark('go'); f.went = await came(() => text('went'));
  if (plan.shuts) f.failed = await came(() => /the line is queued for the reconnect/.test(journal()));
  if (plan.first) f.word = await came(() => /took \d+ bytes of its input/.test(journal()));
  if (stop) { type(asks('stop', 'interrupt')); f.stopped = await came(() => /interrupt: dropped/.test(journal())); }
  mark('word'); f.next = await came(() => text('asked'));
  type(asks('p1')); f.probe = await came(() => names(text('in')).includes('p1'));   // the probe: all that was to be given before it has been given
  const r = { f, got: names(text('in')).filter((x) => !/^w\d$/.test(x)).join(), box: recs.filter((x) => x.type === 'queue_dropped').flatMap((x) => (x.items || []).map((it) => `${it.msgId} ${x.by}`)).join(), tail: journal().split('\n').filter((l) => /input |interrupt|reconnect|exited|stderr/.test(l)).slice(-9).map((l) => l.slice(25, 200)) };
  if (w.exitCode === null) w.kill('SIGKILL'); return r;
};
const wide = (n) => 'x'.repeat(n * WMEM), M = said('m1', 'a message'), WIDE = said('m1', wide(3));
const FAILS = [asks('w0', 'mcp_status', wide(3)), M, asks('w2', 'mcp_status', wide(6))], TWO = { reads: 2, shuts: true };   // the first is wider than every pipe leaves alone: what stands behind it goes in ONE write, and fails as one
const PLANS = {
  one: [{ reads: 1, lacks: 1 }, [M], {}, RED_LOOSE], two: [{ reads: 1, lacks: 1, came: true, code: 'EPIPE' }, [M], {}, RED_LOOSE2], three: [TWO, FAILS, {}, RED_FAILED], four: [TWO, FAILS, { stop: true }, RED_ASKED],
  five: [{ size: Buffer.byteLength(WIDE) + 4096, first: true }, [WIDE], {}, RED_LATER],   // `size`: no less than that line is; the link reads none of it, so its write is not over when the word comes
  six: [{ ...TWO, hush: true, came: true }, FAILS, {}, RED_AGAIN],
};
const X = {}, R = {};
await Promise.all(Object.entries(PLANS).flatMap(([k, [plan, lines, o, wrapper]]) => [scene(plan, lines, o).then((r) => { X[k] = r; }), scene(plan, lines, { ...o, wrapper }).then((r) => { R[k] = r; })]));
const bad = Object.entries(X).concat(Object.entries(R).map(([k, r]) => ['RED ' + k, r])).filter(([, r]) => !Object.values(r.f).every((v) => v === true)).map(([k, r]) => [k, r.f, r.tail]);
ok(bad.length === 0, `(the scenes formed: ${Object.keys(X).length + Object.keys(R).length})`, bad);
const is = (r, got, box) => r.got === got && r.box === box;
ok(is(X.one, 'm1,p1', ''), '① the link says that a line lacks its end alone, that machine says that nothing of it came: it goes whole, and no loose end with it', X.one);
ok(is(R.one, 'm1,end,p1', '') || is(R.one, 'end,m1,p1', ''), 'RED ① (its end left in the line): a loose end goes too', R.one);
ok(is(X.two, 'p1', 'm1 unread'), '② it came without its end, and its program takes nothing more: it is in the box, and its end is not given', X.two);
ok(is(R.two, 'end,p1', 'm1 unread'), 'RED ② (that end left in the line): the message is in the box, and its end goes', R.two);
ok(is(X.three, 'm1,p1', ''), '③ its write failed, the link says that it went, and it never came: it goes again', X.three);
ok(is(R.three, 'p1', ''), 'RED ③ (one whose write failed not kept for the count): it is nowhere', R.three);
ok(is(X.four, 'stop,p1', 'm1 stop'), '④ …with a Stop behind it, which had asked for that word: it is in the box, the Stop goes', X.four);
ok(is(R.four, 'stop,p1', ''), 'RED ④ (one a Stop asked for not kept for the count): it is nowhere', R.four);
ok(is(X.five, 'm1,p1', ''), "⑤ the link's word comes before the write is told as failed, and nothing came: it goes again", X.five);
ok(is(R.five, 'p1', ''), 'RED ⑤ (one that the word overtook not kept for the count): it is nowhere', R.five);
ok(is(X.six, 'p1', ''), '⑥ its write failed, the link went without a word, and it did come: it is not given again', X.six);
ok(is(R.six, 'm1,p1', ''), 'RED ⑥ (left in the line for the next link): it goes a second time', R.six);
report();
