#!/usr/bin/env node
// test-saved-follows.mjs — WHAT A PERSON SAVED WITH A CONVERSATION GOES ON WITH IT WHEN ITS ID CHANGES (row B-ea64, lane lg-providers).
// ① the rule (src/stated-picks.js savedInto) and its two tables, every key of the conversation list a row; ② the hub's own road: a resume whose first
// line names another id, through the real page, create, parser, id-change hook, conversation-ops and the real store on disk, and back by both roads of a
// resume; ③ who gets less or nothing: a copy whose original still runs, a fork that was asked for, another window's conversation; ④ a list that takes
// nothing then, and what may happen before it does; ⑤ the next conversation of a terminal and its pin, and the account of the one it left. RED beside each: the same scene over a copy of the product without that one step.
// The rig is the stated picks' own (scripts/stated-picks-world.mjs): everything in this process, nothing spawned.
// Run: node scripts/test-saved-follows.mjs
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { REPO, J, tick } from './layout-dup-world.mjs';
import { quiet, until } from './live-run-world.mjs';
import { require, say, cry, read, M, CWD, SP, OPS_REL, INST, PICK, NAME, OPS, same, CID, store, world, startOf, flag, BR, ruleWith } from './stated-picks-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
const { ok, report } = checker({ log: say, err: cry });
const UO = require(path.join(REPO, 'src/user-state-ops.js')), CF = require(path.join(REPO, 'src/copied-from.js')), RC = require(path.join(REPO, 'src/resume-continuity.js')), SS = require(path.join(REPO, 'src/session-schema.js'));
const TGW_REL = 'src/server/task-groups-wiring.js', TGW = require(path.join(REPO, TGW_REL));
const TOOLS = { deny: ['WebFetch'] }, FULL = { ...PICK, account: 'sub-a1', tools: TOOLS, autoResume: false, groupManager: true };
const { groupManager: _power, ...HOW } = FULL;   // how it runs: all of them but the power
const { account: _acct, ...RUN } = FULL, { groupManager: _power2, ...WAY } = RUN;   // …as the hub's scenes have them: no account to look for on this computer
const A = CID(), B = CID(), C = CID(), key = (id) => `claude:${id}`;
const listOf = (over = {}) => ({ stateVersion: 2, starredSessions: [key(C), key(A)], archivedSessions: [], archivedFolders: [], customNames: { [key(A)]: NAME }, sessionModes: { [key(A)]: 'chat' }, sessionConfigs: { [key(A)]: { ...FULL }, [key(C)]: { model: 'haiku' } }, sessionGroups: { one: [key(C), key(A)], two: [key(C)] }, groupFolders: {}, ...over });

say('— ① THE RULE: every key of the conversation list says what becomes of it');
{
  ok(same(Object.keys(SP.SAVED_GOES).sort(), [...UO.KEYS].sort()) && Object.values(SP.SAVED_GOES).every((x) => ['copied', 'moved', 'stays'].includes(x)), 'every key the conversation list holds is a row of the table (a new key says there what becomes of it at a change of the id)', { table: Object.keys(SP.SAVED_GOES), list: UO.KEYS });
  const fields = new Set(Object.values(SS.SESSION_FIELDS).map((r) => r.config && r.config.key).filter(Boolean));
  ok(same([...SP.SAVED_POWERS, ...Object.keys(SP.SAVED_BESIDE)].sort(), Object.keys(SS.SESSION_CONFIG_ONLY).sort()) && Object.values(SP.SAVED_BESIDE).every((k) => fields.has(k)), '…and the settings no running conversation has a field of (the session table names them) are judged here: each is a power of one conversation, and is moved, or a word about the setting it stands beside, and goes with that one. A new one that is neither is a red here', { powers: SP.SAVED_POWERS, beside: SP.SAVED_BESIDE, table: Object.keys(SS.SESSION_CONFIG_ONLY) });
  // …and does it: each row alone, over a list of its own kind
  const kinds = { ...Object.fromEntries(UO.SET_KEYS.map((k) => [k, [key(C), key(A)]])), ...Object.fromEntries(UO.VALUE_KEYS.map((k) => [k, { [key(A)]: 'x', [key(C)]: 'y' }])), ...Object.fromEntries(UO.MEMBER_KEYS.map((k) => [k, { g: [key(C), key(A)] }])), ...Object.fromEntries(UO.FIELD_KEYS.map((k) => [k, { [key(A)]: { model: 'opus' }, [key(C)]: { model: 'haiku' } }])) };
  const does = (rule, k) => { const r = rule.savedInto({ [k]: kinds[k] }, key(A), key(B)); if (!r) return 'stays'; const t = J(r.state[k]); return !t.includes(key(B)) || !t.includes(key(C)) || Object.values(r.n).reduce((a, x) => a + x, 0) !== 1 ? `wrong: ${t} ${J(r.n)}` : t.includes(key(A)) ? 'copied' : 'moved'; };
  const done = Object.fromEntries(UO.KEYS.map((k) => [k, does(SP, k)]));
  ok(UO.KEYS.every((k) => done[k] === SP.SAVED_GOES[k]), 'every row does what it says: copied, both have it; moved, the new one alone; stays, nothing is written; another conversation\'s is there as before', done);
  const turned = [['archivedSessions: \'stays\'', 'archivedSessions: \'moved\'', 'archivedSessions', 'moved'], ['customNames: \'copied\'', 'customNames: \'moved\'', 'customNames', 'moved'], ['sessionGroups: \'moved\'', 'sessionGroups: \'copied\'', 'sessionGroups', 'copied'], ['starredSessions: \'moved\'', 'starredSessions: \'stays\'', 'starredSessions', 'stays']]
    .map(([from, to, k, want]) => [k, want, does(ruleWith(from, to, `the table says ${want} of ${k}`), k)]);
  ok(turned.every(([, want, got]) => want === got), 'the table is what the carry goes by: a copy of the rule with another word in one row does that word', turned);
  const st = listOf(), was = J(st), r = SP.savedInto(st, key(A), key(B), { pays: 'sub-a1' }), s = { ...st, ...(r || {}).state };
  ok(!!r && same(s.sessionConfigs[key(B)], FULL) && s.customNames[key(B)] === NAME && s.sessionModes[key(B)] === 'chat', 'copied: how it runs (its permission mode, its model, its effort, its account, its tools, a switch set to off), its name, its view', s);
  ok(same(s.sessionConfigs[key(A)], HOW) && s.customNames[key(A)] === NAME && same(s.sessionConfigs[key(C)], { model: 'haiku' }), '…the old one keeps them too, and comes back as it was saved; the power is the new one\'s alone; no other conversation is touched', s.sessionConfigs);
  ok(same(s.starredSessions, [key(C), key(B)]) && same(s.sessionGroups, { one: [key(C), key(B)], two: [key(C)] }) && same(s.archivedSessions, []), 'moved, each in its place: its star, and its place in the groups of the sidebar', s);
  ok(J(st) === was && same(r.n, { settings: Object.keys(FULL).length, name: 1, view: 1, star: 1, groups: 1 }), '…the list it was handed is not changed; what went is counted', r.n);
  const own = SP.savedInto(listOf({ customNames: { [key(A)]: NAME, [key(B)]: 'Its own' }, sessionConfigs: { [key(A)]: { ...FULL }, [key(B)]: { permission: 'acceptEdits' } } }), key(A), key(B)).state;
  ok(own.sessionConfigs[key(B)].permission === 'acceptEdits' && own.sessionConfigs[key(B)].model === PICK.model && !own.customNames, 'empty fields alone: what was saved with the new one itself stands', own.sessionConfigs[key(B)]);
  // A MODE PICKED BY HAND AND THE MARK THAT SAYS SO (rows B-4492, B-ea64; 主开发 r17336): together, or not at all. [saved with the old one, with the new one, with the new one then]
  const HAND = { permission: 'plan', permissionByHand: 'plan' }, AUTO = { permission: 'auto', permissionByHand: 'auto' }, PAIRS = [
    [HAND, null, HAND], [{ ...HAND, effort: 'low' }, { permission: 'auto' }, { permission: 'auto', effort: 'low' }], [{ ...HAND, effort: 'low' }, { permission: 'plan' }, { permission: 'plan', effort: 'low' }], [{ ...HAND, effort: 'low' }, AUTO, { ...AUTO, effort: 'low' }],
    [{ permission: 'default', permissionByHand: 'plan' }, null, { permission: 'default' }], [{ permission: 'default' }, { permissionByHand: 'default' }, { permission: 'default' }], [HAND, { permissionByHand: 'auto', model: 'opus' }, { model: 'opus', ...HAND }], [{ permissionByHand: 'plan' }, null, null]];
  const paired = (rule, o = {}) => PAIRS.filter(([was, has, want]) => { const r = rule.savedInto({ sessionConfigs: { [key(A)]: was, ...(has ? { [key(B)]: has } : {}) } }, key(A), key(B), o); return !same(r ? r.state.sessionConfigs[key(B)] : null, want); }).map(([was, has]) => `${J(was)} onto ${J(has)}`);
  const EACH = ruleWith(' || Object.hasOwn(SAVED_BESIDE, k)) continue;', ') continue;', 'the mark goes by itself'), ALONE = ruleWith("const SAVED_BESIDE = Object.freeze({ permissionByHand: 'permission' });", 'const SAVED_BESIDE = Object.freeze({});', 'the table does not name the mark');
  ok(same(paired(SP), []) && same(paired(SP, { settingsOnly: true }), []), 'a mode picked by hand goes with its mark, beside a living original too; where the new id has a mode of its own, neither goes and its own mark stays; a mark that does not name the mode beside it is not carried, nor one that stands alone, and one that stood alone with the new id says nothing of the mode that comes', [paired(SP), paired(SP, { settingsOnly: true })]);
  ok(paired(EACH).some((x) => x.endsWith('onto {"permission":"auto"}')) && paired(ALONE).length >= paired(EACH).length && same(SP.savedInto({ sessionConfigs: { [key(A)]: HAND } }, key(A), key(B)).n.settings, 1), 'RED twice, carried like any other setting: the mark of the old one\'s mode arrives beside another mode (and it is counted as no setting of its own)', { each: paired(EACH), alone: paired(ALONE) });
  const other = ['sub-b2', 'subscription', null].map((pays) => SP.savedInto(listOf(), key(A), key(B), { pays })), OWN = listOf({ sessionConfigs: { [key(A)]: { account: 'subscription' } } });
  ok(other.every((x) => same(x.state.sessionConfigs[key(B)], RUN) && same(x.state.sessionConfigs[key(A)], HOW) && !('account' in x.config)) && same(SP.savedInto(OWN, key(A), key(B), { settingsOnly: true, pays: 'subscription' }).config, { account: 'subscription' }) && SP.savedInto(OWN, key(A), key(B), { settingsOnly: true, pays: 'sub-a1' }) === null,
    'WHO PAYS goes along only where the run was started on that very account (a machine\'s own login too): another one, or one not known, stays with the old id, and the rest goes', other.map((x) => x.config));
  const run = SP.savedInto(listOf(), key(A), key(B), { settingsOnly: true, pays: 'sub-a1' });
  ok(!!run && same(Object.keys(run.state), ['sessionConfigs']) && same(run.state.sessionConfigs[key(B)], HOW) && same(run.state.sessionConfigs[key(A)], FULL), 'the settings alone: how it runs and nothing else, and nothing leaves the old one', run && run.state);
  const bare = { ...listOf({ starredSessions: [A], customNames: { [A]: NAME }, sessionConfigs: { [A]: { groupManager: true } }, sessionGroups: {} }) }, b = SP.savedInto(bare, key(A), key(B)).state;
  ok(same(b.starredSessions, [key(B)]) && b.customNames[key(B)] === NAME && same(b.sessionConfigs, { [key(B)]: { groupManager: true } }), 'an old list, keyed by the bare id: read the same way, and settings left with nothing are taken away', b);
  ok([SP.savedInto(listOf(), key(C), key(C)), SP.savedInto(listOf(), key(B), key(CID())), SP.savedInto(null, key(A), key(B)), SP.savedInto(listOf(), 'claude:', key(B)), SP.savedInto(listOf(), key(A), '')].every((x) => x === null), 'nothing to carry, or no id to carry it to: no write', null);
  const note = { id: A, permission: 'plan', effort: 'low', account: 'sub-a1' }, blank = { id: '', permission: '', effort: '', account: '' };
  ok(same(RC.savedMoved(note, A, B, HOW), { ...note, id: B }) && same(RC.savedMoved({ ...blank, id: B, effort: 'max' }, A, B, { permission: 'plan' }), { ...blank, id: B, effort: 'max', permission: 'plan' }) && RC.savedMoved(null, A, B, HOW) === null, 'what a restart compares with goes on too: the run\'s note is the new id\'s, and what the hub carried is no pick since the run began; not known stays not known', null);
  ok(same(RC.savedMoved(note, A, B, { permission: 'plan' }), { ...note, id: B, account: '' }), '…who pays is noted as what was carried of it: none carried, none noted, and the run goes on on its own', RC.savedMoved(note, A, B, {}));
  ok(same([RC.savedMoved({ ...blank }, A, B, HOW), RC.savedMoved({ ...note, id: C }, A, B, HOW)], [{ ...blank, id: B }, { ...blank, id: B }]), '…a note that is neither id\'s says «nothing saved»: a new conversation\'s, before anything was saved with it, so what was saved during the run is the person\'s word for its next start', RC.savedMoved({ ...blank }, A, B, HOW));
}

