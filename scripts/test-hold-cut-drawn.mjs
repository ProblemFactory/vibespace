#!/usr/bin/env node
// A TURN THAT A HOLD CUT IS NOBODY'S STOP (the reading of .469, money-7 and agents-2). A member of a team is on hold, its program begins a turn by itself, and its wrapper stops that turn at its first word and says so on the turn's end. Nobody read it: the
// chat drew «Turn stopped» and «Interrupted» for each one, as if the user had pressed Stop, and whoever looked for the reason wrote into the chat, which ends the hold.
//   ① Claude: the REAL wrapper over the stand-in of its own turns (a timer, a helper's end, one whose request had left), its lines into the REAL reader of the chat: one row a turn, in the place of the program's own word of the interruption, and no «Interrupted».
//      The same lines read again by a page that opens now give the same rows. A person's own Stop is drawn as ever, before such a turn and behind it
//   ② Codex: its REAL wrapper, a goal that its program will not pause: one row for each turn that was cut
//   ③ the page: one line, in the reader's language, with what it may cost where the request had gone; a row that stands is drawn anew in its place
// RED: the readers before this cure, the marker left standing beside the line, and a marker of an earlier turn taken for this one's.
import { anchored, scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REAL, ownTurns } from './lib/claude-own-turns.mjs';
import { waitsWorld } from './lib/codex-waits-world.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), S = JSON.stringify, same = (a, b) => S(a) === S(b), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker({ whole: true }), M = mutantCopies('hold-cut-drawn', REPO), CLAUDE = 'src/message-manager.js', CODEX = 'src/codex-message-manager.js';
const { MessageManager } = require(path.join(REPO, CLAUDE)), { CodexMessageManager } = require(path.join(REPO, CODEX)), LOOP = 'look at the build again', MARK = '[Request interrupted by user]';
let n = 0;
/** the chat's rows of these records: as they come, with every op that a page hears; or read again at once */
const live = (records, MM) => { const mm = new MM(`cut-${++n}`), ops = []; mm.onOp((o) => ops.push(structuredClone(o))); for (const r of records) mm.processLive(structuredClone(r)); return { mm, ops }; };
/** what a page holds that heard every op */
const held = (ops) => { const rows = []; for (const o of ops) { if (o.op === 'create') rows.push(structuredClone(o.message)); else if (o.op === 'edit') Object.assign(rows.find((m) => m.id === o.id) || {}, structuredClone(o.fields)); } return rows; };
const textOf = (m) => (m.content || []).map((c) => c.text || '').join(''), kind = (m) => (m.heldCut ? { cut: m.heldCut, mark: textOf(m) === MARK } : m.content[0].heldCut ? { cut: m.content[0].heldCut } : textOf(m) === MARK ? 'Turn stopped' : textOf(m) === 'Interrupted' ? 'Interrupted' : null);
const ends = (rows) => rows.map(kind).filter(Boolean);

const { scene } = ownTurns((() => { const d = scratch('hold-cut-drawn'); fs.mkdirSync(d, { recursive: true }); return d; })()), CX = await waitsWorld('hold-cut-drawn-codex');
const timers = scene(REAL, {}, async (s) => { await s.turn(`SET-CRON[${LOOP}] SET-HELPER[the long search]`); await s.on(); await s.own(`fire:${LOOP}`); await s.own(`fire:${LOOP}`); await s.own('helper:the long search'); await s.off(); return { recs: s.recs }; });
const paid = scene(REAL, { OWN_LATE: '1' }, async (s) => { await s.turn(`SET-ONCE[${LOOP}]`); await s.on(); await s.own(`fire:${LOOP}`); await s.off(); return { recs: s.recs }; });
const goal = scene(REAL, {}, async (s) => { s.write({ type: 'set-goal', goal: 'every test is green' }); await s.until(() => s.refusals() === 1, 'the first end that the goal refuses'); await s.on(); s.word('go'); await s.until(() => s.refusals() === 2, 'the next end'); s.word('go'); await s.until(() => s.results().length === 2 && s.rests(), 'the goal, cleared'); await s.readOn(); return { recs: s.recs }; });
const codex = CX.scene(CX.DUE, { mode: 'yolo', env: { NO_PAUSE: '1' } }, async (s) => { const said = () => s.events('webui_hold'); await s.piece(CX.goal); await s.begins(1); await s.piece({ type: 'hold', on: true, until: null, id: 'h1' }); await s.until(() => said().length > 0, 'the word that it began'); await s.readOn(); await s.turnEnds(); await s.until(() => s.events('turn_aborted').length === 3, 'three of its turns, cut'); return { recs: s.recs || s.all().map((payload) => ({ type: 'event_msg', payload })) }; });

