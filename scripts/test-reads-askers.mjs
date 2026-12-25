#!/usr/bin/env node
// test-reads-askers — THE MEASURED CENSUS OF THE HUB'S LOOP, ③ WHO ASKS (B-54e3, lane hub-loop-stalls, 主开发 r16876): test-record-reads and
// test-look-reads measure what a record, a look, a timer and a listener ask of a disk on the loop, on a hub of their own, and are slow. THIS
// ONE READS TEXT ALONE — the hub's source and the table those two paste — so a lane that adds one more of them is red in its own run:
//   ① every kind of record the parsers tell apart was fed to the measured chain, or is named with why · ② every name of the usage and pool
//   engine that a parser calls was reached by a row · ③ every place that asks the spend guard names the row that measures it · ④ every door by
//   which one module lets another listen: the row that calls who listens, or why none does, and everybody who listens at a door of the measured chain · ⑤ every beat of the hub's process
//   (`setInterval`) and every start of a module this world builds: its row, or why none · ⑥ every timer armed in the measured worlds comes to
//   its time in a row, and the short lists of what does not are the world's, both ways · ⑦ every module that is handed its parts after its load
//   (`configure`): handed them in the measured world, or why not · each with its RED CONTROL.
// WHAT IT DOES NOT SAY: a timer that arms itself anew by setTimeout outside the measured roads, a kind only the page's own drawing tells apart
// (src/normalizers.js: no disk is asked there), a door of a store taken under another name, or one whose name does not begin with «on», a second timer of one name that is armed
// only by what a row does before its step, and what the device agent's process does.
import './scratch.mjs';
import { wiring, wiringOf, wiringIn, handsOf, hubSource, bare, CONFIGURED, REPO } from './lib/hub-wiring.mjs';
import fs from 'node:fs';
import path from 'node:path';

