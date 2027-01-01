#!/usr/bin/env node
// ONE COMMAND OF CODEX's IS ONE CARD, HOWEVER THE CONVERSATION IS READ. In its code mode the program runs a script (the custom tool `exec`) and the script runs the commands: the chat is told of the commands, the program's file has the script under another number and, where it keeps its threads in pages,
// a line for each thing the script did. Read again after a start of the hub, the list had the command and the script around it.
//   ① the words: a command's and a change's as the program's own server says them (the quoting by the published cases of the crate it uses)  ② FOUR READINGS, the same cards with the same words: the file alone, the chat as it is told, its ring read again, both together; and a hub that starts
//   in the middle  ③ WHAT KEEPS THE SCRIPT's OWN CARD: whatever stands on it and on no other  ④ a command that outlives its script, and the looks at it; two scripts at once  ⑤ a file without those lines, card for card as before  ⑥ what stood on a card that goes: its turn, its usage, its place
// The live side is the wrapper's own code. No program, no process, no network. A red copy a rule.
// Run: node scripts/test-codex-one-card.mjs
import { anchored, scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const { ok, report } = checker();
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), HOME = scratch('codex-one-card');
fs.mkdirSync(HOME, { recursive: true }); process.env.HOME = HOME; delete process.env.CODEX_HOME;   // (before the store loads: its folder is this one's)
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), M = mutantCopies('codex-one-card', REPO), J = JSON.stringify, same = (a, b) => J(a) === J(b);
const RULE = 'src/codex-code-mode.js', DRAWER = 'src/codex-message-manager.js', WRAPPER = 'data/bin/codex-chat-wrapper.js';
const C = require('../src/codex-code-mode.js'), { mergeCodexRecords } = require('../src/codex-session-store.js'), NOW = require('../src/codex-message-manager.js').CodexMessageManager;
/** the drawer over a rule with one line changed, and the drawer with one line changed itself */
const byRule = (from, to, tag) => M.load(DRAWER, anchored(read(DRAWER), "require('./codex-code-mode.js')", `require(${J(M.write(RULE, anchored(read(RULE), from, to, tag), tag))})`, tag), tag).CodexMessageManager;
const byDrawer = (from, to, tag) => M.load(DRAWER, anchored(read(DRAWER), from, to, tag), tag).CodexMessageManager;

