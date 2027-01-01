#!/usr/bin/env node
// A CALL THAT ENDED WITHOUT A RESULT OF ITS OWN IS NO ERROR (row B-1b6a). Claude Code writes a sentence of its own as the result of a call that
// was skipped, cut off, or whose outcome it does not know; every one of them is `is_error`. The card drew each as an open red «Error», and the
// line of a request whose outcome is not known said that VibeSpace does not recognise the result, although src/permission-outcome.js knows it.
//   ① THE NAMES: every row whose outcome is `cancelled` or `unknown` has one (ROW_ENDS), no other row has; «not-run» stands exactly on the
//      sentences that say so themselves; every name has words, and those words are in the Chinese and the Japanese list
//   ② THE CARD, live and read again, by the real normalizer and the real renderer: the words in the card's own line, grey, the program's
//      sentence folded behind it. A tool's own failure, a refusal, a sentence on no row and an output that quotes one of them stay red
//   ③ a helper's (Agent) card the same way; one that was refused stays an error, one whose request was taken back did not run
//   ④ THE LINE OF A REQUEST: the main card's and the helper's say why, in either order of request and result, and the words go out in the same
//      edit as the state; an unknown sentence as before
//   ⑤ THE HEAD AND THE LINE UNDER IT never differ: every named sentence, with the request taken back, let go by a rule, or allowed late, whichever
//      record came first, live and read again; and news of the request alone draws the head again (the page's own edit handler)
//   ⑥ A RESTART: the store keeps enough of a helper's result for the table to know it — a stopped call is no refusal
//   ⑦ THE ONE QUESTION: the card for a person (SendUserMessage, SendUserFile), the copied text and the run bar's count ask it; no reader of
//      the chat's files compares the bare error mark for itself
//   ⑧ A REFUSAL READ FROM THE FILE (row B-e711): where the result itself carries the answer, the card says «Denied» with no request on it; the
//      bare refusal, which a Stop leaves as well, does not, and beside a request the line under the card says it
// RED CONTROLS: ① to ⑤ and ⑧ again on a copy of the product with one edit each; ⑥ on the bound that stood before.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const MANAGER = 'src/message-manager.js', HELPER = 'src/helper-ask.js', TABLE = 'src/permission-outcome.js';
const PO = require(path.join(REPO, TABLE)), H = require(path.join(REPO, HELPER)), UC = require(path.join(REPO, 'src/user-channel.js'));
const { MessageManager } = require(path.join(REPO, MANAGER)), { SessionMessages } = require(path.join(REPO, 'src/session-store.js'));
const M = mutantCopies('call-ends', REPO);

// the real renderer in node (as test-helper-ask draws it); the build's stamp is a generated file
const STAMP = path.join(REPO, 'src/lib/build-version.js');
if (!fs.existsSync(STAMP)) fs.writeFileSync(STAMP, "// GENERATED at build (gitignored) — stand-in written by test-call-ends\nexport const BUILD_VERSION = 'test';\n");
const { ChatRenderers } = await import(pathToFileURL(path.join(REPO, 'src/lib/chat-renderers.js')).href);
const page = new ChatRenderers({ ws: null, sessionId: 'ends', app: null, messageList: { addEventListener() {} }, getSessionCtx: () => ({ cwd: '/w', host: null }) });
const drawn = (m) => page.renderToolResult(m.content[0], m);

const rowOf = (id) => PO.PERMISSION_OUTCOME_ROWS.find((r) => r.id === id);
const NAMED = PO.PERMISSION_OUTCOME_ROWS.filter((r) => r.outcome === 'cancelled' || r.outcome === 'unknown');
const EXTRA = ['stopped', 'process-ended', 'sub-ended'];   // the ends callEndOf reads off the block's other marks
const FAILURE = 'Exit code 2\nmake: *** No rule to make target', NEW_SENTENCE = '[Tool call set aside: a reason no table of ours has ever read.]';

