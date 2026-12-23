#!/usr/bin/env node
// test-dial-terminal-back — ⑦ and ⑧ of row B-fb3d (主开发 r16712 / r16717 / r16737, lane bl-paired-term; the parts before them: test-dial-terminal-hold,
// test-dial-terminal-owed): THE WAY BACK INTO A TERMINAL THAT STILL RUNS ON ITS PAIRED MACHINE, and that no start ends it. One process: the real page
// resume, the real create, ladder and look for a holder (src/server/dial-holds.js), over a stand-in machine whose one held program ends at a stop or at a
// writer's sweep.
//   ⑦ THE CARD: what the machine's snapshot names, the row, the card; a press attaches, starts nothing and names no account; gone meanwhile ⇒ refused by
//      name; the palette's Enter starts nothing beside a running program. RED: that Enter as it was; joined by a number alone; each refusal cut
//   ⑧ NO START OF ANY KIND ENDS A PROGRAM THAT LIVES AND WHOSE END NOBODY ASKED FOR: a chat of the same conversation, from every door (the history
//      window's Resume, a reply in For you, «Resume all», a wake), is refused by name with nothing swept and nothing started; none there, or an end a person
//      asked for ⇒ the sweep and the start as ever; a machine that does not answer ⇒ «not known», never «none». RED: the look cut ⇒ its sweep ends the
//      program. WHO PAYS after a way back: what that program runs with is not known, so a restart never claims it was the machine's own login
// FAST, in-process: every file in this suite's own folder; no child is started, nothing is signalled.
// Run: node scripts/test-dial-terminal-back.mjs
import './scratch.mjs';   // FIRST (§113): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { require, REPO, read, HOLD, M, ROOT, J } from './dial-terminal-hold-world.mjs';

const say = console.log.bind(console), cry = console.error.bind(console), { ok, report } = checker({ log: say, err: cry });   // bound here: the worlds below quiet the console
const DH = require(path.join(REPO, 'src/server/dial-holds.js'));

