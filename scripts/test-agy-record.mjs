#!/usr/bin/env node
// test-agy-record.mjs — FAST (in-process, the two real threads over scratch files; no hub, no real CLI): THE RECORD OF AN ANTIGRAVITY CONVERSATION (src/harnesses/antigravity.js `recordFrom`, src/server/conversation-record.js; row B-333c): made of the lines VibeSpace has of it, and shown to nobody yet.
//   ① its rows are those of a whole reading, at once and broken off behind every turn: skipped tools pressed turns later, its questions, helpers that end hours later, a tool that was cut off by a Stop, files that it wrote
//   ② two windows, one behind the other: agy says nothing again, so they stand one behind the other; the second one's end writes the record anew, and a secret is in no row
//   ③ no window is drawn from it, for its own transcript has what none of our lines have; a deletion takes it
//   ④ THE STANDING CHECK: the list that the hub shows, beside the record, behind every turn: nothing stands otherwise, but for what the hub alone has (a helper's file, the note of a continue that VibeSpace sent)
//   ⑤ A TOOL THAT A STOP CUT OFF is over with its turn, in the list that is shown and in the record, for every agent over this protocol: what runs behind a turn that ended by itself goes on, and a late end is taken
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { agyTalk, CONV, subOf } from './lib/agy-talk.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), at = (rel) => path.join(REPO, rel), { ok, report } = checker(), J = JSON.stringify, DIR = scratchDir('agy-record'); process.env.HOME = path.join(DIR, 'home'); fs.mkdirSync(process.env.HOME, { recursive: true });
const M = require(at('src/record-maker.js')), F = require(at('src/record-form.js')), REC = require(at('src/server/conversation-record.js')), V = require(at('src/server/record-view.js')), ST = require(at('src/server/own-lines-store.js')), N = require(at('src/normalizers.js')), AF = require(at('src/artifacts.js')), SP = require(at('src/sent-provenance.js')), H = require(at('src/harnesses')).get('antigravity'), READS = require(at('src/harnesses/artifacts-of.js')).antigravity, { AcpRecordReader } = require(at('src/acp-message-manager.js')), { DatabaseSync } = require('node:sqlite');
const MC = mutantCopies('agy-record', REPO), copy = (rel, from, to, tag) => MC.load(rel, anchored(fs.readFileSync(at(rel), 'utf8'), from, to, tag), tag), OWNER = 'src/server/conversation-record.js';
const face = (r) => `${r.name} ${r.turn} ${r.rev} ${r.marks} ${r.fat} ${r.body.length}`, makes = { artifactsOf: READS, cwd: '/w' }, HOW = { newReader: (sid) => new AcpRecordReader(sid), endsTurn: (r) => r.kind === 'prompt_end', placeOf: (r) => ({ n: r.n }), src: 1, all: true, makes };
/** a whole reading, as a chat is drawn: its cards, and those of what it made */
const reading = async (recs, C = AcpRecordReader) => { const mm = new C('r'); await N.convertWithCards(mm, recs, [], { artifacts: { artifactsOf: READS, cwd: '/w', host: '' } }); return mm; };
const whole = async (recs) => (await reading(recs)).messages.map((c) => F.rowOf(c, { sessionId: 'r', all: true })), rowsIn = (db) => db.prepare('SELECT * FROM card ORDER BY ord').all();
const apart = (a, b) => { const i = b.findIndex((r, k) => !a[k] || face(r) !== face(a[k])); return i >= 0 || a.length !== b.length ? { at: i, of: [a.length, b.length], got: a[i] && face(a[i]), want: b[i] && face(b[i]) } : null; };
const turnsOf = (T) => { const out = [[]]; for (const r of T) { if (r.kind === 'prompt_start' || (r.kind === 'user' && out[out.length - 1].some((x) => x.kind === 'prompt_end'))) { if (out[out.length - 1].some((x) => x.kind === 'prompt_end')) out.push([]); } out[out.length - 1].push(r); } return out; };
let nth = 0; const open = () => { const db = new DatabaseSync(path.join(DIR, `${++nth}.db`)); M.begin(db, { conv: CONV }); return db; };

