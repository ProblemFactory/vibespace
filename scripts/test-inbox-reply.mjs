#!/usr/bin/env node
// test-inbox-reply — the For-you inbox REPLY (docs/design-user-inbox-reply.md
// D1, chunk 1: the server core). The owner: "给inbox item一个回复按钮，我可以直接
// 回复某个inbox item，然后会自动变成消息发给这个agent" + "发给agent的消息得带有
// 对应的引用信息". Every leg drives the REAL modules:
//   §1 PURE compose/parse round trip (src/inbox-reply.js): the marker line, the
//      quote block, the 1500-char detail cut (and NO cut line when nothing was
//      cut), the options line, hostile strings verbatim (text, not HTML), CRLF
//      normalised, blank / too-long replies refused by code
//   §2 replyVerdict — the ONE availability ladder, over the five projections
//   §3 the store: `options` validation (each bad shape throws BY NAME), the
//      merge on a re-file, resolveByReply (open ⇒ done+reply, dismissed ⇒
//      resolvedBy kept + reply written, ONE broadcast), options-first order,
//      `vibespace-ask show` + the idempotent agent resolve
//   §4 the ROUTE over a fake express + the REAL createUserInputSender + the REAL
//      claude adapter + a recording session stub: exactly one frame whose user
//      text === composeReply(...), the item resolved only after a send, every
//      refusal by name with NOTHING written and the item still open; agent
//      tokens (vsst_/jbt_) refused 403
//   §5 the turn fact (src/server/turn-facts.js) + wiring pins: the ws
//      chat-input case is a thin caller of the ONE sender, the spend census
//      excuses the sender's file, server.js wires the route, the ws ctx and
//      the payload's `turn`
//   §6 NEGATIVE CONTROL: a patched copy of the route without its isAgentBearer
//      line lets a vsst_ token through (the §4 leg can go red)
//   §8 A REPLY TO A CONVERSATION THAT ENDED REOPENS IT (lane inbox-reply-dead-session, userW inc-mvfuzlom-nwav
//      2026-10-19: 「在 inbox 里面回复 session 的时候, 如果那个 session 已经挂了, 就回不了了.」):
//      §8a PURE reopenCreate = the page's resume road's create message field for field (+ a census of
//          session-lifecycle resumeSession's savedCfg reads and createMsg keys, so a new resume field reds here);
//          PURE replyBoxView = the box both surfaces draw (never disabled; the note; "Reopen and send"); zh/ja words
//      §8b the ROUTE with a reopen dep: dead ⇒ reopened + ONE frame on the reopened session === composeReply +
//          resolved + {reopened, sessionId, conversation}; a resume failure ⇒ 409 resume_failed with ITS reason,
//          nothing resolved; a reopen that throws ⇒ named; reopened but refused by the sender ⇒ its code +
//          reopened:true (the page opens it); live / terminal / an agent bearer never reopen; live byte-identical
//      §8c the ORCH reopener (src/server/inbox-reopen.js) over a recording create: the message, the headless
//          creator leaves the session's clients, a create error by name, resume-already-live ⇒ that session, ONE
//          create for two concurrent replies, a webui key / an undiscovered local conversation refused by name
//      §8d wiring pins (server.js, ws-handler's handleCreate, the route's spend comment) + RED CONTROL: the route
//          without its reopen line answers the pre-lane 409 no_live_session
//   §7 chunk 4 ("Mark all seen"): the store's setStatusMany (known changed,
//      unknown named, ONE onChange, an invalid status throws by name), the
//      snapshot's resolved tail keeping a whole batch, and POST
//      /api/user-todos/resolve-many (≤ 200, agent tokens 403, bad shapes by
//      code, ONE broadcast) registered BEFORE the /api/user-todos/:id route
//   §9 «Mark all read» on the notices (lane inbox-fyi-mark-all): the store's readNotices — open notices done in ONE
//      write + ONE broadcast (a census: N notices ⇒ 1), an ask refused by id, a read one left as it was (idempotent:
//      a repeat broadcasts nothing), the Undo (…/unread) bringing exactly those back AS THEY WERE (expiry + judgement
//      kept; one the expiry took meanwhile stays resolved); the two routes (agent tokens 403, bad ids, ≤ 1000)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';   // (mutant-copy.mjs imports scratch.mjs already — nothing new is loaded)
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, m, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const cleanup = [];
process.on('exit', () => { for (const f of cleanup) { try { fs.rmSync(f, { recursive: true, force: true }); } catch { } } });
const tmpdir = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-inbox-reply-')); cleanup.push(d); return d; };

const R = require(path.join(REPO, 'src/inbox-reply.js'));
// §5b's two `vibespace-ask` processes (each its own node) START HERE against a recording route running the store's own rule,
// and run beside the in-process sections; §5b reads what they did (lane artifacts-by-intent r6: the suite's wall by measure)
let spawned5b = null;
const CLI5B = (async () => {
  const http = require('node:http');
  const { execFile } = require('node:child_process');
  const bodies = [];
  const srv = http.createServer((req, res) => {
    let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => {
      const body = JSON.parse(b || '{}'); bodies.push(body);
      try { const options = R.normalizeOptions(body.add && body.add.options); res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ success: true, item: { id: 'ut-x', text: body.add.text, urgency: 'normal', options } })); }
      catch (e) { res.writeHead(400, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: e.message })); }
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  srv.unref(); // the children keep the process alive while they run; nothing else waits on this route
  const run = (args) => new Promise((resolve) => execFile(process.execPath, [path.join(REPO, 'data/bin/vibespace-ask'), ...args], { env: { ...process.env, VIBESPACE_API: `http://127.0.0.1:${srv.address().port}`, VIBESPACE_SESSION_TOKEN: 'vsst_test' }, timeout: 10000 }, (err, stdout, stderr) => resolve({ code: err ? err.code : 0, stdout, stderr })));
  const runs = Promise.all([run(['decide', '--options', ' Run now | Wait ']), run(['decide', '--options', 'Run now||Wait'])]);
  spawned5b();
  const [good, bad] = await runs;
  srv.close();
  return { good, bad, bodies };
})();
await new Promise((r) => { spawned5b = r; }); // both children spawned (the route bound first) before the in-process sections start
const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));

// ── §1 PURE compose / parse ────────────────────────────────────────────────
console.log('§1 composeReply / parseReply');
{
  const now = Date.parse('2026-09-23T06:14:00Z');
  const base = { id: 'ut-3f9a1c2b7d', text: 'Approve the migration plan before I continue', urgency: 'high', createdAt: Date.parse('2026-09-23T06:02:00Z') };
  const plain = R.composeReply({ ...base, detail: null }, 'yes, go', { now });
  const L = plain.split('\n');
  ok(L[0] === '[For you reply #ut-3f9a1c2b7d]' && verdictOf(R.REPLY_MARKER_RE.test(L[0])), 'line 1 is the verbatim marker `[For you reply #<id>]`', L[0]);
  ok(L[1] === '> filed 12 min ago (2026-09-23 06:02 UTC) · urgency high', 'quote line 1 = filed relative + absolute UTC · urgency', L[1]);
  ok(L[2] === '> Approve the migration plan before I continue' && L[3] === '' && L[4] === 'yes, go' && L.length === 5, 'no detail ⇒ text, one blank line, the reply — no detail: / cut line', L);
  ok(!/detail|cut at/.test(plain), 'no detail ⇒ neither `detail:` nor a cut line');

  const long = 'x'.repeat(1400) + '\n' + 'y'.repeat(586); // 1987 chars
  const cut = R.composeReply({ ...base, detail: long }, 'ok', { now });
  const p = R.parseReply(cut);
  const dStart = p.quote.indexOf('detail:\n') + 'detail:\n'.length;
  const quotedDetail = p.quote.slice(dStart, p.quote.indexOf('\n… (detail cut'));
  ok(long.length === 1987 && quotedDetail === long.slice(0, 1500), 'a 1987-char detail quotes exactly its first 1500 chars', quotedDetail.length);
  ok(verdictOf(cut.includes('> … (detail cut at 1500 of 1987 chars — `vibespace-ask show ut-3f9a1c2b7d` prints the whole item)')), 'the cut line names 1500 of 1987 and where the whole item is');
  const short = R.composeReply({ ...base, detail: 'short detail' }, 'ok', { now });
  ok(gateOf(short.includes('> detail:\n> short detail\n')) && !short.includes('cut at'), 'a detail under the cap is quoted whole with NO cut line');
  const exact = R.composeReply({ ...base, detail: 'z'.repeat(1500) }, 'ok', { now });
  ok(!exact.includes('cut at'), 'a detail of exactly 1500 chars is not "cut"');
  const cutOpts = R.parseReply(R.composeReply({ ...base, detail: long, options: ['run now', 'wait'] }, 'ok', { now }));
  const forged = typeof R.cutLine === 'function' ? R.parseReply(R.composeReply({ ...base, detail: 'abc\n' + R.cutLine(1500, 2000, 'ut-0000000000') }, 'ok', { now })) : { cutAt: 'no cutLine' };
  ok(p.cutAt === p.quote.indexOf('\n… (detail cut') && gateOf(p.quote.slice(0, p.cutAt).endsWith('\n' + 'y'.repeat(99))) && cutOpts.cutAt === cutOpts.quote.indexOf('\n… (detail cut') && R.parseReply(short).cutAt === -1 && R.parseReply(exact).cutAt === -1 && forged.cutAt === -1 && R.parseReply(plain).cutAt === -1,
    'parseReply reads the cut back (`cutAt` = where the cut detail ends — before an options line too); a whole detail, one of exactly the cap, or a cut line naming another item ⇒ -1 (lane artifacts-by-intent r5: the reader drops the token the cap cut)', { p: p.cutAt, cutOpts: cutOpts.cutAt, forged: forged.cutAt });
  // r6 (lane artifacts-by-intent U1): THE CUT MARK — ONE marker for every cap that may split a token: the store's `clip`
  // keeps cap − 1 chars + CUT_MARK (the kept length the cap), the reply's cut line opens with it; `uncut` drops the word run
  // each cut went through — before a mark that ends a line or the text, and at parseReply's `cutAt`
  const RT = require(path.join(REPO, 'src/inbox-reply-text.js'));
  const hasMark = typeof RT.clip === 'function' && typeof RT.uncut === 'function', L6 = 'a /p/pgabcdefghij';
  ok(gateOf(hasMark) && RT.CUT_MARK === '…' && RT.clip('x'.repeat(501), 500) === 'x'.repeat(499) + '…' && RT.clip('x'.repeat(500), 500) === 'x'.repeat(500) && verdictOf(R.cutLine(1500, 2000, 'ut-0000000000').startsWith(RT.CUT_MARK + ' (')),
    'clip: past the cap ⇒ cap − 1 chars + the mark (the kept length IS the cap); at the cap ⇒ whole, unmarked; the reply\'s cut line opens with the same mark');
  ok(gateOf(hasMark) && RT.uncut(L6 + '…') === 'a /p/…' && RT.uncut(L6 + '…\nnext') === 'a /p/…\nnext' && RT.uncut(L6 + '… more') === L6 + '… more' && RT.uncut(L6) === L6 && RT.uncut('x\n' + L6 + '\n> … (cut)', 2 + L6.length) === 'x\na /p/\n> … (cut)' && RT.uncut(null) === '',
    'uncut: the word run before a mark that ENDS the text or a line is dropped (a link cut there is no link); a mark inside a line drops nothing; `cutAt` drops the run before it; no cut ⇒ the text as it is');
  // r7 (T4): ONE surrogate-safe cut — an emoji at cap − 1 is dropped whole (never a lone high surrogate before the mark), one at
  // cap − 2 kept whole; r7 (T3): the same words across the upgrade (an older tree's plain slice vs the marked cut); r7 (T6): the
  // runs a cut went through are ONE rule (cutRuns) — uncut drops them, the tray's links read them
  const E = '\u{1F600}', r6clip = (x, cap) => (x.length > cap ? x.slice(0, cap - 1) + '…' : x), clipT = hasMark ? RT.clip : (x, cap) => x.slice(0, cap), loneHi = (t) => /[\ud800-\udbff](?![\udc00-\udfff])/.test(t);
  const at1 = 'x'.repeat(498) + E + 'tail', at2 = 'x'.repeat(497) + E + 'tail';
  ok(gateOf(hasMark) && RT.clip(at1, 500) === 'x'.repeat(498) + '…' && RT.clip(at2, 500) === 'x'.repeat(497) + E + '…' && !loneHi(RT.clip(at1, 500)) && !loneHi(RT.clip(at2, 500)),
    'r7 (T4) clip is surrogate-safe: an emoji at cap − 1 ⇒ dropped whole, the mark after 498 chars; at cap − 2 ⇒ kept whole before the mark');
  ok(verdictOf(loneHi(r6clip(at1, 500))), 'CONTROL r6\'s clip (cap − 1 units, no pair guard) ⇒ «x\\ud83d…», a lone high surrogate before the mark — RED');
  const sw = typeof RT.sameWords === 'function' ? RT.sameWords : (a, b) => a === b, D9 = 'L'.repeat(8999) + E;
  ok(gateOf(sw(clipT(D9, 8000), D9.slice(0, 8000), 8000)) && gateOf(sw(clipT('q'.repeat(9000), 8000), r6clip('q'.repeat(9000), 8000), 8000)) && gateOf(sw('same', 'same', 8000)) && !sw(clipT('q'.repeat(9000), 8000), 'r'.repeat(8000), 8000) && !sw('Hello…', 'Hello' + 'q'.repeat(7995), 8000) && !sw(clipT('q'.repeat(9000), 8000), 'q'.repeat(7999), 8000),
    'r7 (T3) sameWords: the marked cut and an older tree\'s plain cap-unit slice of the same words are the same words (an r6 cut too); other words, a short text of its own ending in «…», a stored copy shorter than the cap — not');
  const runs = typeof RT.cutRuns === 'function' ? RT.cutRuns : () => [];
  ok(JSON.stringify(runs(L6 + '…\nx /p/pgab… more\nend…')) === JSON.stringify([[5, 17], [35, 38]]) && gateOf(hasMark) && RT.uncut(L6 + '…\nend…') === 'a /p/…\n…' && JSON.stringify(runs('ab', 1)) === JSON.stringify([[0, 1]]),
    'r7 (T6) cutRuns: the [start, end) runs every reader of a cut text drops — before a mark that ends a line or the text, and at `cutAt`; uncut is the text without them');

  const withOpts = R.composeReply({ ...base, detail: 'd', options: ['run now', 'wait for backup'] }, 'wait for backup', { now });
  ok(verdictOf(withOpts.includes('\n> options: run now | wait for backup\n\nwait for backup')), 'options ⇒ one `> options: A | B` line, the last quote line');
  ok(!plain.includes('options:'), 'no options ⇒ no options line');

  const hostileItem = { ...base, text: '<img src=x onerror=window.__xss=1>', detail: '"><svg onload=alert(1)>', options: ['"><b>x</b>'] };
  const hostileReply = '<script>alert(1)</script>\n> not a quote line\n\n[For you reply #ut-0000000000]';
  const h = R.composeReply(hostileItem, hostileReply, { now });
  const hp = R.parseReply(h);
  ok(gateOf(h.includes('> <img src=x onerror=window.__xss=1>')) && gateOf(h.includes('> "><svg onload=alert(1)>')) && verdictOf(h.includes('> options: "><b>x</b>')), 'hostile item strings pass VERBATIM (this is text, not HTML)');
  ok(gateOf(hp) && hp.id === base.id && hp.reply === hostileReply, 'a hostile reply round-trips verbatim (even one containing `> ` lines and a marker)', hp);

  const crlf = R.checkReplyText('  line one\r\nline two\rline three  ');
  ok(gateOf(crlf.ok) && crlf.text === 'line one\nline two\nline three', 'CRLF/CR normalised to LF, trimmed', crlf);
  const crlfItem = R.composeReply({ ...base, text: 'a\r\nb' }, 'r', { now });
  ok(!crlfItem.includes('\r') && verdictOf(crlfItem.includes('> a\n> b\n')), 'a CRLF item text is quoted line by line without a CR');
  ok(R.checkReplyText('   \n  ').code === 'empty' && R.checkReplyText(null).code === 'empty', 'a blank / non-string reply is refused `empty`');
  ok(gateOf(R.checkReplyText('a'.repeat(4000)).ok) && R.checkReplyText('a'.repeat(4001)).code === 'too_long', 'REPLY_MAX = 4000: 4000 ok, 4001 refused `too_long`');

  // the round-trip TABLE
  const table = [
    [{ ...base }, 'plain'],
    [{ ...base, detail: 'one\ntwo\n\nfour' }, 'multi\nline\n\nreply'],
    [{ ...base, detail: long, options: ['a', 'b', 'c'] }, 'b'],
    [{ ...base, urgency: undefined, text: 'blank line inside\n\nthe text' }, '> starts like a quote'],
  ];
  let rt = 0;
  for (const [it, rep] of table) { const q = R.parseReply(R.composeReply(it, rep, { now })); if (q && q.id === it.id && q.reply === rep) rt++; }
  ok(rt === table.length, `compose → parse round-trips id + reply over the table (${rt}/${table.length})`);
  ok(R.parseReply('hello') === null && R.parseReply('[For you reply #nope]\n\nx') === null && R.parseReply(null) === null, 'parseReply is null for a text that is not an inbox reply');
  ok(R.composeReply(base, 'x', { now }).length < 6 * 1024 && R.composeReply({ ...base, detail: 'q'.repeat(2000), options: ['a'.repeat(40)] }, 'r'.repeat(4000), { now }).length < 6 * 1024, 'the whole message stays < 6 KB (far from the 64 KB frame-file gate)');
}

// ── §2 replyVerdict ────────────────────────────────────────────────────────
console.log('§2 replyVerdict');
{
  const item = { id: 'ut-aaaaaaaaaa', sessionKey: 'claude:sid', text: 'q' };
  const v = (session, it = item) => R.replyVerdict({ item: it, session });
  const noSess = v(null), term = v({ live: true, mode: 'terminal', remoteState: null }), unreach = v({ live: true, mode: 'chat', remoteState: 'unreachable' });
  const idle = v({ live: true, mode: 'chat', remoteState: null }), mid = v({ live: true, mode: 'chat', remoteState: null, turn: 'running' });
  ok(noSess.code === 'no_live_session' && noSess.why === 'This conversation has ended — sending reopens it with this reply as its first message' && R.REOPEN_CODES.length === 1 && R.REOPEN_CODES[0] === 'no_live_session', 'no session ⇒ no_live_session, its sentence says the send REOPENS it (REOPEN_CODES = [no_live_session])', noSess);
  ok(term.code === 'not_chat' && term.why === 'Terminal session — reply in its window', 'terminal ⇒ not_chat', term);
  ok(unreach.code === 'host_unreachable' && unreach.why === 'Host unreachable — reconnect, then reply', 'unreachable host ⇒ host_unreachable', unreach);
  ok(idle.ok === true && mid.ok === true, 'live idle ⇒ ok; live MID-TURN ⇒ ok too (the session queues it)');
  ok(v(idle, { ...item, sessionKey: 'accounts' }).code === 'no_session' && v(idle, { ...item, sessionKey: 'jobs' }).code === 'no_session' && v(idle, { ...item, jobId: 'j1' }).code === 'job_item', 'accounts/jobs keys ⇒ no_session; a job item ⇒ job_item (those two are HIDDEN, not disabled)');
  ok(gateOf(R.REPLY_HIDDEN_CODES.includes('no_session')) && gateOf(R.REPLY_HIDDEN_CODES.includes('job_item')) && gateOf(R.REPLY_HIDDEN_CODES.includes('card_item')) && gateOf(R.REPLY_HIDDEN_CODES.includes('exit_ask')) && R.REPLY_HIDDEN_CODES.length === 4, 'REPLY_HIDDEN_CODES = exactly the four no-surface codes');
  // lane S1 verify r2 (M1): a helper's permission ask is answered on ITS CARD — a typed reply
  // can never approve it (a control_response on stdin is the only answer), and it used to
  // resolve the item while the helper still waited
  const helperItem = { ...item, action: { type: 'helper-ask', requestId: '2e19e852-98d5-4094-be1b-5fc1ccc2a3c7', sessionId: 'sess-1' } };
  const liveChat = { live: true, mode: 'chat', remoteState: null };
  const c1 = v(liveChat, helperItem), c2 = v(null, helperItem), c3 = v({ ...liveChat, turn: 'running' }, helperItem);
  ok(c1.code === 'card_item' && c1.why === 'Answered on the conversation’s card — open the conversation to answer it' && c2.code === 'card_item' && c3.code === 'card_item', 'a helper-ask item ⇒ card_item on a live, a dead and a mid-turn session alike (the card is the surface, never a typed reply)', [c1, c2, c3]);
  ok(gateOf(R.REPLY_HIDDEN_CODES.includes('card_item')) && gateOf(R.CARD_ACTION_TYPES.includes('helper-ask')) && gateOf(R.CARD_ACTION_TYPES.includes('main-ask')) && R.CARD_ACTION_TYPES.length === 2, 'card_item is HIDDEN (no Reply button drawn) and helper-ask + main-ask (lane parked-ask-inbox: a conversation\'s own ask) are the card action kinds');
  ok(v(liveChat, { ...item, action: { type: 'open-window', winId: 'w1' } }).ok === true && v(liveChat, { ...item, action: null }).ok === true, 'an item with another action kind (or none) still replies');
  ok(v(liveChat, { ...item, jobId: 'j1', action: { type: 'helper-ask', requestId: 'r' } }).code === 'job_item', 'a job item stays job_item (the earlier rung wins)');
  // lane-pairing verify-r4 F5: an agent's "run this command on <machine>?" is answered by Allow / Deny on the item — a
  // typed reply resolved the item and an item leaving 'open' settles the ask as NOT allowed: "yes, allow it" DENIED it
  const exitItem = { ...item, action: { type: 'exit-run-ask', askId: 'a'.repeat(32), hostId: 'host-dial-mac', machine: 'mac', cmd: 'id' } };
  const e1 = v(liveChat, exitItem), e2 = v({ ...liveChat, turn: 'running' }, exitItem), e3 = v(null, exitItem);
  ok(e1.code === 'exit_ask' && e1.why === 'Answer it with Allow or Deny — a typed reply does not answer it' && e2.code === 'exit_ask' && e3.code === 'exit_ask', 'F5: an exit ask ⇒ exit_ask on a live, a mid-turn and a dead session alike (Allow / Deny is the answer, never a typed reply)', [e1, e2, e3]);
    ok(gateOf(R.REPLY_HIDDEN_CODES.includes('exit_ask')) && gateOf(R.ANSWER_ACTION_TYPES.includes('exit-run-ask')) && gateOf(R.ANSWER_ACTION_TYPES.includes('hub-act-ask')) && gateOf(R.ANSWER_ACTION_TYPES.includes('automation-ask')) && gateOf(R.ANSWER_ACTION_TYPES.includes('pool-cross-provider')) && gateOf(R.ANSWER_ACTION_TYPES.includes('vault-run-ask')) && gateOf(R.ANSWER_ACTION_TYPES.includes('vault-grant-ask')) && gateOf(R.ANSWER_ACTION_TYPES.includes('secret-request')) && gateOf(R.ANSWER_ACTION_TYPES.includes('channel-held-digest')) && gateOf(R.ANSWER_ACTION_TYPES.includes('vault-words-ask')) && gateOf(R.ANSWER_ACTION_TYPES.includes('vault-job-ask')) && gateOf(R.ANSWER_ACTION_TYPES.includes('team-ask')) && gateOf(R.ANSWER_ACTION_TYPES.includes('messages-waiting')) && gateOf(R.ANSWER_ACTION_TYPES.includes('channel-connect')) && gateOf(R.ANSWER_ACTION_TYPES.includes('job-secrets-retired')) && gateOf(R.ANSWER_ACTION_TYPES.includes('end-proposal')) && gateOf(R.ANSWER_ACTION_TYPES.includes('sign-in-ask')) && gateOf(R.ANSWER_ACTION_TYPES.includes('browser-hub-doubt')) && R.ANSWER_ACTION_TYPES.includes('no-sign-in') /* row B-bc56: no password is set, Set password… / Ask each browser for a code from now on */ && R.ANSWER_ACTION_TYPES.length === 28 && R.ANSWER_ACTION_TYPES.includes('team-pay-over') /* the money of a team for an account billed by use is over: Give more… / That is all / Where it went */ && R.ANSWER_ACTION_TYPES.includes('team-hold') /* piece 3 of spending: who was put off in a team, a press for each */ && R.ANSWER_ACTION_TYPES.includes('relogin-ask') /* .468: an account's row that asks whose its new sign-in is, its two answers */ && R.ANSWER_ACTION_TYPES.includes('urgent-unheard') /* row B-8c64: something urgent its conversation has not heard, its one door Open the conversation */ && R.ANSWER_ACTION_TYPES.includes('plugin-news') /* row B-44c1: a plugin has a new version, See what changed… / Skip this version */ && R.ANSWER_ACTION_TYPES.includes('terminal-waits') && R.ANSWER_ACTION_TYPES.includes('interactive-ask') /* row B-1c52: a terminal, and a conversation of the third mode, that wait for the person, each with its one door */ && R.ANSWER_ACTION_TYPES.includes('agent-update-failed') /* device-update unit 3 (form A): a machine's «could not update» item, its one button «Try once more» */ && R.ANSWER_ACTION_TYPES.includes('pool-terminal-move') && R.ANSWER_ACTION_TYPES.includes('pool-bound-move') /* B-4373 step 2 (lane bl-accounts, r13915): a member-bound pool's at-limit card (Allow once / Always for this pool / Deny); row B-456e U1 (lane bl-vault): the doubt's two declared buttons (It moved here / It is a copy); B-ca30 unit 2: the terminal notice's Move now…; B-1bdf unit 1 (lane bl-windows): the sign-in notice's three buttons (Allow once / Always for this conversation / Deny); B-ef1b: the retired job-secrets notice's two declared buttons; lane login-request-card piece 3b: the proposal card (Terminate selected / Keep all, Allow the ticked ones / Keep all as they are); lane queued-is-not-woke (Shape B): messages that have waited an hour — its one declared door, Open the conversation; lane bl-mail (B-8edd): a landed sign-in's one door, Finish connecting; design q-046: a held automation call; q-053 P0b: a pool's cross-provider card; lane vault-run-door: a held run; lane vault-manual-and-lock: an agent's request; lane wake-approve-card r6: a held digest's Deliver / Discard */, 'F5: exit_ask is HIDDEN (no Reply button, no option chips); the answer-by-buttons kinds are exit-run-ask and (lane hub-act-ask) a held hub act, (q-046) a held automation call, (q-053 P0b) a pool cross-provider card, (lane vault-run-door) a held vault run, (lane vault-manual-and-lock) an agent\'s request for a stored secret, (lane vault-paste-request) an agent\'s request for a secret the owner pastes, (lane vault-entry-description) an agent\'s proposal of an entry\'s words, (lane bl-mail) a landed sign-in\'s Finish connecting');
  const hubItem = { ...item, action: { type: 'hub-act-ask', askId: 'b'.repeat(32), hostId: 'host-dial-mac', machine: 'mac', kind: 'run' } };
  const door = v(liveChat, { ...item, action: { type: 'urgent-unheard', cid: 'c' } });   // row B-8c64
  ok(door.code === 'exit_ask' && door.why === R.REPLY_WHY.its_buttons && !/Allow or Deny/.test(door.why) && v(liveChat, { ...item, action: { type: 'terminal-waits' } }).why === door.why, 'a card whose buttons open something says that a typed reply does not answer it, and names no Allow or Deny, which it has not', door);
  ok(v(liveChat, hubItem).code === 'exit_ask' && v(null, hubItem).code === 'exit_ask', 'lane hub-act-ask: a held hub act\'s card is answered by its buttons too — a typed reply never answers it');
}

