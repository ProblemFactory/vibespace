#!/usr/bin/env node
// B-cd4b's last part (lane bl-loop-a, 主开发 r1132): THE WRAPPER'S HOLD — WHAT A WRAPPER HAS SAID IS ON DISK BEFORE IT CAN BE LOST TO
// A RESTART (src/said-journal.js says the law). The real chat wrappers over stand-ins written at run time in this run's scratch (no
// real CLI, no hub, no network); the hub's half in-process over the REAL claude consumer.
//  ① EVERY SAID LINE IS IN THE FILE WHEN IT IS SAID — a permission ask, an assistant text, a tool's line, a stream event; RED: the
//     journal cut (the timer alone, the base) ⇒ the ask is said with nothing of it in the file
//  ② A KILL NEVER BEATS IT: the wrapper SIGKILLed the moment the ask is said — the file holds it; RED: the journal cut ⇒ it does not
//  ③ NEVER AN APPEND ONTO A PREVIOUS LIFE: a stale file before the start — the first said line makes the file the ring; RED: the
//     journal armed from its start ⇒ the previous life's line stays under the new one
//  ④ A WHOLE REWRITE BETWEEN: a line appended, the ring renamed over the file (once 256 KB stand behind the last one: row B-f955), a line said after — in the new
//     file; RED: the descriptor kept across the rename ⇒ the line goes to the replaced file
//  ⑤ THE FENCE, the wrapper's half: `webui_fence` answered by `_fence` in the file at its place, never acked, never the CLI's,
//     kept across a whole rewrite while it rides the ring, gone after its keep; the sidecar adverts caps.fence
//  ⑥ THE CODEX WRAPPER: every record it says is in the file when said, its fence the same; RED: its journal cut
//  ⑦ THE HUB'S GATE (src/server/session-stdout.js setupSessionPty `fence`, the REAL claude consumer): what the survivor said between
//     its catch-up and its connect (dtach dropped it) reaches the consumer FIRST, the live lines once, the fence never; RED: the gap
//     not fed ⇒ that line is lost; the bound: no fence ⇒ the held bytes are fed as they came, said; (r4664) the SAME gate with the
//     REAL codex consumer (src/server/stdout/codex-events.js), the line placed by order the same way, and its RED
//  ⑧ THE GAP, PURE (src/said-journal.js fenceGap): a torn first line, the transport records, the preamble, a line not in the file
//  ⑨ THE CENSUS: every ring add and every stdout write of the four wrappers is classified — a said line goes through the journal; a new
//     site is red BY NAME (planted controls)
//  ⑩ THE RESTORE'S WIRING (src/server/boot-restore.js): a fence only for a wrapper whose sidecar adverts it, from where the catch-up's
//     read ended (restoreCatchUp's own end, driven)
// ITS FOLLOW (主开发 r1236):
//  ⑪ THE RESTORE READS WHOLE LINES ONLY: a catch-up read landing in the middle of an append (placed half-written under the read) feeds
//     its whole lines; the torn tail is that read's partial and arrives WHOLE through the fence, parsed by the real claude consumer;
//     RED: the tail fed as it lay (the base's shape) ⇒ that line is lost
//  ⑫ AFTER A FAILED APPEND (a planted write: half its bytes, then ENOSPC) nothing is appended until a whole rewrite succeeds; a second
//     episode is said again; REDs: the journal left armed (two records merged), said once a life
//  ⑬ THE APPEND BUDGET: past it nothing more is appended, said once (a single line over it named by its size); RED: no budget ⇒ the file grows
// ITS SECOND FOLLOW (主开发 r1266):
//  ⑭ WHOLE LINES ONLY WHERE A FENCE FOLLOWS: a TERMINAL survivor's screen file gaining a question with no line end is fed as read (the
//     release's road); RED: whole lines for every survivor ⇒ the question is never drawn
//  ⑮ A READ TORN INSIDE A MANY-BYTE CHARACTER: its partial compared as BYTES — the torn head leaves the buffer, the line once; RED: as text.
//     On the FENCED road too (r1418 (1): a journaled wrapper's Chinese conversation). r1418 (2): a CHAT record whose sidecar could not
//     be read takes WHOLE LINES with no fence (a torn tail never fed); RED the release's as-read road feeds the torn head
//  and in ⑦ a fence split across two chunks; in ⑧ the accepted window (a line drawn twice set aside, nothing said lost — and, r1418
//  (3), a real gap line after it FED; RED: the window cut ⇒ that line is lost)
// THE ACP WRAPPER (row B-54e3, 主开发 r15182) — the real wrapper over a stand-in agent that asks for a permission:
//  ⑯ ①, ② and ⑤ for it; a tree without the module; its whole rewrite looked at after every step (RED: the release's, in place)
//  ⑰ A PERMISSION ASKED WHILE NO HUB IS ATTACHED: one card, the answer reaches the agent; RED (the release's save code, a hub that asks it
//     nothing), the ask not in its file: no card, the agent waits, the place marked
//  ⑱ THE GATE THAT OPENS WITHOUT ITS GAP CLOSED leaves the kept head's mark at its place (REDS: none; before the catch-up's text)
//  ⑲ what both the file and the live bytes hold is there ONCE (RED: twice in the ring), a line of the registration's own read too (RED: a hole
//     said); a line the connect tore is whole (RED: dtach's preamble inside it); an echo before the connect is no line; a half line the read met
//     leaves the ring; the reader's own belt (RED: an answered card opens again). And of the gate, each with its RED: an exit behind dtach's
//     own goodbye; the hub's loop held past the bound; a wrapper with no file yet; a second hub start inside ten seconds; a half line whose
//     rest is not coming; a line only the first read held reaches the stream's consumer
//  ⑳ THE NEW WRAPPER UNDER THE RELEASE's HUB CODE (scripts/fixtures/acp-journal-release-453.txt)
//  ㉑ ANTIGRAVITY's WRAPPER, the same form (主开发 r15197): a skipped tool's card in its file when said, once in the ring, answered; and in ⑯ its
//     whole rewrite, in ⑲ its ring, in ⑳ the release's hub over it. REDS: its journal cut; the release's save code
//  ㉒ A WRAPPER FROM BEFORE THE JOURNAL THAT STILL RUNS (主开发 r15257), ACP and Antigravity: its own answer to «state your queue» is its fence — the
//     card once, wherever the ask fell; its file met half written, empty or at an exit; REDS: any changed file taken; no gate after a catch-up
//     that met the rewrite; a statement read already taken for the answer; the read's half line left under a person's send; and its file never
//     written ⇒ the mark
// Run: node scripts/test-wrapper-said-journal.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152 / r11210: a stand-in's process number no process can hold

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOME = scratch('said-journal');
fs.mkdirSync(HOME, { recursive: true });
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof n !== 'string') throw new TypeError('ok(cond, name): the name is not a string'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (extra !== undefined ? '\n      ' + JSON.stringify(extra).slice(0, 1500) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 6000) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await sleep(5); } return fn(); };
const readFile = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
// 主开发 r15257 (6) / r15307, THE SPLIT: seventeen of the live restarts of sections ⑰ and ⑳ to ㉒ (a real wrapper and its agent each) run in the heavy
// twin scripts/test-wrapper-said-journal-lives.mjs (WRAPPER_SAID_LIVES=1, this whole file); here stand one restart over the new wrapper, both new
// wrappers' own lives, and everything in-process
const LIVES = process.env.WRAPPER_SAID_LIVES === '1';
const twin = (what) => console.log(`  LIVE (${what}): run by the heavy twin test-wrapper-said-journal-lives (r15307)`);
const M = mutantCopies('said-journal', REPO);
const SJ = require(path.join(REPO, 'src/said-journal.js'));
const CW = 'data/bin/chat-wrapper.js', CX = 'data/bin/codex-chat-wrapper.js', AW = 'data/bin/acp-wrapper.js', AG = 'data/bin/agy-wrapper.js';
const cwSrc = read(CW), cxSrc = read(CX), awSrc = read(AW), agSrc = read(AG), sjSrc = read('src/said-journal.js');
// the release's own save, gate, ring and card (verbatim, cut by file) — and a source whose part from the line `from` up to the line `to` is another
const FROZEN = read('scripts/fixtures/acp-journal-release-453.txt');
const frozen = (file) => { const a = FROZEN.indexOf(`//== ${file}: `), s = FROZEN.indexOf('\n', a) + 1, e = FROZEN.indexOf('\n//== ', s); if (a < 0) throw new Error(`fixture: ${file} is not in it`); return FROZEN.slice(s, e < 0 ? FROZEN.length : e + 1); };
const splice = (src, from, to, part, what) => { const a = src.indexOf(from), b = a < 0 ? -1 : src.indexOf(to, a + from.length); if (b < 0 || src.indexOf(from, a + 1) >= 0) throw new Error(`splice: ${what} moved in the product`); return src.slice(0, a) + part + src.slice(b); };
const JOURNAL_PLANT = "const JOURNAL = SJ ? SJ.create({ file: bufferFile, rewrite: () => persistNow(), say: log }) : null;";
const CX_JOURNAL_PLANT = "const JOURNAL = SJ ? SJ.create({ file: bufferFile, rewrite: () => { if (writeTimer) { clearTimeout(writeTimer); } persistBuffer(); }, say: log }) : null;";

// THE STAND-IN CLI: a frame `stand_in_say` (forwarded raw — no turn opens) is answered by its lines in ONE write; every stdin line kept
const STAND = path.join(HOME, 'stand-in-say.cjs');
fs.writeFileSync(STAND, `const fs = require('fs');
const cap = process.env.SAY_CAPTURE;
let b = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => { b += d; let i; while ((i = b.indexOf('\\n')) !== -1) { const line = b.slice(0, i); b = b.slice(i + 1); if (!line.trim()) continue; if (cap) fs.appendFileSync(cap, line + '\\n');
  let m; try { m = JSON.parse(line); } catch { continue; }
  if (m && m.type === 'stand_in_say' && Array.isArray(m.lines) && m.lines.length) process.stdout.write(m.lines.map((l) => JSON.stringify(l)).join('\\n') + '\\n'); } });
process.stdin.on('end', () => process.exit(0));
setInterval(() => { }, 1e3);
`);
// a tree that is the repo's but for the files named (data/bin: the wrappers are real copies — a symlinked main script resolves to the
// repo's own src; src: one symlink an entry, the named files real)
const mirror = (tag, files = {}) => {
  const dir = fs.mkdtempSync(path.join(HOME, `mirror-${tag}-`));
  fs.mkdirSync(path.join(dir, 'data', 'bin'), { recursive: true });
  for (const w of [CW, CX, AW, AG]) fs.writeFileSync(path.join(dir, w), files[w] !== undefined ? files[w] : read(w));
  const srcOwn = Object.keys(files).filter((f) => f.startsWith('src/'));
  if (!srcOwn.length) fs.symlinkSync(path.join(REPO, 'src'), path.join(dir, 'src'));
  else {
    fs.mkdirSync(path.join(dir, 'src'));
    for (const e of fs.readdirSync(path.join(REPO, 'src'))) if (!srcOwn.includes(`src/${e}`)) fs.symlinkSync(path.join(REPO, 'src', e), path.join(dir, 'src', e));
    for (const f of srcOwn) fs.writeFileSync(path.join(dir, f), files[f]);
  }
  return dir;
};
// the claude wrapper over the stand-in: every line it says, with whether the file held it AT THAT MOMENT
const runClaude = async (root, { stale = null, onSaid = null } = {}) => {
  const dir = fs.mkdtempSync(path.join(HOME, 'cw-'));
  const buf = path.join(dir, 's.buf'), side = path.join(dir, 's.json'), cap = path.join(dir, 'cli-stdin.log');
  if (stale !== null) fs.writeFileSync(buf, stale);
  const w = spawn(process.execPath, [path.join(root, CW), buf, side, process.execPath, STAND], { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, VIBESPACE_SKIP_AGENT_HOOKS: '1', SAY_CAPTURE: cap } });
  const said = []; let lb = '';
  w.stdout.setEncoding('utf8');
  w.stdout.on('data', (d) => { lb += d; let i; while ((i = lb.indexOf('\n')) >= 0) { const l = lb.slice(0, i).replace(/\r$/, ''); lb = lb.slice(i + 1); let r = null; try { r = JSON.parse(l); } catch { continue; }
    const e = { r, l, inFile: readFile(buf).includes(l + '\n') }; said.push(e); if (onSaid) onSaid(e, w); } });
  w.stderr.on('data', () => { });
  const exited = new Promise((res) => w.on('exit', res));
  await until(() => fs.existsSync(side));
  const send = (o) => { try { w.stdin.write(JSON.stringify(o) + '\n'); } catch { } };
  return { w, dir, buf, side, cap, said, send, say: (lines, extra = {}) => send({ type: 'stand_in_say', lines, ...extra }), exited, end: async () => { try { w.kill('SIGKILL'); } catch { } await exited; } };
};
const saidOf = (c, pred) => c.said.find((e) => pred(e.r));
const ASK = { type: 'control_request', request_id: 'perm-1', request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: 'ls' } } };
const TEXT = (t, id = 'msg-' + t) => ({ type: 'assistant', message: { id, role: 'assistant', content: [{ type: 'text', text: t }] } });
const TOOL = { type: 'assistant', message: { id: 'msg-tool', role: 'assistant', content: [{ type: 'tool_use', id: 'tu-1', name: 'Bash', input: { command: 'ls' } }] } };
const EVENT = { type: 'stream_event', event: { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'x' } } }, PROGRESS = { type: 'tool_progress', tool_use_id: 'tu-1', tool_name: 'Bash', elapsed_time_seconds: 1 };
const RESULT = { type: 'result', subtype: 'success', is_error: false, result: 'done', session_id: 's' };
const isAsk = (r) => r.type === 'control_request' && r.request_id === 'perm-1';
// the whole file is written once src/said-journal.js REWRITE_AFTER bytes stand behind the last whole one (row B-f955): a line of that size, and the wrapper with a short timer
const BIG = TEXT('B'.repeat(SJ.REWRITE_AFTER + 1000), 'msg-BIG'), isBig = (r) => r.message && r.message.id === 'msg-BIG', QUICK = anchored(cwSrc, 'FOLLOWED_MS ? 250 : 2000)', 'FOLLOWED_MS ? 250 : 20)', 'a short timer');
const inoOf = (f) => { try { return fs.statSync(f).ino; } catch { return 0; } };