// ── the records of one call ──
const use = (id, name = 'Bash', input = { command: 'make' }) => ({ type: 'assistant', message: { id: 'm-' + id, role: 'assistant', content: [{ type: 'tool_use', id, name, input }] }, uuid: 'u-' + id });
const res = (id, text) => ({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: text, is_error: true }] }, uuid: 'r-' + id });
const answer = (id, behavior) => ({ type: 'control_response', response: { subtype: 'success', request_id: 'req-' + id, response: { behavior } } });
const takenBack = (id, more = {}) => ({ type: 'control_cancel_request', request_id: 'req-' + id, tool_use_id: id, ...more });
const ask = (id, more = {}) => ({ type: 'control_request', request_id: 'req-' + id, request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: 'make' }, tool_use_id: id, ...more } });
let n = 0;
const live = (records, MM = MessageManager) => { const mm = new MM('ends-live-' + (++n)); for (const r of records) mm.processLive(structuredClone(r)); return mm; };
const readAgain = (records, MM = MessageManager) => { const mm = new MM('ends-again-' + (++n)); mm.convertHistory(structuredClone(records)); return mm; };
const cardOf = (mm, id) => mm.messages.find((m) => m.content && m.content[0] && m.content[0].toolCallId === id);
const grey = (html, icon, words) => html.includes(`<details class="chat-diff"><summary class="chat-diff-summary chat-agent-stopped">${icon} ${words}</summary><pre class="chat-tool-stopped-text">`) && !html.includes('chat-tool-error');
const red = (html) => html.includes('<details class="chat-diff" open><summary class="chat-diff-summary chat-tool-error-label">\u2717 Error</summary><pre class="chat-tool-error-text">') && !html.includes('chat-agent-stopped');