// ── a conversation as its two writers have it ──
const WSRC = read(WRAPPER), BODY = WSRC.slice(WSRC.indexOf('function handleItemStarted(item, itemId) {'), WSRC.indexOf('function noteUnhandledItem(type) {'));
/** the wrapper's own two doors for a thing that is done → what it writes of it */
function wrapper(ring, now) {
  const arr = (v) => (Array.isArray(v) ? v : []), str = (v) => (typeof v === 'string' ? v : ''), record = (type, payload) => ring.push({ timestamp: new Date(now()).toISOString(), type, payload }), no = () => { };
  const its = { itemState: new Map(), itemCtx: { threadId: 'thr', turnId: 't1' }, currentTurnId: 't1', record, recordItem: (p) => record('response_item', { ...p, thread_id: 'thr', turn_id: 't1' }), emitTaskEvent: (type, p = {}) => record('event_msg', { type, ...p }), asString: str, asArray: arr, meta: { cwd: '/home/u/proj', subagentMetas: [] },
    normalizeOutput: (v) => (typeof v === 'string' ? v : v == null ? '' : J(v)), noteSubagent: no, trackTask: no, scheduleMeta: no, formatToolName: (x) => x, oneLine: (x) => String(x), recordInboundUserMessage: no, userInputToContent: no, itemContentText: no, parseAgentEnvelope: () => null, recordAgentMessage: no, lastReasoningByItem: new Map(), noteUnhandledItem: no };
  return new Function(...Object.keys(its), `${BODY}\nreturn { began: (it) => handleItemStarted(it, it.id), ended: (it) => handleItemCompleted(it, it.id) };`)(...Object.values(its));
}
const T0 = Date.parse('2027-01-01T08:00:00.000Z');
/** `sh`: what is typed in the shell · `told`: the command as the program's server says it */
function talk(fn) {
  const file = [], ring = []; let t = 0; const at = (ms) => { t = ms; }, W = wrapper(ring, () => T0 + t + 3), put = (type, payload, ms) => file.push({ timestamp: new Date(T0 + ms).toISOString(), ordinal: file.length, type, payload }), both = (type, payload, ms) => { put(type, payload, ms); ring.push({ timestamp: new Date(T0 + ms + 3).toISOString(), type, payload }); };
  const line = (item, a, b) => put('event_msg', { type: 'item_completed', thread_id: 'thr', turn_id: 't1', item, started_at_ms: T0 + a, completed_at_ms: T0 + b }, b);
  const api = {
    begins: (ms = 0, said = true) => { both('event_msg', { type: 'task_started', turn_id: 't1' }, ms); if (said) both('response_item', { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'Look at the harbour.' }] }, ms + 1); },
    script: (id, code, ms) => put('response_item', { type: 'custom_tool_call', id: `ctc_${id}`, status: 'completed', call_id: id, name: 'exec', input: code }, ms),
    printed: (id, texts, ms, head = 'Script completed', more = []) => put('response_item', { type: 'custom_tool_call_output', id: `ctco_${id}`, call_id: id, output: [{ type: 'input_text', text: `${head}\nWall time 0.1 seconds\nOutput:\n` }, ...texts.map((text) => ({ type: 'input_text', text })), ...more] }, ms),
    call: (id, name, args, ms) => put('response_item', { type: 'function_call', id: `fc_${id}`, name, arguments: J(args), call_id: id }, ms),
    came: (id, output, ms) => put('response_item', { type: 'function_call_output', id: `fco_${id}`, call_id: id, output }, ms),
    command: (id, sh, told, out, a, b, { status = 'completed', proc = null, lined = true } = {}) => {
      const it = { type: 'commandExecution', id: `exec-${id}`, command: told, cwd: '/home/u/proj' }; at(a); W.began({ ...it, status: 'inProgress' }); if (b === null) return; at(b); W.ended({ ...it, status, aggregatedOutput: out || null, exitCode: status === 'completed' ? 0 : 1 });
      if (lined) line({ type: 'CommandExecution', id: `exec-${id}`, ...(proc ? { process_id: proc } : {}), command: ['/usr/bin/zsh', '-lc', sh], cwd: 'file:///home/u/proj', parsed_cmd: [], source: 'unified_exec_startup', status, ...(out ? { aggregated_output: out } : {}), exit_code: status === 'completed' ? 0 : 1 }, a, b);
    },
    change: (id, changes, list, a, b, { status = 'completed', lined = true } = {}) => { const it = { type: 'fileChange', id: `exec-${id}`, changes: list }; at(a); W.began({ ...it, status: 'inProgress' }); at(b); W.ended({ ...it, status }); if (lined) line({ type: 'FileChange', id: `exec-${id}`, changes, status, stdout: 'Success. Updated the following files:\nA /home/u/proj/new.md\n', stderr: '' }, a, b); },
    tool: (id, args, end, a, b) => { const it = { type: 'mcpToolCall', id: `exec-${id}`, server: 'maps', tool: 'find', arguments: args }; at(a); W.began({ ...it, status: 'inProgress' }); at(b); W.ended({ ...it, status: end.error ? 'failed' : 'completed', result: end.result ? { ...end.result, structuredContent: null } : null, error: end.error || null }); line({ type: 'McpToolCall', id: `exec-${id}`, server: 'maps', tool: 'find', arguments: args, status: end.error ? 'failed' : 'completed', ...end }, a, b); },
    line, put, both,
    says: (text, ms) => both('response_item', { type: 'message', role: 'assistant', content: [{ type: 'output_text', text }] }, ms),
    ends: (ms, type = 'task_complete') => both('event_msg', { type, turn_id: 't1' }, ms), next: (ms) => both('event_msg', { type: 'task_started', turn_id: 't2' }, ms),
  };
  fn(api); const byTime = (l) => l.map((r, i) => [r, i]).sort(([a, i], [b, j]) => Date.parse(a.timestamp) - Date.parse(b.timestamp) || i - j).map(([r]) => structuredClone(r)); return { file: byTime(file), ring: byTime(ring) };
}
/** a card as a person reads it */
const shown = (mm) => mm.messages.filter((m) => m.role === 'tool' || m.role === 'assistant').map((m) => (m.role === 'assistant' ? m.content[0].text : m.collab ? `[${m.collab.dir}]` : { is: m.toolName, id: m.toolCallId, of: m.content[0].input, out: m.content[0].output ?? null, now: m.status }));
const history = (list, K = NOW) => { const mm = new K('s', { threadId: 'thr' }); mm.convertHistory(structuredClone(list)); return mm; }, live = (list, K = NOW) => { const mm = new K('s', { threadId: 'thr' }); for (const r of structuredClone(list)) mm.processLive(r); return mm; };
const four = (w, K = NOW) => ({ file: shown(history(w.file, K)), told: shown(live(w.ring, K)), ring: shown(history(w.ring, K)), both: shown(history(mergeCodexRecords(structuredClone(w.file), structuredClone(w.ring)), K)) });
const agree = (r) => same(r.file, r.told) && same(r.ring, r.told) && same(r.both, r.told), names = (l) => l.map((x) => (typeof x === 'string' ? x : x.id)), bash = (id, command, out, now = 'complete') => ({ is: 'Bash', id: `exec-${id}`, of: { command, cwd: '/home/u/proj' }, out, now });

