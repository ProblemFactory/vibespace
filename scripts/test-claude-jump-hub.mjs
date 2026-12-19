#!/usr/bin/env node
// B-60a0 U3 + its follow (主开发 r13948 / r13950 / r13973, lane card-door-in-chat): A MESSAGE THAT JUMPS THE QUEUE — the PURE and HUB legs
// of Claude's chat wrapper road. Gate row `test-claude-jump-hub`, fast, in-process (no process started). Each law with its RED (a mutant
// copy, scripts/mutant-copy.mjs):
//   P   r13950 (1): ONE PURE BUILDER WITH PARITY — the restart's list equals the builder's resume road flag for flag, its FOLDER the
//       folder the hub's own resume uses (r13973 J1), every start shape; J4 the mode the CLI last accepted wins over every start flag
//   H   the chat-jump rung: fence 7 (a terminal conversation adverts no level), fence 8 (nothing synchronous), (a) ONE frame, never the
//       inbox too; r13973 J6 ONE card a message (drawn when the frame is carried)
//   R   the reader (claude-stream-json noteJumpRecords): r13973 J2 a jump's stop is deliberate (the turn's wall signals leave with it,
//       the cost fold counts nothing of the made-up end), J9 the restart moves the hub's record of the CLI's identity, the call pinned
//       inside the parse loop; J8 the goal's clearing rides the sent record as the jump's
//   W   the page's words BY CODE equal the wrapper's English (the notice, its Claude branches, the lost line)
//   G   r13973 J10: a group hand-over's record now draws as ONE peer card with the group's attribution after a rebuild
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
const withTransport = (a) => { const out = a.slice(); for (const fl of CT.CHAT_TRANSPORT_ARGS) if (!out.includes(fl[0])) out.push(...fl); return out; };   // as the wrapper's start appends them

