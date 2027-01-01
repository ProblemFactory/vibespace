#!/usr/bin/env node
// test-fork-keeps.mjs — A BRANCH STARTS WITH NO MORE LEAVE THAN ITS SOURCE KEEPS (row B-a545, 主开发 r16905 / r16912; lane bl-accounts).
// The rule (PURE src/fork-keeps.js), the hub's reader of what a source keeps (src/server/fork-start.js), and a fork's whole way over the one world of the stated picks (scripts/stated-picks-world.mjs): the
// REAL page's fork function, the REAL create, the parser, conversation-ops and the user-state store, all in this process; nothing is spawned. The instance's own defaults there are WIDE (bypassPermissions).
//   ① the rule over every pair of every forking program · ② the tools · ③ a fork of a source with a narrower mode, and its next Resume · ④ a wider source, the same mode · ⑤ nothing saved: running, ended ·
//   ⑥ no mode named as the default · ⑦ the instance's own arguments, and a source that runs without them · ⑧ the saved settings held unread · ⑨ tools switched off, Codex's sandbox · ⑩ model and effort · ⑪ a terminal ·
//   ⑬ the wiring. ⑫ THE DIALOG is scripts/test-fork-dialog.mjs and scripts/test-fork-dialog-pays.mjs, ⑭ WHOSE ACCOUNT IT RUNS ON (row B-22bb) is scripts/test-fork-pays.mjs: cut for a fast row's ten seconds, moved word for word, over the one world they all import, scripts/fork-world.mjs.
//   RED in every section: the same scene over a copy of the product with that one step taken out.
// Run: node scripts/test-fork-keeps.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { REPO, J, loadLifecycle } from './layout-dup-world.mjs';
import { quiet } from './live-run-world.mjs';
import { require, say, cry, read, M, W, CWD, flag, SP, OPS, PAGESRC, INST, same, CID, world, ruleWith } from './stated-picks-world.mjs';
import { FS_REL, START, FSSRC, H, WCSRC, create, start, REAL, forked } from './fork-world.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const { ok, report } = checker({ log: say, err: cry });
const SM = require(path.join(REPO, 'src/saved-mode.js'));   // the mode a conversation starts in: a plan that a fork starts in stands beside its mode (row B-4e07)
const FK_REL = 'src/fork-keeps.js', KEEPS = require(path.join(REPO, FK_REL)), FKSRC = read(FK_REL);
const { capsOf } = require(path.join(REPO, 'src/backend-caps.js')), CXT = require(path.join(REPO, 'src/codex-permission-table.js'));
const SKIP = '--dangerously-' + 'skip-permissions';
/** the hub's reader alone, over `saved` with the source and these live sessions */
const judge = async (mod, saved, ask = {}, sessions = [], accounts = null) => { OPS.provide({ userState: () => ({ sessionConfigs: saved ? { 'claude:src': saved } : {} }) }); return mod.branchOf({ backend: 'claude', resumeId: 'src', cwd: CWD, mode: 'chat', ...ask }, { activeSessions: new Map(sessions.map((s, i) => ['s' + i, { _startedByKey: false, ...s }])), adapter: W.registry.get('claude'), harness: H.get('claude'), accounts }); };
const forking = H.list().map((h) => h.id).filter((id) => capsOf(id).fork || capsOf(id).forkBy);
/** what the page is told of the mode (who pays stands beside it: test-fork-pays) */
const modeSaid = (f) => { const { account, ...mode } = (f.created && f.created.branch) || {}; return mode; };
const seen = (f) => (f.started ? { permission: f.permission, own: f.own, src: f.src, deny: f.deny, allow: f.allow } : { code: f.code, said: f.said });

say('— ① THE RULE: the narrower of the two, in the program\'s own order');
{
  const holds = (rule) => { let n = 0; const bad = [];
    for (const id of forking) { const sp = H.get(id).spawn, at = KEEPS.orderOf(sp.permissionOrder), words = [...at.keys()];
      for (const kept of words) for (const today of ['', ...words]) for (const own of words) { const r = rule({ kept, today, own, order: sp.permissionOrder, asks: sp.strictestPermission }), T = today || own; n++;
        if (at.get(r.mode || own) !== Math.min(at.get(kept), at.get(T))) bad.push(`${id}: ${kept} / ${T} → ${r.mode}`); } }
    return { n, bad: bad.length, first: bad.slice(0, 3) }; };
  const g = holds(KEEPS.branchMode), WIDE = M.load(FK_REL, anchored(FKSRC, 'return at.get(was) < at.get(T) ?', 'return at.get(was) > at.get(T) ?', 'the wider of the two'), 'wider'), r = holds(WIDE.branchMode);
  ok(forking.length >= 3 && g.n > 200 && g.bad === 0, `every pair of every forking program (${forking.join(', ')}): the fork runs in the narrower of what its source keeps and what a fork takes today`, g);
  ok(r.bad > 0, 'RED, the wider of the two: the same pairs say so', r);
  const claude = { order: H.get('claude').spawn.permissionOrder, asks: 'default' }, m = (o) => { const x = KEEPS.branchMode({ ...claude, ...o }); return `${x.mode || '∅'} ${x.from}`; };
  ok(same([m({ kept: 'someday', today: 'bypassPermissions' }), m({ kept: 'someday', today: 'plan' }), m({ kept: 'plan', today: 'someday' }), m({ kept: 'auto', today: '', own: null }), m({ kept: null, today: 'auto' }), m({ kept: null, today: 'plan' })],
    ['default asks', 'plan today', 'plan kept', 'default asks', 'default asks', 'plan today']), 'a pair it cannot order takes the one that asks more: the narrowest of what is known of the two and the mode the program asks in', [m({ kept: 'someday', today: 'bypassPermissions' }), m({ kept: 'auto', today: '', own: null })]);
  ok(same([m({ kept: '', today: 'auto' }), m({ kept: '', today: '' }), m({ kept: 'auto', today: 'auto' }), m({ kept: 'manual', today: 'default' }), m({ kept: 'auto', today: '', own: 'plan' })], ['auto today', '∅ today', 'auto same', 'default same', '∅ today']), 'a source that keeps none, or a wider one: what a fork takes today stands, named or not');
  const eq = (rule) => ['plan', 'default', 'manual', 'someday'].map((kept) => { const x = rule({ ...claude, kept, today: '', own: kept === 'manual' ? 'default' : kept }); return `${x.mode || '∅'} ${x.from}`; });
  const MUTE = M.load(FK_REL, anchored(anchored(FKSRC, 'was === T) return { mode: was,', 'was === T) return { mode: now,', 'an equal one is not named'), 'mode: now || was,', 'mode: now,', 'nor one of the same place'), 'equal-unnamed');
  ok(same(eq(KEEPS.branchMode), ['plan same', 'default same', 'manual same', 'someday same']), 'where no mode is named as the default, a source\'s mode that equals the program\'s own setting is named all the same', eq(KEEPS.branchMode));
  ok(eq(MUTE.branchMode).every((x) => x === '∅ same'), 'RED, an equal one left unnamed: that setting widened later is the fork\'s and not its source\'s', eq(MUTE.branchMode));
  const oc = { order: H.get('opencode').spawn.permissionOrder, asks: H.get('opencode').spawn.strictestPermission };
  const o = (kept, today) => { const x = KEEPS.branchMode({ ...oc, kept, today }); return `${x.mode} ${x.from}`; };
  ok(same([o('mine', 'build'), o('mine', 'plan'), o('build', 'mine'), o('plan', 'mine'), o(null, 'build'), o(null, 'plan')], ['mine kept', 'plan today', 'mine today', 'plan kept', 'plan asks', 'plan today']),
    'a program that names no mode it asks in: a source in a mode of the person\'s own config goes on in it, but not where a fork would take the narrowest one; where nobody knows the source\'s, the narrowest', [o('mine', 'plan'), o(null, 'build')]);
}
{
  const wordsOf = (id) => { const row = H.get(id).settings.rows.find((r) => r.key === 'defaultPermissionMode'), own = (read('src/server/cli-env.js').match(/^let PERMISSION_MODES = \[([^\]]*)\]/m) || ['', ''])[1].match(/\w+/g) || [];
    return [...new Set([...row.options.map((o) => o.value), row.apply.builtIn, row.apply.builtInAlso, H.get(id).spawn.strictestPermission, ...(id === 'claude' ? own : id === 'codex' ? Object.keys(CXT.CODEX_MODES) : [])].filter(Boolean))]; };
  const left = forking.map((id) => [id, wordsOf(id).length, wordsOf(id).filter((w) => !KEEPS.orderOf(H.get(id).spawn.permissionOrder).has(w))]);
  ok(left.every(([, n, none]) => n >= 2 && none.length === 0) && wordsOf('claude').includes('dontAsk'), 'every mode a forking program is given by its settings, its table or its own list has its place in the one order', left);
  const cx = [...KEEPS.orderOf(H.get('codex').spawn.permissionOrder).keys()].map((w) => Object.keys(CXT.CODEX_POLICY_TYPES).indexOf(CXT.codexPermissionOf(w).sandbox));
  ok(cx.every((x, i) => i === 0 || x >= cx[i - 1]) && KEEPS.isWidest('yolo', H.get('codex').spawn.permissionOrder) && !KEEPS.isWidest('default', H.get('codex').spawn.permissionOrder), 'Codex\'s order goes no narrower in its sandbox anywhere along it (src/codex-permission-table.js)', cx);
}

