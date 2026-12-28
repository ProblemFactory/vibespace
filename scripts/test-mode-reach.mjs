#!/usr/bin/env node
// test-mode-reach — HOW FAR A TOOL OF VIBESPACE MAY GO BY THE CONVERSATION'S PERMISSION MODE, THE ONE FUNCTION (src/mode-reach.js; the owner 2026-12-23, 主开发 r16807, lane
// bl-storage). PURE: nothing is started, nothing is written. The doors that ask it: scripts/test-mode-doors.mjs.
//   ① the table for the four programs, written out here in words, with the door's own fact beside each mode: was the program handed this command as allowed
//   ② Codex: its one table (src/codex-permission-table.js) is read, not typed; what its wrapper states goes before what was picked; a machine where its sandbox does not work
//   ③ the census: every mode the product lists or shows ANYWHERE ELSE has an answer; a mode nobody knows is not known
//   ④ of a live conversation's record: what the door hands over, and which command the program was handed
//   ⑤ the refusal's words
//   ⑥ the job a person was shown (src/job-shown.js): its words, read as the tool reads them, held against the body that came
//   Each rule beside a copy without it (RED)
// Run: node scripts/test-mode-reach.mjs
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const REL = 'src/mode-reach.js', R = require(path.join(REPO, REL)), RULES = require(path.join(REPO, 'src/agent-tool-rules.js')), CP = require(path.join(REPO, 'src/codex-permission-table.js')), CAPS = 'src/backend-caps.js', { capsOf, BACKEND_CAPS } = require(path.join(REPO, CAPS));
const MUT = mutantCopies('mode-reach', REPO), copy = (a, b, tag) => MUT.load(REL, anchored(text(REL), a, b, tag), tag);
const MODES_OF = (M, backend, rows, o = {}) => rows.map(([mode]) => M.modeReach({ backend, mode, ...o }).reach);

// ── ① ── [mode, handed as allowed, held back and its line shows the whole, held back and its line shows an id only]
const CLAUDE = [
  ['', 'folder', 'own', 'own'], ['default', 'folder', 'own', 'own'], ['manual', 'folder', 'own', 'own'], ['acceptEdits', 'folder', 'own', 'own'], ['dontAsk', 'folder', 'own', 'own'],
  ['auto', 'folder', 'own', 'folder'], ['plan', 'nothing', 'own', 'nothing'], ['bypassPermissions', 'own', 'own', 'own'],
];
const OPENCODE = [['build', 'folder'], ['plan', 'nothing']];
const AGY = [['accept-edits', 'own'], ['request-review', 'own'], ['auto', 'folder'], ['plan', 'nothing'], ['bypassPermissions', 'own'], ['always-proceed', 'own']];
const CLAUDE_AT = [{ held: false }, { held: true, seen: true }, { held: true, seen: false }];
const claudeOff = (M) => CLAUDE.flatMap(([mode, ...want]) => CLAUDE_AT.map((at, i) => [mode, JSON.stringify(at), M.modeReach({ backend: 'claude', mode, ...at }).reach, want[i]]).filter((x) => x[2] !== x[3]).map((x) => x.slice(0, 3).join(' ')));

