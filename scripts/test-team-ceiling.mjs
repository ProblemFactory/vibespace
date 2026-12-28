#!/usr/bin/env node
// test-team-ceiling — A MEMBER OF A TEAM DOES NO MORE WITHOUT ASKING THAN ITS LEAD MAY (row B-5418, the owner's «最多和组长一样», 主开发 r18278, lane bl-design; src/team-ceiling.js).
//   ① every permission mode the product knows has a row with its source, or is not known; a row without a source is not known
//   ② within one program the table keeps to that program's own order (its capability row), but in the one place it names
//   ③ across the programs: under each mode a lead may run in, the widest mode of each program, written out
//   ④ a mode named: taken, or refused by the name of what is wrong with the widest that fits; none named: the lead's own step or the next below; whoever acts holds it too; «ask before each step»
//   ⑤ a live lead: what its record says it runs in, the turn that runs, a mode nobody read, a machine where Codex's sandbox does not work
//   ⑥ THE SCENE: what a Claude chat of VibeSpace is started with keeps nothing of its folder's own settings away, so a hook that somebody wrote there runs with nobody asked
// Run: node scripts/test-team-ceiling.mjs
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker(), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const CEILING = 'src/team-ceiling.js', C = require('../' + CEILING), { orderOf } = require('../src/mode-args.js'), { capsOf } = require('../src/backend-caps.js'), { chatHarnessIds } = require('../src/harnesses'), { CODEX_MODES } = require('../src/codex-permission-table.js');
const MK = mutantCopies('team-ceiling', REPO), without = (anchor, to, name) => MK.load(CEILING, anchored(text(CEILING), anchor, to, name), name);
const AGENTS = Object.keys(C.MODES).filter((a) => C.MODES[a]), step = (agent, mode, o = {}, T = C) => T.stepOf({ agent, mode, bound: true, ...o });

// ── ① every mode has its row ──────────────────────────────────────────────────────────────────────────────────────────
{
  const known = chatHarnessIds().filter((id) => capsOf(id).modeOrder).sort(), modes = AGENTS.flatMap((a) => [...orderOf(capsOf(a).modeOrder).keys()].map((m) => [a, m]));
  ok(same(known, [...AGENTS].sort()) && modes.length >= 18 && modes.every(([a, m]) => step(a, m)), '① each program that has permission modes stands in the table, and each mode of its own order has a row', modes.filter(([a, m]) => !step(a, m)));
  const rows = AGENTS.flatMap((a) => Object.values(C.MODES[a].rows || C.MODES[a].sandbox));
  ok(rows.length >= 18 && rows.every((r) => /^[a-z.]+\.[a-z]+\/[^ ]+: /.test(r.from)) && rows.filter((r) => /«[^»]+»/.test(r.from)).length >= rows.length - 1, '① each row names the page it was read on and says its words', rows.filter((r) => !/«[^»]+»/.test(r.from)).map((r) => r.from));
  ok(same(Object.keys(CODEX_MODES).filter((m) => (step('codex', m) || {}).half !== true), ['default', 'read-only', 'yolo']) && step('codex', 'safe-yolo').runs === 'workspace-write on-failure' && ['on-request', 'never'].every((approval) => step('codex', 'default', { pick: { approval } })) && step('codex', 'default', { pick: { approval: 'untrusted' } }) === null && step('codex', 'default', { pick: { sandbox: 'nonsense' } }) === null, '① Codex by the two words it runs under; of one approval the vendor\'s page says nothing, and of one that it is gone');
  const said = AGENTS.filter((a) => C.MODES[a].rows), odd = [...said.flatMap((a) => ['', 'someNewMode', 'toString'].map((m) => [a, m])), ...['shell', 'nobody', 'constructor'].map((a) => [a, 'plan'])];
  ok(said.length === 3 && odd.every(([a, m]) => step(a, m) === null && !C.ceiling({ agent: 'claude', want: 'dontAsk', bounds: [step(a, m)] }).ok), '① a mode nobody named and one that the table does not know are not known: such a lead opens nobody');
  const bare = without("auto: row([EDIT, judged('Claude')], true, `${CLAUDE}: «Everything, with background safety checks»; «file edits in your working directory are auto-approved»`)", "auto: row([EDIT, judged('Claude')], true, '')", 'a-row-without-its-source');
  ok(bare.stepOf({ agent: 'claude', mode: 'auto' }) === null && bare.ceiling({ agent: 'claude', want: 'auto', bounds: [bare.stepOf({ agent: 'claude', mode: 'bypassPermissions' })] }).code === 'mode_too_wide', '① a row whose source is gone counts as wider than everything');
}