console.log('P — the restart\'s list and folder: ONE pure builder, equal to the builder\'s own resume road, every start shape');
{
  ok(typeof CT.claudeRestartArgs === 'function' && typeof CT.claudeRestartCwd === 'function' && AD.claudeRestartArgs === CT.claudeRestartArgs, 'claudeRestartArgs and claudeRestartCwd live in the claude harness\'s one spelling of its arguments (src/harnesses/claude-transport.js); the adapter exports THE SAME list function beside claudeForkArgs');
  const SHAPES = [];
  for (const mode of ['default', 'acceptEdits', 'plan', 'bypassPermissions', '']) for (const kind of ['new', 'resumed', 'forked', 'forked-at', 'new-worktree', 'forked-worktree']) {
    const base = { cwd: '/w', mode: 'chat', sessionName: 'n-' + kind, model: kind === 'resumed' ? '' : 'model-a', permissionMode: mode || undefined, effort: kind === 'forked' ? 'ultracode' : 'high', extraArgs: kind === 'new' ? ['--verbose', '--settings', '{"x":1}'] : [] };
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
      const restart2 = T.claudeRestartArgs(startArgs, X, { model: 'model-b', permissionMode: 'plan' });
      if (JSON.stringify(restart2) !== JSON.stringify(withTransport(hub2.args))) misses.push({ name: name + ' +relayed', restart: restart2, resume: withTransport(hub2.args) });
      // no word yet: a worktree start lives in a tree no word named — refused; any other start, where it was started
      const silent = T.claudeRestartCwd({ startArgs, announced: null, launch: '/w' });
      if (tree ? silent !== null : silent !== '/w') misses.push({ name: name + ' +silent', silent });
    }
    return misses;
  };
  const real = parity(AD);
  ok(real.length === 0 && SHAPES.length === 30, `PARITY: over ${SHAPES.length} start shapes (new, resumed, forked, forked at a message, new and forked in a worktree — each permission mode and none), the restart's list equals the builder's resume of that conversation flag for flag and its FOLDER the one the hub's own resume uses (r13973 J1), again with a model and a mode relayed; a worktree start with no named folder: none`, real.slice(0, 2));
  const ADSRC = read('src/adapters/claude-code.js');
  const gained = M.load('src/adapters/claude-code.js', editAnchor(ADSRC, "      args.push(CLAUDE_RESUME_FLAG, resumeId);", "      args.push(CLAUDE_RESUME_FLAG, resumeId); if (!options.fork) args.push('--resume-only-flag');", 'src/adapters/claude-code.js'), 'gains');
  const g = parity(gained);
  ok(g.length > 0 && g.every((m) => m.resume.includes('--resume-only-flag') && !m.restart.includes('--resume-only-flag')), 'RED CONTROL (the builder gains a flag on the resume road, in a copy): the parity leg is red on every shape whose start did not resume — the restart lacks it', g.length);
  const T1 = M.load(TRANSPORT, editAnchor(TSRC, "  if (typeof announced === 'string' && announced) return announced;\n", '', TRANSPORT), 'launch-folder');
  const f = parity(AD, T1);
  ok(f.length > 0 && f.some((m) => m.name.includes('worktree') && m.cwd !== m.hubCwd), 'RED CONTROL (the restart in the launch folder, in a copy): red on the worktree shapes — the conversation restarts outside its tree', f.length);
  // J4: THE MODE NEVER COMES BACK WIDER — every spelling of the mode flag, and the skip flag, give way to the mode the CLI accepted
  const wide = withTransport(new AD.ClaudeCodeAdapter({ supportsName: true }).buildSessionArgs({ cwd: '/w', mode: 'chat', permissionMode: 'bypassPermissions', extraArgs: ['--dangerously-skip-permissions', '--permission-mode=bypassPermissions'] }).args);
  const modes = (a) => a.filter((x) => x === '--permission-mode' || x.startsWith('--permission-mode='));
  const narrow = CT.claudeRestartArgs(wide, X, { permissionMode: 'default' });
  ok(modes(wide).length === 2 && wide.includes('--dangerously-skip-permissions') && modes(narrow).length === 1 && narrow[narrow.indexOf('--permission-mode') + 1] === 'default' && !narrow.includes('--dangerously-skip-permissions'), 'r13973 J4: a start that ran WIDE (bypass by two spellings and the skip flag), narrowed since and accepted: the restart runs in the narrowed mode — ONE mode flag, no skip flag', { wide: modes(wide), narrow: modes(narrow) });
  const stayWide = CT.claudeRestartArgs(wide, X, { permissionMode: 'bypassPermissions' });
  ok(stayWide.includes('--dangerously-skip-permissions') && modes(stayWide).length === 1, '…and a start that is still bypass keeps its skip flag (nothing narrower to keep)');
  const T2 = M.load(TRANSPORT, editAnchor(TSRC, "    if (n.permissionMode !== 'bypassPermissions') for (let i = out.length - 1; i >= 2; i--) if (out[i] === CLAUDE_SKIP_PERMISSIONS_FLAG) out.splice(i, 1);\n", '', TRANSPORT), 'skip-kept');
  ok(T2.claudeRestartArgs(wide, X, { permissionMode: 'default' }).includes('--dangerously-skip-permissions'), 'RED CONTROL (the skip flag kept, in a copy): the restart comes back WIDE — bypass, whatever the mode flag says');
  const T3 = M.load(TRANSPORT, editAnchor(TSRC, "    for (let i = out.length - 1; i >= 2; i--) {\n      if (out[i] === flag) out.splice(i, i + 1 < out.length ? 2 : 1);\n      else if (out[i].startsWith(flag + '=')) out.splice(i, 1);\n    }\n", '', TRANSPORT), 'first-only');
  ok(modes(T3.claudeRestartArgs(wide, X, { permissionMode: 'default' })).length > 1, 'RED CONTROL (only one spelling replaced, in a copy): a second mode flag (bypass) rides the restart beside the narrowed one');
  ok(!CT.claudeRestartArgs(['--model', 'model-x', '--verbose'], X, { model: 'default' }).includes('--model') && !CT.claudeRestartArgs(['--model=model-x'], X, { model: null }).some((x) => x.startsWith('--model')), 'a relayed model of the default (or none): the restart names no model — the CLI\'s default, as the hub\'s resume of a conversation with no pick');
  ok(CT.claudeRestartArgs(['--verbose'], 'not an id') === null && CT.claudeRestartArgs(['--verbose'], null) === null, 'no conversation id ⇒ no list (a new conversation\'s CLI that never said its id is never restarted on a guess)');
  ok(!/function claudeRestartArgs|function claudeRestartCwd/.test(CWSRC) && /\(\{ claudeRestartArgs: RA, claudeRestartCwd: RCWD \} = require\(path\.join\(__dirname, '\.\.', '\.\.', 'src', 'harnesses', 'claude-transport\.js'\)\)\)/.test(CWSRC), 'the wrapper types no flag surgery of its own: it calls the one builder (its list and its folder), no second spelling');
}

