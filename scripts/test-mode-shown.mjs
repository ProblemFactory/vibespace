#!/usr/bin/env node
// THE BADGE ALWAYS SHOWS THE MODE IN FORCE (主开发 r15767, lane bl-jobs; row B-54e3's follow) — a press of this page is shown at once, until a word
// comes. It is a safety word: «default» over a program that runs in another mode says who is asked before a change, and is wrong. What broke it:
//   ① A PRESS AND ITS WORD. The badge keeps the mode before a press, its way back. A yes told while the page was away (its socket down, the hub
//      restarted) never comes: the attach's status names the mode in force, and nothing older is left to go back to. A refusal or a loss is said by
//      the window that pressed, known by its own name, never by that way back: a turn's start, a status or the yes for an older press clears it while
//      a later press is on its way, and that one's loss was said to nobody (r15763); and every window's badge goes back at it, the presser's or not
//   ② A TURN'S START names the mode of its turn. A live one moves the badge wherever its reader stands; one replayed out of history (a page-up, a jump,
//      a rebuild) moves nothing, and an attach that replays what it missed ends on the status it came with
//   ③ THE HUB. An attach's status took the mode from the FIRST init record it met at the head of the history: the mode the run was started in. The
//      hub's own copy says the mode in force (every init and every confirmed press moves it); a view with none takes the NEWEST init
// The bar's status door, its way back and the menu's own press, the page's handler, its line for a live record, its resume and the store are the
// product's; the bar's drawing is not looked at, and the hub's half of a word (the window's name said back) is test-answer-road's section 10.
// RED CONTROLS: copies of the product with ONE edit.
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

const src = read(BAR), view = read(VIEW), WORDS = require('../src/server/press-road.js').MODE_UNDELIVERED;
const classOf = async (text, tag) => (await import(pathToFileURL(text ? M.write(BAR, text, tag) : path.join(REPO, BAR)).href)).ChatStatusBar;
const LIVE = '    if (!this._loadingHistory && msg.content?.[0]?.initData?.permissionMode)';
const pressed = new Function('mode', 'ev', 'dropdown', cut(src, '        if (this._permModePrev === undefined) this._permModePrev = this._statusPermMode;', '      };\n      dropdown.appendChild(item);'));   // the menu's own press
/** a window: the real bar's doors on a bar that draws nothing, and out of `text` (the view's file) its handler, its line for a record, its resume */
const page = (Bar, text = view, name = 'w1') => {
  const said = [], bar = Object.assign(Object.create(Bar.prototype), { _askSeq: 0, _servedSeq: 0, _statusPermMode: 'default', _permModePrev: undefined, _pressBy: name, _sessionId: 's1', render() { }, _syncServed() { } });
  const v = new Function('t', 'showToast', 'showConfirmDialog', `return ({ ${cut(text, '  async _onPermissionModeAck({', '\n  /** Kill + resume with the mode')}, ${cut(text, '  _applyHeldResume(msg) {', '\n  /** 主开发 r11504: A RESUME NAMES')}, record(msg) { ${cut(text, text.includes(LIVE) ? LIVE : LIVE.replace('!this._loadingHistory && ', ''), '\n')} } });`)(
    (x) => x, (x) => said.push(x), async () => { said.push('RESTART?'); return false; });
  const began = (mode) => ({ role: 'system', content: [{ initData: { permissionMode: mode } }] });
  Object.assign(v, { sessionId: 's1', _statusBar: bar, _loadingHistory: false, applyStatus: (s) => bar.applyStatus(s), _onOp: (op) => v.record(op.message), _applyLiveMeta() { }, _trace() { }, _judgeLostSends() { }, _hideTyping() { } });
  return { shown: () => bar._statusPermMode, said: () => said.join(' | '), hear: (word) => v._onPermissionModeAck(word), status: (s) => v.applyStatus(s),
    /** the menu's press → the frame that went to the hub */
    press: (mode) => { let sent = null; bar._ws = { send: (m) => { sent = m; } }; pressed.call(bar, mode, null, null); return sent; },
    turn: (mode, replay = false) => { v._loadingHistory = replay; v.record(began(mode)); v._loadingHistory = false; },
    resume: (permissionMode, turns) => v._applyHeldResume({ chatStatus: { permissionMode }, replay: turns.map((m, i) => ({ type: 'msg', op: 'create', sessionId: 's1', seq: i + 1, message: began(m) })) }) };
};
// the hub's words for a press, as every window of the conversation hears them (src/server/press-road.js, the readers under src/server/stdout/): a yes
// names the mode alone, whatever the harness (one that answers with no id has no more to say); a refusal and a loss name the window too
const yes = (mode) => ({ ok: true, mode }), no = ({ mode, by }) => ({ ok: false, mode, by, error: 'refused: ' + mode }), lost = ({ mode, by }) => ({ ok: false, undelivered: true, mode, by, error: WORDS });
const all = async (windows, word) => { for (const w of windows) await w.hear(word); };
const Real = await classOf();

