#!/usr/bin/env node
// THE NEW SESSION FORM'S FACTS (lane new-session-form — POC v2.2, the owner accepted it 2026-10-23), in-process, no browser:
//   ① src/new-session-spec.js — spawnGroupIds (the groups a new session joins, IN SELECTION ORDER; an older page's one
//      taskId), createAccessRow / withCreateAccess (the ONE access row a tick in 「账号 · 以你的身份」 writes, judged by
//      the Channels window's own validateAccess)
//   ② the REAL TaskGroupManager.groupsForSession with a LIST (`initialGroupIds`) — before any bind, both groups; the old
//      single `initialGroupId` still answers; an archived group never
//   ③ src/lib/new-session-model.js — the fold (unfoldReasons by the person's own data, foldPlan), the footer chips, the
//      refusal in words, the 可用工具 cycle (Bash never ✗), accountRows (group / everyone grants locked, the rest
//      tickable), 无 | 已选 | 全部, the group order, the name's placeholder
//   ④ the wiring: ws-create → _initialGroupIds + meta taskIds; boot-restore reads them back; EVERY groupsForSession call
//      that passes the spawn group passes the list too (a census over src/ + server.js, with a planted control); the page
//      sends taskIds + tools; the right column writes only through the access route
//   ⑤ lane new-session-group-folder-link — the folder's ORIGIN (folderOn*): a folder a Task Group gave follows the groups
//      until the person edits it (the owner's × A, + B); the 由名字 chips per state (path-candidates nameChips); the wiring
//   ⑥ lane new-session-layout-v3-build — WHAT CREATE SENDS is PURE (createPlan): for every choice the v2 form offered, the
//      v3 form's same choice (the header's Terminal = a login shell, the harness's own terminal UI = the fold's tick) gives
//      the SAME BYTES as the v2 form's Create (c1dfc1af app.js, transcribed: a depth-1 runner checkout has no c1dfc1af to
//      read) — a 3840-choice matrix over every harness; CONTROL: a plan that drops the tick is caught. The right column READS the left
//      (groupReach), the phone's accordion lines (resourceSummary), a group grant's 「除了」 on its account row
//   ⑩ row B-8ff7 — ONE ORDER FOR ONE ACT: the board's order of the Task Groups, asked many times by the folder's field for one letter
//      in the name, one effort, one press on a folder's line, is reckoned once, one walk for each group; nobody reads an old one
//   ⑪ row B-604a — A PRESS IS NOT LOST TO A REDRAW: the column of the form, and Session Properties, wait for its end
// Run: node scripts/test-new-session-form.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const notForNobody = () => null, emptyPoolRow = (a) => !!a && (a.pooled === true || a.type === 'pooled') && Array.isArray(a.members) && !a.members.length;   // (src/lib/agent-meta.js notForRow with nothing kept from an agent, and poolIsEmpty: row B-6631)
const rd = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? ' — ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : '')); } };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const S = require(path.join(REPO, 'src/new-session-spec.js'));
const F = require(path.join(REPO, 'src/channel-filter.js'));
const M = await import(path.join(REPO, 'src/lib/new-session-model.js'));

console.log('① the create facts (src/new-session-spec.js)');
ok(verdictOf(eq(S.spawnGroupIds({ taskIds: ['T-b', 'T-a', 'T-c'] }), ['T-b', 'T-a', 'T-c'])), 'spawnGroupIds keeps the SELECTION ORDER (the first picked is the meta taskId)');
ok(verdictOf(eq(S.spawnGroupIds({ taskIds: ['T-a', 'bad id', 'T-a', 42, 'T-b;rm -rf', 'T-b'] }), ['T-a', 'T-b'])), 'an id off the shape, a duplicate and a non-string are dropped — never forwarded');
ok(gateOf(eq(S.spawnGroupIds({ taskId: 'T-old' }), ['T-old'])) && gateOf(eq(S.spawnGroupIds({}), [])) && verdictOf(eq(S.spawnGroupIds(null), [])), 'an older page\'s single taskId is a list of one; nothing picked = []');
ok(verdictOf(eq(S.spawnGroupIds({ taskIds: ['T-x'], taskId: 'T-y' }), ['T-x'])), 'the list wins over the single id (the form sends both: taskId = taskIds[0])');
ok(S.spawnGroupIds({ taskIds: Array.from({ length: 40 }, (_, i) => 'T-' + i) }).length === S.SPAWN_GROUPS_MAX, `at most ${S.SPAWN_GROUPS_MAX} groups`);
ok(gateOf(eq(S.createAccessRow('cid-1'), { principal: { kind: 'agent', id: 'cid-1' }, authority: 'draft' })) && S.createAccessRow('') === null, 'createAccessRow: ONE agent row, draft — nothing for an empty id');
{
  const before = [{ principal: { kind: 'group', id: 'T-a', name: 'IR' }, authority: 'draft', authorityStored: 'send', updatedAt: 5 }, { principal: { kind: 'everyone', id: '*' }, authority: 'draft' }];
  const after = S.withCreateAccess(before, 'cid-9');
  ok(gateOf(after) && after.length === 3 && verdictOf(eq(after[2], { principal: { kind: 'agent', id: 'cid-9' }, authority: 'draft' })), 'withCreateAccess appends the conversation\'s row to the grain\'s whole list');
  ok(gateOf(after) && after[0].authority === 'send' && gateOf(eq(after[0].principal, { kind: 'group', id: 'T-a', name: 'IR' })) && !('updatedAt' in after[0]), 'the rows already there are re-sent with their STORED authority (never narrowed by a clamp) in the route\'s shape');
  ok(F.validateAccess(after, { offersSend: true, policyRequiresReview: false }).ok === true, 'the list it builds passes the Channels window\'s own verdict (channel-filter validateAccess)');
  ok(F.validateAccess(after, { offersSend: true, policyRequiresReview: true }).code === 'authority-capped', 'a stored send the channel no longer offers is refused BY NAME (the write fails and says so) — never narrowed to draft behind the person\'s back');
  ok(S.withCreateAccess([...before, { principal: { kind: 'agent', id: 'cid-9' }, authority: 'send' }], 'cid-9') === null, 'a conversation that already holds a row there gets none (never a duplicate, never its send narrowed to draft)');
}

