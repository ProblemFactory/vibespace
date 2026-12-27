#!/usr/bin/env node
// test-first-record — THE PROGRAM's FIRST RECORD, SAID AGAIN AT EACH TURN, MAKES NO CARD (src/message-manager.js _processSystem; row B-54e3 part D, 主开发 r18270; lane lg-vault-file). Claude Code names its tools, commands,
// skills and servers in a record `system`/`init`: at each start, and since 2.1.215 at each message of a person. Mostly it is what the one before said. Each made a card that no page drew and every list kept, the largest
// thing a long live conversation held. In-process: the real normalizer over made-up records, and the hub's real reader of a program's output (src/server/stdout/claude-stream-json.js) on a stand-in pty.
//   §1 WHAT MAKES A CARD: each thing the frame says, moved, does; what is new at every record (its time, the messages it answers) or is no word of the frame does not; there and back is two cards
//   §2 WHAT A RECORD WITHOUT A CARD STILL SAYS: the command list, back on the card that stands; the messages it answers; a history drawn from the same records has the same cards
//   §3 WHAT A LONG CONVERSATION HOLDS OF IT, told live and drawn again: printed, and against a copy that makes a card of each
//   §4 THE PAGES HEAR THE MODE AND THE MODEL without a card, behind the record, from the main thread's alone
//   §5 THE COUNT: how many were heard and how many made a card
//   The red copies stand beside their legs.
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mod = (rel) => require(path.join(REPO, rel)), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), J = (x) => JSON.stringify(x);
const { ok, report } = checker(), MC = mutantCopies('first-record', REPO), MMJS = 'src/message-manager.js';
const MM = mod(MMJS), HW = mod('src/history-weight.js'), HC = mod('src/history-census.js');
const section = async (fn) => { try { await fn(); } catch (e) { ok(false, `the section threw, its later legs did not run: ${e && e.stack}`); } };
/** a copy of the normalizer with one edit */
const copy = (tag, from, to) => MC.load(MMJS, anchored(read(MMJS), from, to, tag), tag);

const { _note, ...FRAME } = JSON.parse(read('scripts/fixtures/claude-init-frame.json'));   // `_note`: the fixture's own word on itself, no field of the record
let n = 0; const T0 = Date.UTC(2026, 11, 26, 6), id = () => `f7000000-0000-4000-8000-${String(100 + ++n).padStart(12, '0')}`, at = (i) => ({ timestamp: new Date(T0 + i * 60000).toISOString() });
/** the record as the program of today writes it: its time, and the messages it answers, are new each time */
const written = (i) => ({ written_at: at(i).timestamp }), first = (i, more = {}) => ({ ...FRAME, uuid: id(), ...written(i), user_message_uuids: [id()], ...more });
/** one turn: a person's words, the record, an answer in three lines, the turn's end */
const turn = (i, more = {}) => { const u = id(), call = `toolu_f${i}`; return [{ type: 'user', uuid: u, ...at(i), message: { role: 'user', content: `question ${i}` } }, first(i, { user_message_uuids: [u], ...more }),
  { type: 'assistant', uuid: id(), ...at(i), message: { id: `msg_f${i}a`, role: 'assistant', model: 'claude-x', content: [{ type: 'tool_use', id: call, name: 'Bash', input: { command: `count ${i}` } }] } },
  { type: 'user', uuid: id(), ...at(i), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: call, content: 'four' }] } },
  { type: 'assistant', uuid: id(), ...at(i), message: { id: `msg_f${i}b`, role: 'assistant', model: 'claude-x', content: [{ type: 'text', text: `answer ${i}` }] } },
  { type: 'result', subtype: 'success', is_error: false, duration_ms: 1, num_turns: 1, result: 'ok', uuid: id(), ...written(i) }]; };
const live = (recs, M = MM) => { const mm = new M.MessageManager('s-first'), ops = []; mm.onOp((op) => ops.push(op)); for (const r of recs) mm.processLive(JSON.parse(J(r))); return { mm, ops, list: () => mm.messages }; };
const firsts = (w) => (w.list ? w.list() : w).filter((m) => m && m.content && m.content[0] && m.content[0].initData);

