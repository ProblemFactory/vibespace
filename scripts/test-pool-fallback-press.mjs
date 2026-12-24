#!/usr/bin/env node
// THE CONVERSATION's OWN PRESS (row B-d578, the fallback member — 主开发 r3918; its round's cure r4199), lane lg-providers: the strip's
// fact (the engine's fallbackFactOf) and the two doors that name ONE conversation, through the REAL engine on a real AccountManager,
// provider store and vault on a scratch dir, and the REAL account routes (create() on a handler map):
//   «Move to» — the open fallback ask's Allow once for ONE conversation (the tree's one verdict of a person; a field present but empty,
//     a list, «always» with a conversation: refused by name; pressed twice: one entry, one move, «already on its way»; the For-you
//     item's count drawn again at once; its own page request still passes);
//   «Move back» — F3b's press for ONE conversation (a bearer refused; one not on the pool's fallback refused by name; a move back
//     queued offers no second press);
//   THE PUSH — the strip's facts told through the session list's ONE notify point, debounced, only on a change;
// What becomes of a press afterwards has four suites of its own over the same world (scripts/lib/pool-press-world.mjs): -held (the spend ledger's own
// write), -ahead (a move or a restart ahead of it), -plain (the pool's plain restart ahead of it), -ends (how it ends) — B-574d, 主开发 r16801: one suite stood over ten seconds.
// Each red copy is LOADED and RUN. Split from test-pool-fallback (r4199 (7)): these scenes have their own row and reading.
import './scratch.mjs';
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, read, eq, landed, store, vault, ds, PSP, MP, world, fbItems, wall, onFbRec, ENG, cacheOf, hubRoad, nextSid, pressAt, alreadyTo } from './lib/pool-press-world.mjs';

const require = createRequire(import.meta.url);
const { ok, report } = checker();
const M = mutantCopies('pool-fallback-press', REPO);

