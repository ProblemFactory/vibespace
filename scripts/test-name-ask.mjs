#!/usr/bin/env node
// A NEW CHAT GETS ITS NAME FROM CLAUDE, ASKED FOR IT ONCE (row B-333c; 主开发 r20089, the person's word of 2027-01-01; src/server/name-ask.js). In-process over the real adapter, the real spend guard, the real
// session brain (who calls a conversation what), the real typing path and the real wrapper; no program of a vendor runs: a stand-in of the suite answers as the real one was measured to.
//   ① the words of a person that it is asked by · ② one request, one answer, in the person's own language, one entry in the ledger, on the account the conversation runs on
//   ③ every case that asks for none · ④ every end that is not the moment, and the next good one that is · ⑤ once; a second time where none came; never again where it is not known
//   ⑥ a full day asks for none and says nothing · ⑦ a hub's restart, a program's restart, the next conversation of a window · ⑧ a message sent meanwhile goes at once, before the answer · the lines that wire it
import { scratchDir, anchored } from './scratch.mjs';
import './lib/ledger-asked.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), HOME = scratchDir('name-ask'), require = createRequire(import.meta.url), at = (rel) => path.join(ROOT, rel), read = (rel) => fs.readFileSync(at(rel), 'utf8'), J = JSON.stringify;
const N = require(at('src/server/name-ask.js')), SG = require(at('src/server/spend-guard.js')), { ClaudeCodeAdapter } = require(at('src/adapters/claude-code.js')), { CodexAdapter } = require(at('src/adapters/codex.js'));
const claude = new ClaudeCodeAdapter({ command: 'x', supportsName: true, env: {} }), codex = new CodexAdapter({ command: 'x', env: {} });
const REASON = 'conversation-name', ZH = '帮我看看港口的潮汐表，\n哪一天可以出海', TITLE = '潮汐表与出海日';

// ── one hub's half of it: the real module over the real guard and the real brain, its lines written into a list ──
let worlds = 0;
function world({ cap = 20, mod = N, setting = true } = {}) {
  const dataDir = path.join(HOME, `hub-${++worlds}`); fs.mkdirSync(dataDir, { recursive: true }); const told = [], metas = {}, filed = [], lines = [], w = { told, metas, filed, lines, t: Date.now(), on: setting, cap };
  w.guard = SG.create({ dataDir, serverSetting: (k) => (k === 'spend.unattendedPerIdentityHour' || k === 'spend.unattendedPerIdentityDay' || k === 'spend.unattendedPerInstanceDay' ? w.cap : undefined), identityOf: (s) => ({ key: s._accountId || 'sub-a', name: 'Alpha' }), getUserTodos: () => ({ add: (...a) => { filed.push(a); return { id: 'x' }; }, snapshot: () => ({ open: [] }) }), log: () => { } });
  const brain = require(at('src/server/session-brain.js')).create({ engine: {}, activeSessions: new Map(), broadcastActiveSessions: () => told.push(1), getSessionMetaStore: () => ({ readSessionMeta: (k) => metas[k] || {}, writeSessionMeta: (k, m) => { metas[k] = m; } }) });
  w.names = mod.create({ adapterOf: (s) => ({ claude, codex }[s.backend]), spendGuard: w.guard, setting: () => w.on, write: (s, line) => { if (s.gone) throw new Error('gone'); lines.push({ to: s._webuiId, ...JSON.parse(line) }); }, patch: (k, f) => { metas[k] = { ...(metas[k] || {}), ...f }; }, name: (s, t) => brain.noteTitle(s, t), lands: async () => { w.guard.flush(); return true; }, now: () => w.t, log: () => { } });
  let n = 0; w.chat = (more = {}, start = {}) => { const s = { _webuiId: `sess-${++n}`, sockName: `cw-${worlds}-${n}`, backend: 'claude', mode: 'chat', cwd: '/srv/harbour', name: 'Session 3', _nameExplicit: false, _accountId: 'sub-a', claudeSessionId: `1111111${n}-2222-4333-8444-000000000001`, ...more }; s._nameAsk = mod.atStart({ adapter: { claude, codex }[s.backend], mode: s.mode, ...start }); return s; };
  w.answer = (s, r) => w.names.answered(s, { request_id: lines[lines.length - 1].request_id, ...r }); w.charged = () => w.guard.snapshot().budget.identities;
  return w;
}
const GOOD = { type: 'result', subtype: 'success', is_error: false, terminal_reason: 'completed' }, yes = (title) => ({ subtype: 'success', response: { title } });
const talk = async (w, s, words = ZH, rec = GOOD) => { w.names.heard(s, words); return w.names.turnEnded(s, rec); };