console.log('§1 WHAT MAKES A CARD');
await section(async () => {
  const w = live([0, 1, 2, 3, 4].flatMap((i) => turn(i))), CARDS = copy('a-card-each', '      if (repeat) this._initSaidAgain(raw, frame, emit);\n', '      if (false) this._initSaidAgain(raw, frame, emit);\n'), old = live([0, 1, 2, 3, 4].flatMap((i) => turn(i)), CARDS);
  ok(firsts(w).length === 1 && w.ops.filter((o) => o.op === 'create' && firsts([o.message]).length).length === 1 && w.list().length === 5 * 3 + 1, `five turns, the record at each with a time and messages of its own: one card of it (${firsts(w).length}), and the turns' own ${w.list().length - 1}`, w.list().map((m) => m.role));
  ok(firsts(old).length === 5, 'RED (a card of each, as it was): five', firsts(old).length);
  // what the frame says, a thing at a time: moved, a card; back again, another one
  const MOVES = { tools: [...FRAME.tools, 'Lamp'], agents: ['keeper'], skills: ['tides'], betas: ['harbour-1'], slash_commands: [...FRAME.slash_commands, 'lamp'], terminal_slash_commands: ['lamp'], mcp_servers: [{ name: 'lamp', status: 'failed' }], mcp_server_errors: [{ name: 'lamp', type: 'x', message: 'no' }],
    plugins: [{ name: 'lamp', path: '/srv/lamp' }], plugin_errors: [{ plugin: 'lamp', type: 'x', message: 'no' }], plugin_warnings: [{ plugin: 'lamp', type: 'x', message: 'hm' }], output_style: 'harbour', claude_code_version: '9.9.9', memory_paths: { auto: '/srv/tides' } };
  const cards = (more) => firsts(live([first(0), first(1), first(2, more), first(3)])).length, moved = Object.entries(MOVES).map(([k, v]) => [k, cards({ [k]: v })]);
  ok(moved.every(([, k]) => k === 3), `each of the ${moved.length} things the frame says: moved, a card, and back again one more; the one that repeats between, none`, moved.filter(([, k]) => k !== 3));
  // …and what is none of its words, a field no release knows among them
  const STILL = { cwd: '/srv/elsewhere', capabilities: ['lamp'], model: 'claude-y', permissionMode: 'plan', session_id: 's-2', apiKeySource: 'none', a_field_of_tomorrow: 'x' }, stays = Object.entries(STILL).map(([k, v]) => [k, cards({ [k]: v })]);
  ok(stays.every(([, k]) => k === 1), 'the folder, the capabilities, the model, the mode, the run\'s id and a field nobody knows make none: no page says them on that card', stays.filter(([, k]) => k !== 1));
  // the comparison is with the one HEARD before: a list pushed in between is no change of it
  const pushed = live([first(0), { type: 'system', subtype: 'commands_changed', uuid: id(), commands: [{ name: 'compact' }] }, first(1)]);
  ok(firsts(pushed).length === 1, 'a command list pushed between two that say the same: one card');
});

