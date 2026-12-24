#!/usr/bin/env node
// test-fork-keeps.mjs — A BRANCH STARTS WITH NO MORE LEAVE THAN ITS SOURCE KEEPS (row B-a545, 主开发 r16905 / r16912; lane bl-accounts).
// The rule (PURE src/fork-keeps.js), the hub's reader of what a source keeps (src/server/fork-start.js), and a fork's whole way over the one world of the stated picks (scripts/stated-picks-world.mjs): the
// REAL page's fork function, the REAL create, the parser, conversation-ops and the user-state store, all in this process; nothing is spawned. The instance's own defaults there are WIDE (bypassPermissions).
//   ① the rule over every pair of every forking program · ② the tools · ③ a fork of a source with a narrower mode, and its next Resume · ④ a wider source, the same mode · ⑤ nothing saved: running, ended ·
//   ⑥ no mode named as the default · ⑦ the «skip every question» flag of the instance · ⑧ the saved settings held unread · ⑨ tools switched off, Codex's sandbox · ⑩ model and effort · ⑪ a terminal ·
//   ⑫ the dialog · ⑬ the wiring.
//   RED beside the legs: the same scene over a copy of the product with that one step taken out.
// Run: node scripts/test-fork-keeps.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { REPO, J, tick, loadLifecycle } from './layout-dup-world.mjs';
import { quiet } from './live-run-world.mjs';
import { require, say, cry, read, M, W, CWD, flag, SP, OPS, WC_REL, PAGESRC, INST, NAME, same, CID, world } from './stated-picks-world.mjs';
import esbuild from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const { ok, report } = checker({ log: say, err: cry });
const FK_REL = 'src/fork-keeps.js', KEEPS = require(path.join(REPO, FK_REL)), FKSRC = read(FK_REL);
const FS_REL = 'src/server/fork-start.js', START = require(path.join(REPO, FS_REL));
const H = require(path.join(REPO, 'src/harnesses')), { capsOf } = require(path.join(REPO, 'src/backend-caps.js')), CXT = require(path.join(REPO, 'src/codex-permission-table.js'));
const SKIP = '--dangerously-' + 'skip-permissions';
const WCSRC = read(WC_REL), create = (from, to, why) => M.load(WC_REL, anchored(WCSRC, from, to, why), why.replace(/[^a-z]+/gi, '-').slice(0, 24));
const forking = H.list().map((h) => h.id).filter((id) => capsOf(id).fork || capsOf(id).forkBy);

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
  const oc = { order: H.get('opencode').spawn.permissionOrder, asks: H.get('opencode').spawn.strictestPermission };
  ok(same([KEEPS.branchMode({ ...oc, kept: 'mine', today: 'build' }), KEEPS.branchMode({ ...oc, kept: null, today: 'build' })], [{ mode: 'mine', from: 'kept' }, { mode: 'build', from: 'today' }]), 'a program that names no mode it asks in goes on in its source\'s, a mode of the person\'s own config too');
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
  ok(same(claude.keeps, { deny: ['Edit', 'Write'] }) && same(claude.tools.allow, ['Read']) && same([...claude.tools.deny].sort(), ['Edit', 'Glob', 'Write']), 'Claude: a tool switched off for the source is off in the fork, whatever its create lets through; one the source lets through without asking stays behind', claude);
  ok(same(T({ backend: 'claude', kept: { allow: ['WebFetch'] } }), { keeps: null, tools: null }) && same(T({ backend: 'claude' }), { keeps: null, tools: null }), 'a source with more tools than the default gives nothing: the fork takes the default');
  const cx = (rule) => [rule({ backend: 'codex', mode: 'default', kept: { sandbox: 'read-only', approval: 'untrusted' } }).keeps, rule({ backend: 'codex', mode: 'default', kept: { sandbox: 'danger-full-access', approval: 'untrusted' } }).keeps, rule({ backend: 'codex', mode: 'default', kept: { sandbox: 'danger-full-access', approval: 'never' } }).keeps];
  const ALL = M.load(FK_REL, anchored(FKSRC, 'codexPickWithin(mode, { [k]: p[k] })', 'true', 'every pick comes along'), 'every-pick');
  ok(same(cx(KEEPS.branchTools), [{ sandbox: 'read-only', approval: 'untrusted' }, { approval: 'untrusted' }, null]), 'Codex: a sandbox and an approval come along where each keeps within the mode the fork starts in; the wider one stays behind', cx(KEEPS.branchTools));
  ok(same(cx(ALL.branchTools)[1], { sandbox: 'danger-full-access', approval: 'untrusted' }), 'RED, every pick comes along: the source\'s wider sandbox is the fork\'s', cx(ALL.branchTools));
}