console.log('① A PERSON\'S WORDS');
{
  const T = [[ZH, ZH], ['  what is on the shelf?  ', 'what is on the shelf?'], ['/compact', ''], ['/model opus please', ''], ['/home/x/notes.md is broken', '/home/x/notes.md is broken'], ['/srv/a/chart.png\n\n"/srv/b/two.pdf"\nread both', 'read both'], ['C:\\Users\\a\\chart.png\nread it', 'read it'], ['/srv/a/chart.png', ''], ['@/srv/a/b.md', ''], ['', ''], [null, ''], ['y'.repeat(5000), 'y'.repeat(2000)]];
  const off = T.filter(([a, b]) => N.wordsOf(a) !== b).map(([a]) => [String(a).slice(0, 40), N.wordsOf(a).slice(0, 40)]); ok(!off.length, `${T.length} things a person types: a command is none, the files laid in front are left out, a line that only begins with a path is one`, off);
}

console.log('② ONCE, AND WHAT CAME BACK');
{
  const w = world(), s = w.chat(), r1 = await talk(w, s), line = w.lines[0], r2 = await w.names.turnEnded(s, GOOD);
  ok(r1 === 'sent' && r2 === 'asked' && w.lines.length === 1 && line.type === 'control_request' && line.request.subtype === 'generate_session_title' && line.request.description === ZH && line.request.persist === true && Object.keys(line.request).length === 3 && line.request_id.startsWith(N.ID), 'the first good end asks once, by the first words as they were typed, and nothing else of the conversation', { r1, r2, lines: w.lines });
  w.answer(s, yes(TITLE)); ok(s._cliTitle === TITLE && s.name === TITLE && s._nameExplicit === false && s._nameAsk === null && w.told.length >= 1 && w.metas[s.sockName].nameAsk === null && w.metas[s.sockName].cliTitle === TITLE, 'its answer is what the conversation is called, in the person\'s own language, and nobody\'s given name', { s, m: w.metas });
  for (let i = 0; i < 3; i++) await talk(w, s, 'and the next day?'); ok(w.lines.length === 1, 'no later end asks again', w.lines.length);
  const book = w.charged(); ok(J(Object.keys(book)) === J(['sub-a']) && J(book['sub-a'].map((x) => x.reason)) === J([REASON]), 'one entry in the ledger of turns nobody typed, under the account the conversation runs on', book);
  ok(!J(w.metas).includes('潮汐表，'), 'its record keeps none of the words', w.metas);
  const w2 = world(), s2 = w2.chat(); await talk(w2, s2); w2.names.answered(s2, { request_id: 'vsn-another', ...yes('Of another') }); ok(!s2._cliTitle && w2.names.answered(s2, { request_id: 'abc', ...yes('x') }) === false, 'an answer to another request is no name', s2._cliTitle);
}

console.log('③ WHERE NONE IS ASKED FOR');
{
  const never = [
    ['a chat somebody gave a name', { name: 'The harbour', _nameExplicit: true }], ['one that has its program\'s title already', { _cliTitle: 'Tides' }], ['one in a terminal', { mode: 'terminal' }], ['a program that cannot be asked', { backend: 'codex' }],
    ['one that is resumed', {}, { old: true }], ['the setting is off', {}, {}, (w) => { w.on = false; }],
  ];
  for (const [what, more, start, edit] of never) { const w = world(), s = w.chat(more, start); if (edit) edit(w); await talk(w, s); await talk(w, s); ok(!w.lines.length, what, w.lines); }
  { const w = world(), s = w.chat(); w.names.heard(s, ZH); s.name = 'Mine'; s._nameExplicit = true; await w.names.turnEnded(s, GOOD); ok(!w.lines.length, 'one that the person renamed before the first answer was there', w.lines); }
  { const w = world(), s = w.chat(); await talk(w, s); s.name = 'Mine'; s._nameExplicit = true; w.answer(s, yes(TITLE)); ok(s.name === 'Mine' && s._nameExplicit === true, '…and one renamed while the answer was on its way keeps that name', s); }
  { const w = world(), s = w.chat(); for (let i = 0; i < 3; i++) await w.names.turnEnded(s, GOOD); const none = w.lines.length; await talk(w, s, 'and now I ask something'); ok(none === 0 && w.lines.length === 1 && w.lines[0].request.description === 'and now I ask something', 'one that a schedule or another agent opened: none, until a person says something in it', w.lines); }
  { const w = world(), s = w.chat(); await talk(w, s, '/init'); const none = w.lines.length; await talk(w, s); ok(none === 0 && w.lines.length === 1 && w.lines[0].request.description === ZH, 'one that begins with a slash command waits for the first real words', w.lines); }
  { const w = world(), s = w.chat({ name: 'Session 3', _nameExplicit: true }); await talk(w, s); ok(w.lines.length === 1, '(«Session 3» is nobody\'s name, whatever wrote it down as one)', w.lines); }
}

