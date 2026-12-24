#!/usr/bin/env node
// test-restart-carry-newest.mjs — ⑦ of test-restart-carry, moved here word for word (主开发 r14146 / r15318, a fast row's ten seconds; lane lg-providers):
// THE NEWEST ACT WINS (r15131, r15159, r15186): the sign-in card's login; a move the person pressed for this conversation over an account saved before;
// the pool's line and its model only on the pool's account; a picked account that is signed out, and signed in later; a model picked since the fallback
// began; the page's asked-again create; a stale id. The scene and its rig are the one world's (scripts/restart-carry-world.mjs over
// scripts/live-run-world.mjs): the REAL page doors, the REAL end and the REAL create in one process, nothing spawned.
//   RED beside each: the form of daa03e563, and what r15159 / r15186 changed, taken back one by one.
// Run: node scripts/test-restart-carry-newest.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { say, cry, quiet, until, read, M, ACCOUNTS, SUB, CWD, DEFAULTS, creator, flag, startOf, wsDoor, CV, MA, SL, methods, AGENTS, page, CID, RUN, frameOf, viewOn, DOORS, pressed, wantOf, same, ruleBy, OPUS, SON, load, install, rowOf, life, POOLED } from './restart-carry-world.mjs';
const { ok, report } = checker({ log: say, err: cry });
let late = 0;
const stays = ruleBy("  if (pools && pools.account !== lands) {", '  if (false) {', 'model-stays');   // daa03e563: the pool's model wherever it lands