// ── ⑦ THE WAY BACK FROM THE CARD ─────────────────────────────────────────────────────────────────────────────────────────────────────
say('⑦ the card of a program that still runs there leads back into it');
{
  // 主开发 r16717, the whole of it in one process: what the machine's snapshot names → the row → the card → the person's press on the REAL page resume → its
  // frame on the REAL create and the REAL ladder → the REAL look for a holder, over a stand-in machine whose one held program ends at a stop or at a
  // writer's sweep. The two worlds lay a page's globals down and quiet the journal: after every part above, and this suite's lines are its own
  const { runWorld, quiet, until } = await import('./live-run-world.mjs'), { loadLifecycle, toasts, toastText, made } = await import('./layout-dup-world.mjs');
  const RP = await import('../src/lib/resume-pacer.js'), DF = require(path.join(REPO, 'src/discovery-facts.js')), W = runWorld('dial-way-back');
  const CONV = 'c0dec0de-0000-4000-8000-000000000007', LOCK = { pid: 77, sessionId: CONV, cwd: '/srv/u/atlas', startedAt: 1000, startTok: 'l7700' }, HELD = { sid: 'h-7', pid: 77, start: 'l7700', conv: '' };
  const piece = (file, head, end) => { const src = read(file), i = src.indexOf(head), j = src.indexOf(end, i); if (i < 0 || j < 0) throw new Error(`${file}: not in the source: ${head}`); return src.slice(i, j + end.length); };
  const listed = (snap, lib = DF) => lib.interpretDiscoveryLines(lib.synthesizeDiscoveryLines(snap), { hostId: 'dial-m1', hostName: 'desk', claimJsonls: lib.claimJsonls })[0] || {};

  // …THE FACT, FROM THE SNAPSHOT TO THE ROW
  const roll = '/home/u/.codex/sessions/2026/12/23/rollout-2026-12-23T10-00-00-019a0000-0000-7000-8000-000000000001.jsonl', CODEX = { codexRollouts: [{ path: roll, mtimeMs: 1000, size: 10 }], holds: [{ sid: 'h-9', pid: 78, start: 'l7800', conv: '019a0000-0000-7000-8000-000000000001' }] };
  const BYNUMBER = M.load('src/discovery-facts.js', anchored(anchored(read('src/discovery-facts.js'), 'heldByProc.set(`${Number(h.pid)} ${h.start}`, sid)', 'heldByProc.set(`${Number(h.pid)}`, sid)', 'bynumber'), 'heldByProc.get(`${Number(l.pid)} ${now}`)', 'heldByProc.get(`${Number(l.pid)}`)', 'bynumber'), 'bynumber');
  const row = listed({ locks: [LOCK], holds: [HELD] }), again = { locks: [LOCK], holds: [{ ...HELD, start: 'l1' }] };
  const not = [again, { locks: [LOCK], holds: [{ ...HELD, pid: 78 }] }, { locks: [LOCK], holds: [{ ...HELD, pid: 78, start: 'l7800', conv: CONV }] }, { locks: [LOCK], holds: [{ ...HELD, sid: 'h 7' }] }, { locks: [LOCK], holds: 'x' }, { locks: [LOCK] }].map((s) => listed(s));
  ok(row.heldSid === 'h-7' && row.status === 'remote-running' && !row.keeperSid && not.every((r) => r.status === 'remote-running' && r.sessionId === CONV && !('heldSid' in r)), 'a running conversation\'s row names its holder where its lock names that very process, by number AND start; another start, another number, a name that is none, an older agent that says nothing: no holder', { row, not });
  ok(listed({ ...CODEX, codexOpen: [roll] }).heldSid === 'h-9' && !('heldSid' in listed(CODEX)) && listed(CODEX).status === 'remote-stopped', 'a Codex conversation, which has no lock, by the id its program was started to resume, and only while its file is held open', [listed({ ...CODEX, codexOpen: [roll] }), listed(CODEX)]);
  ok(listed(again, BYNUMBER).heldSid === 'h-7', 'RED (joined by the number alone, a copy): a number used again names a holder whose program is another');
  // a lock's transcript can bear another id than the lock states (matched by its end): the holder is of the conversation the lock names, and the press asks for that one
  const jl = (id, tailIds) => ({ projDir: '-srv-u-atlas', file: id + '.jsonl', mtimeMs: 2e6, size: 10, headCwd: '/srv/u/atlas', tailIds }), OTHER = CONV.replace(/7$/, '8'), ANYLOCK = M.load('src/discovery-facts.js', anchored(read('src/discovery-facts.js'), '...(w.lock.sessionId === jid ? heldOf(w.lock) : {})', '...heldOf(w.lock)', 'anylock'), 'anylock');
  const same = listed({ locks: [LOCK], holds: [HELD], jsonls: [jl(CONV, [CONV])] }), moved = { locks: [LOCK], holds: [HELD], jsonls: [jl(OTHER, [CONV])] };
  ok(same.sessionId === CONV && same.heldSid === 'h-7' && listed(moved).sessionId === OTHER && !('heldSid' in listed(moved)) && listed(moved, ANYLOCK).heldSid === 'h-7', 'a row under another id than its lock states names no holder: the press would ask for a conversation that machine\'s look does not find, and read «no program runs». RED (a copy): it names one', { same, moved: listed(moved), red: listed(moved, ANYLOCK) });
  const onDial = new Function(`${piece('src/hosts.js', 'const heldOnDial = ', 'delete s.heldSid; };')} return heldOnDial;`)(), kept = [{ heldSid: 'h-7' }, null], bare = [{ heldSid: 'h-7' }, null]; onDial({ transport: 'dial' }, kept); onDial({}, bare);
  ok(kept[0].heldSid === 'h-7' && !('heldSid' in bare[0]) && read('src/hosts.js').split('heldOnDial(h, ').length === 3, 'only on a machine paired by its own link: the same machine listed over ssh names none, on both roads of the listing', { kept, bare });

  // …THE CARD
  const toCard = new Function(`return ({${piece('src/lib/sidebar-workbench.js', '    _remoteToCardSession(s) {', '\n    },\n')}})._remoteToCardSession;`)();
  const optsOf = new Function('wayBackOf', `${piece('src/lib/session-card.js', 'function agentOptsOf(s) {', '\n}\n')} return agentOptsOf;`)(RP.wayBackOf);
  const cmds = {}, menu = []; new Function('registerCommand', 'registerMenuItem', 'tr', 'backendFeatureCaps', 'copyText', 'showConfirmDialog', 'forkCannotBeMade', `${piece('src/lib/session-card.js', 'function registerSessionCardMenu() {', '\n}\n')} registerSessionCardMenu();`)((c) => { cmds[c.id] = c; }, (m) => menu.push(m), (x) => x, () => ({}), () => { }, async () => false, () => true);
  const card = toCard(row), dumb = toCard(not[5]), shows = (s) => ['session.resumeChat', 'session.resumeTerminal', 'session.terminate'].filter((id) => menu.some((m) => m.command === id && m.when({ s, agentOpts: optsOf(s) }))).map((id) => id.slice(8)).join(' ');
  ok(card.status === 'external' && !card.keeperSid && shows(card) === 'resumeTerminal terminate' && shows(dumb) === 'terminate' && shows({ ...card, status: 'stopped' }) === 'resumeChat resumeTerminal', 'its card stays one of a running program, with its Terminate, and gains «Resume in Terminal», never «Resume in Chat»; with nothing said of a holder it is as before', [card.status, shows(card), shows(dumb)]);

  // …THE MACHINE, THE HUB AND THE PAGE
  let hubs = 0;
  const MACHINES = { 'dial-m1': { id: 'dial-m1', name: 'desk', transport: 'dial', deviceId: 'dev/1' }, 'ssh-1': { id: 'ssh-1', name: 'box', transport: 'ssh' }, 'dial-m2': { id: 'dial-m2', name: 'dial-m2', transport: 'dial', deviceId: 'dev/1' } };
  /** a hub, and the paired machine behind it: `n.runs` = its held program runs; `n.ended` = what ended it; `start(frame)` = the real create's answer to a page's frame.
   *  `signedIn: false`: no accounts store, as where the default account stays behind (any other start of a paired machine is then admitted) */
  const hub = ({ lib, runs = true, signedIn = true, found = 'LIVE h-7 77', mute = false, dh = DH } = {}) => {
    const active = new Map(), rootDir = path.join(ROOT, `back-${++hubs}`), n = { runs, asked: [], ended: [], anew: 0, metas: [] };
    const over = (by) => { const was = n.runs; if (was) { n.runs = false; n.ended.push(by); } return was; };
    const dm = { helloInfo: () => ({}), refusalOf: async () => null, runCmd: async (cmd, args) => {
      const text = String(args[1]), what = text === HOLD._texts.FIND ? 'find' : text === HOLD._texts.STOP ? 'stop' : text.includes('SWEPT:') ? 'sweep' : 'other'; n.asked.push(what);
      return { stdout: what === 'find' ? (mute ? 'VS-HOLD-FIN' : `${n.runs ? `VS-HOLD-FIND ${found}\n` : ''}VS-HOLD-FIND END\n`) : what === 'stop' ? `VS-HOLD-STOP ${over('stop') ? 'ENDED' : 'NONE'}\n` : what === 'sweep' && over('sweep') ? 'SWEPT:77\n' : '' };
    } };
    const hosts = { held: () => false, get: (id) => { if (!MACHINES[id]) throw new Error('no such machine'); return MACHINES[id]; }, findByDeviceId: (d) => (d === 'dev/1' ? MACHINES['dial-m1'] : null), addDialInHook() { }, onRemoved() { }, whenRead() { }, namedByCopy: () => false, dialOnline: () => true,
      deviceBounded: async () => dm, device: async () => dm, connectedDevice: () => dm, homeDir: async () => '/home/u', _hostShell: async () => '__VS_DIR_OK__', findKeeperFor: async () => null, conversationOwner: () => null, invalidateDiscovery: () => { n.anew++; }, askDtach() { }, accountsStatus: async () => ({}), backendStatus: async () => ({}) };
    const holds = dh.create({ rootDir, hosts, activeSessions: active, bridge: null, retryMs: 1e6, log() { } });
    const C = W.creator(active, lib, { hosts, integrationEnabled: () => false, writeSessionMeta: (name, m) => { n.metas.push(JSON.parse(J(m))); return Promise.resolve(true); }, dialBridge: { ensure: async () => 4700, holds }, agentdRemote: { lockedWhy: () => null, agentdDir: path.join(rootDir, 'agentd'), attachBundle: '/a/attach.js' }, ...(signedIn ? {} : { accounts: null }) });
    const start = async (frame) => {
      const sent = [], was = new Set(active.keys()), sp = await quiet(() => C.handle({ readyState: 1, send: (m) => sent.push(JSON.parse(m)) }, JSON.parse(J(frame)))), at = sp ? sp.args.indexOf('--config') : -1;
      return { frame, no: sent.find((m) => m.type === 'error') || null, id: ([...active].find(([k]) => !was.has(k)) || [])[0] || null, session: ([...active].find(([k]) => !was.has(k)) || [])[1] || null, cfg: at < 0 ? null : JSON.parse(fs.readFileSync(sp.args[at + 1], 'utf8')) };
    };
    return { n, active, start, holds, handle: C.handle, owed: () => { try { return fs.readdirSync(path.join(rootDir, 'data/agentd/hold-owed')); } catch { return []; } } };
  };
  const PAGE = 'src/lib/session-lifecycle.js', load = (src) => loadLifecycle(src, { real: ['../resume-continuity.js', '../model-providers.js', './stopped-why.js', './resume-pacer.js'] }), install = await load();
  /** one act of a person on one row: `press(app, row)` over the page's own resume → { frames, asked: how often a resume was called, said, opened } */
  const act = async (s, press, { inst = install, cfg = { account: 'sub-b2' }, list = null } = {}) => {
    const from = made.length, opened = [], P = W.page(inst, W.wsDoor(new Map()), [s], { cfg, sidebar: { _remoteHostState: (id) => (list && id === 'dial-m1' ? { sessions: list } : null) }, app: { attachSession: (id) => { opened.push('live ' + id); }, attachTmuxSession: (id) => { opened.push('tmux ' + id); } } }), real = P.app.resumeSession; let asked = 0;
    P.app.resumeSession = (...a) => { asked++; return real(...a); };
    await quiet(() => press(P.app, s)); if (asked) await until(() => P.creates.length > 0);
    return { frames: P.creates, asked, said: toasts(from).map(toastText), opened };
  };
  const enter = (lib) => (app, s) => lib.enterRow(app, s, 'Atlas'), pressed = (app, s) => cmds['session.resumeTerminal'].run({ app, s, state: { getSessionConfig: () => ({ account: 'sub-b2' }) }, customName: '', agentOpts: optsOf(s) });
  const went = async (H, p) => (p.frames.length === 1 ? H.start(p.frames[0]) : { frame: null, no: null, session: null, cfg: null });
  const isBack = (H, r) => !!r.cfg && J(r.cfg.pty) === J(r.cfg.again) && r.cfg.pty.args[1] === HOLD._texts.AGAIN && r.cfg.hold.sid === 'h-7' && r.cfg.hold.kept === true && !!r.session && r.session.keeperSid === 'h-7' && r.session._startedByKey === null && r.session._accountId === null && H.n.runs && J(H.n.asked) === '["find"]';
  const isFrame = (f) => !!f && f.heldSid === 'h-7' && f.mode === 'terminal' && f.hostId === 'dial-m1' && f.resume === true && f.resumeId === CONV && !('accountId' in f);

  // …THE PRESS, on the palette and on the card: it attaches, whatever account is saved with the conversation or is this hub's default
  const H1 = hub(), H2 = hub(), e1 = await act(card, enter(RP)), r1 = await went(H1, e1), c1 = await act(card, pressed), r2 = await went(H2, c1);
  ok(isFrame(r1.frame) && isBack(H1, r1) && !e1.said.length, 'ENTER on its row in the palette goes back into the program: the frame names its holder and no account, the start line is not sent, nothing is swept or stopped, and who started it is not claimed', { r1, n: H1.n, said: e1.said });
  ok(isFrame(r2.frame) && isBack(H2, r2), '«Resume in Terminal» on its card, an account saved with the conversation: the same', { r2, n: H2.n });
  const NAMED = await load(anchored(read(PAGE), '...(heldSid ? { heldSid, accountId: undefined } : {}),', 'heldSid,', 'named')), WSC = read('src/ws-create.js');
  const CHOSEN = M.load('src/ws-create.js', anchored(WSC, 'if (!data.heldSid && harness && harness.creds', 'if (harness && harness.creds', 'chosen'), 'chosen');
  const H3 = hub(), H4 = hub({ lib: CHOSEN }), r3 = await went(H3, await act(card, pressed, { inst: NAMED })), r4 = await went(H4, e1);
  ok(!!r3.frame && r3.frame.accountId === 'sub-b2' && isBack(H3, r3) && !!r4.no && !r4.cfg, 'RED, each a copy: the page names the saved account (the hub takes it off all the same); the hub chooses one for it ⇒ the way back is refused for an account that machine cannot use', { frame: r3.frame, no: r3.no, r4 });
  const H5 = hub(); await H5.holds.owe('h-7', 'dev/1', 'x', { by: 'human:local' }); const owedWas = H5.owed().length, r5 = await went(H5, e1);
  ok(owedWas === 1 && isBack(H5, r5) && !H5.owed().length, 'an end that was owed to it is let go: a person is back in it', { owedWas, r5, n: H5.n, owed: H5.owed() });

  // …ENTER NEVER ENDS A RUNNING PROGRAM (r16717): with nothing said of a holder it says so and starts nothing
  const e2 = await act(dumb, enter(RP)), mine = await act({ ...card, host: null, hostName: null, heldSid: undefined }, enter(RP)), pane = await act({ ...card, status: 'tmux', heldSid: undefined, tmuxTarget: 'a:1' }, enter(RP)), live = await act({ ...card, webuiId: 'sess-1', heldSid: undefined }, enter(RP)), over = await act({ ...card, status: 'stopped', heldSid: undefined, keeperSid: 'k-1' }, enter(RP));
  ok(!e2.asked && !e2.frames.length && J(e2.said) === J(['“Atlas” runs on desk, as VibeSpace last read it. Nothing was started.']), 'ENTER where that machine did not say who holds it (an older agent): it is said that the conversation runs there, and nothing starts', e2);
  ok(!mine.asked && mine.said.length === 1 && !pane.asked && J(pane.opened) === '["tmux a:1"]' && !live.asked && J(live.opened) === '["live sess-1"]' && over.frames.length === 1 && over.frames[0].mode === 'chat' && over.frames[0].keeperSid === 'k-1' && !('heldSid' in over.frames[0]), 'the other rows: one that runs in another terminal here is said, a tmux pane and a live window are opened, a stopped one is resumed as ever', { mine, pane, live, over });
  const PACER = read('src/lib/resume-pacer.js'), TODAY = await import(pathToFileURL(M.write('src/lib/resume-pacer.js', anchored(anchored(PACER, ', heldSid = wayBackOf(s);', ', heldSid = null;', 'today'), "if ((s.status === 'external' || s.status === 'tmux') && !heldSid) {", 'if (false) {', 'today'), 'today')).href);
  const LADDER = (tag, from, to, more = null) => { const dial = M.write('src/spawn/dial.js', anchored(read('src/spawn/dial.js'), from, to, tag), tag), index = M.write('src/spawn/index.js', anchored(read('src/spawn/index.js'), "require('./dial')", `require(${J(dial)})`, tag), tag), wsc = anchored(WSC, "require('./spawn')", `require(${J(index)})`, tag); return M.load('src/ws-create.js', more ? anchored(wsc, ...more, tag) : wsc, tag); };
  const LOOK = ['if (!dialKeeperSid && data.resume && data.resumeId && !data.fork && dialBridge?.holds &&', 'if (false &&'], LOOKLESS = LADDER('chatlookless', ...LOOK);   // the chat road before r16737: its sweep, and no look first
  const H6 = hub({ signedIn: false, lib: LOOKLESS }), H7 = hub({ signedIn: false, lib: LOOKLESS }), r6 = await went(H6, await act(card, enter(TODAY), { cfg: {} })), r7 = await went(H7, await act(dumb, enter(TODAY), { cfg: {} }));
  ok([[H6, r6], [H7, r7]].every(([H, r]) => !!r.frame && r.frame.mode === 'chat' && !r.frame.heldSid && J(H.n.ended) === '["sweep"]' && !!r.cfg && !!r.cfg.spawn), 'RED, the palette\'s Enter before this, on the chat road before this (copies), with the fact and without it: a chat is started, and its writer sweep ENDS THE PROGRAM that runs there', { r6, n6: H6.n, r7, n7: H7.n });

  // …A PROGRAM THAT WENT MEANWHILE, AND A FRAME THAT IS NO WAY BACK: refused by name, nothing starts
  const H8 = hub({ runs: false }), H9 = hub({ runs: false, lib: LADDER('goneblind', 'if (back && !heldSid) {', 'if (false) {') }), r8 = await went(H8, e1), r9 = await went(H9, e1), gone = (r) => !!r.no && r.no.code === 'held-gone' && !r.cfg && !r.session;
  ok(gone(r8) && r8.no.message === 'No program on desk runs this conversation any more; nothing was started. Resume it again to start it.' && r8.no.i18n.params.machine === 'desk' && ['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).split(`\n  ${J(r8.no.i18n.key)}:`).length === 2) && J(H8.n.asked) === '["find"]' && H8.n.anew === 1, 'its program went meanwhile: refused by name in three languages, nothing is started or swept, and that machine\'s cards are read anew', { r8, n: H8.n });
  ok(!!r9.cfg && r9.cfg.hold.kept === false && r9.cfg.pty.args[1] === HOLD._texts.LAUNCH, 'RED (the refusal cut, a copy): a press that only leads back starts a program', { r9, n: H9.n });
  const f = r1.frame || {}, odd = { chat: { ...f, mode: 'chat' }, ssh: { ...f, hostId: 'ssh-1' }, word: { ...f, heldSid: 'h 7;x' }, empty: { ...f, heldSid: '' }, plain: { ...f, resume: false, resumeId: undefined }, fork: { ...f, fork: true } }, oddly = {};
  for (const k of Object.keys(odd)) { const H = hub({ signedIn: false }), r = await H.start(odd[k]); oddly[k] = { gone: gone(r), asked: H.n.asked.length, runs: H.n.runs, no: r.no }; }
  const HA = hub({ signedIn: false, lib: LADDER('oddtaken', ...LOOK, ['if (!way.sid) {', 'if (false) {']) }), ra = await HA.start(odd.chat);
  ok(Object.values(oddly).every((o) => o.gone && !o.asked && o.runs), 'a frame that names a holder and is no way back (a chat, an ssh machine, a name that is none, no conversation, a fork) is refused, never taken for a plain start', oddly);
  ok(J(HA.n.ended) === '["sweep"]' && !!ra.cfg, 'RED (that refusal cut, and the chat\'s own look with it, copies): the chat is started, and its sweep ends the program', { ra, n: HA.n });

  // ── ⑧ NO START ENDS A PROGRAM THAT LIVES ─────────────────────────────────────────────────────────────────────────────────────────────
  say('⑧ no start of any kind ends a program that lives and whose end nobody asked for');
  // 主开发 r16737. THE HUB'S VERDICT IS THE FENCE: a chat of that conversation, by the REAL create, whoever asks for it. Counted: what that machine was asked, what
  // ended the program there, and what was started
  const chat = { ...f, mode: 'chat', heldSid: undefined }, HSRC = read('src/server/dial-holds.js');
  const did = (H, r) => J({ code: (r.no && r.no.code) || null, started: r.cfg ? 1 : 0, window: !!r.session, asked: H.n.asked.filter((x) => x !== 'other').join(), ended: H.n.ended.join(), runs: H.n.runs });
  const was = (code, started, asked, ended, runs) => J({ code, started, window: !!started, asked, ended, runs });
  const ask = async (o = {}, frame = chat, owed = false) => { const H = hub({ signedIn: false, ...o }); if (owed) await H.holds.owe('h-7', 'dev/1', 'x', { by: 'human:local' }); const r = await H.start(frame); return { H, r, did: did(H, r) }; };
  const c0 = await ask(), c1None = await ask({ runs: false }), c2Owed = await ask({}, chat, true), c3Lost = await ask({ found: 'LOST h-7 77' }), c4Mute = await ask({ mute: true }), c5Fork = await ask({}, { ...chat, fork: true });
  const RUNS = 'This conversation still runs in a terminal on desk, so nothing was started. Go back into it with “Resume in Terminal” on its card, or terminate it there first.';
  ok(c0.did === was('held-running', 0, 'find', '', true) && c0.r.no.message === RUNS, 'A CHAT BESIDE THE TERMINAL THAT STILL RUNS THERE is refused by name: that machine is asked once, nothing is swept, nothing is started, the program runs on', { did: c0.did, no: c0.r.no });
  ok(c1None.did === was(null, 1, 'find,sweep', '', false) && c2Owed.did === was(null, 1, 'find,sweep', 'sweep', false), 'THE CONTROL: with no holder there the sweep and the start are as ever; one whose end a person asked for is the sweep\'s, as before', { none: c1None.did, owed: c2Owed.did });
  ok(c3Lost.did === was('resume-writer-unproven', 0, 'find', '', true) && /pid 77 on desk/.test(c3Lost.r.no.message) && c4Mute.did === was('keeper-probe-failed', 0, 'find', '', true), 'one that lives and that no window can reach is named by its number, never swept; a machine that does not answer is «not known», never «nothing runs»: nothing swept, nothing started', { lost: c3Lost.did, mute: c4Mute.did });
  ok(c5Fork.r.no === null && c5Fork.H.n.runs && !c5Fork.H.n.asked.includes('find') && c5Fork.did === was(null, 1, '', '', true), 'a fork only reads its parent: not asked, not refused, and the program runs on', c5Fork.did);
  const redLook = await ask({ lib: LOOKLESS }), redOwed = await ask({ dh: M.load('src/server/dial-holds.js', anchored(HSRC, 'const sid = r.live.find((x) => !over(x)), lost =', 'const sid = r.live[0], lost =', 'lookowed'), 'lookowed') }, chat, true), redLost = await ask({ found: 'LOST h-7 77', dh: M.load('src/server/dial-holds.js', anchored(HSRC, 'lost ? mayWrite(lost) : {}; }', '{}; }', 'looklost'), 'looklost') });
  ok(redLook.did === was(null, 1, 'sweep', 'sweep', false), 'RED (the look taken out, a copy: the road before): the chat is started and its sweep ENDS the program nobody asked to end', redLook.did);
  ok(redOwed.did === was('held-running', 0, 'find', '', true) && redLost.did === was(null, 1, 'find,sweep', 'sweep', false), 'RED, each a copy: an owed end not read ⇒ after a Terminate no chat can start until that machine is asked again; a program no window can reach not read ⇒ swept', { owed: redOwed.did, lost: redLost.did });
  const plain = await ask({}, { ...chat, hostId: 'dial-m2' }), words = [c0.r.no, plain.r.no].map((m) => (m && m.i18n) || { key: '-', params: {} });
  ok(plain.r.no && plain.r.no.code === 'held-running' && / on another machine, so nothing was started\./.test(plain.r.no.message) && !/dial-m2/.test(J(plain.r.no)) && words[0].params.machine === 'desk' && words.every((w) => ['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).split(`\n  ${J(w.key)}: "`).length === 2)), 'a machine nobody named is «another machine», never an id; both sentences stand in the three languages', { no: plain.r.no, words });

  // THE PAGE'S WAY BACK IS THE COMFORT: every door that resumes this conversation goes back into the terminal while that machine's list names its holder
  const old = { ...card, status: 'stopped', heldSid: undefined }, history = (more = {}) => (app) => app.resumeSession(CONV, '/srv/u/atlas', 'Atlas', { mode: 'chat', backend: 'claude', backendSessionId: CONV, hostId: 'dial-m1', ...more });
  const NOWAY = await load(anchored(read(PAGE), 'if (!heldSid && !excludeWebuiId && hostId) heldSid = wayBackOn(', 'if (false) heldSid = wayBackOn(', 'noway'));
  const HB = [hub(), hub()], b1 = await went(HB[0], await act(old, history({ accountId: 'sub-b2' }), { list: [row] })), b2 = await went(HB[1], await act(old, history({ mode: undefined, stay: true, bulk: true }), { list: [row] }));
  ok(isFrame(b1.frame) && isBack(HB[0], b1) && isFrame(b2.frame) && isBack(HB[1], b2), 'the history window\'s Resume, an account picked beside it, and «Resume all»: each goes back into the program, by the list this page has of that machine; the mode and the account it names are a start\'s', { b1, b2 });
  const older = await act(old, history(), { list: [not[5]], cfg: {} }), blind = await act(old, history(), { inst: NOWAY, list: [row], cfg: {} }), own = await act(old, history({ excludeWebuiId: 'sess-9' }), { list: [row], cfg: {} });
  const HC = [hub({ signedIn: false }), hub({ signedIn: false })], c6 = await went(HC[0], older), c7 = await went(HC[1], blind);
  ok([c6, c7].every((r) => !!r.frame && r.frame.mode === 'chat' && !('heldSid' in r.frame)) && did(HC[0], c6) === c0.did && did(HC[1], c7) === c0.did, 'where that list names no holder (an older agent, a list not read yet), and RED (the page\'s way back cut, a copy): the hub refuses the chat by name all the same, and nothing ends', { older: c6, blind: c7 });
  ok(own.frames.length === 1 && !('heldSid' in own.frames[0]) && own.frames[0].restartOf.run === 'sess-9', 'a restart, which ended its own run first, starts anew and is not led back', own.frames);
  const verdict = new Function('wayBackOn', 'backendFeatureCaps', 'billingRow', 'resumeAccountVerdict', 'resumeAccountOf', 'accountBound', 'keptAccountOf', `return ({\n${piece(PAGE, '  _resumeAccountVerdict({ backend', '\n  },\n')}})._resumeAccountVerdict;`)(RP.wayBackOn, () => ({ accounts: true }), () => ({}), () => ({ ok: false, why: 'judged' }), () => '', () => false, () => null);
  const judged = (list) => verdict.call({ sidebar: { _remoteHostState: () => ({ sessions: list }), getSessionConfig: () => ({}) }, _accounts: { accounts: [{ id: 'sub-b2' }] } }, { backend: 'claude', backendSessionId: CONV, hostId: 'dial-m1' }).ok;
  ok(judged([row]) === true && judged([not[5]]) === false && judged([]) === false, 'the Resume bar asks nothing about an account for a way back, which bills none; any other resume is judged as ever', [judged([row]), judged([not[5]]), judged([])]);

  // A REPLY IN FOR YOU, A WAKE, AN AUTOMATION, A POOL: all of them by the one reopen, here the real one over the real create
  const IR = require(path.join(REPO, 'src/server/inbox-reopen.js')), OPS = require(path.join(REPO, 'src/server/conversation-ops.js'));
  const reopen = async (o = {}) => { const H = hub({ signedIn: false, ...o }), ops = OPS.forDeps({ handleCreate: H.handle, activeSessions: H.active }); const R = IR.create({ getOpenConversation: () => (spec, by, x) => ops.openConversation(spec, by, x), activeSessions: H.active, discover: async () => ({ cwd: '/srv/u/atlas', name: 'Atlas', host: 'dial-m1' }), keptOf: async () => null, log() { } });
    const a = await quiet(() => R.reopen({ id: 'td-1', sessionKey: `claude:${CONV}`, cwd: '/srv/u/atlas', hostId: 'dial-m1', text: 'Ship it?' }, { by: 'human:local' })); return { a, asked: H.n.asked.filter((x) => x !== 'other').join(), ended: H.n.ended.join(), runs: H.n.runs, live: H.active.size }; };
  const o1 = await reopen(), o2 = await reopen({ runs: false }), o3 = await reopen({ lib: LOOKLESS });
  ok(o1.a.ok === false && o1.a.code === 'held-running' && o1.a.why === RUNS && o1.a.i18n.key === words[0].key && o1.asked === 'find' && !o1.ended && o1.runs && o1.live === 0, 'THE REOPEN that a reply, a wake, an automation and a pool\'s restart go through: refused by that name, its code and its sentence handed on, nothing started and nothing ended', o1);
  ok(o2.a.ok === true && o2.live === 1 && o2.asked === 'find,sweep' && o3.a.ok === true && o3.ended === 'sweep' && !o3.runs, 'the control: with no holder it reopens as ever. RED (the look taken out, a copy): the reply goes to a new chat, and the terminal\'s program was ended for it', { o2, o3 });
  const WG = await import('../src/lib/wake-grant-rows.js'), waits = 'it still runs in a terminal on its machine — the words wait until somebody goes back into it';
  ok(WG.refusalWords('held-running') === waits && WG.refusalWords(null) !== waits && ['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).split(`\n  ${J(waits)}: "`).length === 2), 'the row of what waits for that conversation says why no wake resumed it, in the three languages', WG.refusalWords('held-running'));

  // WHO PAYS AFTER A WAY BACK: nobody has read what that program runs with. Its record says so, and a restart never takes «no account on record» for that machine's own login
  const CLAIMED = LADDER('claimed', ' session._valuesNotKnown = true;', ''), RC = require(path.join(REPO, 'src/resume-continuity.js'));
  const pays = async (lib) => { const H = hub({ lib }), r = await H.start(e1.frames[0]), s = r.session || {}, known = OPS.runOf(H.active, r.id); OPS.noteRun(H.active, r.id, s); H.active.delete(r.id); H.n.runs = false;
    const again = await H.start({ ...f, heldSid: undefined, accountId: 'sub-b2', restartOf: { run: r.id, states: [] } }); return { back: !!r.cfg, account: s._accountId, known: !!known, meta: H.n.metas.some((m) => m.valuesNotKnown === true), again: { started: !!again.cfg, account: again.session ? again.session._accountId : 'none', no: again.no && (again.no.code || again.no.message) } }; };
  const w1 = await pays(), w2 = await pays(CLAIMED);
  ok(w1.back && w1.account === null && !w1.known && w1.meta && !w1.again.started && !!w1.again.no, 'WHO PAYS: the window that went back names no account and says, in its record too, that nobody knows; its restart goes by the account that is saved (one that machine cannot use is refused by name), never on that machine\'s own login', w1);
  ok(w2.back && w2.known && !w2.meta && w2.again.started && w2.again.account === null, 'RED (that word not written, a copy): the restart takes the blank for the machine\'s own login and starts there, on an account nobody chose', w2);
  const keptRun = (more) => RC.keptRunValues({ webuiSessionId: 'sess-1-5', createdAt: 5, backend: 'claude', claudeSessionId: CONV, permissionMode: 'default', accountId: null, ...more }, { id: 'sess-1-5', at: 5 }).run;
  ok(keptRun({ valuesNotKnown: true }) === null && (keptRun({}) || {}).accountId === null && read('src/server/boot-restore.js').includes('_valuesNotKnown: meta.valuesNotKnown === true,') && read('src/server/session-stdout.js').includes('valuesNotKnown: s._valuesNotKnown || undefined,'), 'the same after this hub restarted: its record keeps the word, the window that comes back has it, and a restart that reads the record alone does not claim more', [keptRun({ valuesNotKnown: true }), keptRun({})]);
}

report();