// ── a fork's whole way: the page's own function, the create, the program's first record, the notify at which the picks land ────────────
const REAL = ['./fork-dialog.js', './fork-groups.js'], installReal = await loadLifecycle(PAGESRC, { real: REAL });
const PARTS = ['forkSession', 'forkFromMessage', '_openForkDialog', '_defaultForkName', '_doForkSession', '_openStartNow'];
const pageOf = (w, inst = INST, install = installReal) => { const P = w.page(); class L { } install(L); for (const k of PARTS) P.app[k] = L.prototype[k].bind(P.app); P.app._getBackendSessionDefaults = () => ({ ...inst }); OPS.provide({ userState: () => w.state() }); return P; };
const srcInfo = (id, o = {}) => ({ backend: 'claude', backendSessionId: id, sessionId: id, cwd: CWD, name: NAME, webuiMode: 'chat', ...o });
/** `kept` = what is saved with the source, `live` = it runs now, `inst` = the instance's defaults, `ask` = laid over the page's frame, `hub` = the world's own parts → what the fork was started with, and what is saved with each of the two */
const forked = async (kept, { live = null, inst = INST, ask = {}, info = {}, hub = {}, install, held = false } = {}) => {
  const w = world(hub), SRC = CID(), OWN = CID(), backend = info.backend || 'claude', key = `${backend}:${SRC}`;
  if (kept) w.R.savePicks([{ key, config: kept }]);
  if (live) w.live('src-run', backend, { backendSessionId: SRC, ...(backend === 'claude' ? { claudeSessionId: SRC } : {}), ...live });
  const P = pageOf(w, inst, install); await quiet(() => P.app._doForkSession(srcInfo(SRC, info), 'go on'));
  if (held) OPS.provide({ userState: () => { throw Object.assign(new Error('held'), { code: 'store_unread' }); } });
  const frame = { ...P.creates[0], ...ask }, sent = [], before = new Set(w.active.keys());
  const sp = await quiet(() => w.H.handle({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, JSON.parse(J(frame))));
  const [id, session] = [...w.active.entries()].find(([k]) => !before.has(k)) || [], run = { id, session, sp, errs: sent.filter((m) => m.type === 'error').map((m) => m.message) };
  if (!session) return { frame, started: false, code: (sent.find((m) => m.type === 'error') || {}).code, said: run.errs.join(' | '), src: w.saved(key) };
  const out = { w, run, frame, started: true, created: sent.find((m) => m.type === 'created') || {}, permission: backend === 'codex' ? sp.env.CODEX_WEBUI_PERMISSION_MODE || null : flag(run, '--permission-mode'), model: flag(run, '--model'), effort: flag(run, '--effort'), deny: flag(run, '--disallowedTools'), allow: flag(run, '--allowedTools'), args: sp.args };
  await quiet(async () => w.notify()); out.waiting = w.saved(key);
  if (backend === 'claude' && session.mode === 'chat') { const cli = w.cli(run); await cli.feed(w.init(OWN, { permissionMode: out.permission || 'default' })); await quiet(async () => w.notify()); out.own = w.saved('claude:' + OWN); out.c = { run, cid: OWN, key: 'claude:' + OWN, cli }; }
  out.src = w.saved(key);
  return out;
};
const seen = (f) => (f.started ? { permission: f.permission, own: f.own, src: f.src, deny: f.deny, allow: f.allow } : { code: f.code, said: f.said });

say('— ③ A SOURCE THAT KEEPS A NARROWER MODE than the instance\'s default');
{
  const f = await forked({ permission: 'plan' }), FREE = create('if (data.fork && data.resumeId) {\n            const b = await', 'if (false) {\n            const b = await', 'the create holds no fork'), r = await forked({ permission: 'plan' }, { hub: { create: FREE } });
  ok(f.started === true && f.frame.permissionMode === 'bypassPermissions' && f.permission === 'plan', 'the page sends the instance\'s default, and the HUB starts the fork in its source\'s mode', seen(f));
  ok(r.permission === 'bypassPermissions', 'RED, a create that does not ask: the fork of a «plan» conversation runs with every question skipped', seen(r));
  ok(same(f.waiting, { permission: 'plan' }) && same(f.src, { permission: 'plan' }) && f.own.permission === 'plan', 'that mode is saved with the fork once it has an id of its own; the source\'s settings are not touched, while it waits either', { waiting: f.waiting, src: f.src, own: f.own });
  ok(same(f.created.branch, { mode: 'plan', from: 'kept', keeps: null }), 'the page is told what it started in and why', f.created.branch);
  const back = await f.w.resumed(f.c), LOST = create('...(b.keep ? { spawnOriginHint:', '...(false && b.keep ? { spawnOriginHint:', 'the kept mode is nobodys pick'), l = await forked({ permission: 'plan' }, { hub: { create: LOST } }), lback = await l.w.resumed(l.c);
  ok(back.page.permission === 'plan' && back.hub.permission === 'plan', 'its NEXT start keeps it, by the page\'s Resume and by the hub\'s own', back);
  ok(lback.page.permission === 'bypassPermissions', 'RED, not saved with the fork: the next Resume runs on the default', lback);
}

say('— ④ A WIDER SOURCE GIVES NOTHING AWAY');
{
  const narrow = { ...INST, permission: 'plan' }, f = await forked({ permission: 'bypassPermissions' }, { inst: narrow }), s = await forked({ permission: 'plan' }, { inst: narrow });
  ok(f.permission === 'plan' && !('permission' in f.own) && f.created.branch.from === 'today', 'the default is the narrower one: it stands, and a default is not saved', seen(f));
  ok(s.permission === 'plan' && s.own.permission === 'plan' && s.created.branch.from === 'same', 'both name one mode: it is the fork\'s, and stays saved with it as it was with its source', seen(s));
}

say('— ⑤ NOTHING SAVED WITH THE SOURCE');
{
  const f = await forked(null, { live: { _permissionMode: 'plan' } }), e = await forked(null), u = await forked(null, { live: { _permissionMode: 'plan', _metaUnread: true } });
  ok(f.permission === 'plan' && f.own.permission === 'plan', 'it RUNS NOW in a narrower mode: that one counts as kept', seen(f));
  ok(e.permission === 'bypassPermissions' && !('permission' in e.own), '…it has ended: the default, as its own Resume takes', seen(e));
  ok(u.permission === 'default' && u.created.branch.from === 'asks', '…it runs, and the hub could not read its record: nobody knows its mode, so the fork asks', seen(u));
}

say('— ⑥ NO MODE IS NAMED AS THE DEFAULT: the program\'s own setting is read');
{
  const none = { ...INST, permission: '' }, file = path.join(os.homedir(), '.claude', 'settings.json');
  fs.writeFileSync(file, J({ permissions: { defaultMode: 'acceptEdits' } }));
  const f = await forked({ permission: 'plan' }, { inst: none }), g = await forked({ permission: 'bypassPermissions' }, { inst: none });
  ok(f.permission === 'plan' && g.permission === null && g.started === true, 'Claude\'s own setting is «acceptEdits»: a source that keeps «plan» gives it, one that keeps a wider mode leaves the start unnamed', { f: seen(f), g: seen(g) });
  fs.rmSync(file, { force: true });
  const at = async (saved, ask) => { OPS.provide({ userState: () => ({ sessionConfigs: { 'claude:src': saved } }) }); const v = await START.branchOf({ backend: 'claude', resumeId: 'src', cwd: CWD, mode: 'chat', ...ask }, { activeSessions: new Map(), adapter: W.registry.get('claude'), harness: H.get('claude') }); return `${v.mode} ${v.from}`; };
  const far = [await at({ permission: 'auto' }, { hostId: 'h1' }), await at({ permission: 'plan' }, { hostId: 'h1' }), await at({ permission: 'auto' }, { extraArgs: '--settings /x.json' })];
  ok(same(far, ['default asks', 'plan kept', 'default asks']), 'on another machine, or with settings handed over in the start\'s own arguments, nobody here can read it: the narrower of the source\'s mode and the mode the program asks in', far);
}

say('— ⑦ THE INSTANCE\'S «skip every question» FLAG goes before any mode');
{
  const inst = { ...INST, permission: '', extraArgs: `${SKIP} --add-dir /x` }, f = await forked({ permission: 'plan' }, { inst }), e = await forked(null, { inst });
  const LEFT = create('...(b.extraArgs ? { extraArgs: b.extraArgs } : {})', '...{}', 'the flag stays'), r = await forked({ permission: 'plan' }, { inst, hub: { create: LEFT } });
  ok(f.permission === 'plan' && !f.args.includes(SKIP) && flag(f.run, '--add-dir') === '/x', 'a source that keeps «plan»: the fork is started without the flag, and with the other arguments as they were', { permission: f.permission, skip: f.args.includes(SKIP), dir: flag(f.run, '--add-dir') });
  ok(r.args.includes(SKIP), 'RED, the arguments as they came: the flag lies over the narrower mode');
  ok(e.args.includes(SKIP), 'a source that keeps nothing: the arguments stand, as today');
  // …and a RUNNING source that was started with that flag: the hub notes the mode it lays, so its fork is held to that one and to no narrower one
  const DEAF = create('adapter.modeOfArgs?.(extraArgs).mode || data.permissionMode || null,', 'data.permissionMode || null,', 'the flags mode is not noted'), term = { info: { webuiMode: 'terminal' }, inst };
  const again = async (hub) => { const first = await forked(null, { ...term, hub }), noted = first.run.session._permissionMode, f2 = await forked(null, { ...term, live: { mode: 'terminal', _permissionMode: noted } }); return { noted, skip: f2.args.includes(SKIP), from: f2.created.branch.from }; };
  const a = await again(), b = await again({ create: DEAF });
  ok(same(a, { noted: 'bypassPermissions', skip: true, from: 'same' }), 'a TERMINAL that runs with that flag, nothing saved: its fork runs as it does', a);
  ok(b.noted === null && b.skip === false, 'RED, the mode of the flag is not noted: the fork of a terminal that never asks is taken for one of the program\'s own setting, and asks', b);
}

say('— ⑧ THE SAVED SETTINGS CANNOT BE READ NOW');
{
  const f = await forked({ permission: 'plan' }, { held: true });
  ok(f.started === false && f.code === 'store_unread' && f.said === START.UNREAD, 'nobody knows what the source keeps: the fork is refused by name, and nothing is started', seen(f));
}

say('— ⑨ TOOLS SWITCHED OFF, AND CODEX\'S SANDBOX');
{
  const f = await forked({ tools: { allow: ['WebFetch'], deny: ['Write'] } }), l = await forked(null, { live: { _permissionMode: 'plan', _toolPick: { allow: [], deny: ['Edit'] } } });
  ok(f.deny === 'Write' && f.allow === null && same(f.own, { tools: { deny: ['Write'] } }), 'a tool switched off for the source is off in the fork and saved so; one it lets through without asking is not', seen(f));
  ok(l.deny === 'Edit' && same(l.own, { permission: 'plan', tools: { deny: ['Edit'] } }), '…with nothing saved, those of the running program', seen(l));
  const cx = { info: { backend: 'codex' }, inst: { ...INST, permission: 'yolo' } }, c = await forked({ permission: 'read-only' }, cx), d = await forked({ tools: { sandbox: 'read-only' } }, cx);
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
}

say('— ⑪ A TERMINAL');
{
  const info = { webuiMode: 'terminal' }, f = await forked({ permission: 'plan' }, { info }), s = f.run.session, term = { mode: 'terminal', _picks: s._picks };
  ok(f.permission === 'plan' && s.mode === 'terminal' && same(f.created.branch, { mode: 'plan', from: 'kept', keeps: null }), 'a Claude TERMINAL\'s fork starts in its source\'s narrower mode, and its page is told', { permission: f.permission, branch: f.created.branch });
  ok(same(SP.landingOf(term, 'all').config, { permission: 'plan' }) && same(SP.landingOf(term, 'name').config, {}), '…it is saved with the fork where its conversation is known to be its own, and nowhere else', s._picks);
  ok(same(SP.landingOf({ mode: 'terminal', _picks: { permission: 'plan', over: ['permission'] } }, 'all').config, {}), '…a mode of a terminal that is no fork\'s is saved no more than before');
  const oc = async (saved, mode, today = 'build') => { OPS.provide({ userState: () => ({ sessionConfigs: { 'opencode:src': saved } }) }); const v = await START.branchOf({ backend: 'opencode', resumeId: 'src', cwd: CWD, mode, permissionMode: today }, { activeSessions: new Map(), adapter: W.registry.get('opencode'), harness: H.get('opencode') }); return v.ok ? `${v.mode}|${v.runs}` : v.code; };
  const o = [await oc({ permission: 'plan' }, 'chat'), await oc({ permission: 'plan' }, 'terminal'), await oc({ permission: 'build' }, 'terminal'), await oc({}, 'terminal'), await oc({ permission: 'plan' }, 'terminal', 'plan')];
  ok(same(o, ['plan|plan', 'fork_mode_not_taken', 'build|', 'build|', 'plan|']), 'OPENCODE: a chat\'s fork takes «plan»; its terminal is started in no mode, so there a narrower one is refused by name, and no mode is said', o);
}

say('— ⑫ THE DIALOG says it, and is judged before it closes');
{
  const LIB = path.join(REPO, 'src/lib'), STUB = { './i18n.js': 'export const t = (k, p = {}) => String(k).replace(/\\{(\\w+)\\}/g, (m, x) => (x in p ? String(p[x]) : m));', './stopped-why.js': 'export const i18nParams = (i) => (i && i.params) || {};',
    './utils.js': 'export const showToast = (...a) => { (globalThis.__toasts ||= []).push(a); }; export const stripCwdHostLabel = (c) => c;', './chat-enter-keys.js': "export const enterSubmits = (e) => e.key === 'Enter';" };
  const load = async (src, tag) => { const r = await esbuild.build({ stdin: { contents: src, resolveDir: LIB, sourcefile: 'fork-dialog.js', loader: 'js' }, bundle: true, write: false, format: 'esm', platform: 'neutral', logLevel: 'silent',
    plugins: [{ name: 'stubs', setup(b) { b.onResolve({ filter: /^\.\// }, (a) => (STUB[a.path] ? { path: a.path, namespace: 'stub' } : null)); b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: STUB[a.path], loader: 'js' })); } }] });
    const f = path.join(scratchDir('fork-dialog'), tag + '.mjs'); fs.writeFileSync(f, r.outputFiles[0].text); return import(pathToFileURL(f).href); };
  const DSRC = read('src/lib/fork-dialog.js'), D = await load(DSRC, 'real'), HASTY = await load(anchored(DSRC, '  const v = await askForkStart(app, info);\n  if (app._forkAsking', '  const v = { ok: true };\n  if (app._forkAsking', 'closes before it asks'), 'hasty');
  const cls = (...on) => { const s = new Set(on); return { contains: (c) => s.has(c), add: (c) => s.add(c), remove: (c) => s.delete(c), toggle: (c, want = !s.has(c)) => { if (want) s.add(c); else s.delete(c); return want; } }; };
  const mk = (...on) => ({ value: '', textContent: '', disabled: false, style: {}, classList: cls(...on), on: {}, kids: [], addEventListener(k, f) { this.on[k] = f; }, focus() { }, appendChild(x) { this.kids.push(x); return x; }, click() { if (!this.disabled) (this.onclick || this.on.click)?.({}); } });
  const scene = async (kept, { held = () => false, answer = true, mod = D, inst = INST } = {}) => {
    const w = world(), SRC = CID(), key = 'claude:' + SRC; if (kept) w.R.savePicks([{ key, config: kept }]);
    const E = { 'dialog-fork': mk('hidden'), 'fork-title': mk(), 'fork-first-message': mk(), 'btn-fork-send': mk(), 'fork-starts-in': mk('hidden'), 'fork-hint-general': mk(), 'fork-hint-at': mk() }, doc = globalThis.document, was = { g: doc.getElementById, c: doc.createElement };
    doc.getElementById = (id) => E[id] || null; doc.createElement = () => mk();
    const P = pageOf(w, inst), app = P.app, asks = [], opened = [];
    OPS.provide({ userState: () => { if (held()) throw Object.assign(new Error('held'), { code: 'store_unread' }); return w.state(); } });
    Object.assign(app, { _showDialog: (id) => E[id].classList.remove('hidden'), hideDialogs: () => E['dialog-fork'].classList.add('hidden') });
    const win = { content: mk() }; app.createSession = (a) => { opened.push(a); return win; };
    app.ws.request = (m, fn, o = {}) => { asks.push(m); if (answer) START.answer({ send: (t) => fn(JSON.parse(t)) }, JSON.parse(J(m)), { activeSessions: w.active, adapterRegistry: W.registry, hosts: null }); else setTimeout(() => o.onTimeout?.(), 0); return () => { }; };
    mod.wireForkDialog(app);
    const rest = () => tick(20), type = (s) => { E['fork-first-message'].value = s; E['fork-first-message'].on.input(); };
    return { E, app, asks, opened, win, rest, type, info: srcInfo(SRC), line: () => E['fork-starts-in'].textContent, shut: () => E['dialog-fork'].classList.contains('hidden'), red: () => E['fork-starts-in'].classList.contains('dialog-error'), end: () => { doc.getElementById = was.g; doc.createElement = was.c; } };
  };
  { const s = await scene({ permission: 'plan', tools: { deny: ['Write'] } }); s.app.forkFromMessage(s.info, 'm-1'); await s.rest();
    ok(D.forkStartWords({ mode: 'plan', from: 'kept', keeps: null }, 'claude') === 'Permission mode of the fork, taken from this conversation: Plan only — read and propose, change nothing.' && /taken from this conversation/.test(s.line()) && /tools switched off/.test(s.line()) && s.red() === false && same([s.asks[0].permissionMode, s.asks[0].mode, s.asks[0].resumeId], [INST.permission, 'chat', s.info.backendSessionId]), 'opened, it says the mode the fork will start in, by the hub\'s own answer to the create\'s words', { line: s.line(), ask: s.asks[0] });
    s.type('go on'); s.E['btn-fork-send'].click(); const waits = s.E['btn-fork-send'].disabled, open = s.shut(); await s.rest();
    ok(waits === true && open === false && s.shut() === true && s.opened.length === 1 && s.opened[0].initialMessage === 'go on' && s.opened[0].forkAtUuid === 'm-1' && !('permission' in s.opened[0]), '«Fork & Send»: asked first, then closed, then one create with what was typed', { waits, n: s.opened.length });
    s.opened[0].onCreateEnd('refused', {}); await s.rest(); const door = (s.win.content.kids[0] || { kids: [] }).kids[0]; door?.click(); await s.rest();
    ok(!!door && s.shut() === false && s.E['fork-first-message'].value === 'go on' && s.E['fork-title'].value === s.opened[0].forkTitle && s.app._pendingForkAt === 'm-1' && s.E['btn-fork-send'].disabled === false, 'refused later, by its folder or its account: that window\'s door opens the dialog again with the same title and words, from the same message', { door: !!door, text: s.E['fork-first-message'].value }); s.end(); }
  { let held = false; const run = async (mod) => { held = false; const s = await scene({ permission: 'plan' }, { held: () => held, mod }); s.app.forkSession(s.info); await s.rest(); s.type('a long first message'); held = true; s.E['btn-fork-send'].click(); await s.rest(); const x = { shut: s.shut(), n: s.opened.length, line: s.line(), red: s.red(), text: s.E['fork-first-message'].value, off: s.E['btn-fork-send'].disabled }; held = false; s.E['btn-fork-send'].click(); await s.rest(); s.end(); return { ...x, then: s.opened.length }; };
    const g = await run(D), r = await run(HASTY);
    ok(g.shut === false && g.n === 0 && g.line === START.UNREAD && g.red === true && g.text === 'a long first message' && g.off === false && g.then === 1, 'REFUSED: the dialog stays with the typed words and says why; pressed again once it can be, it forks', g);
    ok(r.shut === true && r.n === 1, 'RED, a dialog that closes before it asks: the typed words are gone with it', r); }
  { const s = await scene(null, { answer: false }); s.app.forkSession(s.info); await s.rest(); const quietly = s.line(); s.type('go on'); s.E['btn-fork-send'].click(); await s.rest();
    ok(quietly === '' && s.shut() === false && s.opened.length === 0 && /did not answer/.test(s.line()) && s.E['btn-fork-send'].disabled === false, 'the hub does not answer: nothing is started, and the words stay', { line: s.line() }); s.end(); }
  { const s = await scene({ permission: 'plan' }); s.app.forkSession(s.info); await s.rest(); s.type('go on'); s.E['btn-fork-send'].click(); s.app.hideDialogs(); await s.rest();
    ok(s.opened.length === 0, 'closed while the hub is asked: nobody asks for that fork any more', { n: s.opened.length }); s.end(); }
  const wrote = [], T = { terminal: { write: (x) => wrote.push(x) } }; globalThis.__toasts = [];
  D.sayForkInTerminal(T, { mode: 'plan', from: 'kept', keeps: null }, 'claude', 'F'); D.sayForkInTerminal(T, { mode: 'auto', from: 'today', keeps: null }, 'claude', 'F'); D.sayForkInTerminal(T, { mode: '', from: 'today', keeps: null }, 'opencode', 'F'); D.sayForkInTerminal(T, undefined, 'claude', 'F');
  ok(wrote.length === 2 && /Plan only/.test(wrote[0]) && globalThis.__toasts.length === 1, 'a TERMINAL\'s fork has no dialog: its window says the mode, and a toast too where it is the source\'s; one that names none says nothing', { n: wrote.length, toasts: globalThis.__toasts.length });
}

say('— ⑬ THE WIRING');
{
  const line = (read('src/server/mounts-plugins-wiring.js').match(/^require\('\.\/conversation-ops\.js'\)\.provide\(\{ userState: .*$/m) || [''])[0], w = world(); let got = null;
  w.R.savePicks([{ key: 'claude:abc', config: { permission: 'plan' } }]); new Function('persistenceRouter', 'require', line)(w.R, () => ({ provide: (d) => { got = d; } })); OPS.provide(got || {});
  ok(!!got && same(OPS.savedWith('claude:abc'), { permission: 'plan' }) && OPS.savedWith('claude:none') === null, 'the hub\'s own line hands the reader the list as it stands now', line.slice(0, 80));
  const real = START.answer, asked = []; START.answer = (ws, data, on) => { asked.push([data.resumeId, typeof ws.send, on.activeSessions === w.active, !!on.adapterRegistry]); };
  try { await w.send({ type: 'fork-start', reqId: 'r1', backend: 'claude', resumeId: 'abc' }); } finally { START.answer = real; }
  ok(same(asked, [['abc', 'function', true, true]]), 'the socket\'s `fork-start` asks the same reader over the hub\'s own sessions', asked);
  const sent = []; await START.answer({ send: (t) => sent.push(JSON.parse(t)) }, { reqId: 'r2', backend: 'codex', resumeId: 'abc', mode: 'terminal' }, { activeSessions: w.active, adapterRegistry: W.registry, hosts: null });
  ok(sent.length === 1 && sent[0].type === 'fork-start' && sent[0].reqId === 'r2' && sent[0].ok === false && sent[0].code === 'fork-not-here' && !!sent[0].i18n, 'a fork nothing can make is refused there in the create\'s own words', sent[0]);
}
report();