console.log('① ITS ROWS');
{
  const T = agyTalk(3, 90), want = await whole(T), a = open(), g = M.lay(a, T, HOW), kinds = new Set(T.map((r) => (r.kind === 'update' ? r.update.sessionUpdate : r.kind)));
  const cut = want.filter((r) => { const b = JSON.parse(r.body); return b.status === 'error' && b.content[0].type === 'tool_call'; }).length;
  ok(['seen', 'written', 'permission_request', 'permission_resolved', 'subagent', 'sub', 'step_error', 'message_end', 'usage', 'queue_changed', 'config', 'helpers'].every((k) => kinds.has(k)) && cut > 1, `the talk has each kind of line that its wrapper writes, and ${cut} tools that a Stop cut off`, [...kinds]);
  ok(!apart(rowsIn(a), want) && g.cards > 250 && rowsIn(a).filter((r) => r.kind === 'artifact').length > 2, `${g.cards} cards at once, those of the files it wrote among them: a whole reading of its lines`, { g, off: apart(rowsIn(a), want) }); a.close();
  const ends = T.map((r, i) => (r.kind === 'prompt_end' ? i + 1 : 0)).filter(Boolean), go = async (cuts) => { const db = open(); let off = null, changed = 0; for (const to of cuts) { const its = T.slice(0, to), from = M.stopsOf(db)[0] || null, r = M.lay(db, from ? its.slice(its.findIndex((x) => x.n === from.places.n) + 1) : its, { ...HOW, from }); changed += r.changed; off = apart(rowsIn(db), await whole(its)); if (off) { off.to = to; break; } } db.close(); return { off, changed }; };
  const byTurn = await go(ends), byLines = await go(Array.from({ length: Math.ceil(T.length / 37) }, (_, k) => Math.min(T.length, (k + 1) * 37)));
  ok(!byTurn.off && byTurn.changed > 5 && ends.length === 90, `broken off behind each of its ${ends.length} turns and gone on with: the same, with ${byTurn.changed} changes of a card far above`, byTurn); ok(!byLines.off, '…and anywhere, every 37 lines', byLines);
  ok(T.every((r) => J(H.artifactsOf(r)) === J(READS(r))) && T.some((r) => READS(r).length), 'what a line of ours made is read by the one reader that the maker\'s thread knows by its name', null);
}

/** a hub's data folder, and a window that runs: its files as the wrapper writes them */
const hub = (name, C = REC) => {
  const root = path.join(DIR, name), dataDir = path.join(root, 'data'), buf = path.join(dataDir, 'session-buffers'), live = new Map(), lines = []; fs.mkdirSync(buf, { recursive: true });
  const own = C.begin({ rootDir: root, dataDir, buffersDir: buf, activeSessions: live, throwaway: true, log: (l) => lines.push(l) }), who = { program: 'antigravity', conv: CONV }, rest = async () => { for (let i = 0; i < 1000 && (own._state().busy || own._state().waits); i++) await new Promise((r) => setTimeout(r, 10)); };
  return { own, who, live, lines, rest, buf, begins(id, recs) { fs.writeFileSync(path.join(buf, `${id}.buf`), recs.map((r) => J(r) + '\n').join('')); fs.writeFileSync(path.join(buf, `${id}.json`), J({ pid: 1, mode: 'chat', backend: 'antigravity', sessionId: CONV, cwd: '/w', sessionName: '' })); const s = { backend: 'antigravity', mode: 'chat', backendSessionId: CONV }; live.set(id, s); return s; },
    async ends(id) { const r = await ST.keepWindow(buf, id); live.delete(id); for (const f of fs.readdirSync(buf)) if (f.startsWith(`${id}.`)) fs.unlinkSync(path.join(buf, f)); await rest(); return r; },
    async rows() { const f = await own.find(who); if (!f) return null; const db = new DatabaseSync(f.file, { readOnly: true }); try { return rowsIn(db); } finally { db.close(); } }, async stop() { await own.stop(); ST.listen(null); C.install(null); } };
};
const HOT = ['sk-', 'ant-'].join('') + 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4', T1 = agyTalk(5, 20), stepsIn = (T) => Math.max(...T.map((r) => (r.kind === 'seen' ? r.step : 0))), T2 = agyTalk(6, 16, { run: 'agyrun02', from: stepsIn(T1) + 40, at: Date.parse(T1.at(-1).ts) + 3600000 });
const secret = T2.findIndex((r) => r.kind === 'user'); T2[secret] = { ...T2[secret], content: [{ type: 'text', text: `the key is ${HOT} and that is all` }] };