console.log('— ① a press and its word —');
{
  const MINE = 'const mine = by === this._statusBar?._pressBy;', byTheWayBack = anchored(view, MINE, 'const mine = !!this._statusBar && this._statusBar._permModePrev !== undefined;', 'judged by the way back');
  // pressed and taken by the program, its yes told while this page was away; the page attaches again; its next press is lost
  const away = async (Bar) => { const p = page(Bar), f = p.press('acceptEdits'); p.status({ permissionMode: 'acceptEdits' }); const back = p.shown(); await p.hear(lost(p.press('plan'))); return { frame: `${f.type} ${f.sessionId} ${f.mode} ${f.by}`, back, shown: p.shown(), said: p.said() }; };
  const Old = await classOf(anchored(src, "      this._permModePrev = undefined;   // the mode in force, as setPermMode's", "      // the mode in force, as setPermMode's", 'a status leaves the way back'), 'a-status-leaves-the-way-back'), a = await away(Real), ra = await away(Old);
  ok(a.frame === 'set-permission-mode s1 acceptEdits w1' && a.back === 'acceptEdits' && a.shown === 'acceptEdits' && a.said === WORDS, 'a yes that was told while the page was away: the next press is lost, and the badge is back at the mode in force; it is said', a);
  ok(ra.back === 'acceptEdits' && ra.shown === 'default', 'RED (a status leaves the way back, a copy): the badge says «default», which the program left', ra);
  // a press on its way while the badge is moved: by an attach's status, by a turn's start, by the yes for the press before it; then it is lost, or refused
  const moved = async (text) => {
    const out = {};
    for (const [name, by] of Object.entries({ status: (p) => p.status({ permissionMode: 'default' }), turn: (p) => p.turn('default') })) { const p = page(Real, text), f = p.press('plan'); by(p); const at = p.shown(); await p.hear(lost(f)); out[name] = `${at} ${p.shown()} ${p.said() === WORDS}`; }
    for (const [name, end] of Object.entries({ lost, no })) { const p = page(Real, text); p.press('plan'); const f = p.press('bypassPermissions'); await p.hear(yes('plan')); const at = p.shown(); await p.hear(end(f)); out[name] = `${at} ${p.shown()} ${p.said()}`; }
    return out;
  };
  const m = await moved(), rm = await moved(byTheWayBack);
  ok(m.status === 'default default true' && m.turn === 'default default true', 'a press on its way while an attach or a turn\'s start names the mode in force: that is shown, and the press that is lost after it is still said here', m);
  ok(m.lost === `plan plan ${WORDS}` && m.no === 'plan plan RESTART? | refused: bypassPermissions', 'the older of two presses is answered yes, the later one is lost on the road, or refused by the program: said, the restart offered for the refusal alone, the badge at the mode in force', m);
  ok(rm.status === 'default default false' && rm.turn === 'default default false' && rm.lost === 'plan plan ' && rm.no === rm.lost, 'RED (judged by the way back): nobody is told, no restart is offered', rm);
  // two windows on one conversation: a press in one, a word for the other's
  const two = async (text, scene) => { const w = [page(Real, text, 'w1'), page(Real, text, 'w2')]; await scene(w, (word) => all(w, word)); return w.map((p) => `${p.shown()}: ${p.said()}`).join(' // '); };
  const refused = async (w, tell) => { w[0].press('plan'); await tell(no(w[1].press('bypassPermissions'))); };
  const o = await two(view, refused), then = await two(view, async (w, tell) => { await refused(w, tell); await tell(yes('plan')); }), ro = await two(byTheWayBack, refused);
  ok(o === 'default:  // default: RESTART? | refused: bypassPermissions' && then === 'plan:  // plan: RESTART? | refused: bypassPermissions', 'the other window\'s press is refused while this one\'s is on its way: that window alone is asked, both show the mode in force; this one\'s yes comes: both show it', { o, then });
  ok(ro === 'default: RESTART? | refused: bypassPermissions // default: RESTART? | refused: bypassPermissions', 'RED (judged by the way back): both windows offer the restart, for one press', ro);
  // the other window's press takes the place of this one's, which waited for a connection (nothing is said of it), and is lost itself
  const taken = async (w, tell) => { w[0].press('plan'); await tell(lost(w[1].press('acceptEdits'))); }, late = anchored(view, '    this._statusBar?.revertPermMode();\n    if (!mine) return;\n', '    if (!mine) return;\n    this._statusBar?.revertPermMode();\n', 'the badge of the presser alone');
  const k = await two(view, taken), rk = await two(late, taken);
  ok(k === `default:  // default: ${WORDS}` && rk === `plan:  // default: ${WORDS}`, 'the other window\'s press took the place of this one\'s and is lost: said there, the mode in force in both; RED (the presser\'s badge alone goes back): this one goes on saying a mode that nobody set', { k, rk });
  const y = await two(view, async (w, tell) => { const f = w[0].press('plan'); w[1].press('acceptEdits'); await tell(yes('acceptEdits')); await tell(lost(f)); });
  ok(y === `acceptEdits: ${WORDS} // acceptEdits: `, 'the other window\'s press is answered yes, this one\'s is lost after it: the mode in force in both, the loss said here alone', y);
  // Codex, an ACP agent: their yes names a mode and nothing else, and is no other yes to the page
  const p = page(Real), quiet = p.press('read-only').mode; await p.hear(yes('read-only')); await p.hear(lost(p.press('yolo')));
  ok(quiet === 'read-only' && p.shown() === 'read-only' && p.said() === WORDS, 'a harness that answers with no id: its yes settles the first press, the next one is lost: back at the first, and said', { shown: p.shown(), said: p.said() });
}