console.log('① the table, by the program and by what it was handed');
{
  ok(same(claudeOff(R), []) && CLAUDE.length === 8, 'Claude: handed a command as allowed it asks nobody, so the mode\'s promise is the door\'s to keep (the folder; Plan: nothing); held back, it asks or refuses by itself and the door adds nothing; the check of Auto and of Plan answers only where it sees the whole command', claudeOff(R));
  ok(CLAUDE_AT.every((at) => CLAUDE.every(([mode]) => R.modeReach({ backend: 'claude', mode, terminal: true, ...at }).reach === R.modeReach({ backend: 'claude', mode, ...at }).reach)), 'a Claude terminal is answered by the same row: its mode is the flag it was started with');
  const blind = copy("(r.asks === 'held' || (r.asks === 'seen' && seen))", 'true', 'auto-sees-all'), byMode = copy('(held && (', '((', 'by-the-mode-alone'), never = copy("r.asks === 'every' || (held && (r.asks === 'held' || (r.asks === 'seen' && seen)))", 'false', 'asks-nobody');
  ok(claudeOff(blind).includes('auto {"held":true,"seen":false} own'), 'RED (what Auto\'s check sees is not asked, in a copy): a stored command goes as its own', claudeOff(blind));
  ok(claudeOff(byMode).includes('plan {"held":false} own'), 'RED (the mode alone, the door\'s fact not asked, in a copy): in Plan a command nobody asked about goes as the program\'s own', claudeOff(byMode));
  ok(claudeOff(never).includes('plan {"held":true,"seen":true} nothing'), 'RED (that the program asks is not asked, in a copy): a person who said yes to the program is refused by us behind it', claudeOff(never));
  const plain = MUT.write(CAPS, anchored(text(CAPS), "plan: reachRow('nothing', 'seen')", "plan: reachRow('nothing', 'held')", 'plan-asks'), 'plan-asks'), asks = copy("require('./backend-caps.js')", `require(${JSON.stringify(plain)})`, 'over-plan-asks');
  ok(same(claudeOff(asks), ['plan {"held":true,"seen":false} own']), 'RED (Plan taken for a mode that asks about each command, in a copy): a command whose line shows an id alone goes as the program\'s own', claudeOff(asks));
  // its agent goes into a plan by itself inside a turn: the word stands before the mode the run is on, a run whose person chose never to be asked but
  const planning = (M, o = {}) => CLAUDE.map(([mode]) => { const r = M.modeReach({ backend: 'claude', mode, said: { mode: 'plan' }, ...o }); return `${mode} ${r.reach} ${r.mode}${r.itself ? ' itself' : ''}`; }), wide = 'bypassPermissions own bypassPermissions';
  const want = (reach) => CLAUDE.map(([mode]) => (mode === 'bypassPermissions' ? wide : `${mode} ${reach} plan${mode === 'plan' ? '' : ' itself'}`));
  ok(same(planning(R), want('nothing')) && same(planning(R, { held: true }), want('own')), 'Claude\'s agent in a plan of its own: what nobody was asked about changes nothing, whatever mode the run is on, and what Claude asks about is its own as in every plan; where a person chose never to be asked, that stands', planning(R));
  const unheard = copy('caps && caps.within && ', 'false && ', 'its-own-plan-unread'), over = copy("!(own(rows, m) && rows[m].reach === 'own') ?", 'true ?', 'its-own-plan-over-all');
  ok(planning(unheard).includes('acceptEdits folder acceptEdits') && planning(over).includes('bypassPermissions nothing plan itself'), 'RED (that word not read; read over the mode in which nobody is asked, in copies): a conversation that plans changes something, or one that asks for nothing is stopped', [planning(unheard), planning(over)]);
  ok(same(MODES_OF(R, 'opencode', OPENCODE), OPENCODE.map((x) => x[1])), 'OpenCode: no rule that asks is handed to it: Build is its folder, Plan is nothing', MODES_OF(R, 'opencode', OPENCODE));
  ok(OPENCODE.every(([mode]) => R.modeReach({ backend: 'opencode', mode, terminal: true }).reach === 'unknown') && R.modeReach({ backend: 'opencode', mode: '' }).reach === 'unknown' && R.modeReach({ backend: 'opencode', mode: '', said: { mode: 'plan' } }).reach === 'unknown', '…and in a terminal, which is handed no mode, it is not known; nor before its agent named one');
  ok(same(MODES_OF(R, 'antigravity', AGY), AGY.map((x) => x[1])) && same(MODES_OF(R, 'antigravity', AGY, { held: true }), AGY.map((x) => x[1])), 'Antigravity: a mode that skips a command until a person allows it answers for each of them; its Auto is the folder', MODES_OF(R, 'antigravity', AGY));
  const agy = (mode, named, M = R) => M.modeReach({ backend: 'antigravity', mode, said: { mode: named } });
  ok(agy('', 'plan').reach === 'nothing' && agy('', 'auto').reach === 'folder' && agy('', 'always-proceed').reach === 'own' && ['accept-edits', 'always-proceed', 'bypassPermissions'].every((named) => agy('plan', named).reach === 'nothing' && agy('plan', named).mode === 'plan'), 'Antigravity\'s own word counts where no mode was picked; a picked one stands before it, for that word may be the setting saved there', [agy('', 'plan'), agy('', 'always-proceed'), agy('plan', 'always-proceed')]);
  // the mode a start's own arguments name where none was picked: for a program whose terminal says no other word (its start hands it: scripts/test-mode-doors.mjs)
  const own = (mode, named, o = {}, M = R) => M.modeReach({ backend: 'claude', mode, said: { named }, ...o }), rows = ['', 'default', 'acceptEdits', 'auto', 'plan', 'bypassPermissions'];
  ok(rows.every((n) => same(own('', n), R.modeReach({ backend: 'claude', mode: n })) && own('', n, { terminal: true }).reach === R.modeReach({ backend: 'claude', mode: n, terminal: true }).reach) && own('plan', 'bypassPermissions').reach === 'nothing' && R.modeReach({ backend: 'claude', mode: '', said: { named: 'auto', mode: 'plan' } }).itself === true && own('', 'aWordNobodyKnows').reach === 'unknown', 'the mode its own arguments name is answered by that mode\'s row where none was picked; a picked one goes before it, a plan of its agent\'s own before both, and a word nobody knows is not known', rows.map((n) => own('', n)));
  const unnamed = copy(' || word(said && said.named);', ';', 'its-arguments-unread');
  ok(own('', 'bypassPermissions', { terminal: true }, unnamed).reach === 'folder' && own('', 'plan', { terminal: true }, unnamed).reach === 'folder', 'RED (that word not read, in a copy): a terminal started in Plan by its own arguments changes its folder, and one never to be asked is held to it', own('', 'plan', { terminal: true }, unnamed));
  const deaf = copy("m || (caps && caps.named ? word(said && said.mode) : '')", 'm', 'its-word-unread'), first = copy("m || (caps && caps.named ? word(said && said.mode) : '')", "(caps && caps.named ? word(said && said.mode) : '') || m", 'its-word-first');
  ok(agy('', 'plan', deaf).reach === 'unknown' && agy('plan', 'always-proceed', first).reach === 'own', 'RED (its own word not read; read before the picked mode, in copies): a conversation in Plan passes', [agy('', 'plan', deaf), agy('plan', 'always-proceed', first)]);
}