/** ONE HUB with the id-change hook as the hub installs it. `list` = the conversation list on disk at its start; `follow` = the wiring (a changed copy), `ops` = a changed conversation-ops, `create` = a changed create, `deaf` = the hook hands no road for what was saved, `settings` = the instance's own (the settings' readers) */
const hub = ({ list = listOf({ sessionConfigs: { [key(A)]: { ...RUN }, [key(C)]: { model: 'haiku' } } }), follow = TGW, ops, create, rule = null, deaf = false, settings = null } = {}) => {
  const dir = scratchDir('saved-follows'); fs.writeFileSync(path.join(dir, 'user-state.json'), J(list));
  const w = world({ dir, ...(ops ? { ops } : {}), ...(create ? { create } : {}), rule, held: settings }), lines = []; w.held = false; w.save = (rows) => (w.held ? null : w.R.savePicks(rows));
  w.provide({ carrySaved: (from, to, how) => (w.held ? null : w.R.carrySaved(from, to, how)), keepStart: (s, facts) => { (s._keptFacts ||= []).push(facts); },
    userState: () => { if (w.held || w.unread) throw Object.assign(new Error('held unread'), { code: 'store_unread' }); return w.state(); } });
  CF.onIdChange((ev) => follow.followIdChange(ev, { activeSessions: w.active, grants: {}, saved: deaf ? null : (s, from, to, how) => w.ops.savedGoesOn(s, from, to, how), log: (l) => lines.push(l) }));
  return Object.assign(w, { lines, at: (id) => w.saved(key(id)), disk: () => JSON.parse(fs.readFileSync(path.join(dir, 'user-state.json'), 'utf8')) });
};
/** the page resumes `A`; the program's first line names `says` */
const resume = async (w, says, { before = null, account = null, mode = PICK.permission } = {}) => {   // `account` = the one the person picks at that Resume; `mode` = what the program says it runs in
  const P = w.page(); await quiet(() => P.app.resumeSession(A, CWD, NAME, { mode: 'chat', backend: 'claude', backendSessionId: A, ...(account ? { accountId: account } : {}) }));
  await until(() => P.creates.length > 0, 2000);
  const run = await w.H.create(P.creates[0]); if (!run.session) return { none: startOf(run).none };
  if (before) await quiet(async () => before(run)); const cli = w.cli(run); await cli.feed(w.init(says, { permissionMode: mode })); await quiet(async () => { w.notify(); await tick(5); });
  return { run, s: run.session, cli, cid: says, key: key(says) };
};
/** …and a page restarts that run on the id `id` → what the new one is started with; `heard` = the page knows what is saved with it by now */
const restart = async (w, r, id, { heard = true } = {}) => {
  OPS.noteRun(w.active, r.run.id, r.s); w.active.delete(r.run.id); const saved = w.saved; if (!heard) w.saved = () => ({}); const P = w.page();
  await quiet(() => P.app.resumeSession(id, CWD, NAME, { mode: 'chat', backend: 'claude', backendSessionId: id, excludeWebuiId: r.run.id })); await until(() => P.creates.length > 0, 2000); w.saved = saved;
  const run = P.creates[0] ? await w.H.create(P.creates[0]) : null, g = run ? startOf(run) : { none: 'the page asked for none' }; return { run, s: run && run.session, none: g.none, permission: g.permission, effort: g.effort, account: g.account };
};
/** the disk answers when the scene says so: `lands()` = the write asked for longest is on disk */
const slowly = (w) => { const asks = []; w.landed = () => new Promise((yes) => { asks.push(yes); }); return { lands: () => quiet(async () => { const yes = asks.shift(); if (yes) yes(true); await tick(5); return !!yes; }), all: async (l) => { while (await l()) { /* the next one */ } } }; };


