#!/usr/bin/env node
// test-pool-never-bill-engine-restarts — test-pool-never-bill-engine's resume line block, its later legs, moved word for word, in their
// old order (B-7e49, 主开发 r11415; lane bl-tests-a, 2026-12-12): a failed resume and a failed end, a move judged and charged where it
// lands, the cap, a page's restart while the hub's place waited, a window that no longer addresses it, the carry, a member that left,
// a joined place, a person's Terminate in the window, the reopen in flight, the cross move refused and its move undone, a link another
// writer moved, the person's pins, a move that names no model, the carry's sweep, the cross-provider move with no page, the uncounted
// door, and the stand-in rule. They read the helpers and the block's head (the resume line, its road, the hub's restart lines) from
// the one world scripts/pool-never-bill-world.mjs, and keep their own census of their own patched copies.
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { copiesCensus } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { require, REPO, fail, pass, ck, quietSync, S, LIVE, PAYING, ENG_REL, engMod, OPUS, M, onLink, engText, holder, cold, conv, target, countOfKey, countOf, until, sceneWorld, roadSaid, roadDecided, factWords, page, restartedSaid } from './pool-never-bill-world.mjs';   // THE ONE WORLD of the suite and its fast twin (B-7e49, 主开发 r11415)

console.log('㉔ the resume line block: its later legs (moved from test-pool-never-bill-engine)');
{
  // a failed resume: no «restarted», its own line; a failed end: the count released, nothing said
  { const w = cold(engMod, { road: { resumeOk: false } }), sid = 'sess-rs-nores'; conv(w, sid);
    quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); await until(() => holder.road.reopened.length > 0); await until(() => w.notices.some((n) => /-notFinished-/.test(n.key)));
    ck('㉔ a FAILED resume: «restarted» is never said; the conversation\'s own line says it was not resumed by itself', !restartedSaid(w) && w.notices.some((n) => /-notFinished-\d+$/.test(n.key)), w.notices.map((n) => n.key)); }
  { const w = cold(engMod, { road: { endOk: false } }), sid = 'sess-rs-noend'; conv(w, sid); const c0 = countOf(w, sid);
    quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); await until(() => holder.road.ended.length > 0);
    await until(() => !w.sessions.get(sid)?._heldRestartAskedAt, 3000);   // the exit's bound (300 ms here) passed: nothing resumed, the stamp cleared
    const said = w.notices.filter((n) => /^pool-restart-/.test(n.key));
    ck(`㉔ a FAILED end (its exit never seen): nothing resumed, the count released (${c0} → ${countOf(w, sid)}), the conversation runs on, its line says the move waits (its program could not be ended now: r5961 (f)) and its carry is taken back`,
      holder.road.reopened.length === 0 && countOf(w, sid) === c0 && w.sessions.has(sid) && said.length === 1 && /-waitsEnd-\d+$/.test(said[0].key) && !w.eng._crossPlacementOwed.has('c-' + sid), w.notices.map((n) => n.key)); }
  // WHERE IT LANDS: a cross-provider move off a member billing paid overage, its link still naming that member
  { const w = cold(engMod, { scene: { D: PAYING, Q: LIVE } }), sid = 'sess-rs-lands'; conv(w, sid);
    if (w.am.poolCurrentFor(w.P, sid) !== w.id.D) w.am.ensureSessionPoolLink(w.P, sid, w.id.D, { why: 'test' });
    const r = quietSync(() => w.eng.sendColdRestart(w.P, target(sid, { to: w.id.Q, model: 'deepseek-chat' })));
    await until(() => holder.road.reopened.length > 0);
    ck('㉔ a move is JUDGED AND CHARGED WHERE IT LANDS: off a member billing paid overage onto a free one (the link still naming the one it leaves) it goes — ended and resumed on its model',
      r.hub.length === 1 && holder.road.ended.join() === sid && (holder.road.reopened[0] || {}).model === 'deepseek-chat' && countOfKey(w, w.id.Q) === 1, { r, re: holder.road.reopened });
    const onLink = M.load(ENG_REL, anchored(anchored(engText, "    const landsOn = t.to || linkMemberOf(s);", "    const landsOn = linkMemberOf(s);", 'where it lands (the door)'),
      "  const landsNow = (t.to && (typeof t.go === 'function' || t.model)) ? t.to : (linkMemberOf(s) || t.to);", "  const landsNow = linkMemberOf(s);", 'where it lands (its start)'), 'restart-judged-on-link');
    const w2 = cold(onLink, { scene: { D: PAYING, Q: LIVE } }), sid2 = 'sess-rs-lands2'; conv(w2, sid2); if (w2.am.poolCurrentFor(w2.P, sid2) !== w2.id.D) w2.am.ensureSessionPoolLink(w2.P, sid2, w2.id.D, { why: 'test' });
    quietSync(() => w2.eng.sendColdRestart(w2.P, target(sid2, { to: w2.id.Q, model: 'deepseek-chat' }))); await until(() => w2.notices.some((n) => /-waitsOverage-\d+$/.test(n.key)));
    ck('㉔ RED: a door judging the LINK (the member it leaves) refuses the very move off paid overage — nothing ended, its line names the overage setting', holder.road.ended.length === 0 && w2.notices.some((n) => /-waitsOverage-\d+$/.test(n.key)), w2.notices.map((n) => n.key)); }
  // at the cap: refused AT ITS START (its place taken, nothing ended), said once an episode
  { const w = cold(), sid = 'sess-rs-cap'; conv(w, sid); const to = w.am.poolCurrentFor(w.P, sid);
    for (let i = 0; i < 400 && countOf(w, sid) < 30; i++) w.eng.spendGuard.note({ reason: 'pool-restart', session: null, identity: { key: to, name: to }, hold: null });
    quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); await until(() => w.notices.some((n) => /-waitsHour-\d+$/.test(n.key)));
    ck('㉔ AT THE CAP the restart is refused at its own start and NOTHING is killed: the conversation stays, the hub ended nothing, its line says the move waits (this hour\'s limit)',
      holder.road.ended.length === 0 && holder.road.reopened.length === 0 && w.sessions.has(sid) && !w.sessions.get(sid)._heldRestartAskedAt && w.notices.some((n) => /-waitsHour-\d+$/.test(n.key)), { notices: w.notices.map((n) => n.key) });
    quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); await until(() => false, 150);
    ck(`㉔ …and the wait is said ONCE per episode, never at every pass of the pool (${w.notices.filter((n) => /-waitsHour-/.test(n.key)).length} line after two passes)`, w.notices.filter((n) => /-waitsHour-/.test(n.key)).length === 1 && holder.road.ended.length === 0); }
  // 主开发 r5915: a conversation a PAGE restarted while the hub's place still waited — its start does nothing: one restart, one count
  { const w = cold(engMod, { road: { maxStarts: 1, perAskerMax: 5 } }), a = 'sess-rs-q1', b = 'sess-rs-q2';
    conv(w, a); const sb = conv(w, b); const cb0 = countOf(w, b);
    let release = null; holder.road.reopen = (item, o) => new Promise((res) => { holder.road.reopened.push({ key: item.sessionKey }); release = () => res({ ok: true }); });
    quietSync(() => w.eng.sendColdRestart(w.P, [...target(a), ...target(b)]));
    await until(() => holder.road.reopened.length === 1);
    w.sessions.delete(b); w.sessions.set('sess-rs-q2-page', { ...sb, _webuiId: 'sess-rs-q2-page', clients: new Map() });   // the page restarted it: the old process gone, its resumed one live
    w.eng.spendGuard.note({ reason: 'pool-restart', session: null, identity: { key: w.am.poolCurrentFor(w.P, b), name: 'x' }, hold: null });   // …and the page's restart was counted at its ask
    release(); await until(() => false, 200);
    ck(`㉔ a conversation a PAGE restarted while the hub's place waited: the place's start does nothing — the hub ended only the first (${holder.road.ended.join(',')}) and resumed it alone; the one member both land on counts the two restarts once each (${cb0} → ${countOf(w, b)}: the hub's of the first, the page's of the second — the waiting place none)`,
      holder.road.ended.join() === a && holder.road.reopened.length === 1 && countOf(w, b) === cb0 + 2, { ended: holder.road.ended }); }
  // 主开发 r5961 (a): the live window must STILL ADDRESS this conversation at the place's start — a clear while it waited: nothing done
  const clearScene = async (E) => { const w = cold(E, { road: { maxStarts: 1, perAskerMax: 5 } }), a = 'sess-rs-c1', b = 'sess-rs-c2';
    conv(w, a); const sb = conv(w, b); const cb0 = countOf(w, b);
    let release = null; holder.road.reopen = (item) => new Promise((res) => { holder.road.reopened.push({ key: item.sessionKey }); release = () => res({ ok: true }); });
    quietSync(() => w.eng.sendColdRestart(w.P, [...target(a), ...target(b)]));
    await until(() => holder.road.reopened.length === 1);
    sb.claudeSessionId = 'c-' + b + '-cleared';   // the person cleared it: the same window now holds ANOTHER conversation
    release(); await until(() => holder.road.ended.length > 1, 300);
    return { w, a, b, cb0, ended: holder.road.ended.slice() }; };
  { const c = await clearScene(engMod);
    ck(`㉔ (r5961 (a)) a window that no longer addresses the conversation (cleared while its place waited): its start does nothing — the hub ended only the first (${c.ended.join(',')}), the cleared window runs on; the member both are on counts the first's restart alone (${c.cb0} → ${countOf(c.w, c.b)})`,
      c.ended.join() === c.a && c.w.sessions.has(c.b) && countOf(c.w, c.b) === c.cb0 + 1, { ended: c.ended });
    const noJudge = M.load(ENG_REL, anchored(engText, "  if (t.backendSessionId && require('../claude-lock-capture.js').addressableId(s) !== t.backendSessionId) { waited('its window holds another conversation'); return { ok: false, why: 'its window now holds another conversation (a clear or a fork)' }; }", '  void 0;', 'the window still addresses it'), 'restart-no-window-judge');
    const r = await clearScene(noJudge);
    ck(`㉔ RED: a start that does not judge the window again ends the person's CURRENT conversation (${r.ended.join(',')})`, r.ended.includes(r.b), { ended: r.ended }); }
  // row B-34bd: a FORK of it that waits for its first message shows its id until then, and the hub starts nothing beside it: nothing is ended for a start it would refuse
  const forkScene = async (E) => { const w = cold(E, { road: { maxStarts: 1, perAskerMax: 5 } }), a = 'sess-rs-f1', b = 'sess-rs-f2'; conv(w, a); const sb = conv(w, b), cb0 = countOf(w, b);
    let release = null; holder.road.reopen = (item) => new Promise((res) => { holder.road.reopened.push({ key: item.sessionKey }); release = () => res({ ok: true }); });
    quietSync(() => w.eng.sendColdRestart(w.P, [...target(a), ...target(b)])); await until(() => holder.road.reopened.length === 1);
    w.sessions.set('sess-rs-f3', { ...sb, _webuiId: 'sess-rs-f3', clients: new Map(), _forkRequested: true, _forkSourceId: 'c-' + b, forkedFrom: [] });   // forked while its place waited
    release(); await until(() => holder.road.ended.length > 1, 300);
    return { w, a, b, counted: countOf(w, b) - cb0, ended: holder.road.ended.slice() }; };
  { const c = await forkScene(engMod);
    ck(`㉔ (row B-34bd) a conversation whose fork waits for its first message is not ended by its place's start (ended: ${c.ended.join(',')}), and nothing is counted for it (the member both are on counts the first's restart alone: ${c.counted})`, c.ended.join() === c.a && c.w.sessions.has(c.b) && c.counted === 1, { ended: c.ended, counted: c.counted });
    const r = await forkScene(M.load(ENG_REL, anchored(engText, '  if (waitsOn) { try {', '  if (false) { try {', 'its fork waits'), 'restart-beside-a-waiting-fork'));
    ck(`㉔ RED: a start that does not look for the fork ends the conversation (${r.ended.join(',')})`, r.ended.includes(r.b), { ended: r.ended }); }
  // …and asked first, before a page is handed the restart: of the conversation, and of the fork itself
  const forkAtPage = (E, ofFork) => { const p = page(), w = cold(E, { extra: { wss: { clients: new Set([p]) } } }), sid = 'sess-rs-g1', s = conv(w, sid, { page: p }); w.sessions.set('sess-rs-g2', { ...s, _webuiId: 'sess-rs-g2', name: 'Its fork', clients: new Map([[p, {}]]), _forkRequested: true, _forkSourceId: 'c-' + sid, forkedFrom: [] });
    const c0 = countOf(w, sid); let r = null; quietSync(() => { r = w.eng.sendColdRestart(w.P, ofFork ? target(sid, { serverId: 'sess-rs-g2' }) : target(sid)); }); return { sent: p.sent.filter((x) => /pool-auto-switched/.test(x)).length, waits: r.waits.map((x) => x.why).join(), counted: countOf(w, sid) - c0 }; };
  { const src = forkAtPage(engMod, false), fork = forkAtPage(engMod, true), red = forkAtPage(M.load(ENG_REL, anchored(engText, "if (f) { out.waits.push({ serverId: t.serverId, why: 'fork-waits'", "if (false) { out.waits.push({ serverId: t.serverId, why: 'fork-waits'", 'asked before a page'), 'a-page-asked-beside-a-fork'), false);
    ck(`㉔ (row B-34bd) no page is asked to restart it while its fork waits (${src.waits}), nor the fork (${fork.waits}), and nothing is counted`, src.sent === 0 && src.waits === 'fork-waits' && src.counted === 0 && fork.sent === 0 && fork.waits === 'no-id' && fork.counted === 0, { src, fork });
    ck(`㉔ RED: a hub that does not look asks the page, and counts a restart the page cannot make (${red.sent}, ${red.counted})`, red.sent === 1 && red.counted === 1, red); }
  // …and where a person's own press hands the restarts to the page that asked (the manual routes): the fork is left out, its source is not marked as being restarted
  const FORK_OF = (s, sid, id) => ({ ...s, _webuiId: id, name: 'Its fork', clients: new Map(), _forkRequested: true, _forkSourceId: 'c-' + sid, forkedFrom: [] });
  const claimScene = (E) => { const w = cold(E), a = 'sess-rs-h1', b = 'sess-rs-h2', c = 'sess-rs-h3'; const s = conv(w, a); conv(w, c); w.sessions.set(b, FORK_OF(s, a, b));
    const claimed = w.eng.claimColdRestarts([...target(a), ...target(a, { serverId: b }), ...target(c)]).map((x) => x.serverId); return { claimed, stamped: [a, b, c].filter((x) => w.sessions.get(x)._heldRestartAskedAt) }; };
  { const now = claimScene(engMod), red = claimScene(M.load(ENG_REL, anchored(anchored(engText, " && !FK.liveForkPending(activeSessions.get(t.serverId)));", ');', 'the fork handed over'), "if (s3 && !FK.forkWaitingOn(activeSessions, t.backendSessionId, t.serverId)) s3._heldRestartAskedAt", 'if (s3) s3._heldRestartAskedAt', 'its source marked'), 'claimed-beside-a-fork'));
    ck(`㉔ (row B-34bd) a person's press: the fork is not handed to the page (${now.claimed.join(',')}), and its source, which the page refuses, is not marked as being restarted (${now.stamped.join(',')})`, now.claimed.join() === 'sess-rs-h1,sess-rs-h3' && now.stamped.join() === 'sess-rs-h3', now);
    ck(`㉔ RED: every one handed over and marked (${red.claimed.join(',')} / ${red.stamped.join(',')})`, red.claimed.length === 3 && red.stamped.length === 3, red); }
  // …a source in a terminal no page has open is still told For you while it pays; its notice is its own, and its press says the reason before a move is offered
  const payScene = (E) => { const items = [], w = cold(E, { scene: { D: PAYING, Q: LIVE }, extra: { getUserTodos: () => ({ add: (key, i) => { items.push({ ...i, sessionKey: key, status: 'open' }); return i; }, itemsWithKeyPrefix: (p) => items.filter((i) => String(i.itemKey).startsWith(p)) }) } }), sid = 'sess-rs-i1', s = conv(w, sid, { mode: 'terminal' });
    w.sessions.delete(sid); w.sessions.set('sess-rs-i2', FORK_OF(s, sid, 'sess-rs-i2')); w.sessions.set(sid, s);   // the fork stands first in the list: whoever looks by the shown id meets it first
    const r = quietSync(() => w.eng.sendColdRestart(w.P, target(sid, { to: w.id.Q }))), p = w.eng.terminalMovePlan('claude:c-' + sid); return { waits: r.waits.map((x) => x.why).join(), told: items.map((i) => i.sessionKey).join(), plan: [p.sid, p.code || 'offered', p.fork || ''].join() }; };
  { const now = payScene(engMod), byShown = payScene(M.load(ENG_REL, anchored(engText, "const bsid = s && !require('../claude-lock-capture.js').liveForkPending(s) && (", 'const bsid = s && (', 'its item by the shown id'), 'paying-item-by-the-shown-id'));
    const untold = payScene(M.load(ENG_REL, anchored(engText, " if (landsOn && !isPress(pressed) && (s.mode === 'chat' || (!openPageOf(s) && hubRoadWhyNot(restartRoadNow(), s, t.host) === 'terminal'))) terminalPayingItem(poolId, t, s); continue; } }", ' continue; } }', 'nobody told'), 'paying-and-nobody-told'));
    const unsaid = payScene(M.load(ENG_REL, anchored(engText, "  if (fork) return { ok: false, code: 'fork-waits', status: 409, ...base, fork: fork.name || '' };", '', 'the reason unsaid'), 'offered-beside-a-fork'));
    ck(`㉔ (row B-34bd) a terminal conversation that pays while its fork waits is told For you under its own name (${now.told}), and the press on it names the fork in place of a move (${now.plan})`, now.waits === 'fork-waits' && now.told === 'claude:c-sess-rs-i1' && now.plan === 'sess-rs-i1,fork-waits,Its fork', now);
    ck(`㉔ RED: looked for by the shown id, the press is judged for the fork (${byShown.plan}); without the notice nobody is told («${untold.told}»), without the reason a move is offered that the press refuses (${unsaid.plan})`, byShown.plan.startsWith('sess-rs-i2,') && untold.told === '' && unsaid.plan === 'sess-rs-i1,offered,', { byShown, untold, unsaid }); }
  // 主开发 r16098 (d): …and so is a CHAT conversation whose fork waits, page or no page: one item with the fork's name, the wait's own line in its window; closed when no fork waits
  const chatScene = (E, { page = false, pays = true } = {}) => { const items = [], w = cold(E, { scene: { D: pays ? PAYING : LIVE, Q: LIVE }, extra: { getUserTodos: () => ({ add: (key, i) => { items.push({ ...i, id: `ut-${items.length}`, sessionKey: key, status: 'open' }); return i; }, itemsWithKeyPrefix: (p) => items.filter((i) => String(i.itemKey).startsWith(p)), setStatus: (id, st, by) => { const i = items.find((x) => x.id === id); i.status = st; i.resolvedBy = by; }, markEnded() { } }) } }), sid = 'sess-rs-k1', s = conv(w, sid);
    w.sessions.set('sess-rs-k2', FORK_OF(s, sid, 'sess-rs-k2')); if (page) s.clients = new Map([[{ readyState: 1, send() { } }, {}]]);
    const pass = () => quietSync(() => w.eng.sendColdRestart(w.P, target(sid, { to: w.id.Q }))); pass(); pass(); const open = () => items.filter((i) => i.status === 'open').length, told = items.map((i) => `${i.sessionKey} ${/:fork$/.test(i.itemKey)} ${i.i18n.text.params.fork} ${!!i.action}`).join();
    quietSync(() => w.eng.closeTerminalPayingItems()); const held = open(); w.sessions.get('sess-rs-k2')._forkRequested = false; quietSync(() => w.eng.closeTerminalPayingItems()); return { told, held, after: open(), line: w.notices.filter((n) => /-waitsFork-\d+$/.test(n.key)).length }; };
  // …two forks of it wait: the one that was named gets its message, the other still holds the conversation: named in its place, in For you and in the wait's line
  const twoForks = (E) => { const items = [], w = cold(E, { scene: { D: PAYING, Q: LIVE }, extra: { getUserTodos: () => ({ add: (key, i) => { items.push({ ...i, id: `ut-${items.length}`, sessionKey: key, status: 'open' }); return i; }, itemsWithKeyPrefix: (p) => items.filter((i) => String(i.itemKey).startsWith(p)), setStatus: (id, st, by) => { const i = items.find((x) => x.id === id); i.status = st; i.resolvedBy = by; }, markEnded() { } }) } }), sid = 'sess-rs-n1', s = conv(w, sid);
    for (const [id, name] of [['sess-rs-n2', 'The first'], ['sess-rs-n3', 'The second']]) w.sessions.set(id, { ...FORK_OF(s, sid, id), name });
    const pass = () => quietSync(() => { w.eng.closeTerminalPayingItems(); w.eng.sendColdRestart(w.P, target(sid, { to: w.id.Q })); }); pass(); pass(); const one = items.length; Object.assign(w.sessions.get('sess-rs-n2'), { _forkRequested: false, claudeSessionId: 'c-n2-own', backendSessionId: 'c-n2-own' }); pass(); pass();
    return [one, items.map((i) => `${i.status} ${i.i18n.text.params.fork}`).join(), w.notices.filter((n) => /-waitsFork-\d+$/.test(n.key)).map((n) => (/its fork “(.*?)” still/.exec(n.text) || [])[1]).join()].join(' · '); };
  { const now = twoForks(engMod), kept = twoForks(M.load(ENG_REL, anchored(anchored(engText, "      : kind === 'fork' && !holdsStill(a.fork, s, sid) ? 'the fork it names waits no more, another one does'\n", '', 'the item by its kind alone'), "was.kind === kind && (kind !== 'waitsFork' || holdsStill(was.fork, s, t.serverId))", 'was.kind === kind', 'the line by its kind alone'), 'the-second-fork-unnamed'));
    ck(`㉔ (row B-34bd) two forks wait: one item and one line while the named one waits; it got its message, and the other is named in both (${now})`, now === '1 · done The first,open The second · The first,The second', now);
    ck(`㉔ RED: judged by its kind alone, the item and the line name the one that waits no more (${kept})`, kept === '1 · open The first · The first', kept); }
  // …and «Clear content…» on it is final while the fork waits: what is cleared has no fields left to judge its end by, its key has
  const clearedScene = (E) => { const items = [], w = cold(E, { scene: { D: PAYING, Q: LIVE }, extra: { getUserTodos: () => ({ add: (key, i) => { items.push({ ...i, id: `ut-${items.length}`, sessionKey: key, status: 'open' }); return i; }, itemsWithKeyPrefix: (p) => items.filter((i) => String(i.itemKey).startsWith(p)), setStatus: (id, st, by) => { const i = items.find((x) => x.id === id); i.status = st; i.resolvedBy = by; }, markEnded: (id, by) => { items.find((x) => x.id === id).endedBy = by; } }) } }), sid = 'sess-rs-q1', s = conv(w, sid);
    w.sessions.set('sess-rs-q2', FORK_OF(s, sid, 'sess-rs-q2')); const pass = () => quietSync(() => { w.eng.closeTerminalPayingItems(); w.eng.sendColdRestart(w.P, target(sid, { to: w.id.Q })); }); pass();
    if (items.length === 1) Object.assign(items[0], { status: 'dismissed', resolvedBy: 'user', clearedAt: 1, facts: null, i18n: null, text: '-' }); pass(); pass(); const stays = items.length; w.sessions.get('sess-rs-q2')._forkRequested = false; quietSync(() => w.eng.closeTerminalPayingItems()); return `${stays} ${items[0].endedBy || '-'}`; };
  { const now = clearedScene(engMod), red = clearedScene(M.load(ENG_REL, anchored(engText, "    if (i.clearedAt && terminalWarnHolds(`${i.sessionKey}|${i.itemKey}`)) continue;", '', 'judged by the fields it lost'), 'a-cleared-item-filed-again'));
    ck(`㉔ (row B-34bd) an item the person cleared is not filed again while the fork waits, and ends with it (${now})`, now === '1 pool', now);
    ck(`㉔ RED: judged by the fields the clear took, it is filed anew at the next pass (${red})`, /^[2-9] /.test(red), red); }
  { const now = [chatScene(engMod), chatScene(engMod, { page: true }), chatScene(engMod, { pays: false })], TOLD = 'claude:c-sess-rs-k1 true Its fork false';
    const untold = chatScene(M.load(ENG_REL, anchored(engText, "(s.mode === 'chat' || (!openPageOf(s) && hubRoadWhyNot(restartRoadNow(), s, t.host) === 'terminal'))) terminalPayingItem(poolId, t, s); continue; } }", "(!openPageOf(s) && hubRoadWhyNot(restartRoadNow(), s, t.host) === 'terminal')) terminalPayingItem(poolId, t, s); continue; } }", 'the chat untold'), 'a-chat-that-pays-untold'));
    ck(`㉔ (row B-34bd) a chat conversation that pays while its fork waits is told For you once, with the fork's name and no press (${now[0].told}), with a page open too (${now[1].told}); it stays while the fork waits (${now[0].held}) and is closed when none does (${now[0].after}); one that does not pay has the wait's line alone («${now[2].told}», ${now[2].line})`, now[0].told === TOLD && now[1].told === TOLD && now[0].held === 1 && now[0].after === 0 && now[0].line === 1 && now[2].told === '' && now[2].line === 1, now);
    ck(`㉔ RED: a terminal one alone is told, and a chat conversation pays on with nothing in For you («${untold.told}»)`, untold.told === '' && untold.line === 1, untold); }
  // 主开发 r5961 (c): THE RESUME LANDS ON THE MEMBER IT WAS JUDGED AND CHARGED ON — the resume's own chooser (ws-create's resumeOf) at the reopen
  const landScene = async (E) => { const w = cold(E), sid = 'sess-rs-land'; conv(w, sid); w.am.ensureSessionPoolLink(w.P, sid, w.id.Q, { why: 'test' });   // its own link moved to Q; the pool's default stays D
    let landed = null; holder.road.reopen = async (item) => { holder.road.reopened.push({ key: item.sessionKey }); landed = w.eng.poolChooserForModel(w.P, { resumeOf: String(item.sessionKey).split(':')[1] }); return { ok: true }; };
    quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); await until(() => holder.road.reopened.length > 0);
    return { w, landed }; };
  { const c = await landScene(engMod);
    ck(`㉔ (r5961 (c)) the resume LANDS on the member it was judged and charged on: its own chooser answers ${c.w.tagOf(c.landed)} at the reopen; the charge on Q ${countOfKey(c.w, c.w.id.Q)}, on the pool's default D ${countOfKey(c.w, c.w.id.D)}`,
      c.landed === c.w.id.Q && countOfKey(c.w, c.w.id.Q) === 1 && countOfKey(c.w, c.w.id.D) === 0, { landed: c.landed });
    const noCarry = M.load(ENG_REL, anchored(engText, "  _crossPlacementOwed.set(k, mine);\n  return mine;\n", "  return null;\n", 'the restart\'s carry'), 'restart-no-carry');
    const r = await landScene(noCarry);
    ck(`㉔ RED: a restart that leaves no carry is charged on Q while its resume lands on ${r.w.tagOf(r.landed)} (the pool's own rules)`, r.landed !== r.w.id.Q && countOfKey(r.w, r.w.id.Q) === 1, { landed: r.landed }); }
  const leftScene = async (E) => { const w = cold(E, { road: { maxStarts: 1, perAskerMax: 5 } }), a = 'sess-rs-r1', b = 'sess-rs-r2';
    conv(w, a); conv(w, b); w.am.ensureSessionPoolLink(w.P, b, w.id.Q, { why: 'test' });
    let release = null; holder.road.reopen = (item) => new Promise((res) => { holder.road.reopened.push({ key: item.sessionKey }); release = () => res({ ok: true }); });
    quietSync(() => w.eng.sendColdRestart(w.P, [...target(a), ...target(b)]));
    await until(() => holder.road.reopened.length === 1);
    w.am.updatePool(w.P, { members: [w.id.D] });   // Q leaves the pool while b's place waits
    release(); await until(() => w.notices.some((n) => n.key.includes(b) && /-waitsLeft-\d+$/.test(n.key)) || holder.road.ended.length > 1);
    await until(() => holder.road.reopened.length > 1, 300);
    return { w, a, b, ended: holder.road.ended.slice() }; };
  { const c = await leftScene(engMod);
    ck(`㉔ (r5961 (c)) a member that LEFT the pool while the place waited is caught at its start: nothing done (the hub ended ${c.ended.join(',')}), nothing counted on it (${countOfKey(c.w, c.w.id.Q)}), its line says the move waits`,
      c.ended.join() === c.a && c.w.sessions.has(c.b) && countOfKey(c.w, c.w.id.Q) === 0 && !c.w.sessions.get(c.b)._heldRestartAskedAt && c.w.notices.some((n) => n.key.includes(c.b) && /-waitsLeft-\d+$/.test(n.key)), c.w.notices.map((n) => n.key));
    const noLeft = M.load(ENG_REL, anchored(engText, 'if (landsNow && Array.isArray(listed) && listed.length > 0 && !listed.includes(landsNow) && !fb.has(landsNow)) {', 'if (false) {', 'the member-left judge'), 'restart-no-left-judge');
    const r = await leftScene(noLeft);
    ck(`㉔ RED (r6039 (5)): a start that does not ask the pool's list again ends and restarts it onto the member that left (the hub ended ${r.ended.join(',')})`, r.ended.includes(r.b), { ended: r.ended }); }
  // 主开发 r5961 (d): a place that only JOINED another asker's entry for the conversation is a WAIT — no restart sent, nothing stamped
  const joinScene = async (E) => { const w = cold(E, { road: { maxStarts: 1, perAskerMax: 5 } }), a = 'sess-rs-j1', b = 'sess-rs-j2';
    conv(w, a); conv(w, b); const cb0 = countOf(w, b);
    let release = null; holder.road.reopen = (item) => new Promise((res) => { holder.road.reopened.push({ key: item.sessionKey }); release = () => res({ ok: true }); });
    quietSync(() => w.eng.sendColdRestart(w.P, target(a))); await until(() => holder.road.reopened.length === 1);
    const other = holder.road.line.submit({ target: 'claude:c-' + b, by: 'inbox-reply', payload: { run: async () => ({ ok: true }) } });   // another asker's resume of b waits in line
    const r = quietSync(() => w.eng.sendColdRestart(w.P, target(b)));
    const stamped = !!w.sessions.get(b)._heldRestartAskedAt;
    release(); await until(() => false, 150);
    return { w, a, b, cb0, other, r, stamped, ended: holder.road.ended.slice() }; };
  { const c = await joinScene(engMod);
    ck(`㉔ (r5961 (d)) a place that only JOINED another asker's entry is a WAIT: not sent (${c.r.hub.length}), not stamped, said (another restart is in line)`,
      !!c.other.ok && c.r.hub.length === 0 && c.r.waits.length === 1 && c.r.waits[0].why === 'joined' && !c.stamped && c.w.notices.some((n) => n.key.includes(c.b) && /-waitsLine-\d+$/.test(n.key)), { r: c.r, other: { ok: c.other.ok, position: c.other.position } });
    ck(`㉔ …the joined entry's start stays the other asker's: the hub ended only the first (${c.ended.join(',')}), nothing counted for b's join (${c.cb0} → ${countOf(c.w, c.b)}: the first's restart alone)`, c.ended.join() === c.a && countOf(c.w, c.b) === c.cb0 + 1, { ended: c.ended });
    const noJoin = M.load(ENG_REL, anchored(engText, "    if (q.joined) { out.waits.push({ serverId: t.serverId, why: 'joined' });", "    if (false) { out.waits.push({ serverId: t.serverId, why: 'joined' });", 'the joined wait'), 'restart-joined-sent');
    const r = await joinScene(noJoin);
    ck(`㉔ RED (r6039 (5)): a door that takes a JOINED place for its own says the restart went out and stamps it (sent ${r.r.hub.length}, stamped ${r.stamped})`, r.r.hub.length === 1 && r.stamped, { r: r.r }); }
  // 主开发 r6039 (1) / r6083 THE MUST: A PERSON's TERMINATE IN THE RESTART's WINDOW IS HONOURED — pressed with THE PAGE's OWN FRAME (r6083's
  // law: a leg presses what the page sends): killSession's own text (src/lib/session-lifecycle.js) run with a stand-in socket and the
  // arguments every Terminate door hands it (the card, the taskbar, a window's close: no backend id), over the REAL end road
  // (src/server/conversation-ops.js): the hub's end, then the press right after it (nothing live: «not found», NOTED under the frame's
  // own id); the restart's read before its reopen: nothing reopened, the person's record kept, the count NOT TAKEN, the carry gone
  const OPS = require(path.join(REPO, 'src/server/conversation-ops.js'));
  const pageKillFrame = (webuiId) => {
    const src = fs.readFileSync(path.join(REPO, 'src/lib/session-lifecycle.js'), 'utf8');
    const m = /\n  killSession\(webuiId, backendSessionId\) \{\n([\s\S]*?)\n  \},\n/.exec(src);
    if (!m) throw new Error('ANCHOR GONE: the page\'s killSession (src/lib/session-lifecycle.js)');
    const frames = [], ws = { send: (f) => frames.push(f), request: (f) => { frames.push(f); return () => { }; } };
    new Function('webuiId', 'backendSessionId', m[1]).call({ ws }, webuiId, undefined, { endTree: true });   // the doors' own arguments
    return frames;
  };
  { const f = pageKillFrame('sess-x');
    ck('㉔ (r6083) the page\'s Terminate sends ONE frame naming the conversation\'s SERVER id alone (no backend id) — the frame these legs press', f.length === 1 && f[0].type === 'kill' && f[0].sessionId === 'sess-x' && !('backendSessionId' in f[0]), f); }
  const endRoad = (w, kept) => OPS.forDeps({ activeSessions: w.sessions,
    endSession: async (data, { reply = () => { } } = {}) => { const id = String((data && data.sessionId) || ''); const had = w.sessions.has(id); w.sessions.delete(id); try { reply({ type: 'killed', sessionId: id, ok: had }); } catch { } },
    keepEnded: async (sock, meta, endedBy) => { kept.push({ sock, kind: endedBy && endedBy.kind }); return true; } });
  // the by ws-handler's kill case hands the end road for a PERSON's PAGE: byOfWs's own text run over such a socket (r6166 (3))
  const byOfWsSrc = /\n  const byOfWs = (\(ws\) => \(\{[^\n]*\}\));/.exec(fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8'));
  if (!byOfWsSrc) throw new Error('ANCHOR GONE: ws-handler\'s byOfWs');
  const byOfWs = new Function('return ' + byOfWsSrc[1])();
  const pageBy = byOfWs({ _actBy: 'human:me', _personPage: true }), sockBy = byOfWs({ _actBy: 'human:me' });
  ck('㉔ (r6166 (3)) a person\'s own page hands the end road its mark (personPage); any other frame on the socket does not', pageBy.personPage === true && !('personPage' in sockBy), { pageBy, sockBy });
  const press = (ops, sid, by = pageBy) => Promise.all(pageKillFrame(sid).map((f) => ops.endConversation(f, by)));   // ws-handler's kill case: the frame as it came, byOfWs's by
  const pressScene = async (E, pressBy = pageBy) => { const w = cold(E), sid = 'sess-rs-press'; const s = conv(w, sid); s.sockName = 'cw-rs-press'; const c0 = countOf(w, sid);
    const kept = [], ops = endRoad(w, kept);
    holder.road.end = async (t, by) => { holder.road.ended.push(t.sessionId); holder.road.bys.push(by || null);
      await ops.endConversation(t, by);   // the hub's own end (kept as the pool's restart)
      await press(ops, t.sessionId, pressBy); };   // the press, in the window, with the page's own frame
    holder.road.personEnded = (s2, id, at, o) => ops.personEndDuring(s2, id, at, o);
    quietSync(() => w.eng.sendColdRestart(w.P, target(sid)));
    await until(() => kept.some((k) => k.kind === 'person') || holder.road.reopened.length > 0); await until(() => false, 60);
    return { w, sid, c0, kept, reopened: holder.road.reopened.length }; };
  { const c = await pressScene(engMod);
    ck(`㉔ (r6039 (1)) a person's Terminate in the restart's window (after the hub's end, before its reopen) is HONOURED: nothing reopened (${c.reopened}), the person's record kept (${c.kept.map((k) => k.kind).join(' → ')}), the count NOT TAKEN (${c.c0} → ${countOf(c.w, c.sid)}), the carry gone`,
      c.reopened === 0 && c.kept.map((k) => k.kind).join() === 'restart,person' && countOf(c.w, c.sid) === c.c0 && !c.w.eng._crossPlacementOwed.has('c-' + c.sid) && !c.w.eng._crossLinesOwed.has('c-' + c.sid), { kept: c.kept });
    const noPress = M.load(ENG_REL, anchored(engText, "    try { byPerson = typeof road.personEnded === 'function' && !!(await road.personEnded(s, t.serverId, endAt)); } catch { byPerson = false; }\n", '', 'the person\'s end read'), 'restart-press-lost');
    const r = await pressScene(noPress);
    ck(`㉔ RED: a restart that does not read the person's end reopens the conversation anyway (reopened ${r.reopened}) and counts it (${r.c0} → ${countOf(r.w, r.sid)}) — the press is lost`, r.reopened === 1 && countOf(r.w, r.sid) === r.c0 + 1, { kept: r.kept });
    const n = await pressScene(engMod, sockBy);
    ck(`㉔ (r6166 (3)) a frame on the socket that is NOT a person's page is never noted as a person's end: the restart goes on (reopened ${n.reopened})`, n.reopened === 1 && !n.kept.some((k) => k.kind === 'person'), { kept: n.kept }); }
  // r6083 (a): THE WINDOW ENDS AT THE REOPEN's RETURN, AND A PRESS INSIDE THE REOPEN IS NOT LOST — the page's press placed while the reopen
  // is in flight: read once more at the reopen's return; the reopened conversation is then ended AS THAT PERSON's END (its record the person's)
  const reopenPressScene = async (E) => { const w = cold(E, { extra: sceneWorld }), sid = 'sess-rs-press2'; const s = conv(w, sid); s.sockName = 'cw-rs-press2';
    const kept = [], ops = endRoad(w, kept), NEW = 'sess-rs-press2-new';
    holder.road.end = async (t, by) => { holder.road.ended.push(t.sessionId); holder.road.bys.push(by || null); await ops.endConversation(t, by); };
    holder.road.personEnded = (s2, id, at, o) => ops.personEndDuring(s2, id, at, o);
    holder.road.reopen = async (item, o) => { holder.road.reopened.push({ key: item.sessionKey, by: o && o.by });
      w.sessions.set(NEW, { ...s, _webuiId: NEW, sockName: 'cw-rs-press2-new', clients: new Map() });   // the reopened conversation, live
      await press(ops, sid);   // the person's press on the window it had (its old id), while the reopen is in flight
      return { ok: true, sessionId: NEW }; };
    const n0 = roadSaid.length; quietSync(() => w.eng.sendColdRestart(w.P, target(sid)));
    await until(() => holder.road.reopened.length > 0); const dec = await roadDecided(n0, sid, () => !w.sessions.has(NEW), 1500);
    return { w, sid, kept, dec, live: w.sessions.has(NEW) }; };
  { const c = await reopenPressScene(engMod);
    ck(`㉔ (r6083 (a)) a press while the REOPEN is in flight is not lost: read again at the reopen's return, the reopened conversation is ended as that person's end (still live: ${c.live}; records ${c.kept.map((k) => k.kind).join(' → ')})`,
      !c.live && c.kept.map((k) => k.kind).join() === 'restart,person', { kept: c.kept });
    const noLate = M.load(ENG_REL, anchored(engText, "    if (res.sessionId && !res.already) { try { late = typeof road.personEnded === 'function' ? await road.personEnded(s, t.serverId, endAt, { keep: false }) : null; } catch { late = null; } }\n", '', 'the read at the reopen\'s return'), 'restart-late-press-lost');
    const r = await reopenPressScene(noLate);
    ck(`㉔ RED: without the read at the reopen's return the press inside the reopen is lost — the reopened conversation runs on (still live: ${r.live}) — ${factWords(r.dec)}`, r.live === true, { kept: r.kept }); }
  // 主开发 r6039 (2): THE LINK IS RE-POINTED ONLY WHEN THE ROAD TOOK THE MOVE — a cross move with no page, its hub start refused (this hour's
  // limit): the move answers pending, and nothing is re-pointed or carried; an end not confirmed AFTER the move was made: the move undone
  const dX = (w) => ({ to: w.id.Q, cross: { from: 'Claude subscription', fromId: 'claude', to: 'DeepSeek', toId: 'pv-deepseek', model: OPUS, toModel: 'deepseek-chat' } });
  const capMove = async (E) => { const w = cold(E), sid = 'sess-rs-mvcap'; const s = conv(w, sid);
    for (let i = 0; i < 400 && countOfKey(w, w.id.Q) < 30; i++) w.eng.spendGuard.note({ reason: 'pool-restart', session: null, identity: { key: w.id.Q, name: 'x' }, hold: null });
    const r = quietSync(() => w.eng.applyCrossMove(w.P, sid, s, w.id.D, dX(w)));
    await until(() => w.notices.some((n) => n.key.includes(sid) && /-waitsHour-\d+$/.test(n.key))); await until(() => false, 30);
    return { w, sid, r, link: w.am.poolCurrentFor(w.P, sid) }; };
  const endMove = async (E) => { const w = cold(E, { road: { endOk: false } }), sid = 'sess-rs-mvend'; const s = conv(w, sid);
    const r = quietSync(() => w.eng.applyCrossMove(w.P, sid, s, w.id.D, dX(w)));
    await until(() => w.notices.some((n) => n.key.includes(sid) && /-waitsEnd-\d+$/.test(n.key))); await until(() => false, 30);
    return { w, sid, r, link: w.am.poolCurrentFor(w.P, sid) }; };
  { const c = await capMove(engMod);
    ck(`㉔ (r6039 (2)) a cross move with no page whose hub start is REFUSED (this hour's limit): it answered pending, and NOTHING is re-pointed (the link on ${c.w.tagOf(c.link)}) or carried — the CLI and the link name one member`,
      c.r.moved === true && c.r.pending === true && c.link === c.w.id.D && !c.w.eng._crossPlacementOwed.has('c-' + c.sid) && !c.w.eng._crossLinesOwed.has('c-' + c.sid) && holder.road.ended.length === 0, { r: c.r });
    const e = await endMove(engMod);
    ck(`㉔ (r6039 (2)) …the move made at its go, then its END NOT CONFIRMED: the move is undone — the link back on ${e.w.tagOf(e.link)}, nothing carried, nothing owed`,
      e.r.moved === true && e.link === e.w.id.D && !e.w.eng._crossPlacementOwed.has('c-' + e.sid) && !e.w.eng._crossLinesOwed.has('c-' + e.sid) && holder.road.reopened.length === 0, { r: e.r });
    const UNDO = '    if (made) {\n      if (toFallback) linkWord';
    const eager = M.load(ENG_REL, anchored(anchored(engText, '  const r = sendColdRestart(poolId, [{ serverId: sid, backend: convBackend(s2),', '  go(); const r = sendColdRestart(poolId, [{ serverId: sid, backend: convBackend(s2),', 'the move made before its road'), UNDO, '    if (false) {\n      if (toFallback) linkWord', 'no undo'), 'cross-move-eager');
    const rc = await capMove(eager);
    ck(`㉔ RED (today's shape: re-pointed before the road decides, never undone): the refused restart leaves the link on ${rc.w.tagOf(rc.link)} while the CLI runs on D`, rc.link === rc.w.id.Q, { r: rc.r });
    const noUndo = M.load(ENG_REL, anchored(engText, UNDO, '    if (false) {\n      if (toFallback) linkWord', 'no undo'), 'cross-move-no-undo');
    const re = await endMove(noUndo);
    ck(`㉔ RED: a move never undone after an end not confirmed leaves the link on ${re.w.tagOf(re.link)} and its carry`, re.link === re.w.id.Q && re.w.eng._crossPlacementOwed.has('c-' + re.sid), { r: re.r }); }
  // r6083 (c): THE PAGE ROAD's GO COMES FIRST — a cross move with the page that shows it, its re-point FAILING: a wait — the page not asked,
  // nothing carried, the hold released (as before the follow)
  const failGo = async (E) => { const p = page(), w = cold(E, { extra: { wss: { clients: new Set([p]) } } }), sid = 'sess-rs-gofail'; const s = conv(w, sid, { page: p }); const c0 = countOfKey(w, w.id.Q);
    const orig = w.am.ensureSessionPoolLink; w.am.ensureSessionPoolLink = function (...a) { if (a[1] === sid && a[2] === w.id.Q) throw new Error('a re-point that fails (placed)'); return orig.apply(this, a); };
    let r; try { r = quietSync(() => w.eng.applyCrossMove(w.P, sid, s, w.id.D, dX(w))); } finally { w.am.ensureSessionPoolLink = orig; }
    return { w, sid, r, sent: p.sent.length, c0, c1: countOfKey(w, w.id.Q), link: w.am.poolCurrentFor(w.P, sid) }; };
  { const c = await failGo(engMod);
    ck(`㉔ (r6083 (c)) the page road's go comes FIRST: a re-point that fails is a WAIT — the page not asked (${c.sent}), nothing carried, the hold released (${c.c0} → ${c.c1}), the link on ${c.w.tagOf(c.link)}`,
      c.r.moved === false && c.sent === 0 && c.c1 === c.c0 && !c.w.eng._crossPlacementOwed.has('c-' + c.sid) && c.link === c.w.id.D, { r: c.r });
    const sendFirst = M.load(ENG_REL, anchored(engText, "      if (typeof t.go === 'function') { const g = t.go(); if (g !== true) { const why = typeof g === 'string' ? g : 'repoint-failed'; try { spendGuard.release({ hold: av.hold }); } catch { } out.waits.push({ serverId: t.serverId, why }); console.log(`[pool] restart ${poolId}/${t.serverId}: its move was not made (${why}) — its page not asked, nothing carried`); continue; } }\n", "      if (typeof t.go === 'function') t.go();\n", 'the page road\'s go a wait'), 'page-go-ignored');
    const r = await failGo(sendFirst);
    ck(`㉔ RED: a page road that asks its page whatever its go answered sends the restart of a move that was not made (sent ${r.sent}) and counts it`, r.sent === 1, { r: r.r }); }
  // r6083 (d): A GO NEVER WRITES OVER A PERSON's PIN — (i) a person's pin while the move waited in the line: its go REFUSES (a wait), the pin's
  // link stands; (ii) a person's pin to the move's member during its end, the end then not confirmed: the undo leaves the person's link
  const pinWhileWaiting = async (E) => { const w = cold(E, { scene: { D: LIVE, Q: LIVE, R: LIVE }, road: { maxStarts: 1, perAskerMax: 5 }, extra: sceneWorld }), a = 'sess-rs-pw1', b = 'sess-rs-pw2';
    conv(w, a); const sb = conv(w, b);
    let release = null; holder.road.reopen = (item) => new Promise((res) => { holder.road.reopened.push({ key: item.sessionKey }); release = () => res({ ok: true }); });
    quietSync(() => w.eng.sendColdRestart(w.P, target(a))); await until(() => holder.road.reopened.length === 1);
    const r = quietSync(() => w.eng.applyCrossMove(w.P, b, sb, w.id.D, dX(w)));   // b's move takes its place behind a's
    w.am.ensureSessionPoolLink(w.P, b, w.id.R, { why: 'per-session-switch' });   // ANOTHER writer moves b's link to R meanwhile (the pool's own re-point: no pin — the pin check's legs are M1's)
    const n0 = roadSaid.length; release(); const dec = await roadDecided(n0, b, () => holder.road.ended.length > 1, 600);
    return { w, b, r, dec, link: w.am.poolCurrentFor(w.P, b), ended: holder.road.ended.slice() }; };
  { const c = await pinWhileWaiting(engMod);
    ck(`㉔ (r6083 (d), restated r6190) a link another writer moved while the move waited in the line: its go REFUSES — nothing ended for it (the hub ended ${c.ended.join(',')}), that link stands (${c.w.tagOf(c.link)}) — ${factWords(c.dec)}`,
      c.r.pending === true && !c.ended.includes(c.b) && c.link === c.w.id.R, { r: c.r });
    const overPin = M.load(ENG_REL, anchored(engText, "      if (linkNow !== prevLink) {", "      if (false) {", 'the go\'s link check'), 'go-over-link');   // the link check ALONE (no pin in this scene: it bites alone)
    const r = await pinWhileWaiting(overPin);
    ck(`㉔ RED: a go that does not ask the link again writes over the link another writer set (the link on ${r.w.tagOf(r.link)})`, r.link === r.w.id.Q, { r: r.r }); }
  // 主开发 r6166 M1: …NOR A PERSON's PIN THE LINK DOES NOT SHOW — while the move's place waits, the person pins the member the link already
  // names (it stays where it is), or clears the pin that asked the move: the go refuses, nothing re-pointed, nothing ended for it
  const pinKept = async (E, how) => { const w = cold(E, { road: { maxStarts: 1, perAskerMax: 5 }, extra: sceneWorld }), a = 'sess-rs-pk1', b = 'sess-rs-pk2';
    conv(w, a); const sb = conv(w, b);
    if (how === 'clear') sb._poolPin = { memberId: w.id.Q, at: Date.now() - 1000, by: 'user' };   // the pin that asked the move (onto Q)
    let release = null; holder.road.reopen = (item) => new Promise((res) => { holder.road.reopened.push({ key: item.sessionKey }); release = () => res({ ok: true }); });
    quietSync(() => w.eng.sendColdRestart(w.P, target(a))); await until(() => holder.road.reopened.length === 1);
    const r = quietSync(() => w.eng.applyCrossMove(w.P, b, sb, w.id.D, dX(w)));   // b's move takes its place behind a's
    sb._poolPin = how === 'clear' ? null : { memberId: w.id.D, at: Date.now(), by: 'user' };   // the person: «stay on D» / the pin cleared
    const n0 = roadSaid.length; release(); const dec = await roadDecided(n0, b, () => holder.road.ended.length > 1, 600);
    return { w, b, r, dec, link: w.am.poolCurrentFor(w.P, b), ended: holder.road.ended.slice(), carry: w.eng._crossPlacementOwed.has('c-' + b) }; };
  const noPinCheck = M.load(ENG_REL, anchored(engText, "      if (atNow !== pinAt0 && !(p && p.memberId === d.to)) {", "      if (false) {", 'the go\'s pin check'), 'go-over-same-pin');
  for (const how of ['same', 'clear']) {
    const c = await pinKept(engMod, how);
    ck(`㉔ (r6166 M1) the person ${how === 'same' ? 'pins the member the link already names' : 'clears the pin that asked the move'} while its place waits: the go REFUSES — nothing ended for it (the hub ended ${c.ended.join(',')}), the link on ${c.w.tagOf(c.link)}, nothing carried — ${factWords(c.dec)}`,
      c.r.pending === true && !c.ended.includes(c.b) && c.link === c.w.id.D && !c.carry, { r: c.r });
    const r = await pinKept(noPinCheck, how);
    ck(`㉔ RED: a go that asks only the link restarts it onto the other provider against the person's ${how === 'same' ? 'pin' : 'clear'} (the hub ended ${r.ended.join(',')}, the link on ${r.w.tagOf(r.link)})`, r.ended.includes(r.b) && r.link === r.w.id.Q, { r: r.r });
  }
  const pinInEnd = async (E) => { const w = cold(E, { road: { endOk: false } }), sid = 'sess-rs-pinend'; const s = conv(w, sid);
    const end0 = holder.road.end; holder.road.end = async (t, by) => { w.am.ensureSessionPoolLink(w.P, sid, w.id.Q, { why: 'pin' }); s._poolPin = { memberId: w.id.Q, at: Date.now(), by: 'user' }; return end0(t, by); };   // the person pins it to the move's member during its end
    quietSync(() => w.eng.applyCrossMove(w.P, sid, s, w.id.D, dX(w)));
    await until(() => w.notices.some((n) => n.key.includes(sid) && /-waitsEnd-\d+$/.test(n.key))); await until(() => false, 30);
    return { w, sid, link: w.am.poolCurrentFor(w.P, sid) }; };
  { const c = await pinInEnd(engMod);
    ck(`㉔ (r6083 (d)) a person's pin to the move's member during its end, the end then not confirmed: the undo leaves the person's link (${c.w.tagOf(c.link)}) — a link goes back only when nothing but the move wrote it since`, c.link === c.w.id.Q, null);
    const undoAny = M.load(ENG_REL, anchored(engText, "          if (prevLink !== d.to && names && own && !pinned) {", "          if (prevLink !== d.to && names) {", 'the undo\'s witnesses'), 'undo-over-pin');
    const r = await pinInEnd(undoAny);
    ck(`㉔ RED: an undo that asks only whether the link names the move's member puts it back over the person's pin (the link on ${r.w.tagOf(r.link)})`, r.link === r.w.id.D, null); }
  // r6083 (e): the member a move hands to is the member judged and carried, for EVERY move that hands a go — one that names no model too
  const noModel = async (E) => { const w = cold(E), sid = 'sess-rs-nomodel'; const s = conv(w, sid);
    let landed = null; holder.road.reopen = async (item) => { holder.road.reopened.push({ key: item.sessionKey, model: item.model || null }); landed = w.eng.poolChooserForModel(w.P, { resumeOf: String(item.sessionKey).split(':')[1] }); return { ok: true }; };
    const d = dX(w); d.cross = { ...d.cross, toModel: null };
    quietSync(() => w.eng.applyCrossMove(w.P, sid, s, w.id.D, d)); await until(() => holder.road.reopened.length > 0);
    return { w, sid, landed }; };
  { const c = await noModel(engMod);
    ck(`㉔ (r6083 (e)) a move that names no model still lands on the member it hands to: charged on Q (${countOfKey(c.w, c.w.id.Q)}), on D (${countOfKey(c.w, c.w.id.D)}), its resume's chooser answers ${c.w.tagOf(c.landed)}`,
      c.landed === c.w.id.Q && countOfKey(c.w, c.w.id.Q) === 1 && countOfKey(c.w, c.w.id.D) === 0, null);
    const byModel = M.load(ENG_REL, anchored(engText, "  const landsNow = (t.to && (typeof t.go === 'function' || t.model)) ? t.to : (linkMemberOf(s) || t.to);", "  const landsNow = (t.model && t.to) ? t.to : (linkMemberOf(s) || t.to);", 'where a move hands to'), 'lands-by-model-only');   // stale-pins: kept — the earlier form is the RED's own text
    const r = await noModel(byModel);
    ck(`㉔ RED (the earlier form: a move kept its target only with a model): it is judged on the link's member and its resume lands on ${r.w.tagOf(r.landed)}`, r.landed !== r.w.id.Q, null); }
  // 主开发 r6039 (7): the restart's carry is swept by age at a WRITE too (a restart whose resume never came leaves none for ever)
  { const p = page(), w = cold(engMod, { extra: { wss: { clients: new Set([p]) } } }), sid = 'sess-rs-sweep'; conv(w, sid, { page: p });
    w.eng._crossPlacementOwed.set('c-old-sweep', { poolId: w.P, to: w.id.Q, at: Date.now() - 31 * 60e3, fromSid: 'x', restart: true });
    quietSync(() => w.eng.sendColdRestart(w.P, target(sid)));
    ck('㉔ (r6039 (7)) a carry past its half hour is swept at the next restart\'s WRITE, not only at a read of its own id', !w.eng._crossPlacementOwed.has('c-old-sweep') && p.sent.length === 1, [...w.eng._crossPlacementOwed.keys()]); }
  // 主开发 r5961 (e): a cross-provider move with NO page connected at all goes to the hub's road when that road can take it
  { const d = { to: null, cross: { from: 'Claude subscription', fromId: 'claude', to: 'DeepSeek', toId: 'pv-deepseek', model: OPUS, toModel: 'deepseek-chat' } };
    const w = cold(), sid = 'sess-rs-cross'; const s = conv(w, sid);
    const r = quietSync(() => w.eng.applyCrossMove(w.P, sid, s, w.id.D, { ...d, to: w.id.Q }));
    await until(() => holder.road.reopened.length > 0);
    ck(`㉔ (r5961 (e)) a cross-provider move with NO page connected goes to the hub's road: moved (${r.moved}), ended and resumed on its model (${(holder.road.reopened[0] || {}).model})`,
      r.moved === true && holder.road.ended.join() === sid && (holder.road.reopened[0] || {}).model === 'deepseek-chat', r);
    const w2 = cold(engMod, { extra: { getRestartRoad: () => null } }), s2 = conv(w2, 'sess-rs-cross2');
    const r2 = quietSync(() => w2.eng.applyCrossMove(w2.P, 'sess-rs-cross2', s2, w2.id.D, { ...d, to: w2.id.Q }));
    ck('㉔ …with no road built it waits as before, nothing re-pointed (no-client)', r2.moved === false && r2.why === 'no-client' && w2.am.poolCurrentFor(w2.P, 'sess-rs-cross2') === w2.id.D, r2);
    const pageOnly = M.load(ENG_REL, anchored(engText, '  if (!open && hubNo) {', '  if (!open) {', 'the cross move\'s no-page check'), 'cross-page-only');
    const w3 = cold(pageOnly), s3 = conv(w3, 'sess-rs-cross3');
    const r3 = quietSync(() => w3.eng.applyCrossMove(w3.P, 'sess-rs-cross3', s3, w3.id.D, { ...d, to: w3.id.Q }));
    ck('㉔ RED (today\'s shape): the page-only check leaves it waiting for a page though the hub\'s road could restart it', r3.moved === false && r3.why === 'no-client' && holder.road.ended.length === 0, r3); }
  // RED: the door without its count (the page's road, the guard taken out there)
  { const uncounted = M.load(ENG_REL, anchored(engText, "      try { av = spendGuard.authorize({ reason: paid.spendReason, session: s, sessionId: t.serverId, sessionName: s.name || null, identity }); } catch { av = { ok: false, why: 'guard-threw' }; }\n", "      av = { ok: true, hold: null }; const spendGuard = { note() { }, release() { } };   // the count taken out\n", 'the restart\'s count'), 'restart-uncounted');
    const p = page(), w = cold(uncounted), sid = 'sess-rs-red'; conv(w, sid, { page: p }); const c0 = countOf(w, sid);
    quietSync(() => w.eng.sendColdRestart(w.P, target(sid)));
    ck(`㉔ RED: a door without the count restarts uncounted (${c0} → ${countOf(w, sid)}, the page asked ${p.sent.length})`, p.sent.length === 1 && countOf(w, sid) === c0); }
  // the stand-in rule (主开发 r5913, accepted): every session the hub MAKES writes its viewers record at its creation
  { const src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
    ck('㉔ the stand-in rule\'s premise: a real creation at each of the three sites writes the viewers record (ws-create, ws-handler, boot-restore)',
      /pty: null, clients: new Map\(\[\[ws, \{ cols: data\.cols \|\| 120, rows: data\.rows \|\| 30 \}\]\]\),/.test(src('src/ws-create.js')) && /pty: null, clients: new Map\(\[\[ws, \{ cols: data\.cols \|\| 120, rows: data\.rows \|\| 30 \}\]\]\),/.test(src('src/ws-handler.js')) && /\n\s+clients: new Map\(\),/.test(src('src/server/boot-restore.js'))); }
}

for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 1, label: 'never-bill-engine: ' })) ck(r.name, r.pass);

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
