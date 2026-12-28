#!/usr/bin/env node
// test-payer-unknown — row B-b189 (主开发 r16615 / r16625), lane hub-loop-stalls: WHERE A POOL'S LINK DOES NOT SAY WHO PAYS, NOBODY IS NAMED,
// AND NO TURN NOBODY TYPED IS STARTED. The link of a pool (its default, or one conversation's own) is the only place that says which account
// a conversation bills. It could not be read (any error but «it is not there»), it is not there with no removal's mark, or it names an
// account the hub does not know: until now the pool's own id, or the default's member, answered in its place — a name with no reading, so
// every look before an automatic turn passed it, and the program went on billing the account its own sign-in names.
//   §1 the one answer over every scene, beside the release's own answer (a copy of its lines)
//   §2 the gate: every reason refused by the one word, before an identity; one item a place; nothing counted
//   §3 the four producers — the stop reminder, the timed continue, the wake of a stopped conversation, the hand-over of kept messages —
//      each through its REAL module, the REAL guard, the REAL pool engine and accounts: nothing is started; the release starts it
//   §4 the lift: test-payer-unknown-lift; how what it held comes to its end: test-payer-unknown-ends
//   §5 a person's press: said in words, in three languages; the pick those words name works; the bulk resume leaves that conversation by
//      name and the others go
//      …and the words of every declared reason say what becomes of its turn; a start that chose the account itself says so
//   §6 readings and walls of such a conversation are filed on no account; the lists name nobody; a sign-in that fails marks nobody
//   §7 a link that still names a REMOVED account (the disk refused to take it away), beside that removal's mark: «no member» on every road,
//      the mark stands, and the pools' round places the conversation (B-54e3 U1c, 主开发 r16656)
//   §8 a running program that keeps the sign-in it started on, and nobody wrote down which (主开发 r18003): a turn nobody typed waits by the same word
//      until that program is another one; the record that would name it not read: until it reads. A person's press goes
// THE CONTROLS are copies of this tree with the release's own lines put back (accounts.js's fall to the default, the engine's fall to the
// pool's id). A link that fails is a PLACED refusal of that one path; every account, token and folder is made up; nothing is spawned.
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { checker } from './lib/check.mjs';
import { REPO, read, sleep, tick, until, ROOT, waitEverySave, SA, AR, GUARD, ROUTES, PRESS, M, ENG, withExports, engNow, engUnasked, disk, quietly, world, scene, guardOf, timedRig,
  wakeRig, words, realLink, CREDS, diskBack } from './lib/payer-world.mjs';   // the ONE world of the two suites
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const engText = read(ENG), accText = read('src/accounts.js');

const pinDeaf = M.load(ENG, withExports(anchored(engText, "  if (d && d.reason === 'pin' && !d.to && (payerUnknownNow(s) || moves)) d.to = memberId;", '', 'a pick of the account the record already names writes nothing')), 'pin-deaf');
const coldDeaf = M.load(ENG, withExports(anchored(engText, '    out.placed = current === memberId && !moves && !payerUnknownNow(s);', '    out.placed = current === memberId && !moves;', 'a pick on a pool that moves nothing while it runs, answered by the record')), 'cold-deaf');
const evictDeaf = M.load(ENG, withExports(anchored(engText, "    const astray = !linkId && told.why === 'nobody' && told.own === true;", '    const astray = false;', 'a sign-in failure leaves a link that names nobody')), 'evict-deaf');
const unreadDeaf = M.load(ENG, withExports(anchored(engText, '    if (!linkId && !astray) { const pu', '    if (false) { const pu', 'a sign-in failure behind a link that was not read goes on')), 'unread-deaf');

const KINDS = {
  'own-error': 'its OWN link names B and answers EIO (the pool\'s default names A)',
  'own-nobody': 'its OWN link names an account the hub does not know',
  'default-error': 'it follows the pool\'s default, and the default\'s link answers EIO',
  absent: 'it follows the pool\'s default, and no link is there (no removal\'s mark)',
};

console.log('§1 THE ONE ANSWER: who pays, over every scene — this tree, and the release\'s own lines beside it');
{
  const answers = (sc) => ({ bill: sc.name(sc.eng.sessionBillingMember(sc.s, sc.P).id), fire: sc.name((sc.eng.fireIdentityFor(sc.s) || {}).key), wall: sc.name(sc.eng.wallKeyFor(sc.s)), unknown: sc.eng.payerUnknownOf(sc.s) });
  const want = { 'own-error': ['unread', true, 'A'], 'own-nobody': ['nobody', true, 'A'], 'default-error': ['unread', false, 'the pool\'s own id'], absent: ['absent', false, 'the pool\'s own id'] };
  for (const kind of Object.keys(KINDS)) {
    const now = await scene(kind), a = answers(now), old = await scene(kind, { release: true }), b = answers(old), [cause, own, was] = want[kind];
    ok(a.bill === 'nobody' && a.fire === 'nobody' && a.wall === 'nobody' && !!a.unknown && a.unknown.cause === cause && a.unknown.own === own && a.unknown.poolId === now.P && a.unknown.pool === 'pool-made-up',
      `§1 ${kind} — ${KINDS[kind]}: nobody is named, and the fact says why (${a.unknown && a.unknown.cause}, ${a.unknown && a.unknown.own ? 'its own link' : 'the pool\'s link'})`, a);
    ok(b.fire === was && b.unknown === null, `§1 ${kind} CONTROL: the release names ${was} as the one who pays, and knows of nothing unsaid`, b);
    await now.heal(); const h = answers(now), whom = kind.startsWith('own') ? 'B' : 'A';
    ok(h.fire === whom && h.unknown === null, `§1 ${kind}: once the link reads, ${whom} pays again and nothing is unknown`, h);
    await old.heal();
  }
  const codes = [];
  for (const code of ['EACCES', 'ESTALE', 'ETIMEDOUT', 'ENOTDIR', 'ELOOP']) { const sc = await scene('own-error', { code }), a = answers(sc); codes.push([code, a.fire, a.unknown && a.unknown.cause, a.unknown && a.unknown.code]); await sc.heal(); }
  ok(codes.every(([c, fire, cause, said]) => fire === 'nobody' && cause === 'unread' && said === c), '§1 every error but «it is not there» is «not read», said by its own code — never the default\'s member', codes);
  // the ordinary cases beside it: a link that is not there follows the default, a conversation with its own link bills it, a removal's mark is its own word
  const W = world(), follower = await scene('plain', { w: W }), pinned = await scene('own', { w: W });
  const f = answers(follower), p = answers(pinned);
  ok(f.fire === 'A' && f.unknown === null && p.fire === 'B' && p.unknown === null, '§1 the ordinary cases stand: no link of its own ⇒ the default\'s member; its own link ⇒ that member', { f, p });
  // a Codex process holds the member it was started on, whatever its pool's link does: it is named; where nothing says what it holds, the link is asked
  const cxHeld = await scene('default-error', { backend: 'codex' }), c2 = answers(cxHeld); await cxHeld.heal();
  const cx = await scene('default-error', { backend: 'codex' }), cxOld = await scene('default-error', { backend: 'codex', release: true });
  cx.s._heldPoolOrigin = cxOld.s._heldPoolOrigin = 'no-start';
  const c1 = answers(cx), c0 = answers(cxOld);
  ok(c2.fire === 'A' && c2.unknown === null, '§1 a Codex process holds its member: it pays, whether its pool\'s link reads or not', c2);
  const c3 = cx.eng.payerUnknownOf(cx.s, { holder: true });
  ok(c1.fire === 'nobody' && !!c1.unknown && c1.unknown.cause === 'unread' && !!c3 && c3.cause === 'held' && c0.fire === 'the pool\'s own id', '§1 a Codex pool whose link does not read, its process\'s member not known: the same answer, and for a turn nobody typed by what that process holds (the release: the pool\'s own id)', { c1, c3, c0 });
  await cx.heal(); await cxOld.heal();
  const thrown = await scene('own'), real = thrown.am.poolCurrentFor;
  thrown.am.poolCurrentFor = () => { throw Object.assign(new Error('a reader that throws'), { code: 'EIO' }); };
  const t = answers(thrown); thrown.am.poolCurrentFor = real;
  ok(t.fire === 'nobody' && !!t.unknown && t.unknown.cause === 'unread', '§1 a reader that throws is «not known» — the closed road, never the pool\'s id', t);
  // B-54e3 U1c (主开发 r16656): WHAT THE LINKS' KEEPER DOES NOT KNOW, handed down this road (nobody asks it yet; the next cut does). A device said it
  // moved the conversation's link and the link was not read since: `linkKnown` answers no member, and reading one off it throws
  const by = async (ask) => { const sc = await scene('own'), am = sc.am, asks = am.poolCurrentFor;
    am.noteDeviceRepoint({ link: sc.own, poolId: sc.P, from: am.subDir(sc.id.B), to: 'sub-elsewhere-0001', at: Date.now() });
    const known = am.linkKnown(sc.P, sc.sid).unknown || 'known'; am.poolCurrentFor = (p, key) => ask(am, p, key);
    const a = answers(sc); am.poolCurrentFor = asks; return { known, ...a }; };
  const kn = await by((am, p, key) => am.linkKnown(p, key).member), fl = await by((am, p, key) => { const k = am.linkKnown(p, key); return k.unknown ? am.linkKnown(p).member : k.member; });
  ok(kn.known === 'reading' && kn.fire === 'nobody' && kn.wall === 'nobody' && !!kn.unknown && kn.unknown.cause === 'unread', '§1 what the keeper does not know names nobody down this road, by the same word', kn);
  ok(fl.known === 'reading' && fl.fire === 'A' && fl.unknown === null, '§1 RED CONTROL: an asker that takes «not known» for «no link of its own» names the default\'s member', fl);
}