say('— ② A RESUME WHOSE CONVERSATION ANOTHER PROGRAM HOLDS: its first line names another id');
{
  const w = hub(), r = await resume(w, B);
  ok(!r.none && r.s.claudeSessionId === B && same(w.at(B), RUN) && w.nameOf(key(B)) === NAME, 'what was saved stands under the new id, in the store', { r: r.none, at: w.at(B) });
  const d = w.disk();
  ok(same(d.sessionConfigs[key(B)], RUN) && same(d.sessionConfigs[key(A)], WAY) && same(d.starredSessions, [key(C), key(B)]) && same(d.sessionGroups.one, [key(C), key(B)]), '…and on disk; the old one keeps its settings', d.sessionConfigs);
  ok(w.lines.length === 1 && w.lines[0].includes(`${Object.keys(RUN).length} saved settings, its name, its view, its star, 1 places in the sidebar's groups`) && !w.lines[0].includes(NAME), '…said in the change\'s one journal line, as counts, never a name', w.lines);
  ok(!!r.s._savedAtStart && r.s._savedAtStart.id === B && r.s._savedAtStart.permission === PICK.permission && (r.s._keptFacts || []).some((f) => f.savedAtStart && f.savedAtStart.id === B), 'the run\'s note of what was saved as it began is the new id\'s, in its record too: a restart of it finds nothing picked since', r.s._savedAtStart);
  const back = await w.resumed(r);
  ok([back.page, back.hub].every((x) => x.permission === PICK.permission && x.model === PICK.model && x.effort === PICK.effort), 'it ends, and comes back by both roads on the permission mode, the model and the effort that were picked', back);
  const x = hub({ deaf: true }), q = await resume(x, B), gone = await x.resumed(q);
  ok(same(x.at(B), {}) && [gone.page, gone.hub].every((y) => y.permission === INST.permission && y.model !== PICK.model), 'RED, the hook hands no road for what was saved: the new id has nothing, and comes back on the defaults', { at: x.at(B), gone });
  // a stricter mode picked by hand holds over the instance's own arguments at every start (row B-4492): under the new id too, for the mark came along
  const SKIP = '--dangerously-' + 'skip-permissions', byHand = async (rule = null) => { const w = hub({ list: listOf({ sessionConfigs: { [key(A)]: { ...RUN, permission: 'plan', permissionByHand: 'plan' } } }), rule }), r = await resume(w, B); w.extraArgs = `${SKIP} --add-dir /x`; await w.resumed(r);
    return [w.at(B).permissionByHand || null, ...[w.sps.page, w.sps.hub].map((sp) => (sp ? [sp.args[sp.args.indexOf('--permission-mode') + 1], sp.args.includes(SKIP), sp.args.includes('--add-dir')].join() : 'none'))]; };
  const bh = await byHand(), bhRed = await byHand(ruleWith('next[mark] = config[mark] = was[mark];', '{ /* the mode alone */ }', 'the mode goes without its mark'));
  ok(same(bh, ['plan', 'plan,false,true', 'plan,false,true']), 'a stricter mode picked by hand: the new id comes back in it by both roads, without the instance\'s argument that asks no question, and with every other', bh);
  ok(same(bhRed, [null, 'plan,true,true', 'plan,true,true']), 'RED, the mode goes without its mark: that argument stands behind it, and the program asks nothing', bhRed);
  const same1 = hub(), k = await resume(same1, A);
  ok(!k.none && same(same1.at(A), RUN) && same1.lines.length === 0 && k.s._savedAtStart.id === A, 'the ordinary resume, its own id in the first line: nothing moves', same1.lines);
  const p = hub(), late = await resume(p, B, { before: (run) => { p.ops.handPick(run.session, { permission: 'acceptEdits' }); } });
  ok(!late.none && p.at(B).permission === 'acceptEdits' && p.at(B).effort === PICK.effort, 'a mode pressed before the new id is known goes with it too, and the rest of what was saved beside it', p.at(B));
  // the pages hear of it once the list is on disk: a restart pressed before that names nothing saved with the new id
  const early = async (ops = null, press = null) => { const w = hub(ops ? { ops } : {}); let disk = null; const r = await resume(w, B, { before: () => { disk = slowly(w); } });
    if (press) { r.s._permissionMode = press; await quiet(async () => { w.ops.handPick(r.s, { permission: press }); await tick(5); }); } const note = r.s._savedAtStart.id;
    const g = await restart(w, r, B, { heard: false }); await disk.lands(); const first = r.s._savedAtStart.id; await disk.all(disk.lands); const n = r.s._savedAtStart; return { note, first, none: g.none, permission: g.permission, effort: g.effort, then: n.id, noted: [n.permission, n.effort] }; };
  const e1 = await early(), e2 = await early(M.load(OPS_REL, anchored(read(OPS_REL), 'over: on ? on.over : null }); askLanded();', 'over: on ? on.over : null }); moveNote(s);', 'the note goes before the list is on disk'), 'note-first'));
  ok(e1.note === A && e1.then === B && e1.permission === PICK.permission && e1.effort === PICK.effort, 'a restart pressed before the list is on disk goes on as the run ran; the run\'s note is the new id\'s once it is', e1);
  ok(e2.note === B && !(e2.permission === PICK.permission && e2.effort === PICK.effort), 'RED, the note goes at once: that restart reads what no page has heard yet as taken away', e2);
  // …and a mode pressed in between is laid over the move: the landing that has both on disk notes both
  const m1 = await early(null, 'acceptEdits'), m2 = await early(M.load(OPS_REL, anchored(read(OPS_REL), 'if (m && m.to === ownIdOf(s)) { toMove.set(s, { ...m, over: { ...m.over, ...said } }); return; }', 'if (m && m.to === ownIdOf(s)) moveNote(s);', 'a press takes the note along at once'), 'press-moves'), 'acceptEdits');
  ok(m1.note === A && m1.first === A && m1.then === B && same(m1.noted, ['acceptEdits', PICK.effort]) && m1.permission === 'acceptEdits' && m1.effort === PICK.effort, 'a mode pressed while what was saved is on its way to the disk: a restart right after it goes on as the run ran, its effort too; the note goes with the landing that has both, and names both', m1);
  ok(m2.note === B && m2.effort !== PICK.effort, 'RED, the press takes the note along at once: that restart reads the effort as taken away', m2);
  // WHO PAYS: a page saves the account picked at a Resume once the start is confirmed, under the id it knew. By then the id has changed
  const OLDNOTE = M.load(OPS_REL, anchored(read(OPS_REL), 'const then = savedMoved(note, m.from, m.to, m.config);', 'const then = note && note.id === m.from ? { ...note, id: m.to } : savedMoved(note, m.from, m.to, m.config);', 'the note keeps the account it had'), 'old-payer'), ANYONE = ruleWith("(k === 'account' && word(was[k]) !== pays)", 'false', 'any account saved goes along');
  const paid = async (account, pick, o = {}) => { const w = hub({ ...o, list: listOf({ sessionConfigs: { [key(A)]: { ...RUN, ...(account ? { account } : {}) } } }) }), r = await resume(w, B, { account: pick }), at = w.at(B).account || null, g = await restart(w, r, B); return { ran: r.none || r.s._accountId, at, next: g.none || g.account, effort: g.effort }; };
  const y = [await paid('sub-a1', 'pool-p1'), await paid(null, 'pool-p1'), await paid('sub-a1', null), await paid('sub-a1', 'subscription')], yr = [await paid('sub-a1', 'pool-p1', { ops: OLDNOTE, rule: ANYONE }), await paid(null, 'pool-p1', { ops: OLDNOTE })];
  ok(same(y[0], { ran: 'pool-p1', at: null, next: 'pool-p1', effort: PICK.effort }) && same(y[1], y[0]), 'resumed on another account, and the id changes before that pick is saved: the earlier account does not go along, and the next restart stays on the one this run pays by, whether one was saved before or none', y.slice(0, 2));
  ok(same(y[2], { ran: 'sub-a1', at: 'sub-a1', next: 'sub-a1', effort: PICK.effort }) && same(y[3], { ran: null, at: null, next: null, effort: PICK.effort }), '…the account saved is the one it was started on: it goes along; a run on this machine\'s own login goes on there', y.slice(2));
  ok(yr[0].at === 'sub-a1' && yr[0].next === 'sub-a1' && yr[1].next === 'sub-b2', 'RED, any account saved goes along and the note keeps the picked one: the next restart goes back to the earlier account, or with none saved to the instance\'s default', yr);
}