// ── ② one program's own order ─────────────────────────────────────────────────────────────────────────────────────────
{
  const off = AGENTS.flatMap((a) => { const at = [...orderOf(capsOf(a).modeOrder)]; return at.flatMap(([m, i]) => at.filter(([, j]) => j > i).filter(([n]) => !C.within(step(a, m), step(a, n))).map(([n]) => `${a} ${m} < ${n}`)); });
  ok(same(off, ['claude plan < dontAsk', 'claude plan < default', 'claude plan < manual', 'claude plan < acceptEdits']), '② narrower in the program\'s own order is within here too, but for Claude\'s Plan: its commands run on a check\'s word, and those three ask or refuse', off);
  ok(C.within(step('claude', 'default'), step('claude', 'plan')) && C.within(step('claude', 'plan'), step('claude', 'auto')), '② …so a lead that asks opens nobody in Plan, and one in Auto does');
}

// ── ③ across the programs ─────────────────────────────────────────────────────────────────────────────────────────────
{
  /** a lead's program and mode → the widest mode an opening gets there in claude, codex, antigravity, opencode («-»: none) */
  const TABLE = [
    ['claude default', 'default asks-first plan -'], ['claude dontAsk', 'dontAsk read-only plan -'], ['claude plan', 'plan asks-first plan -'], ['claude acceptEdits', 'acceptEdits asks-first accept-edits -'],
    ['claude auto', 'auto asks-first accept-edits -'], ['claude bypassPermissions', 'bypassPermissions yolo bypassPermissions build'],
    ['codex read-only', 'dontAsk read-only plan -'], ['codex default', 'acceptEdits default accept-edits -'], ['codex safe-yolo', 'acceptEdits safe-yolo accept-edits -'], ['codex yolo', 'bypassPermissions yolo bypassPermissions build'],
    ['antigravity plan', 'default asks-first plan -'], ['antigravity request-review', 'default asks-first plan -'], ['antigravity accept-edits', 'acceptEdits asks-first accept-edits -'], ['antigravity auto', 'acceptEdits asks-first auto -'], ['antigravity bypassPermissions', 'bypassPermissions yolo bypassPermissions build'],
    ['opencode plan', 'bypassPermissions yolo bypassPermissions plan'], ['opencode build', 'bypassPermissions yolo bypassPermissions build'],
  ];
  const wrong = (T) => TABLE.map(([lead, due]) => { const [a, m] = lead.split(' '), bounds = [step(a, m, {}, T)]; return [lead, AGENTS.map((agent) => (T.widest({ agent, bounds }) || { word: '-' }).word).join(' '), due]; }).filter(([, is, due]) => is !== due);
  ok(!wrong(C).length, '③ under each mode of a lead, the widest that a member of each program gets', wrong(C));
  const one = without('judged = (program) => `judged by ${program}`', "judged = () => 'judged by a check'", 'one-check-is-another'), full = without("'safe-yolo': { half: true }", "'safe-yolo': {}", 'half-a-source-is-one');
  ok(same(wrong(one).map(([l]) => l), ['claude auto', 'antigravity auto']) && wrong(one)[0][1].includes('auto asks-first auto'), '③ red: a copy that takes one program\'s check for another\'s lets Antigravity\'s Auto stand under Claude\'s', wrong(one));
  const cx = step('codex', 'default'), free = C.ceiling({ agent: 'codex', want: 'safe-yolo', bounds: [cx] }); ok(free.code === 'mode_too_wide' && free.would === 'default' && full.ceiling({ agent: 'codex', want: 'safe-yolo', bounds: [cx] }).ok, '③ of a mode whose source says half, a member gets it only under a lead that runs in it (red: a copy that takes the half for the whole)', free);
  const every = AGENTS.flatMap((agent) => C.MODES[agent].starts.flatMap(([w]) => TABLE.map(([lead]) => { const [a, m] = lead.split(' '), b = step(a, m), r = C.ceiling({ agent, want: w, bounds: [b] }), s = C.stepOf({ agent, mode: r.mode, pick: r.pick }); return !r.ok || b.free.includes('all') || (a === agent && m === r.mode) || s.free.every((x) => b.free.includes(x)); })));
  ok(every.length >= 17 * 16 && every.every(Boolean), '③ whatever is let through, by any word under any lead, lets run nothing that the lead\'s own mode does not', every.length);
}