console.log('— the conversation\'s own press: its fact, its two doors, the push');
{
  // (B-d578 r3918) THE CONVERSATION's OWN PRESS: its fact (fallbackFactOf) and the two routes naming ONE conversation — through the REAL
  // routes (account-usage-routes create() on a handler map) and the REAL engine of the world; a bearer refused; only THAT conversation acts
  {
    const AURc = require(path.join(REPO, 'src/server/account-usage-routes.js'));
    const PAGEc = { 'sec-fetch-site': 'same-origin' };
    const BEARc = 'Bearer ' + ['demo', '-key-', '0002'].join(''), VSSTc = 'Bearer ' + ['vs', 'st_'].join('') + 'demo0002';
    const mountRoutes = (w, MOD = AURc) => {
      const handlers = new Map();
      const app = { get: (p, h) => handlers.set('GET ' + p, h), post: (p, h) => handlers.set('POST ' + p, h), put: (p, h) => handlers.set('PUT ' + p, h), delete: (p, h) => handlers.set('DELETE ' + p, h), patch: (p, h) => handlers.set('PATCH ' + p, h), use: () => { }, locals: {} };
      const root = scratchDir('pool-fallback-press-routes'); fs.mkdirSync(path.join(root, 'data'), { recursive: true });
      w.mute(() => MOD.create({ app, rootDir: root, HOST: '127.0.0.1', CLAUDE_CMD: 'claude', NODE_CMD: 'node', CLAUDE_SUBSCRIPTION_LOGIN_HELPER: '/dev/null', activeSessions: w.sessions, auth: { enabled: false }, engine: w.eng,
        serverSetting: () => undefined, recordUsageAttribution() { }, liveAccountIdSet: () => new Set(), buildClaudeSubscriptionLoginCommand: () => 'true', getAccounts: () => w.am, getHosts: () => null, getMounts: () => null,
        getTelemetry: () => ({ ingestRemote: () => 0, centralSummary: () => ({}) }), getUsageHistory: () => null, getLoginExpiryWatch: () => ({ sweep: () => ({ resolved: [] }) }) }));
      // the routes wired their OWN (empty) provider store — its lookup's start prune emptied every pool's list, its spawn knows no
      // provider: the world's own wiring back (as wireAm), then each pool's list as the world set it
      w.am.setProviderLookup((a) => store.forAccount(a));
      w.am.setProviderRows(() => MP.rosterRowsOf(store.thirdParty(), { usable: (p) => vault.state() === 'unlocked' && store.hasKey(p.id) }));
      w.am.setProviderSpawn(PSP.create({ providers: store, dataDir: w.dataDir }), (id, be, model) => PSP.modelFor(store, id, model, be));
      for (const id of w.pools) w.am.updatePool(id, { fallbackProviders: [ds.id] });
      const call = async (key, params, body, headers = {}) => { const h = handlers.get(key); if (!h) return { missing: key }; let out = null, code = 200; const res = { json: (o) => { out = o; return res; }, status: (c) => { code = c; return res; } }; await w.mute(async () => h({ params, body, headers, socket: {} }, res)); return { code, body: out }; };
      return { call };
    };
    // «Move to»: three conversations wait at every member's wall; the pool asks (Ask me first)
    const toScene = async (engM = null, MOD = AURc) => {
      const wC = world(engM ? { engM } : {}); const rt = mountRoutes(wC, MOD);   // mounted first: the scene runs on the world's own wiring
      wC.client(); for (let i = 0; i < 3; i++) wC.mk('cp' + i); await wC.pass();
      const it = fbItems(wC)[0], ask = it && it.action.askId, fCan = wC.eng.fallbackFactOf('cp0');
      const bearer = await rt.call('POST /api/accounts/pool-cross/asks/:askId', { askId: ask }, { answer: 'once', sid: 'cp0' }, { authorization: VSSTc });
      const notWaiting = await rt.call('POST /api/accounts/pool-cross/asks/:askId', { askId: ask }, { answer: 'once', sid: 'nope' }, PAGEc);
      const page = await rt.call('POST /api/accounts/pool-cross/asks/:askId', { askId: ask }, { answer: 'once', sid: 'cp0' }, PAGEc);
      await landed(wC);
      const q = [...wC.eng._fbAsks.values()].find((x) => x.askId === ask);
      return { ask, fCan, bearer: bearer.code, notWaiting: notWaiting.code + ':' + (notWaiting.body && notWaiting.body.code), page: page.code + ':' + (page.body && page.body.queued), moved: wC.restarts().map((t) => t.serverId), own: wC.restarts().map((t) => t.own === true), kept: wC.restarts().map((t) => t.modelKept === true), left: q ? [...q.sids.keys()].sort() : null };
    };
    const tc = await toScene();
    ok(!!(tc.ask && tc.fCan && tc.fCan.can && tc.fCan.can.askId === tc.ask && tc.fCan.can.sid === 'cp0' && !tc.fCan.on),
      '(r3918) a conversation waiting at every member\'s wall while its pool ASKS carries {can: the fallback and the open ask} — its strip\'s «Move to»', tc.fCan);
    ok(tc.bearer === 403 && tc.notWaiting === '409:not_waiting' && tc.page === '200:1' && eq(tc.moved, ['cp0']) && eq(tc.own, [true]) && eq(tc.kept, [false]) && eq(tc.left, ['cp1', 'cp2']),
      '(r3918 (a) (f)) «Move to» BY REQUESTS: an agent\'s bearer is refused (the For-you road\'s own guard); a conversation not waiting is refused by name; the page\'s own request is the ask\'s Allow once for THAT conversation — it alone moves, the pool\'s other two still wait and the ask stays open for them; its row says the person moved it (r15131: over an account saved before)', tc);
    // «Move back»: two conversations on the fallback, a member can take them NOW
    const backScene = async (MOD = AURc) => {
      const wD = world({ aHealthy: true }); const rt = mountRoutes(wD, MOD);
      wD.client(); for (const sid of ['cb0', 'cb1']) onFbRec(wD, sid, { fromModel: 'sonnet' }); await wD.pass();
      const fOn = wD.eng.fallbackFactOf('cb0');
      const bearer = await rt.call('POST /api/accounts/:poolId/fallback/move-back', { poolId: wD.P }, { sids: ['cb0'] }, { authorization: BEARc });
      const notOn = await rt.call('POST /api/accounts/:poolId/fallback/move-back', { poolId: wD.P }, { sids: ['nope'] }, PAGEc);
      const page = await rt.call('POST /api/accounts/:poolId/fallback/move-back', { poolId: wD.P }, { sids: ['cb0'] }, PAGEc);
      await landed(wD);
      const moved = wD.restarts().map((t) => t.serverId);
      wall(wD); const fNo = wD.eng.fallbackFactOf('cb1');
      return { own: wD.restarts().map((t) => t.own === true), kept: wD.restarts().map((t) => t.modelKept === true), fOn, A: wD.A, bearer: bearer.code, notOn: notOn.code + ':' + (notOn.body && notOn.body.code), page: page.code + ':' + (page.body && page.body.queued), moved, fNo };
    };
    const bc = await backScene();
    ok(!!(bc.fOn && bc.fOn.on && bc.fOn.on.sid === 'cb0' && bc.fOn.on.back && bc.fOn.on.back.id === bc.A && !/@/.test(bc.fOn.on.back.name || '') && !bc.fOn.can),
      '(r3918) a conversation on its pool\'s fallback that a member can take NOW carries {on: the provider, back: that member BY NAME} — its strip\'s «Move back»', bc.fOn);
    ok(bc.bearer === 403 && bc.notOn === '409:not_on_fallback' && bc.page === '200:1' && eq(bc.moved, ['cb0']) && eq(bc.own, [true]) && eq(bc.kept, [true]),
      '(r3918 (f)) «Move back» BY REQUESTS: a bearer is refused; a conversation not on the pool\'s fallback is refused by name; the page\'s own request moves THAT conversation back only — the other stays on the fallback', bc);
    ok(!!(bc.fNo && bc.fNo.on && !bc.fNo.on.back && bc.fNo.on.why), '(r3918 (d)) with no member able to take it, the fact carries NO member and says why — the strip draws no press', bc.fNo);
    // RED (loaded, run): an engine copy whose «Allow once» ignores the named conversation queues the whole pool
    const tx = await toScene(M.load('src/server/usage-pool-engine.js', anchored(ENG, "  if (sid) {\n    if (answer !== 'once') return { ok: false, status: 400, code: 'bad_args', error: 'one conversation is answered «once» only' };", "  if (false) {\n    if (answer !== 'once') return { ok: false, status: 400, code: 'bad_args', error: 'one conversation is answered «once» only' };", 'the named conversation ignored'), 'eng-once-all'));
    ok(tx.moved.length === 3, 'CONTROL (loaded, run): an engine copy whose answer ignores the named conversation moves all three — «Move to» would spend for conversations nobody pressed ⇒ the leg goes RED', tx.moved);
    const tn = await toScene(M.load('src/server/usage-pool-engine.js', anchored(ENG, 'if (e.to === p.to) e.own = p.own = !!(p.own || e.own);', '', 'the press not kept'), 'eng-no-own'));
    ok(eq(tn.moved, ['cp0']) && eq(tn.own, [false]), 'RED (r15131): an engine copy that does not keep whose press it was: its restart reads as the pool\'s own — an account saved before it would stand over the move', tn.own);
    const AURS = read('src/server/account-usage-routes.js');
    const bx = await backScene(M.load('src/server/account-usage-routes.js', anchored(AURS, '    const r = engine.fallbackMoveBack(poolId, sids);', '    const r = engine.fallbackMoveBack(poolId, null);', 'the press for the whole pool'), 'routes-back-all'));
    ok(bx.moved.length === 2, 'CONTROL (loaded, run): a routes copy whose press drops the named conversation moves the pool\'s every one back ⇒ the «Move back» leg goes RED', bx.moved);
    // (r4199 (1) (2) (3) (4) (5)) THE «MOVE TO» DOOR, BY REQUESTS — the tree's one verdict of a person; ONE conversation named by a
    // non-empty string; «always» never with a conversation; pressed twice: one entry, one move, the second told «already on its way»
    const VSAK = 'Bearer ' + ['vs', 'ak_'].join('') + 'demo0003';   // an automation key's shape (built at runtime)
    const doorScene = async () => {
      const w = world(); const rt = mountRoutes(w); w.client(); for (let i = 0; i < 3; i++) w.mk('cd' + i); await w.pass();
      const ask = (fbItems(w)[0] || { action: {} }).action.askId, post = (body, h = PAGEc) => rt.call('POST /api/accounts/pool-cross/asks/:askId', { askId: ask }, body, h);
      const auto = await post({ answer: 'once', sid: 'cd0' }, { authorization: VSAK });
      const always = await post({ answer: 'always', sid: 'cd0' });
      const empty = await post({ answer: 'once', sid: '' }), nul = await post({ answer: 'once', sid: null }), list1 = await post({ answer: 'once', sid: ['cd0'] }), list2 = await post({ answer: 'once', sid: ['cd0', 'cd1'] });
      const crossAfter = w.am.get(w.P).crossProvider || 'never', queuedAfterRefusals = w.eng._fbQueue.size;
      const first = await post({ answer: 'once', sid: 'cd0' });
      const item = fbItems(w).find((x) => x.status === 'open'), itemText = item ? item.text : null;   // redrawn at once (no pass between)
      const second = await post({ answer: 'once', sid: 'cd0' });   // a second page's press on the same conversation
      await landed(w);
      const moves = w.restarts().filter((t) => t.serverId === 'cd0').length;
      const forYou = await post({ answer: 'once' });   // the For-you item's own page request (no conversation named): the whole ask, still a person's
      await landed(w);
      return { auto: auto.code + ':' + (auto.body && auto.body.code), always: always.code + ':' + (always.body && always.body.code), empty: empty.code, nul: nul.code, list1: list1.code, list2: list2.code, crossAfter, queuedAfterRefusals,
        first: first.code + ':' + (first.body && first.body.queued), itemText, second: second.code + ':' + (second.body && second.body.already) + ':' + (second.body && second.body.state), moves,
        forYou: forYou.code + ':' + (forYou.body && forYou.body.queued), all: w.restarts().map((t) => t.serverId).sort(), own: w.restarts().filter((t) => t.own === true).map((t) => t.serverId) };
    };
    const dc = await doorScene();
    ok(dc.auto === '403:human_only' && dc.always.startsWith('400:') && dc.crossAfter === 'never' && dc.queuedAfterRefusals === 0,
      '(r4199 (1) (3)) «Move to» is under the tree\'s ONE verdict of a person: an automation key\'s shape is refused (human_only), not only an agent\'s or a job\'s; «always» with a conversation named is refused — the pool is never switched to «Move without asking» by one conversation\'s press; nothing queued', dc);
    ok(dc.empty === 400 && dc.nul === 400 && dc.list1 === 400 && dc.list2 === 400,
      '(r4199 (2) (3)) a conversation field PRESENT but empty (\'\', null) or a LIST (one id or two) is refused by name — never read as «the whole ask», never a list\'s first id', dc);
    ok(dc.first === '200:1' && dc.itemText === '2 conversations of Pool "Team" wait at every member\'s wall: move them to DeepSeek?' && dc.second === '200:1:already' && dc.moves === 1,
      '(r4199 (3) (4) (5)) the same press twice: ONE queue entry and ONE move; the second press is told «already on its way» (never «could not move it»); the For-you item\'s count drawn again AT ONCE for the two still waiting', dc);
    ok(dc.forYou === '200:2' && eq(dc.all, ['cd0', 'cd1', 'cd2']) && eq(dc.own, ['cd0']),
      '(r4199 (1)) the For-you item\'s own page request on the same route still passes: its Allow once queues the two still waiting — three moves in all, each once; the two moved with the whole list carry no word of a press of their own (r15131)', dc);
    // (r4199 (4)) the ask SETTLED by the first page's press (its only conversation): the second page's press is still «already on its way»
    const lastScene = async () => {
      const w = world(); const rt = mountRoutes(w); w.client(); w.mk('cl0'); await w.pass();
      const ask = (fbItems(w)[0] || { action: {} }).action.askId, post = (body) => rt.call('POST /api/accounts/pool-cross/asks/:askId', { askId: ask }, body, PAGEc);
      const first = await post({ answer: 'once', sid: 'cl0' }), gone = ![...w.eng._fbAsks.values()].some((q) => q.askId === ask);
      const second = await post({ answer: 'once', sid: 'cl0' });
      return { first: first.code, gone, second: second.code + ':' + (second.body && second.body.state) };
    };
    const lc = await lastScene();
    ok(lc.first === 200 && lc.gone && lc.second === '200:already', '(r4199 (4)) the ask settled by the first press (its only conversation): a second page\'s press is told «already on its way» — never «the request is gone»', lc);
    // (r4204) «ALREADY» ONLY OF THE PLACE THE PRESS NAMED: a conversation moved BACK to a member a minute ago, not waiting, pressed
    // «Move to» from a stale page — where the ask is gone (the route) and where it is open for another conversation (the engine's answer)
    const staleScene = async (engM = null) => {
      const w = world({ aHealthy: true, ...(engM ? { engM } : {}) }); const rt = mountRoutes(w); w.client();
      onFbRec(w, 'cs0', { fromModel: 'sonnet' }); await w.pass();
      const back = await rt.call('POST /api/accounts/:poolId/fallback/move-back', { poolId: w.P }, { sids: ['cs0'] }, PAGEc);
      await landed(w);
      const moved = w.restarts().some((t) => t.serverId === 'cs0');
      const gone = await rt.call('POST /api/accounts/pool-cross/asks/:askId', { askId: 'ask-stale-gone' }, { answer: 'once', sid: 'cs0' }, PAGEc);
      const q = { askId: 'ask-stale-open', key: w.P + ':' + ds.id, poolId: w.P, pv: ds.id, sids: new Map([['cs9', Date.now()]]), todoId: null, n: 1 };
      const inAsk = w.mute(() => w.eng.answerFallbackAsk(q, 'once', Date.now(), { sid: 'cs0' }));
      return { back: back.code + ':' + (back.body && back.body.queued), moved, gone: gone.code + ':' + ((gone.body && (gone.body.state || gone.body.code)) || ''), inAsk: (inAsk.status || 200) + ':' + (inAsk.state || inAsk.code) };
    };
    const st = await staleScene();
    ok(st.back === '200:1' && st.moved && st.gone === '400:bad_args' && st.inAsk === '409:not_waiting',
      '(r4204) a conversation moved BACK to its member, not waiting, pressed «Move to» from a stale page is refused BY NAME — where the ask is gone and where one is open for another conversation — never told «already on its way» to a provider it is not going to', st);
    const stx = await staleScene(M.load('src/server/usage-pool-engine.js', anchored(anchored(ENG, 'way = fallbackMoveOf(sid, now) === q.pv ? { to: q.pv } : pressGoes(sid, now, q.pv);', 'way = fallbackMoveOf(sid, now) && { to: fallbackMoveOf(sid, now) };', 'any move counted in the ask'), "way = to && /^pv-/.test(String(to)) ? { to } : pressGoes(sid, now);", 'way = to && { to };', 'any move counted where the ask is gone'), 'engine-already-anywhere'));
    ok(stx.gone === '200:already' && stx.inAsk === '200:already', 'CONTROL (loaded, run): an engine copy that says «already» of ANY move (the answer before r4204) tells the stale page the conversation is on its way to the provider — both roads ⇒ the leg goes RED', stx);
    // (r4199 (6)) «Move back» while that conversation's move back is QUEUED (in a turn: it waits for the stop): the fact offers no second
    // press and says where it is going; the strip's facts are pushed after the press
    const queuedBack = async () => {
      // A MOVE BACK ALREADY QUEUED: its queue entry placed as a press makes it (the engine's own queueFallbackMove, by the person, to
      // member A — not pumped), so the fact is read with no verdict between; then the page's press on it — the strip's facts pushed
      const w = world({ aHealthy: true }); const rt = mountRoutes(w); w.client();
      onFbRec(w, 'cq0', { fromModel: 'sonnet' });
      await w.pass(); const before = w.eng.fallbackFactOf('cq0'), sig0 = w.eng._fbFactSig.get(w.P);
      w.eng.queueFallbackMove(w.P, 'cq0', w.A, 'person');
      const after = w.eng.fallbackFactOf('cq0');
      const press = await rt.call('POST /api/accounts/:poolId/fallback/move-back', { poolId: w.P }, { sids: ['cq0'] }, PAGEc);
      const sig1 = w.eng._fbFactSig.get(w.P);
      return { before: !!(before && before.on && !before.on.queued), press: press.code, after, pushed: sig1 !== sig0 };
    };
    const qb = await queuedBack();
    ok(!!(qb.before && qb.press === 200 && qb.after && qb.after.on && qb.after.on.queued === true && qb.after.on.back && qb.after.on.back.id && qb.pushed),
      '(r4199 (6)) a conversation whose move back is QUEUED carries {on, back, queued} — the strip offers no second «Move back» and says it is on its way; the press pushed the strip\'s facts', qb);
    // (r3918 (e)) A CHANGE REACHES EVERY PAGE BY THE PAYLOAD's OWN PUSH — the strip's facts told through the session list's ONE notify
    // point (server.js: broadcastActiveSessions, the /ws frame carrying poolFallback), debounced, only when they move
    const quiet = () => new Promise((r) => setTimeout(r, 360));   // past the engine's one debounce (300 ms)
    const pushScene = async (engM = null, full = true) => {
      const wN = full ? world({ bHealthy: true }) : null; if (wN) { wN.client(); wN.mk('cn0'); await wN.pass(); }   // a member serves: no fact
      const wP = world(engM ? { engM } : {}); wP.client(); wP.mk('cq0'); wP.mk('cq1');
      await wP.pass();                                                  // every member out, the pool asks: {can} for both
      const P = wP.P, sig1 = wP.eng._fbFactSig.get(P); if (full) await quiet(); const n1 = wP.lists.n;
      await wP.pass(); const sig2 = wP.eng._fbFactSig.get(P), again = wP.eng.tellFallbackFacts(P);   // nothing moved — nothing to tell
      const q = [...wP.eng._fbAsks.values()][0];
      wP.meta.mode = 'hold';   // its move's record write is held: the move is ON ITS WAY while cq0 still waits at the wall
      const r = q ? wP.mute(() => wP.eng.answerCrossProviderAsk(q.askId, { answer: 'once', sid: 'cq0' })) : null;   // the strip's press: cq0 queued
      const sig3 = wP.eng._fbFactSig.get(P); if (full) await quiet(); const n3 = wP.lists.n;
      await wP.pass();
      return { n0: wN ? wN.lists.n : null, n1, n3, sig1: typeof sig1, same: sig2 === sig1, again, moved: sig3 !== sig2, queued: r && r.queued,
        f0: wP.eng.fallbackFactOf('cq0'), f1: wP.eng.fallbackFactOf('cq1'), reAsked: !!q && [...wP.eng._fbAsks.values()].some((x) => x.sids.has('cq0')) };
    };
    const pc = await pushScene();
    ok(pc.n0 === 0 && pc.n1 === 1 && pc.same && pc.again === false && pc.moved && pc.n3 === 2,
      '(r3918 (e)) the strip\'s facts reach every page by the live payload\'s own push: nothing to say tells nothing; the ask filed tells ONCE (the session list\'s notify point, debounced); a pass with no change tells nothing; the strip\'s press tells at once', pc);
    ok(!!(pc.queued === 1 && pc.f0 === null && pc.f1 && pc.f1.can),
      '(r3918) a conversation already on its way (its own press; the move waits for its record) carries NO «Move to» at the next pass — no second press — while the pool still asks about the other', { f0: pc.f0, f1: pc.f1, reAsked: pc.reAsked });
    const px = await pushScene(M.load('src/server/usage-pool-engine.js', anchored(ENG, 'tellFallbackStatus(poolId); tellFallbackFacts(poolId, now); }', 'tellFallbackStatus(poolId); }', 'the pass that tells no fact'), 'engine-no-fact-push'), true);   // (r4199 (8)) run WHOLE: its debounce waited, the BROADCAST counted
    ok(px.n1 === 0 && px.sig1 === 'undefined', 'CONTROL (loaded, run, r4199 (8)): an engine copy whose pass tells no fact asks the session list\'s notify point NOTHING after its debounce (the count the green leg reads) — the pages stay on the old strip ⇒ the push leg goes RED', px);
    const py = await pushScene(M.load('src/server/usage-pool-engine.js', anchored(ENG, '  if (_fbQueue.has(sid) || _fbInFlight.has(sid)) return null;', '', 'the fact that forgets a queued move'), 'engine-no-queued-check'), false);
    ok(!!(py.f0 && py.f0.can), 'CONTROL (loaded, run): an engine copy without the on-its-way check offers «Move to» again for the conversation already queued ⇒ the leg goes RED', py.f0);
  }
}