say('— ③ WHO GETS LESS, OR NOTHING');
{
  const live = async (o, held = false) => { const w = hub(o); w.held = held; w.live('other', 'claude', { claudeSessionId: A, backendSessionId: A }); const s = w.live('w1', 'claude', { claudeSessionId: B, backendSessionId: B, _savedAtStart: { id: A, permission: 'plan', effort: 'low', account: '' } });
    await quiet(async () => CF.idAdopted(s, A, B, 'copy')); if (held) { w.held = false; await quiet(async () => w.ops.settlePicks()); } return { w, s }; };
  const o = await live(), n = await live({ follow: M.load(TGW_REL, anchored(read(TGW_REL), "(v.go || v.why === 'original lives')", 'v.go', 'a copy beside its original gets nothing'), 'beside-nothing') });
  ok(same(o.w.at(B), WAY) && o.w.nameOf(key(B)) === null && same(o.w.at(A), RUN) && same(o.w.state().starredSessions, [key(C), key(A)]), 'a copy whose original still runs here is a conversation of its own: it takes how the original was saved to run, and the original keeps its name, its star, its groups and its power', { b: o.w.at(B), a: o.w.at(A) });
  ok(/nothing moved: the original still runs on this hub; copied \d+ saved settings$/.test(o.w.lines[0] || ''), '…and the journal line says both', o.w.lines);
  ok(same(n.w.at(B), {}), 'RED, nothing at all beside a living original: the copy would come back on the defaults', n.w.at(B));
  const UNSAID = "else notMoved.push('what was saved with it (held unread, goes with it when it reads)');", hb = await live({}, true), hs = await live({ follow: M.load(TGW_REL, anchored(read(TGW_REL), UNSAID, 'else { /* nobody hears of it */ }', 'a list held then is not said'), 'held-unsaid') }, true);
  ok(/not copied: what was saved with it \(held unread, goes with it when it reads\)$/.test(hb.w.lines[0] || '') && same(hb.w.at(B), WAY) && same(hb.w.at(A), RUN), 'the list held then: said, and it takes them once the hold lifts', { line: hb.w.lines, at: hb.w.at(B) });
  ok(!/not copied/.test(hs.w.lines[0] || ''), 'RED, that line without it', hs.w.lines);
  const f = hub(), fs1 = f.live('w2', 'claude', { claudeSessionId: B, backendSessionId: B }); await quiet(async () => CF.idAdopted(fs1, A, B, 'fork'));
  ok(same(f.at(B), {}) && same(f.at(A), RUN), 'a fork a person asked for is not this road\'s: it is started with what its own form states', f.at(B));
  const two = async (ops, o = {}) => { const w = hub(ops ? { ops } : {}); w.live('holds', 'claude', { claudeSessionId: B, backendSessionId: B, ...o }); const s = w.live('w3', 'claude', { claudeSessionId: B, backendSessionId: B }); await quiet(async () => w.ops.savedGoesOn(s, A, B)); return w.at(B); };
  const t = await two(), tr = await two(M.load(OPS_REL, anchored(read(OPS_REL), 'o !== s && !liveForkPending(o) && shows(o)) return none;', 'false) return none;', 'another window\'s conversation takes them'), 'any-window'));
  ok(same(t, {}) && same(tr, RUN), 'another window\'s conversation gets nothing from this one (RED: it would)', { t, tr });
  const WAITS = { _forkRequested: true, _forkSourceId: B, forkedFrom: [B] }, fw = await two(null, WAITS), fwr = await two(M.load(OPS_REL, anchored(read(OPS_REL), 'o !== s && !liveForkPending(o) && shows(o)', 'o !== s && shows(o)', 'a waiting fork is taken for the conversation it shows'), 'fork-is-it'), WAITS);
  ok(same(fw, RUN) && same(fwr, {}), 'a fork that has not sent its first message shows its source\'s id and is no other window of it: it takes nothing away (RED: the conversation it comes from would be left on the defaults)', { fw, fwr });
}