console.log('① the names');
{
  const unnamed = (table) => NAMED.filter((r) => !table.ROW_ENDS[r.id]).map((r) => r.id);
  const strays = Object.keys(PO.ROW_ENDS).filter((id) => !NAMED.some((r) => r.id === id));
  ok(NAMED.length > 0 && unnamed(PO).length === 0 && strays.length === 0, `every row whose outcome is cancelled or unknown (${NAMED.length}) has a name for its end, and nothing else has`, { unnamed: unnamed(PO), strays });
  const saysNotRun = (r) => /did not run|has not run|before this call ran|^\[Tool call not (?:run|made):/.test(r.text);
  const wrong = (table) => NAMED.filter((r) => saysNotRun(r) !== (table.ROW_ENDS[r.id] === 'not-run')).map((r) => r.id);
  ok(wrong(PO).length === 0, '«not-run» stands exactly on the rows whose sentence says itself that the call did not run', wrong(PO));
  const claims = M.load(TABLE, anchored(read(TABLE), "Ud: 'cut-off'", "Ud: 'not-run'", 'a claim'), 'claims-more');
  ok(wrong(claims).join() === 'Ud', 'RED: a copy that says «not run» of a sentence that does not is named by its row', wrong(claims));
  const names = [...PO.CALL_ENDS, ...EXTRA], words = names.map((w) => H.callEndWords(w));
  ok(words.every((w) => !!w && w.text.length > 0 && ['✗', '?'].includes(w.icon)) && new Set(words.map((w) => w && w.text)).size === names.length, `each of the ${names.length} names has words of its own`, words);
  ok(H.callEndWords('denied') === null && H.callEndWords(undefined) === null && H.callEndWords('some-later-name') === null, '…and a name nobody knows has none (its card stays as it was)');
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js'), keys = [...words.map((w) => w.text), 'call::Not run', 'Already ended. Nothing was sent.'];
  const missing = keys.filter((k) => ![zh, ja].every((d) => d.includes('\n  ' + JSON.stringify(k) + ': ')));
  ok(missing.length === 0, 'every one of the words has its Chinese and its Japanese', missing);
}

console.log('② the card of the call, live and read again');
{
  const verdicts = (MM) => NAMED.map((r) => {
    const id = 'toolu_' + r.id, why = PO.ROW_ENDS[r.id], w = H.callEndWords(why), records = [use(id), res(id, r.text)];
    const cards = [live(records, MM), readAgain(records, MM)].map((mm) => cardOf(mm, id));
    return { id: r.id, ok: cards.every((m) => !!m && m.content[0].endedWhy === why && grey(drawn(m), w.icon, w.text) && H.isCallError(m) === false), red: cards.every((m) => !!m && red(drawn(m)) && H.isCallError(m) === true) };
  });
  const now = verdicts(MessageManager);
  ok(now.every((v) => v.ok), `all ${NAMED.length}: how it ended stands in the card's own line, grey, the program's words folded behind it, and it counts as no error`, now.filter((v) => !v.ok).map((v) => v.id));
  const before = M.load(MANAGER, anchored(read(MANAGER), '        ...endMark(resultText, tr.is_error), //', '        //', 'the mark'), 'no-mark').MessageManager;
  const then = verdicts(before);
  ok(then.every((v) => v.red), 'RED: on a copy whose blocks carry no name each of them is an open red «Error» and is counted', then.filter((v) => !v.red).map((v) => v.id));
  const stays = [['a tool\'s own failure', FAILURE], ['a refusal', rowOf('ww').text], ['a sentence on no row', NEW_SENTENCE]].map(([name, text], i) => { const m = cardOf(live([use('toolu_s' + i), res('toolu_s' + i, text)]), 'toolu_s' + i); return { name, ok: red(drawn(m)) && H.isCallError(m) === true && m.content[0].endedWhy === undefined }; });
  ok(stays.every((x) => x.ok), 'a tool\'s own failure, a refusal and a sentence on no row stay an open red «Error», and count', stays);
  const says = rowOf('message_first').text, quoted = 'Exit code 1\n+  row(\'message_first\', \'' + says + '\'),', wide = M.load(TABLE, anchored(read(TABLE), "row('message_first', 'cancelled', 'wrapped',", "row('message_first', 'cancelled', 'contains',", 'anywhere'), 'anywhere');
  const q = cardOf(live([use('toolu_quote'), res('toolu_quote', quoted)]), 'toolu_quote');
  ok(red(drawn(q)) && H.isCallError(q) === true && PO.callEndWhy('<tool_use_error>' + says + '</tool_use_error>') === 'not-run' && PO.callEndWhy(says) === 'not-run', 'a failed call whose output QUOTES such a sentence (a diff of our own table) is a failure; the sentence itself is known bare and in the program\'s wrapper');
  ok(wide.callEndWhy(quoted) === 'not-run', 'RED: a table that finds the sentence anywhere in the text calls that failure «Not run»');
  const cut = cardOf(live([use('toolu_m9'), res('toolu_m9', rowOf('m9t').text)]), 'toolu_m9'), good = { toolStatus: 'ok', content: [{ type: 'tool_result', status: 'ok', output: 'done' }] };
  ok(grey(drawn(cut), '✗', H.callEndWords('stopped').text) && H.isCallError(cut) === false && H.isCallError(good) === false && H.callEndOf(good.content[0]) === null, 'a call stopped while it ran keeps its words and is no error either; a good result has no such end');
  const away = new MessageManager('ends-far'), said = []; away._farResults = true; away._emit = (op) => said.push(op); away.processLive(res('toolu_older', rowOf('ett').text));
  const far = said.map((o) => o.fields && o.fields.farResult).find(Boolean);
  ok(!!far && far.toolCallId === 'toolu_older' && far.endedWhy === 'no-result', 'a result whose call is on an older page takes the name along', said);
  ok(H.isCallError({ toolStatus: 'error', content: [{ type: 'tool_call', toolName: 'Bash' }] }) === true && H.isCallError(null) === false && H.isCallError({ toolStatus: 'error' }) === true, 'a call the turn left without any result counts as before');
}

console.log('③ a helper\'s own card');
{
  const agent = (rowId, text = rowOf(rowId).text) => { const id = 'toolu_a_' + rowId; return cardOf(live([use(id, 'Agent', { description: 'Survey', prompt: 'x' }), res(id, text)]), id); };
  const skipped = agent('system_ended_before'), unknown = agent('ett'), running = agent('system_ended_running'), stop = agent('Ud'), refused = agent('ww'), failed = agent('none', 'Agent type not found');
  ok(grey(drawn(skipped), '✗', 'Not run') && grey(drawn(unknown), '?', H.callEndWords('no-result').text) && grey(drawn(running), '✗', H.callEndWords('stopped').text), 'skipped, no result, stopped by the system while it ran: each in its words, never a red «Error»', [skipped, unknown, running].map((m) => drawn(m).slice(-260)));
  const plain = '<div class="chat-diff-summary chat-agent-stopped">\u2717 Stopped before it finished</div>';
  ok(drawn(stop).includes(plain) && drawn(refused).includes(plain) && H.isCallError(stop) === false && H.isCallError(refused) === false, 'a person\'s Stop on a helper reads as it did, and the count goes by the same words');
  ok(red(drawn(failed)) && H.isCallError(failed) === true, 'a helper that failed is an error');
  // the same canned sentence, and a request on the card that tells which it was
  const asked = (between) => { const id = 'toolu_a_asked'; return cardOf(live([use(id, 'Agent', { description: 'Survey', prompt: 'x' }), ask(id, { tool_name: 'Agent' }), ...between(id), res(id, rowOf('ww').text)]), id); };
  const no = asked((id) => [answer(id, 'deny')]), yes = asked((id) => [answer(id, 'allow')]), back = asked((id) => [takenBack(id)]);
  ok(no.permission.resolved === 'denied' && red(drawn(no)) && H.isCallError(no) === true, 'a helper the person REFUSED never worked: an error like any refused call, over «Denied»', no.permission);
  ok(drawn(yes).includes(plain) && H.isCallError(yes) === false, 'allowed, then stopped: it stopped before it finished');
  ok(drawn(back).includes('\u2717 Not run') && H.isCallError(back) === false, 'its request taken back by a Stop: it did not run');
  const blind = M.load(HELPER, anchored(read(HELPER), "if (agent && canned && p.resolved !== 'denied')", 'if (agent && canned)', 'the refusal'), 'blind-to-the-refusal');
  ok(blind.isCallError(no) === false, 'RED: a copy that does not look at the answer says of the refused one that it stopped before it finished');
}

console.log('④ the line of a request');
{
  const OPEN = NAMED.filter((r) => r.outcome === 'unknown'), GENERIC = 'Ended — reason unknown (the CLI wrote a result VibeSpace does not recognise)';
  const main = OPEN.flatMap((r) => { const id = 'toolu_q_' + r.id; return [live([use(id), ask(id), res(id, r.text)]), readAgain([use(id), res(id, r.text), ask(id)])].map((mm) => { const p = cardOf(mm, id).permission; return { id: r.id, resolved: p.resolved, text: H.mainAskSettledWords(p.resolved, undefined, p).text, want: H.callEndWords(PO.ROW_ENDS[r.id]).text }; }); });
  ok(main.length === 2 * OPEN.length && main.every((x) => x.resolved === 'unknown' && x.text === x.want && x.text !== GENERIC), `the main card: the ${OPEN.length} sentences whose outcome is not known each say why, whichever came first, request or result`, main.filter((x) => x.text !== x.want));
  const helper = (text, isError = true, MM = MessageManager, sent = null) => {
    const mm = live([use('toolu_h0', 'Agent', { description: 'Survey', prompt: 'x' }), { type: 'system', subtype: 'task_started', task_id: 'a00000000000000e1', tool_use_id: 'toolu_h0', description: 'Survey', subagent_type: 'general-purpose', is_backgrounded: true, task_type: 'local_agent', uuid: 'u-h0s', session_id: 'conv' }, ask('toolu_h1', { agent_id: 'a00000000000000e1' })], MM);
    if (sent) mm._emit = (op) => sent.push(structuredClone(op));   // as the wire has it at that moment
    mm.noteHelperResult('toolu_h1', text, isError, true);
    return cardOf(mm, 'toolu_h0').helperAsks[0];
  };
  const theirs = OPEN.map((r) => { const a = helper(r.text); return { id: r.id, state: a.resolved, text: H.helperAskSettledWords(a.resolved, undefined, a).text, want: H.callEndWords(PO.ROW_ENDS[r.id]).text }; });
  ok(theirs.every((x) => x.state === 'unknown' && x.text === x.want), 'a helper\'s request on its card: the same words', theirs.filter((x) => x.text !== x.want));
  const onWire = (MM) => OPEN.map((r) => { const sent = []; helper(r.text, true, MM, sent); const rows = sent.filter((o) => o.op === 'edit' && o.fields.helperAsks).map((o) => o.fields.helperAsks[0]); return { id: r.id, n: rows.length, ok: rows.length > 0 && rows.every((a) => a.resolved === 'unknown' && H.helperAskSettledWords('unknown', undefined, a).text === H.callEndWords(PO.ROW_ENDS[r.id]).text) }; });
  ok(onWire(MessageManager).every((x) => x.ok), '…and the edit that tells an open page of the state carries them', onWire(MessageManager));
  const late = M.load(MANAGER, anchored(read(MANAGER), "      if (marks && isUnknownOutcome(next.state)) Object.assign(hit.ask, marks);\n", '', 'the marks'), 'marks-after').MessageManager;
  ok(onWire(late).every((x) => x.n > 0 && !x.ok), 'RED: a copy that sends the state without them leaves the page at «reason unknown»', onWire(late));
  const id = 'toolu_new', p = cardOf(live([use(id), ask(id), res(id, NEW_SENTENCE)]), id).permission, a = helper(NEW_SENTENCE);
  ok(H.mainAskSettledWords(p.resolved, undefined, p).text === GENERIC && H.helperAskSettledWords(a.resolved, undefined, a).text === GENERIC, 'a sentence on no row says so on both, as before');
  const v = H.answerVerdict('unknown');
  ok(v.write === false && v.words === 'Already ended. Nothing was sent.', 'a press on such a request writes nothing and claims no reason', v);

  console.log('⑤ the head and the line under it');
  const cutId = 'toolu_cut', asked = cardOf(live([use(cutId), ask(cutId), res(cutId, rowOf('Ud').text)]), cutId), unasked = cardOf(live([use(cutId), res(cutId, rowOf('Ud').text)]), cutId);
  const why = (m, h = H) => h.callEndOf(m.content[0], m.permission).why;
  ok(asked.permission.resolved === 'cancelled' && why(asked) === 'not-run' && why(unasked) === 'cut-off', 'cut off while its question stood open: «Not run»; never asked: only that it did not finish', { asked: why(asked), unasked: why(unasked) });
  const NOT = 'Not run', own = (w) => H.callEndWords(w).text, lateOf = (p) => (H.lateAllowWords(p.late) || { text: 'no word of a late Allow' }).text, rule = (c) => takenBack(c, { answered: 'rule' }), road = (c) => takenBack(c, { takes_late_allow: true });
  // each order of the records of one call → what its head has to say, by the name of its sentence
  const ORDERS = {
    'the request, the result': [(c, r) => [use(c), ask(c), r], (w) => (w === 'cut-off' ? NOT : own(w))],
    'taken back, then the result': [(c, r) => [use(c), ask(c), takenBack(c), r], () => NOT],
    'the result, then taken back': [(c, r) => [use(c), ask(c), r, takenBack(c)], () => NOT],
    'let go by a rule, then the result': [(c, r) => [use(c), ask(c), rule(c), r], own],
    'the result, then let go by a rule': [(c, r) => [use(c), ask(c), r, rule(c)], own],
    'the result before the request, then let go': [(c, r) => [use(c), r, ask(c), rule(c)], own],
    'allowed, then the result': [(c, r) => [use(c), ask(c), answer(c, 'allow'), r], own],
    'taken back, allowed late, then the result': [(c, r) => [use(c), ask(c), road(c), answer(c, 'allow'), r], (w, p) => lateOf(p)],
    'allowed as it was taken back, then the result': [(c, r) => [use(c), ask(c), answer(c, 'allow'), road(c), r], (w, p) => lateOf(p)],
  };
  // the line as the card writes it; «Allowed» says who let it go and nothing of the end, so there the head alone is judged
  const lineOf = (p, h) => (p.late && h.lateAllowWords(p.late)) || h.mainAskSettledWords(p.resolved, undefined, p);
  const pairs = (h = H, MM = MessageManager) => Object.entries(ORDERS).flatMap(([order, [records, want]]) => NAMED.flatMap((r) => { const c = 'toolu_o_' + r.id; return [live, readAgain].map((how) => {
    const m = cardOf(how(records(c, res(c, r.text)), MM), c), p = m.permission, head = (h.callEndOf(m.content[0], p) || { text: null }).text, line = lineOf(p, h).text, plainly = !p.late && p.resolved === 'allowed';
    return { order, id: r.id, head, line, ok: head === want(PO.ROW_ENDS[r.id], p) && (plainly || (head === NOT ? line.startsWith(NOT) : line === head)) };
  }); }));
  const bad = (all) => all.filter((x) => !x.ok), now = pairs(), orders = (all) => [...new Set(bad(all).map((x) => x.order))].join(' · ');
  ok(now.length === 2 * NAMED.length * Object.keys(ORDERS).length && bad(now).length === 0, `${Object.keys(ORDERS).length} orders of request, answer and result by ${NAMED.length} sentences, live and read again: the head says what is known, the line under it the same`, bad(now).slice(0, 6));
  // a call allowed late that RAN and was stopped then: its sentence begins with the canned refusal, and the line says «it ran»
  const ranId = 'toolu_ran', ranLate = [live, readAgain].map((how) => cardOf(how([use(ranId), ask(ranId), road(ranId), answer(ranId, 'allow'), res(ranId, rowOf('m9t').text)]), ranId));
  ok(ranLate.every((m) => m.permission.late.state === 'ran' && why(m) === 'stopped' && lineOf(m.permission, H).text === H.lateAllowWords({ state: 'ran' }).text), 'allowed late, it ran and was stopped: the head says that it was stopped while it ran, the line that it ran', ranLate.map((m) => [m.permission.late, why(m)]));
  const helperCopy = (from, to, tag) => M.load(HELPER, anchored(read(HELPER), from, to, tag), tag);
  const blind = pairs(helperCopy("if (p.resolved === 'cancelled' && !letGo(p))", 'if (false)', 'blind-to-the-question')), onlyCut = pairs(helperCopy("if (p.resolved === 'cancelled' && !letGo(p))", "if (why === 'cut-off' && p.resolved === 'cancelled' && !letGo(p))", 'the-cut-off-alone'));
  ok(orders(blind) === 'the request, the result · taken back, then the result · the result, then taken back' && orders(onlyCut) === 'taken back, then the result · the result, then taken back', 'RED: a copy that does not look at the request, and one that looks for the cut-off sentences alone, are named by their orders', { blind: orders(blind), onlyCut: orders(onlyCut) });
  const byName = pairs(helperCopy('(!!p.letBy || p.letRun === true)', '(!!p.letBy)', 'the-name-alone')), noWhy = pairs(H, M.load(MANAGER, anchored(read(MANAGER), "Object.assign(existing.permission, { resolved: 'cancelled' }, endMark(resultText, tr.is_error));", "existing.permission.resolved = 'cancelled';", 'the line'), 'no-why-on-the-line').MessageManager);
  ok(orders(byName) === 'the result, then let go by a rule · the result before the request, then let go' && orders(noWhy) === 'let go by a rule, then the result', 'RED: let go is read from who did it alone; the request is not told why', { byName: orders(byName), noWhy: orders(noWhy) });
  ok(ranLate.every((m) => why(m, helperCopy('if ((why || canned) && !ran) {', 'if (why || canned) {', 'the-correction')) !== 'stopped'), 'RED: a copy that asks the request first there forgets that it was stopped');
  const lateBlind = pairs(helperCopy('    if (p.late) return ', '    if (false) return ', 'the-late-allow'));
  ok(orders(lateBlind) === 'taken back, allowed late, then the result · allowed as it was taken back, then the result', 'RED: a copy blind to a late Allow', orders(lateBlind));

  // the page's own edit handler by its own text: news of the request alone, over a card that ended
  const VIEW = read('src/lib/chat-view.js'), WHOLE = "el && !fields.status && msg.role === 'tool' && msg.toolStatus === 'error' ? this._renderers.renderToolMsg(msg) : null;", { POINT_FIELDS } = require(path.join(REPO, 'src/rewind-door.js'));
  const editOf = (src) => { const a = src.indexOf('  _onEditMessage(id, fields) {'), b = src.lastIndexOf('\n  /**', src.indexOf('  _setWorkflowVerdict(', a)); if (a < 0 || b < a) throw new Error('no edit handler in the page'); return new Function('POINT_FIELDS', 'ChatRenderers', `return ({ ${src.slice(a, b).trim()} });`)(POINT_FIELDS, {})._onEditMessage; };
  const told = (edit, card, fields) => { const m = structuredClone(card), acts = []; const view = { _messages: [m], _elements: new Map([[m.id, {}]]), _pinned: false, _syncReviewAvailability() { }, _updateRuns() { }, _swapMessageEl: (_, el) => acts.push(el.head), _renderers: { renderToolMsg: (x) => ({ head: H.callEndOf(x.content[0], x.permission).text }), renderPermissionOverlay: () => acts.push('the line') }, _onEditMessage: edit }; view._onEditMessage(m.id, fields); return acts.join(); };
  const running = cardOf(live([use('toolu_w'), ask('toolu_w')]), 'toolu_w'), gone = { permission: { requestId: 'req-x', toolName: 'Bash', input: {}, resolved: 'cancelled' } };
  const today = editOf(VIEW), before = editOf(anchored(VIEW, WHOLE, 'null;', 'the line alone'));
  ok(told(today, unasked, gone) === NOT && told(today, running, gone) === 'the line', 'the request of a card that ended is taken back: the whole card is drawn again, its head too; a card with no result has its line alone patched', { ended: told(today, unasked, gone), running: told(today, running, gone) });
  ok(told(before, unasked, gone) === 'the line', 'RED: with the line alone patched, the head keeps the words of before');

  console.log('⑥ a restart');
  const kept = (text) => { const store = {}; SessionMessages.prototype._noteHelperResult.call(store, res('toolu_h1', text)); return store._helperResults[0]; };
  const longest = [...PO.PERMISSION_OUTCOME_ROWS].sort((x, y) => y.text.length - x.text.length)[0], back = kept(longest.text);
  ok(longest.outcome === 'stopped' && longest.text.length > 400 && back.text === longest.text && helper(back.text, back.isError).resolved === 'allowed', 'the store hands back the longest sentence whole: a helper\'s call that was allowed and stopped while it ran is no refusal after a restart', { kept: back.text.length, of: longest.text.length });
  ok(helper(longest.text.slice(0, 400)).resolved === 'denied', 'RED: cut at 400 characters, as before, the same call reads «Denied»');
  ok(kept('x'.repeat(5000)).text.length === PO.OUTCOME_TEXT_MAX && PO.OUTCOME_TEXT_MAX < 1200, 'a tool\'s long output is still cut', PO.OUTCOME_TEXT_MAX);
}

console.log('⑦ the one question');
{
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), t = (s, p) => String(s).replace(/\{(\w+)\}/g, (_, k) => (p && p[k] != null ? p[k] : ''));
  const block = (toolName, input, text) => cardOf(live([use('toolu_p', toolName, input), res('toolu_p', text)]), 'toolu_p').content[0];
  const forYou = (toolName, input, text) => { const b = block(toolName, input, text), rec = UC.userChannelRecord({ ...b, toolStatus: 'error' }), card = rec.kind === 'message' ? UC.userMessageCardHtml : UC.userFileCardHtml; return card(rec, { esc, t, ended: H.callEndOf(b), note: 'NOTE' }); };
  const cards = (text) => [forYou('SendUserMessage', { message: 'The build is done' }, text), forYou('SendUserFile', { files: ['/w/report.md'] }, text)];
  const skipped = cards(rowOf('system_ended_before').text), broken = cards(FAILURE);
  ok(skipped.every((h) => h.includes('<div class="chat-diff-summary chat-agent-stopped">✗ Not run</div>') && !h.includes('chat-userchan-error') && !h.includes('chat-userchan-failed') && !h.includes('NOTE')), 'a message or a file for the person whose call was skipped: how it ended, not a failure, and nothing that takes it for delivered', skipped);
  ok(broken.every((h) => h.includes('chat-userchan-error') && h.includes('chat-userchan-failed')), 'one whose call failed says so as before', broken);
  const copied = (text) => page.extractMsgText(cardOf(live([use('toolu_c'), res('toolu_c', text)]), 'toolu_c')).split('\n')[0];
  ok(copied(rowOf('system_ended_before').text) === '[Bash] Not run' && copied(FAILURE) === '[Bash] error', 'the copied text of a card says the same', copied(rowOf('system_ended_before').text));
  // every place of the chat's own files that compares the bare mark, by its file: the mark beside the card (it asks callEnd), the machine call
  // (claude's «Exit code n» alone), the one question itself, the person's card (handed the end by its caller), and the page's edit handler, which
  // draws such a card whole when its request alone has news (⑤)
  const SITE = /toolStatus\s*===?\s*'error'/g, files = [...fs.readdirSync(path.join(REPO, 'src/lib')).filter((f) => /^chat-.*\.js$/.test(f)).map((f) => 'src/lib/' + f), HELPER, 'src/user-channel.js'];
  const sites = (text = read) => files.flatMap((f) => (text(f).match(SITE) || []).map(() => f)).sort().join(' ');
  const WANT = ['src/helper-ask.js', 'src/lib/chat-renderers.js', 'src/lib/chat-run-summary.js', 'src/lib/chat-view.js', 'src/user-channel.js'].join(' ');
  ok(sites() === WANT, 'no other reader of the chat compares the bare error mark for itself', sites());
  const VIEW = 'src/lib/chat-view.js', COUNT = 'members.filter((el, i) => isCallError(el._rawMsg) && !machineCards[i]).length', old = anchored(read(VIEW), COUNT, "members.filter((el, i) => el._rawMsg?.toolStatus === 'error' && !machineCards[i]).length", 'the count');
  ok(read(VIEW).includes('nErr = ' + COUNT) && sites((f) => (f === VIEW ? old : read(f))) !== WANT, '…the run bar\'s «n ✗» asks the one question; RED: with the count that stood before, the list names it');
}

