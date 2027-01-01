#!/usr/bin/env node
// THE PERMISSION MODE GOES BY A ROAD THAT KNOWS WHETHER IT ARRIVED (row B-54e3's follow, 主开发 r15374): section ⑨ of test-press-road, word for word
// (lane bl-jobs 2026-12-23: the two in one suite read 8969 ms ALONE and quiet, near the quick tier's ten seconds). The scenes drive
// src/server/press-road.js with the real parts of scripts/lib/bridge-world.mjs; the page's half is its own pick, badge and handler.
// Beside messages that wait: test-press-mode-behind, test-press-mode-late.
//   · the last press wins; not delivered ⇒ the badge back, said, no restart offered; two picks under bypass, the last of them lost
//   · on a Codex and an ACP conversation it is the person's pick once its line went and the wrapper's record names it, each press by its own note, never
//     one that was lost; the page hears each confirmation, so a later loss turns its badge back to the mode that runs (主开发 r15727, r15748)
//   · an ACP agent that refuses a mode: the badge of every window goes back, the window that pressed says it, no restart is offered (主开发 r15891)
// RED CONTROLS: copies of the product with ONE edit. PURE of processes (scripts/lib/bridge-world.mjs).
import { anchored } from './scratch.mjs';
import path from 'node:path';
import { checker } from './lib/check.mjs';
import { REPO, require, read, sleep, until, giveConsoleBack, spawned, PRESS, CODEX_STREAM, ACP_STREAM, REAL, copyOf, inTurn, askOf, cut } from './lib/bridge-world.mjs';

const { ok, report } = checker();