say('— ④ A LIST THAT TAKES NOTHING NOW');
{
  const LIFT = 'function settlePicks() { if (carries.length) carriesNow(); return landPicks(); }', AFTER = 'function settlePicks() { const n = landPicks(); if (carries.length) carriesNow(); return n; }';
  /** the list is held as the new id comes; `then` = what happens before the hold lifts */
  const held = async (o = {}, meanwhile = null) => { const w = hub(o), r = await resume(w, B, { before: () => { w.held = true; } }), then = { at: w.at(B), line: w.lines[0] || '' }; if (meanwhile) await quiet(async () => meanwhile(w, r));
    w.held = false; await quiet(async () => w.ops.settlePicks()); await quiet(async () => { w.ops.settlePicks(); await tick(5); }); return { then, at: w.at(B), name: w.nameOf(key(B)), note: r.s && r.s._savedAtStart }; };
  const h = await held(), hr = await held({ ops: M.load(OPS_REL, anchored(read(OPS_REL), LIFT, 'function settlePicks() { return landPicks(); }', 'nothing is carried at the lift'), 'no-lift') });
  ok(same(h.then.at, {}) && h.then.line.includes('what was saved with it (held unread, goes with it when it reads)') && same(h.at, RUN) && h.note.id === B, 'a list held unread at the change: said so in the line, and carried in the turn the hold lifts, once', h);
  ok(same(hr.at, {}), 'RED, the lift does not ask what is still to be carried: it is lost', hr.at);
  // the window that was resumed is gone by then, and another one has the conversation
  const again = (w, r) => { w.active.delete(r.run.id); w.live('again', 'claude', { claudeSessionId: B, backendSessionId: B }); };
  const g = await held({}, again), gr = await held({ ops: M.load(OPS_REL, anchored(read(OPS_REL), 'if (!late) for (const o of active', 'for (const o of active', 'asked again at the lift'), 'asks-again') }, again);
  ok(same(g.at, RUN) && g.name === NAME, 'it was restarted, or closed and opened again, before the hold lifts: it is the same conversation, and has what was saved with it', g);
  ok(same(gr.at, {}), 'RED, who else has it asked once more at the lift: nothing is carried, and nothing says so', gr.at);
  // a change by hand made meanwhile is the newer word: one taken away too
  const off = (w, r) => { w.ops.handPick(r.s, { permission: '' }); };
  const t = await held({}, off), tr = await held({ ops: M.load(OPS_REL, anchored(read(OPS_REL), LIFT, AFTER, 'carried behind what the new id owes'), 'carried-last') }, off), { permission: _p, ...REST } = RUN;
  ok(same(t.at, REST), 'a mode taken away by hand while the list is held stays taken away, and the rest goes', t.at);
  ok(tr.at.permission === PICK.permission, 'RED, carried behind it: what was taken away comes back', tr.at);
  // what the one before it still owes lands first: a mode pressed in its last run while the list took nothing
  const owed = async (ops = null) => { const w = hub(ops ? { ops } : {}), s = w.live('first', 'claude', { claudeSessionId: A, backendSessionId: A, _savedAtStart: { id: A, permission: PICK.permission, effort: PICK.effort, account: '' } }); w.held = true;
    await quiet(async () => { w.ops.handPick(s, { permission: 'acceptEdits' }); (ops || OPS).noteRun(w.active, 'first', s); }); w.active.delete('first'); await resume(w, B); w.held = false; await quiet(async () => { w.ops.settlePicks(); await tick(5); }); return { old: w.at(A).permission, next: w.at(B).permission }; };
  const o1 = await owed(), o2 = await owed(M.load(OPS_REL, anchored(read(OPS_REL), '    landPicks(keyed(from), behind);\n', '', 'the carry does not wait for what the old one owes'), 'owed-behind'));
  ok(same(o1, { old: 'acceptEdits', next: 'acceptEdits' }), 'a mode pressed in the last run of the old one, not saved yet: it lands there first, and goes with the rest', o1);
  ok(same(o2, { old: 'acceptEdits', next: PICK.permission }), 'RED, without it: the new one keeps the mode from before that press', o2);
  // …and what a page pressed for the new one while the list was held is the newer act: the carry is dated by the change
  const pressed = async (undated = false) => { const w = hub(), real = w.R.carrySaved; if (undated) w.R.carrySaved = (a, b, how) => real(a, b, { ...how, at: undefined }); const r = await resume(w, B, { before: () => { w.held = true; } });
    await tick(30); const at = Date.now(); await tick(30); w.held = false; await quiet(async () => { w.ops.settlePicks(); await tick(5); });
    const said = {}, door = w.R.stack.find((x) => x.route && x.route.path === '/api/user-state/batches' && x.route.methods.patch), res = { status(c) { said.code = c; return res; }, json(x) { Object.assign(said, x); return res; } };
    await quiet(async () => { door.route.stack[0].handle({ body: { batches: [{ batch: 'pageone:1', age: Date.now() - at, ops: [{ key: 'sessionConfigs', item: r.key, field: 'permission', value: 'acceptEdits' }] }] }, query: {}, params: {}, headers: {} }, res, () => { }); await tick(5); });
    return { permission: w.at(B).permission, effort: w.at(B).effort, applied: (said.applied || []).length, error: said.error || null }; };
  const p1 = await pressed(), p2 = await pressed(true);
  ok(same(p1, { permission: 'acceptEdits', effort: PICK.effort, applied: 1, error: null }), 'a mode a page pressed for the new one while the list was held stands, and the rest is carried', p1);
  ok(p2.permission === PICK.permission && p2.applied === 0, 'RED, the carry dated by the lift: that press is older than it, and is lost', p2);
  // it goes on once more before the first carry is through: held, or on its way to the disk
  const LAST = CID(), chain = async (hold, ops = null) => { const w = hub(ops ? { ops } : {}), s = w.live('w1', 'claude', { claudeSessionId: A, backendSessionId: A, _savedAtStart: { id: A, permission: PICK.permission, effort: PICK.effort, account: '' } }), disk = slowly(w); w.held = hold;
    await quiet(async () => { for (const id of [B, LAST]) { const was = s.claudeSessionId; s.claudeSessionId = s.backendSessionId = id; CF.idAdopted(s, was, id, 'copy'); } }); const waits = w.at(LAST);
    w.held = false; await quiet(async () => { w.ops.settlePicks(); await tick(5); }); await disk.all(disk.lands); const n = s._savedAtStart; return { waits, first: w.at(A), mid: w.at(B), last: w.at(LAST), name: w.nameOf(key(LAST)), star: w.state().starredSessions, note: [n.id, n.permission, n.effort] }; };
  const c1 = await chain(true), c2 = await chain(false), cr = await chain(true, M.load(OPS_REL, anchored(read(OPS_REL), 'from: on ? on.from : from', 'from', 'the second change forgets whose the note is'), 'chain-forgets')), went = (c) => same(c.first, WAY) && same(c.mid, WAY) && same(c.last, RUN) && c.name === NAME && same(c.star, [key(C), key(LAST)]);
  ok(same(c1.waits, {}) && went(c1) && went(c2), 'A to B to a third id, the first carry still waiting (held) or on its way to the disk: the last one has all of it, the power and the star are its alone, and each before it keeps how it runs', { c1, c2 });
  ok([c1, c2].every((c) => same(c.note, [LAST, PICK.permission, PICK.effort])), '…and the run\'s note goes the whole way with it', [c1.note, c2.note]);
  ok(went(cr) && !same(cr.note, c1.note), 'RED, the second change forgets whose the note still is: what the hub carried would read as picked since', cr.note);
  // the round's question as one scene: the list is held, the run is restarted on its new id, a mode is pressed in that one, the hold lifts
  const scene = async (ops = null) => { const w = hub(ops ? { ops } : {}), r = await resume(w, B, { before: () => { w.held = true; } }), two = await restart(w, r, B), at = w.at(B); if (!two.s) return { none: two.none };
    await w.cli(two.run).feed(w.init(B, { permissionMode: two.permission })); two.s._permissionMode = 'acceptEdits'; await quiet(async () => w.ops.handPick(two.s, { permission: 'acceptEdits' }));
    w.held = false; await quiet(async () => { w.ops.settlePicks(); await tick(5); w.ops.settlePicks(); await tick(5); }); const then = w.at(B), old = w.at(A), three = await restart(w, two, B); return { at, two: [two.permission, two.effort], then, old, three: [three.permission, three.effort] }; };
  const s1 = await scene(), s2 = await scene(M.load(OPS_REL, anchored(read(OPS_REL), 'if (!late) for (const o of active', 'for (const o of active', 'asked again at the lift, whoever restarted it'), 'asks-again-2'));
  ok(same(s1, { at: {}, two: [PICK.permission, PICK.effort], then: { ...RUN, permission: 'acceptEdits' }, old: WAY, three: ['acceptEdits', PICK.effort] }), 'held, restarted, pressed, lifted: the restart goes on as the run ran, the press stands over what is carried, the rest of it is there, the old one is as it was saved, and the next restart has both', s1);
  ok(!same(s2.then, s1.then) && s2.then.permission === 'acceptEdits', 'RED, who has the new id asked again at the lift: the press alone is saved', s2.then);
  // a person's «plan», allowed while what was saved is still on its way: what stood before it is what was saved with the conversation
  const plan = async (hold, ops = null, mark = {}) => { const w = hub({ list: listOf({ sessionConfigs: { [key(A)]: { ...RUN, permission: 'acceptEdits', ...mark } } }), ...(ops ? { ops } : {}) }); let disk = null; const r = await resume(w, B, { mode: 'acceptEdits', before: () => { if (hold) w.held = true; else disk = slowly(w); } });
    const noted = r.s._savedAtStart.id, before = w.ops.beforePlan(r.s); await quiet(async () => { w.ops.handPick(r.s, { permission: 'plan', permissionByHand: 'plan' }); w.ops.handPick(r.s, { permission: before.saved, permissionByHand: before.hand }, { leaving: 'plan' }); }); w.held = false; if (disk) await disk.all(disk.lands); await quiet(async () => { w.ops.settlePicks(); await tick(5); }); return { noted, before, then: w.at(B).permission || '', hand: SP.byHandOf(w.at(B)) }; };
  // …and in a run that was started on the new id while the list was held: its own note says that nothing is saved
  const later = async (ops = null) => { const w = hub({ list: listOf({ sessionConfigs: { [key(A)]: { ...RUN, permission: 'acceptEdits' } } }), ...(ops ? { ops } : {}) }), r = await resume(w, B, { mode: 'acceptEdits', before: () => { w.held = true; } }), two = await restart(w, r, B); if (!two.s) return { none: two.none };
    const before = w.ops.beforePlan(two.s); await quiet(async () => { w.ops.handPick(two.s, { permission: 'plan' }); w.ops.handPick(two.s, { permission: before.saved }, { leaving: 'plan' }); }); w.held = false; await quiet(async () => { w.ops.settlePicks(); await tick(5); }); return { note: [two.s._savedAtStart.id, two.s._savedAtStart.permission], before, then: w.at(B).permission || '' }; };
  const q1 = await later(), q2 = await later(M.load(OPS_REL, anchored(read(OPS_REL), 'n = (waits && laid(noteNow(waits[0]), { from: waits[1], to: own })) || mine;', 'n = mine;', 'the later run goes by its own note alone'), 'its-note-alone'));
  ok(same(q1.before, { mode: 'acceptEdits', saved: 'acceptEdits', hand: '' }) && q1.then === 'acceptEdits', 'the same in a run started on the new id while the list was held', q1);
  ok(!q2.none && q2.before.saved === '' && q2.then === '', 'RED, by its own note alone: the allowed plan takes away the mode that is still to be carried', q2);
  const NOTOWN = M.load(OPS_REL, anchored(read(OPS_REL), 'return note && last && last.to === own ?', 'return false ?', 'the note is not read as its own'), 'not-its-own'), l1 = [await plan(true), await plan(false)], l2 = [await plan(true, NOTOWN), await plan(false, NOTOWN)];
  ok(l1.every((x) => same(x, { noted: A, before: { mode: 'acceptEdits', saved: 'acceptEdits', hand: '' }, then: 'acceptEdits', hand: '' })), 'a plan the person set and allowed in between, held or not on disk yet: the mode saved before it stands again', l1);
  ok(l2.every((x) => x.noted === A && x.before.saved === '' && x.then === ''), 'RED, the note is not read as this conversation\'s own while it is on its way: the allowed plan takes the saved mode away', l2);
  // …and where that mode was picked by hand (row B-4492) it stands again with its mark: read under the new id once it is there; while the list is held nobody can read it, and the carry brings it
  const MARK = { permissionByHand: 'acceptEdits' }, UNREAD = M.load(OPS_REL, anchored(read(OPS_REL), 'hand = PICKS.byHandOf(savedWith(`${s.backend || \'claude\'}:${own}`));', "hand = '';", 'the mark is not read'), 'mark-unread'), k1 = [await plan(true, null, MARK), await plan(false, null, MARK)], k2 = await plan(false, UNREAD, MARK);
  ok(same(k1.map((x) => [x.before.saved, x.before.hand, x.then, x.hand]), [['acceptEdits', '', 'acceptEdits', 'acceptEdits'], ['acceptEdits', 'acceptEdits', 'acceptEdits', 'acceptEdits']]), 'the same with a mode picked by hand: it stands again as picked by hand, held or on its way', k1);
  ok(same([k2.then, k2.hand], ['acceptEdits', '']), 'RED, its mark is not read beside it: the mode stands again as one nobody picked', k2);
  // past the bound the oldest is let go, and said by its ids and a code alone
  const said = [], full = hub(), ids = Array.from({ length: 502 }, () => CID()), many = full.live('many', 'claude', { claudeSessionId: ids[501], backendSessionId: ids[501] }); full.held = true;
  await quiet(async () => { console.warn = (l) => { said.push(String(l)); }; for (let i = 0; i < 501; i++) full.ops.savedGoesOn(many, ids[i], ids[i + 1]); });
  ok(same(said, [`[picks] claude:${ids[1]}: what was saved with it under its earlier id ${ids[0]} is not carried — too_many_waiting`]), 'more changes wait than the hub keeps (500): the oldest is let go with one journal line, its two ids and a code', said);
  const dir = scratchDir('saved-unread'); fs.mkdirSync(path.join(dir, 'user-state.json'));   // a list that is there and cannot be read
  const answer = await quiet(async () => { try { return store(dir).carrySaved(key(A), key(B), {}); } catch (e) { return `threw ${e && (e.code || e.message)}`; } });
  ok(answer === null, 'the store\'s own answer for a list it could not read is «ask again»', answer);
}