console.log('② groupsForSession with a list (the real store)');
{
  const { TaskGroupManager } = require(path.join(REPO, 'src/task-groups.js'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-nsf-'));
  try {
    const tgm = new TaskGroupManager({ dataDir: dir });
    const a = tgm.create({ title: 'Alpha' }), b = tgm.create({ title: 'Beta' }), c = tgm.create({ title: 'Gamma' });
    const ids = (q) => tgm.groupsForSession(q).map((g) => g.id).sort();
    ok(verdictOf(eq(ids({ sessionKey: 'claude:none', initialGroupIds: [b.id, a.id] }), [a.id, b.id].sort())), 'a new session spawned into TWO groups belongs to both before any bind lands');
    ok(verdictOf(eq(ids({ initialGroupId: c.id }), [c.id])), 'the old single initialGroupId still answers');
    ok(verdictOf(eq(ids({ initialGroupId: a.id, initialGroupIds: [b.id] }), [a.id, b.id].sort())), 'the single id and the list are joined');
    ok(gateOf(eq(ids({ initialGroupIds: ['T-nope'] }), [])) && verdictOf(eq(ids({ initialGroupIds: null }), [])), 'an id the store does not hold / no list ⇒ none');
    tgm.update(b.id, { archived: true });
    ok(verdictOf(eq(ids({ initialGroupIds: [a.id, b.id] }), [a.id])), 'an archived group is never joined');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

console.log('③ the form\'s facts (src/lib/new-session-model.js)');
{
  const now = 1_800_000_000_000, day = 86400000;
  const hosts = [{ id: 'h1', name: 'my-mac' }];
  ok(M.unfoldReasons({ sessions: [{ host: 'h1', startedAt: now - 29 * day }], hosts, now }).host === 'my-mac', 'a paired machine used in the last 30 days unfolds the machine row (by its name)');
  ok(M.unfoldReasons({ sessions: [{ host: 'h1', startedAt: now - 31 * day }], hosts, now }).host === '' && M.unfoldReasons({ sessions: [{ host: 'gone', startedAt: now }], hosts, now }).host === '', 'CONTROL: 31 days ago, or a machine no longer paired ⇒ folded');
  ok(M.unfoldReasons({ accounts: 2 }).account === 2 && M.unfoldReasons({ accounts: 1 }).account === 0, 'two accounts or more unfold the account row; one stays folded');
  ok(M.unfoldReasons({ isGit: true }).worktree === true && M.unfoldReasons({}).worktree === false, 'a git folder unfolds the worktree tick');
  ok(M.unfoldReasons({ sessions: [{ mode: 'terminal', startedAt: now - day }], now }).terminal === true, 'terminal used lately is reported (the header\'s kind switch shows it anyway)');
  ok(M.unfoldReasons({ tuiDefault: true }).tui === true && M.unfoldReasons({}).tui === false, 'v3: the person\'s own default (Settings: sessions start in the terminal) unfolds the «harness\'s own terminal UI» tick; otherwise it folds (the owner\'s ①: default folded)');
  ok(verdictOf(eq(M.FOLD_ROWS, ['host', 'account', 'args', 'tui', 'third', 'worktree'])), 'v3: the fold\'s rows in the design\'s order — 机器 · 账号 · 附加参数 · 终端界面 · 聊天（交互式） · git worktree', M.FOLD_ROWS);
  const plan = M.foldPlan({ present: ['host', 'args', 'worktree'], why: { host: '', worktree: true } });
  ok(verdictOf(eq(plan, { up: ['worktree'], folded: ['host', 'args'] })), 'foldPlan: an unfolded row stands in its card, the rest fold — a row not offered is in neither', plan);
  const chips = M.footerChips({ backend: 'claude', backendLabel: 'Claude', model: '', effortRow: true, effort: 'max', permission: 'bypassPermissions', tools: '✓Read', kind: 'chat', hostRow: true, hostName: '', accountRow: true, account: 'Work', argsRow: true, args: '--verbose', worktreeRow: true, worktree: false }, ['host', 'args']);
  ok(verdictOf(eq(chips.map((c) => c.row), ['backend', 'model', 'effort', 'permission', 'tools', 'host', 'account', 'args'])), 'the footer has a chip for every value the run depends on (no worktree chip unticked)', chips.map((c) => c.row));
  ok(gateOf(chips.find((c) => c.row === 'host').folded) && gateOf(chips.find((c) => c.row === 'args').folded) && !chips.find((c) => c.row === 'account').folded, 'a folded row\'s chip is dashed (folded), the others are not — never hidden');
  ok(chips.find((c) => c.row === 'model').word === true && chips.find((c) => c.row === 'model').text === 'Default model', 'an empty model is said in words (the form translates them)');
  ok(verdictOf(eq(M.footerChips({ backend: 'shell', shell: true, kind: 'terminal', hostRow: true }).map((c) => c.row), ['backend', 'host'])), 'a plain shell has no model / effort / permission / tools chips');
  const sh = M.footerChips({ backend: 'shell', shell: true, tui: true, hostRow: true })[0];
  ok(sh.text === 'Terminal · login shell' && sh.word === true, 'v3: the header\'s Terminal says itself on the footer in words («终端 · 登录 shell») — never a backend id', sh);
  const tu = M.footerChips({ backend: 'claude', backendLabel: 'Claude', tui: true, hostRow: true }, ['tui']);
  ok(gateOf(tu.some((c) => c.row === 'tui' && c.text === 'Harness terminal UI' && c.folded)) && !M.footerChips({ backend: 'claude', tui: false }).some((c) => c.row === 'tui'), 'v3: the harness\'s own terminal UI ticked ⇒ its chip («harness 终端界面», dashed while folded); unticked ⇒ none', tu.map((c) => c.row));
  ok(M.createRefusal({ cwd: { status: 'empty' } })?.key === 'Choose a folder first', 'an empty folder is refused in words before Create («还不能创建：先选文件夹»)');
  ok(M.createRefusal({ cwd: { status: 'unresolved', text: 'Not applied: …' } })?.text === 'Not applied: …', 'the field\'s own sentence is the refusal when it says why');
  ok(M.createRefusal({ cwd: { status: 'ok', path: '/x' }, modelsNone: true })?.row === 'model' && M.createRefusal({ cwd: { status: 'ok' }, modelsNone: true, noAgent: true }) === null, 'a provider without models refuses (not for a plain shell)');
  ok(M.createRefusal({ cwd: { status: 'ok', path: '/x' } }) === null && M.createRefusal({ cwd: { status: 'missing', path: '/x' } }) === null, 'ok / missing (the create road asks) ⇒ Create may run');
  // lane bl-ci: WHOSE MODELS STAND IN THE FIELD — another provider's rows are never sent to the picked account's login
  const st8 = (X) => [{ ofThis: true }, { ofThis: true, ofProvider: true, own: false }, {}, { failed: true }, { ofProvider: true }, { ofProvider: true, failed: true }, { own: false }, { own: false, failed: true }, { own: false, ofProvider: true }, { own: false, gone: true, failed: true }, { own: false, gone: true, ofProvider: true }, { ofThis: true, accounts: 'reading' }, { accounts: 'unread' }].map((o) => X.modelsState(o)).join();
  ok(st8(M) === 'ok,ok,ok,ok,reading,unread,reading,unread,reading,ok,ok,accounts-reading,accounts-unread', 'the rows drawn for this account, or a list of the harness\'s own on its own service (with no answer too): Create may send what stands; a third party\'s rows for another account, or a third party\'s account without its list: not yet, or not read; an account removed elsewhere: the press goes, the hub refuses it by name; no accounts list yet: «Default» may name anybody\'s login, so the ACCOUNTS are still being read, or were not read', st8(M));
  const said8 = ['reading', 'unread', 'ok', 'accounts-reading', 'accounts-unread'].map((models) => M.createRefusal({ cwd: { status: 'ok', path: '/x' }, models, modelsNone: true })).map((r) => `${r.row}: ${r.key}`);
  ok(said8.join(' | ') === 'model: This account’s models are still being read | model: This account’s models could not be read — Create asks for them again | model: This account’s provider has no models — set them up first | account: Your accounts are still being read | account: Your accounts could not be read — Create asks for them again' && ['reading', 'accounts-reading', 'accounts-unread'].every((models) => M.createRefusal({ cwd: { status: 'ok', path: '/x' }, models, noAgent: true }) === null), 'why Create cannot run yet says it, before the «no models» of the account before — the models that were not read, or the accounts; a plain shell has neither', said8);
  { const app = rd('src/lib/app.js'), at = app.indexOf("const rowsOf = this._modelsState();\n      if (rowsOf !== 'ok') { this._askModelsNow(); showToast(rowsOf === 'accounts-unread' ? t('"), plan = app.indexOf('const plan = createPlan({'), go = app.indexOf('this.createSession({ ...plan.payload,');
    ok(at > plan && plan > 0 && go > at && !/\bawait\b/.test(app.slice(plan, go)), 'Create judges the rows between reading them and sending them, and waits for nothing in between', { plan, at, go });
    const WORDS = [...said8.filter((x) => !/no models/.test(x)).map((x) => x.replace(/^\w+: /, '')), ...['Your accounts are', 'This account’s models are'].map((x) => `${x} still being read — press Create again in a moment`), ...['Your accounts', 'This account’s models'].map((x) => `${x} could not be read — reading them again; press Create again in a moment`), 'The agent or the machine was changed while the folder was being prepared — press Create again', 'Nothing was started — the form was closed while its folder was being prepared'];
    const unsaid = WORDS.filter((k, i) => (i > 3 && !app.includes(`t('${k}')`)) || !['zh', 'ja'].every((l) => rd(`src/lib/i18n-${l}.js`).includes(`\n  ${JSON.stringify(k)}: `)));
    ok(WORDS.length === 10 && !unsaid.length, 'the sentences are said in Chinese and in Japanese, and Create says its own', unsaid); }
  { const r = (o) => M.createRefusal({ cwd: { status: 'ok', path: '/x' }, account: 'Work — signed out', ...o }), first = r({ models: 'unread', modelsNone: true });
    ok(first.row === 'account' && first.text === 'Work — signed out' && r({ cwd: { status: 'empty' } }).row === 'cwd' && r({ noAgent: true }) === null && r({ account: '' }) === null, 'a picked account that cannot be used refuses in its row\'s words: after the folder, before any models; a plain shell has none', first); }
  const row = { kind: 'tools', tools: ['Read', 'Bash', 'WebFetch'], keep: ['Bash'] };
  ok(M.toolCycle(row, 'Read', '') === 'allow' && M.toolCycle(row, 'Read', 'allow') === 'deny' && M.toolCycle(row, 'Read', 'deny') === '', 'a tool chip cycles default → ✓ → ✗ → default');
  ok(M.toolCycle(row, 'Bash', 'allow') === '', 'Bash goes ✓ → default: it never takes ✗ (deny beats allow — the vibespace-* allow rules stay)');
  ok(gateOf(eq(M.toolPickOf(row, { Read: 'allow', WebFetch: 'deny', Bash: 'deny' }), { allow: ['Read'], deny: ['WebFetch'] })) && M.toolPickOf(row, {}) === null, 'toolPickOf: the chip states as {allow, deny} (a forged ✗ Bash dropped); none ⇒ null');
  const cx = { kind: 'sandbox', sandbox: ['read-only', 'workspace-write'], approval: ['never', 'on-request'] };
  ok(verdictOf(eq(M.toolPickOf(cx, { sandbox: 'read-only', approval: 'bogus' }), { sandbox: 'read-only' })), 'codex: a pick outside the closed words is dropped');
  ok(M.toolChipText(row, { allow: ['Read'], deny: ['WebFetch'] }) === '✓Read ✗WebFetch' && M.toolChipText(cx, { sandbox: 'read-only', approval: 'never' }) === 'read-only · never', 'the chip words of a pick');
  const adapters = [{ id: 'gm', kind: 'gmail', label: 'IR mail' }, { id: 'lk', kind: 'lark', label: 'Co Lark' }, { id: 'sl', kind: 'slack', label: 'Vendor' }, { id: 'agents', kind: 'agents', builtin: true }, { id: 'hid', kind: 'x', listed: false }, { id: 'wh', kind: 'webhook', reach: 'paths' }];
  const grains = { gm: [{ principal: { kind: 'group', id: 'T-ir' }, authority: 'draft', authorityStored: 'send' }], lk: [{ principal: { kind: 'everyone', id: '*' }, authority: 'draft' }], sl: [{ principal: { kind: 'group', id: 'T-other' }, authority: 'send' }] };
  const CF = require(path.join(REPO, 'src/channel-filter.js'));   // THE channel door's verdict — the account model is handed it (unit what-it-may-use)
  const rows = M.accountRows(adapters, grains, ['T-ir'], {}, CF.rowNames);
  ok(verdictOf(eq(rows.map((r) => r.id), ['gm', 'lk', 'sl'])), 'accountRows: ONE list of the channel accounts — the built-in agents channel, an unlisted one and a non-grant reach are not ticks', rows.map((r) => r.id));
  ok(gateOf(rows[0].granted) && rows[0].authority === 'send' && gateOf(eq(rows[0].groups, ['T-ir'])) && gateOf(rows[1].granted) && gateOf(rows[1].everyone) && !rows[2].granted, 'a picked group\'s (stored send) or everyone\'s row is GRANTED; another group\'s is not');
  ok(M.tickState === undefined && M.bulkTick === undefined, 'v3: the 无 | 已选 | 全部 switch is gone (one or two tickable accounts — the switch was heavier than the rows)');
  const ex = M.accountRows(adapters, grains, ['T-ir'], { gm: [{ kind: 'conversation', key: 'claude:c-1', name: 'Q3 board' }, { kind: 'group', id: 'T-x' }], sl: [{ kind: 'conversation', key: 'c-2' }] }, CF.rowNames);
  ok(gateOf(ex[0].granted) && ex[0].except.length === 2 && ex[0].except[0].key === 'claude:c-1' && ex[0].except[1].id === 'T-x', 'v3: a granted row carries its grain\'s 「除了」 (a conversation by key, a group by id)', ex[0].except);
  const bogus = M.accountRows(adapters, grains, ['T-ir'], { gm: [{ kind: 'conversation', key: 'claude:c-1' }, { kind: 'bogus' }] }, CF.rowNames);
  ok(!bogus[0].granted && verdictOf(bogus[1].granted), 'unit what-it-may-use: THE channel door judges — a shapeless 「除了」 entry VOIDS its row (dropping an exception would widen it: the grant model\'s rule), so the account is not granted; the other rows stand', bogus.map((r) => [r.id, r.granted]));
  const picked = M.accountRows(adapters, grains, ['T-ir'], { gm: [{ kind: 'group', id: 'T-ir' }] }, CF.rowNames);
  ok(!picked[0].granted, 'unit what-it-may-use: a 「除了」 naming a PICKED group takes the account out (the door\'s verdict; the form\'s own test used to call it granted)', picked[0]);
  ok(verdictOf(M.accountRows(adapters, grains, ['T-ir'], {}).every((r) => !r.granted)), 'unit what-it-may-use: no verdict handed in ⇒ nothing is granted (fail closed — the model holds no membership test of its own)');
  ok(!/const mine = |mine\.has\(/.test(rd('src/lib/new-session-model.js')), 'unit what-it-may-use: the account model\'s private membership test is gone (no picked-group set, no `mine.has(` — the door\'s verdict decides which rows admit)');
  ok(verdictOf(eq(ex[2].except, [])), 'v3: a row no picked group grants draws no 除了 (there is no grant to leave anyone out of)');
  // r12738 t5: NOT READ IS NEVER EMPTY on the form too — an account whose grants are UNKNOWN (null: the channels index still reads) draws no
  // row at all, never a row that says nobody may use it; the form's loader marks it so from the account view's `indexReading`
  const unknown = M.accountRows(adapters, { ...grains, gm: null }, ['T-ir'], {}, CF.rowNames);
  ok(verdictOf(eq(unknown.map((r) => r.id), ['lk', 'sl'])), 'r12738 t5: an account whose grants are unknown while the channels index reads draws NO row (never «not granted»)', unknown.map((r) => r.id));
  const nsSrc = rd('src/lib/new-session-form.js');
  ok(gateOf(/if \(v && v\.adapter && v\.adapter\.indexReading\) \{ grains\[a\.id\] = null; return; \}/.test(nsSrc)), 'r12738 t5: the form\'s loader marks an account view that says the index reads as UNKNOWN (null), never as an empty list');
  const RED_ROWS = M.accountRows(adapters, { ...grains, gm: [] }, ['T-ir'], {}, CF.rowNames);
  ok(RED_ROWS.some((r) => r.id === 'gm' && !r.granted), 'CONTROL: the same account read as an EMPTY list (the loader before r12738) draws a row that says it is not granted — the leg above tells the two apart', RED_ROWS.map((r) => r.id));
  // r12774 F1 (the must): NOT READ IS NEVER EMPTY on the card — every account reached unknown: the reading line ALONE, never «No account
  // connected yet», never the Integrations door; some unknown: the known rows AND the line; the summary counts nothing while any is unknown
  const allUnknown = { gm: null, lk: null, sl: null };
  const nAll = M.unknownAccounts(adapters, allUnknown), rowsAll = M.accountRows(adapters, allUnknown, ['T-ir'], {}, CF.rowNames);
  const shapeAll = M.chanCardShape({ adaptersRead: true, rows: rowsAll.length, unknown: nAll });
  ok(nAll === 3 && rowsAll.length === 0 && shapeAll.shape === 'reading', `r12774 F1: EVERY account unknown while the index reads — no row, and the card draws the READING line (${shapeAll.shape}, ${nAll} not listed yet), never the no-account words`, { nAll, shapeAll });
  const someUnknown = { ...grains, gm: null }, nSome = M.unknownAccounts(adapters, someUnknown), rowsSome = M.accountRows(adapters, someUnknown, ['T-ir'], {}, CF.rowNames);
  const shapeSome = M.chanCardShape({ adaptersRead: true, rows: rowsSome.length, unknown: nSome });
  ok(nSome === 1 && rowsSome.length === 2 && shapeSome.shape === 'rows' && shapeSome.withReading === true, `r12774 F1: SOME unknown — the known rows (${rowsSome.length}) AND the reading line (${nSome} not listed yet)`, { nSome, shapeSome });
  ok(M.chanCardShape({ adaptersRead: true, rows: 0, unknown: 0 }).shape === 'noacc' && M.chanCardShape({ adaptersRead: false, rows: 0, unknown: 0 }).shape === 'loading' && M.chanCardShape({ adaptersRead: true, rows: 2, unknown: 0 }).withReading === false, 'r12774 F1: with nothing unknown the card is as before — no account connected (its words and door), the accounts being read, or the rows alone');
  { const fs2 = rd('src/lib/new-session-form.js'), at = fs2.indexOf('const cardShape = chanCardShape(');
    const noacc = fs2.indexOf("cardShape.shape === 'noacc' ? t('No account connected yet')", at), door = fs2.indexOf("cardShape.shape === 'noacc' ? ' ' + doorBtn('integrations'", at), sum = fs2.indexOf("this._ns.listUnread ? t('The channel accounts could not be read') : unknownN ? (readingN ? t('The channels are starting — {n} account(s) not listed yet', { n: unknownN }) : t('{n} account(s) could not be read just now — not listed here', { n: failedN })) : chanSum", at);
    ok(at > 0 && noacc > at && door > at && sum > at, 'r12774 F1: the form draws its channels card BY that shape — the no-account words and the Integrations door only for «noacc», and its summary counts nothing while any account is unknown', { at, noacc, door, sum }); }
  // r12793: the REDS are changed copies of the product (src/lib/new-session-model.js), never a lambda in the test
  const MC = mutantCopies('new-session-form', REPO), MSRC = rd('src/lib/new-session-model.js');
  const copyOf = async (from, to, what, tag) => { try { return await import(pathToFileURL(MC.write('src/lib/new-session-model.js', anchored(MSRC, from, to, what), tag)).href); } catch (e) { return { error: String((e && e.message) || e).split('\n')[0] }; } };
  const ANY_ROWS = await copyOf("  if (ofThis || gone || (own && !ofProvider)) return 'ok';", "  return 'ok';", 'Create sending whatever stands in the field', 'model-any-rows');
  ok(!ANY_ROWS.error && st8(ANY_ROWS) === [...Array(11).fill('ok'), 'accounts-reading', 'accounts-unread'].join(), 'RED (a copy that sends whatever stands in the field — the release\'s): the account before\'s model goes to this account\'s login', ANY_ROWS.error || st8(ANY_ROWS));
  const NO_GONE = await copyOf("  if (ofThis || gone || (own && !ofProvider)) return 'ok';", "  if (ofThis || (own && !ofProvider)) return 'ok';", 'a removed account judged like one whose list is on its way', 'model-no-gone');
  ok(!NO_GONE.error && st8(NO_GONE).endsWith(',unread,reading,accounts-reading,accounts-unread'), 'RED (a copy that knows no removed account): every press on it says that its models are being read, for good', NO_GONE.error || st8(NO_GONE));
  const NO_LIST = await copyOf("  if (accounts !== 'ok') return 'accounts-' + accounts;\n", '', 'the accounts not read taken for none', 'model-no-list');
  ok(!NO_LIST.error && st8(NO_LIST) === 'ok,ok,ok,ok,reading,unread,reading,unread,reading,ok,ok,ok,ok', 'RED (a copy that takes accounts not read yet for none — the release\'s): «Default» goes out with this harness\'s own models, whoever\'s login it names', NO_LIST.error || st8(NO_LIST));
  const NO_UNKNOWN = await copyOf("  if (unknown > 0) return { shape: 'reading', withReading: true };\n", '', 'the card ignoring unknown accounts', 'card-no-unknown');
  ok(!NO_UNKNOWN.error && NO_UNKNOWN.chanCardShape({ adaptersRead: true, rows: rowsAll.length, unknown: nAll }).shape === 'noacc', `RED (a copy of the model whose card ignores unknown accounts — 49d31e49b's card): every account unknown falls to «No account connected yet» with its Integrations door — the leg above is red on it`, NO_UNKNOWN.error || NO_UNKNOWN.chanCardShape({ adaptersRead: true, rows: 0, unknown: nAll }));
  // r12793 (b): an accounts list that could NOT be read is its own shape — its words and a read again, never «no account»
  ok(M.chanCardShape({ adaptersRead: true, listUnread: true, rows: 0, unknown: 0 }).shape === 'unread' && M.chanCardShape({ adaptersRead: false, listUnread: true }).shape === 'loading', 'r12793 (b): a failed accounts list draws the «could not be read» shape (never «noacc»)');
  const NO_UNREAD = await copyOf("  if (listUnread) return { shape: 'unread', withReading: false };", '  void 0;', 'a failed list read as no account', 'card-no-unread');
  ok(!NO_UNREAD.error && NO_UNREAD.chanCardShape({ adaptersRead: true, listUnread: true, rows: 0, unknown: 0 }).shape === 'noacc', 'RED (a copy without the unread shape — the release\'s): a failed accounts list says «No account connected yet» with its Integrations door', NO_UNREAD.error || NO_UNREAD.chanCardShape({ adaptersRead: true, listUnread: true, rows: 0, unknown: 0 }));
  // r12794: the failed cards and the unknown accounts are counted over the ONE filter the card lists by — an account reached ANOTHER way
  // whose card fetch failed is in neither; one grants account still being read is one reading, nought failed (never a negative count)
  { const two = [{ id: 'g1', kind: 'gmail', label: 'g1' }, { id: 'o1', kind: 'x', label: 'o1', reach: 'other' }];
    const sp = M.unknownSplit(two, { g1: null, o1: null }, { o1: true });
    ok(sp.unknown === 1 && sp.failed === 0 && sp.reading === 1, `r12794: an account reached another way with a failed card and one grants account being read — one reading, nought failed (${JSON.stringify(sp)})`, sp);
    const FILTER = "    if (!a || !a.id || a.builtin || a.listed === false || (a.reach && a.reach !== 'grants')) continue;   // the ONE filter: the accounts the card lists\n";
    const EARLY = await copyOf(FILTER, "    if (a && failed && failed[a.id]) bad++;\n" + FILTER, 'the failed marks counted over every adapter', 'split-early');
    const three = two.concat([{ id: 'o2', kind: 'x', label: 'o2', reach: 'other' }]);
    const spr = EARLY.error ? null : EARLY.unknownSplit(two, { g1: null, o1: null }, { o1: true }), spr3 = EARLY.error ? null : EARLY.unknownSplit(three, { g1: null, o1: null, o2: null }, { o1: true, o2: true });
    ok(!!spr && !!spr3 && !(spr.reading === 1 && spr.failed === 0) && spr3.reading < 0, `RED (a copy that counts the failed marks over EVERY adapter — f5f64d505's form): the grants account being read goes unsaid (${JSON.stringify(spr)}), and with two such accounts the reading count is below nought (${JSON.stringify(spr3)})`, EARLY.error || { spr, spr3 }); }
  // r12793 (a)/(b) in the form: a card whose fetch FAILED is unknown (counted not listed, its own words); a failed list sets the unread shape
  { const fs3 = rd('src/lib/new-session-form.js');
    ok(gateOf(/if \(!v \|\| v\.error \|\| !v\.adapter\) \{ grains\[a\.id\] = null; cardsUnread\[a\.id\] = true; return; \}/.test(fs3)) && gateOf(/const listRead = !!\(d && !d\.error && Array\.isArray\(d\.adapters\)\);/.test(fs3)) && gateOf(fs3.includes("this._ns.listUnread = !listRead;")),
      'r12793: the form\'s loader marks a card whose fetch FAILED as unknown (never an empty grant list) and a failed accounts list as unread (never an empty list)');
    ok(gateOf(fs3.includes("t('{n} account(s) could not be read just now — not listed here', { n: failedN })")) && gateOf(fs3.includes("cardShape.shape === 'unread' ? `<div class=\"ns-pv-via dim\" data-fact=\"chan-list-unread\">${escHtml(t('The channel accounts could not be read'))} ${rereadBtn}</div>`")) && gateOf(fs3.includes("if (e.target.closest('[data-ns-reread]')) { e.preventDefault(); this._nsLoadAccounts(); return; }")),
      'r12793: a failed card says it could not be read (not «the channels are starting»), a failed list draws its own line, each with the form\'s own read again (it reads the accounts again in place)'); }
  const sm = M.resourceSummary({ rows, ticks: { sl: true } });
  ok(gateOf(eq(sm, { granted: 2, ticked: 1, todo: 0 })) && verdictOf(eq(M.resourceSummary({ rows, ticks: {} }), { granted: 2, ticked: 0, todo: 1 })), 'v3 phone: the 频道 accordion line — through the groups / ticked here / left to tick (the yellow mark)', sm);
  ok(gateOf(eq(M.toggleGroup(['T-a'], 'T-b'), ['T-a', 'T-b'])) && verdictOf(eq(M.toggleGroup(['T-a', 'T-b'], 'T-a'), ['T-b'])), 'the group chips keep the order picked (unpick removes one)');
  ok(M.nameHint('/home/u/work/payments/') === 'payments' && M.nameHint('~') === null && M.nameHint('') === null, 'the name\'s placeholder is the folder\'s own name');
  ok(gateOf(eq(M.groupReach([{ keys: ['a', 'b'] }, { keys: ['b', 'c'] }]), { groups: 2, sessions: 3 })) && verdictOf(eq(M.groupReach([]), { groups: 0, sessions: 0 })), 'v3: the 「会话」 sentence READS the left column — the groups joined and their sessions, a session in two groups counted once');
  ok(!/^\s*import\b|require\(/m.test(rd('src/lib/new-session-model.js')) && !/^\s*import\b|require\(/m.test(rd('src/new-session-spec.js')), 'both fact modules are PURE (import nothing)');
}

console.log('④ the wiring');
{
  const ws = rd('src/ws-create.js');
  ok(gateOf(/const spawnGroups = spawnGroupIds\(data\);/.test(ws)) && verdictOf(/_initialGroupId: spawnGroups\[0\] \|\| null,\s*\n\s*_initialGroupIds: spawnGroups,/.test(ws)), 'ws-create: the session holds the list (its first stays _initialGroupId)');
  ok(verdictOf(/taskId: session\._initialGroupId \|\| null,[^\n]*\n\s*taskIds: session\._initialGroupIds && session\._initialGroupIds\.length \? session\._initialGroupIds : undefined,/.test(ws)), 'the meta keeps `taskId` for old pages and adds `taskIds`');
  ok(!/initialGroupId: \(typeof data\.taskId/.test(ws), 'no create-time ask re-reads the single taskId (the browser ladder asks with the list)');
  ok((rd('src/server/boot-restore.js').match(/_initialGroupIds: spawnGroupIds\(meta\)/g) || []).length === 2, 'boot-restore reads the list back on the two paths that restore the spawn group');
  // THE CENSUS: every groupsForSession({… initialGroupId: X._initialGroupId …}) also passes X._initialGroupIds
  const files = ['server.js', ...['src', 'src/server'].flatMap((d) => fs.readdirSync(path.join(REPO, d)).filter((f) => f.endsWith('.js')).map((f) => `${d}/${f}`))];
  const census = (src) => [...src.matchAll(/initialGroupId: ([\w.[\]]+)\._initialGroupId\b(?!s)/g)].filter((m) => !src.slice(m.index, m.index + 200).includes(`initialGroupIds: ${m[1]}._initialGroupIds`)).length;
  const sites = files.reduce((n, f) => n + (rd(f).match(/initialGroupId: [\w.[\]]+\._initialGroupId\b(?!s)/g) || []).length, 0);
  const missing = files.flatMap((f) => (census(rd(f)) ? [f] : []));
  ok(sites >= 15 && missing.length === 0, `every groupsForSession ask that passes the spawn group passes the list too (${sites} sites)`, missing.join(' '));
  ok(census('tasks.groupsForSession({ sessionKey: k, cwd: s.cwd, initialGroupId: s._initialGroupId })') === 1, 'CONTROL: a planted ask without the list is caught');
  const life = rd('src/lib/session-lifecycle.js');
  ok(gateOf(/taskIds: Array\.isArray\(taskIds\) \? taskIds : undefined,/.test(life)) && verdictOf(/_birthBind: spawnGroups\.length \? \{ groupId: spawnGroups\[0\], groupIds: spawnGroups\.slice\(\), by: null, \.\.\.\(asker \? \{ who: asker, \.\.\.\(askedUnder\.length \? \{ under: askedUnder \} : \{\}\) \} : \{\}\), \.\.\.\(over && over\.after \? \{ follows: over\.after \} : \{\}\) \} : null,/.test(rd('src/ws-create.js'))), 'the page sends taskIds, and the hub owes the conversation EVERY group picked once its id exists (row B-16eb: the page adds none by itself)');
  ok(verdictOf(/tools: savedCfg\.tools,/.test(life)), 'a resume re-passes the conversation\'s 可用工具 pick (the CLI records none of it)');
  const app = rd('src/lib/app.js');
  ok(gateOf(/taskId: taskIds\[0\] \|\| undefined,\s*\n\s*taskIds,\s*\n\s*tools: v\.tools \|\| undefined,/.test(rd('src/lib/new-session-model.js'))) && gateOf(/taskIds: this\._nsTaskIds\?\.\(\) \|\| \[\], tools: this\._nsToolPick\?\.\(\) \|\| undefined,/.test(app)) && verdictOf(/this\.createSession\(\{ \.\.\.plan\.payload, ticked, openAt \}\);/.test(app)), 'Create sends the groups in order + the tools pick (through the PURE createPlan — lane new-session-layout-v3-build)');
  const form = rd('src/lib/new-session-form.js');
  const writes = [...form.replace("fetchJson('/api/automation/keys/read', { method: 'POST' })", 'A PERSON\'S READ, by POST (row B-fa62)').matchAll(/method: '(PUT|POST|PATCH|DELETE)'/g)].map((m) => m[1]);
  ok(gateOf(eq([...writes].sort(), ['POST', 'PUT'])) && gateOf(/\/api\/channels\/adapters\/\$\{encodeURIComponent\(acc\.id\)\}\/access`, \{ method: 'PUT'/.test(form)) && gateOf(/withCreateAccess\(st\.access, cid\)/.test(form)) && verdictOf(/\/api\/automation\/keys\/\$\{encodeURIComponent\(key\.id\)\}\/grants`, \{ method: 'POST'[^\n]*subjects: \[`session:\$\{cid\}`\], reach: 'opened' \}/.test(form)), 'the right column writes TWO stores, each through its existing route: the account grain\'s access list (the stamp it read rides as `base`) and — r5746 unit two — the automation keys\' grants (POST …/grants: the new conversation, the narrowest reach)');
  // …and where that list moved since it was read it is read again, once. Two names say so: a list that differs, and one that differs by a mark this page had not read (round 827: such a stamp is that of a page from before the update)
  { const at = form.indexOf('  App.prototype._nsWriteAccess = async function (acc, cid, again = true) {'), text = form.slice(at, form.indexOf('\n  };\n', at) + 6), retried = async (src, answers) => {
      const App = function () { }, reads = [], sent = [], said = []; new Function('App', 'grainState', 'withCreateAccess', 'fetchJson', 'showToast', 't', 'window', src)(App, async () => { reads.push(1); return { access: [], stamp: `s${reads.length}` }; }, S.withCreateAccess, async (u, o) => { sent.push(JSON.parse(o.body).base); return answers[sent.length - 1]; }, (m) => said.push(m), (s) => s, {});
      await new App()._nsWriteAccess({ id: 'a1', label: 'Chat' }, 'cid-9'); return [sent.join(), said.length].join('|'); }, no = (code) => ({ code, error: code }), GOOD = { ok: true };
    const got = [await retried(text, [no('grain-changed'), GOOD]), await retried(text, [no('base_needed'), GOOD]), await retried(text, [no('base_needed'), no('base_needed')]), await retried(text, [no('bad-access')])], red = await retried(anchored(text, "(r.code === 'grain-changed' || r.code === 'base_needed')", "r.code === 'grain-changed'", 'one name alone'), [no('base_needed'), GOOD]);
    ok(verdictOf(eq(got, ['s1,s2|0', 's1,s2|0', 's1,s2|1', 's1|1'])), 'the tick of a channel account over a list that moved: read again and sent once more, by either name; refused twice, or for another reason, it is said', got);
    ok(red === 's1|1', 'RED (`base_needed` is no list that moved, as it was): the conversation gets nothing, and the person is told to reload', red); }
  // row B-604a: what was ticked goes WITH the create, and the hub gives it once it knows that the conversation began there (test-start-ticks); this page keeps no list of its own and writes none later
  ok(gateOf(/const ticked = \{ channels: \(this\._nsChannelTicks\?\.\(\) \|\| \[\]\)\.map\(\(a\) => a\.id\), keys: \(this\._nsKeyTicks\?\.\(\) \|\| \[\]\)\.map\(\(k\) => k\.id\) \};/.test(app)) && verdictOf(/ticked: \(!resumeId && ticked\) \|\| undefined,/.test(life)), 'the channel accounts and automation keys ticked go with the create, by their ids alone, and never with a start of an older conversation');
  const pages = fs.readdirSync(path.join(REPO, 'src/lib')).filter((f) => f.endsWith('.js')).filter((f) => /_nsCreated|_nsGrantPending|_nsPendingGrants|pendingBindVerdict|_pendingCreateNames|_pendingForkTitles/.test(rd(`src/lib/${f}`)));
  ok(eq(pages, []), 'CENSUS: no page keeps a grant, a name or a title of a create for later', pages.join(' '));
}

console.log('⑤ the folder follows its Task Group until the person edits (lane new-session-group-folder-link)');
{
  const P = require(path.join(REPO, 'src/path-candidates.js'));
  const NONE = { value: '', origin: 'empty', from: null };
  const A = { id: 'T-a', folders: ['/w/studio/'] }, B = { id: 'T-b', folders: ['/w/payments'] }, N = { id: 'T-n', folders: [] };
  const seen = new Set();
  const note = (f) => { seen.add(f.origin); return f; };
  // the owner's sequence: pick 工作 → folder; × it; pick another → the folder changes
  let f = note(M.folderOnOpen({ groups: [] }));
  ok(verdictOf(eq(f, NONE)), 'opened with nothing: the folder is empty — and it follows the groups');
  let prev = f; f = note(M.folderOnGroups(f, [A]));
  ok(gateOf(eq(f, { value: '/w/studio', origin: 'derived-group', from: 'T-a' })) && M.folderShows(prev, f) === '/w/studio', 'add A ⇒ A\'s first folder, DERIVED from A — the field is told to show it', { f, shows: M.folderShows(prev, f) });
  prev = f; f = note(M.folderOnGroups(f, []));
  ok(gateOf(eq(f, NONE)) && M.folderShows(prev, f) === '', 'remove A ⇒ empty again, the field cleared (nothing typed was there)', { f, shows: M.folderShows(prev, f) });
  prev = f; f = note(M.folderOnGroups(f, [B]));
  ok(f.value === '/w/payments' && f.from === 'T-b' && M.folderShows(prev, f) === '/w/payments', 'remove A, add B ⇒ B\'s folder (THE FINDING: the shipped one-shot kept A\'s)', f);
  ok(M.folderShows(f, M.folderOnGroups(f, [B])) === null, 'the same groups again ⇒ nothing to rewrite');
  const two = M.folderOnGroups(M.folderOnGroups(null, [A]), [A, B]);
  ok(two.from === 'T-a' && two.value === '/w/studio', 'two groups ⇒ the FIRST picked group\'s folder', two);
  const next = M.folderOnGroups(two, [B]);
  ok(next.from === 'T-b' && M.folderShows(two, next) === '/w/payments', 'the first of two removed ⇒ the next picked group\'s folder', next);
  ok(M.groupFolder([N, B]).from === 'T-b' && verdictOf(eq(M.groupFolder([N]), NONE)), 'a group without a folder passes the turn to the next; none ⇒ empty');
  ok(M.folderOnGroups(M.folderOnGroups(null, [A]), [B, A]).from === 'T-b', 'reordered (B now first) ⇒ B\'s folder');
  // type ⇒ frozen
  const typed = note(M.folderOnEdit(two, '~/mine'));
  ok(typed.origin === 'typed' && typed.value === '~/mine' && M.folderOnGroups(typed, [B]) === typed && M.folderOnGroups(typed, []) === typed, 'type ⇒ FROZEN: adding, removing or reordering groups never moves it', typed);
  ok(M.folderShows(typed, M.folderOnGroups(typed, [B])) === null, '…and the field is never rewritten under the person\'s text');
  // clear the typed text ⇒ derived again (on leaving, or the next group change — never under the caret)
  const cleared = M.folderOnEdit(typed, '   ');
  ok(verdictOf(eq(cleared, NONE)), 'clear the typed text ⇒ it follows the groups again (empty for now: nothing is refilled while typing)');
  const left = M.folderOnLeave(cleared, [A, B]);
  ok(left.from === 'T-a' && M.folderShows(cleared, left) === '/w/studio', 'leaving the field empty ⇒ the first group\'s folder again, shown', left);
  ok(M.folderOnGroups(cleared, [B]).from === 'T-b', '…or the next group change derives it');
  ok(M.folderOnLeave(typed, [A]) === typed && M.folderOnLeave(two, [B]) === two, 'leaving changes nothing else (a typed or a derived folder stays)');
  // what the field committed
  ok(M.folderOnCommit(two, { text: '/w/studio', derived: true, how: 'blur' }) === two, 'a commit of the derived text, untouched (info.derived) ⇒ still derived');
  const picked = M.folderOnCommit(two, { text: '~/workspace/studio/测试', derived: false, how: 'pick' });
  ok(picked.origin === 'typed' && picked.value === '~/workspace/studio/测试', 'a pick / a 由名字 chip / the picker ⇒ the person\'s (typed)', picked);
  ok(gateOf(eq(M.folderOnCommit(null, null), NONE)) && verdictOf(eq(M.folderOnCommit(NONE, null), NONE)), 'no answer ⇒ nothing changes');
  // the open
  const fromGroup = note(M.folderOnOpen({ cwd: '/w/studio', groups: [A] }));
  ok(fromGroup.origin === 'derived-group' && fromGroup.from === 'T-a', 'opened from a group (its folder + its id) ⇒ derived — it follows', fromGroup);
  ok(M.folderOnGroups(fromGroup, []).origin === 'empty' && M.folderOnGroups(fromGroup, [B]).from === 'T-b', '…so removing that group and picking another changes it');
  const place = note(M.folderOnOpen({ cwd: '/srv/elsewhere', groups: [A] }));
  ok(place.origin === 'prefill-cwd' && place.value === '/srv/elsewhere' && M.folderOnGroups(place, [B]) === place && M.folderShows(null, place) === null, 'opened on a folder (a folder\'s «+») ⇒ the person\'s place: kept through every group change', place);
  ok(M.folderOnCommit(place, { text: '/srv/elsewhere', derived: false, how: 'blur' }) === place, '…and a blur over it unchanged keeps it what it was');
  ok(M.folderOnOpen({ cwd: '', groups: [A] }).from === 'T-a', 'opened with a group and no folder ⇒ the group\'s');
  // the machine
  const H = { id: 'T-h', folders: ['h-mac::/Users/me/p', '/w/local'] };
  ok(M.groupFolder([H], '').value === '/w/local' && M.groupFolder([H], 'h-mac').value === '/Users/me/p', 'a folder declared for one machine counts on that machine only');
  ok(gateOf([...seen].every((o) => M.FOLDER_ORIGINS.includes(o))) && gateOf(M.FOLDER_ORIGINS.every((o) => seen.has(o) || o === 'typed')) && verdictOf(seen.has('typed')), 'every origin the machine produces is a declared one, and each declared one is produced', [...seen]);
  // RED CONTROL — the shipped rule (new-session-form.js _nsSetGroups at c1dfc1af): the FIRST group picked fills an EMPTY field once
  const base = (steps) => { let cwd = '', ids = []; for (const [op, g] of steps) { const before = ids; ids = op === '+' ? [...ids, g.id] : ids.filter((x) => x !== g.id); if (op === '+' && !before.length && g.folders[0] && !cwd.trim()) cwd = g.folders[0]; } return cwd; };
  ok(base([['+', A], ['-', A], ['+', B]]) === '/w/studio/', 'RED CONTROL: the shipped one-shot keeps A\'s folder after × A, + B (the owner\'s report)', base([['+', A], ['-', A], ['+', B]]));

  // THE 由名字 CHIPS PER STATE (PURE path-candidates nameChips — what the field paints under itself)
  const L = { home: '/home/u', dirs: { '~/workspace/studio': { kids: ['old'] }, '~/workspace/studio/old': { kids: [] }, '~/pay': { kids: [] } } };
  const G1 = { id: 'T-a', name: '工作', color: '#4a8', folders: ['~/workspace/studio'], selected: true }, G2 = { id: 'T-b', name: 'Pay', color: '', folders: ['~/pay'], selected: true };
  ok(gateOf(eq(P.nameChips({ groups: [G1], listing: L, name: '' }), [])) && verdictOf(eq(P.nameChips({ groups: [G1], listing: L, name: '   ' }), [])), 'the name empty ⇒ no 由名字 chips (the row says nothing about it)');
  const c1 = P.nameChips({ groups: [G1], listing: L, name: '测试' });
  ok(gateOf(eq(c1.map((c) => [c.path, c.isNew]), [['~/workspace/studio/测试', true], ['~/测试', true]])) && c1[0].group.name === '工作' && c1[1].group === null, 'name 测试 + 工作 picked ⇒ 新建 ~/workspace/studio/测试, then ~/测试 (the owner\'s screenshot)', c1);
  const c2 = P.nameChips({ groups: [G1, G2], listing: L, name: 'old' });
  ok(verdictOf(eq(c2.map((c) => [c.path, c.isNew]), [['~/workspace/studio/old', false], ['~/pay/old', true], ['~/old', true]])), 'two groups ⇒ one per group in the order picked, then home; a folder that is there is no 新建', c2);
  ok(verdictOf(eq(P.nameChips({ groups: [{ ...G1, selected: false }], listing: L, name: 'x' }).map((c) => c.path), ['~/x'])), 'a group offered but not picked gives no 由名字 chip (home only)');
  ok(verdictOf(eq(P.nameChips({ groups: [G1], listing: L, name: 'a/b' }).map((c) => c.path), ['~/workspace/studio/a-b', '~/a-b'])), 'a slash in the name never makes a path of two levels');

  // the wiring: the decisions are the PURE ones, the one-shot is gone, the field paints its own chips
  const form = rd('src/lib/new-session-form.js'), app = rd('src/lib/app.js'), pf = rd('src/lib/path-field.js');
  ok(gateOf(/App\.prototype\._nsSetGroups = function[^]*?this\._nsFolderFollow\(\);/.test(form)) && !/!before\.length/.test(form), '_nsSetGroups re-derives through the model (the one-shot `!before.length` prefill is gone)');
  ok(gateOf(/folderOnEdit\(this\._ns\.folder, e\.target\.value\)/.test(form)) && gateOf(/folderOnCommit\(this\._ns\.folder, info\)/.test(form)) && gateOf(/folderOnLeave\(/.test(form)) && verdictOf(/this\._cwdField\.setDerived\(text, \{ note \}\)/.test(form)), 'typing, a commit and leaving go through the model; a derived folder is SHOWN through setDerived');
  ok(gateOf(/kind: 'folder', chips: true, id: 'new-session-cwd'/.test(app)) && gateOf(/onCommit: \(info\) => this\._nsFolderCommitted\?\.\(info\)/.test(app)) && !/_fillCwdRecent|paintFolderChips/.test(app), 'New Session switches on the field\'s own chips row (one row) — _fillCwdRecent\'s second painter is retired');
  ok(verdictOf(/this\._nsFolderOpen\(cwd \|\| ''\);/.test(app)), 'every open goes through folderOnOpen');
  ok(gateOf(/const names = nameChips\(inp\)/.test(pf)) && gateOf(/setDerived, refresh,/.test(pf)) && verdictOf(/^  paint\(\);   \/\/ the chips row waits for refresh\(\)/m.test(pf)), 'the field: PURE nameChips paints the 由名字 chips, setDerived is on the handle, no chips painted at construction (no fetch at boot)');
}

console.log('⑥ what Create sends — the v3 choices give the v2 form\'s bytes (lane new-session-layout-v3-build)');
{
  // THE v2 FORM'S CREATE (c1dfc1af src/lib/app.js, the .btn-create click handler), transcribed over the same control
  // values: the shell road first (terminalOnly(backend) ⇒ openShellTerminal(cwd || undefined, { hostId })), then the
  // createSession object literal in its own order. (Quoted here: the Actions runner's depth-1 checkout has no c1dfc1af.)
  const v2Create = (c) => {
    const backend = c.backend || 'claude'; const hostId = c.hostId || undefined; const cwd = String(c.cwd || '').trim();
    if (c.backend === 'shell') return { shell: [cwd || undefined, { hostId }] };
    const taskIds = c.taskIds || [];
    return { create: { backend, hostId, mode: c.mode, cwd, name: c.name.trim() || M.nameHint(cwd) || '',
      model: c.model === '__custom__' ? (c.modelCustom.trim() || '') : c.model, permission: c.permission, effort: c.effort,
      extraArgs: c.extraArgs.trim(), taskId: taskIds[0] || undefined, taskIds, tools: c.tools || undefined,
      accountId: c.accountId || undefined, browserProfileId: c.browserProfileId || undefined, browserProfileOrigin: c.browserProfileOrigin || undefined,
      worktree: c.worktreeSupported && !!c.worktree } };
  };
  // THE SAME CHOICE IN THE v3 FORM: «Terminal (plain shell)» on the backend row → the header's Terminal (noAgent); Mode
  // «Terminal» with a harness → the fold's tick «Run in the harness's own terminal UI» (tui)
  const v3Create = (c, plan = M.createPlan) => { const p = plan({ ...c, noAgent: c.backend === 'shell', tui: c.mode === 'terminal' }); return p.login ? { shell: [p.login.cwd, { hostId: p.login.hostId }] } : { create: p.payload }; };
  const choices = [];
  for (const backend of ['claude', 'codex', 'opencode', 'antigravity', 'shell']) for (const mode of ['chat', 'terminal']) for (const hostId of ['', 'h-mac'])
    for (const model of ['', 'claude-opus-5-5', '__custom__']) for (const name of ['', '  Roadshow  ']) for (const taskIds of [[], ['T-a', 'T-b']])
      for (const tools of [null, { allow: ['Read'], deny: ['WebFetch'] }]) for (const accountId of ['', 'acc-1']) for (const browserProfileId of ['', 'bp-1'])
        for (const [worktreeSupported, worktree] of [[true, true], [false, true]])
          choices.push({ backend, mode, hostId, cwd: ' /home/u/work/roadshow ', name, model, modelCustom: ' fast ', permission: 'acceptEdits', effort: 'high', extraArgs: ' --verbose ', taskIds, tools, accountId, browserProfileId, browserProfileOrigin: browserProfileId ? 'task-group' : '', worktreeSupported, worktree });
  const diff = choices.filter((c) => JSON.stringify(v2Create(c)) !== JSON.stringify(v3Create(c)));
  ok(choices.length === 3840 && diff.length === 0, `every one of ${choices.length} choices sends the v2 form's bytes (the road, every field, the order)`, diff.slice(0, 2).map((c) => [JSON.stringify(v2Create(c)), JSON.stringify(v3Create(c))]));
  ok(v3Create({ ...choices[0], backend: 'claude', mode: 'terminal' }).create.mode === 'terminal' && v3Create({ ...choices[0], backend: 'claude', mode: 'chat' }).create.mode === 'chat', 'the harness\'s own terminal UI ticked ⇒ mode terminal (ws-create\'s pty-wrapper road); unticked ⇒ the chat');
  // CHAT (INTERACTIVE) (row B-1c52): a terminal with a form of its own; the word «form» stands in no other choice's frame
  { const at = { ...choices[0], backend: 'claude', noAgent: false }, third = M.createPlan({ ...at, third: true }).payload, both = M.createPlan({ ...at, tui: true, third: true }).payload, tui = M.createPlan({ ...at, tui: true, third: false }).payload, { form, ...rest } = third;
    ok(form === 'interactive' && both.form === 'interactive' && JSON.stringify(rest) === JSON.stringify(tui) && !('form' in tui) && !choices.some((c) => 'form' in (v3Create(c).create || {})) && !!M.createPlan({ ...at, noAgent: true, third: true }).login, 'Chat (interactive) ⇒ the terminal\'s own frame with form «interactive»; no other choice knows that word, and a plain shell has none', third); }
  { const chip = (v) => M.footerChips({ backend: 'claude', backendLabel: 'Claude', kind: 'chat', ...v }, []).some((c) => JSON.stringify(c).includes('Chat (interactive)')); ok(chip({ third: true }) && !chip({}) && !chip({ third: true, shell: true }), 'the footer says it where it is ticked'); }
  { const names = /const FOLD_NAMES = \{([^}]*)\}/.exec(rd('src/lib/new-session-form.js'))[1], ids = /const FOLD_IDS = \{([^}]*)\}/.exec(rd('src/lib/new-session-form.js'))[1]; ok(M.FOLD_ROWS.every((k) => new RegExp(`\\b${k}: '`).test(names) && new RegExp(`\\b${k}: '`).test(ids)), 'each row of the fold has its name on the closed fold and its place in the form', { names, ids }); }
  // …its row: only where the hub says that it starts one here, asked once an open form
  { const form = rd('src/lib/new-session-form.js'), painter = (src) => { const i = src.indexOf('  App.prototype._nsPaintThird = function () {'), j = src.indexOf('\n  };\n', i); if (i < 0 || j < 0) throw new Error('the form no longer has its painter'); return src.slice(src.indexOf('function', i), j + 4); };
    const paint = async (src, answer) => { let asked = 0, drawn = 0; const cls = new Set(), els = { 'row-third': { classList: { toggle: (k, on) => (on ? cls.add(k) : cls.delete(k)) } }, 'input-third': { checked: false }, 'input-backend': { value: 'claude' }, 'input-host': { value: '' } }, box = els['input-third'], app = { _ns: {}, _nsRender() { drawn++; this._nsPaintThird(); } };
      app._nsPaintThird = new Function('$', 'fetchJson', `return (${painter(src)});`)((id) => els[id] || null, async (url) => { asked++; if (url !== '/api/backend-status?only=interactive') throw new Error(url); return answer; });
      const out = [], step = async (set = {}) => { for (const [k, v] of Object.entries(set)) els[k].value = v; app._nsPaintThird(); await new Promise((r) => setImmediate(r)); out.push([!cls.has('hidden'), box.checked]); }; await step(); box.checked = true; await step(); await step({ 'input-host': 'h1' }); await step({ 'input-host': '' }); box.checked = true; await step({ 'input-backend': 'codex' }); await step({ 'input-backend': 'claude' }); box.checked = true; app._nsLeading = () => true; await step(); return { out, asked, drawn }; };
    const on = await paint(form, { claude: { interactive: true } }), off = await paint(form, {}), old = await paint(form, { claude: { installed: true } }), broke = await paint(form, { error: 'HTTP 500' }), hid = Array(7).fill([false, false]);
    ok(verdictOf(eq(on, { out: [[true, false], [true, true], [false, false], [true, false], [false, false], [true, false], [false, false]], asked: 1, drawn: 1 })) && [off, old, broke].every((x) => verdictOf(eq(x, { out: hid, asked: 1, drawn: 0 }))), 'its row stands where the hub said that this program starts so on its own machine, asked once an open form; another machine, another program, who begins a team as its lead, a hub whose switch is off, one of before, no answer: no row, no tick stays behind it, and the form is not drawn again under somebody who types', { on, off, old, broke });
    const part = (src, name) => { const i = src.indexOf(`  App.prototype.${name} = function `), j = src.indexOf('\n  };\n', i); if (i < 0 || j < 0) throw new Error(`the form no longer has its ${name}`); return src.slice(src.indexOf('function', i), j + 4); };
    const twice = async (src) => { const cls = new Set(), els = { 'row-third': { classList: { toggle: (k, on) => (on ? cls.add(k) : cls.delete(k)) } }, 'input-third': { checked: false }, 'input-backend': { value: 'claude' }, 'input-host': { value: '' } }, $ = (id) => els[id] || null, answers = [{ error: 'HTTP 500' }, { claude: { interactive: true } }], out = []; let asked = 0;
      const app = { _ns: {}, _nsSetup() { }, _nsLoadAccounts() { }, _nsLoadKeys() { }, _nsRender() { this._nsPaintThird(); } }; app._nsPaintThird = new Function('$', 'fetchJson', `return (${painter(src)});`)($, async () => answers[asked++]); app._nsOpen = new Function('$', 'localStorage', 'FOLD_KEY', `return (${part(src, '_nsOpen')});`)($, { getItem: () => null }, 'k');
      for (let n = 0; n < 2; n++) { app._nsOpen({}); await new Promise((r) => setImmediate(r)); out.push(!cls.has('hidden')); } return { out, asked }; };
    const each = await twice(form), once = await twice(anchored(form, 'teamBusy: null, third: null };', 'teamBusy: null };', 'the answer of before goes on'));
    ok(verdictOf(eq(each, { out: [false, true], asked: 2 })) && verdictOf(eq(once, { out: [false, false], asked: 1 })), 'the hub is asked again at each open of the form: one answer that failed hides the row no longer than that · RED: the answer of before carried on, and the row is gone until the page is loaded again', { each, once });
    const ids = /const ids = \{([^}]*)\}/.exec(part(form, '_nsReveal'))[1], chips = M.footerChips({ backend: 'claude', backendLabel: 'Claude', kind: 'chat', model: 'm', effortRow: true, effort: 'high', permission: 'plan', tools: 'x', tui: true, third: true, hostRow: true, accountRow: true, argsRow: true, args: '-x', worktreeRow: true, worktree: true }, []).map((c) => c.row), bare = chips.filter((k) => k !== 'groups' && !new RegExp(`\\b${k}: `).test(ids));
    ok(chips.includes('third') && chips.length > 8 && !bare.length, 'each chip of the footer leads to its row', { chips, bare }); }
  const shellPlan = M.createPlan({ noAgent: true, backend: 'shell', cwd: '', hostId: '' });
  ok(verdictOf(eq(shellPlan, { login: { cwd: undefined, hostId: undefined } })), 'the header\'s Terminal ⇒ a login shell (openShellTerminal) — no payload, no harness', shellPlan);
  // CONTROL: a plan that forgets the tick (always the chat) — the matrix must say no
  const noTick = (v) => { const p = M.createPlan(v); if (p.payload) p.payload.mode = 'chat'; return p; };
  const caught = choices.filter((c) => JSON.stringify(v2Create(c)) !== JSON.stringify(v3Create(c, noTick))).length;
  const want = choices.filter((c) => c.backend !== 'shell' && c.mode === 'terminal').length;
  ok(caught === want && want === 1536, `CONTROL: a plan that drops the terminal-UI tick differs on exactly the harness × terminal choices (${caught} of ${want})`);
}

// B-a858: an OPEN form's right column is live — the setup's live block (sliced from src/lib/new-session-form.js) run over stubs with
// a MANUAL clock: grant landings coalesce into ONE re-read; a Task Group delta re-reads only when its meta moved (metaChanged), a
// channel account connected / removed too; typing or a press in the column defers it to the release (anywhere on the page) / the
// blur, a picked select does not; the profiles' admission is asked again with its own key (the old answer kept meanwhile); a
// closed form re-reads nothing
const HOLD = (() => { const rows = rd('src/lib/may-use-rows.js'), at = rows.indexOf('export function pressHold('); return rows.slice(at + 'export '.length, rows.indexOf('\n}\n', at) + 3); })(), holdOf = (text) => new Function(`return ${text}`)();
{
  const src = fs.readFileSync(path.join(REPO, 'src/lib/new-session-form.js'), 'utf8');
  const at = src.indexOf('    { const shown = () =>'), end = at > 0 ? src.indexOf('\n    }\n', at) : -1;
  const blk = at > 0 && end > at ? src.slice(at, end + 6) : '';
  const TD = require(path.join(REPO, 'src/task-delta.js'));
  const run = (code) => {
    const h = {}, doc = {}, ws = [], loads = [], asks = [], keyLoads = []; let hidden = false; const timers = [];
    const mkEl = (tag, type) => ({ tagName: tag, type });
    const TEXT = mkEl('INPUT', 'text'), SEL = mkEl('SELECT'), OUT = mkEl('BUTTON');
    const right = { contains: (x) => x === TEXT || x === SEL, addEventListener: (k, fn) => { h['right:' + k] = fn; } };
    const els = { 'dialog-new-session': { classList: { contains: () => hidden } }, 'ns-right': right };
    const document = { activeElement: OUT, addEventListener: (k, fn) => { doc[k] = fn; } };
    const self = { _ns: {}, ws: { onGlobal: (fn) => ws.push(fn) }, _nsLoadAccounts() { loads.push(1); }, _nsLoadKeys() { keyLoads.push(1); }, _nsAdmits: { key: 'tg-1,tg-2', sig: 'p1:"only"', profiles: [{ id: 'p1', ok: true }] }, _nsAdmitsAsk: 'tg-1,tg-2\u0000p1:"only"', _loadNsAdmits(ids, sig) { asks.push([ids.join(','), sig, this._nsAdmitsAsk]); } };
    const sync = { init() {}, on: (n, k, fn) => { if (n === 'grants') h.sync = fn; } };
    const later = (fn) => { timers.push(fn); return timers.length; };
    try { new Function('$', 'document', 'getStateSync', 'metaChanged', 'pressHold', 'setTimeout', 'clearTimeout', code).call(self, (id) => els[id], document, () => sync, TD.metaChanged, (box, o) => holdOf(HOLD)(box, { ...o, document, later }), later, (id) => { if (id) timers[id - 1] = null; }); } catch (e) { return { err: String(e && e.message) }; }
    const flush = () => { while (timers.some(Boolean)) { const i = timers.findIndex(Boolean); const fn = timers[i]; timers[i] = null; fn(); } };
    const fire = (k, ...x) => { if (typeof h[k] === 'function') h[k](...x); };
    const out = {};
    fire('sync'); fire('sync'); fire('sync'); flush(); out.coalesced = loads.length;
    out.keptAnswer = !!self._nsAdmits && self._nsAdmits.profiles.length === 1; out.asked = asks.length ? asks[0] : null;
    ws[0]({ type: 'tasks-updated', changed: [{ id: 'tg-1', patch: { progress: [] } }] }); flush(); out.logOnly = loads.length;
    ws[0]({ type: 'tasks-updated', changed: [{ id: 'tg-1', patch: { name: 'renamed' } }] }); flush(); out.meta = loads.length;
    ws[0]({ type: 'channels-updated', changed: ['c1'], changedKeys: ['acc-1/c1'], partial: true }); ws[0]({ type: 'channels-updated', changed: ['c1', 'c2'], changedKeys: ['acc-1/c1', 'acc-1/c2'], partial: false }); flush(); out.messagePass = loads.length;
    ws[0]({ type: 'channels-updated', changed: [], changedKeys: [], partial: false }); flush(); out.channels = loads.length;
    document.activeElement = SEL; fire('sync'); flush(); out.afterSelect = loads.length;
    document.activeElement = TEXT; fire('sync'); flush(); out.whileTyping = loads.length;
    document.activeElement = OUT; fire('right:focusout'); flush(); out.afterBlur = loads.length;
    fire('right:pointerdown', { button: 0 }); fire('sync'); flush(); out.whilePressed = loads.length;
    fire('right:focusout'); flush(); out.focusMoved = loads.length;   // (the focus the press itself moves is no end of it)
    if (doc.pointerup) doc.pointerup(); flush(); out.afterRelease = loads.length;
    hidden = true; fire('sync'); flush(); out.closed = loads.length;
    out.keysAlong = keyLoads.length === loads.length;   // r5746 unit two: the automation keys are read again with the accounts, every time
    return out;
  };
  const R = run(blk);
  const metaMoves = TD.metaChanged({ type: 'tasks-updated', changed: [{ id: 'tg-1', patch: { name: 'renamed' } }] }) && !TD.metaChanged({ type: 'tasks-updated', changed: [{ id: 'tg-1', patch: { progress: [] } }] });
  ok(!!blk && R.coalesced === 1 && gateOf(R.keptAnswer) && gateOf(R.asked) && R.asked[0] === 'tg-1,tg-2' && R.asked[1] === 'p1:"only"' && R.asked[2] === null
    && gateOf(metaMoves) && R.logOnly === 1 && R.meta === 2 && R.messagePass === R.meta && R.channels === R.meta + 1 && R.afterSelect === R.channels + 1 && R.whileTyping === R.afterSelect && R.afterBlur === R.whileTyping + 1
    && R.whilePressed === R.afterBlur && R.focusMoved === R.whilePressed && R.afterRelease === R.whilePressed + 1 && R.closed === R.afterRelease && verdictOf(R.keysAlong),
    'B-a858: three grant landings ⇒ ONE re-read; the admission asked again with its own key (the old answer kept); a log-only Task Group delta re-reads nothing, a meta one does; a channel MESSAGE pass (named conversations — partial or past the bound) re-reads nothing, an ACCOUNT-level channel change does; a picked select does not hold it, typing does until the blur, a press does until its release anywhere; a closed form re-reads nothing — and every re-read reads the automation keys with the accounts (r5746 unit two)', { R, metaMoves });
  const noSync = blk.replace("sync.on('grants', '*', reread);", '');
  ok(gateOf(blk.includes("sync.on('grants', '*', reread);")) && run(noSync).coalesced === 0, 'CONTROL (B-a858): without the grants subscription a landed grant re-reads nothing — the base\'s stale words (RED)', run(noSync));
  const noMeta = blk.replace("(msg.type === 'tasks-updated' && metaChanged(msg))", "msg.type === 'tasks-updated'");
  ok((gateOf(blk.includes("(msg.type === 'tasks-updated' && metaChanged(msg))")) && run(noMeta).logOnly === 2), 'CONTROL (B-a858): an unfiltered Task Group delta re-reads on a log line (the reader\'s must-fix) — RED', run(noMeta));
  const noAcct = blk.replace("(msg.type === 'channels-updated' && accountLevel(msg))", "msg.type === 'channels-updated'");
  ok(gateOf(blk.includes("(msg.type === 'channels-updated' && accountLevel(msg))")) && run(noAcct).messagePass > run(noAcct).meta, 'CONTROL (B-a858 cure): every channel signal re-reading (the account filter removed) loads the hub at each message pass — RED', run(noAcct));
  const noAsk = blk.replace("this._nsAdmitsAsk = null; this._loadNsAdmits(", "this._nsAdmits = null; (() => {})(");
  ok(gateOf(blk.includes("this._nsAdmitsAsk = null; this._loadNsAdmits(")) && !run(noAsk).keptAnswer, 'CONTROL (B-a858): a re-read that drops the admission answer without asking again (the first cut) loses the profiles open to the picked group — RED', run(noAsk));
}

// ⑦ THE ACCOUNT ROW'S THIRD VALUE (lane bl-ci, rounds 626 / 631): an account that cannot be used is disabled, and marked `refused` only where somebody ANSWERED so — the hub about this computer, the
// machine about itself. That mark is what holds Create; a machine whose newest ask failed answers nothing, whatever it said before. The row's own code (app.js updateAcctRow) over a plain list
{
  const app = rd('src/lib/app.js'), from = app.indexOf('    const updateAcctRow = ({ byItself = false } = {}) => {'), body = app.slice(from, app.indexOf('    this._updateAcctRow = updateAcctRow;'));
  const LX = require(path.join(REPO, 'src/login-expiry.js')), RA = require(path.join(REPO, 'src/resume-account.js')), say = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v && v[k] != null ? v[k] : ''));
  const fresh = () => ({ _hostVerdicts: {}, _hostAcctWarmState: { h1: 'done' }, _hostAcctWarmErr: {} });
  const row = (acct, { host = '', ship = false, state = fresh(), text = body } = {}) => {
    const opt = () => ({ value: '', textContent: '', disabled: false, dataset: {} }), sel = { options: [], value: '', dataset: {}, set innerHTML(v) { this.options = []; }, appendChild(o) { this.options.push(o); } };
    const els = { 'input-backend': { value: 'claude' }, 'input-host': { value: host } }, doc = { getElementById: (id) => els[id] || null, createElement: opt };
    const self = { ...state, _accounts: { accounts: [{ id: 'a1', name: 'Work', type: 'subscription', backend: 'claude', ...acct }] }, _nsHosts: [{ id: 'h1', name: 'Box', transport: 'ssh' }], settings: { get: () => ship }, _warmHostAccountCache() {} };
    new Function('document', 'acctRow', 'acctSel', 't', 'billingRow', 'backendFeatureCaps', 'showToast', 'oatExpiredBy', 'oatDeadFor', 'heldWho', 'notForRow', 'poolIsEmpty', text + '\n    updateAcctRow();')
      .call(self, doc, { style: {} }, sel, say, () => ({ defaultIdField: 'd', globalLogin: 'Subscription', cliLogin: 'CLI', pickLogin: 'Subscription', pickLoginHost: '', planSuffix: '', hostLogin: true, longLivedToken: true }), () => ({ accounts: true }), () => {}, LX.oatExpiredBy, LX.oatDeadFor, RA.heldWho, notForNobody, emptyPoolRow);
    const o = sel.options.find((x) => x.value === 'a1'); return o ? [o.textContent, o.disabled ? 'disabled' : 'offered', o.dataset.refused ? 'refused' : '-'].join(' | ') : '(no row)';
  };
  const DEAD = { oat: true, oatDaysLeft: -1, loggedIn: false }, HERE = { loggedIn: true }, OTHER = { usable: false, reason: 'held-identity-mismatch', dirEmail: 'other@example.com' }, GONE = { usable: false, reason: 'oat-expired' }, NOT = { usable: false, reason: 'not-on-this-host' };
  const said = (v, failed) => ({ ...fresh(), _hostVerdicts: { h1: { a1: v } }, _hostAcctWarmErr: failed ? { h1: 'not reached' } : {} });
  const three = (failed, text = body) => [row(DEAD, { host: 'h1', state: said(GONE, failed), text }), row(HERE, { host: 'h1', state: said(OTHER, failed), text }), row(HERE, { host: 'h1', state: said(NOT, failed), text })];
  const EXP = 'Work — long-lived token expired | disabled | ', OWN = 'Work — host login belongs to other@example.com | disabled | ', NO = 'Work — not logged in on Box | disabled | ';
  ok(row(DEAD) === EXP + 'refused' && row({ ...DEAD, oatDaysLeft: 0 }).includes('| offered |') && row(HERE).includes('| offered |'), '⑦ an expired long-lived sign-in on this computer is refused, and holds Create; its last day, and a login, are offered', [row(DEAD), row({ ...DEAD, oatDaysLeft: 0 }), row(HERE)]);
  ok(eq(three(false), [EXP + 'refused', OWN + 'refused', NO + 'refused']), '⑦ what a machine says of itself is refused: the expired sign-in, the login there that belongs to somebody else, the account not signed in there', three(false));
  const TWICE = row(HERE, { host: 'h1', state: said({ ...OTHER, dirEmail: 'work@example.com', otherOrg: true }) }); ok(TWICE === 'Work — host login belongs to work@example.com (in another organization) | disabled | refused', '⑦ …and where it is the same address in another organization, the line says so: the address alone would name the row itself', TWICE);
  ok(row(HERE, { host: 'h1', ship: true, state: said(OTHER) }) === OWN + 'refused' && row(HERE, { host: 'h1', ship: true, state: said(NOT) }).includes('| offered |'), '⑦ where logins are sent there, the one that belongs to somebody else is refused still (the newer file on the machine stays); the account not signed in there is offered', [row(HERE, { host: 'h1', ship: true, state: said(OTHER) }), row(HERE, { host: 'h1', ship: true, state: said(NOT) })]);
  ok(eq(three(true), [EXP + '-', OWN + '-', NO + '-']), '⑦ …and where the newest ask of that machine failed, its words stand, none of the three is refused: the press goes, as in the release', three(true));
  const old = anchored(body, "verdictsCold || (onHost && !!this._hostAcctWarmErr?.[hostId]) ? 'asked' : true;", "verdictsCold ? 'asked' : true;", 'the newest ask that failed');
  ok(eq(three(true, old), [EXP + 'refused', OWN + 'refused', NO + 'refused']), '⑦ RED (the rule without that mark): the answer from before holds all three', three(true, old));
  // Manage agents reads the same machine into the same places: its answer ends the mark of an ask that failed before; a reply that carries an error is no reading, and marks nothing as read
  const ma = rd('src/lib/manage-agents.js'), lay = ma.slice(ma.indexOf('  _takeHostFacts(hostId, racct) {\n') + '  _takeHostFacts(hostId, racct) {\n'.length, ma.indexOf('    if (racct.ownLogins) delete this._hostUnheard?.[hostId]'));
  const reads = (racct, state, text = lay) => { const self = { ...state }; new Function('hostId', 'racct', 'sayHostFoldUnjudged', text).call(self, 'h1', racct, () => { }); return self; };
  const back = { verdicts: { a1: NOT }, hostSubs: [] }, lost = () => ({ ...said(NOT, true), _hostAcctWarmState: { h1: 'error' } }), after = (text) => row(HERE, { host: 'h1', state: reads(back, lost(), text) });
  ok(row(HERE, { host: 'h1', state: lost() }) === NO + '-' && after() === NO + 'refused', '⑦ the form\'s ask failed, then Manage agents reads that machine: the row is refused again, and holds Create', [row(HERE, { host: 'h1', state: lost() }), after()]);
  const keeps = anchored(lay, '    if (this._hostAcctWarmErr) delete this._hostAcctWarmErr[hostId];', '    ', 'the mark ended by a fresh answer');
  ok(after(keeps) === NO + '-', '⑦ RED (the mark left standing): the fresh answer holds nothing', after(keeps));
  const none = (racct, text) => { const s = reads(racct, { _hostAcctWarmState: {}, _hostAcctWarmErr: {}, _hostVerdicts: {}, _hostSubsKnown: { h1: ['a1'] } }, text); return [s._hostAcctWarmState.h1 || '-', JSON.stringify(s._hostSubsKnown.h1)].join(' '); };
  const taken = anchored(lay, 'if (!racct || racct.error || racct.kept || racct.away) return;', 'if (!racct) return;', 'the reply that carries an error');
  ok(none({ error: 'not reached' }) === '- ["a1"]' && none(null) === '- ["a1"]' && none(back) === 'done []' && none({ error: 'not reached' }, taken) === 'done []', '⑦ a machine that Manage agents could not reach is not written down as read; RED (the reply taken all the same): «done», with nothing known of it', [none({ error: 'not reached' }), none(null), none(back), none({ error: 'not reached' }, taken)]);
}

// ⑧ «DEFAULT» NAMES AN ACCOUNT THAT RUNS ON THIS MACHINE ONLY, ANOTHER MACHINE PICKED (lane bl-ci): the press is held on that option's own sentence, the accounts read again and the machine not
// named as asked — nothing it says changes that. The options outlive a switch to a harness without accounts (its row hidden): they hold nothing then. The product's own two pieces, run as they stand
{
  const app = rd('src/lib/app.js'), cut = (a, b) => { const i = app.indexOf(a), j = i < 0 ? -1 : app.indexOf(b, i); return i < 0 || j < 0 || app.indexOf(a, i + 1) >= 0 ? '' : app.slice(i, j); };
  const REF = cut('  _acctRefused() {\n', '\n  }\n').replace('  _acctRefused() {\n', ''), HELD = cut('      const here = () => !!hostId &&', '      if (held()) return idle();\n');
  const say = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v && v[k] != null ? v[k] : '')), HERE = '“Work” runs on this machine only.';
  const acts = [], press = (dataset, { hostId = 'h1', hidden = false, ref = REF, held = HELD, text = 'Default (Work) — this machine only', id = '', verdicts = {} } = {}) => { const said = [], did = [];
    const els = { 'input-account': { value: id, selectedOptions: [{ textContent: text, dataset }] }, 'row-account': { style: { display: hidden ? 'none' : '' } } }, document = { getElementById: (id) => els[id] || null };
    const self = { _hostAcctWarmAt: { h1: 7 }, _hostAcctWarmState: { h1: 'pending' }, _hostLabel: () => 'Box', refreshAccounts() { did.push('accounts'); }, _nsFollowAccounts() { did.push(self._hostAcctWarmAt.h1 ? 'follow' : 'machine'); }, _nsReveal(r) { did.push(r); },
      _hostVerdicts: { h1: verdicts }, _accounts: { accounts: [{ id: 'a1', name: 'Work' }] }, hideDialogs(o) { did.push(JSON.stringify(o)); }, _loginOnHostAs(o) { did.push(JSON.stringify(o)); } };
    self._acctRefused = new Function('document', ref).bind(self, document);
    const no = new Function('document', 'hostId', 'backend', 'showToast', 't', held + '\n    return held();').call(self, document, hostId, 'claude', (w, o) => { said.push(w); if (o && o.action) { acts.push(o.action.label); o.action.run(); } }, say); return [no, said.join(), did.join()].join(' | '); };
  const DEF = { refused: '1', here: HERE }, ASKED = '. Box is being asked again — press Create again in a moment', got = [press(DEF), press({ refused: '1' }, { text: 'Work — not logged in on Box' }), press(DEF, { hidden: true }), press({})];
  ok(!!REF && !!HELD && eq(got, ['true | Cannot create yet: ' + HERE + ' | accounts,follow,account', 'true | Cannot create yet: Work — not logged in on Box' + ASKED + ' | machine,account', 'false |  | ', 'false |  | ']),
    '⑧ such a Default holds the press on its own sentence, the accounts read again and no machine asked; an account its machine refused has that machine asked anew, as before; a harness without accounts is held by nothing left in the hidden row', got);
  const red = [press(DEF, { ref: anchored(REF, ' if (o?.dataset.here) return o.dataset.here;', '', 'the option\'s own sentence') }), press(DEF, { held: anchored(HELD, '!!hostId && !here() &&', '!!hostId &&', 'the machine that is not asked') }),
    press(DEF, { hidden: true, ref: anchored(REF, "    if (document.getElementById('row-account')?.style.display === 'none') return '';\n", '', 'the row not shown') })];
  ok(red[0].startsWith('true | Cannot create yet: Default (Work) — this machine only |') && red[1].includes(ASKED) && red[2].startsWith('true | '), '⑧ RED each of the three taken out: the mark alone is said, the machine is said to be asked, a harness without accounts is held', red);
  // another account's sign-in is kept there for the one picked (B-9f45): the held press carries the one act that ends it, and the form is kept behind it
  const THEIRS = { id: 'a1', text: 'Work — host login belongs to other@example.com', verdicts: { a1: { usable: false, reason: 'held-identity-mismatch' } } }, none = acts.length, it = press({ refused: '1' }, THEIRS), label = acts.splice(0).join();
  const bare = press({ refused: '1' }, { ...THEIRS, held: anchored(HELD, "=== 'held-identity-mismatch'", "=== 'no such word'", 'the machine\'s word') });
  ok(none === 0 && label === 'Log in on Box as “Work”…' && it.endsWith(' | machine,{"keepNs":true},{"hostId":"h1","hostLabel":"Box","id":"a1","name":"Work","backend":"claude"},account') && acts.length === 0 && bare.endsWith(' | machine,account'),
    '⑧ where another account\'s sign-in is kept there, the held press is a button for the one act that ends it, by the name Manage agents gives it, and the form is kept behind it; RED (that word not read): the sentence alone', [label, it, bare]);
}

// ⑨ WHAT «DEFAULT» MEANS ON ANOTHER MACHINE, BEFORE THE PRESS (row B-a69b, 主开发 r16701 (B) / (C)): a pool of either harness and a sign-in that is not sent there are not used — one line under the
// account's row names the login the start runs on; a sign-in where logins are sent but the machine is a paired one is refused by the start, and holds Create on its sentence. That machine is asked
// anew at the press (r16770): another login than the one the line named, or no answer, holds it once, the new line drawn. The row's own code and
// the form's, over the start's rule (src/resume-account.js; that it IS the start's rule, and that the start compares the word: test-resume-account ③b, ①b)
{
  const app = rd('src/lib/app.js'), form = rd('src/lib/new-session-form.js'), life = rd('src/lib/session-lifecycle.js'), RA = require(path.join(REPO, 'src/resume-account.js')), LX = require(path.join(REPO, 'src/login-expiry.js'));
  const from = app.indexOf('    const updateAcctRow = ({ byItself = false } = {}) => {'), body = app.slice(from, app.indexOf('    this._updateAcctRow = updateAcctRow;')), say = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v && v[k] != null ? v[k] : ''));
  const lift = (name, fn = 'function') => { const a = `  App.prototype.${name} = ${fn} `, i = form.indexOf(a), end = i < 0 ? '' : form.slice(i, form.indexOf('\n', i)).endsWith(' };') ? ' };\n' : '\n  };\n', j = i < 0 ? -1 : form.indexOf(end, i); return i < 0 || j < 0 ? '' : form.slice(i, j) + end; };   // (a function of one line ends on it: read to the next «};» it brought its neighbour in twice)
  const own1 = (head) => { const i = life.indexOf(head), j = i < 0 ? -1 : life.indexOf('\n  },\n', i); return i < 0 || j < 0 || life.indexOf(head, i + 1) >= 0 ? '' : life.slice(i, j) + '\n  },\n'; };
  const ASKS = own1('  async _askHostLogin(hostId, ms = 3000) {\n'), SENDS = own1('  _hostSends(hostId) {') + own1('  _hostOwnLogin(hostId, backend) {\n') + ASKS, BY = form.split('\n').filter((l) => l.startsWith('  const byDefault = () => {') || l.startsWith('  const unheardThere = (host) => (')).join('\n') + '\n';
  const OWN = BY + lift('_nsDefaultThere') + lift('_nsPaintThere') + lift('_nsNamedThere') + lift('_nsAskThere', 'async function') + lift('_nsOtherThere');
  const POOL = { id: 'd1', name: 'Team', type: 'pooled', pooled: true, loggedIn: true, current: 'a1', memberOptions: [{ id: 'a1' }] }, SUB = { id: 'd1', name: 'Work', type: 'subscription', loggedIn: true }, KEY = { id: 'd1', name: 'Key', type: 'api' };
  const W = 'w@example.invalid', bySettings = (email) => ({ email, by: 'settings' });
  let told = null, form1 = null, follows = 0;
  // `state`: that machine answered ('heard'), has not yet ('asking'), or its newest ask failed ('unheard'); `next` = what it answers when it is asked anew (null = nothing)
  const draw = (def, { host = 'h1', ship = false, paired = false, pick = '', verdicts = {}, own = bySettings(W), be = 'claude', of = '', text = body, state = 'heard', next = null, forms = OWN } = {}) => {
    const opt = () => ({ value: '', textContent: '', disabled: false, dataset: {} }), sel = { options: [], value: '', dataset: {}, set innerHTML(v) { this.options = []; }, appendChild(o) { this.options.push(o); }, get selectedOptions() { return this.options.filter((o) => o.value === this.value); } };
    const note = { textContent: '', hidden: true }, row = { style: { display: '' } }, els = { 'input-backend': { value: be }, 'input-host': { value: host }, 'input-account': sel, 'row-account': row, 'ns-acct-there': note }, doc = { getElementById: (id) => els[id] || null, createElement: opt };
    const asks = [], self = { ...new Function('setTimeout', `return { ${SENDS} };`)((f, ms) => { asks.push(ms); return setTimeout(f, 0); }), _hostVerdicts: { h1: verdicts }, _hostAcctWarmState: { h1: state === 'heard' ? 'done' : state === 'asking' ? 'pending' : 'error' }, _hostUnheard: { h1: state === 'unheard' }, _hostAcctWarmAt: { h1: 7 }, _hostAcctWarmErr: {}, _hostOwnLogins: state === 'asking' ? {} : { h1: { [be]: own } }, _accounts: { dflt: def.id, accounts: [{ backend: be, ...def }, { id: 'k9', name: 'Other', type: 'api', backend: be }] }, _nsHosts: [{ id: 'h1', name: 'Box', ...(paired ? { transport: 'dial' } : {}) }], settings: { get: () => ship },
      _hostLabel: () => 'Box', _nsFollowAccounts() { if (next?.throws || (next?.throwsThen && ++follows > 1)) throw new Error('a redraw that throws'); run(); }, _warmHostAccountCache(id) { if (self._hostAcctWarmAt[id]) return null; if (!next) return new Promise(() => { });
        return Promise.resolve().then(() => { asks.push('asked with: ' + note.textContent); self._hostOwnLogins = { h1: { [be]: next.own } }; if (next.cleared) self._accounts = { ...self._accounts, dflt: null }; if (next.picks) sel.value = next.picks; self._hostVerdicts = { h1: next.verdicts || {} }; self._hostAcctWarmState.h1 = 'done'; self._hostAcctWarmAt.h1 = 8; }); } };
    const App = function () { }; new Function('App', '$', 't', 'defaultOnHost', 'machineLoginWords', 'machineLoginKey', 'billingRow', forms)(App, (id) => els[id] || null, say, RA.defaultOnHost, RA.machineLoginWords, RA.machineLoginKey, (b) => ({ apiKeys: b === 'claude' })); Object.setPrototypeOf(self, App.prototype);
    const run = new Function('document', 'acctRow', 'acctSel', 't', 'billingRow', 'backendFeatureCaps', 'showToast', 'oatExpiredBy', 'oatDeadFor', 'heldWho', 'notForRow', 'poolIsEmpty', text + '\n    return updateAcctRow;').call(self, doc, row, sel, say, () => ({ defaultIdField: 'dflt', globalLogin: 'Subscription', cliLogin: 'CLI', pickLogin: 'Subscription', pickLoginHost: '', planSuffix: '', hostLogin: be === 'claude', longLivedToken: be === 'claude' }), () => ({ accounts: true }), () => { }, LX.oatExpiredBy, LX.oatDeadFor, RA.heldWho, notForNobody, emptyPoolRow);
    run(); if (pick) { sel.value = pick; self._nsPaintThere(); }
    const d = sel.options.find((o) => o.value === of); told = self._nsNamedThere(); form1 = { self, asks, line: () => (note.hidden ? '(no line)' : note.textContent) }; return !d ? '(not offered)' : [d.textContent, d.disabled ? 'disabled' : 'offered', d.dataset.here || '-', note.hidden ? '(no line)' : note.textContent].join(' | ');
  };
  const LINE = (n, who = W + ', by its Claude settings') => ` | offered | - | Your default, “${n}”, is not used on Box: this conversation runs on Box’s own login (${who}).`, NONE = ' | offered | - | (no line)';
  const lines = [draw(POOL), draw(POOL, { ship: true }), draw(POOL, { paired: true, ship: true }), draw(POOL, { be: 'codex', own: null }), draw(SUB), draw(SUB, { paired: true })];
  ok(!!OWN && !!SENDS && eq(lines, [...Array(3).fill('Default (Team)' + LINE('Team')), 'Default (Team) | offered | - | Your default, “Team”, is not used on Box: this conversation runs on Box’s own login (its account isn’t known here).', ...Array(2).fill('Default (Work)' + LINE('Work'))]),
    '⑨ a pool of either harness on every machine, and a sign-in that is not sent: one line under the account names the login the start runs on, as far as it is known', lines);
  const NO = 'Your default, “Work”, is not used on Box: a sign-in is never sent to a paired machine. Pick what runs there: Box’s own login, an account signed in there, or an API key.', noroad = draw(SUB, { paired: true, ship: true }), noroadGpt = draw(SUB, { paired: true, ship: true, be: 'codex' });
  ok(noroad === 'Default (Work) — not used on Box | disabled | ' + NO + ' | (no line)' && noroadGpt === 'Default (Work) — not used on Box | disabled | Your default, “Work”, is not used on Box: a sign-in is never sent to a paired machine. Pick Box’s own login. | (no line)', '⑨ a sign-in, a paired machine, logins sent: «Default» is not offered and carries the start\'s own sentence, which the press is held on (⑧), the ways on named — for ChatGPT that machine\'s own login alone', [noroad, noroadGpt]);
  // …and WHOSE login the page named rides the create (`defaultTold`, one word): the start compares it with what it finds there (src/ws-create.js)
  const tells = [[POOL, {}], [POOL, { be: 'codex', own: null }], [SUB, {}], [SUB, { ship: true }], [SUB, { verdicts: { d1: { usable: true, how: 'host-login', linked: true } } }], [POOL, { pick: 'k9' }], [POOL, { host: '' }]].map((a) => { draw(...a); return told; });
  ok(eq(tells, ['email:' + W, 'not-known', 'email:' + W, 'default', 'email:' + W, '', '']), '⑨ the word Create carries: whose login the line names, «not known» where it is not, whose it is too where that login IS the default and no line stands, «default» where the default itself goes there; nothing with an account picked, nor on this machine', tells);
  // THAT MACHINE DID NOT ANSWER YET, OR ANY MORE: said as that, never an address from before, and never «not used there»
  const waits = [draw(POOL, { state: 'asking' }), draw(POOL, { state: 'unheard' }), draw(SUB, { ship: true, state: 'unheard' })], waitKeys = [[POOL, { state: 'asking' }], [POOL, { state: 'unheard' }]].map((a) => { draw(...a); return told; });
  const DEAF = 'Box did not answer, so whose login is there is not known. Create asks it again. To start without knowing, pick Box’s own login here.', ASKING = 'Box is being asked whose login is there: this conversation would run on that login.';
  ok(eq(waits, ['Default (Team) | offered | - | ' + ASKING, 'Default (Team) | offered | - | ' + DEAF, 'Default (Work)' + NONE]) && eq(waitKeys, ['asking', 'unheard']), '⑨ while the first answer is on its way the line says that machine is being asked; after an ask that failed it says so and names the way on, no address of before; where the default goes there itself neither is said', waits);
  // THE PRESS ASKS IT ANEW (r16770), by app.js's own lines: → [went on?, what was said, the line now, the word it would carry, the asks]
  const pi = app.indexOf('      const other = () => { const why = this._nsOtherThere?.(told, this._hostLabel(hostId));'), pe = app.indexOf('      if (told) { await this._nsAskThere(hostId);', pi), PRESS = pi < 0 || pe < 0 ? '' : app.slice(pi, app.indexOf('\n', pe) + 1);
  const press = async (def, opts, text = PRESS) => { follows = 0; draw(def, opts); const { self, asks, line } = form1, was = told, said = [], at = [];
    self._nsReveal = (r) => at.push(r);
    const one = () => new Function('told', 'hostId', 'over', 'idle', 't', 'showToast', `return (async () => {\n${text}      return 'goes';\n})();`).call(self, self._nsNamedThere(), 'h1', () => false, () => 'held', say, (w) => said.push(w));
    const first = await one(), l = line(), then = await one(); return { was, first, said, at, line: l, key: self._nsNamedThere(), then, asks }; };
  const N = 'n@example.invalid', NEW = `Your default, “Team”, is not used on Box: this conversation runs on Box’s own login (${N}, by its Claude settings).`;
  const same = await press(POOL, { next: { own: bySettings(W) } }), moved = await press(POOL, { next: { own: bySettings(N) } }), deaf = await press(POOL, {});
  ok(!!PRESS && !!ASKS && same.first === 'goes' && !same.said.length && same.key === 'email:' + W && same.asks.includes('asked with: ' + ASKING) && same.asks.includes(25000), '⑨ the press asks that machine anew, the line saying so meanwhile, bounded; the same login still there: it goes on, carrying that login\'s word', same);
  ok(moved.was === 'email:' + W && moved.first === 'held' && moved.said[0] === 'Cannot create yet: ' + NEW && moved.at[0] === 'account' && moved.line === NEW && moved.then === 'goes' && moved.said.length === 1 && moved.key === 'email:' + N, '⑨ ANOTHER LOGIN THERE between the line and the press: held once, the new line drawn and said; the next press goes on under it, carrying the new login\'s word', moved);
  ok(deaf.first === 'held' && deaf.then === 'held' && deaf.said.length === 2 && deaf.said.every((w) => w === 'Cannot create yet: ' + DEAF) && deaf.line === DEAF && !deaf.line.includes('@') && deaf.key === 'unheard', '⑨ no answer in time: held at every press, the way on named, the old address said nowhere', deaf);
  // that machine's own login IS the default, so no line stood — and it is another one now
  const L1 = { d1: { usable: true, how: 'host-login', linked: true } }, silent = await press(SUB, { verdicts: L1, next: { own: bySettings(N) } }), itself = await press(SUB, { ship: true, next: { own: bySettings(N) } });
  ok(silent.was === 'email:' + W && silent.first === 'held' && silent.line === NEW.replace('Team', 'Work') && silent.then === 'goes' && itself.first === 'goes' && itself.was === 'default' && !itself.asks.length, '⑨ …held too where that login WAS the default, with no line, and another signed in there since; where the default goes there itself that machine is not asked', [silent, itself]);
  // THE DEFAULT ITSELF CLEARED WHILE THAT MACHINE IS ASKED: no line stands any more, and the start would run on that machine's own login compared with nothing
  const gone9 = { next: { own: bySettings(W), cleared: true } }, cleared = await press(POOL, gone9), picks9 = await press(POOL, { next: { own: bySettings(W), picks: 'k9' } });
  const lets = await press(POOL, { ...gone9, forms: anchored(OWN, 'return now !== told && (told ? now || byDefault() : now && this._nsThere?.line) ?', 'return now && told && now !== told ?', 'a press judged on a line that is gone') });
  ok(cleared.first === 'held' && cleared.said[0] === 'Cannot create yet: what “Default” means on Box has changed since' && cleared.then === 'goes' && cleared.said.length === 1 && picks9.first === 'goes' && !picks9.said.length && lets.first === 'goes' && !lets.key, '⑨ the default cleared while that machine was being asked: held once, said; an account picked meanwhile is the person\'s own answer and goes on; RED (only a named login compared): it goes, carrying no word', { cleared, picks9, lets });
  const broken = await press(POOL, { next: { throws: true } }).catch((e) => String(e)); ok(broken.first === 'goes' && broken.key === 'email:' + W, '⑨ a redraw that throws under the ask ends the ask, never the press: it goes on with the word it had, for the start to compare', broken);
  // …and one that throws once that machine has answered leaves no line that says it is being asked, at this press or any later one
  const stuck9 = { next: { own: bySettings(W), throwsThen: true } }, stuck = await press(POOL, stuck9), redStuck = await press(POOL, { ...stuck9, forms: anchored(OWN, "if (this._nsThere?.key === 'asking') this._nsPaintThere(unheardThere(this._hostLabel(hostId))); ", '', 'the ask that is over still told as running') });
  ok(stuck.first === 'held' && stuck.key === 'unheard' && stuck.line === DEAF && eq(stuck.said, Array(2).fill('Cannot create yet: ' + DEAF)) && eq(redStuck.said, Array(2).fill('Cannot create yet: ' + ASKING)), '⑨ …and where the redraw after the answer throws, the press is held on «did not answer», with the way on, and the line under the account says the same; RED (the key left): it said at every press that the machine is being asked', { stuck, redStuck });
  // A LOGIN NAMED ONLY SINCE THE PRESS (a default set while the folder was prepared, under a form that named none)
  const since = (def, opts = {}) => { draw(def, opts); return form1.self._nsOtherThere('', 'Box'); }, grew = [since(POOL), since(SUB, { ship: true }), since(KEY), since(POOL, { pick: 'k9' })], redGrew = since(POOL, { forms: anchored(OWN, '(told ? now || byDefault() : now && this._nsThere?.line)', 'told && (now || byDefault())', 'a press that named nobody asks nothing') });
  ok(eq(grew, [LINE('Team').split(' | ').pop(), '', '', '']) && redGrew === '', '⑨ nothing named at the press and a login named by the time the folder is ready: held once, on the line that names it; where the default goes there itself, and with an account picked, nothing; RED (only a named login compared): the start ran on it unsaid', { grew, redGrew });
  const unasked = await press(POOL, { next: { own: bySettings(N) } }, anchored(PRESS, 'await this._nsAskThere(hostId); ', '', 'the ask at the press'));
  ok(unasked.first === 'goes' && !unasked.said.length && unasked.key === 'email:' + W, '⑨ RED (no ask at the press): it goes on under the line that names the login that is gone', unasked);
  const asked = app.indexOf("const told = this._nsNamedThere?.() || '';");
  ok(asked > 0 && asked < app.indexOf('const picked = await Promise.resolve(this._cwdField?.commit())') && app.split('if (held() || other()) return;').length === 2 && app.split('const named = this._nsNamedThere?.(); if (named) plan.payload.defaultTold = named;').length === 2 && life.includes('defaultTold: ((!resumeId || fork) && hostId && (!accountId || (fork && accountId === \'subscription\')) && defaultTold) || undefined'), '⑨ …read under the press, looked at again after the folder\'s own step, and sent with the create as it reads then');
  const quiet = [draw(SUB, { ship: true }), draw(KEY), draw(SUB, { verdicts: { d1: { usable: true, how: 'host-login', linked: true } } }), draw(POOL, { host: '' }), draw(POOL, { pick: 'k9' })];
  ok(eq(quiet, ['Default (Work)' + NONE, 'Default (Key)' + NONE, 'Default (Work)' + NONE, 'Default (Team)' + NONE, 'Default (Team)' + NONE]), '⑨ nothing is said where the start runs on the default itself — a sign-in that is sent, an API key, that machine\'s own login being the very account — nor on this machine, nor with an account picked', quiet);
  const LINKED = { d1: { usable: true, how: 'host-held', linked: true } }, helped = [draw(SUB, { verdicts: LINKED }), draw(SUB, { verdicts: LINKED, own: { helper: true } })];
  ok(eq(helped, ['Default (Work)' + NONE, 'Default (Work)' + LINE('Work', 'the key helper in its Claude settings')]), '⑨ that machine\'s own login is the default, a folder of its own beside it: nothing to say; a key helper there bills before it: said', helped);
  const mute = draw(POOL, { text: anchored(body, '      this._nsPaintThere?.(defThere);\n', '', 'the line painted') });
  ok(mute === 'Default (Team)' + NONE, '⑨ RED (the release: no line): the pool\'s start goes to that machine\'s own login with nothing said', mute);
  // a ChatGPT account is not offered on a paired machine with logins sent (its start is refused there); by ssh it is, as before
  const GPT = { id: 'd1', name: 'GPT', type: 'subscription', loggedIn: true }, gpt = (paired, text = body) => draw(GPT, { ship: true, paired, be: 'codex', of: 'd1', text }).split(' | ').slice(0, 2).join(' | ');
  const offers = [gpt(false), gpt(true), gpt(true, anchored(body, "'accounts.shipSubscriptionToRemote') && hostRec?.transport !== 'dial';", "'accounts.shipSubscriptionToRemote');", 'the paired machine asked about'))];
  ok(eq(offers, ['GPT (subscription) | offered', '(not offered)', 'GPT (subscription) | offered']), '⑨ a ChatGPT account where logins are sent: offered by ssh, not on a paired machine; RED (the setting alone asked): it was offered there, and the start refused it', offers);
}