console.log('§2 THE GATE: refused by the one word before an identity is asked; one item a place; nothing counted');
{
  const reasons = Object.keys(SA.SPEND_REASONS);
  for (const kind of ['own-error', 'absent']) {
    const sc = await scene(kind), G = guardOf(sc);
    const vs = reasons.map((reason) => [reason, G.g.authorize({ reason, session: sc.s, cid: 'conv-payer', hold: false })]);
    ok(vs.length > 10 && vs.every(([, v]) => v && v.ok === false && v.why === 'payer-unknown' && !v.identity), `§2 ${kind}: every declared reason (${vs.length}, a person's presses with them) is refused by the one word, and no account is named`, vs.filter(([, v]) => !v || v.ok !== false || v.why !== 'payer-unknown').map(([r, v]) => [r, v && v.why]));
    const handed = G.g.authorize({ reason: 'auto-resume', session: sc.s, identity: { key: sc.id.A, name: 'acct-a' }, hold: false });
    ok(handed.ok === false && handed.why === 'payer-unknown', `§2 ${kind}: an identity handed in from an earlier look is not passed under a link that cannot be told now`, handed.why);
    ok(Object.keys(G.charged()).length === 0 && G.todos.items.length === 1 && G.todos.open().length === 1 && /pool-made-up/.test(G.todos.items[0].text), `§2 ${kind}: nothing is counted under any name, and the person has ONE item, naming the pool (${G.todos.items.length})`, { charged: G.charged(), items: G.todos.items.map((i) => i.text) });
    ok(!G.logs.some((l) => /pool-made-up|acct-|Made Up/.test(l)), `§2 ${kind}: no journal line of it carries a name`, G.logs.filter((l) => /pool-made-up|acct-|Made Up/.test(l)));
    await sc.heal();
  }
  const sc = await scene('default-error'), G = guardOf(sc);
  const landing = G.g.authorize({ reason: 'pool-restart', session: sc.s, identity: { key: sc.id.B, name: 'acct-b' }, hold: false });
  ok(landing.ok === true && !!landing.identity && landing.identity.key === sc.id.B, '§2 the pool\'s own restart is judged under the member it HANDS (it lands the conversation there), as before', { ok: landing.ok, why: landing.why || null, identity: landing.identity });
  const wired = sc.eng.spendGuard.authorize({ reason: 'auto-resume', session: sc.s, hold: false });
  ok(wired.ok === false && wired.why === 'payer-unknown', '§2 the engine hands the fact to the hub\'s own guard (its own wiring, not this suite\'s)', wired.why);
  await sc.heal();
  const authText = read('src/spend-authorizer.js');
  const noLine = M.load('src/spend-authorizer.js', anchored(authText, "  if (payerUnknown) return no('payer-unknown',", "  if (false) return no('payer-unknown',", 'the authorizer without its line'), 'no-line');
  const handedFact = { reason: 'auto-resume', identity: null, state: null, payerUnknown: { cause: 'unread', pool: 'pool-made-up' }, now: Date.now() };
  const red = noLine.authorizeUnattendedSpend(handedFact), green = SA.authorizeUnattendedSpend(handedFact);
  ok(green.why === 'payer-unknown' && SA.isHeldWhy(green.why) && red.ok === false && red.why === 'identity-unknown' && !SA.isHeldWhy(red.why), '§2 RED: the authorizer without its line refuses the same turn as «identity-unknown» — a refusal that waits for no lift', { green: green.why, red: red.why });
  const typed = read('src/server/user-input.js');
  ok(!/spendGuard|authorizeSpend|authorizeUnattended/.test(typed), '§2 a message a person types is asked nowhere: the typing road (src/server/user-input.js) names no spend gate');
}