console.log('② Codex, by its one table and by what its wrapper states');
{
  // the approval and the sandbox of each mode are src/codex-permission-table.js's; what each sandbox means stands here in words
  const MEANS = { 'read-only': 'nothing', 'workspace-write': 'folder', 'danger-full-access': 'own' };
  ok(same(Object.keys(CP.CODEX_POLICY_TYPES), Object.keys(MEANS)) && same({ ...R.SANDBOX_REACH }, MEANS), 'each sandbox the table knows has its answer, and no other word has one', R.SANDBOX_REACH);
  const wrong = (M) => Object.keys(CP.CODEX_MODES).filter((m) => M.modeReach({ backend: 'codex', mode: m }).reach !== MEANS[CP.codexPermissionOf(m).sandbox]);
  ok(same(wrong(R), []) && R.modeReach({ backend: 'codex', mode: '' }).reach === 'folder' && ['default', 'read-only', 'safe-yolo', 'yolo'].map((m) => R.modeReach({ backend: 'codex', mode: m }).reach).join() === 'folder,nothing,folder,own', 'the four modes, by the sandbox their row in that table names', wrong(R));
  // the table changed: the function answers by it. A copy that types the row does not
  const moved = MUT.write('src/codex-permission-table.js', anchored(text('src/codex-permission-table.js'), "'safe-yolo': row('on-failure', 'workspace-write')", "'safe-yolo': row('on-failure', 'read-only')", 'the row moved'), 'the-row-moved');
  const reads = MUT.load(REL, anchored(text(REL), "require('./codex-permission-table.js')", `require(${JSON.stringify(moved)})`, 'over the moved row'), 'over-the-moved-row');
  const typed = MUT.load(REL, anchored(anchored(text(REL), "require('./codex-permission-table.js')", `require(${JSON.stringify(moved)})`, 'typed over the moved row'), '? codexPermissionOf(mode) :', "? { default: { approval: 'on-request', sandbox: 'workspace-write' }, 'read-only': { approval: 'never', sandbox: 'read-only' }, 'safe-yolo': { approval: 'on-failure', sandbox: 'workspace-write' } }[mode] || {} :", 'the row typed'), 'typed-over-the-moved-row');
  ok(reads.modeReach({ backend: 'codex', mode: 'safe-yolo' }).reach === 'nothing' && typed.modeReach({ backend: 'codex', mode: 'safe-yolo' }).reach === 'folder', 'a row changed in that table changes the answer; RED (the row typed here again, in a copy): it does not');
  const at = (o, M = R) => M.modeReach({ backend: 'codex', mode: 'default', ...o }), said = (sandbox, approval = 'on-request') => ({ sandbox, approval });
  ok(at({ said: said('read-only'), pick: { sandbox: 'danger-full-access' } }).reach === 'nothing' && at({ mode: 'read-only', said: said('workspace-write') }).reach === 'folder' && at({ mode: 'yolo', said: said('read-only') }).reach === 'nothing', 'what the wrapper states it runs under goes before the sandbox picked by hand, and before the mode\'s row');
  ok(at({ pick: { sandbox: 'read-only' } }).reach === 'nothing' && at({ pick: { sandbox: 'read-only' } }).byHand === true && !('byHand' in at({ mode: 'read-only' })) && at({ mode: 'read-only', pick: { approval: 'on-request' } }).reach === 'nothing', 'until its first word the hand\'s pick stands, half by half; an answer that is not the mode\'s own row says so (byHand)');
  ok(at({ mode: 'read-only', said: said('read-only', 'untrusted') }).reach === 'own' && at({ mode: 'read-only', pick: { approval: 'untrusted' } }).reach === 'own', 'the approval «untrusted» asks a person before every command: the program asks');
  ok(at({ mode: 'read-only', fence: false }).reach === 'own' && at({ fence: false }).reach === 'own' && at({ mode: 'read-only', fence: false, terminal: true }).reach === 'nothing' && at({ mode: 'yolo', fence: false, terminal: true }).reach === 'own', 'where its sandbox does not work: a chat\'s command leaves it only once a person said yes; a terminal keeps what the mode named promised');
  // whose word that is: the program's own adapter, of this machine alone; everything else is taken to work
  const bare = { get: (b) => (b === 'codex' ? { sandboxMissing: () => true } : {}) }, works = { get: () => ({ sandboxMissing: () => false }) }, broken = { get() { throw new Error('a stand-in'); } }, cx = { backend: 'codex' };
  ok(R.fenceOf(cx, bare) === false && [[cx, works], [cx, broken], [cx, null], [{ backend: 'codex', host: 'h1' }, bare], [{ backend: 'claude' }, bare], [null, bare]].every(([s, a]) => R.fenceOf(s, a) === true), 'whether it works is asked of the hub\'s own check of this machine; a paired machine\'s, one never asked and a program with no such check are taken to work');
  ok(['plan', 'toString', '__proto__', 'constructor'].every((mode) => at({ mode }).reach === 'unknown') && at({ mode: 'plan', said: said('read-only') }).reach === 'nothing' && at({ mode: 'plan', said: { sandbox: 'off' } }).reach === 'unknown', 'a mode that table does not know is not known, unless the wrapper states its sandbox');
  const unread = copy('word(at.sandbox) || word(by.sandbox)', 'word(by.sandbox)', 'the-word-unread');
  ok(at({ said: said('read-only') }, unread).reach === 'folder', 'RED (the stated sandbox not read, in a copy): a conversation that runs read-only goes as one that writes in its folder');
  ok(same(R.codexSaid({ sandbox: 'read-only', approvalPolicy: 'never', threadId: 'x' }), { sandbox: 'read-only', approval: 'never' }) && [null, {}, { sandbox: 'off' }, { sandbox: { type: 'readOnly' } }, { sandbox: 'toString' }, { approvalPolicy: 'never' }].every((p) => R.codexSaid(p) === null) && R.codexSaid({ sandbox: 'read-only', approvalPolicy: { granular: {} } }).approval === '', 'of a wrapper\'s record only the two words are kept, and only with a sandbox the table knows');
}

