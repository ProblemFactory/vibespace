#!/usr/bin/env node
// test-wrapper-input-counted — WHAT WENT ON A LINK AND WHAT ARRIVED ARE TWO COUNTS (row B-4816, 主开发 r18297). The whole road, over the real agent: scripts/test-wrapper-input-arrived.mjs.
// Here (a) what an agent keeps of each attach's input, alone (src/agentd/attach-roads.js inputRows); (b) the real wrapper (data/bin/chat-wrapper.js, its pauses between two attaches made
// short) at a STAND-IN LINK that says both counts as the plan has it: its own last word first (`took N bytes of its input`), then, as the next link, what that machine knows of it
// (`earlier input NAME: A bytes arrived, T taken`). No wire brings these moments about at will:
//  ① the link says that a line lacks its end alone, and nothing of it came: it goes whole, with no loose end · ② it came without its end, and its program takes nothing more: the box, no loose end
//  ③ its write failed though it went, and it never came: it goes again · ④ …with a Stop behind it, which had asked for that word: the box · ⑤ the link's word came before the write was told
//  as failed: again · ⑥ its write failed, the link went without a word, and it did come: not again · a RED each
//  WHAT GOES AGAIN IS A MESSAGE, NOT EVERY LINE (主开发 r18329, r18349): ⑦ two rewinds do not go again, a mode, an Allow and a continue that VibeSpace wrote by itself do, by that machine's count and by the
//  link's own word · ⑧ a continue that a person pressed goes, whatever stands behind it · ⑨ an Allow with a Stop behind it, on the link or typed while the next one does not stand yet, is taken off · ⑩ a continue
//  alone goes with the next attach, whether the one it was given to stood or not · ⑪ that machine's first output is heard before its answer · ⑫ its answer comes behind the silence for which the link was given what
//  waits: the box · ⑬ a continue with a Stop behind it is dropped, and the person's next message reaches the program · ⑭ …with a held command behind it: that one goes, before what is typed later · ⑮ …with a
//  message behind it, by both counts: that message goes again and opens the turn, so a held command waits for its end · ⑯ …with a rewind, or a pressed continue, behind it · ⑰ a line's end alone that did not
//  arrive, told behind that silence: the line is not in the box, and gets its end · ⑱ a line in the box is there once, whatever becomes of its end · ⑲ a continue that waits for the next link when a Stop comes is dropped too,
//  and that turn is said to be over · a RED each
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
const QUICK = anchored(anchored(anchored(wrapperSrc, 'const delay = [1000, 2000, 5000, 10000, 30000]', 'const delay = [30, 30, 30, 30, 30]', 'short pauses between two attaches'), 'const ASK_MS = DEAD_READ_MS + 500,', 'const ASK_MS = 20000,', 'the time a Stop gives a link for its last word'),
  'const SETTLE_BOUND_MS = 2000;', 'const SETTLE_BOUND_MS = 50;', "the bound of a Stop's window in which the program owes nothing");
