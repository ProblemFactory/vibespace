#!/usr/bin/env node
// test-restart-carry-picks.mjs — ⑤ of test-restart-carry, moved here word for word (主开发 r14146 / r15318, a fast row's ten seconds; lane lg-providers):
// A SAVED PICK THAT CHANGED SINCE THE RUN BEGAN STANDS (r15096), one that did not gives way to the run's own value — for the permission, the effort
// and the account: changed since, unchanged, not known, taken away; the pool's own restart on a page, a billing switch and back, a hub restarted
// while the run went on. The scene and its rig are the one world's (scripts/restart-carry-world.mjs over scripts/live-run-world.mjs): the REAL page
// doors, the REAL end and the REAL create in one process, nothing spawned.
//   RED beside each: the rule without the compare (83ddc1287), one that lets any saved pick stand, one that takes «not known» for «unchanged», the
//   compare of daa03e563, an empty one read as no change, the pool's account stated as a press, what was saved BEFORE the switch, a record not read back.
// Run: node scripts/test-restart-carry-picks.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { say, cry, J, read, SL, DOORS, same, createBy, load, install, WAS, RAN, NOW, KEYS, life, POOLED } from './restart-carry-world.mjs';
import os from 'node:os';
import { createRequire } from 'node:module';
const { ok, report } = checker({ log: say, err: cry });
const tip = createBy('  const moved = () => false;', 'no-compare');