console.log('③ the census: every mode listed or shown elsewhere has an answer');
{
  // the lists are the PRODUCT's others, none of them this function's own table: the settings' rows, the badges' lists and faces, the words, Claude's flag, Antigravity's wrapper, Codex's table
  const { HARNESS_SETTINGS } = require(path.join(REPO, 'src/harness-settings.js')), { BACKEND_META } = await import(path.join(REPO, 'src/lib/agent-meta.js')), W = await import(path.join(REPO, 'src/lib/permission-mode-labels.js'));
  const lists = {}, add = (b, where, words) => { for (const m of words) ((lists[b] ||= new Map()).get(m) || lists[b].set(m, []).get(m)).push(where); };
  for (const [b, t] of Object.entries(HARNESS_SETTINGS)) for (const row of t.rows) if (row.apply.via === 'permissionMode') add(b, 'settings', [...row.options.map((o) => o.value), row.apply.builtIn, row.apply.builtInAlso].filter((v) => typeof v === 'string'));
  for (const [b, m] of Object.entries(BACKEND_META)) { if (Array.isArray(m.permissionModes)) add(b, 'badge', m.permissionModes); if (m.permissionModeFaces) add(b, 'face', Object.keys(m.permissionModeFaces)); }
  const quoted = (src, re) => { const m = re.exec(src); return m ? [...m[1].matchAll(/'([^']*)'/g)].map((x) => x[1]) : []; };
  const flag = quoted(text('src/server/cli-env.js'), /let PERMISSION_MODES = \[([^\]]+)\]/), agy = quoted(text('data/bin/agy-wrapper.js'), /const MODES = Object\.freeze\(\[([^\]]+)\]\)/);
  add('claude', 'flag', flag); add('antigravity', 'wrapper', agy); add('codex', 'table', Object.keys(CP.CODEX_MODES));
  const words = text('src/lib/permission-mode-labels.js');
  for (const b of Object.keys(lists)) { const at = words.indexOf(b === 'claude' ? 'switch (v) { // claude' : `backend === '${b}'`), cut = words.slice(at, words.indexOf('default: return null', at)); add(b, 'words', [...cut.matchAll(/case '([^']*)'/g)].map((x) => x[1])); }
  const seen = Object.fromEntries(Object.entries(lists).map(([b, m]) => [b, m.size])), from = Object.fromEntries(Object.entries(lists).map(([b, m]) => [b, [...new Set([...m.values()].flat())].length]));
  const stated = Object.keys(BACKEND_CAPS).filter((b) => capsOf(b).modeReach).sort(), byRows = stated.filter((b) => capsOf(b).modeReach.kind === 'modes');
  ok(same(Object.keys(lists).sort(), stated) && flag.length >= 6 && agy.length >= 5 && from.claude === 5 && from.codex === 5 && from.antigravity === 5 && from.opencode === 4, 'the lists were read, each of them, and the programs they name are the ones whose row states what their modes promise', { seen, from, stated });
  // «none named» and the bar's word for it, where the program says its mode itself (the ACP ones): until then not known, and nothing is refused by it
  const NONE = { opencode: [''], antigravity: ['', 'default'] };
  const missing = (M) => Object.entries(lists).flatMap(([b, m]) => [...m.keys()].filter((mode) => (M.modeReach({ backend: b, mode }).reach === 'unknown') !== (NONE[b] || []).includes(mode)).map((mode) => `${b} «${mode}» (${m.get(mode).join(', ')})`));
  ok(same(missing(R), []), 'every mode the product lists or shows has a row; «none named» is not known where the program says its mode itself', missing(R));
  const fewer = MUT.write(CAPS, anchored(text(CAPS), "auto: reachRow('folder', 'seen'), plan: reachRow('nothing', 'seen'), ", "auto: reachRow('folder', 'seen'), ", 'a row gone'), 'a-row-gone'), gone = copy("require('./backend-caps.js')", `require(${JSON.stringify(fewer)})`, 'over-fewer-rows');
  ok(same(missing(gone).map((x) => x.split(' (')[0]), ['claude «plan»']), 'RED (a mode without its row, in a copy): named, with the lists that hold it', missing(gone));
  // and the face a refusal calls a mode by is the badge's
  const NOTHING = Object.fromEntries(Object.keys(lists).map((b) => [b, capsOf(b).modeReach.nothing]));
  const faces = Object.entries(NOTHING).flatMap(([b, rows]) => Object.entries(rows).filter(([mode, [face]]) => BACKEND_META[b].permissionModeFaces[mode] !== face).map(([mode]) => `${b} ${mode}`));
  const named = Object.entries(lists).flatMap(([b, l]) => [...l.keys()].filter((m) => R.modeReach({ backend: b, mode: m }).reach === 'nothing').map((m) => `${b} ${m}`)).sort();
  ok(same(faces, []) && same(named, Object.entries(NOTHING).flatMap(([b, rows]) => Object.keys(rows).map((m) => `${b} ${m}`)).sort()) && named.length === 4 && !!W.permissionModeWords('claude', 'plan', (s) => s), 'each mode that changes nothing is called as its badge calls it, and has its way on', { faces, named });
  ok([undefined, null, 7, {}, 'someNewMode', 'toString', '__proto__'].every((mode) => byRows.length >= 3 && byRows.every((b) => { const r = R.modeReach({ backend: b, mode }).reach; return r === 'unknown' || (b === 'claude' && typeof mode !== 'string' && r === 'folder'); })) && ['shell', 'toString', '__proto__', 'nobody'].every((b) => R.modeReach({ backend: b, mode: 'plan' }).reach === 'unknown') && [undefined, null, ''].every((b) => R.modeReach({ backend: b, mode: 'plan' }).reach === 'nothing'), 'a mode nobody has a row for, and a program nobody has rows for, is not known; Claude with none named goes by its settings, and a record that names no program is Claude\'s');
}

console.log('④ of a live conversation\'s record');
{
  const chat = (o = {}) => ({ backend: 'claude', mode: 'chat', _permissionMode: 'plan', ...o }), at = (s, command, o = {}) => R.reachOfSession(s, { command, ...o }).reach;
  // which commands Claude is handed as allowed is src/agent-tool-rules.js's to say: asked here for each door's command, never listed again
  const DOORS = ['vibespace-job run', 'vibespace-job start', 'vibespace-job restart', 'vibespace-job stop', 'vibespace-job rm', 'vibespace-channels api', 'vibespace-exit run', 'vibespace-exit pull', 'vibespace-exit push'];
  const off = DOORS.filter((c) => at(chat(), c) !== (RULES.coveredByAgentToolRules(c) ? 'nothing' : 'own'));
  ok(same(off, []) && DOORS.filter((c) => RULES.coveredByAgentToolRules(c)).join() === 'vibespace-job stop,vibespace-job rm,vibespace-channels api', 'Claude in Plan: a command its rules hand over goes by the mode, one they hold back is the program\'s own to ask', off);
  ok(at(chat({ _modeSaid: { oursAsked: true } }), 'vibespace-job stop') === 'own' && at(chat({ _modeSaid: { oursAsked: false } }), 'vibespace-job stop') === 'nothing', 'a start that was not handed those rules (the setting off, a settings file of the person\'s own): the program asks for each itself');
  const typed = copy('!coveredByAgentToolRules(command)', "!/^vibespace-job (?:stop|rm)$/.test(command)", 'the-rules-typed');
  ok(typed.reachOfSession(chat(), { command: 'vibespace-channels api' }).reach === 'own', 'RED (the held commands typed here, in a copy): the storage command goes as one the program asks about');
  ok(at(chat({ _permissionMode: 'auto' }), 'vibespace-job start', { seen: true }) === 'own' && at(chat({ _permissionMode: 'auto' }), 'vibespace-job start', { seen: false }) === 'folder' && at(chat(), 'vibespace-job start', { seen: true }) === 'own' && at(chat(), 'vibespace-job start', { seen: false }) === 'nothing', 'Auto: a start of a job this conversation wrote is its own; of one it did not write, the folder; in Plan, nothing');
  const cx = (o) => ({ backend: 'codex', mode: 'chat', _permissionMode: 'default', _toolPick: { sandbox: 'read-only' }, ...o });
  ok(at(cx(), 'vibespace-job run') === 'nothing' && at(cx({ _modeSaid: { sandbox: 'workspace-write', approval: 'on-request' } }), 'vibespace-job run') === 'folder' && at({ ...cx(), backend: 'claude' }, 'vibespace-job stop') === 'folder', 'Codex: the wrapper\'s word kept on the record goes before the pick; no other program is judged by a pick');
  ok(at({ backend: 'codex', mode: 'terminal', _permissionMode: 'read-only' }, 'vibespace-job run') === 'nothing' && at(null, 'vibespace-job run') === 'own' && R.modeRefusal({ backend: 'opencode', mode: 'terminal', _permissionMode: 'plan' }) === null, 'a terminal goes by the mode it was started with; a mode that is not known refuses nothing here');
  // the turn that runs is in another mode than the one picked since (OpenCode's wrapper says it): the narrower of the two answers
  const oc = (M, picked, runs, o = {}) => M.reachOfSession({ backend: 'opencode', mode: 'chat', _permissionMode: picked, _modeSaid: runs ? { turn: { mode: runs } } : null, ...o }), pairs = (M) => [['build', 'plan'], ['plan', 'build'], ['build', ''], ['mine', 'plan']].map(([a, b]) => { const r = oc(M, a, b); return `${r.reach}${r.turn ? ' by the turn' : ''}`; });
  const deaf = copy('said.turn ? modeReach(', 'said.never ? modeReach(', 'the-turn-unread'), first = copy('if (turn && NARROWEST_FIRST.indexOf(turn.reach) < NARROWEST_FIRST.indexOf(now.reach)) return', 'if (turn) return', 'the-turn-over-all');
  ok(same(pairs(R), ['nothing by the turn', 'nothing', 'folder', 'nothing by the turn']) && pairs(deaf)[0] === 'folder' && pairs(first)[1] === 'folder by the turn', 'a turn that runs in Plan while Build was picked changes nothing, and one in Build while Plan was picked neither; RED (the turn not read; the turn alone, in copies)', { real: pairs(R), deaf: pairs(deaf), first: pairs(first) });
  const says = (R.modeRefusal({ backend: 'opencode', mode: 'chat', _permissionMode: 'build', _modeSaid: { turn: { mode: 'plan' } } }, { command: 'vibespace-job run' }) || {}).error || '';
  ok(says.includes('This turn began in «Plan only», where VibeSpace\'s own tools change nothing') && says.includes('a mode picked while a turn runs does not reach that turn') && says.includes('send a message once this turn has ended') && !says.includes('pick another mode'), 'the refusal says so, and that a message behind it is the way on', says);
  ok(R.isReminder({ kind: 'cron', action: { type: 'notify', text: 'x' } }) && [{ kind: 'cron', action: { type: 'spawn-task' } }, { kind: 'cron', cmd: { argv: ['x'] }, action: { type: 'notify' } }, { kind: 'task', action: { type: 'notify' } }, {}, null].every((j) => !R.isReminder(j)), 'a reminder is a schedule that only sends its words: no command, no task');
}

console.log('⑤ the refusal\'s words');
{
  const S = (o) => ({ backend: 'claude', mode: 'chat', _permissionMode: 'plan', ...o }), says = (s, o = {}) => (R.modeRefusal(s, { command: 'vibespace-job stop', did: 'jb-1 was not stopped; it is as it was.', person: 'stop it in Background Work', goOn: 'go on with what needs no job', ...o }) || {});
  const claude = says(S()), codex = says(S({ backend: 'codex', _permissionMode: 'read-only' })), hand = says(S({ backend: 'codex', _permissionMode: 'default', _toolPick: { sandbox: 'read-only' } })), term = says(S({ mode: 'terminal' })), termHand = says(S({ backend: 'codex', mode: 'terminal', _permissionMode: 'default', _toolPick: { sandbox: 'read-only' } }));
  ok(claude.code === 'mode_changes_nothing' && claude.error === 'jb-1 was not stopped; it is as it was. This conversation is in «Plan only», where VibeSpace\'s own tools change nothing, and this command follows it. Running it again, or doing the same another way, is not the way on: tell the user, who can stop it in Background Work; or approve your plan, or pick another mode in this chat. Until then go on with what needs no job.', 'what was not done, why, that another way is no way, what the person can do, and what goes on', claude);
  const itself = says(S({ _permissionMode: 'acceptEdits', _modeSaid: { mode: 'plan' } }));
  ok(itself.error === claude.error.replace('This conversation is in', 'You went into a plan by yourself: you are in') && itself.error !== claude.error, 'a plan the agent went into by itself is called that: the mode shown for the conversation is another', itself.error);
  ok(/in «Read only», where VibeSpace's own tools change nothing/.test(codex.error) && /or pick another mode in this chat\. Until/.test(codex.error) && !/plan/i.test(codex.error) && /is in a read-only sandbox, which changes nothing/.test(hand.error) && !/«/.test(hand.error), 'Codex by its own badge\'s word; a sandbox picked by hand over another mode is called what it is', { codex: codex.error, hand: hand.error });
  ok(/^jb-1 was not stopped; it is as it was\. This terminal was started in «Plan only», where VibeSpace's own tools change nothing, and VibeSpace does not hear a mode changed inside a terminal\./.test(term.error) && /; or end this terminal and resume the conversation in another mode\./.test(term.error) && !/pick another mode/.test(term.error) && /This terminal was started with a read-only sandbox picked for it, which changes nothing, and VibeSpace does not hear/.test(termHand.error), 'in a terminal: what the hub does not hear, and the way on a terminal has', { term: term.error, hand: termHand.error });
  ok(['default', 'acceptEdits', 'auto', 'bypassPermissions', '', 'someNewMode'].every((m) => R.modeRefusal(S({ _permissionMode: m }), { command: 'vibespace-job stop' }) === null) && R.modeRefusal(S(), { command: 'vibespace-job run' }) === null, 'every other mode, and a command the program asks about itself: no word from here');
  const all = copy("r.reach === 'nothing' ?", "r.reach !== 'own' ?", 'more-refused');
  ok(all.modeRefusal(S({ _permissionMode: 'acceptEdits' }), { command: 'vibespace-job stop' }) !== null, 'RED (the folder answer refused as well, in a copy): a mode that does write is refused');
}

// ── what a person reads of a Plan (row B-11ef) ── by the vendors' own pages a command that runs during a plan can change files, so no sentence of any program's Plan, in no language, says that nothing is changed
{
  const L = await import('../src/lib/permission-mode-labels.js'), zh = (await import('../src/lib/i18n-zh.js')).default, ja = (await import('../src/lib/i18n-ja.js')).default, HSW = require(path.join(REPO, 'src/harness-settings-words.js'));
  const { HARNESS_SETTINGS, rowOf } = require(path.join(REPO, 'src/harness-settings.js')), agy = rowOf(HSW.withWords(HARNESS_SETTINGS.antigravity), 'defaultPermissionMode').options.find((o) => o.value === 'plan').label;
  const { capsOf } = require(path.join(REPO, CAPS)), have = require(path.join(REPO, 'src/harnesses/index.js')).list().map((h) => h.id).filter((id) => /(^| )plan( |$)/.test(capsOf(id).modeOrder || ''));   // (each program whose modes hold a plan, a new one too)
  const says = have.map((b) => L.permissionModeWords(b, 'plan', (k) => k)), all = [...says, agy].flatMap((k) => [k, zh[k], ja[k]]);
  const untrue = (w) => !w || /change nothing|changes nothing|不做修改|何も変更しない/.test(w), can = (w) => /command can still change files|命令仍可能改动文件|コマンドはファイルを変えうる/.test(w);
  ok(have.length >= 3 && all.length === 3 * (have.length + 1) && !all.some(untrue) && all.every(can) && untrue('Plan only — read and propose, change nothing') && L.permissionModeWords('codex', 'plan', (k) => k) === null, 'what a person reads of a Plan says that a command can still change files, for each program that has one, in the list, the settings and three languages; Codex has none here (its «Read only» is a sandbox)', { have, all });
}

console.log('⑥ the job a person was shown');
{
  const SHOWN = 'src/job-shown.js', J = require(path.join(REPO, SHOWN)), NOW = Date.parse('2026-12-24T09:00:00Z'), W = ['run', 'npm test', '--name', 't1'];
  /** a body as the tool sends it for W, with `o` over it; `when` = a schedule's */
  const body = (o = {}, when = null) => { const { task = {}, ...top } = o, run = { cmd: { argv: ['sh', '-c', 'npm test'], cwd: '/p/a' }, untilOutput: null, timeoutMs: null, stdinOpen: false, notifyOk: false, restart: 'on-failure', ports: [], publish: false, ...task }, head = { kind: when ? 'cron' : 'task', name: 't1', note: '', context: null, schedule: when, access: { view: 'group', control: 'session' }, notifyUser: false, ...top };
    return when ? { ...head, action: { type: 'spawn-task', task: { ...run, notifyUser: false } } } : { ...head, ...run }; };
  const is = (words, b, M = J) => M.jobShown(b, { now: NOW }).is(words), from = (words, cwd, b = body()) => J.jobShown(b, { now: NOW }).from({ words, cwd });
  // [what a flag gives a job, its words, the body it makes, the field that holds it]: with its words that body, without them never, and never the words over a body without it
  const GIVES = [['kept up', ['--keep-up'], { kind: 'service' }, 'kind'], ['published', ['--publish'], { task: { publish: true } }, 'publish'], ['a port', ['--port', '8123'], { task: { ports: [8123] } }, 'ports'], ['started again always', ['--restart', 'always'], { task: { restart: 'always' } }, 'restart'], ['its memory', ['--memory', '8G'], { memoryMb: '8G' }, 'memoryMb'], ['its longest time', ['--timeout', '6h'], { task: { timeoutMs: 21600000 } }, 'timeoutMs'],
    ['its last word', ['--until', 'READY'], { task: { untilOutput: 'READY' } }, 'untilOutput'], ['its open input', ['--stdin-open'], { task: { stdinOpen: true } }, 'stdinOpen'], ['who sees it', ['--view', 'all'], { access: { view: 'all', control: 'session' } }, 'access'], ['who controls it', ['--control', 'group'], { access: { view: 'group', control: 'group' } }, 'access'], ['the jobs it reads', ['--may-read', 'siblings'], { mayRead: 'siblings' }, 'mayRead'], ['a value of the vault', ['--vault', 'A=vault://secrets/secret:k1/secret', '--vault', 'B=vault://agent:x/y'], { task: { vault: ['A=vault://secrets/secret:k1/secret', 'B=vault://agent:x/y'] } }, 'vault']];
  const offs = (M) => GIVES.filter(([, words, o]) => !is([...W, ...words], body(o), M) || is(W, body(o), M) || is([...W, ...words], body(), M)).map((x) => x[0]);
  const left = (...names) => MUT.load(SHOWN, anchored(text(SHOWN), "const LEFT_OUT = Object.freeze(['note', ", `const LEFT_OUT = Object.freeze([${names.map((n) => `'${n}', `).join('')}'note', `, `${names.join('-')} left out`), `${names.join('-')}-left-out`);
  ok(is(W, body()) && GIVES.length === 12 && same(offs(J), []), 'each flag that gives a job more is held both ways: the body its words make is that job, one that has it unsaid is not, and neither is one that lacks what the words say', offs(J));
  const blind = [...new Set(GIVES.map((x) => x[3]))].filter((f) => !same(offs(left(f)), GIVES.filter((x) => x[3] === f).map((x) => x[0])));
  ok(same(blind, []), 'RED (each of those fields left out of what is held, in a copy): what that flag gives rides on a yes that did not name it', blind);
  // the command, the name, the words themselves
  const NOT = [['another command', ['run', 'npm tes', '--name', 't1'], body()], ['another name', ['run', 'npm test', '--name', 't2'], body()], ['no name in the line', ['run', 'npm test'], body()], ['more than one word of a command', ['run', 'npm', 'test', '--name', 't1'], body()], ['another verb', ['start', 'npm test', '--name', 't1'], body()], ['a flag the tool does not know', [...W, '--env', 'A=b'], body()], ['a command that is no text of a shell', W, body({ task: { cmd: { argv: ['npm', 'test'], cwd: '/p/a' } } })],
    ...['envFrom', 'health', 'singleInstance', 'catchUp', 'someNewField'].map((f) => [`a field the tool never sends (${f})`, W, body({ [f]: ['x'] })]), ['the same in a schedule\'s run', [...W, '--every', '30m'], body({ task: { health: 'x' } }, { everyMs: 1800000, jitterPct: 20 })], ['an environment of its own', W, body({ task: { cmd: { argv: ['sh', '-c', 'npm test'], cwd: '/p/a', env: { A: 'b' } } } })], ['a time beside a schedule', [...W, '--every', '30m', '--at', '+5m'], body({}, { everyMs: 1800000, jitterPct: 20 })], ['a time the tool cannot read', [...W, '--at', 'soon'], body({}, { at: null })], ['no body', W, null], ['a list', W, []], ['nothing in it', W, {}]];
  ok(same(NOT.filter(([, words, b]) => is(words, b)).map((x) => x[0]), []) && NOT.length === 19, 'another command or name, words the tool would not read so, and a field it never sends: not that job', NOT.filter(([, words, b]) => is(words, b)).map((x) => x[0]));
  const NOTES = ['--note', 'x', '--context', 'y', '--notify', 'off', '--notify-user', '--notify-ok', '--propose-wake', 'why', '--call-timeout', '9', '--call-timeout=30'];
  ok(is([...W, ...NOTES], body()) && is(W, body({ note: 'n', context: { payload: 'y' }, notify: 'on', notifyUser: true, proposeWake: 'why', stopWithOwner: false, token: 't', task: { notifyOk: true } })), 'notes for later and who is told of its end give a job nothing: they are not held');
  const FORMS = [[['--memory'], body()], [['--may-read'], body({ mayRead: '' })], [['--timeout', '2d'], body({ task: { timeoutMs: 172800000 } })], [['--timeout', '5'], body({ task: { timeoutMs: 300000 } })], [['--until', 'A', '--until', 'B'], body({ task: { untilOutput: 'B' } })], [['--at', '+30s'], body({}, { at: NOW + 30000 })], [['--cron', '0 9 * * *', '--every', '30m'], body({}, { everyMs: 1800000, jitterPct: 20 })], [['--vault'], body({ task: { vault: [''] } })], [['--note', '--call-timeout', '9', '--publish'], body({ task: { publish: true } })]];
  ok(same(FORMS.filter(([words, b]) => !is([...W, ...words], b)).map((x) => x[0].join(' ')), []), 'a flag with no value behind it, a length without its unit, one given twice, two kinds of schedule: read as the tool reads them', FORMS.filter(([words, b]) => !is([...W, ...words], b)).map((x) => x[0].join(' ')));
  // its times: a schedule by its words, a time counted from now within the wait of a call, any other to the instant
  const t = NOW + 300000, when = { every: [['--every', '30m'], { everyMs: 1800000, jitterPct: 20 }], jitter: [['--every', '1.5h', '--jitter', '5'], { everyMs: 5400000, jitterPct: 5 }], cron: [['--cron', '0 9 * * *'], { cron: '0 9 * * *' }], plus: [['--at', '+5m'], { at: t }], plusLate: [['--at', '+5m'], { at: t - 90000 }], ms: [['--at', String(t)], { at: t }], iso: [['--at', '2026-12-24T09:05:00Z'], { at: t }] };
  const wrong = { every: [['--every', '30m'], { everyMs: 60000, jitterPct: 20 }], jitter: [['--every', '30m'], { everyMs: 1800000, jitterPct: 90 }], cron: [['--cron', '0 9 * * *'], { cron: '* * * * *' }], plus: [['--at', '+5m'], { at: t + J.AT_SLACK_MS + 1000 }], ms: [['--at', String(t)], { at: t + 1000 }], iso: [['--at', '2026-12-24T09:05:00Z'], { at: t + 1000 }], none: [[], { everyMs: 1800000, jitterPct: 20 }], unread: [['--at', 'soon'], { at: t }], bare: [['--at'], { at: t }] };
  const held = (o) => Object.entries(o).filter(([, [words, s]]) => is([...W, ...words], body({}, s))).map((x) => x[0]);
  ok(same(held(when), Object.keys(when)) && same(held(wrong), []) && !is([...W, '--every', '30m'], body()), 'a schedule is that job only at the times that were shown; one counted from now may lie as far off as a call waits, no other', { right: held(when), wrong: held(wrong) });
  // its folder
  const folders = [from(W, '/p/a'), from(W, '/p/a/'), from([...W, '--cwd', '/p/a'], '/elsewhere'), from([...W, '--cwd', 'a'], '/p'), from([...W, '--cwd', '../a'], '/p/b'), from(W, '/p/b'), from(W, null), from([...W, '--cwd', 'a'], null), from([...W, '--cwd', '/p/b'], '/p/a'), from(W, '/p/a', body({ task: { cmd: { argv: ['sh', '-c', 'npm test'] } } })), ...['/p/x/../a', '/p/a/', 'a', '.'].map((cwd) => from(W, '/p/a', body({ task: { cmd: { argv: ['sh', '-c', 'npm test'], cwd } } })))];
  ok(same(folders, [...Array(5).fill(true), ...Array(9).fill(false)]), 'its folder is the one the words name, read from where the line stands, else that place itself; one that is not known is no match, nor one of the body\'s that is not written plainly', folders);
  // the vault's own card asks: only for a key its person stored
  const v = (vault, o = {}) => J.vaultAsks({ ...body(), ...o, vault, owner: { conversation: { id: 'x' } } }), KEY = 'A=vault://secrets/secret:k1/secret';
  ok(v([KEY]) && v([KEY, 'B=vault://agent:x/y']) && J.vaultAsks({ ...body({}, { everyMs: 60000 }), action: { type: 'spawn-task', task: { vault: [KEY] } }, owner: null }) && [undefined, [], [''], 'x', ['B=vault://agent:x/y'], ['B=vault://agent:z/y'], ['B=vault://hosts/h1/key'], [KEY, 'not a reference']].every((x) => !v(x)), 'the vault\'s card is due for a key its person stored, and for nothing else a job can name');
  const cmd = { argv: ['sh', '-c', 'npm test'], cwd: '/p/a' }, due = (b) => J.vaultAsks({ ...b, owner: null }), EACH = GIVES.filter((x) => x[3] !== 'vault').map(([n, , o]) => [n, body({ ...o, task: { ...o.task, vault: [KEY] } })]);
  ok(same(EACH.filter(([, b]) => !due(b)).map((x) => x[0]), ['published', 'a port', 'its memory', 'who sees it', 'who controls it', 'the jobs it reads']) && EACH.length === 11 && !due(body({ task: { vault: [KEY], cmd: { ...cmd, env: { A: 'b' } } } })) && !due(body({ task: { vault: [KEY], publish: true } }, { everyMs: 60000 })), '…of a job which that card tells the whole of: one with more than it says there is asked about in the program', EACH.filter(([, b]) => !due(b)).map((x) => x[0]));
  // …and that shows its command and its folder to their end: the bound is the card's (src/vault-job.js cardShowsAll)
  const said = (line, cwd = '/p/a') => due(body({ task: { vault: [KEY], cmd: { argv: ['sh', '-c', line], cwd } } })), secret = ['./sync.sh --pass', 'word abc123; ./more.sh'].join('');
  ok(['npm test', 'x'.repeat(387), `"${'x'.repeat(383)}"`].every((l) => said(l)) && said('npm test', '/' + 'd'.repeat(396)) && ['x'.repeat(388), `"${'x'.repeat(384)}"`, `echo ${'\u202e'.repeat(48)}`, secret].every((l) => !said(l)) && !said('npm test', '/' + 'd'.repeat(397)) && !due(body({ task: { vault: [KEY], cmd: 'npm test' } })), 'a command or a folder longer than that card shows, or one it masks a part of, is asked about in the program');
  ok(![body({ action: { type: 'notify', task: { vault: [KEY] } } }), body({ action: { type: 'spawn-task', task: { cmd, vault: [KEY] } } }), { ...body({}, { everyMs: 60000 }), action: { type: 'notify', text: 'x', task: { vault: [KEY] } } }].some(due), '…and only where the engine itself takes the key: a task that stands in another shape of body names none');
  // a turn that can ask nobody, and a mode picked since that may ask: [the turn's, the pick, what is told beside the reach]
  const WS2 = { sandbox: 'workspace-write', approval: 'on-request' }, WS_NEVER = { ...WS2, approval: 'never' }, FULL = { sandbox: 'danger-full-access', approval: 'never' }, READS = { sandbox: 'read-only', approval: 'never' };
  const TWO = [[FULL, WS2, 'folder late'], [WS_NEVER, WS2, 'folder late'], [WS2, WS2, 'folder'], [null, WS2, 'folder'], [FULL, WS_NEVER, 'folder never'], [WS_NEVER, WS_NEVER, 'folder never'], [WS2, WS_NEVER, 'folder never'], [WS2, FULL, 'folder turn'], [WS_NEVER, FULL, 'folder never turn'], [READS, WS2, 'nothing turn'], [FULL, READS, 'nothing'], [FULL, FULL, 'own']];
  const beside = TWO.map(([turn, pick]) => { const r = R.reachOfSession({ backend: 'codex', mode: 'chat', _permissionMode: 'default', _modeSaid: { ...pick, ...(turn ? { turn } : {}) } }, { command: 'vibespace-job run' }); return [r.reach, ...['never', 'turn', 'late'].filter((k) => r[k])].join(' '); });
  ok(same(beside, TWO.map((x) => x[2])), 'a pick that may ask, made while a turn runs that can ask nobody, is told apart from a mode that may not ask and from a turn that began narrower', beside);
  // which programs run their own commands behind a fence, by their row; and an approval that lets nobody be asked
  const never = (o) => R.modeReach({ backend: 'codex', mode: 'default', ...o }).never === true, ws = (approval) => ({ said: { sandbox: 'workspace-write', approval } });
  ok(Object.keys(BACKEND_CAPS).filter((b) => (capsOf(b).modeReach || {}).fence === true).join() === 'codex' && never(ws('never')) && never({ pick: { approval: 'never' } }) && ![ws('on-request'), ws('on-failure'), ws('untrusted'), {}, { said: { sandbox: 'danger-full-access', approval: 'never' } }, { said: { sandbox: 'read-only', approval: 'never' } }].some(never), 'Codex alone keeps its own commands in a sandbox; where its approval is «never» its agent can ask nobody to leave the folder');
}
report();