say('— ② THE TOOLS: only what narrows');
{
  const T = (o) => KEEPS.branchTools(o), claude = T({ backend: 'claude', kept: { allow: ['WebFetch'], deny: ['Write', 'Edit'] }, asked: { allow: ['Write', 'Read'], deny: ['Glob'] } });
  ok(same(claude.keeps, { deny: ['Edit', 'Write'] }) && same(Object.keys(claude.tools), ['deny']) && same([...claude.tools.deny].sort(), ['Edit', 'Glob', 'Write']), 'Claude: a tool switched off for the source, or by the fork\'s create, is off in the fork; one that either lets through without asking stays behind', claude);
  ok(same(T({ backend: 'claude', kept: { allow: ['WebFetch'] } }), { keeps: null, tools: null }) && same(T({ backend: 'claude' }), { keeps: null, tools: null }), 'a source with more tools than the default gives nothing: the fork takes the default');
  const cx = (rule) => [rule({ backend: 'codex', mode: 'default', kept: { sandbox: 'read-only', approval: 'untrusted' } }).keeps, rule({ backend: 'codex', mode: 'default', kept: { sandbox: 'danger-full-access', approval: 'untrusted' } }).keeps, rule({ backend: 'codex', mode: 'default', kept: { sandbox: 'danger-full-access', approval: 'never' } }).keeps];
  const ALL = M.load(FK_REL, anchored(FKSRC, 'codexPickWithin(mode, { [k]: p[k] })', 'true', 'every pick comes along'), 'every-pick');
  ok(same(cx(KEEPS.branchTools), [{ sandbox: 'read-only', approval: 'untrusted' }, { approval: 'untrusted' }, null]), 'Codex: a sandbox and an approval come along where each keeps within the mode the fork starts in; the wider one stays behind', cx(KEEPS.branchTools));
  ok(same(cx(ALL.branchTools)[1], { sandbox: 'danger-full-access', approval: 'untrusted' }), 'RED, every pick comes along: the source\'s wider sandbox is the fork\'s', cx(ALL.branchTools));
  const own = (rule) => [rule({ backend: 'codex', mode: 'read-only', asked: { sandbox: 'danger-full-access', approval: 'never' } }).tools, rule({ backend: 'codex', mode: 'default', kept: { sandbox: 'read-only' }, asked: { sandbox: 'workspace-write' } }).tools, rule({ backend: 'codex', mode: 'default', kept: { sandbox: 'workspace-write' }, asked: { sandbox: 'read-only' } }).tools];
  const RAW = M.load(FK_REL, anchored(FKSRC, 'a = narrows(asked)', 'a = { ...(asked || {}) }', 'the create is taken at its word'), 'raw-asked');
  ok(same(own(KEEPS.branchTools), [null, { sandbox: 'read-only' }, { sandbox: 'read-only' }]), 'what the fork\'s own create names is held to the same rule: a wider sandbox than its mode is left out, and of two the stricter stands', own(KEEPS.branchTools));
  ok(same(own(RAW.branchTools)[0], { sandbox: 'danger-full-access', approval: 'never' }), 'RED, the create taken at its word: a read-only fork writes anywhere and asks nothing', own(RAW.branchTools)[0]);
}

say('— ③ A SOURCE THAT KEEPS A NARROWER MODE than the instance\'s default');
{
  const f = await forked({ permission: 'plan' }), FREE = create('if (data.fork && data.resumeId) {\n            const b = await', 'if (false) {\n            const b = await', 'the create holds no fork'), r = await forked({ permission: 'plan' }, { hub: { create: FREE } });
  ok(f.started === true && f.frame.permissionMode === 'bypassPermissions' && f.permission === 'plan', 'the page sends the instance\'s default, and the HUB starts the fork in its source\'s mode', seen(f));
  ok(r.permission === 'bypassPermissions', 'RED, a create that does not ask: the fork of a «plan» conversation runs with every question skipped', seen(r));
  ok(SM.savedMode(f.waiting) === 'plan' && same(f.src, f.waiting) && SM.savedMode(f.own) === 'plan', 'that mode is saved with the fork once it has an id of its own; the source\'s settings are not touched, while it waits either', { waiting: f.waiting, src: f.src, own: f.own });
  ok(same(modeSaid(f), { mode: 'plan', from: 'kept', keeps: null }), 'the page is told what it started in and why', f.created.branch);
  const back = await f.w.resumed(f.c), LOST = create('...(b.keep ? { spawnOriginHint:', '...(false && b.keep ? { spawnOriginHint:', 'the kept mode is nobodys pick'), l = await forked({ permission: 'plan' }, { hub: { create: LOST } }), lback = await l.w.resumed(l.c);
  ok(back.page.permission === 'plan' && back.hub.permission === 'plan', 'its NEXT start keeps it, by the page\'s Resume and by the hub\'s own', back);
  ok(lback.page.permission === 'bypassPermissions', 'RED, not saved with the fork: the next Resume runs on the default', lback);
}

say('— ④ A WIDER SOURCE GIVES NOTHING AWAY');
{
  const narrow = { ...INST, permission: 'plan' }, f = await forked({ permission: 'bypassPermissions' }, { inst: narrow }), s = await forked({ permission: 'plan' }, { inst: narrow });
  ok(f.permission === 'plan' && !SM.savedMode(f.own) && f.created.branch.from === 'today', 'the default is the narrower one: it stands, and a default is not saved', seen(f));
  ok(s.permission === 'plan' && SM.savedMode(s.own) === 'plan' && s.created.branch.from === 'same', 'both name one mode: it is the fork\'s, and stays saved with it as it was with its source', seen(s));
  const ALONE = start('mode = m.mode || (', 'mode = kept || m.mode || (', 'the source alone decides'), r = await judge(ALONE, { permission: 'bypassPermissions' }, { permissionMode: 'plan' });
  ok(r.mode === 'bypassPermissions', 'RED, the source\'s mode alone decides: under a «plan» default the fork asks nothing', r.mode);
}

say('— ⑤ NOTHING SAVED WITH THE SOURCE');
{
  const f = await forked(null, { live: { _permissionMode: 'plan' } }), e = await forked(null), unread = { claudeSessionId: null, backendSessionId: null, _metaUnread: { sock: 'cw-1-1', socketPath: '/x' } }, u = await forked(null, { live: unread, ask: { accountId: 'sub-a1' } });
  ok(f.permission === 'plan' && SM.savedMode(f.own) === 'plan', 'it RUNS NOW in a narrower mode: that one counts as kept', seen(f));
  ok(e.permission === 'bypassPermissions' && !('permission' in e.own), '…it has ended: the default, as its own Resume takes', seen(e));
  ok(u.permission === 'default' && u.created.branch.from === 'asks', '…right after a restart a run stands whose record is still being read, under no conversation\'s id: it may be the source\'s, nobody knows its mode, so the fork asks (an account was picked for it: with none it is refused, test-fork-pays)', seen(u));
  const DEAF = start('out.unread = true;', '{}', 'the unread run is passed over'), of = async (mod, saved, s) => { const v = await judge(mod, saved, { permissionMode: 'auto' }, [s]); return `${v.mode} ${v.from}`; };
  const said = [await of(START, { permission: 'plan' }, unread), await of(START, null, { ...unread, _metaUnread: { ...unread._metaUnread, backend: 'codex' } }), await of(DEAF, null, unread)];
  ok(same(said.slice(0, 2), ['plan kept', 'auto today']), '…what is saved with the source is known all the same, and a run known to be another program\'s is not the source\'s', said);
  ok(said[2] === 'auto today', 'RED, that run is passed over: the source counts as ended, and the fork takes the default', said[2]);
  // …and one that runs in a terminal, started with none named, where no file picks a mode: in which one it is nobody knows
  const inTerm = { backend: 'claude', mode: 'terminal', claudeSessionId: 'src', _permissionMode: null }, CHATTY = start("today ? await own(live.mode !== 'chat') : ''", "today ? await own() : ''", 'a terminal that runs is asked like a chat');
  const unsaid = [await of(START, null, inTerm), await of(START, null, { ...inTerm, mode: 'chat' }), await of(CHATTY, null, inTerm)];
  ok(same(unsaid, ['default asks', 'default kept', 'default kept']), 'a terminal that runs with no mode named: not known, so the fork asks and is told why; a chat\'s is the one that asks (RED, asked like a chat: the dialog says that it was taken from that conversation)', unsaid);
  // A TERMINAL THAT WENT ON INSIDE ITS OWN PROGRAM (row B-0848) shows no conversation while nobody knows which one is its own: the one it held runs in its mode until that one is proven left, then the one its lock names does
  const nobody = (n) => ({ backend: 'claude', mode: 'terminal', claudeSessionId: null, backendSessionId: null, _permissionMode: 'plan', _nobody: { was: 'conv-w1', named: 'conv-n1', left: false, ...n } }), BLIND = start('(n.left ? n.named : n.was) === id) gone = [s, sid];', 'false) gone = [s, sid];', 'a terminal that went on is no run');
  const gone = [await of(START, null, nobody({ was: 'src' })), await of(START, null, nobody({ named: 'src', left: true })), await of(START, null, nobody({ was: 'src', left: true })), await of(START, null, nobody({ named: 'src' })), await of(BLIND, null, nobody({ was: 'src' }))];
  ok(same(gone.slice(0, 4), ['plan kept', 'plan kept', 'auto today', 'auto today']), 'a terminal that went on and has not proven to have left the source, or runs it though it is not its own: its mode counts as kept; one it has let go has ended, and one a call only names is not run by it yet', gone);
  ok(gone[4] === 'auto today', 'RED, such a terminal passed over: the fork of what runs in «plan» takes the default', gone[4]);
  const runs = (m) => ({ backend: 'claude', mode: 'chat', claudeSessionId: 'src', _permissionMode: m }), RUN = start("const kept = picked || (", 'const kept = (live && word(live._permissionMode)) || picked || (', 'the run speaks first');
  const two = [await of(START, { permission: 'plan' }, runs('bypassPermissions')), await of(START, { permission: 'bypassPermissions' }, runs('plan')), await of(RUN, { permission: 'plan' }, runs('bypassPermissions'))];
  ok(same(two.slice(0, 2), ['plan kept', 'auto today']), 'a source whose saved mode is not the one it runs in, either way: what is SAVED with it is what it keeps, as its Resume takes it', two);
  ok(two[2] === 'auto today', 'RED, the running one speaks first: a conversation kept at «plan» forks into the default', two[2]);
  // a program on another machine that its window went back into (rows B-fb3d, B-a69b): started who knows how
  const back = (more) => ({ ...runs(null), _valuesNotKnown: true, ...more }), GUESSED = start('(modeNotRead(live) ? null : today ? ', '(today ? ', 'its mode is guessed'), on = async (mod, saved, s) => { const v = await judge(mod, saved, { permissionMode: '', hostId: 'h1' }, [s]); return `${v.mode || '-'} ${v.from}`; };
  const went = [await on(START, null, back()), await on(START, null, back({ _valuesNotKnown: 'own-login' })), await on(START, null, back({ _permissionMode: 'plan' })), await on(START, { permission: 'plan' }, back()), await on(START, null, runs(null)), await on(GUESSED, null, back())];
  ok(same(went.slice(0, 5), ['default asks', 'default asks', 'plan kept', 'plan kept', '- today']), 'a run it went back into that has not said its mode: nobody knows it, so the fork asks; the run\'s own word, and what is saved, are taken; a run of its own start is in the program\'s own mode', went.slice(0, 5));
  ok(went[5] === '- today', 'RED, that run counts as one of its own start: the fork names no mode, whatever the run asks', went[5]);
}