console.log('④ AN END THAT IS NOT THE MOMENT');
{
  const ends = [['stopped', { ...GOOD, terminal_reason: 'aborted_streaming' }], ['stopped in a tool', { ...GOOD, subtype: 'error_during_execution', is_error: true, terminal_reason: 'aborted_tools' }], ['failed', { ...GOOD, is_error: true }], ['too many turns', { ...GOOD, subtype: 'error_max_turns' }], ['met a limit', GOOD, { _stoppedBy: { kind: 'quota', at: 1 } }], ['cut short by a message that went first', { ...GOOD, webui_jump: { by: 'person' } }], ['no record of its end', null]];
  for (const [what, rec, state] of ends) { const w = world(), s = w.chat(); Object.assign(s, state); await talk(w, s, ZH, rec); const none = w.lines.length; s._stoppedBy = null; await talk(w, s, 'go on'); ok(none === 0 && w.lines.length === 1 && w.lines[0].request.description === ZH, `${what}: none; the next good end asks, by the first words still`, { none, lines: w.lines }); }
}

console.log('⑤ ONCE');
{
  const w = world(), s = w.chat(); await talk(w, s); w.t += 5000; await talk(w, s); const soon = w.lines.length; w.t += N.ANSWER_MS; await talk(w, s); const again = w.lines.length; w.t += 2 * N.ANSWER_MS; for (let i = 0; i < 4; i++) { await talk(w, s); w.t += 2 * N.ANSWER_MS; }
  ok(soon === 1 && again === 2 && w.lines.length === 2 && s._nameAsk === null && !w.filed.length, 'no answer: one more, and then none; nobody is told', { soon, again, all: w.lines.length });
  const w2 = world(), s2 = w2.chat(); await talk(w2, s2); w2.answer(s2, { subtype: 'error', error: 'Overloaded' }); await talk(w2, s2); w2.answer(s2, { subtype: 'error', error: 'Overloaded' }); for (let i = 0; i < 3; i++) await talk(w2, s2); ok(w2.lines.length === 2 && s2._nameAsk === null, 'it failed: one more, and then none', w2.lines.length);
  const w3 = world(), s3 = w3.chat(); await talk(w3, s3); w3.answer(s3, { subtype: 'error', error: 'Unsupported control request subtype: generate_session_title' }); for (let i = 0; i < 3; i++) await talk(w3, s3); ok(w3.lines.length === 1 && s3._nameAsk === null && s3.name === 'Session 3', 'an older Claude that does not know it: never again', w3.lines.length);
  const w4 = world(), s4 = w4.chat(); await talk(w4, s4); w4.answer(s4, yes('  ')); ok(w4.lines.length === 1 && !s4._cliTitle && !!s4._nameAsk, 'an empty one is no name', s4);
  const w5 = world(), s5 = w5.chat({ gone: true }), sent = await talk(w5, s5); s5.gone = false; await talk(w5, s5); ok(sent === 'not sent' && w5.lines.length === 1, 'a program that was not reached spends no try', { sent, n: w5.lines.length });
}

console.log('⑥ A FULL DAY');
{
  const w = world({ cap: 1 }), a = w.chat(), b = w.chat(), r = [await talk(w, a), await talk(w, b)], told = () => w.filed.filter((x) => J(x).includes('Refusal:')).length, said = told(); w.guard.authorize({ reason: 'stop-nudge', session: a }); const other = told(); w.cap = 50; await talk(w, b); ok(J(r) === J(['sent', 'no room']) && said === 0 && other === 1 && w.lines.length === 2, 'the limit of turns nobody typed holds: none is asked for, nothing stands in For you (a turn of another kind does say so), and the next good end after there is room asks', { r, said, other, n: w.lines.length });
  const A = require(at('src/spend-authorizer.js')); ok(!!A.SPEND_REASONS[REASON] && A.SPEND_REASONS[REASON].turn === false && !A.SPEND_REASONS[REASON].attended && A.PAYER_WAITS[REASON] === 'skipped', 'its row among the turns nobody typed: counted, never a press', A.SPEND_REASONS[REASON]);
}

