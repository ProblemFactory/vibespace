#!/usr/bin/env node
// ONE TEXT PER FREE-TEXT COMMAND (lane cli-one-text-arg, the owner 2026-10-14; gate row `test-cli-one-text`, fast).
// An agent's Lark reply reached the person cut mid-sentence: an inner `"` closed the shell string, so the shell handed
// vibespace-channels three words; it sent the first and DROPPED the rest without a word. vibespace-msg send did the same;
// vibespace-ask and vibespace-task progress / backlog-add JOINED the words (the quotes lost, the bug hidden). The rule the
// four agent CLIs now share is PURE src/agent-cli-text.js (a checkout reads it there; a host its boot-time copy
// agent-cli-text.js beside the CLIs). This suite gates it:
//   §1 the PURE rule: chars (code points), takeDoors, textOf, positionals, strayRefusal (the brief's sentence), sentLine
//   §2 THE CENSUS: every command of the four CLIs' usage tables (grep-derived) has a verdict — one-text (refuses a stray
//      word, takes --text-file / --text -, echoes the count) / guard (refuses a stray word, no text of its own) / lookup /
//      members / name / no-text — a usage command without a row, or a row without a command, is red
//   §3 every one-text / guard command against a FAKE route (a loopback server that counts calls): a stray word ⇒ exit 2,
//      the named sentence quoting the first stray word, ZERO requests; the same words as ONE argument ⇒ exit 0, the route
//      got them whole, `sent: N characters` printed
//   §4 the doors: --text-file and --text - round-trip quotes / newlines / CJK / $( ) / backticks byte for byte (ONE trailing
//      newline trimmed); --detail-file on ask / task; a text given twice, a missing file, nothing piped in ⇒ refused, 0 sent
//   §5 the echo is the ROUTE's count: a route that kept fewer ⇒ the cut is said; an older route (no chars) ⇒ the CLI's own
//   §6 CONTROLS: copies without the stray scan reproduce the incident (exit 0, the first piece sent, the rest dropped) and
//      the pre-fix join (ask) — each RED under §3's judge; a host layout finds the copy beside it, and without it REFUSES
//   §7 the wiring: the routes answer chars, the boot-time copy, AGENT_TOOLS, .gitignore, the usage + manual lines
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1200) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');

const ROOT = scratch('cli-one-text');
const cleanup = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });

const T = require(path.join(REPO, 'src/agent-cli-text.js'));
const CLI = (n) => path.join(REPO, 'data/bin/vibespace-' + n);

console.log('§1 the PURE rule (src/agent-cli-text.js)');
{
  ok(T.chars('若对照') === 3 && T.chars('a😀b') === 3 && T.chars('') === 0 && T.chars(null) === 0, 'chars counts code points (CJK = 1, an emoji = 1, never UTF-16 units)');
  ok(T.trimOnce('x\n\n') === 'x\n' && T.trimOnce('x\r\n') === 'x' && T.trimOnce('x') === 'x', 'a file\'s text loses ONE trailing newline, nothing else');
  const d = T.takeDoors(['g-1', '--text', '-', '--wake'], ['text']);
  ok(JSON.stringify(d.argv) === '["g-1","--wake"]' && d.doors.text.stdin === true && !d.error, '--text - is the stdin door; the rest of argv keeps its order');
  const f = T.takeDoors(['--text-file=/x/y', 'a'], ['text']);
  ok(f.doors.text.file === '/x/y' && JSON.stringify(f.argv) === '["a"]', '--text-file=<path> (the = form) is the file door');
  ok(T.takeDoors(['--text', 'hi'], ['text']).doors.text.value === 'hi', '--text <words> is the text as one argument');
  ok(verdictOf(/given twice/.test(T.takeDoors(['--text', 'a', '--text-file', 'b'], ['text']).error || '')), 'two doors for one text are refused');
  ok(verdictOf(/only one text can come from stdin/.test(T.takeDoors(['--text', '-', '--detail-file', '-'], ['text', 'detail']).error || '')), 'two stdin doors are refused');
  ok(verdictOf(/needs a value/.test(T.takeDoors(['--text-file'], ['text']).error || '')), 'a door without its value is refused');
  ok(JSON.stringify(T.takeDoors(['--detail-file', 'p'], ['text']).argv) === '["--detail-file","p"]', 'a door the command does not have stays in argv (the stray scan names it)');
  ok(verdictOf(/given twice/.test(T.textOf('typed', { file: 'p', flag: '--text-file' }, {}).error || '')), 'the argument AND a door ⇒ refused (given twice)');
  ok(verdictOf(/nothing is piped in/.test(T.readDoor({ stdin: true, flag: '--text' }, { stdinIsTTY: true }).error || '')), 'stdin that is a terminal (or /dev/null) is refused, never waited on');
  ok(verdictOf(/no such file/.test(T.readDoor({ file: '/nope', flag: '--text-file' }, { readFile: () => { const e = new Error('x'); e.code = 'ENOENT'; throw e; } }).error || '')), 'a missing file is named');
  const pos = T.positionals(['lark/oc_1', 'first', 'vs', '--to', 'om_1', '--why', 'w', '--in-thread', 'tail', '--all', 'x'], { valued: ['--why'], optional: ['--to', '--in-thread'], bare: ['--all'] });
  ok(JSON.stringify(pos.map((p) => p.word)) === '["lark/oc_1","first","vs","x"]', 'positionals: a valued flag takes the next word, an optional one takes it unless it is a flag, a bare one none', pos);
  const unk = T.positionals(['acct', 'text', '--subject', 'S'], { valued: [] });
  ok(gateOf(unk[2]) && unk[2].word === 'S' && unk[2].after === '--subject', 'positionals: a word after a flag the verb does not know carries that flag (`after`)');
  const s = T.strayRefusal({ tool: 'vibespace-channels reply', strays: ['vs', '人员名单会对不上'] });
  ok(s === 'vibespace-channels reply: refused — a message is ONE argument — 2 more words followed it ("vs", …): a quote in the text probably closed early; put the text in a file (--text-file <path>) or on stdin (--text -), or escape the inner quotes — nothing was sent', 'THE sentence (the brief\'s words): the count, the first stray word quoted, the likely cause, both doors', s);
  ok(verdictOf(/1 more word followed it \("tail"\)/.test(T.strayRefusal({ tool: 't', strays: ['tail'] }))), 'one stray word: singular, no ellipsis');
  ok(verdictOf(/"--subject" is not an option of vibespace-channels reply/.test(T.strayRefusal({ tool: 'vibespace-channels reply', strays: ['--subject'] }))), 'a stray FLAG is named as a flag the command does not take');
  ok(T.strayRefusal({ tool: 't', strays: [] }) === null, 'nothing stray ⇒ no refusal');
  ok(T.sentLine({ chars: 412 }, 'x'.repeat(412)) === 'sent: 412 characters', 'the echo: sent: N characters (the route\'s count)');
  ok(T.sentLine({ chars: 10 }, 'y'.repeat(25)) === 'sent: 10 characters — 25 were given: the last 15 were CUT', 'a route that kept fewer ⇒ the cut is SAID');
  ok(T.sentLine({}, '若对照') === 'sent: 3 characters', 'an older route without chars ⇒ the CLI\'s own count');
  ok(T.sentLine({ chars: 3, detailChars: 2 }, 'abc', 'de ') === 'sent: 3 characters + --detail 2', 'a --detail count rides the same line');
  // lane bl-msg B-3e61: a route that names what the secret belt MASKED is told that — never «the last N were CUT» (four sightings read the count as a length cap)
  const MASKED_LINE = 'sent: 30 characters — the secret belt masked the value at «session:», «data-key=» (each now «redacted»)';
  ok(T.sentLine({ chars: 30, masked: ['session:', 'data-key='] }, 'y'.repeat(36)) === MASKED_LINE, 'a route that names what its belt masked ⇒ the line SAYS the mask and where, and no cut');
  ok(gateOf(T.sentLine({ chars: 30, masked: [] }, 'y'.repeat(36)).endsWith('the last 6 were CUT')) && verdictOf(T.sentLine({ chars: 30, masked: [7, ''] }, 'y'.repeat(36)).endsWith('the last 6 were CUT')), '…an empty or malformed masked list changes nothing (the cut is still said)');
  {
    const { mutantCopies } = await import('./mutant-copy.mjs');
    const tsrc = fs.readFileSync(path.join(REPO, 'src/agent-cli-text.js'), 'utf8');
    const T0 = mutantCopies('blm-cli', REPO).load('src/agent-cli-text.js', editAnchor(tsrc, '  else if (said.length) line +=', '  else if (false) line +=', "src/agent-cli-text.js"), 'no-masked');   // B-4f7f: the heads' branch now follows the count's
    ok(verdictOf(T.sentLine({ chars: 30, masked: ['a:'], maskedMore: true }, 'y'.repeat(36)).includes('«a:» and more (each')), '…a ninth mask is said as «and more»');
    ok(gateOf(tsrc.includes('  else if (said.length) line +=')) && verdictOf(T0.sentLine({ chars: 30, masked: ['session:'] }, 'y'.repeat(36)).endsWith('were CUT')), 'RED CONTROL (the masked branch removed): the mask is read as a CUT again — the leg above goes red');
  }
  // B-4f7f (主开发 r2804): a route that COUNTS the spans its scrub changed ⇒ the sender is told HOW MANY (a count, never the words),
  // with or without a head to name — so a sender knows that what arrived is not what it wrote
  {
    const both = T.sentLine({ chars: 30, masked: ['session:'], scrubbed: 3 }, 'y'.repeat(36));
    const bare = T.sentLine({ chars: 30, masked: [], scrubbed: 1 }, 'y'.repeat(36));
    ok(both === 'sent: 30 characters — the secret belt changed 3 spans of it to «redacted», so what arrived is not what you wrote (a value at «session:»)'
      && bare === 'sent: 30 characters — the secret belt changed 1 span of it to «redacted», so what arrived is not what you wrote' && !/CUT/.test(both + bare),
      'B-4f7f: a route that counts the spans its scrub changed ⇒ the line SAYS how many (3, with its head; 1 with no head to name), never a cut', JSON.stringify([both, bare]));
    ok(gateOf(T.sentLine({ chars: 30, masked: ['session:'], scrubbed: 0 }, 'y'.repeat(36)).endsWith('(each now «redacted»)')) && verdictOf(T.sentLine({ chars: 30, scrubbed: 'x' }, 'y'.repeat(36)).endsWith('were CUT')),
      '…a count of 0 or a malformed one changes nothing: the heads as before, else the cut');
    const { mutantCopies: mc } = await import('./mutant-copy.mjs');
    const tsrc2 = fs.readFileSync(path.join(REPO, 'src/agent-cli-text.js'), 'utf8');
    const T1 = mc('b4f7f-cli', REPO).load('src/agent-cli-text.js', editAnchor(tsrc2, '  if (spans) line +=', '  if (false) line +=', "src/agent-cli-text.js"), 'no-count');
    const red = T1.sentLine({ chars: 30, masked: [], scrubbed: 2 }, 'y'.repeat(36));
    ok(!/changed 2 spans/.test(red) && verdictOf(/were CUT/.test(red)), 'RED CONTROL (the count branch removed, a copy): the sender is told nothing about the 2 changed spans — the leg above goes red', red);
  }
  // …on EVERY road a member's message is sent by: the send's answer and the dispatch's answer carry the engine's count
  {
    const AR = require(path.join(REPO, 'src/agent-routes.js'));
    const post = { group: { id: 'g-1', name: 'lane', pair: true }, pairCreated: false, woke: [], refused: [], later: [], message: { text: 'a «redacted» b «redacted»' }, masked: ['session:'], scrubbed: 2 };
    const sent = AR.msgSendAnswer(post), none = AR.msgSendAnswer({ ...post, scrubbed: 0 });
    const disp = AR.dispatchAnswer({ post, record: { why: '', target: null, wake: {} }, replay: false, attempt: null });
    ok(sent.scrubbed === 2 && disp.scrubbed === 2 && !('scrubbed' in none), 'B-4f7f: the SEND answer and the DISPATCH answer both carry the count (2); a post that changed nothing carries none', JSON.stringify({ sent: sent.scrubbed, dispatch: disp.scrubbed, none: none.scrubbed }));
  }
}

