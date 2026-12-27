#!/usr/bin/env node
// ROW B-1309, STEP A3: ANOTHER FILE LANDS OVER A PAIRED MACHINE's COPY WHILE WINDOWS DRAWN FROM THE OLD ONE STAND. Such a window's places and lines count a
// file that is gone: each of its asks bears the time its read began, one behind which a file landed is refused by name, and the window is told and drawn
// again. The fetch's own half (what a landing is, and where it is cut) is scripts/test-copy-landing.mjs; the end fetched alone (step B) scripts/test-copy-end.mjs.
// No CLI, no machine, no network: scripts/lib/copy-stands-world.mjs.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { REPO, COPIES, buffersDir, read, start, copyOf, HOSTS, SERVICE, SOCKET, CWD, farClaude, newId, turns, claude, refused, machine, cutLanding, readersOf, server, drawn, run } from './lib/copy-stands-world.mjs';
const require = createRequire(import.meta.url);
const { ok, report } = checker();
let hub = start();

console.log('— ⑧ the landing: another file comes over the copy, and the windows drawn from the old one still stand');
{
  const ROUTES = 'src/routes/sessions.js', NEW = run(7, 12), MOVED = 'resident-moved';
  const service = (m, TS = hub.TS) => TS.createTranscriptService({ activeSessions: new Map(), createSessionMessages: readersOf(hub), hosts: m.hm }), of = (m, c, rs) => ({ backend: 'claude', sessionId: c, cwd: CWD, host: m.id, rs });
  const page = async (svc, m, c, mark, o = {}) => { const p = await svc.page({ ...of(m, c, mark), ...o }, { offset: 0, limit: 50, rs: mark }); return p.refused || drawn(p.messages); }, map = async (svc, m, c, mark) => { const t = await svc.turnmap(of(m, c, mark), { rs: mark }); return t.refused || `${t.turns.length} turns`; };
  // the door of the older lines and of the search, as the page asks it
  const finds = (m, R = require(path.join(REPO, ROUTES))) => {
    R.setup({ activeSessions: new Map(), webuiPids: new Set(), refreshWebuiPids() { }, createSessionMessages: readersOf(hub), BUFFERS_DIR: buffersDir, PERMISSION_MODES: [], hosts: m.hm, serverSetting: () => undefined });
    const handle = R.router.stack.filter((x) => x.route && x.route.path === '/api/session-history-gap' && x.route.methods.get).pop().route.stack[0].handle;
    return async (c, mark, q) => {
      let body = null; const res = { statusCode: 200, status: (n) => { res.statusCode = n; return res; }, json: (x) => { body = x; return res; }, set: () => res, setHeader() { }, on() { }, end() { } };
      await handle({ query: { backend: 'claude', backendSessionId: c, cwd: CWD, host: m.id, rs: mark, search: q, page: '1' }, headers: {}, on() { } }, res);
      return body && (body.refused || (Array.isArray(body.hits) ? `${body.hits.length} found` : JSON.stringify(body)));
    };
  };
  const story = async (TS) => {
    const c = newId(), m = machine(hub), srv = server(hub, m), [p, q] = [srv.page(), srv.page()], svc = service(m, TS), find = finds(m);
    claude(c, turns(c, 1, 3));
    const a = await p.open('v', c), own = `${await page(svc, m, c, a.residentMark)}, ${m.ops.length} asked`, end = `${await page(svc, m, c, a.residentMark, { end: true })}, ${m.ops.length} asked`;
    fs.appendFileSync(path.join(farClaude, c + '.jsonl'), turns(c, 4, 4)); await m.look(c); const grown = `${await page(svc, m, c, a.residentMark)} ${p.moved()}`;
    claude(c, turns(c, 7, 12)); const b = await q.open('w', c);
    return { own, end, grown, old: [await page(svc, m, c, a.residentMark), await page(svc, m, c, a.residentMark, { end: true }), await map(svc, m, c, a.residentMark), await find(c, a.residentMark, 'VS-A8 ')].join(' · '), told: p.moved(), now: [await page(svc, m, c, b.residentMark), await map(svc, m, c, b.residentMark), await find(c, b.residentMark, 'VS-A8 ')].join(' · ') };
  };
  const g = await story();
  ok(g.own === `${run(1, 3)}, 0 asked` && g.end === '999, 1 asked', `before it: an older page of the window is the copy's it was drawn from, what is new at its end the machine's agent's: ${g.own}; ${g.end}`, g);
  ok(g.grown === `${run(1, 4)} `, `a file that only grew is the same file: nothing refused, nobody told: ${g.grown}`, g);
  ok(g.old === [MOVED, MOVED, MOVED, MOVED].join(' · ') && g.told === 'v', `another window's look lands another file: a page, an ask at the end, the map and the search of the old one are refused by name, and its window is told: ${g.old}`, g);
  ok(g.now === `${NEW} · 6 turns · 1 found`, `the window drawn since asks as ever: ${g.now}`, g);
  const unjudged = await story(copyOf(SERVICE, 'const copyMovedNow = (r) => r.since !== null && STANDS', 'const copyMovedNow = (r) => false && STANDS', 'the mark not judged')), byAgent = await story(copyOf(SERVICE, '    if (r.since !== null && !r.end) return undefined;', '    ', 'the agent asked for a marked window')), atEnd = await story(copyOf(SERVICE, 'if (r.since !== null && !r.end) return undefined;', 'if (r.since !== null) return undefined;', 'its end asked of the copy'));
  ok(unjudged.old === `${NEW} · 999 · 6 turns · ${MOVED}`, `RED (the mark not judged): pages and a map of another file beside the old window: ${unjudged.old}`, unjudged);
  ok(byAgent.own === '999, 1 asked' && atEnd.end === `${run(1, 3)}, 0 asked`, `RED (its older pages the agent's: ${byAgent.own}); (its end the copy's: nothing new until a look): ${atEnd.end}`, { byAgent: byAgent.own, atEnd: atEnd.end });
  // TWO KINDS OF MARK IN ONE FIELD: a View History of this machine says which list it drew (src/view-list.js), a paired machine's window when its copy was read. The
  // second is judged by the landings alone and names no list, so where nothing landed its page, its map and a search of the copy are answered, each hit at its place
  const kinds = async (TS) => {
    const c = newId(), m = machine(hub), svc = service(m, TS), fp = path.join(COPIES, m.id, `${c}.jsonl`); claude(c, turns(c, 1, 3)); const { residentMark: rs } = await server(hub, m).page().open('v', c), ref = of(m, c, rs), by = { rs, sid: 'v' };
    const a = await svc.page(ref, { offset: 0, limit: 50, ...by }), t = await svc.turnmap(ref, by), s = await svc.searchPage(ref, fp, 'VS-A2 ', { gap: { tailStartLine: 0, totalLines: 6 }, ...by });
    return `${a.refused || drawn(a.messages)} · ${t.refused || `${t.turns.length} turns`} · ${s.hits.map((h) => (h.index === undefined ? 'no place' : a.messages[h.index] ? drawn([a.messages[h.index]]) : 'at its place')).join()}${s.listMoved ? ', moved' : ''}`;
  };
  const apart = await kinds(), asList = await kinds(copyOf(SERVICE, '    if (r.host) rs = null;', '    ', 'one kind read as the other, a page and the map')), found = await kinds(copyOf(SERVICE, '|| !ref.host && ((typeof rs', '|| ((typeof rs', 'one kind read as the other, a search'));
  ok(apart === `${run(1, 3)} · 3 turns · (2)` && asList === `${MOVED} · ${MOVED} · at its place` && found === `${run(1, 3)} · 3 turns · no place, moved`, `a paired machine's mark is never read as a list's: ${apart}; RED (read as one by a page and the map): both refused though no file landed: ${asList}; RED (by a search): its hit without a place: ${found}`, { apart, asList, found });
  // the ask's own look lands it: nothing of the new file goes out under the old mark
  const itself = async ({ TS, R } = {}) => {
    const out = [];
    for (const how of ['page', 'search']) { const c = newId(), m = machine(hub), p = server(hub, m).page(); claude(c, turns(c, 1, 3)); const { residentMark: mark } = await p.open('v', c); claude(c, turns(c, 7, 12)); out.push(how === 'page' ? await page(service(m, TS && TS()), m, c, mark) : await finds(m, R && R())(c, mark, 'VS-A8 ')); }
    return out.join(' · ');
  };
  const within = await itself(), late = await itself({ TS: () => copyOf(SERVICE, 'if (v.moved || (r0.host && !held && await copyMoved(ref))) return', 'if (v.moved) return', 'judged before alone'), R: () => copyOf(ROUTES, '    res.json = (body) => (res.statusCode !== 200 || !transcripts.copyMovedNow(ref) ? json(body) : transcripts.copyMoved(ref).then((moved) => (moved ? movedOut() : json(body))));\n', '', 'its answer not judged') });
  ok(within === `${MOVED} · ${MOVED}` && late === `${NEW} · 1 found`, `the ask whose own look lands the file is refused too: ${within}; RED (judged before the look alone): ${late}`, { within, late });
  // a landing that did not come about takes nothing from anybody
  const cut = async (HM) => { const c = newId(), m = machine(hub, HM), p = server(hub, m).page(), svc = service(m); claude(c, turns(c, 1, 3)); const { residentMark: mark } = await p.open('v', c); claude(c, turns(c, 7, 12)); return `${await cutLanding(m, c)} ${svc.copyMovedNow(of(m, c, mark))}`; };
  const whole = await cut(), taken = await cut(copyOf(HOSTS, 'if (!(flight.said && flight.said.landed)) STANDS.notLanded(slot);', '', 'its end not told').HostManager);
  ok(whole === 'true false' && taken === 'true true', `a landing whose bytes were never written: the window's mark holds (${whole}); RED: ${taken}`, { whole, taken });
  // a LIVE conversation drawn from the copy goes, and its pages draw it from the file that landed
  const live = async (WSH) => {
    const c = newId(), m = machine(hub), srv = server({ ...hub, WSH }, m), [p, q] = [srv.page(), srv.page()]; claude(c, turns(c, 1, 3)); srv.live('sess-1', c);
    const a = await p.live('sess-1'); claude(c, turns(c, 7, 12)); await q.open('q', c); const told = p.order('sess-1'), b = await p.live('sess-1');
    return `${drawn(a.messages)} ${typeof a.residentMark} · ${told} · ${drawn(b.messages)} ${Number(b.residentMark) > Number(a.residentMark)}`;
  };
  const goes = await live(hub.WSH), stays = await live(copyOf(SOCKET, '(had === true || landedSince(s)) &&', 'had === true &&', 'a live one not told of it'));
  ok(goes === `${run(1, 3)} string · attached let-go · ${NEW} true` && stays === `${run(1, 3)} string · attached · ${NEW} true`, `a live conversation: ${goes}; RED: ${stays}`, { goes, stays });
  // …also one whose copy stood still in between, of which it was told nothing
  const waited = async (WSH) => {
    const c = newId(), m = machine(hub), srv = server({ ...hub, WSH }, m), [p, q] = [srv.page(), srv.page()]; claude(c, turns(c, 1, 3)); srv.live('sess-1', c);
    await p.live('sess-1'); claude(c, turns(c, 7, 12)); m.cut = true; const held = drawn((await q.open('q', c)).messages), then = p.order('sess-1');
    m.cut = false; m.hm._hostDownUntil?.clear(); await q.open('q2', c); return `${held} · ${then} · ${p.order('sess-1')}`;
  };
  const lets = await waited(hub.WSH), keepsOld = await waited(copyOf(SOCKET, '(had === true || landedSince(s)) &&', 'had === true &&', 'its landing not looked for'));
  ok(lets === `${run(1, 3)} |waits · attached · attached let-go` && keepsOld === `${run(1, 3)} |waits · attached · attached`, `a live conversation whose copy stood still, and then its file lands: ${lets}; RED: ${keepsOld}`, { lets, keepsOld });
  // A LOOK THAT MACHINE'S LIST HELD BACK (row B-0577), AND THE COPY UNDER IT: a window that nobody opened is drawn from the kept copy and says «not looked at». No load, yet its cards are
  // that copy's, whole: it bears the copy's mark, so where a person's look lands another file its pages are refused by name and it is drawn anew, a live one too — whose line goes with it
  const nobody = async (WSH, still, HM) => {
    const c = newId(), m = machine(hub, HM), srv = server({ ...hub, WSH }, m), [p, q] = [srv.page(), srv.page()], svc = service(m); q.sock._actBy = 'human:0123456789ab';
    claude(c, turns(c, 1, 3)); await m.look(c); if (still) { claude(c, turns(c, 4, 6)); m.cut = true; await m.look(c); m.cut = false; m.hm._hostDownUntil?.clear(); }
    m.holds = true; srv.live('sess-1', c); const cause = (f) => (f.historyNotLoadedInfo || {}).readerCause || 'loaded';
    const a = await p.live('sess-1'), v = await p.open('v', c), clock = still ? ` · ${(await p.ask('v', c, true)).historyNotLoaded}` : '', first = `${drawn(a.messages)} ${cause(a)} ${typeof a.residentMark} · ${drawn(v.messages)} ${cause(v)} ${typeof v.residentMark}${clock}`;
    claude(c, turns(c, 7, 12)); await q.open('w', c); const told = `${p.moved()} ${p.order('sess-1')}`, old = [await page(svc, m, c, v.residentMark, { by: q.sock._actBy }), await page(svc, m, c, a.residentMark, { by: q.sock._actBy })].join(' '), b = await p.live('sess-1');
    return { first, told, old, then: `${drawn(b.messages)} ${cause(b)} ${p.order('sess-1')}` };
  };
  const held = await nobody(hub.WSH), heldStill = await nobody(hub.WSH, true), bareLive = await nobody(copyOf(SOCKET, 's._historyLoaded || notLooked(s._historyNotLoadedInfo) ? at : null', 's._historyLoaded ? at : null', 'no mark on a live one nobody looked at')), bareView = await nobody(copyOf(SOCKET, '(!sm.notLoaded || notLooked({ readerCause: sm.notLoadedReaderCause }))', '!sm.notLoaded', 'no mark on a history window nobody looked at'));
  ok(held.first === `${run(1, 3)} not-looked string · ${run(1, 3)} not-looked string` && held.told === 'v attached let-go' && held.old === `${MOVED} ${MOVED}` && held.then === `${NEW} not-looked attached let-go attached`, `nobody looked at that machine, and then a person's look lands another file: ${held.first}; told: ${held.told}; asked under the old marks: ${held.old}; then ${held.then}`, held);
  ok(heldStill.first === `${run(1, 3)} |waits not-looked string · ${run(1, 3)} |waits not-looked string · copy-stands` && heldStill.told === held.told && heldStill.old === held.old && heldStill.then === held.then, `…and the kept copy stood still: ${heldStill.first}; told: ${heldStill.told}; then ${heldStill.then}`, heldStill);
  const [marked, unmarked] = ['string', 'undefined'].map((x) => `${run(1, 3)} not-looked ${x}`);
  ok(bareLive.first === `${unmarked} · ${marked}` && bareLive.told === 'v attached' && bareLive.old === `${MOVED} 999`, `RED (no mark on the live one): it is told nothing, and its older pages are asked of the machine's agent, whose file is another one: ${bareLive.told}; ${bareLive.old}`, bareLive);
  ok(bareView.first === `${marked} · ${unmarked}` && bareView.told === held.told && bareView.old === `999 ${MOVED}`, `RED (no mark on the history window): the same of its pages: ${bareView.old}`, bareView);
  // …and a live window that is not on screen as its history goes attaches as one: it is handed what the hub holds of the run alone, no card of the file that is gone, and the new one's at its show
  const unseen = async (WSH) => {
    const c = newId(), m = machine(hub), srv = server({ ...hub, WSH }, m), [p, q] = [srv.page(), srv.page()]; q.sock._actBy = 'human:0123456789ab'; claude(c, turns(c, 1, 3)); await m.look(c); m.holds = true; srv.live('sess-1', c);
    await p.live('sess-1'); claude(c, turns(c, 7, 12)); await q.open('w', c); const told = p.order('sess-1'), b = await p.live('sess-1', { shown: false }), s = await p.live('sess-1');
    return `${told} · ${drawn(b.messages) || 'no card'} ${b.historyNotLoaded} ${typeof b.residentMark} · ${drawn(s.messages)} ${typeof s.residentMark}`;
  };
  const away1 = await unseen(hub.WSH), keeps = await unseen(copyOf(SOCKET, 'if (hidden && (!session._historyNotLoaded || unlookedLetGo(session))) {', 'if (hidden && !session._historyNotLoaded) {', 'its cause kept as another page\'s'));
  ok(away1 === `attached let-go · no card not_shown undefined · ${NEW} string` && keeps === `attached let-go · ${run(1, 3)} transcript_reader_restarting undefined · ${NEW} string`, `one that is not on screen then: ${away1}; RED (its cause kept): the cards of the file that is gone stay, under no mark: ${keeps}`, { away1, keeps });
  // …AND THAT PERSON'S LOOK GOES OUT IN THE PERSON'S NAME, or it would be held back as the others are: no file would land
  const unnamed = await nobody(hub.WSH, false, copyOf(HOSTS, 'root: rf.root, later, by, near, over: ', 'root: rf.root, later, near, over: ', 'the fetch without who asked').HostManager);
  ok(unnamed.first === held.first && unnamed.told === ' attached' && unnamed.then === `${run(1, 3)} not-looked attached attached`, `RED (the fetch does not say who asked): the person's look is held back too, nothing lands and nobody is told: ${unnamed.told}; then ${unnamed.then}`, unnamed);
  // …and one that is attached just as the bytes are written: what ran since is in no copy, so its history goes when they stand, and stays where they never do
  const during = async (WSH, stands) => {
    const c = newId(), m = machine(hub), srv = server({ ...hub, WSH }, m), p = srv.page(), fp = path.join(COPIES, m.id, `${c}.jsonl`); claude(c, turns(c, 1, 3)); srv.live('sess-1', c);
    const a = await p.live('sess-1'); hub.STANDS.landed(fp); await p.live('sess-1'); const held = p.order('sess-1');
    if (stands) hub.STANDS.landed(fp, true); else hub.STANDS.notLanded(fp);
    const then = p.order('sess-1'), b = await p.live('sess-1');
    return `${held} · ${then} · ${Number(b.residentMark) > Number(a.residentMark)} ${hub.STANDS.movedSince(m.id, 'claude', c, Number(b.residentMark))}`;
  };
  const anew = await during(hub.WSH, true), asHeld = await during(hub.WSH, false), tooSoon = await during(copyOf(SOCKET, 's._copyMark, { whole: true });', 's._copyMark);', 'let go for a landing that has only begun'), false);
  ok(anew === 'attached attached · attached attached let-go · true false' && asHeld === 'attached attached · attached attached · false false', `one attached while a file lands goes when it stands, and is read anew under a mark that holds: ${anew}; where the write fails it keeps its history: ${asHeld}`, { anew, asHeld });
  ok(tooSoon.startsWith('attached let-go attached · '), `RED (let go for a landing that has only begun): gone for a file that never came: ${tooSoon}`, tooSoon);
  // an ask of a window that comes while the bytes are written waits for how that ends
  const askedMid = async (stands, TS) => {
    const c = newId(), m = machine(hub), p = server(hub, m).page(), svc = service(m, TS), fp = path.join(COPIES, m.id, `${c}.jsonl`); claude(c, turns(c, 1, 3)); const { residentMark: mark } = await p.open('v', c);
    hub.STANDS.landed(fp); let said = null; const ask = svc.copyMoved(of(m, c, mark)).then((x) => { said = x; }); for (let k = 0; k < 50; k++) await new Promise((go) => setImmediate(go)); const early = said;
    if (stands) hub.STANDS.landed(fp, true); else hub.STANDS.notLanded(fp);
    await ask; return `${early} ${said}`;
  };
  const waitsFor = `${await askedMid(true)} · ${await askedMid(false)}`, atOnce = await askedMid(false, copyOf(SERVICE, ' await STANDS.recordsHome(r.host, r.backend, r.sessionId); } catch { }\n    return copyMovedNow(r);', ' } catch { }\n    return copyMovedNow(r);', 'judged while the bytes are written'));
  ok(waitsFor === 'null true · null false' && atOnce === 'true true', `an ask while the bytes are written is judged by how that ends: ${waitsFor}; RED (judged at once): refused for a file that never came: ${atOnce}`, { waitsFor, atOnce });
  // …and so does an answer that is ready when they begin to be written: they begin behind that ask's own look and wait, and end when somebody asks about them
  const readyMid = async (stands, R) => {
    const c = newId(), m = machine(hub), p = server(hub, m).page(), fp = path.join(COPIES, m.id, `${c}.jsonl`), look = m.hm.fetchTranscript, { movedSince, recordsHome } = hub.STANDS; claude(c, turns(c, 1, 3)); const { residentMark: mark } = await p.open('v', c);
    let looked = false, begun = false, asked = 0; m.hm.fetchTranscript = async (...x) => { const r = await look(...x); looked = true; return r; };
    hub.STANDS.recordsHome = async (...x) => { await recordsHome(...x); if (looked && !begun) { begun = true; hub.STANDS.landed(fp); } };   // the last wait before the older lines are read
    hub.STANDS.movedSince = (...x) => { const r = movedSince(...x); if (r && !asked++) setImmediate(() => (stands ? hub.STANDS.landed(fp, true) : hub.STANDS.notLanded(fp))); return r; };
    try { return `${await finds(m, R)(c, mark, 'VS-A2 ')} ${asked > 0}`; } finally { Object.assign(hub.STANDS, { movedSince, recordsHome }); }
  };
  const ready = `${await readyMid(false)} · ${await readyMid(true)}`, hasty = await readyMid(false, copyOf(ROUTES, 'transcripts.copyMoved(ref).then((moved) => (moved ? movedOut() : json(body)))', "json({ refused: 'resident-moved' })", 'an answer refused while the bytes are written'));
  ok(ready === `1 found true · ${MOVED} true` && hasty === `${MOVED} true`, `an answer that is ready while the bytes are written goes out where they never stand, and is refused where they do: ${ready}; RED (refused at once): ${hasty}`, { ready, hasty });
  // a window drawn from the new file joins no read of the old one that is still on its way
  const unjoinedRead = async (TS) => {
    const c = newId(), m = machine(hub), p = server(hub, m).page(), read = readersOf(hub), wait = {}; let slow = false, go = null;
    const svc = TS.createTranscriptService({ activeSessions: new Map(), hosts: m.hm, createSessionMessages: (s, id) => { const r = read(s, id), records = r.rawAsync.bind(r); if (slow) { slow = false; r.rawAsync = async (...a) => { const all = await records(...a); wait.read(); await wait.over; return all; }; } return r; } });
    claude(c, turns(c, 1, 3)); const { residentMark: old } = await p.open('v', c), isRead = new Promise((r) => { wait.read = r; }); wait.over = new Promise((r) => { go = r; });
    slow = true; const first = page(svc, m, c, old); await isRead; claude(c, turns(c, 7, 12)); await m.look(c); const { residentMark: now } = await p.open('w', c), second = page(svc, m, c, now);
    for (let k = 0; k < 50; k++) await new Promise((r) => setImmediate(r)); go(); return `${await second} · ${await first}`;
  };
  const alone = await unjoinedRead(hub.TS), joinedOld = await unjoinedRead(copyOf(SERVICE, 'if (flying && !(flying.at && STANDS.movedSince(r.host, r.backend, r.sessionId, flying.at))) {', 'if (flying) {', 'a read of the file before joined'));
  ok(alone === `${NEW} · ${MOVED}` && joinedOld === `${run(1, 3)} · ${MOVED}`, `a page asked under the new mark while a read of the old file is on its way: ${alone}; RED (that read joined): ${joinedOld}`, { alone, joinedOld });
  // a window whose socket was gone at the landing says on its next one when its read of the copy began
  const away = async (WSH) => {
    const c = newId(), m = machine(hub), srv = server({ ...hub, WSH }, m), [p, q, r] = [srv.page(), srv.page(), srv.page()]; claude(c, turns(c, 1, 3));
    const a = await p.open('v', c); claude(c, turns(c, 7, 12)); const b = await q.open('w', c);
    await r.here('v', c, false, { mark: a.residentMark }); await r.here('w', c, false, { mark: b.residentMark }); return r.moved();
  };
  const back = await away(hub.WSH), unsaidMark = await away(copyOf(SOCKET, ' || (mark > 0 && STANDS.movedSince(data.host, data.backend, bsid, mark))', '', 'its mark not looked at'));
  ok(back === 'v' && unsaidMark === '', `a landing while its socket was gone: told on the new one, and no other window (${back}); RED: «${unsaidMark}»`, { back, unsaidMark });
  // a file read whole that begins with every byte of the copy is that file, grown: written anew under its name, say
  const goesOn = async (HM) => {
    const c = newId(), m = machine(hub, HM), p = server(hub, m).page(), first = turns(c, 1, 3); claude(c, first); const { residentMark: mark } = await p.open('v', c), was = m.record(c).ino;
    claude(c, first + turns(c, 4, 5)); await m.look(c); return `${m.record(c).ino !== was} ${await page(service(m), m, c, mark)} ${p.moved()}`;
  };
  const same = await goesOn(hub.HostManager), counted = await goesOn(copyOf(HOSTS, "if (n < ask || step.compare(data, at, at + n, 0, n) !== 0) return false;", 'return false;', 'not compared').HostManager);
  ok(same === `true ${run(1, 5)} ` && counted === `true ${MOVED} v`, `a file read whole that only grew takes nothing from its windows: ${same}; RED (never compared): ${counted}`, { same, counted });
  // a machine whose agent answers no question about a transcript: what is new at a window's end is looked for at each ask, as before; its older pages are not
  const pace = async (TS) => {
    const c = newId(), m = machine(hub), p = server(hub, m).page(), svc = service(m, TS), cost = async (o) => { const n = m.looks; for (let k = 0; k < 3; k++) await page(svc, m, c, mark, o); return m.looks - n; }; m.old = 'none'; claude(c, turns(c, 1, 3));
    const { residentMark: mark } = await p.open('v', c); return `${await cost({ end: true })} ${await cost({})}`;
  };
  const paced = await pace(), slowed = await pace(copyOf(SERVICE, '(r.since !== null && !r.end) ||', 'r.since !== null ||', 'its end at the pages\' pace'));
  ok(paced === '3 1' && slowed === '1 0', `three asks at its end, then three older pages: ${paced} looks at the machine; RED (its end at the pages' pace): ${slowed}`, { paced, slowed });
  // the older lines may be the first that reads a copy in this hub's life: whose the copy is, and when a file landed over it, is known before they go
  const beside = async (make) => {
    const c = newId(), m = machine(hub), w = server(hub, m).page(), twin = m.also = m.id + 'b', other = (hm) => hm._state.hosts.push({ id: twin, name: 'Q', transport: 'dial' }); other(m.hm);
    claude(c, turns(c, 1, 3)); await m.look(c); const a = await w.open('v', c, { host: twin }); claude(c, turns(c, 7, 12)); await m.look(c);
    hub = start(); const n = machine(hub, hub.HostManager, m.id), svc = service(n, make && make()), ask = { ...of(n, c, a.residentMark), host: twin }; n.also = twin; other(n.hm);
    return `${drawn(a.messages)} · ${await svc.copyMoved(ask)} ${(await svc.gapInfo(ask), svc.copyMovedNow(ask))}`;
  };
  const known1 = await beside(), blind = await beside(() => copyOf(SERVICE, 'if (r.since !== null && fp) { for (', 'if (false) { for (', 'its reader not noted'));
  ok(known1 === `${run(1, 3)} · false true` && blind === `${run(1, 3)} · false false`, `after a start, the other machine's window asks older lines first: judged before they go (${known1}); RED: ${blind}`, { known1, blind });
  // the rescue of a file rewrites it: a copy is not rewritten, whichever door named it
  const rescued = async (TS) => { const c = newId(), m = machine(hub), ops = [], seam = async (op) => { ops.push(op); throw new Error('no worker here'); }; claude(c, turns(c, 1, 3)); await m.look(c); const code = await service(m, TS).rescue({ backend: 'claude', sessionId: c, cwd: CWD }, { call: seam, ask: seam }).then(() => 'done', (e) => e.code || 'thrown'); return `${code} ${ops.length > 0}`; };
  const refusedIt = await rescued(), rewrites = await rescued(copyOf(SERVICE, "    if (STANDS.isCopy(fp)) throw before(", '    if (false) throw before(', 'a copy rescued'));
  ok(refusedIt === 'transcript-is-a-copy false' && / true$/.test(rewrites), `a rescue of a paired machine's conversation is refused by name before any step: ${refusedIt}; RED: ${rewrites}`, { refusedIt, rewrites });
  // a hub started again knows it from the copy's record: the old window is refused, the newer one is not drawn anew for nothing
  const after = async (HM) => {
    const c = newId(), m = machine(hub, HM), p = server(hub, m).page(); claude(c, turns(c, 1, 3)); const a = await p.open('v', c); claude(c, turns(c, 7, 12)); const b = await p.open('v', c);
    hub = start(); const n = machine(hub, hub.HostManager, m.id), svc = service(n);
    return `${await page(svc, n, c, a.residentMark)} · ${await page(svc, n, c, b.residentMark)}`;
  };
  const known = await after(hub.HostManager), forgotten = await after(copyOf(HOSTS, '{ landedAt: STANDS.tick() }', '{}', 'not in the record').HostManager);
  ok(known === `${MOVED} · ${NEW}` && forgotten === `${NEW} · ${NEW}`, `started again: ${known}; RED (the landing not in the copy's record): ${forgotten}`, { known, forgotten });
  // …and a copy whose record knows no landing (an earlier version wrote it) is its conversation's all the same: the next file that lands over it is told
  const unnoted = async (HM) => {
    const c = newId(), m = machine(hub), p = server(hub, m).page(), at = path.join(COPIES, m.id, `${c}.jsonl.meta`); claude(c, turns(c, 1, 3)); const a = await p.open('v', c);
    const { landedAt, ...earlier } = m.record(c); fs.writeFileSync(at, JSON.stringify(earlier));
    hub = start(); const n = machine(hub, HM ? HM() : hub.HostManager, m.id), r = server(hub, n).page(); await r.here('v', c, false, { mark: a.residentMark }); const quiet = r.moved();
    claude(c, turns(c, 7, 12)); await n.look(c); return `${Number(landedAt) > 0} «${quiet}» «${r.moved()}»`;
  };
  const heard = await unnoted(), unheard = await unnoted(() => copyOf(HOSTS, 'if (r.read) STANDS.readBy(fp, of);', 'if (r.landedAt || r.word) STANDS.readBy(fp, of);', 'an earlier record not taken for a copy of its own').HostManager);
  ok(heard === 'true «» «v»' && unheard === 'true «» «»', `started again, a copy whose record knows no landing: another file lands, and its window is told: ${heard}; RED: ${unheard}`, { heard, unheard });
  // …and a copy that is gone, by its record in the middle of a landing: that record is the conversation's all the same
  const lost = async (HM) => {
    const c = newId(), m = machine(hub), p = server(hub, m).page(); claude(c, turns(c, 1, 3)); const a = await p.open('v', c); claude(c, turns(c, 7, 12)); const was = await cutLanding(m, c);
    fs.unlinkSync(path.join(COPIES, m.id, `${c}.jsonl`)); hub = start(); const n = machine(hub, HM ? HM() : hub.HostManager, m.id); return `${was} ${await page(service(n), n, c, a.residentMark)}`;
  };
  const goneToo = await lost(), unsaidGone = await lost(() => copyOf(HOSTS, "catch (e) { if (e && e.code === 'ENOENT') return { word: null, landedAt, read }; throw e; }", "catch (e) { if (e && e.code === 'ENOENT') return { word: null, landedAt: 0, read: false }; throw e; }", 'a record without its copy passed over').HostManager);
  ok(goneToo === `true ${MOVED}` && unsaidGone === `true ${NEW}`, `started again, the copy gone and its record in the middle of a landing: the old window's page is refused (${goneToo}); RED: ${unsaidGone}`, { goneToo, unsaidGone });
  // …and one that stopped between the bytes of a landing and their record: the look that finds them whole says the landing in the record it writes
  const halfway = async (HM, grows) => {
    const c = newId(), m = machine(hub), p = server(hub, m).page(); claude(c, turns(c, 1, 3)); const a = await p.open('v', c); claude(c, turns(c, 7, 12));
    const { _landCacheWhole: whole, _landCacheMeta: meta } = m.hm; let bytes = false;
    m.hm._landCacheWhole = async function (...x) { const r = await whole.apply(this, x); bytes = true; return r; };
    m.hm._landCacheMeta = async function (...x) { if (bytes) throw Object.assign(new Error('the hub was stopped'), { code: 'ECACHEWRITE' }); return meta.apply(this, x); };
    await m.look(c); hub = start(); const n = machine(hub, HM ? HM() : hub.HostManager, m.id); let again = '';
    if (grows) {   // that look brings what the file grew by, and stops once more behind the record it writes first
      fs.appendFileSync(path.join(farClaude, c + '.jsonl'), turns(c, 13, 13)); const { _landCacheMeta: mark } = n.hm, stop = () => { again = 'again '; throw Object.assign(new Error('the hub was stopped'), { code: 'ECACHEWRITE' }); };
      n.hm._appendDeltaAt = async (fp, at, bytes, before) => { await before(); stop(); }; n.hm._landCacheWhole = async () => stop();
      n.hm._landCacheMeta = async function (...x) { if (again) stop(); return mark.apply(this, x); };
    }
    await n.look(c); const record = n.record(c);
    hub = start(); const last = machine(hub, hub.HostManager, m.id); return `${again}${bytes} ${!!record.landing} · ${await page(service(last), last, c, a.residentMark)}`;
  };
  const twice = await halfway(), once = await halfway(() => copyOf(HOSTS, '(landsAnew || landingNamed ?', '(landsAnew ?', 'the cut one not said').HostManager);
  ok(twice === `true false · ${MOVED}` && once === `true false · ${NEW}`, `a landing cut in the middle, and two starts: ${twice}; RED (not said in the record that ends it): ${once}`, { twice, once });
  const thrice = await halfway(null, true), dropped = await halfway(() => copyOf(HOSTS, 'sizeExact: true, ...landedNow() }, id)', 'sizeExact: true }, id)', 'the growth\'s own record silent').HostManager, true);
  ok(thrice === `again true false · ${MOVED}` && dropped.startsWith('again true false · ') && !dropped.includes(MOVED), `…and cut once more, as the next look brings what the file grew by: ${thrice}; RED (the record written before that growth says nothing of it): ${dropped}`, { thrice, dropped });
}