// ── …and in an order nobody sent: the open of a link that died is heard BEHIND a newer one's. The newer one's row stays, and the word of a loss comes to the one that stands; many links that hold
// nothing push out none that is asked for ──
const ROADS = 'src/agentd/attach-roads.js', roadsSrc = fs.readFileSync(path.join(REPO, ROADS), 'utf8'), other = (tag, from, to, what) => MUT.load(ROADS, anchored(roadsSrc, from, to, what), tag);
const order = (A) => {
  const R = A.inputRows(), told = [], by = (who) => () => told.push(who), l1 = Object.assign(R.open('v', { name: 'l1' }).row, { arrived: 3 }), l3 = R.open('v', { name: 'l3', asks: ['l1'] }, by('l3')).row; l3.arrived = 5;
  R.open('v', { name: 'l2', asks: ['l1'] }, by('l2')); R.lost(l1, 'EPIPE');
  const dead = [l1.tell.length], said = R.open('v', { name: 'l4', asks: ['l1', 'l3'] }).said.map((r) => `${r.name} ${r.arrived}`).join(); dead.push(l1.tell.length);
  R.open('w', { name: 'held' }); for (let i = 0; i < 40; i++) R.open('w', { name: 'x' + i, asks: ['held'] });
  const all = R.open('z', { name: 'z1' }).row, had = []; all.arrived = 7; R.open('z', { name: 'z2', asks: ['z1'] }, () => had.push('z2')); R.took(all, 7); const kept = all.tell.length; R.lost(all, 'over');
  return { had: had.join(), kept, dead: dead.join(), said, told: told.sort().join(), held: R.open('w', { name: 'y', asks: ['held', 'x0', 'x39'] }).said.map((r) => r.name).join() };
};
const O = order(AR), O1 = order(other('at-once', 'if (rows.size <= INPUT_ROWS) break;', 'if (asked.has(rows.get(name)) || name === row.name) break;', 'the rows nobody asks for kept a while')),
  O2 = order(other('one-tell', 'r.tell = owes(r) && !r.code ? [tell, ...r.tell].slice(0, 2) : [];', 'r.tell = [tell];', 'the last two told')), O4 = order(other('for-ever', ' if (row.closed && !owes(row)) row.tell = [];', '', 'nobody told of one the program has whole')), O3 = order(other('by-age', 'asked.add(r); last(r); }', 'asked.add(r); }', 'an asked one put behind the others')),
  O5 = order(other('lost-kept', 'tell(words(row)); row.tell = []; }', 'tell(words(row)); }', 'nothing kept of who was told')), O6 = order(other('lost-asked', 'owes(r) && !r.code ?', 'owes(r) ?', 'nor of who asks later'));
ok(O.said === 'l1 3,l3 5' && O.told === 'l2,l3' && O.held === 'held,x39', "an open heard behind a newer one's takes nothing from it: its row is known, the loss is said to it; forty links that hold nothing push out none that is asked for, and go themselves", O);
ok(O1.said === 'l1 3', "RED (the rows nobody asks for go at once): the newer one's row is gone", O1);
ok(O2.told === 'l2', 'RED (told to the last one heard alone): the one that stands is not told', O2);
ok(O3.held === 'x39', 'RED (an asked one goes by its age): the one that holds a line is pushed out', O3);
ok(O.had === '' && O.kept === 0 && O4.had === 'z2' && O4.kept === 1, 'a closed row that the program has whole keeps nothing of the link that asked for it, and nobody is told of it any more; RED (kept): that link stays held by it', { O, O4 });
ok(O.dead === '0,0' && O5.dead === '2,0' && O6.dead === '0,1', 'nor does one that was lost: whoever asked for it was told, whoever asks later reads it in the answer; RED (kept), RED (the later one kept)', { O, O5, O6 });