console.log('② TWO WINDOWS, ONE BEHIND THE OTHER');
{
  const h = hub('hub'); ok(REC.sourceOf('antigravity') === 'lines' && REC.makesOf('antigravity') === 'antigravity' && REC.mayHave('antigravity') === true, 'its record is made of our lines, by the reader that its harness names', { from: REC.sourceOf('antigravity'), makes: REC.makesOf('antigravity') });
  const UNNAMED = copy(OWNER, 'named = store && store.recordMakes;', 'named = null;', 'by its own reader alone'); ok(UNNAMED.makesOf('antigravity') === null && UNNAMED.sourceOf('antigravity') === null && UNNAMED.sourceOf('opencode') === 'lines', 'RED (found by its own reader alone): its harness reads its transcript by the same function, the thread knows none such, and there is no record and no word of it', null);
  h.begins('sess-1-1', T1); const a = await h.own.make(h.who), r1 = await h.rows(); ok(a.made > 0 && a.how === 'whole' && a.raw === true && !apart(r1, await whole(T1)), 'a window that runs: its record, as its lines stand', { a, lines: h.lines });
  const k1 = await h.ends('sess-1-1'), r2 = await h.rows(); ok(k1.kept && !apart(r2, await whole(T1)), 'it ended and its lines are kept: the same rows, each under the same name', { k1, off: apart(r2 || [], await whole(T1)) });
  const s2 = h.begins('sess-1-2', T2); await h.own.make(REC.whoseOf(s2, h.live)); const both = await h.rows(), want = await whole([...T1, ...T2]), names = new Set(both.map((r) => r.name)); ok(!apart(both, want) && names.size === both.length && both.some((r) => String(r.body).includes(HOT)), `a second window goes on where the first one stood: ${both.length} cards, one behind the other, none of them twice`, { off: apart(both, want), lines: h.lines });
  await h.ends('sess-1-2'); const after = await h.rows(), same = after && after.length === both.length && after.every((r, i) => r.name === both[i].name && r.turn === both[i].turn); ok(same && !after.some((r) => String(r.body).includes(HOT)) && !h.lines.length, 'that one ended too: made anew of what was kept of it, and the secret is in no row', { same, n: after && after.length, lines: h.lines });

  console.log('③ SHOWN TO NOBODY');
  ok(REC.keepsOf('antigravity') === false && REC.keepsOf('opencode') === true && V.may({ backend: 'antigravity', conv: CONV }) === null && (await V.view({ backend: 'antigravity', conv: CONV, sid: 'v-1' }, new Map(), { waitMs: 20000 })) === null, 'its history is drawn as before, from its own transcript and our lines', null);
  const SHOWN = copy(OWNER, "=== 'lines' && require('../harnesses').get(program).store.recordShown !== false;", "=== 'lines';", 'made is shown'); ok(SHOWN.keepsOf('antigravity') === true, 'RED (what is made is shown): the history of a conversation would be drawn without what its transcript alone has', null);
  const d = await h.own.drop([h.who]); ok(d.n === 1 && (await h.own.find(h.who)) === null, 'the conversation is deleted: its record goes', d); await h.stop();
  const BY = copy(OWNER, "&& sourceOf(program) === 'lines') current.kept(", '&& keepsOf(program)) current.kept(', 'only what is shown'), b = hub('hub-by', BY); b.begins('sess-3-1', T2); await b.own.make(b.who); await b.ends('sess-3-1'); const stays = (await b.rows() || []).some((r) => String(r.body).includes(HOT)); await b.stop(); ok(stays, 'RED (only a record that is shown is made anew): what was taken out of its lines would stand in its rows', null);
}

