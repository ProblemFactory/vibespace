#!/usr/bin/env node
// test-codex-permission-table — ONE TABLE SAYS WHAT CODEX MAY DO WITHOUT ASKING (src/codex-permission-table.js; 主开发 r16113 / r16127, lane bl-design).
// It stood three times, and the one that decides, the chat wrapper's, was compared with nothing: a line that tells a person what a Codex worker may do
// would have been read from a mirror. Here every mode is asked of the REAL adapter, the REAL wrapper (over a stand-in app-server: no codex runs) and
// the form's source, against the words of 2.369.454 written out below. That the three read the table (④), and that there is no second one (⑤), stand beside copies without it.
//   ① the table: the four modes, a word nobody knows, the closed words the pick's row offers, which hand picks keep within a mode
//   ② the adapter: a terminal's flags, the network opened for it, the machine without a sandbox program, the pick
//   ③ the wrapper: what thread/start and turn/start carry, with VibeSpace's agent tools on and off, with a pick, after a live change
//   ④ the three move with the table: a changed table is read by each; a reader with a row of its own does not move (RED)
//   ⑤ no second table: who names a sandbox and an approval together, by file; a wrapper that cannot read the table starts at the strictest row, and says so in the chat
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { gitEnvFrom } from './git-env.mjs';
import { anchored } from './scratch.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}: ${n}`); if (c) { pass++; console.log('  ✓', n); } else { fail++; console.log('  ✗', n, e === undefined ? '' : JSON.stringify(e)); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const MK = mutantCopies('codex-permission-table', REPO), TMP = path.join(MK.dir, 'runs'), LIVE = new Set();   // the copies' folder goes at the exit, whatever failed; so do the wrappers still running
process.on('exit', () => { for (const w of LIVE) { try { w.kill('SIGKILL'); } catch { } } });
const TABLE = 'src/codex-permission-table.js', ADAPTER = 'src/adapters/codex.js', WRAPPER = 'data/bin/codex-chat-wrapper.js', FORM = 'src/lib/new-session-form.js', READER = 'src/codex-message-manager.js', PAGE = 'src/lib/chat-renderers.js';

// THE WORDS OF 2.369.454, written out: whoever changes the table changes them here, on purpose → [mode, approval, sandbox, the app-server's policy type]
const WAS = [['default', 'on-request', 'workspace-write', 'workspaceWrite'], ['read-only', 'never', 'read-only', 'readOnly'], ['safe-yolo', 'on-failure', 'workspace-write', 'workspaceWrite'], ['yolo', 'never', 'danger-full-access', 'dangerFullAccess']];
const policy = (type, network) => (type === 'dangerFullAccess' ? { type } : { type, networkAccess: network });