const red = (tag, from, to, what) => MUT.write(FILE, anchored(QUICK, from, to, what), tag);
const CW = MUT.write(FILE, QUICK, 'quick');
const RED_LOOSE = red('loose', '  for (const r of past) dropEnd(r.line);\n', '', 'its end taken out of the line');
const RED_LOOSE2 = red('loose2', 'f.code = code; for (const r of f.rows) dropEnd(r.line); }', 'f.code = code; }', '…where its program takes nothing more');
const RED_FAILED = red('failed', 'f.rows = went(f.rows.concat(failed), took);', 'f.rows = went(f.rows, took);', 'one whose write failed kept for the count');
const RED_ASKED = red('asked', '  if (f.lostAfter === null && f.said === null) f.rows.push(r);', '  ', 'one a Stop asked for kept for the count');
const RED_LATER = red('later', '{ if (end - f.took <= 1) f.rows.push({ line, end, size }); if (end > f.took) sayCut', '{ if (end > f.took) sayCut', 'one the word overtook kept for the count');
const RED_AGAIN = red('again', 'if (i >= 0) inputQueue.splice(i, 1); return i >= 0; };', 'return i >= 0; };', 'one that came taken out of the line');
const MOVED = '(isNobodys(o) && (stopped || !(jumpAwait && jumpAwait.line === line) && (isJumps(o) || moved || typed())))';
const RED_KINDS = red('kinds', '((stopped && isAllow(o)) || isRewind(o) || ' + MOVED + ')', 'false', 'the lines that held at their moment alone'), RED_OWN_WORD = red('own-word', 'const past = goAgain(f, rows);', 'const past = { goes: rows.length, back: [] }; inputQueue.unshift(...rows.map((r) => r.line));', "…by the link's own word too");
const RED_PRESSED = red('pressed', '&& o.webui_pressed !== true;', ';', 'one that a person pressed'), RED_ALONE = red('alone', MOVED, 'isNobodys(o)', 'one with nothing behind it');
const RED_GOON = red('goon', '  if (late.length) goOn();\n', '', 'what waited behind it goes on'), RED_OPENS = red('opens', '  if (next) { turnBusy = awaitingStart = true; openers = [{ line: next, gone: false }]; }\n', '', 'the message behind it opens the turn');
const RED_OPENS2 = MUT.write(FILE, anchored(anchored(QUICK, '  if (next) { turnBusy = awaitingStart = true; openers = [{ line: next, gone: false }]; }\n', '', 'the message behind it opens the turn'), 'if (d) sure(d); }', 'if (d) doubts.delete(d.id); }', '…and one handed over into a turn that is over is owed one of its own'), 'opens2');
const RED_BLIND = red('blind', MOVED, '(isNobodys(o) && stopped)', 'the person has gone on'), RED_REWOUND = red('rewound', 'const goesOn = (o) => isRewind(o) || ', 'const goesOn = (o) => ', '…by a rewind too');
const LATE_END = "if (r.line) refuseLine(r.line, 'unread'); else if (!feed.at) sendChild(r.line); }", RED_LATE_END = red('late-end', LATE_END, "refuseLine(r.line, 'unread'); }", 'an end alone is no line');
const RED_LATE_NONE = red('late-none', LATE_END, "if (r.line) refuseLine(r.line, 'unread'); }", 'that end given where nothing else was'), RED_LATE_TWICE = red('late-twice', '{ dropEnd(r.line); if (r.line)', '{ if (r.line)', 'its end goes with it');
const RED_TYPED = red('typed', 'if ((isAllow(o) || isNobodys(o)) && remoteExited === null &&', 'if (false &&', 'an Allow that waits taken off by a Stop'), RED_WAITS_ON = red('waits-on', 'if ((isAllow(o) || isNobodys(o)) && remoteExited', 'if (isAllow(o) && remoteExited', '…and a continue of our own');
const RED_FIRST = red('first', 'if (feed.asks.size) setImmediate(() => { if (me === child) openFeed(); }); else openFeed();', 'openFeed();', 'the answer read before anything is given');
const SILENT = 'if (!silent) { notKnown(', RED_SILENT = red('silent', SILENT, '{ notKnown(', 'a link that said nothing'), RED_INTIME = red('in-time', '(f.silent ? countLate : countArrived)(f, arrived);', 'countArrived(f, arrived);', 'a late answer told from one in time');