console.log('④ THE LIST THAT IS SHOWN, BESIDE THE RECORD');
{
  const DATA = path.join(DIR, 'check', 'data'), BUF = path.join(DATA, 'session-buffers'); fs.mkdirSync(BUF, { recursive: true }); const until = async (is, ms = 20000) => { const t = Date.now(); while (!is()) { if (Date.now() - t > ms) throw new Error('it did not come'); await new Promise((r) => setTimeout(r, 5)); } };
  /** the hub's side: a typed message is drawn a moment before the wrapper has it, and with who sent it; the card of a file stands behind the line that wrote it */
  const world = async (name, C = REC, { turns = 40, each = () => { } } = {}) => {
    const said = [], own = C.create({ dataDir: DATA, buffersDir: BUF, place: () => ({ dir: path.join(DIR, `db-${name}`) }), isGone: () => false, log: (l) => said.push(l), settleMs: 1, nextMs: 1 }), id = `sess-9-${name}`, f = path.join(BUF, `${id}.buf`), mm = N.createMessageManager('antigravity', id, { threadId: CONV }); fs.writeFileSync(f, ''); mm._historyLoaded = true; let rows = {}, n = 0;
    const made = (rec) => { for (const o of READS(rec)) { const r = AF.apply(rows, { host: '', cwd: '/w', ...o, at: N.recordAt(rec), by: AF.opAuthor(o) }); if (r.skipped || !r.row) continue; rows = r.rows; if (!AF.cardWorthy(r.row)) continue; const b = AF.cardBlock(r.row); if (!N.patchArtifactCard(mm, b, { emit: false })) N.placeArtifactCard(mm, b); } };
    for (const t of turnsOf(agyTalk(11, turns))) {
      n++; for (const r of each(t, n, mm) || t) { const { by = null, ...rec } = r; if (rec.kind === 'user') { const { n: no, ...e } = rec; mm.processLive({ ...e, ts: new Date(Date.parse(rec.ts) - 40).toISOString(), _fromWebui: true, peer: null, ...(by || {}) }); } fs.appendFileSync(f, J(rec) + '\n'); mm.processLive(JSON.parse(J(rec))); made(rec); }
      const c = own.odd().checked; own.spoke({ program: 'antigravity', conv: CONV, window: () => id, list: () => mm }); await until(() => own.odd().checked > c || said.length);
    }
    const o = own.odd(); await own.stop(); return { ...o, said, cards: mm.messages.length, mm };
  };
  const plain = await world('1'); ok(plain.checked === 40 && J(plain.odd) === '{}' && plain.cards > 120 && plain.mm.messages.some((m) => m.noticeKind === 'artifact') && !plain.said.length, `behind each of ${plain.checked} turns, ${plain.cards} cards: nothing stands otherwise, and nobody is told of anything`, { odd: plain.odd, said: plain.said, checked: plain.checked });
  // what the hub alone has: a file that a helper wrote, and the note of a continue that VibeSpace sent by itself
  const GO = 'Go on from where it stopped.', sent = [], each = (t, n, mm) => {
    if (n === 6) { const b = AF.cardBlock({ ...AF.apply({}, { host: '', cwd: '/w', path: '/w/of-a-helper.md', op: 'write', id: 'h1', at: Date.parse(t[0].ts), by: 'agent', via: { kind: 'subagent', name: 'Reader' } }).row }); N.placeArtifactCard(mm, b); }
    return n === 6 || n === 12 ? t.map((r) => (r.kind !== 'user' ? r : (sent.push(SP.rowOf(GO, 'auto-resume', Date.parse(r.ts) - 60)), { ...r, content: [{ type: 'text', text: GO }], by: { originKind: 'auto-resume', originNote: 'the account was changed' } }))) : t;
  };
  SP.setSource((id) => (id === CONV ? sent : null));
  const more = await world('2', REC, { turns: 14, each }), its = more.mm.messages.filter((m) => m.originKind === 'auto-resume'); ok(more.checked === 14 && J(more.odd) === '{}' && its.length > 0 && its.every((m) => m.originNote) && more.mm.messages.some((m) => m.noticeKind === 'artifact' && m.content[0].via), 'a file that a helper wrote, and a continue that VibeSpace sent by itself: known in the record as such, and its note is the hub\'s', { odd: more.odd, said: more.said, its: its.length });
  const UNSAID = await world('3', copy(OWNER, 'window, sent: sentOf(w.conv) }', 'window }', 'nobody says who sent it'), { turns: 14, each }); ok(Object.keys(UNSAID.odd).some((k) => /^antigravity, message/.test(k)), 'RED (nobody says who sent it): the record has it as typed by the person', UNSAID.odd);
  const text = (rel) => fs.readFileSync(at(rel), 'utf8'), LOUDLY = MC.write('src/record-check.js', anchored(text('src/record-check.js'), " || byHelper(card))) || OWN", ')) || OWN', 'every file is its own'), 'every file is its own'), C2 = MC.load(OWNER, anchored(text(OWNER), "require('../record-check.js')", `require(${J(LOUDLY)})`, 'with that check'), 'with that check');
  const LOUD = await world('4', C2, { turns: 8, each }); ok(Object.keys(LOUD.odd).some((k) => /artifact/.test(k)), 'RED (every file is its own): a card that no line of this conversation can make is called a difference', LOUD.odd); SP.setSource(null);
}