console.log('⑦ WHAT GOES ALONG');
{
  const w = world(), s = w.chat(); await talk(w, s, ZH, { ...GOOD, is_error: true });
  const R = require(at('src/resume-continuity.js')), run = R.runValuesOf({ ...s, _permissionMode: 'default' }), carry = R.restartCarry({ backend: 'claude', resumeId: s.claudeSessionId, sessionName: '', restartOf: { run: s._webuiId } }, run, { accounts: true }), next = w.chat({}, { old: true, owed: carry && carry.nameAsk });
  await w.names.turnEnded(next, GOOD); ok(!!carry && w.lines.length === 1 && w.lines[0].to === next._webuiId && w.lines[0].request.description === ZH, 'a restart before the first good end (a limit, another model): the new run asks, by the same words', { carry: carry && carry.nameAsk, lines: w.lines });
  const facts = R.keptRunFacts({ ...s, _permissionMode: 'default' }); ok(J(facts.nameAsk) === J({ tries: 0, said: true }) && !J(facts).includes('潮汐'), 'its kept record says that much and none of the words', facts.nameAsk);
  const back = { ...w.chat(), _nameAsk: { tries: 1 } }; await talk(w, back, 'what I say next'); const one = w.lines.length; w.t += 2 * N.ANSWER_MS; await talk(w, back); ok(one === 2 && w.lines.length === 2 && w.lines[1].request.description === 'what I say next', 'after a restart of the hub before anybody spoke there: the first words the person says, and no more tries than were left', w.lines.length);
  const w6 = world(), lost = { ...w6.chat(), _nameAsk: { tries: 0, said: true } }, r6 = await talk(w6, lost, '继续'); w6.names.firstSaid(lost, ZH.split('\n')[0]); const r7 = await talk(w6, lost, '好的'); ok(r6 === 'nothing' && r7 === 'sent' && w6.lines.length === 1 && w6.lines[0].request.description === ZH.split('\n')[0], '…after somebody had spoken: «go on» names nothing; the list says what it begins with, and it is asked by that', { r6, r7, lines: w6.lines }); const early = w6.chat(); w6.names.firstSaid(early, 'of the walk'); ok(early._nameAsk.words === '', 'the walk\'s word is no person\'s where none was lost', early._nameAsk);
  ok(w6.metas[early.sockName] === undefined && (w6.names.heard(early, ZH), w6.metas[early.sockName].nameAsk.said === true), 'that a person has spoken stands in the record as they do', w6.metas[early.sockName]);
  s._cliTitle = 'Tides'; s._nameAsk = null; const kept = w.names.anew(s); ok(J(kept) === J({ tries: 0 }) && !!s._nameAsk && s._nameAsk.words === '', 'the next conversation of a window is a new one: it is asked too', s._nameAsk);
}