say('— ⑥ NO MODE IS NAMED AS THE DEFAULT: the program\'s own setting is read');
{
  const none = { ...INST, permission: '' }, file = path.join(os.homedir(), '.claude', 'settings.json');
  fs.writeFileSync(file, J({ permissions: { defaultMode: 'acceptEdits' } }));
  const f = await forked({ permission: 'plan' }, { inst: none }), g = await forked({ permission: 'bypassPermissions' }, { inst: none });
  ok(f.permission === 'plan' && g.permission === null && g.started === true, 'Claude\'s own setting is «acceptEdits»: a source that keeps «plan» gives it, one that keeps a wider mode leaves the start unnamed', { f: seen(f), g: seen(g) });
  const eq = await forked({ permission: 'acceptEdits' }, { inst: none });
  ok(eq.permission === 'acceptEdits' && eq.own.permission === 'acceptEdits' && eq.created.branch.from === 'same', '…and one that keeps that very mode names it, and has it saved: the setting may be widened later', seen(eq));
  fs.rmSync(file, { force: true });
  const at = async (saved, ask, mod = START) => { const v = await judge(mod, saved, ask); return `${v.mode} ${v.from}`; };
  const far = [await at({ permission: 'auto' }, { hostId: 'h1' }), await at({ permission: 'plan' }, { hostId: 'h1' }), await at({ permission: 'auto' }, { extraArgs: '--settings /x.json' })];
  ok(same(far, ['default asks', 'plan kept', 'default asks']), 'on another machine, or with settings handed over in the start\'s own arguments, nobody here can read it: the narrower of the source\'s mode and the mode the program asks in', far);
  // A FORK INTO A TERMINAL STARTS AS ITS SOURCE DOES, OR ASKS: where no file picks a mode, which one the program takes by itself in a terminal is not read here
  const into = async (kept, mod = START) => (await at({ permission: kept }, { mode: 'terminal' }, mod)).trim(), each = async (mod) => { const out = []; for (const k of ['plan', 'default', 'acceptEdits', 'auto', 'bypassPermissions']) out.push(await into(k, mod)); return out; };
  const ALIKE = start('settings: laid.settings, accounts, terminal });', 'settings: laid.settings, accounts });', 'a terminal is asked like a chat'), forks = await each(START), alike = await each(ALIKE), way = await forked({ permission: 'acceptEdits' }, { inst: none, info: { webuiMode: 'terminal' } });
  ok(same(forks, ['plan kept', 'default kept', 'default asks', 'default asks', 'default asks']) && way.permission === 'default' && way.run.session.mode === 'terminal', 'a fork into a terminal, no mode picked anywhere: its source\'s mode is named where it is no wider than the one that asks, else that one', { forks, way: way.permission });
  ok(same(alike, ['plan kept', 'default same', 'today', 'today', 'today']), 'RED, asked like a chat: the program is told no mode', alike);
  fs.writeFileSync(file, J({ permissions: { defaultMode: 'acceptEdits' } })); const filed = [await into('plan'), await into('acceptEdits'), await into('auto')]; fs.rmSync(file, { force: true });
  ok(same(filed, ['plan kept', 'acceptEdits same', 'today']), 'a file that picks one holds for a terminal as for a chat', filed);
  // a project's file gives no mode that asks nobody: the program passes it over, so does the fork, unless the program is known to be of a version that took it
  const pushy = path.join(CWD, '.claude', 'settings.json'); fs.mkdirSync(path.dirname(pushy), { recursive: true }); fs.writeFileSync(pushy, J({ permissions: { defaultMode: 'bypassPermissions' } }));
  const pushed = []; for (const accounts of [null, { oatFileCaps: () => ({ cli: '2.1.300 (Claude Code)' }) }, { oatFileCaps: () => ({ cli: '2.1.256 (Claude Code)' }) }]) { const v = await judge(START, { permission: 'acceptEdits' }, {}, [], accounts); pushed.push(`${v.mode || '-'} ${v.from}`); } fs.rmSync(pushy);
  ok(same(pushed, ['default asks', '- today', 'acceptEdits kept']), 'a project\'s file that says «bypassPermissions» is no setting of the program\'s: the start stays unnamed and asks; in a version before 2.1.257 it is one, and the source\'s narrower mode is named; where nobody knows the version, the mode that asks is named', pushed);
  // …and its files lie in the conversation's folder too, which may be a mount that answers nobody
  const PRS = require(path.join(REPO, 'src/server/permission-rules.js')), was = PRS.resolveDefaultMode, first = (p) => Promise.race([p, new Promise((r) => setTimeout(() => r('no answer'), 400))]);
  const SHORT = 'const OWN_MS = 40;', SOON = start('const OWN_MS = 4000;', SHORT, 'a short bound'), EVER = start("await bounded(ownSetting(backend, word(cwd), require('./permission-rules.js').versionHere(accounts)), OWN_MS)", 'await ownSetting(backend, word(cwd))', 'no bound');
  const EACH = M.load(FS_REL, anchored(anchored(FSSRC, 'const OWN_MS = 4000;', SHORT, 'a short bound'), 'if (had) return had;', '', 'a read for every ask'), 'each');
  let n = 0, g1, g2, r1, r2; PRS.resolveDefaultMode = () => { n++; return new Promise(() => { }); };
  const twice = async (mod) => { n = 0; const a = await first(at({ permission: 'auto' }, {}, mod)); await first(at({ permission: 'auto' }, {}, mod)); return [a, n]; };
  try { [g1, g2] = await twice(SOON); r1 = await first(at({ permission: 'auto' }, {}, EVER)); r2 = (await twice(EACH))[1]; } finally { PRS.resolveDefaultMode = was; }
  ok(g1 === 'default asks' && g2 === 1, 'a folder that answers nobody: after its bound that setting counts as not read, and the next ask joins the read that is still out', [g1, g2]);
  ok(r2 === 2, 'RED, a read for every ask: each press holds one more thread of the hub', r2);
  ok(r1 === 'no answer', 'RED, no bound: the fork is never answered', r1);
  const DOOR = require(path.join(REPO, 'src/mount-door.js')), BLIND = start(" || require('../mount-door.js').blocked(word(cwd))", '', 'a storage known to hang is asked'); let h1, h2, asked1, asked2;
  PRS.resolveDefaultMode = async () => { n++; return { ok: true, mode: 'auto' }; }; DOOR.register({ pathBlocked: (p) => (p === CWD ? CWD : false) });
  try { n = 0; h1 = await at({ permission: 'auto' }); asked1 = n; h2 = await at({ permission: 'auto' }, {}, BLIND); asked2 = n - asked1; } finally { PRS.resolveDefaultMode = was; DOOR.register(null); }
  ok(h1 === 'default asks' && asked1 === 0, 'a folder on a storage that is known to hang counts as not read, and no read is sent into it', [h1, asked1]);
  ok(h2 === 'auto same' && asked2 === 1, 'RED, that is not asked first: each fork sends a read into it', [h2, asked2]);
}