console.log('— ② a turn\'s start —');
{
  const back = async (text) => { const p = page(Real, text); p.press('bypassPermissions'); await p.hear(yes('bypassPermissions')); p.turn('default', true); const paged = p.shown(); p.turn('acceptEdits'); return { paged, live: p.shown() }; };
  const b = await back(), rb = await back(anchored(view, LIVE, LIVE.replace('!this._loadingHistory && ', ''), 'a replay speaks'));
  ok(b.paged === 'bypassPermissions' && b.live === 'acceptEdits', 'the reader pages up past a turn that ran in «default»: the badge keeps the mode in force; a live turn moves it', b);
  ok(rb.paged === 'default', 'RED (a replayed record speaks, as in the release): «default» over a program that asks nobody', rb);
  const at = view.indexOf(LIVE), defer = view.indexOf('if (!insideWindow && !this._loadingHistory && (this._teleported || (!this._pinned && this._windowEnd < this._total))) {');
  ok(at > 0 && defer > at && !view.includes('se.permMode'), 'that line stands before the return that a reader who is scrolled back meets, and drawing a card moves no badge', { at, defer });
  const gone = (text) => { const p = page(Real, text); p.resume('plan', ['default', 'default']); return p.shown(); };
  const g = gone(), rg = gone(anchored(view, '    if (msg.chatStatus?.permissionMode) this._statusBar?.setPermMode(msg.chatStatus.permissionMode);', '    ', 'the last turn wins'));
  ok(g === 'plan' && rg === 'default', 'a mode set since the last turn, both while the page was away: the replay ends on the status it came with; RED (the last replayed turn wins): the mode of that turn', { g, rg });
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
for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 2 })) ok(r.pass === true, 'tree: ' + r.name, r.detail);
report();