console.log('① the table');
{
  const T = require('../' + TABLE), { capsOf } = require('../src/backend-caps.js');
  ok(same(Object.keys(T.CODEX_MODES), WAS.map(([m]) => m)) && WAS.every(([m, approval, sandbox, type]) => same(T.codexPermissionOf(m), { approval, sandbox }) && same(T.codexPolicyOf(sandbox), { type })), 'the four modes are what they were, by their approval, their sandbox and the policy\'s name');
  ok(['', undefined, null, 'plan', 'toString', '__proto__', 7].every((m) => T.codexModeOf(m) === 'default' && T.codexPermissionOf(m) === T.CODEX_MODES.default) && ['', undefined, 'constructor'].every((s) => T.codexPolicyOf(s) === null), 'a word nobody knows is the default mode, and no sandbox');
  const net = (o) => ['read-only', 'workspace-write', 'danger-full-access'].map((s) => T.codexNetworkOf(s, o));
  ok(same([net({ hubTools: true }), net({ hubTools: false }), net({ terminal: true })], [[true, true, true], [false, false, true], [false, true, true]]), 'the network: in a chat open where VibeSpace\'s agent tools are on, in a terminal where it may write, without a sandbox always', [net({ hubTools: true }), net({}), net({ terminal: true })]);
  const row = capsOf('codex').toolAllowlist;
  ok(same([...row.sandbox], Object.keys(T.CODEX_POLICY_TYPES)) && same([...row.approval], [...T.CODEX_APPROVALS]), 'the words the New Session form offers are the table\'s own');
  // a hand pick lies over the mode, half by half: which picks keep within it, written out (r16227 (3))
  const WITHIN = { default: [['read-only', 'workspace-write'], ['untrusted', 'on-request']], 'read-only': [['read-only'], ['untrusted', 'on-request']], 'safe-yolo': [['read-only', 'workspace-write'], ['untrusted', 'on-request', 'on-failure']], yolo: [[...row.sandbox], [...row.approval]] };
  const wrong = (of) => WAS.flatMap(([m]) => ['', ...row.sandbox].flatMap((s) => ['', ...row.approval].filter((a) => of(m, { sandbox: s, approval: a }) !== ((!s || WITHIN[m][0].includes(s)) && (!a || WITHIN[m][1].includes(a)))).map((a) => `${m}: ${s} ${a}`)));
  const looser = MK.load(TABLE, anchored(text(TABLE), 'return upTo(Object.keys(CODEX_POLICY_TYPES), sandbox, m.sandbox) && upTo(', 'return upTo(Object.keys(CODEX_POLICY_TYPES), sandbox, m.sandbox) || upTo(', 'one half enough'), 'one-half').codexPickWithin;
  const fenced = MK.load(TABLE, anchored(text(TABLE), ' && upTo(CODEX_APPROVALS, approval, codexPermissionOf(codexBareModeOf(mode)).approval);', ';', 'the machine without a sandbox forgotten'), 'every-machine-has-a-sandbox').codexPickWithin;
  ok(same(wrong(T.codexPickWithin), []) && wrong(looser).includes('default: read-only never') && wrong(looser).includes('default: danger-full-access untrusted'), 'a pick keeps within a mode where neither half is looser than the mode\'s own (RED: one half enough, and a read-only sandbox carries `never` into the mode that asks)', { now: wrong(T.codexPickWithin), red: wrong(looser).length });
  ok(same(wrong(fenced), ['read-only:  on-failure', 'read-only:  never', 'read-only: read-only on-failure', 'read-only: read-only never']) && WAS.every(([m]) => T.codexBareModeOf(m) === (m === 'read-only' ? 'default' : m)), 'RED (the machine without a sandbox program forgotten): `never` rides with «read-only», and there the chat is handed «default» and that approval: it writes without asking', wrong(fenced));
  ok(!T.codexPickWithin('yolo', { sandbox: 'off' }) && !T.codexPickWithin('yolo', { approval: 'always' }) && T.codexPickWithin('default') && same(require('../src/harnesses').ids().filter((id) => (capsOf(id).toolAllowlist || {}).kind === 'sandbox'), ['codex']), 'a word neither list knows is not within; and Codex is the one harness whose hand pick is of this kind, so the reopen may judge it by this table');
}