say('— ⑦ THE INSTANCE\'S OWN ARGUMENTS are the person\'s word for every start (r16920)');
{
  const inst = { ...INST, permission: '', extraArgs: `${SKIP} --add-dir /x` }, f = await forked({ permission: 'plan' }, { inst }), e = await forked(null, { inst });
  ok(f.args.includes(SKIP) && e.args.includes(SKIP) && flag(f.run, '--add-dir') === '/x', 'one of them asks no question at all: it stands at a fork as at any start, and so do the others', { args: f.args.filter((a) => /^--/.test(a)) });
  ok(same(modeSaid(f), { mode: 'bypassPermissions', from: 'args', keeps: null, over: true }) && same(modeSaid(e), { mode: 'bypassPermissions', from: 'args', keeps: null }) && f.permission === 'plan' && SM.savedMode(f.own) === 'plan' && !SM.savedMode(e.own), 'the page is told the mode the fork RUNS in; its source\'s own is named and saved with it all the same, and with a source that keeps none nothing is', { branch: f.created.branch, own: f.own, none: e.own });
  const NAMED = start("laid.mode || mode, from: laid.mode ? 'args' : m.from,", 'mode, from: m.from,', 'tells the named mode'), RUN = start("(laid.mode ? '' : live ?", '(live ?', 'the run is taken for its own'), ask = { permissionMode: 'acceptEdits', extraArgs: SKIP, mode: 'terminal' }, live = [{ backend: 'claude', mode: 'terminal', claudeSessionId: 'src', _permissionMode: 'plan' }];
  const n = await judge(NAMED, { permission: 'plan' }, ask), a = await judge(START, null, ask, live), b = await judge(RUN, null, ask, live);
  ok(n.runs === 'plan' && (await judge(START, { permission: 'plan' }, ask)).runs === 'bypassPermissions', 'RED, the named mode is told: the dialog says «Plan» of a fork that asks nothing', n);
  const LIKE = { ...ask, extraArgs: '--permission-mode plan' }, ANY = start(' && taken && laid.mode !== mode ? { over: true }', ' && taken ? { over: true }', 'the same mode counts as another'), o = [await judge(START, { permission: 'plan' }, ask), await judge(START, { permission: 'plan' }, LIKE), await judge(ANY, { permission: 'plan' }, LIKE)].map((x) => [x.runs, x.from, x.over === true]);
  ok(same(o, [['bypassPermissions', 'args', true], ['plan', 'args', false], ['plan', 'args', true]]), 'an argument that names another mode than the one its source keeps stands in that one\'s place, and the page is told so; one that names the same mode changes nothing (RED: it was told as a change)', o);
  ok(a.mode === 'acceptEdits' && a.keep === false && b.mode === 'plan' && b.keep === true, 'a running source with nothing saved is in the instance\'s mode, whatever its start named: nothing is saved with its fork that nobody picked — RED, its start\'s word is', { a: [a.mode, a.keep], b: [b.mode, b.keep] });
}

say('— ⑦ …AND WHERE THE SOURCE RUNS WITHOUT THEM the fork leaves them behind too (row B-4492, 主开发 r16957 / r16966)');
{
  const HANDY = { permission: 'plan', permissionByHand: 'plan' }, inst = { ...INST, permission: '', extraArgs: `${SKIP} --add-dir /x` }, f = await forked(HANDY, { inst }), left = (x) => (x.w.notices || []).filter((n) => /started in its own permission mode/.test(String(n[1])));
  ok(!f.args.includes(SKIP) && flag(f.run, '--add-dir') === '/x' && f.permission === 'plan' && SM.savedMode(f.own) === 'plan' && SM.byHandOf(f.own) === 'plan' && same(modeSaid(f), { mode: 'plan', from: 'kept', keeps: null }) && left(f).length === 1, 'a source whose mode was picked by hand, and is stricter: its own starts leave the argument that names another out, so the fork does; the mark goes along, and it is said', { ...seen(f), args: f.args.filter((a) => /^--/.test(a)), told: left(f).length });
  f.w.extraArgs = inst.extraArgs; const next = await f.w.resumed(f.c);
  ok(next.page.permission === 'plan' && next.hub.permission === 'plan' && ![f.w.sps.page, f.w.sps.hub].some((sp) => sp.args.includes(SKIP)), '…and its next start does as the source\'s', next);
  const at = async (mod, saved, live, permissionMode = 'bypassPermissions') => { const v = await judge(mod, saved, { permissionMode, extraArgs: `${SKIP} --add-dir /x` }, live ? [{ backend: 'claude', mode: 'chat', claudeSessionId: 'src', ...live }] : []); return `${v.runs} ${v.from} · ${v.args ? v.args.join(' ') || 'none' : 'as they came'} · ${v.argsLeft ? 'left' : '-'}${v.hand ? ' · by hand' : ''}`; };
  const EVER = 'bypassPermissions args · as they came · -', got = [await at(START, HANDY), await at(START, { permission: 'plan' }), await at(START, null, { mode: 'terminal', _startedByKey: true, _permissionMode: 'acceptEdits' }), await at(START, null, { _startedByKey: null, _permissionMode: 'acceptEdits' }), await at(START, null, { _permissionMode: 'plan' }, 'acceptEdits'), await at(START, null, { mode: 'terminal', _permissionMode: 'plan' }, 'acceptEdits')];
  ok(same(got, ['plan kept · --add-dir /x · left · by hand', EVER, 'acceptEdits kept · none · -', 'acceptEdits kept · none · -', 'plan kept · --add-dir /x · left', EVER]), 'by hand; saved with no mark; a run that an automation key started, or nobody can say who did: it carries none of them; a chat that runs in a stricter mode now; a terminal, whose mode nobody reads: as ever', got);
  const NOHAND = start('const hand = as(byHandOf(saved))', "const hand = as('')", 'the hand is not asked'), KEY = start('if (byKey !== false) return', 'if (false) return', 'who started it is not asked'), PRESS = start("(live && (live.mode === 'chat' || live._argsLeftOut === true) && (!picked || as(picked)) ? as(word(live._permissionMode)) : null)", 'null', 'what it runs in is not asked');
  const red = [await at(NOHAND, HANDY), await at(KEY, null, { mode: 'terminal', _startedByKey: true, _permissionMode: 'acceptEdits' }), await at(PRESS, null, { _permissionMode: 'plan' }, 'acceptEdits')];
  ok(red.every((x) => x.startsWith(EVER)), 'RED three times, each of them not asked: the fork asks nothing, where its source asks', red);
  // the program's own setting is stricter than the mode picked by hand, and the instance names none: such a fork is NAMED that one, and saved with it, or its next start would take the arguments again
  const PRS = require(path.join(REPO, 'src/server/permission-rules.js')), was = PRS.resolveDefaultMode, ASKED = { permission: 'default', permissionByHand: 'default' }, UNNAMED = start("mode = m.mode || (less.hand ? word(ownNow) : '');", "mode = m.mode || '';", 'the start names none'); let nr, nrRed;
  PRS.resolveDefaultMode = async () => ({ ok: true, mode: 'plan' }); try { nr = await at(START, ASKED, null, ''); nrRed = await at(UNNAMED, ASKED, null, ''); } finally { PRS.resolveDefaultMode = was; }
  ok(nr === 'plan today · --add-dir /x · left · by hand' && nrRed === ' today · --add-dir /x · left', 'Claude\'s own setting is «plan», and the source was put on «Default» by hand: the fork is in «plan», named, and marked as the pick is — RED, not named: nothing is saved with it, and its next start asks nothing', { nr, nrRed });
  // a chat that the program itself, or a card, moved to a stricter mode than the one saved with it: the fork is NAMED what is saved, so the arguments give way only where that one is stricter too
  const runs = async (mod, permission, extraArgs) => { const v = await judge(mod, { permission }, { permissionMode: 'acceptEdits', extraArgs: `${extraArgs} --add-dir /x` }, [{ backend: 'claude', mode: 'chat', claudeSessionId: 'src', _startedByKey: false, _permissionMode: 'plan' }]); return `${v.runs} ${v.from} · ${v.args ? v.args.join(' ') : 'as they came'} · ${v.argsLeft ? 'left' : '-'}`; };
  const SAVED = start(' && (!picked || as(picked)) ? as(', ' ? as(', 'what is saved is not asked'), hold = [await runs(START, 'bypassPermissions', '--permission-mode default'), await runs(START, 'plan', SKIP), await runs(SAVED, 'bypassPermissions', '--permission-mode default')];
  ok(same(hold.slice(0, 2), ['default args · as they came · -', 'plan kept · --add-dir /x · left']), 'it is in «plan» now, and a wider mode is saved with it: the arguments stand, for the fork would run in the default in their place; with «plan» saved too they give way', hold.slice(0, 2));
  ok(hold[2] === 'acceptEdits today · --add-dir /x · left', 'RED, what is saved not asked: the fork starts wider than those arguments, and than its source runs', hold[2]);
  // nobody can say how the source was started: its window went back into a program that has not named its mode, or a run is listed whose record is still being read. The fork asks there (⑤), and so the argument stays out
  const MET = { mode: 'terminal', _startedByKey: false, _valuesNotKnown: true, _permissionMode: null }, SURE = start('(live ? modeNotRead(live) : unread) && as(picked || word(asks)) || ', '', 'nobody knows is read as «as ever»'), nk = [await at(START, null, MET), await at(START, { permission: 'acceptEdits' }, MET), await at(START, null, { _metaUnread: { sock: 'cw-1-1' } }), await at(START, null, { ...MET, mode: 'chat', _permissionMode: 'bypassPermissions' })], nkRed = [await at(SURE, null, MET), await at(SURE, null, { _metaUnread: { sock: 'cw-1-1' } })];
  ok(same(nk, ['default asks · --add-dir /x · left', 'acceptEdits kept · --add-dir /x · left', 'default asks · --add-dir /x · left', EVER]), 'nobody can say how the source was started: the fork asks, or keeps what is saved, and the argument that lays a wider mode stays out; where that program has named the mode it lays: as ever', nk);
  ok(same(nkRed, [EVER, EVER]), 'RED twice, not knowing is read as «it had them»: the fork asks nothing', nkRed);
  // a terminal's pick by hand is saved nowhere: its run says that its start left them out
  const TOLD = start("(live.mode === 'chat' || live._argsLeftOut === true)", "live.mode === 'chat'", 'what the run says is not heard'), term = { mode: 'terminal', _startedByKey: false, _argsLeftOut: true, _permissionMode: 'plan' }, tt = [await at(START, null, term, 'acceptEdits'), await at(TOLD, null, term, 'acceptEdits')];
  ok(tt[0] === 'plan kept · --add-dir /x · left' && tt[1] === EVER, 'a terminal that was started without them by a pick in its form: its fork is too — RED, the run is not heard: the fork asks nothing', tt);
  // …and the fork of a key's run says it of itself, or its first restart would take them all
  const BYKEY = { inst, live: { _startedByKey: true, _permissionMode: 'plan' } }, MUM = create('(data._branch ? data._branch.args : data._argsLeft) ? true : null,', 'data._argsLeft ? true : null,', 'the fork does not say it'), own = await forked(null, BYKEY), mum = await forked(null, { ...BYKEY, hub: { create: MUM } }), plain = await forked({ permission: 'plan' }, { inst });
  ok(!own.args.includes(SKIP) && !own.args.includes('--add-dir') && own.run.session._argsLeftOut === true && left(own).length === 0 && mum.run.session._argsLeftOut === null && plain.args.includes(SKIP) && plain.run.session._argsLeftOut === null, 'the fork of a run that a key started carries none of them, and its record says so for its restart; one that carries them says nothing — RED, it does not say so', [own.run.session._argsLeftOut, mum.run.session._argsLeftOut, plain.run.session._argsLeftOut]);
  // the hub's own words of a start are never a frame's
  const FRAMED = { permissionMode: 'acceptEdits', spawnOriginHint: { permission: 'chosen' }, _runLeftArgs: true, _argsLeft: 'what a frame says', _byHand: true, _modeRule: { row: {}, own: [] } }, BELIEVES = create(' data._argsLeft = null; data._byHand = false; data._modeRule = null;', '', 'a frame is believed'), fw = await forked(null, { inst, ask: FRAMED }), fwRed = await forked(null, { inst, ask: FRAMED, hub: { create: BELIEVES } });
  ok(fw.args.includes(SKIP) && fw.own.permission === 'acceptEdits' && !fw.own.permissionByHand && left(fw).length === 0 && fwRed.own.permissionByHand === 'acceptEdits' && left(fwRed).length === 1, 'a fork\'s frame that carries the hub\'s own four names says nothing by them — RED, believed: its mode is marked as picked by hand, and it is told that arguments were left out, which were not', { own: fw.own, told: left(fw).length, red: { own: fwRed.own, told: left(fwRed).length } });
  // Codex's sandbox does not work on this machine: a terminal runs there as under the widest mode, whatever is named
  const cx = async (missing, hostId) => { OPS.provide({ userState: () => ({ sessionConfigs: { 'codex:src': { permission: 'read-only', permissionByHand: 'read-only' } } }) }); const v = await START.branchOf({ backend: 'codex', resumeId: 'src', cwd: CWD, mode: 'terminal', permissionMode: 'yolo', extraArgs: '--yolo --search', hostId }, { activeSessions: new Map(), adapter: { sandboxMissing: () => missing }, harness: H.get('codex') }); return v.args ? v.args.join(' ') : 'as they came'; };
  const cxs = [await cx(false), await cx(true), await cx(true, 'h1')]; ok(same(cxs, ['--search', 'as they came', '--search']), 'a Codex terminal whose source was put on «read-only» by hand leaves them behind; not where this machine\'s sandbox does not work, for no mode is stricter there; a paired machine\'s is assumed to', cxs);
}

