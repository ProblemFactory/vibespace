#!/usr/bin/env node
// test-pool-restart-beside-a-fork — A CONVERSATION WHOSE FORK WAITS IS NOT STARTED AGAIN BY THE POOL (row B-34bd, lane bl-design). A fork that waits for
// its first message shows its source's id until then, and the hub starts nothing beside it: so the pool's restart ends nothing for a start it would refuse,
// asks no page, hands neither of the two to a person's press, and says in For you and in the window why the conversation still pays. Legs ㉔ of
// test-pool-never-bill-engine-restarts, moved word for word (主开发 r16334: with them that suite read over nine seconds); the helpers are of the one world
// scripts/pool-never-bill-world.mjs, the patched copies its own.
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { copiesCensus } from './mutant-copy.mjs';
import { require, REPO, fail, pass, ck, quietSync, LIVE, PAYING, ENG_REL, engMod, M, engText, holder, cold, conv, target, countOf, until, page } from './pool-never-bill-world.mjs';

console.log('㉔ the pool\'s restart beside a waiting fork');
{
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
    const c0 = countOf(w, sid); let r = null; quietSync(() => { r = w.eng.sendColdRestart(w.P, ofFork ? target(sid, { serverId: 'sess-rs-g2' }) : target(sid)); }); return { marked: !!s._heldRestartAskedAt, sent: p.sent.filter((x) => /pool-auto-switched/.test(x)).length, waits: r.waits.map((x) => x.why).join(), counted: countOf(w, sid) - c0 }; };
  { const src = forkAtPage(engMod, false), fork = forkAtPage(engMod, true), red = forkAtPage(M.load(ENG_REL, anchored(engText, "if (f) { out.waits.push({ serverId: t.serverId, why: 'fork-waits'", "if (false) { out.waits.push({ serverId: t.serverId, why: 'fork-waits'", 'asked before a page'), 'a-page-asked-beside-a-fork'), false);
    ck(`㉔ (row B-34bd) no page is asked to restart it while its fork waits (${src.waits}), nor the fork (${fork.waits}), and nothing is counted`, src.sent === 0 && src.waits === 'fork-waits' && !src.marked && src.counted === 0 && fork.sent === 0 && fork.waits === 'no-id' && fork.counted === 0, { src, fork });
    ck(`㉔ RED: a hub that does not look asks the page (${red.sent}), and the conversation stands as being restarted for a restart the page cannot make (${red.marked})`, red.sent === 1 && red.marked, red); }   // B-4b27: counted by nobody, for the page makes none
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
}