console.log('§2 WHAT A RECORD WITHOUT A CARD STILL SAYS');
await section(async () => {
  const push = { type: 'system', subtype: 'commands_changed', uuid: id(), commands: [{ name: 'compact' }] }, said = (w) => w.ops.filter((o) => o.op === 'meta' && o.subtype === 'slash-commands').map((o) => o.data.commands.length), names = FRAME.slash_commands.length;
  const back = (M) => { const w = live([first(0), push, first(1)], M), d = firsts(w)[0].content[0].initData; return { card: d.slashCommands.length, frame: (d.frame.slashCommands || []).length, said: said(w), edits: w.ops.filter((o) => o.op === 'edit' && firsts([{ content: (o.fields || {}).content }]).length).length }; };
  const now = back(MM), red = back(copy('not-laid-back', '    if (Array.isArray(raw.slash_commands)) this._cardTakesCommands(', '    if (false) this._cardTakesCommands('));
  ok(now.card === names && now.frame === names && J(now.said) === J([names, 1, names]) && now.edits === 2, 'a list was pushed, and the next record names the whole one again: the pages hear it, and the card that stands says it as well', now);
  ok(red.card === 1 && red.said[2] === names, 'RED (not laid on the card): a history drawn later offers the pushed list alone', red);
  const quiet = live([first(0), first(1), first(2)]); ok(quiet.ops.filter((o) => o.op === 'edit').length === 0 && J(said(quiet)) === J([names, names, names]), 'nothing pushed in between: no card is touched, the pages hear the list as ever', quiet.ops.map((o) => o.op));
  // the card that stood has left the list (a cut of the oldest cards): nothing is laid on it, nothing throws
  const gone = live([first(0), push]); gone.mm.messages.length = 0; gone.mm.messageIndex.clear(); let threw = null; try { gone.mm.processLive(first(1)); } catch (e) { threw = e.message; }
  ok(threw === null && gone.list().length === 0 && said(gone).at(-1) === names, 'its card is not in the list any more: the pages hear the list, and none is made for it', { threw, n: gone.list().length });
  // the messages it answers: two run as one, the earlier is no place of its own to go back to (B-437e)
  const [a, b] = [id(), id()], two = live([first(0), { type: 'user', uuid: a, ...at(1), message: { role: 'user', content: 'one' } }, { type: 'user', uuid: b, ...at(1), message: { role: 'user', content: 'two' } }, first(1, { user_message_uuids: [a, b] })]);
  ok(firsts(two).length === 1 && two.list().find((m) => m.uuid === a).batchOf === b, 'two messages it answers as one are known as one, card or no card', two.list().map((m) => [m.uuid, m.batchOf]));
  // a run that died without a word, and the next one says the same: the text it left open ends there, the next words are a card of their own
  const words = (text, name) => ({ type: 'assistant', uuid: id(), message: { id: name, role: 'assistant', model: 'claude-x', content: [{ type: 'text', text }] } }), died = [first(0), words('the first', 'msg_d1'), first(1), words('the second', 'msg_d2')];
  const texts = (l) => J(l.filter((m) => m.role === 'assistant').map((m) => [m.content[0].text, m.status])), over = (M) => { const mm = new M.MessageManager('s-first'); mm.convertHistory(died.map((r) => JSON.parse(J(r)))); return [texts(live(died, M).list()), texts(mm.messages)]; };
  const kept = over(MM), OPEN = copy('left-open', '    this._finalizeStreaming(emit);\n    if (Array.isArray(raw.slash_commands))', '    if (Array.isArray(raw.slash_commands))'), lost = over(OPEN);
  ok(kept[0] === J([['the first', 'complete'], ['the second', 'streaming']]) && kept[1] === J([['the first', 'complete'], ['the second', 'complete']]), 'a run that died before its end, the next one behind a record that repeats: two texts, told live and drawn again', kept);
  ok(lost.every((x) => !x.includes('the first')), 'RED (the open text is left open): the second is written over the first', lost);
  // a page that attaches where no such record is in reach of its status has the frame from the live list: no later record would bring it
  const store = (S, mm) => new S.SessionMessages({ backend: 'claude', cwd: '/w/proj', buffer: [first(0), words('hello', 'msg_s1'), ...Array.from({ length: 2100 }, (_, i) => ({ type: 'user', uuid: id(), message: { role: 'user', content: `line ${i}` } }))].map(J).join('\n') + '\n', ...(mm ? { _normalizer: mm } : {}) }, null, { buffersDir: null, permissionModes: [] }).chatStatus();
  const STORE = 'src/session-store.js', runs = live([first(0)]).mm, STATUS = (S, buffer) => new S.SessionMessages({ backend: 'claude', cwd: '/w/proj', buffer: buffer.map(J).join('\n') + '\n' }, null, { buffersDir: null, permissionModes: [] }).chatStatus(), near = store(mod(STORE), runs), none = store(mod(STORE), null);
  ok(near && near.initFrame && near.initFrame.mcpServers.length === FRAME.mcp_servers.length && near.slashCommands.length === names && near.initFrame !== runs._initFrame, 'the record is two thousand lines back: the status of an attach names what it said all the same', near && Object.keys(near));
  ok(none && none.initFrame === null, 'RED (no live list to ask, as before): it names none, and the page\'s «At its start» stays empty', none && none.initFrame);
  // a conversation nobody has answered yet, its start behind five other records: the frame is all its status has to say, and it says it
  const early = [...['session_state_changed', 'hook_started', 'hook_response', 'queue_changed'].map((subtype) => ({ type: 'system', subtype, uuid: id() })), { type: 'user', uuid: id(), message: { role: 'user', content: 'the first words' } }, first(0)], OLD = MC.load(STORE, anchored(read(STORE), 'if (!lastUsage && !model && !initFrame) return null;', 'if (!lastUsage && !model) return null;', 'thrown away'), 'frame-thrown-away');   // stale-pins: kept — the red copy's own text
  const young = STATUS(mod(STORE), early), thrown = STATUS(OLD, early), empty = STATUS(mod(STORE), early.slice(0, -1));
  ok(young && young.initFrame.mcpServers.length === FRAME.mcp_servers.length && young.slashCommands.length === names && young.model === null && thrown === null && empty === null, 'the first message was sent and nothing answered yet: a page that attaches has what the start said; RED (the status thrown away with it): nothing; and none where there was no start', { young: young && Object.keys(young), thrown, empty });
  // THE SAME CARDS AT THE SAME PLACES when a list is made anew from the records
  const recs = [...turn(0), ...turn(1), ...turn(2, { claude_code_version: '9.9.9' }), ...turn(3, { claude_code_version: '9.9.9' }), ...turn(4)], told = live(recs), made = new MM.MessageManager('s-first'); made.convertHistory(recs.map((r) => JSON.parse(J(r))));
  const shape = (l) => J(l.map((m) => [m.role, m.role === 'system' ? 'first' : m.role === 'tool' ? m.toolCallId : (m.content[0] || {}).text]));
  ok(firsts(told).length === 3 && shape(told.list()) === shape(made.messages), 'a list made anew from the same records holds the same cards in the same places', { told: firsts(told).length, made: firsts(made.messages).length });
});