// ── the FAKE route: counts every call, answers each path in the shape its CLI prints; `chars` = what it got, counted
const FAKE = { calls: [], mode: 'count', card: null };   // card (§8, r12616): every filing answer carries it, as the hub's does
const kept = (t) => (FAKE.mode === 'cut' ? [...String(t)].slice(0, 10).join('') : String(t));
const counted = (t) => (FAKE.mode === 'none' ? {} : FAKE.mode === 'masked' ? { chars: T.chars(String(t).replace(/session:\S+/, 'session:«redacted»')), masked: ['session:'] } : FAKE.mode === 'scrubbed' ? { chars: T.chars(String(t).replace(/session:\S+/, 'session:«redacted»').replace(/token=\S+/, 'token=«redacted»')), masked: ['session:'], scrubbed: 2 } : { chars: T.chars(kept(t)) });   // lane bl-msg B-3e61: a route that names what its belt masked
const srv = http.createServer((req, res) => {
  let b = '';
  req.on('data', (c) => { b += c; });
  req.on('end', () => {
    let body = {}; try { body = JSON.parse(b || '{}'); } catch { }
    const u = new URL(req.url, 'http://x');
    FAKE.calls.push({ method: req.method, path: u.pathname, body, q: Object.fromEntries(u.searchParams) });
    const p = u.pathname;
    let j = { error: 'no such fake route ' + p };
    if (p === '/api/agent/msg/send' && FAKE.mode === 'job-no-pair') { res.statusCode = 403; j = { error: 'no direct group with "gamma" exists yet, and a job token never creates one', code: 'job-token', why: 'no-pair', target: { conversationId: 'e2e00000-0000-4000-8000-00000000c0c0', name: 'gamma' }, pairs: 2 }; }   // fb-f48717393b
    else if (p === '/api/agent/msg/send' && FAKE.mode === 'job-no-pair-noname') { res.statusCode = 403; j = { error: 'no direct group with "e2e00000-0000-4000-8000-00000000c0c1" exists yet, and a job token never creates one', code: 'job-token', why: 'no-pair', target: { conversationId: 'e2e00000-0000-4000-8000-00000000c0c1', name: 'e2e00000-0000-4000-8000-00000000c0c1' }, pairs: 0 }; }   // line 826's round: a session with no name
    else if (p === '/api/agent/msg/send' && FAKE.mode === 'job-other') { res.statusCode = 403; j = { error: 'a job token never creates a group', code: 'job-token' }; }
    else if (p === '/api/agent/msg/send') j = { posted: true, group: { id: 'g-1', name: 'G', pair: false }, woke: [], refused: [], nextTurn: [], ...counted(body.text) };
    else if (p === '/api/agent/msg/dispatch') j = { dispatched: true, posted: true, group: { id: 'g-1', name: 'G', pair: true }, record: { compacted: false, why: 'idle', wake: { billed: false, reason: 'fake' } }, ...counted(body.text) };
    else if (p === '/api/agent/user-todo' && body.add) j = { success: true, item: { id: 't-1', text: kept(body.add.text), ...(body.add.detail ? { detail: body.add.detail } : {}) }, ...counted(body.add.text), ...(body.add.detail ? { detailChars: T.chars(body.add.detail) } : {}) };
    else if (p === '/api/agent/user-todo') j = { success: true, items: [] };
    else if (p === '/api/agent/task-progress') j = { success: true, entry: { id: 'P-1' }, ...counted(body.note), ...(body.detail ? { detailChars: T.chars(body.detail) } : {}) };
    else if (p === '/api/agent/task-backlog' && body.add !== undefined) j = { success: true, item: { id: 'B-1111', text: String(body.add).trim(), status: 'open' }, backlog: [], ...counted(body.add) };
    else if (p === '/api/agent/task-backlog' && body.edit !== undefined) j = { success: true, item: { id: 'B-1111', text: body.text }, backlog: [], ...(body.text !== undefined ? counted(body.text) : {}) };
    else if (p === '/api/agent/group-admin') j = { group: { id: 'T-1', title: 't', sessions: 0 } };
    else if (p === '/api/agent/channels/reply') j = { ok: true, proposal: { id: 'pr-1', state: 'awaiting-approval', policy: { reasons: [] }, placement: 'chat', ...(FAKE.mode === 'plain' ? { plainText: { marks: ['**', '#'] } } : {}) }, ...counted(body.text) };   // r6017: `plain` = a channel whose row carries text plain
    else if (p === '/api/agent/channels/compose') j = { ok: true, proposal: { id: 'pr-2', state: 'awaiting-approval', policy: { reasons: [] }, compose: { to: ['a@example.com'] }, ...(FAKE.mode === 'plain' ? { plainText: { marks: ['**', '#'] } } : {}) }, ...counted(body.text) };
    else if (p === '/api/agent/channels/request') j = { ok: true, request: { id: 'rq-1' }, ...counted(body.why) };
    else if (p === '/api/agent/channels/react') j = { ok: true, proposal: { id: 'pr-3', state: 'awaiting-approval', reaction: { op: 'add', key: body.key, msg: body.msg } } };
    else if (/^\/api\/agent\/channels\/proposals\/[^/]+\/withdraw$/.test(p)) j = { ok: true, proposal: { id: 'pr-1' } };
    else if (p === '/api/agent/channels/search') j = { ok: true, results: [], covered: 0 };
    else if (p === '/api/agent/feedback') j = { report: { id: 'fb-1' }, ...counted(body.text) };   // r6135: the feedback tool
    else if (p === '/api/agent/feedback/mine') j = { reports: [] };
    else if (p === '/api/agent/vault/secret-request') j = { ok: true, filed: 'asked the user', target: {}, requestId: 'vr-1' };   // §8: the vault's paste request
    else if (/^\/api\/agent\/channels\/proposals\/[^/]+\/resend$/.test(p)) j = { ok: true, proposal: { id: 'pr-6', state: 'awaiting-approval' } };   // r12720 (a): resend
    else if (p === '/api/agent/channels/recall') j = { ok: true, proposal: { id: 'pr-5', state: 'awaiting-approval', recall: { msg: body.msg } } };   // §8b
    else if (p === '/api/agent/channels/watch' && (body.args || []).some((a, i, xs) => a === '--card-address' && !['--why', '--mode', '--keyword', '--subject', '--cap', '--match'].includes(xs[i - 1]))) { res.statusCode = 400; j = { error: 'unknown flag --card-address — watch takes --mode …', code: 'unknown-flag' }; }   // §8c: the hub's grammar, as it judges an unknown rule word
    else if (p === '/api/agent/channels/watch' && (body.args || []).includes('wake')) j = { proposed: true, filed: 'a wake request is in the user\'s tray', request: { id: 'wr-1' }, dailyWakeCap: 3, target: body.target };   // §8b: the wake watch
    // lane bl-mail (r6017): watch's grammar is the SERVER's — it refuses a flag it does not know by name (src/channel-watch-spec.js)
    else if (p === '/api/agent/channels/watch' && (body.args || []).includes('--bogus')) { res.statusCode = 400; j = { error: 'unknown flag --bogus — watch takes --mode …', code: 'unknown-flag' }; }
    if (FAKE.card && j && !j.error && /^\/api\/agent\/(user-todo|channels\/(reply|compose|request|react|recall|watch)|vault\/secret-request)$/.test(p) && (p !== '/api/agent/user-todo' || body.add)) j.card = FAKE.card;   // §8
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(j));
  });
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const API = `http://127.0.0.1:${srv.address().port}`;
/** run a CLI: `input` = its stdin (a pipe; null = /dev/null); → { code, out, err, calls } (the calls made by THIS run) */
const run = (file, args, { input = '', mode = 'count', cwd = ROOT } = {}) => new Promise((resolve) => {
  FAKE.mode = mode;
  const before = FAKE.calls.length;
  const c = spawn(process.execPath, [file, ...args], { cwd, env: { PATH: process.env.PATH, HOME: ROOT, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: 'vsst_onetext' }, stdio: [input === null ? 'ignore' : 'pipe', 'pipe', 'pipe'] });
  let out = '', err = '';
  c.stdout.on('data', (d) => { out += d; });
  c.stderr.on('data', (d) => { err += d; });
  if (input !== null) c.stdin.end(input);
  const t = setTimeout(() => c.kill('SIGKILL'), 15000);
  c.on('close', (code) => { clearTimeout(t); resolve({ code, out, err, calls: FAKE.calls.slice(before) }); });
});

// ── §2 THE CENSUS — the commands each usage table names (grep-derived), each with its verdict
// one-text: [verdict, the argv BEFORE the text, the argv AFTER it, the route + how it holds the text]
// guard:    [verdict, an argv whose last words are stray (a --why / a query whose quote closed early)]
const SENT = {
  msg: (b) => b.text, dispatch: (b) => b.text, ask: (b) => b.add && b.add.text, progress: (b) => b.note, backlogAdd: (b) => b.add,
  reply: (b) => b.text, compose: (b) => b.text, request: (b) => b.why,
};
const VERDICTS = {
  'msg send': ['one-text', 'msg', ['send', 'g-1'], ['--wake'], '/api/agent/msg/send', SENT.msg, 'a message to an agent or a group'],
  'msg dispatch': ['one-text', 'msg', ['dispatch', 'worker-1'], [], '/api/agent/msg/dispatch', SENT.dispatch, 'a brief (also --file <path>, as before)'],
  'msg list': ['no-text', 'the sessions you can message'], 'msg group list': ['no-text', 'your groups'], 'msg read': ['no-text', 'a group id + --before / --limit'], 'msg stash': ['no-text', 'nothing — its own conversation\'s waiting messages, read now (r10175 (1))'],
  'msg withdraw': ['lookup', 'an agent or a group, then message numbers — a stray word is none of the caller\'s messages, said by name; nothing is taken back for it (B-0ec4)'],
  'msg group create': ['members', 'a name + members — a stray word is a MEMBER the server refuses by name (not-found / unreachable), nothing posted; --context is a flag'],
  'msg group invite': ['members', 'members — the same: a stray word is a member the server refuses by name'],
  'msg group leave': ['no-text', 'a group id'], 'msg group kick': ['no-text', 'a group id + a member'], 'msg group archive': ['no-text', 'a group id'], 'msg group notify': ['no-text', 'a group id + a mode the server checks'],
  'msg group rename': ['name', 'the new name is the rest JOINED on purpose (a name, ≤ 80 chars) and the answer echoes it whole (renamed to "…")'],
  'channels reply': ['one-text', 'channels', ['reply', 'lark/oc_1'], ['--to', 'om_1', '--why', 'answer'], '/api/agent/channels/reply', SENT.reply, 'a message to a person — THE incident'],
  'channels compose': ['one-text', 'channels', ['compose', 'gmail-1', '--to', 'a@example.com', '--subject', 'Hi'], [], '/api/agent/channels/compose', SENT.compose, 'a NEW message (it took the LAST free word — a quote that closed early sent only the tail)'],
  'channels request': ['one-text', 'channels', ['request', 'lark/oc_1'], [], '/api/agent/channels/request', SENT.request, 'the reason the user reads'],
  'channels react': ['guard', 'channels', ['react', 'lark/oc_1', 'om_1', 'THUMBSUP', '--why', 'because', 'vs', 'that'], 'its --why (a word after the emoji key)'],
  'channels unreact': ['guard', 'channels', ['unreact', 'lark/oc_1', 'om_1', 'THUMBSUP', '--why', 'because', 'vs'], 'its --why'],
  'channels withdraw': ['guard', 'channels', ['withdraw', 'pr-1', '--why', 'because', 'vs'], 'its --why (a word after the id)'],
  // lane channels-proposals-recall: the list takes no text; a recall's --why is guarded like withdraw's (a word after the id)
  'channels proposals': ['no-text', 'none (--all is a flag)'],
  'channels resend': ['no-text', 'none (the proposal id is a lookup)'],   // lane bl-msg B-da74
  'channels recall': ['guard', 'channels', ['recall', 'lark/oc_1', 'om_1', '--why', 'because', 'vs'], 'its --why (a word after the message id)'],
  'channels search': ['guard', 'channels', ['search', 'two', 'words'], 'the query — never a narrower search than the one typed'],
  'channels list': ['no-text', 'conversations'], 'channels read': ['no-text', 'a conversation + flags'], 'channels attachment': ['no-text', 'a message id + an attachment id'], 'channels refresh': ['no-text', 'a conversation'],
  'channels status': ['no-text', 'an id'], 'channels watch': ['no-text', 'rule flags the SERVER parses (src/channel-watch-spec.js refuses an unexpected word by name)'],
  'channels watches': ['no-text', 'none'], 'channels unwatch': ['no-text', 'a target'],
  // lane pod-oauth-callback: an account TYPE (lark / gmail …) — no text; a word after it is refused (exit 2), nothing posted
  'channels connect': ['no-text', 'an account type — a stray word after it is refused (exit 2), nothing posted'],
  'channels api': ['no-text', 'a raw vendor call — its body is --json / --body @file / --body - (a door of its own)'], 'channels api creds': ['no-text', 'none'], 'channels api wait': ['no-text', 'a proposal id'],
  'ask (question)': ['one-text', 'ask', [], ['--urgency', 'high'], '/api/agent/user-todo', SENT.ask, 'a question to the user (it JOINED the words: the quotes lost, the bug hidden); --detail-file for the detail'],
  'ask list': ['no-text', 'none'], 'ask resolve': ['lookup', 'an id or a unique text fragment — joined on purpose; a stray word makes the lookup miss by name'],
  'ask show': ['lookup', 'an id'], 'ask clear': ['lookup', 'an id'],
  'task progress': ['one-text', 'task', ['progress'], ['--detail', 'ctx'], '/api/agent/task-progress', SENT.progress, 'a summary other agents read (it JOINED the words); --detail-file for the detail'],
  'task backlog-add': ['one-text', 'task', ['backlog-add'], [], '/api/agent/task-backlog', SENT.backlogAdd, 'an item (it JOINED the words)'],
  'task backlog-edit': ['text-flag', 'the new text is --text "…" | --text - | --text-file <path>; the ref is a lookup'],
  'task group-create': ['guard', 'task', ['group-create', '--title', 'Two', 'words'], 'its --title / --objective (it takes no word of its own)'],
  'task group-update': ['guard', 'task', ['group-update', 'T-1', '--objective', 'one', 'two'], 'its --title / --objective (a word after the id)'],
  'task show': ['no-text', 'none'], 'task progress-redact': ['lookup', 'an entry id'], 'task backlog': ['lookup', 'an id / # / unique text'],
  'task backlog-claim': ['lookup', 'a ref'], 'task backlog-unclaim': ['lookup', 'a ref'], 'task backlog-done': ['lookup', 'a ref'], 'task backlog-drop': ['lookup', 'a ref'],
  'task group-list': ['no-text', 'none'], 'task group-bind': ['no-text', 'a group id + --session'], 'task group-unbind': ['no-text', 'a group id + --session'],
};
console.log('§2 the census: every usage-table command of the four CLIs has a verdict');
/** the commands a CLI's usage table names: `  vibespace-<cli> <verb>` lines (`group <op>` / `api <sub>`, a quoted text = the
 *  default form), and the `| <op> <…>` alternatives on a `group` line */
function usageCommands(cli, src) {
  const out = new Set();
  const re = new RegExp(String.raw`^[\s'"]*vibespace-${cli} ((?:group |api )?[a-z][a-z-]*|"[^"\n]*")(.*)$`, 'gm');
  for (const m of src.matchAll(re)) {
    const verb = m[1].startsWith('"') ? '(question)' : m[1];
    out.add(`${cli} ${verb}`);
    if (verb.startsWith('group ')) for (const alt of m[2].split(' | ').slice(1)) { const w = /^\s*([a-z][a-z-]*)\b/.exec(alt); if (w) out.add(`${cli} group ${w[1]}`); }
  }
  return out;
}
const derived = new Set();
for (const cli of ['msg', 'channels', 'ask', 'task']) for (const c of usageCommands(cli, read('data/bin/vibespace-' + cli))) derived.add(c);
const rows = Object.keys(VERDICTS);
ok(derived.size >= 50, `the census is derived from the usage tables (${derived.size} commands)`, [...derived]);
const unjudged = [...derived].filter((c) => !VERDICTS[c]);
ok(!unjudged.length, 'every usage command has a verdict row (a NEW command is red here until judged)', unjudged);
const dead = rows.filter((r) => !derived.has(r));
ok(!dead.length, 'no verdict row outlives its command', dead);
const unsaid = rows.filter((r) => !['one-text', 'guard', 'text-flag', 'lookup', 'members', 'name', 'no-text'].includes(VERDICTS[r][0]) || typeof VERDICTS[r][VERDICTS[r].length - 1] !== 'string' || VERDICTS[r][VERDICTS[r].length - 1].length < 4);
ok(!unsaid.length, 'every verdict is of the closed set and says why', unsaid);
{ // the census's own control: a usage line for a new free-text verb is caught by name
  const planted = usageCommands('msg', read('data/bin/vibespace-msg') + '\n  vibespace-msg shout <agent> "text"   ← planted\n');
  ok(gateOf(planted.has('msg shout')) && !VERDICTS['msg shout'], 'CONTROL: a planted usage line (vibespace-msg shout) is derived — and has no verdict, so it would be red');
}
const ONE = rows.filter((r) => VERDICTS[r][0] === 'one-text');
const GUARD = rows.filter((r) => VERDICTS[r][0] === 'guard');
ok(ONE.length === 8 && GUARD.length === 7 /* lane channels-proposals-recall: + channels recall */, `${ONE.length} one-text commands, ${GUARD.length} guard commands carry legs below`);

// the incident's shape — invented words, the same three pieces the shell made of the agent's reply
const PIECES = ['……若对照有源码权限的人', 'vs', '人员名单会对不上。\n2. 某同事 …'];
const WHOLE = 'a "quoted" line — 若对照"有源码权限的人 vs 人员名单"会对不上。\n2. second line';

console.log('§3 a stray word ⇒ exit 2, the named sentence, ZERO requests; ONE argument ⇒ sent whole + the echo');
/** THE judge of a stray leg (the controls of §6 run it on the pre-fix copies) */
const strayJudge = (r, tool) => r.code === 2 && r.calls.length === 0 && r.err.includes(`${tool}: refused — `) && /ONE argument — \d+ more words? followed it \("/.test(r.err) && /nothing was (sent|filed|recorded)/.test(r.err);
for (const row of ONE) {
  const [, cli, pre, post, route, sentOf] = VERDICTS[row];
  const tool = row === 'ask (question)' ? 'vibespace-ask' : 'vibespace-' + row;
  const s = await run(CLI(cli), [...pre, ...PIECES, ...post]);
  ok(gateOf(strayJudge(s, tool)) && verdictOf(s.err.includes('2 more words followed it ("vs", …)')), `${row}: the incident shape is REFUSED by name, nothing sent`, s.err || s.out);
  const w = await run(CLI(cli), [...pre, WHOLE, ...post]);
  const got = w.calls.filter((c) => c.path === route);
  ok(w.code === 0 && got.length === 1 && String(sentOf(got[0].body)).trim() === WHOLE.trim() && verdictOf(w.out.includes(`sent: ${T.chars(WHOLE.trim())} characters`)), `${row}: the same words as ONE argument ⇒ sent whole, the echo says ${T.chars(WHOLE.trim())} characters`, w.err || w.out);
}
for (const row of GUARD) {
  const [, cli, argv] = VERDICTS[row];
  const s = await run(CLI(cli), argv);
  ok(verdictOf(strayJudge(s, 'vibespace-' + row)), `${row}: a stray word is REFUSED by name, nothing sent`, s.err || s.out);
}
{ // the guards' valid calls still go through
  const a = await run(CLI('channels'), ['react', 'lark/oc_1', 'om_1', 'THUMBSUP', '--why', 'because of that']);
  ok(a.code === 0 && a.calls.length === 1 && a.calls[0].body.why === 'because of that', 'channels react: a --why given as ONE argument still proposes', a.err || a.out);
  const q = await run(CLI('channels'), ['search', 'two words', '--account', 'lark']);
  ok(q.code === 0 && q.calls.length === 1 && q.calls[0].q.q === 'two words', 'channels search: the words as ONE argument still search', q.err || q.out);
  const x = await run(CLI('channels'), ['reply', 'lark/oc_1', 'hi', '--subject', 'S']);
  ok(x.code === 2 && x.calls.length === 0 && verdictOf(/"--subject" is not an option of vibespace-channels reply \(its options: /.test(x.err)), 'channels reply: (r6017: the flag law answers first) a word after a flag the verb does not take is refused, naming that flag', x.err);
  const y = await run(CLI('msg'), ['send', 'g-1', 'hi', '--loud']);
  ok(y.code === 2 && y.calls.length === 0 && verdictOf(/"--loud" is not an option of vibespace-msg send/.test(y.err)), 'msg send: an unknown flag after the text is refused by name (it used to be dropped)', y.err);
}

console.log('§3b A FLAG THE TOOL DOES NOT KNOW (agent feedback fb-a20a009e99, 主开发 r6017): refused by name, exit 2, nothing sent');
// THE INCIDENT: `reply <conv> --body-file <path>` — the flag is no option of reply, so the stray scan read the path as the text's
// place and the CLI took args[2], the flag's own eleven characters, as the message: exit 0, a proposal of «--body-file» on a
// person's approval card. THE LAW: every verb refuses a flag it does not name — anywhere in its words — before any call.
{
  const bodyFile = path.join(ROOT, 'reply-body.md');
  fs.writeFileSync(bodyFile, 'The **release** is out.\n');
  const inc = await run(CLI('channels'), ['reply', 'lark/oc_1', '--body-file', bodyFile]);
  ok(inc.code === 2 && inc.calls.length === 0 && verdictOf(/^vibespace-channels reply: refused — "--body-file" is not an option of vibespace-channels reply \(its options: [^)]*--text-file[^)]*\).*nothing was sent$/m.test(inc.err)),
    'THE INCIDENT: reply <conv> --body-file <path> is REFUSED by name (exit 2), nothing proposed — it proposed «--body-file» and ended 0', inc.err || inc.out);
  // EVERY verb of the tool, an unknown flag in its words (after its arguments, between them, or alone) — concurrent runs: the
  // judge is each run's exit + sentence, and the route's call count over all of them
  const ROWS = [
    ['list', '--bogus'], ['refresh', 'lark/oc_1', '--bogus'], ['read', 'lark/oc_1', '--bogus', '--limit', '5'], ['attachment', 'lark/oc_1', 'om_1', 'att_1', '--bogus'],
    ['reply', 'lark/oc_1', 'hi', '--bogus'], ['reply', 'lark/oc_1', '--bogus', 'hi'], ['compose', 'gmail-1', '--to', 'a@example.com', '--subject', 'Hi', 'hello', '--bogus'],
    ['request', 'lark/oc_1', 'to read the launch thread', '--bogus'], ['react', 'lark/oc_1', 'om_1', 'THUMBSUP', '--bogus'], ['unreact', 'lark/oc_1', 'om_1', 'THUMBSUP', '--bogus'],
    ['resend', 'pr-1', '--bogus'], ['withdraw', 'pr-1', '--bogus'], ['proposals', '--bogus'], ['recall', 'lark/oc_1', 'om_1', '--bogus'], ['status', '--bogus'],
    ['search', 'words', '--bogus'], ['watches', '--bogus'], ['watch', 'lark/oc_1', '--show', '--bogus'], ['unwatch', 'lark/oc_1', '--bogus'], ['api', 'creds', '--bogus'], ['connect', 'lark', '--bogus'],
  ];
  const c0 = FAKE.calls.length;
  const runs = await Promise.all(ROWS.map((argv) => run(CLI('channels'), argv)));
  const wrong = runs.map((r, i) => ({ argv: ROWS[i].join(' '), code: r.code, err: r.err.trim().slice(0, 160) })).filter((x, i) => !(x.code === 2 && new RegExp(`^vibespace-channels ${ROWS[i][0]}: refused — "--bogus" is not an option of vibespace-channels ${ROWS[i][0]} \\(`).test(x.err) && /nothing was sent/.test(runs[i].err)));
  ok(wrong.length === 0 && FAKE.calls.length === c0, `every verb (${new Set(ROWS.map((r) => r[0])).size} of them, ${ROWS.length} forms) refuses an unknown flag BY NAME, exit 2, and the route got 0 calls (got ${FAKE.calls.length - c0})`, wrong);
  const eq = await run(CLI('channels'), ['reply', 'lark/oc_1', 'hi', '--why=because']);
  ok(eq.code === 2 && eq.calls.length === 0 && verdictOf(/"--why=because": give --why's value as its own word \(--why <value>\)/.test(eq.err)), 'a known flag in the --x=v form is refused, naming the form it takes (nothing sent)', eq.err);
  const dash = await run(CLI('channels'), ['reply', 'lark/oc_1', '--note-this']);
  ok(dash.code === 2 && dash.calls.length === 0 && verdictOf(/a text that begins with -- goes by --text-file <path> or --text -/.test(dash.err)), 'a TEXT shaped like a flag is refused with the door that carries it', dash.err);   // stale-pins: kept — the CLI's PRINTED words, which the shared judge writes now (src/agent-cli-text.js flagRefusal)
  const w = await run(CLI('channels'), ['watch', 'lark/oc_1', '--bogus', 'x']);
  ok(w.code === 2 && w.calls.length === 1 && gateOf(/unknown flag --bogus/.test(w.err)) && verdictOf(/\[unknown-flag\]/.test(w.err)), 'watch: its rule flags are the SERVER grammar\'s — its refusal of an unknown flag (code unknown-flag) exits 2 as well', w.err);
  // every flag a verb READS still passes the check (a call is made: the route answers or not, the tool did not refuse it)
  const KNOWN = [
    ['list', '--all'], ['refresh', 'lark/oc_1', '--thread', 'om_1'], ['read', 'lark/oc_1', '--limit', '5', '--since', '1h', '--thread', 'om_1', '--around', 'om_2', '--versions'],
    ['attachment', 'lark/oc_1', 'om_1', 'att_1', '--out', path.join(ROOT, 'att.bin'), '--force'], ['reply', 'lark/oc_1', 'hi', '--to', 'om_1', '--why', 'w', '--cc', 'a@example.com', '--replaces', 'pr-0', '--in-thread', '--also-in-chat'],
    ['compose', 'gmail-1', '--to', 'a@example.com', '--subject', 'Hi', 'hello', '--cc', 'b@example.com', '--why', 'w', '--replaces', 'pr-0'], ['react', 'lark/oc_1', 'om_1', 'THUMBSUP', '--why', 'w'],
    ['withdraw', 'pr-1', '--why', 'w'], ['recall', 'lark/oc_1', 'om_1', '--why', 'w'], ['proposals', '--all'], ['search', 'words', '--account', 'lark', '--limit', '3', '--full'],
    ['watch', 'lark/oc_1', '--show'], ['api', 'cred-1', 'GET', '/open-apis/x', '--header', 'a:b', '--host', 'open.example', '--why', 'w', '--json', '{}'],
  ];
  const k0 = FAKE.calls.length;
  const kr = await Promise.all(KNOWN.map((argv) => run(CLI('channels'), argv)));
  const refusedKnown = kr.map((r, i) => ({ argv: KNOWN[i].join(' '), err: r.err.trim().slice(0, 160) })).filter((x) => /is not an option of|give --[a-z-]+'s value as its own word/.test(x.err));   // stale-pins: kept — the CLI's PRINTED words, which the shared judge writes now (src/agent-cli-text.js flagRefusal)
  ok(refusedKnown.length === 0 && FAKE.calls.length - k0 >= 1, `every flag the verbs read passes the check — no form drew the law's refusal (${KNOWN.length} forms; the route got ${FAKE.calls.length - k0} calls: each verb's own answer, not judged here)`, refusedKnown);
  // THE CENSUS: every flag the tool's code READS (flag / valueOf / includes / indexOf / an `args[i] ===`) is in a verb's row —
  // a flag added to a verb without its row would be refused on its first use
  const chSrc0 = read('data/bin/vibespace-channels');
  const readFlags = new Set([...chSrc0.matchAll(/(?:flag|valueOf)\('(--[a-z][a-z-]*)'\)|args\.(?:includes|indexOf)\('(--[a-z][a-z-]*)'\)|args\[i\] (?:===|!==) '(--[a-z][a-z-]*)'/g)].map((m) => m[1] || m[2] || m[3]));
  const rowsSrc = (chSrc0.match(/const CH_TEXT_SPEC = \{[\s\S]*?\n\};/) || [''])[0] + (chSrc0.match(/const CH_VERB_FLAGS = \{[\s\S]*?\n\};/) || [''])[0];
  const named = new Set([...rowsSrc.matchAll(/'(--[a-z][a-z-]*)'/g)].map((m) => m[1]));
  const missing = [...readFlags].filter((f) => !named.has(f) && !['--show', '--spec', '--call-timeout'].includes(f));   // watch's own two (its grammar is the server's), the call helper's
  ok(readFlags.size >= 25 && rowsSrc.length > 500 && missing.length === 0, `CENSUS: every flag the tool's code reads (${readFlags.size}) is named in its verb's row`, missing);
  // RED CONTROL: the tool without the check — the incident again (exit 0, ONE proposal whose text is the flag's own word)
  const Mf = mutantCopies('cli-unknown-flag', REPO);
  const chOff = Mf.write('data/bin/vibespace-channels', editAnchor(chSrc0, "  const law = TX && typeof TX.flagLaw === 'function' ? TX.flagLaw({ tool: `vibespace-channels ${verb || 'list'}`, argv: args.slice(1), spec: own, doors: CH_SPEC && CH_SPEC.doors ? ['--text', '--text-file'] : [] }) : null;", "  const law = TX && false ? TX.flagLaw({ tool: `vibespace-channels ${verb || 'list'}`, argv: args.slice(1), spec: own, doors: CH_SPEC && CH_SPEC.doors ? ['--text', '--text-file'] : [] }) : null;", 'data/bin/vibespace-channels'), 'no-flag-law');   // r6135: the shared judge's call cut — anchored on the flag law's OWN line whole (主开发 r12755: a second honest use of its test elsewhere never blinds it)
  const r0 = await run(chOff, ['reply', 'lark/oc_1', '--body-file', bodyFile]);
  ok(r0.code === 0 && r0.calls.length === 1 && [ '--body-file', bodyFile ].includes(r0.calls[0].body.text), 'RED CONTROL: without the check the incident reproduces — exit 0, ONE proposal whose text is NOT the words (the flag\'s own «--body-file», or since r12652 the file\'s path it took for its value — red under the legs above)', r0.err || JSON.stringify(r0.calls.map((c) => c.body)));
}

console.log('§3d THE FLAG LAW in the four tools beside it (主开发 r6135): msg / ask / task / feedback refuse a flag they do not know BY NAME, exit 2, nothing sent');
// The four CLIs that share src/agent-cli-text.js left an unknown flag in the text's place: a mistyped flag became the message, the
// summary, or the item a resolve looked for. Each now names each verb's flags in ONE table of its own; the judge is the shared one
// (flagLaw). A census holds each tool's usage text and each tool's own flag reads against its table — no flag is forgotten, and
// none that works today stops working.
{
  const U = T.unknownFlagOf, J = (x) => JSON.stringify(x);
  const PT = [
    [['--artifact', 'a.md', 'b.md', '--x'], { multi: ['--artifact'] }, '--x'],
    [['--urgency=high', 'q'], { valued: ['--urgency'], eq: true }, null],
    [['--urgency=high', 'q'], { valued: ['--urgency'] }, '--urgency=high'],
    [['--again=ab12', 'x'], { bare: ['--again'], eq: ['--again'] }, null],
    [['--why', '--looks-like-a-flag', 'x'], { valued: ['--why'] }, null],
    [['--to', '--cc', 'a@x'], { optional: ['--to'], bare: [] }, '--cc'],
    [['-g', 'G', 'plain words', '--- a rule ---', '-- spaced'], {}, null],
  ];
  const badP = PT.filter(([argv, spec, want]) => J((U(argv, spec) || {}).word || null) !== J(want)).map(([argv]) => argv.join(' '));
  ok(badP.length === 0 && U(['--urgency=high'], { valued: ['--urgency'] }).known === true, `PURE unknownFlagOf: ${PT.length} forms — multi takes words until a flag, --x=v only where the spec says, a valued flag takes a word that looks like a flag, single-dash and plain words never judged`, badP);
  const said = T.flagRefusal({ tool: 'vibespace-msg send', u: { word: '--loud', name: '--loud', known: false }, spec: { valued: ['--at'], bare: ['--wake'] }, doors: ['--text', '--text-file'] });
  ok(said === 'vibespace-msg send: refused — "--loud" is not an option of vibespace-msg send (its options: --at --wake --text --text-file; a text that begins with -- goes by --text-file <path> or --text -); run vibespace-msg with no arguments for its usage — nothing was sent', 'PURE flagRefusal: the word as typed, the command\'s OWN flags, where a text that begins with -- goes, the usage', said);
  // EACH TOOL's hole, refused now; its RED the release (the same tool with the judge's call cut: what it did before)
  const Ml = mutantCopies('cli-flag-law-four', REPO);
  const LAW = [
    ['msg', ['send', 'g-1', '--loud'], 'vibespace-msg send', 'sent', (r) => r.code === 0 && r.calls.length === 1 && r.calls[0].body.text === '--loud', 'sent the flag as the message'],
    ['ask', ['resolve', 't-1', '--bogus'], 'vibespace-ask resolve', 'filed', (r) => r.calls.length === 1 && r.calls[0].body.resolve === 't-1 --bogus', 'looked up the item «t-1 --bogus»'],
    ['task', ['progress', '--loud'], 'vibespace-task progress', 'recorded', (r) => r.code === 0 && r.calls.length === 1 && r.calls[0].body.note === '--loud', 'recorded the flag as the summary'],
    ['feedback', ['--abuot', 'cli', 'the report'], 'vibespace-feedback', 'sent', (r) => r.code === 1 && r.calls.length === 0 && !/--abuot/.test(r.err), 'printed the usage, exit 1, the flag never named'],
  ];
  for (const [tool, argv, name, nothing, wasRelease, how] of LAW) {
    const now = await run(CLI(tool), argv);
    const word = argv.find((x) => /^--[a-z]/.test(x));
    ok(now.code === 2 && now.calls.length === 0 && (gateOf(now.err.startsWith(`${name}: refused — "${word}" is not an option of ${name} (its options: `)) || gateOf(now.err.startsWith(`${name}: refused — "${word}" is not an option of ${name} (it takes no option)`))) && verdictOf(now.err.includes(`— nothing was ${nothing}`)),
      `${tool}: ${argv.join(' ')} — REFUSED by name, exit 2, nothing ${nothing}`, now.err || now.out);
    const src = read('data/bin/vibespace-' + tool);
    const rel = await run(Ml.write('data/bin/vibespace-' + tool, editAnchor(src, "typeof TX.flagLaw === 'function'", 'false', 'data/bin/vibespace-' + tool), 'no-flag-law'), argv);
    ok(verdictOf(wasRelease(rel)), `RED CONTROL (${tool}, the release): the same words — it ${how}`, JSON.stringify({ code: rel.code, calls: rel.calls.map((c) => c.body), err: rel.err.slice(0, 200) }));
  }
  // every flag each verb takes still passes (no form draws the law's refusal; each verb's own answer is not judged here)
  const PASS = [
    ['msg', ['send', 'g-1', 'hi', '--wake', '--await', '--yes', '--at', 'beta']], ['msg', ['dispatch', 'w-1', 'the brief', '--yes', '--again=ab12']], ['msg', ['read', 'g-1', '--before', '1', '--limit', '5']],
    ['msg', ['group', 'create', 'G', 'beta', '--context', 'why', '--quiet', '--yes']], ['msg', ['--help']],
    ['ask', ['is it right?', '--urgency', 'high', '--detail', 'd', '--options', 'A|B', '--notice']], ['ask', ['--urgency=low', 'q?', '--until', '6h', '--grant', 'browser:main']], ['ask', ['list']], ['ask', ['--help']],
    ['task', ['progress', 'did it', '--detail', 'd', '--group', 'G']], ['task', ['backlog-add', 'an item', '--priority', 'high', '--detail=x']], ['task', ['backlog-edit', 'B-1', '--text', 't', '--replace-detail', '--detail', 'd']],
    ['task', ['group-update', 'T-1', '--color', '#fff', '--archived', 'false', '--title', 'x', '--folder', '/a']], ['task', ['show', '--full', '--group=G']], ['task', ['--group', 'G']], ['task', ['--help']],
    ['feedback', ['the report', '--about', 'cli', '--kind=ui']], ['feedback', ['list', '--open']], ['feedback', ['--help']],
  ];
  const pr = await Promise.all(PASS.map(([tool, argv]) => run(CLI(tool), argv)));
  const drew = pr.map((r, i) => ({ form: PASS[i][0] + ' ' + PASS[i][1].join(' '), err: r.err.trim().slice(0, 160) })).filter((x) => /is not an option of|'s value as its own word/.test(x.err));   // stale-pins: kept — the CLI's PRINTED words, which the shared judge writes now (src/agent-cli-text.js flagRefusal)
  ok(drew.length === 0, `every flag the four tools take passes the law (${PASS.length} forms, --help / -h first included)`, drew);
  // THE CENSUSES: each tool's usage text, and each tool's own flag reads, against its table
  const TOOLS = {
    msg: { usage: /const USAGE = `([\s\S]*?)`;/g, table: [/const MSG_FLAGS = \{[\s\S]*?\n\};/], reads: [/a === '(--[a-z][a-z-]*)'/g, /a\.startsWith\('(--[a-z][a-z-]*)='\)/g] },
    ask: { usage: /const USAGE = \[([\s\S]*?)\]\.join\('\\n'\);/g, table: [/const ASK_VALUED = \[[^\]]*\];/, /const ASK_FLAGS = \{[\s\S]*?\n\};/], reads: [/opt\('([a-z][a-z-]*)'\)/g, /indexOf\('(--[a-z][a-z-]*)'\)/g] },
    task: { usage: /const USAGE = \[([\s\S]*?)\]\.join\('\\n'\);/g, table: [/const TG = \[[^\]]*\];/, /const TASK_FLAGS = \{[\s\S]*?\n\};/], reads: [/a === '(--[a-z][a-z-]*)'/g, /\/\^(--[a-z][a-z-]*)=/g, /\/\^--\(([a-z|-]+)\)/g] },
    feedback: { usage: /const (?:MAINTAINER_)?USAGE = \[([\s\S]*?)\]\.join\('\\n'\);/g, table: [/const FB_FLAGS = \{[\s\S]*?\n\};/], reads: [/opt\('([a-z][a-z-]*)'\)/g, /=== '(--[a-z][a-z-]*)'/g] },
  };
  const GLOBAL = new Set(['--text', '--text-file', '--detail-file', '--timeout', '--call-timeout', '--help']);
  const missUsage = [], missReads = [];
  let usageN = 0, readsN = 0;
  for (const [tool, c] of Object.entries(TOOLS)) {
    const src = read('data/bin/vibespace-' + tool);
    const tabled = new Set(c.table.flatMap((re) => [...((src.match(re) || [''])[0]).matchAll(/'(--[a-z][a-z-]*)'/g)].map((m) => m[1])));
    const usage = [...src.matchAll(c.usage)].map((m) => m[1]).join('\n');
    const uf = new Set([...usage.matchAll(/(?<![\w-])(--[a-z][a-z-]*)/g)].map((m) => m[1]));
    usageN += uf.size;
    for (const f of uf) if (!tabled.has(f) && !GLOBAL.has(f)) missUsage.push(`${tool} ${f}`);
    const rf = new Set(c.reads.flatMap((re) => [...src.matchAll(re)].flatMap((m) => m[1].split('|').map((x) => (x.startsWith('--') ? x : '--' + x)))));
    readsN += rf.size;
    for (const f of rf) if (!tabled.has(f) && !GLOBAL.has(f)) missReads.push(`${tool} ${f}`);
    if (!tabled.size || !usage) missUsage.push(`${tool}: its table or usage text was not found`);
  }
  ok(missUsage.length === 0 && usageN >= 30, `CENSUS: every flag the four tools' usage texts name (${usageN}) is in its tool's table — a new flag cannot be forgotten`, missUsage);
  ok(missReads.length === 0 && readsN >= 30, `CENSUS: every flag the four tools' own code reads (${readsN}) is in its tool's table — none that works today is refused (group-update's --color, which its usage line does not print, among them)`, missReads);
}

console.log('§3c the plain-text line (agent feedback fb-5c2d190c69, 主开发 r6017): a channel whose row carries text plain, said in ONE line');
{
  const MDT = 'The **release** is out\n# Notes';
  const LINE = 'note: this channel carries text as plain text — the Markdown marks in it (** #) will reach the reader as typed; it is filed as written, and the person approving it sees exactly that';
  const lines = (o) => o.split('\n').filter((l) => l.startsWith('note: this channel carries text as plain text'));
  const rp = await run(CLI('channels'), ['reply', 'lark/oc_1', MDT], { mode: 'plain' });
  ok(rp.code === 0 && rp.calls.length === 1 && rp.calls[0].body.text === MDT && lines(rp.out).length === 1 && lines(rp.out)[0] === LINE, 'reply on a plain-text channel: FILED as written (the text whole) and ONE line names the marks', rp.out + rp.err);
  const cp = await run(CLI('channels'), ['compose', 'gmail-1', '--to', 'a@example.com', '--subject', 'Hi', MDT], { mode: 'plain' });
  ok(cp.code === 0 && cp.calls.length === 1 && lines(cp.out).length === 1, 'compose on a plain-text channel: the same one line', cp.out + cp.err);
  const rq = await run(CLI('channels'), ['reply', 'lark/oc_1', MDT]);
  ok(rq.code === 0 && lines(rq.out).length === 0, 'a channel whose answer carries no plainText (its row says nothing, or no marks): no line', rq.out);
  const chSrcP = read('data/bin/vibespace-channels');
  const Mp = mutantCopies('cli-plain-line', REPO);
  const chNoLine = Mp.write('data/bin/vibespace-channels', editAnchor(chSrcP, '    plainLine(p);   // r6017: Markdown marks on a channel that carries text plain\n', '', 'data/bin/vibespace-channels'), 'no-plain-line');
  const r0 = await run(chNoLine, ['reply', 'lark/oc_1', MDT], { mode: 'plain' });
  ok(r0.code === 0 && lines(r0.out).length === 0, 'RED CONTROL: the reply without its line (the release\'s) says nothing of it — the agent learns nothing', r0.out);
}

console.log('§4 the doors: --text-file / --text - / --detail-file');
const BYTES = 'He said "stop" — it\'s $(not run) and `not run`\n若对照"有源码权限的人 vs 人员名单"\ttab 😀\n';
const FILE = path.join(ROOT, 'reply.txt');
fs.writeFileSync(FILE, BYTES);
const EXPECT = BYTES.slice(0, -1);   // ONE trailing newline trimmed
for (const row of ONE) {
  const [, cli, pre, post, route, sentOf] = VERDICTS[row];
  const f = await run(CLI(cli), [...pre, '--text-file', FILE, ...post]);
  const fg = f.calls.filter((c) => c.path === route);
  const exactF = fg.length === 1 && (row.startsWith('task') ? sentOf(fg[0].body) === EXPECT.trim() : sentOf(fg[0].body) === EXPECT);
  ok(f.code === 0 && verdictOf(exactF), `${row}: --text-file round-trips quotes / newline / CJK / $( ) / backticks / tab / emoji byte for byte`, f.err || JSON.stringify(fg.map((c) => c.body)));
  const i = await run(CLI(cli), [...pre, '--text', '-', ...post], { input: BYTES });
  const ig = i.calls.filter((c) => c.path === route);
  ok(i.code === 0 && ig.length === 1 && String(sentOf(ig[0].body)).trim() === EXPECT.trim(), `${row}: --text - (stdin, a heredoc) round-trips the same bytes`, i.err || i.out);
}
{
  const both = await run(CLI('msg'), ['send', 'g-1', 'typed', '--text-file', FILE]);
  ok(both.code === 2 && both.calls.length === 0 && verdictOf(/given twice/.test(both.err)), 'a text given as an argument AND by --text-file ⇒ refused, nothing sent', both.err);
  const gone = await run(CLI('channels'), ['reply', 'lark/oc_1', '--text-file', path.join(ROOT, 'nope.txt')]);
  ok(gone.code === 2 && gone.calls.length === 0 && verdictOf(/no such file/.test(gone.err)), 'a missing --text-file ⇒ refused by name, nothing sent', gone.err);
  const tty = await run(CLI('msg'), ['send', 'g-1', '--text', '-'], { input: null });
  ok(tty.code === 2 && tty.calls.length === 0 && verdictOf(/nothing is piped in/.test(tty.err)), '--text - with nothing piped in (stdin = /dev/null) ⇒ refused, never waited on', tty.err);
  const DET = path.join(ROOT, 'detail.md');
  fs.writeFileSync(DET, 'line 1 "q"\n第二行\n');
  const ad = await run(CLI('ask'), ['the question', '--detail-file', DET]);
  const adc = ad.calls.find((c) => c.path === '/api/agent/user-todo');
  ok(ad.code === 0 && gateOf(adc) && adc.body.add.detail === 'line 1 "q"\n第二行' && verdictOf(/sent: 12 characters \+ --detail 14/.test(ad.out)), 'ask --detail-file: the detail is the file\'s text; the echo counts both', ad.err || ad.out);
  const td = await run(CLI('task'), ['progress', 'did it', '--detail-file', '-'], { input: 'ctx "x"\nmore\n' });
  const tdc = td.calls.find((c) => c.path === '/api/agent/task-progress');
  ok(td.code === 0 && gateOf(tdc) && tdc.body.detail === 'ctx "x"\nmore', 'task progress --detail-file - : the detail from stdin', td.err || td.out);
  const dd = await run(CLI('task'), ['progress', 'did it', '--detail', 'a', '--detail-file', DET]);
  ok(dd.code === 2 && dd.calls.length === 0 && verdictOf(/detail is given twice/.test(dd.err)), '--detail AND --detail-file ⇒ refused, nothing recorded', dd.err);
  const be = await run(CLI('task'), ['backlog-edit', 'B-1111', '--text-file', FILE]);
  const bec = be.calls.find((c) => c.path === '/api/agent/task-backlog');
  ok(be.code === 0 && gateOf(bec) && bec.body.text === EXPECT && bec.body.edit === 'B-1111', 'task backlog-edit --text-file: the new text is the file\'s text (the ref stays a lookup)', be.err || be.out);
  const bl = await run(CLI('task'), ['backlog-edit', 'B-1111', '--text', 'renamed']);
  ok(bl.code === 0 && bl.calls.length === 1 && bl.calls[0].body.text === 'renamed', 'task backlog-edit --text "…" unchanged', bl.err || bl.out);
  const df = await run(CLI('msg'), ['dispatch', 'worker-1', '--file', FILE]);
  ok(df.code === 0 && df.calls.length === 1 && df.calls[0].body.text === BYTES, 'msg dispatch --file unchanged (the brief read as it is)', df.err || df.out);
}

console.log('§5 the echo is the ROUTE\'s count');
{
  const cut = await run(CLI('channels'), ['reply', 'lark/oc_1', 'x'.repeat(25)], { mode: 'cut' });
  ok(cut.code === 0 && verdictOf(cut.out.includes('sent: 10 characters — 25 were given: the last 15 were CUT')), 'a route that kept 10 of 25 ⇒ the confirmation SAYS the cut', cut.out);
  const old = await run(CLI('msg'), ['send', 'g-1', '若对照 vs 名单'], { mode: 'none' });
  ok(old.code === 0 && verdictOf(old.out.includes('sent: 9 characters')), 'an older route without chars ⇒ the CLI\'s own count (code points)', old.out);
  const msk = await run(CLI('msg'), ['send', 'g-1', 'the session:abcdefghijklmnopqrst and the rest'], { mode: 'masked' });
  ok(msk.code === 0 && gateOf(msk.out.includes('sent: 35 characters — the secret belt masked the value at «session:» (each now «redacted»)')) && !/CUT/.test(msk.out), 'lane bl-msg B-3e61: msg send through a route whose belt masked a value ⇒ the confirmation names it, never a cut', msk.out);
  const V4 = ['abcdefgh', 'ijklmnop', 'qrst'].join('');   // a value, joined at runtime (a secret-shaped fixture is never a literal)
  const scr = await run(CLI('msg'), ['send', 'g-1', `the session:${V4} and ${['tok', 'en'].join('')}=${V4} end`], { mode: 'scrubbed' });
  ok(scr.code === 0 && gateOf(scr.out.includes('the secret belt changed 2 spans of it to «redacted», so what arrived is not what you wrote (a value at «session:»)')) && !/CUT/.test(scr.out), 'B-4f7f: msg send through a route that counts the changed spans ⇒ the CLI SAYS how many (2)', scr.out);
  // fb-f48717393b (主开发 r2235): a JOB's send refused because its owner conversation has no direct group with that target yet ⇒ the remedy
  // SAYS that case (the target, how many direct groups the owner has, how to open one), never «run it from the conversation» alone
  const jnp = await run(CLI('msg'), ['send', 'gamma', 'batch finished'], { mode: 'job-no-pair' });
  ok(jnp.code === 1 && gateOf(jnp.err.includes('this job posts only into a direct group its owner conversation already has (2 open now); it has none with "gamma" yet — send to it once from the owner conversation (vibespace-msg send e2e00000-0000-4000-8000-00000000c0c0 "…")')) && !jnp.err.includes('its own VIBESPACE_SESSION_TOKEN'),
    'fb-f48717393b: a job send refused for want of a direct group ⇒ the CLI names the target, the owner\'s direct groups (2) and the one step that opens it — not the generic remedy', jnp.err);
  const jnn = await run(CLI('msg'), ['send', 'e2e00000-0000-4000-8000-00000000c0c1', 'batch finished'], { mode: 'job-no-pair-noname' });
  const remedyLine = jnn.err.split('\n').find((l) => l.includes('this job posts only')) || '';
  ok(jnn.code === 1 && gateOf(remedyLine.includes('it has none with that conversation yet')) && remedyLine.split('e2e00000-0000-4000-8000-00000000c0c1').length === 2,
    'line 826\'s round: a target with NO name of its own (its name is its id) ⇒ the remedy says «that conversation» and prints the id ONCE, in the command', remedyLine);
  const jot = await run(CLI('msg'), ['send', 'gamma', 'batch finished'], { mode: 'job-other' });
  ok(jot.code === 1 && verdictOf(jot.err.includes('run it from the conversation that owns this job (its own VIBESPACE_SESSION_TOKEN)')), 'CONTROL: any other job-token refusal keeps the generic remedy', jot.err);
  const one = await run(CLI('task'), ['backlog-add', 'x'], { mode: 'count' });
  ok(one.code === 0 && verdictOf(/^ {2}sent: 1 character$/m.test(one.out)), 'one character ⇒ singular', one.out);
}

console.log('§6 controls: the pre-fix shapes are RED under the same judge; the host layout');
{
  const M = mutantCopies('cli-one-text', REPO);
  const msgSrc = read('data/bin/vibespace-msg');
  const A = "oneText('vibespace-msg send', 'a message', args[2], args.slice(3))";
  ok(verdictOf(msgSrc.includes(A)), 'the msg send call site is where the control cuts');
  const msgNo = M.write('data/bin/vibespace-msg', editAnchor(msgSrc, A, "oneText('vibespace-msg send', 'a message', args[2], [])", "data/bin/vibespace-msg"), 'no-stray');
  const r1 = await run(msgNo, ['send', 'g-1', ...PIECES]);
  ok(!strayJudge(r1, 'vibespace-msg send') && r1.code === 0 && r1.calls.length === 1 && r1.calls[0].body.text === PIECES[0], 'CONTROL: msg send without the stray scan sends the FIRST piece and drops the rest, exit 0 — RED under §3\'s judge', r1.err || JSON.stringify(r1.calls.map((c) => c.body.text)));
  const chSrc = read('data/bin/vibespace-channels');
  const B = 'const strays = pos.slice(CH_SPEC.n);';
  ok(verdictOf(chSrc.includes(B)), 'the channels scan line is where the control cuts');
  const chNo = M.write('data/bin/vibespace-channels', editAnchor(chSrc, B, 'const strays = [];', "data/bin/vibespace-channels"), 'no-stray');
  const r2 = await run(chNo, ['reply', 'lark/oc_1', ...PIECES, '--to', 'om_1']);
  ok(!strayJudge(r2, 'vibespace-channels reply') && r2.code === 0 && r2.calls.length === 1 && r2.calls[0].body.text === PIECES[0], 'CONTROL: THE INCIDENT — reply without the scan proposes "……若对照有源码权限的人" alone, exit 0, nothing said', r2.err || JSON.stringify(r2.calls.map((c) => c.body.text)));
  const askSrc = read('data/bin/vibespace-ask');
  const C = "return fileItem(oneText('vibespace-ask', rawArgs[0], rawArgs.slice(1)));";
  ok(verdictOf(askSrc.includes(C)), 'the ask default-form call site is where the join control cuts');
  const askJoin = M.write('data/bin/vibespace-ask', editAnchor(askSrc, C, "return fileItem(rawArgs.join(' ').trim());", "data/bin/vibespace-ask"), 'join');
  const r3 = await run(askJoin, PIECES);
  ok(!strayJudge(r3, 'vibespace-ask') && r3.code === 0 && r3.calls.length === 1 && r3.calls[0].body.add.text === PIECES.join(' ').trim(), 'CONTROL: the pre-fix JOIN (ask) files the pieces glued with spaces — the quotes lost, exit 0 — RED under the judge', r3.err || r3.out);
  // a HOST: the CLI in a bin dir with no checkout two levels up reads the boot-time copy beside it — and refuses without it
  const HOST = path.join(ROOT, 'host', '.vibespace', 'bin');
  fs.mkdirSync(HOST, { recursive: true });
  fs.copyFileSync(CLI('msg'), path.join(HOST, 'vibespace-msg'));
  fs.copyFileSync(path.join(REPO, 'src/agent-cli-text.js'), path.join(HOST, 'agent-cli-text.js'));
  fs.copyFileSync(path.join(REPO, 'src/cli-call.js'), path.join(HOST, 'cli-call.js'));   // lane cli-call-timeouts: THE ONE CALL rides beside them too
  const h1 = await run(path.join(HOST, 'vibespace-msg'), ['send', 'g-1', ...PIECES]);
  ok(verdictOf(strayJudge(h1, 'vibespace-msg send')), 'a host layout (no checkout): the copy beside the CLI is the rule — the stray words refused', h1.err || h1.out);
  fs.rmSync(path.join(HOST, 'agent-cli-text.js'));
  const h2 = await run(path.join(HOST, 'vibespace-msg'), ['send', 'g-1', 'whole text']);
  ok(h2.code === 2 && h2.calls.length === 0 && verdictOf(/text rule \(agent-cli-text\.js\) is missing beside it/.test(h2.err)), 'a host whose install lacks the rule: a free-text verb REFUSES (it could not tell a stray word), nothing sent', h2.err);
  const h3 = await run(path.join(HOST, 'vibespace-msg'), ['group', 'list']);
  ok(h3.calls.length === 1, '…while a verb without text still works there', h3.err);
}

console.log('§7 the wiring: routes count, the copy ships, the words are taught');
{
  const routes = read('src/agent-routes.js'), status = read('src/agent-routes/status.js');
  ok(verdictOf(/nextTurn: msgNames\(r\.later\), \.\.\.\(r\.message && typeof r\.message\.text === 'string' \? \{ chars: cliText\.chars\(r\.message\.text\) \} : \{\}\)/.test(routes)), 'msg send / dispatch answer chars = the STORED message, counted (msgSendAnswer)');
  ok(verdictOf(/\{ chars: cliText\.chars\(kept\.note\), \.\.\.\(kept\.detail \? \{ detailChars: cliText\.chars\(kept\.detail\) \}/.test(routes)), 'task progress answers the KEPT note\'s count (a note past 2000 is cut — now visible)');
  ok(verdictOf(/\{ chars: cliText\.chars\(acted\.text\)/.test(routes)), 'task backlog add / edit answer the stored item\'s count');
  ok((routes.match(/r\.chars = cliText\.chars\(b\.text\)/g) || []).length === 2 && gateOf(/r\.chars = cliText\.chars\(b\.why\)/.test(routes)) && verdictOf(/\.\.\.r, chars: cliText\.chars\(b\.text\)/.test(routes)), 'channels reply / compose (+ --caller) / request answer chars');
  ok(verdictOf(/chars: cliText\.chars\(item\.text\)/.test(status)), 'ask answers the stored question\'s count (a question past 500 is cut — now visible)');
  const gen = read('src/server/agent-tool-generators.js');
  ok(gateOf(/return landCopy\('agent-cli-text\.js', 'agent-cli-text\.js', /.test(gen)) && gateOf(/fs\.promises\.readFile\(path\.join\(rootDir, 'src', srcRel\)\)/.test(gen)) && verdictOf(/^createCliTextCopy\(\);$/m.test(gen)), 'the boot copies src/agent-cli-text.js beside the CLIs as agent-cli-text.js');
  ok(verdictOf(require(path.join(REPO, 'src/hosts.js')).HostManager.AGENT_TOOLS.includes('agent-cli-text.js')), 'it ships with them (AGENT_TOOLS)');
  ok(verdictOf(/^data\/bin\/agent-cli-text\.js$/m.test(read('.gitignore'))), 'the boot copy is gitignored (a generated file that is tracked dirties the tree)');
  for (const cli of ['msg', 'channels', 'ask', 'task']) {
    const src = read('data/bin/vibespace-' + cli);
    ok(gateOf(/--text-file <path> or --text - \(stdin, a heredoc\)/.test(src)) && verdictOf(/refuses\s+(?:'?,?\s*'?\s*)?stray words/.test(src.replace(/'\s*,\s*'/g, ' '))), `vibespace-${cli}: its usage teaches the doors and the refusal`);
    ok(gateOf(/require\('\.\.\/\.\.\/src\/agent-cli-text\.js'\)/.test(src)) && verdictOf(/require\('\.\/agent-cli-text\.js'\)/.test(src)), `vibespace-${cli}: requires the rule by its literal name (checkout, then beside it)`);
  }
  for (const topic of ['msg', 'channels', 'ask', 'task']) {
    const man = read(`docs/agent/${topic}-manual.md`);
    ok(gateOf(/--text-file <path>/.test(man)) && gateOf(/--text -/.test(man)) && verdictOf(/refuses stray words/.test(man)), `vibespace-docs ${topic}: the manual says «long or quoted text: --text-file or --text - (stdin); the CLI refuses stray words»`);
  }
}

console.log('§8 THE CARD\'S OWN ADDRESS NEVER REACHES AN AGENT UNASKED (主开发 r12616 / r12617, the owner\'s word) — driven: every filing answer here carries its card, as the hub\'s does; each tool prints it only with --card-address');
{
  FAKE.card = { url: 'https://hub.example/card.html#outbox/p-9', relative: false };
  const ASKF = path.join(REPO, 'data/bin/vibespace-ask'), CHNF = path.join(REPO, 'data/bin/vibespace-channels'), VLTF = path.join(REPO, 'data/bin/vibespace-vault');
  const FILINGS = {
    ask: [ASKF, ['a question with its card']],
    'channels reply': [CHNF, ['reply', 'lark/oc_1', 'hello there']],
    'channels compose': [CHNF, ['compose', 'gmail-1', '--to', 'a@example.com', '--subject', 'Hi', 'the body words']],
    'channels request': [CHNF, ['request', 'lark/oc_1', 'to read the thread']],
    'vault request': [VLTF, ['request', 'the build key', '--purpose', 'to run the build']],
  };
  const got = {};
  for (const [k, [file, args]] of Object.entries(FILINGS)) got[k] = { plain: await run(file, args), asked: await run(file, [...args, '--card-address']) };
  FAKE.card = null;
  const holdsCard = (r) => /card\.html|one-card|on a phone:/i.test(r.out + r.err);
  const filed = (r) => r.code === 0 && r.calls.length >= 1;
  ok(Object.values(got).every((g) => filed(g.plain) && !holdsCard(g.plain)), 'unasked: ask, channels reply / compose / request and the vault\'s paste request each FILE and print no card address (the answer carried one)',
    Object.fromEntries(Object.entries(got).map(([k, g]) => [k, { code: g.plain.code, calls: g.plain.calls.length, tail: (g.plain.out + g.plain.err).slice(-200) }])));
  const lineOf = (r) => r.out.split('\n').filter((l) => l.includes('card.html'));
  ok(Object.values(got).every((g) => filed(g.asked) && lineOf(g.asked).length === 1 && lineOf(g.asked)[0].startsWith('  card address, ONLY for a message you send the user OUTSIDE VibeSpace') && lineOf(g.asked)[0].endsWith(' https://hub.example/card.html#outbox/p-9')),
    'asked with --card-address: each prints exactly ONE line with the address and what it is for (never the chat reply) — the flag is the tool\'s own (no flag law refused it, the watch grammar never sees it)',
    Object.fromEntries(Object.entries(got).map(([k, g]) => [k, { code: g.asked.code, lines: lineOf(g.asked), err: g.asked.err.slice(-200) }])));
}

console.log('§8b THE FLAG IS NEVER A WORD (主开发 r12652): every filing verb of the three tools DRIVEN with --card-address first, between and last — what was FILED is the words, never the flag (the release refused the flag by name; the lined unit filed it as the text)');
{
  FAKE.card = { url: 'https://hub.example/card.html#outbox/p-9', relative: false };
  const ASKF = path.join(REPO, 'data/bin/vibespace-ask'), CHNF = path.join(REPO, 'data/bin/vibespace-channels'), VLTF = path.join(REPO, 'data/bin/vibespace-vault');
  const F = '--card-address';
  // [file, the verb's words, the flags after them, the route, what the filed body must hold]
  const VERBS = {
    reply: [CHNF, ['reply', 'lark/oc_1', 'hello there'], [], '/api/agent/channels/reply', (b) => b.conv === 'lark/oc_1' && b.text === 'hello there'],
    compose: [CHNF, ['compose', 'gmail-1', 'the body words'], ['--to', 'a@example.com', '--subject', 'Hi'], '/api/agent/channels/compose', (b) => b.account === 'gmail-1' && b.text === 'the body words' && b.subject === 'Hi'],
    request: [CHNF, ['request', 'lark/oc_1', 'to read the thread'], [], '/api/agent/channels/request', (b) => b.conv === 'lark/oc_1' && b.why === 'to read the thread'],
    react: [CHNF, ['react', 'lark/oc_1', 'om_1', 'THUMBSUP'], [], '/api/agent/channels/react', (b) => b.conv === 'lark/oc_1' && b.msg === 'om_1' && b.key === 'THUMBSUP' && b.op === 'add'],
    unreact: [CHNF, ['unreact', 'lark/oc_1', 'om_1', 'THUMBSUP'], [], '/api/agent/channels/react', (b) => b.conv === 'lark/oc_1' && b.msg === 'om_1' && b.key === 'THUMBSUP' && b.op === 'remove'],
    recall: [CHNF, ['recall', 'lark/oc_1', 'om_2'], [], '/api/agent/channels/recall', (b) => b.conv === 'lark/oc_1' && b.msg === 'om_2'],
    'watch (wake)': [CHNF, ['watch', 'lark/oc_1'], ['--mode', 'wake'], '/api/agent/channels/watch', (b) => b.target === 'lark/oc_1' && !(b.args || []).includes(F)],
    ask: [ASKF, ['a question with its card'], [], '/api/agent/user-todo', (b) => !!b.add && b.add.text === 'a question with its card'],
    'vault request': [VLTF, ['request', 'the build key'], ['--purpose', 'to run the build'], '/api/agent/vault/secret-request', (b) => b.words === 'the build key' && b.purpose === 'to run the build'],
  };
  const placed = (words, flags, where) => (where === 'none' ? [...words, ...flags] : where === 'first' ? [words[0], F, ...words.slice(1), ...flags] : where === 'between' ? [...words.slice(0, words.length - 1), F, words[words.length - 1], ...flags] : [...words, ...flags, F]);
  const filedOf = (r, route) => r.calls.filter((c) => c.method === 'POST' && c.path === route);
  const said = {};
  for (const [v, [file, words, flags, route, holds]] of Object.entries(VERBS)) {
    for (const where of ['none', 'first', 'between', 'last']) {
      if (file === ASKF && where === 'first') continue;   // ask's words begin at its question (no verb word before it): «first» is «between»
      const r = await run(file, placed(words, flags, where));
      const filed = filedOf(r, route);
      const cardLines = r.out.split('\n').filter((l) => l.includes('card.html')).length;
      said[`${v} ${where}`] = { code: r.code, filed: filed.length, ok: filed.length === 1 && holds(filed[0].body) && !JSON.stringify(filed[0].body).includes(F), card: cardLines, err: r.err.slice(-160) };
    }
  }
  FAKE.card = null;
  ok(Object.values(said).every((s) => s.code === 0 && s.filed === 1 && s.ok) && Object.entries(said).every(([k, s]) => s.card === (k.endsWith(' none') ? 0 : 1)),
    'THE LAW (r12652): reply, compose, request, react, unreact, recall, the wake watch, ask and the vault\'s paste request each FILE their own words with the flag first, between or last (never the flag as a text, a reason, a key or a conversation), and print the card line exactly when the flag is given; with no flag, none', said);
  // RED: today's form of the lined unit (the words read by place, the flag where it stands) — a copy with the law's reorder cut
  const chSrcL = read('data/bin/vibespace-channels');
  const ML = mutantCopies('cli-flag-word', REPO);
  const chToday = ML.write('data/bin/vibespace-channels', editAnchor(chSrcL, '  if (SCAN) return SCAN.words[k - 1] ? SCAN.words[k - 1].word : undefined;\n', '  return args[k];\n', 'data/bin/vibespace-channels'), 'no-word-law');
  FAKE.card = { url: 'https://hub.example/card.html#outbox/p-9', relative: false };
  const red = await run(chToday, ['reply', 'lark/oc_1', F, 'hello there']);
  FAKE.card = null;
  const redFiled = filedOf(red, '/api/agent/channels/reply');
  ok(red.code === 0 && redFiled.length === 1 && redFiled[0].body.text === F, 'RED (the lined unit\'s form — every read by place reads the place —, in a copy): «reply <conv> --card-address "hello there"» FILES the flag\'s own name as the text, exit 0 — the leg above can fail', { code: red.code, filed: redFiled.map((c) => c.body) });
}

console.log('§8c EVERY READ BY PLACE READS A WORD THE SCAN FOUND, OR NOTHING (主开发 r12702) — what the stand-in hub RECEIVED');
{
  FAKE.card = { url: 'https://hub.example/card.html#outbox/p-9', relative: false };
  const CHNF = path.join(REPO, 'data/bin/vibespace-channels'), ASKF = path.join(REPO, 'data/bin/vibespace-ask');
  const F = '--card-address';
  const got = (r, route) => r.calls.filter((c) => c.method === 'POST' && c.path === route).map((c) => c.body);
  const cards = (r) => r.out.split('\n').filter((l) => l.includes('card.html')).length;
  const S = {};
  const scene = async (name, file, argv, route) => { const r = await run(file, argv); S[name] = { code: r.code, got: got(r, route), card: cards(r), err: r.err.slice(-160) }; return S[name]; };
  await scene('reply, the flag, NO text', CHNF, ['reply', 'lark/oc_1', F], '/api/agent/channels/reply');
  await scene('compose, the flag, NO text', CHNF, ['compose', 'gmail-1', F, '--to', 'a@example.com', '--subject', 'Hi'], '/api/agent/channels/compose');
  await scene('request, the flag, NO reason', CHNF, ['request', 'lark/oc_1', F], '/api/agent/channels/request');
  await scene('reply, the flag, NO conversation', CHNF, ['reply', F], '/api/agent/channels/reply');
  await scene('the flag first, a text of three dashes', CHNF, ['reply', 'lark/oc_1', F, '--- Summary'], '/api/agent/channels/reply');
  await scene('a text of three dashes, no flag', CHNF, ['reply', 'lark/oc_1', '--- x'], '/api/agent/channels/reply');
  await scene('another bare flag first', CHNF, ['reply', '--all', 'lark/oc_1', 'hello there'], '/api/agent/channels/reply');
  await scene('a valued flag whose value is the flag', CHNF, ['reply', 'lark/oc_1', 'hello there', '--why', F], '/api/agent/channels/reply');
  await scene('the flag twice', CHNF, ['reply', 'lark/oc_1', F, 'hello there', F], '/api/agent/channels/reply');
  await scene('ask, the flag twice', ASKF, [F, 'a question twice asked', F], '/api/agent/user-todo');
  await scene('watch, a rule flag whose value is the flag', CHNF, ['watch', 'lark/oc_1', '--mode', 'wake', '--why', F], '/api/agent/channels/watch');
  const wBare = await run(CHNF, ['watch', 'lark/oc_1', '--has-attachment', F, '--mode', 'wake']);   // r12709 (2): a bare rule flag right before the card flag
  S['watch, a bare rule flag before the flag'] = { code: wBare.code, sent: got(wBare, '/api/agent/channels/watch').map((b) => b.args), filed: /requested|watching/.test(wBare.out), card: cards(wBare), err: wBare.err.slice(-200) };
  FAKE.card = null;
  const none = (s) => s.got.length === 0 && s.code !== 0;
  const one = (s, holds) => s.code === 0 && s.got.length === 1 && holds(s.got[0]);
  ok(none(S['reply, the flag, NO text']) && none(S['compose, the flag, NO text']) && none(S['request, the flag, NO reason']) && none(S['reply, the flag, NO conversation']),
    'M1: the flag where a word is missing (no text, no reason, no conversation) — NOTHING received, the verb\'s own refusal (the release refused these lines)', S);
  ok(one(S['the flag first, a text of three dashes'], (b) => b.text === '--- Summary') && S['the flag first, a text of three dashes'].card === 1 && one(S['a text of three dashes, no flag'], (b) => b.text === '--- x') && S['a text of three dashes, no flag'].card === 0,
    'S1: a text that begins with three dashes is a TEXT, received as written — with the flag before it and with no flag (as the release sends it)', S);
  ok(one(S['another bare flag first'], (b) => b.conv === 'lark/oc_1' && b.text === 'hello there') && one(S['a valued flag whose value is the flag'], (b) => b.text === 'hello there') && S['a valued flag whose value is the flag'].card === 0
    && one(S['the flag twice'], (b) => b.text === 'hello there') && S['the flag twice'].card === 1 && one(S['ask, the flag twice'], (b) => !!b.add && b.add.text === 'a question twice asked') && S['ask, the flag twice'].card === 1
    && one(S['watch, a rule flag whose value is the flag'], (b) => JSON.stringify(b.args) === JSON.stringify(['--mode', 'wake', '--why', F])) && S['watch, a rule flag whose value is the flag'].card === 0,
    's1: «the flag was given» is the scan\'s fact — another bare flag first changes nothing, a value that spells the flag is a value (no card line; the watch\'s rule flag keeps its value), the flag twice is one ask (ask too)', S);
  const wb = S['watch, a bare rule flag before the flag'];
  ok(wb.code === 2 && wb.sent.length === 1 && JSON.stringify(wb.sent[0]) === JSON.stringify(['--has-attachment', F, '--mode', 'wake']) && !wb.filed && wb.card === 0 && /unknown flag --card-address/.test(wb.err),
    'r12709 (2): watch with a bare rule flag right before the card flag hands the flag\'s name to the hub as a rule word, and the hub\'s grammar refuses it BY NAME (exit 2, nothing filed, no card line) — the usage and the manual say the flag stands right after the target', wb);
  // r12709 (3): no text verb's table names a MULTI flag (the scan's multi takes every following word: it would swallow the text)
  const chSrc8 = read('data/bin/vibespace-channels');
  const tables = (chSrc8.match(/const CH_TEXT_SPEC = \{[\s\S]*?\n\};/) || [''])[0] + (chSrc8.match(/const CH_VERB_FLAGS = \{[\s\S]*?\n\};/) || [''])[0];
  ok(tables.length > 500 && !/\bmulti\s*:/.test(tables), 'r12709 (3): neither of the channels CLI\'s two tables names a multi flag — the scan\'s multi would swallow a text verb\'s text', tables.length);
  // THE SCAN ITSELF: the flag law's idea of a flag
  const sa = T.scanArgs(['--- Summary', '--why', '--card-address', '--card-address', '-->', '--', '--x=1'], { valued: ['--why'], bare: ['--card-address'] });
  ok(JSON.stringify(sa.words.map((w) => w.word)) === JSON.stringify(['--- Summary', '-->', '--']) && JSON.stringify(sa.flags.map((f) => [f.name, f.bare || false, f.value === undefined ? null : f.value])) === JSON.stringify([['--why', false, '--card-address'], ['--card-address', true, null], ['--x', false, '1']])
    && JSON.stringify(T.positionals(['--- y', '--z', 'w']).map((p) => p.word)) === JSON.stringify(['--- y', 'w']),
    'agent-cli-text scanArgs: a flag is the flag law\'s (two dashes and a letter); a valued flag takes its value whatever it spells; positionals are its words', { words: sa.words, flags: sa.flags });
}

console.log('§8d THE TINY FOLLOW 3 (主开发 r12720) — what the stand-in hub RECEIVED');
{
  const CHNF = path.join(REPO, 'data/bin/vibespace-channels'), ASKF = path.join(REPO, 'data/bin/vibespace-ask');
  const F = '--card-address';
  FAKE.card = { url: 'https://hub.example/card.html#outbox/p-9', relative: false };
  const rs = await run(CHNF, ['resend', 'pr-1']);
  const rsGot = rs.calls.filter((c) => c.method === 'POST' && c.path === '/api/agent/channels/proposals/pr-1/resend');
  ok(rs.code === 0 && rsGot.length === 1 && /proposal pr-6 carries only the files of pr-1/.test(rs.out), '(a) «resend <id>» RESENDS — the hub receives the id\'s resend (it threw on every call: no text row for chText; the release too)', { code: rs.code, out: rs.out.slice(-200), err: rs.err.slice(-200) });
  // (e) every place-reading verb with a place EMPTY (the flag beside it where the verb takes one) — nothing reaches the hub, a refusal
  const EMPTY = {
    refresh: ['refresh'], read: ['read'], attachment: ['attachment', 'lark/oc_1', 'om_1'], react: ['react', F, 'lark/oc_1', 'om_1'], unreact: ['unreact', 'lark/oc_1', 'om_1', F],
    recall: ['recall', 'lark/oc_1', F], compose: ['compose', F, '--to', 'a@example.com', '--subject', 'Hi'], connect: ['connect'], withdraw: ['withdraw'], search: ['search'], resend: ['resend'],
    'reply, no text': ['reply', 'lark/oc_1', F], 'request, no reason': ['request', 'lark/oc_1', F],
  };
  const E = {};
  for (const [k, argv] of Object.entries(EMPTY)) { const r = await run(CHNF, argv); E[k] = { code: r.code, calls: r.calls.length, err: r.err.slice(-120) }; }
  ok(Object.values(E).every((e) => e.code !== 0 && e.calls === 0), '(e) every place-reading verb with a place EMPTY (and the card flag beside it where the verb takes one) sends NOTHING to the hub and refuses', E);
  // (d) a text door whose value spells one of the command's own flags
  const d1 = await run(CHNF, ['reply', 'lark/oc_1', '--text', F]);
  const d2 = await run(ASKF, ['--text', F]);
  ok(d1.code === 2 && d1.calls.length === 0 && /the value of --text is «--card-address», one of this command's own flags/.test(d1.err) && d2.code === 2 && d2.calls.length === 0 && /the value of --text is «--card-address»/.test(d2.err),
    '(d) «--text --card-address» (the value forgotten) is refused BY NAME — channels and ask — nothing reaches the hub (the release filed the flag\'s name as the text)', { d1: d1.err.slice(-200), d2: d2.err.slice(-200) });
  // (e) the flag twice at the watch: both copies leave the words, the card line once, the rule words as written
  const w2 = await run(CHNF, ['watch', 'lark/oc_1', F, F, '--mode', 'wake']);
  const w2Got = w2.calls.filter((c) => c.method === 'POST' && c.path === '/api/agent/channels/watch').map((c) => c.body.args);
  ok(w2.code === 0 && w2Got.length === 1 && JSON.stringify(w2Got[0]) === JSON.stringify(['--mode', 'wake']) && w2.out.split('\n').filter((l) => l.includes('card.html')).length === 1, '(e) watch with the card flag TWICE right after the target: both leave the rule words, one card line', { code: w2.code, got: w2Got, err: w2.err.slice(-160) });
  FAKE.card = null;
  // (e) M1's own scene as a RED run: the read by place as it was (a copy), the flag and no text — the flag's name FILED as the text
  const chSrcM = read('data/bin/vibespace-channels');
  const MM = mutantCopies('cli-m1-red', REPO);
  const chOld = MM.write('data/bin/vibespace-channels', editAnchor(chSrcM, '  if (SCAN) return SCAN.words[k - 1] ? SCAN.words[k - 1].word : undefined;\n', '  return args[k];\n', 'data/bin/vibespace-channels'), 'read-by-place');
  const m1 = await run(chOld, ['reply', 'lark/oc_1', F]);
  const m1Got = m1.calls.filter((c) => c.method === 'POST' && c.path === '/api/agent/channels/reply').map((c) => c.body);
  ok(m1.code === 0 && m1Got.length === 1 && m1Got[0].text === F, 'RED (M1\'s own scene, the read by place as it was, in a copy): «reply <conv> --card-address» FILES the flag\'s name as the text, exit 0 — the legs above can fail', { code: m1.code, got: m1Got });
}

console.log('§8e THE TINY FOLLOW 4 (主开发 r12763) — what the stand-in hub RECEIVED');
{
  const CHNF = path.join(REPO, 'data/bin/vibespace-channels');
  const F = '--card-address';
  const postsTo = (r, route) => r.calls.filter((c) => c.method === 'POST' && c.path === route);
  // (c) the text door whose value is the file door's name — refused by name, nothing received
  const c1 = await run(CHNF, ['reply', 'lark/oc_1', '--text', '--text-file']);
  ok(c1.code === 2 && c1.calls.length === 0 && /the value of --text is «--text-file»/.test(c1.err), '(c) «--text --text-file» (the value forgotten): refused BY NAME, nothing received — the door judge counts the text doors\' own names', c1.err.slice(-200));
  // (d) a stray word after resend's id — said by name, nothing received
  const d1 = await run(CHNF, ['resend', 'pr-1', 'extra']);
  ok(d1.code === 2 && d1.calls.length === 0 && /extra/.test(d1.err) && /give ONE proposal id/.test(d1.err) && !/--text-file|--text -/.test(d1.err), '(d) «resend <id> extra»: the stray word refused BY NAME with resend\'s own remedy (ONE proposal id, r12800 — never the text doors\' advice: resend has none), nothing received', d1.err.slice(-200));
  // (e) an optional flag followed by a word of dashes: the word is no value (the flag law's rule) — a stray, refused, nothing received
  const e1 = await run(CHNF, ['reply', 'lark/oc_1', 'hello there', '--to', '--- x']);
  ok(e1.code === 2 && postsTo(e1, '/api/agent/channels/reply').length === 0, '(e) «reply <conv> "text" --to "--- x"»: the dashes word is no value of the optional --to (as the flag law reads it) — a stray word, refused, nothing received', { code: e1.code, err: e1.err.slice(-200) });
  // (e) the watch: the card flag as a rule flag's value, and once more after it — the value kept, the second copy the card ask
  FAKE.card = { url: 'https://hub.example/card.html#outbox/p-9', relative: false };
  const e2 = await run(CHNF, ['watch', 'lark/oc_1', '--mode', 'wake', '--why', F, F]);
  FAKE.card = null;
  const e2Got = postsTo(e2, '/api/agent/channels/watch').map((c) => c.body.args);
  ok(e2.code === 0 && e2Got.length === 1 && JSON.stringify(e2Got[0]) === JSON.stringify(['--mode', 'wake', '--why', F]) && e2.out.split('\n').filter((l) => l.includes('card.html')).length === 1,
    '(e) watch with the card flag as --why\'s value and once more after it: the value kept for the hub, the second copy the card ask (one card line)', { code: e2.code, got: e2Got, err: e2.err.slice(-160) });
  // (b) THE COPY-AND-SWAP LEG: the channels CLI in a host layout, an OLD copy of the shared module beside it (no scan, no door judge:
  // today's text with the two names cut from its exports), then NONE beside it — each cell as the follow's table says
  const HOST2 = path.join(ROOT, 'host2', '.vibespace', 'bin');
  fs.mkdirSync(HOST2, { recursive: true });
  fs.copyFileSync(CHNF, path.join(HOST2, 'vibespace-channels'));
  fs.copyFileSync(path.join(REPO, 'src/cli-call.js'), path.join(HOST2, 'cli-call.js'));
  const XSRC = read('src/agent-cli-text.js');
  fs.writeFileSync(path.join(HOST2, 'agent-cli-text.js'), editAnchor(XSRC, 'positionals, scanArgs, doorSpellsFlag, strayRefusal,', 'positionals, strayRefusal,', 'src/agent-cli-text.js'));
  const H2 = path.join(HOST2, 'vibespace-channels');
  const cell = async (argv) => { const r = await run(H2, argv); return { code: r.code, calls: r.calls.length, named: /word scan \(agent-cli-text\.js scanArgs\) is missing beside it/.test(r.err) }; };
  const OLD = { resend: await cell(['resend', 'pr-1']), connect: await cell(['connect', 'lark']), read: await cell(['read', 'lark/oc_1']), list: await cell(['list']), status: await cell(['status']) };
  fs.rmSync(path.join(HOST2, 'agent-cli-text.js'));
  const NONE = { resend: await cell(['resend', 'pr-1']), connect: await cell(['connect', 'lark']), read: await cell(['read', 'lark/oc_1']), list: await cell(['list']), status: await cell(['status']) };
  const ran = (c) => c.calls >= 1 && !c.named, refused = (c) => c.code === 2 && c.calls === 0 && c.named;
  ok(ran(OLD.resend) && ran(OLD.connect) && refused(OLD.read) && ran(OLD.list) && ran(OLD.status),
    '(b) AN OLD COPY beside the CLI (the flag law, no scan): resend and connect run (an empty table: the flag law judged the words), read is refused by name with nothing received, list and a bare status run', OLD);
  ok(refused(NONE.resend) && refused(NONE.connect) && refused(NONE.read) && ran(NONE.list) && ran(NONE.status),
    '(b) NO MODULE beside it: every verb that READS a place is refused by name (no flag law judged its words — the cells r12721 took, named), list and a bare status run (no place read, r12763 (a))', NONE);
}

srv.close();
console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