// ── the stand-in link. Its first run reads so many whole lines (`reads`) and may close its input for real (`shuts`), so that the write of what stands behind them fails as a whole; `lacks`: that much
// less went, and came, than it read (`all` of it) · `first`: it says its word before its input ends · `hush`: it says none · `dumb`: it never stands. The next one: `came`, else nothing did · `code`: that program
// takes nothing more · `waits`: it stands once the suite says so · `early`: …and its program's output is there first · `late`: it says nothing before it was given a line · `two`: one more link stands between
// these two, which says nothing before it was given a line and has it from nobody: «ends»: it stands then, and goes without a word · «loses»: it says that nothing of the first came, and that its program takes nothing more ──
const LINK = `const fs = require('fs'), d = process.env.IL_DIR, P = JSON.parse(process.env.IL_PLAN), file = (n) => d + '/' + n, once = (n, then) => { const t = setInterval(() => { if (fs.existsSync(file(n))) { clearInterval(t); then(); } }, 10); };
const word = (w) => fs.writeSync(2, '[agentd-attach] ' + w + '\\n'), stands = () => word('attached sid=x pid=1 existing=true offset=0'), took = (n) => word('took ' + n + ' bytes of its input'); setTimeout(() => process.exit(0), 60000);
if (!fs.existsSync(file('runs'))) {
  fs.writeFileSync(file('runs'), 'up'); if (P.dumb) once('word', () => { fs.writeFileSync(file('went'), '0'); process.exit(3); }); else { stands(); process.stdout.write(JSON.stringify({ type: 'system', subtype: 'session_state_changed', state: 'idle' }) + '\\n');
  once('go', () => { let n = P.size || 0, at = 0; const x = Buffer.alloc(65536);
    for (let seen = 0; seen < P.reads;) { const k = fs.readSync(0, x, 0, x.length); if (!k) break; for (let i = 0; i < k && seen < P.reads; i++) if (x[i] === 10) { seen++; n = at + i + 1; } at += k; }
    fs.writeFileSync(file('went'), String(n)); if (P.shuts) fs.closeSync(0); if (P.first) took(n - P.lacks);
    once('word', () => { if (!P.first && !P.hush) took(P.lacks === 'all' ? 0 : n - P.lacks); process.exit(3); }); }); }
} else if (P.two && !fs.existsSync(file('two'))) {
  fs.writeFileSync(file('two'), ''); const name = String(process.env.VIBESPACE_INPUT_NAMES).split(' ')[1];
  process.stdin.once('data', () => { if (P.two === 'ends') { stands(); once('end2', () => process.exit(3)); } else { word('earlier input ' + name + ': 0 bytes arrived, 0 taken'); word('input lost after byte 0 (EPIPE)'); process.exit(3); } });
} else {
  const n = Number(fs.readFileSync(file('went'), 'utf8')) - P.lacks, names = String(process.env.VIBESPACE_INPUT_NAMES).split(' ').slice(1); fs.writeFileSync(file('asked'), String(names[0]));
  const answer = () => { if (P.early) process.stdout.write(JSON.stringify({ type: 'system', subtype: 'status' }) + '\\n'); names.forEach((name, i) => word('earlier input ' + name + ': ' + (P.came && !i ? n : 0) + ' bytes arrived, ' + (P.came && !i && !P.code ? n : 0) + ' taken' + (P.code ? ' (' + P.code + ')' : ''))); stands(); fs.writeFileSync(file('said'), ''); };
  if (P.waits || P.early) once('stand', answer); else if (!P.late) answer();
  process.stdin.on('data', (b) => { fs.appendFileSync(file('in'), b); if (P.late && !fs.existsSync(file('said'))) answer(); }); process.stdin.on('end', () => process.exit(0));
}`;
const LINK_FILE = path.join(T, 'link.cjs'); fs.writeFileSync(LINK_FILE, LINK);   // a file, never `-e`: the wrapper lays its own flags behind the command, and node would take them for its own words
let WMEM = 212992; try { WMEM = Math.max(WMEM, Number(fs.readFileSync('/proc/sys/net/core/wmem_default', 'utf8')) || 0); } catch { }   // what a child's input holds unread on this machine: «wider than every pipe» is told from it
const names = (text) => text.split('\n').slice(0, -1).map((l) => { try { const o = JSON.parse(l); return o.type === 'user' ? o.webui_msg_id || o.message.content[0].text.split(' ')[0] : o.request_id || o.response.request_id; } catch { return l === '' ? 'end' : 'half'; } });
const asks = (id, subtype = 'mcp_status', pad = undefined) => JSON.stringify({ type: 'control_request', request_id: id, request: { subtype, pad } });
const ours = (id, more = {}) => JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: `${id} go on` }] }, webui_origin: 'auto-resume', ...more }), YES = JSON.stringify({ type: 'control_response', response: { subtype: 'success', request_id: 'yes', response: { behavior: 'allow', updatedInput: {} } } });
const said = (id, words) => JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: `${id} ${words}` }] }, webui_msg_id: id });
const steers = (id) => JSON.stringify({ ...JSON.parse(said(id, 'and this')), webui_steer: true }), command = (id) => JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: '/compact' }] }, webui_msg_id: id });   // one handed into the turn that runs, one that waits for its end

/** the lines given, what the plan has the link say of them, a Stop before its word (`stop`; `then`: once the next one has begun), that count read before anything more is typed (`counted`), and one more message behind the probe (`later`; `shut`: once a Stop's window is closed): →
 *  what the next link was given, what is back in the box, the requests answered as failed, how many answers are said not to have arrived, the lines of VibeSpace's own that ended in the journal, how often a turn is said
 *  to be over that no program began (`idle`) */
