#!/usr/bin/env node
// B-60a0 U3 + its follow (主开发 r13948 / r13950 / r13973, lane card-door-in-chat): A MESSAGE THAT JUMPS THE QUEUE — the PURE and HUB legs
// of Claude's chat wrapper road. Gate row `test-claude-jump-hub`, fast, in-process (no process started). Each law with its RED (a mutant
// copy, scripts/mutant-copy.mjs):
//   P   r13950 (1): ONE PURE BUILDER WITH PARITY — the restart's list equals the builder's resume road flag for flag (its ask rules too:
//       r13987 road (a), placed by the restart's own mode), its FOLDER the hub's own rule (r13983 N2), every start shape; J4 the mode the
//       CLI last accepted wins; N7 what of the mode did not come back; the second fence (no ask rules where a restart needs them: none)
//   H   the chat-jump rung: fence 7 (a terminal conversation adverts no level), fence 8 (nothing synchronous), (a) ONE frame, never the
//       inbox too; r13973 J6 / r13983 N1 ONE card a message (a group's jump handed back and drained: one); r13989 road (ii) the hub's
//       own hand-back of a told jump says its «did not run» line — ONE line a jump
//   R   the reader (claude-stream-json noteJumpRecords): r13983 N3 its ONE mark of its own and where it dies; the cost fold counts nothing
//       of the made-up end; J9 the restart moves the hub's record of the CLI's identity, the call pinned inside the parse loop; J8 the
//       goal's clearing rides the sent record as the jump's
//   r14000 (round 318): P1 a jump the wrapper ran at once draws its card (through the real ladder, its red the line as it stood); P2 the
//       hub's line on the KNOWN road alone (a fresh listing; never the unknown road, never at a hub start); P3 the hub's line carries the
//       page's own key; P4 the ask rules — SOME allow rule marks the merge, NEVER removed in a mode that does not ask, lists bounded at 512
//   N   r13983 N3 / r13987: the pool ENGINE reads the reader's mark — a walled turn a jump stopped keeps its demotion, its attribution and
//       its stop, the pool's switch is considered, and no continue is armed; the next walled turn with no jump arms as the release
//   W   the page's words BY CODE equal the wrapper's English (the notice, its Claude branches, the lost line)
//   G   r13973 J10: a group hand-over's record now draws as ONE peer card with the group's attribution after a rebuild
//   I   B-2f5a (主开发 r19275, r19360): another agent's plain message, cut by a Stop in the hook on its prompt, waits for the next turn: the one our own hook named; where nobody named it, all that may be waiting
//   E   r13973 J5: the replaced handle's error listener is guarded first
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, read, FROM, TEXT, anchorOf } from './lib/claude-jump-legs.mjs';
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok() was handed a ${typeof c} as its condition (arguments swapped, or not a verdict): ${n}`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 900) : '')); } };
const editAnchor = anchorOf(ok);
const ROOT = scratch('claude-jump-hub');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const M = mutantCopies('claude-jump-hub', REPO);
const CWSRC = read('data/bin/chat-wrapper.js');
const CT = require(path.join(REPO, 'src/harnesses/claude-transport.js'));
const AD = require(path.join(REPO, 'src/adapters/claude-code.js'));
const TRANSPORT = 'src/harnesses/claude-transport.js', TSRC = read(TRANSPORT);
const X = 'a9b8c7d6-0000-4000-8000-0000000000aa', P0 = 'f2b9c1d0-1111-4222-8333-944455556666', AT = 'a1b2c3d4-0000-4000-8000-000000000001';
const withTransport = (a) => { const { flags: out, text } = CT.flagWords(a); for (const fl of CT.CHAT_TRANSPORT_ARGS) if (!out.includes(fl[0])) out.push(...fl); return [...out, ...text]; };   // as the wrapper's start adds them, in front of a text typed behind the program's own separator (row B-4b24)
const ATR = require(path.join(REPO, 'src/agent-tool-rules.js'));
const ASKS = { rules: ATR.claudeAskRules(), modes: [...ATR.ASK_RULE_MODES], allow: ATR.claudeAllowRules() };   // r13987 road (a): what the hub's kill frame carries

console.log('P — the restart\'s list and folder: ONE pure builder, equal to the builder\'s own resume road, every start shape');
{
  ok(typeof CT.claudeRestartArgs === 'function' && typeof CT.claudeRestartCwd === 'function' && AD.claudeRestartArgs === CT.claudeRestartArgs, 'claudeRestartArgs and claudeRestartCwd live in the claude harness\'s one spelling of its arguments (src/harnesses/claude-transport.js); the adapter exports THE SAME list function beside claudeForkArgs');
  const SHAPES = [];
  for (const mode of ['default', 'acceptEdits', 'plan', 'bypassPermissions', '']) for (const kind of ['new', 'resumed', 'forked', 'forked-at', 'new-worktree', 'forked-worktree']) {
    const base = { cwd: '/w', mode: 'chat', sessionName: 'n-' + kind, model: kind === 'resumed' ? '' : 'model-a', permissionMode: mode || undefined, effort: kind === 'forked' ? 'ultracode' : 'high', extraArgs: kind === 'new' ? ['--verbose', '--settings', '{"x":1}'] : kind === 'resumed' ? ['--verbose', '--', 'go on', '--permission-mode', 'acceptEdits', '--model', 'typed'] : [] };
    const o = kind === 'new' ? base : kind === 'resumed' ? { ...base, resumeId: P0 } : kind === 'forked' ? { ...base, resumeId: P0, fork: true } : kind === 'forked-at' ? { ...base, resumeId: P0, fork: true, forkAt: AT }
      : kind === 'new-worktree' ? { ...base, worktree: true } : { ...base, resumeId: P0, fork: true, worktree: true };
    SHAPES.push({ name: `${kind}/${mode || 'no mode'}`, o, tree: kind.endsWith('worktree') });
  }
  const parity = (mod, T = CT) => {
    const A = new mod.ClaudeCodeAdapter({ supportsName: true });
    const misses = [];
    for (const { name, o, tree } of SHAPES) {
      const startArgs = withTransport(A.buildSessionArgs(o).args);
      // the CLI's own word of its folder: a worktree start's tree, else where it was started; the hub's own resume starts it THERE
      const announced = tree ? '/w/.claude/worktrees/t' : '/w';
      const hub = A.buildSessionArgs({ ...o, cwd: announced, resumeId: X, fork: false, forkAt: undefined });
      const restart = T.claudeRestartArgs(startArgs, X), cwd = T.claudeRestartCwd({ startArgs, announced, launch: '/w' });
      if (JSON.stringify(restart) !== JSON.stringify(withTransport(hub.args)) || cwd !== hub.cwd) misses.push({ name, restart, resume: withTransport(hub.args), cwd, hubCwd: hub.cwd });
      const hub2 = A.buildSessionArgs({ ...o, cwd: announced, resumeId: X, fork: false, forkAt: undefined, model: 'model-b', permissionMode: 'plan' });
      const restart2 = T.claudeRestartArgs(startArgs, X, { model: 'model-b', permissionMode: 'plan' }, ASKS);
      if (JSON.stringify(restart2) !== JSON.stringify(withTransport(hub2.args))) misses.push({ name: name + ' +relayed', restart: restart2, resume: withTransport(hub2.args) });
      // r13987 road (a): a mode that does NOT ask — VibeSpace's ask rule comes OUT, a person's own stays (the builder's own merge)
      const hub3 = A.buildSessionArgs({ ...o, cwd: announced, resumeId: X, fork: false, forkAt: undefined, permissionMode: 'dontAsk' });
      const restart3 = T.claudeRestartArgs(startArgs, X, { permissionMode: 'dontAsk' }, ASKS);
      // r14000 P4 (b): NEVER REMOVED — a mode that does not ask keeps the START's settings as they are (the builder's resume in that mode
      // would carry none: keeping one is never wider than the running CLI was); everything else equal to the builder's resume
      const sOf = (a) => { const i = a.indexOf('--settings'); return i >= 0 ? a[i + 1] : null; };
      const want3 = withTransport(hub3.args).map((x, i, a) => (i > 0 && a[i - 1] === '--settings' ? sOf(startArgs) : x));
      if (JSON.stringify(restart3) !== JSON.stringify(want3)) misses.push({ name: name + ' +relayed dontAsk', restart: restart3, resume: want3 });
      // no word yet: a worktree start lives in a tree no word named — refused; any other start, where it was started
      const silent = T.claudeRestartCwd({ startArgs, announced: null, launch: '/w' });
      if (tree ? silent !== null : silent !== '/w') misses.push({ name: name + ' +silent', silent });
    }
    return misses;
  };
  const real = parity(AD);
  ok(real.length === 0 && SHAPES.length === 30, `PARITY: over ${SHAPES.length} start shapes (new, resumed, forked, forked at a message, new and forked in a worktree — each permission mode and none), the restart's list equals the builder's resume of that conversation flag for flag — its settings' ask rule placed by the restart's own mode (r13987 road (a)): again with a model and an asking mode relayed, and with a mode that does not ask (its start's settings kept as they were: never removed, r14000 P4 (b) — NOT MEASURED whether such a mode honours an ask rule) — and its FOLDER the hub's own (r13983 N2); a worktree start with no named folder: none`, real.slice(0, 2).map((m) => ({ name: m.name, restart: JSON.stringify(m.restart).slice(0, 300), resume: JSON.stringify(m.resume).slice(0, 300) })));
  // row B-4b24: what a person typed behind the program's own separator is text: it goes on behind the restart's flags, and names no model, mode or folder
  const T0 = M.load(TRANSPORT, editAnchor(TSRC, 'const { flags, text } = flagWords(startArgs), list =', 'const { flags, text } = { flags: startArgs, text: [] }, list =', TRANSPORT), 'text-read'), t0 = parity(AD, T0);
  ok(t0.length > 0 && t0.every((m) => m.name.startsWith('resumed/')), 'RED CONTROL (the text behind the separator read as flags, in a copy): red on the shapes that hold one — its words are taken for the mode and the model, and what was relayed is laid among them', t0.length);
  ok(CT.claudeRestartCwd({ startArgs: ['--', '--worktree'], announced: '/w/moved-into', launch: '/w' }) === '/w' && CT.claudeModeLost(['--', '--dangerously-skip-permissions'], ['--resume', X], null) === false && CT.claudeSpawnMode(['--', '--permission-mode', 'plan']) === null, 'nor does that text make a start in a tree of its own, or in a mode');
  const ADSRC = read('src/adapters/claude-code.js');
  const gained = M.load('src/adapters/claude-code.js', editAnchor(ADSRC, "      args.push(CLAUDE_RESUME_FLAG, resumeId);", "      args.push(CLAUDE_RESUME_FLAG, resumeId); if (!options.fork) args.push('--resume-only-flag');", 'src/adapters/claude-code.js'), 'gains');
  const g = parity(gained);
  ok(g.length > 0 && g.every((m) => m.resume.includes('--resume-only-flag') && !m.restart.includes('--resume-only-flag')), 'RED CONTROL (the builder gains a flag on the resume road, in a copy): the parity leg is red on every shape whose start did not resume — the restart lacks it', g.length);
  const TWT = "  if (Array.isArray(startArgs) && startArgs.some((x) => String(x).split('=')[0] === CLAUDE_WORKTREE_FLAG)) return typeof announced === 'string' && announced ? announced : null;\n";
  const T1 = M.load(TRANSPORT, editAnchor(TSRC, TWT, '', TRANSPORT), 'launch-folder');
  const f = parity(AD, T1);
  ok(f.length > 0 && f.some((m) => m.name.includes('worktree') && m.cwd !== m.hubCwd), 'RED CONTROL (the restart in the launch folder for every start, in a copy): red on the worktree shapes — the conversation restarts outside its tree', f.length);
  // r13983 N2: A PLAIN START whose CLI named ANOTHER folder (one the agent moved into): restarted where the hub's own resume starts it — its launch folder
  const plain = withTransport(new AD.ClaudeCodeAdapter({ supportsName: true }).buildSessionArgs({ cwd: '/w', mode: 'chat', resumeId: P0 }).args);
  const hubPlain = new AD.ClaudeCodeAdapter({ supportsName: true }).buildSessionArgs({ cwd: '/w', mode: 'chat', resumeId: X });
  ok(CT.claudeRestartCwd({ startArgs: plain, announced: '/w/moved-into', launch: '/w' }) === '/w' && hubPlain.cwd === '/w', 'r13983 N2: a plain start whose CLI named a folder it moved into restarts in its LAUNCH folder — the hub\'s own resume of it starts there too (the named folder rules a worktree start only)', { hub: hubPlain.cwd });
  const T5 = M.load(TRANSPORT, editAnchor(TSRC, TWT, "  if (typeof announced === 'string' && announced) return announced;\n  if (Array.isArray(startArgs) && startArgs.some((x) => String(x).split('=')[0] === CLAUDE_WORKTREE_FLAG)) return null;\n", TRANSPORT), 'newest-init');
  ok(T5.claudeRestartCwd({ startArgs: plain, announced: '/w/moved-into', launch: '/w' }) === '/w/moved-into', 'RED CONTROL (the builder as it stood — the newest init\'s folder for every start, in a copy): the plain conversation restarts where its agent moved, where its own resume never starts it');
  // r13987 road (a): the ask rules — the builder places them; a copy that does not is red on the shapes whose mode moved across «asks»
  const T6 = M.load(TRANSPORT, editAnchor(TSRC, "  return placeAskRules(out, asks);\n", "  return out;\n", TRANSPORT), 'no-ask-place');
  const a6 = parity(AD, T6);
  ok(a6.length > 0 && a6.every((m) => /\+relayed/.test(m.name)), 'RED CONTROL (the start\'s settings kept whatever the restart\'s mode, in a copy): red on the shapes whose mode moved across «asks» — a publish that no longer asks after the kill (or asks where the hub\'s resume would not)', a6.length);
  // r13996: a start the builder merged BEFORE a hub update added an allow rule (its settings hold an older, shorter allow list): still the
  // builder's merge — a restart into an asking mode carries the ask rule
  const older = (() => { const a = withTransport(new AD.ClaudeCodeAdapter({ supportsName: true }).buildSessionArgs({ cwd: '/w', mode: 'chat', resumeId: P0, permissionMode: 'bypassPermissions' }).args); const i = a.indexOf('--settings'); const o = JSON.parse(a[i + 1]); o.permissions.allow = o.permissions.allow.slice(0, -1); a[i + 1] = JSON.stringify(o); return a; })();
  const askOf = (list) => { const i = list ? list.indexOf('--settings') : -1; try { return (JSON.parse(list[i + 1]).permissions || {}).ask || []; } catch { return []; } };
  ok(ASKS.rules.length > 0 && ASKS.rules.every((r) => askOf(CT.claudeRestartArgs(older, X, { permissionMode: 'plan' }, ASKS)).includes(r)), 'r13996: a start whose settings hold an OLDER, SHORTER list of the hub\'s allow rules (merged before an update added one) is still the builder\'s merge — the restart into an asking mode carries the ask rule');
  const T7 = M.load(TRANSPORT, editAnchor(TSRC, 'asks.allow.some((r) => perm.allow.includes(r))', 'asks.allow.every((r) => perm.allow.includes(r))', TRANSPORT), 'every-allow');
  ok(askOf(T7.claudeRestartArgs(older, X, { permissionMode: 'plan' }, ASKS)).length === 0, 'RED CONTROL (EVERY allow rule wanted — the line as it stood, in a copy): the older start reads as not merged — no ask rule after the kill');
  const wider = (n) => ({ ...ASKS, allow: [...ASKS.allow, ...Array.from({ length: n - ASKS.allow.length }, (_, i) => `Bash(vibespace-later-${i}:*)`)] });
  ok(Array.isArray(CT.claudeRestartArgs(['--permission-mode', 'default'], X, { permissionMode: 'plan' }, wider(512))) && CT.claudeRestartArgs(['--permission-mode', 'default'], X, { permissionMode: 'plan' }, wider(513)) === null, `r14000 P4 (c): each list on the kill frame is bounded at 512 entries (the allow list holds ${ASKS.allow.length} today) — 512 taken, 513 refused`);
  const asked = CT.claudeRestartArgs(['--permission-mode', 'default'], X, { permissionMode: 'plan' }), same = CT.claudeRestartArgs(['--permission-mode', 'default'], X, { permissionMode: 'default' });
  ok(asked === null && Array.isArray(same), 'r13987 road (a), its fence: a restart whose mode moved since its start and NO ask rules handed — no list (the wrapper refuses «kill» by name); in the start\'s own mode its settings are the builder\'s already — a list', { asked, same });
  ok(ATR.spawnPermissionMode(['--permission-mode', 'plan', '--dangerously-skip-permissions']) === 'bypassPermissions' && ATR.spawnPermissionMode(['--permission-mode=acceptEdits']) === 'acceptEdits' && !/function spawnPermissionMode[\s\S]{0,240}--dangerously-skip-permissions/.test(read('src/agent-tool-rules.js')), 'the spawn mode is read in ONE place (src/harnesses/claude-transport.js claudeSpawnMode): the builder\'s ask rule and the restart read the same');
  // r13983 N7: what of the mode did not come back as the person had it
  const skipStart = ['--resume', X, '--dangerously-skip-permissions'], dflt = ['--resume', X, '--permission-mode', 'default'];
  const lost = (start, now, person) => CT.claudeModeLost(start, CT.claudeRestartArgs(start, X, now, ASKS), person);
  ok(lost(skipStart, { permissionMode: 'default' }, 'default') === true && lost(dflt, { permissionMode: 'plan' }, 'default') === true && lost(dflt, { permissionMode: 'plan' }, 'plan') === false && lost(skipStart, { permissionMode: 'bypassPermissions' }, 'bypassPermissions') === false && lost(dflt, { permissionMode: 'default' }, 'default') === false, 'r13983 N7: «the mode» is named where the skip flag is dropped (the wider mode no longer offered) or the CLI entered a mode by itself (plan, the person on default) — never where the mode came back as the person had it');
  // J4: THE MODE NEVER COMES BACK WIDER — every spelling of the mode flag, and the skip flag, give way to the mode the CLI accepted
  const wide = withTransport(new AD.ClaudeCodeAdapter({ supportsName: true }).buildSessionArgs({ cwd: '/w', mode: 'chat', permissionMode: 'bypassPermissions', extraArgs: ['--dangerously-skip-permissions', '--permission-mode=bypassPermissions'] }).args);
  const modes = (a) => a.filter((x) => x === '--permission-mode' || x.startsWith('--permission-mode='));
  const narrow = CT.claudeRestartArgs(wide, X, { permissionMode: 'default' }, ASKS);   // the mode moved: the hub's ask rules ride the kill frame (r13987)
  ok(modes(wide).length === 2 && wide.includes('--dangerously-skip-permissions') && modes(narrow).length === 1 && narrow[narrow.indexOf('--permission-mode') + 1] === 'default' && !narrow.includes('--dangerously-skip-permissions'), 'r13973 J4: a start that ran WIDE (bypass by two spellings and the skip flag), narrowed since and accepted: the restart runs in the narrowed mode — ONE mode flag, no skip flag', { wide: modes(wide), narrow: modes(narrow) });
  const stayWide = CT.claudeRestartArgs(wide, X, { permissionMode: 'bypassPermissions' }, ASKS);
  ok(stayWide.includes('--dangerously-skip-permissions') && modes(stayWide).length === 1, '…and a start that is still bypass keeps its skip flag (nothing narrower to keep)');
  const T2 = M.load(TRANSPORT, editAnchor(TSRC, "    if (n.permissionMode !== 'bypassPermissions') for (let i = out.length - 1; i >= 2; i--) if (out[i] === CLAUDE_SKIP_PERMISSIONS_FLAG) out.splice(i, 1);\n", '', TRANSPORT), 'skip-kept');
  ok(T2.claudeRestartArgs(wide, X, { permissionMode: 'default' }, ASKS).includes('--dangerously-skip-permissions'), 'RED CONTROL (the skip flag kept, in a copy): the restart comes back WIDE — bypass, whatever the mode flag says');
  const T3 = M.load(TRANSPORT, editAnchor(TSRC, "    for (let i = out.length - 1; i >= 2; i--) {\n      if (out[i] === flag) out.splice(i, i + 1 < out.length ? 2 : 1);\n      else if (out[i].startsWith(flag + '=')) out.splice(i, 1);\n    }\n", '', TRANSPORT), 'first-only');
  ok(modes(T3.claudeRestartArgs(wide, X, { permissionMode: 'default' }, ASKS)).length > 1, 'RED CONTROL (only one spelling replaced, in a copy): a second mode flag (bypass) rides the restart beside the narrowed one');
  ok(!CT.claudeRestartArgs(['--model', 'model-x', '--verbose'], X, { model: 'default' }).includes('--model') && !CT.claudeRestartArgs(['--model=model-x'], X, { model: null }).some((x) => x.startsWith('--model')), 'a relayed model of the default (or none): the restart names no model — the CLI\'s default, as the hub\'s resume of a conversation with no pick');
  ok(CT.claudeRestartArgs(['--verbose'], 'not an id') === null && CT.claudeRestartArgs(['--verbose'], null) === null, 'no conversation id ⇒ no list (a new conversation\'s CLI that never said its id is never restarted on a guess)');
  ok(!/function claudeRestartArgs|function claudeRestartCwd|function claudeModeLost|function claudeSpawnMode/.test(CWSRC) && /\(\{ claudeRestartArgs: RA, claudeRestartCwd: RCWD, claudeModeLost: RML, claudeSpawnMode: RSM \} = require\(path\.join\(__dirname, '\.\.', '\.\.', 'src', 'harnesses', 'claude-transport\.js'\)\)\)/.test(CWSRC), 'the wrapper types no flag surgery of its own: it calls the one builder (its list, its folder, what of the mode did not come back), no second spelling');
}

// ── H: the chat-jump rung ──
console.log('H — the chat-jump rung: a terminal conversation adverts no level; nothing synchronous; ONE frame; ONE card a message');
const D0 = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const LADDER = 'src/server/conversation-deliver.js';
const LSRC = read(LADDER);
let worlds = 0;
const B = 'b0b0b0b0-2222-4000-8000-000000000002';
/** the REAL ladder over one claude session (`mode`), its side file the caps given; `inbox` = its CLI inbox too */
function ladder({ DELIVER = D0, mode = 'chat', caps = { jumpLevels: ['now', 'kill'] }, inbox = true, host = null, farInbox = false, onPost = null, log = () => { } } = {}) {   // `farInbox`: the machine of `host` takes posts for its inbox · `onPost`: what happens while a post is on its way
  const dataDir = path.join(ROOT, 'l' + (++worlds));
  fs.mkdirSync(path.join(dataDir, 'session-buffers'), { recursive: true });
  const s = { claudeSessionId: B, name: 'beta', mode, backend: 'claude', cwd: '/tmp', _isStreaming: true, _turnStateSeen: true, _lastPtyDataAt: Date.now() };   // busy: a chat by its record, a terminal by its output
  const frames = [], posts = [], farPosts = [], spends = [], releases = [], cards = [];
  if (host) s.host = host;   // its program runs on another machine, its wrapper here
  s.pty = { write: (l) => frames.push(JSON.parse(String(l))) };
  if (caps) fs.writeFileSync(path.join(dataDir, 'session-buffers', 'w-beta.json'), JSON.stringify({ pid: process.pid, startedAt: Date.now(), mode, caps }));
  const deliver = DELIVER.create({
    dataDir, activeSessions: new Map([['w-beta', s]]), serverSetting: () => undefined, log,
    peerMsg: { findPeer: (cid) => (inbox && cid === B ? { name: cid, socketPath: '/dev/null' } : null), postToPeer: async (peer, text) => { posts.push({ cid: peer.name, text }); return (onPost && onPost()) || { ok: true }; } },
    emitPeerCard: (cid, card) => { cards.push(card); },
    authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1' }, hold: { n: 1 } }),
    noteSpend: (c) => { spends.push(c); }, releaseSpend: (c) => { releases.push(c || {}); },
    getHosts: () => ({ deviceBounded: async () => ({ peerPost: async (x) => { farPosts.push(x); return { ok: true, peerName: 'beta' }; } }) }), getConvIndex: () => ({ ownerHost: () => (farInbox ? host : null) }),
  });
  return { s, dataDir, deliver, frames, posts, farPosts, spends, releases, cards };
}
const SENDER = 'a0a0a0a0-1111-4000-8000-000000000001';
const jumpTo = (L, level = 'now', more = {}) => L.deliver.deliverToConversation(B, TEXT, { ...more, kind: 'peer', jump: level, jumpShared: true, jumpFrom: SENDER, fromName: FROM, jumpId: 'agent-groups:g-00000001:gm-1' });
{
  const t = ladder({ mode: 'terminal' });
  ok(t.deliver.jumpVerdict(B, 'now').ok === false && t.deliver.jumpVerdict(B, 'kill').code === 'jump-unserved', 'FENCE 7: a terminal Claude conversation adverts no level — «now» and «kill» unserved (even a side file naming levels is not a chat wrapper\'s)', t.deliver.jumpVerdict(B, 'now'));
  ok(!/jumpLevels/.test(read('data/bin/pty-wrapper.js')), 'FENCE 7: the terminal wrapper (data/bin/pty-wrapper.js) adverts no level at all');
  const DT = M.load(LADDER, editAnchor(LSRC, "        if (s.mode !== 'chat' || !s.pty || (s.host && !far)) continue;   // B-60a0 U3 fence 7: a TERMINAL conversation has no chat wrapper — no level", "        if (!s.pty || (s.host && !far)) continue;", LADDER), 'terminal');
  ok(ladder({ DELIVER: DT, mode: 'terminal' }).deliver.jumpVerdict(B, 'now').ok === true, 'RED CONTROL (the finder without the chat check, in a copy): the terminal conversation is served');
  const a = ladder();
  const ra = await jumpTo(a);
  ok(ra.ok === true && ra.lane === 'chat-jump' && ra.jumpHanded === 'now' && a.frames.length === 1 && a.frames[0].type === 'peer-message' && a.frames[0].jump === 'now' && a.frames[0].text === TEXT && a.posts.length === 0, 'r13950 (a): a Claude conversation with a CLI inbox AND a chat wrapper that serves the level — ONE jump frame, nothing posted to the inbox', { ra, frames: a.frames.length, posts: a.posts.length });
  const DA = M.load(LADDER, editAnchor(LSRC, "        const look = noWake || jumpServed ? null : lookPeer(cid);", "        const look = noWake ? null : lookPeer(cid);", LADDER), 'inbox-too');
  const ax = ladder({ DELIVER: DA });
  const rax = await jumpTo(ax);
  ok(ax.posts.length === 1 && !rax.jumpHanded, 'RED CONTROL (the inbox rung not skipped, in a copy): the inbox takes the message — the level never reaches the wrapper', { posts: ax.posts.length, rax });
  const DB = M.load(LADDER, editAnchor(LSRC, "          return { ok: true, lane: 'chat-jump', kind, steered: false, queued: true, since, peerName: cj.s.name || null, jumpHanded: jumpServed };\n", '', LADDER), 'both');
  const bx = ladder({ DELIVER: DB });
  const rbx = await jumpTo(bx);
  ok(bx.frames.length === 1 && rbx.ok === false, 'RED CONTROL (the rung that does not end at its write, in a copy): the frame is written AND the door refuses — the message would ride the next turn too (both roads)', { frames: bx.frames.length, rbx });
  const rung = LSRC.slice(LSRC.indexOf('      const cj = jumpServed ? findChatJumper(cid) : null;'), LSRC.indexOf('      if (jumpServed) return doorRefusal;'));
  const finder = LSRC.slice(LSRC.indexOf('  function findWrapperPeer('), LSRC.indexOf('  function findChatJumper('));
  const syncIn = (s) => /\b\w+Sync\(|\bexecSync\b|\bspawnSync\b/.test(s);
  ok(rung.length > 500 && finder.length > 200 && !syncIn(rung) && !syncIn(finder) && /wrapperCaps\(/.test(finder), 'FENCE 8: the chat-jump rung and its finder make no synchronous call (the caps are the held ones — wrapperCaps; the sent record and the reservation ride their writers)');
  ok(syncIn(rung + "\n fs.readFileSync('/x');"), 'RED CONTROL (a planted synchronous read): the same reader is red');
  // r13973 J6: ONE CARD A MESSAGE — none at the write; one when a turn carries the frame; none for a frame handed back (its drain draws it)
  const c1 = ladder();
  await jumpTo(c1);
  const atWrite = c1.cards.length;
  c1.deliver.settleRpcDelivery(B, { ok: true, mode: 'turn' });
  ok(atWrite === 0 && c1.cards.length === 1 && c1.cards[0].recorded === TEXT && c1.cards[0].fromName === FROM && c1.cards[0].kind === 'peer', 'r13973 J6 / r14000 P1: the jump\'s card is drawn when a turn CARRIES its frame — a frame the wrapper ran at once (its answer «turn»), through the real ladder: once, never at the write', c1.cards);
  const c2 = ladder();
  await jumpTo(c2);
  c2.deliver.settleRpcDelivery(B, { ok: true, mode: 'queued' });
  const handed = c2.deliver.noteHandedBack(B, TEXT, 'a Stop dropped it before it ran');
  ok(handed === true && c2.cards.length === 0 && c2.deliver.stashCount(B) === 1, 'r13973 J6: a jump handed back draws no card here — its words wait in the stash, whose drain draws the one card', { handed, cards: c2.cards.length, stash: c2.deliver.stashCount(B) });
  const DC = M.load(LADDER, editAnchor(LSRC, "          afterWrite('settle note', () => noteFrameWritten(cid, null, qe ? qe.id : undefined));\n          return { ok: true, lane: 'chat-jump'", "          afterWrite('settle note', () => noteFrameWritten(cid, null, qe ? qe.id : undefined));\n          afterWrite('card', cardOk);\n          return { ok: true, lane: 'chat-jump'", LADDER), 'card-at-write');
  const cx = ladder({ DELIVER: DC });
  await jumpTo(cx);
  cx.deliver.settleRpcDelivery(B, { ok: true, mode: 'queued' });
  cx.deliver.noteHandedBack(B, TEXT, 'a Stop dropped it before it ran');
  ok(cx.frames.length === 1 && cx.cards.length === 1 && cx.deliver.stashCount(B) === 1, 'RED CONTROL (the card at the write, in a copy; its frame written): a message that never ran has its card now AND its drain\'s card later — two cards for one message', { cards: cx.cards.length });
  // r13987 road (a): a KILL frame carries the hub's own ask rules as DATA (the restart's builder places them); a «now» carries none
  const k1 = ladder();
  await jumpTo(k1, 'kill');
  ok(k1.frames.length === 1 && JSON.stringify(k1.frames[0].asks) === JSON.stringify(ASKS) && !a.frames[0].asks, 'r13987 road (a): the kill frame carries the hub\'s own ask rules, the modes that ask and VibeSpace\'s allow rules (src/agent-tool-rules.js) — data the builder judges; a «now» frame carries none', k1.frames[0] && Object.keys(k1.frames[0]));
  // r13983 N1: A GROUP's JUMP (its wake mark) HANDED BACK, THEN DRAINED BY THE HOOK's ROAD — exactly ONE card
  const AR = require(path.join(REPO, 'src/agent-routes.js'));
  const groupJump = (L) => L.deliver.deliverToConversation(B, TEXT, { kind: 'peer', jump: 'now', jumpShared: true, fromName: FROM, jumpId: 'agent-groups:g-00000001:gm-2', wakeMark: { gid: 'g-00000001', upTo: 2 }, cardText: TEXT, group: { id: 'g-00000001', name: 'crew', at: Date.now(), from: 'alpha', via: 'wake' } });
  const g1 = ladder();
  await groupJump(g1);
  g1.deliver.settleRpcDelivery(B, { ok: true, mode: 'queued', did: 'stopped' });
  const handedG = g1.deliver.noteHandedBack(B, TEXT, 'a Stop dropped it before it ran');
  const atBack = g1.cards.length;
  AR.drainStashUnderCap(g1.deliver, B, 0, () => { });
  ok(handedG === true && atBack === 0 && g1.cards.length === 1 && g1.deliver.stashCount(B) === 0, 'r13983 N1: a group\'s jump (its wake mark: the entry keeps its card, restashed) handed back, then drained by the hook\'s own road: exactly ONE card (the drain\'s) — the carry of a stash drain draws none', g1.cards.map((c) => ({ kind: c.kind, group: !!c.group })));
  const QWP = 'src/server/queued-wakes.js', QSRC = read(QWP);
  let qws = 0;
  const qwWorld = (QW) => { const dir = path.join(ROOT, 'qw' + (++qws)); fs.mkdirSync(dir, { recursive: true }); const q = QW.create({ dataDir: dir }); const ev = { carried: [], back: [] }; q.onCarried((c, p, x) => ev.carried.push(x || {})); q.onHandedBack((c, p, x) => ev.back.push(x || {})); return { q, ev }; };
  const drainedCards = (QW) => { const { q, ev } = qwWorld(QW); const e = q.noteWritten(B, { text: TEXT, kind: 'peer', fromName: FROM, mark: { gid: 'g-1', upTo: 2 }, card: { cardText: TEXT, group: { id: 'g-1' } }, jump: { level: 'now', sender: FROM } }); q.answer(e.id, { ok: true, mode: 'queued', did: 'stopped' }); q.noteHandedBack(B, TEXT, 'a Stop', () => { }); q.noteStashDrained(B, [QW.REF + e.id]); return ev.carried.filter((x) => x.card).length; };
  const DRAWS = "    const draws = how !== 'stash' && how !== 'converted';\n";
  const QW0 = require(path.join(REPO, QWP)), QW1 = M.load(QWP, editAnchor(QSRC, DRAWS, '    const draws = true;\n', QWP), 'card-on-drain');
  ok(drainedCards(QW0) === 0 && drainedCards(QW1) === 1, 'RED CONTROL (the card on every carry, a stash drain too — in a copy of the queue): the stash drain\'s carry draws the card AGAIN beside the drain\'s own — two cards for one message');
  // r14000 P1: the red THROUGH THE REAL LADDER — a copy of the ladder over a copy of the queue with the line as it stood at 436e8ee62
  const QW_OLD = M.write(QWP, editAnchor(QSRC, DRAWS, "    const draws = how === 'its-turn' || how === 'fifo';\n", QWP), 'own-turn-only');
  const DQ = M.load(LADDER, editAnchor(LSRC, "require('./queued-wakes.js')", `require(${JSON.stringify(QW_OLD)})`, LADDER), 'ladder-own-turn-only');
  const cr = ladder({ DELIVER: DQ });
  await jumpTo(cr);
  cr.deliver.settleRpcDelivery(B, { ok: true, mode: 'turn' });
  ok(cr.frames.length === 1 && cr.cards.length === 0, 'RED CONTROL (the card on the frame\'s own turn only — the line as it stood at 436e8ee62, through the real ladder): a jump the wrapper ran at once draws NO card — the message runs with none on the page', { frames: cr.frames.length, cards: cr.cards.length });
  // r13989 road (ii): THE HUB's OWN HAND-BACK OF A TOLD JUMP SAYS ITS «DID NOT RUN» LINE — ONE line a jump
  const JKM = require(path.join(REPO, 'src/jump-kill.js'));
  const LINE = JKM.jumpLostText({ sender: FROM, lost: 'ended' });
  const lostCards = (L) => L.cards.filter((c) => c.kind === 'notification' && c.text === LINE);
  const told = async (did = 'killed') => { const L = ladder(); await jumpTo(L, 'kill'); L.deliver.settleRpcDelivery(B, { ok: true, mode: 'queued', did }); return L; };
  // THE LIST AS A CLAUDE WRAPPER WRITES IT (r18753): its own publishQueue, over the rows it holds. It says no «fresh»; a jump's row says whether the message is still here
  const listOf = (rows, awaited = null, src = CWSRC) => { const a = src.indexOf('function publishQueue() {'), b = src.indexOf('\n}\n', a) + 3, out = []; new Function('JUMP_THERE', 'jumpAwait', 'promptQueue', 'meta', 'scheduleMeta', 'record', 'queueVerbs', 'QUEUE_EDIT_MAX_CHARS', src.slice(a, b) + 'publishQueue();')(true, awaited, rows, { caps: {} }, () => { }, (type, o) => out.push({ type, ...o }), () => [], 1000); return out[0]; };
  const HELD = { id: 'q-jump-held', msgId: '', preview: 'x', ts: 1, origin: 'jump', text: '', jump: { level: 'kill', fromName: FROM } }, reads = (L, rec) => noteJump({ claudeSessionId: B }, 'w', rec, L.deliver, { refreshPids: () => { } }), { noteJumpRecords: noteJump } = require(path.join(REPO, 'src/server/stdout/claude-stream-json.js'));
  const h1 = await told();
  reads(h1, listOf([HELD]));   // its wrapper's last list: the message is still there
  h1.deliver.noteProcessGone(B, 'its process is gone');
  ok(lostCards(h1).length === 1 && h1.deliver.stashCount(B) === 1, 'r13989 road (ii) / r14000 P2: a TOLD jump that its wrapper\'s last list still held as not sent, the process then gone without a word: the hub\'s own hand-back (the KNOWN road) says the «did not run» line — once, in the wrapper\'s own words (src/jump-kill.js) — and its words wait for the next turn', { cards: h1.cards, stash: h1.deliver.stashCount(B) });
  const NWH = await import(pathToFileURL(path.join(REPO, 'src/lib/notice-words.js')).href);
  const hc = lostCards(h1)[0] || {};
  ok(!!hc.i18n && hc.i18n.key === NWH.jumpNoticeWords({ sender: '{sender}', lost: 'ended' }, (k) => k) && NWH.noticeWords({ text: hc.text, i18n: hc.i18n }, (k, p) => String(k).replace(/\{(\w+)\}/g, (_, n) => (p && n in p ? p[n] : `{${n}}`))) === hc.text, 'r14000 P3: the hub\'s line carries the KEY the page already words for this code (its sender a quote) — said in the page\'s own language; its English the same sentence', hc.i18n);
  const h1u = await told();
  h1u.deliver.noteProcessGone(B, 'its process is gone');
  ok(lostCards(h1u).length === 0 && h1u.deliver.stashCount(B) === 0, 'r14000 P2 / r18712 (a): the UNKNOWN road (no listing said the frame still waited — it may have run): NO line, and its words are NEVER given again (its sender is told: test-msg-jump A10)', { cards: h1u.cards, stash: h1u.deliver.stashCount(B) });
  const h1s = await told(), h1r = await told();
  reads(h1s, listOf([], HELD)); h1s.deliver.noteProcessGone(B, 'its process is gone');   // listed, and gone over the link
  reads(h1r, listOf([HELD], null, editAnchor(CWSRC, "    ...(q.jump ? { waits: q !== jumpAwait, ...(q === jumpAwait ? { sent: true } : {}) } : {}),\n", '', 'data/bin/chat-wrapper.js'))); h1r.deliver.noteProcessGone(B, 'its process is gone');
  ok(h1s.deliver.stashCount(B) === 0 && h1s.deliver.stashCount(SENDER) === 1 && h1r.deliver.stashCount(B) === 0 && h1r.deliver.stashCount(SENDER) === 1, 'r18753: one that the list says is SENT may have run: never given again, its sender is told · RED (a list that does not say which it is): so is one that never left this computer, and its words are lost for its receiver', { sent: [h1s.deliver.stashCount(B), h1s.deliver.stashCount(SENDER)], red: [h1r.deliver.stashCount(B), h1r.deliver.stashCount(SENDER)] });
  const h2 = await told();
  h2.deliver.noteHandedBack(B, TEXT, 'its CLI ended before it ran');
  ok(lostCards(h2).length === 0, 'r13989: the wrapper\'s OWN hand-back (its lost record rides with its answer): the hub adds no line', h2.cards);
  const h3 = await told();
  h3.deliver.noteHandedBack(B, TEXT, 'its CLI ended before it ran');
  h3.deliver.noteProcessGone(B, 'its process is gone');
  ok(lostCards(h3).length === 0, 'r13989: BOTH could speak — the wrapper handed it back (and said its line), then its process went: the hub adds none — exactly ONE line for the jump, the wrapper\'s', h3.cards);
  const h4 = await told('ran');
  reads(h4, listOf([HELD]));
  h4.deliver.noteProcessGone(B, 'its process is gone');
  ok(lostCards(h4).length === 0 && h4.deliver.stashCount(B) === 1, 'r13989: a jump the receiver was never told about (it waited behind a stop already under way): handed back by the hub, no line', h4.cards);
  const backLost = (QW) => { const { q, ev } = qwWorld(QW); const e = q.noteWritten(B, { text: TEXT, kind: 'peer', fromName: FROM, jump: { level: 'kill', sender: FROM } }); q.answer(e.id, { ok: true, mode: 'queued', did: 'killed' }); q.noteHandedBack(B, TEXT, 'its CLI ended', () => { }); return ev.back.filter((x) => x.lost).length; };
  const QW2 = M.load(QWP, editAnchor(QSRC, " && e.backBy !== 'wrapper' ? { lost:", ' ? { lost:', QWP), 'both-speak');
  ok(backLost(QW0) === 0 && backLost(QW2) === 1, 'RED CONTROL (the line said whoever handed it back, in a copy of the queue): the wrapper\'s own hand-back ALSO draws the hub\'s line — two lines for one jump');
  // r14000 P2: A TOLD JUMP SETTLED AT A HUB START (its process gone while the hub was down): the unknown road — no line
  const bootLost = (QW, from = SENDER) => {
    const dir = path.join(ROOT, 'qwboot' + (++qws)); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, QW.FILE), JSON.stringify({ v: 2, entries: [{ id: 'qw-boot-1', cid: B, at: Date.now(), kind: 'peer', text: TEXT, fromName: FROM, digest: QW.digestOf(TEXT), state: 'queued', reserved: false, holder: '2147483646', bind: [], jump: { level: 'kill', sender: FROM, told: true, ...(from ? { from } : {}) } }] }));
    const q = QW.create({ dataDir: dir }); const back = [], left = []; let again = 0;
    q.onHandedBack((c, p, x) => back.push(x || {})); q.onDropped((c, p, x) => left.push(`${x.why} ${x.maybe}`));
    const out = q.bootSettle(B, { alive: () => false, converted: () => null, stash: () => { again++; } });
    return { out, lost: back.filter((x) => x.lost).length, again, left: left.join() };
  };
  const QW3 = M.load(QWP, editAnchor(QSRC, QSRC.split('\n').find((l) => l.startsWith('    if (e.jump && e.jump.from) { if (takeAsked(e))')) + '\n', '', QWP), 'unknown-again');
  const b0 = bootLost(QW0), b3 = bootLost(QW3);
  ok(JSON.stringify(b0.out) === JSON.stringify(['unknown']) && b0.lost === 0 && b0.again === 0 && b0.left === 'unsure true' && b3.again === 1, 'r14000 P2 / r18712 (a): a jump settled at a hub start as UNKNOWN says no line, its words are given to nobody again, and it leaves as «not known»; RED CONTROL (as any other frame, in a copy): they ride the next turn, and may run twice', { b0, b3 });
  const bn = bootLost(QW0, null), QW4 = M.load(QWP, editAnchor(QSRC, '    if (e.jump && e.jump.from) {', '    if (e.jump) {', QWP), 'nobody-named'), bz = bootLost(QW4, null);
  ok(JSON.stringify(bn.out) === JSON.stringify(['unknown']) && bn.again === 1 && bz.again === 0 && bz.left === 'unsure true', 'r18753: an entry of an older hub names no sender: its words ride once more under the repeat head, as before · RED: they are given to nobody, and nobody can be told', { bn, bz });
}

// ── r18712: «NOW» REACHES A CLAUDE ON ANOTHER MACHINE ──
console.log('F — a chat whose program runs on another machine: «now» where its own wrapper adverts it, no other level');
{
  const THERE = { jumpLevels: ['now'] }, far = (o = {}) => ladder({ host: 'h-far', caps: THERE, inbox: false, ...o }), says = (L, level) => { const v = L.deliver.jumpVerdict(B, level); return v.ok ? v.outcome : v.code; };
  const a = far(), ra = await jumpTo(a);
  ok(says(far(), 'now') === 'jump' && ra.ok === true && ra.lane === 'chat-jump' && ra.jumpHanded === 'now' && a.frames.length === 1 && a.frames[0].jump === 'now' && a.posts.length === 0, 'its turn runs and its wrapper adverts «now»: ONE frame into that wrapper, nothing by another road', { ra, frames: a.frames.length });
  const idle = far(); idle.s._isStreaming = false;
  ok(says(idle, 'now') === 'idle', 'no turn runs there: the wake it is, its level unused', says(idle, 'now'));
  const none = far({ caps: {} }), no = none.deliver.jumpVerdict(B, 'now');
  ok(says(far(), 'kill') === 'jump-unserved' && says(far(), 'gap') === 'jump-unserved' && no.ok === false && /only to a chat whose agent has named a message it took \(vibespace-docs msg says which do\) — nothing was sent/.test(no.why), '«gap» and «kill» are refused by name, and so is «now» where its wrapper does not advert it (a Claude that names no message, the ssh keeper, a wrapper of an older VibeSpace)', no);
  const dropped = (at, o) => { const L = far(o); L.s._remoteState = { state: 'reconnecting', at }; return L; }, down = dropped(Date.now()), dv = down.deliver.jumpVerdict(B, 'now'), rd = await jumpTo(down);
  const DL = M.load(LADDER, editAnchor(LSRC, LSRC.split('\n').find((l) => l.startsWith('    if (there && linkDownWord(s)) return')) + '\n', '', LADDER), 'link-not-asked');
  ok(dv.ok === false && dv.code === 'jump-unserved' && /^the connection to its machine is down right now/.test(dv.why) && /nothing was sent; send it without --jump/.test(dv.why) && down.frames.length === 0 && rd.refused === 'jump' && says(dropped(Date.now() - 3600000), 'now') === 'jump' && says(dropped(Date.now(), { DELIVER: DL }), 'now') === 'jump', 'r18753: the link to its machine is down, as the hub knows: «now» is refused by name before anything is written (an old word of it says nothing any more) · RED (not asked): served, and it falls into the gap', { dv, rd, frames: down.frames.length });
  // what falls into the gap all the same: the wrapper answers «undelivered», and the words wait under the frame's own ref, so its row turns to «read» as they are
  const gap = async (note) => { const L = far(); await jumpTo(L, 'now', { wakeMark: { gid: 'g-00000001', upTo: 5 } }); note({ claudeSessionId: B }, 'w', { type: 'peer_result', ok: false, mode: 'undelivered', reason: 'the connection to its machine is down', text: L.frames[0].text, fromName: FROM, peerKind: 'peer' }, L.deliver, { refreshPids: () => { } }); const state = () => L.deliver.queuedEntries(B).map((e) => e.state).join(), out = [state(), L.deliver.stashCount(B)]; L.deliver.drainStash(B); return [...out, state()].join(' · '); };
  const CS1 = 'src/server/stdout/claude-stream-json.js', NJU = M.load(CS1, editAnchor(read(CS1), "if (!msg.mode || msg.mode === 'undelivered') {", 'if (!msg.mode) {', CS1), 'no-ref').noteJumpRecords, gg = await gap(require(path.join(REPO, CS1)).noteJumpRecords), gr = await gap(NJU);
  ok(gg === 'restashed · 1 · ' && gr === 'restashed · 1 · restashed', 'r18753: a jump that its wrapper gave back undelivered: its words wait for the next turn, and once they are read nothing waits any more · RED (stashed without the frame\'s ref): they are read, and the row still says «waiting», for days', { green: gg, red: gr });
  // THE SEAM (r18753): the wrapper's own record with `maybe`, through the reader to the ladder. Lost there, the words would ride the receiver's next turn, and run twice
  const seam = async (note) => { const L = far(); await jumpTo(L); L.deliver.settleRpcDelivery(B, { ok: true, mode: 'queued', did: 'asked' }); note({ claudeSessionId: B }, 'w', { type: 'peer_result', ok: false, maybe: true, reason: 'the program on that machine did not say whether it ran', text: L.frames[0].text, fromName: FROM, peerKind: 'peer' }, L.deliver, { refreshPids: () => { } }); return [L.deliver.stashCount(B), L.deliver.stashCount(SENDER)].join(); };
  const NJM = M.load(CS1, editAnchor(read(CS1), "msg.reason || null, msg.maybe === true, msg.mode === 'undelivered')", "msg.reason || null, false, msg.mode === 'undelivered')", CS1), 'maybe-dropped').noteJumpRecords, sg = await seam(require(path.join(REPO, CS1)).noteJumpRecords), sr = await seam(NJM);
  ok(sg === '0,1' && sr === '1,0', 'r18753: the wrapper says that nobody knows whether it ran: the reader hands that on, the words go to nobody again and the sender hears it · RED (that word lost on the way): they ride the next turn', { green: sg, red: sr });
  const DF = M.load(LADDER, editAnchor(LSRC, "wc.jumpLevels.length > 0, { far: true }); }", "wc.jumpLevels.length > 0); }", LADDER), 'near-alone');
  ok(says(far({ DELIVER: DF }), 'now') === 'jump-unserved', 'RED CONTROL (the finder as it stood, this machine\'s alone): «now» never reaches it');
}

// ── R: the reader ──
console.log('R — the reader: a jump\'s stop is deliberate, the restart moves the identity, the call inside the parse loop, the clearing\'s sent record');
const CSJ = 'src/server/stdout/claude-stream-json.js', CSRC = read(CSJ);
const { noteJumpRecords: NJ } = require(path.join(REPO, CSJ));
const CS = require(path.join(REPO, 'src/cost-segments.js'));
{
  const spy = () => { const calls = []; return { calls, ref: { noteTurnStarted: (c) => calls.push(['start', c]), noteTurnEnded: (c) => calls.push(['end', c]), noteQueueItems: (c) => calls.push(['queue', c]), settleRpcDelivery: (c, o) => calls.push(['settle', c, o]), noteHandedBack: () => false, stashFor: (c) => calls.push(['stash', c]) } }; };
  const made = { type: 'result', subtype: 'error_during_execution', is_error: true, session_id: B, webui_jump: { level: 'kill' } };
  const s1 = { claudeSessionId: B, _turnWallSigs: [{ at: 1, key: 'slot-1' }], _turnWorkAfterSig: 0 };
  const sp = spy();
  NJ(s1, 'w', made, sp.ref, { refreshPids: () => { } });
  ok(s1._turnJumpStop === true && s1._turnWallSigs.length === 1 && s1._turnWorkAfterSig === 0 && !s1._stopAskedAt && sp.calls.filter((c) => c[0] === 'end').length === 1 && !sp.calls.some((c) => c[0] === 'start' || c[0] === 'settle'), 'r13983 N3: the kill\'s made-up end — the reader stamps ONE mark of its own (_turnJumpStop) and writes nothing of the pool\'s (its wall signals, its work count, the Stop stamp untouched); it ends a turn for the queued mirror and starts none, settles nothing', { s1, calls: sp.calls });
  NJ(s1, 'w', { type: 'system', subtype: 'session_state_changed', state: 'idle', session_id: B }, sp.ref, { refreshPids: () => { } });
  ok(s1._turnJumpStop === false, 'r13987 (1): WHERE THE MARK DIES — the reader\'s next record takes it away (one place: the first line of its block); it lived for its result\'s own pass, where the pool\'s turn end reads it');
  const s2 = { claudeSessionId: B, _turnWallSigs: [{ at: 1 }] };
  NJ(s2, 'w', { type: 'result', subtype: 'error_during_execution', is_error: true, terminal_reason: 'aborted_streaming', webui_jump: { level: 'now' } }, spy().ref, { refreshPids: () => { } });
  const s3 = { claudeSessionId: B, _turnWallSigs: [{ at: 1 }] };
  NJ(s3, 'w', { type: 'result', subtype: 'success', is_error: true, result: "You've hit your limit · resets 2pm" }, spy().ref, { refreshPids: () => { } });
  ok(s2._turnJumpStop === true && !s3._turnJumpStop && s3._turnWallSigs.length === 1, '…and so is a «now»\'s own interrupted result (the wrapper marks it); the CLI\'s own walled end (never marked) leaves no mark — the pool reads its wall as before');
  const st0 = { done: 0.5, last: 0.25, key: 'k1' };
  ok(CS.costFold(st0, made) === st0 && JSON.stringify(CS.costResume(null, [{ type: 'result', total_cost_usd: 0.25, uuid: 'a' }, made, { type: 'result', total_cost_usd: 0.1, uuid: 'b' }])) === JSON.stringify(CS.costResume(null, [{ type: 'result', total_cost_usd: 0.25, uuid: 'a' }, { type: 'result', total_cost_usd: 0.1, uuid: 'b' }])), 'r13973 J2: the made-up end counts nothing in the ONE cost fold (no total in it) — across a kill the fold equals the fold without it');
  // J9: the restart moves the hub's record of the CLI's identity
  const s5 = { claudeSessionId: B, _childPid: 4242, _childIdentity: { pid: 4242, start: 'x' } };
  let asked = 0;
  NJ(s5, 'w', { type: 'jump_restart', at: Date.now() }, spy().ref, { refreshPids: () => { asked++; } });
  ok(s5._childPid === null && s5._childIdentity === null && asked === 1, 'r13973 J9: jump_restart — the hub drops its record of the ended CLI (never signalled again) and asks ONE pid pass for the new one', { s5, asked });
  const NJI = M.load(CSJ, editAnchor(CSRC, "  if (msg.type === 'jump_restart') { session._childPid = null; session._childIdentity = null; try { refreshPids(); }", "  if (msg.type === 'jump_restart') { try { refreshPids(); }", CSJ), 'identity-kept').noteJumpRecords;
  const s6 = { claudeSessionId: B, _childPid: 4242, _childIdentity: { pid: 4242 } };
  NJI(s6, 'w', { type: 'jump_restart' }, spy().ref, { refreshPids: () => { } });
  ok(s6._childPid === 4242, 'RED CONTROL (the identity kept, in a copy): the Stop\'s fallback would aim at the ended CLI until a pass lands');
  const iCall = CSRC.indexOf('          noteJumpRecords(session, id, msg, deliverRef, { recordIsLate });'), iAck = CSRC.indexOf("if (msg.type === '_stdin_ack' || msg.type === '_stdin_nack')"), iEnd = CSRC.indexOf("if (msg.type === 'result') { try { noteTurnEnd?.(session, msg); } catch { } }");
  ok(CSRC.split('noteJumpRecords(session, id, msg, deliverRef, { recordIsLate });').length === 2 && iAck > 0 && iCall > iAck && iEnd > iCall, 'r13973 J9: the reader calls noteJumpRecords ONCE, inside the parse loop, after the wrapper\'s acks and BEFORE the pool\'s turn end (the wall signals leave first)', { iAck, iCall, iEnd });
  // J8: the clearing rides the sent record as the jump's
  const SRD = require(path.join(REPO, 'src/server/sent-record.js'));
  const SP = require(path.join(REPO, 'src/sent-provenance.js'));
  SRD.install({ dataDir: path.join(ROOT, 'sent'), log: () => { } });
  const G = 'c0c0c0c0-3333-4000-8000-000000000003';
  NJ({ claudeSessionId: G }, 'w', { type: 'jump_notice', jump: { level: 'now', sender: FROM, cliName: 'Claude Code', back: ['goal'] }, text: 'x' }, null, { refreshPids: () => { } });
  ok(SP.kindFor({ conv: G, at: Date.now(), text: '/goal clear' }) === 'peer', 'r13973 J8: the goal\'s clearing a jump put before its message rides VibeSpace\'s sent record as the jump\'s (a rebuild never draws it as the person\'s typed line)');
  const NJG = M.load(CSJ, editAnchor(CSRC, "  if (msg.type === 'jump_notice' && msg.jump && Array.isArray(msg.jump.back) && msg.jump.back.includes('goal')) {", "  if (false) {", CSJ), 'no-goal-row').noteJumpRecords;
  const G2 = 'c0c0c0c0-4444-4000-8000-000000000004';
  NJG({ claudeSessionId: G2 }, 'w', { type: 'jump_notice', jump: { level: 'now', back: ['goal'] } }, null, { refreshPids: () => { } });
  ok(SP.kindFor({ conv: G2, at: Date.now(), text: '/goal clear' }) === null, 'RED CONTROL (no sent row for the clearing, in a copy): the clearing is nobody\'s by record — a rebuild draws it as typed');
}

// ── I: what went into the program's own inbox ──
console.log('I — B-2f5a (f): another agent\'s message, posted into the program\'s own inbox, whose turn a Stop reached in the hook on its prompt: read by nobody, so it waits for the next turn');
{
  const { REPEAT_HEAD: QH, digestOf } = require(path.join(REPO, 'src/server/queued-wakes.js')), says = (L, ...recs) => { for (const rec of recs) NJ({ claudeSessionId: B }, 'w', rec, L.deliver, { refreshPids: () => { } }); };
  const RESTS = { type: 'system', subtype: 'session_state_changed', state: 'idle' }, TURN = [{ type: 'system', subtype: 'init' }, { type: 'result', subtype: 'success' }];
  const NAMED = (...words) => ({ type: 'prompt_cut', n: 1, prompts: words.map(digestOf) }), UNNAMED = (...read) => ({ type: 'prompt_cut', n: 1, read: read.map(digestOf) }), OLDER = { type: 'prompt_cut', n: 1 };   // OLDER: a wrapper from before our own hook named a prompt
  const post = async (L, ...words) => { for (const w of words) await L.deliver.deliverToConversation(B, w, { kind: 'peer', fromName: FROM }); return L; }, posted = (o, ...words) => { const L = ladder(o); L.s._isStreaming = false; return post(L, ...words); };
  const waits = (L) => L.deliver.drainStash(B).map((e) => (e.text.startsWith(QH) ? '' : 'unmarked ') + e.text.replace(QH, '')).join(' | '), copy = (tag, from, to) => M.load(LADDER, editAnchor(LSRC, from, to, LADDER), tag);
  const NOTE = "          notPosted = noteInboxPost(cid, { text, kind, fromName: opts.fromName || null });\n", D2 = copy('post-not-kept', NOTE, ''), GUESS = { DELIVER: copy('not-named', 'const named = prompts.map(take),', 'const named = [],') };
  const after = async (o, words, ...recs) => { const L = await posted(o, ...words); says(L, ...recs); return L; }, back = async (o, words, ...recs) => waits(await after(o, words, ...recs));
  const one = await after({}, ['the one'], NAMED('the one')), w1 = waits(one), lost = await after({ DELIVER: D2 }, ['the one'], NAMED('the one')), w0 = waits(lost);
  ok(one.posts.length === 1 && one.posts[0].text === 'the one' && w1 === 'the one' && lost.posts.length === 1 && w0 === '', 'its words wait for the next turn, marked as what may be a repeat; the digest is of the words as they were posted · RED (what was posted is not kept): they are nowhere', { w1, w0 });
  const THREE = ['the first', 'the second', 'the third'], ALL = THREE.join(' | '), mid = await back({}, THREE, NAMED('the second')), midR = await back(GUESS, THREE, NAMED('the second'));
  ok(mid === 'the second' && midR === ALL, 'of several the one that was cut, by what our own hook said of it · RED (its name not looked at): all of them', { mid, midR });
  // …two and more that waited for a turn to end are one prompt, their words put together (recorded)
  const JOINED = NAMED('the second\nthe third'), two = await back({}, THREE, JOINED), three = await back({}, THREE, NAMED(THREE.join('\n'))), twoR = await back({ DELIVER: copy('one-by-one', 'run = e ? null : queuedWakes.runOf(left.map((x) => x.text), d);', 'run = null;') }, THREE, JOINED), readTwo = await back({}, THREE, UNNAMED('the first\nthe second'));
  ok(two === 'the second | the third' && three === ALL && twoR === ALL && readTwo === 'the third', 'two that waited for a turn to end, and were cut as one prompt: both come back, each by itself, in the order they were posted, and no other; so do three; and two that the model has spoken behind as one do not · RED (the digest of a single one alone): one that was read comes too', { two, three, twoR, readTwo });
  // …a prompt that is none of these: nobody can say which, and the journal says how many
  const told = [], STRANGE = { ...NAMED('somebody else\'s'), read: [digestOf('the first')] }, other = await back({ log: (l) => told.push(String(l)) }, THREE, STRANGE), otherR = await back({ DELIVER: copy('silent', 'concat(sure ? [] : left.filter((e) => !e.rested))', 'concat(prompts.length ? [] : left.filter((e) => !e.rested))') }, THREE, STRANGE);
  ok(other === 'the second | the third' && otherR === '' && told.filter((l) => l.includes('2 that went into its inbox wait for the next turn: all that may have waited there, for what was named is none of them')).length === 1, 'a prompt was named that is none of these: all that may be waiting goes back, but what the model has spoken behind, and the journal says how many and why · RED (nothing goes back): a message in words that nobody put together so would be nowhere', { other, otherR, told });
  // two of the same words: each once
  const twins = await posted({}, 'the same', 'the same'); says(twins, NAMED('the same')); const t1 = waits(twins); says(twins, NAMED('the same')); const t2 = waits(twins); says(twins, NAMED('the same')); const t3 = waits(twins);
  ok(t1 === 'the same' && t2 === 'the same' && t3 === '', 'two with the same words: each comes back once, at its own cut', { t1, t2, t3 });
  // nobody named it: all that may be waiting, but what the model has spoken behind
  const READ = '    if (!sure) read.forEach(take);\n', un = await back({}, THREE, UNNAMED('the first')), unR = await back({ DELIVER: copy('read-not-heard', READ, '') }, THREE, UNNAMED('the first')), old = await back({}, THREE, ...TURN, OLDER);
  ok(un === 'the second | the third' && unR === THREE.join(' | ') && old === THREE.join(' | '), 'a cut that nobody named: nobody can say which, so all that may be waiting goes back, but what the model has spoken behind · RED (not heard): that one too · a wrapper from before this says neither: all', { un, unR, old });
  // the program rests, its inbox empty
  const RESTED = "const l = (inboxPosts.get(cid) || []).filter((e) => !e.rested); for (const e of l) e.rested = true;", D4 = { DELIVER: copy('rests-not-heard', RESTED, 'const l = inboxPosts.get(cid) || [];') }, D5 = { DELIVER: copy('gone-at-once', RESTED, 'const l = [];') };
  const quiet = await back({}, ['read long ago'], RESTS, UNNAMED()), quietR = await back(D4, ['read long ago'], RESTS, UNNAMED()), met = await back({}, ['met on its way'], RESTS, NAMED('met on its way')), metR = await back(D5, ['met on its way'], RESTS, NAMED('met on its way')), twice = await back({}, ['read long ago'], RESTS, RESTS, NAMED('read long ago'));
  ok(quiet === '' && quietR === 'read long ago' && met === 'met on its way' && metR === '' && twice === '', 'the program says that it rests: what it had was read, and is not given back for a cut that nobody named · RED (not heard): it is · one that met that word on the way was not: named, it comes back · RED (let go at once): nowhere · it rests once more: let go', { quiet, quietR, met, metR, twice });
  // its prompt is cut before the post has answered
  const quick = async (o) => { let L = null; L = ladder({ ...o, onPost: () => { says(L, NAMED('cut at once')); } }); L.s._isStreaming = false; await post(L, 'cut at once'); return waits(L); };
  const D3 = M.load(LADDER, editAnchor(editAnchor(LSRC, NOTE, '', LADDER), '          if (r.ok) { spent(); cardOk(); return { ok: true, lane: \'message\'', "          if (r.ok) { noteInboxPost(cid, { text, kind, fromName: opts.fromName || null }); spent(); cardOk(); return { ok: true, lane: 'message'", LADDER), 'noted-late');
  const q = await quick({}), qR = await quick({ DELIVER: D3 }), wF = await back({ onPost: () => ({ ok: false, reason: 'no answer' }) }, ['the one'], NAMED('the one'));
  ok(q === 'cut at once' && qR === '' && wF === '', 'its prompt is cut before the post has answered: it is noted before it goes · RED (noted behind the answer): nowhere · a post that failed is noted no more: its sender\'s own road has it', { q, qR, wF });
  // a chat whose program runs on another machine; a terminal; a program that has gone
  const there = (o = {}) => after({ inbox: false, farInbox: true, host: 'h-1', ...o }, ['over there'], NAMED('over there')), far = await there(), farR = await there({ DELIVER: copy('far-not-kept', "          notPosted = noteInboxPost(cid, { text, kind, fromName: opts.fromName || null });   // its wrapper is here", '          // its wrapper is here') });
  const wT = far.farPosts.length, w5 = waits(far), w6 = waits(farR), w7 = await back({ mode: 'terminal' }, ['the one'], NAMED('the one')), w8 = await back({}, ['the one'], { type: 'jump_restart' }, NAMED('the one')), w9 = await back({ DELIVER: copy('stays', 'noteProgramAnew: (cid) => { inboxPosts.delete(cid); }', 'noteProgramAnew: () => { }') }, ['the one'], { type: 'jump_restart' }, UNNAMED());
  ok(wT === 1 && w5 === 'over there' && farR.farPosts.length === 1 && w6 === '' && w7 === '' && w8 === '' && w9 === 'the one', 'a chat whose program runs on another machine is given it back as well · RED (that road notes nothing): nowhere · nothing is noted for a terminal, whose turns nobody hears · what a program had goes with it · RED (kept): given back for the next one\'s cut', { wT, w5, w6, w7, w8, w9 });
}

// ── N: the pool ENGINE reads the reader's mark ──
console.log('N — r13983 N3 / r13987: a walled turn a jump stopped keeps its wall, the pool moves on, no continue is armed; the next walled turn arms as the release');
{
  const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
  const ENGP = 'src/server/usage-pool-engine.js', ESRC = read(ENGP);
  const ENG0 = require(path.join(REPO, ENGP));
  let pools = 0;
  /** ONE real pool (two members), the REAL engine, the REAL reader's mark; auto-resume a spy that records every ask */
  function poolWorld({ ENG = ENG0, NJx = NJ } = {}) {
    const root = path.join(ROOT, 'pool-' + (++pools)), dataDir = path.join(root, 'data');
    fs.mkdirSync(dataDir, { recursive: true });
    const am = new AccountManager({ dataDir });
    if (!am.poolSupported()) return null;
    const login = (id) => fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r', expiresAt: Date.now() + 36e5, subscriptionType: 'max' } }), { mode: 0o600 });
    const A = am.createSubscription({ name: 'Member F' }).id; login(A);
    const Bm = am.createSubscription({ name: 'Member Q' }).id; login(Bm);
    const P = am.createPool({ name: 'Pool' }).id;
    am.setPoolTarget(P, Bm); am.updatePool(P, { auto: true, hot: true });
    const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
    const nowS = Math.floor(Date.now() / 1000), RESET = nowS + 3 * 3600;
    const writeCache = (id) => fs.writeFileSync(path.join(cacheDir, id + '.json'), JSON.stringify({ fetchedAt: Date.now() - 60000, source: 'cli-usage', fiveHour: { utilization: 0.2, resetsAt: RESET }, sevenDay: { utilization: 0.3, resetsAt: nowS + 3 * 86400 } }));
    writeCache(A); writeCache(Bm);
    const readCache = (id) => { try { return JSON.parse(fs.readFileSync(path.join(cacheDir, id + '.json'), 'utf8')); } catch { return {}; } };
    const asks = [];
    const DEF = { noteFireOutcome: false, armedIds: [], enabledFor: true, statusFor: { armed: false }, recentFireFailures: 0, armStamp: null, tickAt: null };
    const ar = new Proxy({}, { get: (_, k) => (typeof k !== 'string' ? undefined : (...a) => { asks.push([k, a[0]]); return Object.prototype.hasOwnProperty.call(DEF, k) ? DEF[k] : undefined; }) });
    const sessions = new Map();
    const app = { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} };
    const eng = ENG.create({ app, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice() { },
      serverSetting: () => undefined, getAccounts: () => am, getHosts: () => null, getUsageHistory: () => null, recordUsageAttribution() { }, adapterRegistry: { get() { return null; } }, getAutoResume: () => ar, getQuotaProbe: () => null });
    const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: 'wj', claudeSessionId: 'd1d1d1d1-6666-4000-8000-000000000006', _accountId: P, _autoResume: true, _servedModel: 'claude-fable-5', _servedModelAt: Date.now(), pty: { write() { } }, name: 'wj' };
    sessions.set('wj', s); am.ensureSessionPoolLink(P, 'wj', A);
    const journal = [];
    /** ONE turn that meets its wall on the slot it runs on; `jump`: a jump stopped it (the CLI's interrupted result, marked) */
    const turn = (jump, { person = false, init = false } = {}) => {
      const l0 = console.log, w0 = console.warn;
      console.log = console.warn = (...x) => journal.push(x.join(' '));
      try {
        if (init) NJx(s, 'wj', { type: 'system', subtype: 'init', session_id: s.claudeSessionId }, null, { refreshPids: () => { } });   // the turn's start (the reader at its main init)
        if (person) s._turnPersonStop = true;   // r14198 F5: the ws door's mark — a person pressed Stop on this turn
        const slot = am.poolCurrentFor(P, 'wj');
        eng.noteWallSignal(s, { resetsAtMs: RESET * 1000, bucket: 'fiveHour', key: slot, slot: true });
        const end = jump ? { type: 'result', subtype: 'error_during_execution', is_error: true, terminal_reason: 'aborted_streaming', session_id: s.claudeSessionId, webui_jump: { level: 'now' } } : person ? { type: 'result', subtype: 'error_during_execution', is_error: true, terminal_reason: 'aborted_streaming', session_id: s.claudeSessionId } : { type: 'result', subtype: 'success', is_error: true, result: "You've hit your limit · resets 2pm", session_id: s.claudeSessionId };
        NJx(s, 'wj', end, null, { refreshPids: () => { } });   // the reader's pass: its mark first …
        eng.noteTurnEnd(s, end);                                  // … then the pool's turn end, in the same record's pass
        NJx(s, 'wj', { type: 'system', subtype: 'session_state_changed', state: 'idle', session_id: s.claudeSessionId }, null, { refreshPids: () => { } });
        return slot;
      } finally { console.log = l0; console.warn = w0; }
    };
    const arms = () => asks.filter(([k]) => k === 'armIfEnabled').length;
    return { am, A, Bm, P, s, turn, arms, readCache, journal, asks };
  }
  const base = poolWorld();
  if (!base) ok.note ? ok.note('  · SKIP N (pooled accounts are unsupported here)') : console.log('  · SKIP N (pooled accounts are unsupported on ' + process.platform + ')');
  else {
    const slot0 = base.turn(false);
    ok(slot0 === base.A && base.readCache(base.A).source === 'wall' && base.arms() === 1, 'POSITIVE CONTROL (a walled turn no jump stopped, as the release): the member demoted on its slot and ONE continue armed', { arms: base.arms(), cache: base.readCache(base.A).source });
    const J = poolWorld();
    const slot1 = J.turn(true);
    const stop = JSON.stringify(J.s._stoppedBy || null);
    ok(slot1 === J.A && J.readCache(J.A).source === 'wall' && J.readCache(J.A).fiveHour.utilization === 1 && stop.includes(J.A) && J.arms() === 0 && !J.asks.some(([k]) => k === 'resumeBatch'), 'r13983 N3: a TRUE WALL, then a jump stopped the turn: the member is demoted on its slot (the rejection the slot\'s), the stop is booked as the wall\'s — and NO continue is armed', { arms: J.asks, stop, cache: J.readCache(J.A) });
    ok(J.am.poolCurrentFor(J.P, 'wj') !== J.A && J.journal.some((l) => /walled turn stopped on purpose by a jump — its wall stands, no continue armed/.test(l)), 'r13987 (2): the block\'s finally still ran — the pool\'s own switch was considered and moved the conversation OFF the walled member; the engine said why no continue was armed', { now: J.am.poolCurrentFor(J.P, 'wj'), lines: J.journal.filter((l) => /\[wall\]|\[pool\]/.test(l)).slice(0, 4) });
    const slot2 = J.turn(false);
    ok(J.s._turnJumpStop === false && slot2 !== J.A && J.arms() === 1, 'r13987 (1): the NEXT walled turn, no jump in it: the mark is gone and it arms exactly as the release (ONE continue)', { arms: J.asks.map((x) => x[0]) });
    const ENG1 = M.load(ENGP, editAnchor(ESRC, "    if (session._turnJumpStop === true) { console.log(`[wall] ${id}: walled turn stopped on purpose by a jump — its wall stands, no continue armed`); return; }\n", '', ENGP), 'arms-anyway');
    const Rb = poolWorld({ ENG: ENG1 });
    Rb.turn(true);
    ok(Rb.arms() === 1, 'RED CONTROL (b) (the engine without the mark\'s test, in a copy): the walled turn a jump stopped ARMS a continue — a turn nobody typed after a deliberate stop');
    const NJC = M.load(CSJ, editAnchor(CSRC, "  if (main && msg.type === 'result' && msg.webui_jump && typeof msg.webui_jump === 'object') session._turnJumpStop = true;\n", "  if (main && msg.type === 'result' && msg.webui_jump && typeof msg.webui_jump === 'object') { session._turnWallSigs = []; session._turnWorkAfterSig = 0; }\n", CSJ), 'reader-clears').noteJumpRecords;
    const Ra = poolWorld({ NJx: NJC });
    Ra.turn(true);
    // ── F5 (主开发 r14198 / r14201): A TURN THE PERSON STOPPED ARMS NO CONTINUE — the wall kept, nothing armed; both readers; one door ──
    const PERSON_LINE = '    if (session._turnPersonStop === true) { console.log(`[wall] ${id}: walled turn stopped by the person — its wall stands, no continue armed`); return; }\n';
    const Pw = poolWorld();
    const sp = Pw.turn(false, { person: true, init: true });
    ok(sp === Pw.A && Pw.readCache(Pw.A).source === 'wall' && String(JSON.stringify(Pw.s._stoppedBy || null)).includes(Pw.A) && Pw.arms() === 0 && Pw.journal.some((l) => /\[wall\] wj: walled turn stopped by the person — its wall stands, no continue armed/.test(l)), 'r14198 F5: a walled turn the PERSON stopped (the CLI\'s interrupted result, unmarked by any jump) keeps its wall — the member demoted, the stop\'s fact — and arms NO continue; the journal line by the conversation\'s id, in the jump line\'s form', { arms: Pw.asks.map((x) => x[0]) });
    Pw.turn(false, { init: true });
    ok(Pw.s._turnPersonStop === false && Pw.arms() === 1, 'r14198 F5: the mark dies at the next turn\'s start (the reader\'s main init) — the next walled turn arms exactly as the release (ONE continue); the CONTROL: a walled turn not stopped arms', { arms: Pw.asks.map((x) => x[0]) });
    const Pr = poolWorld({ ENG: M.load(ENGP, editAnchor(ESRC, PERSON_LINE, '', ENGP), 'person-arms') });
    Pr.turn(false, { person: true, init: true });
    ok(Pr.arms() === 1, 'RED CONTROL (the engine without the person mark\'s read, in a copy): a walled turn the person stopped ARMS a continue — a billed turn after a Stop');
    const Pk = poolWorld({ NJx: M.load(CSJ, editAnchor(CSRC, "  if (main && msg.type === 'system' && msg.subtype === 'init' && session._turnPersonStop && !(typeof recordIsLate === 'function' && recordIsLate(session, msg))) session._turnPersonStop = false;   // B-60a0 U4 follow (r14198 F5): the next turn's start ends a person's Stop mark\n", '', CSJ), 'person-kept').noteJumpRecords });
    Pk.turn(false, { person: true, init: true }); Pk.turn(false, { init: true });
    ok(Pk.arms() === 0, 'RED CONTROL (the reader without the clear at its init, in a copy): the mark outlives its turn — the next walled turn, no Stop in it, arms nothing');
    { const CEP = 'src/server/stdout/codex-events.js', CESRC5 = read(CEP);
      const codexMark = async (CEm) => {
        const seen = [];
        const engine = new Proxy({}, { get: (_, k) => (k === 'noteTurnEnd' ? (s, rec) => { seen.push({ type: rec && rec.payload ? rec.payload.type : null, person: s._turnPersonStop === true }); } : () => { }) });
        let feed = null; const S5 = { backend: 'codex', backendSessionId: 'th-f5', mode: 'chat' };
        CEm.create({ engine, deliverRef: new Proxy({}, { get: () => () => undefined }), permissionRulesRef: null }).attach(S5, 'w-f5', { onData: (cb) => { feed = cb; }, onExit() { }, write() { } }, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { } });
        const rec = (p) => { if (feed) feed(JSON.stringify({ timestamp: new Date().toISOString(), type: 'event_msg', payload: p }) + '\n'); };
        rec({ type: 'task_started', turn_id: 't-f5' }); S5._turnPersonStop = true; rec({ type: 'turn_aborted', turn_id: 't-f5' }); rec({ type: 'task_started', turn_id: 't-f5b' }); rec({ type: 'task_complete', turn_id: 't-f5b' });   // the wrapper's records name their turn (the reader's turn start reads one)
        return seen;
      };
      const cm = await codexMark(require(path.join(REPO, CEP)));
      ok(JSON.stringify(cm) === JSON.stringify([{ type: 'turn_aborted', person: true }, { type: 'task_complete', person: false }]), 'r14198 F5 (Codex): the turn the person stopped ends at its own turn_aborted WITH the mark (the same engine read: no continue), and the next turn\'s start clears it', cm);
      const cmR = await codexMark(M.load(CEP, editAnchor(CESRC5, "                if (session._turnPersonStop && !recordIsLate?.(session, msg)) session._turnPersonStop = false;   // B-60a0 U4 follow (r14198 F5): the next turn's start ends a person's Stop mark", '', CEP), 'codex-person-kept'));
      ok(!!cmR[1] && cmR[1].person === true, 'RED CONTROL (the Codex reader without the clear, in a copy): the next turn\'s end still reads the mark — its own wall would arm nothing', cmR); }
    { const walk = (d) => fs.readdirSync(path.join(REPO, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.(js|mjs|cjs)$/.test(e.name) ? [path.join(d, e.name)] : []));
      const setters = [...walk('src'), ...walk('data/bin').filter((f) => !/node_modules/.test(f)), 'server.js'].filter((f) => { try { return read(f).includes('_turnPersonStop = true'); } catch { return false; } });
      { const pr = read('src/server/press-road.js'), all = pr.split('session._turnPersonStop = true').length, onlyPersons = pr.split('if (person) session._turnPersonStop = true').length;   // 主开发 r15374: the Stop's one road; the ws case hands it whose page pressed
      ok(JSON.stringify(setters) === JSON.stringify(['src/server/press-road.js']) && all > 1 && all === onlyPersons && /pressStop\(session, data\.sessionId, [^\n]*\{ person: ws\._personPage === true, say \}\)/.test(read('src/ws-handler.js')) && !/person:/.test(read('src/server/usage-pool-engine.js').match(/pressStop\([^\n]*/)[0]), 'r14198 F5: ONE door sets the mark — the page\'s Stop press, a person proven at the handshake (ws._personPage); the engine\'s fallback stop and a jump\'s interrupt set nothing', setters); } }
    ok(Ra.readCache(Ra.A).source !== 'wall' && !String(JSON.stringify(Ra.s._stoppedBy || null)).includes(Ra.A), 'RED CONTROL (a) (the reader that empties the turn\'s wall signals — the line as it stood, in a copy): the TRUE wall is lost — no demotion, the rejection on no slot, the turn booked as completed', { cache: Ra.readCache(Ra.A).source });
  }
}

// ── W: the page's words by code equal the wrapper's English ──
console.log('W — the page words each jump line by code exactly as the wrapper\'s English says it');
{
  const NW = await import(pathToFileURL(path.join(REPO, 'src/lib/notice-words.js')).href);
  const t = (k, p = {}) => String(k).replace(/\{(\w+)\}/g, (_, n) => (n in p ? p[n] : `{${n}}`));
  const fnText = (src, head) => { const a = src.indexOf(head); if (a < 0) return null; const i = src.indexOf('{', a + head.length - 1); let d = 0; for (let j = i; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) return src.slice(a, j + 1); } return null; };
  const JKW = require(path.join(REPO, 'src/jump-kill.js'));   // r13989: the lost words ONCE (the wrapper and the hub's own hand-back)
  const WR = { jumpNoticeText: JKW.jumpNoticeText, jumpLostText: JKW.jumpLostText };   // B-60a0 U4: the notice's words live once too (src/jump-kill.js), both wrappers say them
  const cases = [{ level: 'now' }, { level: 'kill' }, { level: 'kill', noList: true }, { level: 'kill', back: ['goal'] }, { level: 'kill', back: ['add-dir'] }, { level: 'kill', back: ['mode'] }, { level: 'now', back: ['goal'] }, { level: 'kill', noList: true, back: ['goal', 'add-dir', 'mode'] }, { level: 'kill', stayed: 'queued' }, { level: 'kill', stayed: 'queued', back: ['goal-resumed'] }, { level: 'kill', back: ['goal-resumed'] }, { level: 'kill', stayed: 'unrun', back: ['goal-resumed'] }].map((c) => ({ sender: FROM, cliName: 'Claude Code', ...c }));
  const miss = cases.filter((c) => NW.jumpNoticeWords(c, t) !== WR.jumpNoticeText(c));
  ok(typeof WR.jumpLostText === 'function' && !/const JUMP_LOST = Object\.freeze/.test(CWSRC) && !/function jumpNoticeText\(/.test(CWSRC) && /const jumpNoticeText = \(j\) => \(JK && typeof JK\.jumpNoticeText === 'function'/.test(CWSRC) && miss.length === 0, `the notice: ${cases.length} cases (each level, no process list, what did not survive — r13983 N7 the mode among them) — the page's words by code equal the wrapper's English; the lost words live once, in src/jump-kill.js`, miss.map((c) => [NW.jumpNoticeWords(c, t), WR.jumpNoticeText(c)]));
  // r13983 N7 THROUGH THE REAL NORMALIZER: the notice's «mode» survives the facts the page words (the words leg above hands the facts in)
  const MMP = 'src/message-manager.js', MMS = read(MMP);
  const drawnBack = (MMx) => { const mm = new MMx.MessageManager('w-n7-' + Math.random().toString(36).slice(2)); mm.processLive({ type: 'jump_notice', jump: { level: 'kill', sender: FROM, cliName: 'Claude Code', back: ['goal', 'mode'] }, text: 'x' }); const m = mm.messages.find((x) => x.noticeKind === 'jump'); return m ? m.content[0].jump : null; };
  const jn = drawnBack(require(path.join(REPO, MMP)));
  ok(!!jn && JSON.stringify(jn.back) === JSON.stringify(['goal', 'mode']) && /The permission mode was not carried as it was/.test(NW.jumpNoticeWords(jn, t)), 'r13983 N7 through the REAL normalizer: the notice keeps «the mode» among the facts it hands the page, and the page words it', jn);
  const jr = drawnBack(M.load(MMP, editAnchor(MMS, "b === 'goal' || b === 'add-dir' || b === 'mode'", "b === 'goal' || b === 'add-dir'", MMP), 'n7-dropped'));
  ok(!!jr && JSON.stringify(jr.back) === JSON.stringify(['goal']), 'RED CONTROL (the facts as cae58fe28 kept them, in a copy): «the mode» is dropped before the page — the person is never told the wider mode is gone', jr);
  const CODES = Object.keys(JKW.JUMP_LOST), lost = CODES.map((code) => ({ level: 'now', sender: FROM, cliName: 'Claude Code', lost: code }));   // B-60a0 U5 (r14364 C4): «unstarted» (U4) and «restart» (U5) too; «held» (r14967 C2)
  const lmiss = lost.filter((c) => NW.jumpNoticeWords(c, t) !== WR.jumpLostText(c));
  ok(lmiss.length === 0 && new Set(lost.map((c) => WR.jumpLostText(c))).size === CODES.length && CODES.length === 10, 'r13973 J6: the lost line — its ten codes, by the table\'s own keys, each its own sentence, the page\'s words equal the wrapper\'s English', lmiss.map((c) => [NW.jumpNoticeWords(c, t), WR.jumpLostText(c)]));
  // r18753: every one of them, and the line of an unknown fate, THROUGH THE REAL NORMALIZER, from the notice as a wrapper writes it to the page's sentence
  const drawnAs = (MMx, jump) => { const mm = new MMx.MessageManager('w-lost-' + Math.random().toString(36).slice(2)); mm.processLive({ type: 'jump_notice', jump, text: 'x' }); const m = mm.messages.find((x) => x.noticeKind === 'jump'); return m ? NW.jumpNoticeWords(m.content[0].jump, t) : ''; };
  const UNSURE = { level: 'now', sender: FROM, cliName: 'Claude Code', unsure: true }, want = [...lost.map((c) => [c, WR.jumpLostText(c)]), [UNSURE, JKW.jumpUnsureText(UNSURE)]], page = (MMx) => want.filter(([c, w]) => drawnAs(MMx, c) !== w).map(([c]) => c.lost || 'unsure');
  const real = page(require(path.join(REPO, MMP))), blind = page(M.load(MMP, editAnchor(editAnchor(MMS, "'held', 'link', 'refused'].includes(j.lost)", "'held'].includes(j.lost)", MMP), "...(j.unsure === true ? { unsure: true } : {}), ", '', MMP), 'facts-lost'));
  ok(real.length === 0 && JSON.stringify(blind) === JSON.stringify(['refused', 'link', 'unsure']) && !/connection/.test(JKW.jumpUnsureText(UNSURE)) && NW.jumpNoticeWords(UNSURE, t) === JKW.jumpUnsureText(UNSURE), 'r18753: the page says each of them, and that it is not known, in the wrapper\'s own words, and names no cause that need not be true · RED (their facts not let through): «the message runs now» is said of one that did not', { real, blind });
  { const mmq = new (require(path.join(REPO, MMP)).MessageManager)('w-queued-' + Math.random().toString(36).slice(2)); mmq.processLive({ type: 'jump_notice', jump: { level: 'kill', sender: FROM, cliName: 'Codex', stayed: 'queued', back: ['goal-resumed'] }, text: 'x' }); const m = mmq.messages.find((x) => x.noticeKind === 'jump'); const f = m ? m.content[0].jump : null;
    const words = f ? NW.jumpNoticeWords(f, t) : '';
    ok(/and the message waits in the queue of the new process\./.test(words) && /but the new process holds it active again\./.test(words) && !/runs now/.test(words), 'B-60a0 U5 (r14364 C4) through the REAL normalizer: «queued» and «goal-resumed» survive the facts the page words, and the page words them — no «runs now»', { words }); }
}

// ── G: a group hand-over's record after a rebuild ──
console.log('G — r13973 J10: a group hand-over\'s record draws as ONE peer card with the group\'s attribution after a rebuild');
{
  const NZ = require(path.join(REPO, 'src/normalizers.js'));
  const SRD = require(path.join(REPO, 'src/server/sent-record.js'));
  const CONV = 'd0d0d0d0-5555-4000-8000-000000000005';
  const REPORT = 'You were @mentioned — group messages (vibespace-msg):\n#### Group "Lane chat" (g-0123abcd) — 1 new since your last report\n- [12-19T07:35Z] Coordinator: please take the next lane';
  const at = Date.now();
  SRD.noteFor({ claudeSessionId: CONV }, { text: REPORT, kind: 'peer', at });   // the typed door's own row for a hand-over's frame (src/server/user-input.js)
  const rec = { type: 'user', uuid: 'u-handover-1', sessionId: CONV, timestamp: new Date(at + 500).toISOString(), promptSource: 'sdk', message: { role: 'user', content: REPORT } };
  const held = { fromName: 'Coordinator', text: 'please take the next lane', recorded: REPORT, kind: 'peer', group: { id: 'g-0123abcd', name: 'Lane chat', at, from: 'Coordinator', via: 'report' } };
  const rebuild = async (mod) => { const s = { backend: 'claude', claudeSessionId: CONV, _heldPeerCards: [held] }; await mod.rebuildHistory(s, 'j10', [rec], { fromStart: true }); return s._normalizer.messages.filter((m) => m.role === 'user'); };
  const users = await rebuild(NZ);
  const cards = users.filter((m) => m.originKind === 'peer-message');
  ok(users.length === 1 && cards.length === 1 && cards[0].peerGroup && cards[0].peerGroup.id === 'g-0123abcd' && !cards[0].typed, 'a group hand-over\'s record (its sent kind the peer\'s) is ONE card with the group\'s attribution after a rebuild — never the person\'s own bubble, never a second card', users.map((m) => ({ kind: m.originKind || null, typed: !!m.typed, group: m.peerGroup && m.peerGroup.id })));
  const MMSRC = read('src/message-manager.js');
  ok(MMSRC.includes("    : sentKind === 'peer' ? { originKind: 'peer-message' }\n") && MMSRC.includes("sentKind !== 'auto-resume' && sentKind !== 'peer'"), 'the release drew this record as the person\'s own bubble (no peer branch for a claude record\'s sent kind) — the change is THIS branch, named in the features kb and the line');
}

// ── E: the replaced handle's error listener ──
console.log('E — r13973 J5: the error listener of a handle a kill replaced never ends the wrapper');
{
  const guardFirst = (src) => { const a = src.indexOf("  child.on('error', (err) => {"); if (a < 0) return false; const rest = src.slice(a).split('\n').slice(1).map((l) => l.trim()).filter((l) => l && !l.startsWith('//')); return /^if \(jumpReplaced\.has\(me\)\) \{[^\n]*return; \}$/.test(rest[0] || ''); };
  ok(guardFirst(CWSRC), 'the listener\'s FIRST statement: a handle a kill replaced is said in the log and returns — never the wrapper\'s exit over the CLI that replaced it');
  ok(!guardFirst(CWSRC.replace(/\n    if \(jumpReplaced\.has\(me\)\) \{[^\n]*return; \}/, '')), 'RED CONTROL (the guard taken out, in a copy\'s text): the same reader is red');
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