console.log('⑧ A MESSAGE SENT MEANWHILE');
{
  const dir = path.join(HOME, 'wrap'); fs.mkdirSync(dir, { recursive: true }); const stand = path.join(dir, 'stand-in.cjs'), heard = path.join(dir, 'heard'); fs.writeFileSync(heard, '');
  fs.writeFileSync(stand, `#!${process.execPath}\nconst fs = require('fs'); let b = '', ask = null; const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n'), note = (x) => fs.appendFileSync(${J(heard)}, x + '\\n');\nif (process.argv.includes('--version')) { console.log('2.1.358 (Claude Code)'); process.exit(0); }\nprocess.stdin.on('data', (d) => { b += d; let i; while ((i = b.indexOf('\\n')) >= 0) { let m = null; try { m = JSON.parse(b.slice(0, i)); } catch { } b = b.slice(i + 1); if (!m) continue;\n  if (m.type === 'control_request' && m.request.subtype === 'generate_session_title') { note('ask'); ask = m; }\n  else if (m.type === 'user') { note('user'); out({ type: 'system', subtype: 'init', session_id: 's', cwd: '/', tools: [] }); out({ type: 'result', subtype: 'success', is_error: false, result: 'ok', session_id: 's' }); out({ type: 'system', subtype: 'session_state_changed', state: 'idle', session_id: 's' }); if (ask) { note('answer'); out({ type: 'control_response', response: { subtype: 'success', request_id: ask.request_id, response: { title: ${J(TITLE)} } } }); ask = null; } } } });\n`, { mode: 0o755 });
  const buf = path.join(dir, 'w.buf'), meta = path.join(dir, 'w.json'), p = spawn(process.execPath, [at('data/bin/chat-wrapper.js'), buf, meta, stand], { cwd: dir, env: { ...process.env, HOME }, stdio: ['pipe', 'pipe', 'ignore'] }); let out = ''; p.stdout.on('data', (d) => { out += d; });
  const has = async (f, ms = 20000) => { for (const by = Date.now() + ms; Date.now() < by; await new Promise((r) => setTimeout(r, 20))) if (f()) return true; return false; }, list = () => fs.readFileSync(heard, 'utf8').split('\n').filter(Boolean);
  const say = (text, id) => p.stdin.write(claude.formatChatInput(text, id) + '\n'); say(ZH, 'm-1'); const first = await has(() => list().includes('user')); await has(() => out.includes('"result"'));
  p.stdin.write(claude.formatAskName(ZH).line + '\n'); await has(() => list().includes('ask')); say('and the next day?', 'm-2'); const came = await has(() => list().includes('answer')); p.stdin.end(); p.kill();
  ok(first && came && J(list()) === J(['user', 'ask', 'user', 'answer']), 'the real wrapper hands it on while the name is still being made: neither held nor behind it', { list: list(), out: out.slice(-400) });
}

console.log('⑨ THE LINES THAT WIRE IT');
{
  const srv = read('server.js'), sto = read('src/server/stdout/claude-stream-json.js'), inp = read('src/server/user-input.js'), wc = read('src/ws-create.js'), sch = read('src/lib/settings-schema.js');
  ok(/deliver\.onTurnEnd\(\(_cid, s, rec\) => \{ names\.turnEnded\(s, rec\)/.test(srv) && /setting: \(\) => serverSetting\(NA\.SETTING\) !== false, write: writeSessionInput/.test(srv) && /if \(msg\.type === 'control_response'\) \{ try \{ require\('\.\.\/name-ask\.js'\)\.current\(\)\?\.answered\(session, msg\.response\)/.test(sto) && /if \(human\) require\('\.\/name-ask\.js'\)\.current\(\)\?\.heard\(session, wordsOfFrame\(text\)\);/.test(inp)
    && /session\._nameAsk = NAMES\.atStart\(\{ adapter, mode: sessionMode, old: !!\(data\.resume && data\.resumeId\) \|\| !!data\.fork \|\| !!data\.keeperSid, owed: carry && carry\.nameAsk \}\)/.test(wc) && /if \(t && s\._nameAsk\) require\('\.\.\/server\/name-ask\.js'\)\.current\(\)\?\.firstSaid\(s, t\[3\]\)/.test(read('src/routes/sessions.js')) && sch.includes(`'${N.SETTING}': {\n    type: 'boolean', default: true,`), 'the hub asks at a turn\'s end, hears the answer, hears a person\'s words alone, and a start that is no new chat owes none; the switch is on by default');
}

console.log('⑩ RED');
{
  const M = mutantCopies('name-ask', ROOT), src = read('src/server/name-ask.js'), load = (from, to, tag) => M.load('src/server/name-ask.js', anchored(src, from, to, tag), tag);
  const noEnd = load("if (!endedWell(rec, session)) return 'not now';", '', 'any-end'), w1 = world({ mod: noEnd }), s1 = w1.chat(); await talk(w1, s1, ZH, { ...GOOD, is_error: true }); ok(w1.lines.length === 1, 'without the look at how it ended, a failed turn asks', w1.lines.length);
  const noName = load("if (isNamed(session, st.words)) return over(session, 'named');", '', 'any-name'), w2 = world({ mod: noName }), s2 = w2.chat({ name: 'The harbour', _nameExplicit: true }); await talk(w2, s2); ok(w2.lines.length === 1, 'without the look at its name, one that somebody named is asked for', w2.lines.length);
  const noCount = load("if (st.tries >= TRIES) return over(session, 'no answer'); ", '', 'no-count'), w3 = world({ mod: noCount }), s3 = w3.chat(); for (let i = 0; i < 4; i++) { await talk(w3, s3); w3.t += 2 * N.ANSWER_MS; } ok(w3.lines.length === 4, 'without the count, each end asks again', w3.lines.length);
}
report();