say('— ⑧ THE SAVED SETTINGS CANNOT BE READ NOW');
{
  const f = await forked({ permission: 'plan' }, { held: true });
  ok(f.started === false && f.code === 'store_unread' && f.said === START.UNREAD, 'nobody knows what the source keeps: the fork is refused by name, and nothing is started', seen(f));
  const held = async (mod) => { OPS.provide({ userState: () => { throw Object.assign(new Error('held'), { code: 'store_unread' }); } }); return mod.branchOf({ backend: 'claude', resumeId: 'src', cwd: CWD, mode: 'chat', permissionMode: 'bypassPermissions' }, { activeSessions: new Map(), adapter: W.registry.get('claude'), harness: H.get('claude') }); };
  const GUESS = start("catch (e) { return { ok: false, code: (e && e.code) || 'store_unread', message: UNREAD, i18n: { key: UNREAD } }; }", 'catch { saved = {}; }', 'an unread list is an empty one'), r = await held(GUESS);
  ok(r.ok === true && r.mode === 'bypassPermissions', 'RED, an unread list taken for an empty one: the fork of a conversation that may keep «plan» asks nothing', { ok: r.ok, mode: r.mode });
  const told = async (on) => { const out = []; await START.answer({ send: (x) => out.push(JSON.parse(x)) }, { reqId: 'r9', backend: 'claude', resumeId: 'src', mode: 'chat' }, { activeSessions: new Map(), hosts: null, ...on }); return out[0]; };
  OPS.provide({ userState: () => ({ sessionConfigs: {} }) }); const other = await told({ adapterRegistry: { get() { throw new Error('something else'); } } });
  ok(other.ok === false && other.message === START.NOT_JUDGED && other.code === 'error' && !/something else/.test(J(other)), 'an ask that fails for another reason says so, and does not blame the settings', other);
}

say('— ⑨ TOOLS SWITCHED OFF, AND CODEX\'S SANDBOX');
{
  const f = await forked({ tools: { allow: ['WebFetch'], deny: ['Write'] } }), l = await forked(null, { live: { _permissionMode: 'plan', _toolPick: { allow: [], deny: ['Edit'] } } });
  ok(f.deny === 'Write' && f.allow === null && same(f.own, { tools: { deny: ['Write'] } }), 'a tool switched off for the source is off in the fork and saved so; one it lets through without asking is not', seen(f));
  ok(l.deny === 'Edit' && SM.savedMode(l.own) === 'plan' && same(l.own.tools, { deny: ['Edit'] }), '…with nothing saved, those of the running program', seen(l));
  const words = (x) => String(x.deny || '').split(/[ ,]+/).filter(Boolean).sort(), theirs = { ask: { tools: { allow: ['Bash'], deny: ['Glob'] } } }, own = await forked({ tools: { deny: ['Write'] } }, theirs);
  const TAKEN = create('tools: b.tools || undefined,', 'tools: data.tools || undefined,', 'the frames tools are taken'), raw = await forked({ tools: { deny: ['Write'] } }, { ...theirs, hub: { create: TAKEN } });
  ok(same(words(own), ['Glob', 'Write']) && own.allow === null, 'a create that names tools of its own is held to the same rule: what it switches off joins the source\'s, what it lets through without asking stays behind', seen(own));
  ok(same(words(raw), ['Glob']) && raw.allow === 'Bash', 'RED, the create\'s own tools taken as they came: a tool switched off for the source is on in the fork, and another asks nobody', seen(raw));
  const cx = { info: { backend: 'codex' }, inst: { ...INST, permission: 'yolo' } }, wide = await forked({ permission: 'read-only' }, { ...cx, ask: { tools: { sandbox: 'danger-full-access', approval: 'never' } } });
  const wideRaw = await forked({ permission: 'read-only' }, { ...cx, ask: { tools: { sandbox: 'danger-full-access', approval: 'never' } }, hub: { create: TAKEN } }), pickOf = (x) => (x.run && x.run.session && x.run.session._toolPick) || null;
  ok(wide.permission === 'read-only' && pickOf(wide) === null, '…a CODEX create that names a wider sandbox than its source\'s mode gets none of it', { permission: wide.permission, pick: pickOf(wide) });
  ok((pickOf(wideRaw) || {}).sandbox === 'danger-full-access', 'RED, taken as they came: the fork of a read-only conversation writes anywhere', pickOf(wideRaw));
  const c = await forked({ permission: 'read-only' }, cx), d = await forked({ tools: { sandbox: 'read-only' } }, cx);
  ok(c.permission === 'read-only', 'a CODEX fork of a read-only conversation is read-only, under a default that never asks', seen(c));
  ok(d.permission === 'yolo' && same(d.run.session._toolPick, { sandbox: 'read-only' }) && same(d.run.session._picks.tools, { sandbox: 'read-only' }), '…and a sandbox picked by hand comes along', { permission: d.permission, pick: d.run && d.run.session && d.run.session._toolPick });
}

