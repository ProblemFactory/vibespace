#!/usr/bin/env node
// WHAT A WRAPPER SAYS IN A CONVERSATION, IN THE READER'S LANGUAGE (主开发 r17960; data/bin/agy-wrapper.js and data/bin/acp-wrapper.js `notice`, `says`; src/acp-message-manager.js `SAID`; src/lib/notice-words.js
// `wrapperFactWords`). A notice that a person meets goes to the page as a code with its facts, and the page words it; its English stands beside it for a page or a hub that does not know the code. The REAL wrappers
// over the stand-in programs of the two «waits» worlds; the REAL hub's reader; the page's words over the three dictionaries.
//   ① Antigravity   ② an agent over the Agent Client Protocol   ③ what stands in English, each by its name   ④ what the page does not know
//   ⑤ the row of a turn's end, of every agent (`row`: the hub says which it is, `rowWords` says it)   ⑥ the card of a tool that Antigravity skipped (`skipped`, `skippedToolWords`)
// What is said of a pick in a chat of Antigravity: test-agy-waits-its-mode ⑧. On a real page, with the button of the sign-in: test-codex-waits-chrome ⑦.
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { agyWorld } from './lib/agy-waits-world.mjs';
import { acpWorld } from './lib/acp-waits-world.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const { ok, report } = checker();
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), CAPS = require(path.join(REPO, 'src/backend-caps.js')).BACKEND_CAPS;
const { REAL, redOf, scene, m1, m2, mode, show, is } = agyWorld('wrapper-words', CAPS.antigravity.modeOrder), acp = acpWorld('wrapper-words-acp');
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js')), { wrapperWords, rowWords, skippedToolWords, skippedToolAnswered } = await import(path.join(REPO, 'src/lib/notice-words.js'));
const [zh, ja] = await Promise.all(['zh', 'ja'].map(async (l) => (await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default));

/** the record as the hub draws it; and as a page reads that card: a sentence its dictionary has not stands there with a mark (`en` has them all) */
const card = (backend, rec) => { const mm = createMessageManager(backend, 's-1'), ops = []; mm.onOp((op) => ops.push(op)); mm.processLive(rec); return ops.find((op) => op.op === 'create')?.message.content[0] || {}; };
const tOf = (table) => (k, v) => ((table ? table[k] : k) ?? `!!${k}`).replace(/\{(\w+)\}/g, (x, name) => v?.[name] ?? x);
const page = (table) => { const t = tOf(table); return (backend, rec) => { const c = card(backend, rec); return wrapperWords(c.says, t, (of, k) => (table ? t(`${of}::${k}`) : k), backend) || c.text; }; };
const EN = page(null), ZH = page(zh), JA = page(ja);
const kindOf = (s, kind) => s.of('notice').filter((n) => n.noticeKind === kind), first = async (s, kind) => { await s.until(() => kindOf(s, kind).length > 0, `the notice ${kind}`); return kindOf(s, kind)[0]; };

const ID = 'c0000000-0000-4000-8000-00000000abcd', LINK = 'https://accounts.google.com/o/oauth2/auth?x=1', GONE = 'warning: --mode plan is not available for this account; continuing in the default mode.';
const ACCOUNT = scratch('wrapper-words-account'); fs.mkdirSync(path.join(ACCOUNT, '.gemini', 'antigravity-cli'), { recursive: true }); fs.writeFileSync(path.join(ACCOUNT, '.vibespace-agy-account'), '');
/** a command typed, a message steered, a Stop */
const acts = (file) => scene(file, {}, async (s) => {
  await s.piece({ ...m1, msgId: 'm0', text: '/usage' }); const slash = await first(s, 'slash-refused');
  await s.piece(m1); await s.begins(1); await s.piece(m2); await s.readOn(); await s.piece({ type: 'queue-op', op: 'steer', id: s.of('queue_changed').at(-1).items[0].id }); const steered = await first(s, 'steer-restart');
  await s.begins(2); await s.piece({ type: 'interrupt' }); const stopped = await first(s, 'stop-restart'), cut = () => s.of('prompt_end').filter((r) => r.stopReason === 'cancelled'); await s.until(() => cut().length > 1, 'the end of both turns'); return { notes: [slash, steered, stopped], end: cut().at(-1) };
});
/** a tool that was skipped is allowed: while its turn runs, or once nothing runs (`over`), or then while a message waits for a process in its own mode (`waits`) */
const allows = (file, kind, optionId, over = false, waits = false) => scene(file, { env: { HOME: ACCOUNT } }, async (s) => { await s.piece({ ...m1, text: 'deny' }); const press = await s.again(); if (over) await s.ends(); await s.piece(...(waits ? [mode('plan'), m2] : []), { ...press, optionId }); return { notes: [await first(s, kind)], ask: s.of('permission_request')[0] }; });
const says = (o, kind) => scene(REAL, o, async (s) => ({ notes: [await first(s, kind)] })), ends = (how) => scene(REAL, { env: { ENDS: how } }, async (s) => { await s.piece(m1); await s.begins(1); await s.dies(); return { notes: [await first(s, 'agent-exited')], end: s.of('prompt_end').at(-1) }; });
const LATER_IS = 'const later = !!(activePrompt || promptQueue.length)', resumed = says({ env: { AGY_WEBUI_RESUME_ID: ID }, before: (d) => { fs.mkdirSync(path.join(d, 'agy-conversation-modes')); fs.writeFileSync(path.join(d, 'agy-conversation-modes', `${ID}.json`), show({ mode: 'plan' })); } }, 'mode-resumed');
const [did, didRed, once, onceIdle, onceWaits, onceRed, waitsRed, rule, own, account, login, code, two, gone] = await Promise.all([acts(REAL), acts(redOf('no-code', [", { says: { code: 'agy-stopped' } });", ');'])),
  allows(REAL, 'soft-deny-retry', 'retry'), allows(REAL, 'soft-deny-retry', 'retry', true), allows(REAL, 'soft-deny-retry', 'retry', true, true), allows(redOf('not-asked-what-runs', [LATER_IS, 'const later = !!promptQueue.length']), 'soft-deny-retry', 'retry'), allows(redOf('not-asked-what-waits', [LATER_IS, 'const later = !!activePrompt']), 'soft-deny-retry', 'retry', true, true), allows(REAL, 'soft-deny-rule', 'rule'), resumed,
  says({ env: { SAYS: LINK, HOME: ACCOUNT } }, 'auth-required'), says({ env: { SAYS: LINK } }, 'auth-required'), ends('3'), ends('2'), says({ mode: 'plan', env: { SAYS: GONE } }, 'mode-unavailable')]);

console.log('① Antigravity: each sentence in the language of the page');
const LATER = 'It begins once what runs or waits now is done.', MET = { 'a command typed': did.notes?.[0], 'a message steered': did.notes?.[1], 'a Stop': did.notes?.[2], 'allowed once, a turn runs': once.notes?.[0], 'allowed once, nothing runs': onceIdle.notes?.[0], 'allowed for good': rule.notes?.[0],
  'started again in its own mode': own.notes?.[0], 'the account is not signed in': account.notes?.[0], 'the login is not signed in': login.notes?.[0], 'it ended with a code': code.notes?.[0], 'it refused a line': two.notes?.[0], 'it says the mode is not to be had': gone.notes?.[0] };
/** no word of English but names, and what the record names itself */
const named = (n) => [...Object.values(n.says || {}), GONE].filter((v) => typeof v === 'string' && v.length > 2).sort((a, b) => b.length - a.length), foreign = (n, line) => named(n).reduce((x, v) => x.split(v).join(''), line).replace(/Antigravity|Google|ACP|agy-wrapper\.log|`agy`|\bagent\b/g, '').match(/!!|[a-z]{2,}/i)?.[0];
const judged = (backend, met) => Object.entries(met).map(([what, n]) => { if (!n) return { what, none: true }; const [e, z, j] = [EN, ZH, JA].map((p) => p(backend, n)); return { what, code: n.says?.code, e, z, j, text: n.text, bad: [foreign(n, z), foreign(n, j)].filter(Boolean), same: new Set([e, z, j]).size < 3 }; });
const a = judged('antigravity', MET), OWN_WORDS = ['agy-own-mode'], DOOR = 'the account is not signed in';
ok(a.every((r) => !r.none && r.code && !r.bad.length && !r.same), `twelve notices of the wrapper, and no English word on a Chinese or a Japanese page:\n    ${a.map((r) => `${r.what}: ${r.z}`).join('\n    ')}\n    ${a.map((r) => r.j).join('\n    ')}`, show({ a: a.filter((r) => r.none || !r.code || r.bad.length || r.same), threw: [did, didRed, once, onceIdle, onceWaits, onceRed, waitsRed, rule, own, account, login, code, two, gone].map((x) => x.threw).filter(Boolean) }));
ok(a.filter((r) => r.what !== DOOR && !OWN_WORDS.includes(r.code)).every((r) => r.e === r.text), 'an English page says what the record says, word for word', show(a.filter((r) => r.e !== r.text).map(({ e, text }) => ({ e, text }))));
const o = a.find((r) => r.code === 'agy-own-mode') || {}, s1 = a.find((r) => r.what === DOOR) || {};
ok(/own mode: Plan only — read and propose, change nothing \(/.test(o.e) && /own mode: plan \(/.test(o.text) && /⋯/.test(s1.text) && !/⋯|→/.test(s1.e + s1.z + s1.j) && s1.e.includes('Manage agents'), `…but a mode in its menu's words, and an account's sign-in, whose button is beside it: «${o.e}» «${s1.e}»`, show({ o, s1 }));
const told = (r) => [r.notes?.[0]?.says?.later, String(r.notes?.[0]?.text).endsWith(LATER)];
ok(is([once, onceWaits, rule, onceIdle].map(told), [[true, true], [true, true], [true, true], [false, false]]) && is([onceRed, waitsRed].map(told), [[false, false], [false, false]]), `what is allowed while something runs, or waits, begins behind it, and it is said: «${LATER}»; RED (one of the two is not asked): nothing is said of it`, show({ once, onceWaits, onceIdle, onceRed, waitsRed }));
const plain = didRed.notes?.[2];
ok(!!plain && !plain.says && ZH('antigravity', plain) === plain.text && plain.text === did.notes?.[2]?.text, `RED (a wrapper that sends no code, as one from before this): the page shows its text: «${plain?.text}»`, show(didRed));

console.log('② an agent over the Agent Client Protocol');
const applied = acp.scene(acp.REAL, {}, async (s) => { const said = () => s.said('command_applied'); for (const [i, f] of [acp.mode('plan'), acp.model('m-b'), acp.effort('max'), acp.effort('')].entries()) { await s.piece(f); await s.until(() => said().length > i, `the answer to pick ${i + 1}`); } return { notes: said() }; }), p = await applied;
const b = judged('opencode', Object.fromEntries(['a mode', 'a model', 'an effort', 'no effort'].map((k, i) => [k, p.notes?.[i]])));
ok(b.every((r) => !r.none && r.code && !r.bad.length && (r.what === 'a model' || !r.same)), `a pick that was taken, and an effort that is put back to none:\n    ${b.flatMap((r) => [r.e, r.z, r.j]).join('\n    ')}`, show({ b, threw: p.threw }));
ok(is(b.map((r) => r.text), ['Mode → plan', 'Model → m-b', 'Effort → max', b[3].e]) && b[0].e === 'Mode: Plan only — read and propose, change nothing.' && b[0].z.includes('仅规划') && b[2].z === '推理强度：最高。', 'the value in the words of its menu; the record beside it as before', show(b));

console.log('③ what stands in English');
/** each call of `notice` in a source: its kind (or the name that holds it), and whether it names facts for the page */
const callsOf = (src) => { const out = []; for (let i = src.indexOf('notice('); i >= 0; i = src.indexOf('notice(', i + 1)) {
  if (/[\w.]$|function $/.test(src.slice(Math.max(0, i - 9), i))) continue;
  const args = ['']; const open = ['(']; let j = i + 7;
  for (; open.length && j < src.length; j++) { const c = src[j], q = open.at(-1); if (c === '\\') { args[args.length - 1] += c + src[++j]; continue; }
    if ("'\"`".includes(q)) { if (c === q) open.pop(); else if (q === '`' && c === '$' && src[j + 1] === '{') { open.push('{'); args[args.length - 1] += c; j++; } } else if ("'\"`".includes(c) || '([{'.includes(c)) open.push(c); else if (')]}'.includes(c)) open.pop(); else if (c === ',' && open.length === 1) { args.push(''); continue; }
    if (open.length) args[args.length - 1] += src[j]; }
  out.push({ kind: (args[2] || '').trim().replace(/^'|'$/g, ''), coded: /says:|sandbox:|afterError:|jump:|pick:|modeNotHad:|mayAllowMore:/.test(args[3] || '') }); } return out; };
const NEVER = 'a fault of the pipe or of a start, which the hub stops before it', RARE = 'a race at an end or a restart', WRONG = 'no menu and no button asks for it';
/** each kind that stands in English: how many calls of it, and why */
const LEFT = { 'data/bin/agy-wrapper.js': { 'lost-input': [2, NEVER], 'spawn-failed': [2, NEVER], 'child-error': [1, NEVER], 'handler-error': [1, NEVER], 'unknown-verb': [1, WRONG], stale: [1, WRONG], unsupported: [2, 'a setting that no menu offers; a picture that could not be laid down for it: its type, its size, the disk'], 'agent-error': [1, RARE], 'soft-deny-late': [1, RARE],
  'soft-deny-ended': [1, RARE], subagents: [3, 'a start that no card could be made for'], 'soft-deny-rule-failed': [1, 'the account\'s own settings file is damaged'], 'agy-error': [2, 'the vendor\'s words alone'] },
'data/bin/acp-wrapper.js': { 'lost-input': [2, NEVER], 'spawn-failed': [2, NEVER], 'child-error': [1, NEVER], 'handler-error': [1, NEVER], 'boot-failed': [1, NEVER], 'unknown-verb': [1, WRONG], stale: [1, WRONG], noticeKind: [1, 'a pick that was not taken: the window that pressed is told in the same words'], rejected: [1, 'the same, asked twice'], unsupported: [1, 'a picture for an agent that takes none'],
  'deny-cancelled': [1, 'an agent that offers no «reject»'], 'agent-exited': [1, 'a start that failed'], 'no-load': [1, 'an agent that opens no conversation again'] } };
const bare = (rel, src) => { const had = {}; for (const c of callsOf(src)) if (!c.coded) had[c.kind] = (had[c.kind] || 0) + 1; return [...new Set([...Object.keys(LEFT[rel]), ...Object.keys(had)])].filter((k) => had[k] !== LEFT[rel][k]?.[0]).map((k) => `${k}: ${had[k] || 0}, listed ${LEFT[rel][k]?.[0] || 0}`); };
const srcs = Object.keys(LEFT).map((rel) => [rel, fs.readFileSync(path.join(REPO, rel), 'utf8')]), read = srcs.map(([rel, src]) => bare(rel, src)), n = srcs.map(([, src]) => callsOf(src).length);
const plus = (line) => bare('data/bin/agy-wrapper.js', `${srcs[0][1]}\nfunction more(x) { ${line} }\n`), planted = [plus("notice('info', `one more (${x ? `a, ${x}` : 'b'}), said`, 'one-more');"), plus("notice('error', 'one more of its kind', 'stale');")];
ok(n[0] > 25 && n[1] > 15 && read.every((r) => !r.length) && planted.every((r) => r.length === 1) && /^one-more: 1,/.test(planted[0][0]) && /^stale: /.test(planted[1][0]), `a notice that goes to the page without its facts is one of ${Object.values(LEFT).map((l) => Object.keys(l).length).join(' and ')} kinds, each named here with its reason and counted (${n.join(' and ')} calls read); RED (one more is written, of a new kind and of a listed one): ${planted.flat().join(' · ')}`, show({ read, planted, n }));
/** each code that the two send as `says`: the hub hands it on, and the page has a sentence for it */
const codes = [...new Set(srcs.flatMap(([, src]) => [...src.matchAll(/says: \{ code: '([\w-]+)'/g)].map((m) => m[1])))], worded = (code) => { const c = card('antigravity', { ...did.notes?.[2], says: { code, what: 'model', value: 'x', of: 'login' } }).says; return !!c && !!wrapperWords(c, (k) => k, null, 'antigravity'); };
ok(codes.length > 10 && codes.every(worded) && !worded('agy-not-there'), `the ${codes.length} codes they send: the hub hands each on and the page words it; RED (a code that is in no table): neither`, show(codes.filter((c) => !worded(c))));

console.log('④ what the page does not know, and what is carried');
const stop = did.notes?.[2] || {}, like = (x) => card('antigravity', { ...stop, says: x }), en = (k) => k;
ok(!like({ code: 'agy-new' }).says && !like({ code: 'constructor' }).says && !like('x').says && like({ code: 'agy-new' }).text === stop.text && wrapperWords({ code: 'agy-new' }, en) === null && wrapperWords({ code: 'acp-pick', what: 'toString', value: 'x' }, en) === null, 'a code or a setting that is not in the table: the English', show([like({ code: 'agy-new' }), like({ code: 'constructor' })]));
const long = like({ code: 'agy-rule', rule: 'r'.repeat(5000), tool: { x: 1 }, later: 'yes', more: 'x' }).says;
ok(is(long, { code: 'agy-rule', rule: 'r'.repeat(300) }), 'each fact at its length, and none but those of its code', show(long));

console.log('⑤ the row of a turn\'s end');
/** a message to an account that is not signed in; an agent over the protocol that ends in a turn; a tool is skipped where no rule can be offered (the machine's own login) */
const NO_SAYS = redOf('no-reason-sent', [", says: { code: 'agy-exited', exit: String(signal || code) } }", ' }']);
const [out, over, bare1, exitRed] = await Promise.all([scene(REAL, { env: { SAYS: LINK, STAYS: '1' } }, async (s) => { await first(s, 'auth-required'); await s.piece(m1); await s.until(() => s.of('prompt_end').length > 0, 'the end of a turn that could not begin'); return { end: s.of('prompt_end')[0] }; }),
  acp.scene(acp.REAL, {}, async (s) => { await s.piece(acp.m1); await s.begins(1); await s.dies(); return { end: s.of('prompt_end').at(-1) }; }), scene(REAL, {}, async (s) => { await s.piece({ ...m1, text: 'deny' }); await s.again(); return { ask: s.of('permission_request')[0] }; }),
  scene(NO_SAYS, { env: { ENDS: '3' } }, async (s) => { await s.piece(m1); await s.begins(1); await s.dies(); return { end: s.of('prompt_end').at(-1) }; })]);
const codex = (payload) => ({ type: 'event_msg', payload: { turn_id: 't-1', ...payload } }), claude = (subtype, more = {}) => ({ type: 'result', subtype, is_error: true, ...more }), ended = (stopReason, error = null) => ({ ...over.end, stopReason, error }), WORDS = 'the quota of today is used up';
const REFUSED = 'The agent refused to continue (this prompt and everything after it is dropped from its context)', ROWS = [
  ['a Stop, Antigravity', 'antigravity', did.end, 'Interrupted', '已中断', '中断しました'], ['a Stop, an ACP agent', 'opencode', ended('cancelled'), 'Interrupted', '已中断', '中断しました'], ['a Stop, Codex', 'codex', codex({ type: 'turn_aborted' }), 'Interrupted', '已中断', '中断しました'], ['a Stop, Claude', 'claude', claude('error_during_execution'), 'Interrupted', '已中断', '中断しました'],
  ['it ended by itself', 'antigravity', code.end, 'Error: Antigravity exited (3)', '错误：Antigravity 已退出（3）', 'エラー：Antigravity が終了しました（3）'], ['it is not signed in', 'antigravity', out.end, 'Error: Antigravity is not signed in', '错误：Antigravity 没有登录', 'エラー：Antigravity はサインインしていません'], ['an ACP agent ended', 'opencode', over.end, 'Error: agent exited (0)', '错误：agent 已退出（0）', 'エラー：agent が終了しました（0）'],
  ['its own words', 'opencode', ended('error', { message: WORDS }), `Error: ${WORDS}`, `错误：${WORDS}`, `エラー：${WORDS}`], ['its own words, Codex', 'codex', codex({ type: 'task_failed', error: WORDS }), `Error: ${WORDS}`, `错误：${WORDS}`, `エラー：${WORDS}`], ['no words, Codex', 'codex', codex({ type: 'task_failed' }), 'Error', '错误', 'エラー'], ['its own words, Claude', 'claude', claude('error_during_execution', { result: WORDS }), `Interrupted: ${WORDS}`, `已中断：${WORDS}`, `中断しました：${WORDS}`],
  ['too many turns', 'claude', claude('error_max_turns'), 'Max turns reached', zh['Max turns reached'], ja['Max turns reached']], ['the budget', 'claude', claude('error_max_budget_usd'), 'Budget exceeded', zh['Budget exceeded'], ja['Budget exceeded']], ['it refused', 'opencode', ended('refusal'), REFUSED, zh[REFUSED], ja[REFUSED]],
  ['its tokens', 'opencode', ended('max_tokens'), 'Stopped: the agent hit its token limit for this turn', zh['Stopped: the agent hit its token limit for this turn'], ja['Stopped: the agent hit its token limit for this turn']], ['its requests', 'opencode', ended('max_turn_requests'), 'Stopped: the agent hit its per-turn request limit', zh['Stopped: the agent hit its per-turn request limit'], ja['Stopped: the agent hit its per-turn request limit']], ['a reason of its own', 'opencode', ended('paused'), 'Stopped: paused', '已停止：paused', '停止：paused']];
const T = [null, zh, ja].map(tOf), rowOf = (backend, rec) => { const b = rec ? card(backend, rec) : {}; return { b, said: T.map((t) => rowWords(b, t)), asText: T.map((t) => rowWords({ ...b, row: undefined }, t)) }; }, rows = ROWS.map(([what, backend, rec, ...want]) => ({ what, want, ...rowOf(backend, rec) }));
ok(rows.every((r) => r.b.text === r.want[0] && is(r.said, r.want) && r.want.every(Boolean) && new Set(r.want).size === 3), `${rows.length} rows, each in the language of the page, the program's own words as they are; an English page as the record:\n    ${rows.map((r) => `${r.what}: ${r.said.join(' · ')}`).join('\n    ')}`, show(rows.filter((r) => r.b.text !== r.want[0] || !is(r.said, r.want)).concat([did, code, out, over].filter((x) => x.threw))));
const none = rowOf('opencode', ended('error', {})), exitRow = rowOf('antigravity', exitRed.end);
ok(none.b.text === 'Error: prompt failed' && none.said[0] === 'Error: the turn failed, and no reason was given' && none.said.every((x) => x && !x.includes('prompt failed') && !x.startsWith('!!')), `a turn that failed with no reason: ${none.said.join(' · ')}`, show(none));
ok(exitRow.said[1] === '错误：Antigravity exited (3)' && rows.every((r) => r.asText.every((x) => x === null)) && ['agy-new', 'constructor', 7, null].every((x) => rowWords({ text: 'Interrupted', row: { code: x } }, T[1]) === null) && rowWords({ text: 'Halted', row: { code: 'interrupted' } }, T[1]) === null, `RED (a wrapper that sends no reason): «${exitRow.said[1]}»; a card without \`row\`, as one from before this, a row that the page does not know, and a head that is not that row's: the text stands`, show({ exitRow, threw: exitRed.threw }));

console.log('⑥ the card of a tool that was skipped');
const askOf = (rec) => { const mm = createMessageManager('antigravity', 's-1'), ops = []; mm.onOp((op) => ops.push(op)); mm.processLive(rec); return ops.map((op) => op.fields?.permission || op.message?.permission).filter(Boolean).at(-1) || {}; };
const asks = [rule.ask, bare1.ask].map((rec) => { const p1 = rec ? askOf(rec) : {}; return { p1, says: T.map((t) => skippedToolWords(p1.skipped, t)) }; }), left = (w) => [w.head, ...Object.values(w.names), ...w.does].map((x) => foreign({ says: { a: 'run_command(ls)', b: 'run_command' } }, x)).filter(Boolean);
ok(is(asks.map(({ p1 }) => p1.skipped), [{ tool: 'run_command', rule: 'run_command(ls)' }, { tool: 'run_command' }]) && asks.every(({ p1, says: [e, z, j] }) => is(p1.options.map((o) => e.names[o.optionId]), p1.options.map((o) => o.name)) && p1.options.every((o) => z.names[o.optionId] && j.names[o.optionId]) && !left(z).length && !left(j).length && e.does.length === p1.options.length - 1),
  `its head, its buttons (in English the wrapper's own names) and what each «Allow» does:\n    ${asks[0].says.map((w) => w && [w.head, ...Object.values(w.names), ...w.does].join(' | ')).join('\n    ')}`, show({ asks, left: asks.map(({ says: w }) => w.slice(1).map((x) => x && left(x))), threw: [rule.threw, bare1.threw] }));
const nameless = skippedToolWords({ tool: '' }, T[1]).head, old = askOf({ ...bare1.ask, skipped: undefined }), far = askOf({ ...bare1.ask, skipped: { tool: 't'.repeat(5000), rule: 'r'.repeat(5000), more: 1 } }).skipped;
ok(nameless === 'Antigravity 跳过了一个工具：它需要批准' && !('skipped' in old) && old.options.length === 2 && skippedToolWords(old.skipped, T[1]) === null && is(far, { tool: 't'.repeat(120), rule: 'r'.repeat(300) }), `a tool without a name: «${nameless}»; a card of a wrapper from before this is drawn as it was; each fact at its length`, show({ nameless, old, far }));
// …it never ran, and nothing else says that it ended: with the answer its card is over, whatever the answer was
const CARDS = 'src/acp-message-manager.js', opened = require(mutantCopies('wrapper-words-cards', REPO).write(CARDS, anchored(fs.readFileSync(path.join(REPO, CARDS), 'utf8'), "over = !!m && !!p.permission.skipped && m.status === 'pending';", 'over = false;', 'over')));
const answered = (mm, ask, optionId, optionKind) => { const ops = []; mm.onOp((op) => ops.push(op)); mm.processLive(ask); const was = mm.messages.at(-1).status; mm.processLive({ type: ask.type, kind: 'permission_resolved', ts: ask.ts, requestId: ask.requestId, outcome: 'selected', optionId, optionKind }); return [was, mm.messages.at(-1).status, mm.messages.at(-1).permission.resolved, ops.at(-1).fields?.status || null].join(); };
const over1 = [['skip', 'reject_once'], ['retry', 'allow_once']].map((a) => answered(createMessageManager('antigravity', 's-1'), rule.ask, ...a)), overOld = answered(createMessageManager('antigravity', 's-1'), { ...rule.ask, skipped: undefined }, 'skip', 'reject_once'), overRed = answered(new opened.AcpMessageManager('s-1'), rule.ask, 'skip', 'reject_once');
ok(is(over1, ['pending,complete,denied,complete', 'pending,complete,allowed,complete']) && overOld === 'pending,pending,denied,' && overRed === overOld, `its card is over with the answer: ${over1.join(' · ')}; an agent's own request waits for that agent's word; RED (the answer alone): ${overRed}`, show({ over1, overOld, overRed }));
// …and the page that pressed writes the same on its own card at the press, before any word of the hub's: it folds its cards in that moment, and one that is not over counts there as a tool that runs
const PAGE = 'src/lib/chat-renderers.js', { ChatRenderers } = await import(path.join(REPO, PAGE)), slow = await import(mutantCopies('wrapper-words-press', REPO).write(PAGE, anchored(anchored(fs.readFileSync(path.join(REPO, PAGE), 'utf8'), "if (msg.permission.skipped) msg.status = 'complete';", '', 'press'), "from 'marked';", `from ${JSON.stringify(import.meta.resolve('marked'))};`, 'marked'), 'press', { esm: true }));
const pressed = (Of, permission, optionId) => {
  const did = [], msg = { role: 'tool', status: 'pending', permission: { ...structuredClone(permission), resolved: null } }, was = globalThis.document; let row = null;
  globalThis.document = { createElement: () => ({ dataset: {}, querySelectorAll: () => (row = msg.permission.options.map((o) => ({ dataset: { optionId: String(o.optionId) }, addEventListener(_, f) { this.press = f; } }))) }) };
  try { Object.assign(Object.create(Of.prototype), { ws: { send: (f) => did.push(`sent ${f.optionId}`) }, sessionId: 's-1', _onPermissionResolve: () => did.push(`folds as ${msg.status}`) }).renderPermissionOverlay({ querySelector: () => null }, msg); row.find((b) => b.dataset.optionId === optionId).press(); } finally { globalThis.document = was; }
  return [...did, msg.status, msg.permission.resolved].join(', ');
};
const press = ['retry', 'skip'].map((id) => pressed(ChatRenderers, asks[0].p1, id)), pressOwn = pressed(ChatRenderers, { ...asks[0].p1, skipped: undefined }, 'retry'), pressRed = pressed(slow.ChatRenderers, asks[0].p1, 'retry');
ok(is(press, ['sent retry, folds as complete, complete, allowed', 'sent skip, complete, denied']) && pressOwn === 'sent retry, folds as pending, pending, allowed' && pressRed === pressOwn, `and at the press on the page that pressed: ${press.join(' · ')}; an agent's own request as before; RED (left to the hub's word): ${pressRed}`, show({ press, pressOwn, pressRed }));
// …what a page is sent of it, each piece as it stands at that moment: the card with its ask, for a card without one is a tool that runs
const apart = require(mutantCopies('wrapper-words-whole', REPO).write(CARDS, anchored(fs.readFileSync(path.join(REPO, CARDS), 'utf8'), 'whole = isNew && !!rec.skipped;', 'whole = false;', 'whole')));
const sentOf = (mm, ask) => { const ops = []; mm.onOp((op) => { const m = op.message; ops.push([op.op, m ? m.status : Object.keys(op.fields || {}).join('+'), (m || op.fields)?.permission?.skipped?.tool || 'no word of it'].join(' ')); }); mm.processLive(ask); return ops.join(', '); };
const whole = sentOf(createMessageManager('antigravity', 's-1'), rule.ask), wholeRed = sentOf(new apart.AcpMessageManager('s-1'), rule.ask), theirs = sentOf(createMessageManager('antigravity', 's-1'), { ...rule.ask, skipped: undefined });
ok(whole === 'create pending run_command' && wholeRed === 'create pending no word of it, edit permission run_command' && theirs === 'create pending no word of it, edit permission no word of it', `one piece: ${whole}; RED (the card, then its ask): ${wholeRed}; an agent's own request as before`, show({ whole, wholeRed, theirs }));
const kept = { ...asks[0].p1, resolved: 'denied' }, after = ['skip', 'retry', 'rule', 'constructor', null].map((id) => T.map((t) => skippedToolAnswered({ ...kept, selectedOptionId: id }, t('Denied'), t))), wants = T.map((t) => skippedToolWords(kept.skipped, t));
ok(is(after, ['skip', 'retry', 'rule', null, null].map((id) => wants.map((w, i) => `${w.head} — ${id ? w.names[id] : T[i]('Denied')}`))) && skippedToolAnswered({ resolved: 'denied', selectedOptionId: 'skip' }, 'Denied', T[1]) === null && skippedToolAnswered(null, 'Denied', T[1]) === null, `and once it is answered it says what became of the tool: ${after[0].join(' · ')}`, show({ after }));
report();