console.log('② the adapter');
const flagOf = (args, f) => { const i = args.indexOf(f); return i < 0 ? null : args[i + 1]; };
const adapterSays = (A, o = {}, sandboxHere = true) => { const p = new A.CodexAdapter({ codexCmd: 'codex', codexSandboxSupported: sandboxHere, ptyWrapper: '/w/pty', chatWrapper: '/w/codex' }).buildSessionArgs({ cwd: '/tmp', mode: 'terminal', settings: {}, ...o });
  return [flagOf(p.args, '--ask-for-approval'), flagOf(p.args, '--sandbox'), p.args.includes('sandbox_workspace_write.network_access=true'), p.permission.permissionMode, p.permission.sandboxPolicy.type].join(' '); };
{
  const A = require('../' + ADAPTER), of = (m) => adapterSays(A, { permissionMode: m });
  ok(WAS.every(([m, a, s, t]) => of(m) === `${a} ${s} ${s === 'workspace-write'} ${m} ${t}`) && of('') === of('default') && of('plan') === of('default'), 'a terminal starts with each mode\'s own two flags, the network opened where it may write', WAS.map(([m]) => of(m)));
  const bare = WAS.map(([m]) => adapterSays(A, { permissionMode: m }, false));
  ok(same(bare, ['on-request danger-full-access false default dangerFullAccess', 'on-request danger-full-access false default dangerFullAccess', 'on-failure danger-full-access false safe-yolo dangerFullAccess', 'never danger-full-access false yolo dangerFullAccess']), 'on a machine without its sandbox program a terminal has no fence and asks as its mode does; a read-only word, which cannot be kept there, asks as the default', bare);
  const pick = adapterSays(A, { permissionMode: 'safe-yolo', tools: { sandbox: 'read-only' } }), chat = new A.CodexAdapter({ codexCmd: 'codex', ptyWrapper: '/w/pty', chatWrapper: '/w/codex' }).buildSessionArgs({ cwd: '/tmp', mode: 'chat', permissionMode: 'read-only', settings: {} }).env;
  // a chat of a machine without the sandbox program is handed the mode a terminal there gets, and never a sandbox pick: what it runs under is the wrapper's row of that mode
  const bareChat = WAS.map(([m]) => { const e = new A.CodexAdapter({ codexCmd: 'codex', codexSandboxSupported: false, ptyWrapper: '/w/pty', chatWrapper: '/w/codex' }).buildSessionArgs({ cwd: '/tmp', mode: 'chat', permissionMode: m, tools: { sandbox: 'read-only', approval: 'never' }, settings: {} }).env; return `${e.CODEX_WEBUI_PERMISSION_MODE} ${e.CODEX_WEBUI_TOOLS_PICK || '-'}`; });
  ok(same(bareChat, ['default', 'default', 'safe-yolo', 'yolo'].map((m, i) => `${m} ${i === 3 ? '{"approval":"never","sandbox":"read-only"}' : '{"approval":"never"}'}`)), '…and a chat there is handed that mode, the default in place of read-only, and of a pick the approval alone', bareChat);
  ok(pick === 'on-failure read-only false safe-yolo readOnly' && chat.CODEX_WEBUI_PERMISSION_MODE === 'read-only', 'a pick replaces the one half; a chat is handed its mode, and its wrapper reads the table by it', { pick, mode: chat.CODEX_WEBUI_PERMISSION_MODE });
}

console.log('③ the wrapper, for real, over a stand-in app-server');
const STUB = `
const fs = require('fs'); let buf = '';
const send = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
process.stdin.on('data', (d) => { buf += d; let i;
  while ((i = buf.indexOf('\\n')) !== -1) { const line = buf.slice(0, i); buf = buf.slice(i + 1); let m; try { m = JSON.parse(line); } catch { continue; }
    if (m.method) fs.appendFileSync(process.env.CX_RPC, JSON.stringify({ method: m.method, params: m.params || null }) + '\\n');
    if (m.id === undefined) continue;
    send({ id: m.id, result: m.method === 'thread/start' ? { thread: { id: 'th-new' } } : m.method === 'turn/start' ? { turn: { id: 't-1' } } : m.method === 'thread/queue/list' ? { data: [], nextCursor: null } : m.method === 'thread/goal/get' ? { goal: null } : {} }); } });
`;
let runs = 0;
/** one wrapper, one thread, one message → what thread/start and turn/start carried: «approval sandbox · approval policy network»; `chat`: with it, the notices of a missing table
 *  it wrote into the conversation, read once its first word on the queue stands there (the boot writes that after the notice's place) */