say('— ⑩ MODEL AND EFFORT, as a Resume of the source takes them');
{
  const BARE = await loadLifecycle(anchored(PAGESRC, '      model: forkCfg.model, effort: forkCfg.effort,\n', '', 'the page hands none on'), { real: REAL });
  const f = await forked({ model: 'opus', effort: 'low' }), r = await forked({ model: 'opus', effort: 'low' }, { install: BARE });
  ok(f.model === 'opus' && f.effort === 'low' && f.own.model === 'opus' && f.own.effort === 'low', 'the fork starts on the source\'s saved model (an alias stays the alias) and effort, and keeps them', { model: f.model, effort: f.effort, own: f.own });
  ok(r.model !== 'opus' && r.effort !== 'low', 'RED, a page that hands none on: neither comes along', { model: r.model, effort: r.effort });
  const serving = { providerModelFor: (id, backend, model) => (id !== 'sub-a1' ? null : !model ? { ok: true, model: 'vendor-default' } : { ok: false, code: 'model-not-served', message: `Vendor does not serve ${model}` }), providerRecordOf: () => ({ label: 'Vendor' }) };
  const accounts = { _state: { accounts: [], defaultAccountId: 'sub-a1' }, resolveForSpawn: () => ({ ...W.ACCOUNTS['sub-a1'].spawn }), get: (id) => ({ ...W.ACCOUNTS['sub-a1'].rec, id }), poolMembership: () => [], poolCurrent: () => null, ...serving };
  const NO = create('data.resume && data.resumeId)) return r; const own = ', 'data.resume && data.resumeId && !data.fork)) return r; const own = ', 'a fork is refused'), ask = { accountId: 'sub-a1' }, p = await forked({ model: 'opus' }, { ask, hub: { accounts } }), q = await forked({ model: 'opus' }, { ask, hub: { accounts, create: NO } });
  ok(p.model === 'vendor-default' && !!p.w && p.w.notices.some((n) => /The pick is kept/.test(String(n[1]))), 'on an account whose provider does not serve that model the fork starts on the provider\'s default and says so, as a Resume does', { model: p.model, said: p.said });
  ok(q.started === false && /does not serve/.test(q.said), 'RED, the pick of a fork does not give way: the fork is refused', seen(q));
  // …and the other way round: the source runs on a provider's account, one of ITS rows picked; a login is picked in the fork's dialog, where nobody can be commanded with it. With none picked the fork stays on that provider (row B-22bb)
  const kept = { model: 'mirror-1', effort: 'low', account: 'pv-mirror' }, L = { ask: { accountId: 'sub-a1' } }, SENT = create("lostPv = judged && !onPv ? judged.as : '';", "lostPv = '';", 'a providers row goes to a login'), left = (x) => ((x.w || {}).notices || []).filter((n) => /does not serve mirror-\d, the model of the conversation it comes from/.test(String(n[1]))).length, unsure = (x) => ((x.w || {}).notices || []).filter((n) => /it may be a provider’s own/.test(String(n[1]))).length;
  const on = await forked(kept, L), rd = await forked(kept, { ...L, hub: { create: SENT } }), pv = await forked(kept, { ask: { accountId: 'pv-mirror' } }), stays = await forked(kept);
  ok(on.started === true && on.model === null && !('model' in on.own) && on.own.effort === 'low' && on.src.model === 'mirror-1' && left(on) === 1, 'a model that is a provider\'s own row is commanded on no login: the fork starts on the login\'s default, nothing of that pick is saved with it, and it is said once', { model: on.model, own: on.own, src: on.src, said: left(on) });
  ok(rd.model === 'mirror-1' && rd.own.model === 'mirror-1', 'RED, sent as it is: the login is asked for a model it does not have, at every later Resume too', { model: rd.model, own: rd.own });
  // …and the TERMINAL of such a branch keeps no word of a model it did not run on in how it was started (row B-0848): a Restart of it, once it is nobody, begins a new conversation on the same default
  const GIVES = create("...(data._pickNotServed || (startRan.model && !data._pickedAs) ? { model: '' } : {}), ", '', 'a model it did not run on is asked for again'), T = (accountId) => ({ accountId, mode: 'terminal' });
  const again = async (saved, o) => { const x = await forked(saved, o); if (!x.run) return x.said; const n = await x.w.H.create({ backend: 'claude', cwd: CWD, mode: 'terminal', startsOver: x.run.id }); return [x.run.session.mode, x.model, n.session ? flag(n, '--model') : n.errs.join(' | ')]; };
  const left2 = [await again(kept, { ask: T('sub-a1') }), await again({ model: 'opus' }, { ask: T('sub-a1'), hub: { accounts } }), await again({ model: 'opus' }, { ask: T('sub-a1') })], red2 = [await again(kept, { ask: T('sub-a1'), hub: { create: GIVES } }), await again({ model: 'opus' }, { ask: T('sub-a1'), hub: { accounts, create: GIVES } })];
  ok(same(left2, [['terminal', null, null], ['terminal', 'vendor-default', 'vendor-default'], ['terminal', 'opus', 'opus']]), 'a branch\'s terminal that is started over runs on the model that branch ran on: the login\'s default where a provider\'s row stayed behind, the provider\'s own where it does not serve the pick, the pick itself where it ran on it', left2);
  ok(red2[0][2] === 'mirror-1' && /does not serve/.test(String(red2[1][2])), 'RED, the model as the page had named it: the login is asked for a provider\'s row, and that provider refuses the new conversation', red2);
  ok([pv, stays].every((x) => x.model === 'mirror-1' && x.own.model === 'mirror-1' && left(x) + unsure(x) === 0), '…on the provider that serves it, picked for the fork or its source\'s own, it is the fork\'s model', [pv, stays].map((x) => [x.model, x.own, left(x), unsure(x)]));
  // the rule is handed in by the caller (the adapter is an input of the signed device agent, src/model-family.js is not); none handed in ⇒ no
  const FAM = require(path.join(REPO, 'src/model-family.js')), takes = (m) => W.registry.get('claude').loginTakesModel(m, FAM.loginWord);
  ok(['opus', 'sonnet[1m]', 'claude-opus-5-5', 'claude-newword-7', 'claude-newword-7[1m]', 'default', 'best'].every(takes) && !['mirror-1', 'vendor/claude-opus-5-5', 'claude-opus-5@20260101', 'newword', ''].some(takes), 'Claude Code\'s own words and ids are known as such, an id of a family nobody here knows yet too, and no row of a provider\'s');
  const named = (map) => { FAM.setCatalogFamilies(map); try { return [takes('newword'), takes('newword[1m]'), takes('mirror-1')]; } finally { FAM.setCatalogFamilies({}); } };
  ok(same([named({ 'newword-7': 'newword' }), named({})], [[true, true, false], [false, false, false]]), '…and the alias of a new family from the day the installed Claude Code names it');
  ok(['opus', 'default', 'mirror-1'].every((m) => W.registry.get('claude').loginTakesModel(m) === false), '…and with no rule handed in, no model is one of its words');
  // WHOSE THE PICK IS comes before how it is spelled (round 724): one made on a login goes to a login
  const SPELLED = create("const unsure = !!data._branch && data._branch.pays !== 'login' && (!data._branch.pays || !strange || judged.adrift) && ", 'const unsure = !!data._branch && ', 'the spelling alone is asked'), odd = ['newword', 'plain-gateway-id', 'us.anthropic.claude-opus-5-5', 'claude-opus-5@20260101'];
  const onLogin = async (hub = {}) => { const out = []; for (const model of odd) { const s = await forked({ model, account: 'sub-a1' }, { hub }), l = await forked({ model }, { hub, live: { _accountId: 'sub-a1' } }); out.push([s, l].map((x) => x.model === model && !!x.own && x.own.model === model && left(x) + unsure(x) === 0)); } return out; };
  const login = await onLogin(), spelled = await onLogin({ create: SPELLED });
  ok(login.flat().every(Boolean), 'a source on a login, by the account saved with it or by its run\'s: the pick goes along as it stands, a new family\'s alias and an id of the person\'s own gateway too, and is saved with the fork', login);
  ok(!spelled.flat().some(Boolean), 'RED, the spelling alone asked: each of them is left behind, with a notice that the account does not serve it', spelled);
  const run = await forked({ model: 'mirror-1' }, { ...L, live: { _accountId: 'pv-mirror' } }), member = await forked({ model: 'mirror-1' }, { live: { _accountId: 'pool-p1', _heldPoolMember: 'pv-mirror' } }), nobody = await forked({ model: 'mirror-1' }), family = await forked({ model: 'opus', account: 'pv-mirror' }, L);
  ok(same([run, member, nobody].map((x) => [x.model, left(x), unsure(x)]), [[null, 1, 0], [null, 1, 0], [null, 0, 1]]) && family.model === 'opus' && left(family) === 0, 'a run on a provider, or on a pool that went on with one, counts as a provider\'s; where nobody knows, the pick is left behind too and the notice says only that; Claude Code\'s own word goes along from a provider to a login', [run, member, nobody].map((x) => [x.model, left(x), unsure(x)]));
  const PAYS = (saved, live, list) => START.paysOf(saved, live, list && { get: (id) => list[id] || null });
  ok(same([PAYS({ account: 'pool-p1' }, null, { 'pool-p1': { type: 'pooled' } }), PAYS({ account: 'subscription' }, null, {}), PAYS({}, null, {}), PAYS({ account: 'pv-mirror' }, { _accountId: 'sub-a1' }, {}), PAYS({ account: 'pool-p1' }, { _accountId: 'pool-p1' }, { 'pool-p1': { type: 'pooled' } })], ['', 'login', '', 'provider', 'login']), 'a pool saved with an ended source says nothing of who paid its last run; its run does');
  const BACK = [[{}, { _valuesNotKnown: true }], [{}, { _valuesNotKnown: 'own-login' }], [{}, { _valuesNotKnown: true, _accountId: 'sub-a1' }], [{ account: 'sub-a1' }, { _valuesNotKnown: true }], [{}, { _valuesNotKnown: true, _accountId: 'pv-mirror' }]], RUNPAYS = start('if (live && !(live._valuesNotKnown === true && !word(live._accountId)))', 'if (live)', 'any run is a login');
  ok(same(BACK.map(([s, l]) => PAYS(s, l, {})), ['', 'login', 'login', 'login', 'provider']) && RUNPAYS.paysOf({}, BACK[0][1], null) === 'login', 'a run on another machine that a window went back into: whose account it is on is not known, unless the hub has it on record; RED, any run counts as a login\'s', BACK.map(([s, l]) => PAYS(s, l, {})));
  // a POOL that places the fork on its fallback provider: known only at the spawn, and that member may serve the very row its login would not take
  const onPool = { ...accounts, providerModelFor: (id, b, model) => (id !== 'pv-mirror' ? null : !model || model === 'mirror-1' ? { ok: true, model: model || 'mirror-0' } : { ok: false, code: 'model-not-served', message: 'not served' }), _state: { accounts: [], defaultAccountId: 'pool-p1' }, resolveForSpawn: () => ({ id: 'pool-p1', name: 'Team pool', kind: 'provider', pooled: true, poolTarget: 'pv-mirror', provider: { id: 'pv-mirror', label: 'Mirror AI' }, localEnv: {}, argv: [], secret: null, plainEnv: {} }) }, inPool = { ask: { accountId: 'pool-p1' } };
  const ONCE = create('if (data._pickLeft) { const has = ', 'if (false) { const has = ', 'the member is not asked'), fb = await forked(kept, { ...inPool, hub: { accounts: onPool } }), fr = await forked(kept, { ...inPool, hub: { accounts: onPool, create: ONCE } }), fo = await forked({ model: 'mirror-9', account: 'pv-mirror' }, { ...inPool, hub: { accounts: onPool } }), gave = ((fo.w || {}).notices || []).filter((n) => / does not serve mirror-9, the model picked for this conversation — it started on mirror-0/.test(String(n[1]))).length;
  ok(fb.model === 'mirror-1' && left(fb) === 0 && !!fb.own && !('model' in fb.own) && fo.model === 'mirror-0' && left(fo) === 0 && unsure(fo) === 1 && gave === 0 && !('model' in fo.own), 'on a POOL\'s fallback provider that serves it, it is the command and nothing is said; it is not saved with the fork, which goes back to a login with its pool; a word that member does not serve either, picked on that provider and nobody knows whose, stays behind: said, and not saved with the fork', { model: fb.model, own: fb.own, said: [left(fb), left(fo), unsure(fo), gave], code: fb.code, fo: [fo.model, fo.own, fo.code, ((fo.w || {}).notices || []).map((n) => n[1])] });
  ok(left(fr) === 1 && fr.model === 'mirror-0', 'RED, that member not asked: the fork starts on its default, and the notice says that the account does not serve a model it serves', { model: fr.model, said: left(fr) });
}