// the readers as they were, and the two ways to do it by half
const SRC = read(CLAUDE), CXS = read(CODEX), ASKS = 'const heldCut = MessageWindow.heldCutOf(raw.webui_hold_cut), mark';
const Was = M.load(CLAUDE, anchored(SRC, ASKS, 'const heldCut = null, mark', 'nobody reads it'), 'unread').MessageManager, Beside = M.load(CLAUDE, anchored(SRC, 'mark = heldCut && this._stopMark ?', 'mark = false ?', 'a line beside the marker'), 'beside').MessageManager;
const Old = M.load(CLAUDE, anchored(SRC, "      this._stopMark = null;   // a turn begins: what an earlier one left of an interruption is not this one's\n", '', 'an old marker'), 'old-marker').MessageManager;
const CxWas = M.load(CODEX, anchored(CXS, "...(MessageWindow.heldCutOf(event.hold) ? { text: '', heldCut: MessageWindow.heldCutOf(event.hold) } : { text: 'Interrupted', row: { code: 'interrupted' } })", "text: 'Interrupted', row: { code: 'interrupted' }", 'nobody reads it'), 'codex-unread').CodexMessageManager;

console.log('① Claude');
const T = await timers, P = await paid, G = await goal; for (const [what, x] of [['timers and a helper', T], ['a request that had left', P], ['a goal', G]]) if (x.threw) ok(false, `the scene comes to its end: ${what}`, x.threw);
{
  const a = live(T.recs || [], MessageManager), rows = ends(a.mm.messages), WANT = [{ cut: { by: 'timer' }, mark: true }, { cut: { by: 'timer' }, mark: true }, { cut: { by: 'helper' }, mark: true }];
  ok(same(rows, WANT), 'two firings of a timer and a helper\'s end, each cut: one row each, in the place of the program\'s own word, and nothing says «Interrupted»', rows); ok(same(ends(held(a.ops)), WANT), 'a page that hears them as they come holds the same rows', ends(held(a.ops)));
  const was = ends(live(T.recs || [], Was).mm.messages); ok(was.filter((x) => x === 'Interrupted').length === 3 && was.filter((x) => x === 'Turn stopped').length === 3, 'RED (nobody reads why, as in .469): three times «Turn stopped» and three times «Interrupted», and nobody had pressed', was);
  const beside = ends(live(T.recs || [], Beside).mm.messages); ok(beside.filter((x) => x === 'Turn stopped').length === 3 && beside.length === 6, 'RED (a line beside the marker): the program\'s word of a stop stands there still, before each of them', beside);
  const late = ends(live(P.recs || [], MessageManager).mm.messages); ok(same(late, [{ cut: { by: 'timer', late: true }, mark: true }]), 'one whose request had gone to the model before the cut says so', late);
  const g = ends(live(G.recs || [], MessageManager).mm.messages); ok(g.length === 1 && g[0].cut && g[0].cut.by === 'goal', 'a goal that wanted one more round: its turn ends as one that went well, and the one row is the hold\'s', g);
}
{ // a person's own Stop, as the program says it, before a turn that a hold cut and behind it
  const sid = '11111111-1111-4111-8111-111111111111', init = () => ({ type: 'system', subtype: 'init', session_id: sid, cwd: '/w', tools: [], model: 'claude-opus-4-1', uuid: `i-${++n}` }), mark = () => ({ type: 'user', session_id: sid, uuid: `m-${++n}`, message: { role: 'user', content: [{ type: 'text', text: MARK }] } });
  const end = (more = {}) => ({ type: 'result', subtype: 'error_during_execution', is_error: true, session_id: sid, uuid: `e-${++n}`, num_turns: 1, total_cost_usd: 0, usage: {}, terminal_reason: 'aborted_streaming', ...more }), cut = { webui_hold_cut: { id: 'h1', by: 'message' } }, CUT = { by: 'message' };
  const both = ends(live([init(), mark(), end(), init(), mark(), end(cut), init(), mark(), end()], MessageManager).mm.messages); ok(same(both, ['Turn stopped', 'Interrupted', { cut: CUT, mark: true }, 'Turn stopped', 'Interrupted']), 'a person\'s own Stop is drawn as ever, before such a turn and behind it', both);
  const wall = live([init(), mark(), end({ ...cut, subtype: 'success', result: 'You have hit your limit' })], MessageManager).mm.messages.map(textOf); ok(wall.some((x) => x === 'Error: You have hit your limit'), 'an error that the turn met before it was stopped is told beside that line', wall);
  // the file of a conversation that was stopped once holds the marker and no end; a turn that is cut later may say nothing of it
  const file = [init(), mark()], then = [init(), end(cut)], over = (MM) => { const mm = new MM(`cut-${++n}`); mm.convertHistory(structuredClone(file)); for (const r of then) mm.processLive(structuredClone(r)); return ends(mm.messages); };
  ok(same(over(MessageManager), ['Turn stopped', { cut: CUT }]), 'a turn that is cut without a word of the program\'s has a row of its own, and the Stop of an earlier day stays what it was', over(MessageManager)); ok(same(over(Old), [{ cut: CUT, mark: true }]), 'RED (a marker of an earlier turn taken for this one\'s): the person\'s own Stop of that day now says that a hold did it', over(Old));
}