console.log('§3 THE FOUR PRODUCERS, each through its real module: nothing is started; the release\'s lines start it');
// (a) the stop reminder: the real route, one server for every scene
const AGENT = ['vsst', 'payer', 'made', 'up'].join('_');
const stopRig = await (async () => {
  const express = require('express');
  const { SessionStatusManager } = require(path.join(REPO, 'src/session-status.js')), { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js')), { TaskGroupManager } = require(path.join(REPO, 'src/task-groups.js'));
  const dataDir = path.join(ROOT, 'stop-data'), work = path.join(ROOT, 'stop-work'); fs.mkdirSync(dataDir); fs.mkdirSync(work);
  const settings = { 'agents.stopNudgeStaleMinutes': 5, 'agents.stopNudgeCooldownMinutes': 5 }, sessions = new Map(), MIN = 60e3;
  const real = new SessionStatusManager({ dataDir, onChange: () => { } }), status = {};
  for (const k of Object.getOwnPropertyNames(SessionStatusManager.prototype)) if (k !== 'constructor' && typeof real[k] === 'function') status[k] = real[k].bind(real);
  status.get = (k) => { const r = real.get(k); return r ? { ...r, at: Date.now() - 30 * MIN } : r; };   // a board nobody touched for half an hour
  const tasks = new TaskGroupManager({ dataDir, onChange: () => { }, getSetting: (k) => settings[k] }); tasks.create({ title: 'lane', objective: 'o', folders: [work] });
  let cur = null;
  const app = express(); app.use(express.json());
  ROUTES.setupAgentRoutes({ app, activeSessions: sessions, tasks, sessionStatus: status, SessionStatusManager, userTodos: new UserTodoManager({ dataDir, onChange: () => { } }), sessionStatusKey: (s, id) => `${s.backend}:${id}`, serverSetting: (k) => settings[k],
    spendGuard: { nudgeRec: () => null, noteNudge: () => { }, authorize: (q) => cur.g.authorize(q), note: (r) => cur.g.note(r) }, scheduleCtxSync: () => { }, remoteCtxBaseFor: () => null });
  const server = await new Promise((r) => { const sv = app.listen(0, '127.0.0.1', () => r(sv)); });
  return {
    ask: async (sc, G) => {
      const now = Date.now(); cur = G; sessions.clear(); sessions.set(sc.sid, sc.s); real.setByAgent(`${sc.s.backend}:${sc.sid}`, { state: 'working' });
      Object.assign(sc.s, { agentToken: AGENT, cwd: work, _userInputAt: now - 20 * MIN, _bookkeptAt: now - 30 * MIN }); delete sc.s._lastStopNudge;
      const r = await fetch(`http://127.0.0.1:${server.address().port}/api/agent/stop-check`, { headers: { Authorization: 'Bearer ' + AGENT } });
      return (await r.json()).block === true;
    },
    close: () => new Promise((r) => { server.closeAllConnections?.(); server.close(() => r()); }),
  };
})();
const T0 = Date.now();
{
  const producers = {
    'the stop reminder': { kinds: ['own-error', 'own-nobody', 'default-error', 'absent'], go: async (sc, G) => { const block = await stopRig.ask(sc, G); return { started: block }; } },
    'the timed continue': { kinds: ['own-error', 'own-nobody', 'default-error', 'absent'], go: async (sc, G) => { const R = timedRig(sc, G); R.arm(); const n = await R.fire(); return { started: n > 0, stands: (R.ar.statusFor(sc.sid) || {}).armed === true }; } },
    // a stopped conversation has no live link of its own: the account it is held on is the pool, so the pool's default says who pays
    'the wake of a stopped conversation': { kinds: ['default-error', 'absent'], go: async (sc, G) => { const R = wakeRig(sc, G); R.result(); await R.run(10); return { started: R.reopens.length > 0 || R.posts.length > 0, stands: R.owed() === 1 && R.deliver.stashCount(R.cid) === 1, code: (R.waiting() || {}).code || null }; } },
    'the hand-over of kept messages (nobody pressed)': { kinds: ['own-error', 'own-nobody', 'default-error', 'absent'], go: async (sc, G) => { const R = wakeRig(sc, G, { live: true }); R.keep('a kept notice'); const r = await R.view.handOver(sc.sid, { auto: true }); return { started: r.ok === true || R.posts.length > 0, stands: R.deliver.stashCount(R.cid) === 1, code: r.why || null }; } },
  };
  for (const [name, p] of Object.entries(producers)) for (const kind of p.kinds) {
    const now = await scene(kind), G = guardOf(now), a = await p.go(now, G), chargedNow = G.charged(); await now.heal();
    const old = await scene(kind, { release: true }), GO = guardOf(old), b = await p.go(old, GO), chargedOld = GO.charged(); await old.heal();
    const was = kind.startsWith('own') ? 'A' : 'the pool\'s own id';
    ok(a.started === false && a.stands !== false && Object.keys(chargedNow).length === 0 && G.todos.open().length === 1 && (!('code' in a) || a.code === 'payer-unknown'), `§3 ${name}, ${kind}: nothing is started and nothing counted; what waited still waits${a.code ? ` («${a.code}»)` : ''}; the person has one item`, { a, chargedNow, items: G.todos.items.length });
    ok(b.started === true && Object.keys(chargedOld).join() === was && GO.todos.items.length === 0, `§3 ${name}, ${kind} CONTROL: the release starts it, counted under ${was}`, { b, chargedOld });
  }
}

let LANGS = null;   // §5's three dictionaries, for §8
console.log('§5 A PERSON\'S PRESS: refused in words, with the ways on, in three languages; the others of a bulk press go');
{
  const dictOf = (m) => m.default || m.ZH || m.JA || m.dict || m;
  const zh = dictOf(await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)), ja = dictOf(await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href));
  const tr = (d) => (k, p) => { let x = d && typeof d[k] === 'string' ? d[k] : k; for (const [a, b] of Object.entries(p || {})) x = x.split('{' + a + '}').join(String(b)); return x; };
  const T = LANGS = { en: tr(null), zh: tr(zh), ja: tr(ja) };
  const SS = require(path.join(REPO, 'src/stash-summary.js')), SB = require(path.join(REPO, 'src/stopped-by.js')), AW = await import(pathToFileURL(path.join(REPO, 'src/lib/account-wall-words.js')).href);
  // the press itself: the real hand-over, refused by the real guard — its answer is what the page words
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true }); R.keep('a kept notice');
  const r = await R.view.handOver(sc.sid, { pressed: PRESS });
  ok(r.ok === false && r.code === 'spend_refused' && r.why === 'payer-unknown' && r.pool === 'pool-made-up' && R.posts.length === 0 && R.deliver.stashCount(R.cid) === 1, '§5 a press of «hand over» is refused by the one word with its pool; nothing is posted, the notices keep waiting', { r, posts: R.posts.length });
  const say = Object.fromEntries(Object.entries(T).map(([l, t]) => [l, [(SS.handOverRefusalWords(r, t) || {}).text || '', SB.skipWords({ why: 'payer-unknown', pool: r.pool }, t) || '']]));
  const cannot = { en: /cannot tell now which account/, zh: /账号/, ja: /アカウント/ }, door = { en: /on its account chip/, zh: /账号标签上/, ja: /アカウントチップ/ }, later = { en: /end it and resume it/, zh: /就结束它再恢复/, ja: /終了して再開してください/ };
  ok(Object.entries(say).every(([l, xs]) => xs.length === 2 && xs.every((x) => cannot[l].test(x) && door[l].test(x) && later[l].test(x) && /pool-made-up/.test(x) && !/payer-unknown|\{pool\}/.test(x))) && new Set(Object.values(say).flat()).size === 6,
    '§5 «hand over» and the bulk row each say, in English, Chinese and Japanese: VibeSpace cannot tell now which account it would be billed to, and the way on, a pick on its account chip, with what to do where it is for the next restart — never a code', say);
  const rows = Object.fromEntries(Object.entries(T).map(([l, t]) => [l, ['payer', 'payernone'].map((k) => t(SA.DOOR_WORDS[k], { pool: r.pool }))]));
  ok(Object.entries(rows).every(([l, xs]) => xs.every((x) => door[l].test(x) && later[l].test(x) && !/Members & placement|成员与分配方式|メンバーと割り当て/.test(x))) && new Set(Object.values(rows).flat()).size === 6, '§5 the For-you item says the same door, in the three languages', rows);
  ok(/nothing was started/i.test(say.en[0]) && say.en.every((x) => /press again in a moment/i.test(x)), '§5 …that nothing was started, and that a press in a moment may do', say.en);
  // the mark's own test: what the press produces is «not tried», with this reason — in each language, and the engine hands that word for both shapes of the refusal
  const tried = Object.fromEntries(Object.entries(T).map(([l, t]) => [l, AW.claimTestWords({ code: 'not-sent', why: 'payer-unknown', title: 'Made Up Talk' }, { t })]));
  ok(tried.en === 'Your reset mark was not tried: VibeSpace could not tell which account it would be billed to.' && /账号付费/.test(tried.zh) && /アカウントに課金/.test(tried.ja) && !Object.values(tried).some((x) => /payer-unknown|\{why\}/.test(x))
    && engText.includes("rec.refused.why === 'payer-unknown' ? 'payer-unknown' : 'spend'") && engText.includes("'payer-unknown': 'payer-unknown'") && AW.claimTestWords({ code: 'refused', why: 'payer-unknown' }, { t: T.en }) === 'Nothing was sent: it could not be authorized right now.',
    '§5 a reset mark whose one try is refused so says it was not tried, and why, in the three languages; «refused» has no sentence of its own for it: no press produces one', tried);
  // (r16772 (C4)) WHAT BECOMES OF EACH TURN, SAID AS IT IS: every declared reason has its row, and its words are true for its producer
  const reasons = Object.keys(SA.SPEND_REASONS), rowsOf = Object.keys(SA.PAYER_WAITS), KEPT_PRESSES = ['connection-approved', 'outbox-wake-now', 'owner-group-wake', 'browser-handback', 'window-share-request', 'held-deliver'];
  ok(reasons.every((x) => rowsOf.includes(x)) && rowsOf.every((x) => reasons.includes(x)) && rowsOf.every((x) => Object.keys(SA.PAYER_WAIT_WORDS).includes(SA.PAYER_WAITS[x])) && rowsOf.filter((x) => (SA.PAYER_WAITS[x] === 'press') !== (SA.SPEND_REASONS[x].attended === true)).join() === KEPT_PRESSES.join(),
    `§5 every declared reason (${reasons.length}) says what becomes of its turn; «do it again» is said to a press alone, and to each but the six whose words are kept for the next turn: done again, they would go twice`, { none: reasons.filter((x) => !rowsOf.includes(x)), gone: rowsOf.filter((x) => !reasons.includes(x)), press: rowsOf.filter((x) => (SA.PAYER_WAITS[x] === 'press') !== (SA.SPEND_REASONS[x].attended === true)) });
  // …the six as their own producers keep them: the words of a refused wake wait in the stash, a group's in its log
  const KEEPS = { 'connection-approved': ['src/server/connection-engine.js', 'deliver.stashFor(', 1], 'outbox-wake-now': ['src/server/channels-outbound.js', "deliver.stashFor(cid, { source: 'channel-receipt'", 1], 'owner-group-wake': ['src/server/groups-engine.js', "it rides that member's next report", 1], 'browser-handback': ['src/server/browser-handback.js', "deliver.stashFor(cid, { source: 'agent', kind: 'notification', fromName: FROM_NAME, text })", 1], 'window-share-request': ['src/server/window-request.js', '// a refusal loses nothing: the words ride the next turn, and the answer says why it did not wake\n    stash();', 1], 'held-deliver': ['src/server/channels-engine.js', 'cid: target.cid, wake: true }) }); stashed = true;', 2] };
  const loses = KEPT_PRESSES.filter((x) => { const [f, piece, n] = KEEPS[x], text = read(f); return !text.includes(x) || text.split(piece).length - 1 < n; });
  ok(loses.length === 0, '§5 …each of the six keeps its words itself where it is refused', loses);
  ok(SA.payerWaits('peer-message', 'press') === 'press' && SA.payerWaits('auto-resume', 'no such word') === 'turn' && SA.payerWaits('peer-message', true) === 'lift' && SA.payerWaits('codex-reset-credit') === 'skipped'
    && read('src/channels/agents.js').includes("{ kind: 'peer', ...paid, heldMeans: 'press',") && engText.includes("owed: origin === 'user' ? 'press' : false, byHand: origin === 'user' });"), '§5 a sender whose turn ends otherwise than its reason\'s row says so at the ask: a proposal, whose words nothing keeps for the conversation, a reset credit a person pressed for');
  const TRUE_FOR = {
    lift: { en: /it goes on by itself once (the link reads again|VibeSpace can tell who pays)\./i, zh: /它会自己继续。/, ja: /自動で続きます。$/ },
    live: { en: /it goes on by itself once (the link reads again|VibeSpace can tell who pays); if the conversation has ended or VibeSpace was restarted by then, what it carried goes with that conversation’s next turn\.$/i, zh: /它会自己继续；如果到那时.*对话已经结束，或 VibeSpace 重启过，它带来的内容就随.*下一轮一起送到。$/, ja: /自動で続きます。その時までに.*終わっているか、VibeSpace が再起動していれば、.*次のターンで届きます。$/ },   // r16942: the hand-over nobody pressed, whose debt is in memory
    turn: { en: /not started later by itself: what it carried goes with that conversation’s next turn/, zh: /不会自己开始：它带来的内容随/, ja: /自動では始まりません/ },
    press: { en: /Nothing was started: .*do it again/, zh: /什么都没有开始：.*再做一次/, ja: /何も開始していません。.*もう一度行ってください/ }, skipped: { en: /skipped .* not kept: it comes up again when that conversation next stops/, zh: /跳过了.*不会留着/, ja: /見送りました.*残しません/ },
  };
  const itemOf = (reason, owed, name, cause = 'unread') => { const v = SA.authorizeUnattendedSpend({ reason, identity: null, state: null, payerUnknown: { cause, pool: 'pool-made-up', waits: SA.payerWaits(reason, owed, cause) }, now: Date.now() }), x = SA.refusalI18n(v, { sessionName: name }).text; return Object.fromEntries(Object.entries(T).map(([l, t]) => [l, t(x.key, { ...x.params, producer: t(x.params.producer.key) })])); };
  const wrong = [];
  for (const cause of ['unread', 'absent', 'nobody']) for (const reason of reasons) for (const owed of [false, true]) for (const name of ['Made Up Talk', null]) {
    const kind = SA.PAYER_WAITS[reason] === 'turn' && owed ? 'lift' : SA.PAYER_WAITS[reason], x = itemOf(reason, owed, name, cause);
    for (const l of ['en', 'zh', 'ja']) for (const [k, re] of Object.entries(TRUE_FOR)) if (re[l].test(x[l]) !== (k === kind)) wrong.push([cause, reason, owed, l, k, x[l]]);
    if (cause !== 'unread' && !(/Pick an account|pick an account/.test(x.en) && /请给它选一个账号/.test(x.zh) && /アカウントを選んで/.test(x.ja))) wrong.push([cause, reason, 'no way on', x]);
  }
  ok(wrong.length === 0, '§5 the item of each says that and nothing else, where the link did not read and where it names nobody (there with the way on, an account for it), with a name and without, in the three languages', wrong.slice(0, 4));
  { // …and where nobody can say what its running program holds: a restart is the way on, and nothing is promised that a new process does not keep
    const RESTART = { en: /restart (the|that) conversation/i, zh: /重启[这那]个对话/, ja: /(この|その|)会話を再起動/ }, bad = [], own = SA.DOOR_WORDS.payerheld;
    for (const reason of reasons) for (const owed of [false, true]) for (const name of ['Made Up Talk', null]) { const x = itemOf(reason, owed, name, 'held'), lift = SA.payerWaits(reason, owed) === 'lift' && reason !== 'auto-resume'; for (const l of ['en', 'zh', 'ja']) if (!RESTART[l].test(x[l]) || !/pool-made-up/.test(x[l]) || (name && !x[l].includes(name)) || /\{\w+\}/.test(x[l]) || (l !== 'en' && x[l] === x.en) || { en: /goes on by itself/, zh: /会自己继续/, ja: /自動で続きます/ }[l].test(x[l]) !== lift) bad.push([reason, owed, l, x[l]]); }
    ok(bad.length === 0 && Object.entries(T).every(([l, t]) => RESTART[l].test(t(own, { pool: r.pool })) && (l === 'en' || t(own, { pool: r.pool }) !== T.en(own, { pool: r.pool }))), '§5 the item of a conversation whose running program holds nobody knows what: it names the conversation and the pool, says that automatic messages wait and that a restart ends it, in the three languages', bad.slice(0, 3));
  }
  { // …and through the real roads: the stop reminder is skipped; a job's notice with no park of its own goes with the next turn, a parked one is asked again
    const said = async (go, kind = 'own-error') => { const a = await scene(kind), g = guardOf(a); await go(a, g); await a.heal(); return g.todos.items.map((i) => { const x = i.i18n.text; return T.en(x.key, { ...x.params, producer: T.en(x.params.producer.key) }); }).join(' | '); };
    const stopSaid = await said((a, g) => stopRig.ask(a, g)), job = (retry, more = {}) => said(async (a, g) => { const r1 = wakeRig(a, g, { live: true }); await r1.deliver.deliverToConversation(r1.cid, 'a made-up notice', { fromName: 'Background Work', kind: 'notification', spendReason: 'job-notification', ...(retry ? { retry } : {}), ...more }); });
    const alone = await job(null), parked = await job({ producer: 'jobs', meta: { jobId: 'jb-1', jobName: 'nightly' } }), drafted = await job(null, { kind: 'peer', spendReason: 'peer-message', heldMeans: 'press' });
    const woken = await said(async (a, g) => { const r1 = wakeRig(a, g); r1.hook.onReopen = async () => { disk.bad.set(a.dflt, 'EIO'); await tick(); }; r1.result(); await r1.run(10); }, 'default');
    ok(TRUE_FOR.skipped.en.test(stopSaid) && TRUE_FOR.turn.en.test(alone) && TRUE_FOR.lift.en.test(parked) && TRUE_FOR.press.en.test(drafted) && TRUE_FOR.lift.en.test(woken), '§5 …as the real roads file it: the stop reminder skipped, a notice nobody parks with the next turn, a parked one asked again, a proposal\'s message to be sent anew, the words of a wake held after its resume asked again', { stopSaid, alone, parked, drafted, woken });
  }
  await sc.heal(); const r2 = await R.view.handOver(sc.sid, { pressed: PRESS });
  ok(r2.ok === true && R.posts.length === 1, '§5 pressed again once the link reads, the same notices go', { r2, posts: R.posts.length });
}
const noMark = waitEverySave(M.load('src/accounts.js', anchored(read('src/accounts.js'), "if (told.why === 'absent' && this.unplacedOf(id, null)) told.why = 'unplaced';", '', 'a removal\'s mark on the default not read', { count: 2 }), 'no-mark').AccountManager);
for (const Am of [null, noMark]) for (const backend of ['claude', 'codex']) { // …and over a default a removal left its mark on: that account is gone, and known to be — the start picks another as before, and says nothing of it
  const sc = await scene('default', { backend, Am }); fs.unlinkSync(sc.dflt); sc.am._unplace(sc.am.get(sc.P), null, sc.id.A, sc.am.memberProviderOf(sc.id.A)); await tick();
  const r = quietly(() => sc.am.resolveForSpawn(sc.P, backend, { sessionKey: `sess-mark-${backend}`, chooseMember: () => sc.id.B }));
  if (!Am) ok(!!r && !r.hubChose, `§5 a ${backend} start over a default whose account was removed carries nothing: no link failed to say`, { chose: r && r.hubChose });
  else ok(!!(r && r.hubChose), `§5 RED: a ${backend} start that does not read the mark first names its account as if the link had not told`, { chose: r && r.hubChose });
}
for (const E of [engNow, pinDeaf]) { // THE WAY ON WORKS: the person picks, on the chip, the very account the record already names
  const sc = await scene('own-nobody', { E }); sc.am.updatePool(sc.P, { hot: true });
  const before = sc.eng.payerUnknownOf(sc.s), r = quietly(() => sc.eng.setConversationPin(sc.sid, sc.id.B, { by: 'user', quiet: true })); await tick();
  const paid = sc.name((sc.eng.fireIdentityFor(sc.s) || {}).key), after = sc.eng.payerUnknownOf(sc.s);
  if (E === engNow) ok(!!before && r.ok === true && r.placed === true && paid === 'B' && after === null, '§5 a pick on the account chip of the very account the record names writes the link: who pays is known at once', { before, r, paid, after });
  else ok(r.ok === true && r.placed === true && paid === 'nobody' && !!after, '§5 RED: a copy that takes the record\'s word answers «placed» and writes no link — the next look refuses again', { r, paid, after });
}
for (const E of [engNow, coldDeaf]) { // …and where a pool moves nothing while its conversations run, the same pick is for the restart, and says so
  const sc = await scene('own-nobody', { E }), r = quietly(() => sc.eng.setConversationPin(sc.sid, sc.id.B, { by: 'user', quiet: true })); await tick();
  if (E === engNow) ok(r.ok === true && r.placed === false && r.reason === 'applies-at-restart' && r.code === 'cold_pool' && !!sc.s._poolPin && sc.s._poolPin.memberId === sc.id.B, '§5 on a pool that moves nothing while its conversations run, that pick is kept for the restart and says so', { r, pin: sc.s._poolPin });
  else ok(r.ok === true && r.placed === true && !!sc.eng.payerUnknownOf(sc.s), '§5 RED: a copy that takes the record\'s word answers «placed», and the next look refuses again', r);
}
for (const release of [false, true]) { // the resume of every stopped one: one conversation cannot be told, two can
  const W = world({ release }), bad = await scene('own-error', { w: W }), a = await scene('plain', { w: W }), b = await scene('own', { w: W }), G = guardOf(bad), R = timedRig(bad, G);
  for (const x of [bad, a, b]) x.s._stoppedBy = { kind: 'quota', at: T0 - 3600e3, resetsAt: T0 - 60e3, said: 'You\'ve hit your limit' };
  const plan = R.ar.stoppedPlan();
  let rec = R.ar.resumeBatch({ pressed: PRESS }); for (let i = 0; i < 200 && rec && rec.batchId && !rec.done; i++) { await sleep(10); rec = R.ar.batchStatus(rec.batchId); }
  const went = R.sent.map((x) => x.id).sort().join(), others = [a.sid, b.sid].sort().join(), skip = ((rec && rec.skipped) || []).find((x) => x.id === bad.sid) || null;
  if (!release) ok(went === others && plan.eligible.length === 2 && plan.skipped.some((x) => x.id === bad.sid && x.why === 'payer-unknown' && x.pool === 'pool-made-up') && !!skip && skip.why === 'payer-unknown' && skip.pool === 'pool-made-up', '§5 the resume of every stopped one: the conversation that cannot be told is left BY NAME, before the press and in its record; the two others go', { went, plan: plan.skipped, rec });
  else ok(went.split(',').includes(bad.sid), '§5 CONTROL: the release continues that conversation with the others, by the name of the default\'s account', { went, rec });
  await bad.heal();
}