// ── §3 the store ──────────────────────────────────────────────────────────
console.log('§3 UserTodoManager: options, resolveByReply, order');
function mkStore() {
  const calls = [];
  const m = new UserTodoManager({ dataDir: tmpdir(), onChange: (t) => calls.push(t), expirySweepMs: 0 });
  return { m, calls };
}
{
  const { m } = mkStore();
  const bad = [
    [['a', 'b', 'c', 'd', 'e', 'f', 'g'], /at most 6/],
    [['x'.repeat(41)], /41 chars/],
    [['a', 7], /options\[1\] must be a string/],
    [['a', ' a '], /duplicates "a"/],
    [['   '], /options\[0\] is empty/],
    [['a|b'], /may not contain/],
    ['a|b', /must be an array/],
  ];
  let named = 0; const miss = [];
  for (const [opts, re] of bad) { try { m.add('claude:s', { origin: 'agent', text: 'q' + named + Math.random(), options: opts }); miss.push(JSON.stringify(opts) + ' accepted'); } catch (e) { if (re.test(e.message)) named++; else miss.push(e.message); } }
  ok(named === bad.length, `every bad options shape throws BY NAME (${named}/${bad.length})`, miss.join('; '));
  const a = m.add('claude:s', { origin: 'agent', text: 'decide', options: [' run now ', 'wait'] });
  ok(JSON.stringify(a.options) === '["run now","wait"]' && a.reply === null, 'labels trimmed and stored; a new item carries reply:null');
  m.add('claude:s', { origin: 'agent', text: 'decide' });
  ok(JSON.stringify(m.get(a.id).options) === '["run now","wait"]', 'a re-file WITHOUT options keeps the set');
  m.add('claude:s', { origin: 'agent', text: 'decide', options: ['later'] });
  ok(JSON.stringify(m.get(a.id).options) === '["later"]', 'a re-file WITH options replaces them');
  ok(m.add('claude:s', { origin: 'agent', text: 'no opts', options: [] }).options === null, 'an empty array = no options (null)');
  m.stop(); m.flush();
}
{
  const { m, calls } = mkStore();
  const it = m.add('claude:s', { origin: 'agent', text: 'open one' });
  const n0 = calls.length;
  const r = m.resolveByReply(it.id, 'my reply', 1234);
  ok(r.status === 'done' && r.resolvedBy === 'reply' && r.resolvedAt === 1234 && r.reply.text === 'my reply' && r.reply.at === 1234, 'resolveByReply on OPEN ⇒ done, resolvedBy reply, reply {text, at}', r);
  ok(calls.length === n0 + 1, 'ONE broadcast per resolveByReply', calls.length - n0);
  const d = m.add('claude:s', { origin: 'agent', text: 'dismissed one' });
  m.setStatus(d.id, 'dismissed', 'user');
  const n1 = calls.length;
  const r2 = m.resolveByReply(d.id, 'late reply', 99);
  ok(r2.status === 'dismissed' && r2.resolvedBy === 'user' && r2.reply.text === 'late reply', 'on a DISMISSED item ⇒ status + resolvedBy kept, the reply written', r2);
  ok(calls.length === n1 + 1, 'ONE broadcast for the resolved item too');
  ok(m.resolveByReply(it.id, 'x'.repeat(5000)).reply.text.length === 4000, 'a stored reply is capped at 4000');
  // row B-5418: both answers went into the conversation, so the record keeps both: two devices, or words that went out after the question was over
  const two = m.add('claude:s', { origin: 'agent', text: 'answered twice' });
  m.resolveByReply(two.id, 'the first', 10, { pictures: 2 }); const r3 = m.resolveByReply(two.id, 'the second', 20);
  ok(r3.reply.text === 'the second' && r3.reply.at === 20 && !('pictures' in r3.reply) && JSON.stringify(r3.reply.before) === JSON.stringify([{ text: 'the first', at: 10, pictures: 2 }]) && r3.resolvedAt === 10 && r3.resolvedBy === 'reply', 'a second answer ⇒ the last one stands where it did, the first before it with its pictures; how the item ended is as it was', r3.reply);
  for (let k = 3; k <= 9; k++) m.resolveByReply(two.id, `no. ${k}`, k * 10);
  const many = m.get(two.id).reply; ok(many.text === 'no. 9' && many.before.map((x) => x.text).join('|') === 'no. 5|no. 6|no. 7|no. 8' && many.before.every((x) => !('before' in x)), '…and of many the last five are kept, flat', many);
  {
    const IRF = 'src/inbox-reply.js', one = mutantCopies('inbox-reply-one-kept', REPO).load(IRF, anchored(read(IRF), "if (!prev || typeof prev !== 'object') return one;", 'return one;', 'the first answer is kept'), 'last-only', { ok });
    ok(one.keptReply({ text: 'the first', at: 1 }, { text: 'the second', at: 2 }).before === undefined && R.keptReply({ text: 'the first', at: 1 }, { text: 'the second', at: 2 }).before.length === 1, 'control: a copy that keeps the last answer alone loses the one another device gave (today\'s record)');
  }
  let threw = null; try { m.resolveByReply('ut-0000000000', 'x'); } catch (e) { threw = e.message; }
  ok(threw === 'item not found', 'unknown id throws');
  // the agent side after a reply
  ok(m.resolveByAgent('claude:s', it.id).id === it.id, "the agent's `resolve <id>` on a reply-resolved item is an idempotent no-op (no throw)");
  let other = null; try { m.resolveByAgent('claude:other', it.id); } catch (e) { other = e.message; }
  ok(verdictOf(/no open item/.test(other || '')), "…but never across sessions (another session's id still refuses)");
  ok(gateOf(m.getForSession(['claude:s'], it.id)?.reply?.text) && m.getForSession(['claude:other'], it.id) === null, '`show <id>` reads one item of the OWN session only, any status');
  // re-file after a reply clears it
  m.add('claude:s', { origin: 'agent', text: 'open one' });
  ok(m.get(it.id).status === 'open' && m.get(it.id).reply === null, 'a re-filed (reopened) ask drops the old reply');
  m.stop(); m.flush();
}
{
  const { m } = mkStore();
  const t0 = Date.now();
  const mk = (text, urgency, options, ageMs) => { const i = m.add('claude:s', { origin: 'agent', text, urgency, options }); i.createdAt = t0 - ageMs; return i; };
  mk('normal old', 'normal', null, 5000);
  mk('normal new', 'normal', null, 1000);
  mk('normal opts old', 'normal', ['a'], 9000);
  mk('high plain', 'high', null, 100);
  mk('high opts', 'high', ['x', 'y'], 20000);
  mk('low opts', 'low', ['z'], 0);
  const order = m.snapshot().open.map((i) => i.text);
  ok(JSON.stringify(order) === JSON.stringify(['high opts', 'high plain', 'normal opts old', 'normal new', 'normal old', 'low opts']), 'snapshot order = urgency, then options-first, then newest', order);
  m.stop(); m.flush();
}

// ── §4 the route over the REAL sender + the REAL claude adapter ──────────────
console.log('§4 POST /api/user-todos/:id/reply');
const { createUserInputSender } = require(path.join(REPO, 'src/server/user-input.js'));
const { createAdapterRegistry } = require(path.join(REPO, 'src/adapters/index.js'));
const adapterRegistry = createAdapterRegistry({});
const sessionStatusKey = (session, id) => { const bsid = session?.backendSessionId || session?.claudeSessionId; return bsid ? `${session.backend || 'claude'}:${bsid}` : `webui:${id}`; }; // server.js's, verbatim
function harness(routeFile = 'src/routes/user-todos-reply.js', { reopen = null, buffersDir = null } = {}) {
  const { registerUserTodoReplyRoutes } = require(path.isAbsolute(routeFile) ? routeFile : path.join(REPO, routeFile)); // a patched copy (§6) is an absolute path outside the checkout
  const routes = {};
  const app = { post: (p, h) => { routes['POST ' + p] = h; }, get: (p, h) => { routes['GET ' + p] = h; } };
  const activeSessions = new Map();
  const rec = { feed: [], bcast: [], recovered: [] };
  const sender = createUserInputSender({
    activeSessions, adapterRegistry, BUFFERS_DIR: buffersDir || tmpdir(), framesDir: tmpdir(),   // B-51dd §10: a big frame rides a file — never under the checkout's data/
    broadcastToSession: (s, id, m) => rec.bcast.push(m), feedLive: (s, m) => rec.feed.push(m),
    autoResume: { noteRecovered: (id, why) => rec.recovered.push([id, why]) },
    reattachLocalPty: () => { throw new Error('no heal expected'); }, ptyQuietSince: () => false, log: () => { },
  });
  const { m: userTodos, calls } = mkStore();
  const NOW = Date.parse('2026-09-23T07:00:00Z');
  const reopened = []; // §8: every reopen the route asked for
  registerUserTodoReplyRoutes(app, { userTodos, activeSessions, sendUserInput: sender.send, sessionStatusKey, now: () => NOW, ...(reopen ? { reopen: (item, o) => { reopened.push([item.id, o]); return reopen(item, o, { activeSessions, addSession }); } } : {}) });
  const handler = routes['POST /api/user-todos/:id/reply'];
  const call = (id, body, headers = {}) => callAsync(id, body, headers);   // B-0248 (lane bl-loop-b): the route answers after the disk (the list's persisted()) — awaited
  const callAsync = async (id, body, headers = {}) => { let status = 200, json = null; await handler({ params: { id }, body, headers }, { headersSent: false, status(c) { status = c; return this; }, json(j) { json = j; this.headersSent = true; return this; } }); return { status, json }; };
  const addSession = (id, over = {}) => { const wrote = []; const s = { backend: 'claude', mode: 'chat', pty: { write: (x) => wrote.push(x) }, _isStreaming: false, _remoteState: null, backendSessionId: 'sid-' + id, buffer: '', ...over }; activeSessions.set(id, s); return { s, wrote }; };
  return { call, callAsync, reopened, userTodos, calls, activeSessions, rec, addSession, NOW, handler, sender };
}
const userTextOf = (line) => { const f = JSON.parse(line); return f.message.content[0].text; };
{
  const H = harness();
  ok(typeof H.handler === 'function', 'the route registers POST /api/user-todos/:id/reply');
  const { s, wrote } = H.addSession('sess-1');
  const item = H.userTodos.add('claude:sid-sess-1', { origin: 'agent', text: 'Which branch?', detail: 'main or dev', options: ['main', 'dev'], urgency: 'high' });
  const n0 = H.calls.length;
  const r = await H.call(item.id, { text: 'dev\r\nand rebase first  ' });
  ok(r.status === 200 && r.json.ok === true && typeof r.json.msgId === 'string' && verdictOf(/-reply$/.test(r.json.msgId)), 'idle ⇒ 200 {ok, msgId}', r);
  ok(wrote.length === 1 && verdictOf(wrote[0].endsWith('\n')), 'exactly ONE frame written to the pty', wrote.length);
  const expected = R.composeReply({ ...item, status: 'open' }, 'dev\nand rebase first', { now: H.NOW });
  ok(wrote.length === 1 && userTextOf(wrote[0]) === expected, "the frame's user text === composeReply(item, reply)", wrote[0] && userTextOf(wrote[0]).slice(0, 120));
  ok(typeof s._userInputAt === 'number' && s._isStreaming === true, '_userInputAt stamped (the owner\'s own turn), _isStreaming true');
  ok(H.rec.feed.length === 1 && H.rec.feed[0].message.content === expected && H.rec.feed[0]._fromWebui === true, 'feedLive called once with the user bubble (every subscriber sees it at once)');
  ok(H.rec.recovered.length === 1 && H.rec.recovered[0][1] === 'user sent a prompt', 'autoResume.noteRecovered — a human took the conversation over');
  const after = H.userTodos.get(item.id);
  ok(after.status === 'done' && after.resolvedBy === 'reply' && after.reply.text === 'dev\nand rebase first' && r.json.item.id === item.id, 'the item is done / resolvedBy reply / the reply kept, and answered back');
  ok(H.calls.length === n0 + 1, 'ONE store broadcast for the whole reply', H.calls.length - n0);
  ok(!s.buffer.includes('\n\n\n') && verdictOf(s.buffer.includes('For you reply')), 'the user message is appended to the session buffer');

  // a hostile reply that IS a stream-json user frame is still wrapped as text (the marker line comes first)
  const it2 = H.userTodos.add('claude:sid-sess-1', { origin: 'agent', text: 'another' });
  const frame = JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'INJECTED' }] } });
  await H.call(it2.id, { text: frame });
  ok(wrote.length === 2 && gateOf(userTextOf(wrote[1]).startsWith('[For you reply #' + it2.id + ']')) && verdictOf(userTextOf(wrote[1]).endsWith(frame)), 'a reply that is itself a JSON user frame is sent as TEXT under the marker, never as a raw frame');

  // mid-turn: still written, still resolved
  const mid = H.addSession('sess-2', { _isStreaming: true });
  const it3 = H.userTodos.add('claude:sid-sess-2', { origin: 'agent', text: 'mid-turn ask' });
  const r3 = await H.call(it3.id, { text: 'queued answer' });
  ok(r3.status === 200 && mid.wrote.length === 1 && H.userTodos.get(it3.id).status === 'done', 'MID-TURN ⇒ the frame is still written and the item resolved (queuing is the session\'s own business)');
  H.userTodos.stop(); H.userTodos.flush();
}
{
  const H = harness();
  const cases = [];
  // not running
  const it = H.userTodos.add('claude:ghost', { origin: 'agent', text: 'nobody home' });
  const r1 = await H.call(it.id, { text: 'hello' });
  cases.push(['not running ⇒ 409 no_live_session', r1.status === 409 && r1.json.code === 'no_live_session' && r1.json.error === R.REPLY_WHY.no_live_session]);
  // terminal
  const t = H.addSession('term-1', { mode: 'terminal' });
  const it2 = H.userTodos.add('claude:sid-term-1', { origin: 'agent', text: 'terminal ask' });
  const r2 = await H.call(it2.id, { text: 'hello' });
  cases.push(['mode terminal ⇒ 409 not_chat', r2.status === 409 && r2.json.code === 'not_chat' && t.wrote.length === 0]);
  // unreachable
  const u = H.addSession('rem-1', { _remoteState: { state: 'unreachable' } });
  const it3 = H.userTodos.add('claude:sid-rem-1', { origin: 'agent', text: 'remote ask' });
  const r3 = await H.call(it3.id, { text: 'hello' });
  cases.push(['host unreachable ⇒ 409 host_unreachable', r3.status === 409 && r3.json.code === 'host_unreachable' && u.wrote.length === 0]);
  // the link's word at its age (B-437e, round 614): a program that is idle says nothing when its link stands again, so an old «reconnecting» is a link that stands
  const LINK = require(path.join(REPO, 'src/server/input-road.js')), RTE = 'src/routes/user-todos-reply.js';
  const linkSaid = async (K, id, age, state = 'reconnecting', more = {}) => { const c = K.addSession(id, { _remoteState: { state, attempts: 2, at: Date.now() - age, ...more } }), q = K.userTodos.add('claude:sid-' + id, { origin: 'agent', text: 'remote ask' }), a = await K.call(q.id, { text: 'hello' }); return `${a.status} ${a.json.code || 'ok'} ${c.wrote.length}`; };
  const OLD = LINK.LINK_WORD_MS + 1000, gone = '409 host_unreachable 0', said = [await linkSaid(H, 'rem-2', 0), await linkSaid(H, 'rem-3', OLD), await linkSaid(H, 'rem-4', OLD, 'may-run')].join(' | ');
  const anyAge = await linkSaid(harness(mutantCopies('inbox-reply-link', REPO).write(RTE, anchored(read(RTE), 'remoteState: linkDownWord(s),', 'remoteState: s._remoteState ? s._remoteState.state : null,', 'the link\'s word at any age'), 'link-any-age')), 'rem-5', OLD);
  cases.push([`the link's word: a young «reconnecting» refuses, an old one is a link that stands, a wrapper's last word stands at any age (${said})`, said === `${gone} | 200 ok 1 | ${gone}`]);
  cases.push([`RED (the word at any age): an idle conversation whose link dropped once takes no reply (${anyAge})`, anyAge === gone]);
  // a machine whose list holds its agent back (row B-0577): the reply is what starts that agent, so it goes through where the conversation's wrapper keeps the line till the way stands (its own word,
  // `holds`). One started before that word may hand it to a try that ends and takes it along: refused, and the question stays open
  const held = [await linkSaid(H, 'rem-6', 0, 'agent-held', { holds: true }), await linkSaid(H, 'rem-7', 0, 'agent-held'), await linkSaid(H, 'rem-8', 0, 'reconnecting', { holds: true })].join(' | '), lost = H.userTodos.snapshot().open.find((x) => x.sessionKey === 'claude:sid-rem-7');
  const IRF = 'src/inbox-reply.js', always = mutantCopies('inbox-reply-holds', REPO).load(IRF, anchored(read(IRF), "!(session.remoteState === 'agent-held' && session.linkHolds)", "session.remoteState !== 'agent-held'", 'whatever its wrapper does'), 'holds-unread').replyVerdict({ item: { id: 'x', text: 'q', sessionKey: 'claude:sid-x' }, session: { live: true, mode: 'chat', remoteState: 'agent-held' } });
  cases.push([`held back by its machine's list: sent where the wrapper keeps the line, refused with the question open where it says nothing of it (${held})`, held === `200 ok 1 | ${gone} | ${gone}` && !!lost && lost.status === 'open']);
  cases.push(['RED (whatever its wrapper does): the reply goes to one that may lose it', always.ok === true]);
  // agent tokens
  const live = H.addSession('live-1');
  const it4 = H.userTodos.add('claude:sid-live-1', { origin: 'agent', text: 'live ask' });
  const r4 = await H.call(it4.id, { text: 'as the owner' }, { authorization: 'Bearer vsst_abcdef' });
  const r5 = await H.call(it4.id, { text: 'as the owner' }, { authorization: 'Bearer jbt_abcdef' });
  cases.push(['Bearer vsst_ ⇒ 403 agent_forbidden', r4.status === 403 && r4.json.code === 'agent_forbidden']);
  cases.push(['Bearer jbt_ ⇒ 403 agent_forbidden', r5.status === 403 && r5.json.code === 'agent_forbidden']);
  cases.push(['…and nothing was written for either', live.wrote.length === 0]);
  const r6 = await H.call(it4.id, { text: 'a'.repeat(4001) });
  cases.push(['4001 chars ⇒ 400 too_long', r6.status === 400 && r6.json.code === 'too_long']);
  const r6b = await H.call(it4.id, { text: '  ' });
  cases.push(['blank ⇒ 400 empty', r6b.status === 400 && r6b.json.code === 'empty']);
  const r7 = await H.call('ut-0000000000', { text: 'x' });
  cases.push(['unknown id ⇒ 404 not_found', r7.status === 404 && r7.json.code === 'not_found']);
  const acc = H.userTodos.add('accounts', { origin: 'login', text: 'login expires', by: 'server' });
  const r8 = await H.call(acc.id, { text: 'x' });
  cases.push(['accounts-keyed item ⇒ 409 no_session', r8.status === 409 && r8.json.code === 'no_session']);
  const job = H.userTodos.add('claude:sid-live-1', { origin: 'jobs', i18n: { text: { key: '{name} needs your input', params: { name: 'job' } } }, jobId: 'job-1', jobFact: 'ask' });   // a jobs item files its words as structure (lane job-notify-user r3)
  const r9 = await H.call(job.id, { text: 'x' });
  cases.push(['jobId item ⇒ 409 job_item', r9.status === 409 && r9.json.code === 'job_item']);
  cases.push(['no refusal wrote a frame to the live session', live.wrote.length === 0]);
  cases.push(['no refused item was resolved', [it, it2, it3, it4, acc, job].every((x) => H.userTodos.get(x.id).status === 'open' && !H.userTodos.get(x.id).reply)]);
  // a webui:<id> keyed item (filed before the conversation id existed)
  const early = H.addSession('early-1', { backendSessionId: null });
  const it10 = H.userTodos.add('webui:early-1', { origin: 'agent', text: 'early ask' });
  const r10 = await H.call(it10.id, { text: 'answer' });
  cases.push(['a webui:<id> item reaches its session', r10.status === 200 && early.wrote.length === 1]);
  // the sender refused (poison guard) ⇒ nothing resolved, the code named
  const poison = H.addSession('poison-1');
  const it11 = H.userTodos.add('claude:sid-poison-1', { origin: 'agent', text: 'poison' });
  const adapter = adapterRegistry.get('claude'); const orig = adapter.formatChatInput;
  adapter.formatChatInput = () => { throw new Error('image message corrupted in transit'); };
  let r11; try { r11 = await H.call(it11.id, { text: 'x' }); } finally { adapter.formatChatInput = orig; }
  cases.push(['a sender refusal answers its code (input_rejected 400), nothing written, nothing resolved', r11.status === 400 && r11.json.code === 'input_rejected' && poison.wrote.length === 0 && H.userTodos.get(it11.id).status === 'open']);
  // pty.write throws ⇒ send_failed 500
  const broken = H.addSession('broken-1', { pty: { write: () => { throw new Error('EPIPE'); } } });
  const it12 = H.userTodos.add('claude:sid-broken-1', { origin: 'agent', text: 'broken' });
  const r12 = await H.call(it12.id, { text: 'x' });
  cases.push(['pty.write throwing ⇒ 500 send_failed, the item still open', r12.status === 500 && r12.json.code === 'send_failed' && /EPIPE/.test(r12.json.error) && H.userTodos.get(it12.id).status === 'open']);
  for (const [n, c] of cases) ok(verdictOf(c), n);
  void broken;
  H.userTodos.stop(); H.userTodos.flush();
}
{
  // the ws case's own contract through the SAME sender: no session / not chat are silent
  const activeSessions = new Map();
  const sender = createUserInputSender({ activeSessions, adapterRegistry, BUFFERS_DIR: tmpdir(), broadcastToSession: () => { }, feedLive: () => { }, autoResume: null, reattachLocalPty: () => { }, ptyQuietSince: () => false, log: () => { } });
  ok(sender.send('nope', 'x').code === 'no_session', 'sender: no session ⇒ code no_session');
  activeSessions.set('t', { backend: 'claude', mode: 'terminal', pty: { write: () => { } } });
  ok(sender.send('t', 'x').code === 'not_chat', 'sender: a terminal session ⇒ code not_chat');
  const bc = []; const s = { backend: 'claude', mode: 'chat', pty: { write: () => { } }, buffer: '', _interruptTimer: setTimeout(() => { }, 60000) };
  activeSessions.set('c', s);
  const sender2 = createUserInputSender({ activeSessions, adapterRegistry, BUFFERS_DIR: tmpdir(), broadcastToSession: (x, id, m) => bc.push(m), feedLive: () => { }, autoResume: null, reattachLocalPty: () => { }, ptyQuietSince: () => false, log: () => { } });
  const r = sender2.send('c', '/compact please', { msgId: 'm1' });
  ok(gateOf(r.ok) && r.msgId === 'm1' && s._interruptTimer === null && s._streamingKind === 'compacting' && bc[0]?.kind === 'compacting', 'sender keeps the case\'s behaviours: given msgId, interrupt timer cleared, the /compact label broadcast');
}

