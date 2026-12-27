#!/usr/bin/env node
// THE BADGE ALWAYS SHOWS THE MODE IN FORCE (主开发 r15767, lane bl-jobs; row B-54e3's follow) — a press of this page is shown at once, until a word
// comes. It is a safety word: «default» over a program that runs in another mode says who is asked before a change, and is wrong. What broke it:
//   ① A PRESS AND ITS WORD. The badge keeps the mode before a press, its way back. A yes told while the page was away (its socket down, the hub
//      restarted) never comes: the attach's status names the mode in force, and nothing older is left to go back to. A refusal or a loss is said by
//      the window that pressed, known by its own name, never by that way back: a turn's start, a status or the yes for an older press clears it while
//      a later press is on its way, and that one's loss was said to nobody (r15763); and every window's badge goes back at it, the presser's or not
//   ② A TURN'S START names the mode of its turn. A live one moves the badge where it ARRIVES, wherever its reader stands and whatever holds its card back
//      (a jump to the tail, a rebuild on its way); one replayed out of history (a page-up, a jump, a rebuild, a resume) moves nothing. A rebuild that
//      waits holds a status older than a word that comes meanwhile: the word is written into it (主开发 r15787)
//      A start whose record says what the one before it said has no record on a page (主开发 r18270): the hub says its mode as a press's yes, behind every
//      start's record; this page and one of the version before show it, and say nothing about it. What its frame says (a tool that failed, the folders of
//      its memory) an open page takes where the one card ARRIVES, for no later record brings it (主开发 r18307)
//   ③ THE HUB. An attach's status took the mode from the FIRST init record it met at the head of the history: the mode the run was started in. The
//      hub's own copy says the mode in force (every init and every confirmed press moves it), a view with none takes the NEWEST init
// The bar's status door, its way back and the menu's own press, the view's class with its roads for an op, a jump to the tail, a rebuild and a resume, and
// the store are the product's; the drawing of a bar or a card is not looked at, a page of history is handed in, and the hub's half of a word (the
// window's name said back) is test-answer-road's section 10, for a press with no id test-press-mode. NOT HERE: the program's own word that its
// mode changed (after an approved plan) moves the hub's copy and is told to no open page at this tree: its badge says «plan» to the next turn's start.
// RED CONTROLS: copies of the product, each with one thing undone.
import { anchored, scratchHome } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';

const { ok, report } = checker();
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf-8');
const cut = (src, from, to) => { const a = src.indexOf(from), z = src.indexOf(to, a); if (a < 0 || z < 0) throw new Error(`not in the file: ${from}`); return src.slice(a, z); };
const M = mutantCopies('mode-shown', REPO);
const BAR = 'src/lib/chat-status-bar.js', VIEW = 'src/lib/chat-view.js', STORE = 'src/session-store.js';

const src = read(BAR), view = read(VIEW), { pressMode, MODE_UNDELIVERED: WORDS } = require('../src/server/press-road.js');
const classOf = async (text, tag) => (await import(pathToFileURL(text ? M.write(BAR, text, tag) : path.join(REPO, BAR)).href)).ChatStatusBar;
const pressed = new Function('mode', 'ev', 'dropdown', cut(src, '        if (this._permModePrev === undefined) this._permModePrev = this._statusPermMode;', '      };\n      dropdown.appendChild(item);'));   // the menu's own press
globalThis.requestAnimationFrame ||= (fn) => setTimeout(fn, 0);
/** the view's class out of `text` (none: the product's); what it says to the person is handed to `say` */
const viewOf = async (text, tag) => ({ proto: (await import(pathToFileURL(text ? M.write(VIEW, text, tag) : path.join(REPO, VIEW)).href)).ChatView.prototype,
  words: (say) => new Function('t', 'showToast', 'showConfirmDialog', `return ({ ${cut(text || view, '  async _onPermissionModeAck({', '\n  /** Kill + resume with the mode')} });`)((x) => x, say, async () => { say('RESTART?'); return false; }) });