// (r16772 (C3)) A START WHOSE POOL CANNOT SAY WHO PAYS chooses the account itself — and names it in the window that starts
for (const backend of ['claude', 'codex']) {
  for (const kind of ['default-error', 'absent']) {
  const sc = await scene(kind, { backend }), start = (n) => quietly(() => sc.am.resolveForSpawn(sc.P, backend, { sessionKey: `sess-start-${backend}-${n}`, chooseMember: () => sc.id.B }));
  const r = start(1); await sc.heal(); const again = start(2);
  ok(!!r.hubChose && [sc.id.A, sc.id.B].includes(r.hubChose.id) && r.hubChose.name === sc.am.get(r.hubChose.id).name && (backend === 'codex' || (r.hubChose.id === sc.id.B && r.poolTarget === sc.id.B)) && again.hubChose === undefined,
    `§5 a ${backend} start over a default ${kind === 'absent' ? 'that is not there, with no mark of a removal,' : 'that does not read'} carries the account it chose, by name; over one that reads it carries nothing`, { chose: r.hubChose, target: r.poolTarget || null, again: again.hubChose });
  }
}
{
  const create = read('src/ws-create.js'), page = read('src/lib/session-lifecycle.js'), key = 'Started on {name}: pool «{pool}» could not say which account pays, so VibeSpace chose this one.';
  ok(create.includes("...require('./accounts.js').hubChoseSaid(spawnAccount, session._poolPin),")   // what it answers, with a pin and without: test-payer-unknown-ends §4
    && page.includes(`if (msg.billing && msg.billing.hubChose) { try { showToast(t('${key}', {`) && ['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).includes(JSON.stringify(key) + ': "')), '§5 …the answer of the start hands it to the page (never for the account a person pinned), which says it in the three languages');
}
const plainSkip = M.load('src/server/auto-resume.js', anchored(read('src/server/auto-resume.js'), "          if (why === 'payer-unknown') { skip('payer-unknown', null, null, null, (v2 && v2.pool) || null); continue; }   // B-b189: the link stopped answering while the batch ran\n", '', 'the batch without that row'), 'plain-skip');
for (const ARm of [AR, plainSkip]) { // the resume of every stopped one, a link that stops answering WHILE it runs: at the first one's turn the next one's link fails
  const W = world(), a = await scene('own', { w: W }), b = await scene('own', { w: W }), G = guardOf(a);
  const R = timedRig(a, G, { ARm, onSend: (id) => { const x = [a, b].find((y) => y.sid !== id); if (x && R.sent.length === 1) disk.bad.set(x.own, 'EIO'); } });
  for (const x of [a, b]) x.s._stoppedBy = { kind: 'quota', at: T0 - 3600e3, resetsAt: T0 - 60e3, said: 'You\'ve hit your limit' };
  let rec = R.ar.resumeBatch({ pressed: PRESS }); await until(() => { if (rec && rec.batchId && !rec.done) rec = R.ar.batchStatus(rec.batchId); return !rec || !rec.batchId || !!rec.done; }, 1000);
  const first = (R.sent[0] || {}).id, other = first === a.sid ? b.sid : a.sid, row = ((rec && rec.skipped) || []).find((x) => x.id === other) || null;
  if (ARm === AR) ok(R.sent.length === 1 && !!row && row.why === 'payer-unknown' && row.pool === 'pool-made-up', '§5 …and a link that stops answering while the batch runs: that conversation is left by the same name, with its pool', { sent: R.sent.map((x) => x.id), row });
  else ok(R.sent.length === 1 && !!row && row.why === 'refused', '§5 RED: a batch without that row leaves it as «refused», with no way on said', { sent: R.sent.map((x) => x.id), row });
  await a.heal(); await b.heal();
}

console.log('§6 WHAT ARRIVES MEANWHILE: filed on no account, said once; the lists name nobody');
for (const release of [false, true]) {
  const sc = await scene('own-error', { release }), lines = [], keep = console.log, at = Math.floor(Date.now() / 1000) + 3 * 86400;
  const files = () => fs.readdirSync(sc.cacheDir).sort().join(), f0 = files();
  const landed = async () => { for (let i = 0; i < (release ? 600 : 20) && files() === f0; i++) await sleep(5); };   // a reading's file is the writer's: waited for
  console.log = (...x) => lines.push(x.join(' '));
  try { for (const [status, utilization] of [['allowed', 0.4], ['allowed', 0.5], ['rejected', 1], ['allowed', 0.6]]) { sc.eng.recordRateLimitEvent(sc.s, { type: 'rate_limit_event', rate_limit_info: { status, rateLimitType: 'seven_day', utilization, resets_at: at } }); await tick(); } await landed(); } finally { console.log = keep; }
  const said = lines.filter((l) => /is filed nowhere/.test(l));
  if (!release) ok(files() === f0 && said.length === 1 && /its own|own link/.test(said[0]) && !/pool-made-up|acct-/.test(lines.join('\n')), '§6 readings and a refusal of such a conversation change no account\'s file, and the journal says it once, by no name', { f0, now: files(), said });
  else ok(files() !== f0 && files().includes(sc.id.A), '§6 CONTROL: the release files them on the default\'s account — not the one that was billed', { f0, now: files() });
  await sc.heal();
}
for (const release of [false, true]) { // …the Codex road: its reading and its wall
  const sc = await scene('default-error', { backend: 'codex', release }), lines = [], keep = console.log, at = Math.floor(Date.now() / 1000) + 3 * 86400; sc.s._heldPoolOrigin = 'no-start';
  const files = () => fs.readdirSync(sc.cacheDir).sort().join(), f0 = files();
  console.log = (...x) => lines.push(x.join(' '));
  try {
    sc.eng.recordCodexQuotaSignal(sc.s, { type: 'rate_limits_updated', rateLimits: { primary: { used_percent: 30, window_minutes: 300, resets_at: at }, secondary: { used_percent: 40, window_minutes: 10080, resets_at: at } } }); await tick();
    sc.eng.recordCodexQuotaSignal(sc.s, { type: 'task_failed', codexErrorInfo: 'usage_limit_reached', resetsAt: at });
    await (release ? until(() => files() !== f0, 600) : sleep(100));   // a reading's file is the writer's: waited for where one is due
  } finally { console.log = keep; }
  // its process's member is not known either: the reading is dropped by THAT word (B-87fd's, asked first), the wall by this one
  if (!release) ok(files() === f0 && lines.some((l) => /a codex:codex-rate-limits reading is filed nowhere/.test(l)) && lines.some((l) => /a codex usage-limit wall is marked on no account — which account pays is not known/.test(l)) && !/pool-made-up|cx-/.test(lines.join('\n')), '§6 a Codex conversation\'s reading and its wall are filed on no account either, and the journal says so by no name', { f0, now: files(), lines: lines.slice(0, 8) });
  else ok(files() !== f0, '§6 CONTROL: the release files them under the pool\'s own id', { f0, now: files() });
  await sc.heal();
}
{ // …and the two askers a person has for a Codex pool: said by that reason, nothing read, nothing used
  const sc = await scene('default-error', { backend: 'codex' });
  const r = await sc.eng.refreshCodexForPerson({ key: sc.P }), p = sc.eng.resetCreditPreview(sc.P); await sc.heal();
  const p2 = sc.eng.resetCreditPreview(sc.P);
  ok(r.ok === false && r.code === 'payer_unknown' && r.key === sc.P && p.code === 'payer_unknown' && p.canUse !== true && p2.code !== 'payer_unknown', '§6 «read this account now» and the reset credit of a pool that cannot say which account it is on: refused by that reason; once it reads, by their own', { r, p: { code: p.code, error: p.error }, p2: p2.code });
}
{ // THE WIRING of the two producers this suite builds with its own hands
  const hub = read('server.js');
  ok(/auto-resume\.js'\)\.create\(\{[^\n]*payerUnknownOf: \(s\) => payerUnknownOf\(s\), payerOf: \(s\) => payerOf\(s\),/.test(hub) && /deliveryWakeDeps: \(\) => \(\{ spendGuard, identityOf: fireIdentityFor, noMemberOf, payerUnknownOf,/.test(hub), '§6 the hub hands the same fact to the timed continue and to the wake of a stopped conversation (server.js)');
  // …and two seams whose readers ask «if it is a function»: a word lost there is no error anywhere, only a parked message on its old yes, and a limit read on the loop
  ok(/spendStands: \(q\) => spendGuard\.yesStands\(q\),/.test(hub) && /deliveryWakeDeps: \(\) => \(\{[^\n]*\bquotaVerdictFor, quotaVerdictAhead, usageCacheKeyFor,/.test(hub), '§6 the hub hands the deliverer the guard\'s «does that yes still stand», and the wake of a stopped conversation its limit read beside the loop (server.js)');
}
{
  const sc = await scene('own-nobody'); sc.am.poolCurrentFor(sc.P, sc.sid);
  const shown = sc.am.linkShown(sc.P, sc.sid), other = await scene('plain', { w: sc.W }), follows = sc.am.linkShown(sc.P, other.sid);
  ok(shown.id === null && shown.own === true && follows.id === sc.id.A && follows.own === false, '§6 the lists say the same: a link of its own that names nobody known shows nobody — never «follows the default»', { shown, follows });
}

for (const E of [engNow, evictDeaf]) { // A SIGN-IN THAT FAILED behind a link that names nobody: no account is marked, and the link is put on a member again
  const sc = await scene('own-nobody', { E }); sc.am.updatePool(sc.P, { hot: true });
  const marked = [], ev0 = global.__vsEvent; global.__vsEvent = (k, d) => { if (k === 'pool-member-auth-failed') marked.push(d && d.detail); };
  const dflt = sc.am.poolCurrent(sc.P);
  try { quietly(() => sc.eng.notePoolAuthFailure(sc.s, sc.sid, { status: 403, message: 'API Error: 403 permission_error' })); await tick(); } finally { global.__vsEvent = ev0; }
  const now = sc.am.poolCurrentFor(sc.P, sc.sid), got = { marked, now: sc.name(now), dflt: sc.name(sc.am.poolCurrent(sc.P)), said: sc.notices.length };
  if (E === engNow) ok(marked.length === 0 && (now === sc.id.A || now === sc.id.B) && sc.am.poolCurrent(sc.P) === dflt && sc.notices.length === 1 && /pool-made-up/.test(sc.notices[0]), '§6 a sign-in failure behind a link that names no account of this hub: nobody is marked, the default stays, and the conversation\'s own link is put on a member, said once', got);
  else ok(now === null && sc.notices.length === 0, '§6 RED: a copy without it leaves that link on nobody, and says nothing', got);
}
for (const E of [engNow, unreadDeaf]) { // the same failure where the link could not be READ: nobody is marked and nothing is written over a disk that does not answer (wired as the hub is: the record names B, so there was somebody to mark)
  const sc = await scene('own-error', { E }); sc.am.updatePool(sc.P, { hot: true });
  const marked = [], ev0 = global.__vsEvent; global.__vsEvent = (k, d) => { if (k === 'pool-member-auth-failed') marked.push(d && d.detail); };
  try { quietly(() => sc.eng.notePoolAuthFailure(sc.s, sc.sid, { status: 403, message: 'API Error: 403 permission_error' })); await tick(); } finally { global.__vsEvent = ev0; }
  const said = sc.notices.length; await sc.heal(); const got = { marked, said, now: sc.name(sc.am.poolCurrentFor(sc.P, sc.sid)) };
  if (E === engNow) ok(got.now === 'B' && said === 0 && marked.length === 0, '§6 …and behind a link that could not be read nobody is marked and nothing is moved: once it reads, it names what it named', got);
  else ok(said + marked.length > 0, '§6 RED: a copy that goes on marks the account the record names, or says a move', got);
}

console.log('§7 A LINK THAT STILL NAMES A REMOVED ACCOUNT, BESIDE THE REMOVAL\'S MARK: «no member» on every road, until it is placed');
{
  const DS = { id: 'pv-deepseek', kind: 'openai-chat', label: 'DeepSeek', models: [{ id: 'deepseek-chat' }] }, UAF = 'src/server/usage-attribution.js', uaText = read(UAF);
  const uaOpen = (src, tag) => M.load(UAF, anchored(src, '  return { recordUsageAttribution, memberAnswerFor };', '  return { recordUsageAttribution, memberAnswerFor, oneAnswerFor };', 'the one answer, its word with it'), tag);
  const UAN = uaOpen(uaText, 'answer-now'), nowS = () => Math.floor(Date.now() / 1000);
  const reading = (W, id) => fs.writeFileSync(path.join(W.cacheDir, id + '.json'), JSON.stringify({ fetchedAt: Date.now() - 60e3, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: nowS() + 7200 }, sevenDay: { utilization: 0.3, resetsAt: nowS() + 3 * 86400 } }));
  /** B is the pool's only account of its provider and bills the conversation (`dflt`: the pool's default, and the conversation follows it). It is
   *  removed, and the disk refuses to take the link away */
  const left = async ({ AM = null, E = null, UAX = UAN, dflt = false } = {}) => {
    const W = world({ Am: AM, E: E || engNow }), am = W.am, P = W.P, own = new Set([W.id.B]);
    am.setProviderLookup((a) => (own.has(a.id) ? DS : null)); am.updatePool(P, { hot: true }); if (dflt) am.setPoolTarget(P, W.id.B);
    const sc = await scene(dflt ? 'plain' : 'own', { w: W }), at = dflt ? sc.dflt : sc.own, s = Object.assign(sc.s, { cwd: W.root, _turnState: 'idle', _spawnModel: 'sonnet' }), names = () => { try { return W.name(path.basename(realLink(at))); } catch (e) { return e.code; } };
    disk.stuck.add(at); quietly(() => am.remove(W.id.B)); disk.stuck.delete(at); await tick();
    const told = {}, got = { link: names(), named: W.name(am.poolCurrentFor(P, sc.sid, { told })), why: told.why }; await tick();
    const b = sc.eng.sessionBillingMember(s, P); await tick();
    Object.assign(got, { bill: b.slotReason, id: b.id, noMember: !!sc.eng.noMemberOf(s), unknown: sc.eng.payerUnknownOf(s) }); await tick();
    got.ends = await sc.eng.payerAnswers(P, sc.sid); await tick();
    const u = am.get(P).unplaced || {}; got.mark = !!(dflt ? u.default : u.links && u.links[sc.sid]);
    const k = am.linkKnown(P, dflt ? null : sc.sid), l = am.linkShown(P, sc.sid); Object.assign(got, { known: k.nobody || k.unknown, shown: l.id, own: l.own });
    // the cost writer's one answer, and a list's ask of it, in a pool the record has no row of (a mark older than its rows)
    const st = am.slotTransitions, latest = st.latestAt, ua = UAX.create({ activeSessions: W.sessions, accounts: am, usageHistory: { recordAttribution() { } } }); st.latestAt = () => null; await tick();
    try { got.cost = ua.oneAnswerFor(P, sc.sid).why; got.list = ua.oneAnswerFor(P, sc.sid, { shown: true }).why; } finally { st.latestAt = latest; }
    if (dflt) return got;
    // an account of that provider is signed in later: the pools' round, as it runs by itself
    const C = am.createSubscription({ name: 'acct-c' }).id; fs.writeFileSync(path.join(am.subDir(C), '.credentials.json'), CREDS(C), { mode: 0o600 }); own.add(C); reading(W, W.id.A); reading(W, C);
    am.updatePool(P, { members: [W.id.A, C] }); await tick(); quietly(() => { sc.eng._poolAutoLast.clear(); sc.eng._poolSwitchAt.clear(); sc.eng.maybePoolAutoSwitchForPool(P, { force: true }); }); await tick();
    const now = path.basename(realLink(sc.own)); got.placed = now === C ? 'C' : W.name(now); await tick();
    got.over = am.poolCurrentFor(P, sc.sid) === C && !am.unplacedOf(P, sc.sid) && !(((am.get(P).unplaced || {}).links || {})[sc.sid]);
    return got;
  };
  const amWith = (from, to, tag) => waitEverySave(M.load('src/accounts.js', anchored(accText, from, to, tag), tag).AccountManager), engWith = (from, to, tag) => M.load(ENG, withExports(anchored(engText, from, to, tag)), tag);
  const g = await left();
  ok(g.link === 'B' && g.named === 'nobody' && g.why === 'unplaced' && g.bill === 'unplaced' && g.id === null && g.noMember && g.unknown === null, '§7 the link still names the removed account, and the look says «no member», never «not known»', g);
  ok(g.mark && g.ends === true, '§7 asked by every road, the mark stands; whoever waited to know who pays is told: nobody', g);
  ok(g.known === 'unplaced' && g.shown === null && g.own === true && g.cost === 'no-member' && g.list === 'no-member', '§7 the links\' keeper, a list, the cost line and a list\'s ask of it say the same', g);
  ok(g.placed === 'C' && g.over, '§7 an account of its provider signed in: the pools\' round places it there, and the mark is taken down', g);
  const OLD = "    else { try { placed = !!this.get(path.basename(RR.readlink(this.sessionPoolLinkPath(poolId, sessKey)))); } catch (e) { if (!(e && e.code === 'ENOENT')) told.why = 'unread'; } }";
  const AMO = amWith(OLD, "    else { try { RR.readlink(this.sessionPoolLinkPath(poolId, sessKey)); placed = true; } catch (e) { if (e && e.code === 'EINVAL') placed = true; else if (!(e && e.code === 'ENOENT')) told.why = 'unread'; } }", 'mark-by-any-link');
  const r1 = await left({ AM: AMO });
  ok(!r1.mark && r1.bill === 'payer-unknown' && r1.placed !== 'C', '§7 RED, a mark taken down because a link is there: who pays is «not known», and nobody places it', r1);
  const r2 = await left({ AM: amWith("this.unplacedOf(poolId, sessKey) ? 'unplaced' : 'nobody'", "'nobody'", 'link-without-its-mark') });
  ok(r2.why === 'nobody' && r2.ends === false, '§7 RED, the link\'s own answer without its mark: whoever waits for it waits without end', r2);
  const r3 = await left({ E: engWith('    let mark = sid ? accounts.unplacedOf(pid, sid) : null;\n', '    let mark = sid && !sessionHasOwnLink(pid, sid) ? accounts.unplacedOf(pid, sid) : null;\n', 'mark-behind-a-link') });
  ok(r3.bill === 'payer-unknown' && !r3.noMember, '§7 RED, a link that names nobody hides the mark: «not known» again', r3);
  const r4 = await left({ UAX: uaOpen(anchored(uaText, "why: accounts.unplacedShown(pool, sessKey) ? 'no-member' : 'no-row' }", "why: 'no-row' }", 'a list that asks no mark'), 'list-without-mark') });
  ok(r4.cost === 'no-member' && r4.list === 'no-row', '§7 RED, a list that asks no mark: it says «no row» where the cost line says «no member»', r4);
  const r5 = await left({ AM: amWith("noMember({ nobody: mark ? 'unplaced' : 'no-account', own, mark, raw, age })", "noMember({ nobody: 'no-account', own, mark: null, raw, age })", 'keeper-without-mark') });
  ok(r5.known === 'no-account' && r5.bill === 'unplaced', '§7 RED, the keeper without the mark: its word is another than the look\'s', r5);
  // the pool's default the same: its link still names the removed account
  const d = await left({ dflt: true }), dr = await left({ dflt: true, E: engWith("(told.why === 'absent' || (told.why === 'nobody' && !told.own))", "told.why === 'absent'", 'default-gone-alone') });
  ok(d.bill === 'unplaced' && d.mark && d.ends === true && d.known === 'unplaced' && d.cost === 'no-member' && d.list === 'no-member', '§7 a pool\'s default whose link still names the removed account: its followers have no member, by the same word on each road', d);
  ok(dr.bill === 'unplaced' && dr.ends === false, '§7 RED, a default judged gone only where its link is: whoever waits for it waits without end', dr);
  // what stands there is no link at all: not read, and it takes no mark down
  const odd = async (AM) => {
    const W = world({ Am: AM }), am = W.am; am.setProviderLookup((a) => (a.id === W.id.B ? DS : null)); const sc = await scene('own', { w: W }); quietly(() => am.remove(W.id.B)); await tick();
    fs.mkdirSync(sc.own); await tick(); const b = sc.eng.sessionBillingMember(sc.s, W.P), cause = b.unknown && b.unknown.cause; await tick(); fs.rmdirSync(sc.own); await tick();
    return { reason: b.slotReason, cause, then: sc.eng.sessionBillingMember(sc.s, W.P).slotReason };
  };
  const o = await odd(null), or = await odd(AMO);
  ok(o.reason === 'payer-unknown' && o.cause === 'unread' && o.then === 'unplaced', '§7 a folder in the link\'s place is «not read»; once it is gone, the removal\'s mark still says «no member»', o);
  ok(or.then !== 'unplaced', '§7 RED, the mark taken down by it: the conversation is taken for a follower of the default', or);
}

console.log('§8 A RUNNING PROGRAM KEEPS THE SIGN-IN IT STARTED ON, AND NOBODY WROTE DOWN WHICH: a turn nobody typed waits, and is not counted on the account the link names today');
{
  const attended = (x) => SA.SPEND_REASONS[x].attended === true, AUTO = Object.keys(SA.SPEND_REASONS).filter((x) => !attended(x)), PRESSES = Object.keys(SA.SPEND_REASONS).filter(attended);
  /** its program started on B before anything was written down (a stand-in: nothing here can know it); the pool's link names A now */
  const old = async (E = null) => { const sc = await scene('plain', { backend: 'codex', ...(E ? { E } : {}) }); sc.s.createdAt = 1000; return sc; };
  const ask = (G, sc, o = {}) => quietly(() => G.g.authorize({ reason: 'job-notification', session: sc.s, sessionId: sc.sid, sessionName: sc.s.name, hold: false, ...o }));
  /** the conversation is ended and resumed: another process, whose start is written down */
  const restarted = (sc) => { sc.sessions.delete(sc.sid); const s = { ...sc.s, _webuiId: sc.sid + '-again', createdAt: Date.now(), _heldPoolMember: sc.id.B, _heldPoolOrigin: null }; sc.sessions.set(s._webuiId, s); return s; };
  {
    const sc = await old(), of = (s, how) => quietly(() => sc.eng.payerUnknownOf(s, how)), u = of(sc.s, { holder: true }), G = guardOf(sc), autos = AUTO.map((reason) => [reason, ask(G, sc, { reason, cid: 'conv-old' })]);
    ok(!!u && u.cause === 'held' && u.own === true && of(sc.s) === null && of({ ...sc.s }, { holder: true }) === null && of({ ...sc.s, _heldPoolMember: sc.id.B }, { holder: true }) === null, '§8 who pays for a turn of it nobody can say; a conversation that is still to be started bills what the link names, and one whose start was written down that account', { u });
    const presses = PRESSES.map((reason) => [reason, ask(G, sc, { reason })]), restart = ask(G, sc, { reason: 'pool-restart', identity: { key: sc.id.B, name: 'cx-b' } }), pressed = ask(G, sc, { reason: 'codex-reset-credit', byHand: true });
    ok(autos.length > 5 && autos.every(([, v]) => v.ok === false && v.why === 'payer-unknown' && !v.identity) && Object.keys(G.charged()).length === 0, `§8 each of the ${autos.length} reasons nobody typed is refused by the one word, names no account and counts nothing`, autos.filter(([, v]) => v.why !== 'payer-unknown').map(([x, v]) => [x, v.why]));
    ok(presses.length > 5 && presses.every(([, v]) => v.ok === true) && restart.ok === true && pressed.ok === true, '§8 a person\'s press goes, and so does a restart, which lands on an account of its own', { presses: presses.filter(([, v]) => !v.ok).map(([x, v]) => [x, v.why]), restart: restart.why, pressed: pressed.why });
    const items = G.todos.open(); ok(items.length === 1 && /Made Up Talk/.test(items[0].text) && /restart/i.test(items[0].text) && /pool-made-up/.test(items[0].text), '§8 the person has ONE item: which conversation, of which pool, and that a restart of it ends the wait', items.map((i) => i.text));
    const deaf = M.load('src/server/spend-guard.js', anchored(read('src/server/spend-guard.js'), 'u = payerUnknownOf(s, { holder: !pressed(reason, byHand) }) || null;', 'u = payerUnknownOf(s, { holder: true }) || null;', 'a press asked as nobody\'s'), 'press-unsaid'), GD = guardOf(sc, { G: deaf }), x = ask(GD, sc, { reason: PRESSES[0] });
    ok(x.ok === false && x.why === 'payer-unknown', '§8 RED (the guard does not say that a person pressed): the press waits for a restart too', x.why);
    const bulk = (g, reason = 'bulk-resume') => { const v = quietly(() => g.g.authorizeBatch({ reason, items: [{ session: sc.s, sessionId: sc.sid, sessionName: sc.s.name }] })); return v.ok ? 'goes' : v.why; };
    const lost = guardOf(sc, { G: M.load('src/server/spend-guard.js', anchored(read('src/server/spend-guard.js'), 'pu = nm ? null : payerUnknownFact(it.session || null, reason);', 'pu = nm ? null : payerUnknownFact(it.session || null);', 'a bulk press asked as nobody\'s'), 'bulk-unsaid') });
    ok(bulk(G) === 'goes' && bulk(G, 'auto-resume') === 'payer-unknown', '§8 a person\'s bulk resume takes it along, and several asked at once that nobody pressed for wait', { bulk: bulk(G), several: bulk(G, 'auto-resume') });
    ok(bulk(lost) === 'payer-unknown', '§8 RED (the bulk press loses its reason on the way): it waits for a restart too', bulk(lost));
  }
  { // as it was: it goes, and is counted on the account the link names
    const sc = await old(engUnasked), G = guardOf(sc), v = ask(G, sc, { hold: true }); if (v.ok) G.g.note({ reason: 'job-notification', session: sc.s, identity: v.identity, hold: v.hold });
    ok(v.ok === true && words(G.charged()) === words({ A: 1 }), '§8 RED (nobody asks what it holds): the turn goes, and is counted on A, while its program was started on B', { why: v.why, charged: G.charged() });
  }
  { // the wait and its end, through the real producers
    const sc = await old(), G = guardOf(sc), T8 = timedRig(sc, G), R = wakeRig(sc, G, { live: true }); T8.arm(); const n = await T8.fire();
    R.deliver.registerOwedWake('test', { render: () => ({ text: 'a made-up wake', kind: 'peer', fromName: 'Tester' }) }); R.deliver.parkOwedWake(R.cid, { producer: 'test', key: 'k', retryInMs: 1000, reason: 'paced', meta: { name: 'Made-up worker' } }); await R.run(5000);
    const held = { continued: n, armed: (T8.ar.statusFor(sc.sid) || {}).armed === true, posts: R.posts.length, says: R.asked.join() }, reads = disk.asked.length;
    for (let i = 0; i < 3; i++) await G.look(); await R.run(60e3);
    ok(held.continued === 0 && held.armed && held.posts === 0 && held.says === 'payer-unknown' && R.posts.length === 0 && disk.asked.length === reads && G.open() === 1, '§8 a timed continue and a message of another conversation wait; while its program runs no link is read for it, and the one item stands', { held, reads: disk.asked.length - reads, open: G.open() });
    const typed = await R.deliver.deliverToConversation(R.cid, 'words of a person', { kind: 'peer', fromName: 'You', spendReason: 'owner-channel-send' });
    ok(typed.ok === true && R.posts.length === 1 && Object.keys(G.charged()).length === 0, '§8 a person\'s own message goes meanwhile', { typed, posts: R.posts.length, charged: G.charged() });
    const s = restarted(sc); await G.look(); await until(() => G.open() === 0, 100); for (let i = 0; i < 40 && R.posts.length < 2; i++) { await R.run(1500); await sleep(2); }   // (half a minute lies between two posts)
    ok(R.posts.length === 2 && /a made-up wake/.test(R.posts[1].text) && G.open() === 0 && G.looks().length === 0 && words(G.charged()) === words({ B: 1 }) && sc.eng.payerUnknownOf(s, { holder: true }) === null, '§8 its next process ends the wait: the message goes once, counted on the account that process was started on, and the item is closed', { posts: R.posts.length, open: G.open(), looks: G.looks().length, charged: G.charged(), asked: R.asked });
  }
  { // a timed continue asks once, not at each beat of its clock, and ends with the program it waited for: its item says to do it again, never that it goes on by itself (主开发 r18241)
    const waited = async (ARm, Gm = null, swept = false) => {
      const lines = [], sc = await old(); sc.s.claudeSessionId = sc.s.backendSessionId = 'conv-timed'; const G = guardOf(sc, Gm ? { G: Gm } : {}), T8 = timedRig(sc, G, { ARm, more: { log: (l) => lines.push(String(l)) } }), own = G.g.authorize; let asks = 0; G.g.authorize = (o) => { asks++; return own(o); };
      T8.arm(); await T8.fire(); const first = asks; for (let i = 1; i < 5; i++) { quietly(() => T8.ar.tick(Date.now() + 60e3 + AR.GRACE_MS + i * 30e3)); await tick(); }
      const x = G.todos.open()[0].i18n.text, item = Object.fromEntries(Object.entries(LANGS).map(([l, t]) => [l, t(x.key, { ...x.params, producer: t(x.params.producer.key) })]));
      const beats = asks - first, on = () => (T8.ar.statusFor(sc.sid) || {}).armed === true, armed = on(); restarted(sc); if (swept) quietly(() => T8.ar.tick(Date.now() + 60e3 + AR.GRACE_MS + 4.5 * 30e3)); await G.look(); await until(() => G.open() === 0, 100); quietly(() => T8.ar.tick(Date.now() + 60e3 + AR.GRACE_MS + 5 * 30e3)); await tick();
      const o = { first, beats, armed, after: on(), sent: T8.sent.length, asks: asks - first - beats, open: G.open(), item, ended: lines.filter((l) => /ended while its continue was held \(payer-unknown\): the continue ends with it, nothing was sent$/.test(l)).length }; if (typeof T8.ar.stop === 'function') T8.ar.stop(); return o;
    };
    const w = await waited(AR), wx = await waited(M.load('src/server/auto-resume.js', anchored(read('src/server/auto-resume.js'), " || (lift === 'payer-unknown' && asked.unsaid === 'held')", '', 'a continue that asks at each beat'), 'asks-each-beat'));
    ok(w.first === 1 && w.beats === 0 && w.armed && w.after === false && w.sent === 0 && w.asks === 0 && w.open === 0, '§8 a timed continue of it is refused once: the next beats of its clock ask nothing while that program runs; the conversation is started again, and what waited for the old program ends with it: nothing sent, no item left', w);
    const AGAIN = { en: /Nothing was started: restart the conversation, then do it again/, zh: /什么都没有开始：请先重启这个对话，然后再做一次/, ja: /もう一度/ }, SELF = { en: /by itself/, zh: /会自己继续/, ja: /自動で続きます/ }, again = (o) => ['en', 'zh', 'ja'].map((l) => (AGAIN[l].test(o.item[l]) && !SELF[l].test(o.item[l]) ? 'again' : SELF[l].test(o.item[l]) ? 'by itself' : '?')).join();
    ok(again(w) === 'again,again,again' && w.ended === 1, '§8 …its item says so in the three languages, restart it and do it again; the journal has one line where it ended', { item: w.item, ended: w.ended });
    const swept = await waited(AR, null, true); ok(swept.ended === 1 && swept.after === false && swept.sent === 0, '§8 …and one line where its clock finds the conversation gone before the lift does', swept);
    const wp = await waited(AR, M.load('src/server/spend-guard.js', anchored(read('src/server/spend-guard.js'), 'if (pu) pu.waits = A.payerWaits(waitsAs, owed, pu.cause);', 'if (pu) pu.waits = A.payerWaits(waitsAs, owed);', 'an ending that knows no cause'), 'ending-no-cause'));
    ok(again(wp) === 'by itself,by itself,by itself' && wp.sent === 0, '§8 RED (the ending does not hear the cause): the item promises that it goes on by itself after the restart, and nothing goes', { item: wp.item, sent: wp.sent });
    ok(wx.beats === 4, '§8 RED (kept for no lift): asked and refused again at each beat, half a minute apart, for as long as that program runs', wx);
  }
  { // it ends and nobody resumes it
    const sc = await old(), G = guardOf(sc); sc.s.claudeSessionId = sc.s.backendSessionId = 'conv-gone'; ask(G, sc); sc.sessions.delete(sc.sid); for (let i = 0; i < 9; i++) await G.look(); const nine = G.open(); await G.look();
    ok(nine === 1 && G.open() === 0 && G.looks().length === 0, '§8 its program ends and nobody resumes the conversation: five minutes later nothing is looked at for it and its item is closed', { nine, open: G.open(), looks: G.looks().length });
  }
  { // the record that names it is not read now
    const ST = require(path.join(REPO, 'src/slot-transitions.js')), sc = await scene('plain', { backend: 'codex' }), G = guardOf(sc), lost = await old(), GL = guardOf(lost), hold = (x) => { const st = x.am.slotTransitions, own = st.all; st.all = () => { throw Object.assign(new Error('a placed refusal'), { code: ST.LEDGER_HELD }); }; return () => { st.all = own; }; };
    const back = hold(sc), v = ask(G, sc), said = (G.todos.open()[0] || {}).text || ''; await G.look(); const still = G.open(); back(); await G.look(); const v2 = ask(G, sc);
    ok(v.why === 'payer-unknown' && v.payerCause === 'moves' && /the record of pool "pool-made-up"'s moves/.test(v.detail) && !/restart/i.test(said) && still === 1 && G.open() === 0 && v2.ok === true && v2.identity.key === sc.id.A, '§8 the record of the pool\'s moves is not read: the same word, and no restart is asked for; it reads again, the wait is over, and the account it names pays', { v: [v.why, v.payerCause, v.detail], said, still, open: G.open(), v2: v2.why });
    const again = hold(lost), w = ask(GL, lost); again(); await GL.look(); const w2 = ask(GL, lost);
    ok(w.payerCause === 'moves' && w2.why === 'payer-unknown' && w2.payerCause === 'held' && GL.open() === 1, '§8 …it reads again and names nobody: asked once more, and refused by that', { w: w.payerCause, w2: [w2.why, w2.payerCause], open: GL.open() });
  }
}

await stopRig.close();
diskBack();
report();