console.log('⑧ a refusal, on a page that was read from the file');
{
  const { staleDenyText } = require(path.join(REPO, 'src/browser-stale.js'));
  const head = (html) => (/<details class="chat-diff" open><summary class="chat-diff-summary chat-tool-error-label">\u2717 ([^<]*)<\/summary><pre class="chat-tool-error-text">/.exec(html) || [])[1] || null;
  const both = (text, { name = 'Bash', MM = MessageManager, between = () => [] } = {}) => { const id = 'toolu_no', records = [use(id, name), ...between(id), res(id, text)]; return [live(records, MM), readAgain(records, MM)].map((mm) => cardOf(mm, id)); };
  const heads = (cards) => cards.map((m) => head(drawn(m))).join(' | '), twice = (w) => `${w} | ${w}`;
  const OURS = 'User denied this action', SAID = ['Dx', 'v6'].map((id) => rowOf(id).text + '\n' + OURS);
  const no = SAID.map((text) => both(text));
  ok(no.every((c) => heads(c) === twice('Denied') && c.every((m) => m.content[0].refused === true && H.isCallError(m) === true && drawn(m).includes(OURS))), 'a No that the result carries, the main agent\'s and a helper\'s: «Denied» over the program\'s words, and it counts as before', no.map(heads));
  const bare = ['ww', 'hL', 'm9t', 'rHn', 'p4n'].map((id) => ({ id, cards: both(rowOf(id).text) }));
  ok(bare.every((x) => x.cards.every((m) => m.content[0].refused === undefined && head(drawn(m)) !== 'Denied')) && heads(bare[0].cards) === twice('Error'), 'the bare refusal, which a Stop leaves too, a stopped call\'s and a deadline\'s do not claim that somebody said No', bare.map((x) => [x.id, heads(x.cards)]));
  const asked = both(SAID[0], { between: (id) => [ask(id), answer(id, 'deny')] }), waits = both(SAID[0], { between: (id) => [ask(id)] });
  ok([asked, waits].every((c) => c.every((m) => m.permission.resolved === 'denied') && heads(c) === twice('Error')), 'with the request on the card the line under it says «Denied», once', [heads(asked), heads(waits)]);
  const stale = ['takeover', 'handback'].map((moment) => heads(both(rowOf('Dx').text + '\n' + staleDenyText({ moment }))));
  ok(stale[0] === twice('Not run — you took over the browser, so this step went stale. The agent re-plans after you hand back.') && stale[1] === twice('Not run — it waited while you drove the browser and the page changed. The agent re-plans from the handback.'), 'a browser step that VibeSpace refused by itself says why, never that somebody denied it', stale);
  ok(heads(both(SAID[0], { name: 'AskUserQuestion' })) === twice('Not answered'), 'a question that nobody answered reads «Not answered», as its request\'s line does');
  ok(heads(both('Exit code 1\n+ ' + SAID[0])) === twice('Error') && PO.refusalAnswer(SAID[0], false) === null && PO.refusalAnswer(null) === null, 'a failure whose output quotes the sentence is a failure, and a result that is no error is no refusal');
  const away = new MessageManager('ends-far-no'), said = []; away._farResults = true; away._emit = (op) => said.push(op); away.processLive(res('toolu_older', SAID[0]));
  ok(said.some((o) => o.fields && o.fields.farResult && o.fields.farResult.refused === true), 'a result whose call is on an older page takes the mark along', said);
  const without = M.load(MANAGER, anchored(read(MANAGER), '        ...refusalMark(resultText, tr.is_error), //', '        //', 'the refusal\'s mark'), 'no-refusal-mark').MessageManager;
  ok(heads(both(SAID[0], { MM: without })) === twice('Error'), 'RED: on a copy without the mark it is an «Error» like any other');
  const wide = M.load(TABLE, anchored(read(TABLE), "Object.freeze(['Dx', 'v6'])", "Object.freeze(['Dx', 'v6', 'ww'])", 'the bare refusal'), 'bare-refusal');
  ok(wide.refusalAnswer(rowOf('ww').text) === '' && PO.refusalAnswer(rowOf('ww').text) === null, 'RED: a table that takes the bare refusal for an answer would call a Stop «Denied»');
}
ok(M.files.every((f) => !f.startsWith(REPO)), 'the copies live outside the tree');
report();