say('— ⑪ A TERMINAL');
{
  const info = { webuiMode: 'terminal' }, f = await forked({ permission: 'plan' }, { info }), s = f.run.session, term = { mode: 'terminal', _picks: s._picks };
  ok(f.permission === 'plan' && s.mode === 'terminal' && same(modeSaid(f), { mode: 'plan', from: 'kept', keeps: null }), 'a Claude TERMINAL\'s fork starts in its source\'s narrower mode, and its page is told', { permission: f.permission, branch: f.created.branch });
  ok(same(SP.landingOf(term, 'all').config, { permission: 'plan' }) && same(SP.landingOf(term, 'name').config, {}), '…it is saved with the fork where its conversation is known to be its own, and nowhere else', s._picks);
  ok(same(SP.landingOf({ mode: 'terminal', _picks: { permission: 'plan', over: ['permission'] } }, 'all').config, {}), '…a mode of a terminal that is no fork\'s is saved no more than before');
  // renamed by hand before its picks landed, while the list of names takes nothing (rows B-8604 and B-a545 together, 主开发 r17074): the start still owes the mode beside that name. The real start's picks, the real rename, the real writer
  const HAND = 'Named by hand', born = JSON.parse(J((await forked({ permission: 'plan', tools: { deny: ['Write'] } }, { info })).run.session._picks));
  const late = async (rule, begun, picks = born) => { const w = world({ rule }), cid = CID(), key = 'claude:' + cid, t = w.live('late', 'claude', { mode: 'terminal', claudeSessionId: cid, backendSessionId: cid, _picks: JSON.parse(J(picks)) });
    await quiet(async () => OPS.renameSession({ activeSessions: w.active, setCustomName: () => { throw Object.assign(new Error('held'), { code: 'store_unread' }); }, writeSessionMeta: () => Promise.resolve(true), readSessionMeta: () => ({}), broadcastActiveSessions() { }, getSessionKey: () => key }, { webuiId: 'late', name: HAND }));
    const owes = [t._picks.over, [...(t._picks.start || [])].sort()]; Object.assign(t, begun(cid)); await quiet(async () => w.notify()); return { owes, saved: w.saved(key), name: w.nameOf(key), left: SP.owes(t) }; };
  const own = (cid) => ({ _begunId: cid }), older = (cid) => ({ _begunNot: { id: cid, is: 'older', why: 'before', groups: [] } }), KEEPS2 = { permission: 'plan', tools: { deny: ['Write'] } };
  const n3 = await late(ruleWith("word(p.permission) && startsOf(p).includes('permission')) out.permission", 'word(p.permission) && !Array.isArray(p.over)) out.permission', 'a name typed late ends it'), own), n1 = await late(null, own), n2 = await late(null, older);
  ok(same([n1.owes, SM.savedMode(n1.saved), n1.saved.tools, n1.name, n1.left], [[['name'], ['permission', 'tools']], 'plan', KEEPS2.tools, HAND, false]), '…RENAMED by hand before that, while the list of names takes nothing: its mode and its tools are saved with it all the same, beside the name typed', n1);
  ok(same(n2.saved, {}) && n2.name === HAND, '…and with an older conversation that came back in it, the name alone', n2);
  ok(same(n3.saved, { tools: { deny: ['Write'] } }) && n3.name === HAND && n3.left === false, 'RED, no mode beside a later name: the tools are saved, the mode is not and nothing owes it any more: its next start would take the default', n3);
  const handy = JSON.parse(J((await forked({ permission: 'plan', permissionByHand: 'plan' }, { info })).run.session._picks)), h1 = await late(null, own, handy), h2 = await late(ruleWith('if (out.permission) Object.assign(out, handMark(out.permission, p.permissionByHand));', '', 'the mark stays behind'), own, handy);
  ok(same(h1.owes, [['name'], ['permission']]) && SM.byHandOf(h1.saved) === 'plan' && h1.name === HAND && h1.left === false, '…a mode its source was picked by hand goes along with its mark, beside that name too (row B-4492)', h1);
  ok(SM.savedMode(h2.saved) === 'plan' && SM.byHandOf(h2.saved) === '', 'RED, the mark left behind: the mode is saved, and its next start takes the arguments again', h2.saved);
  const LINE = (WCSRC.match(/^ *(\.\.\.\(data\._branch \? \{ branch: .*?\} : \{\}\)),   \/\/ row B-a545/m) || [])[1] || '', CLC = require(path.join(REPO, 'src/claude-lock-capture.js')), tell = (line) => new Function('data', 'session', 'neverTold', `return ({ ${line} }).branch;`), told = tell(LINE), EVERY = tell(LINE.replace(' && neverTold(session)', ''));
  const u = (o, b = {}, by = told) => (by({ _branch: { runs: 'plan', from: 'kept', keeps: null, ...b } }, { mode: 'terminal', backend: 'claude', host: 'h1', ...o }, CLC.neverTold) || {}).unkept === true;
  ok(same([u({}), u({}, { from: 'today', keeps: { deny: ['Write'] } }), u({ host: null }), u({ mode: 'chat' }), u({ backend: 'codex' }), u({}, { from: 'today' }), u({}, { from: 'same' })], [true, true, false, false, false, false, false]), 'on a PAIRED machine that nobody asks, nobody can tell whose conversation a Claude terminal shows, so nothing it took is saved: its page is told, and only where something was taken', LINE.slice(0, 60));
  ok(u({ _idThere: 'waiting' }) === false && ['not-held', 'no-procfs', 'agent-older'].every((w) => u({ _idThere: w })), '…and not where that machine is being asked (row B-8656): what it took is saved once the answer is here. Where it cannot tell, its page is told as before');
  ok(LINE.includes(' && neverTold(session)') && u({ host: null }, {}, EVERY) === true, 'RED, said of every fork that took something: this computer\'s terminal, where it IS saved, is told that it is not', LINE.length);
  const oc = async (saved, mode, today = 'build', sessions = []) => { OPS.provide({ userState: () => ({ sessionConfigs: { 'opencode:src': saved } }) }); const v = await START.branchOf({ backend: 'opencode', resumeId: 'src', cwd: CWD, mode, permissionMode: today }, { activeSessions: new Map(sessions.map((s, i) => ['s' + i, s])), adapter: W.registry.get('opencode'), harness: H.get('opencode') }); return v.ok ? `${v.mode}|${v.runs}` : v.code === 'run_unread' ? `${v.code} ${v.message}` : v.code; };
  const o = [await oc({ permission: 'plan' }, 'chat'), await oc({ permission: 'plan' }, 'terminal'), await oc({ permission: 'build' }, 'terminal'), await oc({}, 'terminal'), await oc({ permission: 'plan' }, 'terminal', 'plan'), await oc({}, 'terminal', 'plan'), await oc({ permission: 'mine' }, 'terminal', 'plan'), await oc({ permission: 'build' }, 'terminal', 'plan'), await oc({}, 'terminal', 'plan', [{ _metaUnread: { sock: 'cw-1-1' } }])];
  ok(same(o, ['plan|plan', 'fork_mode_not_taken', 'build|', 'build|', 'fork_mode_not_taken', 'plan|', 'fork_mode_not_taken', 'plan|', `run_unread ${START.NOT_JUDGED}`]), 'OPENCODE: a chat\'s fork takes «plan»; its terminal is started in no mode, so there a source that keeps any but the widest, or one nobody knows, is refused by name, whatever the default is, the last without a word of the settings, which were read; with one that keeps none it starts as today, and no mode is said', o);
  // a chat's copy: what it comes up in is the mode of its LAST MESSAGE, whatever was pressed since
  const copy = async (mod, saved, live) => { OPS.provide({ userState: () => ({ sessionConfigs: { 'opencode:src': saved } }) }); const v = await mod.branchOf({ backend: 'opencode', resumeId: 'src', cwd: CWD, mode: 'chat', permissionMode: '' }, { activeSessions: new Map(live ? [['s0', { backend: 'opencode', mode: 'chat', backendSessionId: 'src', _permissionMode: live }]] : []), adapter: W.registry.get('opencode'), harness: H.get('opencode') }); return `${v.mode || '∅'}|${v.keep}`; };
  const LAST = start('mode = m.mode || (', 'mode = (taken ? m.mode : today) || (', 'an equal one is left to the copy');
  const cp = [await copy(START, { permission: 'plan' }, 'plan'), await copy(START, { permission: 'plan' }, null), await copy(START, { permission: 'build' }, 'build'), await copy(START, {}, 'plan'), await copy(START, { permission: 'mine' }, 'mine'), await copy(START, {}, null), await copy(START, {}, 'build'), await copy(START, {}, 'mine')], cr = await copy(LAST, { permission: 'build' }, 'build');
  const ONLY = start("if (copied && !today && kept && !KEEPS.isWidest(kept, SP.permissionOrder)) m.from = 'kept';", '', 'a copy is named its mode once'), once = await copy(ONLY, {}, 'plan');
  ok(same(cp, ['plan|true', 'plan|true', 'build|true', 'plan|true', 'mine|true', '∅|false', 'build|false', 'mine|true']), 'OPENCODE, no default mode set (as it ships): «Plan» pressed after the last message ran in «build», then a fork: the source\'s mode is NAMED, whichever it is; it is saved where somebody picked it, and where it is narrower than the program\'s widest', cp);
  ok(once === 'plan|false', 'RED, named for that one start alone: the copy of a source that runs in «plan» unpicked ends before its first message, and comes back in the mode of the last one', once);
  ok(/^∅/.test(cr), 'RED, the program\'s widest left to the copy: a conversation picked at «build» whose last message ran in «plan» is forked into «plan», with nobody told', cr);
  const PAIR = start("kept !== '' && !KEEPS.isWidest(kept, SP.permissionOrder)", "m.from !== 'today' && !KEEPS.isWidest(m.mode, SP.permissionOrder)", 'judged by the pair');
  OPS.provide({ userState: () => ({ sessionConfigs: { 'opencode:src': { permission: 'mine' } } }) }); const r = await PAIR.branchOf({ backend: 'opencode', resumeId: 'src', cwd: CWD, mode: 'terminal', permissionMode: 'plan' }, { activeSessions: new Map(), adapter: W.registry.get('opencode'), harness: H.get('opencode') });
  ok(r.ok === true, 'RED, judged by the pair: under the narrowest default that terminal starts, in no mode at all', r);
}