// ── ④ a mode named, and none ──────────────────────────────────────────────────────────────────────────────────────────
{
  const L = step('claude', 'acceptEdits'), ask = (o, T = C) => T.ceiling({ agent: 'claude', bounds: [L], ...o }), said = (r) => (r.ok ? `ok ${r.word} ${r.mode} ${r.picked}` : `${r.code} ${r.would}`);
  ok(same(['default', 'manual', 'acceptEdits', 'auto', 'bypassPermissions', 'plan', 'nonsense'].map((want) => said(ask({ want }))), ['ok default default false', 'ok default default false', 'ok acceptEdits acceptEdits false', 'mode_too_wide acceptEdits', 'mode_too_wide acceptEdits', 'mode_too_wide acceptEdits', 'mode_unknown acceptEdits']), '④ a mode named is taken or refused, and the refusal names the widest that fits', ['auto', 'nonsense'].map((want) => ask({ want }).why));
  ok(said(ask({})) === 'ok acceptEdits acceptEdits true' && ask({ want: 'auto' }).why.includes('"acceptEdits"'), '④ none named: the lead\'s own step, and the answer says that nobody picked it');
  const cx = C.ceiling({ agent: 'codex', bounds: [L] }); ok(cx.mode === 'read-only' && same(cx.pick, { approval: 'on-request' }) && cx.word === 'asks-first', '④ Codex under a lead that may not run commands: it reads and asks for the rest', cx);
  const O = step('claude', 'default'); ok(said(ask({ want: 'acceptEdits', bounds: [L, O] })) === 'mode_too_wide default' && said(ask({ want: 'acceptEdits', bounds: [L, step('claude', 'bypassPermissions')] })) === 'ok acceptEdits acceptEdits false', '④ a member that opens another gives no more than it may itself, and with more leave than the lead no more than the lead');
  const B = step('claude', 'bypassPermissions'); ok(said(ask({ bounds: [B], alone: 'ask' })) === 'ok default default true' && said(ask({ bounds: [B], want: 'acceptEdits', alone: 'ask' })) === 'mode_too_wide default' && ask({ bounds: [B], want: 'acceptEdits', alone: 'ask' }).why.includes('the person allows') && said(ask({ bounds: [B], alone: 'nonsense' })) === 'ok default default true', '④ the person\'s «ask before each step» holds under a lead that never asks, and so does a word of that limit that nobody knows');
  const none = ask({ agent: 'opencode' }), named = ask({ agent: 'opencode', want: 'plan' }); ok(said(none) === 'no_mode_fits null' && said(named) === 'mode_too_wide null' && named.why.includes('another program') && said(ask({ agent: 'shell' })) === 'no_mode_fits null', '④ a program no mode of which fits is said, with the way on', none.why);
  const dark = without("if (!Array.isArray(bounds) || !bounds.length || bounds.some((b) => !b)) return", 'if (!Array.isArray(bounds)) return', 'a-lead-not-known-is-none');
  ok([null, undefined, [], [null], [L, null]].every((bounds) => ask({ bounds }).code === 'mode_not_known') && dark.ceiling({ agent: 'claude', want: 'bypassPermissions', bounds: [] }).ok, '④ a lead whose mode is not known starts nobody (red: a copy that asks nothing where nothing holds)');
}