let records = 0;
const began = (mode, model) => ({ id: 'i' + (++records), role: 'system', content: [{ initData: { permissionMode: mode, ...(model ? { model } : {}) } }] });
const create = (message, seq) => ({ type: 'msg', op: 'create', sessionId: 's1', message, ...(seq ? { seq } : {}) });
/** a window: the real bar's doors on a bar that draws nothing, under the real view's roads on a list that draws nothing */
const page = (Bar, View = Product, name = 'w1') => {
  const said = [], bar = Object.assign(Object.create(Bar.prototype), { _askSeq: 0, _servedSeq: 0, _statusPermMode: 'default', _statusModel: 'model-a', _permModePrev: undefined, _pressBy: name || undefined, _sessionId: 's1', render() { }, _syncServed() { } });
  const nothing = Object.fromEntries(['_applyLiveMeta', '_trace', '_judgeLostSends', '_hideTyping', '_turnSeqNote', '_syncReviewAvailability', '_noteEndedForkOf', '_noteRecordKind', '_resetGapAfterJump', '_noteUserNav', '_forceScrollToBottom', '_modeArgsSay'].map((k) => [k, () => { }]));
  const v = Object.assign(Object.create(View.proto), View.words((x) => said.push(x)), nothing, { sessionId: 's1', _statusBar: bar, _loadingHistory: false, _pinned: true, _normEpoch: 'e1', _seqEpoch: 'e1', _lastSeq: 0,
    _messages: [], _elements: new Map(), _renderedMsgIds: new Set(), _total: 0, _windowStart: 0, _windowEnd: 0, _messageList: { querySelectorAll: () => [] }, _scrollBtn: { classList: { remove() { } } },
    _renderers: { renderSystemMsg: (m) => ({ el: null, sideEffect: { memoryPaths: AM.initFrameOf(m)?.memoryPaths } }) }, _readerActs: () => [], _beginHistoryLoad: () => () => { }, _setPinned: (x) => { v._pinned = x; }, _resetJitterMs: () => 60000,
    applyStatus: (s) => bar.applyStatus(s), loadHistory: (slab, total, live, meta) => { v._loadingHistory = true; for (const m of slab) v._onCreateMessage(m); v._loadingHistory = false; if (meta.chatStatus) v.applyStatus(meta.chatStatus); } });
  return { shown: () => bar._statusPermMode, said: () => said.join(' | '), hear: (word) => v._onPermissionModeAck(word), status: (s) => v.applyStatus(s), cards: () => v._messages.length, chip: () => bar._statusModel, pick: (model) => bar.setModel(model),
    /** the menu's press → the frame that went to the hub */
    press: (mode) => { let sent = null; bar._ws = { send: (m) => { sent = m; } }; pressed.call(bar, mode, null, null); return sent; },
    /** a turn's start: live, as the socket hands it over, or drawn out of history */
    /** a start whose frame names a tool that failed and a folder of memory, live; what the page has of either */
    start: (name) => { const m = began('default'); m.content[0].initData.frame = { mcpServers: [{ name, status: 'failed' }], memoryPaths: { auto: `/srv/${name}` } }; v._onLiveOp(create(m)); return m; },
    facts: (name) => `${(bar._initHealth || []).map((i) => i.name).join() || '-'} ${AM.isAgentMemoryPath(`/srv/${name}/notes.md`) ? 'memory' : '-'} ${v._messages.length}`,
    turn: (mode, replay = false, model = null) => { const m = began(mode, model); if (!replay) { v._onLiveOp(create(m)); return m; } v._loadingHistory = true; v._onCreateMessage(m); v._loadingHistory = false; return m; },
    release: () => v._releaseTailHold(v._tailHold),
    away: () => { v._pinned = false; v._total = 9; },   // its reader has scrolled back: the newest cards are not drawn here
    /** the press on ↓, whose page of history is on its way → the road that hands it over */
    jump: () => { let land; v._fetchMessagePage = () => new Promise((give) => { land = give; }); const done = v.jumpToBottom(); return (slab) => { land({ messages: slab, at: 0, total: slab.length }); return done; }; },
    /** the hub came back: its answer waits to be drawn → the road that draws it */
    rebuild: (permissionMode, slab = []) => { v._armViewReset({ messages: slab, totalCount: slab.length, normEpoch: 'e1', opSeq: 0, chatStatus: { permissionMode } }); return () => v._fullViewReset(v._resetPending); },
    again: (permissionMode, turns) => v._armViewReset({ slab: 'held', chatStatus: { permissionMode }, replay: turns.map((m, i) => create(began(m), i + 1)) }),
    resume: (permissionMode, turns) => v._applyHeldResume({ normEpoch: 'e1', chatStatus: { permissionMode }, replay: turns.map((m, i) => create(began(m), i + 1)) }) };
};
// the hub's words for a press, as every window of the conversation hears them (src/server/press-road.js, the readers under src/server/stdout/): a yes
// names the mode alone, whatever the harness (one that answers with no id has no more to say); a refusal and a loss name the window too
const yes = (mode) => ({ ok: true, mode }), no = ({ mode, by }) => ({ ok: false, mode, by, error: 'refused: ' + mode }), lost = ({ mode, by }) => ({ ok: false, undelivered: true, mode, by, error: WORDS });
const all = async (windows, word) => { for (const w of windows) await w.hear(word); };
const Real = await classOf(), Product = await viewOf(), AM = await import(pathToFileURL(path.join(REPO, 'src/lib/agent-meta.js')).href);
// the copies of the view: what each one does
const TAKEN = '    if (mode) this._onPermissionModeAck({ ok: true, mode });\n', DRAWN = '          this._statusBar.render();\n        }\n        el = result?.el || null;', OP = '    if (this._resetPending) { this._holdResetOp(op); return; }\n';
const says = (m, bar = '?.') => `if (${m}.content?.[0]?.initData?.permissionMode) this._statusBar${bar}setPermMode(${m}.content[0].initData.permissionMode);`;
const copy = (tag, ...edits) => viewOf(edits.reduce((t, [from, to]) => anchored(t, from, to, tag), view), tag);
const Drawing = await copy('a-drawing-speaks', [TAKEN, ''], [DRAWN, `          ${says('msg', '.')}\n${DRAWN}`]);   // the release
const Late = await copy('said-at-the-drawing-of-a-live-op', [TAKEN, ''], ["        this._onCreateMessage(op.message, op.before ? op : null);\n", `        if (!drawnBefore && op.message) { ${says('op.message')} }\n        this._onCreateMessage(op.message, op.before ? op : null);\n`]);   // this unit before r15787
const Again = await copy('every-op-speaks', [TAKEN, ''], [OP, `    if (op.op === 'create' && op.message) { ${says('op.message')} }\n${OP}`]);   // a held or replayed op speaks too