// ⑩ ONE ORDER FOR ONE ACT (row B-8ff7, 主开发 r17854): the folder's field asks for the Task Groups in the board's order each time it reads what it knows, and a group's place there is a walk over
// every conversation of the page. The page's own functions run as they stand (sidebar-tasks.js, path-field.js; the form's and app.js's lines cut from their files) over made-up groups and
// conversations, on a small stand-in page; the WALKS are counted, no time is taken. A listener is followed by its microtasks, a timer and an answer are turns of their own, as in a browser
{
  const HOME = '/home/u', N = 20, BOARD = 'src/lib/sidebar-tasks.js', real = rd(BOARD), MUT = mutantCopies('board-order', REPO), href = (f) => pathToFileURL(f).href;
  const Board = await import(href(path.join(REPO, BOARD))), Field = await import(href(path.join(REPO, 'src/lib/path-field.js')));
  const copy = async (tag, from, to) => import(href(MUT.write(BOARD, anchored(real, from, to, tag), tag, { esm: true })));
  const settle = () => new Promise((r) => setImmediate(r)), tally = { asks: 0, walks: 0 };
  /** the board's half of the sidebar: twenty groups, the newest last in the list, three conversations listed in each and three under its folder, one status recorded */
  const board = (mod, extra = []) => {
    class Side { } mod.installSidebarTasks(Side); const p = Side.prototype, waiting = new Set(), sb = new Side();
    const rows = Array.from({ length: N * 6 }, (_, k) => { const g = Math.floor(k / 6), i = k % 6; return { sessionKey: `claude:s-${g}-${i}`, cwd: i < 3 ? '/srv/elsewhere' : `${HOME}/w/g${g}/k${i}`, status: 'stopped' }; });
    return Object.assign(sb, { waiting, app: { getWaitingSessionKeys: () => new Set(waiting), settings: { get: () => null } }, _getSessionStateKey: (s) => s.sessionKey, _getLegacySessionId: () => null, _render() { }, _statusWords() { },   // (a status word is written on its card: sidebar-status.js, test-status-word)
      _tasks: Array.from({ length: N }, (_, g) => ({ id: `T-${g}`, title: `Group ${g}`, color: '#123456', createdAt: g + 1, folders: [{ path: `${HOME}/w/g${g}`, recursive: true }], sessions: [0, 1, 2].map((i) => `claude:s-${g}-${i}`) })),
      _allSessions: [...rows, ...extra], _sessionStatuses: { 'claude:s-1-0': { state: 'blocked' } },
      _taskBoardOrder() { tally.asks++; return p._taskBoardOrder.call(this); }, _membersOf(...a) { tally.walks++; return p._membersOf.apply(this, a); } });
  };
  const counted = async (fn) => { tally.asks = tally.walks = 0; await fn(); await settle(); return { ...tally }; };

  // what is written in one turn is seen by the next ask of that same turn
  const turn = (mod) => {
    const at = (g) => ({ sessionKey: 'claude:loose', cwd: `${HOME}/w/g${g}`, status: 'live' }), sb = board(mod, [at(5)]), ids = () => sb._taskBoardOrder().map((g) => g.id), said = [ids()[0]];
    sb.waiting.add('claude:s-7-0'); said.push(ids()[0]);
    sb.waiting.clear(); sb.waiting.add('claude:loose'); ids(); sb._allSessions = [...sb._allSessions.slice(0, -1), at(9)]; said.push(ids()[0]);
    sb._tasks = sb._tasks.filter((g) => g.id !== 'T-9'); said.push(ids()[0]);
    sb._upsertTaskLocal({ id: 'T-19', archived: true }); said.push(ids().pop());
    tally.walks = 0; sb._takeStatuses({ 'claude:s-2-0': { state: 'working' } }, {}, null); tally.walks = 0; ids(); said.push(tally.walks);
    return said.join(' ');
  };
  const SEEN = `T-19 T-7 T-9 T-19 T-19 ${N - 1}`, seen = turn(Board);
  ok(seen === SEEN, '⑩ a waiting window, a new list of the conversations, a new list of the groups, one group written in place and a new status, each in one turn with the order asked before it: the next ask has it', seen);
  const olds = {}; for (const [what, from, to] of [['the waiting windows', ' || kept.waiting !== waiting', ''], ['the conversations', ' || kept.rows !== rows', ''], ['the groups', 'kept.tasks !== this._tasks || ', ''], ['a group in place', '    this._boardKept = null;   // the one write inside', '    // the one write inside'], ['the statuses', ' || kept.statuses !== statuses', '']]) olds[what] = turn(await copy(what, from, to));
  ok(eq(Object.entries(olds).map(([, v]) => v.split(' ').findIndex((w, i) => w !== SEEN.split(' ')[i])), [1, 2, 3, 4, 5]), '⑩ RED each of the five let go (the order kept without looking at it): the next ask of that turn has the old order there, and there first', olds);
  { const sb = board(Board), mine = sb._taskBoardOrder(); mine.length = 0; const next = sb._taskBoardOrder().length, kept = !!sb._boardKept; await settle(); ok(next === N && kept && !sb._boardKept, '⑩ every caller has a list of its own, and nothing is kept past its turn', { next, kept, after: sb._boardKept }); }

  // a group's place reads `waiting` alone: a blocked conversation and a group that calls for the person move nothing, so with no window waiting nobody is walked (主开发 r17859)
  { const idle = (mod, wait) => {
      const sb = board(mod); sb._tasks[2].attention = { reason: 'a decision' }; sb._tasks[3].archived = true; if (wait) sb.waiting.add('claude:s-7-0');
      tally.walks = 0; const ids = sb._taskBoardOrder().map((g) => g.id), walks = tally.walks, all = sb._tasks.map((g) => sb._taskAttention(g));
      return { ids, walks, waits: all.map((a) => a.waiting).join(''), blocked: all[1].blocked, declared: !!all[2].declared };
    };
    const NEWEST = [...Array(N).keys()].reverse().filter((g) => g !== 3).concat(3).map((g) => `T-${g}`), none = idle(Board, false), one = idle(Board, true);
    ok(eq(none.ids, NEWEST) && none.walks === 0 && none.waits === '0'.repeat(N) && none.blocked === 1 && none.declared, '⑩ no window waits: the newest first, the archived one last, not one group walked; the blocked conversation and the group that calls stand where they were', none);
    ok(eq(one.ids, ['T-7', ...NEWEST.filter((g) => g !== 'T-7')]) && one.walks === N && one.blocked === 1 && one.declared, '⑩ …one window waits: its group comes first and nothing else moves, each group walked once', one);
    const walked = idle(await copy('walked for nothing', '[t, waiting && this._taskAttention(t).waiting ?', '[t, this._taskAttention(t).waiting ?'), false), more = idle(await copy('blocked counts too', '[t, waiting && this._taskAttention(t).waiting ?', '[t, waiting && (this._taskAttention(t).waiting || this._taskAttention(t).blocked) ?'), true);
    ok(eq(walked.ids, NEWEST) && walked.walks === N && more.ids[1] === 'T-1', '⑩ RED: asked without looking whether a window waits, every group is walked for the same order; a place that reads the blocked ones too moves their group', { walked: walked.walks, more: more.ids.slice(0, 3) }); }

  // the form's acts, on a stand-in page
  class El {
    constructor(tag) { Object.assign(this, { tagName: String(tag).toUpperCase(), nodeType: 1, childNodes: [], parentNode: null, dataset: {}, attrs: {}, on: {}, cls: new Set(), value: '', style: { setProperty() { } }, isConnected: true }); }
    get className() { return [...this.cls].join(' '); } set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
    get classList() { const c = this.cls; return { add: (...a) => a.forEach((x) => c.add(x)), remove: (...a) => a.forEach((x) => c.delete(x)), contains: (x) => c.has(x), toggle: (x, f) => ((f === undefined ? !c.has(x) : f) ? c.add(x) : c.delete(x)) }; }
    get firstChild() { return this.childNodes[0] || null; } get innerHTML() { return this.html || ''; } set innerHTML(v) { this.childNodes = []; this.html = String(v); }
    insertBefore(n, ref) { n.remove?.(); const i = ref ? this.childNodes.indexOf(ref) : -1; this.childNodes.splice(i < 0 ? this.childNodes.length : i, 0, n); n.parentNode = this; return n; }
    appendChild(n) { return this.insertBefore(n, null); } append(...a) { for (const n of a) this.appendChild(n); } replaceChildren(...a) { this.childNodes = []; this.append(...a); }
    remove() { const p = this.parentNode; if (p) { p.childNodes = p.childNodes.filter((n) => n !== this); this.parentNode = null; } }
    contains(n) { for (let x = n; x; x = x.parentNode) if (x === this) return true; return false; }
    closest() { return null; } querySelector() { return null; } querySelectorAll(sel) { return sel.startsWith(':scope > .') ? this.childNodes.filter((n) => n.cls && n.cls.has(sel.slice(10))) : []; }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; } removeAttribute(k) { delete this.attrs[k]; }
    addEventListener(k, f) { (this.on[k] ||= []).push(f); } removeEventListener(k, f) { this.on[k] = (this.on[k] || []).filter((x) => x !== f); }
    getBoundingClientRect() { return { left: 0, top: 0, right: 400, bottom: 30, width: 400, height: 30 }; } focus() { }
  }
  const app = rd('src/lib/app.js'), form = rd('src/lib/new-session-form.js'), between = (src, a, b) => { const i = src.indexOf(a), j = i < 0 ? -1 : src.indexOf(b, i); if (j < 0 || src.indexOf(a, i + 1) >= 0) throw new Error(`not there once: ${a}`); return src.slice(i, j) + b; };
  const SETUP = between(app, '  _setupCwdAutocomplete() {\n', '\n  }\n').split('\n').slice(1, -2).join('\n'), LETTER = between(form, "    $('input-session-name')?.addEventListener('input'", '\n');
  const OWN = between(form, '  App.prototype._nsCwdState = function (v) {\n', '\n  };\n') + between(form, '  App.prototype._nsRefusal = function () {\n', '\n  };\n'), say = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v && v[k] != null ? v[k] : ''));
  const was = Object.fromEntries(['document', 'window', 'fetch', 'setTimeout', 'clearTimeout'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)])), clock = Date.now;
  require(path.join(REPO, 'src/store-writer.js')).storeWriter().stop();   // ②'s store is done: its next look stands a second away, and one that fell into the page below, whose clock rings at once, would ask for itself again and again
  const acts = async (mod) => {
    const due = [], els = Object.fromEntries(['input-cwd', 'input-session-name'].map((id) => [id, new El('input')])), $ = (id) => els[id] || null, body = new El('body'), out = {}; let read = 0; const T = clock();
    const rows = () => [{ sessionKey: 'claude:loose', cwd: `${HOME}/notes`, status: 'stopped', get startedAt() { read++; return T; } }], sb = board(mod, rows()); sb.waiting.add('claude:s-7-0');
    const listing = { home: HOME, machine: null, dirs: { '~': { kids: ['w', 'notes'] }, '~/notes': { kids: [] }, ...Object.fromEntries(sb._tasks.map((_, g) => [`~/w/g${g}`, { kids: [] }])) }, links: {}, localized: {}, mounts: [], nondirs: {} };
    globalThis.document = { body, activeElement: null, createElement: (tag) => new El(tag), createTextNode: (s) => Object.assign(new El('#text'), { nodeType: 3, textContent: s }), getElementById: $, querySelector: () => null, querySelectorAll: () => [], addEventListener() { }, removeEventListener() { }, hasFocus: () => true };
    globalThis.window = { app: { sidebar: sb, _localHome: HOME, isMobile: false }, innerWidth: 1200, innerHeight: 800, addEventListener() { }, removeEventListener() { } };
    globalThis.setTimeout = (f, ms) => { const h = { f, ms }; due.push(h); return h; }; globalThis.clearTimeout = (h) => { const i = due.indexOf(h); if (i >= 0) due.splice(i, 1); };
    globalThis.fetch = (url) => new Promise((res) => due.push({ f: () => res({ ok: true, json: async () => (String(url).startsWith('/api/dir-complete') ? { listing, verdict: ((at) => (at ? { kind: 'exists', path: at } : null))(new URLSearchParams(String(url).split('?')[1]).get('path')) } : { folders: [] }) }) }));
    /** the turns that follow: timers and answers, each counted by itself → the most walks of one. What a timer returns is not waited for: the chips' probe returns its answer, and that is a turn behind it */
    const later = async () => { let most = 0; for (let n = 0; due.length && n < 40; n++) { const h = due.shift(); most = Math.max(most, (await counted(() => { h.f(); })).walks); } out.dry = out.dry !== false && !due.length; due.length = 0; return most; };
    const send = async (el, kind, ev = {}) => { for (const f of [...(el.on[kind] || [])]) { f({ type: kind, isTrusted: true, target: el, preventDefault() { }, stopPropagation() { }, ...ev }); await settle(); } };
    const self = { sidebar: sb, _ns: null, _nsTaskIds() { return this._ns ? this._ns.taskIds : []; }, _nsPaintFoot() { this._nsRefusal(); }, _nsProbeGit() { }, _nsPaintOwnMode() { }, _nsFolderCommitted() { }, _taskCwdSuggestions: () => [] };
    new Function('App', '$', 't', 'nameHint', 'createRefusal', 'terminalOnly', 'document', OWN)({ prototype: self }, $, say, M.nameHint, M.createRefusal, () => false, document);
    new Function('document', 'pathField', 'appGroups', 't', SETUP).call(self, document, Field.pathField, Field.appGroups, say); new Function('$', LETTER).call(self, $);
    const pf = self._cwdField, name = els['input-session-name'];
    self._ns = { taskIds: [], cwd: null }; out.opening = await counted(() => pf.refresh()); let after = await later();
    out.effort = await counted(() => { sb._taskBoardOrder(); out.refused = (self._nsRefusal() || {}).row; });   // the form drawn anew: its row of groups, and the foot, which asks the field while the folder is empty
    out.letter = await counted(async () => { name.value = 'n'; await send(name, 'input'); }); after = Math.max(after, await later());
    pf.open(); await settle(); const list = body.childNodes.find((n) => n.cls.has('pf-list')), soon = list.innerHTML.includes('1 session · just now'); pf.close(); Date.now = () => clock() + 5 * 60e3; pf.open(); await settle(); out.words = [soon, list.innerHTML.includes('1 session · 5 min ago')]; after = Math.max(after, await later());
    out.press = await counted(() => send(list, 'click', { target: { closest: (sel) => (sel === '.pf-item' ? { dataset: { i: '0' } } : null) } })); out.took = els['input-cwd'].value; after = Math.max(after, await later()); out.read = read;
    sb._allSessions = [...sb._allSessions.slice(0, -1), ...rows()]; pf.refresh(); await settle(); out.readAgain = read; out.after = after; pf.destroy(); Date.now = clock; return out;
  };
  try {
    const now = await acts(Board), one = (r) => ['effort', 'letter', 'press'].map((k) => r[k].walks <= N), many = ['effort', 'letter', 'press'].every((k) => now[k].asks >= 4);
    ok(many && eq(one(now), [true, true, true]) && now.opening.walks <= N && now.after <= N && now.dry, `⑩ ${N} groups: one effort, one letter in the name, one press on a folder's line — ${now.effort.asks}, ${now.letter.asks} and ${now.press.asks} asks for the order, each act at most one walk for each group; the turns after it (its timers, the machine's answer) no more`, now);
    ok(now.refused === 'cwd' && now.took === '~/w/g7', '⑩ the acts are the form\'s own: its foot refuses the empty folder, and the first line of the list is the folder of the group with a waiting window', now);
    ok(now.read === 1 && now.readAgain === 2 && eq(now.words, [true, true]), '⑩ the recent folders are counted once for one list of the conversations, again for a new one; how long ago is said anew each time', now);
    const inside = await acts(await copy('today\'s bucket', '      const bucket = new Map(tasks.map((t) => [t, waiting && this._taskAttention(t).waiting ? 0 : t.archived ? 3 : 1]));', '      const bucket = { get: (t) => (this._taskAttention(t).waiting ? 0 : t.archived ? 3 : 1) };'));
    ok(inside.took === now.took && eq(one(inside), [false, false, false]), `⑩ RED (the bucket reckoned inside the comparison, as it was): one order alone is ${inside.letter.walks} walks for ${N} groups`, inside);
    const unkept = await acts(await copy('nothing kept', '    if (!kept || kept.tasks !==', '    if (kept !== 0 || kept.tasks !=='));
    ok(unkept.took === now.took && eq(one(unkept), [false, false, false]) && unkept.letter.walks === unkept.letter.asks * N, `⑩ RED (an order for each ask, as it was): ${unkept.letter.walks} walks for one letter`, unkept);
    // the picked groups stand in the order picked: the board's order is not asked for them
    const sb = board(Board); globalThis.window = { app: { sidebar: sb } }; sb._tasks[4].archived = true; tally.asks = 0; const picked = Field.appGroups(['T-3', 'T-12', 'T-gone']), asked = tally.asks, all = Field.appGroups([]);
    ok(asked === 0 && eq(picked.map((g) => [g.id, g.selected, g.folders]), [['T-3', true, [`${HOME}/w/g3`]], ['T-12', true, [`${HOME}/w/g12`]]]) && tally.asks === 1 && all.length === N - 1 && all[0].id === 'T-19' && all.every((g) => !g.selected && g.id !== 'T-4'), '⑩ the groups picked come in the order picked, with no order asked; none picked: every group that is not archived, in the board\'s order', { asked, picked, all: all.map((g) => g.id) });
  } finally { Date.now = clock; for (const [k, d] of Object.entries(was)) { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; } }
}