console.log('— ⑨ the permission mode —');
{
  const acks = (w) => w.frames.filter((f) => f.type === 'permission-mode-ack').map((f) => [f.ok, f.undelivered === true, f.mode].join(' ')).join();
  const w = inTurn(REAL), b = w.deaf(), mode = (v, m) => REAL.PR.pressMode(v.s, v.id, REAL.adapter, m);
  mode(w, 'plan'); w.stop(); mode(w, 'default'); const noted = [...w.s._pendingModeReqs.values()].map((x) => x.mode).join(); b.connect();
  ok(noted === 'default' && w.lines() === 'interrupt,set_permission_mode default', 'two modes picked while the bridge is dead: the last one goes, beside the Stop', { noted, lines: w.lines() }); w.done();
  const l = inTurn(REAL, { acks: null, mode: 'default' }); await sleep(2); mode(l, 'bypassPermissions'); await until(() => spawned.length > 0, 1500); spawned[0].connect(); await until(() => acks(l) !== '', 2500);
  ok(l.lines() === 'set_permission_mode bypassPermissions,set_permission_mode bypassPermissions' && acks(l) === 'false true bypassPermissions' && l.s._pendingModeReqs.size === 0 && l.s._permissionMode === 'default', 'not read, twice: said as not delivered, no press is left noted, the mode is what it was', { lines: l.lines(), acks: acks(l) }); l.done();
  // two picks under bypass on a bridge that died after the first was written: neither was answered
  const refuses = (K, v) => K.D.judge(v.s, askOf('R1', 'T1')) === null;   // the hub's own allowing, asked as its door asks it
  const older = async (K) => {
    const v = inTurn(K, { acks: null, mode: 'bypassPermissions' }); await sleep(2);
    for (const m of ['default', 'plan']) K.PR.pressMode(v.s, v.id, K.adapter, m);
    const x = { noted: v.s._pendingModeReqs.size, off: refuses(K, v) }; await until(() => acks(v) !== '', 2500); Object.assign(x, { acks: acks(v), left: v.s._pendingModeReqs.size, still: refuses(K, v) }); v.done(); return x;
  };
  const o1 = await older(REAL), ro = await older(copyOf('its-own-note-alone', { [PRESS]: [['for (const rid of [...pend.keys()]) { pend.delete(rid); if (rid === id) break; }', 'pend.delete(id);']] }));
  ok(o1.noted === 2 && o1.off === true && o1.acks === 'false true plan' && o1.left === 0 && o1.still === false, 'the last of two is lost: the older one\'s note goes with it, the badge and the hub\'s own allowing under bypass are back together', o1);
  ok(ro.left === 1 && ro.still === true, 'RED (its own note alone): the badge says bypass and the hub goes on refusing to allow', ro);
  const VIEW = read('src/lib/chat-view.js');
  // 主开发 r15727 / r15748: Codex and an ACP agent answer with no id of the ask. Their wrapper's record that names the mode makes it the person's pick,
  // kept with the conversation (src/stated-picks.js), when that press went. The readers and the picks' writer are the product's own, the store is the
  // suite's; the page's half is its own pick, badge and handler. Scenes of different copies run side by side: none looks at what another opened
  const handler = (src, say) => new Function('t', 'showToast', 'showConfirmDialog', `return ({ ${cut(src, '  async _onPermissionModeAck({', '\n  /** Kill + resume with the mode')} });`)((x) => x, say, async () => { say('RESTART?'); return false; });
  const OPS = require(path.join(REPO, 'src/server/conversation-ops.js')), BAR = read('src/lib/chat-status-bar.js'), kept = {}; let nth = 0;
  OPS.provide({ getSessionKey: (s) => s.backendSessionId, savePicks: (rows) => { for (const r of rows) (kept[r.key] ||= []).push(r.config.permission); return rows.length; } });
  const NAMES = { codex: (cid, m) => ({ type: 'wrapper_meta', payload: { threadId: cid, permissionMode: m } }), opencode: (cid, m) => ({ type: 'acp', kind: 'config', ts: Date.now(), mode: m }) };
  const refusal = (m) => `Mode "${m}" was rejected by the agent: not here`;   // data/bin/acp-wrapper.js applyMode's words
  const noId = (K, backend = 'codex') => {
    const v = inTurn(K, { backend, acks: 'plain' }), cid = v.s.backendSessionId = `thread-${++nth}`, adapter = backend === 'codex' ? K.adapterRegistry.get(backend) : new (require(path.join(REPO, 'src/adapters/acp.js')).AcpAdapter)();
    const page = (name, toasts, src) => {   // a window: its bar's press hands the window's name on, as src/ws-handler.js does
      const bar = new Function(`return ({ render() { }, ${cut(BAR, '  setPermMode(mode) {', '\n  }\n')} }, ${cut(BAR, '  revertPermMode() {', '\n  }\n')} }, pick(mode) { ${cut(BAR, 'if (this._permModePrev === undefined) this._permModePrev = this._statusPermMode;', 'this.render();')} } })`)();
      Object.assign(bar, { _statusPermMode: 'default', _permModePrev: undefined, _pressBy: name, _ws: { send: (m) => K.PR.pressMode(v.s, v.id, adapter, m.mode, m.by) } });
      return Object.assign(handler(src, (x) => toasts.push(x)), { _statusBar: bar, _modeArgsSay: () => '' });
    };
    const view = page(`w${nth}`, v.toasts = [], K.VIEW || VIEW), other = page(`x${nth}`, v.others = [], VIEW); v.bar = view._statusBar; v.far = other._statusBar; let heard = 0;
    return Object.assign(v, { noted: () => [...(v.s._pendingModeReqs || new Map()).values()].map((x) => x.mode).join(), kept: () => (kept[cid] || []).join(),
      names: async (m) => { v.s.pty.say(NAMES[backend](cid, m)); await sleep(3); v.hears(); }, hears: () => { const all = v.frames.filter((f) => f.type === 'permission-mode-ack'); while (heard < all.length) { const f = all[heard++]; view._onPermissionModeAck(f); other._onPermissionModeAck(f); } },
      refuses: async (m) => { v.s.pty.say({ type: 'acp', kind: 'notice', ts: Date.now(), level: 'error', noticeKind: 'rejected', text: refusal(m), modeRefused: m }); await sleep(3); v.hears(); },
      lost: async () => { await until(() => /false true/.test(acks(v)), 2500); v.hears(); v.s.pty.connect(); } });
  };
  const waited = async (K, backend) => {   // two modes on a dead bridge, then its connect
    const v = noId(K, backend), late = v.deaf(); for (const m of ['full-access', 'read-only']) v.bar.pick(m);
    const x = { pressed: v.noted() }; late.connect(); Object.assign(x, { lines: v.prog.lines.length, went: v.noted() }); await v.names('read-only');
    Object.assign(x, { kept: v.kept(), runs: v.s._permissionMode, badge: v.bar._statusPermMode }); v.done(); return x;
  };
  const written = async (K) => {   // A went and was read; B, pressed before A's record came, went and was never read
    const v = noId(K); await sleep(2); v.bar.pick('read-only'); await sleep(5); v.prog.acks = null; v.bar.pick('full-access'); await v.lost();
    const x = { acks: acks(v), toasts: (v.toasts || []).join(), back: v.bar._statusPermMode }; await v.names('full-access'); x.word = v.kept(); await v.names('read-only');
    Object.assign(x, { kept: v.kept(), runs: v.s._permissionMode, badge: v.bar._statusPermMode }); v.done(); return x;
  };
  const waiting = async (K) => {   // A confirmed; B went and was read; C waits for a bridge that never connects; then B's record
    const v = noId(K); await sleep(2); v.bar.pick('read-only'); await sleep(5); await v.names('read-only'); v.bar.pick('yolo'); await sleep(5); v.deaf(); v.bar.pick('full-access'); await v.lost();
    const x = { back: v.bar._statusPermMode, toasts: (v.toasts || []).join() }; await v.names('yolo'); Object.assign(x, { kept: v.kept(), runs: v.s._permissionMode, badge: v.bar._statusPermMode }); v.done(); return x;
  };
  const NOTE = '    if (note) session._pendingModeReqs?.delete(note);', c1 = await waited(REAL), a1 = await waited(REAL, 'opencode');
  const rn = await waited(copyOf('no-note-on-the-road', { [PRESS]: [['namesLines(session, sessionId), went, lost: undelivered,', 'namesLines(session, sessionId), lost: undelivered,']] }));
  ok([c1, a1].every((x) => x.pressed === '' && x.lines === 1 && x.went === 'read-only' && x.kept === 'read-only' && x.runs === 'read-only' && x.badge === 'read-only'), 'a Codex and an ACP conversation, the bridge dead: nothing is noted while two modes wait; the last goes at the connect, and the record that names it makes it the pick the next run starts on', { c1, a1 });
  ok(rn.lines === 1 && rn.kept === '' && rn.runs === 'default', 'RED (not noted on the road): the mode is set, and the next run starts on the old one', rn);
  const [w1, one, stays] = await Promise.all([written(REAL), written(copyOf('one-note-for-all', { [PRESS]: [['all.set(note, note);', "all.set('untracked', note);"], [NOTE, "    if (note) session._pendingModeReqs?.delete('untracked');"]] })), written(copyOf('noted-though-lost', { [PRESS]: [[NOTE, '    ']] }))]);
  ok(w1.acks === 'false true full-access' && w1.toasts === REAL.PR.MODE_UNDELIVERED && w1.word === '' && w1.kept === 'read-only' && w1.runs === 'read-only' && w1.badge === 'read-only', 'the first was read, the second, pressed before the first\'s record, was not: said; a record that names the second is the wrapper\'s own word; the first\'s record confirms the first: kept, known to the hub, on the badge', w1);
  ok(one.kept === '' && one.runs === 'default' && stays.word === 'full-access', 'RED (one note for all): the first runs and is neither kept nor known, a restart starts on the mode before it; RED (the note stays): a mode the person was told is not set is kept as the pick', { one, stays });
  const [w2, all, mute] = await Promise.all([waiting(REAL), waiting(copyOf('takes-every-note', { [PRESS]: [[NOTE, '    session._pendingModeReqs?.clear();']] })), waiting(copyOf('no-yes-to-the-page', { [CODEX_STREAM]: [['          if (picked) Promise.resolve(saved)', '          if (false) Promise.resolve(saved)']] }))]);
  ok(w2.back === 'read-only' && w2.toasts === REAL.PR.MODE_UNDELIVERED, 'a first mode confirmed, a later press lost: the badge goes back to the first', w2);
  ok(w2.kept === 'read-only,yolo' && w2.runs === 'yolo' && w2.badge === 'yolo', '…and the press between them, read and not yet confirmed, keeps its note while a later one waits and is lost: its record confirms it', w2);
  ok(all.kept === 'read-only' && all.runs === 'read-only', 'RED (a lost press takes every note): the mode that runs is neither kept nor known', all);
  ok(mute.back === 'default' && mute.kept === 'read-only,yolo', 'RED (the Codex reader tells no page): the badge goes back to the mode from before the first', mute);
  // 主开发 r15891: no id, and an agent that refuses: its wrapper's notice names the mode (scripts/test-acp-harness.mjs drives the wrapper itself)
  const refused = async (K, m) => {   // one mode confirmed, then one refused; another window looks on
    const v = noId(K, 'opencode'); await sleep(2); await v.refuses(m); const start = acks(v);   // the wrapper's own ask at its start: nobody pressed
    v.bar.pick('build'); await sleep(5); await v.names('build'); v.bar.pick(m); await sleep(5); const noted = v.noted(); await v.refuses(m); await sleep(2);
    const x = { start, noted, badge: v.bar._statusPermMode, far: v.far._statusPermMode, toasts: v.toasts.join(), others: v.others.join(), left: v.noted(), kept: v.kept(), runs: v.s._permissionMode }; v.done(); return x;
  };
  const overtaken = async (K) => {   // A waits for the agent; B, a mode it does not offer, is refused by the wrapper at once; then A's yes
    const v = noId(K, 'opencode'); await sleep(2); v.bar.pick('build'); await sleep(5); v.bar.pick('plan'); await sleep(5); await v.refuses('plan');
    const x = { between: v.bar._statusPermMode, toasts: v.toasts.join(), left: v.noted() }; await v.names('build');
    Object.assign(x, { kept: v.kept(), runs: v.s._permissionMode, badge: v.bar._statusPermMode }); v.done(); return x;
  };
  const [o2, olderToo] = await Promise.all([overtaken(REAL), overtaken(copyOf('a-refusal-ends-the-older', { [ACP_STREAM]: [['.refusedPress(session, msg.modeRefused) : null;', '.refusedPress(session, msg.modeRefused) : null; if (press) for (const [k, a] of [...session._pendingModeReqs]) if (a.untracked && a.ts <= press.ts) session._pendingModeReqs.delete(k);']] }))]);
  ok(o2.between === 'default' && o2.toasts === refusal('plan') && o2.left === 'build' && o2.kept === 'build' && o2.runs === 'build' && o2.badge === 'build', 'a refusal that comes before an older press\'s yes ends its own press alone: the yes makes the older one the pick, kept for the next start', o2);
  ok(olderToo.badge === 'build' && olderToo.kept === '', 'RED (a refusal ends the older presses too): the older mode runs and is on the badge, and the next start is on the one before it', olderToo);
  const [f1, bypass, unread, unnamed, offers] = await Promise.all([refused(REAL, 'plan'), refused(REAL, 'bypassPermissions'), refused(copyOf('refusal-not-read', { [ACP_STREAM]: [["          if (msg.kind === 'notice') noteRefusedMode(msg);", '']] }), 'plan'),
    refused(copyOf('note-with-no-window', { [PRESS]: [['untracked: true, by: windowName(by), person, ...its };', 'untracked: true, person, ...its };']] }), 'plan'), refused({ ...REAL, VIEW: anchored(VIEW, "mode === 'bypassPermissions' && !final", "mode === 'bypassPermissions'", 'any refusal of bypass') }, 'bypassPermissions')]);
  ok(f1.start === '' && f1.noted === 'plan' && f1.badge === 'build' && f1.far === 'build' && f1.toasts === refusal('plan') && f1.others === '' && f1.left === '' && f1.kept === 'build' && f1.runs === 'build', 'an ACP agent refuses a mode: the badge goes back to the mode in force, the window that pressed says it in the agent\'s words, the other one nothing; no press is left noted, nothing is kept; a refusal nobody pressed for is told to nobody', f1);
  ok(bypass.toasts === refusal('bypassPermissions') && bypass.badge === 'build', 'a refused bypass: said, and no restart is offered (it would ask the same agent again)', bypass);
  ok(unread.badge === 'plan' && unread.toasts === '' && unread.left === 'plan', 'RED (the refusal is not read, as in the release): the badge goes on showing a mode that nobody set, in silence', unread);
  ok(unnamed.badge === 'build' && unnamed.toasts === '' && unnamed.others === '' && /RESTART\?/.test(offers.toasts), 'RED (the note does not keep the window): said to nobody; RED (any refusal of bypass): a restart is offered', { unnamed, offers });
  OPS.provide(null);
  const page = async (src, more = {}) => { const seen = [], v = handler(src, (x) => seen.push(x));
    v._statusBar = { _permModePrev: 'default', _pressBy: 'w1', revertPermMode: () => seen.push('back') }; v._modeArgsSay = () => ''; await v._onPermissionModeAck({ ok: false, undelivered: true, mode: 'bypassPermissions', by: 'w1', error: 'x', ...more }); return seen.join(' | '); };
  const p = await page(VIEW), rp = await page(anchored(VIEW, "    if (undelivered) { showToast(", "    if (false) { showToast(", 'read as a refusal'));
  ok(p === 'back | ' + REAL.PR.MODE_UNDELIVERED && /RESTART\?/.test(rp), 'the page: its badge goes back and it says so; RED (read as a refusal): it offers to restart the conversation in bypass', { p, rp });
  const card = { over: 'card' }, pc = await page(VIEW, card), rpc = await page(anchored(VIEW, "over === 'card' ? t(", 'false ? t(', 'as any loss'), card);
  ok(pc === 'back | ' + REAL.PR.MODE_OVER && rpc === p, '…and one that a switch accepted on a card came after: it says that; RED (as any loss): the person is asked to pick again what was just left', { pc, rpc });
}
giveConsoleBack();
report();