console.log('§3 WHAT A LONG CONVERSATION HOLDS OF IT');
await section(async () => {
  // three hundred turns, the frame of a real start of the program: names made up, their number and their length its own
  const TURNS = 300, recs = Array.from({ length: TURNS }, (_, i) => turn(i)).flat(), weigh = (l) => l.reduce((s, m) => s + HW.recordWeight(m), 0), K = (x) => `${Math.round(x / 1024)} K`;
  const CARDS = copy('a-card-each-turn', '      if (repeat) this._initSaidAgain(raw, frame, emit);\n', '      if (false) this._initSaidAgain(raw, frame, emit);\n');
  const of = (M) => { const w = live(recs, M), f = firsts(w); return { cards: w.list().length, chars: weigh(w.list()), firsts: f.length, firstChars: weigh(f), fed: w.mm.fedChars }; }, now = of(MM), was = of(CARDS);
  console.log(`  · ${TURNS} turns told live: ${was.cards} cards, ${K(was.chars)} characters before, ${was.firsts} of them the first record (${K(was.firstChars)}); now ${now.cards} cards, ${K(now.chars)}, ${now.firsts} of them (${K(now.firstChars)}). Fed to the list: ${K(was.fed)}, now ${K(now.fed)}`);
  ok(now.firsts === 1 && was.firsts === TURNS && was.cards - now.cards === TURNS - 1 && was.chars - now.chars > 0.99 * (was.firstChars - now.firstChars) && now.chars < was.chars / 2, 'of three hundred one is left; the rest of the list is the same', { now, was });
  // THE LIST's WEIGHT BY WHAT IT WAS FED (the budget by which whole histories are let go) counts none that left nothing in it
  const fedOf = (M, k) => { const w = live(Array.from({ length: k }, (_, i) => first(i)), M); return w.mm.fedChars; }, kept = copy('still-fed', '    this._notHeld(raw);\n', '');
  ok(fedOf(MM, 1) > 500 && fedOf(MM, 40) === fedOf(MM, 1), 'what the list was fed grows by none that made no card', [fedOf(MM, 1), fedOf(MM, 40)]);
  ok(fedOf(kept, 40) > 30 * fedOf(kept, 1), 'RED (not taken off): forty times the one', [fedOf(kept, 1), fedOf(kept, 40)]);
  // …nor the later records of a kind this release does not know, whose cards hold none of their text: Claude Code's, Codex's
  const MANY = 'x'.repeat(1000), strange = (h, i, kind = 'lamp_lit') => (h === 'claude' ? { type: 'system', subtype: kind, uuid: id(), words: MANY } : { type: kind, words: MANY }), OFF = '    if (!first) this._notHeld(raw);', CMJS = 'src/codex-message-manager.js';
  const lamp = (h, k, M) => { const mm = M ? new M('s-first') : mod('src/normalizers.js').createMessageManager(h, 's-first'); for (let i = 0; i < k; i++) mm.processLive(strange(h, i)); return [mm.fedChars, mm.messages.length]; };
  const l = { claude: [lamp('claude', 1), lamp('claude', 40)], codex: [lamp('codex', 1), lamp('codex', 40)] }, held = [lamp('claude', 40, copy('unknown-still-fed', OFF, '    if (false) this._notHeld(raw);').MessageManager), lamp('codex', 40, MC.load(CMJS, anchored(read(CMJS), OFF, '    if (false) this._notHeld(raw);', 'codex unknown still fed'), 'codex-unknown-still-fed').CodexMessageManager)];
  ok(Object.values(l).every(([one, forty]) => one[0] >= 1000 && forty[0] === one[0] && forty[1] === 40), 'forty records of one unknown kind: forty cards, and the list weighs what the first one said', l);
  ok(held.every(([f]) => f >= 40000), 'RED (not taken off, either twin): forty times the one', held);
  // past the fifty kinds that are counted no card keeps a text, and none weighs
  const kinds = live(Array.from({ length: 53 }, (_, i) => strange('claude', i, `lamp_${i}`))), texts53 = kinds.list().filter((m) => m.content[0].record).length;
  ok(kinds.list().length === 53 && texts53 === 50 && kinds.mm.fedChars < 51 * 1100, 'fifty-three kinds nobody knows: fifty-three cards, a text on the first fifty', { cards: kinds.list().length, texts53, fed: kinds.mm.fedChars });
  // a page of history is converted without a count, and nothing is taken off it
  const page = new MM.MessageManager('s-first'); page.convertHistory([first(0), first(1), first(2)].map((r) => JSON.parse(J(r)))); ok(page.fedChars === 0 && firsts(page.messages).length === 1, 'a page converted by itself counts none, and stays at nought', page.fedChars);
});