let pass = 0, fail = 0;
const ok = (c, m, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.error('  ✗ ' + m + (extra !== undefined && extra !== null ? ' — ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1500) : '')); } };
const TABLE = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/lib/record-reads-table.json'), 'utf8')), { records, looks, names } = TABLE;
const SRC = hubSource(), textOf = (f) => (SRC.find(([x]) => x === f) || [f, ''])[1];
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
/** a count of each file against its list, both ways → words */
const uneven = (found, listed) => [...new Set([...Object.keys(found), ...Object.keys(listed)])].filter((f) => (found[f] || 0) !== (listed[f] || 0)).sort().map((f) => `${f}: ${found[f] || 0} (listed ${listed[f] || 0})`);
const counted = (src, rx) => { const o = {}; for (const [f, t] of src) { const n = (t.match(rx) || []).length; if (n) o[f] = n; } return o; };
/** a source with one more line in one of its files (a red control's) */
const withLine = (f, line) => SRC.map(([x, t]) => [x, x === f ? `${t}\n${line}\n` : t]);

const PARSERS = ['src/server/stdout/claude-stream-json.js', 'src/server/stdout/codex-events.js', 'src/server/stdout/acp-events.js', 'src/server/session-brain.js'];

console.log('① EVERY KIND OF RECORD THE PARSERS TELL APART');
{
  const OUTSIDE = {
    'system success': 'a result\'s own subtype, not a record: the row «a result»',
  };
  /** the kinds a parser's text compares with, in the words of the rows (test-record-reads kindOf) */
  const kindsOf = (f, text) => {
    const all = (rx) => [...new Set([...text.matchAll(rx)].map((m) => m[1]))];
    const top = all(/(?<!typeof )\bmsg\.type [!=]== '(\w+)'/g);
    if (/codex-events/.test(f)) return [...top, ...all(/\b(?:payload\??\.type|evType) [!=]== '(\w+)'/g).map((k) => `event_msg ${k}`)];
    if (/acp-events/.test(f)) return [...top, ...all(/\bkind [!=]== '(\w+)'/g).map((k) => `acp ${k}`)];
    return [...top, ...all(/\bsubtype [!=]== '(\w+)'/g).map((k) => `system ${k}`)];
  };
  const types = [...new Function(`return (${wiring('named', 'CLAUDE_STREAM_TYPES')}\n);`)()];
  // what was fed stands by the program whose stream it was («codex: turn_context»), and a parser's kinds are asked of ITS programs: those a row fed the record no other parser has
  const fed = new Map(); for (const x of names.records.fed) { const [, h, k] = /^(\w[\w-]*): (.+)$/.exec(x) || [null, '', x]; if (!fed.has(h)) fed.set(h, new Set()); fed.get(h).add(k); }
  const OWN = (f) => (/codex-events/.test(f) ? 'event_msg task_started' : /acp-events/.test(f) ? 'acp session' : 'system init'), programs = (f) => [...fed.values()].filter((s) => s.has(OWN(f)));
  const isFed = (k, f) => programs(f).some((s) => s.has(k) || s.has(k.replace(/^event_msg /, 'response_item ')) || [...s].some((x) => x.startsWith(k + ' ')));
  const unfed = (src) => [...new Set([...types.filter((k) => !isFed(k, PARSERS[0])), ...src.filter(([f]) => PARSERS.includes(f)).flatMap(([f, t]) => kindsOf(f, t).filter((k) => !isFed(k, f)))])].filter((k) => !Object.hasOwn(OUTSIDE, k)).sort();
  const kinds = new Set(PARSERS.flatMap((f) => kindsOf(f, textOf(f))));
  ok(types.length > 25 && kinds.size > 45 && PARSERS.every((f) => programs(f).length > 0) && unfed(SRC).length === 0, `the ${types.length} record types the hub knows of the Claude program and the ${kinds.size} kinds the parsers compare with (Claude, codex, the ACP programs) were each fed to the measured chain by a row of that program`, unfed(SRC));
  ok(Object.keys(OUTSIDE).every((k) => kinds.has(k) && !isFed(k, PARSERS[0])), 'what is named as no record is still compared with, and has no row', Object.keys(OUTSIDE));
  const more = unfed(withLine('src/server/stdout/codex-events.js', "if (payload?.type === 'a_made_up_kind') go();").map(([f, t]) => [f, f.endsWith('claude-stream-json.js') ? t + "\nif (msg.type === 'system' && msg.subtype === 'a_made_up_subtype') go();" : f.endsWith('acp-events.js') ? t + "\nif (kind === 'a_made_up_acp_kind') go();" : f.endsWith('codex-events.js') ? t + "\nelse if (evType === 'another_made_up_kind') go();\nif (msg.type === 'result') go();" : t]));
  ok(more.join() === 'acp a_made_up_acp_kind,event_msg a_made_up_kind,event_msg another_made_up_kind,result,system a_made_up_subtype', 'RED: a new subtype of the Claude program, a new event of codex in either way its parser compares, a record of the Claude program that codex\'s parser reads as well, a new kind of the ACP wrapper: each has no row', more);
}

console.log('\n② EVERY NAME OF THE ENGINE THAT A PARSER CALLS');
{
  const NAMED = {   // reached by no row, and why (a name that a row reaches is not allowed here)
    settleTurnLane: 'bound to the conversation where it is attached, asked where its program has ended: an end is no record',
  };
  const ENGINE = './src/server/usage-pool-engine.js', taken = (wiringIn().taken.get(ENGINE) || []).map(([k]) => k), reached = new Set(names.records.reached);
  const calledIn = (src) => { const code = src.filter(([f]) => PARSERS.includes(f)).map(([, t]) => t).join('\n'); return taken.filter((k) => !k.startsWith('_') && new RegExp(`(?<![.\\w$'])${k}(?:\\?\\.)?\\(`).test(code)); };
  const called = calledIn(SRC), silent = called.filter((k) => !reached.has(k) && !Object.hasOwn(NAMED, k)), stale = Object.keys(NAMED).filter((k) => reached.has(k) || !called.includes(k));
  ok(taken.length > 60 && called.length > 10 && silent.length === 0 && stale.length === 0, `the ${called.length} names of the engine that a parser calls (of the ${taken.length} the hub takes from it): ${called.length - Object.keys(NAMED).length} reached by a row, ${Object.keys(NAMED).length} named with why`, { silent, stale });
  const other = taken.find((k) => !k.startsWith('_') && !reached.has(k) && !called.includes(k));
  ok(calledIn(withLine(PARSERS[0], `${other}(session, id);`)).filter((k) => !reached.has(k) && !Object.hasOwn(NAMED, k)).join() === other, `RED: one more name of the engine called by a parser (${other}) has no row that reaches it`);
  // a function server.js puts around one of them, under its name: the measured world has it by its text (handsOf), so what it asks is counted
  const around = (w) => handsOf(w, ENGINE).filter((h) => h[2]).map(([k]) => k), text = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  ok(around(wiringIn()).join() === 'noteTurnEnd', 'server.js puts one function of its own around a name of the engine, the turn\'s end: the measured world is handed that one', around(wiringIn()));
  // …and a name server.js takes by a plain require at its top is that file's own in the measured world, typed nowhere there
  const plain = wiringOf("const { a: b } = require('./src/x'), D = require('./src/y');\nconst E = require('fs');\nfunction f() { const g = require('./src/z'); }").required;
  ok(JSON.stringify([...plain]) === JSON.stringify([['b', ['./src/x', 'a']], ['D', ['./src/y', null]]]) && wiringIn().required.size > 20, `the ${wiringIn().required.size} names server.js takes by a plain require out of another file of the hub are known with the file and the name there; one taken inside a function, or out of a library, is not among them`, [...plain]);
  const now = text.replace(' noteTurnStart,', ' noteTurnStart: noteTurnStartEngine,').replace('\nconst noteTurnEnd = ', "\nconst noteTurnStart = (s) => { fs.readFileSync('a'); return noteTurnStartEngine(s); };\nconst noteTurnEnd = "), hands = now.split('noteTurnStartEngine').length === 3 ? handsOf(wiringOf(now), ENGINE) : [];
  ok(hands.some(([k, of]) => k === 'noteTurnStartEngine' && of === 'noteTurnStart') && hands.some(([k, of, t]) => k === 'noteTurnStart' && of === null && t.includes("readFileSync('a')")), 'RED: a read put around another of them is in the text the world is made of, and the engine\'s own stands under the name server.js gives it', hands.filter(([k]) => /^noteTurnStart/.test(k)));
}

console.log('\n③ EVERY PLACE THAT ASKS THE SPEND GUARD');
{
  // file → [how often it asks, the row that measures the look, or why none does]
  const G = 'the spend guard: ';
  const SITES = {
    'server.js': [4, 'the wiring of the held messages\' look and of the automatic continue\'s three: the rows «' + G + 'stash-handover», «the continue is sent», «' + G + 'a batch looked at» and «' + G + 'a batch»'],
    'src/agent-routes.js': [2, 'the rows «' + G + 'stop-nudge» and, through conversation-deliver, «' + G + 'peer-message»'],
    'src/server/auto-resume.js': [5, 'one by itself: the row «the continue is sent»; four of a batch: the rows «the stopped ones are planned» and «the stopped ones are continued together»'],
    'src/server/conversation-deliver.js': [2, 'the rows «' + G + 'peer-message», «' + G + 'job-notification», «' + G + 'channel-message» (the reason is the frame\'s)'],
    'src/server/conversation-ops.js': [1, 'the row «' + G + 'automation-open» (its account is named, no conversation yet)'],
    'src/server/delivery-wake.js': [1, 'the row «an owed wake is judged»'],
    'src/server/stash-handover.js': [1, 'the rows «' + G + 'stash-handover», «' + G + 'stash-retry», «' + G + 'stash-reachable», «' + G + 'group-handover»'],
    'src/server/usage-pool-engine.js': [5, 'the rows «' + G + 'pool-restart», «' + G + 'pool-restart-press», «' + G + 'codex-reset-credit» (a restart\'s and a credit\'s own steps after the look are not measured: they stop and start a program)'],
    'src/server/worker-dispatch.js': [2, 'the row «' + G + 'peer-compact»'],
  };
  const askers = (src) => { const o = counted(src, /\b(?:spendGuard\??\.(?:authorize|authorizeBatch|previewBatch)|authorizeSpend(?:Batch)?|previewSpendBatch)\(/g); delete o['src/server/spend-guard.js']; delete o['src/spend-authorizer.js']; return o; };
  const listed = Object.fromEntries(Object.entries(SITES).map(([f, [n]]) => [f, n])), found = askers(SRC);
  ok(Object.keys(found).length > 5 && uneven(found, listed).length === 0, `the ${sum(found)} places of ${Object.keys(found).length} files that ask the spend guard, each with the row that measures it`, uneven(found, listed));
  const said = Object.values(SITES).map(([, w]) => [...w.matchAll(/«([^»]+)»/g)].map((m) => m[1])), gone = said.flat().filter((r) => !Object.hasOwn(looks, `claude, a pool of three · ${r}`));
  ok(said.every((x) => x.length > 0) && gone.length === 0, `each names a row at least, and the ${said.flat().length} rows they name are measured`, gone);
  ok(uneven(askers(withLine('src/server/auto-resume.js', 'v3 = authorizeSpendBatch([one], reason);')), listed).join() === 'src/server/auto-resume.js: 6 (listed 5)' && uneven(askers([...SRC, ['src/server/a-made-up.js', 'const v = spendGuard?.authorize({ reason });']]), listed).length === 1, 'RED: one more ask of a batch in a file that has its line, and a file that has none');
}

console.log('\n④ EVERY DOOR BY WHICH ONE MODULE LETS ANOTHER LISTEN');
{
  const B = 'by a listener, claude, a pool of three · ', W = 'src/usage-cache-write.js ';
  const HEARD = {   // the measured chain's own: the row that calls who listens
    [W + 'onWindowChange']: B + 'a reading is written, of a new window', [W + 'onReading']: B + 'a reading is written, of a new window',
    [W + 'onVendorReset']: B + 'a reading is written, less used than before', [W + 'onLanesRead']: B + 'a reading is written, less used than before',
    [W + 'onWritten']: B + 'a reading is written, less used than before', [W + 'onStartedAgain']: B + 'a reading is written over damaged bytes',
    [W + 'onUnreadMarked']: 'claude, a pool of three · the spend guard: auto-resume — its member\'s reading went bad since the last reply', [W + 'onUnreadLifted']: B + 'an account reads again, a notice of it standing',
    'src/usage-cache-folder.js onReply': B + 'the readings\' folder has replied', 'src/server/spend-guard.js onLimitsWritten': B + 'the spending limits are changed', 'src/server/spend-guard.js onGateFree': B + 'the spend guard may judge again',
  };
  // …and one of theirs that nobody hears in this world, with why it has no row
  const UNHEARD = { 'src/server/spend-guard.js onLedgerStuck': 'a turn has waited long for its record, or that write has failed: the delivery ladder alone hears it' };
  // WHO HEARS THEM: every call of one of these names in the hub's process, by where it stands: «file name» → how many. What a listener asks is in the row of its door only where the world has it
  const LISTENS = {
    'of the measured chain: they listen in the measured world, and the row of their door is what they ask': { 'src/server/usage-pool-engine.js onReply': 1, 'src/server/usage-pool-engine.js onReading': 2, 'src/server/usage-pool-engine.js onVendorReset': 1, 'src/server/usage-pool-engine.js onLanesRead': 3, 'src/server/usage-pool-engine.js onWindowChange': 1, 'src/server/usage-pool-engine.js onGateFree': 1,
      'src/server/spend-guard.js onLimitsWritten': 1, 'src/server/spend-guard.js onUnreadLifted': 1, 'src/server/spend-guard.js onWritten': 1, 'src/server/spend-guard.js onGateFree': 1, 'src/server/auto-resume.js onGateFree': 2, 'src/server/usage-reading-for-you.js onUnreadMarked': 1, 'src/server/usage-reading-for-you.js onUnreadLifted': 1, 'src/server/usage-reading-for-you.js onStartedAgain': 1,
      'src/usage-cache-folder.js onWritten': 1, 'src/usage-reset-claim.js onLanesRead': 1, 'src/usage-reset-claim.js onVendorReset': 1 },
    'the delivery ladder, the hand-over of what waits in it, the wakes and the workers: not in the measured world, so what they ask at such a word is NOT MEASURED': { 'src/server/conversation-deliver.js onGateFree': 1, 'src/server/conversation-deliver.js onLimitsWritten': 1, 'src/server/conversation-deliver.js onLedgerStuck': 1, 'src/server/stash-handover.js onGateFree': 1, 'src/server/delivery-wake.js onGateFree': 1, 'src/server/worker-dispatch.js onGateFree': 1 },
    'the usage routes, which take the folder\'s reply into the ledger: not in the measured world — NOT MEASURED': { 'src/usage-routes.js onReply': 2 },
    'another thing of the same name: a write\'s own answer, a frame\'s own answer, the hub\'s memory, a sign-in\'s identity': { 'src/store-writer.js onWritten': 6, 'src/channel-store.js onWritten': 1, 'src/device-audit.js onWritten': 1, 'src/server/cdp-mediator.js onReply': 1, 'src/server/oat-identity.js onReading': 1, 'src/server/hub-memory.js onReading': 1, 'src/server/memory-sampler.js onReading': 1, 'server.js onReading': 1 },
  };
  // …and every other door of the hub's process, by why its call is in no row: file → how many
  const ELSEWHERE = {
    'a store the measured roads write or read, whose listeners are told of something none of these rows does (a price that disagrees, a claimed reset\'s own change, a For-you row\'s state, a folder found gone, the end of the process, a history that reads again, a store held)': { 'src/usage-history.js': 1, 'src/usage-reset-claim.js': 2, 'src/user-todos.js': 1, 'src/store-writer.js': 2, 'src/session-store.js': 1, 'src/store-read-hold.js': 1, 'src/server/pool-marks.js': 1, 'src/server/conversation-holders.js': 1, 'src/server/connections-store.js': 1, 'src/copied-from.js': 1, 'src/claude-lock-capture.js': 1, 'src/server/cli-model-catalog.js': 1, 'src/server/cli-cmd.js': 1, 'src/server/auto-cli-loop.js': 1 },
    'the delivery ladder and what waits in it: a stand-in of the world (HANDED)': { 'src/server/conversation-deliver.js': 11, 'src/server/queued-wakes.js': 5, 'src/server/jobs-wiring.js': 1, 'src/server/agent-tool-generators.js': 1, 'src/server/groups-hold.js': 1, 'src/task-groups.js': 1, 'src/server/boot-restore.js': 1 },
    'the channels, the settings and the shared stores, the vault, the grants: none of their engines is in the measured chain': { 'src/channel-cold-store.js': 1, 'src/channel-store.js': 4, 'src/server/channels-engine.js': 1, 'src/routes/persistence.js': 7, 'src/server/vault-engine.js': 6, 'src/server/vault-job-door.js': 1, 'src/server/grants-store.js': 1, 'src/server/integration-store.js': 1, 'src/interface/signin.js': 2, 'src/server/decision-engine.js': 1, 'src/server/otel-ingest.js': 1, 'src/server/plugin-loader.js': 1, 'src/device-audit.js': 1 },
    'the browsers, the windows, the desktops, the published apps': { 'src/app-serve.js': 1, 'src/browser-facts.js': 1, 'src/server/browser-builds-keeper.js': 1, 'src/server/browser-dialogs.js': 1, 'src/server/browser-keeper.js': 13, 'src/server/browser-logins.js': 2, 'src/server/browser-stream.js': 2, 'src/server/browser-viewport.js': 1, 'src/server/cdp-mediator.js': 2, 'src/server/desktop-app-keeper.js': 2, 'src/server/window-targets-engine.js': 1, 'src/window-stamp.js': 1, 'src/lib/connection-notice.js': 1, 'src/message-window.js': 1 },
    'the machines, the mounts, a program\'s own stream, the hub\'s own address and meters': { 'src/copy-stands.js': 1, 'src/machine-mounts.js': 4, 'src/safe-fs.js': 1, 'src/pty-duck.js': 2, 'src/server/opencode-pty-bridge.js': 2, 'src/server/dial-pairing.js': 3, 'src/server/mounts-plugins-wiring.js': 4, 'src/server/cluster-presets.js': 1, 'src/server/hub-port.js': 1, 'src/server/instance-url.js': 1, 'src/server/loop-holds.js': 1, 'src/server/loop-day-report.js': 1, 'server.js': 1 },
  };
  const RX = /\b(on[A-Z]\w*)\s*(?:\(|[:=]\s*(?:function\s*)?\()(?:fn|f|cb|h|l|hear|listener|handler|callback)\)\s*(?:=>\s*)?(?=[{(\w])/g;
  const doorsOf = (src) => src.flatMap(([f, t]) => [...t.matchAll(RX)].map((m) => `${f} ${m[1]}`));
  const chain = new Set(Object.keys(HEARD).map((d) => d.split(' ')[0])), listed = Object.assign({}, ...Object.values(ELSEWHERE));
  const judge = (src) => { const doors = doorsOf(src), mine = doors.filter((d) => chain.has(d.split(' ')[0])), rest = {}; for (const d of doors) { const f = d.split(' ')[0]; if (!chain.has(f)) rest[f] = (rest[f] || 0) + 1; } return { n: doors.length, noRow: mine.filter((d) => !Object.hasOwn(looks, HEARD[d] || '') && !Object.hasOwn(UNHEARD, d)), stale: [...Object.keys(HEARD), ...Object.keys(UNHEARD)].filter((d) => !mine.includes(d)), rest: uneven(rest, listed) }; };
  const j = judge(SRC);
  ok(j.n > 60 && !j.noRow.length && !j.stale.length && !j.rest.length, `the ${j.n} doors of the hub's process: ${Object.keys(HEARD).length} of the measured chain's stores, each with the row that calls who listens; ${Object.keys(UNHEARD).length} of theirs that nobody hears in this world; ${j.n - Object.keys(HEARD).length - Object.keys(UNHEARD).length} of ${Object.keys(listed).length} other files, each under why it has none`, j);
  const HEARS = new RegExp(`\\b(${[...new Set([...Object.keys(HEARD), ...Object.keys(UNHEARD)].map((d) => d.split(' ')[1]))].join('|')})(?:\\?\\.)?\\(`, 'g'), listens = Object.assign({}, ...Object.values(LISTENS));
  const hearers = (src) => { const o = {}; for (const [f, t] of src) { const doors = new Set([...t.matchAll(RX)].map((m) => m.index)); for (const m of t.matchAll(HEARS)) if (!doors.has(m.index)) o[`${f} ${m[1]}`] = (o[`${f} ${m[1]}`] || 0) + 1; } return uneven(o, listens); };
  ok(hearers(SRC).length === 0, `…and the ${sum(listens)} places where one of these doors is called by its name, each under where it stands: who listens in the measured world, who does not and is not measured, what is another thing of that name`, hearers(SRC));
  const heard = hearers([...withLine('server.js', "require('./src/usage-cache-write.js').onWritten((f) => fs.readFileSync(f));"), ['src/server/a-made-up.js', "SG.onLedgerStuck?.(look);"]]);
  ok(heard.join() === 'server.js onWritten: 1 (listed 0),src/server/a-made-up.js onLedgerStuck: 1 (listed 0)', 'RED: one more listener of a store of the chain, in a file the measured world does not build, and one in a new file', heard);
  const r = judge([...withLine('src/usage-cache-write.js', 'function onMadeUp(fn) { hear.add(fn); }'), ['src/server/a-made-up.js', 'return { onLater: (cb) => { hear.push(cb); } };']]);
  ok(r.noRow.join() === 'src/usage-cache-write.js onMadeUp' && r.rest.join() === 'src/server/a-made-up.js: 1 (listed 0)', 'RED: one more door in a store of the chain, and one in a new file with another spelling', r);
}

console.log('\n⑤ EVERY BEAT OF THE HUB\'S PROCESS');
{
  const T = 'by a timer, claude, a pool of three · ';
  const ROWS = {   // file → [how many, the rows of those that stand in the measured world, what else]
    'src/server/usage-pool-engine.js': [3, ['a beat of 60 s, create [usage-pool-engine]', 'a beat of 30 s, create [usage-pool-engine]'], 'the third looks every 30 s, while a Workflow run is followed, whether its follower has given up: no disk'],
    'src/server/auto-resume.js': [1, ['a beat of 30 s, start [auto-resume]']],
    'src/user-todos.js': [2, ['a beat of 300 s, UserTodoManager [user-todos]'], 'the second holds the process while a stop waits, and does nothing'],
    'src/server/usage-reading-for-you.js': [1, ['a beat of 60 s, create [usage-reading-for-you]']],
    'src/usage-cache-folder.js': [1, [], 'the readings\' folder\'s own beat: started by the hub, asked by hand here — the row «the readings\' folder has replied»'],
  };
  const ELSEWHERE = {   // why → file → how many
    'the accounts and the readings, in a module this world does not build — NOT MEASURED: the ingestion of the readings and the owner\'s own asking (src/usage-routes.js), the automatic check, the check of a new program, a Workflow run\'s follower': { 'src/usage-routes.js': 2, 'src/server/auto-cli-loop.js': 1, 'src/server/cli-self-measure.js': 1, 'src/workflow-usage-tailer.js': 1 },
    'server.js\'s own: the list of conversations by its turns, and what it starts for the page and the stores — NOT MEASURED': { 'server.js': 9 },
    'the hub\'s own meters and the end of a process': { 'src/sysinfo.js': 3, 'src/opslog.js': 1, 'src/safe-fs.js': 1, 'src/server/boot-trace.js': 1, 'src/server/fd-gauge.js': 1, 'src/server/loop-holds.js': 2, 'src/server/memory-pressure-watch.js': 1, 'src/server/memory-sampler.js': 1, 'src/server/sync-fs-witness.js': 2, 'src/server/sync-fs-witness-worker.js': 1, 'src/server/unexpected-exit.js': 1, 'src/server/local-index.js': 1, 'src/server/pod-update-engine.js': 1 },
    'one connection\'s or one request\'s own, while it is open': { 'src/attach-read.js': 1, 'src/ws-create.js': 1, 'src/ws-handler.js': 4, 'src/server/ws-heartbeat.js': 2, 'src/server/load-line.js': 2, 'src/routes/apps.js': 1, 'src/routes/files.js': 1, 'src/server/stream-relay-rfb.js': 1, 'src/server/stream-relay-xpra.js': 1, 'src/server/browser-stream.js': 3 },
    'the jobs, the machines, the mounts, the watch over a program': { 'src/jobs.js': 5, 'src/machine-mounts.js': 1, 'src/mounts.js': 1, 'src/port-forward.js': 2, 'src/plugins/frp.js': 2, 'src/opencode-serve.js': 1, 'src/server/bridge-watch.js': 3, 'src/server/cluster-presets.js': 1, 'src/server/device-upgrade-watch.js': 1, 'src/server/dial-health-watch.js': 1, 'src/server/machine-app.js': 1 },
    'the channels, the Task Groups, the vault, the decision engine, the voice, the design window, an act\'s standing question': { 'src/channel-store.js': 2, 'src/channels/fake.js': 1, 'src/channels/lark.js': 1, 'src/channels/live/gmail.js': 1, 'src/channels/webhook.js': 1, 'src/server/channel-api-cards.js': 1, 'src/server/channels-engine.js': 4, 'src/server/task-groups-wiring.js': 1, 'src/server/vault-engine.js': 1, 'src/server/decision-engine.js': 1, 'src/server/voice-teach-engine.js': 1, 'src/server/design-engine.js': 1, 'src/server/hub-act-ask.js': 1 },
    'the browsers, the windows, the desktops': { 'src/desktop-serve.js': 1, 'src/server/browser-dialogs.js': 1, 'src/server/browser-disk-run.js': 1, 'src/server/browser-installs.js': 1, 'src/server/browser-keeper.js': 3, 'src/server/browser-kept.js': 2, 'src/server/browser-trace.js': 2, 'src/server/browser-viewport.js': 1, 'src/server/desktop-app-keeper.js': 1, 'src/server/desktop-handover-engine.js': 1, 'src/server/desktop-webrtc.js': 1, 'src/server/window-fill-engine.js': 1, 'src/server/window-targets-engine.js': 1 },
  };
  const listed = { ...Object.fromEntries(Object.entries(ROWS).map(([f, [n]]) => [f, n])), ...Object.assign({}, ...Object.values(ELSEWHERE)) }, beats = (src) => counted(src, /\bsetInterval\(/g), found = beats(SRC);
  const noRow = Object.values(ROWS).flatMap(([, rows]) => rows).filter((r) => !Object.hasOwn(looks, T + r));
  ok(sum(found) > 60 && uneven(found, listed).length === 0 && noRow.length === 0, `the ${sum(found)} beats of ${Object.keys(found).length} files: ${Object.values(ROWS).flatMap(([, r]) => r).length} stand in the measured world with a row each, the others under why they have none`, { uneven: uneven(found, listed), noRow });
  ok(uneven(beats(withLine('src/server/auto-resume.js', 'other = setInterval(look, 30000);')), listed).join() === 'src/server/auto-resume.js: 2 (listed 1)', 'RED: a second beat of a module that has one');
  // what the hub starts of the modules this world builds
  const STARTED = { 'autoResume.start': 'the world starts it too (record-reads-world.mjs makeHub)', 'usageHistory.warm': 'the ledger\'s first load at a start: in the world a hub\'s first look loads it, before any row', 'usageHistory.warmStepped': 'the same load, in steps' };
  const starts = (text) => [...new Set([...bare(text).matchAll(/\b((?:accounts|usageHistory|userTodos|sessionStatus|autoResume|sessionBrain|spendGuard)\??\.(?:start|warm|begin)\w*)\(/g)].map((m) => m[1].replace('?.', '.')))].sort();
  const srv = textOf('server.js');
  ok(starts(srv).join() === Object.keys(STARTED).sort().join(), `what server.js starts of the modules the world builds: ${starts(srv).join(', ')}`, starts(srv));
  ok(starts(srv + '\nuserTodos.startSweep(5);').includes('userTodos.startSweep'), 'RED: one more start of such a module is seen');
}

console.log('\n⑥ EVERY TIMER ARMED IN THE MEASURED WORLDS');
{
  // the three short lists live beside the rows; read here by their text, so that this suite builds no hub
  const rows = fs.readFileSync(path.join(REPO, 'scripts/lib/record-reads-rows.mjs'), 'utf8');
  const list = (n) => { const m = new RegExp(`^export const ${n} = Object\\.freeze\\((\\{[\\s\\S]*?\\})\\);$`, 'm').exec(rows); if (!m) throw new Error(`${n} is not in record-reads-rows.mjs as it was`); return new Function(`return (${m[1]});`)(); };
  const NOT_FIRED = list('NOT_FIRED'), UNFIRED = list('UNFIRED'), MISSING = list('MISSING'), base = (n) => n.replace(/ \(\d+\)$/, '');
  const owed = new Set([...Object.values(records), ...Object.values(looks)].flatMap((r) => r.owes || []).map(base)), rowed = new Set(Object.keys(looks).map((k) => /^by a timer, [^·]+ · (.+)$/.exec(k)).filter(Boolean).map((m) => base(m[1])));
  const comes = (n) => rowed.has(n) || (owed.has(n) && !Object.hasOwn(NOT_FIRED, n)), armed = [...new Set([...names.records.armed, ...names.looks.armed])], never = (all) => all.filter((n) => !comes(n));
  ok(armed.length > 10 && never(armed).every((n) => Object.hasOwn(UNFIRED, n)), `the ${armed.length} timers armed in those worlds: ${armed.filter(comes).length} come to their time in a row, ${never(armed).length} are named with why not`, never(armed).filter((n) => !Object.hasOwn(UNFIRED, n)));
  const missing = new Set([...names.records.missing, ...names.looks.missing]);
  const stale = [...Object.keys(UNFIRED).filter((n) => !armed.includes(n) || comes(n)), ...Object.keys(NOT_FIRED).filter((n) => !owed.has(n)), ...Object.keys(MISSING).filter((n) => !missing.has(n))];
  ok(stale.length === 0 && [...missing].every((n) => Object.hasOwn(MISSING, n)), `the short lists are the worlds' (${Object.keys(NOT_FIRED).length} not fired where they are armed, ${Object.keys(UNFIRED).length} in no row, ${Object.keys(MISSING).length} names not in the world)`, { stale, missing: [...missing] });
  ok(never([...armed, 'a timer of 7 s, aMadeUpOne [a-made-up]']).filter((n) => !Object.hasOwn(UNFIRED, n)).join() === 'a timer of 7 s, aMadeUpOne [a-made-up]', 'RED: a timer that no row brings to its time');
}
console.log('\n⑦ EVERY MODULE THAT IS HANDED ITS PARTS AFTER ITS LOAD');
{
  // «file module» → why the measured world does not hand them; those of CONFIGURED it does, by the text of the file that does it in life
  const ELSEWHERE = {
    'server.js ./src/server/local-index.js': 'the list the person\'s own command reads: its one writer, asked by no measured road',
    'src/server/cli-env.js ../codex-thread-read': 'where the codex program lies: the world starts no program', 'src/server/usage-pool-engine.js ../codex-thread-read.js': 'the same place, asked for', 'src/codex-reset-helper.js ./codex-thread-read.js': 'the same, in a program of its own',
    'src/server/memory-pressure-watch.js ../watch-door.js': 'who is told of a watch the machine refuses: none is refused here — NOT MEASURED',
  };
  const every = (src) => src.flatMap(([f, t]) => [...t.matchAll(/(?:require\('([^']+)'\)|([\w$.]+))\.configure\(/g)].map((m) => `${f} ${m[1] || m[2]}`));
  const inWorld = Object.entries(CONFIGURED).flatMap(([f, all]) => all.map((m) => `${f} ${m}`)), known = new Set([...inWorld, ...Object.keys(ELSEWHERE)]), judge = (src) => { const all = new Set(every(src)); return { more: [...all].filter((x) => !known.has(x)), gone: [...known].filter((x) => !all.has(x)) }; };
  const j = judge(SRC);
  ok(!j.more.length && !j.gone.length, `the ${known.size} of them: ${inWorld.length} handed theirs in the measured world, by the text of the file that does it in life; ${Object.keys(ELSEWHERE).length} named with why not`, j);
  const r = judge(withLine('server.js', "require('./src/server/a-made-up.js').configure({ read: () => fs.readFileSync('a') }); shared.configure({});"));
  ok(r.more.join() === 'server.js ./src/server/a-made-up.js,server.js shared' && !r.gone.length, 'RED: one more module handed its parts, by its path and by a name', r);
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