say('— ⑤ THE NEXT CONVERSATION OF A TERMINAL (its program went on with one that began there)');
{
  const of = (a) => listOf({ sessionConfigs: { [key(A)]: a } });
  const BLANK = { id: B, permission: '', effort: '', account: '' };   // (`takes`, whose settings it has from its first word on, is said as it begins: scripts/test-window-standing.mjs)
  const next = async (o = {}, ops = null, { list, held = false } = {}) => { const w = hub({ ...(ops ? { ops } : {}), ...(list ? { list } : {}) }); const s = w.live('term', 'claude', { mode: 'terminal', claudeSessionId: B, backendSessionId: B, _begunId: B, _nextWaits: true, _letGoThreads: [C, A], _savedAtStart: { ...BLANK, takes: A }, ...o });
    const before = w.at(B); w.held = held; await quiet(async () => { w.ops.firstPrompt('term', s); await tick(5); }); const during = w.at(B); if (held) { w.held = false; await quiet(async () => { w.ops.settlePicks(); await tick(5); }); }
    return { before, during, at: w.at(B), name: w.nameOf(key(B)), old: w.at(A), note: s._savedAtStart, owes: { ...s._picks } }; };
  const opsWith = (from, to, why, tag) => M.load(OPS_REL, anchored(read(OPS_REL), from, to, why), tag);
  const n = await next(), nr = await next({}, opsWith('if (from) takesSaved(id, s, from);', '', 'a terminal carries nothing', 'term-nothing'));
  ok(same(n.before, {}) && same(n.at, WAY) && n.name === null && same(n.old, RUN), 'at its first prompt it has how the one before it was saved to run (the last one somebody spoke to), and nothing else of it: no name, no power', n);
  ok(n.note.id === B && n.note.permission === PICK.permission && !('takes' in n.note), '…and a restart of that terminal finds nothing picked since; whose settings it was to have is said once', n.note);
  ok(same(nr.at, {}), 'RED, without it: a resume of the next one runs on the defaults', nr.at);
  const none = await next({ _savedAtStart: BLANK }), past = await next({ _savedAtStart: { ...BLANK, id: C, takes: A } }), first = await next({ _nextWaits: false });
  ok([none, past, first].every((x) => same(x.at, {})), 'nothing where none was named as it began, by the note of another conversation, and for a window that is not on a next one', { none: none.at, past: past.at, first: first.at });
  // STARTED AGAIN BEFORE ITS FIRST WORD, by the real create: its own list is empty, and that is what every door reads. It starts as the one before it was saved to run, and has that saved with it from then on.
  // `ended` = the window ended with nobody having spoken to it; `runs` = what a start of it was started with, and what is saved with it once it runs
  const ended = (w, note = { ...BLANK, takes: A }, on = null) => { OPS.noteRun(w.active, 'sess-2-5', w.live('sess-2-5', 'claude', { mode: 'terminal', claudeSessionId: B, backendSessionId: B, _permissionMode: PICK.permission, _effort: PICK.effort, _accountId: on, _nextWaits: true, _startedByKey: false, _savedAtStart: note })); w.active.delete('sess-2-5'); };
  const FRAME = { backend: 'claude', cwd: CWD, mode: 'terminal', resume: true, resumeId: B, savedPicks: { permission: '', effort: '', account: '' } }, AGAIN = { ...FRAME, restartOf: { run: 'sess-2-5' } }, PLAIN = { ...FRAME, mode: 'chat', permissionMode: INST.permission };   // (a resume of one with nothing saved states the instance's own mode, as no pick)
  const runs = async (w, frame) => { const r = await quiet(() => w.H.create(frame)); await quiet(() => tick(5)); const g = startOf(r), now = r && r.id ? w.active.get(r.id) : null;
    return { none: g.none || null, args: (r && r.sp && r.sp.args) || [], left: now ? now._argsLeftOut : null, as: now ? now._startAs : null, with: g.none ? null : [g.permission, g.effort, flag(r, '--model'), flag(r, '--disallowedTools')], at: w.at(B), note: now ? now._savedAtStart : null, pays: g.none ? null : g.account || 'subscription' }; };
  const RECORD = { backend: 'claude', webuiSessionId: 'sess-2-5', createdAt: 5, claudeSessionId: B, backendSessionId: B, permissionMode: PICK.permission };   // the kept record of that run, as this hub writes one
  const pressed = async (frame, { create, list, on = null, kept: record = null, note, unread = false } = {}) => { const w = hub({ ...(create ? { create } : {}), ...(list ? { list } : {}) }), real = BR.keptRecordOf; if (!record) ended(w, note, on); w.unread = unread; BR.keptRecordOf = async (k) => (record && k === key(B) ? { meta: { ...RECORD, accountId: on, savedAtStart: record } } : null); try { return await runs(w, frame); } finally { BR.keptRecordOf = real; } };
  const WC = 'src/ws-create.js', copyOf = (from, to, why, tag) => M.load(WC, anchored(read(WC), from, to, why), tag), ITS = [PICK.permission, PICK.effort, PICK.model, 'WebFetch'], LAYS = 'Object.assign(data, onlyModels(takenStart(data, from, { restarts: !!carry, keyed: !!ws && ws._byKey === true, paid: due.paid })));', SAVES = 'if (takes) OPS.takesSaved(id, session, takes);';
  const pr = await pressed(AGAIN), unlaid = await pressed(AGAIN, { create: copyOf(LAYS, '', 'started on its own empty list', 'restart-bare') }), unsaid = await pressed(AGAIN, { create: copyOf(SAVES, '', 'a restart does not ask', 'restart-deaf') });
  ok(same(pr.with, ITS) && same(pr.at, WAY) && !!pr.note && pr.note.id === B && pr.note.permission === PICK.permission, 'restarted: its program is started with the model, the effort, the mode and the tools switched off of the one before it, that is saved with it, and the next restart finds nothing picked since', pr);
  ok(!unlaid.none && unlaid.with[2] !== PICK.model && unlaid.with[3] === null && same(unlaid.at, WAY), 'RED, started on its own empty list: the tool a person switched off is there again, while the list says it is off', unlaid);
  ok(!unsaid.none && !!unsaid.note && same(unsaid.at, {}), 'RED, not saved with it: that window goes on as the run ran, and a later Resume runs on the defaults', unsaid);
  const rs = await pressed(PLAIN), rk = await pressed(PLAIN, { kept: { ...BLANK, takes: A } }), rr = await pressed(PLAIN, { create: copyOf('await OPS.takesOf(activeSessions, backend, String(data.resumeId))) : null, takes', 'null) : null, takes', 'a resume does not ask', 'resume-deaf') });
  ok([rs, rk].every((x) => same(x.with, ITS) && same(x.at, WAY) && x.note && x.note.permission === PICK.permission), 'its window ended, and it is resumed from the list, by this hub or after it was started again (its kept record says it): the same, never the instance\'s wider mode', { rs, rk });
  ok(!rr.none && rr.with[0] === INST.permission && rr.with[3] === null && same(rr.at, {}), 'RED, only a restart asks: that Resume runs on the instance\'s mode, with every tool', rr);
  const chosen = await pressed({ ...PLAIN, permissionMode: 'acceptEdits', spawnOriginHint: { permission: 'chosen' } }), spoken = await pressed(PLAIN, { note: BLANK }), held5 = await pressed(PLAIN, { unread: true });
  ok(chosen.with[0] === 'acceptEdits' && chosen.with[3] === 'WebFetch' && spoken.with[0] === INST.permission && same(spoken.at, {}), 'a mode picked at that Resume stands; one somebody had spoken to asks nobody else\'s settings', { chosen, spoken });
  ok(/cannot be read right now, so nothing was started/.test(held5.none || ''), 'the list cannot be read then: nothing is started, and it says so', held5);
  const worded = await pressed(PLAIN, { list: of({ ...RUN, model: 'no such; model' }) }), bareWord = await pressed(PLAIN, { list: of({ ...RUN, model: 'no such; model' }), create: copyOf('onlyModels(takenStart(data, from,', '((d) => d)(takenStart(data, from,', 'laid as it stands', 'any-word') });
  ok(worded.with[2] === null && worded.with[3] === 'WebFetch' && bareWord.with[2] === 'no such; model', 'a saved model that is no model\'s id is dropped there as at every other start (RED: laid as it stands)', { worded, bareWord });
  const keyed = (o) => RC.takenStart({ permissionMode: 'plan' }, { ...RUN, permission: 'bypassPermissions' }, o);
  ok(keyed({}).permissionMode === 'bypassPermissions' && !('permissionMode' in keyed({ keyed: true })) && same(keyed({ keyed: true }).tools, TOOLS), 'a key\'s start keeps the mode its limits judged, and takes the rest', keyed({ keyed: true }));
  // WHO PAYS for it: the account its last run was on. This machine's own login is no account's row, so no page names it, and a start that names none is the instance's default one
  const OWN = { list: of({ ...RUN, account: 'subscription' }) }, ownPay = await pressed(PLAIN, OWN), ownKept = await pressed(PLAIN, { ...OWN, kept: { ...BLANK, takes: A } }), subKept = await pressed(PLAIN, { list: of({ ...RUN, account: 'sub-a1' }), on: 'sub-a1', kept: { ...BLANK, takes: A } });
  const named = await pressed({ ...PLAIN, accountId: 'sub-a1' }, OWN), silent = await pressed(PLAIN, { ...OWN, create: copyOf(', paid: due.paid }', ' }', 'nobody says who paid', 'silent-pay') });
  ok([ownPay, ownKept].every((x) => x.pays === 'subscription' && x.at.account === 'subscription') && subKept.pays === 'sub-a1' && subKept.at.account === 'sub-a1', 'who pays for it: the account its last run was on, this machine\'s own login too, by this hub\'s note or the kept record; and that is saved with it where the one before it had it saved', { ownPay, ownKept, subKept });
  ok(named.pays === 'sub-a1' && !('account' in named.at) && silent.pays === 'sub-b2', 'an account named at that start stands, and the other one\'s is not saved with it (RED, nobody says who paid: the instance\'s default account does)', { named, silent });
  const IRK = require(path.join(REPO, 'src/inbox-reopen.js')).REOPEN_CFG_KEYS;
  ok(same([...IRK].sort(), [...RC.TAKEN_KEYS, 'permission', 'permissionByHand', 'effort', 'account', 'poolPin'].sort()), 'every setting a resume carries is laid there (the mode, its mark and the effort by the rule beside it), but the account (its last run\'s) and the pin (the window\'s): a new one says so here', { resume: IRK, laid: RC.TAKEN_KEYS });
  // …and a branch of it is held to the same: its source keeps what the one before it does
  const FS = require(path.join(REPO, 'src/server/fork-start.js')), HC = require(path.join(REPO, 'src/harnesses')).harnessOf('claude'), branch = async (note) => { const w = hub(); ended(w, note); return quiet(() => FS.branchOf({ backend: 'claude', resumeId: B, cwd: CWD, mode: 'chat', permissionMode: INST.permission }, { activeSessions: w.active, harness: HC })); };
  const b1 = await branch(), b2 = await branch(BLANK);
  ok(b1.ok && b1.mode === PICK.permission && b2.ok && b2.mode === INST.permission, 'a branch of it runs in the narrower mode the one before it was saved with; of one that takes nothing, in the instance\'s', { b1, b2 });
  const FORK = { ...PLAIN, fork: true, spawnOriginHint: { model: 'harness', effort: 'harness' } }, bf = await pressed(FORK), bn = await pressed(FORK, { note: BLANK }), bp = await pressed({ ...FORK, model: 'haiku', effort: 'low', spawnOriginHint: { model: 'chosen', effort: 'chosen' } });
  const bare = await pressed(FORK, { create: copyOf('if (b.gives) Object.assign(', 'if (false) Object.assign(', 'the page\'s own words', 'branch-bare') });
  ok(same(bf.with, ITS) && same(bp.with, [PICK.permission, 'low', 'haiku', 'WebFetch']) && bn.with[2] !== PICK.model && bn.with[3] === null, '…started by the create, with the model, the effort and the switched-off tools of the one before it too; what the branch itself names stands', { bf, bp, bn });
  ok(bare.with[0] === PICK.permission && bare.with[2] !== PICK.model && bare.with[1] !== PICK.effort, 'RED, by what the page can name of it: the instance\'s model and effort', bare);
  // A STRICTER MODE PICKED BY HAND for the one before it holds over the instance's arguments that name a wider one (row B-4492) at that start too: its mark is heard where the mode is, and stands with it from then on
  const NOASK = '--dangerously-' + 'skip-permissions', ARGS = `${NOASK} --add-dir /x`, MARKED = { ...RUN, permission: 'plan', permissionByHand: 'plan' }, armed = async (frame, o = {}) => { const x = await pressed({ ...frame, extraArgs: ARGS }, { list: of(MARKED), ...o }); return x.none || [x.with[0], x.args.includes(NOASK), x.args.includes('--add-dir'), x.at.permissionByHand || null, x.left].join(); };
  const HEARS = 'atStart(data, { before: from, person:', m1 = [await armed(AGAIN), await armed(PLAIN), await armed(PLAIN, { kept: { ...BLANK, takes: A } }), await armed(FORK)], m2 = await armed(PLAIN, { create: copyOf(HEARS, 'atStart(data, { person:', 'its mark is not heard', 'mark-deaf') }), m3 = await armed(PLAIN, { list: of({ ...RUN, permission: 'plan' }) });
  ok(same(m1.slice(0, 3), Array(3).fill('plan,false,true,plan,true')) && m1[3].startsWith('plan,false,true,'), 'the one before it has a stricter mode picked by hand: restarted, resumed, after this hub was started again, and branched, it runs in that one without the instance\'s argument that asks no question, and with every other; the mark is saved with it', m1);
  ok(m2 === 'plan,true,true,plan,' && m3 === 'plan,true,true,,', 'RED, the mark not heard there: that argument stands behind the mode, and the program asks nothing; as it does, by the rule, for a mode that nobody picked by hand', { m2, m3 });
  const by = (own, before) => SP.byHandOf(SP.startsBy(own, before)), HAND2 = { permission: 'default', permissionByHand: 'default' };
  ok(same([by({}, MARKED), by(null, MARKED), by({ permission: 'plan' }, MARKED), by(HAND2, MARKED), by(MARKED, null)], ['plan', 'plan', '', 'default', 'plan']) && SP.byHandOf({ ...MARKED, permission: 'plan' }) === 'plan' && !('account' in SP.startsBy({}, { ...RUN, account: 'sub-a1' })) && SP.startsBy({ account: 'sub-b' }, { account: 'sub-a1' }).account === 'sub-b', 'the mark and its mode are read together there: where the new one has a mode of its own, only its own mark counts, though it is the same mode; who pays is never read off the one before', null);
  // …AND A RESTART OF A TERMINAL THAT IS NOBODY, a new conversation started as that window was: a run that left those arguments out is followed by one that does
  const OVER = { backend: 'claude', cwd: CWD, mode: 'terminal', extraArgs: ARGS }, ARGSET = { harnessDeclares: (b, k) => ['defaultModel', 'defaultEffort', 'defaultExtraArgs'].includes(k), harnessSetting: (b, k) => ({ defaultModel: INST.model, defaultEffort: INST.effort, defaultExtraArgs: ARGS })[k] }, overRun = async (as, create = null) => { const w = hub({ settings: ARGSET, ...(create ? { create } : {}) }); OPS.noteRun(w.active, 'sess-2-5', w.live('sess-2-5', 'claude', { mode: 'terminal', claudeSessionId: null, backendSessionId: null, _startAs: as })); w.active.delete('sess-2-5');
    return runs(w, { ...OVER, startsOver: 'sess-2-5' }); }, over = async (...a) => { const x = await overRun(...a); return x.none || [x.with[0], x.args.includes(NOASK), x.args.includes('--add-dir'), x.left, x.as && x.as.argsLeft].join(); };
  const AS = { permissionMode: 'plan', extraArgs: ARGS }, o1 = await over({ ...AS, argsLeft: true }), o2 = await over(AS), o3 = await over({ ...AS, argsLeft: true }, copyOf('over = { left: as.argsLeft === true || unknown,', 'over = { left: unknown,', 'how it was started is not heard', 'over-deaf'));
  ok(o1 === 'plan,false,true,true,true' && o2 === 'plan,true,true,,' && o3 === 'plan,true,true,,', 'restarted while it is nobody: started without the instance\'s argument that asks no question, as its last run was, and that is kept for the restart after it; one that ran with it is started with it (RED, that word not heard: the new run is wider than the one before)', { o1, o2, o3 });
  // …AND OF A TERMINAL THAT AN EARLIER RELEASE OPENED: its record holds no note of how. What its run is known to have goes over what the page fills in; of what nobody knows, the strictest mode, none of the instance's arguments, no going on by itself, and that is said once
  const WIDER = { ...OVER, permissionMode: 'bypassPermissions', effort: 'max', model: 'haiku', autoResume: true }, RAN = { mode: 'terminal', claudeSessionId: null, backendSessionId: null, _permissionMode: 'plan', _effort: 'low', _toolPick: TOOLS, _autoResume: false, _startedByKey: false };
  const older = async (s, { create = null, key: opened = null } = {}) => { const w = hub({ settings: ARGSET, ...(create ? { create } : {}) }); w.provide({ keyOpened: () => opened }); if (s) { OPS.noteRun(w.active, 'sess-2-5', w.live('sess-2-5', 'claude', s)); w.active.delete('sess-2-5'); }
    const x = await runs(w, { ...WIDER, startsOver: 'sess-2-5' }), now = [...w.active.values()][0] || {}, said = w.notices.filter((n) => /^start-not-known-/.test(String(n[0]))); return { none: x.none, mode: x.with && x.with[0], effort: x.with && x.with[1], model: x.with && x.with[2], tools: x.with && x.with[3], pays: x.pays, asksNot: x.args.includes(NOASK), dir: x.args.includes('--add-dir'), goesOn: now._autoResume, byKey: now._startedByKey, said: said.length, words: said[0] ? String(said[0][1]) : '' }; };
  const strict = require(path.join(REPO, 'src/harnesses')).harnessOf('claude').spawn.strictestPermission, ITSRUN = { none: null, mode: 'plan', effort: 'low', model: 'haiku', tools: 'WebFetch', pays: 'subscription', asksNot: true, dir: true, goesOn: false, byKey: false, said: 0, words: '' };
  const e1 = await older(RAN), e2 = await older({ ...RAN, _startedByKey: true }), e3 = await older({ ...RAN, _startedByKey: undefined }), e4 = await older({ ...RAN, _startedByKey: undefined }, { key: false }), e5 = await older({ ...RAN, _argsLeftOut: true });
  ok(same(e1, ITSRUN) && same(e4, ITSRUN) && same(e2, { ...ITSRUN, asksNot: false, dir: false, byKey: true }) && same([e3.mode, e3.asksNot, e3.dir, e3.byKey, e3.said], ['plan', false, false, null, 0]) && same([e5.mode, e5.asksNot, e5.dir], ['plan', false, true]), 'a terminal that an earlier release opened, restarted while it is nobody: in the mode, the effort, the tools and on the login its run had, without going on by itself as it was told; the instance\'s arguments go along where a person started it, never where an automation\'s key did or where nobody can say; what the hub never held of it (its model) is the page\'s', { e1, e2, e3, e4, e5 });
  const n1 = await older(null), n2 = await older({ ...RAN, _metaUnread: true }), n3 = await older(null, { key: false }), blind = (x) => [x.mode, x.asksNot, x.goesOn, x.said];
  ok([n1, n2, n3].every((x) => same(blind(x), [strict, false, false, 1])) && same([n1.dir, n3.dir], [false, true]) && /does not know how the terminal before “[^”]+” was opened/.test(n1.words), '…one of which nobody knows how it ran (this hub was started again in between, or its record cannot be read): the program asks before it acts, nothing goes on by itself, and that is said once', { n1, n2, n3 });
  const PAGE = 'if (as.run === undefined) Object.assign(data, WINDOWS.startOver(as,', r1 = await older(RAN, { create: copyOf('Object.assign(data, WINDOWS.startOver(as,', PAGE, 'no note: the page\'s own values', 'over-by-page') }), r2 = await older(null, { create: copyOf('Object.assign(data, WINDOWS.startOver(as,', PAGE, 'no note: the page\'s own values', 'over-by-page') });
  ok(same([r1.mode, r1.goesOn, r2.mode, r2.goesOn], ['bypassPermissions', true, 'bypassPermissions', true]), 'RED (a record without that note takes what the page filled in): a terminal that asked before each act is started again as one that asks nothing', { r1, r2 });
  // …and the terminal of a BRANCH ran in the mode, and with the tools, that its source left it, whatever the page had named: a Restart of it while it is nobody has no more leave than that run
  const BRANCH = { ...FORK, mode: 'terminal', extraArgs: ARGS }, bt = await pressed(BRANCH, { list: of(MARKED) }), bo = await overRun(bt.as || {}), at = await pressed(BRANCH, { list: of(MARKED), create: copyOf('WINDOWS.startAsNew(startRan,', 'WINDOWS.startAsNew(startAsked,', 'as the page named it', 'ran-unsaid') }), ao = await overRun(at.as || {});
  ok(bt.with[0] === 'plan' && bt.with[3] === 'WebFetch' && bt.left === true && same(bo.with, bt.with) && bo.left === true && !bo.args.includes(NOASK) && bo.args.includes('--add-dir') && bo.as.spawnOriginHint.permissionByHand === true, 'a branch\'s terminal restarted while it is nobody: in the mode of that run, picked by hand as there, with its model, its effort and its tools, and without the argument that asks no question', { bt, bo });
  ok(same(at.with, bt.with) && ao.with[0] === INST.permission && ao.with[3] === null && ao.args.includes(NOASK), 'RED, as the page had named it: the same branch, and then a conversation in the instance\'s mode with every tool', { at: at.as, ao });
  // held at that prompt: carried when the list lifts, and what the window's start gave it, its name, beside it
  const kept = await next({ _startGave: { name: 'The pier' }, _picks: { name: 'The pier' } }, null, { held: true });
  ok(same(kept.during, {}) && same(kept.at, WAY) && kept.name === 'The pier' && kept.note.permission === PICK.permission, 'the list takes nothing at that prompt: all of it once the hold lifts, under the name the window\'s start gave', kept);
  // THE ACCOUNT saved with the one before it (what its start stated has landed there: row B-8604) is part of how that one was saved to run, and goes with it. Taken away from it before the next one's first word: the next one has none
  const withA = (account) => of({ ...RUN, ...(account ? { account } : {}) }), onX = await next({ _accountId: 'sub-x' }, null, { list: withA('sub-x') }), onY = await next({ _accountId: 'sub-y' }, null, { list: withA('sub-y'), held: true }), offX = await next({ _accountId: 'sub-x' }, null, { list: withA('') }), notX = await next({ _accountId: 'sub-x' }, null, { list: withA('sub-z') });
  ok(onX.at.account === 'sub-x' && onX.note.account === 'sub-x' && onY.during.account === undefined && onY.at.account === 'sub-y' && !('account' in offX.at), 'the account saved with the one before it goes on to the next one, as it stands at that first word (held then: once the hold lifts); one that was taken away is not brought back', { onX: onX.at, onY: onY.at, offX: offX.at });
  ok(!('account' in notX.at) && notX.note.account === '' && notX.at.permission === PICK.permission, '…and where another one is saved with it than this terminal runs on (picked for its own next start), it stays there: this terminal goes on where it pays', notX);
  // the one that is left is not given back what was taken away from it, though it ran on it
  const leaves = async (account, ops = null) => { const w = hub({ ...(ops ? { ops } : {}), list: of(RUN) }), s = w.live('term', 'claude', { mode: 'terminal', claudeSessionId: A, backendSessionId: A, _accountId: 'sub-x', _savedAtStart: { id: A, permission: '', effort: '', account } }); await quiet(async () => w.ops.savePicksLeft('term', s, A)); return w.at(A).account; };
  const gone = await leaves('sub-x'), ran = await leaves(''), back = await leaves('sub-x', opsWith('save([{ key, ...row, ...(noted ? { noted } : {}) }])', 'save([{ key, ...row }])', 'what it ran on, whatever was said since', 'ran-on'));
  ok(gone === undefined && ran === 'sub-x' && back === 'sub-x', 'the one that is left: an account taken away from it stays so; where none was ever saved, the one it ran on (RED: that one either way)', { gone, ran, back });
  // a person's pin is the window's own: carried by it, not by what is saved with the one before
  const PIN = { memberId: 'sub-m', at: 5 }, P2 = { memberId: 'sub-n', at: 9 }, pinned = of({ ...RUN, poolPin: PIN }), free = await next({}, null, { list: pinned }), other = await next({ _poolPin: P2 }, null, { list: pinned }), fr = await next({}, opsWith("...(next ? { without: ['poolPin'] } : {})", '', 'the pin of the one before', 'old-pin'), { list: pinned });
  ok(free.at.poolPin === undefined && other.at.poolPin && other.at.poolPin.memberId === 'sub-n' && fr.at.poolPin && fr.at.poolPin.memberId === 'sub-m', 'a pool account pinned by hand: the window\'s own pin, none where it was let go since (RED: the old one comes back)', { free: free.at, other: other.at, red: fr.at });
}
CF.onIdChange(null);
{
  const src = read(TGW_REL), mp = read('src/server/mounts-plugins-wiring.js');
  ok(src.includes("saved: (s, from, to, how) => require('./conversation-ops.js').savedGoesOn(s, from, to, how),") && mp.includes('persistenceRouter.carrySaved(from, to, how)'), 'the hub hands the hook that road, and the road the real store', null);
}
report();