console.log('§4 THE PAGES HEAR THE MODE AND THE MODEL');
await section(async () => {
  const CSJ = 'src/server/stdout/claude-stream-json.js';
  /** the hub's reader of the program's output over a stand-in pty: what goes out to the pages, in its order, the record's own ops among them */
  const hears = (recs, Reader = mod(CSJ)) => {
    const SID = 's-pages', sess = { id: SID, backend: 'claude', sockName: 'sock-pages', _spawnModel: 'claude-a', clients: new Set() }, out = [], pty = { cb: null, onData(cb) { this.cb = cb; }, onExit() { } };
    sess._normalizer = mod('src/normalizers.js').createMessageManager('claude', SID);
    const engine = new Proxy({ noteServedModel() { }, servedDefinesModel: () => false, rerouteAnnouncedBy: () => false, recordIsLate: () => false, modelsMatch: (x, y) => x === y }, { get: (t, k) => (k in t ? t[k] : () => undefined) });
    sess._normalizer.onOp((op) => { if (op.op === 'create') out.push(`card ${firsts([op.message]).length ? 'first' : op.message.role}`); });
    Reader.create({ activeSessions: new Map([[SID, sess]]), engine, CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: '/nonexistent', checkClaudeGoalStatus() { }, noteModelSeen() { }, sbSeenFirst: () => true, hosts: null, usageHistory: { _cost: () => 0, ingestRemoteEvents() { } }, pagesRef: null })
      .attach(sess, SID, pty, { feedLive(s, m) { s._normalizer.processLive(m); }, broadcastActiveSessions() { }, readSessionMeta: () => null, writeSessionMeta() { }, updateSessionTodos() { }, applyTaskToolUpdate() { }, emitTaskListTodos() { },
        broadcastToSession: (_s, _i, f) => { if (f.type === 'permission-mode-ack') out.push(`mode ${f.ok} ${f.mode}${Object.keys(f).filter((k) => !['type', 'sessionId', 'ok', 'mode'].includes(k)).map((k) => ` +${k}`).join('')}`); if (f.op === 'meta' && f.subtype === 'model-facts') out.push(`model ${f.data.model || 'not named'}`); } });
    for (const r of recs) pty.cb(J(r) + '\n');
    return out;
  };
  const told = hears([first(0, { model: 'claude-a[1m]', permissionMode: 'default' }), first(1, { model: 'claude-b', permissionMode: 'plan' })]);
  ok(J(told) === J(['card first', 'mode true default', 'model claude-a', 'mode true plan', 'model claude-b']), 'the first with its card, the second without: behind either the pages hear the mode as a press\'s yes and the model by its name', told);
  const helpers = hears([first(0, { model: 'claude-a', permissionMode: 'default' }), first(1, { model: 'claude-c', permissionMode: 'plan', parent_tool_use_id: 'toolu_x' }), first(2, { model: 'claude-c', permissionMode: 'plan', isSidechain: true })]), theirs = (l) => l.filter((x) => x.includes('plan') || x.includes('claude-c')).length;
  ok(helpers.length === 3 && theirs(helpers) === 0, 'a helper\'s says neither of the conversation, whichever way it is marked', helpers);
  const LOOSE = MC.load(CSJ, anchored(read(CSJ), '} else if ((msg.parent_tool_use_id || msg.isSidechain) && !CONTROL_RECORD_TYPES.has(msg.type)) {', '} else if (msg.parent_tool_use_id && !CONTROL_RECORD_TYPES.has(msg.type)) {', 'a side record let through'), 'side-let-through');
  const loose = hears([first(0, { model: 'claude-a', permissionMode: 'default' }), first(2, { model: 'claude-c', permissionMode: 'plan', isSidechain: true })], LOOSE); ok(theirs(loose) === 2, 'RED (a helper\'s record taken for the conversation\'s): the pages are told its mode and its model', loose);
  const bare = hears([first(0, { model: undefined, permissionMode: undefined })]); ok(!bare.some((x) => x.startsWith('mode ')) && !bare.some((x) => x.startsWith('model')), 'one that names neither: nothing is said', bare);
  const MUTE = MC.load(CSJ, anchored(read(CSJ), "            if (typeof msg.permissionMode === 'string' && msg.permissionMode) broadcastToSession(", "            if (false) broadcastToSession(", 'the mode said by the card alone'), 'mode-unsaid');
  const unsaid = hears([first(0, { permissionMode: 'default' }), first(1, { permissionMode: 'plan' })], MUTE); ok(!unsaid.some((x) => x.startsWith('mode ')), 'RED (left to the card): a turn that began in another mode is said to no page', unsaid);
  const NAMELESS = MC.load(CSJ, anchored(read(CSJ), 'broadcastToSession, { init: msg.model });', 'broadcastToSession, {});', 'the model by the card alone'), 'model-unsaid'), noName = hears([first(0, { model: 'claude-a' }), first(1, { model: 'claude-b' })], NAMELESS);
  ok(noName.filter((x) => x === 'model not named').length === 2 && !noName.some((x) => x === 'model claude-b'), 'RED (the facts without it): a turn that began on another model names it to no page', noName);
});