console.log('㉕ …and beside an open terminal that runs the conversation, or may (row B-0848)');
{
  // `named` = what its program's own lock names; `left` = the conversation it held is proven left; until then it may still run that one
  const TERM = (fact) => ({ _webuiId: 'sess-rs-t9', name: 'Pier window', backend: 'claude', mode: 'terminal', host: null, claudeSessionId: null, backendSessionId: null, clients: new Map(), _nobody: { was: null, named: null, left: false, why: 'older', since: 1, ...fact } });
  // asked first, before a page is handed the restart
  const atPage = (E, fact, more = {}) => { const p = page(), w = cold(E, { extra: { wss: { clients: new Set([p]) } } }), sid = 'sess-rs-t1'; conv(w, sid, { page: p }); w.sessions.set('sess-rs-t9', TERM(fact));
    const c0 = countOf(w, sid); let r = null; quietSync(() => { r = w.eng.sendColdRestart(w.P, target(sid, more)); });
    return { sent: p.sent.filter((x) => /pool-auto-switched/.test(x)).length, waits: r.waits.map((x) => `${x.why} ${x.window || ''}`).join(), counted: countOf(w, sid) - c0, said: w.notices.filter((n) => /-waitsOpenTerminal-\d+$/.test(n.key) && n.text.includes('“Pier window”')).length }; };
  { const RUNS = { named: 'c-sess-rs-t1', left: true }, now = atPage(engMod, RUNS), may = atPage(engMod, { was: 'c-sess-rs-t1' }), gone = atPage(engMod, { was: 'c-sess-rs-t1', named: 'c-another', left: true });
    const red = atPage(M.load(ENG_REL, anchored(engText, "t.backendSessionId, { but: t.serverId }); if (may) { out.waits.push(", "t.backendSessionId, { but: t.serverId }); if (false) { out.waits.push(", 'asked before a page'), 'a-page-asked-beside-an-open-terminal'), RUNS);
    ck(`㉕ no page is asked to restart a conversation an open terminal runs (${now.waits}), or may run (${may.waits}); nothing is counted, and its window says which terminal`, [now, may].every((x) => x.sent === 0 && x.waits === 'in-terminal Pier window' && x.counted === 0 && x.said === 1), { now, may });
    ck(`㉕ a terminal proven to have left it holds nothing: its page is asked as ever (${gone.sent})`, gone.sent === 1 && gone.waits === '' && gone.counted === 1 && gone.said === 0, gone);
    ck(`㉕ RED: a hub that does not look asks the page, and counts a restart the page cannot make (${red.sent}, ${red.counted})`, red.sent === 1 && red.counted === 1, red); }
  // …asked again at its place's own start: it was brought back inside the terminal while its place waited
  const inPlace = async (E) => { const w = cold(E, { road: { maxStarts: 1, perAskerMax: 5 } }), a = 'sess-rs-t2', b = 'sess-rs-t3'; conv(w, a); conv(w, b); const cb0 = countOf(w, b);
    let release = null; holder.road.reopen = (item) => new Promise((res) => { holder.road.reopened.push({ key: item.sessionKey }); release = () => res({ ok: true }); });
    quietSync(() => w.eng.sendColdRestart(w.P, [...target(a), ...target(b)])); await until(() => holder.road.reopened.length === 1);
    w.sessions.set('sess-rs-t9', TERM({ named: 'c-' + b, left: true })); release(); await until(() => holder.road.ended.length > 1, 300);
    return { ended: holder.road.ended.slice(), lives: w.sessions.has(b), counted: countOf(w, b) - cb0, asked: Number((w.sessions.get(b) || {})._heldRestartAskedAt) || 0 }; };
  { const now = await inPlace(engMod), red = await inPlace(M.load(ENG_REL, anchored(engText, '  if (mayRun) { try {', '  if (false) { try {', 'asked again at its place'), 'restart-beside-an-open-terminal'));
    ck(`㉕ a conversation brought back in a terminal while its place waited is not ended by its place's start (ended: ${now.ended.join(',')}), nothing is counted for it (${now.counted}: the first's alone), and the next pass may ask again`, now.ended.join() === 'sess-rs-t2' && now.lives && now.counted === 1 && now.asked === 0, now);
    ck(`㉕ RED: a start that does not look ends the conversation (${red.ended.join(',')})`, red.ended.includes('sess-rs-t3'), red); }
  // …and the press on a terminal conversation that pays names the terminal in place of a move
  const press = (E) => { const w = cold(E, { scene: { D: PAYING, Q: LIVE } }), sid = 'sess-rs-t4'; conv(w, sid, { mode: 'terminal' }); w.sessions.set('sess-rs-t9', TERM({ named: 'c-' + sid, left: true })); quietSync(() => w.eng.sendColdRestart(w.P, target(sid, { to: w.id.Q })));
    const p = w.eng.terminalMovePlan('claude:c-' + sid); return [p.sid, p.code || 'offered', p.window || ''].join(); };
  { const now = press(engMod), red = press(M.load(ENG_REL, anchored(engText, "s.claudeSessionId || s.backendSessionId, { but: sid }); if (may) return", "s.claudeSessionId || s.backendSessionId, { but: sid }); if (false) return", 'the press unanswered'), 'offered-beside-an-open-terminal'));
    ck(`㉕ the press names the terminal that runs it (${now})`, now === 'sess-rs-t4,in-terminal,Pier window', now);
    ck(`㉕ RED: without the look it is judged as if nothing ran it (${red})`, !/in-terminal/.test(red), red); }
}

for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 12, label: 'restart-beside-a-fork: ' })) ck(r.name, r.pass);

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