console.log('— a plain restart of the pool\'s that stands in the hub\'s line: past ten minutes, and an end that throws (主开发 r16849)');
// Its member at the wall, another took the conversation, and its restart waits in the line; a press is let go for it («already on its way to Member B»). Then
//   `open`: eleven minutes later a page has it open. The queue lets no press go for that restart any more: a press made now goes to that page at once, to the place PRESSED
//     `turn`: the conversation runs a turn then: the press could not go before its end, and that restart may come first, so the press stands behind it as within the ten minutes
//   else: the restart is refused at its turn and the press is asked again from a turn of the loop of its own; what is asked throws (planted), and nobody stands behind it
const inLine = async ({ engM = null, open = false, turn = false } = {}) => {
  const road = hubRoad(), sid = nextSid(), w = world({ ...(engM ? { engM } : {}), bHealthy: true, road, landingMs: 40 }), s = w.mk(sid), G = w.eng.spendGuard, until = async (f) => { for (let i = 0; i < 80 && !f(); i++) await w.settle(); await w.settle(); };
  road.w = w; s.clients = new Map(); w.am.updatePool(w.P, { hot: false }); G.authorize = () => (open ? { ok: true } : { ok: false, why: 'hour-cap' }); G.note = G.release = () => { };
  const go = road.shut(), clock = Date.now, soon = globalThis.setImmediate, warn = console.warn; await w.pass();
  if (!(s._heldRestartAskedAt > 0) || road.line.state().running + road.line.state().waiting !== 1) throw new Error('NOT FORMED: the pool\'s plain restart of it stands in the hub\'s line');
  const first = pressAt(w, sid); fs.writeFileSync(path.join(w.cacheDir, w.B + '.json'), JSON.stringify({ ...JSON.parse(cacheOf(1)), fetchedAt: Date.now() - 5e3 })); await w.pass();   // the member it was to land on walls too
  try {
    if (open) {
      const sent = []; Date.now = () => clock() + 11 * 60e3; s.clients = new Map([[{ readyState: 1, send: (p) => sent.push(...(JSON.parse(p).affected || [])) }, {}]]); s._isStreaming = turn;
      const second = w.mute(() => w.eng.answerCrossProviderAsk('ask-gone', { answer: 'once', sid })), door = pressAt(w, sid); await until(() => sent.length || turn);   // second: a page that has not heard of the first press, its ask answered
      return { first, second, door, to: sent.map((t) => t.to), queue: [...w.eng._fbQueue.keys()].length, B: w.B };
    }
    const thrown = [], said = []; globalThis.setImmediate = (f, ...a) => soon(() => { try { f(...a); } catch (e) { thrown.push(e.code); } }); console.warn = (...a) => said.push(a.join(' '));
    w.eng._fbQueue.get = () => { throw Object.assign(new Error('words of the fault'), { code: 'EPLANTED' }); };
    go(); await until(() => thrown.length || said.some((l) => l.includes('EPLANTED')));
    return { first, thrown, said: said.filter((l) => l.includes(sid) && l.includes('asked again')) , B: w.B };
  } finally { Date.now = clock; globalThis.setImmediate = soon; console.warn = warn; delete w.eng._fbQueue.get; go(); await w.settle(); }
};
const op = await inLine({ open: true }), opL = await inLine({ open: true, engM: M.load('src/server/usage-pool-engine.js', anchored(ENG, '(noted || !openPageOf(s) || inTurnOf(s))', 'true', 'a place on its way for ever'), 'engine-press-long-in-line') });
const opN = await inLine({ open: true, engM: M.load('src/server/usage-pool-engine.js', anchored(ENG, 'wayNow(k, s, now, { noted: true })', 'wayNow(k, s, now)', 'a noted press read as one made now'), 'engine-press-noted-is-new') });
ok(alreadyTo(op.first, op.B, 'Member B') && op.door.queued === 1 && !op.door.already && eq(op.to, [ds.id]) && alreadyTo(op.second, op.B, 'Member B'), '(r16849) a restart eleven minutes in the hub\'s line, a page with the conversation open: a press made now is «queued», never «on its way to Member B», and that page is asked at once, for the place pressed; the press noted before still stands behind that restart, and a second page is told so', op);
ok(opL.door.already === 1 && opL.door.toLabel === 'Member B' && eq(opL.to, [ds.id]) && opN.second.ok === false && opN.door.queued === 1, 'CONTROL (loaded, run): an engine copy whose door takes a place in the line for on its way however long names Member B while the page restarts it on the place pressed; one that reads the noted press as one made now refuses the second page ⇒ the leg goes RED', { opL, second: opN.second });
const ot = await inLine({ open: true, turn: true }), otX = await inLine({ open: true, turn: true, engM: M.load('src/server/usage-pool-engine.js', anchored(anchored(ENG, '(noted || !openPageOf(s) || inTurnOf(s))', '(noted || !openPageOf(s))', 'a turn nobody looks at'), " || (e.press && inTurnOf(s) && inHubLine(e.sid, s))) { _fbQueue.delete(e.sid);", ') { _fbQueue.delete(e.sid);', 'a turn nobody looks at'), 'engine-press-in-line-in-a-turn') });
ok(alreadyTo(ot.door, ot.B, 'Member B') && ot.queue === 0 && eq(ot.to, []), '(r16849) …and with the conversation in a turn then, which that restart may cut before the press could go: the press stands behind it, and its door says where that one goes', ot);
ok(otX.door.queued === 1 && otX.queue === 1, 'CONTROL (loaded, run): an engine copy that does not look at the turn says «queued» of a press the restart in the line may leave behind ⇒ the leg goes RED', otX);
const th = await inLine(), thX = await inLine({ engM: M.load('src/server/usage-pool-engine.js', anchored(ENG, 'setImmediate(placeLeft, poolId', 'setImmediate(restartOver, poolId', 'an end nobody catches'), 'engine-press-asked-from-a-bare-turn') });
ok(alreadyTo(th.first, th.B, 'Member B') && eq(th.thrown, []) && th.said.length === 1 && /could not be asked again: EPLANTED$/.test(th.said[0]), '(r16849) a throw where the press is asked again, after a restart that was not made, ends in the journal, by its code and never its words: the hub runs on', th);
ok(eq(thX.thrown, ['EPLANTED']) && thX.said.length === 0, 'CONTROL (loaded, run): an engine copy that asks again from a bare turn of the loop lets it out, to the handler that ends the hub ⇒ the leg goes RED', thX);

report();