console.log('⑤ A TOOL THAT A STOP CUT OFF');
{
  const { AcpMessageManager } = require(at('src/acp-message-manager.js')), ACP = 'src/acp-message-manager.js', STATE = require(at('src/record-state.js')); let n = 0, clock = Date.UTC(2027, 0, 1);
  const say = (kind, r = {}) => ({ ts: new Date(clock += 1000).toISOString(), type: 'acp', kind, ...r, n: `agyrun09.${++n}` }), up = (u) => say('update', { update: u }), call = (id, more = {}) => up({ sessionUpdate: 'tool_call', toolCallId: id, title: 'run_command', kind: 'execute', status: 'in_progress', rawInput: { command: id }, ...more }), word = (id, more) => up({ sessionUpdate: 'tool_call_update', toolCallId: id, ...more }), text = (t) => [{ type: 'content', content: { type: 'text', text: t } }];
  const begins = () => say('session', { sessionId: CONV, how: 'new' }), turn = (k, its, end) => [say('user', { msgId: `m-${k}`, content: [{ type: 'text', text: k }] }), say('prompt_start', { promptId: k }), ...its(), ...(end ? [say('prompt_end', { promptId: k, stopReason: end, ...(end === 'error' ? { error: { message: 'it failed' } } : {}) })] : [])];
  const skip = (id) => say('permission_request', { requestId: id, toolCall: { toolCallId: id, title: 'skipped', kind: 'execute', status: 'pending', rawInput: {} }, options: [{ optionId: 'retry', name: 'Allow once', kind: 'allow_once' }], skipped: { tool: 'run_command' } }), helper = (id) => say('subagent', { toolCallId: id, subId: subOf(1), role: 'Reader', status: 'running', task: 'read', files: [] });
  const read = (recs, C = AcpMessageManager) => { const ops = [], mm = new C('t'); mm.onOp((op) => ops.push(op)); for (const r of recs) mm.processLive(structuredClone(r)); return { mm, ops, stands: (id) => { const c = mm.messages.find((m) => m.toolCallId === id); return c ? `${c.status}/${c.toolStatus}/${c.content[0].type}` : null; } }; };
  const TALK = () => [begins(), ...turn('one', () => [call('behind')], 'end_turn'), ...turn('two', () => [call('done'), word('done', { status: 'completed', content: text('ok') }), call('cut'), word('cut', { status: 'in_progress', content: text('half') }), skip('left-out'), call('helper', { title: 'invoke_subagent', kind: 'other' }), helper('helper')], 'cancelled')];
  const TWO = TALK(), a = read(TWO), CUT = 'error/error/tool_call', OPEN = 'pending/null/tool_call', DONE = 'complete/ok/tool_result';
  ok(a.stands('cut') === CUT && a.stands('done') === DONE && a.stands('behind') === OPEN && /^pending/.test(a.stands('left-out')) && /^pending/.test(a.stands('helper')) && a.ops.some((o) => o.op === 'edit' && o.fields && o.fields.status === 'error' && o.id === a.mm.messages.find((m) => m.toolCallId === 'cut').id), 'the person stops a turn: the tool that ran is interrupted; what an earlier turn left running behind itself runs on, a skipped tool waits for its answer, and a helper says itself how it stands', ['cut', 'done', 'behind', 'left-out', 'helper'].map((k) => [k, a.stands(k)]));
  const late = [...TWO, word('cut', { status: 'in_progress', content: text('more') })], b = read(late), c = read([...late, word('cut', { status: 'completed', content: text('it ended after all') }), word('behind', { status: 'completed', content: text('at last') })]);
  ok(b.stands('cut') === CUT && c.stands('cut') === DONE && c.stands('behind') === DONE && c.mm.messages.find((m) => m.toolCallId === 'cut').content[0].output === 'it ended after all', 'a word of it that comes late does not set it going again, and its end is taken when it comes after all', [b.stands('cut'), c.stands('cut'), c.stands('behind')]);
  const failed = read([begins(), ...turn('one', () => [call('cut')], 'error')]), died = read([begins(), ...turn('one', () => [call('cut')], null), begins()]); ok(failed.stands('cut') === CUT && died.stands('cut') === CUT, 'so is one whose turn failed, and one whose program is gone', [failed.stands('cut'), died.stands('cut')]);
  const SPINS = copy(ACP, 'for (const id of cut ? this._turnTools : []) {', 'for (const id of []) {', 'nobody ends it').AcpMessageManager, EACH = copy(ACP, 'for (const id of cut ? this._turnTools : []) {', 'for (const id of cut ? this.toolCards.keys() : []) {', 'every open one').AcpMessageManager, AGAIN = copy(ACP, "(status === 'failed' ? 'error' : 'complete') : cut ? 'error' : 'pending';", "(status === 'failed' ? 'error' : 'complete') : 'pending';", 'set going again').AcpMessageManager;
  ok(read(TWO, SPINS).stands('cut') === OPEN && read(TWO, EACH).stands('behind') === CUT && /^pending/.test(read(late, AGAIN).stands('cut')), 'RED, each alone: nobody ends it, and the card turns for good; every open one ends, and a build that runs on behind its turn is called interrupted; a late word sets it going again', [read(TWO, SPINS).stands('cut'), read(TWO, EACH).stands('behind'), read(late, AGAIN).stands('cut')]);
  // …and nothing of a stopped turn goes along with every place from which a record goes on
  const many = [begins()]; for (let k = 0; k < 400; k++) many.push(...turn(`t${k}`, () => [call(`c${k}`)], 'cancelled')); const size = (C) => { const mm = new C('r'); mm.convertHistory(structuredClone(many)); return STATE.stateOf(mm, { ordOf: (x) => mm.messages.indexOf(x) + 1 }).cards.length; }, held = size(AcpMessageManager), grows = size(SPINS); ok(held < 250 && grows > held + 150, `four hundred turns that were stopped: ${held} cards go along with a place. RED (nobody ends them): ${grows}, and more with every Stop`, { held, grows });
}
report();