console.log('§5 THE COUNT');
await section(async () => {
  const count = (M, recs) => { const w = live(recs, M); return [w.mm.initsHeard, w.mm.initsCarded]; }, TURNS = 7, same = Array.from({ length: TURNS }, (_, i) => first(i));
  ok(J(count(MM, same)) === '[7,1]' && J(count(MM, [...same, first(8, { output_style: 'harbour' })])) === '[8,2]' && J(count(MM, [])) === '[0,0]', 'how many were heard and how many made a card', count(MM, same));
  // a field that is new each time, taken into the comparison: every one a card again, and the count is where it shows
  const TOMORROW = copy('a-moving-field', "  if (raw.output_style != null) out.outputStyle = ", "  if (raw.written_at != null) out.saidAt = raw.written_at;\n  if (raw.output_style != null) out.outputStyle = ");
  ok(J(count(TOMORROW, same)) === '[7,7]', 'RED (a field that moves each turn is compared): seven heard, seven cards', count(TOMORROW, same));
  const row = (heard, carded) => HC.linesOf(HC.rowOf({ ...HC.rowOf({ at: 1, count: 1, by: [], noHome: [], unplaced: [], unasked: [], lost: [], marks: [] }), firsts: { heard, carded } }), 1)[0];
  ok(row(7, 1).includes('; the program\'s first record heard 7 times, 1 card made of it;') && !row(0, 0).includes('first record'), 'the hour\'s line of the memory census says both, and nothing where none was heard', [row(7, 1), row(0, 0)]);
});
report();