console.log('— ① a press and its word —');
{
  const MINE = 'const mine = !!by && by === this._statusBar?._pressBy;', byTheWayBack = await copy('judged-by-the-way-back', [MINE, 'const mine = !!this._statusBar && this._statusBar._permModePrev !== undefined;']);
  // pressed and taken by the program, its yes told while this page was away; the page attaches again; its next press is lost
  const away = async (Bar) => { const p = page(Bar), f = p.press('acceptEdits'); p.status({ permissionMode: 'acceptEdits' }); const back = p.shown(); await p.hear(lost(p.press('plan'))); return { frame: `${f.type} ${f.sessionId} ${f.mode} ${f.by}`, back, shown: p.shown(), said: p.said() }; };
  const Old = await classOf(anchored(src, "      this._permModePrev = undefined;   // the mode in force, as setPermMode's", "      // the mode in force, as setPermMode's", 'a status leaves the way back'), 'a-status-leaves-the-way-back'), a = await away(Real), ra = await away(Old);
  ok(a.frame === 'set-permission-mode s1 acceptEdits w1' && a.back === 'acceptEdits' && a.shown === 'acceptEdits' && a.said === WORDS, 'a yes that was told while the page was away: the next press is lost, and the badge is back at the mode in force; it is said', a);
  ok(ra.back === 'acceptEdits' && ra.shown === 'default', 'RED (a status leaves the way back, a copy): the badge says «default», which the program left', ra);
  // a press on its way while the badge is moved: by an attach's status, by a turn's start, by the yes for the press before it; then it is lost, or refused
  const moved = async (V) => {
    const out = {};
    for (const [name, by] of Object.entries({ status: (p) => p.status({ permissionMode: 'default' }), turn: (p) => p.turn('default'), start: (p) => p.hear(yes('default')) })) { const p = page(Real, V), f = p.press('plan'); by(p); const at = p.shown(); await p.hear(lost(f)); out[name] = `${at} ${p.shown()} ${p.said() === WORDS}`; }
    for (const [name, end] of Object.entries({ lost, no })) { const p = page(Real, V); p.press('plan'); const f = p.press('bypassPermissions'); await p.hear(yes('plan')); const at = p.shown(); await p.hear(end(f)); out[name] = `${at} ${p.shown()} ${p.said()}`; }
    return out;
  };
  const m = await moved(), rm = await moved(byTheWayBack);
  ok(m.status === 'default default true' && m.turn === 'default default true' && m.start === m.turn, 'a press on its way while an attach or a turn\'s start (its record, or the hub\'s yes for one that has none) names the mode in force: that is shown, and the press that is lost after it is still said here', m);
  ok(m.lost === `plan plan ${WORDS}` && m.no === 'plan plan RESTART? | refused: bypassPermissions', 'the older of two presses is answered yes, the later one is lost on the road, or refused by the program: said, the restart offered for the refusal alone, the badge at the mode in force', m);
  ok(rm.status === 'default default false' && rm.turn === 'default default false' && rm.start === rm.turn && rm.lost === 'plan plan ' && rm.no === rm.lost, 'RED (judged by the way back): nobody is told, no restart is offered', rm);
  // two windows on one conversation: a press in one, a word for the other's
  const two = async (V, scene, names = ['w1', 'w2']) => { const w = names.map((n) => page(Real, V, n)); await scene(w, (word) => all(w, word)); return w.map((p) => `${p.shown()}: ${p.said()}`).join(' // '); };
  const refused = async (w, tell) => { w[0].press('plan'); await tell(no(w[1].press('bypassPermissions'))); };
  const o = await two(Product, refused), then = await two(Product, async (w, tell) => { await refused(w, tell); await tell(yes('plan')); }), ro = await two(byTheWayBack, refused);
  ok(o === 'default:  // default: RESTART? | refused: bypassPermissions' && then === 'plan:  // plan: RESTART? | refused: bypassPermissions', 'the other window\'s press is refused while this one\'s is on its way: that window alone is asked, both show the mode in force; this one\'s yes comes: both show it', { o, then });
  ok(ro === 'default: RESTART? | refused: bypassPermissions // default: RESTART? | refused: bypassPermissions', 'RED (judged by the way back): both windows offer the restart, for one press', ro);
  // the other window's press takes the place of this one's, which waited for a connection (nothing is said of it), and is lost itself
  const taken = async (w, tell) => { w[0].press('plan'); await tell(lost(w[1].press('acceptEdits'))); }, late = await copy('the-badge-of-the-presser-alone', ['    this._statusBar?.revertPermMode();\n    if (!mine) return;\n', '    if (!mine) return;\n    this._statusBar?.revertPermMode();\n']);
  const k = await two(Product, taken), rk = await two(late, taken);
  ok(k === `default:  // default: ${WORDS}` && rk === `plan:  // default: ${WORDS}`, 'the other window\'s press took the place of this one\'s and is lost: said there, the mode in force in both; RED (the presser\'s badge alone goes back): this one goes on saying a mode that nobody set', { k, rk });
  const y = await two(Product, async (w, tell) => { const f = w[0].press('plan'); w[1].press('acceptEdits'); await tell(yes('acceptEdits')); await tell(lost(f)); });
  ok(y === `acceptEdits: ${WORDS} // acceptEdits: `, 'the other window\'s press is answered yes, this one\'s is lost after it: the mode in force in both, the loss said here alone', y);
  // a word that names no window (a hub from before the name, a press from another tool), and windows that have no name
  const unnamed = async (w, tell) => { w[0].press('plan'); await tell({ ok: false, mode: 'plan', error: 'refused' }); w[1].press('plan'); await tell({ ok: false, undelivered: true, mode: 'plan', error: WORDS }); };
  const u = await two(Product, unnamed), un = await two(Product, unnamed, ['', '']), ru = await two(await copy('no-name-is-a-name', [MINE, 'const mine = by === this._statusBar?._pressBy;']), unnamed, ['', '']);
  ok(u === 'default:  // default: ' && un === u && ru.startsWith('default: refused') && ru.includes(WORDS), 'a refusal and a loss with no name are nobody\'s: every badge goes back, no window speaks, one with no name of its own neither; RED (none equals none): that one takes them for its own', { u, un, ru });
  // the name: made by the bar's own line, taken by the hub's own check; two windows of one name both speak
  const nameOf = (from, random) => new Function('Math', `return ${cut(from, "'w' + Math.random()", ';   // names THIS')}`)({ random: () => random });
  const heard = (by) => { const s = { mode: 'chat', pty: { write() { } } }; pressMode(s, 's1', { buildTrackedSetPermissionMode: () => ({ requestId: 'r1', line: 'x' }) }, 'plan', by); return s._pendingModeReqs.get('r1').by; };
  const made = [0, 0.5, 0.123456789, 1 - 2 ** -53].map((x) => nameOf(src, x)), bare = nameOf(src, 0).slice(1), same = await two(Product, async (w, tell) => { await tell(no(w[0].press('plan'))); }, ['w1', 'w1']);
  ok(made.every((n) => n && heard(n) === n) && new Set(made).size === 4 && bare === '' && heard(bare) === undefined, 'the name a bar gives itself is one the hub takes and says back, whatever number it was made from; RED (without its first letter): one of them is empty, and is no name', { made, bare });
  ok(same === 'default: refused: plan // default: refused: plan', 'two windows with one name, which only chance can make: both say a refusal, never nobody', same);
  // Codex, an ACP agent: their yes names a mode and nothing else, and is no other yes to the page
  const p = page(Real), quiet = p.press('read-only').mode; await p.hear(yes('read-only')); await p.hear(lost(p.press('yolo')));
  ok(quiet === 'read-only' && p.shown() === 'read-only' && p.said() === WORDS, 'a harness that answers with no id: its yes settles the first press, the next one is lost: back at the first, and said', { shown: p.shown(), said: p.said() });
}

