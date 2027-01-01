#!/usr/bin/env node
// A MESSAGE SENT WHILE A CLAUDE TURN RUNS IS THE PERSON'S TO HAND OVER OR TO HOLD (lane claude-steer-inject, 2.369.361 —
// the owner, 2026-10-27, ruling «A»: «Enter 立即送入，Alt+Enter 排队»). FAST, in-process + the REAL data/bin/chat-wrapper.js
// over the stand-in CLI (scripts/fixtures/claude-stand-in-cli.cjs — the turn shape R0 measured on 2.1.308 with a local
// mock /v1/messages: a frame written mid-tool is taken INTO the turn at the next tool result; a frame written when no
// tool result is left runs as a turn of its own right after; after an interrupt the CLI RUNS what it still holds).
//   §1 THE SEND-DOOR TABLE (PURE composerSendModes): claude = Enter hands over · Alt+Enter holds; codex = Enter holds ·
//      Alt+Enter injects; a door is drawn ONLY where the running wrapper backs it (a .354 wrapper: «Enter queues» alone)
//   §2 the composer: Enter's send carries the hand-over stamp, the hold door never does; the hint's words
//   §3 the adapter + the typing path: `webui_steer` on the frame; steer / steer-all queue ops for claude
//   §4 the normalizer: input_handover → the bubble's chip (handed → steered / own-turn → none / kept)
//   §5 Stop's ONE record says each handed frame's fate — `kept` (the CLI still held it) / `landed` (the model read it) —
//      and the chips and the toast are drawn from it (acceptance r2: a frame that rode a tool result was counted kept)
//   §6 (r2) a mid-turn frame the person sent is a RECORD of the conversation: the wrapper's buffer copy draws its bubble
//      after a restart — ONCE (the live send's msgId, the CLI's own later record of the same words claim it)
//   §7 (r2) the strip draws no ⚡ on a row the wrapper marks `steerable: false`; each refusal says why in its own words
//   §8 (B-28b1, the same row as B-1c04) THE STOP THAT CAME LATE: the REAL wrapper over the stand-in CLI with a stall PLACED in
//      the window BY ORDER (the stand-in reads the wrapper's second interrupt only after its follow-up's request left / its answer
//      was said / it ended — never by a clock):
//      the stop-late fact rides the follow-up's result and the page draws it once; answered / ran to its end / a second Stop
//      (held by COUNT: the stand-in reads nothing until both interrupts wait) / a 2.1.308 CLI; the stall the other way tells
//      nothing; RED CONTROLS: a wrapper that never looks reports a clean stop, a rebuild that drops the mark loses the fact
//   §8 (B-fcd6) once this CLI process has named a frame, a follow-up init that leaves `user_message_uuids` out took none of
//      the stamped frames (the real 2.1.308 / 2.1.312 recordings) — the rider the model read lands; RED: the r4 rule, and a
//      rule without the witness (the race CLI's held rider called read)
//   §8d (B-fcd6, 主开发 r5807) A STOP HOLDS UNTIL THE PERSON SPEAKS AGAIN: the REAL wrapper over the real 2.1.332 recording, replayed
//      (scripts/fixtures/claude-cli/2.1.332-stop-rider-notification.json + scripts/fixtures/claude-replay-cli.cjs) — the turn the CLI
//      began by itself for a background task's notification is interrupted on its init and said once, by name; nothing the person
//      did not send is answered; the kept message is read once an answered request carried it; the CLI's queue words read where
//      it says them (an older CLI's shape as before); a request already gone said as it is; RED: the release's wrapper, a cut copy.
//      r5988: scenes of the same fixture, each with its red (a copy with its one line cut) — the hub's own goal clear and a frame
//      VibeSpace writes leave the hold standing, a pressed continue ends it, a late follow-up says its late fact alone, a held turn
//      with no result leaves no word, VibeSpace's own fallback stop is named, a task after the next message runs, two in one hold
// THE REAL WRAPPER over the stand-in (the hand-over, the witness, Stop's follow-up interrupt, the RED legs on the 6428c67e
// wrapper) is §0 of scripts/test-claude-steer-chrome.mjs — the fast tier's 910 s sum had 0.77 s left; §8 here is the one fast
// exception (B-28b1: ten runs at once, 0.6 s on the test machine).
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, name, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name + (detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 1200) : '')); } return !!c; };
const S = JSON.stringify;
// B-5d6c (§8d's page leg): the renderer's hold-line slice and its two forms of heldLines — now, and the release's (the red copy)
const HL_FROM = 'const stopHeldLine = (f) => ', HL_TO = 'const addLine = (el, text, cls) => ';
const HL_NOW = 'const heldLines = (h) => [stopHeldWokeLine(h), h.late ? stopHeldLateLine(h.late) : stopHeldUnknownLine()];\n';
const HL_REL = 'const heldLines = (h) => (h.late ? [stopHeldWokeLine(h), stopHeldLateLine(h.late)] : [stopHeldLine(h)]);\n';   // stale-pins: kept — the red copy's planted text (the release's heldLines), not a pin
const HL_DEAF = 'const heldLines = (h) => [stopHeldWokeLine(h), stopHeldUnknownLine()];\n';   // stale-pins: kept — the second red copy's planted text (deaf to the late fact), not a pin
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
/** A section that THROWS (an older tree has no such method) is one red line naming it — the sections after it still run. */
const guard = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name} threw`, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };

const { capsOf } = require(path.join(REPO, 'src/backend-caps.js'));
const AM = await import(path.join(REPO, 'src/lib/agent-meta.js'));
const { ChatInput } = await import(path.join(REPO, 'src/lib/chat-input.js'));
const ENTER = await import(path.join(REPO, 'src/lib/chat-enter-keys.js'));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const ad = new ClaudeCodeAdapter({ buffersDir: os.tmpdir() });

// ── §1 THE SEND-DOOR TABLE ──
console.log('§1 the send-door table (PURE composerSendModes over the RUNNING wrapper\'s verbs)');
ok(S(AM.SEND_DOOR_TABLE) === S({ queue: { enter: 'queue', alt: 'steer' }, steer: { enter: 'steer', alt: 'queue' } }), 'ONE row per default: queue = Enter holds · the second key injects; steer = Enter hands over · the second key holds', AM.SEND_DOOR_TABLE);
const cl = capsOf('claude').inputModes;
ok(cl.enterDoor === 'steer' && S(cl.queueVerbs) === S(['remove', 'steer', 'steer-all', 'reorder', 'edit']) && cl.steer === true, 'claude\'s row: steer / steer-all served by its wrapper, and plain Enter\'s door is the hand-over (the owner\'s ruling «A»)', cl);
const mirror = AM.getBackendMeta('claude').caps.inputModes;
ok(S(mirror) === S(cl), 'the client mirror carries the SAME row (enterDoor included — test-harness-contract deep-compares the rest)', { mirror, cl });
// the live intersection chat-view's _queueCaps() builds: the harness row ∧ the verbs the RUNNING wrapper named
const live = (row, served) => { const verbs = (row.queueVerbs || []).filter((v) => !served || served.includes(v)); return { queue: !!row.queue, steer: verbs.includes('steer'), queueOps: verbs.length > 0, queueVerbs: verbs, ...(row.enterDoor === 'steer' ? { enterDoor: 'steer' } : {}) }; };
ok((gateOf(/\.\.\.\(row\.enterDoor === 'steer' \? \{ enterDoor: 'steer' \} : \{\}\)/.test(read('src/lib/chat-view.js'))) || (gateOf(/const caps = doorCapsOf\(row, served\);/.test(read('src/lib/chat-view.js'))) && gateOf(/\.\.\.\(row\.enterDoor === 'steer' \? \{ enterDoor: 'steer' \} : \{\}\)/.test(read('src/backend-caps.js'))))) && verdictOf(/caps\.enterDoor === 'steer' \? \{ enterDoor: 'steer' \} : \{\}/.test(read('src/lib/chat-input.js'))), 'chat-view\'s _queueCaps() and ChatInput.setQueue carry the row\'s door (the intersection above is theirs)');
const m = (row, served, o) => AM.composerSendModes(live(row, served), o);
const NEW = ['remove', 'steer', 'steer-all', 'reorder', 'edit'], W354 = ['remove', 'reorder', 'edit'];
const cNew = m(cl, NEW);
ok(cNew.enterDoor === 'steer' && cNew.altDoor === 'queue' && cNew.steerOnEnter === true && cNew.allowHoldChord === true && cNew.allowSteerChord === false && cNew.showHint === true, 'claude on a 2.369.361 wrapper: Enter hands it to the running turn, Alt+Enter HOLDS it (the hold chord, not the steer one)', cNew);
const c354 = m(cl, W354);
ok(c354.enterDoor === 'queue' && c354.altDoor === null && c354.steerOnEnter === false && c354.allowHoldChord === false && c354.allowSteerChord === false && gateOf(c354.queueSegment) && !c354.steerSegment, 'OLD WRAPPER (2.369.354, names no steer): Enter keeps the door it really serves — «Enter queues» alone, no chord, no stamp', c354);
const cOld = AM.composerSendModes({ queue: false, steer: false, queueOps: false, queueVerbs: [] });
ok(cOld.showHint === false && cOld.enterDoor === null && cOld.steerOnEnter === false, 'a wrapper from before the queue (no advert at all): no hint, no chord, no stamp', cOld);
const cx = m(capsOf('codex').inputModes, null);
ok(cx.enterDoor === 'queue' && cx.altDoor === 'steer' && cx.allowSteerChord === true && cx.allowHoldChord === false && cx.steerOnEnter === false, 'codex unchanged: Enter queues, Alt+Enter injects (send, then convert the queued item)', cx);
const oc = m(capsOf('opencode').inputModes, null);
ok(oc.enterDoor === 'queue' && oc.altDoor === null && !oc.allowSteerChord && !oc.allowHoldChord, 'opencode unchanged: the queue door alone', oc);
ok(AM.composerSendModes(null).showHint === false && AM.composerSendModes(capsOf('shell').inputModes).showHint === false, 'shell / no caps: nothing');
const cOff = m(cl, NEW, { enterSends: false });
ok(cOff.enterDoor === 'steer' && cOff.sendSegment === false && cOff.enterSends === false, 'chat.enterSends off: Enter\'s own door names its key (no separate «sends» segment)', cOff);

// ── §2 THE COMPOSER ──
console.log('§2 the composer: the stamp, the hold door, the words');
const hint = (modes, key) => ChatInput.sendHintHtml(modes, key).replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
ok(hint(cNew) === '|Enter sends now|·|Alt+Enter queues until the turn ends|', 'claude: «Enter sends now · Alt+Enter queues until the turn ends» (zh «Enter 立即送入 · Alt+Enter 排队到回合结束»)', hint(cNew));
ok(hint(c354) === '|Enter queues|', 'claude on an OLD wrapper: «Enter queues» alone — honestly', hint(c354));
ok(hint(cx) === '|Enter queues|·|Alt+Enter injects now|', 'codex: «Enter queues · Alt+Enter injects now» (unchanged)', hint(cx));
ok(hint(cOff, 'Ctrl+Enter') === '|Ctrl+Enter sends now|·|Alt+Enter queues until the turn ends|', 'enterSends off: «Ctrl+Enter sends now · …»', hint(cOff, 'Ctrl+Enter'));
const zh = (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default || {};
ok(zh['Enter sends now'] === 'Enter 立即送入' && zh['Alt+Enter queues until the turn ends'] === 'Alt+Enter 排队到回合结束' && zh['Handed to the running turn — the agent reads it at its next tool call'] === '已交给正在进行的回合 · 下一次工具调用时送达', 'the owner\'s own words in zh (the hint and the handed chip)');
// the REAL _send / holdNow over a DOM-free composer (the draft helpers are null-safe without a StateSync)
const mkCI = (caps, over = {}) => {
  const frames = [];
  const ci = Object.assign(Object.create(ChatInput.prototype), {
    _isStreaming: true, _queueCaps: caps, _textarea: { value: 'words for the agent', style: {} }, _attachments: [], _disconnected: false, _editingQueueId: null,
    _sessionId: 's-steer', _heldDraft: null, _judgeHeldDraft() { }, _expanded: false, _onSend() { }, showTyping() { }, _isTouch: () => false, _getEnterSends: () => true,
    _ws: { send: (f) => frames.push(f) },
  }, over);
  return { ci, frames };
};
await guard('§2 the composer', () => {
  const a = mkCI(live(cl, NEW)); const id = a.ci._send();
  ok(typeof id === 'string' && a.frames.length === 1 && a.frames[0].type === 'chat-input' && a.frames[0].steer === true && a.frames[0].msgId === id, 'claude ENTER: the chat-input frame carries steer:true (the hand-over door)', a.frames);
  const b = mkCI(live(cl, NEW)); const held = b.ci.holdNow();
  ok(held === true && b.frames.length === 1 && !('steer' in b.frames[0]), 'claude ALT+ENTER (holdNow): the SAME send, never stamped — the wrapper holds it', b.frames);
  const i = mkCI(live(cl, NEW), { _isStreaming: false }); i.ci._send();
  ok(i.frames[0].steer === true, 'idle claude: still stamped (a stamped frame with no turn running is a plain send — a lagging streaming flag never turns Enter into a hold)', i.frames);
  const o = mkCI(live(cl, W354)); o.ci._send();
  ok(!('steer' in o.frames[0]), 'claude on an OLD wrapper: no stamp (that wrapper would hold it anyway, and its hint says so)', o.frames);
  const x = mkCI(live(capsOf('codex').inputModes, null)); x.ci._send();
  ok(!('steer' in x.frames[0]), 'codex: no stamp (its steer is a queue op on the item, never a send shape)', x.frames);
  // r2: the HOLD door is the capability's alone — a client whose streaming flag lags (a second tab) still holds; at idle an
  // unstamped frame is a plain send (eeece327 gated it on the flag: the lagging tab's Alt+Enter fell through to a STAMPED send)
  const ia = mkCI(live(cl, NEW), { _isStreaming: false }); const iaHeld = ia.ci.holdNow();
  ok(ia.ci.holdChordAllowed === true && iaHeld === true && ia.frames.length === 1 && !('steer' in ia.frames[0]) && mkCI(live(cl, NEW)).ci.holdChordAllowed === true && mkCI(live(cl, W354)).ci.holdChordAllowed === false, 'the hold chord: the CAPABILITY alone — a lagging client (flag false) still HOLDS, unstamped; never where the wrapper does not back both doors', ia.frames);
  // r4: the hold chord is a LIVE-TURN verb — the capability says it EXISTS, the turn says it ACTS; at idle Alt+Enter is the
  // composer's own Enter (a newline where Enter is one), and where it sends it sends UNSTAMPED (7df30f96 sent the draft at
  // idle in the expanded composer and with chat.enterSends off, where the key had always been a newline)
  const { EnterGuard } = ENTER;
  const key = () => { const ev = { key: 'Enter', altKey: true, ctrlKey: false, metaKey: false, shiftKey: false, prevented: false }; ev.preventDefault = () => { ev.prevented = true; }; return ev; };
  const chord = (over) => { const c = mkCI(live(cl, NEW), { _enterGuard: new EnterGuard(), _getTouchEnterSends: () => false, _showImeHint() { }, ...over }); const ev = key(); const did = c.ci._altEnter(ev); return { did, prevented: ev.prevented, frames: c.frames, value: c.ci._textarea.value, events: c.ci._textarea.events || [] }; };
  const run = chord({ _isStreaming: true }), runX = chord({ _isStreaming: true, _expanded: true, _textarea: { value: 'words for the agent', style: {}, classList: { remove() { } }, parentElement: null }, _shortcutHint: {} });
  ok(run.did === 'hold' && gateOf(run.prevented) && run.frames.length === 1 && !('steer' in run.frames[0]) && runX.did === 'hold' && runX.frames.length === 1, 'Alt+Enter while a turn runs HOLDS — in the expanded composer too (an unstamped frame the wrapper keeps)', { run, runX });
  // r5: a newline TYPED — Chrome inserts nothing for Alt+Enter (the reviewers' bare textarea; the product's composer in
  // test-claude-steer-chrome ⑲), so leaving it to the textarea's default made it a dead key
  const ab = () => ({ value: 'ab', selectionStart: 1, selectionEnd: 1, style: {}, events: [], dispatchEvent(e) { this.events.push(e.type); return true; } });
  const idleX = chord({ _isStreaming: false, _expanded: true, _textarea: ab() }), idleOff = chord({ _isStreaming: false, _getEnterSends: () => false, _textarea: ab() });
  ok(idleX.did === 'newline' && gateOf(idleX.prevented) && idleX.frames.length === 0 && idleX.value === 'a\nb' && idleX.events.join() === 'input'
    && idleOff.did === 'newline' && gateOf(idleOff.prevented) && idleOff.frames.length === 0 && idleOff.value === 'a\nb', 'Alt+Enter at IDLE in the expanded composer / with chat.enterSends off: a NEWLINE TYPED at the caret (+ an input event) — nothing sent, never a dead key', { idleX, idleOff });
  const idle = chord({ _isStreaming: false });
  ok(idle.did === 'send' && gateOf(idle.prevented) && idle.frames.length === 1 && !('steer' in idle.frames[0]), 'Alt+Enter at idle where Enter sends: a send, UNSTAMPED — so a tab whose flag lags behind a running turn still has it HELD by the wrapper (r2)', idle);
  ok(mkCI(live(cl, NEW), { _isStreaming: false }).ci.holdChordActs === false && mkCI(live(cl, NEW)).ci.holdChordActs === true && mkCI(live(cl, W354)).ci.holdChordActs === false, 'holdChordActs = the door exists AND a turn runs');
  const att = mkCI(live(cl, NEW), { _attachments: [{ mediaType: 'image/png', base64: 'iVBORw0KGgo=' }], _renderAttachments() { } }); att.ci._send();
  ok(att.frames[0].steer === true && verdictOf(/"type":"image"/.test(att.frames[0].text)), 'attachments ride a stamped frame as on a plain send (one frame: the image blocks + the words)', att.frames);
});
const ciSrc = read('src/lib/chat-input.js'), cvSrc = read('src/lib/chat-view.js');
ok(gateOf(/e\.key === 'Enter' && e\.altKey && !e\.ctrlKey && !e\.metaKey && !e\.shiftKey && \(this\.steerChordAllowed \|\| this\.holdChordAllowed\)\) \{ this\._altEnter\(e\); return; \}/.test(ciSrc)) && (ciSrc.match(/e\.key === 'Enter' && e\.altKey/g) || []).length === 1 && gateOf(/_altEnter\(e\) \{\n\s+if \(this\.steerChordAllowed\) \{ e\.preventDefault\(\); if \(this\._onSteerChord\) this\._onSteerChord\(\); else this\.steerNow\(\); return 'steer'; \}\n\s+if \(this\.holdChordActs\) \{ e\.preventDefault\(\); if \(this\._onHoldChord\) this\._onHoldChord\(\); else this\.holdNow\(\); return 'hold'; \}/.test(ciSrc)) && verdictOf(/_canHoldComposer\(\) \{ return !!this\._chatInput\?\.holdChordActs; \}/.test(cvSrc)), 'ONE Alt+Enter chord, the session\'s second door: steer (chat.steerNow) or — here — HOLD (chat.holdNow); still the only chord');
ok(gateOf(/export const HOLD_NOW_COMMAND = 'chat\.holdNow';/.test(cvSrc)) && gateOf(/command: HOLD_NOW_COMMAND,\n\s+when: \(ctx\) => steerTargetView\(ctx\) === this && this\._canHoldComposer\(\),/.test(cvSrc)) && gateOf(/onHoldChord: \(\) => runCommand\(HOLD_NOW_COMMAND, \{ view: this \}\)/.test(cvSrc)) && verdictOf(/this\._holdKeyDispose\?\.\(\)/.test(cvSrc)), 'chat.holdNow: registered once, keybound per view with its own `when` (mutually exclusive with chat.steerNow on the one chord), disposed with the view');
ok(gateOf(/this\._holdBtn\.classList\.toggle\('hidden', !modes\.allowHoldChord\)/.test(ciSrc)) && gateOf(/get holdChordAllowed\(\) \{ return !!this\._sendModes\(\)\.allowHoldChord; \}/.test(ciSrc)) && gateOf(/this\._holdBtn\.textContent = tc\('send', 'Queue'\);/.test(ciSrc)) && verdictOf(/\.chat-hold-btn:not\(\.hidden\)/.test(read('public/chat.css'))), 'a touch screen: the hold button beside Send (Send itself hands the message over) in one word, shown on the capability alone like the chord (r2), placed by CSS; the whole sentence is a row behind a phone\'s «+»');

// ── §3 THE ADAPTER + THE TYPING PATH ──
console.log('§3 the adapter and the typing path');
const fr = (o) => JSON.parse(o.stdinPayload);
await guard('§3 the adapter', () => {
ok(fr(ad.formatChatInput('hi', 'm1', { steer: true })).webui_steer === true && !('webui_steer' in fr(ad.formatChatInput('hi', 'm1'))), 'formatChatInput stamps `webui_steer: true` only when asked');
ok(!('webui_steer' in fr(ad.formatChatInput('/compact', 'm2', { origin: 'dispatch', steer: true }))), 'a frame VibeSpace types (origin) is NEVER stamped — it is always held mid-turn');
const img = JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBORw0KGgo=' } }, { type: 'text', text: 'see' }] } });
const fimg = fr(ad.formatChatInput(img, 'm3', { steer: true }));
ok(fimg.webui_steer === true && fimg.message.content[0].type === 'image', 'an image paste is spliced with the stamp, its blocks untouched');
ok(ad.formatQueueOp({ op: 'steer', id: 'q1' }) === S({ type: 'queue-op', op: 'steer', id: 'q1' }) && ad.formatQueueOp({ op: 'steer-all' }) === S({ type: 'queue-op', op: 'steer-all', id: null }), 'claude steer / steer-all → the codex frame shapes (was: refused «takes no input into a running turn» — measured false on 2.1.308)');
let runNowErr = ''; try { ad.formatQueueOp({ op: 'run-now', id: 'q1' }); } catch (e) { runNowErr = e.message; }
ok(verdictOf(/as soon as the current turn ends/.test(runNowErr)), 'run-now stays refused with its honest words', runNowErr);
});
await guard('§3 the typing path', () => {
  const { createUserInputSender } = require(path.join(REPO, 'src/server/user-input.js'));
  const lines = [];
  const session = { pty: {}, mode: 'chat', backend: 'claude', buffer: '' };
  const send = createUserInputSender({ activeSessions: new Map([['w1', session]]), adapterRegistry: { get: () => ad }, BUFFERS_DIR: os.tmpdir(), broadcastToSession() { }, feedLive() { }, autoResume: null, reattachLocalPty() { }, ptyQuietSince: () => false, writeSessionInput: (s, l) => lines.push(JSON.parse(l)), log() { } }).send;
  send('w1', 'handed', { msgId: 'mh', origin: 'ws', steer: true });
  send('w1', 'held', { msgId: 'mq', origin: 'ws' });
  send('w1', '/compact', { msgId: 'md', origin: 'dispatch', steer: true });
  ok(lines[0].webui_steer === true && !('webui_steer' in lines[1]) && !('webui_steer' in lines[2]) && lines[2].webui_origin === 'dispatch', 'THE ONE typing path: the person\'s door rides to the wrapper; a dispatch never hands over', lines);
  ok(verdictOf(/sendUserInput\(data\.sessionId, data\.text, \{ msgId: data\.msgId, origin: 'ws', steer: data\.steer === true, typedIn: /.test(read('src/ws-handler.js'))), 'ws `chat-input`: only `steer: true` counts');
});

// ── §4 THE NORMALIZER ──
console.log('§4 the normalizer: input_handover → the bubble\'s chip');
await guard('§4 the normalizer', () => {
  const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
  const mm = createMessageManager('claude', 'steer-chips');
  const ops = []; mm.onOp((o) => ops.push(o));
  for (const id of ['m-b', 'm-c', 'm-d', 'm-e']) mm.processLive(ad.formatChatInput('words ' + id, id, { steer: true }).userMsg);
  const chip = (id) => mm.messages.find((x) => x.webuiMsgId === id)?.queueState;
  mm.processLive({ type: 'input_handover', state: 'handed', msg_ids: ['m-b', 'm-c', 'm-d'], via: 'enter' });
  const handed = ['m-b', 'm-c', 'm-d'].map(chip);
  mm.processLive({ type: 'input_handover', state: 'landed', msg_ids: ['m-b'] });
  mm.processLive({ type: 'input_handover', state: 'own-turn', msg_ids: ['m-c'] });
  mm.processLive({ type: 'input_handover', state: 'kept', msg_ids: ['m-d'] });
  mm.processLive({ type: 'input_handover', state: 'bogus', msg_ids: ['m-e'] });
  ok(S(handed) === S(['handed', 'handed', 'handed']), 'handed: the bubble reads «Handed to the turn» (the agent reads it at its next tool call)', handed);
  ok(chip('m-b') === 'steered' && !chip('m-c') && chip('m-d') === 'kept' && !chip('m-e'), 'landed ⇒ «Steered» where it sits · own-turn ⇒ an ordinary message (no chip) · kept ⇒ «Unread when stopped — goes with your next message» (lane midturn-order) · an unknown state changes nothing', ['m-b', 'm-c', 'm-d', 'm-e'].map(chip));
  ok(ops.filter((o) => o.op === 'edit' && o.fields && 'queueState' in o.fields).length === 6 && !mm.messages.some((x) => x.noticeKind === 'unknown-record'), 'one edit op per change, live to every client; no unknown-record card');
  ok(verdictOf(/'input_handover',/.test(read('server.js'))), 'server.js CLAUDE_STREAM_TYPES knows the record (the unhandled-type breadcrumb stays quiet)');
  const rend = read('src/lib/chat-renderers.js');
  ok(gateOf(/state === 'handed' \? t\('Handed to the turn'\)/.test(rend)) && gateOf(/state === 'kept' \? t\('Unread when stopped — goes with your next message'\)/.test(rend)) && verdictOf(/&& state !== 'handed' && state !== 'kept' && state !== 'undelivered' && state !== 'unconfirmed' && state !== 'resent' && state !== 'dismissed'\) return null;/.test(rend)), 'the chip renderer draws both new states, each with its own words');
});

// ── §5 STOP'S PUT-BACK COUNTS WHAT STAYS ──
console.log('§5 Stop: what was handed stays with the turn — counted, never put back');
await guard('§5 the put-back count', async () => {
  const PB = require(path.join(REPO, 'src/queue-putback.js'));
  const d = PB.queueDroppedOf({ type: 'queue_dropped', dropId: '9-1', by: 'stop', turnId: null, items: [], omitted: 0, kept: 2 });
  ok(gateOf(d) && d.kept === 2 && d.items.length === 0, 'queueDroppedOf reads `kept` (a record may carry it and no rows at all)', d);
  ok(S(PB.putbackNotice(d)) === S({ n: 0, images: 0, others: 0, cut: 0, omitted: 0, started: 0, kept: 2 }) && !('kept' in PB.putbackNotice(PB.queueDroppedOf({ type: 'queue_dropped', dropId: '9-2', items: [] }))), 'the toast\'s facts carry it — and only when there is one (every other harness\'s shape is unchanged)');
  const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
  const mm = createMessageManager('claude', 'steer-kept');
  const ops = []; mm.onOp((o) => ops.push(o));
  mm.processLive({ type: 'queue_dropped', dropId: '9-1', by: 'stop', turnId: null, items: [], omitted: 0, kept: 1 });
  const meta = ops.filter((o) => o.op === 'meta' && o.subtype === 'queue-putback');
  ok(meta.length === 1 && meta[0].kept === 1 && meta[0].n === 0, 'a Stop that put nothing back but ends a turn holding a handed message still says ONE toast', meta);
  ok(verdictOf(/if \(op\.kept > 0\) parts\.push\(t\('\{k\} message\(s\) unread when stopped — they go with your next message', \{ k: op\.kept \}\)\);/.test(cvSrc)), 'the toast\'s words: «{k} message(s) unread when stopped — they go with your next message» (lane midturn-order r2 m5)');
  // r2: ONE record says EACH frame's fate, and the chips are drawn from it
  const d2 = PB.queueDroppedOf({ type: 'queue_dropped', dropId: '9-3', items: [{ id: 'q1', msgId: 'm-p', text: 'put back' }], kept: 1, keptIds: ['m-k'], landed: 1, landedIds: ['m-l'] });
  ok(gateOf(d2) && S(d2.keptIds) === S(['m-k']) && S(d2.landedIds) === S(['m-l']) && d2.landed === 1 && S(PB.putbackNotice(d2)) === S({ n: 1, images: 0, others: 0, cut: 0, omitted: 0, started: 0, kept: 1, landed: 1 }), 'queueDroppedOf names each handed frame (keptIds / landedIds) and the toast\'s facts count both', { d2, facts: PB.putbackNotice(d2) });
  const mm2 = createMessageManager('claude', 'steer-fates');
  const ops2 = []; mm2.onOp((o) => ops2.push(o));
  for (const id of ['m-p', 'm-k', 'm-l']) mm2.processLive(ad.formatChatInput('words ' + id, id, { steer: id !== 'm-p' }).userMsg);
  mm2.processLive({ type: 'input_handover', state: 'handed', msg_ids: ['m-k', 'm-l'], via: 'enter' });
  mm2.processLive({ type: 'queue_dropped', dropId: '9-3', by: 'stop', turnId: null, items: [{ id: 'q1', msgId: 'm-p', text: 'words m-p' }], omitted: 0, kept: 1, keptIds: ['m-k'], landed: 1, landedIds: ['m-l'] });
  const chip2 = (id) => mm2.messages.find((x) => x.webuiMsgId === id)?.queueState;
  const meta2 = ops2.filter((o) => o.op === 'meta' && o.subtype === 'queue-putback');
  ok(chip2('m-p') === 'removed' && chip2('m-k') === 'kept' && chip2('m-l') === 'steered' && meta2.length === 1 && meta2[0].kept === 1 && meta2[0].landed === 1, 'the chips come from THE record: put back «Removed», kept «Unread when stopped — goes with your next message», read «Steered» — and ONE toast', { chips: ['m-p', 'm-k', 'm-l'].map(chip2), meta2 });
  ok(verdictOf(/if \(op\.landed > 0\) parts\.push\(t\('\{k\} message\(s\) you sent into the turn had already reached the agent', \{ k: op\.landed \}\)\);/.test(cvSrc)), 'the toast names a read one in its own words — never «stays with it»: «{k} message(s) you sent into the turn had already reached the agent»');
  const ja = (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default || {};
  ok(!!zh['{k} message(s) you sent into the turn had already reached the agent'] && !!ja['{k} message(s) you sent into the turn had already reached the agent'], '…in zh and ja too');
});

// ── §6 A MID-TURN FRAME IS A RECORD OF THE CONVERSATION (r2) ──
console.log('§6 a mid-turn frame survives a restart: the wrapper\'s buffer copy, drawn once');
await guard('§6 the buffer copy', () => {
  const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
  // r4: the copy names the WITNESS (`cliUuid`, the uuid the wrapper stamped on the frame); the CLI keeps it as its user record's
  // uuid and as a queued_command attachment's source_uuid (measured on 2.1.312)
  const U = (n) => 'e2e00000-0000-4000-8000-' + String(n).padStart(12, '0');
  const copy = (text, msgId, cliUuid = null, extra = []) => ({ type: 'user', message: { role: 'user', content: [{ type: 'text', text }, ...extra] }, msgId, ...(cliUuid ? { cliUuid } : {}), _fromWebui: true, webui_copy: true, timestamp: new Date().toISOString() });
  const IMG = { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBORw0KGgo' } };
  const imgs = (m) => (m.content || []).filter((b) => b.type === 'image').length;
  const users = (mm, text) => mm.messages.filter((m) => m.role === 'user' && S(m.content).includes(text));
  // a restart's history: the copy, the wrapper's records about it — the bubble comes back with its last chip
  const a = createMessageManager('claude', 'copy-a');
  a.processLive(copy('B handed mid tool', 'm-b', U(1)));
  a.processLive({ type: 'input_handover', state: 'handed', msg_ids: ['m-b'], via: 'enter' });
  a.processLive({ type: 'input_handover', state: 'landed', msg_ids: ['m-b'] });
  a.processLive({ type: 'attachment', attachment: { type: 'queued_command', prompt: [{ type: 'text', text: 'B handed mid tool' }], source_uuid: U(1) } });
  ok(users(a, 'B handed mid tool').length === 1 && users(a, 'B handed mid tool')[0].queueState === 'steered' && users(a, 'B handed mid tool')[0].webuiMsgId === 'm-b', 'the copy draws the bubble (its msgId, «Steered»); the CLI\'s own attachment of the same words claims it — ONE bubble', users(a, 'B handed mid tool'));
  const b = createMessageManager('claude', 'copy-b');
  b.processLive(ad.formatChatInput('C sent live', 'm-c', { steer: true }).userMsg);
  b.processLive(copy('C sent live', 'm-c'));
  ok(users(b, 'C sent live').length === 1, 'the live send and the copy of it (one msgId) are ONE bubble', users(b, 'C sent live'));
  const c = createMessageManager('claude', 'copy-c');
  c.processLive(copy('D held, then ran', 'm-d', U(4)));
  c.processLive({ type: 'queued_input', msg_id: 'm-d', turn_id: null });
  c.processLive({ type: 'user', uuid: U(4), promptSource: 'sdk', message: { role: 'user', content: [{ type: 'text', text: 'D held, then ran' }] } });
  ok(users(c, 'D held, then ran').length === 1, 'the CLI\'s own record of the turn it ran (a held frame drained, a kept frame\'s follow-up) — its uuid the copy\'s witness — claims the copy: ONE bubble', users(c, 'D held, then ran'));
  // the claim is by WITNESS, never by distance (7df30f96: a copy more than 60 messages back was drawn twice) …
  for (const N of [59, 61, 150]) {
    const w = createMessageManager('claude', 'copy-w' + N);
    w.processLive(copy('W held through a long turn', 'm-w', U(5)));
    w.processLive({ type: 'queued_input', msg_id: 'm-w', turn_id: null });
    for (let i = 0; i < N; i++) {
      w.processLive({ type: 'assistant', message: { id: 'msg_w' + i, role: 'assistant', content: [{ type: 'tool_use', id: 'tw' + i, name: 'Bash', input: { command: 'ls' } }] } });
      w.processLive({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'tw' + i, content: 'ok' }] } });
    }
    w.processLive({ type: 'result', subtype: 'success' });
    w.processLive({ type: 'user', uuid: U(5), promptSource: 'sdk', message: { role: 'user', content: [{ type: 'text', text: 'W held through a long turn' }] } });
    ok(users(w, 'W held through a long turn').length === 1, `…at ANY distance: ${N} tool round trips between the copy and the record — ONE bubble`, users(w, 'W held through a long turn').length);
  }
  // … and never by its words: the same words in a record that is not the copy's (a person typing them again) are their own bubble
  const n = createMessageManager('claude', 'copy-n');
  n.processLive(copy('N said twice', 'm-n', U(6)));
  n.processLive({ type: 'user', uuid: U(7), promptSource: 'sdk', message: { role: 'user', content: [{ type: 'text', text: 'N said twice' }] } });
  ok(users(n, 'N said twice').length === 2, '…and never by its WORDS: a record of the same words under another uuid is its own bubble', users(n, 'N said twice').length);
  // a copy never hides a RICHER record (7df30f96: the text-only copy of a 400 KB screenshot frame claimed the CLI's record and the
  // screenshot was gone after a restart) — the bubble shows what the CLI recorded, image and all, with the copy's chip
  const r = createMessageManager('claude', 'copy-r');
  r.processLive(copy('what is wrong in this screenshot?', 'm-r', U(8)));
  r.processLive({ type: 'queued_input', msg_id: 'm-r', turn_id: null });
  r.processLive({ type: 'result', subtype: 'success', result: 'x' });
  r.processLive({ type: 'user', uuid: U(8), promptSource: 'sdk', message: { role: 'user', content: [{ type: 'text', text: 'what is wrong in this screenshot?' }, IMG] } });
  const ru = users(r, 'what is wrong in this screenshot?');
  ok(ru.length === 1 && imgs(ru[0]) === 1 && ru[0].webuiMsgId === 'm-r', 'a text-only copy (a frame over 256 KB) and the CLI\'s record WITH the image ⇒ ONE bubble, WITH the image (the record\'s blocks), the copy\'s msgId and chip', ru.map((m) => ({ images: imgs(m), chip: m.queueState || null })));
  const ra = createMessageManager('claude', 'copy-ra');
  ra.processLive(copy('see this', 'm-ra', U(9)));
  ra.processLive({ type: 'attachment', attachment: { type: 'queued_command', prompt: [{ type: 'text', text: 'see this' }, IMG], source_uuid: U(9) } });
  ok(users(ra, 'see this').length === 1 && imgs(users(ra, 'see this')[0]) === 1, '…the same through the CLI\'s queued_command attachment (a frame taken in at a tool result): ONE bubble, with the image', users(ra, 'see this').map(imgs));
  const eq = createMessageManager('claude', 'copy-eq');
  eq.processLive(copy('small image', 'm-eq', U(10), [IMG]));
  eq.processLive({ type: 'user', uuid: U(10), promptSource: 'sdk', message: { role: 'user', content: [{ type: 'text', text: 'small image' }, IMG] } });
  ok(users(eq, 'small image').length === 1 && imgs(users(eq, 'small image')[0]) === 1, 'CONTROL: a whole copy (under 256 KB, its image inline) and the record ⇒ one bubble, one image (never two)', users(eq, 'small image').map(imgs));
  const e = createMessageManager('claude', 'copy-e');
  e.processLive(copy('E put back', 'm-e', U(11)));
  e.processLive({ type: 'queue_dropped', dropId: '9-9', by: 'stop', turnId: null, items: [{ id: 'q', msgId: 'm-e', text: 'E put back' }], omitted: 0 });
  e.processLive({ type: 'user', uuid: U(12), promptSource: 'sdk', message: { role: 'user', content: [{ type: 'text', text: 'E put back' }] } });
  ok(users(e, 'E put back').length === 2 && users(e, 'E put back')[0].queueState === 'removed', 'a frame Stop PUT BACK never ran: the person\'s resend of the same words is its own bubble (the copy keeps «Removed»)', users(e, 'E put back').map((m) => m.queueState || null));
  ok(verdictOf(/if \(msg\._fromWebui && msg\.timestamp && !msg\.webui_copy\) \{/.test(read('src/session-store.js'))), 'the history merge keeps a copy whatever user record follows it (a tool_result is one) — src/session-store.js');
  const wr = read('data/bin/chat-wrapper.js');
  ok(gateOf(/if \(!origin && msgId && !isCommandFrame\(o\)\) \{\n\s+const st = stampFrame\(line, o\);\n\s+line = st\.line;\n\s+if \(recordPersonFrame\(o, msgId, st\.uuid\)\) buffered = false;\n\s+\}/.test(wr)) && gateOf(/return JSON\.stringify\(\{ type: 'user', message: \{ role: 'user', content \}, msgId, cliUuid, handNo, _fromWebui: true, webui_copy: true, timestamp: ts \}\);/.test(wr)) && gateOf(/laid\(line\);\n\s+copies\.set\(msgId, \{ line, ts, cliUuid, handNo: 0, settled: false \}\);/.test(wr)) && verdictOf(/rewriteCopy\(entry\.msgId, o\);/.test(wr)), 'the wrapper writes the copy into its HISTORY BUFFER only (never stdout — the live view drew it at send), for the person\'s mid-turn frames (never a slash command — the CLI records the command it runs its own way)');
});

// ── §7 THE STRIP AND THE REFUSALS (r2) ──
console.log('§7 the strip: no ⚡ where the wrapper says it cannot join; each refusal in its own words');
await guard('§7 the strip', () => {
  const caps = { queueVerbs: NEW };
  const html = ChatInput.queueStripHtml([{ id: 'q1', msgId: 'm1', preview: 'mine', text: 'mine', kind: 'user' }, { id: 'q2', msgId: 'm2', preview: '/cost', text: '/cost', kind: 'user', steerable: false }, { id: 'q3', msgId: 'm3', preview: 'a dispatch', kind: 'system', steerable: false }], caps);
  const steers = (html.match(/data-queue-op="steer" data-queue-id="([^"]+)"/g) || []).map((s) => s.replace(/.*data-queue-id="([^"]+)"/, '$1'));
  ok(S(steers) === S(['q1']) && !/data-queue-op="steer-all"/.test(html), 'a row marked `steerable: false` (a command, a frame VibeSpace typed) has no ⚡, and «Steer all» counts only rows that may join (one ⇒ none drawn)', steers);
  const html2 = ChatInput.queueStripHtml([{ id: 'q1', msgId: 'm1', preview: 'a', kind: 'user' }, { id: 'q2', msgId: 'm2', preview: 'b', kind: 'user' }], caps);
  ok((html2.match(/data-queue-op="steer"/g) || []).length === 2 && verdictOf(/data-queue-op="steer-all"/.test(html2)), 'CONTROL: rows that say nothing keep their ⚡ (codex / agy / acp unchanged)');
  // r18753: a jump's message that has gone over the link to another machine is no longer its wrapper's to take back
  const jumped = (more) => ChatInput.queueStripHtml([{ id: 'j1', msgId: '', preview: '[jump · now] x', kind: 'peer', from: 'worker', steerable: false, ...more }, { id: 'q2', msgId: 'm2', preview: 'b', kind: 'user' }], caps), takes = (h) => ['remove', 'drag'].map((k) => (h.match(new RegExp(k === 'drag' ? 'data-queue-drag="([^"]+)"' : 'data-queue-op="remove" data-queue-id="([^"]+)"', 'g')) || []).length).join();
  ok(takes(jumped({ waits: false, sent: true })) === '1,1' && verdictOf(/data-queue-id="j1" data-queue-own="1"/.test(jumped({ waits: false, sent: true }))) && takes(jumped({ waits: true })) === '2,2', 'a jump that has gone over the link has no «Remove» and no grip, and nothing is put behind it; CONTROL: one that still waits here has both', { sent: takes(jumped({ waits: false, sent: true })), waits: takes(jumped({ waits: true })) });
  const MM = require(path.join(REPO, 'src/message-manager.js'));
  const txt = (why) => (MM.MessageManager || MM).queueOpFailureText({ reason: 'not-steerable', ...(why ? { why } : {}) });
  ok(gateOf(/^VibeSpace's own message runs between turns/.test(txt('origin'))) && gateOf(/^The turn is being stopped/.test(txt('stopping'))) && gateOf(/^This agent has not shown yet/.test(txt('unproven'))) && gateOf(/^A command runs between turns/.test(txt('command'))) && verdictOf(/^A command runs between turns/.test(txt())), 'not-steerable says WHY: VibeSpace\'s own message / the stop settling / an unproven CLI / a command (no why = a command, an older wrapper)', ['origin', 'stopping', 'unproven', 'command', null].map(txt));
});

await guard('§r6 the settle chip tells the truth', () => {
  const MMr = require(path.join(REPO, 'src/message-manager.js'));
  const m = new MMr.MessageManager('s-r6-chip');
  m.processLive({ type: 'user', _fromWebui: true, msgId: 'm-c', message: { role: 'user', content: [{ type: 'text', text: 'C held behind B' }] }, timestamp: new Date().toISOString() });
  m.processLive({ type: 'queue_changed', items: [{ id: 'q1', msgId: 'm-c', preview: 'C', ts: 1, kind: 'user' }], verbs: ['remove', 'steer', 'steer-all', 'reorder', 'edit'] });
  m.processLive({ type: 'queue_settle', state: 'settling', until: Date.now() + 30000, ms: 30000, why: 'handover' });
  const c = () => m.messages.find((x) => x.webuiMsgId === 'm-c');
  const settling = c()?.settling;
  m.processLive({ type: 'queue_settle', state: 'running', why: 'handover' });
  const running = c()?.settling;
  ok(!!settling && settling.why === 'handover' && Number(settling.now) > 0 && Number(settling.until) > settling.now && !!running && running.running === true && !running.until, '(r6) the owed turn\'s init ENDS the settle: «settling» (its why, the hub\'s now + until) → «running» with no deadline — a countdown only while a timer exists', { settling, running });
  const cv = read('src/lib/chat-view.js'), cr = read('src/lib/chat-renderers.js');
  ok(gateOf(/localUntil: Date\.now\(\) \+ \(Number\(fields\.settling\.until\) - Number\(fields\.settling\.now\)\)/.test(cv)) && gateOf(/Number\(settling\.localUntil\) > 0 \? Number\(settling\.localUntil\)/.test(cr)) && !/Number\(settling\.until\) > 0 \? Number\(settling\.until\)/.test(cr), '(r6) the hub-clock law: the browser counts down to `until − now` from the moment the edit arrived (never the hub\'s epoch against its own clock); a restored page shows no seconds');
  const w = read('data/bin/chat-wrapper.js');
  ok(gateOf(/record\('queue_settle', \{ state: 'running', why: 'handover' \}\)/.test(w)) && verdictOf(/why: stopping \? 'stop' : 'handover'/.test(w)), '(r6) the wrapper says «running» at the owed turn\'s init and names WHY a window holds (a Stop or a hand-over)');
});
await guard('§r7 the hook bound is two facts: which hooks the CLI loads AND how many it said started', () => {
  // the wrapper's own census + bound, run over scratch settings (never the box's): HOME / cwd / argv / env are stubs
  const w = read('data/bin/chat-wrapper.js');
  const body = w.slice(w.indexOf('const PROMPT_HOOK_MARGIN_MS'), w.indexOf('let hookTimer = null;'));
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-steer-r7-'));
  const home = path.join(root, 'home'), cwd = path.join(root, 'cwd'), bin = path.join(REPO, 'data/bin');
  fs.mkdirSync(path.join(home, '.claude'), { recursive: true }); fs.mkdirSync(cwd, { recursive: true });
  const hooksOf = (...hs) => JSON.stringify({ hooks: { UserPromptSubmit: [{ hooks: hs }] } });
  const PRODUCT = { type: 'command', command: `"${process.execPath}" ${path.join(bin, 'vibespace-hook.mjs')}`, timeout: 10 };
  const run = ({ settings, argv = [], env = {}, started = 1, src = body }) => {
    fs.writeFileSync(path.join(home, '.claude', 'settings.json'), settings);
    const proc = { env: { HOME: home, ...env }, platform: 'linux', cwd: () => cwd, argv: ['node', 'chat-wrapper.js', 'b.buf', 'm.json', 'claude', ...argv] };
    const f = new Function('fs', 'path', 'os', 'process', '__dirname', 'require', src + '\nreturn { promptHookCensus, promptHookBound };');
    return f(fs, path, { ...os, homedir: () => home }, proc, bin, require).promptHookBound(started);
  };
  try {
    const flag = path.join(root, 'mine.json'); fs.writeFileSync(flag, hooksOf({ type: 'command', command: 'sleep 100', timeout: 120 }));
    const lone = run({ settings: hooksOf(PRODUCT) });
    ok(lone.ms === 15000 && verdictOf(/the product's hook/.test(lone.why)), '(r7) the product-only control: one hook started, the settings name only the product\'s (this install\'s path, timeout 10) ⇒ 15 s', lone);
    const two = run({ settings: hooksOf(PRODUCT), started: 2 });
    ok(two.ms === 605000 && verdictOf(/2 hook\(s\) said started/.test(two.why)), '(r7) TWO hooks started, the settings name one ⇒ the unseen one fails closed: 605 s (r6: 15 s ⇒ the kept frame answered after Stop)', two);
    const remote = run({ settings: hooksOf(PRODUCT), env: { VIBESPACE_REMOTE_SID: 'r-1' } });
    ok(remote.ms === 605000 && verdictOf(/remote session/.test(remote.why)), '(r7) a REMOTE session (its CLI loads the device\'s settings) ⇒ unknown ⇒ 605 s', remote);
    const flagged = run({ settings: hooksOf(PRODUCT), argv: ['--settings', flag], started: 2 });
    ok(flagged.ms === 125000 && verdictOf(/not the product's: its timeout 120 s/.test(flagged.why)), '(r7) a `--settings <file>` in the CLI\'s arguments is READ: its 120 s hook attributed ⇒ 125 s', flagged);
    const inline = run({ settings: hooksOf(PRODUCT), argv: ['--settings=' + hooksOf({ type: 'command', command: 'sleep 1', timeout: 40 })], started: 2 });
    ok(inline.ms === 45000, '(r7) an inline `--settings=<json>` is read too ⇒ its 40 s hook + 5 s', inline);
    // row B-4b24: where the CLI's flags end, by the one rule (src/harnesses/claude-transport.js): a `--` that is a flag's value ends nothing, a bare one makes text of what stands behind it, and a flag typed last without its value names nothing
    const LINES = [['--append-system-prompt', '--', '--settings', flag], ['--', '--settings', flag], ['--settings', flag, '--append-system-prompt'], ['--settings']], bounds = (src) => LINES.map((argv) => run({ settings: hooksOf(PRODUCT), argv, started: 2, src }).ms).join();
    const ends = { now: bounds(body), RED: bounds(anchored(body, '.flagWords(argv);', ".flagWords(argv.slice(0, argv.indexOf('--') < 0 ? argv.length : argv.indexOf('--')));", 'the first bare separator ends the flags')) };
    ok(ends.now === '125000,605000,125000,605000' && ends.RED === '605000,605000,125000,605000', 'a `--settings <file>` behind a flag whose value is `--` is read as the CLI reads it (125 s); behind a separator of its own it is text and is not (the hook nobody named: 605 s); a flag typed last without its value hides no file in front of it (125 s) and names none (605 s), as before; RED, the first bare `--` taken for the end: that file is not read, and the wrapper waits the longest bound', ends);
    const named = run({ settings: hooksOf({ type: 'command', command: 'sleep 125 # vibespace-hook.mjs' }) });
    ok(named.ms === 605000 && !/product's hook/.test(named.why), '(r7) the product\'s hook by IDENTITY, never a name match: `sleep 125 # vibespace-hook.mjs` is a user hook ⇒ its 600 s default + 5 s', named);
    const elsewhere = run({ settings: hooksOf({ type: 'command', command: 'node /var/tmp/some-other-place/vibespace-hook.mjs', timeout: 600 }) });
    ok(elsewhere.ms === 605000 && !/product's hook/.test(elsewhere.why), '(r7) a vibespace-hook.mjs from another path is not the product\'s ⇒ its own 600 s + 5 s', elsewhere);
    const longer = run({ settings: hooksOf({ ...PRODUCT, timeout: 300 }) });
    ok(longer.ms === 305000, '(r7) the product\'s path with timeout 300 ⇒ ITS registered timeout + 5 s (r6 said 15 s)', longer);
    const plugin = run({ settings: hooksOf(PRODUCT), argv: ['--plugin-dir', root] });
    ok(plugin.ms === 605000, '(r7) a `--plugin-dir` (its hooks are its own) ⇒ 605 s', plugin);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
  ok(gateOf(/const b = promptHookBound\(hooksStarted\);/.test(w)) && verdictOf(/promptHooks\.add\(hid\); hooksStarted\+\+;/.test(w)), '(r7) the wrapper arms the bound with the count the CLI said started (r6 read the census alone)');
  ok(gateOf(/function settleStopCopies\(why\) \{\n\s+landRiding\(why\);[\s\S]{0,200}settleCopies\(kept\); settleCopies\(rode\);/.test(w)) && (w.match(/settleStopCopies\(/g) || []).length === 3, '(r7) every frame a Stop touched settles once — kept AND riding (the follow-up took it), at the settle and at the backstop');
});
// ── §8 THE STOP THAT CAME LATE (B-28b1 — the same row as B-1c04; the coordinator's ruling 2026-11-18 «TELL, DO NOT PRETEND») ──
// A frame the CLI still held at Stop runs as a follow-up the wrapper interrupts on its init; on a loaded machine the CLI read that
// second interrupt after its request had left (hosted: settle +57..66 ms). Proven with a STALL PLACED in the stand-in's window — a
// placed by ORDER, never load or a clock (the coordinator's rule): the stand-in reads no stdin line after a follow-up's init until
// its request has left (or its answer was said, or it ended) — so the wrapper's interrupt on that init is read only THEN; the other
// direction gives the follow-up no request at all, so the interrupt is read first and ends it.
// Every follow-up waits for ever unless its interrupt ends it (FOLLOW_MS 600 s) and the tool runs 5 s: Stop ends each run early.
console.log('§8 the Stop that came late: the REAL chat-wrapper over the stand-in CLI, a stall placed in the window');
await guard('§8', async () => {
  const { spawn } = await import('node:child_process');
  const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
  const STAND_IN = path.join(REPO, 'scripts/fixtures/claude-stand-in-cli.cjs');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (fn, ms = 4000) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await sleep(5); } return fn(); };
  const lines = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }) : []);
  // THE RECORD IS SAID AFTER IT IS ON DISK (主开发 r2320, the hosted gates' «late: [] … lateLines: 1»): the wrapper logs «stop late» and
  // «stop settled» while it handles the CLI's chunk, and SAYS the result that carries the fact only at the batch's end, after the
  // durable write (data/bin/chat-wrapper.js endBatch: persistNow, the journal, then stdout — B-5a4d / B-cd4b). So the log runs one
  // write AHEAD of the record by design; the run waits for the RECORD by order, never a clock. STALL: a preload placed in that very
  // window — the wrapper's SAY is held: from the line that carries the chosen text (its STOP_LATE_STALL_AT-th copy) every line it
  // says waits until THE RUN RELEASES IT (a file the run writes, STOP_LATE_STALL_RELEASE — never a duration, 主开发 r2870), then all go
  // out in their order — the hosted symptom made at will. A held SAY, never a blocked
  // write: a blocked durable write made the red control hang on how the CLI's lines met the wrapper (its result and its idle word
  // in ONE chunk: the settle is logged before the record is said; in TWO: the record is said before the settle is logged, and the
  // release's read is right). The held say opens the same window either way.
  const STALL = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vs-stop-late-stall-')), 'stall-say.cjs');
  fs.writeFileSync(STALL, [
    "'use strict';",
    "const fs = require('fs'), out = process.stdout, write = out.write.bind(out), E = process.env;",
    "const TEXT = E.STOP_LATE_STALL_TEXT || '', AT = Number(E.STOP_LATE_STALL_AT) || 1, MARK = E.STOP_LATE_STALL_MARK || '', RELEASE = E.STOP_LATE_STALL_RELEASE || '';",
    "let seen = 0, state = 0, q = [];   // 0 not yet · 1 holding · 2 let go",
    "out.write = function (chunk, ...a) {",
    "  if (state === 1) { q.push([chunk, a]); return true; }",
    "  if (state === 0 && TEXT) {",
    "    const s = String(chunk); for (let i = s.indexOf(TEXT); i >= 0; i = s.indexOf(TEXT, i + 1)) seen++;",
    "    if (seen >= AT) { state = 1; q.push([chunk, a]); if (MARK) fs.writeFileSync(MARK, 'held');",
    "      const poll = setInterval(() => { if (RELEASE && fs.existsSync(RELEASE)) { clearInterval(poll); state = 2; for (const [c, x] of q) write(c, ...x); q = []; } }, 10); return true; }",
    "  }",
    "  return write(chunk, ...a);",
    "};",
  ].join('\n') + '\n');
  process.on('exit', () => { try { fs.rmSync(path.dirname(STALL), { recursive: true, force: true }); } catch { } });   // the stall's folder is the run's own
  const run = async (wrapperPath, label, env, { secondStop = false, stall = null, oldWait = false } = {}) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-stop-late-' + label + '-'));
    const dlv = path.join(dir, 'delivered.jsonl');
    const w = spawn(process.execPath, [...(stall ? ['-r', STALL] : []), wrapperPath, path.join(dir, 's.buf'), path.join(dir, 's.json'), process.execPath, STAND_IN], { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, STAND_IN_DELIVERED: dlv, STAND_IN_LONG_MS: '5000', STAND_IN_RELEASE_FILE: path.join(dir, 'tool-never-released'), VIBESPACE_SKIP_AGENT_HOOKS: '1', ...env, ...(stall ? { STOP_LATE_STALL_TEXT: stall.text, STOP_LATE_STALL_AT: String(stall.at), STOP_LATE_STALL_RELEASE: path.join(dir, 'release'), STOP_LATE_STALL_MARK: path.join(dir, 'held') } : {}) } });
    const recs = []; let lb = '';
    w.stdout.setEncoding('utf8');
    w.stdout.on('data', (d) => { lb += d; let i; while ((i = lb.indexOf('\n')) >= 0) { const l = lb.slice(0, i); lb = lb.slice(i + 1); try { recs.push(JSON.parse(l)); } catch { } } });
    const log = () => { try { return fs.readFileSync(path.join(dir, 'chat-wrapper.log'), 'utf8'); } catch { return ''; } };
    // EVERY STEP ENDS ON ITS FACT (主开发 r3297, B-3dbd): each wait below is for the state the next step needs, bounded at 30 s; the
    // first that does not come is NAMED in the result (`missed`, red in the BY ORDER leg) — the release gave them 3–6 s and went on
    // regardless, so on the loaded pod a late step changed the scene (the Stop after the tool had ended) and the run judged THAT
    let missed = null;
    const step = async (name, fn, ms = 30000) => { if (missed) return false; const got = await until(fn, ms); if (!got) missed = name; return got; };
    try {
      await step('the wrapper wrote its session file', () => fs.existsSync(path.join(dir, 's.json')));
      // the tool runs until the Stop's interrupt ends the turn (LONGER- + a release file nobody writes): the Stop lands while it runs on
      // every run, whatever the load — the release's tool ran 5 s, the window the Stop had to fall into
      w.stdin.write(ad.formatChatInput('TOOL-A LONGER- run a slow command', 'm-a').stdinPayload + '\n');
      await step('the tool_use record', () => recs.some((r) => r.type === 'assistant' && JSON.stringify(r.message?.content || []).includes('"tool_use"')));
      w.stdin.write(ad.formatChatInput('MARK-B handed while the tool runs', 'm-b', { steer: true }).stdinPayload + '\n');
      await step('the handover (handed)', () => recs.some((r) => r.type === 'input_handover' && r.state === 'handed'));
      const n0 = recs.length;   // what was said before the Stop: the settle's own line is read after it
      w.stdin.write(ad.formatInterrupt() + '\n');
      // a SECOND Stop pressed while the follow-up runs (its init came, its result not yet): the window is rebuilt around it
      if (secondStop && await step('the follow-up\'s init (the second Stop\'s moment)', () => recs.filter((r) => r.type === 'system' && r.subtype === 'init').length >= 2)) w.stdin.write(ad.formatInterrupt() + '\n');
      await step('the log\'s «stop settled»', () => /stop settled/.test(log()));
      // BY ORDER (r2323), never a clock: after «stop late» in the log, the result record that carries the late mark; else the
      // line the window SETTLED at (the CLI's idle word, said after the follow-up's result; a result where the CLI says no state
      // word). The deadline only names a failure (byOrder 'DEADLINE'). `oldWait` is the release's 20 ms — the RED controls
      let byOrder = 'off';
      // THE HOLD IS PLACED AND RELEASED BY THIS RUN (主开发 r2870), never a timer: a RED control reads the release's way (20 ms after
      // the log's settle) and NEVER releases, so the held record cannot come — it misses it by the placed cause on every run; it then
      // waits, by order, for the hold's mark (the hold was reached). A run read by order releases the hold once it stands.
      if (oldWait) { await sleep(20); if (stall) await until(() => fs.existsSync(path.join(dir, 'held')), 15000); }
      else {
        if (stall && await until(() => fs.existsSync(path.join(dir, 'held')), 15000)) fs.writeFileSync(path.join(dir, 'release'), 'go');
        const lg0 = log();
        const said = /stop late: /.test(lg0) ? (r) => r.type === 'result' && r.webui_stop_late
          : /stop settled \(result\)/.test(lg0) ? (r) => r.type === 'result'
          : (r) => r.type === 'system' && r.subtype === 'session_state_changed' && r.state === 'idle';
        byOrder = (await until(() => recs.slice(n0).some(said), 15000)) ? 'read' : 'DEADLINE';
      }
      const lg = log(), d1 = lg.indexOf('interrupt: dropped'), d2 = d1 < 0 ? -1 : lg.indexOf('interrupt: dropped', d1 + 1);
      const endAt = lg.indexOf('stop late: ') >= 0 ? lg.indexOf('stop late: ') : lg.indexOf('stop settled');   // the result's judgement, else the settle after it
      return { byOrder: missed ? `MISSED ${missed}` : byOrder, results: recs.filter((r) => r.type === 'result').length, ...(stall ? { held: fs.existsSync(path.join(dir, 'held')) } : {}), recs: recs.filter((r) => r.type !== '_stdin_ack'), late: recs.filter((r) => r.type === 'result' && r.webui_stop_late).map((r) => r.webui_stop_late), requests: lines(dlv).filter((d) => d.how === 'request').length, settled: /stop settled/.test(lg), lateLines: (lg.match(/stop late: /g) || []).length, secondBeforeResult: d2 >= 0 && endAt >= 0 && d2 < endAt };
    } finally { try { w.kill('SIGKILL'); } catch { } fs.rmSync(dir, { recursive: true, force: true }); }
  };
  // RED CONTROLS: wrapper copies — one that NEVER LOOKS (the release's: the follow-up is not marked), one whose rebuilt window on a
  // second Stop DROPS the mark
  const cwSrc = read('data/bin/chat-wrapper.js');
  const MARK = "        stopping.followRun = { n: stopping.follows, answered: false };   // B-28b1: judged at its result (stopLateOf)\n";
  const CARRY = ', followRun: stopping ? stopping.followRun || null : null }; armBound(); }';
  ok(cwSrc.split(MARK).length === 2 && cwSrc.split(CARRY).length === 2, '§8 ANCHORS: the follow-up\'s mark and the rebuilt window\'s carry, each spelled once (a missing anchor builds no control: RED by name)');
  const ctlDirs = [];
  const mutantWrapper = (tag, src) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-stop-late-ctl-' + tag + '-')); ctlDirs.push(d);
    fs.mkdirSync(path.join(d, 'data', 'bin'), { recursive: true });
    fs.symlinkSync(path.join(REPO, 'src'), path.join(d, 'src'));
    fs.writeFileSync(path.join(d, 'data', 'bin', 'chat-wrapper.js'), src);
    return path.join(d, 'data', 'bin', 'chat-wrapper.js');
  };
  const TOK = "  const tokens = sum(result && result.usage, ['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens']);\n";
  ok(cwSrc.split(TOK).length === 2, '§8 ANCHOR: the follow-up\'s own tokens (its result\'s usage), spelled once');
  const LANE = path.join(REPO, 'data/bin/chat-wrapper.js'), BLIND = mutantWrapper('blind', cwSrc.replace(MARK, '')), DROPS = mutantWrapper('drops', cwSrc.replace(CARRY, ' }; armBound(); }'));
  const SINCE = mutantWrapper('since', cwSrc.replace(TOK, "  const tokens = Object.values((result && result.model_usage_since_last_result) || {}).reduce((a, v) => a + sum(v, ['inputTokens', 'outputTokens', 'cacheReadInputTokens', 'cacheCreationInputTokens']), 0);\n"));
  // every follow-up waits for ever unless its interrupt ends it (FOLLOW_MS 600 s): the ORDER is the stand-in's own steps
  const LATE = { STAND_IN_FOLLOW_REQ_MS: '12', STAND_IN_FOLLOW_HOLD_UNTIL: 'request', STAND_IN_FOLLOW_MS: '600000' };
  const ONTIME = { STAND_IN_FOLLOW_MS: '600000' };   // no request at all: the interrupt is read first and ends the follow-up
  const AGENT = { ...ONTIME, STAND_IN_FOLLOW_AGENT_TOKENS: '900' };
  // the stalls: the SAY of the record that carries the late mark · of the follow-up's result (a run's second result)
  const LATE_SAY = { text: '"webui_stop_late"', at: 1 }, SETTLE_SAY = { text: '"type":"result"', at: 2 };
  let L, A, E, O, C, T2, M2, V, G, GS, K1, K2, K3, K4;
  try {
    [L, A, E, O, C, T2, M2, V, G, GS, K1, K2, K3, K4] = (await Promise.allSettled([
      run(LANE, 'late', LATE),                                                                                  // the request left, THEN the interrupt read
      run(LANE, 'answered', { ...LATE, STAND_IN_FOLLOW_REQ_MS: '5', STAND_IN_FOLLOW_ANSWER_MS: '10', STAND_IN_FOLLOW_HOLD_UNTIL: 'answer' }),   // …the model spoke, THEN
      run(LANE, 'ran', { ...LATE, STAND_IN_FOLLOW_REQ_MS: '5', STAND_IN_FOLLOW_ANSWER_MS: '10', STAND_IN_FOLLOW_MS: '40', STAND_IN_FOLLOW_HOLD_UNTIL: 'end' }),   // …it ended, THEN
      run(LANE, 'ontime', ONTIME),                                                                              // the other way: no request at all, the interrupt read first
      run(BLIND, 'blind', LATE),                                                                                // RED CONTROL: never looks
      run(LANE, 'second', { ...LATE, STAND_IN_FOLLOW_HOLD_INTERRUPTS: '2' }, { secondStop: true }),            // a second Stop during the follow-up (held by count)
      run(DROPS, 'drops', { ...LATE, STAND_IN_FOLLOW_HOLD_INTERRUPTS: '2' }, { secondStop: true }),            // RED CONTROL: the rebuild drops the mark
      run(LANE, 'old', { ...LATE, STAND_IN_CLI_VERSION: '2.1.308' }),                                           // a CLI before the per-result count: its `usage`
      run(LANE, 'agent', AGENT),                                                                                // on time, but an agent's tokens in the since-last count
      run(SINCE, 'since', AGENT),                                                                               // RED CONTROL: the since-last count tells falsely
      run(LANE, 'stall-old', LATE, { stall: LATE_SAY, oldWait: true }),                                         // RED CONTROL: the late record's say held, the release's 20 ms read
      run(LANE, 'stall-new', LATE, { stall: LATE_SAY }),                                                        // …the same stall, read by order
      run(LANE, 'settle-old', ONTIME, { stall: SETTLE_SAY, oldWait: true }),                                    // RED CONTROL: nothing late, the follow-up's result's say held, 20 ms
      run(LANE, 'settle-new', ONTIME, { stall: SETTLE_SAY }),                                                   // …the same stall, read by order (the settle's line)
    ])).map((x) => { if (x.status === 'rejected') throw x.reason; return x.value; });   // every run ends (its finally kills its pair) before a throw
  } finally { for (const d of ctlDirs) fs.rmSync(d, { recursive: true, force: true }); }
  const rowsOf = (recs, live) => { const mm = createMessageManager('claude', 'stop-late'); if (live) { for (const r of recs) mm.processLive(r); } else mm.convertHistory(recs); return mm.messages.filter((m) => m.content?.[0]?.stopLate).map((m) => ({ status: m.status, text: m.content[0].text, late: m.content[0].stopLate })); };
  const S8 = (x) => ({ late: x.late, requests: x.requests, settled: x.settled, lateLines: x.lateLines, results: x.results, byOrder: x.byOrder, ...(x.held !== undefined ? { held: x.held } : {}) });
  // (the two RED controls read the release's way, byOrder 'off' by design; a step they MISSED is named here like every run's)
  const offOrder = Object.entries({ L, A, E, O, C, T2, M2, V, G, GS, K2, K4, K1, K3 }).filter(([k, x]) => x.byOrder !== (k === 'K1' || k === 'K3' ? 'off' : 'read')).map(([k, x]) => k + ': ' + x.byOrder);
  ok(offOrder.length === 0, '§8 BY ORDER (r2323): every step of every run came (r3297: each waited on its fact, none named missed) and every run read the record it waits for — the result carrying the late mark, else the line the window settled at (none met the deadline)', offOrder);
  ok(K2.held === true && gateOf(K2.settled) && K2.lateLines === 1 && K2.late.length === 1 && K2.late[0].how === 'billed', '§8 THE RECORD BY ORDER (r2320): the SAY of the record that carries the late fact HELD (a stall placed between the logged fact and the said record) — the run still reads the fact off the record', S8(K2));
  ok(K1.held === true && gateOf(K1.settled) && K1.lateLines === 1 && K1.late.length === 0, '§8 RED CONTROL: the same stall read the release\'s way (20 ms after the log\'s settle) misses the record — «late: [] · lateLines: 1», the hosted gates\' symptom made at will', S8(K1));
  ok(K4.held === true && gateOf(K4.settled) && K4.lateLines === 0 && K4.late.length === 0 && K4.results >= 2, '§8 THE SETTLE\'S LINE BY ORDER (r2323): nothing late, the SAY of the follow-up\'s result HELD — the run reads past it (the CLI\'s idle word comes after it) before «nothing late» is judged', S8(K4));
  ok(K3.held === true && gateOf(K3.settled) && K3.lateLines === 0 && K3.results === 1, '§8 RED CONTROL: the same stall read the release\'s way — «nothing late» judged before the follow-up\'s result was read', S8(K3));
  console.log(`    §8 agent tokens only — ${G.late.length} told (the since-last copy: ${GS.late.length})`);
  console.log(`    §8 leaked follow-ups (told) — late ${L.requests} (${L.late.length}) · answered ${A.requests} (${A.late.length}) · ran ${E.requests} (${E.late.length}) · on time ${O.requests} (${O.late.length}) · blind ${C.requests} (${C.late.length}) · second Stop ${T2.requests} (${T2.late.length}) · drops ${M2.requests} (${M2.late.length}) · 2.1.308 ${V.requests} (${V.late.length})`);
  ok(gateOf(L.settled) && L.requests === 1 && L.late.length === 1 && L.late[0].follow === 1 && L.late[0].how === 'billed' && L.late[0].cut === true && L.late[0].tokens > 0 && L.lateLines === 1,
    '§8 the follow-up\'s request LEFT, THEN the CLI read the second interrupt (the stall placed by order) ⇒ the stop-late fact rides ITS result (billed, cut off), one log line', S8(L));
  ok(A.requests === 1 && A.late.length === 1 && A.late[0].how === 'answered' && A.late[0].cut === true, '§8 …the model answered before the interrupt was read ⇒ the fact says answered (cut off)', S8(A));
  ok(E.requests === 1 && E.late.length === 1 && E.late[0].how === 'answered' && E.late[0].cut === false, '§8 …the follow-up RAN TO ITS END before the interrupt was read ⇒ the fact says so (not cut off)', S8(E));
  ok(gateOf(O.settled) && O.requests === 0 && O.late.length === 0 && O.lateLines === 0, '§8 the other way (the follow-up sends no request at all; the interrupt is read first and ends it): nothing reached the model and NOTHING is told — no false alarm', S8(O));
  ok(gateOf(C.settled) && C.requests === 1 && C.late.length === 0 && C.lateLines === 0, '§8 RED CONTROL: the wrapper that never looks (the release\'s) — the same leaked request, and it reports a clean stop', S8(C));
  ok(gateOf(T2.settled) && gateOf(T2.secondBeforeResult) && T2.requests === 1 && T2.late.length === 1 && T2.late[0].how === 'billed', '§8 a SECOND Stop pressed while the follow-up runs (the wrapper saw it before the result — the stand-in held by count) rebuilds the window — the follow-up is still judged at its result and told', { ...S8(T2), secondBeforeResult: T2.secondBeforeResult });
  ok(gateOf(M2.secondBeforeResult) && M2.requests === 1 && M2.late.length === 0, '§8 RED CONTROL: a rebuild that drops the follow-up\'s mark — the second Stop (seen before the result) loses the fact', { ...S8(M2), secondBeforeResult: M2.secondBeforeResult });
  ok(V.requests === 1 && V.late.length === 1 && V.late[0].how === 'billed' && V.late[0].tokens > 0, '§8 a CLI before the per-result count (2.1.308): its result\'s own usage says it, as on every version', S8(V));
  ok(G.requests === 0 && G.late.length === 0 && G.lateLines === 0, '§8 an agent\'s tokens in the since-last count (the follow-up itself sent nothing) tell NOTHING — the follow-up\'s own usage is empty', S8(G));
  ok(GS.requests === 0 && GS.late.length === 1, '§8 RED CONTROL: a wrapper that reads the since-last count tells «billed» for a follow-up that sent nothing', S8(GS));
  const rL = rowsOf(L.recs, true), rR = rowsOf(L.recs, false);
  ok(rL.length === 1 && rL[0].status === 'interrupted' && rL[0].text === 'Interrupted' && rL[0].late.cut === true && JSON.stringify(rL) === JSON.stringify(rR),
    '§8 the page says it ONCE, in that Stop\'s own «Interrupted» line — live and after a reload the same (the fact rides the turn\'s record)', { live: rL, reload: rR });
  const rE = rowsOf(E.recs, false);
  ok(rE.length === 1 && rE[0].status === 'interrupted' && rE[0].late.cut === false && rE[0].late.own === true && rE[0].text === '', '§8 …a follow-up that ran to its end gets the line as a row of its own (no «Interrupted» to stand beside) — the stored row holds NO words: the renderer says them in the reader\'s language', rE);
  // the result shapes no recording shows, judged on the record alone: no subtype ⇒ its own row (it draws none); success with
  // is_error ⇒ ONE row, the error row's (never the own row beside it)
  const lone = (rec) => rowsOf([{ type: 'result', session_id: 'stop-late', ...rec }], false);
  // the turn's meta (system/turn_duration) rides the follow-up's own answer, never the Stop's own late row after it
  const mmT = createMessageManager('claude', 'stop-late-meta');
  mmT.convertHistory([{ type: 'assistant', message: { id: 'msg_t1', role: 'assistant', content: [{ type: 'text', text: 'the answer' }] } }, { type: 'result', subtype: 'success', is_error: false, session_id: 'x', webui_stop_late: { follow: 1, how: 'answered', cut: false } }, { type: 'system', subtype: 'turn_duration', duration_ms: 1234, message_count: 2 }]);
  const metaOn = mmT.messages.filter((m) => m.meta && m.meta.turn).map((m) => (m.content?.[0]?.stopLate ? 'late-row' : m.role));
  ok(JSON.stringify(metaOn) === JSON.stringify(['assistant']), '§8 the turn\'s meta (its duration) rides the follow-up\'s answer, never the Stop\'s own late row — the skip reads the mark on the record', metaOn);
  ok(verdictOf(read('src/lib/chat-renderers.js').includes("if (late && late.own) { const lel = this.appendSystem(stopLateLine(late));")), '§8 WIRING: the renderer draws the own row\'s words keyed on the record\'s `own` mark (the stored row holds none)');
  const noSub = lone({ is_error: false, webui_stop_late: { follow: 1, how: 'billed', cut: true, tokens: 9 } }), errOk = lone({ subtype: 'success', is_error: true, webui_stop_late: { follow: 1, how: 'answered', cut: false } });
  ok(noSub.length === 1 && noSub[0].late.own === true && noSub[0].text === '' && errOk.length === 1 && !errOk[0].late.own && errOk[0].status === 'error', '§8 a result with NO subtype carrying the fact gets its own row (it draws none); a success with is_error says it once, on its error row', { noSub, errOk });
  ok(rowsOf(O.recs, false).length === 0 && rowsOf(C.recs, false).length === 0, '§8 …and nothing is drawn where nothing was told');
  const CR = read('src/lib/chat-renderers.js'), ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  const CUT = 'The Stop arrived after the message handed in earlier had already gone to the model — it was cut off at once, and it may be billed';
  const RAN = 'The Stop arrived after the message handed in earlier had already gone to the model — it was answered before the Stop reached it, and it is billed';
  ok(gateOf(CR.includes(`t('${CUT}')`)) && gateOf(CR.includes(`t('${RAN}')`)) && verdictOf(CR.includes("if (late) { const line = document.createElement('div'); line.className = 'chat-system chat-stop-late'; line.textContent = stopLateLine(late); el.appendChild(line); }")),
    '§8 WIRING: the renderer says the fact through t() beside «Interrupted» (or as its own line) — never a toast, never a For-you item');
  ok(verdictOf([ZH, JA].every((D) => D.includes(`  "${CUT}": "`) && D.includes(`  "${RAN}": "`))), '§8 …in zh and ja');
  ok(gateOf(cwSrc.includes("msg.message?.model !== '<synthetic>') stopping.followRun.answered = true;")) && gateOf(cwSrc.includes("const tokens = sum(result && result.usage, ['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens']);")) && !/stopLateOf[\s\S]{0,1200}model_usage_since_last_result\s*;/.test(cwSrc),
    '§8 WIRING: the follow-up\'s OWN tokens only — its result\'s usage (a background agent\'s calls are in the since-last count, never in it), and a <synthetic> record is no answer');
});
await guard('§8 (B-fcd6) once this CLI has named a frame, a follow-up init without the names took NONE — the rider the model read lands', () => {
  const w = read('data/bin/chat-wrapper.js');
  const cut = (from, to, name) => {
    const a = w.indexOf(from), b = a < 0 ? -1 : w.indexOf(to, a);
    if (a < 0 || b < 0) throw new Error(`the anchor of the control «${name}» is not in the source`);
    return w.slice(a, b);
  };
  const SRC = cut('let initNamesSeen = false;', '/** EVERY FRAME A STOP TOUCHED SETTLES ONCE', 'the wrapper slice');
  const build = (src) => new Function('stopping', 'copies', 'record', 'settleCopies', 'log', 'const doubts = new Map();\n' + src + '\nreturn { initNames, noteInitNames, noteFollowUpNames, noteWindowRecord, landRiding };');
  const swap = (src, from, to, name) => { if (!src.includes(from)) throw new Error(`the anchor of the control «${name}» is not in the source`); return src.replace(from, to); };
  // THE MEASUREMENT FIRST — the real CLI, recorded through the real wrapper (lane claude-steer-inject r5): the init of a turn that
  // took a stamped frame names it; the init of a turn that took none leaves the field OUT (never []); read IN ORDER, as the
  // wrapper reads them, an omission before this process saw a naming init cannot say (null), after it says «none» ([])
  for (const v of ['2.1.308-stamped', '2.1.312-stamped', '2.1.312-frames']) {
    const inits = read(`scripts/fixtures/claude-cli/${v}.jsonl`).split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((r) => r && r.type === 'system' && r.subtype === 'init');
    const f = build(SRC)({ named: new Set() }, new Map(), () => { }, () => { }, () => { });
    const read2 = [], seenAt = [];
    let seen = false;
    for (const r of inits) { read2.push(S(f.initNames(r, seen))); f.noteInitNames(r); if (Array.isArray(r.user_message_uuids) && r.user_message_uuids.length) seen = true; seenAt.push(seen); }
    const first = inits.findIndex((r) => Array.isArray(r.user_message_uuids));
    const want = inits.map((r, i) => Array.isArray(r.user_message_uuids) ? S(r.user_message_uuids) : (first >= 0 && i > first ? '[]' : 'null'));
    // the reader's should: a recording that lost its naming init would make every expected value «null» and still agree — the
    // stamped recordings MUST witness and then omit (the post-witness «[]» half on real data); the frames recording names nothing
    const proves = v.endsWith('-stamped') ? first >= 0 && read2.slice(first + 1).includes('[]') : first === -1 && read2.every((x) => x === 'null');
    ok(gateOf(proves) && inits.length >= 2 && gateOf(inits.every((r) => !Array.isArray(r.user_message_uuids) || r.user_message_uuids.length > 0)) && S(read2) === S(want),
      `${v} (the real CLI, recorded): no init writes an empty list; read in order, an omission before the first naming init cannot say, after it says «none» (${read2.join(' ')})`, { read2, want });
  }
  const PURE = [[{}, false, 'null'], [{}, true, '[]'], [{ user_message_uuids: ['u-1', 2] }, false, '["u-1","2"]'], [{ user_message_uuids: [] }, false, '[]'], [{ claude_code_version: '2.1.312' }, false, 'null']];
  const helpers = build(SRC)({ named: new Set() }, new Map(), () => { }, () => { }, () => { });
  const pureBad = PURE.filter(([m, seen, want]) => S(helpers.initNames(m, seen)) !== want);
  ok(!pureBad.length, 'PURE initNames(init, witnessed): a list is read as written; no list ⇒ [] only with the witness, else null — a version alone proves nothing', pureBad);
  // the Stop window's judgment, the REAL helpers over the wrapper's state (stubbed): rider m-b (its copy stamped u-b) rode the
  // tool result at Stop, the CLI started follow-up(s) the window interrupted on the init, the window settles
  const judge = (src, inits, { witness = true, witnessWith = ['u-a'], records = [] } = {}) => {
    const recs = [];
    const stopping = { riding: ['m-b'], follows: inits.length, namesSaid: false, named: new Set(), kept: [] };
    const f = build(src)(stopping, new Map([['m-b', { cliUuid: 'u-b' }]]), (type, o) => recs.push({ type, ...o }), () => { }, () => { });
    if (witness) f.noteInitNames({ type: 'system', subtype: 'init', claude_code_version: '2.1.312', user_message_uuids: witnessWith });   // the session's first turn: a stamped frame, named
    for (const r of records) f.noteWindowRecord(r);   // records the CLI wrote on stdout inside the Stop window
    for (const m of inits) { f.noteInitNames(m); f.noteFollowUpNames(m); }
    f.landRiding('idle');
    return recs.filter((r) => r.type === 'input_handover' && r.state === 'landed').flatMap((r) => r.msg_ids);
  };
  const TASK = { type: 'system', subtype: 'init', claude_code_version: '2.1.312' };   // a background task-notification follow-up: it took no stamped frame
  ok(S(judge(SRC, [TASK])) === '["m-b"]', 'the verifier\'s case (r4, pre-existing): this CLI named a frame before, and the only follow-up\'s init leaves the names out ⇒ the rider the model read LANDS (it was drawn «Unread when stopped»)', judge(SRC, [TASK]));
  ok(S(judge(SRC, [TASK], { witness: false })) === '[]', 'a CLI that never named a frame (scripts/fixtures/claude-race-cli.cjs: 2.1.312 by its word, no names — test-claude-steer-chrome ⑮ «riding is not landed») ⇒ the rider stays kept');
  ok(S(judge(SRC, [{ ...TASK, user_message_uuids: ['u-b'] }])) === '[]', 'a follow-up that NAMES the rider (the CLI still held it) ⇒ kept, as before');
  ok(S(judge(SRC, [TASK, { ...TASK, user_message_uuids: ['u-b'] }])) === '[]', 'two follow-ups, one naming none and one naming the rider ⇒ kept (every follow-up\'s names are judged together)');
  ok(S(judge(SRC, [TASK], { witnessWith: [] })) === '[]', 'the reader\'s should: an init with an EMPTY list is no witness — the follow-up that names nothing keeps the rider');
  ok(S(judge(SRC, [TASK], { records: [{ type: 'user', uuid: 'u-b', message: { role: 'user', content: '[Request interrupted by user]' } }] })) === '[]' && S(judge(SRC, [TASK], { records: [{ type: 'attachment', attachment: { type: 'queued_command', source_uuid: 'u-b' } }] })) === '[]',
    '主开发 11:12Z, the row\'s condition (1): a user record or an attachment the CLI writes inside the Stop window carrying the rider\'s stamp keeps it, whatever the follow-up\'s init omitted');
  // RED CONTROLS, each anchored on a line of the slice (a missing anchor fails by name)
  const r4 = swap(SRC, '  return seen ? [] : null;\n', '  return null;\n', 'the r4 rule');
  ok(S(judge(r4, [TASK])) === '[]', 'RED CONTROL the midturn-order r4 rule (no list ⇒ unknown) leaves the read rider kept');
  const noWitness = swap(SRC, '  return seen ? [] : null;\n', '  return [];\n', 'no witness');
  ok(S(judge(noWitness, [TASK], { witness: false })) === '["m-b"]', 'RED CONTROL a rule without the witness (every omission = none — this commit\'s first cut, keyed on the version) calls the race CLI\'s still-held rider read');
  const emptyWitness = swap(SRC, '  if (Array.isArray(msg.user_message_uuids) && msg.user_message_uuids.length) initNamesSeen = true;\n', '  if (Array.isArray(msg.user_message_uuids)) initNamesSeen = true;\n', 'an empty list witnesses');
  ok(S(judge(emptyWitness, [TASK], { witnessWith: [] })) === '["m-b"]', 'RED CONTROL a witness that takes an EMPTY list lands the rider');
  const blindWindow = swap(SRC, "  for (const u of [msg.uuid, msg.attachment && msg.attachment.source_uuid]) if (typeof u === 'string' && u) stopping.named.add(u);\n", '', 'the window records');
  ok(S(judge(blindWindow, [TASK], { records: [{ type: 'user', uuid: 'u-b' }] })) === '["m-b"]', 'RED CONTROL a wrapper blind to the window\'s records lands a rider the CLI wrote it still held');
  // THE WIRING: every init line feeds the witness; the Stop window's follow-up branch asks noteFollowUpNames(msg) — the ONE
  // writer of namesSaid (dropHeldForStop only carries the flag over into a second Stop's window)
  const branch = cut('      else if (stopping && stopping.held > 0) {', '      } else if (cliOwesTurn) {', 'the follow-up branch');
  ok(gateOf(/\n\s+noteFollowUpNames\(msg\);/.test(branch)) && (w.match(/noteFollowUpNames\(msg\);/g) || []).length === 1 && (w.match(/stopping\.namesSaid = true/g) || []).length === 1
    && (w.match(/namesSaid = /g) || []).length === 1 && (w.match(/if \(msg\.type === 'system' && msg\.subtype === 'init'\) noteInitNames\(msg\);/g) || []).length === 1
    && gateOf(w.includes("    if (stopping && (msg.type === 'user' || msg.type === 'attachment')) noteWindowRecord(msg);")) && verdictOf(/function startChild\(\) \{\n  reconnectTimer = null;\n  if \(!OFFSET_MODE\) initNamesSeen = false;/.test(w)),
    'the wiring: every init feeds the witness; the follow-up branch (inside the Stop window, before the owed-turn branch) calls noteFollowUpNames(msg), the ONE writer of namesSaid');
});
// ── §8b THE STOP REACHES THE CLI FIRST (主开发 r5172; test-claude-steer-chrome §A ③'s hosted red, rows B-1217 / B-28b1) — and
// law 6 (r5357): NOTHING BETWEEN A PERSON's STOP AND ITS INTERRUPT WAITS ON A DISK. 2.369.420's wrapper wrote the handed records
// (renamed after an fsync) inside the Stop's drop, before the interrupt went on; the drop also logged its own line (a stat and an
// append), unlinked the dropped frames' kept files, and a Stop line that asked a receipt had it written first. PLACED, each: the
// wrapper's FIRST such call after the run arms the hold waits until THIS RUN releases it (never a clock) — the hold's mark names the
// file it held: the WITNESS that the hold was in force (r5135 law 1). The run releases on the first of two facts: the CLI READ the
// interrupt (the stand-in's own capture of its stdin), or the tool's turn went on without it and its result CARRIED the handed frame
// to the model (the stand-in's record) — the B-28b1 law's red. Each call's RED CONTROL is a copy with that call where it stood.
// THE WITNESS READS ITS FACT WHERE IT STANDS (主开发 r6272, train 2.369.426's third proof: §8b's witness and its red read «no held file»
// on a first try, every product fact standing): the hold makes its mark EMPTY and then writes the name, and a read between the two
// parses nothing — so each scene waits for a mark that NAMES its file, under a named bound, and is red by that name when it never
// stands. PLACED AT WILL below: a stall between the mark's creation and its name (SYNC_HOLD_MARK_STALL_MS).
console.log('§8b the Stop reaches the CLI before any of its road\'s file calls: the REAL chat-wrapper over the stand-in CLI, each call HELD');
await guard('§8b', async () => {
  const { spawn } = await import('node:child_process');
  const STAND_IN = path.join(REPO, 'scripts/fixtures/claude-stand-in-cli.cjs');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (fn, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await sleep(5); } return !!fn(); };
  const lines = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }) : []);
  const own = [];
  process.on('exit', () => { for (const d of own) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } });   // this run's folders
  const holdDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-stop-sync-hold-'));
  process.on('exit', () => { try { fs.rmSync(holdDir, { recursive: true, force: true }); } catch { } });   // the hold's folder is the run's own
  const HOLD = path.join(holdDir, 'hold-call.cjs');
  // THE HOLD: SYNC_HOLD_KIND names the one call it takes — 'handed' (the fsync of a handed records file), 'droplog' (an append to the
  // wrapper's log of the Stop drop's own line), 'kept' (an unlink inside the kept-files folder, <buf>.img), 'receipt' (a write of the
  // receipts file)
  fs.writeFileSync(HOLD, [
    "'use strict';",
    "const fs = require('fs'), path = require('path'), E = process.env, ARM = E.SYNC_HOLD_ARM || '', MARK = E.SYNC_HOLD_MARK || '', REL = E.SYNC_HOLD_RELEASE || '', KIND = E.SYNC_HOLD_KIND || 'handed';",
    "const paths = new Map(), open = fs.openSync;",
    "fs.openSync = function (p, ...a) { const fd = open.call(fs, p, ...a); try { paths.set(fd, String(p)); } catch (e) { } return fd; };",
    "let done = false, chunk = false;",
    "if (E.SYNC_HOLD_CHUNK) { const si = process.stdin, emit = si.emit; si.emit = function (ev, d, ...a) { if (ev === 'data') { const t = String(d); if (t.includes('\"subtype\":\"interrupt\"') && t.includes(E.SYNC_HOLD_CHUNK)) chunk = true; } return emit.call(this, ev, d, ...a); }; }   // the WITNESS: the Stop and the later frame in ONE stdin chunk",
    "const hold = (file) => {",
    "  done = true;",
    "  const text = JSON.stringify({ file: String(file || ''), chunk }), stall = Number(E.SYNC_HOLD_MARK_STALL_MS) || 0;",
    "  try { if (!stall) fs.writeFileSync(MARK, text); else { const fd = fs.openSync(MARK, 'w'); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, stall); fs.writeSync(fd, text); fs.closeSync(fd); } } catch (e) { }   // r6272 (2): the stall, placed in the witness's window",
    "  const sab = new Int32Array(new SharedArrayBuffer(4)), end = Date.now() + 30000;   // the run releases it; 30 s only names a run that never did",
    "  while (!fs.existsSync(REL) && Date.now() < end) Atomics.wait(sab, 0, 0, 10);",
    "};",
    "const armed = () => !done && ARM && fs.existsSync(ARM);",
    "const realSync = fs.fsyncSync, realAppend = fs.appendFileSync, realUnlink = fs.unlinkSync, realWrite = fs.writeFileSync;",
    "fs.fsyncSync = function (fd) { if (KIND === 'handed' && armed() && /[\\\\/]handed[\\\\/]/.test(paths.get(fd) || '')) hold(paths.get(fd)); return realSync.call(fs, fd); };",
    "fs.appendFileSync = function (f, data, ...a) { if (KIND === 'droplog' && armed() && /chat-wrapper\\.log$/.test(String(f)) && /interrupt: dropped/.test(String(data))) hold(f); return realAppend.call(fs, f, data, ...a); };",
    "fs.unlinkSync = function (f, ...a) { if (KIND === 'kept' && armed() && /\\.img$/.test(path.dirname(String(f)))) hold(f); return realUnlink.call(fs, f, ...a); };",
    "fs.writeFileSync = function (f, ...a) { if (KIND === 'receipt' && armed() && /\\.receipts$/.test(String(f))) hold(f); return realWrite.call(fs, f, ...a); };",
  ].join('\n') + '\n');
  const start = (wrapperPath, tag, env = {}) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-stop-sync-' + tag + '-')); own.push(dir);
    const f = { dir, dlv: path.join(dir, 'delivered.jsonl'), cap: path.join(dir, 'cli-stdin.jsonl'), arm: path.join(dir, 'arm'), mark: path.join(dir, 'held'), rel: path.join(dir, 'release'), tool: path.join(dir, 'tool-ends'), log: path.join(dir, 'chat-wrapper.log') };
    const w = spawn(process.execPath, ['-r', HOLD, wrapperPath, path.join(dir, 's.buf'), path.join(dir, 's.json'), process.execPath, STAND_IN],
      { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, STAND_IN_DELIVERED: f.dlv, STUB_CAPTURE: f.cap, STAND_IN_RELEASE_FILE: f.tool, VIBESPACE_SKIP_AGENT_HOOKS: '1', SYNC_HOLD_ARM: f.arm, SYNC_HOLD_MARK: f.mark, SYNC_HOLD_RELEASE: f.rel, ...env } });
    const recs = []; let lb = '';
    w.stdout.setEncoding('utf8');
    w.stdout.on('data', (d) => { lb += d; let i; while ((i = lb.indexOf('\n')) >= 0) { const l = lb.slice(0, i); lb = lb.slice(i + 1); try { recs.push(JSON.parse(l)); } catch { } } });
    const out = { missed: null };
    const step = async (name, fn, ms = 30000) => { if (out.missed) return false; const got = await until(fn, ms); if (!got) out.missed = name; return got; };
    const interrupts = () => (fs.existsSync(f.cap) ? fs.readFileSync(f.cap, 'utf8').split('\n').filter((l) => /"subtype":"interrupt"/.test(l)).length : 0);
    const logText = () => { try { return fs.readFileSync(f.log, 'utf8'); } catch { return ''; } };
    // r6272 (3): the hold's mark as a FACT — it names the file it held (a mark listed before its name was written is no mark yet)
    const markOf = () => { try { const m = JSON.parse(fs.readFileSync(f.mark, 'utf8')); return m && typeof m.file === 'string' && m.file ? m : null; } catch { return null; } };
    const heldFile = () => (markOf() || {}).file || null;
    /** the step's fact: the mark names its file — and the FIRST SIGHT of the mark is kept as the release read it (once, the moment
     *  it existed): the placement's witness that a read there can name nothing */
    const marked = () => { if (out.firstSight === undefined && fs.existsSync(f.mark)) out.firstSight = heldFile(); return !!markOf(); };
    return { w, f, recs, out, step, interrupts, logText, heldFile, markOf, marked };
  };
  // THE TOOL ENDS BY A FACT, NEVER BY A CLOCK (2026-12-22, lane bl-jobs: the Stop unit's box gate at a load of 48): the stand-in's tool ran
  // 1.5 s, and a scene that took longer to its Stop pressed it after that end — the tool's result had carried the handed frame, and five
  // assertions were red over a wrapper that did right. A LONGER- turn's tool ends only when the scene writes `f.tool`: in a red copy INSIDE
  // the hold, at the product's own wrapper once the CLI has read the interrupt. `early`: that day's scene, formed at will
  // THE FIRST STOP's ROAD: a tool turn, a frame handed while it runs (and, for 'kept', a long frame HELD in the queue: its kept file
  // goes when the Stop drops it), then the Stop (for 'receipt' a Stop line that asks a receipt), the chosen call held
  const scene = async (wrapperPath, tag, kind, { stallMs = 0, red = false, early = false } = {}) => {
    const S = start(wrapperPath, tag, { SYNC_HOLD_KIND: kind, ...(stallMs ? { SYNC_HOLD_MARK_STALL_MS: String(stallMs) } : {}) }), { w, f, recs, out, step } = S;
    try {
      await step('the wrapper wrote its session file', () => fs.existsSync(path.join(f.dir, 's.json')));
      w.stdin.write(ad.formatChatInput('TOOL-A LONGER- run a slow command', 'm-a').stdinPayload + '\n');
      await step('the tool_use record', () => recs.some((r) => r.type === 'assistant' && JSON.stringify(r.message?.content || []).includes('"tool_use"')));
      w.stdin.write(ad.formatChatInput('MARK-B handed while the tool runs', 'm-b', { steer: true }).stdinPayload + '\n');
      await step('the handover (handed)', () => recs.some((r) => r.type === 'input_handover' && r.state === 'handed'));
      if (kind === 'kept') {
        w.stdin.write(ad.formatChatInput('MARK-C held in the queue ' + 'x'.repeat(9000), 'm-c').stdinPayload + '\n');   // past the kept bound (8 KiB): a file of its own
        await step('the held frame\'s kept file', () => fs.existsSync(path.join(f.dir, 's.img')) && fs.readdirSync(path.join(f.dir, 's.img')).length > 0, 15000);
      }
      const tookIn = () => lines(f.dlv).some((x) => x.how === 'tool_result');
      if (early) { fs.writeFileSync(f.tool, 'go'); await step('the tool ended before the Stop, placed', tookIn, 15000); }
      if (tookIn()) out.missed = out.missed || 'the tool ended before the Stop: the scene never stood';
      const d0 = lines(f.dlv).length, n0 = recs.length;
      fs.writeFileSync(f.arm, 'armed');   // the hold takes the FIRST such call from here on: the Stop's own
      const stopLine = kind === 'receipt' ? JSON.stringify({ ...JSON.parse(ad.formatInterrupt()), webui_receipt: true }) : ad.formatInterrupt();
      w.stdin.write(stopLine + '\n');
      if (await step('the hold reached (the wrapper inside the call): its mark names the file it held', S.marked, 15000)) {
        out.heldFile = S.heldFile();
        const carried = () => lines(f.dlv).slice(d0).some((x) => x.how === 'tool_result' || x.how === 'request');
        if (red) fs.writeFileSync(f.tool, 'go');
        if (!(await until(() => S.interrupts() > 0 || carried(), 10000))) out.missed = out.missed || 'neither the CLI\'s read of the interrupt nor a carried frame within 10 s of the hold';
        out.interruptWhileHeld = S.interrupts() > 0; out.carriedWhileHeld = carried();
        fs.writeFileSync(f.tool, 'go'); fs.writeFileSync(f.rel, 'go');
      }
      await step('the CLI\'s answer to the interrupt, said', () => recs.slice(n0).some((r) => r.type === 'control_response'), 15000);
      out.carried = lines(f.dlv).slice(d0).filter((x) => x.how === 'tool_result' || x.how === 'request').map((x) => x.how + ':' + String(x.text || '').slice(0, 12));
      if (kind === 'kept') out.keptLeft = fs.readdirSync(path.join(f.dir, 's.img')).length;   // the owed unlink was MADE, after the forward
      if (kind === 'receipt') out.receipt = fs.existsSync(path.join(f.dir, 's.receipts')) && /_stdin_ack/.test(fs.readFileSync(path.join(f.dir, 's.receipts'), 'utf8'));
      if (kind === 'droplog') out.dropLine = /interrupt: dropped/.test(S.logText());
    } finally { try { w.kill('SIGKILL'); } catch { } }   // the wrapper this run started (its stand-in child ends with its stdin)
    return out;
  };
  // THE RED COPIES: each call where 2.369.420 had it, in a copy — the drop and its records' write before the forward ('handed'); the
  // drop's own log line inside the drop; the kept files' unlink inside the drop; the Stop's receipt before the drop
  const cwSrc = read('data/bin/chat-wrapper.js');
  const FIRST = "          handedAfterStop = true;\n          try { dropHeldForStop(); } finally { handedAfterStop = false; }\n          if (!holdEarlyStop(line)) stopGoes(line);   // B-2f5a\n";
  const LOGL = "  owedOnStop(() => log(dropWords));", KEPTL = "  owedOnStop(() => KC.dropFiles(KEPT_DIR, unnamedNow(names)));", RCPT = "if (receipt) writeReceipt(ack, stop);";
  ok(verdictOf([FIRST, LOGL, KEPTL, RCPT].every((a) => cwSrc.split(a).length === 2)), '§8b ANCHORS: the Stop\'s branch, the drop\'s owed log line, the owed unlink, the owed receipt — each spelled once (a missing anchor builds no control: RED by name)');
  const copyOf = (tag, src) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-stop-sync-ctl-' + tag + '-')); own.push(d);
    fs.mkdirSync(path.join(d, 'data', 'bin'), { recursive: true });
    fs.symlinkSync(path.join(REPO, 'src'), path.join(d, 'src'));
    fs.writeFileSync(path.join(d, 'data', 'bin', 'chat-wrapper.js'), src);
    return path.join(d, 'data', 'bin', 'chat-wrapper.js');
  };
  const RED = {
    handed: copyOf('handed', anchored(cwSrc, FIRST, "          dropHeldForStop();\n          if (handedDue) { handedDue = false; writeRecords(); }\n          sendChild(line);\n", 'the Stop\'s branch')),
    droplog: copyOf('droplog', anchored(cwSrc, LOGL, '  log(dropWords);', 'the drop\'s log line')),
    kept: copyOf('kept', anchored(cwSrc, KEPTL, '  KC.dropFiles(KEPT_DIR, names);', 'the kept files\' unlink')),
    receipt: copyOf('receipt', anchored(cwSrc, RCPT, 'if (receipt) writeReceipt(ack);', 'the Stop\'s receipt')),
  };
  const FILE = { handed: /[\\/]handed[\\/]/, droplog: /chat-wrapper\.log$/, kept: /\.img[\\/]/, receipt: /\.receipts$/ };
  const WORDS = { handed: 'the handed records\' sync', droplog: 'the drop\'s own log line', kept: 'the dropped frame\'s kept file\'s unlink', receipt: 'the receipt the Stop line asked for' };
  // THE SCENES RUN AT ONCE (each its own wrapper, stand-in, folder and hold — they share nothing but the clock they never read): the
  // section's time is its longest scene's, not their sum
  const KINDS = ['handed', 'droplog', 'kept', 'receipt'];
  const firstRoad = Promise.all(KINDS.flatMap((kind) => [scene(path.join(REPO, 'data/bin/chat-wrapper.js'), 'tip-' + kind, kind), scene(RED[kind], 'release-' + kind, kind, { red: true })]));
  firstRoad.catch(() => { });   // handled where it is awaited (below): never an unhandled rejection while the second road runs
  // r6272 (2) PLACED AT WILL: the hosted first try's window — the hold's mark stands EMPTY for 500 ms before its name is written
  const placedRun = scene(path.join(REPO, 'data/bin/chat-wrapper.js'), 'placed-droplog', 'droplog', { stallMs: 500 });
  placedRun.catch(() => { });
  const earlyRun = scene(path.join(REPO, 'data/bin/chat-wrapper.js'), 'early-droplog', 'droplog', { early: true });
  earlyRun.catch(() => { });
  const judgeFirst = (runs) => { for (const [i, kind] of KINDS.entries()) {
    const cur = runs[2 * i], red = runs[2 * i + 1];
    ok(!cur.missed && verdictOf(FILE[kind].test(String(cur.heldFile || ''))), `§8b WITNESS (${kind}): the hold was in force on the Stop's own call — ${WORDS[kind]}, the file it held named`, cur);
    ok(!cur.missed && cur.interruptWhileHeld === true && cur.carriedWhileHeld === false && cur.carried.length === 0
      && (kind !== 'kept' || cur.keptLeft === 0) && (kind !== 'receipt' || cur.receipt === true) && (kind !== 'droplog' || cur.dropLine === true),
      `§8b THE STOP REACHES THE CLI FIRST (${kind}): with ${WORDS[kind]} held, the CLI read the interrupt and nothing carried the handed frame to the model — and the owed call was MADE after it`, cur);
    ok(!red.missed && gateOf(FILE[kind].test(String(red.heldFile || ''))) && red.interruptWhileHeld === false && red.carriedWhileHeld === true,
      `§8b RED CONTROL (${kind}: ${WORDS[kind]} where 2.369.420 had it, in a copy): held there, the interrupt does NOT reach the CLI and the tool's result carries the handed frame to the model before the Stop`, red);
  } };
  // THE SAME CHUNK (主开发 r5457 (1)): a frame HELD with a picture, then ONE stdin write holding the Stop AND a new held frame with the
  // SAME picture (under PIPE_BUF: one read, one batch). The Stop's drop owes the first frame's kept file's unlink; the later line's
  // keeper finds the file there and writes nothing; the owed unlink runs at the batch's end. The hold takes the drop's own log line,
  // owed AFTER the unlink: there the unlink has run. WITNESS: the preload saw the Stop and the new frame in ONE stdin chunk. RED: a
  // copy whose owed unlink is not filtered again (60320367c's line) removes the file the new copy names.
  const PIC = { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBORw0KGgo=' } };
  const picFrame = (text, id) => ad.formatChatInput(JSON.stringify({ type: 'user', message: { role: 'user', content: [PIC, { type: 'text', text }] } }), id).stdinPayload;
  const sameChunk = async (wrapperPath, tag) => {
    const later = 'm-c2-' + tag, S = start(wrapperPath, tag, { SYNC_HOLD_KIND: 'droplog', SYNC_HOLD_CHUNK: later }), { w, f, recs, out, step } = S;
    const img = path.join(f.dir, 's.img');
    try {
      await step('the wrapper wrote its session file', () => fs.existsSync(path.join(f.dir, 's.json')));
      w.stdin.write(ad.formatChatInput('TOOL-A LONGER- run a slow command', 'm-a').stdinPayload + '\n');
      await step('the tool_use record', () => recs.some((r) => r.type === 'assistant' && JSON.stringify(r.message?.content || []).includes('"tool_use"')));
      w.stdin.write(picFrame('MARK-C held with a picture', 'm-c') + '\n');
      await step('the held frame\'s kept picture', () => fs.existsSync(img) && fs.readdirSync(img).length > 0, 15000);
      out.kept = fs.existsSync(img) ? fs.readdirSync(img) : [];
      fs.writeFileSync(f.arm, 'armed');   // the hold takes the drop's own log line, the first after the arm
      const both = ad.formatInterrupt() + '\n' + picFrame('MARK-C2 held after the Stop, the same picture', later) + '\n';
      out.bytes = Buffer.byteLength(both);
      w.stdin.write(both);   // ONE write under PIPE_BUF (4096 bytes): the pipe hands it over whole
      if (await step('the hold reached (the drop\'s line, owed after the unlink): its mark names the file it held', S.marked, 15000)) {
        const m = S.markOf() || {};
        out.heldFile = m.file || null; out.oneChunk = m.chunk === true;
        out.standsAtHold = out.kept.length === 1 && fs.existsSync(path.join(img, out.kept[0]));
        fs.writeFileSync(f.rel, 'go');
      }
      await step('the later frame held, said', () => recs.some((r) => r.type === 'queued_input' && r.msg_id === later), 15000);
    } finally { try { w.kill('SIGKILL'); } catch { } }
    return out;
  };
  const RED3 = copyOf('chunk', anchored(cwSrc, KEPTL, '  owedOnStop(() => KC.dropFiles(KEPT_DIR, names));', 'the owed unlink filtered again'));   // stale-pins: kept — 60320367c's line, the red copy's planted text (not a pin)
  const chunkRoad = Promise.all([sameChunk(path.join(REPO, 'data/bin/chat-wrapper.js'), 'tip-chunk'), sameChunk(RED3, 'unfiltered-chunk')]);
  chunkRoad.catch(() => { });   // handled where it is awaited (below)
  // THE SECOND STOP's ROAD (holdSecondStop): a Stop pressed while the window is open and the CLI's turn has ended — the follow-up's
  // prompt hook runs (STAND_IN_PROMPT_HOOK_MS) — is HELD, and goes to the CLI on the follow-up's init. Its drop runs under the same rule:
  // with the hold on its own drop line (the first after the arm), the wrapper's log ALREADY says the Stop is held when the hold is
  // reached (that line is the held road's own, written after the drop) — the drop's line came at the batch's end. Released, the held
  // Stop reaches the CLI on the follow-up's init. RED: a copy whose second road drops outside the rule — its line inside the drop.
  // (r5457 (3)) This leg is NOT «no file call before the held interrupt»: the second road's own log line («a second Stop inside the
  // window: held») is still made at once, and that is right — that batch forwards no interrupt (it is held, and delivered on the
  // follow-up's init), so nothing of it stands between a Stop and its forward.
  const SECOND = "  handedAfterStop = true;   // r5172: the second Stop's road the same — its records' synced write is owed to the batch's end\n  try { dropHeldForStop(); } finally { handedAfterStop = false; }\n  stopping.heldInterrupt = line;\n";
  ok(cwSrc.split(SECOND).length === 2, '§8b ANCHOR: the second Stop\'s drop under the rule, spelled once');
  const RED2 = copyOf('second', anchored(cwSrc, SECOND, "  dropHeldForStop();\n  stopping.heldInterrupt = line;\n", 'the second Stop\'s drop'));
  const second = async (wrapperPath, tag) => {
    const S = start(wrapperPath, tag, { SYNC_HOLD_KIND: 'droplog', STAND_IN_PROMPT_HOOK_MS: '1500', CLAUDE_CODE_EMIT_USER_PROMPT_SUBMIT_HOOK_EVENTS: '1' }), { w, f, recs, out, step } = S;
    try {
      await step('the wrapper wrote its session file', () => fs.existsSync(path.join(f.dir, 's.json')));
      w.stdin.write(ad.formatChatInput('TOOL-A LONGER- run a slow command', 'm-a').stdinPayload + '\n');
      await step('the tool_use record', () => recs.some((r) => r.type === 'assistant' && JSON.stringify(r.message?.content || []).includes('"tool_use"')));
      w.stdin.write(ad.formatChatInput('MARK-B handed while the tool runs', 'm-b', { steer: true }).stdinPayload + '\n');
      await step('the handover (handed)', () => recs.some((r) => r.type === 'input_handover' && r.state === 'handed'));
      const nStop = recs.length;
      w.stdin.write(ad.formatInterrupt() + '\n');   // the FIRST Stop: free
      // the first turn's interrupted RESULT: the window is open and the CLI's turn has ended; the follow-up's prompt hook (1.5 s) runs
      // before its init — the second Stop's road (the wrapper says no hook record: it is the CLI's own phase)
      await step('the first turn\'s interrupted result (the window open, the CLI\'s turn ended)', () => recs.slice(nStop).some((r) => r.type === 'result'), 15000);
      fs.writeFileSync(f.arm, 'armed');
      w.stdin.write(ad.formatInterrupt() + '\n');   // the SECOND Stop, inside the window
      if (await step('the hold reached (the second Stop\'s drop line): its mark names the file it held', S.marked, 15000)) {
        out.heldFile = S.heldFile();
        out.heldSaidFirst = /a second Stop inside the window: held/.test(S.logText());
        fs.writeFileSync(f.rel, 'go');
      }
      await step('the held Stop delivered to the CLI (its second interrupt read)', () => S.interrupts() >= 2, 15000);
      out.interrupts = S.interrupts();
      out.heldRoad = /a second Stop inside the window: held/.test(S.logText());   // the second Stop took the held road
    } finally { try { w.kill('SIGKILL'); } catch { } }
    return out;
  };
  const [runs, [cur2, red2], [cur3, red3]] = await Promise.all([firstRoad, Promise.all([second(path.join(REPO, 'data/bin/chat-wrapper.js'), 'tip-second'), second(RED2, 'release-second')]), chunkRoad]);
  judgeFirst(runs);
  const placed = await placedRun;
  ok(placed.firstSight === null && !placed.missed && gateOf(FILE.droplog.test(String(placed.heldFile || ''))) && placed.interruptWhileHeld === true && placed.carriedWhileHeld === false && placed.dropLine === true,
    '§8b PLACED (r6272): a stall between the hold mark\'s creation and its name — read ONCE at its first sight (the release\'s witness) the mark names NO file: the hosted first try, formed at will; read where it stands (a mark that names its file, waited for) it names the drop\'s log — and every product fact stands (the interrupt read while held, nothing carried, the drop line written)', placed);
  const early = await earlyRun;
  ok(early.missed === 'the tool ended before the Stop: the scene never stood', '§8b PLACED (2026-12-22): a tool that ended before the Stop is named as that, never as a frame the wrapper let through', early);
  ok(!cur3.missed && cur3.oneChunk === true && gateOf(/chat-wrapper\.log$/.test(String(cur3.heldFile || ''))) && cur3.bytes < 4096 && cur3.standsAtHold === true,
    '§8b THE SAME CHUNK (r5457 (1)): a Stop and a frame with the same picture in ONE stdin chunk (the preload\'s witness) — at the batch\'s end, after the owed unlink ran, the kept file the new held copy names still stands', cur3);
  ok(!red3.missed && red3.oneChunk === true && red3.standsAtHold === false,
    '§8b RED CONTROL (the owed unlink not filtered again, in a copy): the same chunk, and the file the new held copy names is removed', red3);
  ok(!cur2.missed && gateOf(/chat-wrapper\.log$/.test(String(cur2.heldFile || ''))) && cur2.heldRoad === true && cur2.heldSaidFirst === true && cur2.interrupts >= 2,
    '§8b THE SECOND STOP\'s ROAD: held in the window (its own words said first), its drop line made at the batch\'s end, and the held Stop reaches the CLI on the follow-up\'s init', cur2);
  ok(!red2.missed && gateOf(/chat-wrapper\.log$/.test(String(red2.heldFile || ''))) && red2.heldRoad === true && red2.heldSaidFirst === false,
    '§8b RED CONTROL (the second Stop\'s drop outside the rule, in a copy): its drop line is written INSIDE the drop — the hold is reached before the held road said anything', red2);
});
// ── §8c THE OWED MARK OUTLIVES A THROW (主开发 r5357 (2): the owed records write, made safe against a throw, carries a mark ANOTHER
// road set — a taken-back Send again on the Stop's road (B-5a4d unit 3's endTakenBack, 8dad62d3e) sets the SAME handedDue). PURE: the
// wrapper's own batch state line, owedOnStop, say, beginBatch and endBatch, lifted by text and run with a records write that THROWS
// once (placed; the log line naming the placed throw is its witness). RED CONTROLS, each a copy through anchored(): the release's
// clear-before-write line (the throw leaves the batch, the mark is gone, the records are never written again) and the owed calls'
// loop without its guard (one throw skips the next owed call for good).
console.log('§8c a Stop\'s owed records write that throws keeps its mark owed; the batch\'s other owed calls and its lines still go');
await guard('§8c', async () => {
  const src = read('data/bin/chat-wrapper.js');
  const fnText = (text, header) => { const i = text.indexOf(header); if (i < 0) return null; const eol = text.indexOf('\n', i), line = text.slice(i, eol); if ((line.match(/\{/g) || []).length === (line.match(/\}/g) || []).length) return line; const j = text.indexOf('\n}\n', i); return j > i ? text.slice(i, j + 2) : null; };
  const lift = (s) => {
    const parts = [s.split('\n').find((l) => l.startsWith('let batchDepth = 0, batchOut = [],')), s.split('\n').find((l) => l.startsWith('const owedOnStop = ')),
      fnText(s, 'function onDisk(must = false) {'), fnText(s, 'function say(line) {'), fnText(s, 'function beginBatch() {'), fnText(s, 'function endBatch() {')];
    if (!parts.every(Boolean)) throw new Error('a lifted part of the wrapper is gone (its anchor moved)');
    return new Function('JOURNAL', 'process', 'writeRecords', 'log', 'trimBuffer', 'persistNow',   // eslint-disable-line no-new-func
      `let ringEdited = false; const schedulePersist = () => { };\n${parts.join('\n')}\nreturn { beginBatch, endBatch, say, owedOnStop, onStop: (v) => { handedAfterStop = v; }, owe: () => { handedDue = true; }, mark: () => handedDue };`);
  };
  const run = (s, owedThrows) => {
    const ev = []; let writes = 0;
    const api = lift(s)(null, { stdout: { write: (t) => { ev.push('said ' + t.trim()); return true; } } },
      () => { writes++; ev.push('write ' + writes); if (writes === 1) throw new Error('placed'); return true; }, (l) => ev.push('log ' + l), () => { }, () => { });
    const out = { ev };
    try {
      api.beginBatch();
      api.onStop(true);
      api.owe();   // the mark another road set (endTakenBack on the Stop's road sets handedDue, as the drop's own hand words do)
      if (owedThrows) api.owedOnStop(() => { throw new Error('placed owed'); });
      api.owedOnStop(() => ev.push('owed call'));
      api.onStop(false);
      api.say('the batch\'s line');
      api.endBatch();
    } catch (e) { out.threw = String((e && e.message) || e); }
    out.markAfterThrow = api.mark();
    try { api.beginBatch(); api.endBatch(); } catch (e) { out.threw2 = String((e && e.message) || e); }
    out.markAfterNext = api.mark(); out.writes = writes;
    return out;
  };
  const at = (r, e) => r.ev.indexOf(e), SAID = 'said the batch\'s line';
  const tip = run(src, false), tip2 = run(src, true);
  ok(!tip.threw && !tip.threw2 && tip.markAfterThrow === true && tip.markAfterNext === false && tip.writes === 2
    && gateOf(tip.ev.some((e) => /^log handed records: the owed write threw \(placed\) — still owed/.test(e)))
    && at(tip, 'owed call') > at(tip, 'write 1') && at(tip, SAID) > at(tip, 'owed call') && tip.ev[tip.ev.length - 1] === 'write 2',
    '§8c THE MARK OUTLIVES A THROW: the owed records write threw (placed, its log line the witness) — the mark another road set stays owed, the batch\'s owed call runs and its line is said, and the next batch\'s end writes the records', tip);
  ok(!tip2.threw && gateOf(tip2.ev.some((e) => /^log a Stop's owed file call threw \(placed owed\)/.test(e))) && at(tip2, 'owed call') > -1 && at(tip2, SAID) > at(tip2, 'owed call'),
    '§8c ONE OWED CALL THAT THROWS SKIPS NONE: it is logged, the next owed call runs, the batch\'s line is said', tip2);
  const RED_MARK = anchored(src, /  if \(handedDue\) \{ let wrote = false;[^\n]*\n/, '  if (handedDue) { handedDue = false; writeRecords(); }\n', 'the guarded owed records write');
  const RED_LOOP = anchored(src, /  for \(const f of stopOwed\.splice\(0\)\) \{ try \{ f\(\); \}[^\n]*\n/, '  for (const f of stopOwed.splice(0)) f();\n', 'the guarded owed calls');
  const r1 = run(RED_MARK, false), r2 = run(RED_LOOP, true);
  ok(r1.threw === 'placed' && r1.markAfterThrow === false && r1.writes === 1,
    '§8c RED CONTROL (the release\'s clear-before-write line, in a copy): the placed throw leaves the batch and the mark is gone — the records are never written again', r1);
  ok(r2.threw === 'placed owed' && at(r2, 'owed call') === -1,
    '§8c RED CONTROL (the owed calls without their guard, in a copy): the placed throw skips the next owed call for good', r2);
  // (r5457 (2)) A STOP LINE's RECEIPT TAKES ITS STAMP AND ITS RING PLACE AT THE PUSH; only the file's write is owed. Lifted with
  // ackLine, writeReceipt and writeReceiptsFile: a Stop line asking a receipt, then a later line of the same batch asking one. RED: a
  // copy with 60320367c's line (the whole receipt owed: its stamp and ring place wait for the batch's end).
  const RLINE = 'if (receipt) writeReceipt(ack, stop);';
  const liftR = (s) => {
    const parts = [s.split('\n').find((l) => l.startsWith('let batchDepth = 0, batchOut = [],')), s.split('\n').find((l) => l.startsWith('const owedOnStop = ')),
      fnText(s, 'function onDisk(must = false) {'), fnText(s, 'function say(line) {'), fnText(s, 'function beginBatch() {'), fnText(s, 'function endBatch() {'), fnText(s, 'function writeReceipt(rec, owed = false) {'),
      fnText(s, 'function writeReceiptsFile() {'), fnText(s, 'function ackLine(id, receipt, stop = false) {')];
    if (!parts.every(Boolean)) throw new Error('a lifted part of the receipt road is gone (its anchor moved)');
    return new Function('fs', 'receiptsFile', 'JOURNAL', 'process', 'writeRecords', 'log', 'trimBuffer', 'persistNow',   // eslint-disable-line no-new-func
      `let ringEdited = false; const schedulePersist = () => { };\nconst receiptLines = []; var lastReceiptAt = 0;\n${parts.join('\n')}\nreturn { beginBatch, endBatch, ackLine, stamp: () => lastReceiptAt, ring: () => receiptLines.map((l) => JSON.parse(l).msg_id) };`);
  };
  const runR = (s) => {
    const files = [], api = liftR(s)({ writeFileSync: (f, t) => files.push(t.trim().split('\n').map((l) => JSON.parse(l).msg_id).join(',')) }, '/r.receipts', null,
      { stdout: { write: () => true } }, () => true, () => { }, () => { }, () => { });
    api.beginBatch();
    api.ackLine('m-stop', true, true);
    const atStop = { stamp: api.stamp() > 0, ring: api.ring().join(','), files: files.length };
    api.ackLine('m-next', true, false);
    const atNext = { ring: api.ring().join(','), files: files.slice() };
    api.endBatch();
    return { atStop, atNext, files };
  };
  const rt = runR(src), rr = runR(anchored(src, RLINE, 'if (receipt) { if (stop) stopOwed.push(() => writeReceipt(ack)); else writeReceipt(ack); }', 'the receipt pushed whole'));   // stale-pins: kept — 60320367c's line, the red copy's planted text (not a pin)
  ok(src.split(RLINE).length === 2 && rt.atStop.stamp === true && rt.atStop.ring === 'm-stop' && rt.atStop.files === 0 && rt.atNext.ring === 'm-stop,m-next' && rt.files.length === 2 && verdictOf(rt.files.every((x) => x === 'm-stop,m-next')),
    '§8c THE RECEIPT AT THE PUSH (r5457 (2)): the Stop line\'s receipt is stamped and placed in the ring at its line (in line order) and its file is not written there; the batch\'s files hold both, in order', rt);
  ok(rr.atStop.stamp === false && rr.atNext.ring === 'm-next',
    '§8c RED CONTROL (60320367c\'s line, in a copy): the Stop\'s stamp and ring place wait for the batch\'s end — a later line\'s receipt comes first', rr);
});
// ── §8d A STOP HOLDS UNTIL THE PERSON SPEAKS AGAIN (row B-fcd6, 主开发 r5802 / r5807 / r5988) ──
// THE RECORDING FIRST: the one fenced row of 2026-11-28 recorded the real claude 2.1.332 behind the real wrapper (test-claude-steer-chrome
// §A ⑧): a Stop while the CLI held a rider R, a background task let go after it — NOT MERGED: R's own follow-up (named by its init,
// interrupted on it, its request cut), then, once the window had settled at the CLI's idle, a turn the CLI began BY ITSELF for the
// task's notification, whose request carried R as its last unanswered words and was ANSWERED. The fixture is that recording,
// scrubbed (scripts/fixtures/claude-cli/2.1.332-stop-rider-notification.json — its groups say which records are recorded and which
// are made from them); scripts/fixtures/claude-replay-cli.cjs says a scene's lines on the stdin lines the real CLI waited for, and the
// leg's own words (`replay_go`: «nothing stopped that turn»; `replay_word`: «a task ends now»), which the wrapper passes through AFTER
// anything it wrote, come in the order of one pipe — never a clock. The laws (r5807): (1) every turn the CLI begins by itself after a
// Stop and before the person's next own message is interrupted at its init and said once, by what woke it and by what stopped the turn;
// nothing the person did not send is answered; a request already gone is said as it is · (2) a Stop ends no background task: their end
// starts no turn · (3) a kept message is unread only while no answered request carried it — then read, never sent again · (4) the
// CLI's own words of what it holds are read where it says them; a CLI that says none, as before · (5) the hold ends at the person's own
// frame only — a press that sends one is the person speaking (r5988 (e)); a frame nobody pressed (the hub's goal clear, an automatic
// continue) is not. RED: the release's wrapper over the same recording, and a copy per law with its line cut.
console.log('§8d a Stop holds until the person speaks again: the REAL chat-wrapper over the 2.1.332 recording, replayed');
await guard('§8d', async () => {
  const { spawn, execFileSync } = await import('node:child_process');
  const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
  const QC = require(path.join(REPO, 'src/queue-chips.js'));
  const REPLAY = path.join(REPO, 'scripts/fixtures/claude-replay-cli.cjs');
  const FIXREL = 'scripts/fixtures/claude-cli/2.1.332-stop-rider-notification.json';
  const FIX = path.join(REPO, FIXREL), FT = read(FIXREL), FX = JSON.parse(FT);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (fn, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await sleep(5); } return fn(); };
  const lines = (t) => String(t || '').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } });
  const grp = (x) => (typeof x === 'string' && x.startsWith('@') ? FX.groups[x.slice(1)] || [] : Array.isArray(x) ? x : []);
  // read off the recording, never typed: the permission asks it makes before R is handed (its first three steps), the background task's own words
  const asksBeforeR = FX.scenes.recorded.slice(0, 3).flatMap((s) => grp(s.emit)).filter((r) => r.type === 'control_request' && r.request && r.request.subtype === 'can_use_tool').length;
  const TASK = (grp('@bg-go').find((r) => r.type === 'system' && r.subtype === 'task_started') || {}).description || null;
  const TASK2 = (grp('@task2-end').find((r) => r.type === 'system' && r.subtype === 'task_started') || {}).description || null;
  const dirs = [];
  process.on('exit', () => { for (const d of dirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } });
  const copyOf = (tag, src) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-stop-hold-ctl-' + tag + '-')); dirs.push(d);
    fs.mkdirSync(path.join(d, 'data', 'bin'), { recursive: true });
    fs.symlinkSync(path.join(REPO, 'src'), path.join(d, 'src'));
    fs.writeFileSync(path.join(d, 'data', 'bin', 'chat-wrapper.js'), src);
    return path.join(d, 'data', 'bin', 'chat-wrapper.js');
  };
  /** ONE SCENE: the real wrapper (or a copy) over the replay of `scene`, driven by `acts` — each a step the leg takes and the fact it
   *  waits for (bounded at 30 s; the first that does not come is NAMED, `missed`, and every leg below reads it). */
  const run = async (wrapperPath, label, { scene = 'recorded', mode = '', acts, fixture = FIX }) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-stop-hold-' + label + '-')); dirs.push(dir);
    const cap = path.join(dir, 'cli-stdin.jsonl');
    const w = spawn(process.execPath, [wrapperPath, path.join(dir, 's.buf'), path.join(dir, 's.json'), process.execPath, REPLAY],
      { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, REPLAY_FIXTURE: fixture, REPLAY_SCENE: scene, REPLAY_STDIN: cap, REPLAY_MODE: mode, VIBESPACE_SKIP_AGENT_HOOKS: '1' } });
    const recs = []; let lb = '';
    w.stdout.setEncoding('utf8');
    w.stdout.on('data', (d) => {
      lb += d; let i;
      while ((i = lb.indexOf('\n')) >= 0) {
        const l = lb.slice(0, i); lb = lb.slice(i + 1); let r; try { r = JSON.parse(l); } catch { continue; }
        recs.push(r);
        // the person allows each Bash the recording asked for (the wrapper passes the answer on to the CLI)
        if (r.type === 'control_request' && r.request && r.request.subtype === 'can_use_tool') w.stdin.write(S({ type: 'control_response', response: { subtype: 'success', request_id: r.request_id, response: { behavior: 'allow', updatedInput: r.request.input } } }) + '\n');
      }
    });
    const c = {
      label, recs, missed: null, atStop: 0, beforeNext: null,
      got: () => lines(fs.existsSync(cap) ? fs.readFileSync(cap, 'utf8') : ''),
      log: () => { try { return fs.readFileSync(path.join(dir, 'chat-wrapper.log'), 'utf8'); } catch { return ''; } },
      buf: () => { try { return fs.readFileSync(path.join(dir, 's.buf'), 'utf8'); } catch { return ''; } },
      of: (type, sub) => recs.filter((r) => r.type === type && (!sub || r.subtype === sub)),
      inits: () => recs.filter((r) => r.type === 'system' && r.subtype === 'init'),
      idleAfterIdx: (i) => i >= 0 && recs.slice(i).some((x) => x.type === 'system' && x.subtype === 'session_state_changed' && x.state === 'idle'),
      write: (o) => w.stdin.write(S(o) + '\n'),
      send: (text, id, opts) => w.stdin.write(ad.formatChatInput(text, id, opts).stdinPayload + '\n'),
      step: async (name, fn, ms = 30000) => { if (c.missed) return false; if (!(await until(fn, ms))) c.missed = name; return !c.missed; },
    };
    c.idleAfterResult = (n) => { const r = c.of('result')[n]; return !!r && c.idleAfterIdx(recs.indexOf(r)); };
    try {
      for (const act of acts) await act(c);
      return { label, missed: c.missed, recs: recs.slice(), atStop: c.atStop, beforeNext: c.beforeNext || { n: recs.length, buf: c.buf(), log: c.log() }, got: c.got(), buf: c.buf(), log: c.log() };
    } finally { try { w.kill('SIGKILL'); } catch { } }
  };
  // THE LEG's STEPS
  const A = async (c) => { c.send('BGHOLD FGHOLD MARK-A start the work', 'm-a'); await c.step('the foreground hold runs (the recording\'s asks before R, answered)', () => c.of('control_request').filter((r) => r.request && r.request.subtype === 'can_use_tool').length >= asksBeforeR); };
  const R = async (c) => { c.send('MARK-R a rider while it runs', 'm-r', { steer: true }); await c.step('R handed, and the CLI got it', () => c.recs.some((r) => r.type === 'input_handover' && r.state === 'handed' && (r.msg_ids || []).includes('m-r')) && c.got().some((f) => f.type === 'user' && S(f).includes('MARK-R a rider'))); };
  const STOP = (frame = null) => async (c) => { c.atStop = c.recs.length; c.write(frame || JSON.parse(ad.formatInterrupt())); await c.step('the Stop window settled (its follow-up\'s result, then idle)', () => c.idleAfterResult(1)); };
  /** a turn the CLI begins, its init the n-th: `trigger` makes it come (a leg word), else it comes by itself; then «nothing stopped it»
   *  and the CLI's idle after it */
  const TURN = (n, trigger = null) => async (c) => {
    if (trigger) c.write({ type: 'replay_word', word: trigger });
    await c.step(`turn ${n} began`, () => c.inits().length >= n);
    const i = c.recs.indexOf(c.inits()[n - 1]);
    c.write({ type: 'replay_go' });
    await c.step(`idle after turn ${n}`, () => c.idleAfterIdx(i + 1));
  };
  const NEXT = (n) => async (c) => {
    c.beforeNext = { n: c.recs.length, buf: c.buf(), log: c.log() };
    c.send('MARK-N2 the person speaks again', 'm-n2');
    await c.step('the person\'s next message began its turn', () => c.inits().length >= n);
    const i = c.recs.indexOf(c.inits()[n - 1]);
    await c.step('…and ended: its result, then idle', () => c.recs.slice(i).some((x) => x.type === 'result') && c.idleAfterIdx(i + 1));
  };
  const FRAME = (n, text, opts) => async (c) => {
    c.send(text, 'm-c' + n, opts);
    await c.step(`the frame's turn (${n}) began`, () => c.inits().length >= n);
    const i = c.recs.indexOf(c.inits()[n - 1]);
    await c.step('…and ended, then idle', () => c.idleAfterIdx(i + 1));
  };
  const GOAL = async (c) => { c.write({ type: 'set-goal', goal: null, webui_origin: 'goal-sync' }); await c.step('the wrapper read the hub\'s own goal frame', () => /a goal clear of the hub's own|Goal cleared \(native\)/.test(c.log())); };
  const FLOW = [A, R, STOP(), TURN(3), NEXT(4)];
  // THE COPIES, each anchored on its one line (a missing anchor builds no control: RED by name)
  const src = read('data/bin/chat-wrapper.js');
  const BRANCH = '      } else if (stopHold && !opened && !cliOwesTurn) {\n';
  const CLEAR = "      if (holdRun) { log(`the Stop's hold: turn ${holdRun.n} ended with no result record — its word is not carried onto the next turn`); holdRun = null; }   // r5988 (c)\n";
  const LATEHELD = "          if (!late) { msg.webui_stop_hold = { by: 'held', ...stopWord() }; line = JSON.stringify(msg); }\n";
  const HUBGOAL = src.split('\n').find((l) => l.startsWith("          if (stopHold && hubGoal) { log(")) || '\u0000';
  const ORIGIN = '  return isPersons(o);\n';
  const PRESSED = "  if (o.webui_pressed === true) return true;   // r5988 (e): a press that sends a frame (a pressed continue) is the person's, whatever its origin\n";
  const anchors = { BRANCH, CLEAR, LATEHELD, HUBGOAL: HUBGOAL + '\n', ORIGIN, PRESSED };
  const badAnchors = Object.entries(anchors).filter(([, a]) => src.split(a).length !== 2).map(([k]) => k);
  ok(!badAnchors.length, '§8d ANCHORS: the hold\'s branch, the stale word\'s clear, the late follow-up\'s condition, the hub goal\'s line, the origin term, the press term — each spelled once', badAnchors);
  const CUT = copyOf('no-hold', anchored(src, BRANCH, '      } else if (false) {\n', 'the hold\'s branch cut'));
  const NOCLEAR = copyOf('no-clear', anchored(src, CLEAR, '', 'the stale word\'s clear cut'));
  const LATEWORD = copyOf('late-word', anchored(src, LATEHELD, "          msg.webui_stop_hold = { by: 'held', ...stopWord() }; line = JSON.stringify(msg);\n", 'the held word on every follow-up'));
  const ANYGOAL = copyOf('any-goal', anchored(src, HUBGOAL + '\n', '', 'the hub goal\'s line cut'));
  const ANYFRAME = copyOf('any-frame', anchored(src, ORIGIN, "  return typeof o.webui_msg_id === 'string' && !!o.webui_msg_id;\n", 'the origin term cut'));
  const NOPRESS = copyOf('no-press', anchored(src, PRESSED, '', 'the press unread'));
  let relSrc = null, relWhy = '';
  // stale-pins: kept — 6b620ab1f is the release before the hold (2.369.423): the red is ITS wrapper, whatever the tree's tip
  try { relSrc = execFileSync('git', ['-C', REPO, 'show', '6b620ab1f:data/bin/chat-wrapper.js'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 20000 }); } catch { relWhy = 'git show 6b620ab1f:data/bin/chat-wrapper.js failed in this checkout (a depth-1 clone holds no release commit) — the cut copy below is the red that always runs'; }
  const REL = relSrc && !relSrc.includes(BRANCH) ? copyOf('release', relSrc) : null;
  if (relSrc && !REL) relWhy = 'the release\'s wrapper already holds the hold\'s branch';
  const LANE = path.join(REPO, 'data/bin/chat-wrapper.js');
  const FALLBACK = JSON.parse(ad.formatInterrupt({ webuiOrigin: 'fallback-stop' }));
  const [C, Q, LT, RC, RX, FB, NR, NRX] = await Promise.all([
    run(LANE, 'lane', { acts: FLOW }), run(LANE, 'quiet', { mode: 'quiet', acts: FLOW }), run(LANE, 'late', { mode: 'late', acts: FLOW }),
    REL ? run(REL, 'release', { acts: FLOW }) : Promise.resolve(null), run(CUT, 'cut', { acts: FLOW }),
    run(LANE, 'fallback', { acts: [A, R, STOP(FALLBACK), TURN(3), NEXT(4)] }),
    run(LANE, 'noresult', { scene: 'noresult', acts: FLOW }), run(NOCLEAR, 'noresult-red', { scene: 'noresult', acts: FLOW }),
  ]);
  const [LF, LFX, GL, GLX, OR, ORX, PR, PRX, AF, TW] = await Promise.all([
    run(LANE, 'latefollow', { scene: 'latefollow', acts: FLOW }), run(LATEWORD, 'latefollow-red', { scene: 'latefollow', acts: FLOW }),
    run(LANE, 'goal', { scene: 'goal', acts: [A, R, STOP(), GOAL, TURN(3, 'task'), NEXT(4)] }), run(ANYGOAL, 'goal-red', { scene: 'goal', acts: [A, R, STOP(), GOAL, TURN(3, 'task'), NEXT(4)] }),
    run(LANE, 'origin', { scene: 'origin', acts: [A, R, STOP(), FRAME(3, 'MARK-C1 continue the work', { origin: 'auto-resume' }), TURN(4, 'task'), NEXT(5)] }),
    run(ANYFRAME, 'origin-red', { scene: 'origin', acts: [A, R, STOP(), FRAME(3, 'MARK-C1 continue the work', { origin: 'auto-resume' }), TURN(4, 'task'), NEXT(5)] }),
    run(LANE, 'pressed', { scene: 'pressed', acts: [A, R, STOP(), FRAME(3, 'MARK-C2 continue the work', { origin: 'auto-resume', byPress: true }), TURN(4, 'task'), NEXT(5)] }),
    run(NOPRESS, 'pressed-red', { scene: 'pressed', acts: [A, R, STOP(), FRAME(3, 'MARK-C2 continue the work', { origin: 'auto-resume', byPress: true }), TURN(4, 'task'), NEXT(5)] }),
    run(LANE, 'after', { scene: 'after', acts: [A, R, STOP(), NEXT(3), TURN(4, 'task')] }),
    run(LANE, 'two', { scene: 'two', acts: [A, R, STOP(), TURN(3), TURN(4, 'task2'), NEXT(5)] }),
  ]);
  // row B-939e: the same recording with its task's word MARKED `waiting_on_agents` (2.1.335 declares it, no run has shown it: made from the recorded one)
  const MARKED = path.join(path.dirname(CUT), 'marked.json'), WAITS = ' && !(wait && wait.waits)';
  fs.writeFileSync(MARKED, S({ ...FX, groups: { ...FX.groups, 'task-end': grp('@task-end').map((r) => (r.subtype === 'task_notification' ? { ...r, waiting_on_agents: true } : r)) } }));
  const HW = { fixture: MARKED, acts: [A, R, STOP(), TURN(3)] };
  const [WT, WTX] = await Promise.all([run(LANE, 'waits', HW), run(copyOf('waits-unread', anchored(src, WAITS, '', 'the mark unread at the hold')), 'waits-red', HW)]);
  // what the replay got (the CLI's stdin, in order): the interrupts by their kind, and where the leg's word came
  const ints = (r) => r.got.filter((f) => f.type === 'control_request' && f.request && f.request.subtype === 'interrupt').map((f) => String(f.request_id || ''));
  const kinds = (r) => ints(r).map((x) => (/^vs-stop-follow-/.test(x) ? 'follow' : /^vs-stop-hold-/.test(x) ? 'hold' : 'person'));
  const holdAt = (r) => r.got.findIndex((f) => f.type === 'control_request' && /^vs-stop-hold-/.test(String(f.request_id || '')));
  const goAt = (r) => r.got.findIndex((f) => f.type === 'replay_go');
  const saidIn = (r, a, b) => r.recs.slice(a, b).filter((x) => x.type === 'assistant' && x.message?.model !== '<synthetic>').map((x) => (x.message.content || []).map((c) => c.text || '').join(''));
  const holds = (r, b) => r.recs.slice(0, b).filter((x) => x.type === 'result' && x.webui_stop_hold).map((x) => x.webui_stop_hold);
  const readAt = (r) => r.recs.findIndex((x) => x.type === 'input_handover' && x.state === 'landed' && x.via === 'after-stop' && (x.msg_ids || []).includes('m-r'));
  // R's chip, as a page draws it from the wrapper's buffer (the copy, the drop record, the hand-over words — the live path, §6's)
  const chipOf = (text) => {
    const mm = createMessageManager('claude', 'hold-chip');
    for (const x of lines(text)) if (x.webui_copy || x.type === 'queue_dropped' || x.type === 'input_handover' || x.type === 'queued_input') mm.processLive(x);
    const m = mm.messages.find((x) => x.webuiMsgId === 'm-r');
    return m ? m.queueState || null : 'no bubble';
  };
  // the rows a page draws from the results: the hold's word rides each (one per turn), the row's own words unchanged
  const rowsOf = (r, b) => { const mm = createMessageManager('claude', 'hold-rows'); for (const x of r.recs.slice(0, b)) if (x.type === 'result') mm.processLive(x); return mm.messages.filter((m) => m.role === 'system'); };
  const rows = (r, b) => rowsOf(r, b).filter((m) => m.content?.[0]?.stopHeld).map((m) => ({ text: m.content[0].text, ...m.content[0].stopHeld }));
  const scenes = [C, Q, LT, RX, FB, NR, NRX, LF, LFX, GL, GLX, OR, ORX, PR, PRX, AF, TW, WT, WTX, ...(RC ? [RC] : [])];
  ok(gateOf(scenes.every((r) => !r.missed)) && !!TASK && !!TASK2, `§8d every scene stood on its facts (${scenes.map((r) => `${r.label}: ${r.missed || 'formed'}`).join(' · ')}) and the recording names its background task («${TASK}»; the second scene's «${TASK2}»)`, scenes.filter((r) => r.missed).map((r) => r.label + ': ' + r.missed));
  // ── the recording through this wrapper ──
  ok(S(kinds(C)) === S(['person', 'follow', 'hold']) && holdAt(C) >= 0 && holdAt(C) < goAt(C),
    '§8d (r5807\'s first law) THE HOLD: the turn the CLI began by itself after the Stop — the background task\'s notification, after the window had settled at its idle — is INTERRUPTED on its init, in that tick (the CLI read it before the leg\'s word): the person\'s Stop, the follow-up\'s, the hold\'s', { kinds: kinds(C), holdAt: holdAt(C), goAt: goAt(C) });
  ok(saidIn(C, C.atStop, C.beforeNext.n).length === 0, '§8d …NOTHING THE PERSON DID NOT SEND IS ANSWERED: no answer from the Stop to the person\'s next message (the release answered R there — the red below)', saidIn(C, C.atStop, C.beforeNext.n));
  const cHolds = holds(C, C.beforeNext.n);
  ok(S(cHolds) === S([{ by: 'held' }, { by: 'task', tasks: [{ description: TASK, status: 'completed' }] }]),
    '§8d …SAID ONCE, BY WHAT WOKE IT: R\'s own follow-up says the message it still held, the notification\'s turn names its background task by its own words (kept past the stopped turn\'s result, which clears the wrapper\'s task list) — one word per turn, on that turn\'s result', cHolds);
  const cRows = rows(C, C.beforeNext.n);
  ok(S(cRows) === S([{ text: 'Interrupted', by: 'held' }, { text: 'Interrupted', by: 'task', tasks: [TASK] }]),
    '§8d …and the page draws each once, beside that turn\'s own «Interrupted» row (whose words are unchanged): no row of its own, nothing to search in another language', cRows);
  ok(chipOf(C.beforeNext.buf) === 'kept' && chipOf(C.buf) === 'read' && readAt(C) >= C.beforeNext.n,
    '§8d (r5807\'s third law) THE CHIP IS TRUE: R is «Unread when stopped» while no answered request carried it, and «read» once the person\'s next message was answered (it rode that request: it is in the CLI\'s conversation)', { beforeNext: chipOf(C.beforeNext.buf), after: chipOf(C.buf), readAt: readAt(C), next: C.beforeNext.n });
  ok(C.got.filter((f) => f.type === 'user' && S(f).includes('MARK-R a rider')).length === 1, '§8d …NEVER SENT AGAIN: the CLI got R once — kept means it stays in the conversation, nothing re-sends it');
  ok(gateOf(/the Stop's hold ended: the person's message reached the CLI \(1 turn\(s\) the CLI began by itself were interrupted while it stood\)/.test(C.log)) && gateOf(saidIn(C, C.beforeNext.n).includes('reply MARK-R MARK-N2')) && kinds(C).length === 3,
    '§8d (r5807\'s fifth law) THE HOLD ENDS AT THE PERSON\'S NEXT OWN MESSAGE: said once, and that message\'s turn runs and is answered (no fourth interrupt)', { log: C.log.split('\n').filter((l) => /hold/.test(l)) });
  ok(gateOf(/the Stop's frames: judged on the CLI's own words/.test(C.log)) && gateOf(/the Stop's frames: the CLI said nothing of what it holds — judged on the inits, as before/.test(Q.log))
    && !Q.recs.some((x) => x.type === 'command_lifecycle' || (x.type === 'control_response' && x.response && x.response.response && 'still_queued' in x.response.response)),
    '§8d (r5807\'s fourth law) THE CLI\'S OWN WORDS: where it states its queue (2.1.332: the interrupts\' still_queued, its command lifecycle) the riders are judged on them, said; an older CLI\'s shape (the same recording without those lines — the witness: none reached the wrapper) is judged as before, said');
  ok(S(kinds(Q)) === S(['person', 'follow', 'hold']) && S(holds(Q, Q.beforeNext.n)) === S(cHolds) && chipOf(Q.beforeNext.buf) === 'kept' && chipOf(Q.buf) === 'read' && saidIn(Q, Q.atStop, Q.beforeNext.n).length === 0,
    '§8d …and an older CLI is held the same: the hold needs no word of the CLI (the same interrupts, the same words, the same chips)', { kinds: kinds(Q), holds: holds(Q, Q.beforeNext.n) });
  const lHolds = holds(LT, LT.beforeNext.n), lRows = rows(LT, LT.beforeNext.n);
  ok(lHolds.length === 2 && lHolds[1].by === 'task' && S(lHolds[1].late) === S({ how: 'answered', cut: false, tokens: 13 }) && lRows.length === 2 && lRows[1].own === true && S(lRows[1].late) === S({ how: 'answered', cut: false })
    && saidIn(LT, LT.atStop, LT.beforeNext.n).length === 1 && readAt(LT) > 0 && readAt(LT) < LT.beforeNext.n && chipOf(LT.beforeNext.buf) === 'read',
    '§8d …A REQUEST ALREADY GONE IS SAID AS IT IS: the CLI read the hold\'s interrupt after the turn\'s request had left (placed: the replay answers first) — its answer stands, the word says it went to the model and was answered (its own row: the result drew none), and R is READ at once (that answered request carried it)', { lHolds, lRows, readAt: readAt(LT) });
  // ── r5988 (a): WHAT STOPPED THE TURN is said — the person's Stop, or the product's own stop on a model fallback ──
  const fbStop = FB.got.find((f) => f.type === 'control_request' && f.request && f.request.subtype === 'interrupt' && !/^vs-stop-/.test(String(f.request_id || '')));
  ok(S(holds(FB, FB.beforeNext.n)) === S([{ by: 'held', stop: 'fallback' }, { by: 'task', tasks: [{ description: TASK, status: 'completed' }], stop: 'fallback' }]) && gateOf(rows(FB, FB.beforeNext.n).every((x) => x.stop === 'fallback'))
    && !!fbStop && !('webui_origin' in fbStop) && !cHolds.some((h) => 'stop' in h),
    '§8d (r5988 (a)) the product\'s OWN stop (the pool\'s, on a model fallback the person\'s setting forbids) names itself on the interrupt: the hold\'s words say VibeSpace stopped the turn, never «your Stop» — and the name is taken off the line before the CLI reads it (a person\'s Stop carries none)', { fb: holds(FB, FB.beforeNext.n), fbStop });
  // ── r5988 (c): a held turn that ENDED WITH NO RESULT leaves no word for the person's own next turn ──
  const nrNext = NR.recs.slice(NR.beforeNext.n).filter((x) => x.type === 'result'), nrxNext = NRX.recs.slice(NRX.beforeNext.n).filter((x) => x.type === 'result');
  ok(S(kinds(NR)) === S(['person', 'follow', 'hold']) && nrNext.length === 1 && !nrNext[0].webui_stop_hold && verdictOf(/ended with no result record — its word is not carried onto the next turn/.test(NR.log)),
    '§8d (r5988 (c)) a held turn that ended with NO result record (placed: the replay answers the hold\'s interrupt with its marker and idle alone): the person\'s next turn carries no hold word — the stale mark is cleared at the next start, said', { nrNext: nrNext.map((x) => x.webui_stop_hold || null) });
  ok(nrxNext.length === 1 && !!nrxNext[0].webui_stop_hold, '§8d RED CONTROL (r5988 (c)) a wrapper that clears the mark only at a result: the person\'s own next turn is drawn «started by itself» (and, answered, «billed»)', nrxNext.map((x) => x.webui_stop_hold || null));
  // ── r5988 M2: the window's follow-up that WENT OUT LATE is said by its late fact alone ──
  const lf1 = LF.recs.filter((x) => x.type === 'result')[1], lfx1 = LFX.recs.filter((x) => x.type === 'result')[1];   // the window's follow-up's result (the Stop's own is the first)
  const lfRow = (r, b) => rowsOf(r, b).filter((m) => m.content?.[0]?.stopLate).map((m) => ({ stopLate: !!m.content[0].stopLate, stopHeld: m.content[0].stopHeld || null }));
  ok(!!lf1 && !!lf1.webui_stop_late && !lf1.webui_stop_hold && S(lfRow(LF, LF.beforeNext.n)) === S([{ stopLate: true, stopHeld: null }]) && chipOf(LF.beforeNext.buf) === 'read',
    '§8d (r5988 M2) the window\'s follow-up that WENT OUT LATE (placed: the replay answers it before its interrupt is read): its result carries the late fact ALONE — the page says «had already gone to the model», never «did not run… goes with your next message» beside it, and R\'s chip says read', { late: lf1 && lf1.webui_stop_late, hold: lf1 && lf1.webui_stop_hold, rows: lfRow(LF, LF.beforeNext.n) });
  ok(!!lfx1 && !!lfx1.webui_stop_late && !!lfx1.webui_stop_hold, '§8d RED CONTROL (r5988 M2) the first form (the «held» word on every follow-up): the late follow-up is told both — answered and billed, AND «not run, goes with your next message»', lfx1 && { late: lfx1.webui_stop_late, hold: lfx1.webui_stop_hold });
  // ── r5988 M1: a goal clear the HUB writes by itself leaves the hold standing ──
  ok(S(kinds(GL)) === S(['person', 'follow', 'hold']) && saidIn(GL, GL.atStop, GL.beforeNext.n).length === 0 && gateOf(/a goal clear of the hub's own \(goal-sync\) while a Stop holds: the meta written, the CLI not asked, the hold stands/.test(GL.log))
    && !GL.got.some((f) => f.type === 'user' && S(f).includes('/goal clear')),
    '§8d (r5988 M1) a goal clear the HUB writes by itself (goal-sync names its origin) after the Stop: the hold stands, the CLI is not asked (its «/goal clear» would arm the turn gate and let the next turn through as ours), and the task\'s turn after it is interrupted', { kinds: kinds(GL) });
  ok(S(kinds(GLX)) === S(['person', 'follow']) && verdictOf(saidIn(GLX, GLX.atStop, GLX.beforeNext.n).includes('done after the tool MARK-R')), '§8d RED CONTROL (r5988 M1) the first form (every goal frame ends the hold): the hub\'s own clear ends it, and the task\'s turn answers R after the person\'s Stop', { kinds: kinds(GLX), said: saidIn(GLX, GLX.atStop, GLX.beforeNext.n) });
  // ── r5988 (d) / (e): a frame nobody pressed vs a press; a task that ends after the person speaks; two tasks in one hold ──
  ok(S(kinds(OR)) === S(['person', 'follow', 'hold']) && S(saidIn(OR, OR.atStop, OR.beforeNext.n)) === S(['reply MARK-C1']),
    '§8d (r5988 (d)) a frame VibeSpace writes after the Stop (an automatic continue, nobody pressed): its own turn runs — and the hold STANDS, so the task\'s turn after it is interrupted', { kinds: kinds(OR), said: saidIn(OR, OR.atStop, OR.beforeNext.n) });
  ok(S(kinds(ORX)) === S(['person', 'follow']) && verdictOf(saidIn(ORX, ORX.atStop, ORX.beforeNext.n).includes('done after the tool MARK-R')), '§8d RED CONTROL (r5988 (d)) the origin term taken out of the person\'s test: the automatic continue ends the hold, and the task\'s turn answers R', { kinds: kinds(ORX) });
  ok(S(kinds(PR)) === S(['person', 'follow']) && S(saidIn(PR, PR.atStop, PR.beforeNext.n)) === S(['reply MARK-C2', 'done after the tool MARK-R']) && verdictOf(/the Stop's hold ended: the person's message reached the CLI/.test(PR.log)),
    '§8d (r5988 (e)) a PRESS that sends a frame (a pressed continue: its origin, and the press\'s own mark) is the person speaking: it ends the hold, and the task\'s turn after it runs as at the release', { kinds: kinds(PR), said: saidIn(PR, PR.atStop, PR.beforeNext.n) });
  ok(S(kinds(PRX)) === S(['person', 'follow', 'hold']), '§8d RED CONTROL (r5988 (e)) the press\'s mark unread: a pressed continue leaves the hold standing, and the task\'s turn after the person\'s press is interrupted', kinds(PRX));
  ok(S(kinds(AF)) === S(['person', 'follow']) && gateOf(saidIn(AF, AF.beforeNext.n).includes('done after the tool MARK-R')) && S(holds(AF, AF.recs.length)) === S([{ by: 'held' }]),
    '§8d (r5988 (d)) a task that ends AFTER the person\'s next message: its turn runs as at the release (the hold ended with that message)', { kinds: kinds(AF), said: saidIn(AF, AF.beforeNext.n) });
  ok(S(kinds(TW)) === S(['person', 'follow', 'hold', 'hold']) && S(holds(TW, TW.beforeNext.n)) === S([{ by: 'held' }, { by: 'task', tasks: [{ description: TASK, status: 'completed' }] }, { by: 'task', tasks: [{ description: TASK2, status: 'completed' }] }]) && saidIn(TW, TW.atStop, TW.beforeNext.n).length === 0,
    '§8d (r5988 (d)) TWO task ends inside one hold: each turn interrupted and said ONCE, each by its own task\'s words — no third interrupt, no loop, nothing answered', { kinds: kinds(TW), holds: holds(TW, TW.beforeNext.n) });
  // ── row B-939e: a helper that waits for its own helpers has not ended, and is not what woke the turn ──
  const woke = [WT, WTX].map((r) => holds(r, r.beforeNext.n).at(-1) || {});
  ok(S(kinds(WT)) === S(['person', 'follow', 'hold']) && !!woke[0].by && woke[0].by !== 'task' && !('tasks' in woke[0]), '§8d (row B-939e) a helper that only waits for its own is named by no hold: the turn after its marked word is interrupted as any, and not said to be started by its end', woke[0]);
  ok(woke[1].by === 'task' && S((woke[1].tasks || []).map((t) => t.description)) === S([TASK]), '§8d RED CONTROL (row B-939e) the mark unread there: the turn is said to be started by the end of a helper that has not ended', woke[1]);
  // ── RED: the release ──
  if (RC) ok(ints(RC).length === 2 && gateOf(saidIn(RC, RC.atStop, RC.beforeNext.n).includes('done after the tool MARK-R')) && holds(RC, RC.beforeNext.n).length === 0 && chipOf(RC.buf) === 'kept',
    '§8d RED CONTROL the release\'s wrapper (2.369.423) over the same recording: the notification\'s turn runs and ANSWERS R after the person\'s Stop, nothing says so, and R stays «Unread when stopped» after the next message read it', { ints: ints(RC), said: saidIn(RC, RC.atStop, RC.beforeNext.n) });
  else console.log(`  ⊘ SKIP §8d the release's wrapper as a red — ${relWhy}`);
  ok(ints(RX).length === 2 && verdictOf(saidIn(RX, RX.atStop, RX.beforeNext.n).includes('done after the tool MARK-R')), '§8d RED CONTROL this wrapper with the hold\'s branch cut (a copy): the notification\'s turn runs and answers R after the Stop', { ints: ints(RX), said: saidIn(RX, RX.atStop, RX.beforeNext.n) });
  // ── PURE: the fourth law over the window's own helpers (the slice §8 reads), a rider that rode the tool result, no follow-up ──
  const cut = (from, to) => { const a = src.indexOf(from), b = a < 0 ? -1 : src.indexOf(to, a); if (a < 0 || b < 0) throw new Error(`the anchor «${from.slice(0, 40)}» is not in the source`); return src.slice(a, b); };
  const SLICE = cut('let initNamesSeen = false;', '/** EVERY FRAME A STOP TOUCHED SETTLES ONCE');
  const build = (s) => new Function('stopping', 'copies', 'record', 'settleCopies', 'log', 'const doubts = new Map();\n' + s + '\nreturn { noteCliQueueWords, landRiding };');   // eslint-disable-line no-new-func
  const judge = (s, words) => {
    const out = [], stopping = { riding: ['m-b'], follows: 0, namesSaid: false, named: new Set(), kept: [] };
    const f = build(s)(stopping, new Map([['m-b', { cliUuid: 'u-b' }]]), (type, o) => out.push({ type, ...o }), () => { }, () => { });
    for (const m of words) f.noteCliQueueWords(m);
    f.landRiding('idle');
    return { landed: out.filter((r) => r.type === 'input_handover' && r.state === 'landed').flatMap((r) => r.msg_ids), said: !!stopping.cliSaid };
  };
  const SQ = (ids) => ({ type: 'control_response', response: { subtype: 'success', request_id: 'x', response: { still_queued: ids } } });
  const LC = (state) => ({ type: 'command_lifecycle', command_uuid: 'u-b', state });
  ok(S(judge(SLICE, []).landed) === '["m-b"]' && S(judge(SLICE, [SQ(['u-b'])]).landed) === '[]' && S(judge(SLICE, [LC('started')]).landed) === '[]' && S(judge(SLICE, [LC('queued')]).landed) === '[]'
    && S(judge(SLICE, [LC('cancelled')]).landed) === '["m-b"]' && S(judge(SLICE, [SQ([])]).landed) === '["m-b"]' && gateOf(judge(SLICE, [SQ([])]).said) && !judge(SLICE, []).said,
    '§8d (the fourth law, PURE over the window\'s helpers) a rider that rode the tool result, no follow-up: it lands as before — unless the CLI LISTS it in an interrupt\'s still_queued, or names it queued / started in its lifecycle: then it is still the CLI\'s, kept (a cancelled line names nothing it holds); an empty list is the CLI stating its queue');
  const BLIND = '  for (const u of ids) if (typeof u === \'string\' && u) { stopping.named.add(u); stopping.cliSaid = true; }\n';
  ok(SLICE.split(BLIND).length === 2 && S(judge(anchored(SLICE, BLIND, '', 'a window deaf to the CLI\'s words'), [SQ(['u-b'])]).landed) === '["m-b"]', '§8d RED CONTROL a window deaf to the CLI\'s words lands the rider the CLI said it still held');
  // ── THE WIRING ──
  const fnBody = (header) => { const i = src.indexOf(header); const j = i < 0 ? -1 : src.indexOf('\n}\n', i); return i < 0 || j < 0 ? '' : src.slice(i, j); };
  const chainOk = (() => { const a = src.indexOf('      else if (stopping && stopping.held > 0) {'), b = src.indexOf(BRANCH), c = src.indexOf('      } else if (cliOwesTurn) {', b); return a >= 0 && b > a && c > b; })();
  // the hold is set in the interrupt's own tick, right after its write (r5172's three lines unchanged: the drop, then the interrupt) —
  // nothing the CLI says is read before it
  const STOP_ROAD = "          try { dropHeldForStop(); } finally { handedAfterStop = false; }\n          if (!holdEarlyStop(line)) stopGoes(line);   // B-2f5a\n          noteStopBy(stopBy);";
  ok(gateOf(chainOk) && gateOf(/holdTurn\(msg\);/.test(src.slice(src.indexOf(BRANCH), src.indexOf('      } else if (cliOwesTurn) {', src.indexOf(BRANCH)))))
    && !/setTimeout|setImmediate|await |\.then\(/.test(fnBody('function holdTurn(msg) {')) && gateOf(/sendChild\(JSON\.stringify\(\{ type: 'control_request', request_id: `vs-stop-hold-/.test(fnBody('function holdTurn(msg) {')))
    && src.split(STOP_ROAD).length === 2 && verdictOf(/if \(!stopHold\) stopHold = \{ at: Date\.now\(\), stop \};/.test(fnBody('function noteStopBy(by) {'))),
    '§8d WIRING: the hold\'s branch sits in the init\'s chain after the window\'s and before the owed turn\'s; it interrupts in that tick (no timer, no await); the hold starts at the Stop, in memory, in the interrupt\'s own tick (no line of the CLI is read before it), naming who stopped it');
  const ends = (src.match(/endStopHold\(/g) || []).length, holdLines = src.split('\n').filter((l) => /\bstopHold\b/.test(l));
  ok(ends === 4 && gateOf(/if \(stopHold && personSpoke\(o\)\) endStopHold\(/.test(fnBody('function forwardUser(line, o, buffered) {'))) && gateOf(/endStopHold\(/.test(fnBody('function handOver('))) && gateOf(src.includes("if (stopHold) endStopHold('the person set a goal');"))
    && gateOf(holdLines.every((l) => !/setTimeout|boundTimer|armBound|settleStop\(/.test(l))) && !/stopHold/.test(fnBody('function settleStop(why) {')) && !/stopHold/.test(fnBody('function armBound() {')) && !/stopHold/.test(fnBody('function startChild() {')),
    '§8d (the fifth law) WIRING: the hold ends ONLY where the person\'s own frame reaches the CLI (sent or drained, handed over, a goal the person set) — no clock, no settle, no bound, no CLI restart names it', { ends, holdLines: holdLines.length });
  ok(gateOf(src.includes("    if (stopping && (msg.type === 'control_response' || msg.type === 'command_lifecycle')) noteCliQueueWords(msg);")) && (src.match(/noteCliQueueWords\(msg\)/g) || []).length === 2,
    '§8d WIRING: the CLI\'s queue words are read inside the Stop window only (one call, beside the window\'s records)');
  // the hub's own doors name what they are: goal-sync's clear an origin, the pool's fallback stop its origin, a pressed continue its press
  const GS = read('src/server/goal-sync.js'), UPE = read('src/server/usage-pool-engine.js'), ARS = read('src/server/auto-resume.js'), SRV = read('server.js'), CC = read('src/adapters/claude-code.js');
  ok(gateOf(GS.includes("JSON.stringify({ type: 'set-goal', goal: null, webui_origin: 'goal-sync' })")) && gateOf(UPE.includes("pressStop(session, id, adapter, { origin: 'fallback-stop', ")) && gateOf(read('src/server/press-road.js').includes('origin ? adapter.formatInterrupt({ webuiOrigin: origin }) : adapter.formatInterrupt();'))
    && gateOf(ARS.includes('sendToSession(e.id, s2, text, { ...carried, byPress: isPress(pressed) }))')) && gateOf(ARS.includes('sendToSession(id, s2, text, { ...carried, byPress: !!pressPaid || !!a2.ofPress }))')) && gateOf(SRV.includes("{ origin: 'auto-resume', byPress: !!(carried && carried.byPress) }"))
    && JSON.parse(ad.formatChatInput('x', 'm', { origin: 'auto-resume', byPress: true }).stdinPayload).webui_pressed === true
    && ![undefined, null, false, 1, 'yes', { by: 'a press' }].some((p) => 'webui_pressed' in JSON.parse(ad.formatChatInput('x', 'm', { origin: 'auto-resume', byPress: p }).stdinPayload))
    && JSON.parse(ad.formatInterrupt({ webuiOrigin: 'fallback-stop' })).webui_origin === 'fallback-stop' && !('webui_origin' in JSON.parse(ad.formatInterrupt())) && !('webui_origin' in JSON.parse(ad.formatInterrupt({ origin: 'x', backend: 'claude' }))),
    '§8d WIRING (r5988 M1 / (a) / (e)): the hub\'s own goal clear names its origin; the pool\'s fallback stop names itself; both continue roads (the press\'s test, the bulk press) carry only the WORD that a press asked them (`byPress`, true on the attended branch alone — the press itself never leaves its request: test-spend-paths §2b), and the one send writes it; the adapter writes those marks only when asked (a session object handed to formatInterrupt names nothing)');
  // r6103 (1): A CLIENT'S TEXT CANNOT SET THE HUB'S OWN MARKS — a raw frame (a client-built text that parses as a frame) carrying its
  // own «pressed» and origin words: they are taken out before the hub's own are added; a frame with neither keeps its bytes
  const FENCE = "    if (parsed && ('webui_pressed' in parsed || 'webui_origin' in parsed)) { delete parsed.webui_pressed; delete parsed.webui_origin; text = JSON.stringify(parsed); }\n";
  const RAW = '{"type":"user","message":{"role":"user","content":[{"type":"text","text":"x"}]},"webui_pressed":true,"webui_origin":""}';
  const PLAIN = '{"type":"user",  "message":{"role":"user","content":[{"type":"text","text":"y"}]}}';
  const marksOf = (A, text, opts) => { const f = JSON.parse(A.formatChatInput(text, 'm-raw', opts).stdinPayload); return { pressed: f.webui_pressed, origin: f.webui_origin }; };
  const MUT = mutantCopies('claude-steer-fence', REPO);
  const NF = new (MUT.load('src/adapters/claude-code.js', anchored(read('src/adapters/claude-code.js'), FENCE, '', 'the client-text fence cut'), 'no-fence').ClaudeCodeAdapter)({ buffersDir: os.tmpdir() });
  ok(S(marksOf(ad, RAW)) === '{}' && S(marksOf(ad, RAW, { origin: 'auto-resume' })) === S({ origin: 'auto-resume' }) && S(marksOf(ad, RAW, { byPress: true })) === S({ pressed: true })
    && ad.formatChatInput(PLAIN, 'm-p').stdinPayload === '{"webui_msg_id":"m-p",' + PLAIN.slice(1),
    '§8d (r6103 (1)) A CLIENT\'S TEXT CANNOT SET THE HUB\'S OWN MARKS: a raw frame\'s own «pressed» and origin words are taken out before the hub\'s own are added (the later copy of a key wins on parse) — no press, no origin it was not given; a frame that carries neither keeps its bytes (spliced as before)',
    { bare: marksOf(ad, RAW), origin: marksOf(ad, RAW, { origin: 'auto-resume' }), pressed: marksOf(ad, RAW, { byPress: true }) });
  ok(marksOf(NF, RAW).pressed === true && marksOf(NF, RAW).origin === '', '§8d RED CONTROL (r6103 (1)) the adapter without the fence: the raw frame\'s own «webui_pressed»: true reaches the wrapper (the hold ends on a press nobody made) and its empty origin passes the person\'s test', marksOf(NF, RAW));
  // ── THE PAGE'S WORDS (en, zh, ja) and the chip's row ──
  const CR = read('src/lib/chat-renderers.js'), ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  const WOKE = ['After your Stop, a background task finished ({name}) and the agent began a turn for it', 'After your Stop, a background task finished and the agent began a turn for it',
    'After your Stop, the agent began a turn for the message it still held', 'After your Stop, the agent began a turn by itself'];
  const FB_PRE = 'After VibeSpace stopped the turn (a model fallback your setting forbids), ';
  const KEYS = ['After your Stop, a background task finished ({name}) — no turn was run for it; its notice goes with your next message',
    'After your Stop, a background task finished — no turn was run for it; its notice goes with your next message',
    'After your Stop, the agent did not run the message it still held — it goes with your next message',
    'After your Stop, the agent started a turn by itself — it was stopped; nothing goes to the model until your next message',
    'Its request had already gone to the model before the Stop reached it — it was answered, and it is billed',
    'Its request had already gone to the model before the Stop reached it — it was cut off at once, and it may be billed',
    'Read after the Stop — it went with a later message',
    'It was stopped as it began — its request may already have reached the model (the CLI reported no usage for it)',
    'The agent read this message after the Stop, in a later request — sending it again would repeat it',
    FB_PRE + 'a background task finished ({name}) — no turn was run for it; its notice goes with your next message', FB_PRE + 'a background task finished — no turn was run for it; its notice goes with your next message',
    FB_PRE + 'the agent did not run the message it still held — it goes with your next message', FB_PRE + 'the agent started a turn by itself — it was stopped; nothing goes to the model until your next message',
    ...WOKE, ...WOKE.map((x) => x.replace('After your Stop, ', FB_PRE))];
  ok(gateOf(KEYS.every((k) => CR.includes(`t('${k}'`))) && verdictOf([ZH, JA].every((D) => KEYS.every((k) => D.includes(`  "${k}": "`)))), `§8d the page says each word through t(), in en, zh and ja (${KEYS.length} of them: the person's Stop and VibeSpace's own, a turn not yet gone and one already gone)`, KEYS.filter((k) => !CR.includes(`t('${k}'`) || !ZH.includes(`  "${k}": "`) || !JA.includes(`  "${k}": "`)));
  ok(gateOf(CR.includes("const addLine = (el, text, cls) => { const line = document.createElement('div'); line.className = `chat-system ${cls}`; line.textContent = text; el.appendChild(line); };")) && gateOf(CR.includes("if (held && held.own) { const [first, ...more] = heldLines(held);"))
    && gateOf(CR.includes(HL_NOW))
    && gateOf(CR.includes("state === 'read' ? t('Read after the Stop — it went with a later message')")) && gateOf(/state !== 'read' && state !== 'handed'/.test(CR)) && gateOf(QC.QUEUE_CHIPS.read) && QC.QUEUE_CHIPS.read.place === 'next-turn' && QC.QUEUE_CHIPS.read.inTurn === true,
    '§8d WIRING: the hold\'s word beside its row (as text — a background task\'s words are the agent\'s), or its own row; a turn whose request had already gone says what woke it and its late fact, never «no turn was run» (the same shape as r5988 M2); the «read» chip is drawn, a row of the chip table (where «kept» drew it)');
  // B-5d6c (主开发 r6369 / r6394): THE TWO WAYS, ON THE PAGE — the renderer's OWN hold-line functions (its slice from stopHeldLine to addLine:
  // pure, t() aside) over the rows this replay's records drew. A turn with a late fact (an answer, its own tokens) says what woke it and
  // that fact, as the release says it; every other held turn (no answer, no usage of its own — 2.1.332 leaves the same records whether its
  // request reached the model or never left: int361/logs/b-fcd6-record-F, b-5d6c-record-R1) says what woke it and NEITHER known, never the
  // calm words. The rows carry no new field, so a record a .426 wrapper wrote reads the same. RED: the release's heldLines (a copy)
  const UNK = 'It was stopped as it began — its request may already have reached the model (the CLI reported no usage for it)';
  const hlSlice = (() => { const a = CR.indexOf(HL_FROM), b = a < 0 ? -1 : CR.indexOf(HL_TO, a); return a < 0 || b < 0 ? null : CR.slice(a, b); })();
  const tw = (k, v) => (v ? k.replace(/\{(\w+)\}/g, (m, n) => (n in v ? String(v[n]) : m)) : k);
  const linesBy = (src) => { try { return new Function('t', src + '\nreturn heldLines;')(tw); } catch { return null; } };   // eslint-disable-line no-new-func
  const hlOne = !!hlSlice && hlSlice.split(HL_NOW).length === 2;
  const HLN = hlOne ? linesBy(hlSlice) : null, HLR = hlOne ? linesBy(hlSlice.replace(HL_NOW, HL_REL)) : null, HLD = hlOne ? linesBy(hlSlice.replace(HL_NOW, HL_DEAF)) : null;
  const drawn = (fn, rs) => (fn ? rs.map((x) => fn(x)) : null);
  const fbRows = rows(FB, FB.beforeNext.n), lateDrawn = drawn(HLN, lRows.filter((x) => x.late)) || [], deafDrawn = drawn(HLD, lRows.filter((x) => x.late)) || [];
  ok(S(drawn(HLN, cRows)) === S([['After your Stop, the agent began a turn for the message it still held', UNK], [`After your Stop, a background task finished (${TASK}) and the agent began a turn for it`, UNK]])
    && S(drawn(HLN, fbRows)) === S([[FB_PRE + 'the agent began a turn for the message it still held', UNK], [FB_PRE + `a background task finished (${TASK}) and the agent began a turn for it`, UNK]])
    && lateDrawn.length === 1 && lateDrawn[0].length === 2 && gateOf(/^After your Stop, a background task finished/.test(lateDrawn[0][0])) && lateDrawn[0][1] === 'Its request had already gone to the model before the Stop reached it — it was answered, and it is billed'
    && S(drawn(HLR, cRows)) === S([['After your Stop, the agent did not run the message it still held — it goes with your next message'], [`After your Stop, a background task finished (${TASK}) — no turn was run for it; its notice goes with your next message`]])
    && deafDrawn.length === 1 && deafDrawn[0].length === 2 && deafDrawn[0][1] === UNK,
    '§8d (B-5d6c) THE TWO WAYS, ON THE PAGE (the renderer\'s own functions over the rows this replay drew): KNOWN GONE says what woke the turn and its late fact, as the release says it; every other held turn says what woke it and NEITHER known («stopped as it began; its request may already have reached the model») — the person\'s Stop and VibeSpace\'s own alike. RED CONTROLS (copies): the release\'s heldLines gives the two recorded turns the calm words («did not run», «no turn was run»); a heldLines deaf to the late fact gives the gone turn «neither known» instead of «answered, and it is billed»',
    { now: drawn(HLN, cRows), fallback: drawn(HLN, fbRows), late: lateDrawn, release: drawn(HLR, cRows), deaf: deafDrawn });
  const OLDT = ['a notice that wakes it', 'after a Stop the agent starts no turn of its own before yours'];   // stale-pins: kept — an absence check: the retired titles' words stay gone
  ok(![CR, ZH, JA].some((t) => OLDT.some((o) => t.includes(o))) && verdictOf(CR.includes("t('Stop came before the agent read it. It stays in the conversation, and the next request the agent sends carries it — so there is no need to send it again')")),
    '§8d (r5988 (b)) the «kept» chip\'s title promises no more than the code does: the next request the agent sends carries it (yours, a frame VibeSpace writes, or a CLI that states no turn word) — the two retired titles left the renderer and both dictionaries');
  // ── THE CENSUS (the row's hold 4): once the recording is a fixture, the «unmeasured» sentence is gone from where it stood ──
  const OLD1 = 'ONE SHAPE IS UNRECORDED', OLD2 = 'unmeasured: read it at the next recording';   // stale-pins: kept — the census: these words stay gone
  const T2 = ['data/bin/chat-wrapper.js', 'docs/kb-file-structure.md'].map((f) => [f, read(f)]);
  const stale = T2.filter(([, t]) => t.includes(OLD1) || t.includes(OLD2) || !t.includes('2.1.332-stop-rider-notification')).map(([f]) => f);
  ok(gateOf(fs.existsSync(FIX)) && !stale.length && verdictOf(read('docs/changelog-engineering.md').includes('2.1.332-stop-rider-notification')),
    '§8d THE CENSUS: the recording is a fixture, so the «unmeasured» sentence is gone from the wrapper and the kb\'s follow-ups paragraph — each names the recording instead — and the engineering log records it (its shipped 2.369.412 section keeps its words: a shipped section never changes)', stale);
  ok(!/\/tmp\/vs-|claude-\d{3,}\/|(?<!\/w)\/home\/|Linux \d|\bsk-ant|cc-socks\/\d{3,}/.test(FT) && FX.version === '2.1.332' && FX.scenes.recorded.length === 8 && gateOf(/scrubbed/.test(FT)) && verdictOf(/constructed/.test(FT)),
    '§8d the fixture carries none of the box: no scratch folder, no temp or home folder, no kernel line, no key — the scrub said in the file, and which groups are recorded and which made from them');
});
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