// ⑪ A PRESS IS NOT LOST TO A REDRAW (row B-604a; the hosted run of 2.369.460: a key's box pressed in the form, the tick never there). Both surfaces draw their rows anew, whole, so the box that is
// released is another one than the box that was pressed, and no click comes. The hold itself (src/lib/may-use-rows.js), over a page of one box where each drawing puts another in its place
{
  const page = (text = HOLD, more = {}) => {
    const on = { box: {}, doc: {} }, timers = [], ear = (o) => ({ addEventListener: (k, fn) => { (o[k] ||= []).push(fn); } }), fire = (o, k, e = {}) => { for (const fn of on[o][k] || []) fn(e); };
    const hold = holdOf(text)(ear(on.box), { document: ear(on.doc), later: (fn) => { timers.push(fn); }, ...more });
    const p = { draws: 0, clicks: 0 }, draw = () => { if (hold.wait(draw)) return; p.draws++; };
    let pressed = null;
    return Object.assign(p, { answer: draw, drop: hold.drop, down: (button = 0) => { pressed = p.draws; fire('box', 'pointerdown', { button }); }, up: () => fire('doc', 'pointerup'), move: (buttons) => fire('doc', 'pointermove', { buttons }),
      fold: (asks) => { if ((asks || hold.held()) && hold.wait(draw)) return; p.folds = 1; }, picked: () => { fire('box', 'change'); draw(); }, click: ({ draws = true } = {}) => { if (pressed !== p.draws) return; p.clicks++; fire('box', 'click'); if (draws) draw(); }, rest: () => { while (timers.length) timers.shift()(); return [p.clicks, p.draws]; } });
  };
  const scene = (acts, text, more) => { const p = page(text, more); acts(p); return p.rest(); };
  const between = (p) => { p.down(); p.answer(); p.up(); p.click(); }, door = (p) => { p.down(); p.answer(); p.answer(); p.up(); p.click({ draws: false }); };
  ok(eq(scene(between), [1, 1]) && eq(scene(door), [1, 1]), '⑪ an answer that lands between a press and its release: the click comes, and the rows are drawn once after it, by the click itself or a moment later', [scene(between), scene(door)]);
  ok(eq(scene((p) => p.answer()), [0, 1]) && eq(scene((p) => { p.down(2); p.answer(); }), [0, 1]), '⑪ with nobody pressing, or with another button than the first, they are drawn at once');
  const twice = page(); twice.down(); twice.answer(); twice.up(); twice.down(); const second = twice.rest(); twice.up(); twice.click({ draws: false });
  ok(eq(second, [0, 0]) && eq(twice.rest(), [1, 1]), '⑪ pressed again before they were drawn: that press is waited for too', second);
  const kept = page(); kept.down(); kept.answer(); kept.move(1); const still = kept.rest(); kept.move(0);
  const list = page(); list.down(); list.answer(); list.picked();
  ok(eq(still, [0, 0]) && eq(kept.rest(), [0, 1]) && eq(list.rest(), [0, 1]), '⑪ a release the page never hears (a list that opened, a menu): a move with no button down ends the press, and so does what was picked', [still, list.draws]);
  const fold = (asks) => (p) => { p.down(); p.answer(); p.up(); p.click({ draws: false }); p.fold(asks); };
  ok(eq(scene(fold(false)), [1, 1]) && eq(scene(fold(true)), [1, 0]), '⑪ a row folded by that very press is drawn from the answer the section has, and the one that came is still read after it; RED (the fold asks as a reading does): the newer answer is never drawn', [scene(fold(false)), scene(fold(true))]);
  const over = new AbortController();
  ok(eq(scene((p) => { p.down(); p.answer(); p.drop(); p.up(); p.answer(); }), [0, 1]) && eq(scene((p) => { p.down(); p.answer(); p.up(); over.abort(); }, HOLD, { signal: over.signal }), [0, 0]), '⑪ a form opened anew owes nothing of the one before; a window that is closed draws nothing more');
  const none = anchored(HOLD, 'owed = down ? draw : null; return down;', 'owed = null; return false;', 'nothing waits'), once = anchored(HOLD, 'if (owed) later(', 'if (owed) ((now) => now())(', 'drawn at the release');
  ok(eq(scene(between, none), [0, 1]) && eq(scene(between, once), [0, 1]), '⑪ RED (nothing waits, as it was; the rows drawn at the release itself, before a touch\'s click): no click comes', [scene(between, none), scene(between, once)]);
  const form = rd('src/lib/new-session-form.js'), sec = rd('src/lib/may-use-section.js'), props = rd('src/lib/session-props.js');
  ok(props.includes('\n  const render = () => {\n    if (press.wait(render)) return;') && form.includes("    const box = $('ns-right'); if (!box || !this._ns) return;\n    if (this._nsHold?.wait(() => this._nsPaintRight())) return;") && sec.includes('  function paint() {\n    if (press.held() && press.wait(refresh)) return;') && sec.includes('if (!st.alive || seq !== st.seq || press.wait(refresh)) return;\n    st.ticked = '),
    '⑪ the form\'s column, the section and the window around it ask it before they draw; the section before it takes an answer in, so its rows and what a press on them reads are of one answer');
}

console.log(`\n${fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`}`);
process.exit(fail ? 1 : 0);