console.log('— ⑨ the end alone (step B): past the fetch\'s bound the copy is made shorter, or its last rows are others, and a card\'s line lay behind that place');
{
  const MOVED = 'resident-moved', PAD = '.'.repeat(700);
  const story = async (HM, goesOn) => {
    const c = newId(), m = machine(hub, HM), srv = server(hub, m), [p, q] = [srv.page(), srv.page()], svc = hub.TS.createTranscriptService({ activeSessions: new Map(), createSessionMessages: readersOf(hub), hosts: m.hm });
    const lineOf = async (rs, words, totalLines) => { const s = await svc.searchPage({ backend: 'claude', sessionId: c, cwd: CWD, host: m.id, rs }, path.join(COPIES, m.id, `${c}.jsonl`), words, { gap: { tailStartLine: 0, totalLines }, rs, sid: 'v' }); return (s.hits || []).map((h) => h.line).join() || 'no line'; };   // where a card stands in the copy, as a search tells it
    const older = async (mark) => { const r = await svc.page({ backend: 'claude', sessionId: c, cwd: CWD, host: m.id, rs: mark }, { offset: 0, limit: 50, rs: mark }); return r.refused || drawn(r.messages); };
    const kept = turns(c, 1, 9, PAD), taken = turns(c, 10, 12, PAD), file = kept + (goesOn ? turns(c, 20, 20) : ''), n = file.split('\n').length - 1, at = path.join(farClaude, c + '.jsonl');
    fs.writeFileSync(at, kept + taken); srv.live('sess-1', c); const a = await p.live('sess-1'), v = await p.open('v', c), stood = await lineOf(v.residentMark, 'VS-A12 ', 24);
    fs.writeFileSync(at, file); m.cap = 4000;   // in place, as its program cuts it: the same file, past the bound of a fetch
    await m.look(c); const told = `${p.moved()} ${p.order('sess-1')}`, b = await p.live('sess-1'), w = await q.open('w', c);
    return { before: `${drawn(a.messages)} · ${drawn(v.messages)}`, told, now: `${drawn(b.messages)} · ${drawn(w.messages)}`, old: `${await older(a.residentMark)} ${await older(v.residentMark)}`, fresh: await older(w.residentMark), behind: `${stood}, ${await lineOf(w.residentMark, 'VS-A12 ', n)}, ${await lineOf(w.residentMark, 'VS-A9 ', n)}`, stands: fs.readFileSync(path.join(COPIES, m.id, `${c}.jsonl`), 'utf8') === file };
  };
  const never = copyOf(HOSTS, 'if (!copyNow || headWord === false || !goesOnFrom(remotePath, size, localSize)) return false;', 'return false;', 'its end not asked for').HostManager;
  const untold = copyOf(HOSTS, [['landsAnew = true; over?.();', 'landsAnew = true;'], ['said.landed = true; over?.(true); dropScanMemo();\n      try { await this._landCacheMeta(metaPath, JSON.stringify(nextMeta({ size, mtime, remotePath, ...more', 'said.landed = true; dropScanMemo();\n      try { await this._landCacheMeta(metaPath, JSON.stringify(nextMeta({ size, mtime, remotePath, ...more']], null, 'the landing told to nobody').HostManager;
  for (const [what, goesOn] of [['cut and not grown', false], ['cut, and gone on', true]]) {
    const NOW = run(1, 9) + (goesOn ? ' 20 (20)' : ''), s = await story(hub.HostManager, goesOn), r = await story(never, goesOn), u = await story(untold, goesOn);
    ok(s.before === `${run(1, 12)} · ${run(1, 12)}` && s.stands && s.now === `${NOW} · ${NOW}` && s.fresh === NOW, `(${what}) the copy is the file, and what is opened since is drawn from it: ${s.now}`, s);
    ok(s.told === 'v attached let-go' && s.old === `${MOVED} ${MOVED}` && s.behind === '23, no line, 17', `(${what}) a history window is told and a live one let go: ${s.told}; asked under the old marks: ${s.old}. The card of the twelfth turn stood at line 23, behind where the two part; the window drawn anew finds it no more, and the ninth's stands where it stood: ${s.behind}`, s);
    ok(!r.stands && r.told === 'v attached' && r.now === `${run(1, 12)} · ${run(1, 12)} |large`, `RED (${what}, its end not asked for): the turns that were taken back stay, under the line that the file was replaced: ${r.now}`, r);
    ok(u.stands && u.told === ' attached' && u.old === `${NOW} ${NOW}`, `RED (${what}, the landing told to nobody): a window of twelve turns pages through the shorter file: ${u.old}`, u);
  }
}

report();