// ── H: the chat-jump rung ──
console.log('H — the chat-jump rung: a terminal conversation adverts no level; nothing synchronous; ONE frame; ONE card a message');
const D0 = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const LADDER = 'src/server/conversation-deliver.js';
const LSRC = read(LADDER);
let worlds = 0;
const B = 'b0b0b0b0-2222-4000-8000-000000000002';
/** the REAL ladder over one claude session (`mode`), its side file the caps given; `inbox` = its CLI inbox too */
function ladder({ DELIVER = D0, mode = 'chat', caps = { jumpLevels: ['now', 'kill'] }, inbox = true } = {}) {
  const dataDir = path.join(ROOT, 'l' + (++worlds));
  fs.mkdirSync(path.join(dataDir, 'session-buffers'), { recursive: true });
  const s = { claudeSessionId: B, name: 'beta', mode, backend: 'claude', cwd: '/tmp', _isStreaming: true, _turnStateSeen: true, _lastPtyDataAt: Date.now() };   // busy: a chat by its record, a terminal by its output
  const frames = [], posts = [], spends = [], releases = [], cards = [];
  s.pty = { write: (l) => frames.push(JSON.parse(String(l))) };
  if (caps) fs.writeFileSync(path.join(dataDir, 'session-buffers', 'w-beta.json'), JSON.stringify({ pid: process.pid, startedAt: Date.now(), mode, caps }));
  const deliver = DELIVER.create({
    dataDir, activeSessions: new Map([['w-beta', s]]), serverSetting: () => undefined,
    peerMsg: { findPeer: (cid) => (inbox && cid === B ? { name: cid, socketPath: '/dev/null' } : null), postToPeer: async (peer, text) => { posts.push({ cid: peer.name, text }); return { ok: true }; } },
    emitPeerCard: (cid, card) => { cards.push(card); },
    authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1' }, hold: { n: 1 } }),
    noteSpend: (c) => { spends.push(c); }, releaseSpend: (c) => { releases.push(c || {}); },
    getHosts: () => ({}), getConvIndex: () => ({ ownerHost: () => null }),
  });
  return { s, dataDir, deliver, frames, posts, spends, releases, cards };
}
const jumpTo = (L, level = 'now') => L.deliver.deliverToConversation(B, TEXT, { kind: 'peer', jump: level, jumpShared: true, fromName: FROM, jumpId: 'agent-groups:g-00000001:gm-1' });
{
  const t = ladder({ mode: 'terminal' });
  ok(t.deliver.jumpVerdict(B, 'now').ok === false && t.deliver.jumpVerdict(B, 'kill').code === 'jump-unserved', 'FENCE 7: a terminal Claude conversation adverts no level — «now» and «kill» unserved (even a side file naming levels is not a chat wrapper\'s)', t.deliver.jumpVerdict(B, 'now'));
  ok(!/jumpLevels/.test(read('data/bin/pty-wrapper.js')), 'FENCE 7: the terminal wrapper (data/bin/pty-wrapper.js) adverts no level at all');
  const DT = M.load(LADDER, editAnchor(LSRC, "        if (s.mode !== 'chat' || !s.pty || s.host) continue;   // B-60a0 U3 fence 7: a TERMINAL conversation has no chat wrapper — no level", "        if (!s.pty || s.host) continue;", LADDER), 'terminal');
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
  ok(atWrite === 0 && c1.cards.length === 1 && c1.cards[0].recorded === TEXT && c1.cards[0].fromName === FROM && c1.cards[0].kind === 'peer', 'r13973 J6: the jump\'s card is drawn when a turn CARRIES its frame — once, never at the write', c1.cards);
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
  ok(s1._turnWallSigs.length === 0 && Number(s1._stopAskedAt) > 0 && sp.calls.filter((c) => c[0] === 'end').length === 1 && !sp.calls.some((c) => c[0] === 'start' || c[0] === 'settle'), 'r13973 J2: the kill\'s made-up end is a DELIBERATE stop — the Stop stamp the hub reads, the turn\'s wall signals gone before the pool\'s turn end reads them; it ends a turn for the queued mirror and starts none, settles nothing', { sigs: s1._turnWallSigs, stop: s1._stopAskedAt, calls: sp.calls });
  const s2 = { claudeSessionId: B, _turnWallSigs: [{ at: 1 }] };
  NJ(s2, 'w', { type: 'result', subtype: 'error_during_execution', is_error: true, terminal_reason: 'aborted_streaming', webui_jump: { level: 'now' } }, spy().ref, { refreshPids: () => { } });
  const s3 = { claudeSessionId: B, _turnWallSigs: [{ at: 1 }] };
  NJ(s3, 'w', { type: 'result', subtype: 'success', is_error: false }, spy().ref, { refreshPids: () => { } });
  ok(s2._turnWallSigs.length === 0 && Number(s2._stopAskedAt) > 0 && s3._turnWallSigs.length === 1 && !s3._stopAskedAt, '…and so is a «now»\'s own interrupted result (the wrapper marks it); a turn that ended by itself keeps its wall signals (the pool reads them as before)');
  const NJR = M.load(CSJ, editAnchor(CSRC, "    session._turnWallSigs = []; session._turnWorkAfterSig = 0;\n", '', CSJ), 'walls-kept').noteJumpRecords;
  const s4 = { claudeSessionId: B, _turnWallSigs: [{ at: 1 }] };
  NJR(s4, 'w', made, spy().ref, { refreshPids: () => { } });
  ok(s4._turnWallSigs.length === 1, 'RED CONTROL (the wall signals kept, in a copy): the pool\'s turn end would read the killed turn as WALLED — its road arms a continue');
  const PE = read('src/server/usage-pool-engine.js');
  ok(PE.includes('  const sigs = session._turnWallSigs || [];') && PE.includes('  if (sigs.length && workAfter <= 1) {') && /if \(sigs\.length && workAfter <= 1\) \{\n[^\n]*\n\s*try \{ onWalledTurn\(session, sigs, closingLine\);/.test(PE), 'the pool\'s walled-turn road is taken ONLY on the turn\'s own wall signals (src/server/usage-pool-engine.js noteTurnEnd — a spend file this unit does not change): with none, a jump\'s stop arms nothing');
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
  const iCall = CSRC.indexOf('          noteJumpRecords(session, id, msg, deliverRef);'), iAck = CSRC.indexOf("if (msg.type === '_stdin_ack' || msg.type === '_stdin_nack')"), iEnd = CSRC.indexOf("if (msg.type === 'result') { try { noteTurnEnd?.(session, msg); } catch { } }");
  ok(CSRC.split('noteJumpRecords(session, id, msg, deliverRef);').length === 2 && iAck > 0 && iCall > iAck && iEnd > iCall, 'r13973 J9: the reader calls noteJumpRecords ONCE, inside the parse loop, after the wrapper\'s acks and BEFORE the pool\'s turn end (the wall signals leave first)', { iAck, iCall, iEnd });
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

// ── W: the page's words by code equal the wrapper's English ──
console.log('W — the page words each jump line by code exactly as the wrapper\'s English says it');
{
  const NW = await import(pathToFileURL(path.join(REPO, 'src/lib/notice-words.js')).href);
  const t = (k, p = {}) => String(k).replace(/\{(\w+)\}/g, (_, n) => (n in p ? p[n] : `{${n}}`));
  const fnText = (src, head) => { const a = src.indexOf(head); if (a < 0) return null; const i = src.indexOf('{', a + head.length - 1); let d = 0; for (let j = i; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) return src.slice(a, j + 1); } return null; };
  const lostA = CWSRC.indexOf('const JUMP_LOST = Object.freeze({'), lostFnA = CWSRC.indexOf('const jumpLostText = ');
  const body = `${fnText(CWSRC, 'function jumpNoticeText(j) {')}\n${CWSRC.slice(lostA, lostFnA)}\n${CWSRC.slice(lostFnA, CWSRC.indexOf('\n', lostFnA))}\nreturn { jumpNoticeText, jumpLostText };`;
  const WR = new Function(body)();   // eslint-disable-line no-new-func
  const cases = [{ level: 'now' }, { level: 'kill' }, { level: 'kill', noList: true }, { level: 'kill', back: ['goal'] }, { level: 'kill', back: ['add-dir'] }, { level: 'now', back: ['goal'] }, { level: 'kill', noList: true, back: ['goal', 'add-dir'] }].map((c) => ({ sender: FROM, cliName: 'Claude Code', ...c }));
  const miss = cases.filter((c) => NW.jumpNoticeWords(c, t) !== WR.jumpNoticeText(c));
  ok(lostA > 0 && lostFnA > lostA && miss.length === 0, `the notice: ${cases.length} cases (each level, no process list, what did not survive) — the page's words by code equal the wrapper's English`, miss.map((c) => [NW.jumpNoticeWords(c, t), WR.jumpNoticeText(c)]));
  const lost = ['bound', 'stop', 'removed', 'ended', 'goal'].map((code) => ({ level: 'now', sender: FROM, cliName: 'Claude Code', lost: code }));
  const lmiss = lost.filter((c) => NW.jumpNoticeWords(c, t) !== WR.jumpLostText(c));
  ok(lmiss.length === 0 && new Set(lost.map((c) => WR.jumpLostText(c))).size === 5, 'r13973 J6: the lost line — its five codes, each its own sentence, the page\'s words equal the wrapper\'s English', lmiss.map((c) => [NW.jumpNoticeWords(c, t), WR.jumpLostText(c)]));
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