say('— ⑬ THE WIRING');
{
  const steps = (src) => ["resume host inferred", "CW.verdict(cwd, { missing })", "require('./server/fork-start.js').branchOf({ ...data, cwd }", "store.forkSession(data.resumeId"].map((x) => [src.split(x).length - 1, src.indexOf(x)]), inOrder = (o) => o.every(([n]) => n >= 1) && o[2][0] === 1 && o.every(([, i], k) => k === 0 || i > o[k - 1][1]), order = steps(WCSRC);
  ok(inOrder(order), 'the create asks behind the checks of machine and folder (what the program\'s own setting is read from), and before a store makes its copy', order);
  const LATE = WCSRC.replace("require('./server/fork-start.js').branchOf({ ...data, cwd }", 'nobody({ ...data, cwd }') + "\nrequire('./server/fork-start.js').branchOf({ ...data, cwd }";
  ok(steps(LATE).every(([n]) => n >= 1) && !inOrder(steps(LATE)), 'RED, asked behind the store\'s copy: a refused fork leaves one behind');
  const line = (read('src/server/mounts-plugins-wiring.js').match(/^require\('\.\/conversation-ops\.js'\)\.provide\(\{ userState: .*$/m) || [''])[0], w = world(); let got = null;
  w.R.savePicks([{ key: 'claude:abc', config: { permission: 'acceptEdits' } }]); new Function('persistenceRouter', 'require', line)(w.R, () => ({ provide: (d) => { got = d; } })); OPS.provide(got || {});
  ok(!!got && same(OPS.savedWith('claude:abc'), { permission: 'acceptEdits' }) && OPS.savedWith('claude:none') === null, 'the hub\'s own line hands the reader the list as it stands now', line.slice(0, 80));
  const real = START.answer, asked = []; START.answer = (ws, data, on) => { asked.push([data.resumeId, typeof ws.send, on.activeSessions === w.active, !!on.adapterRegistry]); };
  try { await w.send({ type: 'fork-start', reqId: 'r1', backend: 'claude', resumeId: 'abc' }); } finally { START.answer = real; }
  ok(same(asked, [['abc', 'function', true, true]]) && read('src/ws-handler.js').includes("require('./server/fork-start.js').answer(ws, data, { activeSessions, adapterRegistry, hosts, accounts });"), 'the socket\'s `fork-start` asks the same reader over the hub\'s own sessions and accounts', asked);
  const sent = []; await START.answer({ send: (t) => sent.push(JSON.parse(t)) }, { reqId: 'r2', backend: 'codex', resumeId: 'abc', mode: 'terminal' }, { activeSessions: w.active, adapterRegistry: W.registry, hosts: null });
  ok(sent.length === 1 && sent[0].type === 'fork-start' && sent[0].reqId === 'r2' && sent[0].ok === false && sent[0].code === 'fork-not-here' && !!sent[0].i18n, 'a fork nothing can make is refused there in the create\'s own words', sent[0]);
}
report();