// ── §5 turn facts + wiring pins ─────────────────────────────────────────────
console.log('§5 turn facts + wiring');
{
  const { turnOf, turnDigest } = require(path.join(REPO, 'src/server/turn-facts.js'));
  ok(turnOf({ _isStreaming: true }) === 'running' && turnOf({ _isStreaming: false }) === 'idle' && turnOf({ _isStreaming: true, _turnState: 'requires_action' }) === 'waiting' && turnOf(null) === 'idle', 'turnOf: running / idle / waiting (requires_action wins)');
  const m = new Map([['b', { _isStreaming: true }], ['a', { _turnState: 'requires_action' }], ['c', {}], ['d', { _isStreaming: true, isTmuxView: true }]]);
  ok(turnDigest(m) === 'a:waiting,b:running', 'turnDigest = sorted non-idle `${id}:${turn}` (idle and tmux views excluded)', turnDigest(m));
  ok(turnDigest(new Map([['c', {}]])) === turnDigest(new Map()), 'an idle session appearing does not move the digest (the list\'s own broadcast announces it)');

  // the link's word, which grows old without a sound: the list is sent anew then too, or a box drawn for a link that is down stays shut on a quiet hub
  const { linkDigest, LINK_WORD_MS } = require(path.join(REPO, 'src/server/input-road.js')), linkOf = (state, age) => ({ _remoteState: { state, at: 1e12 - age } });
  const links = (age) => linkDigest(new Map([['q', linkOf('reconnecting', age)], ['e', linkOf('may-run', 1e9)], ['f', {}], ['g', { ...linkOf('reconnecting', 0), isTmuxView: true }]]), 1e12);
  ok(links(0) === 'e:may-run,q:reconnecting' && links(LINK_WORD_MS) === 'e:may-run', 'linkDigest: the links that are down, and it moves when a word grows old', { young: links(0), old: links(LINK_WORD_MS) });

  const ws = read('src/ws-handler.js');
  const cm = ws.match(/case 'chat-input': \{([\s\S]*?)\n {8}\}\n/);
  ok(!!cm && !/formatChatInput\s*\(/.test(cm[1]) && verdictOf(/sendUserInput\(data\.sessionId, data\.text/.test(cm[1])), "ws-handler's chat-input case spells no formatChatInput( and calls sendUserInput(", cm && cm[1].slice(0, 200));
  ok(!!cm && gateOf(/r\.code === 'input_rejected' \|\| r\.code === 'too_large'/.test(cm[1])) && verdictOf(/code: 'input-rejected'/.test(cm[1])), "…and maps ONLY input_rejected/too_large to the existing input-rejected frame");
  ok((ws.match(/formatChatInput\s*\(/g) || []).length === 0, 'ws-handler holds no formatChatInput at all any more');
  ok((read('src/server/user-input.js').match(/formatChatInput\s*\(/g) || []).length === 1, 'src/server/user-input.js holds exactly ONE formatChatInput');
  ok(!/formatChatInput\s*\(/.test(read('src/routes/user-todos-reply.js')) && !/deliverToConversation|authorizeSpend|spendGuard/.test(read('src/routes/user-todos-reply.js')), 'the route composes no frame and touches neither the ladder nor the authorizer');
  const sp = read('scripts/test-spend-paths.mjs');
  ok(gateOf(/\{ file: 'src\/server\/user-input\.js', prim: 'user-frame'/.test(sp)) && !/\{ file: 'src\/ws-handler\.js', prim: 'user-frame'/.test(sp), 'the spend ALLOW row names src/server/user-input.js#user-frame (re-pointed, not duplicated)');
  const srv = read('server.js');
  ok(gateOf(/createUserInputSender\(\{[^}]*\}\)\.send;/.test(srv)) && verdictOf(/registerUserTodoReplyRoutes\(app, \{ userTodos, activeSessions, sendUserInput, sessionStatusKey, reopen: \(item, o\) => inboxReopen\.reopen\(item, o\) \}\)/.test(srv)), 'server.js constructs the ONE sender and hands it to the reply route');
  ok(verdictOf(/registerWsHandler\(wss, \{[\s\S]*?\bsendUserInput,[\s\S]*?\n\}\);/.test(srv)), '…and to the ws handler through ctx');
  ok(verdictOf(/remoteState: s\._vaultWait \? 'vault-locked' : require\('\.\/src\/server\/input-road\.js'\)\.linkDownWord\(s\),/.test(srv)), 'the list its box is drawn from says the link by the same answer as the route');
  ok(gateOf(/turn: require\('\.\/src\/server\/team-approvals\.js'\)\.current\(\)\.turnFor\(s, require\('\.\/src\/server\/turn-facts\.js'\)\.turnOf\(s\)\)/.test(srv)) && gateOf(/turnDigest\(activeSessions\)/.test(srv)) && gateOf(/linkDigest\(activeSessions\)\}\|\$\{require\('\.\/src\/server\/terminal-says\.js'\)\.digest\(\)\}`, tell: broadcastActiveSessions/.test(srv)) && verdictOf(/setInterval\(one\.look, LOOK_MS\)\.unref\(\)/.test(read('src/server/list-told.js'))), 'the payload carries `turn`, re-broadcast by ONE unref\'d digest (when it is told: scripts/test-list-told.mjs)');
  const { SPEND_REASONS } = require(path.join(REPO, 'src/spend-authorizer.js'));
  ok(Array.isArray(SPEND_REASONS) ? !SPEND_REASONS.some((x) => /reply|inbox/.test(String(x))) : !Object.keys(SPEND_REASONS || {}).some((x) => /reply|inbox/.test(x)), 'no spend reason for a reply (a per-occurrence owner action is not an unattended turn)');
  const ag = read('src/agent-routes.js') + read('src/agent-routes/status.js'); // + the status / todos family (lane dc-seams-server)
  ok(gateOf(/options: add\.options == null \? null : add\.options/.test(ag)) && gateOf(ag.includes('[--options "A|B|C"]')) && verdictOf(ag.includes('`[For you reply #<id>]`')), 'agent route forwards add.options; the teaching block names --options and the reply shape');
  const cli = read('data/bin/vibespace-ask');
  ok(gateOf(/opt\('options'\)/.test(cli)) && gateOf(/split\('\|'\)/.test(cli)) && gateOf(/options: ' \+ i\.options\.join/.test(cli)) && verdictOf(/cmd === 'show'/.test(cli)), "vibespace-ask: --options split on '|', list prints options, a show verb");
  ok(verdictOf(/## Replies from the inbox/.test(read('docs/agent/ask-manual.md'))), 'the ask manual documents the reply shape');
}

// ── §5b the CLI's --options against a recording route running the STORE's own rule ──
// r1: the CLI dropped empty labels (`"A||B"` → [A, B], two chips, no error) while
// the store refuses the same string by name — two producers, one string, two answers.
console.log('§5b vibespace-ask --options: the CLI passes the labels as typed, the store names a bad one');
{
  const { good, bad, bodies } = await CLI5B; // started at the top (the two CLI processes ran beside the in-process sections)
  const bodyOf = (o) => bodies.find((b) => JSON.stringify(b?.add?.options) === o);
  ok(good.code === 0 && bodies.length === 2 && gateOf(bodyOf('["Run now","Wait"]')) && verdictOf(/options: Run now \| Wait/.test(good.stdout)), '"A|B" ⇒ two labels, trimmed, echoed', { good, bodies });
  ok(verdictOf(bodyOf('["Run now","","Wait"]')), '"A||B" reaches the route AS TYPED (the empty label is not silently dropped)', bodies);
  ok(bad.code === 1 && verdictOf(/options\[1\] is empty/.test(bad.stderr)), '…and the CLI exits 1 printing the store\'s refusal BY NAME', bad);
}

// ── §4b (lane S1 verify r2, M1) the route: a helper-ask item is refused by name — nothing written, nothing resolved ──
console.log('§4b POST /api/user-todos/:id/reply on a helper-ask item');
{
  const H = harness();
  const { wrote } = H.addSession('sess-h');
  const item = H.userTodos.add('claude:sid-sess-h', { origin: 'agent', kind: 'action', urgency: 'high', text: 'Helper “Fetch title of example.com” needs your approval to use WebFetch', action: { type: 'helper-ask', requestId: '2e19e852-98d5-4094-be1b-5fc1ccc2a3c7', sessionId: 'sess-h' } });
  const r = await H.call(item.id, { text: 'yes, allow it' });
  ok(r.status === 409 && r.json.code === 'card_item' && verdictOf(/conversation’s card/.test(r.json.error)), 'a typed reply to a helper-ask item ⇒ 409 card_item with the sentence', r);
  ok(wrote.length === 0 && H.rec.feed.length === 0, 'NOTHING was written to the pty and nothing fed (a typed line can never be a control_response)', wrote.length);
  ok(H.userTodos.get(item.id).status === 'open', 'the item stays OPEN — the pointer to the waiting card is kept', H.userTodos.get(item.id).status);
  H.userTodos.stop(); H.userTodos.flush();
}

// ── §4c (lane-pairing verify-r4 F5) the route: an exit ask is refused by name — nothing written, nothing resolved ──
console.log('§4c POST /api/user-todos/:id/reply on an exit ask (verify-r4 F5)');
{
  const H = harness();
  const { wrote } = H.addSession('sess-x');
  let settled = 0;
  H.userTodos.onStatus(() => { settled++; }); // exit-proxy's one-state hook: an item leaving 'open' settles the ask DENIED
  const item = H.userTodos.add('claude:sid-sess-x', { origin: 'machines', kind: 'action', urgency: 'high', text: 'Allow "ops" to run a command on mac?', detail: 'id', action: { type: 'exit-run-ask', askId: 'b'.repeat(32), hostId: 'host-dial-mac', machine: 'mac', cmd: 'id' } });
  const r = await H.call(item.id, { text: '可以，允许它运行 (yes, allow it)' });
  ok(r.status === 409 && r.json.code === 'exit_ask' && verdictOf(/Allow or Deny/.test(r.json.error)), 'F5: a typed reply to an exit ask ⇒ 409 exit_ask with the sentence (pre-fix: 200 — the item resolved and the ask was DENIED)', r);
  ok(wrote.length === 0 && H.rec.feed.length === 0, 'F5: nothing reached the agent (it was not a message to it)', wrote.length);
  ok(H.userTodos.get(item.id).status === 'open' && settled === 0, 'F5: the item stays OPEN — no status move, so the ask is NOT settled (Allow / Deny still answer it)', { status: H.userTodos.get(item.id).status, settled });
  H.userTodos.stop(); H.userTodos.flush();
}

// ── §6 NEGATIVE CONTROL ──────────────────────────────────────────────────────
console.log('§6 negative control');
{
  const rel = 'src/routes/user-todos-reply.js';
  const src = read(rel);
  const needle = "      if (isAgentBearer(req)) return fail(res, 'agent_forbidden',";
  ok(verdictOf(src.includes(needle)), 'control needle exists (a control that cannot be built proves nothing)');
  // the patched copy lives OUTSIDE the checkout (scripts/mutant-copy.mjs, test-architecture §51):
  // its relative requires still reach the real modules, its line numbers stay the original's
  const MUT = mutantCopies('inbox-reply', REPO);
  const mut = MUT.write(rel, src.split('\n').map((l) => (l.startsWith(needle) ? '' : l)).join('\n'), 'no-agent-bearer');
  for (const row of copiesCensus(MUT.files, MUT.dir, REPO, { label: '§6 ' })) ok(verdictOf(row.pass), row.name, row.detail);
  const H = harness(mut);
  const { wrote } = H.addSession('ctl-1');
  const it = H.userTodos.add('claude:sid-ctl-1', { origin: 'agent', text: 'control' });
  const r = await H.call(it.id, { text: 'speaking as the owner' }, { authorization: 'Bearer vsst_x' });
  ok(r.status === 200 && wrote.length === 1, 'without the isAgentBearer line a vsst_ token IS let through — the §4 leg can go red', r);
  H.userTodos.stop(); H.userTodos.flush();
}

// ── §6b negative control (M1): the PURE verdict without its card_item rung ──
console.log('§6b negative control: replyVerdict without the card_item rung');
{
  const rel = 'src/inbox-reply.js';
  const src = read(rel);
  const needle = "  if (it.action && typeof it.action === 'object' && CARD_ACTION_TYPES.includes(it.action.type) && cardReplyRefused()) return no('card_item');\n"; // lane S1 verify r3: the rung asks the ask table's `reply` row
  ok(verdictOf(src.includes(needle)), '§6b control needle exists');
  const MUT = mutantCopies('inbox-reply-card', REPO);
  const Mut = MUT.load(rel, src.replace(needle, ''), 'no-card-item');
  const helperItem = { id: 'ut-aaaaaaaaaa', sessionKey: 'claude:sid', text: 'q', action: { type: 'helper-ask', requestId: 'r1' } };
  const v = Mut.replyVerdict({ item: helperItem, session: { live: true, mode: 'chat', remoteState: null } });
  ok(v.ok === true, '§6b CONTROL: without the rung a helper-ask item is offered a typed reply (the F3 symptom: the item resolved, the helper still waiting) — the §2/§4b legs can go red', v);
  for (const row of copiesCensus(MUT.files, MUT.dir, REPO, { label: '§6b ' })) ok(verdictOf(row.pass), row.name, row.detail);
}

// ── §6c negative control (verify-r4 F5): the PURE verdict without its exit_ask rung ──
console.log('§6c negative control: replyVerdict without the exit_ask rung');
{
  const rel = 'src/inbox-reply.js';
  const src = read(rel);
  const needle = "  if (it.action && typeof it.action === 'object' && ANSWER_ACTION_TYPES.includes(it.action.type)) return no('exit_ask');\n";
  ok(verdictOf(src.includes(needle)), '§6c control needle exists');
  const MUT = mutantCopies('inbox-reply-exit', REPO);
  const Mut = MUT.load(rel, src.replace(needle, ''), 'no-exit-ask');
  const v = Mut.replyVerdict({ item: { id: 'ut-aaaaaaaaaa', sessionKey: 'claude:sid', text: 'q', action: { type: 'exit-run-ask', askId: 'c'.repeat(32) } }, session: { live: true, mode: 'chat', remoteState: null } });
  ok(v.ok === true, '§6c CONTROL: without the rung an exit ask is offered a typed reply (the F5 symptom: "yes" resolved the item and DENIED the command) — the §2/§4c legs go red', v);
  for (const row of copiesCensus(MUT.files, MUT.dir, REPO, { label: '§6c ' })) ok(verdictOf(row.pass), row.name, row.detail);
}

// ── §6d lane vault-job-approval (round w6tezed7d): a Background job's approval card carries its jobId (the Clear content cascade)
// and is answered by ITS OWN buttons — the answer rung comes before the job rung ──
console.log('§6d a Background job\'s approval card (jobId + vault-job-ask) ⇒ exit_ask, never job_item');
{
  const rel = 'src/inbox-reply.js';
  const src = read(rel);
  const card = { id: 'ut-bbbbbbbbbb', sessionKey: 'claude:sid', text: 'q', jobId: 'jb-0000aaaa', action: { type: 'vault-job-ask', askId: 'vj-' + '0'.repeat(16), jobId: 'jb-0000aaaa' } };
  const live = { live: true, mode: 'chat', remoteState: null };
  const r0 = R.replyVerdict({ item: card, session: live });
  ok(gateOf(R.ANSWER_ACTION_TYPES.includes('vault-job-ask')) && r0.code === 'exit_ask' && verdictOf(/Allow or Deny/.test(String(r0.why))), '§6d: a vault job card (jobId + vault-job-ask) ⇒ exit_ask «Answer it with Allow or Deny» — never «answer it in the job panel»', r0);
  const MUT = mutantCopies('inbox-reply-jobcard', REPO);
  const RUNG = "  if (it.action && typeof it.action === 'object' && ANSWER_ACTION_TYPES.includes(it.action.type)) return no('exit_ask');\n", JOBR = "  if (it.jobId) return no('job_item');\n";
  let Mut = null, why = null;
  try { Mut = MUT.load(rel, anchored(anchored(src, JOBR, '', 'the job rung lifted'), RUNG, JOBR + RUNG, 'the job rung above the answer rung'), 'job-rung-first'); } catch (e) { why = e.message; }
  const r1 = Mut ? Mut.replyVerdict({ item: card, session: live }) : null;
  ok(!!r1 && r1.code === 'job_item', '§6d CONTROL — the release\'s order (the job rung first): the card says job_item — RED on the copy', r1 || why);
  for (const row of copiesCensus(MUT.files, MUT.dir, REPO, { label: '§6d ' })) ok(verdictOf(row.pass), row.name, row.detail);
}

// ── §7 chunk 4: setStatusMany + POST /api/user-todos/resolve-many ─────────────
console.log('§7 setStatusMany + resolve-many (chunk 4: "Mark all seen")');
{
  const { m, calls } = mkStore();
  ok(typeof m.setStatusMany === 'function', 'the store has setStatusMany');
  const a = m.add('claude:s', { origin: 'agent', text: 'a' }), b = m.add('claude:s', { origin: 'agent', text: 'b' }), c = m.add('claude:s', { origin: 'agent', text: 'c' });
  m.setStatus(c.id, 'done', 'user');
  const n0 = calls.length;
  let r = null; try { r = m.setStatusMany([a.id, 'ut-nope000000', b.id, c.id, a.id], 'dismissed', 'user'); } catch (e) { r = { threw: e.message }; }
  ok(gateOf(r) && gateOf(Array.isArray(r.changed)) && r.changed.length === 3 && verdictOf([a.id, b.id, c.id].every((id) => r.changed.includes(id))), 'mixed ids ⇒ every KNOWN id changed (a duplicate counted once; an already-done id counts, changed to dismissed)', r);
  ok(gateOf(r) && gateOf(Array.isArray(r.unknown)) && r.unknown.length === 1 && r.unknown[0] === 'ut-nope000000', '…the unknown id is NAMED', r);
  ok(calls.length === n0 + 1, 'ONE onChange (one broadcast) for the whole batch', calls.length - n0);
  ok(verdictOf([a, b, c].every((x) => { const g = m.get(x.id); return g.status === 'dismissed' && g.resolvedBy === 'user' && typeof g.resolvedAt === 'number'; })), 'each is dismissed, resolvedBy user, stamped');
  let threw = null; try { m.setStatusMany([a.id], 'gone', 'user'); } catch (e) { threw = e.message; }
  ok(gateOf(threw) && verdictOf(/status must be one of open\/done\/dismissed/.test(threw)), 'an invalid status THROWS by name', threw);
  const n1 = calls.length;
  const r2 = m.setStatusMany(['ut-nope000001'], 'done', 'user');
  ok(r2.changed.length === 0 && r2.unknown.length === 1 && calls.length === n1, 'nothing known ⇒ nothing written, no broadcast');
  m.stop(); m.flush();
}
{
  // the snapshot keeps a batch it just resolved: an OPEN popup keeps a row in its
  // slot only while the snapshot still lists it (nextLayout drops the rest)
  const { m } = mkStore();
  const ids = Array.from({ length: 30 }, (_, k) => m.add('claude:flood-' + Math.floor(k / 15), { origin: 'agent', text: 'flood ' + k }).id);
  const old = m.add('claude:old', { origin: 'agent', text: 'resolved long ago' });
  m.setStatus(old.id, 'done', 'user');
  m.get(old.id).resolvedAt = Date.now() - 2 * 3600e3;
  for (let k = 0; k < 20; k++) { const x = m.add('claude:older', { origin: 'agent', text: 'older ' + k }); m.setStatus(x.id, 'done', 'user'); m.get(x.id).resolvedAt = Date.now() - 3 * 3600e3 - k; }
  m.setStatusMany(ids, 'dismissed', 'user');
  const snap = m.snapshot();
  ok(verdictOf(ids.every((id) => snap.resolved.some((i) => i.id === id))), 'after a 30-id batch the snapshot lists all 30 resolved items (not the old flat 15)', snap.resolved.length);
  ok(!snap.resolved.some((i) => i.id === old.id) && snap.resolved.length === 30, '…while an item resolved hours ago beyond the newest 15 is not carried', snap.resolved.length);
  const { RESOLVED_TAIL, RESOLVED_SNAPSHOT_MAX } = require(path.join(REPO, 'src/user-todos.js'));
  ok(RESOLVED_TAIL === 15 && RESOLVED_SNAPSHOT_MAX >= 200, 'the tail keeps its newest 15 and is capped (≥ one resolve-many batch)');
  m.stop(); m.flush();
}
{
  const R2 = require(path.join(REPO, 'src/routes/user-todos-reply.js'));
  ok(typeof R2.registerResolveManyRoute === 'function', 'the route file exports registerResolveManyRoute');
  const mk = () => {
    const routes = {};
    const app = { post: (p, h) => { routes['POST ' + p] = h; }, get: (p, h) => { routes['GET ' + p] = h; } };
    const { m, calls } = mkStore();
    if (R2.registerResolveManyRoute) R2.registerResolveManyRoute(app, { userTodos: m });
    const h = routes['POST /api/user-todos/resolve-many'];
    const call = async (body, headers = {}) => { let status = 200, json = null; if (h) await h({ params: {}, body, headers }, { headersSent: false, status(c) { status = c; return this; }, json(j) { json = j; this.headersSent = true; return this; } }); return { status, json }; };   // B-0248: awaited (the answer after the disk)
    return { m, calls, call, h };
  };
  const H = mk();
  ok(typeof H.h === 'function', 'it registers POST /api/user-todos/resolve-many');
  const ids = ['x', 'y', 'z'].map((t) => H.m.add('claude:s', { origin: 'agent', text: t }).id);
  H.m.setStatus(ids[2], 'done', 'user');
  const many = Array.from({ length: 201 }, (_, k) => 'ut-' + String(k).padStart(10, '0'));
  const r201 = await H.call({ ids: many, status: 'dismissed' });
  ok(r201.status === 400 && gateOf(r201.json) && r201.json.code === 'too_many', '201 ids ⇒ 400 too_many', r201);
  const n0 = H.calls.length;
  const rv = await H.call({ ids, status: 'dismissed' }, { authorization: 'Bearer vsst_abc' });
  const rj = await H.call({ ids, status: 'dismissed' }, { authorization: 'Bearer jbt_abc' });
  ok(rv.status === 403 && rv.json.code === 'agent_forbidden' && rj.status === 403 && rj.json.code === 'agent_forbidden', 'vsst_ / jbt_ ⇒ 403 agent_forbidden', [rv, rj]);
  ok(H.calls.length === n0 && verdictOf(ids.slice(0, 2).every((id) => H.m.get(id).status === 'open')), '…and nothing changed, nothing broadcast');
  const bad = [[{ ids: [], status: 'dismissed' }, 'bad_ids'], [{ ids: 'x', status: 'dismissed' }, 'bad_ids'], [{ ids: [7], status: 'dismissed' }, 'bad_ids'], [{ ids, status: 'open' }, 'bad_status'], [{ ids }, 'bad_status']];
  ok(verdictOf((await Promise.all(bad.map(async ([body, code]) => { const r = await H.call(body); return r.status === 400 && r.json.code === code; }))).every(Boolean)), 'empty / non-array / non-string ids ⇒ 400 bad_ids; a status other than dismissed|done (incl. a reopen) ⇒ 400 bad_status');
  const r3 = await H.call({ ids, status: 'dismissed' });
  ok(r3.status === 200 && gateOf(r3.json) && r3.json.ok === true && r3.json.changed === 3 && gateOf(Array.isArray(r3.json.unknown)) && r3.json.unknown.length === 0, 'a 3-id dismiss ⇒ {ok, changed:3, unknown:[]} (the already-done id counts as changed-to-dismissed)', r3);
  ok(H.calls.length === n0 + 1, 'ONE broadcast recorded', H.calls.length - n0);
  ok(verdictOf(ids.every((id) => H.m.get(id).status === 'dismissed' && H.m.get(id).resolvedBy === 'user')), 'every item dismissed by the user');
  const r4 = await H.call({ ids: [ids[0], 'ut-gone000000'], status: 'done' });
  ok(r4.status === 200 && r4.json.changed === 1 && r4.json.unknown[0] === 'ut-gone000000', 'a partial batch answers the unknown id by name', r4);
  H.m.stop(); H.m.flush();
  // WIRING: server.js registers it BEFORE the `/api/user-todos/:id` status route (Express matches in order — after it, `resolve-many` would be read as an item id)
  const srv = read('server.js');
  const iMany = srv.indexOf('registerResolveManyRoute(app, { userTodos })');
  const iId = srv.indexOf("app.post('/api/user-todos/:id', ");
  ok(iMany > 0 && iId > 0 && iMany < iId, 'server.js registers resolve-many BEFORE the /api/user-todos/:id route', { iMany, iId });
  const rsrc = read('src/routes/user-todos-reply.js');
  const body = (rsrc.match(/function registerResolveManyRoute[\s\S]*?\n\}\n/) || [''])[0];
  ok(gateOf(/if \(isAgentBearer\(req\)\) return fail\(403, 'agent_forbidden'/.test(body)) && gateOf(/userTodos\.setStatusMany\(/.test(body)) && verdictOf(/RESOLVE_MANY_MAX/.test(body)), 'the route refuses agent tokens first and writes through setStatusMany under the 200 cap');
}

// ── §8 A REPLY TO A CONVERSATION THAT ENDED REOPENS IT (lane inbox-reply-dead-session) ──────────────
console.log('§8a PURE reopenCreate — the page\'s own resume road, field for field');
const RO = require(path.join(REPO, 'src/inbox-reopen.js'));
{
  const cfg = { model: 'claude-opus-4', permission: 'plan', effort: 'high', outputStyle: 'Explanatory', worktree: true, autoResume: false, account: 'acct-1', modelLock: true, lockModel: 'claude-opus-4', poolPin: { memberId: 'm-1', at: 7, poolId: 'pool-a' } };
  const a = RO.reopenCreate({ key: 'claude:c-1', entry: { cwd: '/home/u/proj', name: 'disc name' }, cfg, defaults: { permission: 'default', extraArgs: '--verbose' }, name: 'My lane', taskId: 'T-1', reqId: 'reopen-x' });
  const want = { type: 'create', backend: 'claude', mode: 'chat', cwd: '/home/u/proj', sessionName: 'My lane', model: 'claude-opus-4', permissionMode: 'plan', effort: 'high', outputStyle: 'Explanatory', autoResume: false, extraArgs: '--verbose', worktree: true, spawnOriginHint: { model: 'chosen', effort: 'chosen' }, resume: true, resumeId: 'c-1', cols: 120, rows: 30, reqId: 'reopen-x', savedPicks: { permission: 'plan', effort: 'high', account: 'acct-1' }, taskId: 'T-1', accountId: 'acct-1', modelLock: true, lockModel: 'claude-opus-4', poolPin: { memberId: 'm-1', at: 7, poolId: 'pool-a' } };
  const clean = (o) => JSON.parse(JSON.stringify(o));
  ok(gateOf(a.ok) && JSON.stringify(clean(a.data)) === JSON.stringify(want), 'a config that states everything ⇒ the create the page sends: resume of c-1 in chat mode, the conversation\'s own model / permission / effort / style / account / lock / pool pin, the harness\'s extra args, its first Task Group', clean(a.data));
  ok(gateOf(a.conversation) && a.conversation.backend === 'claude' && a.conversation.backendSessionId === 'c-1' && a.conversation.cwd === '/home/u/proj' && a.conversation.hostId === null, '…and names the conversation it reopens (backend, id, cwd, no host)', a.conversation);
  const b = RO.reopenCreate({ key: 'codex:t-9', entry: { cwd: 'box: /srv/x', host: 'h-1' }, cfg: null, defaults: { permission: 'default' }, name: '' });
  ok(gateOf(b.ok) && b.data.backend === 'codex' && b.data.hostId === 'h-1' && b.data.cwd === '/srv/x' && b.data.model === undefined && b.data.effort === undefined && b.data.spawnOriginHint.model === 'harness' && b.data.permissionMode === 'default' && b.data.accountId === undefined && b.data.poolPin === undefined && b.data.sessionName === undefined,
    'no config ⇒ model / effort NOT sent (the server\'s continuity ladder reads the conversation\'s own), the instance permission default filled in, a merged record\'s "host: /path" cut to the path, the host carried', clean(b.data));
  const c = RO.reopenCreate({ key: 'claude:c-2', entry: { cwd: '/p' }, cfg: { permission: '' }, defaults: { permission: 'acceptEdits' } });
  ok(gateOf(c.ok) && c.data.permissionMode === undefined, 'a STATED empty permission beats the default (createSession: `permission !== undefined ? permission : default`, then `|| undefined`)', clean(c.data));
  const d = RO.reopenCreate({ key: 'claude:c-3', entry: null, item: { cwd: '/far', hostId: 'h-2' } });
  ok(gateOf(d.ok) && d.data.hostId === 'h-2' && d.data.cwd === '/far', 'not in this machine\'s discovery but the ask names its host ⇒ the remote resume on that host (the create judges the transcript there)', clean(d.data));
  const refusals = [
    [RO.reopenCreate({ key: 'webui:abc', entry: { cwd: '/p' } }), /filed before its conversation had an id/],
    [RO.reopenCreate({ key: 'claude:c-4', entry: null, item: { cwd: '/p' } }), /no transcript of this conversation was found on this machine/],
    [RO.reopenCreate({ key: 'claude:c-5', entry: { cwd: '' }, item: {} }), /folder this conversation ran in is not known/],
    [RO.reopenCreate({ key: 'accounts' }), /filed before its conversation had an id/],
  ];
  ok(verdictOf(refusals.every(([r, re]) => r.ok === false && re.test(r.why))), 'a webui: key, a LOCAL conversation discovery does not list (no transcript — never guessed), an unknown folder, a producer key ⇒ refused BY NAME', refusals.map(([r]) => r.why));
  // THE MIRROR CENSUS: the page's resume road reads these config fields and sends these keys — a new one reds HERE
  const life = read('src/lib/session-lifecycle.js');
  const resumeBody = (life.match(/\n  resumeSession\(sessionId, cwd, sessionName[\s\S]*?\n  \},\n/) || [''])[0];
  const cfgReads = [...new Set([...[...resumeBody.matchAll(/savedCfg\.(\w+)/g)].map((m) => m[1]), ...(/\bsavedMode\(savedCfg\)/.test(resumeBody) && /\bmodeBeneath\(savedCfg\)/.test(resumeBody) && /\bbyHandOf\(savedCfg\)/.test(resumeBody) ? ['permission', 'permissionByHand', 'plan'] : [])])].sort();
  ok(resumeBody.length > 1000 && JSON.stringify(cfgReads) === JSON.stringify([...RO.REOPEN_CFG_KEYS].sort()), `session-lifecycle resumeSession reads exactly REOPEN_CFG_KEYS from the conversation's config (${cfgReads.join(', ')})`, { cfgReads, REOPEN_CFG_KEYS: RO.REOPEN_CFG_KEYS });
  const createMsg = (life.match(/const createMsg = \{[\s\S]*?\n    \};/) || [''])[0];
  const sentKeys = Object.keys(a.data).filter((k) => k !== 'type');
  const notInClient = sentKeys.filter((k) => !new RegExp(`[{,\\s]${k}[:,]`).test(createMsg));
  ok(createMsg.length > 500 && notInClient.length === 0, `every key reopenCreate sends is a key of the page's createMsg (${sentKeys.length} keys)`, notInClient);
  const jumpSrc = read('src/lib/user-todos-actions.js');
  ok(verdictOf(/else if \(s\.status === 'stopped'\) (?:\{ )?app\.resumeSession\(s\.sessionId, s\.cwd, displayName\(s\), \{ backend: s\.backend, hostId: s\.hostId \|\| s\.host \|\| undefined \}\);/.test(jumpSrc)), 'the For-you\'s own "open the session" door is that resume (jump: resumeSession(id, cwd, name, {backend, hostId}) — no mode, no model: what reopenCreate mirrors)'); // (lane needs-card-tail: a block now — the resume, then the landing on the filing record)
}
console.log('§8a PURE replyBoxView — the box both surfaces draw, never disabled');
{
  const stopped = R.replyBoxView({ show: true, enabled: false, why: R.REPLY_WHY.no_live_session, code: 'no_live_session' });
  const live = R.replyBoxView({ show: true, enabled: true, why: '', code: null });
  const term = R.replyBoxView({ show: true, enabled: false, why: R.REPLY_WHY.not_chat, code: 'not_chat' });
  const failedRe = R.replyBoxView({ show: true, enabled: false, why: R.REPLY_WHY.no_live_session, code: 'no_live_session' }, { code: 'resume_failed', why: 'claude is not installed on this machine' });
  const failedSend = R.replyBoxView({ show: true, enabled: true, code: null }, { code: 'send_failed', why: 'EPIPE' });
  ok(gateOf(stopped.reopen) && stopped.note.key === R.REPLY_WHY.no_live_session && stopped.send === 'Reopen and send' && verdictOf(/Reopen the conversation/.test(stopped.sendTitle)), 'an ended conversation ⇒ reopen, the note says it ends + the send reopens it, the send reads "Reopen and send"', stopped);
  ok(!live.reopen && live.note === null && live.send === 'Reply' && live.sendTitle === 'Send reply (Enter) · newline (Shift+Enter)', 'a live chat ⇒ no note, "Reply" with its old title (the live box is unchanged)', live);
  ok(!term.reopen && term.note.key === R.REPLY_WHY.not_chat && term.send === 'Reply', 'a live terminal ⇒ its fact said in the note, nothing reopened (a send is answered by name)', term);
  ok(failedRe.note.key === 'Could not reopen the conversation: {why}' && failedRe.note.why === 'claude is not installed on this machine' && verdictOf(failedRe.reopen), 'a failed reopen ⇒ the note says it with the resume\'s own reason (never silent)', failedRe);
  ok(failedSend.note.key === 'Could not reply: {why}' && failedSend.note.why === 'EPIPE', 'any other refused send ⇒ "Could not reply: …" in the note', failedSend);
  ok(!Object.keys(stopped).some((k) => /disabled|enabled/i.test(k)), 'the box view has NO enabled/disabled field — nothing in it can grey a box out', Object.keys(stopped));
  // the words, en / zh / ja — the brief's own zh sentence and button
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const pair = (src, k) => { const m = src.match(new RegExp('\\n  ' + JSON.stringify(k).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ': ("(?:[^"\\\\]|\\\\.)*"),')); return m ? JSON.parse(m[1]) : null; };
  const WORDS = [R.REPLY_WHY.no_live_session, 'Reopen and send', 'Reopen the conversation and send this reply (Enter) · newline (Shift+Enter)', 'Reopen and send "{label}"', 'Reopened the conversation and sent your reply', 'Could not reopen the conversation: {why}', 'Could not open the conversation: {why}'];
  ok(pair(zh, R.REPLY_WHY.no_live_session) === '这个对话已结束；发送会重新打开它并把这条回复作为第一条消息' && pair(zh, 'Reopen and send') === '重新打开并发送', 'zh: 「这个对话已结束；发送会重新打开它并把这条回复作为第一条消息」 + 「重新打开并发送」 (the brief\'s words)', [pair(zh, R.REPLY_WHY.no_live_session), pair(zh, 'Reopen and send')]);
  ok(pair(ja, R.REPLY_WHY.no_live_session) === 'この会話は終了しています。送信すると会話を再開し、この返信を最初のメッセージとして送ります' && pair(ja, 'Reopen and send') === '再開して送信', 'ja: the note + 「再開して送信」', [pair(ja, R.REPLY_WHY.no_live_session), pair(ja, 'Reopen and send')]);
  ok(gateOf(WORDS.every((k) => pair(zh, k) && pair(ja, k))) && !zh.includes('Agent not running — open the session, then reply') && !ja.includes('Agent not running — open the session, then reply'), `every new word has zh + ja (${WORDS.length}); the retired "open the session, then reply" key is gone from both`, WORDS.filter((k) => !pair(zh, k) || !pair(ja, k)));
}
console.log('§8b the ROUTE with a reopen dep');
{
  // the fake reopen = what the ORCH answers: the conversation is live again under a NEW webui id
  const H = harness(undefined, { reopen: async (item, o, { addSession }) => { const id = 'reo-' + item.sessionKey.split(':')[1]; const { s, wrote } = addSession(id, { backendSessionId: item.sessionKey.split(':')[1] }); H8.made.push({ id, s, wrote }); return { ok: true, sessionId: id, conversation: { backend: 'claude', backendSessionId: item.sessionKey.split(':')[1], cwd: '/p', hostId: null, name: 'ended one' } }; } });
  const H8 = { made: [] };
  const dead = H.userTodos.add('claude:ended-1', { origin: 'agent', text: 'Ship it?', options: ['yes', 'no'], urgency: 'high' });
  const n0 = H.calls.length;
  const r = await H.callAsync(dead.id, { text: 'yes — ship after the tests' });
  const made = H8.made[0];
  ok(r.status === 200 && r.json.ok === true && r.json.reopened === true && r.json.sessionId === 'reo-ended-1' && gateOf(r.json.conversation) && r.json.conversation.backendSessionId === 'ended-1' && verdictOf(/-reply$/.test(r.json.msgId)), 'an ENDED conversation ⇒ 200 {ok, reopened:true, sessionId, conversation, msgId}', r.json);
  ok(H.reopened.length === 1 && H.reopened[0][0] === dead.id && gateOf(H.reopened[0][1]) && H.reopened[0][1].by === 'human:local', 'the route asked for ONE reopen of that item, naming who pressed (device-audit byOfReq)', H.reopened);
  ok(gateOf(made) && made.wrote.length === 1 && userTextOf(made.wrote[0]) === R.composeReply({ ...dead, status: 'open' }, 'yes — ship after the tests', { now: H.NOW }), 'the reply is the reopened session\'s FIRST input — exactly ONE frame, its text === composeReply(item, reply)', made && made.wrote.map((w) => userTextOf(w).slice(0, 80)));
  ok(gateOf(made) && typeof made.s._userInputAt === 'number' && !made.s._machineInputAt, '…typed as the PERSON\'s turn (_userInputAt — never the machine-turn mark)');
  const after = H.userTodos.get(dead.id);
  ok(after.status === 'done' && after.resolvedBy === 'reply' && after.reply.text === 'yes — ship after the tests' && r.json.item.id === dead.id && H.calls.length === n0 + 1, 'the item resolved by the reply (ONE store broadcast)', after);
  // a chip on an ended conversation = the same reopen (its label is the whole reply)
  const deadChip = H.userTodos.add('claude:ended-2', { origin: 'agent', text: 'Pick', options: ['left', 'right'] });
  const rc = await H.callAsync(deadChip.id, { text: 'right' });
  ok(rc.status === 200 && gateOf(rc.json.reopened) && gateOf(H8.made[1]) && H8.made[1].wrote.length === 1 && verdictOf(userTextOf(H8.made[1].wrote[0]).endsWith('\n\nright')), 'an option chip on an ended conversation reopens it the same way (the label is its first message)', rc.json);
  // live / terminal / agent bearer: never a reopen
  const nRe = H.reopened.length;
  const { wrote: lw } = H.addSession('live-8');
  const liveIt = H.userTodos.add('claude:sid-live-8', { origin: 'agent', text: 'live one' });
  const rl = await H.call(liveIt.id, { text: 'plain answer' });
  ok(rl.status === 200 && !rl.json.reopened && lw.length === 1 && H.reopened.length === nRe, 'a LIVE session with the reopen wired ⇒ the old path (no reopen asked, one frame, no `reopened`)', rl.json);
  const H0 = harness();
  const { wrote: lw0 } = H0.addSession('live-8');
  const liveIt0 = H0.userTodos.add('claude:sid-live-8', { origin: 'agent', text: 'live one' });
  await H0.call(liveIt0.id, { text: 'plain answer' });
  // ci-354-red (2026-10-25): the frame carries TWO per-call clock stamps — the item id and `webui_msg_id` (`Date.now()`-reply);
  // the two harnesses build their frames a millisecond apart often enough (2 of 6 runs under TZ=UTC here; 2 of 2 on the
  // master runner) that the byte-compare went red on the stamp alone. Both stamps are normalized; the frame's SHAPE and
  // TEXT are what this leg pins.
  const strip = (w) => { const f = JSON.parse(w); return JSON.stringify({ ...f, uuid: undefined, webui_msg_id: typeof f.webui_msg_id === 'string' ? f.webui_msg_id.replace(/^\d+/, 'TS') : f.webui_msg_id, message: { ...f.message, content: [{ ...f.message.content[0], text: f.message.content[0].text.replace(/#ut-\w+/, '#ID') }] } }); };
  ok(lw0.length === 1 && strip(lw0[0]) === strip(lw[0]), 'BYTE-IDENTICAL live path: the frame with the reopen wired === the frame without it (the item id aside)', [lw0[0] && strip(lw0[0]).slice(0, 160), lw[0] && strip(lw[0]).slice(0, 160)]);
  H0.userTodos.stop(); H0.userTodos.flush();
  H.addSession('term-8', { mode: 'terminal' });
  const termIt = H.userTodos.add('claude:sid-term-8', { origin: 'agent', text: 'terminal one' });
  const rt = await H.call(termIt.id, { text: 'x' });
  ok(rt.status === 409 && rt.json.code === 'not_chat' && H.reopened.length === nRe, 'a live TERMINAL ⇒ 409 not_chat, never a reopen (only no_live_session reopens)', rt.json);
  const deadB = H.userTodos.add('claude:ended-3', { origin: 'agent', text: 'agent tries' });
  const rb = await H.call(deadB.id, { text: 'as the owner' }, { authorization: 'Bearer vsst_zzz' });
  const rj = await H.call(deadB.id, { text: 'as the owner' }, { authorization: 'Bearer jbt_zzz' });
  ok(rb.status === 403 && rb.json.code === 'agent_forbidden' && rj.status === 403 && H.reopened.length === nRe && H.userTodos.get(deadB.id).status === 'open', 'an AGENT bearer (vsst_ / jbt_) on an ended conversation ⇒ 403, nothing reopened, nothing resolved', [rb.json, rj.json]);
  const bad = await H.callAsync(deadB.id, { text: '   ' });
  ok(bad.status === 400 && bad.json.code === 'empty' && H.reopened.length === nRe, 'a blank reply ⇒ 400 empty BEFORE any reopen (nothing started for nothing)', bad.json);
  H.userTodos.stop(); H.userTodos.flush();
}
{
  const failing = harness(undefined, { reopen: async () => ({ ok: false, why: 'claude is not installed on this machine (no "claude" on PATH — install it or set CLAUDE_CMD)' }) });
  const it = failing.userTodos.add('claude:ended-9', { origin: 'agent', text: 'q' });
  const r = await failing.callAsync(it.id, { text: 'answer' });
  ok(r.status === 409 && r.json.code === 'resume_failed' && r.json.error === 'claude is not installed on this machine (no "claude" on PATH — install it or set CLAUDE_CMD)' && failing.userTodos.get(it.id).status === 'open' && !failing.userTodos.get(it.id).reply, 'a resume that FAILS ⇒ 409 resume_failed with the resume\'s own reason, the item still open, no reply kept', r.json);
  failing.userTodos.stop(); failing.userTodos.flush();
  const throwing = harness(undefined, { reopen: async () => { throw new Error('spawn EACCES'); } });
  const it2 = throwing.userTodos.add('claude:ended-10', { origin: 'agent', text: 'q' });
  const r2 = await throwing.callAsync(it2.id, { text: 'answer' });
  ok(r2.status === 409 && r2.json.code === 'resume_failed' && gateOf(/spawn EACCES/.test(r2.json.error)) && throwing.userTodos.get(it2.id).status === 'open', 'a reopen that THROWS ⇒ 409 resume_failed naming the error', r2.json);
  throwing.userTodos.stop(); throwing.userTodos.flush();
  const H = harness(undefined, { reopen: async (item, o, { addSession }) => { addSession('reo-term', { mode: 'terminal' }); return { ok: true, sessionId: 'reo-term', conversation: { backend: 'claude', backendSessionId: 'ended-11' } }; } });
  const it3 = H.userTodos.add('claude:ended-11', { origin: 'agent', text: 'q' });
  const r3 = await H.callAsync(it3.id, { text: 'answer' });
  ok(r3.status === 409 && r3.json.code === 'not_chat' && r3.json.reopened === true && r3.json.sessionId === 'reo-term' && H.userTodos.get(it3.id).status === 'open', 'reopened but the SENDER refused ⇒ its code + reopened:true + sessionId (the page opens it), the item still open', r3.json);
  H.userTodos.stop(); H.userTodos.flush();
}
{
  // row B-fb3d (主开发 r16737 (2)): A REPLY TO A CONVERSATION WHOSE TERMINAL STILL RUNS ON A PAIRED MACHINE. The hub's create refuses the chat by name (its own legs: test-dial-terminal-back); here that very
  // refusal through the REAL reopen, the REAL route, the REAL list and the page's REAL send: the item stays open and unanswered, the words stay in the box, the sentence stands where the person pressed
  const no = require(path.join(REPO, 'src/spawn/dial-hold.js')).heldRuns({ id: 'dial-m1', name: 'desk', deviceId: 'dev-1' }, 'h-7'), OPS = require(path.join(REPO, 'src/server/conversation-ops.js')), active = new Map(); let asked = 0;
  const ops = OPS.forDeps({ handleCreate: async (ws, data) => { asked++; ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, ...no })); }, activeSessions: active });
  const road = require(path.join(REPO, 'src/server/inbox-reopen.js')).create({ getOpenConversation: () => (spec, by, o) => ops.openConversation(spec, by, o), activeSessions: active, discover: async () => ({ cwd: '/srv/u', host: 'dial-m1', name: 'x' }), keptOf: async () => null, log() { } });
  const H = harness(undefined, { reopen: (item, o) => road.reopen(item, o) }), item = H.userTodos.add('claude:ended-12', { origin: 'agent', text: 'Ship it?' }), WORDS = 'yes — ship after the tests\nand tell me when';
  const press = async (src) => {
    const i = src.indexOf('  const postReply = async ('), code = src.slice(i, src.indexOf('\n  };', i) + 5), drafts = new Map([[item.id, WORDS]]), failures = new Map(), said = [];
    const send = new Function('app', 'fetchJson', 'replyFailures', 'drafts', 'pictures', 'pressed', 'openReopened', 'dropSentPictures', 'refusedMoved', 'movedWords', 'pictureRefusalText', 'i18nParams', 't', 'showToast', `${code}\nreturn postReply;`)(
      {}, async (url, o) => (await H.callAsync(item.id, JSON.parse(o.body))).json, failures, drafts, new Map(), () => { }, () => { throw new Error('no window to open'); }, () => { }, () => { }, () => '', () => '', (x) => x.params, (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? p[k] : m)), (m) => said.push(m));
    const sent = await send(item.id, WORDS), now = H.userTodos.get(item.id);
    return { sent, box: drafts.get(item.id) || null, note: failures.get(item.id) || null, said, status: now.status, reply: now.reply || null };
  };
  const UA = read('src/lib/user-todos-actions.js'), r = await press(UA), red = await press(anchored(UA, "    replyFailures.set(id, { code: (r && r.code) || 'unreachable', why });\n", "    replyFailures.set(id, { code: (r && r.code) || 'unreachable', why }); drafts.delete(id);\n", 'the words dropped at a refusal'));
  ok(asked === 2 && r.sent === false && r.box === WORDS && r.status === 'open' && r.reply === null, 'A REPLY REFUSED BECAUSE THE TERMINAL STILL RUNS THERE: read back after the refusal, the words are in the box, every one; the item is open and unanswered', r);
  ok(r.note && r.note.code === 'resume_failed' && r.note.why === no.message && r.said.length === 1 && r.said[0].endsWith(no.message), '…and the sentence stands at the box it was pressed in, and once as a toast: where it runs, and the way back', { note: r.note, said: r.said });
  ok(red.sent === false && red.box === null, 'RED (the box emptied at a refusal, a copy of the page\'s send): the words are gone', red);
  H.userTodos.stop(); H.userTodos.flush();
}
console.log('§8c the ORCH reopener over a recording create');
{
  const IR = require(path.join(REPO, 'src/server/inbox-reopen.js'));
  const OPS = require(path.join(REPO, 'src/server/conversation-ops.js')); // int322: the reopen goes through THE conversation seam
  const mk = ({ answer = 'created', discovered = { cwd: '/home/u/proj', name: 'disc' }, us = {}, getHandle = true, delay = 0, located = null } = {}) => {
    const activeSessions = new Map();
    const creates = [];
    const handleCreate = async (ws, data, attached) => {
      creates.push({ ws, data, attached });
      if (delay) await new Promise((r) => setTimeout(r, delay));
      if (answer === 'throw') throw new Error('boom');
      if (answer === 'created') { const sess = { mode: 'chat', clients: new Map([[ws, { cols: data.cols, rows: data.rows }]]) }; activeSessions.set('w-new', sess); ws.send(JSON.stringify({ type: 'created', sessionId: 'w-new', name: 'Resumed name', reqId: data.reqId })); }
      else if (answer === 'already') { activeSessions.set('w-old', { mode: 'chat', clients: new Map() }); ws.send(JSON.stringify({ type: 'error', code: 'resume-already-live', existingId: 'w-old', reqId: data.reqId, message: 'already live' })); }
      else if (answer === 'error') ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, message: 'Account error: the account cannot serve' }));
    };
    const logs = [];
    const locates = [];
    const ops = OPS.forDeps({ handleCreate, activeSessions });
    const opens = [];
    const R2 = IR.create({ getOpenConversation: () => (getHandle ? (spec, by, o) => { opens.push({ spec, by, o }); return ops.openConversation(spec, by, o); } : null), activeSessions, discover: async (key) => (discovered ? { ...discovered, sessionKey: key } : null), readUserState: () => us,
      locate: (b, id, cwd) => { locates.push([b, id, cwd]); return located; },
      defaultsFor: (b) => ({ permission: b === 'claude' ? 'default' : '', extraArgs: '' }), taskFor: (key) => (key === 'claude:c-1' ? 'T-7' : null), log: (l) => logs.push(l) });
    return { R2, creates, activeSessions, logs, locates, opens };
  };
  const us = { sessionConfigs: { 'claude:c-1': { model: 'claude-opus-4', account: 'acct-9' } }, customNames: { 'c-1': 'Named by the owner' } };
  const A = mk({ us });
  const r = await A.R2.reopen({ id: 'ut-1', sessionKey: 'claude:c-1', sessionName: 'frozen' }, { by: 'human:me' });
  const sent = A.creates[0];
  ok(gateOf(r.ok) && r.sessionId === 'w-new' && A.creates.length === 1, 'reopen ⇒ ONE create through the handed create case ⇒ {ok, sessionId}', r);
  ok(gateOf(sent) && sent.data.resume === true && sent.data.resumeId === 'c-1' && sent.data.mode === 'chat' && sent.data.cwd === '/home/u/proj' && sent.data.model === 'claude-opus-4' && sent.data.accountId === 'acct-9' && sent.data.permissionMode === 'default' && sent.data.taskId === 'T-7' && sent.data.sessionName === 'Named by the owner' && verdictOf(/^reopen-/.test(sent.data.reqId)),
    'the create = the resume of c-1 with the conversation\'s user-state config, the owner\'s custom name (a legacy bare-id key), its Task Group, the harness default permission', sent && sent.data);
  ok(gateOf(sent) && sent.ws._headless === true && sent.ws._actBy === 'human:me' && sent.ws.readyState === 1 && sent.attached instanceof Set, 'the creator is a HEADLESS socket naming who pressed (its own attached set)', sent && { h: sent.ws._headless, by: sent.ws._actBy });
  ok(A.opens.length === 1 && A.opens[0].by.kind === 'human' && A.opens[0].by.actBy === 'human:me' && A.opens[0].o.ws === sent.ws && A.opens[0].o.attachedSessions === sent.attached && A.opens[0].spec === sent.data,
    'int322: the reopen goes through THE SEAM (conversation-ops openConversation, by: human, its creator socket) and the seam ran the create case with the very message and socket — byte-identical', A.opens[0] && A.opens[0].by);
  ok(!A.activeSessions.get('w-new').clients.has(sent.ws) && A.activeSessions.get('w-new').clients.size === 0, '…and it LEFT the session\'s clients the moment the create answered (the window the page opens attaches like any other)');
  ok(gateOf(r.conversation) && r.conversation.name === 'Resumed name' && r.conversation.backendSessionId === 'c-1' && r.conversation.cwd === '/home/u/proj', 'the answer names the conversation (the create\'s own name for it)', r.conversation);
  // B-87fd (主开发 r5961 (g)): a model handed to a reopen is honoured ONLY for the pool's restart (its one producer); the line names its asker
  { const G1 = mk({ us }), G2 = mk({ us });
    await G1.R2.reopen({ sessionKey: 'claude:c-1', model: 'deepseek-chat' }, { by: 'pool-restart' });
    await G2.R2.reopen({ sessionKey: 'claude:c-1', model: 'deepseek-chat' }, { by: 'human:me' });
    const g1 = G1.creates[0], g2 = G2.creates[0];
    ok(!!g1 && g1.data.model === 'deepseek-chat' && !!g1.data.spawnOriginHint && g1.data.spawnOriginHint.model === 'chosen' && !!g2 && g2.data.model === 'claude-opus-4'
      && gateOf(G1.logs.some((l) => /reopened as w-new for the pool's restart$/.test(l))) && verdictOf(G2.logs.some((l) => /reopened as w-new for a For-you reply$/.test(l))),
      '(B-87fd r5961 (g)) a model handed to a reopen is honoured only for the pool\'s restart — any other asker reopens on the conversation\'s own pick; the journal line names its real asker', { g1: g1 && g1.data.model, g2: g2 && g2.data.model, logs: [...G1.logs, ...G2.logs] }); }
  const E = mk({ answer: 'error' });
  const re = await E.R2.reopen({ sessionKey: 'claude:c-2' });
  ok(!re.ok && re.why === 'Account error: the account cannot serve' && verdictOf(E.logs.some((l) => /the resume failed — Account error/.test(l))), 'a create that answers an ERROR ⇒ {ok:false, why: its own words} (+ one journal line)', re);
  const L2 = mk({ answer: 'already' });
  const ra = await L2.R2.reopen({ sessionKey: 'claude:c-3' });
  ok(gateOf(ra.ok) && ra.sessionId === 'w-old' && ra.already === true, 'resume-already-live (a page resumed it a moment ago) ⇒ THAT session carries the reply', ra);
  const N = mk({ answer: 'none' });
  const rn = await N.R2.reopen({ sessionKey: 'claude:c-4' });
  ok(!rn.ok && verdictOf(/did not start/.test(rn.why)), 'a create that answered nothing ⇒ said ("did not start"), never a silent ok', rn);
  const T = mk({ answer: 'throw' });
  const rt = await T.R2.reopen({ sessionKey: 'claude:c-5' });
  ok(!rt.ok && verdictOf(/did not start: boom/.test(rt.why)), 'a create that THROWS ⇒ said with its message', rt);
  const S = mk({ delay: 1 }); // the create held in flight (reopen() sets its in-flight entry synchronously — the two presses share it whatever the hold; lane artifacts-by-intent r6: 30 ms → 1 ms of the suite's wall)
  const [p1, p2] = await Promise.all([S.R2.reopen({ sessionKey: 'claude:c-6' }), S.R2.reopen({ sessionKey: 'claude:c-6' })]);
  ok(S.creates.length === 1 && gateOf(p1.ok) && gateOf(p2.ok) && p1.sessionId === p2.sessionId && S.R2.inflightCount() === 0, 'two replies at once (a double press, a second device) ⇒ ONE create, both answered with the same session', { creates: S.creates.length });
  const W2 = mk();
  const rw = await W2.R2.reopen({ sessionKey: 'webui:abc' });
  const U = mk({ discovered: null });
  const ru = await U.R2.reopen({ sessionKey: 'claude:c-7', cwd: '/p' });
  const B = mk({ getHandle: false });
  const rbt = await B.R2.reopen({ sessionKey: 'claude:c-8' });
  ok(!rw.ok && gateOf(/before its conversation had an id/.test(rw.why)) && !ru.ok && gateOf(/no transcript/.test(ru.why)) && !rbt.ok && gateOf(/still booting/.test(rbt.why)) && W2.creates.length + U.creates.length + B.creates.length === 0, 'a webui key / a local conversation neither discovery nor the harness store knows / no create case yet ⇒ refused BY NAME, no create sent', [rw.why, ru.why, rbt.why]);
  ok(U.locates.length === 1 && U.locates[0][0] === 'claude' && U.locates[0][1] === 'c-7' && U.locates[0][2] === '/p', '…the harness store WAS asked first (backend, id, the ask\'s folder)', U.locates);
  const Lc = mk({ discovered: null, located: '/home/u/.claude/projects/-p/c-9.jsonl' });
  const rl = await Lc.R2.reopen({ sessionKey: 'claude:c-9', cwd: '/p' });
  ok(gateOf(rl.ok) && Lc.creates.length === 1 && Lc.creates[0].data.cwd === '/p' && Lc.creates[0].data.hostId === undefined && Lc.creates[0].data.resumeId === 'c-9', 'not discovered but the HARNESS STORE locates its transcript ⇒ resumed here, in the folder the ask was filed from', Lc.creates[0] && Lc.creates[0].data);
  const Rc = mk({ discovered: null, located: '/srv/vibespace/data/remote-jsonl/h-1/c-10.jsonl' });
  const rr = await Rc.R2.reopen({ sessionKey: 'claude:c-10', cwd: '/p' });
  ok(!rr.ok && gateOf(/no transcript/.test(rr.why)) && Rc.creates.length === 0, 'a REMOTE copy cached here is no evidence (it would resume another machine\'s conversation locally) ⇒ refused by name', rr);
  const Hc = mk({ discovered: null, located: '/never' });
  const rh = await Hc.R2.reopen({ sessionKey: 'claude:c-11', cwd: '/far', hostId: 'h-2' });
  ok(gateOf(rh.ok) && Hc.locates.length === 0 && Hc.creates[0].data.hostId === 'h-2' && Hc.creates[0].data.cwd === '/far', 'an ask filed from ANOTHER machine ⇒ resumed on that host (never located here)', Hc.creates[0] && Hc.creates[0].data);
}
console.log('§8d wiring pins + RED CONTROL');
{
  const srv = read('server.js'), wsh = read('src/ws-handler.js'), rsrc = read('src/routes/user-todos-reply.js');
  ok(gateOf(/const wsApi = registerWsHandler\(wss, \{/.test(srv)) && verdictOf(/\n  return \{ convOps \}; \/\/ [^\n]*\n\}\n/.test(wsh)), 'ws-handler hands its conversation seams back (return { convOps } — int322: never the raw create case) and server.js keeps them (wsApi)');
  ok(verdictOf(/const inboxReopen = require\('\.\/src\/server\/inbox-reopen\.js'\)\.create\(\{ getOpenConversation: \(\) => wsApi && wsApi\.convOps && wsApi\.convOps\.openConversation, activeSessions, readUserState: \(\) => persistenceRouter\.readUserStatePending\(\), discover: async \(key\) => require\('\.\/src\/routes\/sessions'\)\.sessionRow\(key\)/.test(srv)) /* B-891e: one row, asked of the sweep's worker */, 'server.js builds the reopener over the conversation seam (int322), user-state and the discovery sweep the sidebar lists');
  // (B-3dc8 U1 cure, r6423 MUST 2: the reopen road lifts the one-reply-at-a-time mark when its send ends — the pins restated with it;
  // B-3dc8 r6479 (b): it carries the route's «sent» mark, so a failure after the reopened send names no code — restated again)
  ok(verdictOf(/if \(!v\.ok && v\.code === 'no_live_session' && typeof reopen === 'function'\) \{ later = true; return Promise\.resolve\(reopenAndSend\(req, res, item, t\.text, frame, pics\.blocks\.length, sent\)\)\.finally\(\(\) => replying\.delete\(item\.id\)\); \}\n      if \(!v\.ok\) return fail\(res, v\.code, v\.why\);/.test(rsrc)), 'the route reopens ONLY on no_live_session, right before the refusal it replaces');
  ok(gateOf(/NOT AN UNATTENDED SPEND: this first turn is the PERSON's/.test(rsrc)) && (rsrc.match(/\bsendUserInput\s*\(/g) || []).length === 2, 'the reopened first turn is commented at its call as the PERSON\'s typed turn, and rides THE typing path (the file\'s 2 sendUserInput calls — the spend census\'s typed-send ALLOW row)');
  ok(!/formatChatInput|deliverToConversation|authorizeSpend|sendToSession/.test(read('src/server/inbox-reopen.js')) && !/formatChatInput|deliverToConversation|authorizeSpend|sendToSession|sendUserInput/.test(read('src/inbox-reopen.js')), 'the reopener sends nothing into a conversation (no frame, no ladder, no typing) — a resume bills no turn');
  // RED CONTROL: the route WITHOUT its reopen line = the pre-lane answer
  const rel = 'src/routes/user-todos-reply.js';
  const needle = "      if (!v.ok && v.code === 'no_live_session' && typeof reopen === 'function') { later = true; return Promise.resolve(reopenAndSend(req, res, item, t.text, frame, pics.blocks.length, sent)).finally(() => replying.delete(item.id)); }";   // B-51dd: the reopen carries the frame (its pictures) and their count
  ok(verdictOf(rsrc.includes(needle)), '§8d control needle exists');
  const MUT = mutantCopies('inbox-reply-reopen', REPO);
  const mut = MUT.write(rel, rsrc.split('\n').map((l) => (l === needle ? '' : l)).join('\n'), 'no-reopen');
  for (const row of copiesCensus(MUT.files, MUT.dir, REPO, { label: '§8d ' })) ok(verdictOf(row.pass), row.name, row.detail);
  const H = harness(mut, { reopen: async () => ({ ok: true, sessionId: 'never' }) });
  const it = H.userTodos.add('claude:ended-ctl', { origin: 'agent', text: 'control' });
  const r = await H.callAsync(it.id, { text: 'answer' });
  ok(r.status === 409 && r.json.code === 'no_live_session' && H.reopened.length === 0, 'RED CONTROL: without the reopen line an ended conversation\'s reply is the pre-lane 409 no_live_session — the §8b legs can go red', r.json);
  H.userTodos.stop(); H.userTodos.flush();
}

// ── §9 «MARK ALL READ» ON THE NOTICES (lane inbox-fyi-mark-all, the owner 2026-10-22: 「既然是仅供知晓还让我一个一个确认很弱智」) ──
// THE INVARIANT: what asks nothing is never confirmed one by one, and a bulk act is ONE write + ONE broadcast — the census
// below files N notices and counts the broadcasts the press causes (1), the Undo (1), a repeat (0)
console.log('§9 readNotices + POST /api/user-todos/notices/read-all · unread («Mark all read» and its Undo)');
{
  const { m, calls } = mkStore();
  ok(typeof m.readNotices === 'function', 'the store has readNotices');
  const N = 12;
  const notes = Array.from({ length: N }, (_, k) => m.add('accounts', { origin: 'spend', kind: 'notice', text: 'notice ' + k }));
  const timed = m.add('browser', { origin: 'browser', kind: 'notice', text: 'a notice with a window', expiresAt: Date.now() + 3600e3 });
  m.get(timed.id).judged = { v: 1, at: 1 };
  const ask = m.add('claude:s', { origin: 'agent', text: 'an ask, never a notice' });
  const seen = m.add('accounts', { origin: 'spend', kind: 'notice', text: 'read by hand before' });
  m.setStatus(seen.id, 'done', 'user');
  const seenAt = m.get(seen.id).resolvedAt;
  const heard = []; m.onStatus((it, o) => heard.push([it.id, o.status, o.by, !!o.batch]));
  const ids = [...notes.map((x) => x.id), timed.id, ask.id, seen.id, 'ut-nope00000a', notes[0].id];
  const n0 = calls.length;
  const r = m.readNotices ? m.readNotices(ids, true, 'user') : null;
  ok(gateOf(r) && r.changed.length === N + 1 && verdictOf([...notes, timed].every((x) => r.changed.includes(x.id))), `${N + 1} open notices (a duplicate id once) ⇒ every one changed`, r);
  ok(gateOf(r) && r.already.length === 1 && r.already[0] === seen.id && m.get(seen.id).resolvedAt === seenAt, '…a notice already read is left EXACTLY as it was (idempotent: its stamp untouched)', r && r.already);
  ok(gateOf(r) && r.refused.length === 1 && r.refused[0] === ask.id && m.get(ask.id).status === 'open', '…an ASK among the ids is refused by id and stays open (only what asks nothing is read in bulk)', r && r.refused);
  ok(gateOf(r) && r.unknown.length === 1 && r.unknown[0] === 'ut-nope00000a', '…an unknown id is named', r && r.unknown);
  ok(calls.length === n0 + 1, `THE CENSUS: ${N + 1} notices read ⇒ ONE broadcast (never one per item)`, calls.length - n0);
  ok(verdictOf([...notes, timed].every((x) => { const g = m.get(x.id); return g.status === 'done' && g.resolvedBy === 'user' && g.resolvedAt === m.get(notes[0].id).resolvedAt; })), 'each is done, by the user, under ONE stamp');
  ok(heard.length === N + 1 && verdictOf(heard.every(([, st, by, batch]) => st === 'done' && by === 'user' && batch)), 'the status listeners hear the press as a BATCH (a plugin whose ✓ applies something never acts on it)', heard.slice(0, 3));
  const snap = calls[calls.length - 1];
  ok(gateOf(snap) && !snap.open.some((i) => i.kind === 'notice') && verdictOf(snap.open.some((i) => i.id === ask.id)), 'the ONE broadcast carries no open notice (every count reads 0 from it) and the ask still open');
  const n1 = calls.length;
  const again = m.readNotices([...notes.map((x) => x.id), timed.id], true, 'user');
  ok(again.changed.length === 0 && again.already.length === N + 1 && calls.length === n1, 'pressed again ⇒ nothing changed, NO broadcast (idempotent)', { again, b: calls.length - n1 });
  // THE UNDO: exactly the ids the press read come back open AS THEY WERE (the expiry and the judgement kept — a hand
  // reopen clears both); one another door resolved in the meantime stays resolved
  m.get(notes[5].id).resolvedBy = 'expired'; // the expiry sweep took it during the 5 s
  const n2 = calls.length; heard.length = 0;
  const u = m.readNotices(r.changed, false, 'user');
  ok(u.changed.length === N && !u.changed.includes(notes[5].id) && verdictOf(u.already.includes(notes[5].id)), 'Undo ⇒ the read notices back open; the one the expiry took meanwhile stays resolved', u);
  ok(calls.length === n2 + 1, 'THE CENSUS: the Undo is ONE broadcast too', calls.length - n2);
  const t2 = m.get(timed.id);
  ok(t2.status === 'open' && t2.resolvedAt === null && t2.resolvedBy === null && typeof t2.expiresAt === 'number' && gateOf(t2.judged) && t2.judged.v === 1, '…back AS IT WAS: open, no resolution stamp, its expiry and judgement kept', t2);
  ok(heard.length === N && verdictOf(heard.every(([, st, , batch]) => st === 'open' && batch)), '…and the listeners hear the reopen (a batch)', heard.length);
  const n3 = calls.length;
  const u2 = m.readNotices([notes[0].id, ask.id, seen.id], false, 'user');
  ok(u2.changed.length === 1 && u2.changed[0] === seen.id && u2.refused[0] === ask.id && u2.already[0] === notes[0].id && calls.length === n3 + 1, 'unread is notice-only too (an ask refused, an open notice already); a notice read by the user is reopened', u2);
  m.stop(); m.flush();
}
{
  const R2 = require(path.join(REPO, 'src/routes/user-todos-reply.js'));
  const routes = {};
  const app = { post: (p, h) => { routes['POST ' + p] = h; }, get: (p, h) => { routes['GET ' + p] = h; } };
  const { m, calls } = mkStore();
  R2.registerResolveManyRoute(app, { userTodos: m });
  const call = async (door, body, headers = {}) => { const h = routes['POST /api/user-todos/notices/' + door]; let status = 200, json = null; if (h) await h({ params: {}, body, headers }, { headersSent: false, status(c) { status = c; return this; }, json(j) { json = j; this.headersSent = true; return this; } }); return { status, json }; };   // B-0248: awaited (the answer after the disk)
  ok(typeof routes['POST /api/user-todos/notices/read-all'] === 'function' && typeof routes['POST /api/user-todos/notices/unread'] === 'function', 'it registers POST /api/user-todos/notices/read-all and …/unread (beside resolve-many)');
  ok(R2.NOTICES_READ_MAX === 1000, 'the cap is the ledger\'s own (1000): every notice the store can hold goes in ONE request');
  const notes = Array.from({ length: 7 }, (_, k) => m.add('accounts', { origin: 'spend', kind: 'notice', text: 'route notice ' + k }).id);
  const ask = m.add('claude:s', { origin: 'agent', text: 'route ask' }).id;
  const n0 = calls.length;
  const rv = await call('read-all', { ids: notes }, { authorization: 'Bearer vsst_abc' });
  const rj = await call('unread', { ids: notes }, { authorization: 'Bearer jbt_abc' });
  ok(rv.status === 403 && rv.json.code === 'agent_forbidden' && rj.status === 403 && rj.json.code === 'agent_forbidden' && calls.length === n0 && verdictOf(notes.every((id) => m.get(id).status === 'open')), 'vsst_ / jbt_ ⇒ 403 agent_forbidden, nothing changed, nothing broadcast', [rv, rj]);
  const bad = [{ ids: [] }, { ids: 'x' }, { ids: [7] }, {}, { ids: [''] }];
  ok(verdictOf((await Promise.all(bad.map(async (b) => { const r = await call('read-all', b); return r.status === 400 && r.json.code === 'bad_ids'; }))).every(Boolean)), 'empty / non-array / non-string ids ⇒ 400 bad_ids');
  const r1001 = await call('read-all', { ids: Array.from({ length: 1001 }, (_, k) => 'ut-' + String(k).padStart(10, '0')) });
  ok(r1001.status === 400 && r1001.json.code === 'too_many' && calls.length === n0, '1001 ids ⇒ 400 too_many, nothing written', r1001);
  const r = await call('read-all', { ids: [...notes, ask] });
  ok(r.status === 200 && r.json.ok === true && JSON.stringify(r.json.changed) === JSON.stringify(notes) && r.json.already === 0 && r.json.refused[0] === ask && r.json.unknown.length === 0, '7 notices + an ask ⇒ {ok, changed:[the 7], already:0, refused:[the ask], unknown:[]}', r.json);
  ok(calls.length === n0 + 1, 'THE CENSUS over the route: 7 notices ⇒ ONE broadcast', calls.length - n0);
  const r2 = await call('read-all', { ids: notes });
  ok(r2.status === 200 && r2.json.changed.length === 0 && r2.json.already === 7 && calls.length === n0 + 1, 'the same press again ⇒ 200, nothing changed, no broadcast (idempotent)', r2.json);
  const u = await call('unread', { ids: r.json.changed });
  ok(u.status === 200 && u.json.changed.length === 7 && gateOf(notes.every((id) => m.get(id).status === 'open')) && calls.length === n0 + 2, 'the Undo with the answer\'s ids ⇒ the 7 back open in ONE broadcast', u.json);
  m.stop(); m.flush();
  const rsrc = read('src/routes/user-todos-reply.js');
  const body = (rsrc.match(/function registerResolveManyRoute[\s\S]*?\n\}\n/) || [''])[0];
  ok(gateOf(/const noticesDoor = \(read\) => \(req, res\) => \{\n {4}const fail[^\n]*\n {4}try \{\n {6}if \(isAgentBearer\(req\)\) return fail\(403, 'agent_forbidden'/.test(body)) && gateOf(/userTodos\.readNotices\(ids, read, 'user', \{ shown: shownMapOf\(req\.body && req\.body\.shown\) \}\)/.test(body))
    && gateOf(/app\.post\('\/api\/user-todos\/notices\/read-all', noticesDoor\(true\)\);/.test(body)) && verdictOf(/app\.post\('\/api\/user-todos\/notices\/unread', noticesDoor\(false\)\);/.test(body)), 'wiring: both doors refuse an agent token FIRST and write through the store\'s ONE readNotices');
}

// ── §10 A REPLY TAKES A PICTURE (B-51dd — the owner, answering an ask that wanted a screenshot: the reply box could not send one) ──
// THE LAW: a reply's pictures are judged by THE picture rule (src/image-attach-rule.js — the chat composer's) AGAIN at the route,
// typed by their BYTES, and ride the composer's own frame (image blocks, then the quoted text) down THE typing path — the
// reopen road too; one refused picture refuses the whole reply by name with nothing sent; a picture alone is a reply; no count cap
console.log('§10 POST /api/user-todos/:id/reply with pictures (B-51dd)');
{
  const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 1]);
  const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  const HEIC = Buffer.from([0, 0, 0, 0x18, ...Buffer.from('ftypheic'), 0, 0, 0, 0, ...Buffer.from('mif1heic')]);
  const pic = (buf, name, mediaType = 'image/png') => ({ base64: buf.toString('base64'), mediaType, name });
  const frameOf = (line) => JSON.parse(line).message.content;
  const H = harness();
  const { wrote } = H.addSession('pic-1');
  const it = H.userTodos.add('claude:sid-pic-1', { origin: 'agent', text: 'Send me a screenshot of the error', urgency: 'high' });
  const r = await H.call(it.id, { text: 'here it is', images: [pic(JPEG, 'shot.png', 'image/png'), pic(PNG, 'second.png')] });
  const c = wrote[0] ? frameOf(wrote[0]) : [];
  ok(r.status === 200 && r.json.ok === true && wrote.length === 1, 'a reply with two pictures ⇒ 200, ONE frame', r.json);
  ok(c.length === 3 && c[0].type === 'image' && c[0].source.type === 'base64' && c[0].source.media_type === 'image/jpeg' && c[0].source.data === JPEG.toString('base64') && c[1].source.media_type === 'image/png',
    'the frame = the composer\'s image blocks, each typed by its BYTES (the JPEG the page called image/png is image/jpeg)', c.map((b) => b.type + ':' + (b.source ? b.source.media_type : '')));
  ok(gateOf(c[2]) && c[2].type === 'text' && c[2].text === R.composeReply({ ...it, status: 'open' }, 'here it is', { now: H.NOW }), '…then the quoted reply text — composeReply, exactly as a text reply', c[2] && c[2].text.slice(0, 80));
  ok(H.userTodos.get(it.id).status === 'done' && H.userTodos.get(it.id).reply.text === 'here it is' && H.userTodos.get(it.id).reply.pictures === 2, 'the item resolved by the reply, its text kept AND how many pictures it carried (reply.pictures = 2)');
  const alone = H.userTodos.add('claude:sid-pic-1', { origin: 'agent', text: 'Just the screenshot' });
  const ra = await H.call(alone.id, { text: '   ', images: [pic(PNG, 'only.png')] });
  const ca = wrote[1] ? frameOf(wrote[1]) : [];
  ok(ra.status === 200 && ca.length === 2 && ca[0].type === 'image' && ca[1].text === R.composeReply({ ...alone, status: 'open' }, '', { now: H.NOW }) && H.userTodos.get(alone.id).status === 'done' && H.userTodos.get(alone.id).reply.pictures === 1,
    'a picture ALONE is a reply (no text needed): the image, then the quote; the item keeps reply.pictures = 1 (it reads as answered)', ra.json);
  {
    // the item's readers count a picture alone as the answer: the settled stamp and the attention row's `answered`
    const FA = require(path.join(REPO, 'src/foryou-actions.js')), AM = require(path.join(REPO, 'src/attention-model.js'));
    const done = H.userTodos.get(alone.id), bare = { ...done, reply: { text: '', at: done.reply.at } };
    ok(FA.settledWords(done, (k) => k) === 'you replied' && FA.settledWords(bare, (k) => k) !== 'you replied' && AM.rowOf(done).answered === true && AM.rowOf(bare).answered === false,
      'a picture-only reply reads as answered (settledWords «you replied», attention rowOf answered) — the same item without the count does not', [FA.settledWords(done, (k) => k), AM.rowOf(done).answered]);
  }
  ok((await H.call(H.userTodos.add('claude:sid-pic-1', { origin: 'agent', text: 'nothing' }).id, { text: '', images: [] })).json.code === 'empty', 'no text and no picture is still refused as empty');
  const w0 = wrote.length;
  let bcasts = 0;   // store broadcasts caused by the refused CALLS (the item's own add is not one of them)
  const refuse = async (images, label) => { const x = H.userTodos.add('claude:sid-pic-1', { origin: 'agent', text: label }); const c0 = H.calls.length; const rr = await H.call(x.id, { text: 'with it', images }); bcasts += H.calls.length - c0; return { rr, open: H.userTodos.get(x.id).status === 'open' }; };
  const heic = await refuse([pic(PNG, 'fine.png'), pic(HEIC, 'IMG_0001.HEIC', 'image/heif')], 'heic');
  ok(heic.rr.status === 400 && heic.rr.json.code === 'bad_image' && gateOf(heic.rr.json.picture) && heic.rr.json.picture.name === 'IMG_0001.HEIC' && heic.rr.json.picture.code === 'heic' && gateOf(/HEIC/.test(heic.rr.json.error)) && verdictOf(heic.open),
    'a HEIC among good pictures ⇒ 400 bad_image naming the file and the code; the item still open', heic.rr.json);
  const big = await refuse([pic(Buffer.concat([PNG, Buffer.alloc(4.5e6)]), 'huge.png')], 'big');
  ok(big.rr.status === 400 && big.rr.json.picture.code === 'too_big' && big.rr.json.picture.size === 4500020 && gateOf(/4\.29 MB — larger than 3\.75 MB/.test(big.rr.json.error)) && verdictOf(big.open),
    'a 4.5 MB picture (its base64 over the API\'s 5 MiB) ⇒ bad_image too_big, said with ITS size and the cap', big.rr.json);
  const be32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const tall = await refuse([pic(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, ...be32(1440), ...be32(12000), 8, 6, 0, 0, 0]), 'page.png')], 'tall');
  ok(gateOf(tall.rr.json.picture) && tall.rr.json.picture.code === 'too_wide' && verdictOf(/1440 × 12000 pixels — the model takes at most 8000 pixels on a side/.test(tall.rr.json.error)), 'a full-page capture over 8000 px ⇒ too_wide, with its sides', tall.rr.json);
  const many3 = Array.from({ length: 9 }, (_, i) => pic(Buffer.concat([PNG, Buffer.alloc(3.5e6)]), `big${i}.png`));
  const tooMuch = await refuse(many3, 'total');
  ok(gateOf(tooMuch.rr.json.picture) && tooMuch.rr.json.picture.code === 'too_much' && tooMuch.rr.json.picture.name === 'big6.png' && gateOf(/pass 32 MB/.test(tooMuch.rr.json.error)) && verdictOf(tooMuch.open),
    'nine 3.5 MB pictures: the seventh takes the reply past the API\'s 32 MB request ⇒ too_much, named — nothing sent', tooMuch.rr.json && tooMuch.rr.json.picture);
  // batch 20 cure (主开发 08:44Z): THE NUMBERS ARE THE RECEIVING HARNESS'S — the same 4.6 MB phone JPEG is refused for a claude
  // conversation (claude's row: the Claude API's 5 MiB of base64) and TAKEN for a codex one (its row states none): judged before
  // the send, so the codex reply goes on to the conversation (none is live here: no_live_session, never bad_image)
  const PHOTO = pic(Buffer.concat([JPEG, Buffer.alloc(4.6e6)]), 'IMG_2041.jpg', 'image/jpeg');
  const clPhoto = await refuse([PHOTO], 'claude-photo');
  ok(clPhoto.rr.status === 400 && clPhoto.rr.json.picture.code === 'too_big' && gateOf(clPhoto.rr.json.picture.limits) && clPhoto.rr.json.picture.limits.b64PerPicture === 5 * 1024 * 1024 && gateOf(/4\.39 MB — larger than 3\.75 MB/.test(clPhoto.rr.json.error)) && verdictOf(clPhoto.open),
    'a claude conversation: the 4.6 MB photo ⇒ bad_image too_big, worded with CLAUDE\'s numbers, which the refusal carries (the page words it with them)', clPhoto.rr.json);
  const cxItem = H.userTodos.add('codex:th-photo', { origin: 'agent', text: 'Send me a photo of the screen' });
  const cxPhoto = await H.call(cxItem.id, { text: 'here', images: [PHOTO] });
  ok(cxPhoto.json.code !== 'bad_image' && cxPhoto.json.code === 'no_live_session', 'a codex conversation: the SAME photo passes the rule (its row states no limit) — the reply goes on to the conversation', cxPhoto.json);
  // …but VibeSpace's OWN ceiling (48 MiB of pictures in one message — the hub's 50 MiB body) holds for codex too: nine phone photos
  // are refused by name as VibeSpace's limit, never the hub's raw 413 that the page read as «server unreachable»
  const nine = Array.from({ length: 9 }, (_, i) => pic(Buffer.concat([JPEG, Buffer.alloc(4.6e6)]), `IMG_${2050 + i}.jpg`, 'image/jpeg'));
  const cxNine = await H.call(H.userTodos.add('codex:th-nine', { origin: 'agent', text: 'Photos of every screen' }).id, { text: 'all of them', images: nine });
  ok(cxNine.status === 400 && cxNine.json.code === 'bad_image' && gateOf(cxNine.json.picture) && cxNine.json.picture.code === 'too_much_here' && verdictOf(/the most VibeSpace carries in one message/.test(cxNine.json.error)),
    'a codex reply with nine 4.6 MB photos (≈ 55 MB of base64) ⇒ bad_image too_much_here, VibeSpace\'s own ceiling by name', cxNine.json);
  const txt = await refuse([pic(Buffer.from('just some text, not a picture'), 'notes.txt', 'text/plain')], 'txt');
  const shape = await refuse([{ base64: PNG.toString('base64').slice(0, -1), name: 'cut.png' }], 'shape');
  const empty = await refuse([{ base64: '', name: 'zero.png' }], 'empty');
  const notArr = await refuse({ base64: PNG.toString('base64') }, 'notarr');
  ok(txt.rr.json.picture.code === 'not_image' && shape.rr.json.picture.code === 'not_image' && empty.rr.json.picture.code === 'empty' && notArr.rr.status === 400 && notArr.rr.json.code === 'bad_image' && !notArr.rr.json.picture,
    'a text file, a cut base64, an empty picture, a non-array — each refused by name', [txt.rr.json.picture, shape.rr.json.picture, empty.rr.json.picture, notArr.rr.json]);
  ok(wrote.length === w0 && bcasts === 0, 'every refusal: NOTHING written, NO store broadcast', { wrote: wrote.length - w0, bcasts });
  ok((await H.call(it.id, { text: 'x', images: [pic(PNG, 'a.png')] }, { authorization: 'Bearer vsst_x' })).status === 403 && wrote.length === w0, 'an agent token is refused before any picture is read (403)');
  const many = H.userTodos.add('claude:sid-pic-1', { origin: 'agent', text: 'many' });
  const rm = await H.call(many.id, { text: 'all of them', images: Array.from({ length: 12 }, (_, i) => pic(PNG, `p${i}.png`)) });
  ok(rm.status === 200 && frameOf(wrote[wrote.length - 1]).filter((b) => b.type === 'image').length === 12, 'twelve pictures ⇒ all twelve ride (NO invented count cap — 主开发 22:55Z)', rm.json);
  H.userTodos.stop(); H.userTodos.flush();
}
{
  // the ENDED conversation: the reopened session's FIRST frame carries the pictures
  const made = [];
  const H = harness(undefined, { reopen: async (item, o, { addSession }) => { const id = 'reo-pic'; const x = addSession(id, { backendSessionId: item.sessionKey.split(':')[1] }); made.push(x); return { ok: true, sessionId: id, conversation: { backend: 'claude', backendSessionId: item.sessionKey.split(':')[1], cwd: '/p', hostId: null, name: 'ended' } }; } });
  const dead = H.userTodos.add('claude:ended-pic', { origin: 'agent', text: 'Screenshot please' });
  const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
  const r = await H.callAsync(dead.id, { text: 'attached', images: [{ base64: PNG.toString('base64'), name: 'e.png' }] });
  const c = made[0] && made[0].wrote[0] ? JSON.parse(made[0].wrote[0]).message.content : [];
  ok(r.status === 200 && r.json.reopened === true && c.length === 2 && c[0].source.media_type === 'image/png' && c[1].text === R.composeReply({ ...dead, status: 'open' }, 'attached', { now: H.NOW }), 'an ENDED conversation: the reopen\'s first input carries the picture, then the quote', r.json);
  H.userTodos.stop(); H.userTodos.flush();
}
// batch 20 cure: an ENDED conversation is judged with the harness its KEY names (the one the reopen resumes) — BEFORE any reopen
const endedPhoto = async (routeFile) => {
  const made = [];
  const H = harness(routeFile, { reopen: async (item, o, { addSession }) => { const id = 'reo-photo'; made.push(addSession(id, { backendSessionId: item.sessionKey.split(':')[1] })); return { ok: true, sessionId: id, conversation: { backend: 'claude', backendSessionId: item.sessionKey.split(':')[1], cwd: '/p', hostId: null, name: 'ended' } }; } });
  const dead = H.userTodos.add('claude:ended-photo', { origin: 'agent', text: 'A photo of the screen, please' });
  const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  const r = await H.callAsync(dead.id, { text: 'here', images: [{ base64: Buffer.concat([JPEG, Buffer.alloc(4.6e6)]).toString('base64'), name: 'IMG_2041.jpg' }] });
  const out = { r, reopened: H.reopened.length, open: H.userTodos.get(dead.id).status === 'open' };
  H.userTodos.stop(); H.userTodos.flush();
  return out;
};
{
  const e = await endedPhoto(undefined);
  ok(e.r.status === 400 && e.r.json.code === 'bad_image' && gateOf(e.r.json.picture) && e.r.json.picture.code === 'too_big' && e.reopened === 0 && verdictOf(e.open),
    'an ENDED claude conversation: the 4.6 MB photo is judged with claude\'s row (its key) and refused BEFORE the reopen — nothing reopened, nothing sent', { status: e.r.status, json: e.r.json, reopened: e.reopened });
  // RED CONTROL: a route that reads only the LIVE session's harness judges the ended conversation with no numbers — it reopens and sends
  const rel = 'src/routes/user-todos-reply.js', rsrc = read(rel);
  const needle = "      const rec = s || conversationOfKey(item.sessionKey) || null;";   // (cure 2: the one rule reads the record — the live one, else the key's)
  ok(rsrc.split(needle).length === 2, '§10 reopen-key control needle exists');
  const MUT = mutantCopies('inbox-reply-reopen-key', REPO);
  const mut = MUT.write(rel, editAnchor(rsrc, needle, '      const rec = s || null;', "src/routes/user-todos-reply.js", 'join'), 'live-only');
  for (const row of copiesCensus(MUT.files, MUT.dir, REPO, { label: '§10 reopen key ' })) ok(verdictOf(row.pass), row.name, row.detail);
  const red = await endedPhoto(mut);
  ok(red.r.json.code !== 'bad_image' && red.reopened === 1, 'RED CONTROL: without the key\'s harness the ended conversation is reopened with a photo claude refuses — the leg above can go red', { json: red.r.json, reopened: red.reopened });
}
// the reopen road with a REAL screenshot's size: the fresh wrapper reports its frame-file verb a moment after the start —
// a frame over 1 MiB before that is refused `too_large` + waitCaps by the sender; the route waits for the verb and sends
const reopenBig = async (routeFile, capsAfterMs) => {
  const D = tmpdir(), made = [];
  const H = harness(routeFile, { buffersDir: D, reopen: async (item, o, { addSession }) => {
    const id = 'reo-big-' + made.length; made.push(addSession(id, { agentdSession: true, backendSessionId: item.sessionKey.split(':')[1] }));
    if (capsAfterMs != null) setTimeout(() => fs.writeFileSync(path.join(D, id + '.json'), JSON.stringify({ caps: { frameFile: true } })), capsAfterMs);
    return { ok: true, sessionId: id, conversation: { backend: 'claude', backendSessionId: item.sessionKey.split(':')[1], cwd: '/p', hostId: null, name: 'ended' } };
  } });
  const dead = H.userTodos.add('claude:ended-big', { origin: 'agent', text: 'A real screenshot please' });
  const shot = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 5, 0, 0, 0, 3, 0x20, 8, 6, 0, 0, 0]), Buffer.alloc(1.5e6, 7)]);   // a 1280 × 800 PNG head
  const t0 = Date.now();
  const r = await H.callAsync(dead.id, { text: 'here', images: [{ base64: shot.toString('base64'), name: 'shot.png' }] });
  const w = made[0] ? made[0].wrote : [];
  H.userTodos.stop(); H.userTodos.flush();
  return { r, w, ms: Date.now() - t0, open: H.userTodos.get(dead.id).status === 'open' };
};
{
  const ok1 = await reopenBig(undefined, 150);
  const line = ok1.w[0] ? JSON.parse(ok1.w[0]) : null;
  const filed = line && line.type === '_frame_file' && fs.existsSync(line.path) ? JSON.parse(fs.readFileSync(line.path, 'utf8')) : null;
  ok(ok1.r.status === 200 && ok1.r.json.reopened === true && ok1.w.length === 1 && gateOf(filed) && filed.message.content[0].type === 'image' && ok1.ms >= 150,
    'a 2 MB frame right after the reopen: the route waits for the fresh wrapper\'s frame-file report (150 ms here) and sends ONCE, through the frame file', { status: ok1.r.status, wrote: ok1.w.length, ms: ok1.ms, line: line && line.type });
  // RED CONTROL: the route without the wait — the same reply is refused too_large, the item still open
  const rsrc = read('src/routes/user-todos-reply.js'), needle = "      while (!ready(sessionId) && Date.now() < until) await new Promise((ok) => setTimeout(ok, CAPS_POLL_MS));";
  ok(verdictOf(rsrc.includes(needle)), '§10 reopen-wait control needle exists');
  const MUT = mutantCopies('inbox-reply-capswait', REPO);
  const mut = MUT.write('src/routes/user-todos-reply.js', editAnchor(rsrc, needle, '', "src/routes/user-todos-reply.js", 'join'), 'no-caps-wait');
  for (const row of copiesCensus(MUT.files, MUT.dir, REPO, { label: '§10 wait ' })) ok(verdictOf(row.pass), row.name, row.detail);
  const red = await reopenBig(mut, 150);
  ok(red.r.status === 400 && red.r.json.code === 'too_large' && red.w.length === 0 && verdictOf(red.open), 'RED CONTROL: without the wait the reopened reply with a real screenshot is refused too_large — the leg above can go red', red.r.json);
  // batch 20 cure: that refusal is ALSO a key the page words in its language (the sender's English carries the size, so t(error) found no row)
  const RW = require(path.join(REPO, 'src/image-attach-rule.js')).REPLY_WORDS;
  ok(gateOf(red.r.json.words) && red.r.json.words.key === RW.reopenTooLarge && gateOf(/^\d+\.\d$/.test(String(red.r.json.words.params && red.r.json.words.params.mb))) && gateOf(['src/lib/i18n-zh.js', 'src/lib/i18n-ja.js'].every((f) => read(f).includes(JSON.stringify(RW.reopenTooLarge) + ':')))
    && verdictOf(/r && r\.words && r\.words\.key \? t\(r\.words\.key, r\.words\.params \|\| \{\}\)/.test(read('src/lib/user-todos-actions.js'))),
    'the reopen road\'s too_large answer carries its words as a key + the size; zh and ja word it; the page says the key, never the English', red.r.json.words);
}
{
  // «big message» (B-574d, lane bl-accounts): a picture reply to a LIVE conversation — its file is written off the loop first: nothing typed
  // in the request's own step, a second reply meanwhile refused, then ONE pointer line and the item answered. A Stop meanwhile: not sent, open
  const big = async (routeFile) => {
    const D = tmpdir(), H = harness(routeFile, { buffersDir: D }), id = 'sess-live-big';
    const { wrote } = H.addSession(id, { agentdSession: true });
    fs.writeFileSync(path.join(D, id + '.json'), JSON.stringify({ caps: { frameFile: true } }));
    const shot = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 5, 0, 0, 0, 3, 0x20, 8, 6, 0, 0, 0]), Buffer.alloc(1.5e6, 7)]).toString('base64');
    const body = { text: 'here', images: [{ base64: shot, name: 'shot.png' }] }, ask = (text) => H.userTodos.add('claude:sid-' + id, { origin: 'agent', text });
    const it = ask('A real screenshot please'), p = H.call(it.id, body), atOnce = wrote.length, second = await H.call(it.id, { text: 'again' }), r = await p;
    const line = wrote[0] ? JSON.parse(wrote[0]) : null, typed = wrote.length, st = H.userTodos.get(it.id).status;
    const it2 = ask('And another'), q = H.call(it2.id, body), met = H.sender.stopAsked(id), rs = await q, after = wrote.length, open = H.userTodos.get(it2.id).status === 'open';
    H.userTodos.stop(); H.userTodos.flush();
    return { atOnce, second: second.json.code, status: r.status, code: r.json.code || null, kind: line && line.type, typed, st, met, stop: `${rs.status} ${rs.json.code}`, words: !!rs.json.i18n, after, open };
  };
  const b = await big(undefined);
  ok(b.atOnce === 0 && b.second === 'reply_in_flight' && b.status === 200 && b.kind === '_frame_file' && b.typed === 1 && b.st === 'done', '§10 a 2 MB reply to a live conversation: its file first (nothing typed in the request\'s step, a second reply refused meanwhile), then ONE pointer line, the item answered', b);
  ok(b.met === 1 && b.stop === '409 stopped_first' && b.words && b.after === 1 && b.open, '§10 …a Stop while its file is being written: not sent, said by name with its words, the item still open', b);
  const rsrc = read('src/routes/user-todos-reply.js'), M10 = mutantCopies('inbox-reply-landing', REPO);
  const red = await big(M10.write('src/routes/user-todos-reply.js', editAnchor(rsrc, "sendUserInput.landing(sessionId, frame, { msgId, door: 'enter' }) : null);", 'null : null);', 'src/routes/user-todos-reply.js', 'join'), 'no-landing'));
  ok(red.status === 409 && red.code === 'not_stored' && red.kind !== '_frame_file', 'RED CONTROL (the route asks no landing): the same reply has no file and is refused — the leg above can go red', red);
  for (const row of copiesCensus(M10.files, M10.dir, REPO, { label: '§10 landing ' })) ok(verdictOf(row.pass), row.name, row.detail);
}
{
  // RED CONTROL: the route with no picture rule (every picture taken as the page typed it) — the §10 refusals can go red
  const rel = 'src/routes/user-todos-reply.js', rsrc = read(rel);
  const needle = '    const v = judgeImageBase64(p && p.base64, { total, limits });';
  ok(verdictOf(rsrc.includes(needle)), '§10 control needle exists');
  const MUT = mutantCopies('inbox-reply-pictures', REPO);
  const mut = MUT.write(rel, editAnchor(rsrc, needle, "    const v = { ok: true, mediaType: (p && p.mediaType) || 'image/png' };", "src/routes/user-todos-reply.js", 'join'), 'no-picture-rule');
  for (const row of copiesCensus(MUT.files, MUT.dir, REPO, { label: '§10 ' })) ok(verdictOf(row.pass), row.name, row.detail);
  const H = harness(mut);
  const { wrote } = H.addSession('pic-red');
  const it = H.userTodos.add('claude:sid-pic-red', { origin: 'agent', text: 'control' });
  const HEIC = Buffer.from([0, 0, 0, 0x18, ...Buffer.from('ftypheic'), 0, 0, 0, 0]);
  const r = await H.call(it.id, { text: 'x', images: [{ base64: HEIC.toString('base64'), mediaType: 'image/heif', name: 'a.heic' }] });
  ok(r.status === 200 && wrote.length === 1 && JSON.parse(wrote[0]).message.content[0].source.media_type === 'image/heif', 'RED CONTROL: without the rule a HEIC rides to the model as image/heif — the §10 refusals can go red', r.json);
  H.userTodos.stop(); H.userTodos.flush();
}
{
  // RED CONTROL (batch 20 cure): a route that judges every reply with claude's numbers refuses the codex photo the leg above takes
  const rel = 'src/routes/user-todos-reply.js', rsrc = read(rel);
  const needle = '      const pics = picturesOf(req.body && req.body.images, { limits: imageLimitsOf(backend) });';
  ok(verdictOf(rsrc.includes(needle)), '§10 per-harness control needle exists');
  const MUT = mutantCopies('inbox-reply-harness', REPO);
  const mut = MUT.write(rel, editAnchor(rsrc, needle, "      const pics = picturesOf(req.body && req.body.images, { limits: imageLimitsOf('claude') });", "src/routes/user-todos-reply.js", 'join'), 'claude-for-all');
  for (const row of copiesCensus(MUT.files, MUT.dir, REPO, { label: '§10 harness ' })) ok(verdictOf(row.pass), row.name, row.detail);
  const H = harness(mut);
  const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  const it = H.userTodos.add('codex:th-photo-red', { origin: 'agent', text: 'control' });
  const r = await H.call(it.id, { text: 'here', images: [{ base64: Buffer.concat([JPEG, Buffer.alloc(4.6e6)]).toString('base64'), name: 'IMG_2041.jpg' }] });
  ok(r.status === 400 && r.json.code === 'bad_image' && gateOf(r.json.picture) && r.json.picture.code === 'too_big', 'RED CONTROL: one vendor\'s numbers for every harness refuse the codex photo — the per-harness leg can go red', r.json);
  H.userTodos.stop(); H.userTodos.flush();
}
{
  // batch 20's cure 2 (主开发 10:30Z): A LIVE CONVERSATION THAT NAMES NO HARNESS (no backend field, a page-only key — no conversation id
  // yet) is judged as the release judges it everywhere else: as claude's (backend-caps harnessOfRecord — the ONE rule), never «no numbers»
  const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  const PHOTO = { base64: Buffer.concat([JPEG, Buffer.alloc(4.6e6)]).toString('base64'), name: 'IMG_2041.jpg' };
  const BC = require(path.join(REPO, 'src/backend-caps.js'));
  ok(BC.harnessOfRecord({}) === 'claude' && BC.harnessOfRecord({ backend: 'codex' }) === 'codex' && BC.harnessOfRecord(null) === 'claude' && BC.capsOf(undefined) === BC.capsOf('claude'), '§10 cure 2: the ONE rule — a record that names no harness is claude\'s (capsOf reads the same default)');
  const drive = async (routeFile) => {
    const H = harness(routeFile);
    const { wrote } = H.addSession('nob-1', { backend: undefined, backendSessionId: undefined });
    const it = H.userTodos.add('webui:nob-1', { origin: 'agent', text: 'a photo of the board' });
    const r = await H.call(it.id, { text: 'here', images: [PHOTO] });
    H.userTodos.stop(); H.userTodos.flush();
    return { r, wrote };
  };
  const now = await drive();
  ok(now.r.status === 400 && now.r.json.code === 'bad_image' && gateOf(now.r.json.picture) && now.r.json.picture.code === 'too_big' && gateOf(now.r.json.picture.limits) && now.r.json.picture.limits.b64PerPicture === 5 * 1024 * 1024 && now.wrote.length === 0,
    '§10 cure 2: a live conversation with NO harness field (page-only key webui:…) ⇒ judged with claude\'s row — the 4.6 MB photo refused before the send, nothing written', now.r.json);
  const rel = 'src/routes/user-todos-reply.js', rsrc = read(rel);
  const NOW_L = '      const rec = s || conversationOfKey(item.sessionKey) || null;\n      const backend = rec ? harnessOfRecord(rec) : null;';
  ok(rsrc.split(NOW_L).length === 2, '§10 cure 2: the route reads the harness in ONE place (the control edits it)');
  const MUT = mutantCopies('inbox-reply-noharness', REPO);
  const mut = MUT.write(rel, editAnchor(rsrc, NOW_L, '      const backend = (s && s.backend) || (conversationOfKey(item.sessionKey) || {}).backend || null;   // stale-pins: kept — the cure 1 line the RED control re-plants', "src/routes/user-todos-reply.js"), 'no-harness-null');
  for (const row of copiesCensus(MUT.files, MUT.dir, REPO, { label: '§10 cure 2 ' })) ok(verdictOf(row.pass), row.name, row.detail);
  const red = await drive(mut);
  // (the stand-in sender has no adapter for a session that names no harness, so the photo the old route let through fails at the SEND —
  // what matters is that it was NOT refused by any picture rule before it)
  ok(red.r.json.code !== 'bad_image' && !(red.r.json.picture), 'RED CONTROL: batch 20 cure 1\'s route (no harness field ⇒ no numbers) lets the same photo through its picture rule (on to the send) — the leg above can go red', red.r.json);
}
console.log('§10b the reply boxes take a picture (wiring census, both surfaces + the model + the chat\'s card)');
{
  const files = { panel: 'src/lib/user-todos-panel.js', win: 'src/lib/inbox-window.js', act: 'src/lib/user-todos-actions.js', rp: 'src/lib/reply-pictures.js', row: 'src/lib/user-todos-row.js', cr: 'src/lib/chat-renderers.js', lay: 'src/lib/inbox-window-layout.js', card: 'src/lib/chat-needs-card.js' };
  const src = Object.fromEntries(Object.entries(files).map(([k, f]) => [k, read(f)]));
  const judge = ({ panel, win, act, rp, row, cr, lay, card }) => ({
    panelBox: /const key = i\.sessionKey;[^\n]*\n\s+const pics = replyPictures\(\{ box, ta, id: i\.id, store: model\.pictures, t, backend: \(\) => backendOfKey\(key\) \}\);/.test(panel) && /box\.append\(pics\.input, pics\.camera\.input\);/.test(panel),
    panelSend: /const pics = chip \? \[\] : \(model\.pictures\.get\(id\) \|\| \[\]\);/.test(panel) && /if \(!body && !pics\.length\) return;   \/\/ r10911/.test(panel) && /const sent = await model\.postReply\(id, body, replyOpts\);/.test(panel),
    chipSays: /t\('\{label\} sent — the \{n\} picture\(s\) in the reply box were not sent'/.test(panel) && /t\('\{label\} sent — the \{n\} picture\(s\) in the reply box were not sent'/.test(win),
    overlayInside: /#record-clear-dialog, \.chat-img-overlay'\)/.test(panel),
    noFoldWipe: !/model\.pictures\.delete\(/.test(panel),
    winBox: /const pics = replyPictures\(\{ box: reply, ta, id, store: model\.pictures, t, backend: \(\) => \{ const it = model\.byId\(id\); return backendOfKey\(it && it\.sessionKey\); \} \}\);/.test(win) && /reply\.append\(pics\.btn, pics\.input, pics\.camera\.input\);/.test(win),
    winSend: /const pics = chip \? \[\] : \(model\.pictures\.get\(c\.id\) \|\| \[\]\);/.test(win) && /model\.postReply\(c\.id, body, \{ pictures: pics, shown \}\)/.test(win) && /if \(st\.cur && \(model\.pictures\.get\(st\.cur\.id\) \|\| \[\]\)\.length\) return sendReply\(txt\);/.test(win),
    model: /const pictures = new Map\(\);/.test(act) && /boardOf, drafts, pictures,/.test(act) && /body: JSON\.stringify\(\{ text, \.\.\.\(images \? \{ images \} : \{\}\), \.\.\.\(shown \? \{ shown \} : \{\}\) \}\)/.test(act) && /if \(images\) dropSentPictures\(pictures, id, pics\);/.test(act) && /r\.code === 'bad_image' && r\.picture \? pictureRefusalText\(\[r\.picture\], t\)/.test(act),
    door: /import \{ createImageDoor, refusalText, heldOf \} from '\.\/image-attach\.js';/.test(rp) && /held: \(\) => heldOf\(list\(\)\),/.test(rp) && /if \(!cd \|\| \(cd\.getData && cd\.getData\('text\/plain'\)\)\) return;/.test(rp) && /it\.kind === 'file'/.test(rp)
      && /box\.addEventListener\('drop', \(e\) => \{[\s\S]{0,160}e\.preventDefault\(\); e\.stopPropagation\(\);/.test(rp) && /input\.accept = 'image\/\*';\s*input\.multiple = true;/.test(rp) && /const camera = cameraDoor\(\(shot\) => door\.add\(\[shot\]\)\);/.test(rp),
    identity: /setList\(list\(\)\.filter\(\(q\) => q !== p\)\)/.test(rp) && /const redrawAll = \(id\) => \{ sweep\(\); for \(const e of \[\.\.\.\(boxesOf\.get\(id\) \|\| \[\]\)\]\) e\.paint\(\); \};/.test(rp) && /filter\(\(p\) => !\(sent \|\| \[\]\)\.includes\(p\)\)/.test(rp),
    // XSS: the only markup the strip writes is the constant icon; a picture is drawn by its .src, its name by alt / textContent
    noMarkup: (rp.match(/\.innerHTML\s*=/g) || []).length === 1 && /btn\.innerHTML = UI_ICONS\.image;/.test(rp) && /img\.src = p\.dataUrl;/.test(rp),
    inUse: /\|\| !!box\.querySelector\('\.ut-reply-pic-item'\)[^\n]*\n\s+\|\| !!box\.querySelector\('\.chat-voice-btn/.test(row),
    // B-51dd hosted cure: a box that leaves the page leaves the picture registry — the window's pane drop / rebuild / close
    // dispose it; the tray releases it at its one fold exit, every rows-leave stash, a dropped row and a rebuilt popup
    leaves: (win.match(/stash\(st\.cur\); st\.cur\.pics\.dispose\(\); st\.cur\.el\.remove\(\);/g) || []).length === 2 && /stash\(st\.cur\); if \(st\.cur\) st\.cur\.pics\.dispose\(\);/.test(win)
      && /releaseBoxesIn\(box\);\n\s+box\.remove\(\);/.test(panel) && /    releaseBoxesIn\(el\);/.test(panel) && /drop: releaseBoxesIn,/.test(panel) && /releaseBoxesIn\(popup\); popup\.replaceChildren\(\);/.test(panel)
      && /for \(const r of existing\.values\(\)\) \{ if \(drop\) drop\(r\); r\.remove\(\); \}/.test(row),
    // …and the second belt at a broadcast: the tray's snapshot render and the chat card's pass sweep after they drew
    sweeps: /annRefresh\(\);[^\n]*\n\s+sweepBoxes\(\);/.test(panel) && /sweep: sweepBoxes,/.test(panel) && /this\.app\.foryouRows\?\.arm\?\.\(view\._messageList\);\n\s+this\.app\.foryouRows\?\.sweep\?\.\(\);/.test(card) && /export function sweepBoxes\(\) \{ sweep\(\); \}/.test(rp),
    // the conversation's card of a For-you reply draws the pictures it carried (the plain bubble's media card)
    render: /if \(inboxReply\) return this\._renderInboxReply\(msg, inboxReply, content\);/.test(cr) && /content\.filter\(\(b\) => b && b\.type === 'image' && !b\.gone && b\.data\)\.map\(\(b\) => imageMediaHtml\(/.test(cr),
    words: /\.map\(\(r\) => replyWords\(r, t, REPLY_SNIPPET\)\)/.test(row) && /Number\(r\.pictures\) > 0 \? t\('\{n\} picture\(s\)'/.test(lay),
  });
  const live = judge(src);
  ok(verdictOf(Object.values(live).every(Boolean)), 'both reply surfaces carry the strip (button + camera on a finger device, paste of a FILE — text stays text —, drop), both sends carry the item\'s pictures (a chip says it left them), the model posts them and removes exactly those, every box of the item redraws, a ✕ removes its own picture, no markup from a picture, the chat\'s card draws them, the readers word a picture-only reply', live);
  {
    // the readers' words, functional (PURE inbox-window-layout is DOM-free; replyWords is the row's)
    const { pathToFileURL } = await import('node:url');
    const { replyWords } = await import(pathToFileURL(path.join(REPO, 'src/lib/user-todos-row.js')).href).catch((e) => ({ err: e }));
    const tt = (k, v = {}) => k.replace(/\{(\w+)\}/g, (_, n) => (n in v ? v[n] : `{${n}}`));
    if (typeof replyWords === 'function') ok(replyWords({ text: 'see', pictures: 2 }, tt) === 'see · 2 picture(s)' && replyWords({ text: '', pictures: 1 }, tt) === '1 picture(s)' && replyWords({ text: 'abcdef' }, tt, 3) === 'abc…' && replyWords(null, tt) === '', 'replyWords: text · count, a count alone, the cut text, nothing');
    else console.log('  · SKIP: src/lib/user-todos-row.js does not import in node here — the census above pins its words');
  }
  let base = {};
  try { const { execFileSync } = require('node:child_process'); base = Object.fromEntries(['panel', 'cr'].map((k) => [k, execFileSync('git', ['show', `b06f36e90:${files[k]}`], { cwd: REPO, encoding: 'utf8', maxBuffer: 64 << 20 })])); /* the two the release had (reply-pictures.js is new) */ } catch { base = {}; }
  if (base.panel) { const b = judge({ ...src, panel: base.panel, cr: base.cr }); ok(!b.panelBox && !b.panelSend && !b.render && !b.overlayInside, 'RED: the release b06f36e90\'s tray box (no picture door, a text-only send) and its chat card (no pictures) fail the census', b); }
  else console.log('  · SKIP: the release b06f36e90 is not in this clone — the planted reds below still run');
  ok(!judge({ ...src, rp: src.rp.replace('img.src = p.dataUrl;', 'c.innerHTML = `<img src="${p.dataUrl}" alt="${p.name}">`;') }).noMarkup, 'RED: a chip drawn as markup with the picture\'s name');
  ok(!judge({ ...src, panel: src.panel.replace('const pics = chip ? [] : (model.pictures.get(id) || []);', 'const pics = model.pictures.get(id) || [];') }).panelSend, 'RED: an option chip carrying the box\'s pictures unsaid');
  ok(!judge({ ...src, rp: src.rp.replace("if (!cd || (cd.getData && cd.getData('text/plain'))) return;", 'if (!cd) return;') }).door, 'RED: a paste of a spreadsheet range (text + a picture of it) turned into a picture');
  ok(!judge({ ...src, rp: src.rp.replace('setList(list().filter((q) => q !== p))', 'setList(list().slice(1))') }).identity, 'RED: a ✕ that removes by position');
  { const w = src.win.replace('stash(st.cur); st.cur.pics.dispose(); st.cur.el.remove(); }\n', 'stash(st.cur); st.cur.el.remove(); }\n'), p = src.panel.replace('drop: releaseBoxesIn,', '');   // stale-pins: kept (the planted copy's text — gone from the product on purpose)
    ok(w !== src.win && !judge({ ...src, win: w }).leaves, 'RED: the window\'s pane rebuild dropping its box with no dispose (the hosted red\'s road) — the plant stands (the copy differs)');
    ok(p !== src.panel && !judge({ ...src, panel: p }).leaves, 'RED: the tray\'s reconciler dropping a row with its box still listed — the plant stands (the copy differs)');
    const c = src.card.replace('    this.app.foryouRows?.sweep?.();', '');
    ok(c !== src.card && !judge({ ...src, card: c }).sweeps, 'RED: a chat card pass that drops a row with an open box and sweeps nothing — the plant stands (the copy differs)'); }
}
console.log('§10c a reply box that LEAVES the page leaves the picture registry (B-51dd hosted cure — a dropped For-you pane kept its item\'s words reachable after a clear)');
{
  // THE REAL MODULE, its five sibling imports stubbed (the registry is all this drives), over a page of plain nodes; what
  // is reachable is asked of the heap itself: a WeakRef to the pane (it holds the item's words) and to the item, after GC
  const v8 = require('node:v8'), vm = require('node:vm');
  v8.setFlagsFromString('--expose-gc');
  const gc = vm.runInNewContext('gc');
  const tick = () => new Promise((r) => setImmediate(r));
  let PAGE = null;
  class El {   // what the module touches: createElement, append / insertBefore / replaceChildren / remove, isConnected, contains
    constructor(tag) { this.tag = tag; this.kids = []; this.up = null; this.style = {}; this.hidden = false; this.classList = { add() { }, remove() { } }; }
    get isConnected() { let n = this; while (n.up) n = n.up; return n === PAGE; }
    append(...xs) { for (const x of xs) { x.remove(); x.up = this; this.kids.push(x); } }
    insertBefore(x) { this.append(x); }
    replaceChildren(...xs) { for (const x of this.kids) x.up = null; this.kids = []; this.append(...xs); }
    remove() { if (this.up) { this.up.kids.splice(this.up.kids.indexOf(this), 1); this.up = null; } }
    contains(x) { for (let n = x; n; n = n.up) if (n === this) return true; return false; }
    setAttribute() { }
    addEventListener() { }
  }
  PAGE = new El('page');
  const STUBS = {
    './image-attach.js': "export const createImageDoor = () => ({ add() {} }); export const refusalText = () => ''; export const heldOf = () => '';",
    '../backend-caps.js': "export const imageLimitsOf = () => null; export const harnessOfRecord = () => 'claude';",
    './chat-input.js': 'export const cameraDoor = () => ({ input: {}, row: () => null }); export const sheetRow = () => ({});',
    './icons.js': "export const UI_ICONS = { image: '<svg></svg>' };",
    './utils.js': 'export const showToast = () => {}; export const showImageOverlay = () => {}; export const showContextMenu = () => {};',
  };
  const asUrl = (code) => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
  let copyN = 0;
  const load = async (code) => {
    let m = code;
    for (const [spec, stub] of Object.entries(STUBS)) { const q = `from '${spec}'`; if (!m.includes(q)) return null; m = m.split(q).join(`from '${asUrl(stub)}'`); }
    if (/from '\.\.?\//.test(m)) return null;
    return import(asUrl(`${m}\n// copy ${copyN++}`));
  };
  // ONE SCENE PER MODULE COPY, every copy's scene in step: the drops of all copies, ONE collection, the reads; the
  // broadcast sweep, ONE collection; the next draw, ONE collection — six full GCs for the live module, six planted copies
  // and the checkpoint's (a GC per copy cost the suite a second)
  const refsOf = (h) => ({ pane: new WeakRef(h.pane), item: new WeakRef(h.item) });
  const gone = (r) => r.pane.deref() === undefined && r.item.deref() === undefined;
  const scene = (M) => {
    const store = new Map(), t = (k) => k, out = {}, H = {}, R = {};
    // a box as an owner makes it: a pane holding its item's words → the box → its field, placed in the turn that made it
    const make = (id, words, { place = true } = {}) => {
      const item = { words }, pane = new El('div'), box = new El('div'), ta = new El('textarea');
      pane.words = words; pane.append(box); box.append(ta);
      const pics = M.replyPictures({ box, ta, id, store, t, backend: () => (item.words ? null : null) });
      box.append(pics.strip, pics.btn);
      if (place) PAGE.append(pane);
      return { item, pane, box, pics };
    };
    return {
      out,
      place() { H.a = make('i-a', 'word-a'); H.z = make('i-z', 'word-z'); H.c = make('i-c', 'word-c'); H.d = make('i-d', 'word-d'); H.y = make('i-y', 'word-y'); H.k = make('i-k', 'word-k'); },
      // (1) THE WINDOW'S ROAD: a pane leaves (dispose, then its nodes) and the item's pictures never change again; (3) THE
      // TRAY'S ROAD: releaseBoxesIn(the row) before a row leaves, releaseBoxesIn(the box) at the fold; beside them the
      // measure's own control, a box that left with NO word from its owner — no draw runs before the collection; a box
      // that STAYS (k) keeps listening through all of it (a release that took more than its root goes red there)
      leave() {
        R.a = ((h) => { if (h.pics.dispose) h.pics.dispose(); h.pane.remove(); return refsOf(h); })(H.a);
        R.y = ((h) => { h.pane.remove(); return refsOf(h); })(H.y);
        R.c = ((h) => { if (M.releaseBoxesIn) M.releaseBoxesIn(h.pane); h.pane.remove(); return refsOf(h); })(H.c);
        R.d = ((h) => { if (M.releaseBoxesIn) M.releaseBoxesIn(h.box); h.box.remove(); h.pane.remove(); return refsOf(h); })(H.d);
        for (const k of ['a', 'y', 'c', 'd']) delete H[k];
      },
      read1() { out.disposeFrees = gone(R.a); out.releaseFrees = gone(R.c) && gone(R.d); out.heldUntilADraw = !gone(R.y); },
      // (2) THE SECOND BELT AT A BROADCAST: sweepBoxes() (the tray's snapshot render, a card pass) — no draw
      broadcast() { if (M.sweepBoxes) M.sweepBoxes(); },
      readB() { out.broadcastFrees = gone(R.y); },
      // (2b) THE SECOND BELT AT A DRAW: z leaves with no word, then a box of another item is drawn
      draw() { R.z = ((h) => { h.pane.remove(); return refsOf(h); })(H.z); delete H.z; H.b = make('i-b', 'word-b'); },
      read2() {
        out.sweepFrees = gone(R.z);
        // k's item changes only NOW (a redraw sweeps too — earlier it would have freed y for the broadcast leg)
        store.set('i-k', [{ name: 'k.png', dataUrl: 'data:,' }]); M.dropSentPictures(store, 'i-k', []);
        out.keptListening = H.k.pics.strip.kids.length === 1;
      },
      // (4) WHAT STAYS KEEPS LISTENING: the item's two boxes (the tray's and the window's) redraw on a change; a box made OFF
      // the page and placed in the same turn (the window's buildItem) survives a sweep that ran before its placement;
      // (5) a disposed box draws no more (its owner said it left)
      async stays() {
        H.e1 = make('i-e', 'word-e'); H.e2 = make('i-e', 'word-e');
        H.f = make('i-f', 'word-f', { place: false }); H.b.pics.draw(); PAGE.append(H.f.pane);
        await tick();
        const pic = { name: 'p.png', dataUrl: 'data:,' };
        store.set('i-e', [pic]); store.set('i-f', [pic]);
        M.dropSentPictures(store, 'i-e', []); M.dropSentPictures(store, 'i-f', []);
        out.liveRedraw = H.e1.pics.strip.kids.length === 1 && H.e2.pics.strip.kids.length === 1 && H.f.pics.strip.kids.length === 1;
        if (H.e2.pics.dispose) H.e2.pics.dispose();
        store.set('i-e', [pic, pic]); M.dropSentPictures(store, 'i-e', []);
        out.disposedQuiet = H.e1.pics.strip.kids.length === 2 && H.e2.pics.strip.kids.length === 1;
        for (const k of Object.keys(H)) { if (M.releaseBoxesIn) M.releaseBoxesIn(H[k].pane); H[k].pane.remove(); delete H[k]; }
      },
    };
  };
  const hadDoc = 'document' in globalThis, docWas = globalThis.document;
  globalThis.document = { createElement: (tag) => new El(tag) };
  try {
    const rpSrc = read('src/lib/reply-pictures.js');
    const live = await load(rpSrc);
    ok(!!live && typeof live.replyPictures === 'function' && typeof live.releaseBoxesIn === 'function', 'the module loads with its five sibling imports stubbed (every relative import replaced)');
    // RED controls, each a planted copy whose plant is proven first (the anchor found once, the copy differs)
    const plant = (from, to) => { const n = rpSrc.split(from).length - 1; return n === 1 ? rpSrc.split(from).join(to) : null; };
    const reds = [
      ['dispose() that does nothing', 'dispose: () => unlist(id, entry)', 'dispose: () => {}', (R) => !R.disposeFrees && R.sweepFrees && R.releaseFrees],
      ['no sweep at a draw', 'const sweep = () => { for (const [id, s] of [...boxesOf]) for (const e of [...s]) if (e.settled && !e.box.isConnected) unlist(id, e); };', 'const sweep = () => {};', (R) => !R.sweepFrees && R.disposeFrees && R.releaseFrees],
      ['releaseBoxesIn that releases nothing', "  for (const [id, s] of [...boxesOf]) for (const e of [...s]) if (e.box === root || (typeof root.contains === 'function' && root.contains(e.box))) unlist(id, e);\n", '', (R) => !R.releaseFrees && R.disposeFrees && R.sweepFrees],
      ['releaseBoxesIn that releases every box (more than its root)', "if (e.box === root || (typeof root.contains === 'function' && root.contains(e.box))) unlist(id, e);", 'unlist(id, e);', (R) => !R.keptListening && R.releaseFrees],
      ['no sweep at a broadcast (sweepBoxes does nothing)', 'export function sweepBoxes() { sweep(); }', 'export function sweepBoxes() { }', (R) => !R.broadcastFrees && R.sweepFrees && R.disposeFrees],
      ['a sweep with no settle guard (a box made off the page dropped before its placement)', 'if (e.settled && !e.box.isConnected) unlist(id, e); };', 'if (!e.box.isConnected) unlist(id, e); };', (R) => !R.liveRedraw],
    ];
    const copies = [];
    for (const [name, from, to, red] of reds) {
      const code = plant(from, to);
      ok(code !== null && code !== rpSrc, `PLANT: ${name} — its anchor stands once in the module, the copy differs`);
      const M = code ? await load(code) : null;
      ok(!!M, `PLANT: ${name} — the planted copy loads`);
      if (M) copies.push({ name, M, red });
    }
    let base = '';
    try { base = require('node:child_process').execFileSync('git', ['show', 'c671a1fc5:src/lib/reply-pictures.js'], { cwd: REPO, encoding: 'utf8', maxBuffer: 16 << 20 }); } catch { base = ''; }
    const B = base ? await load(base) : null;
    if (!base) console.log('  · SKIP: the checkpoint c671a1fc5 is not in this clone — the planted reds still run');
    const all = [...(live ? [{ name: 'live', M: live }] : []), ...copies, ...(B ? [{ name: 'checkpoint', M: B }] : [])].map((v) => ({ ...v, s: scene(v.M) }));
    const collect = async () => { for (let i = 0; i < 2; i++) { await tick(); gc(); } };   // a macrotask ends the job that made the WeakRefs, then a full GC
    for (const v of all) v.s.place();
    await tick();   // every box settled (past the turn that made it)
    for (const v of all) v.s.leave();
    await collect();
    for (const v of all) v.s.read1();
    for (const v of all) v.s.broadcast();
    await collect();
    for (const v of all) v.s.readB();
    for (const v of all) v.s.draw();
    await collect();
    for (const v of all) v.s.read2();
    for (const v of all) await v.s.stays();
    const L = all.length && all[0].name === 'live' ? all[0].s.out : {};
    ok(L.heldUntilADraw === true, 'CONTROL (the measure): a box that left with no word from its owner and no draw since is still reachable — the heap judge sees a held box', L);
    ok(L.disposeFrees === true, 'the For-you window\'s road: a pane dropped with dispose() is collected, its item\'s words with it — though the item\'s pictures never change again (the hosted red)', L);
    ok(L.broadcastFrees === true, 'the second belt at a broadcast: sweepBoxes() (the tray\'s snapshot render, a card pass) frees a box that left without its owner\'s word — no draw needed (a clear draws none)', L);
    ok(L.sweepFrees === true, 'the second belt at a draw: the next draw (a box of another item) sweeps a box that left without its owner\'s word — collected', L);
    ok(L.releaseFrees === true && L.keptListening === true, 'the tray\'s road: releaseBoxesIn(the row) before it leaves, releaseBoxesIn(the box) at the fold — both collected; a box that stays on the page still redraws', L);
    ok(L.liveRedraw === true && L.disposedQuiet === true, 'what stays keeps listening: the item\'s two boxes redraw on a change, a box placed in the turn that made it survives a sweep before its placement; a disposed box draws no more', L);
    for (const v of all.filter((x) => x.red)) ok(verdictOf(v.red(v.s.out)), `RED CONTROL: ${v.name} — the leg goes red where it should, and only there`, v.s.out);
    const C = all.find((x) => x.name === 'checkpoint');
    if (C) ok(!C.s.out.disposeFrees && !C.s.out.sweepFrees && !C.s.out.releaseFrees && verdictOf(C.s.out.heldUntilADraw), 'RED: the checkpoint c671a1fc5\'s module (the hosted red) keeps a dropped pane reachable — no dispose, no sweep, no release', C.s.out);
  } finally {
    if (hadDoc) globalThis.document = docWas; else delete globalThis.document;
  }
}

// ── §12 A PRESS SAYS WHAT IT SAW (主开发 r10866 / r10869, lane card-door-in-chat) ─────────────────────────────────────────
// a page that has not repainted (a phone that wakes, a tab not redrawn) must never act on an item that moved since its row drew it:
// every press carries the digest of the copy its row DREW (`rowShown`, the tray's form `r1:` — src/ask-shown.js), and the door judges it
console.log('§12a PURE — the tray\'s digest (r1), the bounds, the page\'s form unchanged');
const AS12 = require(path.join(REPO, 'src/ask-shown.js'));
{
  const base = { id: 'ut-0123456789', status: 'open', createdAt: 1, text: 'Which branch?', detail: 'A or B', i18n: null, options: ['A', 'B'], action: null, kind: 'action', urgency: 'normal', expiresAt: null };
  const d0 = AS12.rowShownDigest(base);
  ok(verdictOf(/^r1:[0-9a-f]{16}:\d+$/.test(d0)) && AS12.shownHolds(base, d0) && !AS12.shownHolds({ ...base, text: 'Which tag?' }, d0), 'the tray\'s form r1:<16 hex>:<length>, judged by shownHolds against the item as it stands', d0);
  const still = AS12.ROW_SHOWN_FIELDS.filter((k) => AS12.rowShownDigest({ ...base, [k]: k === 'id' ? 'ut-9876543210' : { moved: k } }) === d0);
  ok(still.length === 0 && AS12.ROW_SHOWN_FIELDS.length === 17, `every field a row draws moves it (${AS12.ROW_SHOWN_FIELDS.join(', ')})`, still);
  const bound = ['reasks', 'reaskedAt', 'urgency', 'expiresAt'].filter((k) => AS12.rowShownDigest({ ...base, [k]: 'moved' }) !== d0);
  ok(bound.length === 0, 'THE BOUNDS (r10866): a re-ask of the same words, an urgency or an end time that moved never moves it', bound);
  const out = Object.keys(AS12.ROW_SHOWN_OUTSIDE).filter((k) => AS12.rowShownDigest({ ...base, [k]: 'moved' }) !== d0 || AS12.ROW_SHOWN_FIELDS.includes(k) || !String(AS12.ROW_SHOWN_OUTSIDE[k]).trim());
  ok(out.length === 0, 'no field outside it moves it, none is both in and out, each outside row says why', out);
  ok(AS12.shownHolds(base, AS12.askShownDigest(base)) && !AS12.shownHolds(base, AS12.askShownDigest({ ...base, detail: 'C' })) && AS12.shownHolds(base, null) && AS12.shownHolds(base, undefined), 'the one-card page\'s form (q1) is judged as before; no carried word holds (an older page, a script)');
  const memo = AS12.rowShownMemo(), it = { ...base }, m1 = memo(it);
  it.detail = 'A, B or C'; const m2 = memo(it);
  ok(m1 === d0 && m2 === AS12.rowShownDigest(it) && m2 !== d0 && memo(it) === m2, 'the store\'s memo follows an item changed IN PLACE (the store changes its items in place)', [m1, m2]);
  const map = AS12.shownMapOf({ a: 'r1:x', b: 7, c: '' });
  ok(gateOf(map) && map.size === 1 && map.get('a') === 'r1:x' && AS12.shownMapOf(null) === null && AS12.shownMapOf(['r1:x']) === null && AS12.shownMapOf({}) === null, 'a batch\'s carried words: the string ones, else none (today\'s batch)');
}
console.log('§12b THE CENSUS — every field of the store\'s items a row\'s draw reads is in the digest or has its row (a planted read is red)');
{
  // THE UNIVERSE: the fields the store writes on an item (add()'s literal + every write in src/user-todos.js), the snapshot's preview
  // mark (previewOf) and the clear's stamps (src/record-clear.js applyClear); THE READS: `.<field>` in every file a row's draw reads
  const census = (storeSrc, clearSrc, draws, fields, outside) => {
    const lit = ((storeSrc.match(/ {4}const item = \{\n([\s\S]*?)\n {4}\};/) || ['', ''])[1]).split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n');
    const uni = new Set();
    for (const m of lit.matchAll(/(?:^\s*|,\s*|\{\s*)([a-zA-Z_]\w*)(?=\s*(?::|,|\}))/gm)) uni.add(m[1]);
    for (const m of storeSrc.matchAll(/\b(?:existing|item|it)\.(\w+)\s*=(?!=)/g)) uni.add(m[1]);
    for (const m of ((storeSrc.match(/function previewOf\(item\) \{([\s\S]*?)\n\}/) || ['', ''])[1]).matchAll(/\b(\w+): true/g)) uni.add(m[1]);
    for (const m of clearSrc.matchAll(/\brecord\.(\w+)\s*=(?!=)/g)) uni.add(m[1]);
    for (const m of storeSrc.matchAll(/\{ \.\.\.rowOf\(i\), (\w+) \}/g)) uni.add(m[1]);   // row B-5418: what the list lays beside an item as it is sent, never stored
    const read = new Set([...uni].filter((k) => draws.some((s) => new RegExp(`\\.${k}\\b`).test(s))));
    const covered = new Set([...fields, ...Object.keys(outside)]);
    return { uni, read, uncovered: [...read].filter((k) => !covered.has(k)).sort(), dead: [...covered].filter((k) => !read.has(k)).sort() };
  };
  const storeSrc = read('src/user-todos.js'), clearSrc = read('src/record-clear.js'), draws = AS12.ROW_SHOWN_DRAWS.map(read);
  const c = census(storeSrc, clearSrc, draws, AS12.ROW_SHOWN_FIELDS, AS12.ROW_SHOWN_OUTSIDE);
  ok(c.uni.size >= 30 && c.read.size >= 25 && gateOf(c.uni.has('i18n')) && verdictOf(c.uni.has('clearedAt') && c.uni.has('detailTruncated')), `the universe: ${c.uni.size} fields the store, its preview and the clear write; ${c.read.size} of them read by the ${AS12.ROW_SHOWN_DRAWS.length} draw files`, [...c.read].sort());
  ok(c.uncovered.length === 0, 'every field a row reads is in the digest or has its row saying why', c.uncovered);
  ok(c.dead.length === 0, 'no row names a field nothing draws (a digest field no row reads would refuse a press for nothing seen)', c.dead);
  const planted = census(storeSrc + '\n        existing.zzMood = mood;\n', clearSrc, [...draws, 'const m = it.zzMood;'], AS12.ROW_SHOWN_FIELDS, AS12.ROW_SHOWN_OUTSIDE);
  ok(planted.uncovered.length === 1 && planted.uncovered[0] === 'zzMood', 'RED CONTROL: a new field the store writes and a row reads, with no row — red BY NAME', planted.uncovered);
  const cut = census(storeSrc, clearSrc, draws, AS12.ROW_SHOWN_FIELDS.filter((k) => k !== 'i18n'), AS12.ROW_SHOWN_OUTSIDE);
  ok(cut.uncovered.length === 1 && cut.uncovered[0] === 'i18n', 'RED CONTROL: the translation cut from the digest (a zh / ja page\'s words) — red BY NAME', cut.uncovered);
  const deadRow = census(storeSrc, clearSrc, draws, AS12.ROW_SHOWN_FIELDS, { ...AS12.ROW_SHOWN_OUTSIDE, zzNobody: 'planted' });
  ok(deadRow.dead.length === 1 && deadRow.dead[0] === 'zzNobody', 'RED CONTROL: a row for a field nothing reads — dead, by name', deadRow.dead);
}
console.log('§12c the store — the snapshot\'s stamps, the doors judge the tray\'s form, the batches leave a moved id as it is');
{
  const { m } = mkStore();
  const a = m.add('claude:s12', { origin: 'agent', text: 'Deploy now?', detail: 'the build is green', options: ['Yes', 'No'] });
  const long = m.add('claude:s12', { origin: 'agent', text: 'a long one', detail: 'x'.repeat(3000) });
  m.setStatus(long.id, 'done', 'user');
  const snap = m.snapshot(), sa = snap.open.find((i) => i.id === a.id), sl = snap.resolved.find((i) => i.id === long.id);
  ok(gateOf(sa) && sa.rowShown === AS12.rowShownDigest(m.get(a.id)) && gateOf(sl) && verdictOf(sl.detailTruncated === true && sl.rowShown === AS12.rowShownDigest(m.get(long.id))), 'every snapshot item rides with rowShown of the WHOLE item (a resolved row\'s 300-character preview carries the whole one\'s)', [sa && sa.rowShown, sl && sl.rowShown]);
  ok(m.get(a.id).rowShown === undefined && sa !== m.get(a.id), '…on a COPY: the stored item never carries it');
  const drawn = sa.rowShown;
  m.add('claude:s12', { origin: 'agent', text: 'Deploy now?', detail: 'the build is green', options: ['Yes', 'No'] });   // the same words again: a re-ask
  m.add('claude:s12', { origin: 'agent', text: 'Deploy now?', detail: 'the build is green', options: ['Yes', 'No'], urgency: 'high' });
  ok(m.get(a.id).reasks >= 1 && m.get(a.id).urgency === 'high' && AS12.shownHolds(m.get(a.id), drawn), 'THE BOUNDS at the store: a re-ask of the same words and an urgency that moved — the drawn copy still holds', { reasks: m.get(a.id).reasks, urgency: m.get(a.id).urgency });
  m.add('claude:s12', { origin: 'agent', text: 'Deploy now?', detail: 'the build is RED — roll back?', options: ['Roll back', 'Leave it'] });   // refiled: new words under the same id
  let threw = null; try { m.setStatus(a.id, 'done', 'user', { shown: drawn }); } catch (e) { threw = e; }
  ok(gateOf(threw) && threw.code === 'changed_since_shown' && m.get(a.id).status === 'open', 'a press carrying the drawn copy of a REFILED item: changed_since_shown, nothing changed', threw && threw.code);
  const now0 = m.snapshot().open.find((i) => i.id === a.id).rowShown;
  ok(m.setStatus(a.id, 'done', 'user', { shown: now0 }).status === 'done', '…the item as it stands now: the press lands');
  const ids = ['x', 'y', 'z'].map((w) => m.add('claude:s12b', { origin: 'agent', text: 'batch ' + w }).id);
  const shown = new Map(ids.map((id) => [id, m.snapshot().open.find((i) => i.id === id).rowShown]));
  m.add('claude:s12b', { origin: 'agent', text: 'batch y', detail: 'refiled with a detail' });
  const r = m.setStatusMany(ids, 'dismissed', 'user', { shown });
  ok(r.moved.length === 1 && r.moved[0] === ids[1] && r.changed.length === 2 && m.get(ids[1]).status === 'open', '«Mark all seen» with what it drew: the moved one left as it is, named; the rest applied', r);
  const ns = ['n1', 'n2'].map((w) => m.add('accounts', { origin: 'spend', kind: 'notice', text: 'notice ' + w }).id);
  const nshown = new Map(ns.map((id) => [id, m.snapshot().open.find((i) => i.id === id).rowShown]));
  m.add('accounts', { origin: 'spend', kind: 'notice', text: 'notice n2', detail: 'new words' });
  const rn = m.readNotices(ns, true, 'user', { shown: nshown });
  ok(rn.moved.length === 1 && rn.moved[0] === ns[1] && rn.changed.length === 1 && m.get(ns[1]).status === 'open', '«Mark all read» the same: the moved notice left as it is, named', rn);
  ok(m.setStatusMany(['nope'], 'done', 'user').moved.length === 0 && Array.isArray(m.readNotices(['nope'], true, 'user').moved), 'no carried words: as before (an empty moved)');
  m.stop(); m.flush();
}
console.log('§12d the doors over a fake express — the batches answer `moved`, the read-all its `shownAfter`, the item read judges, the reply refuses');
{
  const R2 = require(path.join(REPO, 'src/routes/user-todos-reply.js'));
  const routes = {};
  const app = { post: (p, h) => { routes['POST ' + p] = h; }, get: (p, h) => { routes['GET ' + p] = h; } };
  const { m } = mkStore();
  let sent = 0;
  R2.registerResolveManyRoute(app, { userTodos: m });
  R2.registerItemReadRoute(app, { userTodos: m });
  R2.registerUserTodoReplyRoutes(app, { userTodos: m, activeSessions: new Map(), sendUserInput: () => { sent++; return { ok: true, msgId: 'x' }; }, sessionStatusKey: () => null });
  const call = async (key, { body = {}, params = {}, query = {} } = {}) => { const h = routes[key]; let status = 200, json = null; await h({ params, body, query, headers: {} }, { headersSent: false, status(c) { status = c; return this; }, json(j) { json = j; return this; } }); return { status, json }; };
  const drawnOf = (id) => m.snapshot().open.find((i) => i.id === id).rowShown;
  const ids = ['p', 'q'].map((w) => m.add('claude:s12d', { origin: 'agent', text: 'route ' + w }).id), sh = Object.fromEntries(ids.map((id) => [id, drawnOf(id)]));
  m.add('claude:s12d', { origin: 'agent', text: 'route q', detail: 'refiled' });
  const rm = await call('POST /api/user-todos/resolve-many', { body: { ids, status: 'dismissed', shown: sh } });
  ok(rm.status === 200 && JSON.stringify(rm.json.moved) === JSON.stringify([ids[1]]) && rm.json.changed === 1, 'resolve-many {ids, status, shown} ⇒ {…, moved: [the refiled id]}, the rest applied', rm.json);
  const ns = ['a', 'b'].map((w) => m.add('accounts', { origin: 'spend', kind: 'notice', text: 'route notice ' + w }).id), nsh = Object.fromEntries(ns.map((id) => [id, drawnOf(id)]));
  m.add('accounts', { origin: 'spend', kind: 'notice', text: 'route notice b', detail: 'refiled' });
  const ra = await call('POST /api/user-todos/notices/read-all', { body: { ids: ns, shown: nsh } });
  ok(ra.status === 200 && JSON.stringify(ra.json.moved) === JSON.stringify([ns[1]]) && JSON.stringify(ra.json.changed) === JSON.stringify([ns[0]]) && ra.json.shownAfter[ns[0]] === AS12.rowShownDigest(m.get(ns[0])), 'notices/read-all ⇒ {…, moved, shownAfter: each read notice as THIS press left it}', ra.json);
  const ua = await call('POST /api/user-todos/notices/unread', { body: { ids: [ns[0]], shown: ra.json.shownAfter } });
  ok(ua.status === 200 && ua.json.changed.length === 1 && m.get(ns[0]).status === 'open', '…its Undo with those words: back open', ua.json);
  const one = m.add('claude:s12d', { origin: 'agent', text: 'a grant ask' }).id, d1 = drawnOf(one);
  const g1 = await call('GET /api/user-todos/:id', { params: { id: one }, query: { shown: d1 } });
  m.add('claude:s12d', { origin: 'agent', text: 'a grant ask', detail: 'now for another profile' });
  const g2 = await call('GET /api/user-todos/:id', { params: { id: one }, query: { shown: d1 } });
  const g3 = await call('GET /api/user-todos/:id', { params: { id: one } });
  ok(g1.json.holds === true && g2.json.holds === false && g3.json.holds === undefined && g3.json.rowShown === AS12.rowShownDigest(m.get(one)) && m.get(one).status === 'open', 'GET :id?shown= judges (holds true, then false once refiled) with NOTHING written; without it, rowShown only', [g1.json.holds, g2.json.holds]);
  const rp = await call('POST /api/user-todos/:id/reply', { params: { id: one }, body: { text: 'Yes', shown: d1 } });
  ok(rp.status === 409 && rp.json.code === 'changed_since_shown' && sent === 0 && m.get(one).status === 'open', 'a reply (a chip\'s label) carrying the drawn copy of a refiled item ⇒ 409 changed_since_shown, NOTHING sent', rp.json);
  m.stop(); m.flush();
}
console.log('§12e the setting press names its item — judged BEFORE the value (src/routes/setting-holds.js)');
{
  const SH = require(path.join(REPO, 'src/routes/setting-holds.js'));
  const routes = {};
  const app = { post: (p, h) => { routes['POST ' + p] = h; }, get: (p, h) => { routes['GET ' + p] = h; } };
  const { m } = mkStore();
  const takes = [];
  SH.registerSettingHoldRoutes(app, { holds: { take: async (b) => { takes.push(b); return { ok: true }; }, list: () => [], end: async () => ({ ok: true }) }, userTodos: m });
  const page = { 'sec-fetch-site': 'same-origin' };   // the owner's own page: the stated site decides alone (src/write-origin.js pageVerdict)
  const press = async (body) => { let status = 200, json = null; await routes['POST /api/setting-holds/press']({ body, headers: page, socket: {} }, { status(c) { status = c; return this; }, json(j) { json = j; return this; } }); return { status, json }; };
  const it = m.add('claude:s12e', { origin: 'agent', text: 'raise the ceiling to 20?' }).id, d = m.snapshot().open.find((i) => i.id === it).rowShown;
  const p0 = await press({ key: 'k', value: 20, shown: 10 });
  const p1 = await press({ key: 'k', value: 20, shown: 10, item: it, itemShown: d });
  m.add('claude:s12e', { origin: 'agent', text: 'raise the ceiling to 20?', detail: 'no — to 50 now' });
  const p2 = await press({ key: 'k', value: 20, shown: 10, item: it, itemShown: d });
  const p3 = await press({ key: 'k', value: 20, shown: 10, item: 'ut-gone000000', itemShown: d });
  ok(p0.status === 200 && p1.status === 200 && takes.length === 2, 'no item named (an older page) and an item that holds: the value is taken', [p0.status, p1.status]);
  ok(p2.status === 409 && p2.json.code === 'changed_since_shown' && p3.status === 409 && p3.json.gone === true && takes.length === 2, 'a refiled item and a gone one: 409 changed_since_shown, the value NEVER taken', [p2.json, p3.json]);
  m.stop(); m.flush();
}
console.log('§12f r11006 R2 — the snapshot\'s cost on the loop: the digest kept by the store\'s own mark (a replaced value), the figure before and after');
{
  const fields = AS12.ROW_SHOWN_FIELDS;
  // THE MARK: the store REPLACES a digest field's value whenever it changes it — no write of a digest field's INSIDE in the store
  const storeSrc = read('src/user-todos.js');
  const nested = [...storeSrc.matchAll(new RegExp(`\\b(?:it|item|existing|x|t|rec|r)\\.(?:${fields.join('|')})(?:\\.[\\w$]+|\\[[^\\]]+\\])+\\s*=(?!=)`, 'g'))].map((m) => m[0]);
  ok(nested.length === 0, 'the store never writes INSIDE a digest field (it replaces the value): the mark the memo reads is the store\'s own — a census of src/user-todos.js alone, the memo\'s premise in the store\'s own file; the safety is the refusal\'s drop (r11067 T5, §12i)', nested);
  let canons = 0; const memo = AS12.rowShownMemo({ onCanon: () => { canons++; } });
  // a stand-in tray at its caps: 20 open items in each of 10 conversations + the snapshot's 250 resolved, each detail 8 000 characters
  const tray = []; for (let k = 0; k < 450; k++) tray.push({ id: 'ut-' + String(k).padStart(10, '0'), status: k < 200 ? 'open' : 'done', createdAt: k, text: 'item ' + k, detail: ('words ' + k + ' ').repeat(800).slice(0, 8000), options: k % 3 ? ['A', 'B'] : null, action: k % 5 ? null : { type: 'exit-run-ask', askId: 'a' + k }, kind: 'action' });
  for (const it of tray) memo(it);
  const first = canons; canons = 0;
  for (const it of tray) memo(it);
  ok(first === tray.length && canons === 0, `a broadcast with nothing changed reads NO item again (first pass ${first}, the next ${canons})`, { first, again: canons });
  tray[7] = { ...tray[7] }; tray[7].detail = tray[7].detail + ' more'; canons = 0;
  const d7 = memo(tray[7]); for (const it of tray) memo(it);
  ok(canons === 1 && d7 === AS12.rowShownDigest(tray[7]), 'an item the store changed (a replaced value) is read again — that ONE item', canons);
  // BEFORE = the lined unit's memo (cd5e09bb9), as it was: every item serialized at every broadcast, only the hash saved
  const unitMemo = (() => { const m = new WeakMap(); return (it) => { const canon = JSON.stringify(AS12.rowShownFields(it)); const c = m.get(it); if (c && c.canon === canon) return c.digest; const digest = AS12.rowShownDigest(it); m.set(it, { canon, digest }); return digest; }; })();
  for (const it of tray) unitMemo(it);
  const pass = (f) => { const t = process.hrtime.bigint(); for (let p = 0; p < 20; p++) for (const it of tray) f(it); return Number(process.hrtime.bigint() - t) / 1e6 / 20; };
  const none = pass(AS12.rowShownDigest), before = pass(unitMemo), after = pass(memo);
  console.log(`    · THE FIGURE (said, not judged) — the digests of a tray at its caps (${tray.length} items, 8 000-character details) a broadcast with nothing changed: before ${before.toFixed(2)} ms (the unit's memo: every item serialized, the hash saved; no memo ${none.toFixed(2)} ms), after ${after.toFixed(3)} ms (the store's mark: no item serialized or hashed)`);
  ok(after < before, `the memo's broadcast costs less than serializing every item (${after.toFixed(3)} < ${before.toFixed(2)} ms)`, { none, before, after });
}
console.log('§12g r11006 R3 / r11067 T2 T3 — THE CLOSED LIST OF PRESS DOORS: every write of every page file that draws an item is a row (carries the digest, or held by its own judge and its words, found in that judge)');
{
  // a door's key: its route as written (`${…}` read as `:x`), or — a route held in a variable — that variable's name
  const keyOf = (args) => { const first = String(args.split(/,\s*\{/)[0] || '').trim(); if (!/^[`'"]/.test(first)) return (first.match(/^[\w$.]+/) || [first])[0]; return first.replace(/\$\{[^}]*\}/g, ':x').replace(/^[`'"]|[`'"]$/g, ''); };
  const callArgs = (text, open) => { let d = 0; for (let i = open; i < text.length; i++) { const c = text[i]; if (c === '(') d++; else if (c === ')') { d--; if (d === 0) return text.slice(open + 1, i); } } return ''; };
  // r11067 T3: ANY sender the page has — the two fetch helpers with a method that is not a plain GET / HEAD (a method held in a
  // variable counts: the census cannot know it reads), and the socket's send (keyed `ws:<its type>`)
  const WRITE = /\bmethod\s*:\s*(?!['"`](?:GET|HEAD)['"`])/;
  const doorsIn = (rel, text, all) => {
    const out = [];
    for (const m of text.matchAll(/\b(?:fetchJson|fetch)\s*\(/g)) {
      const args = callArgs(text, m.index + m[0].length - 1);
      if (!WRITE.test(args)) continue;
      const route = keyOf(args);
      if (all || route.startsWith('/api/user-todos')) out.push({ file: rel, route });
    }
    for (const m of text.matchAll(/\b(?:[\w$]+\.)*ws\.send\s*\(/g)) {
      const args = callArgs(text, m.index + m[0].length - 1);
      const ty = (args.match(/\btype\s*:\s*['"`]([\w:-]+)['"`]/) || [])[1];
      if (all) out.push({ file: rel, route: 'ws:' + (ty || '?') });
    }
    return out;
  };
  const DOOR_FILES = AS12.PRESS_DOOR_FILES;
  ok(AS12.ROW_SHOWN_DRAWS.every((f) => DOOR_FILES.includes(f)) && DOOR_FILES.includes('src/lib/vault-paste-box.js'), `r11067 T3: the census reads EVERY file that draws an item (the ${AS12.ROW_SHOWN_DRAWS.length} of the drawn-row list) and the paste box — not three files and one route`, DOOR_FILES);
  const LIB = path.join(REPO, 'src/lib');
  const others = fs.readdirSync(LIB).filter((f) => f.endsWith('.js')).map((f) => `src/lib/${f}`).filter((rel) => !DOOR_FILES.includes(rel));
  const srcs = [...DOOR_FILES, ...others].map((rel) => [rel, read(rel)]);
  const census = (srcList, rows) => {
    const doors = [];
    for (const [rel, text] of srcList) doors.push(...doorsIn(rel, text, DOOR_FILES.includes(rel)));
    const has = (d) => rows.some((r) => r.file === d.file && r.route === d.route);
    const onNo = [...new Set(doors.filter((d) => !has(d)).map((d) => `${d.file} ${d.route}`))];
    const dead = rows.filter((r) => !doors.some((d) => d.file === r.file && d.route === r.route)).map((r) => `${r.file} ${r.route}`);
    return { doors, onNo, dead };
  };
  const c = census(srcs, AS12.PRESS_DOORS);
  ok(c.doors.length >= 40 && c.onNo.length === 0, `every press door of an item (${c.doors.length} writes in the ${DOOR_FILES.length} files that draw an item or answer one, and every other page write to /api/user-todos) is a row of PRESS_DOORS`, c.onNo);
  ok(c.dead.length === 0, 'no row a door no longer carries (dead)', c.dead);
  const HOWS = ['digest', 'held', 'refuses', 'record', 'owner', 'not'];
  const badRows = AS12.PRESS_DOORS.filter((r) => !HOWS.includes(r.how) || (r.how === 'held' && !(r.judge && r.words)) || (r.how !== 'held' && !(r.what || r.judge)));
  ok(badRows.length === 0, 'each row says how it holds — «carries the digest», «held by <its own judge>, which refuses a moved ask as <its words>», refuses only, an act by its record, named for its owner, or not an item press', badRows);
  // r11067 T2 — THE LIST'S WORDS ARE TRUE: each word a row names is a code its judge's file says (quoted there), or the row is red
  const judgeFileOf = (r) => (String(r.judge || '').match(/src\/[\w/.-]+\.js/) || [])[0] || null;
  const saysWord = (txt, w) => ["'", '"', '`'].some((q) => txt.includes(q + w + q));
  const wordsOff = (rows) => rows.filter((r) => r.words).flatMap((r) => {
    const f = judgeFileOf(r);
    if (!f || !fs.existsSync(path.join(REPO, f))) return [`${r.route}: its judge names no file of the tree (${r.judge})`];
    const txt = read(f);
    return String(r.words).split('/').map((w) => w.trim()).filter((w) => !w || !saysWord(txt, w)).map((w) => `${r.route}: «${w}» is not a word of ${f}`);
  });
  const off = wordsOff(AS12.PRESS_DOORS);
  ok(off.length === 0 && AS12.PRESS_DOORS.filter((r) => r.words).length >= 18, `r11067 T2: every word a held or owner row names is a code its judge's own file says (${AS12.PRESS_DOORS.filter((r) => r.words).length} rows)`, off);
  const offRed = wordsOff([{ file: 'src/lib/user-todos-actions.js', route: '/api/exits/asks/:x', how: 'held', judge: 'src/exit-proxy.js answerAsk', words: 'ask_unknown / session-gone' }]);
  ok(offRed.length === 1 && offRed[0].includes('«session-gone»'), 'RED CONTROL (T2): a word its judge does not say (the exit row\'s old «session-gone», read against its own judge) — red by name', offRed);
  const planted = census(srcs.map(([rel, text]) => [rel, rel === 'src/lib/user-todos-actions.js' ? text + "\nconst zz = () => fetchJson(`/api/zz/planted/${encodeURIComponent(1)}`, { method: 'POST', body: '{}' });\n" : text]), AS12.PRESS_DOORS);
  ok(planted.onNo.length === 1 && planted.onNo[0] === 'src/lib/user-todos-actions.js /api/zz/planted/:x', 'RED CONTROL: a new press door with no row — red BY NAME', planted.onNo);
  const plantedWin = census(srcs.map(([rel, text]) => [rel, rel === 'src/lib/inbox-window.js' ? text + "\nconst zzw = (id) => fetchJson(`/api/exits/asks/${encodeURIComponent(id)}`, { method: 'POST', body: '{}' });\n" : text]), AS12.PRESS_DOORS);
  ok(plantedWin.onNo.length === 1 && plantedWin.onNo[0] === 'src/lib/inbox-window.js /api/exits/asks/:x', 'RED CONTROL (r11067 T3): a press planted in the For-you window to an ask\'s own door — red by name (the census before read three files and one route)', plantedWin.onNo);
  const plantedWs = census(srcs.map(([rel, text]) => [rel, rel === 'src/lib/chat-needs-card.js' ? text + "\nconst zzs = (app) => app.ws.send({ type: 'zz-planted', id: 1 });\n" : text]), AS12.PRESS_DOORS);
  ok(plantedWs.onNo.length === 1 && plantedWs.onNo[0] === 'src/lib/chat-needs-card.js ws:zz-planted', 'RED CONTROL (r11067 T3): a socket send planted in the chat\'s needs card — red by name', plantedWs.onNo);
  const deadC = census(srcs, [...AS12.PRESS_DOORS, { file: 'src/lib/user-todos-actions.js', route: '/api/zz/gone', how: 'digest', what: 'planted' }]);
  ok(deadC.dead.length === 1 && deadC.dead[0].endsWith('/api/zz/gone'), 'RED CONTROL: a row no door carries — dead, by name', deadC.dead);
  ok(verdictOf(read('docs/kb-file-structure.md').includes('PRESS_DOORS')), 'the kb\'s sentence of the law reads from the list (src/ask-shown.js PRESS_DOORS)');
}
console.log('§12h r11006 THE MUST at the hub — the reply\'s «replying» mark stands until its answer is WRITTEN');
{
  const R2 = require(path.join(REPO, 'src/routes/user-todos-reply.js'));
  const routes = {};
  const app = { post: (p, h) => { routes['POST ' + p] = h; }, get: () => {} };
  const { m } = mkStore();
  R2.registerUserTodoReplyRoutes(app, { userTodos: m, activeSessions: new Map(), sendUserInput: () => ({ ok: true, msgId: 'x' }), sessionStatusKey: () => null });
  const mkRes = () => { const L = {}; return { headersSent: false, writableFinished: false, code: 200, body: null, status(c) { this.code = c; return this; }, json(j) { this.body = j; this.headersSent = true; return this; }, once(ev, fn) { (L[ev] = L[ev] || []).push(fn); }, fire(ev) { if (ev === 'finish') this.writableFinished = true; for (const fn of L[ev] || []) fn(); } }; };
  const id = m.add('claude:s12h', { origin: 'agent', text: 'one reply, however it is sent' }).id;
  const press = (res) => routes['POST /api/user-todos/:id/reply']({ params: { id }, body: { text: 'yes' }, headers: {} }, res);
  const r1 = mkRes(); press(r1);
  const r2 = mkRes(); press(r2);
  ok(r2.code === 409 && gateOf(r2.body) && r2.body.code === 'reply_in_flight', 'a second request while the first\'s answer is not yet WRITTEN: reply_in_flight 409 — nothing sent', r2.body);
  r1.fire('finish');
  const r3 = mkRes(); press(r3);
  ok(gateOf(r3.body) && r3.body.code !== 'reply_in_flight', 'once the first answer is written the mark is gone — a later press is a press of its own', r3.body);
  r3.fire('finish');
  // 主开发 r11067 T1 — THE MARK CANNOT STAND FOR GOOD: an answer whose socket was already gone when the mark's listeners were laid
  // (destroyed, or its socket destroyed) never says «finish» or «close» — the mark is released at once
  const goneRun = (Mod, setGone) => {
    const rt = {};
    Mod.registerUserTodoReplyRoutes({ post: (p, h) => { rt['POST ' + p] = h; }, get: () => {} }, { userTodos: m, activeSessions: new Map(), sendUserInput: () => ({ ok: true, msgId: 'x' }), sessionStatusKey: () => null });
    const pr = (res) => rt['POST /api/user-todos/:id/reply']({ params: { id }, body: { text: 'yes' }, headers: {} }, res);
    const first = mkRes(); setGone(first); pr(first);
    const next = mkRes(); pr(next); next.fire('finish');
    return { first: first.body && first.body.code, next: next.body && next.body.code };
  };
  const gD = goneRun(R2, (r) => { r.destroyed = true; }), gS = goneRun(R2, (r) => { r.socket = { destroyed: true }; });
  ok(gateOf(gD.first) && gD.next !== 'reply_in_flight' && gS.next !== 'reply_in_flight', 'r11067 T1: a reply whose answer was already destroyed (or its socket) leaves NO mark — the next reply to the item is a press of its own, never «still being sent» until a restart', { gD, gS });
  const relR = 'src/routes/user-todos-reply.js', srcR = read(relR);
  const NEW_REL = "  const answerGone = (res) => !res || typeof res.once !== 'function' || !!res.writableFinished || !!res.destroyed || !!res.closed || !!(res.socket && res.socket.destroyed);\n  const releaseAt = (res, id) => { let gone = false; const go = () => { if (!gone) { gone = true; replying.delete(id); } }; if (answerGone(res)) go(); else { res.once('finish', go); res.once('close', go); } };";
  const OLD_REL = "  const releaseAt = (res, id) => { let gone = false; const go = () => { if (!gone) { gone = true; replying.delete(id); } }; if (res && typeof res.once === 'function' && !res.writableFinished) { res.once('finish', go); res.once('close', go); } else go(); };";
  ok(verdictOf(srcR.includes(NEW_REL)), 'T1 control needle exists (a control that cannot be built proves nothing)');
  const MUT1 = mutantCopies('inbox-reply-t1', REPO);
  const Tip = MUT1.load(relR, srcR.replace(NEW_REL, OLD_REL), 'tip-release');
  const gR = goneRun(Tip, (r) => { r.destroyed = true; });
  ok(gR.next === 'reply_in_flight', 'RED CONTROL (T1, the tip\'s release): the mark of a reply whose socket was gone stands for good — the next reply is refused «still being sent»', gR);
  for (const row of copiesCensus(MUT1.files, MUT1.dir, REPO, { label: '§12h ' })) ok(verdictOf(row.pass), row.name, row.detail);
  m.stop(); m.flush();
}
console.log('§12i r11067 T5 — A PRESS IS NEVER REFUSED TWICE FOR THE SAME UNCHANGED ITEM: a refusal by the digest drops the item\'s remembered digest');
{
  const run = (Mgr) => {
    const m = new Mgr({ dataDir: tmpdir(), onChange: () => {}, expirySweepMs: 0 });
    const id = m.add('claude:s12i', { origin: 'agent', text: 'S12i pick one', options: ['A', 'B'] }).id;
    const stamp = () => (m.snapshot().open.find((i) => i.id === id) || {}).rowShown;
    const s1 = stamp();
    m.get(id).options.push('C');   // A WRITE PLANTED INSIDE A FIELD — no such write stands in the store today; the cure does not rest on that
    const s1b = stamp(), fresh = AS12.rowShownDigest(m.get(id));
    const pressOn = (shown) => { try { m.setStatus(id, 'done', 'user', { shown }); return 'landed'; } catch (e) { return e.code || e.message; } };
    const first = pressOn(s1b);
    const s2 = stamp();   // the list read again
    const second = pressOn(s2);
    m.stop(); m.flush();
    return { s1, s1b, fresh, s2, first, second };
  };
  const real = run(UserTodoManager);
  ok(real.s1b === real.s1 && real.fresh !== real.s1 && real.first === 'changed_since_shown', 'a write planted INSIDE a field: the snapshot still carries the old stamp (the memo reads references), the judge computes it fresh — the press on it is refused', real);
  ok(real.s2 === real.fresh && real.second === 'landed', 'THE REFUSAL DROPPED THE ITEM\'S REMEMBERED DIGEST: the list read again carries what the judge computes, and the next press LANDS', real);
  const relS = 'src/user-todos.js', srcS = read(relS);
  const DROP = "    if (!ok && item && this._rowShown && typeof this._rowShown.forget === 'function') this._rowShown.forget(item);   // r11067 T5: the refusal drops the remembered digest\n";
  ok(verdictOf(srcS.includes(DROP)), '§12i control needle exists');
  const MUT5 = mutantCopies('inbox-reply-t5', REPO);
  const Tip5 = MUT5.load(relS, srcS.replace(DROP, ''), 'no-drop');
  const red = run(Tip5.UserTodoManager);
  ok(red.first === 'changed_since_shown' && red.s2 === red.s1 && red.second === 'changed_since_shown', 'RED CONTROL (T5, the tip: no drop): the copy read again carries the same stale stamp and the second press is refused too — the person can never act on it', red);
  for (const row of copiesCensus(MUT5.files, MUT5.dir, REPO, { label: '§12i ' })) ok(verdictOf(row.pass), row.name, row.detail);
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