async function wrapperSays({ mode = '', tools = true, pick = '', live = null, wrapper = path.join(REPO, WRAPPER), chat = false } = {}) {
  const dir = path.join(TMP, `r${++runs}`), rpc = path.join(dir, 'rpc.log'); fs.mkdirSync(dir, { recursive: true });
  const w = spawn(process.execPath, [wrapper, path.join(dir, 'w.buf'), path.join(dir, 'w.json'), process.execPath, '-e', STUB], { stdio: ['pipe', 'pipe', 'ignore'],
    env: { ...process.env, CODEX_WEBUI_CWD: dir, CODEX_WEBUI_RESUME_ID: '', CODEX_WEBUI_PERMISSION_MODE: mode, CODEX_WEBUI_TOOLS_PICK: pick, VIBESPACE_API: tools ? 'http://hub.invalid' : '', VIBESPACE_SESSION_TOKEN: '', VIBESPACE_SKIP_AGENT_HOOKS: '1', CX_RPC: rpc } });
  let out = ''; w.stdout.setEncoding('utf8'); w.stdout.on('data', (d) => { out += d; });
  const events = () => out.split('\n').slice(0, -1).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((r) => r && r.type === 'event_msg').map((r) => r.payload);
  LIVE.add(w); const ended = new Promise((r) => w.on('exit', () => { LIVE.delete(w); r(); })), of = (method) => { try { return fs.readFileSync(rpc, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).find((x) => x.method === method) || null; } catch { return null; } };
  const until = async (f) => { for (let i = 0; i < 400; i++) { const v = f(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } return null; };
  try {
    const start = await until(() => of('thread/start')); if (!start) return 'no thread/start';
    if (live !== null) w.stdin.write(JSON.stringify({ type: 'set-permission-mode', mode: live }) + '\n');
    w.stdin.write(JSON.stringify({ type: 'chat-input', text: 'hello', msgId: 'm-1' }) + '\n');
    const turn = await until(() => of('turn/start')); if (!turn) return 'no turn/start';
    const p = turn.params.sandboxPolicy || {}, says = `${start.params.approvalPolicy} ${start.params.sandbox} · ${turn.params.approvalPolicy} ${p.type} ${'networkAccess' in p ? p.networkAccess : '-'}`; if (!chat) return says;
    return (await until(() => events().some((e) => e.type === 'queue_changed'))) ? { says, chat: events().filter((e) => e.type === 'mode_table_missing') } : 'no word on the queue';
  } finally { w.kill('SIGKILL'); await ended; }
}
/** …at most four at a time */
async function each(list) { const out = []; for (let i = 0; i < list.length; i += 4) out.push(...await Promise.all(list.slice(i, i + 4).map(wrapperSays))); return out; }
const said = (approval, sandbox, type, network) => { const p = policy(type, network); return `${approval} ${sandbox} · ${approval} ${p.type} ${'networkAccess' in p ? p.networkAccess : '-'}`; };
{
  const on = await each(WAS.map(([mode]) => ({ mode }))), off = await each([{ mode: '', tools: false }, { mode: 'read-only', tools: false }, { mode: 'plan' }]);
  ok(same(on, WAS.map(([, a, s, t]) => said(a, s, t, true))), 'every mode: the thread starts with the table\'s two words and the first turn carries them, the network open for VibeSpace\'s agent tools', on);
  ok(same(off, [said('on-request', 'workspace-write', 'workspaceWrite', false), said('never', 'read-only', 'readOnly', false), said('on-request', 'workspace-write', 'workspaceWrite', true)]), '…without those tools the network stays closed; a word nobody knows is the default mode', off);
  const P = (o) => JSON.stringify(o), picks = await each([{ mode: 'safe-yolo', pick: P({ sandbox: 'read-only' }) }, { pick: P({ approval: 'never', sandbox: 'danger-full-access' }) }, { pick: P({ approval: 'always', sandbox: 'none' }) }, { mode: 'yolo', live: 'read-only' }]);
  ok(same(picks, [said('on-failure', 'read-only', 'readOnly', true), said('never', 'danger-full-access', 'dangerFullAccess', true), said('on-request', 'workspace-write', 'workspaceWrite', true), 'never danger-full-access · never readOnly true']), '…a pick replaces the half it names, words that are none replace nothing, and a change while it runs is the table\'s row of the new mode', picks);
}

console.log('④ the three move with the table');
{
  // the changed table: the default mode may only read, and never asks
  const other = MK.write(TABLE, anchored(text(TABLE), "  default: row('on-request', 'workspace-write'),", "  default: row('never', 'read-only'),", 'another default'), 'another-default');
  const A = (src, tag) => MK.load(ADAPTER, src, tag), W = (src, tag) => MK.write(WRAPPER, src, tag);
  const adapterHere = anchored(text(ADAPTER), "require('../codex-permission-table.js')", `require(${JSON.stringify(other)})`, 'the changed table'), wrapperHere = anchored(text(WRAPPER), "require(path.join(__dirname, '..', '..', 'src', 'codex-permission-table.js'))", `require(${JSON.stringify(other)})`, 'the changed table');
  const now = [adapterSays(A(adapterHere, 'other-table')), await wrapperSays({ wrapper: W(wrapperHere, 'other-table') })];
  ok(same(now, ['never read-only false default readOnly', said('never', 'read-only', 'readOnly', true)]), 'another default in the table is another default at the adapter and in what the wrapper sends', now);
  const red = [adapterSays(A(anchored(adapterHere, '  const { approval, sandbox } = codexPermissionOf(mode);', "  const { approval, sandbox } = mode === 'yolo' ? codexPermissionOf(mode) : { approval: 'on-request', sandbox: 'workspace-write' };", 'a row of its own'), 'own-row')), await wrapperSays({ wrapper: W(anchored(wrapperHere, "  const row = CP ? CP.codexPermissionOf(mode) : { approval: 'never', sandbox: 'read-only' };", "  const row = { approval: 'on-request', sandbox: 'workspace-write' };", 'a row of its own'), 'own-row') })];
  ok(same(red, ['on-request workspace-write true default workspaceWrite', said('on-request', 'workspace-write', 'workspaceWrite', true)]), 'RED (a reader with a row of its own): it says the old default, and nobody would have known', red);
  // the form reads it at its two places: the words it draws as the mode's own, and which press is no pick
  const form = text(FORM), PRESET = /const preset = codexPermissionOf\(/g;
  ok(/^import \{ codexPermissionOf \} from '\.\.\/codex-permission-table\.js';/m.test(form) && (form.match(PRESET) || []).length === 2 && !/on-request|on-failure/.test(form), 'the New Session form draws a mode\'s own words, and tells a pick from them, by the table');
}

console.log('⑤ no second table');
{
  const files = execFileSync('git', ['ls-files', 'src', 'data/bin'], { cwd: REPO, encoding: 'utf8', env: gitEnvFrom(process.env) }).split('\n').filter((f) => (/\.m?js$/.test(f) || (f.startsWith('data/bin/') && path.extname(f) === '')) && fs.existsSync(path.join(REPO, f)));   // the tracked ones (a build puts a bundle beside them that holds every word), the programs of data/bin without an ending too
  /** a file that writes a sandbox word and an approval word as strings, outside a comment, may hold a second table */
  const both = (s) => { const code = s.split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n'); return /['"](?:workspace-write|danger-full-access)['"]/.test(code) && /['"](?:on-request|on-failure)['"]/.test(code); };
  const found = files.filter((f) => both(text(f))).sort();
  ok(same(found, ['src/backend-caps.js', TABLE, 'src/lib/agent-meta.js']), 'the two lists of words stand in the table, and in the row the form offers its picks from (the hub\'s, and the page\'s copy of it that test-harness-contract compares), nowhere else', found);
  ok(files.includes('data/bin/vibespace-hook.mjs') && files.includes('data/bin/vibespace-api') && files.includes(WRAPPER), '…and the search reads the modules and the programs without an ending as well', files.length);
  ok(both("const X = { sandbox: 'workspace-write', approval: 'on-request' };") && !both("// 'workspace-write' beside 'on-request'\n"), 'RED: a fourth table is found; a comment is none');
  const lone = path.join(TMP, 'lone', 'data', 'bin', 'codex-chat-wrapper.js'); fs.mkdirSync(path.dirname(lone), { recursive: true }); fs.writeFileSync(lone, text(WRAPPER));
  const open = path.join(TMP, 'open', 'data', 'bin', 'codex-chat-wrapper.js'); fs.mkdirSync(path.dirname(open), { recursive: true });
  fs.writeFileSync(open, anchored(anchored(text(WRAPPER), ": { approval: 'never', sandbox: 'read-only' };", ": { approval: 'on-request', sandbox: 'workspace-write' };", 'a guess'), ": { type: 'readOnly', networkAccess: NET_OPEN } };", ": { type: 'workspaceWrite', networkAccess: NET_OPEN } };", 'a guess'));
  const mute = path.join(TMP, 'mute', 'data', 'bin', 'codex-chat-wrapper.js'), SAYS_IT = "  if (noModeTable) emitTaskEvent('mode_table_missing', { why: noModeTable });\n"; fs.mkdirSync(path.dirname(mute), { recursive: true }); fs.writeFileSync(mute, anchored(text(WRAPPER), SAYS_IT, '', 'only its log says it'));
  const [told, whole, unsaid, guess] = await each([{ mode: 'yolo', wrapper: lone, pick: '{"sandbox":"danger-full-access"}', chat: true }, { mode: 'yolo', chat: true }, { mode: 'yolo', wrapper: mute, chat: true }, { mode: 'yolo', wrapper: open }]), alone = [told.says, guess];
  ok(alone[0] === said('never', 'read-only', 'readOnly', true) && alone[1] === said('on-request', 'workspace-write', 'workspaceWrite', true), 'a wrapper that cannot read the table starts read-only and asks nothing, whatever its mode or pick says (RED: a guess in its place writes)', alone);
  // …and the chat says it, once (round 617 C1): the page goes on showing the mode a person picked, so without a word the agent just fails to write
  ok(same(told.chat, [{ type: 'mode_table_missing', why: 'MODULE_NOT_FOUND' }]) && same(whole.chat, []) && unsaid.says === told.says && same(unsaid.chat, []), 'it writes that into the conversation, once; a wrapper with its table writes nothing (RED: one that tells its log alone leaves the chat without a word)', { told, whole, unsaid });
  const drawn = (R) => { const mm = new R.CodexMessageManager('w-1'); for (const payload of told.chat || []) mm.processLive({ timestamp: '2026-12-23T00:00:00.000Z', type: 'event_msg', payload }); return mm.messages.filter((m) => m.noticeKind === 'harness-informational').map((m) => m.content[0]); };
  const CASE = "    if (type === 'mode_table_missing') {", row = drawn(require(path.join(REPO, READER))), rowRed = drawn(MK.load(READER, anchored(text(READER), CASE, "    if (type === 'mode_table_missing' && false) {", 'the reader knows no such event'), 'no-such-event'));
  const zh = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, ja = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default, page = text(PAGE), words = row.length === 1 ? row[0].text : '';
  ok(row.length === 1 && row[0].say === 'mode-table-missing' && row[0].level === 'warning' && row[0].params.why === 'MODULE_NOT_FOUND' && /runs read-only, whatever permission mode is shown/.test(words) && rowRed.length === 0, 'the chat draws it as ONE warning that says what really runs and what to do (RED: a reader that does not know the event draws no such line)', { row, rowRed });
  ok(page.includes(`text: t('${words}')`) && page.includes("b.say === 'mode-table-missing' ? modeTableMissingWords(p)") && typeof zh[words] === 'string' && typeof ja[words] === 'string' && zh[words] !== words && ja[words] !== words, 'the page words it in its reader\'s language: the same sentence in the renderer, with a Chinese and a Japanese one', { words });
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