console.log('① the words');
{
  // the published cases of the crate shlex 1.3 (src/lib.rs, `test_quote`), which the program joins a command with; NL is a line break
  const cases = [['', "''"], ['foobar', 'foobar'], ['foo bar', "'foo bar'"], ['"foo bar\'"', '"\\"foo bar\'\\""'], ["'foo bar'", '"\'foo bar\'"'], ['"', "'\"'"], ['"\'', '"\\"\'"'], ['hello!world', "'hello!world'"], ["'hello!world", '"\'hello"\'!world\''], ["'hello!", '"\'hello"\'!\''], ['hello ^ world', "'hello ''^ world'"], ['hello^', "hello'^'"], ["!world'", "'!world'\"'\""], ['{a, b}', "'{a, b}'"],
    ['\n', "'\n'"], ['^', "'^'"], ['foo^bar', "foo'^bar'"], ['\nx^', "'\nx''^'"], ['\n^x', "'\n''^x'"], ['\n ^x', "'\n ''^x'"], ['{a,b}', "'{a,b}'"], ['a,b', "'a,b'"], ['a..b', 'a..b'], ["'$", "\"'\"'$'"], ['"^', "'\"''^'"]];
  const wrong = cases.filter(([a, b]) => C.joined([a]) !== b); ok(wrong.length === 0, `each of the crate's ${cases.length} published cases is quoted as it quotes it`, wrong.map(([a]) => [a, C.joined([a])]));
  ok(C.joined(['/usr/bin/zsh', '-lc', 'git status']) === "/usr/bin/zsh -lc 'git status'" && C.joined(['a', 'b\0']) === '<command included NUL byte>' && C.joined(['echo', '渔港']) === "echo '渔港'", 'a command is its words with a blank between them; one that cannot be said is named as the program names it');
  const c = C.changeOf({ status: 'failed', changes: { '/b.md': { type: 'update', unified_diff: '@@ -1 +1 @@\n-a\n+b\n', move_path: '/c.md' }, '/a.md': { type: 'add', content: 'x\n' }, '/z.md': { type: 'delete', content: 'y\n' } } });
  ok(same(c.input.changes, [{ path: '/a.md', kind: { type: 'add' }, diff: 'x\n' }, { path: '/b.md', kind: { type: 'update', move_path: '/c.md' }, diff: '@@ -1 +1 @@\n-a\n+b\n\n\nMoved to: /c.md' }, { path: '/z.md', kind: { type: 'delete' }, diff: 'y\n' }]) && c.isError === true, 'changes stand by their paths, each with its own text, and a file that moved says where to', c);
}