console.log('② Codex');
{
  const X = await codex; if (X.threw) ok(false, 'the scene comes to its end: Codex', X.threw); const a = live(X.recs || [], CodexMessageManager), rows = ends(a.mm.messages), WANT = Array(3).fill({ cut: { by: 'goal' } });
  ok(same(rows, WANT) && same(ends(held(a.ops)), WANT), 'three turns of a goal that its program will not pause, each cut at its first word: one row each, and no «Interrupted»', { rows, page: ends(held(a.ops)) });
  const was = ends(live(X.recs || [], CxWas).mm.messages); ok(same(was, Array(3).fill('Interrupted')), 'RED (nobody reads why): three times «Interrupted»', was);
  const plain = ends(live([{ type: 'event_msg', payload: { type: 'task_started', turn_id: 't1' } }, { type: 'event_msg', payload: { type: 'turn_aborted', turn_id: 't1' } }], CodexMessageManager).mm.messages); ok(same(plain, ['Interrupted']), 'a person\'s own Stop is drawn as ever', plain);
}

console.log('③ the page');
{
  const STAMP = path.join(REPO, 'src/lib/build-version.js'); if (!fs.existsSync(STAMP)) fs.writeFileSync(STAMP, "// GENERATED at build (gitignored) — stand-in written by test-hold-cut-drawn\nexport const BUILD_VERSION = 'test';\n");
  const { heldCutLine } = await import(pathToFileURL(path.join(REPO, 'src/lib/chat-renderers.js')).href), { setLang } = await import(pathToFileURL(path.join(REPO, 'src/lib/i18n.js')).href).catch(() => ({})), plain = heldCutLine({ by: 'timer' }), late = heldCutLine({ by: 'timer', late: true });
  ok(/^On hold: its program began a turn by itself, and it was stopped\.$/.test(plain) && late.startsWith(plain) && /may be billed/.test(late), 'one line, and one more sentence where the request had gone', { plain, late, setLang: typeof setLang });
  for (const [lang, a, b] of [['zh', '暂停着：它的程序自己开了一轮，已经停住。', '可能会计费'], ['ja', '一時停止中：プログラムが自分でターンを始めたので、止めました。', '課金されることがあります']]) { const words = read(`src/lib/i18n-${lang}.js`), of = (k) => { const i = words.indexOf(`  ${S(k)}: `); return i < 0 ? null : JSON.parse(words.slice(i + S(k).length + 4, words.indexOf('",\n', i) + 1)); }; ok(of(plain) === a && (of(late) || '').startsWith(a) && of(late).includes(b), `…in ${lang} too`, [of(plain), of(late)]); }
  // both places where the page draws such a row ask the one line
  const R = read('src/lib/chat-renderers.js'); ok(R.includes("if (origin.why === 'interrupt' && msg.heldCut) return this._heldCutRow(msg.heldCut);") && R.includes('const cel = this._heldCutRow(msg.content[0].heldCut);') && R.indexOf("&& msg.heldCut) return this._heldCutRow") < R.indexOf("if (origin.why === 'interrupt') return this._renderNotificationMsg("), 'the row in the program\'s place and the row of its own are drawn by the one line');
}
CX.over(ok); report();