console.log('— ② a turn\'s start —');
{
  const back = async (V) => { const p = page(Real, V); p.press('bypassPermissions'); await p.hear(yes('bypassPermissions')); p.turn('default', true); const paged = p.shown(); p.turn('acceptEdits'); return { paged, live: p.shown() }; };
  const b = await back(Product), rb = await back(Drawing);
  ok(b.paged === 'bypassPermissions' && b.live === 'acceptEdits', 'the reader pages up past a turn that ran in «default»: the badge keeps the mode in force; a live turn moves it', b);
  ok(rb.paged === 'default', 'RED (a drawing speaks, as in the release): «default» over a program that asks nobody', rb);
  // each turn's start in the hub's own yes: behind its record, and alone where the record made no card. The program left the plan without a word, one turn; it stays, the next two
  const starts = async (V, alone = true) => { const p = page(Real, V), seen = []; p.turn('plan'); await p.hear(yes('plan')); for (const mode of ['default', 'default', 'acceptEdits']) { if (alone) await p.hear(yes(mode)); seen.push(p.shown()); } return `${seen.join(' ')} · ${p.cards()} · ${p.said()}`; };
  const s = await starts(Product), before = await starts(Drawing), unsaid = await starts(Product, false);
  ok(s === 'default default acceptEdits · 1 · ' && before === s, 'three turns begin and none has a record here: the badge shows the mode of each, one card, nothing said to the person; a page of the version before does the same', { s, before });
  ok(unsaid === 'plan plan plan · 1 · ', 'RED (no yes behind such a record): the badge says «plan» over a program that left it', unsaid);
  const far = (V) => { const p = page(Real, V); p.away(); p.turn('acceptEdits'); return `${p.shown()} ${p.cards()}`; }, f = far(Product), rf = far(Drawing);
  ok(f === 'acceptEdits 0' && rf === 'default 0', 'a turn begins while the reader is scrolled back: its card is only counted, the badge moves; RED (a drawing speaks): it does not', { f, rf });
  // the reader presses ↓: a turn that begins while the page of history is on its way is held; the page has its card already, and is drawn as history
  const held = async (V, after) => { const p = page(Real, V), land = p.jump(), m = p.turn('acceptEdits'); if (after) await p.hear(yes(after)); await land([m]); return `${p.shown()} ${p.cards()}`; };
  const h = await held(Product), rh = await held(Late), a = await held(Product, 'plan'), ra = await held(Again, 'plan');
  ok(h === 'acceptEdits 1' && rh === 'default 1', 'a turn begins during a jump to the tail: the badge has its mode, the card is drawn once; RED (said where a live op is drawn): it never comes', { h, rh });
  ok(a === 'plan 1' && ra === 'acceptEdits 1', '…and a yes that comes after it, before the page: the yes stands; RED (every op speaks, a held one too): the older word is laid over it', { a, ra });
  // …and THE FACTS OF ITS FRAME (主开发 r18307): the start that says the same at the next message has no card, so this op is the one time an open page is told what does not work and where the memory lies
  const Carded = await copy('the-frame-at-its-card-alone', ['    if (frame) { this._applyInitHealth(frame); noteMemoryPaths(frame.memoryPaths); }\n', '']);
  const told = async (V, name) => { const at = page(Real, V), up = page(Real, V), jump = page(Real, V); at.start(`${name}-at`); up.away(); up.start(`${name}-up`); const land = jump.jump(), m = jump.start(`${name}-jump`); await land([m]); return [at.facts(`${name}-at`), up.facts(`${name}-up`), jump.facts(`${name}-jump`)]; };
  const tp = await told(Product, 'lamp'), rt = await told(Carded, 'buoy');
  ok(JSON.stringify(tp) === JSON.stringify(['lamp-at memory 1', 'lamp-up memory 0', 'lamp-jump memory 1']), 'a start whose frame names a tool that failed and a folder of memory: known to a page at the end, to one scrolled back, and to one whose jump brings its card', tp);
  ok(JSON.stringify(rt) === JSON.stringify(['buoy-at memory 1', 'buoy-up - 0', '- memory 1']), 'RED (left to its card): the page that is scrolled back has no folder, the one that jumps has no word of the tool', rt);
  // …and the model it names, the same hole (主开发 r15802): a harness whose hub states no model facts has its chip from a live turn's start alone
  const named = async (V, has, pick) => { const p = page(Real, V), land = p.jump(), m = p.turn('default', false, 'model-b[1m]'); if (pick) p.pick(pick); await land(has ? [m] : []); return `${p.chip()} ${p.cards()}`; };
  const Replay = await copy('the-model-at-the-replay-alone', ["    if (this._tailHold && !this._resetPending && op.op === 'create') {", '    if (false) {']), Twice = await copy('the-model-said-twice', ['if (!drawnBefore && !op.modelSaid)', 'if (!drawnBefore)']);
  const d = { has: await named(Product, true), not: await named(Product, false), pick: await named(Product, false, 'model-c') }, rd = { has: await named(Replay, true), pick: await named(Twice, false, 'model-c') };
  ok(d.has === 'model-b 1' && d.not === 'model-b 1' && d.pick === 'model-c 1', 'the model of a turn that begins during a jump is on its chip, whether the page has its card or not; a model the person picks meanwhile stands', d);
  ok(rd.has === 'model-a 1' && rd.pick === 'model-b 1', 'RED (asked at the replay alone, as in the release): the chip keeps the older model; RED (said twice): it is laid over the pick', rd);
  const newest = async (V) => { const p = page(Real, V); await p.hear(yes('bypassPermissions')); await p.jump()([began('default')]); return `${p.shown()} ${p.cards()}`; }, n = await newest(Product), rn = await newest(Drawing);
  ok(n === 'bypassPermissions 1' && rn === 'default 1', 'the newest record of the page a jump draws is a turn\'s start, and the mode was pressed since: the badge keeps the pressed one; RED (a drawing speaks): the mode of that turn', { n, rn });
  const gone = (V) => { const p = page(Real, V); p.resume('plan', ['default', 'default']); return `${p.shown()} ${p.cards()}`; }, g = gone(Product), rg = gone(Again);
  ok(g === 'plan 2' && rg === 'default 2', 'a mode set since the last turn, both while the page was away: the status it comes back with stands over the turns it missed; RED (every op speaks): the mode of the last of them', { g, rg });
  // the hub was started again: its answer waits up to half a second before it is drawn, and a word that comes meanwhile is newer than its status
  const wait = async (V, words, slab) => { const p = page(Real, V), land = p.rebuild('default', slab); await words(p); const at = p.shown(); land(); return `${at} ${p.shown()} ${p.cards()}`; };
  const Laid = await copy('the-held-status-is-laid-over', ['      if (this._resetPending?.chatStatus) this._resetPending.chatStatus.permissionMode = mode;', '      ']);
  const pressedNow = async (p) => { p.press('plan'); await p.hear(yes('plan')); }, w = await wait(Product, pressedNow, [began('default')]), rw = await wait(Laid, pressedNow, [began('default')]);
  ok(w === 'plan plan 1' && rw === 'plan default 1', 'a yes that comes while a rebuild waits stands after it; RED (the held status as it came, the release too): the badge says «default» over a program in «plan»', { w, rw });
  const turned = await wait(Product, (p) => { p.turn('acceptEdits'); }), both = async (p) => { p.turn('acceptEdits'); await p.hear(yes('plan')); }, o = await wait(Product, both), ro = await wait(Again, both);
  ok(turned === 'acceptEdits acceptEdits 1' && o === 'plan plan 1' && ro === 'plan acceptEdits 1', 'a turn that begins meanwhile, and a yes after it: the last word stands, the card is drawn after the rebuild; RED (every op speaks): the held turn is laid over the yes', { turned, o, ro });
  const later = await wait(Product, async (p) => { await pressedNow(p); p.rebuild('acceptEdits'); }), missed = await wait(Product, async (p) => { await pressedNow(p); p.again('acceptEdits', ['default']); });
  ok(later === 'plan acceptEdits 0' && missed === 'acceptEdits acceptEdits 1', 'the page attaches once more meanwhile: that answer\'s status is the last word, whether it brings a whole history or only what was missed', { later, missed });
  // the model chip's other roads stand as they were: nothing held, and a rebuild that waits while a jump is on its way (said after it, over its older status)
  const spoken = page(Real), busy = page(Real); spoken.turn('default', false, 'model-b'); busy.jump(); const lay = busy.rebuild('default'); busy.turn('default', false, 'model-b'); const early = busy.chip(); busy.release(); lay();
  ok(spoken.chip() === 'model-b' && early === 'model-a' && busy.chip() === 'model-b', 'a turn that nothing holds names its model; one that a rebuild holds names it after the rebuild', { held: early, after: busy.chip(), free: spoken.chip() });
  const calls = (re) => (view.match(re) || []).length, roads = { live: calls(/this\._onLiveOp\(msg\);/g), ops: calls(/this\._onOp\(op\);/g), other: calls(/this\._on(?:Live)?Op\(/g) };
  ok(roads.live === 3 && roads.ops === 4 && roads.other === 8, 'the sockets\' roads, of a live view, of one that is only read and of a window whose session ended (it shows a view\'s list now, E8 unit 11), hand an op over as it arrives; the three that replay one do not', roads);
}

console.log('— ③ the hub: the status of an attach names the mode in force —');
{
  const home = scratchHome('mode-shown'), cwd = path.join(home, 'proj'), sid = '11111111-2222-4333-8444-5555555555a1', at = new Date().toISOString();
  const proj = path.join(home, '.claude', 'projects', cwd.replace(/[/._]/g, '-'));
  for (const d of [proj, cwd]) fs.mkdirSync(d, { recursive: true });
  const answer = { type: 'assistant', message: { id: 'm1', role: 'assistant', model: 'claude-model-a', content: [{ type: 'text', text: 'hello' }], usage: { input_tokens: 5, output_tokens: 2 } }, uuid: 'u2', timestamp: at };
  fs.writeFileSync(path.join(proj, `${sid}.jsonl`), [{ type: 'user', message: { role: 'user', content: 'hi' }, uuid: 'u1', timestamp: at }, answer].map((r) => JSON.stringify(r)).join('\n') + '\n');
  const init = (permissionMode, uuid) => ({ type: 'system', subtype: 'init', session_id: sid, uuid, model: 'claude-model-a', permissionMode, slash_commands: ['compact'] });
  /** what an attach's status says; `inits` = the modes the program's init records name, in order; `hub` = the mode the hub holds (none: a view of a conversation it does not run) */
  const status = (Store, inits, hub) => {
    const was = process.env.HOME; process.env.HOME = home;   // the store finds the transcript under the home it runs with
    try {
      const buffer = inits.flatMap((m, i) => [init(m, 'i' + i), ...(i ? [] : [answer])]).map((r) => JSON.stringify(r)).join('\n') + '\n';
      const st = new Store.SessionMessages({ backend: 'claude', backendSessionId: sid, claudeSessionId: sid, cwd, buffer, ...(hub ? { _permissionMode: hub } : {}) }, null, { buffersDir: path.join(home, 'buf'), permissionModes: ['default', 'plan'] }).chatStatus();
      return st && { mode: st.permissionMode, commands: (st.slashCommands || []).join(), modes: st.permissionModes.length };
    } finally { process.env.HOME = was; }
  };
  const S = require(path.join(REPO, STORE)), text = read(STORE), HELD = "permissionMode = (this._session && this._session._permissionMode) || null;";
  const FIRST = M.load(STORE, anchored(anchored(text, HELD, 'permissionMode = (msgs.slice(0, 5).find((m) => m.type === \'system\' && m.subtype === \'init\') || {}).permissionMode || null;', 'the first init'), 'permissionMode = permissionMode || m.permissionMode || null; }', '}', 'the first init'), 'the-first-init');
  const pressed = status(S, ['default'], 'acceptEdits'), left = status(S, ['bypassPermissions', 'bypassPermissions'], 'default'), view = status(S, ['default', 'default', 'plan']), none = status(S, [], 'plan'), bare = status(S, []);
  ok(pressed.mode === 'acceptEdits' && left.mode === 'default' && pressed.commands === 'compact' && pressed.modes === 2, 'a mode pressed since the last init, and bypass left by a press: the status says what the hub holds; its other words stand', { pressed, left });
  ok(view.mode === 'plan', 'a view of a conversation the hub does not run: the newest init\'s word', view);
  ok(none.mode === 'plan' && bare.mode === null, 'no init in the history: the hub\'s copy, else nothing is claimed', { none, bare });
  const rp = status(FIRST, ['default'], 'acceptEdits'), rl = status(FIRST, ['bypassPermissions', 'bypassPermissions'], 'default'), rv = status(FIRST, ['default', 'default', 'plan']);
  ok(rp.mode === 'default' && rl.mode === 'bypassPermissions' && rv.mode === 'default', 'RED (the first init of the history, as in the release, a copy): the mode the run was started in, over a program that has left it', { rp, rl, rv });
}

console.log('— the copies stand outside the tree —');
for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 11 })) ok(r.pass === true, 'tree: ' + r.name, r.detail);
report();
