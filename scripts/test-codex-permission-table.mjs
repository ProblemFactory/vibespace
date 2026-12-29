#!/usr/bin/env node
// test-codex-permission-table — ONE TABLE SAYS WHAT CODEX MAY DO WITHOUT ASKING (src/codex-permission-table.js; 主开发 r16113 / r16127, lane bl-design).
// It stood three times, and the one that decides, the chat wrapper's, was compared with nothing: a line that tells a person what a Codex worker may do
// would have been read from a mirror. Here every mode is asked of the REAL adapter, the REAL wrapper (over a stand-in app-server: no codex runs) and
// the form's source, against the words of 2.369.454 written out below. That the three read the table (④), and that there is no second one (⑤), stand beside copies without it.
//   ① the table: the four modes, a word nobody knows, the closed words the pick's row offers, which hand picks keep within a mode
//   ② the adapter: a terminal's flags, the network opened for it, the machine without a sandbox program, the pick
//   ③ the wrapper: what thread/start and turn/start carry, with VibeSpace's agent tools on and off, with a pick, after a live change
//   ④ the three move with the table: a changed table is read by each; a reader with a row of its own does not move (RED)
//   ⑥ a machine where Codex's sandbox does not work (row B-73e4): what a start hands over there and what that lets run; a key is judged by it, at an opening and at a resume; the form says it
//   ⑤ no second table: who names a sandbox and an approval together, by file; a wrapper that cannot read the table starts at the strictest row, and says so in the chat
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFile, execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { needsAt } from './lib/wrapper-needs.mjs';
import { gitEnvFrom } from './git-env.mjs';
import { anchored } from './scratch.mjs';
import { keysWorld } from './automation-keys-world.mjs';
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
    send({ id: m.id, result: /^thread\\/(start|resume|fork)$/.test(m.method) ? { thread: { id: 'th-new' } } : m.method === 'turn/start' ? { turn: { id: 't-1' } } : m.method === 'thread/queue/list' ? { data: [], nextCursor: null } : m.method === 'thread/goal/get' ? { goal: null } : {} }); } });