try {
  console.log('— ① EVERY SAID LINE IS IN THE FILE WHEN IT IS SAID · ② A KILL NEVER BEATS IT');
  {
    const life = async (root) => {
      let askAtSay = null;
      const c = await runClaude(root, { onSaid: (e, w) => { if (isAsk(e.r) && askAtSay === null) { askAtSay = e.inFile; try { w.kill('SIGKILL'); } catch { } } } });
      c.say([TEXT('ARM')]);   // the first said line arms the journal (the file becomes the ring)
      await until(() => !!saidOf(c, (r) => r.message && r.message.id === 'msg-ARM'));
      c.say([TEXT('SAID-TEXT'), TOOL, PROGRESS, EVENT, ASK]);   // ONE chunk of the CLI's output, the ask last — and the wrapper killed the moment it is said
      await c.exited;
      const lines = c.said.filter((e) => !String(e.r.type || '').startsWith('_'));
      return { lines: lines.map((e) => (e.r.type || '?') + (e.inFile ? '' : '✗')), askAtSay, askAfterKill: readFile(c.buf).includes(JSON.stringify(ASK) + '\n'), pieces: c.said.filter((e) => e.r.type === 'stream_event').length, all: lines.some((e) => e.r.type === 'tool_progress') && lines.length >= 5 && lines.every((e) => e.inFile) };
    };
    const g = await life(REPO);
    const r = await life(mirror('no-journal', { [CW]: anchored(cwSrc, JOURNAL_PLANT, 'const JOURNAL = null;', 'the journal cut') }));
    ok(g.all && g.askAtSay === true && g.pieces === 0, `① every line the wrapper said was in its file at that moment — the permission ask, the assistant text, the tool line, how far the tool is; a piece of a text is not said (row B-f955) (${g.lines.join(', ')})`, g);
    ok(g.askAfterKill, '② a kill never beats it: the wrapper SIGKILLed the moment the ask was said — the file holds the ask', g);
    ok(r.askAtSay === false && !r.askAfterKill, `RED: the journal cut (the timer alone, the base) ⇒ the ask is said with nothing of it in the file, and the kill loses it (${r.lines.join(', ')})`, r);
  }

  console.log('— ③ NEVER AN APPEND ONTO A PREVIOUS LIFE');
  {
    const STALE = JSON.stringify(TEXT('STALE-LIFE', 'msg-stale')) + '\n';
    const life = async (root) => {
      const c = await runClaude(root, { stale: STALE });
      c.say([TEXT('NEW-LIFE')]);
      await until(() => !!saidOf(c, (r) => r.message && r.message.id === 'msg-NEW-LIFE'));
      const e = saidOf(c, (r) => r.message && r.message.id === 'msg-NEW-LIFE'), f = readFile(c.buf);
      await c.end();
      return { inFile: !!(e && e.inFile), stale: f.includes('STALE-LIFE'), fresh: f.includes('NEW-LIFE') };
    };
    const g = await life(REPO);
    // the module's own rule, driven alone (the real wrapper's first said line is a durable queue record: a whole rewrite either way)
    const armLeg = (SJm) => {
      const f = path.join(fs.mkdtempSync(path.join(HOME, 'arm-')), 'a.buf'); fs.writeFileSync(f, STALE);
      let ring = ''; const j = SJm.create({ file: f, rewrite: () => { fs.writeFileSync(f, ring); j.rewritten(); } });
      ring += 'NEW-LIFE\n'; j.add('NEW-LIFE\n'); const flushed = j.flush(); const t = readFile(f); j.close();
      return { flushed, stale: t.includes('STALE-LIFE'), fresh: t.includes('NEW-LIFE') };
    };
    const ga = armLeg(SJ), ra = armLeg(require(M.write('src/said-journal.js', anchored(sjSrc, "let fd = null, pending = '', armed = false, armTried = false", "let fd = null, pending = '', armed = true, armTried = false", 'armed from its start'), 'sj-armed')));
    ok(g.inFile && g.fresh && !g.stale && ga.flushed && ga.fresh && !ga.stale, 'a file a previous life left: the first said line makes the file the ring (a whole rewrite) — the new line in it, the old life\'s gone (the wrapper, and the journal alone)', { g, ga });
    ok(ra.fresh && ra.stale, 'RED: the journal armed from its start ⇒ the new line is appended UNDER the previous life\'s', ra);
  }

  console.log('— ④ A WHOLE REWRITE BETWEEN: the descriptor is the new file\'s');
  {
    const life = async (root) => {
      const c = await runClaude(root);
      const step = async (line, pred) => { c.say([line]); await until(() => !!saidOf(c, pred)); return saidOf(c, pred); };
      await step(TEXT('W-ARM'), (r) => r.message && r.message.id === 'msg-W-ARM');
      const a2 = await step(TEXT('W-APPENDED'), (r) => r.message && r.message.id === 'msg-W-APPENDED');   // an append: the descriptor opened
      const ino0 = inoOf(c.buf);
      await step(BIG, isBig); await until(() => inoOf(c.buf) !== ino0, 5000);   // the ring renamed over the file, in the middle of a turn: behind a turn's end no descriptor is kept
      const ino1 = inoOf(c.buf);
      const b = await step(TEXT('W-AFTER'), (r) => r.message && r.message.id === 'msg-W-AFTER');
      await step(RESULT, (r) => r.type === 'result'); const still = inoOf(c.buf) === ino1;   // a turn's end: appended like any other line, no whole file for it
      await c.end();
      return { appended: !!(a2 && a2.inFile), still, renamed: ino0 !== ino1, after: !!(b && b.inFile) };
    };
    const g = await life(mirror('quick', { [CW]: QUICK }));
    const r = await life(mirror('keeps-fd', { [CW]: QUICK, 'src/said-journal.js': anchored(sjSrc, "overSaid = false; mine = null; fd = closeWritten(fd, where, say); },", "overSaid = false; mine = null; },", 'the descriptor kept') }));
    ok(g.appended && g.still && g.renamed && g.after, 'a line appended, then the ring renamed over the file (256 KB stood behind it), a line said after it — in the NEW file the moment it is said; a turn\'s end appended like any other line', g);
    ok(r.renamed && !r.after, 'RED: the descriptor kept across the rename ⇒ the line said after it went to the replaced file', r);
  }

  console.log('— ⑤ THE FENCE, the wrapper\'s half');
  {
    const c = await runClaude(mirror('fence-quick', { [CW]: QUICK }));
    c.say([TEXT('F-ARM')]); await until(() => !!saidOf(c, (r) => r.message && r.message.id === 'msg-F-ARM'));
    const acks0 = c.said.filter((e) => e.r.type === '_stdin_ack').length;
    c.send(JSON.parse(SJ.fenceAsk('F-1')));
    await until(() => !!saidOf(c, (r) => r.type === SJ.FENCE_TYPE && r.id === 'F-1'));
    const fe = saidOf(c, (r) => r.type === SJ.FENCE_TYPE && r.id === 'F-1');
    const inoF = inoOf(c.buf); c.say([BIG]); await until(() => inoOf(c.buf) !== inoF, 5000); const whole = inoOf(c.buf) !== inoF;   // a whole rewrite while the fence rides the ring
    c.say([RESULT]); await until(() => !!saidOf(c, (r) => r.type === 'result'));
    const f = readFile(c.buf), fAt = f.indexOf(SJ.fenceLine('F-1') + '\n'), rAt = f.indexOf(JSON.stringify(RESULT) + '\n');
    const acks = c.said.filter((e) => e.r.type === '_stdin_ack').length - acks0;   // the fence's frame and two says: TWO acks, the says'
    let caps = {}; try { caps = JSON.parse(readFile(c.side)).caps || {}; } catch { }
    const cli = readFile(c.cap);
    await c.end();
    ok(!!fe && fe.inFile && whole && fAt >= 0 && rAt > fAt && acks === 2 && !/webui_fence/.test(cli) && caps.fence === SJ.FENCE_VERSION,
      `a hub's \`webui_fence\` is answered by \`_fence\` in the file at its place the moment it is said, kept there by a whole rewrite while it rides the ring; never acked, never the CLI's; the sidecar adverts caps.fence ${caps.fence}`, { fe: !!fe && fe.inFile, fAt, rAt, acks, cliGotIt: /webui_fence/.test(cli), caps });
    // its keep: a wrapper whose FENCE_KEEP_MS is 50 — the fence leaves the ring, and the next whole rewrite leaves it out
    const k = await runClaude(mirror('fence-keep', { [CW]: anchored(cwSrc, 'const FENCE_KEEP_MS = 10000;', 'const FENCE_KEEP_MS = 50;', 'a short keep') }));
    k.say([TEXT('K-ARM')]); await until(() => !!saidOf(k, (r) => r.message && r.message.id === 'msg-K-ARM'));
    k.send(JSON.parse(SJ.fenceAsk('F-2'))); await until(() => !!saidOf(k, (r) => r.type === SJ.FENCE_TYPE && r.id === 'F-2'));
    const kept = readFile(k.buf).includes(SJ.fenceLine('F-2') + '\n');
    const gone = !!(await until(() => !readFile(k.buf).includes(SJ.fenceLine('F-2')), 8000));   // the ring lost a line in its place: that alone has the whole file written, soon
    await k.end();
    ok(kept && gone, 'its keep passed, the fence left the ring, and the file is written whole without it', { kept, gone });
  }

  console.log('— ⑥ THE CODEX WRAPPER: every record it says is in the file when said; its fence');
  {
    const rpcDir = fs.mkdtempSync(path.join(HOME, 'cx-stub-'));
    const STUBX = `
const fs = require('fs');
let b = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => {
  b += d;
  let i;
  while ((i = b.indexOf('\\n')) !== -1) {
    const line = b.slice(0, i); b = b.slice(i + 1);
    if (!line.trim()) continue;
    let m; try { m = JSON.parse(line); } catch { continue; }
    if (m.id !== undefined && m.method) {
      const result = m.method === 'thread/start' ? { thread: { id: 'th-said-1' } } : m.method === 'turn/start' ? { turn: { id: 'turn-' + m.id } } : {};
      process.stdout.write(JSON.stringify({ id: m.id, result }) + '\\n');
    }
  }
});
process.stdin.on('end', () => process.exit(0));
setInterval(() => {}, 1e3);
`;
    const life = async (root) => {
      const dir = fs.mkdtempSync(path.join(HOME, 'cx-'));
      const buf = path.join(dir, 'x.buf'), meta = path.join(dir, 'x.json');
      const w = spawn(process.execPath, [path.join(root, CX), buf, meta, process.execPath, '-e', STUBX], { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, CODEX_WEBUI_CWD: rpcDir, VIBESPACE_API: '', VIBESPACE_SESSION_TOKEN: '', VIBESPACE_SKIP_AGENT_HOOKS: '1' } });
      const said = []; let lb = '';
      w.stdout.setEncoding('utf8');
      w.stdout.on('data', (d) => { lb += d; let i; while ((i = lb.indexOf('\n')) >= 0) { const l = lb.slice(0, i).replace(/\r$/, ''); lb = lb.slice(i + 1); let r = null; try { r = JSON.parse(l); } catch { continue; } said.push({ r, inFile: readFile(buf).includes(l + '\n') }); } });
      w.stderr.on('data', () => { });
      const exited = new Promise((res) => w.on('exit', res));
      const readMeta = () => { try { return JSON.parse(readFile(meta)); } catch { return null; } };
      await until(() => !!(readMeta() && readMeta().threadId), 10000);
      const n0 = said.length;
      w.stdin.write(SJ.fenceAsk('X-1') + '\n');
      await until(() => said.some((e) => e.r.type === SJ.FENCE_TYPE && e.r.id === 'X-1'), root === REPO ? 3000 : 300);   // the red's wrapper answers none
      const m = readMeta() || {};
      try { w.kill('SIGKILL'); } catch { } await exited;
      const lines = said.filter((e) => !String(e.r.type || '').startsWith('_'));
      const fence = said.find((e) => e.r.type === SJ.FENCE_TYPE && e.r.id === 'X-1');
      const fenceAcks = said.slice(n0).filter((e) => e.r.type === '_stdin_ack').length;   // r1236: the two wrappers agree — never acked
      return { n: lines.length, all: lines.length > 0 && lines.every((e) => e.inFile), anyOut: lines.some((e) => !e.inFile), fence: !!(fence && fence.inFile), fenceAcks, caps: (m.caps && m.caps.fence) || null, thread: m.threadId || null };
    };
    const g = await life(REPO);
    const r = await life(mirror('cx-no-journal', { [CX]: anchored(cxSrc, CX_JOURNAL_PLANT, 'const JOURNAL = null;', 'the codex journal cut') }));
    ok(g.thread === 'th-said-1' && g.all && g.fence && g.fenceAcks === 0 && g.caps === SJ.FENCE_VERSION, `the codex wrapper: every record it said (${g.n}) was in its file at that moment; its fence the same, and never acked (${g.fenceAcks} acks: the claude wrapper's rule); the sidecar adverts caps.fence ${g.caps}`, g);
    ok(r.thread === 'th-said-1' && r.anyOut && !r.fence, 'RED: its journal cut ⇒ a record is said with nothing of it in the file (the 1 s timer alone), and no fence is answered', r);
  }

  console.log('— ⑦ THE HUB\'S GATE (session-stdout setupSessionPty `fence`, the REAL claude consumer — and the REAL codex consumer)');
  {
    const BR = require(path.join(REPO, 'src/server/boot-restore.js'));
    const { ptyListeners } = require(path.join(REPO, 'src/pty-duck.js'));
    const { createMessageManager } = require(path.join(REPO, 'src/normalizers'));
    const anyFn = () => new Proxy(function () { }, { get: (t, k) => (k === 'then' || typeof k === 'symbol' ? undefined : anyFn()), apply: () => undefined });
    const soOf = (mod, tag) => { const dd = fs.mkdtempSync(path.join(HOME, `so-${tag}-`)); for (const s of ['buffers', 'meta']) fs.mkdirSync(path.join(dd, s)); const engine = new Proxy({ _vsuPending: new Map() }, { get: (t, k) => (k in t ? t[k] : anyFn()), has: () => true });
      return mod.create({ rootDir: dd, BUFFERS_DIR: path.join(dd, 'buffers'), META_DIR: path.join(dd, 'meta'), DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: path.join(dd, 'none'), CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: new Map(), engine,
        checkClaudeGoalStatus() { }, broadcastToSession() { }, broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { }, daemonPtyShim: (h) => h, sbSeenFirst: () => true, getDeviceMgr: () => null, getHosts: () => null,
        getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), getTelemetry: () => null, getNoConvoRef: () => ({ map: new Map() }), getDeliver: () => ({ stashFor: () => ({}) }), getBrain: () => anyFn(), getPages: () => null, getPermissionRules: () => null, agentEnv: () => ({}) }); };
    const recClaude = (k) => JSON.stringify({ type: 'system', subtype: 'informational', level: 'info', content: `GAP-${k}` });
    // r4664: the codex consumer's own shape (src/server/stdout/codex-events.js parses the codex wrapper's records): an agent message
    const recCodex = (k) => JSON.stringify({ type: 'event_msg', timestamp: `2026-11-26T00:00:0${k}.000Z`, payload: { type: 'agent_message', message: `GAP-${k}` } });
    const run = async (so, { fence = true, answer = true, split = false, backend = 'claude', torn = false, window = false } = {}) => {
      const rec = backend === 'codex' ? recCodex : recClaude;
      const dir = fs.mkdtempSync(path.join(HOME, 'gate-')), file = path.join(dir, 'w.buf');
      fs.writeFileSync(file, rec(0) + '\n');                                   // what the catch-up read
      const rb = Object.assign(BR.restoreBufOf(file, fs.readFileSync(file)), { fence: true });   // a journaled wrapper's read (its sidecar adverts caps.fence)
      fs.appendFileSync(file, rec(1) + '\n');                                  // said after the catch-up, before the connect: dtach DROPPED it
      const Ld = ptyListeners(), Le = ptyListeners(), writes = [];
      const duck = { pid: noProcessPid(0), onData: (cb) => Ld.on(cb), onExit: (cb) => Le.on(cb), write(s) { writes.push(String(s)); }, resize() { }, kill() { } };
      const sid = 'w-fence7';
      const sess = { mode: 'chat', backend, buffer: window ? '' : rec(0) + '\n', sockName: null, clients: new Set(), _normalizer: createMessageManager(backend, sid) };
      const warns = [], w0 = console.warn; console.warn = (...a) => { warns.push(a.map(String).join(' ')); };
      let threw = null;
      try {
        try { so.setupSessionPty(sess, sid, duck, { ...(window ? { catchUp: { text: rec(0) + '\n', rb } } : {}), fence: fence ? { rb, read: BR.restoreCatchUp } : null }); } catch (e) { threw = String((e && e.stack) || e); }
        Ld.emit('\x1b[H\x1b[J');                                               // dtach's preamble: the client is connected, raw
        if (torn) Ld.emit('"at":0,"from":40,"text":"half of the letters"}\r\n'); if (window) Ld.emit(rec(0) + '\r\n');   // row B-f955: the end of a line that is in no file · a line the catch-up fed, live again
        const ask = writes.map((x) => { try { return JSON.parse(x); } catch { return null; } }).find((o) => o && o.type === 'webui_fence');
        fs.appendFileSync(file, rec(2) + '\n'); Ld.emit(rec(2) + '\r\n');      // said after the connect: in the file, then on the live stream
        if (answer) {
          const fl = SJ.fenceLine(ask ? ask.id : 'none');
          fs.appendFileSync(file, fl + '\n' + rec(3) + '\n');
          if (split) { Ld.emit(fl.slice(0, 11)); Ld.emit(fl.slice(11) + '\r\n' + rec(3) + '\r\n'); }   // r1266 (c): the fence split across two chunks
          else Ld.emit(fl + '\r\n' + rec(3) + '\r\n');   // the fence, then a line after it
        } else await until(() => sess.buffer.includes('GAP-2'), 3000);           // no fence: the bound
        const b = sess.buffer;
        return { threw, asked: !!ask, at: [1, 2, 3].map((k) => b.indexOf(`GAP-${k}`)), n: [1, 2, 3].map((k) => b.split(`GAP-${k}`).length - 1), fence: b.includes(SJ.FENCE_TYPE), torn: b.includes('half of the letters'), warns };
      } finally { console.warn = w0; }
    };
    const SO = require(path.join(REPO, 'src/server/session-stdout.js'));
    const soSrc = read('src/server/session-stdout.js');
    const g = await run(soOf(SO, 'g'));
    const r = await run(soOf(require(M.write('src/server/session-stdout.js', anchored(soSrc, 'if (gap.skipped || !gap.lost) { goOn(); return; }', 'if (true) { goOn(); return; }', 'gap-not-fed'), 'gap-not-fed')), 'r'));
    const nf = await run(soOf(SO, 'nf'), { fence: false });
    const sp = await run(soOf(SO, 'sp'), { split: true });
    const bd = await run(soOf(require(M.write('src/server/session-stdout.js', anchored(soSrc, 'const FENCE_WAIT_MS = 3000,', 'const FENCE_WAIT_MS = 50,', 'short-bound'), 'short-bound')), 'bd'), { answer: false });
    ok(!g.threw && g.asked && g.n.join() === '1,1,1' && g.at[0] < g.at[1] && g.at[1] < g.at[2] && !g.fence,
      `the gate asks the fence at the first byte; what the survivor said between the catch-up and the connect reaches the consumer FIRST (${g.at.join(' < ')}), each live line once, the fence record never`, g);
    ok(!r.threw && r.n[0] === 0 && r.n[1] === 1 && r.n[2] === 1, 'RED: the gap not fed ⇒ the line said between the catch-up and the connect never reaches the conversation', r);
    ok(!nf.threw && !nf.asked && nf.n[1] === 1, 'a wrapper with no fence (its sidecar adverts none): no ask, the live lines as before', nf);
    ok(!sp.threw && sp.asked && sp.n.join() === '1,1,1' && sp.at[0] < sp.at[1] && sp.at[1] < sp.at[2] && !sp.fence, `a fence SPLIT across two chunks is found (the previous tail + the new bytes), the order kept (${sp.at.join(' < ')})`, sp);
    ok(!bd.threw && bd.asked && bd.n[1] === 1 && bd.n[0] === 0 && bd.warns.some((w) => /no fence came back in \d+ ms/.test(w)), 'the bound: no fence back ⇒ the held bytes are fed as they came, and that is SAID', bd);
    // row B-f955: letters of a text that is being written go to the hub ten times a second and stand in no file, so the connect often tears one: its end is fed to nobody, and the gap closes around it, in the accepted window too
    const letTorn = await run(soOf(SO, 't1'), { torn: true }), letWindow = await run(soOf(SO, 't2'), { torn: true, window: true }), letFed = await run(soOf(require(M.write('src/server/session-stdout.js', anchored(soSrc, '      if (gap.torn) before = SJ.dropSaid(before, 1);', '', 'torn-letters-fed'), 'torn-letters-fed')), 'tr1'), { torn: true });
    const allOnce = (x) => !x.threw && x.asked && x.n.join() === '1,1,1' && x.at[0] < x.at[1] && x.at[1] < x.at[2] && !x.warns.some((w) => /was not read/.test(w));
    ok(allOnce(letTorn) && !letTorn.torn && allOnce(letWindow) && !letWindow.torn, 'a line of letters torn by the connect, alone and in front of a line the catch-up fed: every said line once and in its order, the torn end nowhere', { letTorn, letWindow });
    ok(allOnce(letFed) && letFed.torn, 'RED: a gate that feeds it as it came has the torn end in the ring', letFed);
    // r4664: THE SAME GATE WITH THE CODEX CONSUMER — the gate is session-stdout's chat-mode code with no backend branch; the line said
    // between the catch-up and the connect is placed by ORDER as above (appended after the catch-up's read, before the connect)
    const gx = await run(soOf(SO, 'gx'), { backend: 'codex' });
    const rx = await run(soOf(require(M.write('src/server/session-stdout.js', anchored(soSrc, 'if (gap.skipped || !gap.lost) { goOn(); return; }', 'if (true) { goOn(); return; }', 'gap-not-fed codex'), 'gap-not-fed-codex')), 'rx'), { backend: 'codex' });
    ok(!gx.threw && gx.asked && gx.n.join() === '1,1,1' && gx.at[0] < gx.at[1] && gx.at[1] < gx.at[2] && !gx.fence,
      `THE CODEX CONSUMER (src/server/stdout/codex-events.js): what the survivor said between the catch-up and the connect reaches it FIRST (${gx.at.join(' < ')}), each live line once, the fence record never`, gx);
    ok(!rx.threw && rx.n[0] === 0 && rx.n[1] === 1 && rx.n[2] === 1, 'RED (the codex consumer): the gap not fed ⇒ the line said between the catch-up and the connect never reaches the conversation', rx);

    // B-5a4d (lane bl-keys-misc, 主开发 r5757 (1)(2)): A DAEMON PIPE re-opened at its file's END has no preamble — it sends nothing until
    // the wrapper speaks — so the fence is asked AT ONCE. What was said between the read and the attach is in the file only (it is before
    // the END): fed FROM THE FILE. The first live line is the TAIL of one the attach tore (a CLI mid-write): COMPLETED with the file's head,
    // never drawn torn; then each live line once. RED: the release's gate on a pipe (asked only at a first byte that never comes)
    const pipeRun = async (so) => {
      const dir = fs.mkdtempSync(path.join(HOME, 'gate-pipe-')), file = path.join(dir, 'w.buf');
      fs.writeFileSync(file, recClaude(0) + '\n');                                       // what the restore's read took
      const rb = Object.assign(BR.restoreBufOf(file, fs.readFileSync(file)), { fence: true });
      fs.appendFileSync(file, recClaude(1) + '\n');                                      // said after the read, before the attach
      const torn = recClaude(2), cut = Math.floor(torn.length / 2);
      fs.appendFileSync(file, torn + '\n');                                              // said ACROSS the attach: its head before the END
      const Ld = ptyListeners(), Le = ptyListeners(), writes = [];
      const duck = { _pipe: true, pid: noProcessPid(0), onData: (cb) => Ld.on(cb), onExit: (cb) => Le.on(cb), write(x) { writes.push(String(x)); }, resize() { }, kill() { } };
      const sid = 'w-fence7p';
      const sess = { mode: 'chat', backend: 'claude', buffer: recClaude(0) + '\n', sockName: null, clients: new Set(), _normalizer: createMessageManager('claude', sid) };
      const warns = [], w0 = console.warn; console.warn = (...a) => { warns.push(a.map(String).join(' ')); };
      let threw = null;
      try {
        try { so.setupSessionPty(sess, sid, duck, { fence: { rb, read: BR.restoreCatchUp } }); } catch (e) { threw = String((e && e.stack) || e); }
        const askOf = () => writes.map((x) => { try { return JSON.parse(x); } catch { return null; } }).find((o) => o && o.type === 'webui_fence');
        const askedAtOnce = !!askOf();   // no byte has come
        if (!askedAtOnce) await until(() => !!askOf(), 300);
        const ask = askOf();
        if (ask) {   // the wrapper answers: its fence in its file at its place, then on the stream after the tail the END brought
          const fl = SJ.fenceLine(ask.id);
          fs.appendFileSync(file, fl + '\n' + recClaude(3) + '\n');
          Ld.emit(torn.slice(cut) + '\n'); Ld.emit(fl + '\n' + recClaude(3) + '\n');
        } else await until(() => warns.some((w) => /no fence came back/.test(w)), 3000);
        const b = sess.buffer, lines = b.split('\n');
        return { threw, askedAtOnce, at: [1, 2, 3].map((k) => b.indexOf(`GAP-${k}`)), n: [1, 2, 3].map((k) => b.split(`GAP-${k}`).length - 1), whole: lines.filter((l) => l === torn).length, tornDrawn: lines.some((l) => !!l && l !== torn && torn.endsWith(l)), fence: b.includes(SJ.FENCE_TYPE), warns };
      } finally { console.warn = w0; }
    };
    const pg = await pipeRun(soOf(SO, 'pg'));
    ok(!pg.threw && pg.askedAtOnce && pg.n.join() === '1,1,1' && pg.at[0] < pg.at[1] && pg.at[1] < pg.at[2] && pg.whole === 1 && !pg.tornDrawn && !pg.fence,
      `A DAEMON PIPE (attached at its END, no preamble): the fence asked AT ONCE (no byte had come); the line said between the read and the attach fed FROM THE FILE, the line the attach tore COMPLETED from the file (whole once, never torn), each line once, in order (${pg.at.join(' < ')})`, pg);
    const pr = await pipeRun(soOf(require(M.write('src/server/session-stdout.js', anchored(anchored(soSrc, '    if (ptyProcess._pipe && !gate.id) askFence();\n', '', 'pipe-ask-cut'), 'const FENCE_WAIT_MS = 3000,', 'const FENCE_WAIT_MS = 50,', 'pipe-ask-cut-bound'), 'pipe-ask-cut')), 'pr'));
    ok(!pr.threw && !pr.askedAtOnce && pr.n[0] === 0 && pr.warns.some((w) => /no fence came back in \d+ ms/.test(w)), 'RED: the release\'s gate on a pipe (its fence asked only at a first byte that never comes) — past the bound, the line said between the read and the attach is NEVER drawn', pr);
    // r5852 (1): A LONG LINE ALREADY WHOLE IN THE READ, its write to the stream still running at the attach — its tail is no line past the read, so it is
    // set aside and the gap closes around it (row B-f955); where the gap cannot be closed all the same (`stray`: a line that is in no file), the leading
    // fragment is DROPPED, never fed to the ring. RED each: a gate without the drop
    const pipeDuck = (writes, Ld, Le) => ({ _pipe: true, pid: noProcessPid(0), onData: (cb) => Ld.on(cb), onExit: (cb) => Le.on(cb), write(x) { writes.push(String(x)); }, resize() { }, kill() { } });
    const askOf = (writes) => writes.map((x) => { try { return JSON.parse(x); } catch { return null; } }).find((o) => o && o.type === 'webui_fence');
    const tornReadRun = async (so, { stray = false } = {}) => {
      const dir = fs.mkdtempSync(path.join(HOME, 'gate-torn-')), file = path.join(dir, 'w.buf');
      const X = recClaude(5).replace('GAP-5', 'GAP-5-' + 'x'.repeat(4000));
      fs.writeFileSync(file, recClaude(0) + '\n' + X + '\n');                                // the restore's read holds X WHOLE
      const rb = Object.assign(BR.restoreBufOf(file, fs.readFileSync(file)), { fence: true });
      const Ld = ptyListeners(), Le = ptyListeners(), writes = [];
      const sess = { mode: 'chat', backend: 'claude', buffer: recClaude(0) + '\n' + X + '\n', sockName: null, clients: new Set(), _normalizer: createMessageManager('claude', 'w-torn7') };
      const warns = [], w0 = console.warn; console.warn = (...a) => { warns.push(a.map(String).join(' ')); };
      try {
        so.setupSessionPty(sess, 'w-torn7', pipeDuck(writes, Ld, Le), { fence: { rb, read: BR.restoreCatchUp } });
        const ask = askOf(writes), fl = SJ.fenceLine(ask ? ask.id : 'none');
        fs.appendFileSync(file, fl + '\n' + recClaude(6) + '\n');
        Ld.emit(X.slice(X.length - 900) + '\n');                                            // the END fell inside X's stdout write: its last 900 bytes
        if (stray) Ld.emit(recClaude(8) + '\n');
        Ld.emit(fl + '\n' + recClaude(6) + '\n');
        const lines = sess.buffer.split('\n');
        return { asked: !!ask, frag: lines.filter((l) => !!l && l !== X && X.endsWith(l)).length, whole: lines.filter((l) => l === X).length, n6: sess.buffer.split('GAP-6').length - 1, skipped: warns.some((w) => /not in the file/.test(w)) };
      } finally { console.warn = w0; }
    };
    const tg = await tornReadRun(soOf(SO, 'tg'));
    const ts = await tornReadRun(soOf(SO, 'ts'), { stray: true });
    ok(tg.asked && !tg.skipped && [tg, ts].every((x) => x.frag === 0 && x.whole === 1 && x.n6 === 1) && ts.skipped, `A PIPE whose END fell inside a line the read already held WHOLE (its 4 000-byte write still running): the fragment is set aside and the gap closed; beside a line that is in no file the gap is skipped (said) and the fragment DROPPED — the ring holds that line once, whole (${tg.whole}, ${ts.whole}), no fragment (${tg.frag}, ${ts.frag}), and the line after the fence once`, { tg, ts });
    const tr = await tornReadRun(soOf(require(M.write('src/server/session-stdout.js', anchored(soSrc, '      const lead = gap.skipped && ptyProcess._pipe ? SJ.dropTornHead(before, session.buffer) : ', '      const lead = /* MUTANT: the torn head fed */ ', 'pipe-torn-fed'), 'pipe-torn-fed')), 'tr'), { stray: true });
    const tu = await tornReadRun(soOf(require(M.write('src/server/session-stdout.js', anchored(soSrc, '      if (gap.torn) before = SJ.dropSaid(before, 1);', '', 'pipe-torn-kept'), 'pipe-torn-kept')), 'tu'));
    ok(tr.frag === 1 && tu.frag === 1, 'RED: a gate without the one drop or without the other — the torn fragment of that line reaches the ring (it will not parse)', { tr, tu });
    // r5852 (2): A CONVERSATION THAT ENDS INSIDE THE WINDOW — its last lines said and in its file after the read, then it EXITS: the fence is
    // never answered; at the exit the file is read ONCE more from the fence's mark and its whole lines fed. RED: the exit opens the gate unread
    const exitRun = async (so) => {
      const dir = fs.mkdtempSync(path.join(HOME, 'gate-exit-')), file = path.join(dir, 'w.buf');
      fs.writeFileSync(file, recClaude(0) + '\n');
      const rb = Object.assign(BR.restoreBufOf(file, fs.readFileSync(file)), { fence: true });
      fs.appendFileSync(file, recClaude(7) + '\n' + recClaude(8) + '\n');                     // its last lines (the final result): in its file only
      const Ld = ptyListeners(), Le = ptyListeners(), writes = [];
      const sess = { mode: 'chat', backend: 'claude', buffer: recClaude(0) + '\n', sockName: null, clients: new Set(), _normalizer: createMessageManager('claude', 'w-exit7') };
      const warns = [], w0 = console.warn, l0 = console.log; console.warn = (...a) => { warns.push(a.map(String).join(' ')); }; console.log = () => { };
      try {
        so.setupSessionPty(sess, 'w-exit7', pipeDuck(writes, Ld, Le), { fence: { rb, read: BR.restoreCatchUp } });
        try { Le.emit({ exitCode: 0 }); } catch { }                                             // the exit, before any fence
        const b = sess.buffer;
        return { asked: !!askOf(writes), n: [7, 8].map((k) => b.split(`GAP-${k}`).length - 1), at: [7, 8].map((k) => b.indexOf(`GAP-${k}`)) };
      } finally { console.warn = w0; console.log = l0; }
    };
    const xg = await exitRun(soOf(SO, 'xg'));
    ok(xg.asked && xg.n.join() === '1,1' && xg.at[0] < xg.at[1], `A PIPE whose conversation ENDS INSIDE THE WINDOW (its fence never answered): at the exit the file is read once more from the fence's mark — its last lines drawn once, in order (${xg.at.join(' < ')})`, xg);
    const xr = await exitRun(soOf(require(M.write('src/server/session-stdout.js', anchored(soSrc, '      if (exit) {\n', '      if (false) {   /* MUTANT: the exit opens the gate unread */\n', 'pipe-exit-unread'), 'pipe-exit-unread')), 'xr'));
    ok(xr.n.join() === '0,0', 'RED: the exit opens the gate without reading the file — the final lines are on disk, neither drawn nor streamed', xr);
    // r5965 (2)(3)(4)(6) — the exit road's edges, each on the REAL gate with its RED
    const exitScene = async (so, { pipe = true, after = [], live = [], endMark = false, rewrite = false, catchUp = false, preamble = false, bye = false, tag } = {}) => {
      const dir = fs.mkdtempSync(path.join(HOME, `gate-${tag}-`)), file = path.join(dir, 'w.buf');
      fs.writeFileSync(file, recClaude(0) + '\n');
      let rb = Object.assign(BR.restoreBufOf(file, fs.readFileSync(file)), { fence: true }), cu = null;
      if (catchUp) { fs.appendFileSync(file, recClaude(6) + '\n'); cu = BR.restoreCatchUp(rb); }   // the catch-up's own read: rec 6
      for (const l of after) fs.appendFileSync(file, l + '\n');
      if (rewrite) fs.writeFileSync(file, 'x\n');                                                     // a whole rewrite: the read's end is gone
      const Ld = ptyListeners(), Le = ptyListeners(), writes = [];
      const duck = pipe ? pipeDuck(writes, Ld, Le) : { pid: noProcessPid(0), onData: (cb) => Ld.on(cb), onExit: (cb) => Le.on(cb), write(x) { writes.push(String(x)); }, resize() { }, kill() { } };
      const sess = { mode: 'chat', backend: 'claude', buffer: recClaude(0) + '\n', sockName: null, clients: new Set(), _normalizer: createMessageManager('claude', 'w-' + tag) };
      const warns = [], w0 = console.warn, l0 = console.log; console.warn = (...a) => { warns.push(a.map(String).join(' ')); }; console.log = () => { };
      try {
        so.setupSessionPty(sess, 'w-' + tag, duck, { catchUp: cu && cu.text ? cu : null, fence: { rb: cu && cu.text ? cu.rb : rb, read: BR.restoreCatchUp } });
        if (preamble) Ld.emit('\x1b[H\x1b[J');                                                         // dtach's preamble: its first byte (the ask)
        for (const x of live) Ld.emit(x);
        if (bye) Ld.emit('\x1b[999H\r\n[EOF - dtach terminating]\r\n\x1b[?25h');                       // what a real dtach client prints before its exit
        if (endMark) Ld.emit(JSON.stringify({ type: '_remote_exit', code: 0 }) + '\n');                  // the program's own end mark on the tail
        else { try { Le.emit({ exitCode: 0 }); } catch { } }                                            // the exit, before any fence
        if (endMark) await until(() => sess.buffer.includes('GAP-8') || warns.some((w) => /no fence came back/.test(w)), 3000);
        const b = sess.buffer, lines = b.split('\n');
        return { asked: !!askOf(writes), n: [6, 7, 8].map((k) => b.split(`GAP-${k}`).length - 1), lines, warns };
      } finally { console.warn = w0; console.log = l0; }
    };
    // (2) THE DROP MUST NOT EAT A LINE's TAIL AFTER THE EXIT READ: a line that ends «}}», torn before its last «}» by the attach — the exit
    // read feeds its HEAD (which ends as its tail does), the held part is that TAIL: kept, the line closed whole
    const XT = JSON.stringify({ type: 'system', subtype: 'informational', level: 'info', content: 'GAP-8', x: { y: 1 } });
    const t2 = await exitScene(soOf(SO, 't2'), { after: [recClaude(7), XT], live: [XT.slice(XT.length - 1) + '\n'], tag: 't2' });
    ok(t2.lines.filter((l) => l === XT).length === 1 && t2.n[1] === 1, 'r5965 (2): at an exit, the exit read feeds a line\'s HEAD and the held part is its TAIL — NO drop where the exit read fed: the line is closed WHOLE, once (never left open to swallow the next record)', { whole: t2.lines.filter((l) => l === XT).length, n: t2.n });
    const t2r = await exitScene(soOf(require(M.write('src/server/session-stdout.js', anchored(soSrc, '      if (held && ptyProcess._pipe && !(gx && gx.lost)) held = SJ.dropTornHead(held, session.buffer);\n', '      if (held && ptyProcess._pipe) held = SJ.dropTornHead(held, session.buffer);   /* MUTANT: the drop after the exit read */\n', 'exit-drop-tail'), 'exit-drop-tail')), 't2r'), { after: [recClaude(7), XT], live: [XT.slice(XT.length - 1) + '\n'], tag: 't2r' });
    ok(t2r.lines.filter((l) => l === XT).length === 0, 'RED: the drop judged after the exit read — the tail is eaten, the line never closes', { n: t2r.n });
    // row B-f955: …and where the connect tore a line of letters, which stands in no file, the exit's read goes on around it as the fence's does, and its end is fed to nobody
    const halfLine = '"at":0,"from":40,"text":"half of the letters"}\r\n', tornRun = { pipe: false, preamble: true, after: [recClaude(7), recClaude(8)], live: [halfLine, recClaude(8) + '\r\n'] }, tl = await exitScene(soOf(SO, 'tl'), { ...tornRun, tag: 'tl' });
    const tlr = await exitScene(soOf(require(M.write('src/server/session-stdout.js', anchored(soSrc, 'if (gx && gx.torn) held = SJ.dropSaid(held, 1);', '', 'exit-torn-letters'), 'exit-torn-letters')), 'tlr'), { ...tornRun, tag: 'tlr' });
    ok(tl.n[1] === 1 && tl.n[2] === 1 && !tl.lines.some((l) => l.includes('half of the letters')) && tlr.lines.some((l) => l.includes('half of the letters')), 'an exit behind a line of letters that the connect tore: each said line once, the torn end nowhere. RED: it is in the ring', { n: tl.n, warns: tl.warns, red: tlr.n });
    // (3) NOTHING FALLS SILENTLY AT AN EXIT: the file's lines after what the stream LAST brought (journaled, never said before the end) are
    // DRAWN and counted, said; a skipped exit read is said
    const t3 = await exitScene(soOf(SO, 't3'), { after: [recClaude(7), recClaude(8)], live: [recClaude(7) + '\n'], tag: 't3' });
    ok(t3.n[1] === 1 && t3.n[2] === 1 && t3.warns.some((w) => /1 line\(s\) its file holds after what the stream last brought, before its end — drawn/.test(w)), 'r5965 (3): at an exit, the file\'s line AFTER what the stream last brought is DRAWN, once, and counted, said', { n: t3.n, warns: t3.warns });
    const t3r = await exitScene(soOf(require(M.write('src/server/session-stdout.js', anchored(soSrc, '      if (gx && gx.rest) {', '      if (false) {   /* MUTANT: the rest falls silently */', 'exit-rest-silent'), 'exit-rest-silent')), 't3r'), { after: [recClaude(7), recClaude(8)], live: [recClaude(7) + '\n'], tag: 't3r' });
    ok(t3r.n[2] === 0, 'RED: the rest falls silently — that line is on disk, neither drawn nor said', { n: t3r.n });
    const t3s = await exitScene(soOf(SO, 't3s'), { after: [recClaude(7)], rewrite: true, tag: 't3s' });
    ok(t3s.warns.some((w) => /it ended before its fence, and its file could not be read once more \(its buffer was rewritten/.test(w)), 'r5965 (3): an exit read that could not run (the file rewritten: the read\'s end gone) is SAID', { warns: t3s.warns });
    // (4) A PIPE's PROGRAM ENDED RIGHT AFTER THE ATTACH, before it answered the fence: its end mark (`_remote_exit`) on the tail is an EXIT to the
    // gate — the window's lines read once more at that mark. RED: no watch — only the bound opens it, and those lines are lost
    const t4 = await exitScene(soOf(SO, 't4'), { after: [recClaude(7), recClaude(8)], endMark: true, tag: 't4' });
    ok(t4.n[1] === 1 && t4.n[2] === 1 && !t4.warns.some((w) => /no fence came back/.test(w)), 'r5965 (4): a pipe whose program ended right after the attach (its end mark came, no fence): an exit to the gate — the window\'s lines drawn once, no bound waited', { n: t4.n, warns: t4.warns });
    const t4r = await exitScene(soOf(require(M.write('src/server/session-stdout.js', anchored(anchored(soSrc, "      if (kw < 0 && ptyProcess._pipe) {\n        const t = (gate.lineTail || '') + data, nl = t.lastIndexOf('\\n');\n        gate.lineTail = nl < 0 ? t : t.slice(nl + 1);\n        if (nl >= 0 && SJ.endMarkIn(t.slice(0, nl + 1))) { openGate(null, { exit: true }); return; }\n      }\n", '', 'endmark-cut'), 'const FENCE_WAIT_MS = 3000,', 'const FENCE_WAIT_MS = 50,', 'endmark-cut-bound'), 'endmark-cut')), 't4r'), { after: [recClaude(7), recClaude(8)], endMark: true, tag: 't4r' });
    ok(t4r.n[1] === 0 && t4r.n[2] === 0, 'RED: the end mark unread — the bound opens the gate, and the window\'s lines are lost', { n: t4r.n, warns: t4r.warns });
    // r6030: THE END MARK IS A WHOLE LINE of the daemon's own shape — a held line that QUOTES it (a tool's input holding {"type":"_remote_exit"},
    // journaled then said) does NOT open the gate: the window's lines wait for the fence, then are fed once. RED: the tip's substring test
    // opens the gate as an exit at the quote
    const QUOTE = JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_q', name: 'Bash', input: { type: '_remote_exit', code: 0 } }] } });
    const quoteScene = async (so, tag) => {
      const dir = fs.mkdtempSync(path.join(HOME, `gate-${tag}-`)), file = path.join(dir, 'w.buf');
      fs.writeFileSync(file, recClaude(0) + '\n');
      const rb = Object.assign(BR.restoreBufOf(file, fs.readFileSync(file)), { fence: true });
      fs.appendFileSync(file, recClaude(7) + '\n' + recClaude(8) + '\n' + QUOTE + '\n');               // the window's lines, then the quoting one journaled
      const Ld = ptyListeners(), Le = ptyListeners(), writes = [];
      const sess = { mode: 'chat', backend: 'claude', buffer: recClaude(0) + '\n', sockName: null, clients: new Set(), _normalizer: createMessageManager('claude', 'w-' + tag) };
      const warns = [], w0 = console.warn, l0 = console.log; console.warn = (...a) => { warns.push(a.map(String).join(' ')); }; console.log = () => { };
      try {
        so.setupSessionPty(sess, 'w-' + tag, pipeDuck(writes, Ld, Le), { fence: { rb, read: BR.restoreCatchUp } });
        Ld.emit(QUOTE + '\n');                                                                        // said: a conversation's own line, quoting the mark
        const early = sess.buffer.split('GAP-7').length - 1;                                          // drawn already = the gate opened at the quote
        const ask = askOf(writes), fl = SJ.fenceLine(ask ? ask.id : 'none');
        fs.appendFileSync(file, fl + '\n' + recClaude(9) + '\n'); Ld.emit(fl + '\n' + recClaude(9) + '\n');
        const b = sess.buffer;
        return { early, n: [7, 8, 9].map((k) => b.split(`GAP-${k}`).length - 1) };
      } finally { console.warn = w0; console.log = l0; }
    };
    const tq = await quoteScene(soOf(SO, 'tq'), 'tq');
    ok(tq.early === 0 && tq.n.join() === '1,1,1', `r6030: a held line that QUOTES the end mark (inside a tool's input) does NOT open the gate — the window's lines wait for the fence (${tq.early} drawn before it), then are fed once (${tq.n.join(',')})`, tq);
    const tqr = await quoteScene(soOf(require(M.write('src/server/session-stdout.js', anchored(soSrc, "      if (kw < 0 && ptyProcess._pipe) {\n        const t = (gate.lineTail || '') + data, nl = t.lastIndexOf('\\n');\n        gate.lineTail = nl < 0 ? t : t.slice(nl + 1);\n        if (nl >= 0 && SJ.endMarkIn(t.slice(0, nl + 1))) { openGate(null, { exit: true }); return; }\n      }\n", "      if (kw < 0 && ptyProcess._pipe && win.includes('\"type\":\"_remote_exit\"')) { openGate(null, { exit: true }); return; }   /* MUTANT: the tip's substring test */\n", 'endmark-substring'), 'endmark-substring')), 'tqr'), 'tqr');
    ok(tqr.early === 1, 'RED: the tip\'s substring test — the quote opens the gate as an EXIT before the fence (its window\'s lines drawn at the quote)', tqr);
    // (6) THE DTACH ROAD (production) — its survivor ends before its fence too: its last lines drawn once; and the rare line said twice (the
    // accepted window: the catch-up fed it and the stream brought it again before the end) is drawn twice and SAID
    const t6 = await exitScene(soOf(SO, 't6'), { pipe: false, preamble: true, after: [recClaude(7), recClaude(8)], tag: 't6' });
    ok(t6.asked && t6.n[1] === 1 && t6.n[2] === 1, 'r5965 (6): THE DTACH ROAD — a survivor that ends before its fence: its last lines (in its file only) drawn once, by the same exit read', { n: t6.n });
    const t6w = await exitScene(soOf(SO, 't6w'), { pipe: false, preamble: true, catchUp: true, after: [recClaude(7)], live: [recClaude(6) + '\r\n'], tag: 't6w' });
    ok(t6w.n[0] === 2 && t6w.n[1] === 1 && t6w.warns.some((w) => /1 line\(s\) the catch-up fed came live again before its end \(the accepted window: drawn twice\)/.test(w)), 'r5965 (6): …the rare line SAID TWICE (the catch-up fed it, the stream brought it again before the end): drawn twice — and SAID, nothing lost', { n: t6w.n, warns: t6w.warns });
    // B-54e3: …behind what a REAL dtach client prints before its exit (its goodbye). RED: read as the survivor's lines, that gap never closed
    const byeRun = { pipe: false, preamble: true, after: [recClaude(7), recClaude(8)], live: [recClaude(8) + '\r\n'], bye: true }, t7 = await exitScene(soOf(SO, 't7'), { ...byeRun, tag: 't7' });
    const t7r = await exitScene(soOf(require(M.write('src/server/session-stdout.js', anchored(soSrc, '        [held, bye] = SJ.splitGoodbye(held);', '        /* MUTANT: the goodbye read as said */', 'claude-goodbye'), 'claude-goodbye')), 't7r'), { ...byeRun, tag: 't7r' });
    ok(t7.n[1] === 1 && t7.n[2] === 1 && !t7.warns.some((w) => /could not be read once more/.test(w)) && t7r.n[1] === 0, `…behind a real dtach client's goodbye: the line said in the gap is drawn, each once (${t7.n.join(',')}); RED: the goodbye read as said ⇒ that line is not drawn (${t7r.n.join(',')})`, { t7: t7.n, warns: t7.warns, t7r: t7r.n });
  }

  console.log('— ⑧ THE GAP, PURE (src/said-journal.js fenceGap)');
  {
    const fl = SJ.fenceLine('P'), A = '{"type":"a","n":1}', B = '{"type":"a","n":2}', C = '{"type":"a","n":3}', ACK = '{"type":"_stdin_ack","timestamp":1}';
    const g1 = SJ.fenceGap({ text: `${A}\n${B}\n${fl}\n${C}\n`, drop: '' }, fl, `${B}\r\n`);
    const g2 = SJ.fenceGap({ text: `${A}\n${B}\n${fl}\n` }, fl, `\x1b[H\x1b[J${B.slice(5)}\r\n`);
    const g3 = SJ.fenceGap({ text: `${A}\n${B}\n${fl}\n` }, fl, `${ACK}\r\n${B}\r\n`);
    const g4 = SJ.fenceGap({ text: `${A}\n${fl}\n` }, fl, `${C}\r\n`);
    const g5 = SJ.fenceGap({ text: `${A}\n` }, fl, '');
    const g6 = SJ.fenceGap(null, fl, ''), g7 = SJ.fenceGap({ skipped: 'rewritten' }, fl, '');
    const g8 = SJ.fenceGap({ text: `${A}\n${B}\n${fl}\n` }, fl, '');
    const X = '{"type":"a","n":9}', g9 = SJ.fenceGap({ text: `${B}\n${fl}\n` }, fl, `${X}\r\n${B}\r\n`, `${A}\n${X}\n`), g9n = SJ.fenceGap({ text: `${B}\n${fl}\n` }, fl, `${X}\r\n${B}\r\n`);
    ok(g1.lost === `${A}\n` && g2.lost === `${A}\n${B.slice(0, 5)}` && g3.lost === `${A}\n` && g8.lost === `${A}\n${B}\n`,
      'the gap = the file\'s lines before the fence less the live stream\'s END: a line the connect tore gives back its head; the preamble and the transport records are no live line; nothing live ⇒ all of it', { g1, g2, g3, g8 });
    ok(!!g4.skipped && !!g5.skipped && !!g6.skipped && g7.skipped === 'rewritten', 'a live line the file does not hold, no fence in the file, no file past the catch-up: fed nothing, the reason said', { g4, g5, g6, g7 });
    ok(g9.lost === '' && g9.twice === 1 && !!g9n.skipped, `THE ACCEPTED WINDOW (r1266): a line the catch-up fed that came live again is set aside as drawn twice (${g9.twice}) — the gap is the rest, nothing said lost; without the catch-up's text it reads as a mismatch`, { g9, g9n });
    // r1418 (3): the window FEEDS lost text — a set-aside line followed by a REAL gap line (C: said after the catch-up, dropped by dtach)
    const gw = (sj) => sj.fenceGap({ text: `${C}\n${B}\n${fl}\n` }, fl, `${X}\r\n${B}\r\n`, `${A}\n${X}\n`);
    const SJnw = require(M.write('src/said-journal.js', anchored(read('src/said-journal.js'), '  if (m.miss !== undefined && fed) {', '  if (false) {', 'no-accepted-window'), 'no-accepted-window'));
    const g10 = gw(SJ), r10 = gw(SJnw);
    ok(g10.lost === `${C}\n` && g10.twice === 1, `the accepted window with a REAL gap line after the set-aside one: the drawn-twice line set aside (${g10.twice}), the gap line FED (${JSON.stringify(g10.lost)})`, g10);
    ok(!!r10.skipped && !r10.lost, `RED: the window cut ⇒ a mismatch: fed nothing — the gap line is lost (${r10.skipped})`, r10);
  }

  {   // r5852: the two PURE helpers of the pipe's gate
    const ring = '{"x":1}\n{"long":"abc-the-tail"}\n';
    ok(SJ.dropTornHead('the-tail"}\n{"a":2}\n', ring) === '{"a":2}\n' && SJ.dropTornHead('{"long":"abc-the-tail"}\n', ring) === '{"long":"abc-the-tail"}\n' && SJ.dropTornHead('{"b":3}\n', ring) === '{"b":3}\n' && SJ.dropTornHead('no-newline-yet', ring) === 'no-newline-yet',
      'dropTornHead (PURE): a first line that is a TAIL of the ring\'s last whole line is dropped; that whole line said again, another line, or a first line not ended yet are kept');
    const g1 = SJ.exitGap({ text: '{"a":1}\n{"b":2}\n{"c"', drop: '' }, '{"b":2}\n', ''), g2 = SJ.exitGap(null, '', ''), g3 = SJ.exitGap({ skipped: 'rewritten' }, '', '');
    ok(g1.lost === '{"a":1}\n' && !g2.skipped && !g2.lost && !g2.rest && g3.skipped === 'rewritten', 'exitGap (PURE): the file\'s WHOLE lines past the catch-up, minus what the stream brought (fenceGap\'s match) — a partial last line never fed; nothing written is no gap (B-54e3), a skipped catch-up is one: neither feeds anything', { g1, g2, g3 });
  }

  {   // r5965 (1): AN EDGE INSIDE A CHARACTER — bytes of a Chinese line, cut INSIDE a character, fed as BYTES through the REAL decoder
    // (src/utf8-stream.js, the stream's one decoder): its leading bytes decode as replacement marks; dropTornHead strips them before its test
    const { utf8Stream } = require(path.join(REPO, 'src/utf8-stream.js'));
    const RM = String.fromCharCode(0xfffd);
    const ZH = JSON.stringify({ type: 'assistant', text: '这是一条很长的中文回答，它在附着时仍在写入，最后一句也是中文' });
    const bytes = Buffer.from(ZH + '\n'); let k = bytes.length - 24; while (k > 0 && (bytes[k] & 0xc0) !== 0x80) k--;   // a continuation byte: INSIDE a character
    let dec = ''; const decode = utf8Stream((x) => { dec += x; }); decode(bytes.subarray(k));
    const ringZ = '{"x":1}\n' + ZH + '\n';
    const SJ_SRC = read('src/said-journal.js'), STRIP = '.replace(/^' + String.fromCharCode(92) + 'uFFFD+/, \'\')';
    const NOSTRIP = require(M.write('src/said-journal.js', anchored(SJ_SRC, STRIP, '', 'no-fffd-strip'), 'no-fffd-strip'));
    ok(dec.startsWith(RM) && SJ.dropTornHead(dec, ringZ) === '', `r5965 (1): an attach edge INSIDE a character — its bytes through the real decoder begin with replacement marks (${dec.indexOf(dec.replace(new RegExp('^' + RM + '+'), ''))}); dropTornHead strips them and DROPS the fragment (a tail of the ring's last whole line)`, { head: dec.slice(0, 12) });
    ok(!!NOSTRIP && NOSTRIP.dropTornHead(dec, ringZ) === dec, 'RED: dropTornHead without the strip — the suffix test misses, and the fragment would reach the ring');
    const QUOTE_PURE = JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', input: { type: '_remote_exit', code: 0 } }] } });
    const MARK = JSON.stringify({ type: '_remote_exit', code: 0 });
    ok(SJ.endMarkIn(MARK + '\n') && SJ.endMarkIn('{"type":"x"}\n' + MARK + '\r\n') && !SJ.endMarkIn(QUOTE_PURE + '\n') && !SJ.endMarkIn('say "type":"_remote_exit" here\n') && !SJ.endMarkIn('{"type":"_remote_exit"'),
      'r6030 endMarkIn (PURE): the daemon\'s own mark, a whole line (\\r\\n too), is the end; a line that QUOTES it (inside a tool\'s input), a text that names it, or an unended line is not');
    const g4 = SJ.exitGap({ text: '{"a":1}\n{"b":2}\n{"c":3}\n', drop: '' }, '{"a":1}\n', '');
    ok(g4.lost === '' && g4.rest === '{"b":2}\n{"c":3}\n', 'r5965 (3): exitGap names the file\'s lines AFTER the stream\'s last line (`rest`), never lost silently', g4);
  }

  console.log('— ⑨ THE CENSUS: every ring add and every stdout write of the four wrappers, classified');
  {
    // a comment's whole line goes FIRST: one that names `fs/*` opens no block (it hid two hundred lines of the ACP wrapper from this walk)
    const strip = (t) => t.replace(/^[ \t]*\/\/[^\n]*/gm, '').replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, '')).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
    // a ring add goes to the journal on its line or the next, also one that is never said (the claude wrapper's `laid`: a held copy, a frame's body, an answered permission; row B-f955); the rest have their reasons —
    // and every stdout write goes after the journal's flush (`onDisk` there) or is a transport record (never in the ring)
    const NOT_SAID = { [CW]: [
      ['KC.pinnedLines(', null, 1, 'the trim\'s pins: a held copy\'s line written again at the head'],
      ["type: '_remote_state'", null, 3, 'a transport record (filtered before the normalizer, never in the ring): connected, reconnecting, and the may-run end (B-0bd4 U2 (b), endMayRun)'],
      ['function tell(rec) {', null, 1, 'letters of a text that is being written (row B-f955): for the hub that listens now, in no file and in no ring'],
      ['const TAIL_JS = ', null, 1, 'the transcript tail reader\'s OWN stdout (B-5a4d root, unit 2: a script the wrapper runs in a child of its own) — the child\'s pipe back to the wrapper, never the wrapper\'s stdout nor its ring'],
    ], [CX]: [
      ['JSON.stringify(nack)', null, 1, 'a torn stdin line\'s receipt (transport)'],
      ['JSON.stringify(ack)', null, 1, 'the stdin ack (transport)'],
      ["type: '_stdin_ack', timestamp: Date.now(), reads: true", null, 1, 'the word that it reads (transport; row B-fea9)'],
    ], [AW]: [
      ['JSON.stringify(nack)', null, 1, 'a torn stdin line\'s receipt (transport)'],
      ['JSON.stringify(ack)', null, 1, 'the stdin ack (transport)'],
      ["type: '_stdin_ack', timestamp: Date.now(), reads: true", null, 1, 'the word that it reads (transport; row B-fea9)'],
    ], [AG]: [
      ['JSON.stringify(nack)', null, 1, 'a torn stdin line\'s receipt (transport)'],
      ['JSON.stringify(ack)', null, 1, 'the stdin ack (transport)'],
      ["type: '_stdin_ack', timestamp: Date.now(), reads: true", null, 1, 'the word that it reads (transport; row B-fea9)'],
    ] };
    const SAID = { [CW]: 5, [CX]: 2, [AW]: 2, [AG]: 2 };
    const census = (rel, src) => {
      const L = strip(src).split('\n'), next = (i) => { for (let k = i + 1; k < L.length; k++) if (L[k].trim()) return L[k]; return ''; };
      let said = 0; const unlisted = [], seen = new Map();
      const classify = (ln, i, what) => { const row = NOT_SAID[rel].find(([a, b]) => ln.includes(a) && (b === null || next(i).includes(b))); if (!row) unlisted.push(`${rel}:${i + 1} (${what})`); else seen.set(row, (seen.get(row) || 0) + 1); };
      L.forEach((ln, i) => {
        if (/\bbuffer \+= /.test(ln)) { if (ln.includes('JOURNAL.add(') || next(i).includes('JOURNAL.add(')) said++; else classify(ln, i, 'a ring add'); }
        if (/process\.stdout\.write\(/.test(ln) && (ln.startsWith('function tell(') || !L.slice(Math.max(0, i - 6), i + 1).some((x) => x.includes('JOURNAL.flush()') || x.includes('onDisk(')))) classify(ln, i, 'a stdout write');
      });
      return { said, unlisted, wrong: NOT_SAID[rel].filter((row) => (seen.get(row) || 0) !== row[2]).map((row) => `«${row[0]}» ${seen.get(row) || 0} of ${row[2]}`) };
    };
    const cw = census(CW, cwSrc), cx = census(CX, cxSrc), aw = census(AW, awSrc), ag = census(AG, agSrc), all4 = [[CW, cw], [CX, cx], [AW, aw], [AG, ag]];
    const pl = census(CW, cwSrc + "\nfunction plantedSay(x, r) {\n  buffer += x + '\\n'; schedulePersist();\n  process.stdout.write(JSON.stringify(r) + '\\n');\n}\n");
    ok(all4.every(([rel, c]) => c.said === SAID[rel] && !c.unlisted.length && !c.wrong.length),
      `every ring add of the four wrappers is a said line the journal takes (${all4.map(([, c]) => c.said).join(' + ')}) or names why it is never said, and every stdout write follows the journal's flush or is a transport record (unlisted ${all4.flatMap(([, c]) => c.unlisted).join(', ') || 'none'}; ${all4.flatMap(([, c]) => c.wrong).join(', ') || 'every row as counted'})`, { cw, cx, aw, ag });
    ok(pl.unlisted.length === 2 && pl.unlisted.every((u) => u.startsWith(`${CW}:`)), `CONTROL: a planted ring add and a planted stdout write outside the journal are named (${pl.unlisted.join(', ')})`, pl);
  }

  console.log('— ⑪ THE RESTORE READS WHOLE LINES ONLY (主开发 r1236): a catch-up that lands in the middle of an append');
  {
    const BR = require(path.join(REPO, 'src/server/boot-restore.js'));
    const brSrc = read('src/server/boot-restore.js');
    const BRr = require(M.write('src/server/boot-restore.js', anchored(brSrc, "const whole = body.subarray(0, nl + 1), text = whole.toString('utf-8')", "const whole = body.subarray(0, nl + 1), text = body.toString('utf-8')", 'feeds-the-torn-tail'), 'feeds-the-torn-tail'));   // the base's shape: the read's tail fed as it lay
    const { ptyListeners } = require(path.join(REPO, 'src/pty-duck.js'));
    const { createMessageManager } = require(path.join(REPO, 'src/normalizers'));
    const SO = require(path.join(REPO, 'src/server/session-stdout.js'));
    const anyFn = () => new Proxy(function () { }, { get: (t, k) => (k === 'then' || typeof k === 'symbol' ? undefined : anyFn()), apply: () => undefined });
    const soOf = (tag) => { const dd = fs.mkdtempSync(path.join(HOME, `so11-${tag}-`)); for (const x of ['buffers', 'meta']) fs.mkdirSync(path.join(dd, x)); const engine = new Proxy({ _vsuPending: new Map() }, { get: (t, k) => (k in t ? t[k] : anyFn()), has: () => true });
      return SO.create({ rootDir: dd, BUFFERS_DIR: path.join(dd, 'buffers'), META_DIR: path.join(dd, 'meta'), DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: path.join(dd, 'none'), CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: new Map(), engine,
        checkClaudeGoalStatus() { }, broadcastToSession() { }, broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { }, daemonPtyShim: (h) => h, sbSeenFirst: () => true, getDeviceMgr: () => null, getHosts: () => null,
        getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), getTelemetry: () => null, getNoConvoRef: () => ({ map: new Map() }), getDeliver: () => ({ stashFor: () => ({}) }), getBrain: () => anyFn(), getPages: () => null, getPermissionRules: () => null, agentEnv: () => ({}) }); };
    const rec = (k) => JSON.stringify({ type: 'system', subtype: 'informational', level: 'info', content: `GAP-${k}` });
    const BIG = JSON.stringify({ type: 'system', subtype: 'init', session_id: 'w11', cwd: '/' + 'p'.repeat(9000), apiKeySource: 'the-whole-line' });   // a line over two pages
    const run = async (BRm) => {
      const dir = fs.mkdtempSync(path.join(HOME, 'whole-')), file = path.join(dir, 'w.buf');
      fs.writeFileSync(file, rec(0) + '\n');
      const rb0 = Object.assign(BRm.restoreBufOf(file, fs.readFileSync(file)), { fence: true });   // a journaled wrapper's read
      const head = BIG.slice(0, 4000);
      fs.appendFileSync(file, rec(1) + '\n' + head);   // THE PLACED STALL: the append of BIG half-written under the catch-up's read
      const cu = BRm.restoreCatchUp(rb0);
      fs.appendFileSync(file, BIG.slice(4000) + '\n');   // the append completes after the read
      const Ld = ptyListeners(), Le = ptyListeners(), writes = [];
      const duck = { pid: noProcessPid(0), onData: (cb) => Ld.on(cb), onExit: (cb) => Le.on(cb), write(x) { writes.push(String(x)); }, resize() { }, kill() { } };
      const sid = 'w-whole11';
      const sess = { mode: 'chat', backend: 'claude', buffer: rec(0) + '\n', sockName: null, clients: new Set(), _normalizer: createMessageManager('claude', sid) };
      const so = soOf(BRm === BR ? 'g' : 'r');
      const w0 = console.warn; console.warn = () => { };
      let threw = null;
      try {
        try { so.setupSessionPty(sess, sid, duck, { catchUp: cu && cu.text ? cu : null, fence: { rb: cu && cu.text ? cu.rb : rb0, read: BRm.restoreCatchUp } }); } catch (e) { threw = String((e && e.stack) || e); }
        Ld.emit('\x1b[H\x1b[J');
        const ask = writes.map((x) => { try { return JSON.parse(x); } catch { return null; } }).find((o) => o && o.type === 'webui_fence');
        const fl = SJ.fenceLine(ask ? ask.id : 'none');
        fs.appendFileSync(file, fl + '\n' + rec(3) + '\n'); Ld.emit(fl + '\r\n' + rec(3) + '\r\n');
      } finally { console.warn = w0; }
      const at = ['GAP-1', '"apiKeySource":"the-whole-line"', 'GAP-3'].map((x) => sess.buffer.indexOf(x));
      return { threw, fedText: !!(cu && cu.text), tornFed: !!(cu && cu.text && cu.text.includes(head) && !cu.text.includes(BIG)), partial: cu && cu.rb ? cu.rb.partial.length : null, parsed: sess._apiKeySource || null, gap1: sess.buffer.split('GAP-1').length - 1, gap3: sess.buffer.split('GAP-3').length - 1, order: at[0] >= 0 && at[0] < at[1] && at[1] < at[2] };
    };
    const g = await run(BR), r = await run(BRr);
    ok(!g.threw && g.fedText && !g.tornFed && g.partial === 4000 && g.parsed === 'the-whole-line' && g.gap1 === 1 && g.gap3 === 1 && g.order,
      `a catch-up read landing in the middle of an append feeds only its WHOLE lines: the torn tail (${g.partial} bytes) is that read's partial, and the line arrives WHOLE through the fence, parsed by the real claude consumer (its apiKeySource «${g.parsed}»), once, in its order (the caught-up line, the whole line, the live line)`, g);
    ok(!r.threw && r.tornFed && r.parsed === null, 'RED: the read\'s tail fed as it lay (the base\'s shape) ⇒ the consumer holds the head, the whole line lands on top of it, and that said line is lost (nothing parsed)', r);
  }

  console.log('— ⑫ AFTER A FAILED APPEND NOTHING IS APPENDED until a whole rewrite · ⑬ THE APPEND BUDGET');
  {
    const SJr = require(M.write('src/said-journal.js', anchored(sjSrc, 'fd = closeWritten(fd, where, say); armed = false;\n    if (!failedSaid)', 'fd = closeWritten(fd, where, say);\n    if (!failedSaid)', 'armed-after-failure'), 'armed-after-failure'));   // stale-pins: kept (the red plants the base's fail(): armed left set)
    const SJo = require(M.write('src/said-journal.js', anchored(sjSrc, 'rewritten() { pending = \'\'; armed = true; since = 0; failedSaid = false; overSaid = false;', 'rewritten() { pending = \'\'; armed = true; since = 0; overSaid = false;', 'said-once-a-life'), 'said-once-a-life'));
    const SJb = require(M.write('src/said-journal.js', anchored(sjSrc, 'if (since + b.length > budget) {', 'if (false) {', 'no-budget'), 'no-budget'));
    const line = (k) => `{"type":"a","n":${k},"pad":"${'x'.repeat(40)}"}\n`;
    const episode = (SJm) => {
      const dir = fs.mkdtempSync(path.join(HOME, 'fail-')), f = path.join(dir, 'j.buf'); fs.writeFileSync(f, '');
      let calls = 0, failAt = 2; const said = []; let ring = '';
      const plan = { openSync: (p, m) => fs.openSync(p, m), writeSync: (fd, b, off, len) => { calls++; if (calls === failAt) { fs.writeSync(fd, b, off, Math.floor(len / 2)); const e = new Error('planted: no space left'); e.code = 'ENOSPC'; throw e; } return fs.writeSync(fd, b, off, len); } };
      const j = SJm.create({ file: f, rewrite: () => { fs.writeFileSync(f, ring); j.rewritten(); }, say: (l) => said.push(l), fs: plan });
      const put = (k) => { ring += line(k); j.add(line(k)); return j.flush(); };
      put(1); put(2); put(3); put(4);   // 1 arms (a whole rewrite), 2 appended, 3 torn (half, then ENOSPC), 4 after the failure
      const afterFail = readFile(f), saidFirst = said.length;
      fs.writeFileSync(f, ring); j.rewritten();   // the timer's whole rewrite succeeds: the episode ends
      put(5); calls = 0; failAt = 1; put(6);   // a second episode
      j.close();
      return { torn: afterFail.includes(line(3).slice(0, 20)) && !afterFail.includes(line(3)), four: afterFail.includes('"n":4'), saidFirst, saidAll: said.length, fiveWhole: readFile(f).includes(line(5)) };
    };
    const g = episode(SJ), r = episode(SJr), o = episode(SJo);
    ok(g.torn && !g.four && g.saidFirst === 1 && g.fiveWhole && g.saidAll === 2,
      'a write that throws after a partial write leaves half a record — and NOTHING more is appended until a whole rewrite succeeds; after it the journal appends again; a second failure episode is said again', g);
    ok(r.four, 'RED: the journal left armed after the failure ⇒ the next record is appended onto the torn one (two records, one line no reader parses)', r);
    ok(o.saidAll === 1, 'RED: said once a life ⇒ the second episode is silent', o);
    const budget = (SJm) => {
      const dir = fs.mkdtempSync(path.join(HOME, 'budget-')), f = path.join(dir, 'b.buf'); fs.writeFileSync(f, '');
      const said = []; let ring = '';
      const j = SJm.create({ file: f, rewrite: () => { fs.writeFileSync(f, ring); j.rewritten(); }, say: (l) => said.push(l), budget: 3 * line(0).length });
      const res = []; for (let k = 1; k <= 7; k++) { ring += line(k); j.add(line(k)); res.push(j.flush()); }   // 1 arms; then appends with no rewrite
      j.close();
      return { res: res.map((x) => (x ? 1 : 0)).join(''), size: fs.statSync(f).size, said: said.filter((l) => /since the last whole rewrite/.test(l)).length };
    };
    const gb = budget(SJ), rb = budget(SJb);
    const big = (() => { const dir = fs.mkdtempSync(path.join(HOME, 'big-')), f = path.join(dir, 'g.buf'); fs.writeFileSync(f, ''); const said = []; let ring = ''; const j = SJ.create({ file: f, rewrite: () => { fs.writeFileSync(f, ring); j.rewritten(); }, say: (l) => said.push(l), budget: 32 });
      ring += line(1); j.add(line(1)); j.flush(); ring += line(2); j.add(line(2)); const r2 = j.flush(); j.close(); return { r2, said }; })();
    ok(gb.res === '1111000' && gb.said === 1 && gb.size === 4 * line(0).length,
      `the append budget: past ${3 * line(0).length} bytes appended since the last whole rewrite nothing more is appended, and that is said once (${gb.res}; the file ${gb.size} bytes)`, gb);
    ok(rb.res === '1111111' && rb.size === 7 * line(0).length, 'RED: no budget ⇒ the file grows with every append while the whole rewrite never comes', rb);
    ok(big.r2 === false && big.said.some((l) => l.includes(`a write of ${line(2).length} bytes would pass its bound`)), `a single line over the budget is named by its size (r1266 (e): never «appended 0 bytes»)`, big);
  }

  console.log('— ⑭ A TERMINAL\'S CATCH-UP IS FED AS READ (主开发 r1266, the MUST) · ⑮ A READ TORN INSIDE A MANY-BYTE CHARACTER');
  {
    const BR = require(path.join(REPO, 'src/server/boot-restore.js')), brSrc = read('src/server/boot-restore.js');
    const BRall = require(M.write('src/server/boot-restore.js', anchored(brSrc, 'if (!rb.fence && !rb.wholeLines) return body.length > pb.length', 'if (false) return body.length > pb.length', 'whole-lines-for-all'), 'whole-lines-for-all'));   // stale-pins: kept (the red plants the follow's first shape: whole lines for every survivor)
    const BRtext = require(M.write('src/server/boot-restore.js', anchored(brSrc, 'pfx = body.subarray(0, pb.length).equals(pb);', "pfx = body.toString('utf-8').startsWith(rb.partial);", 'partial-as-text'), 'partial-as-text'));
    const { ptyListeners } = require(path.join(REPO, 'src/pty-duck.js'));
    const { createMessageManager } = require(path.join(REPO, 'src/normalizers'));
    const SO = require(path.join(REPO, 'src/server/session-stdout.js'));
    const anyFn = () => new Proxy(function () { }, { get: (t, k) => (k === 'then' || typeof k === 'symbol' ? undefined : anyFn()), apply: () => undefined });
    const soOf = (tag) => { const dd = fs.mkdtempSync(path.join(HOME, `so14-${tag}-`)); for (const x of ['buffers', 'meta']) fs.mkdirSync(path.join(dd, x)); const engine = new Proxy({ _vsuPending: new Map() }, { get: (t, k) => (k in t ? t[k] : anyFn()), has: () => true });
      return SO.create({ rootDir: dd, BUFFERS_DIR: path.join(dd, 'buffers'), META_DIR: path.join(dd, 'meta'), DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: path.join(dd, 'none'), CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: new Map(), engine,
        checkClaudeGoalStatus() { }, broadcastToSession() { }, broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { }, daemonPtyShim: (h) => h, sbSeenFirst: () => true, getDeviceMgr: () => null, getHosts: () => null,
        getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), getTelemetry: () => null, getNoConvoRef: () => ({ map: new Map() }), getDeliver: () => ({ stashFor: () => ({}) }), getBrain: () => anyFn(), getPages: () => null, getPermissionRules: () => null, agentEnv: () => ({}) }); };
    const duckOf = () => { const Ld = ptyListeners(), Le = ptyListeners(); return { pid: noProcessPid(0), onData: (cb) => Ld.on(cb), onExit: (cb) => Le.on(cb), write() { }, resize() { }, kill() { } }; };
    // ⑭ a plain shell survivor: the timer writes a question with NO line end into its screen file inside the attach window
    const term = (BRm, tag) => {
      const dir = fs.mkdtempSync(path.join(HOME, 'term-')), file = path.join(dir, 't.buf');
      fs.writeFileSync(file, '$ ./deploy.sh\r\n');
      const rb = BRm.restoreBufOf(file, fs.readFileSync(file));   // a terminal's read: no fence (its sidecar adverts none)
      const ASKQ = 'Overwrite existing file? [y/N] ';
      fs.writeFileSync(file + '.t', '$ ./deploy.sh\r\nchecking…\r\n' + ASKQ); fs.renameSync(file + '.t', file);   // rewritten WHOLE (the terminal's own road)
      const cu = BRm.restoreCatchUp(rb);
      const sess = { mode: 'terminal', backend: 'terminal', buffer: '$ ./deploy.sh\r\n', sockName: null, clients: new Set() };
      let threw = null; try { soOf(tag).setupSessionPty(sess, 'w-term14', duckOf(), { catchUp: cu && cu.text ? cu : null }); } catch (e) { threw = String((e && e.stack) || e); }
      return { threw, fed: !!(cu && cu.text && cu.text.includes(ASKQ)), shown: sess.buffer.endsWith(ASKQ) };
    };
    const tg = term(BR, 'tg'), tr = term(BRall, 'tr');
    ok(!tg.threw && tg.fed && tg.shown, 'a TERMINAL survivor whose screen file gains a question with no line end in the attach window: its catch-up feeds the read as the release did — the question is on the screen', tg);
    ok(!tr.threw && !tr.fed && !tr.shown, 'RED: whole lines for every survivor (the follow\'s first shape) ⇒ the question is never drawn: the program waits on an answer nobody is asked', tr);
    // ⑮ a chat survivor's registration read torn INSIDE a many-byte character (a Chinese line): the read's partial ends in a
    // replacement mark — compared as BYTES, the head leaves the buffer and the whole line comes back once
    const cjk = (BRm, tag, fenced = false) => {
      const dir = fs.mkdtempSync(path.join(HOME, 'cjk-')), file = path.join(dir, 'c.buf');
      const LINE = JSON.stringify({ type: 'system', subtype: 'informational', level: 'info', content: '这是一个会被撕开的中文句子，在一个多字节字符的中间' });
      const lb = Buffer.from(LINE + '\n', 'utf-8'), cut = lb.indexOf(Buffer.from('撕', 'utf-8')) + 1;   // inside the character's three bytes
      fs.writeFileSync(file, Buffer.concat([Buffer.from('{"type":"system","subtype":"informational","content":"head"}\n'), lb.subarray(0, cut)]));
      const raw = fs.readFileSync(file), rb = BRm.restoreBufOf(file, raw);
      if (fenced) rb.fence = true;   // r1418 (1): a journaled wrapper (its sidecar adverts the fence): the whole-lines road
      fs.appendFileSync(file, lb.subarray(cut));
      const cu = BRm.restoreCatchUp(rb);
      const sid = 'w-cjk15', sess = { mode: 'chat', backend: 'claude', buffer: raw.toString('utf-8'), sockName: null, clients: new Set(), _normalizer: createMessageManager('claude', sid) };
      let threw = null; try { soOf(tag).setupSessionPty(sess, sid, duckOf(), { catchUp: cu && cu.text ? cu : null }); } catch (e) { threw = String((e && e.stack) || e); }
      return { threw, torn: rb.partial.includes('�'), dropped: !!(cu && cu.drop), whole: sess.buffer.split(LINE).length - 1, mark: sess.buffer.includes('�') };
    };
    const cg = cjk(BR, 'cg'), cr = cjk(BRtext, 'cr');
    ok(!cg.threw && cg.torn && cg.dropped && cg.whole === 1 && !cg.mark, 'a registration read torn INSIDE a many-byte character (its partial ends in a replacement mark): compared as bytes, the torn head leaves the buffer and the whole line is in it ONCE, no mark left', cg);
    ok(!cr.threw && cr.torn && !cr.dropped && cr.mark, 'RED: the partial compared as decoded text ⇒ never equal: the torn head (its replacement mark) stays glued before the whole line — a page built from it holds a line that will not parse', cr);
    const cgf = cjk(BR, 'cgf', true), crf = cjk(BRtext, 'crf', true);
    ok(!cgf.threw && cgf.torn && cgf.dropped && cgf.whole === 1 && !cgf.mark, 'the same on the FENCED road (r1418 (1): a journaled wrapper, whole lines): compared as bytes, the torn head leaves the buffer and the whole line is in it ONCE, no mark left', cgf);
    ok(!crf.threw && crf.torn && !crf.dropped && crf.mark, 'RED (fenced): the partial compared as text ⇒ the torn head stays glued before the whole line', crf);
    // r1418 (2): a CHAT record whose sidecar could not be read — maybe a journaled wrapper, its file appended: a catch-up landing
    // mid-append takes WHOLE LINES (the torn tail never fed: the line said after the connect lands clean), and asks no fence
    const unread = (wholeLines) => {
      const dir = fs.mkdtempSync(path.join(HOME, 'unread-')), file = path.join(dir, 'u.buf');
      const H = '{"type":"a","n":0}\n', A1 = '{"type":"a","n":1}\n', B1 = '{"type":"assistant","text":"a line torn in the middle of its append"}\n';
      fs.writeFileSync(file, H);
      const rb = BR.restoreBufOf(file, fs.readFileSync(file));
      if (wholeLines) rb.wholeLines = true;
      fs.appendFileSync(file, A1 + B1.slice(0, 20));   // A whole, B torn mid-append
      const cu = BR.restoreCatchUp(rb);
      return { text: cu && cu.text, torn: !!(cu && cu.text && cu.text.includes(B1.slice(0, 20))), fence: !!(cu && cu.rb && cu.rb.fence) };
    };
    const uw = unread(true), ua = unread(false);
    ok(uw.text === '{"type":"a","n":1}\n' && !uw.torn && !uw.fence, `a chat record whose sidecar could not be read: its catch-up feeds WHOLE LINES only (${JSON.stringify(uw.text)}), the torn tail never fed, no fence asked`, uw);
    ok(ua.torn, 'RED: fed AS READ (the release for that record) ⇒ the torn head is fed — the same line said after the connect lands glued to it and will not parse', ua);
    const WIRE = "else if (restoreBuf && !wrapperObs && sessionMode === 'chat') restoreBuf.wholeLines = true;";
    const wired = (t) => { const i = t.indexOf(WIRE), j = t.indexOf("wrapperObs.caps.fence === SJ.FENCE_VERSION) restoreBuf.fence = true;"); return i > 0 && j > 0 && i > j && i - j < 600; };
    ok(wired(brSrc), 'the restore marks it: a chat record (its mode) whose sidecar was not read gets `wholeLines`, right after the fence\'s own mark (by text)');
    ok(!wired(brSrc.replace(WIRE, '')), 'CONTROL: a copy without the mark is named');
  }

  console.log('— ⑩ THE RESTORE\'S WIRING (src/server/boot-restore.js)');
  {
    const BR = require(path.join(REPO, 'src/server/boot-restore.js'));
    const dir = fs.mkdtempSync(path.join(HOME, 'br-')), f = path.join(dir, 'r.buf');
    const a = (n) => `{"type":"a","n":${n}}\n`;
    fs.writeFileSync(f, a(0));
    const rb0 = Object.assign(BR.restoreBufOf(f, fs.readFileSync(f)), { fence: true });
    fs.appendFileSync(f, a(1));
    const cu = BR.restoreCatchUp(rb0);   // the catch-up: what came after the registration's read — and where ITS read ended
    fs.appendFileSync(f, a(2));
    const nx = cu && cu.rb ? BR.restoreCatchUp(cu.rb) : null;   // the fence reads on from there: exactly what came after
    const brSrc = read('src/server/boot-restore.js'), ssSrc = read('src/server/session-stdout.js');
    ok(!!cu && cu.text === a(1) && !!cu.rb && cu.rb.len === a(0).length + a(1).length && !!nx && nx.text === a(2)
      && /if \(restoreBuf && wrapperObs && wrapperObs\.caps && wrapperObs\.caps\.fence === SJ\.FENCE_VERSION\) restoreBuf\.fence = true;/.test(brSrc)
      && /const restoreFenceOf = \(rb0, cu\) => \(rb0 && rb0\.fence && !\(cu && cu\.skipped\) && !\(cu && cu\.text && !cu\.rb\) \? \{ rb: cu && cu\.text \? cu\.rb : rb0, read: restoreCatchUp \} : null\);/.test(brSrc)
      && /const rb0 = session\._restoreBuf, fence = restoreFenceOf\(rb0, cu\) \|\| restoreAnswerOf\(rb0, cu\);/.test(brSrc) && /const fence0 = R \? restoreFenceOf\(R\.restoreBuf, caught0\) : null;/.test(brSrc)   // B-5a4d: the fence's ONE expression, both roads (r5852 (3): chosen after the catch-up)
      && /setupSessionPty\(session, id, shim, fenced \? \{ catchUp: caught && caught\.text \? caught : null, fence \} : undefined\);/.test(brSrc)
      && /win = gate\.tail \+ data, kw = win\.indexOf\(fl\)/.test(ssSrc) && /const all = gate\.held\.join\(''\), k = gate\.size - win\.length \+ kw;/.test(ssSrc) && !/tailAt/.test(brSrc)
      && /attachToDtach\(id, socketPath, session, \{ restore: true, catchUp: cu && cu\.text \? cu : null, fence \}\);/.test(brSrc)
      && /setupSessionPty\(session, id, attachPty, \{ catchUp, fence \}\);/.test(ssSrc),
      'a fence only for a wrapper whose sidecar adverts it, read from where the catch-up\'s read ENDED (restoreCatchUp returns its own end: the next read is exactly what came after), handed to the local attach and (B-5a4d) to a daemon pipe re-opened at its END only — one expression for both (pinned by text)', { cu: cu && { text: cu.text, len: cu.rb && cu.rb.len }, nx: nx && nx.text });
  }

  // ROW B-54e3's WRAPPER UNIT (主开发 r15182): THE ACP WRAPPER WRITES WHAT IT SAYS BEFORE IT SAYS IT, AND ANSWERS THE FENCE. The harm: an agent
  // asked for a permission while VibeSpace was restarting — no card, and the agent waited for an answer nobody could give. The real
  // wrapper over a stand-in agent that asks; the hub's own read, catch-up and gate in-process (no hub process, no real CLI)
  const STAND_ACP = path.join(HOME, 'stand-in-acp.cjs');
  fs.writeFileSync(STAND_ACP, `let b = '', prompt = null;
const out = (o) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...o }) + '\\n');
const say = (text) => out({ method: 'session/update', params: { sessionId: 'acp-said-1', update: { sessionUpdate: 'agent_message_chunk', messageId: 'am-1', content: { type: 'text', text } } } });
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => { b += d; let i; while ((i = b.indexOf('\\n')) !== -1) { const line = b.slice(0, i); b = b.slice(i + 1); let m; try { m = JSON.parse(line); } catch { continue; }
  if (m.method === 'initialize') out({ id: m.id, result: { protocolVersion: 1, agentCapabilities: {} } });
  else if (m.method === 'session/new') out({ id: m.id, result: { sessionId: 'acp-said-1' } });
  else if (m.method === 'session/prompt') { prompt = m.id; say('LOOKING '); out({ id: 'ask-1', method: 'session/request_permission', params: { sessionId: 'acp-said-1', toolCall: { toolCallId: 'tc-1', title: 'ls -la', kind: 'execute', status: 'pending', rawInput: { command: 'ls -la' } }, options: [{ optionId: 'once', name: 'Allow once', kind: 'allow_once' }, { optionId: 'no', name: 'Reject', kind: 'reject_once' }] } }); }
  else if (m.id === 'ask-1' && m.result) { say('ANSWERED-' + String(m.result.outcome && m.result.outcome.optionId)); out({ id: prompt, result: { stopReason: 'end_turn' } }); } } });
process.stdin.on('end', () => process.exit(0));
setInterval(() => { }, 1e3);
`);
  // the two wrappers of this record form: what starts one, the word it is up, the person's words, what has come when it asks, the answer, and what
  // the answer brings. Antigravity never asks: a tool it SKIPPED is a card the wrapper makes (the suites' stand-in agy says the skip on stderr)
  const OC = { wrapper: AW, backend: 'opencode', agent: [process.execPath, STAND_ACP], up: 'queue_changed', text: 'list it', asked: ['permission_request'], answer: { approved: true }, done: ['"kind":"prompt_end"', 'ANSWERED-once'],
    env: (dir) => ({ ...process.env, ACP_WEBUI_CWD: dir, ACP_WEBUI_BACKEND: 'opencode', ACP_WEBUI_MODEL: '', ACP_WEBUI_MODE: '', ACP_WEBUI_RESUME_ID: '', VIBESPACE_API: '', VIBESPACE_SESSION_TOKEN: '', VIBESPACE_SKIP_AGENT_HOOKS: '1' }) };
  const AGY = { wrapper: AG, backend: 'antigravity', agent: [path.join(REPO, 'scripts/fixtures/antigravity-agy')], up: 'session', text: 'please deny this', asked: ['permission_request', 'prompt_end'], answer: { approved: false, optionId: 'skip' }, done: ['"kind":"permission_resolved"'],
    env: (dir) => ({ ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(AGY_|VIBESPACE_)/.test(k))), HOME: dir, AGY_WEBUI_CWD: dir, AGY_WEBUI_BACKEND: 'antigravity', AGY_WEBUI_AUTH_GRACE_MS: '400', AGY_STUB_LOG: path.join(dir, 'stub.log'), VIBESPACE_SKIP_AGENT_HOOKS: '1' }) };
  const LONG = 30000;   // a wait over a real process: reached only by a fault (a loaded machine's slow turn is none)
  // one of them over its stand-in: every line it says, with whether the file held it AT THAT MOMENT; `to` = where its bytes go while a hub is attached
  const runAcp = async (root, { of = OC, onSaid = null } = {}) => {
    const dir = fs.mkdtempSync(path.join(HOME, 'aw-')), buf = path.join(dir, 's.buf'), side = path.join(dir, 's.json');
    const w = spawn(process.execPath, [path.join(root, of.wrapper), buf, side, ...of.agent], { stdio: ['pipe', 'pipe', 'pipe'], env: of.env(dir) });
    const c = { w, buf, side, said: [], to: null }; let lb = '';
    w.stdout.setEncoding('utf8');
    w.stdout.on('data', (d) => { if (c.to) c.to(d); lb += d; let i; while ((i = lb.indexOf('\n')) >= 0) { const l = lb.slice(0, i); lb = lb.slice(i + 1); let r = null; try { r = JSON.parse(l); } catch { continue; }
      const e = { r, l, inFile: readFile(buf).includes(l + '\n') }; c.said.push(e); if (onSaid) onSaid(e, w); } });
    w.stderr.on('data', () => { }); w.stdin.on('error', () => { });   // a wrapper killed on purpose reads no more
    const exited = new Promise((res) => w.on('exit', res));
    Object.assign(c, {
      exited, send: (o) => { try { w.stdin.write((typeof o === 'string' ? o : JSON.stringify(o)) + '\n'); } catch { } },
      records: () => c.said.filter((e) => e.r.type === 'acp'), kind: (k) => c.said.filter((e) => e.r.kind === k),
      caps: () => { try { return JSON.parse(readFile(side)).caps || {}; } catch { return {}; } },
      errors: () => c.said.filter((e) => e.r.kind === 'notice' && e.r.level === 'error').map((e) => e.r.text),
      save: async () => { const last = c.records().at(-1).l; w.kill('SIGUSR2'); await until(() => readFile(buf).includes(last + '\n'), LONG); },   // the older wrapper's timer of a second, fired by hand
      end: async () => { try { w.kill('SIGKILL'); } catch { } await exited; },
    });
    await until(() => c.kind(of.up).length > 0 && Object.keys(c.caps()).length > 0, LONG);   // its session is made, its sidecar written
    return c;
  };
  // A WRAPPER THAT STILL RUNS THE RELEASE's SAVE CODE (scripts/fixtures/acp-journal-release-453.txt, frozen): its ring, its timer, its file written
  // in place, no fence word. Its timer of a second is fired by hand here (SIGUSR2), so that what it has not yet written is placed, never raced
  const REL_AW = frozen('data/bin/acp-wrapper.js'), cutIn = (src, from, to) => { const a = src.indexOf(from), b = a < 0 ? -1 : src.indexOf(to, a); if (b < 0) throw new Error(`fixture: «${from}» is not there`); return src.slice(a, b + to.length); };
  const OLDER = anchored(splice(splice(awSrc, "let buffer = '';\nlet writeTimer = null;\n", '// replaced, never rewritten in place (ci358-reds item 7)', cutIn(REL_AW, "let buffer = '';", '\n}\n'), 'the ACP ring and its file'),
    'function writeRecord(rec) {', 'function record(kind', cutIn(REL_AW, 'function writeRecord(rec) {', '\n}\n'), 'the ACP writer'), "      if (msg && typeof msg === 'object' && msg.type === 'webui_fence') { if (JOURNAL) sayFence(msg.id); continue; }", '      ', 'the ACP fence verb');
  // (…and nothing of row B-f955: its timer runs at each line, its pieces are a line each)
  const byHand = (src) => anchored(anchored(anchored(src, '? 250 : 1000); }', '? 250 : 60000); }', 'the ACP timer'), 'if (!edited && JOURNAL?.stands?.()) return; ', '', 'the timer at each line'), 'const PIECES = SJ && SJ.createPieces ? SJ.createPieces({ write: putRecord, alone: true, clock: now }) : null;', 'const PIECES = null;', 'each piece a line') + "\nprocess.on('SIGUSR2', () => persistBuffer());\n";
  const olderRoot = mirror('acp-older', { [AW]: byHand(OLDER) });
  const REL_AG = frozen('data/bin/agy-wrapper.js'), olderAgy = mirror('agy-older', { [AG]: byHand(anchored(splice(splice(agSrc, "let buffer = '', writeTimer = null, metaTimer = null;\n", '// THE SIDECAR IS REPLACED, NEVER REWRITTEN IN PLACE', cutIn(REL_AG, "let buffer = '',", 'catch { } }\n'), 'the Antigravity ring and its file'),
    'function writeRecord(rec) {', 'function record(kind', cutIn(REL_AG, 'function writeRecord(rec) {', '\n}\n'), 'the Antigravity writer'), "      if (msg && typeof msg === 'object' && msg.type === 'webui_fence') { if (JOURNAL) sayFence(msg.id); continue; }", '      ', 'the Antigravity fence verb')) });

  console.log('— ⑯ THE ACP WRAPPER: every record it says is in the file when said, a kill never beats it; its fence; its whole rewrite');
  {
    const life = async (root, { fences = true } = {}) => {
      let askAtSay = null;
      const c = await runAcp(root, { onSaid: (e, w) => { if (e.r.kind === 'permission_request' && askAtSay === null) { askAtSay = e.inFile; try { w.kill('SIGKILL'); } catch { } } } });
      const n0 = c.said.length, caps = c.caps();
      c.send(SJ.fenceAsk('X-1'));
      if (fences) await until(() => c.said.some((e) => e.r.type === SJ.FENCE_TYPE && e.r.id === 'X-1'), LONG); else { c.send({ type: 'queue-resync' }); await until(() => c.kind('queue_changed').length > 1, LONG); }   // a wrapper with none: its next answer has come
      const after = c.said.slice(n0), fence = after.find((e) => e.r.type === SJ.FENCE_TYPE), acks = after.filter((e) => e.r.type === '_stdin_ack').length - (fences ? 0 : 1);
      c.send({ type: 'chat-input', text: 'list it', msgId: 'm-1' });
      await until(() => askAtSay !== null, LONG); await c.end();   // killed the moment the ask was said (an ask that never comes is a red, never a wait for ever)
      return { kinds: c.records().map((e) => e.r.kind + (e.inFile ? '' : '✗')), all: c.records().every((e) => e.inFile), askAtSay, askAfterKill: readFile(c.buf).includes('"kind":"permission_request"'), fence: !!(fence && fence.inFile), acks, caps: caps.fence || null, errors: c.errors() };
    };
    const g = await life(REPO);
    const r = await life(mirror('acp-no-journal', { [AW]: byHand(anchored(awSrc, CX_JOURNAL_PLANT, 'const JOURNAL = null;', 'the ACP journal cut')) }), { fences: false });
    ok(g.kinds.includes('session') && g.kinds.includes('update') && g.all && g.askAtSay === true && g.askAfterKill, `① ② the ACP wrapper: every record it said was in its file at that moment, the permission ask too (${g.kinds.join(', ')}); killed the moment the ask was said, its file holds the ask`, g);
    ok(r.askAtSay === false && !r.askAfterKill && r.kinds.some((k) => k.endsWith('✗')), `RED: its journal cut (the timer alone, the base) ⇒ the ask is said with nothing of it in the file, and the kill loses it (${r.kinds.join(', ')})`, r);
    ok(g.fence && g.acks === 0 && g.caps === SJ.FENCE_VERSION && !g.errors.length, `⑤ its fence is in its file at its place before it is said, never acked, never an error on the page; the sidecar adverts caps.fence ${g.caps}`, g);
    // A TREE WITHOUT THE MODULE keeps the timer alone and says no fence word; a fence asked all the same is let pass, never an error on the page
    const t = await life(mirror('acp-no-module', { 'src/said-journal.js': "throw new Error('not in this tree');\n" }), { fences: false });
    ok(t.caps === null && !t.fence && t.acks === 0 && !t.errors.length && t.kinds.includes('permission_request' + (t.askAtSay ? '' : '✗')), 'a tree without src/said-journal.js: the wrapper runs, its sidecar adverts no fence, and no error is said', t);
    // THE WHOLE REWRITE READ IN ITS MIDDLE — the wrapper's own persistBuffer over a file system that is looked at after every step
    const steps = (src) => {
      const f = path.join(fs.mkdtempSync(path.join(HOME, 'aw-rw-')), 'r.buf'), seen = []; fs.writeFileSync(f, 'OLD-WHOLE\n');
      const look = () => { const x = readFile(f); if (seen.at(-1) !== x) seen.push(x); };
      const spy = new Proxy(fs, { get: (T, k) => (k === 'writeFileSync' ? (p, s) => { const fd = T.openSync(p, 'w'), b = Buffer.from(s), h = b.length >> 1; look(); T.writeSync(fd, b, 0, h); look(); T.writeSync(fd, b, h); T.closeSync(fd); look(); } : typeof T[k] === 'function' ? (...a) => { const x = T[k](...a); look(); return x; } : T[k]) });
      new Function('fs', 'path', 'bufferFile', 'log', 'JOURNAL', 'FC', `let writeTimer = null, buffer = 'NEW-WHOLE-RING\\n';\n${cutIn(awSrc, 'const renameSynced = ', '\n')}${cutIn(src, 'function persistBuffer() {', '\n}\n')}persistBuffer();`)(spy, path, f, () => { }, null, null);
      return seen;
    };
    const sg = steps(awSrc), sy = steps(agSrc), sr = steps(REL_AW);
    ok([sg, sy].every((x) => x.join('|') === 'OLD-WHOLE\n|NEW-WHOLE-RING\n'), `④ a hub that reads the file at any step of the wrapper's whole rewrite, Antigravity's too, reads the old ring or the new one, whole (${JSON.stringify(sg)})`, { sg, sy });
    ok(sr.includes('') && sr.some((x) => x && 'NEW-WHOLE-RING\n'.startsWith(x) && x !== 'NEW-WHOLE-RING\n'), `RED: the release's rewrite in place ⇒ a read in its middle gets an empty file, then half a ring (${JSON.stringify(sr)})`, sr);
  }

  // the hub's half, in-process, for ⑰ to ⑳
  const BRa = require(path.join(REPO, 'src/server/boot-restore.js')), { ptyListeners: listenersA } = require(path.join(REPO, 'src/pty-duck.js')), { createMessageManager: managerA } = require(path.join(REPO, 'src/normalizers')), { lineOf } = require(path.join(REPO, 'src/ring-read.js'));
  const anyA = () => new Proxy(function () { }, { get: (t, k) => (k === 'then' || typeof k === 'symbol' ? undefined : anyA()), apply: () => undefined });
  const hubOf = (mod, tag, over = {}) => { const dd = fs.mkdtempSync(path.join(HOME, `so16-${tag}-`)); for (const s of ['buffers', 'meta']) fs.mkdirSync(path.join(dd, s));
    return mod.create({ rootDir: dd, BUFFERS_DIR: path.join(dd, 'buffers'), META_DIR: path.join(dd, 'meta'), DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: path.join(dd, 'none'), CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: new Map(),
      engine: new Proxy({ _vsuPending: new Map() }, { get: (t, k) => (k in t ? t[k] : anyA()), has: () => true }), checkClaudeGoalStatus() { }, broadcastToSession() { }, broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { }, daemonPtyShim: (h) => h, sbSeenFirst: () => true, getDeviceMgr: () => null, getHosts: () => null,
      getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), getTelemetry: () => null, getNoConvoRef: () => ({ map: new Map() }), getDeliver: () => ({ stashFor: () => ({}) }), getBrain: () => anyA(), getPages: () => null, getPermissionRules: () => null, agentEnv: () => ({}), ...over }); };
  const soA =read('src/server/session-stdout.js'), HUB = hubOf(require(path.join(REPO, 'src/server/session-stdout.js')), 'hub');
  const hubWith = (src, tag, over) => hubOf(require(M.write('src/server/session-stdout.js', src, tag, { same: src === soA })), tag, over);   // the file as it stands, with stand-ins of its own: said
  // …with another file in the place of its ACP consumer
  const consumerIn = (src, file, label) => anchored(src, "const { createStdoutRegistry } = require('./stdout/index.js');", `const createStdoutRegistry = (deps) => { const c = require(${JSON.stringify(file)}).create(deps); return { get: (p) => (p === c.protocol ? c : null) }; };`, label);
  // over a REAL wrapper the gate waits thirty seconds for its fence, not three: a loaded machine's slow turn there is no fence that never came
  const patient = (src) => anchored(src, 'const FENCE_WAIT_MS = 3000,', 'const FENCE_WAIT_MS = 30000,', 'patient'), PATIENT = hubWith(patient(soA), 'patient');
  // a ring as the page's whole read draws it, and its permission cards
  const drawn = (text, Cls = null, backend = 'opencode') => { const mm = Cls ? new Cls('w-drawn') : managerA(backend, 'w-drawn'), recs = []; for (const l of text.split('\n')) { try { recs.push(JSON.parse(lineOf(l))); } catch { } } mm.convertHistory(recs); return mm; };
  const cardsOf = (mm) => mm.messages.filter((m) => m.permission).map((m) => `${m.permission.requestId} ${m.permission.resolved || 'open'}`).join(', ');
  const quietly = async (fn) => { const warns = [], w0 = console.warn, l0 = console.log; console.warn = (...a) => { warns.push(a.map(String).join(' ')); }; console.log = () => { }; try { return { ...(await fn()), warns }; } finally { console.warn = w0; console.log = l0; } };

  // ONE RESTART OF THE HUB OVER THE REAL WRAPPER: the hub reads the file as it starts; the person's message is with the agent, which asks — before
  // the attach's catch-up («before»), or between it and the connect («window»); what is said with no hub attached goes to nobody, as dtach does
  // `closes: false` = a hub that asks an older wrapper nothing (the base); `waits` = a second message of the person's stands in the wrapper's queue
  const restart = (root, { of = OC, so = PATIENT, when = 'window', save = false, older = false, closes = true, Cls = null, waits = false } = {}) => quietly(async () => {
    const c = await runAcp(root, { of }), rid = () => String(c.kind('permission_request')[0]?.r.requestId), named = (x) => x.split(rid()).join('ask-1');   // the ask by one name
    const queues = () => c.kind('queue_changed').map((e) => e.r.items.map((i) => i.msgId).join('+')), turns = () => c.kind('prompt_start').length;
    try {
      if (older) await c.save();
      const raw = fs.readFileSync(c.buf), rb = BRa.restoreBufOf(c.buf, raw);
      if (c.caps().fence === SJ.FENCE_VERSION) rb.fence = true;   // boot-restore's one test (pinned in ⑩)
      if (closes) BRa.answersOf(rb, { file: c.buf, caps: c.caps(), backend: of.backend, mode: 'chat' });   // …and its own word for a wrapper from before the journal
      const goOn = async () => { c.send({ type: 'chat-input', text: of.text, msgId: 'm-1' }); await until(() => of.asked.every((k) => c.kind(k).length > 0), LONG); if (waits) { c.send({ type: 'chat-input', text: 'and then this', msgId: 'm-2' }); await until(() => queues().at(-1) === 'm-2', LONG); } if (save) await c.save(); };
      if (when === 'before') await goOn();
      const cu = BRa.restoreCatchUp(rb), L = listenersA(), writes = [];
      const s = { mode: 'chat', backend: of.backend, buffer: raw.toString('utf8'), sockName: null, clients: new Set(), _normalizer: Cls ? new Cls('w-live') : managerA(of.backend, 'w-live') };
      so.setupSessionPty(s, 'w-acp17', { pid: noProcessPid(0), onData: (cb) => L.on(cb), onExit: () => ({ dispose() { } }), write(x) { writes.push(String(x)); c.send(String(x).trim()); }, resize() { }, kill() { } },
        { catchUp: cu && cu.text ? cu : null, fence: rb.fence && !(cu && cu.skipped) ? { rb: cu && cu.text ? cu.rb : rb, read: BRa.restoreCatchUp } : BRa.restoreAnswerOf(rb, cu) });
      if (when === 'window') await goOn();
      let heard = '';
      c.to = (t) => { heard += t; L.emit(t.replace(/\n/g, '\r\n')); };   // THE CONNECT: from here dtach relays
      L.emit('\x1b[H\x1b[J');
      c.send({ type: 'queue-resync' }); await until(() => heard.includes('"kind":"queue_changed"') && (!rb.fence || heard.includes(SJ.FENCE_TYPE)), LONG);   // the stream lives, and what was asked is answered
      if (rb.answers) { await c.save(); const last = c.records().at(-1).l; await until(() => s.buffer.includes(last), LONG); }   // an older wrapper's file is written after its answer: the gate opens behind it (or at its bound)
      const riding = readFile(c.buf);   // the file while the fence still rides it (the wrapper takes it out ten seconds later)
      const cards = () => named(cardsOf(drawn(s.buffer, Cls, of.backend))), first = cards(), live = named(cardsOf(s._normalizer));
      if (first) { c.send({ type: 'permission-response', requestId: rid(), ...of.answer }); await until(() => of.done.every((x) => s.buffer.includes(x)), LONG); }   // the person presses Allow once, or Keep skipped
      if (waits) await until(() => turns() > 1 && queues().at(-1) === '' && c.kind('permission_request').length > 1, LONG);   // the turn that waited runs, and asks in its turn
      const lines = s.buffer.split('\n').map(lineOf), said = c.records().map((e) => e.l), of1 = (l, xs) => xs.filter((x) => x === l).length;   // two records of one instant can be the same bytes: as often as said
      return { asked: writes.some((x) => x.includes('webui_fence')), states: writes.filter((x) => x.includes('queue-resync')).length, wrote: writes.length, turns: turns(), queues: queues(), first, live, then: cards(), goesOn: c.said.some((e) => e.l.includes(of.done.at(-1))), whole: said.every((l) => of1(l, lines) === of1(l, said)), lost: said.filter((l) => !of1(l, lines)).length, marks: (s._headHoles || []).length, errors: c.errors(), file: riding, ring: s.buffer };
    } finally { await c.end(); }
  });
  const told = (x) => { const { file, ring, ...rest } = x; return rest; };

  console.log('— ⑰ A PERMISSION ASKED WHILE NO HUB IS ATTACHED: the card is drawn, once, and the answer reaches the agent');
  {
    const G = { window: await restart(REPO), ...(LIVES ? { before: await restart(REPO, { when: 'before' }) } : {}) };
    for (const [when, x] of Object.entries(G)) ok(x.asked && x.first === 'ask-1 open' && x.live === 'ask-1 open' && x.then === 'ask-1 allowed' && x.goesOn && x.whole && x.marks === 0 && !x.errors.length,
      `the agent asks ${when === 'window' ? 'between the hub\'s catch-up and its connect' : 'before the hub\'s catch-up'}: one card, open, in the ring and live; the person's answer reaches the agent and its turn goes on; every record it said is in the hub's ring once, no mark`, told(x));
    // AN OLDER WRAPPER THAT STILL RUNS, under a hub that asks it nothing (㉒ says what this tree's hub does): the harm itself (RED) — the ask not yet
    // in its file: no card, the agent waits, the place marked. Its file held the ask by then: the card, once, and the place marked all the same
    if (LIVES) {
    const hole = await restart(olderRoot, { older: true, closes: false }), none = await restart(olderRoot, { older: true, closes: false, when: 'before', save: true });
    ok(!hole.asked && !hole.states && hole.first === '' && hole.live === '' && !hole.goesOn && hole.lost > 0 && hole.marks === 1 && !hole.errors.length,
      `RED (a wrapper that still runs the release's save code, the ask not yet in its file, the hub asking it nothing): no card, the agent waits (${hole.lost} records in no ring), and the place is marked`, told(hole));
    ok(!none.asked && none.first === 'ask-1 open' && none.then === 'ask-1 allowed' && none.goesOn && none.whole && none.marks === 1 && !none.errors.length, 'the same older wrapper, its file written before the attach: the card once, the answer reaches the agent; the place marked all the same (such a hub cannot know)', told(none));
    } else twin('the ask before the hub\'s catch-up, and RED the harm itself: an older wrapper under a hub that asks it nothing');
  }

  console.log('— ⑱ THE GATE THAT OPENS WITHOUT ITS GAP CLOSED LEAVES THE MARK · ⑲ WHAT BOTH THE FILE AND THE LIVE BYTES HOLD IS THERE ONCE');
  {
    const at = (k) => `2026-12-21T00:00:0${k}.000Z`;
    const T = (k) => JSON.stringify({ ts: at(k), type: 'acp', kind: 'update', sessionId: 's', update: { sessionUpdate: 'agent_message_chunk', messageId: `am-${k}`, content: { type: 'text', text: `GAP-${k} ` } } });
    const ASKED = (k, rid = 'ask-1', tc = 'tc-1') => JSON.stringify({ ts: at(k), type: 'acp', kind: 'permission_request', requestId: rid, sessionId: 's', toolCall: { toolCallId: tc, title: `GAP-${k} `, kind: 'execute', status: 'pending' }, options: [{ optionId: 'once', name: 'Allow once', kind: 'allow_once' }] });
    const BYE = '\x1b[999H\r\n[EOF - dtach terminating]\r\n\x1b[?25h';   // what a real dtach client prints as its survivor ends (the bytes test-fork-groups holds)
    // 0 = the restore's read (`absent` = no file yet; `half` = a line it met half written, whole in the file by the connect), `cu` = its catch-up, `lost` = said before the
    // connect (dtach dropped it), `live` = heard before the fence, `after` = behind it; `connect` = what the terminal gives first; `own` = the
    // session's own fields, `helper` = the id of a helper whose view a person opens before the fence is back; `br` = the restore's reader
    const gate = (so, { backend = 'opencode', half = '', cu = [T(1)], lost = [T(2)], live = [T(3)], after = [T(4)], ends = 'fence', readAs = null, refuse = false, connect = '\x1b[H\x1b[J', bye = false, hold = 0, absent = false, loaded = false, zero = T(0), busy = false, rebuilding = false, sent = '', own = {}, helper = '', br = BRa } = {}) => quietly(async () => {
      const file = path.join(fs.mkdtempSync(path.join(HOME, 'gate18-')), 'w.buf'), put = (ls) => { for (const l of ls) fs.appendFileSync(file, l + '\n'); };
      const cut = half.length >> 1, seed = absent ? '' : zero + '\n' + half.slice(0, cut);
      if (!absent) fs.writeFileSync(file, seed);
      const rb = Object.assign(br.restoreBufOf(file, absent ? Buffer.alloc(0) : fs.readFileSync(file)), { fence: true });
      put(cu); const caught = br.restoreCatchUp(rb); if (half) put([half.slice(cut)]); put(lost);
      const Ld = listenersA(), Le = listenersA(), writes = [], s = { mode: 'chat', backend, buffer: seed, sockName: null, clients: new Set(), _normalizer: managerA(backend, 'w-gate18'), _isStreaming: busy, ...(loaded ? { _historyLoaded: true } : {}), ...(rebuilding ? { _rebuildQueue: [] } : {}), ...own };
      so.setupSessionPty(s, 'w-gate18', { ...(refuse ? { _pipe: true } : {}), pid: noProcessPid(0), onData: (cb) => Ld.on(cb), onExit: (cb) => Le.on(cb), write(x) { if (refuse) throw new Error('the pipe is closed'); writes.push(String(x)); }, resize() { }, kill() { } },
        { catchUp: caught && caught.text ? caught : null, fence: caught && caught.skipped ? null : { rb: caught && caught.rb ? caught.rb : rb, read: readAs || br.restoreCatchUp } });   // no fence after a read that was skipped (boot-restore restoreFenceOf)
      if (hold) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, hold); await sleep(1); }   // the hub's own loop held (it sleeps, it burns nothing): its timers run before what came meanwhile is read
      if (!refuse) Ld.emit(connect);
      const ask = writes.map((x) => { try { return JSON.parse(x); } catch { return null; } }).find((o) => o && o.type === 'webui_fence');
      if (sent) s.buffer += sent + '\n';   // a person's send before the fence is back: its record joins the ring here
      if (helper) require(path.join(REPO, 'src/server/acp-subagents.js')).seed(new Map([['w-gate18', s]]), helper, 'w-gate18');   // ws-handler's road at an attach of a helper's view
      for (const l of live) { if (!readFile(file).includes(l + '\n')) put([l]); Ld.emit(l + '\r\n'); }   // a line the file holds, or the tail of one, is said again, never written again
      if (bye) Ld.emit(BYE);
      if (ends === 'exit') Le.emit({ exitCode: 0 });
      else if (ends === 'fence' && ask) { put([SJ.fenceLine(ask.id)]); Ld.emit(SJ.fenceLine(ask.id) + '\r\n'); }
      else if (ends === 'none') await until(() => s.buffer.includes('GAP-3'), 3000);
      for (const l of after) { put([l]); Ld.emit(l + '\r\n'); }
      const nums = (t) => (t.match(/GAP-\d/g) || []).map((x) => x.slice(4)).join('');
      // `broken` = the ring's lines that are no record, `page` = what the page was given live (the restore's read is not fed to it)
      // `kept` = the records a whole read of the ring gets. dtach's goodbye is no line of the survivor and is not counted
      // `busy` / `ended` = what the stream's consumer made of the lines it met; `queued` = what a page's running rebuild was handed
      const ls = s.buffer.replace(BYE, '').split('\n').map(lineOf).filter(Boolean), whole = ls.filter((l) => { try { return !!JSON.parse(l); } catch { return false; } }), broken = ls.length - whole.length;
      return { ring: nums(s.buffer), kept: nums(whole.join('\n')), broken, page: [...new Set(nums(JSON.stringify(s._normalizer.messages)))].join(''), marks: (s._headHoles || []).map((p) => nums(s.buffer.slice(0, p))), cards: cardsOf(drawn(s.buffer, null, backend)), live: cardsOf(s._normalizer), busy: s._isStreaming === true, ended: nums(String(s._promptStopReason || '')), queued: nums(JSON.stringify(s._rebuildQueue || [])),
        unsaved: s._normalizer.messages.filter((m) => JSON.stringify(m).includes('was not saved')).length, steps: s.subagentBuffers && s.subagentBuffers.has(helper) ? s.subagentBuffers.get(helper).length : 0 };   // the hub's own notice on the page; the helper's steps in its view
    });
    const MARK_LINE = cutIn(soA, '    const holeHere = () => {\n', '\n    };\n');
    const SHORT = anchored(soA, 'const FENCE_WAIT_MS = 3000,', 'const FENCE_WAIT_MS = 50,', 'acp-short'), SMALL = anchored(soA, 'FENCE_HELD_MAX = 4 * 1024 * 1024;', 'FENCE_HELD_MAX = 64;', 'acp-small');
    const skipped = () => ({ skipped: 'its buffer was rewritten' });
    const W = {
      closed: await gate(HUB), late: await gate(hubWith(SHORT, 'acp-short'), { ends: 'none' }), full: await gate(hubWith(SMALL, 'acp-small'), { ends: 'full' }),
      unread: await gate(HUB, { readAs: skipped }), ended: await gate(HUB, { readAs: skipped, ends: 'exit', after: [] }), refused: await gate(HUB, { refuse: true }),
    };
    ok(W.closed.ring === '01234' && !W.closed.marks.length, `the gap closed: every record in its order, no mark (${W.closed.ring})`, W.closed);
    ok(Object.entries(W).every(([k, x]) => k === 'closed' || (x.ring === (k === 'ended' ? '013' : '0134') && x.marks.join() === '01')),
      `⑱ the gate opened WITHOUT its gap (no fence in time, too many bytes before it, its file not to be read — at the fence, or at an exit before it — a pipe that refused the ask at once): what fell is marked at its place — after the catch-up's text, before what was heard (${Object.entries(W).map(([k, x]) => `${k} ${x.ring} mark ${x.marks.join() || 'none'}`).join('; ')})`, W);
    const noMark = await gate(hubWith(anchored(soA, MARK_LINE, '    const holeHere = () => { };   /* MUTANT: no mark */\n', 'acp-no-mark'), 'acp-no-mark'), { readAs: skipped });
    const early = await gate(hubWith(anchored(soA, MARK_LINE, "    const holeHere = () => { require('./journal-head.js').noteHole(session); };   /* MUTANT: marked before the catch-up is fed */\n", 'acp-early-mark'), 'acp-early-mark'), { refuse: true });
    ok(noMark.ring === '0134' && !noMark.marks.length && early.marks.join() === '0', `REDS: no mark at a gate that opens so ⇒ the hole goes unsaid into the kept head; a mark set at once by a pipe that refused ⇒ it stands before the catch-up's text (${early.marks.join()})`, { noMark, early });

    // ⑲ THE ACCEPTED WINDOW (r1266) in a ring that is the conversation's only record: the ask the catch-up fed comes live again — in the ring once, one card
    const both = { cu: [T(1), ASKED(2)], lost: [], live: [ASKED(2), T(3)] };
    const tw = await gate(HUB, both), tx = await gate(HUB, { cu: [T(1), ASKED(2)], lost: [T(3)], live: [ASKED(2)], ends: 'exit', after: [] });
    const twr = await gate(hubWith(anchored(soA, 'const own = gap.twice ? windowOnce(before, gap.twice) : before;', 'const own = before;   /* MUTANT: drawn twice, as r1266 ruled for a claude ring */', 'acp-twice'), 'acp-twice'), both);
    ok(tw.ring === '01234' && tw.cards === 'ask-1 open' && tw.live === 'ask-1 open' && tw.warns.some((w) => w.includes('the accepted window: left out, drawn once')) && tx.ring === '0123' && tx.cards === 'ask-1 open',
      `⑲ an ask the catch-up fed that the live bytes bring again: once in the ring, one card, and said — at the fence (${tw.ring}) and at an exit before it (${tx.ring})`, { tw, tx });
    ok(twr.ring === '012234' && twr.cards === 'ask-1 open', `RED: the window's lines fed as a claude ring takes them ⇒ the record twice in the only record there is (${twr.ring}); the reader still draws one card`, twr);
    // ANTIGRAVITY's ring keeps a head since E8 unit 8a (主开发 r15393): a gap not closed leaves its mark there too. A RING THAT KEEPS NONE, its wrapper's
    // records in no transcript either (its store's word taken off for these scenes): the same window, and no mark to leave.
    // RED: the window's rule asked of the kept head
    const byHead = { ...both, backend: 'antigravity' }, HEADED = hubWith(anchored(soA, "const ringIsRecord = () => capsOf(session.backend).streamProtocol === 'acp-events';", 'const ringIsRecord = () => session._ringHeadKept === true;   /* MUTANT: the kept head asked */', 'agy-headed'), 'agy-headed');
    const agyStore = require(path.join(REPO, 'src/harnesses/index.js')).get('antigravity').store, headless = async (fn) => { const was = agyStore.keepsHead; agyStore.keepsHead = false; try { return await fn(); } finally { agyStore.keepsHead = was; } };
    const ty = await headless(() => gate(HUB, byHead)), tn = await headless(() => gate(HUB, { backend: 'antigravity', readAs: skipped })), tyr = await headless(() => gate(HEADED, byHead)), tm = await gate(HUB, { backend: 'antigravity', readAs: skipped });
    ok(ty.ring === '01234' && ty.cards === 'ask-1 open' && ty.live === 'ask-1 open' && tn.ring === '0134' && !tn.marks.length && tyr.ring === '012234' && tm.ring === '0134' && tm.marks.join() === '01',
      `a ring that keeps no head takes such a card once too (${ty.ring}), and a gap not closed leaves no mark in it (${tn.ring}) — in Antigravity's, which keeps one, it does (${tm.ring}, mark ${tm.marks.join()}); RED (the rule asked of the kept head): the card's record twice (${tyr.ring})`, { ty, tn, tyr, tm });
    ok(SJ.dropSaid(`\x1b[H\x1b[J${T(1)}\r\n{"type":"_stdin_ack","timestamp":1}\r\n${T(2)}\r\n${T(3)}\r\n`, 2) === `{"type":"_stdin_ack","timestamp":1}\r\n${T(3)}\r\n` && SJ.dropSaid(`${T(1)}\n`, 0) === `${T(1)}\n` && SJ.dropSaid(`${T(1)}`, 4) === '',
      'dropSaid (PURE): the first said lines go, dtach\'s preamble and a transport record are not counted (that record stays), nought drops nothing');
    // the round before the gate (reader A): A REGISTRATION's READ WITH NO CATCH-UP AFTER IT (few survivors) — a line said during that read comes live
    // again, whole or torn by the connect: read already, left out, no hole. RED: the window that knows the catch-up's text alone
    const NARROW = hubWith(anchored(soA, '    if (ringIsRecord()) gate.fed = ', '    if (false) gate.fed = /* MUTANT: the catch-up alone */ ', 'acp-window-narrow'), 'acp-window-narrow'), few = { cu: [], lost: [], live: [T(0), T(3)] }, fewTorn = { ...few, live: [T(0).slice(-60), T(3)] };
    const rw = await gate(HUB, few), rt = await gate(HUB, fewTorn), rx0 = await gate(HUB, { cu: [], lost: [T(2)], live: [T(0)], ends: 'exit', after: [] }), rwr = await gate(NARROW, few);
    ok([rw, rt].every((x) => x.ring === '034' && !x.broken && !x.marks.length) && rx0.ring === '02' && !rx0.broken && rwr.ring === '0034' && rwr.marks.length === 1,
      `a line the registration's own read held (no catch-up after it) that comes live again: left out, whole or torn, at the fence (${rw.ring}, ${rt.ring}) and at an exit (${rx0.ring}), no mark; RED (the catch-up's text alone): there twice and a hole said where none is (${rwr.ring})`, { rw, rt, rx0, rwr });
    // …it is no page's twice — a page draws it from the ring, whether its history is loaded or a rebuild of it runs as the fence comes back — and
    // THE STREAM's CONSUMER MEETS IT, for only the registration had read it: a turn's end there left unmet keeps the conversation reading as
    // working. A send made before the fence stands behind it in the ring. REDS: left out unmet; fed as if new; the ring's last lines met in its place
    const ENDED = (k) => JSON.stringify({ ts: at(k), type: 'acp', kind: 'prompt_end', sessionId: 's', stopReason: `GAP-${k} ` }), BEGUN = (k) => JSON.stringify({ ts: at(k), type: 'acp', kind: 'prompt_start', sessionId: 's', note: `GAP-${k} ` });
    const fewEnd = { zero: ENDED(0), cu: [], lost: [], live: [ENDED(0), T(3)], busy: true }, sentToo = { ...fewEnd, sent: T(9) }, atExit = { ...fewEnd, lost: [T(2)], live: [ENDED(0)], ends: 'exit', after: [] };
    const FEEDS = '      if (unmet) { ringHolds.add(session); try {', UNMET = hubWith(anchored(soA, FEEDS, '      if (false) { try {   /* MUTANT: left out unmet */', 'acp-window-unmet'), 'acp-window-unmet'), AS_NEW = hubWith(anchored(soA, FEEDS, '      if (unmet) { try {   /* MUTANT: fed as if new */', 'acp-window-new'), 'acp-window-new');
    const TAIL_NOW = hubWith(anchored(soA, 'SJ.unmetSaid(gate.fed, n,', 'SJ.unmetSaid(session.buffer, n,', 'acp-window-tail'), 'acp-window-tail');
    const rl = await gate(HUB, { ...few, loaded: true }), rn = await gate(AS_NEW, { ...few, loaded: true }), rm = await gate(HUB, fewEnd), rq = await gate(HUB, { ...fewEnd, rebuilding: true }), rs = await gate(HUB, sentToo), re = await gate(HUB, atExit), ru = await gate(UNMET, fewEnd), rst = await gate(TAIL_NOW, sentToo);
    ok([rw, rt, rl, rm].every((x) => x.page === '34' && x.ring === '034') && rx0.page === '2' && rq.queued === '34' && rq.ring === '034' && rs.ring === '0934' && re.ring === '02' && [rm, rq, rs, re].every((x) => x.ended === '0' && !x.busy),
      `such a line is drawn on no page again (${rw.page}, torn ${rt.page}, loaded ${rl.page}, at an exit ${rx0.page}; a running rebuild is handed ${rq.queued}) and the stream's consumer meets it: a turn that ended there reads as ended — a send made meanwhile keeps its place (${rs.ring})`, { rw, rt, rx0, rl, rm, rq, rs, re });
    ok(ru.busy && !ru.ended && rn.ring === '0034' && rn.page === '034' && rst.busy && !rst.ended, `REDS: left out unmet ⇒ the conversation reads as working (${ru.busy}); fed as if new ⇒ in the ring and on the page twice (${rn.ring}, ${rn.page}); the ring's last lines met in its place ⇒ the send meets the consumer and the turn's end does not (${rst.ended || 'none'})`, { ru, rn, rst });
    // a window longer than the catch-up: what only the registration had read is met — a turn's end the catch-up says nothing of. RED: nothing met
    // where a catch-up was fed ⇒ the conversation reads as working. And A STATE TOLD SINCE is not told again by an older line: the turn that ended
    // before the one the catch-up saw begin. RED: that rule cut ⇒ the older end is the last word, and a running turn reads as ended
    const behind = { zero: ENDED(0), cu: [T(1)], lost: [], live: [ENDED(0), T(1), T(3)], busy: true }, longer = { zero: ENDED(0), cu: [BEGUN(1)], lost: [], live: [ENDED(0), BEGUN(1), T(3)] };
    const CAUGHT = hubWith(anchored(soA, FEEDS, '      if (unmet && !caught) { ringHolds.add(session); try {   /* MUTANT: never where a catch-up was fed */', 'acp-window-caught'), 'acp-window-caught');
    const RETOLD = hubWith(anchored(soA, "const SJ = require('../said-journal.js');", `const SJ = require(${JSON.stringify(M.write('src/said-journal.js', anchored(read('src/said-journal.js'), "    if (w && told.has(w)) return '';\n", '', 'window-retold'), 'window-retold'))});`, 'hub-retold'), 'hub-retold');
    const rb0 = await gate(HUB, behind), rbr = await gate(CAUGHT, behind), rc = await gate(HUB, longer), rcr = await gate(RETOLD, longer);
    ok(rb0.ring === '0134' && rb0.ended === '0' && !rb0.busy && rbr.ring === '0134' && !rbr.ended && rbr.busy, `a window longer than the catch-up: the turn's end only the registration had read is met (ended ${rb0.ended}); RED: ${rbr.ended || 'the end unmet, the conversation reads as working'}`, { rb0, rbr });
    ok(rc.ring === '0134' && rc.busy && !rc.ended && rcr.ring === '0134' && !rcr.busy && rcr.ended === '0', `…and an older turn's end is not the last word over a turn the catch-up saw begin: it reads as working (${rc.busy}); RED: every line met, whatever was told since ⇒ it reads as ended (${rcr.ended})`, { rc, rcr });
    const SESSION = JSON.stringify({ type: 'acp', kind: 'session', sessionId: 's-1', mode: 'build' }), MODE = JSON.stringify({ type: 'acp', kind: 'config', mode: 'plan' }), WAITS = (n) => JSON.stringify({ type: 'acp', kind: 'queue_changed', items: [], n });
    ok(SJ.unmetSaid('A\nB\n', 2, 'B\n') === 'A\n' && SJ.unmetSaid('A\nB\n', 1, 'B\n') === '' && SJ.unmetSaid(`${SESSION}\n${MODE}\n`, 2, `${MODE}\n`) === '{"type":"acp","kind":"session","sessionId":"s-1"}\n' && SJ.unmetSaid(`${JSON.stringify({ ...JSON.parse(SESSION), modeRuns: 'plan', modeNamed: 'plan' })}\n${MODE}\n`, 2, `${MODE}\n`) === '{"type":"acp","kind":"session","sessionId":"s-1"}\n' && SJ.unmetSaid(`${WAITS(1)}\nA\n${WAITS(2)}\n`, 3, `${WAITS(2)}\n`) === 'A\n',
      'unmetSaid (PURE): only what the catch-up did not feed; a queue told since is left out; the conversation\'s id goes in without the mode a later line named, nor what it said beside that');
    // A LINE THAT ACTS, ACTS ONCE (主开发 r15257): the wrapper hands an agent's message back, and a Stop hands the person's own — the catch-up fed
    // both, and the window reaches back past it. RED: the whole window met again ⇒ the message kept twice for the conversation, its charge settled twice
    const BACK = JSON.stringify({ ts: at(1), type: 'acp', kind: 'peer_result', ok: false, reason: 'stopped', text: 'GAP-1 ' }), DROPPED = JSON.stringify({ ts: at(2), type: 'acp', kind: 'queue_dropped', dropId: 'd-1', by: 'stop', items: [{ id: 'q-1', msgId: 'm-1', text: 'GAP-2 ' }] });
    const handed = { cu: [BACK, DROPPED], lost: [], live: [T(0), BACK, DROPPED, T(3)], own: { backendSessionId: 'conv-1' } };
    const acting = async (src, tag) => { const acts = { kept: [], settled: 0, drafts: [] }; const x = await gate(hubWith(src, tag, { getDeliver: () => ({ stashFor(cid, e) { acts.kept.push(`${cid} ${String(e.text).trim()}`); return {}; }, settleRpcDelivery() { acts.settled++; } }), getSyncStore: () => ({ version: 1, get: () => '', set(k, v) { if (k.startsWith('chat:')) acts.drafts.push(v.trim()); } }) }), handed); return { ...x, ...acts }; };
    const ac = await acting(soA, 'acp-acts'), acr = await acting(anchored(soA, "SJ.unmetSaid(gate.fed, n, caught ? catchUp.text : '')", "SJ.unmetSaid(gate.fed, n, '')   /* MUTANT: the whole window met again */", 'acp-acts-twice'), 'acp-acts-twice');
    ok(ac.ring === '01234' && ac.kept.join() === 'conv-1 GAP-1' && ac.settled === 1 && ac.drafts.join() === 'GAP-2' && acr.ring === '01234' && acr.kept.length === 2 && acr.settled === 2,
      `a message handed back and a queued message a Stop put back, both in the window: kept once (${ac.kept.length}), settled once (${ac.settled}), one draft write (${ac.drafts.length}); RED: the whole window met again ⇒ kept ${acr.kept.length} times, settled ${acr.settled}`, { ac, acr });
    // A NOTICE THE HUB MAKES ITSELF as it meets such a line is in no ring: it is drawn (r15257). RED: it takes the gate's own way ⇒ the pool that was
    // not saved is said to nobody
    require(path.join(REPO, 'src/server/pool-marks.js')).configure({ dataDir: fs.mkdtempSync(path.join(HOME, 'marks-')), writer: null, log: { log() { }, warn() { } } });
    const NAMED = JSON.stringify({ ts: at(0), type: 'acp', kind: 'session', sessionId: '6d2f0c1a-0000-4000-8000-000000000001', note: 'GAP-0 ' }), noPool = { zero: NAMED, cu: [], lost: [], live: [NAMED, T(3)], own: { _poolMark: { pool: 'not a pool of this hub' } } };
    const nw = await gate(HUB, noPool), nwr = await gate(hubWith(anchored(soA, '  stdoutHelpers.feedOwn = drawLive;\n', '', 'acp-own-notice'), 'acp-own-notice'), noPool);
    ok(nw.ring === '034' && nw.unsaved === 1 && nwr.ring === '034' && nwr.unsaved === 0, `a notice the hub makes at a line its ring holds already (the conversation's pool could not be saved) is on the page once (${nw.unsaved}); RED: held back with that line ⇒ said to nobody (${nwr.unsaved})`, { nw, nwr });
    // A HELPER's STEP IN THE WINDOW, its view opened before the fence is back (read from the ring, which holds the step): there once. RED: the
    // consumer takes it as it takes a new one ⇒ the step twice in the helper's view
    const HELPER = '6d2f0c1a-0000-4000-8000-0000000000aa', STEP = JSON.stringify({ ts: at(0), type: 'acp', kind: 'sub', subId: HELPER, toolCallId: 'tc-h', rec: { type: 'acp', kind: 'update', sessionId: 'h', update: { sessionUpdate: 'agent_message_chunk', messageId: 'h-0', content: { type: 'text', text: 'GAP-0 ' } } } });
    const helped = { zero: STEP, cu: [], lost: [], live: [STEP, T(3)], helper: HELPER }, evTwice = M.write('src/server/stdout/acp-events.js', anchored(read('src/server/stdout/acp-events.js'), "if (msg.kind === 'sub') { if (!inRing(session)) require(", "if (msg.kind === 'sub') { /* MUTANT: a step the ring holds taken again */ require(", 'acp-sub-twice'), 'acp-sub-twice');
    const hs = await gate(HUB, helped), hsr = await gate(hubWith(consumerIn(soA, evTwice, 'hub-sub-twice'), 'hub-sub-twice'), helped);
    ok(hs.ring === '034' && hs.steps === 1 && hsr.ring === '034' && hsr.steps === 2, `a helper's step in the window, its view opened before the fence is back: there once (${hs.steps}); RED: ${hsr.steps} times`, { hs, hsr });
    // A BRIDGE ATTACHED AGAIN IN ONE HUB LIFE: the client before it ended with a word that has no line end, so the next record stands behind it (a
    // ring that keeps no head gets none at the attach) — a whole read of the ring takes that record. RED: the clear-screen words alone taken off
    const again = `${BYE}\x1b[H\x1b[J${T(1)}`.split('\n').at(-1), CLEAR_ONLY = require(M.write('src/ring-read.js', anchored(read('src/ring-read.js'), '|\\x1b\\[\\?25h)+/;', ')+/;   /* MUTANT */', 'ring-goodbye'), 'ring-goodbye'));
    ok(lineOf(again) === T(1) && CLEAR_ONLY.lineOf(again) !== T(1), 'the first record behind a bridge attached again is read whole from the ring; RED: it is no record', { got: lineOf(again).slice(0, 60) });
    const oldFence = SJ.fenceLine('an-earlier-hub'), fz = SJ.fenceLine('Z'), pastZ = { text: `${fz}\n` };
    const FENCED = require(M.write('src/said-journal.js', anchored(read('src/said-journal.js'), ".filter((l) => l && !TRANSPORT_HEAD.test(l))", '.filter((l) => l)   /* MUTANT: a fence counted as said */', 'window-fence'), 'window-fence'));
    ok(SJ.fenceGap(pastZ, fz, `${T(0)}\n`, `${T(0)}\n${oldFence}\n`).twice === 1 && !!FENCED.fenceGap(pastZ, fz, `${T(0)}\n`, `${T(0)}\n${oldFence}\n`).skipped && SJ.unmetSaid(`${T(0)}\n${T(1)}\n${oldFence}\n`, 1) === `${T(1)}\n` && SJ.unmetSaid(`${T(0)}\n`, 3) === `${T(0)}\n` && SJ.unmetSaid(`${T(0)}\n`, 0) === '',
      'the window past an earlier hub\'s fence that still stands in the read (PURE): found, for a fence is no said line, nor one the consumer has yet to meet; RED: a fence counted as said ⇒ no window, a hole said');
    // AN EXIT BEFORE THE FENCE BEHIND A REAL dtach CLIENT: its goodbye comes before the exit. RED: read as the survivor's lines ⇒ in no file, the
    // gap never closed and the last records not drawn. And nothing written since the read: no gap. RED: read as a file not to be read
    const GOODBYE_IN = hubWith(anchored(soA, '        [held, bye] = SJ.splitGoodbye(held);', '        /* MUTANT: the goodbye read as said */', 'acp-goodbye'), 'acp-goodbye'), UNREAD = hubWith(anchored(soA, 'gx = SJ.exitGap(fence.read(fence.rb), held, gate.fed);', "gx = SJ.exitGap(fence.read(fence.rb) || { skipped: 'nothing was written past the catch-up' }, held, gate.fed);", 'acp-exit-none'), 'acp-exit-none');
    const lastWords = { lost: [T(2)], live: [T(3)], ends: 'exit', bye: true, after: [] }, quiet = { cu: [], lost: [], live: [T(0)], ends: 'exit', bye: true, after: [] };
    const bg = await gate(HUB, lastWords), bs = await gate(HUB, { ...lastWords, lost: [T(2), T(3)], live: [] }), bn = await gate(HUB, quiet), br = await gate(GOODBYE_IN, lastWords), bu = await gate(UNREAD, quiet);
    ok(bg.ring === '0123' && bg.page === '123' && !bg.broken && !bg.marks.length && bs.ring === '0123' && bs.page === '123' && bn.ring === '0' && !bn.marks.length && br.ring === '013' && br.marks.length === 1 && bu.ring === '00' && bu.marks.length === 1,
      `an agent that ends before the fence, behind a real dtach client's goodbye: its last records are drawn (${bg.page}; ${bs.page} with nothing heard live), no mark, nor where nothing was written since the read (${bn.ring}); REDS: the goodbye read as said ⇒ the lost record is not drawn (${br.ring}); nothing written read as unreadable ⇒ the line twice (${bu.ring})`, { bg, bs, bn, br, bu });
    // THE HUB'S OWN LOOP HELD PAST THE BOUND at its start: the wait is counted in turns the loop had. RED: one timer ⇒ the gate gives up a fence it
    // had not asked yet, and what was said in the gap is not drawn
    const ONE_TURN = hubWith(anchored(SHORT, 'const FENCE_WAIT_TURNS = 12;', 'const FENCE_WAIT_TURNS = 1;', 'acp-one-turn'), 'acp-one-turn');
    const lg = await gate(hubWith(SHORT, 'acp-held'), { hold: 200 }), lr = await gate(ONE_TURN, { hold: 200 });
    ok(lg.ring === '01234' && !lg.marks.length && lr.ring === '0134' && lr.marks.length === 1, `the hub's loop held four times its bound: the fence is asked and the gap closed (${lg.ring}); RED: one timer gives it up before it was asked (${lr.ring}, a mark)`, { lg, lr });
    // …and where no fence comes at all, the time said is the time that passed. RED: the bound's own figure, whatever the hold was
    const saidMs = (x) => Number((/no fence came back in (\d+) ms/.exec(x.warns.join('\n')) || [])[1]), heldLong = { hold: 200, ends: 'none' };
    const lt = await gate(hubWith(SHORT, 'acp-time-said'), heldLong), ltr = await gate(hubWith(anchored(SHORT, '${Math.round(performance.now() - since)} ms', '${FENCE_WAIT_MS} ms', 'acp-bound-said'), 'acp-bound-said'), heldLong);
    ok(saidMs(lt) > heldLong.hold / 2 && saidMs(ltr) === 50 && lt.marks.length === 1, `a gate that gave up says how long it waited, the hold counted (${saidMs(lt)} ms); RED: the bound (${saidMs(ltr)} ms)`, { lt, ltr });
    // THE SAME TWO WITH A CLAUDE CONVERSATION, the road with the most use: a half line of the read whose rest is not coming leaves the records
    // after it whole (its history is its transcript: no mark is kept), and a loop held past the bound still closes the gap. REDS: as above
    const C = (k) => JSON.stringify({ type: 'system', subtype: 'informational', level: 'info', content: `GAP-${k}` }), said = { backend: 'claude', zero: C(0), cu: [C(1)], lost: [C(2)], live: [C(3)], after: [C(4)] }, halfC = { ...said, half: C(1), cu: [], lost: [], readAs: skipped };
    const OPEN_LINE = hubWith(anchored(soA, "      if (session.buffer && !session.buffer.endsWith('\\n')) session.buffer += '\\n';", '      /* MUTANT: the half line left open */', 'claude-half-open'), 'claude-half-open');
    const ch = await gate(HUB, halfC), chr = await gate(OPEN_LINE, halfC), cl = await gate(hubWith(SHORT, 'claude-held'), { ...said, hold: 200 }), clr = await gate(ONE_TURN, { ...said, hold: 200 });
    ok(ch.kept === '034' && !ch.marks.length && chr.kept === '04' && cl.ring === '01234' && cl.page === '1234' && !cl.broken && clr.ring === '0134', `Claude's ring: a half line of the read closed, what follows whole (${ch.kept}); the loop held past the bound, the gap closed (${cl.ring}); REDS: glued (${chr.kept}); one timer, the lost line not drawn (${clr.ring})`, { ch, chr, cl, clr });
    // NO FILE YET (the agent is still making its session as the hub starts): the read is empty, never unknown. RED: no read, so no fence
    const na = await gate(HUB, { absent: true }), brT = read('src/server/boot-restore.js'), foldText = cutIn(brT, "  let savedBuffer = '', restoreBuf = null;\n", 'restoreBuf.wholeLines = true;\n');
    const readEnd = (none, caps) => new Function('raw', 'none', 'wrapperFiles', 'wrapperObs', 'sessionMode', 'restoreBufOf', 'SJ', `${foldText}return restoreBuf;`)(null, none, { buf: '/none/s.buf' }, caps ? { caps } : null, 'chat', BRa.restoreBufOf, SJ);
    const e1 = readEnd(true, { fence: SJ.FENCE_VERSION }), e2 = readEnd(false, { fence: SJ.FENCE_VERSION }), e3 = readEnd(true, {}), e4 = readEnd(true, null);
    ok(na.ring === '1234' && na.page === '1234' && !na.marks.length && !!e1 && e1.fence === true && e1.len === 0 && e2 === null && e3 === null && e4 === null, `a wrapper that has written nothing yet: its fence is asked all the same, and every record it says from then on is drawn (${na.page}); a file that could not be read, an older wrapper or an unread sidecar: no empty read is made up`, { na, e1, e2, e3, e4 });
    // …and STILL ABSENT AT THE CATCH-UP (the agent takes longer): nothing was written since an empty read, so the fence is asked all the same; a file
    // that was read and is gone is not that. RED: the absence read as a failure ⇒ no fence, and what is said before the connect is not drawn
    const late = { absent: true, cu: [], lost: [T(1)], live: [T(3)] }, GONE = require(M.write('src/server/boot-restore.js', anchored(brT, "return rb.len === 0 && e && e.code === 'ENOENT' ? null : { skipped:", 'return { skipped:   /* MUTANT: an absent file is a failed read */', 'absent-failed'), 'absent-failed'));
    const nl = await gate(HUB, late), nlr = await gate(HUB, { ...late, br: GONE }), gone = BRa.restoreCatchUp(Object.assign(BRa.restoreBufOf(path.join(HOME, 'no-such.buf'), Buffer.from(`${T(0)}\n`)), { fence: true }));
    ok(nl.ring === '134' && nl.page === '134' && !nl.marks.length && nlr.ring === '34' && !!gone && !!gone.skipped, `a wrapper whose file is not there at the catch-up either: what it says before the connect is drawn (${nl.page}); a file that was read and is gone reads as unreadable; RED: the first records never drawn (${nlr.ring})`, { nl, nlr, gone });
    // …said by the read's OWN answer, on both roads (the start's reads off the loop, the one in place): a file written a moment later changes nothing.
    // RED: the disk asked a second time ⇒ a file that could not be read, no fence
    const OFF = cutIn(brT, 'async function wrapperReadOffLoop(id, meta, sockPath) {\n', '\n}\n'), INPLACE = cutIn(brT, 'function wrapperReadAtRestore(id, meta, sockPath) {\n', '\n}\n');
    const noFile = (text, name, code) => { const F = { sidecar: '/none/w.json', buf: '/none/w.buf' }, no = () => { throw Object.assign(new Error(code), { code }); };
      return new Function('require', 'BUFFERS_DIR', 'fs', 'restoredSidecars', 'wrapperReadFold', 'pathGone', 'HEARD', `${text}return ${name};`)(() => ({ resolveWrapperFiles: () => F, resolveWrapperFilesAsync: async () => F }), '/none', { readFileSync: no, promises: { readFile: async () => no() } }, new Map(), (meta, files, side, raw, none) => none, async () => false, { current: () => null })('w', {}, null); };
    const nf = [await noFile(OFF, 'wrapperReadOffLoop', 'ENOENT'), noFile(INPLACE, 'wrapperReadAtRestore', 'ENOENT'), await noFile(OFF, 'wrapperReadOffLoop', 'EACCES'), noFile(INPLACE, 'wrapperReadAtRestore', 'EACCES')];
    const nfr = await noFile(anchored(OFF, 'sidecarText, raw, none, HEARD.current()?.markOf(id));', 'sidecarText, raw, raw === null && await pathGone(wrapperFiles.buf));   /* MUTANT: asked again */', 'none-again'), 'wrapperReadOffLoop', 'ENOENT');
    ok(nf.join() === 'true,true,false,false' && nfr === false, `no file is the read's own answer on both roads, any other failure is not (${nf.join(', ')}); RED: asked a second time, a file written meanwhile reads as unreadable (${nfr})`, { nf, nfr });
    // A SECOND HUB START WITHIN TEN SECONDS: the read's guard holds the first one's fence, which the wrapper takes out of its file meanwhile.
    // RED: that guard alone ⇒ «rewritten», and no fence is asked at all
    const guarded = (BRm, id, order) => { const f = path.join(fs.mkdtempSync(path.join(HOME, 'guard-')), 'w.buf'), fl = SJ.fenceLine(id), lines = order === 'last' ? [T(0), T(1), fl] : [T(0), fl, T(1)];
      fs.writeFileSync(f, lines.join('\n') + '\n'); const rb = Object.assign(BRm.restoreBufOf(f, fs.readFileSync(f)), { fence: true }); fs.writeFileSync(f, [T(0), T(1), T(2)].join('\n') + '\n'); const cu = BRm.restoreCatchUp(rb); return cu && (cu.skipped ? 'skipped' : nums0(cu.text)); };
    const nums0 = (t) => (t.match(/GAP-\d/g) || []).map((x) => x.slice(4)).join(''), LONE = require(M.write('src/server/boot-restore.js', anchored(brT, 'for (const g of guardsOf(rb.guard)) {', 'for (const g of [rb.guard]) {   /* MUTANT: the guard alone */', 'guard-alone'), 'guard-alone'));
    const gd = [guarded(BRa, 'h', 'last'), guarded(BRa, 'h'.repeat(64), 'inside')], gdr = [guarded(LONE, 'h', 'last'), guarded(LONE, 'h'.repeat(64), 'inside')];
    ok(gd.join() === '2,2' && gdr.join() === 'skipped,skipped', `a hub started again before its predecessor's fence has left the ring: the read's end is found in the rewritten file, whole or cut into by the guard (${gd.join(', ')}); RED: ${gdr.join(', ')}`, { gd, gdr });
    // A HALF LINE OF THE READ whose rest is not coming, in a ring that keeps no head (Antigravity's store, its word taken off): what follows stands on its own line. RED: glued
    const GLUED = hubWith(anchored(soA, "      if (session.buffer && !session.buffer.endsWith('\\n')) session.buffer += '\\n';", '      /* MUTANT: the half line left open */', 'agy-half-open'), 'agy-half-open'), halfAgy = { backend: 'antigravity', half: T(1), cu: [], lost: [], live: [T(3)], readAs: skipped };
    const ha = await headless(() => gate(HUB, halfAgy)), har = await headless(() => gate(GLUED, halfAgy));
    ok(ha.kept === '034' && har.kept === '04', `a half line the read met, its gap not closed: the records after it are whole in such a ring (${ha.kept}); RED: the first of them glued to it (${har.kept})`, { ha, har });
    // A LINE THE CONNECT TORE, behind dtach's preamble: its head from the file, its tail from the stream, one line. RED: the held bytes fed as they came
    const RAW_HELD = hubWith(anchored(anchored(soA, 'let before = SJ.sinceConnect(all.slice(0, k));', 'let before = all.slice(0, k);   /* MUTANT: as they came */', 'acp-raw-fence'), "let held = SJ.sinceConnect(gate.held.join(''));", "let held = gate.held.join('');", 'acp-raw-exit'), 'acp-raw-held');
    const tornAt = { lost: [T(2), T(3)], live: [T(3).slice(-60)] }, tornEnd = { ...tornAt, ends: 'exit', after: [] };
    const cc = await gate(HUB, tornAt), cx = await gate(HUB, tornEnd), ccr = await gate(RAW_HELD, tornAt), cxr = await gate(RAW_HELD, tornEnd);
    ok(cc.ring === '01234' && !cc.broken && cc.page === '1234' && !cc.marks.length && cx.ring === '0123' && !cx.broken && cx.page === '123' && ccr.broken === 1 && ccr.page === '124' && cxr.broken === 1 && cxr.page === '12',
      `a line the connect tore stands whole in the ring and on the page, at the fence (${cc.page}) and at an exit before it (${cx.page}); RED (the held bytes fed as they came): dtach's preamble stands inside it — no record, not on the page (${ccr.page}; ${cxr.page}), and nothing says so`, { cc, cx, ccr, cxr });
    // WHAT THE HUB WROTE BEFORE dtach's CLIENT WAS RAW is echoed by the terminal: no line of the survivor. RED: taken for one — a hole said where none is
    const echoed = { connect: '{"type":"chat-input","text":"hello"}\r\n\x1b[H\x1b[J' }, eg = await gate(HUB, echoed), er = await gate(RAW_HELD, echoed);
    ok(eg.ring === '01234' && !eg.broken && !eg.marks.length && er.ring === '0134' && er.marks.length === 1, `an echo before the connect is dropped, the gap is closed (${eg.ring}); RED: it reads as a line the file does not hold — the lost line is not fed, a mark (${er.ring})`, { eg, er });
    // A LINE THE READ MET HALF WRITTEN that comes whole on the stream, nothing lost before it: the half leaves the ring. RED: it stays, the whole line glued behind it
    const LEFT = hubWith(anchored(anchored(soA, 'if (!gap.skipped && gap.drop && ', 'if (gap.lost && gap.drop && ', 'acp-half-fence'), 'if (gx && !gx.skipped && gx.drop && ', 'if (gx && gx.lost && gx.drop && ', 'acp-half-exit'), 'acp-half-left');
    const halfRead = { half: T(1), cu: [], lost: [], live: [T(1), T(3)] }, halfEnd = { ...halfRead, ends: 'exit', after: [] };
    const hg = await gate(HUB, halfRead), hx = await gate(HUB, halfEnd), hr = await gate(LEFT, halfRead), hxr = await gate(LEFT, halfEnd);
    ok(hg.ring === '0134' && !hg.broken && !hg.marks.length && hx.ring === '013' && !hx.broken && hr.broken === 1 && hxr.broken === 1, `a line the read met half written, then whole on the stream: once and whole, at the fence and at an exit; RED: the half line left in the ring ⇒ the whole one glued behind it, no record (${hr.broken}, ${hxr.broken})`, { hg, hx, hr, hxr });
    // an edge INSIDE a character of several bytes (ordinary for Chinese text): the marks its last bytes decode to are no part of the line
    const ZHL = JSON.stringify({ type: 'acp', kind: 'update', text: '重启的那一刻，它正写到一句话的中间' }), zb = Buffer.from(ZHL + '\r\n'); let zk = zb.length - 24; while ((zb[zk] & 0xc0) !== 0x80) zk--;
    const zl = `\x1b[H\x1b[J${zb.subarray(zk).toString('utf8')}`, zf = SJ.fenceLine('Z'), zg = SJ.fenceGap({ text: `${T(2)}\n${ZHL}\n${zf}\n` }, zf, SJ.sinceConnect(zl)), zr = SJ.fenceGap({ text: `${T(2)}\n${ZHL}\n${zf}\n` }, zf, zl);
    ok(zl.includes('\u{fffd}') && zg.lost + SJ.sinceConnect(zl) === `${T(2)}\n${ZHL}\r\n` && !zg.torn && zr.torn === true && zr.lost === `${T(2)}\n${ZHL}\n` && SJ.sinceConnect(`${T(1)}\n`) === `${T(1)}\n` && SJ.sinceConnect('') === '',
      'sinceConnect (PURE): a line torn inside a Chinese character is whole again; what holds no preamble is as it came; as it came, its end is taken for no line of the file and set aside, and the whole one is read from there', { zg, zr });

    // THE READER's OWN BELT — the same ask read twice by any road is one card, and an answered one never opens again; another process's ask with the
    // same number is another ask; a question a store states again is taken again
    const DONE = JSON.stringify({ ts: at(5), type: 'acp', kind: 'permission_resolved', requestId: 'ask-1', outcome: 'selected', optionId: 'once', optionKind: 'allow_once' });
    const Q = JSON.stringify({ ts: at(6), type: 'acp', kind: 'permission_request', requestId: 'q-1', questions: [{ question: 'Which?', options: [] }], resolved: null, toolCall: { toolCallId: 'tc-q', title: 'Question', kind: 'other' } }), ECHO = JSON.stringify({ type: 'permission-response', requestId: 'q-1', approved: true });
    const mmSrcA = read('src/acp-message-manager.js'), bare = ASKED(2).replace('"toolCallId":"tc-1",', '');
    const NOBELT = require(M.write('src/acp-message-manager.js', anchored(mmSrcA, 'if (this._asksDrawn.has(k)) return; this._asksDrawn.add(k);', '/* MUTANT: every reading draws */', 'acp-belt'), 'acp-belt')).AcpMessageManager;
    const rd = (ls, Cls) => cardsOf(drawn(ls.join('\n'), Cls));
    const B = { again: rd([ASKED(2), DONE, ASKED(2)]), bare: rd([bare, bare]), other: rd([ASKED(2), DONE, ASKED(7, 'ask-1', 'tc-2')]), question: rd([Q, ECHO, Q]) }, BR2 = { again: rd([ASKED(2), DONE, ASKED(2)], NOBELT), bare: rd([bare, bare], NOBELT) };
    const NOPASS = require(M.write('src/acp-message-manager.js', anchored(mmSrcA, 'if (rec.ts && !Array.isArray(rec.questions)) {', 'if (rec.ts) {   /* MUTANT: a question held back too */', 'acp-belt-question'), 'acp-belt-question')).AcpMessageManager, qr = rd([Q, ECHO, Q], NOPASS);
    ok(B.again === 'ask-1 allowed' && B.bare === 'ask-1 open' && B.other === 'ask-1 allowed, ask-1 open' && B.question === 'q-1 open', `the reader's belt: the same ask read again leaves the answered card answered, an ask that names no tool draws one card, another ask of the same number is its own card, a store's question stated again is taken again (${JSON.stringify(B)})`, B);
    ok(BR2.again === 'ask-1 open' && BR2.bare === 'ask-1 open, ask-1 open' && qr === 'q-1 allowed', `REDS: without it an answered card opens again, and an ask that names no tool draws two (${JSON.stringify(BR2)}); a question held back too ⇒ the one its store states again never opens (${qr})`, { BR2, qr });
  }

  console.log('— ⑳ THE NEW WRAPPER UNDER THE RELEASE\'S HUB (a person put the hub back a version)');
  {
    // the release's gate, ring and card (the frozen fixture) in place of this tree's: no name of this unit is left in them
    const relSo = anchored(splice(soA, '  if (gate) {\n    const feedAll', "  if (caught) {\n    if (session.mode === 'chat') {\n", frozen('src/server/session-stdout.js'), 'the gate'), "  if (gate) { gate.wired = true; if (gate.lost) gate.hole(); } else if (!newWrapper) require('./journal-head.js').noteHole(session);\n", '', 'the mark');
    const evSrc = read('src/server/stdout/acp-events.js'), relEv = M.write('src/server/stdout/acp-events.js', anchored(anchored(splice(evSrc, '    ptyProcess.onData((output) => {\n      if (!inRing(session)) session.buffer += output;', '      lineBuf += output;\n', frozen('src/server/stdout/acp-events.js'), 'the ACP ring'),
      '    session._ringHeadKept = keepHead;', '    ', 'the ring\'s word'), '    if (keepHead) HEAD.noteLife(session, id);', '    ', 'the head\'s life'), 'acp-events-453');
    const REL = require(M.write('src/acp-message-manager.js', splice(read('src/acp-message-manager.js'), '  _processPermissionRequest(rec, emit) {\n', '  _resolvePermission(requestId, resolved', frozen('src/acp-message-manager.js'), 'the card'), 'acp-manager-453')).AcpMessageManager;
    const relHub = hubWith(consumerIn(patient(relSo), relEv, 'the ACP consumer'), 'hub-453');
    ok(!/holeHere|dropSaid|noteHole|ringIsRecord|sinceConnect|windowOnce|splitGoodbye|waitTurn|unmetSaid/.test(relSo.replace(/\/\/[^\n]*/g, '')) && !/_asksDrawn\.(has|add)/.test(REL.prototype._processPermissionRequest.toString()), 'the copies hold the release\'s gate and card: no name of this unit in them');
    if (LIVES) {
    const N = { window: await restart(REPO, { so: relHub, Cls: REL }), before: await restart(REPO, { so: relHub, Cls: REL, when: 'before' }) }, was = await restart(olderRoot, { so: relHub, Cls: REL, older: true, closes: false });
    for (const [when, x] of Object.entries(N)) ok(x.asked && x.first === 'ask-1 open' && x.live === 'ask-1 open' && x.then === 'ask-1 allowed' && x.goesOn && x.whole && !x.errors.length,
      `the release's hub over the new wrapper, the ask said ${when === 'window' ? 'between its catch-up and its connect' : 'before its catch-up'}: it asks the fence by the same word, draws one card, the answer reaches the agent, no error on the page`, told(x));
    ok(!was.asked && was.first === '' && !was.goesOn && was.lost > 0, 'RED (the release\'s own wrapper under it): no card, the agent waits', told(was));
    // …and a file read while the fence still rides it: the mark is no message for the release's reader
    const f = N.window.file, bareF = f.split('\n').filter((l) => !l.includes(SJ.FENCE_TYPE)).join('\n'), shape = (t) => JSON.stringify(drawn(t, REL).messages.map((m) => [m.role, m.status, m.content]));
    ok(f.includes(SJ.FENCE_TYPE) && shape(f) === shape(bareF) && shape(f).length > 200, 'the wrapper\'s file read while the fence still rides it: the release\'s reader draws the same messages as without it');
    const y = await restart(REPO, { of: AGY, so: relHub, Cls: REL });
    ok(y.asked && y.first === 'ask-1 open' && y.live === 'ask-1 open' && y.then === 'ask-1 denied' && y.goesOn && y.whole && !y.errors.length, 'the release\'s hub over the new Antigravity wrapper: the skipped tool\'s card once, «Keep skipped» reaches it, no error on the page', told(y));
    } else twin('the release\'s hub over the two new wrappers and over its own');
  }

  console.log('— ㉑ ANTIGRAVITY\'S WRAPPER, the same form: a skipped tool\'s card is a record of the wrapper\'s own, in no transcript');
  {
    const life = async (root) => {   // its fence, then the person's words; killed the moment the card is said
      let atSay = null;
      const c = await runAcp(root, { of: AGY, onSaid: (e, w) => { if (e.r.kind === 'permission_request' && atSay === null) { atSay = e.inFile; try { w.kill('SIGKILL'); } catch { } } } });
      const n0 = c.said.length, q0 = c.kind('queue_changed').length, caps = c.caps();
      c.send(SJ.fenceAsk('X-2')); c.send({ type: 'queue-resync' });
      await until(() => c.kind('queue_changed').length > q0, LONG);   // what was asked after the fence is answered
      const after = c.said.slice(n0), fence = after.find((e) => e.r.type === SJ.FENCE_TYPE && e.r.id === 'X-2'), acks = after.filter((e) => e.r.type === '_stdin_ack').length - 1;
      c.send({ type: 'chat-input', text: AGY.text, msgId: 'm-1' });
      await until(() => atSay !== null, LONG); await c.end();
      return { all: c.records().every((e) => e.inFile), kinds: c.records().map((e) => e.r.kind + (e.inFile ? '' : '✗')), atSay, afterKill: readFile(c.buf).includes('"kind":"permission_request"'), fence: fence ? fence.inFile : null, acks, caps: caps.fence || null, errors: c.errors() };
    };
    const g = await life(REPO), r = await life(mirror('agy-no-journal', { [AG]: byHand(anchored(agSrc, CX_JOURNAL_PLANT, 'const JOURNAL = null;', 'the Antigravity journal cut')) }));
    ok(g.all && g.kinds.includes('session') && g.atSay === true && g.afterKill && g.fence === true && g.acks === 0 && g.caps === SJ.FENCE_VERSION && !g.errors.length,
      `every record it said was in its file at that moment, the skipped tool's card too (${g.kinds.join(', ')}); killed the moment the card was said, its file holds it; its fence in its file at its place, never acked, no error`, g);
    ok(r.atSay === false && !r.afterKill && r.fence === null && r.caps === null && r.acks === 0 && !r.errors.length, 'RED: its journal cut (the timer alone, the base) ⇒ the card is said with nothing of it in the file, and the kill loses it; it adverts no fence, and a fence asked all the same is let pass', r);
    // a restart of the hub over it: the card once, the person's answer reaches it; and the older one that still runs
    if (LIVES) {
    const G = { 'between the hub\'s catch-up and its connect': await restart(REPO, { of: AGY }), 'before the hub\'s catch-up': await restart(REPO, { of: AGY, when: 'before' }) };
    for (const [when, x] of Object.entries(G)) ok(x.asked && x.first === 'ask-1 open' && x.live === 'ask-1 open' && x.then === 'ask-1 denied' && x.goesOn && x.whole && !x.errors.length,
      `a tool skipped ${when}: one card, open, in the ring and live; «Keep skipped» reaches the wrapper; every record it said is in the hub's ring once`, told(x));
    const was = await restart(olderAgy, { of: AGY, older: true, closes: false });
    ok(!was.asked && !was.states && was.first === '' && was.live === '' && !was.goesOn && was.lost > 0 && !was.errors.length, `RED (a wrapper that still runs the release's save code, the card not yet in its file, the hub asking it nothing): the tool is skipped and nothing says so (${was.lost} records in no ring)`, told(was));
    } else twin('a restart of the hub over Antigravity\'s wrapper, the new one and the older one');
  }

  console.log('— ㉒ A WRAPPER FROM BEFORE THE JOURNAL THAT STILL RUNS: its own answer is its fence');
  {
    // the real older wrappers (their timer of a second fired by hand, after the answer): the ask said while no hub is attached, wherever it falls
    const turns = (src, ms, n) => anchored(anchored(src, 'const FENCE_WAIT_MS = 3000,', `const FENCE_WAIT_MS = ${ms},`, 'old-wait'), 'const FENCE_WAIT_TURNS = 12;', `const FENCE_WAIT_TURNS = ${n};`, 'old-turns');
    const LOOKS = hubWith(turns(soA, 30000, 600), 'old-looks'), BRIEF = hubWith(turns(soA, 400, 8), 'old-brief');
    if (LIVES) {
    for (const [name, root, of, then] of [['an ACP wrapper', olderRoot, OC, 'ask-1 allowed'], ["Antigravity's wrapper", olderAgy, AGY, 'ask-1 denied']]) for (const [where, o] of [['between the catch-up and the connect', {}], ['before the catch-up, not yet in its file', { when: 'before' }], ['before the catch-up, in its file', { when: 'before', save: true }]]) {
      const x = await restart(root, { of, older: true, so: LOOKS, ...o });
      ok(!x.asked && x.states === 1 && x.first === 'ask-1 open' && x.live === 'ask-1 open' && x.then === then && x.goesOn && x.whole && x.marks === 0 && !x.errors.length,
        `${name} that still runs the release's save code, the card said ${where}: asked its queue once, never a fence; one card, open, in the ring and live; the answer reaches it; every record it said is in the hub's ring once, no mark, no error on its page`, told(x));
    }
    // 主开发 r15307: a message of the person's that WAITS in the wrapper's queue at the hub's start: its statement is only said again
    const qw = await restart(olderRoot, { of: OC, older: true, so: LOOKS, when: 'before', waits: true }), stated = qw.queues.filter(Boolean);
    ok(qw.states === 1 && qw.wrote === 1 && stated.length >= 2 && stated.every((q) => q === 'm-2') && qw.queues.at(-1) === '' && qw.turns === 2 && qw.first === 'ask-1 open' && qw.whole && qw.marks === 0 && !qw.errors.length,
      `one message waits in its queue: the hub writes its one ask and nothing else, the queue is stated again with that message in it (${stated.length} times in all), and it runs once: ${qw.turns} turns for the two messages, nothing waits behind them`, told(qw));
    } else twin('the two real older wrappers, the card said at each of three moments, and a message that waits in the queue; the gate over a model of them stays here');
    // THE GATE OVER A MODEL OF THAT WRAPPER: a ring, a file written whole and IN PLACE when a scene says so. `cu` = the file at the catch-up, `files` = what
    // the hub's looks meet, one after another: whole, half (the rewrite caught in its middle), empty (just truncated), none (not written); `held` = said again
    // live, in the file since the read; `torn` = the half line the first read ended in; `sent` = a person's send while the gate holds; `halves` = a line
    // of many-byte characters heard first, then the answer in two pieces
    const at = (k) => `2026-12-22T00:00:0${k}.000Z`, line = (k, kind, rest) => JSON.stringify({ ts: at(k), type: 'acp', kind, ...rest });
    const T = (k) => line(k, 'update', { sessionId: 's', update: { sessionUpdate: 'agent_message_chunk', messageId: `am-${k}`, content: { type: 'text', text: `GAP-${k} ` } } }), Q = (k) => line(k, 'queue_changed', { items: [], fresh: true, note: `GAP-${k} ` });
    const WIDE = line(7, 'update', { sessionId: 's', update: { sessionUpdate: 'agent_message_chunk', messageId: 'am-7', content: { type: 'text', text: 'GAP-7 漢字かな 😀 ' } } });
    const scene = (so, { cu = 'whole', files = ['whole'], ends = '', held = [], first = T(0), br = BRa, torn = '', sent = '', halves = false } = {}) => quietly(async () => {
      const f = path.join(fs.mkdtempSync(path.join(HOME, 'old22-')), 'w.buf'), L = listenersA(), Le = listenersA(), writes = []; let ring = '', reads = 0;
      const put = { whole: () => fs.writeFileSync(f, ring), half: () => fs.writeFileSync(f, ring.slice(0, ring.lastIndexOf('"queue_changed"'))), empty: () => fs.writeFileSync(f, ''), none: () => { } }, say = (l) => { ring += l + '\n'; }, hear = (l) => { say(l); L.emit(l + '\r\n'); };
      say(first); put.whole(); if (torn) fs.appendFileSync(f, torn);
      const raw = fs.readFileSync(f), rb = br.answersOf(br.restoreBufOf(f, raw), { file: f, caps: { queueResync: true }, backend: 'opencode', mode: 'chat' });
      say(T(1)); put[cu](); const caught = br.restoreCatchUp(rb), fence = br.restoreAnswerOf(rb, caught);
      const s = { mode: 'chat', backend: 'opencode', buffer: raw.toString('utf8'), sockName: null, clients: new Set(), _normalizer: managerA('opencode', 'w-old22') };
      so.setupSessionPty(s, 'w-old22', { pid: noProcessPid(0), onData: (cb) => L.on(cb), onExit: (cb) => Le.on(cb), write(x) { writes.push(String(x)); }, resize() { }, kill() { } },
        { catchUp: caught && caught.text ? caught : null, fence: fence && { ...fence, read: (r) => { reads++; return fence.read(r); } } });
      say(T(2)); L.emit('\x1b[H\x1b[J');   // 2: said to nobody; the connect
      const asks = writes.filter((x) => x === SJ.ANSWER_ASK + '\n').length;
      if (sent) s.buffer += sent + '\n';
      L.emit('{"type":"_stdin_ack","timestamp":1}\r\n'); for (const l of held) L.emit(l + '\r\n');   // the ack stands right behind the connect's own bytes, on their line
      if (halves) { hear(WIDE); say(Q(3)); const l = Q(3) + '\r\n', h = l.length >> 1; L.emit(l.slice(0, h)); L.emit(l.slice(h)); } else hear(Q(3));
      hear(T(4));
      if (ends === 'exit') { put.whole(); Le.emit({ exitCode: 0 }); }
      else for (const how of files) { const n = reads; put[how](); if (fence) await until(() => reads > n || s.buffer.includes('GAP-4'), LONG); }
      if (!files.length || !ends) await until(() => s.buffer.includes('GAP-4'), LONG);
      if (!ends) hear(T(5));
      const nums = (t) => (t.match(/GAP-\d/g) || []).map((x) => x.slice(4)).join(''), isRec = (l) => { try { return !!JSON.parse(l); } catch { return false; } };
      return { ring: nums(s.buffer), broken: s.buffer.split('\n').filter((l) => l.trim() && !isRec(l)).length, page: [...new Set(nums(JSON.stringify(s._normalizer.messages)))].join(''), marks: (s._headHoles || []).length, asks, reads, now: () => `${nums(s.buffer)} ${reads}` };
    });
    const G = { whole: await scene(LOOKS), none: await scene(LOOKS, { cu: 'none' }), half: await scene(LOOKS, { files: ['half', 'whole'] }), empty: await scene(LOOKS, { files: ['empty', 'whole'] }), exit: await scene(LOOKS, { ends: 'exit', files: [] }) };
    ok(Object.entries(G).every(([k, x]) => x.asks === 1 && !x.marks && x.ring === (k === 'exit' ? '01234' : '012345') && x.page === (k === 'exit' ? '124' : '1245')) && G.half.reads >= 2 && G.empty.reads >= 2,
      `the gap closed behind its answer: every record in its order, no mark — its file whole at the first look, not written at the catch-up, met half written or empty (read again: ${G.half.reads} and ${G.empty.reads} reads), and at an exit before it was looked at (${Object.entries(G).map(([k, x]) => `${k} ${x.ring}`).join(', ')})`, G);
    const never = await scene(BRIEF, { files: ['none'] });
    ok(never.ring === '01345' && never.asks === 1 && never.marks === 1 && never.warns.some((w) => /its file did not hold its answer in \d+ ms/.test(w)), `its file not written within the bound: what was heard goes on, the place is marked, and it is said (${never.ring})`, never);
    // 主开发 r15307: THE ANSWER IN TWO PIECES behind a line of many-byte characters: its place is counted from the start of the piece held before it, in the
    // held text's own units. RED: the place taken without that piece ⇒ the answer's own head stands before it, no line of the file, and the gap is given up
    const TAILLESS = hubWith(anchored(turns(soA, 30000, 600), 'at: gate.size - t.length + a.at', 'at: gate.size - data.length + a.at   /* MUTANT: the piece before it forgotten */', 'old-tail'), 'old-tail');
    const hv = await scene(LOOKS, { halves: true }), hvr = await scene(TAILLESS, { halves: true });
    ok(hv.ring === '0127345' && hv.page === '12745' && !hv.broken && !hv.marks && hvr.marks === 1 && !hvr.ring.includes('2'), `the answer comes in two pieces behind a line of many-byte characters: every record in its order (${hv.ring}); RED: its place without the piece before it ⇒ ${hvr.ring}, a mark`, { hv, hvr });
    // A LOOK THAT IS ANSWERED AFTER THE BOUND feeds nothing: the file holds the answer by then. RED: the gate's word not asked ⇒ it acts on a gate that is
    // over (and throws, on the hub's loop). A look that FAILS gives the bound's journal line its reason
    const looksAs = async (how, fn) => {
      const real = fs.stat, owed = []; let threw = '';
      fs.stat = (p, ...a) => (path.basename(String(p)) !== 'w.buf' || typeof a[0] !== 'function' ? real(p, ...a) : how === 'late' ? real(p, (...r) => { owed.push(() => a[0](...r)); }) : setImmediate(a[0], Object.assign(new Error(how), { code: how })));
      try { const x = await fn(); await until(() => how !== 'late' || owed.length > 0, LONG); for (const f of owed) { try { f(); } catch (e) { threw = (e && e.name) || String(e); } } return { ...x, after: x.now(), owed: owed.length, threw }; } finally { fs.stat = real; }
    };
    const ANYTIME = hubWith(anchored(turns(soA, 400, 8), '        if (gate.open) return;   // it answered after the bound: nothing more is fed\n', '', 'old-late'), 'old-late');
    const lt = await looksAs('late', () => scene(BRIEF)), ltr = await looksAs('late', () => scene(ANYTIME)), io = await looksAs('EIO', () => scene(BRIEF));
    ok(lt.ring === '01345' && lt.marks === 1 && lt.owed === 1 && lt.after === '01345 0' && !lt.threw && ltr.threw === 'TypeError', `a look at the file answered after the bound: nothing is read or fed (${lt.after}); RED: the open gate not asked ⇒ ${ltr.threw || 'nothing'}`, { lt, ltr });
    ok(io.ring === '01345' && io.marks === 1 && io.warns.some((w) => /its file did not hold its answer \(EIO\) in \d+ ms/.test(w)), 'its file cannot be looked at: the place is marked, and the journal line says why (EIO)', io);
    // THE BOUND ON THE HELD BYTES stands on this road too
    const big = await scene(hubWith(anchored(turns(soA, 30000, 600), 'FENCE_HELD_MAX = 4 * 1024 * 1024;', 'FENCE_HELD_MAX = 64;', 'old-small'), 'old-small'));
    ok(big.ring === '01345' && big.marks === 1 && big.reads === 0 && big.warns.some((w) => /\d+ bytes came before its file held its answer/.test(w)), `more bytes than the gate holds before its file held the answer: what was heard goes on, the place is marked, and it is said (${big.ring})`, big);
    // A SEND WHILE THE GATE HOLDS, the first read having ended in a half line: that line leaves the ring first, and comes whole from the file. RED: left there ⇒ the send is glued to it
    const GLUED = hubWith(anchored(turns(soA, 30000, 600), 'if (gate && !gate.open && fence.answers && fence.rb.partial', 'if (false && fence.rb.partial   /* MUTANT: the half line stays */', 'old-half'), 'old-half');
    const sendIn = { cu: 'none', torn: T(1).slice(0, 40), sent: T(6) }, sn = await scene(LOOKS, sendIn), sr = await scene(GLUED, sendIn);
    ok(sn.ring === '0612345' && !sn.broken && !sn.marks && sr.broken === 1, `a person's send while the gate holds, after a read that ended in a half line: its own record, and that line whole from the file (${sn.ring}); RED: the half line left in the ring ⇒ the send is no record (${sr.broken})`, { sn, sr });
    const ANY = hubWith(anchored(turns(soA, 30000, 600), "if (cu && !cu.skipped && String(cu.text || '').includes(line + '\\n')) closeGap(", 'if (true) closeGap(   /* MUTANT: any changed file will do */', 'old-any'), 'old-any');
    const hr = await scene(ANY, { files: ['half', 'whole'] }), er = await scene(ANY, { files: ['empty', 'whole'] });
    ok([hr, er].every((x) => x.ring === '01345' && x.marks === 1), `RED: any changed file taken for the one that holds the answer ⇒ a rewrite met in its middle gives the gap up (${hr.ring}; ${er.ring}), a mark`, { hr, er });
    // THE CATCH-UP ITSELF MET A REWRITE IN ITS MIDDLE: nothing is caught up, and the gate reads on from the first read. RED: no gate after a catch-up that could not be read
    const NO_GATE = { ...BRa, restoreAnswerOf: (rb, cu) => (cu && cu.skipped ? null : BRa.restoreAnswerOf(rb, cu)) };
    const ce = await scene(LOOKS, { cu: 'empty' }), cer = await scene(LOOKS, { cu: 'empty', br: NO_GATE });
    ok(ce.ring === '012345' && ce.page === '1245' && !ce.marks && cer.ring === '0345' && cer.marks === 1 && !cer.asks, `the catch-up met its file just truncated: read again behind the answer, nothing lost (${ce.ring}); RED: no gate there ⇒ ${cer.ring}, a mark`, { ce, cer });
    // A STATEMENT THE HUB HAD READ ALREADY, brought live again (the accepted window), was said before the gap: the next one is the fence. RED: taken for
    // it ⇒ the file past the catch-up never holds it, and the gate goes to its bound
    const readBefore = { first: Q(0), cu: 'none', held: [Q(0)] }, sjSrc = read('src/said-journal.js');
    const BLIND = hubWith(anchored(turns(soA, 400, 8), "const SJ = require('../said-journal.js');", `const SJ = require(${JSON.stringify(M.write('src/said-journal.js', anchored(sjSrc, " && !`\\n${fed}`.includes(`\\n${l}\\n`)", '', 'old-window'), 'old-window'))});`, 'old-blind'), 'old-blind');
    const wn = await scene(LOOKS, readBefore), wr = await scene(BLIND, readBefore);
    ok(wn.ring === '012345' && !wn.marks && wr.marks === 1 && !wr.ring.includes('2'), `a statement of its queue that the hub had read already comes live again: left out, the next one is the fence (${wn.ring}); RED: ${wr.ring}, a mark`, { wn, wr });
    // PURE: what is an answer, and which read is marked for one
    const quoted = line(1, 'update', { update: { sessionUpdate: 'tool_call', rawInput: { type: 'acp', kind: 'queue_changed' } } }), a = SJ.answerIn(`${T(0)}\r\n${quoted}\r\n${Q(2)}\r\n${Q(3)}\r\n`);
    ok(a && a.line === Q(2) && a.at === `${T(0)}\r\n${quoted}\r\n`.length && SJ.answerIn(Q(2)) === null && SJ.answerIn(`${Q(2).slice(9)}\n`) === null && SJ.answerIn('') === null, 'answerIn (PURE): the first whole record of that kind, at its place; one a tool\'s input holds, a half line and a torn one are none', a);
    const marked = (caps, o = {}) => { const r = BRa.answersOf(o.none ? null : BRa.restoreBufOf('/none/w.buf', Buffer.from('x\n')), { file: '/none/w.buf', caps, backend: 'opencode', mode: 'chat', ...o }); return r ? `${r.answers === true && r.wholeLines === true}` : 'none'; };
    const V = { older: marked({ queueResync: true }), olderToo: marked({ queueResync: true }, { backend: 'antigravity' }), noFile: marked({ queueResync: true }, { none: true }), fenced: marked({ queueResync: true, fence: SJ.FENCE_VERSION }), silent: marked({}), unread: marked(null), notAcp: marked({ queueResync: true }, { backend: 'claude' }), notAcpToo: marked({ queueResync: true }, { backend: 'codex' }), terminal: marked({ queueResync: true }, { mode: 'terminal' }), gone: marked({}, { none: true }) };
    ok(JSON.stringify(V) === JSON.stringify({ older: 'true', olderToo: 'true', noFile: 'true', fenced: 'false', silent: 'false', unread: 'false', notAcp: 'false', notAcpToo: 'false', terminal: 'false', gone: 'none' }), `answersOf (PURE): only an ACP or Antigravity chat wrapper with no fence that says it states its queue, a file not there yet among them (${JSON.stringify(V)})`, V);
    const brT = read('src/server/boot-restore.js'), pipeRoad = cutIn(brT, 'function reopenPipeSession(sockFile, meta) {\n', '\n  }\n');
    ok(brT.includes('restoreBuf = answersOf(restoreBuf, { none, file: wrapperFiles.buf, caps: wrapperObs && wrapperObs.caps, backend: meta.backend, mode: sessionMode });') && brT.includes('fence = restoreFenceOf(rb0, cu) || restoreAnswerOf(rb0, cu);') && !pipeRoad.includes('restoreAnswerOf'), 'the restore marks the read and hands the gate its word on the dtach road; a daemon pipe re-opened keeps the release\'s road (by text)');
  }
} catch (e) { fail++; console.log('  ✗ threw: ' + ((e && e.stack) || e)); }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