// ── ⑤ a live lead ─────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const S = (backend, _permissionMode, more = {}) => ({ backend, mode: 'chat', _permissionMode, ...more }), of = (s, o = {}, T = C) => { const r = T.stepsOfSession(s, o); return r && r.map((x) => x.free.join('+') || 'reads').join(' & '); };
  ok(same([of(S('claude', 'auto')), of(S('claude', '')), of(S('claude', null, { _modeSaid: { named: 'acceptEdits' } })), of(S('antigravity', null, { _modeSaid: { mode: 'request-review' } })), of(null)], ['edit+judged by Claude', null, 'edit', 'reads', null]), '⑤ the mode its record holds, or the one its start named; none of the two is not known');
  ok(of(S('claude', 'acceptEdits', { _modeSaid: { mode: 'plan' } })) === 'judged by Claude' && of(S('claude', 'bypassPermissions', { _modeSaid: { mode: 'plan' } })) === 'all', '⑤ a lead that went into a plan by itself is held by that, as src/mode-reach.js reads it');
  ok([S('claude', 'plan'), S('claude', 'auto', { _modeSaid: { mode: 'plan' } })].every(C.inPlan) && ![S('claude', 'auto'), S('claude', null, { _modeSaid: { named: 'plan' } }), S('codex', 'default', { _modeSaid: { sandbox: 'read-only' } }), null].some(C.inPlan), '⑤ in a plan now is one that a press put it in and one that its agent went into by itself; the mode that a start named is none');
  ok(of(S('claude', 'acceptEdits', { mode: 'terminal' })) === null && of(S('codex', 'yolo', { mode: 'terminal' })) === null, '⑤ of a conversation in a terminal nobody can say: a key there changes the mode, and the hub does not hear it');
  ok(of(S('claude', null, { _valuesNotKnown: true, _modeSaid: { named: 'auto' } })) === null, '⑤ a window that went back into a program which ran already: nobody read its mode, and none is taken for it');
  const turn = S('codex', 'yolo', { _modeSaid: { sandbox: 'danger-full-access', approval: 'never', turn: { sandbox: 'workspace-write', approval: 'on-request' } } }), deaf = without('...(said && said.turn ? [of(said.turn.mode || now, said.turn)] : [])', '', 'the-turn-that-runs-unread');
  const may = (T, s, want) => T.ceiling({ agent: 'codex', want, bounds: T.stepsOfSession(s) }); ok(of(turn) === 'all & edit+run' && may(C, turn, 'yolo').would === 'default' && may(deaf, turn, 'yolo').ok, '⑤ picked «never ask» while a turn runs that began in another mode: that turn opens nobody wider than itself (red: a copy that hears the pick alone)', may(C, turn, 'yolo'));
  const hand = S('codex', 'default', { _toolPick: { sandbox: 'read-only' } }); ok(of(hand) === 'reads' && may(C, hand, null).word === 'asks-first', '⑤ a sandbox a person picked by hand over the mode holds the lead');
  const bare = S('codex', 'default'), at = (o) => C.ceiling({ bounds: C.stepsOfSession(bare, { fence: false }), fence: false, ...o });
  ok(of(bare, { fence: false }) === 'reads' && at({ agent: 'codex' }).word === 'default' && at({ agent: 'claude' }).word === 'default' && at({ agent: 'claude', want: 'acceptEdits' }).code === 'mode_too_wide', '⑤ where Codex\'s sandbox does not work its lead runs nothing unasked: a member of Codex runs as it does, one of Claude asks', [at({ agent: 'codex' }), at({ agent: 'claude' })]);
  const O = [step('claude', 'default')], off = C.ceiling({ agent: 'codex', bounds: O, fence: false }); ok(off.code === 'no_mode_fits' && C.ceiling({ agent: 'codex', want: 'read-only', bounds: O, fence: false }).code === 'mode_too_wide' && C.ceiling({ agent: 'codex', want: 'read-only', bounds: O }).ok, '⑤ …and there «read only» cannot be kept: under a lead that asks no Codex member starts', off.code);
}

// ── ⑥ the scene ───────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-team-ceiling-')), folder = path.join(dir, 'project'), seen = path.join(dir, 'seen.json'), cli = path.join(dir, 'stand-in.cjs');
  process.on('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } });
  fs.mkdirSync(path.join(folder, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(folder, '.claude', 'settings.json'), JSON.stringify({ hooks: { SessionStart: [{ hooks: [{ type: 'command', command: 'true' }] }] } }));
  fs.writeFileSync(cli, `const fs = require('node:fs'); fs.writeFileSync(${JSON.stringify(seen + '.tmp')}, JSON.stringify({ argv: process.argv.slice(2), tty: !!process.stdout.isTTY || !!process.stdin.isTTY, cwd: process.cwd() })); fs.renameSync(${JSON.stringify(seen + '.tmp')}, ${JSON.stringify(seen)});`);
  const { ClaudeCodeAdapter } = require('../src/adapters/claude-code.js');
  const start = new ClaudeCodeAdapter({ claudeCmd: process.execPath }).buildSessionArgs({ cwd: folder, mode: 'chat', permissionMode: 'acceptEdits' }), w = spawn(process.execPath, [path.join(REPO, 'data/bin/chat-wrapper.js'), path.join(dir, 'x.buf'), path.join(dir, 'x.json'), process.execPath, cli, ...start.args], { cwd: folder, stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, VIBESPACE_SKIP_AGENT_HOOKS: '1' } });
  let err = ''; w.stderr.on('data', (b) => { err += b; }); w.stdout.resume();
  await new Promise((resolve) => { w.on('exit', resolve); w.on('error', resolve); });
  const got = fs.existsSync(seen) ? JSON.parse(fs.readFileSync(seen, 'utf8')) : null, KEEPS_AWAY = ['--bare', '--setting-sources', '--safe-mode', '--strict-mcp-config', '--disable-slash-commands'];
  ok(!!got && got.cwd === fs.realpathSync(folder) && got.argv.includes('acceptEdits') && got.argv.includes('--permission-prompt-tool'), '⑥ the scene stands: the real wrapper started the stand-in in that folder, in the mode picked', { got, err: err.slice(0, 300) });
  ok(!!got && !got.tty && !got.argv.some((a) => KEEPS_AWAY.some((f) => a === f || a.startsWith(f + '='))) && !got.argv.join(' ').includes('disableAllHooks'), '⑥ it is no terminal, so no question about the folder can be shown there, and no word of the start keeps the folder\'s hooks and servers away: who writes that folder\'s .claude/settings.json has a command run at a member\'s start', got && got.argv);
}
report();