console.log('② four readings');
const LS = 'const r = await tools.exec_command({cmd:"ls quay", yield_time_ms:1000});\ntext(r.output);', LS_SAID = "/usr/bin/zsh -lc 'ls quay'";
const one = talk((a) => { a.begins(); a.script('call_A', LS, 1000); a.command('a1', 'ls quay', LS_SAID, 'north\nsouth\n', 1050, 1100); a.printed('call_A', ['north\nsouth\n'], 1110); a.says('Two quays.', 2000); a.ends(2100); });
{
  const want = [bash('a1', LS_SAID, 'north\nsouth\n'), 'Two quays.'], r = four(one); ok(same(r.told, want) && agree(r), 'a command in a script is one card, with the same number, words and end: read from the file, told as it happens, read from the ring, and from both together', r);
  const Before = M.load(DRAWER, anchored(anchored(read(DRAWER), 'if (known === null || !this._drawInner(it, known))', 'if (known === null || true)', 'as-it-was'), "else if (item.name === 'exec' && typeof rawInput === 'string')", "else if (item.name === 'never' && typeof rawInput === 'string')", 'as-it-was'), 'as-it-was').CodexMessageManager, Both = byRule('!s.gone && this.told(s, ends)', '!s.gone && false', 'the-script-stays'), b = four(one, Before), s = four(one, Both);
  ok(names(b.file).join() === 'call_A,Two quays.' && names(b.both).join() === 'call_A,exec-a1,Two quays.', 'RED (its own line not read and no script known, as it was): the file shows the script, and both together the script and the command', { file: names(b.file), both: names(b.both) });
  ok(names(s.file).join() === 'call_A,exec-a1,Two quays.', 'RED (the script\'s card never goes): two cards from the file alone', names(s.file));
}
{
  const PUT = 'const p = `*** Begin Patch\n*** Add File: new.md\n+x\n*** End Patch`;\ntext(await tools.apply_patch(p));', w = talk((a) => { a.begins(); a.script('call_P', PUT, 1000); a.change('p1', { '/home/u/proj/new.md': { type: 'add', content: 'x\n' } }, [{ path: '/home/u/proj/new.md', kind: { type: 'add' }, diff: 'x\n' }], 1050, 1060); a.printed('call_P', ['{}'], 1070); a.ends(2000); }), r = four(w);
  ok(agree(r) && names(r.file).join() === 'exec-p1' && r.file[0].is === 'Patch' && r.file[0].of.file_path === '/home/u/proj/new.md' && r.file[0].of.patch === '*** Add File: /home/u/proj/new.md\nx\n', 'a change of a file that a script made: one card, the same in each', r);
  const AO = require('../src/harnesses/artifacts-of.js').codex, ops = (l) => l.flatMap((x) => AO(x)); ok(same(ops(w.file), [{ path: '/home/u/proj/new.md', op: 'write', bytes: null, id: 'exec-p1' }]) && same(ops(w.file), ops(w.ring)), 'the file that it wrote is a deliverable in each, by the same number, so that one told twice counts once', [ops(w.file), ops(w.ring)]);
  const no = talk((a) => { a.begins(); a.script('call_P', PUT, 1000); a.change('p1', { '/home/u/proj/new.md': { type: 'add', content: 'x\n' } }, [{ path: '/home/u/proj/new.md', kind: { type: 'add' }, diff: 'x\n' }], 1050, 1060, { status: 'failed' }); a.printed('call_P', ['{}'], 1070); a.ends(2000); }), f = four(no); ok(agree(f) && f.told[0].now === 'error', 'one that failed has failed in each (the chat was told that it was made)', f);
}
{
  const TOOL = 'const r = await tools.mcp__maps__find({name: "quay"});\ntext(r.content[0].text);', of = (end, out) => talk((a) => { a.begins(); a.script('call_T', TOOL, 1000); a.tool('t1', { name: 'quay' }, end, 1050, 1300); a.printed('call_T', out, 1310); a.ends(2000); });
  const r = four(of({ result: { content: [{ type: 'text', text: 'two quays' }, { type: 'image', data: 'AAAA' }] } }, ['two quays'])), bad = four(of({ error: { message: 'no such harbour' } }, [])); ok(agree(r) && same(r.told, [{ is: 'mcp__maps__find', id: 'exec-t1', of: { name: 'quay' }, out: 'two quays\n[image]', now: 'complete' }]) && agree(bad) && bad.told[0].out === 'no such harbour' && bad.told[0].now === 'error', 'a tool of a server that a script called: its words, in each, and not the form they came in; where it failed, why', { r, bad });
  const Raw = byDrawer("if (typeof raw === 'string' && /^mcp__/.test(", "if (typeof raw === 'number' && /^mcp__/.test(", 'the-form-as-it-came'); ok(/^\{"content":/.test(four(of({ result: { content: [{ type: 'text', text: 'two quays' }] } }, ['two quays']), Raw).told[0].out), 'RED (as the wrapper hands it on): the open chat shows the whole form');
  const DECL = 'text(await tools.apply_patch("*** Begin Patch\\n*** End Patch"));', no = talk((a) => { a.begins(); a.script('call_P', DECL, 1000); a.change('p1', { '/home/u/proj/new.md': { type: 'add', content: 'x\n' } }, [{ path: '/home/u/proj/new.md', kind: { type: 'add' }, diff: 'x\n' }], 1050, 1060, { status: 'declined' }); a.printed('call_P', ['{}'], 1070); a.ends(2000); }), d = four(no); ok(agree(d) && d.told[0].now === 'error', 'a change that the person declined was not made, in each', d);
}
{
  const MANY = 'const cmds = ["ls a", "ls b"];\nconst rs = await Promise.all(cmds.map((cmd) => tools.exec_command({cmd})));\n// the tools we have\nfor (const r of rs) text(r); text("---");', J1 = (out, x = 0) => J({ chunk_id: 'ab12', wall_time_seconds: 0.05, exit_code: x, original_token_count: 3, output: out });
  const w = talk((a) => { a.begins(); a.script('call_M', MANY, 1000); a.command('m1', 'ls a', "/usr/bin/zsh -lc 'ls a'", 'one\n', 1050, 1200); a.command('m2', 'ls b', "/usr/bin/zsh -lc 'ls b'", 'ls: b: no such file\n', 1060, 1100, { status: 'failed' }); a.printed('call_M', [J1('one\n'), J1('ls: b: no such file\n', 2), '---'], 1210); a.ends(2000); }), r = four(w);
  ok(agree(r) && names(r.file).join() === 'exec-m1,exec-m2' && r.file[1].now === 'error', 'two commands of one script are two cards, in the order they began, though the second ended first; what a script is handed of a command says nothing more than its card', { r, names: names(r.file) });
  const Ended = byDrawer('if (fresh && behind)', 'if (fresh && !behind)', 'as-they-end'); ok(names(shown(history(w.file, Ended))).join() === 'exec-m2,exec-m1', 'RED (laid where they end): the second one first', names(shown(history(w.file, Ended))));
}
{
  // the hub starts while the second command runs: what it reads has the script's call and no end of it, and the chat is told of the rest
  const TWO = 'const a = await tools.exec_command({cmd:"make a"});\nconst b = await tools.exec_command({cmd:"make b"});\ntext(a.output + b.output);', w = talk((a) => { a.begins(); a.script('call_T', TWO, 1000); a.command('t1', 'make a', "/usr/bin/zsh -lc 'make a'", 'a made\n', 1050, 1500); a.command('t2', 'make b', "/usr/bin/zsh -lc 'make b'", 'b made\n', 1550, 2500); a.printed('call_T', ['a made\nb made\n'], 2510); a.ends(3000); });
  const cut = (at) => { const upto = (l) => l.filter((r) => Date.parse(r.timestamp) <= T0 + at), mm = history(mergeCodexRecords(structuredClone(upto(w.file)), structuredClone(upto(w.ring)))); const then = names(shown(mm)).join(); for (const r of w.ring) if (Date.parse(r.timestamp) > T0 + at) mm.processLive(structuredClone(r)); return [then, names(shown(mm)).join(), shown(mm).every((x) => x.now === 'complete')]; };
  ok(same([cut(1400), cut(1530), cut(2000), cut(2505)], [['exec-t1', 'exec-t1,exec-t2', true], ['exec-t1', 'exec-t1,exec-t2', true], ['exec-t1,exec-t2', 'exec-t1,exec-t2', true], ['exec-t1,exec-t2', 'exec-t1,exec-t2', true]]) && agree(four(w)), 'a hub that starts while a script runs has its commands alone, and the chat goes on with the same cards', [1400, 1530, 2000, 2505].map(cut));
  const Waits = byRule('open = !said && ends && did.length > 0', 'open = false', 'an-open-one-stays'), mm = history(mergeCodexRecords(w.file.filter((r) => Date.parse(r.timestamp) <= T0 + 2000), w.ring.filter((r) => Date.parse(r.timestamp) <= T0 + 2000)), Waits); ok(names(shown(mm)).join() === 'call_T,exec-t1,exec-t2', 'RED (only a script that ended can go): its card stands beside them, and nobody ever tells the chat of its end', names(shown(mm)));
}

console.log('③ what keeps the script\'s own card');
{
  const of = (code, printed, { head, more, does = true, status } = {}) => talk((a) => { a.begins(); a.script('call_A', code, 1000); if (does) a.command('a1', 'ls quay', LS_SAID, 'north\nsouth\n', 1050, 1100, { status }); a.printed('call_A', printed, 1110, head, more); a.ends(2000); }), file = (w, K) => names(shown(history(w.file, K))).join();
  const keeps = {
    'it ran nothing': of('text(String(6 * 7));', ['42'], { does: false }), 'it printed something of its own': of(LS, ['2 quays']), 'it failed': of(LS, ['north\nsouth\n', 'Script error:\nr is not defined'], { head: 'Script failed' }), 'it was ended': of(LS, ['north\nsouth\n'], { head: 'Script terminated' }),
    'it goes on': of(LS, ['north\nsouth\n'], { head: 'Script running with cell ID 3' }), 'it used a tool that has no card here': of('await tools.update_plan({plan:[]});\n' + LS, ['north\nsouth\n']), 'it typed into a program': of(LS + '\nawait tools.write_stdin({session_id: 7, chars: "y\\n"});', ['north\nsouth\n']),
    'it names two commands and one has a card': of(LS + '\nawait tools.exec_command({cmd:"ls b"});', ['north\nsouth\n']), 'it hands its tools on': of('const t = tools;\n' + LS, ['north\nsouth\n']), 'its text was cut': of(LS.slice(0, 50), ['north\nsouth\n']), 'it shows a picture': of(LS, ['north\nsouth\n'], { more: [{ type: 'input_image', image_url: 'data:image/png;base64,AAAA' }] }),
    'what it was handed has more than we know': of(LS, [J({ output: 'north\nsouth\n', exit_code: 0, found: 2 })]),
  };
  const gone = Object.entries(keeps).filter(([k, w]) => file(w) !== (k === 'it ran nothing' ? 'call_A' : 'call_A,exec-a1')); ok(gone.length === 0, `it stays where something stands on it and on no other card: ${Object.keys(keeps).join(' · ')}`, gone.map(([k, w]) => [k, file(w)]));
  const goes = { 'its text speaks of tools in a word and in a remark': of('/* tools of the trade */\nconst n = "tools"; const m = `tools ${n}`; const x = /tools/.test(n);\n' + LS, ['north\nsouth\n']), 'by a name in brackets': of(LS.replace('tools.exec_command', 'tools["exec_command"]'), ['north\nsouth\n']), 'it printed nothing': of(LS, []), 'its output was cut in the middle': of(LS, ['Warning: truncated output (original token count: 9000)\nTotal output lines: 2\n\nnor…8990 tokens truncated…uth\n']), 'the person stopped it': of(LS, [], { head: 'x' }) };
  goes['the person stopped it'].file.find((r) => r.payload.type === 'custom_tool_call_output').payload.output = 'aborted by user after 3.2s';
  const stay = Object.entries(goes).filter(([, w]) => file(w) !== 'exec-a1'); ok(stay.length === 0, `and it goes: ${Object.keys(goes).join(' · ')}`, stay.map(([k, w]) => [k, file(w)]));
  const Blind = byRule('return cards.length > 0 && s.texts.every((t) => stands(t, cards, runs));', 'return cards.length > 0;', 'what-it-printed-unread'), Any = byRule('const kind = kindOf(name); if (!kind) return null;', "const kind = kindOf(name) || 'bash'; if (!kind) return null;", 'any-tool'), All = byRule('if (has(kind) < n && !(open', 'if (has(kind) < 0 && !(open', 'not-counted');
  ok(file(keeps['it printed something of its own'], Blind) === 'exec-a1' && file(keeps['it names two commands and one has a card'], All) === 'exec-a1', 'RED (what it printed is not looked at; its commands are not counted): a line that stands nowhere else is gone, and so is a command', [file(keeps['it printed something of its own'], Blind), file(keeps['it names two commands and one has a card'], All)]);
  ok(C.namesOf('tools.exec_command({}); tools.update_plan({})') === null && M.load(RULE, anchored(read(RULE), 'const kind = kindOf(name); if (!kind) return null;', "const kind = kindOf(name) || 'bash';", 'any-tool-2'), 'any-tool-2').namesOf('tools.exec_command({}); tools.update_plan({})') !== null && !!Any, 'RED (a tool that nobody here knows counts as a command): what it did is told by nothing');
}

console.log('④ one that outlives its script');
{
  const RUN = 'const r = await tools.exec_command({cmd:"make all", yield_time_ms:1000});\ntext(r);', LOOK = 'text(await tools.write_stdin({session_id: 4711, chars: ""}));', res = (o) => J({ chunk_id: 'c1', wall_time_seconds: 1, ...o });
  const w = talk((a) => {
    a.begins(); a.script('call_R', RUN, 1000); a.command('r1', 'make all', "/usr/bin/zsh -lc 'make all'", 'step 1\nstep 2\ndone\n', 1050, 9000, { proc: '4711' }); a.printed('call_R', [res({ session_id: 4711, output: 'step 1\n' })], 2050); a.says('It runs on.', 2500);
    a.script('call_L', LOOK, 3000); a.printed('call_L', [res({ session_id: 4711, output: 'step 2\n' })], 4000); a.script('call_A', LS, 5000); a.command('a1', 'ls quay', LS_SAID, 'north\nsouth\n', 5050, 5100); a.printed('call_A', ['north\nsouth\n'], 5110); a.script('call_E', LOOK, 8000); a.printed('call_E', [res({ exit_code: 0, output: 'done\n' })], 9010); a.says('All made.', 9500); a.ends(9600);
  });
  const r = four(w); ok(agree(r) && names(r.file).join() === 'exec-r1,It runs on.,exec-a1,All made.' && r.file[0].out === 'step 1\nstep 2\ndone\n', 'a command that runs on behind its script stands where it began, once; the looks at how it goes on have no card of their own', { file: names(r.file), both: names(r.both), told: names(r.told) });
  const began = (l) => l.messages.find((m) => m.toolCallId === 'exec-r1').ts - T0; ok(same([began(history(w.file)), began(live(w.ring)), began(history(mergeCodexRecords(structuredClone(w.file), structuredClone(w.ring))))], [1050, 1053, 1053]), 'its card has the time at which it began (the chat hears of it three milliseconds later here), not that of its end', [began(history(w.file)), began(live(w.ring))]);
  const half = { file: w.file.filter((x) => Date.parse(x.timestamp) < T0 + 8500), ring: w.ring }; ok(names(shown(history(half.file))).join() === 'call_R,It runs on.,call_L,exec-a1,call_E', 'while it runs, the file alone has no line of it: its script stands, and each look', names(shown(history(half.file))));
  const Alone = byRule('...(proc ? this.lookers.get(String(proc)) || [] : [])', '', 'the-lookers-unasked'); ok(names(shown(history(w.file, Alone))).join() === 'exec-r1,It runs on.,call_L,exec-a1,All made.', 'RED (its end is no news to those that looked): the first look stays', names(shown(history(w.file, Alone))));
  const cell = talk((a) => { a.begins(); a.script('call_C', LS, 1000); a.printed('call_C', [], 1500, 'Script running with cell ID 12'); a.command('a1', 'ls quay', LS_SAID, 'north\nsouth\n', 1050, 2500); a.call('call_W', 'wait', { cell_id: '12' }, 2000); a.came('call_W', [{ type: 'input_text', text: 'Script completed\nWall time 1.5 seconds\nOutput:\n' }, { type: 'input_text', text: 'north\nsouth\n' }], 2600); a.ends(3000); }), f = shown(history(cell.file));
  ok(same(names(f.filter((x) => typeof x !== 'string')), ['exec-a1']) && f.includes('[wait]'), 'a script that went on behind its first answer is judged when its end comes; the row of the wait stands as before', f);
}
{
  const w = talk((a) => { a.begins(); a.script('call_1', LS, 1000); a.script('call_2', 'text((await tools.exec_command({cmd:"ls \\"b c\\""})).output);', 1001); a.command('p2', 'ls "b c"', "/usr/bin/zsh -lc 'ls \"b c\"'", 'boat\n', 1050, 1090); a.command('p1', 'ls quay', LS_SAID, 'north\n', 1052, 1095); a.printed('call_2', ['boat\n'], 1100); a.printed('call_1', ['north\n'], 1101); a.ends(2000); }), f = names(shown(history(w.file)));
  ok(f.join() === 'exec-p1,exec-p2' && names(four(w).both).length === 2, 'two scripts at once: each command is its own script\'s, by its words', { f, both: names(four(w).both) });
}

{
  // a turn that the person stopped: the program may write what came of the script when the next one runs already
  const stop = (output) => talk((a) => { a.begins(); a.script('call_A', LS, 1000); a.command('a1', 'ls quay', LS_SAID, 'north\n', 1050, 1100, { status: 'failed' }); a.ends(1500, 'turn_aborted'); a.next(3000); if (output) a.put('response_item', { type: 'custom_tool_call_output', call_id: 'call_A', output }, 3001); a.says('Again.', 3500); a.put('event_msg', { type: 'task_complete', turn_id: 't2' }, 3600); });
  const cut = stop('aborted by user after 0.5s'), never = stop(null), word = stop([{ type: 'input_text', text: 'Script completed\nWall time 0.1 seconds\nOutput:\n' }, { type: 'input_text', text: 'seven boats' }]), f = (w) => shown(history(w.file)).map((x) => (typeof x === 'string' ? x : x.id === 'call_A' ? x.out : x.id));
  ok(agree(four(cut)) && same(f(cut), ['exec-a1', 'Again.']) && same(f(never), ['exec-a1', 'Again.']) && same(f(word).map((x) => x.split('\n').pop()), ['exec-a1', 'seven boats', 'Again.']), 'the end of a script that comes only in the next turn draws nothing where it says nothing; what it printed of its own is there', [f(cut), f(never), f(word)]);
  const Unasked = byDrawer('this._lateEnds.delete(toolCallId) && ', 'false && ', 'late-ends-unasked'); ok(names(shown(history(cut.file, Unasked))).join() === 'exec-a1,call_A,Again.', 'RED (nobody remembers it): a card that says «aborted by user», and no more', names(shown(history(cut.file, Unasked))));
}

console.log('⑤ a file without those lines');
{
  const old = talk((a) => { a.begins(); a.script('call_A', LS, 1000); a.command('a1', 'ls quay', LS_SAID, 'north\nsouth\n', 1050, 1100, { lined: false }); a.printed('call_A', ['north\nsouth\n'], 1110); a.call('call_D', 'exec_command', { cmd: 'ls', workdir: '/w' }, 1200); a.came('call_D', 'x', 1300); a.says('Two quays.', 2000); a.ends(2100); });
  const Never = byDrawer("else if (item.name === 'exec' && typeof rawInput === 'string')", "else if (item.name === 'never' && typeof rawInput === 'string')", 'no-script-known'), full = (K) => J(history(old.file, K).messages.map(({ ts, ...m }) => m)); ok(full(NOW) === full(Never) && names(shown(history(old.file))).join() === 'call_A,call_D,Two quays.', 'it is read as ever, field for field: the script is the card', names(shown(history(old.file))));
  const both = names(shown(history(mergeCodexRecords(structuredClone(old.file), structuredClone(old.ring))))); ok(both.join() === 'exec-a1,call_D,Two quays.', 'beside what the chat was told, the command is the card, and not both', both);
  const quick = talk((a) => { a.begins(); for (const [i, ms] of [[1, 1000], [2, 1400], [3, 1900]]) { a.script(`call_${i}`, LS, ms); a.command(`q${i}`, 'ls quay', LS_SAID, 'north\n', ms + 20, ms + 60, { lined: false }); a.printed(`call_${i}`, ['north\n'], ms + 61); } a.ends(3000); }), qs = names(shown(history(mergeCodexRecords(structuredClone(quick.file), structuredClone(quick.ring))))); ok(qs.join() === 'exec-q1,exec-q2,exec-q3', 'three of them within a second are each its own script\'s', qs);
  const again = structuredClone(one.file), at = again.findIndex((r) => r.payload.type === 'custom_tool_call_output'); again.splice(at + 1, 0, { ...again.find((r) => r.payload.type === 'custom_tool_call'), timestamp: again[at].timestamp }); const Fresh = byDrawer('if (this._scripts.went(item.call_id)) return;', '', 'told-again'); ok(names(shown(history(again))).join() === 'exec-a1,Two quays.' && names(shown(history(again, Fresh))).join() === 'exec-a1,call_A,Two quays.', 'a call that is told again draws nothing. RED (not asked whether its card went): it comes back, and never ends', [names(shown(history(again))), names(shown(history(again, Fresh)))]);
  const direct = talk((a) => { a.begins(); a.call('call_D', 'exec_command', { cmd: 'ls', workdir: '/w' }, 1000); a.line({ type: 'CommandExecution', id: 'call_D', command: ['/bin/sh', '-c', 'ls'], cwd: 'file:///w', status: 'completed', aggregated_output: 'x\n' }, 1010, 1020); a.came('call_D', 'Exit code: 0\nx', 1030); a.ends(2000); }); ok(same(shown(history(direct.file)), [{ is: 'Bash', id: 'call_D', of: { cmd: 'ls', workdir: '/w' }, out: 'Exit code: 0\nx', now: 'complete' }]), 'a command that was no script\'s has its own call, and its line adds nothing', shown(history(direct.file)));
}

console.log('⑥ what stood on a card that goes');
{
  const U = { input_tokens: 10, cached_input_tokens: 0, output_tokens: 5, reasoning_output_tokens: 0, total_tokens: 15 }, count = (n) => ({ type: 'token_count', info: { total_token_usage: { ...U, total_tokens: n }, last_token_usage: U, model_context_window: 1000 } });
  const w = talk((a) => { a.begins(0, false); a.script('call_A', LS, 1000); a.put('event_msg', count(15), 1010); a.command('a1', 'ls quay', LS_SAID, 'north\nsouth\n', 1050, 1100); a.printed('call_A', ['north\nsouth\n'], 1110); a.says('Two quays.', 2000); a.put('event_msg', count(30), 2010); a.ends(2100); }), mm = history(w.file), [card, words] = mm.messages.filter((m) => m.role !== 'user'), rid = (m) => String(m.meta && m.meta.requestId);
  ok(card.turnStart === true && words.turnStart !== true && rid(card).endsWith(':15') && rid(words).endsWith(':30') && mm.messages.every((m) => mm.messageIndex.get(m.id) === m) && mm.messageIndex.size === mm.messages.length && !mm.pendingToolCalls.size && !mm._cmdOpen.size, 'a turn that nobody typed begins at the command now, which has the usage of the answer that wrote the script; the answer behind it has its own; nothing of the script is known any more', { turnStart: [card.turnStart, words.turnStart], usage: [rid(card), rid(words)], left: [mm.messageIndex.size, mm.messages.length, mm.pendingToolCalls.size, mm._cmdOpen.size] });
  const late = talk((a) => { a.begins(); a.script('call_R', 'text(await tools.exec_command({cmd:"make all"}));', 1000); a.printed('call_R', [J({ session_id: 9, output: '' })], 1100); a.says('It runs on.', 1500); a.put('event_msg', count(15), 1510); a.command('r1', 'make all', "/usr/bin/zsh -lc 'make all'", 'done\n', 1050, 3000, { proc: '9' }); a.says('All made.', 3500); a.put('event_msg', count(30), 3510); a.ends(3600); }), ms = history(late.file).messages.filter((m) => m.role !== 'user');
  ok(same(ms.map(rid).map((x) => x.split(':').pop()), ['15', '15', '30']), 'one that comes back to its place takes the usage of the answer that began it, and moves no other\'s', ms.map((m) => [m.toolCallId || m.content[0].text, rid(m)]));
  const look = talk((a) => { a.begins(); a.script('call_R', 'text(await tools.exec_command({cmd:"make all"}));', 1000); a.command('r1', 'make all', "/usr/bin/zsh -lc 'make all'", 'done\n', 1050, 1200, { proc: '9' }); a.printed('call_R', [J({ exit_code: 0, output: 'done\n' })], 1210); a.script('call_L', 'text(await tools.write_stdin({session_id: 9}));', 1300); a.put('event_msg', count(15), 1310); a.printed('call_L', [J({ exit_code: 0, output: '' })], 1400); a.says('All made.', 1500); a.put('event_msg', count(30), 1510); a.ends(1600); }), of = (K) => history(look.file, K).messages.filter((m) => m.role !== 'user').map(rid).map((x) => x.split(':').pop());
  const Unmoved = byDrawer('if (i < this._usageMark) this._usageMark--; const next', 'const next', 'the-mark-unmoved'); ok(same(of(NOW), ['15', '30']) && same(of(Unmoved), ['15', 'null']), 'what stands behind a card that went is counted with its own answer. RED (the mark of what was counted stays where it was): it has no usage', [of(NOW), of(Unmoved)]);
  const two = talk((a) => { a.begins(); a.script('call_M', 'const a = await tools.exec_command({cmd:"ls a"}), b = await tools.exec_command({cmd:"ls b"});\ntext(a.output); text(b.output);', 1000); a.put('event_msg', count(15), 1010); a.command('m1', 'ls a', "/usr/bin/zsh -lc 'ls a'", 'one\n', 1050, 1100); a.command('m2', 'ls b', "/usr/bin/zsh -lc 'ls b'", 'two\n', 1110, 1200); a.printed('call_M', ['one\n', 'two\n'], 1210); a.says('Both.', 1500); a.put('event_msg', count(30), 1510); a.ends(1600); }), its = (K) => history(two.file, K).messages.filter((m) => m.role !== 'user').map(rid).map((x) => x.split(':').pop()), First = byDrawer('if (card.meta) for (const d of did) if', 'if (card.meta) for (const d of did.slice(0, 1)) if', 'the-first-alone');
  ok(same(its(NOW), ['15', '15', '30']) && same(its(First), ['15', '30', '30']), 'each command of a script has the usage of the answer that wrote it. RED (the first alone): the second is counted with the next answer', [its(NOW), its(First)]);
  const over = history(w.file); ok(over._scripts.list.length === 0 && over._scripts.byCall.size === 0, 'between two turns nothing of a script is kept');
}
report();