`;
let runs = 0;
/** one wrapper, one thread, one message → what thread/start and turn/start carried: «approval sandbox · approval policy network»; `chat`: with it, the notices of a missing table
 *  it wrote into the conversation, read once its first word on the queue stands there (the boot writes that after the notice's place) */
async function wrapperSays({ mode = '', tools = true, pick = '', live = null, wrapper = path.join(REPO, WRAPPER), chat = false, folder = null, resume = '', fork = '', reviewer = '' } = {}) {
  const dir = path.join(TMP, `r${++runs}`), rpc = path.join(dir, 'rpc.log'); fs.mkdirSync(dir, { recursive: true });
  const w = spawn(process.execPath, [wrapper, path.join(dir, 'w.buf'), path.join(dir, 'w.json'), process.execPath, '-e', STUB], { stdio: ['pipe', 'pipe', 'ignore'],
    env: { ...process.env, CODEX_WEBUI_CWD: dir, CODEX_WEBUI_RESUME_ID: resume, CODEX_WEBUI_FORK: fork, CODEX_WEBUI_FOLDER: folder || '', CODEX_WEBUI_REVIEWER: reviewer, CODEX_WEBUI_PERMISSION_MODE: mode, CODEX_WEBUI_TOOLS_PICK: pick, VIBESPACE_API: tools ? 'http://hub.invalid' : '', VIBESPACE_SESSION_TOKEN: '', VIBESPACE_SKIP_AGENT_HOOKS: '1', CX_RPC: rpc } });
  let out = ''; w.stdout.setEncoding('utf8'); w.stdout.on('data', (d) => { out += d; });
  const events = () => out.split('\n').slice(0, -1).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((r) => r && r.type === 'event_msg').map((r) => r.payload);
  LIVE.add(w); const ended = new Promise((r) => w.on('exit', () => { LIVE.delete(w); r(); })), of = (method) => { try { return fs.readFileSync(rpc, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).find((x) => x.method === method) || null; } catch { return null; } };
  const until = async (f) => { for (let i = 0; i < 400; i++) { const v = f(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } return null; };
  try {
    const start = await until(() => of('thread/start') || of('thread/resume') || of('thread/fork')); if (!start) return 'no thread/start';
    if (live !== null) w.stdin.write(JSON.stringify({ type: 'set-permission-mode', mode: live }) + '\n');
    w.stdin.write(JSON.stringify({ type: 'chat-input', text: 'hello', msgId: 'm-1' }) + '\n');
    const turn = await until(() => of('turn/start')); if (!turn) return 'no turn/start';
    const p = turn.params.sandboxPolicy || {}, first = live === null ? of('thread/settings/update') : null, then = first ? ` then ${first.params.approvalPolicy} ${(first.params.sandboxPolicy || {}).type}` : '', says = `${start.params.approvalPolicy} ${start.params.sandbox}${then} · ${turn.params.approvalPolicy} ${p.type} ${'networkAccess' in p ? p.networkAccess : '-'}`; if (folder !== null) return `${start.method} ${JSON.stringify((start.params.config || {}).projects || null)} ${says}${start.params.approvalsReviewer ? ` asks ${start.params.approvalsReviewer}` : ''}`; if (!chat) return says;
    return (await until(() => events().some((e) => e.type === 'queue_changed'))) ? { says, chat: events().filter((e) => e.type === 'mode_table_missing') } : 'no word on the queue';
  } finally { w.kill('SIGKILL'); await ended; }
}
/** …at most four at a time */
async function each(list) { const out = []; for (let i = 0; i < list.length; i += 4) out.push(...await Promise.all(list.slice(i, i + 4).map(wrapperSays))); return out; }
// (a new thread is asked for read-only, whatever the mode, and told the mode behind the answer: data/bin/codex-chat-wrapper.js tellFirst)
const said = (approval, sandbox, type, network) => { const p = policy(type, network); return `${approval} read-only${sandbox === 'read-only' ? '' : ` then ${approval} ${p.type}`} · ${approval} ${p.type} ${'networkAccess' in p ? p.networkAccess : '-'}`; };
{
  const on = await each(WAS.map(([mode]) => ({ mode }))), off = await each([{ mode: '', tools: false }, { mode: 'read-only', tools: false }, { mode: 'plan' }]);
  ok(same(on, WAS.map(([, a, s, t]) => said(a, s, t, true))), 'every mode: the thread starts read-only, is told the table\'s row behind that, and the first turn carries it, the network open for VibeSpace\'s agent tools', on);
  ok(same(off, [said('on-request', 'workspace-write', 'workspaceWrite', false), said('never', 'read-only', 'readOnly', false), said('on-request', 'workspace-write', 'workspaceWrite', true)]), '…without those tools the network stays closed; a word nobody knows is the default mode', off);
  const P = (o) => JSON.stringify(o), picks = await each([{ mode: 'safe-yolo', pick: P({ sandbox: 'read-only' }) }, { pick: P({ approval: 'never', sandbox: 'danger-full-access' }) }, { pick: P({ approval: 'always', sandbox: 'none' }) }, { mode: 'yolo', live: 'read-only' }]);
  ok(same(picks, [said('on-failure', 'read-only', 'readOnly', true), said('never', 'danger-full-access', 'dangerFullAccess', true), said('on-request', 'workspace-write', 'workspaceWrite', true), 'never read-only · never readOnly true']), '…a pick replaces the half it names, words that are none replace nothing, and a change while it runs is the table\'s row of the new mode', picks);
  // THE WORD ABOUT THE FOLDER (src/server/folder-door.js `trust`) GOES WITH EACH REQUEST THAT OPENS A THREAD, as its own config, and then nothing is written by that start: it is asked for in its mode at once
  const F = (is) => P({ is, dirs: ['/a', '/b c'] }), its = (is) => P({ '/a': { trust_level: is }, '/b c': { trust_level: is } }), W = 'on-request workspace-write · on-request workspaceWrite true';
  const words = await each([{ folder: F('trusted') }, { folder: F('untrusted') }, { folder: F('trusted'), resume: 'th-old' }, { folder: F('trusted'), resume: 'th-old', fork: '1' }]), none = await each([{ folder: '' }, { folder: '{"is":"yes","dirs":["/a"]}' }, { folder: 'not json' }, { folder: F('trusted'), wrapper: MK.write(WRAPPER, anchored(text(WRAPPER), "  if (folderTrust) params.config = { ...params.config, ...folderTrust };\n", '', 'the word is not sent'), 'word-not-sent') }]);
  ok(same(words, [`thread/start ${its('trusted')} ${W}`, `thread/start ${its('untrusted')} ${W}`, `thread/resume ${its('trusted')} ${W}`, `thread/fork ${its('trusted')} ${W}`]), 'a yes, or a no, about the folder goes with a start, a resume and a fork', words);
  const asked = await each([{ folder: '', reviewer: 'user' }, { folder: F('trusted'), reviewer: 'user', resume: 'th-old' }, { folder: F('trusted'), reviewer: 'user', resume: 'th-old', fork: '1' }, { folder: '', reviewer: 'guardian' }]);
  ok(same(asked.map((x) => / asks (.*)$/.exec(x)?.[1] || null), ['user', 'user', 'user', null]), 'who is asked goes with each of them too, where the start says that it is the person (row B-36ef U4)', asked);
  const kx = (o) => new (require('../src/adapters/codex.js').CodexAdapter)({ codexCmd: 'codex', ptyWrapper: '/w/pty', chatWrapper: '/w/codex' }).buildSessionArgs({ cwd: '/tmp', mode: 'chat', settings: {}, ...o }).env.CODEX_WEBUI_REVIEWER;
  ok(same([...WAS.map(([mode]) => kx({ byKey: true, permissionMode: mode })), kx({ byKey: true, permissionMode: 'read-only', tools: { approval: 'on-request' } }), kx({ byKey: true, asItRuns: true, permissionMode: 'default' }), ...WAS.map(([mode]) => kx({ permissionMode: mode }))], [...WAS.map(() => 'user'), 'user', '', ...WAS.map(() => '')]), 'a start by a key or a team says so in every mode: a member that asks first starts in one that only reads, with its approval beside it, and a wide mode may be tightened while the chat runs; a person\'s own goes by the person\'s own settings, and the way back into a program that runs names nobody');
  const plain = `thread/start null ${said('on-request', 'workspace-write', 'workspaceWrite', true)}`; ok(same(none, [plain, plain, plain, `thread/start null ${W}`]), 'with none, or one that is no word, the start is one that writes nothing; RED (the word stays with the wrapper): a start that may write goes without it, and Codex trusts the folder for good', none);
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
  ok(/^import \{ codexPermissionOf, codexFenceSays \} from '\.\.\/codex-permission-table\.js';/m.test(form) && (form.match(PRESET) || []).length === 2 && !/on-request|on-failure/.test(form), 'the New Session form draws a mode\'s own words, and tells a pick from them, by the table');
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
  for (const d of ['lone', 'open', 'mute']) needsAt(path.join(TMP, d));   // what no wrapper starts without; the table is not among it
  const [told, whole, unsaid, guess] = await each([{ mode: 'yolo', wrapper: lone, pick: '{"sandbox":"danger-full-access"}', chat: true }, { mode: 'yolo', chat: true }, { mode: 'yolo', wrapper: mute, chat: true }, { mode: 'yolo', wrapper: open }]), alone = [told.says, guess];
  ok(alone[0] === said('never', 'read-only', 'readOnly', true) && alone[1] === 'on-request read-only · on-request workspaceWrite true', 'a wrapper that cannot read the table starts read-only and asks nothing, whatever its mode or pick says (RED: a guess in its place writes)', alone);
  // …and the chat says it, once (round 617 C1): the page goes on showing the mode a person picked, so without a word the agent just fails to write
  ok(same(told.chat, [{ type: 'mode_table_missing', why: 'MODULE_NOT_FOUND' }]) && same(whole.chat, []) && unsaid.says === told.says && same(unsaid.chat, []), 'it writes that into the conversation, once; a wrapper with its table writes nothing (RED: one that tells its log alone leaves the chat without a word)', { told, whole, unsaid });
  const drawn = (R) => { const mm = new R.CodexMessageManager('w-1'); for (const payload of told.chat || []) mm.processLive({ timestamp: '2026-12-23T00:00:00.000Z', type: 'event_msg', payload }); return mm.messages.filter((m) => m.noticeKind === 'harness-informational').map((m) => m.content[0]); };
  const CASE = "    if (type === 'mode_table_missing') {", row = drawn(require(path.join(REPO, READER))), rowRed = drawn(MK.load(READER, anchored(text(READER), CASE, "    if (type === 'mode_table_missing' && false) {", 'the reader knows no such event'), 'no-such-event'));
  const zh = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, ja = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default, page = text(PAGE), words = row.length === 1 ? row[0].text : '';
  ok(row.length === 1 && row[0].say === 'mode-table-missing' && row[0].level === 'warning' && row[0].params.why === 'MODULE_NOT_FOUND' && /runs read-only, whatever permission mode is shown/.test(words) && rowRed.length === 0, 'the chat draws it as ONE warning that says what really runs and what to do (RED: a reader that does not know the event draws no such line)', { row, rowRed });
  ok(page.includes(`text: t('${words}')`) && page.includes("b.say === 'mode-table-missing' ? modeTableMissingWords(p)") && typeof zh[words] === 'string' && typeof ja[words] === 'string' && zh[words] !== words && ja[words] !== words, 'the page words it in its reader\'s language: the same sentence in the renderer, with a Chinese and a Japanese one', { words });
}

console.log('⑥ a machine where Codex\'s sandbox does not work');
{
  const ENGINE = 'src/server/automation-engine.js', WIRING = 'src/server/mounts-plugins-wiring.js', T = require('../' + TABLE), A = require('../' + ADAPTER), E = require('../' + ENGINE), modes = WAS.map(([m]) => m);
  // what Codex's own source says of the pair that is handed over there (docs/kb-bugfix-invariants.md «ANOTHER MODE THAN THE ONE NAMED»), written out: the mode of this table that says what then runs with nobody asked
  const over = (o) => modes.map((m) => T.codexHandedOver(m, o)), as = (o) => over(o).map((h) => h.as).join(), bareArgs = modes.map((m) => adapterSays(A, { permissionMode: m }, false).split(' ').slice(0, 2).join(' '));
  ok(as({ fence: false }) === 'default,default,safe-yolo,yolo' && as({ fence: false, terminal: true }) === 'yolo,yolo,yolo,yolo' && [{}, { terminal: true }].every((o) => as(o) === modes.join()), 'a chat there runs as the mode it is handed, the default in place of read-only; a terminal there is taken for the widest one, whatever mode is named; with a sandbox each is what was picked', { chat: as({ fence: false }), terminal: as({ fence: false, terminal: true }) });
  ok(same(over({ fence: false, terminal: true }).map((h) => `${h.approval} ${h.sandbox}`), bareArgs) && over({ fence: false }).every((h, i) => h.mode === adapterSays(A, { permissionMode: modes[i] }, false).split(' ')[3]), '…and what it says is handed over is what the adapter hands over there', bareArgs);

  // a KEY IS JUDGED BY WHAT REALLY RUNS (主开发 r16461 (2), r16492 (a)): the real engine over the real adapter of such a machine; a chat of read-only alone wrote there, and a key for the default mode with terminals got one without the sandbox
  const { mkWorld, caller } = keysWorld({ dir: path.join(TMP, 'keys'), now: Date.UTC(2026, 11, 23) }), w = await mkWorld('no-sandbox'), adapterOf = (Mod, here) => new Mod.CodexAdapter({ codexCmd: 'codex', codexSandboxSupported: here, ptyWrapper: '/w/pty', chatWrapper: '/w/codex' });
  let n = 0; const opened = [];
  /** one key with these modes, one opening of it → «opened <mode>» or the refusal; `back`: the mode its conversation ran in, for a resume in place of the opening */
  const asks = async (Engine, adapter, allows, { mode = 'chat', permission = '', backend = 'codex', back = null, hostId = null, throws = false, meanwhile = null } = {}) => {
    const really = meanwhile ? async () => { await null; meanwhile(e, k); return null; } : throws ? async () => { throw Object.assign(new Error('a stand-in'), { code: 'ESTANDIN' }); } : (be, m, o) => (be === 'codex' ? adapter.permissionReally(m, o) : null);
    const verbs = { 'conversations.open': async (args) => { opened.push(args); return { ok: true, sessionId: `sess-${opened.length}`, claudeSessionId: `c-${opened.length}`, cwd: args.cwd, mode: args.mode }; }, 'conversations.resume': async (_args, ctx) => { const m = await ctx.reopenMode({ backend, ranIn: back, hostId, offered: () => true }); return m.ok ? { ok: true, mode: m.mode } : m; } };
    const e = Engine.create({ dataDir: w.dir, vault: w.vault, userTodos: w.userTodos, now: w.now, verbs, openFacts: { permissionReally: really } });
    const k = e.mint({ name: `k-${++n}`, scopes: ['conversations.open', 'conversations.resume'], limits: { cwdRoots: ['/tmp'], accounts: 'any', permissionModes: allows, models: 'any', modes: ['chat', 'terminal'] }, by: 'user' }).key.id; e.grant(k, ['session:conv-1'], { by: 'user' });
    const n0 = opened.length, r = await e.use({ caller: caller(), want: k, ...(back === null ? { verb: 'conversations.open', args: { cwd: '/tmp', backend, mode, ...(permission ? { permission } : {}) } } : { verb: 'conversations.resume', args: { target: 'c-1' } }) });
    return r.ok ? `opened ${back === null ? (opened[n0] || {}).permission || '-' : (r.result || {}).mode}` : `${r.code}: ${r.why}`; };
  const bare = adapterOf(A, false), LAX = MK.load(ENGINE, anchored(anchored(text(ENGINE), '    if (other) return { ...other, args };', '    /* RED: the word is judged, not what runs */', 'a key by the word alone'), 'ran0 = await reopenRuns(', 'ran0 = await reopenMode(', 'a key by the word alone'), 'by-the-word');
  const rows = async (Engine, adapter) => [await asks(Engine, adapter, ['read-only'], { permission: 'read-only' }), await asks(Engine, adapter, ['default'], { mode: 'terminal', permission: 'default' }), await asks(Engine, adapter, ['default', 'read-only', 'safe-yolo'], { mode: 'terminal', permission: 'read-only' }), await asks(Engine, adapter, ['read-only'], { back: 'read-only' })];
  const now = await rows(E, bare), red = await rows(LAX, bare), fenced = await rows(E, adapterOf(A, true));
  ok(now.every((r) => r.startsWith('permission_not_allowed: ')) && /a chat named read-only starts as default there; this key allows read-only$/.test(now[0]) && now.slice(1, 3).every((r) => /most commands and file changes are not asked about, whatever mode is named, as under yolo; this key allows default/.test(r)) && /this key allows read-only\. The owner adds default with Edit… on the key's row in the Vault window, or a person can resume it from its window$/.test(now[3]), 'refused by name: read-only alone, which starts as the default there; a terminal for a key without the widest mode; and a read-only conversation brought back by a key for that alone, whose refusal has the way on', now);
  ok(same(red, ['opened read-only', 'opened default', 'opened read-only', 'opened read-only']) && same(fenced, red), 'RED (the word judged, not what runs): each of them starts; and each starts by right where the sandbox works', { red, fenced });
  const may = [await asks(E, bare, ['default', 'read-only'], { permission: 'read-only' }), await asks(E, bare, ['default']), await asks(E, bare, ['default', 'yolo'], { mode: 'terminal', permission: 'default' }), await asks(E, bare, ['default'], { mode: 'terminal', permission: 'default', backend: 'claude' }), await asks(E, bare, ['default', 'read-only'], { back: 'read-only' })];
  ok(same(may, ['opened read-only', 'opened -', 'opened default', 'opened default', 'opened read-only']), 'a key that names what really runs opens and resumes as before, and so does every other program', may);
  const lost = [await asks(E, bare, ['default'], { permission: 'default', throws: true }), await asks(E, bare, ['default'], { back: 'default', throws: true })];
  ok(lost.every((r) => /^permission_not_allowed: what the permission mode default runs as on this machine could not be told \(ESTANDIN\); this key allows default/.test(r)), 'where that cannot be told nothing is started, and the refusal says so', lost);
  // the check of the sandbox runs for up to twenty seconds at the hub's start: a key that asks meanwhile waits for its answer, which the start behind it reads too
  const early = async (Mod) => { const ad = adapterOf(Mod, undefined); let answer, asked; ad.config.codexSandboxAsked = new Promise((r) => { answer = r; }); const reached = new Promise((r) => { asked = r; });
    const going = asks(E, { permissionReally: (...a) => { const p = ad.permissionReally(...a); asked(); return p; } }, ['read-only'], { permission: 'read-only' }); await Promise.race([reached, going]); ad.config.codexSandboxSupported = false; answer(); return (await going).slice(0, 22); };
  const waits = await early(A), hasty = await early(MK.load(ADAPTER, anchored(text(ADAPTER), '    await this.config.codexSandboxAsked;\n', '', 'the check not waited for'), 'not-waited'));
  ok(waits === 'permission_not_allowed' && hasty === 'opened read-only', 'a key that asks while the check still runs waits for its answer (RED, not waited for: the conversation starts, and its start then finds no sandbox)', { waits, hasty });
  ok(/permissionReally: \(backend, mode, o\) => \{ const ad = adapterRegistry && adapterRegistry\.get\(backend\); return ad && typeof ad\.permissionReally === 'function' \? ad\.permissionReally\(mode, o\) : null; \},/.test(text(WIRING)) && text('src/server/cli-env.js').includes('ad.config.codexSandboxAsked = asked;'), 'the hub hands the engine that adapter\'s answer, and the adapter the check it waits for');

  // A KEY REVOKED WHILE ITS CALL WAITED (主开发 r16554 C3): behind the wait it is read once more, at an opening and at a resume; an edit of the key meanwhile is no revoke
  const revoked = (e2, k2) => { e2.revoke(k2, { by: 'user' }); }, late = async (Engine) => [await asks(Engine, bare, ['default'], { permission: 'default', meanwhile: revoked }), await asks(Engine, bare, ['default'], { back: 'default', meanwhile: revoked })], kept = await asks(E, bare, ['default'], { permission: 'default', meanwhile: () => { } });
  const lateNow = await late(E), lateRed = await late(MK.load(ENGINE, anchored(text(ENGINE), "    return taken.has(id) ? named('key_revoked', TAKEN_WHY) : !k || k.revokedAt ? named('key_revoked') : null;", '    return null;', 'the key not read again'), 'not-read-again'));
  ok(lateNow.every((r) => r.startsWith('key_revoked: ')) && kept === 'opened default' && same(lateRed, ['opened default', 'opened default']), 'a key that is revoked while its opening, or its resume, waits starts nothing (RED, not read again behind the wait: both start)', { lateNow, kept, lateRed });

  // A PAIRED MACHINE (主开发 r16492 (c)): the check is of this machine and decides for no other. Its sandbox is assumed to work: the start is handed what was picked, which is the narrower side
  const remoteSays = (Mod, o) => { const p = adapterOf(Mod, false).buildSessionArgs({ cwd: '/tmp', mode: 'terminal', permissionMode: 'default', settings: {}, ...o }); return `${flagOf(p.args, '--ask-for-approval')} ${flagOf(p.args, '--sandbox')} ${p.permission.permissionMode}`; }, chatSays = (Mod, o) => adapterOf(Mod, false).buildSessionArgs({ cwd: '/tmp', mode: 'chat', permissionMode: 'read-only', settings: {}, ...o }).env.CODEX_WEBUI_PERMISSION_MODE;
  const NARROW = MK.load(ADAPTER, anchored(anchored(text(ADAPTER), 'options.remote === true || !this.sandboxMissing()', '!this.sandboxMissing()', 'the paired machine judged by this one'), '    if (elsewhere) return null;', '    /* RED */', 'the paired machine judged by this one'), 'judged-by-this-one');
  const there = async (Mod) => [remoteSays(Mod, { remote: true }), chatSays(Mod, { remote: true }), await asks(E, adapterOf(Mod, false), ['read-only'], { back: 'read-only', hostId: 'h1' })], here = [remoteSays(A, { remote: false }), chatSays(A, {})], paired = await there(A), wrong = await there(NARROW);
  ok(same(paired, ['on-request workspace-write default', 'read-only', 'opened read-only']) && same(here, ['on-request danger-full-access default', 'default']) && wrong[0] === here[0] && wrong[1] === here[1] && wrong[2].startsWith('permission_not_allowed: '), 'a paired machine\'s start is handed the mode that was picked, sandbox and all, and a key resumes there by that; this machine\'s own is as before (RED, judged by this machine\'s check: a terminal there runs without its sandbox)', { paired, here, wrong });
  ok(/\n            mode: sessionMode, remote: !!data\.hostId,/.test(text('src/ws-create.js')), 'the create says to the adapter which of the two it is');

  // ONLY AN ANSWER IS A «NO» (主开发 r16492 (d)): the errors execFile really gives, one of each end a check can have; the time that runs out is this leg's own bound over a child that never ends
  const ends = (cmd, code, o = {}) => new Promise((r) => { const c = execFile(cmd, code === null ? [] : [o.sh ? '-c' : '-e', code], o.timeout ? { timeout: o.timeout } : {}, (err) => r(err)); if (o.ended) c.stdout.once('data', () => c.kill()); }), real = [await ends(process.execPath, ''), await ends(process.execPath, 'process.exit(1)'), await ends(process.execPath, 'process.exit(101)'), await ends(process.execPath, 'setInterval(() => {}, 1000)', { timeout: 60 }), await ends(process.execPath, "process.on('SIGTERM', () => process.exit(1)); setInterval(() => {}, 1000); console.log('up')", { ended: true }), await ends('/bin/sh', 'kill -9 $$', { sh: true }), await ends(path.join(TMP, 'no-such-program'), null)];
  const answers = (Mod) => real.map((e) => { const a = Mod.codexFenceAnswer(e); return `${a.works} ${a.why}`.trim(); }), heard = answers(T), LOOSE = MK.load(TABLE, anchored(text(TABLE), 'if (Number.isInteger(err.code) && !err.killed && !err.signal) return', 'if (err) return', 'any failure a no'), 'any-failure-a-no');
  ok(real[4] && real[4].code === 1 && same(heard, ['true', 'false exit code 1', 'false exit code 101', 'null its time ran out', 'null its time ran out', 'null ended by SIGKILL', 'null ENOENT']), 'the check of the sandbox: it works; it answered no, with its code; or it gave no answer, because its time ran out (however it then ended), a signal ended it or it never started', heard);
  ok(answers(LOOSE).slice(3).every((a) => a.startsWith('false')), 'RED (any failure is a no): a check that ran out of its time takes the sandbox away', answers(LOOSE));

  // THE FORM SAYS IT WHERE A PERSON PICKS THE MODE (主开发 r16461 (3), r16492 (b)): true to the reading above, of this machine alone, and a pick is changed by nothing
  const says = (o) => modes.map((m) => { const s = T.codexFenceSays(m, o); return s ? `${s.terminal ? 'terminal' : 'chat'}:${s.as}` : '-'; }).join(' ');
  ok(says({ noSandbox: true }) === '- chat:default - -' && says({ noSandbox: true, terminal: true }) === 'terminal:yolo terminal:yolo terminal:yolo -' && [{}, { noSandbox: undefined, terminal: true }, { noSandbox: true, elsewhere: true, terminal: true }, { noSandbox: true, terminal: true, approval: 'untrusted' }].every((o) => says(o) === '- - - -') && says({ noSandbox: true, terminal: true, approval: 'never' }) === says({ noSandbox: true, terminal: true }) && says({ noSandbox: true, sandbox: 'read-only' }) === 'chat:default chat:default chat:safe-yolo -' && says({ noSandbox: true, sandbox: 'workspace-write' }) === says({ noSandbox: true }) && says({ sandbox: 'read-only' }) === '- - - -', 'said where the start is not what was picked: a read-only chat, and every terminal but the widest mode\'s; not before the check has answered, not for a paired machine, and not where the approval picked by hand asks before everything', [says({ noSandbox: true }), says({ noSandbox: true, terminal: true })]);
  const versions = []; const status = (adapters, query = { only: 'noSandbox' }) => new Promise((resolve) => { const at = {}; require('../src/server/backend-status-route.js').create({ app: { get: (p, h) => { at[p] = h; } }, machineProbes: { cliFacts: async () => { versions.push(query); return { claude: { installed: true }, codex: { installed: true } }; } }, accounts: { list: () => ({ accounts: [] }), held: () => null }, adapters }); at['/api/backend-status']({ query }, { json: resolve, status: () => ({ json: resolve }) }); });
  const registry = (here) => ({ get: (id) => (id === 'codex' ? adapterOf(A, here) : id === 'claude' ? {} : null) }), broken = { get: () => ({ sandboxMissing: () => { throw new Error('a stand-in'); } }) }, told = [await status(registry(false)), await status(registry(true)), await status(registry(undefined)), await status(null), await status(broken)], light = versions.length, full = await status(registry(false), {});
  ok(same(told, [{ codex: { noSandbox: true } }, {}, {}, {}, {}]) && light === 0 && versions.length === 1 && full.codex.installed === true && !('noSandbox' in full.codex) && text('server.js').includes('codexCmd: CODEX_CMD, cliCmds, adapters: adapterRegistry });'), 'GET /api/backend-status?only=noSandbox names that harness, only where the check answered no, and starts no program for it (the whole reply, which asks each for its version, does not carry it); the server hands it the adapters', { told, light, full });
  /** the form's own painter over stand-in elements → what stands under the mode after each step, and how often the status was read (`noSandbox`: true, or after how many reads the check said no; Infinity: never) */
  const formText = text(FORM), painter = (src) => { const i = src.indexOf('  App.prototype._nsPaintFence = function () {'), j = src.indexOf('\n  };\n', i); if (i < 0 || j < 0) throw new Error('the form no longer has its painter'); return src.slice(src.indexOf('function', i), j + 4); };
  const paint = async (src, { lang = null, noSandbox = true } = {}) => {
    const dict = lang ? (await import(pathToFileURL(path.join(REPO, `src/lib/i18n-${lang}.js`)).href)).default : {}, el = (value) => ({ value }), row = { kids: [], querySelector: () => row.kids[0] || null, appendChild: (n) => row.kids.push(n) };
    const els = { 'row-permission': row, 'input-permission': { value: '', options: [['', 'Default'], ['read-only', 'Read Only'], ['safe-yolo', 'Safe Yolo'], ['yolo', 'Yolo']].map(([value, textContent]) => ({ value, textContent })) }, 'input-backend': el('codex'), 'input-host': el(''), 'input-mode': el('chat') }, urls = [], doc = { createElement: () => { const n = { cls: new Set(), classList: { toggle: (c, on) => (on ? n.cls.add(c) : n.cls.delete(c)) } }; return n; } };
    const t = (k, v = {}) => { const s = dict[k] || (lang ? `«not worded: ${k}»` : k); return s.replace(/\{(\w+)\}/g, (_, x) => v[x]); };
    const fn = new Function('$', 'document', 't', 'fetchJson', 'toolAllowlistFor', 'terminalOnly', 'codexFenceSays', `return (${painter(src)});`)((id) => els[id], doc, t, async (u) => { urls.push(u); return { ...(noSandbox === true || urls.length > noSandbox ? { codex: { noSandbox: true } } : {}) }; }, (be) => ({ kind: be === 'claude' ? 'tools' : 'sandbox' }), (be) => be === 'terminal-alone', T.codexFenceSays);
    const app = { _ns: { fence: null, tools: {} }, _nsPaintFence: fn, _nsPaintModeArgs: () => { app.again = (app.again || 0) + 1; } }, shown = () => { const n = row.kids[0]; return !n || n.cls.has('hidden') ? '-' : n.textContent; }, step = async (set = {}, tools = {}) => { for (const [k, v] of Object.entries(set)) els[k].value = v; app._ns.tools = tools; app._nsPaintFence(); await new Promise((r) => setImmediate(r)); return shown(); };
    const out = [await step(), await step({ 'input-permission': 'read-only' }), await step({ 'input-mode': 'terminal' }), await step({ 'input-host': 'h1' }), await step({ 'input-host': '', 'input-permission': 'yolo' }), await step({ 'input-permission': 'read-only', 'input-backend': 'claude' }), await step({ 'input-backend': 'terminal-alone' }),
      await step({ 'input-backend': 'codex' }, { approval: 'untrusted' }), await step({ 'input-mode': 'chat', 'input-permission': '' }, { sandbox: 'read-only' }), await step({ 'input-permission': 'read-only' })];
    return { out, reads: urls.join(), kids: row.kids.length, picked: els['input-permission'].value, again: app.again }; };
  const en = await paint(formText), fine = await paint(formText, { noSandbox: Infinity }), early1 = await paint(formText, { noSandbox: 1 }), once = await paint(anchored(formText, ' || ns.fence.pick === pick))) {', ' || true))) {', 'one read an open'), { noSandbox: 1 }), ONE = '/api/backend-status?only=noSandbox', CHAT = 'Codex’s sandbox does not work on this machine: “Read Only” starts as “Default” here, which may change files.', TERM = 'Codex’s sandbox does not work on this machine: in a terminal it runs without one, and most commands and file changes are made without asking you.', PICK = CHAT.replace('Read Only', 'read-only');
  ok(same(en.out, ['-', CHAT, TERM, '-', '-', '-', '-', '-', PICK, CHAT]) && en.reads === ONE && en.kids === 1 && en.picked === 'read-only' && fine.out.every((x) => x === '-') && fine.reads === Array(7).fill(ONE).join() && (formText.match(/tools: \{\}, fence: null, /g) || []).length === 2, 'the form says it under the mode as the picks change: nothing for the default in a chat, the two sentences, nothing for a paired machine, for the widest mode, for another program, for one of terminals alone or where a hand picked the approval that asks for each; a chat\'s read-only sandbox picked by hand is named too; the pick stays as it is; one read once the check said no, else one at each change of the mode or of chat and terminal', { en, fine });
  ok(same(early1.out, en.out) && early1.reads === `${ONE},${ONE}` && once.out.every((x) => x === '-') && once.reads === ONE, 'a form opened before the check had answered says it at the next change of the mode (RED, one read an opening: it stays silent)', { early1, once });
  const ALONE = await paint(anchored(formText, '{ this._nsPaintModeArgs(); this._nsPaintFence(); }', 'this._nsPaintFence();', 'the answer is heard by one line')); ok(en.again === 1 && fine.again === 7 && ALONE.again === undefined && same(ALONE.out, en.out), 'each answer of the check draws the line of the additional arguments anew too: what gives way to the row hangs on it (row B-4492) — RED, it alone', [en.again, fine.again, ALONE.again]);
  const deaf = [];
  for (const [i, was, now, want] of [[3, "elsewhere: !!$('input-host')?.value, ", '', TERM], [6, 'own = !terminalOnly(be) && ', 'own = ', TERM], [7, 'approval: ns.tools.approval || null, ', '', TERM], [8, ', sandbox: ns.tools.sandbox || null })', ' })', '-']]) { const { out } = await paint(anchored(formText, was, now, `the form's input ${i}`)); deaf.push(out[i] === want && out.filter((x, j) => x !== en.out[j]).length === 1 ? 'red' : out); }
  ok(same(deaf, ['red', 'red', 'red', 'red']), 'RED (one of its four inputs not heard: the machine picked, a program of terminals alone, the approval and the sandbox picked by hand): that one line is wrong, no other', deaf);
  const zh = await paint(formText, { lang: 'zh' }), ja = await paint(formText, { lang: 'ja' });
  ok([zh, ja].every((l) => /Read Only.*Default/.test(l.out[1]) && l.out[2] !== TERM && ![1, 2].some((i) => l.out[i].includes('«not worded'))) && zh.out[2] !== ja.out[2] && zh.out[1] !== ja.out[1], '…in Chinese and Japanese too', { zh: zh.out, ja: ja.out });
  ok(formText.includes('    this._nsPaintFence();\n    this._nsPlaceFold();'), 'and it is drawn with the rest of the form, at every change of it');
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