say('— ⑦ THE NEWEST ACT WINS (r15131); a carried value says where it came from; a restart asked again is still that restart');
{
  const CARD = methods(anchored(CV, 'excludeWebuiId: ended, statesAccount: true', 'excludeWebuiId: ended', 'the card states no account'), ['_resendWaiting(at) {']);
  const DEAF = methods(anchored(MA, '...(sess.own === true ? { statesAccount: true } : {}), ', '', 'the page does not read whose press it was'), ['_poolColdRestart(sess, poolId) {']);
  const WC = read('src/ws-create.js'), LAID = 'if (carry && carry.effortOrigin) picks.effort.origin', CAN = 'canStart: data.hostId ? null : canStart, serves, argsLeft })', AGAIN = ' restartOf, savedPicks,   // r15131: a restart asked again is still that restart';
  const hintFirst = M.load('src/ws-create.js', anchored(WC, LAID, "if (carry && carry.effortOrigin && picks.effort.origin === 'chosen') picks.effort.origin", 'the page\'s hint speaks first'), 'hint-first');
  const neverAsked = M.load('src/ws-create.js', anchored(WC, CAN, 'canStart: null, serves, argsLeft })', 'the picked account is not asked'), 'never-asked');
  const oneId = M.load('src/ws-handler.js', anchored(read('src/ws-handler.js'), 'ConversationOps.noteRun(activeSessions, requestedKillId, es); ', '', 'the id the page sent is not noted'), 'one-id');
  // a pool's restart of a conversation of its own, on a page: `row` = what the engine's row adds; saved with the conversation since its run began: an account (and a model)
  const byPool = async (row, { account = 'sub-b2', model, agents = AGENTS, creatorMod, over } = {}) => {
    const L = await life({ saved: POOLED, creatorMod, over }), press = (more, who = AGENTS) => (P, run, cid) => { who._poolColdRestart.call(P.app, { backend: 'claude', backendSessionId: cid, serverId: run.id, cwd: CWD, name: RUN.name, mode: 'chat', ...more }, 'pool-p1'); };
    L.save({ account, ...(model ? { model } : {}) });
    const first = await L.restart(press(row, agents)), on = flag(L.run, '--model');
    return { on: first.account || first.none, model: on, then: row.own ? (await L.restart(press({}))).account : undefined };
  };
  const pressedOut = async () => { const L = await life({ saved: POOLED }); L.save({ account: 'sub-out' }); return L.restart(); };
  /** the account picked while it ran is signed out as the pool restarts it by itself, and signed in LATER: where does the next Restart a person presses land? (r15159) */
  const signedLater = async (creatorMod) => {
    const id = `sub-late-${++late}`, who = SUB(id, 'Late Max'); let inNow = false;
    ACCOUNTS[id] = { rec: who.rec, get spawn() { if (!inNow) throw new Error('subscription not logged in: Late Max'); return who.spawn; } };
    const L = await life({ saved: POOLED, creatorMod }); L.save({ account: id });
    const first = (await L.restart((P, run, cid) => DOORS['the pool\'s restart on a page'].press(P, run, cid))).account; inNow = true;
    const then = (await L.restart()).account, after = (await L.restart()).account;
    return { first, then: then === id ? 'the pick' : then, after: after === id ? 'the pick' : after };
  };
  const PUTOFF = "  if (from.account === 'stands-in') out.savedPicks = ", KEPT_MODEL = ', ...(sess.modelKept === true ? { modelKept: true } : {})';
  const applied = ruleBy(PUTOFF, "  if (false) out.savedPicks = ", 'pick-applied'), POOLS = methods(anchored(MA, KEPT_MODEL, '', 'the page takes a move back\'s model for the pool\'s'), ['_poolColdRestart(sess, poolId) {']);
  /** the hub answers the restart's create «that folder is gone»; the person confirms; the page's second create goes to the hub */
  globalThis.__rcarryYes = () => Promise.resolve(true);
  const folderGone = async (src) => {
    const inst = await load(anchored(src, "          showConfirmDialog({\n            title: t('Working directory is gone'),", "          globalThis.__rcarryYes({\n            title: t('Working directory is gone'),", 'the person confirms'));
    const active = new Map(), H = creator(active), cid = CID(), run = await H.create(frameOf(cid)), P = page(inst, wsDoor(active), rowOf(run, cid)), ask = P.app.ws.request; let answer = null;
    P.app.ws.request = (m, cb) => { if (m && m.type === 'create') answer = cb; return ask(m); };
    DOORS['a restart in place'].press(P, run);
    await until(() => P.creates.length === 1 && !active.has(run.id));
    await quiet(async () => { answer({ type: 'error', code: 'cwd-missing', reqId: P.creates[0].reqId, cwd: CWD, message: 'gone' }); await until(() => P.creates.length === 2); });
    return { recreate: !!P.creates[1] && P.creates[1].recreateCwd === true, out: startOf(P.creates[1] ? await H.create(P.creates[1]) : null) };
  };
  const staleId = async (WSH) => {
    const active = new Map(), H = creator(active), door = wsDoor(active, WSH), cid = CID(), run = await H.create(frameOf(cid));
    await quiet(async () => { door.send({ type: 'kill', sessionId: 'sess-before-1', backendSessionId: cid }); await until(() => !active.has(run.id)); });
    return { ended: !active.has(run.id), out: startOf(await H.create(frameOf(cid, { permissionMode: undefined, effort: undefined, accountId: undefined, sessionName: undefined, restartOf: { run: 'sess-before-1', states: [] } }))) };
  };
  const PLACE = 'a restart in place', originOf = (x) => (x.again && x.again.session ? x.again.session._effortOrigin : null);
  const [wall, own, deaf, md, mo, mn, mr, so, sp, sr, ef, er, fg, fr, st, sx] = await Promise.all([
    pressed(install, 'the sign-in card\'s re-send', { press: (P, run, cid) => { viewOn(P, run, cid, { _signinLive: true, _waitingText: 'hello', _resendWaiting: CARD._resendWaiting })._resendWaiting(null); } }),
    byPool({ own: true }), byPool({ own: true }, { agents: DEAF }), byPool({ model: OPUS }, { model: SON }), byPool({ model: OPUS, own: true }, { model: SON }), byPool({ model: OPUS }), byPool({ model: OPUS }, { model: SON, creatorMod: stays }),
    byPool({}, { account: 'sub-out' }), pressedOut(), byPool({}, { account: 'sub-out', creatorMod: neverAsked }), pressed(install, PLACE), pressed(install, PLACE, { creatorMod: hintFirst }),
    folderGone(SL), folderGone(anchored(SL, AGAIN, '', 'the create asked again forgets the run', { count: 3 })), staleId(), staleId(oneId)]);
  ok(wall.out.account === null && wall.out.permission === RUN.permission, 'RED, a sign-in card that states no account: a run with none comes back on the signed-out login it just left, the same wall at each press', wall.out);
  ok(own.on === 'pool-p1' && own.then === 'pool-p1', 'the person moved THIS conversation (its pin, «Move now», its card\'s Allow): the pool, over an account saved before the press — and the pool\'s next restart by itself stays there', own);
  ok(deaf.on === 'sub-b2', 'RED, a page that does not read the mark: the older saved account takes the move back', deaf);
  ok(md.on === 'sub-b2' && md.model === SON && mn.on === 'sub-b2' && mn.model === null, 'a pool\'s restart that names a model, the conversation back on the account picked for it: the saved model, none commanded where none is saved — never the pool\'s', { md, mn });
  ok(mo.on === 'pool-p1' && mo.model === OPUS, '…landed on the pool: the model the pool chose', mo);
  ok(mr.on === 'sub-b2' && mr.model === OPUS, 'RED, a create that keeps the pool\'s model wherever it lands: another provider\'s model on the picked account', mr);
  ok(so.on === 'pool-p1', 'the pool\'s restart, nobody pressing, onto a picked account that is signed out: that account is asked first, the pool stands — the conversation goes on', so);
  ok(/not logged in/.test(String(sp.none || '')), '…a restart the person presses goes to the account picked, refused by name as their own Resume is', sp);
  ok(/not logged in/.test(String(sr.on || '')), 'RED, a create that never asks: nobody pressed, and the conversation is ended for good', sr);
  const [sl, sa, bm, bp] = await Promise.all([signedLater(), signedLater(applied), byPool({ model: OPUS, modelKept: true }, { model: SON }), byPool({ model: OPUS, modelKept: true }, { model: SON, agents: POOLS })]);
  ok(sl.first === 'pool-p1' && sl.then === 'the pick' && sl.after === 'the pick', '…that login signed in later: the next Restart a person presses lands on the account picked, and it stays there', sl);
  ok(sa.first === 'pool-p1' && sa.then === 'pool-p1', 'RED (c661091de), a start that stood in notes the pick as applied: the Restart after the sign-in stays on the pool, the pick is lost', sa);
  ok(bm.on === 'sub-b2' && bm.model === OPUS, 'a move BACK from the fallback names the model the conversation had before it: that model, on the picked account too', bm);
  ok(bp.on === 'sub-b2' && bp.model === SON, 'RED, a page that takes it for the pool\'s own choice: it gives way to the saved model', bp);
  // (r15159, its own readers) «can it start one» is that start's own answer; where the conversation went is said; a run not known
  const LAPSED = ".some((m) => (accounts.serveStateOf(m.id) || {}).state !== 'lapsed')", HELD = '!canStart(now.account, held)', TOLD = 'if (data._pickPutOff && !data.keeperSid) {';
  const signedIn = M.load('src/ws-create.js', anchored(WC, LAPSED, '.length > 0', 'a pool can start with any member signed in'), 'any-signed-in'), anyModel = ruleBy(HELD, "!canStart(now.account, '')", 'any-model'), silent = M.load('src/ws-create.js', anchored(WC, TOLD, 'if (false) {', 'the stand-in is not said'), 'stand-in-silent');
  const heard = async (account, creatorMod) => { const said = [], x = await byPool({}, { account, creatorMod, over: { serverNotice: (key, words, o) => { said.push({ key, words, o }); return 1; } } }); return { on: x.on, said: said.filter((n) => /^pick-put-off-/.test(n.key)) }; };
  const BACK = { model: OPUS, modelKept: true };
  const [lp, lr, kp, kr, hs, hn, hr, hg] = await Promise.all([byPool({}, { account: 'pool-p9' }), byPool({}, { account: 'pool-p9', creatorMod: signedIn }), byPool(BACK, { account: 'pv-mirror' }), byPool(BACK, { account: 'pv-mirror', creatorMod: anyModel }), heard('sub-out'), heard('sub-b2'), heard('sub-out', silent), heard('sub-gone')]);
  ok(lp.on === 'pool-p1', 'a picked pool whose signed-in members\' subscriptions all ended cannot start one: the run\'s pool stands, nobody pressing', lp);
  ok(/inactive subscription/.test(String(lr.on || '')), 'RED, a pool asked only for a member signed in: the start is refused, the conversation is ended for good', lr);
  ok(kp.on === 'pool-p1' && kp.model === OPUS, 'a move back whose picked provider does not serve the conversation\'s own model: the pool stands, on that model', kp);
  ok(/does not serve the model/.test(String(kr.on || '')), 'RED, a rule that asks the provider for any model: refused, the conversation is ended for good', kr);
  ok(hs.on === 'pool-p1' && hs.said.length === 1 && hs.said[0].key.endsWith(':sub-out') && hs.said[0].words.includes(RUN.name) && hs.said[0].words.includes('Old Max') && hs.said[0].o.i18n.params.account === 'Old Max' && hn.said.length === 0, 'a stand-in is SAID, once, by the conversation\'s name and the account\'s; a restart that went to the pick says nothing', { hs, hn });
  ok(hg.on === 'pool-p1' && hg.said.length === 1 && /^.+: the account picked for this conversation was removed — it was restarted where it ran before\. Pick another account for it\.$/.test(hg.said[0].words) && hg.said[0].words.startsWith(RUN.name) && hg.said[0].o.i18n.params.account === undefined, '…one that was removed since is said as removed: no return to it is promised, and no bare id is shown (row B-8604)', hg);
  ok(hr.on === 'pool-p1' && hr.said.length === 0, 'RED, the form before: the conversation stays off the account picked for it and no one is told', hr);
  // 主开发 r15186: A MODEL PICKED SINCE THE FALLBACK BEGAN stands over the one from before it (`at` = saved as the fallback began, null = its record does not say)
  const HAI = 'claude-haiku-4-5', SINCE = 'const since = ask.modelKept === true && r && ', firstWins = ruleBy(SINCE, 'const since = false && ', 'first-model-wins'), anyRow = M.load('src/ws-create.js', anchored(WC, "require('./model-family.js').loginModel(model)", 'true', 'a pool is taken to serve any word'), 'any-word');
  const backOn = async (at, saved, creatorMod, account) => {
    const L = await life({ saved: { ...POOLED, model: SON }, creatorMod });
    L.run.session._poolFallback = { poolId: 'pool-p1', provider: 'pv-mirror', fromModel: OPUS, toModel: 'mirror-1', at: 1, by: 'pool', ...(at === null ? {} : { savedModel: at }) }; L.save({ model: saved, ...(account ? { account } : {}) });
    const x = await L.restart((P, run, cid) => { AGENTS._poolColdRestart.call(P.app, { backend: 'claude', backendSessionId: cid, serverId: run.id, cwd: CWD, name: RUN.name, mode: 'chat', ...BACK }, 'pool-p1'); });
    return `${x.account || x.none} ${flag(L.run, '--model')}`;
  };
  const [sn, sm, su, sv, sb, s1, s2] = await Promise.all([backOn(SON, HAI), backOn(SON, SON), backOn(null, HAI), backOn(SON, 'mirror-1'), backOn(SON, HAI, undefined, 'sub-b2'), backOn(SON, HAI, firstWins), backOn(SON, 'mirror-1', anyRow)]);
  ok(sn === `pool-p1 ${HAI}` && sb === `sub-b2 ${HAI}`, 'a move back, another model picked for the conversation since the fallback began: the picked one, not the one from before it — on the account picked meanwhile too', { sn, sb });
  ok(sm === `pool-p1 ${OPUS}` && su === `pool-p1 ${OPUS}`, '…nothing picked since, or a record that does not say what was saved then: the one from before the fallback', { sm, su });
  ok(sv === `pool-p1 ${OPUS}`, '…picked among the provider\'s own rows, which no login can be commanded with: the one from before the fallback', sv);
  ok(s1 === `pool-p1 ${OPUS}`, 'RED, a rule that never asks what was picked since: the older model takes the pick\'s place', s1);
  ok(s2 === 'pool-p1 mirror-1', 'RED, a create that takes any word for a login\'s: the login is started on the provider\'s own row', s2);
  ok(ef.out.effort === RUN.effort && originOf(ef) === ef.run.session._effortOrigin && originOf(ef) === 'chosen' && ef.frame.spawnOriginHint.effort !== 'chosen', 'the run\'s effort keeps the origin it had, through the page\'s own frame (its hint speaks of what the page resolved: nothing)', { was: ef.run.session._effortOrigin, now: originOf(ef), hint: ef.frame.spawnOriginHint });
  ok(er.out.effort === RUN.effort && originOf(er) === er.frame.spawnOriginHint.effort, 'RED, the test read after the hint: the same effort, said to be the agent\'s own config\'s', { now: originOf(er) });
  ok(fg.recreate && same(fg.out, wantOf()), 'a restart refused for a missing folder, then confirmed: still that restart — the run\'s permission, effort, account and name', fg);
  ok(fr.recreate && fr.out.permission === DEFAULTS.permission, 'RED, a second create that forgets the run it was asked for: the instance\'s bypassPermissions', fr);
  ok(st.ended && same(st.out, wantOf()), 'an end that names an id from before a hub restart: noted under that id too, the restart that names it carries the run\'s values', st);
  ok(sx.ended && sx.out.permission === 'default', 'RED, noted under the hub\'s own id alone: the run is not known to the restart', sx);
}
report();