say('— ⑤ A SAVED PICK THAT CHANGED SINCE THE RUN BEGAN STANDS (r15096); one that did not gives way to the run\'s value');
{
  const eager = createBy('  const moved = (k) => !!now && !!now[k];', 'saved-first'), sure = createBy('  const moved = (k) => !!r && !!now && !!then && now[k] !== then[k];', 'unknown-is-same');
  const changed = async (k, mod) => { const L = await life({ creatorMod: mod }); L.save({ [k]: NOW[k] }); return { first: L.first, out: await L.restart() }; };
  const unchanged = async (k, mod) => { const L = await life({ creatorMod: mod }); L.runsOn({ [k]: RAN[k] }); return { first: L.first, out: await L.restart() }; };
  const unknown = async (k, mod, now = NOW[k]) => { const L = await life({ creatorMod: mod }); L.runsOn({ [k]: RAN[k] }); L.run.session._savedAtStart = null; L.cfg[k] = now; return { first: L.first, out: await L.restart() }; };
  const older = createBy('  const moved = (k) => !!r && !!now && (then ? now[k] !== then[k] : !!now[k]);', 'saved-over-unknown');   // daa03e563's compare
  // r15210: a pick TAKEN AWAY while it ran is a change too: the harness's strictest mode, no effort, the instance's own account — never what ran
  const away = async (k, mod) => { const L = await life({ creatorMod: mod }); L.save({ [k]: '' }); return { first: L.first, out: await L.restart() }; };
  const kept = createBy('  const moved = (k) => !!r && !!now && !!now[k] && (then ? now[k] !== then[k] : k !== \'permission\');', 'away-is-same'), NONE = { permission: 'default', effort: null, account: 'sub-b2' };
  for (const k of KEYS) {
    const mode = k === 'permission';   // r15131: its saved one never goes over the run's own while what was saved then is not known
    const [c, u, n, none, cr, ur, nr] = await Promise.all([changed(k), unchanged(k), unknown(k, undefined, mode ? WAS[k] : NOW[k]), unknown(k, undefined, ''), changed(k, tip), unchanged(k, eager), unknown(k, mode ? older : sure, mode ? WAS[k] : NOW[k])]);
    ok(same(c.first, WAS) && same(c.out, { ...WAS, [k]: NOW[k] }), k === 'permission' ? 'THE SCENE: a run on bypassPermissions, «plan» saved for the next start while it runs, Restart in place ⇒ «plan»' : `${k}: the pick saved while it runs lands at Restart in place`, c);
    ok(cr.out[k] === WAS[k], `…RED, the rule without the compare (83ddc1287): the run's own ${k} goes over the pick`, cr.out);
    ok(same(u.out, { ...WAS, [k]: RAN[k] }), `${k}: nothing saved since the run began ⇒ what it ran on as it ended${k === 'permission' ? ' (a mode the CLI took by itself carries)' : ''}`, u);
    ok(ur.out[k] === WAS[k], '…RED, a rule that lets any saved pick stand: the restart is on what was saved before', ur.out);
    ok(same(n.out, { ...WAS, [k]: mode ? RAN[k] : NOW[k] }) && same(none.out, { ...WAS, [k]: RAN[k] }), mode ? 'permission: what was saved then is NOT KNOWN (a record from before), bypassPermissions saved, the run on a narrower mode ⇒ the RUN\'s own, never the saved one over it' : `${k}: what was saved then is NOT KNOWN (a record from before) ⇒ the saved one where one is stated, else the run's`, { n, none });
    ok(nr.out[k] === (mode ? WAS[k] : RAN[k]), mode ? '…RED, the compare of daa03e563: the restart is WIDER than what ran (the saved bypassPermissions)' : '…RED, a rule that takes «not known» for «unchanged»: the saved pick is lost', nr.out);
    const [a, ar] = await Promise.all([away(k), away(k, kept)]);
    ok(same(a.first, WAS) && same(a.out, { ...WAS, [k]: NONE[k] }), `${k}: the saved one taken away while it ran ⇒ ${mode ? 'the mode that asks first' : k === 'effort' ? 'no effort is commanded' : 'the instance\'s own account'}`, a);
    ok(ar.out[k] === WAS[k], '…RED, a rule that reads an empty one as «nothing changed»: the restart is on what was taken away', ar.out);
  }
  // the account's own doors: the pool's restart on a page is no press; a billing switch saves its account once the start is confirmed
  const STATES = "((accountId !== undefined && !unattended) || statesAccount) && 'account'", SAID = 'account: (accountId !== undefined && !unattended ? accountId : savedCfg.account) || \'\'';
  const poolLife = async (inst, now) => { const L = await life({ inst, saved: POOLED }); if (now) L.save({ account: now }); return L.restart((P, run, cid) => DOORS['the pool\'s restart on a page'].press(P, run, cid)); };
  const [pk, pn, pr] = await Promise.all([poolLife(install, 'sub-b2'), poolLife(install, null), poolLife(await load(anchored(SL, STATES, "accountId !== undefined && 'account'", 'the pool counts as a press')), 'sub-b2')]);
  ok(pk.account === 'sub-b2' && pn.account === 'pool-p1', 'the pool\'s own restart on a page: an account picked while it ran stands, else the pool', { pk, pn });
  ok(pr.account === 'pool-p1', 'RED, a page that states the pool\'s account as a press: the pick made while it ran is lost', pr);
  const switched = async (inst, ...picks) => { const L = await life({ inst }); const to = await L.restart(DOORS['the billing switch'].press); for (const p of picks) L.save({ account: p }); return { to: to.account, then: (await L.restart()).account }; };
  const before = await load(anchored(SL, SAID, "account: savedCfg.account || ''", 'the switch says what was saved before it'));
  const [sw, bk, br] = await Promise.all([switched(install, 'sub-b2'), switched(install, 'sub-b2', 'sub-a1'), switched(before, 'sub-b2', 'sub-a1')]);
  ok(same(sw, { to: 'sub-b2', then: 'sub-b2' }) && same(bk, { to: 'sub-b2', then: 'sub-a1' }), 'a billing switch (its account is saved once the start is confirmed): a restart stays there; the OLD account picked again for the next start lands', { sw, bk });
  ok(same(br, { to: 'sub-b2', then: 'sub-b2' }), 'RED, a page that says what was saved BEFORE the switch: the old account picked again reads as no change', br);

  // THE RECORD KEEPS IT: the hub restarted while the run went on — the record the create wrote, read back by boot-restore's own reader
  const BR = read('src/server/boot-restore.js'), KEPT = "    _savedAtStart: meta.savedAtStart && typeof meta.savedAtStart === 'object' ? meta.savedAtStart : null,";
  const readerOf = (src) => new Function('os', 'poolPinFromMeta', 'restoreMarks', 'BUILD_VERSION', 'restoredForkSource', `${(src.match(/\nfunction sessionFromMeta\(meta, transportFacts\) \{[\s\S]*?\n\}\n/) || [''])[0]}\nreturn sessionFromMeta;`)(os, () => null, () => ({}), '0', () => null);
  const rebooted = async (src, picks = {}) => {
    const metas = [], L = await life({ over: { writeSessionMeta: (n, m) => { metas.push(JSON.parse(J(m))); return Promise.resolve(true); } } }), meta = metas.find((m) => 'savedAtStart' in m) || {};
    const was = L.run.session, back = readerOf(src)({ ...meta, permissionMode: RAN.permission, effort: RAN.effort }, { sockName: was.sockName, name: was.name, backend: 'claude', backendSessionId: L.cid, mode: 'chat', pty: was.pty });
    L.active.set(L.run.id, back); L.run.session = back; L.save(picks);
    return { kept: same(meta.savedAtStart, { id: L.cid, ...WAS }), out: await L.restart() };
  };
  const [rb, rp, rr] = await Promise.all([rebooted(BR), rebooted(BR, { permission: NOW.permission }), rebooted(anchored(BR, KEPT, '', 'the record is not read back'))]);
  ok(rb.kept && same(rb.out, { ...WAS, permission: RAN.permission, effort: RAN.effort }) && same(rp.out, { ...WAS, permission: NOW.permission, effort: RAN.effort }), 'a hub restarted while the run went on: the record says what was saved as it began — nothing saved since ⇒ the run\'s mode and effort, a pick made since ⇒ the pick', { rb, rp });
  ok(rr.out.effort === WAS.effort && rr.out.permission === RAN.permission, 'RED, a hub that does not read it back: the run\'s own effort is lost to the pick from before it (its mode is not: r15131)', rr);
  // …AND WHO STARTED IT (主开发 r16359): a key's run that lives through the hub's restart is still a key's, whatever the keys' own list answers
  const RC = createRequire(import.meta.url)('../src/resume-continuity.js'), KEYED = "    _startedByKey: typeof meta.startedByKey === 'boolean' ? meta.startedByKey : null,";
  const goesOn = (src, meta) => { const back = readerOf(src)({ claudeSessionId: 'c-1', backendSessionId: 'c-1', permissionMode: 'default', ...meta }, { sockName: 'cw-1', name: 'one', backend: 'claude', claudeSessionId: 'c-1', backendSessionId: 'c-1', mode: 'chat', pty: null });
    const c = RC.restartCarry({ backend: 'claude', resumeId: 'c-1', extraArgs: '--made-up', restartOf: { run: 'w-1', states: [] } }, RC.runValuesOf(back), { strictest: 'default', accounts: true, keyOpened: () => false }); return `${c.byKey} ${'extraArgs' in c.data ? 'none' : 'kept'}`; };
  const lived = [goesOn(BR, { startedByKey: true }), goesOn(BR, { startedByKey: false }), goesOn(BR, {})], unread = goesOn(anchored(BR, KEYED, '', 'who started it is not read back'), { startedByKey: true });
  ok(same(lived, ['true none', 'false kept', 'false kept']), 'a hub restarted while a key\'s run went on: the record says a key started it, so its restart lays none of the instance\'s extra arguments; a person\'s keeps them, one from before the rule asks the keys\' list', lived);
  ok(unread === 'false kept', 'RED, a hub that does not read it back: the key\'s run goes on with the instance\'s extra arguments', unread);
}
report();