let seq = 0;
const scene = async (plan, lines, { wrapper = CW, stop = false, then = false, later = null, counted = !!later, shut = false, red = false } = {}) => {
  const d = path.join(T, 's-' + ++seq), f = {}, mark = (n) => fs.writeFileSync(path.join(d, n), ''), text = (n) => { try { return fs.readFileSync(path.join(d, n), 'utf8'); } catch { return ''; } }; fs.mkdirSync(d);
  const w = spawn(process.execPath, [wrapper, path.join(d, 's.buf'), path.join(d, 's.json'), process.execPath, LINK_FILE, ...(plan.late || plan.two ? ['ServerAliveInterval=0.05'] : [])], { env: { ...CLEAN, VIBESPACE_REMOTE_SID: 'ic', IL_DIR: d, IL_PLAN: JSON.stringify({ reads: 0, lacks: 0, ...plan }) }, stdio: ['pipe', 'pipe', 'pipe'] });
  kids.push(w); const recs = []; let part = ''; w.stdout.on('data', (x) => { part += x; for (let i; (i = part.indexOf('\n')) >= 0; part = part.slice(i + 1)) { try { recs.push(JSON.parse(part.slice(0, i))); } catch { } } }); w.stderr.on('data', () => { }); w.stdin.on('error', () => { });
  const journal = () => text('chat-wrapper.log'), type = (...l) => w.stdin.write(l.join('\n') + '\n'), last = JSON.parse(lines.at(-1)), idIn = last.webui_msg_id || last.request_id, box = () => recs.filter((x) => x.type === 'queue_dropped');
  const came = async (fn) => !!(await until(fn, Object.values(f).every((v) => v === true) ? LONG : 300));   // a scene that has not formed waits for nothing more
  f.up = await came(() => (plan.dumb ? text('runs') : recs.some((r) => r.type === 'system' && r.subtype === 'session_state_changed') && /attached sid=/.test(journal()))); type(...lines, ...(idIn ? [] : [asks('w9')]));   // (its receipt names a message or a request alone: behind any other line stands one that has an id)
  f.given = await came(() => recs.some((r) => r.type === '_stdin_ack' && r.msg_id === (idIn || 'w9'))); mark('go'); if (!plan.dumb) f.went = await came(() => text('went'));
  if (plan.shuts) f.failed = await came(() => /the line is queued for the reconnect/.test(journal()));
  if (plan.first) f.word = await came(() => /took \d+ bytes of its input/.test(journal()));
  if (stop) { type(asks('stop', 'interrupt')); f.stopped = await came(() => /interrupt: dropped/.test(journal())); }
  const times = (re) => (journal().match(re) || []).length; mark('word'); if (plan.two === 'ends') { f.second = await came(() => times(/attached sid=/g) >= 2); mark('end2'); }
  f.next = await came(() => text('asked')); if (plan.quiet) f.quiet = await came(() => times(/it has said nothing for/g) >= 2);
  if (then) { type(asks('stop', 'interrupt')); f.stopped = await came(() => /interrupt: dropped/.test(journal())); }
  if (plan.early) { w.kill('SIGSTOP'); f.still = await came(() => still(w.pid)); }   // both of the link's words are there before the wrapper reads again, its program's output the first
  mark('stand'); if (plan.early) { f.both = await came(() => fs.existsSync(path.join(d, 'said'))); w.kill('SIGCONT'); }
  if (counted) f.counted = await came(() => /bytes arrived on that machine/.test(journal())); if (plan.quiet) f.counted = await came(() => times(/that machine answers late/g) >= 2);
  type(asks('p1')); f.probe = await came(() => names(text('in')).includes('p1'));   // the probe: all that was to be given before it has been given
  if (shut) { const closed = () => /closed the Stop window/.test(journal()); if (red) await until(closed, 600); else f.closed = await came(closed); }   // (in a red copy it never closes: twelve times that bound)
  if (later) { type(steers(later), asks('p2')); f.probe2 = await came(() => names(text('in')).includes('p2')); }
  if (plan.late) { f.heard = await came(() => /earlier input/.test(journal())); type(asks('p2')); f.probe2 = await came(() => names(text('in')).includes('p2')); }
  type(asks('w8')); f.all = await came(() => recs.some((r) => r.type === '_stdin_ack' && r.msg_id === 'w8'));   // what the link was given is read from a file, what the wrapper says from its output: behind this receipt all that it said before has been read too
  const r = { f, got: names(text('in')).filter((x) => !/^w\d$/.test(x)).join(), failed: recs.filter((x) => x.type === 'control_response' && x.response.subtype === 'error').map((x) => x.response.request_id).join(), acts: box().reduce((n, x) => n + (x.acts || 0), 0), own: times(/a auto-resume user line not written/g), idle: recs.filter((x) => x.webui_unsent).length, ended: recs.filter((x) => x.type === 'result').length, held: recs.filter((x) => x.type === 'queued_input').map((x) => x.msg_id).join(), box: box().flatMap((x) => (x.items || []).map((it) => `${it.msgId} ${x.by}`)).join(), tail: journal().split('\n').filter((l) => /input |interrupt|reconnect|exited|stderr/.test(l)).slice(-9).map((l) => l.slice(25, 200)) };
  if (w.exitCode === null) w.kill('SIGKILL'); return r;
};
const still = (pid) => { try { return fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ').pop()[0] === 'T'; } catch { return !fs.existsSync('/proc/self/stat'); } };
const wide = (n) => 'x'.repeat(n * WMEM), M = said('m1', 'a message'), WIDE = said('m1', wide(3));
const FAILS = [asks('w0', 'mcp_status', wide(3)), M, asks('w2', 'mcp_status', wide(6))], TWO = { reads: 2, shuts: true };   // the first is wider than every pipe leaves alone: what stands behind it goes in ONE write, and fails as one
const KINDS = [asks('r1', 'rewind_conversation'), asks('r2', 'rewind_files'), asks('mode', 'set_permission_mode'), YES, ours('own')], PRESSED = ours('k1', { webui_pressed: true });   // a rewind of messages, one of files, a mode, an Allow, a continue of VibeSpace's own; one that a person pressed
const PLANS = {
  one: [{ reads: 1, lacks: 1 }, [M], {}, RED_LOOSE], two: [{ reads: 1, lacks: 1, came: true, code: 'EPIPE' }, [M], {}, RED_LOOSE2], three: [TWO, FAILS, {}, RED_FAILED], four: [TWO, FAILS, { stop: true }, RED_ASKED],
  five: [{ size: Buffer.byteLength(WIDE) + 4096, first: true }, [WIDE], {}, RED_LATER],   // `size`: no less than that line is; the link reads none of it, so its write is not over when the word comes
  six: [{ ...TWO, hush: true, came: true }, FAILS, {}, RED_AGAIN],
  seven: [{ reads: 5 }, KINDS, {}, RED_KINDS], sevenB: [{ reads: 5, lacks: 'all' }, KINDS, {}, RED_OWN_WORD], eight: [{ reads: 2 }, [PRESSED, steers('m1')], {}, RED_PRESSED],
  nine: [{ reads: 2 }, [YES, asks('stop', 'interrupt')], {}, RED_KINDS], nineB: [{ reads: 1, lacks: 'all', waits: true }, [YES], { then: true }, RED_TYPED], ten: [{ dumb: true }, [ours('k1')], {}, RED_ALONE], tenB: [{ reads: 1 }, [ours('k1')], {}, RED_ALONE],
  eleven: [{ reads: 1, early: true }, [M], {}, RED_FIRST], twelve: [{ reads: 1, late: true }, [M], {}, RED_SILENT], twelveB: [{ reads: 1, late: true }, [M], {}, RED_INTIME],
  thirteen: [{ reads: 2 }, [ours('own'), asks('stop', 'interrupt')], { later: 'm2', shut: true }, RED_GOON], fourteen: [{ reads: 1 }, [ours('own'), command('c1')], { later: 'm2' }, RED_GOON],
  fifteen: [{ reads: 2 }, [ours('own'), steers('m1'), command('c1')], {}, RED_BLIND], fifteenB: [{ reads: 2, lacks: 'all' }, [ours('own'), steers('m1'), command('c1')], {}, RED_OPENS], fifteenC: [{ reads: 2 }, [ours('own'), steers('m1')], {}, RED_OPENS2],
  sixteen: [{ reads: 2 }, [ours('own'), asks('r1', 'rewind_files')], {}, RED_REWOUND], sixteenB: [{ reads: 1 }, [ours('own'), PRESSED], { counted: true }, RED_PRESSED],
  seventeen: [{ reads: 1, lacks: 1, came: true, two: 'ends', late: true }, [M], {}, RED_LATE_END], seventeenB: [{ reads: 1, lacks: 1, came: true, two: 'ends', waits: true, quiet: true }, [M], {}, RED_LATE_NONE], eighteen: [{ reads: 1, lacks: 1, two: 'loses' }, [M], {}, RED_LATE_TWICE],
  nineteen: [{ reads: 1, lacks: 'all', waits: true }, [ours('own')], { then: true, later: 'm2', counted: false }, RED_WAITS_ON],
};
const X = {}, R = {};
await Promise.all(Object.entries(PLANS).flatMap(([k, [plan, lines, o, wrapper]]) => [scene(plan, lines, o).then((r) => { X[k] = r; }), scene(plan, lines, { ...o, wrapper, red: true }).then((r) => { R[k] = r; })]));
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
for (const [k, how] of [['seven', 'that machine says that nothing of it came'], ['sevenB', 'the link itself says that nothing of it went']]) {
  ok(is(X[k], 'mode,yes,own,p1', '') && X[k].failed === 'r1,r2' && X[k].own === 0, `⑦ (${how}) a mode, an Allow and a continue of VibeSpace's own with nothing behind it go again; the two rewinds are answered as failed`, X[k]);
  ok(is(R[k], 'r1,r2,mode,yes,own,p1', '') && R[k].failed === '', 'RED ⑦ (every line goes again): two rewinds, however late', R[k]);
}
ok(is(X.eight, 'k1,m1,p1', ''), '⑧ a continue that a person pressed goes again, with a message behind it too', X.eight);
ok(is(R.eight, 'm1,p1', ''), 'RED ⑧ (whoever pressed it): it is gone', R.eight);
ok(is(X.nine, 'stop,p1', '') && X.nine.acts === 1 && is(X.nineB, 'stop,p1', '') && X.nineB.acts === 1, '⑨ an Allow with a Stop behind it, on the same link or typed while the next one does not stand yet: taken off and said, the Stop goes', [X.nine, X.nineB]);
ok(is(R.nine, 'yes,stop,p1', '') && is(R.nineB, 'yes,stop,p1', ''), 'RED ⑨ (the Stop not looked at): the program reads the Allow first', [R.nine, R.nineB]);
ok(is(X.ten, 'k1,p1', '') && is(X.tenB, 'k1,p1', ''), '⑩ a continue of VibeSpace\'s own with nothing behind it goes with the next attach, whether the one it was given to stood or not: nobody else tries it anew', [X.ten, X.tenB]);
ok(is(R.ten, 'p1', '') && is(R.tenB, 'p1', ''), 'RED ⑩ (dropped all the same): that conversation stays where it stopped', [R.ten, R.tenB]);
ok(is(X.eleven, 'm1,p1', ''), "⑪ that program's output is read before the answer: nothing is given before both were, and the message goes again", X.eleven);
ok(is(R.eleven, 'p1', ''), 'RED ⑪ (the way opened at that output): the answer finds nobody, the message is nowhere', R.eleven);
ok(is(X.twelve, 'p1,p2', 'm1 unread'), '⑫ a link that said nothing was given what waits; then it says that the message had not come: it is in the box, for its place in the order is gone', X.twelve);
ok(is(R.twelve, 'p1,p2', ''), 'RED ⑫ (not known any more, as before): it is nowhere', R.twelve);
ok(is(R.twelveB, 'p1,p2', ''), 'RED ⑫ (as an answer in time): it waits for one more link, and nobody is told', R.twelveB);
ok(is(X.thirteen, 'stop,p1,m2,p2', '') && X.thirteen.own === 1, "⑬ a continue of VibeSpace's own with a Stop behind it is dropped, the Stop goes; its window closes by its bound, and the person's next message reaches the program", X.thirteen);
ok(is(R.thirteen, 'stop,p1,p2', '') && R.thirteen.own === 1 && R.thirteen.held === 'm2', 'RED ⑬ (nothing goes on behind it): that message is held for good', R.thirteen);
ok(is(X.fourteen, 'c1,p1,m2,p2', '') && X.fourteen.own === 1 && X.fourteen.held === 'c1', '⑭ …with a held command behind it: dropped, the command goes, before a message typed later', X.fourteen);
ok(is(R.fourteen, 'p1,m2,p2', '') && R.fourteen.own === 1, 'RED ⑭ (nothing goes on behind it): the later message goes first, the command waits', R.fourteen);
ok(is(X.fifteen, 'm1,p1', '') && X.fifteen.own === 1 && X.fifteen.idle === 0 && is(X.fifteenB, 'm1,p1', '') && X.fifteenB.own === 1 && X.fifteenB.idle === 0 && is(X.fifteenC, 'm1,p1', '') && X.fifteenC.idle === 0, '⑮ …with a message behind it, by that machine\'s count and by the link\'s own word: dropped; the message goes again and opens the turn: nothing says that the turn is over, and a held command waits for its end', [X.fifteen, X.fifteenB, X.fifteenC]);
ok(is(R.fifteen, 'own,m1,p1', '') && R.fifteen.own === 0, 'RED ⑮ (what stands behind it not looked at): the continue runs first, though the person has gone on', R.fifteen);
ok(['m1,c1,p1', 'c1,m1,p1'].some((got) => is(R.fifteenB, got, '')) && R.fifteenB.own === 1 && R.fifteenB.idle === 0, 'RED ⑮ (the message opens nothing): the command waits for no end of a turn: it goes into the message\'s, or before it where the dying link was still given it', R.fifteenB);
ok(is(R.fifteenC, 'm1,p1', '') && R.fifteenC.idle === 1, '…and with no command there the turn is said to be over while the message still goes', R.fifteenC);
ok(is(X.sixteen, 'p1', '') && X.sixteen.failed === 'r1' && X.sixteen.own === 1 && is(X.sixteenB, 'k1,p1', '') && X.sixteenB.own === 1, '⑯ …with a rewind, or a continue that a person pressed, behind it: dropped too', [X.sixteen, X.sixteenB]);
ok(is(R.sixteen, 'own,p1', '') && R.sixteen.failed === 'r1', 'RED ⑯ (a rewind says nothing): it goes on with what the person wanted to take back', R.sixteen);
ok(is(R.sixteenB, 'own,p1', ''), 'RED ⑯ (whoever pressed it): the pressed one waits behind the other', R.sixteenB);
ok(is(X.seventeen, 'p1,p2', ''), "⑰ a line's end alone did not arrive, and that is told behind the silence: what was given since has ended the line, it is not in the box", X.seventeen);
ok(is(R.seventeen, 'p1,p2', 'm1 unread'), 'RED ⑰ (that end refused as a line): the message is in the box, and it ran', R.seventeen);
ok(is(X.seventeenB, 'end,p1', ''), '⑰ …and where nothing was given since, that end is', X.seventeenB);
ok(is(R.seventeenB, 'p1', ''), 'RED ⑰ (not given): the message waits there without its end, until something else is typed', R.seventeenB);
ok(is(X.eighteen, 'p1', 'm1 unread'), '⑱ a line is in the box behind that silence, and its end is not taken either: it is there once', X.eighteen);
ok(is(R.eighteen, 'p1', 'm1 unread,m1 unread'), 'RED ⑱ (its end still owed): it is there twice', R.eighteen);
ok(is(X.nineteen, 'stop,p1,m2,p2', '') && X.nineteen.own === 1 && X.nineteen.ended === 1 && X.nineteen.idle === 1, "⑲ a continue of VibeSpace's own that waits for the next link when a Stop comes is dropped: the Stop goes, the turn is said to be over, once, and the person's next message goes at once", X.nineteen);
ok(is(R.nineteen, 'own,stop,p1,p2', '') && R.nineteen.own === 0 && R.nineteen.ended === 0, 'RED ⑲ (it waits on): it goes in front of the Stop, a turn begun only to be stopped', R.nineteen);
report();
